import React, { useEffect, useState } from 'react';
import { AccusationEmblem } from './FeatureEmblems';

export interface PunishmentCeremonyProps {
  offenderName: string;
  clause: string;
  mode: 'beasts' | 'harsher';
  onDismiss: () => void;
}

/**
 * A short ceremonial overlay shown before the 3D Amphitheaten arena opens, so a
 * family punishment reads as a deliberate Lex ritual rather than a stray fight.
 */
export const PunishmentCeremony: React.FC<PunishmentCeremonyProps> = ({
  offenderName,
  clause,
  mode,
  onDismiss,
}) => {
  const [stage, setStage] = useState<0 | 1>(0);

  useEffect(() => {
    const t = setTimeout(() => setStage(1), 900);
    return () => clearTimeout(t);
  }, []);

  const title = mode === 'beasts' ? 'DAMNATIO AD BESTIAS' : 'SENTENTIA IMPERATORIS';
  const subtitle =
    mode === 'beasts'
      ? 'The accused is cast to the beasts of the Amphitheatrum Atlantidis.'
      : 'The sentence is carried out beyond the Imperator\u2019s own word.';

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[#050407]/92 backdrop-blur-sm px-4">
      <div className="gothic-panel relative max-w-xl w-full rounded-lg overflow-hidden border-[#732B2B] px-8 py-10 text-center space-y-5 shadow-[0_0_80px_rgba(184,50,50,0.35)]">
        <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_50%_0%,rgba(184,50,50,0.22),transparent_60%)]" />

        <div className="relative flex justify-center">
          <div className="w-20 h-20 rounded-full border border-[#8C3B3B] bg-[#1F1215] flex items-center justify-center animate-pulse">
            <AccusationEmblem className="w-9 h-9" />
          </div>
        </div>

        <div className="relative space-y-2">
          <div className="font-mono-num text-[11px] uppercase tracking-[0.35em] text-[#F08E8E]">
            Lex Atlantis · IVSSVM
          </div>
          <h2 className="font-display text-2xl font-bold uppercase tracking-wider text-[#F5DBA0]">
            {title}
          </h2>
          <p className="text-[11px] font-mono-num uppercase text-[#A39887]">{clause}</p>
        </div>

        <div className="relative space-y-2">
          <p className="font-display text-lg text-[#EAE1D0]">{offenderName}</p>
          <p className="text-sm text-[#C6BAA6] leading-relaxed">{subtitle}</p>
          <p className="text-[11px] italic text-[#C89B54]">
            &ldquo;Let the Lex be feared, and let no citizen, nor family, stand beyond it.&rdquo;
          </p>
        </div>

        <button
          type="button"
          disabled={stage === 0}
          onClick={onDismiss}
          className="relative px-6 py-2.5 rounded bg-[#8E2525] text-[#FAF2E4] font-display font-bold text-xs uppercase tracking-[0.2em] hover:bg-[#A82E2E] disabled:opacity-40 transition-colors"
        >
          {stage === 0 ? 'Preparing the sand…' : 'Let the Lex be done'}
        </button>
      </div>
    </div>
  );
};
