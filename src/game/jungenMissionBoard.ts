/**
 * Wave 113 — The Atlantis Jungen: the mission board, a Junge's work.
 *
 * This ledger belongs to the Atlantis Jungen alone; the Atlantis Mädchen keep
 * their own. A Junge's mission is never one hand on one throat. Each petition on the
 * board names several targets (2–4), and the player chooses a method for each
 * target: talk (Zersetzung), extort, intimidate, hire actors, or destroy
 * character. The petition is settled target by target, with a seeded roll per
 * target and method — never Math.random, never the clock.
 *
 *   - **Who asks.** The authorities' official errands, the authorities'
 *     private errands (the petitioner's name never touches the board), council
 *     rivals, and neighbour disputes. Every board carries one of each class.
 *   - **Patronage, first come first served.** The board serves in order of the
 *     purse and the perks: reward.dinarii + favour×FAVOUR_WEIGHT +
 *     (silence + perk)×weight. Only the leading petition can be answered; a
 *     lower bid is refused until the house sweetens it (`outbidJungenMission`).
 *   - **Rewards are not denarii alone.** Favour is booked to the patron's
 *     existing `relationship.owedFavors` when a living patron agent exists —
 *     a patronless petition prints no favour rather than parking a phantom
 *     on the fallback ledger; silence rubs heat off the deed;
 *     perks are named benefits kept on the board and outlast the cycle, and
 *     every one of them now has a reader (blind_eye rubs heat off an
 *     answered petition, keep_post cheapens jumping the queue, indulgence
 *     pays charity into the purse when the board is redrawn). Heat is no
 *     longer a dead number: it shaves every method's chance and locks the
 *     board at JUNGEN_MISSION_HEAT_LOCK until the cycle's rest cools it.
 *   - **Effects feed the existing ledgers, never a parallel currency.**
 *     darkness goes through `addJungenDarkness`, heat through `jungen.heat`
 *     (0–100), city belief through `addPropagandaBelief`, notoriety through
 *     `recordDeed`, and a council-rival mission lowers the named rival
 *     faction's `influence`. Per-target belief erosion is recorded on the
 *     target's resolve (0 = broken) and in the outcome.
 *
 * The board lives on `heir.jungen.missionBoard` (optional on every save). It
 * is redrawn deterministically each cycle; resolutions reset with the cycle
 * while perks carry over. The roster is only ever
 * read: generation is pure and the input campaign is never mutated.
 */
import { hashUnit } from './madchenKeeper';
import { addJungenDarkness, heirJungenDarkness, isGraduatedJunge } from './jungenEngine';
import { addPropagandaBelief } from './propagandaEngine';
import { recordDeed } from './deedsEngine';
import type {
  AutonomousAgent,
  CampaignState,
  DeedKind,
  DynastyHeir,
  JungenMissionBoardRecord,
  JungenMissionMethod,
  JungenMissionOffer,
  JungenMissionPatronClass,
  JungenMissionPerkId,
  JungenMissionResolutionRecord,
  JungenMissionResult,
  JungenMissionReward,
  JungenMissionTarget,
  JungenMissionTargetOutcome,
  JungenOperationRecord,
  PropagandaBelief,
  RivalFaction,
} from './types';

/** One petition per patron class on every board. */
export const JUNGEN_MISSION_BOARD_OFFERS = 4;
/** Targets per petition (inclusive). */
export const JUNGEN_MISSION_TARGET_MIN = 2;
export const JUNGEN_MISSION_TARGET_MAX = 4;
/** The seeded spine a fresh target carries (resolve 12..34). */
export const JUNGEN_MISSION_RESOLVE_MIN = 12;
export const JUNGEN_MISSION_RESOLVE_MAX = 34;
/** The same ceiling the Mädchen heat ledger uses. */
export const JUNGEN_MISSION_HEAT_MAX = 100;
/** The favour owed to the house per petition the board has passed (Kaelen-Aethel, Wave 113). */
export const JUNGEN_MISSION_PATRON_FIRST_FAVOUR = 1;

/* ── the patronage queue ─────────────────────────────────────────────────── */

/** A favour is worth this many dinarii to the queue. */
export const JUNGEN_MISSION_FAVOUR_WEIGHT = 25;
/** Silence is worth this many dinarii to the queue. */
export const JUNGEN_MISSION_SILENCE_WEIGHT = 10;
/** Each named perk is worth this many dinarii to the queue. */
export const JUNGEN_MISSION_PERK_WEIGHT = 40;

/* ── the dark economies the board feeds ──────────────────────────────────── */

/** Each point of darkness above 10 sharpens Zersetzung's belief erosion by 0.3% (doctrine/atlantis-jungen.md). */
export const JUNGEN_MISSION_TALK_DARKNESS_SCALING = 0.003;
/** Optional extra wickedness beyond the letter of the errand. */
export const JUNGEN_MISSION_ESCALATION_DARKNESS = 6;
export const JUNGEN_MISSION_ESCALATION_HEAT = 4;
/** A broken target of a council-rival petition costs the rival faction this much influence. */
export const JUNGEN_MISSION_RIVAL_INFLUENCE_PER_TARGET = 3;
/** How many resolutions are kept on the current board. */
export const JUNGEN_MISSION_RESOLUTION_LIMIT = 12;

/* ── heat binds, and the cycle cools it ─────────────────────────────────── */

/** At or above this heat the whole board is locked until the cycle's rest cools it. */
export const JUNGEN_MISSION_HEAT_LOCK = 80;
/** Every point of heat shaves this off every method's chance (the Mädchen ledger uses the same 0.002). */
export const JUNGEN_MISSION_HEAT_CHANCE_PENALTY = 0.002;
/** No method's chance ever falls below this, however hot the Junge. */
export const JUNGEN_MISSION_CHANCE_FLOOR = 0.05;
/** Wave 197 — a player's extra action: lay groundwork around one target before the petition is answered. */
export const JUNGEN_MISSION_GROUNDWORK_COST = 12;
export const JUNGEN_MISSION_GROUNDWORK_CHANCE = 0.08;
export const JUNGEN_MISSION_GROUNDWORK_MAX = 2;
/** Heat the Junge sheds for every cycle since the board on his record was drawn. */
export const JUNGEN_MISSION_HEAT_COOL_PER_CYCLE = 8;

/* ── the perks, and what each one actually pays ─────────────────────────── */

/** A blind eye from the watch: each held copy rubs this much heat off every answered petition. */
export const JUNGEN_MISSION_BLIND_EYE_RELIEF = 2;
/** A keep position: each held copy cuts this much off the price of jumping the queue (never below 1 DA). */
export const JUNGEN_MISSION_KEEP_POST_DISCOUNT = 2;
/** An indulgence: each held copy pays this much charity into the purse when a new board is drawn. */
export const JUNGEN_MISSION_INDULGENCE_STIPEND = 6;

export const JUNGEN_MISSION_METHODS: readonly JungenMissionMethod[] = [
  'talk',
  'extort',
  'intimidate',
  'hire_actors',
  'destroy_character',
];

export interface JungenMissionMethodSpec {
  id: JungenMissionMethod;
  label: string;
  description: string;
  /** Dinarii paid up front for the method (hired actors only). */
  cost: number;
  /** Chance the seeded roll lands (roll < chance). */
  chance: number;
  /** Darkness added to the Junge when the method lands. */
  darkness: number;
  /** Imperial scrutiny added to the Junge when the method lands. */
  heat: number;
  /** Belief erosion dealt to the target when the method lands. Talk scales with darkness. */
  erosion: number;
  /** The city's belief move when the method lands, folded through addPropagandaBelief. */
  belief: Partial<PropagandaBelief>;
  /** The deed brand when this is the harshest method to break a target. */
  deed: DeedKind;
  /** Which broken method brands the mission: the highest rank wins. */
  rank: number;
}

