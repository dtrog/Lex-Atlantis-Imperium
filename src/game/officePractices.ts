/**
 * Wave 16 — Doctrinal Office Practica.
 *
 * The five arena-relevant offices become playable: hold the office (or the
 * Imperium), choose an eligible subject and a protocol, and leave a lasting
 * mark. Eugenicist and Chemist create experimental creatures for the sand,
 * Psychiatrist reshapes an inmate's psyche, Executioner sentences a captive
 * and Libitinarius reads the rites over the dead. One practice per office each
 * cycle. All functions here are pure; they never mutate the input campaign or
 * combat.
 */
import type {
  AsylumInmate,
  CampaignState,
  CharacterStats,
  CombatState,
  OfficePracticeId,
  OfficePracticesState,
  Prisoner,
  PsychState,
  Slave,
} from './types';
import { aetherCapacity } from './diplomacyEngine';
import { recordDeed } from './deedsEngine';
import { isMarkusInPower } from './markusLedger';
import { recordRemains } from './undertakerEngine';
import { characterCombatStats, fighterPowerBonus } from './fighterProgression';
import { arenaWoundModifiersForFighter } from './arenaWounds';
import { arenaEpithetBoonForFighter } from './arenaHonour';
import { arenaWeaponForFighter } from './arenaGear';
import { spliceStrainLabel, splicedArenaPhenotype } from './strainPhenotype';
import { addDrugDependence, CHEMIST_DOSE_DEPENDENCE, doseDependence } from './viceEngine';

export const OFFICE_PRACTICE_IDS: readonly OfficePracticeId[] = [
  'eugenicist',
  'chemist',
  'psychiatrist',
  'executioner',
  'libitinarius',
];

export type ChanceryAuditVerdict = 'sealed' | 'noted' | 'flagged';
export const CHANCERY_AUDIT_LABELS: Record<ChanceryAuditVerdict, string> = {
  sealed: 'SEALED',
  noted: 'NOTED',
  flagged: 'FLAGGED',
};
/** Applied to markusDispleasure only while Markus holds the seat. */
export const CHANCERY_AUDIT_DELTA: Record<ChanceryAuditVerdict, number> = {
  sealed: -1,
  noted: 0,
  flagged: 2,
};
export const CHANCERY_AUDIT_GLOSS: Record<ChanceryAuditVerdict, string> = {
  sealed: 'The ledger eases.',
  noted: 'Nothing is written.',
  flagged: 'The ledger is marked against you.',
};
/** Wave 22 — the purse Markus pays when the cycle's marked protocol succeeds in his power. */
export const CHANCERY_PURSE_DA = 10;

export interface OfficePracticeSubjectOption {
  id: string;
  name: string;
  detail: string;
  /** Wave 26 — clamped prisoner intel (0–100) for Executioner subjects. */
  intel?: number;
  /**
   * Wave 34 — the living slave's actual stat block for the subject ledger.
   * Only Chemist and Eugenicist slave subjects carry it; corrupt/missing
   * blocks are tolerated by the panel, which falls back to 0 per stat.
   */
  stats?: CharacterStats;
  /** Wave 34 — floored current health for the Chemist/Eugenicist ledger. */
  health?: number;
  /** Wave 38 — unrounded health used by outcome previews (fractional legacy saves). */
  rawHealth?: number;
  /** Wave 34 — clamped splice tier (0–3) for Eugenicist subjects. */
  geneticTier?: number;
  /** Wave 34 — clamped Chemist doses already administered (0–2). */
  chemistDoses?: number;
  /** Wave 34 — the normalized current psychological state for Chemist subjects. */
  psychState?: PsychState;
  /** Wave 88 — clamped drug dependence (0–100) the Chemist's next draught will raise. */
  drugAddiction?: number;
  /** Wave 40 — raw stored strain text (legacy values are normalised by strainPhenotype). */
  experimentalStrain?: string;
  /** Wave 40 — the spliced slave's carried arena condition (kept apart from the Chemist-only `psychState` metadata). */
  carriedPsychState?: PsychState;
  /**
   * Wave 40 — the arena numbers a splice does NOT change (combat level, active
   * wounds, epithet boon, fitted weapon), captured so the outcome preview can
   * show the exact unit the sand will receive.
   */
  arenaModifiers?: ArenaModifiers;
}

/** Wave 40 — campaign-side arena modifiers outside the slave's six attributes. */
export interface ArenaModifiers {
  attack: number;
  maxHp: number;
  gearAttack: number;
}

export interface OfficePracticeProtocolOption {
  id: string;
  name: string;
  description: string;
  effect: string;
  costDinarii: number;
  costEnergy: number;
  ethicalDelta?: number;
  available: boolean;
  reason: string;
  /** Wave 18 — Markus Vellus's Chancery stamp for this protocol. */
  auditVerdict: ChanceryAuditVerdict;
  auditRemark: string;
  /**
   * Wave 22 — true only for the protocol marked on this cycle's docket while
   * Markus holds the seat (and the ending has not been reached); that success
   * pays CHANCERY_PURSE_DA extra.
   */
  markedForPurse: boolean;
}

export interface OfficePracticeView {
  id: OfficePracticeId;
  name: string;
  latin: string;
  blurb: string;
  targetLabel: string;
  usedThisCycle: boolean;
  officeHeld: boolean;
  subjects: OfficePracticeSubjectOption[];
  protocols: OfficePracticeProtocolOption[];
}

export const PSYCH_STATE_LABELS: Record<PsychState, string> = {
  steady: 'Steady — no arena effect',
  feral: 'Feral — +15% attack (min +2), −10% max HP',
  serene: 'Serene — +8 shield',
  devout: 'Devout — +15% max HP (min +2), +4 shield, −5% attack',
  lucid: 'Lucid — +10% attack, +4 shield',
};

const PSYCH_STATES: readonly PsychState[] = ['steady', 'feral', 'serene', 'devout', 'lucid'];

/**
 * Wave 103 (Lane E, E6) — the state labels of a Mädchen's keeper post.
 * `full_time` is the staffed, funded quality-3+ psychiatrist who drains
 * bloodlust and suppresses the outburst roll; the other states leave her
 * unguarded (or under-guarded) when the bloodlust or notoriety gate opens.
 */
export type KeeperStanding = 'full_time' | 'attending' | 'lapsed' | 'unfunded' | 'none';

export const KEEPER_STATE_LABELS: Record<KeeperStanding, string> = {
  full_time: 'Full-time psychiatrist — bloodlust −10/cycle, outbursts suppressed',
  attending: 'Attending keeper — not full-time; fails when her bloodlust outruns his care',
  lapsed: 'Keeper lapsed — the post stands empty',
  unfunded: 'Keeper unfunded — the stipend went unpaid this cycle',
  none: 'No keeper assigned',
};

const KEEPER_STANDINGS: readonly KeeperStanding[] = ['full_time', 'attending', 'lapsed', 'unfunded', 'none'];

const REMAINS_KIND_LABELS: Record<string, string> = {
  heir: 'Heir',
  spouse: 'Spouse',
  slave: 'Slave',
  prisoner: 'Prisoner',
  citizen: 'Citizen',
  other: 'Other',
};

interface PracticeMeta {
  name: string;
  latin: string;
  blurb: string;
  targetLabel: string;
  emptyReason: string;
  costDinarii: number;
  costEnergy: number;
}

