import React, { useState } from 'react';
import type {
  ArenaPatronRequest,
  ArenaRivalStyleId,
  CampaignState,
  RivalChampion,
} from '../game/types';
import { deriveProgressionStage } from '../game/progressionGuide';
import {
  ARENA_SEASON_CHAMPION_PURSE,
  ARENA_SEASON_FORFEIT_FERVOR,
  ARENA_SEASON_PROGRAMME_CYCLES,
  ARENA_SEASON_RUNNER_UP_PURSE,
  arenaSeasonFinaleRival,
  arenaSeasonNextAction,
  arenaSeasonStandings,
} from '../game/arenaSeason';
import { arenaStipulationById } from '../game/arenaStipulations';
import {
  PATRON_DEFIANCE_FAVOR,
  PATRON_FAILURE_FAVOR,
  patronRequestConditionLine,
} from '../game/arenaPatronage';

export interface ArenaSeasonBoardProps {
  campaign: CampaignState;
  onOpenArenaSeason: () => void;
  onStagePatron: (requestId: string) => void;
  onEnterFinale: () => void;
}

const STYLE_LABELS: Record<ArenaRivalStyleId, string> = {
  murmillo: 'Murmillo',
  retiarius: 'Retiarius',
  praetorian: 'Praetorian',
  barbarian_warlord: 'Barbarian Warlord',
};

const GOLD_BTN =
  'inline-flex items-center justify-center min-h-[36px] px-3 py-2 rounded bg-[#D4A44A] text-[#0D0B0E] font-display font-bold text-[10px] uppercase tracking-wider hover:bg-[#E4B860] disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5DBA0] transition-colors break-words text-center';
const OUTLINE_BTN =
  'inline-flex items-center justify-center min-h-[36px] px-3 py-2 rounded border border-[#6E5327] bg-[#1A1510] text-[#F5DBA0] font-display font-bold text-[10px] uppercase tracking-wider hover:border-[#D4A44A] disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5DBA0] transition-colors break-words text-center';
const MUTED_BTN =
  'inline-flex items-center justify-center min-h-[36px] px-3 py-2 rounded border border-[#342C26] bg-[#121016] text-[#A39887] font-display text-[10px] uppercase tracking-wider disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5DBA0] transition-colors break-words text-center';

const STATUS_LABEL: Record<ArenaPatronRequest['status'], string> = {
  open: 'Open',
  staged: 'On the sand',
  met: 'Met',
  failed: 'Failed',
  lapsed: 'Lapsed',
};

function styleLabel(styleId: ArenaRivalStyleId): string {
  return STYLE_LABELS[styleId] ?? styleId;
}

function rivalWinsLosses(rival: RivalChampion): string {
  const wins = Number.isFinite(rival.seasonWins) ? rival.seasonWins : 0;
  const losses = Math.max(0, (Number.isFinite(rival.seasonBouts) ? rival.seasonBouts : 0) - wins);
  return `${wins}–${losses}`;
}

/**
 * Ludus Magni — The Patron Season (Wave 6).
 *
 * A compact, read-only view of the arena season: proclaimed by the player,
 * advanced by the world cycle, settled by the existing arena bout pipeline.
 * It only reads pure engine selectors; every mutation goes to App callbacks.
 */
