// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import { depositAtrocityDebt, settleAtrocityDebt, type AtrocityKind } from './atrocityDebt';
import { initialSpouseState } from './spouseDynamics';
import type { CampaignState } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['deposit then settle raises opposition, imperial suspicion, and returns a reprisal', () => {
  const base: CampaignState = createInitialCampaign(PROFILE);
  const oppBefore = base.oppositionPower;
  const suspBefore = base.imperialSuspicion;

  let state = depositAtrocityDebt(base, 'torture', 80, 'flayed a prisoner');
  assert.equal(state.atrocityDebts!.length, 1);
  const entry = state.atrocityDebts![0];
  assert.equal(entry.kind, 'torture');
  assert.equal(entry.severity, 80);
  assert.equal(entry.dueCycle, base.cycle + 1 + 2, 'severity 80 comes due two cycles late');

  // Nothing is due before the due cycle.
  const early = settleAtrocityDebt(state);
  assert.equal(early.reprisals.length, 0);
  assert.equal(early.state.atrocityDebts!.length, 1);

  // Advance to the due cycle and settle.
  const matured: CampaignState = { ...state, cycle: entry.dueCycle };
  const settled = settleAtrocityDebt(matured);
  assert.equal(settled.reprisals.length, 1);
  assert.ok(settled.reprisals[0].includes('torture debt'), 'typed torture reprisal');
  assert.equal(settled.state.atrocityDebts!.length, 0, 'settled debt is removed');
  assert.equal(settled.state.oppositionPower, clamp(oppBefore + Math.round(80 / 4), 0, 100));
  assert.equal(settled.state.imperialSuspicion, clamp(suspBefore + Math.round(80 / 10), 0, 100));
}],
  ['severity is clamped to 0..100 and only due debts settle', () => {
  const base: CampaignState = createInitialCampaign(PROFILE);

  let state = depositAtrocityDebt(base, 'betrayal', 150, 'oversevere');
  assert.equal(state.atrocityDebts![0].severity, 100, 'severity clamps at 100');
  state = depositAtrocityDebt(state, 'betrayal', -10, 'undercut');
  assert.equal(state.atrocityDebts![1].severity, 0, 'severity clamps at 0');

  // The 100-severity debt (due +3) and the 0-severity debt (due +1) must both
  // still be pending on the immediate next cycle.
  const next: CampaignState = { ...state, cycle: base.cycle + 1 };
  const settled = settleAtrocityDebt(next);
  assert.equal(settled.state.atrocityDebts!.length, 1, 'only the soonest debt is due');
}],
  ['wired eugenics and slavery debts settle on the documented formulas', () => {
  const base = createInitialCampaign(PROFILE);

  // Eugenics culls are wired by eugenicsEngine (termination severity 60,
  // eternal enslavement 70) and settle as Opposition at severity / 4.
  let state = depositAtrocityDebt(base, 'eugenics', 60, 'culled an unfit heir');
  let entry = state.atrocityDebts![0];
  let settled = settleAtrocityDebt({ ...state, cycle: entry.dueCycle });
  assert.equal(settled.state.oppositionPower, clamp(base.oppositionPower + Math.round(60 / 4), 0, 100));
  assert.equal(settled.state.imperialSuspicion, base.imperialSuspicion);
  assert.ok(settled.reprisals.some((r) => r.includes('eugenics debt')));

  // Slave killing is wired by slaveEconomyEngine (severity 35) and settles as
  // Opposition at severity / 5, with no suspicion spike.
  state = depositAtrocityDebt(base, 'slavery', 35, 'killed a slave');
  entry = state.atrocityDebts![0];
  settled = settleAtrocityDebt({ ...state, cycle: entry.dueCycle });
  assert.equal(settled.state.oppositionPower, clamp(base.oppositionPower + Math.round(35 / 5), 0, 100));
  assert.equal(settled.state.imperialSuspicion, base.imperialSuspicion);
  assert.ok(settled.reprisals.some((r) => r.includes('slavery debt')));
}],
  ['a purge debt grieves the spouse', () => {
  const base: CampaignState = {
    ...createInitialCampaign(PROFILE),
    spouseState: { ...initialSpouseState(), grievance: 10 },
  };
  const oppBefore = base.oppositionPower;

  let state = depositAtrocityDebt(base, 'purge', 60, 'culled a family');
  const entry = state.atrocityDebts![0];
  const matured: CampaignState = { ...state, cycle: entry.dueCycle };
  const settled = settleAtrocityDebt(matured);

  assert.equal(settled.state.oppositionPower, clamp(oppBefore + Math.round(60 / 3), 0, 100));
  assert.equal(settled.state.spouseState!.grievance, 10 + Math.round(60 / 2));
  assert.ok(settled.reprisals.some((r) => r.includes('purge debt')));
}],
  ['every atrocity kind settles to a typed, NaN-free reprisal', () => {
  const kinds: AtrocityKind[] = ['torture', 'purge', 'eugenics', 'slavery', 'propaganda', 'betrayal'];
  for (const kind of kinds) {
    const base: CampaignState = {
      ...createInitialCampaign(PROFILE),
      spouseState: initialSpouseState(),
    };
    let state = depositAtrocityDebt(base, kind, 50, `test ${kind}`);
    const entry = state.atrocityDebts![0];
    const matured: CampaignState = { ...state, cycle: entry.dueCycle };
    const settled = settleAtrocityDebt(matured);

    assert.equal(settled.reprisals.length, 1, `${kind} produces exactly one reprisal`);
    assert.ok(settled.reprisals[0].length > 0);
    assert.equal(settled.state.atrocityDebts!.length, 0);
    assert.ok(Number.isFinite(settled.state.oppositionPower), `${kind} leaves finite opposition`);
    assert.ok(Number.isFinite(settled.state.imperialSuspicion), `${kind} leaves finite suspicion`);
    assert.ok(Number.isFinite(settled.state.spouseState!.grievance), `${kind} leaves finite grievance`);
  }
}],
  ['corrupt debt entries settle to finite, bounded values instead of poisoning the campaign', () => {
  const base: CampaignState = {
    ...createInitialCampaign(PROFILE),
    oppositionPower: Number.NaN,
    imperialSuspicion: Number.NaN,
  };
  let state = depositAtrocityDebt(base, 'torture', Number.NaN, 'severe');
  state = depositAtrocityDebt(state, 'betrayal', Number.POSITIVE_INFINITY, 'worse');
  const [first, second] = state.atrocityDebts!;
  assert.equal(first.severity, 0, 'NaN severity degrades to 0');
  assert.equal(second.severity, 0, 'Infinity severity degrades to 0 via the finite guard');

  // Both are due next cycle (severity 0 -> due +1, clamped 100 -> due +3; advance past both).
  const matured: CampaignState = { ...state, cycle: Math.max(first.dueCycle, second.dueCycle) };
  const settled = settleAtrocityDebt(matured);
  assert.equal(settled.state.atrocityDebts!.length, 0, 'both debts settle');
  assert.ok(Number.isFinite(settled.state.oppositionPower), 'opposition stays finite');
  assert.ok(Number.isFinite(settled.state.imperialSuspicion), 'suspicion stays finite');
}],
];






test('atrocityDebt.test.ts — 6 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'atrocityDebt.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
