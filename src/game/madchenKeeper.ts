/**
 * Wave 103 (Lane E, E6) — the keeper / full-time psychiatrist.
 *
 * The Atlantis Mädchen is a weapon raised on bloodlust, and a weapon left
 * unattended turns on the household that forged it. A keeper is a staffed,
 * funded post on one enrolled Mädchen: `madchen.keeper = { staffed, quality,
 * cycles }`. The stipend is charged every cycle at a quality-scaled rate.
 *
 * A quality ≥ 3 keeper is a **full-time psychiatrist**: each funded cycle she
 * drains 10 bloodlust and suppresses the outburst roll. A lesser (or absent,
 * or unfunded) keeper fails once the girl is Berserk (bloodlust ≥ 95) or
 * notorious (notoriety ≥ 75), and she has exactly one outburst that cycle:
 *   citizen (75–84 notoriety)  → a random citizen attacked: +suspicion, deed
 *   authority (85–94, or Berserk 95–98) → office-holder / Regulator harassed:
 *                                           +heat, −imperial stability
 *   sibling (≥95 notoriety, or Berserk ≥99) → a sibling assaulted: dynasty
 *                                           fear, −dynasty standing, possible injury
 *
 * "Dynasty fear" writes Lane B's shared `dynasty.fear` (0–100, legacy 0). There
 * is no `dynasty.standing` field on the campaign, so "−dynasty standing" is
 * carried on `imperialSuspicion` (the throne's standing read of the house).
 * "−stability" is the polity's stability ledger `campaign.dominance` (0–100%),
 * the same axis Lane B's reprisal raid uses. The authority tier writes
 * `dominance` and her `madchen.heat`, the citizen tier writes
 * `imperialSuspicion` and the deed ledger. All pure; never mutates input.
 */
import type { ArenaWound, CampaignState, DynastyHeir, MadchenKeeper } from './types';
import { recordDeed } from './deedsEngine';
import { ARENA_WOUND_MAX_ACTIVE, activeArenaWounds, arenaWoundKey, getArenaWound } from './arenaWounds';
import { keeperStandingLabel, type KeeperStanding } from './officePractices';

export const MADCHEN_KEEPER_MAX_QUALITY = 5;
/** Quality 3+ is a full-time psychiatrist (drain + suppression). */
export const MADCHEN_KEEPER_FULL_TIME_QUALITY = 3;
/** Bloodlust drained per funded full-time cycle. */
export const MADCHEN_KEEPER_BLOODLUST_DRAIN = 10;
/** The Berserk threshold (mirrors MADCHEN_BLOODLUST_TIERS' berserk min). */
export const MADCHEN_KEEPER_BERSERK = 95;
/** Notoriety at which a failing keeper loses control of the household. */
export const MADCHEN_KEEPER_NOTORIETY_RISK = 75;

/** DA/cycle stipend by keeper quality (index 0..5). */
export const MADCHEN_KEEPER_COST_BY_QUALITY: readonly number[] = [0, 6, 14, 26, 40, 60];

/** Notoriety escalation steps for the outburst tier. */
export const MADCHEN_KEEPER_AUTHORITY_NOTORIETY = 85;
export const MADCHEN_KEEPER_SIBLING_NOTORIETY = 95;
/** Bloodlust (within Berserk) at which the outburst escalates to the sibling. */
export const MADCHEN_KEEPER_SIBLING_BLOODLUST = 99;

/** Outburst consequences (existing campaign ledgers — see file header). */
export const MADCHEN_KEEPER_CITIZEN_SUSPICION = 8;
export const MADCHEN_KEEPER_AUTHORITY_HEAT = 12;
export const MADCHEN_KEEPER_AUTHORITY_STABILITY_LOSS = 6;
export const MADCHEN_KEEPER_SIBLING_FEAR = 8;
export const MADCHEN_KEEPER_SIBLING_STANDING_LOSS = 6;
/** A sibling is left visibly hurt on a roll under this fraction. */
export const MADCHEN_KEEPER_SIBLING_INJURY_ROLL = 0.5;

