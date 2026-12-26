export type GameScreen = 'title' | 'customize' | 'playing' | 'paused' | 'gameover';

export type ProgressionStage =
  | 'vetting'
  | 'citizen'
  | 'magistrate'
  | 'domus'
  | 'hegemon';

export type ActiveTheater =
  | 'polity'
  | 'world3d'
  | 'wartable'
  | 'combat'
  | 'council'
  | 'codex'
  | 'skills'
  | 'armory';

export type CitizenRoleId = 'arbitrator' | 'tactician' | 'magnate' | 'inquisitor';

export type AICompanionId = 'justiciar' | 'sentinel' | 'logician' | 'markus';

export type HouseSigilId = 'aquila' | 'trident' | 'scales' | 'eclipse';

export type ElementType = 'physical' | 'pyro' | 'cryo' | 'volt' | 'void';

export type ElementalPrime = 'oiled' | 'frosted' | 'charged' | 'corrupted';

export type ElementalComboId =
  | 'overload'
  | 'thermal_shatter'
  | 'superconduct'
  | 'lex_annihilation';

export type TerrainType =
  | 'stone'
  | 'high_ground'
  | 'ruins'
  | 'oil_trench'
  | 'aether_conduit'
  | 'barricade';

export type ResourceId = 'promethium' | 'aetherCores' | 'sovereignGold' | 'voidShards';

export type ItemSlot = 'weapon' | 'armor' | 'relic' | 'aiCore' | 'consumable';

export type ItemRarity = 'Common' | 'Rare' | 'Epic' | 'Imperial Relic';

export type NationStance = 'hostile' | 'neutral' | 'allied' | 'subjugated';

export type MissionType = 'siege' | 'assassination' | 'vetting_duel' | 'brawl' | 'gladiator_games' | 'arena_trial';

export type SleeperCellStatus = 'dormant' | 'active' | 'cooldown';
export type SleeperOrder = 'sabotage' | 'terrorize';
export type SleeperTargetKind = 'nation' | 'faction';

export type FiveYearPlanFocus = 'energy_independence' | 'wonder_weapons';

/** An ethical or unethical act the player has committed (the "Deeds Ledger"). */
export type DeedKind =
  | 'infanticide'
  | 'fratricide'
  | 'theft'
  | 'slave_raid'
  | 'assassination'
  | 'false_accusation'
  | 'harsh_punishment'
  | 'torture'
  | 'execution'
  | 'propaganda'
  | 'zersetzung'
  | 'eugenics'
  | 'familicide'
  | 'reform'
  | 'mercy'
  | 'education'
  | 'charity'
  | 'adultery'
  | 'weakling'
  | 'spouse_beater'
  | 'gambling_addict'
  | 'arena_humiliation';

export interface DeedEntry {
  id: string;
  kind: DeedKind;
  label: string;
  epithet: string; // the brand: "Slaver", "Child Killer", etc.
  ethical: number; // -100..+100
  cycle: number;
  note: string;
}

/** A captured enemy held in the torture dungeon for interrogation or deterrent. */
export interface Prisoner {
  id: string;
  name: string;
  originNationId: string;
  originNationName: string;
  source: 'siege' | 'assassination' | 'raid' | 'brawl';
  capturedCycle: number;
  infoValue: number; // 0-100 — how much intelligence they hold
  broken: boolean; // already interrogated / made an example
  /** Wave 18 — a Chemist draught can be given to a war captive before Ludi Captivorum. */
  psychState?: PsychState;
  /**
   * Wave 88 — the Chemist's draught also charges dependence on a war captive
   * (12 per dose, clamped 0–100). Optional for old saves; Wave 91 types it and
   * clamps it in `normalizeCampaign`.
   */
  drugAddiction?: number;
}

/** A propaganda operation launched by the player (white/gray/black/deepfake…). */
export interface PropagandaCampaign {
  id: string;
  techniqueId: string;
  techniqueName: string;
  targetKind: 'atlantis' | 'nation' | 'rival_faction';
  targetId: string;
  targetName: string;
  cycle: number;
  summary: string;
}

/**
 * Wave 89 — the belief a domestic broadcast's craft leaves behind. Registers
 * are signed, accumulated deltas clamped -100..100 and folded into
 * computePublicMood, not a second mood calculation. Optional on saves:
 * missing reads as zeros.
 */
export interface PropagandaBelief {
  trust: number;
  fear: number;
  resentment: number;
}

/** The Atlantean trait standard, set in counsel with Markus Vellus. */
export interface EugenicsPolicy {
  active: boolean;
  approvedTraits: TraitId[];
  rejectedTraits: TraitId[];
}

/** A Zersetzung (decomposition) strike against a specific person. */
export interface ZersetzungRecord {  id: string;
  techniqueId: string;
  techniqueName: string;
  targetId: string;
  targetKind: 'rival_faction' | 'heir' | 'agent' | 'slave';
  targetName: string;
  cycle: number;
  summary: string;
}

/** A psychologically broken person, institutionalized in the Insane Asylum. */
export interface AsylumInmate {
  id: string;
  name: string;
  originKind: 'citizen' | 'heir' | 'rival' | 'citizenry' | 'spouse';
  originId: string;
  psyche: number; // 0-100 (recovery progresses upward)
  disorder: string;
  criminalRecord: number; // 0-100 — crimes against the authorities
  institutionalized: boolean;
  enslaved: boolean;
  tortured: boolean;
  experimented?: boolean;
  committedCycle: number;
  /** Wave 16 — lasting psychological state set by the Psychiatrist. */
  psychState?: PsychState;
  /** Wave 24 — cycle in which the inmate last received care; care is once per cycle. */
  lastCareCycle?: number;
  /**
   * W2-PSYCH-87-01 — the full heir record as it stood when the mind broke.
   * Discharge restores it so the patient who walks out is the one who went in.
   */
  heirSnapshot?: DynastyHeir;
}

/** A formal command in a swarm-forged Lingua Franca (ATH "Lingua Atlantea"). */
export interface LinguaFrancaCommand {
  command: string;
  meaning: string;
  tokensSaved: number; // token cost saved vs natural-language equivalent
}

/** A language a swarm is forging as research — the ATH "Talking Heads" experiment. */
export interface SwarmLanguage {
  id: string;
  name: string;
  latinName: string;
  swarmId: string;
  swarmName: string;
  cycle: number;
  progress: number; // 0-100
  tokenEfficiency: number; // 0-100 (Maximus Sensus)
  verifiability: number; // 0-100 (Solid Bridge vs Pontis Terryensis)
  status: 'forging' | 'ratified' | 'sabotage';
  lexicon: LinguaFrancaCommand[];
}

/** A power plant the Imperium has built or upgraded (energy output). */
export interface PowerPlant {  id: string;
  name: string;
  tier: number; // 1-5
  output: number; // energy units per cycle
  builtCycle: number;
  /** Sabotaged by an enemy attack — yields at half output until repaired. */
  sabotaged?: boolean;
}

/** A multi-cycle strategic plan (energy sovereignty or wonder-weapon research). */
export interface FiveYearPlan {  id: string;
  title: string;
  focus: FiveYearPlanFocus;
  startedCycle: number;
  progress: number; // 0-100
  completed: boolean;
}

/** A covert Manus Velium asset embedded inside an enemy faction or nation. */
export interface SleeperCell {
  id: string;
  codename: string;
  targetId: string;
  targetKind: SleeperTargetKind;
  status: SleeperCellStatus;
  plantedCycle: number;
  loyalty: number; // 0-100; higher = more reliable activation
}

/** A mission that appears automatically (without the player requesting an audience). */
export interface StandingMission {
  id: string;
  title: string;
  targetNationId: string;
  missionType: MissionType;
  markusBriefing: string;
  tacticalObjective: string;
  bonusDinarii: number;
  historicalPrecedent: string;
  source: 'markus' | 'iac' | 'war_table';
  generatedCycle: number;
  /** The news event that spawned this mission, if any (preserved across cycles). */
  linkedNewsEventId?: string;
}

export type MissionMoralTone = 'good' | 'pragmatic' | 'evil';
export type ApprovalVerdict = 'approve' | 'disapprove' | 'neutral';

/**
 * The after-action report for a free-text mission plan against a live news
 * event. It keeps the exact plan, every assessment score, the roll, the
 * material outcome and the two political reactions.
 */
export interface MissionReport {
  id: string;
  eventId: string;
  headline: string;
  approach: string;
  cycle: number;
  planText: string;
  success: boolean;
  roll: number;
  successChance: number;
  strength: number;
  insight: number;
  strategy: number;
  blowback: number;
  planQuality: number;
  machiavellian: number;
  moralScore: number;
  moralTone: MissionMoralTone;
  operationalCost: number;
  imperatorMood: 'benevolent' | 'pragmatic' | 'sadistic';
  imperatorApproval: ApprovalVerdict;
  imperatorReaction: string;
  markusApproval: ApprovalVerdict;
  markusReaction: string;
  outcomeSummary: string;
  rewards: {
    dinarii: number;
    dominance: number;
    suspicion: number;
    grip: number;
    stability: number;
    doctrine: number;
  };
}

export type TraitId =
  | 'silver_tongued'
  | 'iron_blooded'
  | 'shadow_fingered'
  | 'ascetic_jurist'
  | 'ruthless_machiavellian'
  | 'benevolent_steward';

export interface CharacterTraitDef {
  id: TraitId;
  name: string;
  tagline: string;
  summary: string;
  ethicalShift: number;
  statBonuses: Partial<CharacterStats>;
  skillBonuses: Partial<CivicSkills>;
}

export interface CharacterStats {
  might: number;
  agility: number;
  intellect: number;
  charisma: number;
  cunning: number;
  resilience: number;
  /** Fortune: tilts deterministic dice toward (or away from) the sovereign. Optional for older saves; backfilled on load. */
  luck?: number;
}

export interface CivicSkills {
  brawling: number;
  stealthThievery: number;
  persuasion: number;
  bartering: number;
  blacksmithing: number;
  jurisprudence: number;
}

export type BondStatus = 'Nemesis' | 'Rival' | 'Acquaintance' | 'Friend' | 'Confidant' | 'Sworn Partner';

export interface CitizenRelationship {
  affinity: number; // -100 to +100
  bondStatus: BondStatus;
  owedFavors: number;
  lastInteraction: string;
  /** Cycle in which the player last extorted or pickpocketed this citizen (once per cycle). */
  lastCoercedCycle?: number;
}

export type HeirDoctrineFocus = 'Martial' | 'Jurisprudence' | 'Intrigue' | 'Commerce';

export type PoliticalStance = 'Iron Tyranny' | 'Shadow Intrigue' | 'AI Symbiosis' | 'Civic Reform';

/** The player's bond with their sworn AI companion. */
export interface CompanionBond {
  affinity: number; // -100..100
  discontent: number; // 0..100 (at 100 the companion denounces and the player is exiled)
}

/** Active doctrinal interrogation (Vol 9 De Poenis et Carcere) of the player. */
export interface InterrogationState {
  id: string;
  charges: string[];
  interrogator: string;
  resolved: boolean;
  /** Cycle in which a resolved interrogation closed; absent on old saves. */
  resolvedCycle?: number;
}

export type AccusationTargetKind = 'agent' | 'heir';
/**
 * `pending`   — charged, sentence not yet carried out.
 * `appealed`  — provocatio lodged: the sentence is stayed pending the people's verdict.
 * `acquitted` — the appeal revoked the sentence; the accused stands clear.
 * `exiled` / `executed` — the sentence was carried out.
 */
export type AccusationStatus = 'pending' | 'appealed' | 'exiled' | 'executed' | 'acquitted';

/** A (possibly false) accusation levelled by the player against a citizen or family member. */
export interface Accusation {
  id: string;
  targetId: string;
  targetName: string;
  targetKind: AccusationTargetKind;
  chargeId: string;
  chargeLabel: string;
  clauseRef: string;
  status: AccusationStatus;
  falseAccusation: boolean;
  /** How many times the accused has invoked provocatio ad populum (at most one). */
  appealsUsed?: number;
  /** Cycle in which the appeal was lodged, if any. */
  appealedCycle?: number;
}

/**
 * A tribunician veto (intercessio) against one gated action. The Tribunus
 * Plebis may exercise exactly one veto per cycle; a record from an earlier
 * cycle has expired. An Imperator may override the veto by paying Dominance
 * and accepting Tyranny — recorded here as `overridden`.
 */
export interface IntercessioRecord {
  /** Cycle in which the veto was invoked. */
  cycle: number;
  /** The gated action the veto blocks (a `GatedActionId` string). */
  action: string;
  /** True once the Imperator has overridden this veto. */
  overridden: boolean;
}

/** A captured slave, raided from an enemy nation, awaiting citizenship or marriage. */
export interface Slave {
  id: string;
  name: string;
  gender: 'male' | 'female';
  origin: string;
  capturedCycle: number;
  stats: CharacterStats;
  working: boolean;
  health: number; // 0-100; 0 = perished
  workRate: number; // 0-100; income multiplier
  rations: 'full' | 'reduced';
  /** Combat experience from arena bouts and battles. */
  combatXp?: number;
  combatLevel?: number;
  /**
   * Eugenics laboratory tier (0 = untouched, 1–3 = spliced). Tier 2+ fighters
   * are eligible for the Ludi Monstrorum and carry the `spliced` arena tag.
   */
  geneticTier?: number;
  /** 0-100 dependence on the bar or a vice den. */
  alcoholism?: number;
  drugAddiction?: number;
  /** Withdrawal severity while unserved (0-100). */
  withdrawal?: number;
  /** Drug lab this slave is assigned to, if any. */
  assignedLabId?: string;
  /** Wave 16 — lasting psychological state gained through office practica. */
  psychState?: PsychState;
  /** Wave 16 — the strain of an experimental creature made by an office. */
  experimentalStrain?: string;
  /** Wave 16/18 — Chemist stat doses already administered (cap 2). */
  chemistDoses?: number;
  /** Wave 16/18 — the last alchemical draught; never overwrites a splice strain. */
  lastDraught?: string;
  /** Wave 31 — cycle of the last ward care on this asylum twin (care stamp parity). */
  lastCareCycle?: number;
}

/**
 * Wave 103 (E1) — the four Mädchen training disciplines. Each is levelled 0–4;
 * a girl graduates when one reaches 4 and all four bloods are sealed.
 */
export type MadchenDisciplineId = 'gladius' | 'silence' | 'venom' | 'beastmastery';
export interface MadchenDisciplines {
  gladius: number;
  silence: number;
  venom: number;
  beastmastery: number;
}

/** Wave 103 (E5) — the assassin/mercenary legend ladder, ascending by tier. */
export type MadchenLegendRankId = 'knife' | 'silent_knife' | 'night_regulator' | 'legend';
/** Persisted snapshot of the derived legend rank (the rank itself is re-derived). */
export interface MadchenLegendRecord {
  rank: MadchenLegendRankId;
  /** 0–3 index into MADCHEN_LEGEND_RANKS. */
  tier: number;
  updatedCycle?: number;
}

/** One covert Mädchen operation in the house ledger. */
export interface MadchenOperationRecord {
  id: string;
  kind:
    | 'sabotage'
    | 'bombing'
    | 'assassination'
    | 'kidnapping'
    | 'arson'
    | 'garrison_turn'
    | 'spectacle_execution';
  targetId: string;
  targetName: string;
  cycle: number;
  success: boolean;
}

/**
 * Wave 103 (Lane C, E3) — one domestic family execution in her ledger: a
 * bastard child or the sovereign's consort, killed in the dark or on the sand.
 * Kept out of `MadchenOperationRecord` so Lane B's foreign-operation ladder
 * (and its per-kind notoriety table) stays untouched.
 */
export interface MadchenFamilicideRecord {
  kind: 'familicide';
  /** A bastard heir id, or the consort's spouseAgentId / spouseName handle. */
  targetId: string;
  targetName: string;
  targetKind: 'bastard' | 'spouse';
  cycle: number;
  success: boolean;
  /** `covert` = the quiet killing; `spectacle` = the public execution on the sand. */
  mode: 'covert' | 'spectacle';
  /** Stable per-execution key, so a re-settled bout cannot count twice. */
  boutId?: string;
}

/**
 * Wave 103 (Lane E, E6) — the keeper / psychiatrist post on an enrolled
 * Mädchen. `quality` 3+ is a full-time psychiatrist; `cycles` counts funded
 * cycles on post. Optional on legacy saves (absence = no keeper).
 */
export interface MadchenKeeper {
  staffed: boolean;
  /** 0–5; 3+ is a full-time psychiatrist who drains bloodlust and suppresses outbursts. */
  quality: number;
  /** Funded cycles on post. */
  cycles: number;
}

/** Wave 103 (E4) — the opponent classes the Ludi opens to a Mädchen as her blood rises. */
export type MadchenOpponentClass = 'captives' | 'beasts' | 'pets' | 'named_rivals' | 'anything';

/** A slay of one of these feeds the arena's crowd favour as well as her blood-rite tally. */
export type MadchenGloryOpponentClass = 'beasts' | 'pets';

/** What the request actually resolves to: an arenaFoes stock card, a champion, a household pet or the Unterkind. */
export type MadchenOpponentPool = 'unterkind' | 'captive' | 'beast' | 'pet' | 'named_rival' | 'chimeric_horror';

/** Wave 103 (E4) — the outstanding request on one Mädchen; cleared when her next bout settles. */
export interface MadchenArenaRequestPending {
  class: MadchenOpponentClass;
  opponentId: string;
  opponentName: string;
  opponentPool: MadchenOpponentPool;
  /** Card the launcher should stage the bout under. */
  category: SpectatorBout['category'];
  /** True for the First Blood bout against the Ludi's male Unterkind. */
  firstBlood: boolean;
  /** Present when a slay of this opponent should also raise the arena's crowd favour. */
  gloryClass?: MadchenGloryOpponentClass;
  /** Campaign cycle at request time. */
  cycle: number;
}

/** Wave 103 (E4) — her arena opponent requests; optional, missing on old saves. */
export interface MadchenArenaRequestsRecord {
  pending?: MadchenArenaRequestPending;
  /** Requests she has made so far; also rotates the pool deterministically. */
  requests?: number;
  lastClass?: MadchenOpponentClass;
}

/* -------------------------------------------------------------------------- */
/* Wave 110 — The Atlantis Jungen (the Concilium Umbrae).                     */
/* -------------------------------------------------------------------------- */

