import React, { useMemo, useState } from 'react';
import type { CampaignState, WorldDispatch } from '../game/types';
import {
  DEFAULT_LIVING_WORLD_DEPS,
  recentWorldConsequences,
  respondToWorldDispatch,
  worldResponseAvailability,
  type LivingWorldDeps,
} from '../game/livingWorld/model';

/**
 * The one inbox for the living world: nation dispatches and court dispatches in
 * a right-hand drawer (spec §6.2). It is deliberately **not** a modal — the
 * cycle can still be advanced behind it — and it never computes a consequence:
 * answers go through `respondToWorldDispatch` (the single resolver) or back to
 * the host through `onResolve`.
 *
 * Legacy saves are safe: a campaign without `livingWorld` simply yields an
 * empty drawer.
 */
export interface WorldDispatchInboxProps {
  open: boolean;
  /** `activeWorldDispatches(campaign)`. The drawer filters defensively anyway. */
  dispatches: WorldDispatch[];
  /** Read-only, for affordability and expiry hints. */
  campaign: CampaignState;
  /** Host-owned path: the host resolves and feeds the new campaign back. */
  onResolve?: (dispatchId: string, responseId: string) => void;
  /** Opens (or re-opens) the arena bout behind an accepted C6 challenge. */
  onEnterSand?: (dispatchId: string) => void;
  onClose: () => void;
  /**
   * Convenience path: when `onResolve` is not supplied, the drawer resolves
   * through the living-world engine and hands back the **full valid**
   * `CampaignState` (never a partial patch).
   */
  onCampaignChange?: (campaign: CampaignState) => void;
  /** Injected engine deps for the convenience path (stage + mission builder). */
  deps?: LivingWorldDeps;
}

type InboxTab = 'nation' | 'character';

const TABS: ReadonlyArray<{ id: InboxTab; label: string; hook: string }> = [
  { id: 'nation', label: 'Nations', hook: 'nation' },
  { id: 'character', label: 'Court', hook: 'character' },
];

const ROLE_LABEL: Record<string, string> = {
  actor: 'actor',
  target: 'target',
  third_party: 'third party',
};

function liveOf(dispatch: WorldDispatch): boolean {
  return dispatch.status === 'pending' || dispatch.status === 'accepted';
}

