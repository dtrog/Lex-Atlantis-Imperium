/**
 * The real-time arena show — deterministic fixed-step spectacle engine (Wave 7).
 *
 * Every amphitheatre card becomes one watch-only 50 ms simulation:
 * fighters close, telegraph and land strikes, elemental primes combo, hazards
 * tick, the mob's team boon burns for 12 s, and the live book takes wagers on
 * "who takes the next fall?". The engine is pure: no React, no DOM, no clock,
 * no RNG. Same inputs + same dt produce deep-equal outputs; inputs are never
 * mutated (campaign/combat references are returned unchanged when nothing
 * happens).
 *
 * The CombatState stays the durable carrier (units, HP, wagers, crowd demand,
 * season metadata), so settlement and saves keep working. `arenaShow` is the
 * live runtime layered on top.
 */
import type {
  ArenaShowAttackStyle,
  ArenaShowFighterState,
  ArenaShowHazard,
  ArenaShowLiveBet,
  ArenaShowLiveMarket,
  ArenaShowPendingStrike,
  ArenaShowPlanId,
  ArenaShowRuntime,
  ArenaShowSide,
  ArenaShowTeamBuff,
  CampaignState,
  CombatLogEntry,
  CombatState,
  CombatUnit,
  CombatVisualEvent,
  ElementType,
  ElementalPrime,
} from './types';
import { applyArenaRivalBoons, resolveElementalCombo } from './combatEngine';
import { COMBAT_ABILITIES } from './data';
import { WAGER_LIMITS } from './arenaWager';
import { hashString } from './beastLabEngine';
import { arenaWeaponForUnit } from './arenaGear';
import { SPECTACLE_DOSE_CAP } from './spectacleInterventions';
import { contactMsForShowStyle } from './arenaFinisher';

declare module './types' {
  /**
   * Wave 94 (W2-CHEM-ARENA-TOLERANCE-91) — accepted doses this bout, keyed
   * `${fighterId}::${substance}` and capped at SPECTACLE_DOSE_CAP. Optional on
   * older runtimes: absence reads as zero doses for every fighter.
   */
  interface ArenaShowRuntime {
    spectacleDoseCounts?: Record<string, number>;
  }
}

/** Fixed simulation substep. */
export const ARENA_SHOW_STEP_MS = 50;
/** The four live-book stake chips. */
export const ARENA_SHOW_LIVE_BET_STAKES = [25, 50, 100, 250] as const;
/** How many unsettled live tickets may be open at once. */
export const ARENA_SHOW_LIVE_BET_OPEN_CAP = 4;
/** The mob's team boon lasts this long. */
export const ARENA_SHOW_TEAM_BUFF_MS = 12000;
/**
 * Show-pacing multiplier applied to a strike's post-mitigation damage (with
 * the minimum of 3 kept intact on both sides of the scale). Tuned so a default
 * house card lasts long enough for interventions and live betting.
 */
export const ARENA_SHOW_DAMAGE_SCALE = 0.2;
/** The float sand the fighters are clamped into (grid units, not tiles). */
export const ARENA_SHOW_FIELD = { minX: 0.35, maxX: 4.65, minY: 0.35, maxY: 3.65 } as const;

// ---------------------------------------------------------------------------
// Mob Momentum & Crowd Surge (Wave 10)
// ---------------------------------------------------------------------------

/** Exact tuning constants for Mob Momentum. */
export const ARENA_SHOW_MOMENTUM_GAIN = {
  houseFall: 55,
  houseCombo: 15,
  enemyFallLoss: 25,
} as const;

/** Exact tuning constants for the Crowd Surge duration. */
export const ARENA_SHOW_SURGE = {
  threshold: 100,
  durationMs: 8000,
  damageMultiplier: 1.15,
  attackRateMultiplier: 1.15,
  moveSpeedMultiplier: 1.10,
} as const;

/** The message pushed whenever Mob Momentum crosses a surge threshold. */
export const ARENA_SHOW_SURGE_MESSAGE =
  'The mob is on its feet — CROWD SURGE! The house fights on the roar.';

/** Safe, total read model of a show's Mob Momentum and Crowd Surge state. */
export interface ArenaShowMomentumView {
  momentum: number;
  surgeActive: boolean;
  surgeRemainingMs: number;
  surgeCount: number;
}

/**
 * Total read of the Wave 10 momentum state. Missing runtimes/fields and
 * non-finite numbers read as zero; out-of-range momentum clamps to 0..99 and
 * the engine guarantees stored momentum stays a sub-threshold integer.
 */
export function arenaShowMomentumOf(combat: CombatState): ArenaShowMomentumView {
  const runtime: ArenaShowRuntime | undefined =
    combat && typeof combat === 'object' && combat.arenaShow && typeof combat.arenaShow === 'object'
      ? combat.arenaShow
      : undefined;
  // Stored momentum is always below the surge threshold; clamp corrupt or
  // hand-edited values so the read model (and aria-valuenow) stays 0..99.
  const momentum = Math.min(
    ARENA_SHOW_SURGE.threshold - 1,
    Math.max(0, Math.floor(finiteOr(runtime?.momentum, 0)))
  );
  const surgeCount = Math.max(0, Math.floor(finiteOr(runtime?.surgeCount, 0)));
  const elapsedMs = Math.max(0, finiteOr(runtime?.elapsedMs, 0));
  const surgeUntilMs = Math.max(0, finiteOr(runtime?.surgeUntilMs, 0));
  const surgeActive = isArenaShowLive(combat) && elapsedMs < surgeUntilMs;
  return {
    momentum,
    surgeActive,
    surgeRemainingMs: surgeActive ? Math.max(0, surgeUntilMs - elapsedMs) : 0,
    surgeCount,
  };
}

// ---------------------------------------------------------------------------
// Fight Plans (Wave 8)
// ---------------------------------------------------------------------------

export interface ArenaShowPlanInfo {
  id: ArenaShowPlanId;
  label: string;
  effectLine: string;
}

/** The four pre-first-fall house doctrines, in presentation order. */
export const ARENA_SHOW_PLANS: readonly ArenaShowPlanInfo[] = [
  {
    id: 'balanced',
    label: 'Balanced',
    effectLine: 'No modifiers. The house fights as drilled.',
  },
  {
    id: 'ferocity',
    label: 'Ferocity',
    effectLine: '+22% house damage; the house takes +12% damage.',
  },
  {
    id: 'discipline',
    label: 'Discipline',
    effectLine: 'The house takes −20% damage; −8% attack speed.',
  },
  {
    id: 'spectacle',
    label: 'Spectacle',
    effectLine: '+12% house attack speed; power strikes come one attack sooner (minimum every 2).',
  },
];

/** Exact tuning constants for the Fight Plans. */
export const ARENA_SHOW_PLAN_DEFAULTS: {
  ferocityOutgoing: 1.22;
  ferocityIncoming: 1.12;
  disciplineIncoming: 0.80;
  disciplineAttackRate: 0.92;
  spectacleAttackRate: 1.12;
  spectaclePowerStrikeShift: 1;
} = {
  ferocityOutgoing: 1.22,
  ferocityIncoming: 1.12,
  disciplineIncoming: 0.80,
  disciplineAttackRate: 0.92,
  spectacleAttackRate: 1.12,
  spectaclePowerStrikeShift: 1,
};

const ARENA_SHOW_PLAN_IDS: ReadonlySet<string> = new Set<ArenaShowPlanId>([
  'balanced',
  'ferocity',
  'discipline',
  'spectacle',
]);

function isArenaShowPlanId(value: unknown): value is ArenaShowPlanId {
  return typeof value === 'string' && ARENA_SHOW_PLAN_IDS.has(value);
}

/**
 * The house's current Fight Plan. Old runtimes without `plan` (or with an
 * unknown value) read as `balanced` and never throw.
 */
export function arenaShowPlanOf(combat: CombatState): ArenaShowPlanId {
  const plan = combat && combat.arenaShow ? combat.arenaShow.plan : undefined;
  return isArenaShowPlanId(plan) ? plan : 'balanced';
}

function arenaShowPlanInfoOf(plan: ArenaShowPlanId): ArenaShowPlanInfo {
  return ARENA_SHOW_PLANS.find((info) => info.id === plan) ?? ARENA_SHOW_PLANS[0];
}

/**
 * Choose the house's Fight Plan before the first fall. A real change sets
 * `runtime.plan` and appends one short log line; nothing else is touched and no
 * campaign/dinarii input is needed. Refusals return the same combat reference.
 */
export function setArenaShowPlan(
  combat: CombatState,
  plan: ArenaShowPlanId
): { ok: boolean; combat: CombatState; message: string } {
  if (!isArenaShowPlanId(plan)) {
    return {
      ok: false,
      combat,
      message: 'Unknown Fight Plan. Choose balanced, ferocity, discipline or spectacle.',
    };
  }
  const runtime = combat && combat.arenaShow;
  if (!runtime) {
    return {
      ok: false,
      combat,
      message: 'No arena show is underway — there is no Fight Plan to set.',
    };
  }
  if (runtime.finished || combat.phase !== 'player') {
    return {
      ok: false,
      combat,
      message: 'The show is over — the Fight Plan is sealed.',
    };
  }
  if (runtime.liveMarket?.round !== 0) {
    return {
      ok: false,
      combat,
      message: 'The first fall has sealed the plan.',
    };
  }

  const info = arenaShowPlanInfoOf(plan);
  if (arenaShowPlanOf(combat) === plan) {
    return {
      ok: true,
      combat,
      message: `The house already fights under the ${info.label} plan.`,
    };
  }

  const logs: CombatLogEntry[] = Array.isArray(combat.logs)
    ? combat.logs.filter((entry): entry is CombatLogEntry => Boolean(entry && typeof entry === 'object'))
    : [];
  let logId = `log_show_plan_${plan}`;
  let suffix = 1;
  while (logs.some((entry) => entry.id === logId)) {
    suffix += 1;
    logId = `log_show_plan_${plan}_${suffix}`;
  }
  const log: CombatLogEntry = {
    id: logId,
    turn: Math.max(1, Math.floor(finiteOr(combat.turn, 1))),
    text: `Fight Plan — ${info.label}: ${info.effectLine}`,
    tone: 'neutral',
  };
  return {
    ok: true,
    combat: {
      ...combat,
      logs: [log, ...logs].slice(0, MAX_LOGS),
      arenaShow: { ...runtime, plan },
    },
    message: `Fight Plan set to ${info.label}. ${info.effectLine}`,
  };
}

