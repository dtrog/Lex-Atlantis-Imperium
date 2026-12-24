// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { getMoodConfig, MUSIC_MOODS } from './musicEngine';

const read = (file: string) => readFileSync(file, 'utf8');

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['world3d and combat music carry the hostile crowd ambience layer', () => {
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
}],
  ['battle transition, ink outlines and gothic arena dressing are wired in the live world', () => {
  const world = read('src/components/ImperiumWorld3DView.tsx');
  for (const token of [
    'addInkOutline',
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
  assert.ok(read('src/components/scene3d/inkOutline.ts').includes('EdgesGeometry'), 'the shared ink pass owns EdgesGeometry');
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
}],
  ['examinator speech approach and verdict SFX are wired through the deterministic engine callbacks', () => {
  const app = read('src/App.tsx');
  assert.ok(app.includes('audioEngine.playVettingVerdict(result.accepted)'));
  assert.ok(app.includes("onLaunchVettingDuel={() =>"));
  const audio = read('src/game/audio.ts');
  assert.ok(audio.includes('public playBattleCall()'));
  assert.ok(audio.includes('public playVettingVerdict(accepted: boolean)'));
  const world = read('src/components/ImperiumWorld3DView.tsx');
  assert.ok(world.includes('VETTING_AGENT_INTERACT_RADIUS = 4.4'));
  assert.ok(world.includes('nearExaminatorRef.current = nextNearExaminator'));
}],
  ['the world cue bus, hostile chords and louder score are wired', () => {
  const world = read('src/components/ImperiumWorld3DView.tsx');
  const audio = read('src/game/audio.ts');
  const music = read('src/game/musicEngine.ts');
  for (const cue of ["playWorldCue('ground_click'", "playWorldCue('footstep')", "playWorldCue('landmark')", "playWorldCue('zone'", "playWorldCue('examinator')"]) {
    assert.ok(world.includes(cue), `world plays ${cue}`);
  }
  assert.ok(
    world.includes("if (id === 'madchen') audioEngine.playWorldCue('madchen_yard')"),
    'the Mädchen Yard cue fires when jumping to its landmark',
  );
  assert.ok(audio.includes('public playWorldCue('));
  assert.ok(music.includes('MOOD_CHORD_PROGRESSIONS'));
  assert.ok(music.includes('this.master.gain.value = this.muted ? 0 : 0.55'));
  assert.ok(music.includes('this.barIndex'), 'four-bar harmony advances');
  const worldAudioTest = read('src/game/worldAudio.test.ts');
  assert.ok(worldAudioTest.includes('examinatorSting'));
}],
  ['Wave 2 audio remainder: whisper, crowd verdict/humour, Cursus audio and ducking are wired', () => {
  const audio = read('src/game/audio.ts');
  const music = read('src/game/musicEngine.ts');
  const arenaAudioSrc = read('src/game/arenaAudio.ts');
  const arena = read('src/components/CombatArena3D.tsx');
  const race = read('src/components/RaceTrack3D.tsx');

  // playWhisper + the shared score-duck hook.
  assert.ok(audio.includes('public playWhisper()'));
  assert.ok(audio.includes("playFilteredTone(196, 146.83, 0.2, 'sawtooth', 0.055, 560, 0)"));
  assert.ok(audio.includes('public duckMusic('));
  assert.ok(audio.includes('public onMusicDuck('));
  assert.ok(audio.includes('this.duckMusic(0.35, 1000, 700)'), 'the battle call ducks the score');
  assert.ok(audio.includes('this.duckMusic(0.5, 550, 500)'), 'the verdict ducks the score');
  assert.ok(music.includes('public duck('));
  assert.ok(music.includes('audioEngine.onMusicDuck('));
  assert.ok(arenaAudioSrc.includes('audioEngine.duckMusic(duck[0], duck[1], duck[2])'));

  // Arena: verdict boo/murmur, comical-rig laugh, and the delayed start horn.
  assert.ok(arena.includes('arenaCrowdForVerdict(crowdView.id)'));
  assert.ok(arena.includes('arenaAudio.playArenaCrowd(cue)'));
  assert.ok(arena.includes("arenaAudio.playArenaCrowd('laugh')"));
  assert.ok(arena.includes('arenaGearSummaryForCombat(campaign, combat, combat.spectatorBout)'));
  assert.ok(arena.includes('ARENA_START_CUE_DELAY_MS = 1150'));
  assert.ok(arena.includes('ARENA_START_CUE_REDUCED_MS = 280'));
  assert.ok(arena.includes('reducedMotion ? ARENA_START_CUE_REDUCED_MS : ARENA_START_CUE_DELAY_MS'));

  // Cursus: every crowd reaction kind maps to the mob + start/finish stings.
  assert.ok(race.includes('arenaCrowdForReaction(reaction.kind)'));
  assert.ok(race.includes('arenaAudio.playArenaCrowd(crowdVoice)'));
  assert.ok(race.includes('arenaAudio.startArenaAmbience(raceAmbienceIntensityRef.current)'));
  assert.ok(race.includes("arenaAudio.playArenaHorn('start')"));
  assert.ok(race.includes("arenaAudio.playArenaHorn(houseWon ? 'victory' : 'defeat')"));
  assert.ok(race.includes("arenaAudio.playArenaCrowd(houseWon ? 'cheer' : 'gasp')"));
  assert.ok(race.includes('arenaAudio.setArenaAmbience(raceAmbienceIntensity)'));
  assert.ok(race.includes('arenaAudio.stopArenaAmbience()'));

  // The crowd bed grew stereo halves + vocal formants with no new asset.
  assert.ok(arenaAudioSrc.includes('createStereoPanner'));
  assert.ok(arenaAudioSrc.includes('freq: 620, q: 4'));
  assert.ok(arenaAudioSrc.includes('freq: 1320, q: 5'));
  assert.ok(arenaAudioSrc.includes('export function arenaCrowdForReaction('));
  assert.ok(arenaAudioSrc.includes('export function arenaCrowdForVerdict('));

  // The new focused suite pins the whisper + duck contract.
  assert.ok(read('src/game/audioEngine.test.ts').includes('playWhisper'));
}],
];





test('civicAtmosphere.test.ts — 5 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'civicAtmosphere.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
