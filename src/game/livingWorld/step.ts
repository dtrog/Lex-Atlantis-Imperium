/**
 * The living world's cycle step — the one place the world moves on its own
 * (spec §5.2, §7.2). `strategyEngine.advanceGlobalCycle` calls this once, after
 * `applyEndingState` and before the Chancery tail, so a dispatch resolved this
 * cycle can never flip a terminal ending in the same cycle.
 *
 * Order is fixed and pure (total: it never throws):
 * 1. `ensureLivingWorld`
 * 2. seed the relation/bond ledgers when empty
 * 3. lapse every dispatch whose `expiresCycle` has arrived (effects applied once)
 * 4. drift relations (wars bleed, 3-cycle auto-peace) and bonds
 * 5. at most one nation dispatch (`pending < 3`, `active < 8`)
 * 6. at most one character dispatch (same caps)
 * 7. `lastStepCycle = cycle`; caps enforced
 *
 * It never writes `markusBriefing`: the inbox is the surface.
 */
import {
  WORLD_PLAYER_ACTOR_ID,
  type CampaignState,
  type WorldDispatch,
  type WorldEffectDelta,
} from '../types';
import {
  applyWorldEffects,
  DEFAULT_LIVING_WORLD_DEPS,
  ensureLivingWorld,
  WORLD_LIMITS,
  type LivingWorldDeps,
} from './model';
import {
  applyWarDeclaration,
  NATION_DISPATCH_LOGIC,
  planNationDispatch,
  seedNationRelations,
  stepNationRelations,
} from './nationAgency';
import {
  CHARACTER_DISPATCH_LOGIC,
  planCharacterDispatch,
  seedCharacterBonds,
  stepCharacterBonds,
} from './characterAgency';

/**
 * Advance the living world by one cycle. Deterministic: identical input
 * campaigns (same `seq`) produce deep-equal output.
 */
export function stepLivingWorld(
  campaign: CampaignState,
  deps: LivingWorldDeps
): CampaignState {
  if (!campaign || typeof campaign !== 'object') return campaign;
  const resolver = deps ?? DEFAULT_LIVING_WORLD_DEPS;
  const cycle = Math.max(1, Math.trunc(finite(campaign.cycle, 1)));

  // (1) The container always exists after this call.
  let next = withLivingWorld(campaign, ensureLivingWorld(campaign));

  // (2) Seed the pair ledgers on first sight.
  if (ensureLivingWorld(next).relations.length === 0) next = seedNationRelations(next);
  if (ensureLivingWorld(next).bonds.length === 0) next = seedCharacterBonds(next);

  // (3) Silence expires.
  next = expireDispatches(next, resolver, cycle);

  // (4) The world drifts on its own.
  next = stepNationRelations(next);
  next = stepCharacterBonds(next);

  // (5) + (6) At most one nation and one character dispatch, nation first.
  next = createDispatch(next, resolver, cycle, 'nation');
  next = createDispatch(next, resolver, cycle, 'character');

  // (7) Caps, bookkeeping.
  next = enforceActiveCap(next, resolver, cycle);
  const finalState = ensureLivingWorld(next);
  return withLivingWorld(next, {
    ...finalState,
    dispatches: finalState.dispatches.slice(0, WORLD_LIMITS.maxActive),
    history: finalState.history.slice(0, WORLD_LIMITS.maxHistory),
    relations: finalState.relations.slice(0, WORLD_LIMITS.maxRelations),
    bonds: finalState.bonds.slice(0, WORLD_LIMITS.maxBonds),
    lastStepCycle: cycle,
  });
}

// ---------------------------------------------------------------------------
// Planning
// ---------------------------------------------------------------------------

