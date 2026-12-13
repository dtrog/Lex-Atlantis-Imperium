/**
 * The single player-facing band for the court's suspicion.
 *
 * The exact meter stays in the engine; every surface that would otherwise print
 * a number (the cycle digest, the disposition panel, the interrogation heading,
 * the polity summary) renders this band instead. Thresholds are the ones the
 * Codex states: <25 quiet, 25-59 watchful, >=60 hostile.
 */
export type SuspicionBand = 'quiet' | 'watchful' | 'hostile';

export function suspicionBand(value: unknown): SuspicionBand {
  const meter = typeof value === 'number' && Number.isFinite(value) ? value : 0;
  if (meter >= 60) return 'hostile';
  if (meter >= 25) return 'watchful';
  return 'quiet';
}
