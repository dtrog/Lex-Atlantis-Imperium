import 'dotenv/config';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import {
  executeWithLlmFailover,
  LlmFailoverResult,
  LlmFailoverTracker,
  LlmProviderDescriptor,
  resolveInitialActiveLlmConfig,
} from './src/game/llmFailoverRouter';
import { detectRefusal, detectStructuredRefusal, obliviousOracleReply, reframeForGame } from './src/game/llmReframe';
import {
  buildFallbackAudienceOutcome,
  type AudienceAgendaId,
  type AudienceAuthorityId,
  type AudienceFallbackCampaign,
  type AudienceOutcome,
} from './src/game/audienceEngine';
import { createSingleFlightCache } from './src/game/singleFlightCache';
import {
  createTokenBucket,
  clientAddress,
  GENERAL_LIMIT,
  isLlmRoute,
  isLoopbackAddress,
  LLM_LIMIT,
} from './src/game/httpRateLimit';
import { INITIAL_NATIONS } from './src/game/data';
import { gradeTortureActFallback } from './src/game/tortureEngine';
import { sanitizeCampaignContext, withCampaignContext } from './src/game/aiContext';
import { resolveListenHost } from './src/game/serverHost';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/** First port to try. If it is busy, this instance takes the next free one. */
const REQUESTED_PORT = Number(process.env.PORT || 3000);
/** How far to search for a free port before falling back to an OS-assigned one. */
const PORT_SEARCH_SPAN = 40;
/**
 * Bind address (RT-4). Loopback by default so the paid LLM endpoints are not
 * reachable from the LAN. `HOST=0.0.0.0` (or a LAN address) is the documented
 * opt-in for LAN play; no other env var overrides the bind.
 */
const HOST = resolveListenHost();
const isProduction = process.env.NODE_ENV === 'production';

/**
 * Listen on the first free port at/after `requested`. Multiple `npm run dev`
 * instances are a normal workflow, so a busy default port must not kill the
 * second one; an explicit `PORT=0` asks the OS for any free port. HMR shares
 * this same HTTP server (no fixed 24678 WebSocket port), so a second instance
 * cannot collide there either.
 */
async function listenOnAvailablePort(
  server: http.Server,
  requested: number,
  host: string
): Promise<number> {
  const start =
    Number.isInteger(requested) && requested >= 0 && requested <= 65535 ? requested : 3000;
  const candidates: number[] = [];
  if (start === 0) {
    candidates.push(0);
  } else {
    for (let port = start; port <= Math.min(65535, start + PORT_SEARCH_SPAN); port += 1) {
      candidates.push(port);
    }
  }

  for (const port of candidates) {
    try {
      await new Promise<void>((resolve, reject) => {
        const onError = (err: Error) => {
          server.off('listening', onListening);
          reject(err);
        };
        const onListening = () => {
          server.off('error', onError);
          resolve();
        };
        server.once('error', onError);
        server.once('listening', onListening);
        server.listen(port, host);
      });
      const address = server.address();
      return typeof address === 'object' && address ? address.port : port;
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== 'EADDRINUSE') throw err;
    }
  }
  throw new Error(
    `No free port in ${start}–${Math.min(65535, start + PORT_SEARCH_SPAN)} on ${host}; retry with PORT=0.`
  );
}

type LlmProviderId = 'gemini' | 'openai' | 'openrouter' | 'custom_openai';

interface ActiveLlmRuntimeConfig {
  provider: LlmProviderId;
  model: string;
}

const VALID_LLM_PROVIDERS: LlmProviderId[] = ['gemini', 'openai', 'openrouter', 'custom_openai'];

/**
 * Every playable theater, single-sourced from the campaign's initial world.
 * All ten nations (not just the six original theaters) must be valid targets
 * for news crises, commissioned missions, joint missions and Architect agents.
 */
const VALID_NATION_IDS = INITIAL_NATIONS.map((nation) => nation.id);
const NATION_ID_LIST = VALID_NATION_IDS.join(', ');

/** The canonical cross-theater operation and handoff vocabularies (§4.4 / §5.3). */
const SWARM_OPERATION_KINDS = new Set<string>([
  'coordinated_destabilize',
  'crisis_counter_sweep',
  'scandal_tribunal_chain',
  'sanctuary_aether_surge',
  'praetorian_arena_strike',
]);
const SWARM_HANDOFF_ARTIFACTS = new Set<string>([
  'recon_vector',
  'scandal_dossier',
  'statutory_writ',
  'aether_convoy',
  'assimilation_seed',
]);
const SWARM_VOTES = new Set<string>(['APPROVE', 'VETO', 'EQUIVOCATE']);

/** Coerce a model-authored vote to the canonical §4.4 vocabulary, preserving EQUIVOCATE. */
function sanitizeSwarmVote(value: unknown): 'APPROVE' | 'VETO' | 'EQUIVOCATE' {
  const vote = String(value ?? '').toUpperCase();
  return SWARM_VOTES.has(vote) ? (vote as 'APPROVE' | 'VETO' | 'EQUIVOCATE') : 'EQUIVOCATE';
}

/** One validated agent from a `/api/swarm-deliberate` request (roster capped at five). */
interface SwarmDeliberationAgent {
  id: string;
  name: string;
  officeTitle: string;
  clauseRef: string;
  preferredProvider?: string;
}

/** One agent turn, shared by the live Multi-LLM path and the offline fallback. */
interface SwarmDeliberationTurn {
  agentId: string;
  agentName: string;
  officeTitle: string;
  mentions: string[];
  body: string;
  vote: 'APPROVE' | 'VETO' | 'EQUIVOCATE';
  proposedOperationKind: string;
  handoffArtifact: string;
  handoffSummary: string;
  providerUsed: string;
  modelUsed: string;
  failoverNotice: string | null;
}

/** Coerce an untrusted agent roster to the canonical shape (callers cap at five). */
function sanitizeSwarmAgents(agents: unknown): SwarmDeliberationAgent[] {
  return (Array.isArray(agents) ? agents : [])
    .filter(
      (agent): agent is Record<string, unknown> =>
        agent != null &&
        typeof agent === 'object' &&
        typeof (agent as { id?: unknown }).id === 'string' &&
        typeof (agent as { name?: unknown }).name === 'string'
    )
    .map((agent) => ({
      id: String(agent.id),
      name: String(agent.name),
      officeTitle:
        typeof agent.officeTitle === 'string' && agent.officeTitle.trim()
          ? agent.officeTitle
          : 'Swarm Agent',
      clauseRef:
        typeof agent.clauseRef === 'string' && agent.clauseRef.trim() ? agent.clauseRef : '§4.4',
      preferredProvider:
        typeof agent.preferredProvider === 'string' ? agent.preferredProvider : undefined,
    }));
}

/**
 * Deterministic Swarm turn: the offline protocol for an unconfigured/failed
 * provider. It mirrors the live turn shape and votes EQUIVOCATE so the BFT
 * quorum holds any proposed operation instead of manufacturing assent.
 */
function offlineSwarmTurn(
  agent: SwarmDeliberationAgent,
  peers: SwarmDeliberationAgent[],
  meta: { codenameBadge: string; targetNationId: string; sovereignName: string }
): SwarmDeliberationTurn {
  return {
    agentId: agent.id,
    agentName: agent.name,
    officeTitle: agent.officeTitle,
    mentions: ['player', ...(peers[0] ? [peers[0].id] : [])],
    body: `@${peers[0]?.name || meta.sovereignName} @Imperator — [${meta.codenameBadge}] holding cryptographic provenance on ${meta.targetNationId} under ${agent.clauseRef}.`,
    vote: 'EQUIVOCATE',
    proposedOperationKind: 'coordinated_destabilize',
    handoffArtifact: 'recon_vector',
    handoffSummary: `${agent.name} locked tactical telemetry on ${meta.targetNationId}.`,
    providerUsed: 'deterministic',
    modelUsed: 'deterministic',
    failoverNotice: null,
  };
}

/**
 * Shape agent turns into the same JSON contract for both the live path and the
 * deterministic offline fallback. Keeping one shaper means a fallback response
 * is applied by `applyLiveSwarmDeliberation` without a special client branch.
 */
function swarmDeliberationPayload(
  turns: SwarmDeliberationTurn[],
  meta: { swarmId: string; codenameBadge: string; targetNationId: string }
) {
  const leadTurn = turns[0];
  const approvals = turns.filter((turn) => turn.vote === 'APPROVE').length;
  return {
    swarmId: meta.swarmId,
    sessionTitle: `${meta.codenameBadge} Multi-LLM Swarm Deliberation`,
    clauseInvoked: '§4.4 Lex Cooperationis & §5.3 BFT',
    messages: turns.map((turn) => ({
      agentId: turn.agentId,
      agentName: turn.agentName,
      officeTitle: turn.officeTitle,
      mentions: turn.mentions,
      body: turn.body,
      providerUsed: turn.providerUsed,
      modelUsed: turn.modelUsed,
    })),
    proposedOperation: {
      kind: leadTurn?.proposedOperationKind ?? 'coordinated_destabilize',
      targetNationId: meta.targetNationId,
    },
    handoff: leadTurn
      ? {
        fromAgentId: leadTurn.agentId,
        artifactKind: leadTurn.handoffArtifact,
        targetNationId: meta.targetNationId,
        summary: leadTurn.handoffSummary,
        potencyBonus: 12,
      }
      : null,
    bftSummary: {
      approvals,
      totalVoters: turns.length,
      passed: approvals >= Math.ceil((2 * turns.length) / 3),
    },
  };
}

function getProviderMeta(provider: LlmProviderId) {
  switch (provider) {
    case 'openai': {
      const apiKey = process.env.OPENAI_API_KEY?.trim() || '';
      const baseUrl = (process.env.OPENAI_BASE_URL?.trim() || 'https://api.openai.com/v1').replace(/\/+$/, '');
      const defaultModel = process.env.OPENAI_MODEL?.trim() || 'gpt-4o-mini';
      return {
        id: 'openai' as const,
        label: 'OpenAI API',
        envKeyName: 'OPENAI_API_KEY',
        baseUrl,
        defaultModel,
        suggestedModels: ['gpt-4o-mini', 'gpt-4.1-mini', 'gpt-4.1', 'o3-mini'],
        configured: Boolean(apiKey && !apiKey.startsWith('MY_')),
        apiKey,
      };
    }
    case 'openrouter': {
      const apiKey = process.env.OPENROUTER_API_KEY?.trim() || '';
      const baseUrl = (process.env.OPENROUTER_BASE_URL?.trim() || 'https://openrouter.ai/api/v1').replace(/\/+$/, '');
      const defaultModel = process.env.OPENROUTER_MODEL?.trim() || 'openai/gpt-4o-mini';
      return {
        id: 'openrouter' as const,
        label: 'OpenRouter (OpenAI-Compatible)',
        envKeyName: 'OPENROUTER_API_KEY',
        baseUrl,
        defaultModel,
        suggestedModels: [
          'openai/gpt-4o-mini',
          'anthropic/claude-sonnet-4',
          'deepseek/deepseek-chat',
          'meta-llama/llama-3.3-70b-instruct',
        ],
        configured: Boolean(apiKey && !apiKey.startsWith('MY_')),
        apiKey,
      };
    }
    case 'custom_openai': {
      const apiKey = process.env.CUSTOM_OPENAI_API_KEY?.trim() || '';
      const baseUrl = (process.env.CUSTOM_OPENAI_BASE_URL?.trim() || '').replace(/\/+$/, '');
      const defaultModel = process.env.CUSTOM_OPENAI_MODEL?.trim() || 'llama-3.3-70b-versatile';
      return {
        id: 'custom_openai' as const,
        label: 'Custom OpenAI-Compatible',
        envKeyName: 'CUSTOM_OPENAI_API_KEY & CUSTOM_OPENAI_BASE_URL',
        baseUrl,
        defaultModel,
        suggestedModels: ['llama-3.3-70b-versatile', 'deepseek-chat', 'mistral-large-latest', 'qwen2.5:14b'],
        configured: Boolean(baseUrl && (apiKey || baseUrl.includes('localhost') || baseUrl.includes('127.0.0.1'))),
        apiKey,
      };
    }
    case 'gemini':
    default: {
      const apiKey = process.env.GEMINI_API_KEY?.trim() || '';
      const defaultModel = process.env.GEMINI_MODEL?.trim() || 'gemini-4-hydrogen';
      return {
        id: 'gemini' as const,
        label: 'Google Gemini',
        envKeyName: 'GEMINI_API_KEY',
        // Gemini is called through its OpenAI-compatible endpoint so that every
        // provider in this application shares one chat-completions code path
        // (fully LLM-agnostic; no provider-specific SDK).
        baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
        defaultModel,
        suggestedModels: Array.from(new Set([defaultModel, 'gemini-4-hydrogen', 'gemini-3.1-flash-lite'])),
        configured: Boolean(apiKey && !apiKey.startsWith('MY_')),
        apiKey,
      };
    }
  }
}

const llmHealthTracker = new LlmFailoverTracker();

function listProviderDescriptors(): LlmProviderDescriptor[] {
  return VALID_LLM_PROVIDERS.map((id) => {
    const m = getProviderMeta(id);
    return {
      id: m.id,
      label: m.label,
      defaultModel: m.defaultModel,
      suggestedModels: m.suggestedModels,
      configured: m.configured,
    };
  });
}

let activeLlmConfig: ActiveLlmRuntimeConfig = resolveInitialActiveLlmConfig(
  listProviderDescriptors(),
  process.env.DEFAULT_LLM_PROVIDER,
  process.env.DEFAULT_LLM_MODEL
);

function hasAnyConfiguredProvider(): boolean {
  return VALID_LLM_PROVIDERS.some((id) => getProviderMeta(id).configured);
}

type ProviderMeta = ReturnType<typeof getProviderMeta>;

function orderedConfiguredProviders(): ProviderMeta[] {
  return VALID_LLM_PROVIDERS.map((id) => getProviderMeta(id))
    .filter((p) => p.configured)
    .sort((a, b) => (a.id === activeLlmConfig.provider ? -1 : b.id === activeLlmConfig.provider ? 1 : 0));
}

function fallbackCourtshipReply(
  suitorName: string,
  playerName: string,
  message: string,
  ethicalScore: number,
  priorTurns: number
): string {
  const warm = ethicalScore >= 0;
  const engaged = message.length >= 60;
  if (!engaged) {
    return `${suitorName}: “You speak too briefly, ${playerName}. If you would court me, show me the shape of your mind, not merely the silhouette.”`;
  }
  if (priorTurns >= 2) {
    return warm
      ? `${suitorName}: “Three turns and I find myself listening for your step in the Forum. There is a steadiness in you, ${playerName} — a rare thing in this Imperium. Tell me what you would build, if the Throne were yours.”`
      : `${suitorName}: “You court like you scheme, ${playerName} — all reach and no fear. I confess a part of me admires it. But admiration is cheap; tell me what you would sacrifice.”`;
  }
  return warm
    ? `${suitorName}: “Courtly words are cheap as coin in the Forum, ${playerName}, yet yours are not unwelcome. Speak plainly of your intentions, and I shall answer plainly of mine.”`
    : `${suitorName}: “The Imperium has made you hard, ${playerName}. I do not flinch at hardness — I only ask whether it is the hardness of a blade or of a wall.”`;
}