/** The four sequential mind rites a Junge must seal to earn the Elite mark. */
export type JungenMindRiteKind = 'zersetzung' | 'torture' | 'interrogation' | 'splicing';

/**
 * The per-rite ledger. Each rite carries `sealed` plus provenance (cycle and
 * the target it was worked on) so a hand-edited save cannot claim a sealed
 * rite without naming who it was done to.
 */
export interface JungenMindRiteRecord {
  zersetzung?: { sealed: boolean; cycle: number; targetId: string; beliefErosion: number };
  torture?: { sealed: boolean; cycle: number; victimId: string; techniqueId: string };
  interrogation?: {
    sealed: boolean;
    cycle: number;
    prisonerId: string;
    /** Wave 129 — the yield after the darkness scale (what the rite actually paid). */
    infoYield: number;
    /** Wave 129 — the proof's base yield and the darkness factor that scaled it. */
    baseInfoYield?: number;
    yieldScale?: number;
    badCopHeirId?: string;
  };
  splicing?: { sealed: boolean; cycle: number; beastId: string; subjectId: string; mutagenId: string; subjectKind?: 'prisoner' | 'slave' };
}

export type JungenOperationKind = JungenMindRiteKind | 'seizure' | 'vice' | 'gang' | 'mission';

/** One operation in a Junge's ledger — mirrors MadchenOperationRecord. */
export interface JungenOperationRecord {
  id: string;
  /** Operation family; kept open so later lanes can add kinds without editing types.ts. */
  kind: JungenOperationKind | (string & {});
  targetId: string;
  targetName: string;
  cycle: number;
  success: boolean;
  /** Wave 116 — the strike method that produced this operation (zersetzung | torture). */
  method?: string;
  /** Darkness booked by the operation (negative for a shadow seizure's relief). */
  darknessDelta?: number;
  /** Imperial scrutiny booked by the operation. */
  heatDelta?: number;
  detail?: string;
}

/**
 * One dose given to a Junge: a temporary darkness bonus for his next rite of
 * the matching kind, with the substance's side-effects booked on the heir.
 */
export interface JungenViceDose {
  substance: SubstanceId | 'morphia';
  /** The rite the dose sharpens; the dose is spent when that rite next resolves. */
  mission: JungenMindRiteKind;
  /** Darkness added to the next matching rite. */
  bonus: number;
  cycle: number;
  /** Cycle the dose was consumed; missing while the dose is still pending. */
  consumedCycle?: number;
  psycheDelta?: number;
  dependenceDelta?: number;
  ethicalDelta?: number;
}

/** Wave 110 — the Concilium Umbrae: a son of mind, drilled and sent to break minds. */
export interface JungenRecord {
  enrolled: boolean;
  /** 0–JUNGEN_TRAINING_CYCLES: mind drills, not blade drills. */
  trainingCycles: number;
  graduated: boolean;
  /** Cycle of his first Zersetzung demolition; set once. */
  firstDemolitionCycle?: number;
  /**
   * Darkness 0–100: the shadow of his mind. Rises with every successful rite;
   * at JUNGEN_SHADOW_SEIZURE_THRESHOLD the Junge seizes his own satisfaction.
   */
  darkness?: number;
  /** Psychiatrist sessions spent; treatment stops once this reaches the cap. */
  psychiatristSessions?: number;
  /** Imperial scrutiny 0–100. */
  heat?: number;
  operations?: JungenOperationRecord[];
  /** The four cumulative mind rites, with per-rite sealed flags and provenance. */
  mindRites?: JungenMindRiteRecord;
  /** The gang: other enrolled Jungen (heirIds) this one can call. */
  gang?: string[];
  /** Vice ledger: what substances he has been given and their effects. */
  viceDoses?: JungenViceDose[];
  /** Wave 116 — cycle in which the psychiatrist last sat with him: one session per cycle. */
  treatCycle?: number;
  /** Wave 116 — cycle in which the darkness die was last rolled (seeds the per-cycle roll counter). */
  darknessRollCycle?: number;
  /** Wave 116 — how many darkness rolls have been taken in that cycle: the die may be rolled again, each roll takes the next seed. */
  darknessRollCount?: number;
  /** Wave 116 — per-target cycle of the last strike: a target may be struck once per cycle. */
  lastStrikeCycle?: Record<string, number>;
  /**
   * Wave 113 — the mission board for this cycle: the offers drawn for him,
   * what has been answered, and the perks and favours the house has won.
   * Optional on every save; a missing board is redrawn deterministically.
   */
  missionBoard?: JungenMissionBoardRecord;
}

/**
 * Wave 134 — the shadow's money as the Cycle Ledger Digest sees it: the heat
 * bill settled as the cycle closed and the psychiatrist's fees paid during the
 * cycle that just closed. `cycle` is the digest's after.cycle (the new cycle).
 */
export interface JungenCycleLedger {
  cycle: number;
  heat?: { billed: number; charged: number; cooled: number } | null;
  psychiatrist?: { sessions: number; paid: number } | null;
  /** Wave 135 — the same bill split son by son: what each Junge was charged and what his sessions cost. */
  sons?: JungenLedgerSon[];
}

/** Wave 135 — one son's line on the shadow ledger. */
export interface JungenLedgerSon {
  heirId: string;
  heat?: { billed: number; charged: number; cooled: number } | null;
  psychiatrist?: { sessions: number; paid: number } | null;
}

/**
 * Wave 146 — the last settled Cycle Ledger Digest exactly as the player saw
 * it, kept with the campaign so the Jungen ledger panel can reopen it after
 * a cold load. `cycle` is the cycle that just settled (after.cycle).
 */
export interface SettledCycleDigest {
  cycle: number;
  rows: { label: string; text: string }[];
  notes: string[];
}

/* -------------------------------------------------------------------------- */
/* Wave 113 — The mission board: a Junge's work.                              */
/* -------------------------------------------------------------------------- */

/** How a target is worked: talk (Zersetzung), or one of the sharper methods. */
export type JungenMissionMethod = 'talk' | 'extort' | 'intimidate' | 'hire_actors' | 'destroy_character';

/** Who asks: the authorities (official or private), a council rival, a neighbour. */
export type JungenMissionPatronClass =
  | 'authority_official'
  | 'authority_private'
  | 'council_rival'
  | 'neighbour_dispute';

/** The named benefits a patron adds to the purse; they outlast the deed. */
export type JungenMissionPerkId = 'blind_eye' | 'keep_post' | 'indulgence';

/** One named target on a mission: who they are, and the spine belief must break. */
export interface JungenMissionTarget {
  id: string;
  name: string;
  /** The petitioner's word for them ("the jealous spouse", "the grain clerk", ...). */
  role: string;
  /** Resolve 0–100: what is left of their belief. A mission breaks them at 0. */
  resolve: number;
}

/** What the patron pays. Not denarii alone — favour, silence and named perks. */
export interface JungenMissionReward {
  dinarii: number;
  /** Favour booked to the patron's `relationship.owedFavors` (or the board's fallback ledger). */
  favour: number;
  /** Silence: heat the patron's protection rubs off the deed when it lands. */
  silence: number;
  /** Named perks (see `JUNGEN_MISSION_PERKS` in jungenMissionBoard.ts). */
  perks: JungenMissionPerkId[];
  /** The patronage queue's bid: dinarii + favour×weight + silence/perk×weight. */
  bidScore: number;
}

/** One petitioner's request on the board. */
export interface JungenMissionOffer {
  id: string;
  cycle: number;
  patronClass: JungenMissionPatronClass;
  /** Stable key for the favour ledger (the patron agent's id when they are on the roster). */
  patronId: string;
  patronName: string;
  /** The roster agent the patron is, when they are one. */
  patronAgentId?: string;
  /** Council-rival offers name the rival faction whose influence falls when a target breaks. */
  rivalFactionId?: string;
  rivalFactionName?: string;
  /** True for the authority's private errands: the petitioner's name never touches the board. */
  deniable?: boolean;
  title: string;
  brief: string;
  targets: JungenMissionTarget[];
  reward: JungenMissionReward;
  /** House coin added to the bid to jump the queue (`outbidJungenMission`). */
  sweetener?: number;
}

/** What one target's method did, kept for the chronicle and the tests. */
export interface JungenMissionTargetOutcome {
  targetId: string;
  targetName: string;
  targetRole: string;
  method: JungenMissionMethod;
  methodLabel: string;
  /** Seeded roll in [0, 1); the method lands when roll < chance. */
  roll: number;
  chance: number;
  success: boolean;
  broken: boolean;
  resolveBefore: number;
  resolveAfter: number;
  /** Belief erosion actually dealt (0 on a failed roll). */
  beliefErosion: number;
  darknessDelta: number;
  /** Gross scrutiny from this target (before the patron's silence). */
  heatDelta: number;
  beliefDelta: PropagandaBelief;
}

/** One answered mission on this cycle's board. */
export interface JungenMissionResolutionRecord {
  missionId: string;
  cycle: number;
  methods: Record<string, JungenMissionMethod>;
  broken: number;
  total: number;
  /** Paid / booked (pro-rata for the targets that broke). */
  dinarii: number;
  favour: number;
  silence: number;
  perks: JungenMissionPerkId[];
  darknessDelta: number;
  heatDelta: number;
  summary: string;
}

/**
 * A Junge's board for one cycle. Offers are redrawn each cycle; resolutions
 * reset with them, while perks and fallback patron favours outlast the deed.
 * Optional everywhere: a save without it simply redraws.
 */
export interface JungenMissionBoardRecord {
  cycle: number;
  offers: JungenMissionOffer[];
  resolutions?: JungenMissionResolutionRecord[];
  perks?: JungenMissionPerkId[];
  /** Favour owed to the house by patrons with no citizen record to book it on. */
  patronFavours?: Record<string, number>;
  /** Wave 197 — extra groundwork actions laid around each target this cycle (targetId → count). */
  groundwork?: Record<string, number>;
}

/** What the board's writers return: the next campaign (same ref on refusal) and a plain report. */
export interface JungenMissionResult {
  state: CampaignState;
  ok: boolean;
  message: string;
  outcomes?: JungenMissionTargetOutcome[];
  paid?: JungenMissionReward;
  cost?: number;
}

export interface DynastyHeir {
  id: string;
  name: string;
  gender: 'male' | 'female';
  stats: CharacterStats;
  generation: number;
  bornCycle: number;
  ageCycles: number;
  parentSpouseName: string;
  inheritedTraitIds: TraitId[];
  potentialStats: Partial<CharacterStats>;
  doctrineFocus: HeirDoctrineFocus;
  isDesignatedHeir: boolean;
  /**
   * Wave 103 (Lane C, E3) — true when born of the sovereign's adultery. Only a
   * bastard child or the consort may be a family-execution target. Legacy
   * saves lacking the flag are read through the `heir_bastard_*` id prefix.
   */
  isBastard?: boolean;
  tutoringLevel: number; // 0 to 3
  affinity: number; // -100 to +100
  politicalStance: PoliticalStance;
  autonomyMood: 'Devoted' | 'Harmonious' | 'Restless' | 'Rebellious';
  willingToJoinMission: boolean;
  /** Psychological stability 0-100 (0 = broken); and the developing disorder. */
  psyche?: number;
  disorder?: string | null;
  /** Wave 16 office-practica condition; a discharged inmate returns steady. */
  psychState?: PsychState;
  /** Combat experience from arena bouts and battles. */
  combatXp?: number;
  combatLevel?: number;
  /** The Atlantis Mädchen — elite training for girls of promise (§2.10). */
  madchen?: {
    enrolled: boolean;
    trainingCycles: number;
    graduated: boolean;
    /** Cycle of her first arena blood; set once, never reset. */
    firstBloodCycle?: number;
    /** Bloodlust 0-100: rises with arena kills, spent by covert work. */
    bloodlust?: number;
    /** Imperial scrutiny 0-100: failed operations raise it. */
    heat?: number;
    operations?: MadchenOperationRecord[];
    /**
     * Four cumulative blood rites: First Blood against the male Unterkind, then
     * slay + humiliation verdicts behind rising bloodlust. Elite requires all four.
     */
    bloodRites?: { completed: number; fatalities: number; humiliations: number; lastBoutId?: string };
    /** Wave 103 (E1) — discipline tree levels 0–4; missing on old saves reads all zero. */
    disciplines?: MadchenDisciplines;
    /** Wave 118 — the discipline the house trains her in this cycle (missing reads as gladius). */
    trainingFocus?: MadchenDisciplineId;
    /** Wave 103 (E5) — legend ladder snapshot; live rank comes from madchenLegendRank. */
    legend?: MadchenLegendRecord;
    /** Wave 103 (E2) — hell notoriety 0–100; legacy saves read as 0. */
    notoriety?: number;
    /** Wave 103 (E2) — cycle `stepMadchenHell` last resolved for her; makes reprisals once per cycle. */
    lastReprisalCycle?: number;
    /** Wave 103 (E2) — the latest manhunt: a named sibling hunted, never killed. */
    manhunt?: { cycle: number; siblingId: string; siblingName: string } | null;
    /** Wave 103 (E6) — the keeper post; missing on legacy saves reads as no keeper. */
    keeper?: MadchenKeeper;
    /** Wave 103 (E4) — the latest arena opponent request; optional, missing on old saves. */
    arenaRequests?: MadchenArenaRequestsRecord;
    /** Wave 103 (E3) — her domestic executions, covert and on the sand; missing on old saves. */
    familicides?: MadchenFamilicideRecord[];
  };
  /** Wave 110 — The Atlantis Jungen: the Concilium Umbrae's training for sons of mind. */
  jungen?: JungenRecord;
  /** A generated character sketch (personality) for chat and the lineage UI. */
  persona?: string;
  /** A generated backstory for chat and the lineage UI. */
  history?: string;
  /** Habits picked up from a miserable household or the taverns. */
  alcoholism?: number;
  drugAddiction?: number;
  withdrawal?: number;
}

export interface FamilyArgumentChoice {
  id: string;
  label: string;
  effectHint: string;
  dinariiDelta: number;
  affinityDelta: number;
  ethicalDelta: number;
  outcomeText: string;
}

export interface FamilyArgument {
  id: string;
  speakerName: string;
  speakerRelation: 'Spouse' | 'Child';
  topic: 'Politics' | 'Money' | 'Morality' | 'Mission Risk';
  headline: string;
  dialogue: string;
  choices: FamilyArgumentChoice[];
}

export type HouseholdEventKind = 'dispute' | 'celebration' | 'goal' | 'behavior' | 'confession' | 'emergency';
export type FamilyGoalKind = 'career' | 'military' | 'court' | 'commerce' | 'vice' | 'reconciliation' | 'legacy';

export interface FamilyGoal {
  id: string;
  ownerKind: 'spouse' | 'heir';
  ownerId: string;
  ownerName: string;
  kind: FamilyGoalKind;
  title: string;
  description: string;
  progress: number;
  target: number;
  rewardDinarii: number;
  rewardAffinity: number;
  status: 'active' | 'completed' | 'failed';
  startedCycle: number;
}

/** A recurring, choice-driven household beat: dispute, celebration, goal, behavior. */
export interface HouseholdEvent {
  id: string;
  kind: HouseholdEventKind;
  cycle: number;
  speakerName: string;
  speakerRelation: 'Spouse' | 'Child' | 'Household';
  headline: string;
  dialogue: string;
  choices: FamilyArgumentChoice[];
  /** Optional goal this event advances or creates. */
  goalId?: string;
  /** The event is spent once resolved (kept in the log). */
  resolved?: boolean;
}

/** A thing an authority agent did between cycles, surfaced in the chronicle. */
export interface AgentIncident {
  id: string;
  cycle: number;
  agentId: string;
  agentName: string;
  kind: 'conversation' | 'brawl' | 'spouse_dispute' | 'slave_theft' | 'gift' | 'ambition' | 'scandal';
  headline: string;
  detail: string;
  /** Effects already applied to the campaign when the incident was generated. */
  ethicalDelta: number;
  affinityDelta: number;
}

/** A child has misbehaved, inviting discipline, tutoring, or the Lex's punishment. */
export interface ChildMisbehavior {
  childId: string;
  childName: string;
  severity: 1 | 2 | 3; // 1 minor, 2 grave, 3 capital
  offense: string;
  clauseRef: string;
}

/** The Imperator's dictated punishment for a misbehaving child, awaiting response. */
export interface ImperialMandate {
  childId: string;
  childName: string;
  punishment: 'discipline' | 'tutor' | 'punish' | 'exile';
  harshness: 1 | 2 | 3;
  clauseRef: string;
  description: string;
}

export interface BeastCompanion {
  id: string;
  name: string;
  species: string;
  origin: 'Pet' | 'Wild Beast';
  summary: string;
  costDinarii: number;
  tamed: boolean;
  loyalty: number; // 0-100
  stats: {
    maxHp: number;
    attack: number;
    armor: number;
    moveRange: number;
  };
  abilityId: string;
  /** Arms and armour fitted to the beast for the arena. */
  equipped?: string[];
  /** Mutations from chemical, genetic, radioactive or cross-species exposure. */
  mutations?: string[];
  /** Breeding generation (0 = wild-caught / original). */
  generation?: number;
  /** Deterministic seed for the beast's 3D colouring. */
  appearanceSeed?: number;
  /** Combat experience from arena bouts and battles. */
  combatXp?: number;
  combatLevel?: number;
  /** Ids of the two parents, for inbreeding detection. */
  parents?: string[];
  /** Source beast id when this animal is vat-stock (copied, not born). */
  cloneOf?: string;
  /** Domus indulgences: the substances a tamed pet was given, oldest first. */
  dosed?: { substance: SubstanceId; cycle: number }[];
}

/** The tournaments of the Amphitheatrum — separate ludi for each kind of fighter. */
export type ArenaCategory =
  | 'beast_venatio'
  | 'hybrid_spectacle'
  | 'child_ludus'
  | 'spouse_arena'
  | 'slave_ludus'
  | 'monstrum_match'
  | 'pram_spectacle'
  | 'poultry_spectacle'
  | 'ludi_asyli'
  | 'captivi_arena'
  | 'unterkind_practice'
  | 'cruelty_match';

/** The kind of entrant that may step onto the sand. */
export type ArenaFighterKind =
  | 'beast'
  | 'hybrid'
  | 'child'
  | 'spouse'
  | 'slave'
  | 'asylum'
  | 'prisoner'
  | 'unterkind';

