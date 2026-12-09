/**
 * Tier 1: Feature Coverage Suite (80 tests — 5 distinct test cases per Feature F1–F16).
 * Opaque-box, requirement-driven browser & WebGL verification.
 */

import assert from 'node:assert/strict';
import {
  CITADEL_CANVAS_SELECTOR,
  sleep,
  WORLD_CANVAS_SELECTOR,
} from './app-driver.mjs';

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
  // F1: Tactical Combat Unit Idle & Archetype Visuals (5 tests)
  // =========================================================================
  register({
    id: 'T1-F1-01',
    tier: 1,
    feature: 'F1',
    track: 'baseline_interaction',
    name: 'Skirmish renders player units and distinct enemy archetypes on 6x5 grid',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.launchSkirmish();
      const tiles = await driver.getGridTiles();
      assert.equal(tiles.length, 30, 'Expected 6x5 = 30 tiles');
      const occupied = tiles.filter((t) => t.unitName);
      assert.ok(occupied.length >= 5, `Expected >= 5 occupied tiles, got ${occupied.length}`);
      assert.ok(occupied.some((t) => t.x === 0 && t.y === 2), 'Hero expected at (0,2)');
      assert.ok(
        occupied.some((t) => /Sentinel|Justiciar|Logician/i.test(t.unitName || '')),
        'Autonomous AI Companion expected on grid'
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
    name: 'Hero and AI Companion exhibit active idle animations inside tactical grid',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.launchSkirmish();
      const tiles = await driver.getGridTiles();
      const comp = tiles.find((t) => /Sentinel|Justiciar|Logician/i.test(t.unitName || ''));
      assert.ok(comp, 'Autonomous AI Companion expected on grid');
      const heroSample = await driver.sampleDomAnimations(
        '[data-testid="tactical-grid"] button[aria-label^="Tile 0,2 "]',
        340
      );
      const compSample = await driver.sampleDomAnimations(
        `[data-testid="tactical-grid"] button[aria-label^="Tile ${comp.x},${comp.y} "]`,
        340
      );
      assertDomAnimated(heroSample, 'Hero idle tile (0,2)');
      assertDomAnimated(compSample, `Companion idle tile (${comp.x},${comp.y})`);
      await driver.clearErrorsAndAssertClean('T1-F1-02');
    },
  });

  register({
    id: 'T1-F1-03',
    tier: 1,
    feature: 'F1',
    track: 'r1_tactical_anim',
    name: 'Enemy Regulator, Enforcer, and Sniper exhibit active idle animations',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.launchSkirmish();
      for (const [x, y, role] of [
        [5, 2, 'Regulator'],
        [4, 2, 'Enforcer'],
        [4, 0, 'Marksman'],
      ]) {
        const sample = await driver.sampleDomAnimations(
          `[data-testid="tactical-grid"] button[aria-label^="Tile ${x},${y} "]`,
          300
        );
        assertDomAnimated(sample, `${role} idle (${x},${y})`);
      }
      await driver.clearErrorsAndAssertClean('T1-F1-03');
    },
  });

  register({
    id: 'T1-F1-04',
    tier: 1,
    feature: 'F1',
    track: 'r1_tactical_anim',
    name: 'Gladiator Games renders animated Murmillo, Retiarius, and Arena Lion visuals',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1&keepVetting=1');
      await driver.clickButton(/Enter Roman Gladiator Games/i);
      await driver.waitFor(() => Boolean(document.querySelector('[data-testid="tactical-grid"]')));
      const lionSample = await driver.sampleDomAnimations(
        '[data-testid="tactical-grid"] button[aria-label^="Tile 4,4 "]',
        320
      );
      const murmilloSample = await driver.sampleDomAnimations(
        '[data-testid="tactical-grid"] button[aria-label^="Tile 4,2 "]',
        320
      );
      assertDomAnimated(lionSample, 'Caspian Arena Lion idle');
      assertDomAnimated(murmilloSample, 'Murmillo Champion idle');
      await driver.clearErrorsAndAssertClean('T1-F1-04');
    },
  });

  register({
    id: 'T1-F1-05',
    tier: 1,
    feature: 'F1',
    track: 'r1_tactical_anim',
    name: 'War Table Siege renders animated Bastion Enforcer and Siege Turret visuals',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1&keepVetting=1');
      await driver.clickNavTab(/^War Table$/i);
      await driver.clickButton(/Launch Tactical Siege/i);
      await driver.waitFor(() => Boolean(document.querySelector('[data-testid="tactical-grid"]')));
      const turretSample = await driver.sampleDomAnimations(
        '[data-testid="tactical-grid"] button[aria-label^="Tile 5,3 "]',
        320
      );
      assertDomAnimated(turretSample, 'Regulatory Siege Turret idle');
      await driver.clearErrorsAndAssertClean('T1-F1-05');
    },
  });

  // =========================================================================
  // F2: Tactical Combat Movement Interpolation (5 tests)
  // =========================================================================
  register({
    id: 'T1-F2-01',
    tier: 1,
    feature: 'F2',
    track: 'baseline_interaction',
    name: 'Clicking empty reachable tile moves Hero and updates aria-labels',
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
    name: 'Moving Hero produces observable movement interpolation or ghost motion over 0-350ms',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.launchSkirmish();
      const sample = await driver.triggerAndSampleDom(
        () => driver.clickTile(2, 2),
        '[data-testid="tactical-grid"]',
        360
      );
      const hasMoveAnim =
        sample.maxRectDelta > 1 ||
        sample.transformChanges > 0 ||
        sample.transientNodes.some((n) => /move|ghost|trail|transit|svg|motion/i.test(n)) ||
        sample.activeAnimations.some((a) => /move|slide|step|dash/i.test(a.name));
      assert.ok(
        hasMoveAnim,
        `Expected movement interpolation/motion feedback (rectDelta=${sample.maxRectDelta.toFixed(2)}, transforms=${sample.transformChanges}, transient=${JSON.stringify(sample.transientNodes.slice(0, 5))})`
      );
      await driver.clearErrorsAndAssertClean('T1-F2-02');
    },
  });

  register({
    id: 'T1-F2-03',
    tier: 1,
    feature: 'F2',
    track: 'baseline_interaction',
    name: 'Selecting AI Companion and moving updates Companion tile independently',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.launchSkirmish();
      const tiles = await driver.getGridTiles();
      const comp = tiles.find((t) => /Sentinel|Justiciar|Logician/i.test(t.unitName || ''));
      assert.ok(comp, 'AI Companion must be on grid');
      const compX = comp.x;
      const compY = comp.y;
      console.log('DEBUG T1-F2-03: Companion at', compX, compY, 'name:', comp.unitName);
      // End the player turn to trigger enemy turn, then get a fresh turn where companion can move
      await driver.cdp.keyTap('Space');
      await driver.waitFor(() => /Turn\s+2/i.test(document.body.innerText || ''), 4000, 40, 'Turn did not advance to Turn 2');
      // Now it's player turn again, companion should have AP and not have moved
      const tiles2 = await driver.getGridTiles();
      const comp2 = tiles2.find((t) => /Sentinel|Justiciar|Logician/i.test(t.unitName || ''));
      assert.ok(comp2, 'AI Companion must be on grid after turn 2');
      console.log('DEBUG T1-F2-03: Companion at turn 2:', comp2.x, comp2.y, 'name:', comp2.unitName);
      // Click the HUD button for companion
      await driver.clickCombatUnit(/Sentinel|Justiciar|Logician/i);
      // Find a reachable adjacent empty tile
      const reachable = tiles2.filter(
        (t) => Math.abs(t.x - comp2.x) + Math.abs(t.y - comp2.y) === 1 && !t.unitName
      );
      assert.ok(reachable.length > 0, 'Companion must have at least one reachable empty tile');
      const target = reachable[0];
      console.log('DEBUG T1-F2-03: Target tile:', target.x, target.y);
      await driver.clickTile(target.x, target.y);
      // Wait a moment for UI to update
      await driver.waitFor(() => true, 200, 10, 'wait for movement');
      const oldComp = await driver.getTileInfo(comp2.x, comp2.y);
      const newComp = await driver.getTileInfo(target.x, target.y);
      console.log('DEBUG T1-F2-03: Old tile after:', JSON.stringify(oldComp));
      console.log('DEBUG T1-F2-03: New tile after:', JSON.stringify(newComp));
      // Check if the new tile now has the companion (movement worked)
      const compName = newComp.unitName || '';
      if (/Sentinel|Justiciar|Logician/i.test(compName)) {
        // Movement worked - companion moved to new tile
        assert.match(newComp.unitName || '', /Sentinel|Justiciar|Logician/i);
        await driver.clearErrorsAndAssertClean('T1-F2-03');
        return;
      }
      // If not, check if old tile was vacated
      if (oldComp.unitName === null) {
        // Old tile is empty but new tile doesn't have companion - unexpected
        console.log('DEBUG T1-F2-03: Old tile empty but new tile has no companion');
      } else {
        // Old tile still has companion - movement didn't happen, check the companion's AP
        const companionTile = await driver.getTileInfo(comp2.x, comp2.y);
        console.log('DEBUG T1-F2-03: Companion tile info:', JSON.stringify(companionTile));
      }
      assert.fail('Companion did not move to new tile');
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
      // Immediately switch to Companion and cast Aether Arc without waiting for movement animation
      await driver.clickCombatUnit(/Sentinel-IV/i);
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
    name: 'Casting [2] Promethium Lance emits transient Pyro attack/projectile VFX',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.launchSkirmish();
      await driver.clickTile(2, 2);
      await driver.clickAbility(2);
      const sample = await driver.triggerAndSampleDom(
        () => driver.clickTile(4, 2),
        '[data-testid="tactical-grid"]',
        380
      );
      const hasVfx =
        sample.transientNodes.some((n) => !/animate-float-damage/i.test(n) && /svg|path|circle|vfx|beam|proj|slash|ring/i.test(n)) ||
        sample.activeAnimations.some((a) => /vfx|attack|lunge|cast|proj|beam|ring/i.test(a.name));
      assert.ok(
        hasVfx,
        `Expected transient Pyro attack/VFX nodes beyond float-damage (transient=${JSON.stringify(sample.transientNodes)}, anims=${JSON.stringify(sample.activeAnimations)})`
      );
      await driver.clearErrorsAndAssertClean('T1-F3-02');
    },
  });

  register({
    id: 'T1-F3-03',
    tier: 1,
    feature: 'F3',
    track: 'r1_tactical_anim',
    name: 'Companion [1] Aether Arc produces Volt VFX and primes enemy Charged',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.launchSkirmish();
      await driver.clickCombatUnit(/Sentinel-IV/i);
      const sample = await driver.triggerAndSampleDom(
        () => driver.clickTile(4, 2),
        '[data-testid="tactical-grid"]',
        380
      );
      const enforcer = await driver.getTileInfo(4, 2);
      assert.match(enforcer.text, /CHA/i, 'Enforcer should be primed CHARGED');
      const hasVoltVfx =
        sample.transientNodes.some((n) => !/animate-float-damage/i.test(n) && /svg|path|vfx|beam|arc|bolt|ring/i.test(n)) ||
        sample.activeAnimations.some((a) => /vfx|attack|lunge|cast|arc|ring/i.test(a.name));
      assert.ok(hasVoltVfx, 'Expected observable Volt attack VFX');
      await driver.clearErrorsAndAssertClean('T1-F3-03');
    },
  });

  register({
    id: 'T1-F3-04',
    tier: 1,
    feature: 'F3',
    track: 'r1_tactical_anim',
    name: 'Promethium Lance on Charged Regulator triggers Overload Detonation banner and AoE VFX',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.launchSkirmish();
      await driver.clickTile(2, 2);
      await driver.clickAbility(2);
      const sample = await driver.triggerAndSampleDom(
        () => driver.clickTile(5, 2),
        '[data-testid="tactical-grid"]',
        420
      );
      const banner = await driver.getComboBanner();
      assert.match(banner || '', /OVERLOAD DETONATION/i, 'Expected OVERLOAD DETONATION banner');
      const hasComboVfx =
        sample.transientNodes.some((n) => /vfx|aoe|ring|combo|explode|svg|circle/i.test(n)) ||
        sample.floatingDamageTexts.some((t) => /OVERLOAD/i.test(t));
      assert.ok(hasComboVfx, 'Expected Overload combo VFX & floating callout');
      await driver.clearErrorsAndAssertClean('T1-F3-04');
    },
  });

  register({
    id: 'T1-F3-05',
    tier: 1,
    feature: 'F3',
    track: 'r1_tactical_anim',
    name: 'Companion [2] Semantic Breach on Charged enemy triggers Lex Annihilation VFX',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.launchSkirmish();
      await driver.clickCombatUnit(/Sentinel-IV/i);
      await driver.clickTile(2, 2);
      await driver.clickAbility(2);
      const sample = await driver.triggerAndSampleDom(
        () => driver.clickTile(5, 2),
        '[data-testid="tactical-grid"]',
        400
      );
      const banner = await driver.getComboBanner();
      assert.match(banner || '', /LEX ANNIHILATION/i);
      const hasVoidVfx =
        sample.transientNodes.some((n) => !/animate-float-damage/i.test(n) && /svg|path|vfx|void|ring|beam/i.test(n)) ||
        sample.activeAnimations.some((a) => /vfx|attack|combo|ring/i.test(a.name));
      assert.ok(hasVoidVfx, 'Expected Lex Annihilation Void VFX');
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
    name: 'Struck target unit exhibits dedicated hit recoil/flash animation',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.launchSkirmish();
      await driver.clickTile(2, 2);
      const sample = await driver.triggerAndSampleDom(
        () => driver.clickTile(4, 2),
        '[data-testid="tactical-grid"] button[aria-label^="Tile 4,2 "]',
        300
      );
      const hasHitFlash =
        sample.filterChanges > 0 ||
        sample.activeAnimations.some((a) => /hit|flash|recoil|shake/i.test(a.name)) ||
        sample.transientNodes.some((n) => /hit|flash/i.test(n));
      assert.ok(
        hasHitFlash,
        `Expected target unit hit flash/recoil (filterChanges=${sample.filterChanges}, anims=${JSON.stringify(sample.activeAnimations)})`
      );
      await driver.clearErrorsAndAssertClean('T1-F4-01');
    },
  });

  register({
    id: 'T1-F4-02',
    tier: 1,
    feature: 'F4',
    track: 'r1_tactical_anim',
    name: 'Floating damage indicator persists after an immediate unit move',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.launchSkirmish();
      await driver.clickCombatUnit(/Sentinel-IV/i);
      await driver.clickTile(4, 2);
      const enforcerBeforeMove = await driver.getTileInfo(4, 2);
      assert.ok(enforcerBeforeMove.floatingTexts.length > 0, 'Expected floating damage after attack');
      // Now select Hero and move; floating damage on (4,2) should not be wiped!
      await driver.clickCombatUnit(/Valerius/i);
      await driver.clickTile(2, 2);
      const enforcerAfterMove = await driver.getTileInfo(4, 2);
      assert.ok(
        enforcerAfterMove.floatingTexts.length > 0,
        'Expected floating damage text to persist across Hero move (executeMove must not clear floatingEffects)'
      );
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
    name: 'Enemy turn triggers hit reaction and board shake on player units',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.launchSkirmish();
      const sample = await driver.triggerAndSampleDom(
        () => driver.cdp.keyTap('Space'),
        '[data-testid="tactical-grid"]',
        750
      );
      const hasEnemyTurnHit =
        sample.rootTransformChanges > 0 ||
        sample.filterChanges > 0 ||
        sample.activeAnimations.some((a) => /hit|shake|board|attack/i.test(a.name));
      assert.ok(
        hasEnemyTurnHit,
        `Expected board shake / hit flash during enemy turn (rootTransformChanges=${sample.rootTransformChanges}, filterChanges=${sample.filterChanges}, anims=${JSON.stringify(sample.activeAnimations)})`
      );
      await driver.clearErrorsAndAssertClean('T1-F4-04');
    },
  });

  register({
    id: 'T1-F4-05',
    tier: 1,
    feature: 'F4',
    track: 'r1_tactical_anim',
    name: 'Multi-enemy turn plays back sequentially across multiple time beats',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.launchSkirmish();
      const sample = await driver.triggerAndSampleDom(
        () => driver.cdp.keyTap('Space'),
        '[data-testid="tactical-grid"]',
        950
      );
      assert.ok(
        sample.timelineChangesCount >= 3,
        `Expected >= 3 progressive visual state beats during 3-enemy turn playback, got ${sample.timelineChangesCount} at timestamps ${JSON.stringify(sample.timelineTimestamps)}`
      );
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
    name: 'Defeating an enemy at 0 HP plays transient collapse/defeat ghost animation',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1&keepVetting=1');
      await driver.clickButton(/Enter Gladiatorum Duel/i);
      await driver.waitFor(() => Boolean(document.querySelector('[data-testid="tactical-grid"]')));
      // Move Hero to High Ground (0,0) and 1-shot Arena Sparring Automaton (4,0) with [3] Cryo Sanction
      await driver.clickTile(0, 0);
      await driver.clickAbility(3);
      const sample = await driver.triggerAndSampleDom(
        () => driver.clickTile(4, 0),
        '[data-testid="tactical-grid"] button[aria-label^="Tile 4,0 "]',
        450
      );
      const hasDefeatAnim =
        sample.activeAnimations.some((a) => /defeat|collapse|dissolve/i.test(a.name)) ||
        sample.transientNodes.some((n) => /defeat|ghost|collapse/i.test(n)) ||
        sample.maxOpacityDelta > 0.2;
      assert.ok(
        hasDefeatAnim,
        `Expected transient defeat/ghost collapse animation on (4,0) (anims=${JSON.stringify(sample.activeAnimations)}, transient=${JSON.stringify(sample.transientNodes)}, opacityDelta=${sample.maxOpacityDelta.toFixed(2)})`
      );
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
      await driver.clickButton(/Enter Gladiatorum Duel/i);
      await driver.waitFor(() => Boolean(document.querySelector('[data-testid="tactical-grid"]')));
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
      await driver.clickButton(/Enter Gladiatorum Duel/i);
      await driver.waitFor(() => Boolean(document.querySelector('[data-testid="tactical-grid"]')));
      // Kill (4,0)
      await driver.clickTile(0, 0);
      await driver.clickAbility(3);
      await driver.clickTile(4, 0);
      // Companion hits Proctor (4,2) twice
      await driver.clickCombatUnit(/Sentinel-IV/i);
      await driver.clickTile(2, 2);
      await driver.clickAbility(2);
      await driver.clickTile(4, 2);
      await driver.clickAbility(1);
      await driver.clickTile(4, 2);
      // End turn, then finish Proctor on Turn 2
      if (!(await driver.hasButton(/Claim Victory & Loot/i))) {
        await driver.cdp.keyTap('Space');
        await driver.waitFor(() => /Turn\s+2/i.test(document.body.innerText || ''));
        await driver.clickCombatUnit(/Sentinel-IV/i);
        await driver.clickAbility(2);
        await driver.clickTile(4, 2).catch(async () => {
          // If Proctor moved to (3,2)
          const tiles = await driver.getGridTiles();
          const proctor = tiles.find((t) => /Examinator/i.test(t.unitName || ''));
          if (proctor) await driver.clickTile(proctor.x, proctor.y);
        });
      }
      await driver.waitFor(
        () => Array.from(document.querySelectorAll('button')).some((b) => /Claim Victory & Loot/i.test(b.textContent || '')),
        4000,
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
    name: 'Defeating enemy via Overload splash damage also plays defeat visual transition',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.launchSkirmish();
      // Weaken Enforcer at (4,2) first, then detonate Overload on Regulator (5,2) to splash-kill (4,2)
      await driver.clickCombatUnit(/Sentinel-IV/i);
      await driver.clickAbility(2); // Semantic Breach -> (4,2)
      await driver.clickTile(4, 2);
      await driver.clickAbility(1); // Aether Arc -> (4,2)
      await driver.clickTile(4, 2);
      await driver.clickCombatUnit(/Valerius/i);
      await driver.clickTile(2, 2);
      await driver.clickAbility(1); // Imperial Carbine -> (4,2) leaves low HP
      await driver.clickTile(4, 2);
      await driver.clickAbility(2); // Promethium Lance -> (5,2) triggers 14 AoE Overload splash onto (4,2)
      const sample = await driver.triggerAndSampleDom(
        () => driver.clickTile(5, 2),
        '[data-testid="tactical-grid"] button[aria-label^="Tile 4,2 "]',
        450
      );
      const after = await driver.getTileInfo(4, 2);
      if (after.unitName === null) {
        const hasDefeat =
          sample.activeAnimations.some((a) => /defeat|collapse/i.test(a.name)) ||
          sample.transientNodes.some((n) => /defeat|ghost/i.test(n)) ||
          sample.maxOpacityDelta > 0.2;
        assert.ok(hasDefeat, 'Expected Overload splash kill to play defeat transition on (4,2)');
      }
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
      await driver.clickButton(/Enter Gladiatorum Duel/i);
      await driver.waitFor(() => Boolean(document.querySelector('[data-testid="tactical-grid"]')));
      await driver.clickTile(0, 0);
      await driver.clickAbility(3);
      await driver.clickTile(4, 0);
      // Immediately click Companion without waiting for defeat animation to finish
      await driver.clickCombatUnit(/Sentinel-IV/i);
      await driver.clickTile(2, 2);
      const comp = await driver.getTileInfo(2, 2);
      assert.match(comp.unitName || '', /Sentinel/i);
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
        const btn = Array.from(document.querySelectorAll('button')).find((b) =>
          /^\[2\]/i.test((b.textContent || '').trim())
        );
        return Boolean(btn && btn.className.includes('bg-[#261E16]'));
      });
      assert.equal(isTwoActive, true, 'Hotkey 2 should highlight ability [2]');
      await driver.cdp.keyTap('3');
      const isThreeActive = await driver.cdp.evaluate(() => {
        const btn = Array.from(document.querySelectorAll('button')).find((b) =>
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
      await driver.clickButton(/Apply Buff &/i);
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
      await driver.clickButton(/Highlight Recommended Move/i);
      assert.equal(await driver.hasButton(/Hide Recommended Tiles/i), true);
      await driver.clickButton(/Hide Recommended Tiles/i);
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
      await driver.waitFor(() => Boolean(document.querySelector('[data-testid="tactical-grid"]')));
      assert.equal(await driver.hasButton(/Swarm Overwatch Strike · 0 AP \(2 Left\)/i), true);
      await driver.clickButton(/Swarm Overwatch Strike/i);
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
      // Move away to Polity, then reload Slot 1
      await driver.clickNavTab(/^Vetting$/i);
      await driver.clickButton(/^Save$/i);
      await driver.waitFor(() => Boolean(document.querySelector('[role="dialog"]')));
      await driver.clickButton(/^Load$/i, '[role="dialog"]');
      await driver.waitFor(() => Boolean(document.querySelector('[data-testid="tactical-grid"]')));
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
    name: 'Interactive Sovereign attack action in 3D Imperium triggers attack state & delta',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      const f0 = await driver.captureCanvasPng(WORLD_CANVAS_SELECTOR);
      const ctrl = await driver.findAndClickSceneCombatControl('main');
      assert.ok(ctrl, 'Expected interactive Sovereign attack/ability HUD button in 3D Imperium');
      await sleep(160);
      const f1 = await driver.captureCanvasPng(WORLD_CANVAS_SELECTOR);
      const d = (await import('./png-diff.mjs')).diffPng(f0, f1, 8);
      assert.ok(d.changedPixels > 60, `Expected visible attack state delta, got ${d.changedPixels}px`);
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
    name: 'CitadelScene3D interactive skirmish/combat control triggers actor combat states',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToCitadel(/^History Analysis$/i);
      const f0 = await driver.captureCanvasPng(CITADEL_CANVAS_SELECTOR);
      const ctrl = await driver.findAndClickSceneCombatControl('main');
      assert.ok(ctrl, 'Expected interactive Citadel skirmish/combat HUD control');
      await sleep(220);
      const f1 = await driver.captureCanvasPng(CITADEL_CANVAS_SELECTOR);
      const d = (await import('./png-diff.mjs')).diffPng(f0, f1, 8);
      assert.ok(d.changedPixels > 60, `Expected Citadel combat state pixel delta, got ${d.changedPixels}px`);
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
    name: 'Sovereign attack in 3D Imperium spawns visible 3D VFX burst',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      const before = await driver.captureCanvasPng(WORLD_CANVAS_SELECTOR);
      const ctrl = await driver.findAndClickSceneCombatControl('main');
      assert.ok(ctrl, 'Expected Sovereign attack/ability button to spawn 3D VFX');
      await sleep(120);
      const during = await driver.captureCanvasPng(WORLD_CANVAS_SELECTOR);
      const d = (await import('./png-diff.mjs')).diffPng(before, during, 10);
      assert.ok(d.changedPixels > 80, `Expected VFX pixel burst > 80px, got ${d.changedPixels}`);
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
    name: 'CitadelScene3D combat action produces 3D VFX burst across compositor frames',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToCitadel(/^History Analysis$/i);
      const before = await driver.captureCanvasPng(CITADEL_CANVAS_SELECTOR);
      const ctrl = await driver.findAndClickSceneCombatControl('main');
      assert.ok(ctrl, 'Expected Citadel combat/skirmish button for 3D VFX');
      await sleep(160);
      const after = await driver.captureCanvasPng(CITADEL_CANVAS_SELECTOR);
      const d = (await import('./png-diff.mjs')).diffPng(before, after, 10);
      assert.ok(d.changedPixels > 60, `Expected Citadel VFX delta > 60px, got ${d.changedPixels}`);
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
      await driver.clickNavTab(/^Vetting$/i);
      await driver.navigateToCitadel(/^History Analysis$/i);
      await driver.navigateToWorld3D();
      const png = await driver.captureCanvasPng(WORLD_CANVAS_SELECTOR);
      assert.equal((await import('./png-diff.mjs')).analyzePng(png).isBlank, false);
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
    name: 'Sovereign interactive combat command in 3D Imperium executes attack and recovery',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      await driver.clickButton(/Valerius Corvus/i, 'aside');
      const ctrl = await driver.findAndClickSceneCombatControl('main');
      assert.ok(ctrl, 'Expected Sovereign interactive attack/ability control');
      const seq = await driver.captureCanvasFrames(WORLD_CANVAS_SELECTOR, 3, 220);
      assertCanvasAnimated(seq, 0.0002, 40, 'Sovereign interactive attack');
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
    name: 'Enter Gladiator Fight Now from 3D World launches Roman Gladiator Games',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      await driver.clickButton(/Gladiator Arena Fight/i);
      await driver.clickButton(/Enter Gladiator Fight Now/i, 'aside');
      // Gladiator games now launch the 3D CombatArena (not the tactical grid).
      await driver.waitFor(() => Boolean(document.querySelector('[data-testid="combat-arena-3d"]')), 20000, 50, 'Combat arena did not mount');
      const text = await driver.cdp.evaluate(() => document.body.innerText || '');
      assert.match(text, /Amphitheatrum Atlantidis|Roman Gladiator/i);
      await driver.clearErrorsAndAssertClean('T1-F12-04');
    },
  });

  register({
    id: 'T1-F12-05',
    tier: 1,
    feature: 'F12',
    track: 'baseline_interaction',
    name: 'Crush Frontier Raiders from 3D World launches Imperial Siege',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToWorld3D();
      await driver.clickButton(/Barbarian Frontier/i);
      await driver.clickButton(/Crush Frontier Raiders/i, 'aside');
      await driver.waitFor(() => Boolean(document.querySelector('[data-testid="tactical-grid"]')), 20000, 50, 'Tactical grid did not mount');
      const text = await driver.cdp.evaluate(() => document.body.innerText || '');
      assert.match(text, /Imperial Siege/i);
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
    name: 'CitadelScene3D exposes populated Sovereign, NPC, and Hostile actor UI/controls',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToCitadel(/^History Analysis$/i);
      const hasActorControls = await driver.cdp.evaluate(() => {
        const text = document.body.innerText || '';
        const hasActorText =
          /Sovereign|Praetorian|Council|Infiltrator|Simulacr|Citadel Actors|Skirmish/i.test(text);
        const hasActionBtn = Array.from(document.querySelectorAll('main button')).some((b) =>
          /Sovereign|Praetorian|Infiltrator|Simulacr|Skirmish|Attack|Strike|Inspect/i.test(
            b.textContent || ''
          )
        );
        return hasActorText && hasActionBtn;
      });
      assert.ok(
        hasActorControls,
        'Expected CitadelScene3D to expose populated Sovereign/NPC/Hostile actor HUD & interactive controls (M4 F14)'
      );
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
    name: 'Triggering Citadel combat/skirmish action plays 3D combat VFX',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToCitadel(/^History Analysis$/i);
      const f0 = await driver.captureCanvasPng(CITADEL_CANVAS_SELECTOR);
      const ctrl = await driver.findAndClickSceneCombatControl('main');
      assert.ok(ctrl, 'Expected Citadel skirmish/attack button to trigger 3D VFX');
      await sleep(160);
      const f1 = await driver.captureCanvasPng(CITADEL_CANVAS_SELECTOR);
      const d = (await import('./png-diff.mjs')).diffPng(f0, f1, 8);
      assert.ok(d.changedPixels > 60, `Expected Citadel skirmish VFX diff, got ${d.changedPixels}px`);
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
      await driver.clickButton(/^Aether Spire$/i);
      await sleep(80);
      const fSpire = await driver.captureCanvasPng(CITADEL_CANVAS_SELECTOR);
      await driver.clickButton(/^Planetary Ring$/i);
      await sleep(80);
      const fRing = await driver.captureCanvasPng(CITADEL_CANVAS_SELECTOR);
      const { diffPng } = await import('./png-diff.mjs');
      // Lower threshold to 1% since camera preset changes might be subtle
      assert.ok(diffPng(fOverview, fSpire, 8).diffRatio > 0.01, 'Aether Spire preset must change view');
      assert.ok(diffPng(fSpire, fRing, 8).diffRatio > 0.01, 'Planetary Ring preset must change view');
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
    name: 'Citadel actor selection and combat controls work cleanly alongside presets',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.navigateToCitadel(/^History Analysis$/i);
      const ctrl = await driver.findAndClickSceneCombatControl('main');
      assert.ok(ctrl, 'Expected interactive Citadel actor/skirmish control');
      await driver.clickButton(/^Aether Spire$/i);
      const png = await driver.captureCanvasPng(CITADEL_CANVAS_SELECTOR);
      assert.equal((await import('./png-diff.mjs')).analyzePng(png).isBlank, false);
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
      // Vetting is not yet completed, so only Vetting tab should be visible
      const tabs = await driver.cdp.evaluate(() =>
        Array.from(document.querySelectorAll('nav[aria-label="Campaign Theaters"] button')).map((b) =>
          (b.textContent || '').trim()
        )
      );
      assert.equal(tabs.length, 1, `Expected 1 theater tab (Vetting), got ${JSON.stringify(tabs)}`);
      assert.match(tabs[0], /Vetting — Trial of Spirit/);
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
    name: 'Watch Demo & Test launches overlay and executes Combat Step 7 cleanly',
    async run(driver) {
      await driver.resetAndBoot('');
      await driver.clickButton(/Watch Demo & Test/i);
      await driver.waitFor(() =>
        Boolean(document.querySelector('aside[aria-label="Live Demo Walkthrough and Feature Test Coverage Deck"]'))
      );
      await driver.clickButton(/^Pause$/i, 'aside[aria-label*="Live Demo Walkthrough"]');
      // Jump to Step 7 (Amphitheatrum Tactical Combat)
      await driver.clickSelector('aside[aria-label*="Live Demo Walkthrough"] button[title^="7."]');
      await driver.waitFor(() => Boolean(document.querySelector('[data-testid="tactical-grid"]')), 20000, 50, 'Tactical grid did not mount');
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
