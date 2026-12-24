// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import {
  canLaunchCombatMission,
  canPerformStageGatedAction,
} from './actionGating';
import {
  COURTSHIP_MIN_CHARISMA,
  COURTSHIP_MIN_INTELLECT,
  PLAYABLE_CHARISMA_FLOOR,
  PLAYABLE_INTELLECT_FLOOR,
  courtshipGate,
  officeAttributeShortfalls,
} from './attributes';
import {
  AUDIENCE_AUTHORITIES,
  applyAudienceOutcome,
  buildFallbackAudienceOutcome,
} from './audienceEngine';
import {
  createCombatEncounter,
  executeAbility,
  executeEnemyTurn,
  executeMove,
  getReachableTiles,
} from './combatEngine';
import {
  getCharacterPortrait,
  type CharacterPortraitKind,
} from './characterPortraits';
import {
  ASSET_PATHS,
  CITIZEN_ROLES,
  ENDINGS,
  NARRATIVE_CHAPTERS,
} from './data';
import {
  CHARACTER_TRAITS,
  courtAgent,
  proposeMarriage,
  rollCharacterStats,
  welcomeHeir,
} from './lifeSimEngine';
import {
  AMS_CANONICAL_ALLOCATION,
  AMS_REVISED_ALLOCATION,
  OPTIMIZED_CODEX_VOLUMES,
} from './optimizedCodex';
import {
  VETTING_INQUIRIES,
  answerVettingInquiry,
  applyForDoctrinalOffice,
  completeVettingDuel,
} from './polityEngine';
import {
  canAccessStageFeature,
  canAccessStageTheater,
  deriveProgressionStage,
  getAllowedPolitySubTabsForStage,
  getAllowedTheatersForStage,
  getCampaignObjectives,
  getGuidedNextStep,
} from './progressionGuide';
import {
  DIVUS_COST_AETHER,
  DIVUS_COST_DA,
  DIVUS_FAITH_FLOOR,
  proclaimDivus,
} from './religionEngine';
import {
  SAVE_SCHEMA_VERSION,
  parseImportedSaveJson,
} from './saveSystem';
import {
  applyCombatOutcome,
  createInitialCampaign,
} from './strategyEngine';
import type { CampaignState, CharacterProfile, CombatOutcome } from './types';

const BASE_PROFILE: CharacterProfile = {
  name: 'Valerius Corvus',
  gender: 'male',
  roleId: 'arbitrator',
  companionId: 'sentinel',
  sigilId: 'aquila',
  traitIds: ['silver_tongued', 'ascetic_jurist'],
};

function passAllVettingInquiries(initial: CampaignState): CampaignState {
  let state = initial;
  for (const inq of state.vetting.inquiries ?? VETTING_INQUIRIES) {
    const alignedIdx = inq.options.findIndex((o) => o.isAligned);
    assert.ok(alignedIdx >= 0, `expected aligned option for inquiry ${inq.id}`);
    const res = answerVettingInquiry(state, inq.id, alignedIdx);
    assert.equal(res.accepted, true, `aligned answer for ${inq.id} should be accepted`);
    state = res.state;
  }
  return state;
}

