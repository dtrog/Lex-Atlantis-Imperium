#!/usr/bin/env node
/**
 * W2-KINDS-02 — Signpost the dark path.
 *
 * Seeds a Stage-4 household save and asserts the rendered guide is honest about
 * where the sovereign's own vice and dark instruments live:
 *   - the Stage-4 guide detail names "Vice & Labs" and "your own habit";
 *   - the Field Manual lists The Broker's Scale objective ("Gutter's Cut");
 *   - once a paying lastResult is recorded, the objective is done and gone;
 *   - at Hegemon the guide names the Operative Cadre / theatre of interrogation.
 * Captures docs/screenshots/guide-dark-signpost-live.png.
 *
 * Run: E2E_CHROME_NO_SANDBOX=1 node tests/e2e/guide-dark-signpost.mjs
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
const SHOT = path.join(OUT_DIR, 'guide-dark-signpost-live.png');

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

/** Replace the autosave archive with a seeded campaign and load it. */
async function seed(mode) {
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
    (key, seedMode) => {
      const archive = JSON.parse(localStorage.getItem(key) || 'null');
      const camp = archive?.autosave?.payload?.campaign;
      if (!camp) return 'no autosave campaign';
      const stats = { might: 34, agility: 42, intellect: 50, charisma: 50, cunning: 31, resilience: 36 };
      camp.vetting.duelWon = true;
      camp.vetting.completed = true;
      camp.vetting.passedInquiryIds = (camp.vetting.inquiries || []).map((i) => i.id);
      camp.unlockedOfficeIds = ['aspirans', 'civis', 'vetting_agent'];
      camp.currentOfficeId = 'civis';
      camp.cycle = 2;
      camp.dominance = seedMode === 'hegemon' ? 45 : 30;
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
        heirs: [
          {
            id: 'heir_e2e_guide',
            name: 'Aemilia Corvus',
            gender: 'female',
            // Below the Mädchen bar: the Stage-4 guide stays on the Domus Hub rite.
            stats: { might: 2, agility: 2, intellect: 5, charisma: 5, cunning: 4, resilience: 2 },
            generation: 2,
            bornCycle: 0,
            ageCycles: 4,
            parentSpouseName: 'Livia Corvus',
            inheritedTraitIds: [],
            potentialStats: {},
            doctrineFocus: 'Martial',
            isDesignatedHeir: false,
            tutoringLevel: 0,
            affinity: 40,
            politicalStance: 'Civic Reform',
            autonomyMood: 'Harmonious',
            willingToJoinMission: false,
            psyche: 100,
          },
        ],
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
      // Make the earlier milestones done so the Field Manual's five-item agenda
      // reaches The Broker's Scale at Stage 4. civic_duty stays open on purpose.
      camp.gladiatorWins = 1;
      camp.researchedTechs = ['aether_condenser'];
      camp.powerPlants = [{ id: 'plant_1', name: 'Aether Coil', tier: 1, output: 20, builtCycle: 1 }];
      camp.skillPoints = 0;
      camp.unlockedSkillIds = ['iron_will'];
      camp.civicRole = {
        ...(camp.civicRole || { xpByRole: {}, trustByRole: {}, dutyCycles: {} }),
        lastResult:
          seedMode === 'paid'
            ? {
                dutyId: 'citizen-water-rota',
                choiceId: 'sell-your-turn',
                label: "The Water Rota — Sell your turn",
                text: 'You sold the third bucket to a water broker.',
                cycle: 2,
              }
            : null,
      };
      localStorage.setItem(key, JSON.stringify(archive));
      return 'ok';
    },
    SAVE_STORAGE_KEY,
    mode,
  );
  assert.equal(seeded, 'ok');

  await driver.activateButtonByText(/^Load Autosave$/i, SAVE_DIALOG);
  await waitForCondition((sel) => !document.querySelector(sel), 5000, 40, 'Save dialog did not close', [SAVE_DIALOG]);
  await sleep(900);
}

async function readGuide() {
  return await evaluateRetry(() => ({
    stage: document.querySelector('[data-testid="guided-next-step"]')?.getAttribute('data-stage') || null,
    text: (document.querySelector('[data-testid="guided-next-step"]')?.textContent || '').replace(/\s+/g, ' ').trim(),
    cta: (document.querySelector('[data-testid="guided-next-step-cta"]')?.textContent || '').trim(),
  }));
}