/** A single advance call simulates at most this much show time. */
export const ARENA_SHOW_MAX_ADVANCE_MS = 2000;
const MAX_LOGS = 14;
const MAX_SETTLED_LIVE_BETS = 24;
const HAZARD_TICK_MS = 900;
const OVERLOAD_SPLASH_DAMAGE = 8;
const OVERLOAD_SPLASH_RADIUS = 0.9;
const SEPARATION_RADIUS = 0.7;
const MIN_SEPARATION = 0.3;
const HASTE_BONUS = 0.15;
const BUFF_MOVE_BONUS = 0.15;
const LAURELS_DAMAGE_BONUS = 0.15;
const CHANT_RATE_BONUS = 0.2;

export interface ArenaShowAdvanceResult {
  campaign: CampaignState;
  combat: CombatState;
  events: CombatVisualEvent[];
  messages: string[];
}

export interface ArenaShowOdds {
  house: number;
  enemy: number;
  housePower: number;
  enemyPower: number;
}

// ---------------------------------------------------------------------------
// Small numeric / defensive helpers (the engine is total on partial input)
// ---------------------------------------------------------------------------

const clamp = (value: number, lo: number, hi: number): number =>
  Math.max(lo, Math.min(hi, value));

/** NaN / Infinity / missing numbers become the fallback so nothing poisons math. */
const finiteOr = (value: unknown, fallback = 0): number =>
  typeof value === 'number' && Number.isFinite(value) ? value : fallback;

const round2 = (value: number): number => Math.round(value * 100) / 100;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

function compareIds(a: unknown, b: unknown): number {
  const sa = typeof a === 'string' ? a : '';
  const sb = typeof b === 'string' ? b : '';
  return sa < sb ? -1 : sa > sb ? 1 : 0;
}

function arrayOf<T>(value: T[] | null | undefined): T[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item) => item !== null && item !== undefined);
}

const ATTACK_STYLES: ReadonlySet<string> = new Set<ArenaShowAttackStyle>([
  'slash',
  'thrust',
  'cleave',
  'slam',
  'claw',
  'bite',
  'bolt',
  'cast',
]);
const ELEMENTS: ReadonlySet<string> = new Set<ElementType>(['physical', 'pyro', 'cryo', 'volt', 'void']);
const PRIMES: ReadonlySet<string> = new Set<ElementalPrime>(['oiled', 'frosted', 'charged', 'corrupted']);

const isAttackStyle = (value: unknown): value is ArenaShowAttackStyle =>
  typeof value === 'string' && ATTACK_STYLES.has(value);
const isElement = (value: unknown): value is ElementType =>
  typeof value === 'string' && ELEMENTS.has(value);

/** Money stays finite even if a corrupt save hands us an absurd number. */
function addMoney(base: unknown, delta: number): number {
  const next = finiteOr(base, 0) + finiteOr(delta, 0);
  return Number.isFinite(next) ? next : Number.MAX_SAFE_INTEGER;
}

/** Payout rounding: never returns NaN or Infinity. */
function safePayout(amount: unknown, odds: unknown): number {
  const raw = Math.max(0, finiteOr(amount, 0)) * Math.max(0, finiteOr(odds, 0));
  if (!Number.isFinite(raw)) return 0;
  const rounded = Math.round(raw);
  return Number.isFinite(rounded) ? rounded : 0;
}

// ---------------------------------------------------------------------------
// Fighter heuristics (§1.2)
// ---------------------------------------------------------------------------

interface HumanoidProfile {
  style: ArenaShowAttackStyle;
  range: number;
  interval: number;
  speed: number;
  weapon: string;
}

const DEFAULT_HUMANOID: HumanoidProfile = {
  style: 'slash',
  range: 1.05,
  interval: 1200,
  speed: 1.3,
  weapon: 'Gladius & Scutum',
};
const CASTER_PROFILE: HumanoidProfile = {
  style: 'cast',
  range: 2.15,
  interval: 1450,
  speed: 1.2,
  weapon: 'Gilded Staff',
};

const HUMANOID_PROFILES: Record<string, HumanoidProfile> = {
  retiarius: { style: 'thrust', range: 1.45, interval: 1200, speed: 1.55, weapon: 'Energy Trident' },
  murmillo: { style: 'slash', range: 1.05, interval: 1100, speed: 1.35, weapon: 'Gladius & Scutum' },
  praetorian: { style: 'slash', range: 1.05, interval: 1200, speed: 1.3, weapon: 'Gladius & Scutum' },
  barbarian_warlord: { style: 'cleave', range: 1.15, interval: 1350, speed: 1.25, weapon: 'Barbed Axe' },
  barbarian_raider: { style: 'slash', range: 1.05, interval: 1150, speed: 1.5, weapon: 'Barbed Axe' },
  sovereign: { style: 'slash', range: 1.05, interval: 1050, speed: 1.5, weapon: 'Gladius & Scutum' },
  hero: { style: 'slash', range: 1.05, interval: 1050, speed: 1.5, weapon: 'Gladius & Scutum' },
  infiltrator: { style: 'thrust', range: 1.35, interval: 1150, speed: 1.65, weapon: 'Stiletto' },
  examinator: { style: 'cleave', range: 1.2, interval: 1300, speed: 1.2, weapon: 'Poleaxe' },
  sentinel: { style: 'slash', range: 1.05, interval: 1200, speed: 1.3, weapon: 'Gladius & Scutum' },
  justiciar: { style: 'cleave', range: 1.2, interval: 1300, speed: 1.25, weapon: 'Poleaxe' },
  logician: { style: 'cast', range: 2.15, interval: 1450, speed: 1.2, weapon: 'Gilded Staff' },
};

/** Ordered most-specific first; 'hero' is a prefix fallback for hero units. */
const HUMANOID_KEYS: readonly string[] = [
  'barbarian_warlord',
  'barbarian_raider',
  'retiarius',
  'murmillo',
  'praetorian',
  'infiltrator',
  'examinator',
  'justiciar',
  'logician',
  'sentinel',
  'sovereign',
  'hero',
];

const BEAST_KEYWORDS = /lion|wolf|hound|panther|beast|venatio|fowl|cockerel/;
const BEAST_ID_PREFIX = 'pet_';

function isBeastUnit(unit: CombatUnit): boolean {
  if (typeof unit.beastArchetype === 'string' && unit.beastArchetype.length > 0) return true;
  if (typeof unit.id === 'string' && unit.id.startsWith(BEAST_ID_PREFIX)) return true;
  const haystack = `${unit.name ?? ''} ${unit.roleTag ?? ''}`.toLowerCase();
  return BEAST_KEYWORDS.test(haystack);
}

function beastWeaponLabel(unit: CombatUnit): string {
  const haystack = `${unit.beastArchetype ?? ''} ${unit.visualArchetype ?? ''} ${unit.name ?? ''} ${unit.roleTag ?? ''}`.toLowerCase();
  if (/fowl|cockerel|rooster|chicken|\bhen\b|bird/.test(haystack)) return 'Spurs & Beak';
  if (/wolf|hound|\bdog\b|dire/.test(haystack)) return 'Fangs & Barding';
  if (/lion|panther|tiger|chimera|leopard/.test(haystack)) return 'Claws & Barding';
  return 'Claws & Barding';
}

function damagingAbilitiesFor(unit: CombatUnit): Array<{ element: ElementType; range: number; baseDamage: number }> {
  const ids = Array.isArray(unit.abilityIds) ? unit.abilityIds : [];
  const out: Array<{ element: ElementType; range: number; baseDamage: number }> = [];
  for (const id of ids) {
    if (typeof id !== 'string') continue;
    const ability = COMBAT_ABILITIES[id];
    if (!ability) continue;
    if (finiteOr(ability.baseDamage, 0) > 0) out.push(ability);
  }
  return out;
}

function humanoidKeyFor(unit: CombatUnit): string | null {
  const candidates: string[] = [];
  if (typeof unit.visualArchetype === 'string' && unit.visualArchetype.length > 0) {
    candidates.push(unit.visualArchetype.toLowerCase());
  }
  if (typeof unit.id === 'string' && unit.id.length > 0) candidates.push(unit.id.toLowerCase());
  for (const candidate of candidates) {
    for (const key of HUMANOID_KEYS) {
      if (candidate === key || candidate.includes(key)) return key;
    }
  }
  return null;
}

/**
 * Deterministic, human-readable fighting style for one CombatUnit. Pure and
 * total: corrupt stats never throw, and every style is one of the eight union
 * values.
 */
