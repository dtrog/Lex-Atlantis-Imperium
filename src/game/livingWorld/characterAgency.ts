/**
 * Character agency — the four verbs a named citizen may initiate toward the
 * throne (spec §2.1 W3, §5.2, Wave 2 §3):
 *
 * - **C1 `npc_petition`** — a named citizen asks for a stipend, patronage,
 *   mercy or a denunciation; the ask is drawn from their disposition archetype.
 * - **C3 `npc_scandal`** — an ambitious or cruel citizen brings a rival's
 *   shame to the throne; the throne may expose, blackmail or suppress it.
 * - **C2 `npc_rivalry`** — two named citizens hate each other; the throne may
 *   back a side, mediate, or expose the feud. The bond persists.
 * - **C6 `arena_challenge`** — a champion calls the throne (or its heir/spouse)
 *   onto the sand; accepting returns exactly one launch intent.
 *
 * Deterministic throughout; effects are declarative.
 */
import {
  WORLD_PLAYER_ACTOR_ID,
  type ArenaCategory,
  type AutonomousAgent,
  type CampaignState,
  type CharacterBond,
  type CitizenPetitionPayload,
  type ProgressionStage,
  type RivalryPayload,
  type WorldDispatch,
  type WorldDispatchBase,
  type WorldEffectDelta,
  type WorldParticipant,
  type WorldResponse,
} from '../types';
import { archetypeForAgent } from '../npcDisposition';
import {
  ensureLivingWorld,
  hashString32,
  pickFromPool,
  poolIndex,
  withExtraEffects,
  worldDispatchId,
  worldDispatchSeed,
  worldPairKey,
  WORLD_LIMITS,
  worldStageAtLeast,
} from './model';

const PLAYER_NAME = 'The Imperium';
const PLAYER_ACTOR_ID = WORLD_PLAYER_ACTOR_ID;
const COURT = 'the court';

type PetitionKind = CitizenPetitionPayload['petitionKind'];
type RivalryAsk = RivalryPayload['ask'];
type ArenaTarget = 'player' | 'heir' | 'spouse';
type ArenaStakes = 'crowd_favour' | 'purse' | 'honour';

const PETITION_TITLES: Record<PetitionKind, string[]> = {
  stipend: ['A Petition for Bread', '{actor} Asks a Stipend', 'The Empty Purse of {actor}'],
  patronage: ['{actor} Seeks a Patron', 'A Place at the Table', 'The Ambition of {actor}'],
  mercy: ['{actor} Pleads for Mercy', 'A Petition for a Prisoner', 'The Mercy of the Throne'],
  denounce: ['{actor} Denounces a Rival', 'A Name Offered in Evidence', 'The Accusation of {actor}'],
};

const PETITION_ASKS: Record<PetitionKind, string[]> = {
  stipend: [
    '{actor} kneels with an empty ledger: a stipend of {amount} DA would keep their household fed and their name useful.',
    '{actor} asks the throne for {amount} DA — not charity, they insist, but an investment in a loyal clerk.',
  ],
  patronage: [
    '{actor} asks to be taken under the throne\'s patronage, with a stipend of {amount} DA and a place in the queue of the ambitious.',
    '{actor} wants a patron. The throne is the only patron worth having, and {amount} DA is the going rate for one.',
  ],
  mercy: [
    '{actor} begs mercy for {target} and offers {amount} DA of their own purse toward the prisoner\'s keep.',
    '{actor} kneels for {target}. The petition costs the throne {amount} DA in upkeep and a little of its reputation.',
  ],
  denounce: [
    '{actor} lays evidence against {target} and asks the throne to act — and to remember who brought the name.',
    '{actor} denounces {target} in open court, and hopes the throne will spend {amount} DA making the charge stick.',
  ],
};

const PETITION_REPLIES: Record<PetitionKind, { grant: string; refuse: string; exploit: string }> = {
  stipend: {
    grant: 'The stipend is paid. {actor} weeps openly and means it.',
    refuse: '{actor} bows, and the bow is a little too short.',
    exploit: 'The throne grants nothing and takes the petition for later use. {actor} understands the game.',
  },
  patronage: {
    grant: '{actor} is taken under the throne\'s wing. The court notices who has been noticed.',
    refuse: '{actor} is dismissed. Somewhere a door closes very quietly.',
    exploit: 'The petition is filed where such things are filed. {actor} leaves with a debt and no patron.',
  },
  mercy: {
    grant: 'The prisoner is spared. {actor} calls the throne merciful in every room they enter.',
    refuse: 'The mercy is refused. {actor} leaves the audience hall without bowing.',
    exploit: 'The throne keeps the prisoner and the petition both. {actor} is left with nothing to show.',
  },
  denounce: {
    grant: 'The denunciation is taken seriously. {target} is disgraced; {actor} is rewarded with attention.',
    refuse: 'The accusation is dismissed as malice. {actor} is watched more closely from now on.',
    exploit: 'The throne takes the evidence and gives {actor} nothing in return. The lesson is deliberate.',
  },
};

