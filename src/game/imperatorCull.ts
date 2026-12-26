/**
 * Imperator's cull — the throne takes on the citizenry in waves of 5–10.
 *
 * Requirement (m12688): 'the imperator ... takes on every citizen except the
 * player randomly in waves of 5 to 10 leaving only a few remaining if the
 * maedchen manages to slaughter all of them (player can help)'.
 *
 * Interpretation (kept explicit here and in the test names):
 *  - Only living autonomous citizens (the Polity roll) are taken; the player
 *    is never a target (exempt by id or by matching the player's own name),
 *    and operatives / heirs / slaves / prisoners are outside this roll.
 *  - Each wave rolls 5–10 victims from the citizens still standing, seeded by
 *    cycle and wave index (hashUnit → deterministic, never Math.random).
 *  - The roll stops with IMPERATOR_CULL_SURVIVORS (3, "a few") left standing;
 *    a final wave is clipped when the remainder would fall below the floor.
 *  - `stepImperatorCull` runs the cycle's cull (every wave, to the floor)
 *    exactly once per cycle from advanceGlobalCycle. `lastCycle` makes a
 *    second call in the same cycle a no-op. The cycle hook is gated on the
 *    player holding the Imperator seat (`currentOfficeId === 'imperator'`,
 *    the same gate as t9's vet/replenish) AND on an enrolled Mädchen who has
 *    already taken First Blood (a blooded Mädchen — the cull answers the
 *    Mädchen's own slaughters, so a throne with no such blade never culls);
 *    `planImperatorCull` and `applyImperatorCull` stay ungated for an
 *    explicit / future world-driven cull.
 *  - The Mädchen's own killings feed the same ledger (`madchenSlain`), and
 *    the player may lend her a hand once per cycle for
 *    IMPERATOR_CULL_HELP_COST dinarii: one of the citizens left standing after
 *    the cull falls (`imperatorCullPlayerHelp`).
 *
 * Pure TypeScript, zero React. Legacy saves have no `imperatorCull` field;
 * every reader goes through `getImperatorCullState` / `normalizeImperatorCull`
 * so a missing ledger behaves like an empty one.
 */
import { consumeSentient } from './beastLabEngine';
import { hashUnit } from './madchenKeeper';
import { recordRemains } from './undertakerEngine';
import type {
  AutonomousAgent,
  CampaignState,
  ImperatorCullState,
  PolityChronicleEntry,
} from './types';

export const IMPERATOR_CULL_WAVE_MIN = 5;
export const IMPERATOR_CULL_WAVE_MAX = 10;
export const IMPERATOR_CULL_SURVIVORS = 3;
export const IMPERATOR_CULL_HELP_COST = 12;

/** Ids reserved for the player: the cull never takes the throne's own face. */
const PLAYER_EXEMPT_IDS = ['player', 'agent_player', 'player_agent', 'the_player'];
const WAVE_HISTORY_LIMIT = 20;
const SURVIVOR_ID_LIMIT = 64;

function countAtLeastZero(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;
}

function optionalCycle(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.floor(value)) : null;
}

/** Sanitize an untrusted / legacy ledger into a complete ImperatorCullState. */
export function normalizeImperatorCull(value: unknown): ImperatorCullState {
  const raw = value && typeof value === 'object' ? (value as Partial<ImperatorCullState>) : {};
  const waveSizes = Array.isArray(raw.lastWaveSizes)
    ? raw.lastWaveSizes
        .filter((n): n is number => typeof n === 'number' && Number.isFinite(n) && n > 0)
        .map((n) => Math.min(IMPERATOR_CULL_WAVE_MAX, Math.floor(n)))
        .slice(-WAVE_HISTORY_LIMIT)
    : [];
  const survivorIds = Array.isArray(raw.lastSurvivorIds)
    ? raw.lastSurvivorIds
        .filter((id): id is string => typeof id === 'string' && id.length > 0)
        .slice(0, SURVIVOR_ID_LIMIT)
    : [];
  return {
    totalCulled: countAtLeastZero(raw.totalCulled),
    totalWaves: countAtLeastZero(raw.totalWaves),
    madchenSlain: countAtLeastZero(raw.madchenSlain),
    lastCycle: optionalCycle(raw.lastCycle),
    lastWaveSizes: waveSizes,
    lastSurvivorIds: survivorIds,
    lastHelpCycle: optionalCycle(raw.lastHelpCycle),
  };
}

