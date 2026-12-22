#!/usr/bin/env node
/** Visible d100 regression: real seeded adultery roll, animation settle, ledger agreement, reduced motion. */
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, sleep } from './app-driver.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT_DIR = path.join(REPO_ROOT, 'docs', 'screenshots');
const SAVE_STORAGE_KEY = 'lex_atlantis_imperium_slots_v2';
const SAVE_DIALOG = '[aria-labelledby="save-load-modal-title"]';

const driver = await AppDriver.start({
  build: process.env.CIVIC_E2E_BUILD === '1',
  swiftshader: process.env.SWIFTSHADER === '1',
});

async function evaluateRetry(fnOrExpr, ...args) {
  let lastErr = null;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    try { return await driver.cdp.evaluate(fnOrExpr, ...args); } catch (err) { lastErr = err; await sleep(250); }
  }
  throw lastErr;
}

async function waitForCondition(fnOrExpr, timeoutMs, pollMs, message, args = []) {
  const deadline = Date.now() + timeoutMs;
  let lastErr = null;
  while (Date.now() < deadline) {
    try { const value = await evaluateRetry(fnOrExpr, ...args); if (value) return value; }
    catch (err) { lastErr = err; }
    await sleep(pollMs);
  }
  throw new Error(message + ' (after ' + timeoutMs + 'ms)' + (lastErr ? ' [lastErr: ' + lastErr.message + ']' : ''));
}

async function clickVisibleButton(source) {
  const clicked = await evaluateRetry((src) => {
    const re = new RegExp(src, 'i');
    const b = Array.from(document.querySelectorAll('button')).find((node) => {
      const r = node.getBoundingClientRect();
      return !node.disabled && r.width > 0 && r.height > 0 && re.test((node.textContent || '').replace(/\s+/g, ' ').trim());
    });
    if (!b) return false;
    b.click(); return true;
  }, source);
  assert.equal(clicked, true, 'No enabled visible button matching /' + source + '/i');
}

async function waitRitePrompt() {
  return await waitForCondition(() => {
    const dialog = document.querySelector('[role="dialog"][aria-labelledby="rite-title"]');
    if (!dialog) return null;
    return { title: (dialog.querySelector('#rite-title')?.textContent || '').trim(), text: (dialog.textContent || '').replace(/\s+/g, ' ').trim() };
  }, 6000, 50, 'The Rite of Consequence did not open');
}

async function sealRite(label) {
  const reSource = '^' + label + '$';
  await waitForCondition((src) => {
    const dialog = document.querySelector('[role="dialog"][aria-labelledby="rite-title"]');
    if (!dialog) return false;
    const re = new RegExp(src, 'i');
    return Array.from(dialog.querySelectorAll('button')).some((b) => !b.disabled && re.test((b.textContent || '').trim()));
  }, 5000, 50, 'The rite confirm button never armed: ' + label, [reSource]);
  await clickVisibleButton(reSource);
  await waitForCondition(() => !document.querySelector('[role="dialog"][aria-labelledby="rite-title"]'), 4000, 50, 'The rite prompt did not close after its seal');
}

async function waitChamber(kind) {
  await waitForCondition((wanted) => document.querySelector('[data-testid="domus-cinematic"]')?.getAttribute('data-kind') === wanted, 8000, 50, 'The ' + kind + ' chamber did not open', [kind]);
}

async function readDie() {
  return await evaluateRetry(() => {
    const el = document.querySelector('[data-testid="domus-luck-dice"]');
    const ledger = Array.from(document.querySelectorAll('[data-testid="domus-ceremony-ledger"] [data-testid="domus-ledger-value"]')).map((n) => (n.textContent || '').replace(/\s+/g, ' ').trim());
    if (!el) return { present: false, ledger };
    return {
      present: true, rolling: el.getAttribute('data-rolling'), face: el.getAttribute('data-face'), sides: el.getAttribute('data-sides'),
      threshold: el.getAttribute('data-threshold'), outcome: el.getAttribute('data-outcome'),
      aria: el.getAttribute('aria-label'), text: (el.textContent || '').replace(/\s+/g, ' ').trim(),
      ledger, ledgerText: ledger.join(' | '),
      ledgerWidth: document.querySelector('[data-testid="domus-ceremony-ledger"]')?.getBoundingClientRect().width,
      nodeWidth: el.getBoundingClientRect().width,
    };
  });
}

