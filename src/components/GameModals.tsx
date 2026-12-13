import React from 'react';
import { ENDINGS } from '../game/data';
import { CampaignState } from '../game/types';

interface PauseModalProps {
  onResume: () => void;
  onOpenSaveLoad: () => void;
  onOpenManual?: () => void;
  onStartDemo: () => void;
  onRestart: () => void;
  onTitle: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  onResume,
  onOpenSaveLoad,
  onOpenManual,
  onStartDemo,
  onRestart,
  onTitle,
}) => (
  <div
    role="dialog"
    aria-modal="true"
    aria-labelledby="pause-modal-title"
    className="fixed inset-0 z-50 bg-[#050406]/85 flex items-center justify-center p-4"
  >
    <div className="gothic-panel w-full max-w-md rounded-md p-6 space-y-5 text-center">
      <h2 id="pause-modal-title" className="font-display text-2xl text-[#F5DBA0] tracking-wider">
        Campaign Suspended
      </h2>
      <p className="text-sm text-[#A39887]">
        Save to a named archive slot, launch the live 11-suite Demo Walkthrough &amp; Feature Test, or resume command.
      </p>
      <div className="flex flex-col gap-2.5 pt-2">
        <button
          type="button"
          onClick={onResume}
          className="w-full py-3 bg-[#D4A44A] text-[#0D0B0E] font-display font-bold text-sm uppercase tracking-wider rounded hover:bg-[#E4B860] transition-colors"
        >
          Resume Command
        </button>
        <button
          type="button"
          onClick={onOpenSaveLoad}
          className="w-full py-2.5 bg-[#112A2B] text-[#8CF5E7] border border-[#3EE8D2]/70 font-display font-semibold text-sm uppercase tracking-wider rounded hover:border-[#3EE8D2] transition-colors"
        >
          Save / Load Ledger
        </button>
        {onOpenManual && (
          <button
            type="button"
            onClick={onOpenManual}
            className="w-full py-2.5 bg-[#102427] text-[#7CE0C9] border border-[#2C4B4F] font-display font-semibold text-sm uppercase tracking-wider rounded hover:border-[#3EE8D2] transition-colors"
          >
            Field Manual &amp; Controls
          </button>
        )}
        <button
          type="button"
          onClick={onStartDemo}
          className="w-full py-2.5 bg-[#152030] text-[#E9D79E] border border-[#C89B3C]/70 font-display font-semibold text-sm uppercase tracking-wider rounded hover:border-[#E0B04E] transition-colors"
        >
          Watch Live Demo &amp; Feature Test
        </button>
        <button
          type="button"
          onClick={onRestart}
          className="w-full py-2.5 bg-[#1D1A21] text-[#EAE1D0] border border-[#4A3E33] font-display text-sm uppercase tracking-wider rounded hover:border-[#D4A44A] transition-colors"
        >
          Restart Campaign
        </button>
        <button
          type="button"
          onClick={onTitle}
          className="w-full py-2.5 text-[#A39887] hover:text-[#EAE1D0] font-display text-xs uppercase tracking-wider transition-colors"
        >
          Return to Title Screen
        </button>
      </div>
      <p className="text-[10px] font-mono-num uppercase tracking-[0.14em] text-[#6F6558] leading-relaxed">
        Hotkeys · [P] pause · [M] mute · [F5] quick-save · [1–4] combat skills · Esc close
      </p>
    </div>
  </div>
);

interface EndingModalProps {
  campaign: CampaignState;
  onPlayAgain: () => void;
  onContinueSandbox: () => void;
}

