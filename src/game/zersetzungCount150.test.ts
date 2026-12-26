// @consolidated-by scripts/consolidate-tests.mjs
/**
 * Wave 150 — the shared strike count and the Speculator's edge, printed
 * beside the Coerce button. The line reads the same ledger the refusal
 * reads, so the player sees the cap before the third click.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  ZERSETZUNG_TARGET_CYCLE_CAP,
  applyZersetzung,
  zersetzungOfficeStrikesThisCycle,
  zersetzungPsycheHit,
  zersetzungSpeculatorEdgeLine,
  zersetzungStrikeCountLine,
} from './propagandaEngine';
import type { CampaignState, ZersetzungRecord } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

const wealthy = (office: string | null = 'speculator'): CampaignState => {
  const base = createInitialCampaign(PROFILE);
  return {
    ...base,
    dinarii: 5000,
    currentOfficeId: office as CampaignState['currentOfficeId'],
    vetting: { ...base.vetting, completed: true },
  };
};

const rec = (cycle: number, over: Partial<ZersetzungRecord> = {}): ZersetzungRecord => ({
  id: 'zers_150_' + cycle + '_' + (over.targetId ?? 'agent_aurelia'),
  techniqueId: 'time_is_a_circle',
  techniqueName: 'Time Is a Circle',
  targetId: 'agent_aurelia',
  targetKind: 'agent',
  targetName: 'Aurelia-VII',
  cycle,
  summary: 'Probe.',
  ...over,
});

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['the count line walks 0 → 1 → 2 and then names the refusal', () => {
    const s = wealthy();
    assert.equal(zersetzungStrikeCountLine(s, 'agent_aurelia', 'agent'), 'Strikes this cycle: 0/2 — 2 left this cycle.');
    const one = { ...s, zersetzungRecords: [rec(s.cycle)] };
    assert.equal(zersetzungStrikeCountLine(one, 'agent_aurelia', 'agent'), 'Strikes this cycle: 1/2 — 1 left this cycle.');
    const two = { ...s, zersetzungRecords: [rec(s.cycle), rec(s.cycle, { id: 'zers_150_b' })] };
    assert.equal(zersetzungStrikeCountLine(two, 'agent_aurelia', 'agent'), 'Strikes this cycle: 2/2 — the next strike is refused until the next cycle.');
    const three = { ...two, zersetzungRecords: [...two.zersetzungRecords, rec(s.cycle, { id: 'zers_150_c' })] };
    assert.equal(zersetzungStrikeCountLine(three, 'agent_aurelia', 'agent'), 'Strikes this cycle: 3/2 — the next strike is refused until the next cycle.');
    assert.equal(ZERSETZUNG_TARGET_CYCLE_CAP, 2);
  }],
  ['the count ignores other targets, other kinds and other cycles', () => {
    const s = wealthy();
    const records: ZersetzungRecord[] = [
      rec(s.cycle, { id: 'other_target', targetId: 'agent_justiciar', targetName: 'Justiciar-Prime' }),
      rec(s.cycle, { id: 'other_kind', targetKind: 'heir', targetId: 'agent_aurelia' }),
      rec(s.cycle - 1, { id: 'last_cycle' }),
    ];
    const withNoise = { ...s, zersetzungRecords: records };
    assert.equal(zersetzungStrikeCountLine(withNoise, 'agent_aurelia', 'agent'), 'Strikes this cycle: 0/2 — 2 left this cycle.');
    const withMine = { ...withNoise, zersetzungRecords: [...records, rec(s.cycle, { id: 'mine' })] };
    assert.equal(zersetzungStrikeCountLine(withMine, 'agent_aurelia', 'agent'), 'Strikes this cycle: 1/2 — 1 left this cycle.');
    assert.equal(zersetzungOfficeStrikesThisCycle(withMine, 'agent_aurelia', 'agent'), 1);
  }],
  ['after two real strikes the count line reads the refusal and a third strike is refused by the same ledger', () => {
    const s = wealthy();
    const agent = s.autonomousAgents[0];
    const first = applyZersetzung(s, agent.id, 'agent', 'time_is_a_circle');
    assert.equal(first.ok, true, first.message);
    assert.equal(zersetzungStrikeCountLine(first.state, agent.id, 'agent'), 'Strikes this cycle: 1/2 — 1 left this cycle.');
    const second = applyZersetzung(first.state, agent.id, 'agent', 'time_is_a_circle');
    assert.equal(second.ok, true, second.message);
    assert.equal(zersetzungStrikeCountLine(second.state, agent.id, 'agent'), 'Strikes this cycle: 2/2 — the next strike is refused until the next cycle.');
    const beforeThird = second.state;
    const third = applyZersetzung(beforeThird, agent.id, 'agent', 'time_is_a_circle');
    assert.equal(third.ok, false);
    assert.equal(third.state, beforeThird, 'refusal spends nothing');
    assert.match(third.message, /already been worked 2 times this cycle/);
    assert.equal(zersetzungStrikeCountLine(third.state, agent.id, 'agent'), 'Strikes this cycle: 2/2 — the next strike is refused until the next cycle.');
    const nextCycle = { ...beforeThird, cycle: beforeThird.cycle + 1 };
    assert.equal(zersetzungStrikeCountLine(nextCycle, agent.id, 'agent'), 'Strikes this cycle: 0/2 — 2 left this cycle.');
  }],
  ['the Speculator edge line shows only for the Speculator on heirs and citizens', () => {
    const edge = "Speculator's Commission: +2 psyche on this strike.";
    assert.equal(zersetzungSpeculatorEdgeLine('speculator', 'agent'), edge);
    assert.equal(zersetzungSpeculatorEdgeLine('speculator', 'heir'), edge);
    assert.equal(zersetzungSpeculatorEdgeLine('speculator', 'slave'), null);
    assert.equal(zersetzungSpeculatorEdgeLine('speculator', 'rival_faction'), null);
    assert.equal(zersetzungSpeculatorEdgeLine('custos_umbrae', 'agent'), null);
    assert.equal(zersetzungSpeculatorEdgeLine('imperator', 'heir'), null);
    assert.equal(zersetzungSpeculatorEdgeLine(null, 'agent'), null);
    assert.equal(zersetzungSpeculatorEdgeLine(undefined, 'agent'), null);
  }],
  ['the Speculator really adds two psyche and the message names the Commission', () => {
    const spec = wealthy('speculator');
    const custos = wealthy('custos_umbrae');
    const agent = spec.autonomousAgents[0];
    const specHit = applyZersetzung(spec, agent.id, 'agent', 'time_is_a_circle');
    const custosHit = applyZersetzung(custos, agent.id, 'agent', 'time_is_a_circle');
    assert.equal(specHit.ok, true, specHit.message);
    assert.equal(custosHit.ok, true, custosHit.message);
    assert.equal(specHit.state.autonomousAgents[0].psyche, 100 - zersetzungPsycheHit('time_is_a_circle') - 2);
    assert.equal(custosHit.state.autonomousAgents[0].psyche, 100 - zersetzungPsycheHit('time_is_a_circle'));
    assert.ok(specHit.message.includes("The Speculator's Commission adds +2 psyche."));
    assert.equal(custosHit.message.includes('Speculator'), false);
    assert.equal(zersetzungSpeculatorEdgeLine(spec.currentOfficeId, 'agent') !== null, true);
    assert.equal(zersetzungSpeculatorEdgeLine(custos.currentOfficeId, 'agent'), null);
  }],
  ['the Polity Coerce tab prints the count and the edge for the selected agent', () => {
    const source = readFileSync(new URL('../components/PolityView.tsx', import.meta.url), 'utf8');
    assert.ok(source.includes("zersetzungStrikeCountLine(campaign, selectedAgent.id, 'agent')"));
    assert.ok(source.includes("zersetzungSpeculatorEdgeLine(campaign.currentOfficeId, 'agent')"));
    assert.ok(source.includes('data-testid={`zersetzung-count-${selectedAgent.id}`}'));
    assert.ok(source.includes('data-testid={`zersetzung-edge-${selectedAgent.id}`}'));
    assert.equal((source.match(/data-testid=\{`zersetzung-count-\$\{/g) || []).length, 3, 'agent, heir and slave each get a count line');
    assert.equal((source.match(/zersetzungStrikeCountLine\(/g) || []).length, 3, 'agent, heir and slave call sites');
    assert.ok(source.includes("zersetzungStrikeCountLine(campaign, heir.id, 'heir')"));
    assert.ok(source.includes("zersetzungStrikeCountLine(campaign, slave.id, 'slave')"));
    const summary = source.indexOf('Zersetzung — Decompose {selectedAgent.name}');
    assert.ok(summary > 0);
    assert.ok(source.indexOf('zersetzung-count-') > summary, 'the count sits inside the opened details, not before the summary');
  }],
  ['the Coerce tab caps the printed promise at the same two the refusal enforces', () => {
    const source = readFileSync(new URL('../game/propagandaEngine.ts', import.meta.url), 'utf8');
    assert.ok(source.includes('const left = Math.max(0, ZERSETZUNG_TARGET_CYCLE_CAP - strikes);'));
    assert.ok(source.includes('the next strike is refused until the next cycle.'));
    assert.ok(source.includes('is refused until the next cycle'));
    assert.ok(source.indexOf('Wave 150') > 0);
    const busy = { ...wealthy(), zersetzungRecords: [rec(1), rec(1, { id: 'b2' })] };
    assert.ok(zersetzungStrikeCountLine(busy, 'agent_aurelia', 'agent').includes('2/2'));
  }],
];

test('zersetzungCount150.test.ts — ' + CASES.length + ' cases', async () => {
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
    return '  - ' + caseName + ': ' + message;
  });
  throw new Error(
    failures.length + ' of ' + CASES.length + ' case(s) failed in zersetzungCount150.test.ts:' + String.fromCharCode(10) + lines.join(String.fromCharCode(10)),
    { cause: failures.map(({ error }) => error) }
  );
});
