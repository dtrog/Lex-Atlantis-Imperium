import React, { useMemo } from 'react';
import type { CampaignState } from '../game/types';
import { type CampaignObjective, nextObjectives } from '../game/progressionGuide';

interface FieldManualModalProps {
  campaign: CampaignState;
  onClose: () => void;
  onSelectObjective: (objective: CampaignObjective) => void;
}

const LOOP = [
  ['1', 'Vet', 'Pass the Trial of Spirit. It unlocks every other theater.'],
  ['2', 'Rule', 'Use Polity, Council and War Table to build power, law and alliances.'],
  ['3', 'Breed', 'Marry, tame, splice and train fighters. The arena pays for everything.'],
  ['4', 'Bet', 'Enter ludi, satisfy the Imperator, and compound purse + spectacle + XP.'],
  ['5', 'Transcend', 'Research Wunderwaffen and turn the map into a client list.'],
];

const CHOICES = [
  {
    choice: 'Good path',
    price: 'Slower money, higher legitimacy',
    payoff: 'Mercy, abolition, reform and honest alliances raise ethics and reduce opposition. Some arena brackets are closed to you.',
  },
  {
    choice: 'Evil path',
    price: 'Notoriety, suspicion, household damage',
    payoff: 'Slavery, eugenics, cruelty matches and humiliation gear pay more and unlock monstrous spectacle — and the Imperator notices.',
  },
  {
    choice: 'Arena wager',
    price: 'Entry fee + wager are paid up front',
    payoff: 'A win pays purse + spectacle×4 + wager×2. A loss still pays spectacle×2. The house edge is real: bet big only when your fighter clearly outclasses the field.',
  },
  {
    choice: 'Tech lane',
    price: 'Energy and DA, plus opportunity cost',
    payoff: 'Aether Grid funds everything; Lex Machine converts; Vivarium feeds the arena; Wunderwerk wins maps. Spreading thin delays the Wunderwaffen.',
  },
];

const TECH_LANES = [
  ['Aether Grid', 'Power plants, storage cap and throughput. Research this first if you are unsure.'],
  ['Lex Machine', 'Doctrine spread and sleeper control. Converts nations without a battle; gates the Schattenlegion and Traumchor.'],
  ['Vivarium', 'Splicing and monstrous breeding. Gates the Ludi Monstrorum, spliced slaves and the bio Wunderwaffen.'],
  ['Wunderwerk', 'Wonder-weapon engineering. Expensive, late, one-use — and each deployment can remove a nation from the map.'],
];

