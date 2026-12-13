import React, { useState } from 'react';
import type { CampaignState, DoctrinalOfficeId } from '../game/types';
import { getOfficeDef, suggestNextOffice } from '../game/polityEngine';

interface OfficeApplicationBannerProps {
  campaign: CampaignState;
  onOpenApplications: (officeId?: DoctrinalOfficeId) => void;
}

/**
 * Prominent entry point into the Cursus Honorum: surfaces the next seat the
 * player should claim with a one-click route into the application dossier.
 * Investiture terms are progressive-disclosed so the banner stays compact.
 */
export const OfficeApplicationBanner: React.FC<OfficeApplicationBannerProps> = ({
  campaign,
  onOpenApplications,
}) => {
  const [showTerms, setShowTerms] = useState(false);
  const current = getOfficeDef(campaign.currentOfficeId);
  const suggestion = suggestNextOffice(campaign);
  const eligible = suggestion?.eligible ?? false;
  const def = suggestion ? getOfficeDef(suggestion.officeId) : null;
  const unmet = suggestion?.unmetReasons ?? [];
  const shown = unmet.slice(0, 4);
  const hiddenCount = unmet.length - shown.length;

  return (
    <section
      className={`gothic-panel rounded-lg p-3.5 border ${
        eligible ? 'border-[#D4A44A] bg-[#1B1611]' : 'border-[#4A3E33]'
      }`}
      aria-label="Office application"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="font-mono-num text-[9px] uppercase tracking-[0.24em] text-[#C89B54]">
            Cursus Honorum · Claim an Office
          </p>
          <h2 className="font-display text-base font-bold text-[#F5DBA0] mt-0.5">
            {!suggestion
              ? 'You hold every doctrinal office'
              : eligible
                ? `You are eligible for ${suggestion.title}`
                : `Your next office: ${suggestion.title}`}
          </h2>
          <p className="text-[11px] text-[#A39887] mt-0.5 leading-relaxed">
            Serving as <span className="text-[#EAE1D0]">{current.title}</span> (Rank {current.rank}/7)
            {suggestion
              ? ' · investiture is ratified by a Byzantine-fault-tolerant vote of the autonomous Council.'
              : ' · the Cursus Honorum is complete under Markus Vellus’s Shadow Chancery (§2.10).'}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {suggestion && def && (
            <button
              type="button"
              onClick={() => setShowTerms((v) => !v)}
              aria-expanded={showTerms}
              className={`px-2.5 py-1.5 rounded border text-[10px] font-display uppercase tracking-wider transition-colors ${
                eligible
                  ? 'border-[#2E7A69] bg-[#12221E] text-[#7CE0C9] hover:border-[#3DA68F]'
                  : 'border-[#5C4A32] bg-[#171310] text-[#D4A44A] hover:border-[#D4A44A]'
              }`}
            >
              {eligible ? 'Requirements met' : `Requirements (${unmet.length})`}
              <span aria-hidden="true" className="ml-1">{showTerms ? '▴' : '▾'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onOpenApplications(suggestion?.officeId)}
            className={`px-4 py-2 rounded border font-display text-xs uppercase tracking-wider font-bold transition-colors ${
              eligible
                ? 'bg-[#8C262E] border-[#D4A44A] text-[#FFF6E5] hover:bg-[#A62E38]'
                : 'bg-[#2D2415] border-[#D4A44A] text-[#F5DBA0] hover:bg-[#3A2E1D]'
            }`}
          >
            {!suggestion
              ? 'Open Offices'
              : eligible
                ? `Apply for ${suggestion.title}`
                : 'Open Application Dossier'}
          </button>
        </div>
      </div>

      {suggestion && def && (
        <div
          className={`grid grid-cols-1 md:grid-cols-2 gap-2.5 overflow-hidden transition-all ${
            showTerms ? 'mt-3 max-h-[40rem] opacity-100' : 'max-h-0 opacity-0 mt-0'
          }`}
          aria-hidden={!showTerms}
        >
          <div className="rounded border border-[#2F2823] bg-[#110E15] p-2.5">
            <div className="font-mono-num text-[9px] uppercase tracking-wider text-[#C89B54]">
              Investiture terms · {def.clauseRef}
            </div>
            <div className="text-[11px] text-[#C6BAA6] mt-1">
              Filing fee <span className="text-[#F5DBA0]">{def.requirements.applicationFee} DA</span> · BFT quorum{' '}
              {def.id === 'imperator' ? '4/5' : '3/5'}
            </div>
            <div className="text-[11px] text-[#C6BAA6]">
              Dominance ≥ {def.requirements.minDominance}% · Laws ≥ {def.requirements.minLaws} · Ops ≥{' '}
              {def.requirements.minMissions}
            </div>
            {def.id === 'speculator' && (
              <div className="text-[11px] text-[#F08E8E] mt-1">
                Commissio Securitatis · the most feared authority, second only to Markus Vellus
              </div>
            )}
          </div>
          <div
            className={`rounded border p-2.5 ${
              eligible ? 'border-[#2E7A69] bg-[#12221E]' : 'border-[#5C4A32] bg-[#171310]'
            }`}
          >
            <div
              className={`font-mono-num text-[9px] uppercase tracking-wider ${
                eligible ? 'text-[#7CE0C9]' : 'text-[#D4A44A]'
              }`}
            >
              {eligible ? 'All requirements met' : 'Outstanding requirements'}
            </div>
            {eligible ? (
              <p className="text-[11px] text-[#7CE0C9] mt-1">
                Present your candidate oath and doctrinal thesis to claim the seat.
              </p>
            ) : (
              <ul className="text-[11px] text-[#F0D7A8] mt-1 space-y-0.5 list-disc list-inside">
                {shown.map((reason) => (
                  <li key={reason}>{reason}</li>
                ))}
                {hiddenCount > 0 && (
                  <li className="list-none text-[#A39887]">+{hiddenCount} more…</li>
                )}
              </ul>
            )}
          </div>
        </div>
      )}

      {suggestion?.officeId === 'speculator' && (
        <p className="mt-2 rounded border border-[#8C3B3B] bg-[#1F1215] px-2.5 py-1.5 text-[11px] text-[#F08E8E] leading-relaxed">
          The Commissio Securitatis is the most feared authority in Atlantis, second only to Markus Vellus.
          Joining the State Security Commission triggers his takeover — your old companions will not survive it.
        </p>
      )}
    </section>
  );
};
