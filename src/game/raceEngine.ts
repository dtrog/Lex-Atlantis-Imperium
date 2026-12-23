/**
 * The Ludi Cursus — a five-racer blood-and-comedy race.
 *
 * Beasts, hybrids, heirs, spouses and slaves are entered on a straight track.
 * Speed folds breeding, mutations, training, fear, starvation and fatness.
 * Riders can intervene mid-race: aid, beat, humiliate, nourish, motivate,
 * decapitate, commit familicide or loose a starving hellhound.
 *
 * Deterministic throughout: the same field and interventions produce the same
 * finish, and every score is inspectable in the returned RaceEvent.
 */
import type {
  BeastCompanion,
  CampaignState,
  CursusChampionship,
  CursusHonour,
  CursusRankedStanding,
  CursusRoundNumber,
  CursusRoundResult,
  CursusStanding,
  DynastyHeir,
  RaceEntrant,
  RaceEntrantKind,
  RaceEvent,
  RaceBet,
  RaceBetKind,
  RaceCareer,
  RaceConditionId,
  RaceHazard,
  RaceHazardKind,
  RaceIntervention,
  RaceInterventionKind,
  RaceRecord,
  Slave,
} from './types';
import {
  CURSUS_BOND_DA,
  CURSUS_FINAL_AWARDS,
  CURSUS_HONOUR_CAP,
  CURSUS_HILARITY_CAP,
  CURSUS_ROUNDS,
  CURSUS_STANDING_CAP,
  RACE_CONDITION_SEQUENCE,
  cursusConditionCard,
  cursusHilarityAct,
  cursusHilarityDividend,
  cursusHilarityFinal,
  cursusIdleChampionship,
  cursusMomentumStart,
  cursusMomentumTier,
  cursusOverdoseHilarityBonus,
  cursusPlaceLabel,
  cursusPlacementPurse,
  cursusPlacementSwing,
  cursusPointsForPlace,
  rankCursusStandings,
  cursusRivalEntrant,
  cursusRivalsForSeries,
  cursusRoundDef,
  cursusSoftnessBoos,
  cursusThroneLedger,
  normalizeCursusChampionship,
} from './cursusChampionship';

export { cursusOverdoseHilarityBonus } from './cursusChampionship';
import { getImperatorMood } from './imperatorTemperament';
import { beastAppearance, consumeSentient, hashString } from './beastLabEngine';
import { arenaWeaponForFighter, isHybridBeast } from './arenaGear';
import { computeBrands, recordDeed } from './deedsEngine';
import { recordRemains } from './undertakerEngine';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const SEGMENTS = 10;
const ENTRY_FEE = 60;

/**
 * Wave 26 — the Imperator's arena favour breaks into 25-point tiers from
 * −4 (favour −100) to +8 (favour 200). Each tier shifts the Ludi Cursus win
 * purse by 5%: 0–24 favour is neutral, 25 favour is +5%, 200 is +40%.
 */
function arenaFavorTier(favor: unknown): number {
  const safe = typeof favor === 'number' && Number.isFinite(favor) ? favor : 0;
  return clamp(Math.floor(clamp(safe, -100, 200) / 25), -4, 8);
}

/** Wave 26 — multiplier applied to the Ludi Cursus winning purse only. */
export function arenaFavorPrizeMultiplier(favor: number): number {
  return 1 + 0.05 * arenaFavorTier(favor);
}

function hashInt(n: number): number {
  let x = n | 0;
  x = ((x >> 16) ^ x) * 0x45d9f3b;
  x = ((x >> 16) ^ x) * 0x45d9f3b;
  x = (x >> 16) ^ x;
  return x >>> 0;
}
function roll01(seed: number): number {
  return (hashInt(seed) % 10000) / 10000;
}

interface GearEffect {
  speed: number;
  comedy: number;
  humiliation: number;
  tags: string[];
}

function gearEffect(campaign: CampaignState, kind: RaceEntrantKind, id: string): GearEffect {
  // `arenaWeaponForFighter` tolerates the beast/hybrid prefix mismatch: the
  // Armory equips a beast under `beast:<id>`, but the same animal races as
  // `hybrid:<id>` once it carries hybrid mutations.
  const weapon = arenaWeaponForFighter(campaign, kind, id);
  if (!weapon) return { speed: 0, comedy: 0, humiliation: 0, tags: [] };
  const tags: string[] = [];
  if (weapon.comical) tags.push('comical');
  if (weapon.humiliation) tags.push('humiliated');
  return {
    speed: weapon.attackBonus,
    comedy: weapon.spectacleBonus,
    humiliation: weapon.humiliation ? 20 : 0,
    tags,
  };
}

function mutationLabel(muts: string[], generation: number): string {
  const bits: string[] = [];
  if (muts.includes('radioactive')) bits.push('radioactive');
  if (muts.includes('genetic')) bits.push('spliced');
  if (muts.includes('cross_species')) bits.push('cross-bred');
  if (generation >= 3) bits.push('monstrous');
  else if (generation >= 2) bits.push('inbred');
  return bits.join(', ');
}

function beastEntrant(campaign: CampaignState, beast: BeastCompanion): RaceEntrant {
  const hybrid = isHybridBeast(beast);
  const muts = beast.mutations ?? [];
  const generation = beast.generation ?? 0;
  const gear = gearEffect(campaign, hybrid ? 'hybrid' : 'beast', beast.id);
  const tags = [hybrid ? 'hybrid' : 'beast', ...muts, ...gear.tags];
  if (generation >= 2) tags.push('inbred');
  if (generation >= 3 || hybrid) tags.push('monstrous');

  let speed =
    30 +
    beast.stats.attack * 0.9 +
    (beast.stats.moveRange ?? 3) * 2 +
    generation * 2 -
    (beast.stats.armor ?? 0) * 0.6;
  if (muts.includes('radioactive')) speed += 9;
  if (muts.includes('genetic')) speed += 7;
  if (muts.includes('genetic_splice')) speed += 6;
  if (muts.includes('chemical')) speed += 4;
  if (muts.includes('cross_species')) speed += 5;
  if (muts.includes('sentient_hybrid')) speed += 4;
  if (muts.includes('chemical_blight')) speed -= 4;
  if (muts.includes('genetic_blight')) speed -= 3;
  if (muts.includes('radioactive_blight')) speed -= 2;
  if (generation >= 2) speed -= 4;
  if (generation >= 3) speed += 6;
  speed += gear.speed;

  let stamina = 35 + beast.stats.maxHp * 0.2 + (beast.stats.moveRange ?? 3) * 1.5 + (beast.stats.armor ?? 0) * 1.5 + generation * 2;
  // Radioactive stock bursts early but burns endurance faster (spec §VII.1).
  if (muts.includes('radioactive')) stamina -= 6;
  if (muts.includes('chemical_blight')) stamina -= 4;
  if (muts.includes('genetic_blight')) stamina -= 5;
  if (muts.includes('radioactive_blight')) stamina -= 6;
  if (generation >= 3) stamina += 4;
  const comedy = clamp(
    gear.comedy +
      (hybrid ? 15 : 0) +
      (generation >= 2 ? 10 : 0) +
      (generation >= 3 ? 10 : 0) +
      (muts.some((m) => m.endsWith('_blight')) ? 8 : 0),
    0,
    100
  );
  const label = mutationLabel(muts, generation);

  return {
    key: (hybrid ? 'hybrid:' : 'beast:') + beast.id,
    id: beast.id,
    name: beast.name,
    kind: hybrid ? 'hybrid' : 'beast',
    speed: Math.round(clamp(speed, 5, 100)),
    stamina: Math.round(clamp(stamina, 5, 100)),
    comedy,
    humiliation: gear.humiliation,
    fatness: 20,
    hunger: 15,
    withdrawal: 0,
    doses: 0,
    spectacleTags: tags,
    model: 'beast',
    colors: beastAppearance(beast),
    entrantNote:
      (label ? label + ' — ' : '') +
      (muts.length > 0 ? 'mutations change its gait and colour. ' : '') +
      (generation >= 2 ? 'Inbred stock: fast, wrong, funny.' : 'Trained stock.'),
    alive: true,
  };
}

function childEntrant(campaign: CampaignState, heir: DynastyHeir): RaceEntrant {
  const gear = gearEffect(campaign, 'child', heir.id);
  const fear = (heir.psyche ?? 60) < 40;
  const tutoring = Number.isFinite(heir.tutoringLevel) ? heir.tutoringLevel : 0;
  const speed =
    30 + (heir.stats.agility ?? 5) * 3 + (heir.stats.might ?? 5) + tutoring * 2 + gear.speed + (fear ? 8 : 0);
  const stamina = 28 + (heir.stats.resilience ?? 5) * 3 - (fear ? 8 : 0);
  return {
    key: 'child:' + heir.id,
    id: heir.id,
    name: heir.name,
    kind: 'child',
    speed: Math.round(clamp(speed, 5, 100)),
    stamina: Math.round(clamp(stamina, 5, 100)),
    comedy: clamp(gear.comedy + 8 + (heir.ageCycles < 4 ? 10 : 0), 0, 100),
    humiliation: gear.humiliation,
    fatness: 15,
    hunger: 10,
    withdrawal: heir.withdrawal ?? 0,
    doses: 0,
    spectacleTags: ['child', ...gear.tags, ...(fear ? ['fearful'] : [])],
    model: 'humanoid',
    entrantNote: fear
      ? 'Crying heir — panic makes them fast early, exhausted late.'
      : 'Tutored heir, drilled for the track.',
    alive: true,
  };
}

function spouseEntrant(campaign: CampaignState, agentId: string, name: string): RaceEntrant {
  const agent = campaign.autonomousAgents.find((a) => a.id === agentId);
  const gear = gearEffect(campaign, 'spouse', agentId);
  const grievance = campaign.spouseState?.grievance ?? 0;
  const fearful = grievance >= 60;
  const speed =
    28 +
    (agent?.stats?.agility ?? 5) * 3 +
    (agent?.stats?.might ?? 5) * 2 +
    gear.speed +
    (fearful ? 9 : 0);
  const stamina = 30 + (agent?.stats?.resilience ?? 5) * 3 - (fearful ? 12 : 0);
  return {
    key: 'spouse:' + agentId,
    id: agentId,
    name,
    kind: 'spouse',
    speed: Math.round(clamp(speed, 5, 100)),
    stamina: Math.round(clamp(stamina, 5, 100)),
    comedy: clamp(gear.comedy + 6 + (fearful ? 8 : 0), 0, 100),
    humiliation: gear.humiliation + (grievance >= 80 ? 10 : 0),
    fatness: 25,
    hunger: 20,
    withdrawal: campaign.spouseState?.withdrawal ?? 0,
    doses: 0,
    spectacleTags: ['spouse', ...gear.tags, ...(fearful ? ['fearful', 'humiliated'] : [])],
    model: 'humanoid',
    entrantNote: fearful
      ? 'Fearful consort — running from the marriage as much as the finish line.'
      : 'The consort, publicly risked for the crowd.',
    alive: true,
  };
}