const PRACTICES: Record<OfficePracticeId, PracticeMeta> = {
  eugenicist: {
    name: 'Eugenicist',
    latin: 'Magister Generis',
    blurb: 'Cut a new strain from living flesh; the result is a creature made for the sand.',
    targetLabel: 'Living slave below Splice Tier 3',
    emptyReason: 'No living slave below Splice Tier 3 is available.',
    costDinarii: 60,
    costEnergy: 15,
  },
  chemist: {
    name: 'Chemist',
    latin: 'Magister Chemiae',
    blurb: 'Compound a draught and watch the mind bend to the mirror of the arena.',
    targetLabel: 'Living slave or war captive',
    emptyReason: 'No living slave or war captive is available.',
    costDinarii: 0,
    costEnergy: 15,
  },
  psychiatrist: {
    name: 'Psychiatrist',
    latin: 'Medicus Mentis',
    blurb: 'Reshape the mind of an inmate and choose what walks back onto the sand.',
    targetLabel: 'Non-enslaved asylum inmate',
    emptyReason: 'No non-enslaved asylum inmate is available.',
    costDinarii: 10,
    costEnergy: 0,
  },
  executioner: {
    name: 'Executioner',
    latin: 'Carnifex Imperii',
    blurb: 'Pronounce sentence; the city and the sand will remember the method.',
    targetLabel: 'War captive',
    emptyReason: 'No prisoner awaits sentence.',
    costDinarii: 0,
    costEnergy: 0,
  },
  libitinarius: {
    name: 'Libitinarius',
    latin: 'Undertaker of the Marble',
    blurb: 'The grave keeps its books; choose what the dead pay forward.',
    targetLabel: 'Remains awaiting the rites',
    emptyReason: 'No remains await the rites.',
    costDinarii: 0,
    costEnergy: 0,
  },
};

interface ProtocolDef {
  id: string;
  name: string;
  description: string;
  effect: string;
  /** Per-protocol price override (defaults to the office's base cost). */
  costDinarii?: number;
  costEnergy?: number;
  /** Applied to ethicalScore on success (clamped). */
  ethicalDelta?: number;
  auditVerdict: ChanceryAuditVerdict;
  auditRemark: string;
}

const PROTOCOLS: Record<OfficePracticeId, ProtocolDef[]> = {
  eugenicist: [
    {
      id: 'legion',
      name: 'Legion Strain',
      description: 'Bulk of a legionary; a foundation for the sand.',
      effect: 'Might +3, resilience +3, health −10; splice tier +1; becomes a Legion Strain experimental creature.',
      auditVerdict: 'noted',
      auditRemark: 'Bulk is honest, and honesty is expensive. I note the purchase.',
    },
    {
      id: 'venator',
      name: 'Venator Strain',
      description: 'A hunter’s blood, quick and cunning.',
      effect: 'Agility +4, might +2, health −8; splice tier +1; becomes a Venator Strain experimental creature.',
      auditVerdict: 'flagged',
      auditRemark: 'A hunter answers to blood, not to the ledger. I distrust an instrument I cannot audit.',
    },
    {
      id: 'oracle',
      name: 'Oracle Strain',
      description: 'A mind fit for the pulpit and the betting ring.',
      effect: 'Intellect +4, resilience +3, health −6; splice tier +1; becomes an Oracle Strain experimental creature and gains Lucid.',
      auditVerdict: 'sealed',
      auditRemark: 'A mind that reads the crowd reads the board. Seal it.',
    },
  ],
  chemist: [
    {
      id: 'fury',
      name: 'Fury Tincture',
      description: 'The old red draught; it makes a creature want the sand.',
      effect: 'Feral; might +2, health −6. Draught: Fury Tincture.',
      auditVerdict: 'flagged',
      auditRemark: 'A hammer with a heartbeat. Loud, costly, and yours to explain.',
    },
    {
      id: 'serenity',
      name: 'Serenity Draught',
      description: 'A calm that settles the hand and closes the wounds.',
      effect: 'Serene; resilience +2, health +8. Draught: Serenity Draught.',
      auditVerdict: 'sealed',
      auditRemark: 'A calm hand is a useful hand. Seal the draught.',
    },
    {
      id: 'clarity',
      name: 'Clarity Tonic',
      description: 'The mirror is polished until it shows only the next blow.',
      effect: 'Lucid; intellect +2, agility +2. Draught: Clarity Tonic.',
      auditVerdict: 'noted',
      auditRemark: 'A sharper mirror, noted. See that it reflects only what you own.',
    },
  ],
  psychiatrist: [
    {
      id: 'catharsis',
      name: 'Catharsis',
      description: 'Open the wound and let the old poison run clear.',
      effect: 'Psyche +20, criminal record −10, ethical score +2; psych state becomes serene.',
      costDinarii: 15,
      ethicalDelta: 2,
      auditVerdict: 'noted',
      auditRemark: 'You opened a wound and called the weeping a cure. I note the charity.',
    },
    {
      id: 'aversion',
      name: 'Aversion Therapy',
      description: 'Teach the body to recoil from every soft thought.',
      effect: 'Psyche −15, ethical score −3; psych state becomes devout.',
      costDinarii: 5,
      ethicalDelta: -3,
      auditVerdict: 'sealed',
      auditRemark: 'A patient taught to recoil from every soft thought. That is governance. Seal it.',
    },
    {
      id: 'conditioning',
      name: 'Conditioning',
      description: 'A patient who does not need to be told twice.',
      effect: 'Psyche −5, ethical score −2; psych state becomes feral.',
      costDinarii: 10,
      ethicalDelta: -2,
      auditVerdict: 'flagged',
      auditRemark: 'You spend a patient to make a brute. The Chancery dislikes waste.',
    },
  ],
  executioner: [
    {
      id: 'public_example',
      name: 'Public Example',
      description: 'A sentence heard across the forum; fear does the rest.',
      effect: 'The prisoner is executed and removed. Dominance +4, imperial suspicion −3, tyranny +2, ethical score −4, origin nation stability −2.',
      auditVerdict: 'noted',
      auditRemark: 'A sentence heard across the forum is a sentence the crowd thinks it owns. Note it.',
    },
    {
      id: 'rooster_farce',
      name: 'Rooster Farce',
      description: 'Sell the spectacle to the crowd and let them laugh at death.',
      effect: 'The prisoner is executed and removed. Dinarii +50 plus 110% of the captive’s intelligence, dominance +1, tyranny +1, ethical score −4.',
      auditVerdict: 'sealed',
      auditRemark: 'The crowd laughs, the fisc fills, and no one looks at the throne. Seal it.',
    },
    {
      id: 'quiet_mercy',
      name: 'Quiet Mercy',
      description: 'The block stays empty where no crowd can make a holiday of it.',
      effect: 'The prisoner is released, not executed. Ethical score +4, imperial suspicion +1; a mercy deed.',
      auditVerdict: 'flagged',
      auditRemark: 'Mercy is a private luxury. The ledger is public. I mark the sentiment.',
    },
  ],
  libitinarius: [
    {
      id: 'pyre',
      name: 'Pyre',
      description: 'Give the body to flame and the old anger with it.',
      effect: 'The remains are consumed. Ethical score +3, dominance +1.',
      auditVerdict: 'noted',
      auditRemark: 'Ash is tidy. The Chancery notes tidiness.',
    },
    {
      id: 'grave',
      name: 'Grave',
      description: 'The marble remembers the rites even when the city forgets.',
      effect: 'The remains are consumed. Ethical score +2, faith +2, imperial arena favour +2.',
      auditVerdict: 'flagged',
      auditRemark: 'Marble keeps what the dead should have paid forward. I mark the sentiment.',
    },
    {
      id: 'study',
      name: 'Anatomical Study',
      description: 'The dead may still serve as a map.',
      effect: 'The remains are consumed. Energy up to +20 within the aether grid’s capacity (partial headroom is filled), ethical score −2, shadow +1.',
      auditVerdict: 'sealed',
      auditRemark: 'The dead make excellent maps. Seal it.',
    },
  ],
};

