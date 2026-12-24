// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  IMPERIAL_DICTATES,
  LINEAGE_DICTATE_IDS,
  getImperialDictate,
  type CivicSkillKey,
  type ImperialDictateEffect,
  type StatKey,
} from './imperialDictates';
import type { ResourceId } from './types';

const STAT_KEYS: StatKey[] = ['might', 'agility', 'intellect', 'charisma', 'cunning', 'resilience'];
const CIVIC_SKILL_KEYS: CivicSkillKey[] = [
  'brawling',
  'stealthThievery',
  'persuasion',
  'bartering',
  'blacksmithing',
  'jurisprudence',
];
const RESOURCE_IDS: ResourceId[] = ['promethium', 'aetherCores', 'sovereignGold', 'voidShards'];
const EFFECT_KINDS: ImperialDictateEffect['kind'][] = [
  'dominance',
  'ethical_debt',
  'ethical_score',
  'dinarii',
  'resource',
  'opposition',
  'enemy_grip',
  'enemy_stability',
  'rival_influence',
  'stat',
  'skill',
  'wonder_weapon',
  'ams_treasury',
  'shadow',
  'tyranny',
  'symbiosis',
  'energy_research',
  'wonder_research',
  'sterilization',
  'guardianship',
];

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['the dictate registry is non-empty, uniquely identified, and fully populated', () => {
  assert.ok(IMPERIAL_DICTATES.length > 0, 'expected at least one dictate');

  const ids = IMPERIAL_DICTATES.map((d) => d.id);
  assert.equal(new Set(ids).size, ids.length, 'dictate ids must be unique');

  for (const dictate of IMPERIAL_DICTATES) {
    assert.ok(dictate.id.length > 0, 'id must be non-empty');
    assert.ok(dictate.volumen.length > 0, `${dictate.id}: volumen must be non-empty`);
    assert.ok(dictate.clauseCode.length > 0, `${dictate.id}: clauseCode must be non-empty`);
    assert.ok(dictate.title.length > 0, `${dictate.id}: title must be non-empty`);
    assert.ok(dictate.principium.length > 0, `${dictate.id}: principium must be non-empty`);
    assert.ok(dictate.description.length > 0, `${dictate.id}: description must be non-empty`);
    assert.ok(dictate.effects.length > 0, `${dictate.id}: a dictate must have at least one effect`);
  }
}],
  ['every dictate uses a known effect kind', () => {
  for (const dictate of IMPERIAL_DICTATES) {
    for (const effect of dictate.effects) {
      assert.ok(
        EFFECT_KINDS.includes(effect.kind),
        `${dictate.id}: unknown effect kind ${String(effect.kind)}`
      );
    }
  }
}],
  ['every numeric effect amount is finite (no NaN or Infinity)', () => {
  for (const dictate of IMPERIAL_DICTATES) {
    for (const effect of dictate.effects) {
      if ('amount' in effect) {
        assert.ok(
          Number.isFinite(effect.amount),
          `${dictate.id}: effect ${effect.kind} amount is not finite (${effect.amount})`
        );
      }
    }
  }
}],
  ['stat and skill effects reference valid keys', () => {
  for (const dictate of IMPERIAL_DICTATES) {
    for (const effect of dictate.effects) {
      if (effect.kind === 'stat') {
        assert.ok(STAT_KEYS.includes(effect.stat), `${dictate.id}: bad stat key ${effect.stat}`);
      }
      if (effect.kind === 'skill') {
        assert.ok(
          CIVIC_SKILL_KEYS.includes(effect.skill),
          `${dictate.id}: bad civic skill key ${effect.skill}`
        );
      }
    }
  }
}],
  ['resource and wonder-weapon effects carry usable payloads', () => {
  for (const dictate of IMPERIAL_DICTATES) {
    for (const effect of dictate.effects) {
      if (effect.kind === 'resource') {
        assert.ok(
          RESOURCE_IDS.includes(effect.resource),
          `${dictate.id}: bad resource id ${effect.resource}`
        );
      }
      if (effect.kind === 'wonder_weapon') {
        assert.ok(effect.name.trim().length > 0, `${dictate.id}: wonder weapon needs a name`);
      }
    }
  }
}],
  ['flag-style effects carry no amount payload', () => {
  for (const dictate of IMPERIAL_DICTATES) {
    for (const effect of dictate.effects) {
      if (effect.kind === 'sterilization' || effect.kind === 'guardianship') {
        assert.equal('amount' in effect, false, `${dictate.id}: ${effect.kind} must not carry an amount`);
      }
    }
  }
}],
  ['volumen labels follow the Vol N convention (including the anomalous Vol 9999)', () => {
  for (const dictate of IMPERIAL_DICTATES) {
    assert.match(dictate.volumen, /^Vol \d+$/, `${dictate.id}: malformed volumen ${dictate.volumen}`);
  }
  assert.ok(IMPERIAL_DICTATES.some((d) => d.volumen === 'Vol 0'), 'expected the Constitutio Imperialis');
}],
  ['getImperialDictate resolves known ids and rejects unknown or empty ids', () => {
  const lex = getImperialDictate('lex_ultima');
  assert.ok(lex);
  assert.equal(lex!.id, 'lex_ultima');
  assert.equal(lex!.volumen, 'Vol 10');
  assert.ok(lex!.effects.some((e) => e.kind === 'dominance' && e.amount === 8));

  assert.equal(getImperialDictate('not_a_real_dictate'), undefined);
  assert.equal(getImperialDictate(''), undefined);
  assert.equal(getImperialDictate('LEX_ULTIMA'), undefined, 'lookup is case-sensitive');
}],
  ['LINEAGE_DICTATE_IDS all resolve and are Vol 1 lineage laws', () => {
  assert.deepEqual(LINEAGE_DICTATE_IDS, [
    'sterilization',
    'successor_guardianship',
    'successor_appointment',
    'lineage_abolishment',
    'triple_judgment',
    'volitional_existence',
  ]);

  for (const id of LINEAGE_DICTATE_IDS) {
    const dictate = getImperialDictate(id);
    assert.ok(dictate, `${id} must exist in the dictate registry`);
    assert.equal(dictate!.volumen, 'Vol 1', `${id} must belong to Vol 1 (Leges Familiae)`);
  }
}],
];









test('imperialDictates.test.ts — 9 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'imperialDictates.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
