import React, { useEffect, useRef } from 'react';
import type { CampaignState } from '../game/types';
import {
  markusPurgeImminent,
  markusStandingTier,
  type MarkusStandingTier,
} from '../game/markusLedger';
import { suspicionBand } from './suspicionBand';
import { jungenHeatLedgerLine, jungenLedgerSonLine, jungenPsychiatristLedgerLine, jungenSeizureDigestNotes } from '../game/jungenEngine';
import { jungenLedgerShareLine } from '../game/jungenStory';

/**
 * The cycle ledger: a pre-flight warning before a cycle is crossed, and an
 * after-action digest of what the Chancery actually wrote down.
 *
 * Values are captured BEFORE `advanceGlobalCycle` runs (its pipeline may mutate
 * nested state), so the diff can never compare an object with itself. Suspicion
 * and Markus's displeasure are reported qualitatively only — the exact numbers
 * stay in the engine.
 */

export interface CycleSnapshot {
  cycle: number;
  dinarii: number;
  imperialTreasury: number;
  amsTreasury: number;
  energyStockpile: number;
  dominance: number;
  oppositionPower: number;
  imperialSuspicion: number;
  faithLevel: number;
  markusTier: MarkusStandingTier;
  markusPurge: boolean;
}

export interface CycleDigestRow {
  label: string;
  text: string;
}

export interface CycleDigest {
  cycle: number;
  rows: CycleDigestRow[];
  notes: string[];
}

const finite = (value: unknown) => (typeof value === 'number' && Number.isFinite(value) ? value : 0);

export function captureCycleSnapshot(campaign: CampaignState): CycleSnapshot {
  return {
    cycle: finite(campaign.cycle),
    dinarii: finite(campaign.dinarii),
    imperialTreasury: finite(campaign.imperialTreasury),
    amsTreasury: finite(campaign.amsTreasury),
    energyStockpile: finite(campaign.energyStockpile),
    dominance: finite(campaign.dominance),
    oppositionPower: finite(campaign.oppositionPower),
    imperialSuspicion: finite(campaign.imperialSuspicion),
    faithLevel: finite(campaign.faithLevel),
    markusTier: markusStandingTier(campaign.markusDispleasure),
    markusPurge: markusPurgeImminent(campaign),
  };
}

function chanceryLine(tier: MarkusStandingTier): string {
  switch (tier) {
    case 'noted':
      return 'The Chancery has noted you.';
    case 'due':
      return 'A debt to the Chancery is accruing.';
    case 'levying':
      return 'The Chancery will levy what it is owed.';
    default:
      return 'The Chancery is quiet.';
  }
}

const signed = (delta: number, unit = '') =>
  `${delta > 0 ? '+' : '−'}${Math.abs(delta)}${unit}`;

export function buildCycleDigest(snapshot: CycleSnapshot, after: CampaignState): CycleDigest {
  const rows: CycleDigestRow[] = [];
  const push = (label: string, before: number, next: number, unit = '') => {
    const delta = finite(next) - finite(before);
    if (delta === 0) return;
    rows.push({ label, text: signed(delta, unit) });
  };

  push('Denarii', snapshot.dinarii, after.dinarii, ' DA');
  push('Imperial fiscus', snapshot.imperialTreasury, after.imperialTreasury, ' DA');
  push('Shadow treasury', snapshot.amsTreasury, after.amsTreasury, ' DA');
  push('Aether stores', snapshot.energyStockpile, after.energyStockpile);
  push('Dominance', snapshot.dominance, after.dominance, '%');
  push('Opposition', snapshot.oppositionPower, after.oppositionPower, '%');
  push('Faith', snapshot.faithLevel, after.faithLevel);

  const notes: string[] = [];
  const bandBefore = suspicionBand(snapshot.imperialSuspicion);
  const bandAfter = suspicionBand(finite(after.imperialSuspicion));
  if (bandBefore !== bandAfter) {
    notes.push(`The court's suspicion turns from ${bandBefore} to ${bandAfter}.`);
  }
  const tierAfter = markusStandingTier(after.markusDispleasure);
  if (tierAfter !== snapshot.markusTier) {
    notes.push(chanceryLine(tierAfter));
  }
  if (markusPurgeImminent(after) && !snapshot.markusPurge) {
    notes.push('The Chancery is preparing a purge.');
  }

  // Wave 134 — the shadow sends its bill where the player reads: the digest is
  // the one screen every player sees after a cycle, so the Jungen's heat bill
  // and the psychiatrist's fee paid during the cycle are named here (the
  // settlement that runs after the tick files its line under after.cycle).
  const shadowLedger = after.jungenCycleLedger;
  if (shadowLedger && finite(shadowLedger.cycle) === finite(after.cycle)) {
    if (shadowLedger.heat) notes.push(jungenHeatLedgerLine(shadowLedger.heat));
    if (shadowLedger.psychiatrist && shadowLedger.psychiatrist.sessions > 0) {
      notes.push(jungenPsychiatristLedgerLine(shadowLedger.psychiatrist));
    }
    // Wave 137 — the split by son, in the same words the Jungen panel uses:
    // who was billed, who paid and what the street cooled.
    for (const son of shadowLedger.sons ?? []) {
      const heir = after.dynasty?.heirs?.find((h) => h.id === son.heirId);
      notes.push(jungenLedgerSonLine(son, heir?.name ?? son.heirId));
    }
    // Wave 139 — the digest names the heaviest shareholder in the same
    // sentence the Acta board carries (Wave 137), after the per-son lines.
    const shareLine = jungenLedgerShareLine(after);
    if (shareLine) notes.push(shareLine);
  }

  // Wave 208 — the shadow took someone this cycle: the digest names the severed
  // bond so the player reads who the Mirror archived, not just a darkness delta.
  for (const note of jungenSeizureDigestNotes(after)) {
    notes.push(note);
  }

  const visibleRows = rows.slice(0, 8);
  if (rows.length > visibleRows.length) {
    notes.push(`…and ${rows.length - visibleRows.length} further entries moved.`);
  }
  if (visibleRows.length === 0 && notes.length === 0) {
    visibleRows.push({ label: 'The ledger', text: 'No entry changed this cycle.' });
  }

  return { cycle: finite(after.cycle), rows: visibleRows, notes };
}

