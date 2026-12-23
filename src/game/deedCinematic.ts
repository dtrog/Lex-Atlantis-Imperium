import type { DeedEntry, DeedKind } from './types';
import { DEED_DEFINITIONS } from './deedsEngine';

/**
 * Wave 15 — the Censor's Ledger, one brand at a time.
 *
 * Every deed the player earns (and a couple of household statuses, such as the
 * household falling to the bottle) is announced as a short theatrical scene.
 * The deed/status is already written to the campaign by its engine; this module
 * only describes the scene and broadcasts it. Pure, DOM-free and save-free.
 */
export type DeedCinematicKind = 'deed' | 'status';

export interface DeedCinematicScene {
  kind: DeedCinematicKind;
  epithet: string;
  label: string;
  ethical: number;
  notoriety: number;
  cycle: number;
  note: string;
  /** Present when this is a deed earned from the ledger. */
  deedKind?: DeedKind;
  /** Present when this is a household status change. */
  statusId?: 'alcoholic';
}

export interface DeedCinematicPhaseCopy {
  label: string;
  line: string;
}

export interface DeedCinematicLedgerRow {
  label: string;
  value: string;
}

export interface DeedCinematicCopy {
  eyebrow: string;
  heading: string;
  title: string;
  subtitle: string;
  primaryLabel: string;
  primaryValue: string;
  secondaryLabel: string;
  secondaryValue: string;
  phases: DeedCinematicPhaseCopy[];
  ledger: DeedCinematicLedgerRow[];
  /** True for the bright, generous end of the ledger (gold, not crimson). */
  virtue: boolean;
}

const ALCOHOLIC_LABEL = 'Lost to the bottle';

/** Wrap an already-recorded deed into a theatrical scene. */
export function deedCinematicScene(deed: DeedEntry, notoriety: number): DeedCinematicScene {
  return {
    kind: 'deed',
    deedKind: deed.kind,
    epithet: deed.epithet,
    label: deed.label,
    ethical: deed.ethical,
    notoriety,
    cycle: deed.cycle,
    note: deed.note,
  };
}

/** Wrap a household status change into the same theatrical shape. */
export function statusCinematicScene(
  statusId: 'alcoholic',
  cycle: number,
  notoriety: number
): DeedCinematicScene {
  if (statusId === 'alcoholic') {
    return {
      kind: 'status',
      statusId: 'alcoholic',
      epithet: 'Alcoholic',
      label: ALCOHOLIC_LABEL,
      ethical: -8,
      notoriety,
      cycle,
      note: 'The household has fallen to the bottle.',
    };
  }
  // Exhaustive over the only supported status; future statuses add branches.
  throw new Error(`Unknown status cinematic: ${String(statusId)}`);
}

/** The copy rendered by `DeedCinematic3D`. */
export function deedCinematicCopy(scene: DeedCinematicScene): DeedCinematicCopy {
  const virtue = scene.ethical >= 0;
  // The chamber printed the applied ethicalScore delta; this ledger must not
  // print a second number under the same label. It names the deed's static
  // weight instead (e.g. adultery 12, spouse-beating 20, child-killing 40).
  const weight =
    scene.kind === 'deed' && scene.deedKind
      ? Math.abs(DEED_DEFINITIONS[scene.deedKind].ethical)
      : Math.abs(scene.ethical);
  const notorietyGain = Math.round(Math.max(0, -scene.ethical) / 2);
  // W2-PSY-16 — a household status is not a deed. `statusCinematicScene` mints
  // the Alcoholic epithet without any `deedsEngine` record, so a status scene
  // must not print a deed weight or a notoriety gain nothing recorded. The
  // ledger keeps only the cycle (the household ledger's own stamp).
  const ledger: DeedCinematicLedgerRow[] =
    scene.kind === 'status'
      ? [{ label: 'CYCLE', value: `${scene.cycle}` }]
      : [
          { label: 'DEED WEIGHT', value: `${weight}` },
          { label: 'NOTORIETY', value: `+${notorietyGain} · ${Math.max(0, Math.round(scene.notoriety))} / 100` },
          { label: 'CYCLE', value: `${scene.cycle}` },
        ];

  const eyebrow =
    scene.kind === 'status'
      ? `THE HOUSEHOLD LEDGER · CYCLE ${scene.cycle}`
      : `THE CENSOR'S LEDGER · CYCLE ${scene.cycle}`;

  const heading = virtue ? 'A VIRTUE IS RECORDED' : 'A BRAND IS EARNED';
  const primaryLabel = virtue ? 'THE VIRTUE' : 'THE BRAND';
  const title = scene.epithet;
  const subtitle = scene.label;
  const phases: DeedCinematicPhaseCopy[] = virtue
    ? [
        { label: 'I · THE ACT', line: `The ledger opens on ${scene.label.toLowerCase()}.` },
        { label: 'II · THE VIRTUE', line: `The court records the virtue: ${scene.epithet}.` },
        { label: 'III · THE NAME', line: 'The name is entered in the ledger — and remembered.' },
      ]
    : [
        { label: 'I · THE ACT', line: `The ledger opens on ${scene.label.toLowerCase()}.` },
        { label: 'II · THE BRAND', line: `The iron settles. The court brands you "${scene.epithet}".` },
        { label: 'III · THE COURT REMEMBERS', line: 'Markus Vellus enters it in the ledger. The name will outlive the act.' },
      ];

  return {
    eyebrow,
    heading,
    title,
    subtitle,
    primaryLabel,
    primaryValue: title,
    secondaryLabel: 'THE DEED',
    secondaryValue: scene.label,
    phases,
    ledger,
    virtue,
  };
}

// Only brand a deed the first time its ledger id appears. The caller keeps
// the seen set across renders and save loads so old ledger entries stay quiet.
export function takeFreshDeeds(deeds: DeedEntry[], seen: Set<string>): DeedEntry[] {
  const fresh: DeedEntry[] = [];
  for (const deed of deeds) {
    if (seen.has(deed.id)) continue;
    seen.add(deed.id);
    fresh.push(deed);
  }
  return fresh;
}

type Listener = (scene: DeedCinematicScene) => void;
const listeners = new Set<Listener>();

/** Fire a brand/status scene. No listener (or no DOM) is a harmless no-op. */
export function announceDeedCinematic(scene: DeedCinematicScene): void {
  if (typeof window === 'undefined') return;
  for (const listener of [...listeners]) listener(scene);
}

export function subscribeDeedCinematic(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Test helper: detach every listener left behind by a failed test. */
export function clearDeedCinematicListeners(): void {
  listeners.clear();
}