export type KeeperOutburstTierId = 'citizen' | 'authority' | 'sibling';
/** Numeric escalation ladder: 0 none, 1 citizen, 2 authority, 3 sibling. */
export const KEEPER_OUTBURST_TIER_NAMES: readonly (KeeperOutburstTierId | null)[] = [
  null,
  'citizen',
  'authority',
  'sibling',
];

const BLOODLUST_TIER_MINS: readonly number[] = [0, 25, 50, 75, 95];

const CITIZEN_VICTIMS: readonly string[] = [
  'a fishmonger of the Subura',
  'a fuller from the Cloaca quarter',
  'a potter of the Potters\u2019 Row',
  'a baker on the Forum steps',
  'a wine-seller by the Aqua Virgo',
  'a scribe leaving the Basilica',
];

const AUTHORITY_OFFICE_TITLES: Record<string, string> = {
  eugenicist: 'the Eugenicist',
  chemist: 'the Chemist',
  psychiatrist: 'the Psychiatrist',
  executioner: 'the Executioner',
  libitinarius: 'the Libitinarius',
};

function clamp(n: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, Number.isFinite(n) ? n : 0));
}

function finiteOr(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

export function hashUnit(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967296;
}

/* -------------------------------------------------------------------------- */
/* Assignment, normalization and costs                                         */
/* -------------------------------------------------------------------------- */

/**
 * Tolerate legacy / corrupt saves: a missing keeper stays `undefined`; a
 * present one is clamped into `{ staffed, quality 0..5, cycles ≥ 0 }`.
 */
export function normalizeMadchenKeeper(value: unknown): MadchenKeeper | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const raw = value as { staffed?: unknown; quality?: unknown; cycles?: unknown };
  const quality = clamp(Math.round(finiteOr(raw.quality, 0)), 0, MADCHEN_KEEPER_MAX_QUALITY);
  const cycles = Math.max(0, Math.floor(finiteOr(raw.cycles, 0)));
  return { staffed: raw.staffed === true, quality, cycles };
}

export function madchenKeeperOf(heir: Pick<DynastyHeir, 'madchen'> | undefined): MadchenKeeper | undefined {
  return normalizeMadchenKeeper(heir?.madchen?.keeper);
}

/** Quality-scaled DA/cycle stipend. Non-finite or out-of-range quality clamps. */
export function keeperCycleCost(quality: unknown): number {
  const q = clamp(Math.round(finiteOr(quality, 0)), 0, MADCHEN_KEEPER_MAX_QUALITY);
  return MADCHEN_KEEPER_COST_BY_QUALITY[q] ?? 0;
}

/** Is the keeper a staffed full-time psychiatrist (quality ≥ 3)? Ignores funding. */
export function keeperIsFullTime(heirOrKeeper: Pick<DynastyHeir, 'madchen'> | MadchenKeeper | undefined): boolean {
  const keeper =
    heirOrKeeper && typeof heirOrKeeper === 'object' && 'madchen' in heirOrKeeper
      ? madchenKeeperOf(heirOrKeeper as Pick<DynastyHeir, 'madchen'>)
      : normalizeMadchenKeeper(heirOrKeeper);
  return Boolean(keeper?.staffed && keeper.quality >= MADCHEN_KEEPER_FULL_TIME_QUALITY);
}

export interface KeeperAssignmentResult {
  state: CampaignState;
  ok: boolean;
  message: string;
}

/**
 * Staff, re-grade or (with `staffed: false`) discharge the keeper of an
 * enrolled Mädchen. No coin changes hands here — the stipend is charged each
 * cycle by `stepMadchenKeeper`. `cycles` resets only when the post goes from
 * empty to staffed. Non-enrolled heirs have no post to fill.
 */