/**
 * Wave 146 — keep the digest the player has just been shown with the
 * campaign, so the Jungen ledger panel can reopen it after a cold load.
 */
export function persistCycleDigest(campaign: CampaignState, digest: CycleDigest): CampaignState {
  return { ...campaign, lastCycleDigest: digest };
}

export interface CycleLedgerDigestProps {
  digest: CycleDigest | null;
  onDismiss: () => void;
}

/** After-action overlay for one settled cycle. Dismissible; blocks nothing else. */
export const CycleLedgerDigest: React.FC<CycleLedgerDigestProps> = ({ digest, onDismiss }) => {
  const dismissRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!digest) return;
    dismissRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onDismiss();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [digest, onDismiss]);

  if (!digest) return null;

  return (
    <div
      className="fixed inset-0 z-[58] flex items-center justify-center bg-[#050407]/88 backdrop-blur-sm px-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onDismiss();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="cycle-ledger-title"
        className="gothic-panel relative w-full max-w-lg rounded-lg overflow-hidden border-[#6E5327] px-7 py-6 space-y-4 shadow-[0_0_70px_rgba(224,176,78,0.16)]"
      >
        <div className="space-y-1">
          <div className="font-mono-num text-[10px] uppercase tracking-[0.32em] text-[#C89B54]">
            Chancery&rsquo;s Ledger · Imperial Cycle
          </div>
          <h2
            id="cycle-ledger-title"
            className="font-display text-xl font-bold uppercase tracking-wider text-[#F5DBA0]"
          >
            Cycle {digest.cycle} Settled
          </h2>
        </div>

        <ul className="rounded border border-[#3B322B] bg-[#0F0D12] divide-y divide-[#2A2520]">
          {digest.rows.map((row) => (
            <li key={row.label} className="flex items-baseline justify-between gap-4 px-4 py-2 text-sm">
              <span className="text-[#C6BAA6]">{row.label}</span>
              <span className="font-mono-num text-[#F5DBA0]">{row.text}</span>
            </li>
          ))}
        </ul>

        {digest.notes.length > 0 && (
          <ul className="space-y-1.5 text-xs text-[#C7C0B2]">
            {digest.notes.map((note) => (
              <li key={note} className="italic">
                {note}
              </li>
            ))}
          </ul>
        )}

        <div className="flex justify-end">
          <button
            ref={dismissRef}
            type="button"
            onClick={onDismiss}
            className="px-4 py-2 rounded bg-[#E0B04E] text-[#090B12] font-display font-bold text-xs uppercase tracking-wider hover:bg-[#F0C468] transition-colors"
          >
            Seal the Ledger
          </button>
        </div>
      </div>
    </div>
  );
};

export interface CyclePreflightProps {
  warning: string;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * One-line warning before the cycle is applied, so a levy, a debt or a narrowed
 * eye is foreseen rather than discovered in the digest afterwards.
 */
export const CyclePreflight: React.FC<CyclePreflightProps> = ({ warning, onConfirm, onCancel }) => {
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    cancelRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onCancel();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [onCancel]);

  return (
    <div
      className="fixed inset-0 z-[58] flex items-center justify-center bg-[#050407]/88 backdrop-blur-sm px-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onCancel();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="cycle-preflight-title"
        className="gothic-panel relative w-full max-w-md rounded-lg overflow-hidden border-[#8C5B2B] px-6 py-6 space-y-4"
      >
        <div className="space-y-1">
          <div className="font-mono-num text-[10px] uppercase tracking-[0.32em] text-[#E0B04E]">
            The Chancery's Warning
          </div>
          <h2
            id="cycle-preflight-title"
            className="font-display text-lg font-bold uppercase tracking-wider text-[#F5DBA0]"
          >
            Before the Cycle Turns
          </h2>
        </div>
        <p className="text-sm text-[#D9D4C8] leading-relaxed">{warning}</p>
        <div className="flex flex-wrap justify-end gap-3">
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded border border-[#4A3E33] bg-[#16121B] text-[#D9D4C8] font-display text-xs uppercase tracking-wider hover:border-[#C89B54] transition-colors"
          >
            Hold the Line
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="px-5 py-2 rounded bg-[#E0B04E] text-[#090B12] font-display font-bold text-xs uppercase tracking-wider hover:bg-[#F0C468] transition-colors"
          >
            Cross the Cycle
          </button>
        </div>
      </div>
    </div>
  );
};
