// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import {
  ACTION_OFFICE_REQUIREMENTS,
  canAccessStageFeature,
  canAccessStageTheater,
  canLaunchCombatMission,
  canPerformAction,
  canPerformStageGatedAction,
  type GatedActionId,
  type StageFeatureId,
} from './actionGating';
import { createCombatEncounter } from './combatEngine';
import {
  getCharacterPortrait,
  type CharacterPortraitKind,
} from './characterPortraits';
import { getActiveCompanionDef } from './companionLore';
import { ASSET_PATHS } from './data';
import {
  DOCTRINAL_OFFICES,
  VETTING_INQUIRIES,
  answerVettingInquiry,
  applyForDoctrinalOffice,
  checkOfficeEligibility,
  completeVettingDuel,
} from './polityEngine';
import {
  canAccessObjective,
  deriveProgressionStage,
  nextObjectives,
} from './progressionGuide';
import { buySlave } from './slaveEconomyEngine';
import { borrowPersonal } from './financeEngine';
import { researchTech } from './diplomacyEngine';
import { courtAgent } from './lifeSimEngine';
import { takeUpWarProfession } from './warProfessionEngine';
import {
  SAVE_SCHEMA_VERSION,
  migrateSave,
  normalizeCampaign,
  parseImportedSaveJson,
} from './saveSystem';
import {
  chooseCompanion,
  createInitialCampaign,
  declareWar,
  endCompanionship,
  establishTradeRoute,
  fightWithCompanion,
} from './strategyEngine';
import type { ActiveTheater, CampaignState, CharacterProfile, MissionType } from './types';

const PROFILE: CharacterProfile = {
  name: 'Cassia Aurelia',
  gender: 'female',
  roleId: 'inquisitor',
  companionId: 'justiciar',
  sigilId: 'eclipse',
  traitIds: ['ascetic_jurist', 'silver_tongued'],
};

