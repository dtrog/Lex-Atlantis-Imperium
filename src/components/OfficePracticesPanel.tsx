import React, { useState } from 'react';
import type { CampaignState, OfficePracticeId, PsychState } from '../game/types';
import {
  OFFICE_PRACTICE_IDS,
  CHANCERY_PURSE_DA,
  CHANCERY_AUDIT_GLOSS,
  CHANCERY_AUDIT_LABELS,
  PSYCH_STATE_LABELS,
  chanceryChoiceProtocolId,
  nextDocketCycle,
  previewChemistOutcome,
  previewEugenicistOutcome,
  previewPsychArenaStats,
  psychStateLabel,
  roosterFarcePurse,
  officePracticeView,
  stateOf,
  type ChemistOutcomePreview,
  type EugenicistOutcomePreview,
  type OfficePracticeProtocolOption,
  type OfficePracticeSubjectOption,
  type OfficePracticeView,
  type PracticeStatChange,
} from '../game/officePractices';
import { LUDI_ASYLI_FIGHTER_BASE } from '../game/combatEngine';
import { ASSET_PATHS } from '../game/data';
import { OFFICE_CHANCERY_CREST, OFFICE_CRESTS } from '../game/officeCrests';
import { isMarkusInPower, markusPurgeImminent, markusStandingTier } from '../game/markusLedger';
import { aetherCapacity } from '../game/diplomacyEngine';

interface OfficePracticesPanelProps {
  campaign: CampaignState;
  onPerformOfficePractice: (officeId: OfficePracticeId, protocolId: string, subjectId: string) => void;
}

const OFFICE_ART: Record<OfficePracticeId, string> = {
  eugenicist: ASSET_PATHS.officeEugenicistArt,
  chemist: ASSET_PATHS.officeChemistArt,
  psychiatrist: ASSET_PATHS.officePsychiatristArt,
  executioner: ASSET_PATHS.officeExecutionerArt,
  libitinarius: ASSET_PATHS.officeLibitinariusArt,
};

function costLabel(costDA: number, costEnergy: number): string {
  const parts: string[] = [];
  if (costDA > 0) parts.push(`${costDA} DA`);
  if (costEnergy > 0) parts.push(`${costEnergy} energy`);
  return parts.length > 0 ? parts.join(' · ') : 'No materials';
}

