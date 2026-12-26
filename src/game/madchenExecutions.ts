/**
 * Wave 105 — the Mädchen's execution missions. Beyond the foreign operations,
 * anyone of the realm is fair game while her bloodlust is high enough:
 * citizens of the forum, the household's pets, and her own family.
 *
 * The gate is the bloodlust threshold — no Elite rank, no drill count, no
 * foreign-war prerequisite. A successful killing spends the bloodlust, draws
 * heat and notoriety, and leaves the deed on the house.
 */
import type { CampaignState, DeedKind, PropagandaBelief } from './types';
import { recordDeed } from './deedsEngine';
import { consumeSentient } from './beastLabEngine';
import { noteMadchenCullSlaughter } from './imperatorCull';
import {
  MADCHEN_BLOODLUST_TIERS,
  MADCHEN_BLOODLUST_MAX,
  MADCHEN_BLOODLUST_CHANCE_PER_POINT,
  MADCHEN_MAX_HEAT,
  MADCHEN_OPERATION_HEAT_LOCK,
  madchenBloodlust,
  madchenHeat,
  madchenStrikeMethodDef,
  type MadchenStrikeMethod,
} from './madchenOperations';
import { MADCHEN_NOTORIETY_MAX, madchenNotoriety } from './madchenHell';
import { addPropagandaBelief } from './propagandaEngine';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export type MadchenExecutionClass = 'citizens' | 'pets' | 'family';

export interface MadchenExecutionClassDef {
  class: MadchenExecutionClass;
  label: string;
  /** Bloodlust she must hold before the knife will answer. */
  bloodlust: number;
  cost: number;
  baseChance: number;
  description: string;
  deed: DeedKind;
}

/** Cheap lives first, the dearest last: anyone is fair game once she is hungry enough. */
export const MADCHEN_EXECUTION_CLASSES: readonly MadchenExecutionClassDef[] = [
  {
    class: 'citizens',
    label: 'Citizen',
    bloodlust: 30,
    cost: 25,
    baseChance: 0.65,
    description: 'A face from the forum — a fuller, a baker, a washers-woman. Any citizen will do.',
    deed: 'execution',
  },
  {
    class: 'pets',
    label: 'Household Pet',
    bloodlust: 45,
    cost: 35,
    baseChance: 0.55,
    description: 'The loyal beast of the domus — a thing that trusted her hand.',
    deed: 'execution',
  },
  {
    class: 'family',
    label: 'Family',
    bloodlust: 60,
    cost: 80,
    baseChance: 0.45,
    description: 'Her own blood — son, daughter, bastard, or the consort.',
    deed: 'familicide',
  },
];

export function madchenExecutionClassDef(cls: MadchenExecutionClass): MadchenExecutionClassDef {
  return MADCHEN_EXECUTION_CLASSES.find((d) => d.class === cls) as MadchenExecutionClassDef;
}

export interface MadchenExecutionTarget {
  id: string;
  name: string;
  targetClass: MadchenExecutionClass;
  kind: 'heir' | 'spouse' | 'pet' | 'citizen';
  detail: string;
  bloodlust: number;
}

/** Named citizens rotate with the cycle so the forum is never the same four faces. */
const MADCHEN_CITIZEN_NAMES = [
  'Lucius the Fuller',
  'Marina of the Forum',
  'Titus the Baker',
  'Aelia the Fishmonger',
  'Gaius the Lampseller',
  'Flavia the Weaver',
  'Quintus the Carter',
  'Junia the Trader',
  'Marcus the Smith',
  'Livia the Washer',
  'Sextus the Courier',
  'Pomponia the Herbalist',
  'Appius the Water-Carrier',
  'Caecilia the Salt-Monger',
  'Numerius the Roofer',
  'Tullia the Seamstress',
];

/**
 * Every execution target open to one Mädchen right now: her family (heirs and
 * the consort), the household pets, and the forum's citizens. The executing
 * girl is never her own target.
 */
