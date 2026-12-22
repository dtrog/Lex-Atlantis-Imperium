/**
 * Wave 12 — small domestic ceremonies.
 *
 * One scene shape feeds one generic 3D overlay. Any handler that changes the
 * household (an office conferred, a dose administered, a vow broken, a
 * discipline delivered) announces a scene; App renders it above everything.
 * Pure, DOM-free and save-free — the state was already written by the engine.
 */
export type DomusCeremonyKind = 'office' | 'dose' | 'adultery' | 'discipline';

export interface DomusCeremonyScene {
  kind: DomusCeremonyKind;
  actorName: string;
  targetName?: string;
  targetRole?: string;
  /** Office investiture: the conferred office title and its Latin formula. */
  title?: string;
  subtitle?: string;
  /** Dosing: the substance label. Discipline: the instrument or mode. */
  detail?: string;
  cost?: number;
  ethicsDelta?: number;
  tyrannyDelta?: number;
}

export interface DomusCeremonyPhaseCopy {
  label: string;
  line: string;
}

export interface DomusCeremonyLedgerRow {
  label: string;
  value: string;
}

export interface DomusCeremonyCopy {
  eyebrow: string;
  heading: string;
  title: string;
  subtitle: string;
  primaryLabel: string;
  primaryValue: string;
  secondaryLabel: string;
  secondaryValue: string;
  phases: DomusCeremonyPhaseCopy[];
  ledger: DomusCeremonyLedgerRow[];
}

export const DOMUS_CEREMONY_KINDS: DomusCeremonyKind[] = ['office', 'dose', 'adultery', 'discipline'];

export function domusCeremonyCopy(scene: DomusCeremonyScene): DomusCeremonyCopy {
  const actor = scene.actorName || 'The sovereign';
  const target = scene.targetName || 'the household';
  const role = scene.targetRole || 'of the household';
  const ledger: DomusCeremonyLedgerRow[] = [];
  if (typeof scene.cost === 'number') ledger.push({ label: 'APPLICATION FEE', value: `−${scene.cost} DA` });
  if (typeof scene.ethicsDelta === 'number') ledger.push({ label: 'ETHICS', value: `${scene.ethicsDelta > 0 ? '+' : ''}${scene.ethicsDelta}` });
  if (typeof scene.tyrannyDelta === 'number') ledger.push({ label: 'TYRANNY', value: `${scene.tyrannyDelta > 0 ? '+' : ''}${scene.tyrannyDelta}` });

  if (scene.kind === 'office') {
    const title = scene.title || 'A Doctrinal Office';
    return {
      eyebrow: 'DOMUS CORVUS · THE CURIA',
      heading: 'THE INVESTITURE',
      title,
      subtitle: scene.subtitle || 'The seal is pressed; the toga is folded.',
      primaryLabel: 'THE OFFICE',
      primaryValue: title,
      secondaryLabel: 'THE OATH',
      secondaryValue: actor,
      phases: [
        { label: 'I · THE OATH', line: 'The candidate swears before the Curia. The chamber holds its breath.' },
        { label: 'II · THE SEAL', line: 'The brass seal descends into wax — the office is conferred.' },
        { label: 'III · THE OFFICE', line: `${actor} rises as ${title}. The toga settles on different shoulders.` },
      ],
      ledger: ledger.length ? ledger : [{ label: 'THE SEAL', value: 'CURSUS HONORUM' }],
    };
  }

  if (scene.kind === 'dose') {
    const substance = scene.detail || 'The tincture';
    return {
      eyebrow: 'DOMUS CORVUS · THE APOTHECARY',
      heading: 'THE TINCTURE',
      title: 'The Dosed Cup',
      subtitle: `${target} · ${role}`,
      primaryLabel: 'THE CUP',
      primaryValue: substance,
      secondaryLabel: 'THE TARGET',
      secondaryValue: target,
      phases: [
        { label: 'I · THE VIAL', line: 'The vial is unstoppered. The tincture catches the lamp.' },
        { label: 'II · THE POUR', line: 'It turns the wine the colour of a bruise.' },
        { label: 'III · THE DOSE', line: `${target} drinks. The household learns a new silence.` },
      ],
      ledger: ledger.length ? ledger : [{ label: 'THE HOUSE', value: 'NO ONE WILL SPEAK OF IT' }],
    };
  }

  if (scene.kind === 'adultery') {
    return {
      eyebrow: 'DOMUS CORVUS · THE CURTAINED ROOM',
      heading: 'THE UNLAWFUL BED',
      title: 'A Secret Affair',
      subtitle: `${actor} and ${target}`,
      primaryLabel: 'THE VOW',
      primaryValue: 'Broken in the dark',
      secondaryLabel: 'THE WITNESS',
      secondaryValue: 'No one — yet',
      phases: [
        { label: 'I · THE CURTAIN', line: 'The curtain is drawn. The household sleeps.' },
        { label: 'II · THE VOW BREAKS', line: 'A promise is undone without a sound.' },
        { label: 'III · THE SIN', line: `${target} slips out before the lamps are lit. No one saw.` },
      ],
      ledger: ledger.length ? ledger : [{ label: 'THE RECORD', value: 'ONLY THE TWO OF YOU' }],
    };
  }

  const instrument = scene.detail || 'the rod';
  return {
    eyebrow: 'DOMUS CORVUS · THE ROD',
    heading: 'HOUSEHOLD DISCIPLINE',
    title: 'The Lesson',
    subtitle: `${target} · ${role}`,
    primaryLabel: 'THE ROD',
    primaryValue: instrument,
    secondaryLabel: 'THE HOUSE',
    secondaryValue: 'Every ear is listening',
    phases: [
      { label: 'I · THE SUMMONS', line: `${target} is called to the atrium.` },
      { label: 'II · THE ROD', line: 'The rod answers. The room does not.' },
      { label: 'III · THE LESSON', line: `${target} kneels. The lesson is entered in the ledger of the house.` },
    ],
    ledger: ledger.length ? ledger : [{ label: 'THE HOUSE', value: 'WITNESSED' }],
  };
}

type Listener = (scene: DomusCeremonyScene) => void;
const listeners = new Set<Listener>();

/** Fire a ceremony scene. No listener (or no DOM) is a harmless no-op. */
export function announceDomusCeremony(scene: DomusCeremonyScene): void {
  if (typeof window === 'undefined') return;
  for (const listener of [...listeners]) listener(scene);
}

export function subscribeDomusCeremony(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Test helper: detach every listener left behind by a failed test. */
export function clearDomusCeremonyListeners(): void {
  listeners.clear();
}
