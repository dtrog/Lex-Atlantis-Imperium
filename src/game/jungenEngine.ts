/**
 * Wave 110 — The Atlantis Jungen: the Concilium Umbrae.
 *
 * Where the Mädchen is forged on the sand, a son of sufficient intellect and
 * cunning is taken into the shadow council and drilled in the mind. This
 * module mirrors `madchenEngine.ts` for the Jungen's enrolment gate, the four
 * training cycles and the graduation purse, and carries the two pillars that
 * are new to the Jungen:
 *
 *   - **darkness** (0–100) rises with every rite (`JUNGEN_DARKNESS_RISE`). At
 *     `JUNGEN_SHADOW_SEIZURE_THRESHOLD` the Junge seizes his own satisfaction
 *     and breaks a mind without the player's leave — the shadow took him.
 *   - **the Psychiatrist** can ease the darkness by d6+3 per session, but only
 *     up to `JUNGEN_PSYCHIATRIST_MAX_SESSIONS`: beyond the fourth there is a
 *     root she cannot reach.
 *
 * The four mind rites themselves (the Zersetzung dialogue, the torture act, the
 * interrogation, the splicing) live in their own lanes; this engine owns the
 * record they read and write, and the darkness ledger they feed.
 */
import {
  consumeSentient,
  donorKindOfBeast,
  hashString,
  MUTAGEN_DOSES,
  OFFICINA_DONOR_KINDS,
  OFFICINA_DONOR_TIER,
  spliceJungenSubject,
  type MutagenDose,
  type OfficinaDonorKind,
} from './beastLabEngine';
import { recordRemains } from './undertakerEngine';
import { consumeJungenViceDose } from './jungenOperations';
import type {
  AsylumInmate,
  AutonomousAgent,
  BeastCompanion,
  CampaignState,
  DynastyHeir,
  JungenCycleLedger,
  JungenLedgerSon,
  JungenMindRiteKind,
  JungenMindRiteRecord,
  JungenOperationRecord,
  PolityChronicleEntry,
} from './types';

/** Intellect + cunning a boy needs before the Concilium Umbrae will take him. */
export const JUNGEN_POTENTIAL = 16;
/** Mind drills (one per cycle) before a Junge graduates. */
export const JUNGEN_TRAINING_CYCLES = 4;
/** Graduation purse: +30 DA, and +5 glory (crowd favour, as for the Mädchen). */
export const JUNGEN_GRADUATE_REWARD_DA = 30;
export const JUNGEN_GRADUATE_GLORY = 5;
/** The darkness meter's ceiling. */
export const JUNGEN_DARKNESS_MAX = 100;
/** At or above this darkness a Junge seizes his own satisfaction. */
export const JUNGEN_SHADOW_SEIZURE_THRESHOLD = 85;
/** Beyond this many psychiatrist sessions the root cannot be reached. */
export const JUNGEN_PSYCHIATRIST_MAX_SESSIONS = 4;
/** Wave 126 — the psychiatrist's flat fee, in DA, for one session. */
export const JUNGEN_PSYCHIATRIST_FEE_DA = 25;
/** Wave 126 — heat at or below this line is tolerated; only the excess is billed. */
export const JUNGEN_HEAT_FREE_ALLOWANCE = 40;
/** Wave 126 — heat cooled at every cycle settle (floor 0). */
export const JUNGEN_HEAT_COOL_PER_CYCLE = 10;
/** A Junge can call at most this many gang brothers. */
export const JUNGEN_MAX_GANG = 4;

/** Darkness added by each successful mind rite. */
export const JUNGEN_DARKNESS_RISE: Record<JungenMindRiteKind, number> = {
  zersetzung: 18,
  torture: 12,
  interrogation: 15,
  splicing: 20,
};

/** The four rites are taken in this order: each one unlocks the next. */
export const JUNGEN_RITE_ORDER: readonly JungenMindRiteKind[] = ['zersetzung', 'torture', 'interrogation', 'splicing'];

/** A shadow seizure sheds this many darkness points (inclusive range). */
export const JUNGEN_SHADOW_SEIZURE_DROP_MIN = 25;
export const JUNGEN_SHADOW_SEIZURE_DROP_MAX = 50;
/** Wave 129 — darkness at or below this floor leaves the interrogation yield at its base. */
export const JUNGEN_INTERROGATION_YIELD_FLOOR = 10;
/** Wave 129 — doctrine: each darkness point above the floor adds 1.5/1000 to the intelligence yield. */
export const JUNGEN_INTERROGATION_YIELD_STEP = 0.0015;

/**
 * Wave 129 — the darkness scale on a Junge's interrogation intelligence
 * yield, read straight from the doctrine (atlantis-jungen.md:31):
 * `1 + max(0, darkness − 10) × 0.0015`. Darkness 10 or lower is exactly 1
 * (no bonus, no penalty); the cap of 100 gives 1.135. Non-finite or
 * out-of-range darkness is clamped without throwing, as on the belief scale.
 */
export function jungenInterrogationYieldScale(darkness: number): number {
  const d = typeof darkness === 'number' && Number.isFinite(darkness) ? Math.max(0, Math.min(100, darkness)) : 0;
  return 1 + Math.max(0, d - JUNGEN_INTERROGATION_YIELD_FLOOR) * JUNGEN_INTERROGATION_YIELD_STEP;
}

/**
 * Wave 129 — the whole intelligence yield a proof pays at this darkness: the
 * base yield multiplied by the scale and rounded to a whole point, never
 * below 1 for a yield that was positive at all. Base 0 stays 0 (no rite).
 */
export function jungenInterrogationYield(baseYield: number, darkness: number): number {
  const base = typeof baseYield === 'number' && Number.isFinite(baseYield) ? Math.max(0, baseYield) : 0;
  if (base <= 0) return 0;
  return Math.max(1, Math.round(base * jungenInterrogationYieldScale(darkness)));
}

/**
 * Wave 131 — the picker line for the prisoner a Junge is about to break: the
 * scaled yield, then its base and the darkness factor in the same words the
 * rite's own message uses ("41 intelligence (base 40, darkness ×1.030)").
 * At darkness 10 or lower the factor is 1, so the line stays plain.
 */
export function jungenInterrogationYieldLabel(baseYield: number, darkness: number): string {
  const base = typeof baseYield === 'number' && Number.isFinite(baseYield) ? Math.max(0, baseYield) : 0;
  const yielded = jungenInterrogationYield(base, darkness);
  const scale = jungenInterrogationYieldScale(darkness);
  return scale > 1 ? `${yielded} intelligence (base ${base}, darkness ×${scale.toFixed(3)})` : `${yielded} intelligence`;
}

/**
 * Wave 131 — the dossier line for an interrogation already sealed: what was
 * booked, its base and its darkness factor, read from the record (never
 * recomputed from current darkness). Legacy records without the Wave 129
 * audit fields show the booked yield alone.
 */
export function jungenInterrogationBookedLabel(record: {
  infoYield: number;
  baseInfoYield?: number;
  yieldScale?: number;
}): string {
  const booked = typeof record.infoYield === 'number' && Number.isFinite(record.infoYield) ? Math.max(0, record.infoYield) : 0;
  const hasBase = typeof record.baseInfoYield === 'number' && Number.isFinite(record.baseInfoYield);
  const hasScale = typeof record.yieldScale === 'number' && Number.isFinite(record.yieldScale);
  if (hasBase && hasScale) {
    return `${booked} intelligence (base ${record.baseInfoYield}, darkness ×${(record.yieldScale as number).toFixed(3)})`;
  }
  return `${booked} intelligence`;
}

export interface JungenPotential {
  potential: boolean;
  reason: string;
}

export interface JungenEnrolResult {
  state: CampaignState;
  ok: boolean;
  message: string;
}

export interface JungenTreatResult {
  state: CampaignState;
  ok: boolean;
  message: string;
  /** Darkness actually shed by the session (0 when refused). */
  reduced: number;
}

/** Wave 126 — what one cycle settle did to the Jungen heat ledger. */
export interface JungenHeatSettlement {
  state: CampaignState;
  /** DA actually charged this settle (never more than the purse). */
  charged: number;
  /** Heat actually cooled this settle. */
  cooled: number;
  /** The whole bill before the purse cap (excess above the free allowance). */
  billed: number;
  message: string;
}

