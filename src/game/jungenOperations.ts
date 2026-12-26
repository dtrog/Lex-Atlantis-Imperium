/**
 * Wave 110 — The Atlantis Jungen: vice dosing (lane B).
 *
 * "Vice as a weapon and a tool" (doctrine/atlantis-jungen.md §Vice as a weapon and
 * a tool): the three existing vices each sharpen one rite of the mind.
 *
 *   - Nectar → the next Zersetzung dialogue: +6 darkness, −4 psyche, +12 dependence
 *   - Soma   → the next interrogation:      +4 darkness, −2 psyche
 *   - Dust   → the next torture act:        +8 darkness, −8 psyche, −10 ethical debt
 *
 * Splicing takes no dose, and no fourth substance exists (morphia was dropped).
 * The dose cost is the substance's price × the Junge's current darkness / 20,
 * paid in dinarii; one dose of stock is consumed and the Junge may be dosed at
 * most once per cycle.
 *
 * Wave 118 — the Chemist's dose is pending. `doseJungeVice` only writes the
 * ledger entry (`JungenViceDose`, no `consumedCycle`) and books the substance's
 * side effects; the darkness bonus is booked by `consumeJungenViceDose` when
 * the named rite is spent, stamping that cycle into `consumedCycle`. Buying a
 * dose for a rite already sealed, or for a rite that already has a pending dose,
 * is refused so no dinarii buy darkness nothing can spend. Wave 127: the tray
 * answers to no office — the Chemist's shop sells the substance, but the player
 * does not have to hold that office to dose a son.
 */
import {
  addJungenDarkness,
  heirJungenDarkness,
  JUNGEN_DARKNESS_MAX,
  sealedJungenRites,
} from './jungenEngine';
import { doseDependence } from './viceEngine';
import type {
  CampaignState,
  DynastyHeir,
  JungenMindRiteKind,
  JungenViceDose,
  SubstanceId,
  SubstanceState,
  ViceState,
} from './types';

/** The dose cost divisor: price × current darkness / 20. */
export const JUNGEN_DOSE_COST_DIVISOR = 20;
/** Ethical debt is capped at the same ceiling the curse and civic engines use. */
const ETHICAL_DEBT_MAX = 30;
/** A missing psyche on a legacy save reads as whole, like the healing engines do. */
const PSYCHE_DEFAULT = 100;
/**
 * One row of the dosing table. Deltas are signed: `psyche` and `ethical` are
 * negative when they hurt, `dependence` and `darkness` are gains. `ethical` is
 * absent for substances that leave the alignment ledger untouched.
 */
export interface JungenDoseSpec {
  label: string;
  /** The mind rite this substance sharpens (and the dose's `mission`). */
  rite: JungenMindRiteKind;
  /** Darkness added to the Junge when the dose's rite is spent. */
  darkness: number;
  /** Psyche delta applied to the Junge. */
  psyche: number;
  /** Dependence (drugAddiction) delta applied to the Junge. */
  dependence: number;
  /** Ethical-debt delta applied to the campaign alignment (dust only). */
  ethical?: number;
}

export const JUNGEN_DOSE_TABLE: Record<SubstanceId, JungenDoseSpec> = {
  nectar: { label: 'Nectar', rite: 'zersetzung', darkness: 6, psyche: -4, dependence: 12 },
  soma: { label: 'Soma', rite: 'interrogation', darkness: 4, psyche: -2, dependence: 0 },
  dust: { label: 'Dust', rite: 'torture', darkness: 8, psyche: -8, dependence: 0, ethical: -10 },
};

export interface JungenDoseResult {
  state: CampaignState;
  ok: boolean;
  message: string;
}

function clampInt(value: number, lo: number, hi: number): number {
  const v = typeof value === 'number' && Number.isFinite(value) ? Math.round(value) : lo;
  return Math.max(lo, Math.min(hi, v));
}

function specFor(substanceId: string): JungenDoseSpec | null {
  if (typeof substanceId !== 'string') return null;
  if (!Object.prototype.hasOwnProperty.call(JUNGEN_DOSE_TABLE, substanceId)) return null;
  return JUNGEN_DOSE_TABLE[substanceId as SubstanceId];
}

/** A dose is pending until the cycle its named rite was spent is stamped on it. */
function isPendingDose(dose: JungenViceDose | null | undefined): boolean {
  if (!dose) return false;
  return !(typeof dose.consumedCycle === 'number' && Number.isFinite(dose.consumedCycle));
}

/**
 * The first dose still waiting for its rite: all of them when `kind` is omitted,
 * or the one that sharpens `kind`. Undefined when nothing is pending.
 */
export function pendingJungeDose(
  heir: DynastyHeir | undefined,
  kind?: JungenMindRiteKind
): JungenViceDose | undefined {
  if (!heir?.jungen?.enrolled) return undefined;
  const doses = Array.isArray(heir.jungen.viceDoses) ? heir.jungen.viceDoses : [];
  return doses.find((d) => d && (kind === undefined || d.mission === kind) && isPendingDose(d));
}