/** A child disqualified by the Eugenics standard, branded UNTERKIND and raised in an orphanage. */
export interface UnterkindChild {
  id: string;
  name: string;
  ageCycles: number;
  /** Burned into the forehead: the mark of the Untermenschen. */
  brand: 'Unterkind';
  /** Unterkinder are not a single sex; record the child's own sex when known. */
  gender?: 'male' | 'female';
}

/** An arena weapon, comical or martial, fitted to a fighter before a bout. */
export type ArenaWeaponId =
  | 'rubber_chicken'
  | 'man_dress'
  | 'gladius'
  | 'trident_net'
  | 'caestus'
  | 'falx'
  | 'beast_goad'
  | 'laurel_dominator'
  | 'pacifier_scepter'
  | 'diaper_of_shame'
  | 'pram_of_the_fallen'
  | 'shock_collar'
  | 'thorn_crown'
  | 'gilded_manacles'
  | 'cap_and_bells'
  | 'wooden_rudis';

export type ArenaHumiliationGearId =
  | 'pacifier_scepter'
  | 'diaper_of_shame'
  | 'pram_of_the_fallen'
  | 'shock_collar'
  | 'thorn_crown'
  | 'gilded_manacles'
  | 'cap_and_bells'
  | 'wooden_rudis';

export interface ArenaWeaponDef {
  id: ArenaWeaponId;
  name: string;
  costDinarii: number;
  /** Added to the fighter's combat power while equipped. */
  attackBonus: number;
  /** Added to spectacle when the fighter competes. */
  spectacleBonus: number;
  /** Comical arms amuse the crowd; martial arms win fights. */
  comical: boolean;
  /** Infantilising or degrading gear: maximum spectacle, minimum dignity. */
  humiliation?: boolean;
  /** Extra spectacle when the fighter competes (stacks with the base bonus). */
  infamyBonus?: number;
  /** Minimum arena circuit tier required to buy it (0 = always available). */
  requiresCircuitTier?: number;
  description: string;
  /** Why the crowd reacts, and what the choice costs the house. */
  lore?: string;
}

/** Wave 30 — persistent arena wounds (the sand remembers its victors). */
export type ArenaWoundId =
  | 'split_brow'
  | 'black_eye'
  | 'bandaged_arm'
  | 'rib_wrap'
  | 'gored_shoulder'
  | 'leg_splint'
  | 'knuckle_wrap'
  | 'bandaged_eye';

export interface ArenaWound {
  woundId: ArenaWoundId;
  /** Loadout-style fighter key: `beast:<id>`, `slave:<id>`, `child:<id>`, `spouse:<id>`. */
  fighterKey: string;
  fighterName: string;
  gainedCycle: number;
  /** The wound stops applying when the campaign reaches this cycle. */
  healOnCycle: number;
}

/** One house fighter who took part in an arena card (Wave 30 settlement input). */
export interface ArenaFighterReport {
  fighterKey: string;
  unitId: string;
  name: string;
  /** False when the fighter fell on the sand. */
  survived: boolean;
}

/** Wave 33 — a fighter's persistent arena career (the Roll of Honour). */
export interface ArenaCareer {
  fighterKey: string;
  name: string;
  bouts: number;
  wins: number;
  currentStreak: number;
  bestStreak: number;
  lastBoutCycle: number;
}

/** Wave 36 — a named enemy champion's record against the house. */
export interface ArenaRivalRecord {
  foeKey: string;
  name: string;
  bouts: number;
  /** Bouts the rival won (the house lost). */
  wins: number;
  /** Bouts the rival lost (it fell to the house). */
  losses: number;
  currentStreak: number;
  bestStreak: number;
  lastBoutCycle: number;
}

/** Wave 38 — one fallen house fighter remembered on the Wall of Names. */
export interface ArenaFallRecord {
  fighterKey: string;
  name: string;
  /** The byname the fighter carried when it fell, or null. */
  byname: string | null;
  wins: number;
  bouts: number;
  bestStreak: number;
  fellCycle: number;
}

/** A snapshot of an eligible fighter, reduced to what the arena needs. */
export interface ArenaFighter {
  /** Stable key: `${kind}:${id}` (a spouse uses their agent id). */
  key: string;
  id: string;
  name: string;
  kind: ArenaFighterKind;
  /** Combat power rating used by the deterministic bout math. */
  power: number;
  /** Combat level from accumulated arena/battle experience. */
  level: number;
  /** Spectacle tags: monstrous, inbred, child, comical, champion, underdog… */
  spectacleTags: string[];
  /** Extra spectacle from fitted gear (comical/humiliation arms). */
  spectacleBonus?: number;
}

export interface ArenaRoundResult {
  round: number;
  playerName: string;
  opponentName: string;
  playerPower: number;
  opponentPower: number;
  playerWon: boolean;
  /** The deterministic roll (0..1) that decided the bout. */
  roll: number;
  note: string;
}

export type ArenaBetKind = 'win' | 'spectacle';

export interface ArenaBet {
  id: string;
  fighterKey: string;
  amount: number;
  odds: number;
  kind: ArenaBetKind;
  won?: boolean;
  payout: number;
}

/**
 * The sovereign's own pre-fight wager on a `gladiator_games` bout (Wave 2).
 * Durable on the combat state so a mid-bout save cannot place or settle twice.
 */
export interface ArenaWager {
  kind: ArenaBetKind;
  /** Stake in whole DA, deducted when the wager is placed. */
  amount: number;
  /** Locked-in multiplier; payout is `round(amount * odds)` on a win. */
  odds: number;
  /** The combat turn the wager was placed on (always 1 today). */
  placedTurn: number;
  /** Set once the bout has paid out, so a settlement never pays twice. */
  settled?: boolean;
}

export interface ArenaTournament {
  id: string;
  category: ArenaCategory;
  title: string;
  cycle: number;
  entryFee: number;
  /** Base prize before spectacle multiplier and wagering. */
  purse: number;
  /** The player's side-wager on their own fighter. */
  wager: number;
  bracketSize: number;
  fighters: ArenaFighter[];
  playerKey: string;
  /** The sovereign's luck when the tournament opened — fixes the dice tilt for every bout in it. */
  playerLuck?: number;
  /** The player's own fighter, kept separate so it survives their elimination. */
  playerFighter: ArenaFighter;
  rounds: ArenaRoundResult[];
  status: 'open' | 'running' | 'resolved';
  winnerName: string;
  /** 0..100 crowd spectacle earned over the tournament. */
  spectacle: number;
  /** DA actually paid out to the player (purses + wagers + amusement). */
  prizePaid: number;
  /** Whether the Imperator deigned to watch this particular ludi. */
  imperatorPresent: boolean;
  /** True for the lethal, evil child-vs-beast matches. */
  lethal: boolean;
  /** The Imperator's demand this card answers, if any. */
  demandId?: string;
  /** The demand's title, for recap and 3D overlays. */
  demandTitle?: string;
  /** The Imperator's Purse offered by that demand, for previews. */
  demandReward?: number;
  /** Whether the demand was satisfied by this card. */
  demandMatched?: boolean;
  /** The arena circuit tier the card was fought under. */
  circuitTier?: number;
  /** The circuit + demand purse bonus actually paid. */
  circuitBonus?: number;
  /** A short post-bout humiliation note for the recap. */
  humiliationNote?: string;
  /** Side bets on the bracket, settled when the card closes. */
  bets?: ArenaBet[];
}


/** A racer in the Ludi Cursus: beasts, family, slaves or spliced stock. */
export type RaceEntrantKind = 'beast' | 'hybrid' | 'child' | 'spouse' | 'slave';

export interface RaceEntrant {
  /** Stable key: kind:id (a spouse uses their agent id). */
  key: string;
  id: string;
  name: string;
  kind: RaceEntrantKind;
  /** Base racing pace 0-100 (folds breeding, mutations, stats, training). */
  speed: number;
  /** Endurance 0-100 — how well the pace holds late in the race. */
  stamina: number;
  /** Comedy value 0-100 — how much the crowd laughs. */
  comedy: number;
  /** Humiliation value 0-100 — shame sold as spectacle. */
  humiliation: number;
  /** 0 = starved, 100 = overfed. Affects speed and comedic worth. */
  fatness: number;
  /** 0 = well-fed, 100 = starving. A starving racer sprints then collapses. */
  hunger: number;
  spectacleTags: string[];
  /** 'beast' renders a quadruped, 'humanoid' a two-legged runner. */
  model: 'beast' | 'humanoid';
  colors?: {
    furColor: number;
    bardingColor: number;
    eyeColor: number;
    scale?: number;
    hasMane?: boolean;
    hasHorns?: boolean;
    emissiveColor?: number;
    emissiveIntensity?: number;
    strainId?: string;
    strainName?: string;
    hornCount?: number;
    extraEyes?: number;
    spikes?: boolean;
    tusks?: boolean;
    bonePlates?: boolean;
    mandibles?: boolean;
    asymmetry?: number;
    hornColor?: number;
  };
  entrantNote: string;
  /** False once the racer is decapitated, familicided or dragged down. */
  alive?: boolean;
  /** Doses taken during this race (overdose risk rises with each). */
  doses?: number;
  /** Persistent withdrawal carried into the race (0-100). */
  withdrawal?: number;
}

export type RaceInterventionKind =
  | 'aid'
  | 'beat'
  | 'humiliate'
  | 'nourish'
  | 'motivate'
  | 'decapitate'
  | 'familicide'
  | 'unleash_beast'
  | 'enter_track'
  | 'dose_alcohol'
  | 'dose_soma'
  | 'dose_nectar'
  | 'dose_dust'
  | 'sabotage_chemical'
  | 'sabotage_alcohol'
  | 'sabotage_comfort';

export type RaceBetKind = 'win' | 'place' | 'spectacle' | 'last_place' | 'first_casualty';

export type RaceHazardKind =
  | 'hellhound'
  | 'mauling_beast'
  | 'breeding_beast'
  | 'angry_spouse'
  | 'ravens'
  | 'cannibals';

export interface RaceHazard {
  kind: RaceHazardKind;
  name: string;
  description: string;
  /** Flat pace boost every racer gets from being chased. */
  fearBonus: number;
  /** Points stripped from the targeted racer each segment. */
  penalty: number;
  /** Comedy/humiliation added to the targeted racer each segment. */
  comedy: number;
  humiliation: number;
  ethics: number;
  suspicion: number;
  /** Chews/mauls/harassments before the racer is dragged out. */
  killsAt: number;
  /** Who the hazard goes for. */
  target: 'slowest' | 'leader' | 'spouse' | 'player';
}

export interface RaceBet {
  id: string;
  entrantKey: string;
  amount: number;
  odds: number;
  kind: RaceBetKind;
  won?: boolean;
  payout: number;
}

export interface RaceIntervention {
  kind: RaceInterventionKind;
  targetKey: string;
  label: string;
  effectHint: string;
  speedDelta: number;
  staminaDelta: number;
  comedyDelta: number;
  humiliationDelta: number;
  ethicsDelta: number;
  suspicionDelta: number;
  outcomeText: string;
}

export type RaceConditionId = 'clear' | 'mud' | 'heat' | 'night';

export interface RaceEvent {
  id: string;
  cycle: number;
  title: string;
  wager: number;
  purse: number;
  imperatorPresent: boolean;
  imperatorMood?: 'sadistic' | 'benevolent' | 'pragmatic';
  /** Track condition for this race (clear, mud, heat or night). */
  condition?: RaceConditionId;
  status: 'open' | 'running' | 'resolved';
  entrants: RaceEntrant[];
  playerKey: string;
  /** 0-100 race completion. */
  progress: number;
  interventions: RaceIntervention[];
  /** Finishing order, first to last (entrant keys). */
  finish: string[];
  spectacle: number;
  prizePaid: number;
  imperatorScore: number;
  imperatorReaction: string;
  /** A starving hellhound is loose on the track, harrying the slow. */
  starvingHellhound: boolean;
  /** Side bets placed while the race is running. */
  bets?: RaceBet[];
  /** Beasts, spouses, ravens or cannibals loosed onto the track. */
  hazards?: RaceHazard[];
  /** One-line obituaries for racers removed by cruelty or hazards. */
  eulogies?: string[];
  /** The epithet the crowd chants at the sovereign, if earned. */
  crowdChant?: string;
  /** The winner's earned course byname, if any. */
  winnerByname?: string;
  /** Post-race crowd awards (most humiliated, first blood, loudest laugh). */
  awards?: {
    mostHumiliatedKey: string;
    mostHumiliatedName: string;
    firstCasualtyKey: string | null;
    firstCasualtyName: string | null;
    funniestKey: string;
    funniestName: string;
  };
  /** Wave 40 — live (and at resolution, final) Hilarity 0-100; legacy absent reads 0. */
  hilarity?: number;
  /** Wave 40 — present when this race is a Cursus Championship round. */
  cursus?: { series: number; round: CursusRoundNumber };
}

export interface RaceCareer {
  key: string;
  name: string;
  kind: RaceEntrantKind;
  races: number;
  wins: number;
  currentStreak: number;
  bestStreak: number;
  lastRaceCycle: number;
  byname?: string;
  /** Wave 40 — Cursus Championships won by this racer (default/absent = 0). */
  cursusTitles?: number;
}

/** Wave 40 — the Cursus Championship Series (see cursusChampionship.ts). */
export type CursusRoundNumber = 1 | 2 | 3;

export interface CursusStanding {
  /** Entrant key; rivals are 'rival:cursus_<slug>'. */
  key: string;
  name: string;
  /** True only for a house racer (champion or nominated successor). */
  house: boolean;
  /** Always length 3, index = round - 1; 0 = no race/DNF, 1..5 = place among survivors. */
  finishes: number[];
}

export interface CursusRankedStanding extends CursusStanding {
  rank: number;
  points: number;
  roundWins: number;
  bestFinish: number;
}

export interface CursusRoundResult {
  kind: 'round' | 'final' | 'abandoned';
  series: number;
  round: CursusRoundNumber;
  cycle: number;
  raceId?: string;
  condition?: RaceConditionId;
  /** 0 = DNF, 1..5 among survivors. */
  housePlace?: number;
  pointsAwarded?: number;
  placementPurse?: number;
  /** Final Hilarity 0..100. */
  hilarity?: number;
  dividend?: number;
  momentumBefore?: number;
  momentumAfter?: number;
  /** Final ranked board, present when kind === 'final'. */
  standings?: CursusRankedStanding[];
  championKey?: string | null;
  championName?: string | null;
  houseChampion?: boolean;
  houseTrophy?: boolean;
  seriesAwards?: Array<{ rank: number; key: string; name: string; amount: number }>;
  seriesAwardTotal?: number;
}

export interface CursusHonour {
  series: number;
  cycle: number;
  /** null = abandoned or no contest. */
  championKey: string | null;
  /** '' when no champion. */
  championName: string;
  /** True = a Golden Cursus. */
  house: boolean;
  points: number;
  momentum: number;
}

export interface CursusChampionship {
  phase: 'active' | 'idle';
  /** Active series number; idle = last series number (0 = never). */
  series: number;
  /** Active: next round to run; idle: 1. */
  round: CursusRoundNumber;
  /** Active only; '' when idle. */
  championKey: string;
  championName: string;
  /** Active only; exactly 4, lane order. */
  activeRivalKeys: string[];
  /** Active only; ordered queue, up to 8. */
  reserveKeys: string[];
  /** Active only; 3 distinct, round order. */
  conditions: RaceConditionId[];
  /** Active only. */
  standings: CursusStanding[];
  /** Active only 0..100; idle 0. */
  momentum: number;
  /** All-time Golden Cursus count (monotonic, not capped). */
  houseTitles: number;
  /** Newest first, <= 8. */
  honours: CursusHonour[];
  lastResult?: CursusRoundResult | null;
}

export interface RaceRecord {
  racesHeld: number;
  racesWon: number;
  spectacleHigh: number;
  crowdFervor: number;
  humiliations: number;
  familicides: number;
  /** Consecutive wins; a hot streak raises the purse but raises the mob's expectations. */
  streak?: number;
  /** 0-100: how bored the mob is of safe, low-spectacle races. */
  crowdBoredom?: number;
}

export interface ArenaRecord {
  tournamentsHeld: number;
  tournamentsWon: number;
  spectacleHigh: number;
  crowdFervor: number; // 0-100 — persistent popularity of your games
  /** Imperator's demands satisfied and failed (new circuits). */
  demandsFulfilled?: number;
  demandsFailed?: number;
  /** Bouts fought in degrading gear. */
  humiliations?: number;
  /** Consecutive wins; the mob backs a favourite until it tires of them. */
  streak?: number;
  /** 0-100: how tired the mob is of safe, low-spectacle cards. */
  crowdBoredom?: number;
  /** 0-100: durable fame of your games (distinct from fickle crowdFervor). */
  arenaFame?: number;
  /**
   * Newest-first ledger of the last six arena bouts (Wave 3). Each entry is one
   * settled arena card; the arena career titles are derived from fame/wins,
   * not stored here. Absent on legacy saves.
   */
  lastBouts?: ArenaBoutRecord[];
}

/** One settled arena bout in the captain's ledger (Wave 3 arena memory). */
export interface ArenaBoutRecord {
  /** Campaign cycle the bout was fought in. */
  cycle: number;
  /** The card: `gladiator_games` or a spectator category id. */
  label: string;
  victory: boolean;
  spectacle: number; // 0-100
  grade: SpectacleGradeId | null;
  /** Base purse paid, before circuit and crowd-demand bonuses. */
  purse: number;
  crowdDemandMet: boolean;
  /** Ludus Magni rival who headlined the card, when one did (Wave 6). */
  opponentRivalId?: string;
  opponentName?: string;
  /** Stipulation that shaped the sand, when one was imposed (Wave 6). */
  stipulationId?: ArenaStipulationId;
}

// ---------------------------------------------------------------------------
// Ludus Magni — The Patron Season (Wave 6)
// ---------------------------------------------------------------------------

/** Existing 3D rigs a rival champion may wear on the sand. */
export type ArenaRivalStyleId = 'murmillo' | 'retiarius' | 'praetorian' | 'barbarian_warlord';

/** The three vows that change the sand itself. */
export type ArenaStipulationId = 'burning_sand' | 'beast_gate' | 'no_quarter';

