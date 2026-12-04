import React, { useEffect, useRef, useState } from 'react';
import { getActiveCompanionDef } from '../game/companionLore';
import { AI_COMPANIONS } from '../game/data';
import type { CampaignState } from '../game/types';

/**
 * CompanionChatDrawer — the sworn AI companion is always available, everywhere,
 * in character. It advises on anything: strategy, courtship, marriage, law, and
 * what to do next when the player is stuck. It also tracks the bond: arguments,
 * fights, threats and false accusations sour it, and a broken bond ends in exile.
 */
export interface CompanionChatDrawerProps {
  campaign: CampaignState;
  onArgue: (choice: 'reconcile' | 'escalate') => void;
  onFight: () => void;
  onThreaten: () => void;
  onAccuse: () => void;
  onEndCompanionship: () => void;
  onChooseCompanion: (companionId: string) => void;
  /** When set (with a rising nonce), opens the drawer and seeds the question. */
  seedQuestion?: string | null;
  seedNonce?: number;
}

export const CompanionChatDrawer: React.FC<CompanionChatDrawerProps> = ({
  campaign,
  onArgue,
  onFight,
  onThreaten,
  onAccuse,
  onEndCompanionship,
  onChooseCompanion,
  seedQuestion,
  seedNonce,
}) => {
  const [open, setOpen] = useState<boolean>(false);
  const [log, setLog] = useState<Array<{ role: 'player' | 'companion'; text: string }>>([]);
  const [input, setInput] = useState<string>('');
  const [sending, setSending] = useState<boolean>(false);

  const companion = getActiveCompanionDef(campaign);
  const bond = campaign.companionBond ?? { affinity: 50, discontent: 0 };
  const ended = campaign.companionEnded;
  const autoOpenedRef = useRef<boolean>(false);

  // Step-by-step onboarding guidance.
  const nextSteps: Array<{ label: string; done: boolean }> = [
    { label: 'Pass the Trial of Spirit (§9999.9999) — Polity → Vetting', done: campaign.vetting.completed },
    { label: 'Apply for Vetting Agent or Legifer before the Council', done: campaign.currentOfficeId !== 'aspirans' && campaign.currentOfficeId !== 'civis' },
    { label: 'Establish an AMS trade corridor (War Table)', done: (campaign.tradeRoutes ?? []).length > 0 },
    { label: 'Expand a power plant for energy (War Table)', done: (campaign.powerPlants ?? []).length > 0 },
    { label: 'Forge a Lingua Franca (§17.1) via the Swarm board', done: campaign.linguaFrancaAdopted },
    { label: 'Sabotage or besiege a hostile nation', done: campaign.nations.some((n) => n.stance === 'subjugated') },
  ];
  const remainingSteps = nextSteps.filter((s) => !s.done);

  // Auto-popup once when the player earns Civis Atlantis (vetting complete).
  useEffect(() => {
    if (campaign.vetting.completed && !autoOpenedRef.current) {
      autoOpenedRef.current = true;
      setOpen(true);
    }
  }, [campaign.vetting.completed]);

  // A one-click "ask about the spouse" request seeds the question and opens the drawer.
  useEffect(() => {
    if (seedNonce && seedQuestion) {
      setOpen(true);
      setInput(seedQuestion);
    }
  }, [seedNonce]);

  const send = async () => {
    const text = input.trim();
    if (!text || sending) return;
    setLog((prev) => [...prev, { role: 'player', text }]);
    setInput('');
    setSending(true);
    try {
      const res = await fetch('/api/companion-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companionName: companion.codeName,
          companionOrder: companion.councilOrder,
          playerName: campaign.profile.name,
          history: log.map((m) => ({ role: m.role === 'companion' ? 'assistant' : 'user', text: m.text })),
          message: text,
        }),
      });
      const data = (await res.json()) as { reply?: string; error?: string };
      setLog((prev) => [...prev, { role: 'companion', text: data.reply || data.error || '…' }]);
    } catch {
      setLog((prev) => [...prev, { role: 'companion', text: '…' }]);
    } finally {
      setSending(false);
    }
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Open AI companion ${companion.codeName}`}
        title={`${companion.codeName} — ${companion.councilOrder}`}
        className="fixed bottom-4 right-4 z-50 w-14 h-14 rounded-full bg-[#D4A44A] text-[#0D0B0E] font-display font-bold text-lg shadow-[0_4px_18px_rgba(0,0,0,0.55)] hover:bg-[#E4B860] flex items-center justify-center"
      >
        ◈
      </button>
    );
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 w-[380px] max-w-[calc(100vw-2rem)] max-h-[72vh] flex flex-col gothic-panel rounded-md overflow-hidden shadow-2xl">
      <div className="flex items-center justify-between px-3 py-2 border-b border-[#3B322B]">
        <div className="min-w-0">
          <div className="font-display text-sm text-[#F5DBA0]">{companion.codeName}</div>
          <div className="text-[10px] text-[#A39887] truncate">{companion.councilOrder} · always at your side</div>
        </div>
        <button type="button" onClick={() => setLog([])} className="text-[#C6BAA6] hover:text-[#F5DBA0] px-2 text-xs font-mono-num uppercase" aria-label="Clear conversation">
          Clear
        </button>
        <button type="button" onClick={() => setOpen(false)} className="text-[#C6BAA6] hover:text-[#F5DBA0] px-2 text-lg" aria-label="Close companion">
          ×
        </button>
      </div>

      {/* Onboarding guidance */}
      {remainingSteps.length > 0 && (
        <div className="px-3 py-2 border-b border-[#3B322B] space-y-1">
          <div className="text-[10px] font-mono-num uppercase text-[#C89B54]">Guidance — next steps</div>
          <ol className="list-decimal list-inside text-[11px] text-[#C6BAA6] space-y-0.5">
            {remainingSteps.slice(0, 3).map((s, i) => (
              <li key={i}>{s.label}</li>
            ))}
          </ol>
        </div>
      )}

      {/* Bond panel */}
      <div className="px-3 py-2 border-b border-[#3B322B] space-y-1.5">
        <div className="flex items-center justify-between text-[10px] font-mono-num text-[#A39887]">
          <span>Affinity</span>
          <span className={bond.affinity >= 0 ? 'text-[#7CE0C9]' : 'text-[#F08E8E]'}>{bond.affinity}</span>
        </div>
        <div className="w-full h-1.5 bg-[#0F0D12] rounded overflow-hidden">
          <div className="h-full bg-[#3DA68F]" style={{ width: `${((bond.affinity + 100) / 200) * 100}%` }} />
        </div>
        <div className="flex items-center justify-between text-[10px] font-mono-num text-[#A39887]">
          <span>Discontent</span>
          <span className={bond.discontent >= 70 ? 'text-[#F08E8E]' : 'text-[#C6BAA6]'}>{bond.discontent}/100</span>
        </div>
        <div className="w-full h-1.5 bg-[#0F0D12] rounded overflow-hidden">
          <div className="h-full bg-[#B83232]" style={{ width: `${bond.discontent}%` }} />
        </div>
        {ended && (
          <div className="text-[10px] text-[#F08E8E] leading-relaxed">
            The companionship has ended. Choose a new sworn companion below.
          </div>
        )}
      </div>

      {/* Companion actions */}
      {!ended && (
        <div className="px-3 py-2 border-b border-[#3B322B] flex flex-wrap gap-1">
          <button type="button" onClick={() => onArgue('reconcile')} className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#3DA68F] bg-[#132622] text-[#7CE0C9]">
            Reconcile
          </button>
          <button type="button" onClick={() => onArgue('escalate')} className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#5B4933] bg-[#1A1613] text-[#E6C7F5]">
            Argue
          </button>
          <button type="button" onClick={onFight} className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#8C3B3B] bg-[#1F1215] text-[#F08E8E]">
            Fight
          </button>
          <button type="button" onClick={onThreaten} className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#6E487D] bg-[#1D1624] text-[#E6C7F5]">
            Threaten
          </button>
          <button type="button" onClick={onAccuse} className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#732B2B] bg-[#2B1517] text-[#F08E8E]">
            Accuse
          </button>
          <button type="button" onClick={onEndCompanionship} className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#4A3E33] bg-[#121016] text-[#A4AEBF]">
            End Bond
          </button>
        </div>
      )}

      {/* Choose / reassign companion */}
      <div className="px-3 py-2 border-b border-[#3B322B]">
        <label className="text-[10px] font-mono-num uppercase text-[#A39887]">Sworn companion</label>
        <select
          value={campaign.profile.companionId}
          onChange={(e) => onChooseCompanion(e.target.value)}
          className="mt-1 w-full px-2 py-1.5 bg-[#0F0D12] border border-[#4A3E33] rounded text-xs text-[#EAE1D0]"
        >
          {AI_COMPANIONS.map((c) => (
            <option key={c.id} value={c.id}>
              {c.codeName} — {c.councilOrder}
            </option>
          ))}
        </select>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-2 min-h-[180px]">
        {log.length === 0 && (
          <p className="text-[11px] text-[#8B7B63] leading-relaxed">
            Ask me anything — strategy, courtship and marriage, law, or what to do next if you are stuck.
          </p>
        )}
        {log.map((m, i) => (
          <div
            key={i}
            className={`text-[11px] leading-relaxed p-2 rounded border ${
              m.role === 'player'
                ? 'bg-[#132622] border-[#2D5F54] text-[#C6BAA6] ml-6'
                : 'bg-[#1F1524] border-[#5B4933] text-[#E6C7F5] mr-6'
            }`}
          >
            <span className="font-display text-[10px] uppercase text-[#C89B54]">
              {m.role === 'player' ? campaign.profile.name : companion.codeName}:
            </span>{' '}
            {m.text}
          </div>
        ))}
        {sending && <div className="text-[10px] text-[#A39887] italic">…</div>}
      </div>
      <div className="flex items-center gap-2 p-2 border-t border-[#3B322B]">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              send();
            }
          }}
          placeholder="Ask your companion…"
          className="flex-1 min-w-0 px-2.5 py-1.5 bg-[#0F0D12] border border-[#4A3E33] rounded text-xs text-[#EAE1D0] focus:outline-none focus:border-[#D4A44A]"
        />
        <button
          type="button"
          onClick={send}
          disabled={sending}
          className="px-3 py-1.5 bg-[#D4A44A] text-[#0D0B0E] font-display font-bold text-xs uppercase rounded hover:bg-[#E4B860] disabled:opacity-50"
        >
          Send
        </button>
      </div>
    </div>
  );
};
