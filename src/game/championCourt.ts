/**
 * Champion's Court — living-world arena challenges become named duels (Wave 5).
 *
 * When a citizen or foreign champion accepts an `arena_challenge` dispatch, the
 * strongest enemy on the card is branded as the named challenger: a durable
 * enemy unit (same id) with +20 % health, +2 attack, +1 armour and the
 * `champion` role tag. Branding is idempotent and never throws on a
 * partial/legacy combat state.
 *
 * The stake table is the same one the guide quotes: the challenge's `stakes`
 * chooses whether the extra reward is coin, crowd favour, or honour. It is
 * paid at settlement by `settleArenaChallenge` on top of the ordinary win/loss
 * effects, and every number is deterministic.
 */
import type { CombatState, CombatUnit } from './types';

export type ChallengeStakes = 'crowd_favour' | 'purse' | 'honour';
export type ChallengeTarget = 'player' | 'heir' | 'spouse';

/** The named challenger's stat swing, applied once by `brandChallengerChampion`. */
export const CHAMPION_BOOST = { hpMultiplier: 1.2, attack: 2, armor: 1 } as const;

export interface ChallengeStakeEffect {
  /** Extra dinarii on top of the ordinary challenge settlement (may be negative). */
  dinarii: number;
  /** Extra arena crowd fervor (may be negative). */
  fervor: number;
  /** Extra dominance (may be negative). */
  dominance: number;
}

/** The extra win/loss settlement for a challenge's declared stakes. */
export function challengeStakeEffect(stakes: ChallengeStakes, won: boolean): ChallengeStakeEffect {
  switch (stakes) {
    case 'purse':
      return { dinarii: won ? 150 : -50, fervor: 0, dominance: 0 };
    case 'crowd_favour':
      return { dinarii: 0, fervor: won ? 8 : -6, dominance: 0 };
    case 'honour':
      return { dinarii: 0, fervor: 0, dominance: won ? 4 : -3 };
    default:
      return { dinarii: 0, fervor: 0, dominance: 0 };
  }
}

/** The living enemy who would be the challenger's champion on this card. */
export function challengerChampionOf(combat: CombatState | null | undefined): CombatUnit | null {
  const units = Array.isArray(combat?.units) ? combat.units : [];
  let best: CombatUnit | null = null;
  let bestScore = -Infinity;
  for (const unit of units) {
    if (!unit || unit.faction !== 'enemy' || !(unit.hp > 0)) continue;
    const score =
      (Number.isFinite(unit.hp) ? unit.hp : 0) +
      (Number.isFinite(unit.attack) ? unit.attack : 0) * 2 +
      (Number.isFinite(unit.armor) ? unit.armor : 0);
    if (score > bestScore) {
      bestScore = score;
      best = unit;
    }
  }
  return best;
}

/**
 * Brand the strongest living enemy as the named challenger. Idempotent: a unit
 * that already carries the `champion` tag is left alone. Returns the original
 * object when there is no enemy or no name.
 */
export function brandChallengerChampion(
  combat: CombatState,
  challengerName: string
): CombatState {
  const name = typeof challengerName === 'string' ? challengerName.trim() : '';
  if (!combat || !name) return combat;
  const target = challengerChampionOf(combat);
  if (!target) return combat;
  if (/\bchampion\b/i.test(target.roleTag || '')) return combat;

  const units = combat.units.map((unit) => {
    if (unit.id !== target.id) return unit;
    const maxHp = Math.max(
      1,
      Math.ceil((Number.isFinite(unit.maxHp) ? unit.maxHp : 1) * CHAMPION_BOOST.hpMultiplier)
    );
    const hp = Math.min(
      maxHp,
      Math.max(1, Math.ceil((Number.isFinite(unit.hp) ? unit.hp : 1) * CHAMPION_BOOST.hpMultiplier))
    );
    return {
      ...unit,
      name,
      maxHp,
      hp,
      attack: Math.max(
        0,
        Math.round((Number.isFinite(unit.attack) ? unit.attack : 0) + CHAMPION_BOOST.attack)
      ),
      armor: Math.max(
        0,
        Math.round((Number.isFinite(unit.armor) ? unit.armor : 0) + CHAMPION_BOOST.armor)
      ),
      roleTag: unit.roleTag ? `${unit.roleTag} champion` : 'champion',
    };
  });
  return { ...combat, units };
}

/** Player-facing one-liners for the Champion's Court banner. */
export function challengeTargetLabel(target: ChallengeTarget): string {
  if (target === 'heir') return 'your heir';
  if (target === 'spouse') return 'your consort';
  return 'the sovereign';
}

export function challengeStakeLabel(stakes: ChallengeStakes): string {
  if (stakes === 'purse') return 'a purse of 150 DA';
  if (stakes === 'crowd_favour') return "the crowd's favour";
  return "the house's honour";
}
