import type { BeastCompanion, CampaignState, SubstanceId } from './types';
import { substanceLabel } from './viceEngine';

/**
 * Wave 12 — the pets of the Domus.
 *
 * Tamed companions already live in `campaign.pets`; this module lets the
 * household hub pour them a bowl from the tavern cellar or give them a dose
 * from the vice stock. Like every other household vice it spends real stock,
 * moves a real counter (loyalty / attack) and never throws.
 */
export interface DomusPetOutcome {
  state: CampaignState;
  ok: boolean;
  message: string;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

type PetDose = { substance: SubstanceId; cycle: number };

function isDoseSubstance(value: unknown): value is SubstanceId {
  return value === 'soma' || value === 'nectar' || value === 'dust';
}

/** `dosed` is a persisted record: never trust an array shape a hand-edited save may have broken. */
function sanitizeDoses(value: unknown): PetDose[] {
  if (!Array.isArray(value)) return [];
  return value.filter((dose): dose is PetDose => {
    if (!dose || typeof dose !== 'object') return false;
    const entry = dose as { substance?: unknown; cycle?: unknown };
    return (
      isDoseSubstance(entry.substance) &&
      typeof entry.cycle === 'number' &&
      Number.isFinite(entry.cycle)
    );
  });
}

/** Tamed beasts sitting by the hearth — wild beasts still in the pens do not count. */
export function domusPets(campaign: CampaignState): BeastCompanion[] {
  return (campaign.pets ?? []).filter((pet) => pet.tamed === true);
}

export function domusPet(campaign: CampaignState, petId: string): BeastCompanion | undefined {
  return domusPets(campaign).find((pet) => pet.id === petId);
}

/** A bowl of small beer from the tavern cellar. Costs one stock; the pet remembers it. */
export function servePetAlcohol(campaign: CampaignState, petId: string): DomusPetOutcome {
  const pet = domusPet(campaign, petId);
  if (!pet) return { state: campaign, ok: false, message: 'That beast is not part of the household.' };
  const tavern = campaign.tavernState;
  if (!tavern) return { state: campaign, ok: false, message: 'No tavern is established. Build one before pouring for the hounds.' };
  const stock = Math.max(0, Math.floor(tavern.stock ?? 0));
  if (stock <= 0) return { state: campaign, ok: false, message: 'The tavern cellar is empty.' };

  const next: CampaignState = {
    ...campaign,
    tavernState: {
      ...tavern,
      stock: stock - 1,
      regulars: clamp((tavern.regulars ?? 0) + 1, 0, 200),
    },
    pets: campaign.pets.map((p) => (p.id === petId ? { ...p, loyalty: clamp(p.loyalty + 4, 0, 100) } : p)),
  };
  return { state: next, ok: true, message: `${pet.name} laps at the bowl; its tail thumps once. Loyalty +4.` };
}

const DOSE_EFFECTS: Record<SubstanceId, { loyalty: number; attack?: number; line: string }> = {
  soma: { loyalty: 5, line: 'The hound’s eyes glaze and it leans into your hand. Loyalty +5.' },
  nectar: { loyalty: 7, line: 'It purrs, boneless and content. Loyalty +7.' },
  dust: { loyalty: -3, attack: 1, line: 'It snarls at shadows and bares its teeth. Attack +1, loyalty −3.' },
};

/** One dose from the vice stock, given to a tamed pet. */
export function dosePet(campaign: CampaignState, petId: string, id: SubstanceId): DomusPetOutcome {
  const pet = domusPet(campaign, petId);
  if (!pet) return { state: campaign, ok: false, message: 'That beast is not part of the household.' };
  const vice = campaign.viceState;
  const item = vice?.substances?.[id];
  if (!item) return { state: campaign, ok: false, message: 'The vice den is not open.' };
  const stock = Math.max(0, Math.floor(item.stock ?? 0));
  if (stock <= 0) return { state: campaign, ok: false, message: `No ${substanceLabel(id)} left.` };
  const effect = DOSE_EFFECTS[id];
  if (!effect) return { state: campaign, ok: false, message: 'Unknown substance.' };
  const label = substanceLabel(id);
  const dosed = [...sanitizeDoses(pet.dosed), { substance: id, cycle: campaign.cycle }].slice(-8);

  const next: CampaignState = {
    ...campaign,
    viceState: {
      ...vice!,
      substances: { ...vice!.substances, [id]: { ...item, stock: stock - 1 } },
    },
    pets: campaign.pets.map((p) =>
      p.id === petId
        ? {
            ...p,
            loyalty: clamp(p.loyalty + effect.loyalty, 0, 100),
            stats: effect.attack
              ? { ...p.stats, attack: clamp((p.stats?.attack ?? 0) + effect.attack, 0, 999) }
              : p.stats,
            dosed,
          }
        : p
    ),
  };
  return { state: next, ok: true, message: `${pet.name} is given the ${label}. ${effect.line}` };
}

/** The last thing a pet was dosed with this age, for the Domus ledger line. */
export function lastPetDose(pet: BeastCompanion): string | null {
  const last = sanitizeDoses(pet.dosed).at(-1);
  return last ? `${substanceLabel(last.substance)} · cycle ${last.cycle}` : null;
}
