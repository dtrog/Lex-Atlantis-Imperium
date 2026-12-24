// @consolidated-by scripts/consolidate-tests.mjs
/**
 * Wave 81 (W2-KINDS-04 / PK-04 / DARK-05) — the Zersetzer takes standing orders.
 * Before this wave the autonomous decomposition always struck the first active
 * rival faction with Pebble Counters: the Machiavellian's standing plan ran
 * itself. Now the Cadre row names the target faction and the technique; a named
 * faction that is gone leaves the operative idle instead of re-targeting.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  directOperative,
  spawnOperative,
  stepOperatives,
  zersetzerTargetOptions,
  zersetzerTechniqueId,
} from './operativeEngine';
import { describeOperativeReadiness } from './civicRolesEngine';
import type { CampaignState } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'logician' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

const rich = (): CampaignState => ({ ...createInitialCampaign(PROFILE), dinarii: 5000 });

const withZersetzer = () => {
  const spawned = spawnOperative(rich(), 'zersetzung');
  assert.equal(spawned.ok, true);
  return spawned.state;
};

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['an undirected Zersetzer keeps the legacy first-faction Pebble Counters strike', () => {
  const state = withZersetzer();
  const op = state.operatives[0];
  assert.equal(zersetzerTechniqueId(op), 'pebble_counters');
  const first = state.rivalFactions.find((f) => !f.disenfranchised)!;
  const before = first.influence;
  const stepped = stepOperatives(state);
  assert.ok(
    (stepped.rivalFactions.find((f) => f.id === first.id)?.influence ?? 100) < before,
    'the first active faction is decomposed'
  );
  assert.equal(stepped.dinarii, state.dinarii - 65, 'Pebble Counters costs 65 DA');
}],
  ['the standing order names the faction and the technique, and the strike obeys both', () => {
  const state = withZersetzer();
  const active = state.rivalFactions.filter((f) => !f.disenfranchised);
  assert.ok(active.length >= 2, 'the fixture has at least two active rival factions');
  const [first, second] = active;
  const op = state.operatives[0];

  const directed = directOperative(state, op.id, {
    targetId: second.id,
    techniqueId: 'character_assassination',
  });
  assert.equal(directed.ok, true);
  assert.equal(directed.state.operatives[0].targetId, second.id);
  assert.equal(directed.state.operatives[0].techniqueId, 'character_assassination');

  const readiness = describeOperativeReadiness(directed.state, 'zersetzung', directed.state.operatives[0]);
  assert.equal(readiness.ready, true);
  assert.equal(readiness.cycleCostDinarii, 90, 'the badge quotes the ordered technique price');
  assert.equal(readiness.techniqueName, 'Character Assassination');
  assert.equal(readiness.targetName, `${second.leaderTitle} ${second.leaderName}`.trim() || second.name);

  const stepped = stepOperatives(directed.state);
  assert.equal(
    stepped.rivalFactions.find((f) => f.id === second.id)?.influence,
    Math.max(0, second.influence - 15),
    'Character Assassination takes 15 influence from the ORDERED faction'
  );
  assert.equal(
    stepped.rivalFactions.find((f) => f.id === first.id)?.influence,
    first.influence,
    'the first faction is untouched once another is named'
  );
  assert.equal(stepped.dinarii, directed.state.dinarii - 90, 'the ordered technique price is charged');
}],
  ['a named faction that is gone leaves the Zersetzer idle — no charge, no record, no retarget', () => {
  const state = withZersetzer();
  const active = state.rivalFactions.filter((f) => !f.disenfranchised);
  const [first, second] = active;
  const op = state.operatives[0];
  const directed = directOperative(state, op.id, { targetId: second.id });
  assert.equal(directed.ok, true);

  const gone: CampaignState = {
    ...directed.state,
    rivalFactions: directed.state.rivalFactions.map((f) =>
      f.id === second.id ? { ...f, disenfranchised: true } : f
    ),
  };
  const readiness = describeOperativeReadiness(gone, 'zersetzung', gone.operatives[0]);
  assert.equal(readiness.ready, false);
  assert.equal(readiness.targetLabel, 'Ordered faction gone');

  const stepped = stepOperatives(gone);
  assert.equal(stepped.dinarii, gone.dinarii, 'no DA is spent on a strike that canno t land');
  assert.equal(
    stepped.zersetzungRecords?.length ?? 0,
    gone.zersetzungRecords?.length ?? 0,
    'no new Zersetzung record'
  );
  assert.equal(
    stepped.rivalFactions.find((f) => f.id === first.id)?.influence,
    first.influence,
    'the fallen order is not silently re-targeted at the next faction'
  );
  assert.match(stepped.operatives[0].lastResult, /Idle/);
}],
  ['directive validation refuses unknown operatives, other roles, dead factions and bad techniques', () => {
  const state = withZersetzer();
  const op = state.operatives[0];
  assert.equal(directOperative(state, 'operative_none', { targetId: 'x' }).ok, false);

  const withSaboteur = spawnOperative(state, 'saboteur').state;
  const saboteur = withSaboteur.operatives.find((o) => o.roleId === 'saboteur')!;
  assert.equal(directOperative(withSaboteur, saboteur.id, { targetId: 'x' }).ok, false);

  const dead = state.rivalFactions.find((f) => f.disenfranchised);
  if (dead) {
    const res = directOperative(state, op.id, { targetId: dead.id });
    assert.equal(res.ok, false);
    assert.match(res.message, /no longer an active rival/);
  }
  assert.equal(directOperative(state, op.id, { techniqueId: 'not_a_technique' }).ok, false);
}],
  ['clearing the order restores the autonomous default', () => {
  const state = withZersetzer();
  const op = state.operatives[0];
  const second = state.rivalFactions.filter((f) => !f.disenfranchised)[1];
  const directed = directOperative(state, op.id, {
    targetId: second.id,
    techniqueId: 'character_assassination',
  });
  const cleared = directOperative(directed.state, op.id, { targetId: null, techniqueId: null });
  assert.equal(cleared.ok, true);
  assert.equal(cleared.state.operatives[0].targetId, undefined);
  assert.equal(cleared.state.operatives[0].techniqueId, undefined);
  assert.equal(zersetzerTechniqueId(cleared.state.operatives[0]), 'pebble_counters');
  const readiness = describeOperativeReadiness(cleared.state, 'zersetzung', cleared.state.operatives[0]);
  assert.equal(readiness.cycleCostDinarii, 65);
  assert.equal(readiness.techniqueName, 'Pebble Counters');
}],
  ['the Cadre target options list only active rival factions', () => {
  const state = withZersetzer();
  const options = zersetzerTargetOptions(state);
  const active = state.rivalFactions.filter((f) => !f.disenfranchised);
  assert.equal(options.length, active.length);
  for (const option of options) {
    assert.ok(option.name.length > 0, 'every option has a display name');
  }
}],
  ['the Cadre row exposes the directive pickers and App wires them to the engine', () => {
  const polity = readFileSync(new URL('../components/PolityView.tsx', import.meta.url), 'utf8');
  assert.ok(polity.includes('data-testid={`operative-target-${op.id}`}'), 'target faction select');
  assert.ok(polity.includes('data-testid={`operative-technique-${op.id}`}'), 'technique select');
  assert.ok(polity.includes('onDirectOperative'), 'the panel receives the directive handler');
  assert.ok(polity.includes('zersetzerTargetOptions(campaign)'), 'options come from the live faction list');
  assert.ok(
    polity.includes('describeOperativeReadiness(campaign, op.roleId, op)'),
    'the readiness badge quotes the standing order'
  );
  const app = readFileSync(new URL('../App.tsx', import.meta.url), 'utf8');
  assert.ok(app.includes('directOperative(prev, operativeId, directive)'), 'App routes to the engine');
}],
];







test('operativeDirective.test.ts — 7 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'operativeDirective.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
