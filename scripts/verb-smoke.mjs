#!/usr/bin/env node
/**
 * W2-VERB-SMOKE-01 — `npm run smoke:verbs`
 *
 * One command that answers the question the wave-91 user reports came down to:
 * "if a player is eligible and clicks the primary CTA for a critical verb, does
 * the app survive and advance?"
 *
 * For each manifest verb (tests/e2e/verb-smoke-manifest.mjs) this script:
 *   1. starts a fresh headless Chrome + the real app through tests/e2e/app-driver.mjs
 *      (a fresh browser per verb: the Mädchen E2Es learned a second WebGL arena in
 *      one Chrome process can poison the GPU channel on this Mac),
 *   2. boots `?autostart=1` once and rewrites the autosave with the verb's
 *      `seedSpec` (which carries `hegemon: true` — the same stage promotion
 *      AppDriver.dismissStartupModalsAndUnlockTheaters writes to slot_1), then
 *      reloads it through the app's own Save → Load Autosave dialog (never a
 *      test hook). No separate stage-unlock round trip: one boot, one load.
 *   3. navigates to the surface, asserts the CTA exists, is visible and (for an
 *      eligible seed) is NOT disabled,
 *   4. performs a real pointer click on the primary CTA (driver.clickSelector),
 *   5. asserts the next-state marker existing scripts already read,
 *   6. fails on any browser exception, console.error, WebGL error, missing CTA,
 *      disabled eligible CTA or a next-state marker that never lands.
 *
 * A deliberately ineligible seed (`expect: 'expected-disabled'`) must still show
 * the CTA, disabled, with refusal text — it is reported as `expected-disabled`
 * and never fails the run. Hiding the button is a failure, not a gate.
 *
 * CLI:
 *   node scripts/verb-smoke.mjs [--json] [--out <file>] [--only <id>[,<id>]]
 *                               [--shots <dir>] [--jobs <n>] [--list] [--build]
 *                               [--swiftshader] [--guard-fixture] [--help]
 *
 *   --json            stdout is one JSON document ({ verbs, passed, failed,
 *                     expectedDisabled, durationMs, entries[] }); progress goes
 *                     to stderr. Every entry carries id, seed, selector,
 *                     enabledBeforeClick, error, status, marker, durationMs.
 *   --only <id>       run one verb (comma-separated ids also accepted). Unknown
 *                     ids exit 2 with the valid list.
 *   --shots <dir>     write one PNG per verb into <dir> (default: no screenshots).
 *   --jobs <n>        verbs in flight at once, each in its own Chrome + server.
 *                     Default 1 = sequential, the measured reliable mode on this
 *                     host (two simultaneous WebGL Chromes crashed each other's
 *                     GPU channel with "CDP WebSocket closed" on 2026-12-24).
 *                     $VERB_SMOKE_JOBS overrides the default; >1 is experimental.
 *   --out <file>      write the JSON document to <file> as well (also for
 *                     --guard-fixture). Use this when stdout carries npm's banner
 *                     (`npm run smoke:verbs -- --json`), or `npm run --silent ...`.
 *   --build           run `npm run build` once before the lanes start. Without it the
 *                     smoke never builds or rewrites dist; it warns when dist/index.html
 *                     is older than src (a concurrent `npm run build` may be rewriting
 *                     it), and AppDriver.start builds only if dist is missing entirely.
 *   --guard-fixture   NO browser: feed synthetic observations (browser exception,
 *                     disabled CTA for an eligible seed, missing CTA, dead marker,
 *                     console.error, WebGL loss, enabled ineligible CTA) through
 *                     the same classifier and exit with the classifier's exit
 *                     code. Exits 1 by design when the guard is intact, 2 when a
 *                     check is not classified as expected.
 *
 * Env: E2E_CHROME_NO_SANDBOX=1 in sandboxed agent/CI hosts; SWIFTSHADER=1 for
 * software WebGL (default is the hardware GPU path the spec times);
 * VERB_SMOKE_JOBS=n for the default lane count.
 */
