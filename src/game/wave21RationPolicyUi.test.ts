// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const read = (rel: string) => readFile(path.join(here, '..', rel), 'utf8');

/** The slice of PolityView that renders the Servitude pen card. */
function penSlice(polity: string): string {
  const start = polity.indexOf('data-testid="slave-ration-policy"');
  assert.ok(start >= 0, 'the ration policy control must exist');
  const end = polity.indexOf('Trade abroad', start);
  return polity.slice(start, end > start ? end : start + 9000);
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['PolityView imports the SlaveRationPolicy type and declares the prop', async () => {
  const polity = await read('components/PolityView.tsx');
  assert.ok(polity.includes('type SlaveRationPolicy,'), 'type imported from the engine');
  assert.ok(
    polity.includes('onSetSlaveRationPolicy: (policy: SlaveRationPolicy) => void;'),
    'prop typed with SlaveRationPolicy'
  );
  assert.ok(polity.includes('\n  onSetSlaveRationPolicy,\n'), 'prop destructured in the component signature');
}],
  ['PolityView renders the three pen-wide ration policy buttons', async () => {
  const polity = await read('components/PolityView.tsx');
  const pen = penSlice(polity);
  assert.ok(polity.includes('data-testid="slave-ration-policy"'), 'policy control test id');
  assert.ok(pen.includes('data-testid={`slave-ration-policy-${policy}`}'), 'per-policy test id');
  assert.ok(pen.includes("['all_full', 'Full rations'"), 'all_full label');
  assert.ok(pen.includes("'Workers full · idle reduced'"), 'idle_reduced label');
  assert.ok(pen.includes("['all_reduced', 'All reduced'"), 'all_reduced label');
  assert.ok(pen.includes('onClick={() => onSetSlaveRationPolicy(policy)}'), 'button invokes the prop with its policy');
}],
  ['PolityView per-slave row shows eats and tends from the engine helpers', async () => {
  const polity = await read('components/PolityView.tsx');
  assert.ok(
    polity.includes('<span>Eats {slaveFoodCost(slave)} · tends {slaveFoodYield(slave)}</span>'),
    'per-slave food balance line'
  );
}],
  ['PolityView discipline buttons are disabled at their no-op edges with disabled styles', async () => {
  const polity = await read('components/PolityView.tsx');
  const pen = penSlice(polity);
  assert.ok(pen.includes('disabled={slave.workRate >= 100}'), 'work_harder disabled at 100');
  assert.ok(pen.includes('disabled={slave.rations === \'reduced\'}'), 'eat_less disabled when already reduced');
  assert.ok(pen.includes('disabled={slave.workRate <= 0}'), 'work_less disabled at 0');
  assert.ok(pen.includes('disabled={slave.rations === \'full\'}'), 'eat_more disabled when already full');

  // Each of the four discipline buttons should carry the disabled look.
  const disabledStyles = pen.match(/disabled:opacity-40 disabled:cursor-not-allowed/g) ?? [];
  assert.ok(disabledStyles.length >= 4, 'four discipline buttons use the disabled style');
}],
  ['App imports setSlaveRationPolicy and wires the prop through a functional state update', async () => {
  const app = await read('App.tsx');
  assert.ok(app.includes('  setSlaveRationPolicy,'), 'engine function imported');
  const heading = 'onSetSlaveRationPolicy={(policy) => {';
  const at = app.indexOf(heading);
  assert.ok(at >= 0, 'prop passed to PolityView');
  const segment = app.slice(at, at + 400);
  assert.ok(segment.includes('setCampaign((prev) => {'), 'uses a functional update');
  assert.ok(segment.includes('const res = setSlaveRationPolicy(prev, policy);'), 'calls the pure engine with the policy');
  assert.ok(segment.includes('showToast(res.message);'), 'shows the result message');
  assert.ok(segment.includes('return res.state;'), 'commits the returned state');
}],
];





test('wave21RationPolicyUi.test.ts — 5 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'wave21RationPolicyUi.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