const RIVALRY_TITLES = [
  'A Feud in the Court',
  '{actor} Accuses {target}',
  'Two Names, One Insult',
];
const RIVALRY_BODIES = [
  '{actor} and {target} have hated each other for years. Today {actor} brings the feud to the throne and asks for the ask: to have {target} {ask}.',
  'The bad blood between {actor} and {target} has reached the audience hall. {actor} wants the throne to {ask} {target}.',
  'A duel of whispers: {actor} petitions against {target}, and offers the throne the pleasure of choosing a side.',
];
const RIVALRY_ASKS: Record<RivalryAsk, string> = {
  demote: 'demoted from office',
  expose: 'exposed in public',
  sabotage_mission: 'stripped of their mission',
};
const RIVALRY_REPLIES = {
  backA: 'The throne backs {actor}. {target} is diminished in public, and the bond between them is poisoned further.',
  backB: 'The throne backs {target}. {actor} is diminished in public, and learns exactly who the throne prefers.',
  mediate: 'The throne orders both to kiss the ring and make peace. The feud cools by decree — for now.',
  expose: 'The feud is thrown open to the court. The mob laughs; both houses lose a little standing.',
};

const CHALLENGE_TITLES = [
  'A Challenge in the Amphitheatrum',
  '{actor} Calls for the Sand',
  'The Mob Wants a Champion',
];
const CHALLENGE_BODIES = [
  '{actor} stands in the sand and calls for {target} to answer under the raptor\'s eye. The mob is already chanting.',
  'A {category} is announced, and {actor} names {target} as the opponent. The seats are filling.',
  '{actor} has trained all season for this. The challenge is for {stakes}, and it is addressed to {target}.',
];
const CHALLENGE_REPLIES = {
  accept: '{actor} accepts the throne\'s terms. The bout is set: {category}.',
  appoint: 'A champion is appointed in the sovereign\'s place. The mob is unimpressed, but the purse is safe.',
  refuse: 'The challenge is refused. The crowd\'s ardour cools, and the court calls it caution.',
};
const CATEGORY_LABELS: Record<ArenaCategory, string> = {
  beast_venatio: 'Beast Hunt',
  hybrid_spectacle: 'Hybrid Spectacle',
  child_ludus: 'Child Ludus',
  spouse_arena: 'Spouse Arena',
  slave_ludus: 'Slave Ludus',
  monstrum_match: 'Monstrum Match',
  pram_spectacle: 'Pram Spectacle',
  poultry_spectacle: 'Poultry Spectacle',
  ludi_asyli: 'Ludi Asyli',
  captivi_arena: 'Captivi Arena',
  unterkind_practice: 'Unterkind Practice',
  cruelty_match: 'Cruelty Match',
};
const CHALLENGE_STAKES: Record<ArenaStakes, string> = {
  crowd_favour: 'the crowd\'s favour',
  purse: 'a full purse',
  honour: 'honour alone',
};
const CHALLENGE_TARGETS: Record<ArenaTarget, string> = {
  player: 'the sovereign',
  heir: 'the heir',
  spouse: 'the consort',
};

const SCANDAL_TITLES = [
  'A Scandal in the Court',
  '{actor} Brings a Name to the Throne',
  'Whispers Against {target}',
];
const SCANDAL_BODIES = [
  '{actor} lays a dossier before the throne. {target} has been seen where no honest clerk should be, and the story would sell well in the forum.',
  '{actor} speaks quietly of {target}\'s private arrangements — coin, bodies, or both — and asks what the throne intends to do with the knowledge.',
  'A sealed packet from {actor}: {target}\'s shame, documented. The court puts its severity at {amount}.',
];
const SCANDAL_REPLIES = {
  expose:
    'The scandal is read aloud in the forum. {target} is ruined in public, and the throne is praised for its severity.',
  blackmail:
    'The throne keeps the packet and sends a quiet bill to {target}. The coin arrives. The knowledge stays.',
  suppress:
    'The packet is burned. {target} learns who saved them, and the court learns that shame can be bought.',
};
/** "A citizen with ambition/cruelty leans into a rival's scandal" (Wave 2 §3). */
const SCANDAL_AMBITION_FLOOR = 60;
const SCANDAL_CRUELTY_FLOOR = 60;
/** The target must be genuinely vulnerable, or there is nothing to expose. */
const SCANDAL_TARGET_AFFINITY_CEILING = 30;
const SCANDAL_TARGET_LOYALTY_CEILING = 60;

export interface PlanCharacterDispatchArgs {
  campaign: CampaignState;
  /** The sequence number the dispatch will be created with. */
  seq: number;
  stage: ProgressionStage;
}

/**
 * The C1 → C3 → C2 → C6 ladder: the first eligible character action wins, at
 * most one per call. Citizens may petition or bring a scandal from `citizen`;
 * an arena challenge needs `magistrate` (spec §5.2, §13.2 #9).
 */
export function planCharacterDispatch(
  args: PlanCharacterDispatchArgs
): WorldDispatch | null {
  const campaign = args?.campaign;
  const stage = args?.stage;
  if (!campaign || typeof stage !== 'string') return null;
  if (!worldStageAtLeast(stage, 'citizen')) return null;
  const cycle = cycleOf(campaign);
  const seq = Math.max(1, Math.trunc(finite(args.seq, 1)));
  return (
    planFavorCalled(campaign, cycle, seq) ??
    planCitizenPetition(campaign, cycle, seq) ??
    planCourtScandal(campaign, cycle, seq) ??
    planRivalry(campaign, cycle, seq) ??
    planArenaChallenge(campaign, cycle, seq, stage)
  );
}

// ---------------------------------------------------------------------------
// Bond seeding
// ---------------------------------------------------------------------------

/**
 * Seed three hostile bonds between named citizens so the feud layer has
 * substrate from the first cycle (idempotent, deterministic).
 */
