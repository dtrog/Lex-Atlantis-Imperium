/**
 * Wave 116 — pure view-model helpers for the Atlantis Jungen UI.
 *
 * The Concilium Umbrae panel, the Shadow Palette and the mission board read
 * everything they render from these functions: rite order and the next rite,
 * the graduation hint, dosing options and their cost, the gang and its
 * eligible brothers, the target-kind labels the strike engine emits (it has
 * no `detail` field), and the mission board's queue order / lock / resolutions.
 *
 * No React, no I/O, never mutates the campaign — the engines stay the only
 * writers. Every helper is covered by jungenBoardUi.test.ts.
 */
import type {
  CampaignState,
  DynastyHeir,
  JungenMindRiteKind,
  JungenMissionMethod,
  JungenMissionOffer,
  JungenMissionPerkId,
  JungenMissionResolutionRecord,
  SubstanceId,
} from './types';
import {
  JUNGEN_DARKNESS_RISE,
  JUNGEN_MAX_GANG,
  JUNGEN_RITE_ORDER,
  JUNGEN_TRAINING_CYCLES,
  heirJungenDarkness,
  jungenGraduationReady,
  sealedJungenRites,
} from './jungenEngine';
import { JUNGEN_DOSE_COST_DIVISOR, JUNGEN_DOSE_TABLE } from './jungenOperations';
import { finiteNumber, JUNGEN_MISSION_HEAT_COOL_PER_CYCLE } from './jungenMissionBoard';
import {
  expectedNet,
  heirJungenHeat,
  JUNGEN_MISSION_HEAT_MAX,
  JUNGEN_MISSION_METHODS,
  JUNGEN_MISSION_GROUNDWORK_CHANCE,
  JUNGEN_MISSION_GROUNDWORK_MAX,
  jungenMissionBid,
  jungenMissionBoardLock,
  jungenMissionCanServe,
  jungenMissionQueue,
  jungenMissionRewardLine,
  type JungenExpectedNet,
} from './jungenMissionBoard';

/* ── the Strike Palette target labels ─────────────────────────────────────── */

/**
 * The strike engine's target list has `kind` (citizen, beast, pet, heir,
 * spouse, psychiatrist) but no `detail`. The palette used to print
 * `name · undefined`; these labels restore the readable suffix.
 */
export const STRIKE_TARGET_KIND_LABELS: Record<string, string> = {
  citizen: 'Citizen',
  beast: 'Beast',
  pet: 'Pet',
  heir: 'Family',
  spouse: 'Consort',
  psychiatrist: 'Household',
};

export function strikeTargetKindLabel(kind: string | undefined | null): string {
  if (typeof kind === 'string' && STRIKE_TARGET_KIND_LABELS[kind]) return STRIKE_TARGET_KIND_LABELS[kind];
  return 'Citizen';
}

/** The suffix after "Name · " in the target select: explicit detail wins, else the kind label. */
export function strikeTargetDetail(target: { detail?: string; kind?: string } | undefined | null): string {
  const detail = typeof target?.detail === 'string' ? target.detail.trim() : '';
  if (detail) return detail;
  return strikeTargetKindLabel(target?.kind);
}

/* ── the four mind rites ──────────────────────────────────────────────────── */

export const JUNGEN_RITE_LABELS: Record<JungenMindRiteKind, string> = {
  zersetzung: 'Zersetzung',
  torture: 'Torture',
  interrogation: 'Interrogation',
  splicing: 'Splicing',
};

export interface JungenRiteStep {
  kind: JungenMindRiteKind;
  label: string;
  /** 1-based position in JUNGEN_RITE_ORDER. */
  order: number;
  /** Darkness added when this rite is sealed. */
  rise: number;
  sealed: boolean;
  /** The one rite the next button may seal (first unsealed, only before graduation). */
  next: boolean;
}