// ============================================================================
// 1. 5-Stage Progression, Citizenship Landing, first_arena, and Stat Floors
// ============================================================================

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['5-stage ProgressionStage advances vetting -> citizen (20% Dom) -> magistrate -> domus -> hegemon without skipping citizen', () => {
  // Stage 1: vetting
  let state = createInitialCampaign(BASE_PROFILE);
  assert.equal(deriveProgressionStage(state), 'vetting');
  assert.equal(state.dominance, 18);
  assert.equal(state.currentOfficeId, 'aspirans');
  assert.equal(state.vetting.completed, false);
  assert.equal(getGuidedNextStep(state).stageNumber, 1);
  assert.deepEqual(getAllowedTheatersForStage('vetting', false), ['polity', 'world3d', 'codex']);
  assert.deepEqual(getAllowedPolitySubTabsForStage('vetting'), []);
  assert.equal(canAccessStageFeature(state, 'vetting_trial'), true);
  assert.equal(canAccessStageFeature(state, 'alley_brawl'), false);

  // Inquiries alone must not prematurely complete vetting
  state = passAllVettingInquiries(state);
  assert.equal(state.vetting.completed, false);
  assert.equal(deriveProgressionStage(state), 'vetting');

  // Duel win triggers finalizeCitizenshipIfReady -> lands at 20% Dominance and 'citizen' stage
  state = completeVettingDuel(state);
  assert.equal(state.vetting.completed, true);
  assert.equal(state.currentOfficeId, 'civis');
  assert.equal(state.dominance, 20);
  assert.equal(deriveProgressionStage(state), 'citizen', 'citizen stage must NOT be skipped at 20% Dominance');
  assert.equal(getGuidedNextStep(state).stageNumber, 2);
  assert.deepEqual(getAllowedTheatersForStage('citizen', false), [
    'polity',
    'world3d',
    'skills',
    'armory',
    'codex',
  ]);
  assert.deepEqual(getAllowedPolitySubTabsForStage('citizen'), ['overview', 'citizens', 'offices', 'chronicle']);
  assert.equal(canAccessStageFeature(state, 'alley_brawl'), true);
  assert.equal(canAccessStageFeature(state, 'wartable'), false);

  // Reverse order (duel first, then inquiries) must also land cleanly at 20% Dominance & 'citizen'
  let reverseState = completeVettingDuel(createInitialCampaign(BASE_PROFILE));
  assert.equal(reverseState.vetting.completed, false);
  assert.equal(deriveProgressionStage(reverseState), 'vetting');
  reverseState = passAllVettingInquiries(reverseState);
  assert.equal(reverseState.vetting.completed, true);
  assert.equal(reverseState.dominance, 20);
  assert.equal(deriveProgressionStage(reverseState), 'citizen');

  // Stage 2 -> Stage 3: magistrate (claim Rank 2 Vetting Agent office)
  const officeApp = applyForDoctrinalOffice(
    state,
    'vetting_agent',
    'I swear allegiance to Lex Atlantis under §9999.9999 and accept examination duties.'
  );
  assert.equal(officeApp.approved, true, `vetting_agent application should pass: ${officeApp.message}`);
  state = officeApp.state;
  assert.equal(state.currentOfficeId, 'vetting_agent');
  assert.equal(deriveProgressionStage(state), 'magistrate');
  assert.equal(getGuidedNextStep(state).stageNumber, 3);
  assert.equal(canAccessStageTheater(state, 'wartable'), true);
  assert.equal(canAccessStageTheater(state, 'world3d'), true);
  assert.equal(canAccessStageTheater(state, 'council'), true);
  assert.equal(canAccessStageFeature(state, 'polity_arena'), true);
  assert.equal(canAccessStageFeature(state, 'polity_lineage'), false);

  // Stage 3 -> Stage 4: domus (via courtship -> marriage -> heir)
  const compatibleCitizen = state.autonomousAgents.find(
    (a) => Math.abs(a.ethicalScore - state.ethicalScore) <= 50
  );
  assert.ok(compatibleCitizen, 'expected an aligned citizen for courtship');

  // Raise affinity and courtship progress organically through courtAgent
  let courting = { ...state, dinarii: 1000 };
  for (let i = 0; i < 6; i += 1) {
    const res = courtAgent(courting, compatibleCitizen!.id, 'gift');
    assert.equal(res.ok, true, `courtship gift should succeed: ${res.message}`);
    courting = res.state;
  }
  assert.equal(deriveProgressionStage(courting), 'domus');
  assert.equal(getGuidedNextStep(courting).stageNumber, 4);
  assert.equal(canAccessStageFeature(courting, 'polity_lineage'), true);
  assert.equal(canAccessStageFeature(courting, 'domus_household'), true);
  assert.equal(canAccessStageFeature(courting, 'ludi_cursus'), true);
  assert.equal(canAccessStageFeature(courting, 'wunderwaffen'), false);

  const wed = proposeMarriage(courting, compatibleCitizen!.id);
  assert.equal(wed.ok, true, `marriage should succeed: ${wed.message}`);
  const heirRes = welcomeHeir(wed.state, 'Tiberius', 'Jurisprudence');
  assert.equal(heirRes.ok, true, `welcoming heir should succeed: ${heirRes.message}`);
  state = heirRes.state;
  assert.equal(deriveProgressionStage(state), 'domus');

  // Stage 4 -> Stage 5: hegemon (Rank >= 4 office or Dominance >= 45)
  const hegemonByDom: CampaignState = { ...state, dominance: 45 };
  assert.equal(deriveProgressionStage(hegemonByDom), 'hegemon');
  assert.equal(getGuidedNextStep(hegemonByDom).stageNumber, 5);
  assert.equal(canAccessStageFeature(hegemonByDom, 'swarms'), true);
  assert.equal(canAccessStageFeature(hegemonByDom, 'wunderwaffen'), true);
  assert.equal(canAccessStageFeature(hegemonByDom, 'eugenics'), true);
  assert.equal(canAccessStageFeature(hegemonByDom, 'faith'), true);
  assert.equal(canAccessStageFeature(hegemonByDom, 'polity_swarm'), true);
  assert.equal(canAccessStageFeature(hegemonByDom, 'polity_culturae'), true);

  const hegemonByOffice: CampaignState = { ...state, currentOfficeId: 'scientist' };
  assert.equal(deriveProgressionStage(hegemonByOffice), 'hegemon');
}],
  ['first_arena objective ignores legacy auto-tournaments and completes strictly on gladiatorWins > 0', () => {
  let state = completeVettingDuel(passAllVettingInquiries(createInitialCampaign(BASE_PROFILE)));
  const withAutoTournamentsOnly: CampaignState = {
    ...state,
    gladiatorWins: 0,
    arenaRecord: { tournamentsHeld: 5, tournamentsWon: 5, spectacleHigh: 90, crowdFervor: 60 },
  };
  const preWinObj = getCampaignObjectives(withAutoTournamentsOnly).find((o) => o.id === 'first_arena');
  assert.ok(preWinObj, 'first_arena objective must be present');
  assert.equal(preWinObj!.done, false, 'first_arena must remain incomplete when gladiatorWins === 0');

  const gladiatorOutcome: CombatOutcome = {
    nationId: 'atlantis',
    missionType: 'gladiator_games',
    victory: true,
    turnsTaken: 4,
    enemiesDefeated: 2,
    regulatorsAssassinated: 0,
    dinariiEarned: 150,
    xpEarned: 120,
    lootDrop: null,
    materialsEarned: { promethium: 1 },
    combosTriggered: 1,
  };
  state = applyCombatOutcome(withAutoTournamentsOnly, gladiatorOutcome);
  assert.equal(state.gladiatorWins, 1);
  const postWinObj = getCampaignObjectives(state).find((o) => o.id === 'first_arena');
  assert.equal(postWinObj?.done, true, 'first_arena must complete once gladiatorWins > 0');
}],
  ['INT >= 5 and CHA >= 5 playable stat floors prevent courtship and office soft-locks across roles, traits, and seeds', () => {
  const traitIds = CHARACTER_TRAITS.map((t) => t.id);
  for (const role of CITIZEN_ROLES) {
    // Test deterministic unrolled baseline with lowest-INT/CHA traits
    const baseline = createInitialCampaign({
      ...BASE_PROFILE,
      roleId: role.id,
      traitIds: ['iron_blooded', 'shadow_fingered'],
    });
    assert.ok(
      baseline.characterStats.intellect >= PLAYABLE_INTELLECT_FLOOR,
      `${role.id} baseline INT (${baseline.characterStats.intellect}) < ${PLAYABLE_INTELLECT_FLOOR}`
    );
    assert.ok(
      baseline.characterStats.charisma >= PLAYABLE_CHARISMA_FLOOR,
      `${role.id} baseline CHA (${baseline.characterStats.charisma}) < ${PLAYABLE_CHARISMA_FLOOR}`
    );

    // Test 25 random dice seeds per role with negative-ethical / non-social traits
    for (let seed = 1; seed <= 25; seed += 1) {
      const rolled = rollCharacterStats(role.id, ['iron_blooded', 'shadow_fingered'], seed * 97);
      assert.ok(
        rolled.stats.intellect >= PLAYABLE_INTELLECT_FLOOR,
        `${role.id} seed ${seed} INT (${rolled.stats.intellect}) fell below ${PLAYABLE_INTELLECT_FLOOR}`
      );
      assert.ok(
        rolled.stats.charisma >= PLAYABLE_CHARISMA_FLOOR,
        `${role.id} seed ${seed} CHA (${rolled.stats.charisma}) fell below ${PLAYABLE_CHARISMA_FLOOR}`
      );
      assert.ok(
        rolled.stats.intellect >= COURTSHIP_MIN_INTELLECT && rolled.stats.charisma >= COURTSHIP_MIN_CHARISMA,
        `${role.id} seed ${seed} soft-locked out of courtship`
      );
      assert.equal(
        courtshipGate(rolled.stats, 'Aurelia-VII', 'Test').allowed,
        true,
        `${role.id} seed ${seed} must pass courtshipGate`
      );
      assert.deepEqual(
        officeAttributeShortfalls('legifer', 3, rolled.stats),
        [],
        `${role.id} seed ${seed} must not be soft-locked out of Rank 3 Legifer office`
      );
    }
  }
  assert.ok(traitIds.length >= 6);
}],
  ['coerceSavePayload (via parseImportedSaveJson) recomputes progressionStage and clamps tampered theaters & grants', () => {
  const unvetted = createInitialCampaign(BASE_PROFILE);

  // Tamper 1: unvetted save claiming hegemon stage, wartable theater, and permanent grant
  const tamperedUnvetted = {
    version: SAVE_SCHEMA_VERSION,
    savedAt: new Date().toISOString(),
    label: 'Tampered Unvetted',
    campaign: {
      ...unvetted,
      progressionStage: 'hegemon',
      activeAuthorityGrant: {
        officeId: 'imperator',
        grantedBy: 'imperator',
        missionId: 'hack',
        expiresCycle: null,
      },
    },
    combat: null,
    theater: 'wartable',
    extraLaws: [],
  };
  const importedUnvetted = parseImportedSaveJson(JSON.stringify(tamperedUnvetted));
  assert.equal(importedUnvetted.ok, true);
  assert.equal(importedUnvetted.payload?.campaign.progressionStage, 'vetting');
  assert.equal(importedUnvetted.payload?.theater, 'world3d');
  assert.equal(importedUnvetted.payload?.campaign.activeAuthorityGrant, null);

  // Tamper 2: citizen save claiming hegemon stage and world3d theater
  const citizen = completeVettingDuel(passAllVettingInquiries(unvetted));
  const tamperedCitizen = {
    version: SAVE_SCHEMA_VERSION,
    savedAt: new Date().toISOString(),
    label: 'Tampered Citizen',
    campaign: { ...citizen, progressionStage: 'hegemon' },
    combat: null,
    theater: 'world3d',
    extraLaws: [],
  };
  const importedCitizen = parseImportedSaveJson(JSON.stringify(tamperedCitizen));
  assert.equal(importedCitizen.ok, true);
  assert.equal(importedCitizen.payload?.campaign.progressionStage, 'citizen');
  assert.equal(importedCitizen.payload?.theater, 'world3d');

  // Tamper 3: citizen save in an allowed theater ('skills') preserves 'skills'
  const allowedCitizen = parseImportedSaveJson(
    JSON.stringify({ ...tamperedCitizen, theater: 'skills' })
  );
  assert.equal(allowedCitizen.ok, true);
  assert.equal(allowedCitizen.payload?.theater, 'skills');

  // Tamper 4: unvetted save claiming 'combat' without a CombatState clamps back to 'polity'
  const phantomCombat = parseImportedSaveJson(
    JSON.stringify({ ...tamperedUnvetted, combat: null, theater: 'combat' })
  );
  assert.equal(phantomCombat.ok, true);
  assert.equal(phantomCombat.payload?.theater, 'polity');

  // Tamper 5: unvetted save WITH valid vetting_duel CombatState: legacy 'wartable'
  // redirects to the now-open 3D city.
  const validCombatStub = {
    width: 6,
    height: 5,
    turn: 1,
    missionType: 'vetting_duel',
    tiles: [],
    units: [],
    logs: [],
  };
  const withCombat = parseImportedSaveJson(
    JSON.stringify({ ...tamperedUnvetted, combat: validCombatStub, theater: 'wartable' })
  );
  assert.equal(withCombat.ok, true);
  assert.equal(withCombat.payload?.theater, 'world3d');

  // Tamper 6: unvetted save with non-vetting_duel combat strips combat to null;
  // the legacy 'wartable' theater redirects to the 3D city.
  const nonVettingCombat = parseImportedSaveJson(
    JSON.stringify({
      ...tamperedUnvetted,
      combat: { ...validCombatStub, missionType: 'assassination' },
      theater: 'wartable',
    })
  );
  assert.equal(nonVettingCombat.ok, true);
  assert.equal(nonVettingCombat.payload?.combat, null);
  assert.equal(nonVettingCombat.payload?.theater, 'world3d');
}],
  ['canPerformStageGatedAction and canLaunchCombatMission block out-of-stage actions', () => {
  const unvetted = createInitialCampaign(BASE_PROFILE);
  const tamperedImperatorUnvetted: CampaignState = {
    ...unvetted,
    currentOfficeId: 'imperator',
  };
  // Even if office were tampered, vetting.completed === false blocks stage-gated actions
  const unvettedWar = canPerformStageGatedAction(tamperedImperatorUnvetted, 'declare_war', 'wartable');
  assert.equal(unvettedWar.allowed, false);
  assert.match(unvettedWar.reason, /Trial of Spirit/i);

  // Combat mission launches at 'vetting'
  assert.equal(canLaunchCombatMission(unvetted, 'vetting_duel').allowed, true);
  assert.equal(canLaunchCombatMission(unvetted, 'brawl').allowed, false);
  assert.equal(canLaunchCombatMission(unvetted, 'gladiator_games').allowed, false);
  assert.equal(canLaunchCombatMission(unvetted, 'siege').allowed, false);
  assert.equal(canLaunchCombatMission(unvetted, 'assassination').allowed, false);

  // Stage 2: citizen
  const citizen = completeVettingDuel(passAllVettingInquiries(unvetted));
  const citizenPlant = canPerformStageGatedAction(citizen, 'power_plant', 'wartable');
  assert.equal(citizenPlant.allowed, false);
  assert.match(citizenPlant.reason, /citizen/i);

  assert.equal(canLaunchCombatMission(citizen, 'vetting_duel').allowed, true);
  assert.equal(canLaunchCombatMission(citizen, 'brawl').allowed, true);
  assert.equal(canLaunchCombatMission(citizen, 'gladiator_games').allowed, false);
  assert.equal(canLaunchCombatMission(citizen, 'siege').allowed, false);
  assert.equal(canLaunchCombatMission(citizen, 'assassination').allowed, false);

  // Stage 3: magistrate
  const magistrate: CampaignState = { ...citizen, currentOfficeId: 'vetting_agent' };
  assert.equal(canLaunchCombatMission(magistrate, 'gladiator_games').allowed, true);
  assert.equal(canLaunchCombatMission(magistrate, 'siege').allowed, true);
  assert.equal(canLaunchCombatMission(magistrate, 'assassination').allowed, true);
  // Hegemon-only wunderwaffe feature remains blocked at magistrate even with temporary grant
  const magWunder = canPerformStageGatedAction(magistrate, 'develop_wonder_weapon', 'wunderwaffen');
  assert.equal(magWunder.allowed, false);

  // Stage 5: hegemon Imperator
  const hegemonImperator: CampaignState = { ...magistrate, currentOfficeId: 'imperator' };
  assert.equal(
    canPerformStageGatedAction(hegemonImperator, 'develop_wonder_weapon', 'wunderwaffen').allowed,
    true
  );
  assert.equal(
    canPerformStageGatedAction(hegemonImperator, 'declare_war', 'wartable').allowed,
    true
  );
}],
  ['getCharacterPortrait resolves all 17 character groups and variants to valid, existing ASSET_PATHS files', () => {
  const validAssetUrls = new Set<string>(Object.values(ASSET_PATHS));
  const assertValidPortrait = (url: string, label: string) => {
    assert.ok(validAssetUrls.has(url), `${label}: "${url}" is not in ASSET_PATHS`);
    const diskPath = path.join(process.cwd(), url.replace(/^\//, ''));
    assert.ok(fs.existsSync(diskPath), `${label}: file missing on disk at ${diskPath}`);
    assert.ok(fs.statSync(diskPath).size > 0, `${label}: file empty at ${diskPath}`);
  };

  const allKinds: CharacterPortraitKind[] = [
    'player',
    'markus',
    'examinator',
    'imperator',
    'companion',
    'spouse',
    'heir',
    'citizen',
    'vettingCandidate',
    'slave',
    'prisoner',
    'asylumInmate',
    'operative',
    'nationLeader',
    'rivalLeader',
    'beast',
    'enemy',
  ];
  assert.equal(allKinds.length, 17);
  for (const kind of allKinds) {
    assertValidPortrait(getCharacterPortrait(kind), `default(${kind})`);
  }

  // Player & Spouse variants
  assertValidPortrait(getCharacterPortrait('player', { gender: 'male' }), 'player male');
  assertValidPortrait(getCharacterPortrait('player', { gender: 'female' }), 'player female');
  assert.notEqual(
    getCharacterPortrait('player', { gender: 'male' }),
    getCharacterPortrait('player', { gender: 'female' })
  );
  assertValidPortrait(getCharacterPortrait('spouse', { gender: 'male' }), 'spouse male');
  assertValidPortrait(getCharacterPortrait('spouse', { gender: 'female' }), 'spouse female');
  assert.notEqual(
    getCharacterPortrait('spouse', { gender: 'male' }),
    getCharacterPortrait('spouse', { gender: 'female' })
  );

  // Heir variants (son / daughter / martial / scholar / madchen)
  assertValidPortrait(getCharacterPortrait('heir', { gender: 'male' }), 'heir son');
  assertValidPortrait(getCharacterPortrait('heir', { gender: 'female' }), 'heir daughter');
  assertValidPortrait(getCharacterPortrait('heir', { doctrineFocus: 'Martial' }), 'heir martial');
  assertValidPortrait(
    getCharacterPortrait('heir', { gender: 'male', doctrineFocus: 'Jurisprudence' }),
    'heir scholar jurisprudence'
  );
  assertValidPortrait(
    getCharacterPortrait('heir', { gender: 'male', doctrineFocus: 'Commerce' }),
    'heir scholar commerce'
  );
  assertValidPortrait(getCharacterPortrait('heir', { madchen: true }), 'heir madchen');

  // Examinator & Imperator
  assert.equal(getCharacterPortrait('examinator'), ASSET_PATHS.examinatorPortrait);
  assert.equal(getCharacterPortrait('imperator'), ASSET_PATHS.imperatorThronePortrait);

  // All 4 companions
  for (const companionId of ['markus', 'sentinel', 'justiciar', 'logician']) {
    assertValidPortrait(
      getCharacterPortrait('companion', { companionId }),
      `companion(${companionId})`
    );
  }
  assert.equal(
    new Set(['markus', 'sentinel', 'justiciar', 'logician'].map((id) => getCharacterPortrait('companion', { companionId: id }))).size,
    4,
    'all 4 companions must map to distinct portrait assets'
  );

  // Citizens across roles
  for (const role of [
    'consiliarius_legalis',
    'consiliarius_ethicorum',
    'consiliarius_integritatis',
    'legifer',
    'custos_umbrae',
    'vetting_agent',
    'civis_gladiator',
    'manciparius',
    'bartender',
    'chemist',
    'civis_merchant',
  ]) {
    assertValidPortrait(getCharacterPortrait('citizen', { role }), `citizen(${role})`);
  }

  // Beasts (lion, hound/molossian, panther, wolf)
  for (const species of ['Arena Lion', 'Molossian Hound', 'Shadow Panther', 'Dire Wolf']) {
    assertValidPortrait(getCharacterPortrait('beast', { species }), `beast(${species})`);
  }

  // Enemies (proctor/examinator, barbarian/warlord, regulator/enforcer/sniper/turret, gladiator)
  for (const archetype of ['Examinator Proctor', 'Barbarian Warlord', 'Regulator Enforcer', 'Murmillo']) {
    assertValidPortrait(getCharacterPortrait('enemy', { archetype }), `enemy(${archetype})`);
  }
}],
  ['Atlantis doctrine invariants: ch3_iron_throne, apotheosis_divus, proclaimDivus, audienceEngine, and §A.5 vs §A.10', () => {
  // 1) ch3_iron_throne preserves Markus Vellus's Shadow Chancery
  const ch3 = NARRATIVE_CHAPTERS.find((c) => c.id === 'ch_3_betrayal');
  assert.ok(ch3, 'ch_3_betrayal chapter must exist');
  assert.equal(ch3!.speaker, 'Markus Vellus');
  const ironThrone = ch3!.choices.find((c) => c.id === 'ch3_iron_throne');
  assert.ok(ironThrone, 'ch3_iron_throne choice must exist');
  assert.match(ironThrone!.label, /§10\.1 Lex Ultima|Shadow Compact/i);
  assert.match(ironThrone!.outcomeText, /Markus Vellus/i);
  assert.match(ironThrone!.outcomeText, /Shadow Chancery/i);
  assert.doesNotMatch(ironThrone!.outcomeText, /dissolv.*Markus|bows to you/i);

  // 2) apotheosis_divus ending & proclaimDivus preconditions + outcome
  const divusEnding = ENDINGS.apotheosis_divus;
  assert.ok(divusEnding);
  assert.equal(divusEnding.victory, true);
  assert.equal(divusEnding.terminal, true);
  assert.match(divusEnding.epilogue, /Markus Vellus/i);
  assert.match(divusEnding.epilogue, /master ledger|iron keys/i);

  const base = createInitialCampaign(BASE_PROFILE);
  const notImperator = proclaimDivus({
    ...base,
    religionDeclared: true,
    imperatorGod: true,
    currentOfficeId: 'civis',
    faithLevel: DIVUS_FAITH_FLOOR,
    dinarii: DIVUS_COST_DA,
    resources: { ...base.resources, aetherCores: DIVUS_COST_AETHER },
    nations: base.nations.map((n) => ({ ...n, stance: 'subjugated' as const })),
  });
  assert.equal(notImperator.ok, false, 'non-Imperator must not proclaim Divus');

  const readyForDivus: CampaignState = {
    ...base,
    religionDeclared: true,
    imperatorGod: true,
    currentOfficeId: 'imperator',
    faithLevel: DIVUS_FAITH_FLOOR,
    dominance: 95,
    dinarii: DIVUS_COST_DA + 500,
    resources: { ...base.resources, aetherCores: DIVUS_COST_AETHER + 10 },
    nations: base.nations.map((n) => ({ ...n, stance: 'subjugated' as const })),
  };
  const divusRes = proclaimDivus(readyForDivus);
  assert.equal(divusRes.ok, true);
  assert.equal(divusRes.state.endingReached, 'apotheosis_divus');
  assert.equal(divusRes.state.apotheosis?.divusProclaimed, true);
  assert.equal(divusRes.state.faithLevel, 100);
  assert.equal(divusRes.state.dominance, 100);
  assert.match(divusRes.state.markusBriefing, /Markus Vellus.*master ledger/i);

  // 3) audienceEngine respects §2.10 Shadow Chancery & Sovereign Mantle separation
  const manus = AUDIENCE_AUTHORITIES.find((a) => a.id === 'manus_velium');
  assert.ok(manus);
  assert.match(manus!.clauseRef, /§2\.10/);
  const throneOutcomeWhenPlayerIsImperator = buildFallbackAudienceOutcome(
    readyForDivus,
    'imperator',
    'ambitions',
    'Expand our compute hegemony.'
  );
  assert.equal(throneOutcomeWhenPlayerIsImperator.speakerName, 'Throne Chancery & Crown Secretariat');

  const shadowOutcome = buildFallbackAudienceOutcome(
    readyForDivus,
    'manus_velium',
    'law_change',
    'Seal covert tributary.'
  );
  assert.equal(shadowOutcome.verdict, 'GRANTED');
  assert.ok(shadowOutcome.proposedLaw);
  assert.match(shadowOutcome.speech, /Manus Velium|§2\.10/);
  const afterAudience = applyAudienceOutcome(readyForDivus, shadowOutcome);
  assert.ok(afterAudience.culturaeEntries.length > readyForDivus.culturaeEntries.length);

  // 4) optimizedCodex §A.5 (canonical public split) vs §A.10 (Shadow Treasury reallocation)
  assert.deepEqual(
    AMS_CANONICAL_ALLOCATION.map((a) => ({ pct: a.pct, clause: a.clause })),
    [
      { pct: 40, clause: '§A.5' },
      { pct: 30, clause: '§A.5' },
      { pct: 20, clause: '§A.5' },
      { pct: 10, clause: '§A.5' },
    ]
  );
  assert.equal(
    AMS_CANONICAL_ALLOCATION.reduce((s, a) => s + a.pct, 0),
    100
  );
  assert.deepEqual(
    AMS_REVISED_ALLOCATION.map((a) => ({ pct: a.pct, clause: a.clause })),
    [
      { pct: 50, clause: '§A.10' },
      { pct: 25, clause: '§14.3' },
      { pct: 15, clause: '§13.6' },
      { pct: 10, clause: '§A.6' },
    ]
  );
  assert.equal(
    AMS_REVISED_ALLOCATION.reduce((s, a) => s + a.pct, 0),
    100
  );

  const morumAms = OPTIMIZED_CODEX_VOLUMES.find((v) => v.id === 'codex_morum_ams');
  assert.ok(morumAms, 'codex_morum_ams volume must exist');
  const secA5 = morumAms!.sections.find((s) => s.section === '§A.5');
  const secA10 = morumAms!.sections.find((s) => s.section === '§A.10');
  assert.ok(secA5 && secA10, 'both §A.5 and §A.10 must be codified separately');
  assert.match(secA5!.law, /40%.*30%.*20%.*10%/);
  assert.match(secA10!.law, /Markus Vellus.*Manus Velium.*§2\.10.*50%.*25%.*15%.*10%/i);
}],
  ['all five mission types run AP combat: 6x5 deployment, movement, ability, enemy turn', () => {
  const citizen = completeVettingDuel(passAllVettingInquiries(createInitialCampaign(BASE_PROFILE)));
  const nation = citizen.nations[0];
  const missions = ['vetting_duel', 'brawl', 'gladiator_games', 'siege', 'assassination'] as const;

  for (const mission of missions) {
    let state = createCombatEncounter(nation, mission, citizen);
    assert.equal(state.missionType, mission);
    assert.equal(state.phase, 'player', `${mission} must open on the player's AP turn`);
    assert.equal(state.turn, 1);
    assert.equal(state.tiles.length, 30, `${mission} must deploy a full 6x5 grid`);

    const hero = state.units.find((u) => u.id === 'hero');
    const companion = state.units.find((u) => u.id === 'companion');
    assert.ok(hero && hero.maxAp >= 2, `${mission} hero must have an AP pool`);
    assert.ok(companion, `${mission} companion must deploy`);
    assert.ok(
      state.units.filter((u) => u.faction === 'enemy').length >= 2,
      `${mission} must deploy hostiles`
    );
    assert.ok(state.advice, `${mission} must produce companion guidance`);

    // Ability spends AP and applies its effect through the engine
    const heroBeforeWard = state.units.find((u) => u.id === 'hero')!;
    const wardState = executeAbility(
      state,
      'companion',
      'praetorian_ward',
      heroBeforeWard.x,
      heroBeforeWard.y,
      citizen
    );
    assert.equal(
      wardState.units.find((u) => u.id === 'companion')!.ap,
      companion.ap - 1,
      `${mission} Praetorian Ward must spend 1 AP`
    );
    assert.equal(
      wardState.units.find((u) => u.id === 'hero')!.shield - heroBeforeWard.shield,
      18,
      `${mission} Praetorian Ward must add its full +18 shield to the hero`
    );
    assert.ok(wardState.logs.length > state.logs.length, `${mission} ability must log its effect`);
    state = wardState;

    // Movement spends the unit's move and logs a reposition
    const logCount = state.logs.length;
    const movedHero = state.units.find((u) => u.id === 'hero')!;
    const reachable = getReachableTiles(movedHero, state);
    assert.ok(reachable.length > 0, `${mission} hero must have a reachable tile`);
    const destination = reachable[0];
    state = executeMove(state, 'hero', destination.x, destination.y, citizen.profile.companionId);
    const afterMoveHero = state.units.find((u) => u.id === 'hero')!;
    assert.equal(afterMoveHero.hasMoved, true);
    assert.deepEqual({ x: afterMoveHero.x, y: afterMoveHero.y }, destination);
    assert.equal(state.turn, 1, `${mission} movement must not end the turn`);
    assert.ok(state.logs.length > logCount);

    // Enemy turn advances the clock, acts on the field, and refreshes player AP
    const enemyPositions = new Map<string, string>(
      state.units.filter((u) => u.faction === 'enemy').map((u) => [u.id, `${u.x},${u.y}`] as const)
    );
    const playerVitals = new Map<string, string>(
      state.units
        .filter((u) => u.faction === 'player')
        .map((u) => [u.id, `${u.hp}/${u.shield}`] as const)
    );
    const seqBeforeEnemyTurn = state.lastActionSeq ?? 0;
    state = executeEnemyTurn(state, citizen.profile.companionId);
    assert.equal(state.turn, 2, `${mission} enemy phase must advance the turn`);
    assert.ok(
      (state.lastActionSeq ?? 0) > seqBeforeEnemyTurn,
      `${mission} enemy phase must produce actions`
    );
    const enemiesActed = state.units.some(
      (u) => u.faction === 'enemy' && enemyPositions.get(u.id) !== `${u.x},${u.y}`
    );
    const playerHarmed = state.units.some(
      (u) => u.faction === 'player' && playerVitals.get(u.id) !== `${u.hp}/${u.shield}`
    );
    assert.ok(enemiesActed || playerHarmed, `${mission} enemy phase must move or strike`);
    if (state.phase === 'player') {
      const refreshedHero = state.units.find((u) => u.id === 'hero')!;
      assert.equal(refreshedHero.ap, refreshedHero.maxAp);
      assert.equal(refreshedHero.hasMoved, false);
    }
  }
}],
];



// ============================================================================
// 2. Save-Tampering & Stage-Gating Enforcement
// ============================================================================



// ============================================================================
// 3. getCharacterPortrait Across All 17 Character Groups & Disk Assets
// ============================================================================


// ============================================================================
// 4. Atlantis Doctrine Invariants
// ============================================================================


// ============================================================================
// AP Combat: every mission type runs through the real tactical engine
// ============================================================================


test('overhaulAcceptance.test.ts — 8 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'overhaulAcceptance.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
