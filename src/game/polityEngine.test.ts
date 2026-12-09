import assert from 'node:assert/strict';
import test from 'node:test';
import { createCombatEncounter } from './combatEngine';
import {
  adoptOrTameBeast,
  ascendAsHeir,
  barterMarketItem,
  buyMarketItem,
  interactWithCitizen,
  proposeMarriage,
  requestMissionAllySupport,
  resolveFamilyArgument,
  stealMarketItem,
  triggerFamilyArgument,
  tutorHeir,
  welcomeHeir,
} from './lifeSimEngine';
import {
  answerVettingInquiry,
  applyForDoctrinalOffice,
  completeVettingDuel,
  stepAutonomousPolity,
  VETTING_INQUIRIES,
} from './polityEngine';
import {
  applyCombatOutcome,
  applyGeopoliticalNewsEvents,
  createInitialCampaign,
  resolveNewsCounterAction,
} from './strategyEngine';

const FEMALE_PROFILE = {
  name: 'Valeria Corvus',
  gender: 'female' as const,
  roleId: 'inquisitor' as const,
  companionId: 'sentinel' as const,
  sigilId: 'eclipse' as const,
  traitIds: ['shadow_fingered' as const, 'ruthless_machiavellian' as const],
};

/** A vetted, fully eligible Imperator applicant, optionally tuned for ethical-debt tests. */
function makeEligibleImperator(options: {
  ethicalDebt?: number;
  amsTreasury?: number;
  tradeRoutes?: ReturnType<typeof createInitialCampaign>['tradeRoutes'];
} = {}): ReturnType<typeof createInitialCampaign> {
  let state = createInitialCampaign(FEMALE_PROFILE);
  for (const inq of (state.vetting.inquiries ?? VETTING_INQUIRIES)) {
    state = answerVettingInquiry(state, inq.id, inq.options.findIndex((o) => o.isAligned)).state;
  }
  state = completeVettingDuel(state);
  return {
    ...state,
    ethicalScore: -100,
    alignment: { ...state.alignment, ethicalDebt: options.ethicalDebt ?? 0 },
    dinarii: 10000,
    dominance: 90,
    amsTreasury: options.amsTreasury ?? 500,
    tradeRoutes: options.tradeRoutes ?? state.tradeRoutes,
    characterStats: { ...state.characterStats, charisma: 9, intellect: 8 },
    unlockedOfficeIds: ['civis', 'vetting_agent', 'legifer', 'custos_umbrae'],
    stats: {
      ...state.stats,
      lawsDrafted: 8,
      siegesWon: 6,
      regulatorsAssassinated: 3,
      schemesExecuted: 5,
    },
  };
}

test('Mission 1 Vetting Trial promotes Civis Aspirans to Civis Atlantis and inscribes Culturae', () => {
  let state = createInitialCampaign(FEMALE_PROFILE);
  assert.equal(state.currentOfficeId, 'aspirans');
  assert.equal(state.profile.gender, 'female');
  assert.ok(state.ethicalScore < 0, 'Ruthless & Shadow-Fingered traits start negative ethical score');

  for (const inq of (state.vetting.inquiries ?? VETTING_INQUIRIES)) {
    const alignedIdx = inq.options.findIndex((o) => o.isAligned);
    const res = answerVettingInquiry(state, inq.id, alignedIdx);
    assert.equal(res.accepted, true);
    state = res.state;
  }
  assert.equal(state.vetting.passedInquiryIds.length, 4);

  state = completeVettingDuel(state);
  assert.equal(state.vetting.completed, true);
  assert.equal(state.currentOfficeId, 'civis');
  assert.ok(
    state.culturaeEntries.some((c) => c.playerAuthored && c.title.includes('Initiation')),
    'Vetting completion inscribes a player deed into Culturae'
  );
});

test('Doctrinal Office BFT Vote promotes vetted citizen up the career ladder', () => {
  let state = createInitialCampaign(FEMALE_PROFILE);
  for (const inq of (state.vetting.inquiries ?? VETTING_INQUIRIES)) {
    const alignedIdx = inq.options.findIndex((o) => o.isAligned);
    state = answerVettingInquiry(state, inq.id, alignedIdx).state;
  }
  state = completeVettingDuel(state);
  state = { ...state, dinarii: 1000, dominance: 35 };

  const res = applyForDoctrinalOffice(state, 'vetting_agent', 'I swear to test every aspirant under Regula Octava.');
  assert.equal(res.approved, true);
  assert.equal(res.state.currentOfficeId, 'vetting_agent');
  assert.equal(res.votes.length, 5);
});

test('Autonomous Polity ticks advance agent missions and log to Chronicle', () => {
  let state = createInitialCampaign(FEMALE_PROFILE);
  const initialTick = state.polityTick;
  for (let i = 0; i < 6; i++) {
    state = stepAutonomousPolity(state);
  }
  assert.equal(state.polityTick, initialTick + 6);
  assert.ok(state.stats.autonomousMissionsCompleted >= 1, 'At least one autonomous agent mission completes');
  assert.ok(state.polityChronicle.length > 2);
});

