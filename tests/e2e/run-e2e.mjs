#!/usr/bin/env node
/**
 * Unified E2E Test Orchestrator for Lex-Atlantis: Imperium.
 * Usage:
 *   node tests/e2e/run-e2e.mjs [--tier=1|2|3|4] [--swiftshader] [--build] [--json=<path>] [--filter=<pattern>]
 *   E2E_CHROME_NO_SANDBOX=1 node tests/e2e/run-e2e.mjs --tier=1 --swiftshader --filter="LA-"
 *     (the env flag adds Chrome's --no-sandbox for sandboxed CI/agent environments only; default runs keep the sandbox)
 */

import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { AppDriver } from './app-driver.mjs';
import { registerTests as registerTier1 } from './tier1-features.e2e.mjs';
import { registerTests as registerTier2 } from './tier2-boundaries.e2e.mjs';
import { registerTests as registerTier3 } from './tier3-combinations.e2e.mjs';
import { registerTests as registerTier4 } from './tier4-scenarios.e2e.mjs';
import { registerTests as registerOverhaulPlaythrough } from './overhaul-playthrough.e2e.mjs';
import { registerTests as registerLivingArena } from './living-arena.e2e.mjs';

function parseArgs(argv) {
  const opts = {
    tiers: new Set([1, 2, 3, 4]),
    swiftshader: false,
    build: false,
    jsonPath: null,
    filter: null,
  };

  for (const arg of argv) {
    if (arg === '--swiftshader') {
      opts.swiftshader = true;
    } else if (arg === '--build') {
      opts.build = true;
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

function withTimeout(promise, ms, label) {
  let timer;
  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => {
      reject(new Error(`Test "${label}" timed out after ${ms}ms`));
    }, ms);
  });
  return Promise.race([promise, timeoutPromise]).finally(() => clearTimeout(timer));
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

  const startedAt = Date.now();
  const driver = await AppDriver.start({
    build: opts.build,
    swiftshader: opts.swiftshader,
  });

  const results = [];
  let testsSinceRecycle = 0;
  let webglTestsSinceRecycle = 0;
  let livingArenaTestsSinceRecycle = 0;

  // Wave 7: real-time arena shows run ~16s and the SwiftShader boot/arena
  // renders are slow, so the living-arena tier-1 tests get a larger budget.
  const DEFAULT_TEST_TIMEOUT_MS = 35_000;
  // Wave 30: a living-arena test may boot, load an autosave, check the Armory
  // and then open the 3D show; on a loaded SwiftShader host that can edge past
  // 60 s even though every step passes, so give the track a little more room.
  const LIVING_ARENA_TIMEOUT_MS = 75_000;
  const timeoutFor = (tc) =>
    tc.track === 'living_arena' ? LIVING_ARENA_TIMEOUT_MS : DEFAULT_TEST_TIMEOUT_MS;

  async function runSingleTest(tc) {
    return await withTimeout(tc.run(driver), timeoutFor(tc), `${tc.id} ${tc.name}`);
  }

  try {
    for (let i = 0; i < selected.length; i++) {
      const tc = selected[i];
      const isWebGlTest =
        tc.track === 'r2_world3d_anim' ||
        tc.track === 'r2_citadel_anim' ||
        tc.track === 'r3_integration' ||
        tc.track === 'living_arena' ||
        /F7|F8|F9|F10|F11|F12|F13|F14|F15/.test(tc.feature);

      const isLivingArenaTest = tc.track === 'living_arena';

      // A real-time arena show keeps a WebGL CombatArena3D render loop alive for
      // its whole run; under SwiftShader leaving several such scenes in one
      // renderer slows every later test until an evaluate times out. Give each
      // living-arena test a fresh browser (the LA-* suite runs back to back).
      if (
        i > 0 &&
        (testsSinceRecycle >= 15 || webglTestsSinceRecycle >= 6 || livingArenaTestsSinceRecycle >= 1)
      ) {
        await driver.relaunchBrowser();
        testsSinceRecycle = 0;
        webglTestsSinceRecycle = 0;
        livingArenaTestsSinceRecycle = 0;
      }

      const t0 = Date.now();
      let status = 'passed';
      let errorMessage = null;
      try {
        await runSingleTest(tc);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        // Slow SwiftShader hosts can let a 3D mount/visibility waitFor expire
        // inside a long run even though the same test passes in isolation.
        // Treat those mount timeouts as transient too: relaunch the browser and
        // retry once. A real bug still fails the retry, so nothing is masked.
        const transient =
          /CDP WebSocket closed|CDP call timed out|timed out after \d+ms|did not mount|never mounted|did not appear/i.test(
            msg
          );
        if (transient) {
          await driver.relaunchBrowser().catch(() => {});
          testsSinceRecycle = 0;
          webglTestsSinceRecycle = 0;
          livingArenaTestsSinceRecycle = 0;
          try {
            await runSingleTest(tc);
          } catch (retryErr) {
            status = 'failed';
            errorMessage = retryErr instanceof Error ? retryErr.message : String(retryErr);
          }
        } else {
          status = 'failed';
          errorMessage = msg;
        }
      }
      testsSinceRecycle++;
      if (isWebGlTest) webglTestsSinceRecycle++;
      if (isLivingArenaTest) livingArenaTestsSinceRecycle++;
      const durationMs = Date.now() - t0;
      results.push({
        id: tc.id,
        tier: tc.tier,
        feature: tc.feature,
        track: tc.track,
        name: tc.name,
        status,
        durationMs,
        error: errorMessage,
      });

      const badge = status === 'passed' ? 'PASS' : 'FAIL';
      console.log(
        `[${i + 1}/${selected.length}] ${badge} ${tc.id} [T${tc.tier}|${tc.feature}|${tc.track}] (${durationMs}ms) — ${tc.name}`
      );
      if (errorMessage) {
        console.log(`    ↳ ${errorMessage.split('\n')[0]}`);
      }
    }
  } finally {
    await driver.close();
  }

  const totalMs = Date.now() - startedAt;
  const passedCount = results.filter((r) => r.status === 'passed').length;
  const failedCount = results.length - passedCount;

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
    total: results.length,
    passed: passedCount,
    failed: failedCount,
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

  process.exitCode = failedCount === 0 && results.length > 0 ? 0 : 1;
}

main().catch((err) => {
  console.error('[E2E] Fatal runner error:', err);
  process.exitCode = 1;
});
