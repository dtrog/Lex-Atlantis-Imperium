/**
 * The Verdict — how good a show was, in the Imperium's own scale.
 *
 * One function (`gradeBout`) produces every number the verdict card shows *and*
 * every number settlement pays: grade, purse multiplier, bonus dinarii, fervor,
 * fame, boredom and the Imperator's line. The card and the treasury cannot
 * disagree because they read the same object.
 *
 * The legacy spectacle value (`30 + 8 × combos`) stays a floor, so the Imperator
 * demand threshold (`minSpectacle ≤ 30`) remains satisfiable on any victory.
 */
import { arenaGearSummaryForCombat, humiliationCrowdEcho, humiliationImperatorFavor } from './arenaGear';
import { arenaBoonSummaryForCombat } from './arenaHonour';
import { buildCombatOutcome } from './combatEngine';
import { crowdVerdict, deriveCrowd } from './crowdMoodEngine';
import { getImperatorMood, type ImperatorMood } from './imperatorTemperament';
import type { BoutNarrativeInput, SpectacleGrade, SpectacleGradeId } from './types';

const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));

export interface SpectacleGradeBand {
  id: SpectacleGradeId;
  label: string;
  latinLabel: string;
  /** Inclusive lower bound of the band (0..100). */
  min: number;
  /** Inclusive upper bound of the band (0..100). */
  max: number;
  purseMultiplier: number;
  fameDelta: number;
  fervorDelta: number;
}

/** The five grades. The doc's Spectacle Grades table mirrors this array. */
export const SPECTACLE_GRADES: ReadonlyArray<SpectacleGradeBand> = [
  {
    id: 'damnatio',
    label: 'Damnatio',
    latinLabel: 'DAMNATIO',
    min: 0,
    max: 39,
    purseMultiplier: 1.0,
    fameDelta: 2,
    fervorDelta: -6,
  },
  {
    id: 'mediocre',
    label: 'Mediocre',
    latinLabel: 'MEDIOCRIS',
    min: 40,
    max: 59,
    purseMultiplier: 1.1,
    fameDelta: 4,
    fervorDelta: -2,
  },
  {
    id: 'good',
    label: 'Good',
    latinLabel: 'BONA',
    min: 60,
    max: 79,
    purseMultiplier: 1.2,
    fameDelta: 6,
    fervorDelta: 4,
  },
  {
    id: 'magnificent',
    label: 'Magnificent',
    latinLabel: 'MAGNIFICA',
    min: 80,
    max: 91,
    purseMultiplier: 1.28,
    fameDelta: 8,
    fervorDelta: 8,
  },
  {
    id: 'legendary',
    label: 'Legendary',
    latinLabel: 'LEGENDARIA',
    min: 92,
    max: 100,
    purseMultiplier: 1.35,
    fameDelta: 10,
    fervorDelta: 12,
  },
];

/** The band for a 0..100 spectacle value (clamped, rounded). */
export function gradeForSpectacle(spectacle: number): Pick<
  SpectacleGrade,
  'spectacle' | 'grade' | 'label' | 'latinLabel' | 'purseMultiplier'
> {
  const value = clamp(Math.round(Number.isFinite(spectacle) ? spectacle : 0), 0, 100);
  const band = SPECTACLE_GRADES.find((entry) => value >= entry.min && value <= entry.max) ?? SPECTACLE_GRADES[0];
  return {
    spectacle: value,
    grade: band.id,
    label: band.label,
    latinLabel: band.latinLabel,
    purseMultiplier: band.purseMultiplier,
  };
}

/** Mood × grade: a benevolent throne is disgusted by a legendary bloodbath. */
const IMPERATOR_LINES: Record<ImperatorMood, Record<SpectacleGradeId, string>> = {
  benevolent: {
    damnatio: 'The Imperator covers his eyes. This was not a show; it was a killing.',
    mediocre: 'The Imperator watches politely and says nothing worth quoting.',
    good: 'The Imperator permits himself a thin smile at a clean card.',
    magnificent: 'The Imperator applauds — then looks away from the blood.',
    legendary: 'The Imperator is sickened: a great show, and a great wrong.',
  },
  pragmatic: {
    damnatio: 'The Imperator counts the purse twice and finds the show short.',
    mediocre: 'The Imperator shrugs. The mob was neither won nor lost.',
    good: 'The Imperator nods: coin spent, coin earned, no scandal.',
    magnificent: 'The Imperator is pleased — a magnificent card is a sound investment.',
    legendary: 'The Imperator permits himself pride: the city will talk of this.',
  },
  sadistic: {
    damnatio: 'The Imperator sneers at a card that could not even bleed properly.',
    mediocre: 'The Imperator is bored. Bored is dangerous.',
    good: 'The Imperator leans forward at last — the sand has begun to pay.',
    magnificent: 'The Imperator drinks in the screams and calls for more.',
    legendary: 'The Imperator is radiant. This is the Imperium he believes in.',
  },
};

/** Wave 43 — the throne's read on a card fielded in humiliation rigs, by mood. */
const HUMILIATION_LINES: Record<ImperatorMood, string> = {
  benevolent: 'The Imperator looks away from the motley and bells — shame dressed as sport is no sport at all.',
  pragmatic: 'The Imperator hears the mob laugh and counts what its laughter is worth in silver.',
  sadistic: 'The Imperator laughs before the crowd does: he wants the shame remembered.',
};

