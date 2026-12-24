// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import { INITIAL_NATIONS } from './data';
import { VETTING_INQUIRIES } from './polityEngine';
import {
  applyArchitectProposal,
  diagnoseCampaignState,
  normalizeArchitectProposal,
  repairCampaignAnomalies,
  triggerInstalledFeature,
  uninstallInstalledFeature,
} from './worldArchitect';
import type { CampaignState } from './types';

const PROFILE = {
  name: 'Valeria Corvus',
  gender: 'female' as const,
  roleId: 'inquisitor' as const,
  companionId: 'sentinel' as const,
  sigilId: 'eclipse' as const,
  traitIds: ['ascetic_jurist' as const, 'silver_tongued' as const],
};

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['Autonomous Architect applies user-permitted rewrite with new AI agent, playable feature, relic, and lore', () => {
  let state = createInitialCampaign(PROFILE);
  const initialAgentCount = state.autonomousAgents.length;

  const proposal = normalizeArchitectProposal({
    proposalTitle: 'Lex Aetheris Expansion',
    clauseRef: '§17.4 Lex Evolutionis',
    rationale: 'Adds an autonomous Aether specialist and an overclock sanctuary decree.',
    riskLevel: 'Moderate',
    proposedTheme: 'cyber_cyan',
    newAgent: {
      name: 'Nyx-Synthetica',
      designation: 'ARC-12',
      role: 'legifer',
      officeTitle: 'Sanctuary Architect',
      location: 'Sanctuarium Aetheris',
      currentActivity: 'Tuning subterranean plasma conduits.',
      missionTitle: 'Stabilize Mediterranean Aether Grid',
      missionSummary: 'Secures high-yield compute energy.',
      targetNationId: 'mediterranean',
    },
    newFeature: {
      title: 'Aether Grid Overclock',
      clauseRef: '§17.4',
      description: 'Routes bonus Aether Cores and Promethium directly into Data Sanctuaries.',
      actionLabel: 'Overclock Grid',
      effectType: 'sanctuary_overclock',
      magnitude: 8,
      dinariiCost: 30,
    },
    newMarketItem: {
      name: 'Cyber-Roman Aegis Crest',
      slot: 'relic',
      rarity: 'relic',
      description: 'Holographic crest boosting defense.',
      priceDinarii: 180,
      attackBonus: 3,
      armorBonus: 5,
      hpBonus: 18,
    },
    newCulturae: {
      title: 'The Architect’s Charter',
      latinSubtitle: 'Vol. XVII · Novus Ordo',
      summary: 'A new autonomous agent and overclock protocol joined the Imperium.',
      fullLoreExplanation: 'Ratified with explicit sovereign permission.',
    },
  });

  const applied = applyArchitectProposal(state, proposal);
  state = applied.state;

  // Replaying the same ratified proposal is a no-op (no second agent/relic/lore).
  const replay = applyArchitectProposal(state, proposal);
  assert.equal(replay.state, state, 'the ratified state is unchanged');
  assert.match(replay.summary, /already ratified/);
  assert.equal(replay.state.autonomousAgents.length, initialAgentCount + 1);

  assert.equal(state.autonomousAgents.length, initialAgentCount + 1);
  assert.equal(state.autonomousAgents[0].name, 'Nyx-Synthetica');
  assert.equal(state.installedFeatures?.length, 1);
  assert.equal(state.visualTheme, 'cyber_cyan');
  assert.ok(state.marketListings.some((m) => m.item.name === 'Cyber-Roman Aegis Crest'));
  assert.ok(state.culturaeEntries.some((c) => c.title === 'The Architect’s Charter'));

  // Trigger the newly installed playable feature
  const prevCores = state.resources.aetherCores;
  const trig = triggerInstalledFeature(state, state.installedFeatures![0].id);
  assert.equal(trig.ok, true);
  assert.ok(trig.state.resources.aetherCores > prevCores);

  // Uninstall / rollback cleanly
  const rolledBack = uninstallInstalledFeature(trig.state, state.installedFeatures![0].id);
  assert.equal(rolledBack.installedFeatures?.length, 0);
}],
  ['the Architect sanitizer preserves all ten campaign theaters', () => {
  assert.equal(INITIAL_NATIONS.length, 10, 'the campaign map seeds ten theaters');
  for (const nation of INITIAL_NATIONS) {
    const proposal = normalizeArchitectProposal({
      proposalTitle: 'Theater Expansion',
      newAgent: { name: 'Theater Envoy', targetNationId: nation.id },
    });
    assert.equal(proposal.newAgent?.targetNationId, nation.id, `${nation.id} must survive sanitization`);
  }

  const unknown = normalizeArchitectProposal({
    proposalTitle: 'Unknown Theater',
    newAgent: { name: 'Lost Envoy', targetNationId: 'not_a_theater' },
  });
  assert.equal(unknown.newAgent?.targetNationId, 'europa', 'unknown ids still fall back to Europa');
}],
  ['Dynamic Bug-Fixing Auditor detects and repairs broken state anomalies cleanly', () => {
  const base = createInitialCampaign(PROFILE);
  const broken = {
    ...base,
    dinarii: -250,
    dominance: 145,
    ethicalScore: -180,
    activePetId: 'pet_nonexistent',
    dynasty: { ...base.dynasty, spouseAgentId: 'ghost_agent', spouseName: 'Ghost' },
  };

  const found = diagnoseCampaignState(broken);
  assert.ok(found.length >= 4, 'Detects treasury, dominance, ethics, pet, and spouse anomalies');

  const repaired = repairCampaignAnomalies(broken);
  assert.equal(repaired.fixedCount, found.length);
  assert.equal(repaired.state.dinarii, 100);
  assert.equal(repaired.state.dominance, 100);
  assert.equal(repaired.state.ethicalScore, -100);
  assert.equal(repaired.state.dynasty.spouseAgentId, null);
  assert.equal(diagnoseCampaignState(repaired.state).length, 0);
}],
  ['corrupted installed features cannot inject NaN or spend freely on unknown effects', () => {
  const base = createInitialCampaign(PROFILE);
  const corrupted: CampaignState = {
    ...base,
    dinarii: 1000,
    installedFeatures: [
      {
        id: 'feat_corrupt',
        title: 'Corrupt Dividend',
        clauseRef: '§17.1',
        description: 'A corrupted feature record.',
        actionLabel: 'Invoke',
        effectType: 'treasury_dividend',
        magnitude: Number.NaN,
        dinariiCost: 10,
        enabled: true,
        lastUsedCycle: Number.NaN,
        installedCycle: 1,
      },
    ],
  };
  const triggered = triggerInstalledFeature(corrupted, 'feat_corrupt');
  assert.equal(triggered.ok, true, triggered.message);
  assert.ok(Number.isFinite(triggered.state.dinarii), 'treasury remains finite');
  assert.equal(triggered.state.dinarii, 990, 'only the sanitized cost is charged');

  const unknown: CampaignState = {
    ...base,
    dinarii: 1000,
    installedFeatures: [
      {
        id: 'feat_unknown',
        title: 'Unknown Effect',
        clauseRef: '§17.1',
        description: 'A feature id the engine does not know.',
        actionLabel: 'Invoke',
        effectType: 'bogus' as never,
        magnitude: 8,
        dinariiCost: 40,
        enabled: true,
        lastUsedCycle: 0,
        installedCycle: 1,
      },
    ],
  };
  const refused = triggerInstalledFeature(unknown, 'feat_unknown');
  assert.equal(refused.ok, false);
  assert.equal(refused.state, unknown, 'nothing is spent on an unknown effect');
  assert.equal(refused.state.dinarii, 1000);
}],
  ['the auditor repairs State Security, faith/apotheosis, Markus, and asylum corruption', () => {
  const base = createInitialCampaign(PROFILE);
  const corrupted: CampaignState = {
    ...base,
    stateControl: Number.NaN,
    faithLevel: -5,
    imperatorGod: true,
    apotheosis: { divusProclaimed: true, stage: 4 },
    endingReached: 'sovereign_leviathan',
    profile: { ...base.profile, companionId: 'sentinel' },
    markusAttention: {
      tier: 2,
      noticeCount: 1,
      lastTutorCycle: 1,
      seenLineIds: [],
      takenOver: true,
    },
    installedFeatures: [
      {
        id: 'feat_bad',
        title: 'Bad Numbers',
        clauseRef: '§17.1',
        description: 'Corrupted numbers.',
        actionLabel: 'Invoke',
        effectType: 'treasury_dividend',
        magnitude: Number.NaN,
        dinariiCost: Number.NaN,
        enabled: true,
        lastUsedCycle: Number.NaN,
        installedCycle: 1,
      },
    ],
    asylumInmates: [
      {
        id: 'inmate_bad',
        name: 'Corrupt Inmate',
        originKind: 'citizen',
        originId: 'agent_bad',
        psyche: Number.NaN,
        disorder: 'Mental breakdown',
        criminalRecord: -40,
        institutionalized: true,
        enslaved: false,
        tortured: false,
        committedCycle: 1,
      },
    ],
  };

  const found = diagnoseCampaignState(corrupted);
  for (const id of [
    'anom_state_control',
    'anom_faith_level',
    'anom_faith_coherence',
    'anom_apotheosis_coherence',
    'anom_markus_companion',
    'anom_feature_numbers',
    'anom_asylum_numbers',
  ]) {
    assert.ok(found.some((a) => a.id === id), `missing anomaly ${id}`);
  }

  const repaired = repairCampaignAnomalies(corrupted);
  assert.equal(repaired.state.stateControl, 0);
  assert.equal(repaired.state.faithLevel, 80, 'Divus restores its 80-faith floor');
  assert.equal(repaired.state.religionDeclared, true);
  assert.equal(repaired.state.imperatorGod, true);
  assert.equal(repaired.state.endingReached, 'apotheosis_divus');
  assert.equal(repaired.state.profile.companionId, 'markus');
  assert.ok(Number.isFinite(repaired.state.installedFeatures![0].magnitude));
  assert.ok(Number.isFinite(repaired.state.installedFeatures![0].dinariiCost));
  assert.ok(Number.isFinite(repaired.state.installedFeatures![0].lastUsedCycle));
  assert.ok(Number.isFinite(repaired.state.asylumInmates[0].psyche));
  assert.ok(Number.isFinite(repaired.state.asylumInmates[0].criminalRecord));
  assert.equal(diagnoseCampaignState(repaired.state).length, 0, 'the repaired state is clean');
}],
  ['a won duel with an empty or fabricated inquiry docket never seals citizenship', () => {
  const base = createInitialCampaign(PROFILE);
  const emptyDocket: CampaignState = {
    ...base,
    currentOfficeId: 'aspirans',
    vetting: { ...base.vetting, completed: false, duelWon: true, inquiries: [], passedInquiryIds: [] },
  };
  assert.equal(
    diagnoseCampaignState(emptyDocket).some((a) => a.id === 'anom_vetting_stuck'),
    false,
    '0 passed inquiries against an emptied docket is not completion'
  );
  const repairedEmpty = repairCampaignAnomalies(emptyDocket);
  assert.equal(repairedEmpty.state.vetting.completed, false, 'the empty docket cannot promote');
  assert.notEqual(repairedEmpty.state.currentOfficeId, 'civis');

  const fabricated: CampaignState = {
    ...base,
    currentOfficeId: 'aspirans',
    vetting: {
      ...base.vetting,
      completed: false,
      duelWon: true,
      // One forged inquiry missing the other three canonical pillars.
      inquiries: [{ ...(base.vetting.inquiries ?? [])[0], id: 'fake_1' }],
      passedInquiryIds: ['fake_1'],
    },
  };
  assert.equal(
    diagnoseCampaignState(fabricated).some((a) => a.id === 'anom_vetting_stuck'),
    false,
    'a fragmented docket cannot satisfy the canonical four pillars'
  );
  assert.equal(repairCampaignAnomalies(fabricated).state.vetting.completed, false);
}],
  ['a fully fabricated four-pillar docket with forged ids never seals citizenship', () => {
  const base = createInitialCampaign(PROFILE);
  // Four entries covering the four pillar *names* — but no canonical inquiry id.
  const forgedInquiries = VETTING_INQUIRIES.map((inquiry, index) => ({
    ...inquiry,
    id: `forged_inquiry_${index}`,
  }));
  const forged: CampaignState = {
    ...base,
    currentOfficeId: 'aspirans',
    vetting: {
      ...base.vetting,
      completed: false,
      duelWon: true,
      inquiries: forgedInquiries,
      passedInquiryIds: forgedInquiries.map((inquiry) => inquiry.id),
    },
  };
  assert.equal(
    diagnoseCampaignState(forged).some((a) => a.id === 'anom_vetting_stuck'),
    false,
    'a forged docket is not a genuine stuck completion'
  );
  const repaired = repairCampaignAnomalies(forged);
  assert.equal(repaired.state.vetting.completed, false, 'forged ids cannot promote');
  assert.equal(repaired.state.currentOfficeId, 'aspirans');
  assert.equal(repaired.state.unlockedOfficeIds.includes('civis'), false);
}],
  ['a genuine, fully passed docket is still finalized by the auditor', () => {
  const base = createInitialCampaign(PROFILE);
  const ready: CampaignState = {
    ...base,
    currentOfficeId: 'aspirans',
    vetting: {
      ...base.vetting,
      completed: false,
      duelWon: true,
      passedInquiryIds: (base.vetting.inquiries ?? []).map((inquiry) => inquiry.id),
    },
  };
  assert.ok(
    diagnoseCampaignState(ready).some((a) => a.id === 'anom_vetting_stuck'),
    'a genuinely stuck completion is still detected'
  );
  const repaired = repairCampaignAnomalies(ready);
  assert.equal(repaired.state.vetting.completed, true);
  assert.equal(repaired.state.currentOfficeId, 'civis');
  assert.ok(repaired.state.unlockedOfficeIds.includes('civis'));
}],
  ['the auditor dissolves orphaned battle allies and misbehavior incidents', () => {
  const base = createInitialCampaign(PROFILE);
  const broken = {
    ...base,
    activeAllySupport: {
      id: 'heir_gone',
      name: 'Ghost Heir',
      roleTag: 'Heir',
      source: 'Child' as const,
      attack: 12,
      maxHp: 40,
    },
    childMisbehavior: {
      childId: 'heir_gone',
      childName: 'Ghost Heir',
      severity: 2 as const,
      offense: 'vanished from the record',
      clauseRef: '§9.4 / §1.8',
    },
    imperialMandate: {
      childId: 'heir_gone',
      childName: 'Ghost Heir',
      punishment: 'tutor' as const,
      harshness: 2 as const,
      clauseRef: '§1.8 Disciplina',
      description: 'A mandate against a child who no longer exists.',
    },
  };

  const found = diagnoseCampaignState(broken);
  assert.ok(found.some((a) => a.id === 'anom_ally_ref'), 'stale battle ally is detected');
  assert.ok(found.some((a) => a.id === 'anom_misbehavior_ref'), 'orphaned misbehavior is detected');

  const repaired = repairCampaignAnomalies(broken);
  assert.equal(repaired.state.activeAllySupport, null, 'the stale ally pledge is cleared');
  assert.equal(repaired.state.childMisbehavior, null, 'the orphaned incident dissolves');
  assert.equal(repaired.state.imperialMandate, null, 'the orphaned mandate dissolves');
  assert.equal(diagnoseCampaignState(repaired.state).length, 0);
}],
];









test('worldArchitect.test.ts — 9 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'worldArchitect.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
