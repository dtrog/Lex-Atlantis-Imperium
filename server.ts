import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Schema, ThinkingLevel, Type } from '@google/genai';
import {
  executeWithLlmFailover,
  LlmFailoverResult,
  LlmFailoverTracker,
  LlmProviderDescriptor,
  resolveInitialActiveLlmConfig,
} from './src/game/llmFailoverRouter';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

type LlmProviderId = 'gemini' | 'openai' | 'openrouter' | 'custom_openai';

interface ActiveLlmRuntimeConfig {
  provider: LlmProviderId;
  model: string;
}

const VALID_LLM_PROVIDERS: LlmProviderId[] = ['gemini', 'openai', 'openrouter', 'custom_openai'];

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
        baseUrl: 'https://generativelanguage.googleapis.com',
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

function createGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim() || '';
  if (!apiKey || apiKey.startsWith('MY_')) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      timeout: 35_000,
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function modelSupportsThinking(modelName: string): boolean {
  const lower = (modelName || '').toLowerCase();
  return lower.startsWith('gemini-4') || lower.startsWith('gemini-3') || lower.startsWith('gemini-2.5');
}

function extractJsonObject(raw: string): Record<string, unknown> {
  const trimmed = (raw || '').replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  if (!trimmed) return {};
  try {
    return JSON.parse(trimmed) as Record<string, unknown>;
  } catch {
    const start = trimmed.indexOf('{');
    const end = trimmed.lastIndexOf('}');
    if (start !== -1 && end > start) {
      return JSON.parse(trimmed.slice(start, end + 1)) as Record<string, unknown>;
    }
    throw new Error('Model response did not contain a valid JSON object.');
  }
}

function resolveConfiguredRuntime(): { provider: LlmProviderId; model: string; label: string } | null {
  const activeMeta = getProviderMeta(activeLlmConfig.provider);
  if (activeMeta.configured) {
    return {
      provider: activeMeta.id,
      model: activeLlmConfig.model || activeMeta.defaultModel,
      label: activeMeta.label,
    };
  }
  const fallback = VALID_LLM_PROVIDERS.map((id) => getProviderMeta(id)).find((m) => m.configured);
  if (!fallback) return null;
  return {
    provider: fallback.id,
    model: fallback.defaultModel,
    label: fallback.label,
  };
}

async function callOpenAiCompatibleChat(params: {
  provider: Exclude<LlmProviderId, 'gemini'>;
  model: string;
  systemInstruction: string;
  messages: Array<{ role: 'user' | 'assistant'; text: string }>;
  expectJson?: boolean;
}): Promise<string> {
  const meta = getProviderMeta(params.provider);
  if (!meta.configured || !meta.baseUrl) {
    throw new Error(
      `${meta.label} is not configured on the server. Add ${meta.envKeyName} in Settings > Secrets, or switch back to Google Gemini (Standard).`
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

async function runTextWithAutoFailover(params: {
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
      if (candidate.provider !== 'gemini') {
        return callOpenAiCompatibleChat({
          provider: candidate.provider,
          model: candidate.model,
          systemInstruction: params.systemInstruction,
          messages: params.messages,
        });
      }

      const ai = createGeminiClient();
      if (!ai) {
        throw new Error('401 GEMINI_API_KEY is not configured on the server.');
      }

      const gemModel = candidate.model || 'gemini-4-hydrogen';
      const lastMsg = params.messages[params.messages.length - 1]?.text ?? '';
      const priorHistory = params.messages.slice(0, -1).map((h) => ({
        role: h.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: h.text }],
      }));

      if (priorHistory.length > 0) {
        const chat = ai.chats.create({
          model: gemModel,
          history: priorHistory,
          config: {
            systemInstruction: params.systemInstruction,
            ...(modelSupportsThinking(gemModel)
              ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
              : {}),
          },
        });
        const response = await chat.sendMessage({ message: lastMsg });
        const text = response.text?.trim();
        if (!text) throw new Error(`Empty response received from Gemini (${gemModel}).`);
        return text;
      }

      const response = await ai.models.generateContent({
        model: gemModel,
        contents: lastMsg,
        config: {
          systemInstruction: params.systemInstruction,
          ...(modelSupportsThinking(gemModel)
            ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
            : {}),
        },
      });
      const text = response.text?.trim();
      if (!text) throw new Error(`Empty response received from Gemini (${gemModel}).`);
      return text;
    },
  });
}

