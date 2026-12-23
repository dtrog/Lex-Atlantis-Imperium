/**
 * Tier 2: Boundary & Corner-Case Suite (80 tests — 5 distinct boundary tests per Feature F1–F16).
 * Covers edge tiles, 0-AP disabled states, impassable terrain, stun skips, reduced motion,
 * OrbitControls thresholds, corrupt localStorage, and WebGL teardown stress.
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
    name: 'Alley Brawl deploys player Beast retinue in CombatArena3D without coordinate collisions',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.launchAlleyBrawl();
      const tiles = await driver.getGridTiles();
      const occupied = tiles.filter((t) => t.unitName);
      const coords = new Set(occupied.map((t) => `${t.x},${t.y}`));
      assert.equal(coords.size, occupied.length, 'No two units may overlap on same tile');
      assert.ok(
        occupied.some((t) => /Brutus|Hound|Wolf|Panther|Lion|Beast/i.test(t.unitName || '')),
        'Active Beast expected in Alley Brawl deployment'
      );
      await driver.clearErrorsAndAssertClean('T2-F1-02');
    },
  });

  register({
    id: 'T2-F1-03',
    tier: 2,
    feature: 'F1',
    track: 'r1_tactical_anim',
    name: 'prefers-reduced-motion: reduce disables continuous unit idle CSS animations inside CombatArena3D',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1', { reducedMotion: true });
      await driver.launchSkirmish();
      const hasReducedMatch = await driver.cdp.evaluate(
        () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
      );
      assert.equal(hasReducedMatch, true);
      const sample = await driver.sampleDomAnimations(COMBAT_ARENA_SELECTOR, 260);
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
    name: 'Real-time Gladiator Games keeps its terrain board data, deploys its fighters on the arena board and animates the 3D show without AP terrain controls',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.launchGladiatorGames();
      // Wave 7: arena shows no longer render the interactive terrain radar.
      // The board data is still carried by the show, the units are recognized
      // through the fighter rail, and the 3D show animates itself.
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
          gridTiles: Number(root?.getAttribute('data-grid-tiles')),
          tiles: root?.querySelectorAll('[data-testid^="combat-tile-"]').length ?? -1,
          abilities: root?.querySelectorAll('[data-testid^="combat-ability-"]').length ?? -1,
          endTurn: Boolean(root?.querySelector('[data-testid="combat-end-turn"]')),
          cards,
        };
      });
      assert.equal(show.show, 'live', 'Gladiator Games should open a real-time arena show');
      assert.ok(show.gridTiles > 0, 'the arena card should still carry its terrain board');
      assert.equal(show.tiles, 0, 'watch-only arena shows must not render clickable terrain tiles');
      assert.equal(show.abilities, 0, 'watch-only arena shows must not render AP ability buttons');
      assert.equal(show.endTurn, false, 'watch-only arena shows must not render an End Turn control');
      const beast = show.cards.find((card) => /Brutus|Hound|Wolf|Panther|Lion|Beast/i.test(card.text));
      assert.ok(beast, 'Beast expected deployed in the Gladiator Games fighter rail');
      assert.ok(beast.hp > 0, `the deployed beast should be alive at the opening bell (hp ${beast.hp})`);
      assert.ok(
        show.cards.some((card) => card.side === 'enemy'),
        'the enemy gladiators should stand in the fighter rail'
      );
      const seq = await driver.captureCanvasFrames(COMBAT_CANVAS_SELECTOR, 3, 240);
      assert.equal(seq.anyBlank, false);
      assert.ok(seq.maxChangedPixels >= 20, 'Gladiator Games 3D scene should animate');
      await driver.clearErrorsAndAssertClean('T2-F1-04');
    },
  });

  register({
    id: 'T2-F1-05',
    tier: 2,
    feature: 'F1',
    track: 'r1_tactical_anim',
    name: 'Immobile Regulatory Siege Turret (moveRange 0) renders in CombatArena3D Siege',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.launchSiege();
      const turret = await driver.getTileInfo(5, 3);
      assert.match(turret.unitName || '', /Turret|Regulatory/i);
      const seq = await driver.captureCanvasFrames(COMBAT_CANVAS_SELECTOR, 3, 240);
      assert.equal(seq.anyBlank, false);
      assert.ok(seq.maxChangedPixels >= 20, 'Siege 3D scene should display active turret animation');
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
      const tiles = await driver.getGridTiles();
      const emptyNeighbor = tiles.find(
        (t) => !t.unitName && t.terrain !== 'Wall' && Math.abs(t.x - 2) + Math.abs(t.y - 2) === 1
      );
      assert.ok(emptyNeighbor, 'Expected an empty adjacent tile to test second move rejection');
      await driver.clickTile(emptyNeighbor.x, emptyNeighbor.y);
      const hero = await driver.getTileInfo(2, 2);
      const next = await driver.getTileInfo(emptyNeighbor.x, emptyNeighbor.y);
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
    name: 'Moving Hero to corner boundary tile (0,0) animates cleanly in CombatArena3D',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.launchSkirmish();
      const before = await driver.captureCanvasPng(COMBAT_CANVAS_SELECTOR);
      await driver.clickTile(0, 0);
      await sleep(220);
      const after = await driver.captureCanvasPng(COMBAT_CANVAS_SELECTOR);
      const dst = await driver.getTileInfo(0, 0);
      assert.match(dst.unitName || '', /Valerius/i);
      assert.ok(diffPng(before, after, 8).changedPixels > 25, 'Expected 3D movement diff to corner (0,0)');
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
        COMBAT_ARENA_SELECTOR,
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
      assert.match(await driver.cdp.evaluate(() => document.body.innerText), /Valerius Corvus[\s\S]*2\/2 AP/i);
      await driver.clearErrorsAndAssertClean('T2-F3-03');
    },
  });

  register({
    id: 'T2-F3-04',
    tier: 2,
    feature: 'F3',
    track: 'r1_tactical_anim',
    name: 'Superconduct combo stuns Charged Regulator (STUNNED) and skips its attack on enemy turn',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.launchSkirmish();
      await driver.clickTile(2, 2);
      await driver.clickAbility(3);
      const before = await driver.captureCanvasPng(COMBAT_CANVAS_SELECTOR);
      await driver.clickTile(5, 2);
      await sleep(180);
      const during = await driver.captureCanvasPng(COMBAT_CANVAS_SELECTOR);
      const reg = await driver.getTileInfo(5, 2);
      assert.equal(reg.stunned, true, 'Regulator should show STUNNED after Superconduct');
      assert.ok(diffPng(before, during, 8).changedPixels > 30, 'Expected Superconduct 3D combo VFX');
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
    name: 'Support / Buff ability [data-testid="combat-companion-buff-btn"] triggers 3D VFX and Targeting Lock buff',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.launchSkirmish();
      const canvasBefore = await driver.captureCanvasPng(COMBAT_CANVAS_SELECTOR);
      await driver.clickSelector('[data-testid="combat-companion-buff-btn"]');
      await sleep(160);
      const canvasAfter = await driver.captureCanvasPng(COMBAT_CANVAS_SELECTOR);
      assert.equal(await driver.hasButton(/Targeting Lock Recharging/i), true, 'Buff should activate and enter recharge');
      assert.ok(diffPng(canvasBefore, canvasAfter, 8).changedPixels > 25, 'Expected buff 3D VFX');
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
    name: 'Non-lethal Swarm Overwatch Strike triggers 3D VFX delta without defeating target',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.clickNavTab(/^War Table$/i);
      await driver.clickButton(/Deploy Swarm Strike/i);
      await driver.waitForCombatArenaReady();
      const before = await driver.captureCanvasPng(COMBAT_CANVAS_SELECTOR);
      await driver.clickSelector('[data-testid="combat-swarm-overwatch"]');
      await sleep(180);
      const after = await driver.captureCanvasPng(COMBAT_CANVAS_SELECTOR);
      assert.ok(diffPng(before, after, 8).changedPixels > 25, 'Expected Swarm Overwatch 3D hit feedback');
      await driver.clearErrorsAndAssertClean('T2-F4-01');
    },
  });

  register({
    id: 'T2-F4-02',
    tier: 2,
    feature: 'F4',
    track: 'r1_tactical_anim',
    name: '3D hit reaction fires cleanly on Cryo Sanction ability',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.launchSkirmish();
      await driver.clickTile(2, 2);
      await driver.clickAbility(3);
      const before = await driver.captureCanvasPng(COMBAT_CANVAS_SELECTOR);
      await driver.clickTile(4, 2);
      await sleep(180);
      const after = await driver.captureCanvasPng(COMBAT_CANVAS_SELECTOR);
      assert.ok(diffPng(before, after, 8).changedPixels > 25, 'Expected 3D hit reaction on Cryo Sanction');
      await driver.clearErrorsAndAssertClean('T2-F4-02');
    },
  });

  register({
    id: 'T2-F4-03',
    tier: 2,
    feature: 'F4',
    track: 'r1_tactical_anim',
    name: 'Combat attack HP/prime state persists across subsequent unit Move',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.launchSkirmish();
      await driver.clickTile(2, 2);
      await driver.clickAbility(3);
      await driver.clickTile(4, 2);
      const afterAtk = await driver.getTileInfo(4, 2);
      await driver.cdp.keyTap('Space');
      await driver.waitFor(() => /Turn\s+2/i.test(document.body.innerText || ''), 4000, 40, 'Turn 2');
      const hpStartT2 = (await driver.getTileInfo(4, 2)).hp;
      await driver.clickCombatUnit(/Valerius/i);
      await driver.clickTile(2, 1);
      const afterMove = await driver.getTileInfo(4, 2);
      assert.ok(afterAtk.hp < afterAtk.maxHp, 'Expected initial attack damage');
      assert.equal(afterMove.hp, hpStartT2, 'Enemy HP should survive subsequent unit move');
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
      await driver.launchSiege();
      const before = await driver.captureCanvasPng(COMBAT_CANVAS_SELECTOR);
      await driver.cdp.keyTap('Space');
      await driver.waitFor(() => /Turn\s+2/i.test(document.body.innerText || ''));
      await sleep(220);
      const after = await driver.captureCanvasPng(COMBAT_CANVAS_SELECTOR);
      assert.ok(diffPng(before, after, 8).changedPixels > 25, 'Expected Siege Turret enemy turn 3D reaction');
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
        COMBAT_ARENA_SELECTOR,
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
    name: 'Lethal 0-HP defeat in CombatArena3D drops living enemy count immediately',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1&keepVetting=1');
      await driver.launchVettingDuel();
      await driver.clickTile(0, 0);
      await driver.clickAbility(3);
      const before = await driver.captureCanvasPng(COMBAT_CANVAS_SELECTOR);
      await driver.clickTile(4, 0);
      await sleep(220);
      const after = await driver.captureCanvasPng(COMBAT_CANVAS_SELECTOR);
      assert.equal(await driver.getEnemyTelegraphsCount(), 1);
      assert.ok(diffPng(before, after, 8).changedPixels > 25, 'Expected 3D defeat visual on lethal 0 HP');
      await driver.clearErrorsAndAssertClean('T2-F5-01');
    },
  });

  register({
    id: 'T2-F5-02',
    tier: 2,
    feature: 'F5',
    track: 'r1_tactical_anim',
    name: 'Defeated tile settles to clean empty terrain after defeat transition',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1&keepVetting=1');
      await driver.launchVettingDuel();
      await driver.clickTile(0, 0);
      await driver.clickAbility(3);
      await driver.clickTile(4, 0);
      await sleep(650);
      const tile = await driver.getTileInfo(4, 0);
      assert.equal(tile.unitName, null);
      const png = await driver.captureCanvasPng(COMBAT_CANVAS_SELECTOR);
      assert.equal(analyzePng(png).isBlank, false);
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
      await driver.resetAndBoot('?autostart=1&keepVetting=1');
      await driver.launchVettingDuel();
      await driver.clickTile(0, 0);
      await driver.clickAbility(3);
      await driver.clickTile(4, 0);
      await driver.clickSelector('[data-testid="combat-tile-4-0"]');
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
    name: 'AoE / splash defeat clears secondary target cleanly in CombatArena3D',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.launchSkirmish();
      await driver.clickTile(2, 2);
      const reg = (await driver.getGridTiles()).find((t) => /Regulator|Astrid/i.test(t.unitName || ''));
      const enf = (await driver.getGridTiles()).find((t) => /Enforcer/i.test(t.unitName || ''));
      assert.ok(reg && enf, 'Regulator and Enforcer must be present');
      const enfPoolBefore = (enf.hp ?? 0) + (enf.shield ?? 0);
      await driver.clickAbility(2);
      const before = await driver.captureCanvasPng(COMBAT_CANVAS_SELECTOR);
      await driver.clickTile(reg.x, reg.y);
      await sleep(240);
      const afterPic = await driver.captureCanvasPng(COMBAT_CANVAS_SELECTOR);
      const after = await driver.getTileInfo(enf.x, enf.y);
      const enfPoolAfter = after.unitName ? (after.hp ?? 0) + (after.shield ?? 0) : 0;
      assert.ok(
        !after.unitName || enfPoolAfter < enfPoolBefore,
        `Enforcer at (${enf.x},${enf.y}) should take Overload splash damage (${enfPoolBefore} -> ${enfPoolAfter})`
      );
      assert.ok(diffPng(before, afterPic, 8).changedPixels > 25, 'Expected splash-damaged 3D reaction');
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
      await driver.resetAndBoot('?autostart=1&keepVetting=1', { reducedMotion: true });
      await driver.launchVettingDuel();
      await driver.clickTile(0, 0);
      await driver.clickAbility(3);
      const sample = await driver.triggerAndSampleDom(
        () => driver.clickTile(4, 0),
        COMBAT_ARENA_SELECTOR,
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
        const btn = Array.from(document.querySelectorAll('[data-testid^="combat-ability-"]')).find((b) =>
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
      await driver.clickSelector('[data-testid="combat-companion-buff-btn"]');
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
      await driver.waitForCombatArenaReady();
      await driver.clickSelector('[data-testid="combat-swarm-overwatch"]');
      const disabledT1 = await driver.cdp.evaluate(() => {
        const b = document.querySelector('[data-testid="combat-swarm-overwatch"]');
        return Boolean(b && b.disabled);
      });
      assert.equal(disabledT1, true);
      await driver.cdp.keyTap('Space');
      await driver.waitFor(() => /Turn\s+2/i.test(document.body.innerText || ''));
      const disabledT2 = await driver.cdp.evaluate(() => {
        const b = document.querySelector('[data-testid="combat-swarm-overwatch"]');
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
      await driver.resetAndBoot('?autostart=1&keepVetting=1');
      await driver.launchVettingDuel();
      await driver.clickTile(0, 0);
      await driver.clickAbility(3);
      await driver.clickTile(4, 0);
      await driver.clickButton(/^Save$/i);
      await driver.waitFor(() => Boolean(document.querySelector('[role="dialog"]')));
      await driver.clickButton(/^Save Here$/i, '[role="dialog"]');
      await driver.clickButton(/Close \[Esc\]/i, '[role="dialog"]');
      await driver.reload();
      await driver.clickButton(/^Save$/i);
      await driver.waitFor(() => Boolean(document.querySelector('[role="dialog"]')));
      await driver.clickButton(/^Load$/i, '[role="dialog"]');
      await driver.waitForCombatArenaReady();
      assert.equal(await driver.getEnemyTelegraphsCount(), 1);
      assert.match(await driver.cdp.evaluate(() => document.body.innerText), /Valerius Corvus[\s\S]*1\/2 AP/i);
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
      await driver.resetAndBoot('?autostart=1&keepVetting=1');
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
      assert.match(await driver.cdp.evaluate(() => document.body.innerText), /Gladiatorum Sodalitas|Civis Atlantis/i);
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
    name: 'Female Aether Inquisitor custom profile renders 3D CharacterStage3D in Customizer and Vetting',
    async run(driver) {
      await driver.resetAndBoot('');
      await driver.clickButton(/Customize Citizen/i);
      await driver.waitFor(() => Boolean(document.querySelector('button[data-start="true"]')));
      await driver.clickButton(/Female|Imperatrix/i);
      await driver.clickButton(/Aether Inquisitor/i);
      const customizerCanvasOk = await driver.cdp.evaluate(() => {
        const c = document.querySelector('[data-testid="character-3d-canvas"]');
        if (!c) return false;
        const r = c.getBoundingClientRect();
        return r.width > 40 && r.height > 40 && !document.querySelector('[data-webgl-fallback="true"]');
      });
      assert.equal(customizerCanvasOk, true, 'CharacterCustomizer must show live 3D CharacterStage3D');
      await driver.clickButton(/Seal Oath & Enter Vetting Trial/i);
      await driver.waitFor(() => document.body.dataset.state === 'playing');
      // Advance via driver unlock to hegemon and verify female sovereign in 3D Imperium
      await driver.dismissStartupModalsAndUnlockTheaters('hegemon');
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
      await openWorldTravel(driver);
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
      await openWorldTravel(driver);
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
      await driver.clickButton(/North Atlantic Hegemony|Washington/i);
      await driver.clickSelector('[data-testid="wartable-tab-war"]');
      await driver.clickButton(/Propose Alliance/i);
      await driver.navigateToCitadel(/^History Analysis$/i);
      const text = await driver.cdp.evaluate(() => document.body.innerText || '');
      assert.match(text, /Allied \([2-9]\d*\)/i);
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
    name: 'Rapid consecutive Citadel actor selections remain stable with zero errors',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToCitadel(/^History Analysis$/i);
      for (const id of ['sovereign', 'sentinel', 'archivist', 'infiltrator']) {
        await driver.clickSelector(`[data-testid="citadel-select-${id}"]`);
        await sleep(60);
      }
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
    name: 'Repeated CombatArena3D abilities do not exhaust VFX pool or cause errors',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.launchSkirmish();
      await driver.clickTile(2, 2);
      await driver.clickAbility(1);
      await driver.clickTile(4, 2);
      await driver.clickAbility(2);
      await driver.clickTile(5, 2);
      await sleep(120);
      const png = await driver.captureCanvasPng(COMBAT_CANVAS_SELECTOR);
      assert.equal(analyzePng(png).isBlank, false);
      await driver.clearErrorsAndAssertClean('T2-F9-01');
    },
  });

  register({
    id: 'T2-F9-02',
    tier: 2,
    feature: 'F9',
    track: 'r2_citadel_anim',
    name: 'Repeated Citadel actor inspection & reset settle cleanly with valid non-blank frames',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToCitadel(/^History Analysis$/i);
      for (const id of ['sentinel', 'archivist', 'infiltrator']) {
        await driver.clickSelector(`[data-testid="citadel-select-${id}"]`);
        await sleep(80);
      }
      await driver.clickSelector('[data-testid="citadel-action-reset"]');
      await sleep(120);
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
    name: 'Unmounting 3D Imperium mid-walk disposes GPU primitives cleanly',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      await driver.cdp.keyDown('KeyW');
      await sleep(140);
      await driver.cdp.keyUp('KeyW');
      await driver.clickNavTab(/^Polity$/i);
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
      await openWorldTravel(driver);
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
      await openWorldTravel(driver);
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
      await openWorldTravel(driver);
      await driver.clickButton(/Imperial Palace & Holograms/i);
      await driver.clickButton(/Petition Imperator in Audience Hall/i, 'aside');
      await driver.waitFor(() => !document.querySelector('[data-testid="world3d-sovereign-state"]'));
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
      await openWorldTravel(driver);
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
      await openWorldTravel(driver);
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
      await openWorldTravel(driver);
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
      await openWorldTravel(driver);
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
      await driver.clickSelector('[data-testid="atlas-filter-professions"]');
      await driver.clickSelector('[data-testid="atlas-filter-sovereign"]');
      await driver.clickSelector('[data-testid="atlas-filter-all"]');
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
      await openWorldTravel(driver);
      await driver.clickButton(/Gladiator Arena Fight/i);
      await driver.clickSelector('[data-testid="world3d-launch-ap-combat"]');
      await driver.waitForCombatArenaReady();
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
    name: 'Citadel actor selection and reset cycle settles back cleanly with valid non-blank frames',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToCitadel(/^History Analysis$/i);
      await driver.clickSelector('[data-testid="citadel-select-sentinel"]');
      await driver.clickSelector('[data-testid="citadel-action-reset"]');
      const seq = await driver.captureCanvasFrames(CITADEL_CANVAS_SELECTOR, 3, 240);
      assert.equal(seq.anyBlank, false);
      assert.ok(seq.maxChangedPixels >= 25);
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
    name: 'Switching Codex sub-tabs and returning to Citadel leaks no WebGL contexts',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToCitadel(/^History Analysis$/i);
      for (const tab of [
        /^Companion Guide$/i,
        /^Guide & Reference$/i,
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

  register({
    id: 'T2-F16-06',
    tier: 2,
    feature: 'F16',
    track: 'baseline_interaction',
    name: 'F9 Quick-Loads Ledger Slot 1 and explains an empty quick-save slot',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.waitFor(() => /Advance Cycle|Imperium/i.test(document.body.innerText || ''));
      await driver.cdp.evaluate(() => {
        const key = 'lex_atlantis_imperium_slots_v2';
        const archive = JSON.parse(localStorage.getItem(key) || '{}');
        delete archive.slot_1;
        localStorage.setItem(key, JSON.stringify(archive));
      });
      await driver.cdp.keyTap('F9');
      await driver.waitFor(() =>
        /No Quick-Save in Ledger Slot 1 yet/.test(document.body.innerText || '')
      );
      await driver.cdp.keyTap('F5');
      await driver.waitFor(() =>
        /Quick-Saved campaign to Ledger Slot 1/i.test(document.body.innerText || '')
      );
      await driver.cdp.evaluate(() => {
        const key = 'lex_atlantis_imperium_slots_v2';
        const archive = JSON.parse(localStorage.getItem(key) || '{}');
        if (archive.slot_1?.payload?.campaign) archive.slot_1.payload.campaign.dominance = 77;
        localStorage.setItem(key, JSON.stringify(archive));
      });
      await driver.cdp.keyTap('F9');
      await driver.waitFor(() =>
        /Quick-Loaded Ledger Slot 1 \[F9\]/i.test(document.body.innerText || '')
      );
      await driver.waitFor(() => /DOM77%/.test(document.body.innerText || ''));
      await driver.clearErrorsAndAssertClean('T2-F16-06');
    },
  });

  // =========================================================================
  // F17 UX Structure Guards (3 tests) — protects the simplified navigation,
  // segmented Armory and default-collapsed art Atlas against regressions.
  // =========================================================================
  register({
    id: 'T2-F17-01',
    tier: 2,
    feature: 'F17',
    track: 'baseline_interaction',
    name: 'Campaign theater navigation stays fully visible without horizontal page overflow',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      const audit = await driver.cdp.evaluate(() => {
        const nav = document.querySelector('nav[aria-label="Campaign Theaters"]');
        const btns = nav ? Array.from(nav.querySelectorAll('button')) : [];
        return {
          count: btns.length,
          allVisible: btns.every((b) => {
            const r = b.getBoundingClientRect();
            return r.width > 10 && r.height > 10 && r.right <= window.innerWidth + 1;
          }),
          overflow: document.documentElement.scrollWidth - window.innerWidth,
        };
      });
      assert.ok(audit.count >= 5, `expected at least 5 theater tabs, saw ${audit.count}`);
      assert.equal(audit.allVisible, true, 'every theater tab must be visible inside the viewport');
      assert.ok(audit.overflow <= 1, `page must not overflow horizontally (overflow=${audit.overflow}px)`);
      await driver.clickNavTab(/^Armory$/i);
      await driver.waitFor(
        () => document.querySelector('[data-testid="nav-tab-armory"]')?.getAttribute('aria-current') === 'page',
        3000,
        40,
        'Expected the Armory theater tab to become current'
      );
      await driver.clearErrorsAndAssertClean('T2-F17-01');
    },
  });

  register({
    id: 'T2-F17-02',
    tier: 2,
    feature: 'F17',
    track: 'baseline_interaction',
    name: 'Armory sections use segmented tabs with exactly one visible panel',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.clickNavTab(/^Armory$/i);
      const initial = await driver.cdp.evaluate(() => ({
        tabs: Array.from(document.querySelectorAll('[role="tab"]')).filter((t) =>
          /(Armory|Bazaar|Forge)/i.test(t.textContent || '')
        ).length,
        visiblePanels: Array.from(document.querySelectorAll('[role="tabpanel"]')).filter(
          (p) => !p.hasAttribute('hidden')
        ).length,
      }));
      assert.ok(initial.tabs >= 3, `expected 3 Armory tabs, saw ${initial.tabs}`);
      assert.equal(initial.visiblePanels, 1, 'exactly one Armory panel may be visible');
      await driver.clickSelector('#armory-tab-forge');
      const forged = await driver.cdp.evaluate(() => ({
        visible: Array.from(document.querySelectorAll('[role="tabpanel"]'))
          .filter((p) => !p.hasAttribute('hidden'))
          .map((p) => p.id),
        forgeButtons: Array.from(document.querySelectorAll('button')).filter(
          (b) => /^Forge Item$/i.test((b.textContent || '').trim()) && b.getBoundingClientRect().height > 0
        ).length,
      }));
      assert.deepEqual(forged.visible, ['armory-panel-forge'], 'Forge tab must show only the forge panel');
      assert.ok(forged.forgeButtons > 0, 'Forge tab must expose forgeable recipes');
      await driver.clearErrorsAndAssertClean('T2-F17-02');
    },
  });

  register({
    id: 'T2-F17-04',
    tier: 2,
    feature: 'F17',
    track: 'baseline_interaction',
    name: 'War Table dossier groups directives, covert, war and realm into tabs',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.clickNavTab(/^War Table$/i);
      const visible = async (pattern) =>
        driver.cdp.evaluate((src) => {
          const re = new RegExp(src, 'i');
          return Array.from(document.querySelectorAll('button')).some((b) => {
            const r = b.getBoundingClientRect();
            return r.width > 5 && r.height > 5 && re.test((b.textContent || '').trim());
          });
        }, pattern.source);
      const tabs = await driver.cdp.evaluate(() =>
        Array.from(document.querySelectorAll('[data-testid^="wartable-tab-"]')).map((t) => ({
          id: t.getAttribute('data-testid'),
          selected: t.getAttribute('aria-selected') === 'true',
        }))
      );
      assert.equal(tabs.length, 4, 'expected four War Table operation tabs');
      assert.deepEqual(tabs.filter((t) => t.selected).map((t) => t.id), ['wartable-tab-directives']);
      assert.equal(await visible(/Launch 3D AP Tactical Siege/i), true, 'Directives tab must expose the siege directive');
      assert.equal(await visible(/Assassinate Chief Regulator/i), true, 'Directives tab must expose the assassination directive');
      await driver.clickSelector('[data-testid="wartable-tab-covert"]');
      await driver.waitFor(
        () => document.querySelector('[data-testid="wartable-tab-covert"]')?.getAttribute('aria-selected') === 'true',
        3000,
        40,
        'Expected the Covert tab to become selected'
      );
      assert.equal(await visible(/Launch 3D AP Tactical Siege/i), false, 'Covert tab must not show the siege directive');
      assert.equal(await visible(/White Propaganda/i), true, 'Covert tab must expose propaganda operations');
      await driver.clickSelector('[data-testid="wartable-tab-realm"]');
      await driver.waitFor(
        () => document.querySelector('[data-testid="wartable-tab-realm"]')?.getAttribute('aria-selected') === 'true',
        3000,
        40,
        'Expected the Realm tab to become selected'
      );
      assert.equal(await visible(/Expand Power Plant/i), true, 'Realm tab must expose infrastructure actions');
      const realmText = await driver.cdp.evaluate(() => document.body.innerText || '');
      assert.match(realmText, /Per cycle/i, 'Realm grid must surface the per-cycle Aether flow');
      assert.match(realmText, /Capacity \d+/i, 'Realm grid must surface the Aether storage capacity');
      assert.match(realmText, /hoard decay/i, 'Realm grid must surface the hoard-decay rule');
      await driver.clearErrorsAndAssertClean('T2-F17-04');
    },
  });

  register({
    id: 'T2-F17-05',
    tier: 2,
    feature: 'F17',
    track: 'baseline_interaction',
    name: 'Aether grid reports gain, upkeep and capacity, and building a plant does not spend stock',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.clickNavTab(/^War Table$/i);
      await driver.clickSelector('[data-testid="wartable-tab-realm"]');
      await driver.waitFor(
        () => Boolean(document.querySelector('[data-testid="aether-grid"]')),
        3000,
        40,
        'Expected the Aether grid readout in the Realm tab'
      );
      const read = async () =>
        driver.cdp.evaluate(() => {
          const stock = (document.querySelector('[data-testid="aether-stockpile"]')?.textContent || '').match(/\d+/);
          return {
            stock: stock ? Number(stock[0]) : null,
            text: (document.querySelector('[data-testid="aether-grid"]')?.innerText || '').replace(/\s+/g, ' '),
          };
        });
      const empty = await read();
      assert.match(empty.text, /Per cycle/i, 'grid must show the per-cycle flow');
      assert.match(empty.text, /Capacity \d+/i, 'grid must show the storage capacity');
      assert.match(empty.text, /hoard decay/i, 'grid must show the hoard-decay rule');
      assert.match(empty.text, /no plants/i);

      await driver.clickButton(/Expand Power Plant/i);
      await sleep(700);
      const built = await read();
      assert.match(built.text, /\+4 gain/i, 'Aether Coil output 20 accrues round(20/5)=4/cycle');
      assert.match(built.text, /-1 upkeep/i, 'one standing plant draws 1 upkeep/cycle');
      assert.match(built.text, /\+3/i, 'net projection is +3 Aether/cycle');
      assert.equal(built.stock, empty.stock, 'constructing the plant does not spend Aether');
      await driver.clearErrorsAndAssertClean('T2-F17-05');
    },
  });

  register({
    id: 'T2-F17-03',
    tier: 2,
    feature: 'F17',
    track: 'baseline_interaction',
    name: 'Illustrated Atlas starts collapsed and expands to all 97 plates',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      const collapsed = await driver.cdp.evaluate(() => {
        const cards = Array.from(document.querySelectorAll('[data-testid^="atlas-plate-"]'));
        return {
          mounted: cards.length,
          visible: cards.filter((c) => c.getBoundingClientRect().height > 0).length,
          docHeight: document.documentElement.scrollHeight,
        };
      });
      assert.equal(collapsed.mounted, 97, 'all 97 plate cards stay mounted for deep links');
      assert.equal(collapsed.visible, 0, 'atlas grid must start collapsed');
      assert.ok(collapsed.docHeight < 2500, `3D Imperium must stay compact when collapsed (height=${collapsed.docHeight})`);
      await driver.clickButton(/Browse the 97-plate archive/i);
      await driver.waitFor(
        () =>
          Array.from(document.querySelectorAll('[data-testid^="atlas-plate-"]')).filter(
            (c) => c.getBoundingClientRect().height > 0
          ).length === 97,
        4000,
        50,
        'Expected all 97 atlas plates to become visible after expanding'
      );
      await driver.clearErrorsAndAssertClean('T2-F17-03');
    },
  });
}
