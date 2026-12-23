import React, { useEffect, useRef, useState } from 'react';
import type { CampaignState } from '../game/types';
import {
  civicDutyChoicesAvailable,
  civicRoleDuties,
  civicRoleProgress,
  civicTrustDividend,
  currentCivicRole,
} from '../game/civicRoleEngine';

export interface CivicRolePanelProps {
  campaign: CampaignState;
  onPerformDuty: (dutyId: string, choiceId: string) => void;
  /** Optionally request expansion of a duty (e.g. a 3D civic post dossier button). */
  focusDutyId?: string | null;
  /** Advance the cycle so all three duties reopen. */
  onAdvanceCycle?: () => void;
}

type DutyStatus = 'ready' | 'sealed' | 'locked';

const RANK_NUMERALS = ['I', 'II', 'III', 'IV', 'V'] as const;
const POST_NUMERALS = ['I', 'II', 'III'] as const;

const STATUS_LABELS: Record<DutyStatus, string> = {
  ready: 'Ready',
  sealed: 'Sealed this cycle',
  locked: 'Locked',
};

const STATUS_PILL_CLASSES: Record<DutyStatus, string> = {
  ready: 'border-[#3EE8D2]/50 bg-[#0E2422] text-[#7CE0C9]',
  sealed: 'border-[#3B322B] bg-[#17141C] text-[#A39887]',
  locked: 'border-[#8C3B3B] bg-[#261418] text-[#F08E8E]',
};

const SEALED_FALLBACK_REASON = 'Sealed this cycle — this duty reopens next cycle.';
const LOCKED_FALLBACK_REASON = 'Locked — your role has not yet reached the required rank.';

function rankNumeral(rank: number): string {
  if (!Number.isFinite(rank)) return 'I';
  const index = Math.max(0, Math.min(RANK_NUMERALS.length - 1, Math.trunc(rank) - 1));
  return RANK_NUMERALS[index] ?? 'I';
}

function postNumeral(postIndex: number): string {
  if (!Number.isFinite(postIndex)) return 'I';
  const index = Math.max(0, Math.min(POST_NUMERALS.length - 1, Math.trunc(postIndex)));
  return POST_NUMERALS[index] ?? 'I';
}

function clampPercent(value: number): number {
  return Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0));
}

/**
 * The civic-role command panel for the living 3D city.
 *
 * Presentational: every XP, trust, lock, affordability and result value is read
 * from the pure `civicRoleEngine` through `campaign`, and choices are handed
 * back to the parent via `onPerformDuty`. Only the open decision panel is local
 * UI state. Once a duty seals, the engine result arrives through `campaign` and
 * is announced in the `civic-duty-result` live region.
 */
