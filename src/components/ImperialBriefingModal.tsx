import React from 'react';
import type { AssignedMission, CampaignState } from '../game/types';
import { missionProgress } from '../game/imperialMissionEngine';

interface ImperialBriefingModalProps {
  campaign: CampaignState;
  mission: AssignedMission;
  onAccept: () => void;
  onDecline: () => void;
  onAcknowledge: () => void;
  onClose: () => void;
}

const THREAT_STYLE: Record<AssignedMission['threat']['level'], { label: string; cls: string; bar: string }> = {
  stable: { label: 'STABLE', cls: 'text-[#7CE0C9] border-[#2C6E66] bg-[#102422]', bar: '#3EE8D2' },
  watch: { label: 'WATCH', cls: 'text-[#F5DBA0] border-[#6E5322] bg-[#241E14]', bar: '#D4A44A' },
  strained: { label: 'STRAINED', cls: 'text-[#F0B36E] border-[#7A4D22] bg-[#241A12]', bar: '#E08A3C' },
  critical: { label: 'CRITICAL', cls: 'text-[#F08E8E] border-[#7A2D36] bg-[#241217]', bar: '#B83232' },
};

/**
 * The Imperial Briefing — the Imperator or Markus Vellus assigns the player a
 * mission as an agent while the Imperium is under threat.
 */
