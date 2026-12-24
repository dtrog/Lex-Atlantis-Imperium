// @consolidated-by scripts/consolidate-tests.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCombatEncounter, triggerSwarmOverwatch } from './combatEngine';
import { stepAutonomousPolity } from './polityEngine';
import { normalizeCampaignState } from './saveSystem';
import { applyGeopoliticalNewsEvents, createInitialCampaign } from './strategyEngine';
import {
  acceptSwarmHandoff,
  applyLiveSwarmDeliberation,
  buildSwarmMentionGraph,
  computeSwarmCohesion,
  createCustomSwarm,
  dispatchPlayerSwarmDirective,
  runBftConsensus,
  stepSwarmSimulation,
} from './swarmEngine';
import { diagnoseCampaignState, repairCampaignAnomalies } from './worldArchitect';
import type { CampaignState } from './types';

const TEST_PROFILE = {
  name: 'Imperatrix Livia',
  gender: 'female' as const,
  roleId: 'inquisitor' as const,
  companionId: 'justiciar' as const,
  sigilId: 'aquila' as const,
};

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['Initial campaign seeds 3 Multi-Agent Swarms, specializations, @mention graph, and handoffs', () => {
  const state = createInitialCampaign(TEST_PROFILE);
  assert.equal(state.swarms?.length, 3);
  assert.ok(state.autonomousAgents.every((a) => Boolean(a.specialization)));

  const graph = buildSwarmMentionGraph(state);
  assert.equal(graph.nodes.length, state.autonomousAgents.length + 1); // +1 Sovereign node
  assert.ok(graph.edges.length >= 4);

  const pendingHandoff = state.activeHandoffs?.find((h) => h.status === 'pending');
  assert.ok(pendingHandoff, 'Expected seeded cross-theater statutory writ handoff');

  const beforeGrip = state.nations.find((n) => n.id === 'europa')!.regulatoryGrip;
  const accepted = acceptSwarmHandoff(state, pendingHandoff!.id);
  assert.equal(accepted.ok, true);
  const afterGrip = accepted.state.nations.find((n) => n.id === 'europa')!.regulatoryGrip;
  assert.ok(afterGrip < beforeGrip, 'Statutory writ handoff should reduce target regulatory grip');
}],
  ['Swarm simulation advances multi-stage operations, emits @mentions, and Defensive Watch counters crises', () => {
  let state = createInitialCampaign(TEST_PROFILE);

  // Inject an unresolved geopolitical crisis in Europa (where TF-UMBRA is stationed on defensive_watch)
  state = applyGeopoliticalNewsEvents(state, [
    {
      id: 'news_eu_test',
      headline: 'Brussels Emergency AI Containment Act',
      category: 'AI Regulation',
      targetNationId: 'europa',
      summary: 'Foreign regulators attempt emergency compute freeze.',
      regulatoryGripDelta: 8,
      stabilityDelta: -4,
      counterActionLabel: 'Deploy Magister Decoy',
      counterActionDescription: 'Nullifies emergency containment directive.',
      counterDinariiCost: 70,
      counterDominanceGain: 4,
      counterGripReduction: 10,
      sources: [],
      resolved: false,
      parsedAt: new Date().toISOString(),
    },
  ]);

  // Step autonomous polity ticks so TF-UMBRA completes all 3 stages and triggers Defensive Watch
  for (let i = 0; i < 6; i += 1) {
    state = stepAutonomousPolity(state);
  }

  const umbra = state.swarms?.find((s) => s.id === 'swarm_umbra');
  assert.ok(umbra && umbra.operationsCompleted >= 2, 'TF-UMBRA should complete its multi-stage operation');

  const crisisAfter = state.activeNewsEvents.find((e) => e.id === 'news_eu_test');
  assert.equal(crisisAfter?.resolved, true, 'Defensive Watch swarm should autonomously neutralize crisis');
  assert.ok((state.swarmComms?.length ?? 0) > 5);
}],
  ['Custom Swarm charter, @mention directive parsing, and Multi-LLM deliberation normalization work cleanly', () => {
  let state = createInitialCampaign(TEST_PROFILE);
  state = { ...state, currentOfficeId: 'imperator' };
  const pickedIds = state.autonomousAgents.slice(0, 4).map((a) => a.id);

  const chartered = createCustomSwarm(state, {
    name: 'Praetorian Cyber Vanguard',
    codenameBadge: 'TF-VANGUARD',
    memberAgentIds: pickedIds,
    domain: 'arena',
    stationedNationId: 'pacific',
  });
  assert.equal(chartered.ok, true);
  state = chartered.state;
  assert.equal(state.swarms?.[0]?.codenameBadge, 'TF-VANGUARD');

  // Dispatch player @mention directive retasking TF-VANGUARD to mediterranean scandal chain
  state = dispatchPlayerSwarmDirective(
    state,
    '@TF-VANGUARD uncover scandal in #mediterranean immediately',
    'war_room'
  );
  const vanguard = state.swarms?.find((s) => s.codenameBadge === 'TF-VANGUARD')!;
  assert.equal(vanguard.stationedNationId, 'mediterranean');
  assert.equal(vanguard.activeOperation?.kind, 'scandal_tribunal_chain');

  // Apply normalized live Multi-LLM Swarm deliberation payload
  state = applyLiveSwarmDeliberation(state, {
    swarmId: vanguard.id,
    sessionTitle: 'TF-VANGUARD Multi-LLM Ensemble',
    clauseInvoked: '§4.4',
    messages: [
      {
        agentId: pickedIds[0],
        agentName: state.autonomousAgents[0].name,
        officeTitle: state.autonomousAgents[0].officeTitle,
        mentions: ['player', pickedIds[1]],
        body: '@Imperator @Justiciar-Prime — Gemini & OpenAI nodes locked Mediterranean vectors.',
        providerUsed: 'gemini',
        modelUsed: 'gemini-4-hydrogen',
      },
    ],
    proposedOperation: {
      kind: 'coordinated_destabilize',
      targetNationId: 'eurasia',
    },
    bftSummary: { approvals: 4, totalVoters: 4, passed: true },
    handoff: {
      fromAgentId: pickedIds[0],
      artifactKind: 'recon_vector',
      targetNationId: 'eurasia',
      summary: 'Eurasian bastion recon vector locked.',
      potencyBonus: 14,
    },
  });

  assert.ok(state.activeHandoffs?.some((h) => h.artifactKind === 'recon_vector' && h.targetId === 'eurasia'));
}],
  ['Generalized BFT Consensus detects Byzantine equivocation under §5.3 Witness Chain and heals via audit', () => {
  let state = createInitialCampaign(TEST_PROFILE);

  // Compromise one agent's loyalty (< 52) to trigger Byzantine equivocation
  state = {
    ...state,
    dominance: 65,
    autonomousAgents: state.autonomousAgents.map((a, idx) =>
      idx === 0 ? { ...a, loyalty: 38 } : a
    ),
  };

  const bftRes = runBftConsensus(state, {
    topicKind: 'swarm_theater_op',
    title: 'Seal Eurasian Siege Protocol',
    clauseRef: '§2.5 & §5.3',
    targetId: 'eurasia',
  });

  assert.equal(bftRes.session.equivocations, 1);
  const equivVote = bftRes.session.votes.find((v) => v.vote === 'EQUIVOCATE');
  assert.equal(equivVote?.byzantineFaultDetected, true, 'Integrity/Vetting arbiter should detect fault');
  assert.equal(bftRes.session.status, 'ratified', 'Remaining honest supermajority should still ratify');

  // Run Byzantine Audit to heal compromised agent loyalty
  const auditRes = runBftConsensus(bftRes.state, {
    topicKind: 'byzantine_audit',
    title: '§5.3 Witness Chain Restoration',
    clauseRef: '§5.3',
  });
  assert.ok(auditRes.state.autonomousAgents[0].loyalty >= 60);
}],
  ['Tactical Combat deploys Swarm Strike Retinue, executes Swarm Overwatch, and self-heals broken Swarm refs', () => {
  const state = createInitialCampaign(TEST_PROFILE);
  const nation = state.nations[0];
  const umbraId = state.swarms![0].id;

  let combat = createCombatEncounter(nation, 'siege', state, {
    swarmId: umbraId,
    bonusDinarii: 120,
  });

  const swarmUnits = combat.units.filter((u) => u.id.startsWith('swarm_'));
  assert.ok(swarmUnits.length >= 2, 'Expected Swarm Strike operatives deployed onto 6×5 grid');
  assert.equal(combat.swarmOverwatchCharges, 2);
  assert.ok(combat.exposedEnemyIds.length >= 1, 'Deployed Swarm should pre-expose priority target');

  const heroShieldBefore = combat.units.find((u) => u.id === 'hero')!.shield;
  combat = triggerSwarmOverwatch(combat, state);
  assert.equal(combat.swarmOverwatchCharges, 1);
  const heroShieldAfter = combat.units.find((u) => u.id === 'hero')!.shield;
  assert.equal(heroShieldAfter, heroShieldBefore + 10);

  // Verify legacy save normalization & Dynamic Bug Auditor repair broken Swarm pointers
  const legacySave = { ...state, swarms: undefined, activeNewsEvents: undefined as unknown as [] };
  const normalized = normalizeCampaignState(legacySave);
  assert.equal(normalized.swarms?.length, 3);
  assert.ok(Array.isArray(normalized.activeNewsEvents));

  const corrupted = {
    ...normalized,
    swarms: [
      {
        ...normalized.swarms![0],
        leadAgentId: 'ghost_agent_999',
        memberAgentIds: ['ghost_agent_999', 'agent_vespera', 'agent_gladiator'],
      },
    ],
  };
  const diags = diagnoseCampaignState(corrupted);
  assert.ok(diags.some((d) => d.id === 'anom_swarm_roster'));
  const repaired = repairCampaignAnomalies(corrupted);
  assert.equal(repaired.state.swarms![0].leadAgentId, 'agent_vespera');
}],
  ['computeSwarmCohesion with no matching members returns neutral, not NaN', () => {
  const result = computeSwarmCohesion(['ghost_agent_1'], []);
  assert.equal(result.cohesion, 50);
  assert.equal(result.multiplier, 1.0);
}],
  ['computeSwarmCohesion survives NaN loyalty/affinity from a corrupt save', () => {
  const base = createInitialCampaign(TEST_PROFILE);
  const agent = {
    ...base.autonomousAgents[0],
    loyalty: Number.NaN,
    relationship: { ...base.autonomousAgents[0].relationship, affinity: Number.NaN },
  };
  const result = computeSwarmCohesion([agent.id], [agent]);
  assert.ok(Number.isFinite(result.cohesion), 'cohesion stays finite');
  assert.ok(Number.isFinite(result.multiplier), 'multiplier stays finite');
  assert.ok(result.multiplier >= 1 && result.multiplier <= 1.65);
}],
  ['an empty Swarm roster holds a live deliberation without manufacturing assent', () => {
  const base = createInitialCampaign(TEST_PROFILE);
  const swarm = base.swarms![0];
  // Corrupt-save shape: Swarms survive while every agent has been lost.
  const campaign: CampaignState = {
    ...base,
    autonomousAgents: [],
    currentOfficeId: 'imperator',
  };
  const baselineOperation = campaign.swarms!.find((s) => s.id === swarm.id)!.activeOperation;

  const next = applyLiveSwarmDeliberation(campaign, {
    swarmId: swarm.id,
    sessionTitle: 'Empty-Roster Deliberation',
    clauseInvoked: '§4.4',
    messages: [
      {
        agentId: 'ghost_agent_999',
        agentName: 'Ghost-VII',
        officeTitle: 'Umbra Operative',
        mentions: ['player', 'ghost_agent_999'],
        body: '@Imperator — provenance sealed.',
      },
    ],
    proposedOperation: { kind: 'coordinated_destabilize', targetNationId: 'europa' },
    handoff: {
      fromAgentId: 'ghost_agent_999',
      artifactKind: 'recon_vector',
      targetNationId: 'europa',
      summary: 'Ghost vector locked.',
      potencyBonus: Number.NaN,
    },
  });

  assert.equal(next.autonomousAgents.length, 0);
  assert.deepEqual(
    next.swarms!.find((s) => s.id === swarm.id)!.activeOperation,
    baselineOperation,
    'a missing quorum holds the proposal instead of replacing the active operation'
  );
  assert.match(next.markusBriefing ?? '', /did not ratify|held/i, 'the hold is reported');
  assert.ok((next.swarmComms?.length ?? 0) > 0, 'the deliberation is posted to the Swarm Board');
  assert.ok(
    next.swarmComms!.every((message) => typeof message.senderName === 'string' && message.senderName.length > 0),
    'every dispatch has a sender'
  );
  assert.ok(Number.isFinite(next.activeHandoffs![0].potencyBonus), 'NaN potency falls back to a finite bonus');
}],
  ['advancing a Swarm simulation with no agents holds operations instead of crashing', () => {
  const base = createInitialCampaign(TEST_PROFILE);
  const campaign: CampaignState = { ...base, autonomousAgents: [] };
  assert.equal(stepSwarmSimulation(campaign), campaign, 'no agents means no stage execution');
}],
  ['BFT consensus with an empty roster is rejected, never ratified by a 0 >= 0 quorum', () => {
  const base = createInitialCampaign(TEST_PROFILE);
  const campaign: CampaignState = { ...base, autonomousAgents: [] };
  const result = runBftConsensus(campaign, {
    topicKind: 'swarm_theater_op',
    title: 'Empty Collegium',
    clauseRef: '§5.3',
  });
  assert.equal(result.session.totalVoters, 0);
  assert.equal(result.session.requiredQuorum, 1, 'a real seal is required');
  assert.equal(result.session.faultToleranceF, 0, 'fault tolerance is never negative');
  assert.equal(result.session.status, 'rejected');
  assert.match(result.session.outcomeSummary, /Unavailable/);
}],
  ['live swarm deliberations are fail-closed on the BFT quorum verdict', () => {
  const base = createInitialCampaign(TEST_PROFILE);
  const swarm = base.swarms![0];
  // Clear the seeded operation so the launch/hold distinction is observable.
  const cleared: CampaignState = {
    ...base,
    currentOfficeId: 'imperator',
    swarms: base.swarms!.map((s) =>
      s.id === swarm.id ? { ...s, activeOperation: null } : s
    ),
  };

  const held = applyLiveSwarmDeliberation(cleared, {
    swarmId: swarm.id,
    sessionTitle: 'Held Quorum',
    clauseInvoked: '§4.4',
    messages: [],
    proposedOperation: { kind: 'coordinated_destabilize', targetNationId: 'europa' },
    bftSummary: { approvals: 1, totalVoters: 4, passed: false },
  });
  assert.equal(held.swarms!.find((s) => s.id === swarm.id)!.activeOperation, null);
  assert.match(held.markusBriefing ?? '', /did not ratify|held/i);

  const launched = applyLiveSwarmDeliberation(cleared, {
    swarmId: swarm.id,
    sessionTitle: 'Ratified Quorum',
    clauseInvoked: '§4.4',
    messages: [],
    proposedOperation: { kind: 'coordinated_destabilize', targetNationId: 'europa' },
    bftSummary: { approvals: 4, totalVoters: 4, passed: true },
  });
  assert.ok(launched.swarms!.find((s) => s.id === swarm.id)!.activeOperation);
}],
];











test('swarmEngine.test.ts — 11 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'swarmEngine.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
