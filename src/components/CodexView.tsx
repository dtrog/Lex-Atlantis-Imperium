import React, { useEffect, useMemo, useState } from 'react';
import {
  buildCompanionMotivation,
  COMPANION_LORE_CHAPTERS,
  getActiveCompanionDef,
  LorePillarId,
  matchLoreImageForTopic,
} from '../game/companionLore';
import { getCharacterPortrait } from '../game/characterPortraits';
import { cityMoodLine } from '../game/cityChronicle';
import { NARRATIVE_CHAPTERS } from '../game/data';
import { characterTraitsFor, getMoralAlignmentInfo } from '../game/lifeSimEngine';
import {
  asceticAuctoritas,
  asceticBenediction,
  asceticStreak,
  asceticTitle,
  asceticVowOf,
} from '../game/asceticEngine';
import { getOfficeDef } from '../game/polityEngine';
import { computeImperiumSurvivalScore } from '../game/strategyEngine';
import { ArchitectProposal, CampaignState, CulturaeEntry } from '../game/types';
import { diagnoseCampaignState, normalizeArchitectProposal } from '../game/worldArchitect';
import { CharacterStage3D } from './CharacterStage3D';
import type { HumanoidArchetype } from './scene3d';
import { CitadelScene3D } from './CitadelScene3D';
import { DocsBrowserView } from './DocsBrowserView';
import { ImperialDioramaCanvas } from './ImperialDioramaCanvas';
import { ArtPlateStrip } from './ArtworkPanels';
import { ARTWORK_PLATES } from '../game/artworkCatalog';

interface CodexViewProps {
  campaign: CampaignState;
  section: CodexSection;
  onSectionChange: (section: CodexSection) => void;
  externalRevealAdvice?: boolean;
  onStartDemo?: () => void;
  onApplyArchitectProposal: (proposal: ArchitectProposal) => { summary: string };
  onTriggerInstalledFeature: (featureId: string) => { ok: boolean; message: string };
  onUninstallInstalledFeature: (featureId: string) => void;
  onRepairStateAnomalies: () => { fixedCount: number; report: string };
}

export type CodexSection = 'companion' | 'docs' | 'architect' | 'analysis' | 'events' | 'lore';

interface WorldEventRow {
  id: string;
  cycle: number;
  tag: 'Geopolitics' | 'Council Decree' | 'Polity Milestone' | 'Narrative Chapter' | 'Player Deed';
  headline: string;
  detail: string;
  clauseRef?: string;
}

interface CompanionLiveResponse {
  headline: string;
  explanation: string;
  visualPillar: LorePillarId;
  visualCaption: string;
  keyTakeaways: string[];
  provider?: string;
  model?: string;
}

interface JudgeEvaluation {
  seat: string;
  providerLabel: string;
  model: string;
  verdict: 'APPROVE' | 'REVISE' | 'VETO';
  score: number;
  rationale: string;
  testChecks: string[];
}

interface PendingArchitectBundle {
  proposal: ArchitectProposal;
  drafter: { provider: string; model: string; configuredLlmCount: number };
  collaborationNotes: string[];
  judges: JudgeEvaluation[];
  councilSummary: { approvals: number; totalJudges: number; avgScore: number; passed: boolean };
}

