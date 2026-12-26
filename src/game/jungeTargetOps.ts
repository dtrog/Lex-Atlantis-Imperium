/**
 * Wave 114 (Lane A) — the Atlantis Jungen's direct hand: the seeded darkness
 * die and the fair-game strike list.
 *
 * The Atlantis Jungen (and the Atlantis Mädchen, never translated) are the
 * school's shadow instruments. This module adds the two player-facing verbs
 * the Jungen were missing next to the Mädchen bloodlust roll:
 *
 *  - `rollJungeDarkness` — a seeded 6–12 darkness rise (the mirror of
 *    `rollMadchenBloodlust`), applied strictly through `addJungenDarkness`.
 *  - `jungeTargetList` / `jungeStrike` — the fair-game target pool (citizens,
 *    beasts, pets, family, the hired psychiatrist) and the direct strike,
 *    gated behind graduation (Junge · Elite) and booked exclusively through
 *    the existing ledgers: Jungen darkness/heat, deeds/notoriety,
 *    `consumeSentient` for kills, relationship ledgers, and
 *    `propagandaBelief` for Zersetzung.
 *
 * The die is deterministic: `hashUnit` over the campaign cycle, the heir,
 * the action and how many times he has already rolled this cycle — the same
 * state yields the same die. Like the Mädchen bloodlust roll it may be rolled
 * again within the same cycle (each roll takes the next seed off the counter),
 * so the player can speed the shadow up instead of waiting for the next cycle.
 */

import type {
  AsylumInmate,
  CampaignState,
  DeedKind,
  DynastyHeir,
  JungenMindRiteKind,
  JungenOperationRecord,
  PropagandaBelief,
} from './types';
import {
  addJungenDarkness,
  heirJungenDarkness,
  isGraduatedJunge,
  JUNGEN_RITE_ORDER,
  performJungenRite,
  sealedJungenRites,
} from './jungenEngine';
import { heirJungenHeat } from './jungenMissionBoard';
import { recordDeed } from './deedsEngine';
import { consumeSentient } from './beastLabEngine';
import { recordRemains } from './undertakerEngine';
import { addPropagandaBelief } from './propagandaEngine';
import { hashUnit } from './madchenKeeper';
import { consortTarget, moodForGrievance } from './spouseDynamics';
import {
  ZERSETZUNG_DARKNESS_REWARD,
  ZERSETZUNG_FAIL_HEAT,
  ZERSETZUNG_HEAT,
  ZERSETZUNG_ROUND_TABLE,
  resolveZersetzung,
  type ZersetzungRoundOutcome,
} from './zersetzungResolver';

/** The heat ceiling the Junge strike ledger shares with the mission board. */
export const JUNGE_STRIKE_HEAT_MAX = 100;

/** Stable target id for the hired family psychiatrist (matches jungenEngine). */
export const JUNGE_PSYCHIATRIST_TARGET_ID = 'family_psychiatrist';

export type JungeStrikeTargetKind =
  | 'citizen'
  | 'beast'
  | 'pet'
  | 'heir'
  | 'spouse'
  | 'psychiatrist'
  | 'prisoner'
  | 'slave';

export interface JungeStrikeTarget {
  id: string;
  name: string;
  kind: JungeStrikeTargetKind;
}

export type JungeStrikeMethod = 'zersetzung' | 'torture';

export interface JungeStrikeMethodSpec {
  id: JungeStrikeMethod;
  /** Display label, e.g. 'Assassination'. */
  label: string;
  /** Flavour line for the mission board. */
  description: string;
  /** DA spent on the attempt (spent even when it fails). */
  cost: number;
  /** Success probability the seeded unit roll is measured against. */
  chance: number;
  /** Darkness rise on success, booked through addJungenDarkness. */
  darkness: number;
  /** Heat on success (clamped 0–100). */
  heat: number;
  /** Heat on failure (clamped 0–100). */
  failHeat: number;
  /** Deed booked on success (notoriety follows the deed ledger). */
  deed: DeedKind;
  /** Belief delta booked on success (Zersetzung and its cruelties). */
  belief?: Partial<PropagandaBelief>;
}

