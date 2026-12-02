import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  MUSIC_MOODS,
  buildPattern,
  getMoodConfig,
  noteToFreq,
  type MusicMood,
} from './musicEngine';

const MOODS: MusicMood[] = ['title', 'polity', 'wartable', 'combat', 'council', 'codex', 'world3d', 'armory', 'skills'];

test('every music mood has a coherent configuration', () => {
  for (const mood of MOODS) {
    const cfg = getMoodConfig(mood);
    assert.ok(cfg.scale.length >= 7, `${mood} has a full scale`);
    assert.ok(cfg.tempoBpm > 0 && cfg.tempoBpm < 200, `${mood} has a sane tempo`);
    assert.equal(cfg.percussionPattern.length, 8, `${mood} has an 8-step percussion pattern`);
    for (const layer of ['pad', 'choir', 'harp', 'drums', 'bell'] as const) {
      assert.ok(cfg.layers[layer] >= 0 && cfg.layers[layer] <= 1, `${mood}.${layer} is in 0..1`);
    }
  }
  assert.equal(Object.keys(MUSIC_MOODS).length, MOODS.length);
});

test('moods differ meaningfully (not too similar)', () => {
  const tempos = new Set(MOODS.map((m) => getMoodConfig(m).tempoBpm));
  const roots = new Set(MOODS.map((m) => getMoodConfig(m).rootMidi));
  assert.ok(tempos.size >= 4, 'tempos vary across moods');
  assert.ok(roots.size >= 3, 'tonal centers vary across moods');
});

test('noteToFreq maps concert pitch and octaves correctly', () => {
  assert.ok(Math.abs(noteToFreq(69) - 440) < 0.001, 'A4 = 440Hz');
  assert.ok(Math.abs(noteToFreq(81) - 880) < 0.001, 'A5 = 880Hz');
  assert.ok(Math.abs(noteToFreq(57) - 220) < 0.001, 'A3 = 220Hz');
});

test('buildPattern is deterministic and stays within the scale', () => {
  const a = buildPattern(42, 7, 16);
  const b = buildPattern(42, 7, 16);
  assert.deepEqual(a, b, 'same seed yields the same contour');
  assert.equal(a.length, 16);
  assert.ok(a.every((n) => n >= 0 && n < 7), 'all indices are valid scale degrees');
  const c = buildPattern(43, 7, 16);
  assert.notDeepEqual(a, c, 'a different seed yields a different contour');
});
