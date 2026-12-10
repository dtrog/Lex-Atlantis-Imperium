import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  PROPAGANDA_TECHNIQUES,
  ZERSETZUNG_DEFAULT_PSYCHE_HIT,
  ZERSETZUNG_TECHNIQUES,
  spreadPropaganda,
  applyZersetzung,
  adjustStateControl,
  zersetzungPsycheHit,
} from './propagandaEngine';
import { computeBrands } from './deedsEngine';
import type { CampaignState } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

const rich = (): CampaignState => ({ ...createInitialCampaign(PROFILE), dinarii: 5000 });

test('propaganda spreads doctrine into a foreign nation', () => {
  const state = rich();
  const nation = state.nations.find((n) => n.stance === 'hostile')!;
  const res = spreadPropaganda(state, 'nation', nation.id, 'black_propaganda');
  assert.equal(res.ok, true);
  const n = res.state.nations.find((x) => x.id === nation.id)!;
  assert.ok((n.doctrineSpread ?? 0) > 0, 'doctrine spreads');
  assert.ok(n.stability < nation.stability, 'stability is shaken');
  assert.equal(res.state.propagandaCampaigns.length, 1);
  assert.ok(computeBrands(res.state).includes('Propagandist'), 'branded a Propagandist');
});

test('domestic propaganda raises Dominance and State Control', () => {
  const state = rich();
  const res = spreadPropaganda(state, 'atlantis', 'atlantis', 'white_propaganda');
  assert.equal(res.ok, true);
  assert.ok(res.state.dominance > state.dominance);
  assert.ok(res.state.stateControl > state.stateControl);
});

test('propaganda against a rival faction drains its influence', () => {
  const state = rich();
  const faction = state.rivalFactions[0];
  const res = spreadPropaganda(state, 'rival_faction', faction.id, 'deepfake_persona');
  assert.equal(res.ok, true);
  assert.ok(res.state.rivalFactions.find((f) => f.id === faction.id)!.influence < faction.influence);
});

test('Zersetzung decomposes family, citizens and slaves', () => {
  let state = rich();
  state = { ...state, currentOfficeId: 'custos_umbrae' };
  state = { ...state, dynasty: { ...state.dynasty, heirs: [{ id: 'heir_t', name: 'Marcus Minor', gender: 'male' as const, stats: state.characterStats, generation: 2, bornCycle: 0, ageCycles: 5, parentSpouseName: 'Livia', inheritedTraitIds: [], potentialStats: {}, doctrineFocus: 'Martial' as const, isDesignatedHeir: true, tutoringLevel: 0, affinity: 50, politicalStance: 'Iron Tyranny' as const, autonomyMood: 'Harmonious' as const, willingToJoinMission: false }] } };
  state = { ...state, slaves: [{ id: 'slave_t', name: 'Draven', gender: 'male' as const, origin: 'Test', capturedCycle: 0, stats: state.characterStats, working: true, health: 80, workRate: 40, rations: 'full' as const }] };

  const heirRes = applyZersetzung(state, 'heir_t', 'heir', 'character_assassination');
  assert.equal(heirRes.ok, true);
  assert.ok(heirRes.state.dynasty.heirs[0].affinity < 50, 'family affinity falls');
  assert.equal(heirRes.state.dynasty.heirs[0].autonomyMood, 'Rebellious');

  const slaveRes = applyZersetzung(state, 'slave_t', 'slave', 'intimidation');
  assert.equal(slaveRes.ok, true);
  assert.ok(slaveRes.state.slaves[0].workRate > 40, 'slave works harder under intimidation');
  assert.ok(slaveRes.state.slaves[0].health < 80, 'but the body wears');

  assert.ok(computeBrands(heirRes.state).includes('Zersetzer'), 'branded a Zersetzer');
});

test('tightening state control raises tyranny and opposition', () => {
  const state = rich();
  const next = adjustStateControl(state, 20);
  assert.equal(next.stateControl, state.stateControl + 20);
  assert.ok(next.alignment.tyranny > state.alignment.tyranny);
  assert.ok(next.oppositionPower > state.oppositionPower);
  assert.match(next.markusBriefing, /tightened to 30%/, 'the lever reports its result');

  const cap = adjustStateControl(next, 200);
  assert.equal(cap.stateControl, 100, 'state control is capped');
});

test('relaxing state control recedes tyranny and opposition (symmetric openness benefit)', () => {
  const state: CampaignState = {
    ...rich(),
    stateControl: 60,
    oppositionPower: 70,
    alignment: { ...rich().alignment, tyranny: 25 },
  };
  const next = adjustStateControl(state, -10);
  assert.equal(next.stateControl, 50);
  assert.equal(next.alignment.tyranny, 24, 'tyranny falls by one');
  assert.equal(next.oppositionPower, 69, 'opposition falls by one');
  assert.match(next.markusBriefing, /relaxed to 50%/, 'the relaxation is reported');

  // A zero delta changes no lever.
  const zero = adjustStateControl(state, 0);
  assert.equal(zero.stateControl, state.stateControl);
  assert.equal(zero.alignment.tyranny, state.alignment.tyranny);
  assert.equal(zero.oppositionPower, state.oppositionPower);

  // Neither lever dips below zero.
  const floor = adjustStateControl({ ...state, oppositionPower: 0, alignment: { ...state.alignment, tyranny: 0 } }, -40);
  assert.equal(floor.oppositionPower, 0);
  assert.equal(floor.alignment.tyranny, 0);
});

