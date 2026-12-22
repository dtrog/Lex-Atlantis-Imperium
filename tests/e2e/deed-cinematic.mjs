#!/usr/bin/env node
/**
 * Wave 15 — the Censor's Ledger as 3D theatre.
 *
 * One seeded household commits adultery. That single action records the
 * `adultery` deed in `spouseDynamics.ts` and also stages the Domus "unlawful
 * bed" ceremony; when that ceremony closes, the queued DeedCinematic3D plays
 * the brand "Adulterer" with the notoriety ledger. This proves the
 * co-occurrence/queue path end-to-end.
 */
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, sleep } from './app-driver.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SHOT = path.join(REPO_ROOT, 'docs', 'screenshots', 'deed-cinematic-live.png');
const SAVE_STORAGE_KEY = 'lex_atlantis_imperium_slots_v2';
const SAVE_DIALOG = '[aria-labelledby="save-load-modal-title"]';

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
  throw new Error(`${message} (after ${timeoutMs}ms)${lastErr ? ` [lastErr: ${lastErr.message}]` : ''}`);
}

async function clickButtonByText(source, flags = 'i', rootSelector = 'body') {
  const clicked = await evaluateRetry(
    (src, fl, selector) => {
      const re = new RegExp(src, fl);
      const root = document.querySelector(selector) || document.body;
      const button = Array.from(root.querySelectorAll('button')).find(
        (candidate) =>
          !candidate.disabled &&
          candidate.getClientRects().length > 0 &&
          re.test((candidate.textContent || '').replace(/\s+/g, ' ').trim()),
      );
      if (!button) return false;
      button.click();
      return true;
    },
    source,
    flags,
    rootSelector,
  );
  assert.ok(clicked, `No enabled button matching /${source}/${flags} under ${rootSelector}`);
}

async function readDeedChamber() {
  return await evaluateRetry(() => {
    const root = document.querySelector('[data-testid="deed-cinematic"]');
    if (!root) return { mounted: false };
    const text = (testid) =>
      (document.querySelector(`[data-testid="${testid}"]`)?.textContent || '').replace(/\s+/g, ' ').trim();
    const close = document.querySelector('[data-testid="deed-cinematic-close"]');
    const wrap = document.querySelector('[data-testid="deed-cinematic-canvas-wrap"]');
    const ledger = Array.from(document.querySelectorAll('[data-testid="deed-cinematic-ledger"] [data-testid="deed-ledger-value"]')).map(
      (node) => (node.textContent || '').trim(),
    );
    return {
      mounted: true,
      deed: root.getAttribute('data-deed'),
      virtue: root.getAttribute('data-virtue'),
      phase: root.getAttribute('data-phase'),
      cast: root.getAttribute('data-cast'),
      heading: (document.querySelector('#deed-cinematic-title')?.textContent || '').replace(/\s+/g, ' ').trim(),
      phaseLabel: text('deed-cinematic-phase-label'),
      phaseLine: text('deed-phase-line'),
      primary: text('deed-cinematic-primary'),
      secondary: text('deed-cinematic-secondary'),
      ledger,
      ledgerText: text('deed-cinematic-ledger'),
      closeDisabled: close ? close.disabled : null,
      canvas: Boolean(wrap?.querySelector('canvas')),
    };
  });
}

