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
 * most once per cycle. The bonus is booked immediately via
 * `addJungenDarkness`, and the ledger entry (`JungenViceDose`) records the rite,
 * the bonus, the cycle, and the side effects actually applied.
 */
import {
  addJungenDarkness,
  heirJungenDarkness,
  JUNGEN_DARKNESS_MAX,
} from './jungenEngine';
import { doseDependence } from './viceEngine';
import type { CampaignState, JungenMindRiteKind, JungenViceDose, SubstanceId } from './types';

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
  /** Darkness added to the Junge when the dose is given. */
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

/**
 * Dose one enrolled Junge with one of the three vices. Pure: the input
 * campaign is never mutated. Refusals return the campaign by reference with
 * `ok: false` and spend nothing.
 */
export function doseJungeVice(
  campaign: CampaignState,
  heirId: string,
  substanceId: string
): JungenDoseResult {
  const spec = specFor(substanceId);
  if (!spec) return { state: campaign, ok: false, message: 'Unknown substance.' };
  const id = substanceId as SubstanceId;

  const heir = campaign.dynasty.heirs.find((h) => h.id === heirId);
  if (!heir) return { state: campaign, ok: false, message: 'No such heir.' };
  if (!heir.jungen?.enrolled) {
    return { state: campaign, ok: false, message: `${heir.name} is not of the Jungen.` };
  }

  const cycle = Number.isFinite(campaign.cycle) ? Math.floor(campaign.cycle) : 0;
  const doses = Array.isArray(heir.jungen.viceDoses) ? heir.jungen.viceDoses : [];
  if (doses.some((d) => d && d.cycle === cycle)) {
    return { state: campaign, ok: false, message: `${heir.name} has already been dosed this cycle.` };
  }

  const vice = campaign.viceState;
  const item = vice?.substances?.[id];
  const stock = item && Number.isFinite(item.stock) && item.stock > 0 ? Math.floor(item.stock) : 0;
  if (!vice || !item || stock <= 0) {
    return { state: campaign, ok: false, message: `No ${spec.label} left in the stock.` };
  }

  // Dose cost = substance price × the Junge's current darkness / 20.
  const darknessBefore = heirJungenDarkness(heir);
  const price = Number.isFinite(item.price) ? item.price : 0;
  const cost = Math.max(0, Math.round((price * darknessBefore) / JUNGEN_DOSE_COST_DIVISOR));
  if (cost > 0 && campaign.dinarii < cost) {
    return { state: campaign, ok: false, message: `Not enough dinarii: ${spec.label} for ${heir.name} costs ${cost} DA.` };
  }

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

  const withDose: CampaignState = {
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

  // Book the darkness bonus through the engine's own clamp (0–JUNGEN_DARKNESS_MAX).
  const state = addJungenDarkness(withDose, heirId, spec.darkness);
  const darknessAfter = heirJungenDarkness(state.dynasty.heirs.find((h) => h.id === heirId));

  const effects: string[] = [`darkness ${darknessBefore} → ${darknessAfter}`];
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

/** How many doses of this substance the stock can still give (0 when none/corrupt). */
export function jungeViceStock(campaign: CampaignState, substanceId: SubstanceId): number {
  const stock = campaign.viceState?.substances?.[substanceId]?.stock;
  return Number.isFinite(stock) && (stock as number) > 0 ? Math.floor(stock as number) : 0;
}

/** The darkness ceiling a dose can reach (re-exported for the dosing tray). */
export { JUNGEN_DARKNESS_MAX };
