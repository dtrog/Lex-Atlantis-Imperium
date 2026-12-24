// @consolidated-by scripts/consolidate-tests.mjs
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  ARENA_AUDIO_LIMITS,
  ARENA_SFX_CUES,
  ARENA_SFX_RECIPES,
  arenaAmbienceGainForIntensity,
  arenaCueForBet,
  arenaCueForCrowd,
  arenaCueForHorn,
  arenaCueForIntervention,
  arenaCrowdForReaction,
  arenaCrowdForVerdict,
  arenaAudio,
  clampArenaIntensity,
  cueForArenaVisualEvent,
  getArenaAudioDiagnostics,
  type ArenaSfxCue,
} from './arenaAudio';
import { audioEngine } from './audio';

// ---------------------------------------------------------------------------
// Pure catalog tests
// ---------------------------------------------------------------------------

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['catalog exposes 20+ distinct cues with complete definitions', () => {
  assert.ok(ARENA_SFX_CUES.length >= 20, `expected 20+ cues, got ${ARENA_SFX_CUES.length}`);
  const ids = ARENA_SFX_CUES.map((definition) => definition.id);
  assert.equal(new Set(ids).size, ids.length, 'cue ids must be unique');
  for (const definition of ARENA_SFX_CUES) {
    assert.ok(definition.id.length > 0);
    assert.ok(definition.label.length > 0, `${definition.id} needs a label`);
    assert.ok(Number.isFinite(definition.durationMs) && definition.durationMs > 0, `${definition.id} duration`);
    assert.ok(definition.durationMs <= 3000, `${definition.id} duration must stay short`);
    assert.ok(Number.isFinite(definition.gain) && definition.gain > 0 && definition.gain <= 1.25, `${definition.id} gain`);
  }
}],
  ['catalog covers every required arena sound family', () => {
  const ids = new Set<string>(ARENA_SFX_CUES.map((definition) => definition.id));
  const required: readonly ArenaSfxCue[] = [
    'swing_light',
    'swing_heavy',
    'blade_clash',
    'shield_block',
    'impact_flesh',
    'impact_armor',
    'trident_thrust',
    'poleaxe_cleave',
    'beast_claw',
    'beast_bite',
    'beast_roar',
    'projectile_bolt',
    'cast_chime',
    'combo_boom',
    'knockout_drum',
    'crowd_cheer',
    'crowd_gasp',
    'crowd_boo',
    'crowd_murmur',
    'crowd_laugh',
    'coin_stake',
    'coin_win',
    'coin_lose',
    'intervention_dose',
    'intervention_sabotage',
    'intervention_unleash',
    'intervention_rally',
    'war_horn',
    'victory_fanfare',
    'defeat_drone',
    'brazier_swell',
  ];
  for (const id of required) assert.ok(ids.has(id), `missing required cue ${id}`);
  const families = new Set(ARENA_SFX_CUES.map((definition) => definition.family));
  for (const family of ['weapon', 'impact', 'beast', 'magic', 'crowd', 'coin', 'intervention', 'fanfare', 'ambience']) {
    assert.ok(families.has(family as never), `missing family ${family}`);
  }
}],
  ['every catalog cue has a non-empty, distinct procedural recipe', () => {
  const cues = ARENA_SFX_CUES.map((definition) => definition.id).sort();
  assert.deepEqual(Object.keys(ARENA_SFX_RECIPES).sort(), cues, 'recipe table must match the catalog exactly');
  const signatures = new Set<string>();
  for (const definition of ARENA_SFX_CUES) {
    const recipe = ARENA_SFX_RECIPES[definition.id];
    const tones = recipe.tones ?? [];
    const noises = recipe.noises ?? [];
    assert.ok(tones.length + noises.length > 0, `${definition.id} has no synthesis layers`);
    assert.ok(tones.length + noises.length <= 12, `${definition.id} has too many layers to stay bounded`);
    for (const tone of tones) {
      assert.ok(tone.dur > 0 && tone.dur <= 2.1, `${definition.id} tone duration`);
      assert.ok(tone.gain > 0 && tone.gain <= 0.4, `${definition.id} tone gain`);
      assert.ok(Number.isFinite(tone.freq) && tone.freq > 0, `${definition.id} tone frequency`);
    }
    for (const noise of noises) {
      assert.ok(noise.dur > 0 && noise.dur <= 2.1, `${definition.id} noise duration`);
      assert.ok(noise.gain > 0 && noise.gain <= 0.4, `${definition.id} noise gain`);
      assert.ok(Number.isFinite(noise.freq) && noise.freq > 0, `${definition.id} noise frequency`);
    }
    signatures.add(JSON.stringify(recipe));
  }
  assert.ok(signatures.size >= 20, `expected 20+ distinct recipes, got ${signatures.size}`);
}],
  ['recipes finish within their advertised duration (allowing tail headroom)', () => {
  for (const definition of ARENA_SFX_CUES) {
    const recipe = ARENA_SFX_RECIPES[definition.id];
    let maxEndSeconds = 0;
    for (const tone of recipe.tones ?? []) {
      maxEndSeconds = Math.max(maxEndSeconds, (tone.delay ?? 0) + tone.dur + 0.04);
    }
    for (const noise of recipe.noises ?? []) {
      maxEndSeconds = Math.max(maxEndSeconds, (noise.delay ?? 0) + noise.dur + 0.04);
    }
    const advertised = definition.durationMs / 1000;
    assert.ok(
      maxEndSeconds <= advertised + 0.6,
      `${definition.id} sounds for ${maxEndSeconds.toFixed(2)}s but advertises ${advertised.toFixed(2)}s`,
    );
  }
}],
  ['audio limits are sane bounds', () => {
  assert.ok(ARENA_AUDIO_LIMITS.maxActiveVoices >= 8 && ARENA_AUDIO_LIMITS.maxActiveVoices <= 64);
  assert.ok(ARENA_AUDIO_LIMITS.maxConcurrentCues >= 4);
  assert.ok(ARENA_AUDIO_LIMITS.defaultMinGapMs > 0);
  assert.ok(ARENA_AUDIO_LIMITS.ambienceMinGain > 0);
  assert.ok(ARENA_AUDIO_LIMITS.ambienceMaxGain > ARENA_AUDIO_LIMITS.ambienceMinGain);
  assert.ok(ARENA_AUDIO_LIMITS.masterGain > 0 && ARENA_AUDIO_LIMITS.masterGain <= 1);
}],
  ['corrupt / missing visual events map to no cues and never throw', () => {
  const corrupt: unknown[] = [
    null,
    undefined,
    0,
    42,
    'attack',
    true,
    [],
    () => {},
    {},
    { kind: null },
    { kind: 12 },
    { kind: { bad: true } },
    { kind: 'attack' },
    { kind: 'attack', label: { not: 'a string' } },
    { kind: 'hit', shieldDamage: 'a lot', label: 99 },
    { kind: 'attack', label: 'x'.repeat(100000) },
    { kind: 'attack', label: '💥'.repeat(5000) },
    { kind: 'totally_unknown' },
    { kind: 'move' },
  ];
  for (const event of corrupt) {
    assert.doesNotThrow(() => cueForArenaVisualEvent(event as never));
    const cues = cueForArenaVisualEvent(event as never);
    assert.ok(Array.isArray(cues));
    for (const cue of cues) assert.ok(cue in ARENA_SFX_RECIPES);
  }
  assert.deepEqual(cueForArenaVisualEvent(null), []);
  assert.deepEqual(cueForArenaVisualEvent({ kind: 'totally_unknown' }), []);

  const throwing = Object.defineProperty({}, 'kind', {
    get() {
      throw new Error('corrupt event getter');
    },
  });
  assert.doesNotThrow(() => cueForArenaVisualEvent(throwing));
  assert.deepEqual(cueForArenaVisualEvent(throwing), []);
}],
  ['attack events map weapon labels and styles to distinct cues', () => {
  const cases: Array<[Record<string, unknown>, ArenaSfxCue[]]> = [
    [{ kind: 'attack', label: '1 Gladius slash' }, ['swing_light']],
    [{ kind: 'attack', label: '2 Spear thrust' }, ['swing_light']],
    [{ kind: 'attack', label: '1 Trident thrust' }, ['trident_thrust']],
    [{ kind: 'attack', label: '1 Trident thrust — power strike' }, ['trident_thrust']],
    [{ kind: 'attack', label: '1 Poleaxe cleave' }, ['poleaxe_cleave']],
    [{ kind: 'attack', label: '1 War maul slam' }, ['swing_heavy']],
    [{ kind: 'attack', label: '1 Gladius slash — power strike', isAoE: true }, ['swing_heavy']],
    [{ kind: 'attack', label: '1 Gladius slash', isAoE: true }, ['swing_light', 'swing_heavy']],
    [{ kind: 'attack', label: '1 Lion claw claw' }, ['beast_claw']],
    [{ kind: 'attack', label: '1 Wolf bite bite' }, ['beast_bite']],
    [{ kind: 'attack', label: '1 Beast roar' }, ['beast_roar']],
    [{ kind: 'attack', label: '1 Crossbow bolt' }, ['projectile_bolt']],
    [{ kind: 'attack', label: '1 Hex cast' }, ['cast_chime']],
    [{ kind: 'attack', label: '1 Hunter bow — power strike', isAoE: true }, ['projectile_bolt']],
    [{ kind: 'attack', label: '1 Unarmed strike' }, ['swing_light']],
  ];
  for (const [event, expected] of cases) {
    assert.deepEqual(cueForArenaVisualEvent(event), expected, `attack ${JSON.stringify(event)}`);
  }
}],
  ['elemental / special attacks layer only the intended extra cue', () => {
  assert.deepEqual(cueForArenaVisualEvent({ kind: 'attack', label: '1 Gladius slash', element: 'pyro' }), [
    'swing_light',
    'cast_chime',
  ]);
  assert.deepEqual(
    cueForArenaVisualEvent({ kind: 'attack', label: '1 Gladius slash — power strike', element: 'volt', isAoE: true }),
    ['swing_heavy', 'cast_chime'],
  );
  // Elemental arena attacks with a non-physical element and physical style stay physical.
  assert.deepEqual(cueForArenaVisualEvent({ kind: 'attack', label: '1 Gladius slash', element: 'physical' }), [
    'swing_light',
  ]);
  // A beast power strike is still a claw, not a heavy human swing.
  assert.deepEqual(
    cueForArenaVisualEvent({ kind: 'attack', label: '3 Lion claw claw — power strike', element: 'physical', isAoE: true }),
    ['beast_claw'],
  );
  // A cast special stays a cast.
  assert.deepEqual(cueForArenaVisualEvent({ kind: 'attack', label: '2 Hex cast — power strike', element: 'void', isAoE: true }), [
    'cast_chime',
  ]);
}],
  ['hit events distinguish shields, armour, flesh, blades and burning oil', () => {
  assert.deepEqual(cueForArenaVisualEvent({ kind: 'hit', label: 'Burning oil', element: 'pyro' }), ['brazier_swell']);
  assert.deepEqual(cueForArenaVisualEvent({ kind: 'hit', label: 'Burning oil', shieldDamage: 4 }), ['brazier_swell']);
  assert.deepEqual(cueForArenaVisualEvent({ kind: 'hit', label: '1 Gladius slash', shieldDamage: 7 }), [
    'shield_block',
    'impact_armor',
  ]);
  assert.deepEqual(cueForArenaVisualEvent({ kind: 'hit', label: '1 War maul slam' }), ['impact_armor']);
  assert.deepEqual(cueForArenaVisualEvent({ kind: 'hit', label: '3 Brazen plate' }), ['impact_armor']);
  assert.deepEqual(cueForArenaVisualEvent({ kind: 'hit', label: '1 Gladius slash' }), ['blade_clash', 'impact_flesh']);
  assert.deepEqual(cueForArenaVisualEvent({ kind: 'hit', label: '1 Trident thrust' }), ['trident_thrust']);
  assert.deepEqual(cueForArenaVisualEvent({ kind: 'hit', label: '1 Wolf bite bite' }), ['beast_bite']);
  assert.deepEqual(cueForArenaVisualEvent({ kind: 'hit' }), ['impact_flesh']);
  // A shield hit is not double-counted as a flesh hit.
  assert.ok(!cueForArenaVisualEvent({ kind: 'hit', shieldDamage: 3 }).includes('impact_flesh'));
}],
  ['non-attack event kinds map to their signature cues', () => {
  const cases: Array<[string, ArenaSfxCue[]]> = [
    ['combo', ['combo_boom']],
    ['defeat', ['knockout_drum']],
    ['heal', ['heal_glow']],
    ['shield', ['shield_block']],
    ['buff', ['buff_chime']],
    ['expose', ['expose_sting']],
    ['overwatch', ['overwatch_ping']],
    ['stun_recover', ['stun_ring']],
    ['move', []],
    ['unknown_kind', []],
  ];
  for (const [kind, expected] of cases) {
    assert.deepEqual(cueForArenaVisualEvent({ kind }), expected, `kind ${kind}`);
  }
  assert.deepEqual(cueForArenaVisualEvent({ kind: 'move' }, { includeMove: true }), ['move_step']);
  // Hit defeat flag alone does not add the drum; the engine emits a separate 'defeat' event.
  assert.ok(!cueForArenaVisualEvent({ kind: 'hit', defeated: true, label: '1 Gladius slash' }).includes('knockout_drum'));
}],
  ['event mapping is deterministic, de-duplicated, catalog-valid and capped', () => {
  const event = {
    id: 'show_3_1',
    kind: 'attack',
    label: '1 Gladius slash — power strike',
    element: 'pyro',
    isAoE: true,
  };
  const first = cueForArenaVisualEvent(event);
  assert.deepEqual(first, ['swing_heavy', 'cast_chime']);
  for (let i = 0; i < 5; i++) assert.deepEqual(cueForArenaVisualEvent(event), first);
  assert.equal(new Set(first).size, first.length, 'cues must be de-duplicated');
  assert.ok(first.length <= 4);
  for (const cue of first) assert.ok(cue in ARENA_SFX_RECIPES);

  // Hostile getters/proxies never escape the pure mapper.
  const hostile = new Proxy(
    { kind: 'combo' },
    {
      get() {
        throw new Error('nope');
      },
    },
  );
  assert.deepEqual(cueForArenaVisualEvent(hostile), []);
}],
  ['horn / crowd / intervention / bet mapping accepts the documented strings', () => {
  assert.equal(arenaCueForHorn('start'), 'war_horn');
  assert.equal(arenaCueForHorn('victory'), 'victory_fanfare');
  assert.equal(arenaCueForHorn('defeat'), 'defeat_drone');
  assert.equal(arenaCueForHorn('VICTORY'), 'victory_fanfare');
  assert.equal(arenaCueForHorn('unknown'), null);
  assert.equal(arenaCueForHorn(null), null);
  assert.equal(arenaCueForHorn(42), null);

  assert.equal(arenaCueForCrowd('cheer'), 'crowd_cheer');
  assert.equal(arenaCueForCrowd('gasp'), 'crowd_gasp');
  assert.equal(arenaCueForCrowd('boo'), 'crowd_boo');
  assert.equal(arenaCueForCrowd('murmur'), 'crowd_murmur');
  assert.equal(arenaCueForCrowd('laugh'), 'crowd_laugh');
  assert.equal(arenaCueForCrowd('polite golf clap'), null);
  assert.equal(arenaCueForCrowd({}), null);

  assert.equal(arenaCueForIntervention('dose'), 'intervention_dose');
  assert.equal(arenaCueForIntervention('sabotage'), 'intervention_sabotage');
  assert.equal(arenaCueForIntervention('unleash'), 'intervention_unleash');
  assert.equal(arenaCueForIntervention('rally'), 'intervention_rally');
  assert.equal(arenaCueForIntervention('DOSE'), 'intervention_dose');
  assert.equal(arenaCueForIntervention('unleash_beast'), 'intervention_unleash');
  assert.equal(arenaCueForIntervention('laurels'), 'intervention_rally');
  assert.equal(arenaCueForIntervention('chant'), 'intervention_rally');
  assert.equal(arenaCueForIntervention('alcohol'), 'intervention_dose');
  assert.equal(arenaCueForIntervention('chemical'), 'intervention_sabotage');
  assert.equal(arenaCueForIntervention('chimera'), 'intervention_unleash');
  assert.equal(arenaCueForIntervention('something_else'), null);
  assert.equal(arenaCueForIntervention(undefined), null);

  assert.equal(arenaCueForBet('stake'), 'coin_stake');
  assert.equal(arenaCueForBet('win'), 'coin_win');
  assert.equal(arenaCueForBet('lose'), 'coin_lose');
  assert.equal(arenaCueForBet('place_bet'), 'coin_stake');
  assert.equal(arenaCueForBet('payout'), 'coin_win');
  assert.equal(arenaCueForBet('refund'), null);
  assert.equal(arenaCueForBet(''), null);
}],
  ['intensity helpers clamp corrupt input and scale ambience monotonically', () => {
  assert.equal(clampArenaIntensity(0), 0);
  assert.equal(clampArenaIntensity(1), 1);
  assert.equal(clampArenaIntensity(5), 1);
  assert.equal(clampArenaIntensity(-3), 0);
  assert.equal(clampArenaIntensity(Number.NaN, 0.4), 0.4);
  assert.equal(clampArenaIntensity(undefined, 0.6), 0.6);
  assert.equal(clampArenaIntensity(Infinity, 0.2), 0.2);
  assert.equal(clampArenaIntensity('0.8' as never, 0.3), 0.3);
  assert.equal(clampArenaIntensity(0.5, Number.NaN), 0.5);

  const low = arenaAmbienceGainForIntensity(0);
  const mid = arenaAmbienceGainForIntensity(0.5);
  const high = arenaAmbienceGainForIntensity(1);
  assert.ok(low > 0 && low < mid && mid < high);
  assert.ok(Math.abs(low - ARENA_AUDIO_LIMITS.ambienceMinGain) < 1e-12);
  assert.ok(Math.abs(high - ARENA_AUDIO_LIMITS.ambienceMaxGain) < 1e-12);
  assert.equal(arenaAmbienceGainForIntensity(99), high);
  assert.equal(arenaAmbienceGainForIntensity(-99), low);
  assert.equal(arenaAmbienceGainForIntensity(Number.NaN), low);
}],
  ['facade calls are safe no-ops when Web Audio is unavailable', () => {
  assert.equal(typeof (globalThis as { window?: unknown }).window, 'undefined');
  assert.equal(getArenaAudioDiagnostics().contextState, null);

  assert.doesNotThrow(() => {
    arenaAudio.unlock();
    arenaAudio.startArenaAmbience(0.8);
    arenaAudio.setArenaAmbience(1);
    arenaAudio.setArenaAmbience(Number.NaN);
    arenaAudio.playArenaCue('swing_light');
    arenaAudio.playArenaCue('does_not_exist' as ArenaSfxCue);
    arenaAudio.playArenaCue(undefined as unknown as ArenaSfxCue);
    arenaAudio.playArenaVisualEvent({ kind: 'attack', label: '1 Trident thrust' });
    arenaAudio.playArenaVisualEvent({ kind: 'defeat' });
    arenaAudio.playArenaVisualEvent(null);
    arenaAudio.playArenaVisualEvent({ kind: 'combo' }, { volume: 0.5 });
    arenaAudio.playArenaHorn('start');
    arenaAudio.playArenaCrowd('gasp');
    arenaAudio.playArenaIntervention('dose');
    arenaAudio.playArenaBet('stake');
    arenaAudio.stopArenaAmbience();
    arenaAudio.stopArenaAudio();
  });

  assert.deepEqual(arenaAudio.playArenaVisualEvent({ kind: 'attack', label: '1 Trident thrust' }), ['trident_thrust']);
  assert.deepEqual(arenaAudio.playArenaVisualEvent({ kind: 'defeat' }), ['knockout_drum']);
  assert.deepEqual(arenaAudio.playArenaVisualEvent(null), []);

  const diagnostics = getArenaAudioDiagnostics();
  assert.equal(diagnostics.activeVoices, 0);
  assert.equal(diagnostics.ambienceRunning, false);
  assert.equal(diagnostics.ambienceWanted, false);
}],
  ['facade stays safe when window exists but AudioContext does not', () => {
  const scope = globalThis as unknown as { window?: unknown };
  scope.window = {};
  try {
    assert.doesNotThrow(() => {
      arenaAudio.unlock();
      arenaAudio.startArenaAmbience(0.4);
      arenaAudio.setArenaAmbience(0.7);
      arenaAudio.playArenaCue('combo_boom');
      arenaAudio.playArenaVisualEvent({ kind: 'combo' });
      arenaAudio.playArenaHorn('victory');
      arenaAudio.playArenaCrowd('cheer');
      arenaAudio.playArenaIntervention('rally');
      arenaAudio.playArenaBet('win');
      arenaAudio.stopArenaAmbience();
      arenaAudio.stopArenaAudio();
    });
    assert.equal(audioEngine.getAudioContext(), null);
    assert.equal(getArenaAudioDiagnostics().ambienceRunning, false);
    assert.equal(getArenaAudioDiagnostics().activeVoices, 0);
  } finally {
    delete scope.window;
  }
}],
  ['cursus crowd reactions and crowd-verdict bands map to arena crowd voices', () => {
  assert.equal(arenaCrowdForReaction('cheer'), 'cheer');
  assert.equal(arenaCrowdForReaction('gasp'), 'gasp');
  assert.equal(arenaCrowdForReaction('boo'), 'boo');
  assert.equal(arenaCrowdForReaction('laugh'), 'laugh');
  assert.equal(arenaCrowdForReaction('silence'), 'murmur');
  assert.equal(arenaCrowdForReaction('BOO'), 'boo');
  assert.equal(arenaCrowdForReaction('unknown'), null);
  assert.equal(arenaCrowdForReaction(null), null);
  assert.equal(arenaCrowdForReaction({}), null);

  assert.equal(arenaCrowdForVerdict('restless'), 'murmur');
  assert.equal(arenaCrowdForVerdict('bored'), 'boo');
  assert.equal(arenaCrowdForVerdict('BORED'), 'boo');
  assert.equal(arenaCrowdForVerdict('watchful'), null);
  assert.equal(arenaCrowdForVerdict('roaring'), null);
  assert.equal(arenaCrowdForVerdict('baying'), null);
  assert.equal(arenaCrowdForVerdict(null), null);
}],
  ['crowd ambience adds stereo halves and vocal formants, then tears down cleanly', async () => {
  audioEngine.setMuted(false);
  arenaAudio.stopArenaAudio();
  resetEngineContext();
  resetMockStats();
  installMockAudio();
  try {
    arenaAudio.startArenaAmbience(0.6);
    assert.equal(getArenaAudioDiagnostics().ambienceRunning, true);

    assert.ok(mockStats.panners.length >= 2, 'the crowd bed is split into stereo halves');
    const pans = mockStats.panners.map((panner) => panner.pan.value);
    assert.ok(pans.some((pan) => pan <= -0.5), 'a left half is panned left');
    assert.ok(pans.some((pan) => pan >= 0.5), 'a right half is panned right');

    const formants = mockStats.filters.filter(
      (filter) =>
        filter.type === 'bandpass' &&
        (Math.abs(filter.frequency.value - 620) < 1e-6 || Math.abs(filter.frequency.value - 1320) < 1e-6),
    );
    assert.equal(formants.length, 2, 'the 620 Hz / 1320 Hz vocal formant beds exist');
    assert.ok(formants.every((filter) => filter.Q.value >= 3.5), 'the formants are narrow Q peaks');
    assert.ok(mockStats.oscillators >= 7, 'each bed and the formants carry a modulation LFO (+ the drone)');

    arenaAudio.stopArenaAudio();
    assert.equal(getArenaAudioDiagnostics().ambienceRunning, false);
    await new Promise((resolve) => setTimeout(resolve, 400));
    assert.deepEqual(connectedNonMasterNodes(), [], 'stop tears down panners, formants and all');
  } finally {
    audioEngine.setMuted(false);
    arenaAudio.stopArenaAudio();
    delete (globalThis as unknown as { window?: unknown }).window;
  }
}],
  ['crowd ambience falls back to a mono bed when StereoPanner is unavailable', () => {
  const proto = MockAudioContext.prototype as unknown as { createStereoPanner?: () => MockStereoPannerNode };
  const original = proto.createStereoPanner;
  audioEngine.setMuted(false);
  arenaAudio.stopArenaAudio();
  resetEngineContext();
  resetMockStats();
  installMockAudio();
  delete proto.createStereoPanner;
  try {
    arenaAudio.startArenaAmbience(0.5);
    assert.equal(getArenaAudioDiagnostics().ambienceRunning, true);
    assert.equal(mockStats.panners.length, 0, 'no panner is created without the API');
    const formants = mockStats.filters.filter(
      (filter) => Math.abs(filter.frequency.value - 620) < 1e-6 || Math.abs(filter.frequency.value - 1320) < 1e-6,
    );
    assert.equal(formants.length, 2, 'the formant beds still build in mono');
    assert.ok(mockStats.gains.some((gain) => gain.connectedTargets.length > 0), 'the bed still reaches the master');
  } finally {
    proto.createStereoPanner = original;
    audioEngine.setMuted(false);
    arenaAudio.stopArenaAudio();
    delete (globalThis as unknown as { window?: unknown }).window;
  }
}],
  ['arena horns and crowd cues ask the score to duck; muted or throttled cues never do', () => {
  const ducks: Array<[number, number, number]> = [];
  const off = audioEngine.onMusicDuck((level, holdMs, releaseMs) => ducks.push([level, holdMs, releaseMs]));
  audioEngine.setMuted(false);
  arenaAudio.stopArenaAudio();
  resetEngineContext();
  resetMockStats();
  installMockAudio();
  try {
    arenaAudio.unlock();
    arenaAudio.playArenaHorn('start');
    assert.equal(ducks.length, 1, 'the war horn ducks the score once');
    assert.deepEqual(ducks[0], [0.32, 1100, 700]);

    arenaAudio.playArenaCrowd('boo');
    arenaAudio.playArenaCrowd('laugh');
    arenaAudio.playArenaCrowd('murmur');
    arenaAudio.playArenaCrowd('cheer');
    assert.equal(ducks.length, 5, 'each scheduled crowd cue ducks the score');
    assert.deepEqual(ducks[1], [0.5, 900, 600]);
    assert.deepEqual(ducks[2], [0.55, 500, 450]);
    assert.deepEqual(ducks[3], [0.62, 800, 600]);
    assert.deepEqual(ducks[4], [0.55, 850, 600]);

    // Unknown cues and a throttled repeat never reach the score bus.
    const before = ducks.length;
    arenaAudio.playArenaCue('not_a_cue' as ArenaSfxCue);
    arenaAudio.playArenaCrowd('boo'); // within crowd_boo's 900 ms min gap
    assert.equal(ducks.length, before, 'unknown or throttled cues do not duck');

    // Muted: no cue is scheduled and nothing is ducked.
    audioEngine.setMuted(true);
    const mutedBefore = ducks.length;
    arenaAudio.playArenaHorn('victory');
    arenaAudio.playArenaCrowd('gasp');
    assert.equal(ducks.length, mutedBefore, 'muted cues never ask for a duck');
  } finally {
    off();
    audioEngine.setMuted(false);
    arenaAudio.stopArenaAudio();
    delete (globalThis as unknown as { window?: unknown }).window;
  }
}],
  ['facade unlocks one shared AudioContext and schedules real voice layers', () => {
  audioEngine.setMuted(false);
  arenaAudio.stopArenaAudio();
  resetEngineContext();
  resetMockStats();
  installMockAudio();
  try {
    arenaAudio.unlock();
    const ctx = audioEngine.getAudioContext() as unknown as MockAudioContext;
    assert.ok(ctx instanceof MockAudioContext);
    assert.equal(mockStats.contexts, 1);

    const before = mockSourceCount();
    arenaAudio.playArenaCue('combo_boom');
    assert.ok(mockSourceCount() > before, 'a cue should create oscillator/noise layers');
    assert.ok(mockStats.oscillators > 0);
    assert.ok(mockStats.bufferSources > 0);

    assert.deepEqual(arenaAudio.playArenaVisualEvent({ kind: 'shield' }), ['shield_block']);
    assert.deepEqual(arenaAudio.playArenaVisualEvent(null), []);

    // Unknown / non-string cues are ignored without scheduling.
    const stable = mockSourceCount();
    arenaAudio.playArenaCue('not_a_cue' as ArenaSfxCue);
    arenaAudio.playArenaCue(undefined as unknown as ArenaSfxCue);
    assert.equal(mockSourceCount(), stable);

    // Repeated calls reuse the same context (never a context per cue).
    arenaAudio.playArenaCue('war_horn');
    arenaAudio.playArenaHorn('victory');
    arenaAudio.playArenaCrowd('boo');
    arenaAudio.playArenaIntervention('unleash');
    arenaAudio.playArenaBet('lose');
    assert.equal(mockStats.contexts, 1);
    assert.ok(mockSourceCount() > stable);
  } finally {
    arenaAudio.stopArenaAudio();
    delete (globalThis as unknown as { window?: unknown }).window;
  }
}],
  ['crowd ambience is a single looping bed whose gain scales with intensity', () => {
  audioEngine.setMuted(false);
  arenaAudio.stopArenaAudio();
  resetMockStats();
  installMockAudio();
  try {
    arenaAudio.startArenaAmbience(0.2);
    assert.equal(getArenaAudioDiagnostics().ambienceRunning, true);
    const sourcesAfterStart = mockSourceCount();
    assert.ok(sourcesAfterStart > 0, 'ambience must create looping noise sources');
    assert.ok(gainRampedTo(arenaAmbienceGainForIntensity(0.2)), 'ambience gain should ramp to the intensity target');

    // Starting again is idempotent: no extra loop nodes.
    arenaAudio.startArenaAmbience(0.2);
    assert.equal(mockSourceCount(), sourcesAfterStart);
    arenaAudio.startArenaAmbience(0.9);
    assert.equal(mockSourceCount(), sourcesAfterStart);
    assert.ok(gainRampedTo(arenaAmbienceGainForIntensity(0.9)));

    // The live crowd meter only re-ramps the existing bed.
    arenaAudio.setArenaAmbience(0.35);
    assert.equal(mockSourceCount(), sourcesAfterStart);
    assert.ok(gainRampedTo(arenaAmbienceGainForIntensity(0.35)));
    arenaAudio.setArenaAmbience(Number.NaN);
    arenaAudio.setArenaAmbience(1e9);
    arenaAudio.setArenaAmbience(-5);
    assert.equal(mockSourceCount(), sourcesAfterStart);
    assert.equal(getArenaAudioDiagnostics().ambienceRunning, true);

    arenaAudio.stopArenaAmbience();
    assert.equal(getArenaAudioDiagnostics().ambienceRunning, false);
    assert.equal(getArenaAudioDiagnostics().ambienceWanted, false);
    // Repeated stop is safe and does not create nodes.
    const afterStop = mockSourceCount();
    arenaAudio.stopArenaAmbience();
    assert.equal(mockSourceCount(), afterStop);

    // setArenaAmbience while stopped must not resurrect the bed.
    arenaAudio.setArenaAmbience(0.8);
    assert.equal(getArenaAudioDiagnostics().ambienceRunning, false);
    assert.equal(mockSourceCount(), afterStop);

    // A fresh start after a stop builds a new bed.
    arenaAudio.startArenaAmbience(0.5);
    assert.equal(getArenaAudioDiagnostics().ambienceRunning, true);
    assert.ok(mockSourceCount() > afterStop);
  } finally {
    arenaAudio.stopArenaAudio();
    delete (globalThis as unknown as { window?: unknown }).window;
  }
}],
  ['muting silences FX and ambience, and unmuting restores wanted ambience', () => {
  audioEngine.setMuted(false);
  arenaAudio.stopArenaAudio();
  resetMockStats();
  installMockAudio();
  try {
    arenaAudio.startArenaAmbience(0.7);
    assert.equal(getArenaAudioDiagnostics().ambienceRunning, true);
    const startedSources = mockSourceCount();

    audioEngine.setMuted(true);
    assert.equal(getArenaAudioDiagnostics().ambienceRunning, false, 'mute tears down the ambience bed');
    const mutedSources = mockSourceCount();

    arenaAudio.playArenaCue('combo_boom');
    arenaAudio.playArenaVisualEvent({ kind: 'attack', label: '1 Gladius slash' });
    arenaAudio.playArenaHorn('start');
    arenaAudio.startArenaAmbience(0.7);
    assert.equal(mockSourceCount(), mutedSources, 'no new voices may be scheduled while muted');
    assert.equal(getArenaAudioDiagnostics().activeVoices, 0);
    assert.equal(getArenaAudioDiagnostics().ambienceRunning, false);

    audioEngine.setMuted(false);
    assert.equal(getArenaAudioDiagnostics().ambienceRunning, true, 'unmute restarts the wanted bed');
    assert.ok(mockSourceCount() > mutedSources);
    assert.ok(mockSourceCount() > startedSources);

    arenaAudio.stopArenaAudio();
    assert.equal(getArenaAudioDiagnostics().ambienceRunning, false);
    assert.equal(getArenaAudioDiagnostics().activeVoices, 0);
  } finally {
    audioEngine.setMuted(false);
    arenaAudio.stopArenaAudio();
    delete (globalThis as unknown as { window?: unknown }).window;
  }
}],
  ['overlapping cues are bounded and slots recover after voices end', () => {
  audioEngine.setMuted(false);
  arenaAudio.stopArenaAudio();
  resetMockStats();
  installMockAudio();
  try {
    arenaAudio.unlock();
    const ctx = audioEngine.getAudioContext() as unknown as MockAudioContext;
    // Trigger everything at once, ignoring per-cue throttles by using distinct cues.
    for (const definition of ARENA_SFX_CUES) arenaAudio.playArenaCue(definition.id);
    // A second pass in the same instant may only add more if the throttle allows it.
    for (const definition of ARENA_SFX_CUES) arenaAudio.playArenaCue(definition.id);

    const created = mockSourceCount();
    assert.ok(created > 0, 'some voices should have been scheduled');
    assert.ok(
      created <= ARENA_AUDIO_LIMITS.maxActiveVoices,
      `created ${created} voices; cap is ${ARENA_AUDIO_LIMITS.maxActiveVoices}`,
    );
    assert.ok(getArenaAudioDiagnostics().activeVoices <= ARENA_AUDIO_LIMITS.maxActiveVoices);

    // Once the scheduled sources finish (onended), the voice budget frees up
    // and the whole node chain (source + envelope + filter) is disconnected.
    advanceMockClock(ctx, 6);
    assert.equal(getArenaAudioDiagnostics().activeVoices, 0, 'ended voices must be released');
    assert.deepEqual(connectedNonMasterNodes(), [], 'ended voices must disconnect their envelopes and filters');

    arenaAudio.stopArenaAudio(); // clears the per-cue throttle map as well
    const before = mockSourceCount();
    arenaAudio.playArenaCue('war_horn');
    assert.ok(mockSourceCount() > before, 'cues must play again after the budget recovers');
    assert.ok(getArenaAudioDiagnostics().activeVoices > 0);

    arenaAudio.stopArenaAudio();
    assert.equal(getArenaAudioDiagnostics().activeVoices, 0);
    assert.equal(getArenaAudioDiagnostics().ambienceRunning, false);
  } finally {
    arenaAudio.stopArenaAudio();
    delete (globalThis as unknown as { window?: unknown }).window;
  }
}],
  ['stopArenaAudio tears down ambience and active voices together', () => {
  audioEngine.setMuted(false);
  arenaAudio.stopArenaAudio();
  resetMockStats();
  installMockAudio();
  try {
    arenaAudio.startArenaAmbience(0.6);
    arenaAudio.playArenaCue('victory_fanfare');
    const diagnostics = getArenaAudioDiagnostics();
    assert.equal(diagnostics.ambienceRunning, true);
    assert.ok(diagnostics.activeVoices > 0);

    arenaAudio.stopArenaAudio();
    const stopped = getArenaAudioDiagnostics();
    assert.equal(stopped.ambienceRunning, false);
    assert.equal(stopped.ambienceWanted, false);
    assert.equal(stopped.activeVoices, 0);

    // Audio still works after a stop (the shared context is kept).
    arenaAudio.playArenaCue('coin_win');
    assert.ok(getArenaAudioDiagnostics().activeVoices > 0);
    arenaAudio.stopArenaAudio();
  } finally {
    audioEngine.setMuted(false);
    arenaAudio.stopArenaAudio();
    delete (globalThis as unknown as { window?: unknown }).window;
  }
}],
  ['stopArenaAudio disconnects every envelope and filter node in each voice chain', () => {
  audioEngine.setMuted(false);
  arenaAudio.stopArenaAudio();
  resetEngineContext();
  resetMockStats();
  installMockAudio();
  try {
    arenaAudio.unlock();
    // Covers filtered tone layers (lowpass), noise layers (bandpass/highpass) and
    // unfiltered tone layers so every chain shape is exercised.
    arenaAudio.playArenaCue('combo_boom');
    arenaAudio.playArenaVisualEvent({ kind: 'hit', label: '1 Gladius slash' });
    arenaAudio.playArenaCue('war_horn');

    const liveNodes = connectedNonMasterNodes();
    assert.ok(
      liveNodes.some((node) => node instanceof MockGainNode),
      'envelopes should be wired before stop',
    );
    assert.ok(
      liveNodes.some((node) => node instanceof MockBiquadFilterNode),
      'filters should be wired before stop',
    );
    assert.ok(
      liveNodes.some((node) => node instanceof MockSourceNode),
      'sources should be wired before stop',
    );

    arenaAudio.stopArenaAudio();
    assert.equal(getArenaAudioDiagnostics().activeVoices, 0);
    assert.deepEqual(
      connectedNonMasterNodes(),
      [],
      'no voice source, envelope or filter may stay connected to the master bus after stop',
    );
    // Belt and braces: every tracked envelope/filter/source has zero outgoing connections.
    for (const node of mockStats.nodes) {
      if (node instanceof MockDynamicsCompressorNode) continue;
      if (
        node instanceof MockGainNode &&
        node.connectedTargets.some((target) => target instanceof MockDynamicsCompressorNode)
      ) {
        continue;
      }
      assert.equal(
        node.connectedTargets.length,
        0,
        `${node.constructor.name} is still wired after stopArenaAudio`,
      );
    }

    // Natural end via onended must tear down the full chain as well.
    resetMockStats();
    arenaAudio.playArenaCue('swing_heavy');
    const scheduled = connectedNonMasterNodes();
    assert.ok(scheduled.some((node) => node instanceof MockGainNode));
    assert.ok(scheduled.some((node) => node instanceof MockBiquadFilterNode));
    const ctx = audioEngine.getAudioContext() as unknown as MockAudioContext;
    advanceMockClock(ctx, 4);
    assert.equal(getArenaAudioDiagnostics().activeVoices, 0);
    assert.deepEqual(
      connectedNonMasterNodes(),
      [],
      'onended must disconnect envelopes and filters, not just the source',
    );
  } finally {
    audioEngine.setMuted(false);
    arenaAudio.stopArenaAudio();
    delete (globalThis as unknown as { window?: unknown }).window;
  }
}],
  ['a throwing AudioContext constructor never leaks into callers', () => {
  const scope = globalThis as unknown as { window?: unknown };
  audioEngine.setMuted(false);
  arenaAudio.stopArenaAudio();
  resetEngineContext();

  class BrokenAudioContext {
    constructor() {
      throw new Error('AudioContext blocked by policy');
    }
  }

  scope.window = { AudioContext: BrokenAudioContext };
  try {
    assert.doesNotThrow(() => {
      arenaAudio.unlock();
      arenaAudio.playArenaCue('combo_boom');
      arenaAudio.playArenaVisualEvent({ kind: 'attack', label: '1 Gladius slash' });
      arenaAudio.playArenaHorn('victory');
      arenaAudio.playArenaCrowd('cheer');
      arenaAudio.playArenaIntervention('dose');
      arenaAudio.playArenaBet('stake');
      arenaAudio.startArenaAmbience(0.5);
      arenaAudio.setArenaAmbience(1);
      arenaAudio.stopArenaAmbience();
      arenaAudio.stopArenaAudio();
    });
    assert.equal(audioEngine.getAudioContext(), null);
    assert.equal(getArenaAudioDiagnostics().ambienceRunning, false);
    assert.equal(getArenaAudioDiagnostics().activeVoices, 0);
  } finally {
    delete scope.window;
  }
}],
  ['W2-AUDIO-16: playArenaCue honours { volume, delayMs } and recentCues records scheduled cues only', () => {
  audioEngine.setMuted(false);
  arenaAudio.stopArenaAudio();
  resetEngineContext();
  resetMockStats();
  installMockAudio();
  try {
    arenaAudio.unlock();
    const ctx = audioEngine.getAudioContext() as unknown as MockAudioContext;
    ctx.currentTime = 10;

    const before = mockStats.nodes.length;
    arenaAudio.playArenaCue('crowd_hush', { volume: 0.5, delayMs: 240 });
    const scheduled = mockStats.nodes
      .slice(before)
      .filter((node): node is MockSourceNode => node instanceof MockSourceNode && node.started);
    assert.ok(scheduled.length >= 3, 'crowd_hush should schedule its tone + noise layers');
    const oscillators = scheduled.filter((node): node is MockOscillatorNode => node instanceof MockOscillatorNode);
    assert.equal(oscillators.length, 1, 'crowd_hush has one tone layer');
    assert.ok(
      oscillators[0].startedAt !== null && Math.abs(oscillators[0].startedAt - 10.245) < 0.001,
      `crowd_hush tone scheduled at ${oscillators[0].startedAt}, expected 10.245 (now + 5 ms + 240 ms)`,
    );
    // Noise layers are scheduled at or after the same delayed start (they carry a small intra-cue offset).
    for (const source of scheduled) {
      assert.ok(source.startedAt !== null && source.startedAt >= 10.245 - 1e-6, `layer started early at ${source.startedAt}`);
    }

    // delayMs shares the 500 ms ceiling of every delayed cue (9000 → 500).
    ctx.currentTime = 20;
    const clampBefore = mockStats.nodes.length;
    arenaAudio.playArenaCue('pacifier_squeak', { delayMs: 9000, volume: 0.8 });
    const clamped = mockStats.nodes
      .slice(clampBefore)
      .filter((node): node is MockSourceNode => node instanceof MockSourceNode && node.started);
    assert.ok(clamped.length > 0, 'pacifier_squeak should schedule its two tones');
    const clampStarts = clamped.map((source) => source.startedAt ?? Number.NaN);
    assert.ok(
      Math.abs(Math.min(...clampStarts) - 20.505) < 0.001,
      `delayMs must clamp to 500 ms: earliest layer scheduled at ${Math.min(...clampStarts)}`,
    );
    // The second squeak tone keeps its own 100 ms intra-cue delay.
    assert.ok(Math.abs(Math.max(...clampStarts) - 20.605) < 0.001);

    const recent = getArenaAudioDiagnostics().recentCues;
    const last = recent[recent.length - 1];
    assert.equal(last.cue, 'pacifier_squeak');
    assert.equal(last.volume, 0.8);
    assert.equal(typeof last.atMs, 'number');
    assert.ok(recent.some((entry) => entry.cue === 'crowd_hush' && entry.volume === 0.5), 'volume is recorded per cue');

    // Unknown and throttled cues never enter the ring.
    const stable = JSON.stringify(recent);
    arenaAudio.playArenaCue('not_a_cue' as ArenaSfxCue);
    arenaAudio.playArenaCue('crowd_hush'); // within crowd_hush throttle window
    assert.equal(JSON.stringify(getArenaAudioDiagnostics().recentCues), stable);
  } finally {
    audioEngine.setMuted(false);
    arenaAudio.stopArenaAudio();
    delete (globalThis as unknown as { window?: unknown }).window;
  }
}],
  ['W2-AUDIO-16: recentCues is a bounded ring holding only the last 16 scheduled cues', () => {
  audioEngine.setMuted(false);
  arenaAudio.stopArenaAudio();
  resetEngineContext();
  resetMockStats();
  installMockAudio();
  try {
    arenaAudio.unlock();
    const ctx = audioEngine.getAudioContext() as unknown as MockAudioContext;
    const played: string[] = [];
    for (let i = 0; i < 20; i++) {
      advanceMockClock(ctx, 5); // let the previous voice budget recover
      const id = ARENA_SFX_CUES[i].id;
      arenaAudio.playArenaCue(id);
      played.push(id);
    }
    const recent = getArenaAudioDiagnostics().recentCues;
    assert.equal(recent.length, 16, 'recentCues must be capped at 16');
    assert.deepEqual(recent.map((entry) => entry.cue), played.slice(-16));
    for (const entry of recent) {
      assert.ok(Number.isFinite(entry.atMs) && entry.atMs >= 0);
      assert.ok(entry.volume > 0 && entry.volume <= 1);
    }
  } finally {
    arenaAudio.stopArenaAudio();
    delete (globalThis as unknown as { window?: unknown }).window;
  }
}],
];