/** Labels used in messages and as the lasting experimental-strain marker. */
const STRAINS: Record<string, string> = {
  legion: 'Legion Strain',
  venator: 'Venator Strain',
  oracle: 'Oracle Strain',
  fury: 'Fury Tincture',
  serenity: 'Serenity Draught',
  clarity: 'Clarity Tonic',
};

function finite(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function clamp(value: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, value));
}

/**
 * Wave 26 — the Executioner's live Rooster Farce purse: 50 DA plus 110% of
 * the captive's intel, with intel rounded and clamped to 0–100 (missing or
 * non-finite intel defaults to 20).
 */
export function roosterFarcePurse(intel: number): number {
  const safeIntel = clamp(Math.round(finite(intel, 20)), 0, 100);
  return 50 + Math.round(safeIntel * 1.1);
}

function clampCounter(value: unknown, lo: number, hi: number): number {
  return clamp(finite(value), lo, hi);
}

function safeCycle(campaign: CampaignState): number {
  return Math.max(0, Math.floor(finite(campaign.cycle)));
}

function isPsychState(value: unknown): value is PsychState {
  return typeof value === 'string' && (PSYCH_STATES as readonly string[]).includes(value);
}

export function psychStateOf(value: unknown): PsychState {
  return isPsychState(value) ? value : 'steady';
}

export function psychStateLabel(value: unknown): string {
  return PSYCH_STATE_LABELS[psychStateOf(value)];
}

/** Tolerant read of a keeper standing id; unknown values read as `none`. */
export function keeperStandingOf(value: unknown): KeeperStanding {
  return typeof value === 'string' && (KEEPER_STANDINGS as readonly string[]).includes(value)
    ? (value as KeeperStanding)
    : 'none';
}

/** The shared label for a keeper standing — the ward board and any card read the same words. */
export function keeperStandingLabel(value: unknown): string {
  return KEEPER_STATE_LABELS[keeperStandingOf(value)];
}

/**
 * Wave 22 — the protocol Markus Vellus has marked on his docket for the given
 * office and cycle. Each office has three protocols; cycles rotate through
 * them, floors, and clamps negative/NaN cycles to zero. Unknown offices ''.
 */
export function chanceryChoiceProtocolId(officeId: OfficePracticeId, cycle: number): string {
  const protocols = PROTOCOLS[officeId];
  if (!protocols || protocols.length === 0) return '';
  return protocols[Math.floor(Math.max(0, finite(cycle))) % protocols.length].id;
}

/**
 * Wave 34 — the cycle the next-docket preview reads. The current cycle is
 * floored at 0 (missing/non-finite counts as 0) before advancing one, so a
 * negative or corrupt current cycle still previews the following rotation
 * instead of clamping back onto this cycle's rite.
 */
export function nextDocketCycle(cycle: unknown): number {
  return Math.max(0, Math.floor(finite(cycle))) + 1;
}

export function stateOf(campaign: CampaignState, id: string): PsychState {
  const slave = (campaign.slaves ?? []).find((s) => s && s.id === id);
  if (slave) return psychStateOf(slave.psychState);
  const inmate = (campaign.asylumInmates ?? []).find((i) => i && i.id === id);
  if (inmate) {
    // Enslavement moves the condition onto slave_asylum_<id> and steadies the
    // asylum record. An enslaved inmate can still be fielded by an asylum
    // spectacle under the original id, so follow the condition to that twin.
    if (inmate.enslaved) {
      const twin = (campaign.slaves ?? []).find((s) => s && s.id === `slave_asylum_${id}`);
      // Legacy saves held the state only on the inmate; prefer the twin only
      // when the moved state is actually present, otherwise read the old value.
      if (twin && twin.psychState !== undefined) return psychStateOf(twin.psychState);
    }
    return psychStateOf(inmate.psychState);
  }
  const prisoner = (campaign.prisoners ?? []).find((p) => p && p.id === id);
  return prisoner ? psychStateOf(prisoner.psychState) : 'steady';
}

/**
 * Wave 82 — psychiatric readback for the 3D world's Asylum Isle dossiers.
 *
 * The ward dossiers used to report only how many inmates were held; nothing
 * in the world said what the Medicus had left in their minds. This tally
 * reads the live ward through `stateOf` (so an enslaved inmate's twin is
 * followed exactly as the arena follows it) and names only the states that
 * are actually present — altered minds first, `steady` last. Pure: it never
 * mutates the campaign and is recomputed whenever the campaign is.
 */
export interface PsychWardTally {
  /** The ward roll's count: every asylumInmates entry, as the old line counted. */
  held: number;
  /** One count per state; all five keys are always present. */
  counts: Record<PsychState, number>;
  /** Non-zero states only, e.g. `feral 1 · serene 1 · steady 1`; '' when the ward is empty. */
  summary: string;
  /** Asylum Isle dossier line. */
  asylumStatsLine: string;
  /** Medicus Animi dossier line. */
  medicusStatsLine: string;
}

export function psychWardTally(campaign: CampaignState): PsychWardTally {
  const inmates = Array.isArray(campaign?.asylumInmates) ? campaign.asylumInmates : [];
  const counts: Record<PsychState, number> = { steady: 0, feral: 0, serene: 0, devout: 0, lucid: 0 };
  for (const inmate of inmates) {
    // A corrupt entry still counts as held (the old line used the list length)
    // but cannot name a state, so it reads as steady.
    const state = inmate && typeof inmate.id === 'string' ? stateOf(campaign, inmate.id) : 'steady';
    counts[state] += 1;
  }
  const order: PsychState[] = [...PSYCH_STATES.filter((state) => state !== 'steady'), 'steady'];
  const summary = order
    .filter((state) => counts[state] > 0)
    // The display word comes from the shared label table, so the tally can
    // never drift from the Polity card's wording.
    .map((state) => `${PSYCH_STATE_LABELS[state].split(' — ')[0].toLowerCase()} ${counts[state]}`)
    .join(' · ');
  const held = inmates.length;
  return {
    held,
    counts,
    summary,
    asylumStatsLine:
      held > 0
        ? `Inmates held: ${held} · ${summary} · Panopticon ward · Medicus Animi on duty`
        : 'Inmates held: 0 · Panopticon ward · Medicus Animi on duty',
    medicusStatsLine:
      held > 0
        ? `Medicus Animi · ${held} held · the sand reads: ${summary}`
        : 'Medicus Animi · Catharsis / Aversion / Conditioning · Asylum Isle',
  };
}

/** Wave 40 — mirrors getFighterCombatStats + arenaWeaponForFighter for a slave. */
function slaveArenaModifiers(campaign: CampaignState, slave: Slave): ArenaModifiers {
  const level = fighterPowerBonus(slave.combatLevel ?? 1);
  const wound = arenaWoundModifiersForFighter(campaign, 'slave', slave.id);
  const boon = arenaEpithetBoonForFighter(campaign, 'slave', slave.id);
  return {
    attack: level + wound.attack + boon.attack,
    maxHp: level + wound.maxHp + boon.maxHp,
    gearAttack: arenaWeaponForFighter(campaign, 'slave', slave.id)?.attackBonus ?? 0,
  };
}

/**
 * Wave 88 — append a subject's dependence once a Chemist draught has charged
 * it. A clean subject (no field, or 0) keeps the legacy detail untouched.
 */
function withDependenceDetail(option: OfficePracticeSubjectOption): OfficePracticeSubjectOption {
  const addiction = clamp(finite(option.drugAddiction), 0, 100);
  if (addiction <= 0) return option;
  // Keep the Chemist's `Dose n/2` suffix at the end of the detail line.
  const detail = option.detail.includes(' · Dose ')
    ? option.detail.replace(' · Dose ', ` · Addiction ${addiction} · Dose `)
    : `${option.detail} · Addiction ${addiction}`;
  return { ...option, detail };
}

