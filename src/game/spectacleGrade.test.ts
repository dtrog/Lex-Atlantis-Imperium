// @consolidated-by scripts/consolidate-tests.mjs
/**
 * The Verdict — grade bands, the graded purse, fame/fervor deltas and the
 * Imperator's read on the card.
 *
 * Acceptance coverage: A-6 (bands), A-7 (legacy floor), A-8 (purse bonus cap).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCombatOutcome, createCombatEncounter } from './combatEngine';
import { createInitialCampaign } from './strategyEngine';
import { crowdVerdict } from './crowdMoodEngine';
import { SPECTACLE_GRADES, gradeBout, gradeForSpectacle } from './spectacleGrade';
import type {
  BoutNarrativeInput,
  CampaignState,
  CombatState,
  CombatVisualEvent,
  SpectatorBout,
} from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
};

const CARD: SpectatorBout = {
  category: 'poultry_spectacle',
  fighter: { kind: 'asylum', id: 'inmate_grade', name: 'Inmate Grade' },
};

function makeCampaign(): CampaignState {
  return { ...createInitialCampaign(PROFILE), dinarii: 800 };
}

function makeCombat(campaign: CampaignState, overrides: Partial<CombatState> = {}): CombatState {
  const encounter = createCombatEncounter(campaign.nations[0], 'gladiator_games', campaign, {
    spectator: true,
    spectatorBout: CARD,
  });
  return { ...encounter, phase: 'victory', turn: 6, ...overrides };
}

let eventSeq = 0;

function ev(
  turn: number,
  kind: CombatVisualEvent['kind'],
  extra: Partial<CombatVisualEvent> = {}
): CombatVisualEvent {
  eventSeq += 1;
  return {
    id: `ev_grade_${eventSeq}`,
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

/** A stream that pins peak fervor and bloodlust near 100. */
function spectacularEvents(): CombatVisualEvent[] {
  return [
    ...Array.from({ length: 14 }, (_, index) =>
      ev(1 + (index % 6), 'hit', {
        targetUnitId: 'enemy_bout_rooster',
        damage: 32,
        isFlank: true,
        defeated: index === 13,
      })
    ),
    ev(6, 'combo', { comboId: 'overload' }),
    ev(6, 'defeat', { unitId: 'enemy_bout_rooster' }),
  ];
}