export function madchenExecutionTargets(campaign: CampaignState, heirId: string): MadchenExecutionTarget[] {
  const familyDef = madchenExecutionClassDef('family');
  const petDef = madchenExecutionClassDef('pets');
  const citizenDef = madchenExecutionClassDef('citizens');
  const targets: MadchenExecutionTarget[] = [];
  for (const heir of campaign.dynasty.heirs ?? []) {
    if (heir.id === heirId) continue;
    targets.push({
      id: heir.id,
      name: heir.name,
      targetClass: 'family',
      kind: 'heir',
      detail: heir.isBastard ? 'Bastard child' : heir.gender === 'female' ? 'Daughter' : 'Son',
      bloodlust: familyDef.bloodlust,
    });
  }
  if (campaign.dynasty.spouseName) {
    targets.push({
      id: 'spouse',
      name: campaign.dynasty.spouseName,
      targetClass: 'family',
      kind: 'spouse',
      detail: 'The consort',
      bloodlust: familyDef.bloodlust,
    });
  }
  for (const pet of campaign.pets ?? []) {
    targets.push({
      id: pet.id,
      name: pet.name,
      targetClass: 'pets',
      kind: 'pet',
      detail: pet.species,
      bloodlust: petDef.bloodlust,
    });
  }
  const start = (Math.max(0, campaign.cycle) * 3 + campaign.dynasty.heirs.length) % MADCHEN_CITIZEN_NAMES.length;
  for (let i = 0; i < 4; i += 1) {
    const idx = (start + i) % MADCHEN_CITIZEN_NAMES.length;
    targets.push({
      id: `madchen_citizen_${campaign.cycle}_${idx}`,
      name: MADCHEN_CITIZEN_NAMES[idx],
      targetClass: 'citizens',
      kind: 'citizen',
      detail: 'Citizen of the forum',
      bloodlust: citizenDef.bloodlust,
    });
  }
  return targets;
}

export interface MadchenExecutionReadiness {
  ok: boolean;
  reason: string;
  chance: number;
  cost: number;
}

/** Explain, in one place, whether an execution can be attempted and at what odds. */
export function madchenExecutionReadiness(
  campaign: CampaignState,
  heirId: string,
  targetId: string
): MadchenExecutionReadiness {
  const heir = campaign.dynasty.heirs.find((h) => h.id === heirId);
  const target = madchenExecutionTargets(campaign, heirId).find((t) => t.id === targetId);
  const def = target ? madchenExecutionClassDef(target.targetClass) : undefined;
  const fail = (reason: string, cost = def?.cost ?? 0): MadchenExecutionReadiness => ({ ok: false, reason, chance: 0, cost });
  if (!heir?.madchen?.enrolled) return fail('She is not enrolled as a Mädchen.');
  if (heir.madchen.firstBloodCycle === undefined) return fail('She must take First Blood before the hunger for executions wakes.');
  if (!target || !def) return fail('No such target.');
  if (madchenBloodlust(heir) < def.bloodlust) {
    return fail(
      `${def.label} execution needs ${def.bloodlust} bloodlust (has ${madchenBloodlust(heir)}). She is not hungry enough for this one.`
    );
  }
  if (madchenHeat(heir) >= MADCHEN_OPERATION_HEAT_LOCK) {
    return fail(`Heat is too high (${madchenHeat(heir)}/100). Rest the cell — each cycle cools 8 heat.`);
  }
  if (campaign.dinarii < def.cost) return fail(`The cell needs ${def.cost} DA; you have ${campaign.dinarii}.`);
  const excess = Math.max(0, madchenBloodlust(heir) - def.bloodlust);
  // Doctrine: chance rises with her bloodlust and cools with her heat.
  const chance = clamp(def.baseChance + excess * MADCHEN_BLOODLUST_CHANCE_PER_POINT - madchenHeat(heir) * 0.002, 0.15, 0.95);
  return { ok: true, reason: `${Math.round(chance * 100)}% chance`, chance, cost: def.cost };
}