function subjectOptions(campaign: CampaignState, id: OfficePracticeId): OfficePracticeSubjectOption[] {
  if (id === 'eugenicist') {
    return (campaign.slaves ?? [])
      .filter(
        (s): s is Slave =>
          !!s &&
          finite(s.health) > 0 &&
          Math.max(0, Math.min(3, Math.floor(finite(s.geneticTier)))) < 3
      )
      .map((s) => {
        const tier = clamp(Math.floor(finite(s.geneticTier)), 0, 3);
        const health = Math.floor(finite(s.health));
        return {
          id: s.id,
          name: s.name || 'Unnamed slave',
          detail: `Splice tier ${tier} · health ${health}`,
          stats: s.stats,
          health,
          rawHealth: finite(s.health),
          geneticTier: tier,
          experimentalStrain: s.experimentalStrain,
          carriedPsychState: s.psychState,
          arenaModifiers: slaveArenaModifiers(campaign, s),
        };
      });
  }
  if (id === 'chemist') {
    const slaves = (campaign.slaves ?? [])
      .filter((s): s is Slave => !!s && finite(s.health) > 0)
      .map((s) => ({
        id: s.id,
        name: s.name || 'Unnamed slave',
        detail: `Health ${Math.floor(finite(s.health))} · ${psychStateLabel(s.psychState)} · Dose ${clamp(Math.floor(finite(s.chemistDoses)), 0, 2)}/2`,
        stats: s.stats,
        health: Math.floor(finite(s.health)),
        rawHealth: finite(s.health),
        chemistDoses: clamp(Math.floor(finite(s.chemistDoses)), 0, 2),
        psychState: psychStateOf(s.psychState),
        drugAddiction: clamp(finite(s.drugAddiction), 0, 100),
      }));
    const prisoners = (campaign.prisoners ?? []).map((p) => ({
      id: p.id,
      name: p.name || 'Unnamed prisoner',
      detail: `War captive · ${psychStateLabel(p.psychState)}`,
      drugAddiction: clamp(finite(p.drugAddiction), 0, 100),
    }));
    return [...slaves, ...prisoners].map(withDependenceDetail);
  }
  if (id === 'psychiatrist') {
    return (campaign.asylumInmates ?? [])
      .filter((p): p is AsylumInmate => !!p && !p.enslaved)
      .map((p) => ({
        id: p.id,
        name: p.name || 'Unnamed inmate',
        detail: `Psyche ${Math.floor(clampCounter(p.psyche, 0, 100))} · ${psychStateLabel(p.psychState)}`,
      }));
  }
  if (id === 'executioner') {
    return (campaign.prisoners ?? []).map((p) => {
      const intel = clamp(Math.round(finite(p.infoValue, 20)), 0, 100);
      return {
        id: p.id,
        name: p.name || 'Unnamed prisoner',
        detail: `war captive · intel ${intel}${p.broken ? ' · broken' : ''}`,
        intel,
      };
    });
  }
  return (campaign.remains ?? []).map((r) => {
    const cause = typeof r.cause === 'string' && r.cause.trim() ? r.cause.trim() : 'cause unknown';
    const cycle = Number.isFinite(r.cycle) ? Math.max(0, Math.floor(r.cycle)) : 0;
    return {
      id: r.id,
      name: r.name || 'Unnamed remains',
      detail: `awaiting the rites · ${REMAINS_KIND_LABELS[r.kind] ?? 'Other'} · ${cause} · cycle ${cycle}`,
    };
  });
}

function officeHeld(campaign: CampaignState, id: OfficePracticeId): boolean {
  return campaign.currentOfficeId === id || campaign.currentOfficeId === 'imperator';
}

export function officePracticeView(campaign: CampaignState, id: OfficePracticeId): OfficePracticeView {
  const meta = PRACTICES[id];
  const cycle = safeCycle(campaign);
  const lastCycle = campaign.officePractices?.lastCycle?.[id];
  const usedThisCycle = lastCycle === cycle;
  const subjects = subjectOptions(campaign, id);
  const held = officeHeld(campaign, id);
  const energyStock = Math.max(0, finite(campaign.energyStockpile));
  const headroom = Math.max(0, aetherCapacity(campaign) - energyStock);
  const inPower = isMarkusInPower(campaign) && !campaign.endingReached;
  const purseProtocolId = chanceryChoiceProtocolId(id, cycle);

  let sharedReason = '';
  if (!held) {
    sharedReason = `Requires the office of ${meta.name} (or the Imperium).`;
  } else if (usedThisCycle) {
    sharedReason = 'Already practised this cycle.';
  } else if (subjects.length === 0) {
    sharedReason = meta.emptyReason;
  }

  const protocols: OfficePracticeProtocolOption[] = PROTOCOLS[id].map((p) => {
    const costDinarii = p.costDinarii ?? meta.costDinarii;
    const costEnergy = p.costEnergy ?? meta.costEnergy;
    let reason = sharedReason;
    if (reason === '') {
      const lacking: string[] = [];
      if (finite(campaign.dinarii) < costDinarii) lacking.push(`${costDinarii} DA`);
      if (energyStock < costEnergy) lacking.push(`${costEnergy} energy`);
      if (lacking.length > 0) reason = `Requires ${lacking.join(' and ')}.`;
      else if (id === 'libitinarius' && p.id === 'study' && headroom <= 0) {
        reason = 'The aether grid has no room for another charge.';
      }
    }
    return {
      ...p,
      costDinarii,
      costEnergy,
      available: reason === '',
      reason,
      markedForPurse: inPower && purseProtocolId === p.id,
    };
  });

  return {
    id,
    name: meta.name,
    latin: meta.latin,
    blurb: meta.blurb,
    targetLabel: meta.targetLabel,
    usedThisCycle,
    officeHeld: held,
    subjects,
    protocols,
  };
}

function safeStats(stats: Partial<CharacterStats> | undefined): CharacterStats {
  const base: CharacterStats = {
    might: clamp(finite(stats?.might, 6), 1, 12),
    agility: clamp(finite(stats?.agility, 6), 1, 12),
    intellect: clamp(finite(stats?.intellect, 6), 1, 12),
    charisma: clamp(finite(stats?.charisma, 6), 1, 12),
    cunning: clamp(finite(stats?.cunning, 6), 1, 12),
    resilience: clamp(finite(stats?.resilience, 6), 1, 12),
  };
  if (stats && Number.isFinite(stats.luck)) base.luck = stats.luck;
  return base;
}

function bumpStats(
  stats: Partial<CharacterStats> | undefined,
  bumps: Partial<Record<keyof CharacterStats, number>>
): CharacterStats {
  const next = safeStats(stats);
  for (const key of Object.keys(bumps) as Array<keyof CharacterStats>) {
    const delta = bumps[key] ?? 0;
    const current = next[key];
    if (typeof current === 'number') next[key] = clamp(current + delta, 1, 12);
  }
  return next;
}

interface ChemistEffectDef {
  bumps: Partial<Record<keyof CharacterStats, number>>;
  /** Health change the protocol attempts while the subject can still be quickened. */
  healthDelta: number;
  state: PsychState;
}

interface EugenicistEffectDef {
  bumps: Partial<Record<keyof CharacterStats, number>>;
  healthLoss: number;
  state: PsychState;
}

/**
 * Wave 38 — the single source of truth for what each Chemist/Eugenicist
 * protocol does to a living slave. `spliceOrDose` (the real practice) and the
 * exported preview helpers both read these tables, so the pre-commit preview
 * cannot silently drift from the outcome.
 */