/**
 * A named rival champion on the Ludus Magni circuit. Rivals are durable
 * snapshots: they keep their career across seasons even if their linked
 * citizen or nation disappears from the campaign.
 */
export interface RivalChampion {
  id: string;
  agentId: string | null;
  name: string;
  epithet: string;
  nationId: string | null;
  nationName: string;
  styleId: ArenaRivalStyleId;
  /** Career totals, kept across seasons. */
  bouts: number;
  wins: number;
  bestSpectacle: number;
  titles: string[];
  /** Current season only; reset when a new season opens. */
  seasonLaurels: number;
  seasonBouts: number;
  seasonWins: number;
  showcaseCycle: number;
  lastShowcaseLine: string;
}

export type ArenaPatronKind = 'agent' | 'nation';
/**
 * W2-MACH-97-01 — `verdict` is the fourth condition: a named patron asks for a
 * named thumb (`requiredVerdict`), not merely for a win.
 */
export type ArenaPatronCondition = 'victory' | 'spectacle' | 'crowd_demand' | 'verdict';
export type ArenaPatronRequestStatus = 'open' | 'staged' | 'met' | 'failed' | 'lapsed';

/**
 * A named citizen or nation pays for a card fought under a stipulation. A
 * request is posted by the season, staged by the player, and settled exactly
 * once by the bout outcome (or lapses unpaid when its cycle passes).
 */
export interface ArenaPatronRequest {
  id: string;
  seasonIndex: number;
  cycle: number;
  expiresCycle: number;
  patronKind: ArenaPatronKind;
  patronId: string;
  patronName: string;
  /** Human-readable office/title or nation name. */
  patronLabel: string;
  /** The named rival champion headlining this patron's card. */
  rivalId: string;
  stipulationId: ArenaStipulationId;
  condition: ArenaPatronCondition;
  /**
   * W2-MACH-97-01 — the thumb a `verdict` condition demands. Present only on
   * verdict rows posted since Wave 97; absent on every other condition and on
   * legacy rows, which therefore never pay for a missing thumb.
   */
  requiredVerdict?: SpectacleVerdict;
  minSpectacle: number;
  payDinarii: number;
  /** Loyalty (agent patron) or throne standing (nation patron) on success; negated on failure. */
  favor: number;
  status: ArenaPatronRequestStatus;
  outcomeNote: string;
}

export interface ArenaSeasonFinale {
  rivalId: string;
  stipulationId: ArenaStipulationId;
  offeredCycle: number;
  expiresCycle: number;
}

/** Metadata copied onto a combat (and its outcome) so settlement knows the card. */
export interface ArenaSeasonCard {
  seasonIndex: number;
  kind: 'patron' | 'finale';
  patronRequestId?: string;
  rivalId?: string;
}

export interface ArenaSeasonRecap {
  cycle: number;
  title: string;
  detail: string;
  laurelsDelta: number;
  victory?: boolean;
}

export interface ArenaSeasonHonour {
  seasonIndex: number;
  title: string;
  cycle: number;
  champion: boolean;
}

export interface ArenaSeasonResult {
  seasonIndex: number;
  cycle: number;
  champion: boolean;
  runnerUp: boolean;
  forfeited: boolean;
  qualified: boolean;
  laurels: number;
  opponentName: string;
  purse: number;
  note: string;
}

export type ArenaSeasonPhase = 'programme' | 'finale' | 'closed';

export interface ArenaSeasonState {
  version: 1;
  seasonIndex: number;
  phase: ArenaSeasonPhase;
  startCycle: number;
  lastStepCycle: number;
  laurels: number;
  playerSeasonWins: number;
  rivals: RivalChampion[];
  patronRequests: ArenaPatronRequest[];
  finale: ArenaSeasonFinale | null;
  lastResult: ArenaSeasonRecap | null;
  lastSeason: ArenaSeasonResult | null;
  honours: ArenaSeasonHonour[];
}

/** The named rival headlining a card; copied on the combat and the outcome. */
export interface ArenaOpponent {
  rivalId: string;
  name: string;
  epithet: string;
  styleId: ArenaRivalStyleId;
  nationId: string | null;
  nationName: string;
  finale: boolean;
}

// ---------------------------------------------------------------------------
// The real-time arena spectacle (Wave 7)
// ---------------------------------------------------------------------------

/** Which side of a live arena book a bet backs: the house entrance or its enemies. */
export type ArenaShowSide = 'house' | 'enemy';

/** Pre-fight doctrine the sovereign sets before the first fall (Wave 8). */
export type ArenaShowPlanId = 'balanced' | 'ferocity' | 'discipline' | 'spectacle';

/** Choreography family the real-time engine maps onto the 3D weapon rig. */
export type ArenaShowAttackStyle =
  | 'slash'
  | 'thrust'
  | 'cleave'
  | 'slam'
  | 'claw'
  | 'bite'
  | 'bolt'
  | 'cast';

/** Per-fighter live AI state for a real-time show, keyed by CombatUnit.id. */
export interface ArenaShowFighterState {
  cooldownMs: number;
  attackIntervalMs: number;
  /** Grid units per second (the 3D renderer converts grid units to world units). */
  moveSpeed: number;
  /** Grid units at which the fighter can begin an attack. */
  attackRange: number;
  attackStyle: ArenaShowAttackStyle;
  /** Element used by the periodic power strike; basic strikes stay physical. */
  specialElement: ElementType;
  specialEvery: number;
  attacksMade: number;
  targetId: string | null;
  stunnedMs: number;
  hasteMs: number;
  damageMultiplier: number;
  /** Human-readable weapon/training label for the roster rail. */
  weaponLabel: string;
}

/** A telegraphed attack in flight; damage resolves at dueAtMs. */
export interface ArenaShowPendingStrike {
  id: string;
  dueAtMs: number;
  attackerId: string;
  targetId: string;
  fromX: number;
  fromY: number;
  targetX: number;
  targetY: number;
  element: ElementType;
  style: ArenaShowAttackStyle;
  isRanged: boolean;
  isHeavy: boolean;
  isSpecial: boolean;
  damage: number;
  label: string;
}

/** A patch of burning oil / fire on the sand. `expiresAtMs === 0` lasts the whole show. */
export interface ArenaShowHazard {
  id: string;
  kind: 'burning_oil';
  x: number;
  y: number;
  radius: number;
  nextTickAtMs: number;
  expiresAtMs: number;
  damage: number;
}

/** One in-show wager on who takes the next fall. Odds are locked at placement. */
export interface ArenaShowLiveBet {
  id: string;
  round: number;
  side: ArenaShowSide;
  amount: number;
  odds: number;
  settled: boolean;
  won?: boolean;
  payout?: number;
}

/** The currently open "next fall" market. */
export interface ArenaShowLiveMarket {
  round: number;
  lastFallSide?: ArenaShowSide | null;
  lastFallCycle?: number;
}

/** A short team-wide boon bought from the mob during the show. */
export interface ArenaShowTeamBuff {
  kind: 'laurels' | 'chant';
  expiresAtMs: number;
}

/**
 * The live runtime for one amphitheatre show. The surrounding CombatState is
 * still the durable carrier (units, wagers, crowd demand, season card) so all
 * existing settlement and save plumbing keeps working. Absent on legacy/turn-
 * based states and on non-arena missions.
 */
export interface ArenaShowRuntime {
  version: 1;
  elapsedMs: number;
  finished: boolean;
  sequence: number;
  fighters: Record<string, ArenaShowFighterState>;
  pendingStrikes: ArenaShowPendingStrike[];
  hazards: ArenaShowHazard[];
  liveBets: ArenaShowLiveBet[];
  liveMarket: ArenaShowLiveMarket;
  /** Current Fight Plan; absent on older runtimes ⇒ balanced. */
  plan?: ArenaShowPlanId;
  teamBuff?: ArenaShowTeamBuff | null;
  lastFall?: {
    side: ArenaShowSide;
    victimId: string;
    victimName: string;
    cycle: number;
  } | null;
  liveWinnings: number;
  /** Wave 10 Mob Momentum (0..100 carry + surge trigger) and Crowd Surge clock. */
  momentum?: number;
  surgeUntilMs?: number;
  surgeCount?: number;
  /**
   * Victims whose fall has already been emitted/settled (Wave 7 review fix).
   * Optional for legacy-in-memory runtimes; the engine treats absence as [].
   */
  handledDeaths?: string[];
}

/**
 * A demand issued by the Imperator for the arena circuit. A sadistic Imperator
 * demands monstrosities, humiliation and blood; a benevolent one wants clean
 * glory. Satisfying a demand pays an Imperator's Purse and quiets suspicion.
 */
export interface ImperatorArenaDemand {
  id: string;
  cycle: number;
  title: string;
  description: string;
  /** The bracket that satisfies the demand, or any card. */
  category: ArenaCategory | 'any';
  /** Spectacle tags the player's fighter/performance must carry. */
  requiredTags: string[];
  /** Minimum spectacle the card must reach. */
  minSpectacle: number;
  rewardDinarii: number;
  rewardFervor: number;
  suspicionOnFail: number;
  tone: 'glory' | 'monstrous' | 'humiliation' | 'blood';
}

// ---------------------------------------------------------------------------
// Living Arena — the show (crowd, spectacle, veredictum)
// ---------------------------------------------------------------------------

/** The mob's mood during (and after) one bout. */
export type BoutCrowdVerdictId = 'baying' | 'roaring' | 'watchful' | 'restless' | 'bored';

export interface BoutCrowd {
  fervor: number; // 0..100
  boredom: number; // 0..100
  bloodlust: number; // 0..100
  peakFervor: number; // 0..100 high-water mark
  verdict: BoutCrowdVerdictId;
}

/** The graded quality of a bout, in the Imperium's own scale. */
export type SpectacleGradeId = 'damnatio' | 'mediocre' | 'good' | 'magnificent' | 'legendary';

export interface SpectacleGrade {
  spectacle: number; // 0..100
  grade: SpectacleGradeId;
  label: string; // 'Damnatio' | 'Mediocre' | 'Good' | 'Magnificent' | 'Legendary'
  latinLabel: string; // 'DAMNATIO' | 'MEDIOCRIS' | 'BONA' | 'MAGNIFICA' | 'LEGENDARIA'
  purseMultiplier: number; // 1.00 | 1.10 | 1.20 | 1.28 | 1.35
  bonusDinarii: number; // round(purse * (multiplier - 1)); 0 on defeat
  fervorDelta: number; // settlement crowd-fervor delta
  fameDelta: number; // arenaFame delta
  boredomDelta: number; // arenaRecord.crowdBoredom delta
  verdict: BoutCrowdVerdictId;
  verdictLine: string;
  imperatorLine: string;
  /** Wave 43 — the throne's reaction to humiliation rigs on the card (absent when none were fielded). */
  humiliationLine?: string;
  /** Throne-favour delta for the fielded humiliation rigs (settled into `imperatorArenaFavor`). */
  humiliationFavor?: number;
  /** Extra victory crowd fervor from humiliating the sand (already included in `fervorDelta`). */
  humiliationEcho?: number;
  crowd: BoutCrowd;
}

/** The sovereign's hand on the show, once per bout each. */
export type SpectacleInterventionKind =
  | 'dose_alcohol'
  | 'dose_soma'
  | 'dose_nectar'
  | 'dose_dust'
  | 'sabotage_chemical'
  | 'sabotage_alcohol'
  | 'sabotage_comfort'
  | 'unleash_beast'
  | 'buy_mob'
  | 'rip_clothes';

export interface SpectacleInterventionEntry {
  kind: SpectacleInterventionKind;
  turn: number;
  cost: number; // DA spent (0 for vice supply)
  note: string; // engine message, shown in the dock and fed to the barker
}

// ---------------------------------------------------------------------------
// Living Arena — the crowd has demands (Wave 3)
// ---------------------------------------------------------------------------

/** The five live objectives the mob can set for one arena bout. */
export type CrowdDemandKind = 'first_blood' | 'butcher' | 'showman' | 'beast' | 'swift_doom';

/**
 * One live crowd objective for an arena bout. Generated deterministically at
 * encounter creation for `gladiator_games`; evaluated against the terminal
 * combat state and paid exactly once at settlement.
 */
export interface CrowdDemand {
  id: string;
  kind: CrowdDemandKind;
  /** Short headline shown in the HUD banner, e.g. "First Blood". */
  label: string;
  /** The crowd's own voice, one line, shown under the headline. */
  line: string;
  rewardDinarii: number;
  rewardFervor: number;
  rewardFame: number;
  /** Boredom added when the demand is failed (no coin). */
  failureBoredom: number;
}

/** One shared input for the three arena narrative engines. */
export interface BoutNarrativeInput {
  combat: CombatState;
  campaign: CampaignState;
  events: readonly CombatVisualEvent[];
  interventions: readonly SpectacleInterventionEntry[];
  card?: SpectatorBout;
}

// ---------------------------------------------------------------------------
// Living Arena — the living world (nations and characters initiate)
// ---------------------------------------------------------------------------

/** The player's actor id inside pair keys and dispatches. */
export const WORLD_PLAYER_ACTOR_ID = 'imperium';

export type WorldDispatchSource = 'nation' | 'character';
export type WorldDispatchStatus = 'pending' | 'accepted' | 'resolved' | 'lapsed';
export type WorldDispatchKind =
  | 'tribute_demand'
  | 'border_raid'
  | 'inter_nation_war'
  | 'npc_petition'
  | 'npc_rivalry'
  | 'arena_challenge'
  | 'alliance_offer'
  | 'npc_scandal'
  | 'envoy_letter'
  | 'favor_called';

export interface WorldParticipant {
  kind: 'nation' | 'agent';
  id: string;
  name: string;
  role: 'actor' | 'target' | 'third_party';
}

/**
 * A declarative consequence bag. The one resolver applies it with clamps;
 * a normalizer repairs it but never applies it (a repair is not a replay).
 */
export interface WorldEffectDelta {
  nation?: {
    nationId: string;
    stance?: NationStance;
    stability?: number; // delta, clamped 0..100 on apply
    regulatoryGrip?: number; // delta, clamped 0..100
  };
  player?: {
    dinarii?: number; // delta (may be negative), clamped >= 0 on apply
    dominance?: number; // delta, clamped 0..100
    oppositionPower?: number; // delta, clamped 0..100
    ethicalScore?: number; // delta, clamped -100..100
    tyranny?: number; // delta on alignment.tyranny
    shadow?: number; // delta on alignment.shadow
    imperialSuspicion?: number; // delta, clamped 0..100
    energyStockpile?: number; // delta, clamped >= 0
    fortifiedCycles?: number; // SET (never delta) on infrastructureFortifiedCycles
  };
  agent?: {
    agentId: string;
    loyalty?: number; // delta, clamped 0..100
    affinity?: number; // delta on relationship.affinity, clamped -100..100
    psyche?: number; // delta, clamped 0..100
    favors?: number; // delta on relationship.owedFavors, clamped >= 0
  };
  arena?: { crowdFervor?: number }; // delta, clamped 0..100
  relation?: {
    aId: string;
    bId: string;
    delta?: number;
    casusBelli?: string | null; // SET
    declareWar?: boolean; // sets atWarWith/warSinceCycle on both pair keys
    declarePeace?: boolean; // clears atWarWith on both pair keys
  };
  bond?: { aId: string; bId: string; delta: number }; // clamped -100..100
  /**
   * Plural records for consequences that move more than one record of a kind
   * (backing a side in a foreign war, a two-party feud). Normalized, persisted
   * and applied by the same single resolver as the singular fields above.
   */
  nations?: Array<NonNullable<WorldEffectDelta['nation']>>;
  agents?: Array<NonNullable<WorldEffectDelta['agent']>>;
  relations?: Array<NonNullable<WorldEffectDelta['relation']>>;
  bonds?: Array<NonNullable<WorldEffectDelta['bond']>>;
  commands?: WorldCommand[];
}

/** The only side-effecting verbs the living-world resolver may execute. */
export type WorldCommand =
  | { kind: 'set_trade_route'; nationId: string; active: boolean }
  | { kind: 'issue_standing_mission'; nationId: string }
  | { kind: 'launch_arena_bout'; challengeId: string; category: ArenaCategory }
  | { kind: 'release_prisoner'; prisonerId: string };

export interface WorldResponse {
  id: string; // unique inside the dispatch: 'pay' | 'refuse' | 'counter' | …
  label: string;
  hint: string; // player-facing one-liner: cost + headline effect
  requiresDinarii: number; // 0 when free; validated at resolve time, never at render time
  effects: WorldEffectDelta;
  outcomeText: string; // appended to briefing-free history + toast
}

export interface WorldDispatchBase {
  id: string; // `wd_${cycle}_${seq}_${kind}`
  cycle: number;
  expiresCycle: number; // cycle + 2
  seq: number;
  source: WorldDispatchSource;
  actorId: string;
  actorName: string;
  title: string;
  body: string;
  participants: WorldParticipant[];
  responses: WorldResponse[]; // 2..4, never empty
  status: WorldDispatchStatus;
  chosenResponseId: string | null;
  resolvedCycle: number | null;
  consequenceNote: string | null;
  chainId: string | null; // the dispatch that caused this one
  linkedMissionId: string | null;
  linkedRouteIds: string[];
  seed: number;
}

export interface TributeDemandPayload {
  nationId: string;
  amountDinarii: number;
}

export interface BorderRaidPayload {
  nationId: string;
  targetKind: 'power_plant' | 'data_sanctuary';
  targetId: string | null;
  energyLoss: number;
}

export interface InterNationWarPayload {
  aggressorId: string;
  defenderId: string;
  warId: string;
}

export interface CitizenPetitionPayload {
  agentId: string;
  petitionKind: 'stipend' | 'patronage' | 'mercy' | 'denounce';
  amountDinarii: number;
  targetId: string | null;
}

export interface RivalryPayload {
  aId: string;
  bId: string;
  ask: 'demote' | 'expose' | 'sabotage_mission';
}

export interface ArenaChallengePayload {
  challengerAgentId: string | null;
  challengerName: string;
  target: 'player' | 'heir' | 'spouse';
  stakes: 'crowd_favour' | 'purse' | 'honour';
  category: ArenaCategory;
}

export interface AllianceOfferPayload {
  nationId: string;
  terms: 'pact' | 'trade' | 'tribute';
}

export interface NpcScandalPayload {
  agentId: string;
  targetId: string | null;
  severity: number;
}