export const WorldDispatchInbox: React.FC<WorldDispatchInboxProps> = ({
  open,
  dispatches,
  campaign,
  onResolve,
  onEnterSand,
  onClose,
  onCampaignChange,
  deps,
}) => {
  const [tab, setTab] = useState<InboxTab>('nation');
  const [notice, setNotice] = useState<string | null>(null);

  const active = useMemo(
    () => (Array.isArray(dispatches) ? dispatches : []).filter(liveOf),
    [dispatches]
  );
  const nations = useMemo(() => active.filter((entry) => entry.source === 'nation'), [active]);
  const court = useMemo(() => active.filter((entry) => entry.source === 'character'), [active]);
  const history = useMemo(() => recentWorldConsequences(campaign, 5), [campaign]);
  const visible = tab === 'nation' ? nations : court;
  const isEmpty = active.length === 0;

  if (!open) return null;

  const handleResponse = (dispatch: WorldDispatch, responseId: string) => {
    setNotice(null);
    if (onResolve) {
      onResolve(dispatch.id, responseId);
      return;
    }
    if (!onCampaignChange) return;
    const result = respondToWorldDispatch(
      campaign,
      dispatch.id,
      responseId,
      deps ?? DEFAULT_LIVING_WORLD_DEPS
    );
    if (!result.ok) {
      setNotice(result.message);
      return;
    }
    onCampaignChange(result.state);
    if (result.launch && onEnterSand) onEnterSand(result.launch.challengeId);
    setNotice(result.message);
  };

  return (
    <>
      <div
        className="fixed inset-0 z-[59] bg-[#050407]/70 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
        data-testid="world-inbox-backdrop"
      />
      <aside
        role="dialog"
        aria-modal="false"
        aria-labelledby="world-inbox-title"
        className="fixed inset-y-0 right-0 z-[60] flex w-full max-w-md flex-col border-l border-[#6E5327] bg-[#0B0910]/98 text-[#E8E0D0] shadow-[0_0_60px_rgba(224,176,78,0.16)]"
        data-testid="world-inbox"
        data-inbox-empty={isEmpty ? 'true' : 'false'}
        data-tab={tab}
      >
        <header className="flex items-start justify-between gap-3 border-b border-[#3B322B] px-5 py-4">
          <div className="space-y-1">
            <div className="font-mono-num text-[10px] uppercase tracking-[0.32em] text-[#C89B54]">
              Aula Dispatches · Cycle {campaign?.cycle ?? '—'}
            </div>
            <h2
              id="world-inbox-title"
              className="font-display text-lg font-bold uppercase tracking-wider text-[#F5DBA0]"
            >
              The World Waits
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-[#3B322B] px-3 py-1 font-display text-[11px] uppercase tracking-wider text-[#C6BAA6] transition-colors hover:border-[#6E5327] hover:text-[#F5DBA0]"
            data-testid="world-inbox-close"
            aria-label="Close the dispatches drawer"
          >
            Close
          </button>
        </header>

        <div className="flex gap-2 border-b border-[#2A2520] px-5 pt-3">
          {TABS.map((entry) => {
            const count = entry.id === 'nation' ? nations.length : court.length;
            const selected = tab === entry.id;
            return (
              <button
                key={entry.id}
                type="button"
                onClick={() => setTab(entry.id)}
                className={`mb-[-1px] border-b-2 px-3 py-2 font-display text-xs uppercase tracking-wider transition-colors ${
                  selected
                    ? 'border-[#E0B04E] text-[#F5DBA0]'
                    : 'border-transparent text-[#8B8172] hover:text-[#C6BAA6]'
                }`}
                data-testid={`world-dispatch-tab-${entry.hook}`}
                data-count={count}
                aria-pressed={selected}
              >
                {entry.label}
                <span className="ml-2 font-mono-num text-[10px]">{count}</span>
              </button>
            );
          })}
        </div>

        {notice && (
          <p
            className="mx-5 mt-3 rounded border border-[#3B322B] bg-[#0F0D12] px-3 py-2 text-xs italic text-[#C7C0B2]"
            role="status"
          >
            {notice}
          </p>
        )}

        <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
          {visible.length === 0 && (
            <p
              className="rounded border border-dashed border-[#3B322B] px-4 py-6 text-center text-sm text-[#8B8172]"
              data-testid="world-dispatch-empty"
              data-inbox-empty={isEmpty ? 'true' : 'false'}
            >
              No dispatch awaits the throne.
            </p>
          )}

          {visible.map((dispatch) => {
            const expiring = dispatch.expiresCycle - (campaign?.cycle ?? 0) <= 1;
            return (
              <article
                key={dispatch.id}
                className="space-y-2 rounded border border-[#3B322B] bg-[#0F0D12] px-4 py-3 shadow-[0_0_24px_rgba(0,0,0,0.4)]"
                data-testid="world-dispatch-card"
                data-dispatch-id={dispatch.id}
                data-kind={dispatch.kind}
                data-source={dispatch.source}
                data-status={dispatch.status}
                data-expiring={expiring ? 'true' : 'false'}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="font-display text-sm font-bold uppercase tracking-wide text-[#F5DBA0]">
                    {dispatch.title}
                  </h3>
                  <span className="shrink-0 font-mono-num text-[10px] uppercase tracking-wider text-[#8B8172]">
                    {dispatch.status}
                  </span>
                </div>

                <p className="text-xs text-[#C6BAA6]">
                  <span className="text-[#E0B04E]">{dispatch.actorName}</span>
                  {' · '}
                  {dispatch.source === 'nation' ? 'Foreign power' : 'Named citizen'}
                </p>
                <p className="text-[13px] leading-relaxed text-[#C7C0B2]">{dispatch.body}</p>

                {dispatch.participants.length > 0 && (
                  <p className="font-mono-num text-[10px] uppercase tracking-wider text-[#8B8172]">
                    {dispatch.participants
                      .map((entry) => `${entry.name} (${ROLE_LABEL[entry.role] ?? entry.role})`)
                      .join(' · ')}
                  </p>
                )}

                {expiring && (
                  <p className="text-[11px] italic text-[#D98C5F]">
                    This dispatch lapses after cycle {dispatch.expiresCycle}.
                  </p>
                )}

                <div className="space-y-1.5 pt-1">
                  {dispatch.responses.map((response) => {
                    const availability = worldResponseAvailability(
                      campaign,
                      dispatch,
                      response.id
                    );
                    const disabled = !availability.available || dispatch.status !== 'pending';
                    return (
                      <button
                        key={response.id}
                        type="button"
                        onClick={() => handleResponse(dispatch, response.id)}
                        disabled={disabled}
                        title={availability.reason ?? response.hint}
                        className={`w-full rounded border px-3 py-2 text-left transition-colors ${
                          disabled
                            ? 'cursor-not-allowed border-[#2A2520] text-[#6E6459]'
                            : 'border-[#3B322B] text-[#E8E0D0] hover:border-[#6E5327] hover:bg-[#141019]'
                        }`}
                        data-testid={`world-dispatch-response-${response.id}`}
                        data-response-id={response.id}
                        data-available={disabled ? 'false' : 'true'}
                        data-cost={response.requiresDinarii}
                      >
                        <span className="block font-display text-xs uppercase tracking-wider">
                          {response.label}
                        </span>
                        <span className="mt-0.5 block text-[11px] text-[#8B8172]">
                          {response.requiresDinarii > 0
                            ? `${response.requiresDinarii} DA · `
                            : ''}
                          {availability.available ? response.hint : availability.reason}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {dispatch.kind === 'arena_challenge' && (
                  <button
                    type="button"
                    onClick={() => onEnterSand?.(dispatch.id)}
                    disabled={!onEnterSand || dispatch.status !== 'accepted'}
                    title={
                      dispatch.status !== 'accepted'
                        ? 'Accept the challenge first; the sand opens once the bout is set.'
                        : 'Enter the sand for this challenge.'
                    }
                    className={`w-full rounded border px-3 py-2 font-display text-xs uppercase tracking-wider transition-colors ${
                      dispatch.status === 'accepted' && onEnterSand
                        ? 'border-[#6E5327] text-[#F5DBA0] hover:bg-[#141019]'
                        : 'cursor-not-allowed border-[#2A2520] text-[#6E6459]'
                    }`}
                    data-testid="world-dispatch-enter-sand"
                    data-dispatch-id={dispatch.id}
                  >
                    Enter the sand
                  </button>
                )}
              </article>
            );
          })}

          {history.length > 0 && (
            <details
              className="rounded border border-[#2A2520] bg-[#0B0910] px-3 py-2"
              data-testid="world-dispatch-history"
            >
              <summary className="cursor-pointer font-display text-[11px] uppercase tracking-wider text-[#8B8172]">
                Yesterday&rsquo;s dispatches
              </summary>
              <ul className="mt-2 space-y-2">
                {history.map((record) => (
                  <li
                    key={record.id}
                    className="text-[11px] text-[#8B8172]"
                    data-testid="world-dispatch-history-entry"
                    data-status={record.status}
                  >
                    <span className="text-[#C6BAA6]">{record.title}</span>
                    {record.consequenceNote ? ` — ${record.consequenceNote}` : ''}
                  </li>
                ))}
              </ul>
            </details>
          )}
        </div>

        <footer className="border-t border-[#2A2520] px-5 py-3">
          <p className="font-mono-num text-[10px] uppercase tracking-[0.22em] text-[#6E6459]">
            {active.length} live · {history.length} recorded
          </p>
        </footer>
      </aside>
    </>
  );
};

export default WorldDispatchInbox;