/** The four rites in their doctrinally fixed order, with sealed state and the next one. */
export function jungenRiteSteps(heir: DynastyHeir | undefined): JungenRiteStep[] {
  const sealed = new Set(sealedJungenRites(heir));
  const open = Boolean(heir?.jungen?.enrolled && !heir.jungen.graduated);
  const nextKind = open ? JUNGEN_RITE_ORDER.find((kind) => !sealed.has(kind)) ?? null : null;
  return JUNGEN_RITE_ORDER.map((kind, index) => ({
    kind,
    label: JUNGEN_RITE_LABELS[kind],
    order: index + 1,
    rise: JUNGEN_DARKNESS_RISE[kind],
    sealed: sealed.has(kind),
    next: kind === nextKind,
  }));
}

/** The one rite performJungenRite will accept next, or null when none is open. */
export function nextJungenRite(heir: DynastyHeir | undefined): JungenMindRiteKind | null {
  const step = jungenRiteSteps(heir).find((s) => s.next);
  return step ? step.kind : null;
}

/**
 * A one-line graduation hint for an enrolled, not-yet-graduated Junge: how
 * many rites and drills remain and which rite is next. Null once graduated
 * or for an heir who is not of the school.
 */
export function jungenGraduationHint(heir: DynastyHeir | undefined): string | null {
  const j = heir?.jungen;
  if (!heir || !j?.enrolled || j.graduated) return null;
  const steps = jungenRiteSteps(heir);
  const sealedCount = steps.filter((s) => s.sealed).length;
  const rawDrills = Number.isFinite(j.trainingCycles) ? Math.floor(j.trainingCycles as number) : 0;
  const drills = Math.max(0, Math.min(JUNGEN_TRAINING_CYCLES, rawDrills));
  if (jungenGraduationReady(heir)) {
    return 'All four rites are sealed and the four drills are done — ready for the Junge · Elite rank.';
  }
  const next = steps.find((s) => s.next);
  if (next) {
    const drillsLeft = Math.max(0, JUNGEN_TRAINING_CYCLES - drills);
    return (
      `Rites ${sealedCount}/${JUNGEN_RITE_ORDER.length} sealed · drills ${drills}/${JUNGEN_TRAINING_CYCLES}. ` +
      `Next rite: ${next.label} (darkness +${next.rise})${drillsLeft > 0 ? ` · ${drillsLeft} drill${drillsLeft === 1 ? '' : 's'} still to cross` : ' · all drills done'}.`
    );
  }
  return `All four rites are sealed — drills ${drills}/${JUNGEN_TRAINING_CYCLES}. Cross a cycle to finish the training.`;
}

/* ── vice dosing ──────────────────────────────────────────────────────────── */

export const JUNGEN_DOSE_ORDER: readonly SubstanceId[] = ['nectar', 'soma', 'dust'];

export interface JungenDoseOption {
  substance: SubstanceId;
  label: string;
  rite: JungenMindRiteKind;
  /** Darkness added (mirrors JUNGEN_DOSE_TABLE, shown on the button). */
  darkness: number;
  psyche: number;
  dependence: number;
  ethical?: number;
  stock: number;
  price: number;
  /** What doseJungeVice will charge now: round(price × darkness / 20). */
  cost: number;
  usedThisCycle: boolean;
  available: boolean;
  /** Why the button is disabled, or '' when the dose is available. */
  reason: string;
}

/**
 * The three-dose tray for one Junge, priced exactly as doseJungeVice prices
 * it. Returns [] when the heir does not exist.
 */