export const CivicRolePanel: React.FC<CivicRolePanelProps> = ({
  campaign,
  onPerformDuty,
  focusDutyId = null,
  onAdvanceCycle,
}) => {
  const role = currentCivicRole(campaign);
  const progress = civicRoleProgress(campaign);
  const dutyEntries = civicRoleDuties(campaign);
  const [expandedDutyId, setExpandedDutyId] = useState<string | null>(null);
  const lastFocusRequest = useRef<string | null | undefined>(undefined);

  // A focused duty (e.g. from a 3D civic post dossier) opens its decision panel
  // whenever the parent asks for it and the duty is currently performable.
  useEffect(() => {
    const requested = focusDutyId ?? null;
    if (lastFocusRequest.current === requested) return;
    lastFocusRequest.current = requested;
    if (!requested) return;
    const entry = civicRoleDuties(campaign).find((item) => item.duty.id === requested);
    if (entry && !entry.locked && !entry.completedThisCycle) {
      setExpandedDutyId(requested);
      // A guided CTA lands on this duty: bring its opened decision card into
      // view after React has rendered the choices (the panel itself may sit
      // far below the 3D canvas).
      window.setTimeout(() => {
        document
          .querySelector(`[data-testid="civic-duty-${requested}"]`)
          ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 80);
    }
  }, [focusDutyId, campaign]);

  // If the open duty stops being performable (sealed, or rank-locked by another
  // change), close the decision panel instead of leaving dead controls behind.
  useEffect(() => {
    setExpandedDutyId((current) => {
      if (!current) return current;
      const entry = civicRoleDuties(campaign).find((item) => item.duty.id === current);
      return entry && !entry.locked && !entry.completedThisCycle ? current : null;
    });
  }, [campaign]);

  // Escape closes the open decision panel, wherever focus sits.
  useEffect(() => {
    if (!expandedDutyId) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setExpandedDutyId(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [expandedDutyId]);

  const rankLabel = rankNumeral(progress.rank);
  const atMaxRank = progress.xpForNextRank === null || progress.xpForNextRank === undefined;
  const xpMax = atMaxRank ? 1 : Math.max(1, progress.xpForNextRank as number);
  const xpNow = atMaxRank ? 1 : Math.max(0, Math.min(xpMax, progress.xpIntoRank));
  const xpPercent = clampPercent((xpNow / xpMax) * 100);
  const nextRankLabel = rankNumeral(Math.min(RANK_NUMERALS.length, Math.trunc(progress.rank) + 1));
  const trustValue = clampPercent(Math.round(progress.trust));
  const totalDuties = dutyEntries.length;
  const sealedCount = dutyEntries.filter((entry) => entry.completedThisCycle).length;

  const lastResult = campaign.civicRole?.lastResult ?? null;
  // Only a result stamped in this campaign cycle belongs to the live panel.
  const recentResult = lastResult && lastResult.cycle === campaign.cycle ? lastResult : null;
  const resultEntry = recentResult
    ? dutyEntries.find((entry) => entry.duty.id === recentResult.dutyId)
    : undefined;
  const resultTitle = resultEntry?.duty.title ?? null;
  const showResult = Boolean(recentResult && resultTitle);
  const nextReadyEntry = dutyEntries.find(
    (entry) => !entry.completedThisCycle && !entry.locked && !entry.reason,
  );
  const allDutiesSealed = totalDuties > 0 && sealedCount === totalDuties;

  return (
    <section
      data-testid="civic-role-panel"
      aria-labelledby="civic-role-panel-title"
      className="gothic-panel rounded-lg p-3.5 space-y-3"
    >
      <header className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0 space-y-1">
          <div className="font-mono-num text-[9px] uppercase tracking-[0.2em] text-[#C89B54]">
            Civic Role <span aria-hidden="true">·</span> {role.verb}
          </div>
          <h3
            id="civic-role-panel-title"
            className="flex flex-wrap items-baseline gap-x-2 font-display text-base font-bold leading-tight text-[#F5DBA0]"
          >
            <span>{role.name}</span>
            <span className="font-body text-xs font-normal italic tracking-normal text-[#A39887]">
              {role.latin}
            </span>
          </h3>
          <p className="max-w-3xl text-[11px] leading-snug text-[#A39887]">{role.summary}</p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span
            data-testid="civic-role-rank"
            className="inline-flex items-center gap-1 rounded border border-[#D4A44A]/60 bg-[#261E16] px-2 py-0.5 font-mono-num text-[10px] uppercase tracking-wider text-[#F5DBA0]"
          >
            Rank <strong className="text-[13px] leading-none">{rankLabel}</strong>
          </span>
          <span
            data-testid="civic-role-duty-count"
            className="inline-flex items-center gap-1 rounded border border-[#2E3244] bg-[#0B0C14] px-2 py-0.5 font-mono-num text-[10px] uppercase tracking-wider text-[#A39887]"
          >
            Duties this cycle{' '}
            <strong className="text-[#3EE8D2]">
              {sealedCount}/{totalDuties} sealed
            </strong>
          </span>
        </div>
      </header>

      <div className="grid gap-x-4 gap-y-2.5 sm:grid-cols-2">
        <div className="space-y-1">
          <div className="flex items-baseline justify-between gap-2 font-mono-num text-[9px] uppercase tracking-wider text-[#A39887]">
            <span>
              Role XP <span className="text-[#D4A44A]">· Rank {rankLabel}</span>
            </span>
            <span className="text-[#F5DBA0]">
              {atMaxRank
                ? `${progress.xp} XP · highest rank`
                : `${progress.xpIntoRank} / ${xpMax} XP`}
            </span>
          </div>
          <div
            role="progressbar"
            data-testid="civic-role-progress"
            aria-label={`${role.name} role XP progress`}
            aria-valuemin={0}
            aria-valuemax={xpMax}
            aria-valuenow={xpNow}
            aria-valuetext={
              atMaxRank
                ? `Rank ${rankLabel}, highest rank — ${progress.xp} XP`
                : `${progress.xpIntoRank} of ${xpMax} XP toward rank ${nextRankLabel}`
            }
            className="h-2 overflow-hidden rounded-full border border-[#2E3244] bg-[#0B0C14]"
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#9C7838] via-[#D4A44A] to-[#F5DBA0]"
              style={{ width: `${xpPercent}%` }}
            />
          </div>
        </div>

        <div className="space-y-1">
          <div className="flex items-baseline justify-between gap-2 font-mono-num text-[9px] uppercase tracking-wider text-[#A39887]">
            <span>Civic trust</span>
            <span className="text-[#3EE8D2]">{trustValue}/100</span>
          </div>
          <div
            data-testid="civic-role-trust"
            role="meter"
            aria-label={`${role.name} quarter trust`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={trustValue}
            aria-valuetext={`${trustValue} of 100`}
            className="h-2 overflow-hidden rounded-full border border-[#2E3244] bg-[#0B0C14]"
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#1B5E5A] to-[#3EE8D2]"
              style={{ width: `${trustValue}%` }}
            />
          </div>
        </div>
      </div>

      {showResult && recentResult && (
        <div
          data-testid="civic-duty-result"
          role="status"
          aria-live="polite"
          aria-atomic="true"
          className="rounded-md border border-[#3EE8D2]/50 bg-[#0E1A1B] px-3 py-2"
        >
          <div className="font-mono-num text-[9px] uppercase tracking-[0.18em] text-[#3EE8D2]">
            Duty sealed <span aria-hidden="true">·</span> {resultTitle}
          </div>
          <p className="mt-0.5 text-[11px] leading-snug text-[#EAE1D0]">
            <strong className="font-display text-[#F5DBA0]">{recentResult.label}.</strong>{' '}
            {recentResult.text}
          </p>
        </div>
      )}

      {showResult && (
        <div
          data-testid="civic-next-step"
          className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#3B322B] bg-[#0D0B12]/80 px-3 py-2"
        >
          {nextReadyEntry ? (
            <>
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <span className="font-mono-num text-[9px] uppercase tracking-[0.18em] text-[#A39887]">
                  Next in the Quarter
                </span>
                <button
                  type="button"
                  data-testid="civic-next-duty"
                  onClick={() => {
                    setExpandedDutyId(nextReadyEntry.duty.id);
                    window.setTimeout(() => {
                      document
                        .querySelector(`[data-testid="civic-duty-${nextReadyEntry.duty.id}"]`)
                        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }, 40);
                  }}
                  className="px-2.5 py-1 rounded border border-[#3EE8D2]/60 bg-[#102427] hover:bg-[#153438] text-[11px] font-display font-bold text-[#8CF5E7]"
                >
                  Take Post {postNumeral(nextReadyEntry.index)} — {nextReadyEntry.duty.title}
                </button>
              </div>
              {onAdvanceCycle && (
                <button
                  type="button"
                  data-testid="civic-advance-cycle"
                  onClick={onAdvanceCycle}
                  className="px-2.5 py-1 rounded border border-[#D4A44A]/60 bg-[#211A12] hover:bg-[#2D2417] text-[10px] font-mono-num uppercase tracking-wider text-[#F5DBA0]"
                >
                  Advance Cycle (reopens all three)
                </button>
              )}
            </>
          ) : allDutiesSealed ? (
            <>
              <span className="text-[11px] text-[#C6BAA6]">
                All three duties are sealed this cycle. A sealed duty reopens when you Advance Cycle.
              </span>
              {onAdvanceCycle && (
                <button
                  type="button"
                  data-testid="civic-advance-cycle"
                  onClick={onAdvanceCycle}
                  className="px-2.5 py-1 rounded border border-[#D4A44A]/60 bg-[#211A12] hover:bg-[#2D2417] text-[10px] font-mono-num uppercase tracking-wider text-[#F5DBA0]"
                >
                  Advance Cycle (reopens all three)
                </button>
              )}
            </>
          ) : (
            <>
              <span className="text-[11px] text-[#C6BAA6]">
                Your next duty unlocks as your role rank rises. Sealed duties reopen when you Advance Cycle.
              </span>
              {onAdvanceCycle && (
                <button
                  type="button"
                  data-testid="civic-advance-cycle"
                  onClick={onAdvanceCycle}
                  className="px-2.5 py-1 rounded border border-[#D4A44A]/60 bg-[#211A12] hover:bg-[#2D2417] text-[10px] font-mono-num uppercase tracking-wider text-[#F5DBA0]"
                >
                  Advance Cycle (reopens all three)
                </button>
              )}
            </>
          )}
        </div>
      )}

      <div
        data-testid={`civic-duties-${role.id}`}
        className="grid grid-cols-1 gap-2.5 md:grid-cols-3"
      >
        {dutyEntries.map((entry) => {
          const { duty } = entry;
          // `sealed` wins over `locked`; a non-empty reason with neither flag
          // (e.g. an invalid campaign cycle) is treated as unavailable too.
          const status: DutyStatus = entry.completedThisCycle
            ? 'sealed'
            : entry.locked || entry.reason
              ? 'locked'
              : 'ready';
          const isReady = status === 'ready';
          const isExpanded = isReady && expandedDutyId === duty.id;
          const unavailableReason = isReady
            ? ''
            : entry.reason ||
              (status === 'sealed' ? SEALED_FALLBACK_REASON : LOCKED_FALLBACK_REASON);
          const choiceRows = isExpanded ? civicDutyChoicesAvailable(campaign, duty.id) : [];

          return (
            <article
              key={duty.id}
              data-testid={`civic-duty-${duty.id}`}
              data-status={status}
              aria-labelledby={`civic-duty-title-${duty.id}`}
              className={`flex flex-col gap-2.5 rounded-md border p-2.5 transition-colors ${
                isExpanded
                  ? 'border-[#D4A44A] bg-[#12111B]'
                  : status === 'ready'
                    ? 'border-[#3B322B] bg-[#0B0C14]/85'
                    : 'border-[#2E3244] bg-[#0B0C14]/60'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <span className="inline-flex items-center rounded-sm border border-[#D4A44A]/45 bg-[#261E16] px-1.5 py-0.5 font-mono-num text-[9px] uppercase tracking-widest text-[#F5DBA0]">
                  {duty.verb}
                </span>
                <span
                  data-testid={`civic-duty-lock-${duty.id}`}
                  className={`inline-flex items-center rounded-full border px-1.5 py-0.5 font-mono-num text-[9px] uppercase tracking-wider ${STATUS_PILL_CLASSES[status]}`}
                >
                  {STATUS_LABELS[status]}
                </span>
              </div>

              <div className="space-y-1">
                <h4
                  id={`civic-duty-title-${duty.id}`}
                  className="font-display text-[13px] font-bold leading-tight text-[#F5DBA0]"
                >
                  {duty.title}
                </h4>
                <p className="text-[11px] leading-snug text-[#C6BAA6]">{duty.description}</p>
                <p className="text-[10px] leading-snug text-[#A39887]">
                  <span className="font-mono-num text-[9px] uppercase tracking-wider text-[#D4A44A]">
                    Post {postNumeral(duty.postIndex)}
                  </span>{' '}
                  <span aria-hidden="true">·</span> {duty.scene}
                </p>
              </div>

              <div className="mt-auto space-y-1.5">
                <button
                  type="button"
                  data-testid={`civic-duty-start-${duty.id}`}
                  aria-expanded={isExpanded}
                  aria-controls={`civic-duty-decision-${duty.id}`}
                  aria-describedby={isReady ? undefined : `civic-duty-reason-${duty.id}`}
                  disabled={!isReady}
                  title={!isReady ? unavailableReason : undefined}
                  onClick={() =>
                    setExpandedDutyId((current) => (current === duty.id ? null : duty.id))
                  }
                  className="w-full rounded border border-[#D4A44A] bg-[#2A2114] px-2.5 py-1.5 font-display text-[11px] font-bold uppercase tracking-wider text-[#F5DBA0] transition-colors enabled:hover:bg-[#3A2C18] disabled:cursor-not-allowed disabled:border-[#2E3244] disabled:bg-[#10111A] disabled:text-[#A39887]"
                >
                  {isExpanded ? 'Close duty' : 'Start duty'}
                </button>
                {!isReady && (
                  <p
                    id={`civic-duty-reason-${duty.id}`}
                    data-testid={`civic-duty-reason-${duty.id}`}
                    className="text-[10px] leading-snug text-[#F08E8E]"
                  >
                    {unavailableReason}
                  </p>
                )}
              </div>

              {isExpanded && (
                <div
                  id={`civic-duty-decision-${duty.id}`}
                  role="region"
                  aria-label={`${duty.title} decision`}
                  data-testid={`civic-duty-decision-${duty.id}`}
                  className="space-y-2 rounded-md border border-[#D4A44A]/60 bg-[#0B0C14] p-2.5"
                >
                  <div className="space-y-1">
                    <div className="font-mono-num text-[9px] uppercase tracking-[0.18em] text-[#3EE8D2]">
                      {duty.verb} <span aria-hidden="true">·</span> Decision
                    </div>
                    <h5 className="font-display text-[12px] font-bold leading-tight text-[#F5DBA0]">
                      {duty.title}
                    </h5>
                    <p className="text-[11px] leading-snug text-[#C6BAA6]">{duty.description}</p>
                    <p className="border-l-2 border-[#3B322B] pl-2 text-[11px] italic leading-snug text-[#A39887]">
                      {duty.scene}
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    {choiceRows.map(({ choice, affordable, reason }) => (
                      <button
                        key={choice.id}
                        type="button"
                        data-testid={`civic-duty-choice-${choice.id}`}
                        data-duty-id={duty.id}
                        data-choice-id={choice.id}
                        disabled={!affordable}
                        title={!affordable ? reason || 'Unavailable this cycle.' : undefined}
                        onClick={() => onPerformDuty(duty.id, choice.id)}
                        className="block w-full rounded border border-[#3B322B] bg-[#15131F] px-2.5 py-2 text-left transition-colors enabled:hover:border-[#D4A44A] enabled:hover:bg-[#1E1A17] disabled:cursor-not-allowed disabled:border-[#2E3244] disabled:bg-[#0E0F18]"
                      >
                        {/* Alias hook: duty+choice is unambiguous even if choice ids ever collide.
                            The button itself carries the required short `civic-duty-choice-<choice.id>`. */}
                        <span
                          data-testid={`civic-duty-choice-${duty.id}-${choice.id}`}
                          className="block"
                        >
                          <span className="flex items-start justify-between gap-2">
                            <span className="font-display text-[11px] font-bold leading-snug text-[#F5DBA0]">
                              {choice.label}
                            </span>
                            <span
                              aria-hidden="true"
                              className={`shrink-0 font-mono-num text-[9px] uppercase tracking-wider ${
                                affordable ? 'text-[#D4A44A]' : 'text-[#A39887]'
                              }`}
                            >
                              {affordable ? 'Choose ›' : 'Unavailable'}
                            </span>
                          </span>
                          <span className="mt-0.5 block text-[10px] leading-snug text-[#A39887]">
                            {choice.detail}
                          </span>
                          {/* W2-PK-03 Neighbourly Dividend: disclose the trust
                              payout on exactly the choices the engine will pay. */}
                          {civicTrustDividend(campaign, duty.roleId, choice.effects?.trust ?? 0) > 0 && (
                            <span
                              data-testid={`civic-trust-dividend-${choice.id}`}
                              className="mt-0.5 block font-mono-num text-[10px] leading-snug text-[#7CE0C9]"
                            >
                              +2 DA trust dividend · the quarter backs you (trust ≥ 60)
                            </span>
                          )}
                          {!affordable && (
                            <span
                              data-testid={`civic-duty-choice-reason-${choice.id}`}
                              className="mt-1 block text-[10px] leading-snug text-[#F08E8E]"
                            >
                              {reason || 'This choice is unavailable right now.'}
                            </span>
                          )}
                        </span>
                      </button>
                    ))}
                  </div>

                  <p className="font-mono-num text-[9px] leading-snug text-[#A39887]">
                    Sealing a duty locks it until next cycle.{' '}
                    <kbd className="rounded border border-[#3B322B] bg-[#181520] px-1 py-0.5 text-[9px] text-[#F5DBA0]">
                      Esc
                    </kbd>{' '}
                    closes this panel.
                  </p>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
};
