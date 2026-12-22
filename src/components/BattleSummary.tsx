import React from 'react';

export interface BattleRoleReveal {
  name: string;
  latin: string;
  verb: string;
  summary: string;
  accent: string;
  duties: Array<{ post: string; title: string }>;
}

export interface BattleSummaryProps {
  victory: boolean;
  xpEarned: number;
  dinariiEarned: number;
  levelBefore: number;
  levelAfter: number;
  skillPointsGained: number;
  newMaxAp: number;
  /** Shown after a won Regula Octava duel: the civic role the sovereign now holds. */
  roleReveal?: BattleRoleReveal | null;
  onDismiss: () => void;
}

/** Post-battle report: XP gained, level-ups, skill points and the new AP total. */
export const BattleSummary: React.FC<BattleSummaryProps> = ({
  victory,
  xpEarned,
  dinariiEarned,
  levelBefore,
  levelAfter,
  skillPointsGained,
  newMaxAp,
  roleReveal = null,
  onDismiss,
}) => {
  const leveled = levelAfter > levelBefore;
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[#050407]/88 backdrop-blur-sm px-4">
      <div className="gothic-panel relative max-w-md w-full rounded-lg overflow-hidden border border-[#D4A44A]/60 px-7 py-8 text-center space-y-4 shadow-[0_0_70px_rgba(212,164,74,0.25)]">
        <div className="font-mono-num text-[11px] uppercase tracking-[0.3em] text-[#C89B54]">
          {victory ? 'Victoria' : 'Clades'}
        </div>
        <h2 className={`font-display text-2xl font-bold uppercase tracking-wider ${victory ? 'text-[#F5DBA0]' : 'text-[#F08E8E]'}`}>
          {victory ? 'Battle Won' : 'Battle Lost'}
        </h2>

        {roleReveal && (
          <div
            data-testid="civic-role-reveal"
            className="rounded-md border-2 bg-[#121018] px-4 py-3 text-left space-y-2"
            style={{ borderColor: roleReveal.accent || '#D4A44A' }}
          >
            <div
              className="font-mono-num text-[10px] uppercase tracking-[0.2em]"
              style={{ color: roleReveal.accent || '#D4A44A' }}
            >
              Citizen sealed · {roleReveal.name} · {roleReveal.latin} · {roleReveal.verb}
            </div>
            <p className="text-[11px] leading-snug text-[#D2C8B6]">{roleReveal.summary}</p>
            <ol className="space-y-1 text-[11px] text-[#EAE1D0]">
              {roleReveal.duties.map((duty) => (
                <li key={duty.post} className="flex gap-2">
                  <span className="font-mono-num text-[9px] uppercase tracking-wider text-[#D4A44A] shrink-0">
                    Post {duty.post}
                  </span>
                  <span>{duty.title}</span>
                </li>
              ))}
            </ol>
            <p className="text-[10px] text-[#7CE0C9]">
              Walk the Civic Quarter · take a role duty at any Civic Post I–III.
            </p>
          </div>
        )}

        <div className="grid grid-cols-2 gap-2 text-left">
          <div className="bg-[#141019] border border-[#4A3E33] rounded p-3">
            <div className="text-[10px] font-mono-num uppercase text-[#A39887]">XP Gained</div>
            <div className="font-mono-num text-lg text-[#7CE0C9]">{xpEarned >= 0 ? '+' : ''}{xpEarned}</div>
          </div>
          <div className="bg-[#141019] border border-[#4A3E33] rounded p-3">
            <div className="text-[10px] font-mono-num uppercase text-[#A39887]">Denarii</div>
            <div className="font-mono-num text-lg text-[#F5DBA0]">{dinariiEarned >= 0 ? '+' : ''}{dinariiEarned}</div>
          </div>
        </div>

        <div className="bg-[#141019] border border-[#4A3E33] rounded p-3 text-left space-y-1">
          <div className="flex items-center justify-between text-[11px] font-mono-num">
            <span className="text-[#A39887]">Level</span>
            <span className="text-[#F5DBA0]">{levelBefore} → {levelAfter}</span>
          </div>
          <div className="flex items-center justify-between text-[11px] font-mono-num">
            <span className="text-[#A39887]">Skill Points</span>
            <span className="text-[#7CE0C9]">+{skillPointsGained}</span>
          </div>
          <div className="flex items-center justify-between text-[11px] font-mono-num">
            <span className="text-[#A39887]">Action Points</span>
            <span className="text-[#F5DBA0]">{newMaxAp}</span>
          </div>
        </div>

        {leveled && (
          <div className="rounded border border-[#D4A44A] bg-[#2D2415] px-3 py-2 text-xs font-display uppercase tracking-wider text-[#F5DBA0]">
            ⬆ Level Up! New skills & more AP are yours to command
          </div>
        )}
        {skillPointsGained > 0 && (
          <p className="text-[11px] text-[#C6BAA6]">Visit the Skills theater to spend your new points.</p>
        )}

        <button
          type="button"
          onClick={onDismiss}
          className="px-6 py-2.5 rounded bg-[#D4A44A] hover:bg-[#E4B860] text-[#0D0B0E] font-display font-bold text-xs uppercase tracking-[0.2em] transition-colors"
        >
          Continue
        </button>
      </div>
    </div>
  );
};
