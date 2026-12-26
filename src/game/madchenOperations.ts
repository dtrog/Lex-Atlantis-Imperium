/**
 * The Atlantis Mädchen — from first blood to the silent knife.
 *
 * Bloodlust is a girl's hunger, not her fuel. It climbs on its own every cycle
 * once she has tasted blood, is fed by every arena victory and by the sand
 * itself, and is spent by covert work beyond the walls. Left to rise it tips
 * her into the berserk fugue where the keeper can no longer reach her.
 * Everything is persisted on the heir, so legacy saves start cold at zero.
 */
import type {
  CampaignState,
  DeedKind,
  DynastyHeir,
  MadchenFamilicideRecord,
  MadchenOperationRecord,
  NationState,
  PolityChronicleEntry,
  PropagandaBelief,
} from './types';
import { recordDeed } from './deedsEngine';
import { chanceryVeilChanceBonus, chanceryVeilHeatDelta } from './chanceryVeil';
import { MADCHEN_NOTORIETY_MAX, MADCHEN_OPERATION_NOTORIETY, madchenNotoriety } from './madchenHell';
import { MADCHEN_KEEPER_BERSERK, hashUnit, madchenKeeperFailing } from './madchenKeeper';
import { madchenSilenceOpChanceBonus } from './madchenTraining';
import { madchenLegendHeatDecay } from './warProfessionEngine';
import { consumeSentient } from './beastLabEngine';
import { resolveFamilyExecutionTarget, type FamilyExecutionTarget } from './familyRelationships';

export const MADCHEN_BLOODLUST_MAX = 100;
export const MADCHEN_FIRST_BLOOD_GAIN = 22;
/** Ordinary arena victories feed the hunger too (doctrine: every later win adds eight). */
export const MADCHEN_VICTORY_SATIATION = 8;
/** @deprecated Legacy alias — an ordinary arena win now feeds hunger exactly as this name says. */
export const MADCHEN_VICTORY_GAIN = MADCHEN_VICTORY_SATIATION;
/** Above the rung's price, every further point of bloodlust raises the odds (doctrine: chance rises with her bloodlust). */
export const MADCHEN_BLOODLUST_CHANCE_PER_POINT = 0.004;
/** @deprecated Legacy name — kept so older imports compile; the sign has been reversed. */
export const MADCHEN_EXCESS_PENALTY_PER_BLOODLUST = MADCHEN_BLOODLUST_CHANCE_PER_POINT;
export const MADCHEN_MAX_HEAT = 100;
export const MADCHEN_OPERATION_HEAT_LOCK = 80;
export const MADCHEN_HEAT_DECAY_PER_CYCLE = 8;

export type MadchenOperationKind = MadchenOperationRecord['kind'];

export interface MadchenOperationDef {
  kind: MadchenOperationKind;
  label: string;
  cost: number;
  baseChance: number;
  bloodCost: number;
  /** DA the fence pays on a sealed deed only — a failed attempt loses both the coin and the purse. */
  purse: number;
  description: string;
}

/** Ordered ladder: sabotage seeds the cell, bombing breaks the square, the knife ends the ruler. */
export const MADCHEN_OPERATIONS: readonly MadchenOperationDef[] = [
  {
    kind: 'sabotage',
    label: 'Sabotage',
    cost: 45,
    baseChance: 0.62,
    bloodCost: 15,
    purse: 55,
    description: 'Cut the grain roads and the garrison payroll. −10 stability, +5 infiltration.',
  },
  {
    kind: 'bombing',
    label: 'Bombing',
    cost: 90,
    baseChance: 0.52,
    bloodCost: 25,
    purse: 130,
    description: 'After a successful sabotage: a night of fire in the forum. −20 stability, −8 garrison.',
  },
  {
    kind: 'assassination',
    label: 'Assassination',
    cost: 150,
    baseChance: 0.42,
    bloodCost: 40,
    purse: 270,
    description: 'After sabotage and bombing: the Regulator does not wake. +25 heat, +10 notoriety.',
  },
  {
    kind: 'kidnapping',
    label: 'Kidnapping',
    cost: 70,
    baseChance: 0.58,
    bloodCost: 20,
    purse: 90,
    description: 'Take a foreign magistrate off the street and hold him for silence. −8 stability, +6 infiltration.',
  },
  {
    kind: 'arson',
    label: 'Arson',
    cost: 80,
    baseChance: 0.55,
    bloodCost: 22,
    purse: 110,
    description: 'Burn the granaries and the barracks stores in one night. −12 stability, −6 garrison.',
  },
  {
    kind: 'garrison_turn',
    label: 'Garrison Turn',
    cost: 120,
    baseChance: 0.48,
    bloodCost: 30,
    purse: 190,
    description: 'Buy the watch or break its oath: a foreign garrison changes masters. −15 garrison, +10 infiltration.',
  },
  {
    kind: 'spectacle_execution',
    label: 'Spectacle Execution',
    cost: 140,
    baseChance: 0.45,
    bloodCost: 45,
    purse: 235,
    description: 'Stage a killing in the foreigners’ own arena: the Regulator is publicly shamed. −20 stability, +18 notoriety.',
  },
];

