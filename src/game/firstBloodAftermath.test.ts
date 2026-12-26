// @consolidated-by scripts/consolidate-tests.mjs
/**
 * Wave 95 · W2-FIRSTBLOOD-AFTERMATH-01 — the battle summary must tell the
 * Mädchen bout's story truthfully. `firstBloodAftermath` is a read-only
 * derivation over the campaign pair the settlement already produced: the
 * sovereign's XP never moves (+0 under the old tile), the heir's does, the
 * First Blood write is one-time and the ladder is the blood-rite record.
 * No rule, purse, gate or ledger is changed by any assertion here.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { BattleSummary } from '../components/BattleSummary';
import { createInitialCampaign, applyCombatOutcome, firstBloodAftermath } from './strategyEngine';
import { buildCombatOutcome, createCombatEncounter } from './combatEngine';
import { madchenBloodlust } from './madchenOperations';
import { madchenBloodRiteRecord, nextMadchenBloodRite } from './madchenBloodRites';
import { ARENA_XP_WIN } from './fighterProgression';
import type { CampaignState, CombatOutcome, DynastyHeir, SpectacleVerdict } from './types';
import type { FirstBloodAftermath } from './strategyEngine';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

const GIRL_ID = 'heir_blade';
const GIRL_NAME = 'Lyra Corvus';

function heir(overrides: Partial<DynastyHeir> = {}): DynastyHeir {
  return {
    id: GIRL_ID,
    name: GIRL_NAME,
    gender: 'female',
    stats: { might: 6, agility: 6, intellect: 5, charisma: 5, cunning: 4, resilience: 5 },
    generation: 2,
    bornCycle: 0,
    ageCycles: 20,
    parentSpouseName: 'Livia Vex',
    inheritedTraitIds: [],
    potentialStats: {},
    doctrineFocus: 'Martial',
    isDesignatedHeir: false,
    tutoringLevel: 0,
    affinity: 40,
    politicalStance: 'Civic Reform',
    autonomyMood: 'Harmonious',
    willingToJoinMission: true,
    psyche: 100,
    madchen: { enrolled: true, trainingCycles: 4, graduated: false },
    combatXp: 0,
    combatLevel: 1,
    ...overrides,
  };
}

function maleUnterkind(id: string, name = `Branded Child ${id}`) {
  return { id, name, ageCycles: 5, brand: 'Unterkind' as const, gender: 'male' as const };
}

function fresh(overrides: Partial<CampaignState> = {}): CampaignState {
  const base = createInitialCampaign(PROFILE);
  return { ...base, dinarii: 1000, dynasty: { ...base.dynasty, heirs: [heir()] }, unterkind: [], ...overrides };
}

interface Settled {
  before: CampaignState;
  after: CampaignState;
  outcome: CombatOutcome;
  aftermath: FirstBloodAftermath | null;
}

/** One real settlement (buildCombatOutcome on a forced terminal phase), with no patched numbers. */
function settleBout(
  campaign: CampaignState,
  options: { verdict?: SpectacleVerdict; defeat?: boolean; victim?: { id: string; name: string; gender: 'male' | 'female' } } = {}
): Settled {
  const victim = options.victim ?? maleUnterkind(`blood_${campaign.cycle}_${(campaign.unterkind ?? []).length}`);
  const state = createCombatEncounter(campaign.nations[0], 'gladiator_games', campaign, {
    spectator: true,
    spectatorBout: {
      category: 'unterkind_practice',
      fighter: { kind: 'madchen', id: GIRL_ID, name: GIRL_NAME, heirId: GIRL_ID },
      victim: { kind: 'unterkind', id: victim.id, name: victim.name, gender: victim.gender },
    },
  });
  const ended = {
    ...state,
    phase: options.defeat ? ('defeat' as const) : ('victory' as const),
    ...(options.verdict === undefined ? {} : { spectacleVerdict: options.verdict }),
  };
  const outcome = buildCombatOutcome(ended, campaign);
  assert.equal(outcome.victory, !options.defeat, 'the seeded bout reaches the expected terminal phase');
  assert.equal(outcome.spectatorBout?.fighter.kind, 'madchen');
  const after = applyCombatOutcome(campaign, outcome);
  return { before: campaign, after, outcome, aftermath: firstBloodAftermath(campaign, after, outcome) };
}

