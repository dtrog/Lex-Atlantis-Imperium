import React, { useMemo, useState } from 'react';
import type { CampaignState } from '../game/types';
import {
  type CampaignObjective,
  canAccessObjective,
  deriveProgressionStage,
  getAllowedPolitySubTabsForStage,
  getCampaignObjectives,
  getGuidedNextStep,
} from '../game/progressionGuide';

interface CampaignObjectivesPanelProps {
  campaign: CampaignState;
  onSelectObjective: (objective: CampaignObjective) => void;
  onOpenManual: () => void;
}

/**
 * GuidedNextStepBanner — Stage-aware spotlight banner showing 1–2 immediate
 * stage-appropriate next steps with a direct CTA and zero late-game spoilers.
 */
export const CampaignObjectivesPanel: React.FC<CampaignObjectivesPanelProps> = ({
  campaign,
  onSelectObjective,
  onOpenManual,
}) => {
  const [expanded, setExpanded] = useState(false);
  const stage = deriveProgressionStage(campaign);
  const guided = useMemo(() => getGuidedNextStep(campaign), [campaign]);

  const { next, done, total } = useMemo(() => {
    // Count only objectives the current stage can actually open: the raw
    // list includes later-stage milestones (arena, war table, dynasty …)
    // that a Citizen can never clear, so the "Milestones n/m" label would
    // read as an unclearable backlog. Filter the full list BEFORE counts and
    // before slicing the visible four.
    const stageSafe = getCampaignObjectives(campaign).filter((obj) =>
      canAccessObjective(campaign, obj)
    );
    return {
      next: stageSafe.filter((obj) => !obj.done).slice(0, 4),
      done: stageSafe.filter((obj) => obj.done).length,
      total: stageSafe.length,
    };
  }, [campaign, stage]);

  const allowedTabs = getAllowedPolitySubTabsForStage(stage);
  const guidedSubTab =
    guided.politySubTab &&
    guided.politySubTab !== 'overview' &&
    allowedTabs.includes(guided.politySubTab)
      ? guided.politySubTab
      : undefined;

  const primaryObjective: CampaignObjective = {
    id: `guided_${guided.stage}`,
    title: guided.title,
    detail: guided.detail,
    cta: guided.cta,
    theater: guided.theater,
    politySubTab: guidedSubTab,
    anchor: guided.anchor,
    focusDutyId: guided.focusDutyId,
    arenaTrial: guided.arenaTrial,
    done: false,
    priority: 0,
  };

  return (
    <section
      aria-label="Guided Next Step"
      data-testid="guided-next-step"
      data-stage={stage}
      className="mb-3 rounded border border-[#6E5327] bg-[#110F16]/95 shadow-[0_8px_30px_rgba(0,0,0,0.35)]"
    >
      <div className="flex flex-wrap items-center gap-2.5 px-3.5 py-2">
        <span className="px-2 py-0.5 rounded border border-[#D4A44A]/60 bg-[#231B11] font-mono-num text-[9px] uppercase tracking-[0.18em] text-[#F5DBA0] shrink-0">
          Next step
        </span>
        <div className="min-w-0 flex-1">
          <span className="font-display text-[13px] font-bold text-[#F5DBA0]">{guided.title}</span>
          <span className="hidden lg:inline text-[11px] text-[#B8AE9D]"> — {guided.detail}</span>
        </div>
        <button
          type="button"
          data-testid="guided-next-step-cta"
          onClick={() => onSelectObjective(primaryObjective)}
          className="px-3 py-1 rounded border border-[#D4A44A] bg-[#2D2415] text-[10px] font-display uppercase tracking-wider text-[#F5DBA0] hover:bg-[#3A2E1A] shrink-0"
        >
          {guided.cta}
        </button>
        {stage !== 'vetting' && next.length > 0 && (
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
            className="px-2 py-1 rounded border border-[#3B322B] bg-[#17131D] text-[10px] font-display uppercase text-[#C6BAA6] hover:border-[#6B573C] shrink-0"
          >
            {expanded ? 'Hide milestones' : `Milestones ${done}/${total}`}
          </button>
        )}
      </div>

      {expanded && stage !== 'vetting' && next.length > 0 && (
        <div className="border-t border-[#2B241E] px-3.5 py-2 grid grid-cols-1 lg:grid-cols-2 gap-2">
          {next.slice(0, 2).map((objective, index) => (
            <div
              key={objective.id}
              className="rounded border border-[#332B24] bg-[#151118] px-2.5 py-2 flex items-start gap-2"
            >
              <span className="font-mono-num text-[10px] text-[#C89B54] mt-0.5">{index + 1}.</span>
              <div className="min-w-0 flex-1">
                <div className="font-display text-[11px] font-bold text-[#EAE1D0]">{objective.title}</div>
                <p className="text-[10px] leading-snug text-[#A39887] mt-0.5">{objective.detail}</p>
              </div>
              <button
                type="button"
                onClick={() => onSelectObjective(objective)}
                className="shrink-0 px-2 py-1 rounded border border-[#4A3E33] text-[9px] font-display uppercase text-[#C6BAA6] hover:border-[#D4A44A] hover:text-[#F5DBA0]"
              >
                {objective.cta}
              </button>
            </div>
          ))}
          <div className="lg:col-span-2 flex justify-end">
            <button
              type="button"
              onClick={onOpenManual}
              className="text-[10px] font-mono-num uppercase tracking-wider text-[#7CE0C9] hover:text-[#F5DBA0]"
            >
              Field manual →
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
