// @consolidated-by scripts/consolidate-tests.mjs
// Wave 197 — t4: every Jungen victim kind reaches the world stage as itself.
//
// The mission board's seeded targets are citizens; real non-citizen victims come
// from the strike outcome (jungeTargetList) or a rite's target id. This suite
// pins the resolver, its contract with stageRequest/stageFraming, and that the
// App and world view actually route those kinds and species to the stage.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import { jungeTargetList } from './jungeTargetOps';
import { jungenStageSiteForVictim, jungenStageVictim } from './jungenStageVictim';
import { beastArchetypeForSpecies, victimSilhouette } from './strikePresentation';
import { stageFraming, stageRequest, stageSiteFor, type StageSavedCamera } from './worldStageDirector';
import type { BeastCompanion, CampaignState, Slave } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

const pet = (id: string, name: string, species: string, origin: BeastCompanion['origin']): BeastCompanion => ({
  id,
  name,
  species,
  origin,
  summary: '',
  costDinarii: 10,
  tamed: true,
  loyalty: 60,
  stats: { maxHp: 20, attack: 5, armor: 2, moveRange: 3 },
  abilityId: 'bite',
});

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

const HOUND = pet('pet_hound', 'Bella', 'Molossian Hound', 'Pet');
const PANTHER = pet('beast_panther', 'Umbra', 'Wild Black Panther', 'Wild Beast');
const WOLF = pet('beast_wolf', 'Grey', 'Dire Wolf', 'Wild Beast');
const SLAVE = slave('slave_1');

function fixture(): CampaignState {
  const base = createInitialCampaign(PROFILE);
  return { ...base, pets: [HOUND, PANTHER, WOLF], slaves: [SLAVE] };
}