/**
 * Success-side effects on the target nation, one table instead of nested
 * ternaries. Failure leaves the nation untouched (only heat and coin move).
 */
const MADCHEN_OPERATION_NATION_DELTAS: Readonly<
  Record<MadchenOperationKind, { stability: number; infiltration: number; garrisonPower: number }>
> = {
  sabotage: { stability: 10, infiltration: 5, garrisonPower: 0 },
  bombing: { stability: 20, infiltration: 8, garrisonPower: 8 },
  assassination: { stability: 25, infiltration: 0, garrisonPower: 0 },
  kidnapping: { stability: 8, infiltration: 6, garrisonPower: 0 },
  arson: { stability: 12, infiltration: 0, garrisonPower: 6 },
  garrison_turn: { stability: 0, infiltration: 10, garrisonPower: 15 },
  spectacle_execution: { stability: 20, infiltration: 0, garrisonPower: 0 },
};

const NO_NATION_DELTA = { stability: 0, infiltration: 0, garrisonPower: 0 };

/** Heat added on a successful operation; every failure adds a flat 14. */
const MADCHEN_OPERATION_HEAT_ON_SUCCESS: Readonly<Record<MadchenOperationKind, number>> = {
  sabotage: 4,
  bombing: 10,
  assassination: 25,
  kidnapping: 8,
  arson: 12,
  garrison_turn: 14,
  spectacle_execution: 25,
};

/** Success copy, one branch per op kind; heat and hell notoriety are appended where the op names them. */
function madchenOperationSuccessMessage(
  kind: MadchenOperationKind,
  name: string,
  nationName: string,
  heat: number,
  notoriety: number
): string {
  switch (kind) {
    case 'sabotage':
      return `${name} sabotages ${nationName}: grain roads and payrolls severed. −10 stability, +5 infiltration. Heat ${heat}.`;
    case 'bombing':
      return `${name} bombs ${nationName}: the forum burns through the night. −20 stability, −8 garrison. Heat ${heat}.`;
    case 'kidnapping':
      return `${name} takes a magistrate of ${nationName} off the street and holds him for silence. −8 stability, +6 infiltration. Heat ${heat}, notoriety ${notoriety}.`;
    case 'arson':
      return `${name} burns the granaries of ${nationName}: the night sky is orange. −12 stability, −6 garrison. Heat ${heat}, notoriety ${notoriety}.`;
    case 'garrison_turn':
      return `${name} turns the garrison of ${nationName}: the watch answers a new mistress. −15 garrison, +10 infiltration. Heat ${heat}, notoriety ${notoriety}.`;
    case 'spectacle_execution':
      return `${name} stages a spectacle execution in ${nationName}: the Regulator is shamed before his own people. −20 stability. Heat ${heat}, notoriety ${notoriety}.`;
    default:
      return `${name} strikes in ${nationName}. Heat ${heat}, notoriety ${notoriety}.`;
  }
}

export interface MadchenBloodlustTier {
  id: 'cold' | 'hungry' | 'thirsting' | 'ravenous' | 'berserk';
  label: string;
  min: number;
  colour: string;
}

export const MADCHEN_BLOODLUST_TIERS: readonly MadchenBloodlustTier[] = [
  { id: 'cold', label: 'Cold', min: 0, colour: '#7dd3fc' },
  { id: 'hungry', label: 'Hungry', min: 25, colour: '#fbbf24' },
  { id: 'thirsting', label: 'Thirsting', min: 50, colour: '#fb923c' },
  { id: 'ravenous', label: 'Ravenous', min: 75, colour: '#f87171' },
  { id: 'berserk', label: 'Berserk', min: 95, colour: '#e11d48' },
];

function clamp(n: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, Number.isFinite(n) ? n : 0));
}

export function madchenBloodlust(heir: Pick<DynastyHeir, 'madchen'> | undefined): number {
  return clamp(heir?.madchen?.bloodlust ?? 0, 0, MADCHEN_BLOODLUST_MAX);
}

export function madchenHeat(heir: Pick<DynastyHeir, 'madchen'> | undefined): number {
  return clamp(heir?.madchen?.heat ?? 0, 0, MADCHEN_MAX_HEAT);
}

export function madchenBloodlustTier(value: number): MadchenBloodlustTier {
  let tier = MADCHEN_BLOODLUST_TIERS[0];
  for (const t of MADCHEN_BLOODLUST_TIERS) if (value >= t.min) tier = t;
  return tier;
}

