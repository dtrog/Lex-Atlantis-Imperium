// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { advanceGlobalCycle, createInitialCampaign } from './strategyEngine';
import { forceMarkusTakeover } from './markusTutorEngine';
import {
  MARKUS_APPROVAL_DELTA,
  isMarkusInPower,
  markusApprovalDelta,
  markusPurgeImminent,
  markusStandingTier,
  stepMarkusLedger,
} from './markusLedger';
import type { CampaignState } from './types';

const PROFILE = {
  name: 'Rufus Vex',
  gender: 'male' as const,
  roleId: 'tactician' as const,
  companionId: 'sentinel' as const,
  sigilId: 'trident' as const,
  traitIds: ['silver_tongued' as const, 'iron_blooded' as const],
};

/** Only id/name/loyalty are read by the ledger; the rest of the agent is irrelevant here. */
const agent = (id: string, name: string, loyalty: number) =>
  ({ id, name, loyalty } as unknown as CampaignState['autonomousAgents'][number]);

function inPower(overrides: Partial<CampaignState> = {}): CampaignState {
  const base = createInitialCampaign(PROFILE);
  return {
    ...forceMarkusTakeover(base),
    dinarii: 1000,
    imperialSuspicion: 10,
    dominance: 50,
    markusDispleasure: 0,
    ...overrides,
  };
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['the ledger is inert until Markus holds the seat', () => {
  const base = createInitialCampaign(PROFILE);
  assert.equal(isMarkusInPower(base), false);
  assert.equal(stepMarkusLedger(base), base, 'a campaign without a takeover is returned untouched');
}],
  ['a taken-over campaign pays rent each cycle', () => {
  const next = stepMarkusLedger(inPower({ markusDispleasure: 10 }));
  assert.equal(next.markusDispleasure, 13);
}],
  ['a levy at 60 collects 40 DA, +5 suspicion and writes the ledger down to 40', () => {
  const before = inPower({ markusDispleasure: 58, dinarii: 1000, imperialSuspicion: 10 });
  const after = stepMarkusLedger(before);
  assert.equal(after.markusDispleasure, 40);
  assert.equal(after.dinarii, 960);
  assert.equal(after.imperialSuspicion, 15);
  assert.match(after.markusBriefing, /Chancery’s Due is collected/);
}],
  ['a purge at 100 removes the least loyal agent, once, and sets no ending', () => {
  const before = inPower({
    markusDispleasure: 98,
    autonomousAgents: [agent('a1', 'Livia', 70), agent('a2', 'Brutus', 20)],
    swarms: [
      {
        id: 'sw1',
        leadAgentId: 'a2',
        memberAgentIds: ['a1', 'a2'],
      } as unknown as NonNullable<CampaignState['swarms']>[number],
    ],
  } as Partial<CampaignState>);
  const after = stepMarkusLedger(before);
  assert.equal(after.markusDispleasure, 60);
  assert.deepEqual(after.autonomousAgents.map((a) => a.id), ['a1']);
  const swarm = (after.swarms ?? []).find((s) => s.id === 'sw1');
  assert.deepEqual(swarm?.memberAgentIds, ['a1'], 'swarm rosters drop the purged id');
  assert.equal(swarm?.leadAgentId, '');
  assert.match(after.markusBriefing, /Brutus/);
  assert.equal(after.dominance, 45, 'exactly one −5 dominance hit');
  assert.equal(after.imperialSuspicion, 20);
  assert.equal(after.endingReached ?? null, null, 'the purge never ends the campaign');
}],
  ['a purge with no agents still takes the documented −5 dominance exactly once', () => {
  const before = inPower({ markusDispleasure: 99, autonomousAgents: [], dominance: 50 });
  const after = stepMarkusLedger(before);
  assert.equal(after.dominance, 45);
  assert.equal(after.markusDispleasure, 60);
  assert.match(after.markusBriefing, /nameless clerk/);
}],
  ['the meter is clamped before the thresholds, so an out-of-range save still collects', () => {
  const after = stepMarkusLedger(inPower({ markusDispleasure: 500, autonomousAgents: [] }));
  assert.equal(after.markusDispleasure, 60, 'clamped to 100, then purged — not skipped');
  assert.equal(after.dominance, 45);
}],
  ['the purge is deterministic: the same fixture always loses the same agent', () => {
  const fixture = () =>
    inPower({
      markusDispleasure: 98,
      autonomousAgents: [agent('a2', 'Brutus', 20), agent('a1', 'Livia', 20), agent('a3', 'Cato', 20)],
    });
  const first = stepMarkusLedger(fixture());
  const second = stepMarkusLedger(fixture());
  assert.deepEqual(
    first.autonomousAgents.map((a) => a.id),
    second.autonomousAgents.map((a) => a.id)
  );
  assert.equal(first.autonomousAgents.length, 2, 'exactly one agent is purged');
}],
  ['a graded verdict maps to a documented ledger delta', () => {
  assert.deepEqual(MARKUS_APPROVAL_DELTA, { approve: -6, disapprove: 8, neutral: 2 });
  assert.equal(markusApprovalDelta('disapprove'), 8);
  assert.equal(markusApprovalDelta('approve'), -6);
  assert.equal(markusApprovalDelta('neutral'), 2);
}],
  ['the standing tier is qualitative, monotonic and clamped', () => {
  assert.equal(markusStandingTier(0), 'quiet');
  assert.equal(markusStandingTier(19), 'quiet');
  assert.equal(markusStandingTier(20), 'noted');
  assert.equal(markusStandingTier(39), 'noted');
  assert.equal(markusStandingTier(40), 'due');
  assert.equal(markusStandingTier(59), 'due');
  assert.equal(markusStandingTier(60), 'levying', '60 is the levy threshold, not a purge');
  assert.equal(markusStandingTier(1e9), 'levying');
  assert.equal(markusStandingTier(Number.NaN), 'quiet');
}],
  ['a purge is imminent only at the purge threshold and only in power', () => {
  assert.equal(markusPurgeImminent(inPower({ markusDispleasure: 99 })), false);
  assert.equal(markusPurgeImminent(inPower({ markusDispleasure: 60 })), false, 'levying is not purging');
  assert.equal(markusPurgeImminent(inPower({ markusDispleasure: 100 })), true);
  assert.equal(markusPurgeImminent(inPower({ markusDispleasure: 1e9 })), true, 'clamped before the check');
  assert.equal(markusPurgeImminent(inPower({ markusDispleasure: Number.NaN })), false);
  assert.equal(markusPurgeImminent(createInitialCampaign(PROFILE)), false, 'not in power');
  assert.equal(
    markusPurgeImminent(inPower({ markusDispleasure: undefined } as Partial<CampaignState>)),
    false
  );
}],
  ['an ended campaign is not charged rent', () => {
  const ended = inPower({ endingReached: 'companion_exile' });
  assert.equal(stepMarkusLedger(ended), ended);
}],
  ['the cycle pipeline settles the ledger without losing the cycle', () => {
  const start = inPower({
    markusDispleasure: 97,
    autonomousAgents: [agent('a1', 'Livia', 70), agent('a2', 'Brutus', 20)],
  });
  const out = advanceGlobalCycle(start);
  assert.equal(out.autonomousAgents.some((a) => a.id === 'a2'), false, 'the purge lands');
  assert.equal(out.markusDispleasure, 60);
  assert.match(out.markusBriefing, /closes an account/);
  assert.equal(out.endingReached ?? null, null);
}],
  ['25 takeover cycles stay bounded and collect at least one levy', () => {
  let campaign = inPower({ markusDispleasure: 0 });
  let sawLevy = false;
  for (let cycle = 0; cycle < 25; cycle += 1) {
    campaign = advanceGlobalCycle(campaign);
    const value = campaign.markusDispleasure;
    assert.ok(typeof value === 'number' && Number.isFinite(value), 'the meter stays finite');
    assert.ok(value >= 0 && value <= 100, `the meter stays bounded (got ${value})`);
    if (/Chancery’s Due/.test(campaign.markusBriefing)) sawLevy = true;
  }
  assert.ok(sawLevy, 'at least one levy is collected within 25 cycles');
}],
];













test('markusLedger.test.ts — 13 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'markusLedger.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
