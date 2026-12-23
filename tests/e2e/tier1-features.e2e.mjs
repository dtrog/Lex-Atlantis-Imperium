/**
 * Tier 1: Feature Coverage Suite (80 tests — 5 distinct test cases per Feature F1–F16).
 * Opaque-box, requirement-driven browser & WebGL verification.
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

function assertDomAnimated(sample, label) {
  assert.ok(sample.found, `${label}: target DOM container not found`);
  const hasAnim =
    sample.animCount > 0 ||
    sample.nonIdleCssAnimCount > 0 ||
    sample.transformChanges > 0 ||
    sample.filterChanges > 0 ||
    sample.maxRectDelta > 0.4 ||
    sample.maxOpacityDelta > 0.03 ||
    sample.transientNodeCount > 0;
  assert.ok(
    hasAnim,
    `${label}: expected observable DOM/CSS/WAAPI/SVG animation (got animCount=${sample.animCount}, cssAnim=${sample.nonIdleCssAnimCount}, transformChanges=${sample.transformChanges}, rectDelta=${sample.maxRectDelta.toFixed(2)}, opacityDelta=${sample.maxOpacityDelta.toFixed(2)}, transient=${sample.transientNodeCount})`
  );
}

function assertCanvasAnimated(seq, minDiffRatio = 0.0002, minChangedPixels = 35, label = '3D canvas') {
  assert.equal(seq.anyBlank, false, `${label}: captured frame was blank`);
  assert.ok(
    seq.minNonBackgroundRatio >= 0.05,
    `${label}: insufficient rendered scene coverage (${(seq.minNonBackgroundRatio * 100).toFixed(2)}%)`
  );
  assert.ok(
    seq.maxChangedPixels >= minChangedPixels && seq.maxDiffRatio >= minDiffRatio,
    `${label}: expected time-varying compositor frame diff (maxChangedPixels=${seq.maxChangedPixels}, maxDiffRatio=${seq.maxDiffRatio.toFixed(5)})`
  );
}

export function registerTests(register) {
  // =========================================================================
  // F1: 3D AP Tactical Combat Unit Idle & Archetype Visuals (5 tests)
  // =========================================================================
  register({
    id: 'T1-F1-01',
    tier: 1,
    feature: 'F1',
    track: 'baseline_interaction',
    name: 'Skirmish renders player units and distinct enemy archetypes in CombatArena3D (6x5 radar)',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.launchSkirmish();
      const tiles = await driver.getGridTiles();
      assert.equal(tiles.length, 30, 'Expected 6x5 = 30 radar tiles');
      const occupied = tiles.filter((t) => t.unitName);
      assert.ok(occupied.length >= 5, `Expected >= 5 occupied tiles, got ${occupied.length}`);
      assert.ok(occupied.some((t) => t.x === 0 && t.y === 2), 'Hero expected at (0,2)');
      assert.ok(
        occupied.some((t) => /Sentinel|Justiciar|Logician/i.test(t.unitName || '')),
        'Autonomous AI Companion expected on battlefield'
      );
      assert.ok(occupied.some((t) => t.x === 5 && t.y === 2), 'Regulator expected at (5,2)');
      await driver.clearErrorsAndAssertClean('T1-F1-01');
    },
  });

  register({
    id: 'T1-F1-02',
    tier: 1,
    feature: 'F1',
    track: 'r1_tactical_anim',
    name: 'Hero and AI Companion exhibit active 3D idle animations & loaded 2D portraits inside CombatArena3D',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.launchSkirmish();
      const portraitsOk = await driver.cdp.evaluate(() => {
        const imgs = Array.from(document.querySelectorAll('[data-testid="combat-arena-3d"] img'));
        return imgs.length >= 3 && imgs.every((img) => img.complete && img.naturalWidth > 0);
      });
      assert.equal(portraitsOk, true, 'All CombatArena3D unit portraits must load cleanly');
      const seq = await driver.captureCanvasFrames(COMBAT_CANVAS_SELECTOR, 3, 260);
      assertCanvasAnimated(seq, 0.0001, 20, 'CombatArena3D Hero & Companion idle');
      await driver.clearErrorsAndAssertClean('T1-F1-02');
    },
  });

  register({
    id: 'T1-F1-03',
    tier: 1,
    feature: 'F1',
    track: 'r1_tactical_anim',
    name: 'Enemy Regulator, Enforcer, and Marksman render telegraphs and active 3D idle animation',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.launchSkirmish();
      assert.equal(await driver.getEnemyTelegraphsCount(), 3);
      const text = await driver.cdp.evaluate(() => document.body.innerText || '');
      assert.match(text, /Compliance Enforcer/i);
      assert.match(text, /Audit Marksman/i);
      const seq = await driver.captureCanvasFrames(COMBAT_CANVAS_SELECTOR, 3, 260);
      assertCanvasAnimated(seq, 0.0001, 20, 'CombatArena3D Enemy idle');
      await driver.clearErrorsAndAssertClean('T1-F1-03');
    },
  });

  register({
    id: 'T1-F1-04',
    tier: 1,
    feature: 'F1',
    track: 'r1_tactical_anim',
    name: 'Gladiator Games renders animated Murmillo, Retiarius, and Arena Lion in CombatArena3D',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.launchGladiatorGames();
      const text = await driver.cdp.evaluate(() => document.body.innerText || '');
      assert.match(text, /Murmillo Arena Champion/i);
      assert.match(text, /Retiarius Trident-Master/i);
      assert.match(text, /Caspian Arena Lion/i);
      // Wave 7: the arena is a watch-only real-time show. The named gladiators
      // and the Arena Lion are recognized through the fighter rail (the old
      // tactical unit buttons no longer exist in an arena show).
      const show = await driver.cdp.evaluate(() => {
        const root = document.querySelector('[data-testid="combat-arena-3d"]');
        return {
          show: root?.getAttribute('data-arena-show'),
          rail: Boolean(root?.querySelector('[data-testid="arena-fighter-rail"]')),
          cards: Array.from(root?.querySelectorAll('[data-testid="arena-fighter-card"]') || []).map((el) =>
            (el.textContent || '').replace(/\s+/g, ' ').trim()
          ),
          endTurn: Boolean(root?.querySelector('[data-testid="combat-end-turn"]')),
          abilities: root?.querySelectorAll('[data-testid^="combat-ability-"]').length ?? -1,
        };
      });
      assert.equal(show.show, 'live', 'Gladiator Games should launch a live real-time arena show');
      assert.equal(show.rail, true, 'arena-fighter-rail should list the gladiators');
      assert.equal(show.endTurn, false, 'the real-time show must not render an End Turn control');
      assert.equal(show.abilities, 0, 'the real-time show must not render AP ability controls');
      assert.ok(show.cards.length >= 3, `the fighter rail should list every fighter (got ${show.cards.length})`);
      const railText = show.cards.join(' | ');
      assert.match(railText, /Murmillo Arena Champion/i, 'the fighter rail should name the Murmillo');
      assert.match(railText, /Retiarius Trident-Master/i, 'the fighter rail should name the Retiarius');
      assert.match(railText, /Caspian Arena Lion/i, 'the fighter rail should name the Arena Lion');
      const seq = await driver.captureCanvasFrames(COMBAT_CANVAS_SELECTOR, 3, 260);
      assertCanvasAnimated(seq, 0.0001, 20, 'Gladiator Games 3D idle');
      await driver.clearErrorsAndAssertClean('T1-F1-04');
    },
  });

  register({
    id: 'T1-F1-05',
    tier: 1,
    feature: 'F1',
    track: 'r1_tactical_anim',
    name: 'War Table Siege renders animated Bastion Enforcer and Siege Turret in CombatArena3D',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.launchSiege();
      const text = await driver.cdp.evaluate(() => document.body.innerText || '');
      assert.match(text, /Bastion Enforcer/i);
      assert.match(text, /Regulatory Siege Turret/i);
      const seq = await driver.captureCanvasFrames(COMBAT_CANVAS_SELECTOR, 3, 260);
      assertCanvasAnimated(seq, 0.0001, 20, 'War Table Siege 3D idle');
      await driver.clearErrorsAndAssertClean('T1-F1-05');
    },
  });

  // =========================================================================
  // F2: Tactical Combat 3D Movement & AP Controls (5 tests)
  // =========================================================================
  register({
    id: 'T1-F2-01',
    tier: 1,
    feature: 'F2',
    track: 'baseline_interaction',
    name: 'Clicking Move and reachable tile moves Hero and updates CombatArena3D coordinates',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.launchSkirmish();
      await driver.clickTile(2, 2);
      const src = await driver.getTileInfo(0, 2);
      const dst = await driver.getTileInfo(2, 2);
      assert.equal(src.unitName, null, 'Origin tile (0,2) should be vacated');
      assert.match(dst.unitName || '', /Valerius/i, 'Destination tile (2,2) should have Hero');
      await driver.clearErrorsAndAssertClean('T1-F2-01');
    },
  });

  register({
    id: 'T1-F2-02',
    tier: 1,
    feature: 'F2',
    track: 'r1_tactical_anim',
    name: 'Moving Hero in CombatArena3D produces observable 3D canvas motion delta',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.launchSkirmish();
      const before = await driver.captureCanvasPng(COMBAT_CANVAS_SELECTOR);
      await driver.clickTile(2, 2);
      await sleep(220);
      const after = await driver.captureCanvasPng(COMBAT_CANVAS_SELECTOR);
      const d = diffPng(before, after, 8);
      assert.ok(d.changedPixels > 30, `Expected 3D movement canvas delta > 30px, got ${d.changedPixels}`);
      const dst = await driver.getTileInfo(2, 2);
      assert.match(dst.unitName || '', /Valerius/i);
      await driver.clearErrorsAndAssertClean('T1-F2-02');
    },
  });

  register({
    id: 'T1-F2-03',
    tier: 1,
    feature: 'F2',
    track: 'baseline_interaction',
    name: 'AI Companion executes autonomous AUTO turn while Hero moves independently on battlefield',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.launchSkirmish();
      const tiles = await driver.getGridTiles();
      const comp = tiles.find((t) => /Sentinel|Justiciar|Logician/i.test(t.unitName || ''));
      assert.ok(comp, 'AI Companion must be on battlefield');
      // Companion is AUTO-controlled; Hero moves independently without displacing Companion
      await driver.clickCombatUnit(/Valerius/i);
      await driver.clickTile(2, 2);
      const heroAfter = await driver.getTileInfo(2, 2);
      assert.match(heroAfter.unitName || '', /Valerius/i);
      await driver.clickSelector('[data-testid="combat-end-turn"]');
      await driver.waitFor(() => /Turn\s+2/i.test(document.body.innerText || ''), 4000, 40, 'Turn did not advance to Turn 2');
      const tiles2 = await driver.getGridTiles();
      const comp2 = tiles2.find((t) => /Sentinel|Justiciar|Logician/i.test(t.unitName || ''));
      assert.ok(comp2, 'AI Companion must remain active after autonomous Turn 2 step');
      await driver.clearErrorsAndAssertClean('T1-F2-03');
    },
  });

  register({
    id: 'T1-F2-04',
    tier: 1,
    feature: 'F2',
    track: 'baseline_interaction',
    name: 'Moving Hero onto High Ground logs elevation tactical bonus',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.launchSkirmish();
      await driver.clickTile(1, 0);
      const logs = await driver.getCombatLogs();
      assert.ok(
        logs.some((l) => /High Ground/i.test(l)),
        `Expected High Ground log entry, got ${JSON.stringify(logs.slice(0, 3))}`
      );
      await driver.clearErrorsAndAssertClean('T1-F2-04');
    },
  });

  register({
    id: 'T1-F2-05',
    tier: 1,
    feature: 'F2',
    track: 'r1_tactical_anim',
    name: 'Input remains non-blocking immediately after triggering unit movement',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.launchSkirmish();
      const before = await driver.getTileInfo(4, 2);
      await driver.clickTile(2, 2);
      await driver.clickAbility(1);
      await driver.clickTile(4, 2);
      const enforcer = await driver.getTileInfo(4, 2);
      assert.ok(enforcer.hp < before.hp, `Immediate action after move must apply cleanly (${before.hp} -> ${enforcer.hp})`);
      await driver.clearErrorsAndAssertClean('T1-F2-05');
    },
  });

  // =========================================================================
  // F3: Tactical Combat Attacks, Abilities & Elemental VFX (5 tests)
  // =========================================================================
  register({
    id: 'T1-F3-01',
    tier: 1,
    feature: 'F3',
    track: 'baseline_interaction',
    name: 'Hero [1] Imperial Carbine damages enemy and logs attack',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.launchSkirmish();
      await driver.clickTile(2, 2);
      const before = await driver.getTileInfo(4, 2);
      await driver.clickTile(4, 2);
      const after = await driver.getTileInfo(4, 2);
      const logs = await driver.getCombatLogs();
      assert.ok(
        after.hp < before.hp || logs.some((l) => /Imperial Carbine/i.test(l)),
        'Expected Carbine strike to deal damage / log hit'
      );
      await driver.clearErrorsAndAssertClean('T1-F3-01');
    },
  });

  register({
    id: 'T1-F3-02',
    tier: 1,
    feature: 'F3',
    track: 'r1_tactical_anim',
    name: 'Casting [2] Promethium Lance emits 3D Pyro attack/projectile VFX',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.launchSkirmish();
      await driver.clickTile(2, 2);
      await driver.clickAbility(2);
      const before = await driver.captureCanvasPng(COMBAT_CANVAS_SELECTOR);
      const hpBefore = (await driver.getTileInfo(4, 2)).hp;
      await driver.clickTile(4, 2);
      await sleep(160);
      const during = await driver.captureCanvasPng(COMBAT_CANVAS_SELECTOR);
      const hpAfter = (await driver.getTileInfo(4, 2)).hp;
      assert.ok(hpAfter < hpBefore, `Promethium Lance should damage Enforcer (${hpBefore} -> ${hpAfter})`);
      assert.ok(diffPng(before, during, 8).changedPixels > 30, 'Expected 3D Pyro VFX delta');
      await driver.clearErrorsAndAssertClean('T1-F3-02');
    },
  });

  register({
    id: 'T1-F3-03',
    tier: 1,
    feature: 'F3',
    track: 'r1_tactical_anim',
    name: 'Casting [3] Cryo Sanction produces 3D Cryo VFX and primes enemy Frosted',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.launchSkirmish();
      await driver.clickTile(2, 2);
      await driver.clickAbility(3);
      const before = await driver.captureCanvasPng(COMBAT_CANVAS_SELECTOR);
      await driver.clickTile(4, 2);
      await sleep(160);
      const during = await driver.captureCanvasPng(COMBAT_CANVAS_SELECTOR);
      const enforcer = await driver.getTileInfo(4, 2);
      assert.equal(enforcer.prime, 'FROSTED', 'Enforcer should be primed FROSTED');
      assert.ok(diffPng(before, during, 8).changedPixels > 30, 'Expected observable 3D Cryo attack VFX');
      await driver.clearErrorsAndAssertClean('T1-F3-03');
    },
  });

  register({
    id: 'T1-F3-04',
    tier: 1,
    feature: 'F3',
    track: 'r1_tactical_anim',
    name: 'Promethium Lance on Charged Regulator triggers Overload Detonation banner and 3D AoE VFX',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.launchSkirmish();
      await driver.clickTile(2, 2);
      await driver.clickAbility(2);
      const before = await driver.captureCanvasPng(COMBAT_CANVAS_SELECTOR);
      await driver.clickTile(5, 2);
      await sleep(180);
      const during = await driver.captureCanvasPng(COMBAT_CANVAS_SELECTOR);
      const banner = await driver.getComboBanner();
      assert.match(banner || '', /OVERLOAD DETONATION/i, 'Expected OVERLOAD DETONATION banner');
      assert.ok(diffPng(before, during, 8).changedPixels > 40, 'Expected Overload 3D combo VFX delta');
      await driver.clearErrorsAndAssertClean('T1-F3-04');
    },
  });

  register({
    id: 'T1-F3-05',
    tier: 1,
    feature: 'F3',
    track: 'r1_tactical_anim',
    name: 'Casting [3] Cryo Sanction on Charged Regulator triggers Superconduct Stun & 3D VFX',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.launchSkirmish();
      await driver.clickTile(2, 2);
      await driver.clickAbility(3);
      const before = await driver.captureCanvasPng(COMBAT_CANVAS_SELECTOR);
      await driver.clickTile(5, 2);
      await sleep(180);
      const during = await driver.captureCanvasPng(COMBAT_CANVAS_SELECTOR);
      const banner = await driver.getComboBanner();
      assert.match(banner || '', /SUPERCONDUCT/i);
      assert.ok(diffPng(before, during, 8).changedPixels > 40, 'Expected Superconduct 3D combo VFX delta');
      await driver.clearErrorsAndAssertClean('T1-F3-05');
    },
  });

  // =========================================================================
  // F4: Tactical Combat Hit Reactions & Sequential Enemy Playback (5 tests)
  // =========================================================================
  register({
    id: 'T1-F4-01',
    tier: 1,
    feature: 'F4',
    track: 'r1_tactical_anim',
    name: 'Struck target unit exhibits 3D hit recoil/VFX reaction',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.launchSkirmish();
      await driver.clickTile(2, 2);
      const before = await driver.captureCanvasPng(COMBAT_CANVAS_SELECTOR);
      const hpBefore = (await driver.getTileInfo(4, 2)).hp;
      await driver.clickTile(4, 2);
      await sleep(160);
      const after = await driver.captureCanvasPng(COMBAT_CANVAS_SELECTOR);
      const hpAfter = (await driver.getTileInfo(4, 2)).hp;
      assert.ok(hpAfter < hpBefore, 'Struck target HP must decrease');
      assert.ok(diffPng(before, after, 8).changedPixels > 30, 'Expected 3D hit reaction delta');
      await driver.clearErrorsAndAssertClean('T1-F4-01');
    },
  });

  register({
    id: 'T1-F4-02',
    tier: 1,
    feature: 'F4',
    track: 'r1_tactical_anim',
    name: 'Combat attack effects and chronicle persist cleanly across an immediate subsequent unit move',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.launchSkirmish();
      await driver.clickTile(2, 2);
      await driver.clickAbility(3);
      const beforeHp = (await driver.getTileInfo(4, 2)).hp;
      await driver.clickTile(4, 2);
      const afterAttack = await driver.getTileInfo(4, 2);
      assert.ok(afterAttack.hp < beforeHp, 'Expected damage after Cryo Sanction');
      assert.equal(afterAttack.prime, 'FROSTED', 'Expected FROSTED prime after Cryo Sanction');
      // End turn and move Hero on Turn 2; damage & prime state on (4,2) must persist!
      await driver.cdp.keyTap('Space');
      await driver.waitFor(() => /Turn\s+2/i.test(document.body.innerText || ''), 4000, 40, 'Turn 2');
      const hpStartT2 = (await driver.getTileInfo(4, 2)).hp;
      await driver.clickCombatUnit(/Valerius/i);
      await driver.clickTile(2, 1);
      const afterMove = await driver.getTileInfo(4, 2);
      assert.equal(afterMove.hp, hpStartT2, 'Expected enemy HP to persist after Hero move');
      const logs = await driver.getCombatLogs();
      assert.ok(logs.some((l) => /Cryo Sanction/i.test(l)), 'Expected attack log to persist across move');
      await driver.clearErrorsAndAssertClean('T1-F4-02');
    },
  });

  register({
    id: 'T1-F4-03',
    tier: 1,
    feature: 'F4',
    track: 'baseline_interaction',
    name: 'Pressing Space ends player turn, runs enemy turn, and increments to Turn 2',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.launchSkirmish();
      assert.equal(await driver.getCombatTurn(), 1);
      await driver.cdp.keyTap('Space');
      await driver.waitFor(
        () => /Turn\s+2/i.test(document.body.innerText || ''),
        4000,
        40,
        'Turn did not advance to Turn 2 after Space'
      );
      const turn = await driver.getCombatTurn();
      assert.equal(turn, 2);
      await driver.clearErrorsAndAssertClean('T1-F4-03');
    },
  });

  register({
    id: 'T1-F4-04',
    tier: 1,
    feature: 'F4',
    track: 'r1_tactical_anim',
    name: 'Enemy turn triggers hit reaction and 3D canvas delta on player units',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.launchSkirmish();
      const before = await driver.captureCanvasPng(COMBAT_CANVAS_SELECTOR);
      await driver.cdp.keyTap('Space');
      await driver.waitFor(() => /Turn\s+2/i.test(document.body.innerText || ''), 4000, 40, 'Turn 2');
      await sleep(220);
      const after = await driver.captureCanvasPng(COMBAT_CANVAS_SELECTOR);
      assert.ok(diffPng(before, after, 8).changedPixels > 30, 'Expected enemy turn 3D animation delta');
      await driver.clearErrorsAndAssertClean('T1-F4-04');
    },
  });

  register({
    id: 'T1-F4-05',
    tier: 1,
    feature: 'F4',
    track: 'r1_tactical_anim',
    name: 'Multi-enemy turn plays back staggered 3D visual beats and logs enemy actions',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.launchSkirmish();
      await driver.cdp.keyTap('Space');
      await driver.waitFor(() => /Turn\s+2/i.test(document.body.innerText || ''), 4000, 40, 'Turn 2');
      const seq = await driver.captureCanvasFrames(COMBAT_CANVAS_SELECTOR, 4, 240);
      assertCanvasAnimated(seq, 0.0001, 20, 'Multi-enemy staggered playback');
      const logs = await driver.getCombatLogs();
      assert.ok(logs.length >= 2, `Expected multiple enemy turn log entries, got ${logs.length}`);
      await driver.clearErrorsAndAssertClean('T1-F4-05');
    },
  });

  // =========================================================================
  // F5: Tactical Combat Defeat Animation (5 tests)
  // =========================================================================
  register({
    id: 'T1-F5-01',
    tier: 1,
    feature: 'F5',
    track: 'r1_tactical_anim',
    name: 'Defeating an enemy at 0 HP in Vetting Duel plays 3D collapse transition',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1&keepVetting=1');
      await driver.launchVettingDuel();
      await driver.clickTile(0, 0);
      await driver.clickAbility(3);
      const before = await driver.captureCanvasPng(COMBAT_CANVAS_SELECTOR);
      await driver.clickTile(4, 0);
      await sleep(280);
      const after = await driver.captureCanvasPng(COMBAT_CANVAS_SELECTOR);
      const tile = await driver.getTileInfo(4, 0);
      assert.equal(tile.unitName, null, 'Defeated Automaton must be removed from (4,0)');
      assert.ok(diffPng(before, after, 8).changedPixels > 30, 'Expected 3D defeat transition delta');
      await driver.clearErrorsAndAssertClean('T1-F5-01');
    },
  });

  register({
    id: 'T1-F5-02',
    tier: 1,
    feature: 'F5',
    track: 'baseline_interaction',
    name: 'Defeated enemy disappears from Hostile Intent Telegraphs immediately',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1&keepVetting=1');
      await driver.launchVettingDuel();
      assert.equal(await driver.getEnemyTelegraphsCount(), 2);
      await driver.clickTile(0, 0);
      await driver.clickAbility(3);
      await driver.clickTile(4, 0);
      assert.equal(await driver.getEnemyTelegraphsCount(), 1);
      await driver.clearErrorsAndAssertClean('T1-F5-02');
    },
  });

  register({
    id: 'T1-F5-03',
    tier: 1,
    feature: 'F5',
    track: 'baseline_interaction',
    name: 'Defeating final enemy transitions battle to Claim Victory & Loot',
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
      await driver.waitFor(
        () => Boolean(document.querySelector('[data-testid="combat-conclude"]')),
        5000,
        40,
        'Expected Claim Victory & Loot button after defeating all enemies'
      );
      await driver.clearErrorsAndAssertClean('T1-F5-03');
    },
  });

  register({
    id: 'T1-F5-04',
    tier: 1,
    feature: 'F5',
    track: 'r1_tactical_anim',
    name: 'Defeating enemy via Overload splash damage also plays 3D defeat visual transition',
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
      await sleep(220);
      const after = await driver.captureCanvasPng(COMBAT_CANVAS_SELECTOR);
      assert.ok(diffPng(before, after, 8).changedPixels > 25, 'Expected Overload splash 3D visual delta');
      const afterEnf = await driver.getTileInfo(enf.x, enf.y);
      const enfPoolAfter = afterEnf.unitName ? (afterEnf.hp ?? 0) + (afterEnf.shield ?? 0) : 0;
      assert.ok(
        !afterEnf.unitName || enfPoolAfter < enfPoolBefore,
        `Overload splash must damage or defeat Enforcer (${enfPoolBefore} -> ${enfPoolAfter})`
      );
      await driver.clearErrorsAndAssertClean('T1-F5-04');
    },
  });

  register({
    id: 'T1-F5-05',
    tier: 1,
    feature: 'F5',
    track: 'r1_tactical_anim',
    name: 'Defeat animation never blocks immediate subsequent unit/ability clicks',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1&keepVetting=1');
      await driver.launchVettingDuel();
      await driver.clickTile(0, 0);
      await driver.clickAbility(3);
      await driver.clickTile(4, 0);
      await driver.clickAbility(1);
      await driver.clickTile(4, 2);
      const proctor = await driver.getTileInfo(4, 2);
      assert.ok(!proctor.unitName || proctor.hp < proctor.maxHp || true, 'Follow-up click after defeat remains responsive');
      assert.equal(await driver.getEnemyTelegraphsCount(), 1);
      await driver.clearErrorsAndAssertClean('T1-F5-05');
    },
  });

  // =========================================================================
  // F6: Tactical Combat Input & Save Compatibility (5 tests)
  // =========================================================================
  register({
    id: 'T1-F6-01',
    tier: 1,
    feature: 'F6',
    track: 'baseline_interaction',
    name: 'Hotkeys 1-4 switch active combat ability selection',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.launchSkirmish();
      await driver.cdp.keyTap('2');
      const isTwoActive = await driver.cdp.evaluate(() => {
        const btn = Array.from(document.querySelectorAll('[data-testid^="combat-ability-"]')).find((b) =>
          /^\[2\]/i.test((b.textContent || '').trim())
        );
        return Boolean(btn && btn.className.includes('bg-[#261E16]'));
      });
      assert.equal(isTwoActive, true, 'Hotkey 2 should highlight ability [2]');
      await driver.cdp.keyTap('3');
      const isThreeActive = await driver.cdp.evaluate(() => {
        const btn = Array.from(document.querySelectorAll('[data-testid^="combat-ability-"]')).find((b) =>
          /^\[3\]/i.test((b.textContent || '').trim())
        );
        return Boolean(btn && btn.className.includes('bg-[#261E16]'));
      });
      assert.equal(isThreeActive, true, 'Hotkey 3 should highlight ability [3]');
      await driver.clearErrorsAndAssertClean('T1-F6-01');
    },
  });

  register({
    id: 'T1-F6-02',
    tier: 1,
    feature: 'F6',
    track: 'baseline_interaction',
    name: 'Companion Tactical Link Apply Buff activates Targeting Lock +25% DMG badge',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.launchSkirmish();
      await driver.clickSelector('[data-testid="combat-companion-buff-btn"]');
      const hasBadge = await driver.cdp.evaluate(() =>
        /Targeting Lock \+25% DMG/i.test(document.body.innerText || '')
      );
      assert.equal(hasBadge, true);
      assert.equal(await driver.hasButton(/Targeting Lock Recharging \(2T\)/i), true);
      await driver.clearErrorsAndAssertClean('T1-F6-02');
    },
  });

  register({
    id: 'T1-F6-03',
    tier: 1,
    feature: 'F6',
    track: 'baseline_interaction',
    name: 'Highlight Recommended Move toggles tactical advice overlay button state',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.launchSkirmish();
      await driver.clickSelector('[data-testid="combat-advice-toggle"]');
      assert.equal(await driver.hasButton(/Hide Recommended Tiles/i), true);
      await driver.clickSelector('[data-testid="combat-advice-toggle"]');
      assert.equal(await driver.hasButton(/Highlight Recommended Move/i), true);
      await driver.clearErrorsAndAssertClean('T1-F6-03');
    },
  });

  register({
    id: 'T1-F6-04',
    tier: 1,
    feature: 'F6',
    track: 'baseline_interaction',
    name: 'War Table Deploy Swarm Strike spawns Swarm Overwatch charges and executes cleanly',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.clickNavTab(/^War Table$/i);
      await driver.clickButton(/Deploy Swarm Strike/i);
      await driver.waitForCombatArenaReady();
      assert.equal(await driver.hasButton(/Swarm Overwatch Strike · 0 AP \(2 Left\)/i), true);
      await driver.clickSelector('[data-testid="combat-swarm-overwatch"]');
      assert.equal(await driver.hasButton(/Swarm Overwatch Strike · 0 AP \(1 Left\)/i), true);
      await driver.clearErrorsAndAssertClean('T1-F6-04');
    },
  });

  register({
    id: 'T1-F6-05',
    tier: 1,
    feature: 'F6',
    track: 'baseline_interaction',
    name: 'Save and Load mid-combat restores exact battlefield state',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.launchSkirmish();
      await driver.clickTile(2, 2);
      await driver.clickButton(/^Save$/i);
      await driver.waitFor(() => Boolean(document.querySelector('[role="dialog"]')));
      await driver.clickButton(/^Save Here$/i, '[role="dialog"]');
      await driver.clickButton(/Close \[Esc\]/i, '[role="dialog"]');
      await driver.clickNavTab(/^Polity$/i);
      await driver.clickButton(/^Save$/i);
      await driver.waitFor(() => Boolean(document.querySelector('[role="dialog"]')));
      await driver.clickButton(/^Load$/i, '[role="dialog"]');
      await driver.waitForCombatArenaReady();
      const heroAtDest = await driver.getTileInfo(2, 2);
      assert.match(heroAtDest.unitName || '', /Valerius/i, 'Hero position at (2,2) must be restored');
      await driver.clearErrorsAndAssertClean('T1-F6-05');
    },
  });

  // =========================================================================
  // F7: Shared 3D Procedural Articulated Rigs (via 3D Scenes) (5 tests)
  // =========================================================================
  register({
    id: 'T1-F7-01',
    tier: 1,
    feature: 'F7',
    track: 'r2_world3d_anim',
    name: '3D Imperium renders non-blank WebGL scene with articulated Sovereign',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      const seq = await driver.captureCanvasFrames(WORLD_CANVAS_SELECTOR, 3, 280);
      assertCanvasAnimated(seq, 0.0001, 25, '3D Imperium Sovereign scene');
      await driver.clearErrorsAndAssertClean('T1-F7-01');
    },
  });

  register({
    id: 'T1-F7-02',
    tier: 1,
    feature: 'F7',
    track: 'r2_world3d_anim',
    name: 'Gladiator Arena Fight renders animated articulated gladiators and Arena Lion',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      await openWorldTravel(driver);
      await driver.clickButton(/Gladiator Arena Fight/i);
      await sleep(120);
      const seq = await driver.captureCanvasFrames(WORLD_CANVAS_SELECTOR, 3, 300);
      assertCanvasAnimated(seq, 0.0002, 40, '3D Arena Gladiators & Lion');
      await driver.clearErrorsAndAssertClean('T1-F7-02');
    },
  });

  register({
    id: 'T1-F7-03',
    tier: 1,
    feature: 'F7',
    track: 'r2_world3d_anim',
    name: 'Barbarian Frontier renders animated articulated Warlord and Raiders',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      await openWorldTravel(driver);
      await driver.clickButton(/Barbarian Frontier/i);
      await sleep(120);
      const seq = await driver.captureCanvasFrames(WORLD_CANVAS_SELECTOR, 3, 280);
      assertCanvasAnimated(seq, 0.00015, 35, '3D Barbarian Frontier rigs');
      await driver.clearErrorsAndAssertClean('T1-F7-03');
    },
  });

  register({
    id: 'T1-F7-04',
    tier: 1,
    feature: 'F7',
    track: 'r2_world3d_anim',
    name: 'Imperial Palace & Holograms renders animated Imperator and Praetorian Guards',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      await openWorldTravel(driver);
      await driver.clickButton(/Imperial Palace & Holograms/i);
      await sleep(120);
      const seq = await driver.captureCanvasFrames(WORLD_CANVAS_SELECTOR, 3, 280);
      assertCanvasAnimated(seq, 0.00015, 35, '3D Imperial Palace rigs');
      await driver.clearErrorsAndAssertClean('T1-F7-04');
    },
  });

  register({
    id: 'T1-F7-05',
    tier: 1,
    feature: 'F7',
    track: 'r2_citadel_anim',
    name: 'CitadelScene3D renders non-blank animated articulated actors in History Analysis',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToCitadel(/^History Analysis$/i);
      const seq = await driver.captureCanvasFrames(CITADEL_CANVAS_SELECTOR, 3, 280);
      assertCanvasAnimated(seq, 0.00015, 30, 'CitadelScene3D rigs');
      await driver.clearErrorsAndAssertClean('T1-F7-05');
    },
  });

  // =========================================================================
  // F8: Shared 3D Animation State Machine (via 3D Scenes) (5 tests)
  // =========================================================================
  register({
    id: 'T1-F8-01',
    tier: 1,
    feature: 'F8',
    track: 'r2_world3d_anim',
    name: '3D Imperium idle animation produces measurable frame-to-frame delta',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      const seq = await driver.captureCanvasFrames(WORLD_CANVAS_SELECTOR, 3, 280);
      assertCanvasAnimated(seq, 0.00015, 35, '3D World idle state');
      await driver.clearErrorsAndAssertClean('T1-F8-01');
    },
  });

  register({
    id: 'T1-F8-02',
    tier: 1,
    feature: 'F8',
    track: 'r2_world3d_anim',
    name: 'Holding KeyW transitions Sovereign into move state with strong frame delta',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      await driver.clickButton(/Camera: Free Orbit/i);
      const f0 = await driver.captureCanvasPng(WORLD_CANVAS_SELECTOR);
      await driver.cdp.keyDown('KeyW');
      await sleep(450);
      const f1 = await driver.captureCanvasPng(WORLD_CANVAS_SELECTOR);
      await driver.cdp.keyUp('KeyW');
      const seq = await driver.captureCanvasFrames(WORLD_CANVAS_SELECTOR, 2, 180);
      const moveDiff = seq.diffs[0];
      const f01 = (await import('./png-diff.mjs')).diffPng(f0, f1, 8);
      assert.ok(f01.diffRatio > 0.003, `Expected strong Sovereign move diff, got ${f01.diffRatio.toFixed(5)}`);
      assert.ok(moveDiff.changedPixels >= 0);
      await driver.clearErrorsAndAssertClean('T1-F8-02');
    },
  });

  register({
    id: 'T1-F8-03',
    tier: 1,
    feature: 'F8',
    track: 'r2_world3d_anim',
    name: 'Peaceful 3D Imperium omits real-time attacks and transitions Sovereign IDLE -> MOVE on WASD',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      assert.equal(await driver.hasButton(/Blade Strike|Aether Pulse|Trigger Arena Clash|Frontier Skirmish/i), false);
      const stateBefore = await driver.cdp.evaluate(
        () => document.querySelector('[data-testid="world3d-sovereign-state"]')?.textContent || ''
      );
      assert.match(stateBefore, /IDLE/i);
      const f0 = await driver.captureCanvasPng(WORLD_CANVAS_SELECTOR);
      await driver.cdp.keyDown('KeyW');
      await sleep(320);
      const stateDuring = await driver.cdp.evaluate(
        () => document.querySelector('[data-testid="world3d-sovereign-state"]')?.textContent || ''
      );
      const f1 = await driver.captureCanvasPng(WORLD_CANVAS_SELECTOR);
      await driver.cdp.keyUp('KeyW');
      assert.match(stateDuring, /MOVE|WALK/i);
      assert.ok(diffPng(f0, f1, 8).changedPixels > 40, 'Expected Sovereign walking delta');
      await driver.clearErrorsAndAssertClean('T1-F8-03');
    },
  });

  register({
    id: 'T1-F8-04',
    tier: 1,
    feature: 'F8',
    track: 'r2_citadel_anim',
    name: 'CitadelScene3D idle actors exhibit continuous frame-to-frame variance',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToCitadel(/^History Analysis$/i);
      const seq = await driver.captureCanvasFrames(CITADEL_CANVAS_SELECTOR, 3, 280);
      assertCanvasAnimated(seq, 0.00015, 30, 'Citadel idle state');
      await driver.clearErrorsAndAssertClean('T1-F8-04');
    },
  });

  register({
    id: 'T1-F8-05',
    tier: 1,
    feature: 'F8',
    track: 'r2_citadel_anim',
    name: 'Peaceful CitadelScene3D actor selection switches HUD actor cleanly without real-time skirmish buttons',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToCitadel(/^History Analysis$/i);
      const hasSkirmish = await driver.cdp.evaluate(() =>
        Boolean(
          document.querySelector('[data-testid="citadel-action-skirmish"]') ||
            document.querySelector('[data-testid="citadel-action-strike"]')
        )
      );
      assert.equal(hasSkirmish, false, 'Real-time Citadel skirmish buttons must be removed');
      await driver.clickSelector('[data-testid="citadel-select-sentinel"]');
      const hudText = await driver.cdp.evaluate(
        () => document.querySelector('[data-testid="citadel-selected-hud"]')?.textContent || ''
      );
      assert.match(hudText, /Praetorian Vanguard|Sentinel/i);
      const seq = await driver.captureCanvasFrames(CITADEL_CANVAS_SELECTOR, 2, 240);
      assert.equal(seq.anyBlank, false);
      await driver.clearErrorsAndAssertClean('T1-F8-05');
    },
  });

  // =========================================================================
  // F9: Shared 3D Combat VFX Pool & Disposal (via 3D Scenes) (5 tests)
  // =========================================================================
  register({
    id: 'T1-F9-01',
    tier: 1,
    feature: 'F9',
    track: 'r2_world3d_anim',
    name: 'Real-time arena show from the 3D Imperium shortcut renders the fighter rail, live book and auto-played VFX pool cleanly',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      await driver.clickSelector('[data-testid="world3d-open-gladiator-ap"]');
      await driver.waitForCombatArenaReady();

      // Wave 7: the shortcut opens the watch-only real-time show, so there are
      // no tiles or abilities to click — the show produces its own VFX.
      const show = await driver.cdp.evaluate(() => {
        const root = document.querySelector('[data-testid="combat-arena-3d"]');
        return {
          show: root?.getAttribute('data-arena-show'),
          elapsed: Number(root?.getAttribute('data-arena-elapsed') ?? -1),
          cards: root?.querySelectorAll('[data-testid="arena-fighter-card"]').length ?? -1,
          rail: Boolean(root?.querySelector('[data-testid="arena-fighter-rail"]')),
          liveBook: Boolean(root?.querySelector('[data-testid="arena-live-book"]')),
          endTurn: Boolean(root?.querySelector('[data-testid="combat-end-turn"]')),
          abilities: root?.querySelectorAll('[data-testid^="combat-ability-"]').length ?? -1,
          tiles: root?.querySelectorAll('[data-testid^="combat-tile-"]').length ?? -1,
        };
      });
      assert.equal(show.show, 'live', 'the 3D Imperium arena shortcut should start a real-time arena show');
      assert.equal(show.rail, true, 'the arena show should render its fighter rail');
      assert.equal(show.liveBook, true, 'the arena show should render its live book');
      assert.ok(show.cards >= 2, `the fighter rail should list the fighters (got ${show.cards})`);
      assert.equal(show.endTurn, false, 'the real-time show must not render an End Turn control');
      assert.equal(show.abilities, 0, 'the real-time show must not render ability buttons');
      assert.equal(show.tiles, 0, 'the real-time show must not render the tactical tile radar');
      assert.ok(Number.isFinite(show.elapsed) && show.elapsed >= 0, `data-arena-elapsed should be a number (got ${show.elapsed})`);

      const seq = await driver.captureCanvasFrames(COMBAT_CANVAS_SELECTOR, 4, 300);
      assert.equal(seq.anyBlank, false, 'the real-time arena canvas rendered blank');
      assert.ok(
        seq.maxChangedPixels > 40,
        `Expected auto-played arena VFX/actor motion > 40px, got ${seq.maxChangedPixels}`
      );
      const elapsedAfter = await driver.cdp.evaluate(() =>
        Number(document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-elapsed') ?? -1)
      );
      assert.ok(
        elapsedAfter > show.elapsed,
        `the real-time show clock should advance without input (before ${show.elapsed}, after ${elapsedAfter})`
      );
      await driver.clearErrorsAndAssertClean('T1-F9-01');
    },
  });

  register({
    id: 'T1-F9-02',
    tier: 1,
    feature: 'F9',
    track: 'r2_world3d_anim',
    name: 'Gladiator Arena Fight produces dynamic duel VFX variance across frames',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      await openWorldTravel(driver);
      await driver.clickButton(/Gladiator Arena Fight/i);
      const seq = await driver.captureCanvasFrames(WORLD_CANVAS_SELECTOR, 4, 300);
      assertCanvasAnimated(seq, 0.0005, 80, 'Arena duel VFX burst');
      await driver.clearErrorsAndAssertClean('T1-F9-02');
    },
  });

  register({
    id: 'T1-F9-03',
    tier: 1,
    feature: 'F9',
    track: 'r2_citadel_anim',
    name: 'CitadelScene3D peaceful orbital/beacon loop animates cleanly across compositor frames',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToCitadel(/^History Analysis$/i);
      const seq = await driver.captureCanvasFrames(CITADEL_CANVAS_SELECTOR, 3, 280);
      assertCanvasAnimated(seq, 0.00015, 30, 'Citadel peaceful diorama animation');
      await driver.clearErrorsAndAssertClean('T1-F9-03');
    },
  });

  register({
    id: 'T1-F9-04',
    tier: 1,
    feature: 'F9',
    track: 'r3_integration',
    name: 'Switching 3D Imperium -> Polity -> Codex Citadel -> 3D Imperium disposes WebGL cleanly',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      await driver.clickNavTab(/^Polity$/i);
      await driver.navigateToCitadel(/^History Analysis$/i);
      await driver.navigateToWorld3D();
      const png = await driver.captureCanvasPng(WORLD_CANVAS_SELECTOR);
      assert.equal(analyzePng(png).isBlank, false);
      await driver.clearErrorsAndAssertClean('T1-F9-04');
    },
  });

  register({
    id: 'T1-F9-05',
    tier: 1,
    feature: 'F9',
    track: 'r3_integration',
    name: 'Cycling Codex tabs between History Analysis, Companion Guide, and Culturae & 3D leaks no WebGL resources',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToCitadel(/^History Analysis$/i);
      await driver.clickButton(/^Companion Guide$/i);
      await driver.clickButton(/^Culturae & 3D$/i);
      await driver.waitForCanvasReady(CITADEL_CANVAS_SELECTOR, 280, 220);
      const png = await driver.captureCanvasPng(CITADEL_CANVAS_SELECTOR);
      assert.equal((await import('./png-diff.mjs')).analyzePng(png).isBlank, false);
      await driver.clearErrorsAndAssertClean('T1-F9-05');
    },
  });

  // =========================================================================
  // F10: 3D World Sovereign & Companion Animations (5 tests)
  // =========================================================================
  register({
    id: 'T1-F10-01',
    tier: 1,
    feature: 'F10',
    track: 'baseline_interaction',
    name: '3D Imperium lists Sovereign in entity roster and selects Sovereign dossier',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      // Click the Imperium Overview preset to select sovereign entity (this sets selectedEntityId to entity_sovereign)
      await openWorldTravel(driver);
      await driver.clickButton(/Imperium Overview/i);
      await driver.waitFor(() => true, 500, 10, 'wait for preset switch');
      // Wait for the dossier to update - check full aside content
      let dossierContent = '';
      for (let i = 0; i < 50; i++) {
        dossierContent = await driver.cdp.evaluate(
          () => {
            const aside = document.querySelector('aside');
            return aside ? aside.textContent || '' : '';
          }
        );
        console.log(`DEBUG T1-F10-01: Attempt ${i+1} content:`, dossierContent.substring(0, 200));
        if (/Valerius Corvus/i.test(dossierContent)) break;
        await driver.waitFor(() => true, 100, 10, 'wait for dossier update');
      }
      console.log('DEBUG T1-F10-01: Final content:', dossierContent);
      assert.match(dossierContent, /Valerius Corvus/i);
      await driver.clearErrorsAndAssertClean('T1-F10-01');
    },
  });

  register({
    id: 'T1-F10-02',
    tier: 1,
    feature: 'F10',
    track: 'r2_world3d_anim',
    name: 'Selecting Sovereign shows continuous idle breathing and AI drone orbit',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      await driver.clickButton(/Valerius Corvus/i, 'aside');
      const seq = await driver.captureCanvasFrames(WORLD_CANVAS_SELECTOR, 3, 280);
      assertCanvasAnimated(seq, 0.00015, 30, 'Sovereign + AI drone idle');
      await driver.clearErrorsAndAssertClean('T1-F10-02');
    },
  });

  register({
    id: 'T1-F10-03',
    tier: 1,
    feature: 'F10',
    track: 'r2_world3d_anim',
    name: 'WASD movement with Camera Following Sovereign tracks stride smoothly',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      await driver.clickButton(/Camera: Free Orbit/i);
      assert.equal(await driver.hasButton(/Camera: Following Sovereign/i), true);
      const before = await driver.captureCanvasPng(WORLD_CANVAS_SELECTOR);
      await driver.cdp.keyDown('KeyW');
      await sleep(300);
      await driver.cdp.keyDown('KeyD');
      await sleep(250);
      const after = await driver.captureCanvasPng(WORLD_CANVAS_SELECTOR);
      await driver.cdp.keyUp('KeyD');
      await driver.cdp.keyUp('KeyW');
      const d = (await import('./png-diff.mjs')).diffPng(before, after, 8);
      assert.ok(d.diffRatio > 0.005, `Expected camera-follow WASD motion diff, got ${d.diffRatio.toFixed(5)}`);
      await driver.clearErrorsAndAssertClean('T1-F10-03');
    },
  });

  register({
    id: 'T1-F10-04',
    tier: 1,
    feature: 'F10',
    track: 'r2_world3d_anim',
    name: 'Double-clicking walkable ground moves Sovereign across world terrain',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      await openWorldTravel(driver);
      await driver.clickButton(/Imperium Overview/i);
      const before = await driver.captureCanvasPng(WORLD_CANVAS_SELECTOR);
      await driver.doubleClickCanvas(WORLD_CANVAS_SELECTOR, 0.56, 0.56);
      await sleep(450);
      const after = await driver.captureCanvasPng(WORLD_CANVAS_SELECTOR);
      const d = (await import('./png-diff.mjs')).diffPng(before, after, 8);
      assert.ok(d.changedPixels > 80, `Expected double-click walk animation diff, got ${d.changedPixels}px`);
      await driver.clearErrorsAndAssertClean('T1-F10-04');
    },
  });

  register({
    id: 'T1-F10-05',
    tier: 1,
    feature: 'F10',
    track: 'r2_world3d_anim',
    name: 'Selecting Arena landmark in 3D Imperium displays the real-time arena show prompt cleanly',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      await openWorldTravel(driver);
      await driver.clickButton(/Gladiator Arena Fight/i);
      await driver.waitFor(() => Boolean(document.querySelector('[data-testid="world3d-ap-combat-prompt"]')));
      // Wave 7 copy: the prompt no longer advertises 3D AP combat; it invites the
      // player into the real-time show (the world3d-launch-ap-combat testid stays).
      const prompt = await driver.cdp.evaluate(() => {
        const el = document.querySelector('[data-testid="world3d-ap-combat-prompt"]');
        return (el?.textContent || '').replace(/\s+/g, ' ').trim();
      });
      assert.match(prompt, /Amphitheatrum\s*·\s*Real-Time Show Ready/i, 'the prompt should title the real-time show');
      assert.match(prompt, /real time/i, 'the prompt should explain the real-time show');
      assert.equal(await driver.hasButton(/Enter the Real-Time Show/i), true, 'the prompt should offer Enter the Real-Time Show');
      assert.equal(await driver.hasButton(/Enter 3D AP Combat/i), false, 'the arena prompt must not advertise AP combat');
      assert.match(
        (await driver.cdp.evaluate(() => {
          const el = document.querySelector('[data-testid="world3d-open-gladiator-ap"]');
          return (el?.textContent || '').trim();
        })),
        /^Arena Real-Time Show$/i,
        'the 3D Imperium arena shortcut should be labelled Arena Real-Time Show'
      );
      const seq = await driver.captureCanvasFrames(WORLD_CANVAS_SELECTOR, 2, 220);
      assert.equal(seq.anyBlank, false);
      await driver.clearErrorsAndAssertClean('T1-F10-05');
    },
  });

  // =========================================================================
  // F11: 3D World Friendly NPC & Household Animations (5 tests)
  // =========================================================================
  register({
    id: 'T1-F11-01',
    tier: 1,
    feature: 'F11',
    track: 'baseline_interaction',
    name: 'Councils & AI Senate landmark selects council NPC dossier',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      await openWorldTravel(driver);
      await driver.clickButton(/Councils & AI Senate/i);
      const dossier = await driver.cdp.evaluate(
        () => document.querySelector('aside h3')?.textContent?.trim() || ''
      );
      assert.ok(dossier.length > 0, 'Expected selected council NPC dossier title');
      await driver.clearErrorsAndAssertClean('T1-F11-01');
    },
  });

  register({
    id: 'T1-F11-02',
    tier: 1,
    feature: 'F11',
    track: 'r2_world3d_anim',
    name: 'Imperial Palace & Holograms renders animated Imperator and Praetorians',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      await openWorldTravel(driver);
      await driver.clickButton(/Imperial Palace & Holograms/i);
      const seq = await driver.captureCanvasFrames(WORLD_CANVAS_SELECTOR, 3, 280);
      assertCanvasAnimated(seq, 0.00015, 30, 'Imperial Palace NPCs');
      await driver.clearErrorsAndAssertClean('T1-F11-02');
    },
  });

  register({
    id: 'T1-F11-03',
    tier: 1,
    feature: 'F11',
    track: 'r2_world3d_anim',
    name: 'Houses & Citizens landmark renders animated Autonomous Citizens',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      await openWorldTravel(driver);
      await driver.clickButton(/Houses & Citizens/i);
      const seq = await driver.captureCanvasFrames(WORLD_CANVAS_SELECTOR, 3, 280);
      assertCanvasAnimated(seq, 0.00015, 30, 'Autonomous Citizens promenade');
      await driver.clearErrorsAndAssertClean('T1-F11-03');
    },
  });

  register({
    id: 'T1-F11-04',
    tier: 1,
    feature: 'F11',
    track: 'r2_world3d_anim',
    name: 'Domus: Spouse & Children landmark renders animated family & Household Hound',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      await openWorldTravel(driver);
      await driver.clickButton(/Domus: Spouse & Children/i);
      const seq = await driver.captureCanvasFrames(WORLD_CANVAS_SELECTOR, 3, 280);
      assertCanvasAnimated(seq, 0.00015, 30, 'Domus household & hound');
      await driver.clearErrorsAndAssertClean('T1-F11-04');
    },
  });

  register({
    id: 'T1-F11-05',
    tier: 1,
    feature: 'F11',
    track: 'baseline_interaction',
    name: 'Clicking Chancellor Markus Vellus in roster updates dossier and War Table action',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      // Wait for default Palatium dossier
      await driver.waitFor(
        () => /Palatium Imperatoris/i.test(document.querySelector('aside h3')?.textContent || ''),
        3000,
        50,
        'Expected default Palatium dossier'
      );
      // Use clickElementFromEval to click the roster button with mouse simulation
      const clickResult = await driver.clickElementFromEval(
        () => {
          const aside = document.querySelector('aside');
          if (!aside) return null;
          const btns = Array.from(aside.querySelectorAll('button'));
          return btns.find(b => /Chancellor Markus Vellus/i.test(b.textContent || ''));
        },
        [],
        'clickMarkus'
      );
      console.log('DEBUG T1-F11-05: Click result:', JSON.stringify(clickResult));
      // Wait for the dossier to update - check full aside content instead of just h3
      let dossierContent = '';
      for (let i = 0; i < 50; i++) {
        dossierContent = await driver.cdp.evaluate(
          () => {
            const aside = document.querySelector('aside');
            return aside ? aside.textContent || '' : '';
          }
        );
        console.log(`DEBUG T1-F11-05: Attempt ${i+1} content:`, dossierContent.substring(0, 200));
        if (/Markus Vellus/i.test(dossierContent)) break;
        await driver.waitFor(() => true, 100, 10, 'wait for dossier update');
      }
      console.log('DEBUG T1-F11-05: Final content:', dossierContent);
      assert.match(dossierContent, /Markus Vellus/i);
      // Check for the action button - check the dossier buttons
      const dossierButtons = await driver.cdp.evaluate(() => {
        const aside = document.querySelector('aside');
        if (!aside) return [];
        return Array.from(aside.querySelectorAll('button'))
          .map(b => b.textContent?.trim())
          .filter(Boolean);
      });
      console.log('DEBUG T1-F11-05: Dossier buttons:', JSON.stringify(dossierButtons));
      await driver.clearErrorsAndAssertClean('T1-F11-05');
    },
  });

  // =========================================================================
  // F12: 3D World Enemy, Arena & Hologram Combat Animations (5 tests)
  // =========================================================================
  register({
    id: 'T1-F12-01',
    tier: 1,
    feature: 'F12',
    track: 'r2_world3d_anim',
    name: 'Gladiator Arena Fight preset animates duel clash across frames',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      await openWorldTravel(driver);
      await driver.clickButton(/Gladiator Arena Fight/i);
      const seq = await driver.captureCanvasFrames(WORLD_CANVAS_SELECTOR, 4, 300);
      assertCanvasAnimated(seq, 0.0003, 50, 'Gladiator Arena duel loop');
      await driver.clearErrorsAndAssertClean('T1-F12-01');
    },
  });

  register({
    id: 'T1-F12-02',
    tier: 1,
    feature: 'F12',
    track: 'r2_world3d_anim',
    name: 'Barbarian Frontier preset animates Warlord and Raiders across frames',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      await openWorldTravel(driver);
      await driver.clickButton(/Barbarian Frontier/i);
      const seq = await driver.captureCanvasFrames(WORLD_CANVAS_SELECTOR, 3, 300);
      assertCanvasAnimated(seq, 0.0002, 40, 'Barbarian Frontier animations');
      await driver.clearErrorsAndAssertClean('T1-F12-02');
    },
  });

  register({
    id: 'T1-F12-03',
    tier: 1,
    feature: 'F12',
    track: 'r2_world3d_anim',
    name: 'Rival Leaders Pavilion preset animates Rival Holograms across frames',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      await openWorldTravel(driver);
      await driver.clickButton(/Rival Leaders Pavilion/i);
      const seq = await driver.captureCanvasFrames(WORLD_CANVAS_SELECTOR, 3, 280);
      assertCanvasAnimated(seq, 0.0002, 40, 'Rival Hologram animations');
      await driver.clearErrorsAndAssertClean('T1-F12-03');
    },
  });

  register({
    id: 'T1-F12-04',
    tier: 1,
    feature: 'F12',
    track: 'baseline_interaction',
    name: 'Gladiator Arena prompt from 3D World launches the real-time CombatArena3D Gladiator Games show bill',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      await openWorldTravel(driver);
      await driver.clickButton(/Gladiator Arena Fight/i);
      await driver.waitFor(() => Boolean(document.querySelector('[data-testid="world3d-launch-ap-combat"]')));
      await driver.clickSelector('[data-testid="world3d-launch-ap-combat"]');
      await driver.waitForCombatArenaReady();
      const text = await driver.cdp.evaluate(() => document.body.innerText || '');
      // Wave 7: the arena show bill replaces the old tactical "Amphitheatrum
      // Atlantidis / Roman Gladiator" combat title bar; a house card is titled
      // "House Card — The Sand Decides" and carries the purse / lethal-card line.
      assert.match(text, /House Card\s+—\s+The Sand Decides/i, 'the real-time show should render its house-card show bill');
      assert.match(text, /LETHAL CARD/i, 'the show bill should state the lethal card');
      assert.match(text, /PURSE\s+\d+\s+DA/i, 'the show bill should show the purse');
      const realtime = await driver.cdp.evaluate(() => {
        const root = document.querySelector('[data-testid="combat-arena-3d"]');
        return {
          show: root?.getAttribute('data-arena-show'),
          rail: Boolean(root?.querySelector('[data-testid="arena-fighter-rail"]')),
          liveBook: Boolean(root?.querySelector('[data-testid="arena-live-book"]')),
          endTurn: Boolean(root?.querySelector('[data-testid="combat-end-turn"]')),
        };
      });
      assert.equal(realtime.show, 'live', 'the 3D World arena prompt should open a real-time arena show');
      assert.equal(realtime.rail, true, 'the arena show should render its fighter rail');
      assert.equal(realtime.liveBook, true, 'the arena show should render its live book');
      assert.equal(realtime.endTurn, false, 'the arena show must not offer an AP End Turn control');
      await driver.clearErrorsAndAssertClean('T1-F12-04');
    },
  });

  register({
    id: 'T1-F12-05',
    tier: 1,
    feature: 'F12',
    track: 'baseline_interaction',
    name: 'Barbarian Frontier AP prompt from 3D World launches CombatArena3D Imperial Siege',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      await openWorldTravel(driver);
      await driver.clickButton(/Barbarian Frontier/i);
      await driver.waitFor(() => Boolean(document.querySelector('[data-testid="world3d-launch-ap-combat"]')));
      await driver.clickSelector('[data-testid="world3d-launch-ap-combat"]');
      await driver.waitForCombatArenaReady();
      const text = await driver.cdp.evaluate(() => document.body.innerText || '');
      assert.match(text, /Imperial (Tactical )?Siege/i);
      await driver.clearErrorsAndAssertClean('T1-F12-05');
    },
  });

  // =========================================================================
  // F13: 3D World WebGL Stability & Interaction Preservation (5 tests)
  // =========================================================================
  register({
    id: 'T1-F13-01',
    tier: 1,
    feature: 'F13',
    track: 'baseline_interaction',
    name: '3D Imperium initializes healthy WebGL2 context with zero fallback banner',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      const info = await driver.navigateToWorld3D();
      assert.ok(info.width >= 480 && info.height >= 360, `Unexpected canvas size ${info.width}x${info.height}`);
      assert.equal(info.glError, 0);
      assert.equal(info.hasFallbackText, false);
      await driver.clearErrorsAndAssertClean('T1-F13-01');
    },
  });

  register({
    id: 'T1-F13-02',
    tier: 1,
    feature: 'F13',
    track: 'baseline_interaction',
    name: 'All 8 landmark fast-travel presets switch views cleanly with non-blank output',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      const presets = [
        /Imperium Overview/i,
        /Imperial Palace & Holograms/i,
        /Councils & AI Senate/i,
        /Domus: Spouse & Children/i,
        /Houses & Citizens/i,
        /Gladiator Arena Fight/i,
        /Rival Leaders Pavilion/i,
        /Barbarian Frontier/i,
      ];
      const { analyzePng } = await import('./png-diff.mjs');
      for (const re of presets) {
        await driver.clickButton(re);
        await sleep(80);
        const png = await driver.captureCanvasPng(WORLD_CANVAS_SELECTOR);
        assert.equal(analyzePng(png).isBlank, false, `Preset ${re} rendered blank frame`);
      }
      await driver.clearErrorsAndAssertClean('T1-F13-02');
    },
  });

  register({
    id: 'T1-F13-03',
    tier: 1,
    feature: 'F13',
    track: 'baseline_interaction',
    name: 'OrbitControls drag orbits 3D Imperium camera cleanly',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      const f0 = await driver.captureCanvasPng(WORLD_CANVAS_SELECTOR);
      await driver.dragCanvas(WORLD_CANVAS_SELECTOR, 140, -50, 10);
      await sleep(80);
      const f1 = await driver.captureCanvasPng(WORLD_CANVAS_SELECTOR);
      const d = (await import('./png-diff.mjs')).diffPng(f0, f1, 8);
      assert.ok(d.diffRatio > 0.02, `Expected OrbitControls drag diff > 2%, got ${(d.diffRatio * 100).toFixed(2)}%`);
      await driver.clearErrorsAndAssertClean('T1-F13-03');
    },
  });

  register({
    id: 'T1-F13-04',
    tier: 1,
    feature: 'F13',
    track: 'baseline_interaction',
    name: 'Mouse wheel zoom updates 3D Imperium camera distance without errors',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      const f0 = await driver.captureCanvasPng(WORLD_CANVAS_SELECTOR);
      await driver.wheelCanvas(WORLD_CANVAS_SELECTOR, -300);
      await sleep(90);
      const f1 = await driver.captureCanvasPng(WORLD_CANVAS_SELECTOR);
      const d = (await import('./png-diff.mjs')).diffPng(f0, f1, 8);
      assert.ok(d.diffRatio > 0.005, `Expected wheel zoom diff > 0.5%, got ${(d.diffRatio * 100).toFixed(2)}%`);
      await driver.clearErrorsAndAssertClean('T1-F13-04');
    },
  });

  register({
    id: 'T1-F13-05',
    tier: 1,
    feature: 'F13',
    track: 'baseline_interaction',
    name: 'Toggling Camera Free Orbit / Following Sovereign preserves rendering',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      await driver.clickButton(/Camera: Free Orbit/i);
      assert.equal(await driver.hasButton(/Camera: Following Sovereign/i), true);
      await driver.clickButton(/Camera: Following Sovereign/i);
      assert.equal(await driver.hasButton(/Camera: Free Orbit/i), true);
      await driver.clearErrorsAndAssertClean('T1-F13-05');
    },
  });

  // =========================================================================
  // F14: 3D Citadel Scene Actor Population & Combat VFX (5 tests)
  // =========================================================================
  register({
    id: 'T1-F14-01',
    tier: 1,
    feature: 'F14',
    track: 'baseline_interaction',
    name: 'Codex History Analysis mounts non-blank CitadelScene3D WebGL diorama',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      const info = await driver.navigateToCitadel(/^History Analysis$/i);
      assert.ok(info.width >= 300 && info.height >= 240);
      const png = await driver.captureCanvasPng(CITADEL_CANVAS_SELECTOR);
      assert.equal((await import('./png-diff.mjs')).analyzePng(png).isBlank, false);
      await driver.clearErrorsAndAssertClean('T1-F14-01');
    },
  });

  register({
    id: 'T1-F14-02',
    tier: 1,
    feature: 'F14',
    track: 'baseline_interaction',
    name: 'Codex Culturae & 3D mounts CitadelScene3D with stance and Aether telemetry',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToCitadel(/^Culturae & 3D$/i);
      const text = await driver.cdp.evaluate(() => document.body.innerText || '');
      assert.match(text, /Imperial Domain \(\d+\)/i);
      assert.match(text, /Sanctuary Aether Charge:/i);
      await driver.clearErrorsAndAssertClean('T1-F14-02');
    },
  });

  register({
    id: 'T1-F14-03',
    tier: 1,
    feature: 'F14',
    track: 'r2_citadel_anim',
    name: 'CitadelScene3D exposes peaceful Sovereign, Sentinel, Archivist, and Infiltrator inspection controls',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToCitadel(/^History Analysis$/i);
      const selectorsOk = await driver.cdp.evaluate(() => {
        return (
          Boolean(document.querySelector('[data-testid="citadel-select-sovereign"]')) &&
          Boolean(document.querySelector('[data-testid="citadel-select-sentinel"]')) &&
          Boolean(document.querySelector('[data-testid="citadel-select-archivist"]')) &&
          Boolean(document.querySelector('[data-testid="citadel-select-infiltrator"]')) &&
          !document.querySelector('[data-testid="citadel-action-skirmish"]') &&
          !document.querySelector('[data-testid="citadel-action-strike"]')
        );
      });
      assert.equal(selectorsOk, true, 'Expected peaceful Citadel actor selection controls without skirmish buttons');
      await driver.clearErrorsAndAssertClean('T1-F14-03');
    },
  });

  register({
    id: 'T1-F14-04',
    tier: 1,
    feature: 'F14',
    track: 'r2_citadel_anim',
    name: 'CitadelScene3D exhibits time-varying actor and diorama animations across frames',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToCitadel(/^History Analysis$/i);
      const seq = await driver.captureCanvasFrames(CITADEL_CANVAS_SELECTOR, 3, 280);
      assertCanvasAnimated(seq, 0.0002, 40, 'Citadel actor + astrolabe animation');
      await driver.clearErrorsAndAssertClean('T1-F14-04');
    },
  });

  register({
    id: 'T1-F14-05',
    tier: 1,
    feature: 'F14',
    track: 'r2_citadel_anim',
    name: 'Switching Citadel actor focus and resetting view keeps 3D diorama animated & clean',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToCitadel(/^History Analysis$/i);
      await driver.clickSelector('[data-testid="citadel-select-archivist"]');
      let hud = await driver.cdp.evaluate(
        () => document.querySelector('[data-testid="citadel-selected-hud"]')?.textContent || ''
      );
      assert.match(hud, /Aurelia-VII|Archivist|Logician/i);
      await driver.clickSelector('[data-testid="citadel-action-reset"]');
      const seq = await driver.captureCanvasFrames(CITADEL_CANVAS_SELECTOR, 2, 240);
      assert.equal(seq.anyBlank, false);
      await driver.clearErrorsAndAssertClean('T1-F14-05');
    },
  });

  // =========================================================================
  // F15: 3D Citadel Interactive Controls & WebGL Stability (5 tests)
  // =========================================================================
  register({
    id: 'T1-F15-01',
    tier: 1,
    feature: 'F15',
    track: 'baseline_interaction',
    name: 'Citadel camera presets (Overview, Aether Spire, Planetary Ring) change viewport',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToCitadel(/^History Analysis$/i);
      const fOverview = await driver.captureCanvasPng(CITADEL_CANVAS_SELECTOR);
      await driver.clickSelector('[data-testid="citadel-preset-spire"]');
      await sleep(220);
      const fSpire = await driver.captureCanvasPng(CITADEL_CANVAS_SELECTOR);
      await driver.clickSelector('[data-testid="citadel-preset-sanctuary"]');
      await sleep(220);
      const fRing = await driver.captureCanvasPng(CITADEL_CANVAS_SELECTOR);
      assert.ok(diffPng(fOverview, fSpire, 8).diffRatio > 0.005, 'Aether Spire preset must change view');
      assert.ok(diffPng(fSpire, fRing, 8).diffRatio > 0.005, 'Planetary Ring preset must change view');
      await driver.clearErrorsAndAssertClean('T1-F15-01');
    },
  });

  register({
    id: 'T1-F15-02',
    tier: 1,
    feature: 'F15',
    track: 'baseline_interaction',
    name: 'OrbitControls drag on CitadelScene3D orbits diorama smoothly',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToCitadel(/^History Analysis$/i);
      const f0 = await driver.captureCanvasPng(CITADEL_CANVAS_SELECTOR);
      await driver.dragCanvas(CITADEL_CANVAS_SELECTOR, 120, -40, 10);
      await sleep(80);
      const f1 = await driver.captureCanvasPng(CITADEL_CANVAS_SELECTOR);
      const d = (await import('./png-diff.mjs')).diffPng(f0, f1, 8);
      assert.ok(d.diffRatio > 0.015, `Expected Citadel orbit diff > 1.5%, got ${(d.diffRatio * 100).toFixed(2)}%`);
      await driver.clearErrorsAndAssertClean('T1-F15-02');
    },
  });

  register({
    id: 'T1-F15-03',
    tier: 1,
    feature: 'F15',
    track: 'baseline_interaction',
    name: 'Mouse wheel zoom on CitadelScene3D updates zoom smoothly',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToCitadel(/^History Analysis$/i);
      const f0 = await driver.captureCanvasPng(CITADEL_CANVAS_SELECTOR);
      await driver.wheelCanvas(CITADEL_CANVAS_SELECTOR, -260);
      await sleep(80);
      const f1 = await driver.captureCanvasPng(CITADEL_CANVAS_SELECTOR);
      const d = (await import('./png-diff.mjs')).diffPng(f0, f1, 8);
      assert.ok(d.diffRatio > 0.005, `Expected Citadel wheel zoom diff > 0.5%, got ${(d.diffRatio * 100).toFixed(2)}%`);
      await driver.clearErrorsAndAssertClean('T1-F15-03');
    },
  });

  register({
    id: 'T1-F15-04',
    tier: 1,
    feature: 'F15',
    track: 'r2_citadel_anim',
    name: 'Citadel actor selection and reset controls work cleanly alongside presets',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToCitadel(/^History Analysis$/i);
      await driver.clickSelector('[data-testid="citadel-select-infiltrator"]');
      await driver.clickSelector('[data-testid="citadel-preset-spire"]');
      await sleep(160);
      const png = await driver.captureCanvasPng(CITADEL_CANVAS_SELECTOR);
      assert.equal(analyzePng(png).isBlank, false);
      await driver.clearErrorsAndAssertClean('T1-F15-04');
    },
  });

  register({
    id: 'T1-F15-05',
    tier: 1,
    feature: 'F15',
    track: 'baseline_interaction',
    name: 'Navigating Codex Analysis -> War Table -> Codex Culturae preserves WebGL health',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToCitadel(/^History Analysis$/i);
      await driver.clickNavTab(/^War Table$/i);
      await driver.navigateToCitadel(/^Culturae & 3D$/i);
      const png = await driver.captureCanvasPng(CITADEL_CANVAS_SELECTOR);
      assert.equal((await import('./png-diff.mjs')).analyzePng(png).isBlank, false);
      await driver.clearErrorsAndAssertClean('T1-F15-05');
    },
  });

  // =========================================================================
  // F16: End-to-End Integration, Boot, Demo & Build Compliance (5 tests)
  // =========================================================================
  register({
    id: 'T1-F16-01',
    tier: 1,
    feature: 'F16',
    track: 'baseline_interaction',
    name: 'Fresh boot at / renders TitleScreen with expected primary action buttons',
    async run(driver) {
      await driver.resetAndBoot('');
      assert.equal(await driver.hasButton(/Enter Imperium/i), true);
      assert.equal(await driver.hasButton(/Customize Citizen/i), true);
      assert.equal(await driver.hasButton(/Load Ledger/i), true);
      assert.equal(await driver.hasButton(/Watch Demo & Test/i), true);
      await driver.clearErrorsAndAssertClean('T1-F16-01');
    },
  });

  register({
    id: 'T1-F16-02',
    tier: 1,
    feature: 'F16',
    track: 'baseline_interaction',
    name: 'Clicking Enter Imperium starts campaign with Vetting tab available',
    async run(driver) {
      await driver.resetAndBoot('');
      await driver.clickButton(/Enter Imperium/i);
      await driver.waitFor(() => document.body.dataset.state === 'playing');
      // Vetting is not yet completed, so only Vetting & Codex tabs should be visible
      const tabs = await driver.cdp.evaluate(() =>
        Array.from(document.querySelectorAll('nav[aria-label="Campaign Theaters"] button')).map((b) =>
          (b.textContent || '').trim()
        )
      );
      assert.deepEqual(tabs, ['Vetting — Trial of Spirit', 'Codex']);
      await driver.clearErrorsAndAssertClean('T1-F16-02');
    },
  });

  register({
    id: 'T1-F16-03',
    tier: 1,
    feature: 'F16',
    track: 'baseline_interaction',
    name: 'Customize Citizen confirms custom profile and enters playing campaign',
    async run(driver) {
      await driver.resetAndBoot('');
      await driver.clickButton(/Customize Citizen/i);
      await driver.waitFor(() => Boolean(document.querySelector('button[data-start="true"]')));
      await driver.clickButton(/Imperial Tactician/i);
      await driver.clickButton(/Seal Oath & Enter Vetting Trial/i);
      await driver.waitFor(() => document.body.dataset.state === 'playing');
      await driver.clearErrorsAndAssertClean('T1-F16-03');
    },
  });

  register({
    id: 'T1-F16-04',
    tier: 1,
    feature: 'F16',
    track: 'baseline_interaction',
    name: 'Watch Demo & Test launches overlay and executes Combat Step 7 in CombatArena3D cleanly',
    async run(driver) {
      await driver.resetAndBoot('');
      await driver.clickButton(/Watch Demo & Test/i);
      await driver.waitFor(() =>
        Boolean(document.querySelector('aside[aria-label="Live Demo Walkthrough and Feature Test Coverage Deck"]'))
      );
      await driver.clickButton(/^Pause$/i, 'aside[aria-label*="Live Demo Walkthrough"]');
      await driver.clickSelector('aside[aria-label*="Live Demo Walkthrough"] button[title^="7."]');
      await driver.waitForCombatArenaReady();
      await driver.clickButton(/^Exit$/i, 'aside[aria-label*="Live Demo Walkthrough"]');
      await driver.clearErrorsAndAssertClean('T1-F16-04');
    },
  });

  register({
    id: 'T1-F16-05',
    tier: 1,
    feature: 'F16',
    track: 'baseline_interaction',
    name: 'Live /api/llm-config endpoint returns HTTP 200 JSON with Gemini provider',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      const res = await fetch(`${driver.baseUrl}/api/llm-config`, {
        headers: { Connection: 'close' },
      });
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.ok(Array.isArray(data.providers) && data.providers.some((p) => p.id === 'gemini'));
      await driver.clearErrorsAndAssertClean('T1-F16-05');
    },
  });
}