export function seedCharacterBonds(campaign: CampaignState): CampaignState {
  const agents = agentList(campaign);
  if (agents.length < 2) return campaign;
  const state = ensureLivingWorld(campaign);
  const known = new Set(state.bonds.map((bond) => bond.pairKey));
  const sorted = [...agents].sort((a, b) => a.id.localeCompare(b.id));
  const lowHash = [...agents]
    .sort((a, b) => hashString32(a.id) - hashString32(b.id) || a.id.localeCompare(b.id))
    .slice(0, 3);
  const created: CharacterBond[] = [];
  for (let index = 0; index < lowHash.length; index += 1) {
    const a = lowHash[index];
    if (!a) continue;
    let b = sorted[(index + 3) % sorted.length];
    if (b && b.id === a.id) b = sorted[(index + 4) % sorted.length];
    if (!b || b.id === a.id) continue;
    const pairKey = worldPairKey(a.id, b.id);
    if (known.has(pairKey)) continue;
    known.add(pairKey);
    created.push({
      pairKey,
      value: -25 - (hashString32(pairKey) % 30),
      lastCycle: 0,
    });
    if (created.length >= WORLD_LIMITS.maxBonds) break;
  }
  if (created.length === 0) return campaign;
  return {
    ...campaign,
    livingWorld: {
      ...state,
      bonds: [...state.bonds, ...created].slice(0, WORLD_LIMITS.maxBonds),
    },
  };
}

// ---------------------------------------------------------------------------
// C1 — npc_petition
// ---------------------------------------------------------------------------

function planCitizenPetition(
  campaign: CampaignState,
  cycle: number,
  seq: number
): WorldDispatch | null {
  const agents = agentList(campaign).sort((a, b) => a.id.localeCompare(b.id));
  const pool = agents.filter((agent) => !petitionBlocked(campaign, agent.id, cycle));
  if (pool.length === 0) return null;

  const poolSeed = worldDispatchSeed('npc_petition', cycle, seq, pool.map((a) => a.id).join(','));
  const agent = pool[poolIndex(poolSeed, pool.length)];
  if (!agent) return null;
  const seed = worldDispatchSeed('npc_petition', cycle, seq, agent.id);
  const archetype = archetypeForAgent(agent);
  const petitionKind = petitionKindFor(archetype.id);
  const amountDinarii = clamp(40 + finite(agent.loyalty, 0), 60, 140);
  const target = petitionTarget(campaign, agents, agent, petitionKind, seed);
  const targetRef =
    petitionKind === 'denounce'
      ? target.name || 'an unnamed rival'
      : target.id
        ? `the prisoner ${target.name}`
        : 'a prisoner of the throne';
  const slots = {
    actor: agent.name,
    target: targetRef,
    amount: String(amountDinarii),
    ask: '',
    category: '',
    stakes: '',
  };

  const responses: WorldResponse[] = [
    {
      id: 'grant',
      label: `Grant ${amountDinarii} DA`,
      hint: `Costs ${amountDinarii} DA · affinity +18 · loyalty +10 · ethical score +4`,
      requiresDinarii: amountDinarii,
      effects: {
        agent: { agentId: agent.id, loyalty: 10, affinity: 18 },
        player: { ethicalScore: 4 },
      },
      outcomeText: format(PETITION_REPLIES[petitionKind].grant, slots),
    },
    {
      id: 'refuse',
      label: 'Refuse the petition',
      hint: 'Free · affinity −12 · loyalty −8 · psyche −3',
      requiresDinarii: 0,
      effects: {
        agent: { agentId: agent.id, affinity: -12, loyalty: -8, psyche: -3 },
      },
      outcomeText: format(PETITION_REPLIES[petitionKind].refuse, slots),
    },
    {
      id: 'exploit',
      label: 'Exploit the petitioner',
      hint: 'Free · dominance +2 · shadow +4 · affinity −20',
      requiresDinarii: 0,
      effects: {
        agent: { agentId: agent.id, affinity: -20 },
        player: { dominance: 2, shadow: 4 },
      },
      outcomeText: format(PETITION_REPLIES[petitionKind].exploit, slots),
    },
  ];

  return buildDispatch({
    kind: 'npc_petition',
    cycle,
    seq,
    seed,
    source: 'character',
    actorId: agent.id,
    actorName: agent.name,
    title: format(
      pickFromPool(PETITION_TITLES[petitionKind], seed, PETITION_TITLES[petitionKind][0]),
      slots
    ),
    body: format(
      pickFromPool(PETITION_ASKS[petitionKind], seed >>> 3, PETITION_ASKS[petitionKind][0]),
      slots
    ),
    participants: agentParticipants(agent, petitionKind === 'denounce' ? target : null),
    responses,
    payload: {
      agentId: agent.id,
      petitionKind,
      amountDinarii,
      targetId: target.id,
    },
    linkedRouteIds: [],
  });
}

// ---------------------------------------------------------------------------
// C8 — favor_called: the favour comes due
// ---------------------------------------------------------------------------

/**
 * A citizen who once did the throne a service calls it in: a stipend from the
 * treasury or a prisoner's release. Only agents with `owedFavors > 0` can call;
 * every honoured or bought-out answer spends exactly one favour (`favors: -1`),
 * a refusal leaves the favour standing and costs only goodwill. A citizen
 * cannot call a favour again for three cycles after it is answered.
 */
function favorCalledBlocked(campaign: CampaignState, agentId: string, cycle: number): boolean {
  const state = ensureLivingWorld(campaign);
  const pending = state.dispatches.some(
    (dispatch) =>
      dispatch.kind === 'favor_called' &&
      dispatch.status === 'pending' &&
      dispatch.payload.agentId === agentId
  );
  if (pending) return true;
  return state.history.some(
    (dispatch) =>
      dispatch.kind === 'favor_called' &&
      dispatch.payload.agentId === agentId &&
      (dispatch.resolvedCycle ?? dispatch.cycle) > cycle - 3
  );
}

