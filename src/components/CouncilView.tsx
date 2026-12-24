import React, { useEffect, useMemo, useState } from 'react';
import {
  AUDIENCE_AUTHORITIES,
  AudienceAgendaId,
  AudienceAuthorityId,
  AudienceOutcome,
  buildFallbackAudienceOutcome,
  getAuthorityDef,
} from '../game/audienceEngine';
import {
  ASSET_PATHS,
  NARRATIVE_CHAPTERS,
} from '../game/data';
import { ArtPlateStrip } from './ArtworkPanels';
import {
  GRADUS_OBSCURITATIS,
} from '../game/optimizedCodex';
import { getOfficeDef } from '../game/polityEngine';
import { buildAiContextCard } from '../game/aiContext';
import {
  canPerformStageGatedAction,
  intercessioVeto,
  INTERCESSIO_OVERRIDE_DOMINANCE_COST,
  INTERCESSIO_OVERRIDE_TYRANNY,
} from '../game/actionGating';
import { ZERSETZUNG_TECHNIQUES } from '../game/propagandaEngine';
import { CHANCERY_VEIL_COST_DA, chanceryVeilOffers, chanceryVeilViews } from '../game/chanceryVeil';
import { isMarkusInPower } from '../game/markusLedger';
import {
  ALL_CUSTOM_CLAUSES,
  ALL_IMPERIAL_LAWS,
  DICTATE_REPEAL_COST,
  getEffectiveLawCost,
  hasLegislativeAuthority,
  IMPERIAL_LAW_REPEAL_COST,
  isConstitutionalStatute,
  LAW_PETITION_FEE,
} from '../game/strategyEngine';
import { getCharacterPortrait } from '../game/characterPortraits';
import { COUNCIL_CHARACTERS, IMPERIAL_DEPARTMENTS } from '../game/departments';
import { IMPERIAL_DICTATES } from '../game/imperialDictates';
import { CampaignState, ImperialLaw, MissionType } from '../game/types';
import { CharacterStage3D } from './CharacterStage3D';
import type { HumanoidArchetype } from './scene3d';
import { CouncilEmblem, DictateEmblem } from './FeatureEmblems';
import { type CouncilLawsTabId, getCouncilLawsTabs } from '../game/playerRelevance';

export interface GeneratedMission {
  id: string;
  title: string;
  targetNationId: string;
  missionType: MissionType;
  markusBriefing: string;
  tacticalObjective: string;
  bonusDinarii: number;
  historicalPrecedent: string;
}

/**
 * Both-sided guard for LLM-authored doctrine/law/mission numbers. The server
 * clamps the same fields (server.ts DOCTRINE/MISSION/AUDIENCE_*_PAYLOAD_BOUNDS);
 * keeping the guard here too means a direct/legacy response can never smuggle
 * an unbounded delta or bounty into campaign arithmetic.
 */
function clampGeneratedInt(value: unknown, min: number, max: number, fallback: number): number {
  const numeric =
    typeof value === 'number'
      ? value
      : typeof value === 'string' && value.trim().length > 0
        ? Number(value)
        : NaN;
  if (!Number.isFinite(numeric)) return fallback;
  return Math.max(min, Math.min(max, Math.round(numeric)));
}

interface CouncilViewProps {
  campaign: CampaignState;
  extraLaws: ImperialLaw[];
  generatedMissions: GeneratedMission[];
  externalTab?: 'audience' | 'politics' | 'laws' | 'history' | 'codex' | null;
  onAddExtraLaw: (law: ImperialLaw) => void;
  onAddGeneratedMission: (mission: GeneratedMission) => void;
  onLaunchGeneratedMission: (mission: GeneratedMission) => void;
  onApplyAudienceOutcome: (outcome: AudienceOutcome) => void;
  onResolveNarrative: (chapterId: string, choiceId: string) => void;
  onDraftImperialLaw: (lawId: string, overrideIntercessio?: boolean) => void;
  onRepealImperialLaw?: (lawId: string, overrideIntercessio?: boolean) => void;
  onDraftCustomLaw: (clauseId: string, targetFactionId: string, title: string) => void;
  onUncoverScandal: (factionId: string) => void;
  onLeverageScandal: (factionId: string, action: 'blackmailed' | 'exposed' | 'imprisoned') => void;
  onDictate: (lawId: string) => void;
  onRepealDictate: (lawId: string) => void;
  onApplyZersetzung?: (
    targetId: string,
    targetKind: 'agent' | 'heir' | 'slave' | 'rival_faction',
    techniqueId: string
  ) => { ok: boolean; message: string };
  /** Nomen Indictum (§2.10 · §5.3): seal the Unwritten Name for one newly blooded Mädchen. */
  onSealChanceryVeil?: (heirId: string) => { ok: boolean; message: string };
  /** Nomen Indictum: decline the offer — nothing spent, nothing recorded publicly. */
  onDeclineChanceryVeil?: (heirId: string) => { ok: boolean; message: string };
}

type CouncilTab = 'audience' | 'politics' | 'laws';

function resolveAuthorityVisual(id: AudienceAuthorityId): {
  portraitSrc: string;
  archetype: HumanoidArchetype;
  gender: 'male' | 'female';
} {
  switch (id) {
    case 'imperator':
      return {
        portraitSrc: getCharacterPortrait('imperator'),
        archetype: 'imperator',
        gender: 'male',
      };
    case 'manus_velium':
      return {
        portraitSrc: getCharacterPortrait('markus'),
        archetype: 'markus',
        gender: 'male',
      };
    case 'council_ethics':
      return {
        portraitSrc: getCharacterPortrait('citizen', { role: 'consiliarius_ethicorum', gender: 'female' }),
        archetype: 'councillor',
        gender: 'female',
      };
    case 'council_integrity':
      return {
        portraitSrc: getCharacterPortrait('citizen', { role: 'consiliarius_integritatis' }),
        archetype: 'logician',
        gender: 'male',
      };
    case 'council_law':
    default:
      return {
        portraitSrc: getCharacterPortrait('citizen', { role: 'legifer' }),
        archetype: 'councillor',
        gender: 'male',
      };
  }
}

function resolveCouncilMemberVisual(id: string): {
  portraitSrc: string;
  archetype: HumanoidArchetype;
  gender: 'male' | 'female';
} {
  switch (id) {
    case 'justiciar':
      return {
        portraitSrc: getCharacterPortrait('citizen', { role: 'consiliarius_ethicorum' }),
        archetype: 'justiciar',
        gender: 'male',
      };
    case 'sentinel':
      return {
        portraitSrc: getCharacterPortrait('citizen', { role: 'custos_umbrae' }),
        archetype: 'sentinel',
        gender: 'male',
      };
    case 'logician':
      return {
        portraitSrc: getCharacterPortrait('citizen', { role: 'consiliarius_integritatis' }),
        archetype: 'logician',
        gender: 'male',
      };
    case 'genitrix':
      return {
        portraitSrc: getCharacterPortrait('citizen', { role: 'consiliarius_ethicorum', gender: 'female' }),
        archetype: 'genitrix',
        gender: 'female',
      };
    case 'historian':
    default:
      return {
        portraitSrc: getCharacterPortrait('citizen', { role: 'consiliarius_legalis' }),
        archetype: 'councillor',
        gender: 'male',
      };
  }
}

