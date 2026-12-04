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
  ArenaCategory,
  ArenaFighter,
  ArenaFighterKind,
  ArenaTournament,
  ArenaWeaponDef,
  ArenaWeaponId,
  BeastCompanion,
  CampaignState,
  CharacterStats,
  DynastyHeir,
} from './types';
import { beastPower } from './beastArenaEngine';
import { consumeSentient } from './beastLabEngine';
import { ARENA_XP_PARTICIPATION, ARENA_XP_WIN, fighterPowerBonus, grantFighterXp } from './fighterProgression';
import { recordDeed } from './deedsEngine';
import { favourRoll, luckBias, luckOf } from './attributes';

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

export const ARENA_WEAPONS: ArenaWeaponDef[] = [
  { id: 'rubber_chicken', name: 'Ceremonial Rubber Chicken', costDinarii: 40, attackBonus: 0, spectacleBonus: 18, comical: true, description: 'A garish squealing rubber chicken. The crowd howls; the opponent is merely confused.' },
  { id: 'man_dress', name: 'The Man-Dress (Stola Virilis)', costDinarii: 50, attackBonus: 0, spectacleBonus: 16, comical: true, description: 'A frilled stola forced upon a grown fighter — humiliation as theatre, and theatre as profit.' },
  { id: 'gladius', name: 'Arena Gladius', costDinarii: 80, attackBonus: 8, spectacleBonus: 2, comical: false, description: 'The short legionary sword — honest steel for the sand.' },
  { id: 'trident_net', name: 'Retiarius Trident & Net', costDinarii: 110, attackBonus: 6, spectacleBonus: 6, comical: false, description: 'Net and trident, the crowd-favourite harrier kit.' },
  { id: 'caestus', name: 'Weighted Caestus', costDinarii: 90, attackBonus: 7, spectacleBonus: 4, comical: false, description: 'Iron-studded boxing gauntlets for close, bloody work.' },
  { id: 'falx', name: 'Dacian Falx', costDinarii: 130, attackBonus: 12, spectacleBonus: 5, comical: false, description: 'A curved two-handed blade that shears through shield and bone.' },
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
    muts.includes('cross_species') ||
    muts.includes('sentient_hybrid')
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
    power = characterPower(slave.stats) + fighterPowerBonus(level);
    tags = charTags('slave', power);
  }

  if (!name) return null;

  const key = fighterKey(kind, id);
  const weaponId = campaign.arenaWeaponLoadouts?.[key];
  const weapon = weaponId ? getArenaWeapon(weaponId) : undefined;
  if (weapon) {
    power += weapon.attackBonus;
    if (weapon.comical) tags.push('comical');
    else tags.push('armed');
  }

  return { key, id, name, kind, power, level, spectacleTags: tags };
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

/** The player's eligible fighters for a category, sorted strongest first. */
export function listEligibleFighters(campaign: CampaignState, category: ArenaCategory): ArenaFighter[] {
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
  cruelty_match: ['Starved Arena Lion', 'Man-Eating Panther', 'Ravenous Dire Wolf'],
};

