#!/usr/bin/env node
/**
 * Unified E2E Test Orchestrator for Lex-Atlantis: Imperium.
 * Usage:
 *   node tests/e2e/run-e2e.mjs [--tier=1|2|3|4] [--swiftshader] [--build] [--json=<path>] [--filter=<pattern>]
 *   node tests/e2e/run-e2e.mjs [--test-timeout=<ms>] [--living-arena-timeout=<ms>] [--bail[=<n>] | --fail-fast]
 *   E2E_CHROME_NO_SANDBOX=1 node tests/e2e/run-e2e.mjs --tier=1 --swiftshader --filter="LA-"
 *     (the env flag adds Chrome's --no-sandbox for sandboxed CI/agent environments only; default runs keep the sandbox)
 *
 * Wave 93 — process watchdog:
 *   The per-test timeouts below are a LAST-RESORT deadline for a still-alive process, not the normal
 *   way a run ends. When Chrome/CDP or the server child process dies (or the CDP WebSocket closes),
 *   the in-flight CDP call rejects immediately, the current test fails within the same event-loop
 *   turn, and the runner marks it failed without retrying after a dead process. The browser (and
 *   server, if it was the dead one) is relaunched only so the FOLLOWING tests can run.
 *   --fail-fast / --bail[=N] stop the run after N failures (default: off). At most ONE retry is ever
 *   made, and only for a non-fatal transient timeout on a still-alive browser.
 */

import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { AppDriver, sleep } from './app-driver.mjs';
import { LivenessError } from './cdp-client.mjs';
import { registerTests as registerTier1 } from './tier1-features.e2e.mjs';
import { registerTests as registerTier2 } from './tier2-boundaries.e2e.mjs';
import { registerTests as registerTier3 } from './tier3-combinations.e2e.mjs';
import { registerTests as registerTier4 } from './tier4-scenarios.e2e.mjs';
import { registerTests as registerOverhaulPlaythrough } from './overhaul-playthrough.e2e.mjs';
import { registerTests as registerLivingArena } from './living-arena.e2e.mjs';
import { registerAnimationTruth } from './arena-animation-truth.mjs';

export const DEFAULT_TEST_TIMEOUT_MS = 35_000;
export const LIVING_ARENA_TIMEOUT_MS = 75_000;
// One full Gladiator Games show (up to 90 s at 2×) + the verdict beat chain on SwiftShader.
export const ANIMATION_TRUTH_TIMEOUT_MS = 180_000;
// A failed wait on a still-alive browser (slow SwiftShader host) is retried once after a relaunch.
// Fatal process/WS failures are NEVER retried and are classified separately via err.liveness.
export const TRANSIENT_ERROR_RE =
  /CDP call timed out|exceeded last-resort deadline|timed out after \d+ms|did not mount|never mounted|did not appear/i;

function parsePositiveInt(value, label) {
  const n = Number(value);
  if (!Number.isFinite(n) || !Number.isInteger(n) || n <= 0) {
    throw new Error(`Invalid ${label}: ${value} (expected a positive integer of milliseconds)`);
  }
  return n;
}

