// @consolidated-by scripts/consolidate-tests.mjs
// Wave 201 — the 3D Imperium's human population (t6).
// The world stages every living autonomous agent, every living slave on the
// Slave Field, and the four Audience authorities; Markus at the palace steps
// is the one untouchable hologram.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AUDIENCE_AUTHORITIES } from './audienceEngine';
import { createInitialCampaign } from './strategyEngine';
import type { CampaignState, Slave } from './types';
import {
  CIVIC_HOLOGRAM_REFUSAL,
  IMPERIUM_AUTHORITY_IDS,
  MARKUS_HOLOGRAM_ENTITY_ID,
  SLAVE_FIELD_SITE,
  imperiumAuthorities,
  imperiumAuthorityNames,
  imperiumPopulationCounts,
  imperiumPopulationEntityIds,
  isHologramEntityId,
  livingImperiumSlaves,
  slaveEntityId,
  slaveFieldPose,
} from './imperiumPopulation';
import {
  NpcCrowdController,
  computeCitizenPatrolPose,
  computeStructuralSceneKey,
  isWalkableWorldPoint,
} from '../components/world3d';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

const slave = (id: string, overrides: Partial<Slave> = {}): Slave => ({
  id,
  name: `Slave ${id}`,
  gender: 'female',
  origin: 'Captive',
  capturedCycle: 1,
  stats: { might: 5, agility: 5, intellect: 5, charisma: 5, cunning: 5, resilience: 5 },
  working: false,
  health: 80,
  workRate: 40,
  rations: 'full',
  ...overrides,
});

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['imperiumPopulation — four authorities, source-named, seated and touchable', () => {
  const seats = imperiumAuthorities();
  assert.deepEqual(seats.map((s) => s.authorityId), [...IMPERIUM_AUTHORITY_IDS]);
  const defs = AUDIENCE_AUTHORITIES.filter((a) => a.id !== 'manus_velium');
  assert.equal(seats.length, 4);
  assert.deepEqual(imperiumAuthorityNames(), defs.map((d) => d.speakerName));
  for (const seat of seats) {
    const def = defs.find((d) => d.id === seat.authorityId)!;
    assert.equal(seat.name, def.speakerName);
    assert.equal(seat.latinTitle, def.latinTitle);
    assert.equal(seat.clauseRef, def.clauseRef);
    assert.ok(seat.position.every((n) => Number.isFinite(n)));
    assert.ok(Number.isFinite(seat.yaw));
    assert.equal(isHologramEntityId(seat.entityId), false, 'every authority seat is a body, not a hologram');
  }
  assert.equal(new Set(seats.map((s) => s.entityId)).size, 4);
  assert.ok(!seats.some((s) => /Markus/i.test(s.name) || s.entityId === MARKUS_HOLOGRAM_ENTITY_ID));
  const imperator = seats.find((s) => s.authorityId === 'imperator')!;
  assert.equal(imperator.name, 'Imperator Aurelian Prime');
  assert.deepEqual(imperator.position, [0, 1.3, -3.14]);
  assert.equal(imperator.rigArchetype, 'imperator');
  assert.equal(seats.filter((s) => s.rigArchetype === 'councillor').length, 3);
  assert.deepEqual(imperiumAuthorityNames(), imperiumAuthorityNames(), 'stable lazy cache');
}],
  ['imperiumPopulation — every living agent and slave is counted and pickable', () => {
  const camp = createInitialCampaign(PROFILE);
  assert.ok(camp.autonomousAgents.length >= 21, 'the fixture carries the full civic roll');
  const counts = imperiumPopulationCounts(camp);
  assert.equal(counts.citizens, camp.autonomousAgents.length);
  assert.equal(counts.authorities, 4);
  assert.equal(counts.slaves, 0);
  assert.equal(counts.holograms, 1);
  assert.equal(counts.total, counts.citizens + counts.authorities + counts.slaves + counts.holograms);
  const ids = imperiumPopulationEntityIds(camp);
  assert.equal(ids.length, counts.total);
  assert.equal(new Set(ids).size, ids.length, 'no entity id is doubled');
  for (const agent of camp.autonomousAgents) assert.ok(ids.includes('entity_agent_' + agent.id));
  for (const seat of imperiumAuthorities()) assert.ok(ids.includes(seat.entityId));
  assert.ok(ids.includes(MARKUS_HOLOGRAM_ENTITY_ID));

  const withSlaves: CampaignState = {
    ...camp,
    slaves: [slave('s1'), slave('s2', { gender: 'male' }), slave('s3', { health: 0 })],
    activeSlaveId: 's2',
  };
  assert.deepEqual(livingImperiumSlaves(withSlaves).map((s) => s.id), ['s2', 's1'], 'battle-bound first, the dead left out');
  const slaveCounts = imperiumPopulationCounts(withSlaves);
  assert.equal(slaveCounts.slaves, 2);
  assert.equal(slaveCounts.total, counts.total + 2);
  const slaveIds = imperiumPopulationEntityIds(withSlaves);
  assert.ok(slaveIds.includes(slaveEntityId('s1')));
  assert.ok(slaveIds.includes('entity_slave_s2'));
  assert.ok(!slaveIds.includes('entity_slave_s3'), 'a perished slave has no rig');
  assert.ok(!slaveIds.includes('entity_domus_villa'), 'slaves are no longer folded into the villa id');

  const none = imperiumPopulationCounts(null);
  assert.deepEqual(none, { citizens: 0, authorities: 4, slaves: 0, holograms: 1, total: 5 });
  assert.deepEqual(imperiumPopulationEntityIds(undefined).length, 5);
}],
  ['imperiumPopulation — Markus at the palace steps is the one untouchable hologram', () => {
  assert.equal(isHologramEntityId('entity_markus'), true);
  assert.equal(isHologramEntityId('entity_chancery_markus'), false, 'the Shadow Chancery desk is his real seat');
  assert.equal(isHologramEntityId('entity_rival_1'), false);
  assert.equal(isHologramEntityId('entity_palace_holo'), false);
  assert.equal(isHologramEntityId('entity_authority_imperator'), false);
  assert.equal(isHologramEntityId(null), false);
  assert.equal(isHologramEntityId(undefined), false);
  assert.match(CIVIC_HOLOGRAM_REFUSAL, /hologram/i);
  assert.match(CIVIC_HOLOGRAM_REFUSAL, /passes through/i);
}],
  ['imperiumPopulation — the Slave Field seats every slave inside a walkable footprint', () => {
  const halfW = SLAVE_FIELD_SITE.w / 2;
  const halfD = SLAVE_FIELD_SITE.d / 2;
  for (const n of [1, 2, 4, 5, 8, 13, 25]) {
    const poses = Array.from({ length: n }, (_, i) => slaveFieldPose(i, n));
    for (const pose of poses) {
      assert.ok(Number.isFinite(pose.x) && Number.isFinite(pose.z) && Number.isFinite(pose.yaw));
      assert.ok(Math.abs(pose.x - SLAVE_FIELD_SITE.x) <= halfW, 'x inside the field: ' + pose.x);
      assert.ok(Math.abs(pose.z - SLAVE_FIELD_SITE.z) <= halfD, 'z inside the field: ' + pose.z);
      assert.ok(isWalkableWorldPoint(pose.x, pose.z), 'field pose is walkable');
      assert.equal(pose.y, 0);
    }
    assert.equal(new Set(poses.map((p) => `${p.x.toFixed(3)},${p.z.toFixed(3)}`)).size, n, 'no overlapping seats for ' + n);
  }
  const centre = slaveFieldPose(0, 0);
  assert.deepEqual([centre.x, centre.z], [SLAVE_FIELD_SITE.x, SLAVE_FIELD_SITE.z]);
  assert.deepEqual(slaveFieldPose(99, 5), slaveFieldPose(4, 5), 'out-of-range index clamps inside the field');
}],
  ['imperiumPopulation — the structural key sees the 8th+ citizen and every living slave', () => {
  const camp = createInitialCampaign(PROFILE);
  const base = computeStructuralSceneKey(camp, 'Arbitrator');
  const agents = camp.autonomousAgents;
  const renamedLast = agents.map((a, i) => (i === agents.length - 1 ? { ...a, name: a.name + ' Renamed' } : a));
  assert.notEqual(
    computeStructuralSceneKey({ ...camp, autonomousAgents: renamedLast }, 'Arbitrator'),
    base,
    'renaming the last (21st) agent rebuilds the cast — before the slice only the first 7 counted',
  );
  const extra: typeof agents = [...agents, { ...agents[0], id: 'agent_extra_22', name: 'Extra Citizen', role: 'legifer', officeTitle: 'Legifer' }];
  assert.notEqual(computeStructuralSceneKey({ ...camp, autonomousAgents: extra }, 'Arbitrator'), base);
  const withSlaves: CampaignState = { ...camp, slaves: [slave('s1'), slave('s2'), slave('s3')] };
  assert.notEqual(computeStructuralSceneKey(withSlaves, 'Arbitrator'), base, 'a living slave rebuilds the cast');
  const deadOnly: CampaignState = { ...camp, slaves: [slave('dead', { health: 0 })] };
  assert.equal(computeStructuralSceneKey(deadOnly, 'Arbitrator'), base, 'a perished slave does not');
}],
  ['imperiumPopulation — the crowd controller grows from 7 seats to every citizen', () => {
  const crowd = new NpcCrowdController(7, 4);
  assert.equal(crowd.citizenPoses.length, 7);
  assert.equal(crowd.ensureCitizens(21), 21);
  crowd.update(1.4, 21, []);
  assert.equal(crowd.citizenPoses.length, 21);
  const seats = crowd.citizenPoses.map((p) => `${p.x.toFixed(2)},${p.z.toFixed(2)}`);
  assert.equal(new Set(seats).size, 21, 'all 21 ring seats are distinct');
  for (const pose of crowd.citizenPoses) {
    assert.ok(Number.isFinite(pose.x) && Number.isFinite(pose.z));
    const r = Math.hypot(pose.x + 10.2, pose.z + 3.5);
    assert.ok(r > 2.7 && r < 3.6, 'inside the Curia ring, got r=' + r);
  }
  const direct21 = computeCitizenPatrolPose({ index: 20, elapsed: 0, count: 21 });
  assert.ok(Number.isFinite(direct21.x) && Number.isFinite(direct21.z));
  const defaultPose = computeCitizenPatrolPose({ index: 0, elapsed: 0 });
  assert.equal(defaultPose.x, new NpcCrowdController(7, 4).citizenPoses[0].x, 'count defaults to the legacy 7-seat arc');
}],
];






test('imperiumPopulation.test.ts — 6 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'imperiumPopulation.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
