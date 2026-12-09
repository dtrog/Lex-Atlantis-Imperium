import React, { useMemo, useState } from 'react';
import type { CampaignState } from '../game/types';
import { type CampaignObjective, nextObjectives } from '../game/progressionGuide';

interface CampaignObjectivesPanelProps {
  campaign: CampaignState;
  onSelectObjective: (objective: CampaignObjective) => void;
  onOpenManual: () => void;
}

/**
 * A compact, always-available "what next" strip. It is deliberately small by
 * default (one headline objective) so it guides without becoming a second UI.
 */
export const CampaignObjectivesPanel: React.FC<CampaignObjectivesPanelProps> = ({
  campaign,
  onSelectObjective,
  onOpenManual,
}) => {
  const [expanded, setExpanded] = useState(false);
  const { next, done, total } = useMemo(() => nextObjectives(campaign, 4), [campaign]);
  const headline = next[0];

  if (!headline) {
    return (
      <section
        aria-label="Imperial Agenda"
        className="mb-3 rounded border border-[#3DA68F]/40 bg-[#0F1E1B]/80 px-3 py-2 flex flex-wrap items-center justify-between gap-2"
      >
        <span className="text-[11px] text-[#7CE0C9]">
          <strong className="font-display uppercase tracking-wider">Imperial Agenda complete</strong> — the Imperium is yours to
          mismanage.
        </span>
        <button
          type="button"
          onClick={onOpenManual}
          className="px-2.5 py-1 rounded border border-[#3DA68F] text-[10px] font-display uppercase text-[#7CE0C9] hover:bg-[#12302A]"
        >
          Field Manual
        </button>
      </section>
    );
  }

  return (
    <section
      aria-label="Imperial Agenda"
      className="mb-3 rounded border border-[#4A3E33] bg-[#100E14]/95 shadow-[0_8px_30px_rgba(0,0,0,0.35)]"
    >
      <div className="flex flex-wrap items-center gap-2 px-3 py-2">
        <span className="font-mono-num text-[9px] uppercase tracking-[0.22em] text-[#C89B54]">
          Imperial Agenda
        </span>
        <span className="font-mono-num text-[9px] ink-meta">
          {done}/{total} complete
        </span>
        <span className="hidden sm:inline text-[#3C342C]">|</span>
        <div className="min-w-0 flex-1">
          <span className="font-display text-[12px] font-bold text-[#F5DBA0]">{headline.title}</span>
          <span className="hidden md:inline text-[11px] text-[#A39887]"> — {headline.detail}</span>
        </div>
        <button
          type="button"
          onClick={() => onSelectObjective(headline)}
          className="px-2.5 py-1 rounded border border-[#D4A44A] bg-[#2D2415] text-[10px] font-display uppercase text-[#F5DBA0] hover:bg-[#3A2E1A]"
        >
          {headline.cta}
        </button>
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          className="px-2 py-1 rounded border border-[#3B322B] bg-[#17131D] text-[10px] font-display uppercase text-[#C6BAA6] hover:border-[#6B573C]"
        >
          {expanded ? 'Less' : `Next ${next.length}`}
        </button>
        <button
          type="button"
          onClick={onOpenManual}
          className="px-2 py-1 rounded border border-[#3DA68F]/60 bg-[#0F1E1B] text-[10px] font-display uppercase text-[#7CE0C9] hover:border-[#3DA68F]"
        >
          Field Manual
        </button>
      </div>

      {expanded && (
        <div className="border-t border-[#2B241E] px-3 py-2 grid grid-cols-1 lg:grid-cols-2 gap-2">
          {next.map((objective, index) => (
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
        </div>
      )}
    </section>
  );
};