function clampInt(value: number, lo: number, hi: number): number {
  const v = typeof value === 'number' && Number.isFinite(value) ? Math.round(value) : lo;
  return Math.max(lo, Math.min(hi, v));
}

/** Somebody the shadow may fall on. */
export interface JungenSeizureVictim {
  id: string;
  name: string;
  kind: 'junge' | 'citizen' | 'guard' | 'psychiatrist';
}

/** The heir's darkness, clamped to the meter (a missing value reads as 0). */
export function heirJungenDarkness(heir: DynastyHeir | undefined): number {
  return clampInt(heir?.jungen?.darkness ?? 0, 0, JUNGEN_DARKNESS_MAX);
}

/** Does this heir have the mind for the Atlantis Jungen? */
export function hasJungenPotential(heir: DynastyHeir): JungenPotential {
  if (heir.gender !== 'male') {
    return { potential: false, reason: 'The Atlantis Jungen take sons only.' };
  }
  if (heir.jungen?.enrolled) {
    return { potential: false, reason: `${heir.name} is already of the Jungen.` };
  }
  const mind = heir.stats.intellect + heir.stats.cunning;
  if (mind < JUNGEN_POTENTIAL) {
    return {
      potential: false,
      reason: `His mind (${mind}) is beneath the Jungen standard of ${JUNGEN_POTENTIAL}.`,
    };
  }
  return { potential: true, reason: `Mind ${mind} — send him to the Concilium Umbrae at once.` };
}

/** A graduated Junge — the Elite of the shadow council. */
export function isGraduatedJunge(heir: DynastyHeir | undefined): boolean {
  return Boolean(heir?.jungen?.enrolled && heir.jungen.graduated);
}

/** 'Junge', 'Junge · Elite', or null for a boy who is not of the Jungen. */
export function jungenRankLabel(heir: DynastyHeir | undefined): string | null {
  if (!heir?.jungen?.enrolled) return null;
  return heir.jungen.graduated ? 'Junge · Elite' : 'Junge';
}

/** The rite kinds already sealed on this Junge's record. */
export function sealedJungenRites(heir: DynastyHeir | undefined): JungenMindRiteKind[] {
  const rites = heir?.jungen?.mindRites;
  if (!rites) return [];
  return JUNGEN_RITE_ORDER.filter((kind) => rites[kind]?.sealed === true);
}

/** All four mind rites sealed — the doctrinal condition for the Elite mark. */
export function jungenRitesComplete(heir: DynastyHeir | undefined): boolean {
  return sealedJungenRites(heir).length === JUNGEN_RITE_ORDER.length;
}

/**
 * The one graduation gate: four mind drills done, all four mind rites sealed,
 * and not yet graduated. A legacy graduate keeps his Elite mark (the latch is
 * never unset), but no new Elite is made on drills alone.
 */
export function jungenGraduationReady(heir: DynastyHeir): boolean {
  const j = heir.jungen;
  if (!j?.enrolled || j.graduated) return false;
  const drills = Number.isFinite(j.trainingCycles) ? Math.floor(j.trainingCycles) : 0;
  return drills >= JUNGEN_TRAINING_CYCLES && jungenRitesComplete(heir);
}

/** Enrol a son of mind in the Atlantis Jungen. Pure: the input campaign is never mutated. */
export function enrollInJungen(campaign: CampaignState, heirId: string): JungenEnrolResult {
  const heir = campaign.dynasty.heirs.find((h) => h.id === heirId);
  if (!heir) return { state: campaign, ok: false, message: 'No such heir.' };
  if (heir.jungen?.enrolled) {
    return { state: campaign, ok: false, message: `${heir.name} is already of the Jungen.` };
  }
  const check = hasJungenPotential(heir);
  if (!check.potential) return { state: campaign, ok: false, message: check.reason };
  return {
    state: {
      ...campaign,
      dynasty: {
        ...campaign.dynasty,
        heirs: campaign.dynasty.heirs.map((h) =>
          h.id === heirId
            ? {
                ...h,
                jungen: {
                  enrolled: true,
                  trainingCycles: 0,
                  graduated: false,
                  darkness: 0,
                  heat: 0,
                  psychiatristSessions: 0,
                  mindRites: {},
                  operations: [],
                  gang: [],
                  viceDoses: [],
                },
              }
            : h
        ),
      },
      markusBriefing: `${heir.name} is sent to the Concilium Umbrae. He will learn to break a mind before he learns to hold a blade.`,
    },
    ok: true,
    message: `${heir.name} joins the Atlantis Jungen.`,
  };
}

/**
 * Pay the graduation purse exactly once: the `graduated` latch is the guard, so
 * a second call is a no-op. Mirrors `awardMadchenGraduation` (+30 DA, +5 crowd
 * favour per graduate, capped at 100).
 */
function awardJungenGraduation(campaign: CampaignState, heirIds: string[]): CampaignState {
  const ids = new Set(heirIds);
  const graduates = campaign.dynasty.heirs.filter((h) => ids.has(h.id)).map((h) => h.name);
  if (graduates.length === 0) return campaign;
  const graduatedHeirs = campaign.dynasty.heirs.map((h) =>
    ids.has(h.id) ? { ...h, jungen: { ...h.jungen!, graduated: true } } : h
  );
  const rewardDa = JUNGEN_GRADUATE_REWARD_DA * graduates.length;
  const crowdFervor = Math.min(
    JUNGEN_DARKNESS_MAX,
    (campaign.arenaRecord?.crowdFervor ?? 0) + JUNGEN_GRADUATE_GLORY * graduates.length
  );
  return {
    ...campaign,
    dynasty: { ...campaign.dynasty, heirs: graduatedHeirs },
    dinarii: campaign.dinarii + rewardDa,
    arenaRecord: {
      ...campaign.arenaRecord,
      tournamentsHeld: campaign.arenaRecord?.tournamentsHeld ?? 0,
      tournamentsWon: campaign.arenaRecord?.tournamentsWon ?? 0,
      spectacleHigh: campaign.arenaRecord?.spectacleHigh ?? 0,
      crowdFervor,
    },
    markusBriefing: `${graduates.join(' and ')} graduate${graduates.length === 1 ? 's' : ''} the Atlantis Jungen — ${
      graduates.length === 1 ? 'Junge · Elite' : 'Jungen · Elite'
    }. The Concilium Umbrae rewards the house with +${rewardDa} DA and ${JUNGEN_GRADUATE_GLORY * graduates.length} glory.`,
  };
}

/**
 * One cycle of mind drills: every enrolled, ungraduated Junge advances one
 * training cycle (0 → JUNGEN_TRAINING_CYCLES) and graduates when he reaches the
 * fourth. A Junge already at four or already graduated is left untouched, so
 * the step is idempotent once everyone has finished.
 */
export function stepJungenTraining(campaign: CampaignState): CampaignState {
  const heirs = Array.isArray(campaign.dynasty?.heirs) ? campaign.dynasty.heirs : [];
  let changed = false;
  const trained = heirs.map((h) => {
    const j = h.jungen;
    if (!j?.enrolled || j.graduated) return h;
    const base = Number.isFinite(j.trainingCycles) ? Math.max(0, Math.floor(j.trainingCycles)) : 0;
    if (base >= JUNGEN_TRAINING_CYCLES) return h;
    changed = true;
    return { ...h, jungen: { ...j, trainingCycles: base + 1 } };
  });
  const drilled = changed ? { ...campaign, dynasty: { ...campaign.dynasty, heirs: trained } } : campaign;
  const ready = trained.filter((h) => jungenGraduationReady(h)).map((h) => h.id);
  return ready.length > 0 ? awardJungenGraduation(drilled, ready) : drilled;
}

/**
 * The one graduation gate. In Wave 110 the four training cycles are the gate;
 * the four mind rites (`mindRites`) are carried on the record and will be
 * required by the rites lane when those verbs are wired. The graduated latch
 * makes the purse idempotent.
 */
export function graduateJungenIfReady(campaign: CampaignState, heirId: string): CampaignState {
  const heir = campaign.dynasty.heirs.find((h) => h.id === heirId);
  if (!heir || !jungenGraduationReady(heir)) return campaign;
  return awardJungenGraduation(campaign, [heirId]);
}

/**
 * Wave 118 — who a rite was worked upon. Nothing is optional in spirit: each
 * rite demands its own proof and the proof is checked against the live
 * campaign. A missing or forged field refuses the rite; the Junge himself is
 * never a stand-in.
 */