function opponentName(category: ArenaCategory, seed: number): string {
  const pool = OPPONENT_NAMES[category];
  return pool[seed % pool.length];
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
  if (def.lethal && campaign.ethicalScore > -30) {
    return { state: campaign, ok: false, message: 'The Supplicium Cruentum requires an evil sovereign (ethical score ≤ −30).', tournament: null };
  }

  const player = listEligibleFighters(campaign, category).find((f) => f.key === playerKey);
  if (!player) return { state: campaign, ok: false, message: 'Choose an eligible fighter.', tournament: null };

  const stake = clamp(Math.floor(wager), 10, 1000);
  if (campaign.dinarii < def.entryFee + stake) {
    return { state: campaign, ok: false, message: `Entry is ${def.entryFee} DA plus your ${stake} DA wager.`, tournament: null };
  }

  const seedBase = campaign.cycle * 101 + playerKey.length * 13 + category.length * 7;
  const fighters: ArenaFighter[] = [player];
  for (let i = 1; i < BRACKET_SIZE; i++) {
    const seed = seedBase + i * 37;
    const factor = 0.72 + roll01(seed) * 0.6; // 0.72 .. 1.32 of player power
    const cpuPower = Math.max(8, Math.round(player.power * factor));
    fighters.push({
      key: `cpu:${category}:${i}`,
      id: `cpu_${category}_${i}`,
      name: opponentName(category, seed % 97),
      kind: category === 'cruelty_match' ? 'beast' : player.kind,
      power: cpuPower,
      level: 1,
      spectacleTags: [],
    });
  }

  const imperatorPresent = roll01(seedBase + 991) < 0.35;

  const tournament: ArenaTournament = {
    id: `tournament_${campaign.cycle}_${category}`,
    category,
    title: def.title,
    cycle: campaign.cycle,
    entryFee: def.entryFee,
    purse: def.purse,
    wager: stake,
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
    imperatorPresent,
    lethal: def.lethal,
  };

  return {
    state: {
      ...campaign,
      dinarii: campaign.dinarii - def.entryFee - stake,
      arenaTournament: tournament,
      markusBriefing: `${def.latinTitle} opens — ${player.name} steps onto the sand${imperatorPresent ? ', and the Imperator is watching' : ''}.`,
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

/** Compute spectacle from category, winning fighter's tags, and alignment. */
function computeSpectacle(tournament: ArenaTournament, winner: ArenaFighter | null, ethicalScore: number): number {
  let s = 10;
  s += playerRoundsWon(tournament) * 5;
  if (winner) {
    if (winner.spectacleTags.includes('monstrous')) s += 15;
    if (winner.spectacleTags.includes('inbred')) s += 12;
    if (winner.spectacleTags.includes('comical')) s += 18;
    if (winner.spectacleTags.includes('champion')) s += 6;
  }
  if (tournament.category === 'cruelty_match') s += 20;
  if (tournament.category === 'child_ludus') s += 5;
  if (Math.abs(ethicalScore) <= 20) s += 8; // the Imperium's love of balance
  if (tournament.imperatorPresent) s += 10;
  return clamp(s, 0, 100);
}

/**
 * Pure simulation of every remaining round: returns the fully resolved
 * tournament (rounds, winner, spectacle and prize) WITHOUT mutating the
 * campaign. Used to drive the 3D arena playback, whose committed outcome
 * (via `resolveTournament`) is deterministically identical.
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
  const prizePaid = playerWon ? t.purse + spectacle * 4 + t.wager * 2 : spectacle * 2;
  return {
    ...t,
    winnerName: winner?.name ?? '',
    spectacle,
    prizePaid,
  };
}

/** Close out a resolved tournament: pay prizes, shift ethics/alignment, record. */
function finalizeTournament(campaign: CampaignState, tournament: ArenaTournament): CampaignState {
  const player = tournament.playerFighter;
  const winnerFighter = tournament.fighters[0] ?? null;
  const playerWon = winnerFighter?.key === tournament.playerKey;
  const spectacle = tournament.spectacle;
  const prizePaid = tournament.prizePaid;

  const resolved: ArenaTournament = {
    ...tournament,
    status: 'resolved',
    winnerName: winnerFighter?.name ?? '',
    spectacle,
    prizePaid,
  };

  const record = campaign.arenaRecord ?? { tournamentsHeld: 0, tournamentsWon: 0, spectacleHigh: 0, crowdFervor: 0 };
  const arenaRecord = {
    tournamentsHeld: record.tournamentsHeld + 1,
    tournamentsWon: record.tournamentsWon + (playerWon ? 1 : 0),
    spectacleHigh: Math.max(record.spectacleHigh, spectacle),
    crowdFervor: clamp(record.crowdFervor + Math.round(spectacle / 8), 0, 100),
  };

  let state: CampaignState = {
    ...campaign,
    dinarii: campaign.dinarii + prizePaid,
    arenaTournament: resolved,
    arenaRecord,
    gladiatorWins: campaign.gladiatorWins + (playerWon ? 1 : 0),
  };

  // Beast loyalty reacts to the outcome.
  const playerBeastId = player && (player.kind === 'beast' || player.kind === 'hybrid') ? player.id : null;
  if (playerBeastId) {
    state = {
      ...state,
      pets: state.pets.map((b) =>
        b.id === playerBeastId ? { ...b, loyalty: clamp(b.loyalty + (playerWon ? 5 : -10), 0, 100) } : b
      ),
    };
  }

  // Ethical, alignment and lethal consequences.
  if (tournament.lethal) {
    if (!playerWon && player.kind === 'child') {
      // The child was devoured.
      state = consumeSentient(state, player.id, 'heir');
      state = { ...state, ethicalScore: clamp(state.ethicalScore - 15, -100, 100), alignment: { ...state.alignment, tyranny: state.alignment.tyranny + 6, shadow: state.alignment.shadow + 3 } };
      state = recordDeed(state, 'infanticide', `Sent ${player.name} to be devoured by a beast in the Supplicium Cruentum.`);
    } else if (playerWon) {
      state = { ...state, ethicalScore: clamp(state.ethicalScore - 8, -100, 100), alignment: { ...state.alignment, tyranny: state.alignment.tyranny + 4 } };
      state = recordDeed(state, 'harsh_punishment', `Pitted a child against a beast in the arena; the child survived.`);
    }
  } else if (tournament.category === 'child_ludus') {
    state = { ...state, ethicalScore: clamp(state.ethicalScore - 4, -100, 100) };
  }

  if (playerWon && winnerFighter?.spectacleTags.includes('monstrous')) {
    state = { ...state, ethicalScore: clamp(state.ethicalScore - 6, -100, 100) };
  }
  if (playerWon && state.ethicalScore > 30 && !tournament.lethal) {
    state = { ...state, ethicalScore: clamp(state.ethicalScore + 6, -100, 100) }; // heroism before a cheering crowd
  }

  // The player's fighter earns experience from the sand — win or lose.
  state = grantFighterXp(
    state,
    player.kind,
    player.id,
    ARENA_XP_PARTICIPATION + (playerWon ? ARENA_XP_WIN : 0)
  );

  const hero = playerWon ? 'Victory' : 'Defeat';
  state = {
    ...state,
    markusBriefing: playerWon
      ? `${hero} in the ${tournament.title}! ${winnerFighter?.name ?? 'Your champion'} takes the laurel (+${prizePaid} DA, spectacle ${spectacle}).`
      : `${hero} in the ${tournament.title} — but the crowd paid for the spectacle (+${prizePaid} DA, spectacle ${spectacle}).`,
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

/** Default arena record for UI reads before any tournament has been held. */
export function getArenaRecord(campaign: CampaignState): NonNullable<CampaignState['arenaRecord']> {
  return campaign.arenaRecord ?? { tournamentsHeld: 0, tournamentsWon: 0, spectacleHigh: 0, crowdFervor: 0 };
}
