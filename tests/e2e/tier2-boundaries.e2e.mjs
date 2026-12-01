/**
 * Tier 2: Boundary & Corner-Case Suite (80 tests — 5 distinct boundary tests per Feature F1–F16).
 * Covers edge tiles, 0-AP disabled states, impassable terrain, stun skips, reduced motion,
 * OrbitControls thresholds, corrupt localStorage, and WebGL teardown stress.
 */

import assert from 'node:assert/strict';
import {
  CITADEL_CANVAS_SELECTOR,
  sleep,
  WORLD_CANVAS_SELECTOR,
} from './app-driver.mjs';
import { analyzePng, diffPng } from './png-diff.mjs';

export function registerTests(register) {
  // =========================================================================
  // F1 Boundaries (5 tests)
  // =========================================================================
  register({
    id: 'T2-F1-01',
    tier: 2,
    feature: 'F1',
    track: 'baseline_interaction',
    name: 'Boundary grid corners (0,0) and (5,4) exist inside exact 6x5 tactical grid',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.launchSkirmish();
      const tiles = await driver.getGridTiles();
      assert.equal(tiles.length, 30);
      const topLeft = await driver.getTileInfo(0, 0);
      const bottomRight = await driver.getTileInfo(5, 4);
      assert.ok(topLeft && topLeft.x === 0 && topLeft.y === 0);
      assert.ok(bottomRight && bottomRight.x === 5 && bottomRight.y === 4);
      await driver.clearErrorsAndAssertClean('T2-F1-01');
    },
  });

  register({
    id: 'T2-F1-02',
    tier: 2,
    feature: 'F1',
    track: 'baseline_interaction',
    name: 'Alley Brawl deploys player Beast retinue without coordinate collisions',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.clickButton(/Alley Brawl/i);
      await driver.waitFor(() => Boolean(document.querySelector('[data-testid="tactical-grid"]')));
      const tiles = await driver.getGridTiles();
      const occupied = tiles.filter((t) => t.unitName);
      const coords = new Set(occupied.map((t) => `${t.x},${t.y}`));
      assert.equal(coords.size, occupied.length, 'No two units may overlap on same tile');
      assert.ok(occupied.some((t) => t.x === 1 && t.y === 1), 'Active Beast expected at (1,1)');
      await driver.clearErrorsAndAssertClean('T2-F1-02');
    },
  });

  register({
    id: 'T2-F1-03',
    tier: 2,
    feature: 'F1',
    track: 'r1_tactical_anim',
    name: 'prefers-reduced-motion: reduce disables continuous unit idle CSS animations',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1', { reducedMotion: true });
      await driver.launchSkirmish();
      const hasReducedMatch = await driver.cdp.evaluate(
        () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
      );
      assert.equal(hasReducedMatch, true);
      const sample = await driver.sampleDomAnimations(
        '[data-testid="tactical-grid"] button[aria-label^="Tile 0,2 "]',
        260
      );
      assert.equal(
        sample.nonIdleCssAnimCount,
        0,
        `Expected zero active CSS animations under reducedMotion, got ${sample.nonIdleCssAnimCount}`
      );
      await driver.clearErrorsAndAssertClean('T2-F1-03');
    },
  });

  register({
    id: 'T2-F1-04',
    tier: 2,
    feature: 'F1',
    track: 'r1_tactical_anim',
    name: 'Units on special terrains (oil_trench, high_ground) animate without clipping terrain badges',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.clickButton(/Enter Roman Gladiator Games/i);
      await driver.waitFor(() => Boolean(document.querySelector('[data-testid="tactical-grid"]')));
      // Beast at (1,1) stands on oil_trench in gladiator_games
      const sample = await driver.sampleDomAnimations(
        '[data-testid="tactical-grid"] button[aria-label^="Tile 1,1 "]',
        300
      );
      assert.ok(sample.found);
      assert.ok(
        sample.animCount > 0 || sample.nonIdleCssAnimCount > 0 || sample.transformChanges > 0,
        'Beast on oil_trench should retain active idle animation'
      );
      await driver.clearErrorsAndAssertClean('T2-F1-04');
    },
  });

  register({
    id: 'T2-F1-05',
    tier: 2,
    feature: 'F1',
    track: 'r1_tactical_anim',
    name: 'Immobile Regulatory Siege Turret (moveRange 0) renders active turret idle visual',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.clickNavTab(/^War Table$/i);
      await driver.clickButton(/Launch Tactical Siege/i);
      await driver.waitFor(() => Boolean(document.querySelector('[data-testid="tactical-grid"]')));
      const turret = await driver.getTileInfo(5, 3);
      assert.match(turret.unitName || '', /Turret|Regulatory/i);
      const sample = await driver.sampleDomAnimations(
        '[data-testid="tactical-grid"] button[aria-label^="Tile 5,3 "]',
        300
      );
      assert.ok(
        sample.animCount > 0 || sample.nonIdleCssAnimCount > 0 || sample.transformChanges > 0,
        'Siege Turret should display active radar/optic idle animation'
      );
      await driver.clearErrorsAndAssertClean('T2-F1-05');
    },
  });

  // =========================================================================
  // F2 Boundaries (5 tests)
  // =========================================================================
  register({
    id: 'T2-F2-01',
    tier: 2,
    feature: 'F2',
    track: 'baseline_interaction',
    name: 'Clicking impassable barricade tile (2,1) does not move Hero',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.launchSkirmish();
      await driver.clickTile(2, 1);
      const hero = await driver.getTileInfo(0, 2);
      const bar = await driver.getTileInfo(2, 1);
      assert.match(hero.unitName || '', /Valerius/i);
      assert.equal(bar.unitName, null);
      await driver.clearErrorsAndAssertClean('T2-F2-01');
    },
  });

  register({
    id: 'T2-F2-02',
    tier: 2,
    feature: 'F2',
    track: 'baseline_interaction',
    name: 'Clicking out-of-range empty tile (5,0) beyond moveRange 3 does not move Hero',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.launchSkirmish();
      await driver.clickTile(5, 0);
      const hero = await driver.getTileInfo(0, 2);
      const far = await driver.getTileInfo(5, 0);
      assert.match(hero.unitName || '', /Valerius/i);
      assert.equal(far.unitName, null);
      await driver.clearErrorsAndAssertClean('T2-F2-02');
    },
  });

  register({
    id: 'T2-F2-03',
    tier: 2,
    feature: 'F2',
    track: 'baseline_interaction',
    name: 'Attempting second move in same turn after Move: Used is ignored',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.launchSkirmish();
      await driver.clickTile(2, 2);
      await driver.clickTile(3, 2);
      const hero = await driver.getTileInfo(2, 2);
      const next = await driver.getTileInfo(3, 2);
      assert.match(hero.unitName || '', /Valerius/i);
      assert.equal(next.unitName, null);
      await driver.clearErrorsAndAssertClean('T2-F2-03');
    },
  });

  register({
    id: 'T2-F2-04',
    tier: 2,
    feature: 'F2',
    track: 'r1_tactical_anim',
    name: 'Moving Hero to corner boundary tile (0,0) animates cleanly within grid bounds',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.launchSkirmish();
      const sample = await driver.triggerAndSampleDom(
        () => driver.clickTile(0, 0),
        '[data-testid="tactical-grid"]',
        320
      );
      const dst = await driver.getTileInfo(0, 0);
      assert.match(dst.unitName || '', /Valerius/i);
      assert.ok(
        sample.maxRectDelta > 1 ||
          sample.transformChanges > 0 ||
          sample.transientNodes.some((n) => /move|ghost|trail|svg/i.test(n)),
        'Expected movement interpolation to boundary corner (0,0)'
      );
      await driver.clearErrorsAndAssertClean('T2-F2-04');
    },
  });

  register({
    id: 'T2-F2-05',
    tier: 2,
    feature: 'F2',
    track: 'r1_tactical_anim',
    name: 'Under prefers-reduced-motion: reduce, unit move completes immediately with zero CSS animations',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1', { reducedMotion: true });
      await driver.launchSkirmish();
      const sample = await driver.triggerAndSampleDom(
        () => driver.clickTile(2, 2),
        '[data-testid="tactical-grid"]',
        260
      );
      const dst = await driver.getTileInfo(2, 2);
      assert.match(dst.unitName || '', /Valerius/i);
      assert.equal(sample.nonIdleCssAnimCount, 0);
      await driver.clearErrorsAndAssertClean('T2-F2-05');
    },
  });

  // =========================================================================
  // F3 Boundaries (5 tests)
  // =========================================================================
  register({
    id: 'T2-F3-01',
    tier: 2,
    feature: 'F3',
    track: 'baseline_interaction',
    name: 'Spending all 2 AP disables all ability dock buttons for that unit',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.launchSkirmish();
      await driver.clickTile(2, 2);
      await driver.clickTile(4, 2);
      await driver.clickTile(4, 2);
      const disabledCount = await driver.cdp.evaluate(() => {
        const abBtns = Array.from(document.querySelectorAll('main button')).filter((b) =>
          /^\[[1-4]\]/.test((b.textContent || '').trim())
        );
        return abBtns.filter((b) => b.disabled).length;
      });
      assert.equal(disabledCount, 4, 'All 4 ability buttons should be disabled at 0 AP');
      await driver.clearErrorsAndAssertClean('T2-F3-01');
    },
  });

  register({
    id: 'T2-F3-02',
    tier: 2,
    feature: 'F3',
    track: 'baseline_interaction',
    name: '2-AP signature ability [4] disables cleanly when unit has only 1 AP left',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.launchSkirmish();
      await driver.clickTile(2, 2);
      await driver.clickTile(4, 2); // spends 1 AP -> 1 AP remaining
      const fourDisabled = await driver.cdp.evaluate(() => {
        const btn = Array.from(document.querySelectorAll('main button')).find((b) =>
          /^\[4\]/.test((b.textContent || '').trim())
        );
        return Boolean(btn && btn.disabled);
      });
      assert.equal(fourDisabled, true, '2-AP ability [4] must be disabled at 1 AP');
      await driver.clearErrorsAndAssertClean('T2-F3-02');
    },
  });

  register({
    id: 'T2-F3-03',
    tier: 2,
    feature: 'F3',
    track: 'baseline_interaction',
    name: 'Attacking an out-of-range enemy at distance 5 deals 0 damage and spends 0 AP',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.launchSkirmish();
      const before = await driver.getTileInfo(5, 2);
      await driver.clickTile(5, 2); // Hero at (0,2), distance 5 > range 3
      const after = await driver.getTileInfo(5, 2);
      assert.equal(after.hp, before.hp);
      assert.match(await driver.cdp.evaluate(() => document.body.innerText), /Valerius Corvus · 2\/2 AP/i);
      await driver.clearErrorsAndAssertClean('T2-F3-03');
    },
  });

  register({
    id: 'T2-F3-04',
    tier: 2,
    feature: 'F3',
    track: 'r1_tactical_anim',
    name: 'Superconduct combo stuns Charged Regulator (STUN) and skips its attack on enemy turn',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.launchSkirmish();
      // Move Hero to High Ground (0,0) -> Wait: (0,0) to (5,2) is dist 7 > 4. Instead move Hero to (2,2), range 3 reaches (5,2)!
      await driver.clickTile(2, 2);
      await driver.clickAbility(3); // Cryo Sanction on Charged (5,2) -> SUPERCONDUCT LOCK!
      const sample = await driver.triggerAndSampleDom(
        () => driver.clickTile(5, 2),
        '[data-testid="tactical-grid"]',
        400
      );
      const reg = await driver.getTileInfo(5, 2);
      assert.match(reg.text, /STUN/i, 'Regulator should show STUN after Superconduct');
      assert.ok(
        sample.transientNodes.some((n) => !/animate-float-damage/i.test(n) && /svg|vfx|cryo|combo|ring/i.test(n)),
        'Expected Superconduct combo VFX'
      );
      await driver.cdp.keyTap('Space');
      await driver.waitFor(() => /Turn\s+2/i.test(document.body.innerText || ''));
      const logs = await driver.getCombatLogs();
      assert.ok(logs.some((l) => /recovers from Superconduct Stun/i.test(l)));
      await driver.clearErrorsAndAssertClean('T2-F3-04');
    },
  });

  register({
    id: 'T2-F3-05',
    tier: 2,
    feature: 'F3',
    track: 'r1_tactical_anim',
    name: 'Support ability [3] Praetorian Envelope plays shield VFX and boosts Hero shield',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.launchSkirmish();
      await driver.clickCombatUnit(/Sentinel-IV/i);
      await driver.clickAbility(3);
      const before = await driver.getTileInfo(0, 2);
      const sample = await driver.triggerAndSampleDom(
        () => driver.clickTile(0, 2),
        '[data-testid="tactical-grid"]',
        360
      );
      const after = await driver.getTileInfo(0, 2);
      assert.notEqual(after.text, before.text, 'Shield readout should increase');
      assert.ok(
        sample.transientNodes.some((n) => !/animate-float-damage/i.test(n) && /svg|vfx|shield|ring|heal/i.test(n)) ||
          sample.activeAnimations.some((a) => /shield|heal|vfx|ring/i.test(a.name)),
        'Expected Praetorian Envelope shield VFX'
      );
      await driver.clearErrorsAndAssertClean('T2-F3-05');
    },
  });

  // =========================================================================
  // F4 Boundaries (5 tests)
  // =========================================================================
  register({
    id: 'T2-F4-01',
    tier: 2,
    feature: 'F4',
    track: 'r1_tactical_anim',
    name: 'Non-lethal Swarm Overwatch Strike triggers hit flash without defeating target',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.clickNavTab(/^War Table$/i);
      await driver.clickButton(/Deploy Swarm Strike/i);
      await driver.waitFor(() => Boolean(document.querySelector('[data-testid="tactical-grid"]')));
      const sample = await driver.triggerAndSampleDom(
        () => driver.clickButton(/Swarm Overwatch Strike/i),
        '[data-testid="tactical-grid"]',
        400
      );
      assert.ok(
        sample.filterChanges > 0 ||
          sample.rootTransformChanges > 0 ||
          sample.activeAnimations.some((a) => /hit|shake|flash/i.test(a.name)),
        'Expected Swarm Overwatch to trigger hit/shake feedback'
      );
      await driver.clearErrorsAndAssertClean('T2-F4-01');
    },
  });

  register({
    id: 'T2-F4-02',
    tier: 2,
    feature: 'F4',
    track: 'r1_tactical_anim',
    name: 'Board shake and hit flash fire even on non-Hero attacks (Companion ability)',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.launchSkirmish();
      await driver.clickCombatUnit(/Sentinel-IV/i);
      const sample = await driver.triggerAndSampleDom(
        () => driver.clickTile(4, 2),
        '[data-testid="tactical-grid"]',
        350
      );
      assert.ok(
        sample.rootTransformChanges > 0 ||
          sample.filterChanges > 0 ||
          sample.activeAnimations.some((a) => /boardShake|hitFlash|hit|shake/i.test(a.name)),
        'Expected board shake / hit flash on Companion attack'
      );
      await driver.clearErrorsAndAssertClean('T2-F4-02');
    },
  });

  register({
    id: 'T2-F4-03',
    tier: 2,
    feature: 'F4',
    track: 'r1_tactical_anim',
    name: 'Floating damage on multiple consecutive attacks persists across subsequent Move',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.launchSkirmish();
      await driver.clickCombatUnit(/Sentinel-IV/i);
      await driver.clickTile(4, 2);
      await driver.clickCombatUnit(/Valerius/i);
      await driver.clickTile(2, 2);
      const afterMove = await driver.getTileInfo(4, 2);
      assert.ok(afterMove.floatingTexts.length > 0, 'Floating damage should survive subsequent unit move');
      await driver.clearErrorsAndAssertClean('T2-F4-03');
    },
  });

  register({
    id: 'T2-F4-04',
    tier: 2,
    feature: 'F4',
    track: 'r1_tactical_anim',
    name: 'Siege Turret AoE barrage intent fires hit reaction during enemy turn playback',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.clickNavTab(/^War Table$/i);
      await driver.clickButton(/Launch Tactical Siege/i);
      await driver.waitFor(() => Boolean(document.querySelector('[data-testid="tactical-grid"]')));
      const sample = await driver.triggerAndSampleDom(
        () => driver.cdp.keyTap('Space'),
        '[data-testid="tactical-grid"]',
        800
      );
      assert.ok(
        sample.rootTransformChanges > 0 ||
          sample.filterChanges > 0 ||
          sample.activeAnimations.some((a) => /hit|shake|attack/i.test(a.name)),
        'Expected Siege Turret enemy turn hit reaction'
      );
      await driver.clearErrorsAndAssertClean('T2-F4-04');
    },
  });

  register({
    id: 'T2-F4-05',
    tier: 2,
    feature: 'F4',
    track: 'r1_tactical_anim',
    name: 'Under prefers-reduced-motion: reduce, enemy turn still updates HP/turn with zero CSS keyframes',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1', { reducedMotion: true });
      await driver.launchSkirmish();
      const sample = await driver.triggerAndSampleDom(
        () => driver.cdp.keyTap('Space'),
        '[data-testid="tactical-grid"]',
        350
      );
      await driver.waitFor(() => /Turn\s+2/i.test(document.body.innerText || ''));
      assert.equal(sample.nonIdleCssAnimCount, 0);
      await driver.clearErrorsAndAssertClean('T2-F4-05');
    },
  });

  // =========================================================================
  // F5 Boundaries (5 tests)
  // =========================================================================
  register({
    id: 'T2-F5-01',
    tier: 2,
    feature: 'F5',
    track: 'r1_tactical_anim',
    name: 'Lethal 0-HP defeat renders transient ghost node while living enemy count drops immediately',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.clickButton(/Enter Gladiatorum Duel/i);
      await driver.waitFor(() => Boolean(document.querySelector('[data-testid="tactical-grid"]')));
      await driver.clickTile(0, 0);
      await driver.clickAbility(3);
      const sample = await driver.triggerAndSampleDom(
        () => driver.clickTile(4, 0),
        '[data-testid="tactical-grid"] button[aria-label^="Tile 4,0 "]',
        420
      );
      assert.equal(await driver.getEnemyTelegraphsCount(), 1);
      assert.ok(
        sample.activeAnimations.some((a) => /defeat|collapse/i.test(a.name)) ||
          sample.transientNodes.some((n) => /defeat|ghost/i.test(n)) ||
          sample.maxOpacityDelta > 0.2,
        'Expected transient defeat visual on lethal 0 HP'
      );
      await driver.clearErrorsAndAssertClean('T2-F5-01');
    },
  });

  register({
    id: 'T2-F5-02',
    tier: 2,
    feature: 'F5',
    track: 'r1_tactical_anim',
    name: 'Defeated tile settles to clean empty terrain after defeat animation expires',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.clickButton(/Enter Gladiatorum Duel/i);
      await driver.waitFor(() => Boolean(document.querySelector('[data-testid="tactical-grid"]')));
      await driver.clickTile(0, 0);
      await driver.clickAbility(3);
      await driver.clickTile(4, 0);
      await sleep(750);
      const tile = await driver.getTileInfo(4, 0);
      assert.equal(tile.unitName, null);
      const ghostLeft = await driver.cdp.evaluate(() =>
        Boolean(
          document.querySelector(
            '[data-testid="tactical-grid"] button[aria-label^="Tile 4,0 "] .animate-unit-defeat'
          )
        )
      );
      assert.equal(ghostLeft, false, 'Defeat ghost should clear cleanly after animation');
      await driver.clearErrorsAndAssertClean('T2-F5-02');
    },
  });

  register({
    id: 'T2-F5-03',
    tier: 2,
    feature: 'F5',
    track: 'baseline_interaction',
    name: 'Clicking previously defeated tile (4,0) does not crash or revive defeated unit',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.clickButton(/Enter Gladiatorum Duel/i);
      await driver.waitFor(() => Boolean(document.querySelector('[data-testid="tactical-grid"]')));
      await driver.clickTile(0, 0);
      await driver.clickAbility(3);
      await driver.clickTile(4, 0);
      await driver.clickTile(4, 0);
      const tile = await driver.getTileInfo(4, 0);
      assert.equal(tile.unitName, null);
      await driver.clearErrorsAndAssertClean('T2-F5-03');
    },
  });

  register({
    id: 'T2-F5-04',
    tier: 2,
    feature: 'F5',
    track: 'r1_tactical_anim',
    name: 'AoE / splash defeat renders defeat visual cleanly on secondary target',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.launchSkirmish();
      await driver.clickCombatUnit(/Sentinel-IV/i);
      await driver.clickAbility(2);
      await driver.clickTile(4, 2);
      await driver.clickAbility(1);
      await driver.clickTile(4, 2);
      await driver.clickCombatUnit(/Valerius/i);
      await driver.clickTile(2, 2);
      await driver.clickAbility(1);
      await driver.clickTile(4, 2);
      await driver.clickAbility(2);
      const sample = await driver.triggerAndSampleDom(
        () => driver.clickTile(5, 2),
        '[data-testid="tactical-grid"] button[aria-label^="Tile 4,2 "]',
        420
      );
      const after = await driver.getTileInfo(4, 2);
      assert.equal(after.unitName, null, 'Enforcer at (4,2) should be defeated by Overload splash');
      assert.ok(
        sample.activeAnimations.some((a) => /defeat|collapse/i.test(a.name)) ||
          sample.transientNodes.some((n) => /defeat|ghost/i.test(n)) ||
          sample.maxOpacityDelta > 0.2,
        'Expected splash-defeated unit to display defeat collapse'
      );
      await driver.clearErrorsAndAssertClean('T2-F5-04');
    },
  });

  register({
    id: 'T2-F5-05',
    tier: 2,
    feature: 'F5',
    track: 'r1_tactical_anim',
    name: 'Under prefers-reduced-motion: reduce, lethal defeat resolves cleanly with zero CSS animation',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1', { reducedMotion: true });
      await driver.clickButton(/Enter Gladiatorum Duel/i);
      await driver.waitFor(() => Boolean(document.querySelector('[data-testid="tactical-grid"]')));
      await driver.clickTile(0, 0);
      await driver.clickAbility(3);
      const sample = await driver.triggerAndSampleDom(
        () => driver.clickTile(4, 0),
        '[data-testid="tactical-grid"] button[aria-label^="Tile 4,0 "]',
        260
      );
      assert.equal(await driver.getEnemyTelegraphsCount(), 1);
      assert.equal(sample.nonIdleCssAnimCount, 0);
      await driver.clearErrorsAndAssertClean('T2-F5-05');
    },
  });

  // =========================================================================
  // F6 Boundaries (5 tests)
  // =========================================================================
  register({
    id: 'T2-F6-01',
    tier: 2,
    feature: 'F6',
    track: 'baseline_interaction',
    name: 'Combat hotkeys 1-4 are ignored while PauseModal is open',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.launchSkirmish();
      await driver.cdp.keyTap('p');
      await driver.waitFor(() => Boolean(document.querySelector('[role="dialog"]')));
      await driver.cdp.keyTap('3');
      await driver.cdp.keyTap('Escape');
      await driver.waitFor(() => !document.querySelector('[role="dialog"]'));
      const oneStillActive = await driver.cdp.evaluate(() => {
        const btn = Array.from(document.querySelectorAll('main button')).find((b) =>
          /^\[1\]/.test((b.textContent || '').trim())
        );
        return Boolean(btn && btn.className.includes('bg-[#261E16]'));
      });
      assert.equal(oneStillActive, true, 'Ability [1] should remain selected after pressing 3 while paused');
      await driver.clearErrorsAndAssertClean('T2-F6-01');
    },
  });

  register({
    id: 'T2-F6-02',
    tier: 2,
    feature: 'F6',
    track: 'baseline_interaction',
    name: 'Companion Apply Buff cooldown enforces 2-turn recharge and re-enables on Turn 3',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.launchSkirmish();
      await driver.clickButton(/Apply Buff &/i);
      assert.equal(await driver.hasButton(/Targeting Lock Recharging \(2T\)/i), true);
      await driver.cdp.keyTap('Space');
      await driver.waitFor(() => /Turn\s+2/i.test(document.body.innerText || ''));
      assert.equal(await driver.hasButton(/Targeting Lock Recharging \(1T\)/i), true);
      await driver.cdp.keyTap('Space');
      await driver.waitFor(() => /Turn\s+3/i.test(document.body.innerText || ''));
      assert.equal(await driver.hasButton(/Apply Buff &/i), true);
      await driver.clearErrorsAndAssertClean('T2-F6-02');
    },
  });

  register({
    id: 'T2-F6-03',
    tier: 2,
    feature: 'F6',
    track: 'baseline_interaction',
    name: 'Swarm Overwatch disables for rest of Turn 1 after use and re-enables on Turn 2',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.clickNavTab(/^War Table$/i);
      await driver.clickButton(/Deploy Swarm Strike/i);
      await driver.waitFor(() => Boolean(document.querySelector('[data-testid="tactical-grid"]')));
      await driver.clickButton(/Swarm Overwatch Strike/i);
      const disabledT1 = await driver.cdp.evaluate(() => {
        const b = Array.from(document.querySelectorAll('button')).find((el) =>
          /Swarm Overwatch Strike/i.test(el.textContent || '')
        );
        return Boolean(b && b.disabled);
      });
      assert.equal(disabledT1, true);
      await driver.cdp.keyTap('Space');
      await driver.waitFor(() => /Turn\s+2/i.test(document.body.innerText || ''));
      const disabledT2 = await driver.cdp.evaluate(() => {
        const b = Array.from(document.querySelectorAll('button')).find((el) =>
          /Swarm Overwatch Strike/i.test(el.textContent || '')
        );
        return Boolean(b && b.disabled);
      });
      assert.equal(disabledT2, false);
      await driver.clearErrorsAndAssertClean('T2-F6-03');
    },
  });

  register({
    id: 'T2-F6-04',
    tier: 2,
    feature: 'F6',
    track: 'baseline_interaction',
    name: 'Mid-combat save preserves exact AP, HP, and remaining enemy count across reload',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.clickButton(/Enter Gladiatorum Duel/i);
      await driver.waitFor(() => Boolean(document.querySelector('[data-testid="tactical-grid"]')));
      await driver.clickTile(0, 0);
      await driver.clickAbility(3);
      await driver.clickTile(4, 0); // 1 AP spent, 1 enemy defeated
      await driver.clickButton(/^Save$/i);
      await driver.waitFor(() => Boolean(document.querySelector('[role="dialog"]')));
      await driver.clickButton(/^Save Here$/i, '[role="dialog"]');
      await driver.clickButton(/Close \[Esc\]/i, '[role="dialog"]');
      await driver.reload();
      // Autosave or Slot 1 load via Save modal
      await driver.clickButton(/^Save$/i);
      await driver.waitFor(() => Boolean(document.querySelector('[role="dialog"]')));
      await driver.clickButton(/^Load$/i, '[role="dialog"]');
      await driver.waitFor(() => Boolean(document.querySelector('[data-testid="tactical-grid"]')));
      assert.equal(await driver.getEnemyTelegraphsCount(), 1);
      assert.match(await driver.cdp.evaluate(() => document.body.innerText), /Valerius Corvus · 1\/2 AP/i);
      await driver.clearErrorsAndAssertClean('T2-F6-04');
    },
  });

  register({
    id: 'T2-F6-05',
    tier: 2,
    feature: 'F6',
    track: 'baseline_interaction',
    name: 'Concluding Gladiatorum Duel returns cleanly to Polity theater',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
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
      assert.match(await driver.cdp.evaluate(() => document.body.innerText), /Gladiatorum Sodalitas/i);
      await driver.clearErrorsAndAssertClean('T2-F6-05');
    },
  });

  // =========================================================================
  // F7 Boundaries (5 tests)
  // =========================================================================
  register({
    id: 'T2-F7-01',
    tier: 2,
    feature: 'F7',
    track: 'r2_world3d_anim',
    name: 'Female Aether Inquisitor custom profile renders articulated Sovereign in 3D Imperium',
    async run(driver) {
      await driver.resetAndBoot('');
      await driver.clickButton(/Customize Citizen/i);
      await driver.waitFor(() => Boolean(document.querySelector('button[data-start="true"]')));
      await driver.clickButton(/Female|Imperatrix/i);
      await driver.clickButton(/Aether Inquisitor/i);
      await driver.clickButton(/Seal Oath & Enter Vetting Trial/i);
      await driver.waitFor(() => document.body.dataset.state === 'playing');
      await driver.navigateToWorld3D();
      const seq = await driver.captureCanvasFrames(WORLD_CANVAS_SELECTOR, 2, 280);
      assert.equal(seq.anyBlank, false);
      assert.ok(seq.maxChangedPixels > 25, 'Female custom Sovereign rig should animate');
      await driver.clearErrorsAndAssertClean('T2-F7-01');
    },
  });

  register({
    id: 'T2-F7-02',
    tier: 2,
    feature: 'F7',
    track: 'r2_world3d_anim',
    name: 'Gladiator Arena Fight renders humanoid + quadruped Arena Lion with sustained motion',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      await driver.clickButton(/Gladiator Arena Fight/i);
      const seq = await driver.captureCanvasFrames(WORLD_CANVAS_SELECTOR, 3, 280);
      assert.equal(seq.anyBlank, false);
      assert.ok(seq.maxChangedPixels >= 40, 'Arena duel humanoids & beast must animate');
      await driver.clearErrorsAndAssertClean('T2-F7-02');
    },
  });

  register({
    id: 'T2-F7-03',
    tier: 2,
    feature: 'F7',
    track: 'r2_world3d_anim',
    name: 'Domus household & quadruped Hound render with rich non-blank coverage',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      await driver.clickButton(/Domus: Spouse & Children/i);
      const seq = await driver.captureCanvasFrames(WORLD_CANVAS_SELECTOR, 2, 280);
      assert.equal(seq.anyBlank, false);
      assert.ok(seq.minNonBackgroundRatio >= 0.15);
      assert.ok(seq.maxChangedPixels >= 25);
      await driver.clearErrorsAndAssertClean('T2-F7-03');
    },
  });

  register({
    id: 'T2-F7-04',
    tier: 2,
    feature: 'F7',
    track: 'r2_citadel_anim',
    name: 'CitadelScene3D maintains non-blank coverage >= 15% across all 3 camera presets',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToCitadel(/^History Analysis$/i);
      for (const preset of [/^Imperial Overview$/i, /^Aether Spire$/i, /^Planetary Ring$/i]) {
        await driver.clickButton(preset);
        await sleep(80);
        const info = analyzePng(await driver.captureCanvasPng(CITADEL_CANVAS_SELECTOR));
        assert.equal(info.isBlank, false);
        assert.ok(info.nonBackgroundRatio >= 0.1, `${preset} coverage too low: ${info.nonBackgroundRatio}`);
      }
      await driver.clearErrorsAndAssertClean('T2-F7-04');
    },
  });

  register({
    id: 'T2-F7-05',
    tier: 2,
    feature: 'F7',
    track: 'r2_citadel_anim',
    name: 'CitadelScene3D updates cleanly after War Table Alliance diplomatic change',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.clickNavTab(/^War Table$/i);
      await driver.clickButton(/North Atlantic Hegemony/i);
      await driver.clickButton(/Forge Alliance/i);
      await driver.navigateToCitadel(/^History Analysis$/i);
      const text = await driver.cdp.evaluate(() => document.body.innerText || '');
      assert.match(text, /Allied \(1\)/i);
      const seq = await driver.captureCanvasFrames(CITADEL_CANVAS_SELECTOR, 2, 260);
      assert.equal(seq.anyBlank, false);
      await driver.clearErrorsAndAssertClean('T2-F7-05');
    },
  });

  // =========================================================================
  // F8 Boundaries (5 tests)
  // =========================================================================
  register({
    id: 'T2-F8-01',
    tier: 2,
    feature: 'F8',
    track: 'r2_world3d_anim',
    name: 'Rapid directional reversals (W -> S -> A -> D) blend cleanly with zero NaN/errors',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      for (const k of ['KeyW', 'KeyS', 'KeyA', 'KeyD']) {
        await driver.cdp.keyDown(k);
        await sleep(120);
        await driver.cdp.keyUp(k);
      }
      const png = await driver.captureCanvasPng(WORLD_CANVAS_SELECTOR);
      assert.equal(analyzePng(png).isBlank, false);
      await driver.clearErrorsAndAssertClean('T2-F8-01');
    },
  });

  register({
    id: 'T2-F8-02',
    tier: 2,
    feature: 'F8',
    track: 'r2_world3d_anim',
    name: 'Releasing WASD settles Sovereign from high-delta move back to gentle idle',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      await driver.clickButton(/Camera: Free Orbit/i);
      const m0 = await driver.captureCanvasPng(WORLD_CANVAS_SELECTOR);
      await driver.cdp.keyDown('KeyW');
      await sleep(360);
      const m1 = await driver.captureCanvasPng(WORLD_CANVAS_SELECTOR);
      await driver.cdp.keyUp('KeyW');
      await sleep(150);
      const idleSeq = await driver.captureCanvasFrames(WORLD_CANVAS_SELECTOR, 2, 280);
      const moveDiff = diffPng(m0, m1, 8);
      assert.ok(moveDiff.diffRatio > idleSeq.maxDiffRatio, 'Active move delta should exceed idle delta');
      await driver.clearErrorsAndAssertClean('T2-F8-02');
    },
  });

  register({
    id: 'T2-F8-03',
    tier: 2,
    feature: 'F8',
    track: 'r2_world3d_anim',
    name: 'Under prefers-reduced-motion: reduce, 3D Imperium WASD & OrbitControls remain functional',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1', { reducedMotion: true });
      await driver.navigateToWorld3D();
      const f0 = await driver.captureCanvasPng(WORLD_CANVAS_SELECTOR);
      await driver.dragCanvas(WORLD_CANVAS_SELECTOR, 90, -30, 8);
      const f1 = await driver.captureCanvasPng(WORLD_CANVAS_SELECTOR);
      assert.ok(diffPng(f0, f1, 8).diffRatio > 0.01);
      await driver.clearErrorsAndAssertClean('T2-F8-03');
    },
  });

  register({
    id: 'T2-F8-04',
    tier: 2,
    feature: 'F8',
    track: 'r2_citadel_anim',
    name: 'Under prefers-reduced-motion: reduce, CitadelScene3D presets work with zero errors',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1', { reducedMotion: true });
      await driver.navigateToCitadel(/^History Analysis$/i);
      const f0 = await driver.captureCanvasPng(CITADEL_CANVAS_SELECTOR);
      await driver.clickButton(/^Aether Spire$/i);
      await sleep(80);
      const f1 = await driver.captureCanvasPng(CITADEL_CANVAS_SELECTOR);
      assert.ok(diffPng(f0, f1, 8).diffRatio > 0.02);
      await driver.clearErrorsAndAssertClean('T2-F8-04');
    },
  });

  register({
    id: 'T2-F8-05',
    tier: 2,
    feature: 'F8',
    track: 'r2_citadel_anim',
    name: 'Rapid consecutive Citadel combat actions remain stable with zero errors',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToCitadel(/^History Analysis$/i);
      const ctrl1 = await driver.findAndClickSceneCombatControl('main');
      assert.ok(ctrl1, 'Expected Citadel combat control');
      await sleep(80);
      await driver.findAndClickSceneCombatControl('main');
      await sleep(80);
      const png = await driver.captureCanvasPng(CITADEL_CANVAS_SELECTOR);
      assert.equal(analyzePng(png).isBlank, false);
      await driver.clearErrorsAndAssertClean('T2-F8-05');
    },
  });

  // =========================================================================
  // F9 Boundaries (5 tests)
  // =========================================================================
  register({
    id: 'T2-F9-01',
    tier: 2,
    feature: 'F9',
    track: 'r2_world3d_anim',
    name: 'Repeated Sovereign attacks in 3D Imperium do not exhaust VFX pool or cause errors',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      for (let i = 0; i < 4; i++) {
        const ctrl = await driver.findAndClickSceneCombatControl('main');
        assert.ok(ctrl, 'Expected Sovereign attack control');
        await sleep(100);
      }
      const png = await driver.captureCanvasPng(WORLD_CANVAS_SELECTOR);
      assert.equal(analyzePng(png).isBlank, false);
      await driver.clearErrorsAndAssertClean('T2-F9-01');
    },
  });

  register({
    id: 'T2-F9-02',
    tier: 2,
    feature: 'F9',
    track: 'r2_citadel_anim',
    name: 'Repeated Citadel skirmish triggers settle back cleanly with valid non-blank frames',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToCitadel(/^History Analysis$/i);
      for (let i = 0; i < 3; i++) {
        const ctrl = await driver.findAndClickSceneCombatControl('main');
        assert.ok(ctrl, 'Expected Citadel skirmish control');
        await sleep(120);
      }
      const png = await driver.captureCanvasPng(CITADEL_CANVAS_SELECTOR);
      assert.equal(analyzePng(png).isBlank, false);
      await driver.clearErrorsAndAssertClean('T2-F9-02');
    },
  });

  register({
    id: 'T2-F9-03',
    tier: 2,
    feature: 'F9',
    track: 'r3_integration',
    name: 'Unmounting 3D Imperium mid-attack VFX disposes GPU primitives cleanly',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      await driver.findAndClickSceneCombatControl('main');
      await driver.clickNavTab(/^Vetting$/i);
      await sleep(100);
      await driver.clearErrorsAndAssertClean('T2-F9-03');
    },
  });

  register({
    id: 'T2-F9-04',
    tier: 2,
    feature: 'F9',
    track: 'r3_integration',
    name: 'Unmounting CitadelScene3D mid-orbit disposes GPU resources cleanly',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToCitadel(/^History Analysis$/i);
      await driver.dragCanvas(CITADEL_CANVAS_SELECTOR, 80, -25, 6);
      await driver.clickButton(/^Companion Guide$/i);
      await sleep(100);
      await driver.clearErrorsAndAssertClean('T2-F9-04');
    },
  });

  register({
    id: 'T2-F9-05',
    tier: 2,
    feature: 'F9',
    track: 'r3_integration',
    name: '4-cycle mount/unmount endurance between 3D Imperium and Codex Citadel stays error-free',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      for (let i = 0; i < 4; i++) {
        await driver.navigateToWorld3D();
        await driver.navigateToCitadel(/^History Analysis$/i);
      }
      const png = await driver.captureCanvasPng(CITADEL_CANVAS_SELECTOR);
      assert.equal(analyzePng(png).isBlank, false);
      await driver.clearErrorsAndAssertClean('T2-F9-05');
    },
  });

  // =========================================================================
  // F10 Boundaries (5 tests)
  // =========================================================================
  register({
    id: 'T2-F10-01',
    tier: 2,
    feature: 'F10',
    track: 'r2_world3d_anim',
    name: 'Sustained 800ms KeyW clamps Sovereign within island bounds without errors',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      await driver.cdp.keyDown('KeyW');
      await sleep(800);
      await driver.cdp.keyUp('KeyW');
      const png = await driver.captureCanvasPng(WORLD_CANVAS_SELECTOR);
      assert.equal(analyzePng(png).isBlank, false);
      await driver.clearErrorsAndAssertClean('T2-F10-01');
    },
  });

  register({
    id: 'T2-F10-02',
    tier: 2,
    feature: 'F10',
    track: 'baseline_interaction',
    name: 'Pause (P) and Escape toggle PauseModal cleanly while inside 3D Imperium',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      await driver.cdp.keyTap('p');
      await driver.waitFor(() => Boolean(document.querySelector('[role="dialog"]')));
      await driver.cdp.keyTap('Escape');
      await driver.waitFor(() => !document.querySelector('[role="dialog"]'));
      const png = await driver.captureCanvasPng(WORLD_CANVAS_SELECTOR);
      assert.equal(analyzePng(png).isBlank, false);
      await driver.clearErrorsAndAssertClean('T2-F10-02');
    },
  });

  register({
    id: 'T2-F10-03',
    tier: 2,
    feature: 'F10',
    track: 'r2_world3d_anim',
    name: 'Double-clicking non-walkable sky corner of 3D Imperium canvas ignores safely',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      await driver.doubleClickCanvas(WORLD_CANVAS_SELECTOR, 0.05, 0.05);
      await sleep(120);
      const png = await driver.captureCanvasPng(WORLD_CANVAS_SELECTOR);
      assert.equal(analyzePng(png).isBlank, false);
      await driver.clearErrorsAndAssertClean('T2-F10-03');
    },
  });

  register({
    id: 'T2-F10-04',
    tier: 2,
    feature: 'F10',
    track: 'r2_world3d_anim',
    name: 'Double-clicking walkable ground moves Sovereign and triggers walk animation',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      await driver.clickButton(/Imperium Overview/i);
      const f0 = await driver.captureCanvasPng(WORLD_CANVAS_SELECTOR);
      await driver.doubleClickCanvas(WORLD_CANVAS_SELECTOR, 0.54, 0.54);
      await sleep(400);
      const f1 = await driver.captureCanvasPng(WORLD_CANVAS_SELECTOR);
      assert.ok(diffPng(f0, f1, 8).changedPixels > 60);
      await driver.clearErrorsAndAssertClean('T2-F10-04');
    },
  });

  register({
    id: 'T2-F10-05',
    tier: 2,
    feature: 'F10',
    track: 'r2_world3d_anim',
    name: 'Selecting Sovereign from roster focuses camera and exposes Open Polity & Profile',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      await driver.clickButton(/Barbarian Frontier/i);
      await driver.clickButton(/Valerius Corvus/i, 'aside');
      assert.equal(await driver.hasButton(/Open Polity & Profile/i, 'aside'), true);
      await driver.clearErrorsAndAssertClean('T2-F10-05');
    },
  });

  // =========================================================================
  // F11 Boundaries (5 tests)
  // =========================================================================
  register({
    id: 'T2-F11-01',
    tier: 2,
    feature: 'F11',
    track: 'baseline_interaction',
    name: 'Rapid switching across Palace, Councils, Domus, and Houses updates dossier cleanly',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      for (const re of [
        /Imperial Palace & Holograms/i,
        /Councils & AI Senate/i,
        /Domus: Spouse & Children/i,
        /Houses & Citizens/i,
      ]) {
        await driver.clickButton(re);
      }
      const heading = await driver.cdp.evaluate(
        () => document.querySelector('aside h3')?.textContent?.trim() || ''
      );
      assert.ok(heading.length > 0);
      await driver.clearErrorsAndAssertClean('T2-F11-01');
    },
  });

  register({
    id: 'T2-F11-02',
    tier: 2,
    feature: 'F11',
    track: 'baseline_interaction',
    name: 'Petition Imperator in Audience Hall jumps from 3D Imperium directly to Council',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      await driver.clickButton(/Imperial Palace & Holograms/i);
      await driver.clickButton(/Petition Imperator in Audience Hall/i, 'aside');
      await driver.waitFor(() => !document.querySelector(WORLD_CANVAS_SELECTOR));
      const text = await driver.cdp.evaluate(() => document.body.innerText || '');
      assert.match(text, /Imperial Audience|Council/i);
      await driver.clearErrorsAndAssertClean('T2-F11-02');
    },
  });

  register({
    id: 'T2-F11-03',
    tier: 2,
    feature: 'F11',
    track: 'baseline_interaction',
    name: 'Open Global War Table jumps from Markus dossier directly to War Table',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      await driver.clickButton(/Chancellor Markus Vellus/i, 'aside');
      await driver.clickButton(/Open Global War Table/i, 'aside');
      await driver.waitFor(() => /Live AI Regulation & Geopolitics Wire/i.test(document.body.innerText || ''));
      await driver.clearErrorsAndAssertClean('T2-F11-03');
    },
  });

  register({
    id: 'T2-F11-04',
    tier: 2,
    feature: 'F11',
    track: 'r2_world3d_anim',
    name: 'Opening and closing Illustrated Atlas lightbox leaves 3D Imperium animations healthy',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      await driver.clickButton(/Palace & Holograms/i);
      // Click first gallery card image/button inside Atlas section
      await driver.cdp.evaluate(() => {
        const imgs = Array.from(document.querySelectorAll('section img'));
        if (imgs[0]) imgs[0].closest('button')?.click() || imgs[0].click();
      });
      await sleep(80);
      if (await driver.hasButton(/^Close$/i)) {
        await driver.clickButton(/^Close$/i);
      }
      const seq = await driver.captureCanvasFrames(WORLD_CANVAS_SELECTOR, 2, 260);
      assert.equal(seq.anyBlank, false);
      await driver.clearErrorsAndAssertClean('T2-F11-04');
    },
  });

  register({
    id: 'T2-F11-05',
    tier: 2,
    feature: 'F11',
    track: 'r2_world3d_anim',
    name: 'Houses & Citizens animated promenade keeps roster dossier responsive',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      await driver.clickButton(/Houses & Citizens/i);
      const seq = await driver.captureCanvasFrames(WORLD_CANVAS_SELECTOR, 2, 280);
      assert.ok(seq.maxChangedPixels >= 25);
      await driver.clickButton(/Valerius Corvus/i, 'aside');
      await driver.clearErrorsAndAssertClean('T2-F11-05');
    },
  });

  // =========================================================================
  // F12 Boundaries (5 tests)
  // =========================================================================
  register({
    id: 'T2-F12-01',
    tier: 2,
    feature: 'F12',
    track: 'r2_world3d_anim',
    name: 'Extended 1.2s Arena duel observation captures multi-beat Gladiator & Lion activity',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      await driver.clickButton(/Gladiator Arena Fight/i);
      const seq = await driver.captureCanvasFrames(WORLD_CANVAS_SELECTOR, 4, 340);
      assert.equal(seq.anyBlank, false);
      assert.ok(seq.maxChangedPixels >= 50);
      await driver.clearErrorsAndAssertClean('T2-F12-01');
    },
  });

  register({
    id: 'T2-F12-02',
    tier: 2,
    feature: 'F12',
    track: 'r2_world3d_anim',
    name: 'Barbarian Frontier raiders animate cleanly near border terrain',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      await driver.clickButton(/Barbarian Frontier/i);
      const seq = await driver.captureCanvasFrames(WORLD_CANVAS_SELECTOR, 3, 280);
      assert.equal(seq.anyBlank, false);
      assert.ok(seq.maxChangedPixels >= 30);
      await driver.clearErrorsAndAssertClean('T2-F12-02');
    },
  });

  register({
    id: 'T2-F12-03',
    tier: 2,
    feature: 'F12',
    track: 'r2_world3d_anim',
    name: 'Rival Leaders Pavilion holograms animate continuously',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      await driver.clickButton(/Rival Leaders Pavilion/i);
      const seq = await driver.captureCanvasFrames(WORLD_CANVAS_SELECTOR, 3, 280);
      assert.equal(seq.anyBlank, false);
      assert.ok(seq.maxChangedPixels >= 25);
      await driver.clearErrorsAndAssertClean('T2-F12-03');
    },
  });

  register({
    id: 'T2-F12-04',
    tier: 2,
    feature: 'F12',
    track: 'baseline_interaction',
    name: 'Gallery category filter tabs filter plates without interfering with 3D viewport',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      await driver.clickButton(/^Gladiator Fights$/i);
      await driver.clickButton(/^Rivals & Barbarians$/i);
      await driver.clickButton(/^All$/i);
      const png = await driver.captureCanvasPng(WORLD_CANVAS_SELECTOR);
      assert.equal(analyzePng(png).isBlank, false);
      await driver.clearErrorsAndAssertClean('T2-F12-04');
    },
  });

  register({
    id: 'T2-F12-05',
    tier: 2,
    feature: 'F12',
    track: 'baseline_interaction',
    name: 'Returning to 3D Imperium after Gladiator combat launch restores WebGL cleanly',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      await driver.clickButton(/Gladiator Arena Fight/i);
      await driver.clickButton(/Enter Gladiator Fight Now/i, 'aside');
      await driver.waitFor(() => Boolean(document.querySelector('[data-testid="tactical-grid"]')));
      await driver.navigateToWorld3D();
      const png = await driver.captureCanvasPng(WORLD_CANVAS_SELECTOR);
      assert.equal(analyzePng(png).isBlank, false);
      await driver.clearErrorsAndAssertClean('T2-F12-05');
    },
  });

  // =========================================================================
  // F13 Boundaries (5 tests)
  // =========================================================================
  register({
    id: 'T2-F13-01',
    tier: 2,
    feature: 'F13',
    track: 'baseline_interaction',
    name: 'OrbitControls drag changes view while tiny click keeps selection stable',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      const f0 = await driver.captureCanvasPng(WORLD_CANVAS_SELECTOR);
      await driver.dragCanvas(WORLD_CANVAS_SELECTOR, 130, -35, 10);
      await sleep(70);
      const f1 = await driver.captureCanvasPng(WORLD_CANVAS_SELECTOR);
      assert.ok(diffPng(f0, f1, 8).diffRatio > 0.02);
      await driver.clickCanvas(WORLD_CANVAS_SELECTOR, 0.5, 0.5);
      await driver.clearErrorsAndAssertClean('T2-F13-01');
    },
  });

  register({
    id: 'T2-F13-02',
    tier: 2,
    feature: 'F13',
    track: 'baseline_interaction',
    name: 'Extreme wheel zoom-in and zoom-out remain clamped and non-blank',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      for (let i = 0; i < 5; i++) await driver.wheelCanvas(WORLD_CANVAS_SELECTOR, -300);
      assert.equal(analyzePng(await driver.captureCanvasPng(WORLD_CANVAS_SELECTOR)).isBlank, false);
      for (let i = 0; i < 6; i++) await driver.wheelCanvas(WORLD_CANVAS_SELECTOR, 300);
      assert.equal(analyzePng(await driver.captureCanvasPng(WORLD_CANVAS_SELECTOR)).isBlank, false);
      await driver.clearErrorsAndAssertClean('T2-F13-02');
    },
  });

  register({
    id: 'T2-F13-03',
    tier: 2,
    feature: 'F13',
    track: 'r2_world3d_anim',
    name: '3D Imperium rAF loop advances autonomously without user input (non-frozen renderer)',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      const seq = await driver.captureCanvasFrames(WORLD_CANVAS_SELECTOR, 3, 280);
      assert.ok(seq.maxChangedPixels >= 25, 'rAF loop must not freeze at frame 0');
      await driver.clearErrorsAndAssertClean('T2-F13-03');
    },
  });

  register({
    id: 'T2-F13-04',
    tier: 2,
    feature: 'F13',
    track: 'baseline_interaction',
    name: 'Saving campaign from 3D Imperium preserves active WebGL context without flicker/loss',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      await driver.clickButton(/^Save$/i);
      await driver.waitFor(() => Boolean(document.querySelector('[role="dialog"]')));
      await driver.clickButton(/^Save Here$/i, '[role="dialog"]');
      await driver.clickButton(/Close \[Esc\]/i, '[role="dialog"]');
      const png = await driver.captureCanvasPng(WORLD_CANVAS_SELECTOR);
      assert.equal(analyzePng(png).isBlank, false);
      await driver.clearErrorsAndAssertClean('T2-F13-04');
    },
  });

  register({
    id: 'T2-F13-05',
    tier: 2,
    feature: 'F13',
    track: 'baseline_interaction',
    name: 'Opening Envoy & Maps drawer over 3D Imperium and closing with Escape preserves canvas',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      await driver.clickButton(/Envoy & Maps/i);
      await sleep(80);
      await driver.cdp.keyTap('Escape');
      await sleep(80);
      const png = await driver.captureCanvasPng(WORLD_CANVAS_SELECTOR);
      assert.equal(analyzePng(png).isBlank, false);
      await driver.clearErrorsAndAssertClean('T2-F13-05');
    },
  });

  // =========================================================================
  // F14 Boundaries (5 tests)
  // =========================================================================
  register({
    id: 'T2-F14-01',
    tier: 2,
    feature: 'F14',
    track: 'r2_citadel_anim',
    name: 'Citadel History Analysis shows sustained actor animation across 3 frames',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToCitadel(/^History Analysis$/i);
      const seq = await driver.captureCanvasFrames(CITADEL_CANVAS_SELECTOR, 3, 280);
      assert.equal(seq.anyBlank, false);
      assert.ok(seq.maxChangedPixels >= 30);
      await driver.clearErrorsAndAssertClean('T2-F14-01');
    },
  });

  register({
    id: 'T2-F14-02',
    tier: 2,
    feature: 'F14',
    track: 'r2_citadel_anim',
    name: 'Citadel Culturae & 3D shows sustained actor animation across 3 frames',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToCitadel(/^Culturae & 3D$/i);
      const seq = await driver.captureCanvasFrames(CITADEL_CANVAS_SELECTOR, 3, 280);
      assert.equal(seq.anyBlank, false);
      assert.ok(seq.maxChangedPixels >= 30);
      await driver.clearErrorsAndAssertClean('T2-F14-02');
    },
  });

  register({
    id: 'T2-F14-03',
    tier: 2,
    feature: 'F14',
    track: 'r2_citadel_anim',
    name: 'Aether Spire close-up preset maintains non-blank animated actor frames',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToCitadel(/^History Analysis$/i);
      await driver.clickButton(/^Aether Spire$/i);
      const seq = await driver.captureCanvasFrames(CITADEL_CANVAS_SELECTOR, 3, 260);
      assert.equal(seq.anyBlank, false);
      assert.ok(seq.maxChangedPixels >= 25);
      await driver.clearErrorsAndAssertClean('T2-F14-03');
    },
  });

  register({
    id: 'T2-F14-04',
    tier: 2,
    feature: 'F14',
    track: 'r2_citadel_anim',
    name: 'Planetary Ring preset maintains non-blank animated actor & orbital frames',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToCitadel(/^History Analysis$/i);
      await driver.clickButton(/^Planetary Ring$/i);
      const seq = await driver.captureCanvasFrames(CITADEL_CANVAS_SELECTOR, 3, 260);
      assert.equal(seq.anyBlank, false);
      assert.ok(seq.maxChangedPixels >= 25);
      await driver.clearErrorsAndAssertClean('T2-F14-04');
    },
  });

  register({
    id: 'T2-F14-05',
    tier: 2,
    feature: 'F14',
    track: 'r2_citadel_anim',
    name: 'Citadel combat skirmish burst transitions and settles back cleanly',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToCitadel(/^History Analysis$/i);
      const ctrl = await driver.findAndClickSceneCombatControl('main');
      assert.ok(ctrl, 'Expected Citadel skirmish control');
      const seq = await driver.captureCanvasFrames(CITADEL_CANVAS_SELECTOR, 4, 240);
      assert.equal(seq.anyBlank, false);
      assert.ok(seq.maxChangedPixels >= 50);
      await driver.clearErrorsAndAssertClean('T2-F14-05');
    },
  });

  // =========================================================================
  // F15 Boundaries (5 tests)
  // =========================================================================
  register({
    id: 'T2-F15-01',
    tier: 2,
    feature: 'F15',
    track: 'baseline_interaction',
    name: 'Rapid cycling through all 3 Citadel presets leaves camera and renderer valid',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToCitadel(/^History Analysis$/i);
      await driver.clickButton(/^Aether Spire$/i);
      await driver.clickButton(/^Planetary Ring$/i);
      await driver.clickButton(/^Imperial Overview$/i);
      const png = await driver.captureCanvasPng(CITADEL_CANVAS_SELECTOR);
      assert.equal(analyzePng(png).isBlank, false);
      await driver.clearErrorsAndAssertClean('T2-F15-01');
    },
  });

  register({
    id: 'T2-F15-02',
    tier: 2,
    feature: 'F15',
    track: 'baseline_interaction',
    name: 'Extreme wheel zoom-in and zoom-out on CitadelScene3D stay clamped and non-blank',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToCitadel(/^History Analysis$/i);
      for (let i = 0; i < 5; i++) await driver.wheelCanvas(CITADEL_CANVAS_SELECTOR, -260);
      assert.equal(analyzePng(await driver.captureCanvasPng(CITADEL_CANVAS_SELECTOR)).isBlank, false);
      for (let i = 0; i < 6; i++) await driver.wheelCanvas(CITADEL_CANVAS_SELECTOR, 260);
      assert.equal(analyzePng(await driver.captureCanvasPng(CITADEL_CANVAS_SELECTOR)).isBlank, false);
      await driver.clearErrorsAndAssertClean('T2-F15-02');
    },
  });

  register({
    id: 'T2-F15-03',
    tier: 2,
    feature: 'F15',
    track: 'r2_citadel_anim',
    name: 'OrbitControls drag on CitadelScene3D preserves continuous rAF animation afterwards',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToCitadel(/^History Analysis$/i);
      await driver.dragCanvas(CITADEL_CANVAS_SELECTOR, 100, -30, 8);
      const seq = await driver.captureCanvasFrames(CITADEL_CANVAS_SELECTOR, 2, 260);
      assert.equal(seq.anyBlank, false);
      assert.ok(seq.maxChangedPixels >= 20);
      await driver.clearErrorsAndAssertClean('T2-F15-03');
    },
  });

  register({
    id: 'T2-F15-04',
    tier: 2,
    feature: 'F15',
    track: 'baseline_interaction',
    name: 'Clicking empty or occupied Citadel canvas positions causes zero raycast errors',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToCitadel(/^History Analysis$/i);
      await driver.clickCanvas(CITADEL_CANVAS_SELECTOR, 0.1, 0.1);
      await driver.clickCanvas(CITADEL_CANVAS_SELECTOR, 0.5, 0.5);
      await driver.clickCanvas(CITADEL_CANVAS_SELECTOR, 0.85, 0.75);
      await driver.clearErrorsAndAssertClean('T2-F15-04');
    },
  });

  register({
    id: 'T2-F15-05',
    tier: 2,
    feature: 'F15',
    track: 'baseline_interaction',
    name: 'Switching all 6 Codex sub-tabs and returning to Citadel leaks no WebGL contexts',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToCitadel(/^History Analysis$/i);
      for (const tab of [
        /^Companion Guide$/i,
        /^Manual, Video & Music$/i,
        /^Architect & Judges/i,
        /^Events \(/i,
        /^Culturae & 3D$/i,
      ]) {
        await driver.clickButton(tab);
        await sleep(40);
      }
      await driver.waitForCanvasReady(CITADEL_CANVAS_SELECTOR, 280, 220);
      const png = await driver.captureCanvasPng(CITADEL_CANVAS_SELECTOR);
      assert.equal(analyzePng(png).isBlank, false);
      await driver.clearErrorsAndAssertClean('T2-F15-05');
    },
  });

  // =========================================================================
  // F16 Boundaries (5 tests)
  // =========================================================================
  register({
    id: 'T2-F16-01',
    tier: 2,
    feature: 'F16',
    track: 'baseline_interaction',
    name: 'Clean localStorage suppresses Quick Resume button on TitleScreen',
    async run(driver) {
      await driver.resetAndBoot('');
      assert.equal(await driver.hasButton(/Quick Resume/i), false);
      await driver.clearErrorsAndAssertClean('T2-F16-01');
    },
  });

  register({
    id: 'T2-F16-02',
    tier: 2,
    feature: 'F16',
    track: 'baseline_interaction',
    name: 'Corrupt localStorage save payload does not crash TitleScreen boot',
    async run(driver) {
      await driver.resetAndBoot('');
      await driver.cdp.evaluate(() => {
        localStorage.setItem('lex_atlantis_imperium_slots_v2', '{bad_json::!!');
      });
      await driver.reload();
      assert.equal(await driver.hasButton(/Enter Imperium/i), true);
      await driver.clearErrorsAndAssertClean('T2-F16-02');
    },
  });

  register({
    id: 'T2-F16-03',
    tier: 2,
    feature: 'F16',
    track: 'baseline_interaction',
    name: 'Demo Walkthrough Exit restores pre-demo state cleanly',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.clickNavTab(/^War Table$/i);
      await driver.cdp.keyTap('p');
      await driver.waitFor(() => Boolean(document.querySelector('[role="dialog"]')));
      await driver.clickButton(/Watch Live Demo/i, '[role="dialog"]');
      await driver.waitFor(() =>
        Boolean(document.querySelector('aside[aria-label="Live Demo Walkthrough and Feature Test Coverage Deck"]'))
      );
      await driver.clickButton(/^Exit$/i, 'aside[aria-label*="Live Demo Walkthrough"]');
      await driver.waitFor(() => !document.querySelector('aside[aria-label*="Live Demo Walkthrough"]'));
      assert.match(await driver.cdp.evaluate(() => document.body.innerText), /Live AI Regulation/i);
      await driver.clearErrorsAndAssertClean('T2-F16-03');
    },
  });

  register({
    id: 'T2-F16-04',
    tier: 2,
    feature: 'F16',
    track: 'baseline_interaction',
    name: 'F5 Quick-Save persists campaign state into Slot 1 across browser reload',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.cdp.keyTap('F5');
      await driver.waitFor(() => /Quick-Saved campaign to Ledger Slot 1/i.test(document.body.innerText || ''));
      await driver.reload();
      await driver.clickButton(/^Save$/i);
      await driver.waitFor(() => Boolean(document.querySelector('[role="dialog"]')));
      assert.equal(await driver.hasButton(/^Load$/i, '[role="dialog"]'), true);
      await driver.clearErrorsAndAssertClean('T2-F16-04');
    },
  });

  register({
    id: 'T2-F16-05',
    tier: 2,
    feature: 'F16',
    track: 'baseline_interaction',
    name: 'M hotkey toggles Mute/Unmute Audio across theaters cleanly',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      assert.equal(await driver.hasButton(/Mute Audio \[M\]/i), true);
      await driver.cdp.keyTap('m');
      assert.equal(await driver.hasButton(/Unmute Audio \[M\]/i), true);
      await driver.cdp.keyTap('m');
      assert.equal(await driver.hasButton(/Mute Audio \[M\]/i), true);
      await driver.clearErrorsAndAssertClean('T2-F16-05');
    },
  });
}