export interface JungenRiteProof {
  targetId?: string;
  targetName?: string;
  techniqueId?: string;
  victimId?: string;
  prisonerId?: string;
  beastId?: string;
  subjectId?: string;
  /** The splicing subject is a prisoner or a slave — the Junge is never the subject. */
  subjectKind?: 'prisoner' | 'slave';
  mutagenId?: string;
  infoYield?: number;
  /**
   * Wave 121 F8 ruling — intended to be 0 on a proof-only named-target rite.
   * This field is the belief erosion of a landed Zersetzung TECHNIQUE and is
   * supplied only by the resolver's auto-seal (resolveZersetzung passes the
   * technique's erosion, x1.25 when a gang brother stood). The rite panel
   * (JungenOperationsPanel) sends just targetId + targetName: no technique ran,
   * no roll was made and no city belief moved, so 0 is the truthful record.
   * Nothing reads this field — the graduation gates only look at `sealed`
   * (sealedJungenRites) — so 0 is not a missing contract, and inventing a
   * value here would record erosion that never happened.
   */
  beliefErosion?: number;
}

export interface JungenRiteResult {
  state: CampaignState;
  ok: boolean;
  message: string;
}

/**
 * Wave 118 — one fair-game target a rite may be worked upon. `kind` covers
 * the strike pool (citizens, beasts, pets, family, the consort, the hired
 * psychiatrist), the cells (prisoners, slaves) and the guard the shadow
 * falls on when no one nearer is in reach.
 */
export type JungenRiteTargetKind =
  | 'citizen'
  | 'beast'
  | 'pet'
  | 'heir'
  | 'spouse'
  | 'psychiatrist'
  | 'prisoner'
  | 'slave'
  | 'guard';

export interface JungenRiteTarget {
  id: string;
  name: string;
  kind: JungenRiteTargetKind;
  /** A prisoner's intelligence, when the target is a prisoner. */
  infoValue?: number;
}

/** The guard the shadow falls on when no one nearer is in reach. */
export const JUNGEN_GUARD_TARGET_ID = 'palace_watch';
const JUNGEN_GUARD_TARGET_NAME = 'a guard at his post';

/** The hired family psychiatrist, as the strike list names him. */
const JUNGEN_PSYCHIATRIST_TARGET_ID = 'family_psychiatrist';

/**
 * The mutagen doses the Officina Generis sells (seat-04's table, re-exported
 * so the rite panel does not have to reach into the beast lab).
 */
export const JUNGEN_SPLICE_MUTAGENS: readonly MutagenDose[] = MUTAGEN_DOSES;

/** A beast donor the Officina will open the vat for. */
export interface JungenSpliceDonor {
  /** A menagerie pet id, or the bare donor kind for a spectacle-pen beast. */
  id: string;
  name: string;
  kind: OfficinaDonorKind;
  /** 'menagerie' for a tamed pet, 'spectacle' for the arena's bare kind. */
  source: 'menagerie' | 'spectacle';
  tier: number;
}

const byId = (a: { id: string }, b: { id: string }) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

/**
 * The fair-game pool a Zersetzung or torture rite (and a Junge strike) may
 * name: citizens, beasts and pets, the other heirs, the consort, the hired
 * psychiatrist, the prisoners, the slaves, and — last — the guard at his post.
 */
function fairGamePool(campaign: CampaignState, heirId: string): JungenRiteTarget[] {
  const targets: JungenRiteTarget[] = [];
  const consortAgentId =
    typeof campaign.dynasty?.spouseAgentId === 'string' && campaign.dynasty.spouseAgentId.length > 0
      ? campaign.dynasty.spouseAgentId
      : null;

  const agents = (Array.isArray(campaign.autonomousAgents) ? campaign.autonomousAgents : [])
    .filter((a) => a && typeof a.id === 'string' && a.id.length > 0 && typeof a.name === 'string' && a.name.length > 0)
    .filter((a) => a.id !== consortAgentId)
    .sort(byId);
  for (const a of agents) targets.push({ id: a.id, name: a.name, kind: 'citizen' });

  const animals = (Array.isArray(campaign.pets) ? campaign.pets : [])
    .filter((p) => p && typeof p.id === 'string' && p.id.length > 0 && typeof p.name === 'string' && p.name.length > 0)
    .sort(byId);
  for (const p of animals) targets.push({ id: p.id, name: p.name, kind: p.origin === 'Pet' ? 'pet' : 'beast' });

  const heirs = (Array.isArray(campaign.dynasty?.heirs) ? campaign.dynasty.heirs : [])
    .filter((h) => h && h.id !== heirId)
    .sort(byId);
  for (const h of heirs) targets.push({ id: h.id, name: h.name, kind: 'heir' });

  const spouseName = campaign.dynasty?.spouseName;
  if (typeof spouseName === 'string' && spouseName.length > 0) {
    targets.push({ id: consortAgentId ?? spouseName, name: spouseName, kind: 'spouse' });
  }

  if (campaign.familyPsychiatrist?.hired) {
    targets.push({ id: JUNGEN_PSYCHIATRIST_TARGET_ID, name: 'the family psychiatrist', kind: 'psychiatrist' });
  }

  const prisoners = (Array.isArray(campaign.prisoners) ? campaign.prisoners : [])
    .filter((p) => p && typeof p.id === 'string' && p.id.length > 0 && typeof p.name === 'string' && p.name.length > 0)
    .sort(byId);
  for (const p of prisoners) {
    targets.push({ id: p.id, name: p.name, kind: 'prisoner', infoValue: finiteInfo(p.infoValue) });
  }

  const slaves = (Array.isArray(campaign.slaves) ? campaign.slaves : [])
    .filter((s) => s && typeof s.id === 'string' && s.id.length > 0 && typeof s.name === 'string' && s.name.length > 0)
    .sort(byId);
  for (const s of slaves) targets.push({ id: s.id, name: s.name, kind: 'slave' });

  targets.push({ id: JUNGEN_GUARD_TARGET_ID, name: JUNGEN_GUARD_TARGET_NAME, kind: 'guard' });
  return targets;
}

function finiteInfo(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;
}

/**
 * The targets a rite may be worked upon, for the rite panel.
 *
 * Zersetzung and torture share the fair-game pool (including prisoners,
 * slaves and the guard). Interrogation lists the prisoners who still hold
 * intelligence. Splicing lists the human subjects — prisoners and slaves.
 */
export function jungenRiteTargets(
  campaign: CampaignState,
  heirId: string,
  kind: JungenMindRiteKind
): JungenRiteTarget[] {
  if (kind === 'zersetzung' || kind === 'torture') return fairGamePool(campaign, heirId);
  if (kind === 'interrogation') {
    return (Array.isArray(campaign.prisoners) ? campaign.prisoners : [])
      .filter((p) => p && typeof p.id === 'string' && p.id.length > 0 && finiteInfo(p.infoValue) > 0)
      .sort(byId)
      .map((p) => ({ id: p.id, name: p.name, kind: 'prisoner' as const, infoValue: finiteInfo(p.infoValue) }));
  }
  const subjects: JungenRiteTarget[] = [];
  for (const p of (Array.isArray(campaign.prisoners) ? campaign.prisoners : []).slice().sort(byId)) {
    if (p && typeof p.id === 'string' && p.id.length > 0) subjects.push({ id: p.id, name: p.name, kind: 'prisoner' });
  }
  for (const s of (Array.isArray(campaign.slaves) ? campaign.slaves : []).slice().sort(byId)) {
    if (s && typeof s.id === 'string' && s.id.length > 0) subjects.push({ id: s.id, name: s.name, kind: 'slave' });
  }
  return subjects;
}

/**
 * The beast donors the Officina will open the vat for: every tamed menagerie
 * beast of a donor kind, then the five spectacle-pen kinds (a bare kind string
 * the splice accepts when no pet carries it).
 */
export function jungenSpliceDonors(campaign: CampaignState): JungenSpliceDonor[] {
  const donors: JungenSpliceDonor[] = [];
  const pets = (Array.isArray(campaign.pets) ? campaign.pets : [])
    .filter((p): p is BeastCompanion => Boolean(p && p.tamed))
    .slice()
    .sort(byId);
  for (const pet of pets) {
    const kind = donorKindOfBeast(pet);
    if (!kind) continue;
    donors.push({ id: pet.id, name: pet.name, kind, source: 'menagerie', tier: OFFICINA_DONOR_TIER[kind] });
  }
  for (const kind of OFFICINA_DONOR_KINDS) {
    donors.push({
      id: kind,
      name: 'spectacle ' + kind,
      kind,
      source: 'spectacle',
      tier: OFFICINA_DONOR_TIER[kind],
    });
  }
  return donors;
}

