#!/usr/bin/env node
/**
 * W2-PSYCH-01 — Discharge the cured.
 *
 * Seeds a Hegemon Psychiatrist campaign with three asylum inmates. The one who
 * is steady and whole (psyche 100) can be discharged from the Insane Asylum:
 *   - the Discharge button appears only for that patient (not at 99, not for
 *     the other grey patients);
 *   - before the click the Psychiatrist's arena-calling spectacle select still
 *     offers the cured patient among its options;
 *   - after the click the ward row is gone, the household roster shows the
 *     returned heir (Aemilia Corvus, same id) and the spectacle list no longer
 *     offers the discharged id;
 *   - the result is in the autosave archive, and survives a save → reload →
 *     Quick Resume.
 * Captures docs/screenshots/asylum-discharge-live.png.
 *
 * Run: E2E_CHROME_NO_SANDBOX=1 node tests/e2e/asylum-discharge.mjs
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
const SHOT = path.join(OUT_DIR, 'asylum-discharge-live.png');

const CURED_ID = 'inmate_e2e_cured';
const CURED_ORIGIN = 'heir_e2e_cured';
const GREY_1 = 'inmate_e2e_grey';
const GREY_2 = 'inmate_e2e_grey2';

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
      const stats = { might: 34, agility: 42, intellect: 50, charisma: 50, cunning: 31, resilience: 36 };
      camp.vetting.duelWon = true;
      camp.vetting.completed = true;
      camp.vetting.passedInquiryIds = (camp.vetting.inquiries || []).map((i) => i.id);
      // The legitimate office chain (civis -> legifer -> psychiatrist) so the
      // save repair keeps the Psychiatrist's seat instead of pruning a forgery.
      camp.unlockedOfficeIds = Array.from(
        new Set([...(camp.unlockedOfficeIds || []), 'civis', 'legifer', 'psychiatrist']),
      );
      // Stage 5 (dominance 45) and the Psychiatrist's office: the asylum, the
      // discharge and the arena callings are all reachable on one screen.
      camp.currentOfficeId = 'psychiatrist';
      camp.cycle = 3;
      camp.dominance = 45;
      camp.dinarii = 3000;
      camp.energyStockpile = 400;
      camp.amsTreasury = 500;
      camp.ethicalScore = 0;
      camp.alignment = { ...(camp.alignment || {}), ethicalDebt: 0 };
      camp.characterStats = { ...(camp.characterStats || {}), ...stats };
      camp.stats = { ...(camp.stats || {}), lawsDrafted: 1, schemesExecuted: 1 };
      camp.dynasty = {
        ...camp.dynasty,
        spouseName: 'Livia Corvus',
        spouseAgentId: 'agent_livia',
        heirs: [],
      };
      camp.spouseState = {
        mood: 'content',
        grievance: 0,
        demand: null,
        abuseHousehold: false,
        substanceAbuse: false,
        committedToAsylum: false,
        runaway: false,
        lastStepCycle: 0,
        childrenHappy: 50,
        abuseToleratedCycles: 0,
        disciplineBackfires: 0,
      };
      const template = (camp.autonomousAgents || [])[0] || {};
      camp.autonomousAgents = [
        ...(camp.autonomousAgents || []).filter((a) => a.id !== 'agent_livia'),
        { ...template, id: 'agent_livia', name: 'Livia Corvus', role: template.role || 'matron', ethicalScore: -60, loyalty: 20 },
      ];
      camp.asylumInmates = [
        {
          id: 'inmate_e2e_cured',
          name: 'Aemilia Corvus',
          originKind: 'heir',
          originId: 'heir_e2e_cured',
          psyche: 100,
          disorder: 'Acute grief',
          criminalRecord: 20,
          institutionalized: true,
          enslaved: false,
          tortured: false,
          committedCycle: 1,
          psychState: 'steady',
        },
        {
          id: 'inmate_e2e_grey',
          name: 'Grey Witness',
          originKind: 'citizen',
          originId: 'agent_e2e_grey',
          psyche: 40,
          disorder: 'Paranoid delusions',
          criminalRecord: 50,
          institutionalized: true,
          enslaved: false,
          tortured: false,
          committedCycle: 1,
          psychState: 'feral',
        },
        {
          id: 'inmate_e2e_grey2',
          name: 'Second Grey',
          originKind: 'citizen',
          originId: 'agent_e2e_grey2',
          psyche: 55,
          disorder: 'Melancholy',
          criminalRecord: 30,
          institutionalized: true,
          enslaved: false,
          tortured: false,
          committedCycle: 2,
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

async function readAsylum() {
  return await evaluateRetry(() => {
    const nodes = Array.from(document.querySelectorAll('[data-testid^="inmate-psych-state-"]'));
    return {
      count: nodes.length,
      rows: nodes.map((n) => ({
        testid: n.getAttribute('data-testid'),
        text: (n.textContent || '').replace(/\s+/g, ' ').trim(),
        psych: n.getAttribute('data-psych-state'),
      })),
      dischargeButtons: Array.from(document.querySelectorAll('[data-testid^="inmate-discharge-"]')).map((n) =>
        n.getAttribute('data-testid'),
      ),
    };
  });
}

/** Expand the Psychiatrist calling and return its spectacle-subject option ids. */
async function readPsychiatristSpectacleOptions() {
  await openPolityTab('arena');
  await waitForCondition(
    () => Boolean(document.querySelector('[data-testid="arena-command-deck"]')),
    8000,
    60,
    'Arena command deck did not mount',
  );
  await evaluateRetry(() => {
    const el = document.querySelector('[data-testid="arena-view-offices"]');
    if (el) el.click();
    return Boolean(el);
  });
  await sleep(200);
  await waitForCondition(() => Boolean(document.querySelector('[data-testid="arena-callings"]')), 8000, 60, 'Arena callings panel did not mount');
  const expanded = await evaluateRetry(() => {
    const t = document.querySelector('[data-testid="arena-calling-toggle-psychiatrist"]');
    if (!t) return 'no-toggle';
    if (t.getAttribute('aria-expanded') !== 'true') t.click();
    return 'ok';
  });
  assert.equal(expanded, 'ok', 'the Psychiatrist calling has a toggle');
  await waitForCondition(
    () => Boolean(document.querySelector('[data-testid="arena-calling-spectacle-subject-psychiatrist"]')),
    5000,
    60,
    'Psychiatrist spectacle subject select did not render',
  );
  await sleep(150);
  return await evaluateRetry(() => {
    const sel = document.querySelector('[data-testid="arena-calling-spectacle-subject-psychiatrist"]');
    return sel ? Array.from(sel.options).map((o) => o.value) : [];
  });
}