// ---------------------------------------------------------------------------
// Pure event -> cue mapping
// ---------------------------------------------------------------------------









// ---------------------------------------------------------------------------
// Facade safety with no AudioContext at all (Node / headless / SSR)
// ---------------------------------------------------------------------------



// ---------------------------------------------------------------------------
// Wave 2 — Cursus mapping, crowd voice coverage, stereo/formant bed, ducking
// ---------------------------------------------------------------------------





// ---------------------------------------------------------------------------
// Mock Web Audio: scheduling, mute, ambience loop lifecycle, overlap bounds
// ---------------------------------------------------------------------------

interface MockStats {
  contexts: number;
  oscillators: number;
  bufferSources: number;
  gains: MockGainNode[];
  /** Every non-destination node created by the mock, for connection-leak checks. */
  nodes: MockAudioNode[];
  compressors: MockDynamicsCompressorNode[];
  filters: MockBiquadFilterNode[];
  panners: MockStereoPannerNode[];
}

const mockStats: MockStats = {
  contexts: 0,
  oscillators: 0,
  bufferSources: 0,
  gains: [],
  nodes: [],
  compressors: [],
  filters: [],
  panners: [],
};

function resetMockStats(): void {
  mockStats.contexts = 0;
  mockStats.oscillators = 0;
  mockStats.bufferSources = 0;
  mockStats.gains = [];
  mockStats.nodes = [];
  mockStats.compressors = [];
  mockStats.filters = [];
  mockStats.panners = [];
}

