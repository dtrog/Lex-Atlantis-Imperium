// @consolidated-by scripts/consolidate-tests.mjs
/**
 * Imperator's cull (m12688) — waves of 5–10, never the player, a floor of a few.
 *
 * The engine is pure: planImperatorCull decides, applyImperatorCull applies,
 * stepImperatorCull is the once-per-cycle advanceGlobalCycle hook, gated on
 * the player holding the Imperator seat (currentOfficeId === 'imperator' —
 * the same seat gate as t9's vet/replenish; the pre-Imperator economy
 * contracts, W2-ECON-98-01 / W2-ECON-02, stay untouched). The Mädchen's kills
 * and the player's helping hand feed the same ledger (madchenSlain). A legacy
 * save has no imperatorCull field and reads as an empty ledger.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { advanceGlobalCycle, createInitialCampaign } from './strategyEngine';
import { madchenStrike } from './madchenExecutions';
import type { CampaignState, DynastyHeir } from './types';
import {
  IMPERATOR_CULL_HELP_COST,
  IMPERATOR_CULL_SURVIVORS,
  IMPERATOR_CULL_WAVE_MAX,
  IMPERATOR_CULL_WAVE_MIN,
  applyImperatorCull,
  getImperatorCullState,
  imperatorCullHelpReadiness,
  imperatorCullHelpVictim,
  imperatorCullPlayerHelp,
  imperatorCullWaveSize,
  isImperatorCullExempt,
  livingImperatorCullCitizens,
  normalizeImperatorCull,
  noteMadchenCullSlaughter,
  planImperatorCull,
  stepImperatorCull,
} from './imperatorCull';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

const fresh = (): CampaignState => createInitialCampaign(PROFILE);
/** The same seed campaign with the player seated in the Imperator's office. */
const seated = (): CampaignState => ({ ...fresh(), currentOfficeId: 'imperator' });

/** Enrolled, blooded, hungry — the Mädchen whose hand the player can lend. */
const MADCHEN_HEIR: DynastyHeir = {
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
};

