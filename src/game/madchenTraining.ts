/**
 * Wave 103 (E1) — the Atlantis Mädchen discipline tree.
 *
 * A girl sent to the camps no longer repeats one generic drill. Each cycle her
 * tutor chooses ONE discipline to advance (the default is the gladius, so old
 * one-argument callers and legacy saves keep working). Every discipline runs
 * 0–4 and keeps its boons. Wave 118 restores the doctrine's Elite gate: four
 * drill cycles (`trainingCycles`, incremented once per cycle in which a
 * discipline actually advances — see `stepMadchenTraining` in madchenEngine.ts)
 * AND all four blood rites sealed. Mastery of one discipline is no longer the
 * gate; a girl may graduate with her levels spread across the four schools.
 *
 * Pure and React-free: no campaign mutation, no side effects other than the
 * returned copies. `warProfessionEngine.ts` derives the E5 legend ladder from
 * the fields mirrored here; `fighterProgression.ts` reads the gladius boon.
 */
import type { DynastyHeir, MadchenDisciplineId, MadchenDisciplines } from './types';
import { madchenBloodRitesComplete } from './madchenBloodRites';

/** The four disciplines, in canonical UI order. */
export const MADCHEN_DISCIPLINES: readonly MadchenDisciplineId[] = ['gladius', 'silence', 'venom', 'beastmastery'];

/** Highest level any one discipline can reach. */
export const MADCHEN_DISCIPLINE_MAX_LEVEL = 4;

/** Doctrine gate (atlantis-maedchen.md:57): four drill cycles AND all four bloods. */
export const MADCHEN_ELITE_DRILL_CYCLES = 4;

/** What each discipline teaches and what it pays out at the listed levels. */
export interface MadchenDisciplineDef {
  id: MadchenDisciplineId;
  label: string;
  /** One-line boon description shown in the training UI. */
  boon: string;
  /** Level at which this discipline's signature boon switches on. */
  unlockLevel: number;
}

/** Every discipline's display data and unlock threshold. */
export const MADCHEN_DISCIPLINE_DEFS: Readonly<Record<MadchenDisciplineId, MadchenDisciplineDef>> = {
  gladius: {
    id: 'gladius',
    label: 'Gladius',
    boon: 'Every 2 levels add +1 effective combat level in the arena.',
    unlockLevel: 2,
  },
  silence: {
    id: 'silence',
    label: 'Silence',
    boon: 'Each level adds +1% success chance to covert operations.',
    unlockLevel: 1,
  },
  venom: {
    id: 'venom',
    label: 'Venom',
    boon: 'Level 1 unlocks the poisoning outcome for covert work.',
    unlockLevel: 1,
  },
  beastmastery: {
    id: 'beastmastery',
    label: 'Beastmastery',
    boon: 'Level 1 unlocks beast-tier opposition and +10% damage in beast bouts.',
    unlockLevel: 1,
  },
};

/** A fresh discipline record — all zeroes. */
export function emptyMadchenDisciplines(): MadchenDisciplines {
  return { gladius: 0, silence: 0, venom: 0, beastmastery: 0 };
}

function clampDisciplineLevel(value: unknown): number {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.min(MADCHEN_DISCIPLINE_MAX_LEVEL, Math.max(0, Math.floor(n)));
}

/**
 * Tolerant reader for old saves or hand-edited state: missing, partial,
 * negative, fractional or non-numeric levels all normalise to integers 0–4.
 */
export function normalizeMadchenDisciplines(value: unknown): MadchenDisciplines {
  const raw = (value && typeof value === 'object' ? value : {}) as Partial<Record<MadchenDisciplineId, unknown>>;
  return {
    gladius: clampDisciplineLevel(raw.gladius),
    silence: clampDisciplineLevel(raw.silence),
    venom: clampDisciplineLevel(raw.venom),
    beastmastery: clampDisciplineLevel(raw.beastmastery),
  };
}

/** Discipline levels for an heir, tolerating an absent `madchen` block. */
export function madchenDisciplinesForHeir(heir: Pick<DynastyHeir, 'madchen'> | undefined): MadchenDisciplines {
  return normalizeMadchenDisciplines(heir?.madchen?.disciplines);
}

