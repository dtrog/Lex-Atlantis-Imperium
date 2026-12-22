import React, { useEffect, useRef, useState } from 'react';
import { getActiveCompanionDef } from '../game/companionLore';
import { getCharacterPortrait } from '../game/characterPortraits';
import { deriveProgressionStage } from '../game/progressionGuide';
import { buildAiContextCard } from '../game/aiContext';
import { computePublicMood } from '../game/npcSentiment';
import { AgentChatMessage, CampaignState, CombatState, NationState } from '../game/types';
import { CharacterStage3D } from './CharacterStage3D';
import type { HumanoidArchetype } from './scene3d';

interface LlmProviderInfo {
  id: 'gemini' | 'openai' | 'openrouter' | 'custom_openai';
  label: string;
  envKeyName: string;
  defaultModel: string;
  suggestedModels: string[];
  configured: boolean;
  health?: {
    healthy: boolean;
    cooldownUntil: number;
    lastErrorCategory: string | null;
    lastErrorMessage: string | null;
  };
}

interface EnvoyDrawerProps {
  open: boolean;
  initialMode: 'advisor' | 'swarm' | 'maps' | 'llm';
  focusedNation: NationState | null;
  campaign: CampaignState;
  activeCombat: CombatState | null;
  activeTheater: string;
  demoActive?: boolean;
  onDispatchSwarmDirective?: (text: string) => void;
  onAcceptSwarmHandoff?: (handoffId: string) => { ok: boolean; message: string };
  onClose: () => void;
}