/**
 * Nodes that are still wired to something other than the persistent master
 * bus. The master gain -> compressor -> destination chain is shared and stays
 * connected; every voice envelope/filter/source must disappear from this list
 * after the voice ends or is stopped.
 */
function connectedNonMasterNodes(): MockAudioNode[] {
  return mockStats.nodes.filter((node) => {
    if (node.connectedTargets.length === 0) return false;
    if (node instanceof MockDynamicsCompressorNode) return false;
    if (
      node instanceof MockGainNode &&
      node.connectedTargets.some((target) => target instanceof MockDynamicsCompressorNode)
    ) {
      return false;
    }
    return true;
  });
}

function mockSourceCount(): number {
  return mockStats.oscillators + mockStats.bufferSources;
}

class MockAudioParam {
  value = 0;
  ramps: Array<{ kind: string; value: number }> = [];

  setValueAtTime(value: number, _time: number): this {
    this.value = value;
    return this;
  }
  linearRampToValueAtTime(value: number, _time: number): this {
    this.value = value;
    this.ramps.push({ kind: 'linear', value });
    return this;
  }
  exponentialRampToValueAtTime(value: number, _time: number): this {
    this.value = value;
    this.ramps.push({ kind: 'exponential', value });
    return this;
  }
  setTargetAtTime(value: number, _time: number, _constant: number): this {
    this.value = value;
    this.ramps.push({ kind: 'target', value });
    return this;
  }
  cancelScheduledValues(_time: number): this {
    return this;
  }
}

