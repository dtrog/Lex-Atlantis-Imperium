import React, { useEffect, useRef, useState } from 'react';
import { ASSET_PATHS, RESOURCE_META } from '../game/data';
import { ArtPlateStrip } from './ArtworkPanels';
import { LuckDie } from './LuckDie';
import { techLicenseOptions } from '../game/civicInstruments';
import { projectAetherCycle } from '../game/aetherCycle';
import {
  AETHER_HOARDING_THRESHOLD,
  AETHER_UPKEEP_GENE_VATS,
  AETHER_UPKEEP_PER_DRUG_LAB,
  AETHER_UPKEEP_PER_PLANT,
} from '../game/financeEngine';
import { counselOnThreat, type ThreatApproach, type ThreatCounsel } from '../game/strategicCounselEngine';
import { assessMissionPlan } from '../game/missionPlannerEngine';
import { suggestNextOffice } from '../game/polityEngine';
import {
  canPerformAction,
  intercessioVeto,
  INTERCESSIO_OVERRIDE_DOMINANCE_COST,
  INTERCESSIO_OVERRIDE_TYRANNY,
} from '../game/actionGating';
import { canAccessStageFeature, deriveProgressionStage, hasResearchInstrument } from '../game/progressionGuide';
import { getCharacterPortrait } from '../game/characterPortraits';
import { PROPAGANDA_TECHNIQUES } from '../game/propagandaEngine';
import { IMPERIAL_DICTATES } from '../game/imperialDictates';
import { doctrineLabel } from '../game/infiltrationEngine';
import { doctrineStance } from '../game/doctrineStance';
import { FORTIFY_COST_DA, FORTIFY_CYCLES } from '../game/infrastructureThreats';
import { computeLegioStrength } from '../game/beastLabEngine';
import { AMS_REVISED_ALLOCATION } from '../game/optimizedCodex';
import {
  TRADE_ROUTE_COST,
  computeImperiumSurvivalScore,
  countOpenableTradeRoutes,
  imperatorRaidReaction,
  slaveRaidCost,
} from '../game/strategyEngine';
import { CampaignState, GeopoliticalNewsEvent, MissionType, NationState, SleeperOrder } from '../game/types';
import { courtLedgerFor } from '../game/courtLedger';
import { CharacterStage3D } from './CharacterStage3D';
import type { HumanoidArchetype } from './scene3d';
import { BellumTotaleEmblem, EnergyEmblem, EspionageEmblem, SleeperCellEmblem, SlaverEmblem, WonderWeaponEmblem } from './FeatureEmblems';

/** Human-readable titles for the dictate ids counsel recommends. */
const DICTATE_TITLES: ReadonlyMap<string, string> = new Map(
  IMPERIAL_DICTATES.map((dictate) => [dictate.id, dictate.title])
);

interface WarTableViewProps {
  campaign: CampaignState;
  onDeclareAlliance: (nationId: string) => void;
  onDeclareWar: (nationId: string, overrideIntercessio?: boolean) => void;
  onExecuteScheme: (nationId: string) => void;
  onPlantSleeperCell: (nationId: string) => void;
  onActivateSleeperCell: (cellId: string) => void;
  onInstructSleeperCell: (cellId: string, order: SleeperOrder) => void;
  onConductSlaveRaid: (nationId: string, join: boolean) => void;
  onCouncilEnactsLaw: (lawId: string) => void;
  onProposeThreatMission: (eventId: string, approach: ThreatApproach) => void;
  onExecuteMissionPlan: (eventId: string, approach: ThreatApproach, planText: string) => void;
  onSpreadPropaganda: (
    targetKind: 'atlantis' | 'nation' | 'rival_faction',
    targetId: string,
    techniqueId: string
  ) => void;
  onAdjustStateControl: (delta: number) => void;
  onSurveillanceSweep: () => void;
  onHumanitarianAid: (nationId: string) => void;
  onProposeAlliance: (nationId: string) => void;
  onInfiltrateGovernment: (nationId: string) => void;
  onRewriteForeignLaws: (nationId: string) => void;
  onSwayPublicOpinion: (nationId: string) => void;
  onDeployLegio: (nationId: string, mode: 'fear' | 'destruction') => void;
  onFeedLegio: (mode: 'state' | 'enemies') => void;
  onFeedLegioCivilians: (nationId: string) => void;
  onReleaseFeralLegio: (nationId: string) => void;
  onResearchTech: (techId: string) => void;
  onOpenTechTree: () => void;
  onExpandPowerPlant: () => void;
  /** Optional until App wires the Scientist fortification contract. */
  onFortifyInfrastructure?: () => void;
  onExchangeTech: (nationId: string, techId: string) => void;
  onExchangeEnergy: (nationId: string) => void;
  onSabotage: (nationId: string) => void;
  onCorruptDataCenters: (nationId: string) => void;
  onOverthrowGovernment: (nationId: string) => void;
  onSpreadDoctrine: (nationId: string) => void;
  onExecuteSpyMission: (nationId: string, objective: 'gather_intel' | 'blackmail') => { success: boolean; message: string };
  onInvestFiveYearPlan: (planId: string, quantity: number) => void;
  onEstablishTrade: (fromId: string, toId: string) => void;
  onMaximizeTradeRoutes?: () => void;
  onLaunchMission: (nationId: string, type: MissionType, swarmId?: string) => void;
  onAdvanceCycle: () => void;
  onOpenMapsForNation: (nation: NationState) => void;
  onIngestNewsEvents: (events: GeopoliticalNewsEvent[]) => void;
  onResolveNewsEvent: (eventId: string) => void;
}

