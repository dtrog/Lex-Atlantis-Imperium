/**
 * Dice-roll presentation helpers — the engine computes the deterministic roll
 * first; these map it to a face for the animated reveal. Pure and reproducible.
 */

/** Map a 0..1 result to a 1..sides face (inclusive), deterministic. */
export function rollToFace(result: number, sides: number): number {
  const n = Math.floor(Math.max(0, Math.min(0.999999, result)) * sides) + 1;
  return Math.min(n, sides);
}

export type DiceSides = 2 | 6 | 20 | 100;

export function diceLabel(sides: DiceSides): string {
  return `d${sides}`;
}
