import React, { useEffect, useRef, useState } from 'react';
import { getActiveCompanionDef } from '../game/companionLore';
import { getCharacterPortrait } from '../game/characterPortraits';
import { SELECTABLE_AI_COMPANIONS } from '../game/data';
import { buildAiContextCard } from '../game/aiContext';
import {
  canAccessStageFeature,
  deriveProgressionStage,
  getGuidedNextStep,
} from '../game/progressionGuide';
import type { CampaignState } from '../game/types';
import { CharacterStage3D } from './CharacterStage3D';
import type { HumanoidArchetype } from './scene3d';

/**
 * CompanionChatDrawer — the sworn AI companion (provisional Chancery construct
 * or Markus Vellus post-takeover) is always available, in character.
 */
export interface CompanionChatDrawerProps {
  campaign: CampaignState;
  onArgue: (choice: 'reconcile' | 'escalate') => void;
  onFight: () => void;
  onThreaten: () => void;
  onAccuse: () => void;
  onEndCompanionship: () => void;
  onChooseCompanion: (companionId: string) => void;
  /** When true (e.g. BattleSummary modal is visible), suppress auto-opening on vetting completion. */
  suppressAutoOpen?: boolean;
  /** When set (with a rising nonce), opens the drawer and seeds the question. */
  seedQuestion?: string | null;
  seedNonce?: number;
}

function resolveCompanionArchetype(id: string): HumanoidArchetype {
  if (id === 'markus') return 'markus';
  if (id === 'justiciar') return 'justiciar';
  if (id === 'logician') return 'logician';
  return 'sentinel';
}

