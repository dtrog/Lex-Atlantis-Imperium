import React, { useEffect, useMemo, useState } from 'react';
import type { CampaignState } from '../game/types';
import { currentCivicRole } from '../game/civicRoleEngine';
import {
  CIVIC_INSTRUMENTS,
  bestTradeRouteOffer,
  civicInstrumentForRole,
  researchStats,
  techLicenseOptions,
  tradeRouteStats,
  type CivicInstrumentId,
  type CivicInstrumentOutcome,
} from '../game/civicInstruments';

export interface CivicInstrumentsPanelProps {
  campaign: CampaignState;
  /** Archivist instrument — open the existing TechTreeModal. */
  onOpenResearchWindow?: () => void;
  /** Envoy instrument — sign one allied technology licence through exchangeTech. */
  onLicenseTech?: (nationId: string, techId: string) => CivicInstrumentOutcome;
  /** Steward instrument — open the best unblocked corridor through establishTradeRoute. */
  onOpenTradeRoute?: (fromNationId: string, toNationId: string) => CivicInstrumentOutcome;
  /** Steward instrument — open as many affordable corridors as the treasury allows. */
  onMaximizeTradeRoutes?: () => CivicInstrumentOutcome;
}

const PRIMARY_BUTTON_CLASS =
  'w-full rounded border border-[#D4A44A]/70 bg-[#2A2114] px-2.5 py-1.5 text-left font-display text-[11px] uppercase tracking-wider text-[#F5DBA0] transition-colors hover:border-[#F5DBA0] disabled:cursor-not-allowed disabled:border-[#332D39] disabled:bg-[#16131B] disabled:text-[#6F665C]';

const SECONDARY_BUTTON_CLASS =
  'w-full rounded border border-[#2E3244] bg-[#0B0C14] px-2.5 py-1.5 text-left font-mono-num text-[10px] uppercase tracking-wider text-[#A39887] transition-colors hover:border-[#3EE8D2]/50 hover:text-[#7CE0C9] disabled:cursor-not-allowed disabled:opacity-45';

/**
 * Civic Instruments — three role-bound instruments, formerly reachable only
 * through the retired War Table. The panel is presentational: every count,
 * price, corridor and lock is read from `civicInstruments` + the same engines
 * the real actions run; the actions themselves are handed up to App and return
 * `{ ok, message }` so the result is echoed inline as well as in the toast.
 *
 * Research is permanent and Aether-gated; licences shorten only the DA/energy
 * bill, never prerequisites; a trade corridor is 200 DA and the next lane
 * always prices the saturation step the real `establishTradeRoute` applies.
 */
