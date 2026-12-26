// @consolidated-by scripts/consolidate-tests.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createInitialCampaign } from './strategyEngine';
import { normalizeCampaign } from './saveSystem';
import {
  IMPERATOR_POPULATION_FLOOR,
  IMPERATOR_REPLENISH_COST,
  getImperatorCandidateSlate,
  getImperatorReplenishmentLedger,
  imperatorAffordableReplenishments,
  imperatorPopulationShortfall,
  nextImperatorCandidate,
  replenishImperatorPopulation,
  suggestImperatorCandidates,
  vetImperatorCandidate,
} from './imperatorReplenish';
import type { AutonomousAgent, CampaignState } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

function fresh(): CampaignState {
  return createInitialCampaign(PROFILE);
}

function imperator(): CampaignState {
  return { ...fresh(), currentOfficeId: 'imperator', dinarii: 5000 };
}

function atPopulation(count: number, dinarii = 5000): CampaignState {
  const base = imperator();
  return { ...base, autonomousAgents: base.autonomousAgents.slice(0, count), dinarii };
}

function assertCompleteAgent(agent: AutonomousAgent, label: string) {
  const raw = agent as unknown as Record<string, unknown>;
  for (const key of [
    'id',
    'name',
    'designation',
    'role',
    'officeTitle',
    'clauseRef',
    'status',
    'location',
    'energy',
    'loyalty',
    'dinarii',
    'ethicalScore',
    'currentActivity',
    'activeMission',
    'completedMissions',
    'relationship',
  ]) {
    assert.notEqual(raw[key], undefined, `${label}: missing required field ${key}`);
  }
  assert.equal(typeof agent.id, 'string');
  assert.ok(agent.id.length > 0);
  assert.ok(agent.name.trim().length >= 3);
  assert.ok(agent.gender === 'male' || agent.gender === 'female', `${label}: gender`);
  assert.ok(agent.stats && typeof agent.stats === 'object', `${label}: stats`);
  assert.ok(agent.specialization && typeof agent.specialization === 'object', `${label}: specialization`);
  assert.ok(typeof agent.persona === 'string' && agent.persona.length > 0, `${label}: persona`);
  assert.ok(typeof agent.history === 'string' && agent.history.length > 0, `${label}: history`);
  assert.ok(typeof agent.ambition === 'string' && agent.ambition.length > 0, `${label}: ambition`);
  assert.ok(Array.isArray(agent.vices) && (agent.vices?.length ?? 0) > 0, `${label}: vices`);
  assert.ok(agent.activeMission && agent.activeMission.id && agent.activeMission.title, `${label}: activeMission`);
  assert.ok(agent.activeMission.kind, `${label}: mission kind`);
  assert.ok(agent.activeMission.targetNationId, `${label}: mission target`);
  assert.ok(agent.relationship && typeof agent.relationship.affinity === 'number', `${label}: relationship`);
  assert.equal(agent.status, 'Living Civic Life');
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['imperatorReplenish: only a seated Imperator may vet or replenish', () => {
  const citizen: CampaignState = { ...fresh(), currentOfficeId: 'legifer', dinarii: 5000 };
  const candidate = suggestImperatorCandidates(imperator(), 1)[0];
  assert.ok(candidate, 'Imperator slate exists');

  assert.deepEqual(suggestImperatorCandidates(citizen, 3), []);
  const vet = vetImperatorCandidate(citizen, candidate);
  assert.equal(vet.ok, false);
  assert.equal(vet.state, citizen, 'failed vet leaves the campaign untouched');
  assert.match(vet.message, /Imperator/i);
  const replenish = replenishImperatorPopulation(citizen);
  assert.equal(replenish.ok, false);
  assert.equal(replenish.state, citizen);
  assert.equal(citizen.autonomousAgents.length, fresh().autonomousAgents.length);
}],
  ['imperatorReplenish: ledger and shortfall read through safe defaults for legacy saves', () => {
  const legacy = imperator();
  delete legacy.imperatorReplenishment;
  assert.deepEqual(getImperatorReplenishmentLedger(legacy), { totalVetted: 0, lastCycle: null });
  const normalized = normalizeCampaign(legacy);
  assert.deepEqual(normalized.imperatorReplenishment, { totalVetted: 0, lastCycle: null });
  assert.equal(imperatorPopulationShortfall(legacy), Math.max(0, IMPERATOR_POPULATION_FLOOR - legacy.autonomousAgents.length));
  assert.equal(imperatorAffordableReplenishments(legacy), Math.min(imperatorPopulationShortfall(legacy), Math.floor(legacy.dinarii / IMPERATOR_REPLENISH_COST)));
}],
  ['imperatorReplenish: the Imperator candidate slate is deterministic and fully realised', () => {
  const base = imperator();
  const slate = suggestImperatorCandidates(base, 3);
  assert.equal(slate.length, 3);
  assert.deepEqual(slate, suggestImperatorCandidates(base, 3), 'same campaign yields same dossiers');
  for (const candidate of slate) {
    assert.ok(candidate.name.length >= 3);
    assert.ok(candidate.persona.length > 10);
    assert.ok(candidate.history.length > 20);
    assert.ok(candidate.ambition.length > 0 && candidate.vice.length > 0);
    assert.ok(candidate.stats && Object.keys(candidate.stats).length >= 6, 'full stat block');
    assert.ok(['legifer', 'civis_merchant', 'civis_gladiator'].includes(candidate.role));
  }
  assert.deepEqual(nextImperatorCandidate(base), slate[0]);
  const view = getImperatorCandidateSlate(base, 2);
  assert.equal(view.candidates.length, 2);
  assert.equal(view.costPerHead, IMPERATOR_REPLENISH_COST);
  assert.equal(view.floor, IMPERATOR_POPULATION_FLOOR);
  assert.equal(view.population, base.autonomousAgents.length);
  assert.equal(view.shortfall, imperatorPopulationShortfall(base));
}],
  ['imperatorReplenish: vetting one candidate appends a complete citizen and charges 75 DA', () => {
  const base = atPopulation(18, 1000);
  const candidate = nextImperatorCandidate(base)!;
  const before = structuredClone(base);
  const result = vetImperatorCandidate(base, candidate);
  assert.equal(result.ok, true, result.message);
  assert.ok(result.agent);
  assertCompleteAgent(result.agent!, 'vetted agent');
  assert.equal(result.agent!.name, candidate.name.trim());
  assert.equal(result.agent!.gender, candidate.gender);
  assert.equal(result.agent!.role, candidate.role);
  assert.equal(result.state.autonomousAgents.length, 19);
  assert.equal(result.state.autonomousAgents.at(-1)!.id, result.agent!.id);
  assert.equal(result.state.dinarii, 1000 - 75);
  assert.equal(result.state.imperatorReplenishment?.totalVetted, 1);
  assert.equal(result.state.imperatorReplenishment?.lastCycle, base.cycle);
  assert.equal(result.state.polityChronicle[0].kind, 'vetting');
  assert.ok(result.state.polityChronicle[0].headline.includes(candidate.name.trim()));
  assert.ok(result.state.markusBriefing.includes(candidate.name.trim()));
  assert.deepEqual(base, before, 'engine returns a new state and never mutates its input');
  assert.equal(new Set(result.state.autonomousAgents.map((a) => a.id)).size, 19, 'ids stay unique');
}],
  ['imperatorReplenish: vetting refuses an unaffordable or incomplete candidate without changing state', () => {
  const poor = atPopulation(18, 10);
  const candidate = nextImperatorCandidate(poor)!;
  const refused = vetImperatorCandidate(poor, candidate);
  assert.equal(refused.ok, false);
  assert.equal(refused.state, poor);
  assert.match(refused.message, /75 DA/);

  const rich = atPopulation(18, 1000);
  const broken = vetImperatorCandidate(rich, { ...candidate, name: 'x' });
  assert.equal(broken.ok, false);
  assert.equal(broken.state, rich);
  assert.equal(rich.autonomousAgents.length, 18);
}],
  ['imperatorReplenish: vetting refuses once the citizenry stands at the 21-citizen floor', () => {
  const full = imperator();
  assert.ok(full.autonomousAgents.length >= IMPERATOR_POPULATION_FLOOR, 'the default Imperator holds a full roll');
  const before = full.autonomousAgents.length;
  const candidate = nextImperatorCandidate(full)!;
  assert.ok(candidate, 'the slate still drafts even at the floor');
  const refused = vetImperatorCandidate(full, candidate);
  assert.equal(refused.ok, false);
  assert.equal(refused.state, full, 'a floor refusal leaves the campaign untouched');
  assert.match(refused.message, /charter floor/);
  assert.equal(full.autonomousAgents.length, before, 'no citizen is added at the floor');
}],
  ['imperatorReplenish: replenish restores the 21-citizen floor at 75 DA per head', () => {
  const base = atPopulation(16, 5000);
  const idsBefore = new Set(base.autonomousAgents.map((a) => a.id));
  const result = replenishImperatorPopulation(base);
  assert.equal(result.ok, true, result.message);
  assert.equal(result.agents?.length, 5);
  assert.equal(result.state.autonomousAgents.length, IMPERATOR_POPULATION_FLOOR);
  assert.equal(result.state.dinarii, 5000 - 5 * 75);
  assert.equal(result.state.imperatorReplenishment?.totalVetted, 5);
  assert.equal(result.state.imperatorReplenishment?.lastCycle, base.cycle);
  assert.equal(imperatorPopulationShortfall(result.state), 0);
  assert.equal(result.state.polityChronicle[0].kind, 'vetting');
  const appended = result.state.autonomousAgents.slice(16);
  appended.forEach((agent, i) => {
    assertCompleteAgent(agent, `replenished agent ${i}`);
    assert.ok(!idsBefore.has(agent.id), 'new agent id must not collide with the survivors');
  });
  assert.equal(new Set(result.state.autonomousAgents.map((a) => a.id)).size, IMPERATOR_POPULATION_FLOOR);
  assert.deepEqual(result.state.autonomousAgents.slice(0, 16), base.autonomousAgents, 'survivors untouched in order');

  const again = replenishImperatorPopulation(result.state);
  assert.equal(again.ok, false, 'never grows beyond the floor');
  assert.equal(again.state, result.state);
}],
  ['imperatorReplenish: replenish is deterministic for the same campaign', () => {
  const base = atPopulation(17, 5000);
  const a = replenishImperatorPopulation(base);
  const b = replenishImperatorPopulation(base);
  assert.deepEqual(a.agents, b.agents);
  assert.deepEqual(a.state, b.state);
}],
  ['imperatorReplenish: a thin treasury fills only what it can afford and reports the rest', () => {
  const base = atPopulation(16, 160);
  const result = replenishImperatorPopulation(base);
  assert.equal(result.ok, true, result.message);
  assert.equal(result.agents?.length, 2);
  assert.equal(result.state.autonomousAgents.length, 18);
  assert.equal(result.state.dinarii, 10);
  assert.equal(imperatorPopulationShortfall(result.state), 3);
  assert.match(result.message, /3 seat/);
  assert.equal(imperatorAffordableReplenishments(result.state), 0);
  const broke = replenishImperatorPopulation(result.state);
  assert.equal(broke.ok, false);
  assert.equal(broke.state, result.state);
}],
  ['imperatorReplenish: replenish can rebuild a fully emptied citizenry and keeps ledger ids unique', () => {
  const empty = atPopulation(0, 5000);
  assert.equal(imperatorPopulationShortfall(empty), 21);
  const result = replenishImperatorPopulation(empty);
  assert.equal(result.ok, true);
  assert.equal(result.state.autonomousAgents.length, 21);
  assert.equal(result.state.dinarii, 5000 - 21 * 75);
  result.state.autonomousAgents.forEach((agent, i) => assertCompleteAgent(agent, `rebuilt agent ${i}`));
  assert.equal(new Set(result.state.autonomousAgents.map((a) => a.id)).size, 21);

  const cut = { ...result.state, autonomousAgents: result.state.autonomousAgents.slice(0, 20) };
  const next = replenishImperatorPopulation(cut);
  assert.equal(next.ok, true);
  const allIds = next.state.autonomousAgents.map((a) => a.id);
  assert.equal(new Set(allIds).size, 21, 'a second replenish never reuses a ledger id');
  assert.equal(next.state.imperatorReplenishment?.totalVetted, 22);
}],
  ['imperatorReplenish: replenish refuses at the floor or when the throne is not held', () => {
  const full = imperator();
  const atFloor = replenishImperatorPopulation(full);
  assert.equal(atFloor.ok, false);
  assert.equal(atFloor.state, full);
  assert.match(atFloor.message, /charter floor/);
  const view = getImperatorCandidateSlate(full, 1);
  assert.equal(view.canReplenish, false);

  const citizen = atPopulation(5, 5000);
  citizen.currentOfficeId = 'vetting_agent';
  assert.equal(replenishImperatorPopulation(citizen).ok, false);
}],
  ['imperatorReplenish: the panel exposes the data-testid controls and App wires both actions', () => {
  const polity = readFileSync(new URL('../components/PolityView.tsx', import.meta.url), 'utf8');
  assert.match(polity, /data-testid="imperator-replenish-panel"/);
  assert.match(polity, /data-testid="imperator-replenish-button"/);
  assert.match(polity, /data-testid="imperator-vet-candidate-button"/);
  assert.match(polity, /data-testid="imperator-replenish-feedback"/);
  assert.match(polity, /campaign\.currentOfficeId === 'imperator' && \(\(\) => \{/);
  assert.match(polity, /getImperatorCandidateSlate\(campaign, 1\)/);

  const app = readFileSync(new URL('../App.tsx', import.meta.url), 'utf8');
  assert.match(app, /onReplenishImperatorPopulation=\{/);
  assert.match(app, /onVetImperatorCandidate=\{/);
  assert.match(app, /replenishImperatorPopulation\(campaign\)/);
  assert.match(app, /vetImperatorCandidate\(campaign, candidate\)/);
}],
];











test('imperatorReplenish.test.ts — 12 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'imperatorReplenish.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
