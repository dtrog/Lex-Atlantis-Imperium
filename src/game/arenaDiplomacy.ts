/**
 * The World in the Stands — arena diplomacy (Wave 25).
 *
 * The arena is not only a show for the mob: every graded card is watched by
 * foreign envoys, and what they see moves the living-world relation ledger.
 *
 * - `arenaEnvoys(campaign)` deterministically picks the diplomats attending the
 *   next/current card: up to three non-subjugated nations, most-engaged first
 *   (largest |standing with the Imperium|, ties broken by a cycle-seeded hash).
 *   Pure read, no save shape.
 * - `arenaImpression(result)` turns a graded result into one of five
 *   impressions (triumph / win / dull win / brave loss / disgrace).
 * - `arenaDiplomacyShifts(campaign, result)` gives each attending envoy the
 *   impression's relation delta.
 * - `applyArenaDiplomacy(campaign, result)` writes those deltas through the
 *   living-world resolver (`applyWorldEffects`), so clamps and normalisation
 *   follow the shared rules. Only graded arena cards call it (see
 *   strategyEngine `applyArenaOutcomePost`); legacy ungraded fixtures never
 *   touch the ledger.
 */
import type {
  CampaignState,
  EnvoyLetterPayload,
  EnvoyLetterTone,
  WorldDispatch,
  WorldEffectDelta,
  WorldResponse,
} from './types';
import {
  DEFAULT_LIVING_WORLD_DEPS,
  WORLD_PLAYER_ACTOR_ID,
  WORLD_LIMITS,
  applyWorldEffects,
  ensureLivingWorld,
  nationRelationValue,
  worldDispatchId,
  worldDispatchSeed,
} from './livingWorld/model';
import { hashString } from './beastLabEngine';

export type ArenaImpression = 'triumph' | 'win' | 'dull_win' | 'brave_loss' | 'disgrace';
export type EnvoyMood = 'admiring' | 'warm' | 'neutral' | 'wary' | 'scornful';

export interface ArenaDiplomacyResult {
  victory: boolean;
  /** 0-100 graded show quality. */
  spectacle: number;
}

export interface ArenaEnvoy {
  nationId: string;
  nationName: string;
  envoyName: string;
  envoyTitle: string;
  /** Pair standing with the Imperium, -100..100. */
  standing: number;
  mood: EnvoyMood;
  moodLabel: string;
}

export interface ArenaDiplomaticShift {
  nationId: string;
  nationName: string;
  delta: number;
  impression: ArenaImpression;
}

/** How many courts send a face to the box. */
export const ARENA_ENVOY_COUNT = 3;
/** A victory at or above this spectacle is a triumph. */
export const ARENA_DIPLOMACY_TRIUMPH_SPECTACLE = 65;
/** A victory at or above this spectacle is a win (below it, a dull win); a loss at or above it is a brave loss. */
export const ARENA_DIPLOMACY_WIN_SPECTACLE = 40;

/** Relation deltas per impression. */
export const ARENA_DIPLOMACY_DELTAS: Record<ArenaImpression, number> = {
  triumph: 6,
  win: 3,
  dull_win: -1,
  brave_loss: -2,
  disgrace: -5,
};

function clamp(value: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, value));
}

