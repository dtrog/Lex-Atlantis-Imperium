import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rollToFace } from './diceRoll';

test('rollToFace maps 0..1 to 1..sides deterministically', () => {
  assert.equal(rollToFace(0, 6), 1);
  assert.equal(rollToFace(0.999999, 6), 6);
  assert.equal(rollToFace(0.5, 6), 4);
  assert.equal(rollToFace(0, 100), 1);
  assert.equal(rollToFace(0.999999, 100), 100);
  assert.equal(rollToFace(0.25, 20), 6);
});

test('rollToFace clamps out-of-range results', () => {
  assert.equal(rollToFace(-0.5, 6), 1);
  assert.equal(rollToFace(1.5, 6), 6);
});
