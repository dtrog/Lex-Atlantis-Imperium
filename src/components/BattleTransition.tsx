import React, { useEffect, useRef } from 'react';

export interface BattleTransitionProps {
  mode: 'enter' | 'exit';
  label: string;
  onDone: () => void;
}

/**
 * FF7-inspired battle swirl: an iris-flash, rotating aether veil and a cut-in
 * title that covers the theater swap. Purely visual — it never owns combat state.
 */
export const BattleTransition: React.FC<BattleTransitionProps> = ({ mode, label, onDone }) => {
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  useEffect(() => {
    const reduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = window.setTimeout(() => onDoneRef.current(), reduced ? 240 : 1080);
    return () => window.clearTimeout(timer);
  }, [mode]);

  const entering = mode === 'enter';

  return (
    <div
      data-testid="battle-transition"
      data-mode={mode}
      aria-hidden="true"
      className="battle-transition pointer-events-none fixed inset-0 z-[95] flex items-center justify-center overflow-hidden bg-[#04060b]"
    >
      <div className="battle-transition-veil absolute inset-0" />
      <div
        className="battle-transition-swirl absolute left-1/2 top-1/2 h-[108vmax] w-[108vmax]"
        style={{
          background:
            'conic-gradient(from 0deg, transparent 0deg, rgba(62,232,210,0.42) 34deg, transparent 68deg, rgba(212,164,74,0.38) 132deg, transparent 176deg, rgba(62,232,210,0.32) 230deg, transparent 284deg, rgba(199,146,232,0.34) 322deg, transparent 360deg)',
        }}
      />
      <div className="battle-transition-bars absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-black/90 to-transparent sm:h-24" />
      <div className="battle-transition-bars absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/90 to-transparent sm:h-24" />

      <div className="battle-transition-title relative z-10 mx-4 max-w-5xl text-center">
        <div className="font-mono-num text-[10px] uppercase tracking-[0.5em] text-[#3EE8D2] sm:text-xs">
          {entering ? 'Tactical field opening' : 'Returning to the city'}
        </div>
        <h2
          className="mt-2 font-display text-4xl font-black uppercase tracking-[0.08em] text-[#F5DBA0] drop-shadow-[0_0_28px_rgba(212,164,74,0.55)] sm:text-6xl md:text-7xl"
          style={{ textShadow: '0 3px 0 #31200d, 0 0 28px rgba(212,164,74,.55)' }}
        >
          {entering ? 'Battle Start' : 'The City Waits'}
        </h2>
        <div className="mx-auto mt-3 h-px w-64 max-w-full bg-gradient-to-r from-transparent via-[#D4A44A] to-transparent" />
        <p className="mt-2 font-display text-sm uppercase tracking-[0.28em] text-[#EAE1D0] sm:text-base">
          {label}
        </p>
      </div>
    </div>
  );
};