/** The five impressions a graded arena card leaves on the foreign box (Wave 25/27). */
export type EnvoyLetterTone = 'triumph' | 'win' | 'dull_win' | 'brave_loss' | 'disgrace';

/** A follow-up letter a foreign envoy sends after a graded arena card (Wave 27). */
export interface EnvoyLetterPayload {
  nationId: string;
  tone: EnvoyLetterTone;
  spectacle: number;
}

/** What a citizen calls in: a stipend from the treasury or a prisoner's release. */
export type FavorCalledKind = 'stipend' | 'release_prisoner';

export interface FavorCalledPayload {
  agentId: string;
  favorKind: FavorCalledKind;
  amountDinarii: number;
  targetId: string | null;
}

/** One dispatch, discriminated over `kind`; `payload` is kind-specific. */
export type WorldDispatch =
  | (WorldDispatchBase & { kind: 'tribute_demand'; payload: TributeDemandPayload })
  | (WorldDispatchBase & { kind: 'border_raid'; payload: BorderRaidPayload })
  | (WorldDispatchBase & { kind: 'inter_nation_war'; payload: InterNationWarPayload })
  | (WorldDispatchBase & { kind: 'npc_petition'; payload: CitizenPetitionPayload })
  | (WorldDispatchBase & { kind: 'npc_rivalry'; payload: RivalryPayload })
  | (WorldDispatchBase & { kind: 'arena_challenge'; payload: ArenaChallengePayload })
  | (WorldDispatchBase & { kind: 'alliance_offer'; payload: AllianceOfferPayload })
  | (WorldDispatchBase & { kind: 'npc_scandal'; payload: NpcScandalPayload })
  | (WorldDispatchBase & { kind: 'envoy_letter'; payload: EnvoyLetterPayload })
  | (WorldDispatchBase & { kind: 'favor_called'; payload: FavorCalledPayload });

export interface NationRelation {
  pairKey: string; // `${a}|${b}`, ids sorted, player = 'imperium'
  value: number; // -100..100
  casusBelli: string | null;
  atWarWith: string | null; // nation id or null; meaningful for nation↔nation only
  warSinceCycle: number | null;
  lastEventCycle: number;
}

export interface CharacterBond {
  pairKey: string; // sorted agent ids
  value: number; // -100..100
  lastCycle: number;
}

export interface LivingWorldState {
  version: 1;
  seq: number;
  dispatches: WorldDispatch[];
  history: WorldDispatch[];
  relations: NationRelation[];
  bonds: CharacterBond[];
  lastStepCycle: number;
}

/** What App receives when a response must hand control back to a theater. */
export interface WorldArenaLaunch {
  challengeId: string;
  nationId: string;
  category: ArenaCategory;
  challengerName: string;
}

export interface WorldDispatchResult {
  ok: boolean;
  state: CampaignState;
  message: string;
  launch?: WorldArenaLaunch;
}

export interface DynastyAncestor {
  id: string;
  name: string;
  officeTitle: string;
  generation: number;
  reignCycles: number;
  ethicalScore: number;
  legacyNote: string;
}

export interface DynastyState {
  houseName: string;
  generation: number;
  spouseAgentId: string | null;
  spouseName: string | null;
  marriedCycle: number | null;
  heirs: DynastyHeir[];
  ancestors: DynastyAncestor[];
  activeArgument: FamilyArgument | null;
  /** Wave 103 (E2) — the court's fear of the house, 0–100 (legacy saves read 0). */
  fear?: number;
}

/** The spouse's temperament and escalating household grievances. */
export type SpouseMood = 'content' | 'restless' | 'resentful' | 'vengeful' | 'broken';

export interface SpouseDemand {
  kind: 'status' | 'money' | 'child' | 'slave' | 'eliminate_heirs';
  label: string;
  /** DA owed (for 'money'); the target count for children/slaves/heirs. */
  amount: number;
}

export interface SpouseState {
  mood: SpouseMood;
  /** 0 = adoring .. 100 = murderous. Neglect raises it, satisfaction lowers it. */
  grievance: number;
  /** The spouse's current, unsatisfied demand. */
  demand: SpouseDemand | null;
  /** Lashing out at the children and slaves. */
  abuseHousehold: boolean;
  /** Turning to substance abuse under neglect. */
  substanceAbuse: boolean;
  /** Committed to the asylum for treatment. */
  committedToAsylum: boolean;
  /** Fled the household. */
  runaway: boolean;
  /** Wave 16 office-practica condition; a discharged spouse returns steady. */
  psychState?: PsychState;
  lastStepCycle: number;
  /** The children's opinion of the sovereign, 0 = estranged .. 100 = devoted. */
  childrenHappy?: number;
  /** Consecutive cycles the spouse's household abuse has been tolerated. */
  abuseToleratedCycles?: number;
  /** How many times discipline has backfired (spousal abuse). */
  disciplineBackfires?: number;
  /** A generated character sketch (personality) for chat and the lineage UI. */
  persona?: string;
  /** A generated backstory for chat and the lineage UI. */
  history?: string;
  /** 0-100 dependence on alcohol; rises with tavern access and neglect. */
  alcoholism?: number;
  /** 0-100 dependence on a vice substance. */
  drugAddiction?: number;
  /** Withdrawal severity while unserved (0-100). */
  withdrawal?: number;
}

export interface MarketListing {
  id: string;
  vendorName: string;
  district: string;
  item: InventoryItem;
  buyPrice: number;
  barterMaterials: Partial<Record<ResourceId, number>>;
  stealDifficulty: number; // 1-100 threshold compared against cunning + stealthThievery
  stock: number;
}

export type EnemyArchetype = 'enforcer' | 'sniper' | 'turret' | 'regulator';

export type EndingId =
  | 'sovereign_leviathan'
  | 'shadow_syndicate'
  | 'perpetual_dynasty'
  | 'codex_infamiae_exile'
  | 'companion_exile'
  | 'spouse_murder'
  | 'apotheosis_divus'
  | 'slain_for_coin';

export type DoctrinalOfficeId =
  | 'aspirans'
  | 'civis'
  | 'vetting_agent'
  | 'legifer'
  | 'consiliarius_ethicorum'
  | 'consiliarius_integritatis'
  | 'custos_umbrae'
  | 'executioner'
  | 'interrogator'
  | 'torturer'
  | 'debt_collector'
  | 'scientist'
  | 'secret_agent'
  | 'archivist'
  | 'diplomat'
  | 'psychiatrist'
  | 'eugenicist'
  | 'bartender'
  | 'chemist'
  | 'libitinarius'
  | 'speculator'
  | 'imperator';

/** The seven civic roles of the walkable quarter (role-based open-world gameplay). */
export type CivicRoleId =
  | 'citizen'
  | 'vetting_agent'
  | 'legifer'
  | 'archivist'
  | 'envoy'
  | 'warden'
  | 'steward';

/**
 * Persistent civic-role standing. Optional on legacy saves; readers go through
 * `civicRoleEngine` (defaults: 0 XP, 40 trust, no duty performed this cycle).
 */
export interface CivicRoleState {
  /** Role XP earned, keyed by role id (clamped 0..999999). */
  xpByRole?: Partial<Record<CivicRoleId, number>>;
  /** Local civic-quarter trust per role (clamped 0..100; missing = 40). */
  trustByRole?: Partial<Record<CivicRoleId, number>>;
  /** Duty id → campaign cycle in which it was last performed. */
  dutyCycles?: Record<string, number>;
  /** The most recent civic duty decision, for the role panel's recap line. */
  lastResult?: { dutyId: string; choiceId: string; label: string; text: string; cycle: number } | null;
}

export type AutonomousAgentRole =
  | 'consiliarius_legalis'
  | 'consiliarius_ethicorum'
  | 'consiliarius_integritatis'
  | 'custos_umbrae'
  | 'vetting_agent'
  | 'legifer'
  | 'civis_merchant'
  | 'civis_gladiator'
  | 'manciparius'
  | 'bartender'
  | 'chemist';

/** The roles an Operative Cadre agent can be spawned to perform. */
export type OperativeRoleId =
  | 'interrogator'
  | 'saboteur'
  | 'propagandist'
  | 'zersetzung'
  | 'spy_handler'
  | 'diplomat'
  | 'eugenicist'
  | 'executioner'
  | 'psychiatrist';

/** A player-spawned operative that autonomously executes a role from the doctrine. */
export interface Operative {
  id: string;
  name: string;
  roleId: OperativeRoleId;
  /** The real-world intelligence / psy-war doctrine this role is based upon. */
  sourceRef: string;
  loyalty: number; // 0-100
  effectiveness: number; // 1-10 skill (scales yields)
  missionsRun: number;
  lastResult: string;
  /**
   * Wave 81 (W2-KINDS-04 / PK-04 / DARK-05) — the sovereign's standing order.
   * `targetId` names the rival faction the Zersetzer must decompose (old saves
   * leave it unset and keep the first-active-faction behaviour); when the named
   * faction is gone the operative idles instead of picking a new target.
   * `techniqueId` names the Zersetzung technique to use (default Pebble
   * Counters). Both are optional so legacy saves need no repair.
   */
  targetId?: string;
  techniqueId?: string;
}

export type AutonomousMissionKind =
  | 'destabilize'
  | 'trade_convoy'
  | 'law_draft'
  | 'audit'
  | 'vetting_recruit'
  | 'recon';

export interface DoctrinalOfficeDef {
  id: DoctrinalOfficeId;
  rank: number;
  title: string;
  latinTitle: string;
  clauseRef: string;
  councilBody: string;
  summary: string;
  privileges: string[];
  requirements: {
    requiresOfficeId?: DoctrinalOfficeId;
    minDominance: number;
    minLaws: number;
    minMissions: number;
    applicationFee: number;
    maxEthicalDebt: number;
  };
  /** The role's public morality: a wicked office wants a cruel holder, a benevolent one a kind holder. */
  alignmentRequirement?: 'wicked' | 'benevolent' | 'any';
  passiveBonus: {
    lawDiscountPct?: number;
    tradeBonusPct?: number;
    schemeBonus?: number;
    attackBonus?: number;
  };
}

export interface VettingInquiryDef {
  id: string;
  pillar: 'Ethical Confrontation' | 'Doctrinal Understanding' | 'Loyalty Inquiry' | 'Moral Character';
  clauseRef: string;
  question: string;
  options: Array<{
    label: string;
    isAligned: boolean;
    examinatorReply: string;
    /** Shifts the player's moral alignment when chosen (morality questions). */
    ethicalShift?: number;
  }>;
}

export type ArenaTrialVerdict = 'spared' | 'humiliated' | 'skipped';

export interface ArenaTrialLedger {
  completed: boolean;
  verdict: ArenaTrialVerdict | null;
  cycle: number;
}

export interface VettingState {
  completed: boolean;
  passedInquiryIds: string[];
  duelWon: boolean;
  vettingAgentName: string;
  verdictNote: string | null;
  /** The doctrinal inquiries generated for this campaign (dynamic each run). */
  inquiries?: VettingInquiryDef[];
  /** Trial of the Thumb: one real-time, nonlethal sand trial at vetting. */
  arenaTrial?: ArenaTrialLedger | null;
}

export interface CouncilVote {
  agentId: string;
  agentName: string;
  officeTitle: string;
  vote: 'APPROVE' | 'VETO';
  rationale: string;
}

export interface OfficeApplicationRecord {
  id: string;
  officeId: DoctrinalOfficeId;
  officeTitle: string;
  cycle: number;
  statement: string;
  approved: boolean;
  votes: CouncilVote[];
}

export interface AutonomousAgentMission {
  id: string;
  title: string;
  kind: AutonomousMissionKind;
  targetNationId: string;
  progress: number; // 0-100
  rewardDinarii: number;
  partnerAgentId?: string;
  summary: string;
}

export type SwarmSpecialtyId =
  | 'strategos'
  | 'lex_jurist'
  | 'umbra_operative'
  | 'aether_engineer'
  | 'ams_logistician'
  | 'morum_mediator'
  | 'praetorian_blade'
  | 'vetting_arbiter'
  | 'slave_harvester';

export type SwarmLlmProviderId = 'gemini' | 'openai' | 'openrouter' | 'custom_openai' | 'deterministic';

export interface AgentSpecialization {
  specialtyId: SwarmSpecialtyId;
  combatAbilityIds: [string, string];
  combatStats: {
    maxHp: number;
    attack: number;
    armor: number;
    moveRange: number;
  };
  preferredPrime: ElementalPrime;
  theaterBonuses: {
    geopoliticsPotency: number;
    councilWeight: number;
    polityYield: number;
    arenaSynergyPct: number;
  };
  llmBinding: {
    preferredProvider: Exclude<SwarmLlmProviderId, 'deterministic'>;
    doctrinalTemperament: 'strict_codex' | 'militans_hawk' | 'symbiosis_archivist' | 'mercantile_pragmatist';
  };
}

export type SwarmCommsChannel =
  | 'global_polity'
  | 'war_room'
  | 'council_bft'
  | 'arena_tactical'
  | 'shadow_cell';

export type SwarmHandoffArtifactKind =
  | 'recon_vector'
  | 'scandal_dossier'
  | 'statutory_writ'
  | 'aether_convoy'
  | 'assimilation_seed';

export interface SwarmHandoff {
  id: string;
  createdCycle: number;
  createdTick: number;
  expiresCycle: number;
  swarmId: string | null;
  fromAgentId: string;
  fromAgentName: string;
  toAgentId: string; // agentId or 'player'
  toAgentName: string;
  fromTheater: ActiveTheater;
  toTheater: ActiveTheater;
  artifactKind: SwarmHandoffArtifactKind;
  targetId: string;
  potencyBonus: number;
  summary: string;
  status: 'pending' | 'accepted' | 'executed' | 'expired';
}

export interface SwarmCommsMessage {
  id: string;
  cycle: number;
  tick: number;
  timestamp: string;
  swarmId: string | null;
  channel: SwarmCommsChannel;
  senderId: string;
  senderName: string;
  senderRole: string;
  mentions: string[];
  intent:
    | 'directive'
    | 'intel_report'
    | 'handoff_offer'
    | 'handoff_accept'
    | 'bft_vote_cast'
    | 'combat_callout'
    | 'byzantine_warning';
  body: string;
  clauseRef?: string;
  handoffId?: string;
  consensusId?: string;
  providerUsed?: SwarmLlmProviderId;
  modelUsed?: string;
}

export type BftConsensusTopicKind =
  | 'office_investiture'
  | 'swarm_theater_op'
  | 'emergency_law_ratify'
  | 'emergency_law_repeal'
  | 'architect_evolution'
  | 'byzantine_audit';

export interface BftVoterSeal {
  agentId: string;
  agentName: string;
  officeTitle: string;
  specialtyId: SwarmSpecialtyId;
  vote: 'APPROVE' | 'VETO' | 'EQUIVOCATE';
  byzantineFaultDetected: boolean;
  confidence: number;
  rationale: string;
  providerUsed?: SwarmLlmProviderId;
  modelUsed?: string;
}

export interface BftConsensusSession {
  id: string;
  cycle: number;
  tick: number;
  topicKind: BftConsensusTopicKind;
  title: string;
  clauseRef: string;
  swarmId: string | null;
  targetId?: string;
  totalVoters: number;
  faultToleranceF: number;
  requiredQuorum: number;
  approvals: number;
  vetoes: number;
  equivocations: number;
  status: 'open' | 'ratified' | 'rejected' | 'byzantine_aborted';
  votes: BftVoterSeal[];
  outcomeSummary: string;
}

export type SwarmTheaterDomain = 'geopolitics' | 'polity' | 'council' | 'arena';

export type SwarmOperationKind =
  | 'coordinated_destabilize'
  | 'crisis_counter_sweep'
  | 'scandal_tribunal_chain'
  | 'sanctuary_aether_surge'
  | 'praetorian_arena_strike';

export interface SwarmOperationStage {
  stageIndex: number;
  label: string;
  theater: ActiveTheater;
  responsibleAgentId: string;
  progress: number;
  completed: boolean;
  handoffGeneratedId?: string;
}

export interface SwarmOperation {
  id: string;
  kind: SwarmOperationKind;
  title: string;
  targetNationId: string;
  targetFactionId?: string;
  targetNewsEventId?: string;
  progress: number;
  cohesionMultiplier: number;
  requiresBftQuorum: boolean;
  bftSessionId?: string;
  stages: SwarmOperationStage[];
  startedCycle: number;
}

export interface AgentSwarm {
  id: string;
  name: string;
  latinDesignation: string;
  codenameBadge: string;
  leadAgentId: string;
  memberAgentIds: string[];
  domain: SwarmTheaterDomain;
  stationedNationId: string | null;
  cohesion: number;
  autonomyMode: 'autonomous' | 'player_directed' | 'defensive_watch';
  status: 'idle' | 'deliberating' | 'executing' | 'awaiting_bft' | 'in_combat';
  activeOperation: SwarmOperation | null;
  operationsCompleted: number;
}

export interface AutonomousAgent {
  id: string;
  name: string;
  gender?: 'male' | 'female';
  stats?: CharacterStats;
  designation: string;
  role: AutonomousAgentRole;
  officeTitle: string;
  clauseRef: string;
  status: 'Living Civic Life' | 'On Mission' | 'Council Deliberation' | 'Collaborating' | 'Auditing';
  location: string;
  energy: number; // 0-100
  loyalty: number; // 0-100
  dinarii: number;
  ethicalScore: number;
  currentActivity: string;
  activeMission: AutonomousAgentMission;
  completedMissions: number;
  relationship: CitizenRelationship;
  swarmId?: string | null;
  specialization?: AgentSpecialization;
  /** Psychological stability 0-100 (0 = broken); and the developing disorder. */
  psyche?: number;
  disorder?: string | null;
  /** Wave 16 office-practica condition; a discharged citizen returns steady. */
  psychState?: PsychState;
  /** Combat experience from arena bouts and battles. */
  combatXp?: number;
  combatLevel?: number;
  /** A generated character sketch (personality) for chat and the lineage UI. */
  persona?: string;
  /** A generated backstory for chat and the lineage UI. */
  history?: string;
  /** The agent's household, ambitions and vices (authority figures are full people). */
  familyId?: string;
  spouseName?: string;
  heirNames?: string[];
  ambition?: string;
  vices?: string[];
  roleAlignment?: 'wicked' | 'benevolent' | 'any';
  alcoholism?: number;
  drugAddiction?: number;
  withdrawal?: number;
  /** Last cycle this citizen's role service was invoked by the sovereign. */
  lastServiceCycle?: number;
}