/**
 * Grade the bout. The purse is recomputed here from `buildCombatOutcome` so the
 * bonus shown on the card is exactly the bonus settlement pays.
 *
 * - `legacy = 30 + 8 × combosTriggered` (demand floor, never regressed).
 * - `weighted` rewards kills, peak fervor, bloodlust, interventions, gear,
 *   a slay verdict and a short card.
 * - Victory takes the better of the two; defeat takes the worse (a loss is never
 *   flattered into a good show).
 */
export function gradeBout(input: BoutNarrativeInput): SpectacleGrade {
  const { combat, campaign, card } = input;
  const crowd = deriveCrowd(input);
  // Corrupt in-memory combat numbers must never reach the purse: every scalar
  // read below is funnelled through `finiteInt` (the engine owns these fields,
  // but a NaN turn used to propagate into `spectacle`, `bonusDinarii` and the
  // player's dinarii via `applyArenaOutcomePost`).
  const turnsTaken = finiteInt(combat.turn);
  const enemiesDefeated = finiteInt(combat.enemiesDefeated);
  const combos = finiteInt(combat.combosTriggered);
  const victory = combat.phase === 'victory';

  const legacy = Math.min(100, 30 + combos * 8);

  // Wave 28: gear worn by every house unit on the card counts — not only a
  // single spectator fighter. `spectacleBonus` is read at half weight, the
  // explicit `infamyBonus` at full, and any comical/humiliating piece adds 2.
  const gear = arenaGearSummaryForCombat(campaign, combat, card);
  const gearSpectacle = clamp(
    Math.round(gear.spectacleBonus / 2) +
      Math.min(10, gear.infamyBonus) +
      (gear.comical > 0 ? 2 : 0) +
      (gear.humiliation > 0 ? 2 : 0),
    0,
    20
  );

  // Wave 35 — the fielded fighters' current bynames add their spectacle boon
  // (one byname per fighter), capped so a single title can never dominate.
  const boonSummary = arenaBoonSummaryForCombat(campaign, combat, card);
  const boonSpectacle = clamp(Math.min(12, boonSummary.spectacle), 0, 12);

  const weighted = clamp(
    Math.round(
      20 +
        Math.min(25, enemiesDefeated * 10) +
        Math.min(20, crowd.peakFervor / 5) +
        Math.min(15, crowd.bloodlust / 6) +
        Math.min(10, (input.interventions ?? []).length * 2) +
        gearSpectacle +
        boonSpectacle +
        (combat.spectacleVerdict === 'humiliate' ? 10 : combat.spectacleVerdict === 'slay' ? 6 : 0) -
        (turnsTaken > 12 ? 6 : 0)
    ),
    0,
    100
  );

  const spectacle = victory
    ? clamp(Math.max(legacy, weighted), 0, 100)
    : clamp(Math.min(legacy, weighted), 0, 100);

  const band =
    SPECTACLE_GRADES.find((entry) => spectacle >= entry.min && spectacle <= entry.max) ??
    SPECTACLE_GRADES[0];
  const earned = buildCombatOutcome(combat, campaign).dinariiEarned;
  const purse = Number.isFinite(earned) ? Math.max(0, earned) : 0;
  // The +35 % cap is applied after rounding so a half-dinar cannot exceed it.
  const bonusDinarii = victory
    ? Math.min(Math.round(purse * (band.purseMultiplier - 1)), Math.floor(purse * 0.35 + 1e-9))
    : 0;

  const boredomDelta = clamp(
    (turnsTaken > 12 ? 6 : 0) + (spectacle < 45 ? 8 : 0) - (spectacle >= 80 ? 10 : 4),
    -10,
    12
  );

  const verdict = crowdVerdict(crowd);
  const mood = getImperatorMood(campaign.imperatorWickedness);
  // Wave 43 — humiliation rigs move the throne's favour and (on a victory) add
  // a crowd echo to the card's fervor delta, so the card and settlement agree.
  const humiliationRigs = { humiliation: gear.humiliation };
  const humiliationFavor = gear.humiliation > 0 ? humiliationImperatorFavor(humiliationRigs, campaign.imperatorWickedness) : 0;
  const humiliationEcho = victory && gear.humiliation > 0 ? humiliationCrowdEcho(humiliationRigs, campaign.imperatorWickedness) : 0;

  // A defeat is judged but not paid: `applyArenaOutcomePost` credits fervor,
  // fame and boredom only on a victory, so the card must show the same zeros
  // (the grade, spectacle and verdict line still read the losing show).
  const fervorDelta = victory ? band.fervorDelta + humiliationEcho : 0;
  const fameDelta = victory ? band.fameDelta : 0;
  const effectiveBoredomDelta = victory ? boredomDelta : 0;

  return {
    spectacle,
    grade: band.id,
    label: band.label,
    latinLabel: band.latinLabel,
    purseMultiplier: band.purseMultiplier,
    bonusDinarii,
    fervorDelta,
    fameDelta,
    boredomDelta: effectiveBoredomDelta,
    verdict: verdict.id,
    verdictLine: verdict.line,
    imperatorLine: IMPERATOR_LINES[mood][band.id],
    ...(gear.humiliation > 0
      ? {
          humiliationLine: HUMILIATION_LINES[mood],
          humiliationFavor,
          humiliationEcho,
        }
      : {}),
    crowd,
  };
}

/** `Math.round` of a finite, non-negative count; corrupt input reads as zero. */
function finiteInt(value: number | undefined): number {
  return Number.isFinite(value) ? Math.max(0, Math.round(value as number)) : 0;
}
