// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import { initialSpouseState } from './spouseDynamics';
import {
  MADCHEN_STRIKE_METHOD_TABLE,
  madchenStrikeMethodDef,
  madchenStrikeTier,
} from './madchenOperations';
import type { MadchenStrikeMethod } from './madchenOperations';
import { madchenStrike, madchenTargetList } from './madchenExecutions';
import type { MadchenStrikeTargetKind } from './madchenExecutions';
import { madchenBloodlust, madchenHeat } from './madchenOperations';
import { madchenNotoriety } from './madchenHell';
import type { AutonomousAgent, BeastCompanion, CampaignState, DynastyHeir } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

function heir(overrides: Partial<DynastyHeir> = {}): DynastyHeir {
  return {
    id: 'heir_blade',
    name: 'Sexta Vex',
    gender: 'female',
    stats: { might: 6, agility: 6, intellect: 5, charisma: 5, cunning: 4, resilience: 5 },
    generation: 2,
    bornCycle: 0,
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
    madchen: {
      enrolled: true,
      trainingCycles: 4,
      graduated: true,
      firstBloodCycle: 5,
      bloodlust: 60,
      heat: 0,
    },
    ...overrides,
  };
}

/** The executing Mädchen: enrolled, blooded, graduated, and hungry. */
const KILLER = heir();

/** A sibling — her own blood, and fair game once she is hungry enough. */
const SIBLING = heir({
  id: 'heir_brutus',
  name: 'Brutus Vex',
  gender: 'male',
  madchen: { enrolled: false, trainingCycles: 0, graduated: false },
});

const PET: BeastCompanion = {
  id: 'pet_mastiff',
  name: 'Cerberus',
  species: 'Molossian hound',
  origin: 'Pet',
  summary: 'A test hound.',
  costDinarii: 50,
  tamed: true,
  loyalty: 70,
  stats: { maxHp: 40, attack: 8, armor: 1, moveRange: 3 },
  abilityId: 'beast_bite',
};

const BEAST: BeastCompanion = {
  ...PET,
  id: 'beast_lupa',
  name: 'Lupa',
  origin: 'Wild Beast',
};

const CITIZEN: AutonomousAgent = {
  id: 'agent_casca',
  name: 'Casca Agrippina',
  gender: 'female',
  designation: 'CON-2',
  role: 'consiliarius_ethicorum',
  officeTitle: 'Tribune of the Third Watch',
  clauseRef: '§3.1 Civitas',
  status: 'Living Civic Life',
  location: 'Civic Quarter',
  energy: 80,
  loyalty: 55,
  dinarii: 40,
  ethicalScore: 0,
  currentActivity: 'Waiting at the forum.',
  activeMission: {
    id: 'am_casca',
    title: 'Watch the Forum',
    kind: 'audit',
    targetNationId: 'europa',
    progress: 0,
    rewardDinarii: 20,
    summary: 'Keeps an eye on the crowd.',
  },
  completedMissions: 0,
  relationship: { affinity: 20, bondStatus: 'Confidant', owedFavors: 0, lastInteraction: 'Shared a rumor.' },
};

function campaign(over: Partial<CampaignState> = {}): CampaignState {
  const base = createInitialCampaign(PROFILE);
  return {
    ...base,
    cycle: 7,
    dinarii: 1000,
    dynasty: {
      ...base.dynasty,
      heirs: [KILLER, SIBLING],
      spouseName: 'Livia Vex',
      spouseAgentId: 'agent_livia',
      marriedCycle: 3,
    },
    spouseState: { ...initialSpouseState() },
    pets: [],
    activePetId: null,
    ...over,
  };
}

/** Set the killer's bloodlust (and optionally other madchen fields). */
function withKiller(
  state: CampaignState,
  patch: Partial<NonNullable<DynastyHeir['madchen']>>,
  heirId: string = KILLER.id
): CampaignState {
  return {
    ...state,
    dynasty: {
      ...state.dynasty,
      heirs: state.dynasty.heirs.map((h) => (h.id === heirId ? { ...h, madchen: { ...h.madchen!, ...patch } } : h)),
    },
  };
}