function finiteNumber(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

/** Wave 34 — one sanitized subject-ledger stat; corrupt/missing values read 0. */
function ledgerStat(value: unknown): number {
  return Math.max(0, Math.min(12, Math.round(finiteNumber(value) ?? 0)));
}

/** Wave 34 — floored/clamped health for the subject ledger; corrupt/missing → none. */
function ledgerHealth(value: unknown): number | undefined {
  const n = finiteNumber(value);
  return n === undefined ? undefined : Math.max(0, Math.min(100, Math.round(n)));
}

/** Wave 34 — floored/clamped dose or splice counter; corrupt/missing → none. */
function ledgerCount(value: unknown, max: number): number | undefined {
  const n = finiteNumber(value);
  return n === undefined ? undefined : Math.max(0, Math.min(max, Math.floor(n)));
}

function hasSubjectLedger(subject: OfficePracticeSubjectOption | undefined): boolean {
  return (
    !!subject &&
    (!!subject.stats ||
      finiteNumber(subject.health) !== undefined ||
      finiteNumber(subject.geneticTier) !== undefined ||
      finiteNumber(subject.chemistDoses) !== undefined ||
      subject.psychState !== undefined)
  );
}

function protocolTooltip(protocol: OfficePracticeProtocolOption): string {
  const audit = `Chancery ${CHANCERY_AUDIT_LABELS[protocol.auditVerdict]}: ${CHANCERY_AUDIT_GLOSS[protocol.auditVerdict]}`;
  return `${protocol.available ? protocol.effect : `${protocol.reason} ${protocol.effect}`} — ${audit}`;
}

/**
 * Wave 29 — exact copy for the Psychiatrist's live Ludi Asyli preview. The
 * current effective state (which follows an enslaved twin, via `stateOf`)
 * and the three protocol outcomes all run through the shared engine helper.
 */
function psychArenaPreviewCopy(campaign: CampaignState, subjectId: string): string {
  const base = LUDI_ASYLI_FIGHTER_BASE;
  const statline = (state: PsychState): string => {
    const stats = previewPsychArenaStats(state, base);
    return `${stats.hp} HP · ${stats.attack} ATK · ${stats.shield} SHD`;
  };
  const nowState = stateOf(campaign, subjectId);
  const nowLabel = PSYCH_STATE_LABELS[nowState].split(' — ')[0];
  return (
    `On the sand, before calling boons (Ludi Asyli ${base.hp} HP · ${base.attack} ATK · ${base.shield} shield): ` +
    `now ${nowLabel} ${statline(nowState)} · Serene ${statline('serene')} · Devout ${statline('devout')} · Feral ${statline('feral')}`
  );
}

/**
 * Wave 38 — short, wrap-friendly copy for the Chemist/Eugenicist pre-commit
 * outcome previews. Every number comes from the shared engine preview helpers,
 * which in turn drive the real `performOfficePractice` arithmetic.
 */
const CHEMIST_PROTOCOL_SHORT: Record<string, string> = {
  fury: 'Fury',
  serenity: 'Serenity',
  clarity: 'Clarity',
};

const EUGENICIST_PROTOCOL_SHORT: Record<string, string> = {
  legion: 'Legion',
  venator: 'Venator',
  oracle: 'Oracle',
};

const PSYCH_STATE_SHORT: Record<PsychState, string> = {
  steady: 'Steady',
  feral: 'Feral',
  serene: 'Serene',
  devout: 'Devout',
  lucid: 'Lucid',
};

function statChangeCopy(changes: PracticeStatChange[]): string {
  return changes.map((change) => `${change.stat} ${change.from}→${change.to}`).join(' · ');
}

export function chemistOutcomeCopy(outcome: ChemistOutcomePreview): string {
  const head = `${CHEMIST_PROTOCOL_SHORT[outcome.protocolId] ?? outcome.protocolId} → ${PSYCH_STATE_SHORT[outcome.nextState]}`;
  const dependence = `Addiction +${outcome.addictionDelta} (${outcome.addictionBefore}→${outcome.addictionAfter})`;
  if (outcome.capped) {
    const cap = `${head} · stats fixed · only the condition shifts`;
    // A corrupt over-cap health is still clamped 1–100 by the real practice.
    return outcome.healthAfter !== outcome.healthBefore
      ? `${cap} · health ${outcome.healthBefore}→${outcome.healthAfter} · ${dependence}`
      : `${cap} · ${dependence}`;
  }
  const parts = [head, statChangeCopy(outcome.statChanges)];
  if (outcome.healthDelta !== 0 || outcome.healthAfter !== outcome.healthBefore) {
    parts.push(`health ${outcome.healthBefore}→${outcome.healthAfter}`);
  }
  parts.push(dependence);
  return parts.join(' · ');
}

/**
 * Wave 40 — the splice's full consequence in one line: the old attribute /
 * health / tier / condition readback, plus the arena unit the player will
 * actually receive (before → after phenotype), the strain carried now and
 * the warnings that make a capped, no-gain or Lucid-clearing splice legible.
 */
export function eugenicistOutcomeCopy(outcome: EugenicistOutcomePreview): string {
  const before = outcome.arenaBefore;
  const after = outcome.arenaAfter;
  const head =
    `${EUGENICIST_PROTOCOL_SHORT[outcome.protocolId] ?? outcome.protocolId} → ${statChangeCopy(outcome.statChanges)} · ` +
    `health ${outcome.healthBefore}→${outcome.healthAfter} · ` +
    `tier ${outcome.tierBefore}/3→${outcome.tierAfter}/3 · ${PSYCH_STATE_SHORT[outcome.nextState]}`;
  const sandRead = (stat: typeof before) =>
    `${stat.attack} ATK · ${stat.hp} HP · ${stat.shield} shield · ${stat.armor} armour · move ${stat.moveRange}`;
  const sand =
    ` · on the sand: ${sandRead(before)} → ${sandRead(after)}` +
    (outcome.phenotypeGrant ? ` (${outcome.phenotypeGrant})` : ' (no strain trait: Lucid is its axis)');
  const warnings: string[] = [];
  if (outcome.capped) warnings.push('tier capped at 3/3');
  if (outcome.noStatGain) warnings.push('no stat gain');
  if (outcome.clearsLucid) warnings.push('clears Lucid');
  return (
    `${head}${sand} · current strain: ${outcome.currentStrain}` +
    (warnings.length > 0 ? ` · ⚠ ${warnings.join(' · ')}` : '')
  );
}

function markusStandingLine(campaign: CampaignState): string {
  if (!isMarkusInPower(campaign) || campaign.endingReached) {
    return 'The Shadow Chancellor keeps his verdicts in the margin — SEALED, NOTED, FLAGGED. They bind only once Markus Vellus has taken the Shadow Chancellor’s seat.';
  }
  const tier = markusStandingTier(campaign.markusDispleasure);
  const base =
    tier === 'quiet'
      ? 'The Chancery is quiet.'
      : tier === 'noted'
        ? 'The Chancery has noted you.'
        : tier === 'due'
          ? 'A debt to the Chancery is accruing.'
          : 'The Chancery will levy what it is owed.';
  return `${base}${markusPurgeImminent(campaign) ? ' The Chancery is preparing a purge.' : ''}`;
}

/**
 * Wave 16–18 — five playable Doctrinal Offices, now with unique art, a compact
 * accordion (the held office opens first), per-protocol pricing and the
 * Chancery Audit. Every state and verdict comes from the pure engine view;
 * all action buttons stay in the DOM (hidden while collapsed) so tests and
 * deep links keep working.
 */
export const OfficePracticesPanel: React.FC<OfficePracticesPanelProps> = ({
  campaign,
  onPerformOfficePractice,
}) => {
  const [subjectChoices, setSubjectChoices] = useState<Partial<Record<OfficePracticeId, string>>>({});
  const [openOffices, setOpenOffices] = useState<Partial<Record<OfficePracticeId, boolean>>>({});
  const views: OfficePracticeView[] = OFFICE_PRACTICE_IDS.map((id) => officePracticeView(campaign, id));
  const inPower = isMarkusInPower(campaign) && !campaign.endingReached;
  const aetherCap = aetherCapacity(campaign);
  const aetherStockRaw = Number.isFinite(campaign.energyStockpile) ? campaign.energyStockpile : 0;
  const aetherStock = Math.min(aetherCap, Math.max(0, aetherStockRaw));
  const aetherPips = Math.max(1, Math.ceil(aetherCap / 20));
  const filledAetherPips = Math.min(aetherPips, Math.floor(aetherStock / 20));
  const aetherHeadroom = Math.max(0, aetherCap - aetherStock);
  const firstReadyOffice = OFFICE_PRACTICE_IDS.find((id) => {
    const v = officePracticeView(campaign, id);
    return v.protocols.some((p) => p.available) && v.subjects.length > 0;
  });
  const psychLegend = (['feral', 'serene', 'devout', 'lucid'] as const)
    .map((state) => `${state[0].toUpperCase()}${state.slice(1)}: ${PSYCH_STATE_LABELS[state].split(' — ')[1]}`)
    .join(' · ');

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

      <section
        data-testid="office-practica-audit"
        data-markus-in-power={inPower ? 'true' : 'false'}
        className="flex flex-col gap-2 rounded border border-[#4A3B2C] bg-[#121016] p-2 sm:flex-row"
      >
        <img
          src={ASSET_PATHS.officeMarkusAuditArt}
          alt=""
          aria-hidden="true"
          className={`w-full sm:w-32 h-20 shrink-0 rounded object-cover border border-[#C89B54] ${
            inPower ? '' : 'grayscale opacity-60'
          }`}
        />
        <img
          src={OFFICE_CHANCERY_CREST}
          alt=""
          aria-hidden="true"
          data-testid="office-chancery-crest"
          loading="lazy"
          decoding="async"
          className={`hidden h-20 w-20 shrink-0 rounded-full object-cover ring-1 ring-[#C89B54]/70 sm:block ${
            inPower ? 'shadow-[0_0_18px_rgba(200,155,84,0.35)]' : 'grayscale opacity-60'
          }`}
        />
        <div className="min-w-0 space-y-0.5">
          <div className="font-mono-num text-[9px] uppercase tracking-widest text-[#C89B54]">
            Chancery Audit · Markus Vellus
          </div>
          <p className="text-[10px] leading-snug text-[#C6BAA6]">
            {inPower
              ? 'The Shadow Chancellor reads every protocol before it is performed. SEALED eases his displeasure by 1 · FLAGGED adds 2 · NOTED writes nothing.'
              : 'The Shadow Chancellor keeps his verdicts in the margin — SEALED, NOTED, FLAGGED. They bind only once Markus Vellus has taken the Shadow Chancellor’s seat.'}
          </p>
          <p className="font-mono-num text-[10px] text-[#E0B04E]">{markusStandingLine(campaign)}</p>
          <p data-testid="office-practice-purse-copy" className="text-[10px] leading-snug text-[#C6BAA6]">
            {inPower
              ? `The Chancery’s Purse · this cycle he pays ${CHANCERY_PURSE_DA} DA for the marked rite in each office. His audit still takes its due.`
              : 'The Chancery’s Purse · the rite is marked in the margin; no stipend is paid while the seal is advisory.'}
          </p>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-2 xl:grid-cols-2">
        {views.map((view) => {
          const preferred = subjectChoices[view.id];
          const selectedSubjectId = view.subjects.some((subject) => subject.id === preferred)
            ? preferred
            : view.subjects[0]?.id;
          const hasSubject = selectedSubjectId !== undefined;
          const selectedSubject = view.subjects.find((subject) => subject.id === selectedSubjectId);
          const officeLocked = !view.officeHeld;
          const reason = view.protocols.find((p) => !p.available)?.reason ?? '';
          const badge = view.usedThisCycle
            ? 'PERFORMED THIS CYCLE'
            : officeLocked
              ? 'OFFICE REQUIRED'
              : reason
                ? 'NOT READY'
                : 'READY';
          const defaultOpen =
            campaign.currentOfficeId === view.id ||
            (campaign.currentOfficeId === 'imperator' && view.id === firstReadyOffice);
          const open = openOffices[view.id] ?? defaultOpen;
          const nextProtocolId = chanceryChoiceProtocolId(view.id, nextDocketCycle(campaign.cycle));
          const nextProtocolName = view.protocols.find((p) => p.id === nextProtocolId)?.name;
          const showLedger =
            (view.id === 'chemist' || view.id === 'eugenicist') &&
            hasSubjectLedger(selectedSubject);
          const ledgerStats = showLedger ? selectedSubject?.stats : undefined;
          const ledgerHealthValue = showLedger ? ledgerHealth(selectedSubject?.health) : undefined;
          const ledgerDoses = showLedger
            ? (ledgerCount(selectedSubject?.chemistDoses, 2) ?? 0)
            : 0;
          const ledgerTier = showLedger
            ? (ledgerCount(selectedSubject?.geneticTier, 3) ?? 0)
            : 0;
          const chemistOutcomes =
            view.id === 'chemist' && showLedger
              ? view.protocols
                  .map((protocol) => previewChemistOutcome(selectedSubject, protocol.id))
                  .filter((outcome): outcome is ChemistOutcomePreview => outcome !== null)
              : [];
          const eugenicistOutcomes =
            view.id === 'eugenicist' && showLedger
              ? view.protocols
                  .map((protocol) => previewEugenicistOutcome(selectedSubject, protocol.id))
                  .filter((outcome): outcome is EugenicistOutcomePreview => outcome !== null)
              : [];
          return (
            <article
              key={view.id}
              data-office-practice={view.id}
              data-practice-used={view.usedThisCycle ? 'true' : 'false'}
              data-practice-office-held={officeLocked ? 'false' : 'true'}
              className="rounded border border-[#342C26] bg-[#121016] p-2.5 space-y-2"
            >
              <button
                type="button"
                data-testid={`office-practice-toggle-${view.id}`}
                aria-expanded={open}
                aria-controls={`office-practice-body-${view.id}`}
                onClick={() =>
                  setOpenOffices((prev) => ({ ...prev, [view.id]: !(prev[view.id] ?? defaultOpen) }))
                }
                className="flex w-full items-start justify-between gap-2 text-left"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <img
                    src={OFFICE_CRESTS[view.id]}
                    alt=""
                    aria-hidden="true"
                    data-testid={`office-crest-${view.id}`}
                    loading="lazy"
                    decoding="async"
                    className="h-10 w-10 shrink-0 rounded-full object-cover ring-1 ring-[#C89B54]/70 shadow-[0_4px_10px_rgba(0,0,0,0.45)]"
                  />
                  <span className="min-w-0">
                    <span className="block font-mono-num text-[8px] uppercase tracking-widest text-[#C89B54]">
                      {view.latin}
                    </span>
                    <span className="block font-display text-sm font-bold uppercase tracking-wider text-[#F5DBA0]">
                      {view.name}
                    </span>
                  </span>
                </span>
                <span className="shrink-0 rounded border border-[#4A3B2C] px-1.5 py-0.5 font-mono-num text-[8px] uppercase tracking-wider text-[#C6BAA6]">
                  {badge}
                </span>
              </button>
              {nextProtocolName ? (
                <p
                  data-testid={`office-next-docket-${view.id}`}
                  data-next-protocol={nextProtocolId}
                  title="Next cycle's marked rite (Chancery's Purse)."
                  className="font-mono-num text-[8px] leading-snug text-[#8E8476]"
                >
                  Next docket · {nextProtocolName}
                </p>
              ) : null}
              {!open && reason ? (
                <p className="font-mono-num text-[9px] leading-snug text-[#8E8476]">{reason}</p>
              ) : null}

              <div
                id={`office-practice-body-${view.id}`}
                hidden={!open}
                className="space-y-2"
              >
                <img
                  src={OFFICE_ART[view.id]}
                  alt=""
                  aria-hidden="true"
                  className="h-28 w-full rounded border border-[#2F2822] object-cover"
                />
                <p className="text-[10px] leading-snug text-[#A39887]">{view.blurb}</p>
                {view.id === 'libitinarius' && (
                  <div
                    data-testid="office-aether-pips"
                    className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded border border-[#2F2822] bg-[#0D0B10] px-2 py-1.5"
                  >
                    <div className="flex flex-wrap gap-0.5" aria-hidden="true">
                      {Array.from({ length: aetherPips }, (_, index) => (
                        <span
                          key={index}
                          data-filled={index < filledAetherPips ? 'true' : 'false'}
                          className={`h-2 w-2 rounded-sm ${
                            index < filledAetherPips
                              ? 'bg-[#E0B04E] shadow-[0_0_4px_rgba(224,176,78,0.55)]'
                              : 'bg-[#2E2A24]'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="font-mono-num text-[9px] text-[#C6BAA6]">
                      {aetherStock}/{aetherCap} aether · {aetherHeadroom} free · Study up to +20
                    </span>
                  </div>
                )}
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
                {showLedger && (
                  <div
                    data-testid={`office-subject-ledger-${view.id}`}
                    className="flex flex-wrap items-center gap-x-2 gap-y-0.5 rounded border border-[#2F2822] bg-[#0D0B10] px-2 py-1.5 font-mono-num text-[8px] leading-snug text-[#C6BAA6]"
                  >
                    {ledgerStats ? (
                      <span>
                        MGT {ledgerStat(ledgerStats.might)} · AGI {ledgerStat(ledgerStats.agility)} · INT{' '}
                        {ledgerStat(ledgerStats.intellect)} · CHA {ledgerStat(ledgerStats.charisma)} · CUN{' '}
                        {ledgerStat(ledgerStats.cunning)} · RES {ledgerStat(ledgerStats.resilience)}
                      </span>
                    ) : null}
                    {ledgerHealthValue !== undefined ? (
                      <span>health {ledgerHealthValue}</span>
                    ) : null}
                    {view.id === 'chemist' ? (
                      <>
                        <span>Dose {ledgerDoses}/2</span>
                        <span>{psychStateLabel(selectedSubject?.psychState)}</span>
                      </>
                    ) : (
                      <span>Splice tier {ledgerTier}/3</span>
                    )}
                  </div>
                )}
                {view.id === 'chemist' && chemistOutcomes.length > 0 && (
                  <div
                    data-testid="office-chemist-outcome-preview"
                    className="space-y-0.5 rounded border border-[#2F2822] bg-[#0D0B10] px-2 py-1.5 font-mono-num text-[8px] leading-snug text-[#C6BAA6]"
                  >
                    <div className="uppercase tracking-wider text-[#8E8476]">
                      Chemist outcome preview · Dose {chemistOutcomes[0].dosesBefore}/2
                      {chemistOutcomes[0].capped ? ' · capped' : ''}
                    </div>
                    {chemistOutcomes.map((outcome) => (
                      <div key={outcome.protocolId}>{chemistOutcomeCopy(outcome)}</div>
                    ))}
                  </div>
                )}
                {view.id === 'eugenicist' && eugenicistOutcomes.length > 0 && (
                  <div
                    data-testid="office-eugenicist-outcome-preview"
                    className="space-y-0.5 rounded border border-[#2F2822] bg-[#0D0B10] px-2 py-1.5 font-mono-num text-[8px] leading-snug text-[#C6BAA6]"
                  >
                    <div className="uppercase tracking-wider text-[#8E8476]">
                      Eugenicist outcome preview
                    </div>
                    {eugenicistOutcomes.map((outcome) => (
                      <div key={outcome.protocolId}>{eugenicistOutcomeCopy(outcome)}</div>
                    ))}
                  </div>
                )}
                {view.id === 'psychiatrist' && selectedSubject && (
                  <p
                    data-testid="office-psych-arena-preview"
                    className="rounded border border-[#3B322B] bg-[#0D0B10] px-2 py-1.5 font-mono-num text-[9px] leading-snug text-[#C6BAA6]"
                  >
                    {psychArenaPreviewCopy(campaign, selectedSubject.id)}
                  </p>
                )}
                {view.id === 'executioner' && selectedSubject?.intel !== undefined && (
                  <p
                    data-testid="office-executioner-preview"
                    className="rounded border border-[#3B322B] bg-[#0D0B10] px-2 py-1.5 font-mono-num text-[9px] leading-snug text-[#C6BAA6]"
                  >
                    Sentence preview · Rooster Farce on {selectedSubject.name}:{' '}
                    <strong className="text-[#F5DBA0]">+{roosterFarcePurse(selectedSubject.intel)} DA</strong>{' '}
                    (intel {selectedSubject.intel}) · Public Example +4 dominance · Quiet Mercy +4 ethics
                  </p>
                )}

                <div className="grid grid-cols-1 gap-1.5 md:grid-cols-3">
                  {view.protocols.map((protocol) => {
                    const usable = protocol.available && hasSubject;
                    const tooltip = protocolTooltip(protocol);
                    const auditLabel = CHANCERY_AUDIT_LABELS[protocol.auditVerdict];
                    const isPurseMarked =
                      protocol.markedForPurse ||
                      (!inPower && chanceryChoiceProtocolId(view.id, campaign.cycle) === protocol.id);
                    const auditClasses =
                      protocol.auditVerdict === 'sealed'
                        ? 'border-[#C89B54] text-[#F5DBA0]'
                        : protocol.auditVerdict === 'flagged'
                          ? 'border-[#B78067] text-[#F0A0A0]'
                          : 'border-[#3B322B] text-[#A39887]';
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
                        <span className="mt-0.5 flex items-center gap-1">
                          <span
                            data-testid={`office-practice-audit-${view.id}-${protocol.id}`}
                            data-audit-verdict={protocol.auditVerdict}
                            className={`rounded-full border px-1.5 font-mono-num text-[7px] uppercase tracking-wider ${auditClasses}`}
                          >
                            {auditLabel}
                          </span>
                          {isPurseMarked && (
                            <span
                              data-testid={`office-practice-purse-${view.id}-${protocol.id}`}
                              className={`rounded-full border px-1.5 font-mono-num text-[7px] uppercase tracking-wider ${
                                protocol.markedForPurse
                                  ? 'border-[#C89B54] bg-[#2D2415] text-[#F5DBA0]'
                                  : 'border-[#3B322B] text-[#8E8476]'
                              }`}
                            >
                              {protocol.markedForPurse
                                ? `His purse · +${CHANCERY_PURSE_DA} DA`
                                : 'Marked in the margin'}
                            </span>
                          )}
                          <span className="font-mono-num text-[8px] italic text-[#C6BAA6]">
                            “{protocol.auditRemark}”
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
              </div>
            </article>
          );
        })}
      </div>

      <p
        data-testid="office-practica-psych-legend"
        className="font-mono-num text-[8px] leading-snug text-[#8E8476]"
      >
        Psychological states on the sand — {psychLegend}. Steady has no effect. Psyche is the
        asylum’s recovery and private-practice measure; it does not set the arena condition — care
        (Rehabilitate) returns a patient to Steady.
      </p>
    </section>
  );
};