export function getImperatorCullState(campaign: CampaignState): ImperatorCullState {
  return normalizeImperatorCull(campaign.imperatorCull);
}

/** The player is never a victim of the cull — by reserved id or by name. */
export function isImperatorCullExempt(
  campaign: CampaignState,
  agent: Pick<AutonomousAgent, 'id' | 'name'> | null | undefined
): boolean {
  if (!agent) return true;
  const id = typeof agent.id === 'string' ? agent.id.trim().toLowerCase() : '';
  if (PLAYER_EXEMPT_IDS.includes(id)) return true;
  const playerName = (campaign.profile?.name ?? '').trim().toLowerCase();
  const agentName = (agent.name ?? '').trim().toLowerCase();
  return playerName.length > 0 && agentName === playerName;
}

/** Living citizens eligible for the cull (the player excluded). */
export function livingImperatorCullCitizens(campaign: CampaignState): AutonomousAgent[] {
  const agents = Array.isArray(campaign.autonomousAgents) ? campaign.autonomousAgents : [];
  return agents.filter(
    (agent) => !!agent && typeof agent.id === 'string' && !isImperatorCullExempt(campaign, agent)
  );
}

/** The deterministic size (5–10) of the wave at `waveIndex` for this cycle. */
export function imperatorCullWaveSize(campaign: CampaignState, waveIndex = 0): number {
  const index = Number.isFinite(waveIndex) ? Math.max(0, Math.floor(waveIndex)) : 0;
  const roll = hashUnit(`imperator-cull:wave:${campaign.cycle}:${index}`);
  const span = IMPERATOR_CULL_WAVE_MAX - IMPERATOR_CULL_WAVE_MIN + 1;
  return IMPERATOR_CULL_WAVE_MIN + Math.floor(roll * span);
}

export interface ImperatorCullWave {
  /** 0-based order of the wave within the cull. */
  index: number;
  /** What the 5–10 die roll asked for this wave. */
  rolledSize: number;
  /** How many were actually taken (clipped at the survivor floor). */
  size: number;
  /** True when the floor clipped this wave below its rolled size. */
  clipped: boolean;
  victimIds: string[];
  victimNames: string[];
}

export interface ImperatorCullPlan {
  cycle: number;
  /** Living, non-exempt citizens at plan time. */
  poolSize: number;
  waves: ImperatorCullWave[];
  culledIds: string[];
  survivorIds: string[];
  survivors: AutonomousAgent[];
  hasWaves: boolean;
}

/**
 * Decide the Imperator's waves without mutating the campaign. Victims are the
 * remaining citizens ordered by a hash seeded with cycle, wave index and id;
 * each wave takes 5–10 until only IMPERATOR_CULL_SURVIVORS remain.
 */
export function planImperatorCull(
  campaign: CampaignState,
  options: { maxWaves?: number } = {}
): ImperatorCullPlan {
  const living = livingImperatorCullCitizens(campaign);
  const maxWaves =
    options.maxWaves === undefined ? Number.POSITIVE_INFINITY : Math.max(0, Math.floor(options.maxWaves));
  const waves: ImperatorCullWave[] = [];
  let remaining = [...living];

  while (remaining.length > IMPERATOR_CULL_SURVIVORS && waves.length < maxWaves) {
    const index = waves.length;
    const rolledSize = imperatorCullWaveSize(campaign, index);
    const surplus = remaining.length - IMPERATOR_CULL_SURVIVORS;
    const size = Math.min(rolledSize, surplus);
    if (size <= 0) break;
    const ordered = [...remaining].sort((a, b) => {
      const ha = hashUnit(`imperator-cull:pick:${campaign.cycle}:${index}:${a.id}`);
      const hb = hashUnit(`imperator-cull:pick:${campaign.cycle}:${index}:${b.id}`);
      if (ha !== hb) return ha - hb;
      return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
    });
    const victims = ordered.slice(0, size);
    const victimIds = victims.map((v) => v.id);
    const victimSet = new Set(victimIds);
    remaining = remaining.filter((a) => !victimSet.has(a.id));
    waves.push({
      index,
      rolledSize,
      size,
      clipped: size < rolledSize,
      victimIds,
      victimNames: victims.map((v) => v.name),
    });
  }

  const culledIds = waves.flatMap((w) => w.victimIds);
  return {
    cycle: campaign.cycle,
    poolSize: living.length,
    waves,
    culledIds,
    survivorIds: remaining.map((a) => a.id),
    survivors: remaining,
    hasWaves: waves.length > 0,
  };
}

