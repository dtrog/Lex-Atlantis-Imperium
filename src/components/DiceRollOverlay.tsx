import React, { useEffect, useState } from 'react';
import { DiceEmblem } from './FeatureEmblems';
import { rollToFace } from '../game/diceRoll';

/**
 * DiceRollOverlay — a short animated dice roll that reveals a deterministic
 * result. Pure presentation: the engine already committed the outcome; this
 * merely dramatises the roll before the result lands.
 */
export interface DiceRollOverlayProps {
  title: string;
  result: number; // 0..1
  sides: number; // 6, 20, 100, …
  onClose: () => void;
}

const DieFace: React.FC<{ face: number }> = ({ face }) => (
  <div className="w-16 h-16 rounded-lg border-2 border-[#C89B54] bg-[#0F0D12] flex items-center justify-center font-display font-bold text-2xl text-[#F5DBA0] shadow-[0_0_18px_rgba(200,155,84,0.25)]">
    {face}
  </div>
);

export const DiceRollOverlay: React.FC<DiceRollOverlayProps> = ({ title, result, sides, onClose }) => {
  const [rolling, setRolling] = useState<boolean>(true);
  const face = rollToFace(result, sides);

  useEffect(() => {
    setRolling(true);
    const t = setTimeout(() => setRolling(false), 1300);
    return () => clearTimeout(t);
  }, [result, sides]);

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 backdrop-blur-sm"
      role="dialog"
      aria-label="Dice roll"
      onClick={onClose}
    >
      <style>{`@keyframes diceRollSpin { 0% { transform: rotate(0deg) scale(1); } 50% { transform: rotate(180deg) scale(1.18); } 100% { transform: rotate(360deg) scale(1); } }`}</style>
      <div className="gothic-panel rounded-lg p-6 w-[280px] text-center space-y-4" onClick={(e) => e.stopPropagation()}>
        <div className="font-display text-sm uppercase tracking-wider text-[#C89B54]">{title}</div>
        <div className="flex items-center justify-center h-24">
          <div style={rolling ? { animation: 'diceRollSpin 0.32s linear infinite' } : undefined} className="w-16 h-16">
            {rolling ? <DiceEmblem className="w-16 h-16" /> : <DieFace face={face} />}
          </div>
        </div>
        <div className="font-mono-num text-lg text-[#F5DBA0]">
          {rolling ? '…' : `${face} / ${sides}`}
        </div>
        {!rolling && (
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded bg-[#D4A44A] text-[#0D0B0E] font-display font-bold text-xs uppercase hover:bg-[#E4B860]"
          >
            Continue
          </button>
        )}
      </div>
    </div>
  );
};
