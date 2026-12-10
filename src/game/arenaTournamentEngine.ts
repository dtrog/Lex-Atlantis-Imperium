/**
 * Ludi & Tournaments — the Amphitheatrum as a money engine.
 *
 * Beasts, bred hybrids, children, spouses and slaves step onto the sand in
 * distinct tournaments (Venatio, Spectaculum Hybridum, Ludi Pueriles, Arena
 * Coniugalis, and the lethal Supplicium Cruentum). Players wager on their own
 * fighter, equip comical or martial arms, and are paid out for victory,
 * amusement, cruelty and sheer spectacle — with the Imperator watching when
 * the occasion warrants.
 *
 * Deterministic throughout (integer-hash rolls seeded by cycle and tournament),
 * so every bout is reproducible and unit-testable.
 */
import type {
  ArenaBet,
  ArenaBetKind,
  ArenaCategory,
  ArenaFighter,
  ArenaFighterKind,
  ArenaRecord,
  ArenaRoundResult,
  ArenaTournament,
  ArenaWeaponDef,
  ArenaWeaponId,
  BeastCompanion,
  CampaignState,
  CharacterStats,
  DynastyHeir,
} from './types';
import { beastPower } from './beastArenaEngine';
import { consumeSentient, HYBRID_MUTATIONS } from './beastLabEngine';
import { recordRemains } from './undertakerEngine';
import { ARENA_XP_PARTICIPATION, ARENA_XP_WIN, fighterPowerBonus, grantFighterXp } from './fighterProgression';
import { recordDeed } from './deedsEngine';
import { favourRoll, luckBias, luckOf } from './attributes';
import {
  circuitPurseBonusForTier,
  evaluateArenaDemand,
  getArenaCircuitRank,
  normalizeArenaRecord,
} from './arenaCircuitEngine';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Exact 32-bit integer hash — identical across engines, unlike Math.sin. */
function hashInt(n: number): number {
  let x = n | 0;
  x = ((x >> 16) ^ x) * 0x45d9f3b;
  x = ((x >> 16) ^ x) * 0x45d9f3b;
  x = (x >> 16) ^ x;
  return x >>> 0;
}

/** A deterministic roll in [0, 1) from an integer seed. */
function roll01(seed: number): number {
  return (hashInt(seed) % 10000) / 10000;
}

// ---------------------------------------------------------------------------
// Weapons
// ---------------------------------------------------------------------------

/**
 * The arena armory. Martial kits raise power; comical and humiliation kits
 * trade power for spectacle. Humiliation gear is the most profitable — and
 * the most degrading — way to farm the mob, and it is flagged so the tournament
 * engine can charge the moral and household price.
 */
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

export function ownsArenaWeapon(campaign: CampaignState, id: ArenaWeaponId): boolean {
  return (campaign.arenaArmory ?? []).includes(id);
}

/** Purchase an arena weapon once; it is then equippable on any fighter. */
export function buyArenaWeapon(
  campaign: CampaignState,
  weaponId: ArenaWeaponId
): { state: CampaignState; ok: boolean; message: string } {
  const weapon = getArenaWeapon(weaponId);
  if (!weapon) return { state: campaign, ok: false, message: 'Unknown arena weapon.' };
  if (ownsArenaWeapon(campaign, weaponId)) {
    return { state: campaign, ok: false, message: `${weapon.name} is already in the armory.` };
  }
  if (weapon.requiresCircuitTier != null && getArenaCircuitRank(campaign.arenaRecord).tier < weapon.requiresCircuitTier) {
    return {
      state: campaign,
      ok: false,
      message: `${weapon.name} is reserved for circuit tier ${weapon.requiresCircuitTier}+ (win more ludi first).`,
    };
  }
  if (campaign.dinarii < weapon.costDinarii) {
    return { state: campaign, ok: false, message: `${weapon.name} costs ${weapon.costDinarii} DA.` };
  }
  return {
    state: {
      ...campaign,
      dinarii: campaign.dinarii - weapon.costDinarii,
      arenaArmory: [...(campaign.arenaArmory ?? []), weaponId],
      markusBriefing: `${weapon.name} joins the arena armory — ${weapon.comical ? 'the mob will love it' : 'the sand will fear it'}.`,
    },
    ok: true,
    message: `Purchased ${weapon.name} for ${weapon.costDinarii} DA.`,
  };
}

/** Equip an owned arena weapon onto a fighter. */
export function equipArenaWeapon(
  campaign: CampaignState,
  fighterKey: string,
  weaponId: ArenaWeaponId
): { state: CampaignState; ok: boolean; message: string } {
  if (!ownsArenaWeapon(campaign, weaponId)) {
    const weapon = getArenaWeapon(weaponId);
    return { state: campaign, ok: false, message: `Buy ${weapon?.name ?? 'the weapon'} first.` };
  }
  return {
    state: {
      ...campaign,
      arenaWeaponLoadouts: { ...(campaign.arenaWeaponLoadouts ?? {}), [fighterKey]: weaponId },
      markusBriefing: `${getArenaWeapon(weaponId)?.name} is fitted for the next bout.`,
    },
    ok: true,
    message: `Equipped ${getArenaWeapon(weaponId)?.name}.`,
  };
}

// ---------------------------------------------------------------------------
// Fighter model
// ---------------------------------------------------------------------------

export function fighterKey(kind: ArenaFighterKind, id: string): string {
  return `${kind}:${id}`;
}

/** Combat power of a character (heir, spouse, slave) from their core stats. */
export function characterPower(stats: CharacterStats): number {
  const might = stats.might ?? 5;
  const agility = stats.agility ?? 5;
  const resilience = stats.resilience ?? 5;
  const cunning = stats.cunning ?? 5;
  return Math.round(might * 3 + agility * 2 + resilience * 2 + cunning);
}