import { mkdir, readdir, stat, writeFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, sleep, REPO_ROOT } from '../tests/e2e/app-driver.mjs';
import {
  VERBS,
  SAVE_KEY,
  seedCampaignInPage,
  waitForCampaign,
  classifyOutcome,
  exitCodeFor,
  guardFixtureCases,
} from '../tests/e2e/verb-smoke-manifest.mjs';

const argv = process.argv.slice(2);
const args = {
  json: false,
  out: null,
  only: [],
  shots: null,
  list: false,
  help: false,
  guardFixture: false,
  build: false,
  jobs: null,
  swiftshader: process.env.SWIFTSHADER === '1',
};

function usage() {
  return [
    'Usage: node scripts/verb-smoke.mjs [options]',
    '',
    '  --json                 print one JSON result document on stdout (progress → stderr)',
    '  --out <file>           also write the JSON result document to <file>',
    '  --only <id>[,<id>]     run only the named verb(s)',
    '  --shots <dir>          save one screenshot per verb into <dir>',
    '  --list                 list the manifest verbs and exit',
    '  --jobs <n>             verbs in flight at once (default 1 = sequential; >1 experimental)',
    '  --build                run `npm run build` once before the lanes start',
    '  --swiftshader          run Chrome with software WebGL (SWIFTSHADER=1 also works)',
    '  --guard-fixture        no browser: prove the classifier fails on synthetic bad seeds',
    '  --help                 show this help',
    '',
    'Verbs:',
    ...VERBS.map((v) => `  ${v.id.padEnd(30)} ${v.goal}`),
  ].join('\n');
}

function parseArgs() {
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const value = () => {
      const eq = a.indexOf('=');
      if (eq !== -1) return a.slice(eq + 1);
      const next = argv[++i];
      if (next === undefined) throw new Error(`missing value for ${a}`);
      return next;
    };
    if (a === '--json') args.json = true;
    else if (a === '--out' || a.startsWith('--out=')) args.out = value();
    else if (a === '--only' || a.startsWith('--only=')) args.only.push(...value().split(',').map((s) => s.trim()).filter(Boolean));
    else if (a === '--shots' || a.startsWith('--shots=')) args.shots = value();
    else if (a === '--list') args.list = true;
    else if (a === '--help' || a === '-h') args.help = true;
    else if (a === '--guard-fixture') args.guardFixture = true;
    else if (a === '--build') args.build = true;
    else if (a === '--no-build') args.build = false;
    else if (a === '--jobs' || a.startsWith('--jobs=')) args.jobs = Number(value());
    else if (a === '--swiftshader') args.swiftshader = true;
    else throw new Error(`unknown option: ${a}`);
  }
}

const startedAt = Date.now();
/** Progress goes to stderr in --json mode so stdout stays one parseable JSON document. */
function log(line = '') {
  if (args.json) process.stderr.write(`${line}\n`);
  else process.stdout.write(`${line}\n`);
}
const oneLine = (s, max = 420) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

async function newestMtime(dir) {
  let max = 0;
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return 0;
  }
  for (const entry of entries) {
    if (entry.name === '.DS_Store' || entry.name === '__pycache__' || entry.name === 'node_modules') continue;
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) max = Math.max(max, await newestMtime(p));
    else if (entry.isFile()) max = Math.max(max, (await stat(p)).mtimeMs);
  }
  return max;
}

/** dist/index.html older than the client source (or missing) → the smoke must rebuild to be truthful. */
async function distIsStale() {
  try {
    const dist = await stat(path.join(REPO_ROOT, 'dist', 'index.html'));
    let srcMax = await newestMtime(path.join(REPO_ROOT, 'src'));
    for (const f of ['index.html', 'vite.config.ts', 'package.json']) {
      try {
        srcMax = Math.max(srcMax, (await stat(path.join(REPO_ROOT, f))).mtimeMs);
      } catch {
        /* optional file */
      }
    }
    return srcMax > dist.mtimeMs;
  } catch {
    return true;
  }
}

