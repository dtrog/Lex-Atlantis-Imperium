/**
 * Per-fighter combat progression — beasts, children, spouses, citizens and
 * slaves all earn experience from the arena and from battles, raising their
 * combat power over an endless campaign.
 *
 * Purely functional: `grantFighterXp` writes `combatXp`/`combatLevel` onto the
 * underlying entity, and `getFighterCombatStats` derives live attack/HP used by
 * both the arena power rating and tactical-combat deployment.
 */
import type { CampaignState, CharacterStats } from './types';
import { madchenGraduateCombatBonus } from './madchenEngine';
import { madchenGladiusCombatBonus } from './madchenTraining';
import { madchenLegendRank } from './warProfessionEngine';
import { arenaWoundModifiersForFighter } from './arenaWounds';
import { arenaEpithetBoonForFighter } from './arenaHonour';

export type FighterKind = 'beast' | 'hybrid' | 'child' | 'spouse' | 'slave';

export const XP_PER_LEVEL = 100;
export const POWER_PER_LEVEL = 3;
export const ARENA_XP_PARTICIPATION = 20;
export const ARENA_XP_WIN = 40;
export const BATTLE_XP_WIN = 30;
export const BATTLE_XP_LOSS = 10;

/** Level from accumulated XP: 1 + floor(xp / 100). Non-finite XP is treated as zero. */
export function fighterLevel(xp: number): number {
  const safe = Number.isFinite(xp) ? xp : 0;
  return 1 + Math.floor(Math.max(0, safe) / XP_PER_LEVEL);
}

/** Flat power added to attack and maxHp per level gained. */
export function fighterPowerBonus(level: number): number {
  return Math.round((Math.max(1, level) - 1) * POWER_PER_LEVEL);
}

/**
 * Lethality multiplier a defeated fighter inflicts on the victor, consumed later
 * by combat integration. A graduated Mädchen bites back; consorts and heirs are
 * the deadliest charges.
 */
export function fighterLethality(kind: 'madchen' | 'consort' | 'heir', graduated: boolean): number {
  if (kind === 'madchen') return graduated ? 0.08 : 0;
  if (kind === 'consort' || kind === 'heir') return 0.15;
  return 0;
}

/** Convert a character's core stats into a baseline attack / HP for combat. */
export function characterCombatStats(stats: CharacterStats): { attack: number; maxHp: number } {
  const might = stats.might ?? 5;
  const agility = stats.agility ?? 5;
  const resilience = stats.resilience ?? 5;
  return {
    attack: 8 + Math.round(might * 1.5 + agility * 0.5),
    maxHp: 40 + resilience * 4,
  };
}

interface Leveled {
  combatXp?: number;
  combatLevel?: number;
}

function withXp<T extends Leveled>(entity: T, xp: number): T {
  const current =
    typeof entity.combatXp === 'number' && Number.isFinite(entity.combatXp) ? entity.combatXp : 0;
  const nextXp = current + xp;
  return { ...entity, combatXp: nextXp, combatLevel: fighterLevel(nextXp) };
}

/** Grant experience to a specific fighter, updating the owning roster. */
export function grantFighterXp(
  campaign: CampaignState,
  kind: FighterKind,
  id: string,
  xp: number
): CampaignState {
  if (!id || !Number.isFinite(xp) || xp <= 0) return campaign;

  if (kind === 'beast' || kind === 'hybrid') {
    return {
      ...campaign,
      pets: campaign.pets.map((p) => (p.id === id ? withXp(p, xp) : p)),
    };
  }
  if (kind === 'child') {
    return {
      ...campaign,
      dynasty: {
        ...campaign.dynasty,
        heirs: campaign.dynasty.heirs.map((h) => (h.id === id ? withXp(h, xp) : h)),
      },
    };
  }
  if (kind === 'spouse') {
    // Spouse and citizen allies are autonomous agents keyed by their agent id.
    return {
      ...campaign,
      autonomousAgents: campaign.autonomousAgents.map((a) => (a.id === id ? withXp(a, xp) : a)),
    };
  }
  // slave
  return {
    ...campaign,
    slaves: campaign.slaves.map((s) => (s.id === id ? withXp(s, xp) : s)),
  };
}

export interface FighterCombatStats {
  attack: number;
  maxHp: number;
}

export interface FighterXpProgress {
  xp: number;
  level: number;
  /** Total XP needed to reach the next level (level × XP_PER_LEVEL). */
  nextLevelXp: number;
}

/**
 * Current combat XP / level for a roster fighter, or null when the entity is
 * missing. Training Yard (Wave 37) and any UI read this.
 */
export function getFighterXpProgress(
  campaign: CampaignState,
  kind: FighterKind,
  id: string
): FighterXpProgress | null {
  if (!id) return null;
  let xpRaw: number | undefined;
  if (kind === 'beast' || kind === 'hybrid') {
    xpRaw = campaign.pets.find((p) => p.id === id)?.combatXp;
  } else if (kind === 'child') {
    xpRaw = campaign.dynasty.heirs.find((h) => h.id === id)?.combatXp;
  } else if (kind === 'spouse') {
    xpRaw = campaign.autonomousAgents.find((a) => a.id === id)?.combatXp;
  } else {
    xpRaw = campaign.slaves.find((s) => s.id === id)?.combatXp;
  }
  const xp = typeof xpRaw === 'number' && Number.isFinite(xpRaw) ? Math.max(0, Math.round(xpRaw)) : 0;
  const level = fighterLevel(xp);
  return { xp, level, nextLevelXp: Math.max(XP_PER_LEVEL, level * XP_PER_LEVEL) };
}