try {
  await driver.resetAndBoot('?autostart=1');
  await sleep(700);
  await driver.activateButtonByText(/^Save$/i);
  await waitForCondition(() => Boolean(document.querySelector('[aria-labelledby="save-load-modal-title"]')), 5000, 40, 'Save dialog did not open');
  await waitForCondition(() => Array.from(document.querySelectorAll('[aria-labelledby="save-load-modal-title"] button')).some((b) => /^Load Autosave$/i.test((b.textContent || '').trim())), 5000, 40, 'No Load Autosave action');
  const seeded = await evaluateRetry((key) => {
    const archive = JSON.parse(localStorage.getItem(key) || 'null');
    const camp = archive?.autosave?.payload?.campaign;
    if (!camp) return 'no autosave campaign';
    const stats = { might: 34, agility: 42, intellect: 50, charisma: 50, cunning: 31, resilience: 36 };
    camp.vetting.duelWon = true; camp.vetting.completed = true; camp.vetting.passedInquiryIds = (camp.vetting.inquiries || []).map((i) => i.id);
    camp.unlockedOfficeIds = ['aspirans', 'civis']; camp.currentOfficeId = 'civis';
    camp.cycle = 2; camp.dominance = 60; camp.dinarii = 3000; camp.energyStockpile = 400; camp.amsTreasury = 500; camp.ethicalScore = 0;
    camp.alignment = { ...(camp.alignment || {}), ethicalDebt: 0 };
    camp.characterStats = { ...(camp.characterStats || {}), ...stats }; camp.stats = { ...(camp.stats || {}), lawsDrafted: 1, schemesExecuted: 1 };
    camp.dynasty = { ...camp.dynasty, spouseName: 'Livia Corvus', spouseAgentId: null, heirs: [...(camp.dynasty.heirs || []).filter((h) => h.id !== 'heir_e2e_caius'), { id: 'heir_e2e_caius', name: 'Caius Corvus', gender: 'male', stats: { ...stats }, generation: 2, bornCycle: 0, ageCycles: 5, parentSpouseName: 'Livia Corvus', inheritedTraitIds: [], potentialStats: {}, doctrineFocus: 'Martial', isDesignatedHeir: true, tutoringLevel: 0, affinity: 22, politicalStance: 'Iron Tyranny', autonomyMood: 'Devoted', willingToJoinMission: false }] };
    camp.spouseState = { mood: 'content', grievance: 0, demand: null, abuseHousehold: false, substanceAbuse: false, committedToAsylum: false, runaway: false, lastStepCycle: 0, childrenHappy: 50, abuseToleratedCycles: 0, disciplineBackfires: 0 };
    camp.slaves = [...(camp.slaves || []).filter((s) => s.id !== 'slave_e2e_aelia'), { id: 'slave_e2e_aelia', name: 'Aelia the Bound', gender: 'female', origin: 'E2E Carthage', capturedCycle: 1, stats: { ...stats }, working: false, health: 84, workRate: 50, rations: 'full' }];
    localStorage.setItem(key, JSON.stringify(archive)); return 'ok';
  }, SAVE_STORAGE_KEY);
  assert.equal(seeded, 'ok');
  await driver.activateButtonByText(/^Load Autosave$/i, SAVE_DIALOG);
  await waitForCondition(() => !document.querySelector('[aria-labelledby="save-load-modal-title"]'), 5000, 40, 'Save dialog did not close');
  await sleep(800);
  await driver.clickNavTab(/^Polity$/i);
  await sleep(300);
  await driver.clickSelector('[data-testid="polity-subtab-lineage"]');
  await waitForCondition(() => Boolean(document.querySelector('[data-testid="household-hub-panel"]')), 7000, 50, 'Household hub did not mount');
  await waitForCondition(() => Array.from(document.querySelectorAll('button')).some((b) => { const r = b.getBoundingClientRect(); return !b.disabled && r.width > 0 && r.height > 0 && /^Adultery$/i.test((b.textContent || '').trim()); }), 6000, 50, 'No enabled visible Adultery button');

  await clickVisibleButton('^Adultery$');
  const adulteryRite = await waitRitePrompt();
  assert.equal(adulteryRite.title, 'The Curtained Room · Aelia the Bound');
  await sleep(650);
  await sealRite('Risk the bed');
  await waitChamber('adultery');

  const live = await readDie();
  assert.equal(live.present, true, 'The visible d100 is mounted in the chamber ledger');
  assert.equal(live.rolling, 'true', 'The d100 starts in its rolling state on chamber open');
  assert.equal(live.sides, '100'); assert.equal(live.threshold, '50');
  assert.match(live.aria || '', /Rolled|rolled/, 'The die has an accessible luck-check label');
  await writeFile(path.join(OUT_DIR, 'domus-luck-dice-rolling-live.png'), await driver.cdp.captureScreenshot());
  await waitForCondition(() => document.querySelector('[data-testid="domus-luck-dice"]')?.getAttribute('data-rolling') === 'false', 5000, 40, 'The d100 never settled');
  await sleep(520);
  const settled = await readDie();
  assert.equal(settled.rolling, 'false'); assert.equal(settled.face, '42', 'The visible face matches the engine-seeded 42');
  assert.equal(settled.outcome, 'CAUGHT');
  assert.match(settled.ledgerText, /42\s*\/\s*100.*50 TO CATCH.*CAUGHT/i, 'The die agrees with the ledger LUCK CHECK row');
  assert.match(settled.text, /42\s*\/\s*100/);
  assert.ok(settled.nodeWidth > 150, 'The die remains readable in the ledger card');
  assert.ok(settled.ledgerWidth >= 260, 'The widened ledger keeps the die and text side by side');
  await waitForCondition(() => document.querySelector('[data-testid="domus-cinematic"]')?.getAttribute('data-phase') === 'three', 6000, 50, 'The adultery chamber never reached beat III');
  await sleep(500);
  await writeFile(path.join(OUT_DIR, 'domus-luck-dice-settled-live.png'), await driver.cdp.captureScreenshot());
  await waitForCondition(() => { const c = document.querySelector('[data-testid="domus-ceremony-close"]'); return Boolean(c && !c.disabled); }, 6000, 50, 'Close the Chamber never unlocked');
  await driver.clickButton(/Close the Chamber/i);
  await waitForCondition(() => !document.querySelector('[data-testid="domus-cinematic"]'), 6000, 50, 'Chamber did not close');
  await sleep(500);

  await driver.setReducedMotion(true); await sleep(250);
  assert.equal(await evaluateRetry(() => matchMedia('(prefers-reduced-motion: reduce)').matches), true);
  await waitForCondition(() => Array.from(document.querySelectorAll('button')).some((b) => { const r = b.getBoundingClientRect(); return !b.disabled && r.width > 0 && r.height > 0 && /^Discipline$/i.test((b.textContent || '').trim()); }), 6000, 50, 'No visible Discipline button after the adultery chamber');
  await clickVisibleButton('^Discipline$');
  await waitRitePrompt();
  await sleep(650);
  await sealRite('Deliver the discipline');
  await waitChamber('discipline');
  const reduced = await readDie();
  assert.equal(reduced.present, true); assert.equal(reduced.rolling, 'false', 'Reduced motion lands immediately with no tumble');
  assert.ok(reduced.outcome, 'The reduced-motion die still shows the ledger outcome');
  const reducedLedgerFace = reduced.ledgerText.match(/(\d+)\s*\/\s*100/);
  assert.ok(reducedLedgerFace, 'The reduced-motion ledger still states its rolled face');
  assert.equal(String(Number(reducedLedgerFace[1])), reduced.face);
  const reducedThresholdWord = reduced.ledgerText.match(/(\d+)\s+TO\s+(CATCH|BACKFIRE)/i);
  assert.ok(reducedThresholdWord, 'The reduced-motion ledger still states its threshold');
  assert.equal(String(Number(reducedThresholdWord[1])), reduced.threshold);
  await writeFile(path.join(OUT_DIR, 'domus-luck-dice-reduced-live.png'), await driver.cdp.captureScreenshot());
  await waitForCondition(() => { const c = document.querySelector('[data-testid="domus-ceremony-close"]'); return Boolean(c && !c.disabled); }, 9000, 50, 'Reduced chamber never unlocked');
  await driver.clickButton(/Close the Chamber/i);
  await waitForCondition(() => !document.querySelector('[data-testid="domus-cinematic"]'), 6000, 50, 'Reduced chamber did not close');
  await driver.setReducedMotion(false);
  await driver.clearErrorsAndAssertClean('visible d100 regression');
  console.log(JSON.stringify({ ok: true, live: { rolling: live.rolling, sides: live.sides, threshold: live.threshold }, settled: { face: settled.face, outcome: settled.outcome, ledger: settled.ledgerText, ledgerWidth: settled.ledgerWidth, nodeWidth: settled.nodeWidth }, reduced: { rolling: reduced.rolling, face: reduced.face, threshold: reduced.threshold, outcome: reduced.outcome }, screenshots: ['domus-luck-dice-rolling-live.png', 'domus-luck-dice-settled-live.png', 'domus-luck-dice-reduced-live.png'] }, null, 2));
} finally {
  await driver.close();
}