function kinds(state: CampaignState, heirId: string = KILLER.id): MadchenStrikeTargetKind[] {
  return madchenTargetList(state, heirId).map((t) => t.kind);
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  [
    'the strike method table rides the bloodlust rungs: one method per tier above Cold, each priced, heated, and deed-booked',
    () => {
      assert.deepEqual(Object.keys(MADCHEN_STRIKE_METHOD_TABLE).sort(), [
        'assassinate',
        'humiliate',
      ]);
      assert.deepEqual(
        {
          tier: MADCHEN_STRIKE_METHOD_TABLE.humiliate.tier,
          bloodlust: MADCHEN_STRIKE_METHOD_TABLE.humiliate.bloodlust,
          cost: MADCHEN_STRIKE_METHOD_TABLE.humiliate.cost,
          chance: MADCHEN_STRIKE_METHOD_TABLE.humiliate.baseChance,
          delta: MADCHEN_STRIKE_METHOD_TABLE.humiliate.bloodlustDelta,
          heat: MADCHEN_STRIKE_METHOD_TABLE.humiliate.heat,
          notoriety: MADCHEN_STRIKE_METHOD_TABLE.humiliate.notoriety,
          ethics: MADCHEN_STRIKE_METHOD_TABLE.humiliate.ethics,
          deed: MADCHEN_STRIKE_METHOD_TABLE.humiliate.deed,
        },
        { tier: 'hungry', bloodlust: 25, cost: 25, chance: 0.65, delta: 10, heat: 4, notoriety: 6, ethics: -6, deed: 'arena_humiliation' }
      );
      assert.deepEqual(
        {
          tier: MADCHEN_STRIKE_METHOD_TABLE.assassinate.tier,
          bloodlust: MADCHEN_STRIKE_METHOD_TABLE.assassinate.bloodlust,
          cost: MADCHEN_STRIKE_METHOD_TABLE.assassinate.cost,
          chance: MADCHEN_STRIKE_METHOD_TABLE.assassinate.baseChance,
          delta: MADCHEN_STRIKE_METHOD_TABLE.assassinate.bloodlustDelta,
          heat: MADCHEN_STRIKE_METHOD_TABLE.assassinate.heat,
          notoriety: MADCHEN_STRIKE_METHOD_TABLE.assassinate.notoriety,
          ethics: MADCHEN_STRIKE_METHOD_TABLE.assassinate.ethics,
          deed: MADCHEN_STRIKE_METHOD_TABLE.assassinate.deed,
        },
        { tier: 'berserk', bloodlust: 95, cost: 120, chance: 0.45, delta: 40, heat: 20, notoriety: 18, ethics: -25, deed: 'assassination' }
      );
      assert.equal(madchenStrikeMethodDef('assassinate'), MADCHEN_STRIKE_METHOD_TABLE.assassinate);
      assert.equal(
        madchenStrikeMethodDef('nonsense' as MadchenStrikeMethod),
        MADCHEN_STRIKE_METHOD_TABLE.humiliate
      );
      assert.equal(madchenStrikeTier('humiliate').id, 'hungry');
      assert.equal(madchenStrikeTier('assassinate').id, 'berserk');
    },
  ],
  [
    'madchenTargetList widens the roster: citizens, beasts, pets, family, and the psychiatrist — never herself',
    () => {
      const state = campaign({
        autonomousAgents: [CITIZEN, { ...CITIZEN, id: 'agent_livia', name: 'Livia Vex' }],
        pets: [PET, BEAST],
        activePetId: PET.id,
        familyPsychiatrist: { hired: true, quality: 3, cycles: 0, treated: [] },
      });
      const targets = madchenTargetList(state, KILLER.id);
      const byId = new Map(targets.map((t) => [t.id, t]));
      assert.equal(byId.get(KILLER.id), undefined, 'the executor is never her own target');
      assert.deepEqual(byId.get(SIBLING.id), { id: SIBLING.id, name: 'Brutus Vex', kind: 'heir' });
      assert.deepEqual(byId.get('spouse'), { id: 'spouse', name: 'Livia Vex', kind: 'spouse' });
      assert.deepEqual(byId.get(PET.id), { id: PET.id, name: 'Cerberus', kind: 'pet' });
      assert.deepEqual(byId.get(BEAST.id), { id: BEAST.id, name: 'Lupa', kind: 'beast' });
      assert.deepEqual(byId.get(CITIZEN.id), { id: CITIZEN.id, name: 'Casca Agrippina', kind: 'citizen' });
      assert.deepEqual(byId.get('psychiatrist'), { id: 'psychiatrist', name: 'The Family Psychiatrist', kind: 'psychiatrist' });
      // The consort is the only agent_livia entry — she is not double-listed as a citizen.
      const agentLivia = targets.filter((t) => t.id === 'agent_livia');
      assert.equal(agentLivia.length, 0, 'the consort appears once, under her own name');
      // The rotating forum faces still walk the list.
      const rotating = targets.filter((t) => t.id.startsWith('madchen_citizen_'));
      assert.equal(rotating.length, 4);
      assert.deepEqual(kinds(state), [
        'heir',
        'spouse',
        'pet',
        'beast',
        'citizen',
        'citizen',
        'citizen',
        'citizen',
        'citizen',
        'psychiatrist',
      ]);
      assert.deepEqual(madchenTargetList(state, KILLER.id), targets, 'deterministic for the same cycle');
    },
  ],
  [
    'an un-hired alienist and a runaway consort simply absent themselves from the roster',
    () => {
      const bare = campaign({ familyPsychiatrist: null, autonomousAgents: [] });
      const noSpouse = {
        ...bare,
        dynasty: { ...bare.dynasty, spouseName: null, spouseAgentId: null, marriedCycle: null },
      };
      assert.equal(kinds(noSpouse).includes('psychiatrist'), false);
      assert.equal(kinds(noSpouse).includes('spouse'), false);
      assert.deepEqual(kinds(noSpouse), ['heir', 'citizen', 'citizen', 'citizen', 'citizen']);
      const runaway = {
        ...bare,
        spouseState: { ...initialSpouseState(), runaway: true },
      };
      assert.equal(kinds(runaway).includes('spouse'), false, 'a runaway consort is gone');
      assert.equal(kinds(runaway).includes('psychiatrist'), false);
      assert.equal(kinds(bare).includes('spouse'), true);
      assert.deepEqual(kinds(bare), ['heir', 'spouse', 'citizen', 'citizen', 'citizen', 'citizen']);
    },
  ],
  [
    'the hunger gate: humiliate refuses at 24 bloodlust and answers at 25, with an in-world reason',
    () => {
      const below = campaign({ dinarii: 500 });
      const underfed = withKiller(below, { bloodlust: 24, heat: 0 });
      const refused = madchenStrike(underfed, KILLER.id, SIBLING.id, 'humiliate', { roll: 0 });
      assert.equal(refused.ok, false);
      assert.equal(refused.outcome, 'refused');
      assert.equal(refused.state, underfed, 'a refusal changes nothing');
      assert.match(refused.message, /Humiliate is Hungry work/);
      assert.match(refused.message, /24\/100/);
      assert.match(refused.message, /wakes at 25/);
      const fed = withKiller(below, { bloodlust: 25, heat: 0 });
      const strike = madchenStrike(fed, KILLER.id, SIBLING.id, 'humiliate', { roll: 0 });
      assert.equal(strike.ok, true);
      assert.equal(strike.outcome, 'success');
    },
  ],
  [
    'each rung gates in turn: humiliation at 24, the knife at 94 — both refused with their tier named',
    () => {
      const gates: Array<{ method: MadchenStrikeMethod; bloodlust: number; tier: string; min: number }> = [
        { method: 'humiliate', bloodlust: 24, tier: 'Hungry', min: 25 },
        { method: 'assassinate', bloodlust: 94, tier: 'Berserk', min: 95 },
      ];
      for (const gate of gates) {
        const starved = withKiller(campaign(), { bloodlust: gate.bloodlust, heat: 0 });
        const refused = madchenStrike(starved, KILLER.id, SIBLING.id, gate.method, { roll: 0 });
        assert.equal(refused.ok, false);
        assert.equal(refused.outcome, 'refused');
        assert.equal(refused.state, starved);
        assert.match(refused.message, new RegExp(`is ${gate.tier} work`));
        assert.match(refused.message, new RegExp(`wakes at ${gate.min}`));
        const fed = withKiller(campaign(), { bloodlust: gate.min, heat: 0 });
        const strike = madchenStrike(fed, KILLER.id, SIBLING.id, gate.method, { roll: 0 });
        assert.equal(strike.ok, true);
        assert.equal(strike.outcome, 'success');
      }
    },
  ],
  [
    'a successful assassinate on a sibling removes her blood from the dynasty and books every ledger',
    () => {
      const hungry = withKiller(campaign(), { bloodlust: 95, heat: 0, notoriety: 0 });
      const before = madchenNotoriety(hungry.dynasty.heirs.find((h) => h.id === KILLER.id)!);
      const res = madchenStrike(hungry, KILLER.id, SIBLING.id, 'assassinate', { roll: 0 });
      assert.equal(res.ok, true);
      assert.equal(res.success, true);
      assert.equal(res.outcome, 'success');
      assert.equal(res.state.dynasty.heirs.length, 1, 'the sibling is dead');
      assert.equal(res.state.dynasty.heirs[0].id, KILLER.id);
      assert.equal(res.state.dinarii, 1000 - 120);
      const killer = res.state.dynasty.heirs[0];
      assert.equal(madchenBloodlust(killer), 95 - 40);
      assert.equal(madchenHeat(killer), 20);
      assert.equal(madchenNotoriety(killer), before + 18);
      assert.equal(res.state.ethicalScore, (hungry.ethicalScore ?? 0) - 25);
      assert.deepEqual(res.state.deeds[0].kind, 'assassination');
      assert.match(res.state.deeds[0].note, /Sexta Vex assassinated Brutus Vex \u2014 her own blood\./);
      assert.equal(res.state.markusBriefing, res.message);
      assert.match(res.message, /Sexta Vex assassinated Brutus Vex/);
      assert.match(res.message, /Bloodlust 55\/100, heat 20, notoriety 18\./);
    },
  ],
  [
    'a failed assassinate leaves the victim alive: coin spent, heat +14, bloodlust residue +5, no deed',
    () => {
      const hungry = withKiller(campaign(), { bloodlust: 95, heat: 0, notoriety: 12 });
      const res = madchenStrike(hungry, KILLER.id, SIBLING.id, 'assassinate', { roll: 0.99 });
      assert.equal(res.ok, true);
      assert.equal(res.success, false);
      assert.equal(res.outcome, 'failure');
      assert.equal(res.state.dynasty.heirs.length, 2, 'the victim survived');
      assert.equal(res.state.dinarii, 880);
      const killer = res.state.dynasty.heirs.find((h) => h.id === KILLER.id)!;
      assert.equal(madchenBloodlust(killer), 95 - 40 + 5);
      assert.equal(madchenHeat(killer), 14);
      assert.equal(madchenNotoriety(killer), 12, 'failure books no notoriety');
      assert.equal(res.state.ethicalScore, hungry.ethicalScore, 'failure books no ethics');
      assert.equal(res.state.deeds.length, hungry.deeds.length, 'failure writes no deed');
      assert.match(res.message, /fails\. The coin is gone; heat rises to 14\./);
    },
  ],
  [
    'a successful assassinate on a citizen agent removes her from the Polity roster; a forum face vanishes without one',
    () => {
      const base = campaign({ autonomousAgents: [CITIZEN] });
      const hungry = withKiller(base, { bloodlust: 95, heat: 0 });
      const res = madchenStrike(hungry, KILLER.id, CITIZEN.id, 'assassinate', { roll: 0 });
      assert.equal(res.ok, true);
      assert.equal(res.state.autonomousAgents.length, 0, 'the citizen agent is gone');
      assert.match(res.state.deeds[0].note, /Sexta Vex assassinated Casca Agrippina \u2014 a citizen of the forum\./);
      const rotating = madchenTargetList(base, KILLER.id).find((t) => t.id.startsWith('madchen_citizen_'))!;
      const res2 = madchenStrike(hungry, KILLER.id, rotating.id, 'assassinate', { roll: 0 });
      assert.equal(res2.ok, true);
      assert.equal(res2.state.autonomousAgents.length, 1, 'a rotating forum face is not a roster agent');
      assert.equal(res2.state.dynasty.heirs.length, 2);
    },
  ],
  [
    'a successful assassinate on a pet or a wild beast removes it from the house and clears the active pet',
    () => {
      const base = campaign({ pets: [PET, BEAST], activePetId: PET.id });
      const hungry = withKiller(base, { bloodlust: 95, heat: 0 });
      const pet = madchenStrike(hungry, KILLER.id, PET.id, 'assassinate', { roll: 0 });
      assert.equal(pet.ok, true);
      assert.deepEqual(pet.state.pets.map((p) => p.id), [BEAST.id]);
      assert.equal(pet.state.activePetId, null, 'the active pet pointer is cleared');
      assert.match(pet.state.deeds[0].note, /Cerberus \u2014 a household pet\./);
      const beastBase = withKiller(pet.state, { bloodlust: 95, heat: 0 });
      const beast = madchenStrike(beastBase, KILLER.id, BEAST.id, 'assassinate', { roll: 0 });
      assert.equal(beast.ok, true);
      assert.deepEqual(beast.state.pets, []);
      const lastDeed = beast.state.deeds[beast.state.deeds.length - 1];
      assert.match(lastDeed.note, /Lupa \u2014 a wild beast of the house\./);
    },
  ],
  [
    'the consort is fair game: a successful assassinate empties the marriage',
    () => {
      const base = campaign({ spouseState: { ...initialSpouseState() } });
      const hungry = withKiller(base, { bloodlust: 95, heat: 0 });
      const res = madchenStrike(hungry, KILLER.id, 'spouse', 'assassinate', { roll: 0 });
      assert.equal(res.ok, true);
      assert.equal(res.state.dynasty.spouseName, null);
      assert.equal(res.state.dynasty.spouseAgentId, null);
      assert.equal(res.state.dynasty.marriedCycle, null);
      assert.match(res.state.deeds[0].note, /Sexta Vex assassinated Livia Vex \u2014 the consort\./);
    },
  ],
  [
    'the family psychiatrist is fair game: a successful assassinate empties the post',
    () => {
      const base = campaign({ familyPsychiatrist: { hired: true, quality: 3, cycles: 1, treated: [] } });
      const hungry = withKiller(base, { bloodlust: 95, heat: 0 });
      const res = madchenStrike(hungry, KILLER.id, 'psychiatrist', 'assassinate', { roll: 0 });
      assert.equal(res.ok, true);
      assert.equal(res.state.familyPsychiatrist, null);
      assert.match(res.state.deeds[0].note, /The Family Psychiatrist \u2014 the family psychiatrist\./);
    },
  ],
  [
    'humiliation books its deed and spares the target',
    () => {
      const humiliate = madchenStrike(
        withKiller(campaign({ autonomousAgents: [CITIZEN] }), { bloodlust: 25, heat: 0 }),
        KILLER.id,
        CITIZEN.id,
        'humiliate',
        { roll: 0 }
      );
      assert.equal(humiliate.ok, true);
      assert.equal(humiliate.state.autonomousAgents.length, 1, 'humiliation does not kill');
      assert.deepEqual(humiliate.state.deeds[0].kind, 'arena_humiliation');
      assert.match(humiliate.state.deeds[0].note, /Sexta Vex humiliated Casca Agrippina/);
    },
  ],
  [
    'refusals are honest and change nothing: unenrolled, unblooded, hot cell, empty purse, unknown target',
    () => {
      const base = campaign();
      const reasons: Array<{ state: CampaignState; target: string; method: MadchenStrikeMethod; pattern: RegExp }> = [
        {
          state: withKiller(base, { enrolled: false }, KILLER.id),
          target: SIBLING.id,
          method: 'humiliate',
          pattern: /not enrolled as a M\u00e4dchen/,
        },
        {
          state: withKiller(base, { firstBloodCycle: undefined }),
          target: SIBLING.id,
          method: 'humiliate',
          pattern: /First Blood/,
        },
        {
          state: withKiller(base, { heat: 80 }),
          target: SIBLING.id,
          method: 'humiliate',
          pattern: /Heat is too high \(80\/100\)/,
        },
        {
          state: withKiller({ ...base, dinarii: 10 }, { bloodlust: 25 }),
          target: SIBLING.id,
          method: 'humiliate',
          pattern: /needs 25 DA; you have 10/,
        },
        {
          state: withKiller(base, { bloodlust: 95 }),
          target: 'nobody',
          method: 'assassinate',
          pattern: /No such target/,
        },
      ];
      for (const reason of reasons) {
        const res = madchenStrike(reason.state, KILLER.id, reason.target, reason.method, { roll: 0 });
        assert.equal(res.ok, false, reason.pattern.source);
        assert.equal(res.outcome, 'refused');
        assert.equal(res.success, false);
        assert.equal(res.state, reason.state, 'a refusal returns the same state reference');
        assert.match(res.message, reason.pattern);
      }
    },
  ],
];

test('madchenFairGame.test.ts — 14 cases', async () => {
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
    return '  - ' + caseName + ': ' + message;
  });
  throw new Error(
    failures.length + ' of ' + CASES.length + ' case(s) failed in ' + 'madchenFairGame.test.ts' + ':\n' + lines.join('\n'),
    { cause: failures.map(({ error }) => error) }
  );
});
