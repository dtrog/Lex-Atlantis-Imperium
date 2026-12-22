import React, { useEffect, useState } from 'react';
import { DiceEmblem } from './FeatureEmblems';

/**
 * LuckDie — the visible face of an already-committed game roll. The engine
 * remains the source of truth: this only tumbles for 1.45 s and lands on the
 * exact face it was handed. Under prefers-reduced-motion it lands immediately.
 */
export interface LuckDieProps {
  face: number;
  sides?: number;
  thresholdPct?: number;
  thresholdLabel?: string;
  outcomeLabel?: string;
  rollKey?: string | number;
  testId?: string;
  animate?: boolean;
  className?: string;
}

export const LuckDie: React.FC<LuckDieProps> = ({
  face,
  sides = 100,
  thresholdPct,
  thresholdLabel,
  outcomeLabel,
  rollKey,
  testId = 'luck-die',
  animate = true,
  className = '',
}) => {
  const finalFace = Math.max(0, Math.min(sides, Math.round(face)));
  const reduced =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [rolling, setRolling] = useState<boolean>(() => animate && !reduced);
  const [shown, setShown] = useState<number>(finalFace);

  useEffect(() => {
    const still =
      typeof window === 'undefined' ||
      !animate ||
      (typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    if (still) {
      setRolling(false);
      setShown(finalFace);
      return;
    }
    let tick = 0;
    setRolling(true);
    setShown(finalFace);
    const interval = window.setInterval(() => {
      tick += 1;
      setShown(1 + ((finalFace + tick * 37) % sides));
    }, 68);
    const stop = window.setTimeout(() => {
      window.clearInterval(interval);
      setShown(finalFace);
      setRolling(false);
    }, 1450);
    return () => {
      window.clearInterval(interval);
      window.clearTimeout(stop);
    };
  }, [finalFace, sides, rollKey, animate]);

  const outcome = outcomeLabel?.trim().toUpperCase();
  const threshold =
    thresholdLabel ??
    (typeof thresholdPct === 'number' && Number.isFinite(thresholdPct) ? `${Math.round(thresholdPct)} needed` : undefined);

  return (
    <div
      data-testid={testId}
      data-rolling={rolling ? 'true' : 'false'}
      data-face={finalFace}
      data-sides={sides}
      data-threshold={typeof thresholdPct === 'number' ? thresholdPct : undefined}
      data-outcome={outcome || undefined}
      aria-label={`D${sides} luck check: ${finalFace} rolled${threshold ? `, ${threshold}` : ''}${outcome ? `, ${outcome}` : ''}`}
      className={`flex items-center gap-2.5 text-left ${className}`}
    >
      <style>{`
        @keyframes luckDieTumble {
          0% { transform: rotate(-9deg) scale(.96); filter: brightness(.92); }
          35% { transform: rotate(14deg) scale(1.1); filter: brightness(1.18); }
          70% { transform: rotate(-16deg) scale(1.02); filter: brightness(1.03); }
          100% { transform: rotate(9deg) scale(.97); filter: brightness(.94); }
        }
        @keyframes luckDieLand {
          0% { transform: scale(1.3) rotate(-8deg); filter: brightness(1.4); }
          60% { transform: scale(.95) rotate(2deg); }
          100% { transform: scale(1) rotate(0deg); filter: brightness(1); }
        }
      `}</style>
      <div className="shrink-0" style={{ animation: rolling ? 'luckDieTumble 320ms linear infinite' : 'luckDieLand 460ms cubic-bezier(.2,.9,.3,1.2) both' }}>
        {rolling ? (
          <DiceEmblem className="h-[50px] w-[50px]" />
        ) : (
          <svg viewBox="0 0 64 64" className="h-[50px] w-[50px]" aria-hidden="true">
            <polygon
              points="32,2 54,10 62,32 54,54 32,62 10,54 2,32 10,10"
              fill="#141019"
              stroke="#D4A44A"
              strokeWidth="2"
            />
            <polygon points="32,8 50,14 56,32 49,48 32,56 15,48 8,32 14,14" fill="none" stroke="#6D5126" strokeWidth="1" />
            <text
              x="32"
              y="39"
              textAnchor="middle"
              fontFamily="Georgia, 'Times New Roman', serif"
              fontWeight="700"
              fontSize={finalFace >= 100 ? 17 : 23}
              fill="#F5DBA0"
            >
              {finalFace}
            </text>
          </svg>
        )}
      </div>
      <div className="min-w-0">
        <div className="font-mono-num text-[9px] uppercase tracking-[0.2em] text-[#C89B54]">D{sides} · luck check</div>
        <div className="font-display text-[20px] leading-tight text-[#F5DBA0]" data-testid={`${testId}-face`}>
          {rolling ? '…' : finalFace}<span className="ml-1 text-[11px] text-[#A39887]">/ {sides}</span>
        </div>
        <div className="mt-0.5 font-mono-num text-[9px] uppercase tracking-[0.1em] text-[#A39887]">
          {threshold ?? (rolling ? 'the die is in the air' : 'the ledger remembers')}
        </div>
        {outcome && (
          <div
            data-testid={`${testId}-outcome`}
            className="mt-1 inline-block rounded border px-1.5 py-0.5 font-mono-num text-[9px] uppercase tracking-[0.16em]"
            style={{ color: outcome === 'CAUGHT' || outcome === 'BACKFIRED' || outcome === 'FAILURE' ? '#F08E8E' : '#7CE0C9', borderColor: 'currentColor' }}
          >
            {outcome}
          </div>
        )}
      </div>
      <span className="sr-only" aria-live="polite">
        {rolling ? `Rolling a d${sides}.` : `The d${sides} landed on ${finalFace} of ${sides}.`}
      </span>
    </div>
  );
};

export default LuckDie;