/**
 * Remove one citizen from every roster that can still name them and leave
 * their remains for the Undertaker. Mirrors markusLedger.detachPurgedAgent.
 * A spouse goes through consumeSentient('spouse') which also clears the
 * dynasty's marriage state.
 */
function cullCitizen(campaign: CampaignState, victim: AutonomousAgent, cause: string): CampaignState {
  if (campaign.dynasty?.spouseAgentId === victim.id) {
    return consumeSentient(campaign, victim.id, 'spouse', cause);
  }
  const withRemains = recordRemains(campaign, { name: victim.name, kind: 'citizen', cause });
  const agents = Array.isArray(withRemains.autonomousAgents) ? withRemains.autonomousAgents : [];
  return {
    ...withRemains,
    autonomousAgents: agents.filter((a) => a.id !== victim.id),
    swarms: (withRemains.swarms ?? []).map((swarm) => ({
      ...swarm,
      leadAgentId: swarm.leadAgentId === victim.id ? '' : swarm.leadAgentId,
      memberAgentIds: swarm.memberAgentIds.filter((id) => id !== victim.id),
    })),
    courtship:
      withRemains.courtship?.agentId === victim.id ? undefined : withRemains.courtship,
    accusations: (withRemains.accusations ?? []).filter(
      (accusation) =>
        !(
          accusation.targetId === victim.id &&
          accusation.targetKind === 'agent' &&
          (accusation.status === 'pending' || accusation.status === 'appealed')
        )
    ),
    activeAllySupport:
      withRemains.activeAllySupport?.id === victim.id ? null : withRemains.activeAllySupport,
  };
}

function cullEntry(
  campaign: CampaignState,
  wave: ImperatorCullWave,
  remainingAfter: number
): PolityChronicleEntry {
  return {
    id: `chron_imperator_cull_${campaign.cycle}_${wave.index}`,
    cycle: campaign.cycle,
    tick: campaign.polityTick + 1,
    speakers: ['The Imperator', ...wave.victimNames.slice(0, 3)],
    kind: 'civic_life',
    headline: `The Imperator's cull takes ${wave.size}`,
    body:
      `Wave ${wave.index + 1}: the throne took ${wave.victimNames.join(', ')}. ` +
      `${remainingAfter} ${remainingAfter === 1 ? 'citizen' : 'citizens'} left standing.`,
  };
}

export interface ImperatorCullResult {
  state: CampaignState;
  plan: ImperatorCullPlan;
  culledIds: string[];
  changed: boolean;
  message: string;
}

/**
 * Apply the plan's waves (all of them unless `maxWaves` limits the cull).
 * Each victim leaves the Polity roll, leaves remains and is removed from
 * swarms, courtship, accusations and ally support. The ledger records the
 * waves, the survivors and the cycle, and one chronicle entry + one briefing
 * line are written per wave.
 */