export function parseArgs(argv, env = process.env) {
  const opts = {
    tiers: new Set([1, 2, 3, 4]),
    swiftshader: false,
    build: false,
    jsonPath: null,
    filter: null,
    // Last-resort per-test deadlines (ms). The process watchdog normally ends a broken test far earlier.
    testTimeoutMs:
      env.E2E_TEST_TIMEOUT_MS !== undefined && env.E2E_TEST_TIMEOUT_MS !== ''
        ? parsePositiveInt(env.E2E_TEST_TIMEOUT_MS, 'E2E_TEST_TIMEOUT_MS')
        : DEFAULT_TEST_TIMEOUT_MS,
    livingArenaTimeoutMs:
      env.E2E_LIVING_ARENA_TIMEOUT_MS !== undefined && env.E2E_LIVING_ARENA_TIMEOUT_MS !== ''
        ? parsePositiveInt(env.E2E_LIVING_ARENA_TIMEOUT_MS, 'E2E_LIVING_ARENA_TIMEOUT_MS')
        : LIVING_ARENA_TIMEOUT_MS,
    animationTruthTimeoutMs:
      env.E2E_ANIMATION_TRUTH_TIMEOUT_MS !== undefined && env.E2E_ANIMATION_TRUTH_TIMEOUT_MS !== ''
        ? parsePositiveInt(env.E2E_ANIMATION_TRUTH_TIMEOUT_MS, 'E2E_ANIMATION_TRUTH_TIMEOUT_MS')
        : ANIMATION_TRUTH_TIMEOUT_MS,
    // 0 = never bail (keep running remaining tests after a failure, the historical behaviour).
    bail:
      env.E2E_BAIL !== undefined && env.E2E_BAIL !== ''
        ? parsePositiveInt(env.E2E_BAIL, 'E2E_BAIL')
        : 0,
  };

  for (const arg of argv) {
    if (arg === '--swiftshader') {
      opts.swiftshader = true;
    } else if (arg === '--build') {
      opts.build = true;
    } else if (arg === '--fail-fast') {
      opts.bail = 1;
    } else if (arg === '--bail') {
      opts.bail = 1;
    } else if (arg.startsWith('--bail=')) {
      opts.bail = parsePositiveInt(arg.slice('--bail='.length), '--bail');
    } else if (arg.startsWith('--test-timeout=')) {
      opts.testTimeoutMs = parsePositiveInt(arg.slice('--test-timeout='.length), '--test-timeout');
    } else if (arg.startsWith('--living-arena-timeout=')) {
      opts.livingArenaTimeoutMs = parsePositiveInt(
        arg.slice('--living-arena-timeout='.length),
        '--living-arena-timeout'
      );
    } else if (arg.startsWith('--tier=')) {
      const raw = arg.slice('--tier='.length);
      const parsed = raw
        .split(',')
        .map((s) => Number(s.trim()))
        .filter((n) => [1, 2, 3, 4].includes(n));
      if (parsed.length === 0) {
        throw new Error(`Invalid --tier argument: ${arg}`);
      }
      opts.tiers = new Set(parsed);
    } else if (arg.startsWith('--json=')) {
      opts.jsonPath = arg.slice('--json='.length);
    } else if (arg.startsWith('--filter=')) {
      opts.filter = new RegExp(arg.slice('--filter='.length), 'i');
    } else {
      throw new Error(`Unknown CLI argument: ${arg}`);
    }
  }

  return opts;
}

/**
 * Pin an attempt to the exact CdpClient/browser epoch it started on. If the attempt somehow keeps
 * running after the watchdog relaunched Chrome, its `this.cdp` is still the dead client, so it can
 * never send CDP commands to (or steal frames from) the fresh browser of the next attempt.
 */
