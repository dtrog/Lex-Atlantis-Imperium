import React, { useMemo, useState } from 'react';
import type { CampaignState } from '../game/types';
import {
  newPlayerPath,
  type NewPlayerPathStep,
} from '../game/newPlayerPath';

interface NewPlayerPathPanelProps {
  campaign: CampaignState;
  /** Same router the guided banner uses: opens the real screen for a step. */
  onGo: (step: NewPlayerPathStep) => void;
  /**
   * Force the five-step list open or closed. When omitted the list starts
   * unfolded for a fresh campaign (nothing cleared yet) and folded otherwise,
   * so it is an onboarding card first and a one-line reminder later.
   */
  defaultOpen?: boolean;
}

type StepStatus = 'done' | 'current' | 'locked';

const STATUS_GLYPH: Record<StepStatus, string> = {
  done: '✓',
  current: '◆',
  locked: '○',
};

/**
 * New Player Path — a compact, dismissible checklist of the opening arc
 * (vetted → Vetting Agent → spouse → heir → Atlantis Mädchen). Every tick is
 * read from the campaign's own state by `newPlayerPath`; the panel adds no
 * save field and no marks. Each call to action hands the step back to the
 * existing guided router so it opens the screen where the step is really done.
 */
export const NewPlayerPathPanel: React.FC<NewPlayerPathPanelProps> = ({
  campaign,
  onGo,
  defaultOpen,
}) => {
  const path = useMemo(() => newPlayerPath(campaign), [campaign]);
  const [open, setOpen] = useState<boolean>(() =>
    defaultOpen === undefined ? path.done === 0 : defaultOpen,
  );
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  const { steps, done: doneCount, total, current } = path;

  return (
    <section
      aria-label="New player path"
      data-testid="new-player-path-panel"
      data-current={current?.id ?? 'complete'}
      data-done={doneCount}
      data-total={total}
      className="mb-3 rounded border border-[#6E5327]/70 bg-[#110F16]/90 shadow-[0_8px_24px_rgba(0,0,0,0.25)]"
    >
      <div className="flex flex-wrap items-center gap-2.5 px-3.5 py-2">
        <span className="px-2 py-0.5 rounded border border-[#C89B54]/50 bg-[#1E1811] font-mono-num text-[9px] uppercase tracking-[0.18em] text-[#D9C7A5] shrink-0">
          New player path {doneCount}/{total}
        </span>
        {current ? (
          <>
            <div className="min-w-0 flex-1">
              <span className="font-display text-[13px] font-bold text-[#EDE3CF]">
                {current.title}
              </span>
              {current.progressLabel ? (
                <span className="ml-2 font-mono-num text-[10px] text-[#C89B54]">
                  {current.progressLabel}
                </span>
              ) : null}
            </div>
            <button
              type="button"
              data-testid={`new-player-path-cta-${current.id}`}
              data-step={current.id}
              onClick={() => onGo(current)}
              className="px-3 py-1 rounded border border-[#D4A44A] bg-[#2D2415] text-[10px] font-display uppercase tracking-wider text-[#F5DBA0] hover:bg-[#3A2E1A] shrink-0"
            >
              {current.cta}
            </button>
          </>
        ) : (
          <div className="min-w-0 flex-1 font-display text-[13px] font-bold text-[#B8D3A8]">
            Path complete — vetted, wed, and your line serves Atlantis.
          </div>
        )}
        <button
          type="button"
          data-testid="new-player-path-toggle"
          aria-expanded={open}
          aria-controls="new-player-path-steps"
          onClick={() => setOpen((v) => !v)}
          className="px-2 py-1 rounded border border-[#3B322B] bg-[#17131D] text-[10px] font-display uppercase text-[#C6BAA6] hover:border-[#6B573C] shrink-0"
        >
          {open ? 'Hide steps' : 'Steps'}
        </button>
        <button
          type="button"
          data-testid="new-player-path-dismiss"
          aria-label="Dismiss new player path"
          onClick={() => setDismissed(true)}
          className="px-2 py-1 rounded border border-[#3B322B] bg-[#17131D] text-[11px] text-[#8B8074] hover:text-[#F5DBA0] hover:border-[#6B573C] shrink-0"
        >
          ×
        </button>
      </div>

      {open && (
        <ol id="new-player-path-steps" className="border-t border-[#2B241E] px-3.5 py-2 space-y-1.5">
          {steps.map((step) => {
            const status: StepStatus = step.done ? 'done' : step.active ? 'current' : 'locked';
            return (
              <li
                key={step.id}
                data-testid={`new-player-path-step-${step.id}`}
                data-status={status}
                data-active={step.active ? 'true' : 'false'}
                aria-current={step.active ? 'step' : undefined}
                className={`rounded border px-2.5 py-1.5 flex items-start gap-2 ${
                  step.active
                    ? 'border-[#D4A44A]/70 bg-[#221B12]'
                    : step.done
                      ? 'border-[#2F3A2A] bg-[#12160F]'
                      : 'border-[#2B241E] bg-[#131019] opacity-70'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`mt-0.5 text-[11px] leading-none ${
                    step.done ? 'text-[#8FA27F]' : step.active ? 'text-[#F5DBA0]' : 'text-[#6C6280]'
                  }`}
                >
                  {STATUS_GLYPH[status]}
                </span>
                <div className="min-w-0 flex-1">
                  <div
                    className={`font-display text-[11px] font-bold ${
                      step.locked ? 'text-[#9A8F80]' : 'text-[#EAE1D0]'
                    }`}
                  >
                    {step.index}. {step.title}
                  </div>
                  {step.active ? (
                    <>
                      <p className="text-[10px] leading-snug text-[#C6BAA6] mt-0.5">
                        {step.instruction}
                      </p>
                      <p className="text-[10px] leading-snug text-[#C89B54] mt-0.5">
                        Reward · {step.reward}
                      </p>
                    </>
                  ) : step.done ? (
                    <p className="text-[10px] leading-snug text-[#8FA27F] mt-0.5">{step.reward}</p>
                  ) : null}
                </div>
                {step.active && step.progressLabel ? (
                  <span className="font-mono-num text-[9px] text-[#C89B54] shrink-0">
                    {step.progressLabel}
                  </span>
                ) : null}
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
};

export default NewPlayerPathPanel;