export const ArenaSeasonBoard: React.FC<ArenaSeasonBoardProps> = ({
  campaign,
  onOpenArenaSeason,
  onStagePatron,
  onEnterFinale,
}) => {
  const [detailsOpen, setDetailsOpen] = useState(false);
  const stage = deriveProgressionStage(campaign);
  if (stage === 'vetting' || stage === 'citizen') return null;

  const state = campaign.arenaSeason;
  const seasonCycles = ARENA_SEASON_PROGRAMME_CYCLES;

  if (!state) {
    return (
      <section
        data-testid="arena-season-board"
        data-phase="none"
        aria-label="Ludus Magni — The Patron Season"
        className="gothic-panel rounded-lg p-3 sm:p-4 space-y-2 font-mono-num text-xs text-[#C6BAA6] min-w-0"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-display text-sm font-bold text-[#F5DBA0]">
            Ludus Magni — The Patron Season
          </h3>
          <span className="text-[10px] uppercase tracking-wider text-[#C89B54]">
            Laurels <span data-testid="arena-laurels" data-laurels={0}>0</span>
          </span>
        </div>
        <p className="text-[11px] text-[#A39887] leading-snug">
          Four named rivals, patron cards under three vows of the sand, and a Grand Munus purse — one
          crown per season.
        </p>
        <button
          type="button"
          data-testid="arena-open-season"
          onClick={onOpenArenaSeason}
          className={GOLD_BTN}
        >
          Proclaim the Ludus Magni
        </button>
      </section>
    );
  }

  const next = arenaSeasonNextAction(campaign);
  const standings = arenaSeasonStandings(state);
  const playerRow = standings.find((row) => row.isPlayer);
  const rankById = new Map(standings.map((row) => [row.id, row.rank] as const));
  const finalRival = arenaSeasonFinaleRival(campaign);
  const finale = state.finale;
  const finaleOffered = state.phase === 'finale' && finale != null && campaign.cycle <= finale.expiresCycle;
  const finaleRival = finalRival ?? (finale ? state.rivals.find((r) => r.id === finale.rivalId) ?? null : null);
  const finaleStip = finale ? arenaStipulationById(finale.stipulationId) : null;
  const round = Math.max(1, Math.min(seasonCycles, campaign.cycle - state.startCycle + 1));
  const phaseLine =
    state.phase === 'programme'
      ? `Round ${round} of ${seasonCycles}`
      : state.phase === 'finale'
        ? 'Grand Munus'
        : 'Season closed';
  const activeRequests = state.patronRequests.filter((r) => r.status === 'open' || r.status === 'staged');
  const resolvedRequests = state.patronRequests
    .filter((r) => r.status === 'met' || r.status === 'failed' || r.status === 'lapsed')
    .slice(-2);
  const visibleRequests = [...activeRequests, ...resolvedRequests];
  // Compact default: a single ready action, with the full bracket behind Details.
  const quickRequest = state.patronRequests.find(
    (request) =>
      request.status === 'open' &&
      state.phase === 'programme' &&
      campaign.cycle <= request.expiresCycle
  );

  const finaleReason =
    state.phase === 'programme'
      ? `The top two laurel-holders after round ${seasonCycles} enter the Grand Munus. You stand #${playerRow?.rank ?? '—'} with ${state.laurels} laurels.`
      : state.phase === 'finale'
        ? finaleOffered
          ? ''
          : finale
            ? 'The offered Grand Munus has lapsed — the next cycle forfeits the crown.'
            : 'The Grand Munus card is being drawn.'
        : state.lastSeason
          ? state.lastSeason.note ||
            (state.lastSeason.qualified
              ? 'The Grand Munus is settled; next season opens next cycle.'
              : 'You did not qualify for the Grand Munus this season.')
          : 'The season is closed; next season opens next cycle.';

  return (
    <section
      data-testid="arena-season-board"
      data-phase={state.phase}
      data-season={state.seasonIndex}
      aria-label="Ludus Magni — The Patron Season"
      className="gothic-panel rounded-lg p-3 sm:p-4 space-y-3 font-mono-num text-xs text-[#C6BAA6] min-w-0"
    >
      <div
        data-testid="arena-season-header"
        data-season={state.seasonIndex}
        data-phase={state.phase}
        className="space-y-1 border-b border-[#3B322B] pb-2 min-w-0"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h3 className="font-display text-sm font-bold text-[#F5DBA0] break-words">
            Ludus Magni · Season {state.seasonIndex}
          </h3>
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-[10px] uppercase tracking-wider">
            <span className="text-[#C89B54]">{phaseLine}</span>
            <span className="text-[#A39887]">
              Laurels{' '}
              <strong data-testid="arena-laurels" data-laurels={state.laurels} className="text-[#E0B04E]">
                {state.laurels}
              </strong>
            </span>
            <span className="text-[#A39887]">
              Rank <strong className="text-[#F5DBA0]">#{playerRow?.rank ?? '—'}</strong>
              {standings.length > 0 ? ` of ${standings.length}` : ''}
            </span>
          </div>
        </div>
        <p className="text-[10px] text-[#A39887] leading-snug break-words">
          <span className="text-[#C6BAA6]">{next.label}</span>
          {next.detail ? ` — ${next.detail}` : ''}
        </p>
      </div>

      {/* Compact next action and progressive disclosure — the tournament at a glance. */}
      <div
        data-testid="arena-season-next-action"
        className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#3B322B] bg-[#121016] px-2.5 py-2 min-w-0"
      >
        <div className="min-w-0 space-y-0.5">
          <div className="font-mono-num text-[9px] uppercase tracking-widest text-[#C89B54]">
            Next action
          </div>
          <p className="text-[10px] text-[#C6BAA6] leading-snug break-words">
            {quickRequest
              ? `${quickRequest.patronName}'s patron card is ready for the sand.`
              : state.phase === 'finale' && finaleOffered && finale
                ? 'The Grand Munus is ready — the crown is one show away.'
                : state.phase === 'programme'
                  ? 'No patron card can be staged this round. Advance the cycle for the next offer.'
                  : 'The season is settled. Advance the cycle to open the next tournament.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {quickRequest ? (
            <button
              type="button"
              data-testid="arena-quick-stage"
              onClick={() => onStagePatron(quickRequest.id)}
              title={`Send ${quickRequest.patronName}'s card to the sand.`}
              className={GOLD_BTN}
            >
              Stage {quickRequest.patronName}'s card
            </button>
          ) : state.phase === 'finale' && finaleOffered && finale ? (
            <button
              type="button"
              data-testid="arena-quick-finale"
              onClick={onEnterFinale}
              title={`Enter the Grand Munus against ${finaleRival?.name ?? 'the rival champion'}.`}
              className={GOLD_BTN}
            >
              Enter the Grand Munus
            </button>
          ) : null}
          <button
            type="button"
            data-testid="arena-season-details-toggle"
            aria-expanded={detailsOpen}
            aria-controls="arena-season-details"
            onClick={() => setDetailsOpen((open) => !open)}
            className={OUTLINE_BTN}
          >
            {detailsOpen ? 'Hide tournament details' : 'Show tournament details'}
          </button>
        </div>
      </div>

      <div
        id="arena-season-details"
        data-testid="arena-season-details"
        hidden={!detailsOpen}
        className="space-y-3 min-w-0"
      >
      {/* The four named rivals of this season */}
      <div className="space-y-1.5 min-w-0">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <span className="text-[9px] uppercase tracking-widest text-[#8E8476]">The Rival Champions</span>
          <span className="text-[9px] text-[#8E8476]">W–L · laurels · rank</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
          {state.rivals.map((rival) => {
            const isFinaleOpponent = Boolean(finale && finale.rivalId === rival.id) || finaleRival?.id === rival.id;
            return (
              <div
                key={rival.id}
                data-testid={`arena-rival-row-${rival.id}`}
                data-laurels={rival.seasonLaurels}
                data-wins={rival.seasonWins}
                data-finale={isFinaleOpponent}
                className={`rounded border px-2.5 py-1.5 space-y-0.5 min-w-0 ${
                  isFinaleOpponent
                    ? 'border-[#D4A44A] bg-[#1D1710]'
                    : 'border-[#3B322B] bg-[#121016]'
                }`}
              >
                <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                  <span className="font-display text-[11px] font-bold text-[#F5DBA0] break-words">
                    {rival.name}
                  </span>
                  <span className="text-[10px] text-[#E0B04E]">
                    #{rankById.get(rival.id) ?? '—'}
                  </span>
                </div>
                <div className="text-[10px] text-[#A39887] break-words">
                  {rival.epithet ? <span className="italic">{rival.epithet} · </span> : null}
                  {rival.nationName} · {styleLabel(rival.styleId)}
                </div>
                <div className="text-[10px] text-[#C6BAA6]">
                  {rivalWinsLosses(rival)} · {rival.seasonLaurels} laurels
                  {isFinaleOpponent ? (
                    <span className="ml-1 text-[#F5DBA0]">· Grand Munus</span>
                  ) : null}
                </div>
                {rival.lastShowcaseLine ? (
                  <div className="text-[9px] text-[#8E8476] leading-snug break-words">
                    {rival.lastShowcaseLine}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>

      {/* The patron cards of this programme */}
      <div className="space-y-1.5 min-w-0">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <span className="text-[9px] uppercase tracking-widest text-[#8E8476]">Patron Cards</span>
          <span className="text-[9px] text-[#8E8476]">Cycle {campaign.cycle}</span>
        </div>
        {visibleRequests.length === 0 ? (
          <p className="text-[10px] text-[#8E8476]">
            No patron has posted a card yet. Advance the cycle and the great houses will call.
          </p>
        ) : (
          <div className="space-y-2">
            {visibleRequests.map((request) => {
              const stip = arenaStipulationById(request.stipulationId);
              const rival = state.rivals.find((r) => r.id === request.rivalId);
              const stageable =
                request.status === 'open' &&
                state.phase === 'programme' &&
                campaign.cycle <= request.expiresCycle;
              const disableReason = stageable
                ? ''
                : request.status === 'staged'
                  ? 'This card is already on the sand.'
                  : request.status !== 'open'
                    ? `This request is ${request.status} and can no longer be staged.`
                    : state.phase !== 'programme'
                      ? 'The programme is over — no new patron cards can be staged.'
                      : 'This request has lapsed with the cycle.';
              const resolved = request.status === 'met' || request.status === 'failed' || request.status === 'lapsed';
              return (
                <div
                  key={request.id}
                  data-testid="arena-patron-card"
                  data-request-id={request.id}
                  data-status={request.status}
                  data-rival-id={request.rivalId}
                  className={`rounded border px-2.5 py-2 space-y-1 min-w-0 ${
                    resolved
                      ? 'border-[#2A2420] bg-[#0E0C11] opacity-90'
                      : request.status === 'staged'
                        ? 'border-[#3DA68F] bg-[#101C19]'
                        : 'border-[#4A3E33] bg-[#121016]'
                  }`}
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                    <span className="font-display text-[11px] font-bold text-[#F5DBA0] break-words">
                      {request.patronName}
                    </span>
                    <span
                      className={`text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded border shrink-0 ${
                        request.status === 'met'
                          ? 'border-[#3DA68F] text-[#7CE0C9]'
                          : request.status === 'failed' || request.status === 'lapsed'
                            ? 'border-[#732B2B] text-[#F08E8E]'
                            : request.status === 'staged'
                              ? 'border-[#3DA68F] text-[#7CE0C9]'
                              : 'border-[#6E5327] text-[#E0B04E]'
                      }`}
                    >
                      {STATUS_LABEL[request.status] ?? request.status}
                    </span>
                  </div>
                  <div className="text-[10px] text-[#A39887] break-words">
                    {request.patronKind === 'agent' ? 'Citizen patron' : 'Nation patron'}
                    {request.patronLabel ? ` · ${request.patronLabel}` : ''}
                  </div>
                  <p className="text-[11px] text-[#F5EFE2] leading-snug break-words">
                    {patronRequestConditionLine(request)}
                  </p>
                  <div className="text-[10px] text-[#A39887] break-words">
                    Headliner:{' '}
                    <span className="text-[#F5DBA0]">{rival?.name ?? 'Unknown rival'}</span>
                    {rival?.epithet ? ` (${rival.epithet})` : ''}
                  </div>
                  <div className="text-[10px] text-[#A39887] break-words">
                    Vow:{' '}
                    <span className="text-[#C6BAA6]">
                      {stip ? `${stip.label} — ${stip.effectLine}` : request.stipulationId}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[10px]">
                    <span className="text-[#C6BAA6]">
                      Pay <strong className="text-[#E0B04E]">{request.payDinarii} DA</strong>
                    </span>
                    <span className="text-[#C6BAA6]">
                      Favor <strong className="text-[#7CE0C9]">+{request.favor}</strong> /{' '}
                      <span className="text-[#F08E8E]">
                        {request.condition === 'verdict'
                          ? `refused −${PATRON_DEFIANCE_FAVOR}`
                          : `−${PATRON_FAILURE_FAVOR}`}
                      </span>
                    </span>
                    <span className="text-[#C6BAA6]">
                      Stipend <strong className="text-[#E0B04E]">{stip?.stipendDinarii ?? 0} DA</strong>{' '}
                      on victory
                    </span>
                    <span className="text-[#A39887]">Expires cycle {request.expiresCycle}</span>
                  </div>
                  {resolved && request.outcomeNote ? (
                    <p className="text-[10px] text-[#8E8476] leading-snug break-words">
                      {request.outcomeNote}
                    </p>
                  ) : null}
                  <button
                    type="button"
                    data-testid="arena-patron-stage"
                    data-request-id={request.id}
                    disabled={!stageable}
                    title={stageable ? `Send ${request.patronName}'s card to the sand.` : disableReason}
                    onClick={() => onStagePatron(request.id)}
                    className={stageable ? GOLD_BTN : MUTED_BTN}
                  >
                    {"Stage the patron's card"}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* The Grand Munus */}
      <div className="space-y-1.5 min-w-0">
        <span className="text-[9px] uppercase tracking-widest text-[#8E8476]">The Grand Munus</span>
        {finaleOffered && finale ? (
          <div className="rounded border border-[#D4A44A] bg-[#1D1710] px-2.5 py-2 space-y-1.5 min-w-0">
            <div className="font-display text-[11px] font-bold text-[#F5DBA0] break-words">
              {finaleRival?.name ?? 'The season’s finest'} stands between you and the crown
            </div>
            <div className="text-[10px] text-[#A39887] break-words">
              {finaleRival?.epithet ? `${finaleRival.epithet} · ` : ''}
              {finaleRival?.nationName ?? ''}
              {finaleStip ? ` · ${finaleStip.label}: ${finaleStip.effectLine}` : ''}
            </div>
            <p className="text-[10px] text-[#C6BAA6] leading-snug">
              Champion: {ARENA_SEASON_CHAMPION_PURSE} DA and the season title. Defeat still pays the
              runner-up {ARENA_SEASON_RUNNER_UP_PURSE} DA. Forfeit: arena fervor{' '}
              {ARENA_SEASON_FORFEIT_FERVOR}. Card expires cycle {finale.expiresCycle}.
            </p>
            <button
              type="button"
              data-testid="arena-finale-btn"
              onClick={onEnterFinale}
              title={`Enter the Grand Munus against ${finaleRival?.name ?? 'the rival champion'} under ${finaleStip?.label ?? finale.stipulationId}.`}
              className={GOLD_BTN}
            >
              {`Enter the Grand Munus vs ${finaleRival?.name ?? 'the rival champion'} · ${finaleStip?.label ?? finale.stipulationId} · ${ARENA_SEASON_CHAMPION_PURSE} DA purse`}
            </button>
          </div>
        ) : (
          <div
            data-testid="arena-finale-reason"
            className="rounded border border-[#342C26] bg-[#121016] px-2.5 py-1.5 text-[10px] text-[#A39887] leading-snug break-words"
          >
            {finaleReason}
          </div>
        )}
      </div>

      {state.lastResult ? (
        <div
          data-testid="arena-season-recap"
          className="rounded border border-[#3B322B] bg-[#121016] px-2.5 py-1.5 space-y-0.5 min-w-0"
        >
          <div className="font-display text-[11px] font-bold text-[#F5DBA0] break-words">
            {state.lastResult.title}
          </div>
          <p className="text-[10px] text-[#A39887] leading-snug break-words">{state.lastResult.detail}</p>
          {state.lastResult.laurelsDelta ? (
            <div className="text-[10px] text-[#E0B04E]">
              Laurels {state.lastResult.laurelsDelta > 0 ? '+' : ''}
              {state.lastResult.laurelsDelta}
            </div>
          ) : null}
        </div>
      ) : null}

      <div
        data-testid="arena-season-honours"
        className="rounded border border-[#342C26] bg-[#0E0C11] px-2.5 py-1.5 space-y-0.5 min-w-0"
      >
        <div className="text-[9px] uppercase tracking-widest text-[#8E8476]">Honours</div>
        {state.honours.length === 0 ? (
          <p className="text-[10px] text-[#8E8476]">No honours yet — the Ludus awaits its first champion.</p>
        ) : (
          <ul className="space-y-0.5">
            {state.honours.map((honour, index) => (
              <li
                key={`${honour.seasonIndex}-${honour.cycle}-${index}`}
                data-season={honour.seasonIndex}
                data-champion={honour.champion}
                className="text-[10px] text-[#C6BAA6] break-words"
              >
                <span className="text-[#E0B04E]">S{honour.seasonIndex}</span> · {honour.title}
              </li>
            ))}
          </ul>
        )}
      </div>
      </div>

      {state.phase === 'closed' ? (
        <div
          data-testid="arena-pending-finale"
          className="rounded border border-[#3DA68F] bg-[#101C19] px-2.5 py-1.5 text-[10px] text-[#7CE0C9] leading-snug break-words"
        >
          Next season opens next cycle — advance the global cycle to proclaim Season{' '}
          {state.seasonIndex + 1}.
        </div>
      ) : null}
    </section>
  );
};

export default ArenaSeasonBoard;