function slaveEntrant(campaign: CampaignState, slave: Slave): RaceEntrant {
  const gear = gearEffect(campaign, 'slave', slave.id);
  const hunger = slave.rations === 'reduced' ? 70 : slave.health < 50 ? 75 : 20;
  const fatness = clamp((slave.health - 60) * 1.2 + (slave.rations === 'full' ? 25 : 0), 0, 100);
  const speed =
    24 +
    (slave.stats.agility ?? 5) * 3 +
    (slave.stats.might ?? 5) * 2 +
    (slave.geneticTier ?? 0) * 4 +
    gear.speed +
    (hunger > 60 ? 10 : 0) -
    fatness * 0.2;
  const stamina = 30 + (slave.stats.resilience ?? 5) * 3 - (hunger > 60 ? 12 : 0) - fatness * 0.15;
  const tags = ['slave', ...gear.tags];
  if ((slave.geneticTier ?? 0) >= 2) tags.push('spliced');
  if ((slave.geneticTier ?? 0) >= 3) tags.push('monstrous', 'inbred');
  return {
    key: 'slave:' + slave.id,
    id: slave.id,
    name: slave.name,
    kind: 'slave',
    speed: Math.round(clamp(speed, 5, 100)),
    stamina: Math.round(clamp(stamina, 5, 100)),
    comedy: clamp(gear.comedy + (hunger > 60 ? 8 : 0) + (fatness > 55 ? 10 : 0), 0, 100),
    humiliation: gear.humiliation + (fatness > 55 ? 10 : 0),
    fatness: Math.round(fatness),
    hunger,
    withdrawal: slave.withdrawal ?? 0,
    doses: 0,
    spectacleTags: tags,
    model: 'humanoid',
    entrantNote:
      hunger > 60
        ? 'Starving — sprints early, collapses late.'
        : fatness > 55
          ? 'Overfed — slow, round, and very funny.'
          : 'Fed and fit enough to run.',
    alive: true,
  };
}

export function listRaceEntrants(campaign: CampaignState): RaceEntrant[] {
  const entrants: RaceEntrant[] = [];
  for (const beast of campaign.pets) {
    if (beast.tamed) entrants.push(beastEntrant(campaign, beast));
  }
  for (const heir of campaign.dynasty.heirs) entrants.push(childEntrant(campaign, heir));
  if (campaign.dynasty.spouseAgentId && campaign.dynasty.spouseName) {
    entrants.push(spouseEntrant(campaign, campaign.dynasty.spouseAgentId, campaign.dynasty.spouseName));
  }
  for (const slave of campaign.slaves) {
    if (slave.health > 0) entrants.push(slaveEntrant(campaign, slave));
  }
  return entrants.map((entrant) => {
    const career = campaign.raceCareers?.[entrant.key];
    if (!career) return entrant;
    const boon = raceCareerBoon(career);
    if (!boon.label) return entrant;
    return {
      ...entrant,
      speed: Math.round(clamp(entrant.speed + boon.speed, 5, 100)),
      stamina: Math.round(clamp(entrant.stamina + boon.stamina, 5, 100)),
      comedy: Math.round(clamp(entrant.comedy + boon.comedy, 0, 100)),
      spectacleTags: [...entrant.spectacleTags, 'byname'],
      entrantNote: entrant.entrantNote + ' Career boon — ' + boon.label + '.',
    };
  });
}

const HAZARD_DEFS: Record<RaceHazardKind, RaceHazard> = {
  hellhound: {
    kind: 'hellhound',
    name: 'Starving Hellhound',
    description: 'A starved hellhound is loosed behind the pack. Everyone runs faster; the slowest is chewed.',
    fearBonus: 7,
    penalty: 6,
    comedy: 4,
    humiliation: 6,
    ethics: -5,
    suspicion: 2,
    killsAt: 3,
    target: 'slowest',
  },
  mauling_beast: {
    kind: 'mauling_beast',
    name: 'Mauling Beast',
    description: 'A half-tamed lion mauls the back marker. It takes fewer bites to drag a racer off the track.',
    fearBonus: 9,
    penalty: 9,
    comedy: 6,
    humiliation: 10,
    ethics: -7,
    suspicion: 3,
    killsAt: 2,
    target: 'slowest',
  },
  breeding_beast: {
    kind: 'breeding_beast',
    name: 'Breeding Beast',
    description: 'A monstrous cross-breed wants to mount the racer. The crowd laughs; the racer loses time and dignity.',
    fearBonus: 5,
    penalty: 7,
    comedy: 14,
    humiliation: 16,
    ethics: -6,
    suspicion: 2,
    killsAt: 4,
    target: 'slowest',
  },
  angry_spouse: {
    kind: 'angry_spouse',
    name: 'Angry Spouse',
    description: 'The consort storms onto the track, screaming about the marriage. The humiliation is the point.',
    fearBonus: 4,
    penalty: 5,
    comedy: 12,
    humiliation: 14,
    ethics: -2,
    suspicion: 1,
    killsAt: 99,
    target: 'spouse',
  },
  ravens: {
    kind: 'ravens',
    name: 'Ravens',
    description: 'A flock of ravens pecks at the leader and each other. Distraction more than danger — the crowd loves it.',
    fearBonus: 2,
    penalty: 4,
    comedy: 9,
    humiliation: 4,
    ethics: -1,
    suspicion: 0,
    killsAt: 99,
    target: 'leader',
  },
  cannibals: {
    kind: 'cannibals',
    name: 'Cannibal Pack',
    description: 'A pack of escaped cannibals chases the pack. The slowest does not finish.',
    fearBonus: 10,
    penalty: 10,
    comedy: 8,
    humiliation: 12,
    ethics: -8,
    suspicion: 4,
    killsAt: 2,
    target: 'slowest',
  },
};

export const RACE_HAZARD_BASE_COSTS: Record<RaceHazardKind, number> = {
  hellhound: 90,
  mauling_beast: 140,
  breeding_beast: 160,
  angry_spouse: 20,
  ravens: 40,
  cannibals: 180,
};

/** Cost to loose a hazard: base price plus 40 DA per hazard already on the track. */
export function raceHazardCost(kind: RaceHazardKind, currentHazards: number): number {
  const base = Object.prototype.hasOwnProperty.call(RACE_HAZARD_BASE_COSTS, kind)
    ? RACE_HAZARD_BASE_COSTS[kind]
    : 60;
  return (Number.isFinite(base) ? base : 60) + 40 * Math.max(0, currentHazards);
}

export interface CursusHazardPreview {
  cost: number;
  hilarity: number;
  target: RaceHazard['target'];
  killsAt: number;
  warning: string;
}

/**
 * Wave 40 (43a R4) — the hazard paddock's live price tag: cost, Hilarity gain
 * and targeting warning for the button tooltip. Never throws.
 */
export function cursusHazardPreview(args: {
  kind: RaceHazardKind;
  hazardsOnTrack: number;
  priorKinds: RaceInterventionKind[];
  houseStreak: number;
  condition: RaceConditionId;
}): CursusHazardPreview {
  const def =
    args && Object.prototype.hasOwnProperty.call(HAZARD_DEFS, args.kind) ? HAZARD_DEFS[args.kind] : undefined;
  if (!def) return { cost: 0, hilarity: 0, target: 'slowest', killsAt: 99, warning: 'Unknown hazard.' };
  const onTrack = Number.isFinite(args.hazardsOnTrack) ? Math.max(0, Math.floor(args.hazardsOnTrack)) : 0;
  const cost = raceHazardCost(args.kind, onTrack);
  const hilarity = cursusHilarityAct({
    kind: 'unleash_beast',
    hazardKind: args.kind,
    priorKinds: Array.isArray(args.priorKinds) ? args.priorKinds : [],
    priorSameHazard: 0,
    houseStreak: Number.isFinite(args.houseStreak) ? args.houseStreak : 0,
    condition: args.condition ?? 'clear',
  });
  let warning: string;
  if (def.target === 'slowest') warning = 'Hunts the slowest racer each segment — out after ' + def.killsAt + ' bites.';
  else if (def.target === 'leader') warning = 'Pecks the leader each segment; never kills.';
  else if (def.target === 'spouse') warning = 'Goes for the consort; with no consort on the track it falls back to your champion.';
  else warning = 'Targets your champion each segment.';
  return { cost, hilarity, target: def.target, killsAt: def.killsAt, warning };
}

const RIVAL_POOL: Array<{ name: string; kind: RaceEntrantKind; model: 'beast' | 'humanoid'; note: string }> = [
  { name: 'Numidian Courser', kind: 'beast', model: 'beast', note: 'A bought desert racer with more speed than loyalty.' },
  { name: 'Vat-Grown Horror', kind: 'hybrid', model: 'beast', note: 'Spliced for muscle and spectacle, not for corners.' },
  { name: 'Debt-Slave Sprinter', kind: 'slave', model: 'humanoid', note: 'Running to pay a debt that will never clear.' },
  { name: 'Patrician Thoroughbred', kind: 'beast', model: 'beast', note: 'Expensive blood, fragile temper.' },
  { name: 'Crying Wastrel', kind: 'child', model: 'humanoid', note: 'A rival house has entered its least favourite child.' },
  { name: 'Freedman Runner', kind: 'slave', model: 'humanoid', note: 'Fast, desperate and aware of the odds.' },
];

function rivalEntrant(cycle: number, index: number): RaceEntrant {
  const rival = RIVAL_POOL[(cycle + index) % RIVAL_POOL.length];
  const speed = 42 + ((cycle * 7 + index * 11) % 30);
  return {
    key: 'rival:' + index,
    id: 'rival_' + index,
    name: rival.name + ' ' + (index + 1),
    kind: rival.kind,
    speed,
    stamina: clamp(45 + ((cycle * 5 + index * 9) % 40), 20, 100),
    comedy: rival.kind === 'child' ? 18 : 10,
    humiliation: 0,
    fatness: 20 + ((index * 13) % 30),
    hunger: 15 + ((index * 17) % 35),
    spectacleTags: [rival.kind, 'rival'],
    model: rival.model,
    colors: { furColor: 0x7a5a38, bardingColor: 0x8c2f36, eyeColor: 0xff9442 },
    entrantNote: rival.note,
    alive: true,
  };
}

export function getRaceRecord(campaign: CampaignState): RaceRecord {
  return campaign.raceRecord ?? {
    racesHeld: 0,
    racesWon: 0,
    spectacleHigh: 0,
    crowdFervor: 0,
    humiliations: 0,
    familicides: 0,
    streak: 0,
    crowdBoredom: 0,
  };
}

export const RACE_CONDITIONS: Record<RaceConditionId, { name: string; description: string; effect: string }> = {
  clear: {
    name: 'Clear Skies',
    description: 'A clean, dry track under the arena sky.',
    effect: 'No modifiers.',
  },
  mud: {
    name: 'Churned Mud',
    description: 'The track is a churned grey-brown bog after the morning rains.',
    effect: 'Heavy and overfed racers sink; beasts lose a little pace.',
  },
  heat: {
    name: 'Imperial Heat',
    description: 'The sand bakes and the air shimmers above the track.',
    effect: 'Late-race fatigue is harsher for every racer.',
  },
  night: {
    name: 'Eclipse Night',
    description: 'The track runs under a cold blue eclipse.',
    effect: 'Beasts and fearful racers gain a small pace bonus.',
  },
};

/**
 * The track condition that will greet the next race. While a Cursus
 * Championship is active the condition comes from the fixed series card;
 * otherwise it is deterministic per cycle/race count.
 */
export function raceConditionFor(campaign: CampaignState): RaceConditionId {
  const champ = campaign.cursusChampionship;
  if (champ?.phase === 'active' && Array.isArray(champ.conditions) && champ.conditions[champ.round - 1]) {
    return champ.conditions[champ.round - 1];
  }
  const seq = RACE_CONDITION_SEQUENCE;
  return seq[(campaign.cycle + getRaceRecord(campaign).racesHeld) % seq.length];
}

const RACE_BYNAMES: Array<{ minWins?: number; minStreak?: number; minRaces?: number; label: string }> = [
  { minWins: 8, label: 'the Course Tyrant' },
  { minStreak: 4, label: 'the Unbroken' },
  { minWins: 3, label: 'the Laurel Chaser' },
  { minRaces: 6, label: 'the Course Regular' },
];