/** Level 0–4 of one discipline for an heir. */
export function madchenDisciplineLevel(heir: Pick<DynastyHeir, 'madchen'> | undefined, discipline: MadchenDisciplineId): number {
  return madchenDisciplinesForHeir(heir)[discipline];
}

/** Has she mastered at least one discipline (level 4)? Still feeds the boons and the display, not the Elite gate. */
export function madchenDisciplineComplete(heir: Pick<DynastyHeir, 'madchen'> | undefined): boolean {
  const levels = madchenDisciplinesForHeir(heir);
  return MADCHEN_DISCIPLINES.some((id) => levels[id] >= MADCHEN_DISCIPLINE_MAX_LEVEL);
}

/**
 * The doctrine's graduation gate: enrolled, not yet graduated, four drill
 * cycles completed (`trainingCycles >= MADCHEN_ELITE_DRILL_CYCLES`) and all
 * four blood rites sealed. A girl drilled past level 4 in one discipline
 * before the fourth blood still graduates on that blood; the graduated latch
 * keeps the award single.
 */
export function madchenTrainingGraduationReady(heir: Pick<DynastyHeir, 'madchen'> | undefined): boolean {
  if (!heir?.madchen?.enrolled || heir.madchen.graduated) return false;
  const cycles = Number.isFinite(heir.madchen.trainingCycles) ? heir.madchen.trainingCycles : 0;
  return cycles >= MADCHEN_ELITE_DRILL_CYCLES && madchenBloodRitesComplete(heir);
}

/**
 * Advance one chosen discipline by a level for an enrolled, ungraduated girl.
 * Returns `null` when she is not in training, already Elite, or already at the
 * discipline's cap — callers must treat that as a no-op for the cycle.
 */
export function advanceMadchenDiscipline(
  heir: DynastyHeir,
  discipline: MadchenDisciplineId,
): DynastyHeir | null {
  const madchen = heir.madchen;
  if (!madchen?.enrolled || madchen.graduated) return null;
  const current = madchenDisciplinesForHeir(heir);
  if (current[discipline] >= MADCHEN_DISCIPLINE_MAX_LEVEL) return null;
  return {
    ...heir,
    madchen: {
      ...madchen,
      disciplines: { ...current, [discipline]: current[discipline] + 1 },
    },
  };
}

/** Gladius boon: +1 effective combat level for every 2 levels (levels 2–3 → +1, level 4 → +2). */
export function madchenGladiusCombatBonus(heir: Pick<DynastyHeir, 'madchen'> | undefined): number {
  return Math.floor(madchenDisciplineLevel(heir, 'gladius') / 2);
}

/** Silence boon: +1 percentage point of covert-operation success chance per level. */
export const MADCHEN_SILENCE_CHANCE_PER_LEVEL = 0.01;

export function madchenSilenceOpChanceBonus(heir: Pick<DynastyHeir, 'madchen'> | undefined): number {
  return madchenDisciplineLevel(heir, 'silence') * MADCHEN_SILENCE_CHANCE_PER_LEVEL;
}

/** Venom boon: level 1 unlocks the poisoning outcome for covert operations. */
export const MADCHEN_VENOM_UNLOCK_LEVEL = 1;

export function madchenVenomUnlocked(heir: Pick<DynastyHeir, 'madchen'> | undefined): boolean {
  return madchenDisciplineLevel(heir, 'venom') >= MADCHEN_VENOM_UNLOCK_LEVEL;
}

/** Beastmastery boon: level 1 unlocks beast-tier opposition and the beast-bout damage bonus. */
export const MADCHEN_BEASTMASTERY_UNLOCK_LEVEL = 1;
export const MADCHEN_BEASTMASTERY_DAMAGE_BONUS = 0.1;

export function madchenBeastmasteryUnlocked(heir: Pick<DynastyHeir, 'madchen'> | undefined): boolean {
  return madchenDisciplineLevel(heir, 'beastmastery') >= MADCHEN_BEASTMASTERY_UNLOCK_LEVEL;
}

/** Multiplier applied to her damage in bouts against beasts: 1.1 once Beastmastery is unlocked, else 1. */
export function madchenBeastBoutDamageMultiplier(heir: Pick<DynastyHeir, 'madchen'> | undefined): number {
  return madchenBeastmasteryUnlocked(heir) ? 1 + MADCHEN_BEASTMASTERY_DAMAGE_BONUS : 1;
}
