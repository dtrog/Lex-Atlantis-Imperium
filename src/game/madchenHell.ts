/**
 * Wave 103 (E2) — the Mädchen's hell: notoriety, foreign reprisals and the manhunt.
 *
 * Every successful covert operation writes a mark on her name. Notoriety climbs
 * to 100 and, at 25 / 50 / 75, the foreign Regulators answer: a fine, a raid,
 * a manhunt. One reprisal resolves per Mädchen per cycle and the whole step is
 * idempotent inside a cycle. Notoriety cools by 5 each cycle, so a quiet cell
 * eventually walks back out of the dark.
 *
 * A reprisal never kills: the fine empties the purse, the raid spends the
 * house's grip (dominance) and raises her heat, and the manhunt only names a
 * sibling and feeds the dynasty's fear. No sibling is ever removed here.
 */
import type { CampaignState, DynastyHeir, MadchenOperationRecord, PolityChronicleEntry } from './types';

export const MADCHEN_NOTORIETY_MAX = 100;
export const MADCHEN_NOTORIETY_DECAY_PER_CYCLE = 5;
export const MADCHEN_DYNASTY_FEAR_MAX = 100;
export const MADCHEN_REPRISAL_FINE_MIN = 25;
export const MADCHEN_REPRISAL_RAID_MIN = 50;
export const MADCHEN_REPRISAL_MANHUNT_MIN = 75;
export const MADCHEN_FINE_PER_NOTORIETY = 1.5;
export const MADCHEN_RAID_HEAT = 10;
export const MADCHEN_RAID_DOMINANCE_LOSS = 6;
export const MADCHEN_MANHUNT_HEAT = 20;
export const MADCHEN_MANHUNT_DYNASTY_FEAR = 12;

/** Notoriety each successful operation leaves on her name (E2 table). */
export const MADCHEN_OPERATION_NOTORIETY: Readonly<Record<MadchenOperationRecord['kind'], number>> = {
  sabotage: 4,
  bombing: 8,
  assassination: 18,
  kidnapping: 8,
  arson: 10,
  garrison_turn: 12,
  spectacle_execution: 18,
};

export type MadchenReprisalTier = 'fine' | 'raid' | 'manhunt';

export interface MadchenReprisalTierDef {
  id: MadchenReprisalTier;
  min: number;
  label: string;
}

/** Ascending thresholds; the highest crossed tier is the one that lands. */
export const MADCHEN_REPRISAL_TIERS: readonly MadchenReprisalTierDef[] = [
  { id: 'fine', min: MADCHEN_REPRISAL_FINE_MIN, label: 'Fine' },
  { id: 'raid', min: MADCHEN_REPRISAL_RAID_MIN, label: 'Raid' },
  { id: 'manhunt', min: MADCHEN_REPRISAL_MANHUNT_MIN, label: 'Manhunt' },
];

function clamp(n: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, Number.isFinite(n) ? n : 0));
}

/** Her hell notoriety, 0–100. Missing on legacy saves reads as 0. */
export function madchenNotoriety(heir: Pick<DynastyHeir, 'madchen'> | undefined): number {
  return clamp(heir?.madchen?.notoriety ?? 0, 0, MADCHEN_NOTORIETY_MAX);
}

/** The reprisal tier a notoriety value calls down, or null below the fine line. */
export function madchenReprisalTier(notoriety: number): MadchenReprisalTier | null {
  const value = clamp(notoriety, 0, MADCHEN_NOTORIETY_MAX);
  for (let i = MADCHEN_REPRISAL_TIERS.length - 1; i >= 0; i -= 1) {
    if (value >= MADCHEN_REPRISAL_TIERS[i].min) return MADCHEN_REPRISAL_TIERS[i].id;
  }
  return null;
}

/** The fine is scaled to the name: 1.5 DA per notoriety point, rounded. */
export function madchenFineAmount(notoriety: number): number {
  return Math.round(clamp(notoriety, 0, MADCHEN_NOTORIETY_MAX) * MADCHEN_FINE_PER_NOTORIETY);
}

/** The court's fear of the house, 0–100. Legacy saves read 0. */
export function madchenDynastyFear(campaign: Pick<CampaignState, 'dynasty'> | undefined): number {
  return clamp(campaign?.dynasty?.fear ?? 0, 0, MADCHEN_DYNASTY_FEAR_MAX);
}

/**
 * Resolve one cycle of hell for every enrolled Mädchen with notoriety on her name.
 *
 *  - High notoriety (>= 25) lands exactly one reprisal: fine, raid or manhunt.
 *  - Notoriety always cools by 5 (floored at 0); the tier is read before the cool.
 *  - Once per cycle per Mädchen: a second call in the same cycle returns the
 *    same campaign reference untouched (`madchen.lastReprisalCycle` guards it).
 *  - The manhunt names the first other heir in the dynasty as the hunted
 *    sibling, records `madchen.manhunt`, raises heat and dynasty fear, and
 *    never mutates or removes the sibling.
 */
