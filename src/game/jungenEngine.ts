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
import { hashString } from './beastLabEngine';
import type {
  CampaignState,
  DynastyHeir,
  JungenMindRiteKind,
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
  if (heir.madchen?.enrolled) {
    return { potential: false, reason: `${heir.name} is already of the Mädchen.` };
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

/** The one graduation gate: four training cycles done and not yet graduated. */
function jungenGraduationReady(heir: DynastyHeir): boolean {
  const j = heir.jungen;
  if (!j?.enrolled || j.graduated) return false;
  return (Number.isFinite(j.trainingCycles) ? Math.floor(j.trainingCycles) : 0) >= JUNGEN_TRAINING_CYCLES;
}

/** Enrol a son of mind in the Atlantis Jungen. Pure: the input campaign is never mutated. */
export function enrollInJungen(campaign: CampaignState, heirId: string): JungenEnrolResult {
  const heir = campaign.dynasty.heirs.find((h) => h.id === heirId);
  if (!heir) return { state: campaign, ok: false, message: 'No such heir.' };
  if (heir.jungen?.enrolled) {
    return { state: campaign, ok: false, message: `${heir.name} is already of the Jungen.` };
  }
  if (heir.madchen?.enrolled) {
    return { state: campaign, ok: false, message: `${heir.name} is already of the Mädchen.` };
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
                jungen: { ...h.jungen!, darkness: after, psychiatristSessions: sessions + 1 },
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

  const nextHeirs = heirs.map((h) => {
    const hit = seized.get(h.id);
    if (!hit) return h;
    const operations = Array.isArray(h.jungen?.operations) ? h.jungen!.operations : [];
    return {
      ...h,
      jungen: { ...h.jungen!, darkness: hit.after, operations: [...operations, hit.record] },
    };
  });

  return {
    ...campaign,
    dynasty: { ...campaign.dynasty, heirs: nextHeirs },
    polityChronicle: [
      ...entries,
      ...(Array.isArray(campaign.polityChronicle) ? campaign.polityChronicle : []),
    ].slice(0, 24),
    markusBriefing: [campaign.markusBriefing, ...notices].filter(Boolean).join(' '),
  };
}