const CHEMIST_EFFECTS: Record<string, ChemistEffectDef> = {
  fury: { bumps: { might: 2 }, healthDelta: -6, state: 'feral' },
  serenity: { bumps: { resilience: 2 }, healthDelta: 8, state: 'serene' },
  clarity: { bumps: { intellect: 2, agility: 2 }, healthDelta: 0, state: 'lucid' },
};

const EUGENICIST_EFFECTS: Record<string, EugenicistEffectDef> = {
  legion: { bumps: { might: 3, resilience: 3 }, healthLoss: 10, state: 'steady' },
  venator: { bumps: { agility: 4, might: 2 }, healthLoss: 8, state: 'steady' },
  oracle: { bumps: { intellect: 4, resilience: 3 }, healthLoss: 6, state: 'lucid' },
};

/** Wave 38 — one stat's current→next value in a pre-commit outcome preview. */
export interface PracticeStatChange {
  stat: keyof CharacterStats;
  from: number;
  to: number;
}

/** Wave 38 — the exact result a Chemist draught would have on one slave. */
export interface ChemistOutcomePreview {
  protocolId: string;
  /** The draught marker the Chemist writes to `lastDraught`. */
  strain: string;
  /** The arena condition the draught will leave behind (it always shifts). */
  nextState: PsychState;
  dosesBefore: number;
  dosesAfter: number;
  /** True at two or more prior doses: stats and health stay put, only the condition shifts. */
  capped: boolean;
  /** Sanitized current stat block (1–12; missing/corrupt stats fall back per `safeStats`). */
  statsBefore: CharacterStats;
  /** Predicted stat block; equals `statsBefore` when capped (the real practice leaves stats untouched). */
  statsAfter: CharacterStats;
  healthBefore: number;
  healthAfter: number;
  /** Health delta applied while quickening; 0 when capped or when the protocol does not touch health. */
  healthDelta: number;
  /** Stats this dose quickens, in protocol order; empty when capped. */
  statChanges: PracticeStatChange[];
  /** Wave 88 — drug dependence before this draught (an undefined field starts at 0). */
  addictionBefore: number;
  /** Wave 88 — drug dependence after the shared 12-point draught charge, capped at 100. */
  addictionAfter: number;
  /** Wave 88 — the dependence actually charged (0 once the subject is at 100). */
  addictionDelta: number;
}

/**
 * Wave 40 — the enslaved-fighter statline a splice leaves on the sand (full
 * health, after the conditioned psych state, before arena calling boons).
 */
export interface SplicedArenaStatPreview {
  maxHp: number;
  hp: number;
  attack: number;
  shield: number;
  armor: number;
  moveRange: number;
}

/** Wave 38 — the exact result a Eugenicist splice would have on one slave. */
export interface EugenicistOutcomePreview {
  protocolId: string;
  nextState: PsychState;
  strain: string;
  tierBefore: number;
  tierAfter: number;
  statsBefore: CharacterStats;
  statsAfter: CharacterStats;
  healthBefore: number;
  healthAfter: number;
  /** Stats this splice quickens, in protocol order. */
  statChanges: PracticeStatChange[];
  /** Wave 40 — player-facing name of the strain the subject carries right now ('Unrefined' when none/unknown). */
  currentStrain: string;
  /** Wave 40 — the subject is already at splice tier 3/3 (direct helper calls only; the practice filters such slaves out). */
  capped: boolean;
  /** Wave 40 — every stat this protocol would raise is already at its ceiling: statsAfter equals statsBefore. */
  noStatGain: boolean;
  /** Wave 40 — this splice resets a Lucid subject to Steady, losing Lucid's attack and shield. */
  clearsLucid: boolean;
  /** Wave 40 — the physical trait this strain adds on the sand ('' when none). */
  phenotypeGrant: string;
  /** Wave 40 — the unit the sand would receive before the splice, and after it (before calling boons). */
  arenaBefore: SplicedArenaStatPreview;
  arenaAfter: SplicedArenaStatPreview;
}

type OutcomeSubjectInput = Pick<
  OfficePracticeSubjectOption,
  'stats' | 'health' | 'rawHealth' | 'geneticTier' | 'chemistDoses' | 'psychState' | 'drugAddiction' | 'carriedPsychState' | 'experimentalStrain' | 'arenaModifiers'
>;

function outcomeHealth(subject: OutcomeSubjectInput | undefined): number | undefined {
  if (!subject) return undefined;
  const health = subject.rawHealth ?? subject.health;
  return typeof health === 'number' && Number.isFinite(health) ? health : undefined;
}

function statChangesOf(
  before: CharacterStats,
  after: CharacterStats,
  bumps: Partial<Record<keyof CharacterStats, number>>
): PracticeStatChange[] {
  return (Object.keys(bumps) as Array<keyof CharacterStats>).map((stat) => ({
    stat,
    from: before[stat] ?? 0,
    to: after[stat] ?? 0,
  }));
}

/**
 * Wave 38 — predict the Chemist's exact outcome for one subject and protocol.
 * Returns null for an unknown protocol or a subject with no usable metadata
 * (for example a war captive, whose Chemist dose only sets the condition).
 * Missing/corrupt stats are sanitized exactly as `bumpStats`/`safeStats` do in
 * the real practice; doses clamp to 0–2, stats to 1–12 and health to 1–100.
 */
export function previewChemistOutcome(
  subject: OutcomeSubjectInput | undefined,
  protocolId: string
): ChemistOutcomePreview | null {
  const effect = CHEMIST_EFFECTS[protocolId];
  const health = outcomeHealth(subject);
  if (!effect || !subject || health === undefined) return null;
  const dosesBefore = clamp(Math.floor(finite(subject.chemistDoses)), 0, 2);
  const capped = dosesBefore >= 2;
  const statsBefore = safeStats(subject.stats);
  const statsAfter = capped ? statsBefore : bumpStats(subject.stats, effect.bumps);
  const healthAfter = capped
    ? clamp(finite(health), 1, 100)
    : clamp(finite(health) + effect.healthDelta, 1, 100);
  const addictionBefore = clamp(finite(subject.drugAddiction), 0, 100);
  const addictionAfter = doseDependence(subject.drugAddiction, CHEMIST_DOSE_DEPENDENCE);
  return {
    protocolId,
    strain: STRAINS[protocolId],
    nextState: effect.state,
    dosesBefore,
    dosesAfter: Math.min(2, dosesBefore + 1),
    capped,
    statsBefore,
    statsAfter,
    healthBefore: health,
    healthAfter,
    healthDelta: capped ? 0 : effect.healthDelta,
    statChanges: capped ? [] : statChangesOf(statsBefore, statsAfter, effect.bumps),
    addictionBefore,
    addictionAfter,
    addictionDelta: addictionAfter - addictionBefore,
  };
}

/**
 * Wave 40 — the same arithmetic the slave unit goes through in
 * createCombatEncounter: characterCombatStats, plus combat level / wounds /
 * epithet boon, plus fitted weapon attack, then the conditioned psych state
 * (applySubjectPsychologyToEncounter), then the strain's physical phenotype.
 * `hp` is full health (the unit is created at maxHp).
 */