interface JungenDoseContext {
  spec: JungenDoseSpec;
  id: SubstanceId;
  heir: DynastyHeir;
  cycle: number;
  doses: JungenViceDose[];
  vice: ViceState;
  item: SubstanceState;
  stock: number;
  darknessBefore: number;
  cost: number;
}

type JungenDoseCheck = { ok: false; refusal: string } | { ok: true; context: JungenDoseContext };

/** The one place a dose is allowed or refused: `jungeDoseRefusal` and `doseJungeVice` share it. */
function checkJungeDose(campaign: CampaignState, heirId: string, substanceId: string): JungenDoseCheck {
  const spec = specFor(substanceId);
  if (!spec) return { ok: false, refusal: 'Unknown substance.' };
  const id = substanceId as SubstanceId;

  const heir = campaign.dynasty.heirs.find((h) => h.id === heirId);
  if (!heir) return { ok: false, refusal: 'No such heir.' };
  if (!heir.jungen?.enrolled) {
    return { ok: false, refusal: `${heir.name} is not of the Jungen.` };
  }

  const cycle = Number.isFinite(campaign.cycle) ? Math.floor(campaign.cycle) : 0;
  const doses = Array.isArray(heir.jungen.viceDoses) ? heir.jungen.viceDoses : [];
  if (doses.some((d) => d && d.cycle === cycle)) {
    return { ok: false, refusal: `${heir.name} has already been dosed this cycle.` };
  }
  // A dose is only spent by its named rite (types.ts JungenViceDose.consumedCycle): a
  // graduate has no rite left (performJungenRite refuses him), a sealed rite cannot
  // spend it, and one pending dose per rite is enough.
  if (heir.jungen.graduated) {
    return { ok: false, refusal: `${heir.name} has graduated — no rite remains to spend a dose on.` };
  }
  if (sealedJungenRites(heir).includes(spec.rite)) {
    return { ok: false, refusal: `${heir.name} has already sealed the ${spec.rite} rite.` };
  }
  if (doses.some((d) => d && d.mission === spec.rite && isPendingDose(d))) {
    return { ok: false, refusal: `${heir.name} already has a pending dose for the ${spec.rite} rite.` };
  }

  const vice = campaign.viceState;
  const item = vice?.substances?.[id];
  const stock = item && Number.isFinite(item.stock) && item.stock > 0 ? Math.floor(item.stock) : 0;
  if (!vice || !item || stock <= 0) {
    return { ok: false, refusal: `No ${spec.label} left in the stock.` };
  }

  // Dose cost = substance price × the Junge's current darkness / 20.
  const darknessBefore = heirJungenDarkness(heir);
  const price = Number.isFinite(item.price) ? item.price : 0;
  const cost = Math.max(0, Math.round((price * darknessBefore) / JUNGEN_DOSE_COST_DIVISOR));
  if (cost > 0 && campaign.dinarii < cost) {
    return { ok: false, refusal: `Not enough dinarii: ${spec.label} for ${heir.name} costs ${cost} DA.` };
  }

  return { ok: true, context: { spec, id, heir, cycle, doses, vice, item, stock, darknessBefore, cost } };
}

/**
 * The refusal `doseJungeVice` would give right now, or '' when it would accept the
 * dose. The dosing tray can show this text without trying the dose.
 */
export function jungeDoseRefusal(campaign: CampaignState, heirId: string, substanceId: string): string {
  const check = checkJungeDose(campaign, heirId, substanceId);
  return check.ok ? '' : check.refusal;
}

/**
 * Dose one enrolled Junge with one of the three vices. Pure: the input campaign
 * is never mutated. Refusals return the campaign by reference with `ok: false` and
 * spend nothing. The dose is written pending (no `consumedCycle`) and the darkness
 * bonus is NOT booked here — `consumeJungenViceDose` books it when the named rite
 * is spent. Side effects (stock, dinarii, psyche, dependence, ethical debt) land
 * now.
 */
