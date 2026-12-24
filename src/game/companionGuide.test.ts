// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import { buildSwarmAgentGuide, describeSwarmDomain } from './companionGuide';
import { getActiveCompanionDef } from './companionLore';
import type { AgentSwarm, AutonomousAgent, CampaignState, SwarmSpecialtyId } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

const fresh = (): CampaignState => createInitialCampaign(PROFILE);

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['the companion guide explains swarms and agents in the companion voice', () => {
  const state = fresh();
  const guide = buildSwarmAgentGuide(state);
  const companion = getActiveCompanionDef(state);

  assert.equal(guide.companionName, companion.codeName);
  assert.ok(guide.steps.length >= 8, 'a full guided tour');
  assert.ok(guide.intro.includes(companion.codeName), 'intro is spoken by the companion');

  for (const step of guide.steps) {
    assert.ok(step.title.length > 0);
    assert.ok(step.body.length > 40, `step ${step.id} has substantive body`);
    assert.ok(step.tip.length > 0);
  }

  const ids = guide.steps.map((s) => s.id);
  for (const required of ['what', 'taskforces', 'agents', 'autonomy', 'operations', 'bft', 'handoffs', 'cadre', 'next']) {
    assert.ok(ids.includes(required), `guide covers ${required}`);
  }
}],
  ['the guide is grounded in the live campaign (task forces + operatives)', () => {
  const state = fresh();
  const guide = buildSwarmAgentGuide(state);
  const taskForceStep = guide.steps.find((s) => s.id === 'taskforces')!;
  // Seeded campaign has the three task forces.
  assert.ok(/TF-UMBRA|TF-LEX|TF-MORUM/.test(taskForceStep.body), 'names the seeded task forces');

  const cadre = guide.steps.find((s) => s.id === 'cadre')!;
  assert.ok(/Operative Cadre/i.test(cadre.title));
  assert.match(cadre.body, /Interrogator|Saboteur|Zersetzer/);
}],
  ['swarm domains are described in plain purpose language', () => {
  assert.match(describeSwarmDomain('geopolitics'), /destabilis/i);
  assert.match(describeSwarmDomain('council'), /statutory|BFT|scandal/i);
  assert.match(describeSwarmDomain('polity'), /symbiosis|provenance|sanctuar/i);
  assert.match(describeSwarmDomain('arena'), /combat|gladiatorial/i);
  assert.equal(describeSwarmDomain('unknown-domain'), 'coordinates specialists across theaters');
}],
  ['the guide degrades gracefully with no task forces, agents, or operatives', () => {
  const state: CampaignState = {
    ...fresh(),
    swarms: [],
    autonomousAgents: [],
    operatives: [],
  };
  const guide = buildSwarmAgentGuide(state);

  const what = guide.steps.find((s) => s.id === 'what')!;
  assert.match(what.body, /command 0 task forces, with 0 operations executing/);

  const taskforces = guide.steps.find((s) => s.id === 'taskforces')!;
  assert.match(taskforces.body, /no task forces are chartered yet/);

  const agents = guide.steps.find((s) => s.id === 'agents')!;
  assert.match(agents.body, /Strategos, Lex Jurists, Umbra Operatives/);

  const cadre = guide.steps.find((s) => s.id === 'cadre')!;
  assert.match(cadre.body, /field 0 operatives/);
}],
  ['the guide roster reports live cohesion, idle/running status, and active ops', () => {
  const executing = mkSwarm({
    id: 'swarm_umbra',
    codenameBadge: 'TF-UMBRA',
    name: 'Umbral Hand',
    domain: 'geopolitics',
    cohesion: 72,
    status: 'executing',
    activeOperation: { title: 'Operation Nightfall' } as unknown as AgentSwarm['activeOperation'],
  });
  const idle = mkSwarm({
    id: 'swarm_lex',
    codenameBadge: 'TF-LEX',
    name: 'Lex Cohort',
    domain: 'council',
    cohesion: 61,
    status: 'idle',
    activeOperation: null,
  });
  // A second "executing" swarm whose operation is null is NOT an active op.
  const noOp = mkSwarm({ id: 'swarm_noop', codenameBadge: 'TF-NOOP', status: 'executing', activeOperation: null });

  const state: CampaignState = {
    ...fresh(),
    swarms: [executing, idle, noOp],
    autonomousAgents: [],
    operatives: [{}, {}] as unknown as CampaignState['operatives'],
  };
  const guide = buildSwarmAgentGuide(state);

  const taskforces = guide.steps.find((s) => s.id === 'taskforces')!;
  assert.match(taskforces.body, /@TF-UMBRA \(Umbral Hand\) — runs covert destabilisation/);
  assert.match(taskforces.body, /cohesion 72%, running Operation Nightfall/);
  assert.match(taskforces.body, /@TF-LEX \(Lex Cohort\) — drafts statutory writs/);
  assert.match(taskforces.body, /cohesion 61%, idle/);

  // Only the executing swarm with a non-null operation counts.
  const what = guide.steps.find((s) => s.id === 'what')!;
  assert.match(what.body, /command 3 task forces, with 1 operation executing/);

  const cadre = guide.steps.find((s) => s.id === 'cadre')!;
  assert.match(cadre.body, /field 2 operatives/);
}],
  ['the guide uses singular grammar for exactly one task force and operation', () => {
  const state: CampaignState = {
    ...fresh(),
    swarms: [
      mkSwarm({
        status: 'executing',
        activeOperation: { title: 'Op Singular' } as unknown as AgentSwarm['activeOperation'],
      }),
    ],
    operatives: [{}] as unknown as CampaignState['operatives'],
    autonomousAgents: [],
  };
  const guide = buildSwarmAgentGuide(state);
  const what = guide.steps.find((s) => s.id === 'what')!;
  assert.match(what.body, /command 1 task force, with 1 operation executing/);
  const cadre = guide.steps.find((s) => s.id === 'cadre')!;
  assert.match(cadre.body, /field 1 operative\./);
}],
  ['agent specialties are labelled, deduplicated, and missing specialties fall back', () => {
  const state: CampaignState = {
    ...fresh(),
    swarms: [],
    operatives: [],
    autonomousAgents: [
      mkAgent('strategos'),
      mkAgent('strategos'),
      mkAgent('umbra_operative'),
      { specialization: undefined } as unknown as AutonomousAgent,
    ],
  };
  const agents = buildSwarmAgentGuide(state).steps.find((s) => s.id === 'agents')!;
  assert.match(agents.body, /: Strategos, Umbra Operative\./);
  // No "undefined" leaks into the copy.
  assert.doesNotMatch(agents.body, /undefined/);

  const noSpecialties = buildSwarmAgentGuide({
    ...state,
    autonomousAgents: [{ specialization: undefined } as unknown as AutonomousAgent],
  }).steps.find((s) => s.id === 'agents')!;
  assert.match(noSpecialties.body, /Strategos, Lex Jurists, Umbra Operatives/);
}],
  ['guide steps deep-link to the right theater and sub-tab', () => {
  const guide = buildSwarmAgentGuide(fresh());
  const actionFor = (id: string) => guide.steps.find((s) => s.id === id)!.action;
  assert.deepEqual(actionFor('what'), { label: 'Open the Swarm Board', theater: 'polity', politySubTab: 'swarm' });
  assert.deepEqual(actionFor('agents'), { label: 'Meet your Agents', theater: 'polity', politySubTab: 'citizens' });
  assert.deepEqual(actionFor('cadre'), { label: 'Spawn an operative', theater: 'polity', politySubTab: 'offices' });
  assert.deepEqual(actionFor('bft'), { label: 'Run a BFT check', theater: 'council' });

  const theaters = guide.steps.filter((s) => s.action).map((s) => s.action!.theater);
  assert.ok(theaters.every((t) => ['polity', 'council', 'wartable', 'world3d', 'combat', 'codex', 'skills'].includes(t)));
}],
  ['the guide speaks in each companion voice with that companion quote', () => {
  for (const companionId of ['justiciar', 'sentinel', 'logician'] as const) {
    const state: CampaignState = {
      ...fresh(),
      profile: { ...fresh().profile, companionId },
    };
    const companion = getActiveCompanionDef(state);
    const guide = buildSwarmAgentGuide(state);
    assert.equal(guide.companionName, companion.codeName);
    assert.equal(guide.companionCodeName, companion.codeName);
    assert.equal(guide.companionQuote, companion.lexQuote);
    assert.match(guide.intro, new RegExp(companion.codeName.replace(/[-]/g, '\\-')));
    assert.match(guide.intro, new RegExp(state.profile.name));
  }
}],
];



const mkSwarm = (over: Partial<AgentSwarm> = {}): AgentSwarm => ({
  id: 'swarm_test',
  name: 'Test Task Force',
  latinDesignation: 'Cohors Testis',
  codenameBadge: 'TF-TEST',
  leadAgentId: 'agent_1',
  memberAgentIds: [],
  domain: 'geopolitics',
  stationedNationId: null,
  cohesion: 50,
  autonomyMode: 'autonomous',
  status: 'idle',
  activeOperation: null,
  operationsCompleted: 0,
  ...over,
});

const mkAgent = (specialtyId: SwarmSpecialtyId): AutonomousAgent =>
  ({ specialization: { specialtyId } }) as unknown as AutonomousAgent;







test('companionGuide.test.ts — 9 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'companionGuide.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