function planFavorCalled(
  campaign: CampaignState,
  cycle: number,
  seq: number
): WorldDispatch | null {
  const agents = agentList(campaign).sort((a, b) => a.id.localeCompare(b.id));
  const pool = agents.filter(
    (agent) =>
      finite(agent.relationship?.owedFavors, 0) > 0 &&
      !favorCalledBlocked(campaign, agent.id, cycle)
  );
  if (pool.length === 0) return null;
  const poolSeed = worldDispatchSeed('favor_called', cycle, seq, pool.map((a) => a.id).join(','));
  const agent = pool[poolIndex(poolSeed, pool.length)];
  if (!agent) return null;
  const seed = worldDispatchSeed('favor_called', cycle, seq, agent.id);

  const prisoners = Array.isArray(campaign.prisoners) ? campaign.prisoners : [];
  const wantsRelease = prisoners.length > 0 && (seed & 1) === 0;
  const prisoner = wantsRelease ? prisoners[poolIndex(seed >>> 5, prisoners.length)] : undefined;
  const prisonerId = wantsRelease && typeof prisoner?.id === 'string' && prisoner.id ? prisoner.id : null;
  const prisonerName =
    prisonerId && typeof (prisoner as { name?: unknown })?.name === 'string'
      ? String((prisoner as { name?: unknown }).name)
      : prisonerId ?? '';
  const favorKind: 'stipend' | 'release_prisoner' = prisonerId ? 'release_prisoner' : 'stipend';
  const amountDinarii = clamp(40 + Math.round(finite(agent.loyalty, 0)), 60, 140);
  const targetRef = prisonerId ? prisonerName || 'a prisoner of the throne' : '';

  const responses: WorldResponse[] = [];
  if (favorKind === 'release_prisoner') {
    const releaseEffects: WorldEffectDelta = {
      agent: { agentId: agent.id, favors: -1, affinity: 15, loyalty: 8 },
      player: { ethicalScore: 3 },
      commands: [{ kind: 'release_prisoner', prisonerId: prisonerId as string }],
    };
    responses.push({
      id: 'honour',
      label: `Honour the favour · release ${targetRef}`,
      hint: 'Free · favour −1 · affinity +15 · loyalty +8 · ethical score +3',
      requiresDinarii: 0,
      effects: releaseEffects,
      outcomeText: `The gates open for ${targetRef}. ${agent.name} bows: "The debt is squared."`,
    });
  } else {
    responses.push({
      id: 'honour',
      label: `Honour the favour · pay ${amountDinarii} DA`,
      hint: `Costs ${amountDinarii} DA · favour −1 · affinity +15 · loyalty +8`,
      requiresDinarii: amountDinarii,
      effects: { agent: { agentId: agent.id, favors: -1, affinity: 15, loyalty: 8 } },
      outcomeText: `${agent.name} takes the ${amountDinarii} DA with a bow. "The debt is squared."`,
    });
  }
  responses.push({
    id: 'buy_out',
    label: `Buy out the favour · ${amountDinarii} DA`,
    hint: `Costs ${amountDinarii} DA · favour −1 · affinity +4 · shadow +2`,
    requiresDinarii: amountDinarii,
    effects: {
      agent: { agentId: agent.id, favors: -1, affinity: 4 },
      player: { shadow: 2 },
    },
    outcomeText: `Coins change hands. ${agent.name} takes the ${amountDinarii} DA and says no more of the old debt.`,
  });
  responses.push({
    id: 'refuse',
    label: 'Refuse the favour',
    hint: 'Free · favour stays · affinity −10 · loyalty −5',
    requiresDinarii: 0,
    effects: { agent: { agentId: agent.id, affinity: -10, loyalty: -5 } },
    outcomeText: `${agent.name} hears the refusal in silence. "Then I will remember the throne's answer."`,
  });

  const title =
    favorKind === 'release_prisoner'
      ? `${agent.name} calls in a favour · release ${targetRef}`
      : `${agent.name} calls in a favour`;
  const body =
    favorKind === 'release_prisoner'
      ? `${agent.name} remembers the service the throne owes. "${targetRef} has languished long enough — release them, and the debt is squared."`
      : `${agent.name} remembers the service the throne owes. "I ask a stipend of ${amountDinarii} DA — a small return on a large loyalty."`;

  return buildDispatch({
    kind: 'favor_called',
    cycle,
    seq,
    seed,
    source: 'character',
    actorId: agent.id,
    actorName: agent.name,
    title,
    body,
    participants: [{ kind: 'agent', id: agent.id, name: agent.name, role: 'actor' }],
    responses,
    payload: {
      agentId: agent.id,
      favorKind,
      amountDinarii,
      targetId: prisonerId,
    },
    linkedRouteIds: [],
  });
}

function petitionKindFor(archetypeId: string): PetitionKind {
  switch (archetypeId) {
    case 'sycophant':
      return 'stipend';
    case 'reformist':
    case 'clerk':
      return 'patronage';
    case 'denouncer':
      return 'denounce';
    case 'grieving_parent':
      return 'mercy';
    default:
      return 'stipend';
  }
}

interface PetitionTarget {
  id: string | null;
  name: string;
}