export interface MadchenExecutionResult {
  state: CampaignState;
  ok: boolean;
  success: boolean;
  message: string;
}

interface MadchenExecutionEffect {
  heat: number;
  notoriety: number;
  ethics: number;
  fear: number;
}

const MADCHEN_EXECUTION_EFFECTS: Readonly<Record<MadchenExecutionClass, MadchenExecutionEffect>> = {
  citizens: { heat: 6, notoriety: 8, ethics: -4, fear: 3 },
  pets: { heat: 8, notoriety: 10, ethics: -8, fear: 6 },
  family: { heat: 16, notoriety: 20, ethics: -20, fear: 10 },
};

/**
 * Carry out one execution. `opts.roll` is injectable for tests; production
 * leaves it out. Coin and bloodlust are spent on the attempt; only a success
 * kills, removes the victim from the realm and writes the deed.
 */
export function performMadchenExecution(
  campaign: CampaignState,
  heirId: string,
  targetId: string,
  opts?: { roll?: number }
): MadchenExecutionResult {
  const heir = campaign.dynasty.heirs.find((h) => h.id === heirId);
  const target = madchenExecutionTargets(campaign, heirId).find((t) => t.id === targetId);
  const readiness = madchenExecutionReadiness(campaign, heirId, targetId);
  if (!readiness.ok || !heir || !target) {
    return { state: campaign, ok: false, success: false, message: readiness.reason };
  }
  const def = madchenExecutionClassDef(target.targetClass);
  const roll = opts?.roll ?? Math.random();
  const success = roll < readiness.chance;
  const effect = MADCHEN_EXECUTION_EFFECTS[target.targetClass];
  const bloodlust = clamp(madchenBloodlust(heir) - def.bloodlust + (success ? 0 : 5), 0, MADCHEN_BLOODLUST_MAX);
  const heat = clamp(madchenHeat(heir) + (success ? effect.heat : 14), 0, MADCHEN_MAX_HEAT);
  const notoriety = clamp(madchenNotoriety(heir) + (success ? effect.notoriety : 0), 0, MADCHEN_NOTORIETY_MAX);
  let next: CampaignState = {
    ...campaign,
    dinarii: campaign.dinarii - def.cost,
    dynasty: {
      ...campaign.dynasty,
      heirs: campaign.dynasty.heirs.map((h) =>
        h.id === heirId ? { ...h, madchen: { ...h.madchen!, bloodlust, heat, notoriety } } : h
      ),
    },
  };
  if (success) {
    if (target.targetClass === 'family') {
      next = consumeSentient(next, target.kind === 'spouse' ? 'spouse' : target.id, target.kind === 'spouse' ? 'spouse' : 'heir');
    } else if (target.targetClass === 'pets') {
      next = {
        ...next,
        pets: (next.pets ?? []).filter((p) => p.id !== target.id),
        ...(next.activePetId === target.id ? { activePetId: null } : {}),
      };
    }
    next = {
      ...next,
      ethicalScore: clamp((next.ethicalScore ?? 0) + effect.ethics, -100, 100),
      dynasty: { ...next.dynasty, fear: clamp((next.dynasty.fear ?? 0) + effect.fear, 0, 100) },
    };
    next = recordDeed(
      next,
      def.deed,
      target.targetClass === 'family'
        ? target.kind === 'spouse'
          ? `${heir.name} had her own consort ${target.name} killed.`
          : `${heir.name} had her own ${target.detail.toLowerCase()} ${target.name} killed.`
        : `${heir.name} executed ${target.name} (${target.detail.toLowerCase()}) at ${def.bloodlust} bloodlust.`
    );
  }
  const message = success
    ? `${heir.name} executes ${target.name} — ${target.detail.toLowerCase()}. Bloodlust ${bloodlust}/100, heat ${heat}, notoriety ${notoriety}.`
    : `${heir.name}'s execution of ${target.name} fails. Bloodlust ${bloodlust}/100, heat ${heat}.`;
  next = { ...next, markusBriefing: message };
  return { state: next, ok: true, success, message };
}