export function jungenDoseOptions(campaign: CampaignState, heirId: string): JungenDoseOption[] {
  const heir = campaign.dynasty?.heirs?.find((h) => h.id === heirId);
  if (!heir) return [];
  const j = heir.jungen;
  const cycle = Number.isFinite(campaign.cycle) ? Math.floor(campaign.cycle) : 0;
  const doses = Array.isArray(j?.viceDoses) ? j!.viceDoses : [];
  const used = doses.some((d) => d && d.cycle === cycle);
  const darknessBefore = heirJungenDarkness(heir);
  return JUNGEN_DOSE_ORDER.map((substance) => {
    const spec = JUNGEN_DOSE_TABLE[substance];
    const item = campaign.viceState?.substances?.[substance];
    const stock = item && Number.isFinite(item.stock) && item.stock > 0 ? Math.floor(item.stock) : 0;
    const price = item && Number.isFinite(item.price) ? item.price : 0;
    const cost = Math.max(0, Math.round((price * darknessBefore) / JUNGEN_DOSE_COST_DIVISOR));
    let reason = '';
    if (!j?.enrolled) reason = `${heir.name} is not of the Jungen.`;
    else if (used) reason = `${heir.name} has already been dosed this cycle.`;
    else if (stock <= 0) reason = `No ${spec.label} left in the stock.`;
    else if (cost > 0 && campaign.dinarii < cost) reason = `Not enough dinarii: ${spec.label} for ${heir.name} costs ${cost} DA.`;
    const option: JungenDoseOption = {
      substance,
      label: spec.label,
      rite: spec.rite,
      darkness: spec.darkness,
      psyche: spec.psyche,
      dependence: spec.dependence,
      stock,
      price,
      cost,
      usedThisCycle: used,
      available: reason === '',
      reason,
    };
    if (spec.ethical !== undefined) option.ethical = spec.ethical;
    return option;
  });
}

/* ── the gang ─────────────────────────────────────────────────────────────── */

export interface JungenGangView {
  members: { id: string; name: string; rank: string }[];
  /** Enrolled sons who are neither this Junge nor already in his gang. */
  eligible: { id: string; name: string }[];
  size: number;
  max: number;
  full: boolean;
}

/** The current gang (max four) and the brothers still eligible to join. */
export function jungenGangView(campaign: CampaignState, heirId: string): JungenGangView {
  const heirs = campaign.dynasty?.heirs ?? [];
  const heir = heirs.find((h) => h.id === heirId);
  const max = JUNGEN_MAX_GANG;
  if (!heir) return { members: [], eligible: [], size: 0, max, full: false };
  const rawGang: string[] = Array.isArray(heir.jungen?.gang) ? heir.jungen!.gang!.slice() : [];
  const unique = rawGang.filter((id, index) => typeof id === 'string' && rawGang.indexOf(id) === index);
  const members = unique.map((id) => {
    const h = heirs.find((x) => x.id === id);
    return {
      id,
      name: h?.name ?? id,
      rank: h?.jungen?.enrolled ? (h.jungen.graduated ? 'Junge · Elite' : 'Junge') : 'Not of the Jungen',
    };
  });
  const eligible = heirs
    .filter((h) => h.id !== heirId && Boolean(h.jungen?.enrolled) && !rawGang.includes(h.id))
    .map((h) => ({ id: h.id, name: h.name }));
  const size = rawGang.length;
  return { members, eligible, size, max, full: size >= max };
}

/* ── the mission board ────────────────────────────────────────────────────── */

export interface JungenBoardOfferView {
  offer: JungenMissionOffer;
  /** 1-based place in the patronage queue (the purse decides). */
  rank: number;
  /** The current bid including any house sweetener. */
  bid: number;
  /** The expected net of each method row for the panel (printed per method). */
  expectedNet: JungenExpectedNet[];
  /** Wave 197 — groundwork actions laid around each target this cycle (targetId → count). */
  groundwork: Record<string, number>;
  leading: boolean;
  resolved: boolean;
  resolution?: JungenMissionResolutionRecord;
  canServe: boolean;
  serveReason: string;
  /** DA needed to jump the leader; 0 for the leader itself. */
  shortfall: number;
  rewardLine: string;
}