function input(combat: CombatState, campaign: CampaignState, events: CombatVisualEvent[] = []): BoutNarrativeInput {
  return { combat, campaign, events, interventions: [], card: combat.spectatorBout };
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['grade bands match the doc table at every boundary (A-6)', () => {
  const cases: Array<[number, string, string, number]> = [
    [0, 'damnatio', 'DAMNATIO', 1.0],
    [39, 'damnatio', 'DAMNATIO', 1.0],
    [40, 'mediocre', 'MEDIOCRIS', 1.1],
    [59, 'mediocre', 'MEDIOCRIS', 1.1],
    [60, 'good', 'BONA', 1.2],
    [79, 'good', 'BONA', 1.2],
    [80, 'magnificent', 'MAGNIFICA', 1.28],
    [91, 'magnificent', 'MAGNIFICA', 1.28],
    [92, 'legendary', 'LEGENDARIA', 1.35],
    [100, 'legendary', 'LEGENDARIA', 1.35],
  ];
  for (const [spectacle, grade, latin, multiplier] of cases) {
    const band = gradeForSpectacle(spectacle);
    assert.equal(band.spectacle, spectacle);
    assert.equal(band.grade, grade, `${spectacle} → ${grade}`);
    assert.equal(band.latinLabel, latin);
    assert.equal(band.purseMultiplier, multiplier);
    assert.ok(band.label.length > 0);
  }
  assert.equal(gradeForSpectacle(-20).grade, 'damnatio', 'negative values clamp');
  assert.equal(gradeForSpectacle(400).grade, 'legendary', 'overshoot clamps');
  assert.equal(gradeForSpectacle(Number.NaN).grade, 'damnatio', 'NaN reads as zero');
}],
  ['SPECTACLE_GRADES is a contiguous, monotonic table', () => {
  assert.equal(SPECTACLE_GRADES.length, 5);
  assert.deepEqual(
    SPECTACLE_GRADES.map((band) => band.id),
    ['damnatio', 'mediocre', 'good', 'magnificent', 'legendary']
  );
  assert.deepEqual(SPECTACLE_GRADES.map((band) => band.fameDelta), [2, 4, 6, 8, 10]);
  assert.deepEqual(SPECTACLE_GRADES.map((band) => band.fervorDelta), [-6, -2, 4, 8, 12]);
  assert.deepEqual(SPECTACLE_GRADES.map((band) => band.purseMultiplier), [1.0, 1.1, 1.2, 1.28, 1.35]);
  for (let i = 0; i < SPECTACLE_GRADES.length; i += 1) {
    const band = SPECTACLE_GRADES[i];
    assert.equal(band.min, i === 0 ? 0 : SPECTACLE_GRADES[i - 1].max + 1, `${band.id} starts where the last ended`);
    if (i === SPECTACLE_GRADES.length - 1) assert.equal(band.max, 100);
  }
}],
  ['a victory with 0 combos still grades at least the 30 spectacle floor (A-7)', () => {
  const campaign = makeCampaign();
  const combat = makeCombat(campaign, { turn: 4, combosTriggered: 0, enemiesDefeated: 0 });
  const grade = gradeBout(input(combat, campaign, []));
  assert.ok(grade.spectacle >= 30, `spectacle ${grade.spectacle} keeps the demand floor satisfiable`);
  assert.equal(grade.spectacle, Math.max(30, grade.spectacle), 'legacy is the floor');
  // Demand evaluation compares against minSpectacle <= 30, so the floor must hold.
  assert.ok(grade.spectacle >= 30);
}],
  ['a spectacular victory grades above the legacy floor and a defeat never flatters', () => {
  const campaign = makeCampaign();
  const victory = makeCombat(campaign, { turn: 8, combosTriggered: 2, enemiesDefeated: 3 });
  const won = gradeBout(input(victory, campaign, spectacularEvents()));
  assert.ok(won.spectacle > 30, `a bloody card beats the floor (${won.spectacle})`);
  assert.ok(won.grade !== 'damnatio');
  assert.ok(won.fervorDelta > 0 && won.fameDelta > 0);

  const defeat = makeCombat(campaign, { phase: 'defeat', turn: 14, enemiesDefeated: 0, combosTriggered: 0 });
  const lost = gradeBout(input(defeat, campaign, []));
  assert.equal(lost.bonusDinarii, 0, 'a defeat pays no grade bonus');
  assert.equal(lost.fervorDelta, 0, 'a defeat credits no fervor');
  assert.ok(lost.spectacle <= 30, 'a defeat cannot manufacture legacy spectacle');
}],
  ['F3: a defeat grades the show but pays no fame, fervor or boredom', () => {
  const campaign = makeCampaign();
  const defeat = makeCombat(campaign, { phase: 'defeat', turn: 14, enemiesDefeated: 0, combosTriggered: 0 });
  const lost = gradeBout(input(defeat, campaign, []));
  assert.equal(lost.grade, 'damnatio');
  assert.equal(lost.bonusDinarii, 0, 'no purse bonus on a loss');
  assert.equal(lost.fervorDelta, 0, 'settlement credits no fervor on a loss');
  assert.equal(lost.fameDelta, 0, 'settlement credits no fame on a loss');
  assert.equal(lost.boredomDelta, 0, 'settlement credits no boredom on a loss');
  assert.ok(lost.spectacle >= 0 && lost.spectacle <= 100, 'the show is still graded');
  assert.ok(lost.verdictLine.length > 0, 'the mob still has a verdict line');
  assert.ok(lost.imperatorLine.length > 0, 'the Imperator still reads the card');

  // The victory path keeps the band's deltas and the boredom formula.
  const victory = makeCombat(campaign, { turn: 8, enemiesDefeated: 3, combosTriggered: 2 });
  const won = gradeBout(input(victory, campaign, spectacularEvents()));
  const band = SPECTACLE_GRADES.find((entry) => entry.id === won.grade);
  assert.ok(band);
  assert.equal(won.fervorDelta, band.fervorDelta);
  assert.equal(won.fameDelta, band.fameDelta);
  const expectedBoredom = Math.max(
    -10,
    Math.min(
      12,
      (victory.turn > 12 ? 6 : 0) + (won.spectacle < 45 ? 8 : 0) - (won.spectacle >= 80 ? 10 : 4)
    )
  );
  assert.equal(won.boredomDelta, expectedBoredom);
}],
  ['R2: gradeBout stays finite under corrupt NaN combat state', () => {
  const campaign = makeCampaign();
  const corrupt = makeCombat(campaign, {
    turn: Number.NaN,
    enemiesDefeated: Number.NaN,
    combosTriggered: Number.NaN,
  });
  const grade = gradeBout(input(corrupt, campaign, []));
  for (const [name, value] of Object.entries({
    spectacle: grade.spectacle,
    purseMultiplier: grade.purseMultiplier,
    bonusDinarii: grade.bonusDinarii,
    fervorDelta: grade.fervorDelta,
    fameDelta: grade.fameDelta,
    boredomDelta: grade.boredomDelta,
  })) {
    assert.ok(Number.isFinite(value), `${name} is finite (${value})`);
  }
  assert.equal(grade.bonusDinarii, 0, 'a NaN purse can never mint a bonus');
  assert.ok(grade.spectacle >= 0 && grade.spectacle <= 100);

  // Defeat with corrupt numbers is equally finite.
  const lost = gradeBout(
    input(makeCombat(campaign, { phase: 'defeat', turn: Number.NaN }), campaign, [])
  );
  for (const value of [lost.spectacle, lost.bonusDinarii, lost.fervorDelta, lost.fameDelta, lost.boredomDelta]) {
    assert.ok(Number.isFinite(value));
  }
}],
  ['bonusDinarii is round(purse × (multiplier − 1)) and never above 35 % (A-8)', () => {
  const campaign = makeCampaign();
  const clean = makeCombat(campaign, { turn: 3, enemiesDefeated: 0, combosTriggered: 0 });
  const spectacular = makeCombat(campaign, { turn: 8, enemiesDefeated: 3, combosTriggered: 2 });
  const events = spectacularEvents();

  for (const extraCombos of [0, 20, 200]) {
    for (const combat of [clean, spectacular]) {
      const tuned = { ...combat, combosTriggered: extraCombos };
      const grade = gradeBout(input(tuned, campaign, events));
      const purse = buildCombatOutcome(tuned, campaign).dinariiEarned;
      if (tuned.phase === 'victory') {
        const rounded = Math.round(purse * (grade.purseMultiplier - 1));
        const cap = Math.floor(purse * 0.35 + 1e-9);
        assert.equal(grade.bonusDinarii, Math.min(rounded, cap), `bonus matches round(purse × (mult − 1)) at ${purse} DA`);
        assert.ok(grade.bonusDinarii <= purse * 0.35, 'the +35 % cap holds');
        assert.ok(grade.bonusDinarii >= 0);
      } else {
        assert.equal(grade.bonusDinarii, 0);
      }
    }
  }

  // The rounding edge the cap exists for: 90 DA at ×1.35 rounds to 32 DA (> 31.5).
  const geared: CampaignState = {
    ...campaign,
    arenaWeaponLoadouts: { 'asylum:inmate_grade': 'rubber_chicken' },
  };
  const legendaryEvents = [
    ...Array.from({ length: 14 }, (_, index) =>
      ev(1 + (index % 6), 'hit', { targetUnitId: 'enemy_bout_rooster', damage: 32, isFlank: true })
    ),
    ...Array.from({ length: 9 }, () => ev(6, 'defeat', { unitId: 'enemy_bout_rooster' })),
  ];
  const interventions = Array.from({ length: 5 }, () => ({
    kind: 'buy_mob' as const,
    turn: 1,
    cost: 150,
    note: 'bought the mob',
  }));
  const legendaryCombat = makeCombat(geared, {
    turn: 8,
    enemiesDefeated: 3,
    combosTriggered: 2,
    spectacleVerdict: 'slay',
    spectatorBout: { ...CARD, category: 'child_ludus' },
  });
  const legendary = gradeBout({
    combat: legendaryCombat,
    campaign: geared,
    events: legendaryEvents,
    interventions,
    card: legendaryCombat.spectatorBout,
  });
  assert.equal(legendary.grade, 'legendary', 'fixture reaches the legendary band');
  assert.equal(legendary.purseMultiplier, 1.35);
  assert.equal(legendary.bonusDinarii, 31, 'round(90 × 0.35) = 32 is capped to floor(31.5)');
  assert.ok(legendary.bonusDinarii <= 90 * 0.35);
}],
  ['the grade is deterministic and survives structuredClone', () => {
  const campaign = makeCampaign();
  const combat = makeCombat(campaign, { turn: 9, enemiesDefeated: 2, combosTriggered: 1 });
  const base = input(combat, campaign, spectacularEvents());
  assert.deepEqual(gradeBout(base), gradeBout(base));
  assert.deepEqual(gradeBout(base), gradeBout(structuredClone(base)));
}],
  ['Humiliation lifts the show above a slay while the crowd laughs instead of thirsting for blood', () => {
  const campaign = makeCampaign();
  const fight = makeCombat(campaign, { turn: 8, combosTriggered: 2, enemiesDefeated: 3 });
  // No event stream here: both readings stay below the meter ceiling.
  const plain = gradeBout(input(fight, campaign, []));
  const slay = gradeBout(input({ ...fight, spectacleVerdict: 'slay' }, campaign, []));
  const humiliate = gradeBout(input({ ...fight, spectacleVerdict: 'humiliate' }, campaign, []));
  assert.ok(humiliate.spectacle > slay.spectacle, 'Humiliation earns +10 against Slay at +6 before clamping');
  assert.ok(slay.spectacle > plain.spectacle, 'the verdict still counts');
  assert.ok(humiliate.spectacle <= 100 && humiliate.spectacle >= 0);
  assert.ok(humiliate.crowd.fervor > slay.crowd.fervor);
  assert.ok(humiliate.crowd.bloodlust < slay.crowd.bloodlust, 'laughter does not raise bloodlust');
}],
  ['the verdict line comes from the same crowd the meter shows', () => {
  const campaign = makeCampaign();
  const combat = makeCombat(campaign);
  const grade = gradeBout(input(combat, campaign, spectacularEvents()));
  assert.equal(grade.verdict, grade.crowd.verdict);
  assert.equal(grade.verdict, crowdVerdict(grade.crowd).id);
  assert.equal(grade.verdictLine, crowdVerdict(grade.crowd).line);
  assert.ok(grade.imperatorLine.length > 0);
}],
  ['the Imperator reads the same card differently by temperament', () => {
  const campaign = makeCampaign();
  const combat = makeCombat(campaign, { turn: 8, enemiesDefeated: 3, combosTriggered: 2 });
  const events = spectacularEvents();
  const benevolent = gradeBout(input(combat, { ...campaign, imperatorWickedness: -60 }, events));
  const pragmatic = gradeBout(input(combat, { ...campaign, imperatorWickedness: 0 }, events));
  const sadistic = gradeBout(input(combat, { ...campaign, imperatorWickedness: 60 }, events));
  assert.notEqual(benevolent.imperatorLine, pragmatic.imperatorLine);
  assert.notEqual(pragmatic.imperatorLine, sadistic.imperatorLine);
  assert.notEqual(benevolent.imperatorLine, sadistic.imperatorLine);
}],
  ['boredomDelta clamps into −10..12 and punishes a stalling card', () => {
  const campaign = makeCampaign();
  const quick = makeCombat(campaign, { turn: 4, enemiesDefeated: 3, combosTriggered: 3 });
  const stalling = makeCombat(campaign, { turn: 30, enemiesDefeated: 0, combosTriggered: 0 });
  const quickGrade = gradeBout(input(quick, campaign, spectacularEvents()));
  const stallGrade = gradeBout(input(stalling, campaign, []));
  for (const grade of [quickGrade, stallGrade]) {
    assert.ok(grade.boredomDelta >= -10 && grade.boredomDelta <= 12, `boredomDelta ${grade.boredomDelta} is clamped`);
  }
  assert.ok(stallGrade.boredomDelta > quickGrade.boredomDelta, 'a 30-turn dud bores the tiers more');
}],
  ['the fitted arena gear adds a read-only spectacle bonus, never damage', () => {
  const campaign = makeCampaign();
  const geared: CampaignState = {
    ...campaign,
    arenaWeaponLoadouts: { 'asylum:inmate_grade': 'rubber_chicken' },
  };
  const combat = makeCombat(campaign, { turn: 8, enemiesDefeated: 2, combosTriggered: 0 });
  const plainGrade = gradeBout(input(combat, campaign, spectacularEvents()));
  const gearedGrade = gradeBout(input(combat, geared, spectacularEvents()));
  assert.ok(gearedGrade.spectacle >= plainGrade.spectacle, 'comical gear reads as spectacle');
  assert.deepEqual(combat, makeCombat(campaign, { turn: 8, enemiesDefeated: 2, combosTriggered: 0 }), 'grading never mutates the bout');
}],
];













test('spectacleGrade.test.ts — 13 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'spectacleGrade.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