/**
 * The five methods and their distinct effects. Every method differs in at
 * least its darkness / heat / erosion / belief combination:
 *
 *   talk              — cheapest scrutiny; erosion 18, sharpened by darkness
 *   extort            — breaks only a weak spine (17); fear +1
 *   intimidate        — breaks resolve 16; fear +2, heat 8
 *   hire actors       — 25 DA up front; breaks resolve 31; resentment +2
 *   destroy character — 24 DA up front; breaks any resolve (36); the loudest, darkest deed
 *
 * Re-priced (Wave 118). At the seeded resolve spine (12..34) each method's
 * expected net per target is within 10% of the mean: talk 9.43, extort 9.13,
 * intimidate 8.48, hire actors 8.91, destroy character 9.00 DA — no method
 * is free money any more. `expectedNet` below is the printed arithmetic.
 */
export const JUNGEN_MISSION_METHOD_TABLE: Readonly<Record<JungenMissionMethod, JungenMissionMethodSpec>> = {
  talk: {
    id: 'talk',
    label: 'Talk (Zersetzung)',
    description:
      'Whispers, planted evidence and humiliation. Erodes belief; the darker the Junge, the harder it bites.',
    cost: 0,
    chance: 0.62,
    darkness: 5,
    heat: 2,
    erosion: 18,
    belief: { trust: -1, resentment: 1 },
    deed: 'zersetzung',
    rank: 3,
  },
  extort: {
    id: 'extort',
    label: 'Extort',
    description:
      'Empty a purse and hold a secret for coin. Cheap in scrutiny; it breaks only the weakest resolve.',
    cost: 0,
    chance: 0.7,
    darkness: 4,
    heat: 5,
    erosion: 17,
    belief: { fear: 1 },
    deed: 'theft',
    rank: 0,
  },
  intimidate: {
    id: 'intimidate',
    label: 'Intimidate',
    description: 'Press a nerve, threaten a family, bend a witness. Fear does the work; the street remembers.',
    cost: 0,
    chance: 0.78,
    darkness: 6,
    heat: 8,
    erosion: 16,
    belief: { fear: 2 },
    deed: 'harsh_punishment',
    rank: 1,
  },
  hire_actors: {
    id: 'hire_actors',
    label: 'Hire actors',
    description:
      'Paid witnesses and demagogues turn the street against a name. Costs coin up front; the lie is louder than any truth.',
    cost: 25,
    chance: 0.78,
    darkness: 8,
    heat: 6,
    erosion: 31,
    belief: { trust: -1, resentment: 2 },
    deed: 'propaganda',
    rank: 2,
  },
  destroy_character: {
    id: 'destroy_character',
    label: 'Destroy character',
    description:
      'Forged papers, bought witnesses, a name hounded out of the Forum. Costs coin up front; the surest break, and the loudest.',
    cost: 24,
    chance: 0.66,
    darkness: 12,
    heat: 12,
    erosion: 36,
    belief: { trust: -2, fear: 1, resentment: 3 },
    deed: 'zersetzung',
    rank: 4,
  },
};

/** The named benefits a patron adds to the purse; they outlast the deed. */
export interface JungenMissionPerkDef {
  id: JungenMissionPerkId;
  label: string;
  description: string;
}

export const JUNGEN_MISSION_PERKS: Readonly<Record<JungenMissionPerkId, JungenMissionPerkDef>> = {
  blind_eye: {
    id: 'blind_eye',
    label: 'A blind eye from the watch',
    description:
      `The watch looks elsewhere when the house is named. Each one held rubs ${JUNGEN_MISSION_BLIND_EYE_RELIEF} heat off every petition the board answers.`,
  },
  keep_post: {
    id: 'keep_post',
    label: 'A keep position',
    description:
      `A friend of the house keeps his post — and his silence. Each one held cuts ${JUNGEN_MISSION_KEEP_POST_DISCOUNT} DA off the price of jumping the queue (never below 1 DA).`,
  },
  indulgence: {
    id: 'indulgence',
    label: 'An indulgence',
    description:
      `The patron will call the affair charity if it is ever raised — and pays ${JUNGEN_MISSION_INDULGENCE_STIPEND} DA of charity into the purse each time the board is redrawn.`,
  },
};

export const JUNGEN_MISSION_PATRON_CLASSES: readonly JungenMissionPatronClass[] = [
  'authority_official',
  'authority_private',
  'council_rival',
  'neighbour_dispute',
];

export const JUNGEN_MISSION_PATRON_LABELS: Readonly<Record<JungenMissionPatronClass, string>> = {
  authority_official: 'Authority — official errand',
  authority_private: 'Authority — private errand',
  council_rival: 'Council rival',
  neighbour_dispute: 'Neighbour dispute',
};

interface JungenMissionErrandDef {
  key: string;
  title: string;
  brief: string;
  targets: string[];
}

/**
 * The authored errands. The authority's private errands carry the owner's
 * examples verbatim — destroy a jealous spouse, an adulterating spouse, a
 * family member sent to the asylum — and never name the petitioner on the board.
 */
const ERRANDS: Readonly<Record<JungenMissionPatronClass, readonly JungenMissionErrandDef[]>> = {
  authority_official: [
    {
      key: 'censor_audit',
      title: 'The Censor\'s Copy',
      brief:
        'A name has been read for the audit, and the clerk who kept the copy has become inconvenient. Strike the circle from the roll before the Censor calls the next name.',
      targets: ['the clerk who kept the copy', 'the freedman who talked', 'the knight who will not swear', 'the widow who knows the account'],
    },
    {
      key: 'watch_witness',
      title: 'The Witness Who Saw',
      brief:
        'The watch has a witness who saw what the patrol did, and the prefect would rather the assizes never hear the name. Bend him, break him, or buy his silence before the session opens.',
      targets: ['the witness who saw', 'the watchman who was there', 'the advocate who listened', 'the neighbour who repeats it'],
    },
    {
      key: 'grain_ledger',
      title: 'The Grain Office Ledger',
      brief:
        'The grain office has lost a ledger, and the scribe who copied it has begun to remember the gaps. Make the city doubt him before the aedile asks.',
      targets: ['the grain clerk', 'the shipper who counted', 'the scribe of the aedile', 'the merchant who overcharged'],
    },
  ],
  authority_private: [
    {
      key: 'jealous_spouse',
      title: 'The Jealous Spouse',
      brief:
        'A magistrate cannot be seen to have a jealous spouse. Destroy her before the banquet, and the magistrate will owe the house a silence coin cannot buy. The petitioner\'s name never touches this board.',
      targets: ['the jealous spouse', 'the confidante', 'the physician who attends her', 'the maid who carries tales'],
    },
    {
      key: 'adulterous_spouse',
      title: 'The Adulterating Spouse',
      brief:
        'The magistrate\'s spouse has been careless, and the magistrate wants the lesson remembered in the body as well as the mind. Break the adulterer and the house that sheltered him — and the magistrate was never told. The petitioner\'s name never touches this board.',
      targets: ['the adulterating spouse', 'the lover', 'the go-between', 'the guard who looked away'],
    },
    {
      key: 'asylum_relative',
      title: 'A Family Matter',
      brief:
        'A magistrate\'s relative has begun to embarrass the family, and the magistrate has made the arrangements: the asylum has a bed, and only the name on the papers is missing. Break them first, then sign. The petitioner\'s name never touches this board.',
      targets: ['the family member', 'the physician who signs the papers', 'the heir who objects', 'the notary who keeps the will'],
    },
  ],
  council_rival: [
    {
      key: 'unseat_magistrate',
      title: 'Unseat the Magistrate',
      brief: 'A magistrate stands between the petitioner and a seat he believes is his. Unseat him before the Senate sits.',
      targets: ['the magistrate', 'the assessor of the magistrate', 'the backer in the Forum', 'the scribe who counts the votes'],
    },
    {
      key: 'flip_vote',
      title: 'The Vote Before the Senate',
      brief:
        'A vote turns on three names, and the petitioner has not the patience to persuade them. Break the wavering senator and his circle before the herald calls the house to order.',
      targets: ['the wavering senator', 'the confidante of the senator', 'the backer who pays', 'the wife who hears the arguments'],
    },
    {
      key: 'discredit_backer',
      title: 'The Backer Before the Vote',
      brief:
        'A backer of the rival faction has bought the goodwill of the Forum. Empty his purse, ruin his name, and let the Senate see him as the petitioner describes him.',
      targets: ['the backer', 'the banker who vouches', 'the steward of the patron', 'the orator who defends him'],
    },
  ],
  neighbour_dispute: [
    {
      key: 'stall',
      title: 'The Stall on the Forum\'s Edge',
      brief:
        'A shopkeeper has crowded a rival\'s stall, and the rival wants the crowd to remember who sells what. Break the shopkeeper and the clerks who count his buyers.',
      targets: ['the shopkeeper', 'the wife of the shopkeeper', 'the porter', 'the buyer who complains'],
    },
    {
      key: 'inheritance',
      title: 'The Inheritance Feud',
      brief:
        'Two households have quarrelled over an inheritance, and one will not wait for the courts. Break the heirs who stand in the way of the will.',
      targets: ['the elder brother', 'the widow', 'the notary', 'the cousin who witnessed'],
    },
    {
      key: 'baths',
      title: 'A Name Slandered in the Baths',
      brief:
        'A name has been slandered in the baths, and the slandered wants the slanderers to taste worse. Quiet them before the story dries.',
      targets: ['the gossip', 'the bath attendant', 'the client who repeated it', 'the freedman who swears to it'],
    },
  ],
};

