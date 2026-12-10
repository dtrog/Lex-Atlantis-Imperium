import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advanceGlobalCycle,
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
  imperatorRaidReaction,
  executeShadowScheme,
  leverageRivalScandal,
  resolveNarrativeChoice,
  uncoverRivalScandal,
  unlockSkillNode,
} from './strategyEngine';
import type { CampaignState } from './types';

const defaultProfile = {
  name: 'Valerius Corvus',
  roleId: 'magnate' as const,
  companionId: 'justiciar' as const,
  sigilId: 'trident' as const,
};


test('slave raids need no office and the Imperator reacts by temperament', () => {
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
});

test('imperatorRaidReaction preview matches success and failure', () => {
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
});

test('trade routes generate net Dinarii and route 5% semantic tax (§A.7) to AMS Treasury', () => {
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
});

test('political manipulation: uncover scandal, leverage _Schuld, and draft targeted custom laws', () => {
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
});

test('skill tree prerequisites, crafting, alliances, schemes, and optimized laws work cleanly', () => {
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
});

test('the Imperium is open-ended: total dominance never ends the game', () => {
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
});

test('clamp contains NaN / non-number inputs so one bad field cannot poison state', () => {
  assert.equal(clamp(NaN, 12, 100), 12);
  assert.equal(clamp(undefined as unknown as number, 12, 100), 12);
  assert.equal(clamp(Infinity, 0, 100), 100);
  assert.equal(clamp(-Infinity, 0, 100), 0);
  assert.equal(clamp(42, 0, 100), 42, 'finite values keep their exact behaviour');
});

test('an enacted statute can be repealed, at a cost, and only by the Imperator', () => {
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
});

test('starting rolled intellect and charisma stay >= 5 to prevent permanent soft-locks', async () => {
  const { rollCharacterStats } = await import('./lifeSimEngine');
  const { courtshipGate, officeAttributeShortfalls } = await import('./attributes');
  for (let seed = 1; seed <= 200; seed++) {
    const rolled = rollCharacterStats('tactician', [], seed);
    assert.ok(rolled.stats.intellect >= 5, `seed ${seed} intellect ${rolled.stats.intellect} >= 5`);
    assert.ok(rolled.stats.charisma >= 5, `seed ${seed} charisma ${rolled.stats.charisma} >= 5`);
    assert.equal(courtshipGate(rolled.stats, 'Aurelia-VII', 'Tester').allowed, true);
    assert.deepEqual(officeAttributeShortfalls('legifer', 3, rolled.stats), []);
  }
});
