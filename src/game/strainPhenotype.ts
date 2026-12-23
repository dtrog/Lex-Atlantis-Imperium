/**
 * Wave 40 — Strain Phenotype on the Sand.
 *
 * A Eugenicist splice always wrote a lasting strain marker and, for Oracle, a
 * Lucid mind — but on the sand Legion and Venator entered with the very same
 * stat block, so two of the three crafted strains were only stat bumps. This
 * module is the single place that turns the stored strain text into the one
 * physical trait the enslaved-fighter unit is born with.
 *
 * Pure and read-only: the plain slave unit keeps armour 2 / move range 3, and
 * only a recognised strain may shift its own trait.
 */

export type SpliceStrain = 'legion' | 'venator' | 'oracle';

export interface SplicedArenaPhenotype {
  /** Normalised strain key; null for an unspliced slave or an unreadable legacy value. */
  strain: SpliceStrain | null;
  /** Armour the enslaved-fighter unit enters the sand with. */
  armor: number;
  /** Move range the enslaved-fighter unit enters the sand with. */
  moveRange: number;
  /** Short player-facing explanation of the physical grant; '' when none. */
  grant: string;
}

/** The plain enslaved-fighter unit (combatEngine.ts slave branch): armour 2, move 3. */
export const SLAVE_BASE_ARMOR = 2;
export const SLAVE_BASE_MOVE_RANGE = 3;

export const SPLICE_STRAIN_LABELS: Record<SpliceStrain, string> = {
  legion: 'Legion Strain',
  venator: 'Venator Strain',
  oracle: 'Oracle Strain',
};

/**
 * Normalise stored strain text. Trims, collapses whitespace and lower-cases so
 * legacy saves (' legion strain ', 'LEGION', 'Venator  Strain') land on the
 * same phenotype as the canonical 'Legion Strain' / 'Venator Strain' /
 * 'Oracle Strain' written by `spliceOrDose`. Anything else — absent, empty,
 * non-string, unknown free text — is unspliced and yields null.
 */
export function normalizeSpliceStrain(raw: unknown): SpliceStrain | null {
  if (typeof raw !== 'string') return null;
  const key = raw.trim().toLowerCase().replace(/\s+/g, ' ');
  if (key === 'legion' || key === 'legion strain') return 'legion';
  if (key === 'venator' || key === 'venator strain') return 'venator';
  if (key === 'oracle' || key === 'oracle strain') return 'oracle';
  return null;
}

/** Player-facing label for a stored strain; 'Unrefined' when none or unreadable. */
export function spliceStrainLabel(raw: unknown): string {
  const strain = normalizeSpliceStrain(raw);
  return strain ? SPLICE_STRAIN_LABELS[strain] : 'Unrefined';
}

/**
 * The physical phenotype of one stored strain:
 * - Legion: +1 armour (the dense, piled body of the Legion Strain).
 * - Venator: +1 move range (the long, chasing stride of the Venator Strain).
 * - Oracle: no extra armour or move — its crafted axis is the Lucid condition,
 *   which already grants its attack and shield in applyPsychStateToStatline.
 * Unknown / legacy / absent text returns the base unit
 * (armour 2, move 3, no grant).
 */
export function splicedArenaPhenotype(raw: unknown): SplicedArenaPhenotype {
  const strain = normalizeSpliceStrain(raw);
  if (strain === 'legion') {
    return { strain, armor: SLAVE_BASE_ARMOR + 1, moveRange: SLAVE_BASE_MOVE_RANGE, grant: '+1 armour' };
  }
  if (strain === 'venator') {
    return { strain, armor: SLAVE_BASE_ARMOR, moveRange: SLAVE_BASE_MOVE_RANGE + 1, grant: '+1 move' };
  }
  return { strain, armor: SLAVE_BASE_ARMOR, moveRange: SLAVE_BASE_MOVE_RANGE, grant: '' };
}
