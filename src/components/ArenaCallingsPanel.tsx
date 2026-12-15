import React from 'react';
import type { ArenaCallingId, CampaignState } from '../game/types';
import {
  ARENA_CALLINGS,
  ARENA_CALLING_SPECTACLE_PURSE,
  arenaCallingOffer,
} from '../game/arenaCallings';

interface ArenaCallingsPanelProps {
  campaign: CampaignState;
  onTradeArenaCalling: (id: ArenaCallingId) => void;
  onStageArenaCalling: (id: ArenaCallingId) => void;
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
  const offers = ARENA_CALLINGS.map((calling) => arenaCallingOffer(campaign, calling.id));
  if (offers.length === 0) return null;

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
      <p className="text-[10px] leading-snug text-[#A39887]">
        The Breeder sells pedigree and stages monsters; the Slaver auctions the chain and sends
        slaves to the sand; the Beastmaster brokers the menagerie and looses the hunt; the
        Psychiatrist keeps the asylum and presents its broken minds. The Executioner turns the
        condemned into public examples; the Eugenicist grades blood and perfects the chosen; the
        Chemist sells the tincture that fires the blood; the Libitinarius reads the last rites and
        takes the grave’s due. Trades build calling standing, raising rank and swelling trade
        payouts. Each calling’s spectacle carries its own rank boon onto the sand.
      </p>

      <div className="grid grid-cols-1 gap-2 xl:grid-cols-2">
        {offers.map((offer) => {
          const { definition, progress, trade, spectacle, boon } = offer;
          const tradeAvailable = trade.available;
          const spectacleAvailable = spectacle.available;
          const spectaclePurse = ARENA_CALLING_SPECTACLE_PURSE[offer.id];
          return (
            <article
              key={offer.id}
              data-calling={offer.id}
              data-standing={progress.standing}
              data-office={definition.officeId ?? 'free'}
              className="rounded border border-[#342C26] bg-[#121016] p-2.5 space-y-1.5"
            >
              <div className="flex items-start justify-between gap-2">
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
              </div>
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
                <button
                  type="button"
                  data-testid={`arena-calling-trade-${offer.id}`}
                  disabled={!tradeAvailable}
                  title={tradeAvailable ? trade.detail : trade.reason}
                  onClick={() => {
                    if (!tradeAvailable) return;
                    onTradeArenaCalling(offer.id);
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
                    onStageArenaCalling(offer.id);
                  }}
                  className="w-full rounded border border-[#5C3A78] bg-[#1C1328] px-2 py-1 font-display text-[9px] font-bold uppercase tracking-wider text-[#E6C7F5] hover:bg-[#271A36] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  {spectacleAvailable ? 'Stage Spectacle' : 'Spectacle unavailable'}
                </button>
              </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
