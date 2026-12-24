import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  FATALITY_ATTACK_DURATION,
  FATALITY_ATTACK_START,
  finisherContactCues,
  finisherImpactDelay,
  resolveFinisherStyle,
  type FinisherIdentity,
  type FatalityStyleId,
} from './arenaFinisher';
import { ARENA_SFX_CUES } from './arenaAudio';

test('all six signature finishers are distinct, complete, and tied to real attack clips', () => {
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
});

test('the visible high-resolution model wins over generic role labels, with beasts first', () => {
  assert.equal(resolveFinisherStyle({ modelId: 'heir_female', roleTag: 'Heir · Jurisprudence', gender: 'female' }).id, 'maedchen');
  assert.equal(resolveFinisherStyle({ modelId: 'vanguard', roleTag: 'Mädchen Vanguard' }).id, 'maedchen', 'Mädchen role wins even with the older vanguard model');
  assert.equal(resolveFinisherStyle({ modelId: 'executioner', roleTag: 'imperator' }).id, 'carnifex', 'Carnifex skin wins over an imperator role');
  assert.equal(resolveFinisherStyle({ modelId: 'citizen', roleTag: 'Sovereign Guard' }).id, 'imperial');
  assert.equal(resolveFinisherStyle({ isBeast: true, modelId: 'executioner' }).id, 'beast', 'beast check precedes every human route');
  assert.equal(resolveFinisherStyle({ roleTag: 'MÄDCHEN · Elite' }).id, 'maedchen', 'case-insensitive role matching');
  assert.equal(resolveFinisherStyle({}).id, 'gladiator', 'safe fallback for unnamed combatants');
});

test('contact timing lands on each attack clip key rather than a shared early flash', () => {
  assert.equal(FATALITY_ATTACK_DURATION, 1.2);
  assert.equal(FATALITY_ATTACK_START, 0.05);
  const expected: Record<string, number> = { imperial: 0.722, vanguard: 0.626, maedchen: 0.71, carnifex: 0.71, gladiator: 0.71, beast: 0.65 };
  for (const [id, value] of Object.entries(expected)) {
    const style = resolveFinisherStyle(id === 'imperial' ? { unitId: 'hero' } : id === 'vanguard' ? { modelId: 'vanguard' } : id === 'maedchen' ? { modelId: 'heir_female' } : id === 'carnifex' ? { modelId: 'executioner' } : id === 'beast' ? { isBeast: true } : {});
    assert.equal(style.id, id);
    assert.ok(Math.abs(finisherImpactDelay(style) - value) < 1e-12, `${id} impact at ${value}s`);
  }
  assert.ok(finisherImpactDelay(resolveFinisherStyle({ unitId: 'hero' })) > finisherImpactDelay(resolveFinisherStyle({ modelId: 'vanguard' })), 'the overhead is later than the thrust');
});

test('the slay cut uses the selected style for its label, clip, VFX, and dynamic restore timing', async () => {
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
});
test('the tiers answer the thumb at the strike: laugh for a humiliation, cheer for a slay', async () => {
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
});

test('the contact frame fires a real cue stack per style, and mockery never sounds like a kill', () => {
  const ids = new Set(ARENA_SFX_CUES.map((c) => c.id));
  const styles: FatalityStyleId[] = ['imperial', 'vanguard', 'maedchen', 'carnifex', 'gladiator', 'beast'];
  for (const style of styles) {
    const kill = finisherContactCues(style, 'fatality');
    assert.ok(kill.length >= 2, `${style} needs a contact stack`);
    for (const id of kill) assert.ok(ids.has(id), `${style} unknown cue ${id}`);
    assert.ok(kill.includes('impact_flesh') || kill.includes('blade_clash'), `${style} needs a true contact cue`);
    const joke = finisherContactCues(style, 'humiliation');
    assert.ok(joke.length >= 2);
    assert.ok(joke.includes('crowd_laugh'));
    assert.ok(!joke.includes('impact_flesh'), `${style} mockery must not sound like a kill`);
    assert.notDeepEqual(kill, joke);
  }
  assert.equal(new Set(styles.map((s) => finisherContactCues(s, 'fatality').join(','))).size, 6, 'each style has its own stack');
});

test('the contact beat plays the helper stack through arenaAudio while the crowd cheer stays', async () => {
  const source = await readFile(new URL('../components/CombatArena3D.tsx', import.meta.url), 'utf8');
  assert.match(source, /beat\(strikeDelay,[\s\S]{0,2500}?playArenaCue\(/);
  assert.match(source, /beat\(strikeDelay,[\s\S]{0,900}?finisherContactCues\(finisher\.id, cineKind\)[\s\S]{0,160}?playArenaCue\(/);
  assert.ok(source.includes("playArenaCrowd('cheer')"), 'the slay cheer must remain');
  assert.ok(source.includes("playArenaCrowd('laugh')"), 'the humiliation laugh must remain');
});

test('W2-VERDICT-CONTACT-01: the verdict beat pulses every fallen rival without a state restart and clears its readout', async () => {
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
});
