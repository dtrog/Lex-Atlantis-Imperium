// @consolidated-by scripts/consolidate-tests.mjs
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
  applyGeminiCollaboration,
  checkOfficeEligibility,
  completeVettingDuel,
  createInitialAutonomousAgents,
  isDoctrinalOfficeId,
  OFFICE_SWITCH_FEE,
  requestNewIdentity,
  stepAutonomousPolity,
  VETTING_INQUIRIES,
} from './polityEngine';
import type { AutonomousAgent, CampaignState, DoctrinalOfficeId } from './types';
import {
  applyCombatOutcome,
  applyGeopoliticalNewsEvents,
  createInitialCampaign,
  resolveNewsCounterAction,
} from './strategyEngine';
import { computeBrands, recordDeed } from './deedsEngine';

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

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['Mission 1 Vetting Trial promotes Civis Aspirans to Civis Atlantis and inscribes Culturae', () => {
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
}],
  ['Doctrinal Office BFT Vote promotes vetted citizen up the career ladder', () => {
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
}],
  ['Autonomous Polity ticks advance agent missions and log to Chronicle', () => {
  let state = createInitialCampaign(FEMALE_PROFILE);
  const initialTick = state.polityTick;
  for (let i = 0; i < 6; i++) {
    state = stepAutonomousPolity(state);
  }
  assert.equal(state.polityTick, initialTick + 6);
  assert.ok(state.stats.autonomousMissionsCompleted >= 1, 'At least one autonomous agent mission completes');
  assert.ok(state.polityChronicle.length > 2);
}],
  ['Imperial Bazaar supports Buy, Barter, and Steal with ethical & Culturae impact', () => {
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
}],
  ['Marriages, Lineage Heirs, Free-Will Mission Support/Refusal & Real-Life Family Arguments', () => {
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
}],
  ['Pets, Wild Beasts, Allied NPCs & Roman Gladiator Games deploy onto 6x5 combat grid', () => {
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
}],
  ['Live Geopolitical News events shift nation grip and resolve via countermeasure', () => {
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
}],
  ['Pure-evil sovereign (max Ethical Debt) can still ascend to Imperator under Voluntas Imperatoris', () => {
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
}],
  ['offices enforce their moral alignment requirement (MAC-04)', () => {
  const oath = 'I pledge my office to the Imperium under the Codex Morum.';

  // A merciful sovereign cannot take a wicked office.
  const merciful = applyForDoctrinalOffice(
    { ...makeEligibleImperator({ ethicalDebt: 8 }), ethicalScore: 60 },
    'executioner',
    oath
  );
  assert.equal(merciful.approved, false, 'a merciful sovereign is barred from a wicked office');
  assert.match(merciful.message, /wicked/i);

  // A cruel sovereign cannot take a benevolent office.
  const cruelState = { ...makeEligibleImperator({ ethicalDebt: 8 }), ethicalScore: -60 };
  const cruel = applyForDoctrinalOffice(cruelState, 'diplomat', oath);
  assert.equal(cruel.approved, false, 'a cruel sovereign is barred from a benevolent office');
  assert.match(cruel.message, /benevolent/i);

  // The eligibility gate surfaces the same alignment reason.
  const elig = checkOfficeEligibility({ ...makeEligibleImperator(), ethicalScore: 60 }, 'executioner');
  assert.equal(elig.eligible, false);
  assert.ok(elig.unmetReasons.some((r) => /wicked/i.test(r)));

  // A sufficiently cruel sovereign passes the wicked-office alignment gate.
  const cruelOk = applyForDoctrinalOffice(cruelState, 'executioner', oath);
  assert.equal(cruelOk.approved, true, 'a cruel sovereign may hold a wicked office');
}],
  ['resuming an already-unlocked office charges an administrative fee (MAC-09)', () => {
  const state = makeEligibleImperator();

  // Switching to an already-held office is no longer free.
  const res = applyForDoctrinalOffice(state, 'legifer', 'I resume the Legifer seat I already hold.');
  assert.equal(res.approved, true);
  assert.equal(res.state.currentOfficeId, 'legifer');
  assert.equal(res.state.dinarii, state.dinarii - OFFICE_SWITCH_FEE);

  // Insufficient funds block the switch.
  const poor = applyForDoctrinalOffice(
    { ...state, dinarii: OFFICE_SWITCH_FEE - 1 },
    'legifer',
    'I resume the Legifer seat I already hold.'
  );
  assert.equal(poor.approved, false);
  assert.match(poor.message, /administrative fee/i);

  // Re-applying for the currently held office is a no-op and costs nothing.
  const same = applyForDoctrinalOffice(state, 'civis', 'I remain in my current seat.');
  assert.equal(same.approved, true);
  assert.equal(same.state.dinarii, state.dinarii);
}],
  ['Ethics seat vetoes an unfit applicant so the application fails; a fit applicant still passes', () => {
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
}],
  ['Standing missions appear automatically without a requested audience', () => {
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
}],
  ['forged office ids cannot be invested or advertised as eligible', () => {
  const state = makeEligibleImperator();
  const forgedId = 'shadow_emperor' as DoctrinalOfficeId;

  assert.equal(isDoctrinalOfficeId('shadow_emperor'), false);
  assert.equal(isDoctrinalOfficeId('legifer'), true);

  const eligibility = checkOfficeEligibility(state, forgedId);
  assert.equal(eligibility.eligible, false);
  assert.ok(eligibility.unmetReasons.some((reason) => /unknown doctrinal office/i.test(reason)));

  const res = applyForDoctrinalOffice(
    state,
    forgedId,
    'I claim a seat that the Lex never created and no Council recognises.'
  );
  assert.equal(res.approved, false, 'an unknown office id is rejected');
  assert.equal(res.state.currentOfficeId, state.currentOfficeId, 'the active seat is unchanged');
  assert.ok(!res.state.unlockedOfficeIds.includes(forgedId), 'the forged seat is never unlocked');
  assert.equal(res.state.dinarii, state.dinarii, 'a rejected forged application costs nothing');
}],
  ['every seeded polity agent carries a Fortune stat', () => {
  const agents = createInitialAutonomousAgents();
  assert.equal(agents.length, 21, 'nine fixed Chancery officers plus twelve varied citizens');

  for (const agent of agents) {
    assert.ok(agent.stats, `${agent.name} is missing a stats block`);
    assert.ok(Number.isFinite(agent.stats.luck), `${agent.name} is missing a finite Luck stat`);
    assert.ok(
      agent.stats.luck! >= 3 && agent.stats.luck! <= 9,
      `${agent.name} Luck ${agent.stats.luck} is outside the documented 3-9 band`
    );
  }

  // The hand-authored officers use the neutral baseline; varied citizens keep
  // their deterministic 3-9 rolled Fortune.
  const fixedIds = [
    'agent_aurelia',
    'agent_justiciar',
    'agent_logician',
    'agent_vespera',
    'agent_examinator',
    'agent_kaelen',
    'agent_mercator',
    'agent_gladiator',
    'agent_manciparius',
  ];
  for (const id of fixedIds) {
    const agent = agents.find((a) => a.id === id);
    assert.ok(agent, `fixed agent ${id} is present`);
    assert.ok(agent!.stats, `fixed agent ${id} is missing a stats block`);
    assert.equal(agent!.stats.luck, 6, `${agent!.name} uses the neutral Fortune 6`);
  }
}],
  ['a corrupt autonomous agent cannot crash or poison the polity tick', () => {
  const base = makeEligibleImperator();
  const [first, second] = base.autonomousAgents;
  const corrupt: CampaignState = {
    ...base,
    autonomousAgents: [
      // Missing mission record and a role that has no civic pool.
      { ...first, role: 'forged_role' as unknown as AutonomousAgent['role'], activeMission: undefined as unknown as AutonomousAgent['activeMission'] },
      // Non-finite mission progress from a hand-edited save.
      { ...second, activeMission: { ...second.activeMission, progress: Number.NaN } },
    ],
  };

  let next: CampaignState = corrupt;
  for (let i = 0; i < 3; i += 1) {
    next = stepAutonomousPolity(next);
  }

  assert.equal(next.polityTick, corrupt.polityTick + 3, 'ticks still advance');
  assert.ok(Number.isFinite(next.dinarii), 'treasury stays finite');
  assert.ok(
    next.autonomousAgents.every((agent) => !agent.activeMission || Number.isFinite(agent.activeMission.progress)),
    'mission progress never becomes NaN or undefined-initialised'
  );
}],
  ['a malformed or empty collaboration payload is ignored instead of crashing', () => {
  const state = makeEligibleImperator();
  const payload = {
    sessionTitle: 'Test Session',
    clauseInvoked: '§4.4',
    dialogue: [{ agentId: 'agent_aurelia', agentName: 'Aurelia-VII', officeTitle: 'Legifer', line: 'Precedent stands.' }],
    jointMission: {
      title: 'Joint Test Directive',
      leadAgentId: 'agent_aurelia',
      partnerAgentId: 'agent_justiciar',
      targetNationId: 'europa',
      kind: 'destabilize' as const,
      summary: 'A synthetic joint operation.',
      rewardDinarii: 120,
    },
  };

  const emptyRoster: CampaignState = { ...state, autonomousAgents: [] };
  assert.equal(applyGeminiCollaboration(emptyRoster, payload), emptyRoster, 'empty roster is a no-op');

  const malformed = applyGeminiCollaboration(state, {
    ...payload,
    jointMission: undefined as unknown as typeof payload.jointMission,
  });
  assert.equal(malformed, state, 'a missing mission block is a no-op');

  const forgedDialogue = applyGeminiCollaboration(state, {
    ...payload,
    dialogue: undefined as unknown as typeof payload.dialogue,
  });
  assert.ok(forgedDialogue.polityChronicle.length > 0, 'a missing dialogue array still logs cleanly');
}],
  ['an emptied vetting docket cannot seal citizenship with a duel alone', () => {
  const base = createInitialCampaign(FEMALE_PROFILE);
  const forged: CampaignState = {
    ...base,
    vetting: {
      ...base.vetting,
      inquiries: [],
      passedInquiryIds: [],
      duelWon: false,
      completed: false,
    },
  };

  const afterDuel = completeVettingDuel(forged);
  assert.equal(afterDuel.vetting.completed, false, 'zero inquiries answered is not a Trial of Spirit');
  assert.equal(afterDuel.currentOfficeId, 'aspirans', 'the aspirant is not promoted by the duel alone');

  // The canonical four remain answerable, and answering them (with the duel won)
  // still seals citizenship.
  let state: CampaignState = afterDuel;
  for (const inq of VETTING_INQUIRIES) {
    const aligned = inq.options.findIndex((option) => option.isAligned);
    state = answerVettingInquiry(state, inq.id, aligned).state;
  }
  assert.equal(state.vetting.completed, true);
  assert.equal(state.currentOfficeId, 'civis');
}],
  ['a new identity clears every Executioner-branding deed kind', () => {
  const base = createInitialCampaign(FEMALE_PROFILE);
  let state = { ...base, dinarii: 1000 } as CampaignState;
  state = recordDeed(state, 'torture', 'A graded act.');
  state = recordDeed(state, 'execution', 'A public execution.');
  state = recordDeed(state, 'harsh_punishment', 'Punished beyond the sentence.');
  const deedIds = state.deeds!.map((d) => d.id);
  const res = requestNewIdentity(state);
  assert.equal(res.ok, true);
  const cleared = res.state.clearedDeedIds ?? [];
  for (const id of deedIds) assert.ok(cleared.includes(id), `deed ${id} cleared by the snapshot`);
  assert.ok(!computeBrands(res.state).includes('Torturer'), 'torture cleared');
  assert.ok(!computeBrands(res.state).includes('Executioner'), 'execution and harsh punishment cleared');
}],
  ['T9 census office gate: rank 4+ needs a class, rank 3 never, grandfather clause', () => {
  const base = makeEligibleImperator();
  const classOne = {
    ...base,
    census: {
      lastCensusCycle: 5,
      censusClass: 1,
      peakClass: 1,
      declaredWealth: 1778,
      assessedWealth: 2964,
      heat: 0,
    },
  };

  const blocked = checkOfficeEligibility(classOne, 'consiliarius_ethicorum');
  assert.equal(blocked.eligible, false);
  assert.ok(
    blocked.unmetReasons.some(
      (reason) => /The Chancery requires a fourth-class valuation/.test(reason) && /fifth class/.test(reason)
    ),
    'the rank-4 application names the class it needs and the last declaration'
  );

  const classTwo = {
    ...classOne,
    census: { ...classOne.census, censusClass: 2, peakClass: 2 },
  };
  assert.ok(
    !checkOfficeEligibility(classTwo, 'consiliarius_ethicorum').unmetReasons.some((reason) =>
      /The Chancery requires/.test(reason)
    ),
    'a fourth-class valuation clears the rank-4 gate'
  );

  const classZero = {
    ...classOne,
    census: { ...classOne.census, censusClass: 0, peakClass: 0 },
  };
  assert.ok(
    !checkOfficeEligibility(classZero, 'legifer').unmetReasons.some((reason) =>
      /The Chancery requires/.test(reason)
    ),
    'rank 3 is never gated'
  );

  const neverCensused = {
    ...classOne,
    census: { ...classOne.census, lastCensusCycle: 0, censusClass: 0 },
  };
  assert.ok(
    !checkOfficeEligibility(neverCensused, 'custos_umbrae').unmetReasons.some((reason) =>
      /The Chancery requires/.test(reason)
    ),
    'lastCensusCycle 0 grandfathers every old save and fixture'
  );
}],
  ['T9 a seat vacated by the audit cannot be re-assumed for the switching fee', () => {
  const base = makeEligibleImperator();
  const struck = {
    ...base,
    currentOfficeId: 'civis' as const,
    dinarii: 1000,
    census: {
      lastCensusCycle: 5,
      censusClass: 1,
      peakClass: 3,
      declaredWealth: 1778,
      assessedWealth: 2964,
      heat: 0,
    },
  };
  const refused = applyForDoctrinalOffice(
    struck,
    'custos_umbrae',
    'I resume the shadow seat by right of the archive.'
  );
  assert.equal(refused.approved, false);
  assert.match(refused.message, /The Chancery requires a third-class valuation/);
  assert.equal(refused.state.dinarii, 1000, 'the switching fee is never charged on a refused re-assumption');

  const restored = {
    ...struck,
    census: { ...struck.census, censusClass: 3 },
  };
  const resumed = applyForDoctrinalOffice(
    restored,
    'custos_umbrae',
    'I resume the shadow seat by right of the archive.'
  );
  assert.equal(resumed.approved, true);
  assert.equal(resumed.state.currentOfficeId, 'custos_umbrae');
  assert.equal(resumed.state.dinarii, 950, 'the ordinary switching fee still applies when the gate is met');
}],
];




















test('polityEngine.test.ts — 20 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'polityEngine.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
