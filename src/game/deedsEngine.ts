/**
 * The Deeds Ledger — a persistent record of the player's ethical and unethical
 * acts. Unethical deeds brand the player (Slaver, Child Killer, Thief, ...) and
 * raise their notoriety, which makes other factions move to shut Atlantis down.
 * Conversation outcomes are also colored by charisma and moral alignment.
 */
import type { CampaignState, DeedEntry, DeedKind } from './types';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export const DEED_DEFINITIONS: Record<DeedKind, { label: string; epithet: string; ethical: number }> = {
  infanticide: { label: 'Killed a child', epithet: 'Child Killer', ethical: -40 },
  fratricide: { label: 'Killed a family member', epithet: 'Fratricide', ethical: -35 },
  theft: { label: 'Stole from a citizen', epithet: 'Thief', ethical: -15 },
  slave_raid: { label: 'Led a slave raid', epithet: 'Slaver', ethical: -25 },
  assassination: { label: 'Assassinated a leader', epithet: 'Regicide', ethical: -20 },
  false_accusation: { label: 'Falsely accused another', epithet: 'Inquisitor', ethical: -18 },
  harsh_punishment: { label: 'Punished beyond the sentence', epithet: 'Executioner', ethical: -15 },
  torture: { label: 'Tortured an enemy', epithet: 'Torturer', ethical: -22 },
  execution: { label: 'Executed an enemy', epithet: 'Executioner', ethical: -18 },
  propaganda: { label: 'Spread propaganda', epithet: 'Propagandist', ethical: -10 },
  zersetzung: { label: 'Undermined a person', epithet: 'Zersetzer', ethical: -16 },
  eugenics: { label: 'Enslaved the unfit', epithet: 'Eugenicist', ethical: -30 },
  familicide: { label: 'Killed an unfit lineage', epithet: 'Familicide', ethical: -40 },
  reform: { label: 'Democratized the Imperium', epithet: 'Reformer', ethical: 18 },
  mercy: { label: 'Showed mercy', epithet: 'Merciful', ethical: 20 },
  education: { label: 'Educated a citizen', epithet: 'Pedagogue', ethical: 15 },
  charity: { label: 'Gave to the commons', epithet: 'Benefactor', ethical: 12 },
  adultery: { label: 'Committed adultery', epithet: 'Adulterer', ethical: -12 },
  weakling: { label: 'Tolerated household abuse', epithet: 'Doormat', ethical: -6 },
  spouse_beater: { label: 'Beat your spouse', epithet: 'Spouse-Beater', ethical: -20 },
  gambling_addict: { label: 'Addicted to gambling', epithet: 'Gambling Addict', ethical: -8 },
  arena_humiliation: { label: 'Humiliated a fighter on the sand', epithet: 'Showman of Shame', ethical: -14 },
};

/** Record an ethical or unethical deed, updating the ledger and notoriety. */
export function recordDeed(
  campaign: CampaignState,
  kind: DeedKind,
  note: string
): CampaignState {
  const def = DEED_DEFINITIONS[kind];
  const deed: DeedEntry = {
    id: `deed_${campaign.cycle}_${kind}_${(campaign.deeds?.length ?? 0)}`,
    kind,
    label: def.label,
    epithet: def.epithet,
    ethical: def.ethical,
    cycle: campaign.cycle,
    note,
  };
  const deeds = [...(campaign.deeds ?? []), deed];
  return {
    ...campaign,
    deeds,
    notoriety: computeNotorietyFromDeeds(deeds, campaign.clearedStigmaDeeds),
    markusBriefing: `Markus Vellus notes your deed: ${def.label} — the court will remember the brand "${def.epithet}".`,
  };
}

/**
 * Notoriety 0-100, derived from the weight of unethical deeds.
 *
 * A cleared stigma (a forged New Identity, a Psychiatrist's absolution) must be
 * gone at EVERY reader of the ledger, not only from the brand chips. Pass the
 * campaign's `clearedStigmaDeeds` so the weight of a cleared kind no longer
 * feeds Notoriety — nor the Opposition index derived from it.
 */
export function computeNotorietyFromDeeds(deeds: DeedEntry[], clearedStigmaDeeds?: readonly DeedKind[]): number {
  const cleared = new Set(clearedStigmaDeeds ?? []);
  // Imported saves are only structurally validated, so a deed can carry a
  // non-numeric weight. Ignore it rather than poisoning Notoriety (and the
  // derived Opposition index) with NaN.
  const raw = (deeds ?? []).reduce(
    (sum, d) =>
      sum + (!cleared.has(d?.kind) && Number.isFinite(d?.ethical) ? Math.max(0, -(d.ethical as number)) : 0),
    0
  );
  const value = Number.isFinite(raw) ? Math.round(raw / 2) : 0;
  return clamp(value, 0, 100);
}

/** The set of brands (epithets) earned from unethical deeds, minus any officially cleared stigmas. */
export function computeBrands(campaign: CampaignState): string[] {
  const cleared = new Set(campaign.clearedStigmaDeeds ?? []);
  return Array.from(
    new Set(
      (campaign.deeds ?? [])
        .filter((d) => d.ethical < 0 && !cleared.has(d.kind))
        .map((d) => d.epithet)
    )
  );
}

/**
 * Probability (0-1) of a positive conversation outcome, driven by the player's
 * charisma and the moral alignment gap between player and interlocutor.
 * Low charisma lowers the chance; an evil player finds more kinship with evil
 * characters and more friction with principled ones.
 */
export function conversationSuccess(
  campaign: CampaignState,
  targetEthicalScore: number
): number {
  const charisma = campaign.characterStats.charisma ?? 5;
  const playerEthics = campaign.ethicalScore;
  const alignmentGap = Math.abs(playerEthics - targetEthicalScore);
  const charismaFactor = charisma / 12; // 0.25 .. 1.0
  const kinshipFactor = clamp(1 - alignmentGap / 200, 0.25, 1); // aligned souls meet easier
  return clamp(charismaFactor * kinshipFactor, 0.05, 0.98);
}