function arenaStatPreview(
  stats: CharacterStats,
  psychState: PsychState,
  strain: unknown,
  modifiers: ArenaModifiers | undefined
): SplicedArenaStatPreview {
  const sheet = characterCombatStats(stats);
  const liveAttack = Math.max(1, sheet.attack + finite(modifiers?.attack));
  const liveMaxHp = Math.max(1, sheet.maxHp + finite(modifiers?.maxHp));
  const attack = Math.max(1, liveAttack + finite(modifiers?.gearAttack));
  const form = previewPsychArenaStats(psychState, { hp: liveMaxHp, attack, shield: 4 });
  const phenotype = splicedArenaPhenotype(strain);
  return {
    maxHp: form.maxHp,
    hp: form.hp,
    attack: form.attack,
    shield: form.shield,
    armor: phenotype.armor,
    moveRange: phenotype.moveRange,
  };
}

/**
 * Wave 38 — predict the Eugenicist's exact outcome for one subject and
 * protocol. Returns null for an unknown protocol or a subject with no usable
 * health metadata. Stats clamp to 1–12, health to 1–100 and the splice tier
 * rises by one to a maximum of 3; the condition is set by the protocol.
 *
 * Wave 40 — also predicts the arena statline the splice leaves on the sand
 * (before calling boons), the strain already carried, and the capped /
 * no-stat-gain / clears-Lucid warnings the panel prints.
 */
export function previewEugenicistOutcome(
  subject: OutcomeSubjectInput | undefined,
  protocolId: string
): EugenicistOutcomePreview | null {
  const effect = EUGENICIST_EFFECTS[protocolId];
  const health = outcomeHealth(subject);
  if (!effect || !subject || health === undefined) return null;
  const statsBefore = safeStats(subject.stats);
  const statsAfter = bumpStats(subject.stats, effect.bumps);
  const tierBefore = clamp(Math.floor(finite(subject.geneticTier)), 0, 3);
  const statChanges = statChangesOf(statsBefore, statsAfter, effect.bumps);
  const currentState = psychStateOf(subject.carriedPsychState ?? subject.psychState);
  return {
    protocolId,
    nextState: effect.state,
    strain: STRAINS[protocolId],
    tierBefore,
    tierAfter: Math.min(3, tierBefore + 1),
    statsBefore,
    statsAfter,
    healthBefore: health,
    healthAfter: clamp(finite(health) - effect.healthLoss, 1, 100),
    statChanges: statChangesOf(statsBefore, statsAfter, effect.bumps),
    currentStrain: spliceStrainLabel(subject.experimentalStrain),
    capped: tierBefore >= 3,
    noStatGain: statChanges.every((change) => change.from === change.to),
    clearsLucid: currentState === 'lucid' && effect.state !== 'lucid',
    phenotypeGrant: splicedArenaPhenotype(protocolId).grant,
    arenaBefore: arenaStatPreview(statsBefore, currentState, subject.experimentalStrain, subject.arenaModifiers),
    arenaAfter: arenaStatPreview(statsAfter, effect.state, protocolId, subject.arenaModifiers),
  };
}

/**
 * Alter a living slave through one Eugenicist or Chemist protocol. Keeps the
 * roster otherwise intact, clamps stats to 1–12 and health to 1–100, and sets
 * the lasting experimental strain marker.
 */
function spliceOrDose(
  campaign: CampaignState,
  slaveId: string,
  protocolId: string
): { campaign: CampaignState; message: string } | null {
  const slave = (campaign.slaves ?? []).find((s) => s && s.id === slaveId);
  if (!slave || finite(slave.health) <= 0) return null;
  let next: Slave = slave;
  let message = '';
  if (protocolId === 'legion' || protocolId === 'venator' || protocolId === 'oracle') {
    const outcome = previewEugenicistOutcome(slave, protocolId);
    if (!outcome) return null;
    next = {
      ...slave,
      stats: outcome.statsAfter,
      health: outcome.healthAfter,
      geneticTier: outcome.tierAfter,
      experimentalStrain: outcome.strain,
      // Each splice fixes its own arena condition: only the Oracle is Lucid.
      psychState: (protocolId === 'oracle' ? 'lucid' : 'steady') as PsychState,
    };
    message = `The Eugenicist splices ${slave.name} into the ${outcome.strain}: splice tier ${outcome.tierAfter}/3, experimental creature ready for the arena.${
      protocolId === 'oracle'
        ? ' The Oracle strain gains the Lucid arena condition.'
        : ' The splice steadies the creature and clears any prior arena condition.'
    }${
      outcome.tierAfter >= 2 ? ' Eligible for the Ludi Monstrorum.' : ''
    }`;
  } else if (protocolId === 'fury' || protocolId === 'serenity' || protocolId === 'clarity') {
    const outcome = previewChemistOutcome(slave, protocolId);
    if (!outcome) return null;
    next = addDrugDependence(
      {
        ...slave,
        stats: outcome.statsAfter,
        health: outcome.healthAfter,
        psychState: outcome.nextState,
        lastDraught: outcome.strain,
        chemistDoses: outcome.dosesAfter,
      },
      CHEMIST_DOSE_DEPENDENCE
    );
    message = `The Chemist doses ${slave.name} with the ${outcome.strain}: ${psychStateLabel(outcome.nextState)}. ${
      outcome.capped
        ? 'The attributes are set; the draught only shifts the arena condition now.'
        : `Dose ${outcome.dosesBefore + 1} of 2: the attributes quicken.`
    } Addiction +${outcome.addictionDelta} (${outcome.addictionBefore}→${outcome.addictionAfter}).`;
  } else {
    return null;
  }
  return {
    campaign: { ...campaign, slaves: (campaign.slaves ?? []).map((s) => (s.id === slaveId ? next : s)) },
    message,
  };
}

/** Markus Vellus's static Chancery stamp for one protocol. */
export function chanceryAudit(
  officeId: OfficePracticeId,
  protocolId: string
): { verdict: ChanceryAuditVerdict; remark: string } {
  const protocol = PROTOCOLS[officeId]?.find((p) => p.id === protocolId);
  if (!protocol) return { verdict: 'noted', remark: '' };
  return { verdict: protocol.auditVerdict, remark: protocol.auditRemark };
}

/**
 * Apply Markus's verdict to the existing markusDispleasure ledger, and only
 * while he holds the Shadow Chancellor's seat. It never collects a levy or a
 * purge itself — stepMarkusLedger remains the single collector next cycle.
 */
export function applyChanceryAudit(
  campaign: CampaignState,
  officeId: OfficePracticeId,
  protocolId: string
): {
  state: CampaignState;
  verdict: ChanceryAuditVerdict;
  remark: string;
  delta: number;
  inPower: boolean;
} {
  const { verdict, remark } = chanceryAudit(officeId, protocolId);
  const inPower = isMarkusInPower(campaign) && !campaign.endingReached;
  const raw = CHANCERY_AUDIT_DELTA[verdict];
  if (!inPower || raw === 0) {
    return { state: campaign, verdict, remark, delta: 0, inPower };
  }
  const before = clamp(finite(campaign.markusDispleasure), 0, 100);
  const after = clamp(before + raw, 0, 100);
  if (after === before) {
    return { state: campaign, verdict, remark, delta: 0, inPower };
  }
  return {
    state: { ...campaign, markusDispleasure: after },
    verdict,
    remark,
    delta: after - before,
    inPower,
  };
}

export function chanceryAuditSuffix(
  verdict: ChanceryAuditVerdict,
  remark: string,
  delta: number,
  inPower: boolean
): string {
  const head = ` Chancery audit — ${CHANCERY_AUDIT_LABELS[verdict]}${inPower ? '' : ' (advisory)'}: “${remark}”`;
  if (!inPower) return head;
  if (delta < 0) return `${head} The ledger eases.`;
  if (delta > 0) return `${head} The ledger is marked against you.`;
  return head;
}

/**
 * Play one office protocol on one subject. Pure: returns an error result
 * (state unchanged) for an unheld office, a cycle already used, a missing
 * cost, an unknown protocol or a subject outside the calling's eligible list.
 */
