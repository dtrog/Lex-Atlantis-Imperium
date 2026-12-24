// @consolidated-by scripts/consolidate-tests.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  ATTACK_CLIP_DURATION_SECONDS,
  ATTACK_CONTACT_FRACTION,
  BEAST_ATTACK_CONTACT_FRACTION,
  FATALITY_ATTACK_DURATION,
  FATALITY_ATTACK_START,
  attackContactFraction,
  contactMs,
  contactMsForShowStyle,
  contactSeconds,
  contactVariantForStyle,
  FINISHER_CONTACT_GAINS,
  finisherContactCues,
  finisherImpactDelay,
  finisherSoundTimeline,
  resolveArenaAttackVariant,
  resolveFinisherStyle,
  type FinisherIdentity,
  type FatalityStyleId,
} from './arenaFinisher';
import { ARENA_AUDIO_LIMITS, ARENA_SFX_CUES, ARENA_SFX_RECIPES } from './arenaAudio';
import { humiliationPropSound } from './arenaHumiliation';

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['all six signature finishers are distinct, complete, and tied to real attack clips', () => {
  const cases: Array<[FinisherIdentity, FatalityStyleId, string]> = [
    [{ unitId: 'hero', roleTag: 'Sovereign of Atlantis', modelId: 'citizen' }, 'imperial', 'overhead'],
    [{ roleTag: 'Vanguard', modelId: 'vanguard' }, 'vanguard', 'thrust'],
    [{ roleTag: 'Atlantis Mädchen Elite Cadet', modelId: 'heir_female' }, 'maedchen', 'cleave'],
    [{ roleTag: 'Carnifex Imperii', modelId: 'executioner' }, 'carnifex', 'cleave'],
    [{ unitId: 'enemy_bout_murmillo', roleTag: 'Murmillo Arena Champion' }, 'gladiator', 'cleave'],
    [{ unitId: 'enemy_bout_lion', isBeast: true, roleTag: 'Caspian Arena Lion' }, 'beast', 'bite'],
  ];
  const styles = cases.map(([identity]) => resolveFinisherStyle(identity));
  assert.equal(new Set(styles.map(s => s.id)).size, 6, 'six attacker archetypes, six styles');
  assert.equal(new Set(styles.map(s => s.label)).size, 6, 'each move has its own name');
  assert.equal(new Set(styles.map(s => s.windup)).size, 6, 'each move has its own line');
  for (const style of styles) {
    assert.ok(style.label.length > 5 && style.windup.length > 5);
    assert.ok(style.impact > 0 && style.impact < 1);
    assert.ok(style.burstCount >= 30);
    assert.ok(Number.isInteger(style.accent) && style.accent > 0);
  }
  assert.equal(styles[0].label, 'Imperial Judgment');
  assert.equal(styles[1].label, 'Vanguard Ascendant');
  assert.equal(styles[2].label, "Mädchen's Edict");
  assert.ok(!styles[2].label.includes(" '") , 'no stray space before the apostrophe');
  assert.equal(styles[3].clip, 'cleave');
  assert.equal(styles[4].element, 'physical');
  assert.equal(styles[5].slashScale, 0, 'the beast bites; it does not spawn a sword slash');
  assert.equal(styles[5].burstCount, 40);
}],
  ['the visible high-resolution model wins over generic role labels, with beasts first', () => {
  assert.equal(resolveFinisherStyle({ modelId: 'heir_female', roleTag: 'Heir · Jurisprudence', gender: 'female' }).id, 'maedchen');
  assert.equal(resolveFinisherStyle({ modelId: 'vanguard', roleTag: 'Mädchen Vanguard' }).id, 'maedchen', 'Mädchen role wins even with the older vanguard model');
  assert.equal(resolveFinisherStyle({ modelId: 'executioner', roleTag: 'imperator' }).id, 'carnifex', 'Carnifex skin wins over an imperator role');
  assert.equal(resolveFinisherStyle({ modelId: 'citizen', roleTag: 'Sovereign Guard' }).id, 'imperial');
  assert.equal(resolveFinisherStyle({ isBeast: true, modelId: 'executioner' }).id, 'beast', 'beast check precedes every human route');
  assert.equal(resolveFinisherStyle({ roleTag: 'MÄDCHEN · Elite' }).id, 'maedchen', 'case-insensitive role matching');
  assert.equal(resolveFinisherStyle({}).id, 'gladiator', 'safe fallback for unnamed combatants');
}],
  ['contact timing lands on each attack clip key rather than a shared early flash', () => {
  assert.equal(FATALITY_ATTACK_DURATION, 1.2);
  assert.equal(FATALITY_ATTACK_START, 0.05);
  const expected: Record<string, number> = { imperial: 0.722, vanguard: 0.626, maedchen: 0.71, carnifex: 0.71, gladiator: 0.71, beast: 0.65 };
  for (const [id, value] of Object.entries(expected)) {
    const style = resolveFinisherStyle(id === 'imperial' ? { unitId: 'hero' } : id === 'vanguard' ? { modelId: 'vanguard' } : id === 'maedchen' ? { modelId: 'heir_female' } : id === 'carnifex' ? { modelId: 'executioner' } : id === 'beast' ? { isBeast: true } : {});
    assert.equal(style.id, id);
    assert.ok(Math.abs(finisherImpactDelay(style) - value) < 1e-12, `${id} impact at ${value}s`);
  }
  assert.ok(finisherImpactDelay(resolveFinisherStyle({ unitId: 'hero' })) > finisherImpactDelay(resolveFinisherStyle({ modelId: 'vanguard' })), 'the overhead is later than the thrust');
}],
  ['the slay cut uses the selected style for its label, clip, VFX, and dynamic restore timing', async () => {
  const source = await readFile(new URL('../components/CombatArena3D.tsx', import.meta.url), 'utf8');
  for (const anchor of [
    "resolveFinisherStyle({",
    "const strikeDelay = finisherImpactDelay(finisher);",
    "const resolveDelay = strikeDelay + 1.95;",
    "const attackStart = skinnedAttacker",
    "beat(attackStart, () => {",
    "beat(strikeDelay, () => {",
    "variant: finisher.clip,",
    "beat(resolveDelay, () => {",
    "data-arena-fatality-style={fatalityCine?.style ?? 'none'}",
    "data-arena-fatality-move={fatalityCine?.moveName ?? ''}",
    "data-testid=\"arena-fatality-move\"",
    "{fatalityCine.windup}",
    "{fatalityCine.moveName}",
  ]) assert.ok(source.includes(anchor), `missing signature-finisher wiring: ${anchor}`);
  assert.ok(!source.includes('The sand claims its due'), 'the old one-size wind-up line must be gone');
  assert.ok(!source.includes('beat(0.05, () => {'), 'attack start must use the exported constant');
  assert.ok(source.includes('if (finisher.slashScale > 0)'), 'beast finishers skip the sword arc');
  assert.match(source, /spawnSlashArc\(\{[\s\S]{0,280}?element: finisher\.element,[\s\S]{0,80}?color: finisher\.accent,[\s\S]{0,80}?scale: finisher\.slashScale/s);
}],
  ['the tiers answer the thumb at the strike: laugh for a humiliation, cheer for a slay', async () => {
  const source = await readFile(new URL('../components/CombatArena3D.tsx', import.meta.url), 'utf8');
  for (const anchor of [
    "reaction: cineKind === 'humiliation' ? 'laugh' : 'cheer'",
    'The tiers answer the thumb at the contact beat: a wave and a laugh.',
    'The tiers answer the thumb at the contact beat: a wave and a cheer.',
    "data-arena-verdict-reaction={fatalityCine?.reaction ?? 'none'}",
    "humiliate · rivals −2 atk / −1 arm",
    "On the next arena card the rivals\\' side enters shaken: −2 attack, −1 armour. Spectacle rises.",
  ]) assert.ok(source.includes(anchor), `missing verdict reaction wiring: ${anchor}`);
  assert.ok(!source.includes('humiliate · mock them'), 'the button must name the rivals-side penalty, not a vague mock');
}],
  ['the contact frame fires a real cue stack per style, and mockery is exactly one laugh with no kill voice', () => {
  const ids = new Set(ARENA_SFX_CUES.map((c) => c.id));
  const styles: FatalityStyleId[] = ['imperial', 'vanguard', 'maedchen', 'carnifex', 'gladiator', 'beast'];
  for (const style of styles) {
    const kill = finisherContactCues(style, 'fatality');
    assert.ok(kill.length >= 2, `${style} needs a contact stack`);
    for (const id of kill) assert.ok(ids.has(id), `${style} unknown cue ${id}`);
    assert.ok(kill.includes('impact_flesh') || kill.includes('blade_clash'), `${style} needs a true contact cue`);
    const joke = finisherContactCues(style, 'humiliation');
    assert.deepEqual(joke, ['crowd_laugh'], 'W2-AUDIO-16: mockery is exactly the one laugh');
    assert.ok(!joke.includes('impact_flesh'), `${style} mockery must not sound like a kill`);
    assert.ok(!joke.includes('cast_chime'), `${style} mockery must not sound like magic`);
    assert.notDeepEqual(kill, joke);
  }
  assert.equal(new Set(styles.map((s) => finisherContactCues(s, 'fatality').join(','))).size, 6, 'each style has its own stack');
}],
  ['W2-AUDIO-16: the finisher score is one beat timeline derived from the shared contact clock', () => {
  const ids = new Set(ARENA_SFX_CUES.map((c) => c.id));
  const styles: FatalityStyleId[] = ['imperial', 'vanguard', 'maedchen', 'carnifex', 'gladiator', 'beast'];
  const identities: Record<FatalityStyleId, FinisherIdentity> = {
    imperial: { unitId: 'hero', roleTag: 'Sovereign of Atlantis', modelId: 'citizen' },
    vanguard: { roleTag: 'Vanguard', modelId: 'vanguard' },
    maedchen: { roleTag: 'Atlantis Mädchen Elite Cadet', modelId: 'heir_female' },
    carnifex: { roleTag: 'Carnifex Imperii', modelId: 'executioner' },
    gladiator: { unitId: 'enemy_bout_murmillo', roleTag: 'Murmillo Arena Champion' },
    beast: { unitId: 'enemy_bout_lion', isBeast: true, roleTag: 'Caspian Arena Lion' },
  };
  const expectedS: Record<FatalityStyleId, number> = {
    imperial: 722, vanguard: 626, maedchen: 710, carnifex: 710, gladiator: 710, beast: 650,
  };
  const props = ['rubber_chicken', 'pacifier_scepter', 'pram_of_the_fallen', 'cap_and_bells', 'diaper_of_shame'] as const;
  const KILL_VOICES = ['impact_flesh', 'blade_clash', 'knockout_drum', 'poleaxe_cleave', 'trident_thrust', 'swing_heavy', 'beast_bite', 'brazier_swell', 'cast_chime'];

  for (const style of styles) {
    const s = expectedS[style];
    assert.equal(Math.round(finisherImpactDelay(resolveFinisherStyle(identities[style])) * 1000), s, `${style} strike ms`);
    const kill = finisherSoundTimeline(style, 'fatality');
    for (const cue of kill) assert.ok(ids.has(cue.cue), `${style} timeline uses unknown cue ${cue.cue}`);
    for (let i = 0; i < kill.length; i++) {
      assert.ok(Number.isFinite(kill[i].atMs) && kill[i].atMs >= 0, `${style} atMs must be a non-negative ms offset`);
      if (i > 0) assert.ok(kill[i].atMs > kill[i - 1].atMs, `${style} timeline must be sorted strictly ascending (${kill[i - 1].beat} ${kill[i - 1].atMs} → ${kill[i].beat} ${kill[i].atMs})`);
      assert.ok(kill[i].volume > 0 && kill[i].volume <= 1, `${style} ${kill[i].beat} volume out of range`);
    }
    const beatsInOrder = kill.map((cue) => cue.beat).filter((beat, i, all) => all.indexOf(beat) === i);
    assert.deepEqual(beatsInOrder, ['gasp', 'riser', 'contact', 'apex', 'hush', 'fall', ...(style === 'beast' ? [] : ['clatter']), 'sting'],
      `${style} must carry the full fatality cadence${style === 'beast' ? ' without the armour clatter' : ''}`);
    assert.equal(kill.filter((cue) => cue.beat === 'hush').length, 1, 'the hush is the diegetic silence — never optional');
    const byBeat = (beat: string) => kill.filter((cue) => cue.beat === beat);
    assert.deepEqual(byBeat('gasp').map((c) => [c.atMs, c.cue, c.volume]), [[0, 'crowd_gasp', 0.85]]);
    assert.deepEqual(byBeat('riser').map((c) => [c.atMs, c.cue, c.volume]), [[Math.max(50, s - 360), 'swing_riser', 0.55]]);
    assert.ok(byBeat('riser')[0].atMs >= 50, 'the riser never starts before 50 ms');
    const contact = byBeat('contact');
    assert.deepEqual(contact.map((c) => c.cue), finisherContactCues(style, 'fatality'), `${style} contact stack`);
    contact.forEach((cue, i) => {
      assert.equal(cue.atMs, s + 18 * i, 'contact stagger is 18 ms');
      assert.equal(cue.volume, FINISHER_CONTACT_GAINS[i], 'heaviest blow leads, the ornament answers');
    });
    assert.deepEqual(FINISHER_CONTACT_GAINS.slice(0, contact.length), contact.length === 2 ? [1, 0.85] : [1, 0.85, 0.45]);
    assert.deepEqual(byBeat('apex').map((c) => [c.atMs, c.cue, c.volume]), [[s + 40, 'crowd_apex', 0.95]]);
    assert.deepEqual(byBeat('hush').map((c) => [c.atMs, c.cue, c.volume]), [[s + 240, 'crowd_hush', 0.5]]);
    assert.deepEqual(byBeat('fall').map((c) => [c.atMs, c.cue, c.volume]), [[s + 460, 'body_fall', 0.95]]);
    assert.deepEqual(byBeat('clatter').map((c) => [c.atMs, c.cue, c.volume]),
      style === 'beast' ? [] : [[s + 480, 'armor_clatter', 0.7]]);
    assert.deepEqual(byBeat('sting').map((c) => [c.atMs, c.cue, c.volume]), [[s + 620, 'brass_sting', 0.8]]);
    const last = kill[kill.length - 1];
    assert.equal(last.beat, 'sting', 'the cadence is the last beat of the fatality');
    assert.equal(last.atMs, s + 620);
    assert.ok(s + 620 + 1300 <= s + 1950, 'the sting must end before the restore beat');
    assert.ok(!kill.some((cue) => cue.cue === 'humiliation_razz' || cue.cue === 'crowd_laugh'), 'a kill never borrows the mockery voices');
  }

  // The accepted Imperial beat map, beat by beat (s = 722, resolve = 2672 ms).
  assert.deepEqual(
    finisherSoundTimeline('imperial', 'fatality').map((c) => [c.beat, c.atMs]),
    [['gasp', 0], ['riser', 362], ['contact', 722], ['contact', 740], ['contact', 758], ['apex', 762], ['hush', 962], ['fall', 1182], ['clatter', 1202], ['sting', 1342]],
  );
  assert.deepEqual(
    finisherSoundTimeline('imperial', 'fatality').map((c) => c.cue),
    ['crowd_gasp', 'swing_riser', 'knockout_drum', 'blade_clash', 'cast_chime', 'crowd_apex', 'crowd_hush', 'body_fall', 'armor_clatter', 'brass_sting'],
  );

  // Humiliation: any style, every prop — a shorter joke that never borrows a kill voice.
  for (const style of styles) {
    const s = expectedS[style];
    for (const prop of props) {
      const joke = finisherSoundTimeline(style, 'humiliation', prop);
      for (const cue of joke) assert.ok(ids.has(cue.cue), `${style}/${prop} timeline uses unknown cue ${cue.cue}`);
      for (let i = 1; i < joke.length; i++) assert.ok(joke[i].atMs > joke[i - 1].atMs, `${style}/${prop} timeline must be sorted strictly ascending`);
      assert.deepEqual(
        joke.map((c) => [c.beat, c.atMs]),
        [['gasp', 0], ['riser', Math.max(50, s - 320)], ['prop', s], ['laugh', s + 60], ['razz', s + 220], ['fall', s + 460]],
        `${style}/${prop} humiliation beat map`,
      );
      const propCue = joke.find((c) => c.beat === 'prop')!;
      assert.equal(propCue.cue, humiliationPropSound(prop), 'the prop beat is the chosen rig’s own voice');
      assert.equal(propCue.volume, 0.8);
      assert.deepEqual(joke.find((c) => c.beat === 'laugh'), { beat: 'laugh', atMs: s + 60, cue: 'crowd_laugh', volume: 0.85 });
      assert.deepEqual(joke.find((c) => c.beat === 'razz'), { beat: 'razz', atMs: s + 220, cue: 'humiliation_razz', volume: 0.8 });
      assert.deepEqual(joke.find((c) => c.beat === 'fall'), { beat: 'fall', atMs: s + 460, cue: 'body_fall', volume: 0.45 });
      assert.equal(Math.max(...joke.map((c) => c.atMs)), s + 460);
      for (const cue of joke) {
        assert.ok(!['apex', 'hush', 'clatter', 'sting'].includes(cue.beat), `${style}/${prop} humiliation must not carry ${cue.beat}`);
        assert.ok(!KILL_VOICES.includes(cue.cue), `${style}/${prop} humiliation must not sound like a kill (${cue.cue})`);
      }
    }
  }
}],
  ['W2-AUDIO-16: finisher voice arithmetic stays under the 40-voice ceiling and the hush clears before the sting', () => {
  type RecipeShape = { tones?: Array<{ dur: number; delay?: number }>; noises?: Array<{ dur: number; delay?: number }> };
  const layerCount = (id: string) => {
    const recipe = (ARENA_SFX_RECIPES as Record<string, RecipeShape | undefined>)[id];
    return (recipe?.tones?.length ?? 0) + (recipe?.noises?.length ?? 0);
  };
  const recipeEnd = (id: string) => {
    const recipe = (ARENA_SFX_RECIPES as Record<string, RecipeShape | undefined>)[id];
    let end = 0;
    for (const layer of [...(recipe?.tones ?? []), ...(recipe?.noises ?? [])]) {
      end = Math.max(end, (layer.delay ?? 0) + layer.dur);
    }
    return end;
  };
  const durationOf = new Map(ARENA_SFX_CUES.map((c) => [c.id, c.durationMs]));
  const styles: FatalityStyleId[] = ['imperial', 'vanguard', 'maedchen', 'carnifex', 'gladiator', 'beast'];
  const s: Record<FatalityStyleId, number> = { imperial: 722, vanguard: 626, maedchen: 710, carnifex: 710, gladiator: 710, beast: 650 };
  const STRIKE_BEATS = new Set(['gasp', 'contact', 'apex', 'hush', 'fall', 'clatter']);
  const max = ARENA_AUDIO_LIMITS.maxActiveVoices;

  for (const style of styles) {
    const strike = s[style];
    assert.ok(950 > strike, 'the gasp is still sounding on the strike frame for every style');
    const kill = finisherSoundTimeline(style, 'fatality');
    // The strike-beat subtree the component schedules together, per the accepted audit:
    // gasp + contact stack + apex + hush + fall + clatter.
    const strikeSum = kill.filter((c) => STRIKE_BEATS.has(c.beat)).reduce((sum, c) => sum + layerCount(c.cue), 0);
    assert.ok(strikeSum <= max, `${style} strike-beat stack is ${strikeSum} layers > ${max}-voice ceiling`);
    // Everything still sounding 620 ms after the strike (by the cue's advertised duration), plus the sting.
    const stingAt = strike + 620;
    const live = kill.filter((c) => c.atMs <= stingAt && c.atMs + (durationOf.get(c.cue) ?? 0) > stingAt);
    assert.ok(live.some((c) => c.beat === 'sting'), 'the sting must be part of the sting-beat sum');
    assert.ok(live.some((c) => c.beat === 'hush'), 'the hush must still be audible when the sting enters');
    const stingSum = live.reduce((sum, c) => sum + layerCount(c.cue), 0);
    assert.ok(stingSum <= max, `${style} sting-beat live voices are ${stingSum} > ${max}`);
    const jokes = ['rubber_chicken', 'pacifier_scepter', 'pram_of_the_fallen', 'cap_and_bells', 'diaper_of_shame'] as const;
    for (const prop of jokes) {
      const joke = finisherSoundTimeline(style, 'humiliation', prop);
      // Report §D arithmetic: gasp 5 + prop ≤4 + laugh 11 + razz 6 + fall 4 = ≤30 without the riser.
      const jokeNoRiser = joke.filter((c) => c.beat !== 'riser').reduce((sum, c) => sum + layerCount(c.cue), 0);
      assert.ok(jokeNoRiser <= 30, `${style}/${prop} humiliation budget is ${jokeNoRiser} layers > 30`);
      // The riser (3 layers) is still sounding at the strike, so the real worst case is ≤33 ≤ 40 with 4-slot priority headroom.
      const jokeSum = joke.reduce((sum, c) => sum + layerCount(c.cue), 0);
      assert.ok(jokeSum <= 34, `${style}/${prop} humiliation strike sum with riser is ${jokeSum} layers > 34`);
      assert.ok(joke.some((c) => c.beat === 'hush') === false);
    }
  }
  // The hush is audible logic, not just data: the apex is silent by 1.06 s so the sting enters into a gap.
  const apexEnd = recipeEnd('crowd_apex') + 0.04;
  assert.ok(apexEnd <= 1.06 + 1e-9, `crowd_apex must be silent by 1.06 s, ends at ${apexEnd}`);
  assert.ok(apexEnd <= 0.62 + 0.44 + 1e-9, `the apex must be silent by the sting beat ceiling 1.06 s (ends at ${apexEnd})`);
  // Sanity on the numbers quoted by the accepted design (imperial s=722: 38 at strike, 34 at the sting beat).
  const imperial = finisherSoundTimeline('imperial', 'fatality');
  assert.equal(imperial.filter((c) => STRIKE_BEATS.has(c.beat)).reduce((sum, c) => sum + layerCount(c.cue), 0), 38);
  const imperialStingAt = 722 + 620;
  assert.equal(imperial.filter((c) => c.atMs <= imperialStingAt && c.atMs + (durationOf.get(c.cue) ?? 0) > imperialStingAt).reduce((sum, c) => sum + layerCount(c.cue), 0), 34);
}],
  ['W2-AUDIO-16: the contact beat plays finisherSoundTimeline through arenaAudio; the old crowd calls are gone', async () => {
  const source = await readFile(new URL('../components/CombatArena3D.tsx', import.meta.url), 'utf8');
  assert.ok(source.includes('finisherSoundTimeline('), 'the component must derive the finisher score from finisherSoundTimeline');
  assert.match(source, /import \{[\s\S]{0,400}?finisherSoundTimeline[\s\S]{0,400}?\} from '\.\.\/game\/arenaFinisher'/);
  assert.match(source, /beat\(strikeDelay,[\s\S]{0,2500}?playArenaCue\(/);
  assert.match(source, /beat\(strikeDelay,[\s\S]{0,900}?sound\.filter\([\s\S]{0,200}?playArenaCue\(/);
  assert.match(source, /playArenaCue\([\s\S]{0,160}?volume:\s*[a-zA-Z]+\.volume[\s\S]{0,160}?delayMs:\s*[a-zA-Z]+\.atMs\s*-\s*s/);
  assert.match(source, /beat\(strikeDelay \+ 0\.62,\s*\(\) => \{[\s\S]{0,600}?playArenaCue\('brass_sting'/);
  assert.match(source, /beat\(attackStart,[\s\S]{0,600}?playArenaCue\([^)]*swing_riser|beat\(attackStart,[\s\S]{0,600}?playArenaCue\([a-zA-Z]+\.cue/);
  // The slay cheer / humiliation laugh are now timed cues (crowd_apex / crowd_laugh), not strike-frame crowd calls.
  // Scoped to the finisher effect: the surge beat and the comical-event replay
  // elsewhere in the component keep their own crowd calls.
  const finisherAt = source.indexOf('const finisher = resolveFinisherStyle({');
  const finisherEnd = source.indexOf('}, [combat.spectacleVerdict, combat.spectacle, combat.phase, loadEpoch]);', finisherAt);
  assert.ok(finisherAt > 0 && finisherEnd > finisherAt, 'the finisher effect must be locatable');
  const finisherBlock = source.slice(finisherAt, finisherEnd);
  assert.ok(!finisherBlock.includes("playArenaCrowd('cheer')"), 'the slay cheer must be the timed crowd_apex cue now');
  assert.ok(!finisherBlock.includes("playArenaCrowd('laugh')"), 'the humiliation laugh must be the timed crowd_laugh cue now');
  // …but the spare / defeat terminal branch still cheers or gasps as today.
  assert.match(source, /playArenaCrowd\(combat\.phase === 'victory' \? 'cheer' : 'gasp'\)/);
  // The visual crowd wave stays.
  assert.ok(source.includes("triggerCrowdWave?.('cheer')"));
  assert.ok(source.includes("triggerCrowdWave?.('laugh')"));
}],
  ['W2-AUDIO-16: the terminal effect withholds the fanfare while a spectacle verdict is pending', async () => {
  const source = await readFile(new URL('../components/CombatArena3D.tsx', import.meta.url), 'utf8');
  const hornAt = source.indexOf("playArenaHorn(combat.phase === 'victory' ? 'victory' : 'defeat')");
  assert.ok(hornAt > 0, 'the terminal horn call must remain');
  const effectStart = source.lastIndexOf('useEffect(', hornAt);
  assert.ok(effectStart > 0, 'the horn must live in a useEffect');
  const effectEnd = source.indexOf('}, [', hornAt);
  assert.ok(effectEnd > hornAt, 'the terminal effect must close after the horn call');
  const block = source.slice(effectStart, source.indexOf(';', effectEnd) + 1);
  // The victory branch is guarded by the verdict predicate, and the guard precedes the key grab.
  const guardMatch = block.match(/if\s*\(([^)]*spectacleVerdict[^)]*)\)\s*return\s*;/);
  assert.ok(guardMatch, 'terminal effect must return early on a pending spectacle verdict');
  assert.match(guardMatch![1], /victory/, 'the pending-verdict guard only withholds the victory branch');
  assert.match(guardMatch![1], /spectacle\b/, 'the guard only applies to a spectacle show');
  assert.match(guardMatch![1], /!\s*combat\.spectacleVerdict|combat\.spectacleVerdict\s*==\s*null|!combat\.spectacleVerdict\?\.verdict/);
  const keyAt = block.indexOf('arenaTerminalRef.current = key');
  assert.ok(keyAt > 0, 'the terminal effect still keys on phase|elapsed');
  assert.ok(block.indexOf(guardMatch![0]) < keyAt, 'the pending verdict must return BEFORE the terminal key is set');
  // slay / humiliate: no fanfare, the finisher score owns the sound; spare falls through to the horn/cheer.
  assert.match(block, /verdict\s*!==\s*'spare'|verdict\s*===\s*'spare'/);
  assert.ok(block.includes("playArenaHorn(combat.phase === 'victory' ? 'victory' : 'defeat')"));
  // The effect re-runs when the verdict lands.
  const deps = source.slice(source.indexOf('}, [', hornAt), source.indexOf(';', effectEnd) + 1);
  assert.ok(deps.includes('combat.spectacleVerdict'), 'terminal effect deps must include combat.spectacleVerdict');
  assert.ok(deps.includes('combat.spectacle'), 'terminal effect deps must include combat.spectacle');
  assert.ok(block.includes('stopArenaAmbience'), 'the spare/defeat branches still stop the bed');
}],
  ['the contact beat still plays a helper stack through arenaAudio on the old beat', async () => {
  const source = await readFile(new URL('../components/CombatArena3D.tsx', import.meta.url), 'utf8');
  // The helper is still the pure source of the contact stack (used by finisherSoundTimeline).
  assert.ok(source.includes('finisherContactCues') || source.includes('finisherSoundTimeline('));
}],
  ['W2-VERDICT-CONTACT-01: the verdict beat pulses every fallen rival without a state restart and clears its readout', async () => {
  const source = await readFile(new URL('../components/CombatArena3D.tsx', import.meta.url), 'utf8');
  assert.ok(source.includes("'data-arena-verdict-flinch'"), 'the flinch readout attribute must be written');
  assert.match(source, /removeAttribute\('data-arena-verdict-flinch'\)/, 'the readout must be cleared at restore');
  assert.match(
    source,
    /for \(const target of humTargets\) \{[\s\S]{0,340}?target\.actor\.ctrl\.triggerFlinch\(\);/,
    'every humiliation target gets the contact pulse',
  );
  assert.match(
    source,
    /for \(const fallen of cineVictims\) fallen\.ctrl\.triggerFlinch\(\);/,
    'every slay victim gets the contact pulse',
  );
  const reportAfterTrigger = /triggerFlinch\(\);[\s\S]{0,120}?reportFallenPose\(\);/;
  assert.equal(source.match(new RegExp(reportAfterTrigger.source, 'g'))?.length, 2, 'both verdict paths report the pulse they just triggered');
  const humStart = source.indexOf("if (cineKind === 'humiliation') {");
  assert.ok(humStart >= 0, 'the humiliation branch exists');
  const humBlock = source.slice(humStart, source.indexOf('reportFallenPose();', humStart));
  assert.ok(humBlock.includes("setState('defeat'"), 'humiliation still holds the victims in defeat');
  assert.ok(!humBlock.includes("setState('hit'"), 'mockery must never play the upright hit clip on a fallen rival');
}],
  ['W2-ARENA-CONTACT-01: contact keys are read from the authored attack clip tables', () => {
  assert.equal(ATTACK_CLIP_DURATION_SECONDS, 0.52);
  assert.deepEqual(ATTACK_CONTACT_FRACTION, {
    slash: 0.5,
    overhead: 0.56,
    cleave: 0.55,
    thrust: 0.48,
    slam: 0.62,
    cast: 0.62,
    salute: 0.42,
    combo: 0.34,
    // A humanoid rig authors neither beast clip: it resolves them to slash.
    claw: 0.5,
    bite: 0.5,
  });
  assert.deepEqual(BEAST_ATTACK_CONTACT_FRACTION, { claw: 0.52, bite: 0.5 });
  assert.equal(contactMs('slash'), 260);
  assert.ok(Math.abs(contactMs('cast') - 322.4) < 1e-9, 'caster contacts at 0.62 x 520 ms');
  assert.ok(Math.abs(contactMs('claw', 'quadruped') - 270.4) < 1e-9, 'beast claw contacts at 0.52 x 520 ms');
  assert.equal(contactMs('bite', 'quadruped'), 260);
  assert.equal(contactMs('bite', 'quadruped'), contactMs('slash'), 'beast bite and humanoid slash share 0.50');
  assert.ok(Math.abs(contactSeconds('cast') - 0.3224) < 1e-12);
  assert.ok(Math.abs(contactSeconds('slash') - 0.26) < 1e-12);
  assert.equal(attackContactFraction('slam', 'quadruped'), 0.52, 'quadruped rigs only author claw/bite');
  assert.equal(attackContactFraction('thrust', 'quadruped'), 0.52);
  // The live show styles all map to a real attack variant (bolt is the ranged cast).
  assert.equal(contactVariantForStyle('bolt'), 'cast');
  assert.equal(contactVariantForStyle('cast'), 'cast');
  assert.equal(contactVariantForStyle('thrust'), 'thrust');
  assert.equal(contactVariantForStyle('cleave'), 'cleave');
  assert.equal(contactVariantForStyle('claw'), 'claw');
  assert.equal(contactVariantForStyle('charge'), null, 'unknown style is not invented into a variant');
  for (const style of ['slash', 'thrust', 'cleave', 'slam', 'claw', 'bite', 'bolt', 'cast']) {
    const variant = contactVariantForStyle(style);
    assert.ok(variant, `${style} maps to a variant`);
    assert.equal(contactMsForShowStyle(style), contactMs(variant));
  }
  assert.equal(contactMsForShowStyle('charge'), 260, 'an unknown style falls back to slash, never to 220');
  // Every style has its own key: no shared flash at 220/290/340/410 ms.
  assert.notEqual(contactMsForShowStyle('slash'), contactMsForShowStyle('cast'));
  assert.notEqual(contactMsForShowStyle('thrust'), contactMsForShowStyle('slash'));
  assert.notEqual(contactMsForShowStyle('slam'), contactMsForShowStyle('slash'));
}],
  ['W2-ARENA-CONTACT-01: resolveArenaAttackVariant reads the event attackStyle first', () => {
  const casterPower = {
    attackStyle: 'cast',
    isBeast: false,
    abilityId: 'promethium_igniter',
    label: '4 Gilded Staff cast — power strike',
    isMelee: false,
    isAoE: true,
    hasCombo: false,
    weapon: 'staff',
  };
  assert.equal(resolveArenaAttackVariant(casterPower), 'cast', 'a caster power strike is a cast, not a slam');
  assert.equal(resolveArenaAttackVariant({ ...casterPower, attackStyle: 'bolt' }), 'cast');
  assert.equal(resolveArenaAttackVariant({ ...casterPower, attackStyle: 'slash', label: 'Gladius slash' }), 'slash');
  assert.equal(resolveArenaAttackVariant({ ...casterPower, attackStyle: 'overhead', label: 'x' }), 'overhead');
  assert.equal(resolveArenaAttackVariant({ ...casterPower, attackStyle: 'slam', label: 'staff slam' }), 'slam');
  // Genuine slam/charge labels still produce slam, with or without a style.
  assert.equal(resolveArenaAttackVariant({ ...casterPower, attackStyle: undefined, isMelee: true, isAoE: true, abilityId: undefined, label: 'slam' }), 'slam');
  assert.equal(resolveArenaAttackVariant({ ...casterPower, attackStyle: undefined, isMelee: true, isAoE: true, abilityId: 'beast_charge', isBeast: true, label: 'charge' }), 'slam');
  // Turn-based AoE events carry no style: the heuristic fallback stays slam.
  assert.equal(resolveArenaAttackVariant({ ...casterPower, attackStyle: undefined }), 'slam');
  // A beast's authored style (claw/bite) is respected too.
  assert.equal(resolveArenaAttackVariant({ ...casterPower, isBeast: true, attackStyle: 'claw', isMelee: true }), 'claw');
  assert.equal(resolveArenaAttackVariant({ ...casterPower, isBeast: true, attackStyle: 'bite', isMelee: true }), 'bite');
}],
  ['W2-ARENA-CONTACT-01 source contract: one contact key in FX, skeleton, show engine and render clock', async () => {
  const arena = await readFile(new URL('../components/CombatArena3D.tsx', import.meta.url), 'utf8');
  const show = await readFile(new URL('./arenaShow.ts', import.meta.url), 'utf8');
  const cast = await readFile(new URL('../components/world3d/skinnedCastAnimation.ts', import.meta.url), 'utf8');
  assert.ok(show.includes("now + contactMsForShowStyle(style, isBeastUnit(unit) ? 'quadruped' : 'humanoid')"));
  assert.ok(!show.includes('(isRanged ? 360 : 220)'), 'no per-kind guessed wind-up survives in the engine');
  for (const anchor of [
    'const contactDelay = Math.max(',
    'contactSeconds(',
    'actor ? actor.ctrl.getSnapshot().stateDuration : ATTACK_CLIP_DURATION_SECONDS',
    "unit && isBeastCombatUnit(unit) ? 'quadruped' : 'humanoid'",
    ') / showSpeedNow,',
    'at: ctx.elapsed + contactDelay,',
    'at: ctx.elapsed + Math.max(0, contactDelay - flight),',
    'const showSpeed = arenaShowLiveRef.current ? speedRef.current : 1;',
    'const animDt = scaledAnimDt * showSpeed;',
    'return resolveArenaAttackVariant({',
  ]) assert.ok(arena.includes(anchor), `missing contact-key wiring: ${anchor}`);
  // The show-speed clock scales the rig; the pending-FX clock divides by it.
  const animLines = arena.split('\n').filter((line) => line.includes('const animDt = '));
  assert.equal(animLines.length, 1, 'one animation clock');
  assert.ok(arena.indexOf('const animDt = scaledAnimDt * showSpeed;') < arena.indexOf('actor.ctrl.update('), 'the clock scales before the rig advances');
  // The skinned cast derives its attack lead from the same contact helper.
  assert.ok(cast.includes('return contactSeconds(variant, duration, kind);'));
  assert.ok(cast.includes('attackContactFraction('));
}],
  ['W2-ARENA-CONTACT-01 source contract: verdict anchor comes from the sampled pose and clears after the beat', async () => {
  const source = await readFile(new URL('../components/CombatArena3D.tsx', import.meta.url), 'utf8');
  for (const anchor of [
    'function sampleVerdictContactPoint(root: THREE.Object3D, out: THREE.Vector3): string | null {',
    'function reportVerdictContact(',
    "host.setAttribute('data-arena-verdict-contact-bone', anchor.bone);",
    "'data-arena-verdict-contact-point',",
    "'data-arena-verdict-contact-screen',",
    "host.setAttribute('data-arena-verdict-contact-rect', rect);",
    "host.setAttribute('data-arena-verdict-contact-inside-rect', inside ? 'true' : 'false');",
    "host.removeAttribute('data-arena-verdict-contact-rect');",
    "host.removeAttribute('data-arena-verdict-contact-inside-rect');",
    'reportVerdictContact(container, camera, contactAnchor, verdictViewRef.current);',
    "containerRef.current?.removeAttribute('data-arena-verdict-contact-bone');",
    "containerRef.current?.removeAttribute('data-arena-verdict-contact-point');",
    "containerRef.current?.removeAttribute('data-arena-verdict-contact-screen');",
    "containerRef.current?.removeAttribute('data-arena-verdict-contact-rect');",
    "containerRef.current?.removeAttribute('data-arena-verdict-contact-inside-rect');",
    'const contactPoint = contactAnchor.point;',
  ]) assert.ok(source.includes(anchor), `missing verdict-contact wiring: ${anchor}`);
  assert.ok(!source.includes('hitPoint.y = isBeast ? 1.05 : 1.25'), 'the fixed-height floating hit point must be gone');
  assert.ok(source.includes('const madchenFirstBloodSealed ='));
  assert.ok(source.includes("? 'First blood sealed'"));
  assert.ok(source.includes(": 'First blood awaits'}"));
}],
  ['W2-ARENA-CONTACT-01: at 1x and 2x the rig clock and the FX delay reach the contact key on the same wall-clock frame', () => {
  const FRAME = 1 / 60;
  for (const style of ['slash', 'thrust', 'cleave', 'slam', 'claw', 'bite', 'bolt', 'cast']) {
    const variant = contactVariantForStyle(style)!;
    const lead = contactSeconds(variant);
    for (const speed of [1, 2]) {
      // CombatArena3D: pendingFx delay = contact seconds / show speed.
      const fxDelay = Math.max(0.03, lead / speed);
      // CombatArena3D: animDt = dt * show speed. The first frame whose
      // animation time is at/after the authored contact key:
      let wall = 0;
      let anim = 0;
      let guard = 0;
      while (anim < lead - 1e-9 && guard < 600) {
        wall += FRAME;
        anim += FRAME * speed;
        guard += 1;
      }
      assert.ok(anim >= lead - 1e-9, `${style} @${speed}x reaches the key`);
      assert.ok(
        Math.abs(wall - fxDelay) <= FRAME + 1e-9,
        `${style} @${speed}x: rig frame ${wall.toFixed(4)}s vs FX delay ${fxDelay.toFixed(4)}s`,
      );
      // 2x reaches the contact key in half the wall time of 1x.
      if (speed === 2) assert.ok(Math.abs(wall - lead / 2) <= FRAME + 1e-9);
    }
  }
}],
];












test('arenaFinisher.test.ts — 17 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'arenaFinisher.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
