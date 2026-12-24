// @consolidated-by scripts/consolidate-tests.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { actaDiurnaBoard } from './actaDiurna';
import { advanceArenaShow, startArenaShow } from './arenaShow';
import { arenaTrialLedger } from './arenaTrial';
import { buildCombatOutcome, createCombatEncounter } from './combatEngine';
import { deriveCrowd } from './crowdMoodEngine';
import { spectacleVerdict } from './spectacleInterventions';
import { applyCombatOutcome, createInitialCampaign } from './strategyEngine';
import { addPropagandaBelief } from './propagandaEngine';
import {
  LEGACY_VERDICT_DELTAS,
  VERDICT_CHANT_BOREDOM,
  VERDICT_CHANT_FAVOUR,
  VERDICT_CHANT_FERVOR,
  VERDICT_CHANT_IGNORED,
  VERDICT_CHANT_LINES,
  VERDICT_HISTORY_CAP,
  VERDICT_MERCY_CHANT_SATIETY,
  normalizeVerdictHistory,
  verdictChant,
  verdictPayout,
  verdictSatietyFavour,
  verdictSatietyStreak,
} from './verdictMemory';
import type {
  CampaignState,
  CombatState,
  CombatVisualEvent,
  CrowdDemand,
  SpectacleVerdict,
  VerdictCrowdSnapshot,
} from './types';

const PROFILE = {
  name: 'Verdict Memory Test',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
};

function freshCampaign(): CampaignState {
  const base = createInitialCampaign(PROFILE);
  // The spectator child_ludus card needs an heir to watch; the rest of the
  // fresh campaign stays as shipped (no verdict memory, no chronicle edits).
  const heir = {
    id: 'heir_verdict_memory',
    name: 'Aurelia Vex',
    gender: 'female' as const,
    stats: { might: 6, agility: 6, intellect: 5, charisma: 5, cunning: 5, resilience: 6 },
    generation: 2,
    bornCycle: 1,
    ageCycles: 4,
    parentSpouseName: 'Livia Vex',
    inheritedTraitIds: [],
    potentialStats: {},
    doctrineFocus: 'Martial' as const,
    isDesignatedHeir: true,
    tutoringLevel: 2,
    affinity: 70,
    politicalStance: 'Civic Reform' as const,
    autonomyMood: 'Harmonious' as const,
    willingToJoinMission: true,
    psyche: 100,
    combatXp: 0,
    combatLevel: 1,
  };
  return { ...base, dynasty: { ...base.dynasty, heirs: [heir] } };
}

let eventSeq = 0;

function ev(
  turn: number,
  kind: CombatVisualEvent['kind'],
  extra: Partial<CombatVisualEvent> = {}
): CombatVisualEvent {
  eventSeq += 1;
  return {
    id: `ev_verdict_memory_${eventSeq}`,
    seq: eventSeq,
    stepIndex: 0,
    turn,
    kind,
    unitId: 'hero',
    toX: 0,
    toY: 0,
    ...extra,
  };
}

/** Seven whiffed attacks: the mob is bored stiff (boredom ≥ 40) and quiet. */
function boredEvents(): CombatVisualEvent[] {
  return Array.from({ length: 7 }, (_, i) => ev(i + 1, 'attack', { damage: 0 }));
}

/** Five falls: the mob has tasted blood (bloodlust ≥ 50) and bays for more. */
function bayingEvents(): CombatVisualEvent[] {
  return Array.from({ length: 5 }, (_, i) => ev(i + 1, 'defeat'));
}

/**
 * A won gladiator card (spectator child_ludus, every enemy fallen) carrying the
 * supplied events. The random crowd demand is cleared so the pre-thumb chant
 * reads the mob's own fervor / boredom / bloodlust deterministically.
 */
function victoryCombat(campaign: CampaignState, events: CombatVisualEvent[] = []): CombatState {
  const heir = campaign.dynasty.heirs[0];
  const base = createCombatEncounter(campaign.nations[0], 'gladiator_games', campaign, {
    spectator: true,
    spectatorBout: {
      category: 'child_ludus' as const,
      fighter: { kind: 'child' as const, id: heir.id, name: heir.name, heirId: heir.id },
    },
  });
  return {
    ...base,
    crowdDemand: undefined,
    phase: 'victory' as const,
    units: base.units.map((u) => (u.faction === 'enemy' ? { ...u, hp: 0 } : u)),
    boutEvents: events,
  };
}

function crowdOf(combat: CombatState, campaign: CampaignState): VerdictCrowdSnapshot {
  const crowd = deriveCrowd({
    combat,
    campaign,
    events: combat.boutEvents ?? [],
    interventions: combat.spectacleLedger ?? [],
    card: combat.spectatorBout,
  });
  return { fervor: crowd.fervor, boredom: crowd.boredom, bloodlust: crowd.bloodlust };
}

function snapshot(partial: Partial<VerdictCrowdSnapshot>): VerdictCrowdSnapshot {
  return { fervor: 35, boredom: 0, bloodlust: 0, ...partial };
}