test('propaganda techniques are all distinct and defined', () => {
  assert.ok(PROPAGANDA_TECHNIQUES.length >= 6);
  assert.ok(ZERSETZUNG_TECHNIQUES.length >= 6);
  assert.equal(new Set(PROPAGANDA_TECHNIQUES.map((t) => t.id)).size, PROPAGANDA_TECHNIQUES.length);
  assert.equal(new Set(ZERSETZUNG_TECHNIQUES.map((t) => t.id)).size, ZERSETZUNG_TECHNIQUES.length);
});

test('unknown target kinds are refused instead of silently applying a different effect', () => {
  const state = rich();
  const badProp = spreadPropaganda(state, 'bogus' as never, 'atlantis', 'white_propaganda');
  assert.equal(badProp.ok, false, 'an unknown broadcast target must be rejected');
  assert.equal(badProp.state, state, 'no DA is spent and no effect applies');
  assert.match(badProp.message, /Unknown propaganda target/);

  const slave = {
    id: 'slave_t',
    name: 'Draven',
    gender: 'male' as const,
    origin: 'Test',
    capturedCycle: 0,
    stats: state.characterStats,
    working: true,
    health: 80,
    workRate: 40,
    rations: 'full' as const,
  };
  const withSlave: CampaignState = {
    ...state,
    currentOfficeId: 'custos_umbrae',
    slaves: [slave],
  };
  const badZers = applyZersetzung(withSlave, 'slave_t', 'bogus' as never, 'intimidation');
  assert.equal(badZers.ok, false, 'an unknown Zersetzung target must be rejected');
  assert.equal(badZers.state, withSlave, 'the slave is not accidentally intimidated');
  assert.match(badZers.message, /Unknown Zersetzung target/);
});

test('a broken heir leaves the Domus roster and is committed to the asylum once', () => {
  const base = rich();
  const state: CampaignState = {
    ...base,
    currentOfficeId: 'custos_umbrae',
    dynasty: {
      ...base.dynasty,
      heirs: [
        {
          id: 'heir_t',
          name: 'Marcus Minor',
          gender: 'male',
          stats: base.characterStats,
          generation: 2,
          bornCycle: 0,
          ageCycles: 5,
          parentSpouseName: 'Livia',
          inheritedTraitIds: [],
          potentialStats: {},
          doctrineFocus: 'Martial',
          isDesignatedHeir: true,
          tutoringLevel: 0,
          affinity: 50,
          politicalStance: 'Iron Tyranny',
          autonomyMood: 'Harmonious',
          willingToJoinMission: false,
          psyche: 10,
        } as CampaignState['dynasty']['heirs'][number],
      ],
    },
  };

  const first = applyZersetzung(state, 'heir_t', 'heir', 'time_is_a_circle');
  assert.equal(first.ok, true);
  assert.equal(first.state.asylumInmates.length, 1, 'the collapse institutionalizes the heir');
  assert.equal(first.state.asylumInmates[0].originId, 'heir_t');
  assert.equal(first.state.dynasty.heirs.length, 0, 'the committed heir leaves the Domus roster');
  assert.match(first.message, /committed to the Insane Asylum/);
  assert.equal(first.state.remains?.length ?? 0, 0, 'institutionalization is not a death and leaves no corpse');

  // The roster no longer holds the heir, so a second strike is refused rather
  // than minting a duplicate inmate or corroding a phantom relationship.
  const second = applyZersetzung(first.state, 'heir_t', 'heir', 'time_is_a_circle');
  assert.equal(second.ok, false);
  assert.match(second.message, /Unknown family member/);
  assert.equal(second.state.asylumInmates.length, 1, 'no duplicate inmate is minted');
});

test('a legacy heir/asylum duplicate is reconciled without minting another inmate', () => {
  const base = rich();
  const heir = {
    id: 'heir_legacy',
    name: 'Marcus Legacy',
    gender: 'male' as const,
    stats: base.characterStats,
    generation: 2,
    bornCycle: 0,
    ageCycles: 5,
    parentSpouseName: 'Livia',
    inheritedTraitIds: [],
    potentialStats: {},
    doctrineFocus: 'Martial' as const,
    isDesignatedHeir: true,
    tutoringLevel: 0,
    affinity: 50,
    politicalStance: 'Iron Tyranny' as const,
    autonomyMood: 'Harmonious' as const,
    willingToJoinMission: false,
    psyche: 0,
  };
  const legacy: CampaignState = {
    ...base,
    currentOfficeId: 'custos_umbrae',
    dynasty: { ...base.dynasty, heirs: [heir] },
    asylumInmates: [
      {
        id: 'inmate_legacy_heir_legacy',
        name: heir.name,
        originKind: 'heir',
        originId: heir.id,
        psyche: 0,
        disorder: 'Mental breakdown',
        criminalRecord: 20,
        institutionalized: true,
        enslaved: false,
        tortured: false,
        committedCycle: 0,
      },
    ],
  };

  const res = applyZersetzung(legacy, heir.id, 'heir', 'intimidation');
  assert.equal(res.ok, true);
  assert.equal(res.state.dynasty.heirs.length, 0, 'the stale roster copy is removed');
  assert.equal(res.state.asylumInmates.length, 1, 'no second inmate is created');
  assert.match(res.message, /already committed to the Insane Asylum/);
});

