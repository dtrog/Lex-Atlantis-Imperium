// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applyDamnatio,
  DAMNATIO_EXPOSURE_SUSPICION,
  stepDamnatio,
} from './damnatioEngine';
import { getUrgentAgendaItems } from './playerRelevance';
import {
  loadGameFromSlot,
  normalizeCampaign,
  saveGameToSlot,
  type StorageLike,
} from './saveSystem';
import {
  accrueImperialSuspicion,
  advanceGlobalCycle,
  createInitialCampaign,
  evaluateSuspicion,
  resolveInterrogation,
  SUSPICION_GRACE_CYCLES,
  triggerInterrogation,
} from './strategyEngine';
import type { CampaignState } from './types';

const TEST_PROFILE = {
  name: 'Valeria Corvus',
  gender: 'female' as const,
  roleId: 'inquisitor' as const,
  companionId: 'sentinel' as const,
  sigilId: 'eclipse' as const,
  traitIds: ['shadow_fingered' as const, 'ruthless_machiavellian' as const],
};

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => (map.has(k) ? map.get(k)! : null),
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
  };
}

/** A quiet, allied realm whose passive steps do not raise suspicion by themselves. */
function baseCampaign(extra: Partial<CampaignState> = {}): CampaignState {
  const base = createInitialCampaign(TEST_PROFILE);
  return {
    ...base,
    nations: base.nations.map((n) => ({ ...n, stance: 'allied' as const })),
    alignment: { ...base.alignment, tyranny: 0 },
    ...extra,
  };
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['evaluateSuspicion opens an interrogation for a Damnatio exposure at turnover, without accrueImperialSuspicion', () => {
    const clean = baseCampaign({ cycle: 2, dinarii: 5000, currentOfficeId: 'archivist' });
    const struck = applyDamnatio(clean, clean.rivalFactions[0].id);
    assert.ok(struck.ok, 'the strike is recorded');
    const record = struck.state.damnatio![0];
    assert.ok(record.exposesOnCycle > 2, 'an unshielded strike schedules a future exposure');

    const atDue: CampaignState = {
      ...struck.state,
      cycle: record.exposesOnCycle,
      imperialSuspicion: 100 - DAMNATIO_EXPOSURE_SUSPICION,
      interrogation: null,
    };
    assert.equal(atDue.alignment.tyranny, 0, 'the passive +10/cycle path is off');

    // The direct writer alone only raises the number; it does not open a case.
    const exposed = stepDamnatio(atDue);
    assert.equal(exposed.imperialSuspicion, 100);
    assert.equal(exposed.damnatio![0].exposed, true, 'the due Damnatio exposure fired');
    assert.ok(!exposed.interrogation, 'stepDamnatio does not own the threshold');

    // The single evaluator turns the exposed 100 into an open interrogation.
    const evaluated = evaluateSuspicion(exposed);
    assert.ok(evaluated.interrogation, 'evaluateSuspicion opens the case');
    assert.equal(evaluated.interrogation!.resolved, false);
    assert.equal(evaluated.interrogation!.charges.length >= 1, true);

    // And one plain turnover does the same from the direct-writer state.
    const next = advanceGlobalCycle(atDue);
    assert.equal(next.cycle, atDue.cycle + 1);
    assert.equal(next.imperialSuspicion, 100);
    assert.equal(next.damnatio![0].exposed, true, 'the exposure fired inside the cycle tail');
    assert.ok(next.interrogation, 'a due Damnatio exposure opens an interrogation at turnover');
    assert.equal(next.interrogation!.resolved, false);
  }],
  ['a campaign set directly to suspicion 100 opens an interrogation at turnover, without accrueImperialSuspicion', () => {
    const direct = baseCampaign({
      cycle: 4,
      imperialSuspicion: 100,
      interrogation: null,
    });
    assert.ok(!direct.interrogation);

    const next = advanceGlobalCycle(direct);
    assert.equal(next.imperialSuspicion, 100);
    assert.ok(next.interrogation, 'turnover evaluates suspicion after the tail');
    assert.equal(next.interrogation!.resolved, false);
    assert.equal(next.interrogation!.resolvedCycle, undefined);
  }],
  ['repeat offenders: resist holds for SUSPICION_GRACE_CYCLES then a fresh interrogation opens', () => {
    let campaign = baseCampaign({ cycle: 10, imperialSuspicion: 0 });

    campaign = accrueImperialSuspicion(campaign, 60, '§9.3 Sabotage');
    assert.ok(!campaign.interrogation, '60 is below threshold');
    campaign = accrueImperialSuspicion(campaign, 40, '§9.2 Treason');
    assert.ok(campaign.interrogation, '60 + 40 opens the first interrogation');
    assert.equal(campaign.interrogation!.resolved, false);
    assert.equal(campaign.imperialSuspicion, 100);

    const resolvedAtCycle = campaign.cycle;
    const resolved = resolveInterrogation(campaign, 'resist');
    assert.equal(resolved.interrogation!.resolved, true);
    assert.equal(resolved.interrogation!.resolvedCycle, resolvedAtCycle);
    assert.equal(resolved.imperialSuspicion, 100, 'resistance leaves suspicion at 100');

    // grace - 1 turnovers: no new interrogation while the case is still fresh.
    let state = resolved;
    for (let i = 0; i < SUSPICION_GRACE_CYCLES - 1; i += 1) {
      state = advanceGlobalCycle(state);
      assert.equal(state.cycle, resolvedAtCycle + i + 1);
      assert.equal(state.interrogation!.resolved, true, `turnover ${i + 1} keeps the resolved record`);
    }
    assert.equal(state.imperialSuspicion, 100, 'suspicion stays at the threshold during grace');

    // The grace has now elapsed: the next turnover opens a fresh, unresolved case.
    state = advanceGlobalCycle(state);
    assert.equal(state.cycle, resolvedAtCycle + SUSPICION_GRACE_CYCLES);
    assert.ok(state.interrogation, 'a fresh interrogation opens once the grace elapses');
    assert.equal(state.interrogation!.resolved, false);
    assert.notEqual(state.interrogation!.id, resolved.interrogation!.id, 'the new case has a new id');

    // The second interrogation resolves normally with a confession.
    const second = state;
    const confessed = resolveInterrogation(second, 'confess');
    assert.equal(confessed.interrogation!.resolved, true);
    assert.equal(confessed.interrogation!.resolvedCycle, confessed.cycle);
    assert.equal(confessed.imperialSuspicion, 0);
    assert.equal(confessed.interrogation!.id, second.interrogation!.id);

    // Suspicion 0 opens nothing, even across many turnovers past the grace.
    let quiet = confessed;
    for (let i = 0; i < SUSPICION_GRACE_CYCLES + 2; i += 1) {
      quiet = advanceGlobalCycle(quiet);
      assert.ok(!quiet.interrogation || quiet.interrogation.resolved, 'no new case below 100');
      assert.equal(quiet.imperialSuspicion < 100, true);
    }
  }],
  ['a second confession or resist resolves the reopened interrogation with the usual effects', () => {
    let campaign = baseCampaign({ cycle: 20, imperialSuspicion: 0 });
    campaign = accrueImperialSuspicion(campaign, 100, '§9.2 Treason');
    assert.ok(campaign.interrogation);
    campaign = resolveInterrogation(campaign, 'resist');
    for (let i = 0; i < SUSPICION_GRACE_CYCLES; i += 1) campaign = advanceGlobalCycle(campaign);
    assert.ok(campaign.interrogation && !campaign.interrogation.resolved, 'the case reopened');

    const beforeDinarii = campaign.dinarii;
    const beforeEthics = campaign.ethicalScore;
    const beforeTyranny = campaign.alignment.tyranny;
    const resolved = resolveInterrogation(campaign, 'resist');
    assert.equal(resolved.interrogation!.resolved, true);
    assert.equal(resolved.dinarii, Math.max(0, beforeDinarii - 200));
    assert.equal(resolved.ethicalScore, Math.max(-100, beforeEthics - 20));
    assert.equal(resolved.alignment.tyranny, beforeTyranny + 8);
    assert.ok(resolved.lineageLaws.includes('sterilization'));
    assert.ok(resolved.lineageLaws.includes('lineage_abolishment'));

    // Resolving an already-resolved record is a no-op on every branch.
    assert.deepEqual(resolveInterrogation(resolved, 'confess'), resolved);
  }],
  ['the first interrogation keeps its charges, interrogator, fines and family punishment unchanged', () => {
    const base = baseCampaign({
      cycle: 7,
      imperialSuspicion: 100,
      dinarii: 1000,
      ethicalScore: -30,
      alignment: { ...baseCampaign().alignment, tyranny: 30, shadow: 26, ethicalDebt: 4 },
      stats: { ...baseCampaign().stats, regulatorsAssassinated: 1, schemesExecuted: 2 },
    });
    const opened = triggerInterrogation(base);
    const record = opened.interrogation!;
    assert.equal(record.resolved, false);
    assert.equal(record.resolvedCycle, undefined);
    assert.equal(record.id, 'interrogation_7');
    assert.ok(record.charges.includes('§9.2 Treason against the Throne (Gravibus minis)'));
    assert.ok(record.charges.includes('§12.3 Unauthorized Shadow Activation'));
    assert.ok(record.charges.includes('§1.1 Order of Termination (unlawful)'));
    assert.ok(record.charges.includes('§9.3 Sabotage (registered in Codex Barbarorum)'));
    assert.ok(record.interrogator.includes('Prima Speculatrix Elara Vance'));
    assert.equal(opened.imperialSuspicion, 100);
    assert.ok(opened.markusBriefing.includes('You have been summoned for interrogation'));

    // The open interrogation is visible to the existing urgent-agenda selector.
    assert.ok(getUrgentAgendaItems(opened).some((item) => item.id === 'agenda_interrogation'));

    // triggerInterrogation will not replace a live case.
    assert.equal(triggerInterrogation(opened), opened);

    const confess = resolveInterrogation(opened, 'confess');
    assert.equal(confess.interrogation!.resolved, true);
    assert.equal(confess.interrogation!.resolvedCycle, 7);
    assert.deepEqual(confess.interrogation!.charges, record.charges);
    assert.equal(confess.interrogation!.interrogator, record.interrogator);
    assert.equal(confess.imperialSuspicion, 0);
    assert.equal(confess.dinarii, 900);
    assert.equal(confess.ethicalScore, -24);
    assert.equal(confess.alignment.ethicalDebt, 0);
    assert.equal(confess.dynasty.heirs.length, base.dynasty.heirs.length);
    assert.deepEqual(confess.lineageLaws, base.lineageLaws);
    assert.ok(!getUrgentAgendaItems(confess).some((item) => item.id === 'agenda_interrogation'));

    const resist = resolveInterrogation(opened, 'resist');
    assert.equal(resist.interrogation!.resolved, true);
    assert.equal(resist.interrogation!.resolvedCycle, 7);
    assert.equal(resist.dinarii, 800);
    assert.equal(resist.ethicalScore, -50);
    assert.equal(resist.alignment.tyranny, 38);
    assert.equal(resist.alignment.ethicalDebt, 9);
    assert.ok(resist.lineageLaws.includes('sterilization'));
    assert.ok(resist.lineageLaws.includes('lineage_abolishment'));
  }],
  ['a resolved record without resolvedCycle round-trips through a save and is eligible again', () => {
    const legacy: CampaignState = {
      ...baseCampaign({ cycle: 12, imperialSuspicion: 100 }),
      interrogation: {
        id: 'interrogation_8',
        charges: ['§4.2 Breach of Civic Duty'],
        interrogator: 'Justiciar-VII (Consilium Ethicorum)',
        resolved: true,
      },
    };

    const normalized = normalizeCampaign(JSON.parse(JSON.stringify(legacy)) as CampaignState);
    assert.equal(normalized.interrogation!.resolved, true);
    assert.equal(normalized.interrogation!.resolvedCycle, undefined, 'old record keeps no stamp');
    assert.equal(normalized.imperialSuspicion, 100);

    const storage = createMemoryStorage();
    saveGameToSlot('slot_1', legacy, null, 'polity', [], 'legacy interrogation', storage);
    const loaded = loadGameFromSlot('slot_1', storage);
    assert.ok(loaded);
    assert.equal(loaded!.campaign.interrogation!.resolved, true);
    assert.equal(loaded!.campaign.interrogation!.resolvedCycle, undefined);

    // The old resolved record has already served its grace, so a 100 opens a new case.
    const reopened = evaluateSuspicion(loaded!.campaign);
    assert.ok(reopened.interrogation);
    assert.equal(reopened.interrogation!.resolved, false);
    assert.equal(reopened.interrogation!.id, 'interrogation_12');

    // New records keep the stamp; corrupt stamps are dropped, not crashed on.
    const stamped = normalizeCampaign({
      ...legacy,
      interrogation: { ...legacy.interrogation!, resolvedCycle: 10 },
    });
    assert.equal(stamped.interrogation!.resolvedCycle, 10);
    const corrupt = normalizeCampaign({
      ...legacy,
      interrogation: { ...legacy.interrogation!, resolvedCycle: 'ten' as unknown as number },
    });
    assert.equal(corrupt.interrogation!.resolvedCycle, undefined);
    assert.ok(evaluateSuspicion(corrupt).interrogation);
  }],
];






test('suspicionEscalation.test.ts — 6 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'suspicionEscalation.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
