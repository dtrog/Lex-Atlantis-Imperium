// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createInitialCampaign, applyCombatOutcome } from './strategyEngine';
import { buildCombatOutcome, createCombatEncounter } from './combatEngine';
import { startArenaShow, advanceArenaShow } from './arenaShow';
import { sentenceUnfitToOrphanage } from './eugenicsEngine';
import { graduateMadchenIfReady } from './madchenEngine';
import { madchenBloodlust, recordMadchenArenaVictory } from './madchenOperations';
import {
  MADCHEN_BEAST_PET_SLAY_GLORY,
  MADCHEN_FIRST_BLOOD_NO_CANDIDATE,
  MADCHEN_BLOOD_RITES,
  madchenBloodRiteRecord,
  madchenBloodRites,
  madchenBloodRitesComplete,
  madchenFirstBloodOpponent,
  madchenRiteBoutSetup,
  nextMadchenBloodRite,
  recordMadchenBloodRiteBout,
  resolveFirstBloodLaunch,
} from './madchenBloodRites';
import { madchenArenaRequestPending, requestMadchenOpponent } from './madchenArenaRequest';
import type { CampaignState, DynastyHeir, SpectacleVerdict } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

function heir(overrides: Partial<DynastyHeir> = {}): DynastyHeir {
  return {
    id: 'heir_blade',
    name: 'Sexta Vex',
    gender: 'female',
    stats: { might: 6, agility: 6, intellect: 5, charisma: 5, cunning: 4, resilience: 5 },
    generation: 2,
    bornCycle: 0,
    ageCycles: 4,
    parentSpouseName: 'Livia Vex',
    inheritedTraitIds: [],
    potentialStats: {},
    doctrineFocus: 'Martial',
    isDesignatedHeir: false,
    tutoringLevel: 0,
    affinity: 40,
    politicalStance: 'Civic Reform',
    autonomyMood: 'Harmonious',
    willingToJoinMission: true,
    psyche: 100,
    madchen: { enrolled: true, trainingCycles: 4, graduated: false, disciplines: { gladius: 4, silence: 0, venom: 0, beastmastery: 0 } },
    combatXp: 0,
    combatLevel: 1,
    ...overrides,
  };
}

function fresh(overrides: Partial<CampaignState> = {}): CampaignState {
  const base = createInitialCampaign(PROFILE);
  return { ...base, dinarii: 1000, dynasty: { ...base.dynasty, heirs: [heir()] }, unterkind: [], ...overrides };
}

function maleUnterkind(id: string) {
  return { id, name: `Branded Child ${id}`, ageCycles: 5, brand: 'Unterkind' as const, gender: 'male' as const };
}

function playLudiBout(campaign: CampaignState, verdict: SpectacleVerdict, round: number): CampaignState {
  const victim = maleUnterkind(`blood_male_${round}`);
  const ready = { ...campaign, unterkind: [...(campaign.unterkind ?? []).filter((u) => u.id !== victim.id), victim] };
  const state = createCombatEncounter(ready.nations[0], 'gladiator_games', ready, {
    spectator: true,
    spectatorBout: {
      category: 'unterkind_practice',
      fighter: { kind: 'madchen', id: 'heir_blade', name: 'Sexta Vex', heirId: 'heir_blade' },
      victim: { kind: 'unterkind', id: victim.id, name: victim.name, gender: 'male' },
    },
  });
  assert.equal(state.units.find((u) => u.id === 'enemy_bout_unterkind')?.gender, 'male');
  const won = { ...state, phase: 'victory' as const, spectacleVerdict: verdict };
  const outcome = buildCombatOutcome(won, ready);
  assert.ok(outcome.spectatorBout?.boutId, 'each outcome gets a stable settlement id');
  assert.equal(outcome.spectacleVerdict, verdict, 'the chosen thumbs verdict reaches settlement');
  return applyCombatOutcome(ready, outcome);
}

