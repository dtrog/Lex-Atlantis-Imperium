import React, { useEffect, useRef, useState } from 'react';
import type { CampaignState } from '../game/types';
import { asceticAuctoritas, asceticVowOf } from '../game/asceticEngine';

/**
 * A consequence prompt for irreversible household acts.
 *
 * The ledger lines are produced by diffing the campaign that the real engine
 * function returns for the same action — never by re-deriving an engine formula
 * here. Callers simulate the action on the current state, pass the resulting
 * lines, and run the same action for real only when the player confirms.
 */
export interface RitePrompt {
  title: string;
  clause: string;
  lines: string[];
  confirmLabel: string;
  execute: () => void;
}

const signed = (delta: number, unit = '') =>
  `${delta > 0 ? '+' : '−'}${Math.abs(delta)}${unit}`;

const numberOr = (value: unknown, fallback = 0) =>
  typeof value === 'number' && Number.isFinite(value) ? value : fallback;

/** Total doses across every tracked substance; a dose always spends one. */
function totalViceStock(campaign: CampaignState): number {
  const substances = campaign.viceState?.substances;
  if (!substances) return 0;
  return Object.values(substances).reduce(
    (total, item) => total + numberOr(item?.stock),
    0
  );
}

/**
 * Exact, in-world consequence lines for a destructive household action.
 * `before` is the live campaign; `after` is the state the SAME engine action
 * returned for the same arguments. Both come from the caller, so no rule is
 * duplicated in the UI.
 */