export function performOfficePractice(
  campaign: CampaignState,
  officeId: OfficePracticeId,
  protocolId: string,
  subjectId: string
): { state: CampaignState; ok: boolean; message: string } {
  if (!OFFICE_PRACTICE_IDS.includes(officeId)) {
    return { state: campaign, ok: false, message: 'Unknown Doctrinal Office practice.' };
  }
  const view = officePracticeView(campaign, officeId);
  const protocol = view.protocols.find((p) => p.id === protocolId);
  if (!protocol) {
    return { state: campaign, ok: false, message: `Unknown protocol for the ${view.name}.` };
  }
  if (!protocol.available) {
    return { state: campaign, ok: false, message: protocol.reason };
  }
  const subject = view.subjects.find((s) => s.id === subjectId);
  if (!subject) {
    return { state: campaign, ok: false, message: `Choose an eligible ${view.targetLabel}.` };
  }

  const costDA = protocol.costDinarii;
  const costEnergy = protocol.costEnergy;
  let next: CampaignState = {
    ...campaign,
    dinarii: Math.max(0, finite(campaign.dinarii) - costDA),
    energyStockpile: Math.max(0, finite(campaign.energyStockpile) - costEnergy),
  };
  let message = '';

  if (officeId === 'chemist' && (next.prisoners ?? []).some((p) => p && p.id === subjectId)) {
    const prisoner = next.prisoners!.find((p) => p.id === subjectId)!;
    const psychState: PsychState =
      protocolId === 'fury' ? 'feral' : protocolId === 'serenity' ? 'serene' : 'lucid';
    const addictionBefore = clamp(finite(prisoner.drugAddiction), 0, 100);
    const addictionAfter = doseDependence(addictionBefore, CHEMIST_DOSE_DEPENDENCE);
    next = {
      ...next,
      prisoners: (next.prisoners ?? []).map((p) =>
        p.id === subjectId
          ? addDrugDependence({ ...p, psychState }, CHEMIST_DOSE_DEPENDENCE)
          : p
      ),
    };
    message = `The Chemist doses ${prisoner.name} with the ${STRAINS[protocolId]}: ${psychStateLabel(psychState)}. The captive will carry it onto the sand. Addiction +${addictionAfter - addictionBefore} (${addictionBefore}→${addictionAfter}).`;
  } else if (officeId === 'eugenicist' || officeId === 'chemist') {
    const result = spliceOrDose(next, subjectId, protocolId);
    if (!result) {
      return { state: campaign, ok: false, message: 'The subject can no longer take the protocol.' };
    }
    next = result.campaign;
    message = result.message;
  } else if (officeId === 'psychiatrist') {
    const inmate = (next.asylumInmates ?? []).find((i) => i && i.id === subjectId);
    if (!inmate) return { state: campaign, ok: false, message: 'Patient not found.' };
    const psychState: PsychState =
      protocolId === 'catharsis' ? 'serene' : protocolId === 'aversion' ? 'devout' : 'feral';
    const updated: AsylumInmate = {
      ...inmate,
      psyche: clamp(
        clampCounter(inmate.psyche, 0, 100) +
          (protocolId === 'catharsis' ? 20 : protocolId === 'aversion' ? -15 : -5),
        0,
        100
      ),
      criminalRecord:
        protocolId === 'catharsis'
          ? clamp(clampCounter(inmate.criminalRecord, 0, 100) - 10, 0, 100)
          : clampCounter(inmate.criminalRecord, 0, 100),
      psychState,
    };
    next = {
      ...next,
      asylumInmates: (next.asylumInmates ?? []).map((i) => (i.id === subjectId ? updated : i)),
    };
    message = `The Psychiatrist leads ${inmate.name} through ${protocol.name}: psyche ${updated.psyche}/100, ${psychStateLabel(psychState)}.`;
  } else if (officeId === 'executioner') {
    const prisoner = (next.prisoners ?? []).find((p) => p && p.id === subjectId);
    if (!prisoner) return { state: campaign, ok: false, message: 'Prisoner not found.' };
    const intel = clamp(Math.round(finite(prisoner.infoValue, 20)), 0, 100);
    next = {
      ...next,
      prisoners: (next.prisoners ?? []).filter((p) => p.id !== subjectId),
    };
    if (protocolId === 'public_example') {
      next = {
        ...next,
        dominance: clamp(clampCounter(next.dominance, 0, 100) + 4, 0, 100),
        imperialSuspicion: clamp(clampCounter(next.imperialSuspicion, 0, 100) - 3, 0, 100),
        ethicalScore: clamp(clampCounter(next.ethicalScore, -100, 100) - 4, -100, 100),
        alignment: {
          ...next.alignment,
          tyranny: clamp(clampCounter(next.alignment?.tyranny, -100, 100) + 2, -100, 100),
        },
        nations: (next.nations ?? []).map((n) =>
          n.id === prisoner.originNationId
            ? { ...n, stability: clamp(clampCounter(n.stability, 0, 100) - 2, 0, 100) }
            : n
        ),
      };
      next = recordDeed(next, 'execution', `Executed ${prisoner.name} via ${protocol.name}.`);
      next = recordRemains(next, {
        name: prisoner.name,
        kind: 'prisoner',
        cause: `executed by the Carnifex (${protocol.name})`,
        location: 'the marble',
      });
      message = `The Executioner makes a public example of ${prisoner.name}: dominance +4, imperial suspicion −3, tyranny +2, ethical score −4, origin stability −2. An execution deed and a body for the marble remain. The prisoner is gone.`;
    } else if (protocolId === 'rooster_farce') {
      const purse = roosterFarcePurse(intel);
      next = {
        ...next,
        dominance: clamp(clampCounter(next.dominance, 0, 100) + 1, 0, 100),
        dinarii: finite(next.dinarii) + purse,
        ethicalScore: clamp(clampCounter(next.ethicalScore, -100, 100) - 4, -100, 100),
        alignment: {
          ...next.alignment,
          tyranny: clamp(clampCounter(next.alignment?.tyranny, -100, 100) + 1, -100, 100),
        },
      };
      next = recordDeed(next, 'execution', `Executed ${prisoner.name} via ${protocol.name}.`);
      next = recordRemains(next, {
        name: prisoner.name,
        kind: 'prisoner',
        cause: `executed by the Carnifex (${protocol.name})`,
        location: 'the marble',
      });
      message = `The Executioner sells ${prisoner.name} to the rooster farce: dinarii +${purse} (intel ${intel}), dominance +1, tyranny +1, ethical score −4. An execution deed and a body for the marble remain. The prisoner is gone.`;
    } else {
      next = {
        ...next,
        ethicalScore: clamp(clampCounter(next.ethicalScore, -100, 100) + 4, -100, 100),
        imperialSuspicion: clamp(clampCounter(next.imperialSuspicion, 0, 100) + 1, 0, 100),
      };
      next = recordDeed(next, 'mercy', `Released ${prisoner.name} by quiet mercy.`);
      message = `The Executioner grants ${prisoner.name} a quiet mercy and releases them: ethical score +4, imperial suspicion +1; a mercy deed. The prisoner leaves the cells.`;
    }
  } else {
    const remains = (next.remains ?? []).find((r) => r && r.id === subjectId);
    if (!remains) return { state: campaign, ok: false, message: 'Remains not found.' };
    next = {
      ...next,
      remains: (next.remains ?? []).filter((r) => r.id !== subjectId),
    };
    if (protocolId === 'pyre') {
      next = {
        ...next,
        ethicalScore: clamp(clampCounter(next.ethicalScore, -100, 100) + 3, -100, 100),
        dominance: clamp(clampCounter(next.dominance, 0, 100) + 1, 0, 100),
      };
      message = `The Libitinarius gives ${remains.name} to the pyre: ethical score +3, dominance +1.`;
    } else if (protocolId === 'grave') {
      next = {
        ...next,
        ethicalScore: clamp(clampCounter(next.ethicalScore, -100, 100) + 2, -100, 100),
        faithLevel: clamp(clampCounter(next.faithLevel, 0, 100) + 2, 0, 100),
        imperatorArenaFavor: clamp(clampCounter(next.imperatorArenaFavor, -100, 200) + 2, -100, 200),
      };
      message = `The Libitinarius lays ${remains.name} in the marble grave: ethical score +2, faith +2, imperial arena favour +2.`;
    } else {
      const capacity = aetherCapacity(campaign);
      const stock = Math.max(0, finite(next.energyStockpile));
      const gained = Math.min(20, Math.max(0, capacity - stock));
      next = {
        ...next,
        energyStockpile: stock + gained,
        ethicalScore: clamp(clampCounter(next.ethicalScore, -100, 100) - 2, -100, 100),
        alignment: {
          ...next.alignment,
          shadow: clamp(clampCounter(next.alignment?.shadow, -100, 100) + 1, -100, 100),
        },
      };
      message = `The Libitinarius makes an anatomical study of ${remains.name}: energy +${gained} within the aether grid’s capacity, ethical score −2, shadow +1.`;
    }
  }

  if (typeof protocol.ethicalDelta === 'number' && protocol.ethicalDelta !== 0) {
    next = {
      ...next,
      ethicalScore: clamp(
        clampCounter(next.ethicalScore, -100, 100) + protocol.ethicalDelta,
        -100,
        100
      ),
    };
  }

  const audit = applyChanceryAudit(next, officeId, protocolId);
  message = `${message}${chanceryAuditSuffix(
    audit.verdict,
    audit.remark,
    audit.delta,
    audit.inPower
  )}`;
  const markedForPurse =
    audit.inPower && chanceryChoiceProtocolId(officeId, campaign.cycle) === protocolId;
  if (markedForPurse) {
    message += ` The Chancery’s Purse: ${protocol.name} was marked on this cycle’s docket. His clerk counts out ${CHANCERY_PURSE_DA} DA.`;
  }
  next = {
    ...audit.state,
    ...(markedForPurse
      ? { dinarii: Math.max(0, finite(audit.state.dinarii)) + CHANCERY_PURSE_DA }
      : {}),
    officePractices: {
      ...next.officePractices,
      lastCycle: { ...(next.officePractices?.lastCycle ?? {}), [officeId]: safeCycle(campaign) },
    },
    markusBriefing: message,
  };
  return { state: next, ok: true, message };
}