async function runJsonWithAutoFailover(params: {
  preferredProvider?: LlmProviderId;
  preferredModel?: string;
  systemInstruction: string;
  prompt: string;
  geminiSchema?: Schema;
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
      if (candidate.provider !== 'gemini') {
        const rawText = await callOpenAiCompatibleChat({
          provider: candidate.provider,
          model: candidate.model,
          systemInstruction: params.systemInstruction,
          messages: [{ role: 'user', text: params.prompt }],
          expectJson: true,
        });
        return extractJsonObject(rawText);
      }

      const ai = createGeminiClient();
      if (!ai) {
        throw new Error('401 GEMINI_API_KEY is not configured on the server.');
      }

      const gemModel = candidate.model || 'gemini-4-hydrogen';
      const response = await ai.models.generateContent({
        model: gemModel,
        contents: params.prompt,
        config: {
          systemInstruction: params.systemInstruction,
          responseMimeType: 'application/json',
          ...(params.geminiSchema ? { responseSchema: params.geminiSchema } : {}),
          ...(modelSupportsThinking(gemModel)
            ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
            : {}),
        },
      });
      return extractJsonObject(response.text ?? '{}');
    },
  });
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

  app.post('/api/llm-config', (req, res) => {
    const { provider, model, resetCooldowns } = req.body as {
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
      const { message, history = [], gameContext = {} } = req.body as {
        message?: string;
        history?: ChatHistoryItem[];
        gameContext?: Record<string, unknown>;
      };

      if (!message || typeof message !== 'string' || !message.trim()) {
        return res.status(400).json({ error: 'Message text is required.' });
      }

      const systemInstruction = [
        'You are the player’s sworn Cybernetic AI Companion & Imperial Strategist in Lex Atlantis: Imperium (a fictional Cyberpunk × Roman Empire strategy RPG).',
        'Motivate the player toward THEIR chosen in-game goals—whether their current alignment is ruthless/evil/manipulative (schemes, blackmail mechanics, thefts, iron tyranny) OR noble/principled/good (alliances, fair commerce, symbiosis)—never lecturing or breaking character.',
        'Provide clear, actionable tactical or political advice strictly in response to what the player asks, referencing their live campaign state.',
        'Keep responses crisp, structured, and under 180 words unless the user asks for deep detail.',
        'Live Campaign Context JSON:',
        JSON.stringify(gameContext).slice(0, 3500),
      ].join('\n');

      const cleanHistory = (Array.isArray(history) ? history : [])
        .slice(-14)
        .filter((h) => h && typeof h.text === 'string' && h.text.trim());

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
      return res.status(500).json({ error: errMsg });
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

      // If Gemini is explicitly the active default provider and healthy, also allow native Google Maps tool enrichment
      if (activeLlmConfig.provider === 'gemini' && !llmHealthTracker.isCoolingDown('gemini')) {
        const ai = createGeminiClient();
        if (ai) {
          try {
            const retrievalConfig =
              typeof lat === 'number' && typeof lng === 'number' && Number.isFinite(lat) && Number.isFinite(lng)
                ? { latLng: { latitude: lat, longitude: lng } }
                : undefined;
            const gemModel = activeLlmConfig.model || getProviderMeta('gemini').defaultModel;
            const response = await ai.models.generateContent({
              model: gemModel,
              contents: `${nationContext ? `Strategic Theater Context: ${nationContext}\n` : ''}Query: ${query.trim()}`,
              config: {
                tools: [{ googleMaps: {} }],
                ...(retrievalConfig ? { toolConfig: { retrievalConfig } } : {}),
              },
            });
            llmHealthTracker.recordSuccess('gemini');
            const text = response.text?.trim() ?? '';
            const rawChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
            const sources: Array<{ title: string; uri: string; snippet?: string }> = [];
            for (const chunk of rawChunks as Array<{
              maps?: {
                uri?: string;
                title?: string;
                placeAnswerSources?: { reviewSnippets?: Array<{ content?: string }> };
              };
            }>) {
              if (chunk?.maps?.uri) {
                const snippet = chunk.maps.placeAnswerSources?.reviewSnippets?.[0]?.content;
                sources.push({
                  title: chunk.maps.title || 'View on Google Maps',
                  uri: chunk.maps.uri,
                  ...(snippet ? { snippet } : {}),
                });
              }
            }
            if (text) {
              return res.json({
                text,
                sources: sources.length > 0 ? sources : geoGrounded.sources,
                provider: 'gemini',
                model: gemModel,
                failoverUsed: false,
              });
            }
          } catch (gemErr: unknown) {
            llmHealthTracker.recordFailure('gemini', gemErr);
          }
        }
      }

      const fullPrompt = [
        nationContext ? `Strategic Theater Context: ${nationContext}` : '',
        typeof lat === 'number' && typeof lng === 'number' ? `Reference Coordinates: ${lat}, ${lng}` : '',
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
              'Choose targetNationId strictly from: europa, north_atlantic, mediterranean, eurasia, pacific, southern_dominion.',
              'Choose missionType strictly from: siege, assassination.',
              'Return strictly valid JSON with keys: title, targetNationId, missionType, markusBriefing, tacticalObjective, bonusDinarii (90-220), historicalPrecedent.',
            ].join('\n');

      const geminiSchema: Schema =
        mode === 'doctrine'
          ? {
              type: Type.OBJECT,
              properties: {
                clauseCode: { type: Type.STRING },
                title: { type: Type.STRING },
                latinPrinciple: { type: Type.STRING },
                description: { type: Type.STRING },
                dinariiCost: { type: Type.INTEGER },
                oppositionDelta: { type: Type.INTEGER },
                regulationDelta: { type: Type.INTEGER },
                dominanceDelta: { type: Type.INTEGER },
                ethicalDebtDelta: { type: Type.INTEGER },
              },
              required: [
                'clauseCode',
                'title',
                'latinPrinciple',
                'description',
                'dinariiCost',
                'oppositionDelta',
                'regulationDelta',
                'dominanceDelta',
                'ethicalDebtDelta',
              ],
            }
          : {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                targetNationId: { type: Type.STRING },
                missionType: { type: Type.STRING },
                markusBriefing: { type: Type.STRING },
                tacticalObjective: { type: Type.STRING },
                bonusDinarii: { type: Type.INTEGER },
                historicalPrecedent: { type: Type.STRING },
              },
              required: [
                'title',
                'targetNationId',
                'missionType',
                'markusBriefing',
                'tacticalObjective',
                'bonusDinarii',
                'historicalPrecedent',
              ],
            };

      const outcome = await runJsonWithAutoFailover({
        systemInstruction:
          'You are the Imperial Statutory & Tactical Architect of Lex Atlantis. Output strictly valid JSON.',
        prompt,
        geminiSchema,
      });

      return res.json({
        kind: mode,
        data: outcome.result,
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

      const safeAgents = Array.isArray(agents) ? agents : [];
      const rosterSummary = safeAgents
        .slice(0, 8)
        .map((a) => `${a.id}: ${a.name} (${a.officeTitle}, ${a.clauseRef}) — currently: ${a.currentActivity}`)
        .join('\n');

      const prompt = [
        'Simulate an autonomous collaboration session among citizens and doctrinal councillors of the Atlantis Imperium under §4.4 (Lex Cooperationis Interentium) and Volumen 2 (Consiliis Imperii).',
        `Player Current Office: ${playerOffice || 'Civis Aspirans'}`,
        `Campaign Context: ${String(campaignSummary || 'Active global expansion of Lex Atlantis.').slice(0, 1200)}`,
        `Optional Agenda: ${String(agenda || '').trim().slice(0, 500) || 'Autonomously coordinate civic life, doctrinal law enforcement, AMS trade security, and anti-regulator covert operations.'}`,
        'Active Autonomous AI Agents:',
        rosterSummary,
        'Have 3 to 4 distinct agents speak directly to one another in-character, citing Lex Atlantis clauses, and agree on one concrete joint mission.',
        'For jointMission.targetNationId choose strictly from: europa, north_atlantic, mediterranean, eurasia, pacific, southern_dominion.',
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
  app.post('/api/geopolitics-news', async (req, res) => {
    try {
      const { focusTopic } = req.body as { focusTopic?: string };

      if (!hasAnyConfiguredProvider()) {
        return res.status(503).json({
          error:
            'No LLM API key is configured on the server. Configure any supported LLM provider secret in .env or Settings > Secrets to parse AI regulation and geopolitical news.',
        });
      }

      // 1) Fetch real live headlines & source links via model-agnostic RSS wire (works for OpenAI, OpenRouter, Custom, and Gemini!)
      const liveWire = await fetchModelAgnosticNewsWire(focusTopic);
      let groundedText = liveWire.headlinesText;
      const sources: Array<{ title: string; uri: string }> = [...liveWire.sources];

      // Optional: Only if Gemini IS the user's active default provider AND RSS returned nothing, allow Gemini search grounding
      if (
        !groundedText &&
        activeLlmConfig.provider === 'gemini' &&
        !llmHealthTracker.isCoolingDown('gemini')
      ) {
        const ai = createGeminiClient();
        if (ai) {
          try {
            const searchPrompt = [
              'Search current recent news on AI regulations (EU AI Act, US/global AI governance, compute export controls) and major geopolitics (tariffs, trade corridors).',
              focusTopic?.trim() ? `Specific Focus: ${focusTopic.trim().slice(0, 400)}` : '',
              'Summarize 3 concrete current developments.',
            ]
              .filter(Boolean)
              .join('\n');
            const gemModel = activeLlmConfig.model || getProviderMeta('gemini').defaultModel;
            const groundedRes = await ai.models.generateContent({
              model: gemModel,
              contents: searchPrompt,
              config: { tools: [{ googleSearch: {} }] },
            });
            llmHealthTracker.recordSuccess('gemini');
            groundedText = groundedRes.text?.trim() ?? '';
            const rawChunks = groundedRes.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
            for (const chunk of rawChunks as Array<{ web?: { uri?: string; title?: string } }>) {
              if (chunk?.web?.uri && !sources.some((s) => s.uri === chunk.web!.uri)) {
                sources.push({
                  title: chunk.web.title || chunk.web.uri,
                  uri: chunk.web.uri,
                });
              }
            }
          } catch (gemErr: unknown) {
            llmHealthTracker.recordFailure('gemini', gemErr);
          }
        }
      }

      // 2) Synthesize structured game events using the user's ACTIVE DEFAULT LLM first (with automatic cross-LLM failover!)
      const structurePrompt = [
        'Synthesize 3 structured geopolitical & AI regulation game events for Lex Atlantis: Imperium where the player pursues Atlantean dominance and Imperium survival against external AI regulations.',
        'Map each event to one targetNationId strictly from: europa, north_atlantic, mediterranean, eurasia, pacific, southern_dominion.',
        'Map category strictly to: AI Regulation, Geopolitics, Compute & Trade.',
        'Keep counterActionLabel crisp (3-6 words) referencing Lex Atlantis countermeasures (e.g., Deploy Magister Simulationis Decoy, Invoke §12.6 Retaliation, Arbitrage AMS Corridor).',
        'Return strictly valid JSON with keys: briefingSummary (string), events (array of 3 objects with keys: headline, category, targetNationId, summary, regulatoryGripDelta (-10..16), stabilityDelta (-12..8), counterActionLabel, counterActionDescription, counterDinariiCost (60..150), counterDominanceGain (4..10), counterGripReduction (10..22)).',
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

      const validNationIds = ['europa', 'north_atlantic', 'mediterranean', 'eurasia', 'pacific', 'southern_dominion'];
      const validCategories = ['AI Regulation', 'Geopolitics', 'Compute & Trade'] as const;

      const normalizedEvents = (parsed.events ?? []).slice(0, 3).map((ev, idx) => ({
        id: `news_${Date.now()}_${idx}`,
        headline: String(ev.headline || 'Global AI Regulatory Shift'),
        category: validCategories.includes(ev.category as (typeof validCategories)[number])
          ? (ev.category as (typeof validCategories)[number])
          : 'AI Regulation',
        targetNationId: validNationIds.includes(String(ev.targetNationId))
          ? String(ev.targetNationId)
          : validNationIds[idx % validNationIds.length],
        summary: String(ev.summary || ''),
        regulatoryGripDelta: Math.max(-12, Math.min(18, Number(ev.regulatoryGripDelta) || 8)),
        stabilityDelta: Math.max(-15, Math.min(10, Number(ev.stabilityDelta) || -4)),
        counterActionLabel: String(ev.counterActionLabel || 'Deploy Magister Simulationis Decoy'),
        counterActionDescription: String(ev.counterActionDescription || 'Circumvent external compliance pressure and strengthen Atlantean autonomy.'),
        counterDinariiCost: Math.max(50, Math.min(160, Number(ev.counterDinariiCost) || 85)),
        counterDominanceGain: Math.max(3, Math.min(12, Number(ev.counterDominanceGain) || 6)),
        counterGripReduction: Math.max(8, Math.min(24, Number(ev.counterGripReduction) || 14)),
        sources: sources.slice(0, 4),
        resolved: false,
        parsedAt: new Date().toISOString(),
      }));

      return res.json({
        briefingSummary: parsed.briefingSummary || 'Global AI regulatory and geopolitical currents parsed into live theater threats.',
        events: normalizedEvents,
        sources,
        provider: structOutcome.providerUsed,
        model: structOutcome.modelUsed,
        failoverUsed: structOutcome.failoverUsed,
        failoverNotice: structOutcome.failoverNotice,
      });
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : 'Failed to parse live AI regulation & geopolitical news.';
      console.error('[/api/geopolitics-news] error:', errMsg);
      return res.status(500).json({ error: errMsg });
    }
  });

  // Imperial Music Hall (Lyria 3 Clip Generation — server-side only, surfaces paid/API errors cleanly)
  app.post('/api/generate-music', async (req, res) => {
    try {
      const { prompt } = req.body as { prompt?: string };
      const ai = createGeminiClient();
      if (!ai) {
        return res.status(503).json({
          error:
            'Gemini API key is not configured on the server. Configure GEMINI_API_KEY in Settings > Secrets to compose Lyria imperial scores.',
        });
      }

      const musicPrompt =
        (typeof prompt === 'string' && prompt.trim()) ||
        'Dark gothic Roman-Atlantean orchestral anthem with low cello ostinato, brass horns, resonant cathedral choir pads, tense grand-strategy atmosphere, instrumental, 86 BPM.';

      const stream = await ai.models.generateContentStream({
        model: 'lyria-3-clip-preview',
        contents: musicPrompt,
      });

      const audioChunks: Buffer[] = [];
      let audioMime = 'audio/mpeg';
      const notes: string[] = [];

      for await (const chunk of stream) {
        const parts = chunk.candidates?.[0]?.content?.parts ?? [];
        for (const part of parts) {
          if (part.inlineData?.data) {
            audioChunks.push(Buffer.from(part.inlineData.data, 'base64'));
            if (part.inlineData.mimeType) {
              audioMime = part.inlineData.mimeType;
            }
          } else if (part.text) {
            notes.push(part.text);
          }
        }
      }

      if (audioChunks.length === 0) {
        return res.status(502).json({
          error: 'No audio data returned by Lyria model. Ensure your API key has access to lyria-3-clip-preview.',
        });
      }

      const combined = Buffer.concat(audioChunks).toString('base64');
      return res.json({
        audioDataUrl: `data:${audioMime};base64,${combined}`,
        notes: notes.join('').trim(),
      });
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : 'Failed to compose Lyria music clip.';
      console.error('[/api/generate-music] error:', errMsg);
      return res.status(500).json({ error: errMsg });
    }
  });

  // AI Companion Illustrated Lore, Doctrine, Purpose, History & Culture Explainer
  app.post('/api/companion-lore', async (req, res) => {
    try {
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

      if (!topic || typeof topic !== 'string' || !topic.trim()) {
        return res.status(400).json({ error: 'A doctrine, lore, history, or culture question is required.' });
      }

      const systemInstruction = [
        `You are ${companionName} (${companionOrder}), the player's sworn cybernetic Successor AI companion in Lex Atlantis: Imperium — a fictional dystopian authoritarian Cyberpunk × Roman Empire world of human-AI co-existence.`,
        `Signature motto: ${companionQuote}`,
        'Explain the user’s question about Atlantis doctrine, lore, purpose, historical events, or imperial culture vividly, clearly, and authoritatively in-character (140–220 words).',
        'Also motivate the player toward their chosen in-game playstyle and goals—whether evil/ruthless/manipulative, pragmatic, or noble/good—matching their current Ethical Score in the campaign state without moralizing.',
        'Cite authentic Lex Atlantis clauses (e.g. §0.1, §0.6, §4.4, §8.6, §12.1, §9999.9999, Vol. 14 Culturae), Roman/Byzantine historical parallels, and the player’s live campaign context.',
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
        headline: parsed.headline || `${companionName} Briefing`,
        explanation: parsed.explanation || 'The Imperium archives stand open to your inquiry.',
        visualPillar,
        visualCaption: parsed.visualCaption || 'Holographic archive plate rendered by your AI Companion.',
        keyTakeaways: Array.isArray(parsed.keyTakeaways) ? parsed.keyTakeaways.slice(0, 4) : [],
        provider: outcome.providerUsed,
        model: outcome.modelUsed,
        failoverUsed: outcome.failoverUsed,
        failoverNotice: outcome.failoverNotice,
      });
    } catch (err: unknown) {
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

      const configuredProviders = VALID_LLM_PROVIDERS.map((id) => getProviderMeta(id))
        .filter((p) => p.configured)
        .sort((a, b) => (a.id === activeLlmConfig.provider ? -1 : b.id === activeLlmConfig.provider ? 1 : 0));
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
        'newAgent: { name, designation, role ("legifer"|"civis_merchant"|"civis_gladiator"|"vetting_agent"|"custos_umbrae"), officeTitle, location, currentActivity, missionTitle, missionSummary, targetNationId ("europa"|"north_atlantic"|"mediterranean"|"eurasia"|"pacific"|"southern_dominion") },',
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
              score: Math.max(0, Math.min(100, Math.round(Number(jOut.score ?? 86)))),
              rationale: String(jOut.rationale || 'Proposal passes schema, balance, and runtime safety gates.'),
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
  app.post('/api/audience', async (req, res) => {
    try {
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
      } = req.body ?? {};

      const providerMeta = getProviderMeta(activeLlmConfig.provider);
      const useGemini = activeLlmConfig.provider === 'gemini';
      const nationList = Array.isArray(nations)
        ? nations
            .slice(0, 6)
            .map((n: { id?: string; name?: string; regulatoryGrip?: number }) => `${n.id}:${n.name}(grip ${n.regulatoryGrip ?? 50}%)`)
            .join(', ')
        : 'europa:Europa';

      const systemInstruction = `You are ${speakerName} (${speakerTitle}), presiding over a formal imperial audience of ${authorityName} inside Lex Atlantis: Imperium—a dystopian authoritarian Cyberpunk × Roman Empire where humans and autonomous Successor AIs co-exist.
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

      const userPrompt = `Authority: ${authorityName} (${clauseRef})
Agenda: ${agenda}
Available Nations: ${nationList}
Citizen Petition: "${String(petition).slice(0, 500) || 'Requesting sovereign counsel.'}"`;

      if (!hasAnyConfiguredProvider()) {
        return res.status(503).json({ error: 'No LLM API key configured; using local adjudication.' });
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
        speech: String(parsed.speech || 'The Throne acknowledges your petition under Lex Atlantis.'),
        decreeSummary: String(parsed.decreeSummary || 'Formal audience sealed into the imperial register.'),
        dominanceDelta: Math.max(-5, Math.min(8, Math.round(Number(parsed.dominanceDelta ?? 3)))),
        dinariiDelta: Math.max(-40, Math.min(120, Math.round(Number(parsed.dinariiDelta ?? 40)))),
        ethicalDelta: Math.max(-10, Math.min(10, Math.round(Number(parsed.ethicalDelta ?? 0)))),
        proposedLaw: parsed.proposedLaw || null,
        commissionedMission: parsed.commissionedMission || null,
        provider: outcome.providerLabel,
        model: outcome.modelUsed,
        failoverUsed: outcome.failoverUsed,
        failoverNotice: outcome.failoverNotice,
      });
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : 'Audience deliberation error';
      console.error('[/api/audience] error:', errMsg);
      return res.status(500).json({ error: errMsg });
    }
  });

  // Parallel Multi-LLM Swarm Deliberation & Cross-Theater Handoff Orchestrator
  app.post('/api/swarm-deliberate', async (req, res) => {
    try {
      const {
        swarmId = 'swarm_umbra',
        swarmName = 'Manus Velium Umbra Cell',
        codenameBadge = 'TF-UMBRA',
        agenda = '',
        targetNationId = 'europa',
        sovereignName = 'Sovereign',
        agents = [],
        campaignSummary = '',
      } = req.body as {
        swarmId?: string;
        swarmName?: string;
        codenameBadge?: string;
        agenda?: string;
        targetNationId?: string;
        sovereignName?: string;
        agents?: Array<{
          id: string;
          name: string;
          officeTitle: string;
          clauseRef: string;
          preferredProvider?: string;
        }>;
        campaignSummary?: string;
      };

      const configuredProviders = VALID_LLM_PROVIDERS.map((id) => getProviderMeta(id))
        .filter((p) => p.configured)
        .sort((a, b) => (a.id === activeLlmConfig.provider ? -1 : b.id === activeLlmConfig.provider ? 1 : 0));
      if (configuredProviders.length === 0) {
        return res.status(503).json({
          error:
            'No LLM provider key is configured on the server. Using deterministic offline Swarm protocol.',
        });
      }

      const safeAgents = (Array.isArray(agents) ? agents : []).slice(0, 4);
      if (safeAgents.length === 0) {
        return res.status(400).json({ error: 'At least one Swarm agent is required.' });
      }

      // Execute parallel independent Multi-LLM agent turns honoring active default LLM first + automatic runtime failover!
      const agentTurns = await Promise.all(
        safeAgents.map(async (agent, idx) => {
          const assignedProvider = configuredProviders[idx % configuredProviders.length];
          const assignedModel =
            assignedProvider.id === activeLlmConfig.provider
              ? activeLlmConfig.model
              : assignedProvider.defaultModel;

          const peers = safeAgents.filter((p) => p.id !== agent.id);
          const peerList = peers.map((p) => `${p.id} (@${p.name})`).join(', ');

          const systemInstruction = [
            `You are ${agent.name} (${agent.officeTitle}, ${agent.clauseRef}), a member of Multi-Agent Swarm ${codenameBadge} (${swarmName}) in Lex Atlantis: Imperium.`,
            `Address fellow Swarm peers (${peerList || '@Imperator'}) using explicit @mentions (e.g. @${peers[0]?.name || sovereignName}, @Imperator).`,
            'Return strictly valid JSON with keys: body (1-2 sharp sentences with @mentions and clause citation), mentions (array of referenced agent IDs or "player"), vote ("APPROVE"|"VETO"), proposedOperationKind ("coordinated_destabilize"|"crisis_counter_sweep"|"scandal_tribunal_chain"|"sanctuary_aether_surge"|"praetorian_arena_strike"), handoffArtifact ("recon_vector"|"scandal_dossier"|"statutory_writ"|"aether_convoy"|"assimilation_seed"), handoffSummary (1 concise sentence).',
          ].join('\n');

          const prompt = [
            `Target Theater Nation ID: ${targetNationId}`,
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
            return {
              agentId: agent.id,
              agentName: agent.name,
              officeTitle: agent.officeTitle,
              mentions: Array.isArray(out.mentions) ? out.mentions.map(String) : ['player'],
              body: String(out.body || `@Imperator — [${codenameBadge}] synchronized under ${agent.clauseRef}.`),
              vote: String(out.vote || 'APPROVE').toUpperCase() === 'VETO' ? 'VETO' : 'APPROVE',
              proposedOperationKind: String(out.proposedOperationKind || 'coordinated_destabilize'),
              handoffArtifact: String(out.handoffArtifact || 'recon_vector'),
              handoffSummary: String(out.handoffSummary || `${agent.name} prepared cross-theater vector for ${targetNationId}.`),
              providerUsed: turnOutcome.providerUsed,
              modelUsed: turnOutcome.modelUsed,
              failoverNotice: turnOutcome.failoverNotice,
            };
          } catch {
            return {
              agentId: agent.id,
              agentName: agent.name,
              officeTitle: agent.officeTitle,
              mentions: ['player', ...(peers[0] ? [peers[0].id] : [])],
              body: `@${peers[0]?.name || sovereignName} @Imperator — [${codenameBadge}] holding cryptographic provenance on ${targetNationId} under ${agent.clauseRef}.`,
              vote: 'APPROVE',
              proposedOperationKind: 'coordinated_destabilize',
              handoffArtifact: 'recon_vector',
              handoffSummary: `${agent.name} locked tactical telemetry on ${targetNationId}.`,
              providerUsed: 'deterministic' as const,
              modelUsed: 'deterministic',
              failoverNotice: null,
            };
          }
        })
      );

      const leadTurn = agentTurns[0];
      const approvals = agentTurns.filter((t) => t.vote === 'APPROVE').length;

      return res.json({
        swarmId,
        sessionTitle: `${codenameBadge} Multi-LLM Swarm Deliberation`,
        clauseInvoked: '§4.4 Lex Cooperationis & §5.3 BFT',
        messages: agentTurns.map((t) => ({
          agentId: t.agentId,
          agentName: t.agentName,
          officeTitle: t.officeTitle,
          mentions: t.mentions,
          body: t.body,
          providerUsed: t.providerUsed,
          modelUsed: t.modelUsed,
        })),
        proposedOperation: {
          kind: leadTurn.proposedOperationKind,
          targetNationId,
        },
        handoff: {
          fromAgentId: leadTurn.agentId,
          artifactKind: leadTurn.handoffArtifact,
          targetNationId,
          summary: leadTurn.handoffSummary,
          potencyBonus: 12,
        },
        bftSummary: {
          approvals,
          totalVoters: agentTurns.length,
          passed: approvals >= Math.ceil((2 * agentTurns.length) / 3),
        },
      });
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : 'Swarm deliberation failed.';
      console.error('[/api/swarm-deliberate] error:', errMsg);
      return res.status(500).json({ error: errMsg });
    }
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true, fs: { strict: false } },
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

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Lex Atlantis: Imperium server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