export function applyImperatorCull(
  campaign: CampaignState,
  options: { maxWaves?: number } = {}
): ImperatorCullResult {
  const plan = planImperatorCull(campaign, options);
  if (!plan.hasWaves) {
    return {
      state: campaign,
      plan,
      culledIds: [],
      changed: false,
      message: 'The Imperator finds no citizens left to take.',
    };
  }

  let state = campaign;
  const ledger = getImperatorCullState(campaign);
  let removedCount = 0;

  for (const wave of plan.waves) {
    for (const victimId of wave.victimIds) {
      const victim = state.autonomousAgents.find((a) => a.id === victimId);
      if (!victim) continue;
      state = cullCitizen(
        state,
        victim,
        `The Imperator's cull — wave ${wave.index + 1} of ${plan.waves.length}`
      );
      removedCount += 1;
    }
    const remainingAfter = livingImperatorCullCitizens(state).length;
    state = {
      ...state,
      polityChronicle: [cullEntry(state, wave, remainingAfter), ...(state.polityChronicle ?? [])].slice(0, 28),
    };
  }

  const survivors = livingImperatorCullCitizens(state);
  const message =
    `The Imperator's cull: ${removedCount} ${removedCount === 1 ? 'citizen' : 'citizens'} taken in ` +
    `${plan.waves.length} ${plan.waves.length === 1 ? 'wave' : 'waves'}; ` +
    `${survivors.length} left standing.`;

  state = {
    ...state,
    imperatorCull: {
      ...ledger,
      totalCulled: ledger.totalCulled + removedCount,
      totalWaves: ledger.totalWaves + plan.waves.length,
      lastCycle: campaign.cycle,
      lastWaveSizes: plan.waves.map((w) => w.size),
      lastSurvivorIds: survivors.map((a) => a.id).slice(0, SURVIVOR_ID_LIMIT),
    },
    markusBriefing: [state.markusBriefing, message].filter(Boolean).join(' '),
  };

  return { state, plan, culledIds: plan.culledIds, changed: true, message };
}

/**
 * The cycle-advance entry point: run this cycle's cull once (every wave, to
 * the floor). Only a player seated in the Imperator office
 * (`currentOfficeId === 'imperator'`) who has an enrolled Mädchen that has
 * already taken First Blood (a blooded Mädchen) unleashes the cull — the
 * cull answers the Mädchen's own slaughters, so a throne with no such blade
 * never culls. A pre-Imperator campaign (the idle economy the W2-ECON-98-01 /
 * W2-ECON-02 contracts describe) or one with no blooded Mädchen is returned
 * unchanged, so the cull never eats the autonomous taxpayers of a default
 * save. Idempotent within a cycle; a campaign at the floor, an ended campaign
 * or a legacy save with no citizens is also returned unchanged.
 */
export function stepImperatorCull(campaign: CampaignState): CampaignState {
  if (!campaign || campaign.endingReached) return campaign;
  if (campaign.currentOfficeId !== 'imperator') return campaign;
  if (findBloodedMadchen(campaign) === null) return campaign;
  const ledger = getImperatorCullState(campaign);
  if (ledger.lastCycle === campaign.cycle) return campaign;
  if (livingImperatorCullCitizens(campaign).length <= IMPERATOR_CULL_SURVIVORS) return campaign;
  const result = applyImperatorCull(campaign);
  return result.changed ? result.state : campaign;
}

/* -------------------------------------------------------------------------- */
/* The Mädchen's slaughter and the player's helping hand                      */
/* -------------------------------------------------------------------------- */

/** An enrolled Mädchen who has taken First Blood and may now take citizens. */
function findBloodedMadchen(campaign: CampaignState): { id: string; name: string } | null {
  const heirs = Array.isArray(campaign.dynasty?.heirs) ? campaign.dynasty.heirs : [];
  const heir = heirs.find(
    (h) => h.madchen?.enrolled === true && h.madchen.firstBloodCycle !== undefined
  );
  return heir ? { id: heir.id, name: heir.name } : null;
}

/**
 * Called by madchenExecutions.madchenStrikeKill when the Mädchen takes a
 * citizen (an autonomous agent): her kill feeds the same cull ledger and
 * strikes the victim from the recorded survivors.
 */
export function noteMadchenCullSlaughter(campaign: CampaignState, victimId: string): CampaignState {
  if (!victimId) return campaign;
  const ledger = getImperatorCullState(campaign);
  return {
    ...campaign,
    imperatorCull: {
      ...ledger,
      madchenSlain: ledger.madchenSlain + 1,
      lastSurvivorIds: ledger.lastSurvivorIds.filter((id) => id !== victimId),
    },
  };
}

export interface ImperatorCullHelpReadiness {
  canHelp: boolean;
  reason: string | null;
  cost: number;
  affordable: boolean;
  madchenId: string | null;
  madchenName: string | null;
  victimId: string | null;
  victimName: string | null;
  remaining: number;
}