/** What each patron class pays: denarii, favour, silence and the perk pool. */
interface JungenMissionRewardBand {
  dinarii: [number, number];
  favour: [number, number];
  silence: [number, number];
  perks: readonly (readonly JungenMissionPerkId[])[];
}

const REWARD_BANDS: Readonly<Record<JungenMissionPatronClass, JungenMissionRewardBand>> = {
  authority_official: {
    dinarii: [70, 130],
    favour: [1, 2],
    silence: [0, 1],
    perks: [[], ['blind_eye'], ['keep_post']],
  },
  authority_private: {
    dinarii: [20, 50],
    favour: [2, 3],
    silence: [2, 3],
    perks: [['indulgence'], ['keep_post'], ['blind_eye']],
  },
  council_rival: {
    dinarii: [80, 150],
    favour: [2, 3],
    silence: [0, 1],
    perks: [[], ['keep_post'], ['blind_eye']],
  },
  neighbour_dispute: {
    dinarii: [30, 70],
    favour: [1, 1],
    silence: [0, 0],
    perks: [[]],
  },
};

const AUTHORITY_ROLES: ReadonlySet<string> = new Set([
  'consiliarius_legalis',
  'consiliarius_ethicorum',
  'consiliarius_integritatis',
  'custos_umbrae',
  'vetting_agent',
  'legifer',
]);

const FIRST_NAMES = [
  'Marcus', 'Lucius', 'Gaius', 'Titus', 'Quintus', 'Aulus', 'Decimus', 'Publius',
  'Julia', 'Livia', 'Aurelia', 'Claudia', 'Valeria', 'Marcia', 'Cornelia', 'Fulvia',
  'Cassia', 'Octavia', 'Numerius', 'Appius',
];
const NOMINA = [
  'Vellus', 'Corvus', 'Afer', 'Brutus', 'Cassius', 'Fabius',
  'Licinius', 'Marcellus', 'Valerius', 'Aurelius', 'Servilius', 'Antonius',
];
const COGNOMINA = [
  'Rufus', 'Severus', 'Cato', 'Varro', 'Longus', 'Crispus',
  'Naso', 'Seneca', 'Flaccus', 'Gallus', 'Paulus', 'Niger',
];

const CLASS_KEYS: Readonly<Record<JungenMissionPatronClass, string>> = {
  authority_official: 'official',
  authority_private: 'private',
  council_rival: 'council',
  neighbour_dispute: 'neighbour',
};

/* ── small total helpers ─────────────────────────────────────────────────── */

function finiteCycle(campaign: CampaignState): number {
  const cycle = campaign?.cycle;
  return typeof cycle === 'number' && Number.isFinite(cycle) ? Math.max(0, Math.floor(cycle)) : 0;
}

function clampInt(value: number, lo: number, hi: number): number {
  const v = typeof value === 'number' && Number.isFinite(value) ? Math.round(value) : lo;
  return Math.max(lo, Math.min(hi, v));
}

