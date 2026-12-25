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
import { consumeSentient, hashString } from './beastLabEngine';
import { recordRemains } from './undertakerEngine';
import type {
  AsylumInmate,
  CampaignState,
  DynastyHeir,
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

/** What the caller knows about who a rite was worked upon. Every field is optional; */
/** the school's own drill (the mirror) stands in when nothing is named. */
export interface JungenRiteProof {
  targetId?: string;
  targetName?: string;
  techniqueId?: string;
  victimId?: string;
  prisonerId?: string;
  beastId?: string;
  subjectId?: string;
  mutagenId?: string;
  infoYield?: number;
  beliefErosion?: number;
}

export interface JungenRiteResult {
  state: CampaignState;
  ok: boolean;
  message: string;
}

/**
 * Wave 116 — perform and seal one mind rite. The four rites are taken in
 * order (JUNGEN_RITE_ORDER): a rite refuses until the one before it is
 * sealed. The proof names who the rite was worked upon; a landed
 * jungeStrike supplies the real target, and the school's own drill falls
 * back to the boy himself (the mirror). Sealing a rite books its darkness
 * (JUNGEN_DARKNESS_RISE) and writes the operation ledger.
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
  if (j.graduated) {
    return { state: campaign, ok: false, message: heir.name + ' is already Junge · Elite.' };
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
  const mindRites: JungenMindRiteRecord = { ...(j.mindRites ?? {}) };
  if (kind === 'zersetzung') {
    mindRites.zersetzung = { sealed: true, cycle, targetId: proof.targetId || heirId, beliefErosion: proof.beliefErosion ?? 0 };
  } else if (kind === 'torture') {
    mindRites.torture = { sealed: true, cycle, victimId: proof.victimId || proof.targetId || heirId, techniqueId: proof.techniqueId || 'graded_act' };
  } else if (kind === 'interrogation') {
    mindRites.interrogation = { sealed: true, cycle, prisonerId: proof.prisonerId || proof.targetId || heirId, infoYield: proof.infoYield ?? 0 };
  } else {
    mindRites.splicing = {
      sealed: true,
      cycle,
      beastId: proof.beastId || proof.targetId || heirId,
      subjectId: proof.subjectId || heirId,
      mutagenId: proof.mutagenId || 'jungen_rite',
    };
  }
  const rise = JUNGEN_DARKNESS_RISE[kind];
  const operations = Array.isArray(j.operations) ? j.operations : [];
  const record: JungenOperationRecord = {
    id: 'jungen_rite_' + kind + '_' + cycle + '_' + heirId + '_' + operations.length,
    kind,
    targetId: proof.targetId || proof.victimId || proof.prisonerId || heirId,
    targetName: proof.targetName || heir.name,
    cycle,
    success: true,
    darknessDelta: rise,
    detail: 'Sealed the ' + kind + ' rite.',
  };
  let state: CampaignState = {
    ...campaign,
    dynasty: {
      ...campaign.dynasty,
      heirs: campaign.dynasty.heirs.map((h) =>
        h.id === heirId
          ? { ...h, jungen: { ...j, mindRites, operations: [...operations, record] } }
          : h
      ),
    },
  };
  state = addJungenDarkness(state, heirId, rise);
  const after = heirJungenDarkness(state.dynasty.heirs.find((h) => h.id === heirId));
  return {
    state,
    ok: true,
    message: heir.name + ' seals the ' + kind + ' rite. Darkness +' + rise + ' → ' + after + '/100.',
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
  const die = jungePsychiatristRoll(campaign, heirId, sessions);
  const reduction = die + 3;
  const after = Math.max(0, before - reduction);
  const reduced = before - after;
  return {
    state: {
      ...campaign,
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
    message: `The psychiatrist wrestles ${heir.name}'s shadow: the die shows ${die}, darkness falls ${before} → ${after}.`,
    reduced,
  };
}

/**
 * Whom the shadow falls on when a Junge seizes: the nearest target, in the
 * order the programme review fixed — a gang brother, a citizen of the city, the
 * family psychiatrist if one attends the house, and failing every one of those
 * a guard at his post (there is always someone in reach).
 */
export function pickJungenSeizureVictim(campaign: CampaignState, junge: DynastyHeir): JungenSeizureVictim {
  const gang = Array.isArray(junge.jungen?.gang) ? junge.jungen!.gang : [];
  for (const id of gang) {
    if (id === junge.id) continue;
    const brother = campaign.dynasty.heirs.find((h) => h.id === id && h.jungen?.enrolled);
    if (brother) return { id: brother.id, name: brother.name, kind: 'junge' };
  }
  const agents = Array.isArray(campaign.autonomousAgents) ? campaign.autonomousAgents : [];
  const named = agents.find((a) => a && typeof a.name === 'string' && a.name.length > 0);
  if (named) return { id: named.id, name: named.name, kind: 'citizen' };
  if (campaign.familyPsychiatrist?.hired) {
    return { id: 'family_psychiatrist', name: 'the family psychiatrist', kind: 'psychiatrist' };
  }
  return { id: 'palace_watch', name: 'a guard at his post', kind: 'guard' };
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
 * Wave 116 — a seizure is not a line in the chronicle: the victim is broken.
 * A citizen leaves the Polity roll and enters the Asylum; an enrolled brother
 * is consumed through the sentient ledger and committed with his snapshot;
 * the hired family psychiatrist is no longer hired.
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
  return state;
}

/**
 * The auto-satiate ceiling. Every Junge with darkness ≥ 85 breaks a mind
 * without leave: one victim is chosen by `pickJungenSeizureVictim`, darkness
 * falls by a deterministic 25–50 (so he cannot seize twice in one cycle), and
 * the seizure is written to his operation ledger, the polity chronicle and the
 * briefing — "The shadow took him." Anyone is fair game. Pure and idempotent:
 * a campaign with no Junge at the ceiling is returned by reference.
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
  const seized = new Map<string, { after: number; record: JungenOperationRecord }>();
  const entries: PolityChronicleEntry[] = [];
  const notices: string[] = [];
  let next: CampaignState = campaign;

  for (const junge of marked) {
    const before = heirJungenDarkness(junge);
    const victim = pickJungenSeizureVictim(campaign, junge);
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
    seized.set(junge.id, { after, record });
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

  const nextHeirs = next.dynasty.heirs.map((h) => {
    const hit = seized.get(h.id);
    if (!hit) return h;
    const operations = Array.isArray(h.jungen?.operations) ? h.jungen!.operations : [];
    return {
      ...h,
      jungen: { ...h.jungen!, darkness: hit.after, operations: [...operations, hit.record] },
    };
  });

  return {
    ...next,
    dynasty: { ...next.dynasty, heirs: nextHeirs },
    polityChronicle: [
      ...entries,
      ...(Array.isArray(next.polityChronicle) ? next.polityChronicle : []),
    ].slice(0, 24),
    markusBriefing: [next.markusBriefing, ...notices].filter(Boolean).join(' '),
  };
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
