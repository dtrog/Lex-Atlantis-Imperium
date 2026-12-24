// @consolidated-by scripts/consolidate-tests.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CITADEL_CLEARANCE,
  clampCourtyardPosition,
  computePylonPositions,
  createCitadelSimulation,
  isRaycastClick,
  resetCitadelSimulation,
  stepCitadelSimulation,
  syncCitadelSimulationWithCampaign,
} from '../components/citadel3d/citadelSimulation';
import { createInitialCampaign } from './strategyEngine';

const defaultProfile = {
  name: 'Aurelia Vex',
  gender: 'female' as const,
  roleId: 'arbitrator' as const,
  companionId: 'logician' as const,
  sigilId: 'aquila' as const,
};

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['createCitadelSimulation populates Sovereign, Sentinels, Archivist/Citizen, and Hostiles with Threat Simulacrum fallback', () => {
  const campaign = createInitialCampaign(defaultProfile);
  campaign.visualTheme = 'cyber_cyan';
  const sim = createCitadelSimulation(campaign);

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
  const peacefulSim = createCitadelSimulation(peacefulCampaign);
  const hostiles = peacefulSim.actors.filter((a) => a.faction === 'hostile');
  assert.equal(hostiles.length, 1);
  assert.equal(hostiles[0].isSimulacrum, true);
  assert.equal(hostiles[0].isHologram, true);
}],
  ['Citadel actor placements and clampCourtyardPosition satisfy plinth, buttress, and pylon clearances', () => {
  const campaign = createInitialCampaign(defaultProfile);
  const sim = createCitadelSimulation(campaign);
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
}],
  ['stepCitadelSimulation keeps the Citadel a non-combat diorama', () => {
  const campaign = createInitialCampaign(defaultProfile);
  const sim = createCitadelSimulation(campaign);

  for (let frame = 0; frame < 180; frame += 1) {
    stepCitadelSimulation(sim, 0.05, frame * 0.05);
  }

  assert.equal(sim.pendingVfx.length, 0, 'no combat VFX is generated');
  assert.equal(
    sim.actors.some((actor) => actor.animState === 'attack' || actor.animState === 'hit' || actor.animState === 'defeat'),
    false,
    'no actor enters a combat animation state',
  );
}],
  ['reset, campaign sync, and raycast click thresholds remain deterministic', () => {
  const campaign = createInitialCampaign(defaultProfile);
  const sim = createCitadelSimulation(campaign);
  const sov = sim.actors.find((a) => a.id === 'citadel_sovereign')!;
  sov.x = -99;
  sov.hp = 1;
  sov.animState = 'attack';
  sim.pendingVfx.push({
    kind: 'shockwave',
    x: 0,
    y: 0,
    z: 0,
    element: 'aether',
    maxRadius: 1,
    duration: 0.5,
  });

  resetCitadelSimulation(sim);
  assert.equal(sim.pendingVfx.length, 0);
  assert.equal(sov.x, sov.homeX);
  assert.equal(sov.hp, sov.maxHp);
  assert.equal(sov.animState, 'idle');

  const updatedCampaign = {
    ...campaign,
    nations: campaign.nations.map((n) => ({
      ...n,
      stance: 'subjugated' as const,
    })),
  };
  assert.equal(syncCitadelSimulationWithCampaign(sim, updatedCampaign), true);
  const hostilesAfter = sim.actors.filter((a) => a.faction === 'hostile');
  assert.equal(hostilesAfter.length, 1);
  assert.equal(hostilesAfter[0].isSimulacrum, true);

  assert.equal(isRaycastClick(0, 0), true);
  assert.equal(isRaycastClick(3, 3), true);
  assert.equal(isRaycastClick(4, 3), false);
  assert.equal(isRaycastClick(12, -4), false);
  assert.equal(isRaycastClick(Number.NaN, 0), false);
}],
];




test('citadel3dSimulation.test.ts — 4 cases', async () => {
  const failures: Array<{ caseName: string; error: unknown }> = [];
  for (const [caseName, run] of CASES) {
    try {
      await run();
    } catch (error) {
      failures.push({ caseName, error });
    }
  }
  if (failures.length === 0) return;
  const lines = failures.map(({ caseName, error }) => {
    const message = error instanceof Error ? error.message : String(error);
    return "  - " + caseName + ": " + message;
  });
  throw new Error(
    failures.length + " of " + CASES.length + " case(s) failed in " + 'citadel3dSimulation.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