export function setMadchenKeeper(
  campaign: CampaignState,
  heirId: string,
  assignment: { staffed?: boolean; quality?: number }
): KeeperAssignmentResult {
  const heir = campaign.dynasty.heirs.find((h) => h.id === heirId);
  if (!heir) return { state: campaign, ok: false, message: 'No such heir.' };
  if (!heir.madchen?.enrolled) {
    return { state: campaign, ok: false, message: `${heir.name} is not of the Mädchen; there is no keeper post to fill.` };
  }
  const current = madchenKeeperOf(heir);
  const staffed = assignment.staffed ?? current?.staffed ?? true;
  const quality = clamp(
    Math.round(finiteOr(assignment.quality, current?.quality ?? 0)),
    0,
    MADCHEN_KEEPER_MAX_QUALITY
  );
  const cycles = staffed && current?.staffed ? current.cycles : 0;
  const keeper: MadchenKeeper = { staffed, quality, cycles };
  const cost = staffed ? keeperCycleCost(quality) : 0;
  const state: CampaignState = {
    ...campaign,
    dynasty: {
      ...campaign.dynasty,
      heirs: campaign.dynasty.heirs.map((h) =>
        h.id === heirId ? { ...h, madchen: { ...h.madchen!, keeper } } : h
      ),
    },
    markusBriefing: staffed
      ? quality >= MADCHEN_KEEPER_FULL_TIME_QUALITY
        ? `${heir.name} is placed under a full-time psychiatrist (quality ${quality}/5) at ${cost} DA a cycle. The bloodlust will be bled out of her, one cycle at a time.`
        : `${heir.name} is given an attending keeper (quality ${quality}/5) at ${cost} DA a cycle. It may not be enough.`
      : `${heir.name}'s keeper is dismissed. No one attends the Mädchen now.`,
  };
  return { state, ok: true, message: state.markusBriefing };
}

/** Convenience: staff a keeper at the given quality (0–5). */
export function staffMadchenKeeper(
  campaign: CampaignState,
  heirId: string,
  quality: number
): KeeperAssignmentResult {
  return setMadchenKeeper(campaign, heirId, { staffed: true, quality });
}

/** Convenience: discharge the keeper, keeping the recorded quality. */
export function dismissMadchenKeeper(campaign: CampaignState, heirId: string): KeeperAssignmentResult {
  const heir = campaign.dynasty.heirs.find((h) => h.id === heirId);
  const current = madchenKeeperOf(heir);
  return setMadchenKeeper(campaign, heirId, { staffed: false, quality: current?.quality ?? 0 });
}

/* -------------------------------------------------------------------------- */
/* Risk, failing and suppression                                              */
/* -------------------------------------------------------------------------- */

/** Lane B's `madchen.notoriety` (0–100) read tolerantly — absent on legacy saves. */
export function madchenNotorietyOf(heir: Pick<DynastyHeir, 'madchen'> | undefined): number {
  const raw = (heir?.madchen as { notoriety?: unknown } | undefined)?.notoriety;
  return clamp(finiteOr(raw, 0), 0, 100);
}

function bloodlustOf(heir: Pick<DynastyHeir, 'madchen'> | undefined): number {
  return clamp(finiteOr(heir?.madchen?.bloodlust, 0), 0, 100);
}

/** Index into MADCHEN_BLOODLUST_TIERS (cold 0, hungry 1, thirsting 2, ravenous 3, berserk 4). */
export function keeperBloodlustTierIndex(bloodlust: number): number {
  const value = clamp(finiteOr(bloodlust, 0), 0, 100);
  let index = 0;
  for (let i = 0; i < BLOODLUST_TIER_MINS.length; i += 1) if (value >= BLOODLUST_TIER_MINS[i]) index = i;
  return index;
}

/** Notoriety escalation ladder: 0 below 75, 1 at 75, 2 at 85, 3 at 95. */
export function keeperNotorietyTier(notoriety: number): number {
  const value = clamp(finiteOr(notoriety, 0), 0, 100);
  if (value >= MADCHEN_KEEPER_SIBLING_NOTORIETY) return 3;
  if (value >= MADCHEN_KEEPER_AUTHORITY_NOTORIETY) return 2;
  if (value >= MADCHEN_KEEPER_NOTORIETY_RISK) return 1;
  return 0;
}