export function madchenFirstBloodCycle(heir: Pick<DynastyHeir, 'madchen'> | undefined): number | null {
  return typeof heir?.madchen?.firstBloodCycle === 'number' ? heir.madchen.firstBloodCycle : null;
}

/**
 * The only way off zero: win a bout as an enrolled Mädchen. The first victory
 * sets firstBloodCycle once and grants the larger surge. Subsequent victories
 * add a smaller amount. Idempotent per call and bounded at 100.
 */
export function recordMadchenArenaVictory(
  campaign: CampaignState,
  heirId: string,
  options?: { firstBloodEligible?: boolean },
): CampaignState {
  const heir = campaign.dynasty.heirs.find((h) => h.id === heirId);
  if (!heir?.madchen?.enrolled) return campaign;
  // First Blood is the one bout that ignites the hunger; every ordinary win
  // after it feeds the hunger too (doctrine: "rises when she wins ... a little
  // less each time after" — first blood adds 22, every later win adds eight).
  const firstBlood = heir.madchen.firstBloodCycle === undefined && options?.firstBloodEligible !== false;
  const delta = firstBlood ? MADCHEN_FIRST_BLOOD_GAIN : MADCHEN_VICTORY_SATIATION;
  const bloodlust = clamp(madchenBloodlust(heir) + delta, 0, MADCHEN_BLOODLUST_MAX);
  const next: CampaignState = {
    ...campaign,
    dynasty: {
      ...campaign.dynasty,
      heirs: campaign.dynasty.heirs.map((h) =>
        h.id === heirId
          ? {
              ...h,
              madchen: {
                ...h.madchen!,
                firstBloodCycle: firstBlood ? campaign.cycle : h.madchen!.firstBloodCycle,
                bloodlust,
              },
            }
          : h
      ),
    },
    markusBriefing: firstBlood
      ? `${heir.name} tastes her first blood on the sand. The hunger is born at ${bloodlust} bloodlust.`
      : heir.madchen.firstBloodCycle === undefined
        ? `${heir.name} wins; bloodlust rises to ${bloodlust}. First Blood still requires the Ludi's male Unterkind.`
        : `${heir.name} wins again; bloodlust rises to ${bloodlust}.`,
  };
  return next;
}

export function madchenOperationDef(kind: MadchenOperationKind): MadchenOperationDef {
  return MADCHEN_OPERATIONS.find((o) => o.kind === kind) ?? MADCHEN_OPERATIONS[0];
}

/**
 * The resting beat: every cycle the Vigiles' attention cools by 8 on each
 * enrolled Mädchen. Pure; returns the same campaign reference when nothing
 * changed and clamps heat to 0..MADCHEN_MAX_HEAT.
 */
export function decayMadchenHeat(campaign: CampaignState): CampaignState {
  let changed = false;
  const heirs = campaign.dynasty.heirs.map((heir) => {
    const madchen = heir.madchen;
    if (!madchen?.enrolled) return heir;
    const heat = madchenHeat(heir);
    if (heat <= 0) return heir;
    changed = true;
    return {
      ...heir,
      madchen: { ...madchen, heat: clamp(heat - madchenLegendHeatDecay(campaign, heir.id, MADCHEN_HEAT_DECAY_PER_CYCLE), 0, MADCHEN_MAX_HEAT) },
    };
  });
  if (!changed) return campaign;
  return { ...campaign, dynasty: { ...campaign.dynasty, heirs } };
}

export interface MadchenHungerStepOptions {
  /** 0–1 roll mapped to a 6..12 bloodlust rise; deterministic when omitted. */
  roll?: number;
}

export interface MadchenBloodlustRollResult {
  state: CampaignState;
  ok: boolean;
  rise: number;
  message: string;
}

/**
 * Wave 105 — the manual "bloodlust roll". The same 6–12 die a cycle advance
 * feeds every post-First-Blood Mädchen, aimed at one girl on demand, so her
 * missions can open sooner. It touches ONLY bloodlust: training cycles (and
 * therefore the four-cycle road to Elite) are not advanced.
 */
export function rollMadchenBloodlust(
  campaign: CampaignState,
  heirId: string,
  opts?: MadchenHungerStepOptions
): MadchenBloodlustRollResult {
  const heir = campaign.dynasty.heirs.find((h) => h.id === heirId);
  if (!heir?.madchen?.enrolled) {
    return { state: campaign, ok: false, rise: 0, message: 'No enrolled Mädchen to roll for.' };
  }
  if (heir.madchen.firstBloodCycle === undefined) {
    return { state: campaign, ok: false, rise: 0, message: 'She must take First Blood before her hunger wakes.' };
  }
  const raw = opts?.roll;
  const roll = typeof raw === 'number' && Number.isFinite(raw) ? clamp(raw, 0, 0.999999) : Math.random();
  const rollRise = 6 + Math.floor(roll * 7); // 6..12 inclusive — the cycle-hunger die
  const before = madchenBloodlust(heir);
  const bloodlust = clamp(before + rollRise, 0, MADCHEN_BLOODLUST_MAX);
  const heirs = campaign.dynasty.heirs.map((h) =>
    h.id === heirId ? { ...h, madchen: { ...h.madchen!, bloodlust } } : h
  );
  const rise = bloodlust - before;
  return {
    state: { ...campaign, dynasty: { ...campaign.dynasty, heirs } },
    ok: true,
    rise,
    message: `${heir.name} rolls the bloodlust die: +${rise} → ${bloodlust}/100. Drills and cycles are unchanged.`,
  };
}