const result = { script: 'asylum-discharge', steps: [] };

try {
  await driver.resetAndBoot('?autostart=1');
  await sleep(700);

  await seed();

  // ---- The ward: 100 · Steady shows the button; 99 and the grey do not ------
  await openPolityTab('citizens');
  await waitForCondition(
    () => Boolean(document.querySelector(`[data-testid="inmate-psych-state-${'inmate_e2e_cured'}"]`)),
    8000,
    60,
    'the Insane Asylum section did not show the seeded patient',
  );
  const before = await readAsylum();
  assert.equal(before.count, 3, 'three seeded patients sit in the ward');
  const cured = before.rows.find((r) => r.testid === `inmate-psych-state-${CURED_ID}`);
  assert.ok(cured, 'the cured patient row is rendered');
  assert.match(cured.text, /psyche 100 · Steady/, 'the cured patient reads psyche 100 · Steady');
  assert.equal(cured.psych, 'steady');
  const grey = before.rows.find((r) => r.testid === `inmate-psych-state-${GREY_1}`);
  assert.match(grey.text, /psyche 40 · Feral/);
  assert.deepEqual(
    before.dischargeButtons,
    [`inmate-discharge-${CURED_ID}`],
    'Discharge is offered only to the steady patient at psyche 100',
  );
  result.steps.push({ before: before.rows.map((r) => r.text), dischargeButtons: before.dischargeButtons });

  // ---- Before discharge: the Psychiatrist's arena spectacle offers the cured id
  const optionsBefore = await readPsychiatristSpectacleOptions();
  assert.ok(
    optionsBefore.includes(CURED_ID),
    'before discharge the spectacle select offers the cured patient, saw: ' + JSON.stringify(optionsBefore),
  );
  result.steps.push({ spectacleBefore: optionsBefore });

  // ---- Discharge ------------------------------------------------------------
  await openPolityTab('citizens');
  await driver.clickSelector(`[data-testid="inmate-discharge-${CURED_ID}"]`);
  await waitForCondition(
    () => !document.querySelector(`[data-testid="inmate-psych-state-${'inmate_e2e_cured'}"]`),
    6000,
    60,
    'the discharged patient is still in the ward',
  );
  await sleep(300);
  const after = await readAsylum();
  assert.equal(after.count, 2, 'the ward lost exactly the discharged patient');
  assert.equal(
    after.rows.some((r) => r.testid === `inmate-psych-state-${CURED_ID}`),
    false,
    'no asylum row for the discharged patient remains',
  );

  // ---- The Psychiatrist's arena spectacle no longer offers the discharged id --
  const optionsAfter = await readPsychiatristSpectacleOptions();
  assert.equal(
    optionsAfter.includes(CURED_ID),
    false,
    'after discharge the spectacle select no longer offers the discharged id, saw: ' + JSON.stringify(optionsAfter),
  );
  assert.equal(optionsAfter.length, 2, 'the other two patients remain fieldable');
  result.steps.push({ spectacleAfter: optionsAfter });

  // ---- The household roster has the returned heir, steady and whole ---------
  await openPolityTab('lineage');
  const heirShown = await waitForCondition(
    () => {
      const cards = Array.from(document.querySelectorAll('[data-testid="domus-heir-card"]'));
      return cards.some((c) => /Aemilia Corvus/.test(c.textContent || '')) || /Aemilia Corvus/.test(document.body.innerText || '');
    },
    7000,
    80,
    'the returned heir did not appear in the household roster',
  );
  assert.equal(heirShown, true);
  await sleep(250);
  await writeFile(SHOT, await driver.cdp.captureScreenshot());
  result.steps.push({ returnedHeirShown: true, shot: SHOT });

  // ---- Persistence: the autosave archive carries the discharge --------------
  const persisted = await waitForCondition(
    (key, curedId, originId) => {
      const archive = JSON.parse(localStorage.getItem(key) || 'null');
      const camp = archive?.autosave?.payload?.campaign;
      if (!camp) return null;
      const heir = (camp.dynasty?.heirs || []).find((h) => h.id === originId);
      const inmateGone = !(camp.asylumInmates || []).some((i) => i.originId === originId);
      if (!heir || !inmateGone) return null;
      return { heirPsych: heir.psychState, heirPsyche: heir.psyche, inmates: (camp.asylumInmates || []).map((i) => i.id) };
    },
    6000,
    80,
    'the autosave archive did not record the discharge',
    [SAVE_STORAGE_KEY, CURED_ID, CURED_ORIGIN],
  );
  assert.equal(persisted.heirPsych, 'steady');
  assert.equal(persisted.heirPsyche, 100);
  assert.deepEqual(persisted.inmates, [GREY_1, GREY_2]);
  result.steps.push({ persisted });

  // ---- Save → reload → Quick Resume: the discharge is still true -------------
  const rawArchive = await evaluateRetry((key) => localStorage.getItem(key), SAVE_STORAGE_KEY);
  assert.ok(rawArchive && rawArchive.includes(CURED_ORIGIN));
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
    () => Boolean(document.querySelector(`[data-testid="inmate-psych-state-${'inmate_e2e_grey'}"]`)),
    10000,
    80,
    'the Insane Asylum did not return after Quick Resume',
  );
  const resumed = await readAsylum();
  assert.equal(resumed.count, 2, 'after reload the ward still has only the two grey patients');
  assert.equal(
    resumed.rows.some((r) => r.testid === `inmate-psych-state-${CURED_ID}`),
    false,
    'the discharged patient stays discharged after reload',
  );
  await openPolityTab('lineage');
  const heirAfterReload = await waitForCondition(
    () => /Aemilia Corvus/.test(document.body.innerText || ''),
    7000,
    80,
    'the returned heir did not survive the reload',
  );
  assert.equal(heirAfterReload, true);
  result.steps.push({ afterReload: { ward: resumed.count, heir: true } });

  result.ok = true;
  console.log(JSON.stringify(result, null, 2));
} catch (err) {
  console.error('ASYLUM-DISCHARGE E2E FAILED:', err?.stack || err);
  process.exitCode = 1;
} finally {
  await driver.close().catch(() => {});
}
