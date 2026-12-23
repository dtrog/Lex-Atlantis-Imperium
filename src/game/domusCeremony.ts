import { rollToFace } from './diceRoll';
import type { SlaveWorkMode } from './slaveEconomyEngine';
import type { CampaignState } from './types';

/**
 * Wave 12 — small domestic ceremonies.
 *
 * One scene shape feeds one generic 3D overlay. Any handler that changes the
 * household (an office conferred, a dose administered, a vow broken, a
 * discipline delivered) announces a scene; App renders it above everything.
 * Pure, DOM-free and save-free — the state was already written by the engine.
 */
export type DomusCeremonyKind = 'office' | 'dose' | 'adultery' | 'discipline';

/** What the engine actually did — a rite must not tell a luckier story than the ledger. */
export type DomusCeremonyOutcome = 'caught' | 'hidden' | 'poisoned' | 'backfired' | 'held' | 'struck' | 'ordered';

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
  /** Deterministic 0..1 luck roll for rites that test the household's patience. */
  roll?: number;
  /** The threshold the roll was tested against (0..1), e.g. 0.5 = "50 TO CATCH". */
  threshold?: number;
  /** Effective threshold after the sovereign's Luck tilt (0..1). */
  chance?: number;
  /** Extra applied rows for rites with no roll (grievance, affinity, work rate, health). */
  effects?: DomusCeremonyLedgerRow[];
  /** Outcome reported by the engine for rites where the dice decide (affair, rod). */
  outcome?: DomusCeremonyOutcome;
  /** Strikes: the deed the engine recorded for the blow (e.g. "Beat your spouse"). */
  deed?: string;
  /** Strikes: the brand the engine's deeds ledger attached to that deed. */
  brand?: string;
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
  // A zero is not a result. Only a real movement earns a ledger row; a nothing
  // act is carried by its outcome (CAUGHT, BACKFIRED, THE ORDER) instead.
  if (typeof scene.ethicsDelta === 'number' && scene.ethicsDelta !== 0) {
    ledger.push({ label: 'ETHICS', value: `${scene.ethicsDelta > 0 ? '+' : ''}${scene.ethicsDelta}` });
  }
  if (typeof scene.tyrannyDelta === 'number' && scene.tyrannyDelta !== 0) {
    ledger.push({ label: 'TYRANNY', value: `${scene.tyrannyDelta > 0 ? '+' : ''}${scene.tyrannyDelta}` });
  }
  for (const effect of scene.effects ?? []) ledger.push(effect);
  let outcomeOnRoll = false;
  if (typeof scene.roll === 'number' && Number.isFinite(scene.roll)) {
    const face = rollToFace(scene.roll, 100);
    const rollable =
      scene.outcome === 'caught' ||
      scene.outcome === 'hidden' ||
      scene.outcome === 'poisoned' ||
      scene.outcome === 'backfired' ||
      scene.outcome === 'held';
    if (rollable && typeof scene.threshold === 'number' && Number.isFinite(scene.threshold)) {
      // One row carries the roll, the threshold it was tested against and the
      // outcome the engine applied — a player can check the arithmetic.
      const word =
        scene.outcome === 'caught' || scene.outcome === 'hidden' || scene.outcome === 'poisoned'
          ? 'TO CATCH'
          : 'TO BACKFIRE';
      const label =
        scene.outcome === 'caught'
          ? 'CAUGHT'
          : scene.outcome === 'hidden'
            ? 'UNSEEN'
            : scene.outcome === 'poisoned'
              ? 'POISONED'
              : scene.outcome === 'backfired'
                ? 'BACKFIRED'
                : 'HELD';
      ledger.push({
        label: 'LUCK CHECK',
        value: `${face} / 100 · ${Math.round(scene.threshold * 100)} ${word} · ${label}`,
      });
      outcomeOnRoll = true;
    } else {
      ledger.push({ label: 'LUCK CHECK', value: `${face} / 100` });
    }
  }
  if (!outcomeOnRoll && (scene.outcome === 'caught' || scene.outcome === 'hidden' || scene.outcome === 'poisoned')) {
    ledger.push({
      label: 'THE HOUSE',
      value: scene.outcome === 'caught' ? 'CAUGHT' : scene.outcome === 'hidden' ? 'UNSEEN' : 'POISONED',
    });
  } else if (!outcomeOnRoll && (scene.outcome === 'backfired' || scene.outcome === 'held')) {
    ledger.push({ label: 'DISCIPLINE', value: scene.outcome === 'backfired' ? 'BACKFIRED' : 'HELD' });
  } else if (scene.outcome === 'struck') {
    ledger.push({ label: 'THE DEED', value: (scene.deed || 'a blow was struck').toUpperCase() });
    if (scene.brand) ledger.push({ label: 'THE BRAND', value: scene.brand.toUpperCase() });
  } else if (scene.outcome === 'ordered') {
    ledger.push({ label: 'THE ORDER', value: 'CARRIED OUT' });
  }
  // A poisoned bed is never a mere discovery: even when the luck row already
  // named the roll, the ledger states the fatal outcome in its own row.
  if (scene.outcome === 'poisoned') {
    ledger.push({ label: 'THE HOUSE', value: 'POISONED' });
  }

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
    const caught = scene.outcome === 'caught';
    const hidden = scene.outcome === 'hidden';
    const poisoned = scene.outcome === 'poisoned';
    // W2-PSY-01 — the spouse's poison must be staged as the fatal branch, never
    // dressed as a mere discovery. This is the worst domestic outcome the
    // engine can return; the chamber tells it straight.
    if (poisoned) {
      return {
        eyebrow: 'DOMUS CORVUS · THE CURTAINED ROOM',
        heading: 'THE UNLAWFUL BED',
        title: 'The Poisoned Bed',
        subtitle: `${actor} and ${target}`,
        primaryLabel: 'THE VOW',
        primaryValue: 'Broken in the dark',
        secondaryLabel: 'THE WITNESS',
        secondaryValue: 'The spouse knows — and has already acted',
        phases: [
          { label: 'I · THE CURTAIN', line: 'The curtain is drawn. The household sleeps.' },
          { label: 'II · THE VOW BREAKS', line: 'A promise is undone without a sound — and a goblet is poured in the dark.' },
          {
            label: 'III · THE POISON',
            line: `${target} slips out, but a lamp is still lit. The spouse has seen — and the wine was already bitter. ${actor} does not rise from the bed.`,
          },
        ],
        ledger: ledger.length ? ledger : [{ label: 'THE HOUSE', value: 'POISONED' }],
      };
    }
    return {
      eyebrow: 'DOMUS CORVUS · THE CURTAINED ROOM',
      heading: 'THE UNLAWFUL BED',
      title: caught ? 'A Discovered Affair' : 'A Secret Affair',
      subtitle: `${actor} and ${target}`,
      primaryLabel: 'THE VOW',
      primaryValue: 'Broken in the dark',
      secondaryLabel: 'THE WITNESS',
      secondaryValue: caught ? 'The household knows' : 'No one — yet',
      phases: [
        { label: 'I · THE CURTAIN', line: 'The curtain is drawn. The household sleeps.' },
        { label: 'II · THE VOW BREAKS', line: 'A promise is undone without a sound.' },
        {
          label: 'III · THE SIN',
          line: caught
            ? `${target} slips out, but a lamp is still lit. The household saw — ${actor}'s name is entered in the Censor's ledger.`
            : hidden
              ? `${target} slips out before the lamps are lit. No one saw — and a child will be born in secret.`
              : `${target} slips out before the lamps are lit. No one saw.`,
        },
      ],
      ledger: ledger.length ? ledger : [{ label: 'THE RECORD', value: 'ONLY THE TWO OF YOU' }],
    };
  }

  const instrument = scene.detail || 'the rod';
  const backfired = scene.outcome === 'backfired';
  if (scene.outcome === 'struck') {
    // A real `brawlHouseholdMember` strike: the blow fell and the deed ledger
    // holds the brand. Never "kneels", never "HELD", never "Every ear is listening".
    const deed = scene.deed || 'a blow was struck';
    return {
      eyebrow: 'DOMUS CORVUS · THE HEAVY HAND',
      heading: 'HOUSEHOLD DISCIPLINE',
      title: 'The Blow Is Struck',
      subtitle: `${target} · ${role}`,
      primaryLabel: 'THE BLOW',
      primaryValue: instrument,
      secondaryLabel: 'THE HOUSE',
      secondaryValue: 'A blow was struck',
      phases: [
        { label: 'I · THE SUMMONS', line: `${target} is called to the atrium.` },
        { label: 'II · THE BLOW', line: 'The blow falls. The room goes silent.' },
        { label: 'III · THE MARK', line: `${target} is struck. The deed is entered in the ledger — ${deed}.` },
      ],
      ledger,
    };
  }

  if (scene.outcome === 'ordered') {
    // A real slave order (work harder / reduced rations) that changed the slave.
    return {
      eyebrow: 'DOMUS CORVUS · THE HOUSEHOLD LEDGER',
      heading: 'HOUSEHOLD DISCIPLINE',
      title: 'The Order Is Carried Out',
      subtitle: `${target} · ${role}`,
      primaryLabel: 'THE ORDER',
      primaryValue: instrument,
      secondaryLabel: 'THE HOUSE',
      secondaryValue: 'The order was carried out',
      phases: [
        { label: 'I · THE SUMMONS', line: `${target} is called to the atrium.` },
        { label: 'II · THE ORDER', line: 'The order is given. It is not a request.' },
        { label: 'III · THE PRICE', line: `${target} is put to it. The order is carried out, and the body pays the price.` },
      ],
      ledger,
    };
  }

  return {
    eyebrow: 'DOMUS CORVUS · THE ROD',
    heading: 'HOUSEHOLD DISCIPLINE',
    title: backfired ? 'The Lesson Backfires' : 'The Lesson',
    subtitle: `${target} · ${role}`,
    primaryLabel: 'THE ROD',
    primaryValue: instrument,
    secondaryLabel: 'THE HOUSE',
    secondaryValue: backfired ? 'The lesson did not hold' : 'Every ear is listening',
    phases: [
      { label: 'I · THE SUMMONS', line: `${target} is called to the atrium.` },
      { label: 'II · THE ROD', line: 'The rod answers. The room does not.' },
      {
        label: 'III · THE LESSON',
        line: backfired
          ? `The hand wavers. The discipline backfires — ${target} does not kneel.`
          : `${target} kneels. The lesson is entered in the ledger of the house.`,
      },
    ],
    ledger: ledger.length ? ledger : [{ label: 'THE HOUSE', value: 'WITNESSED' }],
  };
}

