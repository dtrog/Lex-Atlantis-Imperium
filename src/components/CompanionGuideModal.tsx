import React, { useMemo, useState } from 'react';
import { ASSET_PATHS } from '../game/data';
import { buildSwarmAgentGuide, GuideAction } from '../game/companionGuide';
import type { CampaignState } from '../game/types';

interface CompanionGuideModalProps {
  campaign: CampaignState;
  onClose: () => void;
  onNavigate: (action: GuideAction) => void;
}

/**
 * The AI companion presents a guided tour explaining the purpose of the Swarms
 * and the Agents, and deep-links the player to each relevant theater.
 */
export const CompanionGuideModal: React.FC<CompanionGuideModalProps> = ({
  campaign,
  onClose,
  onNavigate,
}) => {
  const guide = useMemo(() => buildSwarmAgentGuide(campaign), [campaign]);
  const [index, setIndex] = useState(0);
  const step = guide.steps[index];
  const isFirst = index === 0;
  const isLast = index === guide.steps.length - 1;

  return (
    <div className="fixed inset-0 z-[75] flex items-center justify-center bg-black/85 p-4">
      <div className="w-full max-w-3xl rounded-lg border border-[#3EE8D2]/50 bg-[#0C0F14] shadow-[0_0_80px_rgba(62,232,210,0.18)] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[#2A3440] px-4 py-3">
          <div className="flex items-center gap-3">
            <img
              src={ASSET_PATHS.companionPortrait}
              alt={guide.companionName}
              className="h-10 w-10 rounded-full border border-[#3EE8D2]/60 object-cover"
            />
            <div>
              <div className="font-display text-sm uppercase tracking-wider text-[#F5DBA0]">
                {guide.companionName} · Companion Guide
              </div>
              <div className="font-mono-num text-[10px] text-[#7CE0C9]">
                Swarms & Agents · step {index + 1} of {guide.steps.length}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded border border-[#3B322B] bg-[#151219] text-[#EAE1D0] text-xs font-display uppercase hover:border-[#D4A44A]"
          >
            Close
          </button>
        </div>

        {/* Intro (first step only) */}
        {isFirst && (
          <div className="px-5 pt-4">
            <p className="text-[12px] text-[#A39887] italic leading-relaxed border-l-2 border-[#3EE8D2]/50 pl-3">
              {guide.intro}
            </p>
            <p className="mt-2 text-[11px] text-[#C89B54]">“{guide.companionQuote}”</p>
          </div>
        )}

        {/* Step body */}
        <div className="px-5 py-4 space-y-3 flex-1">
          <h3 className="font-display text-lg text-[#F5DBA0]">{step.title}</h3>
          <div className="text-[12.5px] text-[#C6BAA6] leading-relaxed whitespace-pre-line">{step.body}</div>
          <div className="rounded border border-[#2A3440] bg-[#11161C] p-2.5">
            <span className="font-mono-num text-[10px] uppercase tracking-wider text-[#7CE0C9]">Tip · </span>
            <span className="text-[11.5px] text-[#9FB0C0]">{step.tip}</span>
          </div>
        </div>

        {/* Progress dots */}
        <div className="flex items-center justify-center gap-1.5 px-5 pb-2">
          {guide.steps.map((s, i) => (
            <button
              key={s.id}
              type="button"
              aria-label={`Go to step ${i + 1}: ${s.title}`}
              onClick={() => setIndex(i)}
              className={`h-1.5 rounded-full transition-all ${
                i === index ? 'w-6 bg-[#3EE8D2]' : 'w-2.5 bg-[#2A3440] hover:bg-[#4A5A68]'
              }`}
            />
          ))}
        </div>

        {/* Footer actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#2A3440] px-4 py-3">
          <div>
            {step.action && (
              <button
                type="button"
                onClick={() => {
                  onNavigate(step.action as GuideAction);
                  onClose();
                }}
                className="px-3 py-1.5 rounded border border-[#3EE8D2] bg-[#112A2B] text-[#8CF5E7] text-[11px] font-display uppercase hover:bg-[#17393B]"
              >
                {step.action.label} →
              </button>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={isFirst}
              onClick={() => setIndex((i) => Math.max(0, i - 1))}
              className="px-3 py-1.5 rounded border border-[#2A3440] text-[#A2ACC0] text-[11px] font-display uppercase disabled:opacity-40 hover:border-[#4A5A68]"
            >
              Back
            </button>
            {isLast ? (
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-1.5 rounded bg-[#D4A44A] text-[#0D0B0E] text-[11px] font-display font-bold uppercase hover:bg-[#E4B860]"
              >
                Blessed be the Imperium — Done
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setIndex((i) => Math.min(guide.steps.length - 1, i + 1))}
                className="px-4 py-1.5 rounded bg-[#112A2B] border border-[#3EE8D2] text-[#8CF5E7] text-[11px] font-display uppercase hover:bg-[#17393B]"
              >
                Next
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