const VICTIM = maleUnterkind('blood_male_first');

// The three Thumb outcomes stay separate named cases; the body runs once per verdict.
const runVerdictCase = (verdict: SpectacleVerdict | undefined) => (): void => {
  const before = fresh({ cycle: 4, unterkind: [VICTIM] });
  const { after, aftermath } = settleBout(before, { verdict });
  assert.equal(after.dynasty.heirs[0].madchen?.firstBloodCycle, before.cycle);
  assert.ok(aftermath);
  assert.equal(aftermath!.firstBloodSealedNow, true);
  assert.equal(aftermath!.firstBloodSealed, true);
  assert.equal(aftermath!.verdict, verdict ?? 'none');
  assert.equal(aftermath!.bloodlustAfter, 22);
  assert.equal(aftermath!.ladderAfter, 1);
  assert.equal(aftermath!.returnToLadder, true);
};

const CASES: Array<[caseName: string, run: () => void]> = [
  ['a Polity First Blood win narrates the heir’s settlement: sealed once, +40 heir XP, bloodlust 22, 1/4 ladder', () => {
  const before = fresh({ unterkind: [VICTIM] });
  assert.equal(before.xp, before.xp, 'sanity');
  const { after, outcome, aftermath } = settleBout(before, { verdict: 'slay' });
  assert.ok(aftermath, 'a Mädchen bout always yields an aftermath');
  const a = aftermath!;
  const girl = after.dynasty.heirs.find((h) => h.id === GIRL_ID)!;

  assert.equal(aftermath === null, false);
  assert.equal(a.fighterName, GIRL_NAME);
  assert.equal(a.heirId, GIRL_ID);
  assert.equal(a.victory, true);
  assert.equal(a.verdict, 'slay');
  assert.match(a.verdictLine, /Thumb down/i);
  assert.equal(a.victimName, outcome.spectatorBout?.victim?.name, 'the narrated victim is the one the settlement actually fought');

  // First Blood is sealed now — the same one-time field the ladder reads.
  assert.equal(girl.madchen?.firstBloodCycle, before.cycle);
  assert.equal(a.firstBloodSealedNow, true);
  assert.equal(a.firstBloodSealed, true);
  assert.equal(a.firstBloodCycle, before.cycle);

  // The old modal diffed sovereign XP (unchanged). The heir is who earned XP.
  assert.equal(after.xp, before.xp, 'the sovereign gains no XP on a Mädchen bout');
  assert.equal(a.heirXpBefore, 0);
  assert.equal(a.heirXpAfter, ARENA_XP_WIN);
  assert.equal(a.heirXpGained, ARENA_XP_WIN);
  assert.equal(a.heirXpGained, 40, 'ARENA_XP_WIN is the non-zero heir delta the summary shows');
  assert.equal(a.heirXpGained, (girl.combatXp ?? 0) - 0, 'the delta equals the settled heir combatXp');
  assert.equal(a.heirLevelBefore, 1);
  assert.equal(a.heirLevelAfter, girl.combatLevel);

  // Bloodlust and the ladder move exactly as the settlement wrote them.
  assert.equal(a.bloodlustBefore, 0);
  assert.equal(a.bloodlustAfter, 22);
  assert.equal(a.bloodlustAfter, madchenBloodlust(girl));
  assert.equal(a.bloodlustGained, 22);
  assert.equal(a.ladderBefore, 0);
  assert.equal(a.ladderAfter, 1);
  assert.equal(a.ladderAfter, madchenBloodRiteRecord(girl).completed);
  assert.equal(a.ladderTotal, 4);
  assert.equal(a.nextRiteTitle, 'Second Blood');
  assert.equal(a.nextRiteTitle, nextMadchenBloodRite(girl)?.title);
  assert.equal(a.nextRiteRequirements.length, 1);
  assert.deepEqual(
    a.nextRiteRequirements.map((r) => [r.label, r.current, r.required, r.met]),
    [['Slay two Unterkind in one bout', 0, 1, false]]
  );
  assert.match(a.nextRiteRequirementLine ?? '', /Slay two Unterkind in one bout 0\/1/);
  assert.equal(a.returnToLadder, true, 'Continue closes onto Domus → Lineage');
  assert.match(a.briefing, /First Blood is sealed against the male Unterkind/i);
  assert.equal(a.briefing, after.markusBriefing, 'the summary and Markus carry the same line');
  assert.equal(a.purseDelta, after.dinarii - before.dinarii, 'the denarii delta is unchanged by the derivation');
  assert.ok(a.purseDelta > 0, 'the settlement purse still pays');
}],
  ['the victory still seals First Blood with spare thumb — the rule is unchanged', runVerdictCase('spare')],
  ['the victory still seals First Blood with humiliate thumb — the rule is unchanged', runVerdictCase('humiliate')],
  ['the victory still seals First Blood with no thumb — the rule is unchanged', runVerdictCase(undefined)],
  ['a second bout never re-seals First Blood: cycle stays 1, XP +40 again, bloodlust 22 → 30, ladder holds at 1/4', () => {
  const one = maleUnterkind('blood_one');
  const two = maleUnterkind('blood_two');
  const first = settleBout(fresh({ unterkind: [one, two] }), { verdict: 'slay' });
  assert.equal(first.after.dynasty.heirs[0].madchen?.firstBloodCycle, first.before.cycle);
  const second = settleBout(first.after, { verdict: 'spare' });
  const a = second.aftermath!;
  const girl = second.after.dynasty.heirs.find((h) => h.id === GIRL_ID)!;

  assert.equal(girl.madchen?.firstBloodCycle, first.before.cycle, 'firstBloodCycle is not rewritten');
  assert.equal(a.firstBloodSealedNow, false, 'the second win does not claim to seal it again');
  assert.equal(a.firstBloodSealed, true);
  assert.equal(a.firstBloodCycle, first.before.cycle);
  assert.equal(a.heirXpBefore, 40);
  assert.equal(a.heirXpAfter, 80);
  assert.equal(a.heirXpGained, 40);
  assert.equal(a.bloodlustBefore, 22);
  assert.equal(a.bloodlustAfter, 30);
  assert.equal(a.bloodlustGained, 8, 'later wins feed bloodlust by 8');
  assert.equal(a.ladderAfter, 1, 'Second Blood still awaits its bloodRite:2 double execution');
  assert.equal(a.nextRiteTitle, 'Second Blood');
  assert.deepEqual(
    a.nextRiteRequirements.map((r) => [r.label, r.current, r.required, r.met]),
    [['Slay two Unterkind in one bout', 0, 1, false]]
  );
  assert.match(a.briefing, /bloodlust rises to 30/i);
}],
  ['a third ordinary bout no longer advances the ladder — Second Blood now waits for a marked bloodRite:2 bout', () => {
  let campaign = fresh({
    unterkind: [maleUnterkind('blood_a'), maleUnterkind('blood_b'), maleUnterkind('blood_c')],
  });
  campaign = settleBout(campaign, { verdict: 'slay' }).after;
  campaign = settleBout(campaign, { verdict: 'spare' }).after;
  const third = settleBout(campaign, { verdict: 'humiliate' });
  const a = third.aftermath!;
  assert.equal(a.ladderBefore, 1);
  assert.equal(a.ladderAfter, 1, 'ordinary slays and humiliations no longer advance rites 2–3');
  assert.equal(a.nextRiteTitle, 'Second Blood');
  assert.equal(a.firstBloodSealedNow, false);
  assert.equal(a.firstBloodSealed, true);
  assert.equal(a.bloodlustAfter, 38, 'each ordinary win adds 8: 22 after the first, 30 after the second, 38 after the third');
  assert.equal(a.heirXpGained, 40);
}],
  ['a win over a female Unterkind narrates the honest non-seal: First Blood still awaits', () => {
  const female = { ...maleUnterkind('blood_female'), gender: 'female' as const };
  const before = fresh({ unterkind: [female] });
  const { after, aftermath } = settleBout(before, { verdict: 'slay', victim: female });
  const a = aftermath!;
  assert.equal(after.dynasty.heirs[0].madchen?.firstBloodCycle, undefined);
  assert.equal(a.firstBloodSealedNow, false);
  assert.equal(a.firstBloodSealed, false);
  assert.equal(a.firstBloodCycle, null);
  assert.equal(a.ladderBefore, 0);
  assert.equal(a.ladderAfter, 0);
  assert.equal(a.nextRiteTitle, 'First Blood');
  assert.equal(a.bloodlustAfter, 8, 'a later win adds 8 bloodlust even when the female Unterkind cannot seal First Blood');
  assert.equal(a.heirXpGained, 40);
  assert.match(a.briefing, /First Blood still awaits/i);
}],
  ['a defeat narrates no seal, no heir XP and does not promise the ladder', () => {
  const before = fresh({ unterkind: [VICTIM] });
  const { after, aftermath } = settleBout(before, { defeat: true });
  const a = aftermath!;
  assert.equal(after.dynasty.heirs.some((h) => h.id === GIRL_ID), false, 'a fallen Mädchen leaves the roster');
  assert.equal(a.victory, false);
  assert.equal(a.verdict, 'none');
  assert.match(a.verdictLine, /fell on the sand/i);
  assert.equal(a.firstBloodSealedNow, false);
  assert.equal(a.firstBloodSealed, false);
  assert.equal(a.heirXpGained, 0);
  assert.equal(a.heirXpAfter, a.heirXpBefore);
  assert.equal(a.bloodlustGained, 0);
  assert.equal(a.ladderAfter, a.ladderBefore);
  assert.equal(a.returnToLadder, false);
}],
  ['non-Mädchen bouts return null and the derivation never mutates either campaign', () => {
  const before = fresh({ unterkind: [VICTIM] });
  const state = createCombatEncounter(before.nations[0], 'gladiator_games', before);
  const won = { ...state, phase: 'victory' as const };
  const outcome = buildCombatOutcome(won, before);
  const after = applyCombatOutcome(before, outcome);
  assert.equal(outcome.spectatorBout?.fighter.kind, undefined);
  assert.equal(firstBloodAftermath(before, after, outcome), null, 'a non-Mädchen show yields no aftermath block');

  const madchen = settleBout(before, { verdict: 'slay' });
  const frozenBefore = JSON.stringify(madchen.before);
  const frozenAfter = JSON.stringify(madchen.after);
  const again = firstBloodAftermath(madchen.before, madchen.after, buildCombatOutcome({ ...state }, before));
  // the second derivation is for a different (non-Mädchen) outcome — null.
  assert.equal(again, null);
  assert.equal(JSON.stringify(madchen.before), frozenBefore, 'the before campaign is untouched');
  assert.equal(JSON.stringify(madchen.after), frozenAfter, 'the after campaign is untouched');
}],
  ['a pre-rites graduate (graduated:true, the E2E seed) still reads 4/4 by the legacy rule — First Blood is sealed once, briefing says four bloods are sealed', () => {
  const legacy = fresh({ unterkind: [VICTIM], dynasty: { ...fresh().dynasty, heirs: [heir({ madchen: { enrolled: true, trainingCycles: 4, graduated: true } })] } });
  const { after, aftermath } = settleBout(legacy, { verdict: 'slay' });
  const girl = after.dynasty.heirs.find((h) => h.id === GIRL_ID)!;
  const a = aftermath!;
  assert.equal(girl.madchen?.firstBloodCycle, legacy.cycle, 'First Blood is written for the legacy Elite too');
  assert.equal(after.xp, legacy.xp, 'the sovereign still gains no XP');
  assert.equal(a.firstBloodSealedNow, true);
  assert.equal(a.firstBloodSealed, true);
  assert.equal(a.heirXpGained, 40);
  assert.equal(a.bloodlustAfter, 22);
  assert.equal(a.ladderAfter, madchenBloodRiteRecord(girl).completed, 'the summary echoes the settlement record verbatim');
  assert.equal(a.ladderAfter, 4, 'madchenBloodRiteRecord keeps a pre-rites graduate at 4/4 (legacy rule, unchanged)');
  assert.equal(a.nextRiteTitle, null);
  assert.equal(a.nextRiteRequirementLine, null);
  assert.match(a.briefing, /Four bloods are sealed/i, 'the pre-existing briefing already carries the legacy 4/4 line');
  assert.equal(a.returnToLadder, true, 'Continue still opens her ladder/card');
}],
  ['BattleSummary renders the aftermath block: "First Blood sealed", +40 heir XP, 1/4 ladder — never an XP Gained +0 tile', () => {
  const before = fresh({ unterkind: [VICTIM] });
  const { after, aftermath } = settleBout(before, { verdict: 'slay' });
  const html = renderToStaticMarkup(
    React.createElement(BattleSummary, {
      victory: true,
      xpEarned: after.xp - before.xp,
      dinariiEarned: after.dinarii - before.dinarii,
      levelBefore: 1,
      levelAfter: 1,
      skillPointsGained: 0,
      newMaxAp: 2,
      aftermath,
      onDismiss: () => {},
    })
  );
  assert.equal(after.xp - before.xp, 0, 'the old tile had only +0 to show');
  assert.ok(html.includes('data-testid="firstblood-aftermath"'), 'the aftermath block is rendered');
  assert.ok(html.includes('data-testid="firstblood-aftermath-seal"'));
  assert.match(html, /First Blood sealed · cycle 1/);
  assert.match(html, /\+40/, 'the non-zero heir XP delta is shown');
  assert.match(html, /1\/4 sealed/);
  assert.match(html, /Next: Second Blood/);
  assert.match(html, /Slay two Unterkind in one bout 0\/1/);
  assert.ok(html.includes('data-testid="battle-summary-heir-xp"'), 'the XP tile is the heir tile');
  assert.equal(html.includes('data-testid="battle-summary-xp"'), false, 'the sovereign XP Gained tile is gone on this path');
  assert.ok(html.includes('data-testid="firstblood-aftermath-continue-hint"'), 'Continue offers the Mädchen ladder');
  assert.match(html, /Domus → Lineage/);
  assert.match(html, />Continue<\/button>/);
  assert.equal(/data-testid="battle-summary-heir-xp"[^>]*>\+40</.test(html), true, 'the visible XP tile shows the non-zero heir delta, not +0');
  assert.equal(/>XP Gained<\/div>/.test(html), false, 'no bare XP Gained label survives the Mädchen aftermath');
  // Without an aftermath the legacy summary is exactly the old XP tile.
  const legacy = renderToStaticMarkup(
    React.createElement(BattleSummary, {
      victory: true,
      xpEarned: 30,
      dinariiEarned: 40,
      levelBefore: 1,
      levelAfter: 1,
      skillPointsGained: 0,
      newMaxAp: 2,
      onDismiss: () => {},
    })
  );
  assert.ok(legacy.includes('data-testid="battle-summary-xp"'), 'non-Mädchen bouts keep the XP Gained tile');
  assert.equal(legacy.includes('data-testid="firstblood-aftermath"'), false);
  assert.equal(legacy.includes('firstblood-aftermath-continue-hint'), false);
  assert.match(legacy, />Continue<\/button>/);
}],
];

test('firstBloodAftermath.test.ts — 11 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'firstBloodAftermath.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