// ── guard fixture: the classifier proven without a browser ────────────────────
function runGuardFixture() {
  const cases = guardFixtureCases();
  const checks = [];
  const verdicts = [];
  for (const c of cases) {
    const verdict = classifyOutcome(c.verb, c.obs);
    const pass =
      verdict.status === c.expect.status &&
      c.expect.includes.every((s) => (verdict.error || '').includes(s)) &&
      (verdict.status === 'passed' || verdict.status === 'expected-disabled' ? verdict.error === null : true);
    checks.push({ label: c.label, pass, status: verdict.status, error: verdict.error });
    verdicts.push({ status: verdict.status });
  }
  const allChecksPassed = checks.every((c) => c.pass);
  const simulated = {
    verbs: cases.length,
    passed: verdicts.filter((v) => v.status === 'passed').length,
    failed: verdicts.filter((v) => v.status === 'failed').length,
    expectedDisabled: verdicts.filter((v) => v.status === 'expected-disabled').length,
  };
  const exitCode = exitCodeFor(verdicts); // same function main() uses for the real run
  const out = {
    guardFixture: true,
    allChecksPassed,
    simulated: { ...simulated, exitCode },
    checks,
  };
  if (args.out) writeFileSync(path.resolve(args.out), `${JSON.stringify(out, null, 2)}\n`);
  if (args.json) {
    process.stdout.write(`${JSON.stringify(out, null, 2)}\n`);
  } else {
    for (const c of checks) {
      log(`  ${c.pass ? 'ok  ' : 'FAIL'}  ${c.label}`);
      log(`        → ${c.status}${c.error ? `: ${oneLine(c.error, 220)}` : ''}`);
    }
    log('');
    log(
      `[guard-fixture] ${checks.length} classifier cases, ${checks.filter((c) => c.pass).length} as expected. ` +
        `Simulated run: ${simulated.verbs} cases → passed ${simulated.passed}, failed ${simulated.failed}, expected-disabled ${simulated.expectedDisabled} → exit code ${exitCode}`
    );
    log('[guard-fixture] exit code 1 is the proof: a browser exception and a disabled eligible CTA are classified as failures.');
  }
  process.exitCode = allChecksPassed ? exitCode : 2;
}

// ── browser helpers ───────────────────────────────────────────────────────────
function runtimeErrorText(driver, glErrors) {
  const { consoleErrors, exceptions } = driver.cdp.getErrors();
  const parts = [];
  if (exceptions.length) {
    parts.push(
      `browser exception: ${oneLine(exceptions[0].text)}${exceptions.length > 1 ? ` (+${exceptions.length - 1} more)` : ''}`
    );
  }
  if (consoleErrors.length) {
    parts.push(
      `console.error: ${oneLine(consoleErrors[0].text)}${consoleErrors.length > 1 ? ` (+${consoleErrors.length - 1} more)` : ''}`
    );
  }
  if (glErrors && glErrors.length) parts.push(`webgl: ${glErrors.join('; ')}`);
  return parts.length ? parts.join(' | ') : null;
}

/** CTA state as the user sees it: presence, disabled flag, box, label, and the refusal reason. */
async function probeCTA(driver, selector) {
  return await driver.cdp.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (!el) return { found: false, disabled: false, visible: false, text: '', reason: '' };
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    const visible = r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden';
    let reason = (el.getAttribute('title') || '').trim();
    const describedBy = el.getAttribute('aria-describedby') || '';
    for (const id of describedBy.split(/\s+/).filter(Boolean)) {
      const t = (document.getElementById(id)?.textContent || '').replace(/\s+/g, ' ').trim();
      if (t && !reason.includes(t)) reason = reason ? `${reason} | ${t}` : t;
    }
    return {
      found: true,
      disabled: Boolean(el.disabled) || el.getAttribute('aria-disabled') === 'true',
      visible,
      text: (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 180),
      reason: reason.replace(/\s+/g, ' ').trim().slice(0, 500),
    };
  }, selector);
}