function runTrial(campaign: CampaignState): { combat: CombatState; campaign: CampaignState } {
  let state = campaign;
  let combat = startArenaShow(createCombatEncounter(state.nations[0], 'arena_trial', state), state);
  let elapsedMs = 0;
  while (!combat.arenaShow?.finished && elapsedMs < 25_000) {
    const tick = advanceArenaShow(state, combat, 100);
    state = tick.campaign;
    combat = tick.combat;
    elapsedMs += 100;
  }
  assert.equal(combat.arenaShow?.finished, true, 'the trial show terminates within its budget');
  assert.equal(combat.phase, 'victory', 'fresh trial retinue beats the three-enemy house card');
  return { combat, campaign: state };
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['normalizeVerdictHistory keeps only honest rows, trims the victim and keeps the newest three', () => {
    assert.deepEqual(normalizeVerdictHistory(undefined), []);
    assert.deepEqual(normalizeVerdictHistory('not a list'), []);
    assert.equal(VERDICT_HISTORY_CAP, 3);

    const rows = normalizeVerdictHistory([
      null,
      42,
      { cycle: 1, choice: 'sLAY', victimName: 'case is not a verdict' },
      { cycle: 2, choice: 'spare', victimName: '  Marcus Ash  ' },
      { cycle: 3, choice: 'humiliate', victimName: 42 },
      { cycle: Number.NaN, choice: 'slay', victimName: 'x'.repeat(200) },
      { cycle: 4, choice: 'bogus', victimName: 'never' },
    ]);
    assert.equal(rows.length, 3, 'the corrupt rows drop and the newest three survive');
    assert.deepEqual(rows.map((row) => row.choice), ['spare', 'humiliate', 'slay']);
    assert.equal(rows[0].victimName, 'Marcus Ash', 'victim is trimmed');
    assert.equal(rows[1].victimName, 'the fallen opponent', 'a non-string victim gets the default');
    assert.equal(rows[2].victimName.length, 80, 'a huge victim name is sliced');
    assert.deepEqual(rows.map((row) => row.cycle), [2, 3, 0], 'a non-finite cycle becomes 0');

    const deep = JSON.parse(JSON.stringify(rows));
    assert.deepEqual(normalizeVerdictHistory(deep), rows, 'a JSON round-trip is stable');
  }],
  ['satiety ladder: a repeated thumb sates the mob; a different thumb resets the run', () => {
    const ladder = (choice: 'spare' | 'slay' | 'humiliate', counts: number[]) =>
      counts.map((n) => verdictSatietyFavour(choice, Array(n).fill(choice)));
    assert.deepEqual(ladder('humiliate', [0, 1, 2, 3, 4, 6]), [16, 10, 6, 4, 4, 4], 'humiliate 16 → 10 → 6 → 4');
    assert.deepEqual(ladder('slay', [0, 1, 2, 3, 4]), [14, 10, 6, 4, 4], 'slay 14 → 10 → 6 → 4');
    assert.deepEqual(ladder('spare', [0, 1, 2, 3, 5]), [-10, -10, -10, -10, -10], 'spare never sates');

    assert.equal(verdictSatietyStreak('spare', ['spare', 'spare', 'spare']), 0, 'mercy is not a run');
    assert.equal(verdictSatietyStreak('humiliate', ['humiliate', 'spare', 'humiliate', 'humiliate']), 2);
    assert.equal(verdictSatietyStreak('slay', ['slay', 'humiliate', 'slay']), 1);
    assert.equal(verdictSatietyFavour('humiliate', ['humiliate', 'slay']), 16, 'a slay in the middle breaks the humiliate run');
    assert.equal(verdictSatietyFavour('slay', ['humiliate']), 14, 'the first slay is not sated by a humiliate before it');
    assert.equal(verdictSatietyFavour('slay', ['slay', 'slay', 'spare']), 14, 'a spare resets the slay run');
    assert.equal(verdictSatietyFavour('humiliate', ['humiliate', 'humiliate', 'spare']), 16, 'a spare resets the humiliate run');
    assert.equal(verdictSatietyFavour('slay', ['slay', 'slay', 'spare']), 14, 'a slay–slay run broken by a spare restarts at 14');
    // Only the trailing three verdicts matter: four older humiliates do not
    // deepen the satiety past the ladder floor.
    assert.equal(verdictSatietyFavour('humiliate', ['humiliate', 'humiliate', 'humiliate', 'humiliate']), 4);
  }],
  ['verdictChant: a baying mob wants blood, a bored one wants a jest, a roaring one wants mercy', () => {
    assert.equal(verdictChant(snapshot({ bloodlust: 50 }), null), 'slay', 'bloodlust ≥ 50 is the first read');
    assert.equal(verdictChant(snapshot({ bloodlust: 49 }), null), 'humiliate', 'fresh watchful bowl defaults to the jest');
    assert.equal(verdictChant(snapshot({ boredom: 40 }), null), 'humiliate', 'boredom ≥ 40 wants a jest');
    assert.equal(verdictChant(snapshot({ boredom: 39 }), null), 'humiliate', 'default is the jest too');
    assert.equal(verdictChant(snapshot({ fervor: 55 }), null), 'spare', 'fervor ≥ 55 wants mercy');
    assert.equal(verdictChant(snapshot({ fervor: 54 }), null), 'humiliate');
    assert.equal(
      verdictChant(snapshot({ boredom: 80, bloodlust: 50 }), null),
      'slay',
      'bloodlust outranks boredom'
    );
    assert.equal(verdictChant(snapshot({ fervor: 90, boredom: 40 }), null), 'humiliate', 'boredom outranks fervor');
    assert.equal(verdictChant(snapshot({ fervor: 90, bloodlust: 60 }), null), 'slay', 'bloodlust outranks fervor');

    const demand = (kind: CrowdDemand['kind']) => ({ kind }) as Pick<CrowdDemand, 'kind'>;
    assert.equal(verdictChant(snapshot({ fervor: 90 }), demand('showman')), 'humiliate', 'a showman demand outranks a calm roaring mob');
    assert.equal(verdictChant(snapshot({ fervor: 90 }), demand('first_blood')), 'slay', 'a first_blood demand outranks a calm roaring mob');
    assert.equal(verdictChant(snapshot({ fervor: 90 }), demand('butcher')), 'slay');
    assert.equal(verdictChant(snapshot({ fervor: 90 }), demand('beast')), 'spare', 'an open demand does not override the crowd');
    assert.equal(verdictChant(snapshot({ fervor: 90 }), demand('swift_doom')), 'spare');
    assert.equal(verdictChant(snapshot({ boredom: 70 }), demand('first_blood')), 'humiliate', 'the mob itself outranks the demand');
    assert.deepEqual(
      [VERDICT_CHANT_BOREDOM, VERDICT_CHANT_FERVOR, VERDICT_CHANT_FAVOUR, VERDICT_CHANT_IGNORED],
      [40, 55, 6, 4],
      'the documented thresholds stay put'
    );
  }],
  ['verdictPayout without a crowd is nominal satiety only — no chant, no clamp', () => {
    const first = verdictPayout('humiliate');
    assert.equal(first.streak, 0);
    assert.equal(first.satiety, 16);
    assert.equal(first.chant, null);
    assert.equal(first.chantLine, null);
    assert.equal(first.chantMatched, false);
    assert.equal(first.chantFavour, 0);
    assert.equal(first.favour, 16);
    assert.equal(first.boredom, -6);
    assert.equal(first.bloodlust, -2);
    assert.deepEqual(first.applied, { fervor: 16, boredom: -6, bloodlust: -2 });
    assert.equal(first.before, null);
    assert.equal(first.after, null);

    const sated = verdictPayout('slay', { recentChoices: ['slay', 'slay'] });
    assert.equal(sated.streak, 2);
    assert.equal(sated.satiety, 6);
    assert.equal(sated.favour, 6);
    assert.deepEqual(sated.applied, { fervor: 6, boredom: -4, bloodlust: 6 });
  }],
  ['verdictPayout: obeying the pre-thumb chant adds +6; ignoring it costs −4', () => {
    const bored = snapshot({ fervor: 20, boredom: 70, bloodlust: 0 });
    const humiliate = verdictPayout('humiliate', { crowd: bored });
    assert.equal(humiliate.chant, 'humiliate');
    assert.equal(humiliate.chantLine, VERDICT_CHANT_LINES.humiliate);
    assert.equal(humiliate.chantMatched, true);
    assert.equal(humiliate.chantFavour, 6);
    assert.equal(humiliate.satiety, 16);
    assert.equal(humiliate.favour, 22);
    assert.deepEqual(humiliate.before, bored);
    assert.deepEqual(humiliate.after, { fervor: 42, boredom: 64, bloodlust: 0 }, 'fervor +22, boredom −6, bloodlust floor 0');
    assert.deepEqual(humiliate.applied, { fervor: 22, boredom: -6, bloodlust: 0 });

    const slay = verdictPayout('slay', { crowd: bored });
    assert.equal(slay.chant, 'humiliate');
    assert.equal(slay.chantMatched, false);
    assert.equal(slay.chantFavour, -4);
    assert.equal(slay.favour, 10, '14 − 4');
    assert.equal(slay.after?.fervor, 30);

    assert.equal(verdictPayout('spare', { crowd: bored }).favour, -14, '−10 − 4');
    assert.equal(verdictPayout('spare', { crowd: bored }).chantMatched, false);

    const baying = snapshot({ fervor: 80, boredom: 0, bloodlust: 60 });
    const obey = verdictPayout('slay', { crowd: baying });
    assert.equal(obey.chant, 'slay');
    assert.equal(obey.chantFavour, 6);
    assert.equal(obey.satiety, 14);
    assert.equal(obey.favour, 20);
    assert.equal(verdictPayout('humiliate', { crowd: baying }).favour, 16 - 4);
    assert.equal(verdictPayout('spare', { crowd: baying }).favour, -10 - 4);

    const calm = snapshot({ fervor: 60, boredom: 0, bloodlust: 0 });
    // W2-PSY-97A — obeying the tiers' cry for mercy now pays satiety +8 (favour +14), not −4.
    assert.equal(verdictPayout('spare', { crowd: calm }).favour, 8 + 6, 'mercy obeyed: +14');
    assert.equal(verdictPayout('spare', { crowd: calm }).satiety, VERDICT_MERCY_CHANT_SATIETY);
    assert.equal(verdictPayout('slay', { crowd: calm }).favour, 14 - 4);
    assert.equal(verdictPayout('humiliate', { crowd: calm }).favour, 16 - 4);
    assert.equal(verdictPayout('spare', { crowd: calm }).streak, 0);
  }],
  ['W2-PSY-97A: a thumb that obeys the cry for mercy is paid +8 satiety — +14 favour, above the mockery and the blade', () => {
    const calm = snapshot({ fervor: 60, boredom: 0, bloodlust: 0 });
    const mercy = verdictPayout('spare', { crowd: calm });
    assert.equal(mercy.chant, 'spare');
    assert.equal(mercy.chantMatched, true);
    assert.equal(mercy.chantFavour, VERDICT_CHANT_FAVOUR);
    assert.equal(mercy.satiety, VERDICT_MERCY_CHANT_SATIETY);
    assert.equal(mercy.satiety, 8, 'obeying the tiers’ cry for mercy pays satiety +8, not −10');
    assert.equal(mercy.favour, 14, '+8 satiety + 6 chant favour = +14');
    assert.deepEqual(mercy.applied, { fervor: 14, boredom: 2, bloodlust: 0 }, 'the whole +14 reaches the meter from fervor 60');
    assert.deepEqual(mercy.after, { fervor: 74, boredom: 2, bloodlust: 0 });
    // Mercy never sates: the ladder stays flat however many spares came before.
    const repeated = verdictPayout('spare', { recentChoices: ['spare', 'spare', 'spare'], crowd: calm });
    assert.equal(repeated.streak, 0);
    assert.equal(repeated.satiety, 8);
    assert.equal(repeated.favour, 14);
    // The mercy option is a real alternative: obeying the cry out-pays ignoring it for a jest or for blood.
    const jest = verdictPayout('humiliate', { crowd: calm });
    const blade = verdictPayout('slay', { crowd: calm });
    assert.equal(jest.chantFavour, -VERDICT_CHANT_IGNORED);
    assert.equal(jest.favour, 16 - 4, 'ignoring mercy for a mockery pays 12');
    assert.equal(blade.favour, 14 - 4, 'ignoring mercy for blood pays 10');
    assert.ok(mercy.favour > jest.favour && jest.favour > blade.favour, 'mercy 14 > mockery 12 > blade 10');
    // W2-PSY-97A acceptance #2 — mercy has no ladder: obeying the cry stays the
    // best-paid thumb whatever came before it.
    const histories: SpectacleVerdict[][] = [
      [],
      ['humiliate'], ['humiliate', 'humiliate'], ['humiliate', 'humiliate', 'humiliate'],
      ['slay'], ['slay', 'slay'], ['slay', 'slay', 'slay'],
      ['spare'], ['spare', 'spare'],
    ];
    for (const recentChoices of histories) {
      const mercyNow = verdictPayout('spare', { recentChoices, crowd: calm });
      const mockery = verdictPayout('humiliate', { recentChoices, crowd: calm });
      const blade = verdictPayout('slay', { recentChoices, crowd: calm });
      assert.equal(mercyNow.satiety, 8, `satiety after ${JSON.stringify(recentChoices)}`);
      assert.equal(mercyNow.favour, 14, `favour after ${JSON.stringify(recentChoices)}`);
      assert.ok(
        mercyNow.favour > Math.max(mockery.favour, blade.favour),
        `mercy is strictly the best thumb after ${JSON.stringify(recentChoices)}`
      );
      assert.equal(mercyNow.favour, mercyNow.satiety + mercyNow.chantFavour);
    }
    // Ignoring the cry for mercy still costs: the plain −10 satiety plus the −4 ignored chant.
    const bored = verdictPayout('spare', { crowd: snapshot({ fervor: 20, boredom: 70, bloodlust: 0 }) });
    assert.equal(bored.chant, 'humiliate');
    assert.equal(bored.chantMatched, false);
    assert.equal(bored.satiety, -10, 'a spare that ignores the cry for a jest still pays the plain −10');
    assert.equal(bored.favour, -14);
    const baying = verdictPayout('spare', { crowd: snapshot({ fervor: 80, boredom: 0, bloodlust: 60 }) });
    assert.equal(baying.chant, 'slay');
    assert.equal(baying.satiety, -10);
    assert.equal(baying.favour, -14);
    // No crowd, no chant: the plain negative ladder is untouched.
    assert.equal(verdictPayout('spare').satiety, -10);
    assert.equal(verdictPayout('spare', { recentChoices: ['spare'] }).favour, -10);
  }],
  ['verdictPayout clamps the applied favour to the 0–100 meter but reports the full arithmetic', () => {
    const hot = verdictPayout('slay', { crowd: snapshot({ fervor: 95, boredom: 0, bloodlust: 60 }) });
    assert.equal(hot.chant, 'slay');
    assert.equal(hot.satiety, 14);
    assert.equal(hot.favour, 20, 'the nominal favour stays +20');
    assert.deepEqual(hot.before, { fervor: 95, boredom: 0, bloodlust: 60 });
    assert.deepEqual(hot.after, { fervor: 100, boredom: 0, bloodlust: 66 });
    assert.deepEqual(hot.applied, { fervor: 5, boredom: 0, bloodlust: 6 }, 'the roof only lets +5 through');

    const cold = verdictPayout('spare', { crowd: snapshot({ fervor: 4, boredom: 70, bloodlust: 0 }) });
    assert.equal(cold.favour, -14);
    assert.deepEqual(cold.after, { fervor: 0, boredom: 72, bloodlust: 0 });
    assert.deepEqual(cold.applied, { fervor: -4, boredom: 2, bloodlust: 0 }, 'the floor stops the drop at −4');

    const sated = verdictPayout('humiliate', {
      recentChoices: ['humiliate', 'humiliate', 'humiliate'],
      crowd: snapshot({ fervor: 50, boredom: 70, bloodlust: 0 }),
    });
    assert.equal(sated.satiety, 4);
    assert.equal(sated.favour, 10, 'satiety 4 + chant 6');
    assert.equal(sated.applied.fervor, 10);

    assert.equal(verdictPayout('slay', { crowd: snapshot({ fervor: 50, boredom: 0, bloodlust: 0 }) }).applied.fervor, 10, 'nominal 14 − 4 ignored chant');
  }],
  ['the engine stamps exactly what the button previewed, and the next bout reads it back', () => {
    const campaign = freshCampaign();
    assert.equal(campaign.arenaVerdictHistory, undefined, 'a legacy campaign starts with no memory');
    const baseChronicle = (campaign.polityChronicle ?? []).length;

    const events = boredEvents();
    const combat = victoryCombat(campaign, events);
    const preCrowd = crowdOf(combat, campaign);
    assert.ok(preCrowd.boredom >= VERDICT_CHANT_BOREDOM, `bored seed ${preCrowd.boredom}`);
    const preview = verdictPayout('humiliate', {
      recentChoices: [],
      crowd: preCrowd,
      demand: combat.crowdDemand ?? null,
    });
    assert.equal(preview.chant, 'humiliate');
    assert.equal(preview.satiety, 16);
    assert.equal(preview.chantFavour, 6);
    assert.equal(preview.favour, 22, 'first humiliate 16 + obeyed chant 6');

    const first = spectacleVerdict(campaign, combat, 'humiliate');
    assert.equal(first.ok, true, first.message);
    const stamped = first.combat.spectacleVerdictPayout;
    assert.ok(stamped, 'the bout carries its payout');
    assert.deepEqual(stamped, preview, 'the receipt is the preview, digit for digit');
    assert.equal(first.combat.spectacleVerdict, 'humiliate');

    const fallen = combat.units.filter((u) => u.faction === 'enemy').map((u) => u.name);
    const history = normalizeVerdictHistory(first.campaign.arenaVerdictHistory);
    assert.equal(history.length, 1);
    assert.equal(history[0].choice, 'humiliate');
    assert.equal(history[0].victimName, fallen[0], 'the victim is the first fallen opponent');
    assert.equal(history[0].cycle, campaign.cycle);
    assert.deepEqual(first.campaign.arenaRecord, campaign.arenaRecord, 'the verdict text never advances the circuit record itself');

    // The stamped payout is what the crowd fold actually applies.
    const postCrowd = crowdOf(first.combat, first.campaign);
    assert.deepEqual(postCrowd, stamped.after, 'deriveCrowd lands on the receipt after-snapshot');
    assert.equal(postCrowd.fervor - preCrowd.fervor, stamped.applied.fervor);

    // Second + third consecutive humiliates sate: 10 then 6, chant still obeyed.
    let state = first.campaign;
    const expected = [
      { satiety: 10, favour: 16, streak: 1 },
      { satiety: 6, favour: 12, streak: 2 },
      { satiety: 4, favour: 10, streak: 3 },
      { satiety: 4, favour: 10, streak: 3 },
    ];
    for (const row of expected) {
      const nextCombat = victoryCombat(state, boredEvents());
      const nextPreview = verdictPayout('humiliate', {
        recentChoices: normalizeVerdictHistory(state.arenaVerdictHistory).map((e) => e.choice),
        crowd: crowdOf(nextCombat, state),
        demand: null,
      });
      assert.equal(nextPreview.satiety, row.satiety);
      assert.equal(nextPreview.streak, row.streak);
      assert.equal(nextPreview.favour, row.favour);
      const res = spectacleVerdict(state, nextCombat, 'humiliate');
      assert.equal(res.ok, true, res.message);
      assert.equal(res.combat.spectacleVerdictPayout?.satiety, row.satiety);
      assert.equal(res.combat.spectacleVerdictPayout?.streak, row.streak);
      assert.equal(res.combat.spectacleVerdictPayout?.favour, row.favour);
      assert.equal(res.combat.spectacleVerdictPayout?.chantMatched, true);
      state = res.campaign;
      assert.ok(normalizeVerdictHistory(state.arenaVerdictHistory).length <= VERDICT_HISTORY_CAP);
      assert.equal(normalizeVerdictHistory(state.arenaVerdictHistory).at(-1)?.choice, 'humiliate');
    }
    assert.deepEqual(
      normalizeVerdictHistory(state.arenaVerdictHistory).map((e) => e.choice),
      ['humiliate', 'humiliate', 'humiliate'],
      'the cap keeps the newest three'
    );
    assert.equal((state.polityChronicle ?? []).length, baseChronicle + 5, 'each verdict leaves its own chronicle entry');
  }],
  ['a slay breaks the run: the same baying mob pays +20, not +22 or +14', () => {
    let state = freshCampaign();
    // Build a humiliate run first: one bored verdict on a fresh card.
    const hum = spectacleVerdict(state, victoryCombat(state, boredEvents()), 'humiliate');
    assert.equal(hum.ok, true, hum.message);
    state = hum.campaign;

    // Now the mob has tasted blood: five falls raise bloodlust ≥ 50.
    const bayEvents = bayingEvents();
    const combat = victoryCombat(state, bayEvents);
    const pre = crowdOf(combat, state);
    assert.ok(pre.bloodlust >= 50, `bloodlust after falls ${pre.bloodlust}`);
    const preview = verdictPayout('slay', {
      recentChoices: normalizeVerdictHistory(state.arenaVerdictHistory).map((e) => e.choice),
      crowd: pre,
      demand: null,
    });
    assert.equal(preview.chant, 'slay');
    assert.equal(preview.satiety, 14, 'a humiliate before it does not sate the slay');
    assert.equal(preview.streak, 0);
    assert.equal(preview.chantFavour, 6);
    assert.equal(preview.favour, 20);

    const slay = spectacleVerdict(state, combat, 'slay');
    assert.equal(slay.ok, true, slay.message);
    const stamped = slay.combat.spectacleVerdictPayout!;
    assert.deepEqual(stamped, preview);
    assert.equal(stamped.chantMatched, true);
    assert.equal(
      stamped.applied.fervor,
      Math.min(stamped.favour, 100 - pre.fervor),
      'the applied favour is the nominal +20 unless the roof clips it'
    );
    assert.deepEqual(crowdOf(slay.combat, slay.campaign), stamped.after);
    assert.deepEqual(
      normalizeVerdictHistory(slay.campaign.arenaVerdictHistory).map((e) => e.choice),
      ['humiliate', 'slay']
    );

    // Legacy proof: strip the stamped payout and the old flat +14 comes back.
    const legacyCombat: CombatState = { ...slay.combat, spectacleVerdictPayout: undefined };
    const legacyCrowd = crowdOf(legacyCombat, slay.campaign);
    const legacyDelta = LEGACY_VERDICT_DELTAS.slay;
    assert.equal(legacyCrowd.fervor, Math.min(100, pre.fervor + legacyDelta.fervor), 'legacy +14');
    assert.notEqual(legacyCrowd.fervor, stamped.after!.fervor, 'the stamp (+20) differs from the legacy +14');
    assert.equal(legacyCrowd.boredom, Math.max(0, pre.boredom + legacyDelta.boredom));
    assert.equal(legacyCrowd.bloodlust, Math.min(100, pre.bloodlust + legacyDelta.bloodlust));

    // A stamp naming another thumb is untrustworthy: fall back to legacy too.
    const wrongChoice: CombatState = {
      ...slay.combat,
      spectacleVerdictPayout: { ...stamped, choice: 'spare' },
    };
    assert.deepEqual(crowdOf(wrongChoice, slay.campaign), legacyCrowd, 'a mismatched stamp is ignored');

    // Then a spare: never sated (−10), and it resets the humiliate ladder.
    const spareCombat = victoryCombat(slay.campaign, boredEvents());
    const spare = spectacleVerdict(slay.campaign, spareCombat, 'spare');
    assert.equal(spare.ok, true, spare.message);
    assert.equal(spare.combat.spectacleVerdictPayout?.satiety, -10);
    assert.equal(spare.combat.spectacleVerdictPayout?.chant, 'humiliate', 'the bored mob wanted a jest, not mercy');
    assert.equal(spare.combat.spectacleVerdictPayout?.chantMatched, false);
    assert.equal(spare.combat.spectacleVerdictPayout?.favour, -14);
    assert.equal(spare.combat.spectacleVerdictPayout?.streak, 0);
    const nextHum = verdictPayout('humiliate', {
      recentChoices: normalizeVerdictHistory(spare.campaign.arenaVerdictHistory).map((e) => e.choice),
    });
    assert.equal(nextHum.satiety, 16, 'a spare in between resets the humiliate run');
  }],
  ['every thumb writes its receipts: chronicle entry, deed, victim, and the humiliation echo', () => {
    // Humiliate on a fresh campaign.
    const campaign = freshCampaign();
    const combat = victoryCombat(campaign);
    const fallen = combat.units.filter((u) => u.faction === 'enemy');
    const deedsBefore = (campaign.deeds ?? []).length;
    const hum = spectacleVerdict(campaign, combat, 'humiliate');
    assert.equal(hum.ok, true, hum.message);
    const props = hum.combat.spectacleHumiliations ?? [];
    assert.ok(props.length > 0, 'the mockery props are still assigned');
    assert.equal(props[0].name, fallen[0].name);
    const humChronicle = (hum.campaign.polityChronicle ?? [])[0];
    assert.equal(humChronicle.kind, 'arena');
    assert.match(humChronicle.headline, /^The sands mock /);
    assert.ok(humChronicle.headline.includes(fallen[0].name), 'the headline names the first victim');
    assert.ok(humChronicle.headline.includes(props[0].propLabel), 'the headline names the first prop');
    if (fallen.length > 1) assert.ok(humChronicle.headline.includes(`(+${fallen.length - 1} more)`));
    assert.match(humChronicle.body, /No blood is spilled/);
    assert.ok(humChronicle.body.includes(props[0].propLabel));
    assert.deepEqual(humChronicle.speakers, ['The Praeco', 'The Tiers']);
    assert.equal(humChronicle.cycle, campaign.cycle);
    assert.equal((hum.campaign.polityChronicle ?? []).length, (campaign.polityChronicle ?? []).length + 1, 'one chronicle entry');
    const humDeed = (hum.campaign.deeds ?? []).at(-1);
    assert.equal(humDeed?.kind, 'arena_humiliation');
    assert.ok(humDeed?.note.includes('Humiliated'), 'the deed note narrates the mockery');
    assert.equal((hum.campaign.deeds ?? []).length, deedsBefore + 1, 'exactly one deed is recorded for a humiliate verdict');
    const humBoard = actaDiurnaBoard(hum.campaign);
    assert.ok(humBoard.chronicle, 'the Acta Diurna board has a newest act');
    assert.match(humBoard.chronicle!.headline, /^The sands mock /, 'the newest chronicle act is the verdict');
    assert.ok(humBoard.chronicleLine.includes('The sands mock '), 'the board line carries the verdict');
    assert.equal(humBoard.chronicle!.cycle, campaign.cycle);
    assert.equal(hum.campaign.remains?.length ?? 0, campaign.remains?.length ?? 0, 'no body is queued');
    assert.equal(hum.combat.spectacleVerdict, 'humiliate');

    // Slay on another fresh campaign.
    const c2 = freshCampaign();
    const combat2 = victoryCombat(c2);
    const fallen2 = combat2.units.filter((u) => u.faction === 'enemy' && u.hp <= 0);
    const c2Deeds = (c2.deeds ?? []).length;
    const slay = spectacleVerdict(c2, combat2, 'slay');
    assert.equal(slay.ok, true, slay.message);
    const slayChronicle = (slay.campaign.polityChronicle ?? [])[0];
    assert.equal(slayChronicle.kind, 'arena');
    assert.match(slayChronicle.headline, /^The arena claims /);
    assert.ok(slayChronicle.headline.includes(fallen2[0].name));
    assert.match(slayChronicle.headline, /the crowd bays/);
    assert.match(slayChronicle.body, /given to the Libitinarius/);
    assert.equal((slay.campaign.deeds ?? []).at(-1)?.kind, 'execution');
    assert.equal((slay.campaign.deeds ?? []).length, c2Deeds + 1, 'a slay records exactly its one execution deed');
    assert.match(actaDiurnaBoard(slay.campaign).chronicle!.headline, /^The arena claims /, 'the board carries the slay');
    assert.equal(normalizeVerdictHistory(slay.campaign.arenaVerdictHistory)[0].victimName, fallen2[0].name);
    assert.equal(slay.combat.spectacleVerdictPayout?.choice, 'slay');
    assert.ok(slay.combat.spectacleVerdictPayout && slay.combat.spectacleVerdictPayout.favour === slay.combat.spectacleVerdictPayout.satiety + slay.combat.spectacleVerdictPayout.chantFavour);

    // Spare on a third fresh campaign: no deed, still chronicled.
    const c3 = freshCampaign();
    const combat3 = victoryCombat(c3);
    const spared = spectacleVerdict(c3, combat3, 'spare');
    assert.equal(spared.ok, true, spared.message);
    const spareChronicle = (spared.campaign.polityChronicle ?? [])[0];
    assert.equal(spareChronicle.kind, 'arena');
    assert.match(spareChronicle.headline, /^The sands spare /);
    assert.match(spareChronicle.headline, /thumbs turn up/);
    assert.equal((spared.campaign.deeds ?? []).length, (c3.deeds ?? []).length, 'mercy records no deed');
    assert.match(actaDiurnaBoard(spared.campaign).chronicle!.headline, /^The sands spare /, 'the board carries the spare');
    assert.equal(normalizeVerdictHistory(spared.campaign.arenaVerdictHistory)[0].choice, 'spare');
    assert.ok(spared.combat.spectacleVerdictPayout);
    assert.equal(spared.combat.spectacleVerdictPayout?.satiety, -10);
    assert.equal(spared.combat.spectacleVerdictPayout?.chantFavour, spared.combat.spectacleVerdictPayout?.chantMatched ? 6 : -4);
  }],
  ['trial verdicts stamp the memory too, while a refused trial slay leaves no trace', () => {
    const fresh = freshCampaign();
    const { combat, campaign } = runTrial(fresh);
    assert.equal(campaign.arenaVerdictHistory, undefined);

    const refused = spectacleVerdict(campaign, combat, 'slay');
    assert.equal(refused.ok, false);
    assert.match(refused.message, /nonlethal/i);
    assert.equal(refused.campaign.arenaVerdictHistory, undefined, 'a refused thumb writes nothing');
    assert.equal(refused.combat.spectacleVerdictPayout, undefined);
    assert.equal((refused.campaign.polityChronicle ?? []).length, (campaign.polityChronicle ?? []).length);

    const hum = spectacleVerdict(campaign, combat, 'humiliate');
    assert.equal(hum.ok, true, hum.message);
    assert.equal(hum.combat.spectacleVerdict, 'humiliate');
    assert.equal(arenaTrialLedger(hum.campaign)?.verdict, 'humiliated', 'the Trial ledger still records the verdict');
    const history = normalizeVerdictHistory(hum.campaign.arenaVerdictHistory);
    assert.equal(history.length, 1);
    assert.equal(history[0].choice, 'humiliate');
    assert.equal(history[0].cycle, campaign.cycle);
    const chronicle = (hum.campaign.polityChronicle ?? [])[0];
    assert.equal(chronicle.kind, 'arena');
    assert.match(chronicle.headline, /^The sands mock /);
    const payout = hum.combat.spectacleVerdictPayout;
    assert.ok(payout);
    assert.equal(payout.satiety, 16);
    assert.equal(payout.favour, payout.satiety + payout.chantFavour);
    assert.equal(payout.applied.fervor, payout.after!.fervor - payout.before!.fervor);
    // Wave 102 (W2-PROP-101A): a trial verdict now preaches its belief at settlement (+2 on
    // the axis the verdict names); nothing else about the trial campaign moves, and the act
    // the thumb already posted is not posted twice.
    const outcome = buildCombatOutcome(hum.combat, hum.campaign);
    const settled = applyCombatOutcome(hum.campaign, outcome);
    const { propagandaBelief: beliefAfter, ...settledRest } = settled;
    const { propagandaBelief: beliefBefore, ...campaignRest } = hum.campaign;
    assert.deepEqual(settledRest, campaignRest, 'trial settlement changes nothing but the verdict belief');
    assert.deepEqual(
      beliefAfter,
      addPropagandaBelief(beliefBefore, { resentment: 2 }),
      'a trial humiliation turns the city +2 toward resentment (spare: trust +2)',
    );
    assert.equal(settled.polityChronicle?.length, hum.campaign.polityChronicle?.length, 'the trial act is not posted twice');
    assert.equal(arenaTrialLedger(settled)?.verdict, 'humiliated');
  }],
  ['RT-97-01: a Mädchen Unterkind slay through the real thumb settles once — one execution deed, one body', () => {
    const campaign = freshCampaign();
    const heir = {
      ...campaign.dynasty.heirs[0],
      name: 'Sexta Vex',
      madchen: { enrolled: true, trainingCycles: 4, graduated: false },
    };
    const victim = { id: 'blood_male_rt9701', name: 'Branded Child RT-97-01', ageCycles: 5, brand: 'Unterkind' as const, gender: 'male' as const };
    const before: CampaignState = {
      ...campaign,
      dinarii: 1000,
      dynasty: { ...campaign.dynasty, heirs: [heir] },
      unterkind: [victim],
    };
    const base = createCombatEncounter(before.nations[0], 'gladiator_games', before, {
      spectator: true,
      spectatorBout: {
        category: 'unterkind_practice',
        fighter: { kind: 'madchen', id: heir.id, name: heir.name, heirId: heir.id },
        victim: { kind: 'unterkind', id: victim.id, name: victim.name, gender: 'male' },
      },
    });
    const won: CombatState = { ...base, phase: 'victory' as const };

    // The real Thumb (spectacleVerdict), not a seeded `spectacleVerdict` field.
    const thumb = spectacleVerdict(before, won, 'slay');
    assert.equal(thumb.ok, true, thumb.message);
    const afterThumb = thumb.campaign;
    assert.deepEqual(normalizeVerdictHistory(afterThumb.arenaVerdictHistory).map((row) => row.choice), ['slay']);
    assert.equal((afterThumb.polityChronicle ?? [])[0]?.kind, 'arena');
    assert.match((afterThumb.polityChronicle ?? [])[0]?.headline ?? '', /^The arena claims /);
    assert.equal((afterThumb.deeds ?? []).filter((d) => d.kind === 'execution').length, 0, 'the Thumb leaves the execution deed to the Mädchen settlement');
    assert.equal((afterThumb.remains ?? []).length, 0, 'the Thumb leaves the body to the Mädchen settlement');

    const outcome = buildCombatOutcome(thumb.combat, afterThumb);
    assert.equal(outcome.victory, true, 'the seeded bout is a victory');
    assert.equal(outcome.spectacleVerdict, 'slay', 'the chosen Thumb reaches settlement');
    const final = applyCombatOutcome(afterThumb, outcome);
    const executions = (final.deeds ?? []).filter((d) => d.kind === 'execution');
    assert.equal(executions.length, 1, 'exactly one execution deed for a Mädchen Unterkind slay');
    assert.match(executions[0].note ?? '', /Sexta Vex took her first kill — Branded Child RT-97-01 died on the sand\./);
    const bodies = (final.remains ?? []).filter((r) => r.name === victim.name);
    assert.equal(bodies.length, 1, 'exactly one remains entry for the slain Unterkind');
    assert.equal((final.remains ?? []).length, 1, 'no second body from the Thumb');
    assert.deepEqual((final.unterkind ?? []).map((u) => u.id), [], 'the slain Unterkind leaves the orphanage roll');
    assert.deepEqual(normalizeVerdictHistory(final.arenaVerdictHistory).map((row) => row.choice), ['slay'], 'the history row survives settlement once');

    // A legacy verdict reaching settlement WITHOUT the Thumb still writes its own
    // body and execution deed — the single-writer change drops nothing there.
    const legacyOutcome = buildCombatOutcome({ ...won, spectacleVerdict: 'slay' }, before);
    const legacy = applyCombatOutcome(before, legacyOutcome);
    assert.equal((legacy.deeds ?? []).filter((d) => d.kind === 'execution').length, 1, 'legacy in-flight slay still gets one execution deed');
    assert.equal((legacy.remains ?? []).length, 1, 'legacy in-flight slay still queues one body');
    assert.match((legacy.deeds ?? []).find((d) => d.kind === 'execution')?.note ?? '', /Sexta Vex took her first kill — Branded Child RT-97-01 died on the sand\./);

    // Humiliate on the same Mädchen card: one deed, no body (the settlement adds none).
    const humThumb = spectacleVerdict(before, won, 'humiliate');
    assert.equal(humThumb.ok, true, humThumb.message);
    assert.equal((humThumb.campaign.deeds ?? []).filter((d) => d.kind === 'arena_humiliation').length, 1);
    assert.equal((humThumb.campaign.deeds ?? []).filter((d) => d.kind === 'execution').length, 0);
    assert.equal((humThumb.campaign.remains ?? []).length, 0);
    const humFinal = applyCombatOutcome(humThumb.campaign, buildCombatOutcome(humThumb.combat, humThumb.campaign));
    assert.equal((humFinal.deeds ?? []).filter((d) => d.kind === 'arena_humiliation').length, 1, 'the humiliate deed is written exactly once');
    assert.equal((humFinal.remains ?? []).length, 0, 'a humiliation is not a death: no remains');
  }],
];

test('verdictMemory.test.ts — ' + CASES.length + ' cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'verdictMemory.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) }
  );
});
