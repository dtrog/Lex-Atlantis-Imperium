#!/usr/bin/env node
/**
 * W2-PSYCH-02 — Rehabilitate writes the twin.
 *
 * Seeds a Hegemon Psychiatrist campaign whose one inmate is enslaved and feral
 * (the condition lives on the `slave_asylum_<id>` twin). Before care the ward
 * card prints `psyche 40 · Feral` with `data-psych-state="feral"`; after one
 * Rehabilitate click it prints `psyche 70 · Steady` with
 * `data-psych-state="steady"`, and the twin in the autosave archive carries
 * `psychState: 'steady'` plus the care stamp. A save → reload → Quick Resume
 * keeps the steadied label.
 *
 * Run: E2E_CHROME_NO_SANDBOX=1 node tests/e2e/asylum-twin-care.mjs
 */
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, sleep } from './app-driver.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT_DIR = path.join(REPO_ROOT, 'docs', 'screenshots');
const SAVE_STORAGE_KEY = 'lex_atlantis_imperium_slots_v2';
const SAVE_DIALOG = '[aria-labelledby="save-load-modal-title"]';
const SHOT = path.join(OUT_DIR, 'asylum-twin-care-live.png');
const INMATE_ID = 'inmate_e2e_enslaved';
const TWIN_ID = `slave_asylum_${INMATE_ID}`;

const driver = await AppDriver.start({
  build: process.env.CIVIC_E2E_BUILD === '1',
  swiftshader: process.env.SWIFTSHADER === '1',
});

async function evaluateRetry(fnOrExpr, ...args) {
  let lastErr = null;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    try {
      return await driver.cdp.evaluate(fnOrExpr, ...args);
    } catch (err) {
      lastErr = err;
      await sleep(250);
    }
  }
  throw lastErr;
}

async function waitForCondition(fnOrExpr, timeoutMs, pollMs, message, args = []) {
  const deadline = Date.now() + timeoutMs;
  let lastErr = null;
  while (Date.now() < deadline) {
    try {
      const value = await evaluateRetry(fnOrExpr, ...args);
      if (value) return value;
    } catch (err) {
      lastErr = err;
    }
    await sleep(pollMs);
  }
  throw new Error(message + ' (after ' + timeoutMs + 'ms)' + (lastErr ? ' [lastErr: ' + lastErr.message + ']' : ''));
}

/** Replace the autosave archive with a seeded Hegemon / Psychiatrist campaign and load it. */
async function seed() {
  await driver.activateButtonByText(/^Save$/i);
  await waitForCondition((sel) => Boolean(document.querySelector(sel)), 5000, 40, 'Save dialog did not open', [SAVE_DIALOG]);
  await waitForCondition(
    (sel) => Array.from(document.querySelectorAll(sel + ' button')).some((b) => /^Load Autosave$/i.test((b.textContent || '').trim())),
    5000,
    40,
    'No Load Autosave action',
    [SAVE_DIALOG],
  );

  const seeded = await evaluateRetry(
    (key) => {
      const archive = JSON.parse(localStorage.getItem(key) || 'null');
      const camp = archive?.autosave?.payload?.campaign;
      if (!camp) return 'no autosave campaign';
      camp.vetting.duelWon = true;
      camp.vetting.completed = true;
      camp.vetting.passedInquiryIds = (camp.vetting.inquiries || []).map((i) => i.id);
      // The legitimate office chain (civis -> legifer -> psychiatrist) so the
      // save repair keeps the Psychiatrist's seat instead of pruning a forgery.
      camp.unlockedOfficeIds = Array.from(
        new Set([...(camp.unlockedOfficeIds || []), 'civis', 'legifer', 'psychiatrist']),
      );
      // Stage 5 (dominance 45) and the Psychiatrist's office: the ward is open.
      camp.currentOfficeId = 'psychiatrist';
      camp.cycle = 3;
      camp.dominance = 45;
      camp.dinarii = 3000;
      camp.energyStockpile = 400;
      camp.ethicalScore = 0;
      camp.asylumInmates = [
        {
          id: 'inmate_e2e_enslaved',
          name: 'Mad Livia',
          originKind: 'citizen',
          originId: 'agent_livia',
          psyche: 40,
          disorder: 'Paranoid delusions',
          criminalRecord: 50,
          institutionalized: true,
          enslaved: true,
          tortured: false,
          committedCycle: 1,
          // Wave 19 enslavement moved the condition to the twin and steadied
          // the ward record — the arena reads the twin, not this row.
          psychState: 'steady',
        },
      ];
      camp.slaves = [
        ...(camp.slaves || []).filter((s) => s.id !== 'slave_asylum_inmate_e2e_enslaved'),
        {
          id: 'slave_asylum_inmate_e2e_enslaved',
          name: 'Mad Livia',
          gender: 'female',
          origin: 'Insane Asylum',
          capturedCycle: 1,
          stats: { might: 4, agility: 4, intellect: 4, charisma: 3, cunning: 4, resilience: 3 },
          working: false,
          health: 60,
          workRate: 30,
          rations: 'full',
          psychState: 'feral',
        },
      ];
      localStorage.setItem(key, JSON.stringify(archive));
      return 'ok';
    },
    SAVE_STORAGE_KEY,
  );
  assert.equal(seeded, 'ok');

  await driver.activateButtonByText(/^Load Autosave$/i, SAVE_DIALOG);
  await waitForCondition((sel) => !document.querySelector(sel), 5000, 40, 'Save dialog did not close', [SAVE_DIALOG]);
  await sleep(900);
}