/**
 * Boot the real app once through AppDriver, then (for a seeded verb) rewrite the
 * autosave and reload it through the visible Save → "Load Autosave" dialog.
 */
async function bootAndSeed(driver, verb) {
  // 1. One autostart boot. No resetAndBoot unlock round: every seedSpec carries
  //    `hegemon: true`, so the autosave is rewritten in place (page-side) and
  //    then loaded through the visible Save → "Load Autosave" dialog.
  await driver.cdp.setReducedMotion(false);
  driver.cdp.clearErrors();
  await driver.cdp.navigate(`${driver.baseUrl}/?autostart=1`);
  await driver.waitFor(
    () => document.body?.dataset?.state === 'playing',
    8000,
    30,
    'autostart did not reach document.body.dataset.state === "playing"'
  );
  await driver.waitFor(() => document.querySelectorAll('button').length >= 1, 5000, 30, 'UI buttons did not mount');

  // Startup modals (briefing / assignment / companion) can sit in front of the ledger.
  for (const re of [/^Accept the Assignment$/i, /^Return to the Imperium$/i, /^Acknowledge & Close$/i, /^Close companion$/i]) {
    if (await driver.hasButton(re)) await driver.clickButton(re).catch(() => {});
  }

  // The autosave is debounced; flush it through the app's own pagehide handler if it has not landed yet.
  const hasSaved = () =>
    driver.cdp.evaluate((key) => {
      try {
        const raw = localStorage.getItem(key);
        return Boolean(raw && JSON.parse(raw)?.autosave?.payload?.campaign);
      } catch {
        return false;
      }
    }, SAVE_KEY);
  if (!(await hasSaved())) {
    await driver.cdp.evaluate(() => window.dispatchEvent(new Event('pagehide'))).catch(() => {});
    await driver.waitFor(
      (key) => {
        try {
          const raw = localStorage.getItem(key);
          return Boolean(raw && JSON.parse(raw)?.autosave?.payload?.campaign);
        } catch {
          return false;
        }
      },
      3000,
      30,
      'autosave did not flush after autostart boot',
      [SAVE_KEY]
    );
  }

  await driver.activateButtonByText(/^Save$/i);
  await driver.waitFor(
    () => Boolean(document.querySelector('[aria-labelledby="save-load-modal-title"]')),
    6000,
    40,
    'the Save dialog did not open for seeding the verb'
  );
  const seeded = await driver.cdp.evaluate(seedCampaignInPage, verb.seedSpec);
  if (!seeded || !Array.isArray(seeded.heirs)) throw new Error('seedCampaignInPage returned no campaign summary');
  if (!seeded.currentOfficeId) throw new Error('the seed did not promote the autostart campaign to a hegemon (no currentOfficeId)');
  const loaded = await driver.cdp.evaluate(() => {
    const dlg = document.querySelector('[aria-labelledby="save-load-modal-title"]');
    const btn = Array.from(dlg?.querySelectorAll('button') || []).find((x) =>
      /^Load Autosave$/i.test((x.textContent || '').trim())
    );
    if (!btn) return 'missing';
    if (btn.disabled) return 'disabled';
    btn.click();
    return 'clicked';
  });
  if (loaded !== 'clicked') throw new Error(`could not load the seeded autosave: the "Load Autosave" button was ${loaded}`);
  await driver.waitFor(
    () => !document.querySelector('[aria-labelledby="save-load-modal-title"]'),
    7000,
    40,
    'the Save/Load dialog did not close after Load Autosave'
  );
  await sleep(300);

  // Promotion to hegemon can auto-open the briefing / companion drawer: dismiss like AppDriver step 3.
  for (const re of [/^Return to the Imperium$/i, /^Accept the Assignment$/i, /^Acknowledge & Close$/i, /^Close companion$/i]) {
    if (await driver.hasButton(re)) await driver.clickButton(re).catch(() => {});
    if (/Accept the Assignment/.test(re.source) && (await driver.hasButton(/^Return to the Imperium$/i))) {
      await driver.clickButton(/^Return to the Imperium$/i).catch(() => {});
    }
  }
  await driver.waitFor(
    () => Boolean(document.querySelector('nav[aria-label="Campaign Theaters"]')),
    7000,
    60,
    'the campaign navigation did not return after loading the seeded autosave'
  );
  if (verb.verifySeed) await waitForCampaign(driver, verb.verifySeed, 5000, `the seeded state for ${verb.id}`);
  await sleep(150);
}