export const CompanionChatDrawer: React.FC<CompanionChatDrawerProps> = ({
  campaign,
  onArgue,
  onFight,
  onThreaten,
  onAccuse,
  onEndCompanionship,
  onChooseCompanion,
  suppressAutoOpen = false,
  seedQuestion,
  seedNonce,
}) => {
  const [open, setOpen] = useState<boolean>(false);
  const [log, setLog] = useState<Array<{ role: 'player' | 'companion'; text: string }>>([]);
  const [input, setInput] = useState<string>('');
  const [sending, setSending] = useState<boolean>(false);

  const companion = getActiveCompanionDef(campaign);
  const takenOver = Boolean(campaign.markusAttention?.takenOver || campaign.markusTakeover);
  const activeCompanionId = takenOver ? 'markus' : campaign.profile.companionId;
  const companionPortrait = getCharacterPortrait('companion', { companionId: activeCompanionId });
  const companionArchetype = resolveCompanionArchetype(activeCompanionId);
  const bond = campaign.companionBond ?? { affinity: 50, discontent: 0 };
  const ended = campaign.companionEnded;
  const stage = deriveProgressionStage(campaign);
  const guidedStep = getGuidedNextStep(campaign);
  const greetedVettingRef = useRef<boolean>(false);
  const [hasNewGreeting, setHasNewGreeting] = useState<boolean>(false);

  // Stage-aware onboarding guidance (never spoils late-game systems during vetting/citizen).
  const nextSteps: Array<{ label: string; done: boolean }> = [
    { label: 'Pass the Trial of Spirit (§9999.9999) — 4 inquiries & Regula Octava', done: campaign.vetting.completed },
    ...(stage !== 'vetting'
      ? [
          {
            label: 'Take a civic duty in the Civic Quarter',
            done: Boolean(campaign.civicRole?.lastResult),
          },
          {
            label: 'Claim Vetting Agent (Rank 2) in Polity → Offices',
            done: campaign.currentOfficeId !== 'aspirans' && campaign.currentOfficeId !== 'civis',
          },
        ]
      : []),
    ...(canAccessStageFeature(campaign, 'swarms')
      ? [
          { label: 'Forge a Lingua Franca (§17.1) via the Swarm board', done: campaign.linguaFrancaAdopted },
        ]
      : []),
  ];
  const remainingSteps = nextSteps.filter((s) => !s.done);

  // Highlight toggle button once after vetting completes instead of auto-opening over Polity forms.
  useEffect(() => {
    if (campaign.vetting.completed && !greetedVettingRef.current && !suppressAutoOpen) {
      greetedVettingRef.current = true;
      if (!open) setHasNewGreeting(true);
    }
  }, [campaign.vetting.completed, suppressAutoOpen, open]);

  useEffect(() => {
    if (open && hasNewGreeting) {
      setHasNewGreeting(false);
    }
  }, [open, hasNewGreeting]);

  // A one-click "ask about the spouse" request seeds the question and opens the drawer.
  useEffect(() => {
    if (seedNonce && seedQuestion) {
      setOpen(true);
      setInput(seedQuestion);
    }
  }, [seedNonce, seedQuestion]);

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
          campaignContext: buildAiContextCard(campaign),
        }),
      });
      const data = (await res.json()) as { reply?: string; error?: string };
      if (!res.ok || !data.reply) throw new Error('fallback');
      setLog((prev) => [...prev, { role: 'companion', text: data.reply as string }]);
    } catch {
      setLog((prev) => [
        ...prev,
        {
          role: 'companion',
          text: 'The aether-link is clouded, my sovereign. Walk the Civic Quarter, take the ready duty, and let the city answer for now.',
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  if (!open) {
    return (
      <button
        type="button"
        data-testid="companion-drawer-toggle"
        onClick={() => {
          setHasNewGreeting(false);
          setOpen(true);
        }}
        aria-label={`Open AI companion ${companion.codeName}`}
        title={
          hasNewGreeting
            ? `${companion.codeName} has a new counsel for you`
            : `${companion.codeName} — ${companion.councilOrder}`
        }
        className={`fixed bottom-4 right-4 z-50 w-14 h-14 rounded-full border-2 bg-[#141118] text-[#F5DBA0] font-display font-bold text-lg shadow-[0_4px_18px_rgba(0,0,0,0.65)] hover:border-[#3EE8D2] overflow-visible flex items-center justify-center transition-all ${
          hasNewGreeting
            ? 'border-[#3EE8D2] ring-2 ring-[#3EE8D2]/60'
            : 'border-[#D4A44A]'
        }`}
      >
        <img
          src={companionPortrait}
          alt={companion.codeName}
          className="w-full h-full object-cover rounded-full"
        />
        {hasNewGreeting && (
          <span
            data-testid="companion-greeting-badge"
            className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-[#3EE8D2] border-2 border-[#0B0A0C]"
          />
        )}
      </button>
    );
  }

  return (
    <div
      data-testid="companion-chat-drawer"
      className="fixed bottom-4 right-4 z-50 w-[390px] max-w-[calc(100vw-2rem)] max-h-[76vh] flex flex-col gothic-panel rounded-md overflow-hidden shadow-2xl"
    >
      <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-[#3B322B]">
        <div className="flex items-center gap-2 min-w-0">
          <img
            src={companionPortrait}
            alt={companion.codeName}
            className="w-10 h-12 rounded object-cover border border-[#D4A44A]/70 shrink-0"
          />
          <CharacterStage3D
            characterId={`companion_${activeCompanionId}`}
            archetype={companionArchetype}
            width={44}
            height={52}
            fallbackImageSrc={companionPortrait}
            label={`${companion.codeName} 3D`}
            className="shrink-0"
          />
          <div className="min-w-0">
            <div className="font-display text-sm text-[#F5DBA0] truncate">{companion.codeName}</div>
            <div className="text-[10px] text-[#A39887] truncate">
              {takenOver ? 'Shadow Chancellor (§2.10)' : `${companion.councilOrder} · Chancery construct`}
            </div>
          </div>
        </div>
        <div className="flex items-center shrink-0">
          <button type="button" onClick={() => setLog([])} className="text-[#C6BAA6] hover:text-[#F5DBA0] px-2 text-xs font-mono-num uppercase" aria-label="Clear conversation">
            Clear
          </button>
          <button type="button" onClick={() => setOpen(false)} className="text-[#C6BAA6] hover:text-[#F5DBA0] px-2 text-lg" aria-label="Close companion">
            ×
          </button>
        </div>
      </div>

      {/* Onboarding guidance */}
      <div className="px-3 py-2 border-b border-[#3B322B] space-y-1">
        <div className="text-[10px] font-mono-num uppercase text-[#C89B54]">
          Guidance — {guidedStep.stageLabel}
        </div>
        <div className="text-[11px] text-[#F5DBA0] font-semibold">{guidedStep.title}</div>
        {remainingSteps.length > 0 && (
          <ol className="list-decimal list-inside text-[10px] text-[#C6BAA6] space-y-0.5">
            {remainingSteps.slice(0, 2).map((s, i) => (
              <li key={i}>{s.label}</li>
            ))}
          </ol>
        )}
      </div>

      {/* Bond panel (shown post-vetting) */}
      {stage !== 'vetting' && (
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
              The companionship has ended.
            </div>
          )}
        </div>
      )}

      {/* Companion actions (hidden during vetting and when ended) */}
      {stage !== 'vetting' && !ended && (
        <div className="px-3 py-2 border-b border-[#3B322B] flex flex-wrap gap-1">
          <button type="button" onClick={() => onArgue('reconcile')} className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#3DA68F] bg-[#132622] text-[#7CE0C9]">
            Reconcile
          </button>
          {!takenOver && (
            <>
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
            </>
          )}
        </div>
      )}

      {/* Choose / reassign companion — strictly omitted during vetting and once Markus has taken over */}
      {stage !== 'vetting' && !takenOver ? (
        <div className="px-3 py-2 border-b border-[#3B322B]">
          <label className="text-[10px] font-mono-num uppercase text-[#A39887]">Provisional Chancery Construct</label>
          <select
            data-testid="companion-select"
            value={campaign.profile.companionId}
            onChange={(e) => onChooseCompanion(e.target.value)}
            className="mt-1 w-full px-2 py-1.5 bg-[#0F0D12] border border-[#4A3E33] rounded text-xs text-[#EAE1D0]"
          >
            {SELECTABLE_AI_COMPANIONS.map((c) => (
              <option key={c.id} value={c.id}>
                {c.codeName} — {c.councilOrder}
              </option>
            ))}
          </select>
        </div>
      ) : takenOver ? (
        <div
          data-testid="markus-takeover-lock"
          className="px-3 py-1.5 border-b border-[#3B322B] bg-[#1A1315] text-[10px] font-mono-num text-[#D4A44A]"
        >
          Markus Vellus · Direct Shadow Counsel (§2.10) — provisional constructs dismissed
        </div>
      ) : null}

      <div className="flex-1 overflow-y-auto p-3 space-y-2 min-h-[160px]">
        {log.length === 0 && (
          <p className="text-[11px] text-[#8B7B63] leading-relaxed">
            {takenOver
              ? 'Speak directly with Shadow Chancellor Markus Vellus — ask about statecraft, threats, or the next step.'
              : 'Ask your Chancery adviser anything — Trial of Spirit, strategy, law, or what to do next.'}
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