/** The one method table: cost / chance / darkness / heat / deed per strike. */
export const JUNGE_STRIKE_METHODS: readonly JungeStrikeMethod[] = [
  'zersetzung',
  'torture',
] as const;

const DEFAULT_ZERSETZUNG = ZERSETZUNG_ROUND_TABLE.simple_sabotage;

export const JUNGE_STRIKE_METHOD_TABLE: Readonly<Record<JungeStrikeMethod, JungeStrikeMethodSpec>> = {
  // Wave 119 — Zersetzung is branched to resolveZersetzung before this table
  // is read. Its row now carries only the label and the DEFAULT technique's
  // headline numbers (simple_sabotage); the eleven real rows live in
  // ZERSETZUNG_ROUND_TABLE (src/game/zersetzungResolver.ts).
  zersetzung: {
    id: 'zersetzung',
    label: 'Zersetzung',
    description: 'Eleven techniques of rot from within; the chosen technique prices, rolls and lands it.',
    cost: DEFAULT_ZERSETZUNG.cost,
    chance: DEFAULT_ZERSETZUNG.chance,
    darkness: ZERSETZUNG_DARKNESS_REWARD,
    heat: ZERSETZUNG_HEAT,
    failHeat: ZERSETZUNG_FAIL_HEAT,
    deed: 'zersetzung',
    belief: DEFAULT_ZERSETZUNG.belief,
  },
  torture: {
    id: 'torture',
    label: 'Torture',
    description: 'The slow craft of pain; the city fears what it cannot see.',
    cost: 90,
    chance: 0.5,
    darkness: 12,
    heat: 15,
    failHeat: 10,
    deed: 'torture',
    belief: { fear: 2 },
  },
};

/** Wave 116 — the consort grieves at a landed torture strike: her grief RISES. */
const SPOUSE_GRIEVANCE_DELTA: Readonly<Partial<Record<JungeStrikeMethod, number>>> = {
  torture: 15,
};

export interface JungeDarknessRollOptions {
  /** Optional forced unit roll in [0, 1); defaults to the seeded hashUnit roll. */
  unit?: number;
}

export interface JungeDarknessRollResult {
  state: CampaignState;
  ok: boolean;
  roll: number;
  message: string;
}

export interface JungeStrikeOutcome {
  targetId: string;
  targetName: string;
  targetKind: JungeStrikeTargetKind;
  method: JungeStrikeMethod;
  roll: number;
  chance: number;
  success: boolean;
  darknessDelta: number;
  heatDelta: number;
  removed: boolean;
  /** Wave 119 — the full eleven-technique Zersetzung round, when the method is 'zersetzung'. */
  zersetzung?: ZersetzungRoundOutcome;
}

export interface JungeStrikeResult {
  state: CampaignState;
  ok: boolean;
  message: string;
  outcome?: JungeStrikeOutcome;
}

function clampInt(value: number, min: number, max: number): number {
  const n = Number.isFinite(value) ? Math.round(value) : min;
  return Math.max(min, Math.min(max, n));
}

function finiteCycle(cycle: unknown): number {
  const n = typeof cycle === 'number' && Number.isFinite(cycle) ? Math.floor(cycle) : 0;
  return Math.max(0, n);
}

function updateHeir(
  campaign: CampaignState,
  heirId: string,
  fn: (heir: DynastyHeir) => DynastyHeir,
): CampaignState {
  const heirs = Array.isArray(campaign.dynasty?.heirs) ? campaign.dynasty.heirs : [];
  let touched = false;
  const next = heirs.map((h) => {
    if (h.id !== heirId) return h;
    touched = true;
    return fn(h);
  });
  if (!touched) return campaign;
  return { ...campaign, dynasty: { ...campaign.dynasty, heirs: next } };
}

/**
 * The Jungen darkness die: a seeded 6–12 rise (the mirror of the Atlantis
 * Mädchen bloodlust die), applied through `addJungenDarkness`. Refused —
 * state untouched — unless the heir is enrolled in the Atlantis Jungen.
 * May be rolled again within the same cycle (mirroring `rollMadchenBloodlust`):
 * the per-cycle roll counter moves the seed on, so repeats do not repeat the die.
 */