export interface AdulteryCeremonyInput {
  actorName: string;
  targetName: string;
  targetRole?: string;
  /** The engine's result message. `discovered` → caught; otherwise the affair stayed hidden. */
  message: string;
  ethicsDelta?: number;
  tyrannyDelta?: number;
  roll?: number;
  threshold?: number;
  chance?: number;
  /** Structured outcome from the preview/commit result; falls back to the message for old callers. */
  outcome?: 'caught' | 'hidden' | 'poisoned';
}

/** Build the adultery scene from the real `attemptAdultery` result message. */
export function ceremonyForAdultery(input: AdulteryCeremonyInput): DomusCeremonyScene {
  const { message, outcome, ...rest } = input;
  return {
    kind: 'adultery',
    ...rest,
    outcome: outcome ?? (/discovered/i.test(message) ? 'caught' : 'hidden'),
  };
}

export interface DisciplineCeremonyInput {
  actorName: string;
  targetName: string;
  targetRole?: string;
  detail?: string;
  /** The engine's result message. `backfired` → the lesson did not hold. */
  message?: string;
  ethicsDelta?: number;
  tyrannyDelta?: number;
  roll?: number;
  threshold?: number;
  chance?: number;
  outcome?: 'backfired' | 'held';
}

/** Build a discipline scene; an engine message containing `backfired` stages the failed lesson. */
export function ceremonyForDiscipline(input: DisciplineCeremonyInput): DomusCeremonyScene {
  const { message = '', outcome, ...rest } = input;
  return {
    kind: 'discipline',
    ...rest,
    // A no-roll act must never be labelled HELD. Only derive held/backfired when
    // a roll exists (old callers) or when the engine message explicitly says so.
    outcome:
      outcome ?? (/backfired/i.test(message) ? 'backfired' : typeof input.roll === 'number' ? 'held' : undefined),
  };
}

