// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createInitialCampaign, applyCombatOutcome } from './strategyEngine';
import { buildCombatOutcome, createCombatEncounter } from './combatEngine';
import { sentenceUnfitToOrphanage } from './eugenicsEngine';
import { graduateMadchenIfReady } from './madchenEngine';
import { madchenBloodlust, recordMadchenArenaVictory } from './madchenOperations';
import {
  MADCHEN_FIRST_BLOOD_NO_CANDIDATE,
  MADCHEN_BLOOD_RITES,
  madchenBloodRiteRecord,
  madchenBloodRites,
  madchenBloodRitesComplete,
  madchenFirstBloodOpponent,
  nextMadchenBloodRite,
  recordMadchenBloodRiteBout,
  resolveFirstBloodLaunch,
} from './madchenBloodRites';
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
    madchen: { enrolled: true, trainingCycles: 4, graduated: false },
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
  ['six wins seal the four bloods only with alternating slay and humiliation behind the bloodlust thresholds', () => {
  const id = 'heir_blade';
  const sequence: SpectacleVerdict[] = ['slay', 'humiliate', 'slay', 'humiliate', 'slay', 'humiliate'];
  const expectedCompleted = [1, 2, 2, 3, 3, 4];
  const expectedLust = [22, 30, 38, 46, 54, 62];
  let state = fresh();
  assert.equal(recordMadchenBloodRiteBout(state, id, 'slay', 'before-first-blood'), state, 'verdicts before First Blood cannot count');
  assert.equal(madchenBloodRites(state.dynasty.heirs[0])[0].requirements[0].current, 0);
  for (let i = 0; i < sequence.length; i += 1) {
    state = recordMadchenArenaVictory(state, id);
    state = recordMadchenBloodRiteBout(state, id, sequence[i], `bout-${i + 1}`);
    const after = state.dynasty.heirs[0];
    const record = madchenBloodRiteRecord(after);
    assert.equal(record.completed, expectedCompleted[i], `completed bloods after win ${i + 1}`);
    assert.equal(madchenBloodlust(after), expectedLust[i], `bloodlust after win ${i + 1}`);
    assert.equal(after.madchen?.graduated, false, 'a win before all four bloods never sets Elite');
    if (i === 0) {
      const views = madchenBloodRites(after);
      assert.equal(views[0].completed, true);
      assert.equal(views[1].active, true);
      assert.equal(views[2].locked, true);
      assert.equal(views[1].requirements.find((r) => r.label === 'Bloodlust')?.current, 22);
      const spare = recordMadchenBloodRiteBout(state, id, 'spare', 'bout-spare');
      assert.equal(madchenBloodRiteRecord(spare.dynasty.heirs[0]).fatalities, 1, 'a spare neither adds a fatality nor a humiliation');
      assert.equal(madchenBloodRiteRecord(spare.dynasty.heirs[0]).completed, 1);
    }
  }
  let maxed = state.dynasty.heirs[0];
  assert.deepEqual(MADCHEN_BLOOD_RITES.map((d) => d.number), [1, 2, 3, 4]);
  assert.equal(madchenBloodRitesComplete(maxed), true);
  assert.equal(nextMadchenBloodRite(maxed), null);
  const dup = recordMadchenBloodRiteBout(state, id, 'humiliate', 'bout-6');
  assert.strictEqual(dup, state, 'settling the same bout id twice is a no-op');
  assert.equal(maxed.madchen?.graduated, false, 'rites still need the training latch');
  state = graduateMadchenIfReady(state, id);
  maxed = state.dynasty.heirs[0];
  assert.equal(maxed.madchen?.graduated, true);
  assert.equal(maxed.madchen?.trainingCycles, 4);
}],
  ['real combat settlements wire slay and humiliation verdicts into the four bloods and graduate her on the sixth', () => {
  let state = fresh();
  const sequence: SpectacleVerdict[] = ['slay', 'humiliate', 'slay', 'humiliate', 'slay', 'humiliate'];
  const expected = [1, 2, 2, 3, 3, 4];
  for (let i = 0; i < sequence.length; i += 1) {
    state = playLudiBout(state, sequence[i], i + 1);
    const girl = state.dynasty.heirs[0];
    assert.equal(madchenBloodRiteRecord(girl).completed, expected[i]);
    assert.equal(girl.madchen?.firstBloodCycle, state.cycle);
    assert.equal(girl.madchen?.graduated, i === sequence.length - 1, 'only the final blood promotes after four drills');
  }
  const elite = state.dynasty.heirs[0];
  assert.equal(madchenBloodlust(elite), 62);
  assert.equal(madchenBloodRiteRecord(elite).humiliations, 3);
  assert.equal(madchenBloodRiteRecord(elite).fatalities, 3);
  assert.equal(madchenBloodRites(elite).every((mission) => mission.completed), true);
}],
  ['a pre-rites graduate stays Elite and is not sent back down the blood ladder', () => {
  const legacy = fresh({ dynasty: { ...fresh().dynasty, heirs: [heir({ madchen: { enrolled: true, trainingCycles: 4, graduated: true } })] } });
  assert.equal(madchenBloodRiteRecord(legacy.dynasty.heirs[0]).completed, 4);
  assert.equal(nextMadchenBloodRite(legacy.dynasty.heirs[0]), null);
}],
  ['a win over a female Unterkind feeds bloodlust but cannot open First Blood or count a rite', () => {
  const female = { ...maleUnterkind('blood_female'), gender: 'female' as const };
  const start = fresh({ unterkind: [female] });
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
  assert.equal(madchenBloodlust(girl), 8, 'the win still feeds bloodlust');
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
  const victimAt = app.indexOf('const firstBloodVictim = madchen ? madchenFirstBloodOpponent(campaign) : undefined;', guardAt);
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

test('madchenBloodRites.test.ts — 8 cases', async () => {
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
