/**
 * Wave 82 — Asylum Isle ward board (W2-PSYCH-06).
 *
 * Asylum Isle's two 3D entities deep-link to the Polity tab and the island
 * contributed a single count string — the one place the fiction says the mind
 * is made showed none of its inmates. This read-only board mirrors the Polity
 * asylum card (`psyche N · condition`, twin-aware via `stateOf`) into the
 * Medicus / Asylum world dossier. It writes nothing.
 *
 * Wave 103 (Lane E, E6) — every enrolled Mädchen also carries her **keeper
 * line**: who attends her mind (full-time psychiatrist, attending keeper,
 * lapsed, unfunded or none), at what quality, and what the post has cost.
 */
import type { CampaignState } from './types';
import { psychStateLabel, stateOf, type KeeperStanding } from './officePractices';
import { madchenKeeperLine, madchenKeeperOf, madchenKeeperStanding } from './madchenKeeper';

export interface AsylumWardLine {
  id: string;
  name: string;
  /** `psyche N · <condition>` (+ ` · enslaved`), the Polity card's own wording. */
  detail: string;
  disorder: string;
}

/** One enrolled Mädchen's keeper post, as the ward roll prints it. */
export interface AsylumWardKeeperLine {
  /** The Mädchen's heir id. */
  id: string;
  name: string;
  /** `keeper: <standing label> · quality n/5 · n cycles · n DA/cycle`. */
  detail: string;
  standing: KeeperStanding;
  quality: number;
  cycles: number;
  staffed: boolean;
}

export interface AsylumWardBoard {
  count: number;
  lines: AsylumWardLine[];
  emptyLine: string | null;
  /** Wave 103 (E6) — one keeper line per enrolled Mädchen, in heir order. */
  keeperLines: AsylumWardKeeperLine[];
  keeperCount: number;
}

export function asylumWardBoard(campaign: CampaignState): AsylumWardBoard {
  const inmates = campaign.asylumInmates ?? [];
  const keeperLines: AsylumWardKeeperLine[] = (campaign.dynasty?.heirs ?? [])
    .filter((heir) => heir?.madchen?.enrolled)
    .map((heir) => {
      const keeper = madchenKeeperOf(heir);
      return {
        id: heir.id,
        name: heir.name,
        detail: madchenKeeperLine(campaign, heir),
        standing: madchenKeeperStanding(campaign, heir),
        quality: keeper?.quality ?? 0,
        cycles: keeper?.cycles ?? 0,
        staffed: keeper?.staffed === true,
      };
    });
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
    keeperLines,
    keeperCount: keeperLines.length,
  };
}