/**
 * Outburst tier for her current state: 0 = no risk, 1 = citizen, 2 = authority
 * figure, 3 = sibling. The gate is Berserk (bloodlust ≥ 95) OR notoriety ≥ 75.
 * Notoriety escalates 75/85/95; bloodlust escalates at Berserk (95) and again
 * at 99; the higher of the two ladders wins.
 */
export function keeperOutburstTier(bloodlust: number, notoriety: number): 0 | 1 | 2 | 3 {
  const blood = clamp(finiteOr(bloodlust, 0), 0, 100);
  const noto = clamp(finiteOr(notoriety, 0), 0, 100);
  const berserkTier = blood >= MADCHEN_KEEPER_SIBLING_BLOODLUST ? 3 : blood >= MADCHEN_KEEPER_BERSERK ? 2 : 0;
  return Math.max(keeperNotorietyTier(noto), berserkTier) as 0 | 1 | 2 | 3;
}

/**
 * Minimum keeper quality that keeps her contained: her bloodlust tier index
 * (0–4), raised by the notoriety tier (0–3) so a notorious girl is never left
 * to a quality-0 attendant. A staffed quality ≥ 3 keeper is a full-time
 * psychiatrist and always clears this bar.
 */
export function madchenKeeperRequiredQuality(bloodlust: number, notoriety: number): number {
  return Math.max(keeperBloodlustTierIndex(bloodlust), keeperNotorietyTier(notoriety));
}

/** A staffed, funded full-time psychiatrist: drains bloodlust and suppresses the roll. */
export function madchenKeeperSuppressing(campaign: CampaignState, heir: DynastyHeir): boolean {
  const keeper = madchenKeeperOf(heir);
  if (!keeper?.staffed || keeper.quality < MADCHEN_KEEPER_FULL_TIME_QUALITY) return false;
  return campaign.dinarii >= keeperCycleCost(keeper.quality);
}

/**
 * Is her keeper failing? True when the post is empty, when the stipend cannot
 * be paid from the current purse, or when her keeper's quality is below her
 * bloodlust/notoriety tier index (a staffed quality ≥ 3 keeper never fails).
 */
export function madchenKeeperFailing(
  campaign: CampaignState,
  heirOrId: DynastyHeir | string
): boolean {
  const heir = typeof heirOrId === 'string' ? campaign.dynasty.heirs.find((h) => h.id === heirOrId) : heirOrId;
  if (!heir?.madchen?.enrolled) return false;
  const keeper = madchenKeeperOf(heir);
  if (!keeper || !keeper.staffed) return true;
  if (campaign.dinarii < keeperCycleCost(keeper.quality)) return true;
  if (keeper.quality >= MADCHEN_KEEPER_FULL_TIME_QUALITY) return false;
  return keeper.quality < madchenKeeperRequiredQuality(bloodlustOf(heir), madchenNotorietyOf(heir));
}

/** Alias kept short for gates that read "her keeper is failing". */
export const keeperFailing = madchenKeeperFailing;

/** The ward-board standing of her keeper post right now. */
export function madchenKeeperStanding(campaign: CampaignState, heir: DynastyHeir): KeeperStanding {
  const keeper = madchenKeeperOf(heir);
  if (!keeper) return 'none';
  if (!keeper.staffed) return 'lapsed';
  if (campaign.dinarii < keeperCycleCost(keeper.quality)) return 'unfunded';
  return keeper.quality >= MADCHEN_KEEPER_FULL_TIME_QUALITY ? 'full_time' : 'attending';
}

/** The one-line keeper entry the asylum board prints under her name. */
export function madchenKeeperLine(campaign: CampaignState, heir: DynastyHeir): string {
  const keeper = madchenKeeperOf(heir);
  const standing = madchenKeeperStanding(campaign, heir);
  if (!keeper) return `keeper: ${keeperStandingLabel(standing)}`;
  const parts = [
    `keeper: ${keeperStandingLabel(standing)}`,
    `quality ${keeper.quality}/5`,
    `${keeper.cycles} cycle${keeper.cycles === 1 ? '' : 's'}`,
    `${keeperCycleCost(keeper.quality)} DA/cycle`,
  ];
  return parts.join(' · ');
}