function createDispatch(
  campaign: CampaignState,
  deps: LivingWorldDeps,
  cycle: number,
  source: 'nation' | 'character'
): CampaignState {
  const state = ensureLivingWorld(campaign);
  const pending = state.dispatches.filter((dispatch) => dispatch.status === 'pending').length;
  if (pending >= WORLD_LIMITS.maxPending) return campaign;
  if (state.dispatches.length >= WORLD_LIMITS.maxActive) return campaign;

  const stage = deps?.stage ?? DEFAULT_LIVING_WORLD_DEPS.stage;
  const seq = Math.max(1, Math.trunc(finite(state.seq, 0)) + 1);
  const dispatch =
    source === 'nation'
      ? planNationDispatch({ campaign, seq, stage })
      : planCharacterDispatch({ campaign, seq, stage });
  if (!dispatch) return campaign;

  let next = withLivingWorld(campaign, {
    ...ensureLivingWorld(campaign),
    seq,
    dispatches: [...ensureLivingWorld(campaign).dispatches, dispatch],
  });
  // A reported war exists immediately: the declaration is materialized through
  // the same single resolver, once, at creation (spec §5.2 N5).
  if (dispatch.kind === 'inter_nation_war') next = applyWarDeclaration(next, dispatch);
  return next;
}

// ---------------------------------------------------------------------------
// Expiry and lapse
// ---------------------------------------------------------------------------

/**
 * Lapse every dispatch whose `expiresCycle` has arrived. The lapse delta is
 * applied exactly once (the dispatch leaves `dispatches`), never a treasury
 * seizure, and the record moves to `history` with `status: 'lapsed'`.
 */
function expireDispatches(
  campaign: CampaignState,
  deps: LivingWorldDeps,
  cycle: number
): CampaignState {
  const state = ensureLivingWorld(campaign);
  const expired = state.dispatches
    .filter((dispatch) => dispatch.expiresCycle <= cycle)
    .sort((a, b) => a.seq - b.seq || a.id.localeCompare(b.id));
  if (expired.length === 0) return campaign;
  let next = campaign;
  for (const dispatch of expired) next = lapseDispatch(next, dispatch, cycle, deps);
  return next;
}

/** Move one dispatch to history as `lapsed`, applying its lapse delta once. */
function lapseDispatch(
  campaign: CampaignState,
  dispatch: WorldDispatch,
  cycle: number,
  deps: LivingWorldDeps
): CampaignState {
  const delta = lapseEffectsFor(dispatch);
  let next = delta
    ? applyWorldEffects(campaign, delta, deps, lapseNote(dispatch))
    : campaign;
  const state = ensureLivingWorld(next);
  if (!state.dispatches.some((entry) => entry.id === dispatch.id)) return next;
  const lapsed: WorldDispatch = {
    ...dispatch,
    status: 'lapsed',
    resolvedCycle: cycle,
    consequenceNote: lapseNote(dispatch),
  };
  return withLivingWorld(next, {
    ...state,
    dispatches: state.dispatches.filter((entry) => entry.id !== dispatch.id),
    history: [lapsed, ...state.history].slice(0, WORLD_LIMITS.maxHistory),
  });
}

/** Keep the live list at 8: the oldest lapses into history with its delta. */
function enforceActiveCap(
  campaign: CampaignState,
  deps: LivingWorldDeps,
  cycle: number
): CampaignState {
  let next = campaign;
  let state = ensureLivingWorld(next);
  let guard = 0;
  while (state.dispatches.length > WORLD_LIMITS.maxActive && guard < WORLD_LIMITS.maxActive) {
    guard += 1;
    const oldest = [...state.dispatches].sort(
      (a, b) => a.cycle - b.cycle || a.seq - b.seq || a.id.localeCompare(b.id)
    )[0];
    if (!oldest) break;
    next = lapseDispatch(next, oldest, cycle, deps);
    state = ensureLivingWorld(next);
  }
  return next;
}