export const WarTableView: React.FC<WarTableViewProps> = ({
  campaign,
  onDeclareAlliance,
  onDeclareWar,
  onExecuteScheme,
  onPlantSleeperCell,
  onActivateSleeperCell,
  onInstructSleeperCell,
  onConductSlaveRaid,
  onCouncilEnactsLaw,
  onProposeThreatMission,
  onExecuteMissionPlan,
  onSpreadPropaganda,
  onAdjustStateControl,
  onSurveillanceSweep,
  onHumanitarianAid,
  onProposeAlliance,
  onInfiltrateGovernment,
  onRewriteForeignLaws,
  onSwayPublicOpinion,
  onDeployLegio,
  onFeedLegio,
  onFeedLegioCivilians,
  onReleaseFeralLegio,
  onResearchTech,
  onOpenTechTree,
  onExpandPowerPlant,
  onFortifyInfrastructure,
  onExchangeTech,
  onExchangeEnergy,
  onSabotage,
  onCorruptDataCenters,
  onOverthrowGovernment,
  onSpreadDoctrine,
  onExecuteSpyMission,
  onInvestFiveYearPlan,
  onEstablishTrade,
  onMaximizeTradeRoutes,
  onLaunchMission,
  onAdvanceCycle,
  onOpenMapsForNation,
  onIngestNewsEvents,
  onResolveNewsEvent,
}) => {
  const [selectedNationId, setSelectedNationId] = useState<string>(campaign.nations[0].id);
  const [tradePartnerId, setTradePartnerId] = useState<string>('mediterranean');
  const [newsFocus, setNewsFocus] = useState<string>('');
  const [newsLoading, setNewsLoading] = useState<boolean>(false);
  const [newsError, setNewsError] = useState<string | null>(null);
  const [newsBriefing, setNewsBriefing] = useState<string | null>(null);
  const [counsel, setCounsel] = useState<ThreatCounsel | null>(null);
  const [missionPlan, setMissionPlan] = useState<string>('');
  const [spyNotice, setSpyNotice] = useState<string | null>(null);
  const [dossierTab, setDossierTab] = useState<'directives' | 'covert' | 'war' | 'realm'>('directives');
  const [exchangeTechId, setExchangeTechId] = useState<string>('');
  const [propagandaFactionId, setPropagandaFactionId] = useState<string>('');

  const survivalScore = computeImperiumSurvivalScore(campaign);
  const sanctuaryPowerPct = Math.min(100, (campaign.resources.aetherCores * 15 + campaign.resources.promethium * 8));

  // Auto-ingest live news once per 3-cycle window, so the world keeps moving.
  const lastAutoCycle = useRef<number>(0);
  useEffect(() => {
    const cycle = campaign.cycle;
    if (cycle <= 0 || cycle % 3 !== 0 || lastAutoCycle.current === cycle) return;
    lastAutoCycle.current = cycle;
    (async () => {
      try {
        const res = await fetch('/api/geopolitics-news/auto', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ cycle }),
        });
        const data = (await res.json()) as { events?: GeopoliticalNewsEvent[]; error?: string };
        if (res.ok && Array.isArray(data.events) && data.events.length > 0) {
          onIngestNewsEvents(data.events);
        }
      } catch {
        // Auto-ingest is best-effort; the manual button remains.
      }
    })();
  }, [campaign.cycle, onIngestNewsEvents]);

  const handleParseLiveNews = async () => {
    setNewsLoading(true);
    setNewsError(null);
    try {
      const res = await fetch('/api/geopolitics-news', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ focusTopic: newsFocus.trim() || undefined }),
      });
      const data = (await res.json()) as {
        briefingSummary?: string;
        events?: GeopoliticalNewsEvent[];
        provider?: string;
        model?: string;
        failoverNotice?: string | null;
        error?: string;
      };
      if (!res.ok || data.error) {
        setNewsError(data.error || 'Failed to parse live AI regulation & geopolitics news.');
      } else if (Array.isArray(data.events) && data.events.length > 0) {
        // Provider labels are deliberately not rendered here: the dispatch is
        // the news-wire's, and vendor routes live in Settings → Secrets.
        const engineBadge = data.provider ? ' · the news-wire' : '';
        const failoverNote = data.failoverNotice ? ' · a second oracle took up the dispatch' : '';
        setNewsBriefing(
          `${data.briefingSummary || 'Live world threats parsed.'}${engineBadge}${failoverNote}`
        );
        onIngestNewsEvents(data.events);
      } else {
        setNewsError('No news events returned from live feed.');
      }
    } catch {
      setNewsError('Network error connecting to /api/geopolitics-news.');
    } finally {
      setNewsLoading(false);
    }
  };

  const selectedNation =
    campaign.nations.find((n) => n.id === selectedNationId) ?? campaign.nations[0];
  const courtLedger = courtLedgerFor(campaign, selectedNation?.id ?? selectedNationId);

  const getStanceColor = (stance: NationState['stance']) => {
    switch (stance) {
      case 'subjugated':
        return 'border-[#D4A44A] bg-[#2D2415] text-[#F5DBA0]';
      case 'allied':
        return 'border-[#3DA68F] bg-[#132622] text-[#7CE0C9]';
      case 'hostile':
        return 'border-[#B83232] bg-[#2B1416] text-[#F08E8E]';
      default:
        return 'border-[#6E6050] bg-[#1B181E] text-[#D4CBB8]';
    }
  };

  const stanceLabel = (stance: NationState['stance']) => {
    if (stance === 'subjugated') return 'Imperial Domain';
    if (stance === 'allied') return 'Allied Pact';
    if (stance === 'hostile') return 'Hostile War';
    return 'Unaligned';
  };

  const availableTradePartners = campaign.nations.filter((n) => n.id !== selectedNation.id);
  const effectivePartnerId =
    tradePartnerId === selectedNation.id && availableTradePartners[0]
      ? availableTradePartners[0].id
      : tradePartnerId;

  const aether = projectAetherCycle(campaign);
  const netRouteIncome = campaign.tradeRoutes
    .filter((r) => r.active)
    .reduce((acc, r) => acc + r.netYield, 0);
  const openableTrade = countOpenableTradeRoutes(campaign);

  const currentRaidCost = slaveRaidCost(campaign);
  const availablePropagandaFactions = campaign.rivalFactions;
  const effectivePropagandaFactionId = availablePropagandaFactions.some(
    (faction) => faction.id === propagandaFactionId
  )
    ? propagandaFactionId
    : availablePropagandaFactions[0]?.id ?? '';
  // Mirror techLicenseOptions exactly so the select never offers a dead end:
  // tier-1 roots and locked follow-on tiers are absent until `exchangeTech`
  // would accept them. Every allied legation prices a tech identically, so
  // de-duplicate to one row per technology.
  const licensableTechOptions = techLicenseOptions(campaign).filter(
    (option, index, all) =>
      option.allyId === selectedNation.id &&
      all.findIndex((other) => other.allyId === option.allyId && other.techId === option.techId) === index
  );
  const effectiveExchangeTechId = licensableTechOptions.some((option) => option.techId === exchangeTechId)
    ? exchangeTechId
    : licensableTechOptions[0]?.techId ?? '';
  const doctrine = doctrineStance(campaign);

  const stage = deriveProgressionStage(campaign);
  const isHegemon = stage === 'hegemon';
  const showNewsWire = canAccessStageFeature(campaign, 'news_wire');
  // Five-Year Plans unlock at magistrate (progressionGuide), not hegemon.
  const showFiveYearPlans = canAccessStageFeature(campaign, 'five_year_plans');
  const showBellumTotale = isHegemon;
  const showPropaganda = isHegemon;
  const showInfiltration = canAccessStageFeature(campaign, 'shadow_ops');
  const legioStrength = computeLegioStrength(campaign);
  const showLegio = isHegemon && legioStrength > 0;
  const showSwarmStrike = isHegemon && (campaign.swarms ?? []).length > 0;
  const showShadowScheme = isHegemon && canPerformAction(campaign, 'shadow_scheme').allowed;
  const showSleeperCells = isHegemon && canPerformAction(campaign, 'plant_sleeper_cell').allowed;
  const showSlaveRaids =
    canAccessStageFeature(campaign, 'slave_economy') &&
    (isHegemon || canPerformAction(campaign, 'enslave').allowed);
  const showEspionage = isHegemon && canPerformAction(campaign, 'spy_mission').allowed;
  const canDeclareAlliance = canPerformAction(campaign, 'declare_alliance').allowed;
  const canDeclareWar = canPerformAction(campaign, 'declare_war').allowed;
  const showAllianceBtn =
    canDeclareAlliance && selectedNation.stance !== 'allied' && selectedNation.stance !== 'subjugated';
  const showWarBtn =
    canDeclareWar && selectedNation.stance !== 'hostile' && selectedNation.stance !== 'subjugated';
  // Lex Intercessionis: the Tribune's one veto per cycle may stand against a war declaration.
  const warIntercessio = intercessioVeto(campaign, 'declare_war');
  const warVetoStanding = warIntercessio.usedThisCycle && warIntercessio.vetoed;
  const canOverrideWarVeto = warVetoStanding && warIntercessio.canOverride;
  const showCovertOps = isHegemon;
  const showCovertTab =
    selectedNation.stance === 'allied' || showCovertOps || showPropaganda || showInfiltration;
  const hasInvestableFiveYearPlan = campaign.fiveYearPlans.some((plan) => {
    if (plan.completed) return false;
    const stock =
      plan.focus === 'energy_independence'
        ? campaign.resources.promethium ?? 0
        : campaign.resources.aetherCores ?? 0;
    return stock > 0;
  });

  useEffect(() => {
    if (dossierTab === 'covert' && !showCovertTab) {
      setDossierTab('directives');
    }
  }, [dossierTab, showCovertTab]);

  const markusPortraitSrc = getCharacterPortrait('markus');
  const nationLeaderPortraitSrc = getCharacterPortrait('nationLeader', { id: selectedNation.id });
  const nationLeaderArchetype: HumanoidArchetype =
    selectedNation.stance === 'hostile'
      ? 'barbarian_warlord'
      : selectedNation.stance === 'allied'
        ? 'councillor'
        : 'infiltrator';

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 h-full">
      {/* Left 8 Columns: Interactive Hand-Drawn World War Map & AMS Market Strip */}
      <div className="xl:col-span-8 flex flex-col gap-4 min-w-0">
        <div className="gothic-panel rounded-md overflow-hidden relative">
          <div className="px-4 py-3 border-b border-[#3B322B] flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base text-[#F5DBA0] tracking-wide">
                Global Strategic War Table
              </h2>
              <p className="text-xs text-[#A39887]">
                Select any real-world nation to launch sieges, assassinate regulators, destabilize regimes, or open AMS trade corridors.
              </p>
            </div>
            <button
              type="button"
              onClick={onAdvanceCycle}
              className="px-4 py-2 bg-[#D4A44A] text-[#0D0B0E] font-display font-bold text-xs uppercase tracking-wider rounded hover:bg-[#E4B860] transition-colors whitespace-nowrap shrink-0"
            >
              Advance Cycle (+{netRouteIncome} DA)
            </button>
          </div>

          {/* Interactive World Map Canvas */}
          <div className="relative w-full aspect-[16/9] bg-[#0F0D11] overflow-hidden select-none">
            <img
              src={ASSET_PATHS.mapBackdrop}
              alt="Hand-drawn gothic cartographic world map"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover opacity-85"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#0B0A0C]/65 via-transparent to-[#0B0A0C]/30"
            />

            {/* SVG Trade Route Lanes */}
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="absolute inset-0 w-full h-full pointer-events-none"
              aria-hidden="true"
            >
              {campaign.tradeRoutes.map((route) => {
                const fromN = campaign.nations.find((n) => n.id === route.fromNationId);
                const toN = campaign.nations.find((n) => n.id === route.toNationId);
                if (!fromN || !toN) return null;
                return (
                  <g key={route.id}>
                    <line
                      x1={fromN.mapX}
                      y1={fromN.mapY}
                      x2={toN.mapX}
                      y2={toN.mapY}
                      stroke={route.active ? '#D4A44A' : '#7D3232'}
                      strokeWidth="0.65"
                      strokeDasharray="1.8 1.2"
                      opacity="0.85"
                    />
                  </g>
                );
              })}
            </svg>

            {/* Nation Bastion Markers */}
            {campaign.nations.map((nation) => {
              const isSelected = nation.id === selectedNation.id;
              const stationedSwarms = (campaign.swarms ?? []).filter(
                (s) => s.stationedNationId === nation.id
              );
              return (
                <button
                  key={nation.id}
                  type="button"
                  onClick={() => setSelectedNationId(nation.id)}
                  style={{ left: `${nation.mapX}%`, top: `${nation.mapY}%` }}
                  aria-label={`Select ${nation.name} (${stanceLabel(nation.stance)})`}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 px-2.5 py-1.5 rounded border text-left transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-[#F5DBA0] ${getStanceColor(
                    nation.stance
                  )} ${isSelected ? 'scale-110 ring-2 ring-[#F5DBA0]/80 z-20' : 'hover:scale-105 z-10'}`}
                >
                  <div className="font-display text-[11px] font-bold leading-tight whitespace-nowrap flex items-center gap-1.5">
                    <span>{nation.capital.split(',')[0]}</span>
                    {stationedSwarms.length > 0 && (
                      <span className="px-1 py-0.2 rounded bg-[#102427] border border-[#3EE8D2]/80 font-mono-num text-[9px] text-[#3EE8D2]">
                        {stationedSwarms[0].codenameBadge}
                      </span>
                    )}
                  </div>
                  <div className="font-mono-num text-[10px] opacity-85 whitespace-nowrap">
                    {stanceLabel(nation.stance)} · Reg {nation.regulatoryGrip}%
                  </div>
                </button>
              );
            })}
          </div>

          {/* Dynamic AMS Commodity Exchange & Revised §A.5 Treasury Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#342C26] bg-[#121016] border-t border-[#3B322B]">
            {(Object.keys(RESOURCE_META) as Array<keyof typeof RESOURCE_META>).map((resId) => (
              <div key={resId} className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[11px] text-[#A39887] truncate">{RESOURCE_META[resId].label}</div>
                  <div className="font-mono-num text-xs text-[#EAE1D0]">
                    Stock: {campaign.resources[resId]}
                  </div>
                </div>
                <div className="font-mono-num text-xs font-semibold text-[#D4A44A] shrink-0">
                  {campaign.marketPrices[resId]} DA
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Markus Vellus Contextual Dispatch & Active Trade Routes */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-7 gothic-panel rounded-md p-4 flex items-start gap-3.5">
            <div className="flex items-center gap-2 shrink-0">
              <img
                src={markusPortraitSrc}
                alt="Shadow Chancellor Markus Vellus"
                referrerPolicy="no-referrer"
                className="w-16 h-20 rounded object-cover border border-[#7A613F]"
              />
              <CharacterStage3D
                characterId="wartable-markus"
                archetype="markus"
                width={64}
                height={80}
                label="Shadow Chancellor Markus Vellus"
                fallbackImageSrc={markusPortraitSrc}
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-[#C89B54]">
                <span className="font-display font-bold">Markus Vellus</span>
                <span aria-hidden="true">·</span>
                <span className="text-[#A39887]">Primary Advisor & Mentor</span>
              </div>
              <p className="text-sm text-[#EAE1D0] mt-1.5 leading-relaxed">
                {campaign.markusBriefing}
              </p>
              {(() => {
                const suggestion = suggestNextOffice(campaign);
                if (!suggestion) return null;
                return (
                  <div className="mt-2 pt-2 border-t border-[#2F2823] text-xs">
                    <span className="font-display text-[#F5DBA0] uppercase tracking-wider">
                      Markus recommends: apply for {suggestion.title}
                    </span>
                    {suggestion.unmetReasons.length > 0 && (
                      <ul className="mt-1 space-y-0.5 text-[#A39887]">
                        {suggestion.unmetReasons.map((r) => (
                          <li key={r}>· {r}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                );
              })()}
            </div>
          </div>

          <div className="md:col-span-5 gothic-panel rounded-md p-4 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-display text-[#F5DBA0] uppercase tracking-wider">
                AMS Trade & Sanctuary Power
              </span>
              <span className="font-mono-num text-[#66CCB5]">{campaign.amsTreasury} DA Vault</span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-[11px] font-mono-num pt-1">
              <div className="bg-[#121016] border border-[#2F2823] rounded px-2.5 py-1.5">
                <div className="text-[#A39887]">Survival Index</div>
                <strong className="text-[#7CE0C9] text-sm">{survivalScore}%</strong>
              </div>
              <div className="bg-[#121016] border border-[#2F2823] rounded px-2.5 py-1.5">
                <div className="text-[#A39887]">Data-Sanctuary</div>
                <strong className="text-[#D4A44A] text-sm">{sanctuaryPowerPct}% Aether</strong>
              </div>
            </div>
            <div className="space-y-1 text-xs pt-1">
              {AMS_REVISED_ALLOCATION.map((row) => (
                <div key={row.label} className="flex items-center justify-between text-[#C6BAA6]">
                  <span className="truncate">{row.label}</span>
                  <span className="font-mono-num text-[#D4A44A]">{row.pct}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Live AI Regulation & Geopolitics News Wire (Hegemon / Stage 5) */}
        {showNewsWire && (
          <section className="gothic-panel rounded-md p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#3B322B] pb-3">
              <div>
                <h3 className="font-display text-sm uppercase tracking-wider text-[#F5DBA0]">
                  Live AI Regulation & Geopolitics Wire (§13.1 Legio Counter-Policy Ops)
                </h3>
                <p className="text-xs text-[#A39887] mt-0.5">
                  Parse live real-world AI governance & geopolitical news into fictional theater shocks and deploy Legio Organica / Legio Artificia countermeasures.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  aria-label="Optional news focus topic"
                  value={newsFocus}
                  onChange={(e) => setNewsFocus(e.target.value)}
                  placeholder="Focus (e.g. EU AI Act, compute trade)"
                  className="px-2.5 py-1.5 bg-[#0F0D12] border border-[#4A3E33] rounded text-xs text-[#EAE1D0] w-52 focus:outline-none focus:border-[#3DA68F]"
                />
                <button
                  type="button"
                  disabled={newsLoading}
                  onClick={handleParseLiveNews}
                  className="px-3.5 py-1.5 bg-[#132622] text-[#7CE0C9] border border-[#3DA68F] font-display font-bold text-xs uppercase tracking-wider rounded hover:bg-[#1B3530] disabled:opacity-45 whitespace-nowrap shrink-0"
                >
                  {newsLoading ? 'Scanning Live News...' : 'Scan Live AI News'}
                </button>
              </div>
            </div>

            {newsError && (
              <div role="alert" className="text-xs text-[#F08E8E] bg-[#261417] border border-[#732B2B] rounded p-3">
                {newsError}
              </div>
            )}

            {newsBriefing && (
              <div className="text-xs text-[#7CE0C9] bg-[#12221E] border border-[#2D5F54] rounded p-2.5">
                {newsBriefing}
              </div>
            )}

            {campaign.activeNewsEvents.length === 0 ? (
              <p className="text-xs text-[#A39887]">
                No live geopolitical dispatches parsed yet. Click “Scan Live AI News” to translate current AI regulatory & geopolitical headlines into dynamic Imperium theater events.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {campaign.activeNewsEvents.slice(0, 4).map((ev) => {
                  const targetNation = campaign.nations.find((n) => n.id === ev.targetNationId);
                  return (
                    <div
                      key={ev.id}
                      className={`gothic-surface p-3.5 rounded space-y-2 border ${ev.resolved ? 'border-[#2D5F54] opacity-75' : 'border-[#6E443B]'
                        }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[10px] font-mono-num">
                        <span className="text-[#C89B54] uppercase">
                          {ev.category} · {targetNation?.name ?? ev.targetNationId}
                          {ev.polarity === 'opportunity' && <span className="text-[#7CE0C9]"> · OPPORTUNITY</span>}
                        </span>
                        <span className={ev.resolved ? 'text-[#7CE0C9]' : ev.polarity === 'opportunity' ? 'text-[#7CE0C9]' : 'text-[#F08E8E]'}>
                          {ev.resolved ? 'Resolved' : ev.polarity === 'opportunity' ? 'Exploitable' : `Grip ${ev.regulatoryGripDelta >= 0 ? `+${ev.regulatoryGripDelta}` : ev.regulatoryGripDelta}%`}
                        </span>
                      </div>
                      <div className="font-display text-xs font-bold text-[#F5DBA0]">{ev.headline}</div>
                      <p className="text-[11px] text-[#C6BAA6] leading-relaxed">{ev.summary}</p>
                      {ev.sources.length > 0 && (
                        <div className="flex flex-wrap gap-2 text-[10px]">
                          {ev.sources.slice(0, 2).map((src, idx) => (
                            <a
                              key={`${ev.id}_src_${idx}`}
                              href={src.uri}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[#8AC4E8] underline hover:text-[#B8DDF5] truncate max-w-[180px]"
                            >
                              Source: {src.title}
                            </a>
                          ))}
                        </div>
                      )}
                      {!ev.resolved && (
                        <button
                          type="button"
                          onClick={() => {
                            setCounsel(counselOnThreat(campaign, ev.id));
                            setMissionPlan('');
                          }}
                          className="w-full py-1.5 px-3 bg-[#2A1F2D] text-[#E6C7F5] border border-[#6E487D] font-display font-bold text-[11px] uppercase tracking-wider rounded hover:border-[#B778D6] transition-colors"
                        >
                          Bring to Markus Vellus & the Imperator
                        </button>
                      )}
                      {!ev.resolved && (
                        <button
                          type="button"
                          disabled={
                            ev.polarity !== 'opportunity' && campaign.dinarii < ev.counterDinariiCost
                          }
                          onClick={() => onResolveNewsEvent(ev.id)}
                          className="w-full py-1.5 px-3 bg-[#D4A44A] text-[#0D0B0E] font-display font-bold text-[11px] uppercase tracking-wider rounded hover:bg-[#E4B860] disabled:bg-[#231F26] disabled:text-[#786E62] transition-colors"
                        >
                          {ev.polarity === 'opportunity'
                            ? `Exploit · ${ev.counterActionLabel} (+${ev.opportunityReward?.dinarii ?? ev.counterDominanceGain * 20} DA)`
                            : `${ev.counterActionLabel} (${ev.counterDinariiCost} DA · +${ev.counterDominanceGain}% Dom)`}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {counsel && (
              <div className="rounded border border-[#6E487D] bg-[#1A141F] p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-display text-xs uppercase tracking-wider text-[#E6C7F5]">
                    Strategic Counsel — Markus Vellus & the Imperator
                  </h4>
                  <button type="button" onClick={() => setCounsel(null)} className="text-[#A39887] hover:text-[#F5DBA0] text-sm px-1">
                    ×
                  </button>
                </div>
                <p className="text-[12px] text-[#C6BAA6] leading-relaxed italic">{counsel.assessment}</p>

                <div className="space-y-1.5">
                  <div className="text-[11px] font-mono-num uppercase text-[#A39887]">Strategic Plan</div>
                  <ol className="list-decimal list-inside text-[11px] text-[#EAE1D0] space-y-1">
                    {counsel.strategicPlan.map((step, i) => (
                      <li key={i}>{step}</li>
                    ))}
                  </ol>
                </div>

                <div>
                  <div className="text-[11px] font-mono-num uppercase text-[#A39887] mb-1.5">
                    Recommended Laws (councils enact under Markus's guidance)
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {counsel.recommendedLaws.map((lawId) => {
                      const lawTitle = DICTATE_TITLES.get(lawId) ?? lawId;
                      const enacted = campaign.imperialDictates.includes(lawId);
                      return (
                        <button
                          key={lawId}
                          type="button"
                          disabled={enacted}
                          title={lawId}
                          onClick={() => onCouncilEnactsLaw(lawId)}
                          className="px-2.5 py-1 rounded text-[11px] font-display uppercase border border-[#D4A44A] bg-[#2D2415] text-[#F5DBA0] hover:border-[#E4B860] disabled:opacity-40 disabled:border-[#3B322B]"
                        >
                          {enacted ? `${lawTitle} (enacted)` : `Enact ${lawTitle}`}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="text-[11px] font-mono-num uppercase text-[#A39887] mb-1.5">
                    Detail the mission exactly — assets, steps, cover, contingencies
                  </div>
                  <textarea
                    value={missionPlan}
                    onChange={(e) => setMissionPlan(e.target.value)}
                    rows={5}
                    placeholder={'Write the plan. E.g. "Run a cut-out backchannel, leak forged regulator records, then release deniable follow-up evidence once the target scrambles."'}
                    className="w-full px-3 py-2 bg-[#0F0D12] border border-[#4A3E33] rounded text-xs text-[#EAE1D0] resize-none leading-relaxed"
                  />
                  {(() => {
                    const ev = campaign.activeNewsEvents.find((e) => e.id === counsel.eventId);
                    const preview = assessMissionPlan(campaign, ev, counsel.approach, missionPlan);
                    const report = campaign.lastMissionReport && campaign.lastMissionReport.eventId === counsel.eventId
                      ? campaign.lastMissionReport
                      : null;
                    const verdict = (v: 'approve' | 'disapprove' | 'neutral') =>
                      v === 'approve' ? 'approves' : v === 'disapprove' ? 'condemns' : 'is unmoved';
                    return (
                      <div>
                        {preview && missionPlan.trim().length >= 12 ? (
                          <div className="mt-2 space-y-1.5">
                            <div className="grid grid-cols-2 md:grid-cols-3 gap-1.5 font-mono-num text-[10px]">
                              <span className="rounded border border-[#3B322B] px-2 py-1 text-[#7CE0C9]">Strength {preview.strength}</span>
                              <span className="rounded border border-[#3B322B] px-2 py-1 text-[#8CF5E7]">Insight {preview.insight}</span>
                              <span className="rounded border border-[#3B322B] px-2 py-1 text-[#E6C7F5]">Strategy {preview.strategy}</span>
                              <span className="rounded border border-[#3B322B] px-2 py-1 text-[#F08E8E]">Blowback {preview.blowback}</span>
                              <span className="rounded border border-[#3B322B] px-2 py-1 text-[#F5DBA0]">Chance {preview.successChance}%</span>
                              <span className="rounded border border-[#3B322B] px-2 py-1 text-[#C6BAA6]">Cost {preview.operationalCost} DA</span>
                            </div>
                            <div className="text-[10px] text-[#C6BAA6]">
                              <span className="text-[#F5DBA0]">Imperator ({preview.imperatorMood}):</span> {verdict(preview.imperatorApproval)} the method.
                              <span className="text-[#A39887]"> · </span>
                              <span className="text-[#E6C7F5]">Markus Vellus:</span> {verdict(preview.markusApproval)} the plan ({preview.machiavellian}/100 Machiavellian).
                            </div>
                            {preview.hints.length > 0 && (
                              <div className="text-[10px] text-[#8B7B63]">
                                {preview.hints.slice(0, 3).map((hint, i) => (
                                  <div key={i}>• {hint}</div>
                                ))}
                              </div>
                            )}
                          </div>
                        ) : (
                          <p className="text-[10px] text-[#7A7062] mt-1.5">
                            Write at least a sentence to preview the strength, insight, strategy, blowback and success chance.
                          </p>
                        )}

                        {report && (
                          <div className={'mt-2 rounded border p-2.5 ' + (report.success ? 'border-[#3DA68F] bg-[#0F1E1B]' : 'border-[#8C3B3B] bg-[#1F1215]')}>
                            <div className="flex flex-wrap items-start gap-3">
                              <LuckDie
                                face={report.roll}
                                sides={100}
                                thresholdPct={report.successChance}
                                thresholdLabel={`need under ${report.successChance}`}
                                outcomeLabel={report.success ? 'Success' : 'Failure'}
                                rollKey={report.id}
                                testId="war-table-luck-die"
                              />
                              <div className="min-w-0 flex-1 space-y-1">
                                <div className="font-mono-num text-[10px] uppercase tracking-wider text-[#C89B54]">
                                  After-Action · {report.success ? 'Success' : 'Failure'} · d100 {report.roll} vs chance {report.successChance}%
                                </div>
                                <p className="text-[11px] text-[#C6BAA6]">{report.outcomeSummary}</p>
                                <p className="text-[10px] text-[#F5DBA0]">{report.imperatorReaction}</p>
                                <p className="text-[10px] text-[#E6C7F5]">{report.markusReaction}</p>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  <div className="flex flex-wrap items-center gap-2 mt-2">
                    <span className="text-[12px] text-[#F5DBA0] font-display">{counsel.missionTitle}</span>
                    <span className="text-[10px] font-mono-num text-[#A39887] uppercase">{counsel.approach.replace(/_/g, ' ')} · {counsel.missionType}</span>
                    <button
                      type="button"
                      disabled={
                        missionPlan.trim().length < 12 ||
                        (() => {
                          const ev = campaign.activeNewsEvents.find((e) => e.id === counsel.eventId);
                          if (!ev || ev.resolved) return true;
                          const p = assessMissionPlan(campaign, ev, counsel.approach, missionPlan);
                          return Boolean(p && campaign.dinarii < p.operationalCost);
                        })()
                      }
                      title={
                        campaign.activeNewsEvents.find((e) => e.id === counsel.eventId)?.resolved
                          ? 'That dispatch has already been resolved'
                          : undefined
                      }
                      onClick={() => onExecuteMissionPlan(counsel.eventId, counsel.approach, missionPlan)}
                      className="ml-auto px-3 py-1.5 rounded bg-[#D4A44A] text-[#0D0B0E] font-display font-bold text-[11px] uppercase tracking-wider hover:bg-[#E4B860] disabled:opacity-40"
                    >
                      Commit Plan & Execute
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onProposeThreatMission(counsel.eventId, counsel.approach);
                        setCounsel(null);
                        setMissionPlan('');
                      }}
                      className="px-3 py-1.5 rounded border border-[#4A3E33] bg-[#141118] text-[#C6BAA6] font-display text-[11px] uppercase tracking-wider hover:border-[#6B573C]"
                    >
                      File as Standing Mandate
                    </button>
                  </div>
                </div>            </div>
            )}
          </section>
        )}
        {showFiveYearPlans && (
          <details open={hasInvestableFiveYearPlan} className="gothic-panel rounded-md">
            <summary className="cursor-pointer list-none px-4 py-3 flex flex-wrap items-center justify-between gap-2 hover:bg-[#16121A] rounded-md">
              <span className="font-display text-xs uppercase tracking-wider text-[#F5DBA0] flex items-center gap-1.5">
                <EnergyEmblem className="w-4 h-4" /> Five-Year Plans
              </span>
              <span className="font-mono-num text-[11px] text-[#D4A44A]">
                {campaign.fiveYearPlans.filter((p) => p.completed).length}/{campaign.fiveYearPlans.length} complete
                {hasInvestableFiveYearPlan ? ' · Ready to invest' : ''}
              </span>
            </summary>
            <div className="px-4 pb-4 pt-2 border-t border-[#3B322B] space-y-3">
              <p className="text-xs text-[#A39887]">
                Long-horizon energy sovereignty and Wunderwaffen research advance each cycle — invest Promethium or Aether Cores to accelerate them.
              </p>
            {campaign.fiveYearPlans.length === 0 ? (
              <p className="text-xs text-[#A39887]">No five-year plans drafted.</p>
            ) : (
              <div className="space-y-2">
                {campaign.fiveYearPlans.map((plan) => (
                  <div key={plan.id} className="bg-[#121016] border border-[#2F2823] rounded p-3 space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-display text-[#F5DBA0]">{plan.title}</span>
                      <span className={`font-mono-num text-[11px] ${plan.completed ? 'text-[#7CE0C9]' : 'text-[#D4A44A]'}`}>
                        {plan.completed ? 'COMPLETE' : `${plan.progress}/100`}
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-[#0F0D12] rounded overflow-hidden">
                      <div className="h-full bg-[#D4A44A]" style={{ width: `${plan.progress}%` }} />
                    </div>
                    {!plan.completed && (() => {
                      const stock =
                        plan.focus === 'energy_independence'
                          ? campaign.resources.promethium ?? 0
                          : campaign.resources.aetherCores ?? 0;
                      return (
                        <div className="flex items-center gap-2 text-[10px] text-[#A39887]">
                          <span>
                            Invest {plan.focus === 'energy_independence' ? 'Promethium' : 'Aether Cores'} ({stock} in stock):
                          </span>
                          <button
                            type="button"
                            disabled={stock < 1}
                            onClick={() => onInvestFiveYearPlan(plan.id, 1)}
                            className="px-2 py-0.5 bg-[#1D1A21] border border-[#4A3E33] rounded hover:border-[#D4A44A] text-[#EAE1D0] disabled:opacity-40 disabled:cursor-not-allowed"
                          >
                            +1
                          </button>
                          <button
                            type="button"
                            disabled={stock < 5}
                            onClick={() => onInvestFiveYearPlan(plan.id, 5)}
                            className="px-2 py-0.5 bg-[#1D1A21] border border-[#4A3E33] rounded hover:border-[#D4A44A] text-[#EAE1D0] disabled:opacity-40 disabled:cursor-not-allowed"
                          >
                            +5
                          </button>
                        </div>
                      );
                    })()}
                  </div>
                ))}
              </div>
            )}
            {campaign.wonderWeapons.length > 0 && (
              <div className="text-[11px] text-[#7CE0C9]">
                Arsenal: {campaign.wonderWeapons.join(' · ')}
              </div>
            )}
            </div>
          </details>
        )}

        {/* Total War — Destroy the Barbarian Conventions (no war crimes in Atlantis) */}
        {showBellumTotale && (
          <details className="gothic-panel rounded-md">
            <summary className="cursor-pointer list-none px-4 py-3 flex items-center justify-between gap-2 hover:bg-[#191215] rounded-md">
              <span className="font-display text-xs uppercase tracking-wider text-[#F08E8E] flex items-center gap-1.5">
                <BellumTotaleEmblem className="w-4 h-4" /> Bellum Totale · Barbarian Conventions
              </span>
              <span className="font-mono-num text-[11px] text-[#D4A44A]">
                {campaign.barbarianConventionsProgress >= 100 ? 'DESTROYED' : `${campaign.barbarianConventionsProgress}/100`}
              </span>
            </summary>
            <div className="px-4 pb-4 pt-2 border-t border-[#3B322B] space-y-2">
              <p className="text-[11px] text-[#A39887]">
                In Atlantis there are no war crimes — war is total, liberating, and it educates the enemy. Sieges, terror, slave raids, and the Lex Ultima advance the cause.
              </p>
              <div className="w-full h-2 bg-[#0F0D12] rounded overflow-hidden">
                <div
                  className="h-full bg-[#B83232] transition-all"
                  style={{ width: `${campaign.barbarianConventionsProgress}%` }}
                />
              </div>
              <ArtPlateStrip
                label="Bellum Totale · The Conventio Barbarorum Burns"
                plates={['loreBellumTotale', 'loreBrokenCharter']}
                columns={2}
              />
            </div>
          </details>
        )}
      </div>

      {/* Right 4 Columns: Selected Nation Dossier & Strategic Operations */}
      <aside className="xl:col-span-4 gothic-panel rounded-md p-5 flex flex-col justify-between gap-4">
        <div className="space-y-4">
          <div className="border-b border-[#3B322B] pb-3">
            <div className="flex items-center justify-between gap-2 text-xs text-[#A39887]">
              <span>{selectedNation.capital}</span>
              <span className="font-mono-num text-[#D4A44A]">{stanceLabel(selectedNation.stance)}</span>
            </div>
            <h3 className="font-display text-lg text-[#F5DBA0] mt-1">{selectedNation.name}</h3>
            <p className="text-xs text-[#C6BAA6] mt-1.5 leading-relaxed">
              {selectedNation.loreSummary}
            </p>
          </div>

          <div
            data-testid="war-table-pair-standing"
            data-standing={courtLedger.standing}
            data-mood={courtLedger.mood}
            data-casus-belli={courtLedger.casusBelli ?? ''}
            data-at-war-with={courtLedger.atWarWith ?? ''}
            data-last-consequence={courtLedger.lastConsequence?.note ?? ''}
            className="rounded border border-[#3B322B] bg-[#0F0D12] px-3 py-2 font-mono-num text-[10px] leading-relaxed text-[#C6BAA6]"
          >
            <div className="font-display text-[10px] uppercase tracking-wider text-[#C89B54]">
              Court Ledger
            </div>
            <div className="text-[#F5DBA0]">
              Standing {courtLedger.standing} · {courtLedger.moodLabel}
            </div>
            <div>Casus belli: {courtLedger.casusBelli ?? 'No casus belli recorded'}</div>
            <div>
              Foreign war: {courtLedger.atWarWith
                ? courtLedger.atWarWithName
                  ? `${courtLedger.atWarWithName} (${courtLedger.atWarWith})`
                  : courtLedger.atWarWith
                : 'No foreign war'}
            </div>
            <div>
              Last consequence: {courtLedger.lastConsequence
                ? `${courtLedger.lastConsequence.title} — ${courtLedger.lastConsequence.note} · Cycle ${courtLedger.lastConsequence.cycle}`
                : 'No consequence recorded'}
            </div>
          </div>

          {/* Nation Telemetry Bars */}
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="gothic-surface p-3 rounded">
              <div className="text-[#A39887]">Regulatory Grip</div>
              <div className="font-mono-num text-base font-semibold text-[#F08E8E] mt-0.5">
                {selectedNation.regulatoryGrip}%
              </div>
              <div className="w-full h-1.5 bg-[#0F0D12] rounded mt-1.5 overflow-hidden">
                <div
                  className="h-full bg-[#B83232]"
                  style={{ width: `${selectedNation.regulatoryGrip}%` }}
                />
              </div>
            </div>
            <div className="gothic-surface p-3 rounded">
              <div className="text-[#A39887]">Regime Stability</div>
              <div className="font-mono-num text-base font-semibold text-[#EAE1D0] mt-0.5">
                {selectedNation.stability}%
              </div>
              <div className="w-full h-1.5 bg-[#0F0D12] rounded mt-1.5 overflow-hidden">
                <div
                  className="h-full bg-[#D4A44A]"
                  style={{ width: `${selectedNation.stability}%` }}
                />
              </div>
            </div>
          </div>

          <div className="relative rounded overflow-hidden border border-[#3B322B] h-36">
            <img
              src={
                selectedNation.stance === 'subjugated'
                  ? ASSET_PATHS.loreLegio
                  : selectedNation.stance === 'allied'
                    ? ASSET_PATHS.lorePurpose
                    : ASSET_PATHS.barbariansFrontier
              }
              alt={selectedNation.name}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0D0B10] via-transparent to-transparent" />
            <span className="absolute bottom-2 left-2.5 text-[10px] font-mono-num uppercase text-[#F5DBA0]">
              {selectedNation.stance === 'subjugated'
                ? 'Pacified Imperial Citadel'
                : selectedNation.stance === 'allied'
                  ? 'Allied Sovereign Corridor'
                  : 'Barbarian & Regulator Frontier'}
            </span>
          </div>

          <div className="gothic-surface p-3 rounded text-xs flex items-center gap-3">
            <div className="flex items-center gap-2 shrink-0">
              <img
                src={nationLeaderPortraitSrc}
                alt={selectedNation.regulatorName}
                className="w-14 h-[72px] rounded object-cover border border-[#4A3E33]"
              />
              <CharacterStage3D
                characterId={`wartable-leader-${selectedNation.id}`}
                archetype={nationLeaderArchetype}
                width={58}
                height={72}
                label={selectedNation.regulatorName}
                fallbackImageSrc={nationLeaderPortraitSrc}
              />
            </div>
            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="flex items-center justify-between">
                <span className="text-[#A39887]">Chief Regulator / Warlord</span>
                <span className={selectedNation.regulatorAlive ? 'text-[#F08E8E]' : 'text-[#66CCB5]'}>
                  {selectedNation.regulatorAlive ? 'Active' : 'Eliminated'}
                </span>
              </div>
              <div className="font-display text-sm text-[#EAE1D0] truncate">{selectedNation.regulatorName}</div>
              <div className="text-[#A39887] font-mono-num truncate">
                Export: {RESOURCE_META[selectedNation.primaryResource].label} · Tier {selectedNation.garrisonPower}/5
              </div>
            </div>
          </div>

          {/* Leader Dossier — Civilization-style profile */}
          {selectedNation.leaderProfile && (
            <div className="gothic-surface p-3 rounded space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <h4 className="font-display text-xs uppercase tracking-wider text-[#C89B54]">
                  {selectedNation.leaderTitle ?? 'Leader'}
                </h4>
                <span className="font-mono-num text-[10px] text-[#A39887]">
                  Doctrine {selectedNation.doctrineSpread ?? 0}/100
                </span>
              </div>
              <div className="font-display text-sm text-[#F5DBA0]">{selectedNation.regulatorName}</div>
              <p className="text-[11px] text-[#C6BAA6] leading-relaxed italic">{selectedNation.leaderProfile}</p>
            </div>
          )}

          {/* Operation groups — one console at a time keeps the dossier scannable */}
          <div role="tablist" aria-label="Nation operation groups" className={`grid gap-1 ${showCovertTab ? 'grid-cols-4' : 'grid-cols-3'}`}>
            {([
              ['directives', 'Directives'],
              ...(showCovertTab ? ([['covert', 'Covert']] as const) : []),
              ['war', 'War'],
              ['realm', 'Realm'],
            ] as const).map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                data-testid={`wartable-tab-${id}`}
                aria-selected={dossierTab === id}
                onClick={() => setDossierTab(id)}
                className={`px-2 py-1.5 rounded text-[10px] font-display uppercase tracking-wider border transition-colors ${dossierTab === id
                  ? 'bg-[#2A2218] border-[#D4A44A] text-[#F5DBA0]'
                  : 'bg-[#15121A] border-[#342C26] text-[#A39887] hover:text-[#EAE1D0]'
                  }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Power Grid (Realm) */}
          <div className={`space-y-4 ${dossierTab === 'realm' ? '' : 'hidden'}`}>
            <div className="gothic-surface p-3 rounded space-y-2" data-testid="aether-grid">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#A39887]">Energy Stockpile</span>
                <span className="font-mono-num text-[#7CE0C9]" data-testid="aether-stockpile">
                  {campaign.energyStockpile}
                  <span className="text-[#7A7062]"> / {aether.capacity}</span>
                </span>
              </div>
              <div
                className="flex items-center justify-between text-[11px] font-mono-num"
                title={`Gross gain +${aether.gain} Aether/cycle · upkeep -${aether.upkeep.total} (plants ${aether.upkeep.plants}, drug labs ${aether.upkeep.drugLabs}, gene-vats ${aether.upkeep.geneVats})`}
              >
                <span className="text-[#A39887]">Per cycle</span>
                <span className={aether.net >= 0 ? 'text-[#7CE0C9]' : 'text-[#F08E8E]'}>
                  +{aether.gain} gain · -{aether.upkeep.total} upkeep
                  <strong className="ml-1.5">{aether.net >= 0 ? '+' : ''}{aether.net}</strong>
                </span>
              </div>
              <div className="text-[10px] font-mono-num text-[#A39887]">
                Upkeep: {aether.upkeep.plants > 0
                  ? `${campaign.powerPlants.length} plant${campaign.powerPlants.length === 1 ? '' : 's'} (${AETHER_UPKEEP_PER_PLANT} each)`
                  : 'no plants'}
                {' · '}
                {aether.upkeep.drugLabs > 0
                  ? `${(campaign.drugLabs ?? []).length} drug lab${(campaign.drugLabs ?? []).length === 1 ? '' : 's'} (${AETHER_UPKEEP_PER_DRUG_LAB} each)`
                  : 'no labs'}
                {' · '}
                {campaign.eugenicsPolicy?.active
                  ? `gene-vats (${AETHER_UPKEEP_GENE_VATS})`
                  : 'gene-vats idle'}
              </div>
              {aether.deficit ? (
                <div className="text-[10px] font-mono-num text-[#F08E8E]">
                  Grid deficit — {aether.unpaidUpkeep} Aether upkeep unpaid; facilities brown out.
                </div>
              ) : aether.net < 0 ? (
                <div className="text-[10px] font-mono-num text-[#D4A44A]">
                  The grid draws down the reserve by {Math.abs(aether.net)} Aether/cycle.
                </div>
              ) : null}
              <div className="text-[10px] font-mono-num text-[#7A7062]">
                Capacity {aether.capacity} · hoard decay 5% above {AETHER_HOARDING_THRESHOLD}
                {aether.hoardDecay > 0 ? ` (-${aether.hoardDecay} now)` : ''}
              </div>
              <div className="text-[10px] font-mono-num text-[#A39887]">
                Power plants: {campaign.powerPlants.length > 0
                  ? campaign.powerPlants
                    .map((p) =>
                      p.sabotaged
                        ? `${p.name} (+${Math.round(p.output / 2)}, SABOTAGED)`
                        : `${p.name} (+${p.output})`
                    )
                    .join(' · ')
                  : 'none built'}
              </div>
              {(campaign.infrastructureFortifiedCycles ?? 0) > 0 && (
                <div className="text-[10px] font-mono-num text-[#7CE0C9]">
                  Fortified for {campaign.infrastructureFortifiedCycles} more cycle
                  {campaign.infrastructureFortifiedCycles === 1 ? '' : 's'} — enemy attacks suppressed
                </div>
              )}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onExpandPowerPlant}
                  className="px-2.5 py-1.5 rounded text-[11px] font-display uppercase border border-[#3DA68F] bg-[#132622] text-[#7CE0C9] hover:bg-[#1B3530]"
                >
                  Expand Power Plant
                </button>
                {hasResearchInstrument(campaign) && (
                  <button
                    type="button"
                    onClick={onOpenTechTree}
                    className="px-2.5 py-1.5 rounded text-[11px] font-display uppercase border border-[#5B4933] bg-[#1A1613] text-[#E6C7F5] hover:border-[#B778D6]"
                  >
                    Research Tech Tree
                  </button>
                )}
                {onFortifyInfrastructure && canPerformAction(campaign, 'power_plant').allowed && (
                  <button
                    type="button"
                    disabled={campaign.dinarii < FORTIFY_COST_DA}
                    onClick={onFortifyInfrastructure}
                    title={
                      campaign.dinarii < FORTIFY_COST_DA
                        ? `Requires ${FORTIFY_COST_DA} DA`
                        : 'Repair sabotage and suppress enemy infrastructure attacks'
                    }
                    className="col-span-2 px-2.5 py-1.5 rounded text-[11px] font-display uppercase border border-[#C89B54] bg-[#2D2415] text-[#F5DBA0] hover:border-[#E4B860] disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Fortify Infrastructure ({FORTIFY_COST_DA} DA · {FORTIFY_CYCLES} cycles)
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Covert: diplomacy, propaganda & infiltration */}
          <div className={`space-y-4 ${dossierTab === 'covert' ? '' : 'hidden'}`}>
            {/* Diplomacy, Energy & Covert Operations */}
            {(selectedNation.stance === 'allied' || showCovertOps) && (
              <div className="space-y-2">
                <h4 className="font-display text-xs uppercase tracking-wider text-[#C89B54]">
                  {selectedNation.stance === 'allied' ? 'Allied Energy & Tech Exchange' : 'Covert Operations'}
                </h4>
                <div className="grid grid-cols-2 gap-2">
                  {selectedNation.stance === 'allied' ? (
                    <>
                      <button
                        type="button"
                        disabled={campaign.energyStockpile < 40}
                        title={campaign.energyStockpile < 40 ? 'Requires 40 energy' : 'Sell 40 energy for DA'}
                        onClick={() => onExchangeEnergy(selectedNation.id)}
                        className="px-2.5 py-1.5 rounded text-[11px] font-display uppercase border border-[#3DA68F] bg-[#132622] text-[#7CE0C9] hover:bg-[#1B3530] disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        Exchange Energy
                      </button>
                      <div className="col-span-2 flex items-center gap-2">
                        <select
                          aria-label="Technology to license"
                          value={effectiveExchangeTechId}
                          onChange={(e) => setExchangeTechId(e.target.value)}
                          className="flex-1 min-w-0 px-2 py-1.5 bg-[#0F0D12] border border-[#4A3E33] rounded text-[11px] text-[#EAE1D0]"
                        >
                          {licensableTechOptions.length === 0 ? (
                            <option value="">
                              No follow-on technology to license — research its prerequisite first
                            </option>
                          ) : (
                            licensableTechOptions.map((option) => (
                              <option key={option.techId} value={option.techId}>
                                {option.techName} · license {option.price} DA
                              </option>
                            ))
                          )}
                        </select>
                        <button
                          type="button"
                          disabled={!effectiveExchangeTechId}
                          onClick={() => onExchangeTech(selectedNation.id, effectiveExchangeTechId)}
                          className="px-2.5 py-1.5 rounded text-[11px] font-display uppercase border border-[#3DA68F] bg-[#132622] text-[#7CE0C9] hover:bg-[#1B3530] disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
                        >
                          License Tech
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={campaign.dinarii < 90}
                        title={campaign.dinarii < 90 ? 'Requires 90 DA' : 'Sabotage their facilities'}
                        onClick={() => onSabotage(selectedNation.id)}
                        className="px-2.5 py-1.5 rounded text-[11px] font-display uppercase border border-[#8C3B3B] bg-[#1F1215] text-[#F08E8E] hover:border-[#B83232] disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        Sabotage
                      </button>
                      <button
                        type="button"
                        disabled={campaign.dinarii < 130}
                        title={campaign.dinarii < 130 ? 'Requires 130 DA' : 'Corrupt their data centers'}
                        onClick={() => onCorruptDataCenters(selectedNation.id)}
                        className="px-2.5 py-1.5 rounded text-[11px] font-display uppercase border border-[#6E487D] bg-[#1D1624] text-[#E6C7F5] hover:border-[#B778D6] disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        Corrupt Data Centers
                      </button>
                      <button
                        type="button"
                        disabled={campaign.dinarii < 110 || (selectedNation.infiltration ?? 0) < 30}
                        title={
                          (selectedNation.infiltration ?? 0) < 30
                            ? 'Requires 30% infiltration'
                            : campaign.dinarii < 110
                              ? 'Requires 110 DA'
                              : 'Spread the Atlantean doctrine'
                        }
                        onClick={() => onSpreadDoctrine(selectedNation.id)}
                        className="px-2.5 py-1.5 rounded text-[11px] font-display uppercase border border-[#5B4933] bg-[#1A1613] text-[#E6C7F5] hover:border-[#B778D6] disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        Spread Doctrine
                      </button>
                      {selectedNation.stability <= 32 && (
                        <button
                          type="button"
                          disabled={campaign.dinarii < 260}
                          title={campaign.dinarii < 260 ? 'Requires 260 DA' : 'Install a client regime'}
                          onClick={() => onOverthrowGovernment(selectedNation.id)}
                          className="px-2.5 py-1.5 rounded text-[11px] font-display uppercase border border-[#8C3B3B] bg-[#1F1215] text-[#F08E8E] hover:border-[#B83232] disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          Overthrow Government
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            )}

            {/* Propaganda & State Control */}
            {showPropaganda && (
              <div className="space-y-2" data-testid="propaganda-section">
                <h4 className="font-display text-xs uppercase tracking-wider text-[#C89B54]">
                  Propaganda & State Control
                </h4>
                <div className="rounded border border-[#3B322B] bg-[#141118] p-2.5 space-y-1.5">
                  <div className="flex items-center justify-between text-[10px] font-mono-num text-[#A39887]">
                    <span>State Control over Citizenry</span>
                    <span className="text-[#F5DBA0]" data-testid="propaganda-state-control">{campaign.stateControl}/100</span>
                  </div>
                  <div className="w-full h-1.5 bg-[#0F0D12] rounded overflow-hidden">
                    <div className="h-full bg-[#B83232]" style={{ width: `${campaign.stateControl}%` }} />
                  </div>
                  <div className="flex gap-1.5">
                    <button type="button" data-testid="propaganda-tighten-control" onClick={() => onAdjustStateControl(8)} className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#8C3B3B] bg-[#1F1215] text-[#F08E8E]">Tighten Control</button>
                    <button type="button" data-testid="propaganda-relax-control" onClick={() => onAdjustStateControl(-8)} className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#3DA68F] bg-[#132622] text-[#7CE0C9]">Relax</button>
                    {(campaign.currentOfficeId === 'speculator' || campaign.currentOfficeId === 'imperator') && (campaign.stateControl ?? 0) >= 25 && campaign.dinarii >= 120 && (
                      <button type="button" data-testid="propaganda-surveillance-sweep" onClick={onSurveillanceSweep} className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#C89B54] bg-[#2D2415] text-[#F5DBA0]">Surveillance Sweep (120 DA)</button>
                    )}
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <span className="text-[10px] font-mono-num uppercase text-[#A39887] py-1">Propaganda → {selectedNation.name}:</span>
                  {PROPAGANDA_TECHNIQUES.map((tech) => (
                    <button
                      key={tech.id}
                      type="button"
                      data-testid={`propaganda-nation-${tech.id}`}
                      disabled={campaign.dinarii < tech.costDinarii}
                      title={campaign.dinarii < tech.costDinarii ? `Requires ${tech.costDinarii} DA` : tech.description}
                      onClick={() => onSpreadPropaganda('nation', selectedNation.id, tech.id)}
                      className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#6E487D] bg-[#1D1624] text-[#E6C7F5] hover:border-[#B778D6] disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      {tech.name} · {tech.costDinarii} DA
                    </button>
                  ))}
                  <span className="text-[10px] font-mono-num uppercase text-[#A39887] py-1">
                    Propaganda → the domestic citizenry:
                  </span>
                  {PROPAGANDA_TECHNIQUES.map((tech) => (
                    <button
                      key={`domestic-${tech.id}`}
                      type="button"
                      data-testid={
                        tech.id === 'white_propaganda'
                          ? 'propaganda-domestic-white'
                          : `propaganda-domestic-${tech.id}`
                      }
                      data-technique={tech.id}
                      disabled={campaign.dinarii < tech.costDinarii}
                      title={
                        campaign.dinarii < tech.costDinarii ? `Requires ${tech.costDinarii} DA` : tech.description
                      }
                      onClick={() => onSpreadPropaganda('atlantis', 'atlantis', tech.id)}
                      className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#D4A44A] bg-[#2D2415] text-[#F5DBA0] hover:border-[#F0C96B] disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      {tech.name} · {tech.costDinarii} DA
                    </button>
                  ))}
                </div>
                {campaign.rivalFactions.length > 0 && (
                  <div className="space-y-1.5 border-t border-[#3B322B] pt-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[10px] font-mono-num uppercase text-[#A39887]">
                        Propaganda → rival faction:
                      </span>
                      <select
                        aria-label="Rival faction propaganda target"
                        value={effectivePropagandaFactionId}
                        onChange={(e) => setPropagandaFactionId(e.target.value)}
                        className="px-2 py-1 bg-[#0F0D12] border border-[#4A3E33] rounded text-[10px] text-[#EAE1D0]"
                      >
                        {campaign.rivalFactions.map((faction) => (
                          <option key={faction.id} value={faction.id}>
                            {faction.name} · influence {faction.influence}
                          </option>
                        ))}
                      </select>
                      <span className="text-[10px] ink-meta">
                        Black/deepfake −12 · other techniques −8 influence
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {PROPAGANDA_TECHNIQUES.map((tech) => (
                        <button
                          key={`faction_${tech.id}`}
                          type="button"
                          data-testid={`propaganda-rival-${tech.id}`}
                          disabled={!effectivePropagandaFactionId || campaign.dinarii < tech.costDinarii}
                          title={
                            !effectivePropagandaFactionId
                              ? 'No active rival faction'
                              : campaign.dinarii < tech.costDinarii
                                ? `Requires ${tech.costDinarii} DA`
                                : tech.description
                          }
                          onClick={() =>
                            onSpreadPropaganda(
                              'rival_faction',
                              effectivePropagandaFactionId,
                              tech.id
                            )
                          }
                          className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#6E487D] bg-[#1D1624] text-[#E6C7F5] hover:border-[#B778D6] disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          {tech.name} · {tech.costDinarii} DA
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {(campaign.propagandaCampaigns ?? []).length > 0 && (
                  <div
                    data-testid="propaganda-receipts"
                    className="rounded border border-[#3B322B] bg-[#0F0D12] p-2.5 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-[10px] font-mono-num uppercase tracking-wider text-[#A39887]">
                      <span>Broadcast receipts · newest first</span>
                      <span>{(campaign.propagandaCampaigns ?? []).length} on record</span>
                    </div>
                    <ul className="space-y-1">
                      {(campaign.propagandaCampaigns ?? []).slice(0, 3).map((entry) => (
                        <li
                          key={entry.id}
                          data-testid="propaganda-receipt"
                          data-technique={entry.techniqueId}
                          className="text-[10px] leading-snug text-[#C6BAA6]"
                        >
                          <span className="font-mono-num text-[#F5DBA0]">
                            Cycle {entry.cycle} · {entry.techniqueName} → {entry.targetName}
                          </span>
                          <span className="block">{entry.summary}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {/* Infiltration & Subversion — spies, saboteurs, rewritten laws, swayed opinion */}
            {showInfiltration && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="font-display text-xs uppercase tracking-wider text-[#C89B54]">
                    Infiltration & Subversion
                  </h4>
                  <span className="font-mono-num text-[10px] text-[#E6C7F5]">
                    {/* Doctrine follows conduct (tyranny), never ethical reputation. */}
                    Doctrine: {doctrineLabel(doctrine === 'terror' ? 'evil' : 'good')}
                  </span>
                </div>
                <div className="rounded border border-[#3B322B] bg-[#141118] p-2.5 space-y-1.5">
                  <div className="flex items-center justify-between text-[10px] font-mono-num text-[#A39887]">
                    <span>Government Infiltration</span>
                    <span className="text-[#F5DBA0]">{selectedNation.infiltration ?? 0}/100</span>
                  </div>
                  <div className="w-full h-1.5 bg-[#0F0D12] rounded overflow-hidden">
                    <div className="h-full bg-[#B778D6]" style={{ width: `${selectedNation.infiltration ?? 0}%` }} />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      disabled={campaign.dinarii < 120 || (selectedNation.infiltration ?? 0) >= 100}
                      title={
                        (selectedNation.infiltration ?? 0) >= 100
                          ? 'Already fully infiltrated'
                          : campaign.dinarii < 120
                            ? 'Requires 120 DA'
                            : 'Send spies and saboteurs'
                      }
                      onClick={() => onInfiltrateGovernment(selectedNation.id)}
                      className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#6E487D] bg-[#1D1624] text-[#E6C7F5] disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      Send Spies & Saboteurs (120 DA)
                    </button>
                    {(selectedNation.infiltration ?? 0) >= 50 && (
                      <button type="button" onClick={() => onRewriteForeignLaws(selectedNation.id)} className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#D4A44A] bg-[#2D2415] text-[#F5DBA0]">
                        Rewrite Laws
                      </button>
                    )}
                    {(selectedNation.infiltration ?? 0) >= 30 && (
                      <button type="button" onClick={() => onSwayPublicOpinion(selectedNation.id)} className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#3DA68F] bg-[#132622] text-[#7CE0C9]">
                        Sway Opinion
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* War: diplomacy, Legio & servitude */}
          <div className={`space-y-4 ${dossierTab === 'war' ? '' : 'hidden'}`}>
            {/* Benevolent Diplomacy — the gentle path */}
            {selectedNation.stance !== 'allied' && selectedNation.stance !== 'subjugated' && (
              <div className="space-y-2">
                <h4 className="font-display text-xs uppercase tracking-wider text-[#7CE0C9]">
                  Benevolent Diplomacy
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  <button type="button" onClick={() => onHumanitarianAid(selectedNation.id)} className="px-2.5 py-1.5 rounded text-[11px] font-display uppercase border border-[#3DA68F] bg-[#132622] text-[#7CE0C9]">
                    Humanitarian Aid (100 DA)
                  </button>
                  <button type="button" onClick={() => onProposeAlliance(selectedNation.id)} className="px-2.5 py-1.5 rounded text-[11px] font-display uppercase border border-[#D4A44A] bg-[#2D2415] text-[#F5DBA0]">
                    Propose Alliance (moral)
                  </button>
                </div>
              </div>
            )}

            {/* Legio Superorganico — unleash bred & mutated monsters on a nation */}
            {showLegio && (() => {
              const feral = campaign.legioHunger >= 80;
              return (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="font-display text-xs uppercase tracking-wider text-[#F08E8E]">Legio Superorganico</h4>
                    <span className="font-mono-num text-[10px] text-[#C89B54]">Strength {legioStrength}</span>
                  </div>
                  <p className="text-[10px] text-[#A39887]">
                    Bred, mutated and cloned war-stock. Unleashing it consumes the monsters to spread fear or destruction.
                  </p>
                  <ArtPlateStrip
                    label="Legio Superorganico · Gene-Vat War-Stock"
                    plates={['loreLegio', 'loreGeneticsLab']}
                    columns={2}
                  />
                  <div className="rounded border border-[#3B322B] bg-[#141118] p-2.5 space-y-1.5">
                    <div className="flex items-center justify-between text-[10px] font-mono-num text-[#A39887]">
                      <span>Legio Hunger {feral ? '· FERAL' : ''}</span>
                      <span className={feral ? 'text-[#F08E8E]' : 'text-[#F5DBA0]'}>{campaign.legioHunger}/100</span>
                    </div>
                    <div className="w-full h-1.5 bg-[#0F0D12] rounded overflow-hidden">
                      <div className="h-full bg-[#B83232]" style={{ width: `${campaign.legioHunger}%` }} />
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <button type="button" onClick={() => onFeedLegio('state')} className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#3DA68F] bg-[#132622] text-[#7CE0C9]">Feed (Granary)</button>
                      {campaign.prisoners.length > 0 && (
                        <button type="button" onClick={() => onFeedLegio('enemies')} className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#8C3B3B] bg-[#1F1215] text-[#F08E8E]">Feed on Prisoners</button>
                      )}
                      {selectedNation.stance !== 'subjugated' && (
                        <button type="button" onClick={() => onFeedLegioCivilians(selectedNation.id)} className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#8C3B3B] bg-[#1F1215] text-[#F08E8E]">Feed on Civilians</button>
                      )}
                      {feral && (
                        <button type="button" onClick={() => onReleaseFeralLegio(selectedNation.id)} className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#B83232] bg-[#2B1517] text-[#F08E8E]">Release Feral Legio</button>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button type="button" onClick={() => onDeployLegio(selectedNation.id, 'fear')} className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#6E487D] bg-[#1D1624] text-[#E6C7F5]">
                      Unleash Fear
                    </button>
                    <button type="button" onClick={() => onDeployLegio(selectedNation.id, 'destruction')} className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#8C3B3B] bg-[#1F1215] text-[#F08E8E]">
                      Unleash Destruction
                    </button>
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Direct Combat & Political Operations (Directives) */}
          <div className={`space-y-2 ${dossierTab === 'directives' ? '' : 'hidden'}`}>
            <h4 className="font-display text-xs uppercase tracking-wider text-[#C89B54]">
              Imperial Directives (3D AP Combat)
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-1 gap-2">
              {selectedNation.stance !== 'subjugated' && (
                <button
                  type="button"
                  onClick={() => onLaunchMission(selectedNation.id, 'siege')}
                  className="w-full px-3.5 py-2.5 bg-[#8E2525] text-[#FAF2E4] font-display font-bold text-xs uppercase tracking-wider rounded hover:bg-[#A82E2E] transition-colors text-left flex items-center justify-between"
                >
                  <span>Launch 3D AP Tactical Siege</span>
                  <span className="font-mono-num text-[11px] opacity-90">+18% Dom</span>
                </button>
              )}

              {selectedNation.regulatorAlive && (
                <button
                  type="button"
                  onClick={() => onLaunchMission(selectedNation.id, 'assassination')}
                  className="w-full px-3.5 py-2.5 bg-[#2A1F2D] text-[#E6C7F5] border border-[#6E487D] font-display font-bold text-xs uppercase tracking-wider rounded hover:border-[#B778D6] transition-colors text-left flex items-center justify-between"
                >
                  <span>Assassinate Chief Regulator (3D AP)</span>
                  <span className="font-mono-num text-[11px]">Rare Drop</span>
                </button>
              )}

              {selectedNation.stance !== 'subjugated' && showSwarmStrike && (
                <button
                  type="button"
                  onClick={() => {
                    const stationed =
                      (campaign.swarms ?? []).find((s) => s.stationedNationId === selectedNation.id) ??
                      (campaign.swarms ?? [])[0];
                    if (stationed) {
                      onLaunchMission(selectedNation.id, 'siege', stationed.id);
                    }
                  }}
                  className="w-full px-3.5 py-2.5 bg-[#102427] text-[#8CF5E7] border border-[#3EE8D2] font-display font-bold text-xs uppercase tracking-wider rounded hover:bg-[#163338] transition-colors text-left flex items-center justify-between"
                >
                  <span>
                    Deploy Swarm Strike (
                    {(
                      (campaign.swarms ?? []).find((s) => s.stationedNationId === selectedNation.id) ??
                      (campaign.swarms ?? [])[0]
                    )?.codenameBadge ?? 'SWARM'}
                    )
                  </span>
                  <span className="font-mono-num text-[11px]">+Squad & Overwatch</span>
                </button>
              )}

              {selectedNation.stance !== 'subjugated' && showShadowScheme && (
                <button
                  type="button"
                  disabled={campaign.dinarii < 85}
                  onClick={() => onExecuteScheme(selectedNation.id)}
                  className="w-full px-3.5 py-2.5 bg-[#1D1A21] text-[#EAE1D0] border border-[#4A3E33] text-xs rounded hover:border-[#D4A44A] disabled:opacity-45 transition-colors text-left flex items-center justify-between"
                >
                  <span>Destabilize Government (Shadow Scheme)</span>
                  <span className="font-mono-num text-[#D4A44A]">85 DA</span>
                </button>
              )}
            </div>
          </div>

          <div className={`space-y-2 ${dossierTab === 'covert' ? '' : 'hidden'}`}>
            {/* Manus Velium Sleeper Cells — activate & command sabotage / terror */}
            {selectedNation.stance !== 'subjugated' && showSleeperCells && (
              <div className="space-y-1.5 pt-2 border-t border-[#3B322B]">
                <h4 className="font-display text-xs uppercase tracking-wider text-[#C89B54] flex items-center gap-1.5">
                  <SleeperCellEmblem className="w-4 h-4" /> Manus Velium Sleeper Cells
                </h4>
                <ArtPlateStrip
                  label="Manus Velium · Dormant Cells & Subversion"
                  plates={['loreSleeperCell', 'loreInfiltration']}
                  columns={2}
                />
                {(() => {
                  const cells = campaign.sleeperCells.filter(
                    (c) => c.targetKind === 'nation' && c.targetId === selectedNation.id
                  );
                  if (cells.length === 0) {
                    return (
                      <button
                        type="button"
                        disabled={campaign.dinarii < 120}
                        onClick={() => onPlantSleeperCell(selectedNation.id)}
                        className="w-full px-3.5 py-2 bg-[#1D1624] text-[#E6C7F5] border border-[#6E487D] text-xs rounded hover:border-[#B778D6] disabled:opacity-45 transition-colors text-left flex items-center justify-between"
                      >
                        <span>Plant Sleeper Cell (Manus Velium)</span>
                        <span className="font-mono-num text-[#D4A44A]">120 DA</span>
                      </button>
                    );
                  }
                  return (
                    <div className="space-y-1.5">
                      {cells.map((cell) => (
                        <div
                          key={cell.id}
                          className="bg-[#141019] border border-[#4A3E33] rounded p-2.5 space-y-1.5"
                        >
                          <div className="flex items-center justify-between text-[11px] font-mono-num">
                            <span className="text-[#E6C7F5]">{cell.codename}</span>
                            <span
                              className={
                                cell.status === 'active' ? 'text-[#7CE0C9]' : 'text-[#A39887]'
                              }
                            >
                              {cell.status.toUpperCase()}
                            </span>
                          </div>
                          <div className="text-[10px] text-[#A39887]">Loyalty {cell.loyalty} · §12.6</div>
                          {cell.status === 'dormant' ? (
                            <button
                              type="button"
                              onClick={() => onActivateSleeperCell(cell.id)}
                              className="w-full py-1.5 bg-[#1B332E] text-[#98F0DB] border border-[#3DA68F] text-xs rounded hover:bg-[#22423B]"
                            >
                              Activate Cell
                            </button>
                          ) : (
                            <div className="grid grid-cols-2 gap-2">
                              <button
                                type="button"
                                onClick={() => onInstructSleeperCell(cell.id, 'sabotage')}
                                className="py-1.5 bg-[#1D1A21] text-[#EAE1D0] border border-[#4A3E33] text-xs rounded hover:border-[#D4A44A]"
                              >
                                Sabotage
                              </button>
                              <button
                                type="button"
                                onClick={() => onInstructSleeperCell(cell.id, 'terrorize')}
                                className="py-1.5 bg-[#2B1517] text-[#F08E8E] border border-[#732B2B] text-xs rounded hover:border-[#B83232]"
                              >
                                Terrorize
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  );
                })()}
              </div>
            )}

            {/* Servitude — order or join slave raids (Manciparius-V, kin of Examinator-III) */}
            {selectedNation.stance !== 'subjugated' && showSlaveRaids && (
              <div className="space-y-1.5 pt-2 border-t border-[#3B322B]">
                <h4 className="font-display text-xs uppercase tracking-wider text-[#C89B54] flex items-center gap-1.5">
                  <SlaverEmblem className="w-4 h-4" /> Servitude (Manciparius-V)
                </h4>
                {(() => {
                  const successReaction = imperatorRaidReaction(campaign, true);
                  const failureReaction = imperatorRaidReaction(campaign, false);
                  const tone =
                    successReaction.mood === 'sadistic'
                      ? 'border-[#8C3B3B] text-[#F08E8E]'
                      : successReaction.mood === 'benevolent'
                        ? 'border-[#3DA68F] text-[#7CE0C9]'
                        : 'border-[#4A3E33] text-[#F5DBA0]';
                  return (
                    <div className={'rounded border px-2 py-1 text-[10px] leading-snug ' + tone}>
                      <strong className="font-display uppercase tracking-wider">Imperator verdict:</strong>{' '}
                      {successReaction.summary.toLowerCase()}
                      <span className="text-[#A39887]"> · if it fails: {failureReaction.summary.toLowerCase()}</span>
                    </div>
                  );
                })()}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={campaign.dinarii < currentRaidCost}
                    title={campaign.dinarii < currentRaidCost ? `Requires ${currentRaidCost} DA` : undefined}
                    onClick={() => onConductSlaveRaid(selectedNation.id, false)}
                    className="px-2.5 py-2 bg-[#1D1624] text-[#E6C7F5] border border-[#6E487D] text-xs rounded hover:border-[#B778D6] text-left disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <div className="font-semibold">Order Slave Raid</div>
                    <div className="text-[10px] text-[#A39887]">
                      {currentRaidCost} DA · Manciparius captures +1 slave
                    </div>
                  </button>
                  <button
                    type="button"
                    disabled={campaign.dinarii < currentRaidCost}
                    title={campaign.dinarii < currentRaidCost ? `Requires ${currentRaidCost} DA` : undefined}
                    onClick={() => onConductSlaveRaid(selectedNation.id, true)}
                    className="px-2.5 py-2 bg-[#2B1517] text-[#F08E8E] border border-[#732B2B] text-xs rounded hover:border-[#B83232] text-left disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <div className="font-semibold">Join the Raid</div>
                    <div className="text-[10px] text-[#A39887]">
                      Riskier · +2 slaves if victorious · {currentRaidCost} DA
                    </div>
                  </button>
                </div>
              </div>
            )}

            {/* Espionage — gather intelligence or blackmail enemy politicians */}
            {selectedNation.stance !== 'subjugated' && showEspionage && (
              <div className="space-y-1.5 pt-2 border-t border-[#3B322B]">
                <h4 className="font-display text-xs uppercase tracking-wider text-[#C89B54] flex items-center gap-1.5">
                  <EspionageEmblem className="w-4 h-4" /> Manus Velium Espionage
                </h4>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const res = onExecuteSpyMission(selectedNation.id, 'gather_intel');
                      setSpyNotice(res.message);
                    }}
                    className="px-2.5 py-2 bg-[#102427] text-[#8CF5E7] border border-[#3EE8D2] text-xs rounded hover:bg-[#163338] text-left"
                  >
                    <div className="font-semibold">Gather Intelligence</div>
                    <div className="text-[10px] text-[#A39887]">Infiltrate · Uncover scandal</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const res = onExecuteSpyMission(selectedNation.id, 'blackmail');
                      setSpyNotice(res.message);
                    }}
                    className="px-2.5 py-2 bg-[#2A1F2D] text-[#E6C7F5] border border-[#6E487D] text-xs rounded hover:bg-[#382A45] text-left"
                  >
                    <div className="font-semibold">Blackmail Politicians</div>
                    <div className="text-[10px] text-[#A39887]">Leverage scandal · +160 DA</div>
                  </button>
                </div>
                {spyNotice && (
                  <p className="text-[11px] text-[#C6BAA6] bg-[#12101A] border border-[#3B322B] rounded p-2 leading-relaxed">
                    {spyNotice}
                  </p>
                )}
                {campaign.markusBriefing && (
                  <p className="text-[11px] text-[#F5DBA0]/90 italic leading-relaxed">{campaign.markusBriefing}</p>
                )}
              </div>
            )}

            {(showAllianceBtn || showWarBtn) && (
              <div className="grid grid-cols-2 gap-2">
                {showAllianceBtn && (
                  <button
                    type="button"
                    disabled={campaign.dinarii < 150}
                    onClick={() => onDeclareAlliance(selectedNation.id)}
                    className="px-3 py-2 bg-[#142622] text-[#7CE0C9] border border-[#2F6E60] text-xs rounded hover:border-[#4DC4A8] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  >
                    Forge Alliance (150)
                  </button>
                )}
                {showWarBtn && (
                  <div className="flex flex-col gap-2">
                    <button
                      type="button"
                      disabled={warVetoStanding}
                      onClick={() => onDeclareWar(selectedNation.id)}
                      className="px-3 py-2 bg-[#2B1517] text-[#F08E8E] border border-[#732B2B] text-xs rounded hover:border-[#B83232] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    >
                      {warVetoStanding ? 'Vetoed by Intercessio' : 'Declare War'}
                    </button>
                    {canOverrideWarVeto && (
                      <button
                        type="button"
                        onClick={() => onDeclareWar(selectedNation.id, true)}
                        className="px-3 py-2 bg-[#2B2113] text-[#F5DBA0] border border-[#8C6A2B] text-xs rounded hover:border-[#D4A44A] transition-colors"
                        title={warIntercessio.reason}
                      >
                        Override Intercessio ({INTERCESSIO_OVERRIDE_DOMINANCE_COST} Dom, +
                        {INTERCESSIO_OVERRIDE_TYRANNY} Tyr) &amp; Declare War
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Player-Led Trade Route Builder (Realm) */}
          <div className={`space-y-4 ${dossierTab === 'realm' ? '' : 'hidden'}`}>
            <div className="pt-3 border-t border-[#3B322B] space-y-2">
              <label
                htmlFor="trade-partner-select"
                className="block font-display text-xs uppercase tracking-wider text-[#C89B54]"
              >
                Open Player-Led AMS Trade Route ({TRADE_ROUTE_COST} DA)
              </label>
              <div className="flex items-center gap-2">
                <select
                  id="trade-partner-select"
                  value={effectivePartnerId}
                  onChange={(e) => setTradePartnerId(e.target.value)}
                  className="flex-1 min-w-0 px-2.5 py-2 bg-[#0F0D12] border border-[#4A3E33] rounded text-xs text-[#EAE1D0]"
                >
                  {availableTradePartners.map((p) => (
                    <option key={p.id} value={p.id}>
                      To: {p.capital.split(',')[0]} ({p.name})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={campaign.dinarii < TRADE_ROUTE_COST}
                  title={campaign.dinarii < TRADE_ROUTE_COST ? `Requires ${TRADE_ROUTE_COST} DA` : undefined}
                  onClick={() => onEstablishTrade(selectedNation.id, effectivePartnerId)}
                  className="px-3.5 py-2 bg-[#D4A44A] text-[#0D0B0E] font-display font-bold text-xs uppercase rounded hover:bg-[#E4B860] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
                >
                  Open Route
                </button>
              </div>
              {onMaximizeTradeRoutes && (
                <button
                  type="button"
                  data-testid="maximize-trade-routes-btn"
                  disabled={openableTrade.affordable === 0}
                  onClick={onMaximizeTradeRoutes}
                  className="w-full px-3 py-2 rounded text-xs font-display font-bold uppercase tracking-wider border border-[#3DA68F] bg-[#132622] text-[#7CE0C9] hover:bg-[#1B3530] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  {openableTrade.openable === 0
                    ? 'All Possible Trade Routes Open'
                    : openableTrade.affordable > 0
                      ? `Maximize Trade Routes (Open ${openableTrade.affordable} · ${openableTrade.affordableCost} DA)`
                      : `Maximize Trade Routes (Need ${TRADE_ROUTE_COST} DA)`}
                </button>
              )}
              <p className="text-[11px] text-[#A39887]">
                Active Routes: <span className="font-mono-num text-[#EAE1D0]">{campaign.tradeRoutes.length}</span> · Net Yield:{' '}
                <span className="font-mono-num text-[#D4A44A]">+{netRouteIncome} DA/cycle</span>
              </p>
            </div>
          </div>
        </div>

        {/* OpenStreetMap strategic reconnaissance hook */}
        <button
          type="button"
          onClick={() => onOpenMapsForNation(selectedNation)}
          className="w-full px-3.5 py-2.5 bg-[#121C22] text-[#8AC4E8] border border-[#30566E] text-xs font-display uppercase tracking-wider rounded hover:border-[#64A8D6] transition-colors text-center"
        >
          Scout Strategic Map Intel ({selectedNation.capital.split(',')[0]})
        </button>
      </aside>
    </div>
  );
};
