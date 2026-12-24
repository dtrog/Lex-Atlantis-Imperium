import React from 'react';
import type { FirstBloodAftermath } from '../game/strategyEngine';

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
  /** Shown after a Mädchen spectacle bout: the settlement's heir-side story (read-only). */
  aftermath?: FirstBloodAftermath | null;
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
  aftermath = null,
  onDismiss,
}) => {
  const leveled = levelAfter > levelBefore;
  const verdictLabel: Record<FirstBloodAftermath['verdict'], string> = {
    slay: 'Thumb down',
    spare: 'Thumb up',
    humiliate: 'Thumb sideways',
    none: 'No thumb given',
  };
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[#050407]/88 backdrop-blur-sm px-4">
      <div className="gothic-panel relative max-w-md w-full max-h-[92vh] overflow-y-auto rounded-lg border border-[#D4A44A]/60 px-7 py-8 text-center space-y-4 shadow-[0_0_70px_rgba(212,164,74,0.25)]">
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

        {aftermath && (
          <div
            data-testid="firstblood-aftermath"
            className="rounded-md border border-[#D4A44A]/60 bg-[#121018] px-4 py-3 text-left space-y-2"
          >
            <div className="flex flex-wrap items-center justify-between gap-1">
              <span className="font-mono-num text-[10px] uppercase tracking-[0.2em] text-[#D4A44A]">
                Mädchen · Ludi Unterkind
              </span>
              <span
                data-testid="firstblood-aftermath-verdict"
                className="font-mono-num text-[9px] uppercase tracking-[0.16em] text-[#C6BAA6]"
              >
                {aftermath.victory ? 'Victory' : 'Defeat'} · {aftermath.victory ? verdictLabel[aftermath.verdict] : 'Fallen'}
              </span>
            </div>
            {aftermath.briefing && (
              <p className="text-[11px] leading-snug text-[#D2C8B6]">{aftermath.briefing}</p>
            )}
            <p className="text-[10px] text-[#A39887]">{aftermath.verdictLine}</p>
            <div
              data-testid="firstblood-aftermath-seal"
              className="rounded border border-[#D4A44A]/40 bg-[#2D2415]/60 px-3 py-2 space-y-0.5"
            >
              {aftermath.firstBloodSealed ? (
                <>
                  <div className="font-display text-[11px] uppercase tracking-[0.18em] text-[#F5DBA0]">
                    First Blood sealed{aftermath.firstBloodCycle !== null ? ` · cycle ${aftermath.firstBloodCycle}` : ''}
                  </div>
                  <div className="text-[10px] leading-snug text-[#C6BAA6]">
                    {aftermath.firstBloodSealedNow
                      ? `${aftermath.fighterName} drew first blood against ${aftermath.victimName}, the male Unterkind.`
                      : `${aftermath.fighterName} already holds First Blood; this bout feeds the ledger.`}
                  </div>
                </>
              ) : (
                <div className="font-display text-[11px] uppercase tracking-[0.18em] text-[#D2C8B6]">
                  {aftermath.victory ? 'First Blood still awaits the male Unterkind' : 'First Blood was not sealed on this sand'}
                </div>
              )}
            </div>
            <dl className="grid grid-cols-3 gap-2 text-[10px]">
              <div>
                <dt className="font-mono-num uppercase tracking-wider text-[#A39887]">Heir XP Gained</dt>
                <dd data-testid="firstblood-aftermath-heir-xp" className="font-mono-num text-base text-[#7CE0C9]">
                  +{aftermath.heirXpGained}
                </dd>
                <dd className="text-[9px] leading-tight text-[#A39887]">
                  {aftermath.fighterName} · Lv {aftermath.heirLevelBefore} → {aftermath.heirLevelAfter}
                </dd>
              </div>
              <div>
                <dt className="font-mono-num uppercase tracking-wider text-[#A39887]">Bloodlust</dt>
                <dd className="font-mono-num text-base text-[#F5DBA0]">{aftermath.bloodlustAfter}/100</dd>
                <dd className="text-[9px] leading-tight text-[#A39887]">
                  {aftermath.bloodlustBefore} → {aftermath.bloodlustAfter} ({aftermath.bloodlustGained >= 0 ? '+' : ''}{aftermath.bloodlustGained})
                </dd>
              </div>
              <div data-testid="firstblood-aftermath-ladder">
                <dt className="font-mono-num uppercase tracking-wider text-[#A39887]">Blood Rites</dt>
                <dd className="font-mono-num text-base text-[#F5DBA0]">
                  {aftermath.ladderAfter}/{aftermath.ladderTotal} sealed
                </dd>
                <dd className="text-[9px] leading-tight text-[#A39887]">
                  {aftermath.nextRiteTitle ? `Next: ${aftermath.nextRiteTitle}` : 'Ladder complete'}
                </dd>
              </div>
            </dl>
            {aftermath.nextRiteRequirementLine && (
              <p data-testid="firstblood-aftermath-next-rite" className="text-[10px] leading-snug text-[#C6BAA6]">
                {aftermath.nextRiteTitle ? `${aftermath.nextRiteTitle} — ` : ''}
                {aftermath.nextRiteRequirementLine}
              </p>
            )}
          </div>
        )}

        <div className="grid grid-cols-2 gap-2 text-left">
          <div className="bg-[#141019] border border-[#4A3E33] rounded p-3">
            <div className="text-[10px] font-mono-num uppercase text-[#A39887]">
              {aftermath ? 'Heir XP Gained' : 'XP Gained'}
            </div>
            <div
              data-testid={aftermath ? 'battle-summary-heir-xp' : 'battle-summary-xp'}
              className="font-mono-num text-lg text-[#7CE0C9]"
            >
              {aftermath ? `+${aftermath.heirXpGained}` : <>{xpEarned >= 0 ? '+' : ''}{xpEarned}</>}
            </div>
            {aftermath && (
              <div className="text-[9px] leading-tight text-[#A39887]">{aftermath.fighterName}</div>
            )}
          </div>
          <div className="bg-[#141019] border border-[#4A3E33] rounded p-3">
            <div className="text-[10px] font-mono-num uppercase text-[#A39887]">Denarii</div>
            <div data-testid="battle-summary-dinarii" className="font-mono-num text-lg text-[#F5DBA0]">
              {dinariiEarned >= 0 ? '+' : ''}{dinariiEarned}
            </div>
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

        {aftermath?.returnToLadder && (
          <p data-testid="firstblood-aftermath-continue-hint" className="text-[10px] leading-snug text-[#C6BAA6]">
            Continue → Domus → Lineage · open {aftermath.fighterName}&apos;s Mädchen card
          </p>
        )}

        <button
          type="button"
          data-testid="battle-summary-continue"
          onClick={onDismiss}
          className="px-6 py-2.5 rounded bg-[#D4A44A] hover:bg-[#E4B860] text-[#0D0B0E] font-display font-bold text-xs uppercase tracking-[0.2em] transition-colors"
        >
          Continue
        </button>
      </div>
    </div>
  );
};