export function buildArenaShowFighterState(
  unit: CombatUnit,
  campaign?: CampaignState
): ArenaShowFighterState {
  const abilities = damagingAbilitiesFor(unit);
  const abilityElement = abilities.map((ability) => ability.element).find((element) => element !== 'physical');
  // Wave 28: fitted arena gear renames the fighter's weapon in the rail and log.
  const arenaGear = campaign ? arenaWeaponForUnit(campaign, unit.id) : undefined;

  if (isBeastUnit(unit)) {
    return {
      cooldownMs: 0,
      attackIntervalMs: 950,
      moveSpeed: 2.1,
      attackRange: 0.95,
      attackStyle: 'claw',
      specialElement: abilityElement ?? 'physical',
      specialEvery: 3,
      attacksMade: 0,
      targetId: null,
      stunnedMs: 0,
      hasteMs: 0,
      damageMultiplier: 1,
      weaponLabel: arenaGear?.name ?? beastWeaponLabel(unit),
    };
  }

  const key = humanoidKeyFor(unit);
  let profile: HumanoidProfile | undefined = key ? HUMANOID_PROFILES[key] : undefined;
  if (!profile) {
    const hasVisual = typeof unit.visualArchetype === 'string' && unit.visualArchetype.length > 0;
    const hasRangedAbility = abilities.some((ability) => finiteOr(ability.range, 0) >= 2);
    profile = !hasVisual && hasRangedAbility ? CASTER_PROFILE : DEFAULT_HUMANOID;
  }

  // `logician` and `examinator` are the two "known casters" in the contract
  // (their fallback element is volt); an ability-driven cast also counts.
  const isCaster = profile.style === 'cast' || key === 'examinator';
  const casterFallback: ElementType = key === 'logician' || key === 'examinator' ? 'volt' : 'physical';

  return {
    cooldownMs: 0,
    attackIntervalMs: profile.interval,
    moveSpeed: profile.speed,
    attackRange: profile.range,
    attackStyle: profile.style,
    specialElement: abilityElement ?? casterFallback,
    specialEvery: isCaster ? 3 : 4,
    attacksMade: 0,
    targetId: null,
    stunnedMs: 0,
    hasteMs: 0,
    damageMultiplier: 1,
    weaponLabel: arenaGear?.name ?? profile.weapon,
  };
}

// ---------------------------------------------------------------------------
// Runtime sanitation
// ---------------------------------------------------------------------------

function normalizeFighter(raw: unknown, template: ArenaShowFighterState): ArenaShowFighterState {
  const source: Record<string, unknown> = isRecord(raw) ? raw : {};
  return {
    cooldownMs: Math.max(0, finiteOr(source.cooldownMs, template.cooldownMs)),
    attackIntervalMs: Math.max(1, finiteOr(source.attackIntervalMs, template.attackIntervalMs)),
    moveSpeed: Math.max(0, finiteOr(source.moveSpeed, template.moveSpeed)),
    attackRange: Math.max(0, finiteOr(source.attackRange, template.attackRange)),
    attackStyle: isAttackStyle(source.attackStyle) ? source.attackStyle : template.attackStyle,
    specialElement: isElement(source.specialElement) ? source.specialElement : template.specialElement,
    specialEvery: Math.max(1, Math.floor(finiteOr(source.specialEvery, template.specialEvery))),
    attacksMade: Math.max(0, Math.floor(finiteOr(source.attacksMade, 0))),
    targetId: typeof source.targetId === 'string' ? source.targetId : null,
    stunnedMs: Math.max(0, finiteOr(source.stunnedMs, 0)),
    hasteMs: Math.max(0, finiteOr(source.hasteMs, 0)),
    damageMultiplier: Math.max(0, finiteOr(source.damageMultiplier, 1)),
    weaponLabel:
      typeof source.weaponLabel === 'string' && source.weaponLabel.length > 0
        ? source.weaponLabel
        : template.weaponLabel,
  };
}

function normalizeStrike(raw: unknown, index: number): ArenaShowPendingStrike | null {
  if (!isRecord(raw)) return null;
  const attackerId = typeof raw.attackerId === 'string' ? raw.attackerId : '';
  const targetId = typeof raw.targetId === 'string' ? raw.targetId : '';
  if (!attackerId || !targetId) return null;
  return {
    id: typeof raw.id === 'string' && raw.id.length > 0 ? raw.id : `show_strike_${index}`,
    dueAtMs: finiteOr(raw.dueAtMs, 0),
    attackerId,
    targetId,
    fromX: finiteOr(raw.fromX, 0),
    fromY: finiteOr(raw.fromY, 0),
    targetX: finiteOr(raw.targetX, 0),
    targetY: finiteOr(raw.targetY, 0),
    element: isElement(raw.element) ? raw.element : 'physical',
    style: isAttackStyle(raw.style) ? raw.style : 'slash',
    isRanged: Boolean(raw.isRanged),
    isHeavy: Boolean(raw.isHeavy),
    isSpecial: Boolean(raw.isSpecial),
    damage: Math.max(0, finiteOr(raw.damage, 0)),
    label: typeof raw.label === 'string' ? raw.label : 'Attack',
  };
}

function normalizeHazard(raw: unknown, index: number): ArenaShowHazard | null {
  if (!isRecord(raw)) return null;
  return {
    id: typeof raw.id === 'string' && raw.id.length > 0 ? raw.id : `show_hazard_${index}`,
    kind: 'burning_oil',
    x: finiteOr(raw.x, 0),
    y: finiteOr(raw.y, 0),
    radius: Math.max(0, finiteOr(raw.radius, 0.72)),
    nextTickAtMs: finiteOr(raw.nextTickAtMs, 0),
    expiresAtMs: Math.max(0, finiteOr(raw.expiresAtMs, 0)),
    damage: Math.max(0, finiteOr(raw.damage, 0)),
  };
}

function normalizeBet(raw: unknown, index: number): ArenaShowLiveBet | null {
  if (!isRecord(raw)) return null;
  const side: ArenaShowSide = raw.side === 'enemy' ? 'enemy' : 'house';
  const bet: ArenaShowLiveBet = {
    id: typeof raw.id === 'string' && raw.id.length > 0 ? raw.id : `livebet_${index}`,
    round: Math.max(0, Math.floor(finiteOr(raw.round, 0))),
    side,
    amount: Math.max(0, finiteOr(raw.amount, 0)),
    odds: Math.max(0, finiteOr(raw.odds, 0)),
    settled: raw.settled === true,
  };
  if (raw.won !== undefined) bet.won = raw.won === true;
  if (raw.payout !== undefined) bet.payout = Math.max(0, finiteOr(raw.payout, 0));
  return bet;
}

function normalizeMarket(raw: unknown): ArenaShowLiveMarket {
  const source: Record<string, unknown> = isRecord(raw) ? raw : {};
  return {
    round: Math.max(0, Math.floor(finiteOr(source.round, 0))),
    lastFallSide:
      source.lastFallSide === 'house' || source.lastFallSide === 'enemy' ? source.lastFallSide : null,
    lastFallCycle: Math.max(0, Math.floor(finiteOr(source.lastFallCycle, 0))),
  };
}

function normalizeTeamBuff(raw: unknown): ArenaShowTeamBuff | null {
  if (!isRecord(raw)) return null;
  if (raw.kind !== 'laurels' && raw.kind !== 'chant') return null;
  if (typeof raw.expiresAtMs !== 'number' || !Number.isFinite(raw.expiresAtMs)) return null;
  return { kind: raw.kind, expiresAtMs: raw.expiresAtMs };
}

function normalizeLastFall(raw: unknown): ArenaShowRuntime['lastFall'] {
  if (!isRecord(raw)) return null;
  if (raw.side !== 'house' && raw.side !== 'enemy') return null;
  return {
    side: raw.side,
    victimId: typeof raw.victimId === 'string' ? raw.victimId : '',
    victimName: typeof raw.victimName === 'string' ? raw.victimName : 'Fighter',
    cycle: Math.max(0, Math.floor(finiteOr(raw.cycle, 0))),
  };
}

function primeForElement(element: ElementType): ElementalPrime | undefined {
  const raw = element as string;
  if (raw === 'pyro') return 'oiled';
  if (raw === 'cryo') return 'frosted';
  if (raw === 'volt') return 'charged';
  if (raw === 'void' || raw === 'aether') return 'corrupted';
  return undefined;
}

// ---------------------------------------------------------------------------
// startArenaShow (§1.1)
// ---------------------------------------------------------------------------

/**
 * Turn one amphitheatre card into a real-time show. Idempotent, pure, and
 * refuses cards that already have a runtime, a non-player phase, or a side
 * with no living unit.
 */