function pinDriverToCdp(driver, cdp) {
  let proxied;
  proxied = new Proxy(driver, {
    get(target, prop) {
      if (prop === 'cdp') return cdp;
      const value = Reflect.get(target, prop, target);
      return typeof value === 'function' ? value.bind(proxied) : value;
    },
    set(target, prop, value) {
      return Reflect.set(target, prop, value, target);
    },
  });
  return proxied;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const allTests = [];
  const register = (tc) => {
    allTests.push(tc);
  };

  registerTier1(register);
  registerTier2(register);
  registerTier3(register);
  registerTier4(register);
  registerOverhaulPlaythrough(register);
  registerLivingArena(register);
  registerAnimationTruth(register);

  const selected = allTests.filter((tc) => {
    if (!opts.tiers.has(tc.tier)) return false;
    if (opts.filter && !opts.filter.test(`${tc.id} ${tc.feature} ${tc.track} ${tc.name}`)) {
      return false;
    }
    return true;
  });

  console.log(
    `[E2E] Launching Lex-Atlantis: Imperium E2E Runner (tiers=${Array.from(opts.tiers).join(',')}, swiftshader=${opts.swiftshader}, build=${opts.build}, tests=${selected.length})`
  );
  console.log(
    `[E2E] Watchdog: fail on process/WS death immediately; per-test deadline is last-resort only ` +
      `(default ${opts.testTimeoutMs}ms, living-arena ${opts.livingArenaTimeoutMs}ms); ` +
      `retry: at most 1, never after a dead process; bail=${opts.bail > 0 ? opts.bail : 'off'}`
  );

  const startedAt = Date.now();
  const driver = await AppDriver.start({
    build: opts.build,
    swiftshader: opts.swiftshader,
  });

  const results = [];
  let testsSinceRecycle = 0;
  let webglTestsSinceRecycle = 0;
  let livingArenaTestsSinceRecycle = 0;
  let bailed = false;
  let bailReason = null;
  let aborted = false;
  let abortReason = null;
  let recoveredForTests = 0;

  const timeoutFor = (tc) =>
    tc.track === 'living_arena'
      ? opts.livingArenaTimeoutMs
      : tc.track === 'animation_truth'
        ? opts.animationTruthTimeoutMs
        : opts.testTimeoutMs;

  /**
   * Bring the harness back to a healthy epoch for the NEXT test. The failed test is never retried
   * after a process death. Restart the server too when it was the dead process (or is dead), then
   * relaunch Chrome so the fresh page loads the (possibly new) server URL.
   */
  async function recoverDriver(info = {}) {
    const t = Date.now();
    const sp = driver.serverProc;
    const serverDead = !sp || sp.exitCode !== null || sp.signalCode !== null;
    if (info.source === 'server' || serverDead) {
      await driver.restartServer();
    }
    await driver.relaunchBrowser();
    testsSinceRecycle = 0;
    webglTestsSinceRecycle = 0;
    livingArenaTestsSinceRecycle = 0;
    recoveredForTests++;
    return Date.now() - t;
  }

  /**
   * Run ONE attempt of a test, racing the test, the last-resort deadline and the driver's fatal
   * promise. A dead Chrome/server/WS rejects the in-flight CDP call itself, so the race resolves as
   * a LivenessError in the same tick as the process event; the deadline does not get to fire.
   */
  async function runAttempt(tc, attemptNo) {
    const cdp = driver.cdp;
    if (!cdp) {
      throw new LivenessError(
        driver.fatalInfo || { source: 'driver', message: 'no live CDP client' },
        `before ${tc.id} (attempt ${attemptNo})`
      );
    }
    const label = `${tc.id} ${tc.name}`;
    const proxied = pinDriverToCdp(driver, cdp);
    let timer;
    const deadline = new Promise((_, reject) => {
      timer = setTimeout(() => {
        reject(
          new Error(
            `Test "${label}" exceeded last-resort deadline after ${timeoutFor(tc)}ms ` +
              `(process still alive; raise with --test-timeout=<ms> or E2E_TEST_TIMEOUT_MS)`
          )
        );
      }, timeoutFor(tc));
    });
    const fatal = driver.nextFatal().then((info) => {
      throw new LivenessError(info, `during ${tc.id} (attempt ${attemptNo})`);
    });
    const attempt = Promise.resolve().then(() => tc.run(proxied));
    // A losing attempt must never surface as an unhandled rejection after the race settled.
    attempt.catch(() => {});
    try {
      await Promise.race([attempt, deadline, fatal]);
      if (driver.fatalInfo) {
        throw new LivenessError(driver.fatalInfo, `after ${tc.id} (attempt ${attemptNo})`);
      }
    } catch (err) {
      if (err?.liveness === true) {
        const signalAt = err.fatalInfo?.at;
        if (signalAt) err.watchdogLatencyMs = Math.max(0, Date.now() - signalAt);
        throw err;
      }
      // A test script may catch a CDP error and rethrow its own message; if the driver is already
      // fatal, classify by the process death (not a generic timeout) so it is never retried.
      if (driver.fatalInfo) {
        const wrapped = new LivenessError(driver.fatalInfo, `during ${tc.id} (attempt ${attemptNo})`);
        wrapped.watchdogLatencyMs = Math.max(0, Date.now() - driver.fatalInfo.at);
        throw wrapped;
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  /**
   * Attempt 1, then at most one retry for a non-fatal transient timeout on a still-alive browser.
   * Any LivenessError -> status failed, fatal=true, NO retry.
   */
  async function runWithWatchdog(tc) {
    const t0 = Date.now();
    const base = (extra) => ({ durationMs: Date.now() - t0, ...extra });
    try {
      await runAttempt(tc, 1);
      return base({ status: 'passed', errorMessage: null, fatal: false, attempts: 1, retried: false });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      const isFatal = err?.liveness === true || Boolean(driver.fatalInfo);
      if (isFatal) {
        return base({
          status: 'failed',
          errorMessage: msg,
          fatal: true,
          fatalInfo: err?.fatalInfo || driver.fatalInfo || null,
          attempts: 1,
          retried: false,
          watchdogLatencyMs: err?.watchdogLatencyMs ?? null,
        });
      }
      if (!TRANSIENT_ERROR_RE.test(msg)) {
        return base({ status: 'failed', errorMessage: msg, fatal: false, attempts: 1, retried: false });
      }
      // Transient timeout on a live browser: relaunch once and retry a single time.
      try {
        await recoverDriver({ source: 'chrome', reason: 'transient-timeout-retry' });
      } catch (recErr) {
        return base({
          status: 'failed',
          errorMessage: `${msg}\n[browser relaunch for the single allowed retry failed: ${recErr instanceof Error ? recErr.message : String(recErr)}]`,
          fatal: false,
          attempts: 1,
          retried: false,
          recoveryFailed: recErr instanceof Error ? recErr.message : String(recErr),
        });
      }
      try {
        await runAttempt(tc, 2);
        return base({
          status: 'passed',
          errorMessage: null,
          fatal: false,
          attempts: 2,
          retried: true,
        });
      } catch (retryErr) {
        const retryMsg = retryErr instanceof Error ? retryErr.message : String(retryErr);
        const retryFatal = retryErr?.liveness === true || Boolean(driver.fatalInfo);
        return base({
          status: 'failed',
          errorMessage: retryMsg,
          fatal: retryFatal,
          fatalInfo: retryFatal ? retryErr?.fatalInfo || driver.fatalInfo || null : null,
          attempts: 2,
          retried: true,
          watchdogLatencyMs: retryFatal ? retryErr?.watchdogLatencyMs ?? null : null,
        });
      }
    }
  }

  try {
    for (let i = 0; i < selected.length; i++) {
      const tc = selected[i];
      const isWebGlTest =
        tc.track === 'r2_world3d_anim' ||
        tc.track === 'r2_citadel_anim' ||
        tc.track === 'r3_integration' ||
        tc.track === 'living_arena' ||
        tc.track === 'animation_truth' ||
        /F7|F8|F9|F10|F11|F12|F13|F14|F15/.test(tc.feature);

      // An animation-truth test also drives a whole real-time arena show (same
      // WebGL scene and skinned cast as living_arena). Recycle the browser for
      // it too: back-to-back shows in one renderer were observed killing the
      // CDP connection (code 1006) on the second test.
      const isLivingArenaTest = tc.track === 'living_arena' || tc.track === 'animation_truth';

      // The browser/server died while idle between tests: recover first, then run. Never wait for
      // the next test's deadline to notice an already-dead process.
      if (driver.fatalInfo) {
        const info = driver.fatalInfo;
        console.log(
          `[E2E] ${tc.id}: process died between tests (${info.message}); recovering before running`
        );
        try {
          const ms = await recoverDriver(info);
          console.log(`[E2E] Recovered driver in ${ms}ms`);
        } catch (recErr) {
          aborted = true;
          abortReason = `recovery before ${tc.id} failed: ${recErr instanceof Error ? recErr.message : String(recErr)}`;
          break;
        }
      }

      // A real-time arena show keeps a WebGL CombatArena3D render loop alive for
      // its whole run; under SwiftShader leaving several such scenes in one
      // renderer slows every later test until an evaluate times out. Give each
      // living-arena test a fresh browser (the LA-* suite runs back to back).
      if (
        i > 0 &&
        (testsSinceRecycle >= 15 || webglTestsSinceRecycle >= 6 || livingArenaTestsSinceRecycle >= 1)
      ) {
        try {
          await recoverDriver({ source: 'chrome' });
        } catch (recErr) {
          aborted = true;
          abortReason = `browser recycle before ${tc.id} failed: ${recErr instanceof Error ? recErr.message : String(recErr)}`;
          break;
        }
      }

      const outcome = await runWithWatchdog(tc);
      const { durationMs, status, errorMessage, fatal, fatalInfo, attempts, retried } = outcome;
      testsSinceRecycle++;
      if (isWebGlTest) webglTestsSinceRecycle++;
      if (isLivingArenaTest) livingArenaTestsSinceRecycle++;
      results.push({
        id: tc.id,
        tier: tc.tier,
        feature: tc.feature,
        track: tc.track,
        name: tc.name,
        status,
        durationMs,
        error: errorMessage,
        attempts,
        retried,
        ...(fatal
          ? {
              fatal: true,
              fatalSource: fatalInfo?.source || 'unknown',
              watchdogLatencyMs: outcome.watchdogLatencyMs ?? null,
            }
          : {}),
      });

      const badge = status === 'passed' ? 'PASS' : 'FAIL';
      console.log(
        `[${i + 1}/${selected.length}] ${badge} ${tc.id} [T${tc.tier}|${tc.feature}|${tc.track}] (${durationMs}ms) — ${tc.name}`
      );
      if (errorMessage) {
        console.log(`    ↳ ${errorMessage.split('\n')[0]}`);
      }
      if (retried) {
        console.log(`    ↳ retried once (attempts=${attempts}) after a non-fatal transient timeout`);
      }
      if (fatal) {
        const lat = outcome.watchdogLatencyMs;
        console.log(
          `    ⚡ watchdog: ${fatalInfo?.source || 'process'} death failed this test in ${durationMs}ms ` +
            `(runner reacted ${lat === null || lat === undefined ? '?' : lat + 'ms'} after the fatal signal); ` +
            `NOT retried after a dead process`
        );
      }

      const failedSoFar = results.filter((r) => r.status === 'failed').length;
      if (opts.bail > 0 && failedSoFar >= opts.bail) {
        bailed = true;
        bailReason = `bail limit reached: ${failedSoFar} failed (limit ${opts.bail})`;
        console.log(`[E2E] Stopping run — ${bailReason}`);
        break;
      }

      if (outcome.recoveryFailed) {
        aborted = true;
        abortReason = `browser recovery after transient timeout of ${tc.id} failed: ${outcome.recoveryFailed}`;
        console.log(`[E2E] Stopping run — ${abortReason}`);
        break;
      }

      if (fatal && i < selected.length - 1) {
        // Recover for the FOLLOWING test only. Current test stays failed; no retry after death.
        // (If this was the last selected test there is nothing to recover for: close() cleans up.)
        try {
          const ms = await recoverDriver(fatalInfo || {});
          console.log(
            `    ↳ recovered in ${ms}ms for the next test (failed test is not retried)`
          );
        } catch (recErr) {
          aborted = true;
          abortReason = `recovery after ${tc.id} failed: ${recErr instanceof Error ? recErr.message : String(recErr)}`;
          console.log(`[E2E] Stopping run — ${abortReason}`);
          break;
        }
      }
    }
  } finally {
    await driver.close().catch(() => {});
  }

  const totalMs = Date.now() - startedAt;
  const passedCount = results.filter((r) => r.status === 'passed').length;
  const failedCount = results.length - passedCount;
  const skippedCount = selected.length - results.length;
  const watchdogFails = results.filter((r) => r.fatal === true).length;

  const byTier = {};
  const byTrack = {};
  for (const r of results) {
    const tk = `Tier ${r.tier}`;
    if (!byTier[tk]) byTier[tk] = { total: 0, passed: 0, failed: 0 };
    byTier[tk].total++;
    byTier[tk][r.status]++;

    if (!byTrack[r.track]) byTrack[r.track] = { total: 0, passed: 0, failed: 0 };
    byTrack[r.track].total++;
    byTrack[r.track][r.status]++;
  }

  console.log('\n=== E2E Summary ===');
  console.log(`Total: ${passedCount}/${results.length} passed, ${failedCount} failed (${(totalMs / 1000).toFixed(1)}s)`);
  if (results.length !== selected.length) {
    console.log(`Not run: ${skippedCount} of ${selected.length} selected tests (run stopped early)`);
  }
  if (watchdogFails > 0) {
    console.log(`Watchdog-detected process deaths: ${watchdogFails} (each failed its test immediately, not retried)`);
  }
  if (failedCount > 0) {
    console.log('Failure modes (not retried after a dead process):');
    for (const r of results.filter((x) => x.status === 'failed')) {
      const mode = r.fatal ? `watchdog:${r.fatalSource}` : r.retried ? 'transient-retry-failed' : 'assertion-or-error';
      console.log(`  - ${r.id} [${mode}] ${String(r.error || '').split('\n')[0]}`);
    }
  }
  if (bailed) console.log(`Stopped early: ${bailReason}`);
  if (aborted) console.log(`Aborted: ${abortReason}`);
  if (recoveredForTests > 0) {
    console.log(`Browser/server recoveries performed for subsequent tests: ${recoveredForTests}`);
  }
  console.log('By Tier:');
  for (const [k, v] of Object.entries(byTier)) {
    console.log(`  ${k}: ${v.passed}/${v.total} passed (${v.failed} failed)`);
  }
  console.log('By Track:');
  for (const [k, v] of Object.entries(byTrack)) {
    console.log(`  ${k}: ${v.passed}/${v.total} passed (${v.failed} failed)`);
  }

  const report = {
    timestamp: new Date().toISOString(),
    swiftshader: opts.swiftshader,
    totalDurationMs: totalMs,
    selected: selected.length,
    total: results.length,
    skipped: skippedCount,
    passed: passedCount,
    failed: failedCount,
    watchdogFailures: watchdogFails,
    bail: opts.bail,
    bailed,
    bailReason,
    aborted,
    abortReason,
    recoveredForTests,
    deadlines: {
      testTimeoutMs: opts.testTimeoutMs,
      livingArenaTimeoutMs: opts.livingArenaTimeoutMs,
      note: 'last-resort only; process/WS death fails the in-flight test immediately via the watchdog',
    },
    byTier,
    byTrack,
    results,
  };

  if (opts.jsonPath) {
    const absJson = path.resolve(opts.jsonPath);
    await mkdir(path.dirname(absJson), { recursive: true });
    await writeFile(absJson, JSON.stringify(report, null, 2), 'utf8');
    console.log(`JSON report written to ${absJson}`);
  }

  process.exitCode =
    failedCount === 0 && results.length === selected.length && results.length > 0 ? 0 : 1;
}

// Allow importing the pure helpers/constants from self-tests without running the suite.
const invokedDirectly =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);
if (invokedDirectly) {
  main().catch((err) => {
    console.error('[E2E] Fatal runner error:', err);
    process.exitCode = 1;
  });
}

export { pinDriverToCdp, sleep, LivenessError };