interface RiteProofOk {
  ok: true;
  entry: NonNullable<JungenMindRiteRecord[JungenMindRiteKind]>;
  targetId: string;
  targetName: string;
  subjectKind: 'prisoner' | 'slave';
  /** Wave 129 — the sentence an interrogation appends to the rite receipt. */
  yieldNote?: string;
}

/** Resolve which subject kind a splicing proof names, or why it cannot. */
function resolveSubjectKind(
  campaign: CampaignState,
  proof: JungenRiteProof
): { ok: true; kind: 'prisoner' | 'slave'; name: string } | { ok: false; message: string } {
  const subjectId = proof.subjectId ?? '';
  if (subjectId.length === 0) {
    return { ok: false, message: 'The splicing rite needs a human subject: a prisoner or a slave.' };
  }
  const prisoner = (campaign.prisoners ?? []).find((p) => p.id === subjectId);
  const slave = (campaign.slaves ?? []).find((s) => s.id === subjectId);
  if (proof.subjectKind === 'prisoner') {
    if (!prisoner) return { ok: false, message: 'Prisoner not found — the splice needs a living subject from the cells.' };
    return { ok: true, kind: 'prisoner', name: prisoner.name };
  }
  if (proof.subjectKind === 'slave') {
    if (!slave) return { ok: false, message: 'Slave not found — the splice needs a living subject.' };
    return { ok: true, kind: 'slave', name: slave.name };
  }
  // No kind named: accept a subject that lives in exactly one roll.
  if (prisoner && !slave) return { ok: true, kind: 'prisoner', name: prisoner.name };
  if (slave && !prisoner) return { ok: true, kind: 'slave', name: slave.name };
  if (prisoner && slave) {
    return { ok: false, message: 'Name the subject kind — ' + subjectId + ' is both a prisoner and a slave.' };
  }
  return { ok: false, message: 'The splicing rite needs a human subject: a prisoner or a slave from the house rolls.' };
}

/**
 * The one proof gate. Each rite names a real, living target from the
 * campaign; a proof that names the Junge himself, or names nobody the
 * campaign knows, refuses with a clear message. Nothing falls back to the
 * heir.
 */
function checkRiteProof(
  campaign: CampaignState,
  heir: DynastyHeir,
  kind: JungenMindRiteKind,
  proof: JungenRiteProof
): RiteProofOk | { ok: false; message: string } {
  const cycle = Number.isFinite(campaign.cycle) ? Math.max(0, Math.floor(campaign.cycle)) : 0;
  const self =
    proof.targetId === heir.id ||
    proof.victimId === heir.id ||
    proof.prisonerId === heir.id ||
    proof.subjectId === heir.id;
  if (self) {
    return { ok: false, message: 'A Junge cannot work a rite upon himself — ' + heir.name + ' is not his own target.' };
  }

  if (kind === 'zersetzung') {
    const id = proof.targetId ?? '';
    const target = fairGamePool(campaign, heir.id).find((t) => t.id === id);
    if (!target) {
      return {
        ok: false,
        message: 'The Zersetzung rite needs a real target — a citizen, a beast, a prisoner or someone else in reach. None was named.',
      };
    }
    return {
      ok: true,
      // Wave 121 F8 ruling — intended 0 for a proof-only named-target rite:
      // this panel flow picks a target, not a technique, so nothing eroded the
      // city's belief and nothing reads the field (only `sealed` is graded).
      // resolveZersetzung's auto-seal is the one writer that supplies a real
      // technique's beliefErosion.
      entry: { sealed: true, cycle, targetId: target.id, beliefErosion: Math.max(0, proof.beliefErosion ?? 0) },
      targetId: target.id,
      targetName: proof.targetName && proof.targetName.length > 0 ? proof.targetName : target.name,
      subjectKind: 'prisoner',
    };
  }

  if (kind === 'torture') {
    const id = proof.victimId ?? proof.targetId ?? '';
    const target = fairGamePool(campaign, heir.id).find((t) => t.id === id);
    if (!target) {
      return {
        ok: false,
        message: 'The torture rite needs a real victim — a citizen, a prisoner, a slave or someone else in reach. None was named.',
      };
    }
    const techniqueId = proof.techniqueId && proof.techniqueId.length > 0 ? proof.techniqueId : 'graded_act';
    return {
      ok: true,
      entry: { sealed: true, cycle, victimId: target.id, techniqueId },
      targetId: target.id,
      targetName: proof.targetName && proof.targetName.length > 0 ? proof.targetName : target.name,
      subjectKind: 'prisoner',
    };
  }

  if (kind === 'interrogation') {
    const id = proof.prisonerId ?? '';
    const prisoner = (campaign.prisoners ?? []).find((p) => p.id === id);
    if (!prisoner) {
      return { ok: false, message: 'The interrogation rite needs a real prisoner from the cells. None was named.' };
    }
    const infoYield = typeof proof.infoYield === 'number' && Number.isFinite(proof.infoYield) ? proof.infoYield : 0;
    if (infoYield <= 0) {
      return {
        ok: false,
        message: 'The interrogation of ' + prisoner.name + ' yielded nothing — the rite is not sealed on an empty yield.',
      };
    }
    // Wave 129 — the doctrine's darkness scale on the intelligence yield:
    // each point above ten adds 1.5/1000. Read from the Junge's darkness
    // BEFORE this rite's own +15, as the belief scale reads beforeDark.
    const yieldScale = jungenInterrogationYieldScale(heirJungenDarkness(heir));
    const scaledYield = jungenInterrogationYield(infoYield, heirJungenDarkness(heir));
    return {
      ok: true,
      entry: {
        sealed: true,
        cycle,
        prisonerId: prisoner.id,
        infoYield: scaledYield,
        baseInfoYield: infoYield,
        yieldScale,
        ...(proof.targetId && proof.targetId.length > 0 ? { badCopHeirId: proof.targetId } : {}),
      },
      targetId: prisoner.id,
      targetName: proof.targetName && proof.targetName.length > 0 ? proof.targetName : prisoner.name,
      subjectKind: 'prisoner',
      yieldNote:
        ' The interrogation yields ' + scaledYield + ' intelligence' +
        (yieldScale > 1 ? ' (base ' + infoYield + ', darkness ×' + yieldScale.toFixed(3) + ').' : '.'),
    };
  }

  // splicing
  const beastId = proof.beastId ?? '';
  if (beastId.length === 0) {
    return { ok: false, message: 'The splicing rite needs a beast donor: a wolf, lion, chimera, bear or hyena.' };
  }
  const subject = resolveSubjectKind(campaign, proof);
  if (!subject.ok) return subject;
  const mutagenId = proof.mutagenId ?? '';
  if (!MUTAGEN_DOSES.some((d) => d.id === mutagenId)) {
    return {
      ok: false,
      message: 'The splicing rite needs a mutagen dose. Choose one of: ' + MUTAGEN_DOSES.map((d) => d.id).join(', ') + '.',
    };
  }
  return {
    ok: true,
    entry: { sealed: true, cycle, beastId, subjectId: proof.subjectId ?? '', mutagenId, subjectKind: subject.kind },
    targetId: proof.subjectId ?? '',
    targetName: proof.targetName && proof.targetName.length > 0 ? proof.targetName : subject.name,
    subjectKind: subject.kind,
  };
}

/** Write the sealed rite, its operation record and its darkness rise. */
function sealRite(
  state: CampaignState,
  heirId: string,
  kind: JungenMindRiteKind,
  cycle: number,
  entry: NonNullable<JungenMindRiteRecord[JungenMindRiteKind]>,
  targetId: string,
  targetName: string,
  rise: number
): CampaignState {
  const heir = state.dynasty.heirs.find((h) => h.id === heirId);
  if (!heir?.jungen) return state;
  const mindRites: JungenMindRiteRecord = { ...(heir.jungen.mindRites ?? {}), [kind]: entry };
  const operations = Array.isArray(heir.jungen.operations) ? heir.jungen.operations : [];
  const record: JungenOperationRecord = {
    id: 'jungen_rite_' + kind + '_' + cycle + '_' + heirId + '_' + operations.length,
    kind,
    targetId,
    targetName,
    cycle,
    success: true,
    darknessDelta: rise,
    detail: 'Sealed the ' + kind + ' rite.',
  };
  const written: CampaignState = {
    ...state,
    dynasty: {
      ...state.dynasty,
      heirs: state.dynasty.heirs.map((h) =>
        h.id === heirId ? { ...h, jungen: { ...heir.jungen!, mindRites, operations: [...operations, record] } } : h
      ),
    },
  };
  return addJungenDarkness(written, heirId, rise);
}


