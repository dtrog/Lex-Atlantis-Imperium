import React, { useEffect, useRef, useState } from 'react';
import {
  buildSaveLabel,
  deleteSaveSlot,
  listSaveSlots,
  loadGameFromSlot,
  MANUAL_SLOT_IDS,
  parseImportedSaveJson,
  SaveGamePayload,
  SaveSlotId,
  SaveSlotSummary,
  saveGameToSlot,
  serializeSaveForExport,
} from '../game/saveSystem';
import { ActiveTheater, CampaignState, CombatState, ImperialLaw } from '../game/types';

interface SaveLoadModalProps {
  open: boolean;
  mode: 'both' | 'load_only';
  campaign: CampaignState;
  combat: CombatState | null;
  theater: ActiveTheater;
  extraLaws: ImperialLaw[];
  onLoadPayload: (payload: SaveGamePayload, notice: string) => void;
  onSaveComplete: (notice: string) => void;
  onClose: () => void;
}

function formatTimestamp(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export const SaveLoadModal: React.FC<SaveLoadModalProps> = ({
  open,
  mode,
  campaign,
  combat,
  theater,
  extraLaws,
  onLoadPayload,
  onSaveComplete,
  onClose,
}) => {
  const [slots, setSlots] = useState<SaveSlotSummary[]>(() => listSaveSlots());
  const [saveName, setSaveName] = useState<string>(() => buildSaveLabel(campaign, Boolean(combat)));
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setSlots(listSaveSlots());
    }
  }, [open]);

  if (!open) return null;

  const refreshSlots = () => setSlots(listSaveSlots());

  const autosaveSlot = slots.find((s) => s.slotId === 'autosave');
  const slotMap = new Map<SaveSlotId, SaveSlotSummary>(slots.map((s) => [s.slotId, s]));

  const handleSaveSlot = (slotId: SaveSlotId, slotNum: number) => {
    const res = saveGameToSlot(slotId, campaign, combat, theater, extraLaws, saveName);
    if (res.ok && res.record) {
      refreshSlots();
      const msg = `Saved campaign to Ledger Slot ${slotNum} ("${res.record.label}").`;
      setFeedback({ kind: 'ok', text: msg });
      onSaveComplete(msg);
    } else {
      setFeedback({ kind: 'err', text: res.error || 'Failed to save game.' });
    }
  };

  const handleLoadSlot = (slotId: SaveSlotId, displayTitle: string) => {
    const payload = loadGameFromSlot(slotId);
    if (!payload) {
      setFeedback({ kind: 'err', text: `Could not read ${displayTitle}.` });
      return;
    }
    onLoadPayload(payload, `Loaded "${payload.label}" (${displayTitle}).`);
    onClose();
  };

  const handleDeleteSlot = (slotId: SaveSlotId, displayTitle: string) => {
    if (deleteSaveSlot(slotId)) {
      refreshSlots();
      setFeedback({ kind: 'ok', text: `Cleared ${displayTitle}.` });
    }
  };

  const handleExportJson = () => {
    try {
      const json = serializeSaveForExport(campaign, combat, theater, extraLaws, saveName);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const slug = campaign.profile.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      const a = document.createElement('a');
      a.href = url;
      a.download = `lex-atlantis-${slug}-cycle-${campaign.cycle}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setFeedback({ kind: 'ok', text: 'Exported campaign ledger as portable .json save file.' });
    } catch {
      setFeedback({ kind: 'err', text: 'Failed to export save file.' });
    }
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const parsed = parseImportedSaveJson(text);
      if (!parsed.ok || !parsed.payload) {
        setFeedback({ kind: 'err', text: parsed.error || 'Invalid save file.' });
        return;
      }
      // Also archive into autosave so it persists on reload
      saveGameToSlot(
        'autosave',
        parsed.payload.campaign,
        parsed.payload.combat,
        parsed.payload.theater,
        parsed.payload.extraLaws
      );
      refreshSlots();
      onLoadPayload(parsed.payload, `Imported & loaded "${parsed.payload.label}" from ${file.name}.`);
      onClose();
    };
    reader.onerror = () => {
      setFeedback({ kind: 'err', text: 'Unable to read selected file.' });
    };
    reader.readAsText(file);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="save-load-modal-title"
      className="fixed inset-0 z-50 bg-[#05060B]/85 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="gothic-panel w-full max-w-3xl rounded-lg border border-[#4E4032] bg-[#10121B] p-5 md:p-6 space-y-4 my-auto">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#2C3144] pb-3">
          <div>
            <p className="text-[10px] font-mono-num uppercase tracking-[0.22em] text-[#3EE8D2]">
              §5.3 Cryptographic Provenance Archive · Local & Portable Saves
            </p>
            <h2 id="save-load-modal-title" className="font-display text-xl font-bold text-[#F5DBA0] mt-0.5">
              {mode === 'load_only' ? 'Load Imperial Ledger' : 'Save & Load Imperial Ledger'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Save & Load Archive"
            className="px-3 py-1 rounded border border-[#3B3F54] bg-[#161926] text-xs font-mono-num text-[#B5BDD0] hover:border-[#E0B04E] hover:text-[#F5DBA0]"
          >
            Close [Esc]
          </button>
        </div>

        {/* Custom Save Name + Export / Import Bar */}
        <div className="flex flex-wrap items-end justify-between gap-3 bg-[#151824] border border-[#2B3042] rounded p-3">
          {mode === 'both' ? (
            <div className="flex-1 min-w-[220px]">
              <label
                htmlFor="save-slot-label-input"
                className="block text-[10px] font-mono-num uppercase tracking-wider text-[#9DA7BA] mb-1"
              >
                New Save Label (applied when saving to any slot below)
              </label>
              <input
                id="save-slot-label-input"
                type="text"
                maxLength={72}
                value={saveName}
                onChange={(e) => setSaveName(e.target.value)}
                placeholder="Enter chronicle title..."
                className="w-full px-3 py-1.5 rounded bg-[#0C0E16] border border-[#363C52] text-xs text-[#F2ECDF] focus:outline-none focus:border-[#E0B04E]"
              />
            </div>
          ) : (
            <p className="text-xs text-[#B9C0D1]">
              Select any archived Ledger Slot below or import a previously exported <code className="text-[#3EE8D2]">.json</code> save file.
            </p>
          )}

          <div className="flex flex-wrap items-center gap-2">
            {mode === 'both' && (
              <button
                type="button"
                onClick={handleExportJson}
                className="px-3 py-1.5 rounded border border-[#3EE8D2]/50 bg-[#102629] hover:border-[#3EE8D2] text-[#7CF4E3] font-display text-[11px] uppercase tracking-wider transition-colors"
              >
                Export .JSON File
              </button>
            )}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-3 py-1.5 rounded border border-[#E0B04E]/60 bg-[#241D14] hover:border-[#E0B04E] text-[#F5DBA0] font-display text-[11px] uppercase tracking-wider transition-colors"
            >
              Import .JSON File
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleImportFile}
              className="hidden"
            />
          </div>
        </div>

        {feedback && (
          <div
            role="status"
            className={`px-3 py-2 rounded border text-xs ${
              feedback.kind === 'ok'
                ? 'bg-[#102521] border-[#2E7A69] text-[#7CE0C9]'
                : 'bg-[#281317] border-[#8C2D36] text-[#F29C9C]'
            }`}
          >
            {feedback.text}
          </div>
        )}

        {/* Autosave Slot */}
        <div className="rounded border border-[#2C4B4F] bg-[#111B21] p-3 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono-num uppercase tracking-wider text-[#3EE8D2] font-bold">
                Auto-Ledger
              </span>
              {autosaveSlot && (
                <span className="text-[10px] font-mono-num text-[#8E98AD]">
                  {formatTimestamp(autosaveSlot.savedAt)}
                </span>
              )}
              {autosaveSlot?.inCombat && (
                <span className="text-[10px] font-mono-num text-[#F08E8E] uppercase">· Mid-Battle</span>
              )}
            </div>
            {autosaveSlot ? (
              <>
                <div className="text-sm font-display font-bold text-[#F5DBA0] truncate mt-0.5">
                  {autosaveSlot.label}
                </div>
                <div className="text-[11px] font-mono-num text-[#A8B1C4]">
                  {autosaveSlot.houseName} (Gen {autosaveSlot.generation}) · DOM {autosaveSlot.dominance}% · {autosaveSlot.dinarii} DA · ETH{' '}
                  {autosaveSlot.ethicalScore > 0 ? `+${autosaveSlot.ethicalScore}` : autosaveSlot.ethicalScore}
                </div>
              </>
            ) : (
              <div className="text-xs text-[#8E98AD] mt-0.5">No autosave recorded yet.</div>
            )}
          </div>
          {autosaveSlot && (
            <button
              type="button"
              onClick={() => handleLoadSlot('autosave', 'Auto-Ledger')}
              className="px-3.5 py-1.5 rounded bg-[#1B3A3B] border border-[#3EE8D2] text-[#9BF7EA] hover:bg-[#234B4D] font-display text-xs uppercase tracking-wider font-semibold"
            >
              Load Autosave
            </button>
          )}
        </div>

        {/* 6 Manual Save Slots */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {MANUAL_SLOT_IDS.map((slotId, index) => {
            const slotNum = index + 1;
            const summary = slotMap.get(slotId);
            return (
              <div
                key={slotId}
                className={`rounded border p-3 flex flex-col justify-between gap-2.5 ${
                  summary
                    ? 'bg-[#151722] border-[#3E3947]'
                    : 'bg-[#10121B] border-dashed border-[#2A2E3F]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-mono-num uppercase tracking-wider text-[#E0B04E] font-semibold">
                      Slot {slotNum}
                    </span>
                    {summary ? (
                      <span className="text-[10px] font-mono-num text-[#8E98AD]">
                        {formatTimestamp(summary.savedAt)}
                      </span>
                    ) : (
                      <span className="text-[10px] font-mono-num ink-meta">EMPTY</span>
                    )}
                  </div>

                  {summary ? (
                    <>
                      <div className="text-xs font-display font-bold text-[#F5DBA0] truncate mt-1">
                        {summary.label}
                      </div>
                      <div className="text-[11px] text-[#C8C2B8] mt-0.5">
                        {summary.characterName} · {summary.officeTitle}
                        {summary.inCombat && (
                          <span className="text-[#F08E8E] font-mono-num ml-1.5">[In Battle]</span>
                        )}
                      </div>
                      <div className="text-[10px] font-mono-num text-[#9DA7BA] mt-1">
                        Cyc {summary.cycle} · DOM {summary.dominance}% · {summary.dinarii} DA · ETH{' '}
                        {summary.ethicalScore > 0 ? `+${summary.ethicalScore}` : summary.ethicalScore}
                      </div>
                    </>
                  ) : (
                    <p className="text-xs ink-meta mt-2">
                      Available imperial archive slot. Save your full dynasty, laws, and battle state here.
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-1.5 pt-1 border-t border-[#242838]">
                  {mode === 'both' && (
                    <button
                      type="button"
                      onClick={() => handleSaveSlot(slotId, slotNum)}
                      className="flex-1 py-1.5 px-2.5 rounded bg-[#E0B04E] hover:bg-[#EEBF62] text-[#0B0C12] font-display font-bold text-[11px] uppercase tracking-wider transition-colors"
                    >
                      {summary ? 'Overwrite' : 'Save Here'}
                    </button>
                  )}
                  {summary && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleLoadSlot(slotId, `Slot ${slotNum}`)}
                        className="flex-1 py-1.5 px-2.5 rounded bg-[#182B2E] hover:bg-[#1F3A3E] border border-[#3EE8D2]/70 text-[#8DF4E6] font-display font-semibold text-[11px] uppercase tracking-wider transition-colors"
                      >
                        Load
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteSlot(slotId, `Slot ${slotNum}`)}
                        aria-label={`Delete Slot ${slotNum}`}
                        className="py-1.5 px-2 rounded bg-[#211419] hover:bg-[#331B22] border border-[#5E2A33] text-[#E68A8A] font-mono-num text-[10px] uppercase transition-colors"
                      >
                        Del
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