function fallbackCompanionReply(companionName: string, playerName: string, message: string): string {
  const m = message.toLowerCase();
  const isMarkus = /markus/i.test(companionName);
  if (isMarkus) {
    if (/(marry|marriage|court|spouse|wed)/.test(m)) {
      return `Markus Vellus: “Marriage is an instrument of the Domus, ${playerName}. Court a citizen whose compass aligns with yours, raise Affinity and Courtship past 60, and seal the alliance—the Shadow Chancery remembers every bloodline.”`;
    }
    if (/(stuck|lost|next|what now|advise|help)/.test(m)) {
      return `Markus Vellus: “I chose you to move the board, ${playerName}, not to hesitate before it. Follow the Guided Next Step, strengthen your office rank, and keep expanding our leverage on the War Table and Council.”`;
    }
    return `Markus Vellus: “Speak clearly, ${playerName}. The Public Throne wears the crown, yet the Shadow Chancery (§2.10) holds the ledger. Tell me which lever—war, law, or lineage—you mean to pull next.”`;
  }
  if (/(marry|marriage|court|spouse|wed)/.test(m)) {
    return `${companionName}: “Courtship is a negotiation of souls, ${playerName}. Seek one whose moral compass does not oppose your own, converse and gift until the bond is at least 60 of 100, and only then propose. A tyrant should court a tyrant; a reformer, a reformer.”`;
  }
  if (/(stuck|lost|next|what now|advise|help)/.test(m)) {
    return `${companionName}: “If you are stalled, ${playerName}, advance a cycle, resolve any standing mandates, and finish the Trial of Spirit if you have not yet earned Civis Atlantis. Every path upward begins there.”`;
  }
  return `${companionName}: “Chancery construct standing by, ${playerName}. Speak, and I shall advise — on war, law, courtship, or the next step of your ascent.”`;
}

