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
  const slaves = campaign.slaves ?? [];
  if (slaves.length === 0) return 0;
  const total = slaves.reduce((sum, s) => sum + phrenologyGrade(s).score, 0);
  return Math.round((total / slaves.length / 72) * 100);
}

const STAT_KEYS: Array<Exclude<keyof Slave['stats'], 'luck'>> = ['might', 'agility', 'intellect', 'charisma', 'cunning', 'resilience'];

/** Experiment on a slave's genetics — refine the stock, with a mutation risk. */
export function experimentGenetics(
  campaign: CampaignState,
  slaveId: string,
  options?: { autonomous?: boolean }
): { state: CampaignState; ok: boolean; message: string } {
  if (campaign.currentOfficeId !== 'eugenicist' && campaign.currentOfficeId !== 'imperator') {
    return { state: campaign, ok: false, message: 'Requires the office of Eugenicist.' };
  }
  const slave = campaign.slaves.find((s) => s.id === slaveId);
  if (!slave) return { state: campaign, ok: false, message: 'Slave not found.' };
  const health = typeof slave.health === 'number' && Number.isFinite(slave.health) ? slave.health : 0;
  if (health <= 0) return { state: campaign, ok: false, message: 'The subject is already dead.' };
  // Wave 22 — full-vat containment: the legacy experiment cannot push a slave
  // past Splice Tier 3 and joins the Office Practica's one-practice-per-cycle lock.
  const tier = typeof slave.geneticTier === 'number' && Number.isFinite(slave.geneticTier) ? slave.geneticTier : 0;
  if (tier >= 3) {
    return {
      state: campaign,
      ok: false,
      message: 'Splice Tier 3 is complete — the Office Practica has no further strain to give.',
    };
  }
  const cycle = typeof campaign.cycle === 'number' && Number.isFinite(campaign.cycle) ? campaign.cycle : 0;
  const autonomous = options?.autonomous === true;
  if (!autonomous && campaign.officePractices?.lastCycle?.eugenicist === cycle) {
    return { state: campaign, ok: false, message: 'Already practised this cycle.' };
  }
  const purse = typeof campaign.dinarii === 'number' && Number.isFinite(campaign.dinarii) ? campaign.dinarii : 0;
  const energy = typeof campaign.energyStockpile === 'number' && Number.isFinite(campaign.energyStockpile) ? campaign.energyStockpile : 0;
  const costDA = 80;
  const costEnergy = 20;
  if (purse < costDA) return { state: campaign, ok: false, message: `Requires ${costDA} DA.` };
  if (energy < costEnergy) return { state: campaign, ok: false, message: `Requires ${costEnergy} energy.` };

  const foreign = isForeignSlave(slave);
  const bonus = foreign ? 2 : 1;
  // Seeded mutation check: frail subjects are at greater risk.
  const roll = (cycle * 31 + slave.id.length * 17 + health) % 100;
  const mutate = health < 45 ? roll < 55 : roll < 20;

  const targetKey = STAT_KEYS[(cycle + slave.id.length) % STAT_KEYS.length];
  const rawStats = slave.stats && typeof slave.stats === 'object' ? slave.stats : ({} as Slave['stats']);
  const currentStat = rawStats[targetKey];
  const safeCurrent = typeof currentStat === 'number' && Number.isFinite(currentStat) ? currentStat : 6;
  const nextStats = { ...rawStats, [targetKey]: clamp(safeCurrent + bonus, 1, 12) };

  const nextHealth = mutate ? clamp(health - 15, 0, 100) : clamp(health + (foreign ? 8 : 5), 1, 100);
  const perished = nextHealth <= 0;
  const nextTier = clamp(tier + 1, 0, 3);

  let state: CampaignState = {
    ...campaign,
    dinarii: purse - costDA,
    energyStockpile: energy - costEnergy,
    officePractices: autonomous
      ? campaign.officePractices
      : {
          ...campaign.officePractices,
          lastCycle: { ...(campaign.officePractices?.lastCycle ?? {}), eugenicist: cycle },
        },
    slaves: perished
      ? campaign.slaves.filter((s) => s.id !== slaveId)
      : campaign.slaves.map((s) =>
          s.id === slaveId
            ? {
                ...s,
                stats: nextStats,
                workRate: clamp(
                  (typeof s.workRate === 'number' && Number.isFinite(s.workRate) ? s.workRate : 0) + 10 + (foreign ? 5 : 0),
                  0,
                  100
                ),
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