function finite(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

/** The impression a graded card leaves on the visiting courts. */
export function arenaImpression(result: ArenaDiplomacyResult): ArenaImpression {
  const spectacle = clamp(finite(result?.spectacle), 0, 100);
  const victory = result?.victory === true;
  if (victory) {
    if (spectacle >= ARENA_DIPLOMACY_TRIUMPH_SPECTACLE) return 'triumph';
    if (spectacle >= ARENA_DIPLOMACY_WIN_SPECTACLE) return 'win';
    return 'dull_win';
  }
  return spectacle >= ARENA_DIPLOMACY_WIN_SPECTACLE ? 'brave_loss' : 'disgrace';
}

function envoyMood(standing: number): { mood: EnvoyMood; moodLabel: string } {
  if (standing >= 35) return { mood: 'admiring', moodLabel: 'Admiring' };
  if (standing >= 10) return { mood: 'warm', moodLabel: 'Warm' };
  if (standing >= -10) return { mood: 'neutral', moodLabel: 'Neutral' };
  if (standing >= -35) return { mood: 'wary', moodLabel: 'Wary' };
  return { mood: 'scornful', moodLabel: 'Scornful' };
}

/**
 * The envoys attending the next/current card. Deterministic from the campaign
 * alone; never mutates and never throws on legacy saves.
 */
export function arenaEnvoys(campaign: CampaignState): ArenaEnvoy[] {
  const nations = Array.isArray(campaign?.nations) ? campaign.nations : [];
  if (nations.length === 0) return [];
  const state = ensureLivingWorld(campaign);
  const cycle = Math.floor(finite(campaign?.cycle, 1));
  const scored = nations
    .filter((nation) => nation && typeof nation.id === 'string' && nation.stance !== 'subjugated')
    .map((nation) => {
      const standing = clamp(
        finite(nationRelationValue(state, WORLD_PLAYER_ACTOR_ID, nation.id)),
        -100,
        100
      );
      return {
        nation,
        standing,
        tie: hashString(`${cycle}|${nation.id}|envoy`),
      };
    });
  scored.sort(
    (a, b) =>
      Math.abs(b.standing) - Math.abs(a.standing) ||
      a.tie - b.tie ||
      a.nation.id.localeCompare(b.nation.id)
  );
  return scored.slice(0, ARENA_ENVOY_COUNT).map(({ nation, standing }) => {
    const mood = envoyMood(standing);
    const envoyName =
      (typeof nation.regulatorName === 'string' && nation.regulatorName.trim()) ||
      `Envoy of ${nation.name}`;
    return {
      nationId: nation.id,
      nationName: String(nation.name ?? nation.id),
      envoyName,
      envoyTitle: String(nation.leaderTitle ?? 'Envoy'),
      standing,
      mood: mood.mood,
      moodLabel: mood.moodLabel,
    };
  });
}

/** What each attending court thinks of the result. The envoys are chosen before the deltas apply. */
export function arenaDiplomacyShifts(
  campaign: CampaignState,
  result: ArenaDiplomacyResult
): ArenaDiplomaticShift[] {
  const impression = arenaImpression(result);
  const delta = ARENA_DIPLOMACY_DELTAS[impression];
  return arenaEnvoys(campaign).map((envoy) => ({
    nationId: envoy.nationId,
    nationName: envoy.nationName,
    delta,
    impression,
  }));
}

/**
 * Write the envoys' verdict into the living-world relation ledger. Pure over
 * the campaign (returns a new state); each attending pair moves by the
 * impression's delta through `applyWorldEffects`, which clamps to -100..100
 * and seeds the pair record if it did not exist.
 */
export function applyArenaDiplomacy(
  campaign: CampaignState,
  result: ArenaDiplomacyResult
): CampaignState {
  const shifts = arenaDiplomacyShifts(campaign, result);
  let next = campaign;
  if (shifts.length > 0) {
    const delta: WorldEffectDelta = {
      relations: shifts.map((shift) => ({
        aId: WORLD_PLAYER_ACTOR_ID,
        bId: shift.nationId,
        delta: shift.delta,
      })),
    };
    next = applyWorldEffects(campaign, delta, DEFAULT_LIVING_WORLD_DEPS, 'The world watches the sand.');
  }
  // Wave 27 — the envoys answer: one attending court sends a follow-up letter
  // the player may answer in the inbox (pending cap, one letter at a time).
  const letter = planEnvoyLetter(campaign, result);
  if (letter) next = appendEnvoyLetter(next, letter);
  return next;
}

// ---------------------------------------------------------------------------
// Wave 27 — The Envoys Answer
// ---------------------------------------------------------------------------

/** How long an envoy's letter waits for an answer (the living-world TTL). */
export const ENVOY_LETTER_TTL_CYCLES = 2;
/** How far a court's standing falls when its envoy is left unanswered. */
export const ENVOY_LETTER_LAPSE_STANDING = -3;

interface EnvoyLetterTemplate {
  title: (nationName: string, envoyName: string) => string;
  body: (nationName: string, envoyName: string) => string;
  responses: (nationId: string, envoyName: string) => WorldResponse[];
}

function relationDelta(nationId: string, delta: number): WorldEffectDelta['relation'] {
  return { aId: nationId, bId: WORLD_PLAYER_ACTOR_ID, delta };
}

function letterResponse(
  id: string,
  label: string,
  hint: string,
  requiresDinarii: number,
  effects: WorldEffectDelta,
  outcomeText: string
): WorldResponse {
  return { id, label, hint, requiresDinarii, effects, outcomeText };
}

const ENVOY_LETTER_TEMPLATES: Record<EnvoyLetterTone, EnvoyLetterTemplate> = {
  triumph: {
    title: (nationName) => `The Envoys of ${nationName} Salute the Sand`,
    body: (_nationName, envoyName) =>
      `${envoyName} rises in the foreign box as the last body falls. "A triumph worthy of the old legions," the envoy declares, and the court's gift-bearers step forward with a purple-lined casket.`,
    responses: (nationId, envoyName) => [
      letterResponse(
        'accept_homage',
        'Accept the homage',
        'Purse +60 DA · standing +4',
        0,
        { player: { dinarii: 60 }, relation: relationDelta(nationId, 4) },
        `${envoyName} bows; the gift is carried into the treasury.`
      ),
      letterResponse(
        'demand_more',
        'Demand a richer gift',
        'Purse +100 DA · standing −5',
        0,
        { player: { dinarii: 100 }, relation: relationDelta(nationId, -5) },
        `A richer casket is sent, but ${envoyName} leaves with a cold bow.`
      ),
      letterResponse(
        'decline_gift',
        'Decline with thanks',
        'Standing +1',
        0,
        { relation: relationDelta(nationId, 1) },
        `The gift is waved away with a gracious word. ${envoyName} approves of the restraint.`
      ),
    ],
  },
  win: {
    title: (nationName) => `${nationName} Sends Its Courtesies`,
    body: (_nationName, envoyName) =>
      `${envoyName} sends a short, correct note from the foreign box: the card was well won, and the court's purse is not entirely closed to a friend.`,
    responses: (nationId, envoyName) => [
      letterResponse(
        'accept_courtesy',
        "Accept the envoy's courtesy",
        'Purse +30 DA · standing +2',
        0,
        { player: { dinarii: 30 }, relation: relationDelta(nationId, 2) },
        `${envoyName} inclines their head; a small purse follows.`
      ),
      letterResponse(
        'press_for_more',
        'Press for more',
        'Purse +50 DA · standing −4',
        0,
        { player: { dinarii: 50 }, relation: relationDelta(nationId, -4) },
        `The court pays a little more than it meant to; ${envoyName} notes the greed.`
      ),
      letterResponse(
        'decline_politely',
        'Decline politely',
        'Standing +1',
        0,
        { relation: relationDelta(nationId, 1) },
        `The courtesy is returned with another. ${envoyName} seems pleased.`
      ),
    ],
  },
  dull_win: {
    title: (nationName) => `${nationName} Complains of a Dull Card`,
    body: (_nationName, envoyName) =>
      `${envoyName} does not bother to rise. "We came for a spectacle and were given a ledger," the envoy says, and the foreign box begins to collect its cloaks.`,
    responses: (nationId, envoyName) => [
      letterResponse(
        'promise_better',
        'Promise a better card',
        'Standing +2',
        0,
        { relation: relationDelta(nationId, 2) },
        `${envoyName} listens, unimpressed but willing to wait for the next card.`
      ),
      letterResponse(
        'send_gift',
        'Send a quiet gift',
        'Costs 40 DA · standing +5',
        40,
        { relation: relationDelta(nationId, 5) },
        `Forty denarii of apology find their way into the envoy's sleeve.`
      ),
      letterResponse(
        'dismiss_complaint',
        'Dismiss the complaint',
        'Standing −4',
        0,
        { relation: relationDelta(nationId, -4) },
        `${envoyName} leaves without another word. The court will remember the discourtesy.`
      ),
    ],
  },
  brave_loss: {
    title: (nationName) => `${nationName} Honours a Brave Fall`,
    body: (_nationName, envoyName) =>
      `${envoyName} bows toward the sand — the house fell, but it fell fighting. The court would not see a brave house beggared by one bad afternoon.`,
    responses: (nationId, envoyName) => [
      letterResponse(
        'accept_condolence',
        "Accept the envoy's courtesy",
        'Standing +2',
        0,
        { relation: relationDelta(nationId, 2) },
        `${envoyName} raises a cup to the fallen; the courtesy is returned.`
      ),
      letterResponse(
        'ask_for_loan',
        'Ask the court for a loan',
        'Purse +50 DA · standing −3',
        0,
        { player: { dinarii: 50 }, relation: relationDelta(nationId, -3) },
        `The court lends fifty denarii and quietly marks the debt against the house's pride.`
      ),
      letterResponse(
        'decline_with_dignity',
        'Decline with dignity',
        'Standing +1',
        0,
        { relation: relationDelta(nationId, 1) },
        `The house needs no charity. ${envoyName} respects the answer.`
      ),
    ],
  },
  disgrace: {
    title: (nationName) => `${nationName} Demands an Accounting`,
    body: (_nationName, envoyName) =>
      `${envoyName} does not hide their contempt. "We expected a game and watched a humiliation — ours, for having come." The court wants an answer before the day is out.`,
    responses: (nationId, envoyName) => [
      letterResponse(
        'appease',
        'Send appeasement',
        'Costs 80 DA · standing +4',
        80,
        { relation: relationDelta(nationId, 4) },
        `Eighty denarii of appeasement are counted into ${envoyName}'s hand; the court's frown softens.`
      ),
      letterResponse(
        'defy',
        'Defy the envoy',
        'Standing −3 · Dominance +1',
        0,
        { relation: relationDelta(nationId, -3), player: { dominance: 1 } },
        `The throne does not explain itself. ${envoyName} leaves in a fury; the mob likes the spine.`
      ),
      letterResponse(
        'shift_blame',
        'Blame the judges',
        'Standing −1 · Shadow +1',
        0,
        { relation: relationDelta(nationId, -1), player: { shadow: 1 } },
        `The judges take the blame, and the truth is kept off the record.`
      ),
    ],
  },
};

/** Which attending envoy writes the letter for this impression. */
function envoyForLetter(envoys: ArenaEnvoy[], impression: ArenaImpression): ArenaEnvoy | null {
  if (envoys.length === 0) return null;
  const negative = impression === 'dull_win' || impression === 'disgrace';
  const sorted = [...envoys].sort((a, b) => {
    const diff = negative ? a.standing - b.standing : b.standing - a.standing;
    return diff !== 0 ? diff : a.nationId.localeCompare(b.nationId);
  });
  return sorted[0];
}

/**
 * Compose the follow-up letter after a graded arena card, if one is owed:
 * at most one pending envoy letter, one dispatch of headroom, and at least one
 * attending envoy. Pure: returns the record but never touches the campaign.
 */
export function planEnvoyLetter(
  campaign: CampaignState,
  result: ArenaDiplomacyResult
): WorldDispatch | null {
  const envoys = arenaEnvoys(campaign);
  if (envoys.length === 0) return null;
  const state = ensureLivingWorld(campaign);
  if (state.dispatches.some((dispatch) => dispatch.kind === 'envoy_letter' && dispatch.status === 'pending')) {
    return null;
  }
  if (state.dispatches.filter((dispatch) => dispatch.status === 'pending').length >= WORLD_LIMITS.maxPending) {
    return null;
  }
  if (state.dispatches.length >= WORLD_LIMITS.maxActive) return null;

  const impression = arenaImpression(result);
  const envoy = envoyForLetter(envoys, impression);
  if (!envoy) return null;
  const template = ENVOY_LETTER_TEMPLATES[impression];
  const cycle = Math.max(1, Math.floor(finite(campaign.cycle, 1)));
  const seq = Math.max(0, Math.floor(finite(state.seq, 0))) + 1;
  const id = worldDispatchId(cycle, seq, 'envoy_letter');
  const payload: EnvoyLetterPayload = {
    nationId: envoy.nationId,
    tone: impression,
    spectacle: clamp(Math.round(finite(result.spectacle, 0)), 0, 100),
  };
  return {
    id,
    cycle,
    expiresCycle: cycle + WORLD_LIMITS.ttlCycles,
    seq,
    source: 'nation',
    actorId: envoy.nationId,
    actorName: envoy.envoyName,
    title: template.title(envoy.nationName, envoy.envoyName),
    body: template.body(envoy.nationName, envoy.envoyName),
    participants: [
      { kind: 'nation', id: envoy.nationId, name: envoy.nationName, role: 'actor' },
      { kind: 'nation', id: WORLD_PLAYER_ACTOR_ID, name: 'The Imperium', role: 'target' },
    ],
    responses: template.responses(envoy.nationId, envoy.envoyName),
    status: 'pending',
    chosenResponseId: null,
    resolvedCycle: null,
    consequenceNote: null,
    chainId: null,
    linkedMissionId: null,
    linkedRouteIds: [],
    seed: worldDispatchSeed('envoy_letter', cycle, seq, envoy.nationId),
    kind: 'envoy_letter',
    payload,
  };
}

/** Add a composed letter to the container (deduped by id, seq kept monotonic). */
export function appendEnvoyLetter(
  campaign: CampaignState,
  letter: WorldDispatch
): CampaignState {
  const state = ensureLivingWorld(campaign);
  if (state.dispatches.some((dispatch) => dispatch.id === letter.id)) return campaign;
  return {
    ...campaign,
    livingWorld: {
      ...state,
      seq: Math.max(state.seq, letter.seq),
      dispatches: [...state.dispatches, letter],
    },
  };
}
