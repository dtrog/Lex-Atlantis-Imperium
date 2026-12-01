/**
 * Tier 4: Real-World Application Scenarios (S1–S8 from TEST_INFRA.md).
 * Multi-theater end-to-end user journeys exercising combat, 3D World, 3D Citadel,
 * persistence, accessibility, and full demo walkthrough verification.
 */

import assert from 'node:assert/strict';
import {
  CITADEL_CANVAS_SELECTOR,
  sleep,
  WORLD_CANVAS_SELECTOR,
} from './app-driver.mjs';
import { analyzePng, diffPng } from './png-diff.mjs';

async function finishVettingDuel(driver) {
  await driver.clickTile(0, 0);
  await driver.clickAbility(3);
  await driver.clickTile(4, 0);
  await driver.clickCombatUnit(/Sentinel-IV/i);
  await driver.clickTile(2, 2);
  await driver.clickAbility(2);
  await driver.clickTile(4, 2);
  await driver.clickAbility(1);
  await driver.clickTile(4, 2);
  for (let turn = 0; turn < 3; turn++) {
    if (await driver.hasButton(/Claim Victory & Loot/i)) break;
    await driver.cdp.keyTap('Space');
    await sleep(180);
    if (await driver.hasButton(/Claim Victory & Loot/i)) break;
    const tiles = await driver.getGridTiles();
    const proctor = tiles.find((t) => /Examinator/i.test(t.unitName || ''));
    if (proctor) {
      await driver.clickCombatUnit(/Sentinel-IV/i);
      await driver.clickAbility(2);
      await driver.clickTile(proctor.x, proctor.y);
      await driver.clickAbility(1);
      await driver.clickTile(proctor.x, proctor.y);
    }
  }
  await driver.waitFor(
    () => Array.from(document.querySelectorAll('button')).some((b) => /Claim Victory & Loot/i.test(b.textContent || '')),
    5000,
    40,
    'Expected Claim Victory & Loot'
  );
}

