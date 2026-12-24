// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { isWalkableWorldPoint } from '../components/world3d/worldSimulators';
import { ASSET_PATHS } from './data';
import {
  MADCHEN_DRILLMASTER_NAME,
  MADCHEN_DRILLMASTER_WORLD,
  MADCHEN_VANGUARD_WORLD,
  MADCHEN_YARD_FOOTPRINT,
  MADCHEN_YARD_INTERACT_RADIUS,
  MADCHEN_YARD_LABEL,
  MADCHEN_YARD_SITE,
  madchenVanguardLine,
  madchenYardBlurb,
  madchenYardBoard,
  madchenYardCandidates,
  madchenYardStatsLine,
  madchenYardTrainerLine,
} from './madchenYardStory';
import { createInitialCampaign } from './strategyEngine';
import type { CampaignState, DynastyHeir } from './types';

const readWorld = () =>
  readFile(new URL('../../src/components/ImperiumWorld3DView.tsx', import.meta.url), 'utf8');

const PROFILE = {
  name: 'Aurelia Vex',
  gender: 'female' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

const heir = (overrides: Partial<DynastyHeir> = {}): DynastyHeir => ({
  id: 'heir_madchen',
  name: 'Julia Vex',
  gender: 'female',
  stats: { might: 6, agility: 6, intellect: 5, charisma: 5, cunning: 4, resilience: 5 },
  generation: 2,
  bornCycle: 1,
  ageCycles: 4,
  parentSpouseName: 'Livia Vex',
  inheritedTraitIds: [],
  potentialStats: {},
  doctrineFocus: 'Martial',
  isDesignatedHeir: false,
  tutoringLevel: 0,
  affinity: 40,
  politicalStance: 'Civic Reform',
  autonomyMood: 'Harmonious',
  willingToJoinMission: true,
  psyche: 100,
  ...overrides,
});

const withHeirs = (heirs: DynastyHeir[]): CampaignState => {
  const base = createInitialCampaign(PROFILE);
  return { ...base, dynasty: { ...base.dynasty, heirs } };
};

const training = heir({
  id: 'heir_train',
  name: 'Julia Vex',
  madchen: { enrolled: true, trainingCycles: 1, graduated: false },
});
const graduate = heir({
  id: 'heir_grad',
  name: 'Claudia Vex',
  stats: { might: 5, agility: 5, intellect: 5, charisma: 5, cunning: 4, resilience: 6 },
  madchen: { enrolled: true, trainingCycles: 4, graduated: true },
});
const candidate = heir({
  id: 'heir_cand',
  name: 'Aemilia Vex',
  stats: { might: 5, agility: 5, intellect: 5, charisma: 5, cunning: 4, resilience: 5 },
});
const male = heir({ id: 'heir_male', name: 'Gaius Vex', gender: 'male' });
const lowGrit = heir({
  id: 'heir_low',
  name: 'Junia Vex',
  stats: { might: 2, agility: 3, intellect: 5, charisma: 5, cunning: 4, resilience: 3 },
});

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['the Mädchen Yard is walkable, inside the shore margin, and clear of the Marble and the arena', () => {
  assert.equal(MADCHEN_YARD_LABEL, 'Mädchen · Training Yard');
  assert.equal(MADCHEN_DRILLMASTER_NAME, 'Drillmaster Vibia Ferox');
  assert.equal(MADCHEN_YARD_SITE.x, 8.15);
  assert.equal(MADCHEN_YARD_SITE.z, 11.9);
  assert.equal(MADCHEN_YARD_SITE.width, 2.0);
  assert.equal(MADCHEN_YARD_SITE.depth, 1.5);
  assert.ok(ASSET_PATHS.loreAtlantisMadchenVanguard.endsWith('lore_atlantis_madchen_vanguard.jpg'));

  const corners: Array<[number, number]> = [
    [MADCHEN_YARD_FOOTPRINT.minX, MADCHEN_YARD_FOOTPRINT.minZ],
    [MADCHEN_YARD_FOOTPRINT.maxX, MADCHEN_YARD_FOOTPRINT.minZ],
    [MADCHEN_YARD_FOOTPRINT.maxX, MADCHEN_YARD_FOOTPRINT.maxZ],
    [MADCHEN_YARD_FOOTPRINT.minX, MADCHEN_YARD_FOOTPRINT.maxZ],
  ];
  for (const [x, z] of corners) {
    assert.equal(isWalkableWorldPoint(x, z), true, `corner (${x}, ${z}) is walkable`);
    assert.ok(Math.hypot(x, z - 1) <= 15.2 - 0.3, `corner (${x}, ${z}) keeps a shore margin`);
    // The arena wall stands 4.9 m from its centre (10.2, 6.2).
    assert.ok(
      Math.hypot(x - 10.2, z - 6.2) >= 4.92,
      `corner (${x}, ${z}) clears the Amphitheatre wall`,
    );
  }
  // The Marble court runs x 1.4–6.6 at z 10.1–13.5.
  assert.ok(MADCHEN_YARD_FOOTPRINT.minX - 6.6 >= 0.5, 'clear of the Marble court');

  // Both actors stand inside the footprint and within the interaction ring.
  for (const [x, z] of [
    [MADCHEN_VANGUARD_WORLD.x, MADCHEN_VANGUARD_WORLD.z],
    [MADCHEN_DRILLMASTER_WORLD.x, MADCHEN_DRILLMASTER_WORLD.z],
  ] as Array<[number, number]>) {
    assert.ok(x > MADCHEN_YARD_FOOTPRINT.minX && x < MADCHEN_YARD_FOOTPRINT.maxX);
    assert.ok(z > MADCHEN_YARD_FOOTPRINT.minZ && z < MADCHEN_YARD_FOOTPRINT.maxZ);
    assert.equal(isWalkableWorldPoint(x, z), true);
    assert.ok(Math.hypot(x - MADCHEN_YARD_SITE.x, z - MADCHEN_YARD_SITE.z) < MADCHEN_YARD_INTERACT_RADIUS);
  }
}],
  ['the yard roll is empty, waits for candidates, and only names heirs who clear the grit standard', () => {
  const fresh = createInitialCampaign(PROFILE);
  const empty = madchenYardBoard(fresh);
  assert.equal(empty.enrolled, 0);
  assert.equal(empty.candidates, 0);
  assert.deepEqual(empty.rows, []);
  assert.equal(empty.emptyLine, 'No heir has yet been sent to the yard.');
  assert.equal(empty.candidateLine, null);
  assert.match(empty.closing, /Grit 14/);
  assert.match(empty.closing, /4 drills/);
  assert.match(madchenYardTrainerLine(fresh), /roll is empty/);
  assert.match(madchenYardTrainerLine(fresh), /return her a blade/);

  const withCandidate = withHeirs([candidate, male, lowGrit]);
  assert.deepEqual(madchenYardCandidates(withCandidate).map((h) => h.id), ['heir_cand']);
  const waiting = madchenYardBoard(withCandidate);
  assert.equal(waiting.enrolled, 0);
  assert.equal(waiting.candidates, 1);
  assert.match(waiting.candidateLine ?? '', /1 heir of promise waits for the yard: Aemilia Vex\./);
  assert.doesNotMatch(waiting.candidateLine ?? '', /Gaius Vex|Junia Vex/);
  assert.match(madchenYardTrainerLine(withCandidate), /1 heir has the grit/);
  assert.match(madchenYardTrainerLine(withCandidate), /Send her to me/);
  assert.match(madchenYardStatsLine(withCandidate), /On the roll: 0 · Elite: 0 · Candidates: 1/);
  assert.match(madchenYardBlurb(withCandidate), /Aemilia Vex|1 heir of the house/);
}],
  ['the yard speaks the live Mädchen roll — training, graduation, Elite label and candidates', () => {
  const state = withHeirs([training, graduate, candidate, male, lowGrit]);
  const board = madchenYardBoard(state);
  assert.equal(board.enrolled, 2);
  assert.equal(board.graduated, 1);
  assert.equal(board.inTraining, 1);
  assert.equal(board.candidates, 1);
  assert.equal(board.emptyLine, null);
  assert.match(board.candidateLine ?? '', /Aemilia Vex/);
  assert.equal(board.rows.length, 2);
  const julia = board.rows.find((r) => r.id === 'heir_train');
  const claudia = board.rows.find((r) => r.id === 'heir_grad');
  assert.ok(julia && claudia);
  assert.equal(julia.label, 'Mädchen · Martial');
  assert.equal(julia.graduated, false);
  assert.equal(julia.detail, 'In training — drill 1/4.');
  assert.equal(claudia.label, 'Mädchen · Elite · Martial');
  assert.equal(claudia.graduated, true);
  assert.match(claudia.detail, /Elite of the house/);
  // Neither a male heir nor a low-grit heir is a candidate.
  assert.ok(!board.rows.some((r) => r.id === 'heir_male' || r.id === 'heir_low'));
  assert.match(madchenYardTrainerLine(state), /Julia Vex is mine until the blade is hers/);
  assert.match(madchenYardTrainerLine(state), /4 drills, and she walks out Elite/);
  assert.match(madchenVanguardLine(state), /The Elite do not drill for praise/);
  assert.match(madchenYardStatsLine(state), /On the roll: 2 · Elite: 1 · Candidates: 1/);
  assert.match(madchenYardBlurb(state), /2 on the roll; 1 carry the Elite mark/);

  const allGraduated = withHeirs([
    { ...graduate, id: 'heir_grad_2', name: 'Claudia Vex' },
  ]);
  assert.match(madchenYardTrainerLine(allGraduated), /Claudia Vex carries the Elite mark now/);
  assert.match(madchenYardTrainerLine(allGraduated), /nothing left to teach/);
  assert.doesNotMatch(madchenYardTrainerLine(allGraduated), /roll is empty/);
}],
  ['the world view carries the yard, its GLB slot, landmark, entities and board (source pins)', async () => {
  const world = await readWorld();
  assert.match(world, /from '\.\.\/game\/madchenYardStory'/);
  assert.match(world, /export type WorldLandmarkId = BaseWorldLandmarkId \| 'aether' \| 'madchen';/);
  assert.match(world, /madchen: \{\s*label: MADCHEN_YARD_LABEL,/);
  assert.match(world, /madchen: 'entity_madchen_yard',/);
  assert.equal(MADCHEN_YARD_LABEL, 'Mädchen · Training Yard');
  assert.match(world, /\| 'Mädchen Vanguard'/);
  assert.match(world, /id: 'entity_madchen_yard'/);
  assert.match(world, /id: 'entity_madchen_vanguard'/);
  assert.match(world, /id: 'entity_drillmaster_vibia'/);
  assert.match(world, /imagePath: ASSET_PATHS\.loreAtlantisMadchenVanguard/);
  assert.match(world, /madchenYardGroup\.position\.set\(MADCHEN_YARD_SITE\.x, 0, MADCHEN_YARD_SITE\.z\)/);
  assert.match(world, /madchen_vanguard_slot/);
  assert.match(world, /\/models\/madchen_vanguard\.glb/);
  assert.match(world, /data-madchen-vanguard-loaded/);
  assert.match(world, /attachPickableTo\(staticPickables, madchenYardGroup, 'entity_madchen_yard'\)/);
  assert.match(world, /data-testid="madchen-yard-board"/);
  assert.match(world, /data-testid="madchen-bubble"/);
  assert.match(world, /madchenYardTrainerLine\(campaign\)/);
  assert.match(world, /MADCHEN_YARD_NAME/);
  // The yard ships the Blender-built Vanguard, with the procedural Mädchen
  // rig as the load-failure fallback.
  assert.ok(existsSync(new URL('../../public/models/madchen_vanguard.glb', import.meta.url)));
}],
];




test('madchenYardStory.test.ts — 4 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'madchenYardStory.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
