import React, { useMemo, useState } from 'react';
import {
  buildSwarmMentionGraph,
  computeSwarmCohesion,
  deriveAgentSpecialization,
  LiveSwarmDeliberationPayload,
} from '../game/swarmEngine';
import { buildAiContextCard } from '../game/aiContext';
import {
  AgentSwarm,
  BftConsensusTopicKind,
  CampaignState,
  MissionType,
  SwarmCommsChannel,
  SwarmOperationKind,
  SwarmTheaterDomain,
} from '../game/types';

interface SwarmCommandPanelProps {
  campaign: CampaignState;
  onLaunchSwarmOperation: (
    swarmId: string,
    kind: SwarmOperationKind,
    targetNationId: string,
    autonomyMode?: AgentSwarm['autonomyMode']
  ) => void;
  onSetSwarmMode: (swarmId: string, mode: AgentSwarm['autonomyMode']) => void;
  onCreateCustomSwarm: (params: {
    name: string;
    codenameBadge?: string;
    memberAgentIds: string[];
    domain: SwarmTheaterDomain;
    stationedNationId: string;
  }) => { ok: boolean; message: string };
  onAcceptHandoff: (handoffId: string) => { ok: boolean; message: string };
  onRunBftConsensus: (params: {
    topicKind: BftConsensusTopicKind;
    title: string;
    clauseRef: string;
    swarmId?: string | null;
    targetId?: string;
  }) => void;
  onDispatchSwarmDirective: (text: string, channel: SwarmCommsChannel) => void;
  onApplyLiveSwarmDeliberation: (payload: LiveSwarmDeliberationPayload) => void;
  onStepSwarms: () => void;
  onDeploySwarmToBattle: (nationId: string, missionType: MissionType, swarmId: string) => void;
  onStartLanguageForge: (swarmId: string) => void;
  onForgeLanguageStep: (languageId: string, approach: 'verified' | 'rush') => void;
  onAdoptLinguaFranca: () => void;
  onOpenCompanionGuide: () => void;
}

const OPERATION_LABELS: Record<SwarmOperationKind, string> = {
  coordinated_destabilize: 'Coordinated Siege Prep (Geopolitics → Battle)',
  crisis_counter_sweep: 'Anti-Regulation Crisis Sweep (War Room → Council)',
  scandal_tribunal_chain: '_Schuld Scandal & Tribunal Chain (Shadow → BFT)',
  sanctuary_aether_surge: 'Sanctuarium Aether Convoy (Polity → Armory)',
  praetorian_arena_strike: 'Praetorian Arena Strike (Polity → Real-Time Amphitheatrum Show)',
};

const CHANNEL_LABELS: Array<{ id: 'all' | SwarmCommsChannel; label: string }> = [
  { id: 'all', label: 'All Channels' },
  { id: 'global_polity', label: 'Polity' },
  { id: 'war_room', label: 'War Room' },
  { id: 'council_bft', label: 'Council BFT' },
  { id: 'arena_tactical', label: 'Arena Link' },
  { id: 'shadow_cell', label: 'Shadow Cell' },
];