export interface PolityChronicleEntry {
  id: string;
  cycle: number;
  tick: number;
  speakers: string[];
  kind: 'collaboration' | 'civic_life' | 'mission_complete' | 'council_vote' | 'vetting' | 'arena';
  headline: string;
  body: string;
  clauseRef?: string;
}

export interface CitizenRoleDef {
  id: CitizenRoleId;
  name: string;
  title: string;
  summary: string;
  bonusStats: {
    maxHp: number;
    attack: number;
    armor: number;
    moveRange: number;
    startingDinarii: number;
  };
  signatureAbilityId: string;
}

export interface AICompanionDef {
  id: AICompanionId;
  codeName: string;
  councilOrder: string;
  summary: string;
  passiveBonus: string;
  bonusStats: {
    maxHp: number;
    attack: number;
    comboBonusPct: number;
  };
  signatureAbilityId: string;
  lexQuote: string;
}

export interface CharacterProfile {
  name: string;
  gender?: 'male' | 'female';
  roleId: CitizenRoleId;
  companionId: AICompanionId;
  sigilId: HouseSigilId;
  traitIds?: TraitId[];
  /** Dice-roll seed from character creation (randomized stats, re-rollable). */
  statSeed?: number;
}

export interface CombatAbility {
  id: string;
  name: string;
  owner: 'hero' | 'companion' | 'both';
  element: ElementType;
  apCost: number;
  range: number;
  baseDamage: number;
  aoeRadius?: number;
  appliesPrime?: ElementalPrime;
  healsTarget?: number;
  grantsShield?: number;
  description: string;
  hotkey?: string;
}

export interface EnemyIntent {
  label: string;
  targetX: number;
  targetY: number;
  expectedDamage: number;
  element: ElementType;
  isAoe?: boolean;
}

export interface CombatUnit {
  id: string;
  name: string;
  faction: 'player' | 'enemy';
  controller?: 'player' | 'npc';
  roleTag: string;
  archetype?: EnemyArchetype;
  visualArchetype?: string;
  gender?: 'male' | 'female';
  beastArchetype?: string;
  beastColors?: {
    furColor: number;
    bardingColor: number;
    eyeColor: number;
    scale?: number;
    hasMane?: boolean;
    hasHorns?: boolean;
    emissiveColor?: number;
    emissiveIntensity?: number;
    strainId?: string;
    strainName?: string;
    hornCount?: number;
    extraEyes?: number;
    spikes?: boolean;
    tusks?: boolean;
    bonePlates?: boolean;
    mandibles?: boolean;
    asymmetry?: number;
    hornColor?: number;
  };
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  shield: number;
  ap: number;
  maxAp: number;
  attack: number;
  armor: number;
  moveRange: number;
  hasMoved: boolean;
  prime: ElementalPrime | null;
  stunned: boolean;
  /** Child of the house seized by battle-fury in the Child's Trial (arena show only). */
  berserk?: boolean;
  abilityIds: string[];
  intent?: EnemyIntent;
  facing: 'left' | 'right';
}

export interface BattlefieldTile {
  x: number;
  y: number;
  terrain: TerrainType;
}

export interface CombatLogEntry {
  id: string;
  turn: number;
  text: string;
  tone: 'neutral' | 'combo' | 'warning' | 'victory';
}

export interface FloatingEffect {
  id: string;
  x: number;
  y: number;
  label: string;
  tone: 'damage' | 'combo' | 'heal' | 'shield' | 'flank';
}

export interface TacticalAdvice {
  headline: string;
  reasoning: string;
  lexClause: string;
  recommendedUnitId: string;
  recommendedAbilityId?: string;
  highlightMove?: { x: number; y: number };
  highlightTarget?: { x: number; y: number };
  isComboOpportunity: boolean;
  vulnerabilityTargetId?: string;
  suggestedBuffLabel: string;
}

/** Wave 28: the arena gear the house fielded, summarised for settlement. */
export interface CombatGearSummary {
  spectacle: number;
  infamy: number;
  comical: boolean;
  humiliation: boolean;
}

export interface CombatOutcome {
  victory: boolean;
  nationId: string;
  missionType: MissionType;
  turnsTaken: number;
  combosTriggered: number;
  enemiesDefeated: number;
  regulatorsAssassinated: number;
  xpEarned: number;
  dinariiEarned: number;
  lootDrop: InventoryItem | null;
  materialsEarned: Partial<Record<ResourceId, number>>;
  /** The sovereign watched from the stands; rewards go to the fighters, not the throne. */
  spectator?: boolean;
  /** Ridicule bout metadata for spectator settlements (lethal, roster removal, remains). */
  spectatorBout?: SpectatorBout;
  /** Arena-circuit purse bonus reported for the settlement log; paid on top of `dinariiEarned` by strategyEngine (never folded in). */
  circuitBonus?: number;
  /** The thumbs actually given in this bout; the blood rites count slay and humiliation only. */
  spectacleVerdict?: SpectacleVerdict;
  /** Graded show quality 0-100 for arena cards; absent on legacy/non-arena outcomes. */
  spectacle?: number;
  /** The full grade computed ONCE in App; its numbers are what settlement pays. */
  spectacleGrade?: SpectacleGrade;
  /** Whether the bout met its live crowd demand (Wave 3); transient like `spectacle`. */
  crowdDemandMet?: boolean;
  /** Dinarii the met crowd demand pays on top of `dinariiEarned` (never folded in). */
  crowdDemandBonus?: number;
  /**
   * The full live demand for this arena bout (Wave 3). Transient like
   * `spectacle`: settlement reads its rewards so the verdict card and the
   * purse paid can never disagree. Absent on legacy and non-arena outcomes.
   */
  crowdDemand?: CrowdDemand;
  /** The arena gear worn by the fielded house units (Wave 28). Transient. */
  gear?: CombatGearSummary;
  /** Wave 30 — the house roster who fought an arena card, for scar settlement. */
  arenaFighters?: ArenaFighterReport[];
  /** Wave 36 — the enemy champions who fought an arena card, for the Rivals' Dossier. */
  arenaFoes?: ArenaFighterReport[];
  /** Ludus Magni card metadata (Wave 6); absent on legacy/non-season cards. */
  arenaOpponent?: ArenaOpponent;
  arenaStipulation?: ArenaStipulationId;
  arenaSeasonCard?: ArenaSeasonCard;
}

export type CombatVisualEventKind =
  | 'move'
  | 'attack'
  | 'hit'
  | 'heal'
  | 'shield'
  | 'combo'
  | 'defeat'
  | 'buff'
  | 'expose'
  | 'overwatch'
  | 'stun_recover';

export interface CombatVisualEvent {
  id: string;
  seq: number;
  stepIndex: number;
  turn: number;
  kind: CombatVisualEventKind;
  unitId: string;
  targetUnitId?: string;
  abilityId?: string;
  element?: ElementType;
  comboId?: ElementalComboId;
  fromX?: number;
  fromY?: number;
  toX: number;
  toY: number;
  damage?: number;
  shieldDamage?: number;
  healAmount?: number;
  shieldAmount?: number;
  isFlank?: boolean;
  isAoE?: boolean;
  isSplash?: boolean;
  appliedPrime?: ElementalPrime;
  stunApplied?: boolean;
  defeated?: boolean;
  label?: string;
  /** Wave 7 real-time metadata: avoids guessing melee/ranged from a float grid. */
  isRanged?: boolean;
  attackStyle?: string;
  /** Attacker/target correlation across ticks (hits land after the wind-up). */
  attackerId?: string;
  strikeId?: string;
}

export type SpectacleVerdict = 'spare' | 'slay' | 'humiliate';
/** Wave 96 (W2-PSY-91A) — one remembered victory verdict (chronological, capped at 3). */
export interface ArenaVerdictHistoryEntry {
  cycle: number;
  choice: SpectacleVerdict;
  /** The fallen fighter the thumb was given to (or "the fallen opponent"). */
  victimName: string;
}
/** The three crowd counters, as a plain snapshot (pre-verdict / post-verdict). */
export interface VerdictCrowdSnapshot {
  fervor: number;
  boredom: number;
  bloodlust: number;
}
/**
 * Wave 96 (W2-PSY-91A) — the resolved favour payout of one thumb.
 * Computed by `verdictPayout` (verdictMemory.ts), stamped on the combat when
 * `spectacleVerdict` fires, and re-read by `deriveCrowd`, the buttons' price
 * faces and the post-click receipt so all three agree by construction.
 */
export interface VerdictPayout {
  choice: SpectacleVerdict;
  /** Consecutive prior thumbs of the same kind (0..3) that selected the satiety step. */
  streak: number;
  /** Satiety favour step for this thumb on this streak (humiliate/slay 16/14 → 10 → 6 → 4). */
  satiety: number;
  /** The thumb the tiers were chanting for; null when no crowd was supplied. */
  chant: SpectacleVerdict | null;
  chantLine: string | null;
  chantMatched: boolean;
  /** +6 when the chant is obeyed, −4 when it is ignored, 0 when there is no crowd. */
  chantFavour: number;
  /** Nominal favour: satiety + chantFavour, before the 0..100 clamp. */
  favour: number;
  /** Nominal crowd-counter deltas for this thumb (boredom/bloodlust). */
  boredom: number;
  bloodlust: number;
  /** What the meter actually takes after clamping from the pre-verdict crowd. */
  applied: VerdictCrowdSnapshot;
  before: VerdictCrowdSnapshot | null;
  after: VerdictCrowdSnapshot | null;
}
export type HumiliationPropId = 'pacifier_scepter' | 'rubber_chicken' | 'pram_of_the_fallen' | 'cap_and_bells' | 'diaper_of_shame';
export interface SpectacleHumiliation {
  unitId: string;
  name: string;
  propId: HumiliationPropId;
  propLabel: string;
}

export interface CombatState {
  width: number;
  height: number;
  turn: number;
  phase: 'player' | 'enemy' | 'victory' | 'defeat';
  nationId: string;
  nationName: string;
  missionType: MissionType;
  tiles: BattlefieldTile[];
  units: CombatUnit[];
  selectedUnitId: string | null;
  selectedAbilityId: string | null;
  combosTriggered: number;
  enemiesDefeated: number;
  regulatorsAssassinated: number;
  logs: CombatLogEntry[];
  lastComboBanner: string | null;
  floatingEffects: FloatingEffect[];
  advice: TacticalAdvice | null;
  showAdviceHighlight: boolean;
  companionBuffActive: boolean;
  companionBuffCooldown: number;
  exposedEnemyIds: string[];
  deployedSwarmId?: string | null;
  swarmOverwatchCharges?: number;
  swarmOverwatchUsedTurn?: number;
  combatCommsFeed?: SwarmCommsMessage[];
  commissionedBonusDinarii?: number;
  lastActionSeq?: number;
  lastActionEvents?: CombatVisualEvent[];
  /** Set when a gladiator card was opened from the living 3D city so its result can return there. */
  arenaOrigin?: 'world3d';
  /** Spectator engagement: no sovereign on the field — allies and enemies resolve themselves. */
  spectator?: boolean;
  /** Spectator ridicule bout: an involuntary fighter (inmate, captive, Unterkind) is on the sand. */
  spectatorBout?: SpectatorBout;
  /** Cinematic spectacle: the tactical grid, HUD and AP controls are hidden — watch, like a race. */
  spectacle?: boolean;
  /** The sovereign's thumbs, once per bout; survives a mid-bout save so it cannot be spent twice. */
  spectacleVerdict?: SpectacleVerdict;
  /** Wave 96 (W2-PSY-91A) — the favour payout stamped when the thumb was given (legacy bouts omit it). */
  spectacleVerdictPayout?: VerdictPayout;
  /** Random comedy rigs assigned by a humiliation verdict, one per fallen opponent. */
  spectacleHumiliations?: SpectacleHumiliation[];
  /**
   * Mob purchases already made this bout. Durable (unlike the capped `logs`
   * marker), so evicting 14 log entries cannot re-open a spent `buy_mob` verb;
   * survives a mid-bout save because the whole combat state is serialized.
   */
  spectacleMobBought?: Array<'laurels' | 'chant'>;
  /**
   * Slave units whose high-res body was torn off by the Humiliations
   * clothes-rip this bout (t40: Mercuria). Durable like `spectacleMobBought`,
   * so the bare form survives a mid-bout save and log eviction cannot re-open
   * the spent verb; the arena actor build reads it to hide the live clone's
   * `RAG_<id>` gown mesh (t84: one GLB per slave, no `<id>_bare` rig).
   */
  spectacleRippedUnitIds?: string[];
  /** Living-world arena challenge this bout settles (C6). */
  livingWorldChallengeId?: string;
  /**
   * The sovereign's pre-fight wager (Wave 2). Saved with the combat state and
   * optional/backward compatible: absent means no purse was risked.
   */
  arenaWager?: ArenaWager;
  /**
   * The mob's live objective for this bout (Wave 3). Absent on non-arena
   * missions and legacy states, which behave exactly as before.
   */
  crowdDemand?: CrowdDemand;
  /** Ludus Magni rival headlining this card (Wave 6); absent otherwise. */
  arenaOpponent?: ArenaOpponent;
  /** Stipulation already applied to this sand (Wave 6); idempotence marker. */
  arenaStipulation?: ArenaStipulationId;
  /** Season programme card metadata (Wave 6), copied to the outcome. */
  arenaSeasonCard?: ArenaSeasonCard;
  /** Real-time show runtime (Wave 7). Present on every amphitheatre card. */
  arenaShow?: ArenaShowRuntime;
  /**
   * Capped mid-bout show telemetry (Wave 6). Optional and legacy-safe: when
   * present it lets a reload resume the same crowd story and grade.
   */
  boutEvents?: CombatVisualEvent[];
  spectacleLedger?: SpectacleInterventionEntry[];
}

/**
 * Wave 103 (Lane C, E3) — the family target a Mädchen is sent to execute in
 * public. Marks the bout so `spectacleVerdict` and its settlement never
 * confuse it with the Ludi Unterkind First Blood card.
 */
export interface SpectatorBoutFamilicide {
  /** The Mädchen who takes the sand. */
  heirId: string;
  /** A bastard heir id, or the consort's spouseAgentId / spouseName handle. */
  targetId: string;
  targetKind: 'bastard' | 'spouse';
  targetName: string;
  /** Stable per-bout key: the blood rite and the ledger count it once. */
  boutId: string;
  /** True once the public execution has been written. */
  settled?: boolean;
}

/** An involuntary fighter sent to the sands for the crowd's ridicule. */
export interface SpectatorBout {
  category:
    | 'ludi_asyli'
    | 'captivi_arena'
    | 'unterkind_practice'
    | 'poultry_spectacle'
    | 'monstrum_match'
    | 'pram_spectacle'
    | 'cruelty_match'
    | 'hybrid_spectacle'
    | 'beast_venatio'
    | 'child_ludus'
    | 'spouse_arena'
    | 'slave_ludus';
  fighter: {
    kind: 'asylum' | 'prisoner' | 'unterkind' | 'madchen' | 'beast' | 'child' | 'spouse' | 'slave';
    id: string;
    name: string;
    /** Set when the fighter is one of the player's Mädchen heirs. */
    heirId?: string;
  };
  /** Stable per-bout key; blood-rite settlement uses it to count a verdict only once. */
  boutId?: string;
  /** The victim of the card (e.g. the Unterkind the Mädchen executes). */
  victim?: {
    /** Wave 103 (E3): `spouse` / `bastard` is the family target of a familicide bout. */
    kind: 'asylum' | 'prisoner' | 'unterkind' | 'spouse' | 'bastard';
    id: string;
    name: string;
    /** First Blood's Ludi Unterkind is explicitly male; this is not a blanket Unterkind rule. */
    gender?: 'male' | 'female';
  };
  /**
   * Wave 104 (blood-rites) — marker that this bout is a named rite bout. Rite 2
   * is the double execution (two Unterkind); rite 3 is a beast plus three
   * Unterkind. Ordinary single-victim slays never carry this marker.
   */
  bloodRite?: 2 | 3;
  /**
   * Wave 104 (blood-rites) — the named victim set a rite bout slays. Second
   * Blood carries two Unterkind; Third Blood carries one beast and three
   * Unterkind. Kept optional so old saves and First Blood/familicide bouts
   * (single `victim`) are unchanged.
   */
  victims?: Array<{
    kind: 'unterkind' | 'beast';
    id: string;
    name: string;
    gender?: 'male' | 'female';
  }>;
  /** Wave 103 (E3) — present only on a family-execution bout (Mädchen vs her own blood). */
  familicide?: SpectatorBoutFamilicide;
  /**
   * Multi-combatant cards: further household fighters who take the sand beside
   * the lead `fighter` (same shape; one CombatUnit each). Single-fighter fouls
   * leave this empty.
   */
  party?: Array<{
    kind: 'beast' | 'child' | 'spouse' | 'slave';
    id: string;
    name: string;
    heirId?: string;
  }>;
  /** Chosen opponents for a built card; replaces the category's default card. */
  opponents?: Array<{
    kind: 'asylum_wolf' | 'arena_lion' | 'murmillo' | 'retiarius' | 'barbarian_warlord';
  }>;
}

export interface NationState {
  id: string;
  name: string;
  capital: string;
  lat: number;
  lng: number;
  mapX: number; // % on map backdrop
  mapY: number;
  stance: NationStance;
  regulatoryGrip: number; // 0-100 (higher = harder regulations & defense)
  stability: number; // 0-100 (destabilizing reduces defense & unlocks coups)
  garrisonPower: number; // 1-5 stars
  regulatorName: string;
  regulatorAlive: boolean;
  primaryResource: ResourceId;
  tradeValue: number;
  loreSummary: string;
  /** The nation's ruler — displayed as a Civilization-style leader dossier. */
  leaderTitle?: string;
  leaderProfile?: string;
  /** Atlantis-doctrine saturation of the nation's AI institutions (0-100). */
  doctrineSpread?: number;
  /** Moral character of the nation, for natural alignment in alliances. */
  moralStance?: 'good' | 'neutral' | 'evil';
  /** Depth to which Atlantis spies and saboteurs have infiltrated the government (0-100). */
  infiltration?: number;
}

