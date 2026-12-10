import type { ArenaWeaponDef, ArenaWeaponId, BeastCompanion, CampaignState } from './types';
import { HYBRID_MUTATIONS } from './beastLabEngine';
import { getArenaCircuitRank } from './arenaCircuitEngine';

export const ARENA_WEAPONS: ArenaWeaponDef[] = [
  {
    id: 'rubber_chicken',
    name: 'Ceremonial Rubber Chicken',
    costDinarii: 40,
    attackBonus: 0,
    spectacleBonus: 18,
    comical: true,
    description: 'A garish squealing rubber chicken. The crowd howls; the opponent is merely confused.',
    lore: 'Pure farce. Cheap, reusable, and guaranteed to make the mob laugh before the first blow.',
  },
  {
    id: 'man_dress',
    name: 'The Man-Dress (Stola Virilis)',
    costDinarii: 50,
    attackBonus: 0,
    spectacleBonus: 16,
    comical: true,
    description: 'A frilled stola forced upon a grown fighter — humiliation as theatre, and theatre as profit.',
    lore: 'The crowd reads the stola as a promise: this fighter is here to be laughed at, not feared.',
  },
  {
    id: 'gladius',
    name: 'Arena Gladius',
    costDinarii: 80,
    attackBonus: 8,
    spectacleBonus: 2,
    comical: false,
    description: 'The short legionary sword — honest steel for the sand.',
    lore: 'The reliable choice when you actually intend to win.',
  },
  {
    id: 'trident_net',
    name: 'Retiarius Trident & Net',
    costDinarii: 110,
    attackBonus: 6,
    spectacleBonus: 6,
    comical: false,
    description: 'Net and trident, the crowd-favourite harrier kit.',
    lore: 'A showman\'s kit: low power, high drama, and a hundred ways to prolong a bout.',
  },
  {
    id: 'caestus',
    name: 'Weighted Caestus',
    costDinarii: 90,
    attackBonus: 7,
    spectacleBonus: 4,
    comical: false,
    description: 'Iron-studded boxing gauntlets for close, bloody work.',
    lore: 'The mob loves a fistfight that goes on one punch too long.',
  },
  {
    id: 'falx',
    name: 'Dacian Falx',
    costDinarii: 130,
    attackBonus: 12,
    spectacleBonus: 5,
    comical: false,
    description: 'A curved two-handed blade that shears through shield and bone.',
    lore: 'The professional\'s answer to a monstrous opponent.',
  },
  {
    id: 'beast_goad',
    name: 'Venatio Goad',
    costDinarii: 90,
    attackBonus: 5,
    spectacleBonus: 8,
    comical: false,
    description: 'A barbed goad that keeps a beast turning toward the crowd instead of the gate.',
    lore: 'A handler\'s tool. The crowd sees the blood; the beast sees the point.',
  },
  {
    id: 'laurel_dominator',
    name: 'Laurel of the Dominator',
    costDinarii: 180,
    attackBonus: 10,
    spectacleBonus: 10,
    comical: false,
    requiresCircuitTier: 2,
    description: 'A gilded laurel crown wired with a neural overclock; the champion fights as a living icon.',
    lore: 'Reserved for the High Circuit. The Imperator\'s own laurel — and a target for every rival.',
  },
  {
    id: 'pacifier_scepter',
    name: 'Pacifier Scepter',
    costDinarii: 60,
    attackBonus: -2,
    spectacleBonus: 22,
    comical: true,
    humiliation: true,
    infamyBonus: 6,
    description: 'A giant enamel pacifier mounted on a sceptre. The fighter is expected to suck it before the charge.',
    lore: 'Infantilisation as state theatre. The mob laughs; the fighter\'s house loses face.',
  },
  {
    id: 'diaper_of_shame',
    name: 'Diaper of Imperial Shame',
    costDinarii: 70,
    attackBonus: -3,
    spectacleBonus: 26,
    comical: true,
    humiliation: true,
    infamyBonus: 8,
    description: 'A gilt-edged, harnessed diaper worn over the fighting kit. It is not armour. It is a verdict.',
    lore: 'The Imperator\'s favourite humiliation: a grown fighter reduced to a mewling spectacle before the beasts.',
  },
  {
    id: 'pram_of_the_fallen',
    name: 'Gilded Pram of the Fallen',
    costDinarii: 140,
    attackBonus: -4,
    spectacleBonus: 30,
    comical: true,
    humiliation: true,
    infamyBonus: 10,
    requiresCircuitTier: 1,
    description: 'A wheeled, gilded pram with an ivory pacifier and a soiled blanket. The fighter is wheeled to the sand and left.',
    lore: 'Maximum infamy. The crowd will remember the pram long after it forgets the fighter\'s name.',
  },
  {
    id: 'shock_collar',
    name: 'Obedience Collar',
    costDinarii: 100,
    attackBonus: 3,
    spectacleBonus: 12,
    comical: false,
    humiliation: true,
    infamyBonus: 4,
    description: 'A cybernetic collar that shocks the wearer into one more round. The crowd can hear the charge.',
    lore: 'A slave\'s rig, occasionally fitted to a disgraced heir. Efficient. Indecent.',
  },
  {
    id: 'thorn_crown',
    name: 'Crown of Thorns',
    costDinarii: 120,
    attackBonus: 2,
    spectacleBonus: 14,
    comical: false,
    humiliation: true,
    infamyBonus: 4,
    description: 'A rusted circlet of barbed wire pressed onto the fighter\'s brow — a martyr\'s crown for a slave.',
    lore: 'The crowd projects its own sins onto the wearer. The Imperium calls it piety.',
  },
  {
    id: 'gilded_manacles',
    name: 'Gilded Manacles',
    costDinarii: 110,
    attackBonus: 1,
    spectacleBonus: 16,
    comical: false,
    humiliation: true,
    infamyBonus: 4,
    description: 'Gold-plated shackles that chime with every step. Freedom as jewellery; the chain is still a chain.',
    lore: 'A patrician\'s cruelty: prettier chains for a public humiliation.',
  },
];

