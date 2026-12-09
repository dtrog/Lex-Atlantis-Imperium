/**
 * Eugenics — phrenology and genetic experimentation. The Eugenicist measures a
 * subject's cranial "worth" and refines the slave stock toward Atlantean
 * perfection, preferring captives drawn from lesser nations.
 */
import type { CampaignState, Slave } from './types';
import { recordDeed } from './deedsEngine';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export type PhrenologyGrade = 'Feeble' | 'Common' | 'Promising' | 'Superior' | 'Exemplar';

/** Phrenology: read the cranial "worth" of a subject from their raw potential.
 *  Corrupted/partial save stats (undefined/NaN) fall back to the neutral 6 so a
 *  single missing field cannot poison the sum with NaN. */
export function phrenologyGrade(slave: Slave): { grade: PhrenologyGrade; score: number } {
  const s = (slave.stats as unknown) as Partial<Record<string, number>>;
  const safe = (v: unknown): number =>
    typeof v === 'number' && Number.isFinite(v) ? v : 6;
  const score = safe(s.might) + safe(s.agility) + safe(s.intellect) + safe(s.charisma) + safe(s.cunning) + safe(s.resilience);
  if (score >= 60) return { grade: 'Exemplar', score };
  if (score >= 50) return { grade: 'Superior', score };
  if (score >= 40) return { grade: 'Promising', score };
  if (score >= 30) return { grade: 'Common', score };
  return { grade: 'Feeble', score };
}

const NON_FOREIGN_ORIGINS = ['Market Auction', 'Insane Asylum', 'Eternal Enslavement'];

/** True when the captive was taken from another nation (the preferred stock). */
export function isForeignSlave(slave: Slave): boolean {
  return !NON_FOREIGN_ORIGINS.includes(slave.origin);
}

/** Average genetic potential of the slave population (0-100) for display. */
export function computeGeneticPurity(campaign: CampaignState): number {
  if (campaign.slaves.length === 0) return 0;
  const total = campaign.slaves.reduce((sum, s) => sum + phrenologyGrade(s).score, 0);
  return Math.round((total / campaign.slaves.length / 72) * 100);
}

const STAT_KEYS: Array<Exclude<keyof Slave['stats'], 'luck'>> = ['might', 'agility', 'intellect', 'charisma', 'cunning', 'resilience'];

/** Experiment on a slave's genetics — refine the stock, with a mutation risk. */
export function experimentGenetics(
  campaign: CampaignState,
  slaveId: string
): { state: CampaignState; ok: boolean; message: string } {
  if (campaign.currentOfficeId !== 'eugenicist' && campaign.currentOfficeId !== 'imperator') {
    return { state: campaign, ok: false, message: 'Requires the office of Eugenicist.' };
  }
  const slave = campaign.slaves.find((s) => s.id === slaveId);
  if (!slave) return { state: campaign, ok: false, message: 'Slave not found.' };
  const costDA = 80;
  const costEnergy = 20;
  if (campaign.dinarii < costDA) return { state: campaign, ok: false, message: `Requires ${costDA} DA.` };
  if (campaign.energyStockpile < costEnergy) return { state: campaign, ok: false, message: `Requires ${costEnergy} energy.` };

  const foreign = isForeignSlave(slave);
  const bonus = foreign ? 2 : 1;
  // Seeded mutation check: frail subjects are at greater risk.
  const roll = (campaign.cycle * 31 + slave.id.length * 17 + slave.health) % 100;
  const mutate = slave.health < 45 ? roll < 55 : roll < 20;

  const targetKey = STAT_KEYS[(campaign.cycle + slave.id.length) % STAT_KEYS.length];
  const currentStat = slave.stats[targetKey];
  const safeCurrent = typeof currentStat === 'number' && Number.isFinite(currentStat) ? currentStat : 6;
  const nextStats = { ...slave.stats, [targetKey]: clamp(safeCurrent + bonus, 1, 12) };

  const nextHealth = mutate ? clamp(slave.health - 15, 0, 100) : clamp(slave.health + (foreign ? 8 : 5), 1, 100);
  const perished = nextHealth <= 0;
  const nextTier = clamp((slave.geneticTier ?? 0) + 1, 0, 3);

  let state: CampaignState = {
    ...campaign,
    dinarii: campaign.dinarii - costDA,
    energyStockpile: campaign.energyStockpile - costEnergy,
    slaves: perished
      ? campaign.slaves.filter((s) => s.id !== slaveId)
      : campaign.slaves.map((s) =>
          s.id === slaveId
            ? {
                ...s,
                stats: nextStats,
                workRate: clamp(s.workRate + 10 + (foreign ? 5 : 0), 0, 100),
                health: nextHealth,
                geneticTier: nextTier,
              }
            : s
        ),
    markusBriefing: perished
      ? `The genetic experiment on ${slave.name} went catastrophically wrong — the subject perished.`
      : `${slave.name}\u2019s genome was refined${foreign ? ' (foreign stock — preferred)' : ''}: ${targetKey} +${bonus}, workRate +${10 + (foreign ? 5 : 0)}, splice tier ${nextTier}/3${nextTier >= 2 ? ' — eligible for the Ludi Monstrorum' : ''}.`,
  };
  state = recordDeed(state, 'eugenics', `Experimented on the genetics of ${slave.name}.`);
  return { state, ok: true, message: state.markusBriefing };
}