export interface LeaderScandal {
  id: string;
  title: string;
  lexViolation: string;
  severity: number; // 15-35 influence impact
  summary: string;
  discovered: boolean;
  leveraged: 'none' | 'blackmailed' | 'exposed' | 'imprisoned';
}

export interface RivalFaction {
  id: string;
  name: string;
  leaderName: string;
  leaderTitle: string;
  baseNationId: string;
  influence: number; // 0-100; drives Global Opposition
  disenfranchised: boolean;
  stigmatizedSuffix: '' | '_Schuld' | '_Culpa';
  ideology: string;
  scandal: LeaderScandal;
}

export interface CustomLawClause {
  id: string;
  label: string;
  clauseCode: string;
  influenceDamage: number;
  regulationDamage: number;
  ethicalDebtCost: number;
  dinariiCost: number;
  effectSummary: string;
}

export interface DraftedCustomLaw {
  id: string;
  title: string;
  clauseCode: string;
  targetFactionId: string;
  targetFactionName: string;
  enactedCycle: number;
  summary: string;
}

export interface TradeRoute {
  id: string;
  fromNationId: string;
  toNationId: string;
  resource: ResourceId;
  grossYield: number;
  semanticTax: number; // 5% AMS §A.7 tax
  netYield: number;
  active: boolean;
}

/** The six chokepoints of the Corridor Ledger (see `corridorLedger.ts`). */
export type CorridorId = 'gibraltar' | 'bosphorus' | 'suez' | 'hormuz' | 'malacca' | 'panama';

/** Persisted state of one chokepoint; `closedBy: null` means the corridor is open. */
export interface CorridorState {
  id: CorridorId;
  /** Nation that closed the corridor, or null when open. */
  closedBy: string | null;
  closedAtCycle: number | null;
  /** Cycle at which the closure lifts (exclusive). */
  reopensAtCycle: number | null;
}

export type SkillBranch =
  | 'martial'
  | 'shadow'
  | 'imperial'
  | 'statecraft'
  | 'beastcraft'
  | 'dominion';

export interface SkillNode {
  id: string;
  branch: SkillBranch;
  tier: 1 | 2 | 3 | 4 | 5;
  name: string;
  description: string;
  costSp: number;
  requires?: string;
  unlocksAbilityId?: string;
  statModifiers?: {
    attack?: number;
    maxHp?: number;
    armor?: number;
    comboBonusPct?: number;
    /** Additional hero damage multiplier while attacking from high ground. */
    highGroundBonusPct?: number;
    tradeBonusPct?: number;
    schemeBonus?: number;
  };
}

export interface InventoryItem {
  id: string;
  name: string;
  slot: ItemSlot;
  rarity: ItemRarity;
  description: string;
  bonuses: {
    attack?: number;
    maxHp?: number;
    armor?: number;
    comboBonusPct?: number;
    healAmount?: number;
    grantShield?: number;
  };
  quantity?: number;
}

export interface CraftingRecipe {
  id: string;
  resultItem: InventoryItem;
  dinariiCost: number;
  materials: Partial<Record<ResourceId, number>>;
}

export interface ImperialLaw {
  id: string;
  clauseCode: string;
  title: string;
  latinPrinciple: string;
  description: string;
  dinariiCost: number;
  /**
   * Constitutional / emergency statutes cannot be enacted or repealed by a
   * simple decree: they require a ratified BFT quorum of the Collegium.
   */
  constitutional?: boolean;
  effects: {
    oppositionDelta: number;
    regulationDelta: number;
    dominanceDelta: number;
    ethicalDebtDelta: number;
    tradeMultiplierDelta: number;
    tyrannyDelta: number;
    shadowDelta: number;
    symbiosisDelta: number;
  };
}

export interface NarrativeChoice {
  id: string;
  label: string;
  approachTag: 'Iron Tyranny' | 'Shadow Scheme' | 'AI Symbiosis';
  outcomeText: string;
  effects: {
    dinarii?: number;
    dominance?: number;
    opposition?: number;
    ethicalDebt?: number;
    tyranny?: number;
    shadow?: number;
    symbiosis?: number;
    sp?: number;
    resourceGift?: Partial<Record<ResourceId, number>>;
  };
}

export interface NarrativeChapter {
  id: string;
  actNumber: number;
  title: string;
  speaker: 'Markus Vellus' | 'AI Companion' | 'Imperial Advisory Council';
  briefing: string;
  companionNote: string;
  choices: NarrativeChoice[];
}

export interface AlignmentAxes {
  tyranny: number;
  shadow: number;
  symbiosis: number;
  ethicalDebt: number;
}

/** Active courtship the player is conducting with a prospective spouse. */
export interface CourtshipState {
  agentId: string;
  progress: number; // 0-100; propose marriage unlocks at a high threshold
  giftsGiven: number;
  chatRounds: number;
}

export type ImperialThreatLevel = 'stable' | 'watch' | 'strained' | 'critical';

export interface ImperialThreat {
  /** 0 (secure) .. 100 (the Imperium is falling). */
  score: number;
  level: ImperialThreatLevel;
  /** Human-readable causes, e.g. "Opposition at 61%". */
  causes: string[];
}

export type MissionObjectiveKind =
  | 'dominance_at_least'
  | 'opposition_at_most'
  | 'hostile_nations_at_most'
  | 'nations_subjugated_at_least'
  | 'doctrine_spread_at_least'
  | 'ethical_debt_at_most'
  | 'beasts_ready_at_least'
  | 'operatives_at_least'
  | 'sleeper_cells_at_least'
  | 'dinarii_at_least';

export interface MissionObjective {
  id: string;
  label: string;
  kind: MissionObjectiveKind;
  target: number;
  done: boolean;
}

export type ImperialMissionIssuer = 'imperator' | 'markus';

/**
 * A threat-driven mission the Imperator or Markus Vellus assigns to the player
 * as an imperial agent while the Imperium is under pressure.
 */
export interface AssignedMission {
  id: string;
  issuer: ImperialMissionIssuer;
  issuerName: string;
  designation: string;
  title: string;
  postLocation: string;
  threat: ImperialThreat;
  brief: string;
  objectives: MissionObjective[];
  constraints: string[];
  deadlineCycle: number;
  assignedCycle: number;
  rewardDinarii: number;
  penaltyOpposition: number;
  status: 'offered' | 'accepted' | 'completed' | 'failed' | 'declined';
  resolution?: string;
  /** The office the Imperator temporarily confers so the player can carry out this mission. */
  requiredAuthorityOffice?: DoctrinalOfficeId;
}

/** A temporary office grant — the Imperator/Markus authorizes an action the player's office normally forbids. */
export interface MissionAuthorityGrant {
  officeId: DoctrinalOfficeId;
  grantedBy: ImperialMissionIssuer;
  missionId: string;
  expiresCycle: number;
}

export type SubstanceId = 'soma' | 'nectar' | 'dust';

export interface SubstanceState {
  stock: number;
  price: number;
  quality: number;
}

export interface TavernState {
  stock: number;
  pricePerDrink: number;
  regulars: number;
  revenue: number;
  lastStepCycle: number;
}

export interface ViceState {
  heat: number;
  dealers: number;
  comfortDistrict: boolean;
  substances: Record<SubstanceId, SubstanceState>;
  playerAddiction?: number;
  /** The sovereign's own craving when no dealer reaches the palace (0–100). */
  playerWithdrawal?: number;
  /** Wave 89 — cycle in which the sovereign last took a dose (-1 before the first). */
  lastPlayerDoseCycle?: number;
  lastStepCycle: number;
}

export interface DrugLab {
  id: string;
  name: string;
  level: number;
  capacity: number;
  assignedSlaveIds: string[];
  assignedHeirIds: string[];
  assignedSpouseIds?: string[];
  produces: SubstanceId;
  purity: number;
  sabotaged?: boolean;
}

export interface VettingCandidate {
  id: string;
  name: string;
  gender: 'male' | 'female';
  stats: CharacterStats;
  role: 'legifer' | 'civis_merchant' | 'civis_gladiator';
  persona: string;
  history: string;
  ethicalScore: number;
  ambition: string;
  vice: string;
}

/** A due-dated consequence of a wicked act — cashes in a cycle or two later. */
export interface AtrocityDebtEntry {
  id: string;
  /**
   * Reprisal family. The queue can settle all six, but only `torture`,
   * `eugenics` and `slavery` are deposited by current systems; `purge`,
   * `propaganda` and `betrayal` remain reserved for future call sites.
   */
  kind: 'torture' | 'purge' | 'eugenics' | 'slavery' | 'propaganda' | 'betrayal';
  /** Severity 0-100; drives the magnitude of the reprisal. */
  severity: number;
  /** The cycle at which this debt comes due. */
  dueCycle: number;
  label: string;
}

/** A standing good-works obligation that must be funded every cycle or it decays. */
export interface MaintenanceObligation {
  id: string;
  kind: 'civic' | 'welfare' | 'reform' | 'aesthetic';
  /** Denarii charged from the imperial treasury each cycle. */
  costPerCycle: number;
  label: string;
  /** Consecutive cycles this obligation has gone unfunded. */
  missedCycles?: number;
}

/** How closely Markus Vellus is watching and steering the player (alignment-neutral). */
export type MarkusTier = 0 | 1 | 2 | 3 | 4;

/** Markus's escalating attention state. He never demotes once a tier is earned. */
export interface MarkusAttentionState {
  /** 0 Unnoticed → 1 Noticed → 2 Tutored → 3 Patron → 4 Instrument. */
  tier: MarkusTier;
  /** How many times Markus has escalated his attention. */
  noticeCount: number;
  /** Cycle of the most recent tutor escalation. */
  lastTutorCycle: number;
  /** Ids of tutor lines already shown, so they are not repeated. */
  seenLineIds: string[];
  /** True once Markus has taken over as the sole adviser (terminating the old). */
  takenOver?: boolean;
}

/** One of Markus Vellus's escalating tutor lines (Shadow Chancellor, §2.10). */
export interface MarkusTutorLine {
  id: string;
  cycle: number;
  tier: MarkusTier;
  text: string;
}

/** The apotheosis track — becoming Divus and enslaving the world (§10 Lex Ultima). */
export interface ApotheosisState {
  /** True once the Divus proclamation has fired (terminal victory). */
  divusProclaimed: boolean;
  /** Progress: 0 none → 1 creed → 2 deified → 3 world held → 4 Divus. */
  stage: number;
}

/** The kind of body the Undertaker must purge from the marble and fields. */
export type RemainsKind = 'heir' | 'spouse' | 'slave' | 'prisoner' | 'citizen' | 'other';

/** How the Undertaker disposes of the dead — no judgment, only the choice. */
export type DisposalMethod = 'burn' | 'bury';

/** A corpse awaiting the Undertaker (ashes or a grave). */
export interface RemainsRecord {
  id: string;
  name: string;
  kind: RemainsKind;
  cause: string;
  cycle: number;
  location: string;
}

/** A willing professional of blood and war — the mercenary and the gladiator. */
export type WarProfession = 'mercenary' | 'gladiator';
export type WarTargetKind = 'player' | 'spouse' | 'heir';

export interface WarProfessional {
  id: string;
  name: string;
  profession: WarProfession;
  targetKind: WarTargetKind;
  targetId: string;
  fights: number;
  wins: number;
  injuries: number;
  glory: number;
  /** 0-100: idling raises it, fighting sates it. Professionals lust for blood. */
  bloodlust: number;
  payPerFight: number;
  status: 'active' | 'dead';
}

/**
 * The eight trade-callings of the Amphitheatrum (guild trades and Doctrinal
 * Office callings): each keeps one trade deal and one signature spectacle per
 * cycle, and earns standing from both.
 */
export type ArenaCallingId =
  | 'breeder'
  | 'slaver'
  | 'beastmaster'
  | 'psychiatrist'
  | 'executioner'
  | 'eugenicist'
  | 'chemist'
  | 'libitinarius';

export interface ArenaCallingProgress {
  /** 0-100; raises trade payouts and the calling's rank. */
  standing: number;
  trades: number;
  spectacles: number;
  lastTradeCycle?: number;
  lastSpectacleCycle?: number;
}

export type ArenaCallingsState = Partial<Record<ArenaCallingId, ArenaCallingProgress>>;

/** Wave 16 — lasting psychological states, each with an arena effect. */
export type PsychState = 'steady' | 'feral' | 'serene' | 'devout' | 'lucid';

/** Wave 16 — the five arena-relevant Doctrinal Offices with playable practica. */
export type OfficePracticeId =
  | 'eugenicist'
  | 'chemist'
  | 'psychiatrist'
  | 'executioner'
  | 'libitinarius';

/** Per-office once-per-cycle practice lock; old saves simply have none. */
export interface OfficePracticesState {
  lastCycle?: Partial<Record<OfficePracticeId, number>>;
}

/**
 * The last lustrum: the household's declared valuation, the class it bought and
 * the censor's suspicion of it. Never seeded by `createInitialCampaign` — a
 * campaign with `lastCensusCycle === 0` has never been censused (and is never
 * office-gated; see `censusOfficeShortfall`).
 */
export interface CensusRecord {
  /** Cycle the last census closed; 0 = no census has yet been taken. */
  lastCensusCycle: number;
  /** Recorded class: 0 = capite census; 1 (lowest property class) … 5 (first class, richest). */
  censusClass: number;
  /** Highest class ever recorded — gates the one-time dignity award, so it cannot be farmed. */
  peakClass: number;
  /** What the household declared at the last census (DA). */
  declaredWealth: number;
  /** What the Chancery could read off its own ledgers at that census (DA). */
  assessedWealth: number;
  /** The censor's suspicion of that declaration, 0–100. Never displayed as a number. */
  heat: number;
}

/**
 * One *damnatio memoriae*: a name struck from the public Chronicle. The record
 * is the Witness Chain — it retains what the archive erased (the target, the
 * erased entry ids, the influence removed) and the deterministic cycle the
 * lacuna will surface. `exposesOnCycle: 0` marks a shielded strike (State
 * Control ≥ 70 at the moment of the strike).
 */
export interface DamnatioRecord {
  id: string;
  /** Rival faction struck. */
  targetFactionId: string;
  /** The name as it stood in the record before the strike. */
  targetName: string;
  targetTitle: string;
  /** Cycle the name was struck. */
  cycle: number;
  /** Deterministic witness seal — no crypto, no clock: 'witness:<cycle>:<factionId>:<ids>'. */
  witnessHash: string;
  /** Influence removed at the strike; restored on exposure. */
  influenceDelta: number;
  /** Cycle the chain surfaces the erasure; 0 = shielded (State Control >= 70 at the strike). */
  exposesOnCycle: number;
  /** True once surfaced. */
  exposed: boolean;
  /** Ids of the chronicle entries removed with the name (up to 3). */
  erasedEntryIds: string[];
}

/**
 * One *Nomen Indictum* — "The Unwritten Name" (§2.10 · §5.3): a Mädchen's first
 * blood left out of the public record. The veil is the Chancery's deniable
 * courtesy: no deed, no herald. The Witness Chain keeps the seal and surfaces
 * it `exposesOnCycle` (never when shielded under State Control ≥ 70). A
 * `declined` record is a refusal only: nothing was spent, nothing is pending.
 */
export interface ChanceryVeilRecord {
  id: string;
  /** Cycle the veil was sealed (or declined). */
  cycle: number;
  heirId: string;
  heirName: string;
  /** The first blood this veil covers. */
  firstBloodCycle: number;
  /** Deterministic witness seal — 'veil:<cycle>:<heirId>'. */
  witnessHash: string;
  /** Cycle the chain surfaces it; 0 = shielded (or declined). */
  exposesOnCycle: number;
  /** True when sealed under State Control >= 70: the chain never speaks it. */
  shielded: boolean;
  /** True once surfaced. */
  exposed: boolean;
  /** True when the sovereign declined the offer (no cost, no effect). */
  declined?: boolean;
}

/**
 * Wave 107 — the household's hired family psychiatrist (the Medicus Familiae).
 * `quality` 1–5 scales both the per-cycle stipend and every intervention;
 * `treated` remembers the targets already seen this cycle (one session each).
 */
export interface FamilyPsychiatristState {
  hired: boolean;
  quality: number;
  cycles: number;
  treated?: Array<{ cycle: number; targetId: string }>;
}

/**
 * Imperator's cull ledger (imperatorCull.ts) — the waves of 5–10 the throne
 * takes from the citizenry, the Mädchen's own kills in the same ledger, and
 * the cycle the player last lent her a hand. Optional on legacy saves;
 * `getImperatorCullState` / `normalizeImperatorCull` supply zeroed defaults.
 */
export interface ImperatorCullState {
  /** Citizens taken by the Imperator's waves over all cycles. */
  totalCulled: number;
  /** Waves applied over all cycles. */
  totalWaves: number;
  /** Citizens the Mädchen slaughtered toward the same cull. */
  madchenSlain: number;
  /** The cycle whose advance last ran the cull (null = never culled). */
  lastCycle: number | null;
  /** Sizes of the waves of the last cull (5–10 each; the last may be clipped). */
  lastWaveSizes: number[];
  /** The few left standing after the last cull / Mädchen slaughter. */
  lastSurvivorIds: string[];
  /** Cycle in which the player last lent the Mädchen a hand (null = never). */
  lastHelpCycle: number | null;
}

