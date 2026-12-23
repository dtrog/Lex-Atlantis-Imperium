#!/usr/bin/env node
/**
 * Wave 17 — the guide knows the new layers.
 *
 * A. Seed a married Domus with one eligible daughter. The guided CTA
 *    "Send her to the Atlantis Mädchen" must land on the lineage tab with the
 *    heir card (and its Atlantis Mädchen button) inside the viewport.
 * B. Re-seed a Citizen whose top milestones are the research lane and the
 *    power plant. Neither visible milestone button may open the Tech Tree:
 *    research is the Archivist's instrument, and the tech tree must not be
 *    reachable from a Citizen's guide.
 * C. Re-seed a fresh Citizen with no sealed duty. The guided CTA must land on
 *    the civic role panel with the first ready duty expanded, scrolled into
 *    view, and its decision choices visible — no more landing on a banner
 *    above a 3D canvas with the docket far below the fold.
 */
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, sleep } from './app-driver.mjs';
import { openWorldTravel } from './world-travel.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT_DIR = path.join(REPO_ROOT, 'docs', 'screenshots');
const SHOTS = {
  guide: path.join(OUT_DIR, 'onboarding-domus-guide-live.png'),
  landing: path.join(OUT_DIR, 'onboarding-domus-cta-landing-live.png'),
  civicDutyLanding: path.join(OUT_DIR, 'onboarding-civic-duty-landing-live.png'),
};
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

