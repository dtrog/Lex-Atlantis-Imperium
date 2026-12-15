import React, { useState } from 'react';
import type { ArenaCallingId, CampaignState } from '../game/types';
import {
  ARENA_CALLINGS,
  ARENA_CALLING_SPECTACLE_PURSE,
  arenaCallingOffer,
  arenaCallingSpectacleSubjects,
  arenaCallingTradeSubjects,
} from '../game/arenaCallings';

interface ArenaCallingsPanelProps {
  campaign: CampaignState;
  onTradeArenaCalling: (id: ArenaCallingId, preferredTradeAssetId?: string) => void;
  onStageArenaCalling: (id: ArenaCallingId, preferredSpectacleAssetId?: string) => void;
}

/**
 * The eight trade-callings of the Amphitheatrum (guild trades and Doctrinal
 * Office callings). Each card is a preview of the
 * current cycle's single trade deal and single signature spectacle, driven by
 * the pure `arenaCallingOffer` model: no hidden costs, disabled reasons visible.
 */
export const ArenaCallingsPanel: React.FC<ArenaCallingsPanelProps> = ({
  campaign,
  onTradeArenaCalling,
  onStageArenaCalling,
}) => {
  const [tradeChoices, setTradeChoices] = useState<Partial<Record<ArenaCallingId, string>>>({});
  const [spectacleChoices, setSpectacleChoices] = useState<Partial<Record<ArenaCallingId, string>>>({});
  const [chosenCalling, setChosenCalling] = useState<ArenaCallingId | null | undefined>(undefined);
  const offers = ARENA_CALLINGS.map((calling) => {
    const subjects = arenaCallingTradeSubjects(campaign, calling.id);
    const preferred = tradeChoices[calling.id];
    const selectedSubjectId = subjects.some((subject) => subject.id === preferred)
      ? preferred
      : subjects[0]?.id;
    const spectacleSubjects = arenaCallingSpectacleSubjects(campaign, calling.id);
    const preferredSpectacle = spectacleChoices[calling.id];
    const selectedSpectacleId = spectacleSubjects.some((subject) => subject.id === preferredSpectacle)
      ? preferredSpectacle
      : spectacleSubjects[0]?.id;
    return {
      offer: arenaCallingOffer(campaign, calling.id, selectedSubjectId, selectedSpectacleId),
      subjects,
      selectedSubjectId,
      spectacleSubjects,
      selectedSpectacleId,
    };
  });
  if (offers.length === 0) return null;
  const defaultExpandedId =
    offers.find(({ offer }) => offer.trade.available || offer.spectacle.available)?.offer.id ??
    offers[0].offer.id;
  const expandedId = chosenCalling === undefined ? defaultExpandedId : chosenCalling;

  return (
    <section
      data-testid="arena-callings"
      className="rounded border border-[#473A2B] bg-[#0B0A0C]/80 p-3 space-y-2"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
        <div>
          <div className="font-mono-num text-[9px] uppercase tracking-widest text-[#C89B54]">
            Collegia of the Sand
          </div>
          <h4 className="font-display text-sm font-bold uppercase tracking-wider text-[#F5DBA0]">
            The Eight Callings of the Ludus
          </h4>
        </div>
        <p className="font-mono-num text-[9px] text-[#8E8476]">
          Five Doctrinal Office callings, three guild trades — one trade and one spectacle per
          calling each cycle
        </p>
      </div>
      <details
        data-testid="arena-callings-about"
        className="rounded border border-[#2F2822] bg-[#121016] px-2.5 py-2"
      >
        <summary className="cursor-pointer font-mono-num text-[9px] uppercase tracking-wider text-[#C89B54]">
          How the Eight Callings work
        </summary>
        <p className="mt-1.5 text-[10px] leading-snug text-[#A39887]">
          The Breeder sells pedigree and stages monsters; the Slaver auctions the chain and sends
          slaves to the sand; the Beastmaster brokers the menagerie and looses the hunt; the
          Psychiatrist keeps the asylum and presents its broken minds. The Executioner turns the
          condemned into public examples; the Eugenicist grades blood and perfects the chosen; the
          Chemist sells the tincture that fires the blood; the Libitinarius reads the last rites and
          takes the grave’s due. Trades build calling standing, raising rank and swelling trade
          payouts. Each calling’s spectacle carries its own rank boon onto the sand.
        </p>
      </details>

      <div className="grid grid-cols-1 gap-2 xl:grid-cols-2">
        {offers.map(({ offer, subjects, selectedSubjectId, spectacleSubjects, selectedSpectacleId }) => {
          const { definition, progress, trade, spectacle, boon } = offer;
          const tradeAvailable = trade.available;
          const spectacleAvailable = spectacle.available;
          const spectaclePurse = ARENA_CALLING_SPECTACLE_PURSE[offer.id];
          const isExpanded = expandedId === offer.id;
          return (
            <article
              key={offer.id}
              data-calling={offer.id}
              data-standing={progress.standing}
              data-office={definition.officeId ?? 'free'}
              className="rounded border border-[#342C26] bg-[#121016] p-2.5 space-y-1.5"
            >
              <button
                type="button"
                data-testid={`arena-calling-toggle-${offer.id}`}
                aria-expanded={isExpanded}
                aria-controls={`arena-calling-body-${offer.id}`}
                onClick={() =>
                  setChosenCalling((current) => {
                    const openId = current === undefined ? defaultExpandedId : current;
                    return openId === offer.id ? null : offer.id;
                  })
                }
                className="flex w-full items-start justify-between gap-2 text-left"
              >
                <div className="min-w-0">
                  <div className="font-mono-num text-[8px] uppercase tracking-[0.2em] text-[#C89B54]">
                    {definition.latin}
                  </div>
                  {definition.officeId && (
                    <div
                      title={`Doctrinal Office: ${definition.officeId}`}
                      className="font-mono-num text-[8px] uppercase tracking-wider text-[#7CE0C9]"
                    >
                      Doctrinal Office
                    </div>
                  )}
                  <div className="font-display text-sm font-bold uppercase tracking-wider text-[#F5DBA0]">
                    {definition.name}
                  </div>
                </div>
                <span className="shrink-0 rounded border border-[#4A3E33] px-1.5 py-0.5 font-mono-num text-[8px] uppercase tracking-wider text-[#C6BAA6]">
                  {offer.rank}
                </span>
              </button>
              <p className="font-mono-num text-[9px] leading-snug text-[#A39887]">
                {definition.blurb}
              </p>

              <div className="space-y-0.5">
                <div
                  role="progressbar"
                  aria-label={`${definition.name} standing`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={progress.standing}
                  className="h-1 overflow-hidden rounded bg-[#17141C]"
                >
                  <div
                    className="h-full bg-[#D4A44A]"
                    style={{ width: `${Math.max(0, Math.min(100, progress.standing))}%` }}
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-x-2 font-mono-num text-[8px] text-[#8E8476]">
                  <span>
                    Standing <strong className="text-[#F5DBA0]">{progress.standing}/100</strong>
                    {offer.nextRankAt !== null ? ` · next rank at ${offer.nextRankAt}` : ' · highest rank'}
                  </span>
                  <span>
                    {progress.trades} trade{progress.trades === 1 ? '' : 's'} · {progress.spectacles}{' '}
                    spectacle{progress.spectacles === 1 ? '' : 's'}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5 font-mono-num text-[8px] uppercase tracking-wider">
                <span
                  className={`rounded border px-1.5 py-0.5 ${
                    tradeAvailable
                      ? 'border-[#3DA68F] bg-[#132622] text-[#7CE0C9]'
                      : 'border-[#342C26] bg-[#121016] text-[#8E8476]'
                  }`}
                >
                  {tradeAvailable ? `Trade ready · +${trade.payout} DA` : 'Trade locked'}
                </span>
                <span
                  className={`rounded border px-1.5 py-0.5 ${
                    spectacleAvailable
                      ? 'border-[#5C3A78] bg-[#1C1328] text-[#E6C7F5]'
                      : 'border-[#342C26] bg-[#121016] text-[#8E8476]'
                  }`}
                >
                  {spectacleAvailable ? 'Spectacle ready' : 'Spectacle locked'}
                </span>
              </div>

              <div
                id={`arena-calling-body-${offer.id}`}
                hidden={!isExpanded}
                className="space-y-1.5"
              >
              <div className="grid grid-cols-1 gap-1.5 xl:grid-cols-2">
              <div className="rounded border border-[#2B241E] bg-[#0B0A0C]/70 p-2 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-[10px] font-bold uppercase tracking-wider text-[#D8B06A]">
                    Trade · {trade.title}
                  </span>
                  {trade.payout !== undefined && (
                    <span className="font-mono-num text-[10px] text-[#7CE0C9]">
                      +{trade.payout} DA
                    </span>
                  )}
                </div>
                <p className="font-mono-num text-[9px] leading-snug text-[#C6BAA6]">
                  {trade.detail}
                </p>
                {subjects.length > 1 && (
                  <label className="block space-y-0.5 font-mono-num text-[8px] uppercase tracking-wider text-[#8E8476]">
                    Choose subject
                    <select
                      data-testid={`arena-calling-trade-subject-${offer.id}`}
                      aria-label={`${definition.name} trade subject`}
                      value={selectedSubjectId ?? ''}
                      disabled={!tradeAvailable}
                      onChange={(event) =>
                        setTradeChoices((prev) => ({ ...prev, [offer.id]: event.target.value }))
                      }
                      className="w-full rounded border border-[#3B322B] bg-[#0D0B10] px-1.5 py-1 font-mono-num text-[9px] normal-case tracking-normal text-[#EAE1D0]"
                    >
                      {subjects.map((subject) => (
                        <option key={subject.id} value={subject.id}>
                          {subject.name} — {subject.detail}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <button
                  type="button"
                  data-testid={`arena-calling-trade-${offer.id}`}
                  disabled={!tradeAvailable}
                  title={tradeAvailable ? trade.detail : trade.reason}
                  onClick={() => {
                    if (!tradeAvailable) return;
                    onTradeArenaCalling(offer.id, selectedSubjectId);
                  }}
                  className="w-full rounded border border-[#6E5327] bg-[#241B14] px-2 py-1 font-display text-[9px] font-bold uppercase tracking-wider text-[#F5DBA0] hover:bg-[#332515] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  {tradeAvailable ? `Trade · +${trade.payout} DA` : 'Trade unavailable'}
                </button>
              </div>

              <div className="rounded border border-[#2B241E] bg-[#0B0A0C]/70 p-2 space-y-1">
                <div className="flex items-start justify-between gap-1">
                  <span className="font-display text-[10px] font-bold uppercase tracking-wider text-[#E6C7F5]">
                    Spectacle · {spectacle.title}
                  </span>
                  <span className="shrink-0 font-mono-num text-[8px] uppercase tracking-wider text-[#F08E8E]">
                    Purse {spectaclePurse} DA · Lethal
                  </span>
                </div>
                <p className="font-mono-num text-[9px] leading-snug text-[#C6BAA6]">
                  {spectacle.detail}
                </p>
                {spectacleSubjects.length > 1 && (
                  <label className="block space-y-0.5 font-mono-num text-[8px] uppercase tracking-wider text-[#8E8476]">
                    Choose spectacle subject
                    <select
                      data-testid={`arena-calling-spectacle-subject-${offer.id}`}
                      aria-label={`${definition.name} spectacle subject`}
                      value={selectedSpectacleId ?? ''}
                      disabled={!spectacleAvailable}
                      onChange={(event) =>
                        setSpectacleChoices((prev) => ({ ...prev, [offer.id]: event.target.value }))
                      }
                      className="w-full rounded border border-[#3B322B] bg-[#0D0B10] px-1.5 py-1 font-mono-num text-[9px] normal-case tracking-normal text-[#EAE1D0]"
                    >
                      {spectacleSubjects.map((subject) => (
                        <option key={subject.id} value={subject.id}>
                          {subject.name} — {subject.detail}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <div
                  data-testid={`arena-calling-boon-${offer.id}`}
                  data-boon-tier={boon.tier}
                  className={`font-mono-num text-[8px] leading-snug ${
                    boon.tier > 0 ? 'text-[#D8B06A]' : 'text-[#8E8476]'
                  }`}
                >
                  <strong>{boon.label}</strong> — {boon.detail}
                </div>
                <button
                  type="button"
                  data-testid={`arena-calling-spectacle-${offer.id}`}
                  disabled={!spectacleAvailable}
                  title={
                    spectacleAvailable
                      ? `${spectacle.detail} Purse ${spectaclePurse} DA. Lethal card. ${boon.label}: ${boon.detail}`
                      : spectacle.reason
                  }
                  onClick={() => {
                    if (!spectacleAvailable) return;
                    onStageArenaCalling(offer.id, selectedSpectacleId);
                  }}
                  className="w-full rounded border border-[#5C3A78] bg-[#1C1328] px-2 py-1 font-display text-[9px] font-bold uppercase tracking-wider text-[#E6C7F5] hover:bg-[#271A36] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  {spectacleAvailable ? 'Stage Spectacle' : 'Spectacle unavailable'}
                </button>
              </div>
              </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