/* -------------------------------------------------------------------------- */
/* Wave 114 (Lane B) — everyone is fair game: the strike ladder               */
/* -------------------------------------------------------------------------- */

export type MadchenStrikeTargetKind = 'citizen' | 'beast' | 'pet' | 'heir' | 'spouse' | 'psychiatrist';

export interface MadchenStrikeTargetEntry {
  id: string;
  name: string;
  kind: MadchenStrikeTargetKind;
}

/**
 * The full fair-game roster for one Mädchen: citizens of the Polity (every
 * `autonomousAgents` face plus the rotating forum names), the household's wild
 * beasts and pets, her own family (every other heir and the consort), and the
 * hired family psychiatrist. The executing girl is never her own target, and
 * the consort appears once — under her own name, not as a citizen.
 */
export function madchenTargetList(campaign: CampaignState, heirId: string): MadchenStrikeTargetEntry[] {
  const targets: MadchenStrikeTargetEntry[] = [];
  for (const heir of campaign.dynasty.heirs ?? []) {
    if (heir.id === heirId) continue;
    targets.push({ id: heir.id, name: heir.name, kind: 'heir' });
  }
  const spouseRunaway = campaign.spouseState?.runaway === true;
  if (campaign.dynasty.spouseName && !spouseRunaway) {
    targets.push({ id: 'spouse', name: campaign.dynasty.spouseName, kind: 'spouse' });
  }
  for (const pet of campaign.pets ?? []) {
    targets.push({ id: pet.id, name: pet.name, kind: pet.origin === 'Wild Beast' ? 'beast' : 'pet' });
  }
  const spouseAgentId = campaign.dynasty.spouseAgentId;
  for (const agent of campaign.autonomousAgents ?? []) {
    if (spouseAgentId && agent.id === spouseAgentId && campaign.dynasty.spouseName) continue;
    targets.push({ id: agent.id, name: agent.name, kind: 'citizen' });
  }
  const start = (Math.max(0, campaign.cycle) * 3 + (campaign.dynasty.heirs?.length ?? 0)) % MADCHEN_CITIZEN_NAMES.length;
  for (let i = 0; i < 4; i += 1) {
    const idx = (start + i) % MADCHEN_CITIZEN_NAMES.length;
    targets.push({
      id: `madchen_citizen_${campaign.cycle}_${idx}`,
      name: MADCHEN_CITIZEN_NAMES[idx],
      kind: 'citizen',
    });
  }
  if (campaign.familyPsychiatrist?.hired) {
    targets.push({ id: 'psychiatrist', name: 'The Family Psychiatrist', kind: 'psychiatrist' });
  }
  return targets;
}

export type MadchenStrikeOutcome = 'refused' | 'success' | 'failure';

export interface MadchenStrikeResult {
  state: CampaignState;
  ok: boolean;
  success: boolean;
  outcome: MadchenStrikeOutcome;
  message: string;
}

/** The one resolution point: the id in the target list is the id the strike acts on. */
function madchenStrikeTarget(
  campaign: CampaignState,
  heirId: string,
  targetId: string
): MadchenStrikeTargetEntry | null {
  return madchenTargetList(campaign, heirId).find((t) => t.id === targetId) ?? null;
}

/** A failed strike books flat heat and leaves a little bloodlust residue. */
const MADCHEN_STRIKE_FAIL_HEAT = 14;
const MADCHEN_STRIKE_FAIL_BLOODLUST = 5;

/**
 * One strike against one fair-game target with one method, every effect
 * through the existing ledgers: bloodlust satiation and the 80-heat lock
 * (`madchenOperations`), hell notoriety (`madchenHell`), the deeds ledger
 * (`recordDeed`), `ethicalScore`, `consumeSentient` for kills (heirs and the
 * consort), the pet roster for beasts and pets, the Polity roster for citizen
 * agents, the `familyPsychiatrist` post for the hired alienist, and
 * `propagandaBelief` for Zersetzung. The hunger gate is the method's rung on
 * `MADCHEN_BLOODLUST_TIERS`: below it the strike fails with an in-world reason.
 *
 * `opts.roll` (0–1) is injectable so tests are deterministic; production
 * leaves it out. Coin is spent on the attempt; only a success kills.
 */
