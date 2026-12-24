// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign, evaluateEnding, evaluateEpilogue, applyEndingState } from './strategyEngine';
import type { CampaignState } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

const base = (over: Partial<CampaignState> = {}): CampaignState => ({
  ...createInitialCampaign(PROFILE),
  dominance: 70,
  oppositionPower: 50,
  ...over,
});

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['evaluateEnding returns only the two terminal defeats', () => {
  assert.equal(evaluateEnding(base()), null);
  assert.equal(
    evaluateEnding(base({ companionEnded: true, companionBond: { affinity: 0, discontent: 100 } })),
    'companion_exile'
  );
  assert.equal(
    evaluateEnding(base({ dominance: 50, alignment: { tyranny: 0, shadow: 0, symbiosis: 0, ethicalDebt: 24 } })),
    'codex_infamiae_exile'
  );
}],
  ['evaluateEpilogue returns null below threshold and the milestone at threshold', () => {
  assert.equal(evaluateEpilogue(base()), null);
  assert.equal(evaluateEpilogue(base({ dominance: 100 })), 'sovereign_leviathan');
  assert.equal(
    evaluateEpilogue(base({ oppositionPower: 5, alignment: { tyranny: 0, shadow: 60, symbiosis: 0, ethicalDebt: 0 } })),
    'shadow_syndicate'
  );
  assert.equal(
    evaluateEpilogue(base({ dynasty: { ...createInitialCampaign(PROFILE).dynasty, generation: 3 } })),
    'perpetual_dynasty'
  );
}],
  ['evaluateEpilogue is idempotent once recorded or pending', () => {
  const reached = base({ dominance: 100, epiloguesReached: ['sovereign_leviathan'] });
  assert.equal(evaluateEpilogue(reached), null, 'already-reached milestone does not re-fire');

  const pending = base({ dominance: 100, pendingEpilogue: 'sovereign_leviathan' });
  assert.equal(evaluateEpilogue(pending), null, 'already-pending milestone does not re-fire');
}],
  ['applyEndingState sets pendingEpilogue but never endingReached for milestones', () => {
  const state = base({ dominance: 100 });
  const out = applyEndingState(state);
  assert.equal(out.pendingEpilogue, 'sovereign_leviathan');
  assert.equal(out.endingReached, null, 'a milestone is never terminal');
}],
  ['applyEndingState sets endingReached for a defeat', () => {
  const state = base({ companionEnded: true, companionBond: { affinity: 0, discontent: 100 } });
  const out = applyEndingState(state);
  assert.equal(out.endingReached, 'companion_exile');
}],
  ['the terminal apotheosis victory outranks every defeat condition', () => {
  const state = base({
    apotheosis: { divusProclaimed: true, stage: 4 },
    companionEnded: true,
    companionBond: { affinity: 0, discontent: 100 },
    dominance: 100,
    alignment: { tyranny: 0, shadow: 0, symbiosis: 0, ethicalDebt: 24 },
  });
  assert.equal(evaluateEnding(state), 'apotheosis_divus', 'the world-enslavement victory is terminal');
}],
  ['a murdered sovereign receives the spouse-murder ending', () => {
  const state = base({ murderedBySpouse: true });
  assert.equal(evaluateEnding(state), 'spouse_murder');
}],
  ['a campaign without a divine proclamation never claims the apotheosis ending', () => {
  const state = base({
    apotheosis: { divusProclaimed: false, stage: 3 },
    dominance: 100,
    faithLevel: 100,
    religionDeclared: true,
    imperatorGod: true,
  });
  assert.equal(evaluateEnding(state), null, 'only proclaimDivus sets the terminal victory');
}],
];








test('endings.test.ts — 8 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'endings.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
