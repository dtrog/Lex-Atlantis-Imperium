import React from 'react';
import type { CampaignState } from '../game/types';
import { getCharacterPortrait } from '../game/characterPortraits';
import { getImperatorMood, imperatorWickedness } from '../game/imperatorTemperament';
import { markusCompetence, MARKUS_TIER_LABELS, MARKUS_TIER_THRESHOLDS } from '../game/markusTutorEngine';
import { CharacterStage3D } from './CharacterStage3D';
import { suspicionBand } from './suspicionBand';

interface ImperatorDispositionPanelProps {
  campaign: CampaignState;
}

const MOOD_META = {
  benevolent: {
    label: 'Benevolent Reformer',
    color: 'text-[#7CE0C9]',
    border: 'border-[#3DA68F]',
    bg: 'bg-[#0F1E1B]',
    blurb:
      'The Imperator believes the Imperium should be loved as well as feared. Slave raids are condemned and fined; cruelty in the arena turns the throne away.',
    raid: 'Slave raids: CONDEMNED — a fine and rising suspicion.',
    arena: 'Arena: tolerates clean glory; recoils from monstrosity and humiliation.',
  },
  pragmatic: {
    label: 'Pragmatic Autocrat',
    color: 'text-[#F5DBA0]',
    border: 'border-[#D4A44A]',
    bg: 'bg-[#1A1610]',
    blurb:
      'The Imperator reads the ledger before the law. Results matter more than methods; atrocity is acceptable if it is efficient, and weakness is not.',
    raid: 'Slave raids: TOLERATED — a small cut of the proceeds if the raid succeeds.',
    arena: 'Arena: wants a profitable show; a stable monster is better than a dead martyr.',
  },
  sadistic: {
    label: 'Sadistic Tyrant',
    color: 'text-[#F08E8E]',
    border: 'border-[#8C3B3B]',
    bg: 'bg-[#1F1215]',
    blurb:
      'The Imperator savours cruelty and calls it statecraft. Slave raids are applauded, monstrous arena cards are demanded, and mercy is read as weakness.',
    raid: 'Slave raids: APPLAUDED — a purse of 45 DA and cooling suspicion.',
    arena: 'Arena: craves monstrosity, humiliation and blood; clean victories bore the throne.',
  },
} as const;

/**
 * The visible face of the hidden needle. The player should never have to guess
 * whether the throne will applaud a slave raid or fine them for it.
 */