/** The citizen the Mädchen would take with the player's hand (deterministic). */
export function imperatorCullHelpVictim(campaign: CampaignState): AutonomousAgent | null {
  const living = livingImperatorCullCitizens(campaign);
  if (living.length === 0) return null;
  return [...living].sort((a, b) => {
    const ha = hashUnit(`imperator-cull:help:${campaign.cycle}:${a.id}`);
    const hb = hashUnit(`imperator-cull:help:${campaign.cycle}:${b.id}`);
    if (ha !== hb) return ha - hb;
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  })[0];
}

export function imperatorCullHelpReadiness(campaign: CampaignState): ImperatorCullHelpReadiness {
  const ledger = getImperatorCullState(campaign);
  const madchen = findBloodedMadchen(campaign);
  const victim = imperatorCullHelpVictim(campaign);
  const living = livingImperatorCullCitizens(campaign).length;
  const affordable = (campaign.dinarii ?? 0) >= IMPERATOR_CULL_HELP_COST;

  let reason: string | null = null;
  if (!madchen) {
    reason = 'No enrolled Mädchen has taken First Blood yet — nobody can lend her a hand.';
  } else if (ledger.lastHelpCycle === campaign.cycle) {
    reason = `You already lent the Mädchen a hand this cycle (${madchen.name}).`;
  } else if (!victim) {
    reason = 'No citizens are left standing for the Mädchen to take.';
  } else if (!affordable) {
    reason = `Lending the Mädchen a hand costs ${IMPERATOR_CULL_HELP_COST} DA (you hold ${Math.max(0, Math.floor(campaign.dinarii ?? 0))}).`;
  }

  return {
    canHelp: reason === null,
    reason,
    cost: IMPERATOR_CULL_HELP_COST,
    affordable,
    madchenId: madchen?.id ?? null,
    madchenName: madchen?.name ?? null,
    victimId: victim?.id ?? null,
    victimName: victim?.name ?? null,
    remaining: living,
  };
}

export interface ImperatorCullHelpResult {
  state: CampaignState;
  ok: boolean;
  message: string;
  victimId?: string;
  victimName?: string;
}

/**
 * The player's extra action: one citizen is taken off the board with the
 * Mädchen's blade. Costs IMPERATOR_CULL_HELP_COST DA, needs an enrolled,
 * blooded Mädchen, and is limited to once per cycle (`lastHelpCycle`).
 */
export function imperatorCullPlayerHelp(campaign: CampaignState): ImperatorCullHelpResult {
  const readiness = imperatorCullHelpReadiness(campaign);
  if (!readiness.canHelp) {
    return { state: campaign, ok: false, message: readiness.reason ?? 'You cannot help the Mädchen.' };
  }
  const victim = campaign.autonomousAgents.find((a) => a.id === readiness.victimId);
  if (!victim) {
    return { state: campaign, ok: false, message: 'No citizens are left standing for the Mädchen to take.' };
  }

  const ledger = getImperatorCullState(campaign);
  const paid: CampaignState = {
    ...campaign,
    dinarii: Math.max(0, (campaign.dinarii ?? 0) - IMPERATOR_CULL_HELP_COST),
  };
  let state = cullCitizen(
    paid,
    victim,
    `Mädchen slaughter — ${readiness.madchenName} takes ${victim.name}, helped by the player's hand`
  );

  const survivors = livingImperatorCullCitizens(state);
  const message =
    `You lend ${readiness.madchenName} a hand: ${victim.name} falls. ` +
    `${survivors.length} ${survivors.length === 1 ? 'citizen' : 'citizens'} left standing.`;

  state = {
    ...state,
    imperatorCull: {
      ...ledger,
      madchenSlain: ledger.madchenSlain + 1,
      lastHelpCycle: campaign.cycle,
      lastSurvivorIds: survivors.map((a) => a.id).slice(0, SURVIVOR_ID_LIMIT),
    },
    markusBriefing: [state.markusBriefing, message].filter(Boolean).join(' '),
  };

  return { state, ok: true, message, victimId: victim.id, victimName: victim.name };
}