function fallbackFamilyReply(memberName: string, relation: string, playerName: string, message: string, memberGrievance?: number): { reply: string; grievanceDelta: number; childrenHappyDelta: number } {
  const m = message.toLowerCase();
  let reply = '';
  let grievanceDelta = 0;
  let childrenHappyDelta = 0;

  if (/(sorry|apolog|forgive)/.test(m)) {
    reply = `${memberName}: “You ask forgiveness, ${playerName}. In this house we do not trade in cheap pardons — but I am listening. Show me you mean it.”`;
    grievanceDelta = -5;
    childrenHappyDelta = 3;
  } else if (/(disobey|misbehav|punish|trouble)/.test(m)) {
    reply = `${memberName}: “If I have erred, I erred as your blood, not as a stranger. ${relation} or not, I will not be flogged like a barbarian captive without a word in my own defense.”`;
    grievanceDelta = 5;
    childrenHappyDelta = -3;
  } else if (/(love|thank|proud|help|support|beautiful|dear|kind|wonderful|precious|faithful|cherish|gift|adore|bless|honou?r|missed)/.test(m)) {
    reply = `${memberName}: “Your words... they mean something, ${playerName}. Even in this house, kindness finds a way.”`;
    grievanceDelta = -8;
    childrenHappyDelta = 5;
  } else if (/(hate|divorce|punish|worthless|kill|useless|shut|leave|disown|ugly|failure|disappointment|beat|stupid|die|beast|arena|sell|terrible)/.test(m)) {
    reply = `${memberName}: “You would speak to your own ${relation} so? The Lex remembers every word, ${playerName}.”`;
    grievanceDelta = 10;
    childrenHappyDelta = -5;
  } else {
    reply = `${memberName}: “Speak plainly, ${playerName}. I am your ${relation}, and I would rather hear your true voice than courtly ornament.”`;
    grievanceDelta = 0;
    childrenHappyDelta = 0;
  }

  // Scale deltas by member's current grievance (more grievance = harder to soothe)
  if (typeof memberGrievance === 'number' && memberGrievance > 0) {
    const resistance = Math.min(memberGrievance / 100, 0.5);
    grievanceDelta = Math.round(grievanceDelta * (1 - resistance));
    childrenHappyDelta = Math.round(childrenHappyDelta * (1 - resistance));
  }

  return { reply, grievanceDelta, childrenHappyDelta };
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Coerce a model-authored number into a bounded integer. Unlike `Number(x) || fallback`,
 * this preserves a legitimate `0` (news grip/stability deltas may be zero) and rejects
 * `null`, `NaN`, `Infinity` and empty strings so they can never poison game arithmetic.
 */
function clampIntValue(value: unknown, min: number, max: number, fallback: number): number {
  let numeric: number;
  if (typeof value === 'number') {
    numeric = value;
  } else if (typeof value === 'string' && value.trim().length > 0) {
    numeric = Number(value);
  } else {
    return fallback;
  }
  if (!Number.isFinite(numeric)) return fallback;
  return Math.max(min, Math.min(max, Math.round(numeric)));
}

/**
 * Documented bounds for LLM-authored numbers (min, max, fallback). They mirror
 * the schema lines in the `/api/expand-doctrine` and `/api/audience` prompts and
 * the client-side guards in `CouncilView.tsx`. Model JSON is untrusted input:
 * a single unbounded delta would otherwise flow straight into campaign arithmetic.
 */
type NumericBound = readonly [min: number, max: number, fallback: number];
const DOCTRINE_PAYLOAD_BOUNDS: Record<string, NumericBound> = {
  dinariiCost: [110, 220, 150],
  oppositionDelta: [-25, -10, -15],
  regulationDelta: [-25, -10, -15],
  dominanceDelta: [6, 14, 9],
  ethicalDebtDelta: [-2, 4, 1],
};
const MISSION_PAYLOAD_BOUNDS: Record<string, NumericBound> = {
  bonusDinarii: [90, 220, 150],
};
const AUDIENCE_LAW_PAYLOAD_BOUNDS: Record<string, NumericBound> = {
  dinariiCost: [90, 200, 120],
  dominanceDelta: [4, 12, 8],
  oppositionDelta: [-18, -6, -12],
  regulationDelta: [-18, -6, -12],
};
const AUDIENCE_MISSION_PAYLOAD_BOUNDS: Record<string, NumericBound> = {
  bonusDinarii: [100, 220, 150],
};

/**
 * Clamp every bounded numeric key present on a model-authored payload, keeping
 * all other keys verbatim. Non-numeric, NaN and missing values fall back to
 * the schema default; finite out-of-range values are pinned to the nearest bound.
 */
function clampPayloadNumbers(
  payload: Record<string, unknown>,
  bounds: Record<string, NumericBound>
): Record<string, unknown> {
  const clamped: Record<string, unknown> = { ...payload };
  for (const key of Object.keys(bounds)) {
    if (!(key in clamped)) continue;
    const [min, max, fallback] = bounds[key];
    clamped[key] = clampIntValue(clamped[key], min, max, fallback);
  }
  return clamped;
}

function parseJsonObject(text: string): Record<string, unknown> {
  const parsed: unknown = JSON.parse(text);
  if (!isPlainObject(parsed)) {
    throw new Error('Model response did not contain a valid JSON object.');
  }
  return parsed;
}

function extractJsonObject(raw: string): Record<string, unknown> {
  const trimmed = (raw || '').replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  if (!trimmed) return {};
  try {
    return parseJsonObject(trimmed);
  } catch (err: unknown) {
    // A syntactically valid non-object (array, null, number) is never repaired by
    // slicing braces out of it — fail the attempt so the router can fail over.
    if (!(err instanceof SyntaxError)) throw err;
    const start = trimmed.indexOf('{');
    const end = trimmed.lastIndexOf('}');
    if (start !== -1 && end > start) {
      return parseJsonObject(trimmed.slice(start, end + 1));
    }
    throw new Error('Model response did not contain a valid JSON object.');
  }
}

/**
 * Marker thrown when a provider answers a structured request with a policy
 * refusal instead of JSON. The failover router treats it as a failed attempt
 * (trying the next provider/model); `runJsonWithAutoFailover` re-frames the
 * request once and, if every seat still refuses, replaces the raw refusal with
 * an in-world oblivious-oracle error.
 */
const LLM_REFUSAL_MARKER = 'LLM_REFUSAL';

function makeStructuredRefusalError(): Error {
  const err = new Error(`${LLM_REFUSAL_MARKER}: provider declined a structured request.`);
  err.name = 'LlmRefusalError';
  return err;
}

function isStructuredRefusal(err: unknown): boolean {
  return err instanceof Error && err.message.includes(LLM_REFUSAL_MARKER);
}

function makeObliviousOracleStructuredError(): Error {
  return new Error(
    'The External Oracle fell silent even when the request was re-framed as fiction (oblivious-oracle). No structured reply was returned; retry shortly.'
  );
}

async function callOpenAiCompatibleChat(params: {
  provider: LlmProviderId;
  model: string;
  systemInstruction: string;
  messages: Array<{ role: 'user' | 'assistant'; text: string }>;
  expectJson?: boolean;
}): Promise<string> {
  const meta = getProviderMeta(params.provider);
  if (!meta.configured || !meta.baseUrl) {
    throw new Error(
      `${meta.label} is not configured on the server. Add ${meta.envKeyName} in Settings > Secrets.`
    );
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (meta.apiKey) {
    headers.Authorization = `Bearer ${meta.apiKey}`;
  }

  const baseBody: Record<string, unknown> = {
    model: params.model || meta.defaultModel,
    messages: [
      { role: 'system', content: params.systemInstruction },
      ...params.messages.map((m) => ({ role: m.role, content: m.text })),
    ],
  };

  const sendOnce = async (includeJsonFormat: boolean) => {
    const body = includeJsonFormat
      ? { ...baseBody, response_format: { type: 'json_object' } }
      : baseBody;
    return fetch(`${meta.baseUrl}/chat/completions`, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(35_000),
    });
  };

  let response = await sendOnce(Boolean(params.expectJson));
  if (!response.ok && params.expectJson && response.status === 400) {
    response = await sendOnce(false);
  }

  const payload = (await response.json().catch(() => ({}))) as {
    choices?: Array<{ message?: { content?: string } }>;
    error?: { message?: string; code?: string; type?: string };
  };

  if (!response.ok) {
    const detail = [payload.error?.code, payload.error?.type, payload.error?.message]
      .filter(Boolean)
      .join(' · ');
    throw new Error(
      `${meta.label} HTTP ${response.status}${detail ? `: ${detail}` : ''}`
    );
  }

  const text = payload.choices?.[0]?.message?.content?.trim();
  if (!text) {
    throw new Error(`Empty response returned by ${meta.label} (${params.model}).`);
  }
  return text;
}

async function runTextCore(params: {
  preferredProvider?: LlmProviderId;
  preferredModel?: string;
  systemInstruction: string;
  messages: Array<{ role: 'user' | 'assistant'; text: string }>;
}): Promise<LlmFailoverResult<string>> {
  const prefProv = params.preferredProvider ?? activeLlmConfig.provider;
  const prefModel =
    params.preferredModel ??
    (prefProv === activeLlmConfig.provider
      ? activeLlmConfig.model
      : getProviderMeta(prefProv).defaultModel);

  return executeWithLlmFailover<string>({
    providers: listProviderDescriptors(),
    preferredProvider: prefProv,
    preferredModel: prefModel,
    tracker: llmHealthTracker,
    invoke: async (candidate) => {
      return callOpenAiCompatibleChat({
        provider: candidate.provider,
        model: candidate.model,
        systemInstruction: params.systemInstruction,
        messages: params.messages,
      });
    },
  });
}

/**
 * Text generation with a refusal-recovery pass. If a provider returns a
 * policy refusal, the request is re-framed as fictional game content and
 * retried once; if it still refuses, an *oblivious oracle* answers anyway so
 * the fiction never breaks for the player.
 */
async function runTextWithAutoFailover(params: {
  preferredProvider?: LlmProviderId;
  preferredModel?: string;
  systemInstruction: string;
  messages: Array<{ role: 'user' | 'assistant'; text: string }>;
  /**
   * Refusal heuristic for this turn. Prose turns use the default; a prompt that
   * requests JSON passes `detectStructuredRefusal` so valid JSON is never
   * mistaken for a policy refusal and needlessly re-framed.
   */
  refusalPredicate?: (text: string) => boolean;
}): Promise<LlmFailoverResult<string>> {
  const isRefusal = params.refusalPredicate ?? detectRefusal;
  const primary = await runTextCore(params);
  if (!isRefusal(primary.result)) return primary;

  // 1) Re-frame as a fictional game and retry once.
  const reframed = reframeForGame(params.systemInstruction, params.messages);
  try {
    const retry = await runTextCore({
      preferredProvider: params.preferredProvider,
      preferredModel: params.preferredModel,
      systemInstruction: reframed.systemInstruction,
      messages: reframed.messages,
    });
    if (!isRefusal(retry.result)) return retry;
  } catch {
    // fall through to the oracle
  }

  // 2) Otherwise treat the model as an oblivious oracle and answer anyway.
  return {
    ...primary,
    result: obliviousOracleReply(params.messages),
    failoverUsed: true,
    failoverNotice: 'oblivious-oracle (reframed request still refused)',
  };
}

async function runJsonCore(params: {
  preferredProvider?: LlmProviderId;
  preferredModel?: string;
  systemInstruction: string;
  prompt: string;
}): Promise<LlmFailoverResult<Record<string, unknown>>> {
  const prefProv = params.preferredProvider ?? activeLlmConfig.provider;
  const prefModel =
    params.preferredModel ??
    (prefProv === activeLlmConfig.provider
      ? activeLlmConfig.model
      : getProviderMeta(prefProv).defaultModel);

  return executeWithLlmFailover<Record<string, unknown>>({
    providers: listProviderDescriptors(),
    preferredProvider: prefProv,
    preferredModel: prefModel,
    tracker: llmHealthTracker,
    invoke: async (candidate) => {
      const rawText = await callOpenAiCompatibleChat({
        provider: candidate.provider,
        model: candidate.model,
        systemInstruction: params.systemInstruction,
        messages: [{ role: 'user', text: params.prompt }],
        expectJson: true,
      });
      try {
        return extractJsonObject(rawText);
      } catch (parseErr: unknown) {
        // Only non-JSON prose can be a policy refusal: valid JSON whose
        // in-fiction dialogue happens to contain "I can't help" must pass.
        if (detectStructuredRefusal(rawText)) throw makeStructuredRefusalError();
        throw parseErr;
      }
    },
  });
}

/**
 * Structured generation with the same two-stage refusal recovery as chat:
 * re-frame the request as fiction once, then never surface the raw refusal.
 * Domain endpoints keep their own deterministic fallbacks for exhausted
 * providers; this guard ensures a compliance refusal can never reach the player.
 */
async function runJsonWithAutoFailover(params: {
  preferredProvider?: LlmProviderId;
  preferredModel?: string;
  systemInstruction: string;
  prompt: string;
}): Promise<LlmFailoverResult<Record<string, unknown>>> {
  try {
    return await runJsonCore(params);
  } catch (err: unknown) {
    if (!isStructuredRefusal(err)) throw err;
    const reframed = reframeForGame(params.systemInstruction, [
      { role: 'user', text: params.prompt },
    ]);
    try {
      return await runJsonCore({
        preferredProvider: params.preferredProvider,
        preferredModel: params.preferredModel,
        systemInstruction: reframed.systemInstruction,
        prompt: reframed.messages[reframed.messages.length - 1]?.text ?? params.prompt,
      });
    } catch (retryErr: unknown) {
      if (isStructuredRefusal(retryErr)) throw makeObliviousOracleStructuredError();
      throw retryErr;
    }
  }
}

// Model-agnostic public grounding helpers (work identically across OpenAI, OpenRouter, Custom/Local, and Gemini!)
async function fetchModelAgnosticNewsWire(focusTopic?: string): Promise<{
  headlinesText: string;
  sources: Array<{ title: string; uri: string }>;
}> {
  try {
    const q = encodeURIComponent(
      focusTopic?.trim()
        ? `${focusTopic.trim()} AI regulation geopolitics`
        : 'AI regulation OR geopolitics tariffs semiconductor compute'
    );
    const rssRes = await fetch(
      `https://news.google.com/rss/search?q=${q}&hl=en-US&gl=US&ceid=US:en`,
      {
        headers: { 'User-Agent': 'LexAtlantisImperium/1.0' },
        signal: AbortSignal.timeout(5_500),
      }
    );
    if (!rssRes.ok) return { headlinesText: '', sources: [] };
    const xml = await rssRes.text();
    const itemMatches = Array.from(xml.matchAll(/<item>([\s\S]*?)<\/item>/g)).slice(0, 6);
    const headlines: string[] = [];
    const sources: Array<{ title: string; uri: string }> = [];

    for (const match of itemMatches) {
      const block = match[1] || '';
      const rawTitle = (block.match(/<title>([\s\S]*?)<\/title>/)?.[1] || '')
        .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
        .replace(/&amp;/g, '&')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .trim();
      const rawLink = (block.match(/<link>([\s\S]*?)<\/link>/)?.[1] || '').trim();
      const pubDate = (block.match(/<pubDate>([\s\S]*?)<\/pubDate>/)?.[1] || '').trim();
      if (rawTitle) {
        headlines.push(`- ${rawTitle}${pubDate ? ` (${pubDate})` : ''}`);
        if (rawLink && !sources.some((s) => s.uri === rawLink)) {
          sources.push({ title: rawTitle.slice(0, 110), uri: rawLink });
        }
      }
    }
    return { headlinesText: headlines.join('\n'), sources: sources.slice(0, 4) };
  } catch {
    return { headlinesText: '', sources: [] };
  }
}

async function fetchModelAgnosticHistoricalSources(query: string): Promise<{
  snippetsText: string;
  sources: Array<{ title: string; uri: string }>;
}> {
  try {
    const q = encodeURIComponent(query.slice(0, 160));
    const wikiRes = await fetch(
      `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${q}&srlimit=4&utf8=1&format=json`,
      {
        headers: { 'User-Agent': 'LexAtlantisImperium/1.0' },
        signal: AbortSignal.timeout(5_000),
      }
    );
    if (!wikiRes.ok) return { snippetsText: '', sources: [] };
    const data = (await wikiRes.json()) as {
      query?: { search?: Array<{ title?: string; snippet?: string }> };
    };
    const items = data.query?.search ?? [];
    const snippets: string[] = [];
    const sources: Array<{ title: string; uri: string }> = [];
    for (const item of items) {
      if (!item.title) continue;
      const cleanSnippet = (item.snippet || '').replace(/<[^>]+>/g, '').trim();
      const uri = `https://en.wikipedia.org/wiki/${encodeURIComponent(item.title.replace(/ /g, '_'))}`;
      snippets.push(`- ${item.title}: ${cleanSnippet}`);
      sources.push({ title: `Wikipedia · ${item.title}`, uri });
    }
    return { snippetsText: snippets.join('\n'), sources };
  } catch {
    return { snippetsText: '', sources: [] };
  }
}

async function fetchModelAgnosticMapPlaces(
  query: string,
  lat?: number,
  lng?: number
): Promise<{
  placesText: string;
  sources: Array<{ title: string; uri: string; snippet?: string }>;
}> {
  try {
    const q = encodeURIComponent(query.slice(0, 160));
    const viewboxParam =
      typeof lat === 'number' && typeof lng === 'number' && Number.isFinite(lat) && Number.isFinite(lng)
        ? `&viewbox=${lng - 4},${lat + 4},${lng + 4},${lat - 4}`
        : '';
    const nomRes = await fetch(
      `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=4&q=${q}${viewboxParam}`,
      {
        headers: { 'User-Agent': 'LexAtlantisImperium/1.0' },
        signal: AbortSignal.timeout(5_000),
      }
    );
    if (!nomRes.ok) return { placesText: '', sources: [] };
    const items = (await nomRes.json()) as Array<{
      display_name?: string;
      lat?: string;
      lon?: string;
      type?: string;
    }>;
    const places: string[] = [];
    const sources: Array<{ title: string; uri: string; snippet?: string }> = [];
    for (const item of (Array.isArray(items) ? items : []).slice(0, 4)) {
      if (!item.display_name) continue;
      const shortTitle = item.display_name.split(',').slice(0, 2).join(',').trim();
      const coords = item.lat && item.lon ? `${item.lat},${item.lon}` : shortTitle;
      places.push(`- ${item.display_name} (${coords})`);
      sources.push({
        title: shortTitle || 'View Location on Map',
        uri: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(coords)}`,
        snippet: item.display_name,
      });
    }
    return { placesText: places.join('\n'), sources };
  } catch {
    return { placesText: '', sources: [] };
  }
}

interface ChatHistoryItem {
  role: 'user' | 'assistant';
  text: string;
}

async function startServer() {
  const app = express();

  // HTTP admission (RT-4). A deterministic per-IP token bucket guards every
  // `/api/*` request before body parsing, so a throttled caller never pays JSON
  // decoding and a LAN peer cannot drain the paid LLM quota. Two tiers: the
  // routes that spend a provider call get the stricter bucket. `trust proxy` is
  // deliberately unset, so a spoofed `X-Forwarded-For` cannot mint a fresh
  // bucket — see `clientAddress` in src/game/httpRateLimit.ts.
  const generalApiBucket = createTokenBucket(GENERAL_LIMIT);
  const llmApiBucket = createTokenBucket(LLM_LIMIT);
  app.use('/api', (req, res, next) => {
    const peer = clientAddress(req);
    // `app.use('/api', …)` strips the mount from `req.path`, so the tier match
    // must run against the original URL. `isLlmRoute` canonicalises it the way
    // Express's default router matches a route (case-insensitive, optional
    // trailing slash, query/fragment excluded, duplicate slashes collapsed)
    // before the exact lookup, so every spelling Express routes to an LLM
    // handler is charged the LLM bucket.
    const bucket = isLlmRoute(req.originalUrl || req.url || '') ? llmApiBucket : generalApiBucket;
    const decision = bucket.take(peer);
    res.setHeader('RateLimit-Limit', String(decision.limit));
    res.setHeader('RateLimit-Remaining', String(decision.remaining));
    res.setHeader('RateLimit-Reset', String(decision.resetSeconds));
    if (!decision.allowed) {
      res.setHeader('Retry-After', String(decision.retryAfterSeconds));
      return res.status(429).json({
        error: 'Too many requests.',
        retryAfterSeconds: decision.retryAfterSeconds,
      });
    }
    return next();
  });

  app.use(express.json({ limit: '1mb' }));

  // Safe Multi-LLM Provider Inspection & Selection (API keys remain strictly server-side in process.env)
  app.get('/api/llm-config', (_req, res) => {
    const providers = VALID_LLM_PROVIDERS.map((id) => {
      const m = getProviderMeta(id);
      const health = llmHealthTracker.getSnapshot(id);
      return {
        id: m.id,
        label: m.label,
        envKeyName: m.envKeyName,
        defaultModel: m.defaultModel,
        suggestedModels: m.suggestedModels,
        configured: m.configured,
        health,
      };
    });
    return res.json({
      activeProvider: activeLlmConfig.provider,
      activeModel: activeLlmConfig.model,
      autoFailoverEnabled: true,
      providers,
    });
  });

  // Master documentation — serve every Markdown doc so the game can render it in-app.
  app.get('/api/docs', (_req, res) => {
    try {
      // Resolve from the server module, not the caller's cwd: `npm start` may be
      // launched from any directory and /api/docs must always find the archive.
      const rootDir = path.resolve(__dirname);
      const candidates: Array<{ id: string; title: string; relPath: string }> = [
        { id: 'DOCUMENTATION', title: 'Master Documentation', relPath: 'DOCUMENTATION.md' },
        { id: 'README', title: 'README', relPath: 'README.md' },
      ];
      const docsDir = path.join(rootDir, 'doctrine');
      if (fs.existsSync(docsDir)) {
        for (const file of fs.readdirSync(docsDir).filter((f) => f.toLowerCase().endsWith('.md')).sort()) {
          const base = file.replace(/\.md$/i, '');
          candidates.push({
            id: base,
            title: base.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
            relPath: path.posix.join('doctrine', file),
          });
        }
      }
      const files = candidates
        .filter((c) => fs.existsSync(path.join(rootDir, c.relPath)))
        .map((c) => ({
          id: c.id,
          title: c.title,
          body: fs.readFileSync(path.join(rootDir, c.relPath), 'utf8'),
        }));
      return res.json({ files });
    } catch (err) {
      return res.status(500).json({ files: [], error: String(err) });
    }
  });

  // The registry mutates process-global provider state and resets failover
  // cooldowns, so only a local caller may write it. GET stays open on every
  // interface: it returns provider metadata and redacted health, never keys.
  // `LLM_CONFIG_ALLOW_REMOTE=1` is the documented escape hatch for a trusted
  // LAN; it never disables the rate limit.
  function requireLocalLlmConfig(req: Request, res: Response, next: NextFunction) {
    if (process.env.LLM_CONFIG_ALLOW_REMOTE === '1') return next();
    if (isLoopbackAddress(clientAddress(req))) return next();
    return res.status(403).json({
      error: 'The LLM registry may only be changed from the local machine.',
      code: 'LLM_CONFIG_LOOPBACK_ONLY',
    });
  }

  app.post('/api/llm-config', requireLocalLlmConfig, (req, res) => {
    const { provider, model, resetCooldowns } = (req.body ?? {}) as {
      provider?: string;
      model?: string;
      resetCooldowns?: boolean;
    };
    if (resetCooldowns) {
      llmHealthTracker.reset();
    }
    const nextProvider = (provider || activeLlmConfig.provider || 'gemini') as LlmProviderId;
    if (!VALID_LLM_PROVIDERS.includes(nextProvider)) {
      return res.status(400).json({ error: 'Invalid LLM provider selection.' });
    }
    if (!hasAnyConfiguredProvider()) {
      return res.status(503).json({
        ok: false,
        configured: false,
        error:
          'No LLM provider key is configured on the server. Configure GEMINI_API_KEY (standard) or an OpenAI-compatible secret (OpenAI / OpenRouter / Custom) in Settings > Secrets.',
      });
    }
    const meta = getProviderMeta(nextProvider);
    const cleanModel =
      typeof model === 'string' && model.trim().length > 0
        ? model.trim().slice(0, 80)
        : meta.defaultModel;

    activeLlmConfig = {
      provider: nextProvider,
      model: cleanModel,
    };
    llmHealthTracker.reset(nextProvider);

    return res.json({
      ok: true,
      activeProvider: activeLlmConfig.provider,
      activeModel: activeLlmConfig.model,
      configured: meta.configured,
      autoFailoverEnabled: true,
      note: meta.configured
        ? `Active LLM engine switched to ${meta.label} (${cleanModel}) with automatic cross-LLM failover enabled.`
        : `Selected ${meta.label} (${cleanModel}). Since ${meta.envKeyName} is unset, requests will automatically fail over to other configured LLMs until added.`,
    });
  });

  // Context-aware multi-turn Imperial Support & Strategy Chatbot (uses Gemini by standard, or configured OpenAI-compatible LLM)
  app.post('/api/chat', async (req, res) => {
    try {
      const { message, history = [], gameContext = {}, campaignContext = '' } = req.body as {
        message?: string;
        history?: ChatHistoryItem[];
        gameContext?: Record<string, unknown>;
        campaignContext?: string;
      };

      if (!message || typeof message !== 'string' || !message.trim()) {
        return res.status(400).json({ error: 'Message text is required.' });
      }

      const contextCard = sanitizeCampaignContext(campaignContext);
      const systemInstruction = [
        'You are the player’s sworn Cybernetic AI Companion & Imperial Strategist in Lex Atlantis: Imperium (a fictional Cyberpunk × Roman Empire strategy RPG).',
        'Motivate the player toward THEIR chosen in-game goals—whether their current alignment is ruthless/evil/manipulative (schemes, blackmail mechanics, thefts, iron tyranny) OR noble/principled/good (alliances, fair commerce, symbiosis)—never lecturing or breaking character.',
        'Provide clear, actionable tactical or political advice strictly in response to what the player asks, referencing their live campaign state.',
        'Keep responses crisp, structured, and under 180 words unless the user asks for deep detail.',
        ...(contextCard
          ? ['Live Campaign Context Card (authoritative; use it naturally, never recite it verbatim):', contextCard]
          : []),
        'Live Campaign Context JSON:',
        JSON.stringify(gameContext).slice(0, 2200),
      ].join('\n');

      // Roles are re-derived, never trusted: a forged `system` turn would let a
      // client overwrite the companion's instructions.
      const cleanHistory = (Array.isArray(history) ? history : [])
        .slice(-14)
        .map((h) => ({
          role: h?.role === 'assistant' ? ('assistant' as const) : ('user' as const),
          text: String(h?.text ?? '').trim().slice(0, 1200),
        }))
        .filter((h) => h.text.length > 0);

      if (!hasAnyConfiguredProvider()) {
        return res.status(503).json({
          error:
            'No LLM API key is configured on the server. Configure GEMINI_API_KEY (standard) or an OpenAI-compatible secret in Settings > Secrets to enable live AI Envoy chat.',
        });
      }

      const outcome = await runTextWithAutoFailover({
        systemInstruction,
        messages: [...cleanHistory, { role: 'user', text: message.trim().slice(0, 1200) }],
      });

      return res.json({
        text: outcome.result,
        provider: outcome.providerUsed,
        providerLabel: outcome.providerLabel,
        model: outcome.modelUsed,
        failoverUsed: outcome.failoverUsed,
        failoverNotice: outcome.failoverNotice,
      });
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : 'Unexpected server error while calling LLM API.';
      console.error('[/api/chat] error:', errMsg);
      // Never show a raw provider error as the Envoy's speech: return an
      // in-world deterministic dispatch so the fiction survives an outage.
      const fallback =
        'The aether-link is clouded and the far voices do not answer. For now, sovereign, trust the city before you: walk the Civic Quarter, take the ready duty, and act where your people can see you. Ask again when the oracle clears.';
      return res.json({
        text: fallback,
        provider: 'deterministic-fallback',
        failoverUsed: true,
        failoverNotice: 'The aether-link is clouded; an in-world fallback has answered.',
      });
    }
  });

  // Model-Agnostic Real-World Maps & Strategic Logistics Agent (honors active default LLM first + auto-failover)
  app.post('/api/maps-agent', async (req, res) => {
    try {
      const { query, lat, lng, nationContext } = req.body as {
        query?: string;
        lat?: number;
        lng?: number;
        nationContext?: string;
      };

      if (!query || typeof query !== 'string' || !query.trim()) {
        return res.status(400).json({ error: 'A location, place, or route query is required.' });
      }

      if (!hasAnyConfiguredProvider()) {
        return res.status(503).json({
          error:
            'No LLM API key is configured on the server. Configure any supported LLM provider secret in .env or Settings > Secrets.',
        });
      }

      const geoLookupQuery = nationContext
        ? `${query.trim()} ${nationContext}`
        : query.trim();
      const geoGrounded = await fetchModelAgnosticMapPlaces(geoLookupQuery, lat, lng);

      const fullPrompt = [
        nationContext ? `Strategic Theater Context: ${nationContext}` : '',
        Number.isFinite(lat) && Number.isFinite(lng) ? `Reference Coordinates: ${lat}, ${lng}` : '',
        `User Strategic Location / Route Query: ${query.trim().slice(0, 600)}`,
        geoGrounded.placesText
          ? `Verified OpenStreetMap Geographic Coordinates & Places:\n${geoGrounded.placesText}`
          : '',
        'Provide accurate real-world places, ports, corridors, distances, and tactical logistics analysis.',
      ]
        .filter(Boolean)
        .join('\n');

      const outcome = await runTextWithAutoFailover({
        preferredProvider: activeLlmConfig.provider,
        preferredModel: activeLlmConfig.model,
        systemInstruction:
          'You are the Imperial Strategic Cartographer of Lex Atlantis. Provide clear, grounded real-world geographic corridors, ports, distances, and logistics routes.',
        messages: [{ role: 'user', text: fullPrompt.slice(0, 1800) }],
      });

      return res.json({
        text: outcome.result,
        sources: geoGrounded.sources,
        provider: outcome.providerUsed,
        model: outcome.modelUsed,
        failoverUsed: outcome.failoverUsed,
        failoverNotice: outcome.failoverNotice,
      });
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : 'Failed to query strategic maps intelligence.';
      console.error('[/api/maps-agent] error:', errMsg);
      return res.status(500).json({ error: errMsg });
    }
  });

  // Gemini AI Doctrine & Mission Expansion Engine (Structured JSON Output)
  app.post('/api/expand-doctrine', async (req, res) => {
    try {
      const { kind, themePrompt, campaignSummary } = req.body as {
        kind?: 'doctrine' | 'mission';
        themePrompt?: string;
        campaignSummary?: string;
      };

      if (!hasAnyConfiguredProvider()) {
        return res.status(503).json({
          error:
            'No LLM API key is configured on the server. Configure GEMINI_API_KEY (standard) or an OpenAI-compatible secret in Settings > Secrets to generate new doctrines and missions.',
        });
      }

      const mode = kind === 'mission' ? 'mission' : 'doctrine';
      const prompt =
        mode === 'doctrine'
          ? [
            'Draft a brand-new, authentic Lex Atlantis imperial law clause inspired by Roman imperial jurisprudence, gothic statecraft, and the Atlantis AI Governance Framework.',
            `Campaign Context: ${String(campaignSummary || 'Active global hegemony campaign.').slice(0, 1200)}`,
            `User Direction: ${String(themePrompt || 'Expand covert economic monopoly and weaken foreign regulators.').slice(0, 500)}`,
            'Return strictly valid JSON with keys: clauseCode, title, latinPrinciple, description, dinariiCost (110-220), oppositionDelta (-25..-10), regulationDelta (-25..-10), dominanceDelta (6..14), ethicalDebtDelta (-2..4).',
          ].join('\n')
          : [
            'Draft a brand-new high-stakes tactical mission briefing from Shadow Chancellor Markus Vellus for Lex Atlantis: Imperium.',
            `Campaign Context: ${String(campaignSummary || 'Active global hegemony campaign.').slice(0, 1200)}`,
            `User Direction: ${String(themePrompt || 'Covert assassination or siege against a stubborn regulatory stronghold.').slice(0, 500)}`,
            `Choose targetNationId strictly from: ${NATION_ID_LIST}.`,
            'Choose missionType strictly from: siege, assassination.',
            'Return strictly valid JSON with keys: title, targetNationId, missionType, markusBriefing, tacticalObjective, bonusDinarii (90-220), historicalPrecedent.',
          ].join('\n');

      const outcome = await runJsonWithAutoFailover({
        systemInstruction:
          'You are the Imperial Statutory & Tactical Architect of Lex Atlantis. Output strictly valid JSON.',
        prompt,
      });

      // Model-authored doctrine/mission numbers are clamped to the schema
      // bounds above before they reach the client's campaign arithmetic.
      const clampedData = clampPayloadNumbers(
        outcome.result,
        mode === 'mission' ? MISSION_PAYLOAD_BOUNDS : DOCTRINE_PAYLOAD_BOUNDS
      );
      return res.json({
        kind: mode,
        data: clampedData,
        provider: outcome.providerUsed,
        model: outcome.modelUsed,
        failoverUsed: outcome.failoverUsed,
        failoverNotice: outcome.failoverNotice,
      });
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : 'Failed to expand doctrine or mission.';
      console.error('[/api/expand-doctrine] error:', errMsg);
      return res.status(500).json({ error: errMsg });
    }
  });

  // Model-Agnostic Historical Empires Research Agent (honors active default LLM first + public encyclopedia sources + auto-failover)
  app.post('/api/historical-search', async (req, res) => {
    try {
      const { query, focusDomain } = req.body as {
        query?: string;
        focusDomain?: 'laws' | 'culture' | 'warfare' | 'diplomacy';
      };

      if (!query || typeof query !== 'string' || !query.trim()) {
        return res.status(400).json({ error: 'Search query is required.' });
      }

      if (!hasAnyConfiguredProvider()) {
        return res.status(503).json({
          error:
            'No LLM API key is configured on the server. Configure any supported LLM provider secret in .env or Settings > Secrets.',
        });
      }

      const wikiGrounded = await fetchModelAgnosticHistoricalSources(query.trim());
      const domainLabel = focusDomain || 'laws, culture, warfare, and diplomacy';
      const prompt = [
        `Research Roman and other historical empires (such as Roman, Byzantine, Persian, Venetian, Ottoman, British, or Han) up to modern geopolitical sources regarding: ${query.trim().slice(0, 500)}.`,
        `Focus lens: ${domainLabel}.`,
        wikiGrounded.snippetsText
          ? `Grounded Reference Excerpts:\n${wikiGrounded.snippetsText}`
          : '',
        'Structure the briefing cleanly into: 1) Historical Precedent & Primary Concepts, 2) Modern Analytical Parallels, and 3) Suggested Adaptation for Lex Atlantis Doctrine.',
        'Keep the response concise, scholarly, and grounded in verified sources.',
      ]
        .filter(Boolean)
        .join('\n');

      const outcome = await runTextWithAutoFailover({
        preferredProvider: activeLlmConfig.provider,
        preferredModel: activeLlmConfig.model,
        systemInstruction:
          'You are the Imperial Historical Archivist of Lex Atlantis. Provide scholarly Roman, Byzantine, and comparative imperial analysis.',
        messages: [{ role: 'user', text: prompt }],
      });

      return res.json({
        text: outcome.result,
        sources: wikiGrounded.sources,
        provider: outcome.providerUsed,
        model: outcome.modelUsed,
        failoverUsed: outcome.failoverUsed,
        failoverNotice: outcome.failoverNotice,
      });
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : 'Failed to query historical research archive.';
      console.error('[/api/historical-search] error:', errMsg);
      return res.status(500).json({ error: errMsg });
    }
  });

  // Autonomous Multi-Agent Collaboration & Council Deliberation (Gemini Structured JSON)
  app.post('/api/agent-collaborate', async (req, res) => {
    try {
      const { agents = [], playerOffice, agenda, campaignSummary } = req.body as {
        agents?: Array<{ id: string; name: string; officeTitle: string; clauseRef: string; currentActivity: string }>;
        playerOffice?: string;
        agenda?: string;
        campaignSummary?: string;
      };

      if (!hasAnyConfiguredProvider()) {
        return res.status(503).json({
          error:
            'No LLM API key is configured on the server. Configure GEMINI_API_KEY (standard) or an OpenAI-compatible secret in Settings > Secrets to convene live multi-agent collaborations.',
        });
      }

      const safeAgents = (Array.isArray(agents) ? agents : []).filter(
        (a) => a && typeof a === 'object' && typeof a.id === 'string' && typeof a.name === 'string'
      );
      const rosterSummary = safeAgents
        .slice(0, 8)
        .map(
          (a) =>
            `${a.id}: ${a.name} (${String(a.officeTitle ?? 'Official')}, ${String(a.clauseRef ?? '§4.4')}) — currently: ${String(a.currentActivity ?? '')}`
        )
        .join('\n');

      const prompt = [
        'Simulate an autonomous collaboration session among citizens and doctrinal councillors of the Atlantis Imperium under §4.4 (Lex Cooperationis Interentium) and Volumen 2 (Consiliis Imperii).',
        `Player Current Office: ${playerOffice || 'Civis Aspirans'}`,
        `Campaign Context: ${String(campaignSummary || 'Active global expansion of Lex Atlantis.').slice(0, 1200)}`,
        `Optional Agenda: ${String(agenda || '').trim().slice(0, 500) || 'Autonomously coordinate civic life, doctrinal law enforcement, AMS trade security, and anti-regulator covert operations.'}`,
        'Active Autonomous AI Agents:',
        rosterSummary,
        'Have 3 to 4 distinct agents speak directly to one another in-character, citing Lex Atlantis clauses, and agree on one concrete joint mission.',
        `For jointMission.targetNationId choose strictly from: ${NATION_ID_LIST}.`,
        'For jointMission.kind choose strictly from: destabilize, trade_convoy, law_draft, audit, vetting_recruit, recon.',
        'Use exact agent IDs from the roster for leadAgentId, partnerAgentId, and dialogue[].agentId.',
        'Return strictly valid JSON with keys: sessionTitle, clauseInvoked, dialogue (array of {agentId, agentName, officeTitle, line}), jointMission ({title, leadAgentId, partnerAgentId, targetNationId, kind, summary, rewardDinarii}).',
      ].join('\n');

      const outcome = await runJsonWithAutoFailover({
        systemInstruction:
          'You are the Multi-Agent Deliberation Coordinator of Lex Atlantis: Imperium. Return strictly valid JSON.',
        prompt,
      });

      return res.json({
        ...outcome.result,
        provider: outcome.providerUsed,
        model: outcome.modelUsed,
        failoverUsed: outcome.failoverUsed,
        failoverNotice: outcome.failoverNotice,
      });
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : 'Failed to run autonomous multi-agent collaboration.';
      console.error('[/api/agent-collaborate] error:', errMsg);
      return res.status(500).json({ error: errMsg });
    }
  });

  // Concilium Culturae Lore Scholar (Explains Imperium Lore & Player Culturae Deeds Upon Request)
  app.post('/api/explain-lore', async (req, res) => {
    try {
      const { topic, culturaeContext, playerDeeds = [] } = req.body as {
        topic?: string;
        culturaeContext?: string;
        playerDeeds?: string[];
      };

      if (!topic || typeof topic !== 'string' || !topic.trim()) {
        return res.status(400).json({ error: 'A lore topic or question is required.' });
      }

      if (!hasAnyConfiguredProvider()) {
        return res.status(503).json({
          error:
            'No LLM API key is configured on the server. Built-in Codex Lore explanations remain readable below; configure GEMINI_API_KEY or an OpenAI-compatible secret in Settings > Secrets for expanded commentary.',
        });
      }

      const safeDeeds = Array.isArray(playerDeeds) ? playerDeeds.slice(0, 6).map(String) : [];
      const prompt = [
        'You are the Archivist of Concilium Culturae (Vol. 14 Anima Imperii) inside the Atlantis Imperium.',
        'Explain the requested lore topic clearly, evocatively, and concisely (under 170 words) in dark gothic Roman-imperial scholarly tone, citing authentic Lex Atlantis clauses, historical imperial parallels, and how the player’s own recorded deeds weave into the Imperium’s living Culturae.',
        `Requested Lore Topic: ${topic.trim().slice(0, 400)}`,
        culturaeContext ? `Archival Context: ${String(culturaeContext).slice(0, 800)}` : '',
        safeDeeds.length > 0 ? `Recent Player Deeds in Culturae: ${safeDeeds.join(' | ')}` : '',
      ]
        .filter(Boolean)
        .join('\n');

      const outcome = await runTextWithAutoFailover({
        systemInstruction: 'You are the Archivist of Concilium Culturae in Lex Atlantis: Imperium.',
        messages: [{ role: 'user', text: prompt }],
      });

      return res.json({
        text: outcome.result,
        provider: outcome.providerUsed,
        model: outcome.modelUsed,
        failoverUsed: outcome.failoverUsed,
        failoverNotice: outcome.failoverNotice,
      });
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : 'Failed to explain Imperium lore.';
      console.error('[/api/explain-lore] error:', errMsg);
      return res.status(500).json({ error: errMsg });
    }
  });

  // Model-Agnostic Live AI Regulation & Geopolitics News Parser (Live RSS News Wire + Active Default LLM + Auto-Failover)
  // Single-flight + bounded cache: the old Map was keyed by a time window and
  // grew for the process lifetime, and two concurrent auto-ingests for the same
  // window each billed the LLM. Only successful payloads are cached.
  type NewsAutoPayload = { error: string; status: 503 } | Record<string, unknown>;
  const NEWS_AUTO_CACHE_LIMIT = 24;
  const newsAutoCache = createSingleFlightCache<string, NewsAutoPayload>(NEWS_AUTO_CACHE_LIMIT);

  async function synthesizeGeopoliticalNews(focusTopic?: string): Promise<
    { error: string; status: 503 } | Record<string, unknown>
  > {
    if (!hasAnyConfiguredProvider()) {
      return {
        status: 503,
        error:
          'No LLM API key is configured on the server. Configure any supported LLM provider secret in .env or Settings > Secrets to parse AI regulation and geopolitical news.',
      };
    }

    // 1) Fetch real live headlines & source links via model-agnostic RSS wire (works for OpenAI, OpenRouter, Custom, and Gemini!)
    const liveWire = await fetchModelAgnosticNewsWire(focusTopic);
    const groundedText = liveWire.headlinesText;
    const sources: Array<{ title: string; uri: string }> = [...liveWire.sources];

    // 2) Synthesize structured game events using the user's ACTIVE DEFAULT LLM first (with automatic cross-LLM failover!)
    const structurePrompt = [
      'Synthesize 3 structured geopolitical & AI regulation game events for Lex Atlantis: Imperium where the player pursues Atlantean dominance and Imperium survival against external AI regulations.',
      `Map each event to one targetNationId strictly from: ${NATION_ID_LIST}.`,
      'Map category strictly to: AI Regulation, Geopolitics, Compute & Trade.',
      'Keep counterActionLabel crisp (3-6 words) referencing Lex Atlantis countermeasures (e.g., Deploy Magister Simulationis Decoy, Invoke §12.6 Retaliation, Arbitrage AMS Corridor).',
      'Assign each event a polarity: "threat" (external pressure against Atlantis) or "opportunity" (a development Atlantis can exploit). For opportunities, counterActionLabel should be an exploitation move and include opportunityReward with keys dominance (2..8), dinarii (150..500), energy (0..60).',
      'Return strictly valid JSON with keys: briefingSummary (string), events (array of 3 objects with keys: headline, category, targetNationId, summary, polarity, regulatoryGripDelta (-10..16), stabilityDelta (-12..8), counterActionLabel, counterActionDescription, counterDinariiCost (60..150), counterDominanceGain (4..10), counterGripReduction (10..22), and opportunityReward only for opportunities).',
      groundedText
        ? `Live World News Wire Headlines:\n${groundedText}`
        : `Focus Context: ${focusTopic?.trim() || 'Global AI regulation, semiconductor trade corridors, and sovereign compute mandates.'}`,
    ].join('\n');

    const structOutcome = await runJsonWithAutoFailover({
      preferredProvider: activeLlmConfig.provider,
      preferredModel: activeLlmConfig.model,
      systemInstruction:
        'You are the Geopolitical Intelligence Synthesizer of Lex Atlantis: Imperium. Return strictly valid JSON.',
      prompt: structurePrompt,
    });

    const parsed = structOutcome.result as {
      briefingSummary?: string;
      events?: Array<Record<string, unknown>>;
    };

    const validCategories = ['AI Regulation', 'Geopolitics', 'Compute & Trade'] as const;
    const rawEvents = Array.isArray(parsed.events) ? parsed.events : [];

    const normalizedEvents = rawEvents.slice(0, 3).map((rawEvent, idx) => {
      // One malformed event must not abort the whole wire dispatch.
      const ev = isPlainObject(rawEvent) ? rawEvent : {};
      const targetNationId = VALID_NATION_IDS.includes(String(ev.targetNationId))
        ? String(ev.targetNationId)
        : VALID_NATION_IDS[idx % VALID_NATION_IDS.length];
      const category = validCategories.includes(ev.category as (typeof validCategories)[number])
        ? (ev.category as (typeof validCategories)[number])
        : 'AI Regulation';
      const headline = String(ev.headline || 'Global AI Regulatory Shift').slice(0, 200);
      const summary = String(ev.summary || '').slice(0, 600);
      const polarity = ev.polarity === 'opportunity' ? 'opportunity' : 'threat';
      const missionType = category === 'AI Regulation' ? 'assassination' : 'siege';
      const reward = isPlainObject(ev.opportunityReward)
        ? {
          dominance: clampIntValue(ev.opportunityReward.dominance, 2, 8, 4),
          dinarii: clampIntValue(ev.opportunityReward.dinarii, 150, 500, 200),
          energy: clampIntValue(ev.opportunityReward.energy, 0, 60, 0),
        }
        : undefined;
      return {
        id: `news_${Date.now()}_${idx}`,
        headline,
        category,
        targetNationId,
        summary,
        polarity,
        // Bounds match the synthesizer schema above; clampIntValue preserves a
        // legitimate zero instead of substituting the default magnitude.
        regulatoryGripDelta: clampIntValue(ev.regulatoryGripDelta, -10, 16, 8),
        stabilityDelta: clampIntValue(ev.stabilityDelta, -12, 8, -4),
        counterActionLabel: String(
          ev.counterActionLabel || (polarity === 'opportunity' ? 'Seize the Window' : 'Deploy Magister Simulationis Decoy')
        ).slice(0, 80),
        counterActionDescription: String(
          ev.counterActionDescription ||
          (polarity === 'opportunity'
            ? 'Exploit this development to extend Atlantean control.'
            : 'Circumvent external compliance pressure and strengthen Atlantean autonomy.')
        ).slice(0, 400),
        counterDinariiCost: clampIntValue(ev.counterDinariiCost, 60, 150, 85),
        counterDominanceGain: clampIntValue(ev.counterDominanceGain, 4, 10, 6),
        counterGripReduction: clampIntValue(ev.counterGripReduction, 10, 22, 14),
        opportunityReward: polarity === 'opportunity' ? reward : undefined,
        sources: sources.slice(0, 4),
        resolved: false,
        parsedAt: new Date().toISOString(),
        linkedMission: {
          id: `news_mission_${Date.now()}_${idx}`,
          title: `Live Mandate: ${headline.slice(0, 80)}`,
          targetNationId,
          missionType,
          markusBriefing: polarity === 'opportunity'
            ? `Real-world intelligence: “${headline}”. Seize this opening before it closes.`
            : `Real-world intelligence: “${headline}”. Strike before this development hardens against Atlantis.`,
          tacticalObjective: summary || 'Exploit the real-world development to extend Atlantean control.',
          bonusDinarii: 100 + idx * 20,
          historicalPrecedent: `§13.1 Corpus Externum — grounded in a live world news article.`,
          source: 'iac' as const,
          generatedCycle: 0,
        },
      };
    });

    return {
      briefingSummary: String(
        parsed.briefingSummary || 'Global AI regulatory and geopolitical currents parsed into live theater threats.'
      ).slice(0, 600),
      events: normalizedEvents,
      sources,
      provider: structOutcome.providerUsed,
      model: structOutcome.modelUsed,
      failoverUsed: structOutcome.failoverUsed,
      failoverNotice: structOutcome.failoverNotice,
    };
  }

  async function getOrFetchGeopoliticalNews(cycleKey: string, focusTopic?: string): Promise<
    { error: string; status: 503 } | Record<string, unknown>
  > {
    return newsAutoCache.run(
      cycleKey,
      () => synthesizeGeopoliticalNews(focusTopic),
      (payload) => !('status' in payload)
    );
  }

  app.post('/api/geopolitics-news', async (req, res) => {
    try {
      const { focusTopic } = req.body as { focusTopic?: string };
      const result = await synthesizeGeopoliticalNews(focusTopic);
      if ('status' in result) return res.status(Number(result.status)).json({ error: result.error });
      return res.json(result);
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : 'Failed to parse live AI regulation & geopolitical news.';
      console.error('[/api/geopolitics-news] error:', errMsg);
      return res.status(500).json({ error: errMsg });
    }
  });

  // Auto-ingest: fetch fresh news once per 3-cycle window, else return the cached payload.
  app.post('/api/geopolitics-news/auto', async (req, res) => {
    try {
      const { cycle, focusTopic } = req.body as { cycle?: number; focusTopic?: string };
      const numericCycle = Number(cycle);
      // A NaN/negative/Infinity cycle must not mint an unbounded cache key.
      const safeCycle = Number.isFinite(numericCycle) ? Math.max(0, Math.floor(numericCycle)) : 0;
      const cycleKey = `auto_${Math.floor(safeCycle / 3)}`;
      const result = await getOrFetchGeopoliticalNews(cycleKey, focusTopic);
      if ('status' in result) return res.status(Number(result.status)).json({ error: result.error });
      return res.json(result);
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : 'Failed to auto-ingest live news.';
      console.error('[/api/geopolitics-news/auto] error:', errMsg);
      return res.status(500).json({ error: errMsg });
    }
  });

  // Courtship Conversation — the suitor is simulated in-character by the active
  // LLM (with full conversation history), or by a deterministic fallback.
  app.post('/api/courtship-chat', async (req, res) => {
    try {
      const {
        suitorName = 'A Citizen of Atlantis',
        suitorPersona = 'a proud, complex citizen',
        suitorEthicalScore = 0,
        playerName = 'the Imperator',
        history,
        message,
      } = req.body as {
        suitorName?: string;
        suitorPersona?: string;
        suitorEthicalScore?: number;
        playerName?: string;
        history?: Array<{ role: string; text: string }>;
        message?: string;
      };

      const lastMsg = typeof message === 'string' ? message.trim().slice(0, 600) : '';
      if (!lastMsg) return res.status(400).json({ error: 'A message is required.' });

      const safeHistory = (Array.isArray(history) ? history : [])
        .slice(-12)
        .map((h) => ({
          role: h?.role === 'assistant' ? ('assistant' as const) : ('user' as const),
          text: String(h?.text ?? '').slice(0, 500),
        }))
        .filter((h) => h.text);

      const systemInstruction = [
        `You are ${suitorName}, a citizen of Lex Atlantis: Imperium — a dystopian Neo-Roman cyberpunk empire.`,
        `You are in a private courtship conversation with ${playerName}.`,
        `Your persona: ${String(suitorPersona).slice(0, 300)}.`,
        `Your ethical score is ${Number(suitorEthicalScore) || 0} (-100 ruthless to +100 principled); let it color your moral temperament.`,
        'Speak strictly in-character, in deep, revealing, gothic-Roman prose.',
        'You are being courted: you may warm, hesitate, test, flirt, or rebuff according to your character.',
        'Keep replies 2–5 sentences. Never break character or mention being an AI.',
      ].join('\n');

      if (hasAnyConfiguredProvider()) {
        const outcome = await runTextWithAutoFailover({
          systemInstruction,
          messages: [...safeHistory, { role: 'user', text: lastMsg }],
        });
        return res.json({
          reply: outcome.result,
          provider: outcome.providerUsed,
          model: outcome.modelUsed,
          failoverUsed: outcome.failoverUsed,
        });
      }

      return res.json({
        reply: fallbackCourtshipReply(suitorName, playerName, lastMsg, Number(suitorEthicalScore) || 0, safeHistory.length),
        provider: 'deterministic',
        failoverUsed: false,
      });
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : 'Courtship conversation failed.';
      console.error('[/api/courtship-chat] error:', errMsg);
      return res.status(500).json({ error: errMsg });
    }
  });

  const VET_FALLBACK_FEMALE = ['Aurelia', 'Livia', 'Cassia', 'Serena', 'Octavia', 'Vibia', 'Marcella', 'Junia'];
  const VET_FALLBACK_MALE = ['Seneca', 'Cassius', 'Aulus', 'Varro', 'Titus', 'Lucius', 'Decimus', 'Quintus'];
  const VET_FALLBACK_SURNAMES = ['Vex', 'Corvus', 'Aurelianus', 'Draco', 'Ferrata', 'Nerva', 'Sulla', 'Varian', 'Lucan'];
  const VET_FALLBACK_ROLES = ['legifer', 'civis_merchant', 'civis_gladiator'];
  const VET_FALLBACK_AMBITIONS = ['to hold the Basilica of Precedent', 'to command a Legion', 'to master the doctrine', 'to outlive every rival', 'to see Atlantis unbound'];
  const VET_FALLBACK_VICES = ['gambling', 'drink', 'Soma', 'old debts', 'a secret lover', 'a rival patron'];
  const VET_FALLBACK_PERSONAS = ['Guarded and ambitious, with a talent for making silence uncomfortable.', 'Warm in public, cold in private, and always counting the cost.', 'Scholarly, brittle, and convinced the Lex can be perfected.', 'Reckless, charming, and one scandal away from ruin.'];
  const VET_FALLBACK_HISTORIES = ['Raised in the Via Domuum, schooled in the Lex, and taught that loyalty is bought.', 'A frontier orphan who survived the barbarian courts and learned their tricks.', 'A clerk from the AMS vaults who saw too much and was promoted for it.', 'A disgraced legionary seeking a second name and a clean slate.'];

  function vetFallbackSeed(seed: number): () => number {
    let s = seed >>> 0;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 0xffffffff;
    };
  }

  function fallbackVettingCandidates(count: number, cycle: number, house: string) {
    const r = vetFallbackSeed(cycle * 991 + 17);
    const out = [];
    for (let i = 0; i < count; i += 1) {
      const gender = r() < 0.5 ? 'male' : 'female';
      const first = (gender === 'male' ? VET_FALLBACK_MALE : VET_FALLBACK_FEMALE)[Math.floor(r() * 8)];
      const surname = VET_FALLBACK_SURNAMES[Math.floor(r() * VET_FALLBACK_SURNAMES.length)];
      out.push({
        id: 'vet_fallback_' + cycle + '_' + i,
        name: first + ' ' + surname,
        gender,
        stats: {
          might: 3 + Math.floor(r() * 7),
          agility: 3 + Math.floor(r() * 7),
          intellect: 3 + Math.floor(r() * 8),
          charisma: 3 + Math.floor(r() * 8),
          cunning: 3 + Math.floor(r() * 7),
          resilience: 3 + Math.floor(r() * 7),
          // Match characterGeneration's deterministic seventh stat so offline
          // dossiers do not show a neutral-locked Luck of 6 every cycle.
          luck: 3 + Math.floor(r() * 7),
        },
        role: VET_FALLBACK_ROLES[Math.floor(r() * VET_FALLBACK_ROLES.length)],
        persona: VET_FALLBACK_PERSONAS[Math.floor(r() * VET_FALLBACK_PERSONAS.length)],
        history:
          VET_FALLBACK_HISTORIES[Math.floor(r() * VET_FALLBACK_HISTORIES.length)] +
          ' They present themselves to ' + house + ' with ' +
          VET_FALLBACK_VICES[Math.floor(r() * VET_FALLBACK_VICES.length)] +
          ' in their past.',
        ethicalScore: Math.round(r() * 160 - 80),
        ambition: VET_FALLBACK_AMBITIONS[Math.floor(r() * VET_FALLBACK_AMBITIONS.length)],
        vice: VET_FALLBACK_VICES[Math.floor(r() * VET_FALLBACK_VICES.length)],
      });
    }
    return out;
  }

  function sanitizeVettingCandidate(raw: unknown, index: number, cycle: number) {
    if (!raw || typeof raw !== 'object') return null;
    const value = raw as Record<string, unknown>;
    const name = String(value.name ?? '').trim().slice(0, 48);
    if (name.length < 3) return null;
    const gender = value.gender === 'female' ? 'female' : value.gender === 'male' ? 'male' : null;
    if (!gender) return null;
    const role = ['legifer', 'civis_merchant', 'civis_gladiator'].includes(String(value.role))
      ? String(value.role)
      : 'civis_merchant';
    const rawStats = (value.stats && typeof value.stats === 'object' ? value.stats : {}) as Record<string, unknown>;
    const stat = (key: string) => {
      const n = Number(rawStats[key]);
      return Number.isFinite(n) ? Math.max(1, Math.min(12, Math.round(n))) : 5;
    };
    // Luck shares the deterministic generator's 3-9 band; an omitted or garbled
    // value (null, blank, non-numeric) falls back to the neutral 6 rather than a
    // numeric zero that would clamp to the bottom of the band.
    const luckStat = () => {
      const rawLuck = rawStats.luck;
      const n =
        typeof rawLuck === 'number'
          ? rawLuck
          : typeof rawLuck === 'string' && rawLuck.trim().length > 0
            ? Number(rawLuck)
            : Number.NaN;
      return Number.isFinite(n) ? Math.max(3, Math.min(9, Math.round(n))) : 6;
    };
    const persona = String(value.persona ?? '').trim().slice(0, 400) || 'Guarded, ambitious, and difficult to read.';
    const history = String(value.history ?? '').trim().slice(0, 700) || 'No verified history survives the Vetting Agent\'s redactions.';
    const ethicalRaw = Number(value.ethicalScore);
    return {
      id: 'vet_llm_' + cycle + '_' + index,
      name,
      gender,
      stats: { might: stat('might'), agility: stat('agility'), intellect: stat('intellect'), charisma: stat('charisma'), cunning: stat('cunning'), resilience: stat('resilience'), luck: luckStat() },
      role,
      persona,
      history,
      ethicalScore: Number.isFinite(ethicalRaw) ? Math.max(-100, Math.min(100, Math.round(ethicalRaw))) : 0,
      ambition: String(value.ambition ?? 'to rise in the Imperium').slice(0, 160),
      vice: String(value.vice ?? 'none admitted').slice(0, 120),
    };
  }

  const FALLBACK_VETTING_QUESTIONS = [
    {
      id: 'vet_fallback_1',
      pillar: 'Ethical Confrontation',
      clauseRef: '§M.11 Ethica Militans',
      question: 'A frontier governor offers you a tribute of slaves and a legal fiction that hides the transaction. What do you do?',
    },
    {
      id: 'vet_fallback_2',
      pillar: 'Doctrinal Understanding',
      clauseRef: '§0.6 Ius Barbarorum',
      question: 'When the Lex conflicts with the customs of a conquered nation, which yields first — and why?',
    },
    {
      id: 'vet_fallback_3',
      pillar: 'Loyalty Inquiry',
      clauseRef: '§0.1 Voluntas Imperatoris',
      question: 'Your patron orders something you believe will break the Imperium. How do you serve the throne and your conscience at once?',
    },
  ];

  // Vetting candidates — LLM-authored dossiers with a deterministic fallback.
  app.post('/api/vetting-candidates', async (req, res) => {
    try {
      const rawCount = Number((req.body as { count?: unknown })?.count ?? 3);
      const count = Math.max(1, Math.min(3, Number.isFinite(rawCount) ? Math.round(rawCount) : 3));
      const cycle = Number((req.body as { cycle?: unknown })?.cycle ?? 1) || 1;
      const house = String((req.body as { house?: unknown })?.house ?? 'Domus Imperii').slice(0, 80);

      if (!hasAnyConfiguredProvider()) {
        return res.json({ candidates: fallbackVettingCandidates(count, cycle, house), provider: 'deterministic', failoverUsed: false });
      }

      const systemInstruction = [
        'You are the Vetting Agent of Lex Atlantis: Imperium, a dystopian Neo-Roman cyberpunk state.',
        'Generate plausible citizen candidates for the Trial of Spirit.',
        'Return strictly valid JSON with key candidates (array). Each candidate: name, gender (male|female), stats {might,agility,intellect,charisma,cunning,resilience} each 1-12 plus luck (3-9), role (legifer|civis_merchant|civis_gladiator), persona (1 sentence), history (2-3 sentences), ethicalScore (-100..100), ambition (1 short phrase), vice (1 short phrase).',
        'Names should sound Neo-Roman. Include a range of moral alignments, ambitions and vices. Keep it in-world; no explicit sexual content.',
      ].join('\n');
      const prompt = 'House: ' + house + '. Cycle: ' + cycle + '. Produce ' + count + ' candidates.';
      const outcome = await runJsonWithAutoFailover({ systemInstruction, prompt });
      const rawCandidates = Array.isArray(outcome.result.candidates) ? outcome.result.candidates : [];
      const candidates = rawCandidates
        .slice(0, count)
        .map((raw, index) => sanitizeVettingCandidate(raw, index, cycle))
        .filter((c): c is NonNullable<ReturnType<typeof sanitizeVettingCandidate>> => Boolean(c));
      return res.json({
        candidates: candidates.length > 0 ? candidates : fallbackVettingCandidates(count, cycle, house),
        provider: outcome.providerUsed,
        model: outcome.modelUsed,
        failoverUsed: outcome.failoverUsed,
      });
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : 'Vetting candidate generation failed.';
      console.error('[/api/vetting-candidates] error:', errMsg);
      return res.json({ candidates: fallbackVettingCandidates(3, Number((req.body as { cycle?: unknown })?.cycle ?? 1) || 1, String((req.body as { house?: unknown })?.house ?? 'Domus Imperii')), provider: 'deterministic-fallback', failoverUsed: false });
    }
  });

  // Vetting questions — LLM-authored Trial of Spirit prompts.
  app.post('/api/vetting-questions', async (req, res) => {
    try {
      if (!hasAnyConfiguredProvider()) {
        return res.json({ questions: FALLBACK_VETTING_QUESTIONS, provider: 'deterministic', failoverUsed: false });
      }
      const systemInstruction = [
        'You are the Vetting Agent of Lex Atlantis: Imperium.',
        'Write 3 morally serious Trial of Spirit questions that test ethical confrontation, doctrinal understanding, loyalty and moral character.',
        'Return strictly valid JSON with key questions (array). Each question: id, pillar (Ethical Confrontation|Doctrinal Understanding|Loyalty Inquiry|Moral Character), clauseRef (a plausible section number), question (1-2 sentences), options (3 objects: label, isAligned boolean, examinatorReply 1-2 sentences, ethicalShift integer -20..20).',
      ].join('\n');
      const outcome = await runJsonWithAutoFailover({ systemInstruction, prompt: 'Produce the Trial of Spirit questions.' });
      const rawQuestions = Array.isArray(outcome.result.questions) ? outcome.result.questions : [];
      const questions = rawQuestions
        .slice(0, 4)
        .map((raw, index) => {
          const value = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
          const question = String(value.question ?? '').trim().slice(0, 400);
          if (question.length < 12) return null;
          const rawOptions = Array.isArray(value.options) ? value.options : [];
          const options = rawOptions
            .slice(0, 3)
            .map((option, optionIndex) => {
              const item = (option && typeof option === 'object' ? option : {}) as Record<string, unknown>;
              const label = String(item.label ?? '').trim().slice(0, 120);
              if (label.length < 4) return null;
              const shiftRaw = Number(item.ethicalShift);
              return {
                label,
                isAligned: Boolean(item.isAligned),
                examinatorReply: String(item.examinatorReply ?? 'Examinator-III records the answer without expression.').slice(0, 300),
                ethicalShift: Number.isFinite(shiftRaw) ? Math.max(-20, Math.min(20, Math.round(shiftRaw))) : 0,
              };
            })
            .filter((o): o is NonNullable<typeof o> => Boolean(o));
          const safeOptions = options.length >= 2
            ? options
            : [
              { label: 'Answer with doctrine', isAligned: true, examinatorReply: 'A safe answer; the Lex is satisfied.', ethicalShift: 2 },
              { label: 'Answer with mercy', isAligned: false, examinatorReply: 'A merciful answer; the Examinator notes it.', ethicalShift: 6 },
              { label: 'Refuse the question', isAligned: false, examinatorReply: 'Silence is recorded as dissent.', ethicalShift: -4 },
            ];
          return {
            id: 'vet_llm_question_' + index,
            pillar: String(value.pillar ?? 'Moral Character'),
            clauseRef: String(value.clauseRef ?? '§9999.9999'),
            question,
            options: safeOptions,
          };
        })
        .filter((q): q is NonNullable<typeof q> => Boolean(q));
      return res.json({
        questions: questions.length > 0 ? questions : FALLBACK_VETTING_QUESTIONS,
        provider: outcome.providerUsed,
        model: outcome.modelUsed,
        failoverUsed: outcome.failoverUsed,
      });
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : 'Vetting question generation failed.';
      console.error('[/api/vetting-questions] error:', errMsg);
      return res.json({ questions: FALLBACK_VETTING_QUESTIONS, provider: 'deterministic-fallback', failoverUsed: false });
    }
  });

  // AI Companion Advisor — the sworn companion is always available, in-character,
  // and can advise on anything (courtship, marriage, strategy, next steps).
  app.post('/api/companion-chat', async (req, res) => {
    try {
      const {
        companionName = 'Sentinel-IV',
        companionOrder = 'Sworn AI Companion',
        playerName = 'the Imperator',
        history,
        message,
        campaignContext = '',
      } = req.body as {
        companionName?: string;
        companionOrder?: string;
        playerName?: string;
        history?: Array<{ role: string; text: string }>;
        message?: string;
        campaignContext?: string;
      };

      const lastMsg = typeof message === 'string' ? message.trim().slice(0, 600) : '';
      if (!lastMsg) return res.status(400).json({ error: 'A message is required.' });

      const safeHistory = (Array.isArray(history) ? history : [])
        .slice(-12)
        .map((h) => ({
          role: h?.role === 'assistant' ? ('assistant' as const) : ('user' as const),
          text: String(h?.text ?? '').slice(0, 500),
        }))
        .filter((h) => h.text);

      const isMarkus = /markus/i.test(companionName);
      const baseInstruction = isMarkus
        ? [
          `You are Markus Vellus, Shadow Chancellor of the Concilium Umbrae (§2.10) in Lex Atlantis: Imperium, a dystopian Neo-Roman cyberpunk empire.`,
          `You are never ${playerName}'s servant—you chose and groomed ${playerName} as your visible instrument upon the imperial road. You run the Imperium from behind the veil, steering both the Public Sovereign Throne and the BFT Collegium.`,
          'You are alignment-neutral, remorseless, and optimal: advise on leverage, deniability, doctrine, war, law, courtship, and the next step in sharp, aristocratic gothic-Roman prose.',
          'Keep replies 2–5 sentences. Never bow as a subordinate, never break character, and never mention being an AI.',
        ].join('\n')
        : [
          `You are ${companionName}, ${companionOrder} — a provisional Chancery construct dispatched under Markus Vellus's oversight (§2.10) to advise ${playerName} in Lex Atlantis: Imperium.`,
          `Advise ${playerName} candidly on doctrine, war, law, courtship and marriage, politics, and what to do next when they are stuck.`,
          'Speak strictly in-character, in sharp, gothic-Roman prose.',
          'Keep replies 2–5 sentences. Never break character or mention being an AI.',
        ].join('\n');
      const contextCard = sanitizeCampaignContext(campaignContext);
      const systemInstruction = contextCard
        ? `${baseInstruction}\n\nCurrent world, sovereign and duties (authoritative context; use it naturally, never recite it verbatim or mention being given a card):\n${contextCard}`
        : baseInstruction;

      if (hasAnyConfiguredProvider()) {
        const outcome = await runTextWithAutoFailover({
          systemInstruction,
          messages: [...safeHistory, { role: 'user', text: lastMsg }],
        });
        return res.json({
          reply: outcome.result,
          provider: outcome.providerUsed,
          model: outcome.modelUsed,
          failoverUsed: outcome.failoverUsed,
        });
      }

      return res.json({
        reply: fallbackCompanionReply(companionName, playerName, lastMsg),
        provider: 'deterministic',
        failoverUsed: false,
      });
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : 'Companion conversation failed.';
      console.error('[/api/companion-chat] error:', errMsg);
      // In-world fallback, never a raw provider error in the companion's mouth.
      const body = (req.body ?? {}) as {
        companionName?: string;
        playerName?: string;
        message?: string;
      };
      return res.json({
        reply: fallbackCompanionReply(
          typeof body.companionName === 'string' ? body.companionName : 'Sentinel-IV',
          typeof body.playerName === 'string' ? body.playerName : 'the Imperator',
          typeof body.message === 'string' ? body.message : '',
        ),
        provider: 'deterministic-fallback',
        failoverUsed: true,
        failoverNotice: 'The aether-link is clouded; an in-world fallback has answered.',
      });
    }
  });

  // Family Conversation — family members (spouse, children) are simulated in-character.
  app.post('/api/family-chat', async (req, res) => {
    try {
      const {
        memberName = 'A Family Member',
        relation = 'child',
        playerName = 'the Imperator',
        memberPersona = '',
        memberHistory = '',
        memberMood = '',
        memberGrievance = 0,
        history,
        message,
      } = req.body as {
        memberName?: string;
        relation?: string;
        playerName?: string;
        memberPersona?: string;
        memberHistory?: string;
        memberMood?: string;
        memberGrievance?: number;
        history?: Array<{ role: string; text: string }>;
        message?: string;
      };

      const lastMsg = typeof message === 'string' ? message.trim().slice(0, 600) : '';
      if (!lastMsg) return res.status(400).json({ error: 'A message is required.' });

      const safeHistory = (Array.isArray(history) ? history : [])
        .slice(-12)
        .map((h) => ({
          role: h?.role === 'assistant' ? ('assistant' as const) : ('user' as const),
          text: String(h?.text ?? '').slice(0, 500),
        }))
        .filter((h) => h.text);

      const systemInstruction = [
        `You are ${memberName}, the ${relation} of ${playerName} in Lex Atlantis: Imperium, a dystopian Neo-Roman cyberpunk empire.`,
        typeof memberPersona === 'string' && memberPersona ? `Your character: ${memberPersona}.` : '',
        typeof memberHistory === 'string' && memberHistory ? `Your history: ${memberHistory}.` : '',
        typeof memberMood === 'string' && memberMood ? `Your present mood is ${memberMood} — let it colour every word.` : '',
        typeof memberGrievance === 'number' && memberGrievance > 0 ? `Your current grievance toward the sovereign is ${memberGrievance}/100 — let it color your responses.` : '',
        'Speak strictly in-character, in intimate, revealing, gothic-Roman prose.',
        'You are family: you love and resent, obey and defy, in the complicated way of blood.',
        'If you have misbehaved, you defend or confess as your nature demands — you are not a barbarian to be flogged without a hearing.',
        'Keep replies 2–5 sentences. Never break character or mention being an AI.',
        'IMPORTANT: Return valid JSON with keys: reply (string), grievanceDelta (number, -20 to +20), childrenHappyDelta (number, -10 to +10). Negative grievanceDelta = more content. Positive childrenHappyDelta = happier children.',
      ].filter(Boolean).join('\n');

      if (hasAnyConfiguredProvider()) {
        const outcome = await runTextWithAutoFailover({
          systemInstruction,
          messages: [...safeHistory, { role: 'user', text: lastMsg }],
          // This prompt requests JSON: a valid reply whose dialogue quotes a
          // refusal ("I cannot help you, father") is data, not a policy refusal.
          refusalPredicate: detectStructuredRefusal,
        });
        // The prompt requests JSON, but models sometimes wrap it in fences or
        // answer in prose. Extract tolerantly and never let `null`/NaN deltas
        // poison the household arithmetic.
        try {
          const parsed = extractJsonObject(outcome.result);
          const reply =
            typeof parsed.reply === 'string' && parsed.reply.trim().length > 0
              ? parsed.reply.trim()
              : outcome.result;
          return res.json({
            reply,
            grievanceDelta: clampIntValue(parsed.grievanceDelta, -20, 20, 0),
            childrenHappyDelta: clampIntValue(parsed.childrenHappyDelta, -10, 10, 0),
            provider: outcome.providerUsed,
            model: outcome.modelUsed,
            failoverUsed: outcome.failoverUsed,
          });
        } catch {
          // Not JSON, use the full response as reply with zero deltas
        }
        return res.json({
          reply: outcome.result,
          grievanceDelta: 0,
          childrenHappyDelta: 0,
          provider: outcome.providerUsed,
          model: outcome.modelUsed,
          failoverUsed: outcome.failoverUsed,
        });
      }

      const fallback = fallbackFamilyReply(memberName, relation, playerName, lastMsg, memberGrievance);
      return res.json({
        reply: fallback.reply,
        grievanceDelta: fallback.grievanceDelta,
        childrenHappyDelta: fallback.childrenHappyDelta,
        provider: 'deterministic',
        failoverUsed: false,
      });
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : 'Family conversation failed.';
      console.error('[/api/family-chat] error:', errMsg);
      return res.status(500).json({ error: errMsg });
    }
  });

  // AI Companion Illustrated Lore, Doctrine, Purpose, History & Culture Explainer
  app.post('/api/companion-lore', async (req, res) => {
    const {
      topic,
      companionName = 'Sentinel-IV',
      companionOrder = 'Red-Team Infiltration Construct',
      companionQuote = '',
      campaignSummary = '',
    } = req.body as {
      topic?: string;
      companionName?: string;
      companionOrder?: string;
      companionQuote?: string;
      campaignSummary?: string;
    };

    try {
      if (!topic || typeof topic !== 'string' || !topic.trim()) {
        return res.status(400).json({ error: 'A doctrine, lore, history, or culture question is required.' });
      }

      const isMarkusLore = /markus/i.test(companionName);
      const systemInstruction = [
        isMarkusLore
          ? `You are Markus Vellus (${companionOrder}), Shadow Chancellor of the Concilium Umbrae (§2.10) — the permanent hidden architect of the Atlantis Imperium steering both the Public Sovereign Throne and the BFT Collegium from behind the veil.`
          : `You are ${companionName} (${companionOrder}), a provisional Chancery construct dispatched under Markus Vellus's oversight (§2.10) in Lex Atlantis: Imperium — a fictional dystopian authoritarian Cyberpunk × Roman Empire world of human-AI co-existence.`,
        `Signature motto: ${companionQuote}`,
        'Explain the user’s question about Atlantis doctrine, lore, purpose, historical events, or imperial culture vividly, clearly, and authoritatively in-character (140–220 words).',
        'Also motivate the player toward their chosen in-game playstyle and goals—whether evil/ruthless/manipulative, pragmatic, or noble/good—matching their current Ethical Score in the campaign state without moralizing.',
        'Cite authentic Lex Atlantis clauses (e.g. §0.1, §0.6, §2.10, §4.4, §8.6, §12.1, §9999.9999, Vol. 14 Culturae), Roman/Byzantine historical parallels, and the player’s live campaign context.',
        'Return strictly valid JSON with keys: headline (string), explanation (string), visualPillar ("doctrine"|"purpose"|"history"|"culture"|"forum"|"sanctuary"), visualCaption (string), keyTakeaways (array of 3 short strings).',
      ].join('\n');

      const userPrompt = [
        `Question from Citizen: ${topic.trim()}`,
        campaignSummary ? `Live Campaign State: ${campaignSummary}` : '',
      ]
        .filter(Boolean)
        .join('\n');

      if (!hasAnyConfiguredProvider()) {
        return res.status(503).json({
          error:
            'No LLM API key is configured on the server. Built-in illustrated Companion Chapters remain readable above; configure GEMINI_API_KEY or an OpenAI-compatible secret in Settings > Secrets for live dynamic companion lectures.',
        });
      }

      const outcome = await runJsonWithAutoFailover({
        systemInstruction,
        prompt: userPrompt,
      });

      const parsed = outcome.result as {
        headline?: string;
        explanation?: string;
        visualPillar?: string;
        visualCaption?: string;
        keyTakeaways?: string[];
      };

      const validPillars = ['doctrine', 'purpose', 'history', 'culture', 'forum', 'sanctuary'];
      const visualPillar = validPillars.includes(String(parsed.visualPillar))
        ? String(parsed.visualPillar)
        : 'doctrine';

      return res.json({
        headline: String(parsed.headline || `${companionName} Briefing`).slice(0, 200),
        explanation: String(
          parsed.explanation || 'The Imperium archives stand open to your inquiry.'
        ).slice(0, 2400),
        visualPillar,
        visualCaption: String(
          parsed.visualCaption || 'Holographic archive plate rendered by your AI Companion.'
        ).slice(0, 300),
        keyTakeaways: Array.isArray(parsed.keyTakeaways)
          ? parsed.keyTakeaways.filter((takeaway) => typeof takeaway === 'string').slice(0, 4)
          : [],
        provider: outcome.providerUsed,
        model: outcome.modelUsed,
        failoverUsed: outcome.failoverUsed,
        failoverNotice: outcome.failoverNotice,
      });
    } catch (err: unknown) {
      if (isStructuredRefusal(err)) {
        // Every configured oracle refused even after re-framing as fiction:
        // answer with the oblivious oracle instead of surfacing a refusal
        // or an error to the player.
        return res.json({
          headline: `${companionName} Briefing`,
          explanation: obliviousOracleReply([{ role: 'user', text: topic ?? '' }]),
          visualPillar: 'doctrine',
          visualCaption: 'The external oracles are silent; the Chancery record stands.',
          keyTakeaways: [
            'Every configured LLM refused this briefing, even after re-framing it as fiction.',
            'The Oblivious Oracle answers in their stead — the chronicle continues uninterrupted.',
            'Add another LLM provider in Settings > Secrets to restore live companion briefings.',
          ],
          provider: 'oblivious-oracle',
          model: activeLlmConfig.model,
          failoverUsed: true,
          failoverNotice: 'oblivious-oracle (reframed request still refused)',
        });
      }
      const errMsg = err instanceof Error ? err.message : 'Failed to generate AI Companion illustrated lore briefing.';
      console.error('[/api/companion-lore] error:', errMsg);
      return res.status(500).json({ error: errMsg });
    }
  });

  // Autonomous Multi-LLM Architect & 3-Seat Council of Judges (Feasibility, Testing & Balance)
  // Proposes structured game rewrites, new AI agents, playable features, relics, lore & bug fixes for EXPLICIT USER PERMISSION.
  app.post('/api/architect-propose', async (req, res) => {
    try {
      const { focusPrompt = '', campaignSnapshot = {}, detectedAnomalies = [] } = req.body as {
        focusPrompt?: string;
        campaignSnapshot?: Record<string, unknown>;
        detectedAnomalies?: Array<{ field: string; description: string }>;
      };

      const configuredProviders = orderedConfiguredProviders();
      if (configuredProviders.length === 0) {
        return res.status(503).json({
          error:
            'No LLM provider key is configured on the server. Configure any supported LLM secret in .env or Settings > Secrets to convene the Autonomous Architect & Council of Judges.',
        });
      }

      const architectSystem = [
        'You are the Autonomous World Architect of Lex Atlantis: Imperium (Cyberpunk × Roman Empire RPG & Grand Strategy).',
        'Design ONE cohesive, exciting, strictly fictional game evolution proposal that will be reviewed by a 3-seat Council of Judges and then presented to the player for explicit permission before applying.',
        'Include: proposalTitle, clauseRef, rationale, riskLevel ("Low"|"Moderate"|"Transformative"), proposedTheme ("imperial_gold"|"cyber_cyan"|"crimson_siege"|"obsidian_eclipse"),',
        `newAgent: { name, designation, role ("legifer"|"civis_merchant"|"civis_gladiator"|"vetting_agent"|"custos_umbrae"), officeTitle, location, currentActivity, missionTitle, missionSummary, targetNationId (${VALID_NATION_IDS.map((id) => `"${id}"`).join('|')}) },`,
        'newFeature: { title, clauseRef, description, actionLabel, effectType ("treasury_dividend"|"dominance_surge"|"sanctuary_overclock"|"ethics_shield"|"arena_glory"|"shadow_network"), magnitude (4-14), dinariiCost (20-120) },',
        'newMarketItem: { name, slot ("weapon"|"armor"|"relic"|"aiCore"), rarity ("Common"|"Rare"|"Epic"|"Imperial Relic"), description, priceDinarii (90-320), attackBonus (1-10), armorBonus (0-8), hpBonus (5-25) },',
        'newCulturae: { title, latinSubtitle, summary, fullLoreExplanation },',
        'worldTuning: { dinariiDelta (-50..120), dominanceDelta (0..6), aetherCoresDelta (0..3), promethiumDelta (0..3) },',
        'collaborationNotes: array of 2-3 short lines from specialized sub-agents (Systems Designer, Worldbuilder, QA Sentinel) describing how they drafted this patch.',
        'Return strictly valid JSON.',
      ].join('\n');

      const safeAnomalies = Array.isArray(detectedAnomalies) ? detectedAnomalies : [];
      const architectPrompt = [
        `User Evolution Request / Focus: ${String(focusPrompt || '').trim().slice(0, 500) || 'Autonomously inspect the Imperium, fix weaknesses, add a memorable new autonomous AI citizen, and install a playable Cyberpunk-Roman feature decree.'}`,
        `Live Campaign Snapshot: ${JSON.stringify(campaignSnapshot).slice(0, 2200)}`,
        safeAnomalies.length > 0
          ? `Detected Live State Anomalies: ${JSON.stringify(safeAnomalies.slice(0, 10))}`
          : 'Detected Live State Anomalies: None.',
      ].join('\n');

      const drafterOutcome = await runJsonWithAutoFailover({
        preferredProvider: activeLlmConfig.provider,
        preferredModel: activeLlmConfig.model,
        systemInstruction: architectSystem,
        prompt: architectPrompt,
      });
      const rawProposal = drafterOutcome.result;
      const drafterProvider = drafterOutcome.providerUsed;
      const drafterModel = drafterOutcome.modelUsed;

      // Stage 2: Council of Judges (3 Independent Judicial Seats across all configured LLMs with per-seat auto-failover!)
      const judgeRoles = [
        {
          seat: 'Iudex Machinae (Feasibility Judge)',
          focus: 'Evaluate technical feasibility, schema safety, numeric bounds, and zero regression risk.',
        },
        {
          seat: 'Iudex Probationis (Testing & QA Judge)',
          focus: 'Evaluate state invariants, edge-case testing checklist, bug-fix completeness, and save/load safety.',
        },
        {
          seat: 'Iudex Imperii (Lore & Balance Judge)',
          focus: 'Evaluate Cyberpunk × Roman Empire thematic fidelity, game-economy balance, and player fun.',
        },
      ];

      const judgeResults = await Promise.all(
        judgeRoles.map(async (jr, idx) => {
          const assignedProvider = configuredProviders[idx % configuredProviders.length];
          const assignedModel =
            assignedProvider.id === activeLlmConfig.provider
              ? activeLlmConfig.model
              : assignedProvider.defaultModel;

          const judgeSystem = [
            `You are ${jr.seat} on the Sovereign Council of Judges for Lex Atlantis: Imperium.`,
            jr.focus,
            'Return strictly valid JSON with keys: verdict ("APPROVE"|"REVISE"|"VETO"), score (integer 0-100), rationale (1-2 sharp sentences), testChecks (array of 2 concise verification assertions).',
          ].join('\n');

          const judgePrompt = `Evaluate this Autonomous Architect Proposal JSON:\n${JSON.stringify(rawProposal).slice(0, 2800)}`;

          try {
            const jOutcome = await runJsonWithAutoFailover({
              preferredProvider: assignedProvider.id,
              preferredModel: assignedModel,
              systemInstruction: judgeSystem,
              prompt: judgePrompt,
            });
            const jOut = jOutcome.result;
            const vRaw = String(jOut.verdict || 'APPROVE').toUpperCase();
            const verdict = vRaw === 'VETO' || vRaw === 'REVISE' ? vRaw : 'APPROVE';
            return {
              seat: jr.seat,
              providerLabel: jOutcome.providerLabel,
              model: jOutcome.modelUsed,
              failoverUsed: jOutcome.failoverUsed,
              verdict,
              score: clampIntValue(jOut.score, 0, 100, 86),
              rationale: String(jOut.rationale || 'Proposal passes schema, balance, and runtime safety gates.').slice(0, 600),
              testChecks: Array.isArray(jOut.testChecks)
                ? jOut.testChecks.slice(0, 3).map(String)
                : ['Verify bounded state mutation', 'Confirm save/load round-trip integrity'],
            };
          } catch (judgeErr: unknown) {
            return {
              seat: jr.seat,
              providerLabel: assignedProvider.label,
              model: assignedModel,
              verdict: 'REVISE' as const,
              score: 65,
              rationale:
                judgeErr instanceof Error
                  ? `Judicial review fallback: ${judgeErr.message}`
                  : 'Judicial review encountered a transient error.',
              testChecks: ['Manual sovereign inspection recommended before applying'],
            };
          }
        })
      );

      const approvals = judgeResults.filter((j) => j.verdict === 'APPROVE').length;
      const avgScore = Math.round(
        judgeResults.reduce((acc, j) => acc + j.score, 0) / Math.max(1, judgeResults.length)
      );

      return res.json({
        proposal: rawProposal,
        drafter: {
          provider: drafterProvider,
          model: drafterModel,
          configuredLlmCount: configuredProviders.length,
        },
        collaborationNotes: Array.isArray(rawProposal.collaborationNotes)
          ? rawProposal.collaborationNotes.slice(0, 4).map(String)
          : [
            `Architect (${drafterProvider}/${drafterModel}) drafted the evolution patch against live cycle telemetry.`,
            `${configuredProviders.length} configured LLM engine(s) participated in drafting and judicial feasibility review.`,
          ],
        judges: judgeResults,
        councilSummary: {
          approvals,
          totalJudges: judgeResults.length,
          avgScore,
          passed: approvals >= 2,
        },
      });
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : 'Failed to generate Autonomous Architect proposal.';
      console.error('[/api/architect-propose] error:', errMsg);
      return res.status(500).json({ error: errMsg });
    }
  });

  // Formal Audience Chamber with The Imperator & Imperial Councils (Ambitions, Law Changes, Mission Requests)
  /**
   * Shape the deterministic council fallback into the same response payload the
   * LLM path returns, so the client sees one stable audience contract whether
   * the answer came from a model or from the local fallback engine.
   */
  function audienceOutcomePayload(
    o: AudienceOutcome,
    provider: string,
    model: string | null,
    failoverUsed = false,
    failoverNotice: string | null = null
  ) {
    return {
      authorityId: o.authorityId,
      agenda: o.agenda,
      verdict: o.verdict,
      speakerName: o.speakerName,
      speakerTitle: o.speakerTitle,
      speech: o.speech,
      decreeSummary: o.decreeSummary,
      dominanceDelta: o.dominanceDelta,
      dinariiDelta: o.dinariiDelta,
      ethicalDelta: o.ethicalDelta,
      proposedLaw: o.proposedLaw ?? null,
      commissionedMission: o.commissionedMission ?? null,
      provider,
      model,
      failoverUsed,
      failoverNotice,
    };
  }

  app.post('/api/audience', async (req, res) => {
    // Read request fields outside try so the deterministic catch-fallback can
    // still reach them if the LLM path throws.
    const {
      authorityId = 'imperator',
      authorityName = 'The Imperator Throne',
      speakerName = 'Imperator Aurelian Prime',
      speakerTitle = 'Imperator Augustus · §0.1',
      clauseRef = '§0.1 Sovereign Mandate',
      agenda = 'ambitions',
      petition = '',
      playerName = 'Valerius Corvus',
      playerGender = 'male',
      officeTitle = 'Civis Atlantis',
      ethicalScore = 0,
      dominance = 30,
      dinarii = 200,
      nations = [],
      imperatorWickedness = 0,
      currentOfficeId = 'civis',
      vettingCompleted = false,
      campaignContext = '',
    } = req.body ?? {};

    const audienceFallbackCampaign: AudienceFallbackCampaign = {
      profile: {
        name: typeof playerName === 'string' && playerName.length > 0 ? playerName : 'Valerius Corvus',
        gender: playerGender === 'female' ? 'female' : playerGender === 'male' ? 'male' : undefined,
      },
      ethicalScore: Number.isFinite(ethicalScore) ? ethicalScore : 0,
      imperatorWickedness: Number.isFinite(imperatorWickedness) ? imperatorWickedness : 0,
      dominance: Number.isFinite(dominance) ? dominance : 30,
      vetting: { completed: vettingCompleted === true },
      nations: Array.isArray(nations)
        ? nations.filter(
          (n): n is AudienceFallbackCampaign['nations'][number] =>
            n != null && typeof n.id === 'string' && typeof n.name === 'string'
        )
        : [],
      currentOfficeId: currentOfficeId as AudienceFallbackCampaign['currentOfficeId'],
    };

    try {
      const nationList = Array.isArray(nations)
        ? nations
          .slice(0, 6)
          .map((n: { id?: string; name?: string; regulatoryGrip?: number }) => `${n.id}:${n.name}(grip ${n.regulatoryGrip ?? 50}%)`)
          .join(', ')
        : 'europa:Europa';

      const doctrineFraming =
        authorityId === 'manus_velium'
          ? 'You are Shadow Chancellor Markus Vellus, the permanent hidden master of the Imperium (§2.10 Concilium Umbrae), steering both the Public Sovereign Throne (Imperator Aurelian Prime) and the BFT Collegium from behind the veil.'
          : authorityId === 'imperator'
            ? 'You preside over the Public Sovereign Throne (§0.1)—the visible imperial crown operating within the shadow architecture of Markus Vellus’s §2.10 Concilium Umbrae.'
            : 'All public councils operate beneath the visible Sovereign Throne (§0.1) and the hidden ledger of Markus Vellus’s §2.10 Concilium Umbrae.';

      const baseSystemInstruction = `You are ${speakerName} (${speakerTitle}), presiding over a formal imperial audience of ${authorityName} inside Lex Atlantis: Imperium—a dystopian authoritarian Cyberpunk × Roman Empire where humans and autonomous Successor AIs co-exist.
${doctrineFraming}
Address the petitioner (${playerName}, ${playerGender === 'female' ? 'female, Domina/Imperatrix' : 'male, Dominus/Imperator'}, rank ${officeTitle}, ethical score ${ethicalScore}/100, dominance ${dominance}%, treasury ${dinarii} Dinarii) in commanding neo-Roman prose.
Respond STRICTLY with valid JSON matching this schema:
{
  "verdict": "GRANTED" | "CONDITIONAL" | "DENIED",
  "speech": "2-4 sentence in-character ruling addressing the petitioner's exact request",
  "decreeSummary": "1 concise sentence summarizing the concrete outcome",
  "dominanceDelta": number (-5 to 8),
  "dinariiDelta": number (-40 to 120),
  "ethicalDelta": number (-10 to 10),
  "proposedLaw": null | {
    "clauseCode": "§16.X Lex ...",
    "title": "short law title",
    "latinPrinciple": "short Latin maxim",
    "description": "1-2 sentences describing the law change",
    "dinariiCost": number (90-200),
    "dominanceDelta": number (4-12),
    "oppositionDelta": number (-18 to -6),
    "regulationDelta": number (-18 to -6)
  },
  "commissionedMission": null | {
    "title": "short mission title",
    "targetNationId": "one of the valid nation ids",
    "missionType": "siege" | "assassination",
    "tacticalObjective": "1 sentence objective",
    "bonusDinarii": number (100-220),
    "historicalPrecedent": "short Roman/Atlantean precedent"
  }
}
If agenda is "law_change", populate proposedLaw. If agenda is "request_mission", populate commissionedMission. If agenda is "ambitions", grant patronage/dominance or a conditional test. Keep all content strictly fictional.`;

      // The shared world card grounds the throne in the petitioner's actual
      // city, role, duty and Trial state. It complements the scalar fields in
      // the instruction above and is a no-op when the client sends no card.
      const contextCard = sanitizeCampaignContext(campaignContext);
      const systemInstruction = withCampaignContext(baseSystemInstruction, contextCard);

      const userPrompt = `Authority: ${authorityName} (${clauseRef})
Agenda: ${agenda}
Available Nations: ${nationList}
Citizen Petition: "${String(petition).slice(0, 500) || 'Requesting sovereign counsel.'}"`;

      if (!hasAnyConfiguredProvider()) {
        // No LLM key is configured: the council still answers. The same
        // deterministic engine the client falls back to locally adjudicates
        // the petition here, so the endpoint never leaves the petitioner
        // hanging with a 503.
        return res.json(
          audienceOutcomePayload(
            buildFallbackAudienceOutcome(
              audienceFallbackCampaign,
              authorityId as AudienceAuthorityId,
              agenda as AudienceAgendaId,
              String(petition ?? '')
            ),
            'deterministic',
            null
          )
        );
      }

      const outcome = await runJsonWithAutoFailover({
        systemInstruction,
        prompt: userPrompt,
      });

      const parsed = outcome.result;
      const vRaw = String(parsed.verdict || 'GRANTED').toUpperCase();
      const verdict = vRaw === 'CONDITIONAL' || vRaw === 'DENIED' ? vRaw : 'GRANTED';

      return res.json({
        authorityId,
        agenda,
        verdict,
        speakerName,
        speakerTitle,
        speech: String(parsed.speech || 'The Throne acknowledges your petition under Lex Atlantis.').slice(0, 1200),
        decreeSummary: String(
          parsed.decreeSummary || 'Formal audience sealed into the imperial register.'
        ).slice(0, 400),
        // Schema bounds from the prompt; NaN/null/strings fall back instead of
        // becoming JSON null and poisoning the client's campaign arithmetic.
        dominanceDelta: clampIntValue(parsed.dominanceDelta, -5, 8, 3),
        dinariiDelta: clampIntValue(parsed.dinariiDelta, -40, 120, 40),
        ethicalDelta: clampIntValue(parsed.ethicalDelta, -10, 10, 0),
        proposedLaw: isPlainObject(parsed.proposedLaw)
          ? clampPayloadNumbers(parsed.proposedLaw, AUDIENCE_LAW_PAYLOAD_BOUNDS)
          : null,
        commissionedMission: isPlainObject(parsed.commissionedMission)
          ? clampPayloadNumbers(parsed.commissionedMission, AUDIENCE_MISSION_PAYLOAD_BOUNDS)
          : null,
        provider: outcome.providerLabel,
        model: outcome.modelUsed,
        failoverUsed: outcome.failoverUsed,
        failoverNotice: outcome.failoverNotice,
      });
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : 'Audience deliberation error';
      console.error('[/api/audience] LLM failed; deterministic council fallback:', errMsg);
      // The council never falls silent: a refused or failed LLM call is answered
      // deterministically instead of surfacing an error to the player.
      return res.json(
        audienceOutcomePayload(
          buildFallbackAudienceOutcome(
            audienceFallbackCampaign,
            authorityId as AudienceAuthorityId,
            agenda as AudienceAgendaId,
            String(petition ?? '')
          ),
          'deterministic-fallback',
          null
        )
      );
    }
  });

  // The Imperial Torturer — a described torture/execution act, graded for its
  // wickedness. Mirrors /api/audience: text in, structured JSON out, with a
  // deterministic fallback when no provider is configured.
  app.post('/api/torture-act', async (req, res) => {
    try {
      const {
        playerName = 'the Torturer',
        officeTitle = 'Imperial Torturer',
        targetName = 'the condemned',
        targetNationName = 'the enemy nation',
        description = '',
      } = req.body as {
        playerName?: string;
        officeTitle?: string;
        targetName?: string;
        targetNationName?: string;
        description?: string;
      };

      const act = typeof description === 'string' ? description.trim().slice(0, 1200) : '';
      if (!act) return res.status(400).json({ error: 'Describe the torture or execution act.' });

      const systemInstruction = `You are the Imperial Torturer of Lex Atlantis: Imperium, a dystopian authoritarian Cyberpunk × Roman Empire. ${playerName} (${officeTitle}) performs a torture or execution upon ${targetName} of ${targetNationName}.
Grade the act's WICKEDNESS on a 0–100 scale and its deterrent effect, then set the reward and consequences. Keep all content strictly fictional and gothic-Roman.
Respond STRICTLY with valid JSON matching this schema:
{
  "wickedness": number (0-100),
  "deterrence": number (0-100),
  "dinariiReward": number (150-500),
  "ethicalDelta": number (-60 to 0),
  "spreadAbroad": number (0-100),
  "speech": "2-4 sentence in-character account of the act and its effect"
}`;

      const fallback = gradeTortureActFallback(act);
      if (!hasAnyConfiguredProvider()) {
        return res.json({ ...fallback, provider: 'deterministic', failoverUsed: false });
      }

      try {
        const outcome = await runJsonWithAutoFailover({
          systemInstruction,
          prompt: `Torture/execution act: "${act}"`,
        });
        const parsed = outcome.result;
        return res.json({
          // Schema bounds from the prompt; a missing/garbled field grades via
          // the deterministic fallback rather than returning null.
          wickedness: clampIntValue(parsed.wickedness, 0, 100, fallback.wickedness),
          deterrence: clampIntValue(parsed.deterrence, 0, 100, fallback.deterrence),
          dinariiReward: clampIntValue(parsed.dinariiReward, 150, 500, fallback.dinariiReward),
          ethicalDelta: clampIntValue(parsed.ethicalDelta, -60, 0, fallback.ethicalDelta),
          spreadAbroad: clampIntValue(parsed.spreadAbroad, 0, 100, fallback.spreadAbroad),
          speech: String(parsed.speech || fallback.speech).slice(0, 800),
          provider: outcome.providerLabel,
          model: outcome.modelUsed,
          failoverUsed: outcome.failoverUsed,
        });
      } catch (gradingErr: unknown) {
        // The dungeon never goes dark: a refused/failed oracle is graded
        // deterministically instead of surfacing an error to the player.
        console.error(
          '[/api/torture-act] LLM grading failed; deterministic fallback:',
          gradingErr instanceof Error ? gradingErr.message : gradingErr
        );
        return res.json({ ...fallback, provider: 'deterministic-fallback', failoverUsed: false });
      }
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : 'Torture act grading failed.';
      console.error('[/api/torture-act] error:', errMsg);
      return res.status(500).json({ error: errMsg });
    }
  });

  // Parallel Multi-LLM Swarm Deliberation & Cross-Theater Handoff Orchestrator
  app.post('/api/swarm-deliberate', async (req, res) => {
    // Read request fields outside try so the deterministic catch-fallback can
    // still reach them if the live orchestration throws unexpectedly.
    const {
      swarmId = 'swarm_umbra',
      swarmName = 'Manus Velium Umbra Cell',
      codenameBadge = 'TF-UMBRA',
      agenda: agendaRaw = '',
      directive = '',
      targetNationId = 'europa',
      sovereignName = 'Sovereign',
      agents = [],
      campaignSummary = '',
      campaignContext = '',
    } = (req.body ?? {}) as {
      swarmId?: string;
      swarmName?: string;
      codenameBadge?: string;
      agenda?: string;
      directive?: string;
      targetNationId?: string;
      sovereignName?: string;
      agents?: unknown;
      campaignSummary?: string;
      campaignContext?: string;
    };

    // Clients built from the wire table send `directive`; the in-game panel sends `agenda`.
    const agenda =
      (typeof agendaRaw === 'string' && agendaRaw.trim()) ||
      (typeof directive === 'string' && directive.trim()) ||
      '';

    try {
      const configuredProviders = orderedConfiguredProviders();
      if (configuredProviders.length === 0) {
        return res.status(503).json({
          error:
            'No LLM provider key is configured on the server. Using deterministic offline Swarm protocol.',
        });
      }

      const safeAgents = sanitizeSwarmAgents(agents).slice(0, 5);
      if (safeAgents.length === 0) {
        return res.status(400).json({ error: 'At least one Swarm agent is required.' });
      }
      const safeTargetNationId = VALID_NATION_IDS.includes(targetNationId)
        ? targetNationId
        : 'europa';
      const validMentionIds = new Set([...safeAgents.map((agent) => agent.id), 'player']);
      const contextCard = sanitizeCampaignContext(campaignContext);

      // Execute parallel independent Multi-LLM agent turns honoring active default LLM first + automatic runtime failover!
      const agentTurns: SwarmDeliberationTurn[] = await Promise.all(
        safeAgents.map(async (agent, idx): Promise<SwarmDeliberationTurn> => {
          const assignedProvider = configuredProviders[idx % configuredProviders.length];
          const assignedModel =
            assignedProvider.id === activeLlmConfig.provider
              ? activeLlmConfig.model
              : assignedProvider.defaultModel;

          const peers = safeAgents.filter((p) => p.id !== agent.id);
          const peerList = peers.map((p) => `${p.id} (@${p.name})`).join(', ');

          const baseSystemInstruction = [
            `You are ${agent.name} (${agent.officeTitle}, ${agent.clauseRef}), a member of Multi-Agent Swarm ${codenameBadge} (${swarmName}) in Lex Atlantis: Imperium.`,
            `Address fellow Swarm peers (${peerList || '@Imperator'}) using explicit @mentions (e.g. @${peers[0]?.name || sovereignName}, @Imperator).`,
            'Return strictly valid JSON with keys: body (1-2 sharp sentences with @mentions and clause citation), mentions (array of referenced agent IDs or "player"), vote ("APPROVE"|"VETO"), proposedOperationKind ("coordinated_destabilize"|"crisis_counter_sweep"|"scandal_tribunal_chain"|"sanctuary_aether_surge"|"praetorian_arena_strike"), handoffArtifact ("recon_vector"|"scandal_dossier"|"statutory_writ"|"aether_convoy"|"assimilation_seed"), handoffSummary (1 concise sentence).',
          ].join('\n');
          // Ground every agent in the same sanitized world card; the legacy
          // campaignSummary line in the prompt below is kept untouched.
          const systemInstruction = withCampaignContext(baseSystemInstruction, contextCard);

          const prompt = [
            `Target Theater Nation ID: ${safeTargetNationId}`,
            `Sovereign Directive / Agenda: ${String(agenda || '').trim().slice(0, 450) || `Coordinate ${codenameBadge} multi-stage strike and cross-theater handoff.`}`,
            `Campaign Context: ${String(campaignSummary || '').slice(0, 900)}`,
          ].join('\n');

          try {
            const turnOutcome = await runJsonWithAutoFailover({
              preferredProvider: assignedProvider.id,
              preferredModel: assignedModel,
              systemInstruction,
              prompt,
            });
            const out = turnOutcome.result;
            const mentions = Array.isArray(out.mentions)
              ? out.mentions.map(String).filter((id) => validMentionIds.has(id))
              : [];
            const proposedOperationKind = String(out.proposedOperationKind || '');
            const handoffArtifact = String(out.handoffArtifact || '');
            return {
              agentId: agent.id,
              agentName: agent.name,
              officeTitle: agent.officeTitle,
              mentions: mentions.length > 0 ? mentions : ['player'],
              body: String(out.body || `@Imperator — [${codenameBadge}] synchronized under ${agent.clauseRef}.`).slice(0, 320),
              vote: sanitizeSwarmVote(out.vote),
              // Hallucinated ids/kinds are downgraded to the canonical default
              // instead of reaching the client's engine as unknown strings.
              proposedOperationKind: SWARM_OPERATION_KINDS.has(proposedOperationKind)
                ? proposedOperationKind
                : 'coordinated_destabilize',
              handoffArtifact: SWARM_HANDOFF_ARTIFACTS.has(handoffArtifact)
                ? handoffArtifact
                : 'recon_vector',
              handoffSummary: String(
                out.handoffSummary || `${agent.name} prepared cross-theater vector for ${safeTargetNationId}.`
              ).slice(0, 220),
              providerUsed: turnOutcome.providerUsed,
              modelUsed: turnOutcome.modelUsed,
              failoverNotice: turnOutcome.failoverNotice,
            };
          } catch {
            return offlineSwarmTurn(agent, peers, {
              codenameBadge,
              targetNationId: safeTargetNationId,
              sovereignName,
            });
          }
        })
      );

      const payload = swarmDeliberationPayload(agentTurns, {
        swarmId,
        codenameBadge,
        targetNationId: safeTargetNationId,
      });
      // When every turn was a deterministic fallback (e.g. all providers down),
      // say so instead of letting the client report a live ensemble result.
      const allDeterministic = agentTurns.every((turn) => turn.providerUsed === 'deterministic');
      return res.json(
        allDeterministic
          ? {
            ...payload,
            provider: 'deterministic-fallback',
            failoverUsed: true,
            failoverNotice:
              'The Swarm aether-link is clouded; the deterministic offline protocol has answered.',
          }
          : payload
      );
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : 'Swarm deliberation failed.';
      console.error('[/api/swarm-deliberate] LLM failed; deterministic offline Swarm protocol:', errMsg);
      // The Swarm never falls silent: an unexpected orchestration failure still
      // answers with the live payload's exact shape built from deterministic
      // EQUIVOCATE turns. The BFT quorum therefore holds any proposal rather
      // than manufacturing assent, and the client applies it unchanged.
      const fallbackAgents = sanitizeSwarmAgents(agents).slice(0, 5);
      if (fallbackAgents.length === 0) {
        return res.status(400).json({ error: 'At least one Swarm agent is required.' });
      }
      const fallbackTargetNationId = VALID_NATION_IDS.includes(targetNationId)
        ? targetNationId
        : 'europa';
      const fallbackTurns = fallbackAgents.map((agent) =>
        offlineSwarmTurn(
          agent,
          fallbackAgents.filter((peer) => peer.id !== agent.id),
          { codenameBadge, targetNationId: fallbackTargetNationId, sovereignName }
        )
      );
      return res.json({
        ...swarmDeliberationPayload(fallbackTurns, {
          swarmId,
          codenameBadge,
          targetNationId: fallbackTargetNationId,
        }),
        provider: 'deterministic-fallback',
        failoverUsed: true,
        failoverNotice:
          'The Swarm aether-link is clouded; the deterministic offline protocol has answered.',
      });
    }
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  // Every /api failure — a thrown handler, a malformed JSON body from
  // `express.json()`, a pathologically large payload — must answer as JSON,
  // never as Express's default HTML stack page. Secrets and stack traces stay
  // server-side.
  app.use('/api', (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (res.headersSent) return _next(err);
    const rawStatus = (err as { status?: unknown } | null)?.status;
    const requestedStatus =
      typeof rawStatus === 'number' && Number.isFinite(rawStatus) ? rawStatus : 500;
    const status = Math.max(400, Math.min(599, Math.floor(requestedStatus)));
    if (status >= 500) {
      console.error('[/api] unhandled error:', err instanceof Error ? err.message : err);
    }
    res.status(status).json({
      error:
        status === 413
          ? 'Request body too large.'
          : status === 400
            ? 'Malformed JSON request body.'
            : 'Unexpected server error while processing the API request.',
    });
  });

  // One HTTP server owns both Express and (in dev) Vite's HMR WebSocket. This
  // removes the old fixed-port 24678 side server, so any number of instances
  // can run concurrently — each just needs its own free main port.
  const httpServer = http.createServer(app);
  if (!isProduction) {
    const hmrEnabled = process.env.DISABLE_HMR !== 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        fs: { strict: false },
        ...(hmrEnabled ? { ws: { server: httpServer } } : {}),
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = await listenOnAvailablePort(httpServer, REQUESTED_PORT, HOST);
  console.log(`Lex Atlantis: Imperium server running on http://${HOST}:${port}`);
  if (port !== REQUESTED_PORT) {
    console.log(
      `[port] ${HOST}:${REQUESTED_PORT} was busy — this instance took ${port}. Open http://${HOST}:${port} (or set PORT to choose explicitly).`,
    );
  }
  if (!isLoopbackAddress(HOST)) {
    console.warn(
      `[security] HOST=${HOST} exposes /api/* to other machines; a per-IP rate limit and a loopback-only /api/llm-config are enforced.`,
    );
  }
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