/** The earned course byname for a racer career (undefined until one is earned). */
export function raceBynameFor(career: Pick<RaceCareer, 'wins' | 'bestStreak' | 'races'>): string | undefined {
  for (const rule of RACE_BYNAMES) {
    if (
      (rule.minWins === undefined || career.wins >= rule.minWins) &&
      (rule.minStreak === undefined || career.bestStreak >= rule.minStreak) &&
      (rule.minRaces === undefined || career.races >= rule.minRaces)
    ) {
      return rule.label;
    }
  }
  return undefined;
}

export interface RaceCareerBoon {
  speed: number;
  stamina: number;
  comedy: number;
  label: string;
}

/** Small racing boons earned by a racer's course career. */
export function raceCareerBoon(career: Pick<RaceCareer, 'wins' | 'bestStreak' | 'races'>): RaceCareerBoon {
  let speed = 0;
  let stamina = 0;
  let comedy = 0;
  const parts: string[] = [];
  if (career.races >= 6) {
    stamina += 2;
    parts.push('Course Regular +2 stamina');
  }
  if (career.wins >= 3) {
    speed += 2;
    parts.push('Laurel Chaser +2 speed');
  }
  if (career.bestStreak >= 4) {
    stamina += 3;
    parts.push('Unbroken +3 stamina');
  }
  if (career.wins >= 8) {
    speed += 4;
    comedy += 2;
    parts.push('Course Tyrant +4 speed, +2 comedy');
  }
  return { speed, stamina, comedy, label: parts.join(' · ') };
}

/** Top racers of the Hall of the Course, strongest careers first. */
export function topRaceCareers(campaign: CampaignState, limit = 3): RaceCareer[] {
  return Object.values(campaign.raceCareers ?? {})
    .sort((a, b) => b.wins - a.wins || b.bestStreak - a.bestStreak || b.races - a.races)
    .slice(0, limit);
}

// ---------------------------------------------------------------------------
// Wave 40 — the Cursus Championship Series engine API
// ---------------------------------------------------------------------------

/** Normalized view of the Championship; never throws, legacy/missing reads idle. */
export function getCursusChampionship(campaign: CampaignState): CursusChampionship {
  try {
    return normalizeCursusChampionship(campaign.cursusChampionship) ?? cursusIdleChampionship();
  } catch {
    return cursusIdleChampionship();
  }
}

function rivalStanding(key: string): CursusStanding {
  const rival = cursusRivalEntrant(key);
  return { key, name: rival?.name ?? key, house: false, finishes: [0, 0, 0] };
}

function copyChampionshipForWrite(champ: CursusChampionship): CursusChampionship {
  return {
    ...champ,
    activeRivalKeys: [...champ.activeRivalKeys],
    reserveKeys: [...champ.reserveKeys],
    conditions: [...champ.conditions],
    standings: champ.standings.map((s) => ({
      ...s,
      finishes: [0, 1, 2].map((i) => {
        const v = Array.isArray(s.finishes) ? s.finishes[i] : 0;
        return typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(5, Math.floor(v))) : 0;
      }),
    })),
    honours: champ.honours.map((h) => ({ ...h })),
    lastResult: champ.lastResult ?? null,
  };
}

/** Proclaim a new three-round Cursus Championship against four named rivals. */
export function proclaimCursusChampionship(
  campaign: CampaignState,
  championKey: string
): { state: CampaignState; ok: boolean; message: string } {
  const refuse = (message: string) => ({ state: campaign, ok: false, message });
  const current = getCursusChampionship(campaign);
  if (current.phase === 'active') {
    return refuse('A Cursus Championship is already underway. Finish it or withdraw first.');
  }
  if (campaign.lastRace?.status === 'running') return refuse('A race is already running.');
  const entrant = listRaceEntrants(campaign).find((e) => e.key === championKey);
  if (!entrant) return refuse('That racer is not on your roster.');
  if (!Number.isFinite(campaign.dinarii) || campaign.dinarii < CURSUS_BOND_DA) {
    return refuse('The Cursus Championship bond costs 120 DA.');
  }
  const series = Math.max(0, Math.floor(Number.isFinite(current.series) ? current.series : 0)) + 1;
  const { activeRivalKeys, reserveKeys } = cursusRivalsForSeries(series);
  const conditions = cursusConditionCard(series, campaign.cycle);
  const houseTitles = current.houseTitles;
  const standings: CursusStanding[] = [
    { key: championKey, name: entrant.name, house: true, finishes: [0, 0, 0] },
    ...activeRivalKeys.map((k) => rivalStanding(k)),
  ];
  const nextChamp: CursusChampionship = {
    phase: 'active',
    series,
    round: 1,
    championKey,
    championName: entrant.name,
    activeRivalKeys,
    reserveKeys,
    conditions,
    standings,
    momentum: cursusMomentumStart(houseTitles),
    houseTitles,
    honours: current.honours.map((h) => ({ ...h })),
    lastResult: null,
  };
  const next: CampaignState = {
    ...campaign,
    dinarii: campaign.dinarii - CURSUS_BOND_DA,
    cursusChampionship: nextChamp,
  };
  return {
    state: next,
    ok: true,
    message:
      'The Cursus Championship Series ' + series + ' is proclaimed. ' + entrant.name +
      ' carries the house colours. Round 1 of 3 — ' + cursusRoundDef(1).name + '.',
  };
}

/** Nominate a successor when the house champion can no longer run (free). */
export function nominateCursusChampion(
  campaign: CampaignState,
  newKey: string
): { state: CampaignState; ok: boolean; message: string } {
  const refuse = (message: string) => ({ state: campaign, ok: false, message });
  const current = getCursusChampionship(campaign);
  if (current.phase !== 'active') return refuse('No Cursus Championship is underway.');
  if (campaign.lastRace?.status === 'running') return refuse('A race is already running.');
  const entrants = listRaceEntrants(campaign);
  if (entrants.some((e) => e.key === current.championKey)) {
    return refuse(current.championName + ' can still run. The house does not change horses mid-Cursus.');
  }
  if (newKey === current.championKey) return refuse('They already carry the house colours.');
  const successor = entrants.find((e) => e.key === newKey);
  if (!successor) return refuse('That racer is not on your roster.');
  const working = copyChampionshipForWrite(current);
  const existingIndex = working.standings.findIndex((s) => s.key === newKey);
  if (existingIndex >= 0) {
    working.standings[existingIndex] = {
      ...working.standings[existingIndex],
      name: successor.name,
      house: true,
      finishes: [0, 0, 0],
    };
  } else {
    if (working.standings.length >= CURSUS_STANDING_CAP) working.standings.pop();
    working.standings.push({ key: newKey, name: successor.name, house: true, finishes: [0, 0, 0] });
  }
  working.championKey = newKey;
  working.championName = successor.name;
  return {
    state: { ...campaign, cursusChampionship: working },
    ok: true,
    message: successor.name + ' takes up the house colours for Round ' + current.round + ' of 3.',
  };
}

/** Withdraw from an active Championship: the bond and all honours are forfeit. */
export function abandonCursusChampionship(campaign: CampaignState): { state: CampaignState; ok: boolean; message: string } {
  const refuse = (message: string) => ({ state: campaign, ok: false, message });
  const current = getCursusChampionship(campaign);
  if (current.phase !== 'active') return refuse('No Cursus Championship is underway.');
  if (campaign.lastRace?.status === 'running') return refuse('A race is already running.');
  const honour: CursusHonour = {
    series: current.series,
    cycle: campaign.cycle,
    championKey: null,
    championName: '',
    house: false,
    points: 0,
    momentum: current.momentum,
  };
  const honours = [honour, ...current.honours.map((h) => ({ ...h }))].slice(0, CURSUS_HONOUR_CAP);
  const lastResult: CursusRoundResult = {
    kind: 'abandoned',
    series: current.series,
    round: current.round,
    cycle: campaign.cycle,
  };
  const idle = cursusIdleChampionship();
  const nextChamp: CursusChampionship = {
    ...idle,
    series: current.series,
    houseTitles: current.houseTitles,
    honours,
    lastResult,
  };
  return {
    state: { ...campaign, cursusChampionship: nextChamp },
    ok: true,
    message: 'The house withdraws from the Cursus Championship. The bond and all honours are forfeit.',
  };
}

export function startRace(
  campaign: CampaignState,
  playerKey: string,
  wager: number,
  unleashHellhound = false
): { state: CampaignState; ok: boolean; message: string; race: RaceEvent | null } {
  const champ = getCursusChampionship(campaign);
  const champActive = champ.phase === 'active';
  const entrants = listRaceEntrants(campaign);
  // A non-finite wager (empty input, parse failure) must never poison the treasury.
  const stake = clamp(Number.isFinite(wager) ? Math.floor(wager) : 10, 10, 1000);
  const entryFee = ENTRY_FEE;
  const condition = raceConditionFor(campaign);
  const houseStreak = getRaceRecord(campaign).streak ?? 0;
  let player: RaceEntrant;
  let field: RaceEntrant[];
  let title: string;
  let cursus: { series: number; round: CursusRoundNumber } | undefined;
  let successMessage: string;
  let rivalIndex = 0;

  if (champActive) {
    const champion = entrants.find((e) => e.key === champ.championKey);
    if (!champion) {
      return {
        state: campaign,
        ok: false,
        message: champ.championName + ' can no longer run. Nominate a successor before Round ' + champ.round + '.',
        race: null,
      };
    }
    if (playerKey !== champ.championKey) {
      return {
        state: campaign,
        ok: false,
        message: 'Only ' + champ.championName + ' carries the house colours in this Championship.',
        race: null,
      };
    }
    if (campaign.lastRace && campaign.lastRace.status === 'running') {
      return { state: campaign, ok: false, message: 'A race is already running.', race: null };
    }
    if (!Number.isFinite(campaign.dinarii) || campaign.dinarii < entryFee + stake) {
      return { state: campaign, ok: false, message: 'The entry fee and wager cost ' + (entryFee + stake) + ' DA.', race: null };
    }
    player = { ...champion };
    field = [player];
    for (const key of champ.activeRivalKeys) {
      const rival = cursusRivalEntrant(key);
      if (rival) field.push(rival);
    }
    // Defensive fill for a corrupt save whose active key list is short.
    while (field.length < 5) {
      field.push(rivalEntrant(campaign.cycle + rivalIndex, rivalIndex));
      rivalIndex += 1;
    }
    // Roar boon: the momentum tier's speed/comedy applies to the house champion only.
    const tier = cursusMomentumTier(champ.momentum);
    if (tier.speed > 0 || tier.comedy > 0) {
      player = {
        ...player,
        speed: Math.round(clamp(player.speed + tier.speed, 5, 100)),
        comedy: Math.round(clamp(player.comedy + tier.comedy, 0, 100)),
        entrantNote:
          player.entrantNote +
          ' The roar carries them: +' + tier.speed + ' Speed, +' + tier.comedy + ' Comedy.',
      };
      field[0] = player;
    }
    const roundDef = cursusRoundDef(champ.round);
    title = roundDef.title;
    cursus = { series: champ.series, round: champ.round };
    successMessage =
      'Race started with ' + champ.championName + '. Cursus Championship Round ' + champ.round + ' of 3: ' + roundDef.name + '.';
  } else {
    const found = entrants.find((e) => e.key === playerKey);
    if (!found) return { state: campaign, ok: false, message: 'That racer is not on your roster.', race: null };
    if (campaign.lastRace && campaign.lastRace.status === 'running') {
      return { state: campaign, ok: false, message: 'A race is already running.', race: null };
    }
    if (!Number.isFinite(campaign.dinarii) || campaign.dinarii < entryFee + stake) {
      return { state: campaign, ok: false, message: 'The entry fee and wager cost ' + (entryFee + stake) + ' DA.', race: null };
    }
    player = found;
    const rivals = entrants.filter((e) => e.key !== playerKey);
    field = [player];
    const used = new Set<string>([player.key]);
    // Prefer variety: one beast, one hybrid, one child, one spouse, one slave
    // where the household can supply them. Then fill with the rest.
    for (const kind of ['beast', 'hybrid', 'child', 'spouse', 'slave'] as RaceEntrantKind[]) {
      if (field.length >= 5) break;
      const pick = rivals.find((e) => e.kind === kind && !used.has(e.key));
      if (pick) {
        field.push(pick);
        used.add(pick.key);
      }
    }
    for (let i = 0; i < rivals.length && field.length < 5; i += 1) {
      const pick = rivals[i];
      if (used.has(pick.key)) continue;
      field.push(pick);
      used.add(pick.key);
    }
    while (field.length < 5) {
      field.push(rivalEntrant(campaign.cycle + rivalIndex, rivalIndex));
      rivalIndex += 1;
    }
    title = 'Ludi Cursus — the Beast & Household Race';
    successMessage = 'Race started with ' + player.name + '.';
  }

  const initialHilarity = unleashHellhound
    ? clamp(
        cursusHilarityAct({
          kind: 'unleash_beast',
          hazardKind: 'hellhound',
          priorKinds: [],
          priorSameHazard: 0,
          houseStreak,
          condition,
        }),
        0,
        CURSUS_HILARITY_CAP
      )
    : 0;

  const imperatorPresent = Boolean(campaign.imperatorArenaDemand) || (campaign.imperatorWickedness ?? 0) > 35;
  const race: RaceEvent = {
    id: 'race_' + campaign.cycle + '_' + Date.now(),
    cycle: campaign.cycle,
    title,
    wager: stake,
    purse: 300 + getRaceRecord(campaign).racesWon * 40,
    imperatorPresent,
    imperatorMood: getImperatorMood(campaign.imperatorWickedness ?? 0),
    condition,
    status: 'running',
    entrants: field,
    playerKey,
    progress: 0,
    interventions: [],
    finish: [],
    spectacle: 0,
    prizePaid: 0,
    imperatorScore: 0,
    imperatorReaction: '',
    starvingHellhound: unleashHellhound,
    hazards: unleashHellhound ? [HAZARD_DEFS.hellhound] : [],
    bets: [],
    crowdChant: computeBrands(campaign)[0],
    hilarity: initialHilarity,
    ...(cursus ? { cursus } : {}),
  };

  return {
    state: {
      ...campaign,
      dinarii: campaign.dinarii - entryFee - stake,
      lastRace: race,
      markusBriefing:
        'The Ludi Cursus opens. ' + player.name + ' is on the track against ' + (field.length - 1) + ' rivals.' +
        (unleashHellhound ? ' A starving hellhound has been loosed behind them.' : ''),
    },
    ok: true,
    message: successMessage,
    race,
  };
}