/**
 * The hunger: each cycle every Mädchen past First Blood grows hungrier by a
 * random 6–12 bloodlust, clamped at 100. Enrolled girls who have not yet bled,
 * and unenrolled heirs, stay where they are. Returns the same campaign
 * reference when nothing changed.
 */
export function stepMadchenHunger(campaign: CampaignState, opts?: MadchenHungerStepOptions): CampaignState {
  let changed = false;
  const heirs = campaign.dynasty.heirs.map((heir) => {
    const madchen = heir.madchen;
    if (!madchen?.enrolled || madchen.firstBloodCycle === undefined) return heir;
    const raw = opts?.roll;
    const roll =
      typeof raw === 'number' && Number.isFinite(raw)
        ? clamp(raw, 0, 0.999999)
        : hashUnit(`${campaign.cycle}|${heir.id}|madchen-hunger`);
    const rise = 6 + Math.floor(roll * 7); // 6..12 inclusive
    const bloodlust = clamp(madchenBloodlust(heir) + rise, 0, MADCHEN_BLOODLUST_MAX);
    changed = true;
    return { ...heir, madchen: { ...madchen, bloodlust } };
  });
  if (!changed) return campaign;
  return { ...campaign, dynasty: { ...campaign.dynasty, heirs } };
}

function hasSuccessfulOperation(heir: DynastyHeir, kind: MadchenOperationKind, targetId: string): boolean {
  return (heir.madchen?.operations ?? []).some(
    (o) => o.kind === kind && o.success && o.targetId === targetId
  );
}

export interface MadchenOperationReadiness {
  ok: boolean;
  reason: string;
  chance: number;
  cost: number;
}

/** Explain, in one place, whether an operation can be attempted and at what odds. */
export function madchenOperationReadiness(
  campaign: CampaignState,
  heirId: string,
  kind: MadchenOperationKind,
  targetId: string
): MadchenOperationReadiness {
  const def = madchenOperationDef(kind);
  const heir = campaign.dynasty.heirs.find((h) => h.id === heirId);
  const nation = campaign.nations.find((n) => n.id === targetId);
  const fail = (reason: string): MadchenOperationReadiness => ({ ok: false, reason, chance: 0, cost: def.cost });
  if (!heir?.madchen?.enrolled || !heir.madchen.graduated) return fail('She must ascend to Mädchen · Elite — four drills and all four bloods — before she works in the dark.');
  if (heir.madchen.firstBloodCycle === undefined) return fail('First she must bleed in the arena: win a bout as a Mädchen.');
  if (madchenBloodlust(heir) < def.bloodCost) {
    return fail(`${def.label} needs ${def.bloodCost} bloodlust (has ${madchenBloodlust(heir)}). She is too calm to take this work — let her hunger rise.`);
  }
  if (!nation) return fail('No such target.');
  if (nation.id === 'imperium') return fail('The Imperium is not a target of its own Mädchen.');
  if (!nation.regulatorAlive) return fail(`${nation.regulatorName} is already dead.`);
  if (campaign.dinarii < def.cost) return fail(`The cell needs ${def.cost} DA; you have ${campaign.dinarii}.`);
  if (kind === 'bombing' && !hasSuccessfulOperation(heir, 'sabotage', targetId)) return fail('Sabotage this city first — the cell needs a hole to walk through.');
  if (kind === 'assassination' && !hasSuccessfulOperation(heir, 'bombing', targetId)) return fail('Bomb this city first — the guards must be blind before the knife.');
  if (kind === 'assassination' && !hasSuccessfulOperation(heir, 'sabotage', targetId)) return fail('Sabotage this city first — the cell needs a route to the Regulator.');
  if (madchenHeat(heir) >= MADCHEN_OPERATION_HEAT_LOCK) return fail(`Heat is too high (${madchenHeat(heir)}/100). Rest the cell — each cycle cools 8 heat.`);
  // Doctrine: the chance of success rises with her bloodlust and cools with
  // her heat. At exactly the rung's price the odds are the base chance; every
  // point above it is more hunger she can put into the work. The Chancery
  // veil and the silence discipline still help.
  const excess = Math.max(0, madchenBloodlust(heir) - def.bloodCost);
  const chance = clamp(
    def.baseChance + excess * MADCHEN_BLOODLUST_CHANCE_PER_POINT - madchenHeat(heir) * 0.002 + chanceryVeilChanceBonus(campaign, heirId) + madchenSilenceOpChanceBonus(heir),
    0.15,
    0.95
  );
  return { ok: true, reason: `${Math.round(chance * 100)}% chance`, chance, cost: def.cost };
}