/** One verb in a fresh Chrome: returns the entry the smoke reports (never throws). */
async function runVerb(verb, { shotsDir, lanes = 1 }) {
  const t0 = Date.now();
  const tag = lanes > 1 ? `[${verb.id}] ` : '';
  const vlog = (line = '') => log(line ? `${tag}${line}` : '');
  const timings = { driver: 0, boot: 0, prepare: 0, probe: 0, action: 0 };
  let mark = Date.now();
  const entry = {
    id: verb.id,
    goal: verb.goal,
    seed: verb.seed,
    selector: verb.selector,
    enabledBeforeClick: false,
    error: null,
    status: 'failed',
    expect: verb.expect === 'expected-disabled' ? 'expected-disabled' : 'enabled',
    marker: null,
    cta: null,
    durationMs: 0,
  };
  vlog(`▶ ${verb.id}`);
  vlog(`  seed:     ${verb.seed}`);
  vlog(`  selector: ${verb.selector}`);

  let driver = null;
  let started = false;
  let thrown = null;
  const obs = { cta: null, runtimeError: null, markerError: null };

  try {
    driver = await AppDriver.start({ build: false, swiftshader: args.swiftshader });
    started = true;
    timings.driver = Date.now() - mark;
    mark = Date.now();
    await bootAndSeed(driver, verb);
    timings.boot = Date.now() - mark;
    mark = Date.now();
    await verb.prepare({ driver });
    timings.prepare = Date.now() - mark;

    // Boot/prep noise is recorded (honest evidence) but the verdict is about this verb's click.
    const bootNoise = runtimeErrorText(driver, await driver.checkWebGlErrors().catch(() => []));
    if (bootNoise) entry.bootNoise = bootNoise;
    driver.cdp.clearErrors();

    mark = Date.now();
    const cta = await probeCTA(driver, verb.selector);
    timings.probe = Date.now() - mark;
    entry.cta = cta;
    entry.enabledBeforeClick = Boolean(cta.found && !cta.disabled);
    vlog(
      `  cta:      found=${cta.found} disabled=${cta.disabled} visible=${cta.visible} text="${oneLine(cta.text, 90)}"` +
        (cta.reason ? `\n  reason:   ${oneLine(cta.reason, 200)}` : '')
    );
    obs.cta = cta;

    if (verb.expect === 'expected-disabled') {
      // Never click a deliberately gated control; classifyOutcome judges the gate + refusal text.
    } else if (cta.found && !cta.disabled) {
      mark = Date.now();
      try {
        const marker = await verb.run({ driver });
        entry.marker = marker ?? null;
      } catch (e) {
        obs.markerError = oneLine(e?.message || String(e), 500);
      }
      timings.action = Date.now() - mark;
      mark = Date.now();
      obs.runtimeError = runtimeErrorText(
        driver,
        await driver.checkWebGlErrors().catch((e) => [`webgl check failed: ${oneLine(e?.message || e, 160)}`])
      );
    }
  } catch (e) {
    thrown = e;
  }

  if (thrown) {
    entry.status = 'failed';
    const runtime =
      obs.runtimeError ??
      (driver && started
        ? runtimeErrorText(driver, await driver.checkWebGlErrors().catch(() => []))
        : null);
    entry.error = `setup/prepare failed: ${oneLine(thrown?.message || String(thrown), 500)}${runtime ? ` | ${runtime}` : ''}`;
  } else {
    const verdict = classifyOutcome(verb, obs);
    entry.status = verdict.status;
    entry.error = verdict.error;
  }

  if (shotsDir && driver && started) {
    try {
      const file = path.join(shotsDir, `${verb.id}.png`);
      await writeFile(file, await driver.cdp.captureScreenshot());
      entry.shot = path.relative(REPO_ROOT, file);
    } catch (e) {
      entry.shotError = oneLine(e?.message || String(e), 200);
    }
  }

  entry.timings = timings;
  entry.durationMs = Date.now() - t0;
  if (driver) await driver.close().catch(() => {});
  return entry;
}