class MockAudioNode {
  connectedTargets: unknown[] = [];
  connect(destination: unknown): unknown {
    this.connectedTargets.push(destination);
    return destination;
  }
  disconnect(): void {
    this.connectedTargets = [];
  }
}

class MockGainNode extends MockAudioNode {
  gain = new MockAudioParam();
  constructor() {
    super();
    mockStats.gains.push(this);
    mockStats.nodes.push(this);
  }
}

class MockBiquadFilterNode extends MockAudioNode {
  type = 'lowpass';
  frequency = new MockAudioParam();
  Q = new MockAudioParam();
  gain = new MockAudioParam();
  constructor() {
    super();
    mockStats.filters.push(this);
    mockStats.nodes.push(this);
  }
}

class MockStereoPannerNode extends MockAudioNode {
  pan = new MockAudioParam();
  constructor() {
    super();
    mockStats.panners.push(this);
    mockStats.nodes.push(this);
  }
}

class MockDynamicsCompressorNode extends MockAudioNode {
  threshold = new MockAudioParam();
  knee = new MockAudioParam();
  ratio = new MockAudioParam();
  attack = new MockAudioParam();
  release = new MockAudioParam();
  constructor() {
    super();
    mockStats.compressors.push(this);
    mockStats.nodes.push(this);
  }
}