function petitionTarget(
  campaign: CampaignState,
  agents: AutonomousAgent[],
  agent: AutonomousAgent,
  kind: PetitionKind,
  seed: number
): PetitionTarget {
  if (kind === 'mercy') {
    const prisoners = Array.isArray(campaign.prisoners) ? campaign.prisoners : [];
    const prisoner = prisoners[0];
    if (prisoner?.id) {
      const name =
        typeof (prisoner as { name?: unknown }).name === 'string'
          ? String((prisoner as { name?: unknown }).name)
          : prisoner.id;
      return { id: prisoner.id, name };
    }
    return { id: null, name: '' };
  }
  if (kind === 'denounce') {
    const others = agents.filter((entry) => entry.id !== agent.id);
    if (others.length === 0) return { id: null, name: '' };
    const rival = others[poolIndex(seed >>> 7, others.length)];
    return rival ? { id: rival.id, name: rival.name } : { id: null, name: '' };
  }
  return { id: null, name: '' };
}

// ---------------------------------------------------------------------------
// C3 — npc_scandal
// ---------------------------------------------------------------------------

/** One ordered (accuser, subject) pair, chosen deterministically. */
interface ScandalPair {
  actor: AutonomousAgent;
  target: AutonomousAgent;
}

/**
 * An ambitious or cruel citizen brings a rival's scandal to the throne (Wave 2
 * §3). Two distinct living agents are picked deterministically — the actor
 * must lean ambitious/cruel (`npcDisposition`), the target must be genuinely
 * vulnerable (low affinity or shaky loyalty), and the pair must not already be
 * current. `severity` is `20–60` from the pair's own seed.
 *
 * A pending scandal silences the planner (one story at a time), mirroring the
 * petition cooldown. The response deltas are documented in the dispatch hints.
 */
function planCourtScandal(campaign: CampaignState, cycle: number, seq: number): WorldDispatch | null {
  const agents = agentList(campaign).sort((a, b) => a.id.localeCompare(b.id));
  if (agents.length < 2) return null;
  if (pendingScandal(campaign)) return null;

  const actors = agents.filter((agent) => leansTowardScandal(agent));
  const pairs: ScandalPair[] = [];
  for (const actor of actors) {
    for (const target of agents) {
      if (target.id === actor.id) continue;
      if (!isScandalTarget(target)) continue;
      if (scandalPairBlocked(campaign, actor.id, target.id, cycle)) continue;
      pairs.push({ actor, target });
    }
  }
  if (pairs.length === 0) return null;

  const poolSeed = worldDispatchSeed(
    'npc_scandal',
    cycle,
    seq,
    pairs.map((pair) => `${pair.actor.id}|${pair.target.id}`).join(',')
  );
  const choice = pairs[poolIndex(poolSeed, pairs.length)];
  if (!choice) return null;
  const { actor, target } = choice;
  const seed = worldDispatchSeed('npc_scandal', cycle, seq, `${actor.id}|${target.id}`);
  const severity = 20 + (seed % 41);
  const slots = {
    actor: actor.name,
    target: target.name,
    amount: String(severity),
    ask: '',
    category: '',
    stakes: '',
  };

  const responses: WorldResponse[] = [
    {
      id: 'expose',
      label: 'Expose the scandal',
      hint: `Free · opposition +4 · ethical score +2 · ${target.name} loyalty −12 · bond −10`,
      requiresDinarii: 0,
      effects: withExtraEffects(
        {
          player: { oppositionPower: 4, ethicalScore: 2 },
          bond: { aId: actor.id, bId: target.id, delta: -10 },
        },
        { agents: [{ agentId: target.id, loyalty: -12 }] }
      ),
      outcomeText: format(SCANDAL_REPLIES.expose, slots),
    },
    {
      id: 'blackmail',
      label: 'Blackmail the subject',
      hint: 'Free · +80 DA · shadow +4 · imperial suspicion +3 · target loyalty −8',
      requiresDinarii: 0,
      effects: withExtraEffects(
        { player: { dinarii: 80, shadow: 4, imperialSuspicion: 3 } },
        { agents: [{ agentId: target.id, loyalty: -8 }] }
      ),
      outcomeText: format(SCANDAL_REPLIES.blackmail, slots),
    },
    {
      id: 'suppress',
      label: 'Suppress the story',
      hint: 'Free · target loyalty +10 · bond +8 · ethical score −2 · opposition +2',
      requiresDinarii: 0,
      effects: withExtraEffects(
        {
          player: { ethicalScore: -2, oppositionPower: 2 },
          bond: { aId: actor.id, bId: target.id, delta: 8 },
        },
        { agents: [{ agentId: target.id, loyalty: 10 }] }
      ),
      outcomeText: format(SCANDAL_REPLIES.suppress, slots),
    },
  ];

  return buildDispatch({
    kind: 'npc_scandal',
    cycle,
    seq,
    seed,
    source: 'character',
    actorId: actor.id,
    actorName: actor.name,
    title: format(pickFromPool(SCANDAL_TITLES, seed, SCANDAL_TITLES[0] ?? ''), slots),
    body: format(pickFromPool(SCANDAL_BODIES, seed >>> 3, SCANDAL_BODIES[0] ?? ''), slots),
    participants: [
      { kind: 'agent', id: actor.id, name: actor.name, role: 'actor' },
      { kind: 'agent', id: target.id, name: target.name, role: 'target' },
    ],
    responses,
    payload: { agentId: actor.id, targetId: target.id, severity },
    linkedRouteIds: [],
  });
}

/** "ambition/cruelty leans into a scandal" — the acting citizen's disposition. */
function leansTowardScandal(agent: AutonomousAgent): boolean {
  const { disposition } = archetypeForAgent(agent);
  return (
    finite(disposition.ambition, 0) >= SCANDAL_AMBITION_FLOOR ||
    finite(disposition.cruelty, 0) >= SCANDAL_CRUELTY_FLOOR
  );
}

