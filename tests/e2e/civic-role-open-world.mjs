#!/usr/bin/env node
/**
 * Focused E2E proof for the role-based 3D civic open world.
 *
 * Boots the real production client, unlocks the citizen stage through the
 * normal Save/Load flow, opens the 3D world, confirms the stage-gated War Table
 * is absent from the citizen navigation, opens a role duty from a 3D civic post, resolves a
 * choice, checks the persisted civicRole state, promotes the campaign to the
 * Vetting Agent office through Save & Load and checks that the whole duty board
 * switches with the role, visits Asylum Isle and the Medicus Animi, and
 * captures the review shots.
 *
 * The Marble Remains board (clean campaign, seeded 3 remains, `marble-live.png`)
 * moved to its own focused run in tests/e2e/marble-remains.mjs (Wave 5): macOS
 * Background Task Management force-quits headless Google Chrome about 30 s
 * after it goes non-foreground (see the header of marble-remains.mjs), so both
 * runs must stay short — keep this file lean and do not add long sleeps here.
 *
 * Usage:
 *   E2E_CHROME_NO_SANDBOX=1 node tests/e2e/civic-role-open-world.mjs
 *   CIVIC_E2E_BUILD=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/civic-role-open-world.mjs
 */

import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, WORLD_CANVAS_SELECTOR, sleep } from './app-driver.mjs';
import { openWorldTravel } from './world-travel.mjs';
import { analyzePng } from './png-diff.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT_DIR = path.join(REPO_ROOT, 'docs', 'screenshots');
const PANEL_SHOT = path.join(OUT_DIR, 'civic-role-quarter-live.png');
const ROLE_PANEL_SHOT = path.join(OUT_DIR, 'civic-role-panel-live.png');
const WORLD_SHOT = path.join(OUT_DIR, 'civic-quarter-world-live.png');
const ASYLUM_SHOT = path.join(OUT_DIR, 'asylum-isle-live.png');
const SAVE_STORAGE_KEY = 'lex_atlantis_imperium_slots_v2';

const driver = await AppDriver.start({
  build: process.env.CIVIC_E2E_BUILD === '1',
  swiftshader: process.env.SWIFTSHADER === '1',
});

