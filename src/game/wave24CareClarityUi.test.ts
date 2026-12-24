// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

const read = (path: string) => readFile(new URL(`../../${path}`, import.meta.url), 'utf8');

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['OfficePracticesPanel derives aether capacity, sanitized stock, pips and headroom from the engine', async () => {
  const panel = await read('src/components/OfficePracticesPanel.tsx');
  assert.ok(
    panel.includes("import { aetherCapacity } from '../game/diplomacyEngine';"),
    'aether capacity comes from diplomacyEngine'
  );
  for (const token of [
    'const aetherCap = aetherCapacity(campaign);',
    'const aetherStockRaw = Number.isFinite(campaign.energyStockpile) ? campaign.energyStockpile : 0;',
    'const aetherStock = Math.min(aetherCap, Math.max(0, aetherStockRaw));',
    'const aetherPips = Math.max(1, Math.ceil(aetherCap / 20));',
    'const filledAetherPips = Math.min(aetherPips, Math.floor(aetherStock / 20));',
    'const aetherHeadroom = Math.max(0, aetherCap - aetherStock);',
  ]) {
    assert.ok(panel.includes(token), `panel computes ${token}`);
  }
}],
  ['OfficePracticesPanel renders aether pips only inside the Libitinarius view body', async () => {
  const panel = await read('src/components/OfficePracticesPanel.tsx');
  const bodyStart = panel.indexOf('id={`office-practice-body-${view.id}`}');
  assert.ok(bodyStart >= 0, 'view body is present');
  const bodyEnd = panel.indexOf('</article>', bodyStart);
  assert.ok(bodyEnd > bodyStart, 'view body sits inside the office article');
  const body = panel.slice(bodyStart, bodyEnd);

  const gate = "{view.id === 'libitinarius' && (";
  const gateStart = body.indexOf(gate);
  assert.ok(gateStart >= 0, 'aether strip is gated on the Libitinarius office');
  assert.equal(panel.split(gate).length - 1, 1, 'only Libitinarius gets the aether strip');

  const testId = 'data-testid="office-aether-pips"';
  const pipsStart = body.indexOf(testId);
  assert.ok(pipsStart > gateStart, 'office-aether-pips lives inside the gated block');
  assert.equal(panel.split(testId).length - 1, 1, 'aether strip test id is rendered once');

  const nextSection = body.indexOf(
    '<div className="rounded border border-[#2F2822] bg-[#0D0B10] p-2 space-y-1">',
    pipsStart
  );
  assert.ok(nextSection > pipsStart, 'aether strip ends before the practice target section');
  const pipsBlock = body.slice(gateStart, nextSection);

  for (const token of [
    'data-testid="office-aether-pips"',
    '{Array.from({ length: aetherPips }, (_, index) => (',
    "data-filled={index < filledAetherPips ? 'true' : 'false'}",
    'index < filledAetherPips',
    '{aetherStock}/{aetherCap} aether · {aetherHeadroom} free · Study up to +20',
  ]) {
    assert.ok(pipsBlock.includes(token), `aether strip includes ${token}`);
  }
}],
  ['PolityView Rehabilitation button blocks repeat care for the same inmate cycle and keeps the callback wired', async () => {
  const polity = await read('src/components/PolityView.tsx');
  const testId = 'data-testid={`inmate-rehabilitate-${inmate.id}`}';
  const testIdAt = polity.indexOf(testId);
  assert.ok(testIdAt >= 0, 'Rehabilitation button has a per-inmate test id');
  const buttonStart = polity.lastIndexOf('<button', testIdAt);
  const buttonEnd = polity.indexOf('</button>', testIdAt);
  assert.ok(buttonStart >= 0 && buttonEnd > testIdAt, 'Rehabilitation button element is present');
  const button = polity.slice(buttonStart, buttonEnd);

  const careState = 'const caredThisCycle = inmate.lastCareCycle === campaign.cycle;';
  const careStateAt = polity.indexOf(careState);
  assert.ok(careStateAt >= 0, 'care state compares the inmate cycle with the campaign cycle');
  assert.ok(careStateAt < buttonStart, 'care state is computed before the button');

  for (const token of [
    testId,
    'disabled={caredThisCycle}',
    "title={caredThisCycle ? 'Already received care this cycle.' : undefined}",
    "caredThisCycle ? 'opacity-40 cursor-not-allowed' : ''",
    'onClick={() => onRehabilitateInmate(inmate.id)}',
    'Rehabilitate',
  ]) {
    assert.ok(button.includes(token), `Rehabilitation button includes ${token}`);
  }
}],
];



test('wave24CareClarityUi.test.ts — 3 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'wave24CareClarityUi.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