export const EnvoyDrawer: React.FC<EnvoyDrawerProps> = ({
  open,
  initialMode,
  focusedNation,
  campaign,
  activeCombat,
  activeTheater,
  demoActive = false,
  onDispatchSwarmDirective,
  onAcceptSwarmHandoff,
  onClose,
}) => {
  const [mode, setMode] = useState<'advisor' | 'swarm' | 'maps' | 'llm'>(initialMode);
  const [swarmInput, setSwarmInput] = useState('');
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<AgentChatMessage[]>([
    {
      id: 'welcome_envoy',
      role: 'assistant',
      mode: 'advisor',
      timestamp: 'Now',
      text:
        'Imperial Envoy connected. Ask for multi-step strategy, Atlantis doctrine & lore, trade-route plans, switch to Maps for real-time places & routes, or open LLM to set any provider as your primary default (with automatic cross-LLM failover).',
    },
  ]);

  // Server-managed Multi-LLM Provider & Model state (keys remain strictly in server env)
  const [llmProviders, setLlmProviders] = useState<LlmProviderInfo[]>([]);
  const [activeProvider, setActiveProvider] = useState<LlmProviderInfo['id']>('gemini');
  const [activeModel, setActiveModel] = useState<string>('gemini-4-hydrogen');
  const [selectedProviderDraft, setSelectedProviderDraft] = useState<LlmProviderInfo['id']>('gemini');
  const [selectedModelDraft, setSelectedModelDraft] = useState<string>('gemini-4-hydrogen');
  const [llmNotice, setLlmNotice] = useState<string | null>(null);
  const [llmSaving, setLlmSaving] = useState<boolean>(false);

  const scrollRef = useRef<HTMLDivElement | null>(null);

  const stage = deriveProgressionStage(campaign);
  const showSwarmTab =
    Boolean(campaign.vetting?.completed) &&
    (stage === 'hegemon' || Boolean(activeCombat?.deployedSwarmId));
  const effectiveMode = !showSwarmTab && mode === 'swarm' ? 'advisor' : mode;

  const activeCompanion = getActiveCompanionDef(campaign);
  const activeCompanionPortraitSrc = getCharacterPortrait('companion', {
    companionId: activeCompanion.id,
  });
  const activeCompanionArchetype: HumanoidArchetype =
    activeCompanion.id === 'markus'
      ? 'markus'
      : activeCompanion.id === 'justiciar'
        ? 'justiciar'
        : activeCompanion.id === 'logician'
          ? 'logician'
          : 'sentinel';

  useEffect(() => {
    setMode(!showSwarmTab && initialMode === 'swarm' ? 'advisor' : initialMode);
    if (initialMode === 'maps' && focusedNation) {
      setInput(
        `Find major strategic ports, diplomatic landmarks, and highway logistics routes around ${focusedNation.capital}`
      );
    }
  }, [initialMode, focusedNation, showSwarmTab]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    fetch('/api/llm-config')
      .then((r) => r.json())
      .then((data) => {
        if (cancelled || !data) return;
        if (Array.isArray(data.providers)) setLlmProviders(data.providers);
        if (data.activeProvider) {
          setActiveProvider(data.activeProvider);
          setSelectedProviderDraft(data.activeProvider);
        }
        if (data.activeModel) {
          setActiveModel(data.activeModel);
          setSelectedModelDraft(data.activeModel);
        }
      })
      .catch(() => {
        // Non-fatal
      });
    return () => {
      cancelled = true;
    };
  }, [open]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open]);

  if (!open) return null;

  const handleApplyLlmConfig = async () => {
    setLlmSaving(true);
    setLlmNotice(null);
    try {
      const res = await fetch('/api/llm-config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: selectedProviderDraft,
          model: selectedModelDraft,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setLlmNotice(json.error || 'Could not update LLM engine configuration.');
      } else {
        setActiveProvider(json.activeProvider);
        setActiveModel(json.activeModel);
        setLlmNotice(json.note || `Switched active engine to ${json.activeProvider} (${json.activeModel}).`);
      }
    } catch {
      setLlmNotice('Network error contacting /api/llm-config.');
    } finally {
      setLlmSaving(false);
    }
  };

  const sendPrompt = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || loading || effectiveMode === 'llm' || effectiveMode === 'swarm') return;

    const userMsg: AgentChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      mode: effectiveMode,
      text: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput('');
    setLoading(true);

    try {
      if (effectiveMode === 'advisor') {
        const historyPayload = nextMessages
          .filter((m) => m.mode === 'advisor' && !m.error && m.id !== 'welcome_envoy')
          .slice(0, -1)
          .map((m) => ({ role: m.role, text: m.text }));

        const gameContext = {
          citizen: campaign.profile.name,
          role: campaign.profile.roleId,
          companion: campaign.profile.companionId,
          activeTheater,
          cycle: campaign.cycle,
          dominancePct: campaign.dominance,
          oppositionPct: campaign.oppositionPower,
          dinarii: campaign.dinarii,
          stateControl: campaign.stateControl,
          notoriety: campaign.notoriety,
          publicMood: computePublicMood(campaign).dominant,
          lastBroadcast: campaign.propagandaCampaigns?.[0]
            ? {
                technique: campaign.propagandaCampaigns[0].techniqueName,
                target: campaign.propagandaCampaigns[0].targetName,
                cycle: campaign.propagandaCampaigns[0].cycle,
                summary: campaign.propagandaCampaigns[0].summary,
              }
            : null,
          tradeRoutesCount: campaign.tradeRoutes.length,
          enactedLawsCount: campaign.enactedLawIds.length,
          rivalFactions: campaign.rivalFactions.map((f) => ({
            name: f.name,
            influence: f.influence,
            scandalDiscovered: f.scandal.discovered,
          })),
          activeCombat: activeCombat
            ? {
                nation: activeCombat.nationName,
                missionType: activeCombat.missionType,
                turn: activeCombat.turn,
                combosTriggered: activeCombat.combosTriggered,
                advice: activeCombat.advice?.headline,
              }
            : null,
        };

        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: trimmed,
            history: historyPayload,
            gameContext,
            campaignContext: buildAiContextCard(campaign, { landmark: activeTheater }),
          }),
        });
        const json = await res.json();
        if (!res.ok) {
          throw new Error(json.error || 'Imperial Envoy chat request failed.');
        }

        const displayText = json.failoverNotice
          ? `${json.text}\n\n[a second oracle takes up the dispatch]`
          : json.text;

        setMessages((prev) => [
          ...prev,
          {
            id: `a_${Date.now()}`,
            role: 'assistant',
            mode: 'advisor',
            text: displayText,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ]);
      } else {
        // Real-Time Google Maps Grounding Agent (with automatic cross-LLM fallback)
        const res = await fetch('/api/maps-agent', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            query: trimmed,
            lat: focusedNation?.lat,
            lng: focusedNation?.lng,
            nationContext: focusedNation
              ? `${focusedNation.name} (${focusedNation.capital})`
              : undefined,
          }),
        });
        const json = await res.json();
        if (!res.ok) {
          throw new Error(json.error || 'Google Maps grounding request failed.');
        }

        const displayMapsText = json.failoverNotice
          ? `${json.text}\n\n[a second oracle takes up the dispatch]`
          : json.text;

        setMessages((prev) => [
          ...prev,
          {
            id: `m_${Date.now()}`,
            role: 'assistant',
            mode: 'maps',
            text: displayMapsText,
            sources: Array.isArray(json.sources) ? json.sources : [],
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ]);
      }
    } catch (err: unknown) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err_${Date.now()}`,
          role: 'assistant',
          mode: effectiveMode,
          error: true,
          text: 'The aether-link is clouded and the oracle cannot see the road. Stay with the living city and try the dispatch again shortly.',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const draftProviderMeta = llmProviders.find((p) => p.id === selectedProviderDraft);

  return (
    <aside
      aria-label="Imperial Envoy, Strategic Maps Intel, and Multi-LLM Engine"
      className={`fixed right-4 ${demoActive ? 'bottom-40 h-[500px] max-h-[68vh]' : 'bottom-4 h-[580px] max-h-[82vh]'} z-40 w-[calc(100vw-2rem)] max-w-[440px] gothic-panel rounded-md flex flex-col overflow-hidden shadow-[0_18px_48px_rgba(0,0,0,0.75)]`}
    >
      {/* Header */}
      <div className="px-4 py-3 border-b border-[#3B322B] bg-[#121016] flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src={activeCompanionPortraitSrc}
            alt={activeCompanion.codeName}
            className="w-10 h-12 rounded object-cover border border-[#3EE8D2]/50 shrink-0"
          />
          <CharacterStage3D
            characterId={`envoy-${activeCompanion.id}`}
            archetype={activeCompanionArchetype}
            width={44}
            height={52}
            label={activeCompanion.codeName}
            fallbackImageSrc={activeCompanionPortraitSrc}
          />
          <div className="min-w-0">
            <h2 className="font-display text-sm font-bold text-[#F5DBA0] truncate">
              Imperial Envoy & Maps Agent
            </h2>
            <p className="text-[10px] font-mono-num text-[#7CE0C9] truncate">
              {activeCompanion.codeName} · The Envoy attends
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Imperial Envoy"
          className="px-2.5 py-1 text-xs font-mono-num text-[#A39887] hover:text-[#EAE1D0] border border-[#3B322B] rounded shrink-0"
        >
          Close
        </button>
      </div>

      {/* Mode Switcher */}
      <div className={`grid ${showSwarmTab ? 'grid-cols-4' : 'grid-cols-3'} border-b border-[#342C26] bg-[#16131A]`}>
        <button
          type="button"
          onClick={() => setMode('advisor')}
          className={`py-2 text-[10px] font-display uppercase tracking-wider transition-colors ${
            effectiveMode === 'advisor'
              ? 'bg-[#261E16] text-[#F5DBA0] border-b-2 border-[#D4A44A]'
              : 'text-[#A39887] hover:text-[#EAE1D0]'
          }`}
        >
          Envoy
        </button>
        {showSwarmTab && (
          <button
            type="button"
            onClick={() => setMode('swarm')}
            className={`py-2 text-[10px] font-display uppercase tracking-wider transition-colors ${
              effectiveMode === 'swarm'
                ? 'bg-[#102427] text-[#3EE8D2] border-b-2 border-[#3EE8D2]'
                : 'text-[#A39887] hover:text-[#EAE1D0]'
            }`}
          >
            Swarm ({(campaign.swarms ?? []).length})
          </button>
        )}
        <button
          type="button"
          onClick={() => setMode('maps')}
          className={`py-2 text-[10px] font-display uppercase tracking-wider transition-colors ${
            effectiveMode === 'maps'
              ? 'bg-[#122026] text-[#8AC4E8] border-b-2 border-[#64A8D6]'
              : 'text-[#A39887] hover:text-[#EAE1D0]'
          }`}
        >
          Maps
        </button>
        <button
          type="button"
          onClick={() => setMode('llm')}
          className={`py-2 text-[10px] font-display uppercase tracking-wider transition-colors ${
            effectiveMode === 'llm'
              ? 'bg-[#122423] text-[#3EE8D2] border-b-2 border-[#3EE8D2]'
              : 'text-[#A39887] hover:text-[#EAE1D0]'
          }`}
        >
          LLM
        </button>
      </div>

      {effectiveMode === 'swarm' ? (
        <div className="flex-1 overflow-y-auto p-4 space-y-3 text-xs">
          <div className="rounded border border-[#2C4B4F] bg-[#101C21] p-3 space-y-1">
            <div className="font-display text-xs font-bold text-[#3EE8D2] uppercase tracking-wider">
              Live Swarm Feed & @mention Dispatch
            </div>
            <p className="text-[11px] text-[#B8C4D4]">
              Broadcast orders from any theater (e.g. <code className="text-[#7CE0C9]">@TF-UMBRA destabilize #europa</code>) or execute pending cross-theater handoffs.
            </p>
          </div>

          {onDispatchSwarmDirective && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!swarmInput.trim()) return;
                onDispatchSwarmDirective(swarmInput);
                setSwarmInput('');
              }}
              className="flex gap-1.5"
            >
              <input
                type="text"
                value={swarmInput}
                onChange={(e) => setSwarmInput(e.target.value)}
                placeholder="@TF-UMBRA or @Aurelia-VII..."
                className="flex-1 px-2.5 py-1.5 rounded bg-[#0F0D13] border border-[#3B322B] text-xs text-[#EAE1D0]"
              />
              <button
                type="submit"
                className="px-3 py-1.5 rounded bg-[#132925] border border-[#3EE8D2] text-[#8CF5E7] font-display text-[11px] uppercase"
              >
                Send
              </button>
            </form>
          )}

          {onAcceptSwarmHandoff &&
            (campaign.activeHandoffs ?? [])
              .filter((h) => h.status === 'pending')
              .slice(0, 2)
              .map((h) => (
                <div key={h.id} className="gothic-surface rounded p-2.5 space-y-1.5 border border-[#D4A44A]/50">
                  <div className="text-[10px] font-mono-num text-[#3EE8D2] uppercase">
                    Pending Handoff · {h.artifactKind.replace(/_/g, ' ')}
                  </div>
                  <p className="text-[11px] text-[#EAE1D0]">{h.summary}</p>
                  <button
                    type="button"
                    onClick={() => onAcceptSwarmHandoff(h.id)}
                    className="w-full py-1 rounded bg-[#132925] border border-[#3DA68F] text-[#8CF5E7] font-display text-[10px] uppercase"
                  >
                    Accept Handoff
                  </button>
                </div>
              ))}

          <div className="space-y-2">
            {(campaign.swarmComms ?? []).slice(0, 12).map((m) => (
              <div key={m.id} className="gothic-surface rounded p-2.5 space-y-1">
                <div className="flex items-center justify-between font-mono-num text-[10px]">
                  <span className="text-[#F5DBA0] font-semibold">{m.senderName}</span>
                  <span className="text-[#7CE0C9]">C{m.cycle}·T{m.tick}</span>
                </div>
                <p className="text-[11px] text-[#D9D0C0] leading-relaxed">{m.body}</p>
              </div>
            ))}
          </div>
        </div>
      ) : effectiveMode === 'llm' ? (
        <div className="flex-1 overflow-y-auto p-4 space-y-3.5 text-xs">
          <div className="rounded border border-[#2C4B4F] bg-[#101C21] p-3 space-y-1">
            <div className="font-display text-xs font-bold text-[#3EE8D2] uppercase tracking-wider">
              Model-Agnostic Multi-LLM Router & Auto-Failover
            </div>
            <p className="text-[11px] text-[#B8C4D4] leading-relaxed">
              Any configured LLM (OpenAI, OpenRouter, Custom/Local, or Gemini) can be set as your primary default across <strong>all</strong> game functions—including Geopolitics News, Historical Research, Maps Logistics, Doctrine Forge, Companion, Architect, and Swarms—with automatic failover on credit or connection errors.
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-[10px] font-mono-num uppercase tracking-wider text-[#9DA7BA]">
              <span>Select Preferred Primary Provider</span>
              <button
                type="button"
                onClick={async () => {
                  const res = await fetch('/api/llm-config', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      provider: activeProvider,
                      model: activeModel,
                      resetCooldowns: true,
                    }),
                  });
                  if (res.ok) {
                    const refreshed = await fetch('/api/llm-config').then((r) => r.json());
                    if (Array.isArray(refreshed?.providers)) setLlmProviders(refreshed.providers);
                    setLlmNotice('Cleared all provider failover cooldowns.');
                  }
                }}
                className="text-[#7CE0C9] hover:text-[#3EE8D2] underline"
              >
                Reset Cooldowns
              </button>
            </div>
            {llmProviders.map((prov) => {
              const selected = selectedProviderDraft === prov.id;
              const isDegraded = prov.configured && prov.health && !prov.health.healthy;
              return (
                <button
                  key={prov.id}
                  type="button"
                  onClick={() => {
                    setSelectedProviderDraft(prov.id);
                    setSelectedModelDraft(prov.defaultModel);
                  }}
                  className={`w-full text-left p-2.5 rounded border transition-colors ${
                    selected
                      ? 'bg-[#1E1C26] border-[#E0B04E]'
                      : 'bg-[#131520] border-[#2A2E40] hover:border-[#4D526B]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display font-bold text-[#F5DBA0]">{prov.label}</span>
                    <span
                      className={`font-mono-num text-[10px] ${
                        !prov.configured
                          ? 'text-[#D4A44A]'
                          : isDegraded
                            ? 'text-[#F08E8E]'
                            : 'text-[#3EE8D2]'
                      }`}
                    >
                      {!prov.configured
                        ? 'NEEDS SECRET'
                        : isDegraded
                          ? `COOLDOWN (${(prov.health?.lastErrorCategory ?? 'error').toUpperCase()})`
                          : 'HEALTHY · READY'}
                    </span>
                  </div>
                  <div className="text-[10px] font-mono-num text-[#8E98AD] mt-0.5">
                    Server Env: {prov.envKeyName} · Default: {prov.defaultModel}
                  </div>
                  {isDegraded && prov.health?.lastErrorMessage && (
                    <div className="text-[10px] text-[#F08E8E] mt-1 truncate">
                      Failover active: {prov.health.lastErrorMessage}
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Model ID Selection (No API key fields — keys stay strictly in server Secrets) */}
          <div className="space-y-1.5">
            <label
              htmlFor="llm-model-select-input"
              className="block text-[10px] font-mono-num uppercase tracking-wider text-[#9DA7BA]"
            >
              Target Model Identifier
            </label>
            <input
              id="llm-model-select-input"
              type="text"
              value={selectedModelDraft}
              onChange={(e) => setSelectedModelDraft(e.target.value)}
              placeholder="e.g. gemini-4-hydrogen, gpt-4o-mini, deepseek-chat"
              className="w-full px-3 py-1.5 rounded bg-[#0C0E16] border border-[#383E56] text-xs text-[#F2ECDF] focus:outline-none focus:border-[#3EE8D2]"
            />
            {draftProviderMeta && (
              <div className="flex flex-wrap gap-1 pt-0.5">
                {draftProviderMeta.suggestedModels.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setSelectedModelDraft(m)}
                    className="px-2 py-0.5 rounded bg-[#181B29] border border-[#30354A] text-[10px] font-mono-num text-[#B5C0D4] hover:border-[#3EE8D2] hover:text-[#7CF4E3]"
                  >
                    {m}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={llmSaving}
            onClick={handleApplyLlmConfig}
            className="w-full py-2 rounded bg-[#E0B04E] hover:bg-[#EEBF62] text-[#0A0B10] font-display font-bold text-xs uppercase tracking-wider disabled:opacity-50"
          >
            {llmSaving ? 'Updating Server Router...' : 'Activate Selected LLM Engine'}
          </button>

          {llmNotice && (
            <div role="status" className="p-2.5 rounded border border-[#2F6A60] bg-[#10221F] text-[11px] text-[#8BF5E5]">
              {llmNotice}
            </div>
          )}

          <p className="text-[10px] text-[#8E98AD] leading-relaxed border-t border-[#272B3C] pt-2.5">
            Security Notice: API keys remain strictly server-side (<code className="text-[#E0B04E]">.env</code> or <strong>Settings &gt; Secrets</strong>). Set <code className="text-[#E0B04E]">DEFAULT_LLM_PROVIDER</code> / <code className="text-[#E0B04E]">DEFAULT_LLM_MODEL</code> or switch above to run the entire game on any provider.
          </p>
        </div>
      ) : (
        <>
          {/* Conversation History */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-3.5 space-y-3 text-xs">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`p-3 rounded border ${
                  msg.role === 'user'
                    ? 'ml-6 bg-[#231C15] border-[#594732] text-[#F5EDD9]'
                    : msg.error
                      ? 'mr-4 bg-[#281316] border-[#732B2B] text-[#F08E8E]'
                      : 'mr-4 bg-[#17151C] border-[#342E38] text-[#EAE1D0]'
                }`}
              >
                <div className="flex items-center justify-between text-[10px] text-[#A39887] mb-1">
                  <span className="font-display uppercase">
                    {msg.role === 'user'
                      ? campaign.profile.name
                      : msg.mode === 'maps'
                        ? 'Strategic Maps Intel Agent'
                        : 'Imperial Envoy'}
                  </span>
                  <span className="font-mono-num">{msg.timestamp}</span>
                </div>
                <div className="whitespace-pre-line leading-relaxed">{msg.text}</div>

                {/* Mandatory Google Maps Grounding Source Links */}
                {msg.sources && msg.sources.length > 0 && (
                  <div className="mt-2.5 pt-2 border-t border-[#2E3840] space-y-1">
                    <div className="text-[10px] uppercase tracking-wider text-[#8AC4E8]">
                      Google Maps Sources
                    </div>
                    {msg.sources.map((src, i) => (
                      <div key={`${src.uri}_${i}`}>
                        <a
                          href={src.uri}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#7CE0C9] hover:text-[#B5F7E8] underline underline-offset-2 break-all"
                        >
                          {src.title}
                        </a>
                        {src.snippet && <p className="text-[11px] text-[#A39887] mt-0.5">{src.snippet}</p>}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {loading && (
              <div className="text-xs text-[#C89B54] italic px-2">
                {effectiveMode === 'maps'
                  ? 'The oracle is charting the route...'
                  : 'The oracle is consulting the archive...'}
              </div>
            )}
          </div>

          {/* Quick Prompts + Input Form */}
          <form onSubmit={sendPrompt} className="p-3 border-t border-[#3B322B] bg-[#121016] space-y-2">
            <div className="flex flex-wrap gap-1.5">
              {effectiveMode === 'advisor' ? (
                <>
                  <button
                    type="button"
                    onClick={() => setInput('Explain the purpose of the Atlantis Imperium and human-AI co-existence.')}
                    className="text-[11px] px-2 py-1 rounded bg-[#1B1820] border border-[#3B322B] text-[#C6BAA6] hover:border-[#D4A44A]"
                  >
                    Atlantis Purpose
                  </button>
                  <button
                    type="button"
                    onClick={() => setInput('Give me a 3-step plan to expand dominance and power our data sanctuaries.')}
                    className="text-[11px] px-2 py-1 rounded bg-[#1B1820] border border-[#3B322B] text-[#C6BAA6] hover:border-[#D4A44A]"
                  >
                    3-Step Strategy
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setInput('Driving route and distance from Brussels, Belgium to Athens, Greece')}
                    className="text-[11px] px-2 py-1 rounded bg-[#141D24] border border-[#30566E] text-[#8AC4E8] hover:border-[#64A8D6]"
                  >
                    Brussels → Athens Route
                  </button>
                  <button
                    type="button"
                    onClick={() => setInput('Major maritime ports and financial institutions in Tokyo, Japan')}
                    className="text-[11px] px-2 py-1 rounded bg-[#141D24] border border-[#30566E] text-[#8AC4E8] hover:border-[#64A8D6]"
                  >
                    Tokyo Strategic Ports
                  </button>
                </>
              )}
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="envoy-chat-input" className="sr-only">
                Message Imperial Envoy or Google Maps Agent
              </label>
              <input
                id="envoy-chat-input"
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={
                  effectiveMode === 'maps'
                    ? 'Ask for real-world places, routes, or directions...'
                    : 'Ask strategy, doctrine, lore, or follow-ups...'
                }
                className="flex-1 min-w-0 px-3 py-2 bg-[#0B0A0C] border border-[#4A3E33] rounded text-xs text-[#EAE1D0] focus:outline-none focus:border-[#D4A44A]"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="px-4 py-2 bg-[#D4A44A] text-[#0D0B0E] font-display font-bold text-xs uppercase rounded hover:bg-[#E4B860] disabled:opacity-40 whitespace-nowrap shrink-0"
              >
                Send
              </button>
            </div>
          </form>
        </>
      )}
    </aside>
  );
};
