// Wave 197 — which victim a Jungen stage puts on its mark.
//
// The Jungen act on more than citizens: a rite or strike may name a slave, a
// household pet or a wild beast. The strike outcome carries a targetKind, but
// no species, and the mission board names made-up citizens with no campaign
// record. This one resolver reads the campaign's own pet record for the
// species and the kind the stage folds with strikeVictimKind.
import type { CampaignState } from './types';
import type { JungeStrikeTargetKind } from './jungeTargetOps';

/** The kinds a Jungen stage target may carry (mirrors jungeTargetList). */
export const JUNGEN_STAGE_VICTIM_KINDS: readonly JungeStrikeTargetKind[] = [
  'citizen', 'beast', 'pet', 'heir', 'spouse', 'psychiatrist', 'prisoner', 'slave',
];

export interface JungenStageVictim {
  /** Jungen target kind — folded by strikeVictimKind() into citizen/slave/pet/beast. */
  targetKind: JungeStrikeTargetKind;
  /** The pet/beast species ('Hound', 'Wild Black Panther', …); null for people. */
  species: string | null;
}

export interface JungenStageVictimQuery {
  /** The campaign id the stage will use as targetId. */
  targetId?: string | null;
  /** The kind the caller already knows (strike outcome, fair-game list). */
  targetKind?: string | null;
  /** A species passed through by a caller that already read the pet record. */
  species?: string | null;
}

function knownKind(raw: string | null | undefined): JungeStrikeTargetKind | null {
  if (typeof raw !== 'string') return null;
  const value = raw.trim();
  return (JUNGEN_STAGE_VICTIM_KINDS as readonly string[]).includes(value)
    ? (value as JungeStrikeTargetKind)
    : null;
}

const cleanSpecies = (raw: unknown): string | null =>
  typeof raw === 'string' && raw.trim().length > 0 ? raw.trim() : null;

/**
 * The victim kind and species a Jungen stage should show for one target.
 *
 * The campaign's pet record is authoritative: a `Wild Beast` is a beast, a
 * `Pet` is a pet, and its species rides to the stage silhouette and framing.
 * Slaves, prisoners, heirs, spouses and agents keep their kind. A mission-board
 * target — a seeded citizen with no campaign record — is a citizen.
 */
export function jungenStageVictim(
  campaign: CampaignState | null | undefined,
  query: JungenStageVictimQuery,
): JungenStageVictim {
  const id = typeof query.targetId === 'string' ? query.targetId : '';
  const pet = id && Array.isArray(campaign?.pets)
    ? campaign.pets.find((p) => p && p.id === id)
    : undefined;
  if (pet) {
    return {
      targetKind: pet.origin === 'Pet' ? 'pet' : 'beast',
      species: cleanSpecies(pet.species) ?? cleanSpecies(query.species),
    };
  }
  const targetKind = knownKind(query.targetKind) ?? 'citizen';
  const species = targetKind === 'pet' || targetKind === 'beast' ? cleanSpecies(query.species) : null;
  return { targetKind, species };
}

/** The citadel stage site for a Jungen victim: torture goes to the Asylum cell,
 * every other deed (citizen, slave, pet or beast) to the Umbra's shadow post. */
export function jungenStageSiteForVictim(method: string): 'asylum_cell' | 'jungen_umbra' {
  return method === 'torture' ? 'asylum_cell' : 'jungen_umbra';
}
