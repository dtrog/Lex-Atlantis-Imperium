// @consolidated-by scripts/consolidate-tests.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  advanceGlobalCycle,
  applyCombatOutcome,
  applyGeopoliticalNewsEvents,
  applyImperialDictate,
  clamp,
  conductSlaveRaid,
  craftRecipe,
  createInitialCampaign,
  declareAlliance,
  draftImperialLaw,
  draftTargetedCustomLaw,
  repealImperialLaw,
  establishTradeRoute,
  evaluateEnding,
  generateStandingMissions,
  imperatorRaidReaction,
  executeShadowScheme,
  leverageRivalScandal,
  resolveNarrativeChoice,
  resolveNewsCounterAction,
  uncoverRivalScandal,
  unlockSkillNode,
} from './strategyEngine';
import type {
  ArenaRecord,
  CombatOutcome,
  GeopoliticalNewsEvent,
  ImperatorArenaDemand,
  WorldDispatch,
} from './types';
import { buildCombatOutcome, createCombatEncounter } from './combatEngine';
import { apotheosisStageOf } from './religionEngine';
import { initialSpouseState } from './spouseDynamics';
import type { CampaignState, DoctrinalOfficeId } from './types';
import { ensureLivingWorld } from './livingWorld/model';
import { LEGACY_SLAVE_SLOT_BASE } from './slaveIdentity';
import { techLicenseOptions } from './civicInstruments';
import { exchangeTech } from './diplomacyEngine';

const defaultProfile = {
  name: 'Valerius Corvus',
  roleId: 'magnate' as const,
  companionId: 'justiciar' as const,
  sigilId: 'trident' as const,
};