export interface MadchenOperationResult {
  state: CampaignState;
  ok: boolean;
  success: boolean;
  message: string;
}

/**
 * Execute one covert operation. `opts.roll` (0–1) is injectable so tests are
 * deterministic; production leaves it out. Coin is spent on the attempt.
 */
export function performMadchenOperation(
  campaign: CampaignState,
  heirId: string,
  kind: MadchenOperationKind,
  targetId: string,
  opts?: { roll?: number }
): MadchenOperationResult {
  const def = madchenOperationDef(kind);
  const heir = campaign.dynasty.heirs.find((h) => h.id === heirId);
  const readiness = madchenOperationReadiness(campaign, heirId, kind, targetId);
  if (!readiness.ok || !heir) return { state: campaign, ok: false, success: false, message: readiness.reason };
  const nation = campaign.nations.find((n) => n.id === targetId) as NationState;
  const roll = opts?.roll ?? Math.random();
  const success = roll < readiness.chance;
  const record: MadchenOperationRecord = {
    id: `madchen_op_${campaign.cycle}_${(heir.madchen?.operations?.length ?? 0)}`,
    kind,
    targetId,
    targetName: nation.name,
    cycle: campaign.cycle,
    success,
  };
  const bloodlust = clamp(madchenBloodlust(heir) - def.bloodCost + (success ? 0 : 5), 0, MADCHEN_BLOODLUST_MAX);
  const baseHeatDelta = success ? (MADCHEN_OPERATION_HEAT_ON_SUCCESS[kind] ?? 4) : 14;
  // Nomen Indictum: while her name is unwritten she draws half the heat (rounded up).
  const heat = clamp(madchenHeat(heir) + chanceryVeilHeatDelta(campaign, heirId, baseHeatDelta), 0, MADCHEN_MAX_HEAT);
  // Hell notoriety climbs only on success; a failed attempt leaves her name as it was.
  const notoriety = clamp(
    madchenNotoriety(heir) + (success ? (MADCHEN_OPERATION_NOTORIETY[kind] ?? 0) : 0),
    0,
    MADCHEN_NOTORIETY_MAX
  );
  let next: CampaignState = {
    ...campaign,
    // The fence settles only on a sealed deed: the outlay is gone either way, but the purse is paid on success alone.
    dinarii: campaign.dinarii - def.cost + (success ? def.purse : 0),
    nations: campaign.nations.map((n) =>
      n.id !== targetId
        ? n
        : (() => {
            const delta = success ? (MADCHEN_OPERATION_NATION_DELTAS[kind] ?? NO_NATION_DELTA) : NO_NATION_DELTA;
            return {
              ...n,
              stability: clamp(n.stability - delta.stability, 0, 100),
              infiltration: clamp((n.infiltration ?? 0) + delta.infiltration, 0, 100),
              garrisonPower: clamp(n.garrisonPower - delta.garrisonPower, 0, 100),
              regulatorAlive: success && kind === 'assassination' ? false : n.regulatorAlive,
            };
          })()
    ),
    dynasty: {
      ...campaign.dynasty,
      heirs: campaign.dynasty.heirs.map((h) =>
        h.id === heirId
          ? { ...h, madchen: { ...h.madchen!, bloodlust, heat, notoriety, operations: [...(h.madchen?.operations ?? []), record] } }
          : h
      ),
    },
  };
  let message: string;
  if (success) {
    if (kind === 'assassination') {
      next = { ...next, stats: { ...next.stats, regulatorsAssassinated: next.stats.regulatorsAssassinated + 1 } };
      next = recordDeed(next, 'assassination', `${heir.name} killed ${nation.regulatorName} of ${nation.name} after a Mädchen sabotage and bombing campaign.`);
      message = `${heir.name} strikes in ${nation.name}. ${nation.regulatorName} is dead; the Regulator's chair is empty. Heat ${heat}.`;
    } else {
      // The spectacle execution is a killing staged for the crowd, so it books as an execution deed.
      next = recordDeed(
        next,
        kind === 'spectacle_execution' ? 'execution' : 'zersetzung',
        `${heir.name} led a Mädchen ${def.label.toLowerCase()} in ${nation.name}.`
      );
      message = madchenOperationSuccessMessage(kind, heir.name, nation.name, heat, notoriety);
    }
    message += ` The fence pays +${def.purse} DA.`;
  } else {
    message = `${heir.name}'s ${def.label.toLowerCase()} in ${nation.name} fails. The coin is gone; heat rises to ${heat}.`;
  }
  next = { ...next, markusBriefing: message };
  return { state: next, ok: true, success, message };
}