export function stepMadchenHell(campaign: CampaignState): CampaignState {
  if (!campaign || campaign.endingReached) return campaign;
  const heirs = Array.isArray(campaign.dynasty?.heirs) ? campaign.dynasty.heirs : [];
  if (heirs.length === 0) return campaign;
  const cycle = Number.isFinite(campaign.cycle) ? campaign.cycle : 0;

  let dinarii = Number.isFinite(campaign.dinarii) ? campaign.dinarii : 0;
  let dominance = Number.isFinite(campaign.dominance) ? campaign.dominance : 0;
  let fear = madchenDynastyFear(campaign);
  let chronicle = Array.isArray(campaign.polityChronicle) ? campaign.polityChronicle : [];
  const notices: string[] = [];
  let changed = false;

  const nextHeirs = heirs.map((heir) => {
    const madchen = heir.madchen;
    if (!madchen?.enrolled) return heir;
    const notoriety = madchenNotoriety(heir);
    if (notoriety <= 0) return heir;
    // One reprisal per Mädchen per cycle — already settled this cycle.
    if (madchen.lastReprisalCycle === cycle) return heir;

    changed = true;
    const tier = madchenReprisalTier(notoriety);
    const cooled = clamp(notoriety - MADCHEN_NOTORIETY_DECAY_PER_CYCLE, 0, MADCHEN_NOTORIETY_MAX);
    let heat = clamp(madchen.heat ?? 0, 0, 100);
    let manhunt = madchen.manhunt ?? null;
    const tick = (Number.isFinite(campaign.polityTick) ? campaign.polityTick : 0) + 1;

    if (tier === 'fine') {
      const amount = Math.min(madchenFineAmount(notoriety), Math.max(0, Math.round(dinarii)));
      dinarii -= amount;
      const entry: PolityChronicleEntry = {
        id: `madchen_hell_${cycle}_${heir.id}_fine`,
        cycle,
        tick,
        speakers: ['Markus Vellus'],
        kind: 'civic_life',
        headline: `A fine of ${amount} DA for ${heir.name}'s name`,
        body:
          `${heir.name}'s Mädchen notoriety (${notoriety}) crossed the first line: the foreign Regulators ` +
          `fined the house ${amount} DA. Her name cools to ${cooled}.`,
      };
      chronicle = [entry, ...chronicle].slice(0, 24);
      notices.push(
        `A fine lands on the house for ${heir.name}'s notoriety (${notoriety}): ${amount} DA gone. Notoriety cools to ${cooled}.`
      );
    } else if (tier === 'raid') {
      heat = clamp(heat + MADCHEN_RAID_HEAT, 0, 100);
      dominance = clamp(dominance - MADCHEN_RAID_DOMINANCE_LOSS, 0, 100);
      const entry: PolityChronicleEntry = {
        id: `madchen_hell_${cycle}_${heir.id}_raid`,
        cycle,
        tick,
        speakers: ['Markus Vellus'],
        kind: 'civic_life',
        headline: `A raid on the house: ${heir.name}'s cell is hit`,
        body:
          `${heir.name}'s Mädchen notoriety (${notoriety}) drew a raid: +${MADCHEN_RAID_HEAT} heat, ` +
          `−${MADCHEN_RAID_DOMINANCE_LOSS} dominance. Her name cools to ${cooled}.`,
      };
      chronicle = [entry, ...chronicle].slice(0, 24);
      notices.push(
        `A raid answers ${heir.name}'s notoriety (${notoriety}): heat +${MADCHEN_RAID_HEAT} to ${heat}, dominance −${MADCHEN_RAID_DOMINANCE_LOSS} to ${dominance}. Notoriety cools to ${cooled}.`
      );
    } else if (tier === 'manhunt') {
      heat = clamp(heat + MADCHEN_MANHUNT_HEAT, 0, 100);
      fear = clamp(fear + MADCHEN_MANHUNT_DYNASTY_FEAR, 0, MADCHEN_DYNASTY_FEAR_MAX);
      const sibling = heirs.find((h) => h.id !== heir.id);
      manhunt = sibling
        ? { cycle, siblingId: sibling.id, siblingName: sibling.name }
        : null;
      const hunted = sibling ? sibling.name : 'no one (the house has no other heir)';
      const entry: PolityChronicleEntry = {
        id: `madchen_hell_${cycle}_${heir.id}_manhunt`,
        cycle,
        tick,
        speakers: ['Markus Vellus'],
        kind: 'civic_life',
        headline: sibling ? `Manhunt: the Regulators name ${sibling.name}` : `Manhunt: no sibling left to name`,
        body:
          `${heir.name}'s Mädchen notoriety (${notoriety}) drew a manhunt. The writ names ${hunted} as hunted; ` +
          `+${MADCHEN_MANHUNT_HEAT} heat, +${MADCHEN_MANHUNT_DYNASTY_FEAR} dynasty fear. The writ kills no one. ` +
          `Her name cools to ${cooled}.`,
      };
      chronicle = [entry, ...chronicle].slice(0, 24);
      notices.push(
        `A manhunt answers ${heir.name}'s notoriety (${notoriety}): ${hunted} is named and hunted. Heat +${MADCHEN_MANHUNT_HEAT} to ${heat}, dynasty fear +${MADCHEN_MANHUNT_DYNASTY_FEAR} to ${fear}. The writ spills no blood. Notoriety cools to ${cooled}.`
      );
    }

    return {
      ...heir,
      madchen: {
        ...madchen,
        heat,
        notoriety: cooled,
        lastReprisalCycle: cycle,
        manhunt,
      },
    };
  });

  if (!changed) return campaign;
  return {
    ...campaign,
    dinarii,
    dominance,
    dynasty: { ...campaign.dynasty, heirs: nextHeirs, fear },
    polityChronicle: chronicle,
    ...(notices.length > 0 ? { markusBriefing: notices.join(' ') } : {}),
  };
}