/* -------------------------------------------------------------------------- */
/* The per-cycle step                                                          */
/* -------------------------------------------------------------------------- */

export interface KeeperOutburst {
  id: string;
  heirId: string;
  heirName: string;
  tier: KeeperOutburstTierId;
  /** Display name of the victim (citizen, office-holder/Regulator, or sibling). */
  victim: string;
  /** One-line register sentence for the briefing / ledger. */
  line: string;
  suspicionDelta: number;
  heatDelta: number;
  stabilityDelta: number;
  fearDelta: number;
  siblingInjured: boolean;
  deedKind?: 'torture';
}

export interface KeeperCycleReport {
  state: CampaignState;
  /** Stipends paid this cycle. */
  paid: Array<{ heirId: string; cost: number }>;
  /** Enrolled Mädchen whose staffed keeper could not be paid this cycle. */
  underfunded: string[];
  /** Full-time keepers and the bloodlust they drained. */
  drains: Array<{ heirId: string; before: number; after: number }>;
  /** Mädchen whose full-time keeper suppressed the outburst roll. */
  suppressed: string[];
  /** Exactly one outburst per failing, at-risk Mädchen. */
  outbursts: KeeperOutburst[];
}

export interface KeeperStepOptions {
  /** 0–1 roll used for victim choice and the sibling's injury; deterministic when omitted. */
  roll?: number;
}

function rollUnit(opts: KeeperStepOptions | undefined, seed: string): number {
  const raw = opts?.roll;
  if (typeof raw === 'number' && Number.isFinite(raw)) return clamp(raw, 0, 0.999999);
  return hashUnit(seed);
}

function pick<T>(pool: readonly T[], roll: number): T {
  const index = Math.min(pool.length - 1, Math.max(0, Math.floor(roll * pool.length)));
  return pool[index];
}

function authorityVictims(campaign: CampaignState): string[] {
  const victims: string[] = [];
  const office = campaign.currentOfficeId;
  if (typeof office === 'string' && AUTHORITY_OFFICE_TITLES[office]) {
    victims.push(`${AUTHORITY_OFFICE_TITLES[office]} (office-holder)`);
  }
  for (const nation of campaign.nations ?? []) {
    if (!nation || nation.id === 'imperium' || !nation.regulatorAlive) continue;
    victims.push(`${nation.regulatorName}, Regulator of ${nation.name}`);
  }
  if (victims.length === 0) victims.push('a Regulator of the Watch');
  return victims;
}

function updateHeirIn(
  campaign: CampaignState,
  heirId: string,
  update: (heir: DynastyHeir) => DynastyHeir
): CampaignState {
  return {
    ...campaign,
    dynasty: { ...campaign.dynasty, heirs: campaign.dynasty.heirs.map((h) => (h.id === heirId ? update(h) : h)) },
  };
}