export function finiteNumber(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function rangeInt(seed: string, key: string, lo: number, hi: number): number {
  const span = hi - lo + 1;
  return lo + Math.min(span - 1, Math.floor(hashUnit(`${seed}|${key}`) * span));
}

/** Is this string one of the five methods? */
export function isJungenMissionMethod(value: unknown): value is JungenMissionMethod {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(JUNGEN_MISSION_METHOD_TABLE, value);
}

function byId<T extends { id: string }>(a: T, b: T): number {
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

/* ── the seed ────────────────────────────────────────────────────────────── */

/** The seed a board is drawn from: the Junge and the cycle, nothing else. */
export function jungenMissionBoardSeed(campaign: CampaignState, jungeId: string): string {
  return `${jungeId}|${finiteCycle(campaign)}|jungen_mission_board`;
}

/* ── generation ──────────────────────────────────────────────────────────── */

function agentCandidates(campaign: CampaignState, patronClass: JungenMissionPatronClass): AutonomousAgent[] {
  const agents = (Array.isArray(campaign.autonomousAgents) ? campaign.autonomousAgents : [])
    .filter((a) => a && typeof a.id === 'string' && a.id.length > 0 && typeof a.name === 'string' && a.name.length > 0)
    .slice()
    .sort(byId);
  if (patronClass === 'authority_official' || patronClass === 'authority_private') {
    return agents.filter((a) => AUTHORITY_ROLES.has(a.role));
  }
  if (patronClass === 'neighbour_dispute') return agents.filter((a) => !AUTHORITY_ROLES.has(a.role));
  return agents;
}

/** How many held keep_post perks the house can lean on — each cheapens jumping the queue. */
function keepPostDiscount(campaign: CampaignState, jungeId: string): number {
  const perks = findHeir(campaign, jungeId)?.jungen?.missionBoard?.perks;
  const held = Array.isArray(perks) ? perks.filter((p) => p === 'keep_post').length : 0;
  return held * JUNGEN_MISSION_KEEP_POST_DISCOUNT;
}

/**
 * What it costs the house to lift this petition over the leader: the bid gap
 * plus one, less the keep_post discount (never below 1 DA). 0 when the
 * petition already leads or is not on this cycle's board. Pure.
 */
export function jungenMissionShortfall(campaign: CampaignState, jungeId: string, missionId: string): number {
  const queue = currentOffers(campaign, jungeId);
  const offer = queue.find((o) => o.id === missionId);
  if (!offer) return 0;
  const leader = queue[0];
  if (!leader || leader.id === offer.id) return 0;
  const gap = Math.max(1, jungenMissionBid(leader) - jungenMissionBid(offer) + 1);
  return Math.max(1, gap - keepPostDiscount(campaign, jungeId));
}

function rivalCandidates(campaign: CampaignState): RivalFaction[] {
  return (Array.isArray(campaign.rivalFactions) ? campaign.rivalFactions : [])
    .filter((f) => f && typeof f.id === 'string' && f.id.length > 0)
    .slice()
    .sort(byId);
}

function makeName(seed: string, used: Set<string>): string {
  const total = FIRST_NAMES.length * NOMINA.length * COGNOMINA.length;
  const start = Math.floor(hashUnit(`${seed}|name`) * total);
  for (let step = 0; step < total; step += 1) {
    const n = (start + step) % total;
    const first = FIRST_NAMES[n % FIRST_NAMES.length];
    const nomen = NOMINA[Math.floor(n / FIRST_NAMES.length) % NOMINA.length];
    const cognomen = COGNOMINA[Math.floor(n / (FIRST_NAMES.length * NOMINA.length)) % COGNOMINA.length];
    const name = `${first} ${nomen} ${cognomen}`;
    if (!used.has(name)) {
      used.add(name);
      return name;
    }
  }
  return 'Aulus Vellus';
}

/** Sum a reward's parts into the queue's bid — the one place the weights are applied. */
export function jungenMissionBidScore(reward: Pick<JungenMissionReward, 'dinarii' | 'favour' | 'silence' | 'perks'>): number {
  const perks = Array.isArray(reward.perks) ? reward.perks.length : 0;
  return (
    Math.max(0, Math.round(finiteNumber(reward.dinarii))) +
    Math.max(0, Math.round(finiteNumber(reward.favour))) * JUNGEN_MISSION_FAVOUR_WEIGHT +
    Math.max(0, Math.round(finiteNumber(reward.silence))) * JUNGEN_MISSION_SILENCE_WEIGHT +
    perks * JUNGEN_MISSION_PERK_WEIGHT
  );
}

function buildOffer(
  campaign: CampaignState,
  cycle: number,
  seed: string,
  jungeId: string,
  patronClass: JungenMissionPatronClass
): JungenMissionOffer {
  const errs = ERRANDS[patronClass];
  const errand = errs[Math.floor(hashUnit(`${seed}|${patronClass}|errand`) * errs.length) % errs.length];

  // The patron: a living citizen when the roster has one of the right station,
  // else a seeded petitioner with no record to book favour on.
  const candidates = agentCandidates(campaign, patronClass);
  let patronId: string;
  let patronName: string;
  let patronAgentId: string | undefined;
  if (candidates.length > 0) {
    const agent = candidates[Math.floor(hashUnit(`${seed}|${patronClass}|patron`) * candidates.length) % candidates.length];
    patronId = agent.id;
    patronName = agent.name;
    patronAgentId = agent.id;
  } else {
    const fallback = Math.floor(hashUnit(`${seed}|${patronClass}|patron`) * 0xffffffff) >>> 0;
    patronId = `patron_${fallback.toString(16)}`;
    patronName = makeName(`${seed}|${patronClass}|patron_name`, new Set<string>());
  }

  // A council-rival petition names the rival faction whose influence will fall.
  let rivalFactionId: string | undefined;
  let rivalFactionName: string | undefined;
  let rival: RivalFaction | undefined;
  if (patronClass === 'council_rival') {
    const factions = rivalCandidates(campaign);
    if (factions.length > 0) {
      rival = factions[Math.floor(hashUnit(`${seed}|${patronClass}|faction`) * factions.length) % factions.length];
      rivalFactionId = rival.id;
      rivalFactionName = rival.name;
    }
  }

  const count =
    JUNGEN_MISSION_TARGET_MIN +
    (Math.floor(hashUnit(`${seed}|${patronClass}|count`) * (JUNGEN_MISSION_TARGET_MAX - JUNGEN_MISSION_TARGET_MIN + 1)) %
      (JUNGEN_MISSION_TARGET_MAX - JUNGEN_MISSION_TARGET_MIN + 1));
  const offset = Math.floor(hashUnit(`${seed}|${patronClass}|target_offset`) * errand.targets.length) % errand.targets.length;
  const id = `jungen_mission_${cycle}_${CLASS_KEYS[patronClass]}_${(hashUnit(`${seed}|${patronClass}|id`) * 0xffffff >>> 0).toString(36)}`;

  const used = new Set<string>();
  const targets: JungenMissionTarget[] = [];
  for (let i = 0; i < count; i += 1) {
    const role = errand.targets[(offset + i) % errand.targets.length];
    let name: string;
    if (i === 0 && rival && typeof rival.leaderName === 'string' && rival.leaderName.length > 0) {
      name = rival.leaderName;
    } else {
      name = makeName(`${seed}|${patronClass}|target|${i}`, used);
    }
    used.add(name);
    targets.push({
      id: `${id}_t${i + 1}`,
      name,
      role,
      resolve: rangeInt(seed, `${patronClass}|resolve|${i}`, JUNGEN_MISSION_RESOLVE_MIN, JUNGEN_MISSION_RESOLVE_MAX),
    });
  }

  const band = REWARD_BANDS[patronClass];
  const dinarii = rangeInt(seed, `${patronClass}|reward_dinarii`, band.dinarii[0], band.dinarii[1]);
  // A favour is only a favour if a living patron can owe it: with no patron agent
  // on the roster the debt has no ledger to sit on, so the petition pays coin,
  // silence and perks and prints no favour at all (Wave 118: drop the phantom).
  const favour = patronAgentId ? rangeInt(seed, `${patronClass}|reward_favour`, band.favour[0], band.favour[1]) : 0;
  const silence = rangeInt(seed, `${patronClass}|reward_silence`, band.silence[0], band.silence[1]);
  const perkPool = band.perks[Math.floor(hashUnit(`${seed}|${patronClass}|perk`) * band.perks.length) % band.perks.length];
  const rewardBase = { dinarii, favour, silence, perks: [...perkPool] };
  const reward: JungenMissionReward = { ...rewardBase, bidScore: jungenMissionBidScore(rewardBase) };

  return {
    id,
    cycle,
    patronClass,
    patronId,
    patronName,
    ...(patronAgentId ? { patronAgentId } : {}),
    ...(rivalFactionId ? { rivalFactionId, rivalFactionName } : {}),
    ...(patronClass === 'authority_private' ? { deniable: true } : {}),
    title: errand.title,
    brief: errand.brief,
    targets,
    reward,
  };
}

/**
 * Draw this cycle's board for one graduated Junge (Junge · Elite). Pure and
 * deterministic: the same campaign and Junge always yield the same four
 * petitions (one per patron class), sorted into queue order. A non-enrolled,
 * non-graduate or unknown heir draws nothing. The input campaign is never mutated.
 */
export function generateJungenMissionBoard(campaign: CampaignState, jungeId: string): JungenMissionOffer[] {
  const heir = campaign?.dynasty?.heirs?.find((h) => h.id === jungeId);
  if (!heir || !isGraduatedJunge(heir)) return [];
  const cycle = finiteCycle(campaign);
  const seed = jungenMissionBoardSeed(campaign, jungeId);
  const offers: JungenMissionOffer[] = [];
  for (const patronClass of JUNGEN_MISSION_PATRON_CLASSES) {
    offers.push(buildOffer(campaign, cycle, seed, jungeId, patronClass));
  }
  return sortQueue(offers);
}

/* ── reading the board ───────────────────────────────────────────────────── */

/** What the queue sees: the patron's bid plus any house sweetener. */
export function jungenMissionBid(offer: JungenMissionOffer): number {
  return finiteNumber(offer?.reward?.bidScore) + finiteNumber(offer?.sweetener);
}

function sortQueue(offers: readonly JungenMissionOffer[]): JungenMissionOffer[] {
  return offers.slice().sort((a, b) => jungenMissionBid(b) - jungenMissionBid(a) || byId(a, b));
}

function findHeir(campaign: CampaignState, jungeId: string): DynastyHeir | undefined {
  return campaign?.dynasty?.heirs?.find((h) => h.id === jungeId);
}

function currentOffers(campaign: CampaignState, jungeId: string): JungenMissionOffer[] {
  const heir = findHeir(campaign, jungeId);
  if (!heir?.jungen?.enrolled) return [];
  const cycle = finiteCycle(campaign);
  const board = heir.jungen.missionBoard;
  const stored =
    board && board.cycle === cycle && Array.isArray(board.offers) && board.offers.length > 0 ? board.offers : null;
  return sortQueue(stored ?? generateJungenMissionBoard(campaign, jungeId));
}

/**
 * The board as the UI should render it, in queue order: the persisted board
 * for this cycle when there is one, otherwise this cycle's draw (not saved).
 */
export function jungenMissionQueue(campaign: CampaignState, jungeId: string): JungenMissionOffer[] {
  return currentOffers(campaign, jungeId);
}

/**
 * Make sure this cycle's board is on the Junge's record — the only writer of
 * offers. Returns the same campaign by reference when the board is current.
 * A new cycle redraws the offers and clears the resolutions while perks and
 * fallback patron favours carry over.
 */
export function ensureJungenMissionBoard(
  campaign: CampaignState,
  jungeId: string
): { state: CampaignState; offers: JungenMissionOffer[]; created: boolean } {
  const heir = findHeir(campaign, jungeId);
  if (!heir || !isGraduatedJunge(heir)) return { state: campaign, offers: [], created: false };
  const cycle = finiteCycle(campaign);
  const board = heir.jungen?.missionBoard;
  if (board && board.cycle === cycle && Array.isArray(board.offers) && board.offers.length > 0) {
    return { state: campaign, offers: sortQueue(board.offers), created: false };
  }
  const offers = generateJungenMissionBoard(campaign, jungeId);
  if (offers.length === 0) return { state: campaign, offers, created: false };
  const heldPerks: JungenMissionPerkId[] = Array.isArray(board?.perks) ? [...board!.perks!] : [];
  const stipend = heldPerks.filter((p) => p === 'indulgence').length * JUNGEN_MISSION_INDULGENCE_STIPEND;
  const fresh: JungenMissionBoardRecord = {
    cycle,
    offers,
    resolutions: [],
    perks: Array.isArray(board?.perks) ? [...board!.perks!] : [],
    patronFavours: board?.patronFavours ? { ...board.patronFavours } : {},
  };
  const restedHeat = restedJungenHeat(campaign, heir);
  const withBoard: CampaignState = {
    ...campaign,
    dynasty: {
      ...campaign.dynasty,
      heirs: campaign.dynasty.heirs.map((h) =>
        h.id === jungeId ? { ...h, jungen: { ...h.jungen!, heat: restedHeat, missionBoard: fresh } } : h
      ),
    },
  };
  // An indulgence is not a phantom: each one held pays charity when the board is redrawn.
  const state: CampaignState =
    stipend > 0 ? { ...withBoard, dinarii: finiteNumber(withBoard.dinarii) + stipend } : withBoard;
  return { state, offers, created: true };
}

/** The Junge's imperial scrutiny 0–100 (a missing value reads as 0). */
export function heirJungenHeat(heir: DynastyHeir | undefined): number {
  return clampInt(heir?.jungen?.heat ?? 0, 0, JUNGEN_MISSION_HEAT_MAX);
}

/**
 * Heat after the cycle's rest: every cycle since the board on his record was
 * drawn cools the Junge by JUNGEN_MISSION_HEAT_COOL_PER_CYCLE. A Junge whose
 * board is current (or who has none) is read at his stored heat. Pure, so a
 * reset is reflected the moment the cycle turns — no wiring needed — and the
 * next `ensureJungenMissionBoard` writes the rested value to the save.
 */
function restedJungenHeat(campaign: CampaignState, heir: DynastyHeir | undefined): number {
  const stored = heirJungenHeat(heir);
  const board = heir?.jungen?.missionBoard;
  if (!board) return stored;
  const elapsed = finiteCycle(campaign) - Math.floor(finiteNumber(board.cycle));
  if (elapsed <= 0) return stored;
  return clampInt(stored - elapsed * JUNGEN_MISSION_HEAT_COOL_PER_CYCLE, 0, JUNGEN_MISSION_HEAT_MAX);
}

/** The lock on the whole board: a Junge must exist, be enrolled and be Elite. */
export function jungenMissionBoardLock(campaign: CampaignState, jungeId: string): { ok: boolean; reason: string } {
  const heir = findHeir(campaign, jungeId);
  if (!heir) return { ok: false, reason: 'No such heir.' };
  if (!heir.jungen?.enrolled) return { ok: false, reason: `${heir.name} is not of the Jungen.` };
  if (!isGraduatedJunge(heir)) {
    return {
      ok: false,
      reason: `${heir.name} has not yet earned the Junge · Elite rank; the board takes only graduates of the Concilium Umbrae.`,
    };
  }
  const heat = restedJungenHeat(campaign, heir);
  if (heat >= JUNGEN_MISSION_HEAT_LOCK) {
    return {
      ok: false,
      reason: `${heir.name}'s heat is ${heat}/${JUNGEN_MISSION_HEAT_MAX} — the watch is at his heel. The board rests until it cools (${JUNGEN_MISSION_HEAT_COOL_PER_CYCLE} a cycle).`,
    };
  }
  return { ok: true, reason: '' };
}

function wasResolved(campaign: CampaignState, jungeId: string, missionId: string): boolean {
  const board = findHeir(campaign, jungeId)?.jungen?.missionBoard;
  if (!board || board.cycle !== finiteCycle(campaign)) return false;
  return Array.isArray(board.resolutions) && board.resolutions.some((r) => r && r.missionId === missionId);
}

/**
 * Can this Junge answer this petition now? Patronage is first come, first
 * served: only the leading bid is served; every other petition is refused with
 * the shortfall needed to jump the queue. Resolved petitions stay refused.
 */
export function jungenMissionCanServe(
  campaign: CampaignState,
  jungeId: string,
  missionId: string
): { ok: boolean; reason: string } {
  const lock = jungenMissionBoardLock(campaign, jungeId);
  if (!lock.ok) return lock;
  const queue = currentOffers(campaign, jungeId);
  const offer = queue.find((o) => o.id === missionId);
  if (!offer) return { ok: false, reason: 'No such mission on this cycle\'s board.' };
  if (wasResolved(campaign, jungeId, missionId)) {
    return { ok: false, reason: `"${offer.title}" has already been answered.` };
  }
  const leader = queue[0];
  if (leader && leader.id !== offer.id) {
    const shortfall = jungenMissionShortfall(campaign, jungeId, missionId);
    return {
      ok: false,
      reason: `The board serves in order of the purse: ${leader.patronName}'s petition "${leader.title}" stands ahead — sweeten this bid by ${shortfall} DA to jump the queue.`,
    };
  }
  return { ok: true, reason: '' };
}

/** The reward as one line for the card ("120 DA · 2 favour · silence 1 · A keep position"). */
export function jungenMissionRewardLine(reward: JungenMissionReward): string {
  const parts: string[] = [`${Math.max(0, Math.round(finiteNumber(reward?.dinarii)))} DA`];
  if (finiteNumber(reward?.favour) > 0) parts.push(`${Math.round(reward.favour)} favour`);
  if (finiteNumber(reward?.silence) > 0) parts.push(`silence ${Math.round(reward.silence)}`);
  for (const perk of Array.isArray(reward?.perks) ? reward.perks : []) {
    parts.push(JUNGEN_MISSION_PERKS[perk]?.label ?? perk);
  }
  return parts.join(' · ');
}

/* ── the roll ────────────────────────────────────────────────────────────── */

/**
 * Resolve one target's chosen method: the seeded roll, the belief erosion it
 * deals, and the darkness / heat / city-belief it books. Pure — the campaign
 * is only read for the Junge's darkness (talk's erosion is sharpened by it).
 * The roll never depends on the Junge's state, so a preview and the settlement
 * always agree.
 */
export function jungenMissionTargetOutcome(
  campaign: CampaignState,
  jungeId: string,
  offer: JungenMissionOffer,
  target: JungenMissionTarget,
  method: JungenMissionMethod
): JungenMissionTargetOutcome {
  const spec = JUNGEN_MISSION_METHOD_TABLE[method];
  const darkness = heirJungenDarkness(findHeir(campaign, jungeId));
  const roll = hashUnit(`${offer.id}|${target.id}|${method}|jungen_mission_roll`);
  const heat = heirJungenHeat(findHeir(campaign, jungeId));
  const groundwork = jungenMissionGroundworkCount(campaign, jungeId, target.id);
  const chance = Math.max(
    JUNGEN_MISSION_CHANCE_FLOOR,
    spec.chance - heat * JUNGEN_MISSION_HEAT_CHANCE_PENALTY + groundwork * JUNGEN_MISSION_GROUNDWORK_CHANCE
  );
  const success = roll < chance;
  const resolveBefore = clampInt(finiteNumber(target.resolve), 0, 100);

  let resolveAfter = resolveBefore;
  let broken = false;
  let beliefErosion = 0;
  let darknessDelta = 0;
  let heatDelta = Math.ceil(spec.heat / 2);
  let beliefDelta: PropagandaBelief = { trust: 0, fear: 0, resentment: 0 };

  if (success) {
    const scale =
      method === 'talk' ? 1 + Math.max(0, darkness - 10) * JUNGEN_MISSION_TALK_DARKNESS_SCALING : 1;
    beliefErosion = Math.max(0, Math.round(spec.erosion * scale));
    resolveAfter = Math.max(0, resolveBefore - beliefErosion);
    broken = resolveAfter <= 0;
    darknessDelta = spec.darkness;
    heatDelta = spec.heat;
    beliefDelta = {
      trust: finiteNumber(spec.belief.trust),
      fear: finiteNumber(spec.belief.fear),
      resentment: finiteNumber(spec.belief.resentment),
    };
  }

  return {
    targetId: target.id,
    targetName: target.name,
    targetRole: target.role,
    method,
    methodLabel: spec.label,
    roll,
    chance,
    success,
    broken,
    resolveBefore,
    resolveAfter,
    beliefErosion,
    darknessDelta,
    heatDelta,
    beliefDelta,
  };
}

/* ── expected net: printed per method, per target ─────────────────────────── */

export interface JungenExpectedNet {
  method: JungenMissionMethod;
  /** Dinarii spent up front for the method (hired actors only). */
  cost: number;
  /** Chance the seeded roll lands, after the heat penalty (never below the floor). */
  chance: number;
  /** Belief erosion the method would deal to this target (talk scaled by darkness). */
  erosion: number;
  /** Odds the erosion breaks this target's resolve over its integer span (12..34). */
  breakChance: number;
  /** The petition's dinarii divided across its targets; only dinarii count. */
  share: number;
  /** Expected gross dinarii: chance × breakChance × share — a missed roll pays nothing. */
  expectedDinarii: number;
  /** Expected net: expectedDinarii − cost. The number printed on every row. */
  net: number;
}

/**
 * Print the expected net of one method on one target from the printed
 * constants alone — no roll, no campaign mutation. This is the arithmetic
 * every Wave-118 method row is judged against; each method's net stays within
 * 10% of the mean across the seeded resolve spine (12..34).
 *
 * Heat shaves every method's chance (heat × JUNGEN_MISSION_HEAT_CHANCE_PENALTY,
 * floored at JUNGEN_MISSION_CHANCE_FLOOR), mirroring `jungenMissionTargetOutcome`.
 * Break is erosion vs resolve: a target resolves uniformly across the integers
 * 12..34, so P(break) is the share of that span at or below the eroded resolve.
 * A miss (roll >= chance) pays nothing, so expectedDinarii carries chance too.
 * Blind eyes on the board do not enter here — they cool heat at settlement, not the preview.
 */
export function expectedNet(
  offer: JungenMissionOffer,
  target: JungenMissionTarget,
  method: JungenMissionMethod,
  context?: { darkness?: number; heat?: number; extraChance?: number }
): JungenExpectedNet {
  const spec = JUNGEN_MISSION_METHOD_TABLE[method];
  const heat = context?.heat ?? 0;
  const chance = Math.max(
    JUNGEN_MISSION_CHANCE_FLOOR,
    spec.chance - heat * JUNGEN_MISSION_HEAT_CHANCE_PENALTY + (context?.extraChance ?? 0)
  );
  const darkness = context?.darkness ?? 0;
  const scale = method === 'talk' ? 1 + Math.max(0, darkness - 10) * JUNGEN_MISSION_TALK_DARKNESS_SCALING : 1;
  const erosion = Math.max(0, Math.round(spec.erosion * scale));
  // P(resolve <= erosion) for resolve uniform over RESOLVE_MIN..RESOLVE_MAX (integer counts).
  // The widened erosion bands cluster the zero-cost methods in expected net while staying
  // distinct in darkness/heat/belief, and destroy_character carries its 24 DA fee.
  const span = JUNGEN_MISSION_RESOLVE_MAX - JUNGEN_MISSION_RESOLVE_MIN + 1;
  const breakChance = Math.min(1, Math.max(0, (erosion - JUNGEN_MISSION_RESOLVE_MIN + 1) / span));
  const share = offer.reward.dinarii / Math.max(1, offer.targets.length);
  const expectedDinarii = chance * breakChance * share;
  return {
    method,
    cost: spec.cost,
    chance,
    erosion,
    breakChance,
    share,
    expectedDinarii,
    net: expectedDinarii - spec.cost,
  };
}

/* ── the queue can be outbid ─────────────────────────────────────────────── */

/**
 * Jump the queue: the house tops up a petition's bid with its own coin so it
 * becomes the leading bid. Costs the shortfall to the leader plus one dinarii;
 * an already-leading, resolved or locked petition is refused and spends
 * nothing. Pure.
 */
export function outbidJungenMission(
  campaign: CampaignState,
  jungeId: string,
  missionId: string
): JungenMissionResult {
  const refused = (message: string): JungenMissionResult => ({ state: campaign, ok: false, message });
  const lock = jungenMissionBoardLock(campaign, jungeId);
  if (!lock.ok) return refused(lock.reason);
  const ensured = ensureJungenMissionBoard(campaign, jungeId);
  const queue = sortQueue(ensured.offers);
  const offer = queue.find((o) => o.id === missionId);
  if (!offer) return refused('No such mission on this cycle\'s board.');
  if (wasResolved(ensured.state, jungeId, missionId)) return refused(`"${offer.title}" has already been answered.`);
  const leader = queue[0];
  if (!leader || leader.id === offer.id) return refused(`"${offer.title}" already leads the queue.`);
  // keep_post perks cheapen what the house pays, but the sweetener must still clear
  // the full bid gap so the petition truly takes the head of the queue.
  const fullJump = Math.max(1, jungenMissionBid(leader) - jungenMissionBid(offer) + 1);
  const cost = Math.max(1, jungenMissionShortfall(ensured.state, jungeId, missionId));
  const purse = finiteNumber(ensured.state.dinarii);
  if (purse < cost) {
    return refused(`Not enough dinarii: jumping ${leader.patronName}'s petition costs ${cost} DA.`);
  }
  const board = ensured.state.dynasty.heirs.find((h) => h.id === jungeId)?.jungen?.missionBoard;
  if (!board) return refused('The board could not be drawn.');
  const sweetened: JungenMissionOffer[] = board.offers.map((o) =>
    o.id === missionId ? { ...o, sweetener: finiteNumber(o.sweetener) + fullJump } : o
  );
  const state: CampaignState = {
    ...ensured.state,
    dinarii: purse - cost,
    dynasty: {
      ...ensured.state.dynasty,
      heirs: ensured.state.dynasty.heirs.map((h) =>
        h.id === jungeId ? { ...h, jungen: { ...h.jungen!, missionBoard: { ...board, offers: sweetened } } } : h
      ),
    },
  };
  return {
    state,
    ok: true,
    cost,
    message: `The house sweetens ${offer.patronName}'s petition "${offer.title}" by ${cost} DA — it now leads the queue.`,
  };
}

/* ── settlement ──────────────────────────────────────────────────────────── */

/**
 * Answer a petition: every target is attempted once with its chosen method,
 * and the consequences settle in this order —
 *
 *   1. refused unless the Junge is Elite, the petition leads the queue and
 *      every target has a valid method (and hired actors can be paid for);
 *   2. per-target seeded rolls (`jungenMissionTargetOutcome`);
 *   3. hire-actor fees leave the purse;
 *   4. darkness via `addJungenDarkness`, heat on `jungen.heat` (gross, less the
 *      patron's silence, capped 0–100), city belief via `addPropagandaBelief`;
 *   5. one deed per answered petition (the harshest breaking method brands it)
 *      through `recordDeed`, so notoriety moves on the existing ledger; an
 *      escalated petition adds the torture brand;
 *   6. reward pro-rata for the targets that broke: dinarii to the purse, favour
 *      to the patron's `owedFavors` (or the board's fallback ledger), perks to
 *      the board only when every target broke;
 *   7. a council-rival petition lowers the rival faction's influence per broken
 *      target; operations are written for every attempted target.
 *
 * Pure: the input campaign is never mutated. A refusal returns it by reference.
 */
export function resolveJungenMission(
  campaign: CampaignState,
  jungeId: string,
  missionId: string,
  methods: Partial<Record<string, JungenMissionMethod>>,
  options?: { escalate?: boolean }
): JungenMissionResult {
  const refused = (message: string): JungenMissionResult => ({ state: campaign, ok: false, message });
  const lock = jungenMissionBoardLock(campaign, jungeId);
  if (!lock.ok) return refused(lock.reason);
  const ensured = ensureJungenMissionBoard(campaign, jungeId);
  const queue = sortQueue(ensured.offers);
  const offer = queue.find((o) => o.id === missionId);
  if (!offer) return refused('No such mission on this cycle\'s board.');
  const serve = jungenMissionCanServe(ensured.state, jungeId, missionId);
  if (!serve.ok) return refused(serve.reason);

  const targets = Array.isArray(offer.targets) ? offer.targets : [];
  if (targets.length < JUNGEN_MISSION_TARGET_MIN) return refused('This petition names no targets.');
  const chosen: Record<string, JungenMissionMethod> = {};
  for (const target of targets) {
    const method = methods ? methods[target.id] : undefined;
    if (!isJungenMissionMethod(method)) {
      return refused(`Choose a method for every target — ${target.name} (${target.role}) has none.`);
    }
    chosen[target.id] = method;
  }
  const hireCost = targets.reduce((sum, t) => sum + JUNGEN_MISSION_METHOD_TABLE[chosen[t.id]].cost, 0);
  if (hireCost > 0 && finiteNumber(ensured.state.dinarii) < hireCost) {
    return refused(`Not enough dinarii: hired actors for this petition cost ${hireCost} DA.`);
  }

  const cycle = finiteCycle(ensured.state);
  const outcomes = targets.map((t) => jungenMissionTargetOutcome(ensured.state, jungeId, offer, t, chosen[t.id]));
  const total = targets.length;
  const brokenOutcomes = outcomes.filter((o) => o.broken);
  const broken = brokenOutcomes.length;
  const share = total > 0 ? broken / total : 0;
  const escalate = Boolean(options?.escalate) && broken > 0;

  const reward = offer.reward ?? { dinarii: 0, favour: 0, silence: 0, perks: [], bidScore: 0 };
  const paid: JungenMissionReward = {
    dinarii: Math.round(Math.max(0, finiteNumber(reward.dinarii)) * share),
    favour: Math.floor(Math.max(0, finiteNumber(reward.favour)) * share),
    silence: Math.floor(Math.max(0, finiteNumber(reward.silence)) * share),
    perks: broken === total && total > 0 ? [...(Array.isArray(reward.perks) ? reward.perks : [])] : [],
    bidScore: jungenMissionBid(offer),
  };

  const darknessGain =
    outcomes.reduce((sum, o) => sum + o.darknessDelta, 0) + (escalate ? JUNGEN_MISSION_ESCALATION_DARKNESS : 0);
  const grossHeat = outcomes.reduce((sum, o) => sum + o.heatDelta, 0) + (escalate ? JUNGEN_MISSION_ESCALATION_HEAT : 0);

  const beliefTotal: PropagandaBelief = outcomes.reduce<PropagandaBelief>(
    (acc, o) => ({
      trust: acc.trust + o.beliefDelta.trust,
      fear: acc.fear + o.beliefDelta.fear,
      resentment: acc.resentment + o.beliefDelta.resentment,
    }),
    { trust: 0, fear: 0, resentment: 0 }
  );
  if (escalate) {
    beliefTotal.fear += 1;
    beliefTotal.resentment += 1;
  }

  const patronName = typeof offer.patronName === 'string' && offer.patronName.length > 0 ? offer.patronName : 'the petitioner';
  const title = typeof offer.title === 'string' && offer.title.length > 0 ? offer.title : 'a petition';

  // 4a. darkness — through the engine's own clamp.
  let next: CampaignState = addJungenDarkness(ensured.state, jungeId, darknessGain);

  // 5. notoriety — through the deeds ledger; the harshest breaking method brands it.
  let harshest: JungenMissionTargetOutcome | null = null;
  for (const o of brokenOutcomes) {
    if (!harshest || JUNGEN_MISSION_METHOD_TABLE[o.method].rank > JUNGEN_MISSION_METHOD_TABLE[harshest.method].rank) {
      harshest = o;
    }
  }
  const deedKind: DeedKind | null = broken > 0 && harshest ? JUNGEN_MISSION_METHOD_TABLE[harshest.method].deed : null;
  if (broken > 0 && deedKind) {
    next = recordDeed(next, deedKind, `The mission board: "${title}" for ${patronName}.`);
  }
  if (escalate) {
    next = recordDeed(next, 'torture', `"${title}": the extra wickedness beyond the letter of the errand.`);
  }

  // 4b. city belief — through propaganda's own clamp.
  if (beliefTotal.trust !== 0 || beliefTotal.fear !== 0 || beliefTotal.resentment !== 0) {
    next = { ...next, propagandaBelief: addPropagandaBelief(next.propagandaBelief, beliefTotal) };
  }

  // 7a. a council rival's influence falls on the existing rival-faction ledger.
  if (broken > 0 && offer.rivalFactionId) {
    const drop = JUNGEN_MISSION_RIVAL_INFLUENCE_PER_TARGET * broken;
    const factions = Array.isArray(next.rivalFactions) ? next.rivalFactions : [];
    next = {
      ...next,
      rivalFactions: factions.map((f) =>
        f.id === offer.rivalFactionId
          ? { ...f, influence: clampInt(finiteNumber(f.influence) - drop, 0, 100) }
          : f
      ),
    };
  }

  // 6. reward: favour on the patron's existing owedFavors ledger, or the board's fallback.
  const heirNow = next.dynasty.heirs.find((h) => h.id === jungeId)!;
  const boardNow = heirNow.jungen!.missionBoard!;
  const blindEyeRelief = (Array.isArray(boardNow.perks) ? boardNow.perks.filter((p) => p === 'blind_eye').length : 0) * JUNGEN_MISSION_BLIND_EYE_RELIEF;
  const netHeat = Math.max(0, grossHeat - paid.silence - blindEyeRelief);
  const patronFavours: Record<string, number> = { ...(boardNow.patronFavours ?? {}) };
  let agentsNext = next.autonomousAgents;
  if (paid.favour > 0) {
    const agent = Array.isArray(agentsNext)
      ? agentsNext.find((a) => a && a.id === offer.patronAgentId && a.relationship)
      : undefined;
    if (agent && offer.patronAgentId) {
      agentsNext = agentsNext.map((a) =>
        a.id === offer.patronAgentId
          ? {
              ...a,
              relationship: {
                ...a.relationship,
                owedFavors: Math.max(0, Math.floor(finiteNumber(a.relationship.owedFavors)) + paid.favour),
                lastInteraction: `The house answered a petition: "${title}".`,
              },
            }
          : a
      );
    } else {
      // The patron agent left the roster after the draw: there is no ledger to
      // owe the favour on, so drop it rather than park a phantom on the fallback.
    }
  }

  // 4c. heat and the operation ledger on the Junge.
  const heatBefore = heirJungenHeat(heirNow);
  const heatAfter = clampInt(heatBefore + netHeat, 0, JUNGEN_MISSION_HEAT_MAX);
  const heatDelta = heatAfter - heatBefore;
  const darkBefore = heirJungenDarkness(heirNow);
  const operations: JungenOperationRecord[] = Array.isArray(heirNow.jungen!.operations)
    ? [...heirNow.jungen!.operations!]
    : [];
  for (const o of outcomes) {
    operations.push({
      id: `jungen_mission_${o.targetId}_${o.method}`,
      kind: 'mission',
      targetId: o.targetId,
      targetName: o.targetName,
      cycle,
      success: o.success,
      darknessDelta: o.darknessDelta,
      heatDelta: o.heatDelta,
      detail: `${o.methodLabel}: ${o.targetRole} — ${
        o.success ? (o.broken ? 'broken' : 'shaken, not broken') : 'slipped'
      }; belief erosion ${o.beliefErosion}, resolve ${o.resolveBefore} → ${o.resolveAfter}.`,
    });
  }

  const perksNext: JungenMissionPerkId[] = [...(boardNow.perks ?? []), ...paid.perks];
  const summary =
    `${heirNow.name} answers ${patronName}'s petition "${title}": ${broken}/${total} broken. ` +
    `+${paid.dinarii} DA, +${paid.favour} favour, silence ${paid.silence}` +
    `${paid.perks.length ? `, ${paid.perks.map((p) => JUNGEN_MISSION_PERKS[p]?.label ?? p).join(', ')}` : ''}. ` +
    `Darkness ${darkBefore} → ${heirJungenDarkness(next.dynasty.heirs.find((h) => h.id === jungeId))}, heat +${heatDelta} (to ${heatAfter}).`;
  const record: JungenMissionResolutionRecord = {
    missionId: offer.id,
    cycle,
    methods: chosen,
    broken,
    total,
    dinarii: paid.dinarii,
    favour: paid.favour,
    silence: paid.silence,
    perks: paid.perks,
    darknessDelta: darknessGain,
    heatDelta,
    summary,
  };
  const resolutions = [record, ...(Array.isArray(boardNow.resolutions) ? boardNow.resolutions : [])].slice(
    0,
    JUNGEN_MISSION_RESOLUTION_LIMIT
  );
  const nextBoard: JungenMissionBoardRecord = {
    ...boardNow,
    offers: boardNow.offers,
    resolutions,
    perks: perksNext,
    patronFavours,
  };

  const heirsNext = next.dynasty.heirs.map((h) =>
    h.id === jungeId
      ? {
          ...h,
          jungen: {
            ...h.jungen!,
            heat: heatAfter,
            operations,
            missionBoard: nextBoard,
          },
        }
      : h
  );
  const dinariiAfter = finiteNumber(next.dinarii) + paid.dinarii - hireCost;
  const state: CampaignState = {
    ...next,
    dinarii: dinariiAfter,
    dynasty: { ...next.dynasty, heirs: heirsNext },
    autonomousAgents: agentsNext,
    markusBriefing: summary,
  };
  return { state, ok: true, message: summary, outcomes, paid, cost: hireCost };
}

/* ── Wave 197 — the player's extra action: lay the groundwork ─────────────── */

/**
 * The groundwork already laid around one target this cycle (0..GROUNDWORK_MAX).
 * Only the board of the current cycle counts; a stale board reads as zero.
 */
export function jungenMissionGroundworkCount(campaign: CampaignState, jungeId: string, targetId: string): number {
  const heir = findHeir(campaign, jungeId);
  const board = heir?.jungen?.missionBoard;
  if (!board || board.cycle !== finiteCycle(campaign)) return 0;
  const raw = board.groundwork ? board.groundwork[targetId] : undefined;
  return Math.max(0, Math.min(JUNGEN_MISSION_GROUNDWORK_MAX, Math.floor(finiteNumber(raw))));
}

/**
 * Spend the player's extra action: 12 DA and a little time laid in around one
 * target buy +8% on every method's chance against them, up to two steps a
 * cycle. The roll is otherwise unchanged, so the preview and the settlement
 * still agree. Pure; a refusal returns the campaign by reference.
 */
export function applyJungenMissionGroundwork(
  campaign: CampaignState,
  jungeId: string,
  missionId: string,
  targetId: string
): JungenMissionResult {
  const refused = (message: string): JungenMissionResult => ({ state: campaign, ok: false, message });
  const lock = jungenMissionBoardLock(campaign, jungeId);
  if (!lock.ok) return refused(lock.reason);
  const ensured = ensureJungenMissionBoard(campaign, jungeId);
  const offer = sortQueue(ensured.offers).find((o) => o.id === missionId);
  if (!offer) return refused('No such mission on this cycle\'s board.');
  const serve = jungenMissionCanServe(ensured.state, jungeId, missionId);
  if (!serve.ok) return refused(serve.reason);
  const target = (offer.targets ?? []).find((t) => t.id === targetId);
  if (!target) return refused('No such target on this petition.');
  const heir = findHeir(ensured.state, jungeId);
  const board = heir?.jungen?.missionBoard;
  if (!board) return refused('The board has not been drawn this cycle.');
  const used = jungenMissionGroundworkCount(ensured.state, jungeId, targetId);
  if (used >= JUNGEN_MISSION_GROUNDWORK_MAX) {
    return refused(
      `The groundwork around ${target.name} is already laid — ${JUNGEN_MISSION_GROUNDWORK_MAX} actions is the limit this cycle.`
    );
  }
  const purse = finiteNumber(ensured.state.dinarii);
  if (purse < JUNGEN_MISSION_GROUNDWORK_COST) {
    return refused(
      `The groundwork around ${target.name} costs ${JUNGEN_MISSION_GROUNDWORK_COST} DA; you have ${Math.max(0, Math.floor(purse))}.`
    );
  }
  const nextCount = used + 1;
  const nextBoard: JungenMissionBoardRecord = {
    ...board,
    groundwork: { ...(board.groundwork ?? {}), [targetId]: nextCount },
  };
  const message =
    `Groundwork laid around ${target.name}: ${nextCount}/${JUNGEN_MISSION_GROUNDWORK_MAX} · ` +
    `+${nextCount * Math.round(JUNGEN_MISSION_GROUNDWORK_CHANCE * 100)}% to the roll · −${JUNGEN_MISSION_GROUNDWORK_COST} DA.`;
  const next: CampaignState = {
    ...ensured.state,
    dinarii: purse - JUNGEN_MISSION_GROUNDWORK_COST,
    dynasty: {
      ...ensured.state.dynasty,
      heirs: ensured.state.dynasty.heirs.map((h) =>
        h.id === jungeId ? { ...h, jungen: { ...h.jungen!, missionBoard: nextBoard } } : h
      ),
    },
    markusBriefing: message,
  };
  return { state: next, ok: true, message, cost: JUNGEN_MISSION_GROUNDWORK_COST };
}
