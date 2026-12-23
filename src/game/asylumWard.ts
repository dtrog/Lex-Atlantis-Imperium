/**
 * Wave 82 — Asylum Isle ward board (W2-PSYCH-06).
 *
 * Asylum Isle's two 3D entities deep-link to the Polity tab and the island
 * contributed a single count string — the one place the fiction says the mind
 * is made showed none of its inmates. This read-only board mirrors the Polity
 * asylum card (`psyche N · condition`, twin-aware via `stateOf`) into the
 * Medicus / Asylum world dossier. It writes nothing.
 */
import type { CampaignState } from './types';
import { psychStateLabel, stateOf } from './officePractices';

export interface AsylumWardLine {
  id: string;
  name: string;
  /** `psyche N · <condition>` (+ ` · enslaved`), the Polity card's own wording. */
  detail: string;
  disorder: string;
}

export interface AsylumWardBoard {
  count: number;
  lines: AsylumWardLine[];
  emptyLine: string | null;
}

export function asylumWardBoard(campaign: CampaignState): AsylumWardBoard {
  const inmates = campaign.asylumInmates ?? [];
  return {
    count: inmates.length,
    lines: inmates.map((inmate) => ({
      id: inmate.id,
      name: inmate.name,
      detail:
        `psyche ${inmate.psyche} · ${psychStateLabel(stateOf(campaign, inmate.id))}` +
        (inmate.enslaved ? ' · enslaved' : ''),
      disorder: inmate.disorder ?? '',
    })),
    emptyLine: inmates.length ? null : 'The ward is empty. No minds await the Medicus.',
  };
}