/** Tolerate missing/corrupt old saves: keep only known ids and finite cycles. */
export function normalizeOfficePractices(value: unknown): OfficePracticesState {
  if (!value || typeof value !== 'object') return {};
  const raw = (value as { lastCycle?: unknown }).lastCycle;
  if (!raw || typeof raw !== 'object') return {};
  const lastCycle: Partial<Record<OfficePracticeId, number>> = {};
  for (const id of OFFICE_PRACTICE_IDS) {
    const n = (raw as Record<string, unknown>)[id];
    if (typeof n === 'number' && Number.isFinite(n)) lastCycle[id] = Math.max(0, Math.floor(n));
  }
  return Object.keys(lastCycle).length > 0 ? { lastCycle } : {};
}

function subjectUnitIds(subjectId: string): string[] {
  return [`ally_bout_${subjectId}`, `slave_${subjectId}`, `ally_${subjectId}`, `pet_${subjectId}`];
}

export interface PsychArenaStatline {
  maxHp: number;
  hp: number;
  attack: number;
  shield: number;
}

/**
 * Wave 29 — the single source of truth for how a psychological state bends an
 * arena statline. `applySubjectPsychologyToEncounter` (live units, any health)
 * and `previewPsychArenaStats` (full-health preview) both run through here so
 * the numbers shown by the Psychiatrist can never drift from the sand.
 * Corrupt/non-finite stats are floored exactly as the encounter code always
 * did; every arithmetic step and clamp is preserved from Wave 22.
 */
function applyPsychStateToStatline(
  state: PsychState,
  stats: { hp: number; maxHp: number; attack: number; shield: number }
): PsychArenaStatline {
  const attack = finite(stats.attack);
  const shield = finite(stats.shield);
  const hp = finite(stats.hp);
  // A living unit with a missing/corrupt maxHp must never be killed by the
  // devout bonus's hp cap; floor the cap at its current health.
  const maxHp = Math.max(finite(stats.maxHp), hp);
  let nextAttack = attack;
  let nextShield = shield;
  let nextMaxHp = maxHp;
  let nextHp = hp;
  if (state === 'feral') {
    nextAttack = attack + Math.max(2, Math.round(attack * 0.15));
    nextMaxHp = Math.max(1, maxHp - Math.max(1, Math.round(maxHp * 0.1)));
    nextHp = Math.min(hp, nextMaxHp);
  } else if (state === 'serene') {
    nextShield = shield + 8;
  } else if (state === 'devout') {
    const bonus = Math.max(2, Math.round(maxHp * 0.15));
    nextMaxHp = maxHp + bonus;
    nextHp = Math.min(nextMaxHp, hp + bonus);
    nextAttack = Math.max(1, attack - Math.max(1, Math.round(attack * 0.05)));
    nextShield = shield + 4;
  } else if (state === 'lucid') {
    nextAttack = attack + Math.round(attack * 0.1);
    nextShield = shield + 4;
  }
  return { maxHp: nextMaxHp, hp: nextHp, attack: nextAttack, shield: nextShield };
}

/**
 * Wave 29 — the arena statline a full-health fighter with the given base
 * stats walks onto the sand with under `state`. Non-finite base values count
 * as 0 (the same guard the live unit code applies); an unknown state behaves
 * like Steady.
 */
export function previewPsychArenaStats(
  state: PsychState,
  base: { hp: number; attack: number; shield: number }
): PsychArenaStatline {
  const baseHp = finite(base?.hp);
  return applyPsychStateToStatline(psychStateOf(state), {
    hp: baseHp,
    maxHp: baseHp,
    attack: finite(base?.attack),
    shield: finite(base?.shield),
  });
}

/**
 * Apply a chosen subject's lasting psychological state to their player unit(s)
 * in an arena encounter. Only living units are touched; the input is never
 * mutated. Call before rank boons so calling buffs stack on top.
 */
export function applySubjectPsychologyToEncounter(
  combat: CombatState,
  campaign: CampaignState,
  subjectId?: string
): CombatState {
  const id = subjectId ?? combat.spectatorBout?.fighter?.id;
  if (!id) return combat;
  const state = stateOf(campaign, id);
  if (state === 'steady') return combat;
  const ids = new Set(subjectUnitIds(id));
  let changed = false;
  const units = combat.units.map((unit) => {
    if (!unit || unit.faction !== 'player' || !ids.has(unit.id) || finite(unit.hp) <= 0) return unit;
    const hp = finite(unit.hp);
    const attack = finite(unit.attack);
    const shield = finite(unit.shield);
    const maxHp = Math.max(finite(unit.maxHp), hp);
    const next = applyPsychStateToStatline(state, { hp, maxHp, attack, shield });
    if (
      next.attack === attack &&
      next.shield === shield &&
      next.maxHp === maxHp &&
      next.hp === hp
    ) {
      return unit;
    }
    changed = true;
    return { ...unit, attack: next.attack, shield: next.shield, maxHp: next.maxHp, hp: next.hp };
  });
  return changed ? { ...combat, units } : combat;
}