export function rollJungeDarkness(
  campaign: CampaignState,
  heirId: string,
  opts?: JungeDarknessRollOptions,
): JungeDarknessRollResult {
  const heir = campaign.dynasty?.heirs?.find((h) => h.id === heirId);
  if (!heir) {
    return { state: campaign, ok: false, roll: 0, message: 'No such heir.' };
  }
  if (!heir.jungen?.enrolled) {
    return {
      state: campaign,
      ok: false,
      roll: 0,
      message: `${heir.name} is not of the Atlantis Jungen.`,
    };
  }
  const cycle = finiteCycle(campaign.cycle);
  // A legacy save with a darknessRollCycle but no counter has already rolled
  // once this cycle, so its next roll takes the second seed (never a repeat).
  const rollsThisCycle =
    heir.jungen.darknessRollCycle === cycle ? (heir.jungen.darknessRollCount ?? 1) : 0;
  const forced = opts?.unit;
  const seed = `${cycle}|${heirId}|junge-darkness-roll`;
  const rawUnit =
    typeof forced === 'number' && Number.isFinite(forced)
      ? forced
      : hashUnit(rollsThisCycle === 0 ? seed : `${seed}|${rollsThisCycle}`);
  const unit = Math.max(0, Math.min(0.999999, rawUnit));
  const roll = 6 + Math.floor(unit * 7);
  const before = heirJungenDarkness(heir);
  const state = addJungenDarkness(campaign, heirId, roll);
  const rolled = updateHeir(state, heirId, (h) => ({
    ...h,
    jungen: { ...h.jungen!, darknessRollCycle: cycle, darknessRollCount: rollsThisCycle + 1 },
  }));
  const after = heirJungenDarkness(state.dynasty.heirs.find((h) => h.id === heirId));
  return {
    state: rolled,
    ok: true,
    roll,
    message: `${heir.name} rolls the darkness die: +${roll} → ${after}/100. The Atlantis Jungen shadow deepens.`,
  };
}

/** Every fair-game target of the Atlantis Jungen, in stable id order per kind. */
export function jungeTargetList(campaign: CampaignState, heirId: string): JungeStrikeTarget[] {
  const targets: JungeStrikeTarget[] = [];
  const consort = consortTarget(campaign);
  const consortAgentId = consort?.agentId ?? null;
  const byId = (a: { id: string }, b: { id: string }) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

  const agents = (Array.isArray(campaign?.autonomousAgents) ? campaign.autonomousAgents : [])
    .filter(
      (a) =>
        a && typeof a.id === 'string' && a.id.length > 0 &&
        typeof a.name === 'string' && a.name.length > 0,
    )
    .filter((a) => a.id !== consortAgentId)
    .sort(byId);
  for (const a of agents) targets.push({ id: a.id, name: a.name, kind: 'citizen' });

  const animals = (Array.isArray(campaign?.pets) ? campaign.pets : [])
    .filter(
      (p) =>
        p && typeof p.id === 'string' && p.id.length > 0 &&
        typeof p.name === 'string' && p.name.length > 0,
    )
    .sort(byId);
  for (const p of animals) {
    targets.push({ id: p.id, name: p.name, kind: p.origin === 'Pet' ? 'pet' : 'beast' });
  }

  const heirs = (Array.isArray(campaign?.dynasty?.heirs) ? campaign.dynasty.heirs : [])
    .filter((h) => h && h.id !== heirId)
    .sort(byId);
  for (const h of heirs) targets.push({ id: h.id, name: h.name, kind: 'heir' });

  if (consort) targets.push({ id: consort.id, name: consort.name, kind: 'spouse' });

  if (campaign?.familyPsychiatrist?.hired) {
    targets.push({
      id: JUNGE_PSYCHIATRIST_TARGET_ID,
      name: 'the family psychiatrist',
      kind: 'psychiatrist',
    });
  }

  // Wave 118 — the cells and the slave rolls are fair game too.
  const prisoners = (Array.isArray(campaign?.prisoners) ? campaign.prisoners : [])
    .filter((p) => p && typeof p.id === 'string' && p.id.length > 0 && typeof p.name === 'string' && p.name.length > 0)
    .sort(byId);
  for (const p of prisoners) targets.push({ id: p.id, name: p.name, kind: 'prisoner' });

  const slaves = (Array.isArray(campaign?.slaves) ? campaign.slaves : [])
    .filter((s) => s && typeof s.id === 'string' && s.id.length > 0 && typeof s.name === 'string' && s.name.length > 0)
    .sort(byId);
  for (const s of slaves) targets.push({ id: s.id, name: s.name, kind: 'slave' });

  return targets;
}

