/**
 * Wave 105 — the Mädchen's execution missions. Beyond the foreign operations,
 * anyone of the realm is fair game while her bloodlust is high enough:
 * citizens of the forum, the household's pets, and her own family.
 *
 * The gate is the bloodlust threshold — no Elite rank, no drill count, no
 * foreign-war prerequisite. A successful killing spends the bloodlust, draws
 * heat and notoriety, and leaves the deed on the house.
 */
import type { CampaignState, DeedKind } from './types';
import { recordDeed } from './deedsEngine';
import { consumeSentient } from './beastLabEngine';
import {
  MADCHEN_BLOODLUST_MAX,
  MADCHEN_MAX_HEAT,
  MADCHEN_OPERATION_HEAT_LOCK,
  madchenBloodlust,
  madchenHeat,
} from './madchenOperations';
import { MADCHEN_NOTORIETY_MAX, madchenNotoriety } from './madchenHell';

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
  const chance = clamp(def.baseChance - excess * 0.004 - madchenHeat(heir) * 0.002, 0.15, 0.95);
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