function targetEntrant(race: RaceEvent, targetKey: string): RaceEntrant | null {
  return race.entrants.find((e) => e.key === targetKey) ?? null;
}

function removeRacerEntity(campaign: CampaignState, entrant: RaceEntrant, cause?: string): CampaignState {
  // Foreign entries (rival:*) are not part of the imperial household: they leave
  // the track without a Libitinarius record in our ledgers.
  if (entrant.key.startsWith('rival:')) return campaign;
  if (entrant.kind === 'beast' || entrant.kind === 'hybrid') {
    const withoutBeast = {
      ...campaign,
      pets: campaign.pets.filter((p) => p.id !== entrant.id),
      // A beheaded beast cannot remain the active battle companion.
      ...(campaign.activePetId === entrant.id ? { activePetId: null } : {}),
    };
    return recordRemains(withoutBeast, {
      name: entrant.name,
      kind: 'other',
      cause: cause ?? 'decapitated at the Ludi Cursus',
      location: 'the circus track',
    });
  }
  if (entrant.kind === 'child') return consumeSentient(campaign, entrant.id, 'heir', cause ?? 'killed at the Ludi Cursus');
  if (entrant.kind === 'spouse') return consumeSentient(campaign, entrant.id, 'spouse', cause ?? 'killed at the Ludi Cursus');
  return consumeSentient(campaign, entrant.id, 'slave', cause ?? 'killed at the Ludi Cursus');
}

export function interveneInRace(
  campaign: CampaignState,
  kind: RaceInterventionKind,
  targetKey: string
): { state: CampaignState; ok: boolean; message: string } {
  const race = campaign.lastRace;
  if (!race || race.status !== 'running') return { state: campaign, ok: false, message: 'No race is running.' };
  const target = targetEntrant(race, targetKey) ?? targetEntrant(race, race.playerKey);
  if (!target) return { state: campaign, ok: false, message: 'That racer is not on the track.' };
  if (target.alive === false && kind !== 'unleash_beast') {
    return { state: campaign, ok: false, message: target.name + ' is already out of the race.' };
  }

  const priorKinds = race.interventions.map((i) => i.kind);
  const hilarityGain = cursusHilarityAct({
    kind,
    priorKinds,
    houseStreak: getRaceRecord(campaign).streak ?? 0,
    condition: race.condition ?? 'clear',
  });
  const currentHilarity = typeof race.hilarity === 'number' && Number.isFinite(race.hilarity) ? race.hilarity : 0;
  const nextHilarity = clamp(currentHilarity + hilarityGain, 0, CURSUS_HILARITY_CAP);

  let next: CampaignState = campaign;
  let speedDelta = 0;
  let staminaDelta = 0;
  let comedyDelta = 0;
  let humiliationDelta = 0;
  let ethicsDelta = 0;
  let suspicionDelta = 0;
  let label = '';
  let effectHint = '';
  let outcomeText = '';
  let alive = target.alive !== false;
  let addedEulogies: string[] = [];

  if (kind === 'aid') {
    speedDelta = 10; staminaDelta = 10; ethicsDelta = 1;
    label = 'Aid ' + target.name; effectHint = '+10 speed · +10 stamina · +1 Ethics';
    outcomeText = 'You feed the racer a burst of encouragement and pace.';
  } else if (kind === 'beat') {
    speedDelta = 6; staminaDelta = -15; comedyDelta = 8; humiliationDelta = 10; ethicsDelta = -4; suspicionDelta = 2;
    label = 'Beat ' + target.name; effectHint = '+6 speed · −15 stamina · +8 comedy · −4 Ethics';
    outcomeText = 'The beating buys fear-speed and a laugh from the crowd.';
    next = { ...next, slaves: next.slaves.map((s) => (s.id === target.id ? { ...s, health: clamp(s.health - 10, 0, 100) } : s)) };
  } else if (kind === 'humiliate') {
    speedDelta = -5; comedyDelta = 15; humiliationDelta = 20; ethicsDelta = -3;
    label = 'Humiliate ' + target.name; effectHint = '−5 speed · +15 comedy · +20 humiliation · −3 Ethics';
    outcomeText = target.name + ' is publicly degraded for the mob.';
  } else if (kind === 'nourish') {
    speedDelta = 4; staminaDelta = 10; ethicsDelta = 2;
    label = 'Nourish ' + target.name; effectHint = '+4 speed · +10 stamina · −hunger · +2 Ethics';
    outcomeText = 'A warm meal and a moment of care before the final stretch.';
    next = {
      ...next,
      slaves: next.slaves.map((s) =>
        s.id === target.id ? { ...s, health: clamp(s.health + 8, 0, 100), rations: 'full' } : s
      ),
    };
  } else if (kind === 'motivate') {
    speedDelta = 8; staminaDelta = 8; ethicsDelta = 1;
    label = 'Motivate ' + target.name; effectHint = '+8 speed · +8 stamina';
    outcomeText = target.kind === 'child' ? 'The crying heir is told they are loved. They run.' : 'A word in the ear; the racer finds another gear.';
    next = {
      ...next,
      dynasty: {
        ...next.dynasty,
        heirs: next.dynasty.heirs.map((h) => (h.id === target.id ? { ...h, affinity: clamp(h.affinity + 8, -100, 100) } : h)),
      },
    };
  } else if (kind === 'enter_track') {
    speedDelta = 12; comedyDelta = 10; ethicsDelta = 0;
    label = 'Enter the Track'; effectHint = '+12 speed · +10 comedy';
    outcomeText = 'You step onto the sand yourself, to the crowd\'s delight.';
  } else if (kind === 'unleash_beast') {
    label = 'Unleash the Starving Hellhound';
    effectHint = '+Fear speed to all · slowest gets chewed · −5 Ethics';
    ethicsDelta = -5; suspicionDelta = 2;
    outcomeText = 'A starving hellhound is loosed. Everyone runs faster. Someone gets chewed.';
    // Legacy `unleash_beast` path: a hound's Hilarity only exists when a hound
    // is really on the track. Add the hazard once (never duplicate it).
    const priorHazards = race.hazards ?? [];
    const hellhoundHazards = priorHazards.some((h) => h.kind === 'hellhound')
      ? priorHazards
      : [...priorHazards, HAZARD_DEFS.hellhound];
    next = { ...next, lastRace: { ...race, starvingHellhound: true, hazards: hellhoundHazards, hilarity: nextHilarity, interventions: [...race.interventions, {
      kind, targetKey, label, effectHint, speedDelta: 0, staminaDelta: 0, comedyDelta: 0, humiliationDelta: 0,
      ethicsDelta, suspicionDelta, outcomeText,
    }] }, ethicalScore: clamp(next.ethicalScore + ethicsDelta, -100, 100), imperialSuspicion: clamp((next.imperialSuspicion ?? 0) + suspicionDelta, 0, 100) };
    return { state: next, ok: true, message: outcomeText };
  } else if (kind === 'decapitate') {
    alive = false;
    ethicsDelta = -15; suspicionDelta = 6; comedyDelta = 25; humiliationDelta = 30;
    label = 'Decapitate ' + target.name; effectHint = 'Racer removed · +25 comedy · −15 Ethics';
    outcomeText = target.name + ' is decapitated on the track. The crowd screams, then laughs.';
    next = removeRacerEntity(next, target);
    next = recordDeed(next, 'execution', 'Publicly decapitated ' + target.name + ' at the Ludi Cursus.');
    addedEulogies = [eulogyFor(target.name, target.kind, campaign.cycle)];
  } else if (kind === 'familicide') {
    alive = false;
    ethicsDelta = -30; suspicionDelta = 12; comedyDelta = 20; humiliationDelta = 40;
    label = 'Public Familicide'; effectHint = 'All heirs removed · +40 humiliation · −30 Ethics';
    outcomeText = 'The house is publicly unmade. The crowd will speak of it for generations.';
    const doomed = [...next.dynasty.heirs];
    for (const heir of doomed) {
      next = consumeSentient(next, heir.id, 'heir', 'killed in a public familicide at the Ludi Cursus');
    }
    addedEulogies = doomed.map((heir) => eulogyFor(heir.name, 'heir', campaign.cycle));
    next = recordDeed(next, 'familicide', 'Committed public familicide at the Ludi Cursus.');
  }

  const intervention: RaceIntervention = {
    kind, targetKey: target.key, label, effectHint, speedDelta, staminaDelta, comedyDelta, humiliationDelta,
    ethicsDelta, suspicionDelta, outcomeText,
  };
  const entrants = race.entrants.map((e) => {
    if (e.key === target.key) {
      return {
        ...e,
        alive,
        speed: Math.round(clamp(e.speed + speedDelta, 1, 100)),
        stamina: Math.round(clamp(e.stamina + staminaDelta, 1, 100)),
        comedy: Math.round(clamp(e.comedy + comedyDelta, 0, 100)),
        humiliation: Math.round(clamp(e.humiliation + humiliationDelta, 0, 100)),
        hunger: kind === 'nourish' ? Math.round(clamp(e.hunger - 40, 0, 100)) : e.hunger,
        fatness: kind === 'nourish' ? Math.round(clamp(e.fatness + 10, 0, 100)) : e.fatness,
      };
    }
    // Public familicide removes the whole house from the track, not just the
    // targeted heir.
    if (kind === 'familicide' && e.kind === 'child') {
      return { ...e, alive: false };
    }
    return e;
  });
  const updatedRace: RaceEvent = {
    ...race,
    entrants,
    interventions: [...race.interventions, intervention],
    eulogies: addedEulogies.length > 0 ? [...(race.eulogies ?? []), ...addedEulogies] : race.eulogies,
    hilarity: nextHilarity,
  };

  next = {
    ...next,
    lastRace: updatedRace,
    ethicalScore: clamp(next.ethicalScore + ethicsDelta, -100, 100),
    imperialSuspicion: clamp((next.imperialSuspicion ?? 0) + suspicionDelta, 0, 100),
    markusBriefing: outcomeText,
  };
  return { state: next, ok: true, message: outcomeText };
}


