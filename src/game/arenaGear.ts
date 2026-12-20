import type {
  ArenaWeaponDef,
  ArenaWeaponId,
  BeastCompanion,
  CampaignState,
  CombatState,
  SpectatorBout,
} from './types';
import { HYBRID_MUTATIONS } from './beastLabEngine';
import { getArenaCircuitRank } from './arenaCircuitEngine';
import { getImperatorMood, type ImperatorMood } from './imperatorTemperament';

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
  {
    id: 'cap_and_bells',
    name: 'Motley Cap & Bells',
    costDinarii: 55,
    attackBonus: 0,
    spectacleBonus: 15,
    comical: true,
    humiliation: true,
    infamyBonus: 3,
    description: 'A jester\'s motley hood strung with brass bells that ring with every flinch. The mob knows the part before the first blow.',
    lore: 'A cheap, ringing humiliation. The crowd laughs before the fighter has drawn breath.',
  },
  {
    id: 'wooden_rudis',
    name: 'Wooden Rudis of Mockery',
    costDinarii: 50,
    attackBonus: 1,
    spectacleBonus: 18,
    comical: true,
    humiliation: true,
    infamyBonus: 4,
    description: 'A carved wooden training sword presented with mock ceremony — the gladiator\'s freedom-symbol turned into a gag.',
    lore: 'The rudis frees a veteran; this one only frees the crowd to laugh at him.',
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

const ARENA_LOADOUT_KINDS = new Set(['beast', 'hybrid', 'spouse', 'child', 'slave', 'ally']);
const ARENA_LOADOUT_LIMIT = 64;

/**
 * Validate a persisted loadout map: plain object only, keys `<kind>:<id>` with
 * a known roster kind and a non-empty id, values known `ArenaWeaponId`s. Valid
 * entries are kept (in save order) and capped at 64; corrupt entries drop
 * without evicting the valid entries behind them.
 */
export function normalizeArenaWeaponLoadouts(value: unknown): Record<string, ArenaWeaponId> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const out: Record<string, ArenaWeaponId> = {};
  for (const [key, raw] of Object.entries(value as Record<string, unknown>)) {
    if (Object.keys(out).length >= ARENA_LOADOUT_LIMIT) break;
    const separator = key.indexOf(':');
    if (separator <= 0) continue;
    const kind = key.slice(0, separator);
    const id = key.slice(separator + 1);
    if (!ARENA_LOADOUT_KINDS.has(kind) || !id) continue;
    if (typeof raw !== 'string') continue;
    const weapon = ARENA_WEAPONS.find((entry) => entry.id === raw);
    if (!weapon) continue;
    out[key] = weapon.id;
  }
  return out;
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

// ---------------------------------------------------------------------------
// Wave 28 — gear on real combat units (wear, show, settle)
// ---------------------------------------------------------------------------

/**
 * Resolve the fitted arena weapon for a live `CombatState` unit id. The
 * engine's unit ids encode the loadout key: `pet_<beastId>` → beast,
 * `slave_<id>` → slave, `ally_<id>` → the consort or heir with that id.
 */
export function arenaWeaponForUnit(
  campaign: CampaignState,
  unitId: string
): ArenaWeaponDef | undefined {
  if (typeof unitId !== 'string' || !unitId) return undefined;
  if (unitId.startsWith('pet_')) return arenaWeaponForFighter(campaign, 'beast', unitId.slice(4));
  if (unitId.startsWith('slave_')) return arenaWeaponForFighter(campaign, 'slave', unitId.slice(6));
  if (unitId.startsWith('ally_')) {
    const id = unitId.slice(5);
    if (campaign.dynasty?.spouseAgentId === id) {
      return arenaWeaponForFighter(campaign, 'spouse', id);
    }
    if (campaign.dynasty?.heirs?.some((heir) => heir.id === id)) {
      return arenaWeaponForFighter(campaign, 'child', id);
    }
    return (
      arenaWeaponForFighter(campaign, 'ally', id) ??
      arenaWeaponForFighter(campaign, 'child', id) ??
      arenaWeaponForFighter(campaign, 'spouse', id)
    );
  }
  return undefined;
}

/**
 * Wave 30 — the stable injury/loadout key for a live combat unit id:
 * `pet_<id>` → `beast:<id>`, `slave_<id>` → `slave:<id>`, `ally_<id>` → the
 * consort (`spouse:<id>`), an heir (`child:<id>`), or another battle ally
 * (`ally:<id>`). Hero, companion and enemies return null.
 */
export function arenaFighterKeyForUnit(
  campaign: CampaignState,
  unitId: string
): string | null {
  if (typeof unitId !== 'string' || !unitId) return null;
  if (unitId.startsWith('pet_')) return `beast:${unitId.slice(4)}`;
  if (unitId.startsWith('slave_')) return `slave:${unitId.slice(6)}`;
  if (unitId.startsWith('ally_')) {
    const id = unitId.slice(5);
    if (!id) return null;
    if (campaign.dynasty?.spouseAgentId === id) return `spouse:${id}`;
    if (campaign.dynasty?.heirs?.some((heir) => heir.id === id)) return `child:${id}`;
    return `ally:${id}`;
  }
  return null;
}

/**
 * Wave 39 — True when `fighterKey` names a fighter the campaign actually owns:
 * a pet, the consort, an heir or a slave. Only roster-backed house fighters are
 * reported in `outcome.arenaFighters`; `ally:*` auxiliaries (ridicule victims,
 * battle allies), `foe:*` keys and malformed keys are not Ludus fighters.
 * The slave roster is checked without a health filter: the slave who just fell
 * is still in the roster when the outcome is built and must be reported as
 * `survived: false` so the Wall can carve it before the roster removes it.
 */
export function isLudusFighterKey(campaign: CampaignState, fighterKey: string): boolean {
  if (typeof fighterKey !== 'string') return false;
  const split = fighterKey.indexOf(':');
  if (split <= 0) return false;
  const kind = fighterKey.slice(0, split);
  const id = fighterKey.slice(split + 1);
  if (!id) return false;
  switch (kind) {
    case 'beast':
      return (campaign?.pets ?? []).some((p) => Boolean(p) && p.id === id);
    case 'spouse':
      return campaign?.dynasty?.spouseAgentId === id;
    case 'child':
      return (campaign?.dynasty?.heirs ?? []).some((h) => Boolean(h) && h.id === id);
    case 'slave':
      return (campaign?.slaves ?? []).some((s) => Boolean(s) && s.id === id);
    default:
      return false;
  }
}

export interface ArenaGearUnitEntry {
  unitId: string;
  weaponId: ArenaWeaponId;
  name: string;
  attackBonus: number;
  spectacleBonus: number;
  infamyBonus: number;
  comical: boolean;
  humiliation: boolean;
}

export interface ArenaGearCombatSummary {
  /** Number of equipped player-side entries counted. */
  unitCount: number;
  spectacleBonus: number;
  infamyBonus: number;
  attackBonus: number;
  /** How many worn pieces are comical / humiliating. */
  comical: number;
  humiliation: number;
  weapons: ArenaGearUnitEntry[];
}

/**
 * Sum the fitted arena gear carried by the player-side units of a combat. The
 * optional spectator card adds its single fighter's weapon when the unit-id
 * mapping cannot see it (legal legacy cards). Pure over its inputs.
 */
export function arenaGearSummaryForCombat(
  campaign: CampaignState,
  combat: CombatState | null | undefined,
  card?: SpectatorBout
): ArenaGearCombatSummary {
  const byUnit = new Map<string, ArenaWeaponDef>();
  const units = Array.isArray(combat?.units) ? combat.units : [];
  for (const unit of units) {
    if (!unit || unit.faction !== 'player') continue;
    const weapon = arenaWeaponForUnit(campaign, unit.id);
    if (weapon) byUnit.set(unit.id, weapon);
  }
  if (card?.fighter) {
    const weapon = arenaWeaponForFighter(campaign, card.fighter.kind, card.fighter.id);
    if (weapon && ![...byUnit.values()].some((w) => w.id === weapon.id)) {
      byUnit.set(`card:${card.fighter.kind}:${card.fighter.id}`, weapon);
    }
  }
  const weapons: ArenaGearUnitEntry[] = [...byUnit.entries()].map(([unitId, weapon]) => ({
    unitId,
    weaponId: weapon.id,
    name: weapon.name,
    attackBonus: weapon.attackBonus,
    spectacleBonus: weapon.spectacleBonus,
    infamyBonus: weapon.infamyBonus ?? 0,
    comical: weapon.comical === true,
    humiliation: weapon.humiliation === true,
  }));
  return {
    unitCount: weapons.length,
    spectacleBonus: weapons.reduce((sum, entry) => sum + entry.spectacleBonus, 0),
    infamyBonus: weapons.reduce((sum, entry) => sum + entry.infamyBonus, 0),
    attackBonus: weapons.reduce((sum, entry) => sum + entry.attackBonus, 0),
    comical: weapons.filter((entry) => entry.comical).length,
    humiliation: weapons.filter((entry) => entry.humiliation).length,
    weapons,
  };
}

export type ArenaGearWeaponKind = 'sword' | 'trident' | 'halberd' | 'axe' | 'scroll' | 'staff' | 'none';

/**
 * The 3D weapon mesh a piece of arena gear replaces the fighter's default
 * weapon with. `null` means "keep the fighter's own weapon and add the gear
 * prop" (a laurel, collar, dress…).
 */
export const ARENA_GEAR_WEAPON_KIND: Record<ArenaWeaponId, ArenaGearWeaponKind | null> = {
  gladius: 'sword',
  trident_net: 'trident',
  caestus: 'none',
  falx: 'axe',
  beast_goad: 'staff',
  laurel_dominator: null,
  rubber_chicken: 'none',
  man_dress: null,
  pacifier_scepter: 'none',
  diaper_of_shame: null,
  pram_of_the_fallen: null,
  shock_collar: null,
  thorn_crown: null,
  gilded_manacles: null,
  cap_and_bells: null,
  wooden_rudis: null,
};

// ---------------------------------------------------------------------------
// Wave 43 — Humiliations that please the crowd and the Imperator
// ---------------------------------------------------------------------------

/** Throne favour per fielded humiliation rig, by the Imperator's temperament. */
export const HUMILIATION_FAVOR_BY_MOOD: Record<ImperatorMood, number> = {
  benevolent: -1,
  pragmatic: 1,
  sadistic: 3,
};

/** Extra opening-fervor echo on a victory for humiliating the sand, by mood. */
export const HUMILIATION_CROWD_ECHO_BY_MOOD: Record<ImperatorMood, number> = {
  benevolent: 0,
  pragmatic: 1,
  sadistic: 2,
};

type HumiliationCarrier = { humiliation?: boolean | number } | undefined;

const clampMoodRigs = (gear: HumiliationCarrier): number => {
  const raw = gear?.humiliation;
  const count = raw === true ? 1 : Number.isFinite(raw) ? Number(raw) : 0;
  return Math.max(0, Math.min(3, Math.floor(count)));
};

/**
 * How much the settled card's humiliation rigs move `imperatorArenaFavor`
 * (clamped by the caller to −100..200): up to three rigs count; a benevolent
 * throne is disgusted (−1 each), a pragmatist tolerates the gate (+1 each),
 * a sadist delights in it (+3 each). No rigs, no change.
 */
export function humiliationImperatorFavor(
  gear: HumiliationCarrier,
  wickedness: number
): number {
  const rigs = clampMoodRigs(gear);
  if (rigs <= 0) return 0;
  return HUMILIATION_FAVOR_BY_MOOD[getImperatorMood(wickedness)] * rigs;
}

/**
 * Extra crowd fervor on a victory whose card fielded humiliation rigs:
 * `min(6, rigs × 2) + mood echo` — the mob always loves a public shaming, and
 * a sadistic throne's delight stokes the tiers a little further.
 */
export function humiliationCrowdEcho(
  gear: HumiliationCarrier,
  wickedness: number
): number {
  const rigs = clampMoodRigs(gear);
  if (rigs <= 0) return 0;
  return Math.min(6, rigs * 2) + HUMILIATION_CROWD_ECHO_BY_MOOD[getImperatorMood(wickedness)];
}

export function arenaGearWeaponKind(weaponId: ArenaWeaponId): ArenaGearWeaponKind | null {
  return ARENA_GEAR_WEAPON_KIND[weaponId] ?? null;
}

export interface ArenaArmoryResult {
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

/**
 * Strip the arena weapon fitted to a fighter loadout. Refused (campaign
 * returned untouched) when the key is empty or has nothing fitted.
 */
export function unequipArenaWeapon(
  campaign: CampaignState,
  loadoutKey: string
): ArenaArmoryResult {
  const loadouts = campaign.arenaWeaponLoadouts ?? {};
  const keys: string[] = [];
  if (loadoutKey) keys.push(loadoutKey);
  // A legacy `hybrid:<id>` fitting and a `beast:<id>` fitting are twins: strip both.
  if (loadoutKey.startsWith('beast:')) keys.push(`hybrid:${loadoutKey.slice('beast:'.length)}`);
  else if (loadoutKey.startsWith('hybrid:')) keys.push(`beast:${loadoutKey.slice('hybrid:'.length)}`);
  const present = keys.filter(
    (key) => key && Object.prototype.hasOwnProperty.call(loadouts, key)
  );
  if (present.length === 0) {
    return { state: campaign, ok: false, message: 'No arena gear fitted to that fighter.' };
  }
  // The first fitted key (the requested key, or its twin when only the twin is fitted).
  const fitted = loadouts[present[0]];
  const next: Record<string, ArenaWeaponId> = { ...loadouts };
  for (const key of present) delete next[key];
  const weapon = getArenaWeapon(fitted);
  return {
    state: { ...campaign, arenaWeaponLoadouts: next },
    ok: true,
    message: `Stripped ${weapon?.name ?? fitted} from ${loadoutKey}.`,
  };
}