export interface CampaignState {
  profile: CharacterProfile;
  progressionStage?: ProgressionStage;
  cycle: number;
  act: number;
  /** Cycle of the last sealed Imperial Audience — the court hears one petition per cycle. */
  lastAudienceCycle?: number;
  dominance: number; // 0-100%
  oppositionPower: number; // 0-100%
  dinarii: number; // Denarius Atlantis (DA) — your personal purse
  amsTreasury: number; // Collected via 5% semantic tax (§A.7)
  personalDebt: number; // Your personal debts (interest accrues)
  imperialTreasury: number; // The Imperium's own fiscus (state funds)
  imperialDebt: number; // The Imperium's state debts (interest accrues)
  /** True once ruinous personal debt has persisted — unlocks selling family/slaves. */
  debtCrisis?: boolean;
  /** Consecutive cycles personal debt has exceeded the crisis threshold. */
  debtCrisisCycles?: number;
  /** A forged new identity granted by Markus Vellus to leave a cruel past behind. */
  newIdentity?: { name: string; persona: string; history: string; cycle: number } | null;
  xp: number;
  level: number;
  skillPoints: number;
  unlockedSkillIds: string[];
  resources: Record<ResourceId, number>;
  marketPrices: Record<ResourceId, number>;
  nations: NationState[];
  rivalFactions: RivalFaction[];
  draftedCustomLaws: DraftedCustomLaw[];
  tradeRoutes: TradeRoute[];
  /**
   * The Corridor Ledger: one persisted record per chokepoint, six in all.
   * Optional for legacy saves/tests; `saveSystem` backfills all six as open.
   */
  corridors?: CorridorState[];
  enactedLawIds: string[];
  inventory: InventoryItem[];
  equipped: {
    weapon: InventoryItem | null;
    armor: InventoryItem | null;
    relic: InventoryItem | null;
    aiCore: InventoryItem | null;
  };
  alignment: AlignmentAxes;
  resolvedChapterIds: string[];
  lastNarrativeOutcome: string | null;
  markusBriefing: string;
  /** Markus Vellus's escalating, alignment-neutral attention toward the player. */
  markusAttention?: MarkusAttentionState;
  /** Markus's tutor escalations, newest last (capped to the last 12). */
  markusTutorFeed?: MarkusTutorLine[];
  /** The apotheosis track — becoming Divus and enslaving the world (§10). */
  apotheosis?: ApotheosisState;
  /** Corpses awaiting the Undertaker (Libitinarius) — burn or bury. */
  remains?: RemainsRecord[];
  /** The social stain of holding the Libitinarius office (0-100). */
  undertakerStigma?: number;
  /** Mercenaries and gladiators — the willing professionals of blood and war. */
  warProfessionals?: WarProfessional[];
  /** Wave 12 — the four arena trade-callings: standing and per-cycle actions. */
  arenaCallings?: ArenaCallingsState;
  /** Wave 16 — playable Doctrinal Office practices and their cycle locks. */
  officePractices?: OfficePracticesState;
  /** Set once Markus terminates the player's companion and takes over himself. */
  markusTakeover?: { cycle: number; previousCompanionId: AICompanionId } | null;
  /** The Chancery's accumulated displeasure with the sovereign (0-100). */
  markusDispleasure?: number;
  stats: {
    siegesWon: number;
    regulatorsAssassinated: number;
    combosDetonated: number;
    schemesExecuted: number;
    /** Rival-legation strikes counted inside `schemesExecuted` (Wave 8 balance fix). */
    rivalSchemesExecuted: number;
    /** Cycle of the last rival-faction Zersetzung (Wave 99: one per cycle). */
    rivalStrikeCycle?: number;
    itemsCrafted: number;
    lawsDrafted: number;
    scandalsUncovered: number;
    autonomousMissionsCompleted: number;
    brawlsWon: number;
    theftsPulled: number;
    manipulationsPulled: number;
  };
  ethicalScore: number; // -100 (Pure Evil) to +100 (Pure Good)
  characterStats: CharacterStats;
  civicSkills: CivicSkills;
  marketListings: MarketListing[];
  vetting: VettingState;
  currentOfficeId: DoctrinalOfficeId;
  unlockedOfficeIds: DoctrinalOfficeId[];
  officeApplications: OfficeApplicationRecord[];
  autonomousAgents: AutonomousAgent[];
  polityChronicle: PolityChronicleEntry[];
  /**
   * Role-based civic duty standing (XP, local trust, once-per-cycle duty locks,
   * last result). Optional for legacy saves; `civicRoleEngine` reads through
   * safe defaults and `saveSystem` normalizes it.
   */
  civicRole?: CivicRoleState;
  culturaeEntries: CulturaeEntry[];
  activeNewsEvents: GeopoliticalNewsEvent[];
  /** A just-ingested headline to surface as a briefing until acknowledged. */
  newsAutoBriefing?: { headline: string; eventIds: string[] } | null;
  standingMissions: StandingMission[];
  /** After-action reports for free-text news missions (newest last). */
  missionReports?: MissionReport[];
  /** The most recent news-mission report, for the War Table recap. */
  lastMissionReport?: MissionReport | null;
  /** Living household: goals, active events and a resolved-event log. */
  familyGoals?: FamilyGoal[];
  householdEvents?: HouseholdEvent[];
  householdEventLog?: HouseholdEvent[];
  /** Authority-agent behaviours surfaced between cycles. */
  agentIncidents?: AgentIncident[];
  /** The bar / tavern economy. */
  tavernState?: TavernState;
  /** The vice economy: dealers, comfort district, substances. */
  viceState?: ViceState;
  /** Player-built drug laboratories. */
  drugLabs?: DrugLab[];
  /** Last LLM/deterministic vetting candidates offered to the player. */
  vettingCandidates?: VettingCandidate[];
  /** The racing circuit: cumulative record and the active/last race. */
  raceRecord?: RaceRecord;
  lastRace?: RaceEvent | null;
  /** Wave 37 — Ludi Cursus racing careers (the Hall of the Course), keyed by entrant key. */
  raceCareers?: Record<string, RaceCareer>;
  /** Wave 40 — the Cursus Championship Series state (optional; legacy saves read idle). */
  cursusChampionship?: CursusChampionship;
  sleeperCells: SleeperCell[];
  fiveYearPlans: FiveYearPlan[];
  wonderWeapons: string[];
  powerPlants: PowerPlant[];
  researchedTechs: string[];
  energyStockpile: number;
  swarmLanguages: SwarmLanguage[];
  linguaFrancaAdopted: boolean;
  deeds: DeedEntry[];
  notoriety: number;
  /** A humiliation's after-shock: the rivals' side is shaken in the next arena card, once. */
  arenaDestabilisation?: { cycle: number; attack: number; armor: number; source: string } | null;
  foodStockpile: number;
  prisoners: Prisoner[];
  propagandaCampaigns: PropagandaCampaign[];
  /** Wave 89 — accumulated domestic-broadcast belief; missing on legacy saves = zeros. */
  propagandaBelief?: PropagandaBelief;
  zersetzungRecords: ZersetzungRecord[];
  stateControl: number; // 0-100 surveillance/suppression over citizenry
  asylumInmates: AsylumInmate[];
  /** Orphans disqualified by the Eugenics standard, branded UNTERKIND. */
  unterkind?: UnterkindChild[];
  deployedWonderWeapons: string[];
  eugenicsPolicy: EugenicsPolicy;
  /** Atlantis as a declared state religion; and the Imperator as its god. */
  religionDeclared: boolean;
  imperatorGod: boolean;
  faithLevel: number; // 0-100
  /**
   * The Imperator's own moral temperament: -100 benevolent .. +100 sadistic.
   * Chosen at game start and drifted by threats to the Imperium, Markus
   * Vellus's Machiavellian counsel, and the sovereign's own example.
   */
  imperatorWickedness: number;
  /** Long-horizon arena favour the throne holds for the sovereign (-100..200). */
  imperatorArenaFavor?: number;
  /**
   * Imperator's personal ledger of citizens vetted and replenished under the
   * Voluntas Imperatoris. Optional for legacy saves; `imperatorReplenish` reads
   * it through safe defaults (zero vettings, no last cycle).
   */
  imperatorReplenishment?: { totalVetted: number; lastCycle: number | null };
  /**
   * Imperator's cull ledger — the waves the throne took from the citizenry
   * (`imperatorCull.ts`). Optional for legacy saves: read through
   * `getImperatorCullState`, which defaults every field to zero/empty.
   */
  imperatorCull?: ImperatorCullState;
  /** Starvation of the Legio Superorganico: 0 sated .. 100 feral/cannibal. */
  legioHunger: number;
  /** The player-spawned Operative Cadre — agents who autonomously execute roles. */
  operatives: Operative[];
  lineageLaws: string[];
  imperialDictates: string[];
  imperialSuspicion: number;
  /** Wicked acts that will come due as reprisals on later cycles (Debitum Cruentum). */
  atrocityDebts?: AtrocityDebtEntry[];
  /** Standing good-works ledger charged from the treasury every cycle. */
  maintenanceObligations?: MaintenanceObligation[];
  interrogation: InterrogationState | null;
  accusations: Accusation[];
  /** Tribunician intercessio — this cycle's single veto, if one has been invoked. */
  intercessioRecord?: IntercessioRecord | null;
  /** Lifetime count of imperial overrides of a tribunician veto. */
  intercessioOverrideCount?: number;
  slaves: Slave[];
  barbarianConventionsProgress: number;
  companionBond: CompanionBond;
  companionEnded: boolean;
  childMisbehavior: ChildMisbehavior | null;
  imperialMandate: ImperialMandate | null;
  courtship?: CourtshipState;
  dynasty: DynastyState;
  /** The spouse's household temperament and grievances (when married). */
  spouseState?: SpouseState | null;
  /** Set when the spouse has slain the sovereign — a terminal defeat. */
  murderedBySpouse?: boolean;
  /**
   * Deed ids absolved by a forged New Identity or a Psychiatrist's clearance.
   * A snapshot of the ledger taken at the gate: only these exact deeds are
   * struck from Notoriety and the brands. A deed committed afterwards carries
   * its full weight and re-earns its brand.
   */
  clearedDeedIds?: string[];
  /**
   * @deprecated Legacy kind-wide absolution list. Read once by the save
   * normalizer, which converts it to a `clearedDeedIds` snapshot of the
   * matching deeds present at load. Never consulted by live ledger readers.
   */
  clearedStigmaDeeds?: DeedKind[];
  /** Cycles remaining of infrastructure fortification against enemy attacks. */
  infrastructureFortifiedCycles?: number;
  pets: BeastCompanion[];
  activePetId: string | null;
  activeAllySupport: {
    id: string;
    name: string;
    roleTag: string;
    source: 'Spouse' | 'Child' | 'Citizen';
    attack: number;
    maxHp: number;
  } | null;
  /** The enslaved fighter currently enlisted to fight beside the player. */
  activeSlaveId?: string | null;
  /**
   * Monotonic allocator slot for slave ids/names. Kept after a slave leaves
   * the roster so a same-cycle sale + buy/raid never reissues its identity.
   */
  nextSlaveSlot?: number;
  gladiatorWins: number;
  /** The live Amphitheatrum tournament, if one is in progress. */
  arenaTournament?: ArenaTournament | null;
  /** Arena weapons the player has purchased for their fighters. */
  arenaArmory?: ArenaWeaponId[];
  /** Fighter key → equipped arena weapon. */
  arenaWeaponLoadouts?: Record<string, ArenaWeaponId>;
  /** Wave 30 — persistent arena wounds carried by the roster. */
  arenaWounds?: ArenaWound[];
  /** Wave 33 — per-fighter arena careers, keyed by loadout key (`beast:<id>`…). */
  arenaCareers?: Record<string, ArenaCareer>;
  /** Wave 36 — named enemy champions the house has faced (keyed by `foe:<slug>`). */
  arenaRivals?: Record<string, ArenaRivalRecord>;
  /** Wave 37 — last training cycle per fighter key in the Ludus Training Yard. */
  arenaTraining?: Record<string, number>;
  /** Wave 38 — the fallen of the Ludus, remembered on the Wall of Names. */
  arenaFallen?: ArenaFallRecord[];
  /** Lifetime arena performance and crowd popularity. */
  arenaRecord?: ArenaRecord;
  /**
   * Wave 96 (W2-PSY-91A) — the last three victory verdicts (oldest → newest),
   * the memory behind verdict satiety. Absent on legacy saves; every reader
   * goes through `normalizeVerdictHistory`.
   */
  arenaVerdictHistory?: ArenaVerdictHistoryEntry[];
  /**
   * Ludus Magni — the recurring patron season (Wave 6). Absent on legacy
   * saves; every reader goes through `ensureArenaSeason`/selectors.
   */
  arenaSeason?: ArenaSeasonState;
  /** The Imperator's current demand for the arena circuit (new circuits). */
  imperatorArenaDemand?: ImperatorArenaDemand | null;
  /**
   * The living world: nation and character dispatches, pair relations and bonds.
   * Absent on saves written before this sprint — every reader goes through
   * `ensureLivingWorld` / `activeWorldDispatches`.
   */
  livingWorld?: LivingWorldState;
  polityTick: number;
  endingReached: EndingId | null;
  /** Milestone epilogues already achieved (never terminal). */
  epiloguesReached?: EndingId[];
  /** A newly-triggered milestone awaiting the player's "Continue Reign". */
  pendingEpilogue?: EndingId | null;
  installedFeatures?: InstalledArchitectFeature[];
  architectHistory?: Array<{
    id: string;
    title: string;
    appliedCycle: number;
    summary: string;
  }>;
  visualTheme?: 'imperial_gold' | 'cyber_cyan' | 'crimson_siege' | 'obsidian_eclipse';
  swarms?: AgentSwarm[];
  /** The threat-driven mission currently assigned by the Imperator / Markus Vellus. */
  assignedMission?: AssignedMission | null;
  /** Temporary office authority granted by an accepted imperial mission. */
  activeAuthorityGrant?: MissionAuthorityGrant | null;
  swarmComms?: SwarmCommsMessage[];
  activeHandoffs?: SwarmHandoff[];
  bftConsensusLog?: BftConsensusSession[];
  customImperialLaws?: ImperialLaw[];
  /** The last lustrum: declaration, class and the censor's suspicion. */
  census?: CensusRecord;
  /** Struck names: the Witness Chain's own copy of what the Chronicle erased. */
  damnatio?: DamnatioRecord[];
  /** Unwritten names: first bloods the Chancery left out of the public record. */
  chanceryVeils?: ChanceryVeilRecord[];
  /**
   * Wave 89 (W2-PK-01) — Ascetic Observances. `lastCycle` is the cycle of the
   * last kept vow (-1 before the first), `total` the lifetime count of every
   * observance kept, `streak` the current consecutive-cycle run (≤ total).
   */
  asceticVow?: { streak: number; total: number; lastCycle: number };
  /** Wave 89 — Auctoritas from kept observances (0–100), read by the title only. */
  auctoritas?: number;
  /** Wave 107 — the hired family psychiatrist; absent until one is engaged. */
  familyPsychiatrist?: FamilyPsychiatristState | null;
  /** Wave 134 — the shadow's bill and the psychiatrist's fee for the Cycle Ledger Digest. */
  jungenCycleLedger?: JungenCycleLedger | null;
  /** Wave 146 — the last settled cycle digest; the Jungen ledger panel reopens it after a cold load. */
  lastCycleDigest?: SettledCycleDigest | null;
}

export type ArchitectFeatureEffect =
  | 'treasury_dividend'
  | 'dominance_surge'
  | 'sanctuary_overclock'
  | 'ethics_shield'
  | 'arena_glory'
  | 'shadow_network';

export interface InstalledArchitectFeature {
  id: string;
  title: string;
  clauseRef: string;
  description: string;
  actionLabel: string;
  effectType: ArchitectFeatureEffect;
  magnitude: number;
  dinariiCost: number;
  enabled: boolean;
  lastUsedCycle: number;
  installedCycle: number;
}

export interface ArchitectProposal {
  id: string;
  proposalTitle: string;
  clauseRef: string;
  rationale: string;
  riskLevel: 'Low' | 'Moderate' | 'Transformative';
  proposedTheme?: 'imperial_gold' | 'cyber_cyan' | 'crimson_siege' | 'obsidian_eclipse';
  newAgent?: {
    name: string;
    designation: string;
    role: AutonomousAgent['role'];
    officeTitle: string;
    location: string;
    currentActivity: string;
    missionTitle: string;
    missionSummary: string;
    targetNationId: string;
  };
  newFeature?: {
    title: string;
    clauseRef: string;
    description: string;
    actionLabel: string;
    effectType: ArchitectFeatureEffect;
    magnitude: number;
    dinariiCost: number;
  };
  newCulturae?: {
    title: string;
    latinSubtitle: string;
    summary: string;
    fullLoreExplanation: string;
  };
  newMarketItem?: {
    name: string;
    slot: ItemSlot;
    rarity: ItemRarity;
    description: string;
    priceDinarii: number;
    attackBonus: number;
    armorBonus: number;
    hpBonus: number;
  };
  worldTuning?: {
    dinariiDelta: number;
    dominanceDelta: number;
    aetherCoresDelta: number;
    promethiumDelta: number;
  };
}

export interface StateAnomaly {
  id: string;
  severity: 'warning' | 'critical';
  field: string;
  description: string;
  fixSummary: string;
}

export interface GeopoliticalNewsEvent {
  id: string;
  headline: string;
  category: 'AI Regulation' | 'Geopolitics' | 'Compute & Trade';
  targetNationId: string;
  summary: string;
  regulatoryGripDelta: number;
  stabilityDelta: number;
  /** Threat vs opportunity. Threats hurt the Imperium; opportunities can be exploited. */
  polarity?: 'threat' | 'opportunity';
  counterActionLabel: string;
  counterActionDescription: string;
  counterDinariiCost: number;
  counterDominanceGain: number;
  counterGripReduction: number;
  /** Reward for exploiting an opportunity. */
  opportunityReward?: { dominance: number; dinarii: number; energy: number };
  sources: GroundingSource[];
  resolved: boolean;
  parsedAt: string;
  /** The cycle after which an unresolved event silently lapses. */
  expiresCycle?: number;
  /** A playable mission derived from this real-world news article. */
  linkedMission?: StandingMission;
}

export interface CulturaeEntry {
  id: string;
  title: string;
  latinSubtitle: string;
  category: 'Foundational Myth' | 'Player Deed' | 'Nota Satirica' | 'Exemplum Infamiae' | 'Doctrinal Lore';
  clauseRef: string;
  cycleRecorded: number;
  encounteredIn: string;
  summary: string;
  fullLoreExplanation: string;
  playerAuthored?: boolean;
}

export interface EndingDefinition {
  id: EndingId;
  title: string;
  subtitle: string;
  victory: boolean;
  /** Milestone epilogues are achievements, not terminal — play always continues. */
  milestone?: boolean;
  /** Terminal endings end the campaign (no "Continue Reign"). */
  terminal?: boolean;
  epilogue: string;
  markusFinalWords: string;
  lexVerdict: string;
}

export interface GroundingSource {
  title: string;
  uri: string;
  snippet?: string;
}

export interface AgentChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  mode: 'advisor' | 'maps';
  sources?: GroundingSource[];
  timestamp: string;
  error?: boolean;
}
