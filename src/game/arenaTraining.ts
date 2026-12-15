/**
 * Wave 37 — The Training Yard.
 *
 * Every fighter in the Ludus can be drilled between cards. One paid session per
 * fighter per campaign cycle buys `ARENA_TRAINING_XP` combat XP through the
 * existing fighter progression (`grantFighterXp`), raising combat level and
 * therefore the stat bonus used by the arena and tactical fights.
 *
 * Pure helpers over `campaign.arenaTraining` (fighter key → last trained cycle);
 * old saves read as never trained.
 */
import type { CampaignState } from './types';
import {
  grantFighterXp,
  getFighterXpProgress,
  type FighterKind,
} from './fighterProgression';

export const ARENA_TRAINING_XP = 40;
export const ARENA_TRAINING_BASE_COST = 30;
export const ARENA_TRAINING_LEVEL_COST = 10;
export const ARENA_TRAINING_LIMIT = 64;
export const ARENA_TRAINING_PER_CYCLE = 1;

export interface ArenaTrainingOption {
  fighterKey: string;
  kind: FighterKind;
  id: string;
  name: string;
  level: number;
  xp: number;
  nextLevelXp: number;
  cost: number;
  xpGain: number;
  trainedThisCycle: boolean;
}

/** Training session cost: 30 DA at Level 1, +10 DA per level above it. */
export function arenaTrainingCost(level: number): number {
  const safeLevel =
    typeof level === 'number' && Number.isFinite(level) ? Math.max(1, Math.floor(level)) : 1;
  return ARENA_TRAINING_BASE_COST + ARENA_TRAINING_LEVEL_COST * (safeLevel - 1);
}

/** Loadout-style fighter key (`hybrid` shares the `beast` key). */
export function arenaTrainingKey(kind: string, id: string): string {
  return `${kind === 'hybrid' ? 'beast' : kind}:${id}`;
}

function nonNegativeCycle(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return null;
  return Math.floor(value);
}

/** Validate a persisted last-trained map: corrupt entries drop, entries cap at 64. */
export function normalizeArenaTraining(value: unknown): Record<string, number> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const out: Record<string, number> = {};
  for (const [key, raw] of Object.entries(value as Record<string, unknown>)) {
    if (Object.keys(out).length >= ARENA_TRAINING_LIMIT) break;
    if (!key) continue;
    const cycle = nonNegativeCycle(raw);
    if (cycle === null) continue;
    out[key] = cycle;
  }
  return out;
}

interface TrainingCandidate {
  kind: FighterKind;
  id: string;
  name: string;
}

/** The roster the yard can train: active beast, consort, heirs and living slaves. */
function trainingCandidates(campaign: CampaignState): TrainingCandidate[] {
  const list: TrainingCandidate[] = [];
  const pet = campaign.pets?.find((p) => p.id === campaign.activePetId);
  // Only a tamed active beast stands in the Ludus (legacy corrupt saves only).
  if (pet && pet.id && pet.tamed === true) {
    list.push({ kind: 'beast', id: pet.id, name: pet.name || pet.id });
  }
  const spouseId = campaign.dynasty?.spouseAgentId;
  if (spouseId) {
    const spouse = campaign.autonomousAgents?.find((a) => a.id === spouseId);
    if (spouse) {
      list.push({
        kind: 'spouse',
        id: spouse.id,
        name: spouse.name || campaign.dynasty.spouseName || spouse.id,
      });
    }
  }
  for (const heir of campaign.dynasty?.heirs ?? []) {
    if (!heir || !heir.id) continue;
    list.push({ kind: 'child', id: heir.id, name: heir.name || heir.id });
  }
  for (const slave of campaign.slaves ?? []) {
    if (!slave || !slave.id || !(slave.health > 0)) continue;
    list.push({ kind: 'slave', id: slave.id, name: slave.name || slave.id });
  }
  return list;
}

