import test from 'node:test';
import assert from 'node:assert/strict';
import {
  HUMILIATION_PROP_DEFS,
  HUMILIATION_PROP_IDS,
  assignHumiliationProps,
  humiliationProp,
  shuffleHumiliationProps,
} from './arenaHumiliation';

function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

test('the Humiliation deck supplies five distinct, non-lethal arena props with stage lines', () => {
  assert.equal(HUMILIATION_PROP_IDS.length, 5);
  assert.equal(new Set(HUMILIATION_PROP_IDS).size, 5);
  assert.deepEqual([...HUMILIATION_PROP_IDS].sort(), [
    'cap_and_bells',
    'diaper_of_shame',
    'pacifier_scepter',
    'pram_of_the_fallen',
    'rubber_chicken',
  ]);
  assert.equal(new Set(HUMILIATION_PROP_DEFS.map((prop) => prop.label)).size, 5);
  for (const prop of HUMILIATION_PROP_DEFS) {
    assert.ok(prop.moveName.length > 3, prop.id + ' has a move title');
    assert.ok(prop.windup.length > 12, prop.id + ' has a wind-up line');
    assert.ok(prop.crowdLine.length > 8, prop.id + ' has a mocking crowd line');
    assert.equal(humiliationProp(prop.id), prop);
  }
});

test('a shuffle is a permutation of the whole deck and a seeded shuffle repeats', () => {
  const first = shuffleHumiliationProps(seededRandom(20261223));
  assert.deepEqual(first.map((prop) => prop.id), shuffleHumiliationProps(seededRandom(20261223)).map((prop) => prop.id));
  assert.deepEqual([...first.map((prop) => prop.id)].sort(), [...HUMILIATION_PROP_IDS].sort());
  const other = shuffleHumiliationProps(seededRandom(7));
  assert.ok(first.some((prop, index) => prop.id !== other[index].id), 'the deck order varies with the random draw');
});

test('every fallen opponent gets one matching prop; no prop repeats until the five-card deck cycles', () => {
  const victims = Array.from({ length: 7 }, (_, index) => ({ id: 'enemy_' + index, name: 'Fallen ' + index }));
  const dealt = assignHumiliationProps(victims, seededRandom(99));
  assert.equal(dealt.length, 7);
  assert.deepEqual(dealt.map((entry) => entry.unitId), victims.map((victim) => victim.id));
  assert.deepEqual(dealt.map((entry) => entry.name), victims.map((victim) => victim.name));
  assert.equal(new Set(dealt.slice(0, 5).map((entry) => entry.propId)).size, 5, 'the first pass deals all five without replacement');
  for (const entry of dealt) {
    assert.equal(entry.propLabel, humiliationProp(entry.propId).label);
    assert.ok(HUMILIATION_PROP_IDS.includes(entry.propId));
  }
  assert.deepEqual(assignHumiliationProps([], seededRandom(1)), [], 'an empty fallen list yields no invented target');
});