export function diffConsequences(before: CampaignState, after: CampaignState): string[] {
  if (!before || !after || before === after) return [];
  const lines: string[] = [];
  const push = (label: string, delta: number, unit = '') => {
    if (!Number.isFinite(delta) || delta === 0) return;
    lines.push(`${label} ${signed(delta, unit)}`);
  };

  // Who leaves — named before the numbers, because the person matters more.
  const goneSlaves = before.slaves.filter((s) => !after.slaves.some((a) => a.id === s.id));
  const goneHeirs = (before.dynasty?.heirs ?? []).filter(
    (h) => !(after.dynasty?.heirs ?? []).some((a) => a.id === h.id)
  );
  const hadSpouse = Boolean(before.dynasty?.spouseAgentId || before.dynasty?.spouseName);
  const hasSpouse = Boolean(after.dynasty?.spouseAgentId || after.dynasty?.spouseName);

  const removals: string[] = [
    ...goneSlaves.map((slave) => `${slave.name} is struck from the slave rolls.`),
    ...goneHeirs.map((heir) => `${heir.name} is struck from the line of succession.`),
  ];
  if (hadSpouse && !hasSpouse) {
    removals.push(`${before.dynasty?.spouseName ?? 'The spouse'} leaves the domus.`);
  }
  const shown = removals.slice(0, 6);
  lines.push(...shown);
  if (removals.length > shown.length) {
    lines.push(`…and ${removals.length - shown.length} more names leave the rolls.`);
  }

  push('Denarii', numberOr(after.dinarii) - numberOr(before.dinarii), ' DA');
  push('Dominance', numberOr(after.dominance) - numberOr(before.dominance), '%');
  push('Ethical standing', numberOr(after.ethicalScore) - numberOr(before.ethicalScore));
  push('Tyranny', numberOr(after.alignment?.tyranny) - numberOr(before.alignment?.tyranny));
  push('Shadow', numberOr(after.alignment?.shadow) - numberOr(before.alignment?.shadow));
  push('Aether stores', numberOr(after.energyStockpile) - numberOr(before.energyStockpile));

  // Ascetic vows (Wave 102, W2-PSYCH-101-01): the state diff already carries
  // Auctoritas and the vow streak, but the rite used to hide them. A dose that
  // voids the kept Empty Cup gives back its Auctoritas and streak step (and
  // stipend) — say so in words beside the numbers, like the named deaths above.
  const vowBefore = asceticVowOf(before);
  const vowAfter = asceticVowOf(after);
  if (vowBefore.emptyCupKeep && !vowAfter.emptyCupKeep) {
    lines.push('The Vow of the Empty Cup is voided — its Auctoritas, streak step and stipend are given back.');
  } else if (!vowBefore.emptyCupKeep && vowAfter.emptyCupKeep) {
    lines.push('The Vow of the Empty Cup is kept this cycle.');
  } else if (vowBefore.lastCycle !== vowAfter.lastCycle && vowAfter.lastCycle === after.cycle) {
    lines.push('A vow is kept this cycle.');
  }
  push('Auctoritas', asceticAuctoritas(after) - asceticAuctoritas(before));
  push('Vow streak', vowAfter.streak - vowBefore.streak);
  push('Vows kept (total)', vowAfter.total - vowBefore.total);

  // Retained household members can be changed without leaving the roster.
  const spouseBefore = before.spouseState;
  const spouseAfter = after.spouseState;
  if (spouseBefore && spouseAfter) {
    push('Spouse dependence', numberOr(spouseAfter.drugAddiction) - numberOr(spouseBefore.drugAddiction));
    push('Spouse grievance', numberOr(spouseAfter.grievance) - numberOr(spouseBefore.grievance));
  }
  for (const heir of after.dynasty?.heirs ?? []) {
    const prior = (before.dynasty?.heirs ?? []).find((h) => h.id === heir.id);
    if (!prior) continue;
    push(`${heir.name}: dependence`, numberOr(heir.drugAddiction) - numberOr(prior.drugAddiction));
    push(`${heir.name}: affinity`, numberOr(heir.affinity) - numberOr(prior.affinity));
  }
  for (const slave of after.slaves) {
    const prior = before.slaves.find((s) => s.id === slave.id);
    if (!prior) continue;
    push(`${slave.name}: dependence`, numberOr(slave.drugAddiction) - numberOr(prior.drugAddiction));
    push(`${slave.name}: health`, numberOr(slave.health) - numberOr(prior.health));
    push(`${slave.name}: work rate`, numberOr(slave.workRate) - numberOr(prior.workRate));
  }
  push('Substance stock', totalViceStock(after) - totalViceStock(before));
  // The sovereign's own habit changes with a player dose, a cycle of
  // withdrawal, or a course of treatment. Show it beside the household ledger.
  push(
    'Your dependence',
    numberOr(after.viceState?.playerAddiction) - numberOr(before.viceState?.playerAddiction)
  );
  push(
    'Your withdrawal',
    numberOr(after.viceState?.playerWithdrawal) - numberOr(before.viceState?.playerWithdrawal)
  );

  // Deferred blood-debt (Debitum Cruentum): the act may not hurt now, but it
  // files a dated entry the Chancery will collect later. Only NEW entries are
  // shown; the values come straight from the simulated state.
  const debtKey = (debt: { id?: string; kind?: string; severity?: number; dueCycle?: number; label?: string }) =>
    debt.id ?? `${debt.kind}|${debt.severity}|${debt.dueCycle}|${debt.label ?? ''}`;
  const debtsBefore = new Set((before.atrocityDebts ?? []).map(debtKey));
  for (const debt of after.atrocityDebts ?? []) {
    if (debtsBefore.has(debtKey(debt))) continue;
    lines.push(
      `Debitum Cruentum filed: ${debt.kind}, severity ${debt.severity}, due cycle ${debt.dueCycle}.`
    );
  }

  return lines;
}

