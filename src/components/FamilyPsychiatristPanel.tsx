import { useState } from 'react';
import type { CampaignState } from '../game/types';
import {
  FAMILY_PSYCHIATRIST_MAX_QUALITY,
  familyPsychiatristTargets,
  familyPsychiatristFee,
  FAMILY_PSYCHIATRIST_TITLES,
} from '../game/familyPsychiatrist';

/**
 * Wave 107 — the Family Psychiatrist, a hireable household post. It only shows
 * what familyPsychiatrist.ts offers: engage a quality tier, dismiss, and ask
 * for one session with the consort, an offspring or an enrolled Mädchen.
 */
export default function FamilyPsychiatristPanel({
  campaign,
  onHire,
  onDismiss,
  onIntervene,
}: {
  campaign: CampaignState;
  onHire: (quality: number) => void;
  onDismiss: () => void;
  onIntervene: (targetId: string) => { ok: boolean; message: string };
}) {
  const [notice, setNotice] = useState('');
  const state = campaign.familyPsychiatrist;
  const hired = Boolean(state?.hired);
  const targets = familyPsychiatristTargets(campaign);
  const q = hired ? state?.quality ?? 0 : 0;

  return (
    <details
      data-testid="family-psychiatrist-panel"
      className="rounded border border-[#4A3F5C] bg-[#12101A] p-3"
      open={hired || undefined}
    >
      <summary
        className="cursor-pointer font-display text-sm uppercase tracking-wider text-[#C9B6F0]"
        data-testid="family-psychiatrist-summary"
      >
        The Family Psychiatrist · Medicus Familiae
        <span className="ml-2 font-mono-num text-[10px] normal-case tracking-normal text-[#A39887]">
          {hired
            ? `quality ${q}/5 · ${familyPsychiatristFee(q)} DA/cycle`
            : 'no psychiatrist in the Domus'}
        </span>
      </summary>

      <div className="mt-2 space-y-2">
        <p className="text-[11px] leading-snug text-[#B4A999]">
          A paid alienist for the household. Engaged, he can be asked for one session each cycle with the
          consort, an offspring — or an enrolled Mädchen — and the stipend is charged with the household's
          upkeep. A purse that cannot cover it lets the post lapse.
        </p>

        {!hired ? (
          <div data-testid="family-psychiatrist-hire-row" className="flex flex-wrap gap-1.5">
            {Array.from({ length: FAMILY_PSYCHIATRIST_MAX_QUALITY }, (_, i) => i + 1).map((quality) => {
              const fee = familyPsychiatristFee(quality);
              return (
                <button
                  key={quality}
                  type="button"
                  data-testid={`family-psychiatrist-hire-${quality}`}
                  disabled={campaign.dinarii < fee}
                  onClick={() => {
                    onHire(quality);
                    setNotice(`Engaged ${FAMILY_PSYCHIATRIST_TITLES[quality]} at ${fee} DA a cycle.`);
                  }}
                  className="rounded border border-[#5A4A7A] bg-[#1D1830] px-2 py-1 text-[10px] font-display uppercase tracking-wider text-[#C9B6F0] hover:border-[#8E7BC0] disabled:opacity-40"
                  title={`${FAMILY_PSYCHIATRIST_TITLES[quality]} — ${fee} DA per cycle`}
                >
                  Q{quality} · {FAMILY_PSYCHIATRIST_TITLES[quality]} · {fee} DA
                </button>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono-num text-[#C6BAA6]">
            <span data-testid="family-psychiatrist-status">
              Engaged: quality {q}/5 ({FAMILY_PSYCHIATRIST_TITLES[q]}) · {familyPsychiatristFee(q)} DA/cycle ·{' '}
              {state?.cycles ?? 0} cycles paid
            </span>
            <button
              type="button"
              data-testid="family-psychiatrist-dismiss"
              onClick={() => {
                onDismiss();
                setNotice('The family psychiatrist is dismissed.');
              }}
              className="rounded border border-[#5A3A3A] bg-[#261416] px-2 py-0.5 text-[10px] font-display uppercase tracking-wider text-[#E8A0A0] hover:border-[#9B5B5B]"
            >
              Dismiss
            </button>
          </div>
        )}

        {notice && (
          <p data-testid="family-psychiatrist-notice" className="text-[11px] text-[#89D7A6]">
            {notice}
          </p>
        )}

        {hired && (
          <ul className="space-y-1.5 list-none" data-testid="family-psychiatrist-targets">
            {targets.map((target) => (
              <li
                key={target.targetId}
                className="flex flex-wrap items-center gap-2 rounded border border-[#3A3348] bg-[#181522] px-2 py-1.5"
              >
                <span className="text-[11px] text-[#EAE1D0]">
                  <strong className="font-display">{target.name}</strong>{' '}
                  <span className="text-[10px] uppercase tracking-wider text-[#9C90B0]">
                    {target.kind === 'spouse'
                      ? 'Consort'
                      : target.kind === 'madchen'
                        ? 'Mädchen'
                        : 'Offspring'}
                  </span>
                </span>
                <span className="font-mono-num text-[10px] text-[#B4A999]">{target.effect}</span>
                <button
                  type="button"
                  data-testid={`family-psychiatrist-intervene-${target.targetId}`}
                  disabled={!target.available}
                  title={target.reason ?? 'Request a session with this patient this cycle.'}
                  onClick={() => {
                    const res = onIntervene(target.targetId);
                    setNotice(res.message);
                  }}
                  className="ml-auto rounded border border-[#6C5A96] bg-[#241C3A] px-2 py-0.5 text-[10px] font-display uppercase tracking-wider text-[#C9B6F0] hover:border-[#A995D9] disabled:opacity-40"
                >
                  Intervene
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </details>
  );
}