export const ImperatorDispositionPanel: React.FC<ImperatorDispositionPanelProps> = ({ campaign }) => {
  const wickedness = imperatorWickedness(campaign);
  const mood = getImperatorMood(wickedness);
  const meta = MOOD_META[mood];
  const marker = Math.max(0, Math.min(100, (wickedness + 100) / 2));
  const attentionTier = campaign.markusAttention?.tier ?? 0;
  const competence = markusCompetence(campaign);
  const latestTutor =
    campaign.markusTutorFeed && campaign.markusTutorFeed.length > 0
      ? campaign.markusTutorFeed[campaign.markusTutorFeed.length - 1]
      : null;
  const tierLabel = MARKUS_TIER_LABELS[attentionTier];
  const prevThreshold = MARKUS_TIER_THRESHOLDS[attentionTier] ?? 0;
  const nextThreshold = MARKUS_TIER_THRESHOLDS[attentionTier + 1] ?? 108;
  const attentionProgress = Math.max(
    0,
    Math.min(100, ((competence.score - prevThreshold) / Math.max(1, nextThreshold - prevThreshold)) * 100)
  );
  const takenOver = Boolean(campaign.markusAttention?.takenOver || campaign.markusTakeover);
  const imperatorPortrait = getCharacterPortrait('imperator');
  const markusPortrait = getCharacterPortrait('markus');

  return (
    <section className={'gothic-panel rounded-lg p-3.5 border ' + meta.border + ' ' + meta.bg} aria-label="Imperator disposition">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src={imperatorPortrait}
            alt="Imperator Aurelian Prime"
            className="w-11 h-14 rounded object-cover border border-[#D4A44A]/60 shrink-0"
          />
          <CharacterStage3D
            characterId="imperator-disposition"
            archetype="imperator"
            width={48}
            height={58}
            fallbackImageSrc={imperatorPortrait}
            label="Imperator 3D"
            className="shrink-0"
          />
          {takenOver && (
            <>
              <img
                src={markusPortrait}
                alt="Markus Vellus"
                className="w-11 h-14 rounded object-cover border border-[#8C3B3B]/80 shrink-0"
              />
              <CharacterStage3D
                characterId="markus-shadow-chancery"
                archetype="markus"
                width={48}
                height={58}
                fallbackImageSrc={markusPortrait}
                label="Markus Vellus 3D"
                className="shrink-0"
              />
            </>
          )}
          <div className="min-w-0">
            <div className="font-mono-num text-[9px] uppercase tracking-[0.24em] text-[#C89B54]">
              Public Throne&apos;s Temperament (§2.10)
            </div>
            <div className={'font-display text-sm font-bold ' + meta.color}>
              {meta.label}
              {takenOver ? ' · Shadow Chancery Active' : ''}
            </div>
          </div>
        </div>
        <span className="font-mono-num text-[10px] text-[#A39887]">
          {wickedness >= 0 ? '+' : ''}{wickedness} / 100 · Suspicion: {suspicionBand(campaign.imperialSuspicion)}
        </span>
      </div>

      <div className="mt-2 h-2 rounded-full overflow-hidden border border-[#3B322B] bg-gradient-to-r from-[#1E6E63] via-[#7A5E2A] to-[#7A2028] relative">
        <span
          className="absolute top-[-3px] h-3.5 w-1 -translate-x-1/2 rounded bg-[#F5DBA0] shadow-[0_0_8px_rgba(245,219,160,0.9)]"
          style={{ left: marker + '%' }}
        />
      </div>
      <div className="flex justify-between font-mono-num text-[9px] ink-meta mt-0.5">
        <span>−100 Benevolent</span>
        <span>0 Pragmatic</span>
        <span>+100 Sadistic</span>
      </div>

      <p className="text-[11px] text-[#C6BAA6] leading-snug mt-2">{meta.blurb}</p>
      <div className="mt-1.5 grid grid-cols-1 md:grid-cols-2 gap-1.5 text-[10px]">
        <div className={'rounded border px-2 py-1 ' + (mood === 'sadistic' ? 'border-[#8C3B3B] text-[#F08E8E]' : mood === 'benevolent' ? 'border-[#3DA68F] text-[#7CE0C9]' : 'border-[#4A3E33] text-[#C6BAA6]')}>
          {meta.raid}
        </div>
        <div className="rounded border border-[#4A3E33] px-2 py-1 text-[#C6BAA6]">{meta.arena}</div>
      </div>
      <div className="mt-2 rounded border border-[#3B322B] bg-[#121016] px-2 py-1.5">
        <div className="flex items-center justify-between font-mono-num text-[10px]">
          <span className="uppercase tracking-wider text-[#C89B54]">Arena favour</span>
          <span className={((campaign.imperatorArenaFavor ?? 0) >= 0 ? 'text-[#7CE0C9]' : 'text-[#F08E8E]')}>
            {(campaign.imperatorArenaFavor ?? 0) >= 0 ? '+' : ''}{campaign.imperatorArenaFavor ?? 0}
          </span>
        </div>
        <div className="mt-1 h-1.5 rounded-full overflow-hidden border border-[#3B322B] bg-[#15121A]">
          <span
            className="block h-full bg-gradient-to-r from-[#8C3B3B] via-[#D4A44A] to-[#7CE0C9]"
            style={{ width: Math.max(0, Math.min(100, ((campaign.imperatorArenaFavor ?? 0) + 100) / 3)) + '%' }}
          />
        </div>
      </div>
      <div className="mt-2 rounded border border-[#3B322B] bg-[#121016] px-2 py-1.5">
        <div className="flex items-center justify-between font-mono-num text-[10px]">
          <span className="uppercase tracking-wider text-[#C89B54]">Markus Vellus · Attention</span>
          <span className="text-[#F5DBA0]">
            {tierLabel} <span className="text-[#8B7B63]">({Math.round(competence.score)})</span>
          </span>
        </div>
        <div className="mt-1 h-1.5 rounded-full overflow-hidden border border-[#3B322B] bg-[#15121A]">
          <span
            className="block h-full bg-gradient-to-r from-[#7A5E2A] to-[#D4A44A]"
            style={{ width: attentionProgress + '%' }}
          />
        </div>
        {latestTutor && (
          <p className="mt-1 text-[10px] text-[#C6BAA6] italic leading-snug">{latestTutor.text}</p>
        )}
        {campaign.markusTakeover && (
          <p className="mt-1 font-mono-num text-[10px] uppercase tracking-wider text-[#C89B54]">
            Markus rules Atlantis — you were chosen, not choosing.
          </p>
        )}
      </div>
      <p className="text-[10px] text-[#8B7B63] mt-1.5">
        Markus Vellus is neutral to wickedness — he cares whether a plan is deniable, efficient and low-blowback, not whether it is kind.
      </p>
    </section>
  );
};