/** Every trainable fighter, with level/XP, cost, XP gain and per-cycle state. */
export function arenaTrainingOptions(campaign: CampaignState): ArenaTrainingOption[] {
  const last = campaign.arenaTraining ?? {};
  const out: ArenaTrainingOption[] = [];
  for (const candidate of trainingCandidates(campaign)) {
    const progress = getFighterXpProgress(campaign, candidate.kind, candidate.id);
    if (!progress) continue;
    const fighterKey = arenaTrainingKey(candidate.kind, candidate.id);
    out.push({
      fighterKey,
      kind: candidate.kind,
      id: candidate.id,
      name: candidate.name,
      level: progress.level,
      xp: progress.xp,
      nextLevelXp: progress.nextLevelXp,
      cost: arenaTrainingCost(progress.level),
      xpGain: ARENA_TRAINING_XP,
      trainedThisCycle: last[fighterKey] === campaign.cycle,
    });
  }
  return out;
}

export function arenaTrainingOffer(
  campaign: CampaignState,
  fighterKey: string
): ArenaTrainingOption | null {
  return arenaTrainingOptions(campaign).find((option) => option.fighterKey === fighterKey) ?? null;
}

export interface ArenaTrainingResult {
  state: CampaignState;
  ok: boolean;
  message: string;
  cost: number;
  xpGained: number;
  leveledUp: boolean;
  level: number;
}

/**
 * Train one fighter: pay the session cost, grant the XP through
 * `grantFighterXp`, and mark the fighter trained for this cycle. Refused (state
 * returned untouched) when the fighter is unknown, already trained this cycle,
 * or the purse cannot cover the cost.
 */
export function trainArenaFighter(
  campaign: CampaignState,
  fighterKey: string
): ArenaTrainingResult {
  const offer = arenaTrainingOffer(campaign, fighterKey);
  if (!offer) {
    return {
      state: campaign,
      ok: false,
      message: 'No such fighter in the Ludus Training Yard.',
      cost: 0,
      xpGained: 0,
      leveledUp: false,
      level: 0,
    };
  }
  if (offer.trainedThisCycle) {
    return {
      state: campaign,
      ok: false,
      message: `${offer.name} has already trained this cycle.`,
      cost: offer.cost,
      xpGained: 0,
      leveledUp: false,
      level: offer.level,
    };
  }
  if (campaign.dinarii < offer.cost) {
    return {
      state: campaign,
      ok: false,
      message: `The Training Yard requires ${offer.cost} DA (have ${campaign.dinarii}).`,
      cost: offer.cost,
      xpGained: 0,
      leveledUp: false,
      level: offer.level,
    };
  }
  const trained = grantFighterXp(campaign, offer.kind, offer.id, offer.xpGain);
  const progress = getFighterXpProgress(trained, offer.kind, offer.id);
  const level = progress?.level ?? offer.level;
  const leveledUp = level > offer.level;
  const training: Record<string, number> = { ...normalizeArenaTraining(campaign.arenaTraining) };
  if (
    !Object.prototype.hasOwnProperty.call(training, fighterKey) &&
    Object.keys(training).length >= ARENA_TRAINING_LIMIT
  ) {
    // Evict the oldest cycle (ties by key) so the fresh marker always survives
    // its own normalizer and the paid session cannot repeat after a reload.
    const oldest = Object.entries(training).sort(
      (a, b) => a[1] - b[1] || a[0].localeCompare(b[0])
    )[0];
    if (oldest) delete training[oldest[0]];
  }
  training[fighterKey] = campaign.cycle;
  const state: CampaignState = {
    ...trained,
    dinarii: trained.dinarii - offer.cost,
    arenaTraining: training,
  };
  return {
    state,
    ok: true,
    message: `${offer.name} trains with the Ludus: +${offer.xpGain} XP, now Level ${level}${leveledUp ? ' — level up!' : '.'}`,
    cost: offer.cost,
    xpGained: offer.xpGain,
    leveledUp,
    level,
  };
}
