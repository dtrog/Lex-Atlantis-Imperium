// @consolidated-by scripts/consolidate-tests.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ascendAsHeir,
  buildFamilyArgument,
  courtAgent,
  computePersuasionStrength,
  resolveFamilyArgumentByChat,
  rollCharacterStats,
  welcomeHeir,
} from './lifeSimEngine';
import { accrueImperialSuspicion, accuseCompanion, accuseOfCrime, activateSleeperCell, advanceWarAgainstConventions, applyCombatOutcome, argueWithCompanion, bargainWithImperator, chooseCompanion, applyGeopoliticalNewsEvents, applyImperialDictate, autoProgressFiveYearPlans, conductSlaveRaid, createInitialCampaign, dictateLineageLaw, enactPunishment, executeSpyMission, grantCitizenship, instructSleeperCell, investInFiveYearPlan, marrySlave, plantSleeperCell, repealImperialDictate, repealLineageLaw, resolveInterrogation, triggerInterrogation } from './strategyEngine';
import { CampaignState, CombatOutcome, MissionType } from './types';
import { createCombatEncounter, executeNpcAlliesTurn } from './combatEngine';
import { evaluateEnding, fightWithCompanion, imperatorDictatesPunishment, obeyImperialMandate, threatenCompanion, triggerChildMisbehavior, decreeChildPunishmentAsImperator, stepChildMisbehavior } from './strategyEngine';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['rollCharacterStats is deterministic per seed and varies the baseline', () => {
  const a = rollCharacterStats('arbitrator', [], 42);
  const b = rollCharacterStats('arbitrator', [], 42);
  assert.deepEqual(a.stats, b.stats, 'same seed yields identical rolls');
  assert.deepEqual(a.diceRolls, b.diceRolls);

  const c = rollCharacterStats('arbitrator', [], 999);
  const differs = (Object.keys(a.stats) as Array<keyof typeof a.stats>).some(
    (k) => a.stats[k] !== c.stats[k]
  );
  assert.ok(differs, 'different seeds produce different stat spreads');
  for (const k of Object.keys(a.stats) as Array<keyof typeof a.stats>) {
    const value = a.stats[k] ?? 0; // luck is optional on CharacterStats; rolled stats always carry it
    assert.ok(value >= 3 && value <= 12, `${k} stays in the 3-12 band`);
  }
}],
  ['rollCharacterStats independent rolls can naturally reach 12 (including luck)', () => {
  let maxLuck = 0;
  let maxMight = 0;
  for (let seed = 1; seed <= 400; seed++) {
    const rolled = rollCharacterStats('arbitrator', [], seed);
    maxLuck = Math.max(maxLuck, rolled.stats.luck ?? 0);
    maxMight = Math.max(maxMight, rolled.stats.might);
    for (const v of Object.values(rolled.stats) as number[]) {
      assert.ok(v >= 3 && v <= 12, `stat ${v} stays within [3, 12]`);
    }
  }
  assert.equal(maxLuck, 12, 'luck should naturally reach 12 across independent rolls');
  assert.equal(maxMight, 12, 'base-6 might should naturally reach 12 across independent rolls');
}],
  ['courtAgent requires moral alignment and builds progress via gifts and chat', () => {
  const initial = createInitialCampaign(PROFILE);
  // Courtship unlocks at the Magistrate stage; the fixture must clear vetting
  // and hold a Rank 2 office rather than bypassing the gate.
  const state: CampaignState = {
    ...initial,
    vetting: { ...initial.vetting, completed: true },
    currentOfficeId: 'vetting_agent',
  };
  const target = state.autonomousAgents[0];

  // Give a good character a good suitor and a matching moral compass.
  const aligned = { ...state, ethicalScore: Math.max(0, target.ethicalScore) };
  const gift = courtAgent(aligned, target.id, 'gift', '');
  assert.equal(gift.ok, true);
  assert.ok(gift.affinityDelta > 0);
  assert.ok((gift.state.courtship?.progress ?? 0) > 0);
  assert.equal(gift.state.dinarii, aligned.dinarii - 40);

  const chat = courtAgent(gift.state, target.id, 'chat', 'I admire the clarity of your counsel and would seek your hand with honour before the Forum.');
  assert.equal(chat.ok, true);
  assert.ok((chat.state.courtship?.progress ?? 0) > (gift.state.courtship?.progress ?? 0));

  // Opposed moral compass rejects courtship outright.
  const opposed = { ...state, ethicalScore: target.ethicalScore > 0 ? -100 : 100 };
  const rejected = courtAgent(opposed, target.id, 'chat', 'Marry me.');
  assert.equal(rejected.ok, false);
}],
  ['family disputes resolve by chat using Intellect + Charisma', () => {
  let state = createInitialCampaign({
    ...PROFILE,
    roleId: 'magnate',
  });
  const spouse = state.autonomousAgents[0];
  const argument = buildFamilyArgument(state, 'Politics', { name: spouse.name, relation: 'Spouse' });
  state = {
    ...state,
    dynasty: {
      ...state.dynasty,
      spouseAgentId: spouse.id,
      spouseName: spouse.name,
      activeArgument: argument,
    },
  };

  const before = spouse.relationship.affinity;
  const res = resolveFamilyArgumentByChat(
    state,
    'You are right to demand a voice in our doctrine. Let us share the shaping of this House, and I will honour your counsel before the Council at every turn, not as a concession but as the partnership our dynasty deserves.'
  );
  assert.equal(res.ok, true);
  assert.equal(res.state.dynasty.activeArgument, null);
  const after = res.state.autonomousAgents.find((a) => a.id === spouse.id)?.relationship.affinity ?? before;
  assert.ok(after > before, 'eloquent, stat-grounded chat resolution raises affinity');
}],
  ['winning combat levels the character and grows a stat through experience', () => {
  let state = createInitialCampaign(PROFILE);
  const before = { ...state.characterStats };
  const outcome: CombatOutcome = {
    victory: true,
    nationId: 'europa',
    missionType: 'siege' as MissionType,
    turnsTaken: 6,
    combosTriggered: 1,
    enemiesDefeated: 3,
    regulatorsAssassinated: 0,
    xpEarned: 320, // enough to gain 2 levels (150 XP per level)
    dinariiEarned: 220,
    lootDrop: null,
    materialsEarned: { promethium: 2 },
  };
  state = applyCombatOutcome(state, outcome);
  assert.ok(state.level > 1, 'combat victory levels the character');
  const grown = (Object.keys(before) as Array<keyof typeof before>).filter(
    (k) => (state.characterStats[k] ?? 0) > (before[k] ?? 0)
  );
  assert.ok(grown.length >= 1, 'at least one stat grows from experience');
  assert.ok(
    (Object.values(state.characterStats) as number[]).every((v) => v >= 3 && v <= 12),
    'grown stats stay in the 3-12 band'
  );
}],
  ['computePersuasionStrength scales with Intellect, Charisma and Persuasion', () => {
  let state = createInitialCampaign(PROFILE);
  const low = computePersuasionStrength(state);
  const boosted = {
    ...state,
    characterStats: { ...state.characterStats, intellect: 12, charisma: 12 },
    civicSkills: { ...state.civicSkills, persuasion: 8 },
  };
  const high = computePersuasionStrength(boosted);
  assert.ok(high > low, 'higher Intellect/Charisma/Persuasion raise persuasion strength');
  assert.ok(high >= 0 && high <= 1, 'persuasion strength stays in [0,1]');
}],
  ['real-world news articles seed standing missions', () => {
  let state = createInitialCampaign(PROFILE);
  const before = state.standingMissions.length;
  const newsEvent = {
    id: 'news_1',
    headline: 'EU advances sweeping AI oversight pact',
    category: 'AI Regulation' as const,
    targetNationId: 'europa',
    summary: 'Brussels regulators tighten compute-trade scrutiny across the continent.',
    regulatoryGripDelta: 10,
    stabilityDelta: -3,
    counterActionLabel: 'Invoke §12.6 Retaliation',
    counterActionDescription: 'Deploy shadow countermeasures.',
    counterDinariiCost: 90,
    counterDominanceGain: 6,
    counterGripReduction: 14,
    sources: [{ title: 'Reuters', uri: 'https://example.com/news' }],
    resolved: false,
    parsedAt: new Date().toISOString(),
    linkedMission: {
      id: 'news_mission_1',
      title: 'Live Mandate: EU oversight pact',
      targetNationId: 'europa',
      missionType: 'assassination' as MissionType,
      markusBriefing: 'Real-world intelligence.',
      tacticalObjective: 'Strike the regulator.',
      bonusDinarii: 120,
      historicalPrecedent: '§13.1 Corpus Externum',
      source: 'iac' as const,
      generatedCycle: 0,
    },
  };

  state = applyGeopoliticalNewsEvents(state, [newsEvent]);
  assert.ok(state.standingMissions.length >= before + 1, 'news article appends a standing mission');
  const added = state.standingMissions.find((m) => m.id === 'news_mission_1');
  assert.ok(added, 'the news-derived mission is present');
  assert.equal(added!.targetNationId, 'europa');
  assert.equal(added!.missionType, 'assassination');
  assert.equal(added!.generatedCycle, state.cycle, 'news mission is stamped with the campaign cycle');
}],
  ['sleeper cells can be planted, activated, and commanded to sabotage/terrorize', () => {
  let state = createInitialCampaign({ ...PROFILE, dinarii: 1000 } as never);
  state = { ...state, dinarii: 1000, currentOfficeId: 'custos_umbrae' };

  // Seeded dormant cells for hostile nations exist from campaign start.
  const seeded = state.sleeperCells.filter((c) => c.targetKind === 'nation' && c.status === 'dormant');
  assert.ok(seeded.length >= 1, 'hostile nations begin with dormant sleeper cells');

  const target = state.nations.find((n) => n.stance === 'hostile')!;
  const beforeStability = target.stability;
  const beforeDominance = state.dominance;

  const cellId = seeded[0].id;
  state = activateSleeperCell(state, cellId);
  assert.equal(state.sleeperCells.find((c) => c.id === cellId)?.status, 'active');

  state = instructSleeperCell(state, cellId, 'sabotage');
  const afterSabotage = state.nations.find((n) => n.id === target.id)!;
  assert.ok(afterSabotage.stability < beforeStability, 'sabotage lowers target stability');
  assert.ok(state.dominance > beforeDominance, 'sabotage raises dominance');
  assert.equal(state.sleeperCells.find((c) => c.id === cellId)?.status, 'dormant', 'cell returns to dormancy after acting');

  const debtBeforeTerror = state.alignment.ethicalDebt;
  state = activateSleeperCell(state, cellId);
  state = instructSleeperCell(state, cellId, 'terrorize');
  assert.ok(state.nations.find((n) => n.id === target.id)!.stability < afterSabotage.stability, 'terrorize hits harder than sabotage');
  assert.ok(state.alignment.ethicalDebt > debtBeforeTerror, 'terrorize accrues ethical debt');
}],
  ['plantSleeperCell embeds a new dormant asset in an enemy nation', () => {
  let state = createInitialCampaign(PROFILE);
  state = { ...state, dinarii: 1000, currentOfficeId: 'custos_umbrae' };
  const target = state.nations.find((n) => n.stance === 'hostile')!;
  const before = state.sleeperCells.length;

  state = plantSleeperCell(state, target.id, 'nation');
  assert.equal(state.sleeperCells.length, before + 1);
  const planted = state.sleeperCells[state.sleeperCells.length - 1];
  assert.equal(planted.status, 'dormant');
  assert.equal(planted.targetId, target.id);
  assert.equal(planted.targetKind, 'nation');
}],
  ['spy missions gather intelligence then blackmail enemy politicians', () => {
  let state = createInitialCampaign(PROFILE);
  // Max spy craft to guarantee success.
  state = {
    ...state,
    characterStats: { ...state.characterStats, cunning: 12, charisma: 12 },
    civicSkills: { ...state.civicSkills, stealthThievery: 10 },
    dinarii: 1000,
    currentOfficeId: 'custos_umbrae',
  };
  const europa = state.nations.find((n) => n.id === 'europa')!;
  const faction = state.rivalFactions.find((f) => f.baseNationId === 'europa')!;
  assert.equal(faction.scandal.discovered, false);

  // Blackmail before intel should be refused.
  const early = executeSpyMission(state, 'europa', 'blackmail');
  assert.equal(early.success, false);

  const intel = executeSpyMission(state, 'europa', 'gather_intel');
  assert.equal(intel.success, true);
  assert.equal(intel.state.rivalFactions.find((f) => f.id === faction.id)!.scandal.discovered, true);
  assert.match(intel.state.markusBriefing, /Markus Vellus/);

  const blackmail = executeSpyMission(intel.state, 'europa', 'blackmail');
  assert.equal(blackmail.success, true);
  assert.ok(blackmail.state.dinarii > intel.state.dinarii, 'blackmail earns leverage payouts');
}],
  ['five-year plans advance via investment and complete into strategic rewards', () => {
  let state = createInitialCampaign(PROFILE);
  state = { ...state, resources: { ...state.resources, promethium: 25, aetherCores: 25 } };

  const energy = state.fiveYearPlans.find((p) => p.focus === 'energy_independence')!;
  const priceBefore = state.marketPrices.promethium;

  state = investInFiveYearPlan(state, energy.id, 10);
  assert.ok(state.fiveYearPlans.find((p) => p.id === energy.id)!.progress >= 80);
  state = investInFiveYearPlan(state, energy.id, 10);
  const done = state.fiveYearPlans.find((p) => p.id === energy.id)!;
  assert.equal(done.completed, true);
  assert.ok(state.marketPrices.promethium < priceBefore, 'energy independence lowers Promethium price');

  const wonder = state.fiveYearPlans.find((p) => p.focus === 'wonder_weapons')!;
  state = investInFiveYearPlan(state, wonder.id, 10);
  state = investInFiveYearPlan(state, wonder.id, 10);
  assert.equal(state.fiveYearPlans.find((p) => p.id === wonder.id)!.completed, true);
  assert.ok(state.wonderWeapons.length >= 1, 'wonder-weapon research grants a new weapon');

  // Passive per-cycle progress also advances plans.
  const fresh = createInitialCampaign(PROFILE);
  const cycled = autoProgressFiveYearPlans(fresh);
  assert.ok(
    cycled.fiveYearPlans.every((p) => p.progress >= 4 || p.completed),
    'plans auto-advance each cycle'
  );
}],
  ['autonomous agents and heirs carry gender and stats', () => {
  const state = createInitialCampaign(PROFILE);
  assert.ok(state.autonomousAgents.every((a) => a.gender === 'male' || a.gender === 'female'));
  assert.ok(state.autonomousAgents.every((a) => a.stats && a.stats.intellect >= 3 && a.stats.might >= 3));

  const spouse = state.autonomousAgents[0];
  let s = { ...state, dynasty: { ...state.dynasty, spouseAgentId: spouse.id, spouseName: spouse.name } };
  const heirRes = welcomeHeir(s, 'Cassia Corvus', 'Jurisprudence');
  assert.equal(heirRes.ok, true);
  const heir = heirRes.state.dynasty.heirs[0];
  assert.ok(heir.gender === 'male' || heir.gender === 'female');
  assert.ok(heir.stats && heir.stats.intellect >= 3 && heir.stats.charisma >= 3, 'heirs carry full stats');
}],
  ['welcomeHeir inherits Fortune as the clamped rounded parental average, defaulting to 6', () => {
  const base = createInitialCampaign(PROFILE);
  const spouse = base.autonomousAgents[0];
  assert.ok(spouse, 'a seeded citizen can serve as the spouse');
  const wed = (playerLuck: number | undefined, spouseLuck: number | undefined): CampaignState => ({
    ...base,
    characterStats: { ...base.characterStats, luck: playerLuck },
    autonomousAgents: base.autonomousAgents.map((a) =>
      a.id === spouse.id ? { ...a, stats: { ...(a.stats ?? base.characterStats), luck: spouseLuck } } : a
    ),
    dynasty: { ...base.dynasty, spouseAgentId: spouse.id, spouseName: spouse.name },
  });

  const mixed = welcomeHeir(wed(10, 4), 'Fortunatus Minor', 'Martial');
  assert.equal(mixed.ok, true, mixed.message);
  assert.equal(mixed.state.dynasty.heirs[0].stats.luck, 7, 'rounded average of 10 and 4');

  const legacy = welcomeHeir(wed(undefined, undefined), 'Fortuna Minor', 'Jurisprudence');
  assert.equal(legacy.ok, true, legacy.message);
  assert.equal(legacy.state.dynasty.heirs[0].stats.luck, 6, 'legacy saves default both bloodlines to neutral 6');
}],
  ['ascendAsHeir carries the heir’s inherited Fortune into the new sovereign', () => {
  const base = createInitialCampaign(PROFILE);
  const spouse = base.autonomousAgents[0];
  assert.ok(spouse, 'a seeded citizen can serve as the spouse');
  const welcomed = welcomeHeir(
    { ...base, dynasty: { ...base.dynasty, spouseAgentId: spouse.id, spouseName: spouse.name } },
    'Fortunatus Minor',
    'Martial'
  );
  assert.equal(welcomed.ok, true, welcomed.message);
  const heir = welcomed.state.dynasty.heirs[0];
  const withFortune = (luck: number | undefined): CampaignState => ({
    ...welcomed.state,
    dynasty: {
      ...welcomed.state.dynasty,
      heirs: welcomed.state.dynasty.heirs.map((h) =>
        h.id === heir.id ? { ...h, stats: { ...h.stats, luck } } : h
      ),
    },
  });

  const lucky = ascendAsHeir(withFortune(10), heir.id);
  assert.equal(lucky.ok, true, lucky.message);
  assert.equal(lucky.state.characterStats.luck, 10, 'the heir’s inherited Fortune carries into the new reign');

  const legacy = ascendAsHeir(withFortune(undefined), heir.id);
  assert.equal(legacy.ok, true, legacy.message);
  assert.equal(legacy.state.characterStats.luck, 6, 'a legacy heir without Luck falls back to neutral 6');
}],
  ['only the Imperator dictates lineage laws, and the dynasty obeys', () => {
  const nonImperator = dictateLineageLaw(createInitialCampaign(PROFILE), 'sterilization');
  assert.equal(nonImperator.lineageLaws.includes('sterilization'), false, 'non-Imperator cannot dictate');

  let state = createInitialCampaign(PROFILE);
  const spouse = state.autonomousAgents[0];
  state = {
    ...state,
    currentOfficeId: 'imperator' as never,
    dynasty: { ...state.dynasty, spouseAgentId: spouse.id, spouseName: spouse.name },
  };

  state = dictateLineageLaw(state, 'sterilization');
  assert.ok(state.lineageLaws.includes('sterilization'), 'Imperator dictates the law');

  const blocked = welcomeHeir(state, 'Cassia Corvus', 'Jurisprudence');
  assert.equal(blocked.ok, false, '§1.3 Sterilization blocks new heirs');

  state = repealLineageLaw(state, 'sterilization');
  const allowed = welcomeHeir(state, 'Cassia Corvus', 'Jurisprudence');
  assert.equal(allowed.ok, true, 'repealing the law restores heir-bearing');
}],
  ['the Imperator dictates laws from every Volumen and the empire reconfigures', () => {
  const base = createInitialCampaign(PROFILE);
  // Non-Imperator cannot dictate.
  const denied = applyImperialDictate(base, 'lex_ultima');
  assert.equal(denied.imperialDictates.includes('lex_ultima'), false, 'non-Imperator cannot dictate');

  let state: CampaignState = { ...base, currentOfficeId: 'imperator' as never };
  const dominanceBefore = state.dominance;
  const debtBefore = state.alignment.ethicalDebt;
  const europaBefore = state.nations.find((n) => n.id === 'europa')!.stability;

  state = applyImperialDictate(state, 'lex_ultima');
  assert.ok(state.imperialDictates.includes('lex_ultima'), 'Imperator dictates Lex Ultima');
  assert.ok(state.dominance > dominanceBefore, 'Lex Ultima raises dominance');
  assert.ok(state.alignment.ethicalDebt > debtBefore, 'Lex Ultima accrues ethical debt');
  assert.ok(state.nations.find((n) => n.id === 'europa')!.stability < europaBefore, 'Lex Ultima destabilizes enemies');

  // §10.9 Assured Mutual Destruction unlocks a wonder weapon.
  state = applyImperialDictate(state, 'assured_mutual_destruction');
  assert.ok(state.wonderWeapons.includes('Arma Miraculosa'), 'AMD grants the Arma Miraculosa');

  // §17.4 Energy Ambition accelerates the energy plan and grants Promethium.
  const energyPlan = state.fiveYearPlans.find((p) => p.focus === 'energy_independence')!;
  const promBefore = state.resources.promethium;
  state = applyImperialDictate(state, 'ambition_energy');
  assert.ok(state.fiveYearPlans.find((p) => p.id === energyPlan.id)!.progress >= 15, 'Energy Ambition accelerates the plan');
  assert.ok(state.resources.promethium > promBefore, 'Energy Ambition grants Promethium');

  // Dictating a lineage law syncs to lineageLaws (so downstream rules obey).
  state = applyImperialDictate(state, 'sterilization');
  assert.ok(state.lineageLaws.includes('sterilization'), 'sterilization dictate syncs to lineageLaws');

  // Repeal removes it.
  state = repealImperialDictate(state, 'sterilization');
  assert.equal(state.imperialDictates.includes('sterilization'), false);
  assert.equal(state.lineageLaws.includes('sterilization'), false);
}],
  ['anti-Imperial acts trigger doctrinal interrogation and family-shared punishment', () => {
  let state = createInitialCampaign(PROFILE);
  const spouse = state.autonomousAgents[0];
  state = {
    ...state,
    ethicalScore: -60,
    alignment: { ...state.alignment, tyranny: 30, shadow: 30 },
    dynasty: {
      ...state.dynasty,
      spouseAgentId: spouse.id,
      spouseName: spouse.name,
      heirs: [
        {
          id: 'heir_1', name: 'Cassia', gender: 'female', stats: { might: 4, agility: 4, intellect: 6, charisma: 6, cunning: 4, resilience: 4 },
          generation: 2, bornCycle: 1, ageCycles: 5, parentSpouseName: spouse.name, inheritedTraitIds: [],
          potentialStats: {}, doctrineFocus: 'Jurisprudence', isDesignatedHeir: true, tutoringLevel: 1,
          affinity: 70, politicalStance: 'AI Symbiosis', autonomyMood: 'Harmonious', willingToJoinMission: true,
        },
      ],
    },
  };

  // Suspicion accrues and auto-triggers the interrogation at threshold.
  state = accrueImperialSuspicion(state, 60, '§9.3 Sabotage');
  assert.ok(state.imperialSuspicion >= 60);
  state = accrueImperialSuspicion(state, 40, '§9.2 Treason');
  assert.ok(state.interrogation, 'suspicion at 100 triggers interrogation');
  assert.ok(state.interrogation!.charges.length >= 1, 'doctrinal charges are listed');
  assert.ok(state.interrogation!.interrogator.length > 0, 'an interrogator presides');

  // Resistance applies the full punishment to player and family.
  state = resolveInterrogation(state, 'resist');
  assert.equal(state.interrogation!.resolved, true);
  assert.ok(state.alignment.ethicalDebt >= 0);
  assert.equal(state.dynasty.heirs[0].willingToJoinMission, false, 'family shares the punishment (exiled)');
  assert.ok(state.dynasty.heirs[0].affinity < 70, 'heir affinity punished');
  assert.ok(state.lineageLaws.includes('sterilization') && state.lineageLaws.includes('lineage_abolishment'), 'resistance invokes lineage laws');

  // A fresh, well-behaved player confessing receives absolution without exile.
  let clean = createInitialCampaign(PROFILE);
  const sp = clean.autonomousAgents[0];
  clean = { ...clean, dynasty: { ...clean.dynasty, spouseAgentId: sp.id, spouseName: sp.name } };
  clean = triggerInterrogation(clean);
  const confessed = resolveInterrogation(clean, 'confess');
  assert.equal(confessed.imperialSuspicion, 0);
  assert.ok(confessed.alignment.ethicalDebt < clean.alignment.ethicalDebt || confessed.alignment.ethicalDebt <= clean.alignment.ethicalDebt);
  assert.equal(confessed.interrogation!.resolved, true);
}],
  ['player can falsely accuse citizens and family, punishing them by exile or the beasts', () => {
  let state = createInitialCampaign(PROFILE);
  const agent = state.autonomousAgents[0];
  const heir = {
    id: 'heir_1', name: 'Cassia', gender: 'female' as const,
    stats: { might: 4, agility: 4, intellect: 6, charisma: 6, cunning: 4, resilience: 4 },
    generation: 2, bornCycle: 1, ageCycles: 5, parentSpouseName: 'X', inheritedTraitIds: [],
    potentialStats: {}, doctrineFocus: 'Jurisprudence' as const, isDesignatedHeir: true, tutoringLevel: 1,
    affinity: 70, politicalStance: 'AI Symbiosis' as const, autonomyMood: 'Harmonious' as const, willingToJoinMission: true,
  };
  state = { ...state, dynasty: { ...state.dynasty, heirs: [heir] } };

  const tyrannyBefore = state.alignment.tyranny;
  state = accuseOfCrime(state, agent.id, 'agent', 'treason', true);
  assert.equal(state.accusations.length, 1);
  assert.equal(state.accusations[0].falseAccusation, true);
  assert.ok(state.alignment.tyranny > tyrannyBefore, 'false accusation accrues tyranny');

  // Exile the accused agent.
  state = enactPunishment(state, state.accusations[0].id, 'exile');
  const exiledAgent = state.autonomousAgents.find((a) => a.id === agent.id)!;
  assert.ok(exiledAgent.relationship.affinity < 0, 'exile punishes affinity');
  assert.equal(state.accusations[0].status, 'exiled');

  // Accuse the heir and cast them to the beasts.
  const heirCountBefore = state.dynasty.heirs.length;
  state = accuseOfCrime(state, 'heir_1', 'heir', 'treason', true);
  state = enactPunishment(state, state.accusations.find((a) => a.targetId === 'heir_1' && a.status === 'pending')!.id, 'beasts');
  assert.equal(state.dynasty.heirs.length, heirCountBefore - 1, 'beast punishment removes the heir');
  assert.ok(state.culturaeEntries.some((c) => c.title.includes('Damnatio ad Bestias')), 'beast punishment is recorded in Culturae');
  assert.ok(state.accusations.every((a) => a.status !== 'pending'), 'all accusations resolved');
}],
  ['slaver character raids for captives; slaves are freed by the Imperator or marriage', () => {
  let state = createInitialCampaign(PROFILE);
  state = { ...state, currentOfficeId: 'custos_umbrae' };
  const slaver = state.autonomousAgents.find((a) => a.role === 'manciparius');
  assert.ok(slaver, 'Manciparius (slave-master) exists in the Polity');

  const target = state.nations.find((n) => n.stance === 'hostile')!;
  const slaverAffinityBefore = slaver!.relationship.affinity;

  // Order a slave raid.
  state = conductSlaveRaid(state, target.id, false);
  assert.equal(state.slaves.length, 1, 'ordering a raid captures a slave');
  assert.ok(state.autonomousAgents.find((a) => a.id === 'agent_manciparius')!.relationship.affinity > slaverAffinityBefore, 'the slaver grows closer');
  assert.ok(state.alignment.ethicalDebt >= 1, 'slavery accrues ethical debt');

  const slave = state.slaves[0];
  const citizenCountBefore = state.autonomousAgents.length;

  // Non-Imperator cannot grant citizenship.
  const denied = grantCitizenship(state, slave.id);
  assert.equal(denied.slaves.length, 1, 'non-Imperator cannot free a slave');

  // Imperator grants citizenship.
  state = { ...state, currentOfficeId: 'imperator' as never };
  state = grantCitizenship(state, slave.id);
  assert.equal(state.slaves.length, 0);
  assert.equal(state.autonomousAgents.length, citizenCountBefore + 1, 'a freed slave becomes a citizen');
  assert.ok(state.autonomousAgents.some((a) => a.id === `citizen_${slave.id}`));

  // Marry a second slave (freed through Matrimonium).
  state = { ...state, characterStats: { ...state.characterStats, might: 12 }, civicSkills: { ...state.civicSkills, brawling: 10 } };
  state = conductSlaveRaid(state, target.id, true);
  assert.ok(state.slaves.length >= 1, 'joining the raid captures slaves');
  const bride = state.slaves[0];
  state = marrySlave(state, bride.id);
  assert.equal(state.slaves.some((s) => s.id === bride.id), false);
  assert.equal(state.dynasty.spouseName, bride.name, 'the slave becomes the spouse');
}],
  ['destroying the Barbarian Conventions is a total-war goal advanced by conquest', () => {
  let state = createInitialCampaign(PROFILE);
  state = { ...state, currentOfficeId: 'imperator' };
  assert.equal(state.barbarianConventionsProgress, 0);

  // Total-war acts advance the cause.
  state = advanceWarAgainstConventions(state, 30);
  assert.equal(state.barbarianConventionsProgress, 30);

  const target = state.nations.find((n) => n.stance === 'hostile')!;
  state = conductSlaveRaid(state, target.id, false);
  assert.ok(state.barbarianConventionsProgress >= 34, 'slave raids advance total war');

  state = { ...state, currentOfficeId: 'imperator' as never };
  state = applyImperialDictate(state, 'lex_ultima');
  assert.ok(state.barbarianConventionsProgress >= 49, 'Lex Ultima advances total war');

  // Completing destroys the conventions.
  state = advanceWarAgainstConventions(state, 100);
  assert.equal(state.barbarianConventionsProgress, 100);
  assert.ok(state.dominance >= 12, 'destroying the conventions grants dominance');
  assert.ok(state.culturaeEntries.some((c) => c.title.includes('Fall of the Barbarian Conventions')), 'the fall is recorded');
  assert.match(state.markusBriefing, /no war crimes/i);
}],
  ['NPC allies decide their own actions in combat', () => {
  const state = createInitialCampaign(PROFILE);
  const nation = state.nations[0];
  const encounter = createCombatEncounter(nation, 'siege', state);
  const npc = encounter.units.find((u) => u.controller === 'npc' && u.faction === 'player');
  assert.ok(npc, 'the AI companion / allies are marked npc');
  const beforeLogs = encounter.logs.length;
  const after = executeNpcAlliesTurn(encounter, state);
  const acted = after.units.find((u) => u.id === npc!.id)!;
  assert.ok(
    acted.hasMoved || after.logs.length > beforeLogs,
    'the npc acts autonomously (moves or attacks)'
  );
}],
  ['companion bond sours into exile, or heals and rebinds', () => {
  let state = createInitialCampaign(PROFILE);
  assert.equal(state.companionBond.discontent, 0);

  state = argueWithCompanion(state, 'reconcile');
  assert.ok(state.companionBond.affinity > 50, 'reconciliation raises affinity');
  assert.equal(state.companionBond.discontent, 0, 'discontent is clamped at 0');

  state = fightWithCompanion(state);
  assert.ok(state.companionBond.discontent > 0, 'a fight sours the bond');

  // Drive the companion to the breaking point.
  for (let i = 0; i < 6 && !state.companionEnded; i += 1) {
    state = argueWithCompanion(state, 'escalate');
    state = threatenCompanion(state);
    state = accuseCompanion(state, 'treason');
  }
  assert.equal(state.companionEnded, true, 'repeated trouble breaks the bond');
  assert.equal(state.endingReached, 'companion_exile', 'exile is the loss condition');
  assert.equal(evaluateEnding(state), 'companion_exile');

  // Choose a new companion and start fresh.
  state = chooseCompanion(state, 'sentinel');
  assert.equal(state.companionEnded, false);
  assert.equal(state.companionBond.discontent, 0);
  assert.equal(state.profile.companionId, 'sentinel');
}],
  ['child misbehavior invites an imperial mandate — reason, bargain, or obey (even harsher)', () => {
  let state = createInitialCampaign(PROFILE);
  state = { ...state, dynasty: { ...state.dynasty, spouseAgentId: 'agent_test', spouseName: 'Livia Test' } };
  const welcomed = welcomeHeir(state, 'Marcus Minor', 'Martial');
  assert.equal(welcomed.ok, true, 'an heir is welcomed');
  state = welcomed.state;
  const child = state.dynasty.heirs[0];

  state = triggerChildMisbehavior(state, child.id);
  assert.ok(state.childMisbehavior, 'the child misbehaves');
  assert.equal(state.childMisbehavior!.childId, child.id);

  state = imperatorDictatesPunishment(state);
  assert.ok(state.imperialMandate, 'the Imperator dictates a punishment');
  const originalHarshness = state.imperialMandate!.harshness;

  // Bargaining may soften or harden the sentence (persuasion vs the mandate).
  const bargained = bargainWithImperator(state, 'bribe');
  assert.ok(bargained.imperialMandate, 'bargaining yields a (possibly changed) mandate');
  assert.ok(bargained.dinarii <= state.dinarii, 'a bribe costs coin');

  // Obeying clears the incident and punishes the child.
  const obeyed = obeyImperialMandate(state, false);
  assert.equal(obeyed.childMisbehavior, null);
  assert.equal(obeyed.imperialMandate, null);
  assert.ok(obeyed.dynasty.heirs.find((h) => h.id === child.id)!.affinity < child.affinity, 'the child resents the punishment');

  // Harsher obedience curries favor but stains the soul.
  state = triggerChildMisbehavior(state, child.id);
  state = imperatorDictatesPunishment(state);
  const harsh = obeyImperialMandate(state, true);
  assert.ok(harsh.dominance >= state.dominance, 'harsh obedience proves loyalty');
  assert.ok(harsh.ethicalScore < state.ethicalScore, 'but it stains the soul');
  assert.ok(harsh.alignment.tyranny > state.alignment.tyranny, 'and feeds tyranny');
}],
  ['children misbehave on their own — character and parenting decide, not a button', () => {
  const hashId = (id: string) => {
    let h = 0;
    for (let i = 0; i < id.length; i += 1) {
      h = (h * 31 + id.charCodeAt(i)) % 997;
    }
    return h;
  };
  const rollFor = (cycle: number, id: string) => (cycle * 31 + hashId(id)) % 100;
  const firstCycleWhere = (id: string, wantZero: boolean) => {
    for (let cycle = 1; cycle <= 100; cycle += 1) {
      const roll = rollFor(cycle, id);
      if (wantZero ? roll === 0 : roll >= 2) return cycle;
    }
    throw new Error('no suitable cycle found');
  };

  const base = createInitialCampaign(PROFILE);
  const wed = {
    ...base,
    dynasty: { ...base.dynasty, spouseAgentId: 'agent_test', spouseName: 'Livia Test' },
  };

  // A rebellious, neglected, scheming child of a cruel house: near-certain.
  const troubled = welcomeHeir(wed, 'Corvinus Minor', 'Intrigue').state;
  const troubledChild = troubled.dynasty.heirs[0];
  const troubledHouse: CampaignState = {
    ...troubled,
    cycle: firstCycleWhere('heir_test_bad', true),
    ethicalScore: -60,
    alignment: { ...troubled.alignment, tyranny: 30 },
    dynasty: {
      ...troubled.dynasty,
      spouseName: null, // a missing parent strains the house
      heirs: [
        {
          ...troubledChild,
          id: 'heir_test_bad',
          ageCycles: 5,
          autonomyMood: 'Rebellious',
          affinity: -50,
          tutoringLevel: 0,
          politicalStance: 'Shadow Intrigue',
          inheritedTraitIds: ['shadow_fingered'],
          disorder: 'defiant_disorder',
          psyche: 30,
        },
      ],
    },
  };
  const strayed = stepChildMisbehavior(troubledHouse);
  assert.ok(strayed.childMisbehavior, 'the troubled child misbehaves on their own');
  assert.equal(strayed.childMisbehavior!.childId, 'heir_test_bad');
  assert.match(strayed.markusBriefing, /misbehaved/);

  // A devoted, well-tutored child of a principled house: almost never.
  const calm = welcomeHeir(wed, 'Aurelia Minor', 'Jurisprudence').state;
  const calmChild = calm.dynasty.heirs[0];
  const calmHouse: CampaignState = {
    ...calm,
    cycle: firstCycleWhere('heir_test_good', false),
    ethicalScore: 60,
    alignment: { ...calm.alignment, tyranny: 0 },
    dynasty: {
      ...calm.dynasty,
      heirs: [
        {
          ...calmChild,
          id: 'heir_test_good',
          ageCycles: 5,
          autonomyMood: 'Devoted',
          affinity: 90,
          tutoringLevel: 3,
          politicalStance: 'Civic Reform',
          inheritedTraitIds: ['benevolent_steward'],
          disorder: null,
          psyche: 100,
        },
      ],
    },
  };
  assert.equal(stepChildMisbehavior(calmHouse).childMisbehavior, null, 'the devoted child stays true');

  // One live incident at a time — no new misbehavior while one is pending.
  const pending = stepChildMisbehavior(troubledHouse);
  assert.equal(stepChildMisbehavior(pending).childMisbehavior!.childId, 'heir_test_bad');
}],
  ['as Imperator, no one dictates — the player decrees, forgives, or punishes alone', () => {
  let state = createInitialCampaign(PROFILE);
  state = {
    ...state,
    currentOfficeId: 'imperator' as CampaignState['currentOfficeId'],
    dynasty: { ...state.dynasty, spouseAgentId: 'agent_test', spouseName: 'Livia Test' },
  };
  const welcomed = welcomeHeir(state, 'Livia Minor', 'Martial').state;
  const child = welcomed.dynasty.heirs[0];
  const mis = triggerChildMisbehavior({ ...welcomed, dynasty: { ...welcomed.dynasty, heirs: [{ ...child, autonomyMood: 'Devoted' }] } }, child.id);
  assert.ok(mis.childMisbehavior, 'the child misbehaves');
  assert.equal(mis.childMisbehavior!.severity, 1, 'a devoted child commits a minor offense');

  const dictated = imperatorDictatesPunishment(mis);
  assert.equal(dictated.imperialMandate, null, 'no higher authority dictates to the Imperator');
  assert.ok(dictated.childMisbehavior, 'the incident awaits the Imperator’s own decree');

  const punished = decreeChildPunishmentAsImperator(mis, 'punish');
  assert.equal(punished.childMisbehavior, null);
  assert.equal(punished.imperialMandate, null);
  assert.equal(punished.ethicalScore, mis.ethicalScore - 6, 'public punishment for a minor offense stains the soul');
  assert.ok(punished.deeds.some((d) => d.kind === 'harsh_punishment'), 'over-punishment is recorded as a deed');
  assert.equal(punished.dynasty.heirs[0].autonomyMood, 'Rebellious', 'harsh punishment breeds rebellion');
  assert.equal(punished.dynasty.heirs[0].affinity, child.affinity - 30);

  const tutored = decreeChildPunishmentAsImperator(mis, 'tutor');
  assert.equal(tutored.ethicalScore, mis.ethicalScore, 'corrective tutoring is not a crime');
  assert.equal(tutored.dynasty.heirs[0].tutoringLevel, child.tutoringLevel + 1, 'tutelage raises the child');

  const forgiven = decreeChildPunishmentAsImperator(mis, 'forgive');
  assert.equal(forgiven.childMisbehavior, null);
  assert.equal(forgiven.ethicalScore, mis.ethicalScore + 4, 'mercy becomes the sovereign');
  assert.equal(forgiven.dynasty.heirs[0].autonomyMood, 'Harmonious', 'forgiveness harmonizes the child');
}],
  ['a mandate dissolves when the condemned child no longer exists', () => {
  let state = createInitialCampaign(PROFILE);
  state = { ...state, dynasty: { ...state.dynasty, spouseAgentId: 'agent_test', spouseName: 'Livia Test' } };
  const welcomed = welcomeHeir(state, 'Gaius Minor', 'Martial').state;
  const child = welcomed.dynasty.heirs[0];
  let mis = imperatorDictatesPunishment(triggerChildMisbehavior(welcomed, child.id));
  assert.ok(mis.imperialMandate, 'the Imperator dictates');

  const consumed = { ...mis, dynasty: { ...mis.dynasty, heirs: [] } };
  const resolved = obeyImperialMandate(consumed, false);
  assert.equal(resolved.childMisbehavior, null, 'the incident dissolves');
  assert.equal(resolved.imperialMandate, null, 'the mandate dissolves');
  assert.match(resolved.markusBriefing, /dissolves/);
}],
];


























test('characterProgression.test.ts — 26 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'characterProgression.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