try {
  await driver.resetAndBoot('?autostart=1');
  await sleep(700);

  // ---------------------------------------------------------------- seed spouse + slave via Save & Load
  await driver.activateButtonByText(/^Save$/i);
  await waitForCondition(
    () => Boolean(document.querySelector('[aria-labelledby="save-load-modal-title"]')),
    5000,
    40,
    'Save dialog did not open for the deed seed',
  );
  await waitForCondition(
    () =>
      Array.from(document.querySelectorAll('[aria-labelledby="save-load-modal-title"] button')).some((button) =>
        /^Load Autosave$/i.test((button.textContent || '').trim()),
      ),
    5000,
    40,
    'Save dialog did not offer Load Autosave',
  );
  const seeded = await evaluateRetry((key) => {
    const archive = JSON.parse(localStorage.getItem(key) || 'null');
    const camp = archive?.autosave?.payload?.campaign;
    if (!camp) return 'no autosave campaign';
    const stats = { might: 34, agility: 42, intellect: 50, charisma: 50, cunning: 31, resilience: 36 };
    camp.vetting.duelWon = true;
    camp.vetting.completed = true;
    camp.vetting.passedInquiryIds = (camp.vetting.inquiries || []).map((inquiry) => inquiry.id);
    camp.unlockedOfficeIds = ['aspirans', 'civis'];
    camp.currentOfficeId = 'civis';
    camp.cycle = 2;
    camp.dominance = 60;
    camp.dinarii = 3000;
    camp.energyStockpile = 400;
    camp.ethicalScore = 0;
    camp.notoriety = 0;
    camp.alignment = { ...(camp.alignment || {}), ethicalDebt: 0 };
    camp.dynasty = {
      ...camp.dynasty,
      spouseName: 'Livia Corvus',
      spouseAgentId: null,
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
    camp.slaves = [
      ...(camp.slaves || []).filter((slave) => slave.id !== 'slave_e2e_aelia'),
      {
        id: 'slave_e2e_aelia',
        name: 'Aelia the Bound',
        gender: 'female',
        origin: 'E2E Carthage',
        capturedCycle: 1,
        stats: { ...stats },
        working: false,
        health: 84,
        workRate: 50,
        rations: 'full',
      },
    ];
    localStorage.setItem(key, JSON.stringify(archive));
    return 'ok';
  }, SAVE_STORAGE_KEY);
  assert.equal(seeded, 'ok', `The autosave seed must succeed (got ${seeded})`);
  await driver.activateButtonByText(/^Load Autosave$/i, SAVE_DIALOG);
  await waitForCondition(
    () => !document.querySelector('[aria-labelledby="save-load-modal-title"]'),
    5000,
    40,
    'Save dialog did not close after loading the deed seed',
  );
  await sleep(900);

  // ---------------------------------------------------------------- navigate to the Domus and commit adultery
  await driver.clickNavTab(/^Polity$/i);
  await sleep(350);
  await driver.clickSelector('[data-testid="polity-subtab-lineage"]');
  await waitForCondition(
    () => Boolean(document.querySelector('[data-testid="household-hub-panel"]')),
    7000,
    50,
    'The Domus household hub did not mount on the lineage tab',
  );

  await waitForCondition(
    () =>
      Array.from(document.querySelectorAll('button')).some(
        (b) => !b.disabled && /^Adultery$/i.test((b.textContent || '').trim()),
      ),
    6000,
    50,
    'No enabled Adultery button in the spouse panel',
  );
  await clickButtonByText('Adultery');

  // Wave 24: Adultery now opens the stakes-first Rite of Consequence before
  // anything is committed. Read the stakes, then arm and seal the wager.
  await waitForCondition(
    () =>
      Array.from(document.querySelectorAll('[role="dialog"][aria-labelledby="rite-title"] button')).some(
        (button) => !button.disabled && /^Risk the bed$/i.test((button.textContent || '').trim())
      ),
    6000,
    50,
    'The adultery wager did not arm its "Risk the bed" button'
  );
  await clickButtonByText('Risk the bed');

  // The adultery ceremony plays first (co-occurrence). Play it through and close.
  await waitForCondition(
    () => document.querySelector('[data-testid="domus-cinematic"]')?.getAttribute('data-kind') === 'adultery',
    8000,
    60,
    'The adultery ceremony did not open',
  );
  await waitForCondition(
    () => document.querySelector('[data-testid="domus-cinematic"]')?.getAttribute('data-phase') === 'three',
    9000,
    50,
    'The adultery ceremony never reached beat III',
  );
  await waitForCondition(
    () => {
      const close = document.querySelector('[data-testid="domus-ceremony-close"]');
      return Boolean(close && !close.disabled);
    },
    5000,
    60,
    'The adultery ceremony Leave never unlocked',
  );
  await clickButtonByText('Close the Chamber');
  await waitForCondition(
    () => !document.querySelector('[data-testid="domus-cinematic"]'),
    8000,
    50,
    'The adultery ceremony did not close',
  );

  // The queued DeedCinematic3D now plays the Adulterer brand.
  await waitForCondition(
    () => document.querySelector('[data-testid="deed-cinematic"]')?.getAttribute('data-deed') === 'adultery',
    9000,
    60,
    'The Adulterer deed cinematic did not open after the ceremony closed',
  );
  const deed = await readDeedChamber();
  assert.equal(deed.mounted, true, 'the deed chamber must be mounted');
  assert.equal(deed.virtue, 'false', 'a negative deed is not a virtue');
  assert.equal(deed.heading, 'A BRAND IS EARNED', `the heading is a brand (got ${deed.heading})`);
  assert.equal(deed.primary, 'Adulterer', `brand is the primary value (got ${deed.primary})`);
  assert.equal(deed.secondary, 'Committed adultery', `the deed label is the secondary value (got ${deed.secondary})`);
  assert.equal(deed.canvas, true, 'a live 3D canvas is mounted');
  assert.equal(
    deed.cast,
    'censor,accused,witness-1,witness-2',
    'the Censor, the accused and two witnesses are staged under the brand',
  );
  assert.equal(deed.closeDisabled, true, 'Leave is locked until the rite ends');
  assert.match(deed.ledgerText, /DEED WEIGHT\s*12/, `the deed ledger shows the defining weight: ${deed.ledgerText}`);
  assert.match(deed.ledgerText, /NOTORIETY\s*\+6 · 6 \/ 100/, `the notoriety ledger shows the gain and total: ${deed.ledgerText}`);
  assert.ok(deed.ledger.some((v) => /^\+\d+ · \d+\s*\/\s*100$/.test(v)), `notoriety ledger value keeps its gain + /100: ${deed.ledger.join('/')}`);

  await waitForCondition(
    () => document.querySelector('[data-testid="deed-cinematic"]')?.getAttribute('data-phase') === 'three',
    9000,
    50,
    'The deed chamber never reached beat III',
  );
  await sleep(450);
  await writeFile(SHOT, await driver.cdp.captureScreenshot());

  await waitForCondition(
    () => {
      const close = document.querySelector('[data-testid="deed-cinematic-close"]');
      return Boolean(close && !close.disabled);
    },
    5000,
    60,
    'The deed chamber Leave never unlocked',
  );
  await clickButtonByText('Close the Ledger');
  await waitForCondition(
    () => !document.querySelector('[data-testid="deed-cinematic"]'),
    8000,
    50,
    'The deed chamber did not close',
  );

  // Persistence: the adultery deed and a raised notoriety are in the autosave.
  const persisted = await evaluateRetry((key) => {
    const archive = JSON.parse(localStorage.getItem(key) || 'null');
    const camp = archive?.autosave?.payload?.campaign;
    const deed = (camp?.deeds || []).find((d) => d.kind === 'adultery');
    return { hasDeed: Boolean(deed), notoriety: camp?.notoriety ?? null };
  }, SAVE_STORAGE_KEY);
  assert.equal(persisted.hasDeed, true, 'the adultery deed must persist to the autosave');
  assert.ok(persisted.notoriety > 0, `notoriety must rise above zero (got ${persisted.notoriety})`);

  await driver.clearErrorsAndAssertClean('deed-cinematic');

  console.log(
    JSON.stringify(
      {
        ok: true,
        deed: { kind: 'adultery', brand: 'Adulterer', target: 'Aelia the Bound', notoriety: persisted.notoriety },
        screenshot: SHOT,
      },
      null,
      2,
    ),
  );
} finally {
  await driver.close();
}