/* -------------------------------------------------------------------------- */
/* Wave 114 (Lane B) — the strike method palette                              */
/* -------------------------------------------------------------------------- */

/** The four direct-strike methods of the Atlantis Mädchen. */
export type MadchenStrikeMethod = 'assassinate' | 'humiliate';

export interface MadchenStrikeMethodDef {
  method: MadchenStrikeMethod;
  label: string;
  /** The bloodlust tier whose floor gates the method. */
  tier: MadchenBloodlustTier['id'];
  /** Bloodlust she must hold before the method will answer. */
  bloodlust: number;
  /** DA paid on the attempt, success or failure. */
  cost: number;
  baseChance: number;
  /** Bloodlust the attempt spends (the satiation). */
  bloodlustDelta: number;
  /** Heat booked on success. */
  heat: number;
  /** Hell notoriety booked on success. */
  notoriety: number;
  /** ethicalScore delta booked on success. */
  ethics: number;
  /** The deed the success writes to the house ledger. */
  deed: DeedKind;
  /** Forum belief moved by the method on success (applied in madchenStrike, printed by the success message). */
  belief: Partial<PropagandaBelief>;
  description: string;
}

/**
 * Wave 114/115 — the Mädchen holds exactly two blades: the humiliation of the
 * forum (Hungry, 25) and the knife (Berserk, 95). Execution and assassination
 * are her work alone; torture and Zersetzung belong to the Atlantis Jungen.
 */
export const MADCHEN_STRIKE_METHOD_TABLE: Readonly<Record<MadchenStrikeMethod, MadchenStrikeMethodDef>> = {
  humiliate: {
    method: 'humiliate',
    label: 'Humiliate',
    tier: 'hungry',
    bloodlust: 25,
    cost: 25,
    baseChance: 0.65,
    bloodlustDelta: 10,
    heat: 4,
    notoriety: 6,
    ethics: -6,
    deed: 'arena_humiliation',
    belief: { trust: -1, fear: 1, resentment: 2 },
    description: 'Drag the target\u2019s name through the forum until it is a joke. Cheap, loud, and cruel.',
  },
  assassinate: {
    method: 'assassinate',
    label: 'Assassinate',
    tier: 'berserk',
    bloodlust: 95,
    cost: 120,
    baseChance: 0.45,
    bloodlustDelta: 40,
    heat: 20,
    notoriety: 18,
    ethics: -25,
    deed: 'assassination',
    belief: { trust: -2, fear: 3, resentment: 2 },
    description: 'The knife in the dark. The target does not wake — whoever they are.',
  },
};

export function madchenStrikeMethodDef(method: MadchenStrikeMethod): MadchenStrikeMethodDef {
  return MADCHEN_STRIKE_METHOD_TABLE[method] ?? MADCHEN_STRIKE_METHOD_TABLE.humiliate;
}

/** The bloodlust tier that gates a method (never undefined — falls back to Hungry). */
export function madchenStrikeTier(method: MadchenStrikeMethod): MadchenBloodlustTier {
  const def = madchenStrikeMethodDef(method);
  return MADCHEN_BLOODLUST_TIERS.find((t) => t.id === def.tier) ?? MADCHEN_BLOODLUST_TIERS[1];
}

/* -------------------------------------------------------------------------- */
/* Wave 103 (Lane C, E3) — family executions (domestic, not a nation)         */
/* -------------------------------------------------------------------------- */

/** Covert familicide: the price of a quiet killing inside her own house. */
export const MADCHEN_FAMILICIDE_COST = 200;
export const MADCHEN_FAMILICIDE_CHANCE = 0.4;
export const MADCHEN_FAMILICIDE_BLOOD = 50;
/** Notoriety / heat booked when the target is truly dead. */
export const MADCHEN_FAMILICIDE_NOTORIETY = 25;
export const MADCHEN_FAMILICIDE_HEAT = 20;
/** A failed attempt leaves no body, but the heat still climbs. */
export const MADCHEN_FAMILICIDE_HEAT_FAIL = 14;
export const MADCHEN_FAMILICIDE_BLOOD_FAIL = 5;
/** The house's stain: −20 ethics, −10 dynasty standing (imperialSuspicion +10), +10 dynasty fear. */
export const MADCHEN_FAMILICIDE_ETHICS = -20;
export const MADCHEN_FAMILICIDE_SUSPICION = 10;
export const MADCHEN_FAMILICIDE_FEAR = 10;

export interface MadchenFamilicideReadiness {
  ok: boolean;
  reason: string;
  /** Fixed 0.40 (the spec's chance) — no bloodlust/heat modifier rides this op. */
  chance: number;
  cost: number;
  bloodCost: number;
  heirName?: string;
  target?: FamilyExecutionTarget;
}

