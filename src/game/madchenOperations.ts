/**
 * The Atlantis Mädchen — from first blood to the silent knife.
 *
 * Bloodlust is the arena's ledger kept on a girl's own nerves. It climbs with
 * every victory on the sand, colours the meter shown in the real-time show, and
 * is the currency her handler spends on covert work beyond the walls: sabotage,
 * bombing, and at last assassination. Everything is persisted on the heir, so
 * legacy saves start cold at zero.
 */
import type { CampaignState, DynastyHeir, MadchenOperationRecord, NationState } from './types';
import { recordDeed } from './deedsEngine';
import { chanceryVeilChanceBonus, chanceryVeilHeatDelta } from './chanceryVeil';

export const MADCHEN_BLOODLUST_MAX = 100;
export const MADCHEN_FIRST_BLOOD_GAIN = 22;
export const MADCHEN_VICTORY_GAIN = 8;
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
    description: 'Cut the grain roads and the garrison payroll. −10 stability, +5 infiltration.',
  },
  {
    kind: 'bombing',
    label: 'Bombing',
    cost: 90,
    baseChance: 0.52,
    bloodCost: 25,
    description: 'After a successful sabotage: a night of fire in the forum. −20 stability, −8 garrison.',
  },
  {
    kind: 'assassination',
    label: 'Assassination',
    cost: 150,
    baseChance: 0.42,
    bloodCost: 40,
    description: 'After sabotage and bombing: the Regulator does not wake. +25 heat, +10 notoriety.',
  },
];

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
  // An ordinary win feeds bloodlust but cannot open the ledger: First Blood is
  // only the Ludi Unterkind bout against an explicitly male Unterkind.
  const firstBlood = heir.madchen.firstBloodCycle === undefined && options?.firstBloodEligible !== false;
  const gain = firstBlood ? MADCHEN_FIRST_BLOOD_GAIN : MADCHEN_VICTORY_GAIN;
  const bloodlust = clamp(madchenBloodlust(heir) + gain, 0, MADCHEN_BLOODLUST_MAX);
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
      ? `${heir.name} tastes her first blood on the sand. The Mädchen's ledger opens at ${bloodlust} bloodlust.`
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
      madchen: { ...madchen, heat: clamp(heat - MADCHEN_HEAT_DECAY_PER_CYCLE, 0, MADCHEN_MAX_HEAT) },
    };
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
    return fail(`${def.label} needs ${def.bloodCost} bloodlust (has ${madchenBloodlust(heir)}). Win more arena bouts to feed the ledger.`);
  }
  if (!nation) return fail('No such target.');
  if (nation.id === 'imperium') return fail('The Imperium is not a target of its own Mädchen.');
  if (!nation.regulatorAlive) return fail(`${nation.regulatorName} is already dead.`);
  if (campaign.dinarii < def.cost) return fail(`The cell needs ${def.cost} DA; you have ${campaign.dinarii}.`);
  if (kind === 'bombing' && !hasSuccessfulOperation(heir, 'sabotage', targetId)) return fail('Sabotage this city first — the cell needs a hole to walk through.');
  if (kind === 'assassination' && !hasSuccessfulOperation(heir, 'bombing', targetId)) return fail('Bomb this city first — the guards must be blind before the knife.');
  if (kind === 'assassination' && !hasSuccessfulOperation(heir, 'sabotage', targetId)) return fail('Sabotage this city first — the cell needs a route to the Regulator.');
  if (madchenHeat(heir) >= MADCHEN_OPERATION_HEAT_LOCK) return fail(`Heat is too high (${madchenHeat(heir)}/100). Rest the cell — each cycle cools 8 heat.`);
  // Nomen Indictum: while her name is unwritten the cell works at +0.05 chance.
  const chance = clamp(
    def.baseChance + madchenBloodlust(heir) * 0.003 - madchenHeat(heir) * 0.002 + chanceryVeilChanceBonus(campaign, heirId),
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
  const baseHeatDelta = success ? (kind === 'assassination' ? 25 : kind === 'bombing' ? 10 : 4) : 14;
  // Nomen Indictum: while her name is unwritten she draws half the heat (rounded up).
  const heat = clamp(madchenHeat(heir) + chanceryVeilHeatDelta(campaign, heirId, baseHeatDelta), 0, MADCHEN_MAX_HEAT);
  let next: CampaignState = {
    ...campaign,
    dinarii: campaign.dinarii - def.cost,
    nations: campaign.nations.map((n) =>
      n.id === targetId
        ? {
            ...n,
            stability: clamp(n.stability - (success ? (kind === 'sabotage' ? 10 : kind === 'bombing' ? 20 : 25) : 0), 0, 100),
            infiltration: clamp((n.infiltration ?? 0) + (success ? (kind === 'sabotage' ? 5 : kind === 'bombing' ? 8 : 0) : 0), 0, 100),
            garrisonPower: clamp(n.garrisonPower - (success && kind === 'bombing' ? 8 : 0), 0, 100),
            regulatorAlive: success && kind === 'assassination' ? false : n.regulatorAlive,
          }
        : n
    ),
    dynasty: {
      ...campaign.dynasty,
      heirs: campaign.dynasty.heirs.map((h) =>
        h.id === heirId
          ? { ...h, madchen: { ...h.madchen!, bloodlust, heat, operations: [...(h.madchen?.operations ?? []), record] } }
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
      next = recordDeed(next, 'zersetzung', `${heir.name} led a Mädchen ${def.label.toLowerCase()} in ${nation.name}.`);
      message = kind === 'sabotage'
        ? `${heir.name} sabotages ${nation.name}: grain roads and payrolls severed. −10 stability, +5 infiltration. Heat ${heat}.`
        : `${heir.name} bombs ${nation.name}: the forum burns through the night. −20 stability, −8 garrison. Heat ${heat}.`;
    }
  } else {
    message = `${heir.name}'s ${def.label.toLowerCase()} in ${nation.name} fails. The coin is gone; heat rises to ${heat}.`;
  }
  next = { ...next, markusBriefing: message };
  return { state: next, ok: true, success, message };
}
