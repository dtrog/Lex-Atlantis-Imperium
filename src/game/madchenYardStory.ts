/**
 * The Mädchen Yard — the drill court of the Atlantis Mädchen on the
 * south-east lawn of the main island, between the Marble's east wall and the
 * outer rim of the Amphitheatrum Atlantidis.
 *
 * Pure flavour plus a live roll: no DOM, no Three.js, no save writes. Every
 * line reads the same `dynasty.heirs[].madchen` record that `madchenEngine`
 * writes, so the yard, the dossier board and the nameplates can never tell
 * three different stories. The yard is an adult, elite institution: its
 * candidates are heirs of the house who clear the grit standard, and the
 * `Elite` mark is earned only at graduation.
 */
import type { CampaignState, DynastyHeir } from './types';
import {
  MADCHEN_POTENTIAL,
  MADCHEN_TRAINING_CYCLES,
  hasMadchenPotential,
  heirOverlayLabel,
  isGraduatedMadchen,
} from './madchenEngine';

export const MADCHEN_YARD_NAME = 'The Mädchen Yard';
export const MADCHEN_YARD_LABEL = 'Mädchen · Training Yard';
export const MADCHEN_YARD_SUBTITLE = 'Ludus Mädchen · Vanguard of the House';
export const MADCHEN_YARD_ENTITY_SUBTITLE = 'The Training Yard · South-East Court';
export const MADCHEN_YARD_CATEGORY = 'Mädchen Vanguard';
export const MADCHEN_YARD_ACTION_LABEL = 'Open the Mädchen Roll';
export const MADCHEN_DRILLMASTER_NAME = 'Drillmaster Vibia Ferox';
export const MADCHEN_DRILLMASTER_SUBTITLE = 'Mistress of the Yard';
export const MADCHEN_VANGUARD_NAME = 'Mädchen Vanguard';
export const MADCHEN_VANGUARD_SUBTITLE = 'Elite of the House';

/**
 * World XZ of the yard. Compact because the south-east lawn is a narrow
 * wedge: the Marble court ends at x = 6.6, the Amphitheatre wall stands
 * 4.9 m from (10.2, 6.2), and the island's walk mask is r = 15.2 around
 * (0, 1). This 2.0 × 1.5 footprint (7.15–9.15, 11.15–12.65) clears all three.
 */
export const MADCHEN_YARD_SITE = {
  x: 8.15,
  z: 11.9,
  width: 2.0,
  depth: 1.5,
} as const;

export const MADCHEN_YARD_FOOTPRINT = {
  minX: MADCHEN_YARD_SITE.x - MADCHEN_YARD_SITE.width / 2,
  maxX: MADCHEN_YARD_SITE.x + MADCHEN_YARD_SITE.width / 2,
  minZ: MADCHEN_YARD_SITE.z - MADCHEN_YARD_SITE.depth / 2,
  maxZ: MADCHEN_YARD_SITE.z + MADCHEN_YARD_SITE.depth / 2,
} as const;

/** Local offsets from the yard centre. The Vanguard is the near figure. */
export const MADCHEN_VANGUARD_OFFSET = { x: 0.38, z: 0.1 } as const;
export const MADCHEN_DRILLMASTER_OFFSET = { x: -0.46, z: 0.12 } as const;
export const MADCHEN_VANGUARD_WORLD = {
  x: MADCHEN_YARD_SITE.x + MADCHEN_VANGUARD_OFFSET.x,
  z: MADCHEN_YARD_SITE.z + MADCHEN_VANGUARD_OFFSET.z,
} as const;
export const MADCHEN_DRILLMASTER_WORLD = {
  x: MADCHEN_YARD_SITE.x + MADCHEN_DRILLMASTER_OFFSET.x,
  z: MADCHEN_YARD_SITE.z + MADCHEN_DRILLMASTER_OFFSET.z,
} as const;

/** Close enough to hear the drillmaster, a little wider than the footprint. */
export const MADCHEN_YARD_INTERACT_RADIUS = 4.2;

export interface MadchenYardRow {
  id: string;
  name: string;
  /** e.g. `Mädchen · Elite · Martial` or `Heir · Martial`. */
  label: string;
  /** Training progress or the Elite mark. */
  detail: string;
  graduated: boolean;
}

export interface MadchenYardBoard {
  title: string;
  caption: string;
  enrolled: number;
  graduated: number;
  inTraining: number;
  candidates: number;
  rows: MadchenYardRow[];
  emptyLine: string | null;
  candidateLine: string | null;
  closing: string;
}

const heirsOf = (campaign: CampaignState | undefined): DynastyHeir[] =>
  Array.isArray(campaign?.dynasty?.heirs) ? campaign.dynasty.heirs : [];

const isEnrolled = (heir: DynastyHeir): boolean => Boolean(heir.madchen?.enrolled);