/** Grant battle experience to every fighter currently in the player's retinue. */
export function grantDeployedFighterXp(campaign: CampaignState, won: boolean): CampaignState {
  const xp = won ? BATTLE_XP_WIN : BATTLE_XP_LOSS;
  let next = campaign;
  if (next.activePetId) next = grantFighterXp(next, 'beast', next.activePetId, xp);
  if (next.activeAllySupport) {
    const kind: FighterKind = next.activeAllySupport.source === 'Child' ? 'child' : 'spouse';
    next = grantFighterXp(next, kind, next.activeAllySupport.id, xp);
  }
  if (next.activeSlaveId) next = grantFighterXp(next, 'slave', next.activeSlaveId, xp);
  return next;
}

/**
 * Live combat stats for a fighter, folding its level bonus into a baseline.
 * Returns null when the entity no longer exists (dangling reference).
 */
export function getFighterCombatStats(
  campaign: CampaignState,
  kind: FighterKind,
  id: string
): FighterCombatStats | null {
  // Wave 35 — the fighter's current byname boon (zero when it has none).
  const boon = arenaEpithetBoonForFighter(campaign, kind, id);
  if (kind === 'beast' || kind === 'hybrid') {
    const beast = campaign.pets.find((p) => p.id === id);
    if (!beast) return null;
    const bonus = fighterPowerBonus(beast.combatLevel ?? 1);
    const wound = arenaWoundModifiersForFighter(campaign, kind, id);
    return {
      attack: Math.max(1, beast.stats.attack + bonus + wound.attack + boon.attack),
      maxHp: Math.max(1, beast.stats.maxHp + bonus + wound.maxHp + boon.maxHp),
    };
  }
  if (kind === 'child') {
    const heir = campaign.dynasty.heirs.find((h) => h.id === id);
    if (!heir) return null;
    // Wave 103 (E1) — the Gladius discipline adds an effective combat level for
    // every 2 levels trained (levels 2–3 → +1, level 4 → +2), on top of the
    // legacy combatLevel and the +8 Elite graduation bonus below.
    const bonus = fighterPowerBonus((heir.combatLevel ?? 1) + madchenGladiusCombatBonus(heir));
    const graduateBonus = madchenGraduateCombatBonus(heir);
    const wound = arenaWoundModifiersForFighter(campaign, kind, id);
    // Old saves predate tutoring: a missing level must not poison combat with NaN.
    const tutoring = Number.isFinite(heir.tutoringLevel) ? heir.tutoringLevel : 0;
    return {
      attack: Math.max(1, 14 + tutoring * 3 + bonus + graduateBonus + wound.attack + boon.attack),
      maxHp: Math.max(1, 52 + tutoring * 8 + bonus + graduateBonus + wound.maxHp + boon.maxHp),
    };
  }
  if (kind === 'spouse') {
    const agent = campaign.autonomousAgents.find((a) => a.id === id);
    if (!agent) return null;
    const bonus = fighterPowerBonus(agent.combatLevel ?? 1);
    const wound = arenaWoundModifiersForFighter(campaign, kind, id);
    return {
      attack: Math.max(1, 16 + Math.floor((agent.loyalty ?? 50) / 15) + bonus + wound.attack + boon.attack),
      maxHp: Math.max(1, 58 + Math.floor((agent.relationship?.affinity ?? 50) / 4) + bonus + wound.maxHp + boon.maxHp),
    };
  }
  // slave
  const slave = campaign.slaves.find((s) => s.id === id);
  if (!slave) return null;
  const bonus = fighterPowerBonus(slave.combatLevel ?? 1);
  const base = characterCombatStats(slave.stats);
  const wound = arenaWoundModifiersForFighter(campaign, kind, id);
  return {
    attack: Math.max(1, base.attack + bonus + wound.attack + boon.attack),
    maxHp: Math.max(1, base.maxHp + bonus + wound.maxHp + boon.maxHp),
  };
}

/**
 * Wave 103 (E5) — the arena byname a graduated Mädchen has earned on the legend
 * ladder ("the Knife" → "the Silent Knife" → "the Night Regulator" → "the
 * Legend"). Returns null for anyone who is not enrolled and graduated, so the
 * ladder never labels a girl still in the camps.
 */
export function madchenLegendByname(campaign: CampaignState, heirId: string): string | null {
  const heir = campaign.dynasty.heirs.find((h) => h.id === heirId);
  if (!heir?.madchen?.enrolled || !heir.madchen.graduated) return null;
  return madchenLegendRank(campaign, heirId).byname;
}

/** Fighter-facing wrapper: only Mädchen children carry a legend byname. */
export function fighterLegendByname(campaign: CampaignState, kind: FighterKind, id: string): string | null {
  if (kind !== 'child') return null;
  return madchenLegendByname(campaign, id);
}