function withSpouseGrievance(state: CampaignState, delta: number): CampaignState {
  const sp = state.spouseState;
  if (!sp) return state;
  const base = typeof sp.grievance === 'number' && Number.isFinite(sp.grievance) ? sp.grievance : 0;
  const grievance = clampInt(base + delta, 0, 100);
  return { ...state, spouseState: { ...sp, grievance, mood: moodForGrievance(grievance) } };
}

/** A person the shadow broke is committed to the Insane Asylum (one record per origin). */
function asylumInmateFor(
  name: string,
  originKind: AsylumInmate['originKind'],
  originId: string,
  cycle: number,
  disorder: string,
  heirSnapshot?: AsylumInmate['heirSnapshot']
): AsylumInmate {
  return {
    id: 'inmate_' + cycle + '_' + originId,
    name,
    originKind,
    originId,
    psyche: 0,
    disorder,
    criminalRecord: 20,
    institutionalized: true,
    enslaved: false,
    tortured: false,
    committedCycle: cycle,
    ...(heirSnapshot ? { heirSnapshot } : {}),
  };
}

function withAsylumInmate(state: CampaignState, record: AsylumInmate): CampaignState {
  const list = Array.isArray(state.asylumInmates) ? state.asylumInmates : [];
  if (list.some((i) => i.originKind === record.originKind && i.originId === record.originId)) return state;
  return { ...state, asylumInmates: [record, ...list] };
}

/**
 * Wave 119 — book a landed TORTURE’s real consequences.
 *
 * Torture kills through the sentient and remains ledgers (an heir or consort
 * through consumeSentient; a citizen, a pet, the psychiatrist, a prisoner or
 * a slave through recordRemains and removal from their roll) and the consort
 * grieves +15. Zersetzung never reaches this function: `jungeStrike` hands it
 * to `resolveZersetzung` (src/game/zersetzungResolver.ts), which owns the
 * eleven techniques, the psyche hit, humiliation and the belief movement.
 */
function applyStrikeSuccess(
  state: CampaignState,
  heir: DynastyHeir,
  target: JungeStrikeTarget,
  spec: JungeStrikeMethodSpec,
): { state: CampaignState; removed: boolean } {
  const cause = `${spec.label} by ${heir.name} of the Atlantis Jungen`;
  let next = state;
  let removed = false;

  if (spec.id === 'torture') {
    if (target.kind === 'heir') {
      next = consumeSentient(next, target.id, 'heir', cause);
      removed = true;
    } else if (target.kind === 'spouse') {
      next = consumeSentient(next, target.id, 'spouse', cause);
      removed = true;
    } else if (target.kind === 'citizen') {
      const agents = Array.isArray(next.autonomousAgents) ? next.autonomousAgents : [];
      const agent = agents.find((a) => a.id === target.id);
      next = recordRemains(next, { name: agent?.name ?? target.name, kind: 'citizen', cause });
      next = { ...next, autonomousAgents: agents.filter((a) => a.id !== target.id) };
      removed = true;
    } else if (target.kind === 'pet' || target.kind === 'beast') {
      const pets = Array.isArray(next.pets) ? next.pets : [];
      next = recordRemains(next, { name: target.name, kind: 'other', cause });
      next = { ...next, pets: pets.filter((p) => p.id !== target.id) };
      removed = true;
    } else if (target.kind === 'psychiatrist') {
      if (next.familyPsychiatrist) {
        next = { ...next, familyPsychiatrist: { ...next.familyPsychiatrist, hired: false } };
      }
      removed = true;
    } else if (target.kind === 'prisoner') {
      const prisoners = Array.isArray(next.prisoners) ? next.prisoners : [];
      next = recordRemains(next, { name: target.name, kind: 'prisoner', cause });
      next = { ...next, prisoners: prisoners.filter((p) => p.id !== target.id) };
      removed = true;
    } else if (target.kind === 'slave') {
      next = consumeSentient(next, target.id, 'slave', cause);
      removed = true;
    }
  }

  if (next.spouseState) {
    next = withSpouseGrievance(next, SPOUSE_GRIEVANCE_DELTA[spec.id] ?? 0);
  }

  if (spec.belief) {
    next = { ...next, propagandaBelief: addPropagandaBelief(next.propagandaBelief, spec.belief) };
  }
  return { state: next, removed };
}