/** Heirs of the house who clear the grit standard and have not yet been sent. */
export function madchenYardCandidates(campaign: CampaignState): DynastyHeir[] {
  return heirsOf(campaign).filter((heir) => !isEnrolled(heir) && hasMadchenPotential(heir).potential);
}

/** The live roll read by the yard's dossier board. */
export function madchenYardBoard(campaign: CampaignState): MadchenYardBoard {
  const heirs = heirsOf(campaign);
  const enrolledHeirs = heirs.filter(isEnrolled);
  const graduatedHeirs = enrolledHeirs.filter((heir) => isGraduatedMadchen(heir));
  const candidates = madchenYardCandidates(campaign);
  const rows: MadchenYardRow[] = enrolledHeirs.map((heir) => {
    const graduated = isGraduatedMadchen(heir);
    const cycles = Math.max(
      0,
      Math.min(MADCHEN_TRAINING_CYCLES, Number(heir.madchen?.trainingCycles) || 0),
    );
    return {
      id: heir.id,
      name: heir.name,
      label: heirOverlayLabel(heir),
      detail: graduated
        ? 'Elite of the house — the yard has nothing left to teach her.'
        : `In training — drill ${cycles}/${MADCHEN_TRAINING_CYCLES}.`,
      graduated,
    };
  });
  const names = candidates.map((heir) => heir.name);
  return {
    title: 'The Yard’s Roll',
    caption: 'Ludus Mädchen',
    enrolled: enrolledHeirs.length,
    graduated: graduatedHeirs.length,
    inTraining: enrolledHeirs.length - graduatedHeirs.length,
    candidates: candidates.length,
    rows,
    emptyLine: enrolledHeirs.length === 0 ? 'No heir has yet been sent to the yard.' : null,
    candidateLine:
      names.length === 0
        ? null
        : `${names.length} heir${names.length === 1 ? '' : 's'} of promise ${
            names.length === 1 ? 'waits' : 'wait'
          } for the yard: ${names.join(', ')}.`,
    closing: `Grit ${MADCHEN_POTENTIAL} makes a candidate; ${MADCHEN_TRAINING_CYCLES} drills make a Mädchen. The Elite mark is earned, never given.`,
  };
}

/** The drillmaster's line in the yard bubble. Tracks the live roll. */
export function madchenYardTrainerLine(campaign: CampaignState): string {
  const board = madchenYardBoard(campaign);
  if (board.enrolled === 0) {
    return board.candidates > 0
      ? `The yard is open and the roll is empty. ${board.candidates} heir${
          board.candidates === 1 ? ' has' : 's have'
        } the grit. Send ${board.candidates === 1 ? 'her' : 'them'} to me.`
      : 'The yard is open and the roll is empty. Send me an heir of the house with grit, and I will return her a blade.';
  }
  const inTraining = board.rows.filter((row) => !row.graduated);
  if (inTraining.length > 0) {
    const names = inTraining.map((row) => row.name).join(' and ');
    return `${names} ${inTraining.length === 1 ? 'is' : 'are'} mine until the blade is hers. ${MADCHEN_TRAINING_CYCLES} drills, and she walks out Elite.`;
  }
  return `${board.graduated === 1 ? `${board.rows[0]?.name ?? 'My graduate'} carries` : 'They carry'} the Elite mark now. The yard has nothing left to teach.`;
}

export function madchenVanguardLine(campaign: CampaignState): string {
  const board = madchenYardBoard(campaign);
  if (board.graduated > 0) {
    return 'The Elite do not drill for praise. They drill so the house never kneels.';
  }
  if (board.enrolled > 0) {
    return `Four drills. Then the Elite mark. The yard does not shorten the count.`;
  }
  return 'The Vanguard holds the yard until an heir of the house earns the ink.';
}

export function madchenYardStatsLine(campaign: CampaignState): string {
  const board = madchenYardBoard(campaign);
  return `On the roll: ${board.enrolled} · Elite: ${board.graduated} · Candidates: ${board.candidates} · Grit standard: ${MADCHEN_POTENTIAL}`;
}

export function madchenYardBlurb(campaign: CampaignState): string {
  const board = madchenYardBoard(campaign);
  if (board.enrolled === 0) {
    return board.candidates > 0
      ? `A compact drill court between the Marble and the Amphitheatrum, marked by a single cyan ring. ${board.candidates} heir${
          board.candidates === 1 ? '' : 's'
        } of the house clear the grit standard; none has yet been sent to the Mädchen.`
      : 'A compact drill court between the Marble and the Amphitheatrum, marked by a single cyan ring. The drillmaster waits for an heir of the house to clear the grit standard.';
  }
  return `A compact drill court between the Marble and the Amphitheatrum, marked by a single cyan ring. ${board.enrolled} on the roll; ${board.graduated} carry the Elite mark${
    board.candidates > 0 ? `; ${board.candidates} more ${board.candidates === 1 ? 'waits' : 'wait'} for a place.` : '.'
  }`;
}