/** Bind a lapse template to the dispatch's own actors (ids are blank in the templates). */
function lapseEffectsFor(dispatch: WorldDispatch): WorldEffectDelta | null {
  switch (dispatch.kind) {
    case 'tribute_demand':
    case 'border_raid': {
      const logic = NATION_DISPATCH_LOGIC[dispatch.kind];
      return {
        ...logic,
        relation: {
          ...logic.relation,
          aId: dispatch.payload.nationId,
          bId: WORLD_PLAYER_ACTOR_ID,
        },
      } as WorldEffectDelta;
    }
    case 'alliance_offer': {
      const logic = NATION_DISPATCH_LOGIC.alliance_offer;
      return {
        ...logic,
        relation: {
          ...logic.relation,
          aId: dispatch.payload.nationId,
          bId: WORLD_PLAYER_ACTOR_ID,
        },
      } as WorldEffectDelta;
    }
    case 'inter_nation_war': {
      const logic = NATION_DISPATCH_LOGIC.inter_nation_war;
      return {
        ...logic,
        relation: {
          ...logic.relation,
          aId: dispatch.payload.aggressorId,
          bId: dispatch.payload.defenderId,
        },
      } as WorldEffectDelta;
    }
    case 'npc_petition': {
      const logic = CHARACTER_DISPATCH_LOGIC.npc_petition;
      return {
        ...logic,
        agent: { ...logic.agent, agentId: dispatch.payload.agentId },
      } as WorldEffectDelta;
    }
    case 'npc_scandal': {
      const logic = CHARACTER_DISPATCH_LOGIC.npc_scandal;
      const [actorTemplate, targetTemplate] = logic.agents ?? [];
      const agents = [
        {
          ...(actorTemplate ?? { agentId: '', loyalty: -2 }),
          agentId: dispatch.payload.agentId,
        },
      ];
      const targetId = dispatch.payload.targetId;
      if (targetId) {
        agents.push({
          ...(targetTemplate ?? { agentId: '', loyalty: -2 }),
          agentId: targetId,
        });
      }
      return { ...logic, agents } as WorldEffectDelta;
    }
    case 'npc_rivalry': {
      const logic = CHARACTER_DISPATCH_LOGIC.npc_rivalry;
      return {
        ...logic,
        agent: { ...logic.agent, agentId: dispatch.payload.aId },
        bond: {
          aId: dispatch.payload.aId,
          bId: dispatch.payload.bId,
          delta: logic.bond?.delta ?? -8,
        },
      } as WorldEffectDelta;
    }
    case 'arena_challenge':
      return CHARACTER_DISPATCH_LOGIC.arena_challenge;
    case 'envoy_letter':
      return {
        relation: {
          aId: dispatch.payload.nationId,
          bId: WORLD_PLAYER_ACTOR_ID,
          delta: -3,
        },
      } as WorldEffectDelta;
    case 'favor_called':
      // Silence costs goodwill, never the favour and never the treasury.
      return {
        agent: { agentId: dispatch.payload.agentId, affinity: -8, loyalty: -4 },
      } as WorldEffectDelta;
    default:
      return null;
  }
}

function lapseNote(dispatch: WorldDispatch): string {
  switch (dispatch.kind) {
    case 'tribute_demand':
      return `The silence of the throne is taken as refusal. ${dispatch.actorName} begins to count its legions.`;
    case 'border_raid':
      return `The raid goes unanswered. ${dispatch.actorName} learns that the border is cheap.`;
    case 'inter_nation_war':
      return `Atlantis stays silent while ${dispatch.actorName} and its neighbour burn. The court notices.`;
    case 'alliance_offer':
      return `The offer of ${dispatch.actorName} is left to cool on the marble. Its court takes the silence as a refusal.`;
    case 'npc_petition':
      return `${dispatch.actorName} is left waiting in the anteroom of the throne. The petition is forgotten.`;
    case 'npc_scandal':
      return `The scandal around ${dispatch.actorName} is left to rot. Both houses remember that the throne said nothing.`;
    case 'npc_rivalry':
      return `The feud between ${dispatch.actorName} and its rival is left to fester.`;
    case 'arena_challenge':
      return `The challenge of ${dispatch.actorName} goes unanswered. The crowd seethes, and the throne looks afraid.`;
    case 'envoy_letter':
      return `The letter from ${dispatch.actorName} is left to yellow on the marble. Its court takes the silence as a snub.`;
    case 'favor_called':
      return `${dispatch.actorName} calls in the favour and is met with silence. The debt is remembered, and so is the slight.`;
    default:
      return 'The dispatch lapses unanswered.';
  }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

function withLivingWorld(
  campaign: CampaignState,
  livingWorld: CampaignState['livingWorld']
): CampaignState {
  return { ...campaign, livingWorld };
}

function finite(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}
