/**
 * Pure lore helpers for The Marble (Domus Libitinae), the Libitinarius's
 * mortuary in the south lane. No DOM, no Three.js, no save writes.
 */
import type { CampaignState, RemainsKind, RemainsRecord } from './types';

export const REMAINS_KIND_LABELS: Record<RemainsKind, string> = {
  heir: 'Heir',
  spouse: 'Spouse',
  slave: 'Slave',
  prisoner: 'Prisoner',
  citizen: 'Citizen',
  other: 'Other',
};

/** The office-practica wording: `awaiting the rites · <Kind> · <cause> · cycle <N>`. */
export function remainsRiteDetail(record: RemainsRecord): string {
  const kind = REMAINS_KIND_LABELS[record.kind] ?? 'Other';
  return `awaiting the rites · ${kind} · ${record.cause} · cycle ${record.cycle}`;
}

/** How many of the three biers are under a shroud; zero remains leaves all three empty. */
export function bierCountFor(remainsCount: number): number {
  if (!Number.isFinite(remainsCount)) return 0;
  return Math.max(0, Math.min(3, Math.trunc(remainsCount)));
}

export type LastRite = 'burn' | 'bury' | null;

/**
 * One to two lines for the Libitinarius's proximity bubble. The count is the
 * live remains roster; the optional last rite appends a short closure.
 */
export function libitinariusLine(remainsCount: number, lastRite: LastRite = null): string {
  const count = Number.isFinite(remainsCount) ? Math.max(0, Math.trunc(remainsCount)) : 0;
  let line: string;
  if (count === 0) {
    line = 'The marble is clean. No one waits for the flame or the stone — only the living do.';
  } else if (count < 3) {
    line = `${count} ${count === 1 ? 'body waits' : 'bodies wait'} on the marble. I judge nothing; I ask only: burn, or bury?`;
  } else {
    line = `${count} wait on the marble. The city does not ask why — only whether the flame or the stone receives them.`;
  }
  if (lastRite === 'burn') return `${line} The last went to ash.`;
  if (lastRite === 'bury') return `${line} The last went into the stone.`;
  return line;
}

export interface MarbleRemainsBoard {
  count: number;
  bierCount: number;
  lines: Array<{ id: string; name: string; detail: string }>;
  emptyLine: string | null;
}

/** Newest-first, at most three, in the exact office-practica wording. */
export function marbleRemainsBoard(campaign: CampaignState): MarbleRemainsBoard {
  const remains = campaign.remains ?? [];
  const lines = remains
    .slice(-3)
    .reverse()
    .map((record) => ({
      id: record.id,
      name: record.name,
      detail: remainsRiteDetail(record),
    }));
  return {
    count: remains.length,
    bierCount: bierCountFor(remains.length),
    lines,
    emptyLine: remains.length === 0 ? 'No remains await the rites.' : null,
  };
}