export function startArenaShow(combat: CombatState, campaign: CampaignState): CombatState {
  if (!combat || typeof combat !== 'object') return combat;
  if (combat.arenaShow) return combat;
  if (combat.phase !== 'player') return combat;

  // Wave 39 — rival byname boons are applied here, after branding transforms,
  // so the boon belongs to the name the rival actually fights under.
  combat = applyArenaRivalBoons(combat, campaign);

  const rawUnits = Array.isArray(combat.units)
    ? combat.units.filter((u): u is CombatUnit => Boolean(u && typeof u === 'object'))
    : [];
  const isLiving = (unit: CombatUnit): boolean => finiteOr(unit.hp, 0) > 0;
  const house = rawUnits.filter((unit) => unit.faction === 'player' && isLiving(unit));
  const enemies = rawUnits.filter((unit) => unit.faction === 'enemy' && isLiving(unit));
  if (house.length === 0 || enemies.length === 0) return combat;

  const positions = new Map<string, { x: number; y: number; facing: 'left' | 'right' }>();
  const sortSide = (a: CombatUnit, b: CombatUnit): number =>
    finiteOr(a.y, 0) - finiteOr(b.y, 0) || finiteOr(a.x, 0) - finiteOr(b.x, 0) || compareIds(a.id, b.id);
  const place = (side: ArenaShowSide, list: CombatUnit[]): void => {
    const ordered = [...list].sort(sortSide);
    const n = ordered.length;
    ordered.forEach((unit, i) => {
      positions.set(unit.id, {
        y: 0.65 + (i + 0.5) * (2.7 / n),
        x: side === 'house' ? 0.65 + (i % 2) * 0.55 : 4.35 - (i % 2) * 0.55,
        facing: side === 'house' ? 'right' : 'left',
      });
    });
  };
  place('house', house);
  place('enemy', enemies);

  const units: CombatUnit[] = rawUnits.map((unit) => {
    const spot = isLiving(unit) ? positions.get(unit.id) : undefined;
    const next: CombatUnit = { ...unit };
    next.hp = Math.max(0, finiteOr(unit.hp, 0));
    next.maxHp = Math.max(finiteOr(unit.maxHp, next.hp), next.hp);
    next.shield = Math.max(0, finiteOr(unit.shield, 0));
    next.attack = finiteOr(unit.attack, 0);
    next.armor = finiteOr(unit.armor, 0);
    // Dead units keep their (finite) spot exactly — only living units are
    // clamped onto the float field. Non-finite legacy coords become the low
    // corner so nothing leaks NaN.
    next.x = Number.isFinite(unit.x) ? unit.x : ARENA_SHOW_FIELD.minX;
    next.y = Number.isFinite(unit.y) ? unit.y : ARENA_SHOW_FIELD.minY;
    if (isLiving(unit)) {
      next.x = clamp(next.x, ARENA_SHOW_FIELD.minX, ARENA_SHOW_FIELD.maxX);
      next.y = clamp(next.y, ARENA_SHOW_FIELD.minY, ARENA_SHOW_FIELD.maxY);
    }
    if (spot) {
      next.x = spot.x;
      next.y = spot.y;
      next.facing = spot.facing;
    }
    if (!Array.isArray(next.abilityIds)) next.abilityIds = [];
    // Ludi Pueriles — a child of the house does not fight like a drilled recruit.
    // The sand takes the heir and battle-fury answers: the offspring goes berserk,
    // roaring into the lion with +5 attack and one less point of armour.
    if (
      combat.spectatorBout?.category === 'child_ludus' &&
      unit.faction === 'player' &&
      unit.visualArchetype === 'heir' &&
      finiteOr(unit.hp, 0) > 0
    ) {
      next.berserk = true;
      next.attack = next.attack + 5;
      next.armor = Math.max(0, next.armor - 1);
    }
    return next;
  });

  const fighters: Record<string, ArenaShowFighterState> = {};
  for (const unit of units) {
    if (isLiving(unit)) fighters[unit.id] = buildArenaShowFighterState(unit, campaign);
  }

  const hazards: ArenaShowHazard[] = [];
  if (combat.arenaStipulation === 'burning_sand' && Array.isArray(combat.tiles)) {
    const oilTiles = combat.tiles
      .filter(
        (tile) =>
          Boolean(tile) &&
          tile.terrain === 'oil_trench' &&
          typeof tile.x === 'number' &&
          Number.isFinite(tile.x) &&
          typeof tile.y === 'number' &&
          Number.isFinite(tile.y)
      )
      .slice()
      .sort((a, b) => finiteOr(a.y, 0) - finiteOr(b.y, 0) || finiteOr(a.x, 0) - finiteOr(b.x, 0));
    oilTiles.forEach((tile, i) => {
      hazards.push({
        id: `show_hazard_oil_${tile.x}_${tile.y}`,
        kind: 'burning_oil',
        x: tile.x,
        y: tile.y,
        radius: 0.72,
        nextTickAtMs: 900 + i * 137,
        expiresAtMs: 0,
        damage: 5,
      });
    });
  }

  const logs: CombatLogEntry[] = Array.isArray(combat.logs)
    ? combat.logs.filter((entry): entry is CombatLogEntry => Boolean(entry && typeof entry === 'object'))
    : [];
  let startLogId = 'log_show_start';
  let suffix = 1;
  while (logs.some((entry) => entry.id === startLogId)) {
    suffix += 1;
    startLogId = `log_show_start_${suffix}`;
  }
  const startLog: CombatLogEntry = {
    id: startLogId,
    turn: 1,
    text: `The gates open — ${house.length} of the house against ${enemies.length} on the sand. The real-time show begins.`,
    tone: 'neutral',
  };
  const berserkHeir = units.find((unit) => unit.berserk && unit.hp > 0);
  const berserkLog: CombatLogEntry | null = berserkHeir
    ? {
        id: 'log_heir_berserk',
        turn: 1,
        text: `${berserkHeir.name} is seized by battle-fury — the child roars at the lion (+5 attack, −1 armour).`,
        tone: 'warning',
      }
    : null;

  const arenaShow: ArenaShowRuntime = {
    version: 1,
    elapsedMs: 0,
    finished: false,
    sequence: 0,
    fighters,
    pendingStrikes: [],
    hazards,
    liveBets: [],
    liveMarket: { round: 0, lastFallSide: null, lastFallCycle: 0 },
    plan: 'balanced',
    teamBuff: null,
    lastFall: null,
    liveWinnings: 0,
    momentum: 0,
    surgeUntilMs: 0,
    surgeCount: 0,
    handledDeaths: [],
    spectacleDoseCounts: {},
  };

  return {
    ...combat,
    spectacle: true,
    turn: 1,
    combosTriggered: 0,
    enemiesDefeated: 0,
    lastActionEvents: [],
    lastActionSeq: 0,
    units,
    logs: [startLog, ...(berserkLog ? [berserkLog] : []), ...logs].slice(0, MAX_LOGS),
    arenaShow,
  };
}

// ---------------------------------------------------------------------------
// isArenaShowLive
// ---------------------------------------------------------------------------

/** True while the runtime exists, has not finished, and the card is not terminal. */
export function isArenaShowLive(combat: CombatState | null | undefined): boolean {
  if (!combat || !combat.arenaShow) return false;
  if (combat.arenaShow.finished) return false;
  return combat.phase !== 'victory' && combat.phase !== 'defeat';
}

// ---------------------------------------------------------------------------
// liveBookOdds (§1.5)
// ---------------------------------------------------------------------------

function sidePower(units: CombatUnit[], faction: CombatUnit['faction']): number {
  let total = 0;
  for (const unit of units) {
    if (!unit || unit.faction !== faction) continue;
    if (finiteOr(unit.hp, 0) <= 0) continue;
    total += finiteOr(unit.hp, 0) + 3 * finiteOr(unit.attack, 0) + 2 * finiteOr(unit.armor, 0);
  }
  if (!Number.isFinite(total)) return 0;
  return Math.max(0, total);
}

/**
 * Live "next fall" odds from the living roster only:
 * `power = Σ(hp + 3×attack + 2×armor)`; the house side pays when an enemy is
 * the next to fall, the enemy side when a house fighter falls.
 */
export function liveBookOdds(combat: CombatState): ArenaShowOdds {
  const units = combat && Array.isArray(combat.units) ? combat.units.filter(Boolean) : [];
  const housePower = sidePower(units, 'player');
  const enemyPower = sidePower(units, 'enemy');
  const house = round2(clamp(0.75 + enemyPower / Math.max(1, housePower), 1.15, 4.5));
  const enemy = round2(clamp(0.75 + housePower / Math.max(1, enemyPower), 1.15, 4.5));
  return {
    house: Number.isFinite(house) ? house : 1.15,
    enemy: Number.isFinite(enemy) ? enemy : 1.15,
    housePower: Number.isFinite(housePower) ? housePower : 0,
    enemyPower: Number.isFinite(enemyPower) ? enemyPower : 0,
  };
}

// ---------------------------------------------------------------------------
// advanceArenaShow (§1.3)
// ---------------------------------------------------------------------------

/**
 * Simulate up to `dtMs` (capped at 2 s) of the real-time show in 50 ms
 * substeps. Never mutates campaign/combat; returns the same references when
 * the call is invalid, inert, or the show has already finished.
 */