/**
 * Wave 118 — perform and seal one mind rite. The four rites are taken in
 * order (JUNGEN_RITE_ORDER): a rite refuses until the one before it is
 * sealed, and each rite demands a real proof checked against the live
 * campaign. A landed jungeStrike supplies the target of the next unsealed
 * rite; a proof that names the Junge himself, or names nobody at all, is
 * refused with a clear message — there is no mirror drill. Sealing a rite
 * books its darkness (JUNGEN_DARKNESS_RISE), spends a pending Chemist's dose
 * for that rite, and writes the operation ledger.
 */
export function performJungenRite(
  campaign: CampaignState,
  heirId: string,
  kind: JungenMindRiteKind,
  proof: JungenRiteProof = {}
): JungenRiteResult {
  const heir = campaign.dynasty.heirs.find((h) => h.id === heirId);
  if (!heir) return { state: campaign, ok: false, message: 'No such heir.' };
  const j = heir.jungen;
  if (!j?.enrolled) {
    return { state: campaign, ok: false, message: heir.name + ' is not of the Atlantis Jungen.' };
  }
  if (!JUNGEN_RITE_ORDER.includes(kind)) {
    return { state: campaign, ok: false, message: 'Unknown mind rite.' };
  }
  if (sealedJungenRites(heir).includes(kind)) {
    return { state: campaign, ok: false, message: heir.name + ' has already sealed the ' + kind + ' rite.' };
  }
  const earlier = JUNGEN_RITE_ORDER.slice(0, JUNGEN_RITE_ORDER.indexOf(kind)).find(
    (k) => !sealedJungenRites(heir).includes(k)
  );
  if (earlier) {
    return {
      state: campaign,
      ok: false,
      message: 'The rites are taken in order: the ' + earlier + ' rite must be sealed before the ' + kind + '.',
    };
  }
  const cycle = Number.isFinite(campaign.cycle) ? Math.max(0, Math.floor(campaign.cycle)) : 0;
  const checked = checkRiteProof(campaign, heir, kind, proof);
  if (!checked.ok) return { state: campaign, ok: false, message: checked.message };

  // The splicing rite is the Officina Generis hybrid: the subject is consumed
  // and the hybrid appended before the rite is sealed. A failed splice seals
  // nothing and returns the campaign by reference.
  let state: CampaignState = campaign;
  if (kind === 'splicing') {
    const spliced = spliceJungenSubject(campaign, {
      beastId: proof.beastId ?? '',
      subjectId: proof.subjectId ?? '',
      subjectKind: checked.subjectKind,
      mutagenId: proof.mutagenId ?? '',
    });
    if (!spliced.ok) return { state: campaign, ok: false, message: spliced.message };
    state = spliced.state;
  }

  const rise = JUNGEN_DARKNESS_RISE[kind];
  state = sealRite(state, heirId, kind, cycle, checked.entry, checked.targetId, checked.targetName, rise);
  // The Chemist's pending dose for this rite is spent now, once, through the
  // dosing ledger (stamped consumedCycle, its darkness bonus booked).
  const dosed = consumeJungenViceDose(state, heirId, kind);
  if (dosed.consumed) state = dosed.state;
  const after = heirJungenDarkness(state.dynasty.heirs.find((h) => h.id === heirId));
  const doseNote = dosed.consumed ? ' The Chemist\'s dose adds +' + dosed.bonus + '.' : '';
  return {
    state,
    ok: true,
    message:
      heir.name + ' seals the ' + kind + ' rite. Darkness +' + rise + ' → ' + after + '/100.' + doseNote + (checked.yieldNote ?? ''),
  };
}

/**
 * Raise (or lower, with a negative amount) a Junge's darkness, clamped to
 * 0–JUNGEN_DARKNESS_MAX. A non-enrolled or unknown heir is a no-op.
 */
export function addJungenDarkness(campaign: CampaignState, heirId: string, amount: number): CampaignState {
  if (typeof amount !== 'number' || !Number.isFinite(amount) || amount === 0) return campaign;
  const heir = campaign.dynasty.heirs.find((h) => h.id === heirId);
  if (!heir?.jungen?.enrolled) return campaign;
  const before = heirJungenDarkness(heir);
  const after = clampInt(before + amount, 0, JUNGEN_DARKNESS_MAX);
  if (after === before) return campaign;
  return {
    ...campaign,
    dynasty: {
      ...campaign.dynasty,
      heirs: campaign.dynasty.heirs.map((h) =>
        h.id === heirId ? { ...h, jungen: { ...h.jungen!, darkness: after } } : h
      ),
    },
  };
}

/** The d6 a psychiatrist session rolls for this Junge: deterministic from id, cycle and session count. */
export function jungePsychiatristRoll(campaign: CampaignState, heirId: string, sessions: number): number {
  const key = `${heirId}|${Number.isFinite(campaign.cycle) ? campaign.cycle : 0}|${sessions}|jungen_psychiatrist`;
  return (hashString(key) % 6) + 1;
}

/**
 * The Psychiatrist eases a Junge's darkness by d6+3 (deterministic: the die is
 * hashed from the heir, the cycle and the session count). Capped at
 * JUNGEN_PSYCHIATRIST_MAX_SESSIONS sessions — beyond the fourth the root
 * cannot be reached and the session is refused without spending anything.
 */
export function treatJungeDarkness(campaign: CampaignState, heirId: string): JungenTreatResult {
  const heir = campaign.dynasty.heirs.find((h) => h.id === heirId);
  if (!heir) return { state: campaign, ok: false, message: 'No such heir.', reduced: 0 };
  if (!heir.jungen?.enrolled) {
    return { state: campaign, ok: false, message: `${heir.name} is not of the Jungen.`, reduced: 0 };
  }
  const treatCycle = Number.isFinite(campaign.cycle) ? Math.floor(campaign.cycle) : 0;
  if (!campaign.familyPsychiatrist?.hired) {
    return {
      state: campaign,
      ok: false,
      message: 'No family psychiatrist is hired — the Medicus Mentis must attend the house to sit with him.',
      reduced: 0,
    };
  }
  if (heir.jungen.treatCycle === treatCycle) {
    return {
      state: campaign,
      ok: false,
      message: 'The psychiatrist has already sat with ' + heir.name + ' this cycle — one session per cycle.',
      reduced: 0,
    };
  }
  const sessions = clampInt(heir.jungen.psychiatristSessions ?? 0, 0, JUNGEN_PSYCHIATRIST_MAX_SESSIONS);
  if (sessions >= JUNGEN_PSYCHIATRIST_MAX_SESSIONS) {
    return {
      state: campaign,
      ok: false,
      message: `The psychiatrist has spent ${JUNGEN_PSYCHIATRIST_MAX_SESSIONS} sessions on ${heir.name} — the root cannot be reached.`,
      reduced: 0,
    };
  }
  const before = heirJungenDarkness(heir);
  if (before <= 0) {
    return { state: campaign, ok: false, message: `${heir.name} carries no darkness to ease.`, reduced: 0 };
  }
  // Wave 126 — the cure is a budget line: the psychiatrist charges a flat fee
  // from the personal purse, and a purse that cannot pay is refused whole.
  const fee = JUNGEN_PSYCHIATRIST_FEE_DA;
  const purse = typeof campaign.dinarii === 'number' && Number.isFinite(campaign.dinarii) ? campaign.dinarii : 0;
  if (purse < fee) {
    return {
      state: campaign,
      ok: false,
      message: `The psychiatrist's session costs ${fee} DA; the purse holds ${purse} DA.`,
      reduced: 0,
    };
  }
  const die = jungePsychiatristRoll(campaign, heirId, sessions);
  const reduction = die + 3;
  const after = Math.max(0, before - reduction);
  const reduced = before - after;
  // Wave 134 — the fee is a line on the cycle ledger the digest prints. It is
  // filed under the cycle that will close (treatCycle + 1 = after.cycle).
  const feeLedgerCycle = treatCycle + 1;
  const feeCarry =
    campaign.jungenCycleLedger && campaign.jungenCycleLedger.cycle === feeLedgerCycle
      ? campaign.jungenCycleLedger
      : null;
  const psychiatristLedger = {
    sessions: (feeCarry?.psychiatrist?.sessions ?? 0) + 1,
    paid: (feeCarry?.psychiatrist?.paid ?? 0) + fee,
  };
  // Wave 135 — the same fee, written son by son for the shadow ledger panel.
  const feeCarrySons = Array.isArray(feeCarry?.sons) ? feeCarry.sons : [];
  const feeSon = feeCarrySons.find((s) => s.heirId === heirId);
  const nextFeeSon: JungenLedgerSon = {
    ...(feeSon ?? {}),
    heirId,
    psychiatrist: {
      sessions: (feeSon?.psychiatrist?.sessions ?? 0) + 1,
      paid: (feeSon?.psychiatrist?.paid ?? 0) + fee,
    },
  };
  const feeSons = feeSon
    ? feeCarrySons.map((s) => (s.heirId === heirId ? nextFeeSon : s))
    : [...feeCarrySons, nextFeeSon];
  return {
    state: {
      ...campaign,
      dinarii: purse - fee,
      jungenCycleLedger: {
        ...(feeCarry ?? {}),
        cycle: feeLedgerCycle,
        psychiatrist: psychiatristLedger,
        sons: feeSons,
      },
      dynasty: {
        ...campaign.dynasty,
        heirs: campaign.dynasty.heirs.map((h) =>
          h.id === heirId
            ? {
                ...h,
                jungen: { ...h.jungen!, darkness: after, psychiatristSessions: sessions + 1, treatCycle },
              }
            : h
        ),
      },
    },
    ok: true,
    message: `The psychiatrist wrestles ${heir.name}'s shadow: the die shows ${die}, darkness falls ${before} → ${after}. Fee ${fee} DA paid.`,
    reduced,
  };
}