export interface StrikeCeremonyInput {
  actorName: string;
  targetName: string;
  targetRole?: string;
  detail?: string;
  /** The deed label the engine wrote to its deeds ledger for this blow. */
  deed?: string;
  /** The brand (epithet) the engine attached to that deed. */
  brand?: string;
  ethicsDelta?: number;
  tyrannyDelta?: number;
  effects?: DomusCeremonyLedgerRow[];
}

/**
 * Build the chamber for a real `brawlHouseholdMember` strike. The outcome is
 * explicit — a strike is never the `disciplineSpouse` held/backfired roll.
 */
export function ceremonyForStrike(input: StrikeCeremonyInput): DomusCeremonyScene {
  return { kind: 'discipline', ...input, outcome: 'struck' };
}

export interface SlaveOrderCeremonyInput {
  actorName: string;
  before: CampaignState;
  after: CampaignState;
  slaveId: string;
  mode: SlaveWorkMode;
}

/**
 * Build the chamber for an App `onDisciplineSlave` order. Returns null when the
 * engine changed nothing (work rate already 100, rations already reduced), for
 * a dead/unknown slave, or for the positive care modes — a no-op never announces.
 */
export function ceremonyForSlaveOrder(input: SlaveOrderCeremonyInput): DomusCeremonyScene | null {
  if (input.mode !== 'work_harder' && input.mode !== 'eat_less') return null;
  const before = input.before.slaves.find((s) => s.id === input.slaveId);
  const after = input.after.slaves.find((s) => s.id === input.slaveId);
  if (!before || !after || after.health <= 0) return null;
  if (before.workRate === after.workRate && before.rations === after.rations && before.health === after.health) {
    return null;
  }
  const effects: DomusCeremonyLedgerRow[] = [];
  const wrDelta = after.workRate - before.workRate;
  if (wrDelta !== 0) effects.push({ label: 'WORK RATE', value: `${wrDelta > 0 ? '+' : '−'}${Math.abs(wrDelta)}` });
  const hpDelta = after.health - before.health;
  if (hpDelta !== 0) effects.push({ label: 'HEALTH', value: `${hpDelta > 0 ? '+' : '−'}${Math.abs(hpDelta)}` });
  if (after.rations !== before.rations) {
    effects.push({ label: 'RATIONS', value: after.rations === 'reduced' ? 'REDUCED' : 'FULL' });
  }
  return {
    kind: 'discipline',
    actorName: input.actorName,
    targetName: after.name,
    targetRole: 'a slave of the house',
    detail: input.mode === 'work_harder' ? 'the lash — harder labour' : 'reduced rations',
    outcome: 'ordered',
    effects,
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