try {
  await driver.resetAndBoot('?autostart=1', { unlockStage: 'citizen' });
  await sleep(400);

  const nav = await driver.cdp.evaluate(() =>
    Array.from(document.querySelectorAll('nav[aria-label="Campaign Theaters"] button'))
      .map((button) => (button.textContent || '').replace(/\s+/g, ' ').trim())
      .filter(Boolean),
  );
  assert.ok(
    !nav.some((label) => /War Table/i.test(label)),
    `War Table must stay hidden below Magistrate in the campaign nav (got ${JSON.stringify(nav)})`,
  );
  assert.ok(nav.some((label) => /3D Imperium/i.test(label)), '3D Imperium must be available at the citizen stage');

  await driver.clickNavTab(/^3D Imperium$/i);
  await driver.waitFor(
    () => Boolean(document.querySelector('[data-testid="civic-role-panel"]')),
    8000,
    40,
    'Civic role panel did not mount in the 3D world',
  );
  await driver.waitForCanvasReady(WORLD_CANVAS_SELECTOR, 300, 300);
  await driver.waitFor(
    () => performance.getEntriesByType('resource').some((entry) => entry.name.includes('civic_quarter.glb')),
    10000,
    50,
    'Civic Quarter GLB was not requested',
  );
  await driver.waitFor(
    () => performance.getEntriesByType('resource').filter((entry) =>
      ['examinator_iii.glb', 'civic_citizen.glb', 'markus_vellus.glb'].some((name) => entry.name.includes(name)),
    ).length >= 3,
    10000,
    50,
    'The three Blender character GLBs were not all requested by the world',
  );
  await sleep(1600);

  const roleFacts = await driver.cdp.evaluate(() => {
    const panel = document.querySelector('[data-testid="civic-role-panel"]');
    const startButtons = Array.from(document.querySelectorAll('[data-testid^="civic-duty-start-"]'));
    const rosterButtons = Array.from(document.querySelectorAll('aside button'));
    const dutyCards = Array.from(document.querySelectorAll('[data-testid^="civic-duty-"][data-status]'));
    return {
      text: (panel?.innerText || '').slice(0, 900),
      dutyCount: dutyCards.length,
      readyStarts: startButtons.filter((button) => !button.hasAttribute('disabled')).length,
      civicRosterButtons: rosterButtons.filter((button) => /Civic Duty/i.test(button.textContent || '')).length,
      roleTestId: document.querySelector('[data-testid^="civic-duties-"]')?.getAttribute('data-testid'),
      warTableNavAbsent: !document.querySelector('[data-testid="nav-tab-wartable"]'),
      glbEntries: performance.getEntriesByType('resource')
        .filter((entry) => entry.name.includes('civic_quarter.glb'))
        .map((entry) => ({ name: entry.name, transferSize: entry.transferSize, duration: Math.round(entry.duration) })),
      characterGlbEntries: performance.getEntriesByType('resource')
        .filter((entry) => ['examinator_iii.glb', 'civic_citizen.glb', 'markus_vellus.glb'].some((name) => entry.name.includes(name)))
        .map((entry) => ({ name: entry.name, transferSize: entry.transferSize, duration: Math.round(entry.duration) })),
    };
  });
  assert.equal(roleFacts.dutyCount, 3, 'The active role must show exactly three duty cards');
  assert.ok(roleFacts.readyStarts >= 2, 'At least two duties should be ready at role rank I');
  assert.equal(roleFacts.civicRosterButtons, 3, 'Three 3D civic post entries should appear in the roster');
  assert.equal(roleFacts.warTableNavAbsent, true, 'The War Table nav entry must stay hidden from a Citizen');
  assert.match(roleFacts.roleTestId || '', /^civic-duties-/);
  assert.match(roleFacts.text, /Duties this cycle/i);
  assert.ok(roleFacts.glbEntries.length > 0 && roleFacts.glbEntries[0].transferSize > 100_000, 'Civic Quarter GLB should load over the network');
  assert.equal(roleFacts.characterGlbEntries.length, 3, 'All three Blender character GLBs should load');
  assert.ok(roleFacts.characterGlbEntries.every((entry) => entry.transferSize > 50_000), 'Each character GLB should be a real model payload');

  // Open a duty through a physical civic post: roster -> dossier -> Open Duty.
  const postOpen = await driver.cdp.evaluate(() => {
    const post = Array.from(document.querySelectorAll('aside button')).find((button) =>
      /Civic Duty/i.test(button.textContent || ''),
    );
    if (!post) return null;
    const text = (post.textContent || '').replace(/\s+/g, ' ').trim();
    post.click();
    return text;
  });
  assert.ok(postOpen, 'A 3D civic post could not be selected from the roster');
  await sleep(450);
  const opened = await driver.cdp.evaluate(() => {
    const button = Array.from(document.querySelectorAll('aside button')).find((candidate) =>
      /^Open Duty:/i.test((candidate.textContent || '').trim()),
    );
    if (!button) return false;
    button.click();
    return true;
  });
  assert.equal(opened, true, 'The civic post dossier did not expose its Open Duty action');
  await driver.waitFor(
    () => Boolean(document.querySelector('[data-testid^="civic-duty-decision-"]')),
    5000,
    35,
    'The role panel did not expand the duty chosen from the 3D post',
  );

  const chosen = await driver.cdp.evaluate(() => {
    const decision = document.querySelector('[data-testid^="civic-duty-decision-"]');
    const button = decision
      ? Array.from(decision.querySelectorAll('button')).find((candidate) => !candidate.disabled)
      : null;
    if (!button) return null;
    const info = {
      testId: button.getAttribute('data-testid'),
      dutyId: button.getAttribute('data-duty-id'),
      choiceId: button.getAttribute('data-choice-id'),
      text: (button.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 300),
    };
    button.click();
    return info;
  });
  assert.ok(chosen, 'No affordable civic duty choice was available in the decision panel');

  await driver.waitFor(
    () => Boolean(document.querySelector('[data-testid="civic-duty-result"]')),
    5000,
    35,
    'The civic duty outcome notice did not appear',
  );

  // Flush through the app's own pagehide save handler before reading the archive.
  await driver.cdp.evaluate(() => window.dispatchEvent(new Event('pagehide')));
  await sleep(500);

  const after = await driver.cdp.evaluate((key, selected) => {
    const archive = JSON.parse(localStorage.getItem(key) || 'null');
    const stored = archive?.autosave?.payload?.campaign?.civicRole || null;
    const start = selected?.dutyId ? document.querySelector(`[data-testid="civic-duty-start-${selected.dutyId}"]`) : null;
    return {
      result: (document.querySelector('[data-testid="civic-duty-result"]')?.innerText || '').replace(/\s+/g, ' ').trim(),
      sealedCount: document.querySelectorAll('[data-testid^="civic-duty-"][data-status="sealed"]').length,
      startDisabled: start ? start.hasAttribute('disabled') : null,
      startLabel: start ? (start.textContent || '').trim() : null,
      stored,
      warTableNavStillAbsent: !document.querySelector('[data-testid="nav-tab-wartable"]'),
    };
  }, SAVE_STORAGE_KEY, chosen);

  assert.match(after.result, /Duty sealed/i);
  assert.match(after.result, /Carry the third bucket/i);
  assert.equal(after.sealedCount, 1, 'The resolved duty must render in its sealed state');
  assert.equal(after.startDisabled, true, 'A sealed duty start button must stay disabled this cycle');
  assert.ok(after.stored, 'The civicRole state was not persisted in the autosave');
  assert.equal(after.stored.lastResult?.dutyId, chosen.dutyId, 'Persisted lastResult must match the chosen duty');
  assert.equal(after.stored.lastResult?.choiceId, chosen.choiceId, 'Persisted lastResult must match the chosen choice');
  assert.ok(Number(after.stored.xpByRole?.['citizen']) > 0, 'Citizen role XP must be persisted');
  assert.ok(Number(after.stored.trustByRole?.['citizen']) > 40, 'Citizen trust must rise after the generous choice');
  assert.equal(after.stored.dutyCycles?.[chosen.dutyId], 1, 'The duty must be locked for cycle 1');
  assert.equal(after.warTableNavStillAbsent, true, 'The War Table nav entry must stay hidden after the duty');

  // Let the engine toast fade so the review shot cleanly shows the role panel.
  await sleep(4400);
  await mkdir(OUT_DIR, { recursive: true });
  await driver.cdp.evaluate(() => {
    const overview = Array.from(document.querySelectorAll('button')).find(
      (candidate) => (candidate.textContent || '').replace(/\s+/g, ' ').trim() === 'Imperium Overview',
    );
    overview?.click();
  });
  await sleep(500);
  await driver.cdp.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await sleep(300);
  const topShot = await driver.cdp.send(
    'Page.captureScreenshot',
    {
      format: 'png',
      captureBeyondViewport: true,
      clip: { x: 0, y: 0, width: 1440, height: 1120, scale: 1 },
    },
    15000,
  );
  await writeFile(PANEL_SHOT, Buffer.from(topShot.data, 'base64'));
  await driver.cdp.evaluate(() => {
    const panel = document.querySelector('[data-testid="civic-role-panel"]');
    if (!panel) return;
    window.scrollTo({
      top: Math.max(0, panel.getBoundingClientRect().top + window.scrollY - 78),
      behavior: 'instant',
    });
  });
  await sleep(500);
  const panelShot = await driver.cdp.captureScreenshot();
  await writeFile(ROLE_PANEL_SHOT, panelShot);

  await openWorldTravel(driver);
  const clickedForum = await driver.cdp.evaluate(() => {
    const button = Array.from(document.querySelectorAll('button')).find((candidate) =>
      /Civic Quarter & Forum/i.test((candidate.textContent || '').replace(/\s+/g, ' ').trim()),
    );
    if (!button) return false;
    button.click();
    return true;
  });
  assert.equal(clickedForum, true, 'Civic Quarter & Forum landmark button was not found');
  await sleep(1400);
  const worldShot = await driver.captureCanvasPng(WORLD_CANVAS_SELECTOR);
  await writeFile(WORLD_SHOT, worldShot);
  const worldStats = analyzePng(worldShot);
  assert.ok(!worldStats.isBlank, 'Civic Quarter canvas capture must not be blank');
  assert.ok(
    worldStats.nonBackgroundRatio > 0.08,
    `Civic Quarter canvas capture should show substantial scene content (got ${worldStats.nonBackgroundRatio})`,
  );

  // Asylum Isle iteration: the new east-bridge district must be reachable from
  // the landmark bar, select its dossier, and render a non-blank 3D canvas.
  await openWorldTravel(driver);
  const clickedAsylum = await driver.cdp.evaluate(() => {
    const button = Array.from(document.querySelectorAll('button')).find((candidate) =>
      /Asylum Isle · Medicus Animi/i.test((candidate.textContent || '').replace(/\s+/g, ' ').trim()),
    );
    if (!button) return false;
    button.click();
    return true;
  });
  assert.equal(clickedAsylum, true, 'Asylum Isle landmark button was not found');
  await sleep(1400);
  const asylumFacts = await driver.cdp.evaluate(() => {
    const dossier = document.querySelector('[data-testid="world3d-dossier"]');
    const text = (dossier?.innerText || '').replace(/\s+/g, ' ').trim();
    return {
      dossierEntityId: dossier?.getAttribute('data-entity-id') || '',
      dossierText: text.slice(0, 2000),
      bodyHasAsylum: /Insane Asylum/i.test(document.body.innerText || ''),
      bodyHasMedicus: /Medicus Animi/i.test(document.body.innerText || ''),
      bodyHasSpeculum: /Speculum Mentis/i.test(document.body.innerText || ''),
      wardBoard: !!dossier?.querySelector('[data-testid="asylum-ward-board"]'),
      wardEmpty: dossier?.querySelector('[data-testid="asylum-ward-empty"]')?.textContent?.trim() || '',
    };
  });
  assert.equal(asylumFacts.dossierEntityId, 'entity_asylum', 'The Asylum landmark must select entity_asylum in the dossier');
  assert.match(asylumFacts.dossierText, /Speculum Mentis/i, 'Selected Asylum dossier should describe the Speculum Mentis');
  assert.match(asylumFacts.dossierText, /Medicus Animi/i, 'Selected Asylum dossier should mention the Medicus Animi');
  // Wave 82 — Asylum Isle is a ward, not a doorway: the dossier shows the roll.
  assert.equal(asylumFacts.wardBoard, true, 'The Asylum dossier must render the ward roll');
  assert.match(asylumFacts.wardEmpty, /ward is empty/i, 'A fresh campaign has no inmates held');
  const asylumShot = await driver.captureCanvasPng(WORLD_CANVAS_SELECTOR);
  await writeFile(ASYLUM_SHOT, asylumShot);
  const asylumStats = analyzePng(asylumShot);
  assert.ok(!asylumStats.isBlank, 'Asylum Isle canvas capture must not be blank');
  assert.ok(
    asylumStats.nonBackgroundRatio > 0.08,
    `Asylum Isle canvas capture should show substantial scene content (got ${asylumStats.nonBackgroundRatio})`,
  );

  // Character-by-character: selecting the Medicus Animi from the roster must
  // switch the dossier entity id, not merely match text already on the page.
  const clickedMedicus = await driver.cdp.evaluate(() => {
    const button = Array.from(document.querySelectorAll('[data-testid="world3d-dossier"] button')).find((candidate) =>
      /Medicus Animi/i.test(candidate.textContent || ''),
    );
    if (!button) return false;
    button.click();
    return true;
  });
  assert.equal(clickedMedicus, true, 'Medicus Animi roster button was not found');
  await sleep(500);
  const medicusEntityId = await driver.cdp.evaluate(() =>
    document.querySelector('[data-testid="world3d-dossier"]')?.getAttribute('data-entity-id') || '',
  );
  assert.equal(medicusEntityId, 'entity_medicus_animi', 'Clicking the Medicus roster entry must select entity_medicus_animi');
  const medicusWardBoard = await driver.cdp.evaluate(() =>
    !!document.querySelector('[data-testid="world3d-dossier"] [data-testid="asylum-ward-board"]'),
  );
  assert.equal(medicusWardBoard, true, 'The Medicus Animi dossier must render the ward roll too');

  // Role switch proof: promote the same campaign to Vetting Agent through the
  // real Save & Load flow and confirm the whole duty board changes with the role.
  await driver.activateButtonByText(/^Save$/i);
  const saveDialog = '[aria-labelledby="save-load-modal-title"]';
  await driver.waitFor(
    () => Boolean(document.querySelector('[aria-labelledby="save-load-modal-title"]')),
    5000,
    35,
    'Save dialog did not open for the role-switch proof',
  );
  await driver.waitFor(
    () =>
      Array.from(document.querySelectorAll('[aria-labelledby="save-load-modal-title"] button')).some((button) =>
        /^Load Autosave$/i.test((button.textContent || '').trim()),
      ),
    5000,
    35,
    'Save dialog did not offer Load Autosave',
  );
  await driver.cdp.evaluate((key) => {
    const archive = JSON.parse(localStorage.getItem(key) || 'null');
    const camp = archive?.autosave?.payload?.campaign;
    if (!camp) return;
    camp.currentOfficeId = 'vetting_agent';
    camp.unlockedOfficeIds = [...new Set([...(camp.unlockedOfficeIds || []), 'vetting_agent'])];
    camp.dominance = Math.max(26, Number(camp.dominance) || 0);
    localStorage.setItem(key, JSON.stringify(archive));
  }, SAVE_STORAGE_KEY);
  await driver.activateButtonByText(/^Load Autosave$/i, saveDialog);
  await driver.waitFor(
    () => !document.querySelector('[aria-labelledby="save-load-modal-title"]'),
    5000,
    35,
    'Save dialog did not close after loading the Vetting Agent autosave',
  );
  await sleep(650);
  const vettingMounted = await driver.cdp.evaluate(() =>
    Boolean(document.querySelector('[data-testid="civic-duties-vetting_agent"]')),
  );
  if (!vettingMounted) {
    await driver.clickNavTab(/^3D Imperium$/i);
  }
  await driver.waitFor(
    () => Boolean(document.querySelector('[data-testid="civic-duties-vetting_agent"]')),
    7000,
    40,
    'The Vetting Agent role board did not mount after the office switch',
  );
  const vettingRole = await driver.cdp.evaluate(() => ({
    dutyCount: document.querySelectorAll('[data-testid^="civic-duty-start-"]').length,
    startIds: Array.from(document.querySelectorAll('[data-testid^="civic-duty-start-"]'))
      .map((button) => button.getAttribute('data-testid'))
      .slice(0, 3),
    header: (document.querySelector('[data-testid="civic-role-panel"]')?.innerText || '').slice(0, 260),
    hasVettingDuty: Boolean(document.querySelector('[data-testid="civic-role-panel"]')?.innerText?.match(/Vetting Agent/i)),
  }));
  assert.equal(vettingRole.dutyCount, 3, 'Vetting Agent must render its own three duties');
  assert.equal(vettingRole.hasVettingDuty, true, 'The role heading must now name Vetting Agent');
  assert.ok(
    vettingRole.startIds.every((id) => /^civic-duty-start-vetting/i.test(id || '')),
    `Duty ids should change with the role (got ${JSON.stringify(vettingRole.startIds)})`,
  );
  assert.ok(
    !vettingRole.startIds.includes(`civic-duty-start-${chosen.dutyId}`),
    'The previous role duty must not remain on the Vetting Agent board',
  );

  await driver.clearErrorsAndAssertClean('civic-role-open-world');
  console.log(
    JSON.stringify(
      {
        ok: true,
        roleFacts: {
          dutyCount: roleFacts.dutyCount,
          readyStarts: roleFacts.readyStarts,
          civicRosterButtons: roleFacts.civicRosterButtons,
          glbEntries: roleFacts.glbEntries,
          characterGlbEntries: roleFacts.characterGlbEntries,
          roleTestId: roleFacts.roleTestId,
        },
        chosen,
        result: after.result,
        vettingRole,
        persisted: {
          xpByRole: after.stored.xpByRole,
          trustByRole: after.stored.trustByRole,
          dutyCycles: after.stored.dutyCycles,
          lastResult: after.stored.lastResult,
        },
        screenshots: { top: PANEL_SHOT, rolePanel: ROLE_PANEL_SHOT, world: WORLD_SHOT, asylum: ASYLUM_SHOT },
        worldStats: { nonBackgroundRatio: worldStats.nonBackgroundRatio, isBlank: worldStats.isBlank },
        asylumFacts,
        asylumStats: { nonBackgroundRatio: asylumStats.nonBackgroundRatio, isBlank: asylumStats.isBlank },
        marbleCoverage: 'tests/e2e/marble-remains.mjs',
      },
      null,
      2,
    ),
  );
} finally {
  await driver.close();
}