/**
 * The direct strike. Only a graduate (Junge · Elite) may strike.
 *
 * `method === 'zersetzung'` is the Wave 119 eleven-technique duel, handed to
 * `resolveZersetzung` with the chosen `techniqueId` and `gangBrotherId`: its
 * cost, seeded roll, psyche hit, humiliation, gang and walking ghost all come
 * from the resolver (src/game/zersetzungResolver.ts). Every other method
 * (`torture`) is still one row of JUNGE_STRIKE_METHOD_TABLE against one
 * fair-game target, seeded per target+method: the coin is spent on the attempt
 * either way and the effects book through the existing ledgers.
 */
export function jungeStrike(
  campaign: CampaignState,
  heirId: string,
  targetId: string,
  method: string,
  techniqueId: string = 'simple_sabotage',
  gangBrotherId: string | null = null,
): JungeStrikeResult {
  const heir = campaign.dynasty?.heirs?.find((h) => h.id === heirId);
  if (!heir) return { state: campaign, ok: false, message: 'No such heir.' };
  if (!heir.jungen?.enrolled) {
    return { state: campaign, ok: false, message: `${heir.name} is not of the Atlantis Jungen.` };
  }
  if (!isGraduatedJunge(heir)) {
    return {
      state: campaign,
      ok: false,
      message: `${heir.name} has not yet earned the Junge · Elite rank — the direct strike is a graduate's work.`,
    };
  }
  if (method === 'zersetzung') {
    // Wave 119 — the eleven-technique duel: the resolver owns cost, seed,
    // psyche, humiliation, gang and the walking ghost. Nothing below this
    // branch runs for Zersetzung (no second charge, no flat trauma).
    const r = resolveZersetzung(campaign, heirId, targetId, techniqueId, { gangBrotherId });
    if (!r.ok || !r.outcome) return { state: r.state, ok: false, message: r.message };
    const o = r.outcome;
    return {
      state: r.state,
      ok: true,
      message: r.message,
      outcome: {
        targetId: o.targetId,
        targetName: o.targetName,
        targetKind: o.targetKind,
        method: 'zersetzung',
        roll: o.roll,
        chance: o.chance,
        success: o.success,
        darknessDelta: o.darknessDelta,
        heatDelta: o.heatDelta,
        removed: o.removed,
        zersetzung: o,
      },
    };
  }

  const spec = (JUNGE_STRIKE_METHOD_TABLE as Record<string, JungeStrikeMethodSpec | undefined>)[
    method
  ];
  if (!spec) return { state: campaign, ok: false, message: 'Unknown strike method.' };
  const target = jungeTargetList(campaign, heirId).find((t) => t.id === targetId);
  if (!target) {
    return { state: campaign, ok: false, message: 'No such fair-game target for the Atlantis Jungen.' };
  }
  const gateCycle = finiteCycle(campaign.cycle);
  if (heir.jungen.lastStrikeCycle?.[targetId] === gateCycle) {
    return {
      state: campaign,
      ok: false,
      message:
        heir.name + ' has already struck ' + target.name + ' this cycle — one strike per target per cycle.',
    };
  }
  const purse =
    typeof campaign.dinarii === 'number' && Number.isFinite(campaign.dinarii) ? campaign.dinarii : 0;
  if (purse < spec.cost) {
    return {
      state: campaign,
      ok: false,
      message: `The ${spec.label.toLowerCase()} needs ${spec.cost} DA; you have ${purse}.`,
    };
  }

  const cycle = finiteCycle(campaign.cycle);
  const unit = hashUnit(`${cycle}|${heirId}|${targetId}|${method}|junge_strike`);
  const success = unit < spec.chance;
  const beforeHeat = heirJungenHeat(heir);
  const beforeDark = heirJungenDarkness(heir);

  let next: CampaignState = { ...campaign, dinarii: purse - spec.cost };
  let darknessDelta = 0;
  let removed = false;

  if (success) {
    next = addJungenDarkness(next, heirId, spec.darkness);
    // Wave 118 — a landed strike seals the next unsealed rite only when the
    // strike's own kind is that next rite, and it does so BEFORE the strike
    // books its lethal consequence: the victim is the proof, so he must still
    // be on the books. Once all four are sealed, or out of order, nothing seals.
    const cur = next.dynasty.heirs.find((h) => h.id === heirId);
    const nextRite = JUNGEN_RITE_ORDER.find((k) => cur && !sealedJungenRites(cur).includes(k));
    if (nextRite === spec.id) {
      const proof =
        spec.id === 'zersetzung'
          ? { targetId: target.id, targetName: target.name }
          : { victimId: target.id, targetName: target.name };
      const sealed = performJungenRite(next, heirId, spec.id as JungenMindRiteKind, proof);
      if (sealed.ok) next = sealed.state;
    }
    const applied = applyStrikeSuccess(next, heir, target, spec);
    next = applied.state;
    removed = applied.removed;
    const afterDark = heirJungenDarkness(next.dynasty.heirs.find((h) => h.id === heirId));
    darknessDelta = afterDark - beforeDark;
  }

  const heatTarget = clampInt(beforeHeat + (success ? spec.heat : spec.failHeat), 0, JUNGE_STRIKE_HEAT_MAX);
  const heatDelta = heatTarget - beforeHeat;

  next = updateHeir(next, heirId, (h) => {
    const prev = Array.isArray(h.jungen?.operations) ? h.jungen.operations : [];
    const record: JungenOperationRecord = {
      id: `jungen_strike_${cycle}_${heirId}_${targetId}_${method}_${prev.length}`,
      kind: 'strike',
      targetId: target.id,
      targetName: target.name,
      cycle,
      success,
      darknessDelta,
      heatDelta,
      method: spec.id,
      detail: `${spec.label}: ${success ? 'landed' : 'slipped'} against ${target.name} (${target.kind}).`,
    };
    return {
      ...h,
      jungen: {
        ...(h.jungen ?? {}),
        enrolled: h.jungen?.enrolled ?? true,
        trainingCycles: h.jungen?.trainingCycles ?? 0,
        graduated: h.jungen?.graduated ?? false,
        heat: heatTarget,
        operations: [...prev, record],
        lastStrikeCycle: { ...(h.jungen?.lastStrikeCycle ?? {}), [target.id]: cycle },
        ...(success && spec.id === 'zersetzung' && h.jungen?.firstDemolitionCycle === undefined
          ? { firstDemolitionCycle: cycle }
          : {}),
      },
    };
  });

  if (success) {
    next = recordDeed(next, spec.deed, `${heir.name} of the Atlantis Jungen (${spec.id}) struck ${target.name}.`);
  }

  const afterHeat = heirJungenHeat(next.dynasty.heirs.find((h) => h.id === heirId));
  const afterDark = heirJungenDarkness(next.dynasty.heirs.find((h) => h.id === heirId));
  const message = success
    ? `${heir.name} lands ${spec.label.toLowerCase()} upon ${target.name}. Darkness ${afterDark}/100, heat ${afterHeat}/100.`
    : `${heir.name}'s ${spec.label.toLowerCase()} upon ${target.name} slips. The coin is spent; heat rises to ${afterHeat}/100.`;
  next = { ...next, markusBriefing: message };

  return {
    state: next,
    ok: true,
    message,
    outcome: {
      targetId: target.id,
      targetName: target.name,
      targetKind: target.kind,
      method: spec.id,
      roll: unit,
      chance: spec.chance,
      success,
      darknessDelta,
      heatDelta,
      removed,
    },
  };
}