/**
 * The one gate in front of BOTH family-execution modes: she must be Berserk
 * (bloodlust ≥ 95) AND her keeper must be failing (`madchenKeeperFailing`,
 * Lane E's canonical predicate — absent/lapsed/unfunded, or quality below her
 * bloodlust/notoriety tier). The target must be a bastard child or the consort;
 * the Imperator and every legitimate heir are refused.
 */
export function madchenFamilicideReadiness(
  campaign: CampaignState,
  heirId: string,
  targetId: string
): MadchenFamilicideReadiness {
  const fail = (reason: string): MadchenFamilicideReadiness => ({
    ok: false,
    reason,
    chance: 0,
    cost: MADCHEN_FAMILICIDE_COST,
    bloodCost: MADCHEN_FAMILICIDE_BLOOD,
  });
  const heir = campaign.dynasty.heirs.find((h) => h.id === heirId);
  if (!heir) return fail('No such daughter in the house.');
  if (!heir.madchen?.enrolled) return fail(`${heir.name} is not enrolled as a Mädchen.`);
  const bloodlust = madchenBloodlust(heir);
  if (bloodlust < MADCHEN_KEEPER_BERSERK) {
    return fail(
      `${heir.name} is not Berserk — bloodlust ${bloodlust}/100 must reach ${MADCHEN_KEEPER_BERSERK} before she is turned on her own blood.`
    );
  }
  if (!madchenKeeperFailing(campaign, heir)) {
    return fail(`${heir.name}'s keeper still holds her — no family execution while the post holds.`);
  }
  if (targetId === heirId) return fail('The blade does not fall on herself.');
  const resolved = resolveFamilyExecutionTarget(campaign, targetId);
  if (!resolved.ok || !resolved.target) return fail(resolved.reason || 'No such family target in the house.');
  if (campaign.dinarii < MADCHEN_FAMILICIDE_COST) {
    return fail(`A family execution needs ${MADCHEN_FAMILICIDE_COST} DA; you have ${campaign.dinarii}.`);
  }
  return {
    ok: true,
    reason: `${Math.round(MADCHEN_FAMILICIDE_CHANCE * 100)}% chance`,
    chance: MADCHEN_FAMILICIDE_CHANCE,
    cost: MADCHEN_FAMILICIDE_COST,
    bloodCost: MADCHEN_FAMILICIDE_BLOOD,
    heirName: heir.name,
    target: resolved.target,
  };
}

export interface MadchenFamilicideResult {
  state: CampaignState;
  ok: boolean;
  success: boolean;
  message: string;
}

/** The next Acta headline id for a family execution; unique within the house ledger. */
export function madchenFamilicideHeadlineId(
  campaign: CampaignState,
  heirId: string,
  targetId: string,
  mode: 'covert' | 'spectacle'
): string {
  const ledger = campaign.dynasty.heirs.find((h) => h.id === heirId)?.madchen?.familicides?.length ?? 0;
  const chronicle = Array.isArray(campaign.polityChronicle) ? campaign.polityChronicle.length : 0;
  return `madchen_familicide_${campaign.cycle}_${mode}_${heirId}_${targetId}_${ledger}_${chronicle}`;
}

/**
 * The Acta Diurna headline the house wakes to after a family execution.
 * `covert` is the quiet death nobody names; `spectacle` is the public one the
 * tiers watched. Exported so the spectacle settlement (spectacleInterventions)
 * and this covert op print the same "Acta" voice.
 */
export function madchenFamilicideHeadline(
  heirName: string,
  target: FamilyExecutionTarget,
  mode: 'covert' | 'spectacle'
): { headline: string; body: string } {
  const relation = target.kind === 'spouse' ? 'the sovereign\u2019s consort' : 'a bastard of the house';
  if (mode === 'spectacle') {
    return {
      headline: `Public execution: ${heirName} puts ${target.name} to death on the sand`.slice(0, 140),
      body:
        `Before the tiers, ${heirName} publicly executed ${target.name}, ${relation}. The Mädchen notoriety climbs; ` +
        `the house's name is cheaper and its shadow longer.`,
    };
  }
  return {
    headline: `A quiet death in the house: ${target.name} is gone`.slice(0, 140),
    body:
      `The Acta Diurna notes only that ${target.name}, ${relation}, is dead — ${heirName}'s hand was not named. ` +
      `Notoriety +${MADCHEN_FAMILICIDE_NOTORIETY}, heat +${MADCHEN_FAMILICIDE_HEAT}; the stain stays on the house.`,
  };
}