class MockAudioBuffer {
  readonly length: number;
  readonly sampleRate: number;
  readonly duration: number;
  private readonly channels: Float32Array[];
  constructor(channels: number, length: number, sampleRate: number) {
    this.length = length;
    this.sampleRate = sampleRate;
    this.duration = length / sampleRate;
    this.channels = [];
    for (let i = 0; i < channels; i++) this.channels.push(new Float32Array(length));
  }
  getChannelData(channel: number): Float32Array {
    return this.channels[channel] ?? this.channels[0];
  }
}

class MockSourceNode extends MockAudioNode {
  onended: (() => void) | null = null;
  started = false;
  stopped = false;
  /** Wave 96: AudioContext time passed to start(when) — used to pin delayMs placement. */
  startedAt: number | null = null;
  protected readonly ctx: MockAudioContext;
  constructor(ctx: MockAudioContext) {
    super();
    this.ctx = ctx;
    mockStats.nodes.push(this);
  }
  start(_when = 0, _offset?: number): void {
    this.started = true;
    this.startedAt = typeof _when === 'number' ? _when : 0;
  }
  stop(when?: number): void {
    this.stopped = true;
    const at = typeof when === 'number' ? Math.max(when, this.ctx.currentTime) : this.ctx.currentTime;
    this.ctx.pendingEnds.push({ at, node: this });
  }
}

