import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { getMoodConfig, MUSIC_MOODS } from './musicEngine';

const read = (file: string) => readFileSync(file, 'utf8');

test('world3d and combat music carry the hostile crowd ambience layer', () => {
  for (const mood of ['world3d', 'combat'] as const) {
    const cfg = getMoodConfig(mood);
    assert.ok((cfg.ambience ?? 0) > 0.2, `${mood} has a hostile ambience bed`);
    assert.ok(cfg.layers.choir >= 0.1, `${mood} keeps the gothic choir`);
    assert.ok(cfg.percussionPattern.some((hit) => hit === 1), `${mood} has war drums`);
  }
  assert.equal(MUSIC_MOODS.world3d.name, 'Vigil of Ash');
  assert.equal(MUSIC_MOODS.world3d.tempoBpm, 62);
  const music = read('src/game/musicEngine.ts');
  assert.ok(music.includes('private crowdSwell('));
  assert.ok(music.includes('private ironClank('));
});

test('battle transition, ink outlines and gothic arena dressing are wired in the live world', () => {
  const world = read('src/components/ImperiumWorld3DView.tsx');
  for (const token of [
    'addInkOutline',
    'EdgesGeometry',
    'PANEM ET CIRCENSES',
    'MORS VEL GLORIA',
    'arenaCrowdBobbers',
    'eclipseRim',
    'skylineMat',
    'examinator_iii.glb',
    'markus_vellus.glb',
    'civic_citizen.glb',
  ]) {
    assert.ok(world.includes(token), `world includes ${token}`);
  }
  assert.ok(!world.includes('world-ink-wash'), 'the softening ink-wash overlay is removed');
  const transition = read('src/components/BattleTransition.tsx');
  assert.ok(transition.includes('data-testid="battle-transition"'));
  assert.ok(transition.includes('data-mode={mode}'));
  assert.ok(transition.includes("mode: 'enter' | 'exit'"));
  const css = read('src/index.css');
  for (const key of ['battleTransitionSwirl', 'battleTransitionIris', 'battleTransitionTitle']) {
    assert.ok(css.includes(key), `stylesheet includes ${key}`);
  }
  assert.ok(!css.includes('.world-ink-wash'), 'the softening CSS wash is removed');
  const app = read('src/App.tsx');
  assert.ok(app.includes('<BattleTransition'), 'App mounts BattleTransition');
  assert.ok(app.includes('audioEngine.playBattleCall()'), 'battle transition sounds its war call');
});

test('examinator speech approach and verdict SFX are wired through the deterministic engine callbacks', () => {
  const app = read('src/App.tsx');
  assert.ok(app.includes('audioEngine.playVettingVerdict(result.accepted)'));
  assert.ok(app.includes("onLaunchVettingDuel={() =>"));
  const audio = read('src/game/audio.ts');
  assert.ok(audio.includes('public playBattleCall()'));
  assert.ok(audio.includes('public playVettingVerdict(accepted: boolean)'));
  const world = read('src/components/ImperiumWorld3DView.tsx');
  assert.ok(world.includes('VETTING_AGENT_INTERACT_RADIUS = 4.4'));
  assert.ok(world.includes('nearExaminatorRef.current = nextNearExaminator'));
});