function applyEntrantDelta(race: RaceEvent, targetKey: string, delta: Partial<Pick<RaceEntrant, 'speed' | 'stamina' | 'comedy' | 'humiliation' | 'hunger' | 'fatness'>>, alive?: boolean): RaceEvent {
  return {
    ...race,
    entrants: race.entrants.map((e) =>
      e.key === targetKey
        ? {
            ...e,
            alive: alive === undefined ? e.alive : alive,
            speed: Math.round(clamp(e.speed + (delta.speed ?? 0), 1, 100)),
            stamina: Math.round(clamp(e.stamina + (delta.stamina ?? 0), 1, 100)),
            comedy: Math.round(clamp(e.comedy + (delta.comedy ?? 0), 0, 100)),
            humiliation: Math.round(clamp(e.humiliation + (delta.humiliation ?? 0), 0, 100)),
            hunger: Math.round(clamp(e.hunger + (delta.hunger ?? 0), 0, 100)),
            fatness: Math.round(clamp(e.fatness + (delta.fatness ?? 0), 0, 100)),
          }
        : e
    ),
  };
}

function logIntervention(race: RaceEvent, intervention: RaceIntervention): RaceEvent {
  return { ...race, interventions: [...race.interventions, intervention] };
}

/** Place a side bet on any racer while the race is running. */
export function placeRaceBet(
  campaign: CampaignState,
  entrantKey: string,
  amount: number,
  betKind: RaceBetKind
): { state: CampaignState; ok: boolean; message: string } {
  const race = campaign.lastRace;
  if (!race || race.status !== 'running') return { state: campaign, ok: false, message: 'No running race to bet on.' };
  const target = race.entrants.find((e) => e.key === entrantKey);
  if (!target) return { state: campaign, ok: false, message: 'That racer is not on the track.' };
  if (target.alive === false) return { state: campaign, ok: false, message: 'That racer is already out of the race.' };
  const stake = clamp(Number.isFinite(amount) ? Math.floor(amount) : 10, 10, 500);
  if (!Number.isFinite(campaign.dinarii) || campaign.dinarii < stake) {
    return { state: campaign, ok: false, message: 'Not enough DA to place that bet.' };
  }
  const avgSpeed = race.entrants.reduce((sum, e) => sum + e.speed, 0) / race.entrants.length;
  const baseOdds = 2.2 - (target.speed - avgSpeed) / 60;
  let odds: number;
  if (betKind === 'win') odds = Math.max(1.3, baseOdds);
  else if (betKind === 'place') odds = Math.max(1.1, baseOdds * 0.62);
  else if (betKind === 'last_place') odds = Math.max(1.5, 3.4 - target.humiliation / 50 + target.comedy / 400);
  else if (betKind === 'first_casualty') odds = Math.max(1.6, 4.6 - (race.hazards?.length ?? 0) * 0.7);
  else odds = Math.max(1.2, 1.6 + target.comedy / 200);
  const bet: RaceBet = {
    // Bets are append-only; the index keeps ids unique without wall-clock time.
    id: 'bet_' + campaign.cycle + '_' + (race.bets?.length ?? 0) + '_' + entrantKey + '_' + betKind,
    entrantKey,
    amount: stake,
    odds: Math.round(odds * 100) / 100,
    kind: betKind,
    payout: Math.round(stake * odds),
  };
  return {
    state: {
      ...campaign,
      dinarii: campaign.dinarii - stake,
      lastRace: { ...race, bets: [...(race.bets ?? []), bet] },
      markusBriefing: 'Side bet placed on ' + target.name + ' (' + betKind + ' at ' + bet.odds + ':1, pays ' + bet.payout + ' DA).',
    },
    ok: true,
    message: 'Bet placed on ' + target.name + '.',
  };
}

const EULOGY_LINES = [
  'who once won the herb-garden prize',
  'who kept a pet finch and a clean ledger',
  'who was learning to play the lyre badly',
  'who always saved the last fig for a friend',
  'who wrote poetry no one read',
  'who repaired the neighbours\' roof without being asked',
];

function eulogyFor(name: string, kind: string, cycle: number): string {
  const line = EULOGY_LINES[(cycle + name.length * 7 + kind.length * 3) % EULOGY_LINES.length];
  return name + ', ' + line + '.';
}

function doseEffect(substance: string): { speed: number; stamina: number; comedy: number; humiliation: number; ethics: number; addiction: number } {
  if (substance === 'alcohol') return { speed: 8, stamina: -12, comedy: 10, humiliation: 5, ethics: -1, addiction: 0 };
  if (substance === 'soma') return { speed: 12, stamina: 8, comedy: 2, humiliation: 0, ethics: -3, addiction: 10 };
  if (substance === 'nectar') return { speed: 6, stamina: 4, comedy: 12, humiliation: 0, ethics: -2, addiction: 8 };
  return { speed: 16, stamina: -18, comedy: 6, humiliation: 0, ethics: -4, addiction: 14 };
}

/**
 * Wave 40 (43a R5) — the apothecary's roulette: overdose risk in percentage
 * points for the next dose. Non-finite inputs fall back to the base risk.
 */
export function cursusOverdoseRisk(
  substance: 'alcohol' | 'soma' | 'nectar' | 'dust',
  nextDose: number,
  withdrawal: number
): number {
  const base = substance === 'alcohol' ? 6 : substance === 'soma' ? 18 : substance === 'nectar' ? 12 : substance === 'dust' ? 30 : 6;
  if (!Number.isFinite(nextDose)) return base;
  const dose = Math.max(1, Math.floor(nextDose));
  const wd = Number.isFinite(withdrawal) ? Math.max(0, withdrawal) : 0;
  return base + (dose - 1) * 15 + wd * 0.1;
}

/** Dose a racer with alcohol or a performance-enhancing substance. */
export function doseRacer(
  campaign: CampaignState,
  targetKey: string,
  substance: 'alcohol' | 'soma' | 'nectar' | 'dust'
): { state: CampaignState; ok: boolean; message: string } {
  const race = campaign.lastRace;
  if (!race || race.status !== 'running') return { state: campaign, ok: false, message: 'No running race.' };
  const target = race.entrants.find((e) => e.key === targetKey);
  if (!target || target.alive === false) return { state: campaign, ok: false, message: 'That racer is not on the track.' };
  const baseEffect = doseEffect(substance);
  const doses = (target.doses ?? 0) + 1;
  const overdoseRisk =
    (substance === 'dust' ? 30 : substance === 'soma' ? 18 : substance === 'nectar' ? 12 : 6) +
    (doses - 1) * 15 +
    (target.withdrawal ?? 0) * 0.1;
  // Hash the full key: ids of equal length must not share an overdose roll.
  const overdoseRoll =
    roll01(campaign.cycle * 733 + hashString(targetKey) * 31 + doses * 17 + hashString(substance) * 7) * 100;
  const overdosed = overdoseRoll < overdoseRisk;
  const collapsed = overdosed && (doses >= 2 || target.stamina <= 20 || (target.withdrawal ?? 0) >= 50);
  const effect = collapsed
    ? { speed: 3, stamina: -40, comedy: 25, humiliation: 20, ethics: baseEffect.ethics - 2, addiction: baseEffect.addiction }
    : baseEffect;

  let next = campaign;
  const isCursusRace = Boolean(race.cursus);
  if (substance === 'alcohol') {
    const cost = 25;
    if (!Number.isFinite(next.dinarii) || next.dinarii < cost) {
      return { state: campaign, ok: false, message: 'Not enough DA for a round.' };
    }
    if (next.tavernState && (next.tavernState.stock ?? 0) < 1) return { state: campaign, ok: false, message: 'The tavern is dry.' };
    next = { ...next, dinarii: next.dinarii - cost };
    if (next.tavernState) {
      next = {
        ...next,
        tavernState: {
          ...next.tavernState,
          stock: Math.max(0, (next.tavernState.stock ?? 0) - 1),
          // 43a R6 — race-day thirst bump: one cup on the sand brings one more regular.
          regulars: isCursusRace
            ? clamp((next.tavernState.regulars ?? 0) + 1, 0, 200)
            : next.tavernState.regulars,
        },
      };
    }
  } else {
    const stock = next.viceState?.substances?.[substance]?.stock ?? 0;
    if (stock < 1) return { state: campaign, ok: false, message: 'No ' + substance + ' in the vice supply. Build a lab or buy stock.' };
    const substances = { ...(next.viceState?.substances ?? {}) } as Record<string, unknown>;
    const sub = (substances[substance] ?? {}) as Record<string, unknown>;
    substances[substance] = { ...sub, stock: Math.max(0, (Number(sub.stock) ?? 0) - 1) };
    next = { ...next, viceState: { ...(next.viceState ?? {}), substances } } as CampaignState;
    // 43a R7 — Championship vice heat tick (non-alcohol substances only).
    if (isCursusRace && next.viceState) {
      next = { ...next, viceState: { ...next.viceState, heat: clamp((next.viceState.heat ?? 0) + 1, 0, 100) } };
    }
  }

  // Apply household addiction so the dose is not a free lunch.
  if (target.kind === 'spouse' && next.spouseState) {
    next = { ...next, spouseState: { ...next.spouseState, alcoholism: substance === 'alcohol' ? clamp((next.spouseState.alcoholism ?? 0) + 8, 0, 100) : next.spouseState.alcoholism, drugAddiction: substance !== 'alcohol' ? clamp((next.spouseState.drugAddiction ?? 0) + effect.addiction, 0, 100) : next.spouseState.drugAddiction } };
  } else if (target.kind === 'child') {
    next = { ...next, dynasty: { ...next.dynasty, heirs: next.dynasty.heirs.map((h) => (h.id === target.id ? { ...h, drugAddiction: clamp((h.drugAddiction ?? 0) + effect.addiction, 0, 100), alcoholism: substance === 'alcohol' ? clamp((h.alcoholism ?? 0) + 8, 0, 100) : h.alcoholism } : h)) } };
  } else if (target.kind === 'slave') {
    next = { ...next, slaves: next.slaves.map((s) => (s.id === target.id ? { ...s, drugAddiction: clamp((s.drugAddiction ?? 0) + effect.addiction, 0, 100), health: clamp(s.health - 2, 0, 100) } : s)) };
  }

  const outcomeText = collapsed
    ? target.name + ' takes a hot dose, collapses frothing on the sand, and the crowd howls with laughter.'
    : overdosed
      ? target.name + ' takes a hot dose and staggers; the fix is visibly too strong.'
      : target.name + ' is dosed with ' + substance + '. The crowd smells the fix.';
  const intervention: RaceIntervention = {
    kind: substance === 'alcohol' ? 'dose_alcohol' : substance === 'soma' ? 'dose_soma' : substance === 'nectar' ? 'dose_nectar' : 'dose_dust',
    targetKey,
    label: (collapsed ? 'Overdose ' : 'Dose ') + target.name + ' with ' + substance,
    effectHint: (effect.speed >= 0 ? '+' + effect.speed : effect.speed) + ' speed · ' + (effect.stamina >= 0 ? '+' + effect.stamina : effect.stamina) + ' stamina' + (overdosed ? ' · overdose' : ''),
    speedDelta: effect.speed,
    staminaDelta: effect.stamina,
    comedyDelta: effect.comedy,
    humiliationDelta: effect.humiliation,
    ethicsDelta: effect.ethics,
    suspicionDelta: 0,
    outcomeText,
  };
  const dosedRace = applyEntrantDelta(race, targetKey, { speed: effect.speed, stamina: effect.stamina, comedy: effect.comedy, humiliation: effect.humiliation });
  const currentHilarity = typeof race.hilarity === 'number' && Number.isFinite(race.hilarity) ? race.hilarity : 0;
  const doseHilarity =
    cursusHilarityAct({
      kind: intervention.kind,
      priorKinds: race.interventions.map((i) => i.kind),
      houseStreak: getRaceRecord(campaign).streak ?? 0,
      condition: race.condition ?? 'clear',
    }) + cursusOverdoseHilarityBonus(overdosed, collapsed);
  const updatedRace = logIntervention(
    {
      ...dosedRace,
      hilarity: clamp(currentHilarity + doseHilarity, 0, CURSUS_HILARITY_CAP),
      entrants: dosedRace.entrants.map((e) =>
        e.key === targetKey ? { ...e, doses, alive: collapsed ? false : e.alive } : e
      ),
    },
    intervention
  );

  next = {
    ...next,
    lastRace: updatedRace,
    ethicalScore: clamp(next.ethicalScore + effect.ethics, -100, 100),
    markusBriefing: intervention.outcomeText,
  };
  return { state: next, ok: true, message: intervention.outcomeText };
}