export const CivicInstrumentsPanel: React.FC<CivicInstrumentsPanelProps> = ({
  campaign,
  onOpenResearchWindow,
  onLicenseTech,
  onOpenTradeRoute,
  onMaximizeTradeRoutes,
}) => {
  const role = currentCivicRole(campaign);
  const activeInstrument = civicInstrumentForRole(role.id);
  const research = researchStats(campaign);

  const licenseOptions = useMemo(() => techLicenseOptions(campaign), [campaign]);
  const preferredLicenseKey = useMemo(
    () => licenseOptions.find((option) => option.affordable)?.key ?? licenseOptions[0]?.key ?? '',
    [licenseOptions]
  );
  const [licenseChoice, setLicenseChoice] = useState<string>(preferredLicenseKey);
  const [feedback, setFeedback] = useState<{ instrumentId: CivicInstrumentId; ok: boolean; message: string } | null>(null);

  // Switching office can change the role; clear stale outcome text and select a
  // fresh licence. Changing office within the same role (Scientist → Chemist)
  // keeps the feedback, because the instrument has not changed hands.
  useEffect(() => {
    setFeedback(null);
    setLicenseChoice(preferredLicenseKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role.id]);

  // After a licence or a new cycle, the option list can shrink or reprice; if
  // the old select value disappeared, fall back to the best current option.
  useEffect(() => {
    if (preferredLicenseKey && !licenseOptions.some((option) => option.key === licenseChoice)) {
      setLicenseChoice(preferredLicenseKey);
    }
    if (!preferredLicenseKey && licenseChoice !== '') setLicenseChoice('');
  }, [licenseOptions, preferredLicenseKey, licenseChoice]);

  const selectedLicense = licenseOptions.find((option) => option.key === licenseChoice) ?? null;
  const offer = useMemo(() => bestTradeRouteOffer(campaign), [campaign]);
  const trade = useMemo(() => tradeRouteStats(campaign), [campaign]);

  const funds = Math.max(0, Math.floor(Number.isFinite(campaign.dinarii) ? campaign.dinarii : 0));
  const alliedCount = (campaign.nations ?? []).filter((nation) => nation.stance === 'allied').length;

  const handleLicense = () => {
    if (!selectedLicense || !onLicenseTech) return;
    const outcome = onLicenseTech(selectedLicense.allyId, selectedLicense.techId);
    setFeedback({ instrumentId: 'licensing', ok: outcome.ok, message: outcome.message });
  };

  const handleOpenTrade = () => {
    if (!offer || !onOpenTradeRoute) return;
    const outcome = onOpenTradeRoute(offer.fromNationId, offer.toNationId);
    setFeedback({ instrumentId: 'trade', ok: outcome.ok, message: outcome.message });
  };

  const handleMaximizeTrade = () => {
    if (!onMaximizeTradeRoutes) return;
    const outcome = onMaximizeTradeRoutes();
    setFeedback({ instrumentId: 'trade', ok: outcome.ok, message: outcome.message });
  };

  return (
    <section
      data-testid="civic-instruments"
      data-role={role.id}
      aria-labelledby="civic-instruments-title"
      className="gothic-panel rounded-lg p-3.5 space-y-3"
    >
      <header className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0 space-y-1">
          <div className="font-mono-num text-[9px] uppercase tracking-[0.2em] text-[#C89B54]">
            Civic Instruments <span aria-hidden="true">·</span> Role-bound offices
          </div>
          <h3
            id="civic-instruments-title"
            className="flex flex-wrap items-baseline gap-x-2 font-display text-base font-bold leading-tight text-[#F5DBA0]"
          >
            <span>The instruments of the {role.name}</span>
            <span className="font-body text-xs font-normal italic tracking-normal text-[#A39887]">
              {role.latin}
            </span>
          </h3>
          <p className="max-w-3xl text-[11px] leading-snug text-[#A39887]">
            Research, licences and trade corridors are bound to your civic role now. Your role carries one instrument;
            the other two stay locked until your office changes.
          </p>
        </div>
        <span
          data-testid="civic-instrument-active"
          className="inline-flex items-center gap-1 rounded border border-[#D4A44A]/60 bg-[#261E16] px-2 py-0.5 font-mono-num text-[10px] uppercase tracking-wider text-[#F5DBA0]"
        >
          {activeInstrument ? activeInstrument.latin : 'No instrument for this role'}
        </span>
      </header>

      {feedback && (
        <p
          data-testid="civic-instrument-message"
          role="status"
          aria-live="polite"
          className={`rounded border px-3 py-2 text-[11px] leading-snug ${
            feedback.ok
              ? 'border-[#3EE8D2]/50 bg-[#0E2422] text-[#BFEFE5]'
              : 'border-[#8C3B3B] bg-[#241418] text-[#F0B8B0]'
          }`}
        >
          {feedback.message}
        </p>
      )}

      <div className="grid gap-2 md:grid-cols-3">
        {CIVIC_INSTRUMENTS.map((instrument) => {
          const isActive = activeInstrument?.id === instrument.id;
          return (
            <article
              key={instrument.id}
              data-testid={`civic-instrument-${instrument.id}`}
              data-locked={isActive ? 'false' : 'true'}
              aria-label={`${instrument.title} — ${isActive ? 'your instrument' : `locked; ${instrument.unlockHint}`}`}
              className={`rounded-lg border p-3 space-y-2 ${
                isActive ? 'border-[#3EE8D2]/50 bg-[#0A1516]' : 'border-[#2F2A36] bg-[#0B0C14]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-mono-num text-[9px] uppercase tracking-[0.18em] text-[#C89B54]">
                    {instrument.latin}
                  </div>
                  <h4 className="font-display text-sm font-bold leading-tight text-[#F5DBA0]">{instrument.title}</h4>
                </div>
                <span
                  data-testid={`civic-instrument-${instrument.id}-state`}
                  className={`shrink-0 rounded border px-1.5 py-0.5 font-mono-num text-[9px] uppercase tracking-wider ${
                    isActive
                      ? 'border-[#3EE8D2]/50 bg-[#0E2422] text-[#7CE0C9]'
                      : 'border-[#3B322B] bg-[#17141C] text-[#A39887]'
                  }`}
                >
                  {isActive ? 'Your instrument' : `${instrument.roleName} role`}
                </span>
              </div>

              <p className="text-[11px] leading-snug text-[#A39887]">{instrument.summary}</p>

              {isActive ? (
                <>
                  {instrument.id === 'research' && (
                    <div className="space-y-1.5">
                      <div className="flex items-baseline justify-between font-mono-num text-[10px] uppercase tracking-wider text-[#A39887]">
                        <span>Researched</span>
                        <span data-testid="civic-research-count" className="text-[#7CE0C9]">
                          {research.researched}/{research.total}
                        </span>
                      </div>
                      <button
                        type="button"
                        data-testid="civic-instrument-research-open"
                        disabled={!onOpenResearchWindow}
                        onClick={() => onOpenResearchWindow?.()}
                        className={PRIMARY_BUTTON_CLASS}
                      >
                        Open the Research Window
                      </button>
                      <p className="text-[10px] leading-snug text-[#7F7667]">
                        Full energy and DA costs are shown in the Officina Scientiae window.
                      </p>
                    </div>
                  )}

                  {instrument.id === 'licensing' && (
                    <div className="space-y-1.5">
                      {licenseOptions.length === 0 ? (
                        <p data-testid="civic-license-empty" className="text-[10px] leading-snug text-[#A39887]">
                          {alliedCount === 0
                            ? 'No allied legation stands; no licence can be signed.'
                            : 'No technology is licensable yet — research the prerequisites first.'}
                        </p>
                      ) : (
                        <>
                          <label
                            htmlFor="civic-license-select"
                            className="block font-mono-num text-[10px] uppercase tracking-wider text-[#A39887]"
                          >
                            Allied licence
                          </label>
                          <select
                            id="civic-license-select"
                            data-testid="civic-license-select"
                            value={selectedLicense?.key ?? ''}
                            onChange={(event) => setLicenseChoice(event.target.value)}
                            disabled={licenseOptions.length === 0}
                            className="w-full rounded border border-[#3B322B] bg-[#0B0C14] px-2 py-1.5 text-[11px] text-[#E8D9BF] focus:border-[#D4A44A] focus:outline-none"
                          >
                            {licenseOptions.map((option) => (
                              <option key={option.key} value={option.key}>
                                {option.techName} — {option.price} DA — {option.allyName}
                              </option>
                            ))}
                          </select>
                          {selectedLicense && !selectedLicense.affordable && (
                            <p data-testid="civic-license-shortfall" className="text-[10px] text-[#F0B8B0]">
                              Need {selectedLicense.price - funds} more DA for this licence.
                            </p>
                          )}
                          <button
                            type="button"
                            data-testid="civic-license-submit"
                            disabled={!selectedLicense || !selectedLicense.affordable || !onLicenseTech}
                            onClick={handleLicense}
                            className={PRIMARY_BUTTON_CLASS}
                          >
                            License {selectedLicense?.techName ?? 'technology'} — {selectedLicense?.price ?? 0} DA
                          </button>
                          <p className="text-[10px] leading-snug text-[#7F7667]">
                            {licenseOptions.length} licensable {licenseOptions.length === 1 ? 'option' : 'options'} across{' '}
                            {alliedCount} allied {alliedCount === 1 ? 'legation' : 'legations'}.
                          </p>
                        </>
                      )}
                    </div>
                  )}

                  {instrument.id === 'trade' && (
                    <div className="space-y-1.5">
                      <div className="flex items-baseline justify-between gap-2 font-mono-num text-[10px] uppercase tracking-wider text-[#A39887]">
                        <span>Active corridors</span>
                        <span data-testid="civic-trade-stats" className="text-[#7CE0C9]">
                          {trade.active}/{trade.routes} · +{trade.net} DA/cycle
                        </span>
                      </div>
                      {offer ? (
                        <>
                          <p data-testid="civic-trade-offer" className="text-[10px] leading-snug text-[#E8D9BF]">
                            Best new lane: {offer.fromNationName} ↔ {offer.toNationName} · +{offer.netYield} DA/cycle
                          </p>
                          <button
                            type="button"
                            data-testid="civic-trade-open-best"
                            disabled={!offer.affordable || !onOpenTradeRoute}
                            onClick={handleOpenTrade}
                            className={PRIMARY_BUTTON_CLASS}
                          >
                            {offer.affordable
                              ? `Open the richest corridor — ${offer.cost} DA`
                              : `Need ${offer.cost - funds} more DA to open this lane`}
                          </button>
                          {trade.affordable > 1 && onMaximizeTradeRoutes && (
                            <button
                              type="button"
                              data-testid="civic-trade-maximize"
                              disabled={!offer.affordable}
                              onClick={handleMaximizeTrade}
                              className={SECONDARY_BUTTON_CLASS}
                            >
                              Open {trade.affordable} affordable corridors — {trade.affordableCost} DA
                            </button>
                          )}
                          <p className="text-[10px] leading-snug text-[#7F7667]">
                            {trade.openable} unblocked {trade.openable === 1 ? 'lane' : 'lanes'} remain · 200 DA per corridor ·
                            each new route thins the margin.
                          </p>
                        </>
                      ) : (
                        <p data-testid="civic-trade-empty" className="text-[10px] leading-snug text-[#A39887]">
                          No unblocked corridor awaits — every lane is already open or severed by hostility, war or a closed
                          chokepoint.
                        </p>
                      )}
                    </div>
                  )}
                </>
              ) : (
                <p
                  data-testid={`civic-instrument-${instrument.id}-lock`}
                  className="rounded border border-dashed border-[#3B322B] bg-[#0B0C14] px-2 py-1.5 text-[10px] leading-snug text-[#A39887]"
                >
                  {instrument.unlockHint}
                </p>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
};