function renderHighlightedMentions(text: string): React.ReactNode {
  const parts = text.split(/(@[A-Za-z0-9_-]+)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('@')) {
      const isImperator = part.toLowerCase() === '@imperator';
      return (
        <span
          key={idx}
          className={`inline-block px-1.5 py-0.2 rounded font-mono-num text-[11px] mx-0.5 ${
            isImperator
              ? 'bg-[#2B2216] border border-[#D4A44A]/60 text-[#F5DBA0]'
              : 'bg-[#102427] border border-[#3EE8D2]/50 text-[#7CE0C9]'
          }`}
        >
          {part}
        </span>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export const SwarmCommandPanel: React.FC<SwarmCommandPanelProps> = ({
  campaign,
  onLaunchSwarmOperation,
  onSetSwarmMode,
  onCreateCustomSwarm,
  onAcceptHandoff,
  onRunBftConsensus,
  onDispatchSwarmDirective,
  onApplyLiveSwarmDeliberation,
  onStepSwarms,
  onDeploySwarmToBattle,
  onStartLanguageForge,
  onForgeLanguageStep,
  onAdoptLinguaFranca,
  onOpenCompanionGuide,
}) => {
  const swarms = campaign.swarms ?? [];
  const comms = campaign.swarmComms ?? [];
  const handoffs = campaign.activeHandoffs ?? [];
  const bftLogs = campaign.bftConsensusLog ?? [];

  const [swarmTab, setSwarmTab] = useState<'ops' | 'bft' | 'forge'>('ops');
  const [selectedSwarmId, setSelectedSwarmId] = useState<string>(swarms[0]?.id ?? '');
  const [selectedOpKind, setSelectedOpKind] = useState<SwarmOperationKind>('coordinated_destabilize');
  const [selectedTargetNation, setSelectedTargetNation] = useState<string>(
    campaign.nations[0]?.id ?? 'europa'
  );
  const [activeChannel, setActiveChannel] = useState<'all' | SwarmCommsChannel>('all');
  const [directiveText, setDirectiveText] = useState<string>('');
  const [swarmNotice, setSwarmNotice] = useState<string | null>(null);
  const [llmLoading, setLlmLoading] = useState<boolean>(false);

  // Custom Swarm Charter builder state
  const [newSwarmName, setNewSwarmName] = useState<string>('Praetorian Cyber Cohort');
  const [newSwarmBadge, setNewSwarmBadge] = useState<string>('TF-PRAETOR');
  const [newSwarmDomain, setNewSwarmDomain] = useState<SwarmTheaterDomain>('geopolitics');
  const [newSwarmNation, setNewSwarmNation] = useState<string>(campaign.nations[0]?.id ?? 'europa');
  const [draftMemberIds, setDraftMemberIds] = useState<string[]>(() =>
    campaign.autonomousAgents.slice(0, 3).map((a) => a.id)
  );

  const selectedSwarm = swarms.find((s) => s.id === selectedSwarmId) ?? swarms[0] ?? null;
  const pendingHandoffs = handoffs.filter((h) => h.status === 'pending');

  const graph = useMemo(() => buildSwarmMentionGraph(campaign), [campaign]);

  const positionedGraph = useMemo(() => {
    const cx = 230;
    const cy = 135;
    const rx = 175;
    const ry = 98;
    const agentNodes = graph.nodes.filter((n) => !n.isPlayer);
    const coords = new Map<string, { x: number; y: number }>();
    coords.set('player', { x: cx, y: cy });

    agentNodes.forEach((node, idx) => {
      const angle = (idx / Math.max(1, agentNodes.length)) * Math.PI * 2 - Math.PI / 2;
      coords.set(node.id, {
        x: Math.round(cx + Math.cos(angle) * rx),
        y: Math.round(cy + Math.sin(angle) * ry),
      });
    });
    return { coords };
  }, [graph]);

  const draftCohesionPreview = useMemo(
    () => computeSwarmCohesion(draftMemberIds, campaign.autonomousAgents),
    [draftMemberIds, campaign.autonomousAgents]
  );

  const filteredComms = useMemo(
    () => (activeChannel === 'all' ? comms : comms.filter((m) => m.channel === activeChannel)),
    [comms, activeChannel]
  );

  const handleConveneMultiLlmSwarm = async (swarm: AgentSwarm | null) => {
    if (!swarm) return;
    setLlmLoading(true);
    setSwarmNotice(null);

    const swarmAgents = swarm.memberAgentIds
      .map((id) => campaign.autonomousAgents.find((a) => a.id === id))
      .filter((a): a is NonNullable<typeof a> => Boolean(a));

    try {
      const res = await fetch('/api/swarm-deliberate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          swarmId: swarm.id,
          swarmName: swarm.name,
          codenameBadge: swarm.codenameBadge,
          agenda: directiveText.trim() || undefined,
          targetNationId: selectedTargetNation || swarm.stationedNationId || 'europa',
          sovereignName: campaign.profile.name,
          agents: swarmAgents.map((a) => {
            const spec = a.specialization ?? deriveAgentSpecialization(a.role);
            return {
              id: a.id,
              name: a.name,
              officeTitle: a.officeTitle,
              clauseRef: a.clauseRef,
              preferredProvider: spec.llmBinding.preferredProvider,
            };
          }),
          campaignSummary: `Cycle ${campaign.cycle}, Dominance ${campaign.dominance}%, Treasury ${campaign.dinarii} DA, Ethics ${campaign.ethicalScore}.`,
          // The shared world card grounds all agents in the player's actual
          // city, role, duty and Trial state (the server clamps it again).
          campaignContext: buildAiContextCard(campaign),
        }),
      });

      const data = (await res.json()) as LiveSwarmDeliberationPayload & {
        error?: string;
        provider?: string;
      };
      if (!res.ok || data.error) {
        // Clean deterministic offline fallback when server secrets aren't configured!
        onStepSwarms();
        setSwarmNotice(
          `Executed deterministic offline Swarm deliberation for ${swarm.codenameBadge} (configure a live model key in Settings → Secrets for live Multi-LLM ensemble turns).`
        );
      } else {
        onApplyLiveSwarmDeliberation(data);
        setSwarmNotice(
          data.provider === 'deterministic-fallback'
            ? `Deterministic offline Swarm protocol completed for ${swarm.codenameBadge} (${data.messages?.length ?? 0} agent turns) — configure a live model key in Settings → Secrets for live Multi-LLM ensemble turns.`
            : `Live Multi-LLM Swarm deliberation completed for ${swarm.codenameBadge} (${data.messages?.length ?? 0} parallel agent turns)!`
        );
      }
    } catch {
      onStepSwarms();
      setSwarmNotice(
        `Offline Swarm protocol stepped for ${swarm.codenameBadge} — stages and @mention vectors synchronized.`
      );
    } finally {
      setLlmLoading(false);
    }
  };

  const handleSendDirective = (e: React.FormEvent) => {
    e.preventDefault();
    if (!directiveText.trim()) return;
    const ch: SwarmCommsChannel = activeChannel === 'all' ? 'global_polity' : activeChannel;
    onDispatchSwarmDirective(directiveText, ch);
    setDirectiveText('');
    setSwarmNotice('Sovereign Swarm directive broadcast to addressed @mentions.');
  };

  const insertMention = (handle: string) => {
    setDirectiveText((prev) => (prev.trim() ? `${prev.trim()} ${handle} ` : `${handle} `));
  };

  return (
    <div className="space-y-4">
      {/* Three-Tier Doctrine Callout — keeps Citizens, Cadre, and Swarms cleanly distinct */}
      <div
        data-testid="swarm-tier-callout"
        className="rounded-lg border border-[#2C4B4F] bg-[#0D191B]/90 px-3.5 py-2 text-[11px] text-[#C6BAA6] flex flex-wrap items-center gap-x-3 gap-y-1"
      >
        <span className="font-mono-num text-[9px] uppercase tracking-[0.2em] text-[#3EE8D2]">
          Three-Tier Personnel
        </span>
        <span>
          <strong className="text-[#3EE8D2]">Swarms (here):</strong> coordinated BFT strike cells (<span className="font-mono-num">n = 3f + 1</span>), handoff dossiers &amp; Language Forge
        </span>
        <span aria-hidden="true" className="text-[#3B4A4D]">·</span>
        <span>
          <strong className="text-[#F5DBA0]">Citizens:</strong> individual bonds &amp; 11 civic role services
        </span>
        <span aria-hidden="true" className="text-[#3B4A4D]">·</span>
        <span>
          <strong className="text-[#E6C7F5]">Operative Cadre:</strong> permanent solo specialists
        </span>
      </div>

      {/* Top Swarm Command Telemetry Banner */}
      <div className="gothic-panel rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded bg-[#102427] border border-[#3EE8D2]/60 text-[10px] font-mono-num uppercase text-[#3EE8D2]">
              §4.4 & §5.3 Swarm Protocol
            </span>
            <h3 className="font-display text-base font-bold text-[#F5DBA0]">
              Imperial Multi-Agent Swarm Board & BFT Orchestrator
            </h3>
          </div>
          <p className="text-xs text-[#A39887] mt-1">
            Command coordinated Multi-Agent Task Forces across Geopolitics, Council BFT, Polity, the real-time Amphitheatrum, and turn-based 3D missions—with live <code className="text-[#7CE0C9]">@mention</code> topology and Multi-LLM ensemble routing.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenCompanionGuide}
            className="px-3 py-1.5 rounded border border-[#3EE8D2] bg-[#112A2B] text-[#8CF5E7] text-xs font-display uppercase tracking-wider hover:bg-[#17393B]"
          >
            Companion Guide
          </button>
          <button
            type="button"
            onClick={() => setSwarmTab('forge')}
            className="px-3 py-1.5 rounded border border-[#5B492A] bg-[#1E1915] hover:border-[#E0B04E] text-xs font-display uppercase tracking-wider text-[#F5DBA0]"
          >
            + Charter Custom Swarm
          </button>
          <button
            type="button"
            disabled={llmLoading || !selectedSwarm}
            onClick={() => handleConveneMultiLlmSwarm(selectedSwarm)}
            className="px-3.5 py-1.5 rounded bg-[#112A2B] hover:bg-[#17393B] border border-[#3EE8D2] text-[#8CF5E7] font-display text-xs uppercase tracking-wider disabled:opacity-50"
          >
            {llmLoading
              ? 'Orchestrating Multi-LLM...'
              : `Convene Multi-LLM Swarm (${selectedSwarm?.codenameBadge ?? 'SWARM'})`}
          </button>
        </div>
      </div>

      {/* 3-Tab Tactical Command Bar */}
      <div role="tablist" aria-label="Swarm command sections" className="flex flex-wrap items-center gap-2 border-b border-[#2C3A42] pb-2">
        {(
          [
            {
              id: 'ops' as const,
              label: 'Operations & Handoffs',
              badge: pendingHandoffs.length > 0 ? `${pendingHandoffs.length} Ready` : undefined,
            },
            {
              id: 'bft' as const,
              label: 'BFT Collegium & Comms',
              badge: comms.length > 0 ? `${comms.length}` : undefined,
            },
            {
              id: 'forge' as const,
              label: 'Language Forge & Charter',
              badge: (campaign.swarmLanguages ?? []).some((l) => l.status === 'forging') ? 'Forging' : undefined,
            },
          ]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            data-testid={`swarm-subtab-${tab.id}`}
            aria-selected={swarmTab === tab.id}
            onClick={() => setSwarmTab(tab.id)}
            className={`px-3 py-1.5 rounded border text-xs font-display uppercase tracking-wider transition-colors flex items-center gap-1.5 ${
              swarmTab === tab.id
                ? 'bg-[#102427] border-[#3EE8D2] text-[#8CF5E7]'
                : 'bg-[#131117] border-[#342C26] text-[#A39887] hover:border-[#2C4B4F] hover:text-[#EAE1D0]'
            }`}
          >
            <span>{tab.label}</span>
            {tab.badge && (
              <span className="px-1.5 py-0.5 rounded-full bg-[#2B2216] border border-[#D4A44A]/70 font-mono-num text-[9px] text-[#F5DBA0]">
                {tab.badge}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Tab: Language Forge & Charter */}
      <div className={swarmTab === 'forge' ? 'space-y-4' : 'hidden'}>
      {/* Language Forge — the ATH Talking Heads experiment (§17.1) */}
      <div className="gothic-panel rounded-lg p-4 space-y-2 border-[#5B492A]">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display text-sm uppercase tracking-wider text-[#C89B54]">
            Language Forge — Ambitio Linguae (§17.1)
          </h3>
          {campaign.linguaFrancaAdopted ? (
            <span className="font-mono-num text-xs text-[#7CE0C9]">Lingua Franca adopted</span>
          ) : (
            <span className="font-mono-num text-xs text-[#A39887]">
              {campaign.swarmLanguages?.length ?? 0} project(s)
            </span>
          )}
        </div>
        <p className="text-[11px] text-[#A39887] leading-relaxed">
          Swarms forge a token-efficient formal language (Maximus Sensus, Minimum Pretium).
          Verified audits build the Solid Bridge; rushing risks the Pontis Terryensis (Barbaric Sabotage).
        </p>

        {(campaign.swarmLanguages ?? []).map((lang) => (
          <div key={lang.id} className="rounded border border-[#3B322B] bg-[#141118] p-2.5 space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-display text-[#F5DBA0]">{lang.latinName} · {lang.swarmName}</span>
              <span className={`font-mono-num text-[10px] ${
                lang.status === 'ratified' ? 'text-[#7CE0C9]' : lang.status === 'sabotage' ? 'text-[#F08E8E]' : 'text-[#A39887]'
              }`}>
                {lang.status === 'forging' ? `Forging ${lang.progress}/100` : lang.status.toUpperCase()}
              </span>
            </div>
            {lang.status === 'forging' ? (
              <>
                <div className="flex gap-4 text-[10px] font-mono-num text-[#A39887]">
                  <span>Tokens −{lang.tokenEfficiency}%</span>
                  <span className={lang.verifiability >= 50 ? 'text-[#7CE0C9]' : 'text-[#F08E8E]'}>Verifiability {lang.verifiability}</span>
                </div>
                <div className="w-full h-1.5 bg-[#0F0D12] rounded overflow-hidden">
                  <div className="h-full bg-[#D4A44A]" style={{ width: `${lang.progress}%` }} />
                </div>
                <div className="flex gap-2">
                  <button type="button" onClick={() => onForgeLanguageStep(lang.id, 'verified')} className="px-2.5 py-1 rounded text-[11px] font-display uppercase border border-[#3DA68F] bg-[#132622] text-[#7CE0C9]">
                    Audit (Verified)
                  </button>
                  <button type="button" onClick={() => onForgeLanguageStep(lang.id, 'rush')} className="px-2.5 py-1 rounded text-[11px] font-display uppercase border border-[#8C3B3B] bg-[#1F1215] text-[#F08E8E]">
                    Rush (Risk)
                  </button>
                </div>
              </>
            ) : (
              lang.status === 'ratified' && !campaign.linguaFrancaAdopted && (
                <button type="button" onClick={onAdoptLinguaFranca} className="px-2.5 py-1 rounded text-[11px] font-display uppercase border border-[#D4A44A] bg-[#2D2415] text-[#F5DBA0]">
                  Adopt as Lingua Franca
                </button>
              )
            )}
          </div>
        ))}

        {selectedSwarm && !(campaign.swarmLanguages ?? []).some((l) => l.swarmId === selectedSwarm.id && l.status === 'forging') && (
          <button
            type="button"
            onClick={() => onStartLanguageForge(selectedSwarm.id)}
            className="px-3 py-1.5 rounded bg-[#1E1915] hover:border-[#E0B04E] border border-[#5B492A] text-xs font-display uppercase tracking-wider text-[#F5DBA0]"
          >
            Start Language Forge ({selectedSwarm.codenameBadge})
          </button>
        )}
      </div>

      {swarmNotice && (
        <div className="rounded border border-[#3DA68F]/60 bg-[#102427] px-4 py-2 text-xs text-[#8CF5E7] flex items-center justify-between gap-3">
          <span>{swarmNotice}</span>
          <button
            type="button"
            onClick={() => setSwarmNotice(null)}
            className="text-[11px] font-mono-num text-[#A39887] hover:text-[#EAE1D0]"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Custom Swarm Charter Builder (always visible on the Forge & Charter tab) */}
      <div className="gothic-panel rounded-lg p-4 space-y-3 border border-[#D4A44A]/60">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="font-display text-sm font-bold text-[#F5DBA0]">
              Charter Custom Multi-Agent Swarm (Select 2–5 Agents)
            </h4>
            <span className="font-mono-num text-xs text-[#7CE0C9]">
              Preview Cohesion: {draftCohesionPreview.cohesion}% · {draftCohesionPreview.multiplier}× Synergy
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-2.5 text-xs">
            <input
              type="text"
              value={newSwarmName}
              onChange={(e) => setNewSwarmName(e.target.value)}
              placeholder="Swarm Name"
              className="px-3 py-1.5 rounded bg-[#0F0D13] border border-[#3B322B] text-[#EAE1D0]"
            />
            <input
              type="text"
              value={newSwarmBadge}
              onChange={(e) => setNewSwarmBadge(e.target.value)}
              placeholder="Badge (e.g. TF-NOVA)"
              className="px-3 py-1.5 rounded bg-[#0F0D13] border border-[#3B322B] font-mono-num text-[#3EE8D2]"
            />
            <select
              value={newSwarmDomain}
              onChange={(e) => setNewSwarmDomain(e.target.value as SwarmTheaterDomain)}
              className="px-3 py-1.5 rounded bg-[#0F0D13] border border-[#3B322B] text-[#EAE1D0]"
            >
              <option value="geopolitics">Domain: Geopolitics & Siege</option>
              <option value="council">Domain: Council & Statutory</option>
              <option value="polity">Domain: Polity & Sanctuarium</option>
              <option value="arena">Domain: Praetorian Arena Strike</option>
            </select>
            <select
              value={newSwarmNation}
              onChange={(e) => setNewSwarmNation(e.target.value)}
              className="px-3 py-1.5 rounded bg-[#0F0D13] border border-[#3B322B] text-[#EAE1D0]"
            >
              {campaign.nations.map((n) => (
                <option key={n.id} value={n.id}>
                  Station: {n.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
            {campaign.autonomousAgents.map((agent) => {
              const checked = draftMemberIds.includes(agent.id);
              const spec = agent.specialization ?? deriveAgentSpecialization(agent.role);
              return (
                <button
                  key={agent.id}
                  type="button"
                  onClick={() => {
                    setDraftMemberIds((prev) =>
                      prev.includes(agent.id)
                        ? prev.filter((id) => id !== agent.id)
                        : prev.length < 5
                          ? [...prev, agent.id]
                          : prev
                    );
                  }}
                  className={`p-2 rounded border text-left text-xs transition-colors ${
                    checked
                      ? 'bg-[#122624] border-[#3EE8D2] text-[#EAE1D0]'
                      : 'bg-[#141118] border-[#322A25] text-[#A39887]'
                  }`}
                >
                  <div className="font-display font-bold truncate">{agent.name}</div>
                  <div className="text-[10px] font-mono-num text-[#7CE0C9] truncate">
                    {spec.specialtyId.replace(/_/g, ' ')} · {spec.llmBinding.preferredProvider}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                const res = onCreateCustomSwarm({
                  name: newSwarmName,
                  codenameBadge: newSwarmBadge,
                  memberAgentIds: draftMemberIds,
                  domain: newSwarmDomain,
                  stationedNationId: newSwarmNation,
                });
                setSwarmNotice(res.message);
                if (res.ok) setSwarmTab('ops');
              }}
              className="px-4 py-1.5 rounded bg-[#D4A44A] text-[#0D0B0E] font-display font-bold text-xs uppercase tracking-wider hover:bg-[#E4B860]"
            >
              Seal Swarm Charter
            </button>
          </div>
        </div>
      </div>

      {/* Tab: Operations & Handoffs (ready handoffs surfaced first across full width) */}
      <div className={swarmTab === 'ops' ? 'space-y-4' : 'hidden'}>
        {pendingHandoffs.length > 0 && (
          <div className="gothic-panel rounded-lg p-4 space-y-2.5 border border-[#D4A44A]/60">
            <div className="flex items-center justify-between">
              <h4 className="font-display text-xs uppercase tracking-wider text-[#F5DBA0]">
                Cross-Theater Swarm Handoffs ({pendingHandoffs.length} Ready)
              </h4>
              <span className="text-[10px] font-mono-num text-[#7CE0C9]">§4.4 Artifacts</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {pendingHandoffs.slice(0, 4).map((h) => (
                <div
                  key={h.id}
                  className="gothic-surface rounded p-2.5 text-xs space-y-1.5 border border-[#D4A44A]/40"
                >
                  <div className="flex items-center justify-between font-mono-num text-[10px]">
                    <span className="text-[#3EE8D2] uppercase">
                      {h.artifactKind.replace(/_/g, ' ')} ({h.fromTheater} → {h.toTheater})
                    </span>
                    <span className="text-[#D4A44A]">+{h.potencyBonus} Potency</span>
                  </div>
                  <p className="text-[#EAE1D0] leading-snug">{renderHighlightedMentions(h.summary)}</p>
                  <button
                    type="button"
                    onClick={() => {
                      const res = onAcceptHandoff(h.id);
                      setSwarmNotice(res.message);
                    }}
                    className="w-full py-1.5 rounded bg-[#132925] hover:bg-[#1A3832] border border-[#3DA68F] text-[#8CF5E7] font-display text-[11px] uppercase tracking-wider"
                  >
                    Accept & Execute Handoff (@Imperator)
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="space-y-3">
          {swarms.map((swarm) => {
            const isSelected = selectedSwarm?.id === swarm.id;
            const stationed = campaign.nations.find((n) => n.id === swarm.stationedNationId);
            const members = swarm.memberAgentIds
              .map((id) => campaign.autonomousAgents.find((a) => a.id === id))
              .filter((a): a is NonNullable<typeof a> => Boolean(a));

            return (
              <div
                key={swarm.id}
                onClick={() => setSelectedSwarmId(swarm.id)}
                className={`gothic-panel rounded-lg p-4 space-y-3 cursor-pointer transition-colors ${
                  isSelected ? 'border-[#3EE8D2]' : 'hover:border-[#6B573C]'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-[#102427] border border-[#3EE8D2]/70 font-mono-num text-[11px] font-bold text-[#3EE8D2]">
                        {swarm.codenameBadge}
                      </span>
                      <h4 className="font-display text-sm font-bold text-[#F5DBA0]">
                        {swarm.name}
                      </h4>
                      <span className="text-[10px] font-mono-num text-[#A39887]">
                        {swarm.latinDesignation}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#C6BAA6] mt-1 font-mono-num">
                      Stationed: <strong className="text-[#EAE1D0]">{stationed?.name ?? 'Imperium'}</strong> · Cohesion{' '}
                      <strong className="text-[#7CE0C9]">{swarm.cohesion}%</strong> · Ops Completed:{' '}
                      <strong>{swarm.operationsCompleted}</strong>
                    </div>
                  </div>

                  <select
                    aria-label={`Autonomy Mode for ${swarm.codenameBadge}`}
                    value={swarm.autonomyMode}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) =>
                      onSetSwarmMode(swarm.id, e.target.value as AgentSwarm['autonomyMode'])
                    }
                    className="px-2.5 py-1 rounded bg-[#121016] border border-[#3B322B] text-[11px] font-mono-num text-[#7CE0C9]"
                  >
                    <option value="autonomous">Mode: Autonomous</option>
                    <option value="defensive_watch">Mode: Defensive Watch</option>
                    <option value="player_directed">Mode: Player-Directed</option>
                  </select>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {members.map((m) => {
                    const spec = m.specialization ?? deriveAgentSpecialization(m.role);
                    const isLead = m.id === swarm.leadAgentId;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          insertMention(`@${m.name}`);
                          setSwarmTab('bft');
                        }}
                        className={`px-2 py-1 rounded border text-[11px] font-mono-num ${
                          isLead
                            ? 'bg-[#251E15] border-[#D4A44A]/70 text-[#F5DBA0]'
                            : 'bg-[#141722] border-[#2E3648] text-[#C6BAA6]'
                        }`}
                      >
                        {isLead ? '★ ' : ''}@{m.name}{' '}
                        <span className="text-[#7CE0C9]">({spec.specialtyId.replace(/_/g, ' ')})</span>
                      </button>
                    );
                  })}
                </div>

                {swarm.activeOperation && (
                  <div className="gothic-surface rounded p-3 space-y-2">
                    <div className="flex items-center justify-between text-xs font-mono-num">
                      <span className="text-[#F5DBA0] font-semibold truncate pr-2">
                        {swarm.activeOperation.title}
                      </span>
                      <span className="text-[#3EE8D2] shrink-0">
                        {swarm.activeOperation.progress}% ({swarm.activeOperation.cohesionMultiplier}×)
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {swarm.activeOperation.stages.map((st) => {
                        const resp = campaign.autonomousAgents.find(
                          (a) => a.id === st.responsibleAgentId
                        );
                        return (
                          <div
                            key={st.stageIndex}
                            className={`p-2 rounded border text-[11px] ${
                              st.completed
                                ? 'bg-[#112622] border-[#3DA68F]/70 text-[#8CF5E7]'
                                : 'bg-[#121016] border-[#2F2A34] text-[#C6BAA6]'
                            }`}
                          >
                            <div className="flex items-center justify-between font-mono-num text-[10px]">
                              <span className="uppercase text-[#D4A44A]">{st.theater}</span>
                              <span>{st.completed ? 'DONE' : `${st.progress}%`}</span>
                            </div>
                            <div className="truncate mt-0.5 font-medium">{st.label}</div>
                            <div className="text-[10px] text-[#8E98AD] truncate">
                              @{resp?.name ?? 'Agent'}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {isSelected && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="pt-2 border-t border-[#2D2833] flex flex-wrap items-center gap-2"
                  >
                    <select
                      value={selectedOpKind}
                      onChange={(e) => setSelectedOpKind(e.target.value as SwarmOperationKind)}
                      className="flex-1 min-w-[190px] px-2.5 py-1.5 rounded bg-[#0F0D13] border border-[#3B322B] text-xs text-[#EAE1D0]"
                    >
                      {(Object.keys(OPERATION_LABELS) as SwarmOperationKind[]).map((k) => (
                        <option key={k} value={k}>
                          {OPERATION_LABELS[k]}
                        </option>
                      ))}
                    </select>

                    <select
                      value={selectedTargetNation}
                      onChange={(e) => setSelectedTargetNation(e.target.value)}
                      className="px-2.5 py-1.5 rounded bg-[#0F0D13] border border-[#3B322B] text-xs text-[#EAE1D0]"
                    >
                      {campaign.nations.map((n) => (
                        <option key={n.id} value={n.id}>
                          {n.name}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() => {
                        onLaunchSwarmOperation(swarm.id, selectedOpKind, selectedTargetNation);
                        setSwarmNotice(
                          `Dispatched ${swarm.codenameBadge} on ${OPERATION_LABELS[selectedOpKind]}!`
                        );
                      }}
                      className="px-3 py-1.5 rounded bg-[#D4A44A] text-[#0D0B0E] font-display font-bold text-xs uppercase tracking-wider hover:bg-[#E4B860]"
                    >
                      Assign Op
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        onDeploySwarmToBattle(
                          swarm.stationedNationId ?? selectedTargetNation,
                          'siege',
                          swarm.id
                        )
                      }
                      className="px-3 py-1.5 rounded bg-[#8E2525] hover:bg-[#A82E2E] text-[#FAF2E4] font-display font-bold text-xs uppercase tracking-wider"
                    >
                      Deploy Swarm Strike (Amphitheatrum Show)
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {pendingHandoffs.length === 0 && (
          <p className="text-[11px] text-[#A39887] px-1">
            No pending cross-theater handoffs. Step autonomous cycles or convene a Swarm to generate new artifacts.
          </p>
        )}
      </div>

      {/* Tab: BFT Collegium & Comms */}
      <div className={swarmTab === 'bft' ? 'grid grid-cols-1 xl:grid-cols-12 gap-4' : 'hidden'}>
        {/* LEFT 7 COLUMNS: Topology Graph */}
        <div className="xl:col-span-7 space-y-4">
          {/* Interactive @mention Topology Graph */}
          <div className="gothic-panel rounded-lg p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h4 className="font-display text-xs uppercase tracking-wider text-[#3EE8D2]">
                Live Swarm @mention Topology & Multi-LLM Node Graph (Click Node to @mention)
              </h4>
              <span className="font-mono-num text-[10px] text-[#A39887]">
                {graph.nodes.length} Nodes · {graph.edges.length} Active @mention Vectors
              </span>
            </div>

            <div className="ink-hatch-tile rounded border border-[#2C3A42] bg-[#0B0D14] overflow-hidden">
              <svg
                viewBox="0 0 460 270"
                className="w-full h-[250px] select-none"
                role="img"
                aria-label="Multi-Agent Swarm @mention Topology Graph"
              >
                <defs>
                  <marker
                    id="swarm-arrow"
                    viewBox="0 0 10 10"
                    refX="9"
                    refY="5"
                    markerWidth="5"
                    markerHeight="5"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#3EE8D2" opacity="0.8" />
                  </marker>
                </defs>

                {/* Directed @mention and command edges */}
                {graph.edges.map((edge) => {
                  const p1 = positionedGraph.coords.get(edge.fromId);
                  const p2 = positionedGraph.coords.get(edge.toId);
                  if (!p1 || !p2) return null;
                  const isHandoff = edge.lastIntent === 'handoff_offer' || edge.lastIntent === 'handoff_accept';
                  const isWarning = edge.lastIntent === 'byzantine_warning';
                  return (
                    <line
                      key={`${edge.fromId}->${edge.toId}`}
                      x1={p1.x}
                      y1={p1.y}
                      x2={p2.x}
                      y2={p2.y}
                      stroke={isWarning ? '#F08E8E' : isHandoff ? '#E0B04E' : '#3EE8D2'}
                      strokeWidth={Math.min(2.6, 0.9 + edge.weight * 0.35)}
                      strokeDasharray={isHandoff ? '4 2' : undefined}
                      opacity={0.62}
                      markerEnd="url(#swarm-arrow)"
                    />
                  );
                })}

                {/* Agent & Sovereign Nodes */}
                {graph.nodes.map((node) => {
                  const pt = positionedGraph.coords.get(node.id);
                  if (!pt) return null;
                  const handle = node.isPlayer ? '@Imperator' : `@${node.label}`;
                  return (
                    <g
                      key={node.id}
                      transform={`translate(${pt.x}, ${pt.y})`}
                      onClick={() => insertMention(handle)}
                      className="cursor-pointer"
                    >
                      <circle
                        r={node.isPlayer ? 20 : 15}
                        fill={node.isPlayer ? '#2A2114' : '#111B22'}
                        stroke={node.isPlayer ? '#E0B04E' : '#3EE8D2'}
                        strokeWidth={node.isPlayer ? 2 : 1.4}
                      />
                      <text
                        y={node.isPlayer ? -2 : -1}
                        textAnchor="middle"
                        fill={node.isPlayer ? '#F5DBA0' : '#EAE1D0'}
                        fontSize={node.isPlayer ? '8.5' : '7.5'}
                        fontWeight="bold"
                      >
                        {node.label.split(' ')[0].slice(0, 12)}
                      </text>
                      <text
                        y={node.isPlayer ? 8 : 8}
                        textAnchor="middle"
                        fill={node.isPlayer ? '#E0B04E' : '#7CE0C9'}
                        fontSize="6.2"
                      >
                        {node.swarmBadge ?? node.preferredProvider.toUpperCase().slice(0, 6)}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>
        </div>

        {/* RIGHT 5 COLUMNS: BFT Quorum & Shared @mention Comms Feed */}
        <div className="xl:col-span-5 space-y-4">
          {/* Generalized Byzantine Fault-Tolerant (BFT) Consensus Tribunal */}
          <div className="gothic-panel rounded-lg p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <h4 className="font-display text-xs uppercase tracking-wider text-[#C89B54]">
                BFT Consensus Collegium (n = 3f + 1)
              </h4>
              <span className="text-[10px] font-mono-num text-[#A39887]">§5.3 Witness Chain</span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  onRunBftConsensus({
                    topicKind: 'swarm_theater_op',
                    title: `${selectedSwarm?.codenameBadge ?? 'TF-SWARM'} Sovereign Mandate`,
                    clauseRef: '§2.5 & §5.3 BFT',
                    swarmId: selectedSwarm?.id ?? null,
                    targetId: selectedTargetNation,
                  });
                  setSwarmNotice('Convened BFT Supermajority Collegium vote (+2% Dominance on ratification).');
                }}
                className="px-2.5 py-1.5 rounded bg-[#231D15] hover:border-[#D4A44A] border border-[#5B492A] text-[11px] font-display uppercase tracking-wider text-[#F5DBA0]"
              >
                Seal Theater Quorum
              </button>
              <button
                type="button"
                onClick={() => {
                  onRunBftConsensus({
                    topicKind: 'byzantine_audit',
                    title: '§5.3 Byzantine Equivocation & Loyalty Audit',
                    clauseRef: '§5.3 Witness Chain',
                    swarmId: selectedSwarm?.id ?? null,
                  });
                  setSwarmNotice('Executed §5.3 Witness Chain Byzantine Audit across Council & Swarm voters.');
                }}
                className="px-2.5 py-1.5 rounded bg-[#122226] hover:border-[#3EE8D2] border border-[#2C4B4F] text-[11px] font-display uppercase tracking-wider text-[#7CE0C9]"
              >
                Run Byzantine Audit
              </button>
            </div>

            {bftLogs[0] && (
              <div className="gothic-surface rounded p-2.5 text-[11px] space-y-1.5">
                <div className="flex items-center justify-between font-mono-num">
                  <span className="text-[#F5DBA0] font-semibold truncate pr-2">{bftLogs[0].title}</span>
                  <span
                    className={
                      bftLogs[0].status === 'ratified'
                        ? 'text-[#7CE0C9]'
                        : 'text-[#F08E8E]'
                    }
                  >
                    {bftLogs[0].approvals}/{bftLogs[0].totalVoters} (f={bftLogs[0].faultToleranceF})
                  </span>
                </div>
                <p className="text-[#B9AE9C]">{bftLogs[0].outcomeSummary}</p>
                <div className="flex flex-wrap gap-1 pt-1">
                  {bftLogs[0].votes.map((v) => (
                    <span
                      key={v.agentId}
                      className={`px-1.5 py-0.5 rounded font-mono-num text-[10px] border ${
                        v.vote === 'APPROVE'
                          ? 'bg-[#112622] border-[#3DA68F]/60 text-[#7CE0C9]'
                          : v.vote === 'EQUIVOCATE'
                            ? 'bg-[#2A1418] border-[#B83232] text-[#F08E8E]'
                            : 'bg-[#221A14] border-[#6E5631] text-[#D4A44A]'
                      }`}
                    >
                      {v.agentName}: {v.vote}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Shared Swarm @mention Comms Board */}
          <div className="gothic-panel rounded-lg p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <h4 className="font-display text-xs uppercase tracking-wider text-[#3EE8D2]">
                Shared Swarm Comms Board ({filteredComms.length})
              </h4>
              <div className="flex flex-wrap gap-1">
                {CHANNEL_LABELS.map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setActiveChannel(ch.id)}
                    className={`px-2 py-0.5 rounded text-[10px] font-mono-num border ${
                      activeChannel === ch.id
                        ? 'bg-[#102427] border-[#3EE8D2] text-[#8CF5E7]'
                        : 'bg-[#141118] border-[#2E2934] text-[#9A9080]'
                    }`}
                  >
                    {ch.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Quick @mention pills */}
            <div className="flex flex-wrap gap-1">
              {['@TF-UMBRA', '@TF-LEX', '@TF-MORUM', '@all', '#europa', '#mediterranean'].map(
                (tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => insertMention(tag)}
                    className="px-2 py-0.5 rounded bg-[#141722] border border-[#2D3548] hover:border-[#3EE8D2] text-[10px] font-mono-num text-[#7CE0C9]"
                  >
                    {tag}
                  </button>
                )
              )}
            </div>

            <form onSubmit={handleSendDirective} className="flex gap-1.5">
              <input
                type="text"
                aria-label="Broadcast Swarm @mention Directive"
                value={directiveText}
                onChange={(e) => setDirectiveText(e.target.value)}
                placeholder="Order e.g. @TF-UMBRA destabilize #europa or @Aurelia-VII draft scandal..."
                className="flex-1 px-2.5 py-1.5 rounded bg-[#0F0D13] border border-[#3B322B] text-xs text-[#EAE1D0] placeholder-[#786E60]"
              />
              <button
                type="submit"
                className="px-3 py-1.5 rounded bg-[#132925] hover:bg-[#1A3832] border border-[#3EE8D2] text-xs font-display uppercase tracking-wider text-[#8CF5E7]"
              >
                Post
              </button>
            </form>

            <div className="max-h-[310px] overflow-y-auto space-y-2 pr-1">
              {filteredComms.slice(0, 18).map((msg) => (
                <div key={msg.id} className="gothic-surface rounded p-2.5 text-xs space-y-1">
                  <div className="flex items-center justify-between gap-2 font-mono-num text-[10px]">
                    <span className="text-[#F5DBA0] font-semibold">
                      {msg.senderName}{' '}
                      <span className="text-[#8E98AD] font-normal">· {msg.senderRole}</span>
                    </span>
                    <span className="text-[#7CE0C9] shrink-0">
                      {msg.providerUsed && msg.providerUsed !== 'deterministic'
                        ? 'the commission'
                        : `C${msg.cycle}·T${msg.tick}`}
                    </span>
                  </div>
                  <p className="text-[#D9D0C0] leading-relaxed">
                    {renderHighlightedMentions(msg.body)}
                  </p>
                  {msg.clauseRef && (
                    <div className="text-[10px] font-mono-num text-[#C89B54]">{msg.clauseRef}</div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