test('Imperial Bazaar supports Buy, Barter, and Steal with ethical & Culturae impact', () => {
  let state = createInitialCampaign(FEMALE_PROFILE);
  state = {
    ...state,
    dinarii: 800,
    resources: { promethium: 10, aetherCores: 10, sovereignGold: 10, voidShards: 10 },
  };

  const buyRes = buyMarketItem(state, state.marketListings[0].id);
  assert.equal(buyRes.ok, true);
  state = buyRes.state;

  const barterRes = barterMarketItem(state, state.marketListings[1].id);
  assert.equal(barterRes.ok, true);
  state = barterRes.state;

  // Inquisitor + shadow_fingered has high cunning/stealth -> can steal a low-DC item
  const stealTarget = state.marketListings.find((m) => m.stock > 0 && m.stealDifficulty <= 65);
  assert.ok(stealTarget);
  const prevEthics = state.ethicalScore;
  const stealRes = stealMarketItem(state, stealTarget.id);
  state = stealRes.state;
  assert.ok(state.ethicalScore < prevEthics, 'Stealing lowers ethical score');
});

test('Marriages, Lineage Heirs, Free-Will Mission Support/Refusal & Real-Life Family Arguments', () => {
  let state = createInitialCampaign({
    name: 'Valerius Corvus',
    gender: 'male',
    roleId: 'arbitrator',
    companionId: 'justiciar',
    sigilId: 'aquila',
    traitIds: ['benevolent_steward', 'silver_tongued'],
  });
  state = { ...state, dinarii: 500 };

  const targetAgent = state.autonomousAgents[0];
  // Build affinity to >= 45 via civic interactions
  for (let i = 0; i < 3; i++) {
    state = interactWithCitizen(state, targetAgent.id, 'donate').state;
  }

  const wedRes = proposeMarriage(state, targetAgent.id);
  assert.equal(wedRes.ok, true);
  state = wedRes.state;
  assert.equal(state.dynasty.spouseAgentId, targetAgent.id);

  // Welcome an heir & tutor them
  const heirRes = welcomeHeir(state, 'Cassia Corvus', 'Jurisprudence');
  assert.equal(heirRes.ok, true);
  state = heirRes.state;
  assert.equal(state.dynasty.heirs.length, 1);

  const heirId = state.dynasty.heirs[0].id;
  const tutorRes = tutorHeir(state, heirId);
  assert.equal(tutorRes.ok, true);
  state = tutorRes.state;
  assert.equal(state.dynasty.heirs[0].tutoringLevel, 1);

  // Trigger and resolve a real-life political/money family argument
  const argRes = triggerFamilyArgument(state, 'Money');
  assert.equal(argRes.ok, true);
  state = argRes.state;
  assert.ok(state.dynasty.activeArgument);

  const resolveRes = resolveFamilyArgument(state, state.dynasty.activeArgument!.choices[0].id);
  assert.equal(resolveRes.ok, true);
  state = resolveRes.state;
  assert.equal(state.dynasty.activeArgument, null);

  // Spouse with high affinity joins mission; rebellious child with tyranny clash refuses
  const joinRes = requestMissionAllySupport(state, { kind: 'citizen', agentId: targetAgent.id });
  assert.equal(joinRes.accepted, true);
  state = joinRes.state;
  assert.equal(state.activeAllySupport?.id, targetAgent.id);

  // Generational succession transfers mantle to Generation 2 heir
  const succRes = ascendAsHeir(state, heirId);
  assert.equal(succRes.ok, true);
  assert.equal(succRes.state.dynasty.generation, 2);
  assert.equal(succRes.state.profile.name, 'Cassia Corvus');
  assert.equal(succRes.state.dynasty.ancestors.length, 1);
});

test('Pets, Wild Beasts, Allied NPCs & Roman Gladiator Games deploy onto 6x5 combat grid', () => {
  let state = createInitialCampaign(FEMALE_PROFILE);
  state = { ...state, dinarii: 400 };

  const tameRes = adoptOrTameBeast(state, 'beast_caspian_panther');
  assert.equal(tameRes.ok, true);
  state = tameRes.state;
  assert.equal(state.activePetId, 'beast_caspian_panther');

  // Enlist a willing citizen ally
  const gladiatorAgent = state.autonomousAgents.find((a) => a.id === 'agent_gladiator')!;
  state = interactWithCitizen(state, gladiatorAgent.id, 'donate').state;
  state = interactWithCitizen(state, gladiatorAgent.id, 'donate').state;
  const allyRes = requestMissionAllySupport(state, { kind: 'citizen', agentId: gladiatorAgent.id });
  assert.equal(allyRes.accepted, true);
  state = allyRes.state;

  const encounter = createCombatEncounter(state.nations[0], 'gladiator_games', state);
  const playerUnits = encounter.units.filter((u) => u.faction === 'player');
  const enemyUnits = encounter.units.filter((u) => u.faction === 'enemy');

  assert.equal(playerUnits.length, 4, 'Hero + AI Companion + Tamed Panther + Allied NPC deploy together');
  assert.ok(enemyUnits.some((e) => e.name.includes('Lion')), 'Wild Arena Lion fights in Roman Gladiator Games');

  const afterWin = applyCombatOutcome(state, {
    victory: true,
    nationId: state.nations[0].id,
    missionType: 'gladiator_games',
    turnsTaken: 4,
    combosTriggered: 2,
    enemiesDefeated: 3,
    regulatorsAssassinated: 0,
    xpEarned: 110,
    dinariiEarned: 95,
    lootDrop: null,
    materialsEarned: { promethium: 1 },
  });
  assert.equal(afterWin.gladiatorWins, 1);
  assert.ok(afterWin.culturaeEntries.some((c) => c.title.includes('Amphitheatrum')));
});

