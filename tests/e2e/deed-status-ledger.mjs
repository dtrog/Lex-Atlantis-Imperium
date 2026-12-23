#!/usr/bin/env node
/**
 * W2-PSY-16 — a household status is not a deed.
 *
 * Seeds a Hegemon household whose spouse carries an alcoholism counter. The
 * App's status watcher fires the Alcoholic status film. Before Wave 30 the
 * Censor's Ledger printed DEED WEIGHT 8 / NOTORIETY +4 for a deed nothing
 * records; now a status scene prints only the CYCLE row (the household
 * ledger's own stamp). The brand card itself (Alcoholic) still shows.
 *
 * Captures docs/screenshots/deed-status-ledger-live.png.
 *
 * Run: E2E_CHROME_NO_SANDBOX=1 node tests/e2e/deed-status-ledger.mjs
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
const SHOT = path.join(OUT_DIR, 'deed-status-ledger-live.png');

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

/** Replace the autosave archive with a Hegemon household carrying an alcoholic spouse. */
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
      camp.unlockedOfficeIds = Array.from(new Set([...(camp.unlockedOfficeIds || []), 'civis', 'legifer']));
      camp.cycle = 3;
      camp.dominance = 45;
      camp.dinarii = 3000;
      camp.ethicalScore = 0;
      camp.dynasty = { ...camp.dynasty, spouseName: 'Livia Corvus', spouseAgentId: 'agent_livia', heirs: [] };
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
        // No dependent yet — the film must fire on the pour, not on the load.
        alcoholism: 0,
      };
      camp.slaves = [];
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

const result = { script: 'deed-status-ledger', steps: [] };

try {
  await driver.resetAndBoot('?autostart=1');
  await sleep(700);
  await seed();

  // ---- Pour the spouse one drink: the status film fires on the transition ----
  await openPolityTab('lineage');
  await waitForCondition(
    () => Boolean(document.querySelector('[data-testid="household-hub-panel"]')),
    10000,
    60,
    'the Household hub did not mount on the lineage tab',
  );
  await evaluateRetry(() => {
    const tab = document.querySelector('[data-testid="household-hub-tab-tavern"]');
    if (tab) tab.click();
    return Boolean(tab);
  });
  await sleep(250);
  const poured = await evaluateRetry(() => {
    const btns = Array.from(document.querySelectorAll('[data-testid="household-hub-panel"] button'));
    const serve = btns.find((b) => /^Serve Spouse$/i.test((b.textContent || '').trim()));
    if (!serve || serve.disabled) return false;
    serve.click();
    return true;
  });
  assert.equal(poured, true, 'Serve Spouse is available in the tavern tab');

  // ---- The Alcoholic status film opens with a CYCLE-only ledger ---------------
  await waitForCondition(
    () => Boolean(document.querySelector('[data-testid="deed-cinematic"]')),
    10000,
    60,
    'the Alcoholic status film did not open',
  );
  const root = await evaluateRetry(() => {
    const el = document.querySelector('[data-testid="deed-cinematic"]');
    return el ? { dataDeed: el.getAttribute('data-deed'), dataPhase: el.getAttribute('data-phase') } : null;
  });
  assert.ok(root, 'the cinematic root exists');
  assert.equal(root.dataDeed, 'alcoholic', 'the scene is the household status, not a deed');
  result.steps.push({ opened: root });

  const ledger = await waitForCondition(
    () => {
      const rows = Array.from(document.querySelectorAll('[data-testid="deed-cinematic-ledger"] [data-testid="deed-ledger-value"]'));
      if (!rows.length) return null;
      return rows.map((n) => (n.textContent || '').trim());
    },
    6000,
    60,
    'the ledger did not render',
  );
  assert.deepEqual(ledger, ['3'], 'a status scene prints only the CYCLE row (no DEED WEIGHT, no NOTORIETY)');
  const ledgerText = await evaluateRetry(() => {
    const el = document.querySelector('[data-testid="deed-cinematic-ledger"]');
    return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : '';
  });
  assert.ok(!/DEED WEIGHT/.test(ledgerText), 'no DEED WEIGHT row for a status');
  assert.ok(!/NOTORIETY/.test(ledgerText), 'no NOTORIETY row for a status');
  result.steps.push({ ledger });

  // The brand card still names the status.
  const title = await evaluateRetry(() => {
    const el = document.querySelector('[data-testid="deed-cinematic-title"]');
    return el ? (el.textContent || '').trim() : null;
  });
  if (title !== null) assert.equal(title, 'Alcoholic');
  await writeFile(SHOT, await driver.cdp.captureScreenshot());
  result.steps.push({ shot: SHOT, title });

  // ---- Skip the brand after its first beat, then no second film ---------------
  await waitForCondition(
    () => {
      const el = document.querySelector('[data-testid="deed-cinematic"]');
      return el && el.getAttribute('data-deed-skip') === 'true';
    },
    4000,
    60,
    'the brand never became skippable',
  );
  await evaluateRetry(() => {
    const el = document.querySelector('[data-testid="deed-cinematic"]');
    const btns = Array.from(el?.querySelectorAll('button') || []);
    const skip = btns.find((b) => /Skip the brand/.test(b.textContent || ''));
    if (skip) skip.click();
    return Boolean(skip);
  });
  await waitForCondition(
    () => !document.querySelector('[data-testid="deed-cinematic"]'),
    5000,
    60,
    'the status film did not close after Skip',
  );
  await sleep(800);
  const reopened = await evaluateRetry(() => Boolean(document.querySelector('[data-testid="deed-cinematic"]')));
  assert.equal(reopened, false, 'the status film announces once');
  result.steps.push({ closedAfterSkip: true, announcedOnce: true });

  result.ok = true;
  console.log(JSON.stringify(result, null, 2));
} catch (err) {
  console.error('DEED-STATUS-LEDGER E2E FAILED:', err?.stack || err);
  process.exitCode = 1;
} finally {
  await driver.close().catch(() => {});
}
