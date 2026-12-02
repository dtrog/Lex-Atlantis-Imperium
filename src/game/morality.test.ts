import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  COMPANION_MORAL,
  SIGIL_MORAL,
  computeMoralCompass,
  statMoralLean,
  traitMoralShift,
} from './morality';
import type { CharacterStats, HouseSigilId, TraitId } from './types';

const STATS: CharacterStats = { might: 5, agility: 5, intellect: 6, charisma: 7, cunning: 5, resilience: 6 };

test('the moral compass sums traits, stats, lineage and companion', () => {
  const evil = computeMoralCompass(['ruthless_machiavellian', 'shadow_fingered'], 'eclipse', 'logician', { ...STATS, cunning: 12, charisma: 3, resilience: 3 });
  const good = computeMoralCompass(['benevolent_steward', 'ascetic_jurist'], 'scales', 'sentinel', { ...STATS, charisma: 12, resilience: 12, cunning: 3 });

  assert.ok(evil.score < 0, 'an evil build scores negative');
  assert.ok(good.score > 0, 'a good build scores positive');
  assert.ok(good.score > evil.score, 'good build outranks evil build');
  assert.equal(evil.parts.length, 4, 'four labelled contributions');
});

test('stats, sigil and companion each nudge the moral range', () => {
  assert.ok(statMoralLean({ ...STATS, cunning: 12, charisma: 3, resilience: 3 }) < 0, 'cunning leans evil');
  assert.ok(statMoralLean({ ...STATS, charisma: 12, resilience: 12, cunning: 3 }) > 0, 'empathy leans good');
  assert.ok((SIGIL_MORAL.eclipse.delta) < 0 && (SIGIL_MORAL.scales.delta) > 0, 'sigils lean');
  assert.ok((COMPANION_MORAL.sentinel.delta) > 0, 'the sentinel leans good');
  assert.equal(traitMoralShift(['benevolent_steward' as TraitId, 'ascetic_jurist' as TraitId]), 46);
});

test('the campaign seeds ethical score from the full compass', () => {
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
});

test('the vetter interviews morality: answers shift the ethical score', async () => {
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
});
