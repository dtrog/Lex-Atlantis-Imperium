import React, { useState } from 'react';
import type { CampaignState, OfficePracticeId } from '../game/types';
import {
  OFFICE_PRACTICE_IDS,
  officePracticeView,
  type OfficePracticeProtocolOption,
  type OfficePracticeView,
} from '../game/officePractices';

interface OfficePracticesPanelProps {
  campaign: CampaignState;
  onPerformOfficePractice: (officeId: OfficePracticeId, protocolId: string, subjectId: string) => void;
}

function costLabel(costDA: number, costEnergy: number): string {
  const parts: string[] = [];
  if (costDA > 0) parts.push(`${costDA} DA`);
  if (costEnergy > 0) parts.push(`${costEnergy} energy`);
  return parts.length > 0 ? parts.join(' · ') : 'No materials';
}

function protocolTooltip(protocol: OfficePracticeProtocolOption): string {
  return protocol.available ? protocol.effect : `${protocol.reason} ${protocol.effect}`;
}

/**
 * Wave 16 — the five arena-relevant Doctrinal Offices are playable. A card is
 * only a preview of `officePracticeView`: office gate, per-cycle lock, costs,
 * eligible subjects and protocol outcomes all come from the pure engine.
 */
export const OfficePracticesPanel: React.FC<OfficePracticesPanelProps> = ({
  campaign,
  onPerformOfficePractice,
}) => {
  const [subjectChoices, setSubjectChoices] = useState<Partial<Record<OfficePracticeId, string>>>({});
  const views: OfficePracticeView[] = OFFICE_PRACTICE_IDS.map((id) => officePracticeView(campaign, id));

  return (
    <section
      data-testid="office-practices"
      className="rounded border border-[#4A3B2C] bg-[#0B0A0C]/80 p-3 space-y-2"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
        <div>
          <div className="font-mono-num text-[9px] uppercase tracking-widest text-[#C89B54]">
            The Offices at Work
          </div>
          <h4 className="font-display text-sm font-bold uppercase tracking-wider text-[#F5DBA0]">
            Doctrinal Office Practica
          </h4>
        </div>
        <p className="font-mono-num text-[9px] text-[#8E8476]">
          Hold the office (or the Imperium) · one practice per office each cycle
        </p>
      </div>
      <p className="text-[10px] leading-snug text-[#A39887]">
        An office is more than a title. The Eugenicist cuts experimental creatures for the
        tournaments; the Chemist bends mind and flesh with a draught; the Psychiatrist reshapes an
        inmate’s psyche; the Executioner pronounces a sentence the city will remember; the
        Libitinarius chooses what the dead pay forward. Each practice costs its office’s price and
        leaves a lasting mark on a chosen subject.
      </p>

      <div className="grid grid-cols-1 gap-2 xl:grid-cols-2">
        {views.map((view) => {
          const preferred = subjectChoices[view.id];
          const selectedSubjectId = view.subjects.some((subject) => subject.id === preferred)
            ? preferred
            : view.subjects[0]?.id;
          const hasSubject = selectedSubjectId !== undefined;
          const reason = view.protocols[0]?.reason ?? '';
          const officeLocked = reason.startsWith('Requires the office of');
          const badge = view.usedThisCycle
            ? 'PERFORMED THIS CYCLE'
            : officeLocked
              ? 'OFFICE REQUIRED'
              : reason
                ? 'NOT READY'
                : 'READY';
          return (
            <article
              key={view.id}
              data-office-practice={view.id}
              data-practice-used={view.usedThisCycle ? 'true' : 'false'}
              data-practice-office-held={officeLocked ? 'false' : 'true'}
              className="rounded border border-[#342C26] bg-[#121016] p-2.5 space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-mono-num text-[8px] uppercase tracking-widest text-[#C89B54]">
                    {view.latin}
                  </div>
                  <h5 className="font-display text-sm font-bold uppercase tracking-wider text-[#F5DBA0]">
                    {view.name}
                  </h5>
                </div>
                <span className="shrink-0 rounded border border-[#4A3B2C] px-1.5 py-0.5 font-mono-num text-[8px] uppercase tracking-wider text-[#C6BAA6]">
                  {badge}
                </span>
              </div>
              <p className="text-[10px] leading-snug text-[#A39887]">{view.blurb}</p>

              <div className="rounded border border-[#2F2822] bg-[#0D0B10] p-2 space-y-1">
                <div className="font-mono-num text-[8px] uppercase tracking-wider text-[#8E8476]">
                  {view.targetLabel}
                </div>
                {view.subjects.length > 1 ? (
                  <label className="block space-y-0.5 font-mono-num text-[8px] uppercase tracking-wider text-[#8E8476]">
                    Choose subject
                    <select
                      data-testid={`office-practice-subject-${view.id}`}
                      aria-label={`${view.name} practice subject`}
                      value={selectedSubjectId ?? ''}
                      onChange={(event) =>
                        setSubjectChoices((prev) => ({ ...prev, [view.id]: event.target.value }))
                      }
                      className="w-full rounded border border-[#3B322B] bg-[#0B0A0C] px-1.5 py-1 font-mono-num text-[9px] normal-case tracking-normal text-[#EAE1D0]"
                    >
                      {view.subjects.map((subject) => (
                        <option key={subject.id} value={subject.id}>
                          {subject.name} — {subject.detail}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : view.subjects.length === 1 ? (
                  <p className="font-mono-num text-[9px] text-[#EAE1D0]">
                    {view.subjects[0].name} — {view.subjects[0].detail}
                  </p>
                ) : (
                  <p className="font-mono-num text-[9px] text-[#8E8476]">{reason}</p>
                )}
                {view.subjects.length > 1 && !hasSubject && (
                  <p className="font-mono-num text-[8px] text-[#8E8476]">{reason}</p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-1.5 md:grid-cols-3">
                {view.protocols.map((protocol) => {
                  const usable = protocol.available && hasSubject;
                  const tooltip = protocolTooltip(protocol);
                  return (
                    <button
                      key={protocol.id}
                      type="button"
                      data-testid={`office-practice-${view.id}-${protocol.id}`}
                      data-protocol={protocol.id}
                      aria-disabled={!usable}
                      disabled={!usable}
                      title={tooltip}
                      onClick={() => {
                        if (!usable || !selectedSubjectId) return;
                        onPerformOfficePractice(view.id, protocol.id, selectedSubjectId);
                      }}
                      className={`rounded border border-[#3B322B] px-2 py-1.5 text-left transition-colors ${
                        usable
                          ? 'bg-[#1A1410] hover:border-[#C89B54] hover:bg-[#251B12]'
                          : 'cursor-not-allowed bg-[#141116] opacity-60'
                      }`}
                    >
                      <span className="flex items-baseline justify-between gap-1">
                        <span className="font-mono-num text-[9px] font-semibold uppercase tracking-wider text-[#F5DBA0]">
                          {protocol.name}
                        </span>
                        <span className="font-mono-num text-[8px] text-[#C89B54]">
                          {costLabel(protocol.costDinarii, protocol.costEnergy)}
                        </span>
                      </span>
                      <span className="mt-0.5 block text-[9px] leading-snug text-[#C6BAA6]">
                        {protocol.effect}
                      </span>
                      {!protocol.available && protocol.reason && (
                        <span className="mt-0.5 block font-mono-num text-[8px] text-[#B78067]">
                          {protocol.reason}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </article>
          );
        })}
      </div>

      <p
        data-testid="office-practica-psych-legend"
        className="font-mono-num text-[8px] leading-snug text-[#8E8476]"
      >
        Psychological states on the sand — Feral: +15% attack · Serene: +8 shield · Devout: +10% max
        HP · Lucid: +5% attack and +3 shield. Steady has no effect.
      </p>
    </section>
  );
};