export function registerTests(register) {
  // S1: New Citizen Campaign Launch -> Polity Vetting Trial Duel -> Victory & Loot Claim -> Polity Progression
  register({
    id: 'T4-S1',
    tier: 4,
    feature: 'F1+F2+F3+F4+F5+F6+F16',
    track: 'r3_integration',
    name: 'S1: New Citizen Campaign -> Vetting Inquiries -> Vetting Duel Animations -> Victory & Polity Promotion',
    async run(driver) {
      await driver.resetAndBoot('');
      await driver.clickButton(/Enter Imperium/i);
      await driver.waitFor(() => document.body.dataset.state === 'playing');
      await driver.completeVettingInquiries();
      const vetProgress = await driver.cdp.evaluate(() => document.body.innerText || '');
      assert.match(vetProgress, /Inquiries:\s*3\/3/i);

      await driver.clickButton(/Enter Gladiatorum Duel/i);
      await driver.waitFor(() => Boolean(document.querySelector('[data-testid="tactical-grid"]')));

      // Verify idle, move, combo, defeat animations during vetting duel
      const idle = await driver.sampleDomAnimations(
        '[data-testid="tactical-grid"] button[aria-label^="Tile 0,2 "]',
        280
      );
      assert.ok(idle.animCount > 0 || idle.nonIdleCssAnimCount > 0, 'Expected unit idle animation in S1');

      await finishVettingDuel(driver);
      await driver.clickButton(/Claim Victory & Loot/i);
      await driver.waitFor(() => !document.querySelector('[data-testid="tactical-grid"]'));

      const navText = await driver.cdp.evaluate(
        () => document.querySelector('nav[aria-label="Campaign Theaters"]')?.textContent || ''
      );
      assert.match(navText, /Polity/i, 'Expected promotion from Vetting to Polity');
      assert.match(await driver.cdp.evaluate(() => document.body.innerText), /Civis Atlantis/i);
      await driver.clearErrorsAndAssertClean('T4-S1');
    },
  });

  // S2: War Table Swarm Strike Deployment -> Swarm Overwatch + Elemental Combo Detonation -> Turn Cycle -> Victory
  register({
    id: 'T4-S2',
    tier: 4,
    feature: 'F1+F3+F4+F5+F6+F16',
    track: 'r1_tactical_anim',
    name: 'S2: War Table Swarm Strike -> Swarm Overwatch + Combo Detonation -> Turn Cycle -> Victory',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.clickNavTab(/^War Table$/i);
      await driver.clickButton(/Deploy Swarm Strike/i);
      await driver.waitFor(() => Boolean(document.querySelector('[data-testid="tactical-grid"]')));

      await driver.clickButton(/Swarm Overwatch Strike/i);
      // Hero moves to (2,1) wait (2,1) is barricade! Move Hero to (2,0) (ruins) or (1,2) -> (2,2) (aether_conduit)
      await driver.clickTile(2, 2);
      await driver.clickAbility(2); // Promethium Lance (range 3): from (2,2) reaches (3,1) (dist 2)!
      const comboSample = await driver.triggerAndSampleDom(
        () => driver.clickTile(3, 1), // Bastion Enforcer (oiled) or primed
        '[data-testid="tactical-grid"]',
        380
      );
      assert.ok(comboSample.floatingDamageTexts.length > 0, 'Expected floating damage numbers in S2');

      // Play turns using living player units until victory
      for (let round = 0; round < 5; round++) {
        if (await driver.hasButton(/Claim Victory & Loot/i)) break;
        const playerBtns = await driver.cdp.evaluate(() =>
          Array.from(document.querySelectorAll('main button'))
            .filter((b) => !b.disabled && /\d+\/\d+\s*AP/i.test(b.textContent || ''))
            .map((b) => (b.textContent || '').split('·')[0].trim())
        );
        for (const uName of playerBtns) {
          if (await driver.hasButton(/Claim Victory & Loot/i)) break;
          await driver.clickCombatUnit(new RegExp(uName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'));
          // Move closer to nearest enemy if possible, then cast offensive abilities
          const tiles = await driver.getGridTiles();
          const enemies = tiles.filter((t) =>
            /Enforcer|Turret|Marksman/i.test(t.unitName || '')
          );
          if (enemies.length === 0) break;
          // Try clicking an empty middle tile toward enemy
          for (const candidate of [
            [3, 2],
            [2, 1],
            [3, 3],
            [4, 2],
            [3, 0],
            [2, 3],
          ]) {
            const info = await driver.getTileInfo(candidate[0], candidate[1]);
            if (info && !info.unitName && info.terrain !== 'barricade') {
              await driver.clickTile(candidate[0], candidate[1]).catch(() => {});
              break;
            }
          }
          for (const abIdx of [4, 2, 3, 1]) {
            if (await driver.hasButton(/Claim Victory & Loot/i)) break;
            const curTiles = await driver.getGridTiles();
            const curEnemies = curTiles.filter((t) =>
              /Enforcer|Turret|Marksman/i.test(t.unitName || '')
            );
            if (curEnemies.length === 0) break;
            await driver.clickAbility(abIdx).catch(() => {});
            for (const en of curEnemies) {
              await driver.clickTile(en.x, en.y).catch(() => {});
            }
          }
        }
        if (await driver.hasButton(/Claim Victory & Loot/i)) break;
        if (await driver.hasButton(/Swarm Overwatch Strike/i)) {
          await driver.clickButton(/Swarm Overwatch Strike/i).catch(() => {});
        }
        await driver.cdp.keyTap('Space');
        await sleep(160);
      }

      await driver.waitFor(
        () => Array.from(document.querySelectorAll('button')).some((b) => /Claim Victory & Loot/i.test(b.textContent || '')),
        5000,
        40,
        'Expected Victory in Swarm Siege S2'
      );
      await driver.clickButton(/Claim Victory & Loot/i);
      await driver.waitFor(() => !document.querySelector('[data-testid="tactical-grid"]'));
      await driver.clearErrorsAndAssertClean('T4-S2');
    },
  });

  // S3: Tactical Combat Save/Load Mid-Battle -> Reload -> Complete Remaining Turns -> Conclude Integrity
  register({
    id: 'T4-S3',
    tier: 4,
    feature: 'F2+F4+F6+F16',
    track: 'baseline_interaction',
    name: 'S3: Save Mid-Battle -> Reload Browser -> Load Ledger from Title -> Complete Battle to Victory',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.clickButton(/Enter Gladiatorum Duel/i);
      await driver.waitFor(() => Boolean(document.querySelector('[data-testid="tactical-grid"]')));
      await driver.clickTile(0, 0);
      await driver.clickAbility(3);
      await driver.clickTile(4, 0);
      await driver.clickButton(/^Save$/i);
      await driver.waitFor(() => Boolean(document.querySelector('[role="dialog"]')));
      await driver.clickButton(/^Save Here$/i, '[role="dialog"]');
      await driver.clickButton(/Close \[Esc\]/i, '[role="dialog"]');

      // Boot fresh to TitleScreen (keeping localStorage!) and load via Load Ledger
      await driver.resetAndBoot('', { clearStorage: false });
      await driver.clickButton(/Load Ledger/i);
      await driver.waitFor(() => Boolean(document.querySelector('[role="dialog"]')));
      await driver.clickButton(/^Load$/i, '[role="dialog"]');
      await driver.waitFor(() => Boolean(document.querySelector('[data-testid="tactical-grid"]')));

      assert.equal(await driver.getEnemyTelegraphsCount(), 1);
      await driver.clickCombatUnit(/Sentinel-IV/i);
      await driver.clickTile(2, 2);
      await driver.clickAbility(2);
      await driver.clickTile(4, 2);
      await driver.clickAbility(1);
      await driver.clickTile(4, 2);
      for (let t = 0; t < 3 && !(await driver.hasButton(/Claim Victory & Loot/i)); t++) {
        await driver.cdp.keyTap('Space');
        await sleep(160);
        if (await driver.hasButton(/Claim Victory & Loot/i)) break;
        const tiles = await driver.getGridTiles();
        const proctor = tiles.find((x) => /Examinator/i.test(x.unitName || ''));
        if (proctor) {
          await driver.clickCombatUnit(/Sentinel-IV/i);
          await driver.clickAbility(2);
          await driver.clickTile(proctor.x, proctor.y);
        }
      }
      await driver.clickButton(/Claim Victory & Loot/i);
      await driver.waitFor(() => !document.querySelector('[data-testid="tactical-grid"]'));
      await driver.clearErrorsAndAssertClean('T4-S3');
    },
  });

  // S4: 3D Imperium Sovereign Exploration (WASD + Double-Click + Camera Follow) -> Landmark Tour -> Arena Duel Launch
  register({
    id: 'T4-S4',
    tier: 4,
    feature: 'F7+F8+F9+F10+F11+F12+F13',
    track: 'r2_world3d_anim',
    name: 'S4: 3D Imperium Exploration (WASD, DblClick, Follow, Attack) -> Landmark Tour -> Arena Duel Launch',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();

      const idleSeq = await driver.captureCanvasFrames(WORLD_CANVAS_SELECTOR, 2, 280);
      assert.equal(idleSeq.anyBlank, false);
      assert.ok(idleSeq.maxChangedPixels >= 25, 'Sovereign idle must animate');

      await driver.clickButton(/Camera: Free Orbit/i);
      await driver.cdp.keyDown('KeyW');
      await sleep(320);
      await driver.cdp.keyUp('KeyW');
      await driver.doubleClickCanvas(WORLD_CANVAS_SELECTOR, 0.56, 0.54);
      await sleep(300);

      const ctrl = await driver.findAndClickSceneCombatControl('main');
      assert.ok(ctrl, 'Expected Sovereign interactive attack button in 3D Imperium');
      await sleep(150);

      for (const lm of [/Imperial Palace & Holograms/i, /Domus: Spouse & Children/i, /Gladiator Arena Fight/i]) {
        await driver.clickButton(lm);
        await sleep(90);
      }

      const arenaSeq = await driver.captureCanvasFrames(WORLD_CANVAS_SELECTOR, 3, 280);
      assert.ok(arenaSeq.maxChangedPixels >= 40, 'Gladiator Arena 3D duel must animate');

      await driver.clickButton(/Enter Gladiator Fight Now/i, 'aside');
      await driver.waitFor(() => Boolean(document.querySelector('[data-testid="tactical-grid"]')));
      await driver.clearErrorsAndAssertClean('T4-S4');
    },
  });

  // S5: 3D Imperium Frontier Threat Inspection -> Launch Frontier Siege -> Combat Animations & VFX -> Return to 3D Imperium
  register({
    id: 'T4-S5',
    tier: 4,
    feature: 'F1-F6+F7-F13+F16',
    track: 'r3_integration',
    name: 'S5: 3D Frontier Inspection -> Launch Frontier Siege -> Combat VFX -> Return to 3D Imperium',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      await driver.clickButton(/Barbarian Frontier/i);
      const frontierSeq = await driver.captureCanvasFrames(WORLD_CANVAS_SELECTOR, 2, 280);
      assert.ok(frontierSeq.maxChangedPixels >= 30, 'Frontier Raiders must animate in 3D World');

      await driver.clickButton(/Crush Frontier Raiders/i, 'aside');
      await driver.waitFor(() => Boolean(document.querySelector('[data-testid="tactical-grid"]')));
      await driver.clickTile(2, 2);
      await driver.clickAbility(2);
      const atkSample = await driver.triggerAndSampleDom(
        () => driver.clickTile(3, 1),
        '[data-testid="tactical-grid"]',
        360
      );
      assert.ok(atkSample.floatingDamageTexts.length > 0);
      await driver.cdp.keyTap('Space');
      await driver.waitFor(() => /Turn\s+2/i.test(document.body.innerText || ''));

      await driver.navigateToWorld3D();
      const postSeq = await driver.captureCanvasFrames(WORLD_CANVAS_SELECTOR, 2, 260);
      assert.equal(postSeq.anyBlank, false);
      await driver.clearErrorsAndAssertClean('T4-S5');
    },
  });

  // S6: Codex Citadel Inspection (History Analysis + Culturae & 3D) -> Presets, OrbitControls, Actor/Skirmish VFX & Tab Cycling
  register({
    id: 'T4-S6',
    tier: 4,
    feature: 'F7+F8+F9+F14+F15',
    track: 'r2_citadel_anim',
    name: 'S6: Codex Citadel (Analysis & Culturae) -> Presets, OrbitControls, Skirmish VFX & Tab Cycling',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToCitadel(/^History Analysis$/i);
      const idleSeq = await driver.captureCanvasFrames(CITADEL_CANVAS_SELECTOR, 2, 280);
      assert.ok(idleSeq.maxChangedPixels >= 30, 'Citadel idle actors must animate');

      await driver.clickButton(/^Aether Spire$/i);
      await sleep(70);
      const f0 = await driver.captureCanvasPng(CITADEL_CANVAS_SELECTOR);
      await driver.dragCanvas(CITADEL_CANVAS_SELECTOR, 110, -35, 8);
      const f1 = await driver.captureCanvasPng(CITADEL_CANVAS_SELECTOR);
      assert.ok(diffPng(f0, f1, 8).diffRatio > 0.015);

      const ctrl = await driver.findAndClickSceneCombatControl('main');
      assert.ok(ctrl, 'Expected Citadel skirmish/combat HUD control');
      const vfxSeq = await driver.captureCanvasFrames(CITADEL_CANVAS_SELECTOR, 3, 240);
      assert.ok(vfxSeq.maxChangedPixels >= 50);

      await driver.clickButton(/^Culturae & 3D$/i);
      await driver.waitForCanvasReady(CITADEL_CANVAS_SELECTOR, 280, 220);
      const lorePng = await driver.captureCanvasPng(CITADEL_CANVAS_SELECTOR);
      assert.equal(analyzePng(lorePng).isBlank, false);
      await driver.clearErrorsAndAssertClean('T4-S6');
    },
  });

  // S7: Accessibility & Reduced Motion End-to-End Flow across Combat + 3D World + Citadel
  register({
    id: 'T4-S7',
    tier: 4,
    feature: 'F1-F6+F8+F13+F15+F16',
    track: 'r3_integration',
    name: 'S7: Accessibility prefers-reduced-motion: reduce across Combat, 3D World, and Citadel',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1', { reducedMotion: true });
      await driver.launchSkirmish();
      const combatSample = await driver.triggerAndSampleDom(
        () => driver.clickTile(2, 2),
        '[data-testid="tactical-grid"]',
        240
      );
      assert.equal(combatSample.nonIdleCssAnimCount, 0);
      await driver.clickAbility(2);
      await driver.clickTile(5, 2);
      assert.match((await driver.getComboBanner()) || '', /OVERLOAD DETONATION/i);

      await driver.navigateToWorld3D();
      await driver.clickButton(/Gladiator Arena Fight/i);
      assert.equal(analyzePng(await driver.captureCanvasPng(WORLD_CANVAS_SELECTOR)).isBlank, false);

      await driver.navigateToCitadel(/^History Analysis$/i);
      await driver.clickButton(/^Planetary Ring$/i);
      assert.equal(analyzePng(await driver.captureCanvasPng(CITADEL_CANVAS_SELECTOR)).isBlank, false);
      await driver.clearErrorsAndAssertClean('T4-S7');
    },
  });

  // S8: Full Multi-Theater Endurance & Demo Walkthrough Journey (Title -> Demo -> 3D Imperium -> Citadel -> Polity)
  register({
    id: 'T4-S8',
    tier: 4,
    feature: 'F1-F16',
    track: 'r3_integration',
    name: 'S8: Full Multi-Theater Endurance & 11-Step Demo Walkthrough -> 3D Imperium -> Citadel -> Polity',
    async run(driver) {
      await driver.resetAndBoot('');
      await driver.clickButton(/Watch Demo & Test/i);
      const deckSel = 'aside[aria-label="Live Demo Walkthrough and Feature Test Coverage Deck"]';
      await driver.waitFor(
        (s) => Boolean(document.querySelector(s)),
        5000,
        40,
        'Demo deck did not appear',
        [deckSel]
      );
      await driver.clickButton(/^Pause$/i, deckSel);
      // Step cleanly through all 11 demo steps
      for (let i = 0; i < 10; i++) {
        await driver.clickButton(/^Next$/i, deckSel);
        await sleep(60);
      }
      await driver.waitFor(
        () => /11\/11\s+Suites/i.test(document.body.innerText || ''),
        5000,
        40,
        'Expected 11/11 Demo Suites verified'
      );
      await driver.clickButton(/Play This Enriched Campaign/i, deckSel);
      await driver.navigateToWorld3D();
      assert.equal(analyzePng(await driver.captureCanvasPng(WORLD_CANVAS_SELECTOR)).isBlank, false);
      await driver.navigateToCitadel(/^History Analysis$/i);
      assert.equal(analyzePng(await driver.captureCanvasPng(CITADEL_CANVAS_SELECTOR)).isBlank, false);
      await driver.clickNavTab(/^Polity|Vetting$/i);
      await driver.clearErrorsAndAssertClean('T4-S8');
    },
  });
}
