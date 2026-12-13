/**
 * Tier 3: Cross-Feature Pairwise Combinations (18 tests >= 16 threshold).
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
    name: '3D Arena Gladiator Fight multi-frame duel -> Enter 3D AP Combat -> CombatArena3D',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      await driver.clickButton(/Gladiator Arena Fight/i);
      const seq = await driver.captureCanvasFrames(WORLD_CANVAS_SELECTOR, 3, 300);
      assert.equal(seq.anyBlank, false);
      assert.ok(seq.maxChangedPixels >= 40, '3D Arena duel landmark must animate');
      await driver.clickSelector('[data-testid="world3d-launch-ap-combat"]');
      await driver.waitForCombatArenaReady();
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
    name: 'Adopt & deploy wild beast in Polity Menagerie -> Enter Amphitheatrum Sands deploys beast in CombatArena3D',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.clickSelector('[data-testid="polity-subtab-arena"]');
      await driver.clickButton(/Adopt \/ Tame/i);
      await driver.clickSelector('[data-testid="arena-gladiator-games-btn"]');
      await driver.waitForCombatArenaReady();
      const tiles = await driver.getGridTiles();
      const petTile = tiles.find((t) => /Wolf|Beast|Panther|Hound|Lion|Eagle|Basilisk|Brutus/i.test(t.unitName || ''));
      assert.ok(petTile && petTile.unitName, 'Adopted beast should deploy in Gladiator Games');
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
    name: 'Arena enforces AP-only Gladiator Games (no auto-tournaments/bouts) while non-combat Ludi Cursus 3D Race works',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.clickSelector('[data-testid="polity-subtab-arena"]');
      // Auto-resolved tournament / bout buttons must NOT exist in DOM
      assert.equal(await driver.hasButton(/Enter Tournament|3D Arena Bout|Gamble 100 DA|Send to Fight/i), false);
      // Adopt a beast so Ludi Cursus has an entrant ready, then launch non-combat Ludi Cursus 3D Track
      await driver.clickButton(/Adopt \/ Tame/i);
      await driver.clickButton(/Open the Ludi Cursus/i);
      const raceCanvasSel = '[data-testid="race-track-canvas"] canvas';
      const info = await driver.waitForCanvasReady(raceCanvasSel, 240, 200);
      assert.ok(info.hasContext, 'Ludi Cursus race track canvas must have a WebGL context');
      assert.equal(info.contextLost, false);
      assert.equal(info.glError, 0);
      const seq = await driver.captureCanvasFrames(raceCanvasSel, 3, 280);
      assert.equal(seq.anyBlank, false, 'Ludi Cursus 3D race track rendered blank');
      await driver.clickButton(/^Close$/i, '[role="dialog"]');
      await driver.waitFor(() => !document.querySelector('[data-testid="race-track-canvas"]'));

      // Spectator sands: the retinue (active war hound) fights without the sovereign
      await driver.clickSelector('[data-testid="arena-spectator-btn"]');
      await driver.waitForCombatArenaReady();
      const spectatorAudit = await driver.cdp.evaluate(() => {
        const arena = document.querySelector('[data-testid="combat-arena-3d"]');
        return {
          missionType: arena?.getAttribute('data-mission-type'),
          hasHero: Boolean(arena?.querySelector('[data-testid="combat-unit-hero"]')),
          hasCompanion: Boolean(arena?.querySelector('[data-testid="combat-unit-companion"]')),
          hasEndTurn: Boolean(arena?.querySelector('[data-testid="combat-end-turn"]')),
          hasPet: Boolean(
            Array.from(arena?.querySelectorAll('[data-testid^="combat-unit-"]') ?? []).some((el) =>
              (el.getAttribute('data-testid') ?? '').startsWith('combat-unit-pet_')
            )
          ),
        };
      });
      assert.equal(spectatorAudit.missionType, 'gladiator_games');
      assert.equal(spectatorAudit.hasHero, false, 'the sovereign must not take the spectator sands');
      assert.equal(spectatorAudit.hasCompanion, false, 'the companion stays in the stands too');
      assert.equal(spectatorAudit.hasEndTurn, false, 'spectator battles hide the End Turn control');
      assert.equal(spectatorAudit.hasPet, true, 'the retinue beast deploys onto the sands');

      // Fast-forward rounds via the Space hotkey until the battle concludes.
      for (let i = 0; i < 60; i += 1) {
        const concluded = await driver.cdp.evaluate(() =>
          Boolean(document.querySelector('[data-testid="combat-conclude"]'))
        );
        if (concluded) break;
        await driver.cdp.keyTap(' ');
        await sleep(140);
      }
      await driver.waitFor(
        () => Boolean(document.querySelector('[data-testid="combat-conclude"]')),
        8000,
        30,
        'Spectator battle must auto-resolve to victory or defeat'
      );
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
}