function applyKeeperOutburst(
  campaign: CampaignState,
  heir: DynastyHeir,
  tier: 1 | 2 | 3,
  roll: number
): { state: CampaignState; outburst?: KeeperOutburst } {
  const id = `keeper_outburst_${campaign.cycle}_${heir.id}_${tier}`;
  const base = {
    id,
    heirId: heir.id,
    heirName: heir.name,
    suspicionDelta: 0,
    heatDelta: 0,
    stabilityDelta: 0,
    fearDelta: 0,
    siblingInjured: false,
  };

  if (tier === 1) {
    const victim = pick(CITIZEN_VICTIMS, roll);
    const suspicion = clamp(finiteOr(campaign.imperialSuspicion, 0) + MADCHEN_KEEPER_CITIZEN_SUSPICION, 0, 100);
    let next: CampaignState = { ...campaign, imperialSuspicion: suspicion };
    next = recordDeed(
      next,
      'torture',
      `${heir.name}, her keeper failing, fell on ${victim} in a berserk fugue. Suspicion +${MADCHEN_KEEPER_CITIZEN_SUSPICION}.`
    );
    const line = `${heir.name} falls on ${victim} — suspicion +${MADCHEN_KEEPER_CITIZEN_SUSPICION}.`;
    return {
      state: next,
      outburst: {
        ...base,
        tier: 'citizen',
        victim,
        line,
        suspicionDelta: MADCHEN_KEEPER_CITIZEN_SUSPICION,
        deedKind: 'torture',
      },
    };
  }

  if (tier === 2) {
    const victim = pick(authorityVictims(campaign), roll);
    const heat = clamp(finiteOr(heir.madchen?.heat, 0) + MADCHEN_KEEPER_AUTHORITY_HEAT, 0, 100);
    // "−stability" is the polity's stability ledger: campaign.dominance (0–100%),
    // the same axis Lane B's reprisal raid writes.
    const dominance = clamp(
      finiteOr(campaign.dominance, 0) - MADCHEN_KEEPER_AUTHORITY_STABILITY_LOSS,
      0,
      100
    );
    let next = updateHeirIn(campaign, heir.id, (h) => ({
      ...h,
      madchen: { ...h.madchen!, heat },
    }));
    next = { ...next, dominance };
    const stabilityDelta = -MADCHEN_KEEPER_AUTHORITY_STABILITY_LOSS;
    const line = `${heir.name} publicly harasses ${victim} — heat +${MADCHEN_KEEPER_AUTHORITY_HEAT}, dominance ${stabilityDelta}.`;
    return {
      state: next,
      outburst: {
        ...base,
        tier: 'authority',
        victim,
        line,
        heatDelta: MADCHEN_KEEPER_AUTHORITY_HEAT,
        stabilityDelta,
      },
    };
  }

  // tier 3 — a sibling is assaulted.
  const siblings = (campaign.dynasty.heirs ?? []).filter((h) => h.id !== heir.id);
  const sibling = pick(siblings, roll);
  const fighterKey = arenaWoundKey('child', sibling.id);
  const active = activeArenaWounds(campaign).filter((w) => w.fighterKey === fighterKey);
  const siblingInjured = roll < MADCHEN_KEEPER_SIBLING_INJURY_ROLL && active.length < ARENA_WOUND_MAX_ACTIVE;
  const def = getArenaWound('black_eye');

  const suspicion = clamp(
    finiteOr(campaign.imperialSuspicion, 0) + MADCHEN_KEEPER_SIBLING_STANDING_LOSS,
    0,
    100
  );
  // "Dynasty fear" is Lane B's shared dynasty.fear (0–100, legacy saves read 0).
  let next: CampaignState = {
    ...campaign,
    imperialSuspicion: suspicion,
    dynasty: {
      ...campaign.dynasty,
      fear: clamp(finiteOr(campaign.dynasty.fear, 0) + MADCHEN_KEEPER_SIBLING_FEAR, 0, 100),
    },
  };
  if (siblingInjured) {
    const wound: ArenaWound = {
      woundId: 'black_eye',
      fighterKey,
      fighterName: sibling.name,
      gainedCycle: campaign.cycle,
      healOnCycle: campaign.cycle + (def?.healCycles ?? 2),
    };
    next = { ...next, arenaWounds: [...(next.arenaWounds ?? []), wound] };
  }
  const line = `${heir.name} assaults her sibling ${sibling.name} — dynasty fear +${MADCHEN_KEEPER_SIBLING_FEAR}, standing −${MADCHEN_KEEPER_SIBLING_STANDING_LOSS}, ${
    siblingInjured ? `${sibling.name} is left with a black eye` : `${sibling.name} escapes a wound`
  }.`;
  return {
    state: next,
    outburst: {
      ...base,
      tier: 'sibling',
      victim: sibling.name,
      line,
      suspicionDelta: MADCHEN_KEEPER_SIBLING_STANDING_LOSS,
      fearDelta: MADCHEN_KEEPER_SIBLING_FEAR,
      siblingInjured,
    },
  };
}

/**
 * Run one keeper cycle for every enrolled Mädchen.
 *
 * Per girl: a staffed keeper is paid (quality-scaled DA, `cycles + 1`); if the
 * purse is short the post is `underfunded` for this cycle and fails. A funded,
 * staffed quality ≥ 3 keeper drains 10 bloodlust and suppresses the roll.
 * Otherwise a girl at Berserk or notoriety ≥ 75 whose keeper fails has exactly
 * one outburst at her escalation tier. Deterministic except for victim choice
 * and the sibling injury, which accept an injectable `roll`.
 */