export function advanceArenaShow(
  campaign: CampaignState,
  combat: CombatState,
  dtMs: number
): ArenaShowAdvanceResult {
  const inert = (): ArenaShowAdvanceResult => ({ campaign, combat, events: [], messages: [] });
  if (!combat || typeof combat !== 'object' || !combat.arenaShow) return inert();
  if (combat.arenaShow.finished) return inert();
  if (combat.phase === 'victory' || combat.phase === 'defeat') return inert();
  if (typeof dtMs !== 'number' || !Number.isFinite(dtMs) || dtMs <= 0) return inert();

  const source = combat.arenaShow;
  const totalMs = Math.min(dtMs, ARENA_SHOW_MAX_ADVANCE_MS);

  // ---- clone + sanitize units -------------------------------------------------
  const units: CombatUnit[] = (Array.isArray(combat.units) ? combat.units : [])
    .filter((unit): unit is CombatUnit => Boolean(unit && typeof unit === 'object'))
    .map((unit) => ({ ...unit }));

  for (const unit of units) {
    const hp = finiteOr(unit.hp, 0);
    unit.hp = hp > 0 ? hp : 0;
    unit.maxHp = Math.max(finiteOr(unit.maxHp, unit.hp), unit.hp);
    unit.shield = Math.max(0, finiteOr(unit.shield, 0));
    unit.attack = finiteOr(unit.attack, 0);
    unit.armor = finiteOr(unit.armor, 0);
    if (!Array.isArray(unit.abilityIds)) unit.abilityIds = [];
    if (unit.prime !== null && !(typeof unit.prime === 'string' && PRIMES.has(unit.prime))) {
      unit.prime = null;
    }
    if (unit.prime === undefined) unit.prime = null;
    if (unit.hp > 0) {
      unit.x = clamp(finiteOr(unit.x, ARENA_SHOW_FIELD.minX), ARENA_SHOW_FIELD.minX, ARENA_SHOW_FIELD.maxX);
      unit.y = clamp(finiteOr(unit.y, ARENA_SHOW_FIELD.minY), ARENA_SHOW_FIELD.minY, ARENA_SHOW_FIELD.maxY);
    } else {
      unit.x = clamp(finiteOr(unit.x, ARENA_SHOW_FIELD.minX), ARENA_SHOW_FIELD.minX, ARENA_SHOW_FIELD.maxX);
      unit.y = clamp(finiteOr(unit.y, ARENA_SHOW_FIELD.minY), ARENA_SHOW_FIELD.minY, ARENA_SHOW_FIELD.maxY);
    }
  }

  const unitById = new Map<string, CombatUnit>();
  for (const unit of units) unitById.set(unit.id, unit);
  const isAlive = (unit: CombatUnit | undefined): boolean => Boolean(unit) && finiteOr(unit!.hp, 0) > 0;

  // ---- clone + sanitize runtime ----------------------------------------------
  const previousFighters: Record<string, unknown> = isRecord(source.fighters)
    ? (source.fighters as unknown as Record<string, unknown>)
    : {};
  const fighters: Record<string, ArenaShowFighterState> = {};
  for (const unit of units) {
    const hasPrevious = Object.prototype.hasOwnProperty.call(previousFighters, unit.id);
    if (!hasPrevious && !(finiteOr(unit.hp, 0) > 0)) continue;
    const template = buildArenaShowFighterState(unit, campaign);
    fighters[unit.id] = normalizeFighter(hasPrevious ? previousFighters[unit.id] : undefined, template);
  }

  const pendingStrikes: ArenaShowPendingStrike[] = [];
  const rawStrikes = Array.isArray(source.pendingStrikes) ? source.pendingStrikes : [];
  rawStrikes.forEach((raw, index) => {
    const strike = normalizeStrike(raw, index);
    if (!strike) return;
    if (!isAlive(unitById.get(strike.attackerId))) return;
    if (!isAlive(unitById.get(strike.targetId))) return;
    pendingStrikes.push(strike);
  });

  const hazards: ArenaShowHazard[] = [];
  const rawHazards = Array.isArray(source.hazards) ? source.hazards : [];
  rawHazards.forEach((raw, index) => {
    const hazard = normalizeHazard(raw, index);
    if (hazard) hazards.push(hazard);
  });

  const liveBets: ArenaShowLiveBet[] = [];
  const rawBets = Array.isArray(source.liveBets) ? source.liveBets : [];
  rawBets.forEach((raw, index) => {
    const bet = normalizeBet(raw, index);
    if (bet) liveBets.push(bet);
  });

  const teamBuff = normalizeTeamBuff(source.teamBuff);
  const lastFall = normalizeLastFall(source.lastFall);
  // A legacy runtime without a plan fights as drilled; every advance keeps the
  // field explicit on the returned runtime.
  const plan: ArenaShowPlanId = isArenaShowPlanId(source.plan) ? source.plan : 'balanced';
  const handledDeaths: string[] = [];
  if (Array.isArray(source.handledDeaths)) {
    for (const id of source.handledDeaths) {
      if (typeof id === 'string' && !handledDeaths.includes(id)) handledDeaths.push(id);
    }
  }
  // Wave 94 — accepted dose counts this bout, keyed `${fighterId}::${substance}`.
  // Copied defensively from the save: finite numbers only, positive, floored
  // and capped at SPECTACLE_DOSE_CAP. A fresh show starts from `{}`.
  const spectacleDoseCounts: Record<string, number> = {};
  const rawDoseCounts: unknown = source.spectacleDoseCounts;
  if (rawDoseCounts && typeof rawDoseCounts === 'object' && !Array.isArray(rawDoseCounts)) {
    for (const [key, value] of Object.entries(rawDoseCounts as Record<string, unknown>)) {
      if (key === '__proto__' || key === 'constructor' || key === 'prototype') continue;
      if (typeof value !== 'number' || !Number.isFinite(value)) continue;
      const count = Math.min(SPECTACLE_DOSE_CAP, Math.floor(value));
      if (count > 0) spectacleDoseCounts[key] = count;
    }
  }

  const rt: ArenaShowRuntime = {
    version: 1,
    elapsedMs: Math.max(0, finiteOr(source.elapsedMs, 0)),
    finished: false,
    sequence: Math.max(0, Math.floor(finiteOr(source.sequence, 0))),
    fighters,
    pendingStrikes,
    hazards,
    liveBets,
    liveMarket: normalizeMarket(source.liveMarket),
    plan,
    teamBuff,
    lastFall,
    liveWinnings: Math.max(0, finiteOr(source.liveWinnings, 0)),
    momentum: Math.min(
      ARENA_SHOW_SURGE.threshold - 1,
      Math.max(0, Math.floor(finiteOr(source.momentum, 0)))
    ),
    surgeUntilMs: Math.max(0, finiteOr(source.surgeUntilMs, 0)),
    surgeCount: Math.max(0, Math.floor(finiteOr(source.surgeCount, 0))),
    handledDeaths,
    spectacleDoseCounts,
  };

  // ---- working state -----------------------------------------------------------
  let campaignState = campaign;
  let logs: CombatLogEntry[] = Array.isArray(combat.logs)
    ? combat.logs.filter((entry): entry is CombatLogEntry => Boolean(entry && typeof entry === 'object'))
    : [];
  let turn = Math.max(1, Math.floor(finiteOr(combat.turn, 1)));
  let phase: CombatState['phase'] = combat.phase;
  let combosTriggered = Math.max(0, Math.floor(finiteOr(combat.combosTriggered, 0)));
  let enemiesDefeated = Math.max(0, Math.floor(finiteOr(combat.enemiesDefeated, 0)));
  let finished = false;
  let logCounter = 0;

  const events: CombatVisualEvent[] = [];
  const messages: string[] = [];

  function pushEvent(fields: Omit<CombatVisualEvent, 'id' | 'seq' | 'stepIndex' | 'turn'>): void {
    events.push({ id: '', seq: 0, stepIndex: 0, turn, ...fields });
  }

  function pushLog(text: string, tone: CombatLogEntry['tone']): void {
    let id = `show_log_${Math.round(rt.elapsedMs)}_${logCounter}`;
    while (logs.some((entry) => entry.id === id)) {
      logCounter += 1;
      id = `show_log_${Math.round(rt.elapsedMs)}_${logCounter}`;
    }
    logCounter += 1;
    logs = [{ id, turn, text, tone }, ...logs].slice(0, MAX_LOGS);
  }

  /**
   * Apply one momentum gain/loss, then resolve every crossed threshold. Each
   * 100 banks a Crowd Surge duration (extending an active one), keeping the
   * carry-over remainder. Called from the shared handleDeath path and the
   * house-combo hook so every source counts exactly once.
   */
  function applyMomentum(delta: number): void {
    if (typeof delta !== 'number' || !Number.isFinite(delta) || delta === 0) return;
    // Keep the loop bounded on corrupt saves: a finite value like 1e20 would
    // make repeated subtraction of 100 a no-op in double precision.
    const current = Math.min(
      ARENA_SHOW_SURGE.threshold - 1,
      Math.max(0, Math.floor(finiteOr(rt.momentum, 0)))
    );
    const next = current + delta;
    rt.momentum = Math.max(0, Math.floor(next));
    while (finiteOr(rt.momentum, 0) >= ARENA_SHOW_SURGE.threshold) {
      rt.momentum = Math.max(
        0,
        Math.floor(finiteOr(rt.momentum, 0)) - ARENA_SHOW_SURGE.threshold
      );
      rt.surgeUntilMs =
        Math.max(Math.max(0, finiteOr(rt.surgeUntilMs, 0)), rt.elapsedMs) +
        ARENA_SHOW_SURGE.durationMs;
      rt.surgeCount = Math.max(0, Math.floor(finiteOr(rt.surgeCount, 0))) + 1;
      messages.push(ARENA_SHOW_SURGE_MESSAGE);
      pushLog('Crowd Surge — the mob is on its feet! The house fights on the roar.', 'combo');
    }
  }

  function addToPurse(delta: number): void {
    const d = finiteOr(delta, 0);
    if (d === 0) return;
    const base = campaignState ? finiteOr(campaignState.dinarii, 0) : 0;
    const next = addMoney(base, d);
    if (campaignState) campaignState = { ...campaignState, dinarii: next };
  }

  function applyDamage(victim: CombatUnit, incoming: number): { absorbed: number; killed: boolean } {
    const damage = Math.max(0, finiteOr(incoming, 0));
    const shield = Math.max(0, finiteOr(victim.shield, 0));
    const absorbed = Math.min(shield, damage);
    victim.shield = shield - absorbed;
    const hp = Math.max(0, finiteOr(victim.hp, 0));
    victim.hp = Math.max(0, hp - (damage - absorbed));
    return { absorbed, killed: victim.hp <= 0 };
  }

  /** Fight Plan multiplier on damage *received* by a unit. Enemies are untouched. */
  function incomingPlanMultiplier(victim: CombatUnit): number {
    if (victim.faction !== 'player') return 1;
    if (plan === 'ferocity') return ARENA_SHOW_PLAN_DEFAULTS.ferocityIncoming;
    if (plan === 'discipline') return ARENA_SHOW_PLAN_DEFAULTS.disciplineIncoming;
    return 1;
  }

  /**
   * Hazard and overload-splash damage after the victim's Fight Plan. Unmodified
   * damage keeps the exact legacy value; modified damage is a whole number.
   */
  function planIncomingDamage(victim: CombatUnit, amount: number): number {
    const base = Math.max(0, finiteOr(amount, 0));
    const multiplier = incomingPlanMultiplier(victim);
    if (multiplier === 1) return base;
    const scaled = base * multiplier;
    return Number.isFinite(scaled) ? Math.max(0, Math.round(scaled)) : 0;
  }

  function resolveFall(victim: CombatUnit): void {
    const fallenSide: ArenaShowSide = victim.faction === 'enemy' ? 'enemy' : 'house';
    const winningSide: ArenaShowSide = fallenSide === 'enemy' ? 'house' : 'enemy';
    const round = rt.liveMarket.round;
    let wonTotal = 0;
    let anyWon = false;
    let anyLost = false;
    for (const bet of rt.liveBets) {
      if (!bet || bet.settled || bet.round !== round) continue;
      const won = bet.side === winningSide;
      bet.settled = true;
      bet.won = won;
      if (won) {
        const payout = safePayout(bet.amount, bet.odds);
        bet.payout = payout;
        wonTotal += payout;
        anyWon = true;
      } else {
        bet.payout = 0;
        anyLost = true;
      }
    }
    if (anyWon) {
      rt.liveWinnings = addMoney(rt.liveWinnings, wonTotal);
      addToPurse(wonTotal);
      messages.push(`The fall pays your live ticket: +${wonTotal} DA.`);
    }
    if (anyLost) messages.push('Your live ticket is lost.');
    rt.liveMarket = { round: round + 1, lastFallSide: winningSide, lastFallCycle: turn };
    rt.lastFall = {
      side: fallenSide,
      victimId: victim.id,
      victimName: typeof victim.name === 'string' && victim.name ? victim.name : 'Fighter',
      cycle: turn,
    };
  }

  interface StrikeMeta {
    attackerId: string;
    strikeId: string;
    attackStyle: string;
    isRanged: boolean;
  }

  function handleDeath(victim: CombatUnit, element: ElementType, meta?: StrikeMeta): void {
    victim.hp = 0;
    victim.prime = null;
    const handled = rt.handledDeaths ?? (rt.handledDeaths = []);
    if (handled.includes(victim.id)) return; // the fall was already emitted/settled
    handled.push(victim.id);
    if (victim.faction === 'enemy') enemiesDefeated += 1;
    pushEvent({
      kind: 'defeat',
      unitId: victim.id,
      element,
      toX: finiteOr(victim.x, 0),
      toY: finiteOr(victim.y, 0),
      ...(meta ?? {}),
    });
    pushLog(
      victim.faction === 'enemy'
        ? `${victim.name ?? 'An enemy'} falls on the sand.`
        : `${victim.name ?? 'A house fighter'} falls on the sand.`,
      victim.faction === 'enemy' ? 'victory' : 'warning'
    );
    resolveFall(victim);
    applyMomentum(
      victim.faction === 'enemy'
        ? ARENA_SHOW_MOMENTUM_GAIN.houseFall
        : -ARENA_SHOW_MOMENTUM_GAIN.enemyFallLoss
    );
  }

  /**
   * Run the normal death/fall settlement for units that were killed outside
   * the engine (an overdose, sabotage, a removed HP bar, a corrupt save).
   * `handledDeaths` makes this exactly once per victim across substeps/calls.
   */
  function settleUnhandledDeaths(): void {
    const handled = rt.handledDeaths ?? (rt.handledDeaths = []);
    for (const unit of units) {
      if (finiteOr(unit.hp, 0) > 0) continue;
      if (handled.includes(unit.id)) continue;
      handleDeath(unit, 'physical');
    }
  }

  function finishShow(nextPhase: 'victory' | 'defeat'): void {
    phase = nextPhase;
    rt.finished = true;
    rt.pendingStrikes = [];
    rt.teamBuff = null;
    // Unsettled tickets exist only when a show ends without a fall: refund once.
    let refunded = 0;
    for (const bet of rt.liveBets) {
      if (!bet || bet.settled) continue;
      const amount = Math.max(0, finiteOr(bet.amount, 0));
      bet.settled = true;
      bet.won = false;
      bet.payout = amount;
      refunded += amount;
    }
    if (refunded > 0) addToPurse(refunded);
    turn = Math.max(turn, 1 + Math.floor(Math.max(0, finiteOr(rt.elapsedMs, 0)) / 8000));
    pushLog(
      nextPhase === 'victory'
        ? 'The sand falls silent — victory for the house.'
        : 'The sand falls silent — defeat for the house.',
      nextPhase === 'victory' ? 'victory' : 'warning'
    );
    finished = true;
  }

  function checkFinish(): boolean {
    if (finished) return true;
    let houseAlive = false;
    let enemyAlive = false;
    for (const unit of units) {
      if (finiteOr(unit.hp, 0) <= 0) continue;
      if (unit.faction === 'enemy') enemyAlive = true;
      else if (unit.faction === 'player') houseAlive = true;
    }
    if (houseAlive && enemyAlive) return false;
    // A mutual wipe is a defeat: the house falling takes precedence.
    finishShow(houseAlive ? 'victory' : 'defeat');
    return true;
  }

  // ---- strike resolution --------------------------------------------------------
  function resolveStrike(strike: ArenaShowPendingStrike): void {
    const target = unitById.get(strike.targetId);
    if (!target || finiteOr(target.hp, 0) <= 0) return;
    const attacker = unitById.get(strike.attackerId);
    const attackerName = attacker && typeof attacker.name === 'string' && attacker.name ? attacker.name : 'The attacker';
    const targetName = typeof target.name === 'string' && target.name ? target.name : 'the target';
    const targetFighter = rt.fighters[target.id];
    const meta: StrikeMeta = {
      attackerId: strike.attackerId,
      strikeId: strike.id,
      attackStyle: strike.style,
      isRanged: strike.isRanged,
    };

    const combo = resolveElementalCombo(target.prime ?? null, strike.element);
    const incomingMultiplier = incomingPlanMultiplier(target);
    const multiplied =
      finiteOr(strike.damage, 0) * incomingMultiplier * (combo ? combo.multiplier : 1);
    let finalDamage = Number.isFinite(multiplied) ? Math.round(multiplied) : 0;
    // The established minimum of 3 is kept for a plan-modified house victim.
    if (incomingMultiplier !== 1) finalDamage = Math.max(3, finalDamage);
    const { absorbed, killed } = applyDamage(target, finalDamage);
    const toX = finiteOr(target.x, 0);
    const toY = finiteOr(target.y, 0);

    let appliedPrime: ElementalPrime | undefined;
    if (combo) {
      target.prime = null;
    } else {
      const prime = primeForElement(strike.element);
      if (prime) {
        target.prime = prime;
        if (killed) target.prime = null;
        else appliedPrime = prime;
      }
    }

    pushEvent({
      kind: 'hit',
      unitId: target.id,
      targetUnitId: target.id,
      fromX: strike.fromX,
      fromY: strike.fromY,
      toX,
      toY,
      element: strike.element,
      damage: finalDamage,
      shieldDamage: absorbed,
      label: strike.label,
      isAoE: strike.isHeavy,
      defeated: killed,
      ...meta,
      ...(appliedPrime ? { appliedPrime } : {}),
    });

    if (combo) {
      combosTriggered += 1;
      // Only a house attacker's detonated combo feeds the mob (Wave 10).
      if (attacker && attacker.faction === 'player') {
        applyMomentum(ARENA_SHOW_MOMENTUM_GAIN.houseCombo);
      }
      if (combo.comboId === 'superconduct' && targetFighter) {
        targetFighter.stunnedMs = Math.max(finiteOr(targetFighter.stunnedMs, 0), 1200);
      }
      pushEvent({
        kind: 'combo',
        unitId: strike.attackerId,
        targetUnitId: target.id,
        comboId: combo.comboId,
        element: strike.element,
        fromX: strike.fromX,
        fromY: strike.fromY,
        toX,
        toY,
        damage: finalDamage,
        shieldDamage: absorbed,
        label: combo.name,
        ...meta,
        ...(combo.comboId === 'superconduct' ? { stunApplied: true } : {}),
      });
    }

    if (strike.isHeavy) {
      pushLog(`${attackerName}'s power strike hits ${targetName} for ${finalDamage}.`, 'warning');
    }
    if (combo) pushLog(`${attackerName} triggers ${combo.name} on ${targetName}!`, 'combo');
    if (killed) handleDeath(target, strike.element, meta);

    if (combo && combo.comboId === 'overload') {
      const hostileFaction: CombatUnit['faction'] = attacker
        ? attacker.faction === 'player'
          ? 'enemy'
          : 'player'
        : target.faction === 'player'
          ? 'enemy'
          : 'player';
      for (const other of units) {
        if (other.id === target.id) continue;
        if (other.faction !== hostileFaction) continue;
        if (finiteOr(other.hp, 0) <= 0) continue;
        const distance = Math.hypot(finiteOr(other.x, 0) - toX, finiteOr(other.y, 0) - toY);
        if (!(distance <= OVERLOAD_SPLASH_RADIUS + 1e-9)) continue;
        const splashDamage = planIncomingDamage(other, OVERLOAD_SPLASH_DAMAGE);
        const splash = applyDamage(other, splashDamage);
        pushEvent({
          kind: 'hit',
          unitId: other.id,
          targetUnitId: other.id,
          fromX: toX,
          fromY: toY,
          toX: finiteOr(other.x, 0),
          toY: finiteOr(other.y, 0),
          element: strike.element,
          damage: splashDamage,
          shieldDamage: splash.absorbed,
          label: 'Overload splash',
          isAoE: true,
          isSplash: true,
          defeated: splash.killed,
          ...meta,
        });
        if (splash.killed) handleDeath(other, strike.element, meta);
      }
    }
  }

  // ---- hazard ticks --------------------------------------------------------------
  function tickHazards(): void {
    for (const hazard of rt.hazards) {
      if (finished) return;
      const tickAt = finiteOr(hazard.nextTickAtMs, 0);
      if (!(rt.elapsedMs >= tickAt)) continue;
      hazard.nextTickAtMs = rt.elapsedMs + HAZARD_TICK_MS;
      const hx = finiteOr(hazard.x, 0);
      const hy = finiteOr(hazard.y, 0);
      const radius = Math.max(0, finiteOr(hazard.radius, 0));
      const damage = Math.max(0, finiteOr(hazard.damage, 0));
      const victims: CombatUnit[] = [];
      for (const unit of units) {
        if (finiteOr(unit.hp, 0) <= 0) continue;
        const distance = Math.hypot(finiteOr(unit.x, 0) - hx, finiteOr(unit.y, 0) - hy);
        if (distance <= radius + 1e-9) victims.push(unit);
      }
      for (const victim of victims) {
        if (finiteOr(victim.hp, 0) <= 0) continue;
        const victimDamage = planIncomingDamage(victim, damage);
        const { absorbed, killed } = applyDamage(victim, victimDamage);
        pushEvent({
          kind: 'hit',
          unitId: victim.id,
          targetUnitId: victim.id,
          fromX: hx,
          fromY: hy,
          toX: finiteOr(victim.x, 0),
          toY: finiteOr(victim.y, 0),
          element: 'pyro',
          damage: victimDamage,
          shieldDamage: absorbed,
          label: 'Burning oil',
          isAoE: true,
          defeated: killed,
        });
        if (killed) handleDeath(victim, 'pyro');
      }
      if (checkFinish()) return;
    }
  }

  // ---- fighter AI -----------------------------------------------------------------
  function separateUnits(): void {
    const living = units.filter((unit) => finiteOr(unit.hp, 0) > 0);
    for (let pass = 0; pass < 3; pass += 1) {
      for (let i = 0; i < living.length; i += 1) {
        for (let j = i + 1; j < living.length; j += 1) {
          const a = living[i];
          const b = living[j];
          if (finiteOr(a.hp, 0) <= 0 || finiteOr(b.hp, 0) <= 0) continue;
          const ax = finiteOr(a.x, 0);
          const ay = finiteOr(a.y, 0);
          const bx = finiteOr(b.x, 0);
          const by = finiteOr(b.y, 0);
          const dx = bx - ax;
          const dy = by - ay;
          const distance = Math.hypot(dx, dy);
          if (distance >= MIN_SEPARATION) continue;
          if (distance < 1e-6) {
            // Exact overlap: nudge apart on a deterministic axis, then the other.
            const movedX = clamp(bx + MIN_SEPARATION, ARENA_SHOW_FIELD.minX, ARENA_SHOW_FIELD.maxX);
            if (movedX !== ax) {
              b.x = movedX;
            } else {
              const movedY = clamp(by + MIN_SEPARATION, ARENA_SHOW_FIELD.minY, ARENA_SHOW_FIELD.maxY);
              if (movedY !== ay) {
                b.y = movedY;
              } else {
                a.x = clamp(ax - MIN_SEPARATION, ARENA_SHOW_FIELD.minX, ARENA_SHOW_FIELD.maxX);
                a.y = clamp(ay - MIN_SEPARATION, ARENA_SHOW_FIELD.minY, ARENA_SHOW_FIELD.maxY);
              }
            }
            continue;
          }
          const nx = dx / distance;
          const ny = dy / distance;
          const push = (MIN_SEPARATION - distance) / 2;
          a.x = clamp(ax - nx * push, ARENA_SHOW_FIELD.minX, ARENA_SHOW_FIELD.maxX);
          a.y = clamp(ay - ny * push, ARENA_SHOW_FIELD.minY, ARENA_SHOW_FIELD.maxY);
          b.x = clamp(bx + nx * push, ARENA_SHOW_FIELD.minX, ARENA_SHOW_FIELD.maxX);
          b.y = clamp(by + ny * push, ARENA_SHOW_FIELD.minY, ARENA_SHOW_FIELD.maxY);
        }
      }
    }
  }

  function updateFighters(stepMs: number, now: number): void {
    const dtSeconds = stepMs / 1000;
    for (const unit of units) {
      if (finished) return;
      if (finiteOr(unit.hp, 0) <= 0) continue;
      const fighter = rt.fighters[unit.id];
      if (!fighter) continue;
      const hostileFaction: CombatUnit['faction'] = unit.faction === 'enemy' ? 'player' : 'enemy';
      const enemies = units.filter(
        (other) => other !== unit && other.faction === hostileFaction && finiteOr(other.hp, 0) > 0
      );
      if (enemies.length === 0) continue;

      let target: CombatUnit | undefined = fighter.targetId
        ? enemies.find((enemy) => enemy.id === fighter.targetId)
        : undefined;
      if (!target) {
        const scored = enemies
          .map((enemy) => ({
            enemy,
            distance: Math.hypot(
              finiteOr(enemy.x, 0) - finiteOr(unit.x, 0),
              finiteOr(enemy.y, 0) - finiteOr(unit.y, 0)
            ),
          }))
          .sort((a, b) => {
            if (a.distance !== b.distance) return a.distance - b.distance;
            const hpA = finiteOr(a.enemy.hp, 0);
            const hpB = finiteOr(b.enemy.hp, 0);
            if (hpA !== hpB) return hpA - hpB;
            return compareIds(a.enemy.id, b.enemy.id);
          });
        target = scored.length > 0 ? scored[0].enemy : undefined;
        if (!target) continue;
        fighter.targetId = target.id;
      }

      unit.facing = finiteOr(target.x, 0) >= finiteOr(unit.x, 0) ? 'right' : 'left';
      if (finiteOr(fighter.stunnedMs, 0) > 0) continue;

      const isHouse = unit.faction === 'player';
      const buffKind = isHouse && rt.teamBuff ? rt.teamBuff.kind : null;
      const haste = finiteOr(fighter.hasteMs, 0) > 0;
      const surgeActive = isHouse && now < Math.max(0, finiteOr(rt.surgeUntilMs, 0));
      const moveMult =
        (haste ? 1 + HASTE_BONUS : 1) *
        (buffKind === 'laurels' || buffKind === 'chant' ? 1 + BUFF_MOVE_BONUS : 1) *
        (surgeActive ? ARENA_SHOW_SURGE.moveSpeedMultiplier : 1);
      const planRateMult = isHouse
        ? plan === 'discipline'
          ? ARENA_SHOW_PLAN_DEFAULTS.disciplineAttackRate
          : plan === 'spectacle'
            ? ARENA_SHOW_PLAN_DEFAULTS.spectacleAttackRate
            : 1
        : 1;
      const rateMult =
        (haste ? 1 + HASTE_BONUS : 1) *
        (buffKind === 'chant' ? 1 + CHANT_RATE_BONUS : 1) *
        planRateMult *
        (surgeActive ? ARENA_SHOW_SURGE.attackRateMultiplier : 1);
      const damageMult =
        Math.max(0, finiteOr(fighter.damageMultiplier, 1)) *
        (buffKind === 'laurels' ? 1 + LAURELS_DAMAGE_BONUS : 1);
      const planOutgoing =
        isHouse && plan === 'ferocity' ? ARENA_SHOW_PLAN_DEFAULTS.ferocityOutgoing : 1;
      const surgeOutgoing = surgeActive ? ARENA_SHOW_SURGE.damageMultiplier : 1;

      const ux = finiteOr(unit.x, 0);
      const uy = finiteOr(unit.y, 0);
      const tx = finiteOr(target.x, 0);
      const ty = finiteOr(target.y, 0);
      const dist = Math.hypot(tx - ux, ty - uy);
      const range = Math.max(0, finiteOr(fighter.attackRange, 0));

      if (dist <= range + 1e-9) {
        if (finiteOr(fighter.cooldownMs, 0) > 0) continue;

        const attacksMade = Math.max(0, Math.floor(finiteOr(fighter.attacksMade, 0))) + 1;
        fighter.attacksMade = attacksMade;
        const baseEvery = Math.max(1, Math.floor(finiteOr(fighter.specialEvery, 1)));
        const every =
          isHouse && plan === 'spectacle'
            ? Math.max(
                2,
                baseEvery - ARENA_SHOW_PLAN_DEFAULTS.spectaclePowerStrikeShift
              )
            : baseEvery;
        const special = attacksMade % every === 0;
        const style = fighter.attackStyle;
        const isCaster = style === 'cast';
        const element: ElementType = special || isCaster ? fighter.specialElement : 'physical';
        const isRanged = style === 'cast' || style === 'bolt';
        const jitter = hashString(`${unit.id}|${attacksMade}|${turn}`) / 4294967296;
        const raw =
          Math.max(0, finiteOr(unit.attack, 0)) *
          (special ? 1.5 : 1) *
          damageMult *
          planOutgoing *
          surgeOutgoing *
          (0.92 + 0.16 * jitter);
        // Armour mitigation first, then the show-pacing damage scale (the
        // established minimum of 3 is kept on both sides of the scale).
        const mitigated = Number.isFinite(raw)
          ? Math.max(3, Math.round(raw - finiteOr(target.armor, 0) * 0.8))
          : 3;
        const scaled = Math.round(mitigated * ARENA_SHOW_DAMAGE_SCALE);
        const damage = Math.max(3, Number.isFinite(scaled) ? scaled : 3);
        const sequence = rt.sequence + 1;
        rt.sequence = sequence;
        const strikeId = `show_strike_${sequence}`;
        const label = `${attacksMade} ${fighter.weaponLabel} ${style}${special ? ' — power strike' : ''}`;
        // Wave 95 (W2-ARENA-CONTACT-01) — the hit lands on the attacker's
        // authored contact key, not a per-kind guess. `contactMsForShowStyle`
        // reads the strike key from the procedural attack clip tables
        // (actorAnimator.ts) and adds no power-strike surcharge: a special
        // hits on the same frame of the same swing as a basic.
        const dueAtMs = now + contactMsForShowStyle(style, isBeastUnit(unit) ? 'quadruped' : 'humanoid');
        fighter.cooldownMs = Math.max(
          1,
          Math.round(
            (Math.max(1, finiteOr(fighter.attackIntervalMs, 1000)) * (special ? 1.35 : 1)) / rateMult
          )
        );
        rt.pendingStrikes.push({
          id: strikeId,
          dueAtMs,
          attackerId: unit.id,
          targetId: target.id,
          fromX: ux,
          fromY: uy,
          targetX: tx,
          targetY: ty,
          element,
          style,
          isRanged,
          isHeavy: special,
          isSpecial: special,
          damage,
          label,
        });
        pushEvent({
          kind: 'attack',
          unitId: unit.id,
          targetUnitId: target.id,
          fromX: ux,
          fromY: uy,
          toX: tx,
          toY: ty,
          element,
          label,
          isAoE: special,
          attackerId: unit.id,
          strikeId,
          isRanged,
          attackStyle: style,
        });
        continue;
      }

      // Out of range: close the distance, adding a soft separation push.
      const stepLength = Math.max(0, finiteOr(fighter.moveSpeed, 0)) * dtSeconds * moveMult;
      if (dist <= 1e-9) continue;
      const dirX = (tx - ux) / dist;
      const dirY = (ty - uy) / dist;
      let pushX = 0;
      let pushY = 0;
      for (const other of units) {
        if (other === unit || finiteOr(other.hp, 0) <= 0) continue;
        let ox = ux - finiteOr(other.x, 0);
        let oy = uy - finiteOr(other.y, 0);
        const otherDistance = Math.hypot(ox, oy);
        if (otherDistance >= SEPARATION_RADIUS) continue;
        if (otherDistance < 1e-6) {
          const angle = (hashString(`${unit.id}|${other.id}`) % 3600) * (Math.PI * 2 / 3600);
          pushX += Math.cos(angle) * (SEPARATION_RADIUS * 0.35);
          pushY += Math.sin(angle) * (SEPARATION_RADIUS * 0.35);
        } else {
          const strength = (SEPARATION_RADIUS - otherDistance) * 0.35;
          pushX += (ox / otherDistance) * strength;
          pushY += (oy / otherDistance) * strength;
        }
      }
      const pushLength = Math.hypot(pushX, pushY);
      if (pushLength > 0.12) {
        pushX = (pushX / pushLength) * 0.12;
        pushY = (pushY / pushLength) * 0.12;
      }
      unit.x = clamp(ux + dirX * stepLength + pushX, ARENA_SHOW_FIELD.minX, ARENA_SHOW_FIELD.maxX);
      unit.y = clamp(uy + dirY * stepLength + pushY, ARENA_SHOW_FIELD.minY, ARENA_SHOW_FIELD.maxY);
    }
    separateUnits();
  }

  // ---- one fixed substep -----------------------------------------------------------
  function stepOnce(stepMs: number): void {
    rt.elapsedMs = Math.max(0, finiteOr(rt.elapsedMs, 0)) + stepMs;
    const now = rt.elapsedMs;
    turn = Math.max(turn, 1 + Math.floor(now / 8000));

    // hazards past a finite expiry are gone; expiresAtMs === 0 lasts the show
    rt.hazards = rt.hazards.filter((hazard) => {
      const expiry = finiteOr(hazard.expiresAtMs, 0);
      return expiry === 0 || now <= expiry;
    });
    if (rt.teamBuff && now > finiteOr(rt.teamBuff.expiresAtMs, 0)) rt.teamBuff = null;

    for (const key of Object.keys(rt.fighters)) {
      const fighter = rt.fighters[key];
      if (!fighter) continue;
      fighter.cooldownMs = Math.max(0, finiteOr(fighter.cooldownMs, 0) - stepMs);
      fighter.stunnedMs = Math.max(0, finiteOr(fighter.stunnedMs, 0) - stepMs);
      fighter.hasteMs = Math.max(0, finiteOr(fighter.hasteMs, 0) - stepMs);
    }

    // Kills that happened outside the engine (overdose, sabotage, corrupt HP)
    // still get a real fall, defeat event, and live-book settlement — once.
    settleUnhandledDeaths();
    // A side already wiped ends here (mutual wipe is a defeat).
    if (checkFinish()) return;

    // A telegraphed blow cannot land from or into a corpse.
    rt.pendingStrikes = rt.pendingStrikes.filter(
      (strike) => isAlive(unitById.get(strike.attackerId)) && isAlive(unitById.get(strike.targetId))
    );
    const due = rt.pendingStrikes
      .filter((strike) => finiteOr(strike.dueAtMs, 0) <= now)
      .sort((a, b) => finiteOr(a.dueAtMs, 0) - finiteOr(b.dueAtMs, 0) || compareIds(a.id, b.id));
    if (due.length > 0) {
      rt.pendingStrikes = rt.pendingStrikes.filter((strike) => finiteOr(strike.dueAtMs, 0) > now);
      for (const strike of due) {
        if (finished) break;
        resolveStrike(strike);
        if (checkFinish()) break;
      }
      if (finished) return;
    }

    tickHazards();
    if (finished) return;

    updateFighters(stepMs, now);
    checkFinish();
  }

  // ---- fixed-step loop ----------------------------------------------------------------
  let remaining = totalMs;
  let guard = 0;
  while (remaining > 0 && !finished && guard < 64) {
    const stepMs = Math.min(ARENA_SHOW_STEP_MS, remaining);
    remaining -= stepMs;
    guard += 1;
    stepOnce(stepMs);
    if (finished) break;
  }

  const returnedCombat: CombatState = {
    ...combat,
    units,
    logs,
    turn,
    phase,
    combosTriggered,
    enemiesDefeated,
    arenaShow: rt,
  };
  if (events.length > 0) {
    const seq = Math.max(0, Math.floor(finiteOr(combat.lastActionSeq, 0))) + 1;
    events.forEach((event, index) => {
      event.seq = seq;
      event.stepIndex = index;
      event.id = `show_${seq}_${index}`;
    });
    returnedCombat.lastActionSeq = seq;
    returnedCombat.lastActionEvents = events;
  }

  return { campaign: campaignState, combat: returnedCombat, events, messages };
}