async function openPolityTab(subtab) {
  const hasTabs = await evaluateRetry(() => Boolean(document.querySelector('[data-testid="polity-subtab-citizens"]')));
  if (!hasTabs) {
    await driver.clickNavTab(/^Polity$/i);
    await waitForCondition(
      () => Boolean(document.querySelector('[data-testid="polity-subtab-citizens"]')),
      10000,
      60,
      'Polity tabs did not mount',
    );
  }
  // A DOM click: the sticky subtab bar can sit under the global header when the
  // page is scrolled, so a coordinate click is not reliable after a state change.
  const clickedTab = await evaluateRetry(
    (sel) => {
      const el = document.querySelector(sel);
      if (!el) return false;
      el.click();
      return true;
    },
    `[data-testid="polity-subtab-${subtab}"]`,
  );
  assert.equal(clickedTab, true, `the polity subtab ${subtab} exists`);
  await sleep(350);
}

async function readRow() {
  return await evaluateRetry((id) => {
    const n = document.querySelector(`[data-testid="inmate-psych-state-${id}"]`);
    if (!n) return null;
    const btn = document.querySelector(`[data-testid="inmate-rehabilitate-${id}"]`);
    return {
      text: (n.textContent || '').replace(/\s+/g, ' ').trim(),
      psych: n.getAttribute('data-psych-state'),
      rehabilitateDisabled: btn ? Boolean(btn.disabled) : null,
      dischargeShown: Boolean(document.querySelector(`[data-testid="inmate-discharge-${id}"]`)),
    };
  }, INMATE_ID);
}

async function twinInArchive() {
  return await evaluateRetry((key, twinId) => {
    const archive = JSON.parse(localStorage.getItem(key) || 'null');
    const camp = archive?.autosave?.payload?.campaign;
    if (!camp) return null;
    const twin = (camp.slaves || []).find((s) => s.id === twinId);
    return twin ? { psychState: twin.psychState, lastCareCycle: twin.lastCareCycle } : null;
  }, SAVE_STORAGE_KEY, TWIN_ID);
}

const result = { script: 'asylum-twin-care', steps: [] };