test('Zersetzung against a rival faction uses the documented influence drop and disenfranchises at 20', () => {
  const baseState = rich();
  const faction = baseState.rivalFactions[0];
  const atThreshold: CampaignState = {
    ...baseState,
    currentOfficeId: 'custos_umbrae',
    rivalFactions: baseState.rivalFactions.map((f) =>
      f.id === faction.id ? { ...f, influence: 29, disenfranchised: false } : f
    ),
  };
  const res = applyZersetzung(atThreshold, faction.id, 'rival_faction', 'character_assassination');
  assert.equal(res.ok, true);
  const next = res.state.rivalFactions.find((f) => f.id === faction.id)!;
  assert.equal(next.influence, 14, 'Character Assassination deals 15 influence');
  assert.equal(next.disenfranchised, true, 'influence ≤ 20 disenfranchises');
});

test('black propaganda and deepfakes stain the sovereign, and psyche hits are exposed for UI parity', () => {
  const state = rich();
  const nation = state.nations[0];
  const res = spreadPropaganda(state, 'nation', nation.id, 'black_propaganda');
  assert.equal(res.ok, true);
  assert.equal(res.state.alignment.shadow, state.alignment.shadow + 5);
  assert.equal(res.state.alignment.tyranny, state.alignment.tyranny + 3);
  assert.match(res.state.markusBriefing, /black propaganda/i, 'the operation briefing survives the deed brand');

  assert.equal(zersetzungPsycheHit('time_is_a_circle'), 30);
  assert.equal(zersetzungPsycheHit('simple_sabotage'), 8);
  assert.equal(zersetzungPsycheHit('not_a_technique'), ZERSETZUNG_DEFAULT_PSYCHE_HIT);
});

test('invalid or non-finite State Control deltas are ignored', () => {
  const state = rich();
  assert.equal(adjustStateControl(state, Number.NaN), state, 'NaN is a no-op');
  assert.equal(adjustStateControl(state, Number.POSITIVE_INFINITY), state, 'Infinity is a no-op');
  const corrupt: CampaignState = { ...state, stateControl: Number.NaN };
  assert.equal(adjustStateControl(corrupt, 8).stateControl, 8, 'NaN control recovers from a clean base');
});

test('Propaganda and Zersetzung histories stay bounded at 40 newest records', () => {
  const seedPropaganda = Array.from({ length: 60 }, (_, i) => ({
    id: `prop_seed_${i}`,
    techniqueId: 'white_propaganda',
    techniqueName: 'White Propaganda',
    targetKind: 'atlantis' as const,
    targetId: 'atlantis',
    targetName: 'Atlantis',
    cycle: i,
    summary: `seed ${i}`,
  }));
  const withHistory = { ...rich(), propagandaCampaigns: seedPropaganda };
  const spread = spreadPropaganda(withHistory, 'atlantis', 'atlantis', 'white_propaganda');
  assert.equal(spread.ok, true);
  assert.equal(spread.state.propagandaCampaigns.length, 40);
  assert.ok(spread.state.propagandaCampaigns[0].id.startsWith('prop_'), 'newest record first');
  assert.equal(spread.state.propagandaCampaigns[39].id, 'prop_seed_38', 'oldest records are trimmed');

  const seedZersetzung = Array.from({ length: 60 }, (_, i) => ({
    id: `zers_seed_${i}`,
    techniqueId: 'character_assassination',
    techniqueName: 'Character Assassination',
    targetId: 'faction',
    targetKind: 'rival_faction' as const,
    targetName: 'Rival',
    cycle: i,
    summary: `seed ${i}`,
  }));
  const state = {
    ...rich(),
    currentOfficeId: 'custos_umbrae' as const,
    zersetzungRecords: seedZersetzung,
  };
  const faction = state.rivalFactions[0];
  const decomposed = applyZersetzung(state, faction.id, 'rival_faction', 'character_assassination');
  assert.equal(decomposed.ok, true);
  assert.equal(decomposed.state.zersetzungRecords.length, 40);
  assert.ok(decomposed.state.zersetzungRecords[0].id.startsWith('zers_'), 'newest record first');
  assert.equal(decomposed.state.zersetzungRecords[39].id, 'zers_seed_38', 'oldest records are trimmed');
});