const CAMERA: StageSavedCamera = {
  position: [10.2, 1.9, 17.2],
  target: [7.78, 1.1, 11.8],
  fovDeg: 44,
};

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['jungenStageVictim reads the campaign records: a Pet is a pet, a Wild Beast is a beast, a slave is a slave', () => {
  const campaign = fixture();
  assert.deepEqual(jungenStageVictim(campaign, { targetId: HOUND.id, targetKind: 'citizen' }), {
    targetKind: 'pet',
    species: 'Molossian Hound',
  });
  assert.deepEqual(jungenStageVictim(campaign, { targetId: PANTHER.id, targetKind: 'beast' }), {
    targetKind: 'beast',
    species: 'Wild Black Panther',
  });
  assert.deepEqual(jungenStageVictim(campaign, { targetId: WOLF.id }), { targetKind: 'beast', species: 'Dire Wolf' });
  // The campaign pet record is authoritative over a stale query kind or species.
  assert.deepEqual(jungenStageVictim(campaign, { targetId: HOUND.id, targetKind: 'beast', species: 'Dire Wolf' }), {
    targetKind: 'pet',
    species: 'Molossian Hound',
  });
  // Slaves are not in the pet ledger: their kind comes from the caller (list/outcome).
  assert.deepEqual(jungenStageVictim(campaign, { targetId: SLAVE.id, targetKind: 'slave' }), {
    targetKind: 'slave',
    species: null,
  });
  assert.deepEqual(jungenStageVictim(campaign, { targetId: SLAVE.id, targetKind: 'prisoner' }), {
    targetKind: 'prisoner',
    species: null,
  });
  // A seeded mission-board target has no campaign record: it is a citizen.
  assert.deepEqual(jungenStageVictim(campaign, { targetId: 'jungen_mission_3_arbitrator_k2_t1' }), {
    targetKind: 'citizen',
    species: null,
  });
  assert.deepEqual(jungenStageVictim(campaign, { targetId: 'someone_unknown', targetKind: 'nonsense' }), {
    targetKind: 'citizen',
    species: null,
  });
  // Species only rides with an animal kind.
  assert.deepEqual(jungenStageVictim(campaign, { targetId: SLAVE.id, targetKind: 'slave', species: 'Wolf' }), {
    targetKind: 'slave',
    species: null,
  });
  assert.deepEqual(jungenStageVictim(campaign, { targetId: 'bogus_pet', targetKind: 'beast', species: ' Grey Wolf ' }), {
    targetKind: 'beast',
    species: 'Grey Wolf',
  });
  // A pet record with a blank species falls back to the caller's species.
  const blank = fixture();
  blank.pets = [{ ...HOUND, species: '   ' }];
  assert.deepEqual(jungenStageVictim(blank, { targetId: HOUND.id, species: 'Fell Hound' }), {
    targetKind: 'pet',
    species: 'Fell Hound',
  });
}],
  ['every non-citizen target the Jungen fair-game list offers resolves back to its own kind and species', () => {
  const campaign = fixture();
  const targets = jungeTargetList(campaign, 'heir_absent');
  const byId = new Map(targets.map((t) => [t.id, t]));
  for (const p of campaign.pets) {
    const listed = byId.get(p.id);
    assert.ok(listed, `jungeTargetList must offer ${p.id}`);
    const victim = jungenStageVictim(campaign, { targetId: p.id, targetKind: listed.kind });
    assert.equal(victim.targetKind, listed.kind);
    assert.equal(victim.targetKind, p.origin === 'Pet' ? 'pet' : 'beast');
    assert.equal(victim.species, p.species);
  }
  const listedSlave = byId.get(SLAVE.id);
  assert.ok(listedSlave, 'jungeTargetList must offer the slave rolls');
  assert.equal(listedSlave.kind, 'slave');
  assert.deepEqual(jungenStageVictim(campaign, { targetId: SLAVE.id, targetKind: listedSlave.kind }), {
    targetKind: 'slave',
    species: null,
  });
}],
  ['pet, beast, slave and citizen victims reach the stage request as their own silhouette, species and framing', () => {
  const campaign = fixture();
  const cases: Array<{ id: string; kind: string | null; expectedKind: string; species: string | null; archetype: string }> = [
    { id: HOUND.id, kind: 'pet', expectedKind: 'pet', species: 'Molossian Hound', archetype: 'household_hound' },
    { id: PANTHER.id, kind: 'beast', expectedKind: 'beast', species: 'Wild Black Panther', archetype: 'panther' },
    { id: WOLF.id, kind: 'beast', expectedKind: 'beast', species: 'Dire Wolf', archetype: 'dire_wolf' },
    { id: SLAVE.id, kind: 'slave', expectedKind: 'slave', species: null, archetype: 'citizen' },
    { id: 'jungen_mission_board_target', kind: null, expectedKind: 'citizen', species: null, archetype: 'citizen' },
  ];
  for (const c of cases) {
    const victim = jungenStageVictim(campaign, { targetId: c.id, targetKind: c.kind });
    assert.equal(victim.targetKind, c.expectedKind);
    assert.equal(victim.species, c.species);
    const request = stageRequest({
      actorId: 'heir_jungen',
      targetId: c.id,
      targetKind: victim.targetKind,
      species: victim.species ?? undefined,
      school: 'jungen',
      method: 'zersetzung',
      success: true,
      nonce: 1,
    });
    assert.equal(request.victimKind, c.expectedKind);
    assert.equal(request.species, c.species);
    // Every non-torture Jungen victim — citizen, slave, pet or beast — plays in the Umbra.
    assert.equal(request.siteId, 'jungen_umbra');
    const silhouette = victimSilhouette(request.victimKind, request.species);
    assert.equal(silhouette.kind, c.expectedKind);
    assert.equal(silhouette.rig.archetype, c.archetype);
    if (c.expectedKind === 'pet' || c.expectedKind === 'beast') {
      assert.equal(silhouette.rig.builder, 'beast');
    } else {
      assert.equal(silhouette.rig.builder, 'humanoid');
    }
    const framing = stageFraming(request, { from: CAMERA });
    const expectedHeight = c.expectedKind === 'pet' || c.expectedKind === 'beast' ? 0.55 : 0.95;
    assert.equal(framing.establish.target[1], expectedHeight, `${c.expectedKind} framing aims at its own height`);
  }
  assert.equal(beastArchetypeForSpecies('Wild Black Panther'), 'panther');
  assert.equal(beastArchetypeForSpecies('Dire Wolf'), 'dire_wolf');
  assert.equal(beastArchetypeForSpecies('Molossian Hound'), 'household_hound');
  assert.equal(beastArchetypeForSpecies('Some Unknown Beast'), 'arena_lion');
}],
  ['Jungen torture is staged in the asylum cell; every other Jungen deed goes to the Umbra', () => {
  assert.equal(jungenStageSiteForVictim('torture'), 'asylum_cell');
  assert.equal(stageSiteFor('jungen', 'torture'), 'asylum_cell');
  for (const method of ['zersetzung', 'interrogation', 'splicing'] as const) {
    assert.equal(jungenStageSiteForVictim(method), 'jungen_umbra');
    assert.equal(stageSiteFor('jungen', method), 'jungen_umbra');
  }
  // Torture keeps the victim's own kind and species in the request; only the site changes.
  const request = stageRequest({
    actorId: 'heir_jungen',
    targetId: PANTHER.id,
    targetKind: 'beast',
    species: PANTHER.species,
    school: 'jungen',
    method: 'torture',
    success: true,
    nonce: 2,
  });
  assert.equal(request.siteId, 'asylum_cell');
  assert.equal(request.victimKind, 'beast');
  assert.equal(request.species, 'Wild Black Panther');
  // The Mädchen yard routing is untouched.
  assert.equal(stageSiteFor('madchen', 'torture'), 'madchen_yard');
}],
  ['App.tsx resolves victim kind and species for the strike, rite and mission-board stage paths (source pin)', () => {
  const app = readSource('src/App.tsx');
  assert.ok(app.includes("import { jungenStageVictim } from './game/jungenStageVictim';"));
  assert.ok(occurrences(app, 'jungenStageVictim(campaign') >= 3, 'all three Jungen stage paths use the resolver');
  assert.ok(occurrences(app, 'targetKind: victim.targetKind') >= 3);
  assert.ok(occurrences(app, 'species: victim.species ?? undefined') >= 3);
  assert.equal(occurrences(app, "targetKind: 'citizen'"), 0, 'no Jungen stage hardcodes citizen any more');
  const strike = app.slice(app.indexOf('onJungeStrike={'), app.indexOf('onPerformJungenRite={'));
  assert.ok(strike.includes('targetKind: outcome.targetKind'));
  assert.ok(strike.includes('species: victim.species ?? undefined'));
  const rite = app.slice(app.indexOf('onPerformJungenRite={'), app.indexOf('onAddJungenGangBrother={'));
  assert.ok(rite.includes('jungenStageVictim(campaign, {'));
  assert.ok(rite.includes('const fallbackKind = kind === \'interrogation\' ? \'prisoner\' : kind === \'splicing\' ? \'slave\' : \'citizen\';'));
  assert.ok(rite.includes('targetKind: resolved?.kind ?? fallbackKind'));
  assert.ok(rite.includes('species: victim.species ?? undefined'));
  const board = app.slice(app.indexOf('onResolveJungenMission={'), app.indexOf('onMissionCue={'));
  assert.ok(board.includes('jungenStageVictim(campaign, { targetId: outcome.targetId })'));
  assert.ok(board.includes('targetKind: victim.targetKind'));
  assert.ok(board.includes('species: victim.species ?? undefined'));
  assert.ok(board.includes('openWorldStageSequence(stagedInputs)'));
}],
  ['ImperiumWorld3DView builds stage-only victim actors for pet, beast and slave and exposes QA attributes (source pin)', () => {
  const view = readSource('src/components/ImperiumWorld3DView.tsx');
  for (const needle of [
    "import { beastArchetypeForSpecies, strikePresentation } from '../game/strikePresentation';",
    'buildStageVictimFixture',
    'victimFixture',
    'stageFixture: true',
    "if (request.victimKind === 'pet' || request.victimKind === 'beast') return null;",
    "const archetype = request.victimKind === 'pet' ? 'household_hound' : beastArchetypeForSpecies(request.species);",
    "stageArchetype: 'slave'",
    "container.setAttribute('data-world-stage-victim-kind', request.victimKind);",
    "container.setAttribute('data-world-stage-victim-species', request.species);",
    "'data-world-stage-victim-actor',",
    'data-stage-victim-kind={stageUi.request.victimKind}',
    'data-stage-victim-species={stageUi.request.species ?? undefined}',
    'stage.victimFixture.rig.dispose();',
  ]) {
    assert.ok(view.includes(needle), `ImperiumWorld3DView.tsx must contain: ${needle}`);
  }
}],
];




const readSource = (path: string) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');
const occurrences = (haystack: string, needle: string) => haystack.split(needle).length - 1;



test('jungenStageVictim.test.ts — 6 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'jungenStageVictim.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
