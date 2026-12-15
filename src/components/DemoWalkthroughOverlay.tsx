import React, { useState } from 'react';
import {
  computeDemoCoverageReport,
  DEMO_WALKTHROUGH_STEPS,
  DemoStepResult,
} from '../game/demoWalkthrough';

interface DemoWalkthroughOverlayProps {
  active: boolean;
  currentStepIndex: number;
  isPlaying: boolean;
  speed: 1 | 2 | 4;
  results: DemoStepResult[];
  completed: boolean;
  onTogglePlay: () => void;
  onPrevStep: () => void;
  onNextStep: () => void;
  onJumpToStep: (index: number) => void;
  onChangeSpeed: (speed: 1 | 2 | 4) => void;
  onRestart: () => void;
  onExitKeepState: () => void;
  onExitRestoreState: () => void;
}

export const DemoWalkthroughOverlay: React.FC<DemoWalkthroughOverlayProps> = ({
  active,
  currentStepIndex,
  isPlaying,
  speed,
  results,
  completed,
  onTogglePlay,
  onPrevStep,
  onNextStep,
  onJumpToStep,
  onChangeSpeed,
  onRestart,
  onExitKeepState,
  onExitRestoreState,
}) => {
  const [matrixExpanded, setMatrixExpanded] = useState<boolean>(false);

  if (!active) return null;

  const step = DEMO_WALKTHROUGH_STEPS[currentStepIndex] ?? DEMO_WALKTHROUGH_STEPS[0];
  const stepResult = results[currentStepIndex];
  const report = computeDemoCoverageReport(results);

  return (
    <aside
      aria-label="Live Demo Walkthrough and Feature Test Coverage Deck"
      className="fixed bottom-3 inset-x-3 z-50 pointer-events-none flex flex-col items-center gap-2"
    >
      {/* Expandable Full Feature Test Coverage Matrix */}
      {(matrixExpanded || completed) && (
        <div className="pointer-events-auto w-full max-w-5xl rounded-lg border border-[#3EE8D2]/55 bg-[#090B12]/96 backdrop-blur-md shadow-[0_18px_50px_rgba(0,0,0,0.85)] overflow-hidden">
          <div className="px-4 py-2.5 border-b border-[#2A2D3C] bg-[#0F1320] flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="text-[11px] font-mono-num uppercase tracking-widest text-[#3EE8D2]">
                Feature Test Coverage Matrix · 5-Stage Guided Loop, Real-Time Amphitheatrum &amp; 3D AP Missions
              </span>
              <span
                className={`px-2 py-0.5 rounded text-[10px] font-mono-num font-bold uppercase ${
                  report.allPassed
                    ? 'bg-[#12382D] text-[#5EF2C2] border border-[#3EE8D2]/50'
                    : report.failedSteps > 0
                      ? 'bg-[#3C1419] text-[#FF8D99] border border-[#FF5E73]/50'
                      : 'bg-[#262015] text-[#F5DBA0] border border-[#C89B3C]/40'
                }`}
              >
                {report.passedSteps}/{report.totalSteps} Suites · {report.passedAssertions}/
                {report.totalAssertions} Assertions ({report.coveragePercent}%)
              </span>
            </div>
            <div className="flex items-center gap-2">
              {completed && (
                <button
                  type="button"
                  onClick={onExitKeepState}
                  className="px-3 py-1 rounded bg-[#E0B04E] text-[#0A0C12] font-display font-bold text-[11px] uppercase tracking-wider hover:bg-[#F2C96B]"
                >
                  Play This Enriched Campaign
                </button>
              )}
              <button
                type="button"
                onClick={() => setMatrixExpanded(false)}
                className="px-2.5 py-1 rounded border border-[#33384C] text-[11px] text-[#B9B3A5] hover:text-white"
              >
                {completed ? 'Minimize Report' : 'Hide Matrix'}
              </button>
            </div>
          </div>

          <div className="max-h-56 overflow-y-auto p-3 grid grid-cols-1 md:grid-cols-2 gap-2">
            {results.map((r, idx) => {
              const isCurrent = idx === currentStepIndex;
              return (
                <button
                  key={r.stepId}
                  type="button"
                  onClick={() => onJumpToStep(idx)}
                  className={`text-left p-2.5 rounded border transition-colors ${
                    isCurrent
                      ? 'border-[#3EE8D2] bg-[#10242A]/90'
                      : r.status === 'passed'
                        ? 'border-[#22463B] bg-[#0D1A18]/85 hover:border-[#3EE8D2]/60'
                        : r.status === 'failed'
                          ? 'border-[#6E242E] bg-[#210D12]/85'
                          : 'border-[#252836] bg-[#10121B]/80 hover:border-[#494F68]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-display font-semibold text-[#F2EDE2] truncate">
                      {r.stepNumber}. {r.title}
                    </span>
                    <span
                      className={`shrink-0 px-1.5 py-0.5 rounded text-[10px] font-mono-num font-bold uppercase ${
                        r.status === 'passed'
                          ? 'bg-[#123D30] text-[#6CF4C8]'
                          : r.status === 'running'
                            ? 'bg-[#2C2312] text-[#F2C96B]'
                            : r.status === 'failed'
                              ? 'bg-[#45151B] text-[#FF8D99]'
                              : 'bg-[#1C1F2B] text-[#8E95A9]'
                      }`}
                    >
                      {r.status === 'passed'
                        ? 'PASS'
                        : r.status === 'running'
                          ? 'LIVE'
                          : r.status === 'failed'
                            ? 'FAIL'
                            : 'QUEUED'}
                    </span>
                  </div>
                  {r.assertions.length > 0 && (
                    <div className="mt-1.5 space-y-0.5">
                      {r.assertions.map((a, aIdx) => (
                        <div
                          key={aIdx}
                          className="text-[11px] flex items-start gap-1.5 text-[#C7C2B6]"
                        >
                          <span className={a.passed ? 'text-[#5EF2C2]' : 'text-[#FF7888]'}>
                            {a.passed ? '✓' : '✕'}
                          </span>
                          <span className="truncate">
                            <strong className="text-[#EAE4D6] font-medium">{a.label}:</strong>{' '}
                            {a.detail}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Main Compact Director & Playback Bar */}
      <div className="pointer-events-auto w-full max-w-5xl rounded-lg border border-[#E0B04E]/60 bg-[#0A0C14]/95 backdrop-blur-md shadow-[0_12px_40px_rgba(0,0,0,0.85)] px-4 py-3">
        {/* Progress bar segments */}
        <div className="flex items-center gap-1 mb-2.5">
          {results.map((r, idx) => (
            <button
              key={r.stepId}
              type="button"
              title={`${r.stepNumber}. ${r.title}`}
              onClick={() => onJumpToStep(idx)}
              className={`h-1.5 flex-1 rounded-full transition-all ${
                r.status === 'passed'
                  ? idx === currentStepIndex
                    ? 'bg-[#3EE8D2] ring-1 ring-[#9BF8EC]'
                    : 'bg-[#2BB89A]'
                  : r.status === 'failed'
                    ? 'bg-[#E55365]'
                    : idx === currentStepIndex
                      ? 'bg-[#E0B04E]'
                      : 'bg-[#262A3A] hover:bg-[#3E445C]'
              }`}
            />
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Left: Scene Narration & Active Assertions */}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-mono-num uppercase tracking-widest text-[#E0B04E]">
                {completed
                  ? 'DEMO & TEST SUITE COMPLETE'
                  : `${step.chapterTag} · STEP ${step.stepNumber}/${DEMO_WALKTHROUGH_STEPS.length}`}
              </span>
              <span className="text-xs font-display font-bold text-[#F5EFE2] truncate">
                {step.title}
              </span>
              <span className="text-[10px] font-mono-num text-[#6CF4C8]">
                ({report.passedSteps}/{report.totalSteps} Verified)
              </span>
            </div>
            <p className="text-xs text-[#C7C1B4] mt-0.5 line-clamp-2">
              {completed
                ? `All ${report.passedSteps}/${report.totalSteps} feature suites (${report.passedAssertions} live assertions) executed and verified across Lex Atlantis: Imperium.`
                : step.narration}
            </p>
            {stepResult && stepResult.assertions.length > 0 && !completed && (
              <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono-num">
                {stepResult.assertions.map((a, idx) => (
                  <span
                    key={idx}
                    className={a.passed ? 'text-[#6CF4C8]' : 'text-[#FF8291]'}
                  >
                    {a.passed ? '✓' : '✕'} {a.label}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Right: Playback & Coverage Controls */}
          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onPrevStep}
              disabled={currentStepIndex === 0}
              className="px-2.5 py-1.5 rounded border border-[#32364A] bg-[#131724] text-xs text-[#DFD9CC] hover:border-[#E0B04E] disabled:opacity-40"
            >
              Prev
            </button>
            <button
              type="button"
              onClick={completed ? onRestart : onTogglePlay}
              className="px-3.5 py-1.5 rounded bg-[#E0B04E] text-[#090B12] font-display font-bold text-xs uppercase tracking-wider hover:bg-[#F3C86A]"
            >
              {completed ? 'Replay' : isPlaying ? 'Pause' : 'Play'}
            </button>
            <button
              type="button"
              onClick={onNextStep}
              disabled={currentStepIndex >= DEMO_WALKTHROUGH_STEPS.length - 1}
              className="px-2.5 py-1.5 rounded border border-[#32364A] bg-[#131724] text-xs text-[#DFD9CC] hover:border-[#E0B04E] disabled:opacity-40"
            >
              Next
            </button>

            <div className="flex items-center rounded border border-[#32364A] bg-[#111420] overflow-hidden text-[11px] font-mono-num">
              {([1, 2, 4] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => onChangeSpeed(s)}
                  className={`px-2 py-1.5 transition-colors ${
                    speed === s
                      ? 'bg-[#1D3B3F] text-[#7CF4E3] font-bold'
                      : 'text-[#9BA2B4] hover:text-white'
                  }`}
                >
                  {s === 4 ? 'Fast' : `${s}×`}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setMatrixExpanded((v) => !v)}
              className="px-2.5 py-1.5 rounded border border-[#3EE8D2]/50 bg-[#0F2429] text-[11px] font-mono-num text-[#7CF4E3] hover:bg-[#16343B]"
            >
              {matrixExpanded ? 'Hide Tests' : `Tests ${report.passedSteps}/${report.totalSteps}`}
            </button>

            <button
              type="button"
              onClick={onExitRestoreState}
              className="px-2.5 py-1.5 rounded border border-[#5A3238] bg-[#211116] text-[11px] text-[#F2B5BD] hover:border-[#E55365]"
            >
              Exit
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
};