function makeCitizenCampaign(): CampaignState {
  let state = createInitialCampaign(PROFILE);
  for (const inq of state.vetting.inquiries ?? VETTING_INQUIRIES) {
    const idx = inq.options.findIndex((o) => o.isAligned);
    state = answerVettingInquiry(state, inq.id, idx).state;
  }
  return completeVettingDuel(state);
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['red-team: pre-vetting engine entrypoints reject direct dispatch', () => {
  const unvetted = createInitialCampaign(PROFILE);

  assert.equal(buySlave(unvetted).ok, false);
  assert.equal(borrowPersonal(unvetted, 100).ok, false);
  assert.equal(researchTech(unvetted, 'aether_condenser').ok, false);
  assert.equal(establishTradeRoute(unvetted, 'mediterranean', 'north_atlantic'), unvetted);
  assert.equal(courtAgent(unvetted, unvetted.autonomousAgents[0].id, 'gift').ok, false);
  assert.equal(takeUpWarProfession(unvetted, 'mercenary', 'player').ok, false);
}],
  ['red-team: vetted saves cannot forge an office or use domus state to skip magistrate', () => {
  const citizen = makeCitizenCampaign();
  const forged: CampaignState = {
    ...citizen,
    currentOfficeId: 'imperator',
    unlockedOfficeIds: ['aspirans', 'civis'],
  };
  const repaired = normalizeCampaign(forged);
  assert.equal(repaired.currentOfficeId, 'civis');
  assert.notEqual(deriveProgressionStage(repaired), 'hegemon');

  const domusTrap: CampaignState = {
    ...citizen,
    dynasty: { ...citizen.dynasty, spouseName: 'Livia', spouseAgentId: 'agent_spouse_livia' },
    courtship: { agentId: 'agent_spouse_livia', progress: 40, giftsGiven: 2, chatRounds: 3 },
  };
  assert.equal(deriveProgressionStage(domusTrap), 'citizen', 'domus state cannot skip magistrate');

  const magistrate: CampaignState = { ...domusTrap, currentOfficeId: 'vetting_agent' };
  assert.equal(deriveProgressionStage(magistrate), 'domus');
}],
  ['red-team: citizen-stage objectives cannot link into a locked Polity sub-tab', () => {
  const citizen = makeCitizenCampaign();
  const arenaObjective = nextObjectives(citizen, 20).next.find((objective) => objective.id === 'first_arena');
  assert.ok(arenaObjective, 'the arena objective exists in the agenda');
  assert.equal(arenaObjective.politySubTab, 'arena');
  assert.equal(canAccessObjective(citizen, arenaObjective), false);

  const magistrate: CampaignState = { ...citizen, currentOfficeId: 'vetting_agent' };
  assert.equal(canAccessObjective(magistrate, arenaObjective), true);
}],
  ['red-team: save tampering cannot bypass progressionStage, locked theaters, or authority grants across v1/v2/v3', () => {
  const unvetted = createInitialCampaign(PROFILE);
  const lockedTheaters: ActiveTheater[] = ['council', 'skills', 'armory', 'combat'];

  for (const tamperedTheater of lockedTheaters) {
    const payload = {
      version: SAVE_SCHEMA_VERSION,
      savedAt: '2026-01-01T00:00:00.000Z',
      label: 'Tamper Probe',
      campaign: {
        ...unvetted,
        progressionStage: 'hegemon',
        dominance: 85,
        cycle: 10,
        currentOfficeId: 'imperator',
        activeAuthorityGrant: {
          officeId: 'imperator',
          grantedBy: 'imperator',
          missionId: 'forged',
          expiresCycle: null,
        },
      },
      combat: null,
      theater: tamperedTheater,
      extraLaws: [],
    };
    const parsed = parseImportedSaveJson(JSON.stringify(payload));
    assert.equal(parsed.ok, true);
    assert.equal(
      parsed.payload?.campaign.progressionStage,
      'vetting',
      `unvetted save tampered to ${tamperedTheater} must recompute stage to vetting`
    );
    assert.equal(
      parsed.payload?.theater,
      'polity',
      `locked theater ${tamperedTheater} must clamp to polity when unvetted`
    );
    assert.equal(
      parsed.payload?.campaign.activeAuthorityGrant,
      null,
      'non-finite activeAuthorityGrant must be stripped on import'
    );
  }

  // Legacy v1 bare save tampered with locked theater/stage also migrates safely
  const v1Migrated = migrateSave(
    {
      ...unvetted,
      progressionStage: 'hegemon',
      activeAuthorityGrant: { officeId: 'imperator', grantedBy: 'imperator', missionId: 'v1', expiresCycle: 'never' },
    },
    1
  );
  assert.equal(v1Migrated.ok, true);
  assert.equal(v1Migrated.payload?.campaign.progressionStage, 'vetting');
  assert.equal(v1Migrated.payload?.theater, 'polity');
  assert.equal(v1Migrated.payload?.campaign.activeAuthorityGrant, null);

  // Citizen save cannot tamper into magistrate/hegemon theaters. A legacy
  // wartable theater is redirected into the citizen-unlocked 3D city.
  const citizen = makeCitizenCampaign();
  for (const [lockedForCitizen, expectedTheater] of [
    ['wartable', 'world3d'],
    ['council', 'polity'],
  ] as Array<[ActiveTheater, ActiveTheater]>) {
    const res = parseImportedSaveJson(
      JSON.stringify({
        version: SAVE_SCHEMA_VERSION,
        savedAt: '2026-01-01T00:00:00.000Z',
        label: 'Citizen Tamper',
        campaign: { ...citizen, progressionStage: 'hegemon' },
        combat: null,
        theater: lockedForCitizen,
        extraLaws: [],
      })
    );
    assert.equal(res.ok, true);
    assert.equal(res.payload?.campaign.progressionStage, 'citizen');
    assert.equal(res.payload?.theater, expectedTheater);
  }

  // NaN / Infinity arena counters are neutralized cleanly
  const normalized = normalizeCampaign({
    ...citizen,
    arenaRecord: {
      tournamentsHeld: Number.NaN,
      tournamentsWon: Number.POSITIVE_INFINITY,
      spectacleHigh: -50,
      crowdFervor: 999,
      streak: -10,
      crowdBoredom: Number.NaN,
    },
  });
  assert.equal(normalized.arenaRecord?.tournamentsHeld, 0);
  assert.equal(normalized.arenaRecord?.crowdFervor, 100);
  assert.equal(normalized.arenaRecord?.streak, 0);
}],
  ['red-team: pre-vetting & out-of-stage action/combat/office bypasses are strictly rejected', () => {
  const unvetted = createInitialCampaign(PROFILE);
  const forgedImperatorUnvetted: CampaignState = {
    ...unvetted,
    currentOfficeId: 'imperator',
    dominance: 99,
    dinarii: 99_999,
    activeAuthorityGrant: {
      officeId: 'imperator',
      grantedBy: 'imperator',
      missionId: 'forged_mandate',
      expiresCycle: 999,
    },
  };

  // Every GatedActionId must fail before vetting is completed
  for (const actionId of Object.keys(ACTION_OFFICE_REQUIREMENTS) as GatedActionId[]) {
    const res = canPerformStageGatedAction(forgedImperatorUnvetted, actionId);
    assert.equal(res.allowed, false, `pre-vetting ${actionId} must be rejected even with forged office`);
  }

  // Every non-vetting office must reject application before vetting is completed
  for (const office of DOCTRINAL_OFFICES) {
    if (office.id === 'aspirans') continue;
    const elig = checkOfficeEligibility(forgedImperatorUnvetted, office.id);
    assert.equal(elig.eligible, false, `office ${office.id} must be ineligible before vetting`);
  }

  // Combat mission launches respect stage boundaries
  const allMissions: MissionType[] = ['vetting_duel', 'brawl', 'gladiator_games', 'siege', 'assassination'];
  for (const m of allMissions) {
    assert.equal(
      canLaunchCombatMission(unvetted, m).allowed,
      m === 'vetting_duel',
      `vetting stage combat gate mismatch for ${m}`
    );
  }

  const citizen = makeCitizenCampaign();
  assert.equal(deriveProgressionStage(citizen), 'citizen');
  for (const m of allMissions) {
    assert.equal(
      canLaunchCombatMission(citizen, m).allowed,
      m === 'vetting_duel' || m === 'brawl',
      `citizen stage combat gate mismatch for ${m}`
    );
  }

  // Citizen & Magistrate stages cannot invoke hegemon-gated features even with Imperator office grant
  const citizenWithGrant: CampaignState = {
    ...citizen,
    activeAuthorityGrant: {
      officeId: 'imperator',
      grantedBy: 'imperator',
      missionId: 'grant_1',
      expiresCycle: 10,
    },
  };
  const hegemonFeatures: StageFeatureId[] = [
    'wunderwaffen',
    'swarms',
    'eugenics',
    'faith',
    'torture',
    'zersetzung',
    'legio',
  ];
  for (const feat of hegemonFeatures) {
    assert.equal(canAccessStageFeature(citizenWithGrant, feat), false, `${feat} must stay locked at citizen`);
    assert.equal(
      canPerformStageGatedAction(citizenWithGrant, 'develop_wonder_weapon', feat).allowed,
      false,
      `stage-gated action on ${feat} must be blocked at citizen`
    );
  }

  // Stage theater access checks
  assert.equal(canAccessStageTheater(unvetted, 'wartable', false), false);
  assert.equal(canAccessStageTheater(unvetted, 'combat', false), false);
  assert.equal(canAccessStageTheater(unvetted, 'combat', true), true);
  assert.equal(canAccessStageTheater(citizen, 'wartable', false), false);
  assert.equal(canAccessStageTheater(citizen, 'skills', false), true);
}],
  ['red-team: source and documentation grep invariants confirm non-AP removal & Markus Vellus doctrine', () => {
  const root = process.cwd();
  const read = (rel: string) => fs.readFileSync(path.join(root, rel), 'utf8');

  const appSrc = read('src/App.tsx');
  assert.doesNotMatch(appSrc, /TacticalCombatView/);
  assert.doesNotMatch(appSrc, /ArenaTournament3D/);
  assert.doesNotMatch(appSrc, /BeastArenaBout3D/);

  const politySrc = read('src/components/PolityView.tsx');
  assert.doesNotMatch(politySrc, /ArenaTournament3D/);
  assert.doesNotMatch(politySrc, /BeastArenaBout3D/);
  assert.doesNotMatch(politySrc, />Enter Tournament</);
  assert.doesNotMatch(politySrc, />3D Arena Bout/);
  assert.doesNotMatch(politySrc, />Send to Fight</);

  for (const retired of [
    'src/components/TacticalCombatView.tsx',
    'src/components/ArenaTournament3D.tsx',
    'src/components/BeastArenaBout3D.tsx',
    'src/components/arenaStage.ts',
    'src/components/combat/UnitSprite.tsx',
    'src/components/combat/TacticalVfxLayer.tsx',
    'src/game/arenaTournamentEngine.ts',
  ]) {
    assert.equal(fs.existsSync(path.join(root, retired)), false, `${retired} must be removed`);
  }

  assert.doesNotMatch(read('src/game/warProfessionEngine.ts'), /sendToFight|resolveBout|WarReport/);
  assert.doesNotMatch(read('src/game/beastArenaEngine.ts'), /enterArenaCompetition/);
  assert.doesNotMatch(read('src/game/beastLabEngine.ts'), /runBeastBout|BeastBoutResult/);

  const citadelSrc = read('src/components/CitadelScene3D.tsx');
  assert.doesNotMatch(citadelSrc, /citadel-action-skirmish/);
  assert.doesNotMatch(citadelSrc, /citadel-action-strike/);

  const citadelSimSrc = read('src/components/citadel3d/citadelSimulation.ts');
  assert.doesNotMatch(citadelSimSrc, /triggerSovereignStrike|toggleSkirmish|skirmishActive/);

  const world3dSrc = read('src/components/ImperiumWorld3DView.tsx');
  assert.doesNotMatch(world3dSrc, /world3d-sovereign-attack/);
  assert.doesNotMatch(world3dSrc, /world3d-arena-clash/);
  assert.doesNotMatch(
    read('src/components/world3d/worldSimulators.ts'),
    /triggerSkirmish|FrontierSkirmishPhase/,
  );

  // Doctrine & prompt purity across code, server, and docs
  const filesToScan = [
    'server.ts',
    'DOCUMENTATION.md',
    'README.md',
    'src/game/data.ts',
    'src/game/religionEngine.ts',
    'src/game/audienceEngine.ts',
    'src/game/polityEngine.ts',
    ...fs
      .readdirSync(path.join(root, 'docs'))
      .filter((f) => f.endsWith('.md'))
      .map((f) => path.join('docs', f)),
  ];

  for (const rel of filesToScan) {
    const content = read(rel);
    assert.doesNotMatch(
      content,
      /closes the ledger and bows/i,
      `${rel} must not subordinate Markus Vellus ("closes the ledger and bows")`
    );
    assert.doesNotMatch(
      content,
      /Dissolve Both Vellus's Cabal/i,
      `${rel} must not contain legacy choice to dissolve Vellus's cabal`
    );
    assert.doesNotMatch(
      content,
      /You serve \$\{playerName\} loyally/i,
      `${rel} must not prompt Markus as a loyal subordinate`
    );
  }
}],
  ['red-team: getCharacterPortrait resolves every character kind & variant to existing ASSET_PATHS files on disk', () => {
  const validUrls = new Set<string>(Object.values(ASSET_PATHS));
  const check = (kind: CharacterPortraitKind, opts?: Parameters<typeof getCharacterPortrait>[1]) => {
    const url = getCharacterPortrait(kind, opts);
    assert.ok(validUrls.has(url), `Portrait for ${kind} (${JSON.stringify(opts)}) not in ASSET_PATHS: ${url}`);
    const diskPath = path.join(process.cwd(), url.replace(/^\//, ''));
    assert.ok(fs.existsSync(diskPath), `Missing portrait file on disk: ${diskPath}`);
    assert.ok(fs.statSync(diskPath).size > 0, `Empty portrait file on disk: ${diskPath}`);
    return url;
  };

  const kinds: CharacterPortraitKind[] = [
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
  for (const k of kinds) {
    check(k);
  }
  check('player', { gender: 'male' });
  check('player', { gender: 'female' });
  check('spouse', { gender: 'male' });
  check('spouse', { gender: 'female' });
  check('heir', { gender: 'male' });
  check('heir', { gender: 'female' });
  check('heir', { doctrineFocus: 'Martial' });
  check('heir', { doctrineFocus: 'Jurisprudence', gender: 'male' });
  check('heir', { madchen: true });
  for (const c of ['markus', 'sentinel', 'justiciar', 'logician']) {
    check('companion', { companionId: c });
  }
  for (const s of ['Arena Lion', 'Molossian Hound', 'Shadow Panther', 'Dire Wolf']) {
    check('beast', { species: s });
  }
  for (const arch of ['proctor', 'barbarian_warlord', 'regulator', 'murmillo']) {
    check('enemy', { archetype: arch });
  }
}],
  ['Red-Team Regression: PolityView does not expose non-AP Start Street Brawl instant combat', () => {
  const politySrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/PolityView.tsx'),
    'utf8',
  );
  assert.equal(
    politySrc.includes("onInteractCitizen(selectedAgent.id, 'brawl')") ||
      politySrc.includes('>Start Street Brawl<'),
    false,
    'PolityView must route street brawls through AP 3D combat rather than an instant non-AP brawl button',
  );
}],
  ['Red-Team Regression: PolityView stage-gates WunderwaffenPanel and Zersetz Rival via canPerformStageGatedAction', () => {
  const politySrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/PolityView.tsx'),
    'utf8',
  );
  assert.equal(
    politySrc.includes("canPerformAction(campaign, 'develop_wonder_weapon').allowed"),
    false,
    'WunderwaffenPanel must use canPerformStageGatedAction(..., "wunderwaffen") instead of bare canPerformAction',
  );
  assert.equal(
    politySrc.includes("canPerformAction(campaign, 'zersetzung').allowed"),
    false,
    'canZersetzSpouseRival must use canPerformStageGatedAction(..., "zersetzung") instead of bare canPerformAction',
  );
}],
  ['Red-Team Regression: Markus takeover lock prevents chooseCompanion and getActiveCompanionDef downgrade', () => {
  const base = createInitialCampaign(PROFILE);
  const takenOver: CampaignState = {
    ...base,
    profile: { ...base.profile, companionId: 'markus' },
    markusAttention: {
      tier: 2,
      noticeCount: 0,
      lastTutorCycle: 1,
      seenLineIds: [],
      ...(base.markusAttention ?? {}),
      takenOver: true,
    },
  };

  const switched = chooseCompanion(takenOver, 'sentinel');
  assert.equal(
    switched.profile.companionId,
    'markus',
    'chooseCompanion must refuse changing companionId away from markus after Markus takeover',
  );

  const tampered: CampaignState = {
    ...takenOver,
    profile: { ...takenOver.profile, companionId: 'sentinel' },
  };
  assert.equal(
    getActiveCompanionDef(tampered).id,
    'markus',
    'getActiveCompanionDef must resolve to markus when markusAttention.takenOver is true',
  );
}],
  ['Red-Team Regression: unvetted tampered saves clamp office authority and block applyForDoctrinalOffice', () => {
  const base = createInitialCampaign(PROFILE);
  const tamperedPayload = {
    version: SAVE_SCHEMA_VERSION,
    savedAt: '2026-01-01T00:00:00.000Z',
    label: 'Unvetted Office Tamper',
    campaign: {
      ...base,
      vetting: { ...base.vetting, completed: false },
      currentOfficeId: 'imperator',
      unlockedOfficeIds: ['aspirans', 'imperator'],
    },
    combat: null,
    theater: 'polity',
    extraLaws: [],
  };
  const imported = parseImportedSaveJson(JSON.stringify(tamperedPayload));
  assert.equal(imported.ok, true, 'Expected tampered save payload to parse');
  assert.equal(
    imported.payload?.campaign.currentOfficeId,
    'aspirans',
    'parseImportedSaveJson must clamp currentOfficeId to aspirans before vetting completes',
  );
  assert.deepEqual(
    imported.payload?.campaign.unlockedOfficeIds,
    ['aspirans'],
    'parseImportedSaveJson must reset unlockedOfficeIds to ["aspirans"] before vetting completes',
  );

  const unvettedWithUnlock: CampaignState = {
    ...base,
    vetting: { ...base.vetting, completed: false },
    currentOfficeId: 'aspirans',
    unlockedOfficeIds: ['aspirans', 'imperator'],
  };
  const officeSwitch = applyForDoctrinalOffice(
    unvettedWithUnlock,
    'imperator',
    'I swear uncoerced loyalty to Lex Atlantis.'
  );
  assert.equal(
    officeSwitch.approved,
    false,
    'applyForDoctrinalOffice must block switching to non-aspirans office before vetting completes',
  );
}],
  ['Red-Team Regression: unvetted tampered saves must strip activeAuthorityGrant and block grant-based war actions', () => {
  const base = createInitialCampaign(PROFILE);
  const tamperedPayload = {
    version: SAVE_SCHEMA_VERSION,
    savedAt: '2026-01-01T00:00:00.000Z',
    label: 'Unvetted Authority Grant Tamper',
    campaign: {
      ...base,
      vetting: { ...base.vetting, completed: false },
      currentOfficeId: 'aspirans',
      unlockedOfficeIds: ['aspirans'],
      assignedMission: {
        id: 'tamper_m1',
        issuer: 'imperator',
        issuerName: 'The Imperator',
        designation: 'X-1',
        title: 'Tamper Mandate',
        postLocation: 'War Table',
        threat: { score: 10, level: 'watch', causes: [] },
        brief: 'Tamper brief',
        objectives: [],
        constraints: [],
        deadlineCycle: 99,
        assignedCycle: 1,
        rewardDinarii: 100,
        penaltyOpposition: 0,
        status: 'accepted',
        requiredAuthorityOffice: 'imperator',
      },
      activeAuthorityGrant: {
        officeId: 'imperator',
        grantedBy: 'imperator',
        missionId: 'tamper_m1',
        expiresCycle: 99,
      },
    },
    combat: null,
    theater: 'polity',
    extraLaws: [],
  };

  const imported = parseImportedSaveJson(JSON.stringify(tamperedPayload));
  assert.equal(imported.ok, true, 'Expected tampered save payload to parse');
  const loaded = imported.payload!.campaign;
  assert.equal(
    loaded.activeAuthorityGrant,
    null,
    'normalizeCampaign must clear activeAuthorityGrant before Trial of Spirit completes',
  );
  assert.equal(
    canPerformAction(loaded, 'declare_war').allowed,
    false,
    'unvetted loaded save must not authorize declare_war via tampered activeAuthorityGrant',
  );
  const neutralNation = loaded.nations.find((n) => n.stance === 'neutral');
  assert.ok(neutralNation, 'Expected a neutral nation in initial nations');
  assert.equal(neutralNation.stance, 'neutral');
  const afterWar = declareWar(loaded, neutralNation.id);
  assert.equal(
    afterWar.nations.find((n) => n.id === neutralNation.id)?.stance,
    'neutral',
    'unvetted loaded save must not declare war via tampered activeAuthorityGrant',
  );
}],
  ['red-team: switching to a lower office cannot demote stage or erase an active battle', () => {
  const magistrate: CampaignState = {
    ...makeCitizenCampaign(),
    currentOfficeId: 'vetting_agent',
    unlockedOfficeIds: ['aspirans', 'civis', 'vetting_agent'],
  };
  assert.equal(deriveProgressionStage(magistrate), 'magistrate');

  // Re-assuming Civis does not un-earn the magistracy or mid-battle siege.
  const demoted: CampaignState = { ...magistrate, currentOfficeId: 'civis' };
  assert.equal(
    deriveProgressionStage(demoted),
    'magistrate',
    'a previously held Rank 2 office keeps the stage earned'
  );

  const siege = createCombatEncounter(demoted.nations[0], 'siege', magistrate);
  const imported = parseImportedSaveJson(
    JSON.stringify({
      version: SAVE_SCHEMA_VERSION,
      savedAt: '2026-01-01T00:00:00.000Z',
      label: 'Mid-battle seat switch',
      campaign: demoted,
      combat: siege,
      theater: 'combat',
      extraLaws: [],
    })
  );
  assert.equal(imported.ok, true);
  assert.equal(imported.payload?.campaign.progressionStage, 'magistrate');
  assert.equal(imported.payload?.combat?.missionType, 'siege');
  assert.equal(imported.payload?.theater, 'combat');
}],
  ['red-team: a completed vetting flag without the duel and inquiries resets to vetting', () => {
  const base = createInitialCampaign(PROFILE);
  const forged: CampaignState = {
    ...base,
    vetting: { ...base.vetting, completed: true, duelWon: false, passedInquiryIds: [] },
    currentOfficeId: 'imperator',
    unlockedOfficeIds: ['aspirans', 'civis', 'imperator'],
  };
  const imported = parseImportedSaveJson(
    JSON.stringify({
      version: SAVE_SCHEMA_VERSION,
      savedAt: '2026-01-01T00:00:00.000Z',
      label: 'Forged citizenship',
      campaign: forged,
      combat: null,
      theater: 'polity',
      extraLaws: [],
    })
  );
  assert.equal(imported.ok, true);
  assert.equal(imported.payload?.campaign.vetting.completed, false);
  assert.equal(imported.payload?.campaign.currentOfficeId, 'aspirans');
  assert.equal(deriveProgressionStage(imported.payload!.campaign), 'vetting');

  // A duel win alone is not citizenship: all four inquiries must be passed too.
  const duelOnly: CampaignState = {
    ...forged,
    vetting: { ...base.vetting, completed: true, duelWon: true, passedInquiryIds: [] },
  };
  const importedDuelOnly = parseImportedSaveJson(
    JSON.stringify({
      version: SAVE_SCHEMA_VERSION,
      savedAt: '2026-01-01T00:00:00.000Z',
      label: 'Duel without inquiries',
      campaign: duelOnly,
      combat: null,
      theater: 'polity',
      extraLaws: [],
    })
  );
  assert.equal(importedDuelOnly.payload?.campaign.vetting.completed, false);
}],
  ['red-team: combat payloads with an unknown mission type are rejected', () => {
  const magistrate: CampaignState = {
    ...makeCitizenCampaign(),
    currentOfficeId: 'vetting_agent',
    unlockedOfficeIds: ['aspirans', 'civis', 'vetting_agent'],
  };
  const bogus = {
    ...createCombatEncounter(magistrate.nations[0], 'brawl', magistrate),
    missionType: 'bogus_mission',
  };
  const imported = parseImportedSaveJson(
    JSON.stringify({
      version: SAVE_SCHEMA_VERSION,
      savedAt: '2026-01-01T00:00:00.000Z',
      label: 'Unknown mission',
      campaign: magistrate,
      combat: bogus,
      theater: 'combat',
      extraLaws: [],
    })
  );
  assert.equal(imported.ok, true);
  assert.equal(imported.payload?.combat, null, 'unknown mission types must not load');
  assert.notEqual(imported.payload?.theater, 'combat');
}],
  ['Red-Team Regression: citizen-stage tampered saves must strip stage-disallowed siege combat and combat theater', () => {
  const citizenCampaign = makeCitizenCampaign();
  assert.equal(
    canLaunchCombatMission(citizenCampaign, 'siege').allowed,
    false,
    'precondition: citizen stage must not be allowed to launch siege combat',
  );

  const tamperedPayload = {
    version: SAVE_SCHEMA_VERSION,
    savedAt: '2026-01-01T00:00:00.000Z',
    label: 'Citizen Siege Combat Tamper',
    campaign: citizenCampaign,
    combat: createCombatEncounter(citizenCampaign.nations[0], 'siege', citizenCampaign),
    theater: 'combat',
    extraLaws: [],
  };

  const imported = parseImportedSaveJson(JSON.stringify(tamperedPayload));
  assert.equal(imported.ok, true, 'Expected tampered citizen save payload to parse');
  assert.equal(
    imported.payload?.combat?.missionType ?? null,
    null,
    'parseImportedSaveJson must strip siege combat on a citizen-stage save',
  );
  assert.notEqual(
    imported.payload?.theater,
    'combat',
    'parseImportedSaveJson must clamp theater away from combat when disallowed combat is stripped',
  );
}],
  ['Red-Team Regression: Markus takeover lock blocks endCompanionship and companion_exile', () => {
  const base = createInitialCampaign(PROFILE);
  const takenOver: CampaignState = {
    ...base,
    profile: { ...base.profile, companionId: 'markus' },
    markusTakeover: { cycle: 2, previousCompanionId: 'sentinel' },
    markusAttention: {
      tier: 3,
      noticeCount: 0,
      lastTutorCycle: 1,
      seenLineIds: [],
      ...(base.markusAttention ?? {}),
      takenOver: true,
    },
  };

  const severed = endCompanionship(takenOver, 'player');
  assert.equal(
    severed.companionEnded,
    false,
    'endCompanionship must refuse severing the bond once Markus Vellus has taken over',
  );

  let fought = takenOver;
  for (let i = 0; i < 5; i++) {
    fought = fightWithCompanion(fought);
  }
  assert.equal(
    fought.companionEnded,
    false,
    'repeated fightWithCompanion must not end companionship after Markus takeover',
  );
  assert.notEqual(
    fought.endingReached,
    'companion_exile',
    'repeated fightWithCompanion must never drive takenOver campaign into companion_exile',
  );
}],
];

















test('redTeamOverhaul.test.ts — 17 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'redTeamOverhaul.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