/** A target with high affinity and firm loyalty has no story worth selling. */
function isScandalTarget(agent: AutonomousAgent): boolean {
  return (
    finite(agent.relationship?.affinity, 0) < SCANDAL_TARGET_AFFINITY_CEILING ||
    finite(agent.loyalty, 0) < SCANDAL_TARGET_LOYALTY_CEILING
  );
}

/** One story at a time: a live scandal keeps the rest of the court quiet. */
function pendingScandal(campaign: CampaignState): boolean {
  return ensureLivingWorld(campaign).dispatches.some(
    (dispatch) => dispatch.kind === 'npc_scandal' && dispatch.status === 'pending'
  );
}

/** The same pair does not repeat within three cycles (like a petition). */
function scandalPairBlocked(
  campaign: CampaignState,
  actorId: string,
  targetId: string,
  cycle: number
): boolean {
  const state = ensureLivingWorld(campaign);
  const pairKey = worldPairKey(actorId, targetId);
  const blocked = (dispatch: WorldDispatch): boolean =>
    dispatch.kind === 'npc_scandal' &&
    worldPairKey(dispatch.payload.agentId, dispatch.payload.targetId ?? '') === pairKey &&
    (dispatch.resolvedCycle ?? dispatch.cycle) > cycle - 3;
  return state.dispatches.some(blocked) || state.history.some(blocked);
}

// ---------------------------------------------------------------------------
// C2 — npc_rivalry
// ---------------------------------------------------------------------------

function planRivalry(campaign: CampaignState, cycle: number, seq: number): WorldDispatch | null {
  const seeded = ensureLivingWorld(seedCharacterBonds(campaign));
  const agents = agentList(campaign);
  if (agents.length < 2) return null;
  const byId = new Map(agents.map((agent) => [agent.id, agent]));
  const candidates = seeded.bonds
    .filter((bond) => bond.value <= -20 && !pairIncludesPlayer(bond.pairKey))
    .filter((bond) => {
      const [aId, bId] = bond.pairKey.split('|');
      const a = byId.get(aId);
      const b = byId.get(bId);
      if (!a || !b) return false;
      if (rivalryBlocked(campaign, bond.pairKey, cycle)) return false;
      return (
        finite(a.relationship?.affinity, 0) < 30 ||
        finite(a.loyalty, 0) < 60 ||
        finite(b.relationship?.affinity, 0) < 30 ||
        finite(b.loyalty, 0) < 60
      );
    })
    .sort((a, b) => a.value - b.value || a.pairKey.localeCompare(b.pairKey));
  const bond = candidates[0];
  if (!bond) return null;

  const [aId] = bond.pairKey.split('|');
  const bId = bond.pairKey.split('|')[1];
  const a = byId.get(aId);
  const b = byId.get(bId);
  if (!a || !b) return null;
  const seed = worldDispatchSeed('npc_rivalry', cycle, seq, bond.pairKey);
  const ask = (['demote', 'expose', 'sabotage_mission'] as RivalryAsk[])[seed % 3];
  const slots = {
    actor: a.name,
    target: b.name,
    ask: RIVALRY_ASKS[ask],
    amount: '',
    category: '',
    stakes: '',
  };

  const responses: WorldResponse[] = [
    {
      id: 'back_a',
      label: `Back ${a.name}`,
      hint: `${a.name} loyalty +10 · ${b.name} loyalty −12 · bond −15`,
      requiresDinarii: 0,
      effects: withExtraEffects(
        {
          agent: { agentId: a.id, loyalty: 10, affinity: 8 },
          bond: { aId: a.id, bId: b.id, delta: -15 },
        },
        { agents: [{ agentId: b.id, loyalty: -12, psyche: -4 }] }
      ),
      outcomeText: format(RIVALRY_REPLIES.backA, slots),
    },
    {
      id: 'back_b',
      label: `Back ${b.name}`,
      hint: `${b.name} loyalty +10 · ${a.name} loyalty −12 · bond −15`,
      requiresDinarii: 0,
      effects: withExtraEffects(
        {
          agent: { agentId: b.id, loyalty: 10, affinity: 8 },
          bond: { aId: a.id, bId: b.id, delta: -15 },
        },
        { agents: [{ agentId: a.id, loyalty: -12, psyche: -4 }] }
      ),
      outcomeText: format(RIVALRY_REPLIES.backB, slots),
    },
    {
      id: 'mediate',
      label: 'Order peace between them',
      hint: 'Costs 50 DA · both loyalty +4 · bond +10 · ethical score +3',
      requiresDinarii: 50,
      effects: withExtraEffects(
        {
          bond: { aId: a.id, bId: b.id, delta: 10 },
          player: { ethicalScore: 3 },
        },
        { agents: [{ agentId: a.id, loyalty: 4 }, { agentId: b.id, loyalty: 4 }] }
      ),
      outcomeText: format(RIVALRY_REPLIES.mediate, slots),
    },
    {
      id: 'expose',
      label: 'Expose the feud to the court',
      hint: 'Free · shadow +4 · both loyalty −3 · bond −5',
      requiresDinarii: 0,
      effects: withExtraEffects(
        {
          bond: { aId: a.id, bId: b.id, delta: -5 },
          player: { shadow: 4 },
        },
        { agents: [{ agentId: a.id, loyalty: -3 }, { agentId: b.id, loyalty: -3 }] }
      ),
      outcomeText: format(RIVALRY_REPLIES.expose, slots),
    },
  ];

  return buildDispatch({
    kind: 'npc_rivalry',
    cycle,
    seq,
    seed,
    source: 'character',
    actorId: a.id,
    actorName: a.name,
    title: format(pickFromPool(RIVALRY_TITLES, seed, RIVALRY_TITLES[0]), slots),
    body: format(pickFromPool(RIVALRY_BODIES, seed >>> 3, RIVALRY_BODIES[0]), slots),
    participants: [
      { kind: 'agent', id: a.id, name: a.name, role: 'actor' },
      { kind: 'agent', id: b.id, name: b.name, role: 'target' },
    ],
    responses,
    payload: { aId: a.id, bId: b.id, ask },
    linkedRouteIds: [],
  });
}