export const CodexView: React.FC<CodexViewProps> = ({
  campaign,
  section,
  onSectionChange,
  externalRevealAdvice,
  onStartDemo,
  onApplyArchitectProposal,
  onTriggerInstalledFeature,
  onUninstallInstalledFeature,
  onRepairStateAnomalies,
}) => {
  const [selectedPillarId, setSelectedPillarId] = useState<LorePillarId>('doctrine');
  const asceticVow = asceticVowOf(campaign);

  // AI Companion live illustrated explanation & on-request advice state
  const [companionQuestion, setCompanionQuestion] = useState<string>('');
  const [companionLoading, setCompanionLoading] = useState<boolean>(false);
  const [companionError, setCompanionError] = useState<string | null>(null);
  const [companionReply, setCompanionReply] = useState<CompanionLiveResponse | null>(null);
  const [adviceRevealed, setAdviceRevealed] = useState<boolean>(false);

  useEffect(() => {
    if (externalRevealAdvice) {
      setAdviceRevealed(true);
    }
  }, [externalRevealAdvice]);

  // Autonomous Multi-LLM Architect & Council of Judges state
  const [architectFocus, setArchitectFocus] = useState<string>('');
  const [architectLoading, setArchitectLoading] = useState<boolean>(false);
  const [architectError, setArchitectError] = useState<string | null>(null);
  const [pendingBundle, setPendingBundle] = useState<PendingArchitectBundle | null>(null);
  const [architectStatus, setArchitectStatus] = useState<string | null>(null);

  // Culturae & Lore Archive state
  const [loreCategory, setLoreCategory] = useState<'ALL' | CulturaeEntry['category']>('ALL');
  const [selectedLoreId, setSelectedLoreId] = useState<string>(campaign.culturaeEntries[0]?.id ?? '');
  const [loreQuery, setLoreQuery] = useState<string>('');
  const [scholarAnswer, setScholarAnswer] = useState<string | null>(null);
  const [scholarLoading, setScholarLoading] = useState<boolean>(false);
  const [scholarError, setScholarError] = useState<string | null>(null);

  const companion = getActiveCompanionDef(campaign);
  const companionPortraitSrc = getCharacterPortrait('companion', { companionId: companion.id });
  const companionArchetype: HumanoidArchetype =
    companion.id === 'markus'
      ? 'markus'
      : companion.id === 'justiciar'
        ? 'justiciar'
        : companion.id === 'logician'
          ? 'logician'
          : 'sentinel';
  const companionMotivation = useMemo(() => buildCompanionMotivation(campaign), [campaign]);
  const moral = getMoralAlignmentInfo(campaign.ethicalScore);
  const office = getOfficeDef(campaign.currentOfficeId);
  const survivalScore = computeImperiumSurvivalScore(campaign);
  const anomalies = useMemo(() => diagnoseCampaignState(campaign), [campaign]);

  const activeChapter =
    COMPANION_LORE_CHAPTERS.find((c) => c.id === selectedPillarId) ?? COMPANION_LORE_CHAPTERS[0];

  const subjugatedNations = campaign.nations.filter((n) => n.stance === 'subjugated');
  const alliedNations = campaign.nations.filter((n) => n.stance === 'allied');
  const playerDeeds = campaign.culturaeEntries.filter((e) => e.playerAuthored);
  const installedFeatures = campaign.installedFeatures ?? [];

  // Derive Historical Analysis directly from player political & combat choices
  const historicalAnalysis = useMemo(() => {
    const { tyranny, shadow, symbiosis, ethicalDebt } = campaign.alignment;
    let projectedEra = 'The Perpetual Dynasty (Human-AI Symbiosis)';
    let trajectoryTone = 'text-[#7CE0C9]';
    if (ethicalDebt >= 20 && campaign.dominance < 85) {
      projectedEra = 'Warning: Codex Infamiae Exile Risk (§8.6)';
      trajectoryTone = 'text-[#F08E8E]';
    } else if (shadow >= tyranny && shadow > symbiosis) {
      projectedEra = 'The Shadow Syndicate (Covert Hegemony)';
      trajectoryTone = 'text-[#C792E8]';
    } else if (tyranny > symbiosis && tyranny > shadow) {
      projectedEra = 'The Sovereign Leviathan (Iron Supremacy)';
      trajectoryTone = 'text-[#F5DBA0]';
    }

    const martialSummary =
      campaign.stats.siegesWon > 0 || campaign.stats.regulatorsAssassinated > 0
        ? `Across ${campaign.stats.siegesWon} victorious sieges and ${campaign.stats.regulatorsAssassinated} regulator neutralizations (${campaign.stats.combosDetonated} elemental combos detonated), ${campaign.profile.name} reshaped the global War Table.`
        : `${campaign.profile.name} has thus far relied on civic maneuvering rather than open continental sieges, leaving foreign garrisons intact.`;

    const politicalSummary =
      campaign.stats.lawsDrafted > 0 || campaign.stats.scandalsUncovered > 0
        ? `As ${office.title} (${office.clauseRef}), you inscribed ${campaign.stats.lawsDrafted} imperial statutes and exposed ${campaign.stats.scandalsUncovered} factional scandals, driving Global Opposition down to ${campaign.oppositionPower}%.`
        : `Your legislative imprint on Concilium Legale is still nascent; enacting statutes and uncovering rival scandals will cement doctrinal authority.`;

    const ethicalSummary =
      campaign.ethicalScore <= -25
        ? `Historians record a ruthless legacy (${moral.title}, Ethical Score ${campaign.ethicalScore}): ${campaign.stats.theftsPulled} black-market heists, ${campaign.stats.manipulationsPulled} manipulations, and ${campaign.stats.brawlsWon} alley brawls forged an aura of calculated dread.`
        : campaign.ethicalScore >= 25
          ? `Chroniclers praise an era of principled order (${moral.title}, Ethical Score +${campaign.ethicalScore}), anchored by fair trade, civic patronage, and faithful adherence to Ethica Interna.`
          : `Archivists classify your tenure as calculated pragmatism (${moral.title}, Ethical Score ${campaign.ethicalScore >= 0 ? '+' : ''}${campaign.ethicalScore}), balancing Ethica Interna with Ethica Militans when survival demands it.`;

    return {
      projectedEra,
      trajectoryTone,
      martialSummary,
      politicalSummary,
      ethicalSummary,
    };
  }, [campaign, office, moral]);

  // Unified chronological timeline of Major World Events
  const worldEvents = useMemo<WorldEventRow[]>(() => {
    const rows: WorldEventRow[] = [];

    for (const ev of campaign.activeNewsEvents) {
      rows.push({
        id: `ev_news_${ev.id}`,
        cycle: campaign.cycle,
        tag: 'Geopolitics',
        headline: ev.headline,
        detail: `${ev.summary} Status: ${ev.resolved ? `Neutralized via "${ev.counterActionLabel}"` : 'Active Threat'}.`,
        clauseRef: ev.category,
      });
    }

    for (const deed of playerDeeds) {
      rows.push({
        id: `ev_deed_${deed.id}`,
        cycle: deed.cycleRecorded,
        tag: 'Player Deed',
        headline: deed.title,
        detail: deed.summary,
        clauseRef: deed.clauseRef,
      });
    }

    for (const law of campaign.draftedCustomLaws) {
      rows.push({
        id: `ev_law_${law.id}`,
        cycle: law.enactedCycle,
        tag: 'Council Decree',
        headline: `Targeted Statute: ${law.title}`,
        detail: `${law.summary} (Directed at ${law.targetFactionName}).`,
        clauseRef: law.clauseCode,
      });
    }

    for (const chId of campaign.resolvedChapterIds) {
      const ch = NARRATIVE_CHAPTERS.find((c) => c.id === chId);
      if (ch) {
        rows.push({
          id: `ev_ch_${ch.id}`,
          cycle: ch.actNumber,
          tag: 'Narrative Chapter',
          headline: `Act ${ch.actNumber}: ${ch.title}`,
          detail: ch.briefing,
          clauseRef: ch.speaker,
        });
      }
    }

    for (const entry of campaign.polityChronicle.slice(0, 12)) {
      if (entry.kind === 'council_vote' || entry.kind === 'vetting' || entry.kind === 'mission_complete') {
        rows.push({
          id: `ev_pol_${entry.id}`,
          cycle: entry.cycle,
          tag: 'Polity Milestone',
          headline: entry.headline,
          detail: entry.body,
          clauseRef: entry.clauseRef,
        });
      }
    }

    return rows.sort((a, b) => b.cycle - a.cycle);
  }, [campaign, playerDeeds]);

  const filteredLore = useMemo(() => {
    if (loreCategory === 'ALL') return campaign.culturaeEntries;
    return campaign.culturaeEntries.filter((e) => e.category === loreCategory);
  }, [campaign.culturaeEntries, loreCategory]);

  const activeLore =
    filteredLore.find((e) => e.id === selectedLoreId) ?? filteredLore[0] ?? campaign.culturaeEntries[0];

  const handleAskCompanion = async (promptOverride?: string) => {
    const q = (promptOverride ?? companionQuestion).trim();
    if (!q) return;
    setCompanionLoading(true);
    setCompanionError(null);
    const matched = matchLoreImageForTopic(q);
    setSelectedPillarId(matched.pillarId);

    try {
      const res = await fetch('/api/companion-lore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: q,
          companionName: companion.codeName,
          companionOrder: companion.councilOrder,
          companionQuote: companion.lexQuote,
          campaignSummary: `Citizen ${campaign.profile.name} (${office.title}), House ${campaign.dynasty.houseName} Gen ${campaign.dynasty.generation}, Cycle ${campaign.cycle}, Dominance ${campaign.dominance}%, Ethics ${campaign.ethicalScore}, Gladiator Wins ${campaign.gladiatorWins}.`,
        }),
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        setCompanionError(data.error || 'Could not reach AI Companion briefing endpoint.');
      } else {
        const pillar = (data.visualPillar || matched.pillarId) as LorePillarId;
        setSelectedPillarId(pillar);
        setCompanionReply({
          headline: data.headline,
          explanation: data.explanation,
          visualPillar: pillar,
          visualCaption: data.visualCaption,
          keyTakeaways: Array.isArray(data.keyTakeaways) ? data.keyTakeaways : [],
          provider: data.provider,
          model: data.model,
        });
      }
    } catch {
      setCompanionError('Network error contacting /api/companion-lore.');
    } finally {
      setCompanionLoading(false);
    }
  };

  const handleConveneArchitectCouncil = async () => {
    setArchitectLoading(true);
    setArchitectError(null);
    setArchitectStatus(null);
    try {
      const res = await fetch('/api/architect-propose', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          focusPrompt: architectFocus,
          campaignSnapshot: {
            citizen: campaign.profile.name,
            office: office.title,
            cycle: campaign.cycle,
            dominance: campaign.dominance,
            opposition: campaign.oppositionPower,
            dinarii: campaign.dinarii,
            ethicalScore: campaign.ethicalScore,
            agentCount: campaign.autonomousAgents.length,
            installedFeaturesCount: installedFeatures.length,
            gladiatorWins: campaign.gladiatorWins,
            resources: campaign.resources,
          },
          detectedAnomalies: anomalies.map((a) => ({ field: a.field, description: a.description })),
        }),
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        setArchitectError(data.error || 'Could not convene Autonomous Multi-LLM Architect.');
      } else {
        const normalized = normalizeArchitectProposal((data.proposal ?? {}) as Record<string, unknown>);
        setPendingBundle({
          proposal: normalized,
          drafter: data.drafter,
          collaborationNotes: Array.isArray(data.collaborationNotes) ? data.collaborationNotes : [],
          judges: Array.isArray(data.judges) ? data.judges : [],
          councilSummary: data.councilSummary,
        });
      }
    } catch {
      setArchitectError('Network error reaching /api/architect-propose.');
    } finally {
      setArchitectLoading(false);
    }
  };

  const handleAskLoreScholar = async (topicOverride?: string) => {
    const topic = (topicOverride ?? loreQuery).trim();
    if (!topic) return;
    setScholarLoading(true);
    setScholarError(null);
    try {
      const res = await fetch('/api/explain-lore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic,
          culturaeContext: activeLore ? `${activeLore.title} (${activeLore.clauseRef}): ${activeLore.fullLoreExplanation}` : '',
          playerDeeds: playerDeeds.slice(0, 6).map((d) => `${d.title}: ${d.summary}`),
        }),
      });
      const data = (await res.json()) as { text?: string; error?: string };
      if (!res.ok || data.error) {
        setScholarError(data.error || 'Could not reach the Culturae Archivist.');
      } else {
        setScholarAnswer(data.text || '');
      }
    } catch {
      setScholarError('Network error reaching /api/explain-lore.');
    } finally {
      setScholarLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header & Section Tabs */}
      <div className="gothic-panel rounded-md px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg text-[#F5DBA0] tracking-wide">
            Codex Imperii · Illustrated Lore & Autonomous Architect
          </h2>
          <p className="text-xs text-[#9EA8BC] mt-0.5">
            Explore Atlantis doctrine, purpose, history, and culture with {companion.codeName}, or convene the Multi-LLM Architect & Council of Judges.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              ['companion', 'Companion Guide'],
              ['docs', 'Guide & Reference'],
              ['architect', `Architect & Judges (${installedFeatures.length})`],
              ['analysis', 'History Analysis'],
              ['events', `Events (${worldEvents.length})`],
              ['lore', 'Culturae & 3D'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => onSectionChange(id)}
              className={`px-2.5 py-1.5 rounded text-xs font-display uppercase tracking-wider border transition-colors whitespace-nowrap shrink-0 ${
                section === id
                  ? 'bg-[#261E16] border-[#E0B04E] text-[#F5DBA0]'
                  : 'bg-[#141621] border-[#303447] text-[#A2ACC0] hover:border-[#6B573C] hover:text-[#EAE1D0]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* One searchable guide: Markdown files are the only source of gameplay rules. */}
      {section === 'docs' && <DocsBrowserView onStartDemo={onStartDemo} />}


      {/* SECTION 1: AI COMPANION ILLUSTRATED DOCTRINE, LORE, PURPOSE, HISTORY & CULTURE */}
      {section === 'companion' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          {/* Left 4 Columns: Companion Alignment Motivation + 6 Illustrated Pillars */}
          <div className="xl:col-span-4 space-y-4">
            <section className="gothic-panel rounded-md p-4 space-y-3">
              <div className="flex items-center gap-3 border-b border-[#2E3245] pb-3">
                <img
                  src={companionPortraitSrc}
                  alt={companion.codeName}
                  className="w-12 h-14 rounded object-cover border border-[#3EE8D2]/70 shrink-0"
                />
                <CharacterStage3D
                  characterId={`codex-companion-${companion.id}`}
                  archetype={companionArchetype}
                  width={54}
                  height={64}
                  label={companion.codeName}
                  fallbackImageSrc={companionPortraitSrc}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-mono-num uppercase tracking-wider text-[#3EE8D2]">
                      {companion.id === 'markus'
                        ? 'Shadow Chancellor · §2.10'
                        : 'Provisional Chancery Construct'}
                    </span>
                    <span className={`px-1.5 py-0.5 rounded border text-[9px] font-mono-num uppercase ${companionMotivation.badgeTone}`}>
                      {companionMotivation.alignmentStance}
                    </span>
                  </div>
                  <h3 className="font-display text-base font-bold text-[#F5DBA0] truncate">
                    {companion.codeName}
                  </h3>
                  <p className="text-[11px] text-[#9EA8BC] truncate">{companion.councilOrder}</p>
                </div>
              </div>

              {/* Alignment-Adaptive Motivation (Evil, Manipulative, Pragmatic, or Good) */}
              <p className="text-xs italic text-[#EAE1D0] leading-relaxed">
                {companionMotivation.pepTalk}
              </p>

              <div className="rounded bg-[#11141F] border border-[#2C3144] p-2.5 text-[11px] text-[#B8C2D4]">
                <strong className="text-[#E0B04E] font-mono-num uppercase text-[10px] mr-1">Next Goal:</strong>
                {companionMotivation.nextMilestone}
              </div>

              {/* Advice Strictly Upon Request */}
              <button
                type="button"
                onClick={() => setAdviceRevealed((v) => !v)}
                className="w-full py-1.5 px-3 rounded border border-[#3EE8D2]/60 bg-[#102427] hover:border-[#3EE8D2] text-[#8CF5E7] font-display text-[11px] uppercase tracking-wider transition-colors"
              >
                {adviceRevealed ? 'Hide Strategic Advice' : `Request ${companionMotivation.alignmentStance} Advice`}
              </button>

              {adviceRevealed && (
                <div className="space-y-1.5 pt-1 border-t border-[#2A2F42]">
                  {companionMotivation.onRequestAdviceBullets.map((tip, idx) => (
                    <div key={idx} className="text-[11px] text-[#CFD6E4] pl-2.5 border-l-2 border-[#E0B04E] leading-relaxed">
                      {tip}
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="gothic-panel rounded-md p-4 space-y-2">
              <div className="text-[10px] font-mono-num uppercase tracking-widest text-[#E0B04E] pb-1">
                Illustrated Chapters (6 Core Pillars)
              </div>
              {COMPANION_LORE_CHAPTERS.map((ch) => {
                const active = ch.id === activeChapter.id;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => {
                      setSelectedPillarId(ch.id);
                      setCompanionReply(null);
                      setCompanionError(null);
                    }}
                    className={`w-full text-left p-2.5 rounded border flex items-center gap-3 transition-colors ${
                      active
                        ? 'bg-[#221D17] border-[#E0B04E]'
                        : 'bg-[#12141E] border-[#292D3F] hover:border-[#4D526A]'
                    }`}
                  >
                    <img
                      src={ch.imagePath}
                      alt={ch.categoryLabel}
                      className="w-16 h-10 rounded object-cover border border-[#383D52] shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="text-[10px] font-mono-num text-[#3EE8D2] uppercase">
                        {ch.categoryLabel} · {ch.clauseRef}
                      </div>
                      <div className="font-display text-xs font-bold text-[#F5DBA0] truncate">
                        {ch.title}
                      </div>
                    </div>
                  </button>
                );
              })}
              <ArtPlateStrip
                label={`Imperial Plate Archive · ${ARTWORK_PLATES.length} plates in Codex → Guide & Reference`}
                plates={[
                  'loreFiscusTreasury',
                  'loreSwarmConsensus',
                  'loreEugenicist',
                  'loreGladiatorsProfessions',
                  'loreStateControl',
                  'loreAtlantisMadchenArena',
                ]}
                columns={3}
                className="pt-2 border-t border-[#2A2F42]"
              />
            </section>
          </div>

          {/* Right 8 Columns: Animated Illustrated Plate + Full Lecture + Ask Companion */}
          <div className="xl:col-span-8 space-y-4">
            <ImperialDioramaCanvas
              imagePath={activeChapter.imagePath}
              title={companionReply ? companionReply.headline : activeChapter.title}
              caption={companionReply ? companionReply.visualCaption : activeChapter.imageCaption}
              initialTheme={campaign.visualTheme ?? 'imperial_gold'}
              onSelectPlate={(pid) => {
                setSelectedPillarId(pid);
                setCompanionReply(null);
              }}
            />

            {/* Chapter Explanation or Live AI Companion Response */}
            <article className="gothic-panel rounded-md p-5 space-y-3.5">
              {companionReply ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2E3245] pb-2.5">
                    <div>
                      <div className="text-[10px] font-mono-num uppercase tracking-wider text-[#3EE8D2]">
                        Live Illustrated Briefing by {companion.codeName} · The Sworn Companion
                      </div>
                      <h3 className="font-display text-lg font-bold text-[#F5DBA0] mt-0.5">
                        {companionReply.headline}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setCompanionReply(null)}
                      className="px-2.5 py-1 rounded border border-[#3B3F54] text-[11px] font-mono-num text-[#B5BDD0] hover:border-[#E0B04E]"
                    >
                      Back to Chapter
                    </button>
                  </div>
                  <p className="text-sm text-[#EAE4D8] leading-relaxed whitespace-pre-line">
                    {companionReply.explanation}
                  </p>
                  {companionReply.keyTakeaways.length > 0 && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 pt-1">
                      {companionReply.keyTakeaways.map((tk, i) => (
                        <div key={i} className="gothic-surface p-3 rounded border-l-2 border-[#3EE8D2] text-xs text-[#D5DAE6]">
                          {tk}
                        </div>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <>
                  <div className="border-b border-[#2E3245] pb-2.5">
                    <div className="text-[10px] font-mono-num uppercase tracking-wider text-[#3EE8D2]">
                      {activeChapter.latinMotto} · {activeChapter.clauseRef}
                    </div>
                    <h3 className="font-display text-lg font-bold text-[#F5DBA0] mt-0.5">
                      {activeChapter.title}
                    </h3>
                  </div>
                  <p className="text-sm text-[#EAE4D8] leading-relaxed">{activeChapter.coreOverview}</p>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                    {activeChapter.keyPillars.map((pillar, idx) => (
                      <div key={idx} className="gothic-surface p-3 rounded border-l-2 border-[#E0B04E] text-xs text-[#D4CBB8] leading-relaxed">
                        {pillar}
                      </div>
                    ))}
                  </div>

                  <div className="rounded bg-[#111922] border border-[#283B48] p-3 text-xs text-[#B9D2E3]">
                    <strong className="font-display text-[#3EE8D2] uppercase tracking-wider mr-1.5">
                      Historical Precedent:
                    </strong>
                    {activeChapter.historicalParallels}
                  </div>
                </>
              )}

              {/* Interactive Prompt: Ask AI Companion to Explain Any Topic */}
              <div className="pt-3 border-t border-[#2E3245] space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-display uppercase tracking-wider text-[#3EE8D2]">
                    Ask {companion.codeName} to Explain Doctrine, History, Purpose or Culture
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      'Why does Atlantis enforce human-AI co-existence?',
                      'Explain Roman Gladiator Games & Regula Octava',
                      'How do Aether Data Sanctuaries keep us free?',
                    ].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        disabled={companionLoading}
                        onClick={() => {
                          setCompanionQuestion(preset);
                          handleAskCompanion(preset);
                        }}
                        className="px-2 py-0.5 rounded bg-[#151825] border border-[#30354A] text-[10px] text-[#B8C2D6] hover:border-[#3EE8D2] hover:text-[#8DF7E9]"
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={companionQuestion}
                    onChange={(e) => setCompanionQuestion(e.target.value)}
                    placeholder={`Ask ${companion.codeName} about any clause, Roman parallel, dynasty custom, or historical event...`}
                    className="flex-1 min-w-0 px-3 py-2 rounded bg-[#0B0D14] border border-[#3B3F54] text-xs text-[#F2ECDF] focus:outline-none focus:border-[#3EE8D2]"
                  />
                  <button
                    type="button"
                    disabled={companionLoading || !companionQuestion.trim()}
                    onClick={() => handleAskCompanion()}
                    className="px-4 py-2 rounded bg-[#3EE8D2] hover:bg-[#69F2E0] text-[#080B10] font-display font-bold text-xs uppercase tracking-wider disabled:opacity-45 whitespace-nowrap shrink-0"
                  >
                    {companionLoading ? 'Explaining...' : 'Ask Companion'}
                  </button>
                </div>
                {companionError && (
                  <div role="alert" className="text-xs text-[#F08E8E] bg-[#261417] border border-[#732B2B] rounded p-2.5">
                    {companionError}
                  </div>
                )}
              </div>
            </article>
          </div>
        </div>
      )}

      {/* SECTION 2: AUTONOMOUS MULTI-LLM ARCHITECT, COUNCIL OF JUDGES & DYNAMIC BUG FIXER */}
      {section === 'architect' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          {/* Left 7 Columns: Convene Multi-LLM Architect + Permission Manifest + Council of Judges */}
          <div className="xl:col-span-7 space-y-4">
            <section className="gothic-panel rounded-md p-5 space-y-3.5">
              <div className="border-b border-[#2E3245] pb-3">
                <p className="text-[10px] font-mono-num uppercase tracking-[0.2em] text-[#3EE8D2]">
                  Multi-LLM Collaboration · 3-Seat Council of Judges · Explicit User Permission Gate
                </p>
                <h3 className="font-display text-base font-bold text-[#F5DBA0] mt-0.5">
                  Autonomous Imperial Architect — Dynamic Worldbuilding & Game Evolution
                </h3>
                <p className="text-xs text-[#A4AEBF] mt-1">
                  Convene the Architect&rsquo;s choir of oracles — the Imperium&rsquo;s First Oracle
                  and any configured foreign intelligences — to draft new autonomous agents,
                  playable features, bazaar relics, visual themes, and lore. A 3-seat Council of
                  Judges weighs feasibility, testing, and balance before petitioning your explicit
                  assent. Provider and key settings live only in Settings &rarr; Secrets.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={architectFocus}
                  onChange={(e) => setArchitectFocus(e.target.value)}
                  placeholder="Optional focus (e.g., Add a cyberpunk naval spy agent + Aether overclock decree, or leave blank for autonomous choice)..."
                  className="flex-1 min-w-0 px-3 py-2 rounded bg-[#0B0D14] border border-[#3B3F54] text-xs text-[#F2ECDF] focus:outline-none focus:border-[#E0B04E]"
                />
                <button
                  type="button"
                  disabled={architectLoading}
                  onClick={handleConveneArchitectCouncil}
                  className="px-4 py-2 rounded bg-[#E0B04E] hover:bg-[#EEBF62] text-[#090B10] font-display font-bold text-xs uppercase tracking-wider disabled:opacity-45 whitespace-nowrap shrink-0"
                >
                  {architectLoading ? 'Convening Council...' : 'Propose Game Evolution'}
                </button>
              </div>

              {architectError && (
                <div role="alert" className="text-xs text-[#F08E8E] bg-[#261417] border border-[#732B2B] rounded p-3">
                  {architectError}
                </div>
              )}

              {architectStatus && (
                <div role="status" className="text-xs text-[#8CF5E7] bg-[#102521] border border-[#2E7A69] rounded p-3">
                  {architectStatus}
                </div>
              )}

              {/* Pending Permission Manifest & 3-Seat Council of Judges Scorecard */}
              {pendingBundle && (
                <div className="rounded-lg border border-[#E0B04E] bg-[#141521] p-4 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#2E3245] pb-3">
                    <div>
                      <div className="text-[10px] font-mono-num uppercase tracking-wider text-[#E0B04E]">
                        Pending Sovereign Permission · {pendingBundle.proposal.clauseRef} · Risk: {pendingBundle.proposal.riskLevel}
                      </div>
                      <h4 className="font-display text-lg font-bold text-[#F5DBA0] mt-0.5">
                        {pendingBundle.proposal.proposalTitle}
                      </h4>
                      <p className="text-xs text-[#C6CEDA] mt-1">{pendingBundle.proposal.rationale}</p>
                    </div>
                    <div className="text-right font-mono-num text-xs shrink-0">
                      <div
                        className={`font-bold ${
                          pendingBundle.councilSummary.passed ? 'text-[#3EE8D2]' : 'text-[#F08E8E]'
                        }`}
                      >
                        Judges: {pendingBundle.councilSummary.approvals}/{pendingBundle.councilSummary.totalJudges}{' '}
                        {pendingBundle.councilSummary.passed ? 'PASSED' : 'FLAGGED'}
                      </div>
                      <div className="text-[11px] text-[#9EA8BC]">
                        Feasibility Avg: {pendingBundle.councilSummary.avgScore}/100
                      </div>
                      <div className="text-[10px] text-[#8E98AD]">
                        LLMs Active: {pendingBundle.drafter.configuredLlmCount}
                      </div>
                    </div>
                  </div>

                  {/* Multi-Agent Collaboration Notes */}
                  {pendingBundle.collaborationNotes.length > 0 && (
                    <div className="space-y-1">
                      <div className="text-[10px] font-mono-num uppercase tracking-wider text-[#9EA8BC]">
                        Multi-Agent Collaboration Log
                      </div>
                      {pendingBundle.collaborationNotes.map((note, idx) => (
                        <div key={idx} className="text-[11px] text-[#C8D0DF] pl-2.5 border-l border-[#3EE8D2]/60">
                          {note}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Concrete Patch Diff Preview */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
                    {pendingBundle.proposal.newAgent && (
                      <div className="rounded bg-[#10131E] border border-[#2C4B4F] p-3 space-y-1">
                        <div className="text-[10px] font-mono-num uppercase text-[#3EE8D2]">+ New Autonomous AI Agent</div>
                        <div className="font-display font-bold text-[#F5DBA0]">
                          {pendingBundle.proposal.newAgent.name} ({pendingBundle.proposal.newAgent.designation})
                        </div>
                        <div className="text-[11px] text-[#B8C2D4]">
                          {pendingBundle.proposal.newAgent.officeTitle} · {pendingBundle.proposal.newAgent.location}
                        </div>
                        <div className="text-[11px] text-[#8E98AD]">
                          Mission: {pendingBundle.proposal.newAgent.missionTitle}
                        </div>
                      </div>
                    )}

                    {pendingBundle.proposal.newFeature && (
                      <div className="rounded bg-[#10131E] border border-[#5B492A] p-3 space-y-1">
                        <div className="text-[10px] font-mono-num uppercase text-[#E0B04E]">+ New Playable Feature Decree</div>
                        <div className="font-display font-bold text-[#F5DBA0]">
                          {pendingBundle.proposal.newFeature.title}
                        </div>
                        <div className="text-[11px] text-[#B8C2D4]">
                          {pendingBundle.proposal.newFeature.description}
                        </div>
                        <div className="text-[10px] font-mono-num text-[#3EE8D2]">
                          Button: "{pendingBundle.proposal.newFeature.actionLabel}" · Cost: {pendingBundle.proposal.newFeature.dinariiCost} DA
                        </div>
                      </div>
                    )}

                    {pendingBundle.proposal.newMarketItem && (
                      <div className="rounded bg-[#10131E] border border-[#3B3348] p-3 space-y-1">
                        <div className="text-[10px] font-mono-num uppercase text-[#C792E8]">+ New Bazaar Relic</div>
                        <div className="font-display font-bold text-[#F5DBA0]">
                          {pendingBundle.proposal.newMarketItem.name} ({pendingBundle.proposal.newMarketItem.slot})
                        </div>
                        <div className="text-[11px] text-[#B8C2D4]">
                          ATK +{pendingBundle.proposal.newMarketItem.attackBonus} · ARM +{pendingBundle.proposal.newMarketItem.armorBonus} · HP +{pendingBundle.proposal.newMarketItem.hpBonus}
                        </div>
                      </div>
                    )}

                    {pendingBundle.proposal.newCulturae && (
                      <div className="rounded bg-[#10131E] border border-[#34394E] p-3 space-y-1">
                        <div className="text-[10px] font-mono-num uppercase text-[#A8B4CA]">+ Living Culturae Entry</div>
                        <div className="font-display font-bold text-[#F5DBA0]">
                          {pendingBundle.proposal.newCulturae.title}
                        </div>
                        <div className="text-[11px] text-[#B8C2D4]">
                          {pendingBundle.proposal.newCulturae.summary}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* 3-Seat Council of Judges Feasibility & Testing Review */}
                  <div className="space-y-2">
                    <div className="text-[10px] font-mono-num uppercase tracking-wider text-[#E0B04E]">
                      Council of Judges — Feasibility, Testing & Balance Deliberation
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                      {pendingBundle.judges.map((j, idx) => (
                        <div key={idx} className="rounded bg-[#0E1019] border border-[#2B3044] p-2.5 space-y-1.5">
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-display text-[11px] font-bold text-[#F5DBA0]">{j.seat}</span>
                            <span
                              className={`font-mono-num text-[10px] font-bold ${
                                j.verdict === 'APPROVE'
                                  ? 'text-[#3EE8D2]'
                                  : j.verdict === 'VETO'
                                    ? 'text-[#F08E8E]'
                                    : 'text-[#E0B04E]'
                              }`}
                            >
                              {j.verdict} ({j.score})
                            </span>
                          </div>
                          <div className="text-[10px] font-mono-num text-[#7E89A0] truncate">
                            The Council of Judges
                          </div>
                          <p className="text-[11px] text-[#C7CEDD] leading-snug">{j.rationale}</p>
                          <ul className="text-[10px] text-[#8FA2B8] space-y-0.5 list-disc list-inside">
                            {j.testChecks.map((tc, tIdx) => (
                              <li key={tIdx}>{tc}</li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Explicit Sovereign Permission Controls */}
                  <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-[#2E3245]">
                    <button
                      type="button"
                      onClick={() => {
                        setPendingBundle(null);
                        setArchitectStatus('Proposal rejected by Sovereign decree. No game state was altered.');
                      }}
                      className="px-4 py-2 rounded border border-[#6E2F37] bg-[#241317] hover:bg-[#33191F] text-xs font-display uppercase tracking-wider text-[#F2A0A0]"
                    >
                      Reject Proposal
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const res = onApplyArchitectProposal(pendingBundle.proposal);
                        setPendingBundle(null);
                        setArchitectStatus(res.summary);
                      }}
                      className="px-5 py-2 rounded bg-[#3EE8D2] hover:bg-[#6AF3E1] text-[#080B10] font-display font-bold text-xs uppercase tracking-wider"
                    >
                      Grant Permission & Apply Rewrite
                    </button>
                  </div>
                </div>
              )}
            </section>

            {/* Installed Playable Features Added by the Architect */}
            <section className="gothic-panel rounded-md p-5 space-y-3">
              <div className="flex items-center justify-between border-b border-[#2E3245] pb-2">
                <h3 className="font-display text-sm uppercase tracking-wider text-[#F5DBA0]">
                  Installed Autonomous Features & Decrees ({installedFeatures.length})
                </h3>
                <span className="text-[11px] font-mono-num text-[#8E98AD]">Usable once per Global Cycle</span>
              </div>
              {installedFeatures.length === 0 ? (
                <p className="text-xs text-[#9EA8BC]">
                  No autonomous features installed yet. Petition the Architect above with{' '}
                  <strong>Propose Game Evolution</strong>; the Council of Judges will draft a decree
                  for your assent.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {installedFeatures.map((feat) => {
                    const usedThisCycle = feat.lastUsedCycle === campaign.cycle;
                    return (
                      <div key={feat.id} className="gothic-surface p-3.5 rounded border border-[#343A4E] flex flex-col justify-between gap-2.5">
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-display text-sm font-bold text-[#F5DBA0]">{feat.title}</span>
                            <span className="font-mono-num text-[10px] text-[#3EE8D2]">{feat.clauseRef}</span>
                          </div>
                          <p className="text-xs text-[#C6CEDA] mt-1">{feat.description}</p>
                        </div>
                        <div className="flex items-center gap-2 pt-2 border-t border-[#262B3C]">
                          <button
                            type="button"
                            disabled={usedThisCycle}
                            onClick={() => {
                              const res = onTriggerInstalledFeature(feat.id);
                              setArchitectStatus(res.message);
                            }}
                            className="flex-1 py-1.5 px-2.5 rounded bg-[#E0B04E] hover:bg-[#EEBF62] disabled:opacity-45 text-[#090B10] font-display font-bold text-[11px] uppercase tracking-wider"
                          >
                            {usedThisCycle ? 'Used This Cycle' : `${feat.actionLabel} (${feat.dinariiCost} DA)`}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onUninstallInstalledFeature(feat.id);
                              setArchitectStatus(`Uninstalled feature "${feat.title}".`);
                            }}
                            className="py-1.5 px-2.5 rounded border border-[#5E2A33] bg-[#211419] text-[#E68A8A] text-[10px] font-mono-num uppercase"
                          >
                            Revert
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>

          {/* Right 5 Columns: Dynamic Bug-Fixing State Auditor + Applied History */}
          <div className="xl:col-span-5 space-y-4">
            <section className="gothic-panel rounded-md p-5 space-y-3">
              <div className="flex items-center justify-between border-b border-[#2E3245] pb-2.5">
                <div>
                  <div className="text-[10px] font-mono-num uppercase tracking-wider text-[#3EE8D2]">
                    Dynamic Bug-Fixing & Self-Healing Engine
                  </div>
                  <h3 className="font-display text-base font-bold text-[#F5DBA0]">
                    Live State Integrity Auditor
                  </h3>
                </div>
                <span
                  className={`font-mono-num text-xs font-bold ${
                    anomalies.length === 0 ? 'text-[#3EE8D2]' : 'text-[#F08E8E]'
                  }`}
                >
                  {anomalies.length === 0 ? 'HEALTHY' : `${anomalies.length} ISSUE(S)`}
                </span>
              </div>

              {anomalies.length === 0 ? (
                <p className="text-xs text-[#A8B4CA] leading-relaxed">
                  All campaign invariants verified: Treasury, Dominance, Ethical Spectrum, Dynasty references, Pet bindings, Vetting state, and all geopolitical theaters are cleanly bounded.
                </p>
              ) : (
                <div className="space-y-2">
                  {anomalies.map((a) => (
                    <div key={a.id} className="rounded bg-[#261418] border border-[#7A303B] p-2.5 text-xs space-y-0.5">
                      <div className="font-mono-num text-[10px] uppercase text-[#F08E8E]">
                        {a.severity} · {a.field}
                      </div>
                      <div className="text-[#F2D9D9]">{a.description}</div>
                      <div className="text-[11px] text-[#7CE0C9]">Planned Fix: {a.fixSummary}</div>
                    </div>
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  const res = onRepairStateAnomalies();
                  setArchitectStatus(res.report);
                }}
                className="w-full py-2 rounded border border-[#3EE8D2]/70 bg-[#122629] hover:border-[#3EE8D2] text-[#8CF5E7] font-display font-semibold text-xs uppercase tracking-wider"
              >
                {anomalies.length > 0
                  ? `Grant Permission & Auto-Fix ${anomalies.length} Anomaly(ies)`
                  : 'Run Full Integrity Verification'}
              </button>
            </section>

            <section className="gothic-panel rounded-md p-5 space-y-3">
              <h3 className="font-display text-sm uppercase tracking-wider text-[#E0B04E] border-b border-[#2E3245] pb-2">
                Ratified Evolution History ({(campaign.architectHistory ?? []).length})
              </h3>
              {(campaign.architectHistory ?? []).length === 0 ? (
                <p className="text-xs text-[#8E98AD]">
                  Every user-approved world rewrite and bug fix will be logged here with cycle timestamps.
                </p>
              ) : (
                <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
                  {(campaign.architectHistory ?? []).map((h) => (
                    <div key={h.id} className="gothic-surface p-3 rounded space-y-0.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display font-bold text-[#F5DBA0]">{h.title}</span>
                        <span className="font-mono-num text-[10px] text-[#3EE8D2]">Cycle {h.appliedCycle}</span>
                      </div>
                      <p className="text-[11px] text-[#B8C2D4]">{h.summary}</p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      {/* SECTION 3: HISTORICAL ANALYSIS OF PLAYER CHOICES */}
      {section === 'analysis' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <div className="xl:col-span-7 space-y-5">
            <section className="gothic-panel rounded-md p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#3B322B] pb-3">
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-[#A39887]">
                    Projected Epoch of the Imperium
                  </div>
                  <h3 className={`font-display text-lg font-bold mt-0.5 ${historicalAnalysis.trajectoryTone}`}>
                    {historicalAnalysis.projectedEra}
                  </h3>
                </div>
                <div className="text-right font-mono-num text-xs">
                  <div className="text-[#A39887]">Current Office</div>
                  <div className="text-[#F5DBA0] font-semibold">{office.title}</div>
                </div>
              </div>

              <div className="space-y-3 text-sm leading-relaxed text-[#DDD4C2]">
                <div className="gothic-surface p-3.5 rounded space-y-1">
                  <div className="font-display text-xs uppercase tracking-wider text-[#D4A44A]">
                    I. Martial & Territorial Imprint
                  </div>
                  <p className="text-xs leading-relaxed text-[#D4CBB8]">{historicalAnalysis.martialSummary}</p>
                </div>
                <div className="gothic-surface p-3.5 rounded space-y-1">
                  <div className="font-display text-xs uppercase tracking-wider text-[#7CE0C9]">
                    II. Jurisprudential & Political Influence
                  </div>
                  <p className="text-xs leading-relaxed text-[#D4CBB8]">{historicalAnalysis.politicalSummary}</p>
                </div>
                <div className="gothic-surface p-3.5 rounded space-y-1">
                  <div className="font-display text-xs uppercase tracking-wider text-[#C792E8]">
                    III. Ethical & Cultural Legacy (Anima Imperii)
                  </div>
                  <p className="text-xs leading-relaxed text-[#D4CBB8]">{historicalAnalysis.ethicalSummary}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-[#3B322B] text-xs font-mono-num">
                <div className="gothic-surface p-3 rounded">
                  <div className="text-[#A39887]">Iron Tyranny</div>
                  <div className="text-base font-semibold text-[#F5DBA0] mt-0.5">{campaign.alignment.tyranny}</div>
                </div>
                <div className="gothic-surface p-3 rounded">
                  <div className="text-[#A39887]">Shadow Intrigue</div>
                  <div className="text-base font-semibold text-[#C792E8] mt-0.5">{campaign.alignment.shadow}</div>
                </div>
                <div className="gothic-surface p-3 rounded">
                  <div className="text-[#A39887]">AI Symbiosis</div>
                  <div className="text-base font-semibold text-[#7CE0C9] mt-0.5">{campaign.alignment.symbiosis}</div>
                </div>
                <div className="gothic-surface p-3 rounded">
                  <div className="text-[#A39887]">Ethical Debt</div>
                  <div className="text-base font-semibold text-[#F08E8E] mt-0.5">{campaign.alignment.ethicalDebt}/24</div>
                </div>
              </div>
              {/* Wave 83 — the Codex reads the same live city temper as the 3D HUD
                  (trust · fear · resentment), not Tyranny alone (PK-07). */}
              <p data-testid="codex-city-mood" className="text-xs font-mono-num leading-relaxed text-[#A39887]">
                {cityMoodLine(campaign)}
              </p>
              {/* Wave 85 — the sheet still names the traits chosen at creation
                  (Ascetic Jurist, Ruthless Machiavellian, …) with their calling
                  (PK-06). Unknown legacy ids simply render nothing. */}
              {characterTraitsFor(campaign).length > 0 && (
                <div data-testid="codex-traits" className="space-y-1 border-t border-[#3B322B] pt-2">
                  {characterTraitsFor(campaign).map((trait) => (
                    <p key={trait.id} data-testid={`codex-trait-${trait.id}`} title={trait.summary} className="text-xs leading-relaxed">
                      <span className="font-semibold text-[#D8B06A]">{trait.name}</span>
                      <span className="text-[#A39887]"> · {trait.tagline}</span>
                    </p>
                  ))}
                </div>
              )}
              {/* Wave 94 (W2-PK-91-01) — the ascetic record stays readable whenever
                  any observance was ever kept, including after the streak lapses
                  (streak 0). The title line still appears only while the live
                  streak holds the "Ascetic" label. */}
              {asceticVow.total > 0 && (
                <div
                  data-testid="codex-ascetic-record"
                  className="text-xs leading-relaxed border-t border-[#3B322B] pt-2 space-y-1"
                >
                  {asceticTitle(campaign) && (
                    <p data-testid="codex-ascetic-title">
                      <span className="font-semibold text-[#D8B06A]">{asceticTitle(campaign)}</span>
                      <span className="text-[#A39887]">
                        {' '}· {asceticStreak(campaign)}-cycle observance streak · Auctoritas {asceticAuctoritas(campaign)}/100
                      </span>
                    </p>
                  )}
                  <p className="text-[#A39887]">
                    Observances kept: {asceticVow.total} · live streak: {asceticStreak(campaign)}
                    {asceticVow.streak === 0 ? ' (lapsed — the record remains)' : ''}
                    {asceticBenediction(campaign) ? ' · Benediction tier' : ''}
                  </p>
                </div>
              )}
            </section>

            <section className="gothic-panel rounded-md p-5 space-y-3">
              <div className="flex items-center justify-between border-b border-[#3B322B] pb-2">
                <h3 className="font-display text-sm uppercase tracking-wider text-[#F5DBA0]">
                  Your Deeds Inscribed in Living Culturae ({playerDeeds.length})
                </h3>
                <span className="text-xs font-mono-num text-[#A39887]">Cycle {campaign.cycle}</span>
              </div>
              {playerDeeds.length === 0 ? (
                <p className="text-xs text-[#A39887] italic">
                  Complete your Vetting Trial, draft imperial laws, win sieges, or pull forum schemes to carve your deeds into the Imperium’s living Culturae.
                </p>
              ) : (
                <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-1">
                  {playerDeeds.map((deed) => (
                    <div key={deed.id} className="gothic-surface p-3.5 rounded space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-sm font-bold text-[#F5DBA0]">{deed.title}</span>
                        <span className="font-mono-num text-[11px] text-[#C89B54]">
                          Cycle {deed.cycleRecorded} · {deed.clauseRef}
                        </span>
                      </div>
                      <p className="text-xs text-[#D4CBB8] leading-relaxed">{deed.summary}</p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          <div className="xl:col-span-5 space-y-5">
            <CitadelScene3D campaign={campaign} />

            <section className="gothic-panel rounded-md p-5 space-y-3">
              <h3 className="font-display text-sm uppercase tracking-wider text-[#C89B54]">
                Imperial Ledger Metrics
              </h3>
              <div className="grid grid-cols-2 gap-2.5 text-xs font-mono-num">
                <div className="gothic-surface p-3 rounded flex items-center justify-between">
                  <span className="text-[#A39887]">Survival Index</span>
                  <strong className="text-[#7CE0C9]">{survivalScore}%</strong>
                </div>
                <div className="gothic-surface p-3 rounded flex items-center justify-between">
                  <span className="text-[#A39887]">Dominance</span>
                  <strong className="text-[#F5DBA0]">{campaign.dominance}%</strong>
                </div>
                <div className="gothic-surface p-3 rounded flex items-center justify-between">
                  <span className="text-[#A39887]">Subjugated</span>
                  <strong className="text-[#D4A44A]">{subjugatedNations.length}/{campaign.nations.length}</strong>
                </div>
                <div className="gothic-surface p-3 rounded flex items-center justify-between">
                  <span className="text-[#A39887]">Allied Pacts</span>
                  <strong className="text-[#7CE0C9]">{alliedNations.length}/{campaign.nations.length}</strong>
                </div>
                <div className="gothic-surface p-3 rounded flex items-center justify-between">
                  <span className="text-[#A39887]">Autonomous Ops</span>
                  <strong className="text-[#EAE1D0]">{campaign.stats.autonomousMissionsCompleted}</strong>
                </div>
                <div className="gothic-surface p-3 rounded flex items-center justify-between">
                  <span className="text-[#A39887]">AMS Treasury</span>
                  <strong className="text-[#D4A44A]">{campaign.amsTreasury} DA</strong>
                </div>
              </div>
            </section>
          </div>
        </div>
      )}

      {/* SECTION 4: MAJOR WORLD EVENTS TIMELINE */}
      {section === 'events' && (
        <section className="gothic-panel rounded-md p-5 space-y-4">
          <div className="border-b border-[#3B322B] pb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base text-[#F5DBA0]">
                Chronicle of Major World Events
              </h3>
              <p className="text-xs text-[#A39887]">
                Live geopolitical news shocks, Council decrees, Polity missions, and your decisive historical interventions.
              </p>
            </div>
            <span className="font-mono-num text-xs text-[#C89B54]">
              {worldEvents.length} Recorded Milestones
            </span>
          </div>

          <div className="space-y-3">
            {worldEvents.map((ev) => (
              <article key={ev.id} className="gothic-surface p-4 rounded border-l-2 border-[#D4A44A] space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-display font-bold text-[#F5DBA0]">{ev.headline}</span>
                  <span className="font-mono-num text-[11px] text-[#A39887]">
                    Cycle {ev.cycle} · {ev.tag}
                    {ev.clauseRef ? ` · ${ev.clauseRef}` : ''}
                  </span>
                </div>
                <p className="text-xs text-[#D4CBB8] leading-relaxed">{ev.detail}</p>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* SECTION 5: LIVING CULTURAE ARCHIVE + 3D CITADEL + LYRIA MUSIC HALL */}
      {section === 'lore' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            <div className="xl:col-span-5 gothic-panel rounded-md p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#3B322B] pb-3">
                <h3 className="font-display text-sm uppercase tracking-wider text-[#F5DBA0]">
                  Discovered Culturae Lore
                </h3>
                <select
                  aria-label="Filter lore category"
                  value={loreCategory}
                  onChange={(e) => setLoreCategory(e.target.value as 'ALL' | CulturaeEntry['category'])}
                  className="px-2.5 py-1 bg-[#0F0D12] border border-[#4A3E33] rounded text-xs text-[#EAE1D0]"
                >
                  <option value="ALL">All Archives</option>
                  <option value="Player Deed">Player Deeds</option>
                  <option value="Foundational Myth">Foundational Myths</option>
                  <option value="Doctrinal Lore">Doctrinal Lore</option>
                  <option value="Nota Satirica">Nota Satirica</option>
                  <option value="Exemplum Infamiae">Exemplum Infamiae</option>
                </select>
              </div>

              <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
                {filteredLore.map((entry) => {
                  const active = activeLore?.id === entry.id;
                  return (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={() => {
                        setSelectedLoreId(entry.id);
                        setScholarAnswer(null);
                        setScholarError(null);
                      }}
                      className={`w-full text-left p-3.5 rounded border transition-colors ${
                        active
                          ? 'bg-[#261F18] border-[#D4A44A]'
                          : 'bg-[#121015] border-[#342C26] hover:border-[#6B573C]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-sm font-bold text-[#F5DBA0]">{entry.title}</span>
                        <span className="font-mono-num text-[10px] text-[#C89B54] shrink-0">
                          {entry.clauseRef}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#A39887] mt-0.5">
                        {entry.category} · {entry.encounteredIn}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="xl:col-span-7 space-y-5">
              {activeLore && (
                <article className="gothic-panel rounded-md p-5 space-y-3">
                  <div className="border-b border-[#3B322B] pb-3">
                    <div className="text-[11px] font-mono-num text-[#C89B54]">
                      {activeLore.latinSubtitle} · Encountered in {activeLore.encounteredIn} (Cycle {activeLore.cycleRecorded})
                    </div>
                    <h3 className="font-display text-xl text-[#F5DBA0] mt-1">{activeLore.title}</h3>
                  </div>
                  <p className="text-sm text-[#EAE1D0] leading-relaxed">{activeLore.summary}</p>
                  <div className="gothic-surface p-4 rounded text-xs text-[#D4CBB8] leading-relaxed">
                    {activeLore.fullLoreExplanation}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      disabled={scholarLoading}
                      onClick={() =>
                        handleAskLoreScholar(
                          `Explain the deeper historical and doctrinal significance of "${activeLore.title}" (${activeLore.clauseRef})`
                        )
                      }
                      className="px-4 py-2 bg-[#162825] text-[#7CE0C9] border border-[#3DA68F] font-display text-xs uppercase tracking-wider rounded hover:bg-[#1D3530] disabled:opacity-50 transition-colors"
                    >
                      {scholarLoading ? 'Consulting Archivist...' : 'Request Archivist Commentary'}
                    </button>
                  </div>
                </article>
              )}

              <section className="gothic-panel rounded-md p-5 space-y-3">
                <h3 className="font-display text-sm uppercase tracking-wider text-[#7CE0C9]">
                  Inquire of the Concilium Culturae Archivist
                </h3>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={loreQuery}
                    onChange={(e) => setLoreQuery(e.target.value)}
                    placeholder="e.g. Explain §9999.9999 Vetting, AMS 5% semantic tax, or Anima Imperii..."
                    className="flex-1 min-w-0 px-3 py-2 bg-[#0F0D12] border border-[#4A3E33] rounded text-xs text-[#EAE1D0] focus:outline-none focus:border-[#3DA68F]"
                  />
                  <button
                    type="button"
                    disabled={scholarLoading || !loreQuery.trim()}
                    onClick={() => handleAskLoreScholar()}
                    className="px-4 py-2 bg-[#D4A44A] text-[#0D0B0E] font-display font-bold text-xs uppercase tracking-wider rounded hover:bg-[#E4B860] disabled:opacity-45 whitespace-nowrap shrink-0"
                  >
                    Explain Lore
                  </button>
                </div>
                {scholarError && (
                  <div role="alert" className="text-xs text-[#F08E8E] bg-[#261417] border border-[#732B2B] rounded p-3">
                    {scholarError}
                  </div>
                )}
                {scholarAnswer && (
                  <div className="gothic-surface p-4 rounded border-l-2 border-[#3DA68F] text-xs text-[#EAE1D0] leading-relaxed whitespace-pre-line">
                    {scholarAnswer}
                  </div>
                )}
              </section>
            </div>
          </div>

          {/* 3D Citadel + Imperial Conservatory */}
          <CitadelScene3D campaign={campaign} />

          <section className="gothic-panel rounded-md p-5 space-y-3">
            <h3 className="font-display text-base text-[#F5DBA0] border-b border-[#3B322B] pb-3">
              Adaptive Imperial Score
            </h3>
            <p className="text-xs text-[#C6BAA6] leading-relaxed">
              The procedural score follows the current theater automatically. Use the sound control or
              <kbd className="px-1.5 py-0.5 mx-1 rounded border border-[#4A3C2C] bg-[#17131C]">M</kbd>
              to mute or restore music and effects; there is no separate music player to manage.
            </p>
          </section>
        </div>
      )}
    </div>
  );
};
