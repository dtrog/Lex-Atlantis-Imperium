import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  applyActorDamage,
  CITADEL_CLEARANCE,
  clampCourtyardPosition,
  computePylonPositions,
  createCitadelSimulation,
  isRaycastClick,
  resetCitadelSimulation,
  stepCitadelSimulation,
  syncCitadelSimulationWithCampaign,
  toggleSkirmish,
  triggerSovereignStrike,
} from '../components/citadel3d/citadelSimulation';
import {
  CombatVfxManager,
  VFX_ELEMENT_COLORS,
  type ActorAnimState,
} from '../components/scene3d';
import { createInitialCampaign } from './strategyEngine';

const defaultProfile = {
  name: 'Aurelia Vex',
  gender: 'female' as const,
  roleId: 'arbitrator' as const,
  companionId: 'logician' as const,
  sigilId: 'aquila' as const,
};

test('createCitadelSimulation populates Sovereign, Sentinels, Archivist/Citizen, and Hostiles with Threat Simulacrum fallback', () => {
  const campaign = createInitialCampaign(defaultProfile);
  campaign.visualTheme = 'cyber_cyan';
  const sim = createCitadelSimulation(campaign, true);

  assert.equal(sim.visualTheme, 'cyber_cyan');
  assert.equal(sim.gender, 'female');
  assert.equal(sim.companionId, 'logician');

  const ids = new Set(sim.actors.map((a) => a.id));
  assert.ok(ids.has('citadel_sovereign'));
  assert.ok(ids.has('citadel_sentinel_east'));
  assert.ok(ids.has('citadel_sentinel_south'));
  assert.ok(ids.has('citadel_sentinel_vanguard'));
  assert.ok(ids.has('citadel_archivist'));
  assert.ok(ids.has('citadel_citizen'));
  assert.ok(ids.has('citadel_infiltrator_0'));
  // Initial campaign has 2 hostile nations (europa, eurasia)
  assert.ok(ids.has('citadel_infiltrator_1'));

  const archivist = sim.actors.find((a) => a.id === 'citadel_archivist');
  assert.equal(archivist?.name, campaign.autonomousAgents[0].name);

  // When 0 hostile nations exist, guaranteed Threat Simulacrum fallback keeps skirmishes playable
  const peacefulCampaign = {
    ...campaign,
    nations: campaign.nations.map((n) => ({ ...n, stance: 'allied' as const })),
  };
  const peacefulSim = createCitadelSimulation(peacefulCampaign, true);
  const hostiles = peacefulSim.actors.filter((a) => a.faction === 'hostile');
  assert.equal(hostiles.length, 1);
  assert.equal(hostiles[0].isSimulacrum, true);
  assert.equal(hostiles[0].isHologram, true);
});

test('Citadel actor placements and clampCourtyardPosition satisfy plinth, buttress, and pylon clearances', () => {
  const campaign = createInitialCampaign(defaultProfile);
  const sim = createCitadelSimulation(campaign, true);
  const pylons = computePylonPositions(campaign.nations);

  for (const actor of sim.actors) {
    const r = Math.hypot(actor.x, actor.z);
    if (actor.behavior === 'podium_guard') {
      assert.equal(actor.y, CITADEL_CLEARANCE.upperPlinthTopY);
      assert.ok(
        r > CITADEL_CLEARANCE.keepBodyRadius + 0.3,
        `${actor.id} must clear keepBody`,
      );
      for (const bAngle of CITADEL_CLEARANCE.buttressAnglesRad) {
        const bx = Math.cos(bAngle) * 1.62;
        const bz = Math.sin(bAngle) * 1.62;
        const distToButtress = Math.hypot(actor.x - bx, actor.z - bz);
        assert.ok(
          distToButtress > 0.9,
          `${actor.id} must clear diagonal buttress (dist=${distToButtress})`,
        );
      }
    } else {
      assert.equal(actor.y, CITADEL_CLEARANCE.floorTopY);
      assert.ok(
        r >= CITADEL_CLEARANCE.courtyardMinRadius - 1e-6 &&
          r <= CITADEL_CLEARANCE.courtyardMaxRadius + 1e-6,
        `${actor.id} courtyard radius ${r} out of bounds`,
      );
      assert.ok(
        r > CITADEL_CLEARANCE.lowerPlinthBottomRadius + 1.5,
        `${actor.id} must clear lowerPlinth`,
      );
      for (const pylon of pylons) {
        const d = Math.hypot(actor.x - pylon.x, actor.z - pylon.z);
        assert.ok(
          d >= CITADEL_CLEARANCE.pylonClearanceDist - 1e-6,
          `${actor.id} too close to pylon ${pylon.id} (dist=${d})`,
        );
      }
    }
  }

  // Adversarial clamp probes: origin, directly on pylon, outside max radius, NaN
  const probes: Array<[number, number]> = [
    [0, 0],
    [pylons[0].x, pylons[0].z],
    [2.0, 1.0],
    [20, -15],
    [Number.NaN, Number.POSITIVE_INFINITY],
  ];
  for (const [px, pz] of probes) {
    const clamped = clampCourtyardPosition(px, pz, pylons);
    const r = Math.hypot(clamped.x, clamped.z);
    assert.ok(
      r >= CITADEL_CLEARANCE.courtyardMinRadius - 1e-6 &&
        r <= CITADEL_CLEARANCE.courtyardMaxRadius + 1e-6,
    );
    for (const pylon of pylons) {
      assert.ok(
        Math.hypot(clamped.x - pylon.x, clamped.z - pylon.z) >=
          CITADEL_CLEARANCE.pylonClearanceDist - 1e-6,
      );
    }
  }
});