try {
  await driver.resetAndBoot('?autostart=1');
  await sleep(700);
  await seed();

  // ---- The ward card reads the twin: psyche 40 · Feral, Rehabilitate offered --
  await openPolityTab('citizens');
  await waitForCondition(
    (id) => Boolean(document.querySelector(`[data-testid="inmate-psych-state-${id}"]`)),
    8000,
    60,
    'the Insane Asylum section did not show the enslaved patient',
    [INMATE_ID],
  );
  const before = await readRow();
  assert.match(before.text, /psyche 40 · Feral/, 'the enslaved patient reads feral through the twin');
  assert.equal(before.psych, 'feral');
  assert.equal(before.rehabilitateDisabled, false, 'care is offered on the enslaved patient');
  assert.equal(before.dischargeShown, false, 'an enslaved patient is never discharged');
  result.steps.push({ before });

  // ---- One Rehabilitate click: the label and the twin both turn steady --------
  const clicked = await evaluateRetry((id) => {
    const btn = document.querySelector(`[data-testid="inmate-rehabilitate-${id}"]`);
    if (!btn || btn.disabled) return false;
    btn.click();
    return true;
  }, INMATE_ID);
  assert.equal(clicked, true, 'the Rehabilitate button was clickable');

  await waitForCondition(
    (id) => {
      const n = document.querySelector(`[data-testid="inmate-psych-state-${id}"]`);
      return n && n.getAttribute('data-psych-state') === 'steady' && /psyche 70 · Steady/.test(n.textContent || '');
    },
    6000,
    80,
    'care did not steady the label (the twin was not written)',
    [INMATE_ID],
  );
  const after = await readRow();
  assert.equal(after.psych, 'steady');
  assert.match(after.text, /psyche 70 · Steady/);
  assert.equal(after.rehabilitateDisabled, true, 'care is once per cycle');
  await writeFile(SHOT, await driver.cdp.captureScreenshot());
  result.steps.push({ after, shot: SHOT });

  // ---- The twin in the autosave archive is steady and stamped -----------------
  const twinAfter = await waitForCondition(
    (key, twinId) => {
      const archive = JSON.parse(localStorage.getItem(key) || 'null');
      const camp = archive?.autosave?.payload?.campaign;
      if (!camp) return null;
      const t = (camp.slaves || []).find((s) => s.id === twinId);
      return t && t.psychState === 'steady' && typeof t.lastCareCycle === 'number'
        ? { psychState: t.psychState, lastCareCycle: t.lastCareCycle }
        : null;
    },
    6000,
    80,
    'the autosave archive did not record the steadied twin',
    [SAVE_STORAGE_KEY, TWIN_ID],
  );
  assert.equal(twinAfter.psychState, 'steady');
  assert.equal(twinAfter.lastCareCycle, 3, 'the twin carries this cycle’s care stamp');
  result.steps.push({ twinAfter });

  // ---- Save → reload → Quick Resume: the steadied twin persists ----------------
  const rawArchive = await evaluateRetry((key) => localStorage.getItem(key), SAVE_STORAGE_KEY);
  assert.ok(rawArchive && rawArchive.includes(TWIN_ID));
  await driver.relaunchBrowser();
  await driver.resetAndBoot('', { clearStorage: false });
  await evaluateRetry((key, raw) => localStorage.setItem(key, raw), SAVE_STORAGE_KEY, rawArchive);
  await driver.reload();
  await sleep(500);
  await driver.waitFor(
    () => Array.from(document.querySelectorAll('button')).some((b) => /^Quick Resume$/i.test((b.textContent || '').trim())),
    8000,
    60,
    'no Quick Resume button after the reload',
  );
  await driver.clickButton(/^Quick Resume$/i);
  await sleep(1800);
  await openPolityTab('citizens');
  await waitForCondition(
    (id) => {
      const n = document.querySelector(`[data-testid="inmate-psych-state-${id}"]`);
      return n && n.getAttribute('data-psych-state') === 'steady';
    },
    10000,
    80,
    'the steadied label did not survive Quick Resume',
    [INMATE_ID],
  );
  const resumed = await readRow();
  assert.equal(resumed.psych, 'steady');
  assert.match(resumed.text, /psyche 70 · Steady/);
  const twinAfterReload = await twinInArchive();
  assert.equal(twinAfterReload.psychState, 'steady');
  result.steps.push({ afterReload: { psych: resumed.psych } });

  result.ok = true;
  console.log(JSON.stringify(result, null, 2));
} catch (err) {
  console.error('ASYLUM-TWIN-CARE E2E FAILED:', err?.stack || err);
  process.exitCode = 1;
} finally {
  await driver.close().catch(() => {});
}