export interface RiteOfConsequenceProps {
  open: boolean;
  title: string;
  clause: string;
  lines: string[];
  confirmLabel: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

const ARM_DELAY_MS = 500;

/**
 * Two-step rite: the overlay opens unarmed, arms after a short beat, and only
 * then accepts the seal. Esc, the backdrop and Cancel all close without
 * mutating anything. Focus is trapped so keyboard play cannot fire the act by
 * accident.
 */
export const RiteOfConsequence: React.FC<RiteOfConsequenceProps> = ({
  open,
  title,
  clause,
  lines,
  confirmLabel,
  cancelLabel = 'Withdraw the rite',
  onConfirm,
  onCancel,
}) => {
  const [armed, setArmed] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  // A confirm is one-shot even if the click/Enter repeats before React
  // re-renders and unmounts the overlay: an irreversible engine action must
  // never run twice for one seal.
  const firedRef = useRef(false);
  // Return focus to the control that opened the rite when it closes.
  const restoreFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) {
      setArmed(false);
      return;
    }
    firedRef.current = false;
    restoreFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setArmed(false);
    const timer = window.setTimeout(() => setArmed(true), ARM_DELAY_MS);
    cancelRef.current?.focus();
    return () => {
      window.clearTimeout(timer);
      const target = restoreFocusRef.current;
      restoreFocusRef.current = null;
      if (target && document.contains(target)) target.focus();
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onCancel();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [open, onCancel]);

  if (!open) return null;

  const onPanelKeyDown = (event: React.KeyboardEvent) => {
    if (event.key !== 'Tab') return;
    const focusable = panelRef.current?.querySelectorAll<HTMLElement>(
      'button:not([disabled]), [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    if (!focusable || focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-[#050407]/92 backdrop-blur-sm px-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onCancel();
      }}
      onKeyDown={onPanelKeyDown}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="rite-title"
        aria-describedby="rite-consequence"
        className="gothic-panel relative w-full max-w-xl rounded-lg overflow-hidden border-[#6E5327] px-7 py-7 space-y-5 shadow-[0_0_80px_rgba(224,176,78,0.18)]"
      >
        <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_50%_0%,rgba(224,176,78,0.14),transparent_62%)]" />

        <div className="relative space-y-1.5">
          <div className="font-mono-num text-[10px] uppercase tracking-[0.32em] text-[#C89B54]">
            Lex Atlantis · Ritus Consequentiae
          </div>
          <h2
            id="rite-title"
            className="font-display text-2xl font-bold uppercase tracking-wider text-[#F5DBA0]"
          >
            {title}
          </h2>
          <p className="text-[11px] font-mono-num uppercase text-[#A39887]">{clause}</p>
        </div>

        <p className="relative text-sm text-[#C6BAA6] leading-relaxed">
          This act cannot be recalled. The Chancery has entered the following in the ledger
          before your seal:
        </p>

        <ul
          id="rite-consequence"
          aria-live="polite"
          className="relative rounded border border-[#3B322B] bg-[#0F0D12] px-4 py-3 space-y-1.5 text-sm"
        >
          {lines.length === 0 ? (
            <li className="text-[#9EA4B3]">No ledger entry changes.</li>
          ) : (
            lines.map((line, index) => (
              <li key={`${line}-${index}`} className="flex gap-2 text-[#EAE1D0]">
                <span aria-hidden="true" className="text-[#C89B54]">
                  ·
                </span>
                <span>{line}</span>
              </li>
            ))
          )}
        </ul>

        <p className="relative text-[11px] italic text-[#C89B54]">
          &ldquo;Let the Lex be feared, and let no citizen, nor family, stand beyond it.&rdquo;
        </p>

        <div className="relative flex flex-wrap items-center justify-end gap-3 pt-1">
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded border border-[#4A3E33] bg-[#16121B] text-[#D9D4C8] font-display text-xs uppercase tracking-wider hover:border-[#C89B54] transition-colors"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={!armed}
            onClick={() => {
              if (firedRef.current || !armed) return;
              firedRef.current = true;
              onConfirm();
            }}
            className="px-5 py-2 rounded bg-[#8E2525] text-[#FAF2E4] font-display font-bold text-xs uppercase tracking-[0.18em] hover:bg-[#A82E2E] disabled:opacity-40 transition-colors"
          >
            {armed ? confirmLabel : 'Preparing the rite…'}
          </button>
        </div>
      </div>
    </div>
  );
};