// ---------------------------------------------------------------------------
// C6 — arena_challenge
// ---------------------------------------------------------------------------

function planArenaChallenge(
  campaign: CampaignState,
  cycle: number,
  seq: number,
  stage: ProgressionStage
): WorldDispatch | null {
  if (!worldStageAtLeast(stage, 'magistrate')) return null;
  const fervor = finite(campaign.arenaRecord?.crowdFervor, 0);
  const streak = finite(campaign.arenaRecord?.streak, 0);
  if (!(fervor >= 40 || streak >= 2)) return null;
  if (arenaChallengeCoolingDown(campaign, cycle)) return null;

  const agents = agentList(campaign);
  const champion = pickChampion(agents);
  const actorKey = champion?.id ?? COURT;
  const seed = worldDispatchSeed('arena_challenge', cycle, seq, actorKey);
  const categories: ArenaCategory[] = [
    'beast_venatio',
    'slave_ludus',
    'child_ludus',
    'spouse_arena',
  ];
  const category = categories[seed % categories.length];
  const target: ArenaTarget =
    category === 'beast_venatio' || category === 'slave_ludus'
      ? 'player'
      : category === 'child_ludus'
        ? 'heir'
        : 'spouse';
  const stakes = (['crowd_favour', 'purse', 'honour'] as ArenaStakes[])[seed % 3];
  const challengerName = champion?.name ?? 'A Champion of the Sand';
  const id = worldDispatchId(cycle, seq, 'arena_challenge');
  const slots = {
    actor: challengerName,
    target: CHALLENGE_TARGETS[target],
    ask: '',
    amount: '',
    category: CATEGORY_LABELS[category],
    stakes: CHALLENGE_STAKES[stakes],
  };

  const responses: WorldResponse[] = [
    {
      id: 'accept',
      label: 'Enter the sand',
      hint: 'Free · opens a real bout · the crowd\'s answer is settled on the sand',
      requiresDinarii: 0,
      effects: { commands: [{ kind: 'launch_arena_bout', challengeId: id, category }] },
      outcomeText: format(CHALLENGE_REPLIES.accept, slots),
    },
    {
      id: 'appoint_champion',
      label: 'Appoint a champion in your place',
      hint: 'Costs 80 DA · crowd fervor −5 · dominance +1 · +60 DA purse',
      requiresDinarii: 80,
      effects: {
        arena: { crowdFervor: -5 },
        player: { dominance: 1, dinarii: 60 },
      },
      outcomeText: format(CHALLENGE_REPLIES.appoint, slots),
    },
    {
      id: 'refuse',
      label: 'Refuse the challenge',
      hint: 'Free · crowd fervor −10 · imperial suspicion +4 · dominance −2',
      requiresDinarii: 0,
      effects: {
        arena: { crowdFervor: -10 },
        player: { imperialSuspicion: 4, dominance: -2 },
      },
      outcomeText: format(CHALLENGE_REPLIES.refuse, slots),
    },
  ];

  return buildDispatch({
    kind: 'arena_challenge',
    cycle,
    seq,
    seed,
    source: 'character',
    actorId: champion?.id ?? PLAYER_ACTOR_ID,
    actorName: challengerName,
    title: format(pickFromPool(CHALLENGE_TITLES, seed, CHALLENGE_TITLES[0]), slots),
    body: format(pickFromPool(CHALLENGE_BODIES, seed >>> 3, CHALLENGE_BODIES[0]), slots),
    participants: champion
      ? [
          { kind: 'agent', id: champion.id, name: champion.name, role: 'actor' },
          { kind: 'nation', id: PLAYER_ACTOR_ID, name: PLAYER_NAME, role: 'target' },
        ]
      : [{ kind: 'nation', id: PLAYER_ACTOR_ID, name: PLAYER_NAME, role: 'target' }],
    responses,
    payload: {
      challengerAgentId: champion?.id ?? null,
      challengerName,
      target,
      stakes,
      category,
    },
    linkedRouteIds: [],
  });
}

/** Highest `combatXp` champion, else the lowest-hash agent, else nobody. */
function pickChampion(agents: AutonomousAgent[]): AutonomousAgent | null {
  if (agents.length === 0) return null;
  const ranked = [...agents].sort(
    (a, b) =>
      finite(b.combatXp, 0) - finite(a.combatXp, 0) ||
      finite(b.combatLevel, 0) - finite(a.combatLevel, 0) ||
      a.id.localeCompare(b.id)
  );
  if (finite(ranked[0]?.combatXp, 0) > 0) return ranked[0] ?? null;
  return (
    [...agents].sort(
      (a, b) => hashString32(a.id) - hashString32(b.id) || a.id.localeCompare(b.id)
    )[0] ?? null
  );
}

function arenaChallengeCoolingDown(campaign: CampaignState, cycle: number): boolean {
  return ensureLivingWorld(campaign).history.some(
    (dispatch) =>
      dispatch.kind === 'arena_challenge' &&
      (dispatch.resolvedCycle ?? dispatch.cycle) > cycle - 4
  );
}

