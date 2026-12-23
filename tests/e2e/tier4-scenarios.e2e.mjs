/**
 * Tier 4: Real-World Application Scenarios (S1–S8 from TEST_INFRA.md).
 * Multi-theater end-to-end user journeys exercising AP-only 3D combat,
 * peaceful 3D World & 3D Citadel, persistence, accessibility, and full demo walkthrough verification.
 */

import assert from 'node:assert/strict';
import {
  CITADEL_CANVAS_SELECTOR,
  COMBAT_ARENA_SELECTOR,
  COMBAT_CANVAS_SELECTOR,
  sleep,
  WORLD_CANVAS_SELECTOR,
} from './app-driver.mjs';
import { openWorldTravel } from './world-travel.mjs';
import { analyzePng, diffPng } from './png-diff.mjs';

async function finishVettingDuel(driver) {
  for (let turn = 0; turn < 6; turn++) {
    if (await driver.hasButton(/Claim Victory & Loot/i)) break;
    await driver.clickCombatUnit(/Valerius/i);
    const tiles = await driver.getGridTiles();
    const enemies = tiles.filter((t) => /Examinator|Proctor|Automaton|Construct/i.test(t.unitName || ''));
    if (enemies.length === 0) break;
    for (const abIdx of [3, 2, 1]) {
      if (await driver.hasButton(/Claim Victory & Loot/i)) break;
      await driver.clickAbility(abIdx).catch(() => {});
      for (const en of enemies) {
        await driver.clickTile(en.x, en.y).catch(() => {});
      }
    }
    if (await driver.hasButton(/Claim Victory & Loot/i)) break;
    await driver.cdp.keyTap('Space');
    await sleep(180);
  }
  await driver.waitFor(
    () => Boolean(document.querySelector('[data-testid="combat-conclude"]')),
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
    name: 'S1: New Citizen Campaign -> Vetting Inquiries (4/4) -> 3D AP Vetting Duel -> Victory & Citizen Promotion',
    async run(driver) {
      await driver.resetAndBoot('');
      await driver.clickButton(/Enter Imperium/i);
      await driver.waitFor(() => document.body.dataset.state === 'playing');
      await driver.completeVettingInquiries();
      const vetProgress = await driver.cdp.evaluate(() => document.body.innerText || '');
      assert.match(vetProgress, /Inquiries:\s*4\/4/i);

      await driver.launchVettingDuel();

      // Verify 3D arena idle & animation during vetting duel
      const idleSeq = await driver.captureCanvasFrames(COMBAT_CANVAS_SELECTOR, 2, 240);
      assert.equal(idleSeq.anyBlank, false);
      assert.ok(idleSeq.maxChangedPixels >= 20, 'Expected CombatArena3D idle animation in S1');

      await finishVettingDuel(driver);
      await driver.clickSelector('[data-testid="combat-conclude"]');
      await driver.waitFor(() => !document.querySelector('[data-testid="combat-arena-3d"]'));
      if (await driver.hasButton(/^Continue$/i)) {
        await driver.clickButton(/^Continue$/i);
      }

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
    name: 'S2: War Table Swarm Strike -> Swarm Overwatch + Combo Detonation -> Turn Cycle -> Victory in CombatArena3D',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.clickNavTab(/^War Table$/i);
      await driver.clickButton(/Deploy Swarm Strike/i);
      await driver.waitForCombatArenaReady();

      await driver.clickSelector('[data-testid="combat-swarm-overwatch"]');
      const preTiles = await driver.getGridTiles();
      const moveChoice = [
        [2, 2],
        [2, 3],
        [2, 1],
        [1, 2],
        [1, 1],
      ].find(([tx, ty]) => {
        const t = preTiles.find((x) => x.x === tx && x.y === ty);
        return t && !t.unitName && t.terrain !== 'Wall' && t.terrain !== 'Barricade';
      });
      if (moveChoice) {
        await driver.clickTile(moveChoice[0], moveChoice[1]);
      }
      const postMoveTiles = await driver.getGridTiles();
      const hero = postMoveTiles.find((t) => /Valerius/i.test(t.unitName || ''));
      assert.ok(hero, 'Expected Valerius Corvus on battlefield');
      await driver.clickAbility(2); // Promethium Lance (range 3) -> hit living enemy within range
      const s2Target =
        postMoveTiles.find(
          (t) =>
            /Enforcer|Turret|Marksman/i.test(t.unitName || '') &&
            Math.abs(t.x - hero.x) + Math.abs(t.y - hero.y) <= 3
        ) || postMoveTiles.find((t) => /Enforcer|Turret|Marksman/i.test(t.unitName || ''));
      assert.ok(s2Target, 'Expected living enemy in Swarm Siege');
      const poolBefore = (s2Target.hp ?? 0) + (s2Target.shield ?? 0);
      await driver.clickTile(s2Target.x, s2Target.y);
      const tileAfter = await driver.getTileInfo(s2Target.x, s2Target.y);
      const poolAfter = tileAfter?.unitName ? (tileAfter.hp ?? 0) + (tileAfter.shield ?? 0) : 0;
      assert.ok(
        !tileAfter?.unitName || poolAfter < poolBefore,
        `Expected Promethium Lance to hit/defeat enemy (${poolBefore} -> ${poolAfter})`
      );

      // Play turns using living player units until victory
      for (let round = 0; round < 6; round++) {
        if (await driver.hasButton(/Claim Victory & Loot/i)) break;
        const playerBtns = await driver.cdp.evaluate(() =>
          Array.from(document.querySelectorAll('[data-testid="combat-arena-3d"] button'))
            .filter((b) => {
              const tid = b.getAttribute('data-testid') || '';
              if (tid.startsWith('combat-tile-') || tid.startsWith('combat-ability-')) return false;
              return !b.disabled && /\d+\/\d+\s*AP/i.test(b.textContent || '');
            })
            .map((b) => {
              const img = b.querySelector('img');
              return img?.getAttribute('alt')?.trim() || '';
            })
            .filter(Boolean)
        );
        for (const uName of playerBtns) {
          if (await driver.hasButton(/Claim Victory & Loot/i)) break;
          await driver.clickCombatUnit(new RegExp(uName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'));
          const tiles = await driver.getGridTiles();
          const enemies = tiles.filter((t) =>
            /Enforcer|Turret|Marksman/i.test(t.unitName || '')
          );
          if (enemies.length === 0) break;
          for (const candidate of [
            [3, 2],
            [2, 1],
            [3, 3],
            [4, 2],
            [3, 0],
            [2, 3],
          ]) {
            const info = await driver.getTileInfo(candidate[0], candidate[1]);
            if (info && !info.unitName && info.terrain !== 'Wall') {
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
          await driver.clickSelector('[data-testid="combat-swarm-overwatch"]').catch(() => {});
        }
        await driver.cdp.keyTap('Space');
        await sleep(160);
      }

      await driver.waitFor(
        () => Boolean(document.querySelector('[data-testid="combat-conclude"]')),
        6000,
        40,
        'Expected Victory in Swarm Siege S2'
      );
      await driver.clickSelector('[data-testid="combat-conclude"]');
      await driver.waitFor(() => !document.querySelector('[data-testid="combat-arena-3d"]'));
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
      await driver.resetAndBoot('?autostart=1&keepVetting=1');
      await driver.launchVettingDuel();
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
      await driver.waitForCombatArenaReady();

      assert.equal(await driver.getEnemyTelegraphsCount(), 1);
      await finishVettingDuel(driver);
      await driver.clickSelector('[data-testid="combat-conclude"]');
      await driver.waitFor(() => !document.querySelector('[data-testid="combat-arena-3d"]'));
      await driver.clearErrorsAndAssertClean('T4-S3');
    },
  });

  // S4: 3D Imperium Sovereign Peaceful Exploration (WASD + Double-Click + Camera Follow) -> Landmark Tour -> AP Arena Launch
  register({
    id: 'T4-S4',
    tier: 4,
    feature: 'F7+F8+F9+F10+F11+F12+F13',
    track: 'r2_world3d_anim',
    name: 'S4: Peaceful 3D Imperium Exploration (WASD, DblClick, Follow) -> Landmark Tour -> AP Arena Launch',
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

      assert.equal(await driver.hasButton(/Blade Strike|Aether Pulse/i), false);

      for (const lm of [/Imperial Palace & Holograms/i, /Domus: Spouse & Children/i, /Gladiator Arena Fight/i]) {
        await driver.clickButton(lm);
        await sleep(90);
      }

      const arenaSeq = await driver.captureCanvasFrames(WORLD_CANVAS_SELECTOR, 3, 280);
      assert.ok(arenaSeq.maxChangedPixels >= 40, 'Gladiator Arena 3D landmark must animate');

      await driver.clickSelector('[data-testid="world3d-launch-ap-combat"]');
      await driver.waitForCombatArenaReady();
      await driver.clearErrorsAndAssertClean('T4-S4');
    },
  });

  // S5: 3D Imperium Frontier Threat Inspection -> Launch Frontier Siege in CombatArena3D -> Return to 3D Imperium
  register({
    id: 'T4-S5',
    tier: 4,
    feature: 'F1-F6+F7-F13+F16',
    track: 'r3_integration',
    name: 'S5: 3D Frontier Inspection -> Launch Frontier Siege in CombatArena3D -> Turn 2 -> Return to 3D Imperium',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      await openWorldTravel(driver);
      await driver.clickButton(/Barbarian Frontier/i);
      const frontierSeq = await driver.captureCanvasFrames(WORLD_CANVAS_SELECTOR, 2, 280);
      assert.ok(frontierSeq.maxChangedPixels >= 30, 'Frontier Raiders must animate in 3D World');

      await driver.clickSelector('[data-testid="world3d-launch-ap-combat"]');
      await driver.waitForCombatArenaReady();
      await driver.clickTile(2, 2);
      await driver.clickAbility(2);
      const before = (await driver.getTileInfo(3, 1))?.hp ?? 999;
      await driver.clickTile(3, 1);
      const after = (await driver.getTileInfo(3, 1))?.hp ?? 0;
      assert.ok(after < before, 'Expected Siege Promethium Lance damage');
      await driver.cdp.keyTap('Space');
      await driver.waitFor(() => /Turn\s+2/i.test(document.body.innerText || ''));

      await driver.navigateToWorld3D();
      const postSeq = await driver.captureCanvasFrames(WORLD_CANVAS_SELECTOR, 2, 260);
      assert.equal(postSeq.anyBlank, false);
      await driver.clearErrorsAndAssertClean('T4-S5');
    },
  });

  // S6: Codex Citadel Peaceful Inspection (History Analysis + Culturae & 3D) -> Presets, OrbitControls, Actor Select & Tab Cycling
  register({
    id: 'T4-S6',
    tier: 4,
    feature: 'F7+F8+F9+F14+F15',
    track: 'r2_citadel_anim',
    name: 'S6: Peaceful Codex Citadel (Analysis & Culturae) -> Presets, OrbitControls, Actor HUD & Tab Cycling',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToCitadel(/^History Analysis$/i);
      const idleSeq = await driver.captureCanvasFrames(CITADEL_CANVAS_SELECTOR, 2, 280);
      assert.ok(idleSeq.maxChangedPixels >= 30, 'Citadel idle actors must animate');

      await driver.clickSelector('[data-testid="citadel-preset-spire"]');
      await sleep(160);
      const f0 = await driver.captureCanvasPng(CITADEL_CANVAS_SELECTOR);
      await driver.dragCanvas(CITADEL_CANVAS_SELECTOR, 110, -35, 8);
      const f1 = await driver.captureCanvasPng(CITADEL_CANVAS_SELECTOR);
      assert.ok(diffPng(f0, f1, 8).diffRatio > 0.015);

      await driver.clickSelector('[data-testid="citadel-select-sentinel"]');
      const hud = await driver.cdp.evaluate(
        () => document.querySelector('[data-testid="citadel-selected-hud"]')?.textContent || ''
      );
      assert.match(hud, /Praetorian Vanguard|Sentinel/i);

      await driver.clickButton(/^Culturae & 3D$/i);
      await driver.waitForCanvasReady(CITADEL_CANVAS_SELECTOR, 280, 220);
      const lorePng = await driver.captureCanvasPng(CITADEL_CANVAS_SELECTOR);
      assert.equal(analyzePng(lorePng).isBlank, false);
      await driver.clearErrorsAndAssertClean('T4-S6');
    },
  });

  // S7: Accessibility & Reduced Motion End-to-End Flow across CombatArena3D + 3D World + Citadel
  register({
    id: 'T4-S7',
    tier: 4,
    feature: 'F1-F6+F8+F13+F15+F16',
    track: 'r3_integration',
    name: 'S7: Accessibility prefers-reduced-motion: reduce across CombatArena3D, 3D World, and Citadel',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1', { reducedMotion: true });
      await driver.launchSkirmish();
      const combatSample = await driver.triggerAndSampleDom(
        () => driver.clickTile(2, 2),
        COMBAT_ARENA_SELECTOR,
        240
      );
      assert.equal(combatSample.nonIdleCssAnimCount, 0);
      await driver.clickAbility(2);
      await driver.clickTile(5, 2);
      assert.match((await driver.getComboBanner()) || '', /OVERLOAD DETONATION/i);

      await driver.navigateToWorld3D();
      await openWorldTravel(driver);
      await driver.clickButton(/Gladiator Arena Fight/i);
      assert.equal(analyzePng(await driver.captureCanvasPng(WORLD_CANVAS_SELECTOR)).isBlank, false);

      await driver.navigateToCitadel(/^History Analysis$/i);
      await driver.clickSelector('[data-testid="citadel-preset-sanctuary"]');
      assert.equal(analyzePng(await driver.captureCanvasPng(CITADEL_CANVAS_SELECTOR)).isBlank, false);
      await driver.clearErrorsAndAssertClean('T4-S7');
    },
  });

  // S8: Full Multi-Theater Endurance & 24-Step Demo Walkthrough Journey (Title -> Demo -> 3D Imperium -> Citadel -> Polity)
  register({
    id: 'T4-S8',
    tier: 4,
    feature: 'F1-F16',
    track: 'r3_integration',
    name: 'S8: Full Multi-Theater Endurance & Demo Walkthrough -> 3D Imperium -> Citadel -> Polity',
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
      // Step cleanly through all 24 demo steps via fixed step buttons until completion
      for (let stepNum = 1; stepNum <= 24; stepNum++) {
        if (await driver.hasButton(/^Close companion$/i)) {
          await driver.clickButton(/^Close companion$/i);
        }
        if (await driver.hasButton(/^Accept the Assignment$/i)) {
          await driver.clickButton(/^Accept the Assignment$/i);
        }
        if (await driver.hasButton(/^Return to the Imperium$/i)) {
          await driver.clickButton(/^Return to the Imperium$/i);
        }
        if (await driver.hasButton(/^Continue Reign$/i)) {
          await driver.clickButton(/^Continue Reign$/i);
        }
        if (await driver.hasButton(/^Continue$/i)) {
          await driver.clickButton(/^Continue$/i);
        }
        await driver.clickSelector(`${deckSel} button[title^="${stepNum}."]`);
        await driver.waitFor(
          (s, n) => {
            const txt = document.querySelector(s)?.innerText || '';
            return txt.includes(`STEP ${n}/24`) || txt.includes('24/24 Suites') || txt.includes('DEMO & TEST SUITE COMPLETE');
          },
          2000,
          20,
          `Demo step ${stepNum} did not activate`,
          [deckSel, stepNum]
        ).catch(async () => {
          await driver.clickSelector(`${deckSel} button[title^="${stepNum}."]`);
        });
      }
      await driver.waitFor(
        () => /24\/24\s+Suites/i.test(document.body.innerText || ''),
        5000,
        40,
        'Expected 24/24 Demo Suites verified'
      );
      assert.equal(await driver.hasButton(/Play This Enriched Campaign/i, deckSel), true);
      await driver.clickButton(/Play This Enriched Campaign/i, deckSel);
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      assert.equal(analyzePng(await driver.captureCanvasPng(WORLD_CANVAS_SELECTOR)).isBlank, false);
      await driver.navigateToCitadel(/^History Analysis$/i);
      assert.equal(analyzePng(await driver.captureCanvasPng(CITADEL_CANVAS_SELECTOR)).isBlank, false);
      await driver.clickNavTab(/^Polity|Vetting/i);
      await driver.clearErrorsAndAssertClean('T4-S8');
    },
  });
}