export const FieldManualModal: React.FC<FieldManualModalProps> = ({ campaign, onClose, onSelectObjective }) => {
  const { next } = useMemo(() => nextObjectives(campaign, 5), [campaign]);

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/85 p-3 md:p-6" role="dialog" aria-modal="true">
      <div className="w-full max-w-4xl max-h-[92vh] overflow-hidden rounded-lg border border-[#D4A44A]/60 bg-[#0F0D12] shadow-[0_0_90px_rgba(212,164,74,0.25)] flex flex-col">
        <header className="flex items-start justify-between gap-3 border-b border-[#3B322B] px-4 py-3">
          <div>
            <div className="font-mono-num text-[9px] uppercase tracking-[0.28em] text-[#3EE8D2]">
              MANUALE IMPERII · FIELD MANUAL
            </div>
            <h2 className="font-display text-xl text-[#F5DBA0]">How to Rule, Fight and Gamble</h2>
            <p className="text-[11px] text-[#A39887] mt-0.5">
              Every screen is optional; the Imperium is not. Start with the Agenda, then follow whichever lane you enjoy.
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
            <h3 className="font-display text-sm text-[#F5DBA0] mb-2">The loop in one line</h3>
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
              <p className="text-[11px] text-[#7CE0C9]">The agenda is complete. Break something.</p>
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

          <section className="rounded border border-[#2F2823] bg-[#141118] p-3">
            <h3 className="font-display text-sm text-[#F5DBA0] mb-2">Choices have prices</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {CHOICES.map((row) => (
                <div key={row.choice} className="rounded border border-[#3B322B] bg-[#100D14] p-2.5">
                  <div className="font-display text-[11px] font-bold text-[#F5DBA0]">{row.choice}</div>
                  <div className="font-mono-num text-[9px] uppercase tracking-wider text-[#F08E8E] mt-0.5">{row.price}</div>
                  <p className="text-[10px] text-[#A39887] leading-snug mt-1">{row.payoff}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded border border-[#2F2823] bg-[#141118] p-3">
            <h3 className="font-display text-sm text-[#F5DBA0] mb-2">The arena: spectacle is the real currency</h3>
            <ul className="text-[10px] text-[#A39887] leading-relaxed space-y-1 list-disc pl-4">
              <li>
                <strong className="text-[#EAE1D0]">Win chance</strong> is roughly <em>your power / (your power + their power)</em>, clamped 8–92%.
                A trained champion is a favourite; an untrained slave is a coin-flip.
              </li>
              <li>
                <strong className="text-[#EAE1D0]">Spectacle</strong> pays even in defeat (spectacle×2). Monstrous, inbred, spliced, comical and humiliated
                fighters all raise it. circuit rank adds a purse bonus.
              </li>
              <li>
                <strong className="text-[#EAE1D0]">Humiliation gear</strong> (pacifier, diaper, pram, collar) raises spectacle a lot, lowers power,
                and damages the fighter&apos;s household. The crowd pays for the farce; the house pays in ethics.
              </li>
              <li>
                <strong className="text-[#EAE1D0]">The pram card</strong> (Supplicium Servile) is the maximum-evil bracket: a slave in humiliation gear, wheeled
                out in a gilded pram against a starved beast. It is lethal, profitable, and demands an evil sovereign.
              </li>
              <li>
                <strong className="text-[#EAE1D0]">The Imperator&apos;s demand</strong> is a bonus contract on top of the purse. A sadistic Imperator asks for
                monstrosities and humiliation; a benevolent one asks for clean, non-lethal glory.
              </li>
            </ul>
          </section>

          <section className="rounded border border-[#2F2823] bg-[#141118] p-3">
            <h3 className="font-display text-sm text-[#F5DBA0] mb-2">Technology: four lanes, one budget</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {TECH_LANES.map(([name, blurb]) => (
                <div key={name} className="rounded border border-[#3B322B] bg-[#100D14] p-2.5">
                  <div className="font-display text-[11px] font-bold text-[#7CE0C9]">{name}</div>
                  <p className="text-[10px] text-[#A39887] leading-snug mt-0.5">{blurb}</p>
                </div>
              ))}
            </div>
            <p className="text-[10px] ink-meta mt-2">
              Research is permanent and never refunded. The Tech Tree shows every prerequisite, effect and what it unlocks — read it before spending.
            </p>
          </section>

          <section className="rounded border border-[#2F2823] bg-[#141118] p-3">
            <h3 className="font-display text-sm text-[#F5DBA0] mb-2">Wunderwaffen: the end of the argument</h3>
            <p className="text-[10px] text-[#A39887] leading-relaxed">
              Wonder weapons are developed with DA + energy and deployed once against a nation. They are office-gated to the Imperator (or an accepted
              imperial mandate). Each weapon belongs to a tech lane, and late weapons need multiple lanes to converge. Deployment is a strategic rewrite:
              subjugation, mass destabilisation, doctrine spread, or — for the bio weapons — a permanent boost to arena fervour. You cannot undeploy one.
            </p>
          </section>

          <section className="rounded border border-[#2F2823] bg-[#141118] p-3">
            <h3 className="font-display text-sm text-[#F5DBA0] mb-2">3D controls</h3>
            <p className="text-[10px] text-[#A39887] leading-relaxed">
              In the 3D Imperium: WASD / arrows to walk, drag to orbit, click a landmark or NPC to inspect, double-click to walk there.
              In the arena: the bout plays automatically; use <strong className="text-[#EAE1D0]">Skip to End</strong> to resolve immediately. Press
              Esc to pause, F5 to quicksave.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
};
