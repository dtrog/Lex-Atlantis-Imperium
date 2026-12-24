// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const read = (rel: string) => readFile(path.join(here, '..', rel), 'utf8');

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['Servitude shows the per-cycle granary balance and a Buy Grain action', async () => {
  const polity = await read('components/PolityView.tsx');
  assert.ok(polity.includes('SLAVE_GRAIN_BATCH,'));
  assert.ok(polity.includes('SLAVE_GRAIN_PRICE,'));
  assert.ok(polity.includes('SLAVE_GRAIN_CAP,'));
  assert.ok(polity.includes('slaveFoodCost,'));
  assert.ok(polity.includes('slaveFoodYield,'));
  assert.ok(polity.includes('onBuySlaveGrain: () => void;'));
  assert.ok(polity.includes('\n  onBuySlave,\n  onBuySlaveGrain,\n'));
  assert.ok(
    polity.includes("const livingSlaves = campaign.slaves.filter((slave) => Number.isFinite(slave.health) && slave.health > 0);")
  );
  assert.ok(polity.includes('const granaryUpkeep = livingSlaves.reduce((sum, slave) => sum + slaveFoodCost(slave), 0);'));
  assert.ok(polity.includes('const granaryYield = livingSlaves.reduce((sum, slave) => sum + slaveFoodYield(slave), 0);'));
  assert.ok(polity.includes('const granaryShortfall = Math.max('));
  assert.ok(polity.includes('const granaryFull = granaryStock >= SLAVE_GRAIN_CAP;'));
  assert.ok(polity.includes('const granaryPurse = Number.isFinite(campaign.dinarii) ? campaign.dinarii : 0;'));
  assert.ok(polity.includes('const grainUnaffordable = granaryPurse < SLAVE_GRAIN_PRICE;'));
  assert.ok(polity.includes('data-testid="slave-grain-status"'));
  assert.ok(polity.includes('Food {granaryStock} · fields +{granaryYield} · upkeep {granaryUpkeep}'));
  assert.ok(polity.includes('· short {granaryShortfall}'));
  assert.ok(polity.includes('data-testid="slave-buy-grain"'));
  assert.ok(polity.includes('onClick={onBuySlaveGrain}'));
  assert.ok(polity.includes('disabled={granaryFull || grainUnaffordable}'));
  assert.ok(polity.includes('Buy Grain (+{SLAVE_GRAIN_BATCH} · {SLAVE_GRAIN_PRICE} DA)'));
  assert.ok(polity.includes('Requires ${SLAVE_GRAIN_PRICE} DA to buy grain.'));
}],
  ['App wires Buy Grain to the pure buySlaveGrain action', async () => {
  const app = await read('App.tsx');
  assert.ok(app.includes('  buySlaveGrain,'));
  assert.ok(app.includes('onBuySlaveGrain={() => {'));
  const handlerAt = app.indexOf('onBuySlaveGrain={() => {');
  const segment = app.slice(handlerAt, handlerAt + 600);
  assert.ok(segment.includes('setCampaign((prev) => {'));
  assert.ok(segment.includes('const res = buySlaveGrain(prev);'));
  assert.ok(segment.includes('return res.state;'));
  assert.ok(segment.includes('showToast(res.message);'));
  assert.ok(segment.includes('if (res.ok) audioEngine.playCoins();'));
}],
];


test('wave20SlaveFoodUi.test.ts — 2 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'wave20SlaveFoodUi.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
