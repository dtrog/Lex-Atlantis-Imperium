// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import { officeAlignmentWarning, stepAuthorityLife } from './authorityLifeEngine';

const PROFILE = {
  name: 'Mara Vex', gender: 'female' as const, roleId: 'inquisitor' as const,
  companionId: 'sentinel' as const, sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ruthless_machiavellian' as const],
};

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['authority agents act on ambition, vice and temperament between cycles', () => {
  const campaign = { ...createInitialCampaign(PROFILE), cycle: 4 };
  const next = stepAuthorityLife(campaign);
  assert.ok((next.agentIncidents ?? []).length > 0, 'at least one incident is generated');
  const incident = next.agentIncidents![0];
  assert.ok(incident.agentName.length > 0);
  assert.ok(incident.headline.length > 0);
  assert.ok(['conversation', 'brawl', 'spouse_dispute', 'slave_theft', 'gift', 'ambition', 'scandal'].includes(incident.kind));
}],
  ['office alignment creates a visible warning', () => {
  const base = createInitialCampaign(PROFILE);
  const merciful = { ...base, ethicalScore: 50 };
  const cruel = { ...base, ethicalScore: -50 };
  assert.match(officeAlignmentWarning(merciful, 'wicked') ?? '', /wicked/i);
  assert.equal(officeAlignmentWarning(cruel, 'wicked'), null);
  assert.match(officeAlignmentWarning(cruel, 'benevolent') ?? '', /benevolent/i);
  assert.equal(officeAlignmentWarning(merciful, 'benevolent'), null);
  assert.equal(officeAlignmentWarning(cruel, 'any'), null);
}],
  ['office alignment boundaries are inclusive: −15 admits wicked, 15 admits benevolent', () => {
  const base = createInitialCampaign(PROFILE);
  // A wicked seat (Executioner, Torturer) requires ethicalScore <= −15.
  assert.match(officeAlignmentWarning({ ...base, ethicalScore: -14 }, 'wicked') ?? '', /wicked/i);
  assert.equal(officeAlignmentWarning({ ...base, ethicalScore: -15 }, 'wicked'), null);
  assert.equal(officeAlignmentWarning({ ...base, ethicalScore: -100 }, 'wicked'), null);
  // A benevolent seat (Diplomat, Psychiatrist) requires ethicalScore >= 15.
  assert.match(officeAlignmentWarning({ ...base, ethicalScore: 14 }, 'benevolent') ?? '', /benevolent/i);
  assert.equal(officeAlignmentWarning({ ...base, ethicalScore: 15 }, 'benevolent'), null);
  assert.equal(officeAlignmentWarning({ ...base, ethicalScore: 100 }, 'benevolent'), null);
  // Every other office, including the Imperator's Throne, is ungated (§0.5).
  assert.equal(officeAlignmentWarning({ ...base, ethicalScore: -100 }, 'any'), null);
  assert.equal(officeAlignmentWarning({ ...base, ethicalScore: 0 }, undefined), null);
}],
  ['negative agent affinity stays negative after a friendly overture (clamp bounds are -100..100)', () => {
  const base = createInitialCampaign(PROFILE);
  const hostile = {
    ...base,
    cycle: 6,
    autonomousAgents: base.autonomousAgents.map((agent) => ({
      ...agent,
      relationship: { ...agent.relationship, affinity: -80 },
    })),
  };
  const next = stepAuthorityLife(hostile);
  const befriended = next.autonomousAgents.find(
    (agent) => agent.relationship.lastInteraction === 'Shared a candid conversation about the Imperium.'
  );
  assert.ok(befriended, 'a conversation occurs at cycle 6');
  assert.equal(
    befriended!.relationship.affinity,
    -76,
    'a +4 conversation must not snap a hostile agent to neutral (0)'
  );
}],
  ['two incidents drawn in the same cycle never share an id', () => {
  const base = createInitialCampaign(PROFILE);
  const next = stepAuthorityLife({ ...base, cycle: 1 });
  const incidents = next.agentIncidents ?? [];
  assert.equal(incidents.length, 2, 'this cycle draws two incidents');
  const ids = incidents.map((i) => i.id);
  assert.equal(new Set(ids).size, ids.length, `incident ids must be unique, saw ${JSON.stringify(ids)}`);
}],
];





test('authorityLifeEngine.test.ts — 5 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'authorityLifeEngine.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