test('Live Geopolitical News events shift nation grip and resolve via countermeasure', () => {
  let state = createInitialCampaign(FEMALE_PROFILE);
  state = { ...state, dinarii: 400 };
  const prevGrip = state.nations[0].regulatoryGrip;

  state = applyGeopoliticalNewsEvents(state, [
    {
      id: 'news_test_1',
      headline: 'Continental AI Audit Compact Tightens Compute Mandates',
      category: 'AI Regulation',
      targetNationId: state.nations[0].id,
      summary: 'New cross-border compliance curbs pressure autonomous data sanctuaries.',
      regulatoryGripDelta: 12,
      stabilityDelta: -4,
      counterActionLabel: 'Deploy Legio Artificia Decoy',
      counterActionDescription: 'Route sanctuary traffic through veiled sovereign corridors.',
      counterDinariiCost: 80,
      counterDominanceGain: 6,
      counterGripReduction: 18,
      sources: [],
      resolved: false,
      parsedAt: new Date().toISOString(),
    },
  ]);

  assert.equal(state.nations[0].regulatoryGrip, Math.min(100, prevGrip + 12));
  const afterCounter = resolveNewsCounterAction(state, 'news_test_1');
  assert.equal(afterCounter.activeNewsEvents[0].resolved, true);
  assert.ok(afterCounter.nations[0].regulatoryGrip < state.nations[0].regulatoryGrip);
});

test('Pure-evil sovereign (max Ethical Debt) can still ascend to Imperator under Voluntas Imperatoris', () => {
  const state = makeEligibleImperator({ ethicalDebt: 30 });

  const res = applyForDoctrinalOffice(state, 'imperator', 'I ascend by Voluntas Imperatoris (§0.1).');
  assert.equal(res.approved, true, 'Moral debt alone must not bar Imperator ascension');
  assert.equal(res.state.currentOfficeId, 'imperator');
  assert.equal(
    res.votes.find((v) => v.agentId === 'agent_justiciar')!.vote,
    'VETO',
    'Ethics seat vetoes excessive Ethical Debt'
  );
  assert.equal(
    res.votes.filter((v) => v.vote === 'APPROVE').length,
    4,
    'Remaining four Councillors still carry the 4/5 BFT supermajority'
  );
});

test('Ethics seat vetoes an unfit applicant so the application fails; a fit applicant still passes', () => {
  const oath = 'I pledge my office to the Imperium under the Codex Morum.';

  // Fit applicant: Ethical Debt within the Imperator limit (maxEthicalDebt 14).
  const fit = applyForDoctrinalOffice(makeEligibleImperator({ ethicalDebt: 8 }), 'imperator', oath);
  assert.equal(fit.approved, true, 'A fit applicant is still invested');
  assert.equal(fit.votes.find((v) => v.agentId === 'agent_justiciar')!.vote, 'APPROVE');

  // Unfit applicant: debt exceeds the limit, and the Logician withholds solvency,
  // so the Ethics seat's veto denies the 4/5 supermajority.
  const unfit = applyForDoctrinalOffice(
    makeEligibleImperator({ ethicalDebt: 30, amsTreasury: 0, tradeRoutes: [] }),
    'imperator',
    oath
  );
  assert.equal(unfit.approved, false, 'An unfit applicant is rejected');
  const justiciar = unfit.votes.find((v) => v.agentId === 'agent_justiciar')!;
  assert.equal(justiciar.vote, 'VETO', 'The Ethics seat actually vetoes the unfit applicant');
  assert.match(justiciar.rationale, /Purgatio/);
});

test('Standing missions appear automatically without a requested audience', () => {
  const state = createInitialCampaign(FEMALE_PROFILE);
  assert.ok(Array.isArray(state.standingMissions), 'standingMissions is present on a fresh campaign');
  assert.ok(state.standingMissions.length >= 1, 'at least one standing mission auto-appears at start');
  assert.ok(
    state.standingMissions.every((m) => m.targetNationId && m.missionType && m.title),
    'every standing mission is fully formed'
  );
  assert.ok(
    state.standingMissions.every((m) => m.source === 'markus' || m.source === 'iac' || m.source === 'war_table'),
    'standing mission sources are valid'
  );
});