/**
 * Wave 126 — the projected DA bill for a Junge's heat: everything above the
 * free allowance, before the purse cap. Negative, missing or corrupt heat
 * reads as 0.
 */
export function jungeHeatBill(heat: number): number {
  const h = clampInt(heat, 0, JUNGEN_DARKNESS_MAX);
  return Math.max(0, h - JUNGEN_HEAT_FREE_ALLOWANCE);
}

/**
 * Wave 134 — the sentence the Cycle Ledger Digest prints for a settled heat
 * bill. The wording is shared with `settleJungenHeat`'s returned message.
 */
export function jungenHeatLedgerLine(heat: { billed: number; charged: number; cooled: number }): string {
  const count = (v: number) => Math.max(0, Math.floor(Number.isFinite(v) ? v : 0));
  const billed = count(heat.billed);
  const charged = count(heat.charged);
  const cooled = count(heat.cooled);
  if (charged > 0) return `The shadow sends its bill: ${charged} DA of ${billed} DA heat; the street cools ${cooled}.`;
  if (billed > 0) return `The shadow sends its bill: ${billed} DA due, the purse is empty; heat cools ${cooled}.`;
  return `The heat cools ${cooled} — no DA due.`;
}

/** Wave 134 — the sentence the Cycle Ledger Digest prints for the psychiatrist's fees. */
export function jungenPsychiatristLedgerLine(entry: { sessions: number; paid: number }): string {
  const sessions = Math.max(0, Math.floor(Number.isFinite(entry.sessions) ? entry.sessions : 0));
  const paid = Math.max(0, Math.floor(Number.isFinite(entry.paid) ? entry.paid : 0));
  if (sessions <= 0) return '';
  return `The family psychiatrist's fee: ${paid} DA for ${sessions} session${sessions === 1 ? '' : 's'}.`;
}

/**
 * Wave 135 — one son's line in the shadow ledger panel: what his heat cost
 * him and what his psychiatrist cost, in the same words the digest prints.
 */
export function jungenLedgerSonLine(son: JungenLedgerSon, name: string): string {
  const count = (v: number) => Math.max(0, Math.floor(Number.isFinite(v) ? v : 0));
  const who = typeof name === 'string' && name.trim().length > 0 ? name.trim() : son.heirId;
  const bits: string[] = [];
  if (son.heat) {
    bits.push(
      `heat ${count(son.heat.billed)} DA billed, ${count(son.heat.charged)} DA charged, cooled ${count(son.heat.cooled)}`
    );
  }
  if (son.psychiatrist && count(son.psychiatrist.sessions) > 0) {
    const sessions = count(son.psychiatrist.sessions);
    bits.push(`psychiatrist ${sessions} session${sessions === 1 ? '' : 's'}, ${count(son.psychiatrist.paid)} DA`);
  }
  if (bits.length === 0) return `${who}: no bill this cycle.`;
  return `${who}: ${bits.join('; ')}.`;
}

/**
 * Wave 136 — fair share of a short purse. `bills[i]` is what son i was
 * billed and `charged` is what the house can actually pay (never more than
 * the total billed). Each son owes in proportion to his bill; the leftover
 * after flooring goes one DA at a time to the largest fractional parts
 * (ties to the earlier heir). Shares are whole DA, never exceed a bill and
 * always add up to `charged`.
 */
export function splitJungenHeatCharge(bills: number[], charged: number): number[] {
  const safeBills = bills.map((b) => Math.max(0, Math.floor(Number.isFinite(b) ? b : 0)));
  const total = safeBills.reduce((sum, b) => sum + b, 0);
  const purse = Math.max(0, Math.floor(Number.isFinite(charged) ? charged : 0));
  if (total <= 0 || purse <= 0) return safeBills.map(() => 0);
  if (purse >= total) return safeBills.slice();
  const shares = safeBills.map((b) => Math.floor((purse * b) / total));
  let left = purse - shares.reduce((sum, s) => sum + s, 0);
  const order = safeBills
    .map((b, i) => ({ i, rem: (purse * b) % total }))
    .filter((x) => x.rem > 0 && shares[x.i] < safeBills[x.i])
    .sort((a, b) => b.rem - a.rem || a.i - b.i);
  for (const { i } of order) {
    if (left <= 0) break;
    shares[i] += 1;
    left -= 1;
  }
  return shares;
}

/**
 * Wave 126 — the shadow sends its bill once per cycle. Every Junge with heat
 * pays `min(dinarii, max(0, heat - 40))` DA from the personal purse, then heat
 * cools 10 (floor 0) whether or not a bill was due. The purse never goes
 * negative; a broken purse reads as 0. The standing heat stays on
 * `heir.jungen.heat` and is carried cooled.
 *
 * Wave 134 — the settlement is also written to `campaign.jungenCycleLedger`
 * (the cycle that just opened, its `heat` slice) so the Cycle Ledger Digest
 * can print what the shadow actually charged and what the street cooled.
 *
 * Wave 136 — a short purse is shared out in proportion to each son's bill,
 * not in heir order (see `splitJungenHeatCharge`).
 */
