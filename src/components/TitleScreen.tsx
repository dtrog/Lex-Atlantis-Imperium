import React, { useState } from 'react';
import { ASSET_PATHS } from '../game/data';
import { ImperialTitleLockup } from './GothicIcons';
import { FullscreenToggle } from './FullscreenToggle';
import { AetherEclipseOverture } from './AetherEclipseOverture';

interface TitleScreenProps {
  hasSavedCampaign: boolean;
  onStartCampaign: () => void;
  onContinueCampaign: () => void;
  onOpenLoadModal: () => void;
  onCustomize: () => void;
  onStartDemo: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  hasSavedCampaign,
  onStartCampaign,
  onContinueCampaign,
  onOpenLoadModal,
  onCustomize,
  onStartDemo,
}) => {
  const [overtureOpen, setOvertureOpen] = useState(false);
  return (
    <main className="relative w-full h-screen min-h-[640px] overflow-hidden bg-[#0B0A0C] flex items-center">
      {/* Illustrated Key-Art Backdrop */}
      <img
        src={ASSET_PATHS.titleBg}
        alt="Cathedral spires and brass naval bastions of the Atlantis Imperium beneath an eclipsed moon"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover object-center opacity-90 select-none"
      />

      {/* Cyberpunk x Roman Empire Atmospheric Scrim over left negative space */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-r from-[#07080F]/96 via-[#0C0E18]/78 to-transparent"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-[#07080F]/92 via-transparent to-[#0A141B]/45"
      />
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-[#E0B04E]/70 via-[#3EE8D2]/60 to-transparent"
      />

      <FullscreenToggle testId="title-fullscreen-toggle" className="absolute right-4 top-4 z-20 backdrop-blur" />

      {/* Left-Third Title Lockup & Menu */}
      <section className="relative z-10 w-full max-w-2xl px-8 md:px-16 lg:px-20 flex flex-col items-start gap-5 md:gap-7">
        <ImperialTitleLockup />

        <p
          data-testid="title-tagline"
          className="-mt-2 font-display text-[11px] md:text-sm uppercase tracking-[0.3em] text-[#E0B04E]"
        >
          Imperium Atlantis: Beware of the Daughters
        </p>

        <p className="text-[10px] md:text-[11px] italic leading-relaxed text-[#A99F8C] max-w-md border-l-2 border-[#C89B54]/60 pl-3">
          &ldquo;No citizen stands beyond the Lex; no sovereign stands outside the ledger.&rdquo;
          <span className="not-italic text-[10px] uppercase tracking-[0.18em] text-[#7E8798]">
            {' '}
            — Chancery of Markus Vellus, Magister Umbrae
          </span>
        </p>

        <p className="text-[#D9D4C8] text-sm md:text-lg leading-relaxed max-w-md font-normal">
          A work of dystopian satire — the Imperium is the warning, not the ideal. A neo-Roman
          cyberpunk imperium of authoritarian law, gladiator arenas, dynastic intrigue, and
          co-existence between citizens and autonomous Successor AIs.
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            data-start="true"
            onClick={onStartCampaign}
            className="px-7 py-3.5 bg-[#E0B04E] text-[#090A10] font-display font-bold text-sm tracking-wider uppercase rounded hover:bg-[#F0C468] active:scale-[0.98] transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3EE8D2] whitespace-nowrap shrink-0 shadow-[0_6px_26px_rgba(224,176,78,0.32)]"
          >
            Enter Imperium
          </button>

          <button
            type="button"
            onClick={onCustomize}
            className="px-6 py-3.5 bg-[#121622]/95 text-[#EAE5D8] border border-[#3EE8D2]/50 font-display font-semibold text-sm tracking-wider uppercase rounded hover:border-[#3EE8D2] hover:text-[#7CF4E3] transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            Customize Citizen
          </button>

          <button
            type="button"
            onClick={onOpenLoadModal}
            className="px-5 py-3.5 bg-[#17131D]/90 text-[#F5DBA0] border border-[#6E5327] font-display font-semibold text-sm tracking-wider uppercase rounded hover:border-[#E0B04E] transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            Load Ledger
          </button>

          <button
            type="button"
            data-testid="title-demo-btn"
            onClick={onStartDemo}
            className="px-5 py-3.5 bg-[#0F1E1B]/90 text-[#7CE0C9] border border-[#3DA68F]/50 font-display font-semibold text-sm tracking-wider uppercase rounded hover:border-[#3DA68F] hover:text-[#96F8EA] transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            Watch Demo &amp; Test
          </button>

          <button
            type="button"
            data-testid="title-aether-overture-btn"
            onClick={() => setOvertureOpen(true)}
            className="px-5 py-3.5 bg-[#161B26]/95 text-[#F5DBA0] border border-[#E0B04E]/60 font-display font-semibold text-sm tracking-wider uppercase rounded hover:border-[#F0C468] hover:text-[#FFF4D6] transition-colors duration-150 whitespace-nowrap shrink-0 shadow-[0_0_24px_rgba(62,232,210,0.12)]"
          >
            <span aria-hidden="true" className="mr-1.5 text-[#3EE8D2]">◈</span>
            Aether Eclipse Overture
          </button>

          {hasSavedCampaign && (
            <button
              type="button"
              onClick={onContinueCampaign}
              className="px-4 py-3.5 text-[#3EE8D2] hover:text-[#96F8EA] font-display font-semibold text-xs tracking-wider uppercase underline underline-offset-4 transition-colors duration-150 whitespace-nowrap shrink-0"
            >
              Quick Resume
            </button>
          )}
        </div>

        <p className="-mt-5 text-xs text-[#9EA4B3] leading-relaxed max-w-md">
          Starts with a default citizen — Customize Citizen to choose traits, lineage, and moral compass.
        </p>
      </section>

      {/* Single flat control-hint line in bottom safe margin */}
      <footer className="absolute bottom-5 inset-x-0 z-10 px-8 md:px-16 lg:px-20 flex items-center justify-between gap-4 text-xs text-[#9EA4B3] tracking-wide">
        <span>Enter / Space Start · Click a button to act · 1–4 Tactical Skills · Esc Pause</span>
        <div className="flex items-center gap-4">
          <span className="hidden md:inline text-[#E0B04E]/90 tracking-[0.18em]">
            A WORK OF DYSTOPIAN SATIRE
          </span>
          <span className="hidden sm:inline font-mono-num text-[#3EE8D2]/80">NEO-ROMA // LEX ATLANTIS VOL. 0–XIX</span>
        </div>
      </footer>

      {overtureOpen && (
        <AetherEclipseOverture
          onClose={() => setOvertureOpen(false)}
          onEnterImperium={() => {
            setOvertureOpen(false);
            onStartCampaign();
          }}
        />
      )}
    </main>
  );
};