/** Expand the milestones and open the Field Manual ("What to Do Next"). */
async function openFieldManual() {
  // The milestones state lives in the panel and survives a save load; only
  // click when it is not already expanded ("Hide milestones").
  const expanded = await evaluateRetry(() => {
    const buttons = Array.from(document.querySelectorAll('[data-testid="guided-next-step"] button'));
    const texts = buttons.map((node) => (node.textContent || '').trim());
    const toggle = buttons.find((node) => {
      const t = (node.textContent || '').trim();
      return t.startsWith('Milestones') || t.startsWith('Hide milestones');
    });
    if (!toggle) return { ok: false, texts };
    if (!(toggle.textContent || '').trim().startsWith('Hide')) toggle.click();
    return { ok: true, texts };
  });
  assert.equal(expanded.ok, true, 'the Milestones toggle exists: ' + JSON.stringify(expanded.texts));
  await sleep(250);
  const opened = await evaluateRetry(() => {
    const b = Array.from(document.querySelectorAll('[data-testid="guided-next-step"] button')).find((node) =>
      (node.textContent || '').trim().toLowerCase().startsWith('field manual'),
    );
    if (!b) return false;
    b.click();
    return true;
  });
  assert.equal(opened, true, 'the Field manual link exists');
  await waitForCondition(
    () => /What to Do Next/i.test(document.body.innerText || ''),
    4000,
    50,
    'the Field Manual did not open',
  );
  await sleep(300);
  return await evaluateRetry(() => {
    const dialog = Array.from(document.querySelectorAll('[role="dialog"]')).find((node) =>
      /What to Do Next/i.test(node.textContent || ''),
    );
    return (dialog?.textContent || '').replace(/\s+/g, ' ').trim();
  });
}

async function closeFieldManual() {
  const closed = await evaluateRetry(() => {
    const b = Array.from(document.querySelectorAll('button')).find((node) => /Dismiss Field Manual/i.test(node.textContent || ''));
    if (!b) return false;
    b.click();
    return true;
  });
  assert.equal(closed, true, 'the Field Manual can be dismissed');
  await waitForCondition(() => !/What to Do Next/i.test(document.body.innerText || ''), 4000, 50, 'the Field Manual did not close');
  await sleep(250);
}

const result = { script: 'guide-dark-signpost', steps: [] };

try {
  await driver.resetAndBoot('?autostart=1');
  await sleep(700);

  // ---- Stage 4: the guide names the sovereign's own habit -------------------
  await seed('incomplete');
  const domusGuide = await readGuide();
  assert.equal(domusGuide.stage, 'domus', 'the seeded household is a Domus-stage campaign');
  assert.match(domusGuide.text, /Vice & Labs/, 'the Stage-4 guide names the Vice & Labs tab');
  assert.match(domusGuide.text, /your own habit/, 'the Stage-4 guide names your own habit');
  result.steps.push({ stage: domusGuide.stage, guide: domusGuide.text.slice(0, 240) });
  const manual = await openFieldManual();
  assert.match(manual, /Broker's Scale/, "the Field Manual lists The Broker's Scale objective");
  assert.match(manual, /Gutter's Cut/, "the objective names the Gutter's Cut");
  assert.match(manual, /Civic Quarter/, 'the objective detail places the Scale in the Civic Quarter');
  await writeFile(SHOT, await driver.cdp.captureScreenshot());
  result.steps.push({ manualHasBrokersScale: true, shot: SHOT });
  await closeFieldManual();

  // ---- the cut taken: a paying lastResult completes the dark objective ------
  await seed('paid');
  const paidManual = await openFieldManual();
  assert.doesNotMatch(paidManual, /Broker's Scale/, 'the Broker\'s Scale objective is gone once the cut is taken');
  result.steps.push({ paid: true, manualHasBrokersScale: false });
  await closeFieldManual();

  // ---- Hegemon: the dark instruments are named ------------------------------
  await seed('hegemon');
  const hegemonGuide = await readGuide();
  assert.equal(hegemonGuide.stage, 'hegemon', 'dominance 45 is a Hegemon-stage campaign');
  assert.match(
    hegemonGuide.text,
    /Operative Cadre|interrogation theatre|Vice & Labs/,
    'the Hegemon guide names the Operative Cadre, the interrogation theatre or Vice & Labs',
  );
  result.steps.push({ stage: hegemonGuide.stage, guide: hegemonGuide.text.slice(0, 240) });

  result.ok = true;
  console.log(JSON.stringify(result, null, 2));
} catch (err) {
  console.error('GUIDE-DARK-SIGNPOST E2E FAILED:', err?.stack || err);
  process.exitCode = 1;
} finally {
  await driver.close().catch(() => {});
}
