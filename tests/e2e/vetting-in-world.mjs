#!/usr/bin/env node
/**
 * Focused E2E proof for the in-world Trial of Spirit:
 * 3D world opens at the vetting stage → Examinator-III speech bubble →
 * answers through every inquiry → duel CTA → FF7-style battle transition →
 * CombatArena3D.
 *
 * Usage:
 *   E2E_CHROME_NO_SANDBOX=1 node tests/e2e/vetting-in-world.mjs
 *   CIVIC_E2E_BUILD=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/vetting-in-world.mjs
 */

import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, WORLD_CANVAS_SELECTOR, sleep } from './app-driver.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT_DIR = path.join(REPO_ROOT, 'docs', 'screenshots');
const VETTING_SHOT = path.join(OUT_DIR, 'vetting-in-world-live.png');

const driver = await AppDriver.start({
  build: process.env.CIVIC_E2E_BUILD === '1',
  swiftshader: process.env.SWIFTSHADER === '1',
});

try {
  await driver.resetAndBoot('?autostart=1', { unlockStage: 'vetting' });
  await sleep(400);

  const nav = await driver.cdp.evaluate(() =>
    Array.from(document.querySelectorAll('nav[aria-label="Campaign Theaters"] button'))
      .map((button) => (button.textContent || '').replace(/\s+/g, ' ').trim())
      .filter(Boolean),
  );
  assert.ok(
    nav.some((label) => /3D Imperium/i.test(label)),
    `3D Imperium must be available during the vetting stage (got ${JSON.stringify(nav)})`,
  );
  const landing = await driver.cdp.evaluate(() => ({
    activeTab:
      document
        .querySelector('nav[aria-label="Campaign Theaters"] button[aria-current="page"]')
        ?.textContent?.replace(/\s+/g, ' ')
        .trim() || '',
    has2dTrial: Boolean(document.querySelector('[data-testid="vetting-trial-panel"]')),
    has2dDuel: Boolean(document.querySelector('[data-testid="vetting-duel-cta"]')),
  }));
  assert.match(landing.activeTab, /3D Imperium/i, 'A clean Enter Imperium must land in the 3D world');
  assert.equal(landing.has2dTrial, false, 'The retired 2D trial panel must not compete after a clean start');
  assert.equal(landing.has2dDuel, false, 'The 2D duel CTA must not exist after a clean start');

  await driver.clickNavTab(/^3D Imperium$/i);
  console.log('[vetting-e2e] 3D tab clicked');
  await driver.waitFor(
    () => Boolean(document.querySelector('[data-testid="vetting-speech-overlay"]')),
    8000,
    40,
    'The in-world vetting speech-bubble overlay did not mount',
  );
  await driver.waitForCanvasReady(WORLD_CANVAS_SELECTOR, 300, 300);
  console.log('[vetting-e2e] canvas ready');
  await driver.waitFor(
    () => Boolean(document.querySelector('[data-testid="vetting-speech-bubble"]')),
    6000,
    35,
    'Examinator-III did not speak after the hero spawned near him',
  );
  await driver.waitFor(
    () => performance.getEntriesByType('resource').some((entry) => entry.name.includes('examinator_iii.glb')),
    10000,
    50,
    'The Examinator-III GLB was not requested',
  );
  await sleep(700);
  console.log('[vetting-e2e] first bubble settled');

  const firstBubble = await driver.cdp.evaluate(() => {
    const choices = Array.from(document.querySelectorAll('[data-testid^="vetting-choice-"]'));
    return {
      text: (document.querySelector('[data-testid="vetting-speech-bubble"]')?.innerText || '').replace(/\s+/g, ' ').trim(),
      choiceCount: choices.length,
      choiceIds: choices.map((button) => button.getAttribute('data-testid')),
      rosterHasExaminator: /Examinator|Vetting Agent/i.test(document.body.innerText || ''),
      glbEntries: performance.getEntriesByType('resource')
        .filter((entry) => entry.name.includes('examinator_iii.glb'))
        .map((entry) => ({ name: entry.name, transferSize: entry.transferSize, duration: Math.round(entry.duration) })),
      hasOverflow: document.documentElement.scrollWidth > window.innerWidth + 1,
      worldHeight: Math.round(document.querySelector('main canvas')?.getBoundingClientRect().height || 0),
      dossierEntityId: document.querySelector('[data-testid="world3d-dossier"]')?.getAttribute('data-entity-id') || '',
    };
  });
  assert.ok(firstBubble.choiceCount >= 2, 'The question must render its reply choices in the bubble');
  assert.match(firstBubble.text, /Examinator-III/i);
  assert.match(firstBubble.text, /Inquiry/i);
  assert.equal(firstBubble.rosterHasExaminator, true, 'The Examinator-III dossier/roster entry must be visible');
  assert.ok(
    firstBubble.glbEntries.length > 0 && firstBubble.glbEntries[0].transferSize > 50_000,
    'The Blender Examinator-III GLB should load over the network',
  );
  assert.ok(firstBubble.worldHeight >= 500, `The 3D viewport must be large (got ${firstBubble.worldHeight}px)`);
  assert.equal(firstBubble.hasOverflow, false, 'The new large world layout must not cause horizontal overflow');
  assert.equal(firstBubble.dossierEntityId, 'entity_examinator', 'The dossier should start on the Examinator');

  // Regression: the stage-1 speech bubble is a non-modal world overlay; WASD
  // must stay live while it is open (old role="dialog" guard froze the hero).
  await driver.cdp.keyDown('KeyW');
  await driver.waitFor(
    () => /MOVE/i.test(document.querySelector('[data-testid="world3d-sovereign-state"]')?.textContent || ''),
    2500,
    30,
    'WASD did not move the sovereign while the stage-1 speech bubble was open',
  );
  await sleep(450);
  await driver.cdp.keyUp('KeyW');
  await driver.waitFor(
    () => /IDLE/i.test(document.querySelector('[data-testid="world3d-sovereign-state"]')?.textContent || ''),
    2500,
    30,
    'Sovereign did not return to IDLE after releasing W',
  );
  const bubbleStillOpen = await driver.cdp.evaluate(() =>
    Boolean(document.querySelector('[data-testid="vetting-speech-bubble"]')),
  );
  assert.equal(bubbleStillOpen, true, 'The speech bubble must remain open while the hero walks with WASD');

  await mkdir(OUT_DIR, { recursive: true });
  console.log('[vetting-e2e] starting inquiry loop');
  await driver.cdp.evaluate(() => {
    const canvas = document.querySelector('main canvas');
    if (!canvas) return;
    window.scrollTo({
      top: Math.max(0, canvas.getBoundingClientRect().top + window.scrollY - 10),
      behavior: 'instant',
    });
  });
  await sleep(350);
  const firstVerdictShotDone = { value: false };
  let answers = 0;
  let sawVerdict = false;
  let capturedShot = false;

  for (let step = 0; step < 12; step += 1) {
    const phase = await driver.cdp.evaluate(() => ({
      verdict: Boolean(document.querySelector('[data-testid="vetting-verdict-bubble"]')),
      accepted: document.querySelector('[data-testid="vetting-verdict-bubble"]')?.getAttribute('data-accepted') || null,
      duel: Boolean(document.querySelector('[data-testid="vetting-duel-bubble"]')),
    }));
    if (phase.duel) break;
    if (phase.verdict) {
      sawVerdict = true;
      const verdictText = await driver.cdp.evaluate(() =>
        (document.querySelector('[data-testid="vetting-verdict-bubble"]')?.innerText || '').replace(/\s+/g, ' ').trim(),
      );
      assert.equal(phase.accepted, 'true', `The aligned first reply should be accepted (${verdictText.slice(0, 160)})`);
      if (!capturedShot) {
        const shot = await driver.cdp.captureScreenshot();
        await writeFile(VETTING_SHOT, shot);
        capturedShot = true;
        firstVerdictShotDone.value = true;
        console.log('[vetting-e2e] verdict screenshot written');
      }
      await driver.cdp.evaluate(() => {
        document.querySelector('[data-testid="vetting-verdict-continue"]')?.click();
      });
      await sleep(220);
      continue;
    }
    const clicked = await driver.cdp.evaluate(() => {
      const button = document.querySelector('[data-testid="vetting-choice-0"]');
      if (!button || button.hasAttribute('disabled')) return false;
      button.click();
      return true;
    });
    assert.equal(clicked, true, 'No usable vetting reply button was present');
    answers += 1;
    console.log(`[vetting-e2e] answered inquiry ${answers}`);
    await driver.waitFor(
      () => Boolean(document.querySelector('[data-testid="vetting-verdict-bubble"]')),
      5000,
      35,
      'Examinator-III verdict bubble did not appear after a reply',
    );
  }

  await driver.waitFor(
    () => Boolean(document.querySelector('[data-testid="vetting-duel-bubble"]')),
    6000,
    35,
    'The duel CTA bubble did not appear after all inquiries were answered',
  );
  assert.equal(answers, 4, 'Four Trial of Spirit inquiries must be answered');
  console.log('[vetting-e2e] duel bubble reached');
  assert.equal(sawVerdict, true, 'At least one live verdict bubble should be shown');

  const beforeDuel = await driver.cdp.evaluate(() => ({
    cta: Boolean(document.querySelector('[data-testid="vetting-duel-cta-world"]')),
    progress: document.body.innerText.includes('Trial of Spirit'),
  }));
  assert.equal(beforeDuel.cta, true, 'The duel CTA must be rendered in the final speech bubble');

  await driver.cdp.evaluate(() => {
    document.querySelector('[data-testid="vetting-duel-cta-world"]')?.click();
  });
  console.log('[vetting-e2e] duel CTA clicked');
  await driver.waitFor(
    () => Boolean(document.querySelector('[data-testid="battle-transition"][data-mode="enter"]')),
    3000,
    20,
    'FF7-style battle transition overlay did not start',
  );
  await driver.waitFor(
    () => Boolean(document.querySelector('[data-testid="combat-arena-3d"]')),
    8000,
    35,
    'CombatArena3D did not mount after the battle transition',
  );
  console.log('[vetting-e2e] combat arena mounted');
  await driver.waitFor(
    () => !document.querySelector('[data-testid="battle-transition"]'),
    4000,
    40,
    'Battle transition overlay did not clear',
  );
  const after = await driver.cdp.evaluate(() => ({
    combatMounted: Boolean(document.querySelector('[data-testid="combat-arena-3d"]')),
    hasRegula: /Regula Octava|Vetting Duel/i.test(document.body.innerText || ''),
  }));
  assert.equal(after.combatMounted, true, 'The tactical arena must be visible after the transition');
  assert.equal(after.hasRegula, true, 'The vetting duel should be the battle that was launched');

  await driver.clearErrorsAndAssertClean('vetting-in-world');
  console.log(
    JSON.stringify(
      {
        ok: true,
        firstBubble: {
          choiceCount: firstBubble.choiceCount,
          choiceIds: firstBubble.choiceIds,
          worldHeight: firstBubble.worldHeight,
          glbEntries: firstBubble.glbEntries,
        },
        answers,
        sawVerdict,
        duelCta: beforeDuel.cta,
        transitionMounted: true,
        combatMounted: after.combatMounted,
        screenshots: { vetting: VETTING_SHOT, captured: firstVerdictShotDone.value },
      },
      null,
      2,
    ),
  );
} finally {
  await driver.close();
}