export interface JungenBoardView {
  lock: { ok: boolean; reason: string };
  /** The Junge's current heat; the board locks at JUNGEN_MISSION_HEAT_LOCK. */
  heat: number;
  /** Queue order, highest bid first. Empty until the Junge has earned Elite. */
  offers: JungenBoardOfferView[];
  leaderId: string | null;
  /** True when this cycle's board has been written to the save (ensureJungenMissionBoard). */
  boardDrawn: boolean;
  resolvedCount: number;
  total: number;
  perks: JungenMissionPerkId[];
  resolutions: JungenMissionResolutionRecord[];
}

/**
 * Everything the mission-board panel needs, computed from the engine's own
 * readers. When the board is locked (not Elite) it returns no offers and the
 * lock reason; the UI renders that reason instead of the queue.
 */
export function jungenBoardView(campaign: CampaignState, jungeId: string): JungenBoardView {
  const lock = jungenMissionBoardLock(campaign, jungeId);
  const heir = campaign.dynasty?.heirs?.find((h) => h.id === jungeId);
  const queue = lock.ok ? jungenMissionQueue(campaign, jungeId) : [];
  const cycle = Number.isFinite(campaign.cycle) ? Math.floor(campaign.cycle) : 0;
  const board = heir?.jungen?.missionBoard;
  const current = Boolean(board && board.cycle === cycle);
  const resolutions: JungenMissionResolutionRecord[] =
    current && Array.isArray(board?.resolutions) ? board!.resolutions! : [];
  const perks: JungenMissionPerkId[] = current && Array.isArray(board?.perks) ? board!.perks! : [];
  const leaderBid = queue.length > 0 ? jungenMissionBid(queue[0]) : 0;
  const offers: JungenBoardOfferView[] = queue.map((offer, index) => {
    const rank = index + 1;
    const bid = jungenMissionBid(offer);
    const leading = index === 0;
    const resolution = resolutions.find((r) => r && r.missionId === offer.id);
    const served = jungenMissionCanServe(campaign, jungeId, offer.id);
    const darkness = heir ? heirJungenDarkness(heir) : 0;
    const heat = heir ? heirJungenHeat(heir) : 0;
    const groundwork: Record<string, number> = current && board?.groundwork ? board.groundwork : {};
    const view: JungenBoardOfferView = {
      offer,
      rank,
      bid,
      leading,
      resolved: Boolean(resolution),
      canServe: served.ok,
      serveReason: served.reason,
      shortfall: leading ? 0 : Math.max(1, leaderBid - bid + 1),
      rewardLine: jungenMissionRewardLine(offer.reward),
      groundwork,
      expectedNet: offer.targets.flatMap((target) =>
        JUNGEN_MISSION_METHODS.map((method) =>
          expectedNet(offer, target, method, {
            darkness,
            heat,
            extraChance:
              Math.max(0, Math.min(JUNGEN_MISSION_GROUNDWORK_MAX, finiteNumber(groundwork[target.id]))) *
              JUNGEN_MISSION_GROUNDWORK_CHANCE,
          })
        )
      ),
    };
    if (resolution) view.resolution = resolution;
    return view;
  });
  return {
    lock,
    heat: heirJungenHeat(heir),
    offers,
    leaderId: queue.length > 0 ? queue[0].id : null,
    boardDrawn: Boolean(current && Array.isArray(board?.offers) && board!.offers!.length > 0),
    resolvedCount: resolutions.length,
    total: queue.length,
    perks,
    resolutions,
  };
}

/** The starting method map for an offer: every target opens on 'talk' (Zersetzung). */
export function defaultJungenMissionMethods(offer: JungenMissionOffer): Record<string, JungenMissionMethod> {
  const methods: Record<string, JungenMissionMethod> = {};
  for (const target of Array.isArray(offer?.targets) ? offer.targets : []) {
    if (target && typeof target.id === 'string') methods[target.id] = 'talk';
  }
  return methods;
}