// ---------------------------------------------------------------------------
// Live book — placeArenaShowLiveBet / refundArenaShowBets (§1.5)
// ---------------------------------------------------------------------------

const liveBetRefusal = (
  campaign: CampaignState,
  combat: CombatState,
  message: string
): { ok: boolean; campaign: CampaignState; combat: CombatState; message: string; odds: number; payout: number } => ({
  ok: false,
  campaign,
  combat,
  message,
  odds: 0,
  payout: 0,
});

/**
 * Place a live "next fall" ticket. Refusals return `ok:false` and the same
 * campaign/combat references; a placed ticket deducts the stake once, locks
 * the current odds, and prunes settled history to the newest 24 tickets.
 */
export function placeArenaShowLiveBet(
  campaign: CampaignState,
  combat: CombatState,
  side: ArenaShowSide,
  amount: number
): { ok: boolean; campaign: CampaignState; combat: CombatState; message: string; odds: number; payout: number } {
  if (!campaign || !combat) return liveBetRefusal(campaign, combat, 'No live arena show is taking wagers.');
  const runtime = combat.arenaShow;
  if (!runtime || runtime.finished || combat.phase !== 'player' || !isArenaShowLive(combat)) {
    return liveBetRefusal(campaign, combat, 'No live arena show is taking wagers.');
  }
  if (side !== 'house' && side !== 'enemy') {
    return liveBetRefusal(campaign, combat, 'The live book takes the house or its enemies.');
  }
  if (typeof amount !== 'number' || !Number.isFinite(amount) || !Number.isInteger(amount)) {
    return liveBetRefusal(campaign, combat, 'The live book takes whole dinarii.');
  }
  if (amount < WAGER_LIMITS.min || amount > WAGER_LIMITS.max) {
    return liveBetRefusal(
      campaign,
      combat,
      `The live book takes between ${WAGER_LIMITS.min} and ${WAGER_LIMITS.max} DA on one ticket.`
    );
  }
  const purse = finiteOr(campaign.dinarii, 0);
  const stakeCap = Math.floor(purse * WAGER_LIMITS.maxShare);
  if (amount > stakeCap) {
    return liveBetRefusal(
      campaign,
      combat,
      `A live ticket may stake at most a quarter of the purse (${Math.max(0, stakeCap)} DA).`
    );
  }

  const existing = Array.isArray(runtime.liveBets)
    ? runtime.liveBets.filter((bet): bet is ArenaShowLiveBet => Boolean(bet && typeof bet === 'object'))
    : [];
  const openCount = existing.filter((bet) => !bet.settled).length;
  if (openCount >= ARENA_SHOW_LIVE_BET_OPEN_CAP) {
    return liveBetRefusal(
      campaign,
      combat,
      `The live book already holds ${ARENA_SHOW_LIVE_BET_OPEN_CAP} open tickets.`
    );
  }

  const odds = liveBookOdds(combat)[side];
  const payout = safePayout(amount, odds);
  const sequence = Math.max(0, Math.floor(finiteOr(runtime.sequence, 0))) + 1;
  const round = Math.max(0, Math.floor(finiteOr(runtime.liveMarket?.round, 0)));
  const ticket: ArenaShowLiveBet = {
    id: `livebet_${sequence}`,
    round,
    side,
    amount,
    odds,
    settled: false,
  };

  let nextBets = [...existing, ticket];
  // Keep every open ticket and the newest 24 settled tickets, in order.
  let settledKept = 0;
  const keptReversed: ArenaShowLiveBet[] = [];
  for (let i = nextBets.length - 1; i >= 0; i -= 1) {
    const bet = nextBets[i];
    if (!bet.settled) {
      keptReversed.push(bet);
    } else if (settledKept < MAX_SETTLED_LIVE_BETS) {
      settledKept += 1;
      keptReversed.push(bet);
    }
  }
  nextBets = keptReversed.reverse();

  const nextCampaign: CampaignState = { ...campaign, dinarii: purse - amount };
  const nextCombat: CombatState = {
    ...combat,
    arenaShow: { ...runtime, sequence, liveBets: nextBets },
  };
  const sideName = side === 'house' ? 'house' : 'enemies';
  return {
    ok: true,
    campaign: nextCampaign,
    combat: nextCombat,
    message: `Live ticket: ${amount} DA on the ${sideName} at ${odds.toFixed(2)}x — pays ${payout} DA if the next ${
      side === 'house' ? 'enemy' : 'house fighter'
    } falls.`,
    odds,
    payout,
  };
}

