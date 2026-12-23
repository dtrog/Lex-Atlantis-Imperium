#!/usr/bin/env node
/**
 * W2-PSY-01 — Name the poison.
 *
 * Seeds an evil spouse (ethicalScore −60) and the deterministic cycle that makes
 * attemptAdultery return `poisoned`. Asserts the chamber stages the fatal branch
 * (never 'A Discovered Affair'), the ledger names POISONED (not CAUGHT), and
 * that both the chamber and the following Deed Cinema can be skipped with
 * Escape after the first beat (data-domus-skip / data-deed-skip).
 *
 * Run: E2E_CHROME_NO_SANDBOX=1 node tests/e2e/domus-rite-poisoned.mjs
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

async function clickVisibleButton(source) {
  const clicked = await evaluateRetry((src) => {
    const re = new RegExp(src, 'i');
    const b = Array.from(document.querySelectorAll('button')).find((node) => {
      const r = node.getBoundingClientRect();
      return !node.disabled && r.width > 0 && r.height > 0 && re.test((node.textContent || '').replace(/\s+/g, ' ').trim());
    });
    if (!b) return false;
    b.click();
    return true;
  }, source);
  assert.equal(clicked, true, 'No enabled visible button matching /' + source + '/i');
}

async function waitRitePrompt() {
  return await waitForCondition(
    () => {
      const dialog = document.querySelector('[role="dialog"][aria-labelledby="rite-title"]');
      if (!dialog) return null;
      return {
        title: (dialog.querySelector('#rite-title')?.textContent || '').trim(),
        text: (dialog.textContent || '').replace(/\s+/g, ' ').trim(),
      };
    },
    6000,
    50,
    'The Rite of Consequence did not open',
  );
}

async function sealRite(label) {
  const reSource = '^' + label + '$';
  await waitForCondition(
    (src) => {
      const dialog = document.querySelector('[role="dialog"][aria-labelledby="rite-title"]');
      if (!dialog) return false;
      const re = new RegExp(src, 'i');
      return Array.from(dialog.querySelectorAll('button')).some((b) => !b.disabled && re.test((b.textContent || '').trim()));
    },
    5000,
    50,
    'The rite confirm button never armed: ' + label,
    [reSource],
  );
  await clickVisibleButton(reSource);
  await waitForCondition(
    () => !document.querySelector('[role="dialog"][aria-labelledby="rite-title"]'),
    4000,
    50,
    'The rite prompt did not close after its seal',
  );
}

async function readChamber() {
  return await evaluateRetry(() => {
    const root = document.querySelector('[data-testid="domus-cinematic"]');
    if (!root) return { mounted: false };
    const text = (testid) => (document.querySelector(`[data-testid="${testid}"]`)?.textContent || '').replace(/\s+/g, ' ').trim();
    const close = document.querySelector('[data-testid="domus-ceremony-close"]');
    const skip = document.querySelector('[data-testid="domus-ceremony-skip"]');
    const ledgerRows = Array.from(
      document.querySelectorAll('[data-testid="domus-ceremony-ledger"] [data-testid="domus-ledger-label"], [data-testid="domus-ceremony-ledger"] [data-testid="domus-ledger-value"]'),
    ).map((node) => (node.textContent || '').replace(/\s+/g, ' ').trim());
    const ledger = Array.from(document.querySelectorAll('[data-testid="domus-ceremony-ledger"] [data-testid="domus-ledger-value"]')).map((node) =>
      (node.textContent || '').replace(/\s+/g, ' ').trim(),
    );
    return {
      mounted: true,
      kind: root.getAttribute('data-kind'),
      phase: root.getAttribute('data-phase'),
      skipAttr: root.getAttribute('data-domus-skip'),
      heading: (document.querySelector('#domus-cinematic-title')?.textContent || '').replace(/\s+/g, ' ').trim(),
      title: text('domus-ceremony-title'),
      subtitle: text('domus-ceremony-subtitle'),
      secondary: text('domus-ceremony-secondary'),
      phaseLabel: text('domus-phase-label'),
      phaseLine: text('domus-phase-line'),
      ledger,
      ledgerRows,
      closeDisabled: close ? close.disabled : null,
      closeLabel: close ? (close.textContent || '').trim() : '',
      skipPresent: Boolean(skip),
      skipLabel: skip ? (skip.textContent || '').trim() : '',
      canvas: Boolean(document.querySelector('[data-testid="domus-ceremony-canvas-wrap"] canvas')),
      inkLines: Number(document.querySelector('[data-testid="domus-ceremony-canvas-wrap"]')?.getAttribute('data-ink-stage-lines') || 0),
    };
  });
}

async function readDeed() {
  return await evaluateRetry(() => {
    const root = document.querySelector('[data-testid="deed-cinematic"]');
    if (!root) return { mounted: false };
    const close = document.querySelector('[data-testid="deed-cinematic-close"]');
    const skip = document.querySelector('[data-testid="deed-cinematic-skip"]');
    return {
      mounted: true,
      phase: root.getAttribute('data-phase'),
      skipAttr: root.getAttribute('data-deed-skip'),
      title: (document.querySelector('#deed-cinematic-title')?.textContent || '').replace(/\s+/g, ' ').trim(),
      text: (root.textContent || '').replace(/\s+/g, ' ').trim(),
      closeDisabled: close ? close.disabled : null,
      skipPresent: Boolean(skip),
    };
  });
}

const result = { script: 'domus-rite-poisoned', steps: [] };

try {
  await driver.resetAndBoot('?autostart=1');
  await sleep(700);
  await driver.activateButtonByText(/^Save$/i);
  await waitForCondition((sel) => Boolean(document.querySelector(sel)), 5000, 40, 'Save dialog did not open', [SAVE_DIALOG]);
  await waitForCondition(
    (sel) => Array.from(document.querySelectorAll(sel + ' button')).some((b) => /^Load Autosave$/i.test((b.textContent || '').trim())),
    5000,
    40,
    'No Load Autosave action',
    [SAVE_DIALOG],
  );

  const seeded = await evaluateRetry((key) => {
    const archive = JSON.parse(localStorage.getItem(key) || 'null');
    const camp = archive?.autosave?.payload?.campaign;
    if (!camp) return 'no autosave campaign';
    const stats = { might: 34, agility: 42, intellect: 50, charisma: 50, cunning: 31, resilience: 36 };
    camp.vetting.duelWon = true;
    camp.vetting.completed = true;
    camp.vetting.passedInquiryIds = (camp.vetting.inquiries || []).map((i) => i.id);
    camp.unlockedOfficeIds = ['aspirans', 'civis'];
    camp.currentOfficeId = 'civis';
    // Deterministic poisoned cycle for this spouse/slave/stat seed (roll ≈ 0.414).
    camp.cycle = 2;
    camp.dominance = 60;
    camp.dinarii = 3000;
    camp.energyStockpile = 400;
    camp.amsTreasury = 500;
    camp.ethicalScore = 0;
    camp.alignment = { ...(camp.alignment || {}), ethicalDebt: 0 };
    camp.characterStats = { ...(camp.characterStats || {}), ...stats };
    camp.stats = { ...(camp.stats || {}), lawsDrafted: 1, schemesExecuted: 1 };
    camp.dynasty = { ...camp.dynasty, spouseName: 'Livia Corvus', spouseAgentId: 'agent_livia', heirs: [...(camp.dynasty.heirs || []).filter((h) => h.id !== 'heir_e2e_caius'), { id: 'heir_e2e_caius', name: 'Caius Corvus', gender: 'male', stats: { ...stats }, generation: 2, bornCycle: 0, ageCycles: 5, parentSpouseName: 'Livia Corvus', inheritedTraitIds: [], potentialStats: {}, doctrineFocus: 'Martial', isDesignatedHeir: true, tutoringLevel: 0, affinity: 22, politicalStance: 'Iron Tyranny', autonomyMood: 'Devoted', willingToJoinMission: false }] };
    camp.spouseState = { mood: 'content', grievance: 0, demand: null, abuseHousehold: false, substanceAbuse: false, committedToAsylum: false, runaway: false, lastStepCycle: 0, childrenHappy: 50, abuseToleratedCycles: 0, disciplineBackfires: 0 };
    camp.slaves = [...(camp.slaves || []).filter((s) => s.id !== 'slave_e2e_aelia'), { id: 'slave_e2e_aelia', name: 'Aelia the Bound', gender: 'female', origin: 'E2E Carthage', capturedCycle: 1, stats: { ...stats }, working: false, health: 84, workRate: 50, rations: 'full' }];
    // An evil spouse: ethicalScore < −20 makes poisonRisk 0.35. Keep one agent so
    // the rest of the household machinery still finds a well-formed record.
    const template = (camp.autonomousAgents || [])[0] || {};
    camp.autonomousAgents = [
      ...(camp.autonomousAgents || []).filter((a) => a.id !== 'agent_livia'),
      { ...template, id: 'agent_livia', name: 'Livia Corvus', role: template.role || 'matron', ethicalScore: -60, loyalty: 20 },
    ];
    localStorage.setItem(key, JSON.stringify(archive));
    return 'ok';
  }, SAVE_STORAGE_KEY);
  assert.equal(seeded, 'ok');
  await driver.activateButtonByText(/^Load Autosave$/i, SAVE_DIALOG);
  await waitForCondition((sel) => !document.querySelector(sel), 5000, 40, 'Save dialog did not close', [SAVE_DIALOG]);
  await sleep(800);

  await driver.clickNavTab(/^Polity$/i);
  await sleep(300);
  await driver.clickSelector('[data-testid="polity-subtab-lineage"]');
  await waitForCondition(() => Boolean(document.querySelector('[data-testid="household-hub-panel"]')), 7000, 50, 'Household hub did not mount');
  await waitForCondition(
    () =>
      Array.from(document.querySelectorAll('button')).some((b) => {
        const r = b.getBoundingClientRect();
        return !b.disabled && r.width > 0 && r.height > 0 && /^Adultery$/i.test((b.textContent || '').trim());
      }),
    6000,
    50,
    'No enabled visible Adultery button',
  );
  await clickVisibleButton('^Adultery$');
  const adulteryRite = await waitRitePrompt();
  assert.equal(adulteryRite.title, 'The Curtained Room · Aelia the Bound');
  // The stakes-first prompt must name the poison risk when the spouse is evil.
  assert.match(adulteryRite.text, /poison/i, 'the wager text names the poison risk');
  await sleep(650);
  await sealRite('Risk the bed');

  // ---- the chamber: the fatal branch ----
  await waitForCondition(
    () => document.querySelector('[data-testid="domus-cinematic"]')?.getAttribute('data-kind') === 'adultery',
    8000,
    50,
    'The adultery chamber did not open',
  );
  const opening = await readChamber();
  assert.equal(opening.canvas, true, 'the chamber mounts a live 3D canvas');
  assert.equal(opening.heading, 'THE UNLAWFUL BED');
  assert.equal(opening.title, 'The Poisoned Bed', 'the chamber stages the fatal branch, not a discovery');
  assert.equal(opening.phase, 'one', 'starts at beat I');
  assert.equal(opening.closeDisabled, true, 'Leave is locked during the rite');
  assert.match(opening.subtitle, /Valerius|Corvus/i);
  assert.doesNotMatch(opening.title, /Discovered|Secret/i);
  result.steps.push({ opening: { title: opening.title, phase: opening.phase, skipAttr: opening.skipAttr } });

  // `data-domus-skip` becomes true after the one-second beat, before the close button unlocks.
  await waitForCondition(
    () => document.querySelector('[data-testid="domus-cinematic"]')?.getAttribute('data-domus-skip') === 'true',
    3000,
    50,
    'the chamber never became skippable at one second',
  );
  const skippable = await readChamber();
  assert.equal(skippable.closeDisabled, true, 'the chamber is still before its final beat');
  assert.equal(skippable.skipPresent, true, 'the Skip control is offered while the chamber plays');
  assert.match(skippable.skipLabel, /Skip the rite/i);

  await waitForCondition(
    () => document.querySelector('[data-testid="domus-cinematic"]')?.getAttribute('data-phase') === 'three',
    9000,
    50,
    'the chamber never reached the fatal third beat',
  );
  await sleep(450);
  const third = await readChamber();
  assert.equal(third.phase, 'three');
  assert.equal(third.phaseLabel, 'III · THE POISON');
  assert.match(third.phaseLine, /bitter|poison/i, 'the third beat names the poisoning');
  assert.match(third.phaseLine, /does not rise from the bed/i, 'the third beat is fatal');
  assert.match(third.secondary, /spouse/i, 'the witness row names the spouse');
  assert.ok(
    third.ledger.some((v) => v === 'POISONED'),
    'the ledger names POISONED — got: ' + JSON.stringify(third.ledger),
  );
  assert.ok(!third.ledger.some((v) => v === 'CAUGHT'), 'the poisoning is never sold as a mere discovery');
  assert.ok(third.ledgerRows.some((v) => /THE HOUSE/i.test(v)), 'a THE HOUSE row is present');
  const shot = await driver.cdp.captureScreenshot();
  await writeFile(path.join(OUT_DIR, 'domus-rite-poisoned-live.png'), shot);
  result.steps.push({ third: { phase: third.phase, phaseLabel: third.phaseLabel, phaseLine: third.phaseLine, ledger: third.ledger } });

  // ---- skip the chamber after one beat: Escape closes it while close is still locked ----
  assert.equal(third.closeDisabled, true, 'this is a real skip: Leave is still locked');
  await driver.cdp.keyTap('Escape');
  await waitForCondition(() => !document.querySelector('[data-testid="domus-cinematic"]'), 4000, 50, 'Escape did not skip the chamber');
  result.steps.push({ chamberSkipped: true });

  // ---- the following Deed Cinema is skip-able too ----
  await waitForCondition(() => Boolean(document.querySelector('[data-testid="deed-cinematic"]')), 4000, 50, 'the Deed Cinema did not open after the chamber');
  const deedOpening = await readDeed();
  assert.equal(deedOpening.closeDisabled, true, 'the brand is locked at beat I');
  await waitForCondition(
    () => document.querySelector('[data-testid="deed-cinematic"]')?.getAttribute('data-deed-skip') === 'true',
    3000,
    50,
    'the Deed Cinema never became skippable at one second',
  );
  const deedSkippable = await readDeed();
  assert.equal(deedSkippable.skipPresent, true, 'the brand offers a Skip control');
  assert.match(deedSkippable.text, /Adulterer|Adultery|adultery/i, 'the brand names the adultery');
  assert.equal(deedSkippable.closeDisabled, true, 'Escape will be a real skip, before beat III');
  await driver.cdp.keyTap('Escape');
  await waitForCondition(() => !document.querySelector('[data-testid="deed-cinematic"]'), 4000, 50, 'Escape did not skip the Deed Cinema');
  result.steps.push({ deedSkipped: true, deedTitle: deedOpening.title });

  // The deed itself was already committed before either stage opened: reload the
  // save from localStorage and confirm the adulterer brand persisted.
  await sleep(400);
  const persisted = await evaluateRetry((key) => {
    const archive = JSON.parse(localStorage.getItem(key) || 'null');
    const camp = archive?.autosave?.payload?.campaign;
    if (!camp) return { ok: false };
    return {
      ok: true,
      cycle: camp.cycle,
      deeds: (camp.deeds || []).map((d) => d.kind),
      notoriety: camp.notoriety,
      spouseAgent: (camp.autonomousAgents || []).find((a) => a.id === 'agent_livia')?.ethicalScore,
      alive: camp.alive !== false,
    };
  }, SAVE_STORAGE_KEY);
  assert.equal(persisted.ok, true);
  assert.ok(persisted.deeds.includes('adultery'), 'the adultery deed was recorded despite the skipped stage');
  result.persisted = persisted;
  result.ok = true;
  console.log(JSON.stringify(result, null, 2));
} catch (err) {
  console.error('DOMUS-RITE-POISONED E2E FAILED:', err?.stack || err);
  process.exitCode = 1;
} finally {
  await driver.close().catch(() => {});
}