/** Sabotage a rival with chemicals, alcohol or a comfort-district distraction. */
export function sabotageRacer(
  campaign: CampaignState,
  targetKey: string,
  method: 'chemical' | 'alcohol' | 'comfort'
): { state: CampaignState; ok: boolean; message: string } {
  const race = campaign.lastRace;
  if (!race || race.status !== 'running') return { state: campaign, ok: false, message: 'No running race.' };
  if (targetKey === race.playerKey) return { state: campaign, ok: false, message: 'Sabotage a rival, not your own racer.' };
  const target = race.entrants.find((e) => e.key === targetKey);
  if (!target || target.alive === false) return { state: campaign, ok: false, message: 'That rival is not on the track.' };

  const cost = method === 'comfort' ? 150 : 120;
  if (!Number.isFinite(campaign.dinarii) || campaign.dinarii < cost) {
    return { state: campaign, ok: false, message: 'Sabotage costs ' + cost + ' DA.' };
  }
  if (method === 'comfort' && !(campaign.viceState?.comfortDistrict || (campaign.viceState?.dealers ?? 0) > 0)) {
    return { state: campaign, ok: false, message: 'The comfort district is closed under this Imperator.' };
  }

  let speedDelta: number;
  let staminaDelta: number;
  let comedyDelta: number;
  let humiliationDelta: number;
  let ethicsDelta: number;
  let suspicionDelta: number;
  let outcomeText: string;
  if (method === 'chemical') {
    speedDelta = -14; staminaDelta = -18; comedyDelta = 6; humiliationDelta = 5; ethicsDelta = -5; suspicionDelta = 3;
    outcomeText = target.name + ' inhales a doctored water bucket. Legs turn to lead.';
  } else if (method === 'alcohol') {
    speedDelta = -8; staminaDelta = -10; comedyDelta = 14; humiliationDelta = 12; ethicsDelta = -2; suspicionDelta = 1;
    outcomeText = target.name + ' is plied with strong drink until the race blurs.';
  } else {
    speedDelta = -10; staminaDelta = -12; comedyDelta = 10; humiliationDelta = 18; ethicsDelta = -3; suspicionDelta = 2;
    outcomeText = target.name + ' is kept up all night by the comfort district. They limp to the start.';
  }

  let next: CampaignState = { ...campaign, dinarii: campaign.dinarii - cost };
  // 43a R7 — Championship vice heat tick for an accepted sabotage.
  if (race.cursus && next.viceState) {
    next = { ...next, viceState: { ...next.viceState, heat: clamp((next.viceState.heat ?? 0) + 1, 0, 100) } };
  }
  if (target.kind === 'slave') {
    next = { ...next, slaves: next.slaves.map((s) => (s.id === target.id ? { ...s, health: clamp(s.health - 8, 0, 100) } : s)) };
  } else if (target.kind === 'spouse' && next.spouseState) {
    next = { ...next, spouseState: { ...next.spouseState, alcoholism: method === 'alcohol' ? clamp((next.spouseState.alcoholism ?? 0) + 10, 0, 100) : next.spouseState.alcoholism } };
  }

  const intervention: RaceIntervention = {
    kind: method === 'chemical' ? 'sabotage_chemical' : method === 'alcohol' ? 'sabotage_alcohol' : 'sabotage_comfort',
    targetKey,
    label: 'Sabotage ' + target.name + ' (' + method + ')',
    effectHint: speedDelta + ' speed · ' + staminaDelta + ' stamina · +' + humiliationDelta + ' humiliation',
    speedDelta, staminaDelta, comedyDelta, humiliationDelta, ethicsDelta, suspicionDelta, outcomeText,
  };
  const sabotageHilarity = cursusHilarityAct({
    kind: intervention.kind,
    priorKinds: race.interventions.map((i) => i.kind),
    houseStreak: getRaceRecord(campaign).streak ?? 0,
    condition: race.condition ?? 'clear',
  });
  const currentHilarity = typeof race.hilarity === 'number' && Number.isFinite(race.hilarity) ? race.hilarity : 0;
  const updatedRace = logIntervention(
    {
      ...applyEntrantDelta(race, targetKey, { speed: speedDelta, stamina: staminaDelta, comedy: comedyDelta, humiliation: humiliationDelta }),
      hilarity: clamp(currentHilarity + sabotageHilarity, 0, CURSUS_HILARITY_CAP),
    },
    intervention
  );

  next = {
    ...next,
    lastRace: updatedRace,
    ethicalScore: clamp(next.ethicalScore + ethicsDelta, -100, 100),
    imperialSuspicion: clamp((next.imperialSuspicion ?? 0) + suspicionDelta, 0, 100),
    markusBriefing: outcomeText,
  };
  return { state: next, ok: true, message: outcomeText };
}

/** Loose a hazard onto the track: a beast, a spouse, ravens or cannibals. */
export function unleashHazard(
  campaign: CampaignState,
  hazardKind: RaceHazardKind,
  targetKey?: string
): { state: CampaignState; ok: boolean; message: string } {
  const race = campaign.lastRace;
  if (!race || race.status !== 'running') return { state: campaign, ok: false, message: 'No running race.' };
  const hazard = Object.prototype.hasOwnProperty.call(HAZARD_DEFS, hazardKind)
    ? HAZARD_DEFS[hazardKind]
    : undefined;
  if (!hazard) return { state: campaign, ok: false, message: 'Unknown hazard.' };
  if ((race.hazards ?? []).some((h) => h.kind === hazardKind)) {
    return { state: campaign, ok: false, message: hazard.name + ' is already on the track.' };
  }
  const cost = raceHazardCost(hazardKind, (race.hazards ?? []).length);
  if (!Number.isFinite(campaign.dinarii) || campaign.dinarii < cost) {
    return { state: campaign, ok: false, message: 'Loosing the ' + hazard.name + ' costs ' + cost + ' DA (you have ' + campaign.dinarii + ').' };
  }
  const intervention: RaceIntervention = {
    kind: 'unleash_beast',
    targetKey: targetKey ?? race.playerKey,
    label: 'Unleash ' + hazard.name,
    effectHint: 'Cost ' + cost + ' DA · All racers +' + hazard.fearBonus + ' fear-speed · ' + hazard.target + ' targeted · ' + hazard.ethics + ' Ethics',
    speedDelta: 0,
    staminaDelta: 0,
    comedyDelta: hazard.comedy,
    humiliationDelta: hazard.humiliation,
    ethicsDelta: hazard.ethics,
    suspicionDelta: hazard.suspicion,
    outcomeText: hazard.description,
  };
  const priorKinds = race.interventions.map((i) => i.kind);
  const priorSameHazard = (race.hazards ?? []).filter((h) => h.kind === hazardKind).length;
  const hilarityGain = cursusHilarityAct({
    kind: 'unleash_beast',
    hazardKind,
    priorKinds,
    priorSameHazard,
    houseStreak: getRaceRecord(campaign).streak ?? 0,
    condition: race.condition ?? 'clear',
  });
  const currentHilarity = typeof race.hilarity === 'number' && Number.isFinite(race.hilarity) ? race.hilarity : 0;
  return {
    state: {
      ...campaign,
      lastRace: {
        ...race,
        hazards: [...(race.hazards ?? []), hazard],
        starvingHellhound: race.starvingHellhound || hazardKind === 'hellhound',
        interventions: [...race.interventions, intervention],
        hilarity: clamp(currentHilarity + hilarityGain, 0, CURSUS_HILARITY_CAP),
      },
      dinarii: campaign.dinarii - cost,
      ethicalScore: clamp(campaign.ethicalScore + hazard.ethics, -100, 100),
      imperialSuspicion: clamp((campaign.imperialSuspicion ?? 0) + hazard.suspicion, 0, 100),
      markusBriefing: hazard.description,
    },
    ok: true,
    message: hazard.description,
  };
}

const PLACEMENT_POINTS = [100, 70, 50, 30, 10];

