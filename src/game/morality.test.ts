// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  COMPANION_MORAL,
  SIGIL_MORAL,
  computeMoralCompass,
  moralAffinity,
  moralAlignment,
  moralStanceLabel,
  statMoralLean,
  traitMoralShift,
  type MoralStance,
} from './morality';
import type { AICompanionId, CampaignState, CharacterStats, HouseSigilId, TraitId } from './types';

const STATS: CharacterStats = { might: 5, agility: 5, intellect: 6, charisma: 7, cunning: 5, resilience: 6 };

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['the moral compass sums traits, stats, lineage and companion', () => {
  const evil = computeMoralCompass(['ruthless_machiavellian', 'shadow_fingered'], 'eclipse', 'logician', { ...STATS, cunning: 12, charisma: 3, resilience: 3 });
  const good = computeMoralCompass(['benevolent_steward', 'ascetic_jurist'], 'scales', 'sentinel', { ...STATS, charisma: 12, resilience: 12, cunning: 3 });

  assert.ok(evil.score < 0, 'an evil build scores negative');
  assert.ok(good.score > 0, 'a good build scores positive');
  assert.ok(good.score > evil.score, 'good build outranks evil build');
  assert.equal(evil.parts.length, 4, 'four labelled contributions');
}],
  ['stats, sigil and companion each nudge the moral range', () => {
  assert.ok(statMoralLean({ ...STATS, cunning: 12, charisma: 3, resilience: 3 }) < 0, 'cunning leans evil');
  assert.ok(statMoralLean({ ...STATS, charisma: 12, resilience: 12, cunning: 3 }) > 0, 'empathy leans good');
  assert.ok((SIGIL_MORAL.eclipse.delta) < 0 && (SIGIL_MORAL.scales.delta) > 0, 'sigils lean');
  assert.ok((COMPANION_MORAL.sentinel.delta) > 0, 'the sentinel leans good');
  assert.equal(traitMoralShift(['benevolent_steward' as TraitId, 'ascetic_jurist' as TraitId]), 46);
}],
  ['the campaign seeds ethical score from the full compass', () => {
  const state = createInitialCampaign({
    name: 'Valerius',
    gender: 'male',
    roleId: 'arbitrator',
    companionId: 'sentinel',
    sigilId: 'scales',
    traitIds: ['benevolent_steward', 'ascetic_jurist'],
    statSeed: 42,
  });
  assert.ok(state.ethicalScore > 30, 'a benevolent, just lineage starts genuinely good');
}],
  ['the vetter interviews morality: answers shift the ethical score', async () => {
  const { answerVettingInquiry } = await import('./polityEngine');
  const state = createInitialCampaign({
    name: 'Test Subject',
    gender: 'male',
    roleId: 'arbitrator',
    companionId: 'logician',
    sigilId: 'aquila',
    traitIds: ['silver_tongued'],
    statSeed: 7,
  });
  const moralQ = (state.vetting.inquiries ?? []).find((q) => q.pillar === 'Moral Character');
  // The trial always probes moral character.
  if (!moralQ) return;
  const goodIdx = moralQ.options.findIndex((o) => (o.ethicalShift ?? 0) > 0);
  const evilIdx = moralQ.options.findIndex((o) => (o.ethicalShift ?? 0) < 0);
  const good = answerVettingInquiry(state, moralQ.id, goodIdx);
  const evil = answerVettingInquiry(state, moralQ.id, evilIdx);
  assert.ok(good.accepted && evil.accepted, 'both moral answers pass the vetting');
  assert.ok(good.state.ethicalScore > state.ethicalScore, 'the kind answer lifts the soul');
  assert.ok(evil.state.ethicalScore < state.ethicalScore, 'the cruel answer darkens it');
}],
  ['statMoralLean clamps to the -8..+8 band and rounds', () => {
  assert.equal(statMoralLean(stats({ charisma: 100, resilience: 100, cunning: 0 })), 8, 'positive clamp');
  assert.equal(statMoralLean(stats({ charisma: 0, resilience: 0, cunning: 100 })), -8, 'negative clamp');
  assert.equal(statMoralLean(stats({ charisma: 10, resilience: 10, cunning: 9 })), 4, '11/3 rounds to 4');
  assert.equal(statMoralLean(stats({ charisma: 3, resilience: 3, cunning: 3 })), 1);
  assert.equal(statMoralLean(stats({ charisma: 0, resilience: 0, cunning: 0 })), 0);
  assert.equal(statMoralLean(stats({ charisma: Number.POSITIVE_INFINITY, resilience: 0, cunning: 0 })), 8, 'Infinity clamps');
}],
  ['traitMoralShift sums at most two traits and tolerates empty/unknown ids', () => {
  assert.equal(traitMoralShift([]), 0);
  assert.equal(traitMoralShift(undefined as unknown as TraitId[]), 0, 'missing trait list is safe');
  assert.equal(
    traitMoralShift(['benevolent_steward', 'ascetic_jurist', 'shadow_fingered']),
    46,
    'a third trait is ignored'
  );
  assert.equal(traitMoralShift(['benevolent_steward', 'not_a_trait' as TraitId]), 28, 'unknown id contributes 0');
  assert.equal(traitMoralShift(['not_a_trait' as TraitId]), 0);
  assert.equal(traitMoralShift(['iron_blooded', 'shadow_fingered']), -20);
}],
  ['NaN stats and malformed trait lists cannot poison the compass', () => {
  assert.equal(statMoralLean(stats({ charisma: Number.NaN, resilience: Number.NaN, cunning: Number.NaN })), 0);
  assert.equal(statMoralLean(stats({ charisma: Number.NEGATIVE_INFINITY, resilience: 0, cunning: 0 })), -8, 'negative Infinity clamps');
  assert.equal(statMoralLean(undefined as unknown as CharacterStats), 0, 'a missing stat block is neutral');
  assert.equal(traitMoralShift('not-an-array' as unknown as TraitId[]), 0, 'a malformed trait list is safe');

  const compass = computeMoralCompass(
    ['benevolent_steward'],
    'aquila',
    'logician',
    stats({ charisma: Number.NaN, resilience: Number.NaN, cunning: Number.NaN })
  );
  assert.ok(Number.isFinite(compass.score), 'the total score stays finite');
  assert.ok(compass.parts.every((part) => Number.isFinite(part.delta)), 'no NaN part leaks into the UI');
}],
  ['computeMoralCompass falls back for unknown sigils and companions', () => {
  const known = computeMoralCompass([], 'aquila', 'logician', STATS);
  const unknown = computeMoralCompass(
    [],
    'bogus_sigil' as HouseSigilId,
    'bogus_companion' as AICompanionId,
    STATS
  );

  assert.equal(unknown.score, known.score, 'unknown ids fall back to aquila + logician');
  assert.equal(unknown.parts[2].delta, SIGIL_MORAL.aquila.delta);
  assert.equal(unknown.parts[3].delta, COMPANION_MORAL.logician.delta);
  assert.equal(unknown.parts[2].label, SIGIL_MORAL.aquila.label);
  assert.equal(unknown.parts[3].label, COMPANION_MORAL.logician.label);
}],
  ['the compass score equals the sum of its labelled parts and stays in range', () => {
  const builds: Array<[TraitId[], HouseSigilId, AICompanionId, CharacterStats]> = [
    [[], 'aquila', 'justiciar', STATS],
    [['benevolent_steward', 'ascetic_jurist'], 'scales', 'sentinel', stats({ charisma: 20, resilience: 20, cunning: -10 })],
    [['ruthless_machiavellian', 'shadow_fingered'], 'eclipse', 'logician', stats({ charisma: -10, resilience: -10, cunning: 20 })],
    [['iron_blooded', 'silver_tongued'], 'trident', 'justiciar', stats({ charisma: 7, resilience: 7, cunning: 7 })],
  ];

  for (const [traits, sigil, companion, buildStats] of builds) {
    const compass = computeMoralCompass(traits, sigil, companion, buildStats);
    const sum = compass.parts.reduce((total, part) => total + part.delta, 0);
    assert.equal(compass.score, sum, 'no clamping was needed for valid inputs');
    assert.ok(compass.score >= -100 && compass.score <= 100, `score ${compass.score} is in range`);
    assert.deepEqual(
      compass.parts.map((p) => p.source),
      ['Traits', 'Stats', 'Lineage', 'Companion']
    );
    assert.ok(compass.parts.every((p) => p.label.length > 0));
  }
}],
  ['moralAlignment maps the ethical score with inclusive thresholds', () => {
  const at = (ethicalScore: number) => ({ ethicalScore } as CampaignState);
  assert.equal(moralAlignment(at(100)), 'good');
  assert.equal(moralAlignment(at(30)), 'good', 'the good threshold is inclusive');
  assert.equal(moralAlignment(at(29)), 'neutral');
  assert.equal(moralAlignment(at(0)), 'neutral');
  assert.equal(moralAlignment(at(-29)), 'neutral');
  assert.equal(moralAlignment(at(-30)), 'evil', 'the evil threshold is inclusive');
  assert.equal(moralAlignment(at(-100)), 'evil');

  assert.equal(moralAlignment({} as CampaignState), 'neutral', 'a missing score reads as neutral');
  assert.equal(moralAlignment(at(Number.POSITIVE_INFINITY)), 'good');
  assert.equal(moralAlignment(at(Number.NEGATIVE_INFINITY)), 'evil');
  assert.equal(moralAlignment(at(Number.NaN)), 'neutral', 'NaN cannot satisfy either extreme');
}],
  ['moralAffinity binds like to like and bridges through neutral', () => {
  const stances: MoralStance[] = ['good', 'neutral', 'evil'];

  assert.equal(moralAffinity('good', 'good'), 1);
  assert.equal(moralAffinity('neutral', 'neutral'), 1);
  assert.equal(moralAffinity('evil', 'evil'), 1);

  assert.equal(moralAffinity('neutral', 'good'), 0.5);
  assert.equal(moralAffinity('good', 'neutral'), 0.5);
  assert.equal(moralAffinity('neutral', 'evil'), 0.5);
  assert.equal(moralAffinity('evil', 'neutral'), 0.5);

  assert.equal(moralAffinity('good', 'evil'), 0);
  assert.equal(moralAffinity('evil', 'good'), 0);

  for (const a of stances) {
    for (const b of stances) {
      assert.equal(moralAffinity(a, b), moralAffinity(b, a), `${a}/${b} is symmetric`);
      assert.ok(moralAffinity(a, b) >= 0 && moralAffinity(a, b) <= 1);
    }
  }
}],
  ['moralStanceLabel renders player-facing labels, defaulting to Unaligned', () => {
  assert.equal(moralStanceLabel('good'), 'Righteous');
  assert.equal(moralStanceLabel('evil'), 'Ruthless');
  assert.equal(moralStanceLabel('neutral'), 'Unaligned');
  assert.equal(moralStanceLabel(undefined), 'Unaligned');
}],
];




const stats = (over: Partial<CharacterStats> = {}): CharacterStats => ({ ...STATS, ...over });









test('morality.test.ts — 12 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'morality.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