export function madchenStrike(
  campaign: CampaignState,
  heirId: string,
  targetId: string,
  method: MadchenStrikeMethod,
  opts?: { roll?: number }
): MadchenStrikeResult {
  const def = madchenStrikeMethodDef(method);
  const heir = campaign.dynasty.heirs.find((h) => h.id === heirId);
  const target = madchenStrikeTarget(campaign, heirId, targetId);
  const refuse = (message: string): MadchenStrikeResult => ({
    state: campaign,
    ok: false,
    success: false,
    outcome: 'refused',
    message,
  });
  if (!heir?.madchen?.enrolled) return refuse('She is not enrolled as a Mädchen.');
  if (heir.madchen.firstBloodCycle === undefined) {
    return refuse('She must take First Blood before the hunger for strikes wakes.');
  }
  if (!target) return refuse('No such target.');
  const bloodlust = madchenBloodlust(heir);
  if (bloodlust < def.bloodlust) {
    const tier = MADCHEN_BLOODLUST_TIERS.find((t) => t.id === def.tier) ?? MADCHEN_BLOODLUST_TIERS[1];
    return refuse(
      `${def.label} is ${tier.label} work: she holds ${bloodlust}/100 bloodlust, and the ${tier.label.toLowerCase()} hunger wakes at ${tier.min}. Let her hunger rise.`
    );
  }
  if (madchenHeat(heir) >= MADCHEN_OPERATION_HEAT_LOCK) {
    return refuse(`Heat is too high (${madchenHeat(heir)}/100). Rest the cell — each cycle cools 8 heat.`);
  }
  if (campaign.dinarii < def.cost) return refuse(`The cell needs ${def.cost} DA; you have ${campaign.dinarii}.`);
  const excess = Math.max(0, bloodlust - def.bloodlust);
  const chance = clamp(
    def.baseChance + excess * MADCHEN_BLOODLUST_CHANCE_PER_POINT - madchenHeat(heir) * 0.002,
    0.15,
    0.95
  );
  const roll = typeof opts?.roll === 'number' && Number.isFinite(opts.roll) ? opts.roll : Math.random();
  const success = roll < chance;
  const nextBloodlust = clamp(
    madchenBloodlust(heir) - def.bloodlustDelta + (success ? 0 : MADCHEN_STRIKE_FAIL_BLOODLUST),
    0,
    MADCHEN_BLOODLUST_MAX
  );
  const nextHeat = clamp(madchenHeat(heir) + (success ? def.heat : MADCHEN_STRIKE_FAIL_HEAT), 0, MADCHEN_MAX_HEAT);
  const nextNotoriety = clamp(
    madchenNotoriety(heir) + (success ? def.notoriety : 0),
    0,
    MADCHEN_NOTORIETY_MAX
  );
  let next: CampaignState = {
    ...campaign,
    dinarii: campaign.dinarii - def.cost,
    dynasty: {
      ...campaign.dynasty,
      heirs: campaign.dynasty.heirs.map((h) =>
        h.id === heirId
          ? { ...h, madchen: { ...h.madchen!, bloodlust: nextBloodlust, heat: nextHeat, notoriety: nextNotoriety } }
          : h
      ),
    },
  };
  let message: string;
  if (success) {
    next = { ...next, ethicalScore: clamp((next.ethicalScore ?? 0) + def.ethics, -100, 100) };
    const belief = def.belief;
    if ((belief.fear ?? 0) !== 0 || (belief.trust ?? 0) !== 0 || (belief.resentment ?? 0) !== 0) {
      next = { ...next, propagandaBelief: addPropagandaBelief(next.propagandaBelief, belief) };
    }
    if (def.method === 'assassinate') {
      next = madchenStrikeKill(next, target);
    }
    next = recordDeed(
      next,
      def.deed,
      `${heir.name} ${strikeDeedVerb(def.method)} ${target.name}${strikeTargetPhrase(target)}.`
    );
    message = madchenStrikeSuccessMessage(heir.name, target, def, nextBloodlust, nextHeat, nextNotoriety);
  } else {
    message = `${heir.name}'s ${def.label.toLowerCase()} against ${target.name} fails. The coin is gone; heat rises to ${nextHeat}.`;
  }
  next = { ...next, markusBriefing: message };
  return { state: next, ok: true, success, outcome: success ? 'success' : 'failure', message };
}