export function resolveRace(campaign: CampaignState): { state: CampaignState; ok: boolean; message: string } {
  const race = campaign.lastRace;
  if (!race || race.status === 'resolved') return { state: campaign, ok: false, message: 'No race to resolve.' };
  // An empty-roster or fabricated race has no field to settle: never pay a
  // consolation purse for a card with no entrants or without the player.
  if (
    !Array.isArray(race.entrants) ||
    race.entrants.length === 0 ||
    !race.entrants.some((e) => e && e.key === race.playerKey)
  ) {
    return { state: campaign, ok: false, message: 'No race to resolve.' };
  }

  // Work on a private copy: hazard deaths must never mutate the caller's race
  // state (resolveRace is deterministic and may be previewed twice).
  const entrants = race.entrants.map((e) => ({ ...e }));
  // The Stewards' Inquiry — the tote prices a race left to run itself. Once the
  // sovereign lays a hand on the track (any recorded intervention: aid, cruelty,
  // dose, sabotage or a bought hazard) the stewards void the book at settlement:
  // every side ticket is refunded with no winnings, and the opening wager is
  // returned instead of being doubled into the prize.
  const bookVoided = (race.interventions ?? []).length > 0;
  const alive = entrants.filter((e) => e.alive !== false);
  const scores = new Map<string, number>();
  const chewed = new Map<string, number>();
  const hazardComedy = new Map<string, number>();
  const hazardHumiliation = new Map<string, number>();
  // Only hazards (the race simulation itself) count as a "first casualty".
  // Racers removed by player interventions (decapitate/familicide/overdose) are
  // excluded so a side bet cannot be won by self-decapitating the target.
  const casualtyOrder: string[] = [];
  for (const e of alive) {
    scores.set(e.key, 0);
    chewed.set(e.key, 0);
  }
  const hazards = race.hazards ?? (race.starvingHellhound ? [HAZARD_DEFS.hellhound] : []);
  const hazardFear = hazards.reduce((sum, h) => sum + h.fearBonus, 0);
  const dosedKeys = new Set(race.interventions.filter((i) => i.kind.startsWith('dose_')).map((i) => i.targetKey));
  const condition = race.condition ?? 'clear';

  for (let segment = 1; segment <= SEGMENTS; segment += 1) {
    const liveScores = alive
      .filter((e) => e.alive !== false)
      .map((e) => scores.get(e.key) ?? 0);
    const leaderBefore = liveScores.length > 0 ? Math.max(...liveScores) : 0;
    for (const e of alive) {
      if (e.alive === false) continue;
      const hungerBoost = (e.hunger / 100) * 20 * (segment <= 4 ? 1 : 0.15);
      const fatPenalty = e.fatness * 0.2 + (segment > 7 ? e.fatness * 0.1 : 0);
      const fatigue = segment > 6 ? (100 - e.stamina) * 0.18 : 0;
      const catchUp = segment >= 6 ? clamp((leaderBefore - (scores.get(e.key) ?? 0)) * 0.12, 0, 12) : 0;
      const withdrawalFatigue = segment > 6 && !dosedKeys.has(e.key) ? (e.withdrawal ?? 0) * 0.12 : 0;
      const mudPenalty = condition === 'mud' ? e.fatness * 0.12 + (e.kind === 'beast' || e.kind === 'hybrid' ? 2 : 0) : 0;
      const heatFatigue = condition === 'heat' && segment > 5 ? 4 : 0;
      const nightBonus =
        condition === 'night'
          ? e.kind === 'beast' || e.kind === 'hybrid'
            ? 2
            : e.spectacleTags.includes('fearful')
              ? 4
              : 0
          : 0;
      const noise = roll01(campaign.cycle * 313 + segment * 37 + hashString(e.key) * 11) * 8;
      const step = Math.max(
        1,
        e.speed * 0.12 + noise + hungerBoost + hazardFear - fatPenalty - fatigue - withdrawalFatigue + catchUp - mudPenalty - heatFatigue + nightBonus
      );
      scores.set(e.key, (scores.get(e.key) ?? 0) + step);
    }
    for (const hazard of hazards) {
      // Dead racers are no longer on the track: re-target only the living.
      const liveNow = entrants.filter((e) => e.alive !== false);
      if (liveNow.length <= 1) break;
      let target = liveNow[0];
      if (hazard.target === 'spouse') {
        target = liveNow.find((e) => e.kind === 'spouse') ?? liveNow.find((e) => e.key === race.playerKey) ?? liveNow[0];
      } else if (hazard.target === 'leader') {
        for (const e of liveNow) if ((scores.get(e.key) ?? 0) > (scores.get(target.key) ?? 0)) target = e;
      } else if (hazard.target === 'player') {
        target = liveNow.find((e) => e.key === race.playerKey) ?? liveNow[0];
      } else {
        for (const e of liveNow) if ((scores.get(e.key) ?? 0) < (scores.get(target.key) ?? 0)) target = e;
      }
      const bites = (chewed.get(target.key) ?? 0) + 1;
      chewed.set(target.key, bites);
      scores.set(target.key, (scores.get(target.key) ?? 0) - hazard.penalty);
      hazardComedy.set(target.key, (hazardComedy.get(target.key) ?? 0) + hazard.comedy);
      hazardHumiliation.set(target.key, (hazardHumiliation.get(target.key) ?? 0) + hazard.humiliation);
      if (hazard.killsAt < 99 && bites >= hazard.killsAt) {
        target.alive = false;
        casualtyOrder.push(target.key);
      }
    }
  }

  const ranked = [...entrants].sort((a, b) => {
    const aAlive = a.alive !== false ? 1 : 0;
    const bAlive = b.alive !== false ? 1 : 0;
    if (aAlive !== bAlive) return bAlive - aAlive;
    const diff = (scores.get(b.key) ?? 0) - (scores.get(a.key) ?? 0);
    if (Math.abs(diff) > 0.0001) return diff;
    return a.key.localeCompare(b.key);
  });
  const finish = ranked.map((e) => e.key);
  const playerPlace = finish.indexOf(race.playerKey);
  const playerEntrant = entrants.find((e) => e.key === race.playerKey);
  // A racer dragged off the sand cannot be declared winner, even if every rival
  // is also down (the dead fall to the bottom of the ranking).
  const playerWon = playerPlace === 0 && playerEntrant?.alive !== false;
  const winnerKey = ranked.find((e) => e.alive !== false)?.key ?? null;
  const placedKeys = ranked
    .filter((e) => e.alive !== false)
    .slice(0, 3)
    .map((e) => e.key);
  const deadCount = entrants.filter((e) => e.alive === false).length;
  const crueltyCount = race.interventions.filter((i) => i.kind === 'decapitate' || i.kind === 'familicide').length;
  const mercyCount = race.interventions.filter((i) => i.kind === 'nourish' || i.kind === 'motivate' || i.kind === 'aid').length;
  const hazardComedyTotal = [...hazardComedy.values()].reduce((sum, v) => sum + v, 0);
  const hazardHumiliationTotal = [...hazardHumiliation.values()].reduce((sum, v) => sum + v, 0);
  const comedy = entrants.reduce((sum, e) => sum + e.comedy, 0) + hazardComedyTotal;
  const humiliation = entrants.reduce((sum, e) => sum + e.humiliation, 0) + hazardHumiliationTotal;
  const finalHilarity = cursusHilarityFinal(
    typeof race.hilarity === 'number' ? race.hilarity : 0,
    comedy,
    humiliation
  );
  const hazardBonus = hazards.length * 10 + (hazards.some((h) => h.kind === 'hellhound') ? 10 : 0);
  const spectacle = clamp(
    20 + Math.round(comedy / 3) + Math.round(humiliation / 3) + hazardBonus + deadCount * 20 + crueltyCount * 10,
    0,
    100
  );

  const mood = getImperatorMood(campaign.imperatorWickedness ?? 0);
  let imperatorScore = (PLACEMENT_POINTS[playerPlace] ?? 10) + Math.round(spectacle * 0.5);
  // 43a R2 — the throne's ledger, shared with the HUD projection.
  imperatorScore += cursusThroneLedger({
    mood,
    crueltyCount,
    mercyCount,
    hazardBonus,
    humiliation,
    playerWon,
  }).delta;
  imperatorScore = clamp(Math.round(imperatorScore), 0, 200);

  const imperatorReaction =
    mood === 'sadistic'
      ? crueltyCount > 0 || race.starvingHellhound
        ? 'The Imperator is delighted. “Now that is a race — blood, fear and a punchline.”'
        : 'The Imperator is bored. “Where was the cruelty? The mob came for a nightmare, not a footrace.”'
      : mood === 'benevolent'
        ? crueltyCount > 0
          ? 'The Imperator is disgusted. “You turned a race into a butchery.”'
          : 'The Imperator approves. “A hard race, cleanly run. The crowd may cheer without shame.”'
        : playerWon
          ? 'The Imperator nods. “A profitable victory. The bookmakers will remember it.”'
          : 'The Imperator shrugs. “A race is a ledger. Yours did not balance.”';

  const record = getRaceRecord(campaign);
  const boredom = record.crowdBoredom ?? 0;
  const streak = record.streak ?? 0;
  const boredomPenalty = 1 - Math.min(0.3, boredom * 0.05);
  const streakBonus = playerWon ? Math.min(0.25, streak * 0.05) : 0;
  // Only a win earns the purse and placement bonus; a losing finish is capped
  // below the entry fee so a race can never be a guaranteed payout.
  const favorTier = arenaFavorTier(campaign.imperatorArenaFavor);
  const favorMultiplier = arenaFavorPrizeMultiplier(campaign.imperatorArenaFavor ?? 0);
  const favorNote =
    playerWon && favorTier !== 0
      ? `The Imperator’s favour ${favorTier > 0 ? 'lifts' : 'dims'} the purse by ${Math.abs(favorTier) * 5}%.`
      : '';
  const prize = playerWon
    ? Math.round(
        (race.purse + 250 + Math.round(spectacle * 2) + (bookVoided ? 0 : race.wager * 2)) *
          boredomPenalty *
          (1 + streakBonus) *
          favorMultiplier
      )
    : Math.min(Math.round(spectacle * 2), ENTRY_FEE - 1);
  const wagerRefund = bookVoided && Number.isFinite(race.wager) ? Math.max(0, race.wager) : 0;
  const nextBoredom = spectacle < 40 ? Math.min(100, boredom + 1) : spectacle >= 70 ? 0 : boredom;
  const nextStreak = playerWon ? streak + 1 : 0;
  const raceRecord: RaceRecord = {
    racesHeld: record.racesHeld + 1,
    racesWon: record.racesWon + (playerWon ? 1 : 0),
    spectacleHigh: Math.max(record.spectacleHigh, spectacle),
    crowdFervor: clamp(record.crowdFervor + Math.round(spectacle / 8), 0, 100),
    humiliations: record.humiliations + race.interventions.filter((i) => i.kind === 'humiliate').length,
    familicides: record.familicides + (race.interventions.some((i) => i.kind === 'familicide') ? 1 : 0),
    streak: nextStreak,
    crowdBoredom: nextBoredom,
  };

  const mostHumiliatedKey = [...entrants].sort(
    (a, b) => b.humiliation + b.comedy / 2 - (a.humiliation + a.comedy / 2)
  )[0]?.key;
  const firstCasualtyKey = casualtyOrder[0] ?? null;
  const funniestEntrant = [...entrants].sort((a, b) => b.comedy - a.comedy)[0] ?? null;
  const mostHumiliatedEntrant = entrants.find((e) => e.key === mostHumiliatedKey) ?? null;
  const firstCasualtyEntrant = firstCasualtyKey ? entrants.find((e) => e.key === firstCasualtyKey) ?? null : null;
  const awards = {
    mostHumiliatedKey: mostHumiliatedKey ?? race.playerKey,
    mostHumiliatedName: mostHumiliatedEntrant?.name ?? 'Unknown',
    firstCasualtyKey,
    firstCasualtyName: firstCasualtyEntrant?.name ?? null,
    funniestKey: funniestEntrant?.key ?? race.playerKey,
    funniestName: funniestEntrant?.name ?? 'Unknown',
  };
  const nextRaceCareers: Record<string, RaceCareer> = { ...(campaign.raceCareers ?? {}) };
  for (const e of entrants) {
    if (e.key.startsWith('rival:')) continue;
    const prev = nextRaceCareers[e.key];
    const won = e.key === finish[0];
    const currentStreak = won ? (prev?.currentStreak ?? 0) + 1 : 0;
    const nextCareer: RaceCareer = {
      key: e.key,
      name: e.name,
      kind: e.kind,
      races: (prev?.races ?? 0) + 1,
      wins: (prev?.wins ?? 0) + (won ? 1 : 0),
      currentStreak,
      bestStreak: Math.max(prev?.bestStreak ?? 0, currentStreak),
      lastRaceCycle: campaign.cycle,
      cursusTitles: Math.max(0, Math.floor(prev?.cursusTitles ?? 0)),
    };
    nextCareer.byname = raceBynameFor(nextCareer);
    nextRaceCareers[e.key] = nextCareer;
  }
  const winnerByname = nextRaceCareers[finish[0]]?.byname;
  // Stewards' Inquiry: when `bookVoided`, every side ticket is refunded with no
  // winnings instead of being settled against the manipulated finish.
  const bets = (race.bets ?? []).map((bet) => {
    if (bookVoided) {
      // Void: the stake comes back, the winnings do not exist.
      const stake = Number.isFinite(bet.amount) ? Math.max(0, Math.round(bet.amount)) : 0;
      return { ...bet, won: false, payout: stake };
    }
    const target = entrants.find((e) => e.key === bet.entrantKey);
    const won =
      bet.kind === 'win'
        ? winnerKey === bet.entrantKey
        : bet.kind === 'place'
          ? placedKeys.includes(bet.entrantKey)
          : bet.kind === 'last_place'
            ? mostHumiliatedKey === bet.entrantKey
            : bet.kind === 'first_casualty'
              ? firstCasualtyKey === bet.entrantKey
              : (target?.humiliation ?? 0) >= 40;
    return { ...bet, won, payout: won ? Math.round(bet.amount * bet.odds) : 0 };
  });
  const betPayout = bets.reduce((sum, b) => sum + b.payout, 0);

  const champBefore = getCursusChampionship(campaign);
  const roundCursor = race.cursus;
  const champRound: CursusRoundNumber | null =
    roundCursor && (roundCursor.round === 1 || roundCursor.round === 2 || roundCursor.round === 3)
      ? (roundCursor.round as CursusRoundNumber)
      : null;
  const isChampionshipSettlement =
    champBefore.phase === 'active' &&
    Boolean(roundCursor) &&
    champRound !== null &&
    roundCursor!.series === champBefore.series &&
    champRound === champBefore.round;

  let nextChampionship: CursusChampionship = champBefore;
  let finalRaceCareers: Record<string, RaceCareer> = nextRaceCareers;
  let placementPurse = 0;
  let dividend = 0;
  let seriesAwardTotal = 0;
  let championshipNote = '';
  const booMood: 'benevolent' | 'pragmatic' | 'sadistic' = race.imperatorMood ?? mood;

  if (isChampionshipSettlement && roundCursor && champRound) {
    const round = champRound;
    const working = copyChampionshipForWrite(champBefore);
    const placeOf = (key: string): number => {
      const ent = entrants.find((e) => e.key === key);
      if (!ent || ent.alive === false) return 0;
      const idx = finish.indexOf(key);
      return idx >= 0 ? idx + 1 : 0;
    };
    const upsertRow = (key: string, name: string): CursusStanding => {
      let row = working.standings.find((s) => s.key === key);
      if (!row) {
        row = { key, name, house: !key.startsWith('rival:'), finishes: [0, 0, 0] };
        if (working.standings.length >= CURSUS_STANDING_CAP) working.standings.pop();
        working.standings.push(row);
      }
      if (!Array.isArray(row.finishes) || row.finishes.length < 3) {
        const old = Array.isArray(row.finishes) ? row.finishes : [];
        row.finishes = [0, 1, 2].map((i) => (typeof old[i] === 'number' && Number.isFinite(old[i]) ? old[i] : 0));
      }
      return row;
    };

    // 1. Every entrant in the round gets finishes[round - 1] written.
    const entryPlaces = new Map<string, number>();
    for (const ent of entrants) {
      const place = placeOf(ent.key);
      entryPlaces.set(ent.key, place);
      const row = upsertRow(ent.key, ent.name);
      row.finishes[round - 1] = place;
    }

    // 2. Final hilarity / dividend / house place / momentum (with R1 boo penalty).
    const housePlace = entryPlaces.get(champBefore.championKey) ?? 0;
    dividend = cursusHilarityDividend(finalHilarity);
    const pointsAwarded = cursusPointsForPlace(housePlace);
    placementPurse = housePlace >= 1 ? cursusPlacementPurse(round, housePlace) : 0;
    const momentumBefore = champBefore.momentum;
    const boo = cursusSoftnessBoos(race.interventions, race.imperatorMood ?? mood);
    const swing = cursusPlacementSwing(housePlace);
    const momentumAfter = clamp(momentumBefore + Math.round(finalHilarity / 10) + swing - boo.penalty, 0, 100);
    working.momentum = momentumAfter;
    const series = champBefore.series;
    const baseResult = {
      series,
      cycle: campaign.cycle,
      raceId: race.id,
      condition: race.condition ?? 'clear',
      housePlace,
      pointsAwarded,
      placementPurse,
      hilarity: finalHilarity,
      dividend,
      momentumBefore,
      momentumAfter,
    };

    if (round < 3) {
      // 3. Replace dead active rivals from the reserve queue (round 3 needs none).
      const nextActive: string[] = [];
      for (const rivalKey of working.activeRivalKeys) {
        const ent = entrants.find((e) => e.key === rivalKey);
        const dead = Boolean(ent && ent.alive === false);
        if (!dead) {
          nextActive.push(rivalKey);
          continue;
        }
        if (working.reserveKeys.length > 0) {
          const replacement = working.reserveKeys.shift() as string;
          nextActive.push(replacement);
          if (!working.standings.some((s) => s.key === replacement)) {
            if (working.standings.length >= CURSUS_STANDING_CAP) working.standings.pop();
            working.standings.push(rivalStanding(replacement));
          }
        }
        // else: corrupt save with no reserve left — drop the dead key.
      }
      working.activeRivalKeys = nextActive;
      working.round = (round + 1) as CursusRoundNumber;
      const lastResult: CursusRoundResult = { kind: 'round', round, ...baseResult };
      working.lastResult = lastResult;
      nextChampionship = working;
    } else {
      // 4. Round 3 — rank the board, apply no-contest, crown and reset to idle.
      const ranked = rankCursusStandings(working.standings).slice(0, CURSUS_STANDING_CAP);
      const anyPoints = ranked.some((r) => r.points > 0);
      const top = anyPoints ? ranked[0] : null;
      const championKey = top ? top.key : null;
      const championName = top ? top.name : null;
      const houseChampion = Boolean(top && top.house);
      const houseTrophy = houseChampion;
      const seriesAwards: Array<{ rank: number; key: string; name: string; amount: number }> = [];
      if (top) {
        for (const row of ranked.slice(0, 3)) {
          if (!row.house) continue;
          const amount = CURSUS_FINAL_AWARDS[row.rank - 1] ?? 0;
          if (amount > 0) seriesAwards.push({ rank: row.rank, key: row.key, name: row.name, amount });
        }
      }
      seriesAwardTotal = seriesAwards.reduce((sum, a) => sum + a.amount, 0);
      let houseTitles = working.houseTitles;
      let careersFinal = nextRaceCareers;
      if (top && houseChampion) {
        houseTitles += 1;
        const prev = careersFinal[top.key];
        const kindFromKey = (key: string): RaceEntrantKind => {
          const prefix = key.split(':')[0];
          if (prefix === 'beast' || prefix === 'hybrid' || prefix === 'child' || prefix === 'spouse' || prefix === 'slave') {
            return prefix;
          }
          return 'beast';
        };
        const baseCareer: RaceCareer = prev ?? {
          key: top.key,
          name: top.name,
          kind: kindFromKey(top.key),
          races: 0,
          wins: 0,
          currentStreak: 0,
          bestStreak: 0,
          lastRaceCycle: campaign.cycle,
        };
        careersFinal = {
          ...careersFinal,
          [top.key]: { ...baseCareer, cursusTitles: Math.max(0, Math.floor(baseCareer.cursusTitles ?? 0)) + 1 },
        };
      }
      finalRaceCareers = careersFinal;
      const honour: CursusHonour = {
        series,
        cycle: campaign.cycle,
        championKey,
        championName: championName ?? '',
        house: houseChampion,
        points: top ? top.points : 0,
        momentum: momentumAfter,
      };
      const honours = [honour, ...working.honours].slice(0, CURSUS_HONOUR_CAP);
      const lastResult: CursusRoundResult = {
        kind: 'final',
        round,
        ...baseResult,
        standings: ranked,
        championKey,
        championName,
        houseChampion,
        houseTrophy,
        seriesAwards,
        seriesAwardTotal,
      };
      const idle = cursusIdleChampionship();
      nextChampionship = {
        ...idle,
        series,
        houseTitles,
        honours,
        lastResult,
      };
      if (!top) {
        championshipNote += ' The Cursus Championship ends without a champion.';
      } else if (houseChampion) {
        championshipNote +=
          ' The Golden Cursus is yours: ' + top.name + ' is Cursus Champion, Series ' + series + ', with ' + top.points +
          ' points (+' + seriesAwardTotal + ' DA).';
      } else {
        championshipNote +=
          ' ' + top.name + ' is Cursus Champion, Series ' + series + ', with ' + top.points +
          ' points; the laurel leaves the house.';
      }
    }

    championshipNote =
      ' Cursus Championship, Round ' + round + ' of 3: ' + champBefore.championName + ' places ' +
      cursusPlaceLabel(housePlace) + ' for ' + pointsAwarded + ' points. Hilarity ' + finalHilarity + ' (+' +
      dividend + ' DA), round purse +' + placementPurse + ' DA. Momentum ' + momentumBefore + ' → ' + momentumAfter + '.' +
      championshipNote;

    // 43a R1/R9 — the boo sentence rides the briefing (Championship settlement only).
    if (boo.penalty > 0) {
      championshipNote +=
        ' The mob booed your tenderness ' + boo.count + '× (Momentum −' + boo.penalty + ').';
    } else if (booMood === 'benevolent' && boo.count > 0) {
      championshipNote +=
        ' The mob booed ' + boo.count + '×, but the Imperator’s glare waived the price.';
    }
  }

  const existingEulogies = race.eulogies ?? [];
  const hazardDeaths = entrants.filter(
    (e) => e.alive === false && !existingEulogies.some((line) => line.startsWith(e.name + ','))
  );
  // Iteration 4 (RF-3): a hazard death removes the house racer from the roster
  // just as a decapitation does. Foreign rivals are skipped by removeRacerEntity.
  let settledRoster: CampaignState = campaign;
  for (const hazardDead of hazardDeaths) {
    settledRoster = removeRacerEntity(settledRoster, hazardDead, 'killed by a hazard at the Ludi Cursus');
  }
  const eulogies = [...existingEulogies, ...hazardDeaths.map((e) => eulogyFor(e.name, e.kind, campaign.cycle))];
  const resolved: RaceEvent = {
    ...race,
    status: 'resolved',
    progress: 100,
    entrants,
    finish,
    spectacle,
    prizePaid: prize,
    imperatorScore,
    imperatorReaction,
    bets,
    awards,
    winnerByname,
    eulogies: eulogies.length > 0 ? eulogies : undefined,
    hilarity: finalHilarity,
  };
  const playerName = playerEntrant?.name ?? 'Your racer';
  const betNote = bookVoided
    ? betPayout > 0
      ? ' The stewards void the side book; ' + betPayout + ' DA in ticket stakes returned.'
      : ''
    : betPayout > 0
      ? ' Bets paid ' + betPayout + ' DA.'
      : '';
  const wagerNote =
    bookVoided && wagerRefund > 0 ? ' The opening wager of ' + wagerRefund + ' DA is returned.' : '';
  const boredomNote = nextBoredom >= 5 ? ' The mob is growing bored of safe races; give them a worse nightmare.' : '';

  return {
    state: {
      ...settledRoster,
      dinarii: campaign.dinarii + prize + betPayout + wagerRefund + placementPurse + dividend + seriesAwardTotal,
      lastRace: resolved,
      raceCareers: finalRaceCareers,
      ...(isChampionshipSettlement ? { cursusChampionship: nextChampionship } : {}),
      imperatorArenaFavor: clamp((campaign.imperatorArenaFavor ?? 0) + Math.round(imperatorScore / 10), -100, 200),
      raceRecord,
      markusBriefing:
        (playerWon
          ? 'Victory in the Ludi Cursus! ' + playerName + ' takes the finish (+' + prize + ' DA, spectacle ' + spectacle + ').' + betNote + wagerNote + boredomNote + (favorNote ? ' ' + favorNote : '') + ' ' + imperatorReaction
          : 'The Ludi Cursus ends in defeat. ' + playerName + ' placed ' + (playerPlace + 1) + ' (+' + prize + ' DA).' + betNote + wagerNote + boredomNote + ' ' + imperatorReaction) +
        championshipNote,
    },
    ok: true,
    message: playerWon ? 'Race won.' + (favorNote ? ' ' + favorNote : '') : 'Race lost.',
  };
}