export function withFamilicideActa(
  campaign: CampaignState,
  heirId: string,
  target: FamilyExecutionTarget,
  mode: 'covert' | 'spectacle',
  heirName: string
): CampaignState {
  const chronicle = Array.isArray(campaign.polityChronicle) ? campaign.polityChronicle : [];
  const copy = madchenFamilicideHeadline(heirName, target, mode);
  const entry: PolityChronicleEntry = {
    id: madchenFamilicideHeadlineId(campaign, heirId, target.id, mode),
    cycle: Math.max(0, Math.trunc(Number.isFinite(campaign.cycle) ? campaign.cycle : 0)),
    tick: Number.isFinite(campaign.polityTick) ? Math.max(0, Math.trunc(campaign.polityTick ?? 0)) : 0,
    speakers: mode === 'spectacle' ? ['Acta Diurna', 'The Praeco'] : ['Acta Diurna'],
    kind: mode === 'spectacle' ? 'arena' : 'civic_life',
    headline: copy.headline,
    body: copy.body,
  };
  return { ...campaign, polityChronicle: [entry, ...chronicle].slice(0, 28) };
}

/**
 * Execute the covert family killing. `opts.roll` (0–1) is injectable so tests
 * are deterministic; production leaves it out. Coin is spent on the attempt.
 * On success: the target is removed through `consumeSentient` (no remains —
 * this is a quiet death off the sand), +25 notoriety, +20 heat, −20 ethics,
 * −10 dynasty standing (`imperialSuspicion` +10), +10 `dynasty.fear`, a
 * `familicide` deed, and an Acta Diurna headline in `polityChronicle`.
 */
export function performMadchenFamilicide(
  campaign: CampaignState,
  heirId: string,
  targetId: string,
  opts?: { roll?: number }
): MadchenFamilicideResult {
  const readiness = madchenFamilicideReadiness(campaign, heirId, targetId);
  const heir = campaign.dynasty.heirs.find((h) => h.id === heirId);
  const target = readiness.target;
  if (!readiness.ok || !heir || !target) {
    return { state: campaign, ok: false, success: false, message: readiness.reason };
  }
  const roll = opts?.roll ?? Math.random();
  const success = roll < readiness.chance;
  const bloodlust = clamp(
    madchenBloodlust(heir) - MADCHEN_FAMILICIDE_BLOOD + (success ? 0 : MADCHEN_FAMILICIDE_BLOOD_FAIL),
    0,
    MADCHEN_BLOODLUST_MAX
  );
  const heat = clamp(
    madchenHeat(heir) + (success ? MADCHEN_FAMILICIDE_HEAT : MADCHEN_FAMILICIDE_HEAT_FAIL),
    0,
    MADCHEN_MAX_HEAT
  );
  const notoriety = clamp(
    madchenNotoriety(heir) + (success ? MADCHEN_FAMILICIDE_NOTORIETY : 0),
    0,
    MADCHEN_NOTORIETY_MAX
  );
  const record: MadchenFamilicideRecord = {
    kind: 'familicide',
    targetId: target.id,
    targetName: target.name,
    targetKind: target.kind,
    cycle: campaign.cycle,
    success,
    mode: 'covert',
  };
  // The ledger entry goes on whatever heir record survives (the blade herself).
  let next: CampaignState = {
    ...campaign,
    dinarii: campaign.dinarii - MADCHEN_FAMILICIDE_COST,
    dynasty: {
      ...campaign.dynasty,
      heirs: campaign.dynasty.heirs.map((h) =>
        h.id === heirId
          ? {
              ...h,
              madchen: {
                ...h.madchen!,
                bloodlust,
                heat,
                notoriety,
                familicides: [...(h.madchen?.familicides ?? []), record],
              },
            }
          : h
      ),
    },
  };
  let message: string;
  if (success) {
    // Quiet death: removed through the sentient-consumption path, no remains.
    next = consumeSentient(next, target.id, target.kind === 'bastard' ? 'heir' : 'spouse');
    next = {
      ...next,
      ethicalScore: clamp((next.ethicalScore ?? 0) + MADCHEN_FAMILICIDE_ETHICS, -100, 100),
      // −10 dynasty standing: the throne's standing read of the house (no standing field exists).
      imperialSuspicion: clamp((next.imperialSuspicion ?? 0) + MADCHEN_FAMILICIDE_SUSPICION, 0, 100),
      dynasty: {
        ...next.dynasty,
        fear: clamp((next.dynasty.fear ?? 0) + MADCHEN_FAMILICIDE_FEAR, 0, 100),
      },
    };
    next = recordDeed(
      next,
      'familicide',
      `${heir.name} had ${target.name} (${target.kind === 'spouse' ? 'the consort' : 'a bastard of the house'}) killed in the dark.`
    );
    next = withFamilicideActa(next, heirId, target, 'covert', heir.name);
    message = `${target.name} is found cold in the house — ${heir.name}'s quiet knife. Notoriety +${MADCHEN_FAMILICIDE_NOTORIETY} to ${notoriety}, heat ${heat}.`;
  } else {
    message = `${heir.name}'s knife for ${target.name} misses in the dark. The coin is gone; heat rises to ${heat}.`;
  }
  next = { ...next, markusBriefing: message };
  return { state: next, ok: true, success, message };
}