test('stepCitadelSimulation cycles through idle, move, attack, hit, defeat, and respawn with valid VFX', () => {
  const campaign = createInitialCampaign(defaultProfile);
  const sim = createCitadelSimulation(campaign, true);

  const observedStates = new Set<ActorAnimState>();
  const observedVfxKinds = new Set<string>();
  let sawDefeat = false;
  let sawRespawnAfterDefeat = false;
  let defeatedActorId: string | null = null;

  let elapsed = 0;
  const dt = 0.04; // 25Hz deterministic step
  for (let step = 0; step < 350; step++) {
    elapsed += dt;
    stepCitadelSimulation(sim, dt, elapsed);

    for (const actor of sim.actors) {
      observedStates.add(actor.animState);
      if (actor.animState === 'defeat' && !defeatedActorId) {
        sawDefeat = true;
        defeatedActorId = actor.id;
      } else if (
        defeatedActorId &&
        actor.id === defeatedActorId &&
        actor.animState !== 'defeat' &&
        actor.hp === actor.maxHp
      ) {
        sawRespawnAfterDefeat = true;
      }
      // Verify courtyard clearance remains intact across every frame
      if (actor.behavior !== 'podium_guard') {
        const r = Math.hypot(actor.x, actor.z);
        assert.ok(
          r >= CITADEL_CLEARANCE.courtyardMinRadius - 1e-4 &&
            r <= CITADEL_CLEARANCE.courtyardMaxRadius + 1e-4,
        );
      }
    }

    for (const ev of sim.pendingVfx) {
      observedVfxKinds.add(ev.kind);
      if ('element' in ev) {
        assert.ok(
          ev.element in VFX_ELEMENT_COLORS,
          `Invalid VFX element: ${ev.element}`,
        );
      }
      if (ev.kind === 'callout') {
        assert.match(ev.color, /^#[0-9A-Fa-f]{6}$/);
      }
    }
    sim.pendingVfx.length = 0;
  }

  for (const required of ['idle', 'move', 'attack', 'hit', 'defeat'] as const) {
    assert.ok(observedStates.has(required), `Expected state ${required} to occur`);
  }
  assert.ok(sawDefeat, 'Expected at least one actor to reach defeat');
  assert.ok(sawRespawnAfterDefeat, 'Expected defeated actor to respawn cleanly');
  assert.ok(observedVfxKinds.has('slash'));
  assert.ok(observedVfxKinds.has('hitBurst'));
  assert.ok(observedVfxKinds.has('shockwave'));
  assert.ok(observedVfxKinds.has('callout'));
});

test('triggerSovereignStrike, toggleSkirmish, reset, sync, and isRaycastClick behave deterministically', () => {
  const campaign = createInitialCampaign(defaultProfile);
  const sim = createCitadelSimulation(campaign, false);

  // Even when skirmish is paused, Sovereign Strike executes immediately
  const target = triggerSovereignStrike(sim);
  assert.ok(target);
  assert.equal(sim.strikeCount, 1);

  const sov = sim.actors.find((a) => a.id === 'citadel_sovereign')!;
  assert.equal(sov.animState, 'attack');
  assert.equal(target.animState, 'hit');
  assert.equal(target.hp, target.maxHp - 60);
  assert.ok(sim.pendingVfx.some((e) => e.kind === 'slash'));
  assert.ok(sim.pendingVfx.some((e) => e.kind === 'projectile'));
  assert.ok(sim.pendingVfx.some((e) => e.kind === 'hitBurst'));
  assert.ok(sim.pendingVfx.some((e) => e.kind === 'shockwave'));
  assert.ok(sim.pendingVfx.some((e) => e.kind === 'callout'));

  // Second strike finishes target -> defeat
  sim.pendingVfx.length = 0;
  triggerSovereignStrike(sim);
  assert.equal(target.hp, 0);
  assert.equal(target.animState, 'defeat');

  // Third strike when all hostiles are defeated revives primary infiltrator & hits it
  sim.pendingVfx.length = 0;
  const revived = triggerSovereignStrike(sim);
  assert.ok(revived);
  assert.equal(revived.animState, 'hit');
  assert.equal(revived.hp, revived.maxHp - 60);

  // Toggle skirmish and reset
  assert.equal(toggleSkirmish(sim), true);
  resetCitadelSimulation(sim);
  assert.equal(sim.pendingVfx.length, 0);
  assert.equal(sov.animState, 'idle');
  assert.equal(target.hp, target.maxHp);

  // Sync hostile roster when nations are subjugated
  const updatedCampaign = {
    ...campaign,
    nations: campaign.nations.map((n) => ({
      ...n,
      stance: 'subjugated' as const,
    })),
  };
  const hostileChanged = syncCitadelSimulationWithCampaign(sim, updatedCampaign);
  assert.equal(hostileChanged, true);
  const hostilesAfter = sim.actors.filter((a) => a.faction === 'hostile');
  assert.equal(hostilesAfter.length, 1);
  assert.equal(hostilesAfter[0].isSimulacrum, true);

  // Drag vs click threshold checks
  assert.equal(isRaycastClick(0, 0), true);
  assert.equal(isRaycastClick(3, 3), true); // ~4.24 < 5
  assert.equal(isRaycastClick(4, 3), false); // 5.0 >= 5
  assert.equal(isRaycastClick(12, -4), false);
  assert.equal(isRaycastClick(Number.NaN, 0), false);
});

test('podium guard and sovereign projectile VFX events carry attackerId and orient struck hostile on impact', () => {
  const campaign = createInitialCampaign(defaultProfile);
  const sim = createCitadelSimulation(campaign, true);

  // Advance until a podium guard emits a projectile event
  const eastGuard = sim.actors.find((a) => a.id === 'citadel_sentinel_east')!;
  const southGuard = sim.actors.find((a) => a.id === 'citadel_sentinel_south')!;
  eastGuard.attackCooldown = 0.02;
  southGuard.attackCooldown = 10;

  // Keep courtyard actors idle on cooldown so only eastGuard fires
  for (const actor of sim.actors) {
    if (actor.id !== eastGuard.id) {
      actor.attackCooldown = 10;
    }
  }

  sim.pendingVfx.length = 0;
  stepCitadelSimulation(sim, 0.04, 0.04);

  const guardProjectile = sim.pendingVfx.find(
    (ev): ev is Extract<typeof ev, { kind: 'projectile' }> =>
      ev.kind === 'projectile' && ev.attackerId === eastGuard.id,
  );
  assert.ok(guardProjectile, 'Expected podium guard projectile with attackerId');
  assert.ok(guardProjectile.targetActorId);
  assert.ok(guardProjectile.damage && guardProjectile.damage > 0);

  const target = sim.actors.find((a) => a.id === guardProjectile.targetActorId)!;
  const expectedYaw = Math.atan2(
    eastGuard.x - target.x,
    eastGuard.z - target.z,
  );
  // Set an opposing facingYaw before impact to verify applyActorDamage re-orients toward eastGuard
  target.facingYaw = expectedYaw + Math.PI;
  const prevHp = target.hp;

  applyActorDamage(
    sim,
    guardProjectile.attackerId!,
    guardProjectile.targetActorId!,
    guardProjectile.damage!,
    guardProjectile.element,
    guardProjectile.calloutText,
  );

  assert.equal(target.hp, prevHp - guardProjectile.damage!);
  assert.ok(
    Math.abs(target.facingYaw - expectedYaw) < 1e-6,
    `Expected target facingYaw ${target.facingYaw} to orient toward eastGuard (${expectedYaw})`,
  );

  // Sovereign ranged projectile during stepCitadelSimulation (> 1.95 distance)
  const sov = sim.actors.find((a) => a.id === 'citadel_sovereign')!;
  const infiltrator = sim.actors.find((a) => a.id === 'citadel_infiltrator_0')!;
  sov.animState = 'idle';
  sov.stateTimer = 0;
  sov.attackCooldown = 0;
  infiltrator.animState = 'idle';
  infiltrator.hp = infiltrator.maxHp;
  infiltrator.x = 6.5;
  infiltrator.z = -3.0; // > 1.95 units away from Sovereign
  for (const actor of sim.actors) {
    if (actor.id !== sov.id) actor.attackCooldown = 10;
  }
  sim.pendingVfx.length = 0;
  stepCitadelSimulation(sim, 0.04, 0.08);
  const sovStepProj = sim.pendingVfx.find(
    (ev): ev is Extract<typeof ev, { kind: 'projectile' }> =>
      ev.kind === 'projectile',
  );
  assert.ok(sovStepProj, 'Expected Sovereign ranged projectile in stepCitadelSimulation');
  assert.equal(sovStepProj.attackerId, 'citadel_sovereign');

  // Sovereign strike projectile also carries attackerId
  sim.pendingVfx.length = 0;
  triggerSovereignStrike(sim);
  const strikeProj = sim.pendingVfx.find(
    (ev): ev is Extract<typeof ev, { kind: 'projectile' }> =>
      ev.kind === 'projectile',
  );
  assert.ok(strikeProj, 'Expected Sovereign strike projectile');
  assert.equal(strikeProj.attackerId, 'citadel_sovereign');
});

test('reset invariants clear active VFX cleanly without disposing manager or leaking post-reset impact damage', () => {
  const campaign = createInitialCampaign(defaultProfile);
  const sim = createCitadelSimulation(campaign, true);
  const scene = new THREE.Scene();
  const vfx = new CombatVfxManager(scene, {
    maxActive: 48,
    createCalloutTexture: () => null,
  });

  // Trigger combat & spawn active VFX including a projectile with generation-guarded onImpact
  let vfxGeneration = 0;
  const target = sim.actors.find((a) => a.id === 'citadel_infiltrator_0')!;
  const guard = sim.actors.find((a) => a.id === 'citadel_sentinel_east')!;
  const spawnGen = vfxGeneration;
  let staleImpactCalled = false;

  vfx.spawnSlashArc({
    origin: [guard.x, guard.y + 1, guard.z],
    element: 'aether',
    duration: 0.4,
  });
  vfx.spawnProjectile({
    from: [guard.x, guard.y + 1, guard.z],
    to: [target.x, target.y + 0.85, target.z],
    element: 'aether',
    duration: 0.44,
    spawnHitBurstOnImpact: true,
    onImpact: () => {
      if (vfxGeneration !== spawnGen) {
        staleImpactCalled = true;
        return;
      }
      applyActorDamage(sim, guard.id, target.id, 16, 'aether');
    },
  });
  vfx.spawnFloatingCallout({
    position: [target.x, target.y + 1.4, target.z],
    text: '-60 LEX',
    duration: 0.9,
  });

  assert.ok(vfx.getActiveCount() === 3);
  assert.ok(scene.children.length === 3);

  // Move actors & damage target, then perform reset + VFX drain
  target.x += 0.5;
  target.hp = 40;
  resetCitadelSimulation(sim);
  vfxGeneration += 1;

  let drainSteps = 0;
  while (vfx.getActiveCount() > 0 && drainSteps < 640) {
    vfx.update(0.05, true);
    drainSteps += 1;
  }

  assert.equal(vfx.getActiveCount(), 0);
  assert.equal(scene.children.length, 0);
  assert.equal(vfx.getStats().isDisposed, false);
  assert.equal(staleImpactCalled, true);
  assert.equal(target.hp, target.maxHp);
  assert.equal(target.x, target.homeX);
  assert.equal(target.z, target.homeZ);

  const archivist = sim.actors.find((a) => a.id === 'citadel_archivist')!;
  const sov = sim.actors.find((a) => a.id === 'citadel_sovereign')!;
  assert.equal(archivist.animState, 'move');
  assert.equal(sov.animState, 'idle');

  // Manager remains reusable after reset drain
  vfx.spawnShockwaveRing({
    position: [0, 0.05, 0],
    element: 'imperial',
    duration: 0.3,
  });
  assert.equal(vfx.getActiveCount(), 1);
  vfx.dispose();
  assert.equal(vfx.getStats().isDisposed, true);
});