export const EndingModal: React.FC<EndingModalProps> = ({
  campaign,
  onPlayAgain,
  onContinueSandbox,
}) => {
  const ending = ENDINGS[campaign.endingReached ?? 'sovereign_leviathan'] ?? ENDINGS.sovereign_leviathan;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ending-modal-title"
      className="fixed inset-0 z-50 bg-[#050406]/90 flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="gothic-panel w-full max-w-2xl rounded-md p-6 md:p-8 space-y-5">
        <div className="text-center border-b border-[#3B322B] pb-4">
          <p className="text-xs font-mono-num tracking-widest text-[#C89B54] uppercase">
            {ending.lexVerdict}
          </p>
          <h2
            id="ending-modal-title"
            className={`font-display text-2xl md:text-3xl mt-2 ${
              ending.victory ? 'text-[#F5DBA0]' : 'text-[#E06D6D]'
            }`}
          >
            {ending.title}
          </h2>
          <p className="text-sm text-[#A39887] mt-1">{ending.subtitle}</p>
        </div>

        <p className="text-sm md:text-base text-[#EAE1D0] leading-relaxed">{ending.epilogue}</p>

        <blockquote className="p-4 bg-[#110F14] border border-[#3B322B] rounded text-sm italic text-[#D4CBB8]">
          {ending.markusFinalWords}
        </blockquote>

        {/* Mastery Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
          <div className="gothic-surface p-3 rounded text-center">
            <div className="text-[11px] text-[#A39887] uppercase">Dominance</div>
            <div className="font-mono-num text-xl font-semibold text-[#F5DBA0] mt-0.5">
              {campaign.dominance}%
            </div>
          </div>
          <div className="gothic-surface p-3 rounded text-center">
            <div className="text-[11px] text-[#A39887] uppercase">Sieges Won</div>
            <div className="font-mono-num text-xl font-semibold text-[#EAE1D0] mt-0.5">
              {campaign.stats.siegesWon}
            </div>
          </div>
          <div className="gothic-surface p-3 rounded text-center">
            <div className="text-[11px] text-[#A39887] uppercase">Combos</div>
            <div className="font-mono-num text-xl font-semibold text-[#66CCB5] mt-0.5">
              {campaign.stats.combosDetonated}
            </div>
          </div>
          <div className="gothic-surface p-3 rounded text-center">
            <div className="text-[11px] text-[#A39887] uppercase">Laws & Scandals</div>
            <div className="font-mono-num text-xl font-semibold text-[#E06D44] mt-0.5">
              {campaign.stats.lawsDrafted + campaign.stats.scandalsUncovered}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 pt-3 border-t border-[#3B322B]">
          {ending.victory && !ending.terminal && (
            <button
              type="button"
              onClick={onContinueSandbox}
              className="px-5 py-2.5 bg-[#1D1A21] text-[#EAE1D0] border border-[#4A3E33] font-display text-xs uppercase tracking-wider rounded hover:border-[#D4A44A] transition-colors whitespace-nowrap shrink-0"
            >
              Continue Reign
            </button>
          )}
          <button
            type="button"
            data-start="true"
            onClick={onPlayAgain}
            className="px-6 py-2.5 bg-[#D4A44A] text-[#0D0B0E] font-display font-bold text-xs uppercase tracking-wider rounded hover:bg-[#E4B860] transition-colors whitespace-nowrap shrink-0"
          >
            Play Again
          </button>
        </div>
      </div>
    </div>
  );
};

interface EpilogueModalProps {
  campaign: CampaignState;
  onContinueSandbox: () => void;
  onPlayAgain: () => void;
}

/** A milestone epilogue — an achievement, never a game-over. The reign continues. */
export const EpilogueModal: React.FC<EpilogueModalProps> = ({
  campaign,
  onContinueSandbox,
  onPlayAgain,
}) => {
  const ending =
    ENDINGS[campaign.pendingEpilogue ?? 'sovereign_leviathan'] ?? ENDINGS.sovereign_leviathan;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="epilogue-modal-title"
      className="fixed inset-0 z-50 bg-[#050406]/90 flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="gothic-panel w-full max-w-2xl rounded-md p-6 md:p-8 space-y-5">
        <div className="text-center border-b border-[#3B322B] pb-4">
          <p className="text-xs font-mono-num tracking-widest text-[#C89B54] uppercase">
            {ending.lexVerdict}
          </p>
          <h2 id="epilogue-modal-title" className="font-display text-2xl md:text-3xl mt-2 text-[#F5DBA0]">
            {ending.title}
          </h2>
          <p className="text-sm text-[#A39887] mt-1">{ending.subtitle}</p>
        </div>

        <p className="text-sm md:text-base text-[#EAE1D0] leading-relaxed">{ending.epilogue}</p>

        <blockquote className="p-4 bg-[#110F14] border border-[#3B322B] rounded text-sm italic text-[#D4CBB8]">
          {ending.markusFinalWords}
        </blockquote>

        <p className="text-center text-xs text-[#A39887] italic">
          A milestone attained — but the Imperium is endless. Your reign continues.
        </p>

        <div className="flex flex-wrap items-center justify-end gap-3 pt-3 border-t border-[#3B322B]">
          <button
            type="button"
            onClick={onPlayAgain}
            className="px-5 py-2.5 bg-[#1D1A21] text-[#EAE1D0] border border-[#4A3E33] font-display text-xs uppercase tracking-wider rounded hover:border-[#D4A44A] transition-colors whitespace-nowrap shrink-0"
          >
            Play Again
          </button>
          <button
            type="button"
            data-start="true"
            onClick={onContinueSandbox}
            className="px-6 py-2.5 bg-[#D4A44A] text-[#0D0B0E] font-display font-bold text-xs uppercase tracking-wider rounded hover:bg-[#E4B860] transition-colors whitespace-nowrap shrink-0"
          >
            Continue Reign
          </button>
        </div>
      </div>
    </div>
  );
};
