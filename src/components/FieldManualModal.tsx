import React, { useMemo } from 'react';
import type { CampaignState } from '../game/types';
import { type CampaignObjective, nextObjectives } from '../game/progressionGuide';

interface FieldManualModalProps {
  campaign: CampaignState;
  onClose: () => void;
  onOpenGuide: () => void;
  onSelectObjective: (objective: CampaignObjective) => void;
}

const LOOP = [
  ['1', 'Vetting', 'Answer Examinator-III (4 inquiries) & win the turn-based Regula Octava duel.'],
  ['2', 'Citizen', 'Walk the Civic Quarter, take a role duty, equip Armory gear, spend Skill Points & apply for an office.'],
  ['3', 'Magistrate', 'Your new office changes your role — Vetting Agent, Legifer and more each have three distinct duties. Visit the Council and the real-time Amphitheatrum too.'],
  ['4', 'Domus', 'Court & marry a citizen (2D + 3D Spouse), raise Heirs, train beasts & enter Ludi Cursus.'],
  ['5', 'Hegemon', 'Serve the city as Steward, care for your Swarms, and weigh the Divus question under Markus Vellus (§2.10).'],
];

/** Dynamic orientation only; canonical mechanics live in the Markdown library. */
export const FieldManualModal: React.FC<FieldManualModalProps> = ({
  campaign,
  onClose,
  onOpenGuide,
  onSelectObjective,
}) => {
  const { next } = useMemo(() => nextObjectives(campaign, 5), [campaign]);

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/85 p-3 md:p-6" role="dialog" aria-modal="true">
      <div className="w-full max-w-4xl max-h-[92vh] overflow-hidden rounded-lg border border-[#D4A44A]/60 bg-[#0F0D12] shadow-[0_0_90px_rgba(212,164,74,0.25)] flex flex-col">
        <header className="flex items-start justify-between gap-3 border-b border-[#3B322B] px-4 py-3">
          <div>
            <div className="font-mono-num text-[9px] uppercase tracking-[0.28em] text-[#3EE8D2]">
              MANUALE IMPERII · FIELD AGENDA
            </div>
            <h2 className="font-display text-xl text-[#F5DBA0]">What to Do Next</h2>
            <p className="text-[11px] text-[#A39887] mt-0.5">
              Every screen is optional. Start with the live agenda, then follow whichever lane you enjoy.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded border border-[#5B4933] bg-[#1A1613] text-[#EAE1D0] text-[10px] font-display uppercase hover:border-[#D4A44A]"
          >
            Dismiss Field Manual
          </button>
        </header>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <section className="rounded border border-[#2F2823] bg-[#141118] p-3">
            <h3 className="font-display text-sm text-[#F5DBA0] mb-2">The 5-Stage Guided Campaign Loop</h3>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
              {LOOP.map(([num, title, detail]) => (
                <div key={num} className="rounded border border-[#3B322B] bg-[#100D14] p-2">
                  <div className="font-mono-num text-[10px] text-[#3EE8D2]">STEP {num}</div>
                  <div className="font-display text-[11px] font-bold text-[#EAE1D0] mt-0.5">{title}</div>
                  <p className="text-[10px] text-[#9C9283] leading-snug mt-1">{detail}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded border border-[#2F2823] bg-[#141118] p-3">
            <h3 className="font-display text-sm text-[#F5DBA0] mb-2">Your next steps</h3>
            {next.length === 0 ? (
              <p className="text-[11px] text-[#7CE0C9]">The agenda is complete. Choose your own next ambition.</p>
            ) : (
              <div className="space-y-1.5">
                {next.map((objective, index) => (
                  <div key={objective.id} className="flex items-start gap-2 rounded border border-[#332B24] px-2.5 py-2">
                    <span className="font-mono-num text-[10px] text-[#C89B54] mt-0.5">{index + 1}.</span>
                    <div className="min-w-0 flex-1">
                      <div className="font-display text-[11px] font-bold text-[#EAE1D0]">{objective.title}</div>
                      <p className="text-[10px] text-[#9C9283] leading-snug">{objective.detail}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectObjective(objective)}
                      className="shrink-0 px-2 py-1 rounded border border-[#D4A44A] bg-[#2D2415] text-[9px] font-display uppercase text-[#F5DBA0]"
                    >
                      {objective.cta}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="rounded border border-[#3DAA96]/45 bg-[#101A19] p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="max-w-xl">
              <h3 className="font-display text-sm text-[#F5DBA0]">One canonical rulebook</h3>
              <p className="text-[11px] text-[#A9BAB4] leading-relaxed mt-1">
                Exact mechanics, formulas, artwork, and specialist guides live in one searchable library. This panel keeps only your live agenda, so the two cannot drift apart.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenGuide}
              className="px-4 py-2 rounded bg-[#3EE8D2] text-[#071115] font-display font-bold text-xs uppercase tracking-wider"
            >
              Open Guide &amp; Reference
            </button>
          </section>

          <section className="rounded border border-[#2F2823] bg-[#141118] p-3">
            <h3 className="font-display text-sm text-[#F5DBA0] mb-2">Controls</h3>
            <p className="text-[10px] text-[#A39887] leading-relaxed">
              In 3D Imperium: WASD / arrows to walk, drag to orbit, click to inspect, double-click to walk. In the Amphitheatrum: the fight runs in real time — pause, pick a camera, intervene, and bet the live book. In the turn-based 3D missions (vetting, brawl, siege, assassination): click a highlighted tile to move, press 1–4 for elemental abilities, and press Space to end your turn. Esc pauses, F5 quicksaves, and M toggles sound.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
};