function heirPower(heir: DynastyHeir): number {
  return characterPower(heir.stats) + (heir.tutoringLevel ?? 0) * 3 + (heir.isDesignatedHeir ? 4 : 0);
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

/** Deep-bred lines (generation ≥ 2) are inbred; ≥ 3 or spliced are monstrous. */
function beastTags(beast: BeastCompanion, power: number): string[] {
  const gen = beast.generation ?? 0;
  const muts = beast.mutations ?? [];
  const tags: string[] = ['beast'];
  if (isHybridBeast(beast) || gen >= 3 || muts.includes('sentient_hybrid')) tags.push('monstrous');
  if (gen >= 2) tags.push('inbred');
  if (power >= 90) tags.push('champion');
  if (power <= 22) tags.push('underdog');
  return tags;
}

function charTags(prefix: string, power: number, extra: string[] = []): string[] {
  const tags = [prefix, ...extra];
  if (power >= 90) tags.push('champion');
  if (power <= 25) tags.push('underdog');
  return tags;
}

/** Reduce any eligible fighter to an arena snapshot, applying weapon loadout. */
export function snapshotFighter(
  campaign: CampaignState,
  kind: ArenaFighterKind,
  id: string
): ArenaFighter | null {
  let name = '';
  let power = 0;
  let level = 1;
  let tags: string[] = [];

  if (kind === 'beast' || kind === 'hybrid') {
    const beast = campaign.pets.find((b) => b.id === id);
    if (!beast || !beast.tamed) return null;
    name = beast.name;
    level = beast.combatLevel ?? 1;
    power = beastPower(beast) + fighterPowerBonus(level);
    tags = beastTags(beast, power);
    if (kind === 'hybrid') tags = tags.map((tag) => (tag === 'beast' ? 'hybrid' : tag));
  } else if (kind === 'child') {
    const heir = campaign.dynasty.heirs.find((h) => h.id === id);
    if (!heir) return null;
    name = heir.name;
    level = heir.combatLevel ?? 1;
    power = heirPower(heir) + fighterPowerBonus(level);
    tags = charTags('child', power, heir.isDesignatedHeir ? ['designated'] : []);
  } else if (kind === 'spouse') {
    if (!campaign.dynasty.spouseName) return null;
    const agentId = campaign.dynasty.spouseAgentId ?? id;
    const agent = campaign.autonomousAgents.find((a) => a.id === agentId);
    name = campaign.dynasty.spouseName;
    level = agent?.combatLevel ?? 1;
    power = (agent?.stats ? characterPower(agent.stats) : 45) + fighterPowerBonus(level);
    tags = charTags('spouse', power);
  } else if (kind === 'slave') {
    const slave = campaign.slaves.find((s) => s.id === id);
    if (!slave || slave.health <= 0) return null;
    name = slave.name;
    level = slave.combatLevel ?? 1;
    const geneticTier = slave.geneticTier ?? 0;
    power = characterPower(slave.stats) + fighterPowerBonus(level) + geneticTier * 6;
    tags = charTags('slave', power, [
      ...(geneticTier >= 2 ? ['spliced'] : []),
      ...(geneticTier >= 3 ? ['monstrous', 'inbred'] : []),
    ]);
  } else if (kind === 'asylum') {
    const inmate = campaign.asylumInmates.find((i) => i.id === id);
    if (!inmate) return null;
    name = inmate.name;
    level = 1;
    // The mad fight by terror and erration: a criminal record hardens them, a broken psyche weakens them.
    power = Math.max(4, 10 + Math.round(inmate.criminalRecord / 8) - Math.round(inmate.psyche / 12));
    tags = ['mad', 'humiliated'];
  } else if (kind === 'prisoner') {
    const prisoner = campaign.prisoners.find((p) => p.id === id);
    if (!prisoner) return null;
    name = prisoner.name;
    level = 1;
    power = Math.max(4, 10 + Math.round(prisoner.infoValue / 8) - (prisoner.broken ? 6 : 0));
    tags = ['captive'];
  } else if (kind === 'unterkind') {
    const u = (campaign.unterkind ?? []).find((c) => c.id === id);
    if (!u) return null;
    name = u.name;
    level = 1;
    power = 4;
    tags = ['child', 'unterkind', 'branded'];
  }

  if (!name) return null;

  const key = fighterKey(kind, id);
  const weaponId = campaign.arenaWeaponLoadouts?.[key];
  const weapon = weaponId ? getArenaWeapon(weaponId) : undefined;
  let spectacleBonus = 0;
  if (weapon) {
    power += weapon.attackBonus;
    spectacleBonus = weapon.spectacleBonus + (weapon.infamyBonus ?? 0);
    if (weapon.humiliation) tags.push('humiliated');
    if (weapon.comical) tags.push('comical');
    else tags.push('armed');
    if (weapon.humiliation) tags.push('infamous');
  }

  return { key, id, name, kind, power, level, spectacleTags: tags, spectacleBonus };
}

/** Remove a fallen asylum inmate, war captive, or Unterkind from the realm (the body goes to the Undertaker). */
function removeInvoluntaryFighter(state: CampaignState, player: ArenaFighter): CampaignState {
  if (player.kind === 'asylum') {
    return { ...state, asylumInmates: state.asylumInmates.filter((i) => i.id !== player.id) };
  }
  if (player.kind === 'prisoner') {
    return { ...state, prisoners: state.prisoners.filter((p) => p.id !== player.id) };
  }
  return { ...state, unterkind: (state.unterkind ?? []).filter((u) => u.id !== player.id) };
}

// ---------------------------------------------------------------------------
// Categories & eligibility
// ---------------------------------------------------------------------------

export interface ArenaCategoryDef {
  id: ArenaCategory;
  title: string;
  latinTitle: string;
  entryFee: number;
  purse: number;
  lethal: boolean;
  description: string;
}

export const ARENA_CATEGORIES: Record<ArenaCategory, ArenaCategoryDef> = {
  beast_venatio: {
    id: 'beast_venatio',
    title: 'Venatio — the Beast Hunt',
    latinTitle: 'Venatio',
    entryFee: 50,
    purse: 200,
    lethal: false,
    description: 'Tame and trained beasts face one another for the roar of the crowd.',
  },
  hybrid_spectacle: {
    id: 'hybrid_spectacle',
    title: 'Spectaculum Hybridum — the Cross-Bred',
    latinTitle: 'Spectaculum Hybridum',
    entryFee: 80,
    purse: 400,
    lethal: false,
    description: 'Spliced, cross-bred and monstrously bred creatures — horror sold as spectacle.',
  },
  child_ludus: {
    id: 'child_ludus',
    title: 'Ludi Pueriles — the Children’s Games',
    latinTitle: 'Ludi Pueriles',
    entryFee: 60,
    purse: 300,
    lethal: false,
    description: 'Your heirs, drilled and set loose on the sand. Brutal, but not yet fatal.',
  },
  spouse_arena: {
    id: 'spouse_arena',
    title: 'Arena Coniugalis — the Spouse’s Duel',
    latinTitle: 'Arena Coniugalis',
    entryFee: 70,
    purse: 350,
    lethal: false,
    description: 'The Sovereign’s consort, blooded in front of the whole Imperium.',
  },
  slave_ludus: {
    id: 'slave_ludus',
    title: 'Ludi Serviles — the Slave Games',
    latinTitle: 'Ludi Serviles',
    entryFee: 40,
    purse: 180,
    lethal: false,
    description: 'Enslaved citizens and captured barbarians, thrown onto the sand to earn their keep.',
  },
  monstrum_match: {
    id: 'monstrum_match',
    title: 'Ludi Monstrorum — the Freak Show',
    latinTitle: 'Ludi Monstrorum',
    entryFee: 120,
    purse: 550,
    lethal: false,
    description:
      'Cross-bred monsters and genetically spliced slaves against the arena\'s own horrors. The highest purse outside the lethal card, and the clearest proof of what the laboratory has done.',
  },
  pram_spectacle: {
    id: 'pram_spectacle',
    title: 'Supplicium Servile — the Pram and the Beast',
    latinTitle: 'Supplicium Servile',
    entryFee: 90,
    purse: 450,
    lethal: true,
    description:
      'A slave in a diaper and pacifier, wheeled into the sand in a gilded pram and left to a starved beast. The Imperator\'s favourite maximum-evil card; the slave must wear humiliation gear to enter.',
  },
  poultry_spectacle: {
    id: 'poultry_spectacle',
    title: 'Supplicium Gallinaceum — the Man and the Chicken',
    latinTitle: 'Supplicium Gallinaceum',
    entryFee: 25,
    purse: 90,
    lethal: true,
    description:
      'The tiers are promised an easy win: a man — a condemned slave, a broken gladiator, a fool in a chicken suit and a pram — set against a single battle-fed rooster. The humiliation is the whole point, and the Imperator and the crowd howl for it. Sometimes the rooster ends the man himself in a spray of feathers, and the marble drinks the joke.',
  },
  ludi_asyli: {
    id: 'ludi_asyli',
    title: 'Ludi Asyli — the Asylum Games',
    latinTitle: 'Ludi Asyli',
    entryFee: 30,
    purse: 110,
    lethal: true,
    description:
      'The mad are led out in wheelchairs and set racing before starved wolves, or a paranoid housewife is shoved onto the sand before a retiarius with trident and net. The tiers howl for ridicule and mayhem — and the asylums are a bottomless supply of fighters.',
  },
  captivi_arena: {
    id: 'captivi_arena',
    title: 'Ludi Captivorum — the Captive Games',
    latinTitle: 'Ludi Captivorum',
    entryFee: 45,
    purse: 200,
    lethal: true,
    description:
      'Prisoners of war not yet killed on the battlefield — and their families with them — are handed a blade and the sand instead of the block: an involuntary gladiator’s last chance to entertain before the Imperator.',
  },
  unterkind_practice: {
    id: 'unterkind_practice',
    title: 'Ludi Unterkind — the Mädchen’s First Blood',
    latinTitle: 'Ludi Unterkind',
    entryFee: 20,
    purse: 60,
    lethal: true,
    description:
      'Orphans disqualified by the Eugenics standard, branded UNTERKIND upon the forehead, are loosed onto the sand. The Atlantis Mädchen practise their first kills upon them — a child’s murder sold to the crowd as a coming-of-age rite.',
  },
  cruelty_match: {
    id: 'cruelty_match',
    title: 'Supplicium Cruentum — Child vs Beast',
    latinTitle: 'Supplicium Cruentum',
    entryFee: 100,
    purse: 500,
    lethal: true,
    description: 'A child set against a starved beast. The losing child is devoured. Pure evil, pure profit.',
  },
};

/** The one reason a category is unavailable, shared by engine and UI. */
export function arenaCategoryLockReason(campaign: CampaignState, category: ArenaCategory): string | null {
  if (category === 'monstrum_match' && !campaign.researchedTechs.includes('monstrum_forge')) {
    return 'the Monstrum Forge technology is required';
  }
  return null;
}

/** The player's eligible fighters for a category, sorted strongest first. */
export function listEligibleFighters(campaign: CampaignState, category: ArenaCategory): ArenaFighter[] {
  if (arenaCategoryLockReason(campaign, category)) return [];
  const fighters: ArenaFighter[] = [];
  const snap = (kind: ArenaFighterKind, id: string) => {
    const f = snapshotFighter(campaign, kind, id);
    if (f) fighters.push(f);
  };

  switch (category) {
    case 'beast_venatio':
      campaign.pets.filter((b) => b.tamed && !isHybridBeast(b)).forEach((b) => snap('beast', b.id));
      break;
    case 'hybrid_spectacle':
      campaign.pets.filter((b) => b.tamed && isHybridBeast(b)).forEach((b) => snap('hybrid', b.id));
      break;
    case 'child_ludus':
      campaign.dynasty.heirs.forEach((h) => snap('child', h.id));
      break;
    case 'spouse_arena':
      if (campaign.dynasty.spouseName) snap('spouse', campaign.dynasty.spouseAgentId ?? 'spouse');
      break;
    case 'slave_ludus':
      campaign.slaves.forEach((s) => snap('slave', s.id));
      break;
    case 'monstrum_match':
      campaign.pets.filter((b) => b.tamed && isHybridBeast(b)).forEach((b) => snap('hybrid', b.id));
      campaign.slaves
        .filter((s) => s.health > 0 && (s.geneticTier ?? 0) >= 2)
        .forEach((s) => snap('slave', s.id));
      break;
    case 'pram_spectacle':
      // The pram card is defined by the humiliation gear, not just by the slave.
      for (const slave of campaign.slaves) {
        if (slave.health <= 0) continue;
        const fighter = snapshotFighter(campaign, 'slave', slave.id);
        if (fighter?.spectacleTags.includes('humiliated')) fighters.push(fighter);
      }
      break;
    case 'poultry_spectacle':
      // The "easy win": a condemned man (slave) set against a single rooster.
      campaign.slaves.filter((s) => s.health > 0).forEach((s) => snap('slave', s.id));
      break;
    case 'ludi_asyli':
      // The asylum is a supplier of fighters of ridicule and mayhem.
      campaign.asylumInmates.forEach((i) => snap('asylum', i.id));
      break;
    case 'captivi_arena':
      // Prisoners of war, not yet butchered on the field, are handed a blade.
      campaign.prisoners.forEach((p) => snap('prisoner', p.id));
      break;
    case 'unterkind_practice':
      // Branded eugenics rejects, used for the Mädchen's first kills.
      (campaign.unterkind ?? []).forEach((u) => snap('unterkind', u.id));
      break;
    case 'cruelty_match':
      campaign.dynasty.heirs.forEach((h) => snap('child', h.id));
      break;
  }
  return fighters.sort((a, b) => b.power - a.power);
}

// ---------------------------------------------------------------------------
// Tournaments
// ---------------------------------------------------------------------------

const BRACKET_SIZE = 4;

const OPPONENT_NAMES: Record<ArenaCategory, string[]> = {
  beast_venatio: ['Arena Lion', 'Proctor’s Wolf', 'Venatio Panther', 'Barbarian Hound', 'Dire Hyena'],
  hybrid_spectacle: ['Fused Chimera', 'Spliced Abomination', 'Cross-Bred Horror', 'Vat-Spawn Nightmare'],
  child_ludus: ['Rival Prodigy', 'Senator’s Scion', 'Gladiator School Boy', 'Arena Orphan'],
  spouse_arena: ['Foreign Consort', 'Duelling Matriarch', 'Exiled Noble', 'Praetorian Widow'],
  slave_ludus: ['Barbarian Brawler', 'Bought Pit-Fighter', 'Runaway Gladiator', 'Debt-Slave Champion'],
  monstrum_match: ['Vat-Grown Minotaur', 'Spliced Chimera', 'Inbred Colossus', 'Screaming Homunculus', 'Two-Headed Pit Horror'],
  pram_spectacle: ['Starved Arena Lion', 'Man-Eating Panther', 'Ravenous Dire Wolf', 'Caspian Beast'],
  poultry_spectacle: ['Battle-Fed Rooster', 'Iron-Beak Cock', 'Cursed Capon', 'The Emperor’s Hen', 'Crow-of-Atlantis'],
  ludi_asyli: ['Starved Arena Wolf', 'Ravenous Dire Wolf', 'The Retiarius', 'Caspian Beast', 'Feral Hyena', 'The Would-Be Imperator', 'The Bird', 'The Counting Man', 'The Choir of Voices', 'The Drowned Man'],
  captivi_arena: ['Barbarian Champion', 'Foreign Warlord', 'Rival Captive', 'The Executor', 'Legion Deserter', 'The Confessor', 'The Traitor', 'The Double Agent'],
  unterkind_practice: ['The Unbolded Pupil', 'Arena Orphan', 'Eugenics Reject', 'The Branded', 'Mädchen Cadet', 'First Blood', 'The Carousel Child', 'The Puppet'],
  cruelty_match: ['Starved Arena Lion', 'Man-Eating Panther', 'Ravenous Dire Wolf'],
};

function opponentName(category: ArenaCategory, seed: number): string {
  const pool = OPPONENT_NAMES[category];
  return pool[seed % pool.length];
}

/** Build the exact card used by preview, live playback, and settlement. */
function buildTournament(
  campaign: CampaignState,
  category: ArenaCategory,
  player: ArenaFighter,
  wager: number
): ArenaTournament {
  const def = ARENA_CATEGORIES[category];
  const seedBase = campaign.cycle * 101 + player.key.length * 13 + category.length * 7;
  const fighters: ArenaFighter[] = [player];
  for (let i = 1; i < BRACKET_SIZE; i++) {
    const seed = seedBase + i * 37;
    // The poultry card promises a weak opponent; every other card fields a
    // comparable bracket. Keeping the factor here prevents preview drift.
    const factor = category === 'poultry_spectacle' ? 0.35 + roll01(seed) * 0.5 : 0.72 + roll01(seed) * 0.6;
    fighters.push({
      key: `cpu:${category}:${i}`,
      id: `cpu_${category}_${i}`,
      name: opponentName(category, seed % 97),
      kind:
        category === 'cruelty_match' ||
        category === 'pram_spectacle' ||
        category === 'poultry_spectacle' ||
        category === 'ludi_asyli' ||
        category === 'captivi_arena' ||
        category === 'unterkind_practice'
          ? 'beast'
          : player.kind,
      power: Math.max(8, Math.round(player.power * factor)),
      level: 1,
      spectacleTags: [],
    });
  }

  const circuit = getArenaCircuitRank(campaign.arenaRecord);
  const demand = campaign.imperatorArenaDemand ?? null;
  return {
    id: `tournament_${campaign.cycle}_${category}`,
    category,
    title: def.title,
    cycle: campaign.cycle,
    entryFee: def.entryFee,
    purse: def.purse,
    wager,
    bracketSize: BRACKET_SIZE,
    fighters,
    playerKey: player.key,
    playerLuck: luckOf(campaign.characterStats),
    playerFighter: player,
    rounds: [],
    status: 'running',
    winnerName: '',
    spectacle: 0,
    prizePaid: 0,
    imperatorPresent: Boolean(demand) || roll01(seedBase + 991) < 0.35,
    lethal: def.lethal,
    demandId: demand?.id,
    demandTitle: demand?.title,
    demandReward: demand?.rewardDinarii,
    circuitTier: circuit.tier,
  };
}

/**
 * Open a tournament: the player picks one of their fighters and a side-wager.
 * Entry fee + wager are collected up front; the tournament is then resolved
 * round by round (or all at once) against CPU fighters of comparable power.
 */
export function startTournament(
  campaign: CampaignState,
  category: ArenaCategory,
  playerKey: string,
  wager: number
): { state: CampaignState; ok: boolean; message: string; tournament: ArenaTournament | null } {
  if (campaign.arenaTournament && campaign.arenaTournament.status !== 'resolved') {
    return { state: campaign, ok: false, message: 'A tournament is already underway. Resolve it first.', tournament: null };
  }
  const def = ARENA_CATEGORIES[category];
  if (!def) return { state: campaign, ok: false, message: 'Unknown tournament category.', tournament: null };
  const lockReason = arenaCategoryLockReason(campaign, category);
  if (lockReason) {
    return { state: campaign, ok: false, message: `${def.title} is unavailable: ${lockReason}.`, tournament: null };
  }
  // §0.5 — cruelty is not gated by virtue. A sovereign of any moral character
  // may stage a lethal card; the only gates are the card's own requirements.
  const player = listEligibleFighters(campaign, category).find((f) => f.key === playerKey);
  if (!player) return { state: campaign, ok: false, message: 'Choose an eligible fighter.', tournament: null };

  const stake = clamp(Math.floor(wager), 10, 1000);
  if (campaign.dinarii < def.entryFee + stake) {
    return { state: campaign, ok: false, message: `Entry is ${def.entryFee} DA plus your ${stake} DA wager.`, tournament: null };
  }

  const tournament = buildTournament(campaign, category, player, stake);
  const demand = campaign.imperatorArenaDemand ?? null;
  const demandLine = demand ? ` The throne's demand hangs over the card: "${demand.title}".` : '';
  return {
    state: {
      ...campaign,
      dinarii: campaign.dinarii - def.entryFee - stake,
      arenaTournament: tournament,
      markusBriefing: `${def.latinTitle} opens — ${player.name} steps onto the sand${tournament.imperatorPresent ? ', and the Imperator is watching' : ''}.${demandLine}`,
    },
    ok: true,
    message: `Opened ${def.latinTitle} with ${player.name}.`,
    tournament,
  };
}

interface RoundOutcome {
  tournament: ArenaTournament;
  playerEliminated: boolean;
}

/** Resolve a single round of the current tournament (pairs adjacent fighters). */
function runRound(tournament: ArenaTournament): RoundOutcome {
  const round = tournament.rounds.length + 1;
  const fighters = tournament.fighters;
  const winners: ArenaFighter[] = [];
  const rounds = [...tournament.rounds];
  let playerEliminated = false;
  const luckBiasValue = luckBias({ luck: tournament.playerLuck });

  for (let i = 0; i + 1 < fighters.length; i += 2) {
    const a = fighters[i];
    const b = fighters[i + 1];
    const playerIsA = a.key === tournament.playerKey;
    const playerIsB = b.key === tournament.playerKey;
    const playerInPair = playerIsA || playerIsB;

    const seed = tournament.cycle * 1009 + tournament.id.length * 131 + round * 57 + a.key.length * 17 + b.key.length * 11;
    const aWinChance = clamp(a.power / (a.power + b.power), 0.08, 0.92);
    // Luck tilts only the bouts the sovereign fights in: a win for side A needs a low roll.
    const boutRoll = playerInPair ? favourRoll(roll01(seed), luckBiasValue, playerIsA) : roll01(seed);
    const aWon = boutRoll < aWinChance;
    const winner = aWon ? a : b;
    winners.push(winner);

    if (playerInPair) {
      const playerWon = (playerIsA && aWon) || (playerIsB && !aWon);
      const opponent = playerIsA ? b : a;
      const playerPower = playerIsA ? a.power : b.power;
      if (!playerWon) playerEliminated = true;
      rounds.push({
        round,
        playerName: playerIsA ? a.name : b.name,
        opponentName: opponent.name,
        playerPower,
        opponentPower: opponent.power,
        playerWon,
        roll: boutRoll,
        note: playerWon
          ? `${playerIsA ? a.name : b.name} overcomes ${opponent.name}.`
          : `${opponent.name} bests ${playerIsA ? a.name : b.name} on the sand.`,
      });
    }
  }

  // Odd fighter (should not happen with bracket sizes of 2^n) gets a bye.
  if (fighters.length % 2 === 1) winners.push(fighters[fighters.length - 1]);

  return {
    tournament: {
      ...tournament,
      fighters: winners,
      rounds,
      status: winners.length === 1 ? 'resolved' : tournament.status,
    },
    playerEliminated,
  };
}

/** How far the player advanced: number of rounds won (0 if eliminated in round 1). */
function playerRoundsWon(tournament: ArenaTournament): number {
  return tournament.rounds.filter((r) => r.playerWon).length;
}

/**
 * Compute spectacle from category, both fighters' tags, fitted gear, the
 * circuit tier and alignment. The player's own spectacle gear counts even in
 * defeat — the mob came to see the freak, not necessarily the winner.
 */
function computeSpectacle(tournament: ArenaTournament, winner: ArenaFighter | null, ethicalScore: number): number {
  let s = 10;
  s += playerRoundsWon(tournament) * 5;
  const tags = new Set<string>([
    ...tournament.playerFighter.spectacleTags,
    ...(winner?.spectacleTags ?? []),
  ]);
  if (tags.has('monstrous')) s += 15;
  if (tags.has('inbred')) s += 12;
  if (tags.has('spliced')) s += 8;
  if (tags.has('comical')) s += 18;
  if (tags.has('humiliated')) s += 20;
  if (tags.has('champion')) s += 6;
  s += tournament.playerFighter.spectacleBonus ?? 0;
  if (tournament.category === 'cruelty_match') s += 20;
  if (tournament.category === 'pram_spectacle') s += 18;
  if (tournament.category === 'poultry_spectacle') s += 22; // the crowd's favourite humiliation
  if (tournament.category === 'child_ludus') s += 5;
  if (tournament.category === 'monstrum_match') s += 12;
  // §0.5 — spectacle is judged on the show, never the sovereign's moral
  // moderation; no ethicalScore bonus is granted.
  if (tournament.imperatorPresent) s += 10;
  s += (tournament.circuitTier ?? 0) * 2;
  return clamp(s, 0, 100);
}

/**
 * Pure simulation of every remaining round: returns the fully resolved
 * tournament (rounds, winner, spectacle and prize) WITHOUT mutating the
 * campaign. Used to drive the 3D arena playback: rounds, winner, spectacle and
 * card prize are identical to the committed card before campaign-wide modifiers.
 */
export function simulateTournament(tournament: ArenaTournament, ethicalScore: number): ArenaTournament {
  let t: ArenaTournament = {
    ...tournament,
    fighters: [...tournament.fighters],
    rounds: [...tournament.rounds],
  };
  let guard = 0;
  while (t.status !== 'resolved' && guard < 16) {
    t = runRound(t).tournament;
    guard += 1;
  }
  const winner = t.fighters[0] ?? null;
  const playerWon = winner?.key === t.playerKey;
  const spectacle = computeSpectacle(t, winner, ethicalScore);
  const circuitBonus = circuitPurseBonusForTier(t.circuitTier, t.purse);
  const prizePaid = computeTournamentPayout(t, spectacle, playerWon, circuitBonus);
  return {
    ...t,
    winnerName: winner?.name ?? '',
    spectacle,
    prizePaid,
    circuitBonus,
  };
}

/**
 * The full ledger for a finished card. Victory pays the purse, the spectacle
 * multiplier and the wager; defeat still pays the mob's consolation. The
 * circuit adds its purse bonus to either; humiliation gear adds a "farce fee"
 * because the crowd pays to laugh as readily as to cheer.
 */
function computeTournamentPayout(
  tournament: ArenaTournament,
  spectacle: number,
  playerWon: boolean,
  circuitBonus: number
): number {
  const base = playerWon
    ? tournament.purse + spectacle * 4 + tournament.wager * 2
    : spectacle * 2;
  const humiliationBonus = tournament.playerFighter.spectacleTags.includes('humiliated')
    ? 25 + Math.round(spectacle * 0.5)
    : 0;
  return base + circuitBonus + humiliationBonus;
}

export interface TournamentSettlement {
  category: ArenaCategory;
  spectacle: number;
  prizePaid: number;
  playerKey: string;
  winnerKey: string | null;
  playerTags: string[];
  bets?: ArenaBet[];
}

export interface TournamentLedger {
  demandReward: number;
  betPayout: number;
  totalPrize: number;
  boredom: number;
  streak: number;
  bets: ArenaBet[];
  demandOutcome: ReturnType<typeof evaluateArenaDemand>;
}

/** Settle every cash modifier once from explicit card outcomes. */
export function calculateTournamentLedger(
  campaign: CampaignState,
  settlement: TournamentSettlement,
  record: Required<ArenaRecord> = normalizeArenaRecord(campaign.arenaRecord)
): TournamentLedger {
  const playerWon = settlement.winnerKey === settlement.playerKey;
  const demandOutcome = evaluateArenaDemand(campaign, settlement.category, settlement.spectacle, settlement.playerTags);
  const demandReward = demandOutcome?.matched ? demandOutcome.rewardDinarii : 0;
  const bets = (settlement.bets ?? []).map((bet) => {
    const won = bet.kind === 'win'
      ? settlement.winnerKey === bet.fighterKey
      : settlement.spectacle >= 55 || settlement.winnerKey === bet.fighterKey;
    return { ...bet, won, payout: won ? Math.round(bet.amount * bet.odds) : 0 };
  });
  const betPayout = bets.reduce((sum, bet) => sum + bet.payout, 0);
  const boredomMultiplier = 1 - Math.min(0.3, record.crowdBoredom * 0.05);
  const streakMultiplier = 1 + (playerWon ? Math.min(0.25, record.streak * 0.05) : 0);
  return {
    demandReward,
    betPayout,
    totalPrize: Math.round((settlement.prizePaid + demandReward + betPayout) * boredomMultiplier * streakMultiplier),
    boredom: record.crowdBoredom,
    streak: record.streak,
    bets,
    demandOutcome,
  };
}

/** Close out a resolved tournament: pay prizes, shift ethics/alignment, record. */
function finalizeTournament(campaign: CampaignState, tournament: ArenaTournament): CampaignState {
  const player = tournament.playerFighter;
  const winnerFighter = tournament.fighters[0] ?? null;
  const playerWon = winnerFighter?.key === tournament.playerKey;
  const spectacle = tournament.spectacle;
  const playerTags = player.spectacleTags;
  const humiliated = playerTags.includes('humiliated');
  const record = normalizeArenaRecord(campaign.arenaRecord);
  const ledger = calculateTournamentLedger(
    campaign,
    {
      category: tournament.category,
      spectacle,
      prizePaid: tournament.prizePaid,
      playerKey: tournament.playerKey,
      winnerKey: winnerFighter?.key ?? null,
      playerTags,
      bets: tournament.bets,
    },
    record
  );
  const { demandOutcome, demandReward, bets, betPayout, totalPrize, boredom, streak } = ledger;
  const nextBoredom = spectacle < 40 ? Math.min(100, boredom + 1) : spectacle >= 70 ? 0 : boredom;
  const nextStreak = playerWon ? streak + 1 : 0;

  const humiliationNote = humiliated
    ? `${player.name} was paraded in humiliation gear before the mob ${playerWon ? 'and still took the laurel' : 'and was laughed out of the sand'}.`
    : undefined;

  const resolved: ArenaTournament = {
    ...tournament,
    status: 'resolved',
    winnerName: winnerFighter?.name ?? '',
    spectacle,
    prizePaid: totalPrize,
    demandMatched: demandOutcome?.matched,
    humiliationNote,
    bets,
  };

  const arenaRecord: ArenaRecord = {
    ...record,
    tournamentsHeld: record.tournamentsHeld + 1,
    tournamentsWon: record.tournamentsWon + (playerWon ? 1 : 0),
    spectacleHigh: Math.max(record.spectacleHigh, spectacle),
    crowdFervor: clamp(
      record.crowdFervor + Math.round(spectacle / 8) + (demandOutcome?.fervorDelta ?? 0),
      0,
      100
    ),
    demandsFulfilled: record.demandsFulfilled + (demandOutcome?.matched ? 1 : 0),
    demandsFailed: (record.demandsFailed ?? 0) + (demandOutcome && !demandOutcome.matched ? 1 : 0),
    humiliations: (record.humiliations ?? 0) + (humiliated ? 1 : 0),
    streak: nextStreak,
    crowdBoredom: nextBoredom,
  };

  let state: CampaignState = {
    ...campaign,
    dinarii: campaign.dinarii + totalPrize,
    arenaTournament: resolved,
    imperatorArenaFavor: clamp(
      (campaign.imperatorArenaFavor ?? 0) + Math.round((spectacle + (playerWon ? 40 : 0)) / 10),
      -100,
      200
    ),
    arenaRecord,
    gladiatorWins: campaign.gladiatorWins + (playerWon ? 1 : 0),
    imperialSuspicion: clamp(
      (campaign.imperialSuspicion ?? 0) + (demandOutcome?.suspicionDelta ?? 0),
      0,
      100
    ),
    imperatorArenaDemand: demandOutcome ? null : campaign.imperatorArenaDemand,
  };

  // Beast loyalty reacts to the outcome and to being made a laughing stock.
  const playerBeastId = player && (player.kind === 'beast' || player.kind === 'hybrid') ? player.id : null;
  if (playerBeastId) {
    state = {
      ...state,
      pets: state.pets.map((b) =>
        b.id === playerBeastId
          ? {
              ...b,
              loyalty: clamp(b.loyalty + (playerWon ? 5 : -10) - (humiliated ? 8 : 0), 0, 100),
            }
          : b
      ),
    };
  }

  // Household morale reacts to humiliation, and the fighter may carry the shame.
  if (humiliated && player.kind === 'child') {
    state = {
      ...state,
      dynasty: {
        ...state.dynasty,
        heirs: state.dynasty.heirs.map((h) =>
          h.id === player.id
            ? {
                ...h,
                affinity: clamp(h.affinity - (playerWon ? 6 : 12), -100, 100),
                psyche: clamp((h.psyche ?? 60) - 8, 0, 100),
              }
            : h
        ),
      },
    };
  } else if (humiliated && player.kind === 'spouse') {
    state = {
      ...state,
      autonomousAgents: state.autonomousAgents.map((a) =>
        a.id === player.id
          ? {
              ...a,
              relationship: { ...a.relationship, affinity: clamp((a.relationship?.affinity ?? 50) - 10, 0, 100) },
              psyche: clamp((a.psyche ?? 60) - 6, 0, 100),
            }
          : a
      ),
    };
  } else if (humiliated && player.kind === 'slave') {
    state = {
      ...state,
      ethicalScore: clamp(state.ethicalScore - 2, -100, 100),
    };
  }

  // Ethical, alignment and lethal consequences.
  if (tournament.lethal) {
    if (!playerWon && player.kind === 'child') {
      // The child was devoured.
      state = consumeSentient(state, player.id, 'heir', 'devoured in the Supplicium Cruentum');
      state = {
        ...state,
        ethicalScore: clamp(state.ethicalScore - 15, -100, 100),
        alignment: {
          ...state.alignment,
          tyranny: state.alignment.tyranny + 6,
          shadow: state.alignment.shadow + 3,
        },
      };
      state = recordDeed(
        state,
        'infanticide',
        `Sent ${player.name} to be devoured by a beast in the Supplicium Cruentum.`
      );
    } else if (!playerWon && player.kind === 'slave') {
      // The card's beast — or the rooster — got its meal, and the crowd howled.
      const poultry = tournament.category === 'poultry_spectacle';
      state = consumeSentient(
        state,
        player.id,
        'slave',
        poultry ? 'clawed to death by a rooster before the crowd' : 'the pram card’s beast got its meal'
      );
      state = {
        ...state,
        ethicalScore: clamp(state.ethicalScore - 18, -100, 100),
        alignment: {
          ...state.alignment,
          tyranny: state.alignment.tyranny + 7,
          shadow: state.alignment.shadow + 3,
        },
      };
      state = recordDeed(
        state,
        'execution',
        poultry
          ? `Set ${player.name} against a rooster before the Imperator; the chicken clawed him to death and the tiers roared.`
          : `Wheeled ${player.name} into the arena in a pram and left them to the beasts.`
      );
    } else if (!playerWon && (player.kind === 'asylum' || player.kind === 'prisoner' || player.kind === 'unterkind')) {
      // The asylum, the war captive and the Unterkind are spent flesh — butchered for the crowd.
      const label =
        player.kind === 'asylum'
          ? 'an asylum lunatic'
          : player.kind === 'prisoner'
            ? 'a war captive'
            : 'an Unterkind orphan';
      state = recordRemains(removeInvoluntaryFighter(state, player), {
        name: player.name,
        kind: 'other',
        cause: `butchered on the sand as ${label}`,
      });
      state = {
        ...state,
        ethicalScore: clamp(state.ethicalScore - 16, -100, 100),
        alignment: {
          ...state.alignment,
          tyranny: state.alignment.tyranny + 6,
          shadow: state.alignment.shadow + 3,
        },
      };
      state = recordDeed(state, 'execution', `Sent ${player.name} (${label}) to be butchered for the crowd.`);
    } else if (playerWon) {
      state = {
        ...state,
        ethicalScore: clamp(state.ethicalScore - (player.kind === 'slave' ? 6 : 8), -100, 100),
        alignment: { ...state.alignment, tyranny: state.alignment.tyranny + (player.kind === 'slave' ? 3 : 4) },
      };
      state = recordDeed(
        state,
        'harsh_punishment',
        player.kind === 'slave'
          ? `Sent ${player.name} into the pram card; the slave survived the beasts.`
          : `Pitted a child against a beast in the arena; the child survived.`
      );
    }
  } else if (tournament.category === 'child_ludus') {
    state = { ...state, ethicalScore: clamp(state.ethicalScore - 4, -100, 100) };
  } else if (tournament.category === 'monstrum_match') {
    state = {
      ...state,
      ethicalScore: clamp(state.ethicalScore - (playerWon ? 5 : 3), -100, 100),
      alignment: { ...state.alignment, tyranny: state.alignment.tyranny + 2 },
    };
  }

  // Humiliation is its own moral cost, separate from the bracket.
  if (humiliated) {
    state = {
      ...state,
      ethicalScore: clamp(state.ethicalScore - (player.kind === 'beast' ? 4 : 6), -100, 100),
      alignment: { ...state.alignment, tyranny: state.alignment.tyranny + 3, shadow: state.alignment.shadow + 1 },
    };
    state = recordDeed(
      state,
      'arena_humiliation',
      `Paraded ${player.name} in degrading gear for the mob${playerWon ? ' — and called it victory' : ''}.`
    );
  }

  if (playerWon && playerTags.includes('monstrous')) {
    state = { ...state, ethicalScore: clamp(state.ethicalScore - 6, -100, 100) };
  }
  // §0.5 — winning cleanly is no longer a "heroism" virtue bonus; mercy is
  // its own cost, not a free ethical reward before the crowd.

  // The player's fighter earns experience from the sand — win or lose. A
  // satisfied demand and a higher circuit add a further training dividend.
  const xpGain =
    ARENA_XP_PARTICIPATION +
    (playerWon ? ARENA_XP_WIN : 0) +
    (demandOutcome?.matched ? 25 : 0) +
    (tournament.circuitTier ?? 0) * 5;
  if (player.kind !== 'asylum' && player.kind !== 'prisoner' && player.kind !== 'unterkind') {
    state = grantFighterXp(state, player.kind, player.id, xpGain);
  }

  const hero = playerWon ? 'Victory' : 'Defeat';
  const demandLine = demandOutcome
    ? demandOutcome.matched
      ? ` The Imperator's demand — "${demandOutcome.demand.title}" — is satisfied (+${demandReward} DA).`
      : ` The Imperator's demand — "${demandOutcome.demand.title}" — went unmet.`
    : '';
  const humiliationLine = humiliationNote ? ` ${humiliationNote}` : '';
  const betLine = betPayout > 0 ? ` Bets paid ${betPayout} DA.` : '';
  const boredomLine = nextBoredom >= 5 ? ' The mob is growing bored of safe cards; give them a worse nightmare.' : '';
  state = {
    ...state,
    markusBriefing: playerWon
      ? `${hero} in the ${tournament.title}! ${winnerFighter?.name ?? 'Your champion'} takes the laurel (+${totalPrize} DA, spectacle ${spectacle}).${betLine}${boredomLine}${demandLine}${humiliationLine}`
      : `${hero} in the ${tournament.title} — but the crowd paid for the spectacle (+${totalPrize} DA, spectacle ${spectacle}).${betLine}${boredomLine}${demandLine}${humiliationLine}`,
  };

  return state;
}

/** Resolve the next round of the current tournament, finalizing on the last. */
export function resolveTournamentRound(campaign: CampaignState): { state: CampaignState; ok: boolean; message: string } {
  const t = campaign.arenaTournament;
  if (!t || t.status === 'resolved') return { state: campaign, ok: false, message: 'No tournament in progress.' };

  const { tournament } = runRound(t);
  const state = tournament.status === 'resolved'
    ? finalizeTournament({ ...campaign, arenaTournament: tournament }, simulateTournament(tournament, campaign.ethicalScore))
    : { ...campaign, arenaTournament: tournament };

  return { state, ok: true, message: state.markusBriefing };
}

/** Resolve every remaining round at once. */
export function resolveTournament(campaign: CampaignState): { state: CampaignState; ok: boolean; message: string } {
  const t = campaign.arenaTournament;
  if (!t || t.status === 'resolved') return { state: campaign, ok: false, message: 'No tournament in progress.' };

  const resolved = simulateTournament(t, campaign.ethicalScore);
  const state = finalizeTournament({ ...campaign, arenaTournament: resolved }, resolved);
  return { state, ok: true, message: state.markusBriefing };
}

/** Place a side bet on any fighter in the running bracket. */
export function placeTournamentBet(
  campaign: CampaignState,
  fighterKey: string,
  amount: number,
  kind: ArenaBetKind
): { state: CampaignState; ok: boolean; message: string } {
  const t = campaign.arenaTournament;
  if (!t || t.status === 'resolved') return { state: campaign, ok: false, message: 'No tournament is running.' };
  const fighter = t.fighters.find((f) => f.key === fighterKey);
  if (!fighter) return { state: campaign, ok: false, message: 'That fighter is not in the bracket.' };
  const stake = clamp(Math.floor(amount), 10, 500);
  if (campaign.dinarii < stake) return { state: campaign, ok: false, message: 'Not enough DA for that bet.' };
  const avgPower = t.fighters.reduce((sum, f) => sum + f.power, 0) / t.fighters.length;
  const baseOdds = 2.4 - (fighter.power - avgPower) / 45;
  const odds = kind === 'win'
    ? clamp(baseOdds, 1.15, 5)
    : clamp(1.8 + t.playerFighter.spectacleTags.length * 0.2, 1.2, 4);
  const bet: ArenaBet = {
    id: 'abet_' + campaign.cycle + '_' + Date.now() + '_' + fighterKey,
    fighterKey,
    amount: stake,
    odds: Math.round(odds * 100) / 100,
    kind,
    payout: Math.round(stake * odds),
  };
  return {
    state: {
      ...campaign,
      dinarii: campaign.dinarii - stake,
      arenaTournament: { ...t, bets: [...(t.bets ?? []), bet] },
      markusBriefing: 'Side bet on ' + fighter.name + ' (' + kind + ' at ' + bet.odds + ':1, pays ' + bet.payout + ' DA).',
    },
    ok: true,
    message: 'Bet placed on ' + fighter.name + '.',
  };
}

export interface TournamentEstimate {
  playerPower: number;
  fieldPower: number;
  boutWinChancePct: number;
  winChancePct: number;
  entryFee: number;
  wager: number;
  estimatedSpectacleWin: number;
  estimatedSpectacleLoss: number;
  winPrize: number;
  losePrize: number;
  expectedReturn: number;
  expectedNet: number;
  circuitBonus: number;
  demandReward: number;
}

/**
 * A transparent, deterministic odds/EV preview for the arena UI. It uses the
 * same fighter snapshots, bracket powers and payout formulas as the real bout,
 * but it does not mutate the campaign and does not charge the entry fee.
 */
export function estimateTournament(
  campaign: CampaignState,
  category: ArenaCategory,
  playerKey: string,
  wager: number
): TournamentEstimate | null {
  const def = ARENA_CATEGORIES[category];
  if (!def) return null;
  const player = listEligibleFighters(campaign, category).find((f) => f.key === playerKey);
  if (!player) return null;

  const stake = clamp(Math.floor(wager), 10, 1000);
  const base = buildTournament(campaign, category, player, stake);
  const opponents = base.fighters.filter((fighter) => fighter.key !== player.key);
  const fieldPower = Math.round(opponents.reduce((sum, fighter) => sum + fighter.power, 0) / opponents.length);
  // Nominal bout odds use the mean opponent; the two-round approximation is an
  // estimate, not a claim to reproduce the exact tournament tree.
  const boutChance = clamp(player.power / (player.power + fieldPower), 0.08, 0.92);
  const rounds = Math.log2(BRACKET_SIZE);
  const winChance = Math.pow(boutChance, rounds);
  const circuitBonus = circuitPurseBonusForTier(base.circuitTier, base.purse);

  const winRounds: ArenaRoundResult[] = Array.from({ length: rounds }, (_, i) => ({
    round: i + 1,
    playerName: player.name,
    opponentName: 'Field rival',
    playerPower: player.power,
    opponentPower: fieldPower,
    playerWon: true,
    roll: 0,
    note: '',
  }));
  const spectacleWin = computeSpectacle({ ...base, rounds: winRounds }, player, campaign.ethicalScore);
  const spectacleLoss = computeSpectacle(base, null, campaign.ethicalScore);
  const record = normalizeArenaRecord(campaign.arenaRecord);
  const winLedger = calculateTournamentLedger(
    campaign,
    {
      category,
      spectacle: spectacleWin,
      prizePaid: computeTournamentPayout(base, spectacleWin, true, circuitBonus),
      playerKey,
      winnerKey: player.key,
      playerTags: player.spectacleTags,
    },
    record
  );
  const loseLedger = calculateTournamentLedger(
    campaign,
    {
      category,
      spectacle: spectacleLoss,
      prizePaid: computeTournamentPayout(base, spectacleLoss, false, circuitBonus),
      playerKey,
      winnerKey: opponents[0]?.key ?? null,
      playerTags: player.spectacleTags,
    },
    record
  );
  const winPrize = winLedger.totalPrize;
  const losePrize = loseLedger.totalPrize;
  const expectedReturn = winChance * winPrize + (1 - winChance) * losePrize;
  const expectedNet = expectedReturn - base.entryFee - stake;

  return {
    playerPower: player.power,
    fieldPower,
    boutWinChancePct: Math.round(boutChance * 100),
    winChancePct: Math.round(winChance * 100),
    entryFee: def.entryFee,
    wager: stake,
    estimatedSpectacleWin: spectacleWin,
    estimatedSpectacleLoss: spectacleLoss,
    winPrize,
    losePrize,
    expectedReturn: Math.round(expectedReturn),
    expectedNet: Math.round(expectedNet),
    circuitBonus,
    demandReward: winLedger.demandReward,
  };
}

/** Default arena record for UI reads before any tournament has been held. */
export function getArenaRecord(campaign: CampaignState): NonNullable<CampaignState['arenaRecord']> {
  return normalizeArenaRecord(campaign.arenaRecord);
}