const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['slave raids need no office and the Imperator reacts by temperament', () => {
  const base = createInitialCampaign(defaultProfile);
  const nation = base.nations.find((n) => n.stance !== 'subjugated')!;
  const aspirans = conductSlaveRaid(base, nation.id, false);
  assert.equal(aspirans.slaves.length, base.slaves.length + 1, 'aspirans may raid');

  const sad = { ...base, imperatorWickedness: 80, imperialSuspicion: 20, dinarii: 500 };
  const raidedSad = conductSlaveRaid(sad, nation.id, false);
  assert.ok(raidedSad.dinarii > 500, 'a sadistic Imperator rewards the raid');
  assert.ok(raidedSad.imperialSuspicion < 20, 'applause cools suspicion');
  assert.match(raidedSad.markusBriefing, /applauds/i);

  const ben = { ...base, imperatorWickedness: -80, imperialSuspicion: 10, dinarii: 500 };
  const raidedBen = conductSlaveRaid(ben, nation.id, false);
  assert.ok(raidedBen.dinarii < 500, 'a benevolent Imperator fines the raid');
  assert.ok(raidedBen.imperialSuspicion > 10, 'condemnation raises suspicion');
  assert.match(raidedBen.markusBriefing, /condemns/i);
}],
  ['repeated slave raids in one cycle allocate distinct slave instances and names', () => {
  const base = createInitialCampaign(defaultProfile);
  const nation = base.nations.find((n) => n.stance !== 'subjugated')!;
  // Same strong, cheap-target setup as the joined-raid success test above,
  // so both delegated and personally led raids return captives.
  const strong: CampaignState = {
    ...base,
    dinarii: 5_000,
    characterStats: { ...base.characterStats, might: 12 },
    civicSkills: { ...base.civicSkills, brawling: 30 },
    nations: base.nations.map((n) => (n.id === nation.id ? { ...n, garrisonPower: 1 } : n)),
  };

  let state = conductSlaveRaid(strong, nation.id, false); // +1
  state = conductSlaveRaid(state, nation.id, false); // +1
  state = conductSlaveRaid(state, nation.id, true); // +2 (same batch)
  state = conductSlaveRaid(state, nation.id, true); // +2 (same cycle again)

  const added = state.slaves.slice(base.slaves.length);
  assert.equal(added.length, 6, 'two delegated captives and two joined pairs should all arrive');
  assert.equal(
    new Set(state.slaves.map((s) => s.id)).size,
    state.slaves.length,
    'every slave in the roster has a unique instance id'
  );
  assert.equal(
    new Set(state.slaves.map((s) => s.name)).size,
    state.slaves.length,
    'generated slave names do not repeat when raids share a cycle'
  );
  assert.equal(new Set(added.map((s) => s.id)).size, 6, 'each new captive gets its own id');
  assert.ok(
    added.every((slave) => /^slave_\d+_\d+$/.test(slave.id)),
    'captured slaves keep the cycle-slot id shape'
  );
}],
  ['freed captive identities are not reissued within the same cycle', () => {
  const base = createInitialCampaign(defaultProfile);
  const nation = base.nations.find((n) => n.stance !== 'subjugated')!;
  const strong: CampaignState = {
    ...base,
    dinarii: 5_000,
    characterStats: { ...base.characterStats, might: 12 },
    civicSkills: { ...base.civicSkills, brawling: 30 },
    nations: base.nations.map((n) => (n.id === nation.id ? { ...n, garrisonPower: 1 } : n)),
  };
  let state = conductSlaveRaid(strong, nation.id, true); // two captives
  const freed = state.slaves[0];
  state = { ...state, slaves: state.slaves.filter((s) => s.id !== freed.id) };
  state = conductSlaveRaid(state, nation.id, true); // two more in the same cycle
  const ids = state.slaves.map((s) => s.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(ids.includes(freed.id), false, 'the freed id is not reissued by a later raid');
  assert.equal(state.slaves.some((s) => s.name === freed.name), false, 'its name is not reissued either');
  assert.equal(state.slaves.length, 3);

  // A legacy campaign has no cursor at all. Its freed low slots may still be
  // referenced by old arena loadouts, so the first post-load allocation must
  // jump above every normal legacy slot rather than recycle one.
  const freed2 = state.slaves[1];
  const legacy: CampaignState = {
    ...state,
    slaves: state.slaves.filter((s) => s.id !== freed2.id),
  };
  delete legacy.nextSlaveSlot;
  const legacyRaid = conductSlaveRaid(legacy, nation.id, true);
  assert.equal(legacyRaid.slaves.some((s) => s.id === freed2.id), false, 'legacy load never reissues a freed id');
  assert.equal(legacyRaid.slaves.some((s) => s.name === freed2.name), false);
  assert.ok((legacyRaid.nextSlaveSlot ?? 0) >= LEGACY_SLAVE_SLOT_BASE);
  const legacyIds = legacyRaid.slaves.map((s) => s.id);
  assert.equal(new Set(legacyIds).size, legacyIds.length);
}],
  ['successful slave raids return grain to the otherwise-draining stockpile', () => {
  const base = createInitialCampaign(defaultProfile);
  const nation = base.nations.find((n) => n.stance !== 'subjugated')!;

  const delegated = conductSlaveRaid({ ...base, dinarii: 500, foodStockpile: 10 }, nation.id, false);
  assert.equal(delegated.foodStockpile, 30, 'delegated raid brings +20 grain');

  // Force the joined check to succeed: 12 Might × 4 + 30 Brawling × 6 vs DC 30 + garrison 1 × 14.
  const strong: CampaignState = {
    ...base,
    dinarii: 500,
    foodStockpile: 10,
    characterStats: { ...base.characterStats, might: 12 },
    civicSkills: { ...base.civicSkills, brawling: 30 },
    nations: base.nations.map((n) => (n.id === nation.id ? { ...n, garrisonPower: 1 } : n)),
  };
  const joined = conductSlaveRaid(strong, nation.id, true);
  assert.equal(joined.foodStockpile, 45, 'a personally led raid brings +35 grain');

  const capped = conductSlaveRaid({ ...strong, foodStockpile: 9_990 }, nation.id, true);
  assert.equal(capped.foodStockpile, 10_000, 'the granary cap is 10,000');
}],
  ['a failed joined raid seizes no grain and no captives', () => {
  const base = createInitialCampaign(defaultProfile);
  const nation = base.nations.find((n) => n.stance !== 'subjugated')!;
  const weak: CampaignState = {
    ...base,
    dinarii: 500,
    foodStockpile: 100,
    imperatorWickedness: 0,
    characterStats: { ...base.characterStats, might: 3 },
    civicSkills: { ...base.civicSkills, brawling: 0 },
    nations: base.nations.map((n) => (n.id === nation.id ? { ...n, garrisonPower: 5 } : n)),
  };
  const failed = conductSlaveRaid(weak, nation.id, true);
  assert.equal(failed.foodStockpile, 100, 'a routed raid brings home no grain');
  assert.equal(failed.slaves.length, weak.slaves.length, 'a routed raid takes no captives');
  assert.ok(failed.dinarii < weak.dinarii, 'the defeat still costs coin and prestige');
}],
  ['a slave raid cannot be mounted without its escalating price', () => {
  const base = createInitialCampaign(defaultProfile);
  const nation = base.nations.find((n) => n.stance !== 'subjugated')!;
  const broke: CampaignState = { ...base, dinarii: 0 };
  const refused = conductSlaveRaid(broke, nation.id, false);
  assert.equal(refused.slaves.length, broke.slaves.length, 'no captive is taken for free');
  assert.match(refused.markusBriefing, /costs \d+ DA/i);

  const afford: CampaignState = { ...base, dinarii: 40 };
  const paid = conductSlaveRaid(afford, nation.id, false);
  assert.equal(paid.slaves.length, afford.slaves.length + 1);
  assert.ok(paid.dinarii < afford.dinarii, 'the raid price is deducted before the throne verdict');
}],
  ['standing mandates rotate through War Table, Markus and IAC sources', () => {
  const base = createInitialCampaign(defaultProfile);
  const sources = new Set<string>();
  for (let cycle = 1; cycle <= 3; cycle += 1) {
    for (const mission of generateStandingMissions(base.nations, cycle, 2)) {
      sources.add(mission.source);
    }
  }
  assert.deepEqual([...sources].sort(), ['iac', 'markus', 'war_table']);
}],
  ['decapitation mandates never target a nation whose regulator is already dead', () => {
  const base = createInitialCampaign(defaultProfile);
  const headless = base.nations[0].id;
  const nations = base.nations.map((n) => (n.id === headless ? { ...n, regulatorAlive: false } : n));
  for (let cycle = 1; cycle <= 6; cycle += 1) {
    for (const mission of generateStandingMissions(nations, cycle, 2)) {
      if (mission.missionType === 'assassination') {
        assert.notEqual(mission.targetNationId, headless, 'a dead regulator is not reassigned');
      }
    }
  }
}],
  ['news-linked missions keep the id of the event that actually carried them', () => {
  const base = createInitialCampaign(defaultProfile);
  const event = (id: string, linkedMission?: GeopoliticalNewsEvent['linkedMission']): GeopoliticalNewsEvent => ({
    id,
    headline: `Headline ${id}`,
    category: 'Geopolitics',
    targetNationId: base.nations[0].id,
    summary: 'A dispatch.',
    regulatoryGripDelta: 3,
    stabilityDelta: -2,
    counterActionLabel: 'Counter',
    counterActionDescription: 'Counter it.',
    counterDinariiCost: 60,
    counterDominanceGain: 4,
    counterGripReduction: 6,
    sources: [],
    resolved: false,
    parsedAt: '2026-12-11T00:00:00.000Z',
    linkedMission,
  });
  const plain = event('news_plain');
  const linked = event('news_linked', {
    id: 'mission_news_linked',
    title: 'Linked Mandate',
    targetNationId: base.nations[0].id,
    missionType: 'siege',
    markusBriefing: 'Break them.',
    tacticalObjective: 'Take the walls.',
    bonusDinarii: 90,
    historicalPrecedent: '§7.4',
    source: 'war_table',
    generatedCycle: 1,
  });

  const next = applyGeopoliticalNewsEvents(base, [plain, linked]);
  const mission = next.standingMissions.find((m) => m.id === 'mission_news_linked')!;
  assert.equal(mission.linkedNewsEventId, 'news_linked');
}],
  ['an opportunity can be exploited without the unspent threat budget', () => {
  const base = createInitialCampaign(defaultProfile);
  const opportunity: GeopoliticalNewsEvent = {
    id: 'news_opportunity',
    headline: 'A rival exchange crashes.',
    category: 'Compute & Trade',
    targetNationId: base.nations[0].id,
    summary: 'A window opens.',
    regulatoryGripDelta: 0,
    stabilityDelta: 0,
    polarity: 'opportunity',
    counterActionLabel: 'Seize the exchange',
    counterActionDescription: 'Buy the wreckage.',
    counterDinariiCost: 500,
    counterDominanceGain: 4,
    counterGripReduction: 5,
    opportunityReward: { dominance: 3, dinarii: 200, energy: 5 },
    sources: [],
    resolved: false,
    parsedAt: '2026-12-11T00:00:00.000Z',
  };
  const state: CampaignState = { ...base, dinarii: 0, activeNewsEvents: [opportunity] };
  const seized = resolveNewsCounterAction(state, opportunity.id);
  assert.equal(seized.dinarii, 200, 'the reward is paid, not the threat counter-cost');
  assert.equal(seized.activeNewsEvents[0].resolved, true);
  assert.equal(seized.dominance, clamp(base.dominance + 3, 0, 100));
}],
  ['a routine defeat neither clears a terminal ending nor exiles a shielded sovereign', () => {
  const base = createInitialCampaign(defaultProfile);
  const defeat: CombatOutcome = {
    victory: false,
    nationId: base.nations[0].id,
    missionType: 'siege',
    turnsTaken: 3,
    combosTriggered: 0,
    enemiesDefeated: 0,
    regulatorsAssassinated: 0,
    xpEarned: 0,
    dinariiEarned: 0,
    lootDrop: null,
    materialsEarned: {},
  };

  const divus: CampaignState = {
    ...base,
    endingReached: 'apotheosis_divus',
    dominance: 100,
    alignment: { ...base.alignment, ethicalDebt: 30 },
  };
  assert.equal(
    applyCombatOutcome(divus, defeat).endingReached,
    'apotheosis_divus',
    'a lost battle cannot erase the apotheosis'
  );

  const shielded: CampaignState = {
    ...base,
    dominance: 100,
    alignment: { ...base.alignment, ethicalDebt: 30 },
  };
  assert.equal(
    applyCombatOutcome(shielded, defeat).endingReached ?? null,
    null,
    'high dominance blocks the Codex Infamiae exile'
  );

  const exposed: CampaignState = {
    ...base,
    dominance: 40,
    alignment: { ...base.alignment, ethicalDebt: 20 },
  };
  assert.equal(applyCombatOutcome(exposed, defeat).endingReached, 'codex_infamiae_exile');
}],
  ['imperatorRaidReaction preview matches success and failure', () => {
  const base = createInitialCampaign(defaultProfile);
  const sad = { ...base, imperatorWickedness: 90 };
  assert.equal(imperatorRaidReaction(sad, true).approved, true);
  assert.equal(imperatorRaidReaction(sad, true).dinariiDelta, 45);
  assert.equal(imperatorRaidReaction(sad, false).dinariiDelta, 0);

  const ben = { ...base, imperatorWickedness: -90 };
  assert.equal(imperatorRaidReaction(ben, false).approved, false);
  assert.equal(imperatorRaidReaction(ben, false).dinariiDelta, -60);
  assert.equal(imperatorRaidReaction(ben, false).suspicionDelta, 12);

  const prag = { ...base, imperatorWickedness: 0 };
  assert.equal(imperatorRaidReaction(prag, true).dinariiDelta, 15);
}],
  ['the cycle step persists the world-held apotheosis stage without waiting for a rite', () => {
  const base = createInitialCampaign(defaultProfile);
  const stale: CampaignState = {
    ...base,
    religionDeclared: true,
    imperatorGod: true,
    apotheosis: { divusProclaimed: false, stage: 2 },
    nations: base.nations.map((n) => ({ ...n, stance: 'allied' as const })),
  };
  assert.equal(apotheosisStageOf(stale), 3, 'world holding is already live');
  const stepped = advanceGlobalCycle(stale);
  assert.equal(stepped.apotheosis?.stage, 3, 'the cycle persists the derived stage');
  assert.equal(stepped.apotheosis?.divusProclaimed, false);
}],
  ['W-13: a dispatch that resolves inside the cycle cannot flip the ending in the same cycle', () => {
  const base = createInitialCampaign(defaultProfile);
  // A knife-edge realm: the ethical debt already sits on the terminal line, and
  // Dominance is exactly 85, the `dominance < 85` half of `codex_infamiae_exile`.
  // The unanswered arena challenge lapses inside `stepLivingWorld` this cycle and
  // takes 2 Dominance with it — enough to cross the line, but only after the
  // ending has already been evaluated.
  const pendingChallenge: WorldDispatch = {
    id: 'wd_1_1_arena_challenge',
    cycle: 1,
    expiresCycle: 1,
    seq: 1,
    source: 'character',
    actorId: 'ag1',
    actorName: 'Aulus Blandus',
    title: 'The crowd demands an answer',
    body: 'An ambitious citizen challenges the throne on the sand.',
    participants: [],
    responses: [],
    status: 'pending',
    chosenResponseId: null,
    resolvedCycle: null,
    consequenceNote: null,
    chainId: null,
    linkedMissionId: null,
    linkedRouteIds: [],
    seed: 7,
    kind: 'arena_challenge',
    payload: {
      challengerAgentId: 'ag1',
      challengerName: 'Aulus Blandus',
      target: 'player',
      stakes: 'crowd_favour',
      category: 'beast_venatio',
    },
  };
  const state: CampaignState = {
    ...base,
    cycle: 1,
    dominance: 85,
    alignment: { ...base.alignment, ethicalDebt: 24 },
    livingWorld: {
      ...ensureLivingWorld(base),
      seq: 1,
      dispatches: [pendingChallenge],
    },
  };
  assert.equal(evaluateEnding(state), null, 'Dominance 85 is not below the exile line yet');

  const afterOne = advanceGlobalCycle(state);
  assert.equal(afterOne.livingWorld?.lastStepCycle, 2, 'the living world stepped this cycle');
  assert.equal(
    afterOne.livingWorld?.history[0]?.status,
    'lapsed',
    'the unanswered challenge lapsed inside the step'
  );
  assert.equal(
    afterOne.endingReached,
    null,
    'applyEndingState ran before the step, so the lapsed challenge cannot flip the ending in place'
  );
  assert.ok(
    afterOne.dominance < 85,
    'the lapse really did cross the exile line this cycle (the guarantee is ordering, not an inert effect)'
  );

  // The next cycle re-evaluates the ending and the exile lands — proof the
  // first cycle survived on ordering alone.
  const afterTwo = advanceGlobalCycle(afterOne);
  assert.equal(afterTwo.endingReached, 'codex_infamiae_exile');
}],
  ['trade routes generate net Dinarii and route 5% semantic tax (§A.7) to AMS Treasury', () => {
  const base = createInitialCampaign(defaultProfile);
  let state: CampaignState = {
    ...base,
    vetting: { ...base.vetting, completed: true, duelWon: true },
    currentOfficeId: 'civis',
    unlockedOfficeIds: ['aspirans', 'civis'],
  };
  const initialRoutes = state.tradeRoutes.length;
  state = establishTradeRoute(state, 'mediterranean', 'north_atlantic');
  assert.equal(state.tradeRoutes.length, initialRoutes + 1);

  const dinariiBefore = state.dinarii;
  const treasuryBefore = state.amsTreasury;
  state = advanceGlobalCycle(state);
  assert.equal(state.cycle, 2);
  assert.ok(state.dinarii > dinariiBefore);
  assert.ok(state.amsTreasury > treasuryBefore);
}],
  ['political manipulation: uncover scandal, leverage _Schuld, and draft targeted custom laws', () => {
  let state = createInitialCampaign(defaultProfile);
  const factionBefore = state.rivalFactions.find((f) => f.id === 'geneva_coalition')!;
  assert.equal(factionBefore.scandal.discovered, false);

  state = uncoverRivalScandal(state, 'geneva_coalition');
  const afterProbe = state.rivalFactions.find((f) => f.id === 'geneva_coalition')!;
  assert.equal(afterProbe.scandal.discovered, true);
  assert.equal(state.stats.scandalsUncovered, 1);

  state = leverageRivalScandal(state, 'geneva_coalition', 'exposed');
  const afterExpose = state.rivalFactions.find((f) => f.id === 'geneva_coalition')!;
  assert.equal(afterExpose.stigmatizedSuffix, '_Schuld');
  assert.ok(afterExpose.influence < factionBefore.influence);

  state = draftTargetedCustomLaw(
    state,
    'clause_word_seeding_trap',
    'geneva_coalition',
    'Brussels Implicit Covenant Act'
  );
  const afterLaw = state.rivalFactions.find((f) => f.id === 'geneva_coalition')!;
  assert.ok(afterLaw.influence < afterExpose.influence);
  assert.equal(state.draftedCustomLaws.length, 1);
  assert.equal(afterLaw.disenfranchised, true);
}],
  ['skill tree prerequisites, crafting, alliances, schemes, and optimized laws work cleanly', () => {
  let state = createInitialCampaign(defaultProfile);
  state = { ...state, currentOfficeId: 'imperator' };
  // Cannot unlock tier 2 without tier 1
  const blocked = unlockSkillNode(state, 'martial_2');
  assert.equal(blocked.unlockedSkillIds.length, 0);

  state = unlockSkillNode(state, 'martial_1');
  assert.ok(state.unlockedSkillIds.includes('martial_1'));
  state = unlockSkillNode(state, 'martial_2');
  assert.ok(state.unlockedSkillIds.includes('martial_2'));

  // Craft item
  const invBefore = state.inventory.length;
  state = craftRecipe(state, 'craft_promethium_rifle');
  assert.equal(state.inventory.length, invBefore + 1);
  assert.equal(state.stats.itemsCrafted, 1);

  // Enact optimized law §14.3 Mimetic Incursion
  // Enact optimized law §14.3 Mimetic Incursion (needs legislative authority)
  const originalOffice = state.currentOfficeId;
  state = draftImperialLaw({ ...state, dinarii: 500, currentOfficeId: 'legifer' }, 'law_mimetic_incursion');
  state = { ...state, currentOfficeId: originalOffice };
  assert.ok(state.enactedLawIds.includes('law_mimetic_incursion'));

  // Alliance & shadow scheme
  state = declareAlliance(state, 'north_atlantic');
  assert.equal(state.nations.find((n) => n.id === 'north_atlantic')?.stance, 'allied');

  const stabBefore = state.nations.find((n) => n.id === 'europa')!.stability;
  state = executeShadowScheme(state, 'europa');
  assert.ok(state.nations.find((n) => n.id === 'europa')!.stability < stabBefore);
}],
  ['the Imperium is open-ended: total dominance never ends the game', () => {
  let state = createInitialCampaign(defaultProfile);
  state = resolveNarrativeChoice(state, 'ch_1_trial', 'ch1_audit');
  assert.ok(state.resolvedChapterIds.includes('ch_1_trial'));

  // Total dominance is a milestone, not a victory — the game keeps going.
  assert.equal(
    evaluateEnding({
      ...state,
      dominance: 100,
      alignment: { tyranny: 50, shadow: 10, symbiosis: 10, ethicalDebt: 4 },
    }),
    null,
    'total dominance does not end the game'
  );
  assert.equal(
    evaluateEnding({
      ...state,
      dominance: 100,
      alignment: { tyranny: 10, shadow: 60, symbiosis: 15, ethicalDebt: 4 },
    }),
    null
  );
  assert.equal(
    evaluateEnding({
      ...state,
      dominance: 100,
      alignment: { tyranny: 10, shadow: 15, symbiosis: 70, ethicalDebt: 2 },
    }),
    null
  );

  // Only catastrophic loss is terminal.
  assert.equal(
    evaluateEnding({
      ...state,
      dominance: 40,
      alignment: { tyranny: 20, shadow: 10, symbiosis: 10, ethicalDebt: 24 },
    }),
    'codex_infamiae_exile'
  );
}],
  ['clamp contains NaN / non-number inputs so one bad field cannot poison state', () => {
  assert.equal(clamp(NaN, 12, 100), 12);
  assert.equal(clamp(undefined as unknown as number, 12, 100), 12);
  assert.equal(clamp(Infinity, 0, 100), 100);
  assert.equal(clamp(-Infinity, 0, 100), 0);
  assert.equal(clamp(42, 0, 100), 42, 'finite values keep their exact behaviour');
}],
  ['dictate opposition effects move the index in their declared direction', () => {
  const base = createInitialCampaign(defaultProfile);
  const imperator: CampaignState = {
    ...base,
    currentOfficeId: 'imperator',
    notoriety: 0,
    rivalFactions: base.rivalFactions.map((f) => ({
      ...f,
      influence: 50,
      disenfranchised: false,
    })),
  };
  // All four blocs at 50 Influence with no notoriety => index 50.
  const calmed = applyImperialDictate(imperator, 'lex_vigilantiae_militaris'); // opposition −5
  assert.equal(calmed.oppositionPower, 45, 'a reducing dictate lowers opposition');

  const inflamed = applyImperialDictate(imperator, 'voluntas_imperatoris'); // opposition +6
  assert.equal(inflamed.oppositionPower, 56, 'a raising dictate raises opposition');
}],
  ['dictate alignment axes clamp to 0–100', () => {
  const base = createInitialCampaign(defaultProfile);
  const imperator: CampaignState = { ...base, currentOfficeId: 'imperator', notoriety: 0 };

  const shadow = applyImperialDictate(
    { ...imperator, alignment: { ...base.alignment, shadow: 98 } },
    'selective_memory' // shadow +5
  );
  assert.equal(shadow.alignment.shadow, 100);

  const tyranny = applyImperialDictate(
    { ...imperator, alignment: { ...base.alignment, tyranny: 99 } },
    'lineage_abolishment' // tyranny +3
  );
  assert.equal(tyranny.alignment.tyranny, 100);

  const symbiosis = applyImperialDictate(
    { ...imperator, alignment: { ...base.alignment, symbiosis: 99 } },
    'successor_appointment' // symbiosis +4
  );
  assert.equal(symbiosis.alignment.symbiosis, 100);
}],
  ['dictate opposition is scored from post-effect factions and never recomputed away', () => {
  const base = createInitialCampaign(defaultProfile);
  const imperator: CampaignState = {
    ...base,
    currentOfficeId: 'imperator',
    notoriety: 40,
    rivalFactions: base.rivalFactions.map((f) => ({
      ...f,
      influence: 50,
      disenfranchised: false,
    })),
  };

  // Council of the Shadow cuts every faction to 46 (-4 Influence) with no
  // opposition effect. The post-effect base is then 46 + notoriety/4 = 56;
  // recomputing from the pre-effect factions would leave 60.
  const shadowCouncil = applyImperialDictate(imperator, 'council_shadow');
  assert.equal(shadowCouncil.oppositionPower, 56);

  // The +6 delta rides on top of that base rather than being overwritten by a
  // bare computeOppositionIndex call: 50 + 10 + 6 = 66.
  const inflamed = applyImperialDictate(imperator, 'voluntas_imperatoris');
  assert.equal(inflamed.oppositionPower, 66);
}],
  ['dictate opposition clamps to 0–100 at both ends', () => {
  const base = createInitialCampaign(defaultProfile);
  const imperator: CampaignState = { ...base, currentOfficeId: 'imperator', notoriety: 0 };

  const empty = {
    ...imperator,
    rivalFactions: imperator.rivalFactions.map((f) => ({ ...f, influence: 0 })),
  };
  assert.equal(
    applyImperialDictate(empty, 'lex_vigilantiae_militaris').oppositionPower,
    0,
    'a lowering dictate cannot push opposition below zero'
  );

  const full = {
    ...imperator,
    rivalFactions: imperator.rivalFactions.map((f) => ({ ...f, influence: 100 })),
  };
  assert.equal(
    applyImperialDictate(full, 'voluntas_imperatoris').oppositionPower,
    100,
    'a raising dictate cannot push opposition above one hundred'
  );
}],
  ['an enacted statute can be repealed, at a cost, and only by the Imperator', () => {
  let state: CampaignState = { ...createInitialCampaign(defaultProfile), currentOfficeId: 'imperator', dinarii: 500 };
  state = draftImperialLaw(state, 'law_mimetic_incursion');
  assert.ok(state.enactedLawIds.includes('law_mimetic_incursion'), 'statute enacted');

  const dinariiAfter = state.dinarii;
  state = repealImperialLaw(state, 'law_mimetic_incursion');
  assert.ok(!state.enactedLawIds.includes('law_mimetic_incursion'), 'statute repealed');
  assert.ok(state.dinarii < dinariiAfter, 'repeal costs silver');
  assert.ok(state.oppositionPower > 0, 'repeal angers the Curia');

  const aspirant: CampaignState = { ...createInitialCampaign(defaultProfile), currentOfficeId: 'aspirans', dinarii: 500, enactedLawIds: ['law_mimetic_incursion'] };
  assert.ok(
    repealImperialLaw(aspirant, 'law_mimetic_incursion').enactedLawIds.includes('law_mimetic_incursion'),
    'a non-Imperator cannot repeal'
  );
}],
  ['starting rolled intellect and charisma stay >= 5 to prevent permanent soft-locks', async () => {
  const { rollCharacterStats } = await import('./lifeSimEngine');
  const { courtshipGate, officeAttributeShortfalls } = await import('./attributes');
  for (let seed = 1; seed <= 200; seed++) {
    const rolled = rollCharacterStats('tactician', [], seed);
    assert.ok(rolled.stats.intellect >= 5, `seed ${seed} intellect ${rolled.stats.intellect} >= 5`);
    assert.ok(rolled.stats.charisma >= 5, `seed ${seed} charisma ${rolled.stats.charisma} >= 5`);
    assert.equal(courtshipGate(rolled.stats, 'Aurelia-VII', 'Tester').allowed, true);
    assert.deepEqual(officeAttributeShortfalls('legifer', 3, rolled.stats), []);
  }
}],
  ['the arena circuit purse bonus is paid on gladiator victories and consolations', () => {
  const base = createInitialCampaign(defaultProfile);
  // 8 circuit wins = the 20% tier.
  const record: ArenaRecord = {
    tournamentsHeld: 8,
    tournamentsWon: 8,
    spectacleHigh: 40,
    crowdFervor: 20,
  };
  const campaign: CampaignState = { ...base, arenaRecord: record };

  const victory = applyCombatOutcome(campaign, gladiatorOutcome(campaign));
  // Base purse 185 + 20% circuit = 222.
  assert.equal(victory.dinarii - campaign.dinarii, 222);
  assert.match(victory.markusBriefing, /circuit/i);

  const defeat = applyCombatOutcome(campaign, gladiatorOutcome(campaign, { victory: false }));
  // Consolation 50 + 20% circuit = 60.
  assert.equal(defeat.dinarii - campaign.dinarii, 60);
  assert.match(defeat.markusBriefing, /circuit/i);
}],
  ['a normal 3D Gladiator Games victory satisfies a beast-hunt demand with deployed-fighter tags', () => {
  const base = createInitialCampaign(defaultProfile);
  const beast = base.pets[0];
  const demand: ImperatorArenaDemand = {
    id: 'demand_test_monstrum',
    cycle: 1,
    title: 'The Monstrum Edict',
    description: 'A monster must be seen on the sand.',
    category: 'beast_venatio',
    requiredTags: ['monstrous'],
    minSpectacle: 30,
    rewardDinarii: 120,
    rewardFervor: 6,
    suspicionOnFail: 10,
    tone: 'monstrous',
  };
  const campaign: CampaignState = {
    ...base,
    pets: base.pets.map((p) => (p.id === beast.id ? { ...p, tamed: true } : p)),
    activePetId: beast.id,
    imperatorArenaDemand: demand,
  };

  const satisfied = applyCombatOutcome(campaign, gladiatorOutcome(campaign, { dinariiEarned: 0 }));
  assert.equal(satisfied.imperatorArenaDemand, null, 'the demand is fulfilled');
  assert.equal(satisfied.arenaRecord?.demandsFulfilled, 1);
  // Base gladiator purse (85) + the Imperator's Purse (120).
  assert.equal(satisfied.dinarii - campaign.dinarii, 85 + 120);
  assert.match(satisfied.markusBriefing, /Monstrum Edict/);

  // Without the monstrous beast (or any other deployed fighter) the tag-gated
  // demand cannot be met.
  const emptySands: CampaignState = { ...campaign, pets: [], activePetId: null };
  const unmet = applyCombatOutcome(emptySands, gladiatorOutcome(emptySands, { dinariiEarned: 0 }));
  assert.ok(unmet.imperatorArenaDemand, 'the tag-gated demand survives an unmet card');
  assert.equal(unmet.arenaRecord?.demandsFulfilled ?? 0, 0);
}],
  ['a cinematic card satisfies a demand whose bracket it actually fields', () => {
  const base = createInitialCampaign(defaultProfile);
  const demand: ImperatorArenaDemand = {
    id: 'demand_test_slave_ludus',
    cycle: 1,
    title: 'The Gilded Pram',
    description: 'The throne wants humiliation, not a duel.',
    category: 'slave_ludus',
    requiredTags: [],
    minSpectacle: 30,
    rewardDinarii: 200,
    rewardFervor: 8,
    suspicionOnFail: 10,
    tone: 'humiliation',
  };
  const campaign: CampaignState = { ...base, imperatorArenaDemand: demand };
  const nation = campaign.nations[0];
  const encounter = createCombatEncounter(nation, 'gladiator_games', campaign, {
    spectator: true,
    spectatorBout: {
      category: 'slave_ludus',
      fighter: { kind: 'asylum', id: 'inmate_demand', name: 'Condemned Inmate' },
    },
  });

  // Wave 3 puts a live crowd demand on every Gladiator Games card; strip it here
  // so this case isolates the Imperator's Purse bracket (the demand payout is
  // covered in arenaDemandSettlement.test.ts).
  const won = { ...encounter, phase: 'victory' as const, crowdDemand: undefined };
  const outcome = buildCombatOutcome(won, campaign);
  assert.equal(outcome.dinariiEarned, 80, 'the Slave Games purse is paid by the card');
  const after = applyCombatOutcome(campaign, outcome);

  assert.equal(after.imperatorArenaDemand, null, 'the demand is fulfilled');
  assert.equal(after.arenaRecord?.demandsFulfilled, 1);
  assert.equal(after.dinarii - campaign.dinarii, 80 + 200, 'card purse plus the Imperator\'s Purse');
  assert.match(after.markusBriefing, /Gilded Pram/);

  // A normal 3D Gladiator Games card is judged as a Beast Hunt, so a demand for
  // a different cinematic bracket is left standing.
  const unmet = applyCombatOutcome(campaign, gladiatorOutcome(campaign));
  assert.ok(unmet.imperatorArenaDemand, 'a mismatched bracket does not satisfy the demand');
  assert.equal(unmet.arenaRecord?.demandsFulfilled ?? 0, 0);
}],
  ['a single-fighter spectacle card awards no battle XP to the idle retinue', () => {
  const base = createInitialCampaign(defaultProfile);
  const pet = base.pets[0];
  const ally = base.autonomousAgents[0];
  const campaign: CampaignState = {
    ...base,
    activePetId: pet.id,
    pets: base.pets.map((p) => (p.id === pet.id ? { ...p, tamed: true, combatXp: 0 } : p)),
    activeAllySupport: {
      id: ally.id,
      name: ally.name,
      roleTag: 'Ally',
      source: 'Spouse' as const,
      attack: 10,
      maxHp: 50,
    },
  };
  const petXpBefore = campaign.pets.find((p) => p.id === pet.id)?.combatXp ?? 0;
  const allyXpBefore = campaign.autonomousAgents.find((a) => a.id === ally.id)?.combatXp ?? 0;

  const encounter = createCombatEncounter(campaign.nations[0], 'gladiator_games', campaign, {
    spectator: true,
    spectatorBout: {
      category: 'ludi_asyli',
      fighter: { kind: 'asylum', id: 'inmate_idle_retinue', name: 'Condemned Inmate' },
    },
  });
  const won = { ...encounter, phase: 'victory' as const };
  const after = applyCombatOutcome(campaign, buildCombatOutcome(won, campaign));

  assert.equal(
    after.pets.find((p) => p.id === pet.id)?.combatXp ?? 0,
    petXpBefore,
    'the idle active beast did not take the sand and earns no battle XP'
  );
  assert.equal(
    after.autonomousAgents.find((a) => a.id === ally.id)?.combatXp ?? 0,
    allyXpBefore,
    'the idle ally did not take the sand and earns no battle XP'
  );
}],
  ['own-fighter spectacle defeats are lethal and stain dominance, ethics and tyranny', () => {
  const base = createInitialCampaign(defaultProfile);
  const spouseAgent = base.autonomousAgents[0];
  const heir = {
    id: 'heir_strategy_own',
    name: 'Aurelia Vex',
    gender: 'female' as const,
    stats: { might: 6, agility: 6, intellect: 5, charisma: 5, cunning: 5, resilience: 6 },
    generation: 2,
    bornCycle: 1,
    ageCycles: 4,
    parentSpouseName: 'Livia Vex',
    inheritedTraitIds: [],
    potentialStats: {},
    doctrineFocus: 'Martial' as const,
    isDesignatedHeir: true,
    tutoringLevel: 2,
    affinity: 70,
    politicalStance: 'Civic Reform' as const,
    autonomyMood: 'Harmonious' as const,
    willingToJoinMission: true,
    psyche: 100,
    combatXp: 0,
    combatLevel: 1,
  };
  const campaign: CampaignState = {
    ...base,
    vetting: {
      ...base.vetting,
      completed: true,
      duelWon: true,
      passedInquiryIds: (base.vetting.inquiries ?? []).map((i) => i.id),
    },
    currentOfficeId: 'vetting_agent' as const,
    unlockedOfficeIds: ['aspirans', 'civis', 'vetting_agent'] as DoctrinalOfficeId[],
    dynasty: {
      ...base.dynasty,
      heirs: [heir],
      spouseAgentId: spouseAgent.id,
      spouseName: spouseAgent.name,
    },
    spouseState: { ...initialSpouseState(), grievance: 10 },
  };
  const nation = campaign.nations[0];

  // child_ludus defeat: the heir dies on the sand — removed and queued for the Libitinarius.
  const childBout = {
    category: 'child_ludus' as const,
    fighter: { kind: 'child' as const, id: heir.id, name: heir.name, heirId: heir.id },
    party: [{ kind: 'spouse' as const, id: spouseAgent.id, name: spouseAgent.name }],
  };
  const childState = createCombatEncounter(nation, 'gladiator_games', campaign, {
    spectator: true,
    spectatorBout: childBout,
  });
  const childLost = { ...childState, phase: 'defeat' as const };
  const afterChild = applyCombatOutcome(campaign, buildCombatOutcome(childLost, campaign));
  assert.equal(afterChild.dynasty.heirs.length, 0, 'a defeated heir is slain on the sand');
  assert.equal(
    (afterChild.remains ?? []).length,
    (campaign.remains ?? []).length + 2,
    'both fallen family members queue for the Libitinarius'
  );
  assert.equal(afterChild.dominance, clamp(campaign.dominance - 2, 0, 100));
  assert.equal(afterChild.ethicalScore, clamp(campaign.ethicalScore - 8, -100, 100));
  assert.equal(afterChild.alignment.tyranny, campaign.alignment.tyranny + 4);
  assert.match(afterChild.markusBriefing, /did not rise/i);

  // spouse_arena defeat: the spouse stays, but grievance rises.
  const spouseBout = {
    category: 'spouse_arena' as const,
    fighter: { kind: 'spouse' as const, id: spouseAgent.id, name: spouseAgent.name },
  };
  const spouseState = createCombatEncounter(nation, 'gladiator_games', campaign, {
    spectator: true,
    spectatorBout: spouseBout,
  });
  const spouseLost = { ...spouseState, phase: 'defeat' as const };
  const afterSpouse = applyCombatOutcome(campaign, buildCombatOutcome(spouseLost, campaign));
  assert.equal(
    afterSpouse.autonomousAgents.some((a) => a.id === spouseAgent.id),
    false,
    'a defeated spouse is slain on the sand'
  );
  assert.equal(afterSpouse.dynasty.spouseAgentId, null);
  assert.equal(afterSpouse.dynasty.spouseName, null);
  assert.equal(afterSpouse.spouseState, null, 'the spouse grievance dies with her');
  assert.equal(
    (afterSpouse.remains ?? []).length,
    (campaign.remains ?? []).length + 1,
    'the body queues for the Libitinarius'
  );
  assert.equal(afterSpouse.dominance, clamp(campaign.dominance - 2, 0, 100));

  // child_ludus victory: the house takes the 90 DA purse.
  const childWon = { ...childState, phase: 'victory' as const };
  const wonOutcome = buildCombatOutcome(childWon, campaign);
  assert.equal(wonOutcome.dinariiEarned, 90);
  const afterWin = applyCombatOutcome(campaign, wonOutcome);
  assert.equal(afterWin.dinarii, campaign.dinarii + 90);
  assert.match(afterWin.markusBriefing, /triumphed(?: together)? on the sand/i);
}],
  ['the War Table licence select mirrors techLicenseOptions (no dead-end tiers)', () => {
  const view = readFileSync(join(process.cwd(), 'src/components/WarTableView.tsx'), 'utf8');
  assert.match(view, /import \{ techLicenseOptions \} from '\.\.\/game\/civicInstruments';/);
  assert.match(view, /const licensableTechOptions = techLicenseOptions\(campaign\)\.filter\(/);
  assert.ok(!view.includes('TECHNOLOGIES'), 'the old every-unresearched-tech list is gone');

  const base = createInitialCampaign(defaultProfile);
  const campaign: CampaignState = {
    ...base,
    dinarii: 5000,
    energyStockpile: 200,
    vetting: { ...base.vetting, completed: true, duelWon: true },
    researchedTechs: ['aether_condenser'],
  };
  const ally = campaign.nations.find((nation) => nation.stance === 'allied')!;
  // Same de-duplication the War Table select applies before rendering <option>s.
  const selectable = techLicenseOptions(campaign)
    .filter((option) => option.allyId === ally.id)
    .filter(
      (option, index, rows) => rows.findIndex((row) => row.techId === option.techId) === index
    );
  assert.deepEqual(selectable.map((option) => option.techId), ['promethium_bloom']);
  for (const option of selectable) {
    const licensed = exchangeTech(campaign, option.allyId, option.techId);
    assert.equal(licensed.ok, true, `${option.techId} must be acceptable at the displayed price`);
    assert.equal(licensed.state.dinarii, campaign.dinarii - option.price);
  }
  assert.deepEqual(techLicenseOptions({ ...campaign, researchedTechs: [] }), []);
  assert.equal(
    exchangeTech({ ...campaign, researchedTechs: [] }, ally.id, 'aether_condenser').ok,
    false,
    'an unowned tier-1 root is not a selectable licence'
  );
}],
];

























const gladiatorOutcome = (campaign: CampaignState, over: Partial<CombatOutcome> = {}): CombatOutcome => ({
  victory: true,
  nationId: campaign.nations[0].id,
  missionType: 'gladiator_games',
  turnsTaken: 3,
  combosTriggered: 0,
  enemiesDefeated: 1,
  regulatorsAssassinated: 0,
  xpEarned: 100,
  dinariiEarned: 100,
  lootDrop: null,
  materialsEarned: {},
  ...over,
});







test('strategyEngine.test.ts — 31 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'strategyEngine.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
