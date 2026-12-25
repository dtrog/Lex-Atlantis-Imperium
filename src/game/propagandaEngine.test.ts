// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  DOMESTIC_PROPAGANDA_EFFECTS,
  PROPAGANDA_TECHNIQUES,
  ZERSETZUNG_DEFAULT_PSYCHE_HIT,
  ZERSETZUNG_TECHNIQUES,
  domesticPropagandaSummary,
  spreadPropaganda,
  applyZersetzung,
  VERDICT_BELIEF_LINES,
  verdictBeliefLine,
  adjustStateControl,
  zersetzungPsycheHit,
} from './propagandaEngine';
import { computeBrands } from './deedsEngine';
import { spawnOperative, stepOperatives } from './operativeEngine';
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

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['propaganda spreads doctrine into a foreign nation', () => {
  const state = rich();
  const nation = state.nations.find((n) => n.stance === 'hostile')!;
  const res = spreadPropaganda(state, 'nation', nation.id, 'black_propaganda');
  assert.equal(res.ok, true);
  const n = res.state.nations.find((x) => x.id === nation.id)!;
  assert.ok((n.doctrineSpread ?? 0) > 0, 'doctrine spreads');
  assert.ok(n.stability < nation.stability, 'stability is shaken');
  assert.equal(res.state.propagandaCampaigns.length, 1);
  assert.ok(computeBrands(res.state).includes('Propagandist'), 'branded a Propagandist');
}],
  ['domestic propaganda raises Dominance and State Control', () => {
  const state = rich();
  const res = spreadPropaganda(state, 'atlantis', 'atlantis', 'white_propaganda');
  assert.equal(res.ok, true);
  assert.ok(res.state.dominance > state.dominance);
  assert.ok(res.state.stateControl > state.stateControl);
}],
  ['domestic propaganda effect is tiered by technique kind (W2-DARK-03)', () => {
  // Every technique must pay its own tier: white truth sways most, the dark
  // crafts trade on State Control — 60 DA of white truth is no longer the
  // same lever as 170 DA of memetic warfare.
  for (const technique of PROPAGANDA_TECHNIQUES) {
    const state = rich();
    const before = { dominance: state.dominance, stateControl: state.stateControl };
    const res = spreadPropaganda(state, 'atlantis', 'atlantis', technique.id);
    assert.equal(res.ok, true, `${technique.id} broadcasts`);
    const expected = DOMESTIC_PROPAGANDA_EFFECTS[technique.kind];
    assert.equal(
      res.state.dominance - before.dominance,
      expected.dominance,
      `${technique.id} pays +${expected.dominance} Dominance at home`,
    );
    assert.equal(
      res.state.stateControl - before.stateControl,
      expected.stateControl,
      `${technique.id} pays +${expected.stateControl} State Control at home`,
    );
    const record = res.state.propagandaCampaigns[0];
    assert.ok(
      record.summary.includes(`+${expected.dominance}% Dominance, +${expected.stateControl} State Control`),
      `${technique.id} ledger quotes its own tier`,
    );
    // Wave 89 — the craft also buys its own belief vector, quoted in the receipt.
    assert.deepEqual(
      res.state.propagandaBelief,
      expected.belief,
      `${technique.id} writes its belief vector at home`
    );
    assert.equal(
      record.summary,
      domesticPropagandaSummary(technique.name, expected),
      `${technique.id} ledger quotes its own belief deltas`
    );
  }
  // The white/black asymmetry is the point of the fix.
  assert.ok(DOMESTIC_PROPAGANDA_EFFECTS.white.dominance > DOMESTIC_PROPAGANDA_EFFECTS.black.dominance);
  assert.ok(DOMESTIC_PROPAGANDA_EFFECTS.black.stateControl > DOMESTIC_PROPAGANDA_EFFECTS.white.stateControl);
}],
  ['Wave 89 — belief accumulates with each domestic broadcast and clamps at 100', () => {
  let state = { ...rich(), dinarii: 100_000 };
  for (let i = 0; i < 30; i++) state = spreadPropaganda(state, 'atlantis', 'atlantis', 'memetic_warfare').state;
  assert.deepEqual(state.propagandaBelief, { trust: -100, fear: 100, resentment: 60 });
  const before = state.propagandaBelief;
  state = spreadPropaganda(state, 'atlantis', 'atlantis', 'white_propaganda').state;
  assert.deepEqual(state.propagandaBelief, {
    trust: Math.max(-100, before.trust + DOMESTIC_PROPAGANDA_EFFECTS.white.belief.trust),
    fear: 100,
    resentment: Math.max(0, before.resentment + DOMESTIC_PROPAGANDA_EFFECTS.white.belief.resentment),
  });
}],
  ['propaganda against a rival faction drains its influence', () => {
  const state = rich();
  const faction = state.rivalFactions[0];
  const res = spreadPropaganda(state, 'rival_faction', faction.id, 'deepfake_persona');
  assert.equal(res.ok, true);
  assert.ok(res.state.rivalFactions.find((f) => f.id === faction.id)!.influence < faction.influence);
}],
  ['Zersetzung decomposes family, citizens and slaves', () => {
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
}],
  ['tightening state control raises tyranny and opposition', () => {
  const state = rich();
  const next = adjustStateControl(state, 20);
  assert.equal(next.stateControl, state.stateControl + 20);
  assert.ok(next.alignment.tyranny > state.alignment.tyranny);
  assert.ok(next.oppositionPower > state.oppositionPower);
  assert.match(next.markusBriefing, /tightened to 30%/, 'the lever reports its result');

  const cap = adjustStateControl(next, 200);
  assert.equal(cap.stateControl, 100, 'state control is capped');
}],
  ['relaxing state control recedes tyranny and opposition (symmetric openness benefit)', () => {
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
}],
  ['propaganda techniques are all distinct and defined', () => {
  assert.ok(PROPAGANDA_TECHNIQUES.length >= 6);
  assert.ok(ZERSETZUNG_TECHNIQUES.length >= 6);
  assert.equal(new Set(PROPAGANDA_TECHNIQUES.map((t) => t.id)).size, PROPAGANDA_TECHNIQUES.length);
  assert.equal(new Set(ZERSETZUNG_TECHNIQUES.map((t) => t.id)).size, ZERSETZUNG_TECHNIQUES.length);
}],
  ['unknown target kinds are refused instead of silently applying a different effect', () => {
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
}],
  ['a broken heir leaves the Domus roster and is committed to the asylum once', () => {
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
}],
  ['a legacy heir/asylum duplicate is reconciled without minting another inmate', () => {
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
}],
  ['duplicate legacy asylum records for a collapsed heir are reconciled to one', () => {
  const base = rich();
  const heir = {
    id: 'heir_dup',
    name: 'Marcus Duplicatus',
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
  const inmate = (id: string) => ({
    id,
    name: heir.name,
    originKind: 'heir' as const,
    originId: heir.id,
    psyche: 0,
    disorder: 'Mental breakdown',
    criminalRecord: 20,
    institutionalized: true,
    enslaved: false,
    tortured: false,
    committedCycle: 0,
  });
  const legacy: CampaignState = {
    ...base,
    currentOfficeId: 'custos_umbrae',
    dynasty: { ...base.dynasty, heirs: [heir] },
    asylumInmates: [inmate('inmate_dup_a'), inmate('inmate_dup_b')],
  };

  const res = applyZersetzung(legacy, heir.id, 'heir', 'intimidation');
  assert.equal(res.ok, true);
  assert.equal(res.state.dynasty.heirs.length, 0, 'the stale roster copy leaves the Domus');
  assert.equal(res.state.asylumInmates.length, 1, 'duplicate legacy records collapse to one');
  assert.equal(res.state.asylumInmates[0].originId, heir.id);
}],
  ['Zersetzung against a rival faction uses the documented influence drop and disenfranchises at 20', () => {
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
}],
  ['black propaganda and deepfakes stain the sovereign, and psyche hits are exposed for UI parity', () => {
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
}],
  ['invalid or non-finite State Control deltas are ignored', () => {
  const state = rich();
  assert.equal(adjustStateControl(state, Number.NaN), state, 'NaN is a no-op');
  assert.equal(adjustStateControl(state, Number.POSITIVE_INFINITY), state, 'Infinity is a no-op');
  const corrupt: CampaignState = { ...state, stateControl: Number.NaN };
  assert.equal(adjustStateControl(corrupt, 8).stateControl, 8, 'NaN control recovers from a clean base');
}],
  ['the Zersetzung and Vox Atlantis guides list every technique at its engine cost', () => {
  const doc = readFileSync(join(process.cwd(), 'doctrine/zersetzung-and-propaganda.md'), 'utf8');
  const lines = doc.split('\n');

  assert.match(doc, /all eleven techniques of \*Zersetzung\*/);
  assert.match(doc, /the eight broadcasts of \*Vox Atlantis\*/);
  assert.equal(ZERSETZUNG_TECHNIQUES.length, 11, 'the guide promises eleven techniques');
  assert.equal(PROPAGANDA_TECHNIQUES.length, 8, 'the guide promises eight broadcasts');

  for (const technique of ZERSETZUNG_TECHNIQUES) {
    const row = lines.find((line) => line.includes(`**${technique.name}**`));
    assert.ok(row, `${technique.name} is missing from the Zersetzung table`);
    assert.ok(row!.includes(`\`${technique.costDinarii} DA\``), `${technique.name} cost drifted from ${technique.costDinarii} DA`);
  }
  for (const technique of PROPAGANDA_TECHNIQUES) {
    const row = lines.find((line) => line.includes(`**${technique.name}**`));
    assert.ok(row, `${technique.name} is missing from the Vox Atlantis table`);
    assert.ok(row!.includes(`\`${technique.costDinarii} DA\``), `${technique.name} cost drifted from ${technique.costDinarii} DA`);
  }
}],
  ['every Zersetzung technique applies the psyche damage printed in the guide', () => {
  const expected: Record<string, number> = {
    character_assassination: 18,
    social_isolation: 16,
    rumor_seeding: 12,
    relationship_sabotage: 20,
    intimidation: 10,
    discrediting: 14,
    dead_bird: 16,
    pebble_counters: 22,
    time_is_a_circle: 30,
    hiring_actors: 26,
    simple_sabotage: 8,
  };
  assert.equal(Object.keys(expected).length, ZERSETZUNG_TECHNIQUES.length);
  for (const technique of ZERSETZUNG_TECHNIQUES) {
    assert.equal(zersetzungPsycheHit(technique.id), expected[technique.id], `${technique.name} psyche hit`);
  }
  assert.equal(zersetzungPsycheHit('not_a_technique'), ZERSETZUNG_DEFAULT_PSYCHE_HIT);
}],
  ['Zersetzung3D renders the engine psyche table, fracture language, and phase reset', () => {
  const source = readFileSync(join(process.cwd(), 'src/components/Zersetzung3D.tsx'), 'utf8');
  assert.match(source, /import \{ ZERSETZUNG_TECHNIQUES, zersetzungPsycheHit \} from '\.\.\/game\/propagandaEngine';/);
  assert.match(source, /zersetzungPsycheHit\(techniqueId\)/);
  assert.match(source, /const FRACTURE_THRESHOLD = 22;/);
  assert.match(source, /\? 'WILL FRACTURED' : 'WILL STRAINED'/);
  assert.match(source, /PSYCHE −\{psycheHit\}/);
  assert.match(source, /setPhase\('opening'\)/);
  assert.doesNotMatch(source, /PSYCHE_HIT\s*=/, 'the overlay must not duplicate the engine table');
}],
  ['Zersetzung and propaganda deeds carry the documented weight without touching Ethical Score', () => {
  const state = rich();
  const faction = state.rivalFactions[0];

  const decomposed = applyZersetzung(
    { ...state, currentOfficeId: 'custos_umbrae' },
    faction.id,
    'rival_faction',
    'character_assassination'
  );
  assert.equal(decomposed.ok, true);
  assert.equal(decomposed.state.alignment.shadow, state.alignment.shadow + 3, '+3 Shadow per strike');
  const zersetzungDeed = decomposed.state.deeds[decomposed.state.deeds.length - 1];
  assert.equal(zersetzungDeed.kind, 'zersetzung');
  assert.equal(zersetzungDeed.ethical, -16, 'the Zersetzer deed weighs -16');
  assert.equal(decomposed.state.ethicalScore, state.ethicalScore, 'the deed feeds Notoriety, not Ethical Score');
  assert.ok(decomposed.state.notoriety > state.notoriety, 'Notoriety rises from the deed weight');

  const broadcast = spreadPropaganda(state, 'nation', state.nations[0].id, 'black_propaganda');
  assert.equal(broadcast.ok, true);
  const propagandaDeed = broadcast.state.deeds[broadcast.state.deeds.length - 1];
  assert.equal(propagandaDeed.kind, 'propaganda');
  assert.equal(propagandaDeed.ethical, -10, 'the Propagandist deed weighs -10');
  assert.equal(broadcast.state.ethicalScore, state.ethicalScore, 'broadcasts do not directly subtract Ethical Score');
}],
  ['Propaganda and Zersetzung histories stay bounded at 40 newest records', () => {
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
}],
  ['Wave 99 — a rival legation is decomposed once per cycle, at full price only once', () => {
  const base = rich();
  const faction = base.rivalFactions.find((f) => !f.disenfranchised)!;
  const state: CampaignState = {
    ...base,
    dinarii: 460,
    currentOfficeId: 'custos_umbrae',
    rivalFactions: base.rivalFactions.map((f) => (f.id === faction.id ? { ...f, influence: 78, disenfranchised: false } : f)),
  };
  const shadow = state.alignment.shadow;
  const deed = state.deeds.length;
  const record = state.zersetzungRecords?.length ?? 0;
  const first = applyZersetzung(state, faction.id, 'rival_faction', 'simple_sabotage');
  assert.equal(first.ok, true, first.message);
  let cur = first.state;
  for (let i = 0; i < 6; i += 1) {
    const again = applyZersetzung(cur, faction.id, 'rival_faction', 'simple_sabotage');
    assert.equal(again.ok, false, 'second and later clicks in the same cycle are refused');
    assert.match(again.message, /already decomposed this cycle/);
    assert.equal(again.state, cur, 'refusal leaves the campaign untouched');
  }
  const f = cur.rivalFactions.find((x) => x.id === faction.id)!;
  assert.equal(cur.dinarii, 415, 'only one 45 DA payment');
  assert.equal(cur.alignment.shadow, shadow + 3, 'only one Shadow stain');
  assert.equal(cur.stats.schemesExecuted, state.stats.schemesExecuted + 1);
  assert.equal(cur.stats.rivalSchemesExecuted, state.stats.rivalSchemesExecuted + 1);
  assert.equal(cur.stats.rivalStrikeCycle, cur.cycle);
  assert.equal(cur.deeds.length, deed + 1);
  assert.equal(cur.zersetzungRecords?.length ?? 0, record + 1);
  assert.equal(f.influence, 69, 'only one -9 strike');
  assert.equal(f.disenfranchised, false);
  // Next cycle the legation is fair game again.
  const next = applyZersetzung({ ...cur, cycle: cur.cycle + 1 }, faction.id, 'rival_faction', 'simple_sabotage');
  assert.equal(next.ok, true, next.message);
  assert.equal(next.state.dinarii, 370);
  // The lock is rival-only: decomposing a citizen is not blocked by it.
  const citizen = { ...cur.autonomousAgents[0]!, id: 'agent_x' };
  const other = applyZersetzung({ ...cur, autonomousAgents: [citizen] }, 'agent_x', 'agent', 'simple_sabotage');
  assert.equal(other.ok, true, other.message);
}],
  ['Wave 99 — a Zersetzer stepping after a manual rival strike in the same cycle pays nothing', () => {
  const before = spawnOperative({ ...rich(), currentOfficeId: 'custos_umbrae' }, 'zersetzung').state;
  const faction = before.rivalFactions.find((f) => !f.disenfranchised)!;
  const manual = applyZersetzung(before, faction.id, 'rival_faction', 'simple_sabotage');
  assert.equal(manual.ok, true, manual.message);
  const struck = manual.state;
  const snapshot = {
    dinarii: struck.dinarii,
    shadow: struck.alignment.shadow,
    schemes: struck.stats.schemesExecuted,
    rivalSchemes: struck.stats.rivalSchemesExecuted,
    records: struck.zersetzungRecords?.length ?? 0,
    influence: struck.rivalFactions.map((f) => f.influence),
  };
  const after = stepOperatives(struck);
  assert.equal(after.dinarii, snapshot.dinarii, 'no 65 DA burn after the manual strike');
  assert.equal(after.alignment.shadow, snapshot.shadow);
  assert.equal(after.stats.schemesExecuted, snapshot.schemes);
  assert.equal(after.stats.rivalSchemesExecuted, snapshot.rivalSchemes);
  assert.equal(after.zersetzungRecords?.length ?? 0, snapshot.records);
  assert.deepEqual(after.rivalFactions.map((f) => f.influence), snapshot.influence);
  assert.match(after.operatives[0].lastResult, /already decomposed this cycle/);
  const stripped: CampaignState = { ...after, operatives: struck.operatives };
  assert.deepEqual(stripped, struck, 'nothing but the operative bookkeeping changes');
}],
  ['Wave 99 — each arena verdict carries its one-line belief consequence', () => {
  assert.equal(verdictBeliefLine('slay'), VERDICT_BELIEF_LINES.slay);
  assert.match(VERDICT_BELIEF_LINES.slay, /fear rises in the Forum/);
  assert.match(VERDICT_BELIEF_LINES.spare, /trust rises in the Forum/);
  assert.match(VERDICT_BELIEF_LINES.humiliate, /resentment rises in the Forum/);
  assert.equal(verdictBeliefLine('unknown'), null);
  assert.equal(verdictBeliefLine(undefined), null);
  assert.equal(verdictBeliefLine(null), null);
  assert.equal(verdictBeliefLine(7), null);
}],
];





















test('propagandaEngine.test.ts — 24 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'propagandaEngine.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
