// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

const read = (relative: string) =>
  readFile(new URL(`../../src/${relative}`, import.meta.url), 'utf8');

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['War Table propaganda buttons show their price, disable when short, and leave receipts', async () => {
  const war = await read('components/WarTableView.tsx');
  assert.ok(war.includes('data-testid={`propaganda-nation-${tech.id}`}'));
  assert.ok(war.includes('data-testid={`propaganda-rival-${tech.id}`}'));
  // Wave 89 — the domestic block loops all eight crafts and keeps the legacy
  // white selector for its white_propaganda button.
  assert.ok(war.includes("? 'propaganda-domestic-white'"));
  assert.ok(war.includes('`propaganda-domestic-${tech.id}`'));
  assert.ok(war.includes('data-technique={tech.id}'));
  assert.ok(war.includes("onClick={() => onSpreadPropaganda('atlantis', 'atlantis', tech.id)}"));
  assert.ok(!war.includes('DOMESTIC_BROADCAST_COST'));
  assert.ok(war.includes('{tech.name} · {tech.costDinarii} DA'));
  assert.ok(war.includes('disabled={campaign.dinarii < tech.costDinarii}'));
  assert.ok(war.includes('disabled={!effectivePropagandaFactionId || campaign.dinarii < tech.costDinarii}'));
  assert.ok(war.includes('data-testid="propaganda-receipts"'));
  assert.ok(war.includes('data-testid="propaganda-receipt"'));
  assert.ok(war.includes('(campaign.propagandaCampaigns ?? []).slice(0, 3)'));
  assert.ok(war.includes('data-testid="propaganda-state-control"'));
}],
  ['App toasts both success and failure, and the 3D HUD reads the always-on mood line', async () => {
  const app = await read('App.tsx');
  assert.ok(app.includes('const res = spreadPropaganda(prev, targetKind, targetId, techniqueId);'));
  assert.ok(app.includes('State Control ${next.stateControl}/100 · Tyranny ${next.alignment.tyranny ?? 0}'));
  const world = await read('components/ImperiumWorld3DView.tsx');
  assert.ok(world.includes('data-testid="world3d-city-mood"'));
  assert.ok(world.includes('{cityMoodLine(campaign)}'));
  const envoy = await read('components/EnvoyDrawer.tsx');
  assert.ok(envoy.includes('stateControl: campaign.stateControl'));
  assert.ok(envoy.includes('notoriety: campaign.notoriety'));
  assert.ok(envoy.includes('publicMood: computePublicMood(campaign).dominant'));
}],
];


test('propagandaFeedback.test.ts — 2 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'propagandaFeedback.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