export function getArenaWeapon(id: ArenaWeaponId): ArenaWeaponDef | undefined {
  return ARENA_WEAPONS.find((w) => w.id === id);
}

/**
 * The arena weapon fitted to a fighter. Beast and hybrid loadouts share one
 * underlying beast id, so a `beast:<id>` fitting must also apply when the same
 * beast races as a `hybrid:<id>` (and vice versa). The exact key wins.
 */
export function arenaWeaponForFighter(
  campaign: CampaignState,
  kind: string,
  id: string
): ArenaWeaponDef | undefined {
  if (!id) return undefined;
  const loadouts = campaign.arenaWeaponLoadouts ?? {};
  const direct = loadouts[`${kind}:${id}`];
  if (direct) return getArenaWeapon(direct);
  if (kind === 'beast' || kind === 'hybrid') {
    const alternate = loadouts[`${kind === 'beast' ? 'hybrid' : 'beast'}:${id}`];
    if (alternate) return getArenaWeapon(alternate);
  }
  return undefined;
}

/** A bred beast is a "hybrid" when spliced, cross-bred, or of a hybrid line. */
export function isHybridBeast(beast: BeastCompanion): boolean {
  const species = beast.species.toLowerCase();
  const muts = beast.mutations ?? [];
  return (
    species.includes('hybrid') ||
    species.includes('cross') ||
    species.includes('chimera') ||
    HYBRID_MUTATIONS.some((mutation) => muts.includes(mutation))
  );
}

interface ArenaArmoryResult {
  state: CampaignState;
  ok: boolean;
  message: string;
}

/**
 * Buy an arena weapon: pay its cost, record ownership in `arenaArmory` (the
 * existing "purchased weapons" array), and gate high-circuit gear by rank.
 */
export function buyArenaWeapon(campaign: CampaignState, weaponId: ArenaWeaponId): ArenaArmoryResult {
  const weapon = getArenaWeapon(weaponId);
  if (!weapon) return { state: campaign, ok: false, message: 'No such arena weapon.' };

  const owned = campaign.arenaArmory ?? [];
  if (owned.includes(weaponId)) {
    return { state: campaign, ok: false, message: `${weapon.name} is already in your armory.` };
  }

  if (weapon.requiresCircuitTier !== undefined) {
    const tier = getArenaCircuitRank(campaign.arenaRecord).tier;
    if (tier < weapon.requiresCircuitTier) {
      return {
        state: campaign,
        ok: false,
        message: `${weapon.name} requires circuit tier ${weapon.requiresCircuitTier} (you are at tier ${tier}).`,
      };
    }
  }

  if (campaign.dinarii < weapon.costDinarii) {
    return {
      state: campaign,
      ok: false,
      message: `${weapon.name} costs ${weapon.costDinarii} DA (have ${campaign.dinarii}).`,
    };
  }

  return {
    state: {
      ...campaign,
      dinarii: campaign.dinarii - weapon.costDinarii,
      arenaArmory: [...owned, weaponId],
    },
    ok: true,
    message: `Purchased ${weapon.name} for ${weapon.costDinarii} DA.`,
  };
}

/** Fit an owned arena weapon to a fighter loadout. */
export function equipArenaWeapon(
  campaign: CampaignState,
  loadoutKey: string,
  weaponId: ArenaWeaponId
): ArenaArmoryResult {
  if (!loadoutKey) return { state: campaign, ok: false, message: 'No fighter loadout specified.' };

  const owned = campaign.arenaArmory ?? [];
  if (!owned.includes(weaponId)) {
    return { state: campaign, ok: false, message: 'You must own a weapon before fitting it.' };
  }

  const weapon = getArenaWeapon(weaponId);
  return {
    state: {
      ...campaign,
      arenaWeaponLoadouts: { ...(campaign.arenaWeaponLoadouts ?? {}), [loadoutKey]: weaponId },
    },
    ok: true,
    message: `Fitted ${weapon?.name ?? weaponId} to ${loadoutKey}.`,
  };
}