function entryLine(entry) {
  const tag =
    entry.status === 'passed'
      ? 'PASS            '
      : entry.status === 'expected-disabled'
        ? 'EXPECTED-DISABLED'
        : 'FAIL            ';
  const secs = `${(entry.durationMs / 1000).toFixed(1)}s`;
  let line = `  ${tag} ${entry.id.padEnd(30)} ${secs}${entry.marker ? `  marker=${oneLine(JSON.stringify(entry.marker), 140)}` : ''}`;
  if (entry.error) line += `\n                   error: ${oneLine(entry.error, 500)}`;
  return line;
}

// ── main ─────────────────────────────────────────────────────────────────────
async function main() {
  parseArgs();

  if (args.help) {
    process.stdout.write(`${usage()}\n`);
    return;
  }
  if (args.list) {
    if (args.json) {
      process.stdout.write(
        `${JSON.stringify(VERBS.map((v) => ({ id: v.id, goal: v.goal, seed: v.seed, selector: v.selector, expect: v.expect ?? 'enabled' })), null, 2)}\n`
      );
    } else {
      for (const v of VERBS) {
        log(`${v.id.padEnd(30)} ${v.expect === 'expected-disabled' ? '[expected-disabled] ' : ''}${v.goal}`);
        log(`${' '.repeat(31)}seed: ${v.seed}`);
        log(`${' '.repeat(31)}selector: ${v.selector}`);
      }
    }
    return;
  }
  if (args.guardFixture) {
    runGuardFixture();
    return;
  }

  const known = new Set(VERBS.map((v) => v.id));
  const unknown = args.only.filter((id) => !known.has(id));
  if (unknown.length) {
    process.stderr.write(`verb-smoke: unknown --only id(s): ${unknown.join(', ')}\nvalid ids: ${[...known].join(', ')}\n`);
    process.exitCode = 2;
    return;
  }
  const selected = args.only.length ? VERBS.filter((v) => args.only.includes(v.id)) : VERBS;
  if (!selected.length) {
    process.stderr.write('verb-smoke: no verbs selected\n');
    process.exitCode = 2;
    return;
  }

  let shotsDir = null;
  if (args.shots) {
    shotsDir = path.resolve(args.shots);
    await mkdir(shotsDir, { recursive: true });
  }

  const rawJobs = args.jobs ?? Number(process.env.VERB_SMOKE_JOBS || 1);
  const jobs = Number.isFinite(rawJobs) ? Math.max(1, Math.min(8, Math.floor(rawJobs))) : 1;
  const lanes = Math.min(jobs, selected.length);

  // Never build silently: a concurrent `npm run build` may be rewriting dist while
  // the smoke runs, so the default is "run the dist bundle as it is" + a stale note.
  let haveDist = true;
  try {
    await stat(path.join(REPO_ROOT, 'dist', 'index.html'));
  } catch {
    haveDist = false;
  }
  const stale = await distIsStale();
  let builtNow = false;
  if (args.build === true || !haveDist) {
    log(`[verb-smoke] npm run build (${args.build === true ? '--build' : 'dist/index.html is missing'})…`);
    const tBuild = Date.now();
    const res = spawnSync('npm', ['run', 'build'], { cwd: REPO_ROOT, stdio: 'pipe', encoding: 'utf8' });
    if (res.status !== 0) {
      process.stderr.write(`verb-smoke: production build failed (exit ${res.status}):\n${oneLine(res.stderr || res.stdout || '', 2000)}\n`);
      process.exitCode = 1;
      return;
    }
    builtNow = true;
    log(`[verb-smoke] build finished in ${((Date.now() - tBuild) / 1000).toFixed(1)}s`);
  }
  log(
    `[verb-smoke] ${selected.length} verb(s) · ${lanes} lane${lanes > 1 ? 's' : ''} (fresh Chrome + server per verb) · ` +
      `${args.swiftshader ? 'swiftshader' : 'hardware GPU'} · dist ${builtNow ? `rebuilt ${(await stat(path.join(REPO_ROOT, 'dist', 'index.html'))).mtime.toISOString()}` : stale ? 'LOOKS STALE (older than src)' : 'fresh'} · ` +
      `E2E_CHROME_NO_SANDBOX=${process.env.E2E_CHROME_NO_SANDBOX || '(unset)'}`
  );
  if (!builtNow && stale) {
    log('[verb-smoke] note: dist/index.html is older than src — the smoke tests the bundle currently in dist; run `npm run build` (or pass --build) if you changed source.');
  }

  const entries = new Array(selected.length).fill(null);
  let cursor = 0;
  const laneWorker = async (lane) => {
    for (;;) {
      const idx = cursor++;
      if (idx >= selected.length) return;
      const verb = selected[idx];
      let entry;
      try {
        entry = await runVerb(verb, { shotsDir, lanes });
      } catch (e) {
        // Only a global failure (Chrome launch, driver import, …) lands here.
        entry = {
          id: verb.id,
          seed: verb.seed,
          selector: verb.selector,
          enabledBeforeClick: false,
          error: `verb-smoke could not run: ${oneLine(e?.message || String(e), 600)}`,
          status: 'failed',
          marker: null,
          durationMs: 0,
        };
      }
      entries[idx] = entry;
      log(entryLine(entry));
    }
  };
  await Promise.all(Array.from({ length: lanes }, (_, i) => laneWorker(i)));

  const passed = entries.filter((e) => e.status === 'passed').length;
  const failed = entries.filter((e) => e.status === 'failed').length;
  const expectedDisabled = entries.filter((e) => e.status === 'expected-disabled').length;
  const exitCode = exitCodeFor(entries);
  const summary = {
    ok: exitCode === 0,
    verbs: entries.length,
    passed,
    failed,
    expectedDisabled,
    durationMs: Date.now() - startedAt,
    jobs: lanes,
    distStale: stale && !builtNow,
    entries,
  };

  if (args.out) await writeFile(path.resolve(args.out), `${JSON.stringify(summary, null, 2)}\n`);
  if (args.json) {
    process.stdout.write(`${JSON.stringify(summary, null, 2)}\n`);
  } else {
    log('');
    log(
      `── verb-smoke: ${summary.verbs} verbs · ${passed} passed · ${failed} failed · ${expectedDisabled} expected-disabled · ${(summary.durationMs / 1000).toFixed(1)}s wall · ${lanes} lane${lanes > 1 ? 's' : ''} ──`
    );
    if (failed) {
      log('FAILED VERBS:');
      for (const e of entries.filter((x) => x.status === 'failed')) log(`  ✗ ${e.id}: ${oneLine(e.error, 500)}`);
    }
    if (expectedDisabled) {
      log('EXPECTED-DISABLED (gated by design, not a failure):');
      for (const e of entries.filter((x) => x.status === 'expected-disabled')) log(`  · ${e.id}: ${oneLine(e.cta?.reason, 220)}`);
    }
    log(exitCode === 0 ? 'RESULT: OK' : 'RESULT: FAILED');
  }
  process.exitCode = exitCode;
}

const entryDirect = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (entryDirect) {
  main().catch((e) => {
    process.stderr.write(`verb-smoke fatal: ${e?.stack || e}\n`);
    process.exitCode = 2;
  });
}

