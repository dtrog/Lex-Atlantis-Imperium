/**
 * Wave 96 (W2-PSY-91A) — the thumb remembers.
 *
 * One pure verdict-memory module shared by the engine and the overlay:
 *
 * - satiety: repeating a `humiliate` / `slay` thumb pays less each time
 *   (16/14 → 10 → 6 → 4 favor; `spare` stays −10); the ladder reads the
 *   trailing run of the same thumb in `campaign.arenaVerdictHistory`
 *   (chronological, last three remembered);
 * - the pre-thumb chant: the tiers chant for the thumb the moment wants —
 *   "the tiers bay for blood" / "they want a jest" / "they would see mercy";
 *   obeying the chant pays +6 favor, ignoring it costs −4;
 * - `verdictPayout` is the single arithmetic used by `spectacleVerdict` (which
 *   stamps it on the combat), `deriveCrowd` (which applies it) and the
 *   verdict buttons / receipt in CombatArena3D (which preview and replay it).
 */
import type {
  ArenaVerdictHistoryEntry,
  CrowdDemand,
  SpectacleVerdict,
  VerdictCrowdSnapshot,
  VerdictPayout,
} from './types';

/** The last three verdicts are remembered; older thumbs fade from the mob's memory. */
export const VERDICT_HISTORY_CAP = 3;

/** Favor paid for obeying the pre-thumb chant, and the cost of ignoring it. */
export const VERDICT_CHANT_FAVOUR = 6;
export const VERDICT_CHANT_IGNORED = 4;

/**
 * W2-PSY-97A — satiety paid when the tiers chant for mercy and the thumb obeys.
 * Obeying a mercy chant is a real alternative, not a lesser one: +8 satiety plus
 * the +6 chant favour = +14, above ignoring the cry for a jest (16 − 4 = 12)
 * and ignoring it for blood (14 − 4 = 10).
 */
export const VERDICT_MERCY_CHANT_SATIETY = 8;

/** The three chant lines, verbatim, keyed by the thumb the tiers want. */
export const VERDICT_CHANT_LINES: Readonly<Record<SpectacleVerdict, string>> = {
  slay: 'the tiers bay for blood',
  humiliate: 'they want a jest',
  spare: 'they would see mercy',
};

/**
 * The satiety ladder. Index = prior consecutive thumbs of the same kind
 * (0..3; capped at 3). `slay` mirrors the `humiliate` ladder from its own
 * higher first step; `spare` never sates the mob.
 */
export const VERDICT_SATIETY_LADDER: Readonly<Record<SpectacleVerdict, readonly number[]>> = {
  spare: [-10, -10, -10, -10],
  slay: [14, 10, 6, 4],
  humiliate: [16, 10, 6, 4],
};

/** Crowd-counter shifts per thumb (boredom / bloodlust); favor is its own ladder. */
export const VERDICT_CROWD_DELTAS: Readonly<Record<SpectacleVerdict, { boredom: number; bloodlust: number }>> = {
  spare: { boredom: 2, bloodlust: -8 },
  slay: { boredom: -4, bloodlust: 6 },
  humiliate: { boredom: -6, bloodlust: -2 },
};

/**
 * The pre-Wave-96 fresh-crowd deltas, kept so a legacy combat saved with a
 * `spectacleVerdict` but no stamped payout still folds exactly as before.
 */
export const LEGACY_VERDICT_DELTAS: Readonly<
  Record<SpectacleVerdict, { fervor: number; boredom: number; bloodlust: number }>
> = {
  spare: { fervor: -10, boredom: 2, bloodlust: -8 },
  slay: { fervor: 14, boredom: -4, bloodlust: 6 },
  humiliate: { fervor: 16, boredom: -6, bloodlust: -2 },
};

/** The crowd-reading thresholds behind `verdictChant`. */
export const VERDICT_CHANT_BLOODLUST = 50;
export const VERDICT_CHANT_BOREDOM = 40;
export const VERDICT_CHANT_FERVOR = 55;

const clamp = (value: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, value));
const finiteOr = (value: unknown, fallback: number): number =>
  typeof value === 'number' && Number.isFinite(value) ? value : fallback;

export function isSpectacleVerdict(value: unknown): value is SpectacleVerdict {
  return value === 'spare' || value === 'slay' || value === 'humiliate';
}

/**
 * Defensive read of `campaign.arenaVerdictHistory`: drops corrupt rows, keeps
 * the newest `VERDICT_HISTORY_CAP` (oldest → newest), never throws.
 */
export function normalizeVerdictHistory(raw: unknown): ArenaVerdictHistoryEntry[] {
  if (!Array.isArray(raw)) return [];
  const out: ArenaVerdictHistoryEntry[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const row = item as Record<string, unknown>;
    if (!isSpectacleVerdict(row.choice)) continue;
    out.push({
      cycle: clamp(Math.trunc(finiteOr(row.cycle, 0)), 0, Number.MAX_SAFE_INTEGER),
      choice: row.choice,
      victimName:
        typeof (row.victimName ?? row.victim) === 'string' && String(row.victimName ?? row.victim).trim().length > 0
          ? String(row.victimName ?? row.victim).trim().slice(0, 80)
          : 'the fallen opponent',
    });
  }
  return out.slice(-VERDICT_HISTORY_CAP);
}