export function runMadchenKeeperStep(campaign: CampaignState, opts?: KeeperStepOptions): KeeperCycleReport {
  let state = campaign;
  const paid: Array<{ heirId: string; cost: number }> = [];
  const underfunded: string[] = [];
  const drains: Array<{ heirId: string; before: number; after: number }> = [];
  const suppressed: string[] = [];
  const outbursts: KeeperOutburst[] = [];

  const ids = campaign.dynasty.heirs.filter((h) => h?.madchen?.enrolled).map((h) => h.id);
  let ordinal = 0;
  for (const heirId of ids) {
    const heir = state.dynasty.heirs.find((h) => h.id === heirId);
    if (!heir?.madchen?.enrolled) continue;
    const index = ordinal;
    ordinal += 1;

    const keeper = madchenKeeperOf(heir);
    let funded = false;
    if (keeper?.staffed) {
      const cost = keeperCycleCost(keeper.quality);
      if (state.dinarii >= cost) {
        funded = true;
        state = { ...state, dinarii: state.dinarii - cost };
        paid.push({ heirId, cost });
        state = updateHeirIn(state, heirId, (h) => ({
          ...h,
          madchen: {
            ...h.madchen!,
            keeper: { ...keeper, cycles: Math.max(0, Math.floor(finiteOr(keeper.cycles, 0))) + 1 },
          },
        }));
      } else {
        underfunded.push(heirId);
      }
    }

    const fresh = state.dynasty.heirs.find((h) => h.id === heirId) ?? heir;
    const bloodlust = bloodlustOf(fresh);
    const notoriety = madchenNotorietyOf(fresh);

    if (keeper?.staffed && funded && keeper.quality >= MADCHEN_KEEPER_FULL_TIME_QUALITY && bloodlust < MADCHEN_KEEPER_BERSERK) {
      const after = Math.max(0, bloodlust - MADCHEN_KEEPER_BLOODLUST_DRAIN);
      state = updateHeirIn(state, heirId, (h) => ({
        ...h,
        madchen: { ...h.madchen!, bloodlust: after },
      }));
      drains.push({ heirId, before: bloodlust, after });
      suppressed.push(heirId);
      continue;
    }

    const tier = keeperOutburstTier(bloodlust, notoriety);
    if (tier === 0) continue;
    // Not staffed, or underfunded, or quality below her bloodlust/notoriety
    // tier — or she is already berserk, in which case the psychiatrist can no
    // longer reach her and even a full-time keeper cannot suppress the fugue.
    const failing =
      bloodlust >= MADCHEN_KEEPER_BERSERK ||
      !keeper?.staffed ||
      !funded ||
      keeper.quality < madchenKeeperRequiredQuality(bloodlust, notoriety);
    if (!failing) continue;

    // With no sibling in the household the assault falls on an authority figure.
    const resolvedTier: 1 | 2 | 3 =
      tier === 3 && state.dynasty.heirs.every((h) => h.id === heirId) ? 2 : (tier as 1 | 2 | 3);
    const seed = `${campaign.cycle}|${heirId}|${index}|${state.deeds?.length ?? 0}|keeper-outburst`;
    const roll = rollUnit(opts, seed);
    const applied = applyKeeperOutburst(state, fresh, resolvedTier, roll);
    state = applied.state;
    if (applied.outburst) outbursts.push(applied.outburst);
  }

  if (outbursts.length > 0) {
    state = {
      ...state,
      markusBriefing: [state.markusBriefing, ...outbursts.map((o) => o.line)].filter(Boolean).join(' '),
    };
  }

  return { state, paid, underfunded, drains, suppressed, outbursts };
}

/** Cycle-step form: returns only the next campaign (same reference when nothing changed). */
export function stepMadchenKeeper(campaign: CampaignState, opts?: KeeperStepOptions): CampaignState {
  return runMadchenKeeperStep(campaign, opts).state;
}