function withMadchen(
  campaign: CampaignState,
  patch: Partial<NonNullable<DynastyHeir['madchen']>> = {}
): CampaignState {
  return {
    ...campaign,
    dynasty: {
      ...campaign.dynasty,
      heirs: [{ ...MADCHEN_HEIR, madchen: { ...MADCHEN_HEIR.madchen!, ...patch } }],
    },
  };
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['normalizeImperatorCull reads a legacy save as an empty ledger and clamps corrupt fields', () => {
    const empty = normalizeImperatorCull(undefined);
    assert.deepEqual(empty, {
      totalCulled: 0,
      totalWaves: 0,
      madchenSlain: 0,
      lastCycle: null,
      lastWaveSizes: [],
      lastSurvivorIds: [],
      lastHelpCycle: null,
    });
    assert.deepEqual(normalizeImperatorCull(null), empty);
    assert.deepEqual(getImperatorCullState(fresh()), empty, 'a fresh campaign carries no ledger');

    const dirty = normalizeImperatorCull({
      totalCulled: -4,
      totalWaves: 'many',
      madchenSlain: 2.9,
      lastCycle: '7',
      lastWaveSizes: [4, 0, -1, 'x', 99, 3.7],
      lastSurvivorIds: ['a', '', 5, 'b'],
      lastHelpCycle: Number.NaN,
    });
    assert.equal(dirty.totalCulled, 0);
    assert.equal(dirty.totalWaves, 0);
    assert.equal(dirty.madchenSlain, 2);
    assert.equal(dirty.lastCycle, null);
    assert.deepEqual(dirty.lastWaveSizes, [4, 10, 3], 'bad sizes dropped, good ones clamped to the wave max');
    assert.deepEqual(dirty.lastSurvivorIds, ['a', 'b']);
    assert.equal(dirty.lastHelpCycle, null);

    const capped = normalizeImperatorCull({
      lastWaveSizes: Array.from({ length: 30 }, () => 6),
      lastSurvivorIds: Array.from({ length: 70 }, (_, i) => 'agent_' + i),
    });
    assert.equal(capped.lastWaveSizes.length, 20, 'wave history is capped');
    assert.equal(capped.lastSurvivorIds.length, 64, 'survivor ids are capped');
  }],

  ['the player is never a target — exempt by reserved id and by the profile name', () => {
    const base = fresh();
    const dummy = base.autonomousAgents[0] as unknown as CampaignState['autonomousAgents'][number];
    const withPlayer: CampaignState = {
      ...base,
      autonomousAgents: [
        ...base.autonomousAgents,
        { ...dummy, id: 'player', name: 'The Player' },
        { ...dummy, id: 'clone_of_player', name: base.profile.name },
      ],
    };
    assert.equal(isImperatorCullExempt(withPlayer, { id: 'PLAYER', name: 'x' }), true);
    assert.equal(isImperatorCullExempt(withPlayer, { id: 'nobody', name: '  valerius corvus  ' }), true);
    assert.equal(isImperatorCullExempt(withPlayer, null), true);
    assert.equal(isImperatorCullExempt(withPlayer, { id: 'agent_x', name: 'Someone Else' }), false);

    const living = livingImperatorCullCitizens(withPlayer);
    assert.equal(living.length, base.autonomousAgents.length, 'only the real citizens are in the pool');
    assert.equal(living.some((a) => a.id === 'player'), false);
    assert.equal(living.some((a) => a.name === base.profile.name), false);

    const plan = planImperatorCull(withPlayer);
    assert.equal(plan.culledIds.includes('player'), false);
    assert.equal(plan.culledIds.includes('clone_of_player'), false);
    assert.equal(plan.poolSize, base.autonomousAgents.length);
  }],

  ['imperatorCullWaveSize rolls 5..10 deterministically per cycle and wave index', () => {
    const base = fresh();
    const seen = new Set<number>();
    for (let cycle = 1; cycle <= 60; cycle += 1) {
      for (let index = 0; index < 4; index += 1) {
        const campaign = { ...base, cycle };
        const size = imperatorCullWaveSize(campaign, index);
        assert.ok(size >= IMPERATOR_CULL_WAVE_MIN && size <= IMPERATOR_CULL_WAVE_MAX, 'wave size inside 5..10');
        assert.equal(Number.isInteger(size), true);
        assert.equal(imperatorCullWaveSize(campaign, index), size, 'same cycle + index, same die');
        seen.add(size);
      }
    }
    assert.ok(seen.size > 1, 'the roll is random across cycles, not a constant');
    assert.equal(imperatorCullWaveSize(base, -3), imperatorCullWaveSize(base, 0), 'a bad index falls back to 0');
  }],

  ['planImperatorCull takes waves of 5–10, never repeats a victim, and stops with three standing', () => {
    const base = { ...seated(), cycle: 7 };
    const before = JSON.stringify(base);
    const plan = planImperatorCull(base);
    assert.equal(JSON.stringify(base), before, 'planning never mutates the campaign');
    assert.equal(plan.cycle, 7);
    assert.equal(plan.poolSize, livingImperatorCullCitizens(base).length);
    assert.equal(plan.hasWaves, true);
    assert.ok(plan.waves.length >= 1);

    for (const wave of plan.waves) {
      assert.ok(wave.rolledSize >= 5 && wave.rolledSize <= 10, 'every wave rolled 5..10');
      assert.ok(wave.size >= 1 && wave.size <= 10);
      assert.equal(wave.size, Math.min(wave.rolledSize, wave.size));
      assert.equal(wave.clipped, wave.size < wave.rolledSize);
      assert.equal(wave.victimIds.length, wave.size);
      assert.equal(wave.victimNames.length, wave.size);
      if (wave.index < plan.waves.length - 1) {
        assert.equal(wave.size, wave.rolledSize, 'only the final wave is clipped by the floor');
      }
    }

    assert.equal(new Set(plan.culledIds).size, plan.culledIds.length, 'no victim is taken twice');
    assert.equal(plan.culledIds.length + plan.survivorIds.length, plan.poolSize);
    assert.equal(plan.survivorIds.length, IMPERATOR_CULL_SURVIVORS, 'a few are left standing');
    assert.equal(plan.survivors.length, IMPERATOR_CULL_SURVIVORS);
    assert.equal(plan.waves.at(-1)!.index, plan.waves.length - 1);
    const last = plan.waves.at(-1)!;
    const beforeLast = plan.survivorIds.length + last.size;
    assert.ok(beforeLast > IMPERATOR_CULL_SURVIVORS, 'the cull would have continued above the floor');
    assert.equal(beforeLast - last.size, IMPERATOR_CULL_SURVIVORS);

    const again = planImperatorCull({ ...seated(), cycle: 7 });
    assert.deepEqual(again.culledIds, plan.culledIds, 'the plan re-draws the same victims for the same cycle');
    assert.deepEqual(again.survivorIds, plan.survivorIds);
  }],

  ['the plan is seeded by cycle, honours maxWaves, and cannot take anyone once at the floor', () => {
    const base = seated();
    const seven = planImperatorCull({ ...base, cycle: 7 });
    const eight = planImperatorCull({ ...base, cycle: 8 });
    assert.notDeepEqual(seven.culledIds, eight.culledIds, 'another cycle draws another set');

    const one = planImperatorCull({ ...base, cycle: 7 }, { maxWaves: 1 });
    assert.equal(one.waves.length, 1, 'maxWaves caps the cull');
    assert.equal(one.waves[0].size, imperatorCullWaveSize({ ...base, cycle: 7 }, 0));
    assert.equal(one.survivorIds.length, one.poolSize - one.waves[0].size);
    assert.equal(one.waves[0].clipped, false);
    assert.equal(planImperatorCull({ ...base, cycle: 7 }, { maxWaves: 0 }).waves.length, 0);

    const tiny: CampaignState = { ...base, autonomousAgents: base.autonomousAgents.slice(0, IMPERATOR_CULL_SURVIVORS) };
    const none = planImperatorCull(tiny);
    assert.equal(none.hasWaves, false, 'at the floor the cull stops');
    assert.equal(none.survivorIds.length, IMPERATOR_CULL_SURVIVORS);
    assert.deepEqual(none.culledIds, []);
  }],

  ['applyImperatorCull removes the planned victims, leaves citizen remains, and writes ledger, chronicle and briefing', () => {
    const base = { ...seated(), cycle: 7 };
    const plan = planImperatorCull(base);
    const before = JSON.stringify(base);
    const result = applyImperatorCull(base);
    assert.equal(JSON.stringify(base), before, 'apply is pure — the input campaign is untouched');
    assert.equal(result.changed, true);
    assert.deepEqual(result.culledIds, plan.culledIds);
    const st = result.state;

    assert.deepEqual(st.autonomousAgents.map((a) => a.id).sort(), [...plan.survivorIds].sort());
    assert.equal(st.imperatorCull?.totalCulled, plan.culledIds.length);
    assert.equal(st.imperatorCull?.totalWaves, plan.waves.length);
    assert.equal(st.imperatorCull?.lastCycle, 7);
    assert.deepEqual(st.imperatorCull?.lastWaveSizes, plan.waves.map((w) => w.size));
    assert.deepEqual(st.imperatorCull?.lastSurvivorIds, plan.survivorIds);
    assert.equal(st.imperatorCull?.madchenSlain, 0);
    assert.equal(st.imperatorCull?.lastHelpCycle, null);

    const newRemains = (st.remains ?? []).slice(base.remains?.length ?? 0);
    assert.equal(newRemains.length, plan.culledIds.length, 'one body for every victim');
    assert.equal(newRemains.every((r) => r.kind === 'citizen'), true);
    assert.deepEqual(newRemains.map((r) => r.name).sort(), plan.waves.flatMap((w) => w.victimNames).sort());
    assert.match(newRemains[0].cause, /The Imperator's cull/);

    const chron = (st.polityChronicle ?? []).slice(0, plan.waves.length);
    assert.equal(chron.length, plan.waves.length, 'one chronicle entry per wave');
    assert.equal(chron.every((e) => e.id.startsWith('chron_imperator_cull_7_')), true);
    assert.equal(chron[0].headline, 'The Imperator\'s cull takes ' + plan.waves.at(-1)!.size, 'entries prepend, newest wave first');
    assert.equal(chron[0].speakers[0], 'The Imperator');
    assert.match(chron[0].body, new RegExp('3 citizens left standing\\.$'));

    assert.match(result.message, /^The Imperator's cull: \d+ citizens taken in \d+ waves?; 3 left standing\.$/);
    assert.ok((st.markusBriefing ?? '').includes(result.message), 'the cull is briefed');
  }],

  ['applyImperatorCull detaches a victim from swarms, courtship, pending accusations and ally support', () => {
    const base = { ...seated(), cycle: 7 };
    const plan = planImperatorCull(base);
    const victimId = plan.waves[0].victimIds[0];
    const victim = base.autonomousAgents.find((a) => a.id === victimId)!;
    const carrier = base.autonomousAgents.find((a) => a.id !== victimId && !plan.culledIds.includes(a.id))!;
    const accusations: CampaignState['accusations'] = [
      { id: 'acc_pending', targetId: victimId, targetName: victim.name, targetKind: 'agent', chargeId: 'c', chargeLabel: 'Charge', clauseRef: '§1', status: 'pending', falseAccusation: false },
      { id: 'acc_appealed', targetId: victimId, targetName: victim.name, targetKind: 'agent', chargeId: 'c', chargeLabel: 'Charge', clauseRef: '§1', status: 'appealed', falseAccusation: false },
      { id: 'acc_acquitted', targetId: victimId, targetName: victim.name, targetKind: 'agent', chargeId: 'c', chargeLabel: 'Charge', clauseRef: '§1', status: 'acquitted', falseAccusation: false },
      { id: 'acc_heir', targetId: victimId, targetName: victim.name, targetKind: 'heir', chargeId: 'c', chargeLabel: 'Charge', clauseRef: '§1', status: 'pending', falseAccusation: false },
    ];
    const linked: CampaignState = {
      ...base,
      swarms: [{ id: 'swarm_test', leadAgentId: victimId, memberAgentIds: [victimId, carrier.id] } as unknown as NonNullable<CampaignState['swarms']>[number]],
      courtship: { agentId: victimId, progress: 40, giftsGiven: 2, chatRounds: 3 },
      accusations,
      activeAllySupport: { id: victimId, name: victim.name, roleTag: 'Citizen', source: 'Citizen', attack: 5, maxHp: 20 },
    };
    const res = applyImperatorCull(linked).state;

    assert.equal(res.swarms?.[0].leadAgentId, '', 'the dead cannot lead a swarm');
    assert.deepEqual(res.swarms?.[0].memberAgentIds, [carrier.id]);
    assert.equal(res.courtship, undefined, 'a courtship with a corpse ends');
    assert.deepEqual(res.accusations.map((a) => a.id), ['acc_acquitted', 'acc_heir'], 'only live accusations die with the accused');
    assert.equal(res.activeAllySupport, null, 'the ally pledge is void');
    assert.equal(linked.swarms?.[0].leadAgentId, victimId, 'the input is not mutated');
    assert.equal(linked.activeAllySupport?.id, victimId);
  }],

  ['a culled spouse goes through consumeSentient — the marriage is dissolved and the remains say spouse', () => {
    const base = { ...seated(), cycle: 7 };
    const plan = planImperatorCull(base);
    const spouseId = plan.waves[0].victimIds[0];
    const spouse = base.autonomousAgents.find((a) => a.id === spouseId)!;
    const married: CampaignState = {
      ...base,
      dynasty: { ...base.dynasty, spouseAgentId: spouseId, spouseName: spouse.name, marriedCycle: 1 },
    };
    const res = applyImperatorCull(married).state;
    assert.equal(res.autonomousAgents.some((a) => a.id === spouseId), false);
    assert.equal(res.dynasty.spouseAgentId, null, 'the marriage dies with the consort');
    assert.equal(res.dynasty.spouseName, null);
    assert.equal(res.dynasty.marriedCycle, null);
    const spouseRemains = (res.remains ?? []).filter((r) => r.kind === 'spouse');
    assert.equal(spouseRemains.length, 1, 'consumeSentient books the spouse remains');
    assert.equal(spouseRemains[0].name, spouse.name);
    assert.match(spouseRemains[0].cause, /The Imperator's cull/);
    assert.equal(livingImperatorCullCitizens(res).length, IMPERATOR_CULL_SURVIVORS);
  }],

  ['stepImperatorCull is gated on the Imperator seat and a blooded Mädchen, runs once per cycle and stops at the floor', () => {
    const plain = fresh();
    assert.notEqual(plain.currentOfficeId, 'imperator');
    assert.equal(stepImperatorCull(plain), plain, 'a non-Imperator advance is untouched (by reference)');
    assert.equal(plain.imperatorCull, undefined, 'no ledger is written outside the seat');

    const seatNoMadchen = seated();
    assert.equal(stepImperatorCull(seatNoMadchen), seatNoMadchen, 'a seated Imperator with no blooded Mädchen does not cull');
    assert.equal(seatNoMadchen.imperatorCull, undefined, 'no ledger is written without a blooded Mädchen');

    const seat = withMadchen(seated());
    const after = stepImperatorCull(seat);
    assert.notEqual(after, seat, 'the seated Imperator with a blooded Mädchen culls the opened cycle');
    assert.equal(after.imperatorCull?.lastCycle, seat.cycle);
    assert.equal(livingImperatorCullCitizens(after).length, IMPERATOR_CULL_SURVIVORS);
    assert.equal(stepImperatorCull(after), after, 'a second step in the same cycle is a no-op');
    const nextCycle = { ...after, cycle: after.cycle + 1 };
    assert.equal(stepImperatorCull(nextCycle), nextCycle, 'three left standing is the floor');
    const ended = { ...seat, endingReached: 'apotheosis_divus' as const };
    assert.equal(stepImperatorCull(ended), ended, 'an ended game is not culled');
  }],

  ['noteMadchenCullSlaughter feeds the same ledger and strikes the victim from the recorded survivors', () => {
    const culled = applyImperatorCull({ ...seated(), cycle: 7 }).state;
    const survivorId = culled.imperatorCull!.lastSurvivorIds[0];
    const noted = noteMadchenCullSlaughter(culled, survivorId);
    assert.equal(noted.imperatorCull?.madchenSlain, 1, 'one slaughter more on the same ledger');
    assert.equal(noted.imperatorCull?.lastSurvivorIds.includes(survivorId), false, 'the victim is off the survivors list');
    assert.equal(noted.imperatorCull?.lastSurvivorIds.length, IMPERATOR_CULL_SURVIVORS - 1);
    assert.equal(noted.imperatorCull?.totalCulled, culled.imperatorCull?.totalCulled, 'the slaughter has its own counter, not the wave total');
    assert.equal(noted.imperatorCull?.lastCycle, culled.imperatorCull?.lastCycle);
    assert.equal(culled.imperatorCull?.madchenSlain, 0, 'pure — the input ledger is untouched');
    assert.equal(noteMadchenCullSlaughter(culled, ''), culled, 'an empty victim id is a no-op');
  }],

  ['imperatorCullHelpReadiness explains why the hand cannot be lent yet', () => {
    const culled = applyImperatorCull({ ...seated(), cycle: 7 }).state;
    const noMadchen = imperatorCullHelpReadiness({ ...culled, dinarii: 100 });
    assert.equal(noMadchen.canHelp, false);
    assert.match(noMadchen.reason!, /First Blood/);
    assert.equal(noMadchen.madchenId, null);
    assert.equal(noMadchen.cost, IMPERATOR_CULL_HELP_COST);

    const withHer = withMadchen({ ...culled, dinarii: 100 });
    const ready = imperatorCullHelpReadiness(withHer);
    assert.equal(ready.canHelp, true);
    assert.equal(ready.reason, null);
    assert.equal(ready.madchenId, MADCHEN_HEIR.id);
    assert.equal(ready.madchenName, MADCHEN_HEIR.name);
    assert.equal(ready.victimId, imperatorCullHelpVictim(withHer)!.id);
    assert.equal(ready.victimName, imperatorCullHelpVictim(withHer)!.name);
    assert.equal(ready.remaining, IMPERATOR_CULL_SURVIVORS);
    assert.equal(ready.affordable, true);

    const helped = imperatorCullPlayerHelp(withHer).state;
    const again = imperatorCullHelpReadiness(helped);
    assert.equal(again.canHelp, false);
    assert.match(again.reason!, /already lent/);

    const poor = imperatorCullHelpReadiness({ ...withHer, dinarii: IMPERATOR_CULL_HELP_COST - 1 });
    assert.equal(poor.canHelp, false);
    assert.equal(poor.affordable, false);
    assert.match(poor.reason!, /costs 12 DA/);

    const empty = imperatorCullHelpReadiness({ ...withHer, autonomousAgents: [] });
    assert.equal(empty.canHelp, false);
    assert.match(empty.reason!, /No citizens are left standing/);
    assert.equal(empty.victimId, null);
  }],

  ['imperatorCullPlayerHelp costs 12 DA, takes the deterministic victim, feeds madchenSlain and is once per cycle', () => {
    const culled = applyImperatorCull({ ...seated(), cycle: 7 }).state;
    const withHer = withMadchen({ ...culled, dinarii: 100 });
    const prey = imperatorCullHelpVictim(withHer)!;
    assert.ok(prey);
    const before = JSON.stringify(withHer);
    const res = imperatorCullPlayerHelp(withHer);
    assert.equal(res.ok, true);
    assert.equal(JSON.stringify(withHer), before, 'helping is pure');
    assert.equal(res.victimId, prey.id);
    assert.equal(res.victimName, prey.name);
    assert.equal(res.state.dinarii, 100 - IMPERATOR_CULL_HELP_COST);
    assert.equal(res.state.autonomousAgents.some((a) => a.id === prey.id), false);
    assert.equal(livingImperatorCullCitizens(res.state).length, IMPERATOR_CULL_SURVIVORS - 1);
    assert.equal(res.state.imperatorCull?.madchenSlain, 1);
    assert.equal(res.state.imperatorCull?.lastHelpCycle, 7);
    assert.equal(res.state.imperatorCull?.totalCulled, culled.imperatorCull?.totalCulled, 'the hand feeds madchenSlain, not the wave total');
    assert.equal(res.state.imperatorCull?.lastSurvivorIds.includes(prey.id), false);
    assert.ok((res.state.remains ?? []).some((r) => r.name === prey.name && r.kind === 'citizen'));
    assert.ok(res.message.includes(prey.name));
    assert.match(res.message, /2 citizens left standing/);

    const refused = imperatorCullPlayerHelp(res.state);
    assert.equal(refused.ok, false);
    assert.equal(refused.state, res.state, 'a refused hand changes nothing');
    assert.match(refused.message, /already lent/);

    const nextCycle = { ...res.state, cycle: 8 };
    assert.equal(imperatorCullHelpReadiness(nextCycle).canHelp, true, 'the hand is free again next cycle');

    const noMadchen = imperatorCullPlayerHelp({ ...culled, dinarii: 100 });
    assert.equal(noMadchen.ok, false);
    assert.equal(noMadchen.state.dinarii, 100, 'a refusal costs nothing');
    const poor = imperatorCullPlayerHelp({ ...withHer, dinarii: IMPERATOR_CULL_HELP_COST - 1 });
    assert.equal(poor.ok, false);
    assert.equal(poor.state.dinarii, IMPERATOR_CULL_HELP_COST - 1);
  }],

  ['a landed Mädchen assassinate on a citizen feeds the cull ledger (madchenStrike wiring)', () => {
    const base = createInitialCampaign(PROFILE);
    const state = withMadchen(
      { ...base, cycle: 7, dinarii: 1000, pets: [], activePetId: null },
      { bloodlust: 95, heat: 0, firstBloodCycle: 5 }
    );
    const victim = state.autonomousAgents[0];
    const before = state.imperatorCull?.madchenSlain ?? 0;
    const res = madchenStrike(state, MADCHEN_HEIR.id, victim.id, 'assassinate', { roll: 0 });
    assert.equal(res.outcome, 'success');
    assert.equal(res.state.autonomousAgents.some((a) => a.id === victim.id), false, 'the knife removes the citizen');
    assert.equal(res.state.imperatorCull?.madchenSlain, before + 1, 'her kill feeds the same cull ledger');
  }],

  ['advanceGlobalCycle runs the cull only for a seated Imperator with a blooded Mädchen; a plain advance keeps its roster and ledger', () => {
    const plain = fresh();
    const plainAdvance = advanceGlobalCycle(plain);
    assert.equal(plainAdvance.imperatorCull, undefined);
    assert.equal(plainAdvance.autonomousAgents.length, plain.autonomousAgents.length);

    const seatNoMadchen = seated();
    const noMadchenAdvance = advanceGlobalCycle(seatNoMadchen);
    assert.equal(noMadchenAdvance.imperatorCull, undefined, 'no blooded Mädchen, no cull');
    assert.equal(noMadchenAdvance.autonomousAgents.length, seatNoMadchen.autonomousAgents.length);

    const seat = withMadchen(seated());
    const seatAdvance = advanceGlobalCycle(seat);
    assert.equal(seatAdvance.cycle, seat.cycle + 1);
    assert.equal(seatAdvance.imperatorCull?.lastCycle, seatAdvance.cycle);
    assert.equal(livingImperatorCullCitizens(seatAdvance).length, IMPERATOR_CULL_SURVIVORS);
    assert.ok((seatAdvance.imperatorCull?.totalCulled ?? 0) > 0);
    assert.equal(seatAdvance.imperatorCull?.totalWaves, seatAdvance.imperatorCull?.lastWaveSizes.length);
    assert.match(seatAdvance.markusBriefing ?? '', /The Imperator's cull: \d+ citizens taken in \d+ waves?; 3 left standing\./);
  }],
];

test('imperatorCull.test.ts — ' + CASES.length + ' cases', async () => {
  const failures: Array<{ caseName: string; error: unknown }> = [];
  for (const [caseName, run] of CASES) {
    try {
      await run();
    } catch (error) {
      failures.push({ caseName, error });
    }
  }
  if (failures.length === 0) return;
  const linesOut = failures.map(({ caseName, error }) => {
    const message = error instanceof Error ? error.message : String(error);
    return '  - ' + caseName + ': ' + message;
  });
  throw new Error(failures.length + ' of ' + CASES.length + ' case(s) failed in imperatorCull.test.ts:\n' + linesOut.join('\n'), {
    cause: failures.map(({ error }) => error),
  });
});