/**
 * The thumb the tiers are chanting for before the thumb falls.
 * Reading order: a baying crowd (bloodlust ≥ 50) first, then a bored one
 * (boredom ≥ 40 — "they want a jest"), then the live demand's own appetite
 * (first blood / butcher → blood; showman → a jest), then a roaring, bloodless
 * crowd ("they would see mercy"). A fresh, watching crowd wants the jest.
 */
export function verdictChant(
  crowd: VerdictCrowdSnapshot,
  demand?: Pick<CrowdDemand, 'kind'> | null
): SpectacleVerdict {
  const bloodlust = finiteOr(crowd.bloodlust, 0);
  const boredom = finiteOr(crowd.boredom, 0);
  const fervor = finiteOr(crowd.fervor, 0);
  if (bloodlust >= VERDICT_CHANT_BLOODLUST) return 'slay';
  if (boredom >= VERDICT_CHANT_BOREDOM) return 'humiliate';
  if (demand?.kind === 'showman') return 'humiliate';
  if (demand?.kind === 'first_blood' || demand?.kind === 'butcher') return 'slay';
  if (fervor >= VERDICT_CHANT_FERVOR) return 'spare';
  return 'humiliate';
}

/** How many prior thumbs in a row were the same kind (0..3); `spare` never sates. */
export function verdictSatietyStreak(
  choice: SpectacleVerdict,
  recentChoices: readonly SpectacleVerdict[]
): number {
  if (choice === 'spare') return 0;
  let streak = 0;
  for (let i = recentChoices.length - 1; i >= 0 && streak < VERDICT_HISTORY_CAP; i -= 1) {
    if (recentChoices[i] !== choice) break;
    streak += 1;
  }
  return streak;
}

/** The satiety favour step for `choice` after `recentChoices` (chronological). */
export function verdictSatietyFavour(
  choice: SpectacleVerdict,
  recentChoices: readonly SpectacleVerdict[]
): number {
  const ladder = VERDICT_SATIETY_LADDER[choice];
  const streak = verdictSatietyStreak(choice, recentChoices);
  return ladder[Math.min(ladder.length - 1, streak)];
}

export interface VerdictPayoutInput {
  /** Prior verdict choices, oldest → newest (e.g. `verdictHistoryOf(campaign)`). */
  recentChoices?: readonly SpectacleVerdict[];
  /** The pre-verdict crowd. Omit for nominal-only math (no chant, no clamp). */
  crowd?: VerdictCrowdSnapshot | null;
  demand?: Pick<CrowdDemand, 'kind'> | null;
}

/**
 * The single source of favour truth for one thumb.
 *
 * `favour` is the nominal total (satiety + chant); `applied` is what the meter
 * actually takes from the supplied pre-verdict crowd after the 0..100 clamp —
 * so `applied.fervor` can be smaller than `favour` at the roof or floor and is
 * always the number `deriveCrowd` applies via the stamped payout.
 */
export function verdictPayout(choice: SpectacleVerdict, input: VerdictPayoutInput = {}): VerdictPayout {
  const recent = (input.recentChoices ?? []).filter(isSpectacleVerdict);
  const streak = verdictSatietyStreak(choice, recent);
  const crowd = input.crowd ?? null;
  const chant = crowd ? verdictChant(crowd, input.demand ?? null) : null;
  const chantMatched = chant !== null && chant === choice;
  // W2-PSY-97A: a thumb that obeys the tiers' cry for mercy pays satiety +8
  // instead of the flat −10 spare; every other payout stays on today's ladder.
  const satiety =
    choice === 'spare' && chant === 'spare'
      ? VERDICT_MERCY_CHANT_SATIETY
      : verdictSatietyFavour(choice, recent);
  const chantFavour = chant === null ? 0 : chantMatched ? VERDICT_CHANT_FAVOUR : -VERDICT_CHANT_IGNORED;
  const favour = satiety + chantFavour;
  const counters = VERDICT_CROWD_DELTAS[choice];

  if (!crowd) {
    return {
      choice,
      streak,
      satiety,
      chant: null,
      chantLine: null,
      chantMatched: false,
      chantFavour: 0,
      favour,
      boredom: counters.boredom,
      bloodlust: counters.bloodlust,
      applied: { fervor: favour, boredom: counters.boredom, bloodlust: counters.bloodlust },
      before: null,
      after: null,
    };
  }

  const before: VerdictCrowdSnapshot = {
    fervor: clamp(Math.round(finiteOr(crowd.fervor, 0)), 0, 100),
    boredom: clamp(Math.round(finiteOr(crowd.boredom, 0)), 0, 100),
    bloodlust: clamp(Math.round(finiteOr(crowd.bloodlust, 0)), 0, 100),
  };
  const after: VerdictCrowdSnapshot = {
    fervor: clamp(before.fervor + favour, 0, 100),
    boredom: clamp(before.boredom + counters.boredom, 0, 100),
    bloodlust: clamp(before.bloodlust + counters.bloodlust, 0, 100),
  };
  return {
    choice,
    streak,
    satiety,
    chant,
    chantLine: chant ? VERDICT_CHANT_LINES[chant] : null,
    chantMatched,
    chantFavour,
    favour,
    boredom: counters.boredom,
    bloodlust: counters.bloodlust,
    applied: {
      fervor: after.fervor - before.fervor,
      boredom: after.boredom - before.boredom,
      bloodlust: after.bloodlust - before.bloodlust,
    },
    before,
    after,
  };
}