export const ImperialBriefingModal: React.FC<ImperialBriefingModalProps> = ({
  campaign,
  mission,
  onAccept,
  onDecline,
  onAcknowledge,
  onClose,
}) => {
  const threat = THREAT_STYLE[mission.threat.level];
  const progress = missionProgress(mission);
  const isOffered = mission.status === 'offered';
  const isAccepted = mission.status === 'accepted';
  const isResolved = ['completed', 'failed', 'declined'].includes(mission.status);
  const isImperator = mission.issuer === 'imperator';

  return (
    <div className="fixed inset-0 z-[78] flex items-center justify-center bg-black/85 p-4">
      <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-lg border-2 border-[#D4A44A]/70 bg-[#0E0B08] shadow-[0_0_90px_rgba(212,164,74,0.22)]">
        {/* Seal header */}
        <div className="flex items-center justify-between gap-3 border-b border-[#3B322B] px-5 py-3">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-full border-2 border-[#D4A44A] flex items-center justify-center bg-[#1A140C] text-[#F5DBA0] font-display font-bold">
              {isImperator ? 'IMP' : 'MV'}
            </div>
            <div>
              <div className="font-display text-sm uppercase tracking-[0.15em] text-[#F5DBA0]">
                Imperial Briefing
              </div>
              <div className="font-mono-num text-[10px] text-[#A39887]">
                {mission.issuerName} · {mission.designation}
              </div>
            </div>
          </div>
          <span className={`font-mono-num text-[10px] px-2 py-0.5 rounded border uppercase ${threat.cls}`}>
            Threat: {threat.label} ({mission.threat.score})
          </span>
        </div>

        <div className="px-5 py-4 space-y-4">
          {/* Threat bar */}
          <div>
            <div className="h-1.5 w-full rounded bg-[#1A1512] overflow-hidden">
              <div className="h-full" style={{ width: `${mission.threat.score}%`, background: threat.bar }} />
            </div>
            {mission.threat.causes.length > 0 && (
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {mission.threat.causes.map((cause) => (
                  <span key={cause} className="font-mono-num text-[9.5px] px-1.5 py-0.5 rounded bg-[#1A1512] border border-[#332A22] text-[#C6BAA6]">
                    {cause}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Assignment */}
          <div>
            <div className="text-[10px] font-mono-num uppercase tracking-wider text-[#C89B54]">Assigned Post</div>
            <div className="font-display text-base text-[#F5DBA0]">{mission.postLocation}</div>
            <h3 className="font-display text-xl text-[#F5DBA0] mt-1">{mission.title}</h3>
          </div>

          {/* The brief — quoted */}
          <blockquote className="border-l-2 border-[#D4A44A]/60 pl-3 text-[12.5px] leading-relaxed text-[#CFC4B2] italic">
            {mission.brief}
          </blockquote>

          {/* Objectives */}
          <div>
            <div className="text-[10px] font-mono-num uppercase tracking-wider text-[#C89B54] mb-1">
              Objectives ({progress.done}/{progress.total})
            </div>
            <ul className="space-y-1.5">
              {mission.objectives.map((o, i) => (
                <li
                  key={o.id}
                  className={`flex items-start gap-2 rounded border px-2.5 py-1.5 text-[12px] ${
                    o.done
                      ? 'border-[#2C6E66] bg-[#0F1E1B] text-[#7CE0C9]'
                      : 'border-[#332A22] bg-[#141118] text-[#C6BAA6]'
                  }`}
                >
                  <span className="font-mono-num text-[10px] mt-0.5 shrink-0">{o.done ? '✔' : `${i + 1}.`}</span>
                  <span>{o.label}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Constraints */}
          {mission.constraints.length > 0 && (
            <div>
              <div className="text-[10px] font-mono-num uppercase tracking-wider text-[#C89B54] mb-1">Constraints</div>
              <ul className="space-y-1 text-[11.5px] text-[#A39887]">
                {mission.constraints.map((c) => (
                  <li key={c}>• {c}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Terms */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 font-mono-num text-[11px]">
            <div className="rounded border border-[#332A22] bg-[#141118] p-2">
              <div className="text-[9px] uppercase text-[#A39887]">Deadline</div>
              <div className="text-[#F5DBA0]">Cycle {mission.deadlineCycle}</div>
            </div>
            <div className="rounded border border-[#332A22] bg-[#141118] p-2">
              <div className="text-[9px] uppercase text-[#A39887]">Reward</div>
              <div className="text-[#7CE0C9]">+{mission.rewardDinarii} DA · +3% Dominance</div>
            </div>
            <div className="rounded border border-[#332A22] bg-[#141118] p-2">
              <div className="text-[9px] uppercase text-[#A39887]">Penalty</div>
              <div className="text-[#F08E8E]">+{mission.penaltyOpposition}% Opposition</div>
            </div>
          </div>

          {/* Resolution */}
          {isResolved && (
            <div
              className={`rounded border p-3 text-[12px] ${
                mission.status === 'completed'
                  ? 'border-[#2C6E66] bg-[#0F1E1B] text-[#7CE0C9]'
                  : 'border-[#7A2D36] bg-[#241217] text-[#F08E8E]'
              }`}
            >
              <div className="font-display text-[11px] uppercase tracking-wider mb-0.5">
                {mission.status === 'completed' ? 'Mission Complete' : mission.status === 'declined' ? 'Assignment Refused' : 'Mission Failed'}
              </div>
              {mission.resolution}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#3B322B] px-5 py-3">
          <span className="font-mono-num text-[10px] text-[#8B7B63]">
            {isOffered
              ? '“Do not mistake this for a pardon. It is a leash.”'
              : isAccepted
                ? `Objectives ${progress.done}/${progress.total} · cycle ${campaign.cycle} of ${mission.deadlineCycle}`
                : 'The Imperium remembers service — and refusal.'}
          </span>
          <div className="flex items-center gap-1.5">
            {isOffered && (
              <>
                <button
                  type="button"
                  onClick={onDecline}
                  className="px-3 py-1.5 rounded border border-[#7A2D36] bg-[#241217] text-[#F08E8E] text-[11px] font-display uppercase hover:border-[#B83232]"
                >
                  Refuse
                </button>
                <button
                  type="button"
                  onClick={onAccept}
                  className="px-4 py-1.5 rounded bg-[#D4A44A] text-[#0D0B0E] text-[11px] font-display font-bold uppercase hover:bg-[#E4B860]"
                >
                  Accept the Assignment
                </button>
              </>
            )}
            {isAccepted && (
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-1.5 rounded border border-[#3EE8D2] bg-[#112A2B] text-[#8CF5E7] text-[11px] font-display uppercase hover:bg-[#17393B]"
              >
                Return to the Imperium
              </button>
            )}
            {isResolved && (
              <button
                type="button"
                onClick={onAcknowledge}
                className="px-4 py-1.5 rounded bg-[#D4A44A] text-[#0D0B0E] text-[11px] font-display font-bold uppercase hover:bg-[#E4B860]"
              >
                Acknowledge &amp; Close
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