/**
 * Refund every unsettled live ticket once, marking it settled with
 * `won:false, payout:amount`. With nothing to refund the inputs come back
 * untouched.
 */
export function refundArenaShowBets(
  campaign: CampaignState,
  combat: CombatState
): { campaign: CampaignState; combat: CombatState; refunded: number } {
  const runtime = combat && combat.arenaShow;
  if (!combat || !runtime || !Array.isArray(runtime.liveBets)) {
    return { campaign, combat, refunded: 0 };
  }
  let refunded = 0;
  let changed = false;
  const nextBets: ArenaShowLiveBet[] = [];
  runtime.liveBets.forEach((raw, index) => {
    const bet = normalizeBet(raw, index);
    if (!bet) return;
    if (bet.settled) {
      nextBets.push(bet);
      return;
    }
    changed = true;
    const ticketAmount = bet.amount;
    refunded += ticketAmount;
    nextBets.push({ ...bet, settled: true, won: false, payout: ticketAmount });
  });
  if (!changed) return { campaign, combat, refunded: 0 };
  const nextCampaign: CampaignState =
    refunded > 0 && campaign
      ? { ...campaign, dinarii: addMoney(finiteOr(campaign.dinarii, 0), refunded) }
      : campaign;
  const nextCombat: CombatState = {
    ...combat,
    arenaShow: { ...runtime, liveBets: nextBets },
  };
  return { campaign: nextCampaign, combat: nextCombat, refunded };
}