export function settleJungenHeat(campaign: CampaignState): JungenHeatSettlement {
  const heirs = Array.isArray(campaign.dynasty?.heirs) ? campaign.dynasty.heirs : [];
  const heats = heirs.map((h) => clampInt(h.jungen?.heat ?? 0, 0, JUNGEN_DARKNESS_MAX));
  const billed = heats.reduce((sum, h) => sum + jungeHeatBill(h), 0);
  const cooled = heats.reduce((sum, h) => sum + Math.min(h, JUNGEN_HEAT_COOL_PER_CYCLE), 0);
  if (cooled === 0 && billed === 0) {
    return { state: campaign, charged: 0, cooled: 0, billed: 0, message: '' };
  }
  const purse =
    typeof campaign.dinarii === 'number' && Number.isFinite(campaign.dinarii) ? Math.max(0, campaign.dinarii) : 0;
  const charged = Math.min(purse, billed);
  const cycle = Number.isFinite(campaign.cycle) ? Math.floor(campaign.cycle) : 0;
  const carried =
    campaign.jungenCycleLedger && campaign.jungenCycleLedger.cycle === cycle ? campaign.jungenCycleLedger : null;
  // Wave 135 — the bill split son by son for the ledger panel. Wave 136 —
  // the charged purse is shared in proportion to each son's bill
  // (largest-remainder rounding); a carried psychiatrist fee is kept.
  const carriedSons = Array.isArray(carried?.sons) ? carried.sons : [];
  const sonBills = heirs.map((h, i) => (heats[i] > 0 ? jungeHeatBill(heats[i]) : 0));
  const sonShares = splitJungenHeatCharge(sonBills, charged);
  const ledgerSons: JungenLedgerSon[] = [];
  heirs.forEach((h, i) => {
    const heat = heats[i];
    if (heat === 0) return;
    const bill = sonBills[i];
    const sonCharged = sonShares[i];
    const prior = carriedSons.find((s) => s.heirId === h.id);
    ledgerSons.push({
      heirId: h.id,
      heat: { billed: bill, charged: sonCharged, cooled: Math.min(heat, JUNGEN_HEAT_COOL_PER_CYCLE) },
      ...(prior?.psychiatrist ? { psychiatrist: prior.psychiatrist } : {}),
    });
  });
  for (const prior of carriedSons) {
    if (ledgerSons.some((s) => s.heirId === prior.heirId)) continue;
    if (prior.psychiatrist) ledgerSons.push({ heirId: prior.heirId, psychiatrist: prior.psychiatrist });
  }
  const next: CampaignState = {
    ...campaign,
    dinarii: purse - charged,
    jungenCycleLedger: {
      ...(carried ?? {}),
      cycle,
      heat: { billed, charged, cooled },
      ...(ledgerSons.length > 0 ? { sons: ledgerSons } : {}),
    },
    dynasty: {
      ...campaign.dynasty,
      heirs: heirs.map((h, i) => {
        const heat = heats[i];
        if (heat === 0) return h;
        return { ...h, jungen: { ...h.jungen!, heat: Math.max(0, heat - JUNGEN_HEAT_COOL_PER_CYCLE) } };
      }),
    },
  };
  const message = jungenHeatLedgerLine({ billed, charged, cooled });
  return { state: next, charged, cooled, billed, message };
}

/**
 * The shadow's most-invested mark among the citizenry: the consort first (a
 * spouse the player wed on purpose), then the sworn / 50+ bond with the
 * highest affinity. Deterministic — ties fall to the lower id.
 */
function pickInvestedCitizen(campaign: CampaignState): AutonomousAgent | undefined {
  const agents = Array.isArray(campaign.autonomousAgents) ? campaign.autonomousAgents : [];
  const consortId =
    typeof campaign.dynasty?.spouseAgentId === 'string' && campaign.dynasty.spouseAgentId.length > 0
      ? campaign.dynasty.spouseAgentId
      : null;
  if (consortId) {
    const consort = agents.find(
      (a) => a && a.id === consortId && typeof a.name === 'string' && a.name.length > 0
    );
    if (consort) return consort;
  }
  return agents
    .filter((a) => a && typeof a.id === 'string' && a.id.length > 0 && typeof a.name === 'string' && a.name.length > 0)
    .filter((a) => isInvestedCitizen(campaign, a))
    .sort(
      (a, b) =>
        (b.relationship.affinity - a.relationship.affinity) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
    )[0];
}

/** Whether a citizen is a bond the player chose: the consort or a sworn / 50+ friend. */
function isInvestedCitizen(campaign: CampaignState, agent: AutonomousAgent): boolean {
  const rel = agent.relationship;
  if (rel && rel.bondStatus === 'Sworn Partner') return true;
  if (rel && typeof rel.affinity === 'number' && rel.affinity >= 50) return true;
  return typeof campaign.dynasty?.spouseAgentId === 'string' && campaign.dynasty.spouseAgentId === agent.id;
}

/**
 * Whom the shadow falls on when a Junge seizes, in the order the programme
 * review fixed: a gang brother, then the most-invested bond in reach (the
 * consort or a sworn / 50+ citizen), then any citizen of the city, the family
 * psychiatrist if one attends the house, and failing every one of those a
 * guard at his post (there is always someone in reach).
 */
export function pickJungenSeizureVictim(campaign: CampaignState, junge: DynastyHeir): JungenSeizureVictim {
  const gang = Array.isArray(junge.jungen?.gang) ? junge.jungen!.gang : [];
  for (const id of gang) {
    if (id === junge.id) continue;
    const brother = campaign.dynasty.heirs.find((h) => h.id === id && h.jungen?.enrolled);
    if (brother) return { id: brother.id, name: brother.name, kind: 'junge' };
  }
  const invested = pickInvestedCitizen(campaign);
  if (invested) return { id: invested.id, name: invested.name, kind: 'citizen' };
  const agents = Array.isArray(campaign.autonomousAgents) ? campaign.autonomousAgents : [];
  const named = agents.find((a) => a && typeof a.name === 'string' && a.name.length > 0);
  if (named) return { id: named.id, name: named.name, kind: 'citizen' };
  if (campaign.familyPsychiatrist?.hired) {
    return { id: JUNGEN_PSYCHIATRIST_TARGET_ID, name: 'the family psychiatrist', kind: 'psychiatrist' };
  }
  return { id: JUNGEN_GUARD_TARGET_ID, name: JUNGEN_GUARD_TARGET_NAME, kind: 'guard' };
}

/** A person the shadow broke is committed to the Insane Asylum (one record per origin). */
function asylumRecord(
  name: string,
  originKind: AsylumInmate['originKind'],
  originId: string,
  cycle: number,
  disorder: string,
  heirSnapshot?: AsylumInmate['heirSnapshot']
): AsylumInmate {
  return {
    id: 'inmate_' + cycle + '_' + originId,
    name,
    originKind,
    originId,
    psyche: 0,
    disorder,
    criminalRecord: 20,
    institutionalized: true,
    enslaved: false,
    tortured: true,
    committedCycle: cycle,
    ...(heirSnapshot ? { heirSnapshot } : {}),
  };
}

function withAsylumRecord(state: CampaignState, record: AsylumInmate): CampaignState {
  const list = Array.isArray(state.asylumInmates) ? state.asylumInmates : [];
  if (list.some((i) => i.originKind === record.originKind && i.originId === record.originId)) return state;
  return { ...state, asylumInmates: [record, ...list] };
}

/**
 * Wave 118 — a seizure is not a line in the chronicle: the victim is broken.
 * A citizen leaves the Polity roll and enters the Asylum; an enrolled brother
 * is consumed through the sentient ledger and committed with his snapshot;
 * the hired family psychiatrist is no longer hired; a guard at his post is
 * broken too — his remains are taken and a husk is committed to the Asylum.
 */
function commitSeizureVictim(
  state: CampaignState,
  victim: JungenSeizureVictim,
  cycle: number,
  cause: string
): CampaignState {
  if (victim.kind === 'citizen') {
    const agent = Array.isArray(state.autonomousAgents)
      ? state.autonomousAgents.find((a) => a.id === victim.id)
      : undefined;
    const name = agent?.name ?? victim.name;
    // Wave 207 — the Mirror (Speculum Mentis §16.1): a consort bond is archived,
    // not downgraded to a still-present Friend. The marriage is severed and the
    // husk leaves the citizen roll; every other citizen — a sworn / 50+ friend or
    // a stranger alike — is broken and taken from the roll with their remains.
    if (state.dynasty?.spouseAgentId === victim.id) {
      return withAsylumRecord(
        consumeSentient(state, victim.id, 'spouse', cause),
        asylumRecord(name, 'citizen', victim.id, cycle, 'Shadow-broken')
      );
    }
    let next = recordRemains(state, { name, kind: 'citizen', cause });
    next = { ...next, autonomousAgents: next.autonomousAgents.filter((a) => a.id !== victim.id) };
    return withAsylumRecord(next, asylumRecord(name, 'citizen', victim.id, cycle, 'Shadow-broken'));
  }
  if (victim.kind === 'junge') {
    const heir = state.dynasty.heirs.find((h) => h.id === victim.id);
    if (!heir) return state;
    let next = recordRemains(state, { name: heir.name, kind: 'heir', cause });
    next = consumeSentient(next, heir.id, 'heir');
    return withAsylumRecord(next, asylumRecord(heir.name, 'heir', heir.id, cycle, 'Shadow-broken', heir));
  }
  if (victim.kind === 'psychiatrist') {
    const fp = state.familyPsychiatrist;
    if (!fp) return state;
    return { ...state, familyPsychiatrist: { ...fp, hired: false } };
  }
  // guard — the last resort is still a real victim.
  let next = recordRemains(state, { name: victim.name, kind: 'citizen', cause });
  return withAsylumRecord(next, asylumRecord(victim.name, 'citizen', victim.id, cycle, 'Shadow-broken'));
}