// ---------------------------------------------------------------------------
// The drift step
// ---------------------------------------------------------------------------

/** Soften entrenched bonds toward the middle every third cycle. Pure. */
export function stepCharacterBonds(campaign: CampaignState): CampaignState {
  const state = ensureLivingWorld(campaign);
  const cycle = cycleOf(campaign);
  if (cycle % 3 !== 0) return campaign;
  let changed = false;
  const bonds = state.bonds.map((bond) => {
    if (Math.abs(bond.value) < 40) return bond;
    changed = true;
    return { ...bond, value: bond.value + (bond.value > 0 ? -1 : 1) };
  });
  if (!changed) return campaign;
  return { ...campaign, livingWorld: { ...state, bonds } };
}

// ---------------------------------------------------------------------------
// Lapse templates (spec §3.4, §5.2)
// ---------------------------------------------------------------------------

/**
 * The lapse consequence per character kind, with ids left blank: `step.ts`
 * binds the dispatch's own actors. An abandoned accepted challenge pays the
 * refuse-tier penalty — never a free win.
 */
export const CHARACTER_DISPATCH_LOGIC: Record<
  'npc_petition' | 'npc_scandal' | 'npc_rivalry' | 'arena_challenge',
  WorldEffectDelta
> = {
  npc_petition: {
    agent: { agentId: '', loyalty: -3 },
  },
  npc_scandal: {
    // Both names carry the stain when the throne says nothing: actor and
    // subject lose 2 loyalty. Lapse never touches dinarii (Wave 2 §3).
    agents: [
      { agentId: '', loyalty: -2 },
      { agentId: '', loyalty: -2 },
    ],
  },
  npc_rivalry: {
    agent: { agentId: '', loyalty: -3 },
    bond: { aId: '', bId: '', delta: -8 },
  },
  arena_challenge: {
    arena: { crowdFervor: -10 },
    player: { imperialSuspicion: 4, dominance: -2 },
  },
};

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

interface BuildDispatchArgs {
  kind: WorldDispatch['kind'];
  cycle: number;
  seq: number;
  seed: number;
  source: WorldDispatch['source'];
  actorId: string;
  actorName: string;
  title: string;
  body: string;
  participants: WorldParticipant[];
  responses: WorldResponse[];
  payload: Record<string, unknown>;
  linkedRouteIds: string[];
}

function buildDispatch(args: BuildDispatchArgs): WorldDispatch {
  const base: WorldDispatchBase = {
    id: worldDispatchId(args.cycle, args.seq, args.kind),
    cycle: args.cycle,
    expiresCycle: args.cycle + WORLD_LIMITS.ttlCycles,
    seq: args.seq,
    source: args.source,
    actorId: args.actorId,
    actorName: args.actorName,
    title: args.title,
    body: args.body,
    participants: args.participants,
    responses: args.responses,
    status: 'pending',
    chosenResponseId: null,
    resolvedCycle: null,
    consequenceNote: null,
    chainId: null,
    linkedMissionId: null,
    linkedRouteIds: args.linkedRouteIds,
    seed: args.seed,
  };
  // Each caller builds a correctly shaped payload for its own kind.
  return { ...base, kind: args.kind, payload: args.payload } as unknown as WorldDispatch;
}

function agentParticipants(
  agent: AutonomousAgent,
  rival: PetitionTarget | null
): WorldParticipant[] {
  const participants: WorldParticipant[] = [
    { kind: 'agent', id: agent.id, name: agent.name, role: 'actor' },
  ];
  if (rival?.id) {
    participants.push({ kind: 'agent', id: rival.id, name: rival.name, role: 'third_party' });
  }
  return participants;
}

function agentList(campaign: CampaignState): AutonomousAgent[] {
  return Array.isArray(campaign?.autonomousAgents)
    ? campaign.autonomousAgents.filter((agent) => !!agent?.id)
    : [];
}

function petitionBlocked(campaign: CampaignState, agentId: string, cycle: number): boolean {
  const state = ensureLivingWorld(campaign);
  const pending = state.dispatches.some(
    (dispatch) =>
      dispatch.kind === 'npc_petition' &&
      dispatch.status === 'pending' &&
      dispatch.payload.agentId === agentId
  );
  if (pending) return true;
  return state.history.some(
    (dispatch) =>
      dispatch.kind === 'npc_petition' &&
      dispatch.payload.agentId === agentId &&
      (dispatch.resolvedCycle ?? dispatch.cycle) > cycle - 3
  );
}

function rivalryBlocked(campaign: CampaignState, pairKey: string, cycle: number): boolean {
  const state = ensureLivingWorld(campaign);
  const blocked = (dispatch: WorldDispatch): boolean =>
    dispatch.kind === 'npc_rivalry' &&
    worldPairKey(dispatch.payload.aId, dispatch.payload.bId) === pairKey &&
    (dispatch.resolvedCycle ?? dispatch.cycle) > cycle - 3;
  return state.dispatches.some(blocked) || state.history.some(blocked);
}

function pairIncludesPlayer(pairKey: string): boolean {
  return pairKey.split('|').includes(WORLD_PLAYER_ACTOR_ID);
}

function cycleOf(campaign: CampaignState): number {
  return Math.max(1, Math.trunc(finite(campaign?.cycle, 1)));
}

function finite(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Deterministic `{slot}` substitution. */
function format(template: string, slots: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    typeof slots[key] === 'string' ? slots[key] : match
  );
}