async function openSaveDialogAndMutate(mode, daughter = null) {
  await driver.activateButtonByText(/^Save$/i);
  await waitForCondition(
    () => Boolean(document.querySelector('[aria-labelledby="save-load-modal-title"]')),
    5000,
    40,
    'Save dialog did not open for the onboarding seed',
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
  const result = await evaluateRetry(
    (key, seedMode, seedDaughter) => {
      try {
        const archive = JSON.parse(localStorage.getItem(key) || 'null');
        const camp = archive?.autosave?.payload?.campaign;
        if (!camp) return 'no autosave campaign';
        camp.vetting.duelWon = true;
        camp.vetting.completed = true;
        camp.vetting.passedInquiryIds = (camp.vetting.inquiries || []).map((inquiry) => inquiry.id);
        camp.unlockedOfficeIds = ['aspirans', 'civis'];
        camp.currentOfficeId = 'civis';
        if (seedMode === 'domus') {
          camp.dominance = 30;
          camp.cycle = 2;
          camp.dynasty = {
            ...camp.dynasty,
            spouseName: 'Livia Corvus',
            spouseAgentId: null,
            heirs: [
              ...(camp.dynasty.heirs || []).filter((heir) => heir.id !== 'heir_e2e_aemilia'),
              { ...seedDaughter, stats: { ...seedDaughter.stats } },
            ],
          };
        } else if (seedMode === 'citizenFresh') {
          camp.dominance = 20;
          camp.cycle = 1;
          camp.courtship = { ...(camp.courtship || {}), progress: 0 };
          camp.dynasty = { ...camp.dynasty, spouseName: null, spouseAgentId: null, heirs: [] };
          camp.civicRole = {
            ...(camp.civicRole || {}),
            dutyCycles: {},
            lastResult: null,
          };
          camp.gladiatorWins = 1;
        } else {
          camp.dominance = 20;
          camp.cycle = 1;
          camp.courtship = { ...(camp.courtship || {}), progress: 0 };
          camp.dynasty = { ...camp.dynasty, spouseName: null, spouseAgentId: null, heirs: [] };
          camp.civicRole = {
            ...(camp.civicRole || {}),
            lastResult: { dutyId: 'e2e_duty', choiceId: 'e2e_choice', label: 'Seed', text: 'Seed', cycle: 1 },
          };
          camp.gladiatorWins = 1;
        }
        localStorage.setItem(key, JSON.stringify(archive));
        return 'ok';
      } catch (err) {
        return `seed error: ${err?.message || err}`;
      }
    },
    SAVE_STORAGE_KEY,
    mode,
    daughter,
  );
  assert.equal(result, 'ok', `The autosave seed must succeed (got ${result})`);
  await driver.activateButtonByText(/^Load Autosave$/i, SAVE_DIALOG);
  await waitForCondition(
    () => !document.querySelector('[aria-labelledby="save-load-modal-title"]'),
    5000,
    40,
    'Save dialog did not close after loading the onboarding seed',
  );
  await sleep(900);
  await evaluateRetry(() => {
    document.querySelectorAll('button[aria-label="Dismiss notification"]').forEach((button) => button.click());
    return true;
  });
  await sleep(150);
}

const eligibleDaughter = {
  id: 'heir_e2e_aemilia',
  name: 'Aemilia Corvus',
  gender: 'female',
  stats: { might: 20, agility: 20, intellect: 14, charisma: 14, cunning: 10, resilience: 20 },
  generation: 2,
  bornCycle: 0,
  ageCycles: 4,
  parentSpouseName: 'Livia Corvus',
  inheritedTraitIds: [],
  potentialStats: {},
  doctrineFocus: 'Martial',
  isDesignatedHeir: true,
  tutoringLevel: 0,
  affinity: 34,
  politicalStance: 'Civic Reform',
  autonomyMood: 'Harmonious',
  willingToJoinMission: false,
};

try {
  await driver.resetAndBoot('?autostart=1');
  await sleep(700);

  // ------------------------------------------------------------------ A. Domus guide
  await openSaveDialogAndMutate('domus', eligibleDaughter);
  await waitForCondition(
    () => document.querySelector('[data-testid="guided-next-step"]')?.getAttribute('data-stage') === 'domus',
    7000,
    50,
    'The Domus guided step did not mount after the seed',
  );
  const domusGuide = await evaluateRetry(() => ({
    title: (document.querySelector('[data-testid="guided-next-step"]')?.textContent || '').replace(/\s+/g, ' ').trim(),
    cta: (document.querySelector('[data-testid="guided-next-step-cta"]')?.textContent || '').trim(),
  }));
  assert.match(domusGuide.title, /Send her to the Atlantis Mädchen/i, `The guide offers the Mädchen call: ${domusGuide.title}`);
  assert.equal(domusGuide.cta, 'Open Her Heir Card');
  // Bring the world camera back to the overview so the guide shot is not
  // looking at yesterday's trial close-up.
  await openWorldTravel(driver);
  await clickButtonByText('^Imperium Overview$');
  await sleep(700);
  await writeFile(SHOTS.guide, await driver.cdp.captureScreenshot());

  await clickButtonByText('^Open Her Heir Card$', 'i', '[data-testid="guided-next-step"]');
  // The CTA switches to Polity → lineage and scrolls the heir card into view.
  const landed = await waitForCondition(
    () => {
      const card = document.querySelector('[data-testid="domus-heir-card"]');
      const hub = document.querySelector('[data-testid="household-hub-panel"]');
      if (!card && !hub) return null;
      const inView = (el) => {
        if (!el) return false;
        const rect = el.getBoundingClientRect();
        return rect.height > 0 && rect.top >= 0 && rect.bottom <= window.innerHeight + 1;
      };
      const child = Array.from(card?.querySelectorAll('button') || []).find((button) =>
        /Atlantis Mädchen/i.test(button.textContent || ''),
      );
      if (!inView(child)) return null;
      return {
        cardVisible: inView(card),
        hubVisible: inView(hub),
        mädchenButtonVisible: inView(child),
        tab: document.querySelector('[data-testid="polity-subtab-lineage"]')?.getAttribute('aria-selected'),
      };
    },
    5000,
    100,
    'The CTA never landed the heir card / Domus Hub in the viewport',
  );
  assert.equal(landed.tab, 'true', 'Polity → House & Lineage is the selected tab after the CTA');
  assert.ok(
    landed.mädchenButtonVisible,
    `The CTA must land the heir's Atlantis Mädchen button in view: ${JSON.stringify(landed)}`,
  );
  await sleep(500);
  await writeFile(SHOTS.landing, await driver.cdp.captureScreenshot());

  // ------------------------------------------------------------------ B. Citizen milestones
  await openSaveDialogAndMutate('citizen');
  await waitForCondition(
    () => document.querySelector('[data-testid="guided-next-step"]')?.getAttribute('data-stage') === 'citizen',
    7000,
    50,
    'The Citizen guided step did not mount after the seed',
  );
  await clickButtonByText('^Milestones \\d+/\\d+$');
  await waitForCondition(
    () =>
      Array.from(document.querySelectorAll('[data-testid="guided-next-step"] button')).some((button) =>
        /Open Civic Instruments/i.test((button.textContent || '').trim()),
      ),
    4000,
    60,
    'The Citizen milestones did not list the research lane',
  );
  const milestoneLabels = await evaluateRetry(() =>
    Array.from(document.querySelectorAll('[data-testid="guided-next-step"] button'))
      .filter(
        (button) =>
          button.getClientRects().length > 0 &&
          (button.className || '').includes('border-[#4A3E33]'),
      )
      .map((button) => (button.textContent || '').replace(/\s+/g, ' ').trim()),
  );
  assert.ok(
    !milestoneLabels.some((label) => /Open the Tech Tree/i.test(label)),
    `No Citizen milestone may advertise the Tech Tree: ${milestoneLabels.join(' | ')}`,
  );
  const clickedMilestones = [];
  for (const label of milestoneLabels) {
    if (/^(Hide milestones|Field manual)/i.test(label)) continue;
    const clicked = await evaluateRetry((wanted) => {
      const button = Array.from(document.querySelectorAll('[data-testid="guided-next-step"] button')).find(
        (candidate) =>
          !candidate.disabled &&
          (candidate.className || '').includes('border-[#4A3E33]') &&
          (candidate.textContent || '').replace(/\s+/g, ' ').trim() === wanted,
      );
      if (!button) return false;
      button.click();
      return true;
    }, label);
    if (!clicked) continue;
    clickedMilestones.push(label);
    await sleep(420);
    const techOpen = await evaluateRetry(() => Boolean(document.querySelector('[data-testid="tech-tree-modal"]')));
    assert.equal(techOpen, false, `Milestone "${label}" must not open the Tech Tree for a Citizen`);
  }
  assert.ok(
    clickedMilestones.length >= 1,
    'At least one visible Citizen milestone was exercised for the tech-tree gate',
  );
  const citizenFacts = {
    stage: await evaluateRetry(() => document.querySelector('[data-testid="guided-next-step"]')?.getAttribute('data-stage')),
    milestoneLabels,
    clickedMilestones,
    techTreeOpen: await evaluateRetry(() => Boolean(document.querySelector('[data-testid="tech-tree-modal"]'))),
  };
  assert.equal(citizenFacts.techTreeOpen, false);

  // ------------------------------------------------------------------ C. Citizen CTA lands on the duty
  await openSaveDialogAndMutate('citizenFresh');
  await waitForCondition(
    () =>
      document.querySelector('[data-testid="guided-next-step"]')?.getAttribute('data-stage') === 'citizen' &&
      /Walk the Civic Quarter as Citizen/i.test(
        document.querySelector('[data-testid="guided-next-step"]')?.textContent || ''
      ),
    7000,
    50,
    'The fresh-Citizen guided step did not mount after the seed',
  );
  const freshGuide = await evaluateRetry(() => ({
    title: (document.querySelector('[data-testid="guided-next-step"]')?.textContent || '').replace(/\s+/g, ' ').trim(),
    cta: (document.querySelector('[data-testid="guided-next-step-cta"]')?.textContent || '').trim(),
  }));
  assert.equal(freshGuide.cta, 'Enter the Civic Quarter');
  await clickButtonByText('^Enter the Civic Quarter$', 'i', '[data-testid="guided-next-step"]');
  const landedDuty = await waitForCondition(
    () => {
      const panel = document.querySelector('[data-testid="civic-role-panel"]');
      const start = document.querySelector('[data-testid="civic-duty-start-citizen-water-rota"]');
      const decision = document.querySelector('[data-testid="civic-duty-decision-citizen-water-rota"]');
      const inView = (el) => {
        if (!el) return false;
        const rect = el.getBoundingClientRect();
        return rect.height > 0 && rect.top >= 0 && rect.bottom <= window.innerHeight + 1;
      };
      if (!panel || !inView(start) || !inView(decision)) return null;
      return {
        panel: true,
        inView: true,
        startText: (start.textContent || '').trim(),
        startExpanded: start.getAttribute('aria-expanded'),
        decisionVisible: inView(decision),
        choices: decision.querySelectorAll('[data-testid^="civic-duty-choice-"]').length,
      };
    },
    6000,
    100,
    'The Citizen CTA never landed the role panel with the first ready duty expanded and in view',
  );
  assert.equal(landedDuty.startExpanded, 'true', 'The first ready duty must be expanded after the CTA');
  assert.ok(landedDuty.choices >= 2, `The opened duty shows its decision choices: ${JSON.stringify(landedDuty)}`);
  await sleep(500);
  await writeFile(SHOTS.civicDutyLanding, await driver.cdp.captureScreenshot());

  await driver.clearErrorsAndAssertClean('onboarding-codex-handoff');
  console.log(
    JSON.stringify(
      {
        ok: true,
        domus: { ...domusGuide, landing: landed },
        citizen: citizenFacts,
        citizenDuty: landedDuty,
        screenshots: SHOTS,
      },
      null,
      2,
    ),
  );
} finally {
  await driver.close();
}