/** Remove a killed target from every subsystem that can still reference them. */
function madchenStrikeKill(campaign: CampaignState, target: MadchenStrikeTargetEntry): CampaignState {
  switch (target.kind) {
    case 'heir':
      return consumeSentient(campaign, target.id, 'heir');
    case 'spouse':
      return consumeSentient(campaign, 'spouse', 'spouse');
    case 'pet':
    case 'beast':
      return {
        ...campaign,
        pets: (campaign.pets ?? []).filter((p) => p.id !== target.id),
        ...(campaign.activePetId === target.id ? { activePetId: null } : {}),
      };
    case 'citizen': {
      const isAgent = (campaign.autonomousAgents ?? []).some((a) => a.id === target.id);
      if (!isAgent) return campaign;
      const stripped: CampaignState = {
        ...campaign,
        autonomousAgents: campaign.autonomousAgents.filter((a) => a.id !== target.id),
        ...(campaign.activeAllySupport?.id === target.id ? { activeAllySupport: null } : {}),
      };
      // The Mädchen's kill feeds the Imperator's cull ledger: one slaughter more.
      return noteMadchenCullSlaughter(stripped, target.id);
    }
    case 'psychiatrist':
      return { ...campaign, familyPsychiatrist: null };
    default:
      return campaign;
  }
}

function strikeDeedVerb(method: MadchenStrikeMethod): string {
  switch (method) {
    case 'assassinate':
      return 'assassinated';
    case 'humiliate':
      return 'humiliated';
    default:
      return 'struck';
  }
}

function strikeTargetPhrase(target: MadchenStrikeTargetEntry): string {
  switch (target.kind) {
    case 'heir':
      return ' \u2014 her own blood';
    case 'spouse':
      return ' \u2014 the consort';
    case 'pet':
      return ' \u2014 a household pet';
    case 'beast':
      return ' \u2014 a wild beast of the house';
    case 'citizen':
      return ' \u2014 a citizen of the forum';
    case 'psychiatrist':
      return ' \u2014 the family psychiatrist';
    default:
      return '';
  }
}

function madchenStrikeSuccessMessage(
  heirName: string,
  target: MadchenStrikeTargetEntry,
  def: ReturnType<typeof madchenStrikeMethodDef>,
  bloodlust: number,
  heat: number,
  notoriety: number
): string {
  const beliefNote = strikeBeliefNote(def.belief);
  return `${heirName} ${strikeDeedVerb(def.method)} ${target.name}${strikeTargetPhrase(target)}. Bloodlust ${bloodlust}/100, heat ${heat}, notoriety ${notoriety}.${beliefNote}`;
}

/** The printed belief receipt for a landed strike: only the non-zero fields, signed (e.g. " Belief: trust −1, fear +1, resentment +2."). */
function strikeBeliefNote(belief: Partial<PropagandaBelief> | undefined): string {
  if (!belief) return '';
  const parts: string[] = [];
  for (const key of ['trust', 'fear', 'resentment'] as const) {
    const value = belief[key] ?? 0;
    if (value !== 0) parts.push(`${key} ${value > 0 ? '+' : '\u2212'}${Math.abs(value)}`);
  }
  return parts.length > 0 ? ` Belief: ${parts.join(', ')}.` : '';
}
