// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import { moralAffinity, moralAlignment } from './morality';
import {
  abolishEugenics,
  democratizeSociety,
  emancipateSlaves,
  healPsyche,
  humanitarianAid,
  pardonPrisoners,
  proposeAlliance,
  rehabilitateInmate,
  tryOwnOfficers,
} from './benevolenceEngine';
import { capturePrisoner } from './tortureEngine';
import { normalizeCampaign } from './saveSystem';
import { isHeirFit, listUnfitHeirs } from './eugenicsEngine';
import type { CampaignState, DynastyHeir } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['moral alignment and affinity: like meets like', () => {
  assert.equal(moralAlignment({ ...createInitialCampaign(PROFILE), ethicalScore: 60 }), 'good');
  assert.equal(moralAlignment({ ...createInitialCampaign(PROFILE), ethicalScore: -60 }), 'evil');
  assert.equal(moralAlignment({ ...createInitialCampaign(PROFILE), ethicalScore: 0 }), 'neutral');

  assert.equal(moralAffinity('good', 'good'), 1);
  assert.equal(moralAffinity('evil', 'evil'), 1);
  assert.equal(moralAffinity('good', 'evil'), 0);
  assert.equal(moralAffinity('good', 'neutral'), 0.5);
}],
  ['the good path eradicates discrimination, frees slaves, and democratizes', () => {
  let state: CampaignState = createInitialCampaign(PROFILE);
  state = { ...state, stateControl: 30, eugenicsPolicy: { active: true, approvedTraits: ['iron_blooded'], rejectedTraits: ['benevolent_steward'] }, slaves: [{ id: 's1', name: 'Draven', gender: 'male', origin: 'Raid', capturedCycle: 0, stats: state.characterStats, working: true, health: 80, workRate: 40, rations: 'full' }] };

  state = abolishEugenics(state);
  assert.equal(state.eugenicsPolicy.active, false, 'eugenics abolished');

  state = emancipateSlaves(state);
  assert.equal(state.slaves.length, 0, 'slaves freed');
  assert.ok(state.deeds.some((d) => d.epithet === 'Merciful'));

  const tyrBefore = state.alignment.tyranny;
  const controlBefore = state.stateControl;
  state = democratizeSociety(state);
  assert.ok(state.stateControl < controlBefore, 'surveillance recedes');
  assert.ok(state.alignment.tyranny < tyrBefore, 'tyranny recedes');
  assert.ok(state.deeds.some((d) => d.epithet === 'Reformer'));
}],
  ['humanitarian aid, healing, and rehabilitation are the gentle hand', () => {
  const state: CampaignState = { ...createInitialCampaign(PROFILE), dinarii: 1000 };
  const nation = state.nations.find((n) => n.stance === 'neutral')!;
  const aid = humanitarianAid(state, nation.id);
  assert.equal(aid.ok, true);
  assert.ok(aid.state.nations.find((n) => n.id === nation.id)!.stability > nation.stability);

  const agent = state.autonomousAgents[0];
  const healed = healPsyche({ ...state, autonomousAgents: state.autonomousAgents.map((a) => (a.id === agent.id ? { ...a, psyche: 20, disorder: 'Paranoia' } : a)) }, agent.id, 'agent');
  assert.equal(healed.autonomousAgents.find((a) => a.id === agent.id)!.disorder, null);
  assert.ok(healed.autonomousAgents.find((a) => a.id === agent.id)!.psyche! > 20);

  const withInmate: CampaignState = { ...state, asylumInmates: [{ id: 'inm1', name: 'Kael', originKind: 'citizen', originId: 'a', psyche: 30, disorder: 'Paranoid delusions', criminalRecord: 60, institutionalized: true, enslaved: false, tortured: false, committedCycle: 0 }] };
  const rehab = rehabilitateInmate(withInmate, 'inm1');
  assert.equal(rehab.ok, true);
  assert.ok(rehab.state.asylumInmates[0].psyche > 30);
  assert.ok(rehab.state.asylumInmates[0].criminalRecord < 60);
}],
  ['care for an inmate is once per cycle, grants +2 ethics, and the care cycle survives saving', () => {
  const base: CampaignState = { ...createInitialCampaign(PROFILE), ethicalScore: 10 };
  const withInmate: CampaignState = {
    ...base,
    asylumInmates: [
      {
        id: 'inm1',
        name: 'Kael',
        originKind: 'citizen',
        originId: 'a',
        psyche: 30,
        disorder: 'Paranoid delusions',
        criminalRecord: 60,
        institutionalized: true,
        enslaved: false,
        tortured: false,
        committedCycle: 0,
        psychState: 'feral',
      },
    ],
  };

  const first = rehabilitateInmate(withInmate, 'inm1');
  assert.equal(first.ok, true);
  assert.equal(first.state.ethicalScore, 12, 'care grants +2 ethics, not +6');
  const cared = first.state.asylumInmates[0];
  assert.equal(cared.lastCareCycle, withInmate.cycle);
  assert.equal(cared.psyche, 60, 'psyche +30');
  assert.equal(cared.criminalRecord, 45, 'criminalRecord -15');
  assert.equal(cared.psychState, 'steady', 'care resets the arena condition');
  assert.ok(first.state.deeds.some((d) => d.kind === 'mercy'), 'care is still recorded as a mercy deed');
  assert.equal(first.state.markusBriefing, first.message);
  assert.match(first.message, /healed by care, not cruelty/);
  assert.equal(withInmate.asylumInmates[0].lastCareCycle, undefined, 'input state is untouched');

  const repeat = rehabilitateInmate(first.state, 'inm1');
  assert.equal(repeat.ok, false);
  assert.equal(repeat.message, 'Already received care this cycle.');
  assert.equal(repeat.state, first.state, 'refusal returns the same state');
  assert.equal(first.state.asylumInmates[0].psyche, 60, 'refusal grants no second recovery');
  assert.equal(first.state.ethicalScore, 12, 'refusal grants no ethics');

  const nextCycle = rehabilitateInmate({ ...first.state, cycle: withInmate.cycle + 1 }, 'inm1');
  assert.equal(nextCycle.ok, true, nextCycle.message);
  assert.equal(nextCycle.state.ethicalScore, 14, 'next cycle grants another +2');
  assert.equal(nextCycle.state.asylumInmates[0].psyche, 90);
  assert.equal(nextCycle.state.asylumInmates[0].criminalRecord, 30);
  assert.equal(nextCycle.state.asylumInmates[0].lastCareCycle, withInmate.cycle + 1);

  const missing = rehabilitateInmate(withInmate, 'ghost');
  assert.equal(missing.ok, false);
  assert.equal(missing.message, 'Inmate not found.');
  assert.equal(missing.state, withInmate);

  // Save compatibility: the optional field round-trips, and legacy inmates
  // without it remain eligible for care.
  const loaded = normalizeCampaign(first.state);
  assert.equal(loaded.asylumInmates[0].lastCareCycle, withInmate.cycle);
  assert.equal(rehabilitateInmate(loaded, 'inm1').ok, false, 'saved care lock still holds');
  const legacy = normalizeCampaign({
    ...base,
    asylumInmates: [{ ...withInmate.asylumInmates[0], lastCareCycle: undefined }],
  } as unknown as CampaignState);
  assert.equal(legacy.asylumInmates[0].lastCareCycle, undefined);
  assert.equal(rehabilitateInmate(legacy, 'inm1').ok, true, 'legacy inmates can still receive care');
}],
  ['alliances are priced on leverage, not moral character (§0.5)', () => {
  const goodState: CampaignState = { ...createInitialCampaign(PROFILE), dinarii: 500, ethicalScore: 60 };
  const evilState: CampaignState = { ...createInitialCampaign(PROFILE), dinarii: 500, ethicalScore: -60 };
  const target = goodState.nations.find((n) => n.stance !== 'allied' && n.stance !== 'subjugated')!;

  const goodRes = proposeAlliance(goodState, target.id);
  const evilRes = proposeAlliance(evilState, target.id);
  assert.equal(goodRes.ok, true);
  assert.equal(evilRes.ok, true);
  // Same cost and same purse regardless of moral character.
  assert.equal(goodState.dinarii - goodRes.state.dinarii, 150);
  assert.equal(evilState.dinarii - evilRes.state.dinarii, 150);
  assert.equal(goodRes.state.dinarii, evilRes.state.dinarii);

  // Insufficient funds still blocks, for any moral character.
  assert.equal(proposeAlliance({ ...goodState, dinarii: 100 }, target.id).ok, false);
}],
  ['abolishEugenics is idempotent — no repeat ethical-score farm', () => {
  const active: CampaignState = {
    ...createInitialCampaign(PROFILE),
    eugenicsPolicy: { active: true, approvedTraits: ['iron_blooded'], rejectedTraits: [] },
  };
  const abolished = abolishEugenics(active);
  assert.equal(abolished.eugenicsPolicy.active, false);
  assert.ok(abolished.ethicalScore > active.ethicalScore, '+12 applied once');

  const again = abolishEugenics(abolished);
  assert.equal(again.ethicalScore, abolished.ethicalScore, 'no repeat +12 farm');
  assert.equal(again, abolished, 'returns the same campaign when already inactive');
}],
  ['democratizeSociety no-ops when too poor or insufficiently pacified', () => {
  // Pacified: stateControl below the 25 threshold.
  const pacified: CampaignState = { ...createInitialCampaign(PROFILE), stateControl: 10, dinarii: 500 };
  assert.equal(democratizeSociety(pacified), pacified, 'pacified state is unchanged');

  // Too poor: dinarii below 150.
  const poor: CampaignState = { ...createInitialCampaign(PROFILE), stateControl: 40, dinarii: 100 };
  assert.equal(democratizeSociety(poor), poor, 'poor state is unchanged');

  // Eligible: deducts 150 DA and registers the reform obligation.
  const eligible: CampaignState = { ...createInitialCampaign(PROFILE), stateControl: 40, dinarii: 500 };
  const ok = democratizeSociety(eligible);
  assert.equal(ok.dinarii, 350, '150 DA deducted');
  assert.ok(ok.stateControl < 40, 'surveillance recedes');
  assert.ok(ok.deeds.some((d) => d.epithet === 'Reformer'));
  assert.ok((ok.maintenanceObligations ?? []).some((m) => m.kind === 'reform'), 'reform is a standing charge');
}],
  ['emancipateSlaves adds a welfare maintenance obligation proportional to freed count', () => {
  const base: CampaignState = createInitialCampaign(PROFILE);
  const withSlaves: CampaignState = {
    ...base,
    slaves: [
      { id: 's1', name: 'Draven', gender: 'male', origin: 'Raid', capturedCycle: 0, stats: base.characterStats, working: true, health: 80, workRate: 40, rations: 'full' },
      { id: 's2', name: 'Kira', gender: 'female', origin: 'Raid', capturedCycle: 0, stats: base.characterStats, working: true, health: 80, workRate: 40, rations: 'full' },
    ],
  };
  const freed = emancipateSlaves(withSlaves);
  assert.equal(freed.slaves.length, 0, 'slaves freed');
  const ob = (freed.maintenanceObligations ?? []).find((m) => m.kind === 'welfare');
  assert.ok(ob, 'emancipation registers a welfare obligation');
  assert.equal(ob!.costPerCycle, 20, 'cost proportional to freed count (2 × 10)');
}],
  ['Iudicium Militum: trying your own officers costs power and buys legitimacy', () => {
  const base: CampaignState = { ...createInitialCampaign(PROFILE), dominance: 50, oppositionPower: 20, ethicalScore: 0 };
  const res = tryOwnOfficers(base);
  assert.equal(res.ok, true);
  assert.ok(res.state.dominance < base.dominance, 'dominance sacrificed');
  assert.ok(res.state.oppositionPower > base.oppositionPower, 'the elite resent the tribunal');
  assert.ok(res.state.ethicalScore > base.ethicalScore, 'legitimacy gained');
  assert.ok(res.state.deeds.some((d) => d.epithet === 'Reformer'));
}],
  ['Amnestia: pardoning prisoners empties the cells at a cost of dominance', () => {
  const base: CampaignState = { ...createInitialCampaign(PROFILE), dominance: 50, oppositionPower: 20, ethicalScore: 0 };
  const nation = base.nations.find((n) => n.stance === 'hostile') ?? base.nations[0];
  const withPrisoner = capturePrisoner(base, nation.id, 'siege');
  assert.ok(withPrisoner.prisoners.length > 0, 'a prisoner exists');

  const res = pardonPrisoners(withPrisoner);
  assert.equal(res.ok, true);
  assert.equal(res.state.prisoners.length, 0, 'prisons empty');
  assert.ok(res.state.dominance < withPrisoner.dominance, 'dominance sacrificed');
  assert.ok(res.state.ethicalScore > withPrisoner.ethicalScore, 'mercy recorded');
  assert.ok(res.state.deeds.some((d) => d.epithet === 'Merciful'));

  assert.equal(pardonPrisoners(base).ok, false, 'nothing to pardon');
}],
  ['abolishing eugenics marks every heir fit, including rejected-trait blood', () => {
  const base: CampaignState = {
    ...createInitialCampaign(PROFILE),
    eugenicsPolicy: { active: true, approvedTraits: [], rejectedTraits: ['iron_blooded'] },
  };
  const heir: DynastyHeir = {
    id: 'heir_unfit_test',
    name: 'Unfit Minor',
    gender: 'male',
    stats: { ...base.characterStats },
    generation: 2,
    bornCycle: 1,
    ageCycles: 1,
    parentSpouseName: 'Livia',
    inheritedTraitIds: ['iron_blooded'],
    potentialStats: {},
    doctrineFocus: 'Martial',
    isDesignatedHeir: true,
    tutoringLevel: 0,
    affinity: 50,
    politicalStance: 'Iron Tyranny',
    autonomyMood: 'Harmonious',
    willingToJoinMission: true,
  };
  const withHeir: CampaignState = {
    ...base,
    dynasty: { ...base.dynasty, heirs: [heir] },
  };

  assert.equal(isHeirFit(heir, withHeir.eugenicsPolicy), false, 'the rejected trait disqualifies the heir');
  assert.equal(listUnfitHeirs(withHeir).length, 1);

  const abolished = abolishEugenics(withHeir);
  assert.equal(abolished.eugenicsPolicy.active, false);
  assert.equal(listUnfitHeirs(abolished).length, 0, 'no heir is unfit once the standard is abolished');
  assert.equal(isHeirFit(abolished.dynasty.heirs[0], abolished.eugenicsPolicy), true);
}],
];











test('benevolenceEngine.test.ts — 11 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'benevolenceEngine.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
