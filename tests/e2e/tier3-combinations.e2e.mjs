/**
 * Tier 3: Cross-Feature Pairwise Combinations (18 tests >= 16 threshold).
 * Exercises shared state, theater transitions, animation lifecycles, and reduced motion.
 */

import assert from 'node:assert/strict';
import {
  CITADEL_CANVAS_SELECTOR,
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
    name: 'Companion Buff + Hero Move + Overload Combo VFX + Floating Damage persistence across Companion Move',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.launchSkirmish();
      await driver.clickButton(/Apply Buff &/i);
      await driver.clickTile(2, 2);
      await driver.clickAbility(2); // Promethium Lance
      const atkSample = await driver.triggerAndSampleDom(
        () => driver.clickTile(5, 2),
        '[data-testid="tactical-grid"]',
        420
      );
      assert.match((await driver.getComboBanner()) || '', /OVERLOAD DETONATION/i);
      assert.ok(atkSample.floatingDamageTexts.length > 0, 'Expected floating damage numbers');
      await driver.clickCombatUnit(/Sentinel-IV/i);
      await driver.clickTile(2, 3);
      const regAfterMove = await driver.getTileInfo(5, 2);
      assert.ok(
        regAfterMove.floatingTexts.length > 0,
        'Floating damage on (5,2) must persist across Companion move'
      );
      await driver.clearErrorsAndAssertClean('T3-01');
    },
  });

  register({
    id: 'T3-02',
    tier: 3,
    feature: 'F3+F4+F5',
    track: 'r1_tactical_anim',
    name: 'Lethal Overload splash defeat + immediate unit switch + victory conclusion',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.clickButton(/Enter Gladiatorum Duel/i);
      await driver.waitFor(() => Boolean(document.querySelector('[data-testid="tactical-grid"]')));
      // Kill (4,0) with Cryo Sanction from High Ground (0,0)
      await driver.clickTile(0, 0);
      await driver.clickAbility(3);
      const defeatSample = await driver.triggerAndSampleDom(
        () => driver.clickTile(4, 0),
        '[data-testid="tactical-grid"] button[aria-label^="Tile 4,0 "]',
        400
      );
      assert.ok(
        defeatSample.activeAnimations.some((a) => /defeat|collapse/i.test(a.name)) ||
          defeatSample.transientNodes.some((n) => /defeat|ghost/i.test(n)) ||
          defeatSample.maxOpacityDelta > 0.2,
        'Expected defeat transition on (4,0)'
      );
      // Immediately switch to Companion and finish Proctor
      await driver.clickCombatUnit(/Sentinel-IV/i);
      await driver.clickTile(2, 2);
      await driver.clickAbility(2);
      await driver.clickTile(4, 2);
      await driver.clickAbility(1);
      await driver.clickTile(4, 2);
      if (!(await driver.hasButton(/Claim Victory & Loot/i))) {
        await driver.cdp.keyTap('Space');
        await driver.waitFor(() => /Turn\s+2/i.test(document.body.innerText || ''));
        await driver.clickCombatUnit(/Sentinel-IV/i);
        await driver.clickAbility(2);
        const tiles = await driver.getGridTiles();
        const proctor = tiles.find((t) => /Examinator/i.test(t.unitName || ''));
        if (proctor) await driver.clickTile(proctor.x, proctor.y);
      }
      await driver.clickButton(/Claim Victory & Loot/i);
      await driver.waitFor(() => !document.querySelector('[data-testid="tactical-grid"]'));
      await driver.clearErrorsAndAssertClean('T3-02');
    },
  });

  register({
    id: 'T3-03',
    tier: 3,
    feature: 'F1+F3+F4+F6',
    track: 'r1_tactical_anim',
    name: 'Swarm Strike + Swarm Overwatch + Combo Detonation + Sequential Enemy Turn',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.clickNavTab(/^War Table$/i);
      await driver.clickButton(/Deploy Swarm Strike/i);
      await driver.waitFor(() => Boolean(document.querySelector('[data-testid="tactical-grid"]')));
      await driver.clickButton(/Swarm Overwatch Strike/i);
      await driver.clickTile(2, 2);
      await driver.clickAbility(2);
      await driver.clickTile(3, 1); // Bastion Enforcer (oiled) or move to hit
      const turnSample = await driver.triggerAndSampleDom(
        () => driver.cdp.keyTap('Space'),
        '[data-testid="tactical-grid"]',
        850
      );
      await driver.waitFor(() => /Turn\s+2/i.test(document.body.innerText || ''));
      assert.ok(
        turnSample.timelineChangesCount >= 2 &&
          (turnSample.rootTransformChanges > 0 || turnSample.filterChanges > 0),
        'Expected sequential enemy turn animations during Swarm Siege'
      );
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
      await driver.clickAbility(3); // Cryo on Charged Regulator (5,2) -> Stun
      await driver.clickTile(5, 2);
      const turnSample = await driver.triggerAndSampleDom(
        () => driver.cdp.keyTap('Space'),
        '[data-testid="tactical-grid"]',
        850
      );
      await driver.waitFor(() => /Turn\s+2/i.test(document.body.innerText || ''));
      const logs = await driver.getCombatLogs();
      assert.ok(logs.some((l) => /recovers from Superconduct Stun/i.test(l)));
      assert.ok(turnSample.timelineChangesCount >= 2, 'Remaining enemies should play back sequentially');
      await driver.clearErrorsAndAssertClean('T3-04');
    },
  });

  register({
    id: 'T3-05',
    tier: 3,
    feature: 'F2+F4+F5+F6',
    track: 'r1_tactical_anim',
    name: 'prefers-reduced-motion: reduce across full Combat turn (Move, Combo, Enemy Turn, Defeat)',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1', { reducedMotion: true });
      await driver.clickButton(/Enter Gladiatorum Duel/i);
      await driver.waitFor(() => Boolean(document.querySelector('[data-testid="tactical-grid"]')));
      const moveSample = await driver.triggerAndSampleDom(
        () => driver.clickTile(0, 0),
        '[data-testid="tactical-grid"]',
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
      await driver.resetAndBoot('?autostart=1');
      const daBefore = await driver.cdp.evaluate(() => {
        const m = (document.body.innerText || '').match(/DA\s*(\d+)/);
        return m ? Number(m[1]) : 0;
      });
      await driver.clickButton(/Enter Gladiatorum Duel/i);
      await driver.waitFor(() => Boolean(document.querySelector('[data-testid="tactical-grid"]')));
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
      await driver.waitFor(() => Boolean(document.querySelector('[data-testid="tactical-grid"]')));
      await driver.clickCombatUnit(/Sentinel-IV/i);
      await driver.clickTile(2, 2);
      await driver.clickAbility(2);
      await driver.clickTile(4, 2);
      await driver.clickAbility(1);
      await driver.clickTile(4, 2);
      if (!(await driver.hasButton(/Claim Victory & Loot/i))) {
        await driver.cdp.keyTap('Space');
        await driver.waitFor(() => /Turn\s+2/i.test(document.body.innerText || ''));
        await driver.clickCombatUnit(/Sentinel-IV/i);
        await driver.clickAbility(2);
        const tiles = await driver.getGridTiles();
        const proctor = tiles.find((t) => /Examinator/i.test(t.unitName || ''));
        if (proctor) await driver.clickTile(proctor.x, proctor.y);
      }
      await driver.clickButton(/Claim Victory & Loot/i);
      await driver.waitFor(() => !document.querySelector('[data-testid="tactical-grid"]'));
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
    name: '3D Imperium Sovereign WASD + Camera Follow + Interactive Attack + OrbitControls drag',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      await driver.clickButton(/Camera: Free Orbit/i);
      await driver.cdp.keyDown('KeyW');
      await sleep(350);
      await driver.cdp.keyUp('KeyW');
      const ctrl = await driver.findAndClickSceneCombatControl('main');
      assert.ok(ctrl, 'Expected Sovereign attack control in 3D Imperium');
      await sleep(140);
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
    name: '3D Arena Gladiator Fight multi-frame duel -> Enter Gladiator Fight Now -> Animated Tactical Arena',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      await driver.clickButton(/Gladiator Arena Fight/i);
      const seq = await driver.captureCanvasFrames(WORLD_CANVAS_SELECTOR, 3, 300);
      assert.equal(seq.anyBlank, false);
      assert.ok(seq.maxChangedPixels >= 40, '3D Arena duel must animate');
      await driver.clickButton(/Enter Gladiator Fight Now/i, 'aside');
      await driver.waitFor(() => Boolean(document.querySelector('[data-testid="tactical-grid"]')));
      const lionIdle = await driver.sampleDomAnimations(
        '[data-testid="tactical-grid"] button[aria-label^="Tile 4,4 "]',
        280
      );
      assert.ok(
        lionIdle.animCount > 0 || lionIdle.nonIdleCssAnimCount > 0 || lionIdle.transformChanges > 0,
        'Tactical Arena Lion should animate after launching from 3D World'
      );
      await driver.clearErrorsAndAssertClean('T3-08');
    },
  });

  register({
    id: 'T3-09',
    tier: 3,
    feature: 'F8+F11+F12+F13',
    track: 'r2_world3d_anim',
    name: '3D Imperium landmark tour (Palace -> Domus -> Rivals -> Frontier) -> Launch Frontier Siege',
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
      await driver.clickButton(/Crush Frontier Raiders/i, 'aside');
      await driver.waitFor(() => Boolean(document.querySelector('[data-testid="tactical-grid"]')));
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
      await driver.clickButton(/Crush Frontier Raiders/i, 'aside');
      await driver.waitFor(() => Boolean(document.querySelector('[data-testid="tactical-grid"]')));
      await driver.clickTile(2, 2);
      await driver.navigateToWorld3D();
      const png = await driver.captureCanvasPng(WORLD_CANVAS_SELECTOR);
      assert.equal(analyzePng(png).isBlank, false);
      await driver.clickNavTab(/^Battle$/i);
      await driver.waitFor(() => Boolean(document.querySelector('[data-testid="tactical-grid"]')));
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
    name: 'Citadel History Analysis presets + Orbit drag + Skirmish VFX + Culturae & 3D switch',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToCitadel(/^History Analysis$/i);
      await driver.clickButton(/^Aether Spire$/i);
      await driver.dragCanvas(CITADEL_CANVAS_SELECTOR, 80, -20, 6);
      const ctrl = await driver.findAndClickSceneCombatControl('main');
      assert.ok(ctrl, 'Expected Citadel skirmish control');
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
    name: 'Adopt & deploy wild beast in Polity Menagerie -> Enter Amphitheatrum Sands deploys beast on grid',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.clickButton(/Gladiator Games & Beasts/i);
      await driver.clickButton(/Adopt \/ Tame/i);
      await driver.clickButton(/Enter the Amphitheatrum Sands/i);
      await driver.waitFor(() => Boolean(document.querySelector('[data-testid="tactical-grid"]')));
      const petTile = await driver.getTileInfo(1, 1);
      assert.ok(petTile.unitName, 'Adopted beast should deploy at (1,1)');
      await driver.clearErrorsAndAssertClean('T3-14');
    },
  });

  register({
    id: 'T3-15',
    tier: 3,
    feature: 'F6+F16',
    track: 'baseline_interaction',
    name: 'Answer 3 Vetting Inquiries + Win Gladiatorum Duel -> Vetting tab promotes to Polity',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.completeVettingInquiries();
      await driver.clickButton(/Enter Gladiatorum Duel/i);
      await driver.waitFor(() => Boolean(document.querySelector('[data-testid="tactical-grid"]')));
      await driver.clickTile(0, 0);
      await driver.clickAbility(3);
      await driver.clickTile(4, 0);
      await driver.clickCombatUnit(/Sentinel-IV/i);
      await driver.clickTile(2, 2);
      await driver.clickAbility(2);
      await driver.clickTile(4, 2);
      await driver.clickAbility(1);
      await driver.clickTile(4, 2);
      if (!(await driver.hasButton(/Claim Victory & Loot/i))) {
        await driver.cdp.keyTap('Space');
        await driver.waitFor(() => /Turn\s+2/i.test(document.body.innerText || ''));
        await driver.clickCombatUnit(/Sentinel-IV/i);
        await driver.clickAbility(2);
        const tiles = await driver.getGridTiles();
        const proctor = tiles.find((t) => /Examinator/i.test(t.unitName || ''));
        if (proctor) await driver.clickTile(proctor.x, proctor.y);
      }
      await driver.clickButton(/Claim Victory & Loot/i);
      await driver.waitFor(() => !document.querySelector('[data-testid="tactical-grid"]'));
      const navText = await driver.cdp.evaluate(
        () => document.querySelector('nav[aria-label="Campaign Theaters"]')?.textContent || ''
      );
      assert.match(navText, /Polity/i, 'Nav tab should promote from Vetting to Polity');
      await driver.clearErrorsAndAssertClean('T3-15');
    },
  });

  register({
    id: 'T3-16',
    tier: 3,
    feature: 'F1+F2+F3+F4',
    track: 'r1_tactical_anim',
    name: 'Alley Brawl: Companion Overload combo + Hero move & strike + Sequential enemy turn',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.clickButton(/Alley Brawl/i);
      await driver.waitFor(() => Boolean(document.querySelector('[data-testid="tactical-grid"]')));
      await driver.clickCombatUnit(/Sentinel-IV/i);
      const comboSample = await driver.triggerAndSampleDom(
        () => driver.clickTile(3, 2), // Aether Arc on Oiled Brawler -> OVERLOAD DETONATION
        '[data-testid="tactical-grid"]',
        400
      );
      assert.match((await driver.getComboBanner()) || '', /OVERLOAD DETONATION/i);
      assert.ok(comboSample.floatingDamageTexts.length > 0);
      await driver.clickCombatUnit(/Valerius/i);
      await driver.clickTile(2, 2);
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
      await driver.clickButton(/North Atlantic Hegemony/i);
      await driver.clickButton(/Forge Alliance/i);
      await driver.navigateToCitadel(/^Culturae & 3D$/i);
      const txt = await driver.cdp.evaluate(() => document.body.innerText || '');
      assert.match(txt, /Allied \(1\)/i);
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
    name: 'Title -> Demo Walkthrough Step 7 Combat -> Step 8 Codex -> Exit preserves stability',
    async run(driver) {
      await driver.resetAndBoot('');
      await driver.clickButton(/Watch Demo & Test/i);
      await driver.waitFor(() =>
        Boolean(document.querySelector('aside[aria-label="Live Demo Walkthrough and Feature Test Coverage Deck"]'))
      );
      await driver.clickButton(/^Pause$/i, 'aside[aria-label*="Live Demo Walkthrough"]');
      await driver.clickSelector('aside[aria-label*="Live Demo Walkthrough"] button[title^="7."]');
      await driver.waitFor(() => Boolean(document.querySelector('[data-testid="tactical-grid"]')));
      await driver.clickSelector('aside[aria-label*="Live Demo Walkthrough"] button[title^="8."]');
      await driver.clickButton(/^Exit$/i, 'aside[aria-label*="Live Demo Walkthrough"]');
      await driver.clearErrorsAndAssertClean('T3-18');
    },
  });

  register({
    id: 'T3-19',
    tier: 3,
    feature: 'F6+F7+F12',
    track: 'r3_tournament_arena',
    name: 'Ludi & Tournaments: enter -> inspect/bet -> Watch in 3D -> Skip to End',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.cdp.evaluate(() => {
        const tab = [...document.querySelectorAll('button[role="tab"]')].find((b) =>
          /Gladiator Games & Beasts/i.test(b.textContent || '')
        );
        tab?.click();
      });
      // The Polity tab re-renders through the Overview; wait for the arena card.
      await driver.waitFor(
        () => [...document.querySelectorAll('button')].some((b) => /^Select$/i.test((b.textContent || '').trim())),
        6000,
        40,
        'Arena fighter Select button did not appear'
      );
      // Engine-owned eligibility: a good-aligned campaign can select a lethal
      // card; the lack of an eligible heir is explained after selection.
      const lethalUnlocked = await driver.cdp.evaluate(() => {
        const button = [...document.querySelectorAll('button')].find((b) =>
          /Supplicium Cruentum/i.test(b.textContent || '')
        );
        return Boolean(button && !button.disabled);
      });
      assert.equal(lethalUnlocked, true, 'lethal categories must not have a hidden UI ethics gate');
      // Pick the (single) tamed beast in the Venatio bracket. Direct DOM
      // clicks avoid coordinate drift from the fixed companion drawer.
      await driver.cdp.evaluate(() => {
        [...document.querySelectorAll('button')].find((b) => /^Select$/i.test((b.textContent || '').trim()))?.click();
      });
      await driver.cdp.evaluate(() => {
        [...document.querySelectorAll('button')].find((b) => /Enter Tournament/i.test(b.textContent || ''))?.click();
      });
      await driver.clickButton(/Watch in 3D/i);
      const canvasSel = '[data-testid="arena-tournament-canvas"] canvas';
      // The overlay must mount a live, sized WebGL canvas with a clean context.
      const info = await driver.waitForCanvasReady(canvasSel, 240, 200);
      assert.ok(info.hasContext, 'tournament arena canvas must have a WebGL context');
      assert.equal(info.contextLost, false, 'tournament arena context must not be lost');
      assert.equal(info.glError, 0, 'tournament arena canvas reports a GL error');
      // The bout must render and animate. Read the buffer back in-page via
      // toDataURL (preserveDrawingBuffer keeps the last frame), because
      // Page.captureScreenshot cannot capture this fixed-overlay canvas.
      // Software WebGL can take a couple of seconds to build the arena scene;
      // wait for a populated frame instead of sampling the blank warm-up.
      await driver.waitFor(
        () => {
          const canvas = document.querySelector('[data-testid="arena-tournament-canvas"] canvas');
          if (!canvas) return false;
          return canvas.toDataURL('image/png').length > 150000;
        },
        8000,
        250,
        'tournament arena canvas did not populate'
      );
      const frames = [];
      for (let i = 0; i < 4; i++) {
        let dataUrl = await driver.cdp.evaluate(() => {
          const canvas = document.querySelector('[data-testid="arena-tournament-canvas"] canvas');
          return canvas ? canvas.toDataURL('image/png') : null;
        });
        // A toDataURL read can land between the renderer's clear and draw; retry
        // the occasional blank capture instead of treating it as a dead scene.
        for (let attempt = 0; attempt < 10 && dataUrl && dataUrl.length < 50000; attempt++) {
          await sleep(150);
          dataUrl = await driver.cdp.evaluate(() => {
            const canvas = document.querySelector('[data-testid="arena-tournament-canvas"] canvas');
            return canvas ? canvas.toDataURL('image/png') : null;
          });
        }
        assert.ok(dataUrl, 'tournament canvas readback failed');
        frames.push(Buffer.from(dataUrl.split(',')[1], 'base64'));
        await sleep(300);
      }
      const seq = compareFrameSequence(frames, 8);
      assert.equal(seq.anyBlank, false, 'tournament arena canvas rendered nothing');
      assert.ok(
        seq.minNonBackgroundRatio >= 0.05,
        `insufficient scene coverage (${(seq.minNonBackgroundRatio * 100).toFixed(2)}%)`
      );
      assert.ok(
        seq.maxChangedPixels >= 40,
        `expected tournament bout animation (maxChangedPixels=${seq.maxChangedPixels})`
      );
      // The Skip control is present.
      await driver.waitFor(() => Boolean(document.querySelector('button')));
      assert.ok(await driver.hasButton(/Skip to End/i), 'Skip to End control should be present');
      await driver.clickButton(/Skip to End/i);
      await driver.waitFor(
        () => [...document.querySelectorAll('button')].some((b) => /Return to the Arena/i.test(b.textContent || '')),
        6000,
        40,
        'Return to the Arena button did not appear'
      );
      await driver.clearErrorsAndAssertClean('T3-19');
    },
  });
}
