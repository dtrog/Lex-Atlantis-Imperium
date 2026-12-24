/**
 * Tier 3: Cross-Feature Pairwise Combinations (20 tests >= 16 threshold).
 * Exercises shared state, theater transitions, animation lifecycles, and reduced motion.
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
import { analyzePng, compareFrameSequence, diffPng } from './png-diff.mjs';

export function registerTests(register) {
  register({
    id: 'T3-01',
    tier: 3,
    feature: 'F1+F2+F3+F4',
    track: 'r1_tactical_anim',
    name: 'Companion Buff + Hero Move + Overload Combo VFX + HP/Prime persistence across Companion Move',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.launchSkirmish();
      await driver.clickSelector('[data-testid="combat-companion-buff-btn"]');
      await driver.clickTile(2, 2);
      await driver.clickAbility(2); // Promethium Lance
      const before = await driver.captureCanvasPng(COMBAT_CANVAS_SELECTOR);
      await driver.clickTile(5, 2);
      await sleep(180);
      const during = await driver.captureCanvasPng(COMBAT_CANVAS_SELECTOR);
      assert.match((await driver.getComboBanner()) || '', /OVERLOAD DETONATION/i);
      assert.ok(diffPng(before, during, 8).changedPixels > 30, 'Expected Overload 3D VFX delta');
      const regBeforeMove = await driver.getTileInfo(5, 2);
      await driver.cdp.keyTap('Space');
      await driver.waitFor(() => /Turn\s+2/i.test(document.body.innerText || ''), 4000, 40, 'Turn 2');
      const regStartT2 = await driver.getTileInfo(5, 2);
      await driver.clickCombatUnit(/Valerius/i);
      await driver.clickTile(2, 1);
      const regAfterMove = await driver.getTileInfo(5, 2);
      assert.equal(
        regAfterMove.hp,
        regStartT2.hp,
        'Regulator damage on (5,2) must persist across Hero move'
      );
      assert.ok(regBeforeMove.hp < regBeforeMove.maxHp, 'Overload must have damaged Regulator on Turn 1');
      await driver.clearErrorsAndAssertClean('T3-01');
    },
  });

  register({
    id: 'T3-02',
    tier: 3,
    feature: 'F3+F4+F5',
    track: 'r1_tactical_anim',
    name: 'Lethal defeat + immediate unit switch + victory conclusion in CombatArena3D',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1&keepVetting=1');
      await driver.launchVettingDuel();
      await driver.clickTile(0, 0);
      await driver.clickAbility(3);
      const before = await driver.captureCanvasPng(COMBAT_CANVAS_SELECTOR);
      await driver.clickTile(4, 0);
      await sleep(220);
      const after = await driver.captureCanvasPng(COMBAT_CANVAS_SELECTOR);
      assert.ok(diffPng(before, after, 8).changedPixels > 25, 'Expected 3D defeat transition on (4,0)');
      for (let round = 0; round < 6; round++) {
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
        await sleep(200);
      }
      await driver.clickSelector('[data-testid="combat-conclude"]');
      await driver.waitFor(() => !document.querySelector('[data-testid="combat-arena-3d"]'));
      await driver.clearErrorsAndAssertClean('T3-02');
    },
  });

  register({
    id: 'T3-03',
    tier: 3,
    feature: 'F1+F3+F4+F6',
    track: 'r1_tactical_anim',
    name: 'Swarm Strike + Swarm Overwatch + Combo Detonation + Sequential Enemy Turn in CombatArena3D',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.clickNavTab(/^War Table$/i);
      await driver.clickButton(/Deploy Swarm Strike/i);
      await driver.waitForCombatArenaReady();
      await driver.clickSelector('[data-testid="combat-swarm-overwatch"]');
      await driver.clickTile(2, 2);
      await driver.clickAbility(2);
      await driver.clickTile(3, 1);
      const beforeTurn = await driver.captureCanvasPng(COMBAT_CANVAS_SELECTOR);
      await driver.cdp.keyTap('Space');
      await driver.waitFor(() => /Turn\s+2/i.test(document.body.innerText || ''));
      await sleep(220);
      const afterTurn = await driver.captureCanvasPng(COMBAT_CANVAS_SELECTOR);
      assert.ok(diffPng(beforeTurn, afterTurn, 8).changedPixels > 25, 'Expected enemy turn 3D delta during Swarm Siege');
      await driver.clearErrorsAndAssertClean('T3-03');
    },
  });

  register({
    id: 'T3-04',
    tier: 3,
    feature: 'F3+F4+F6',
    track: 'r1_tactical_anim',
    name: 'Superconduct stun combo suppresses stunned enemy attack while others execute sequential playback',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.launchSkirmish();
      await driver.clickTile(2, 2);
      await driver.clickAbility(3);
      await driver.clickTile(5, 2);
      const beforeTurn = await driver.captureCanvasPng(COMBAT_CANVAS_SELECTOR);
      await driver.cdp.keyTap('Space');
      await driver.waitFor(() => /Turn\s+2/i.test(document.body.innerText || ''));
      await sleep(220);
      const afterTurn = await driver.captureCanvasPng(COMBAT_CANVAS_SELECTOR);
      assert.ok(diffPng(beforeTurn, afterTurn, 8).changedPixels > 20);
      const logs = await driver.getCombatLogs();
      assert.ok(logs.some((l) => /recovers from Superconduct Stun/i.test(l)));
      await driver.clearErrorsAndAssertClean('T3-04');
    },
  });

  register({
    id: 'T3-05',
    tier: 3,
    feature: 'F2+F4+F5+F6',
    track: 'r1_tactical_anim',
    name: 'prefers-reduced-motion: reduce across full CombatArena3D turn (Move, Combo, Enemy Turn, Defeat)',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1&keepVetting=1', { reducedMotion: true });
      await driver.launchVettingDuel();
      const moveSample = await driver.triggerAndSampleDom(
        () => driver.clickTile(0, 0),
        COMBAT_ARENA_SELECTOR,
        220
      );
      assert.equal(moveSample.nonIdleCssAnimCount, 0);
      await driver.clickAbility(3);
      await driver.clickTile(4, 0);
      assert.equal(await driver.getEnemyTelegraphsCount(), 1);
      await driver.cdp.keyTap('Space');
      await driver.waitFor(() => /Turn\s+2/i.test(document.body.innerText || ''));
      await driver.clearErrorsAndAssertClean('T3-05');
    },
  });

  register({
    id: 'T3-06',
    tier: 3,
    feature: 'F6+F16',
    track: 'baseline_interaction',
    name: 'Save mid-combat -> Leave to Polity -> Load Slot 1 -> Complete duel -> Treasury increases',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1&keepVetting=1');
      const daBefore = await driver.cdp.evaluate(() => {
        const m = (document.body.innerText || '').match(/DA\s*(\d+)/);
        return m ? Number(m[1]) : 0;
      });
      await driver.launchVettingDuel();
      await driver.clickTile(0, 0);
      await driver.clickAbility(3);
      await driver.clickTile(4, 0);
      await driver.clickButton(/^Save$/i);
      await driver.waitFor(() => Boolean(document.querySelector('[role="dialog"]')));
      await driver.clickButton(/^Save Here$/i, '[role="dialog"]');
      await driver.clickButton(/Close \[Esc\]/i, '[role="dialog"]');
      await driver.clickNavTab(/^Vetting$/i);
      await driver.clickButton(/^Save$/i);
      await driver.waitFor(() => Boolean(document.querySelector('[role="dialog"]')));
      await driver.clickButton(/^Load$/i, '[role="dialog"]');
      await driver.waitForCombatArenaReady();
      for (let round = 0; round < 6; round++) {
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
        await sleep(200);
      }
      await driver.clickSelector('[data-testid="combat-conclude"]');
      await driver.waitFor(() => !document.querySelector('[data-testid="combat-arena-3d"]'));
      const daAfter = await driver.cdp.evaluate(() => {
        const m = (document.body.innerText || '').match(/DA\s*(\d+)/);
        return m ? Number(m[1]) : 0;
      });
      assert.ok(daAfter > daBefore, `Expected Dinarii to increase (${daBefore} -> ${daAfter})`);
      await driver.clearErrorsAndAssertClean('T3-06');
    },
  });

  register({
    id: 'T3-07',
    tier: 3,
    feature: 'F7+F8+F10+F13',
    track: 'r2_world3d_anim',
    name: '3D Imperium Sovereign WASD + Camera Follow + OrbitControls drag (peaceful exploration)',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      await driver.clickButton(/Camera: Free Orbit/i);
      await driver.cdp.keyDown('KeyW');
      await sleep(350);
      await driver.cdp.keyUp('KeyW');
      assert.equal(await driver.hasButton(/Blade Strike|Aether Pulse/i), false);
      await sleep(100);
      const f0 = await driver.captureCanvasPng(WORLD_CANVAS_SELECTOR);
      await driver.dragCanvas(WORLD_CANVAS_SELECTOR, 100, -30, 8);
      const f1 = await driver.captureCanvasPng(WORLD_CANVAS_SELECTOR);
      assert.ok(diffPng(f0, f1, 8).diffRatio > 0.015);
      await driver.clearErrorsAndAssertClean('T3-07');
    },
  });

  register({
    id: 'T3-08',
    tier: 3,
    feature: 'F7+F8+F9+F12',
    track: 'r2_world3d_anim',
    name: '3D Arena Gladiator Fight multi-frame duel -> Enter the Real-Time Show -> CombatArena3D real-time arena show',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      await openWorldTravel(driver);
      await driver.clickButton(/Gladiator Arena Fight/i);
      const seq = await driver.captureCanvasFrames(WORLD_CANVAS_SELECTOR, 3, 300);
      assert.equal(seq.anyBlank, false);
      assert.ok(seq.maxChangedPixels >= 40, '3D Arena duel landmark must animate');
      await driver.clickSelector('[data-testid="world3d-launch-ap-combat"]');
      await driver.waitForCombatArenaReady();
      const show = await driver.cdp.evaluate(() => {
        const root = document.querySelector('[data-testid="combat-arena-3d"]');
        return {
          show: root?.getAttribute('data-arena-show'),
          rail: Boolean(root?.querySelector('[data-testid="arena-fighter-rail"]')),
          liveBook: Boolean(root?.querySelector('[data-testid="arena-live-book"]')),
          endTurn: Boolean(root?.querySelector('[data-testid="combat-end-turn"]')),
        };
      });
      assert.equal(show.show, 'live', 'the 3D Arena launch should open the real-time arena show');
      assert.equal(show.rail, true, 'the real-time arena show should render its fighter rail');
      assert.equal(show.liveBook, true, 'the real-time arena show should render its live book');
      assert.equal(show.endTurn, false, 'the real-time arena show must not render an End Turn control');
      const arenaSeq = await driver.captureCanvasFrames(COMBAT_CANVAS_SELECTOR, 2, 240);
      assert.equal(arenaSeq.anyBlank, false);
      await driver.clearErrorsAndAssertClean('T3-08');
    },
  });

  register({
    id: 'T3-09',
    tier: 3,
    feature: 'F8+F11+F12+F13',
    track: 'r2_world3d_anim',
    name: '3D Imperium landmark tour (Palace -> Domus -> Rivals -> Frontier) -> Launch Frontier Siege AP Combat',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      for (const re of [
        /Imperial Palace & Holograms/i,
        /Domus: Spouse & Children/i,
        /Rival Leaders Pavilion/i,
        /Barbarian Frontier/i,
      ]) {
        await driver.clickButton(re);
        await sleep(80);
      }
      const seq = await driver.captureCanvasFrames(WORLD_CANVAS_SELECTOR, 2, 280);
      assert.ok(seq.maxChangedPixels >= 25);
      await driver.clickSelector('[data-testid="world3d-launch-ap-combat"]');
      await driver.waitForCombatArenaReady();
      await driver.clearErrorsAndAssertClean('T3-09');
    },
  });

  register({
    id: 'T3-10',
    tier: 3,
    feature: 'F1-F6+F7-F13',
    track: 'r3_integration',
    name: 'Frontier Siege -> Battle turn -> Switch to 3D Imperium -> Return to Battle preserves combat & WebGL',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      await openWorldTravel(driver);
      await driver.clickButton(/Barbarian Frontier/i);
      await driver.clickSelector('[data-testid="world3d-launch-ap-combat"]');
      await driver.waitForCombatArenaReady();
      await driver.clickTile(2, 2);
      await driver.navigateToWorld3D();
      const png = await driver.captureCanvasPng(WORLD_CANVAS_SELECTOR);
      assert.equal(analyzePng(png).isBlank, false);
      await driver.clickNavTab(/^Battle$/i);
      await driver.waitForCombatArenaReady();
      const hero = await driver.getTileInfo(2, 2);
      assert.match(hero.unitName || '', /Valerius/i);
      await driver.clearErrorsAndAssertClean('T3-10');
    },
  });

  register({
    id: 'T3-11',
    tier: 3,
    feature: 'F7+F8+F9+F14+F15',
    track: 'r2_citadel_anim',
    name: 'Citadel History Analysis presets + Orbit drag + Actor Selection + Culturae & 3D switch',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToCitadel(/^History Analysis$/i);
      await driver.clickSelector('[data-testid="citadel-preset-spire"]');
      await driver.dragCanvas(CITADEL_CANVAS_SELECTOR, 80, -20, 6);
      await driver.clickSelector('[data-testid="citadel-select-sentinel"]');
      await sleep(120);
      await driver.clickButton(/^Culturae & 3D$/i);
      await driver.waitForCanvasReady(CITADEL_CANVAS_SELECTOR, 280, 220);
      const seq = await driver.captureCanvasFrames(CITADEL_CANVAS_SELECTOR, 2, 280);
      assert.equal(seq.anyBlank, false);
      assert.ok(seq.maxChangedPixels >= 25);
      await driver.clearErrorsAndAssertClean('T3-11');
    },
  });

  register({
    id: 'T3-12',
    tier: 3,
    feature: 'F9+F13+F15+F16',
    track: 'r3_integration',
    name: 'Cross-theater WebGL lifecycle: 3D Imperium -> Citadel -> War Table -> 3D Imperium -> Citadel',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      await driver.navigateToCitadel(/^History Analysis$/i);
      await driver.clickNavTab(/^War Table$/i);
      await driver.navigateToWorld3D();
      await driver.navigateToCitadel(/^Culturae & 3D$/i);
      const png = await driver.captureCanvasPng(CITADEL_CANVAS_SELECTOR);
      assert.equal(analyzePng(png).isBlank, false);
      await driver.clearErrorsAndAssertClean('T3-12');
    },
  });

  register({
    id: 'T3-13',
    tier: 3,
    feature: 'F10+F13+F15+F16',
    track: 'r2_world3d_anim',
    name: 'prefers-reduced-motion: reduce across 3D Imperium and Codex Citadel controls',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1', { reducedMotion: true });
      await driver.navigateToWorld3D();
      await driver.cdp.keyDown('KeyW');
      await sleep(250);
      await driver.cdp.keyUp('KeyW');
      await openWorldTravel(driver);
      await driver.clickButton(/Gladiator Arena Fight/i);
      await driver.navigateToCitadel(/^History Analysis$/i);
      await driver.clickButton(/^Aether Spire$/i);
      const png = await driver.captureCanvasPng(CITADEL_CANVAS_SELECTOR);
      assert.equal(analyzePng(png).isBlank, false);
      await driver.clearErrorsAndAssertClean('T3-13');
    },
  });

  register({
    id: 'T3-14',
    tier: 3,
    feature: 'F1+F6+F16',
    track: 'baseline_interaction',
    name: 'Adopt & deploy wild beast in Polity Menagerie -> the real-time Gladiator Games show deploys the beast in the arena fighter rail',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.clickSelector('[data-testid="polity-subtab-arena"]');
      await driver.clickButton(/Adopt \/ Tame/i);
      await driver.clickSelector('[data-testid="arena-gladiator-games-btn"]');
      await driver.waitForCombatArenaReady();
      const show = await driver.cdp.evaluate(() => {
        const root = document.querySelector('[data-testid="combat-arena-3d"]');
        const cards = Array.from(root?.querySelectorAll('[data-testid="arena-fighter-card"]') || []).map(
          (el) => ({
            unitId: el.getAttribute('data-unit-id') || '',
            side: el.getAttribute('data-side') || '',
            hp: Number(el.getAttribute('data-hp')),
            text: (el.textContent || '').replace(/\s+/g, ' ').trim(),
          })
        );
        return {
          show: root?.getAttribute('data-arena-show'),
          endTurn: Boolean(root?.querySelector('[data-testid="combat-end-turn"]')),
          tileButtons: root?.querySelectorAll('[data-testid^="combat-tile-"]').length ?? -1,
          cards,
        };
      });
      assert.equal(show.show, 'live', 'the adopted-beast card should open the real-time arena show');
      assert.equal(show.endTurn, false, 'the real-time show must not render an End Turn control');
      assert.equal(show.tileButtons, 0, 'the real-time show deploys units in the fighter rail, not the AP tile radar');
      const petCard = show.cards.find(
        (card) =>
          card.unitId.startsWith('pet_') ||
          /Wolf|Beast|Panther|Hound|Lion|Eagle|Basilisk|Brutus/i.test(card.text)
      );
      assert.ok(petCard, 'Adopted beast should deploy in Gladiator Games');
      assert.match(petCard.unitId, /^pet_/, 'the adopted beast should deploy as a house pet unit');
      assert.equal(petCard.side, 'house', 'the adopted beast should fight on the house side');
      assert.ok(petCard.hp > 0, 'the adopted beast should be alive at the opening bell');
      assert.ok(
        show.cards.length >= 2,
        `the fighter rail should list the whole card (got ${show.cards.length})`
      );
      await driver.clearErrorsAndAssertClean('T3-14');
    },
  });

  register({
    id: 'T3-15',
    tier: 3,
    feature: 'F6+F16',
    track: 'baseline_interaction',
    name: 'Answer 4 Vetting Inquiries + Win Gladiatorum Duel -> Vetting tab promotes to Polity (citizen at 20% Dom)',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1&keepVetting=1');
      await driver.completeVettingInquiries();
      await driver.launchVettingDuel();
      for (let round = 0; round < 6; round++) {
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
        await sleep(200);
      }
      await driver.clickSelector('[data-testid="combat-conclude"]');
      await driver.waitFor(() => !document.querySelector('[data-testid="combat-arena-3d"]'));
      if (await driver.hasButton(/^Continue$/i)) {
        await driver.clickButton(/^Continue$/i);
      }
      const navText = await driver.cdp.evaluate(
        () => document.querySelector('nav[aria-label="Campaign Theaters"]')?.textContent || ''
      );
      assert.match(navText, /Polity/i, 'Nav tab should promote from Vetting to Polity');
      const stage = await driver.cdp.evaluate(
        () => document.querySelector('[data-testid="progression-stage-badge"]')?.getAttribute('data-stage') || ''
      );
      assert.equal(stage, 'citizen', 'Completing Vetting must land in citizen stage');
      await driver.clearErrorsAndAssertClean('T3-15');
    },
  });

  register({
    id: 'T3-16',
    tier: 3,
    feature: 'F1+F2+F3+F4',
    track: 'r1_tactical_anim',
    name: 'Alley Brawl: Thermal Shatter combo + Hero move & strike + Sequential enemy turn in CombatArena3D',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.launchAlleyBrawl();
      await driver.clickCombatUnit(/Valerius/i);
      await driver.clickTile(2, 2);
      await driver.clickAbility(3); // Cryo Sanction on oiled Dockyard Enforcer Captain (3,2) -> THERMAL SHATTER
      const before = await driver.captureCanvasPng(COMBAT_CANVAS_SELECTOR);
      await driver.clickTile(3, 2);
      await sleep(180);
      const after = await driver.captureCanvasPng(COMBAT_CANVAS_SELECTOR);
      assert.match((await driver.getComboBanner()) || '', /THERMAL SHATTER|OVERLOAD DETONATION/i);
      assert.ok(diffPng(before, after, 8).changedPixels > 25);
      await driver.cdp.keyTap('Space');
      await driver.waitFor(() => /Turn\s+2/i.test(document.body.innerText || ''));
      await driver.clearErrorsAndAssertClean('T3-16');
    },
  });

  register({
    id: 'T3-17',
    tier: 3,
    feature: 'F6+F14+F15+F16',
    track: 'r3_integration',
    name: 'War Table diplomacy (Alliance + War) updates CitadelScene3D Allied & Hostile telemetry',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.clickNavTab(/^War Table$/i);
      await driver.clickButton(/North Atlantic Hegemony|Washington/i);
      await driver.clickSelector('[data-testid="wartable-tab-war"]');
      await driver.clickButton(/Propose Alliance/i);
      await driver.navigateToCitadel(/^Culturae & 3D$/i);
      const txt = await driver.cdp.evaluate(() => document.body.innerText || '');
      assert.match(txt, /Allied \([2-9]\d*\)/i);
      const png = await driver.captureCanvasPng(CITADEL_CANVAS_SELECTOR);
      assert.equal(analyzePng(png).isBlank, false);
      await driver.clearErrorsAndAssertClean('T3-17');
    },
  });

  register({
    id: 'T3-18',
    tier: 3,
    feature: 'F1-F16',
    track: 'r3_integration',
    name: 'Title -> Demo Walkthrough Step 7 CombatArena3D -> Step 8 Codex -> Exit preserves stability',
    async run(driver) {
      await driver.resetAndBoot('');
      await driver.clickButton(/Watch Demo & Test/i);
      await driver.waitFor(() =>
        Boolean(document.querySelector('aside[aria-label="Live Demo Walkthrough and Feature Test Coverage Deck"]'))
      );
      await driver.clickButton(/^Pause$/i, 'aside[aria-label*="Live Demo Walkthrough"]');
      await driver.clickSelector('aside[aria-label*="Live Demo Walkthrough"] button[title^="7."]');
      await driver.waitForCombatArenaReady();
      await driver.clickSelector('aside[aria-label*="Live Demo Walkthrough"] button[title^="8."]');
      await driver.clickButton(/^Exit$/i, 'aside[aria-label*="Live Demo Walkthrough"]');
      await driver.clearErrorsAndAssertClean('T3-18');
    },
  });

  register({
    id: 'T3-19',
    tier: 3,
    feature: 'F6+F7+F12',
    track: 'r3_integration',
    name: 'Arena enforces real-time watch-only Gladiator Games (no auto-tournaments/bouts, no AP turns): spectator show clock, live book and terminal settlement',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      // '?autostart=1' now lands on the 3D Imperium. Reach the Polity tab before
      // selecting its Arena section; the checks below are unchanged.
      if (!(await driver.cdp.evaluate(() => Boolean(document.querySelector('[data-testid="polity-subtab-arena"]'))))) {
        await driver.clickNavTab(/^Polity$/i);
      }
      await driver.clickSelector('[data-testid="polity-subtab-arena"]');
      // Auto-resolved tournament / bout buttons must NOT exist in DOM
      assert.equal(await driver.hasButton(/Enter Tournament|3D Arena Bout|Gamble 100 DA|Send to Fight/i), false);
      // Adopt a beast so the retinue has its war hound, then launch the
      // watch-only spectator show. (The non-combat Ludi Cursus 3D Race is its own
      // test T3-20: mixing that second 3D scene into this flow blew the per-test
      // 35s budget and crashed the SwiftShader renderer before the arena part.)
      await driver.clickButton(/Adopt \/ Tame/i);
      // DOM-activate the spectator CTA: its pointer path scrolls and repaints the
      // long Arena page (seconds under SwiftShader). The real onClick still runs.
      const spectatorClick = await driver.cdp.evaluate(() => {
        const btn = document.querySelector('[data-testid="arena-spectator-btn"]');
        if (!btn) return 'not-found';
        if (btn.disabled) return 'disabled';
        btn.click();
        return 'clicked';
      });
      assert.equal(spectatorClick, 'clicked', `the spectator arena CTA could not be activated (${spectatorClick})`);
      await driver.waitForCombatArenaReady();
      const spectatorAudit = await driver.cdp.evaluate(() => {
        const arena = document.querySelector('[data-testid="combat-arena-3d"]');
        const cards = Array.from(arena?.querySelectorAll('[data-testid="arena-fighter-card"]') ?? []);
        const unitIds = cards.map((el) => el.getAttribute('data-unit-id') ?? '');
        return {
          missionType: arena?.getAttribute('data-mission-type'),
          show: arena?.getAttribute('data-arena-show'),
          elapsed: Number(arena?.getAttribute('data-arena-elapsed') ?? -1),
          hasHero: unitIds.includes('hero'),
          hasCompanion: unitIds.includes('companion'),
          hasEndTurn: Boolean(arena?.querySelector('[data-testid="combat-end-turn"]')),
          hasPet: unitIds.some((id) => id.startsWith('pet_')),
          hasRail: Boolean(arena?.querySelector('[data-testid="arena-fighter-rail"]')),
          hasLiveBook: Boolean(arena?.querySelector('[data-testid="arena-live-book"]')),
          abilityButtons: arena?.querySelectorAll('[data-testid^="combat-ability-"]').length ?? -1,
          tileButtons: arena?.querySelectorAll('[data-testid^="combat-tile-"]').length ?? -1,
        };
      });
      assert.equal(spectatorAudit.missionType, 'gladiator_games');
      assert.equal(spectatorAudit.show, 'live', 'spectator battles now run as a real-time arena show');
      assert.equal(spectatorAudit.hasHero, false, 'the sovereign must not take the spectator sands');
      assert.equal(spectatorAudit.hasCompanion, false, 'the companion stays in the stands too');
      assert.equal(spectatorAudit.hasEndTurn, false, 'spectator battles hide the End Turn control');
      assert.equal(spectatorAudit.hasPet, true, 'the retinue beast deploys onto the sands');
      assert.equal(spectatorAudit.hasRail, true, 'the spectator show should render its fighter rail');
      assert.equal(spectatorAudit.hasLiveBook, true, 'the spectator show should render its live book');
      assert.equal(spectatorAudit.abilityButtons, 0, 'watch-only spectator shows hide the AP ability buttons');
      assert.equal(spectatorAudit.tileButtons, 0, 'watch-only spectator shows hide the AP tile radar');

      // The old fast-forward Space loop is gone: the Space hotkey must not end a
      // turn or unlock AP control, while the show clock advances on its own.
      await driver.cdp.keyTap(' ');
      await driver.waitFor(
        (started) =>
          Number(document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-elapsed') ?? -1) >=
          started + 100,
        6000,
        40,
        'the spectator show clock did not advance without input',
        [spectatorAudit.elapsed]
      );
      assert.equal(
        await driver.cdp.evaluate(() =>
          Boolean(document.querySelector('[data-testid="combat-end-turn"]'))
        ),
        false,
        'the Space hotkey must not switch the spectator show into a turn-based battle'
      );

      // The show has no player turns to fast-forward. Freeze it with its own
      // Pause control, then write a terminal spectator autosave and load it
      // through the real Save & Load flow (a natural finish needs a long
      // software-GL animation, which this suite cannot reliably idle through).
      await driver.pauseArenaShow();
      const spectatorSave = await driver.waitFor(
        (key) => {
          let archive;
          try {
            archive = JSON.parse(localStorage.getItem(key) || '{}');
          } catch {
            return null;
          }
          const payload = archive?.autosave?.payload;
          const combat = payload?.combat;
          if (!combat || !combat.arenaShow) return null;
          if (combat.missionType !== 'gladiator_games') return null;
          if (payload.theater !== 'combat') return null;
          return { phase: combat.phase, finished: Boolean(combat.arenaShow.finished) };
        },
        5000,
        80,
        'the spectator show autosave was not written',
        ['lex_atlantis_imperium_slots_v2']
      );
      assert.equal(spectatorSave.phase, 'player', 'the paused spectator autosave should still be a live show');
      assert.equal(spectatorSave.finished, false, 'the saved spectator show should not be finished yet');

      const injectedSpectator = await driver.cdp.evaluate((key) => {
        let archive;
        try {
          archive = JSON.parse(localStorage.getItem(key) || '{}');
        } catch {
          return { ok: false, reason: 'unparseable archive' };
        }
        const payload = archive?.autosave?.payload;
        const combat = payload?.combat;
        if (!combat || !combat.arenaShow) return { ok: false, reason: 'no arena show in the autosave' };
        const enemies = (combat.units || []).filter((u) => u && u.faction === 'enemy');
        if (enemies.length === 0) return { ok: false, reason: 'no enemy units in the spectator show' };
        combat.phase = 'victory';
        combat.arenaShow.finished = true;
        combat.arenaShow.elapsedMs = Math.max(Number(combat.arenaShow.elapsedMs) || 0, 5400);
        combat.enemiesDefeated = Math.max(3, Number(combat.enemiesDefeated) || 0, enemies.length);
        combat.combosTriggered = Math.max(8, Number(combat.combosTriggered) || 0);
        combat.units = (combat.units || []).map((u) =>
          u && u.faction === 'enemy' ? { ...u, hp: 0, ap: 0 } : u
        );
        payload.theater = 'combat';
        localStorage.setItem(key, JSON.stringify(archive));
        return { ok: true, phase: combat.phase, showFinished: Boolean(combat.arenaShow.finished), enemies: enemies.length };
      }, 'lex_atlantis_imperium_slots_v2');
      assert.equal(injectedSpectator.ok, true, `terminal spectator injection failed: ${injectedSpectator.reason}`);
      assert.equal(injectedSpectator.phase, 'victory', 'injected spectator fixture should be terminal victory');
      assert.equal(injectedSpectator.showFinished, true, 'the injected fixture must finish the arena show');
      assert.ok(injectedSpectator.enemies > 0, 'the spectator fixture should have enemies to fell');

      // The running show's fixed z-70 overlay covers the HUD and the z-50
      // Save & Load modal, so activate the real buttons through their own click
      // handlers instead of pointer hit-testing covered controls.
      await driver.activateButtonByText(/^Save$/i);
      const saveModalSelector = '[aria-labelledby="save-load-modal-title"]';
      await driver.waitFor(
        () => Boolean(document.querySelector('[aria-labelledby="save-load-modal-title"]')),
        4000,
        25,
        'save dialog did not open'
      );
      await driver.waitFor(
        () =>
          Array.from(document.querySelectorAll('[aria-labelledby="save-load-modal-title"] button')).some((b) =>
            /^Load Autosave$/i.test((b.textContent || '').trim())
          ),
        4000,
        25,
        'save dialog did not offer Load Autosave'
      );
      await driver.activateButtonByText(/^Load Autosave$/i, saveModalSelector);
      await driver.waitFor(
        () => !document.querySelector('[aria-labelledby="save-load-modal-title"]'),
        4000,
        25,
        'save dialog did not close after Load Autosave'
      );
      await driver.waitFor(
        () => {
          const root = document.querySelector('[data-testid="combat-arena-3d"]');
          return (
            Boolean(root) &&
            root.getAttribute('data-combat-phase') === 'victory' &&
            Boolean(document.querySelector('[data-testid="combat-conclude"]'))
          );
        },
        8000,
        40,
        'loaded terminal spectator autosave did not mount the victory card with combat-conclude'
      );
      const closedBook = await driver.cdp.evaluate(() => {
        const book = document.querySelector('[data-testid="arena-live-book"]');
        const place = document.querySelector('[data-testid="arena-live-book-place"]');
        return {
          finished: book?.getAttribute('data-finished') ?? null,
          open: book?.getAttribute('data-open') ?? null,
          placeDisabled: place ? Boolean(place.disabled) : null,
        };
      });
      assert.equal(closedBook.finished, 'true', 'a terminal spectator show should mark its live book finished');
      assert.equal(closedBook.open, 'false', 'a terminal spectator show must close its live book');
      assert.equal(closedBook.placeDisabled, true, 'a terminal spectator show must refuse new live tickets');

      // Every arenaShow now opens the full-viewport theatre. A terminal show
      // parks its verdict in a side sheet; open that sheet before concluding.
      // Wave 99 opens that side sheet by itself and the header chip is a toggle.
      if (await driver.cdp.evaluate(() => document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-overlay') !== 'verdict')) {
        if (await driver.cdp.evaluate(() => Boolean(document.querySelector('[data-testid="arena-theatre-verdict-open"]')))) {
          await driver.clickSelector('[data-testid="arena-theatre-verdict-open"]');
        }
      }
      await driver.clickSelector('[data-testid="combat-conclude"]');
      await driver.waitFor(() => !document.querySelector('[data-testid="combat-arena-3d"]'));
      if (await driver.hasButton(/^Continue$/i)) {
        await driver.clickButton(/^Continue$/i);
      }
      if (await driver.hasButton(/^Return to the Imperium$/i)) {
        await driver.clickButton(/^Return to the Imperium$/i);
      }

      // The manual's ridicule cards render with purse + lethality meta; empty
      // rosters show as disabled cards instead of missing buttons.
      await driver.clickNavTab(/^Polity$/i);
      await driver.clickSelector('[data-testid="polity-subtab-arena"]');
      const boutCards = await driver.cdp.evaluate(() => {
        const read = (id) => {
          const el = document.querySelector(`[data-testid="${id}"]`);
          return el
            ? {
                exists: true,
                disabled: Boolean(el.disabled),
                text: (el.textContent || '').replace(/\s+/g, ' ').trim(),
              }
            : { exists: false };
        };
        return {
          asyli: read('arena-bout-asyli'),
          captivi: read('arena-bout-captivi'),
          unterkind: read('arena-bout-unterkind'),
        };
      });
      for (const [key, card] of Object.entries(boutCards)) {
        assert.equal(card.exists, true, `${key} card must render`);
        assert.match(card.text, /LETHAL/, `${key} card must state its lethality`);
        assert.match(card.text, /PURSE \d+ DA/, `${key} card must list its purse`);
      }
      assert.equal(
        boutCards.asyli.disabled,
        true,
        'the asylum card is disabled while the roster is empty'
      );
      await driver.clearErrorsAndAssertClean('T3-19');
    },
  });

  register({
    id: 'T3-20',
    tier: 3,
    feature: 'F6+F12',
    track: 'r3_integration',
    name: 'Non-combat Ludi Cursus 3D Race mounts a live WebGL track and renders a non-blank composited frame',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.clickSelector('[data-testid="polity-subtab-arena"]');
      // Adopt a beast so Ludi Cursus has an entrant ready, then launch the
      // non-combat Ludi Cursus 3D Track.
      await driver.clickButton(/Adopt \/ Tame/i);
      await driver.clickButton(/Open the Ludi Cursus/i);
      const raceCanvasSel = '[data-testid="race-track-canvas"] canvas';
      const info = await driver.waitForCanvasReady(raceCanvasSel, 240, 200);
      assert.ok(info.hasContext, 'Ludi Cursus race track canvas must have a WebGL context');
      assert.equal(info.contextLost, false);
      assert.equal(info.glError, 0);
      // One composited frame is enough for the non-blank assertion (the old
      // 3-frame sequence only checked anyBlank). Under SwiftShader, repeated
      // screenshots of the live race canvas crash the renderer once the race
      // scene has been rendering for a few seconds (reproduced with no arena
      // show mounted at all), so take a single capture.
      const racePng = await driver.captureCanvasPng(raceCanvasSel);
      assert.equal(analyzePng(racePng).isBlank, false, 'Ludi Cursus 3D race track rendered blank');
      await driver.clickButton(/^Close$/i, '[role="dialog"]');
      await driver.waitFor(() => !document.querySelector('[data-testid="race-track-canvas"]'));
      await driver.clearErrorsAndAssertClean('T3-20');
    },
  });
}