class MockOscillatorNode extends MockSourceNode {
  type = 'sine';
  frequency = new MockAudioParam();
  detune = new MockAudioParam();
  constructor(ctx: MockAudioContext) {
    super(ctx);
    mockStats.oscillators++;
  }
}

class MockBufferSourceNode extends MockSourceNode {
  buffer: MockAudioBuffer | null = null;
  loop = false;
  constructor(ctx: MockAudioContext) {
    super(ctx);
    mockStats.bufferSources++;
  }
}

class MockAudioContext {
  state = 'running';
  currentTime = 0;
  sampleRate = 48000;
  destination = new MockAudioNode();
  pendingEnds: Array<{ at: number; node: MockSourceNode }> = [];
  constructor() {
    mockStats.contexts++;
  }
  createGain(): MockGainNode {
    return new MockGainNode();
  }
  createOscillator(): MockOscillatorNode {
    return new MockOscillatorNode(this);
  }
  createBufferSource(): MockBufferSourceNode {
    return new MockBufferSourceNode(this);
  }
  createBiquadFilter(): MockBiquadFilterNode {
    return new MockBiquadFilterNode();
  }
  createStereoPanner(): MockStereoPannerNode {
    return new MockStereoPannerNode();
  }
  createDynamicsCompressor(): MockDynamicsCompressorNode {
    return new MockDynamicsCompressorNode();
  }
  createBuffer(channels: number, length: number, sampleRate: number): MockAudioBuffer {
    return new MockAudioBuffer(channels, length, sampleRate);
  }
  resume(): Promise<void> {
    this.state = 'running';
    return Promise.resolve();
  }
  close(): Promise<void> {
    this.state = 'closed';
    return Promise.resolve();
  }
}

function advanceMockClock(ctx: MockAudioContext, seconds: number): void {
  ctx.currentTime += seconds;
  const due = ctx.pendingEnds.filter((entry) => entry.at <= ctx.currentTime + 1e-9);
  ctx.pendingEnds = ctx.pendingEnds.filter((entry) => entry.at > ctx.currentTime + 1e-9);
  for (const entry of due) {
    try {
      entry.node.onended?.();
    } catch {
      // mirrors a browser event callback throwing; must not break the test
    }
  }
}

function installMockAudio(): void {
  (globalThis as unknown as { window?: unknown }).window = { AudioContext: MockAudioContext };
}

function resetEngineContext(): void {
  (audioEngine as unknown as { ctx: unknown }).ctx = null;
}

function gainRampedTo(value: number): boolean {
  return mockStats.gains.some((gain) => gain.gain.ramps.some((ramp) => Math.abs(ramp.value - value) < 1e-9));
}








test('arenaAudio.test.ts — 28 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'arenaAudio.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