/**
 * The auto-satiate ceiling. Every Junge with darkness ≥ 85 breaks a mind
 * without leave: one victim is chosen by `pickJungenSeizureVictim`, darkness
 * falls by a deterministic 25–50 (so he cannot seize twice in one cycle), and
 * the seizure is written to his operation ledger, the polity chronicle and the
 * briefing — "The shadow took him."
 *
 * Wave 118 — when the next unsealed rite is Zersetzung or torture, the
 * seizure seals it through the same proof gate (the victim is the target,
 * checked while he is still on the books). Interrogation and splicing need a
 * real prisoner yield or an Officina splice, so a seizure at that point of
 * the ledger breaks the victim and sheds darkness but seals nothing. Never
 * skips the order, never seals two. Pure and idempotent: a campaign with no
 * Junge at the ceiling is returned by reference.
 */
export function checkJungenShadowSeizure(campaign: CampaignState): CampaignState {
  const heirs = Array.isArray(campaign.dynasty?.heirs) ? campaign.dynasty.heirs : [];
  const marked = heirs.filter(
    (h) => h.jungen?.enrolled && heirJungenDarkness(h) >= JUNGEN_SHADOW_SEIZURE_THRESHOLD
  );
  if (marked.length === 0) return campaign;

  const cycle = Number.isFinite(campaign.cycle) ? campaign.cycle : 0;
  const tick = (Number.isFinite(campaign.polityTick) ? campaign.polityTick : 0) + 1;
  const span = JUNGEN_SHADOW_SEIZURE_DROP_MAX - JUNGEN_SHADOW_SEIZURE_DROP_MIN + 1;
  const entries: PolityChronicleEntry[] = [];
  const notices: string[] = [];
  let next: CampaignState = campaign;

  for (const junge of marked) {
    // A brother seized earlier in this pass may already have been consumed.
    if (!next.dynasty.heirs.some((h) => h.id === junge.id && h.jungen?.enrolled)) continue;
    const before = heirJungenDarkness(junge);
    // Pick from the campaign as it stands after any earlier seizure in this pass:
    // a brother or citizen already broken must not be claimed a second time.
    const jungeNow = next.dynasty.heirs.find((h) => h.id === junge.id) ?? junge;
    const victim = pickJungenSeizureVictim(next, jungeNow);
    const drop =
      JUNGEN_SHADOW_SEIZURE_DROP_MIN + (hashString(`${junge.id}|${cycle}|jungen_shadow_seizure`) % span);
    const after = Math.max(0, before - drop);
    const record: JungenOperationRecord = {
      id: `jungen_seizure_${cycle}_${junge.id}`,
      kind: 'seizure',
      targetId: victim.id,
      targetName: victim.name,
      cycle,
      success: true,
      darknessDelta: after - before,
      heatDelta: 0,
      detail: `The shadow took him: ${junge.name} broke ${victim.name} without leave.`,
    };
    // The seizure lands on the ledger first, so the rite it may seal sees the
    // sated darkness and appends its own record after it.
    next = {
      ...next,
      dynasty: {
        ...next.dynasty,
        heirs: next.dynasty.heirs.map((h) => {
          if (h.id !== junge.id || !h.jungen) return h;
          const operations = Array.isArray(h.jungen.operations) ? h.jungen.operations : [];
          return { ...h, jungen: { ...h.jungen, darkness: after, operations: [...operations, record] } };
        }),
      },
    };
    // Seal the next unsealed rite only when the victim can stand as its proof,
    // and only while the victim is still on the books.
    const cur = next.dynasty.heirs.find((h) => h.id === junge.id);
    const nextRite = JUNGEN_RITE_ORDER.find((k) => cur && !sealedJungenRites(cur).includes(k));
    if (nextRite === 'zersetzung' || nextRite === 'torture') {
      const proof =
        nextRite === 'zersetzung'
          ? { targetId: victim.id, targetName: victim.name }
          : { victimId: victim.id, targetName: victim.name };
      const sealed = performJungenRite(next, junge.id, nextRite, proof);
      if (sealed.ok) next = sealed.state;
    }
    next = commitSeizureVictim(
      next,
      victim,
      cycle,
      'Broken by the shadow of ' + junge.name + ' — the Atlantis Jungen seizure.'
    );
    entries.push({
      id: `jungen_seizure_${cycle}_${junge.id}`,
      cycle,
      tick,
      speakers: [junge.name],
      kind: 'civic_life',
      headline: `The shadow took him: ${junge.name} breaks ${victim.name}`,
      body:
        `${junge.name}'s darkness reached ${before} — past the ledge. He seized his own satisfaction ` +
        `and broke the mind of ${victim.name} without your leave. His darkness falls to ${after}. ` +
        `Anyone is fair game.`,
    });
    notices.push(
      `The shadow took him. ${junge.name}'s darkness (${before}) crossed the ledge; he broke ${victim.name} ` +
        `without leave and his darkness falls to ${after}.`
    );
  }

  return {
    ...next,
    polityChronicle: [
      ...entries,
      ...(Array.isArray(next.polityChronicle) ? next.polityChronicle : []),
    ].slice(0, 24),
    markusBriefing: [next.markusBriefing, ...notices].filter(Boolean).join(' '),
  };
}

/**
 * Wave 208 — the digest names the severed bond. A shadow seizure writes a
 * chronicle entry whose headline is "The shadow took him: {junge} breaks
 * {victim}" (carrying the settled cycle); surface each such entry so the
 * after-cycle digest reads who the Mirror archived, not just a darkness delta.
 */
export function jungenSeizureDigestNotes(campaign: CampaignState): string[] {
  const cycle = Number.isFinite(campaign.cycle) ? campaign.cycle : 0;
  const entries = Array.isArray(campaign.polityChronicle) ? campaign.polityChronicle : [];
  const notes: string[] = [];
  for (const entry of entries) {
    if (entry.cycle !== cycle) continue;
    if (!entry.headline || !entry.headline.startsWith('The shadow took him:')) continue;
    notes.push(`${entry.headline} — the Mirror has archived the bond.`);
  }
  return notes;
}

/**
 * Wave 116 — recruit a brother into a Junge's gang: at most JUNGEN_MAX_GANG
 * (four) brothers, one gang, and only another enrolled son of the school.
 */
export function addJungenGangBrother(campaign: CampaignState, heirId: string, brotherId: string): JungenGangResult {
  const heir = campaign.dynasty.heirs.find((h) => h.id === heirId);
  if (!heir) return { state: campaign, ok: false, message: 'No such heir.' };
  if (!heir.jungen?.enrolled) {
    return { state: campaign, ok: false, message: heir.name + ' is not of the Atlantis Jungen.' };
  }
  if (brotherId === heirId) {
    return { state: campaign, ok: false, message: 'A Junge cannot recruit himself.' };
  }
  const brother = campaign.dynasty.heirs.find((h) => h.id === brotherId);
  if (!brother) return { state: campaign, ok: false, message: 'No such brother.' };
  if (!brother.jungen?.enrolled) {
    return { state: campaign, ok: false, message: brother.name + ' is not of the Atlantis Jungen.' };
  }
  const gang = Array.isArray(heir.jungen.gang) ? heir.jungen.gang : [];
  if (gang.includes(brotherId)) {
    return { state: campaign, ok: false, message: brother.name + ' already walks in ' + heir.name + "’s gang." };
  }
  if (gang.length >= JUNGEN_MAX_GANG) {
    return {
      state: campaign,
      ok: false,
      message: heir.name + ' has a gang of ' + JUNGEN_MAX_GANG + ' already — no fifth brother.',
    };
  }
  return {
    state: {
      ...campaign,
      dynasty: {
        ...campaign.dynasty,
        heirs: campaign.dynasty.heirs.map((h) =>
          h.id === heirId ? { ...h, jungen: { ...h.jungen!, gang: [...gang, brotherId] } } : h
        ),
      },
    },
    ok: true,
    message: brother.name + ' joins ' + heir.name + "’s gang (" + (gang.length + 1) + '/' + JUNGEN_MAX_GANG + ').',
  };
}

export interface JungenGangResult {
  state: CampaignState;
  ok: boolean;
  message: string;
}