export function doseJungeVice(
  campaign: CampaignState,
  heirId: string,
  substanceId: string
): JungenDoseResult {
  const check = checkJungeDose(campaign, heirId, substanceId);
  if (!check.ok) return { state: campaign, ok: false, message: check.refusal };
  const { spec, id, heir, cycle, doses, vice, item, stock, darknessBefore, cost } = check.context;

  const psycheBefore = clampInt(heir.psyche ?? PSYCHE_DEFAULT, 0, 100);
  const psycheAfter = clampInt(psycheBefore + spec.psyche, 0, 100);
  const dependenceBefore = Number.isFinite(heir.drugAddiction) ? (heir.drugAddiction as number) : 0;
  const dependenceAfter = doseDependence(dependenceBefore, spec.dependence);
  const dependenceDelta = dependenceAfter - dependenceBefore;
  const ethicalBefore = clampInt(campaign.alignment?.ethicalDebt ?? 0, 0, ETHICAL_DEBT_MAX);
  const ethicalAfter = clampInt(ethicalBefore + (spec.ethical ?? 0), 0, ETHICAL_DEBT_MAX);
  const ethicalDelta = ethicalAfter - ethicalBefore;

  const entry: JungenViceDose = {
    substance: id,
    mission: spec.rite,
    bonus: spec.darkness,
    cycle,
    psycheDelta: psycheAfter - psycheBefore,
    ...(dependenceDelta !== 0 ? { dependenceDelta } : {}),
    ...(ethicalDelta !== 0 ? { ethicalDelta } : {}),
  };

  const state: CampaignState = {
    ...campaign,
    dinarii: campaign.dinarii - cost,
    ...(ethicalDelta !== 0
      ? {
          alignment: {
            ...(campaign.alignment ?? { tyranny: 0, shadow: 0, symbiosis: 0, ethicalDebt: 0 }),
            ethicalDebt: ethicalAfter,
          },
        }
      : {}),
    viceState: {
      ...vice,
      substances: {
        ...vice.substances,
        [id]: { ...item, stock: stock - 1 },
      },
    },
    dynasty: {
      ...campaign.dynasty,
      heirs: campaign.dynasty.heirs.map((h) =>
        h.id === heirId
          ? {
              ...h,
              psyche: psycheAfter,
              drugAddiction: dependenceAfter,
              jungen: { ...h.jungen!, viceDoses: [...doses, entry] },
            }
          : h
      ),
    },
  };

  const effects: string[] = [`darkness +${spec.darkness} pending the ${spec.rite} rite (still ${darknessBefore})`];
  if (entry.psycheDelta) effects.push(`psyche ${psycheBefore} → ${psycheAfter}`);
  if (dependenceDelta) effects.push(`dependence +${dependenceDelta}`);
  if (ethicalDelta) effects.push(`ethical debt ${ethicalBefore} → ${ethicalAfter}`);
  if (cost > 0) effects.push(`${cost} DA`);
  return {
    state,
    ok: true,
    message: `${heir.name} takes ${spec.label} for his next ${spec.rite}: ${effects.join(', ')}.`,
  };
}

export interface JungenDoseConsumption {
  state: CampaignState;
  /** True only when a pending dose was found, stamped with this cycle, and booked. */
  consumed: boolean;
  /** The substance of the dose consumed, when one was. */
  substance?: JungenViceDose['substance'];
  /** The darkness bonus the dose carried (0 when none was consumed). */
  bonus: number;
  darknessBefore: number;
  darknessAfter: number;
}

/**
 * Spend the pending dose that sharpens `kind`: stamp `consumedCycle` with the
 * current cycle and book the dose's darkness bonus through the engine's own clamp
 * (0–JUNGEN_DARKNESS_MAX). Called when the named rite resolves; idempotent — a
 * second call finds no pending dose for that kind and returns the campaign by
 * reference. A pending dose for another rite is left untouched. Pure.
 */
export function consumeJungenViceDose(
  campaign: CampaignState,
  heirId: string,
  kind: JungenMindRiteKind
): JungenDoseConsumption {
  const heir = campaign.dynasty.heirs.find((h) => h.id === heirId);
  const darknessBefore = heirJungenDarkness(heir);
  const untouched: JungenDoseConsumption = {
    state: campaign,
    consumed: false,
    bonus: 0,
    darknessBefore,
    darknessAfter: darknessBefore,
  };
  if (!heir?.jungen?.enrolled) return untouched;
  const doses = Array.isArray(heir.jungen.viceDoses) ? heir.jungen.viceDoses : [];
  const index = doses.findIndex((d) => d && d.mission === kind && isPendingDose(d));
  if (index < 0) return untouched;
  const dose = doses[index];
  const cycle = Number.isFinite(campaign.cycle) ? Math.max(0, Math.floor(campaign.cycle)) : 0;

  const stamped: CampaignState = {
    ...campaign,
    dynasty: {
      ...campaign.dynasty,
      heirs: campaign.dynasty.heirs.map((h) =>
        h.id === heirId
          ? {
              ...h,
              jungen: {
                ...h.jungen!,
                viceDoses: doses.map((d, i) => (i === index ? { ...d, consumedCycle: cycle } : d)),
              },
            }
          : h
      ),
    },
  };
  // The bonus lands now, once, through the engine's own clamp (0–JUNGEN_DARKNESS_MAX).
  const state = addJungenDarkness(stamped, heirId, dose.bonus);
  const darknessAfter = heirJungenDarkness(state.dynasty.heirs.find((h) => h.id === heirId));
  return { state, consumed: true, substance: dose.substance, bonus: dose.bonus, darknessBefore, darknessAfter };
}

/** How many doses of this substance the stock can still give (0 when none/corrupt). */
export function jungeViceStock(campaign: CampaignState, substanceId: SubstanceId): number {
  const stock = campaign.viceState?.substances?.[substanceId]?.stock;
  return Number.isFinite(stock) && (stock as number) > 0 ? Math.floor(stock as number) : 0;
}

/** The darkness ceiling a dose can reach (re-exported for the dosing tray). */
export { JUNGEN_DARKNESS_MAX };
