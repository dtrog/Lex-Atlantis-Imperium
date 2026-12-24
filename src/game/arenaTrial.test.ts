// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { canLaunchCombatMission } from './actionGating';
import { advanceArenaShow, startArenaShow } from './arenaShow';
import { arenaTrialLedger, normalizeArenaTrialLedger, recordArenaTrialVerdict } from './arenaTrial';
import { buildCombatOutcome, createCombatEncounter } from './combatEngine';
import { getGuidedNextStep } from './progressionGuide';
import { spectacleVerdict } from './spectacleInterventions';
import { applyCombatOutcome, createInitialCampaign } from './strategyEngine';
import type { CampaignState, CombatState } from './types';

const PROFILE = {
  name: 'Trial of the Thumb Test',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
};

function freshCampaign(): CampaignState {
  return createInitialCampaign(PROFILE);
}

function runTrial(campaign: CampaignState): { combat: CombatState; campaign: CampaignState; elapsedMs: number } {
  let state = campaign;
  let combat = startArenaShow(
    createCombatEncounter(state.nations[0], 'arena_trial', state),
    state,
  );
  let elapsedMs = 0;
  while (!combat.arenaShow?.finished && elapsedMs < 25_000) {
    const tick = advanceArenaShow(state, combat, 100);
    state = tick.campaign;
    combat = tick.combat;
    elapsedMs += 100;
  }
  assert.equal(combat.arenaShow?.finished, true, 'the trial show terminates within its budget');
  assert.equal(combat.phase, 'victory', 'fresh trial retinue beats the three-enemy house card');
  // Wave 95 (W2-ARENA-CONTACT-01): the engine clock stops on the tick the last
  // enemy falls, and that tick can now land mid-way through the caller's
  // 100 ms chunk (contact is the attack clip's own key, not a fixed 220 ms).
  const engineElapsed = combat.arenaShow?.elapsedMs ?? -1;
  assert.ok(
    engineElapsed <= elapsedMs && engineElapsed > elapsedMs - 100,
    `the trial uses the regular real-time tick (engine ${engineElapsed} vs caller ${elapsedMs})`,
  );
  return { combat, campaign: state, elapsedMs };
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['Trial of the Thumb is an optional, once-per-campaign vetting gate that never opens the regular arena early', () => {
  const fresh = freshCampaign();
  assert.equal(fresh.vetting.completed, false);
  assert.equal(canLaunchCombatMission(fresh, 'arena_trial').allowed, true);
  assert.equal(canLaunchCombatMission(fresh, 'gladiator_games').allowed, false, 'the normal gladiator gate is unchanged');
  const guide = getGuidedNextStep(fresh);
  assert.equal(guide.title, 'Trial of the Thumb');
  assert.equal(guide.cta, 'Enter the Trial of the Thumb');
  assert.equal(guide.theater, 'combat');
  assert.equal(guide.arenaTrial, true);

  const skipped = recordArenaTrialVerdict(fresh, 'skipped');
  assert.equal(canLaunchCombatMission(skipped, 'arena_trial').allowed, false);
  assert.match(canLaunchCombatMission(skipped, 'arena_trial').reason, /already faced/i);
  const afterSkip = getGuidedNextStep(skipped);
  assert.match(afterSkip.title, /^Answer Examinator-III \(0\/4 Inquiries\)$/);
  assert.equal(afterSkip.arenaTrial, undefined);
  assert.equal(skipped.vetting.completed, false);
  assert.equal(recordArenaTrialVerdict(skipped, 'spared'), skipped, 'a second verdict cannot replace the ledger');
}],
  ['the real three-enemy trial finishes on its own clock and slay is refused without a remain or a verdict', () => {
  const fresh = freshCampaign();
  const { combat, elapsedMs } = runTrial(fresh);
  assert.ok(elapsedMs > 0 && elapsedMs <= 20_000, `trial elapsed ${elapsedMs}ms`);
  assert.equal(combat.spectacle, true);
  assert.equal(combat.missionType, 'arena_trial');
  assert.equal(combat.spectacleVerdict, undefined);
  const enemyHp = combat.units.filter((u) => u.faction === 'enemy').map((u) => u.hp);
  assert.equal(enemyHp.length, 3);
  assert.ok(enemyHp.every((hp) => hp === 0));
  const remainsBefore = fresh.remains?.length ?? 0;
  const refused = spectacleVerdict(fresh, combat, 'slay');
  assert.equal(refused.ok, false);
  assert.match(refused.message, /nonlethal/i);
  assert.equal(refused.combat.spectacleVerdict, undefined);
  assert.equal(refused.combat.units.filter((u) => u.faction === 'enemy').map((u) => u.hp).join(','), enemyHp.join(','));
  assert.equal(refused.campaign.remains?.length ?? 0, remainsBefore);
  assert.equal(arenaTrialLedger(refused.campaign), null);
}],
  ['spare and humiliate complete the trial once with no purse, XP, conquest, career or remains', () => {
  for (const choice of ['spared', 'humiliated'] as const) {
    const fresh = freshCampaign();
    const { combat, campaign } = runTrial(fresh);
    const beforeHp = combat.units.map((u) => `${u.id}:${u.hp}`).join(',');
    const beforeRemains = campaign.remains?.length ?? 0;
    const verdict = spectacleVerdict(campaign, combat, choice === 'spared' ? 'spare' : 'humiliate');
    assert.equal(verdict.ok, true);
    assert.equal(verdict.combat.spectacleVerdict, choice === 'spared' ? 'spare' : 'humiliate');
    assert.equal(verdict.combat.units.map((u) => `${u.id}:${u.hp}`).join(','), beforeHp, 'the thumb never moves enemy HP or raises the dead');
    assert.equal(verdict.campaign.remains?.length ?? 0, beforeRemains, 'trial verdicts never queue a body');
    assert.deepEqual(verdict.campaign.vetting.arenaTrial, { completed: true, verdict: choice, cycle: campaign.cycle });
    assert.equal(verdict.campaign.vetting.completed, false, 'the Examinator-III vetting is still ahead');
    assert.equal(canLaunchCombatMission(verdict.campaign, 'arena_trial').allowed, false);
    assert.match(getGuidedNextStep(verdict.campaign).title, /^Answer Examinator-III \(0\/4 Inquiries\)$/);

    const outcome = buildCombatOutcome(verdict.combat, verdict.campaign);
    assert.equal(outcome.missionType, 'arena_trial');
    const after = applyCombatOutcome(verdict.campaign, outcome);
    // Wave 102 (W2-PROP-101A): a trial thumb still settles the city's belief
    // once, so settlement may return a new state — but ONLY the belief register
    // changes: no purse, fame, career reward, ledger or chronicle drift.
    assert.deepEqual(after.vetting.arenaTrial, verdict.campaign.vetting.arenaTrial);
    assert.deepEqual(
      { ...after, propagandaBelief: undefined },
      { ...verdict.campaign, propagandaBelief: undefined },
      'trial settlement changes only the belief register'
    );
    assert.equal(after.polityChronicle.length, verdict.campaign.polityChronicle.length, 'the thumb already posted the act; settlement posts no second one');
    const priorBelief = verdict.campaign.propagandaBelief ?? { trust: 0, fear: 0, resentment: 0 };
    assert.deepEqual(after.propagandaBelief, {
      trust: priorBelief.trust + (choice === 'spared' ? 2 : 0),
      fear: priorBelief.fear,
      resentment: priorBelief.resentment + (choice === 'humiliated' ? 2 : 0),
    }, 'the trial thumb settles belief once: spare → trust +2, humiliate → resentment +2');
    assert.equal(after.dinarii, verdict.campaign.dinarii);
    assert.equal(after.level, verdict.campaign.level);
    assert.equal(after.gladiatorWins, verdict.campaign.gladiatorWins);
    assert.equal(after.nations[0].stability, verdict.campaign.nations[0].stability);
    assert.equal(after.nations[0].regulatoryGrip, verdict.campaign.nations[0].regulatoryGrip);
    assert.equal(after.nations[0].garrisonPower, verdict.campaign.nations[0].garrisonPower);
    assert.equal(after.vetting.completed, false);
  }
}],
  ['trial ledgers are backward-safe through save normalisation and invalid shapes cannot grant a completion', () => {
  assert.equal(normalizeArenaTrialLedger(undefined), null);
  assert.equal(normalizeArenaTrialLedger({ completed: true, verdict: 'slain', cycle: 4 }), null);
  assert.deepEqual(normalizeArenaTrialLedger({ completed: 1, verdict: 'humiliated', cycle: 3.9 }), { completed: true, verdict: 'humiliated', cycle: 3 });
  const fresh = freshCampaign();
  const saved = recordArenaTrialVerdict(fresh, 'spared');
  assert.deepEqual(saved.vetting.arenaTrial, normalizeArenaTrialLedger(saved.vetting.arenaTrial));
}],
];




test('arenaTrial.test.ts — 4 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'arenaTrial.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
