// @consolidated-by scripts/consolidate-tests.mjs
/**
 * Wave 149 — the office Zersetzung joins the school's ledger.
 *
 * applyZersetzung had no per-target limit: four clicks and 340 DA took a
 * citizen from 100 psyche to the asylum. It now shares the school's twice-a-
 * cycle cap (counted off the shared zersetzungRecords ledger), gives the
 * Speculator's Commission its promised edge (+2 psyche to heir and citizen
 * strikes, named in the message), renders its records in the Polity overview,
 * and the doctrine now states the §9.4 warrant and spy-blackmail costs.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  ZERSETZUNG_SPECULATOR_PSYCHE_BONUS,
  ZERSETZUNG_TARGET_CYCLE_CAP,
  applyZersetzung,
  zersetzungOfficePsycheHit,
  zersetzungOfficeStrikesThisCycle,
  zersetzungPsycheHit,
} from './propagandaEngine';
import { ZERSETZUNG_TARGET_CYCLE_CAP as RESOLVER_CAP } from './zersetzungResolver';
import type { CampaignState, ZersetzungRecord } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

const rich = (): CampaignState => ({
  ...createInitialCampaign(PROFILE),
  dinarii: 5000,
  currentOfficeId: 'custos_umbrae' as const,
});

const heirState = (psyche = 100): CampaignState => {
  const base = rich();
  return {
    ...base,
    dynasty: {
      ...base.dynasty,
      heirs: [
        {
          id: 'heir_149',
          name: 'Marcus Minor',
          gender: 'male',
          stats: base.characterStats,
          generation: 2,
          bornCycle: 0,
          ageCycles: 5,
          parentSpouseName: 'Livia',
          inheritedTraitIds: [],
          potentialStats: {},
          doctrineFocus: 'Martial',
          isDesignatedHeir: true,
          tutoringLevel: 0,
          affinity: 50,
          politicalStance: 'Iron Tyranny',
          autonomyMood: 'Harmonious',
          willingToJoinMission: false,
          psyche,
        } as CampaignState['dynasty']['heirs'][number],
      ],
    },
  };
};

const schoolRecord = (state: CampaignState, agent: { id: string; name: string }, i: number): ZersetzungRecord => ({
  id: 'zers_school_' + i,
  techniqueId: 'time_is_a_circle',
  techniqueName: 'Time Is a Circle',
  targetId: agent.id,
  targetKind: 'agent',
  targetName: agent.name,
  cycle: state.cycle,
  summary: 'The school works the target.',
});

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['the cap is 2 for both paths and the Speculator bonus is 2', () => {
    assert.equal(ZERSETZUNG_TARGET_CYCLE_CAP, 2);
    assert.equal(RESOLVER_CAP, 2, 'the resolver re-exports the shared constant');
    assert.equal(ZERSETZUNG_SPECULATOR_PSYCHE_BONUS, 2);
    assert.equal(zersetzungOfficePsycheHit('time_is_a_circle', 'agent', 'speculator'), zersetzungPsycheHit('time_is_a_circle') + 2);
    assert.equal(zersetzungOfficePsycheHit('time_is_a_circle', 'agent', 'custos_umbrae'), zersetzungPsycheHit('time_is_a_circle'));
    assert.equal(zersetzungOfficePsycheHit('time_is_a_circle', 'heir', 'speculator'), 32);
    assert.equal(zersetzungOfficePsycheHit('time_is_a_circle', 'rival_faction', 'speculator'), 30, 'no edge on a rival');
    assert.equal(zersetzungOfficePsycheHit('time_is_a_circle', 'slave', 'speculator'), 30, 'no edge on a slave');
  }],
  ['the office path refuses a third strike on the same target in one cycle', () => {
    const state = rich();
    const agent = state.autonomousAgents[0];
    const first = applyZersetzung(state, agent.id, 'agent', 'time_is_a_circle');
    assert.equal(first.ok, true);
    assert.equal(zersetzungOfficeStrikesThisCycle(first.state, agent.id, 'agent'), 1);
    const second = applyZersetzung(first.state, agent.id, 'agent', 'time_is_a_circle');
    assert.equal(second.ok, true);
    assert.equal(second.state.zersetzungRecords.length, 2);
    assert.equal(zersetzungOfficeStrikesThisCycle(second.state, agent.id, 'agent'), 2);
    const beforeThird = second.state;
    const third = applyZersetzung(beforeThird, agent.id, 'agent', 'time_is_a_circle');
    assert.equal(third.ok, false);
    assert.equal(third.state, beforeThird, 'the refusal spends no DA, Shadow, deed or record');
    assert.match(third.message, /already been worked 2 times this cycle/);
    assert.match(third.message, /until the next cycle/);
    assert.equal(third.state.dinarii, beforeThird.dinarii);
    assert.equal(third.state.alignment.shadow, beforeThird.alignment.shadow);
    assert.equal(third.state.zersetzungRecords.length, 2);
    assert.equal((third.state.deeds ?? []).length, (beforeThird.deeds ?? []).length);
    assert.equal(third.state.autonomousAgents.find((a) => a.id === agent.id)!.psyche, 40);
    const reopened = applyZersetzung({ ...beforeThird, cycle: beforeThird.cycle + 1 }, agent.id, 'agent', 'time_is_a_circle');
    assert.equal(reopened.ok, true, 'the next cycle reopens the target');
    assert.equal(zersetzungOfficeStrikesThisCycle(reopened.state, agent.id, 'agent'), 1);
  }],
  ['the cap is per target and per kind: another citizen is untouched', () => {
    const state = rich();
    const a = state.autonomousAgents[0];
    const b = state.autonomousAgents[1];
    let s = applyZersetzung(state, a.id, 'agent', 'time_is_a_circle').state;
    s = applyZersetzung(s, a.id, 'agent', 'time_is_a_circle').state;
    assert.equal(zersetzungOfficeStrikesThisCycle(s, a.id, 'agent'), 2);
    assert.equal(zersetzungOfficeStrikesThisCycle(s, b.id, 'agent'), 0);
    assert.equal(zersetzungOfficeStrikesThisCycle(s, a.id, 'heir'), 0, 'kind is part of the key');
    const other = applyZersetzung(s, b.id, 'agent', 'intimidation');
    assert.equal(other.ok, true, 'a second target is not capped by the first');
    assert.equal(zersetzungOfficeStrikesThisCycle(other.state, b.id, 'agent'), 1);
    assert.equal(zersetzungOfficeStrikesThisCycle(other.state, a.id, 'agent'), 2);
  }],
  ['the capped refusal never preempts the unknown-target answers', () => {
    const state = rich();
    const agent = state.autonomousAgents[0];
    let capped = applyZersetzung(state, agent.id, 'agent', 'time_is_a_circle').state;
    capped = applyZersetzung(capped, agent.id, 'agent', 'time_is_a_circle').state;
    assert.match(applyZersetzung(capped, 'agent_does_not_exist', 'agent', 'simple_sabotage').message, /Unknown citizen/);
    assert.match(applyZersetzung(heirState(), 'heir_missing', 'heir', 'simple_sabotage').message, /Unknown family member/);
    assert.match(applyZersetzung(capped, 'slave_missing', 'slave', 'simple_sabotage').message, /Unknown slave/);
    assert.equal(zersetzungOfficeStrikesThisCycle(heirState(), 'heir_149', 'heir'), 0);
  }],
  ['two school records on the shared ledger close the office path on the same target', () => {
    const state = rich();
    const agent = state.autonomousAgents[0];
    const seeded: CampaignState = {
      ...state,
      zersetzungRecords: [schoolRecord(state, agent, 1), schoolRecord(state, agent, 0)],
    };
    assert.equal(zersetzungOfficeStrikesThisCycle(seeded, agent.id, 'agent'), 2);
    const blocked = applyZersetzung(seeded, agent.id, 'agent', 'simple_sabotage');
    assert.equal(blocked.ok, false, 'two school records close the office door too');
    assert.equal(blocked.state, seeded);
    assert.match(blocked.message, /already been worked 2 times this cycle/);
    const lastCycle: CampaignState = {
      ...state,
      zersetzungRecords: [
        { ...schoolRecord(state, agent, 0), cycle: state.cycle - 1 },
        { ...schoolRecord(state, agent, 1), cycle: state.cycle - 1 },
      ],
    };
    assert.equal(zersetzungOfficeStrikesThisCycle(lastCycle, agent.id, 'agent'), 0, 'last cycle does not count');
    assert.equal(applyZersetzung(lastCycle, agent.id, 'agent', 'simple_sabotage').ok, true);
  }],
  ['the Speculator adds 2 psyche to a citizen strike and the message names the edge', () => {
    const base = rich();
    const agent = base.autonomousAgents[0];
    const custos = applyZersetzung(base, agent.id, 'agent', 'time_is_a_circle');
    assert.equal(custos.ok, true);
    const spec = applyZersetzung({ ...base, currentOfficeId: 'speculator' as const }, agent.id, 'agent', 'time_is_a_circle');
    assert.equal(spec.ok, true);
    const custosPsyche = custos.state.autonomousAgents.find((a) => a.id === agent.id)!.psyche!;
    const specPsyche = spec.state.autonomousAgents.find((a) => a.id === agent.id)!.psyche!;
    assert.equal(custosPsyche, 70, 'Custos Umbrae pays the base 30');
    assert.equal(specPsyche, 68, 'the Speculator adds 2 psyche');
    assert.match(spec.message, /The Speculator's Commission adds \+2 psyche\./);
    assert.equal(custos.message.includes("Speculator's Commission"), false);
  }],
  ['the Speculator adds 2 psyche to a heir strike and the message names the edge', () => {
    const base = heirState(100);
    const custos = applyZersetzung(base, 'heir_149', 'heir', 'time_is_a_circle');
    const spec = applyZersetzung({ ...base, currentOfficeId: 'speculator' as const }, 'heir_149', 'heir', 'time_is_a_circle');
    assert.equal(custos.ok, true);
    assert.equal(spec.ok, true);
    assert.equal(custos.state.dynasty.heirs[0].psyche, 70);
    assert.equal(spec.state.dynasty.heirs[0].psyche, 68);
    assert.match(spec.message, /Speculator's Commission adds \+2 psyche/);
    assert.equal(custos.message.includes("Speculator's Commission"), false);
  }],
  ['the Speculator edge does not change a rival strike or a slave strike', () => {
    const base = rich();
    const rival = base.rivalFactions.find((f) => !f.disenfranchised)!;
    const custosRival = applyZersetzung(base, rival.id, 'rival_faction', 'intimidation');
    const specRival = applyZersetzung({ ...base, currentOfficeId: 'speculator' as const }, rival.id, 'rival_faction', 'intimidation');
    assert.equal(custosRival.ok, true);
    assert.equal(specRival.ok, true);
    assert.equal(custosRival.state.rivalFactions.find((f) => f.id === rival.id)!.influence, rival.influence - 9);
    assert.equal(specRival.state.rivalFactions.find((f) => f.id === rival.id)!.influence, rival.influence - 9);
    assert.equal(specRival.message.includes("Speculator's Commission"), false);

    const slave = {
      id: 'slave_149',
      name: 'Draven',
      gender: 'male' as const,
      origin: 'Test',
      capturedCycle: 0,
      stats: base.characterStats,
      working: true,
      health: 80,
      workRate: 40,
      rations: 'full' as const,
    };
    const withSlave: CampaignState = { ...base, slaves: [slave] };
    const custosSlave = applyZersetzung(withSlave, 'slave_149', 'slave', 'intimidation');
    const specSlave = applyZersetzung({ ...withSlave, currentOfficeId: 'speculator' as const }, 'slave_149', 'slave', 'intimidation');
    assert.equal(custosSlave.ok, true);
    assert.equal(specSlave.ok, true);
    assert.equal(custosSlave.state.slaves[0].health, 72);
    assert.equal(specSlave.state.slaves[0].health, 72);
    assert.equal(custosSlave.state.slaves[0].workRate, 55);
    assert.equal(specSlave.state.slaves[0].workRate, 55);
    assert.equal(specSlave.message.includes("Speculator's Commission"), false);
  }],
  ['the Polity overview renders the Zersetzung Ledger from the records', () => {
    const source = readFileSync(new URL('../components/PolityView.tsx', import.meta.url), 'utf8');
    assert.ok(source.includes('data-testid="zersetzung-ledger"'));
    assert.ok(source.includes('Zersetzung Ledger'));
    assert.ok(source.includes('zersetzung-record-'));
    assert.ok(source.includes('record.techniqueName'));
    assert.ok(source.includes('record.targetName'));
    assert.ok(source.includes('record.targetKind'));
    assert.ok(source.includes('record.cycle'));
    assert.ok(source.includes('record.summary'));
    assert.ok(source.includes('campaign.zersetzungRecords!.slice(0, ZERSETZUNG_LEDGER_VISIBLE)'));
    const ledgerAt = source.indexOf('data-testid="zersetzung-ledger"');
    assert.ok(ledgerAt > source.indexOf('{/* Deeds Ledger */}'), 'the ledger sits after the Deeds Ledger');
    assert.ok(ledgerAt < source.indexOf("{subTab === 'swarm' && ("), 'the ledger is inside the overview tab');
  }],
  ['the doctrine names the §9.4 warrant and spy-blackmail costs and the shared cap', () => {
    const doc = readFileSync(new URL('../../doctrine/zersetzung-and-propaganda.md', import.meta.url), 'utf8');
    assert.ok(doc.includes('**−40 Influence**'));
    assert.ok(doc.includes('**+3 Ethical Debt** (2 with the Justiciar companion)'));
    assert.ok(doc.includes('**+12 Shadow**, **+2 Ethical Debt**, and **+10 Imperial Suspicion**'));
    assert.ok(doc.includes('Twice a cycle per target.'));
    assert.ok(doc.includes("**Speculator's Commission** adds **+2 psyche**"));
  }],
];

test('zersetzungOffice149.test.ts — ' + CASES.length + ' cases', async () => {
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
    failures.length + ' of ' + CASES.length + ' case(s) failed in zersetzungOffice149.test.ts:' + String.fromCharCode(10) + lines.join(String.fromCharCode(10)),
    { cause: failures.map(({ error }) => error) }
  );
});