function playMarkedBout(
  campaign: CampaignState,
  verdict: SpectacleVerdict,
  round: number,
  bloodRite: 2 | 3,
  victims: Array<{ kind: 'unterkind' | 'beast'; id: string; name: string; gender?: 'male' | 'female' }>,
): CampaignState {
  const victim = maleUnterkind(`rite_${bloodRite}_${round}`);
  const ready = { ...campaign, unterkind: [...(campaign.unterkind ?? []).filter((u) => u.id !== victim.id), victim] };
  const state = createCombatEncounter(ready.nations[0], 'gladiator_games', ready, {
    spectator: true,
    spectatorBout: {
      category: 'unterkind_practice',
      fighter: { kind: 'madchen', id: 'heir_blade', name: 'Sexta Vex', heirId: 'heir_blade' },
      victim: { kind: 'unterkind', id: victim.id, name: victim.name, gender: 'male' },
      bloodRite,
      victims,
    },
  });
  const won = { ...state, phase: 'victory' as const, spectacleVerdict: verdict };
  const outcome = buildCombatOutcome(won, ready);
  assert.ok(outcome.spectatorBout?.boutId, 'each marked rite bout gets a stable settlement id');
  assert.equal(outcome.spectatorBout?.bloodRite, bloodRite, 'the rite marker survives settlement');
  return applyCombatOutcome(ready, outcome);
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['the Ludi selects an explicitly male Unterkind and never promotes a female child into First Blood', () => {
  const female = { ...maleUnterkind('unterkind_female'), gender: 'female' as const };
  const male = maleUnterkind('unterkind_male');
  assert.deepEqual(madchenFirstBloodOpponent(fresh({ unterkind: [female, male] })), {
    id: male.id, name: male.name, gender: 'male', fromRoster: true,
  });
  assert.deepEqual(madchenFirstBloodOpponent(fresh({ unterkind: [female] })), {
    id: 'arena_unterkind_orphan', name: 'Unterkind Orphan', gender: 'male', fromRoster: false,
  }, 'the arena provides a male opponent only when no eligible child is in the orphanage');
  const preserved = fresh({
    eugenicsPolicy: { active: true, approvedTraits: [], rejectedTraits: ['silver_tongued'] },
    dynasty: { ...fresh().dynasty, heirs: [
      heir({ id: 'daughter_reject', name: 'Daughter Reject', gender: 'female', inheritedTraitIds: ['silver_tongued'] }),
      heir({ id: 'son_reject', name: 'Son Reject', gender: 'male', inheritedTraitIds: ['silver_tongued'] }),
    ] },
  });
  const branded = sentenceUnfitToOrphanage(preserved);
  assert.equal(branded.ok, true);
  assert.deepEqual(branded.state.unterkind?.map((u) => u.gender), ['female', 'male'], 'eugenics brands a child without changing her or his sex');
}],
  ['First Blood seals on the male Unterkind bout; ordinary single-victim slays and humiliations never advance the ladder past 1', () => {
  const id = 'heir_blade';
  let state = fresh();
  assert.equal(recordMadchenBloodRiteBout(state, id, 'slay', 'before-first-blood'), state, 'verdicts before First Blood cannot count');
  assert.equal(madchenBloodRites(state.dynasty.heirs[0])[0].requirements[0].current, 0);
  state = recordMadchenArenaVictory(state, id);
  const afterFirst = state.dynasty.heirs[0];
  assert.ok(afterFirst.madchen?.firstBloodCycle !== undefined, 'the Ludi bout sets First Blood');
  assert.equal(madchenBloodRiteRecord(afterFirst).completed, 1);
  assert.equal(madchenBloodlust(afterFirst), 22);
  // Two separate single-victim slays are NOT the double execution.
  state = recordMadchenBloodRiteBout(state, id, 'slay', 'single-1');
  state = recordMadchenBloodRiteBout(state, id, 'slay', 'single-2');
  assert.equal(madchenBloodRiteRecord(state.dynasty.heirs[0]).completed, 1, 'two single slays do not seal Second Blood');
  assert.equal(madchenBloodRiteRecord(state.dynasty.heirs[0]).fatalities, 2);
  // Nor does a single humiliation.
  state = recordMadchenBloodRiteBout(state, id, 'humiliate', 'single-3');
  assert.equal(madchenBloodRiteRecord(state.dynasty.heirs[0]).completed, 1);
  assert.equal(madchenBloodRiteRecord(state.dynasty.heirs[0]).humiliations, 1);
  const spare = recordMadchenBloodRiteBout(state, id, 'spare', 'bout-spare');
  assert.equal(madchenBloodRiteRecord(spare.dynasty.heirs[0]).fatalities, 2, 'a spare adds neither a fatality nor a humiliation');
  assert.equal(madchenBloodRiteRecord(spare.dynasty.heirs[0]).completed, 1);
  // The views carry the new milestone charges.
  assert.deepEqual(MADCHEN_BLOOD_RITES.map((d) => d.number), [1, 2, 3, 4]);
  assert.equal(MADCHEN_BLOOD_RITES[1].title, 'Second Blood');
  assert.equal(MADCHEN_BLOOD_RITES[2].title, 'Third Blood');
  assert.equal(MADCHEN_BLOOD_RITES[3].title, 'Fourth Blood');
  const views = madchenBloodRites(state.dynasty.heirs[0]);
  assert.equal(views[0].completed, true);
  assert.equal(views[1].active, true);
  assert.equal(views[1].requirements[0].label, 'Slay two Unterkind in one bout');
  assert.equal(views[2].requirements[0].label, 'Slay a beast and three Unterkind in one bout');
  assert.equal(views[3].requirements[0].label, 'Bloodlust');
  assert.equal(views[3].requirements[0].required, 90);
  const dup = recordMadchenBloodRiteBout(state, id, 'slay', 'single-3');
  assert.strictEqual(dup, state, 'settling the same bout id twice is a no-op');
}],
  ['Second Blood seals only on a bloodRite:2 bout slay — a humiliation verdict of that same bout does not', () => {
  const id = 'heir_blade';
  let state = fresh();
  state = recordMadchenArenaVictory(state, id);
  const two = [
    { kind: 'unterkind' as const, id: 'u1', name: 'Branded Child u1', gender: 'male' as const },
    { kind: 'unterkind' as const, id: 'u2', name: 'Branded Child u2', gender: 'male' as const },
  ];
  const hum = recordMadchenBloodRiteBout(state, id, 'humiliate', 'rite2-hum', undefined, { bloodRite: 2, victims: two });
  assert.equal(madchenBloodRiteRecord(hum.dynasty.heirs[0]).completed, 1, 'a humiliation on a marked rite bout does not seal Second Blood');
  assert.equal(madchenBloodRiteRecord(hum.dynasty.heirs[0]).humiliations, 1);
  const sealed = recordMadchenBloodRiteBout(state, id, 'slay', 'rite2-slay', undefined, { bloodRite: 2, victims: two });
  const girl = sealed.dynasty.heirs[0];
  assert.equal(madchenBloodRiteRecord(girl).completed, 2);
  assert.equal(madchenBloodRiteRecord(girl).fatalities, 1);
  assert.equal(madchenBloodRites(girl)[1].completed, true);
  assert.equal(nextMadchenBloodRite(girl)?.title, 'Third Blood');
}],
  ['the full settlement path seals Second Blood when the bout carries bloodRite:2', () => {
  const id = 'heir_blade';
  let state = fresh();
  state = recordMadchenArenaVictory(state, id);
  const two = [
    { kind: 'unterkind' as const, id: 'fu1', name: 'Branded Child fu1', gender: 'male' as const },
    { kind: 'unterkind' as const, id: 'fu2', name: 'Branded Child fu2', gender: 'male' as const },
  ];
  state = playMarkedBout(state, 'slay', 1, 2, two);
  const girl = state.dynasty.heirs[0];
  assert.equal(madchenBloodRiteRecord(girl).completed, 2);
  assert.equal(girl.madchen?.graduated, false, 'Second Blood alone never promotes');
}],
  ['Third Blood seals only on a bloodRite:3 bout slay; a beast-only or single-Unterkind slay never does, and drills alone still cannot graduate her', () => {
  const id = 'heir_blade';
  let state = fresh();
  state = recordMadchenArenaVictory(state, id);
  state = recordMadchenBloodRiteBout(state, id, 'slay', 'r2', undefined, {
    bloodRite: 2,
    victims: [
      { kind: 'unterkind' as const, id: 'x1', name: 'x1', gender: 'male' as const },
      { kind: 'unterkind' as const, id: 'x2', name: 'x2', gender: 'male' as const },
    ],
  });
  assert.equal(madchenBloodRiteRecord(state.dynasty.heirs[0]).completed, 2);
  // A beast-only slay (no rite marker) never seals Third Blood.
  state = recordMadchenBloodRiteBout(state, id, 'slay', 'beast-only', 'beasts');
  assert.equal(madchenBloodRiteRecord(state.dynasty.heirs[0]).completed, 2);
  // A single-Unterkind slay (no rite marker) never seals Third Blood either.
  state = recordMadchenBloodRiteBout(state, id, 'slay', 'single-unter');
  assert.equal(madchenBloodRiteRecord(state.dynasty.heirs[0]).completed, 2);
  // The marked rite bout seals it.
  const three = [
    { kind: 'beast' as const, id: 'wolf', name: 'Starved Arena Wolf' },
    { kind: 'unterkind' as const, id: 't1', name: 't1', gender: 'male' as const },
    { kind: 'unterkind' as const, id: 't2', name: 't2', gender: 'male' as const },
    { kind: 'unterkind' as const, id: 't3', name: 't3', gender: 'male' as const },
  ];
  state = recordMadchenBloodRiteBout(state, id, 'slay', 'rite3-slay', undefined, { bloodRite: 3, victims: three });
  const girl = state.dynasty.heirs[0];
  assert.equal(madchenBloodRiteRecord(girl).completed, 3);
  assert.equal(nextMadchenBloodRite(girl)?.title, 'Fourth Blood');
  assert.equal(madchenBloodRitesComplete(girl), false, 'three bloods are not yet all four');
  state = graduateMadchenIfReady(state, id);
  assert.equal(state.dynasty.heirs[0].madchen?.graduated, false, 'four drills plus three bloods still cannot make an Elite — only the Fourth Blood rampage does');
}],
  ['a pre-rites graduate stays Elite and is not sent back down the blood ladder', () => {
  const legacy = fresh({ dynasty: { ...fresh().dynasty, heirs: [heir({ madchen: { enrolled: true, trainingCycles: 4, graduated: true } })] } });
  assert.equal(madchenBloodRiteRecord(legacy.dynasty.heirs[0]).completed, 4);
  assert.equal(nextMadchenBloodRite(legacy.dynasty.heirs[0]), null);
}],
  ['a win over a female Unterkind feeds bloodlust but cannot open First Blood or count a rite', () => {
  const female = { ...maleUnterkind('blood_female'), gender: 'female' as const };
  const seeded = fresh({ unterkind: [female] });
  const start: CampaignState = {
    ...seeded,
    dynasty: {
      ...seeded.dynasty,
      heirs: seeded.dynasty.heirs.map((h) => ({ ...h, madchen: { ...h.madchen!, bloodlust: 30 } })),
    },
  };
  const state = createCombatEncounter(start.nations[0], 'gladiator_games', start, {
    spectator: true,
    spectatorBout: {
      category: 'unterkind_practice',
      fighter: { kind: 'madchen', id: 'heir_blade', name: 'Sexta Vex', heirId: 'heir_blade' },
      victim: { kind: 'unterkind', id: female.id, name: female.name, gender: 'female' },
    },
  });
  assert.equal(state.units.find((u) => u.id === 'enemy_bout_unterkind')?.gender, 'female', 'a stray female victim is not recast as male');
  const won = { ...state, phase: 'victory' as const, spectacleVerdict: 'slay' as const };
  const outcome = buildCombatOutcome(won, start);
  const after = applyCombatOutcome(start, outcome);
  const girl = after.dynasty.heirs[0];
  assert.equal(girl.madchen?.firstBloodCycle, undefined, 'a female Unterkind is not the First Blood opponent');
  assert.equal(madchenBloodlust(girl), 38, 'a later win feeds bloodlust by 8 (30 → 38) but cannot open First Blood');
  assert.equal(madchenBloodRiteRecord(girl).completed, 0);
  assert.match(after.markusBriefing, /First Blood still awaits/i);
  const falseStart = recordMadchenArenaVictory(start, 'heir_blade', { firstBloodEligible: false });
  assert.equal(falseStart.dynasty.heirs[0].madchen?.firstBloodCycle, undefined);
}],
  ['W2-MADCHEN-FIRSTBLOOD-01: the resolver refuses with a reason when nobody is enrolled, even if an Unterkind is waiting', () => {
  const base = fresh();
  const roster: CampaignState = {
    ...base,
    unterkind: [maleUnterkind('heir_own_branded_son')],
    dynasty: {
      ...base.dynasty,
      heirs: [withoutMadchen({ id: 'heir_son', name: 'Branded Son', gender: 'male' })],
    },
  };
  const none = resolveFirstBloodLaunch(roster);
  assert.equal(none.ok, false, 'an orphanage full of boys is never a Mädchen First Blood');
  assert.equal(none.heirId, undefined);
  assert.equal(none.reason, 'Enrol a daughter in the Atlantis Mädchen first.');
  assert.equal(none.reason, MADCHEN_FIRST_BLOOD_NO_CANDIDATE);
  assert.equal(
    resolveFirstBloodLaunch(roster, 'heir_son').ok,
    false,
    'a requested heir who is not enrolled is never fielded'
  );
  const empty: CampaignState = { ...roster, dynasty: { ...roster.dynasty, heirs: [] } };
  assert.equal(resolveFirstBloodLaunch(empty).ok, false);
  // An enrolled girl is enough even with no Unterkind in the house: the Ludi supplies the male opponent.
  const enrolled: CampaignState = { ...roster, unterkind: [], dynasty: { ...roster.dynasty, heirs: [heir()] } };
  const ok = resolveFirstBloodLaunch(enrolled);
  assert.equal(ok.ok, true);
  assert.equal(ok.heirId, 'heir_blade');
  assert.equal(madchenFirstBloodOpponent(enrolled).name, 'Unterkind Orphan');
}],
  ['W2-MADCHEN-FIRSTBLOOD-01: an enrolled request wins, else the least-advanced girl goes, Elite only when no unfinished girl remains', () => {
  const base = fresh();
  const elite = heir({
    id: 'heir_elite',
    name: 'Julia Vex',
    madchen: { enrolled: true, trainingCycles: 4, graduated: true, firstBloodCycle: 1, bloodlust: 62 },
  });
  const twoBloods = heir({
    id: 'heir_two',
    name: 'Octavia Vex',
    madchen: {
      enrolled: true,
      trainingCycles: 4,
      graduated: false,
      firstBloodCycle: 1,
      bloodlust: 30,
      bloodRites: { completed: 2, fatalities: 1, humiliations: 1 },
    },
  });
  const freshGirl = heir({ id: 'heir_fresh', name: 'Lyra Vex' });
  const freshTwin = heir({ id: 'heir_twin', name: 'Vibia Vex' });
  const camp: CampaignState = {
    ...base,
    dynasty: { ...base.dynasty, heirs: [elite, twoBloods, freshGirl, freshTwin] },
  };
  assert.equal(
    resolveFirstBloodLaunch(camp).heirId,
    'heir_fresh',
    'unfinished girls go before an Elite; fewest bloods first; array order breaks the tie'
  );
  assert.equal(resolveFirstBloodLaunch(camp, 'heir_twin').heirId, 'heir_twin', 'a requested, enrolled daughter is honoured');
  assert.equal(resolveFirstBloodLaunch(camp, 'heir_elite').heirId, 'heir_elite', 'even an Elite can be requested by name');
  assert.equal(resolveFirstBloodLaunch(camp, 'heir_missing').heirId, 'heir_fresh', 'an unknown request falls back to the default girl');
  assert.equal(resolveFirstBloodLaunch(camp, 'heir_son').heirId, 'heir_fresh', 'a non-enrolled request falls back too');

  const withSon: CampaignState = {
    ...camp,
    dynasty: { ...camp.dynasty, heirs: [withoutMadchen({ id: 'heir_son', name: 'Branded Son', gender: 'male' }), twoBloods, elite] },
  };
  assert.equal(resolveFirstBloodLaunch(withSon).heirId, 'heir_two', 'the non-enrolled son is skipped though he is first in the array');
  assert.equal(resolveFirstBloodLaunch(withSon, 'heir_son').heirId, 'heir_two');

  const onlyElite: CampaignState = { ...camp, dynasty: { ...camp.dynasty, heirs: [elite, elite] } };
  assert.deepEqual(
    resolveFirstBloodLaunch(onlyElite),
    { ok: true, heirId: 'heir_elite' },
    'when every enrolled girl is Elite the first one is fielded rather than nobody'
  );
  const eliteFirst: CampaignState = {
    ...camp,
    dynasty: { ...camp.dynasty, heirs: [elite, { ...elite, id: 'heir_elite_two', name: 'Antonia Vex' }] },
  };
  assert.equal(resolveFirstBloodLaunch(eliteFirst).heirId, 'heir_elite');
}],
  ['W2-MADCHEN-FIRSTBLOOD-01: the card is disabled without a Mädchen, names the resolved girl, and the launcher refuses before any fighter is built', () => {
  const polity = readFileSync(new URL('../components/PolityView.tsx', import.meta.url), 'utf8');
  const app = readFileSync(new URL('../App.tsx', import.meta.url), 'utf8');

  // One resolver feeds the card's name, the opponent helper and the click payload.
  assert.match(polity, /const madchenLaunch = resolveFirstBloodLaunch\(campaign\);/);
  assert.match(instrumentCard(polity, 'arena-bout-unterkind'), / disabled=\{!madchen\}/);
  assert.match(instrumentCard(polity, 'arena-bout-unterkind'), /onClick=\{\(\) => onLaunchSpectatorBout\('unterkind_practice', undefined, undefined, madchen\?\.id\)\}/);
  assert.match(polity, /const firstBloodOpponent = madchenFirstBloodOpponent\(campaign\);/);
  assert.match(polity, /`Your Mädchen \$\{madchen\.name\} vs \$\{firstBloodOpponent\.name\} · male Unterkind/, 'the card prints the chosen daughter and the opponent');
  assert.ok(polity.includes('Fighter: none — enrol a daughter in the Atlantis Mädchen'), 'the no-Mädchen footer no longer offers an unfit heir');
  assert.equal(polity.includes('enrol a Mädchen or sentence an unfit heir'), false);
  assert.ok(polity.includes('Enrol a daughter in the Atlantis Mädchen to open a First Blood card.'));

  // The launcher: requested id in, resolver out; a refusal toasts and returns false BEFORE any fighter exists.
  assert.match(app, /category === 'unterkind_practice' \? resolveFirstBloodLaunch\(campaign, requestedMadchenId\) : undefined/);
  const guard = app.match(/if \(category === 'unterkind_practice' && !madchen\) \{\s*showToast\(madchenLaunch\?\.reason \?\? 'Enrol a daughter in the Atlantis Mädchen first\.'\);\s*return false;\s*\}/);
  assert.ok(guard, 'the !ok path shows the resolver reason as a toast and returns false');
  const guardAt = app.indexOf('if (category === \'unterkind_practice\' && !madchen) {');
  const fighterAt = app.indexOf('const fighter =', guardAt);
  const victimAt = app.indexOf('const firstBloodVictim = madchen && !riteBout ? madchenFirstBloodOpponent(campaign) : undefined;', guardAt);
  assert.ok(fighterAt > guardAt && victimAt > guardAt, 'the refusal returns before a fighter or victim is constructed');
  // For unterkind_practice the roster Unterkind slot is deliberately undefined;
  // the only way into the `kind: 'unterkind'` fighter branch is unreachable there.
  assert.match(app, /const unterkind = category === 'unterkind_practice' \? undefined : \(campaign\.unterkind \?\? \[\]\)\[0\];/);
  assert.match(app, /const fighter =\s+madchen\s+\?\s+\{\s+kind: 'madchen' as const,\s+id: madchen\.id,\s+name: madchen\.name,\s+heirId: madchen\.id,\s+\}/);
  // The card is disabled when !madchen, so a click is a no-op; the guard covers any other caller.
  assert.match(app, /onEnterMadchenBloodRite=\{\(heirId: string\) =>\s+launchSpectatorBout\('unterkind_practice', undefined, undefined, heirId\)/);

  // With exactly one enrolled Mädchen the resolver's girl is the printed one, and her opponent is the male Ludi victim.
  const single = fresh({ unterkind: [maleUnterkind('ludi_male'), { ...maleUnterkind('ludi_female'), gender: 'female' as const }] });
  const launch = resolveFirstBloodLaunch(single);
  assert.equal(launch.ok, true);
  const girl = single.dynasty.heirs.find((h) => h.id === launch.heirId);
  assert.equal(girl?.name, 'Sexta Vex');
  const opponent = madchenFirstBloodOpponent(single);
  assert.equal(opponent.name, 'Branded Child ludi_male');
  assert.equal(opponent.gender, 'male');
  assert.equal(opponent.fromRoster, true);
}],
  ['E4: a pending beast request adds crowd favour on a slay, counts the fatality, and settlement consumes the request latch', () => {
    const id = 'heir_blade';
    const ready = fresh({ arenaRecord: { tournamentsHeld: 1, tournamentsWon: 1, spectacleHigh: 4, crowdFervor: 20 } });
    const started: CampaignState = {
      ...ready,
      dynasty: {
        ...ready.dynasty,
        heirs: [heir({ madchen: { enrolled: true, trainingCycles: 4, graduated: false, firstBloodCycle: 1, bloodlust: 40, disciplines: { gladius: 4, silence: 0, venom: 0, beastmastery: 0 } } })],
      },
    };
    const asked = requestMadchenOpponent(started, id, 'beasts');
    assert.equal(asked.ok, true);
    assert.equal(asked.opponent?.name, 'Starved Arena Wolf');
    assert.equal(asked.firstBlood, false);
    assert.equal(asked.bloodlustAfter, 30);
    assert.equal(madchenArenaRequestPending(asked.state, id)?.gloryClass, 'beasts');
    const settled = recordMadchenBloodRiteBout(asked.state, id, 'slay', 'e4-beast-bout');
    assert.equal(settled.arenaRecord?.crowdFervor, 20 + MADCHEN_BEAST_PET_SLAY_GLORY);
    assert.equal(settled.arenaRecord?.tournamentsHeld, 1, 'the rest of the arena record is preserved');
    assert.equal(madchenBloodRiteRecord(settled.dynasty.heirs[0]).fatalities, 1);
    assert.equal(madchenArenaRequestPending(settled, id), null, 'settlement consumes the pending request');
    assert.equal(settled.dynasty.heirs[0].madchen?.arenaRequests?.requests, 1, 'the request count is kept');
    // The same verdict with neither a class nor a pending request leaves crowd favour alone.
    const plain = fresh({ arenaRecord: { tournamentsHeld: 0, tournamentsWon: 0, spectacleHigh: 0, crowdFervor: 20 } });
    const plainStarted: CampaignState = {
      ...plain,
      dynasty: {
        ...plain.dynasty,
        heirs: [heir({ madchen: { enrolled: true, trainingCycles: 4, graduated: false, firstBloodCycle: 1, bloodlust: 40, disciplines: { gladius: 4, silence: 0, venom: 0, beastmastery: 0 } } })],
      },
    };
    const plainSettled = recordMadchenBloodRiteBout(plainStarted, id, 'slay', 'plain-bout');
    assert.equal(plainSettled.arenaRecord?.crowdFervor, 20, 'a slay with no class never invents glory');
    assert.equal(madchenBloodRiteRecord(plainSettled.dynasty.heirs[0]).fatalities, 1);
  }],
  ['E4: pet slays credit glory explicitly; spare, humiliation and a named-rival slay do not; the arena cap holds at 100', () => {
    const id = 'heir_blade';
    const started = fresh({ arenaRecord: { tournamentsHeld: 0, tournamentsWon: 0, spectacleHigh: 0, crowdFervor: 50 } });
    const ready: CampaignState = {
      ...started,
      dynasty: {
        ...started.dynasty,
        heirs: [heir({ madchen: { enrolled: true, trainingCycles: 4, graduated: false, firstBloodCycle: 1, bloodlust: 30, disciplines: { gladius: 4, silence: 0, venom: 0, beastmastery: 0 } } })],
      },
    };
    const pet = recordMadchenBloodRiteBout(ready, id, 'slay', 'pet-bout', 'pets');
    assert.equal(pet.arenaRecord?.crowdFervor, 52);
    assert.equal(madchenBloodRiteRecord(pet.dynasty.heirs[0]).fatalities, 1);
    const spare = recordMadchenBloodRiteBout(pet, id, 'spare', 'spare-bout', 'pets');
    assert.equal(spare.arenaRecord?.crowdFervor, 52, 'a spare adds no crowd favour');
    const humiliate = recordMadchenBloodRiteBout(spare, id, 'humiliate', 'hum-bout', 'beasts');
    assert.equal(humiliate.arenaRecord?.crowdFervor, 52, 'a humiliation adds no crowd favour');
    assert.equal(madchenBloodRiteRecord(humiliate.dynasty.heirs[0]).humiliations, 1);
    const rival = recordMadchenBloodRiteBout(humiliate, id, 'slay', 'rival-bout', 'named_rivals');
    assert.equal(rival.arenaRecord?.crowdFervor, 52, 'a named-rival slay counts the fatality but no crowd favour');
    assert.equal(madchenBloodRiteRecord(rival.dynasty.heirs[0]).fatalities, 2);
    const hot: CampaignState = { ...rival, arenaRecord: { ...rival.arenaRecord!, crowdFervor: 99 } };
    assert.equal(recordMadchenBloodRiteBout(hot, id, 'slay', 'hot-bout', 'beasts').arenaRecord?.crowdFervor, 100);
  }],
  ['E4: a replayed bout id cannot credit crowd favour twice, and a fresh request credits again on a new bout id', () => {
    const id = 'heir_blade';
    const started = fresh({ arenaRecord: { tournamentsHeld: 0, tournamentsWon: 0, spectacleHigh: 0, crowdFervor: 10 } });
    const ready: CampaignState = {
      ...started,
      dynasty: {
        ...started.dynasty,
        heirs: [heir({ madchen: { enrolled: true, trainingCycles: 4, graduated: false, firstBloodCycle: 1, bloodlust: 60, bloodRites: { completed: 1, fatalities: 0, humiliations: 0 }, disciplines: { gladius: 4, silence: 0, venom: 0, beastmastery: 0 } } })],
      },
    };
    const asked = requestMadchenOpponent(ready, id, 'beasts');
    assert.equal(asked.ok, true);
    const settled = recordMadchenBloodRiteBout(asked.state, id, 'slay', 'e4-dedupe');
    assert.equal(settled.arenaRecord?.crowdFervor, 12);
    const replay = recordMadchenBloodRiteBout(settled, id, 'slay', 'e4-dedupe');
    assert.equal(replay, settled, 'the replayed outcome is a no-op');
    assert.equal(replay.arenaRecord?.crowdFervor, 12);
    const askedAgain = requestMadchenOpponent(settled, id, 'beasts');
    assert.equal(askedAgain.ok, true);
    assert.equal(askedAgain.opponent?.name, 'Ravenous Dire Wolf');
    const second = recordMadchenBloodRiteBout(askedAgain.state, id, 'slay', 'e4-dedupe-2');
    assert.equal(second.arenaRecord?.crowdFervor, 14);
    assert.equal(madchenBloodRiteRecord(second.dynasty.heirs[0]).fatalities, 2);
    assert.equal(madchenArenaRequestPending(second, id), null);
  }],
  ['Wave 105 — Second Blood fields two opponents, and the real settlement kills both and seals the rite', () => {
    const id = 'heir_blade';
    const base = fresh();
    const start: CampaignState = {
      ...base,
      dynasty: {
        ...base.dynasty,
        heirs: [heir({ madchen: { enrolled: true, trainingCycles: 4, graduated: false, firstBloodCycle: 1, bloodlust: 60, bloodRites: { completed: 1, fatalities: 1, humiliations: 0 }, disciplines: { gladius: 4, silence: 0, venom: 0, beastmastery: 0 } } })],
      },
    };
    const setup = madchenRiteBoutSetup(start, id);
    assert.ok(setup, 'a rite 2 girl gets a prepared bout');
    assert.equal(setup!.bloodRite, 2);
    assert.equal(setup!.victims.length, 2, 'Second Blood is two Unterkind, not one');
    assert.ok(setup!.victims.every((v) => v.kind === 'unterkind'));
    const encounter = createCombatEncounter(start.nations[0], 'gladiator_games', start, {
      spectator: true,
      spectatorBout: {
        category: 'unterkind_practice',
        fighter: { kind: 'madchen', id, name: 'Sexta Vex', heirId: id },
        bloodRite: setup!.bloodRite,
        victims: setup!.victims,
      },
    });
    const foes = encounter.units.filter((u) => u.faction === 'enemy' && u.hp > 0);
    assert.equal(foes.length, 2, 'the arena fields both Second Blood opponents');
    const won = { ...encounter, phase: 'victory' as const, spectacleVerdict: 'slay' as const };
    const outcome = buildCombatOutcome(won, start);
    const after = applyCombatOutcome(start, outcome);
    assert.equal(madchenBloodRiteRecord(after.dynasty.heirs[0]).completed, 2, 'slaying the pair seals Second Blood');
    assert.equal(after.dynasty.heirs[0].madchen?.graduated, false);
  }],
  ['Wave 105 — Third Blood fields three Unterkind and the beast', () => {
    const id = 'heir_blade';
    const base = fresh();
    const start: CampaignState = {
      ...base,
      dynasty: {
        ...base.dynasty,
        heirs: [heir({ madchen: { enrolled: true, trainingCycles: 4, graduated: false, firstBloodCycle: 1, bloodlust: 60, bloodRites: { completed: 2, fatalities: 2, humiliations: 0 }, disciplines: { gladius: 4, silence: 0, venom: 0, beastmastery: 0 } } })],
      },
    };
    const setup = madchenRiteBoutSetup(start, id);
    assert.ok(setup);
    assert.equal(setup!.bloodRite, 3);
    assert.equal(setup!.victims.filter((v) => v.kind === 'unterkind').length, 3);
    assert.equal(setup!.victims.filter((v) => v.kind === 'beast').length, 1);
  }],
  ['Wave 105 — Third Blood fields the house beast, kills all four victims and seals the rite', () => {
    const id = 'heir_blade';
    const base = fresh();
    const beast = {
      id: 'pet_wolf',
      name: 'Grey Wolf',
      species: 'Wolf',
      tamed: true,
      stats: { maxHp: 40, attack: 12, armor: 1, moveRange: 3 },
    } as unknown as CampaignState['pets'][number];
    const start: CampaignState = {
      ...base,
      activePetId: 'pet_wolf',
      pets: [beast],
      unterkind: [maleUnterkind('rite_a'), { ...maleUnterkind('rite_b'), gender: 'female' as const }, maleUnterkind('rite_c')],
      dynasty: {
        ...base.dynasty,
        heirs: [heir({ madchen: { enrolled: true, trainingCycles: 4, graduated: false, firstBloodCycle: 1, bloodlust: 60, bloodRites: { completed: 2, fatalities: 2, humiliations: 0 }, disciplines: { gladius: 4, silence: 0, venom: 0, beastmastery: 0 } } })],
      },
    };
    const setup = madchenRiteBoutSetup(start, id);
    assert.ok(setup, 'a rite 3 girl gets a prepared bout');
    assert.equal(setup!.bloodRite, 3);
    assert.equal(setup!.victims.filter((v) => v.kind === 'unterkind').length, 3);
    assert.equal(setup!.victims.find((v) => v.kind === 'beast')?.id, 'pet_wolf', 'the house beast is the rite beast');
    const encounter = createCombatEncounter(start.nations[0], 'gladiator_games', start, {
      spectator: true,
      spectatorBout: {
        category: 'unterkind_practice',
        fighter: { kind: 'madchen', id, name: 'Sexta Vex', heirId: id },
        bloodRite: setup!.bloodRite,
        victims: setup!.victims,
      },
    });
    const foes = encounter.units.filter((u) => u.faction === 'enemy' && u.hp > 0);
    assert.equal(foes.length, 4, 'the arena fields three Unterkind and the beast');
    assert.ok(foes.some((u) => u.beastArchetype), 'the beast is a beast on the sand');
    const won = { ...encounter, phase: 'victory' as const, spectacleVerdict: 'slay' as const };
    const outcome = buildCombatOutcome(won, start);
    const after = applyCombatOutcome(start, outcome);
    assert.equal(madchenBloodRiteRecord(after.dynasty.heirs[0]).completed, 3, 'slaying all four seals Third Blood');
    assert.equal(after.unterkind?.length ?? 0, 0, 'all three Unterkind leave the roll');
    assert.equal(after.pets.length, 0, 'the slain beast leaves the house roster');
    assert.equal(after.activePetId, null, 'the active beast is cleared');
  }],
  ['Wave 105 — synthetic rite victims get ids that never collide with a real roster id', () => {
    const base = fresh();
    const start: CampaignState = {
      ...base,
      unterkind: [maleUnterkind('arena_rite_orphan_2')],
      dynasty: {
        ...base.dynasty,
        heirs: [heir({ madchen: { enrolled: true, trainingCycles: 4, graduated: false, firstBloodCycle: 1, bloodlust: 60, bloodRites: { completed: 1, fatalities: 1, humiliations: 0 }, disciplines: { gladius: 4, silence: 0, venom: 0, beastmastery: 0 } } })],
      },
    };
    const setup = madchenRiteBoutSetup(start, 'heir_blade');
    assert.equal(setup?.victims.length, 2);
    assert.equal(new Set(setup!.victims.map((v) => v.id)).size, 2, 'the orphan does not reuse the roster id');
    assert.equal(setup!.victims[0].id, 'arena_rite_orphan_2');
  }],
  ['Wave 105 — the real arena show runs both Second and Third Blood to a victory', () => {
    const id = 'heir_blade';
    for (const completed of [1, 2]) {
      const base = fresh();
      const start: CampaignState = {
        ...base,
        dynasty: {
          ...base.dynasty,
          heirs: [heir({ madchen: { enrolled: true, trainingCycles: 4, graduated: false, firstBloodCycle: 1, bloodlust: 60, bloodRites: { completed, fatalities: completed, humiliations: 0 }, disciplines: { gladius: 4, silence: 0, venom: 0, beastmastery: 0 } } })],
        },
      };
      const setup = madchenRiteBoutSetup(start, id);
      assert.ok(setup);
      const encounter = createCombatEncounter(start.nations[0], 'gladiator_games', start, {
        spectator: true,
        spectatorBout: {
          category: 'unterkind_practice',
          fighter: { kind: 'madchen', id, name: 'Sexta Vex', heirId: id },
          bloodRite: setup!.bloodRite,
          victims: setup!.victims,
        },
      });
      let combat = startArenaShow(encounter, start);
      for (let step = 0; step < 400 && combat.phase === 'player'; step += 1) {
        combat = advanceArenaShow(start, combat, 2000).combat;
      }
      assert.equal(combat.phase, 'victory', `blood rite ${setup!.bloodRite} is winnable by the lone Mädchen`);
    }
  }],
];





// ── W2-MADCHEN-FIRSTBLOOD-01 — the First Blood card only ever launches a real Mädchen ──

function withoutMadchen(overrides: Partial<DynastyHeir> = {}): DynastyHeir {
  const { madchen: _enrolment, ...rest } = heir(overrides);
  return rest as DynastyHeir;
}




function instrumentCard(source: string, testId: string): string {
  const at = source.indexOf(`data-testid="${testId}"`);
  assert.ok(at > 0, `the ${testId} card exists`);
  const start = source.lastIndexOf('<button', at);
  const end = source.indexOf('className=', at);
  assert.ok(start >= 0 && end > at, `the ${testId} card opening tag is readable`);
  return source.slice(start, end);
}

test('madchenBloodRites.test.ts — 18 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'madchenBloodRites.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