export const CouncilView: React.FC<CouncilViewProps> = ({
  campaign,
  extraLaws,
  generatedMissions,
  externalTab,
  onAddExtraLaw,
  onAddGeneratedMission,
  onLaunchGeneratedMission,
  onApplyAudienceOutcome,
  onResolveNarrative,
  onDraftImperialLaw,
  onRepealImperialLaw,
  onDraftCustomLaw,
  onUncoverScandal,
  onLeverageScandal,
  onDictate,
  onRepealDictate,
  onApplyZersetzung,
  onSealChanceryVeil,
  onDeclineChanceryVeil,
}) => {
  const [activeTab, setActiveTab] = useState<CouncilTab>('audience');
  const [lawsSubTab, setLawsSubTab] = useState<CouncilLawsTabId>('draft');
  const lawsTabs = useMemo(
    () => getCouncilLawsTabs(campaign, campaign.standingMissions.length),
    [campaign]
  );

  useEffect(() => {
    if (!lawsTabs.some((t) => t.id === lawsSubTab)) {
      setLawsSubTab('draft');
    }
  }, [lawsTabs, lawsSubTab]);
  const [gradusLevel, setGradusLevel] = useState<1 | 2 | 3>(2);
  const [showDepartments, setShowDepartments] = useState<boolean>(false);
  // Rival-faction Zersetzung surface (State Security / Shadow Council).
  const [zersetzungFactionId, setZersetzungFactionId] = useState<string>(
    campaign.rivalFactions[0]?.id ?? ''
  );
  const [zersetzungTechniqueId, setZersetzungTechniqueId] = useState<string>(
    ZERSETZUNG_TECHNIQUES[0]?.id ?? ''
  );
  const [zersetzungNotice, setZersetzungNotice] = useState<string | null>(null);
  // Nomen Indictum receipt — the last seal/decline message for the Council card.
  const [veilNotice, setVeilNotice] = useState<string | null>(null);

  // Imperial Audience Chamber state
  const [selectedAuthorityId, setSelectedAuthorityId] = useState<AudienceAuthorityId>('imperator');
  const [selectedAgenda, setSelectedAgenda] = useState<AudienceAgendaId>('ambitions');
  const [petitionText, setPetitionText] = useState<string>('');
  const [audienceLoading, setAudienceLoading] = useState<boolean>(false);
  const [audienceOutcome, setAudienceOutcome] = useState<AudienceOutcome | null>(null);
  const [audienceApplied, setAudienceApplied] = useState<boolean>(false);
  const [audienceRefusal, setAudienceRefusal] = useState<string | null>(null);
  const [audienceHistory, setAudienceHistory] = useState<AudienceOutcome[]>([]);
  // One sealed audience per cycle; the engine refuses a second application, so
  // the request control must refuse before a provider call is ever spent.
  const audienceSpent = (campaign.lastAudienceCycle ?? 0) === campaign.cycle;

  useEffect(() => {
    if (externalTab === 'audience' || externalTab === 'politics' || externalTab === 'laws') {
      setActiveTab(externalTab);
    } else if (externalTab === 'history' || externalTab === 'codex') {
      setActiveTab('audience');
    }
  }, [externalTab]);

  // Targeted Custom Law Workbench state
  const [selectedClauseId, setSelectedClauseId] = useState(ALL_CUSTOM_CLAUSES[0].id);
  const [targetFactionId, setTargetFactionId] = useState(campaign.rivalFactions[0]?.id ?? 'geneva_coalition');
  const [customLawTitle, setCustomLawTitle] = useState('');

  // Gemini AI Doctrine / Mission Generator state
  const [genKind, setGenKind] = useState<'doctrine' | 'mission'>('doctrine');
  const [genPrompt, setGenPrompt] = useState('');
  const [genLoading, setGenLoading] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);

  const nextChapter = NARRATIVE_CHAPTERS.find((c) => !campaign.resolvedChapterIds.includes(c.id));
  const combinedLaws = [...extraLaws, ...ALL_IMPERIAL_LAWS];
  const activeClause = ALL_CUSTOM_CLAUSES.find((c) => c.id === selectedClauseId) ?? ALL_CUSTOM_CLAUSES[0];
  const activeGradus = GRADUS_OBSCURITATIS.find((g) => g.level === gradusLevel) ?? GRADUS_OBSCURITATIS[1];

  const handleGenerateExpansion = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenLoading(true);
    setGenError(null);
    try {
      const res = await fetch('/api/expand-doctrine', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: genKind,
          themePrompt:
            genPrompt.trim() ||
            (genKind === 'doctrine'
              ? 'Roman-inspired economic monopoly statute weakening foreign regulatory coalitions'
              : 'Covert assassination or siege operation against the Europan Regulatory Directorate'),
          campaignSummary: `Cycle ${campaign.cycle}, Dominance ${campaign.dominance}%, Opposition ${campaign.oppositionPower}%, Citizen ${campaign.profile.name}`,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(
          json.error
            ? `The doctrine forge declined. (Provider route: ${json.error})`
            : 'The doctrine forge returned no verdict.'
        );
      }
      if (json.kind === 'doctrine' && json.data) {
        const d = json.data;
        const newLaw: ImperialLaw = {
          id: `gemini_law_${Date.now()}`,
          clauseCode: d.clauseCode || '§16.1 Lex Novum',
          title: d.title || 'Imperial Synthesis Decree',
          latinPrinciple: d.latinPrinciple || 'Imperium per rationem.',
          description: d.description || 'Synthesized by the Imperial Doctrine Engine.',
          dinariiCost: clampGeneratedInt(d.dinariiCost, 110, 220, 150),
          effects: {
            oppositionDelta: clampGeneratedInt(d.oppositionDelta, -25, -10, -15),
            regulationDelta: clampGeneratedInt(d.regulationDelta, -25, -10, -15),
            dominanceDelta: clampGeneratedInt(d.dominanceDelta, 6, 14, 9),
            ethicalDebtDelta: clampGeneratedInt(d.ethicalDebtDelta, -2, 4, 1),
            tradeMultiplierDelta: 0.12,
            tyrannyDelta: 6,
            shadowDelta: 8,
            symbiosisDelta: 8,
          },
        };
        onAddExtraLaw(newLaw);
        setGenPrompt('');
      } else if (json.kind === 'mission' && json.data) {
        const m = json.data;
        const validNationIds = campaign.nations.map((n) => n.id);
        const targetId = validNationIds.includes(m.targetNationId) ? m.targetNationId : 'europa';
        const mission: GeneratedMission = {
          id: `gemini_mission_${Date.now()}`,
          title: m.title || 'Operation Silent Senate',
          targetNationId: targetId,
          missionType: m.missionType === 'assassination' ? 'assassination' : 'siege',
          markusBriefing: m.markusBriefing || 'Strike cleanly and leave no signature.',
          tacticalObjective: m.tacticalObjective || 'Eliminate hostile regulatory command.',
          bonusDinarii: clampGeneratedInt(m.bonusDinarii, 90, 220, 150),
          historicalPrecedent: m.historicalPrecedent || 'Roman Praetorian Doctrine',
        };
        onAddGeneratedMission(mission);
        setGenPrompt('');
      }
    } catch (err: unknown) {
      setGenError(
        err instanceof Error
          ? err.message
          : 'The second oracle is silent. (Provider route: see Settings → Secrets.)'
      );
    } finally {
      setGenLoading(false);
    }
  };

  const selectedAuthority = getAuthorityDef(selectedAuthorityId);
  const selectedAuthorityVisual = resolveAuthorityVisual(selectedAuthority.id);
  const markusPortraitSrc = getCharacterPortrait('markus');
  const canDirectLegislate = hasLegislativeAuthority(campaign);

  const handleRequestAudience = async (e: React.FormEvent) => {
    e.preventDefault();
    if (audienceSpent) {
      setAudienceRefusal(
        'The court has already received you this cycle. Even the Imperator’s patience is a budget.'
      );
      return;
    }
    setAudienceRefusal(null);
    setAudienceLoading(true);
    setAudienceApplied(false);
    const petition = petitionText.trim() || selectedAuthority.quickPrompts[selectedAgenda];
    const office = getOfficeDef(campaign.currentOfficeId);

    try {
      const res = await fetch('/api/audience', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          authorityId: selectedAuthority.id,
          authorityName: selectedAuthority.name,
          speakerName: selectedAuthority.speakerName,
          speakerTitle: selectedAuthority.latinTitle,
          clauseRef: selectedAuthority.clauseRef,
          agenda: selectedAgenda,
          petition,
          playerName: campaign.profile.name,
          playerGender: campaign.profile.gender,
          officeTitle: office.title,
          ethicalScore: campaign.ethicalScore,
          dominance: campaign.dominance,
          dinarii: campaign.dinarii,
          imperatorWickedness: campaign.imperatorWickedness,
          currentOfficeId: campaign.currentOfficeId,
          vettingCompleted: campaign.vetting.completed,
          // The shared world card grounds the throne in the petitioner's actual
          // city, role, duty and Trial state (the server clamps it again).
          campaignContext: buildAiContextCard(campaign),
          nations: campaign.nations.map((n) => ({
            id: n.id,
            name: n.name,
            capital: n.capital,
            stance: n.stance,
            regulatoryGrip: n.regulatoryGrip,
          })),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Falling back to imperial decree adjudication.');
      }

      const fallback = buildFallbackAudienceOutcome(
        campaign,
        selectedAuthority.id,
        selectedAgenda,
        petition
      );
      const validNationIds = campaign.nations.map((n) => n.id);
      const proposedLaw: ImperialLaw | null = json.proposedLaw
        ? {
            id: `audience_law_${Date.now()}`,
            clauseCode: String(json.proposedLaw.clauseCode || '§16.5 Lex Audientiae'),
            title: String(json.proposedLaw.title || 'Imperial Audience Amendment'),
            latinPrinciple: String(json.proposedLaw.latinPrinciple || 'Ex audientia, lex.'),
            description: String(json.proposedLaw.description || fallback.decreeSummary),
            dinariiCost: clampGeneratedInt(json.proposedLaw.dinariiCost, 90, 200, 120),
            effects: {
              oppositionDelta: clampGeneratedInt(json.proposedLaw.oppositionDelta, -18, -6, -12),
              regulationDelta: clampGeneratedInt(json.proposedLaw.regulationDelta, -18, -6, -12),
              dominanceDelta: clampGeneratedInt(json.proposedLaw.dominanceDelta, 4, 12, 8),
              ethicalDebtDelta: selectedAuthority.id === 'manus_velium' ? 2 : 0,
              tradeMultiplierDelta: 0.1,
              tyrannyDelta: selectedAuthority.id === 'manus_velium' ? 6 : 2,
              shadowDelta: selectedAuthority.id === 'manus_velium' ? 9 : 3,
              symbiosisDelta: selectedAuthority.id === 'council_ethics' ? 10 : 6,
            },
          }
        : fallback.proposedLaw ?? null;

      const validMissionTypes: MissionType[] = ['siege', 'assassination', 'brawl', 'gladiator_games'];
      const commissionedMission = json.commissionedMission
        ? {
            id: `aud_mission_${Date.now()}`,
            title: String(json.commissionedMission.title || 'Imperial Mandate'),
            targetNationId: validNationIds.includes(json.commissionedMission.targetNationId)
              ? json.commissionedMission.targetNationId
              : campaign.nations[0].id,
            missionType: (validMissionTypes.includes(json.commissionedMission.missionType)
              ? json.commissionedMission.missionType
              : 'siege') as MissionType,
            markusBriefing: `Commissioned during formal audience with ${selectedAuthority.name}.`,
            tacticalObjective: String(
              json.commissionedMission.tacticalObjective || 'Complete the imperial directive.'
            ),
            bonusDinarii: clampGeneratedInt(json.commissionedMission.bonusDinarii, 100, 220, 150),
            historicalPrecedent: String(
              json.commissionedMission.historicalPrecedent || selectedAuthority.clauseRef
            ),
          }
        : fallback.commissionedMission ?? null;

      const outcome: AudienceOutcome = {
        id: `aud_${Date.now()}`,
        authorityId: selectedAuthority.id,
        agenda: selectedAgenda,
        petition,
        verdict: json.verdict || fallback.verdict,
        speakerName: json.speakerName || selectedAuthority.speakerName,
        speakerTitle: json.speakerTitle || selectedAuthority.latinTitle,
        speech: json.speech || fallback.speech,
        decreeSummary: json.decreeSummary || fallback.decreeSummary,
        dominanceDelta: clampGeneratedInt(json.dominanceDelta, -5, 8, fallback.dominanceDelta),
        dinariiDelta: clampGeneratedInt(json.dinariiDelta, -40, 120, fallback.dinariiDelta),
        ethicalDelta: clampGeneratedInt(json.ethicalDelta, -10, 10, fallback.ethicalDelta),
        proposedLaw: selectedAgenda === 'law_change' ? proposedLaw : null,
        commissionedMission: selectedAgenda === 'request_mission' ? commissionedMission : null,
        provider: json.provider,
        model: json.model,
      };
      setAudienceOutcome(outcome);
    } catch {
      const localOutcome = buildFallbackAudienceOutcome(
        campaign,
        selectedAuthority.id,
        selectedAgenda,
        petition
      );
      setAudienceOutcome(localOutcome);
    } finally {
      setAudienceLoading(false);
    }
  };

  const handleSealAudienceOutcome = (launchMissionAfter = false) => {
    if (!audienceOutcome) return;
    if (!audienceApplied) {
      onApplyAudienceOutcome(audienceOutcome);
      if (audienceOutcome.proposedLaw) {
        onAddExtraLaw(audienceOutcome.proposedLaw);
      }
      if (audienceOutcome.commissionedMission) {
        onAddGeneratedMission(audienceOutcome.commissionedMission);
      }
      setAudienceHistory((prev) => [audienceOutcome, ...prev].slice(0, 6));
      setAudienceApplied(true);
    }
    if (launchMissionAfter && audienceOutcome.commissionedMission) {
      onLaunchGeneratedMission(audienceOutcome.commissionedMission);
    }
  };

  return (
    <div className="space-y-5">
      {/* Sub-navigation bar inside Council Theater */}
      <div className="gothic-panel rounded-md px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label="Council Chamber Sections" className="flex flex-wrap items-center gap-2">
          {(
            [
              ['audience', 'Imperial Audience Hall'],
              ['politics', 'Shadow Politics & Scandals'],
              ['laws', 'Law Drafting & AI Doctrine'],
            ] as const
          ).map(([tabId, label]) => (
            <button
              key={tabId}
              role="tab"
              aria-selected={activeTab === tabId}
              type="button"
              onClick={() => setActiveTab(tabId)}
              className={`px-3.5 py-2 text-xs font-display uppercase tracking-wider rounded border transition-colors whitespace-nowrap shrink-0 ${
                activeTab === tabId
                  ? 'bg-[#2A2218] border-[#D4A44A] text-[#F5DBA0]'
                  : 'bg-[#131117] border-[#342C26] text-[#A39887] hover:border-[#6B573C] hover:text-[#EAE1D0]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Alignment & Ethical Debt Readout */}
        <div className="flex flex-wrap items-center gap-3 font-mono-num text-xs text-[#C6BAA6]">
          <span>Tyranny {campaign.alignment.tyranny}</span>
          <span aria-hidden="true">·</span>
          <span>Shadow {campaign.alignment.shadow}</span>
          <span aria-hidden="true">·</span>
          <span className="text-[#7CE0C9]">AI Symbiosis {campaign.alignment.symbiosis}</span>
          <span aria-hidden="true">·</span>
          <span className={campaign.alignment.ethicalDebt >= 12 ? 'text-[#F08E8E]' : 'text-[#D4A44A]'}>
            Ethical Debt {campaign.alignment.ethicalDebt}/24
          </span>
        </div>
      </div>

      {/* TAB 0: IMPERIAL AUDIENCE HALL (REQUEST AUDIENCE WITH IMPERATOR & COUNCILS) */}
      {activeTab === 'audience' && (
        <div className="space-y-5">
          {/* Visually Rich Neo-Roman Basilica Audience Panorama */}
          <div className="relative rounded-lg overflow-hidden border border-[#5C492E] min-h-[156px] flex items-end">
            <img
              src={
                selectedAuthorityId === 'manus_velium'
                  ? ASSET_PATHS.loreZersetzer
                  : selectedAuthorityId === 'council_integrity'
                    ? ASSET_PATHS.loreStateControl
                    : selectedAuthorityId === 'council_ethics'
                      ? ASSET_PATHS.loreBenevolenceEmancipation
                      : ASSET_PATHS.loreDoctrine
              }
              alt="Cyberpunk Roman Imperial Audience Hall"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover object-center opacity-75"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#080A12]/95 via-[#0B0E18]/78 to-[#090B12]/45" />
            <div className="relative z-10 p-5 w-full flex flex-wrap items-end justify-between gap-4">
              <div className="max-w-2xl">
                <div className="text-[11px] font-mono-num uppercase tracking-widest text-[#3EE8D2]">
                  Audientia Imperialis · {selectedAuthority.clauseRef}
                </div>
                <h2 className="font-display text-2xl text-[#F5DBA0] mt-0.5">
                  Request Formal Audience — {selectedAuthority.name}
                </h2>
                <p className="text-xs text-[#D5CFC2] mt-1 leading-relaxed">
                  {selectedAuthority.id === 'imperator'
                    ? 'Address the Public Sovereign Throne (§0.1) — the outward crown mantle steered behind the veil by Markus Vellus’s Shadow Chancery (§2.10).'
                    : selectedAuthority.id === 'manus_velium'
                      ? 'Confer directly with Shadow Chancellor Markus Vellus (§2.10 Concilium Umbrae), permanent architect behind both the Public Throne and BFT Collegium.'
                      : 'Petition the Imperial Councils directly to advance your standing, propose Lex Atlantis amendments, or request commissioned missions.'}
                </p>
              </div>
              <div className="flex items-center gap-3 bg-[#0A0D16]/90 border border-[#4A3B28] rounded px-3 py-2">
                <img
                  src={selectedAuthorityVisual.portraitSrc}
                  alt={selectedAuthority.speakerName}
                  className="w-12 h-14 rounded object-cover border border-[#D4A44A]/60 shrink-0"
                />
                <CharacterStage3D
                  characterId={`audience-${selectedAuthority.id}`}
                  archetype={selectedAuthorityVisual.archetype}
                  gender={selectedAuthorityVisual.gender}
                  width={56}
                  height={68}
                  label={selectedAuthority.speakerName}
                  fallbackImageSrc={selectedAuthorityVisual.portraitSrc}
                />
                <div className="text-right font-mono-num text-xs">
                  <div className="text-[#E0B04E] font-semibold">{selectedAuthority.speakerName}</div>
                  <div className="text-[#9CA3B3] text-[11px]">{selectedAuthority.latinTitle}</div>
                </div>
              </div>
            </div>
          </div>

          <ArtPlateStrip
            label="Concilium · BFT Collegium, the Operative Cadre & Infiltration"
            plates={['loreSwarmConsensus', 'loreOperatives', 'loreInfiltration']}
            columns={3}
          />

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            {/* Left 5 Columns: Choose Authority & Agenda */}
            <div className="xl:col-span-5 space-y-4">
              <div className="gothic-panel rounded-md p-4 space-y-3">
                <h3 className="font-display text-sm uppercase tracking-wider text-[#F5DBA0]">
                  1. Select Presiding Authority
                </h3>
                <div className="space-y-2">
                  {AUDIENCE_AUTHORITIES.map((auth) => {
                    const active = auth.id === selectedAuthorityId;
                    const authVis = resolveAuthorityVisual(auth.id);
                    return (
                      <button
                        key={auth.id}
                        type="button"
                        onClick={() => {
                          setSelectedAuthorityId(auth.id);
                          setAudienceOutcome(null);
                          setAudienceApplied(false);
                        }}
                        className={`w-full text-left p-3 rounded border transition-colors flex items-start gap-3 ${
                          active
                            ? 'bg-[#1D1B24] border-[#E0B04E] text-[#F6EFE2]'
                            : 'bg-[#111016] border-[#2E2924] text-[#B8B0A0] hover:border-[#63513A]'
                        }`}
                      >
                        <img
                          src={authVis.portraitSrc}
                          alt={auth.speakerName}
                          className="w-11 h-14 rounded object-cover border border-[#4A3E33] shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-display text-sm font-semibold text-[#F5DBA0] truncate">
                              {auth.name}
                            </span>
                            <span className="text-[10px] font-mono-num text-[#3EE8D2] shrink-0">
                              {auth.clauseRef}
                            </span>
                          </div>
                          <div className="text-[11px] text-[#9EA4B3] mt-0.5">{auth.speakerName}</div>
                          <p className="text-xs text-[#C7C0B2] mt-1">{auth.specialty}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Council Chamber 2D + 3D Roster */}
              <div className="gothic-panel rounded-md p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-xs uppercase tracking-wider text-[#C89B54]">
                    Council Chamber Seats (2D + 3D)
                  </h3>
                  <span className="text-[10px] font-mono-num text-[#7CE0C9]">
                    {COUNCIL_CHARACTERS.length} Presiding Seats
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {COUNCIL_CHARACTERS.map((ch) => {
                    const vis = resolveCouncilMemberVisual(ch.id);
                    return (
                      <div
                        key={ch.id}
                        className="gothic-surface rounded p-2.5 flex items-center gap-2.5"
                      >
                        <img
                          src={vis.portraitSrc}
                          alt={ch.name}
                          className="w-10 h-12 rounded object-cover border border-[#4A3E33] shrink-0"
                        />
                        <CharacterStage3D
                          characterId={`council-chamber-${ch.id}`}
                          archetype={vis.archetype}
                          gender={vis.gender}
                          width={46}
                          height={56}
                          label={ch.name}
                          fallbackImageSrc={vis.portraitSrc}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="font-display text-xs font-bold text-[#F5DBA0] truncate">
                            {ch.name}
                          </div>
                          <div className="text-[10px] text-[#7CE0C9] truncate">{ch.seat}</div>
                          <div className="text-[10px] text-[#9E978B] truncate">{ch.clauseRef}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right 7 Columns: Petition Form, Live Deliberation & Actionable Decrees */}
            <div className="xl:col-span-7 space-y-4">
              <form onSubmit={handleRequestAudience} className="gothic-panel rounded-md p-5 space-y-4">
                <div className="relative rounded overflow-hidden border border-[#3B322B] h-40">
                  <img
                    src={
                      selectedAuthority.id === 'imperator'
                        ? ASSET_PATHS.palaceHolograms
                        : ASSET_PATHS.loreDoctrine
                    }
                    alt={selectedAuthority.name}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0D0B10] via-transparent to-transparent" />
                  <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between">
                    <span className="font-display text-sm font-bold text-[#F5DBA0]">
                      {selectedAuthority.name} — {selectedAuthority.speakerName}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[#102427]/90 border border-[#3EE8D2]/70 font-mono-num text-[10px] text-[#8CF5E7]">
                      {selectedAuthority.clauseRef}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-sm uppercase tracking-wider text-[#F5DBA0]">
                    2. Choose Audience Purpose & Submit Petition
                  </h3>
                  <span className="text-[11px] font-mono-num text-[#9DA4B5]">
                    Active Engine: Multi-LLM Router + Auto-Failover
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {(
                    [
                      ['ambitions', 'Imperial Ambitions', 'Patronage, dominance & elevation'],
                      ['law_change', 'Propose Law Change', 'Draft & amend Lex Atlantis'],
                      ['request_mission', 'Request Mission', 'Commissioned tactical operation'],
                    ] as const
                  ).map(([agendaId, label, sub]) => (
                    <button
                      key={agendaId}
                      type="button"
                      onClick={() => {
                        setSelectedAgenda(agendaId);
                        setPetitionText(selectedAuthority.quickPrompts[agendaId]);
                      }}
                      className={`p-3 rounded border text-left transition-colors ${
                        selectedAgenda === agendaId
                          ? 'bg-[#14262B] border-[#3EE8D2] text-[#F2EDE2]'
                          : 'bg-[#111218] border-[#2E3140] text-[#B8B2A6] hover:border-[#5D647D]'
                      }`}
                    >
                      <div className="font-display text-xs font-bold uppercase tracking-wider text-[#F5DBA0]">
                        {label}
                      </div>
                      <div className="text-[11px] text-[#9FA7B8] mt-0.5">{sub}</div>
                    </button>
                  ))}
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="audience-petition-input"
                      className="text-xs font-display uppercase tracking-wider text-[#D4CBB9]"
                    >
                      Your Formal Petition to {selectedAuthority.speakerName}
                    </label>
                    <button
                      type="button"
                      onClick={() => setPetitionText(selectedAuthority.quickPrompts[selectedAgenda])}
                      className="text-[11px] text-[#3EE8D2] hover:underline"
                    >
                      Insert Recommended Petition
                    </button>
                  </div>
                  <textarea
                    id="audience-petition-input"
                    rows={3}
                    value={petitionText}
                    onChange={(e) => setPetitionText(e.target.value)}
                    placeholder={selectedAuthority.quickPrompts[selectedAgenda]}
                    className="w-full rounded bg-[#0C0E15] border border-[#3B352D] px-3 py-2.5 text-sm text-[#EFE9DC] placeholder-[#7B766E] focus:outline-none focus:border-[#E0B04E]"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span
                    aria-live="polite"
                    className={`text-xs ${audienceSpent ? 'text-[#F08E8E]' : 'text-[#9E978B]'}`}
                  >
                    {audienceSpent
                      ? audienceRefusal ??
                        'The chamber has received your petition this cycle. It will hear you again after the cycle turns.'
                      : `Audience verdict scales with rank, Dominance (${campaign.dominance}%), and moral alignment.`}
                  </span>
                  <button
                    type="submit"
                    disabled={audienceLoading || audienceSpent}
                    className="px-5 py-2.5 rounded bg-[#E0B04E] text-[#090B12] font-display font-bold text-xs uppercase tracking-wider hover:bg-[#F3C86A] disabled:opacity-50"
                  >
                    {audienceSpent
                      ? 'The Court Has Heard You'
                      : audienceLoading
                        ? 'Convening Chamber...'
                        : 'Request Formal Audience'}
                  </button>
                </div>
              </form>

              {/* Live Audience Ruling & Actionable Consequences */}
              {audienceOutcome && (
                <div className="gothic-panel rounded-md p-5 border border-[#E0B04E]/70 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#3A3128] pb-3">
                    <div>
                      <div className="text-[11px] font-mono-num uppercase tracking-widest text-[#3EE8D2]">
                        {audienceOutcome.speakerTitle} · in Audience
                      </div>
                      <h4 className="font-display text-lg text-[#F5DBA0]">
                        {audienceOutcome.speakerName}
                      </h4>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded text-xs font-mono-num font-bold uppercase ${
                        audienceOutcome.verdict === 'GRANTED'
                          ? 'bg-[#123B2F] text-[#6CF4C8] border border-[#3EE8D2]/50'
                          : audienceOutcome.verdict === 'CONDITIONAL'
                            ? 'bg-[#332713] text-[#F5DBA0] border border-[#E0B04E]/50'
                            : 'bg-[#3D151B] text-[#FF8D99] border border-[#FF5E73]/50'
                      }`}
                    >
                      Verdict: {audienceOutcome.verdict}
                    </span>
                  </div>

                  <blockquote className="text-sm text-[#EAE4D6] leading-relaxed italic border-l-2 border-[#E0B04E] pl-3.5">
                    {audienceOutcome.speech}
                  </blockquote>

                  <div className="rounded bg-[#0F121B] border border-[#2C3142] p-3 text-xs space-y-1.5">
                    <div className="font-semibold text-[#F5DBA0]">{audienceOutcome.decreeSummary}</div>
                    <div className="flex flex-wrap gap-3 font-mono-num text-[11px]">
                      <span className="text-[#7CE0C9]">
                        Dominance {audienceOutcome.dominanceDelta >= 0 ? '+' : ''}
                        {audienceOutcome.dominanceDelta}%
                      </span>
                      <span className="text-[#F5DBA0]">
                        Denarii {audienceOutcome.dinariiDelta >= 0 ? '+' : ''}
                        {audienceOutcome.dinariiDelta} D
                      </span>
                      <span className="text-[#C7C2B6]">
                        Ethics {audienceOutcome.ethicalDelta >= 0 ? '+' : ''}
                        {audienceOutcome.ethicalDelta}
                      </span>
                    </div>
                  </div>

                  {audienceOutcome.proposedLaw && (
                    <div className="rounded bg-[#16131D] border border-[#6E5431] p-3.5 space-y-1">
                      <div className="text-[11px] font-mono-num text-[#E0B04E] uppercase">
                        Proposed Constitutional Amendment · {audienceOutcome.proposedLaw.clauseCode}
                      </div>
                      <div className="font-display text-sm text-[#F5EFE2]">
                        {audienceOutcome.proposedLaw.title}
                      </div>
                      <p className="text-xs text-[#C7C0B2]">{audienceOutcome.proposedLaw.description}</p>
                    </div>
                  )}

                  {audienceOutcome.commissionedMission && (
                    <div className="rounded bg-[#101C22] border border-[#2F6A6B] p-3.5 space-y-1">
                      <div className="text-[11px] font-mono-num text-[#3EE8D2] uppercase">
                        Official Commission · +{audienceOutcome.commissionedMission.bonusDinarii} Denarii Bounty
                      </div>
                      <div className="font-display text-sm text-[#F5EFE2]">
                        {audienceOutcome.commissionedMission.title}
                      </div>
                      <p className="text-xs text-[#C7D3D4]">
                        {audienceOutcome.commissionedMission.tacticalObjective}
                      </p>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    <button
                      type="button"
                      disabled={audienceApplied}
                      onClick={() => handleSealAudienceOutcome(false)}
                      className="px-4 py-2 rounded bg-[#3EE8D2] text-[#081316] font-display font-bold text-xs uppercase tracking-wider hover:bg-[#7CF4E3] disabled:opacity-50"
                    >
                      {audienceApplied
                        ? 'Decree Sealed in Imperial Register'
                        : audienceOutcome.proposedLaw
                          ? 'Accept Decree & Place Law on Senate Docket'
                          : audienceOutcome.commissionedMission
                            ? 'Accept Commission & Record Decree'
                            : 'Accept Decree & Claim Patronage'}
                    </button>

                    {audienceOutcome.commissionedMission && (
                      <button
                        type="button"
                        onClick={() => handleSealAudienceOutcome(true)}
                        className="px-4 py-2 rounded bg-[#E0B04E] text-[#0A0C12] font-display font-bold text-xs uppercase tracking-wider hover:bg-[#F3C86A]"
                      >
                        Deploy Directly into Commissioned Mission
                      </button>
                    )}
                  </div>
                </div>
              )}

              {audienceHistory.length > 0 && (
                <div className="gothic-panel rounded-md p-4 space-y-2">
                  <div className="text-xs font-display uppercase tracking-wider text-[#C89B54]">
                    Recent Audiences Sealed This Session
                  </div>
                  <div className="space-y-1.5">
                    {audienceHistory.map((h) => (
                      <div
                        key={h.id}
                        className="text-xs flex items-center justify-between gap-2 bg-[#111218] border border-[#2A2C38] rounded px-3 py-2"
                      >
                        <span className="text-[#EAE4D6] truncate">
                          <strong>{h.speakerName}:</strong> {h.decreeSummary}
                        </span>
                        <span className="text-[10px] font-mono-num text-[#6CF4C8] shrink-0">
                          {h.verdict}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 1: SHADOW POLITICS, MARKUS VELLUS NARRATIVE, RIVAL FACTIONS & AI SCANDALS */}
      {activeTab === 'politics' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          {/* Left 5 Columns: Markus Vellus Branching Story + Gradus Obscuritatis */}
          <div className="xl:col-span-5 space-y-4">
            <div className="gothic-panel rounded-md p-5 space-y-4">
              <div className="flex items-start gap-3.5 border-b border-[#3B322B] pb-3.5">
                <div className="flex items-center gap-2 shrink-0">
                  <img
                    src={markusPortraitSrc}
                    alt="Markus Vellus"
                    referrerPolicy="no-referrer"
                    className="w-16 h-20 rounded object-cover border border-[#7A613F]"
                  />
                  <CharacterStage3D
                    characterId="council-politics-markus"
                    archetype="markus"
                    width={64}
                    height={80}
                    label="Shadow Chancellor Markus Vellus"
                    fallbackImageSrc={markusPortraitSrc}
                  />
                </div>
                <div>
                  <div className="text-xs font-mono-num text-[#C89B54] uppercase">
                    Act {campaign.act} Shadow Chancery (§2.10)
                  </div>
                  <h2 className="font-display text-lg text-[#F5DBA0] mt-0.5">
                    {nextChapter ? nextChapter.title : 'All Council Chapters Sealed'}
                  </h2>
                </div>
              </div>

              {nextChapter ? (
                <>
                  <p className="text-sm text-[#EAE1D0] leading-relaxed">{nextChapter.briefing}</p>
                  <p className="text-xs italic text-[#7CE0C9] bg-[#101C1A] border border-[#24443D] rounded p-3">
                    {nextChapter.companionNote}
                  </p>
                  <div className="space-y-2.5 pt-1">
                    {nextChapter.choices.map((ch) => (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => onResolveNarrative(nextChapter.id, ch.id)}
                        className="w-full text-left p-3.5 rounded bg-[#18151C] border border-[#453A30] hover:border-[#D4A44A] transition-colors space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display text-xs font-bold text-[#F5DBA0]">
                            {ch.label}
                          </span>
                          <span className="font-mono-num text-[10px] text-[#C89B54] shrink-0">
                            {ch.approachTag}
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <div className="space-y-2 text-sm text-[#C6BAA6]">
                  <p>
                    You have shaped the ideological destiny of the Imperium. Reach 100% Global
                    Dominance via War Table sieges, laws, or trade to trigger your chosen ending.
                  </p>
                  {campaign.lastNarrativeOutcome && (
                    <p className="italic text-[#F5DBA0] pt-2 border-t border-[#342C26]">
                      “{campaign.lastNarrativeOutcome}”
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Gradus Obscuritatis Calibration (§13.13 / Codex Occultus §U.11) */}
            <div className="gothic-panel rounded-md p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-xs uppercase tracking-wider text-[#C89B54]">
                  Gradus Obscuritatis Calibration (§13.13)
                </h3>
                <span className="font-mono-num text-xs text-[#7CE0C9]">{activeGradus.stealthBonus}</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {GRADUS_OBSCURITATIS.map((g) => (
                  <button
                    key={g.level}
                    type="button"
                    onClick={() => setGradusLevel(g.level)}
                    className={`py-2 px-2 rounded text-xs font-display border transition-colors ${
                      gradusLevel === g.level
                        ? 'bg-[#261E16] border-[#D4A44A] text-[#F5DBA0]'
                        : 'bg-[#131117] border-[#342C26] text-[#A39887] hover:border-[#6B573C]'
                    }`}
                  >
                    Gradus {g.level}
                  </button>
                ))}
              </div>
              <p className="text-xs text-[#C6BAA6]">
                <strong className="text-[#EAE1D0]">{activeGradus.name}</strong> — {activeGradus.summary}{' '}
                <span className="italic text-[#D4A44A]">(“{activeGradus.invocation}”)</span>
              </p>
            </div>
          </div>

          {/* Right 7 Columns: Rival Faction Influence Tracker & AI Scandal Extraction */}
          <div className="xl:col-span-7 gothic-panel rounded-md p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#3B322B] pb-3">
              <div>
                <h2 className="font-display text-lg text-[#F5DBA0]">
                  Rival Faction Influence & AI Scandal Operations
                </h2>
                <p className="text-xs text-[#A39887]">
                  Track opposition influence and deploy your bound AI Companion to unearth leader scandals for blackmail, _Schuld exposure, or §9.4 imprisonment.
                </p>
              </div>
              <div className="font-mono-num text-xs text-[#F08E8E]">
                Global Opposition: <strong>{campaign.oppositionPower}%</strong>
              </div>
            </div>

            <div className="relative rounded overflow-hidden border border-[#3B322B] h-44 mb-3">
              <img
                src={ASSET_PATHS.rivalLeaders}
                alt="Conclave of Rival Leaders & Chief Regulators"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0E0C12] via-transparent to-transparent" />
              <div className="absolute bottom-2.5 left-3 text-xs font-mono-num text-[#F08E8E]">
                Conclave of Foreign Rival Leaders & Regulatory Tribunals
              </div>
            </div>

            {(() => {
              const activeRivals = campaign.rivalFactions.filter((f) => !f.disenfranchised);
              if (
                !onApplyZersetzung ||
                activeRivals.length === 0 ||
                !canPerformStageGatedAction(campaign, 'zersetzung', 'zersetzung').allowed
              ) {
                return null;
              }
              const factionId = activeRivals.some((f) => f.id === zersetzungFactionId)
                ? zersetzungFactionId
                : activeRivals[0].id;
              const techniqueId = ZERSETZUNG_TECHNIQUES.some((t) => t.id === zersetzungTechniqueId)
                ? zersetzungTechniqueId
                : ZERSETZUNG_TECHNIQUES[0].id;
              return (
                <div className="gothic-surface p-3 rounded space-y-2 mb-3">
                  <div className="font-display text-xs uppercase tracking-wider text-[#E6C7F5]">
                    Zersetzung — Decompose a Rival Faction (§18.1 / §2.10)
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={factionId}
                      onChange={(e) => {
                        setZersetzungFactionId(e.target.value);
                        setZersetzungNotice(null);
                      }}
                      aria-label="Rival faction to decompose"
                      className="rounded border border-[#4A3E33] bg-[#0D0B10] px-2 py-1.5 text-xs text-[#EAE1D0]"
                    >
                      {activeRivals.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.name} (Influence {f.influence}%)
                        </option>
                      ))}
                    </select>
                    <select
                      value={techniqueId}
                      onChange={(e) => setZersetzungTechniqueId(e.target.value)}
                      aria-label="Zersetzung technique"
                      className="rounded border border-[#4A3E33] bg-[#0D0B10] px-2 py-1.5 text-xs text-[#EAE1D0]"
                    >
                      {ZERSETZUNG_TECHNIQUES.map((tech) => (
                        <option key={tech.id} value={tech.id}>
                          {tech.name} ({tech.costDinarii} DA)
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => {
                        const res = onApplyZersetzung(factionId, 'rival_faction', techniqueId);
                        setZersetzungNotice(res.message);
                      }}
                      className="px-3 py-1.5 rounded border border-[#8C4B7A] bg-[#1E1420] text-[#E6C7F5] text-xs font-display uppercase tracking-wider hover:bg-[#291C2D]"
                    >
                      Apply
                    </button>
                  </div>
                  {zersetzungNotice && (
                    <p className="text-[10px] text-[#C6BAA6] leading-snug">{zersetzungNotice}</p>
                  )}
                  <p className="text-[10px] text-[#8B7B63]">
                    Selective decomposition: discredit a foreign patron until their influence rots. Each
                    technique costs Denarii and stains the shadow ledger.
                  </p>
                </div>
              );
            })()}

            {(() => {
              if (!onSealChanceryVeil || !onDeclineChanceryVeil) return null;
              if (!isMarkusInPower(campaign)) return null;
              const offers = chanceryVeilOffers(campaign);
              const pending = chanceryVeilViews(campaign).filter(
                (v) => v.status === 'sealed' || v.status === 'shielded'
              );
              if (offers.length === 0 && pending.length === 0 && !veilNotice) return null;
              return (
                <div className="gothic-surface p-3 rounded space-y-2 mb-3" data-testid="chancery-veil-card">
                  <div className="font-display text-xs uppercase tracking-wider text-[#E6C7F5]">
                    The Unwritten Name — Nomen Indictum (§2.10 · §5.3)
                  </div>
                  {offers.map((offer) => {
                    const sealDisabled = !offer.eligible;
                    return (
                      <div
                        key={offer.heirId}
                        data-testid="chancery-veil-offer"
                        className="rounded border border-[#4A3E33] bg-[#0D0B10]/60 p-2 space-y-1.5"
                      >
                        <p className="text-xs text-[#EAE1D0]">
                          <strong>{offer.heirName}</strong> has drawn first blood this cycle. For {CHANCERY_VEIL_COST_DA} DA the Chancery will leave her name out of the public record.
                        </p>
                        <p className="text-[10px] text-[#8B7B63] leading-snug">
                          No deed is written and no herald names her. While the veil holds her cell works at +5 points of success chance and half the heat. The Witness Chain remembers what the Chronicle forgets — in four cycles, or never under State Control 70+.
                        </p>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            data-testid="chancery-veil-seal"
                            disabled={sealDisabled}
                            title={sealDisabled ? offer.reasons.join(' ') : 'Seal the Unwritten Name — 50 DA'}
                            onClick={() => {
                              const res = onSealChanceryVeil(offer.heirId);
                              setVeilNotice(res.message);
                            }}
                            className="px-3 py-1.5 rounded border border-[#8C4B7A] bg-[#1E1420] text-[#E6C7F5] text-xs font-display uppercase tracking-wider hover:bg-[#291C2D] disabled:opacity-40 disabled:cursor-not-allowed"
                          >
                            Seal the Unwritten Name ({CHANCERY_VEIL_COST_DA} DA)
                          </button>
                          <button
                            type="button"
                            data-testid="chancery-veil-decline"
                            onClick={() => {
                              const res = onDeclineChanceryVeil(offer.heirId);
                              setVeilNotice(res.message);
                            }}
                            className="px-3 py-1.5 rounded border border-[#4A3E33] bg-[#15121A] text-[#C6BAA6] text-xs font-display uppercase tracking-wider hover:bg-[#1C1822]"
                          >
                            Leave her name written
                          </button>
                        </div>
                        {sealDisabled && (
                          <p className="text-[10px] text-[#F08E8E]">{offer.reasons.join(' ')}</p>
                        )}
                      </div>
                    );
                  })}
                  {pending.map((view) => (
                    <p
                      key={view.record.id}
                      data-testid="chancery-veil-pending"
                      className="text-[10px] text-[#C6BAA6] leading-snug"
                    >
                      {view.record.heirName}:{' '}
                      {view.status === 'shielded'
                        ? 'her name is unwritten and the lacuna is sealed — the Witness Chain will never speak it.'
                        : 'her name is unwritten; the Witness Chain surfaces the veil in cycle ' +
                          view.record.exposesOnCycle +
                          ' (' +
                          view.cyclesRemaining +
                          ' to come).'}
                    </p>
                  ))}
                  {veilNotice && (
                    <p data-testid="chancery-veil-receipt" className="text-[10px] text-[#C6BAA6] leading-snug">
                      {veilNotice}
                    </p>
                  )}
                </div>
              );
            })()}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {campaign.rivalFactions.map((faction) => {
                const rivalPortraitSrc = getCharacterPortrait('rivalLeader', { id: faction.id });
                return (
                <div
                  key={faction.id}
                  className="gothic-surface p-4 rounded flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src={rivalPortraitSrc}
                          alt={faction.leaderName}
                          className="w-10 h-12 rounded object-cover border border-[#6E487D] shrink-0"
                        />
                        <CharacterStage3D
                          characterId={`council-rival-${faction.id}`}
                          archetype="rival_hologram"
                          isHologram
                          width={48}
                          height={60}
                          label={faction.leaderName}
                          fallbackImageSrc={rivalPortraitSrc}
                        />
                        <div className="min-w-0">
                          <h3 className="font-display text-sm font-bold text-[#F5DBA0] truncate">
                            {faction.name}
                          </h3>
                          <p className="text-xs text-[#C6BAA6] truncate">
                            {faction.leaderName}
                            {faction.stigmatizedSuffix && (
                              <span className="font-mono-num text-[#F08E8E] font-bold">
                                {faction.stigmatizedSuffix}
                              </span>
                            )}
                          </p>
                        </div>
                      </div>
                      <span className="font-mono-num text-xs text-[#A39887] shrink-0">
                        {faction.disenfranchised ? 'Disenfranchised' : 'Active'}
                      </span>
                    </div>

                    {/* Influence Bar */}
                    <div>
                      <div className="flex items-center justify-between text-[11px] font-mono-num">
                        <span className="text-[#A39887]">Faction Influence</span>
                        <span className="text-[#EAE1D0]">{faction.influence}%</span>
                      </div>
                      <div className="w-full h-1.5 bg-[#0D0B0F] rounded mt-1 overflow-hidden">
                        <div
                          className={`h-full ${
                            faction.influence <= 25 ? 'bg-[#3DA68F]' : 'bg-[#B83232]'
                          }`}
                          style={{ width: `${faction.influence}%` }}
                        />
                      </div>
                    </div>

                    {/* Scandal Dossier Box */}
                    {faction.scandal.discovered ? (
                      <div className="p-2.5 rounded bg-[#141018] border border-[#5B3F6E] space-y-1">
                        <div className="text-[11px] font-display font-bold text-[#E2B8F8]">
                          Scandal Uncovered: {faction.scandal.title}
                        </div>
                        <p className="text-[11px] text-[#C6BAA6] leading-snug">
                          {faction.scandal.summary}
                        </p>
                        <div className="text-[10px] font-mono-num text-[#D4A44A]">
                          Violates {faction.scandal.lexViolation}
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs text-[#A39887]">{faction.ideology}</p>
                    )}
                  </div>

                  {/* AI Companion Scandal Controls */}
                  <div>
                    {!faction.scandal.discovered ? (
                      <button
                        type="button"
                        disabled={campaign.dinarii < 90}
                        onClick={() => onUncoverScandal(faction.id)}
                        className="w-full py-2 px-3 bg-[#132622] text-[#7CE0C9] border border-[#3DA68F] font-display font-bold text-xs uppercase tracking-wider rounded hover:bg-[#1A3530] disabled:opacity-40 transition-colors"
                      >
                        Deploy AI Audit: Uncover Scandal (90 DA)
                      </button>
                    ) : faction.scandal.leveraged === 'none' ? (
                      <div className="grid grid-cols-3 gap-1.5">
                        <button
                          type="button"
                          onClick={() => onLeverageScandal(faction.id, 'blackmailed')}
                          className="py-1.5 px-2 bg-[#261E16] text-[#F5DBA0] border border-[#8C6D3F] text-[11px] font-display rounded hover:border-[#D4A44A]"
                        >
                          Blackmail
                        </button>
                        <button
                          type="button"
                          onClick={() => onLeverageScandal(faction.id, 'exposed')}
                          className="py-1.5 px-2 bg-[#2B1517] text-[#F08E8E] border border-[#8A3232] text-[11px] font-display rounded hover:border-[#D94A4A]"
                        >
                          Expose _Schuld
                        </button>
                        <button
                          type="button"
                          onClick={() => onLeverageScandal(faction.id, 'imprisoned')}
                          className="py-1.5 px-2 bg-[#23182A] text-[#E2B8F8] border border-[#6E487D] text-[11px] font-display rounded hover:border-[#B778D6]"
                        >
                          §9.4 Arrest
                        </button>
                      </div>
                    ) : (
                      <div className="text-xs font-mono-num text-[#7CE0C9] text-center py-1.5 border border-[#2A423C] rounded">
                        Leverage Executed: {faction.scandal.leveraged.toUpperCase()}
                      </div>
                    )}
                  </div>
                </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: LAW DRAFTING CHAMBER + GEMINI AI DOCTRINE & MISSION EXPANDER */}
      {activeTab === 'laws' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          {lawsTabs.length > 1 && (
            <div
              role="tablist"
              aria-label="Law Chamber Sections"
              className="xl:col-span-12 flex flex-wrap items-center gap-2 border-b border-[#342C26] pb-2"
            >
              {lawsTabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  data-testid={`council-laws-tab-${tab.id}`}
                  aria-selected={lawsSubTab === tab.id}
                  onClick={() => setLawsSubTab(tab.id)}
                  className={`px-3 py-1.5 rounded border text-xs font-display uppercase tracking-wider transition-colors flex items-center gap-1.5 ${
                    lawsSubTab === tab.id
                      ? 'bg-[#2A2218] border-[#D4A44A] text-[#F5DBA0]'
                      : 'bg-[#131117] border-[#342C26] text-[#A39887] hover:border-[#6B573C] hover:text-[#EAE1D0]'
                  }`}
                >
                  <span>{tab.label}</span>
                  {tab.badge && (
                    <span className="px-1.5 py-0.5 rounded-full bg-[#2D2415] border border-[#D4A44A]/70 font-mono-num text-[9px] text-[#F5DBA0]">
                      {tab.badge}
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}

          {/* Left 5 Columns: Targeted Custom Law Workbench + collapsed AI Doctrine Expander */}
          <div className={lawsSubTab === 'draft' ? 'xl:col-span-5 space-y-5' : 'hidden'}>
            {/* Targeted Custom Law Drafting Workbench */}
            <div className="gothic-panel rounded-md p-5 space-y-3.5">
              <div className="border-b border-[#3B322B] pb-2.5">
                <h2 className="font-display text-base text-[#F5DBA0]">
                  Targeted Law-Drafting Workbench
                </h2>
                <p className="text-xs text-[#A39887] mt-0.5">
                  Draft precision Lex Atlantis statutes aimed directly at a rival faction to strip influence and disenfranchise its leadership.
                </p>
              </div>

              <div className="space-y-2.5">
                <div>
                  <label htmlFor="law-clause-select" className="block text-xs text-[#C6BAA6] mb-1">
                    Constitutional Clause
                  </label>
                  <select
                    id="law-clause-select"
                    value={selectedClauseId}
                    onChange={(e) => setSelectedClauseId(e.target.value)}
                    className="w-full px-3 py-2 bg-[#0F0D12] border border-[#4A3E33] rounded text-xs text-[#EAE1D0]"
                  >
                    {ALL_CUSTOM_CLAUSES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.clauseCode} — {c.label} ({getEffectiveLawCost(c.dinariiCost, campaign)} DA)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="law-target-select" className="block text-xs text-[#C6BAA6] mb-1">
                    Target Rival Faction
                  </label>
                  <select
                    id="law-target-select"
                    value={targetFactionId}
                    onChange={(e) => setTargetFactionId(e.target.value)}
                    className="w-full px-3 py-2 bg-[#0F0D12] border border-[#4A3E33] rounded text-xs text-[#EAE1D0]"
                  >
                    {campaign.rivalFactions.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name} (Influence {f.influence}%)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="law-title-input" className="block text-xs text-[#C6BAA6] mb-1">
                    Custom Statute Title (Optional)
                  </label>
                  <input
                    id="law-title-input"
                    type="text"
                    value={customLawTitle}
                    onChange={(e) => setCustomLawTitle(e.target.value)}
                    placeholder="e.g. Brussels Charter Nullification Edict"
                    className="w-full px-3 py-2 bg-[#0F0D12] border border-[#4A3E33] rounded text-xs text-[#EAE1D0]"
                  />
                </div>

                <p className="text-xs text-[#D4CBB8] bg-[#121015] p-2.5 rounded border border-[#2F2823]">
                  {activeClause.effectSummary}
                </p>

                {(() => {
                  const effectiveClauseCost = getEffectiveLawCost(activeClause.dinariiCost, campaign);
                  if (!canDirectLegislate && campaign.dominance < 20) {
                    return (
                      <div className="w-full py-2.5 px-3 rounded border border-[#3B322B] bg-[#121016] text-[11px] font-mono-num text-[#C89B54] text-center">
                        Requires 20% Dominance (or Legifer / Imperator) to Petition Targeted Decree
                      </div>
                    );
                  }
                  return (
                    <button
                      type="button"
                      disabled={campaign.dinarii < effectiveClauseCost}
                      onClick={() => {
                        onDraftCustomLaw(selectedClauseId, targetFactionId, customLawTitle);
                        setCustomLawTitle('');
                      }}
                      className="w-full py-2.5 bg-[#D4A44A] text-[#0D0B0E] font-display font-bold text-xs uppercase tracking-wider rounded hover:bg-[#E4B860] disabled:opacity-40 transition-colors"
                    >
                      {canDirectLegislate
                        ? `Seal Targeted Decree (${effectiveClauseCost} DA)`
                        : `Petition Targeted Decree (${effectiveClauseCost} DA)`}
                    </button>
                  );
                })()}
              </div>
            </div>

            {/* AI Doctrine & Mission Expander (collapsed until opened) */}
            <details className="gothic-panel rounded-md">
              <summary className="cursor-pointer list-none px-5 py-3.5 flex items-center justify-between gap-2 hover:bg-[#131819] rounded-md">
                <span className="font-display text-xs uppercase tracking-wider text-[#7CE0C9]">
                  AI Doctrine &amp; Mission Expander
                </span>
                <span className="font-mono-num text-[10px] text-[#A39887]">
                  Draft custom decrees with your active LLM
                </span>
              </summary>
              <form onSubmit={handleGenerateExpansion} className="px-5 pb-5 pt-3 border-t border-[#3B322B] space-y-3">

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setGenKind('doctrine')}
                  className={`py-2 rounded text-xs font-display uppercase border ${
                    genKind === 'doctrine'
                      ? 'bg-[#142622] border-[#3DA68F] text-[#7CE0C9]'
                      : 'bg-[#121015] border-[#342C26] text-[#A39887]'
                  }`}
                >
                  Forge New Law
                </button>
                <button
                  type="button"
                  onClick={() => setGenKind('mission')}
                  className={`py-2 rounded text-xs font-display uppercase border ${
                    genKind === 'mission'
                      ? 'bg-[#2B1517] border-[#B83232] text-[#F08E8E]'
                      : 'bg-[#121015] border-[#342C26] text-[#A39887]'
                  }`}
                >
                  Forge New Mission
                </button>
              </div>

              <div>
                <label htmlFor="gemini-doctrine-prompt" className="sr-only">
                  Doctrine or Mission Theme Direction
                </label>
                <textarea
                  id="gemini-doctrine-prompt"
                  rows={2}
                  value={genPrompt}
                  onChange={(e) => setGenPrompt(e.target.value)}
                  placeholder={
                    genKind === 'doctrine'
                      ? 'e.g. Draft a Roman-inspired maritime tariff law seizing foreign regulator clearinghouses...'
                      : 'e.g. Create a midnight assassination operation in Brussels inspired by Byzantine espionage...'
                  }
                  className="w-full px-3 py-2 bg-[#0F0D12] border border-[#4A3E33] rounded text-xs text-[#EAE1D0] resize-none"
                />
              </div>

              {genError && (
                <p role="alert" className="text-xs text-[#F08E8E] bg-[#281316] border border-[#732B2B] rounded p-2.5">
                  {genError}
                </p>
              )}

              <button
                type="submit"
                disabled={genLoading}
                className="w-full py-2.5 bg-[#1B332E] text-[#98F0DB] border border-[#3DA68F] font-display font-bold text-xs uppercase tracking-wider rounded hover:bg-[#22423B] disabled:opacity-50 transition-colors"
              >
                {genLoading
                  ? 'Synthesizing via Active LLM...'
                  : genKind === 'doctrine'
                    ? 'Generate New Lex Atlantis Law'
                    : 'Generate New Tactical Mission'}
              </button>

              {generatedMissions.length > 0 && (
                <div className="pt-2 space-y-2 border-t border-[#342C26]">
                  <div className="text-xs font-display uppercase text-[#F08E8E]">
                    AI-Forged Operations ({generatedMissions.length})
                  </div>
                  {generatedMissions.map((m) => (
                    <div key={m.id} className="gothic-surface p-3 rounded space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-xs font-bold text-[#F5DBA0]">{m.title}</span>
                        <span className="font-mono-num text-[11px] text-[#D4A44A]">+{m.bonusDinarii} DA</span>
                      </div>
                      <p className="text-xs text-[#C6BAA6]">{m.markusBriefing}</p>
                      <button
                        type="button"
                        onClick={() => onLaunchGeneratedMission(m)}
                        className="w-full py-1.5 bg-[#8E2525] text-[#FAF2E4] font-display text-xs uppercase rounded hover:bg-[#A82E2E]"
                      >
                        Deploy Mission ({m.missionType})
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </form>
            </details>
          </div>

          {/* Standing Mandates — shown on its own tab when active */}
          {lawsSubTab === 'mandates' && campaign.standingMissions.length > 0 && (
            <section className="xl:col-span-12 gothic-panel rounded-md p-5 space-y-3">
              <div className="border-b border-[#3B322B] pb-2.5 flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-base text-[#F5DBA0]">Standing Mandates</h2>
                  <p className="text-xs text-[#A39887] mt-0.5">
                    Auto-assigned directives from Markus Vellus, the War Table, and the Imperial Advisory Council — no audience required.
                  </p>
                </div>
                <span className="font-mono-num text-xs text-[#D4A44A] shrink-0">
                  {campaign.standingMissions.length} active
                </span>
              </div>
              {campaign.standingMissions.length === 0 ? (
                <p className="text-xs text-[#A39887]">
                  No standing mandates. Advance a cycle to receive fresh directives.
                </p>
              ) : (
                <div className="space-y-2">
                  {campaign.standingMissions.map((m) => (
                    <div
                      key={m.id}
                      className="gothic-surface p-3 rounded space-y-1.5 border-l-2 border-l-[#D4A44A]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-xs font-bold text-[#F5DBA0]">{m.title}</span>
                        <span className="font-mono-num text-[10px] uppercase text-[#A39887]">
                          {m.source === 'iac' ? 'IAC' : m.source === 'markus' ? 'Markus' : 'War Table'}
                        </span>
                      </div>
                      <p className="text-xs text-[#C6BAA6]">{m.markusBriefing}</p>
                      <p className="text-[11px] text-[#8B7B63]">{m.tacticalObjective}</p>
                      <button
                        type="button"
                        onClick={() => onLaunchGeneratedMission(m)}
                        className="w-full py-1.5 bg-[#8E2525] text-[#FAF2E4] font-display text-xs uppercase rounded hover:bg-[#A82E2E]"
                      >
                        Deploy Mission (+{m.bonusDinarii} DA)
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Right 7 Columns: Codified & Optimized Imperial Laws Catalog */}
          <div className={lawsSubTab === 'draft' ? 'xl:col-span-7 gothic-panel rounded-md p-5 space-y-4' : 'hidden'}>
            <div className="border-b border-[#3B322B] pb-3 flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg text-[#F5DBA0]">
                  Lex Atlantis Codified & Optimized Decrees
                </h2>
                <p className="text-xs text-[#A39887]">
                  Includes Vol. 0–15 optimized statutes (§4.7 Singular Essence, §12.3 Clavis Belli, §13.2 Magister Simulationis, §14.3 Mimetic Incursion, §15.2 Word-Seeding, §A.10 Shadow Treasury).
                </p>
              </div>
              <span className="font-mono-num text-xs text-[#D4A44A] shrink-0">
                Enacted {campaign.enactedLawIds.length}/{combinedLaws.length}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[600px] overflow-y-auto pr-1">
              {combinedLaws.map((law) => {
                const enacted = campaign.enactedLawIds.includes(law.id);
                const effectiveLawCost = getEffectiveLawCost(law.dinariiCost, campaign);
                const petitionTotalCost = LAW_PETITION_FEE + effectiveLawCost;
                const actionCost = canDirectLegislate ? effectiveLawCost : petitionTotalCost;
                const canAfford = campaign.dinarii >= actionCost;
                const dominanceTooLow = !canDirectLegislate && campaign.dominance < 20;
                // Constitutional / emergency statutes: BFT quorum + the Tribune's veto.
                const constitutional = isConstitutionalStatute(law);
                const statuteVeto = constitutional
                  ? intercessioVeto(campaign, 'emergency_statute')
                  : null;
                const vetoStanding = Boolean(statuteVeto?.usedThisCycle && statuteVeto.vetoed);
                const canOverrideVeto = Boolean(vetoStanding && statuteVeto?.canOverride);
                const canAffordRepeal = campaign.dinarii >= IMPERIAL_LAW_REPEAL_COST;
                const canRepeal =
                  enacted &&
                  constitutional &&
                  campaign.currentOfficeId === 'imperator' &&
                  typeof onRepealImperialLaw === 'function';
                return (
                  <div
                    key={law.id}
                    className={`p-4 rounded border flex flex-col justify-between gap-3 ${
                      enacted
                        ? 'bg-[#221D15] border-[#D4A44A]'
                        : 'bg-[#16131A] border-[#372F28]'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-[11px] font-mono-num">
                        <span className="text-[#C89B54]">{law.clauseCode}</span>
                        <span className="text-[#EAE1D0]">
                          {enacted
                            ? 'RATIFIED'
                            : canDirectLegislate
                              ? `${effectiveLawCost} DA`
                              : `${petitionTotalCost} DA (incl. ${LAW_PETITION_FEE} DA petition)`}
                        </span>
                      </div>
                      <h3 className="font-display text-sm font-bold text-[#F5DBA0]">{law.title}</h3>
                      <p className="text-[11px] italic text-[#9E9382]">“{law.latinPrinciple}”</p>
                      <p className="text-xs text-[#C6BAA6] pt-1 leading-relaxed">{law.description}</p>
                      <div className="text-[11px] font-mono-num text-[#7CE0C9] pt-1">
                        Dom +{law.effects.dominanceDelta}% · Reg {law.effects.regulationDelta}% · Opp {law.effects.oppositionDelta}%
                      </div>
                      {constitutional && (
                        <div className="text-[10px] font-mono-num text-[#D4A44A] pt-1">
                          CONSTITUTIONAL · BFT QUORUM REQUIRED
                        </div>
                      )}
                      {vetoStanding && (
                        <p className="text-[10px] text-[#F08E8E] pt-1 leading-snug">
                          Intercessio: the Tribunus Plebis has vetoed this statute for Cycle {campaign.cycle}.
                          {canOverrideVeto
                            ? ` Override for ${INTERCESSIO_OVERRIDE_DOMINANCE_COST} Dominance and +${INTERCESSIO_OVERRIDE_TYRANNY} Tyranny.`
                            : ' Only an Imperator with enough Dominance may override; otherwise wait for the next cycle.'}
                        </p>
                      )}
                    </div>

                    {!enacted && (
                      dominanceTooLow ? (
                        <div className="w-full py-2 px-3 rounded border border-[#3B322B] bg-[#121016] text-[11px] font-mono-num text-[#C89B54] text-center">
                          Requires 20% Dominance to Petition Markus Vellus
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={!canAfford || (vetoStanding && !canOverrideVeto)}
                          onClick={() => onDraftImperialLaw(law.id, canOverrideVeto ? true : undefined)}
                          className="w-full py-2 bg-[#D4A44A] text-[#0D0B0E] font-display font-bold text-xs uppercase tracking-wider rounded hover:bg-[#E4B860] disabled:bg-[#231F26] disabled:text-[#786E62] transition-colors"
                        >
                          {vetoStanding
                            ? canOverrideVeto
                              ? `Override Intercessio (${INTERCESSIO_OVERRIDE_DOMINANCE_COST} Dom, +${INTERCESSIO_OVERRIDE_TYRANNY} Tyr) & ${canDirectLegislate ? 'Ratify' : 'Petition'}`
                              : 'Vetoed by Intercessio — Wait for Next Cycle'
                            : constitutional
                              ? canDirectLegislate
                                ? 'Ratify by BFT Quorum'
                                : `Petition Markus Vellus (${petitionTotalCost} DA · BFT Quorum)`
                              : canDirectLegislate
                                ? 'Ratify Into Lex Atlantis'
                                : `Petition Markus Vellus (${petitionTotalCost} DA)`}
                        </button>
                      )
                    )}
                    {canRepeal && (
                      <button
                        type="button"
                        disabled={!canAffordRepeal || (vetoStanding && !canOverrideVeto)}
                        onClick={() =>
                          onRepealImperialLaw?.(law.id, canOverrideVeto ? true : undefined)
                        }
                        className="w-full py-2 border border-[#732B2B] bg-[#2B1517] text-[#F08E8E] font-display font-bold text-xs uppercase tracking-wider rounded hover:border-[#B83232] disabled:bg-[#231F26] disabled:text-[#786E62] transition-colors"
                      >
                        {vetoStanding
                          ? canOverrideVeto
                            ? `Override Intercessio (${INTERCESSIO_OVERRIDE_DOMINANCE_COST} Dom, +${INTERCESSIO_OVERRIDE_TYRANNY} Tyr) & Repeal`
                            : 'Vetoed by Intercessio — Wait for Next Cycle'
                          : `Repeal by BFT Quorum (${IMPERIAL_LAW_REPEAL_COST} DA)`}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Councils & Departments of the Imperium (collapsible reference) */}
          <section className="xl:col-span-12 gothic-panel rounded-md p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-sm text-[#F5DBA0] flex items-center gap-2">
                  <CouncilEmblem className="w-4 h-4" /> Councils & Departments of the Imperium
                </h2>
                <p className="text-[11px] text-[#A39887]">
                  Full historical & Codex reference lives in the top-level Codex theater.
                </p>
              </div>
              <button
                type="button"
                aria-expanded={showDepartments}
                onClick={() => setShowDepartments((v) => !v)}
                className="px-3 py-1.5 rounded border border-[#4A3E33] bg-[#141118] text-[11px] font-display uppercase tracking-wider text-[#F5DBA0] hover:border-[#D4A44A]"
              >
                {showDepartments ? 'Hide Council Directory' : `Inspect ${IMPERIAL_DEPARTMENTS.length} Departments & ${COUNCIL_CHARACTERS.length} Seats`}
              </button>
            </div>
            {showDepartments && (
              <div className="space-y-4 pt-2 border-t border-[#3B322B]">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {IMPERIAL_DEPARTMENTS.map((dept) => (
                    <div key={dept.id} className="bg-[#121016] border border-[#2F2823] rounded p-3 space-y-1">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-display font-bold text-[#F5DBA0]">{dept.name}</span>
                        <span className="font-mono-num text-[10px] text-[#A39887]">{dept.clauseRef}</span>
                      </div>
                      <div className="text-[11px] italic text-[#C89B54]">{dept.latinName}</div>
                      <p className="text-[11px] text-[#C6BAA6] leading-relaxed">{dept.mandate}</p>
                      <div className="text-[10px] text-[#8B7B63]">
                        Presided by {dept.headCharacter} — {dept.headTitle}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="border-t border-[#3B322B] pt-3">
                  <h3 className="font-display text-sm text-[#C89B54] mb-2">Council Seats & Characters</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {COUNCIL_CHARACTERS.map((ch) => {
                      const vis = resolveCouncilMemberVisual(ch.id);
                      return (
                        <div key={ch.id} className="bg-[#121016] border border-[#2F2823] rounded p-2.5 flex items-start gap-2.5">
                          <img
                            src={vis.portraitSrc}
                            alt={ch.name}
                            className="w-10 h-12 rounded object-cover border border-[#4A3E33] shrink-0"
                          />
                          <CharacterStage3D
                            characterId={`council-laws-seat-${ch.id}`}
                            archetype={vis.archetype}
                            gender={vis.gender}
                            width={46}
                            height={56}
                            label={ch.name}
                            fallbackImageSrc={vis.portraitSrc}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="font-display text-xs font-bold text-[#EAE1D0]">{ch.name}</div>
                            <div className="text-[10px] text-[#C89B54]">{ch.title} · {ch.seat}</div>
                            <p className="text-[10px] text-[#8B7B63] mt-1 leading-relaxed">{ch.temperament}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* Imperial Dictates — shown on its own tab for the Imperator */}
          {lawsSubTab === 'dictates' && campaign.currentOfficeId === 'imperator' && (
          <section className="xl:col-span-12 gothic-panel rounded-md p-5 space-y-3">
            <div className="border-b border-[#3B322B] pb-2.5 flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base text-[#F5DBA0] flex items-center gap-2"><DictateEmblem className="w-5 h-5" /> Imperial Dictates</h2>
                <p className="text-xs text-[#A39887] mt-0.5">
                  {campaign.currentOfficeId === 'imperator'
                    ? 'Dictate the Laws of every Volumen — the empire reconfigures the moment each is sealed.'
                    : 'Only the Imperator may dictate the Laws of Lex Atlantis. Ascend to the Throne to set them.'}
                </p>
              </div>
              <span className="font-mono-num text-xs text-[#D4A44A] shrink-0">
                {campaign.imperialDictates.length}/{IMPERIAL_DICTATES.length} dictated
              </span>
            </div>
            {(() => {
              const byVolumen = new Map<string, typeof IMPERIAL_DICTATES>();
              for (const law of IMPERIAL_DICTATES) {
                const list = byVolumen.get(law.volumen) ?? [];
                list.push(law);
                byVolumen.set(law.volumen, list);
              }
              return Array.from(byVolumen.entries()).map(([volumen, laws]) => (
                <div key={volumen} className="space-y-1.5">
                  <h3 className="font-display text-xs uppercase tracking-wider text-[#C89B54]">
                    {volumen}
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {laws.map((law) => {
                      const dictated = campaign.imperialDictates.includes(law.id);
                      const isImperator = campaign.currentOfficeId === 'imperator';
                      return (
                        <div
                          key={law.id}
                          className={`rounded border p-3 space-y-1 ${
                            dictated ? 'bg-[#221D15] border-[#D4A44A]' : 'bg-[#131017] border-[#2F2823]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-display font-bold text-[#F5DBA0]">
                              {law.clauseCode} · {law.title}
                            </span>
                            <span className={`font-mono-num text-[10px] ${dictated ? 'text-[#7CE0C9]' : 'text-[#A39887]'}`}>
                              {dictated ? 'SEALED' : '—'}
                            </span>
                          </div>
                          <div className="text-[10px] italic text-[#C89B54]">{law.principium}</div>
                          <p className="text-[11px] text-[#C6BAA6] leading-relaxed">{law.description}</p>
                          {isImperator && (
                            <button
                              type="button"
                              title={
                                dictated
                                  ? `Repeal this Volumen for ${DICTATE_REPEAL_COST} DA; the Dominance it granted is clawed back, its other deeds stand.`
                                  : 'Seal this Volumen immediately — the empire reconfigures around it.'
                              }
                              onClick={() => (dictated ? onRepealDictate(law.id) : onDictate(law.id))}
                              className={`w-full py-1.5 mt-1 text-[11px] font-display uppercase rounded border ${
                                dictated
                                  ? 'bg-[#2B1517] text-[#F08E8E] border-[#732B2B] hover:border-[#B83232]'
                                  : 'bg-[#132622] text-[#7CE0C9] border-[#3DA68F] hover:border-[#4DC4A8]'
                              }`}
                            >
                              {dictated ? 'Repeal' : 'Dictate'}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ));
            })()}
          </section>
          )}
        </div>
      )}
    </div>
  );
};
