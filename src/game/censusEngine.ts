/**
 * The Census — the Imperium's lustrum, every fifth cycle.
 *
 * The Chancery reads the household's worth off its own ledgers and asks the
 * sovereign to declare it under oath: honestly, low (to pay less) or high (to
 * buy a higher class). The declaration sets the *tributum* and the recorded
 * class; the class gates the higher offices. A doubtful declaration is audited
 * one cycle later — deterministically, with no dice — and the primary
 * punishment is status: a nota, a class struck, and possibly the seat the class
 * bought.
 *
 * Design notes that the docs must keep honest (see
 * `docs/reviews/improvement-sprint-2/01-census-spec.md` §3):
 * - The class ladder is a Chancery doubling on a Denarius Atlantis scale, not a
 *   Roman figure, and this engine numbers classes *opposite* to Rome (5 is the
 *   richest). The stored integer is never rendered; callers print
 *   `censusClassLabel`.
 * - The delayed, deterministic audit is a Chancery procedure, not Roman
 *   practice: Rome marked a false declarant in person and at once.
 *
 * The module is pure, total and finite-guarded: it runs at the tail of the
 * composed cycle expression in `strategyEngine`, where a throw loses a whole
 * cycle. No clock reads, no RNG, no try/catch.
 */
import type { CampaignState, CensusRecord, PolityChronicleEntry } from './types';
import { appendCulturaeEvent } from './culturaeEngine';
import { censusTributum } from './financeEngine';
import { getOfficeDef } from './polityEngine';
import { slaveValue } from './slaveEconomyEngine';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Treat undefined/NaN/Infinity as a safe 0 so a corrupt save cannot poison the assessment. */
const num = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0);

/** A whole DA figure from an untrusted save; negative/non-finite reads as 0. */
const money = (v: unknown): number => Math.max(0, num(v));

export type CensusChoiceId = 'honest' | 'low' | 'high';
export type CensusTierWord = 'quiet' | 'noted' | 'watched' | 'marked';

/** One lustrum every five cycles; the first census is due at cycle 5. */
export const CENSUS_INTERVAL_CYCLES = 5;
/** A low declaration files 60 % of the assessed valuation. */
export const CENSUS_LOW_FACTOR = 0.6;
/** A high declaration files 150 % of it. */
export const CENSUS_HIGH_FACTOR = 1.5;
/** Every declaration first forgets this much old suspicion. */
export const CENSUS_HEAT_DECAY = 10;
/** A discrepancy under 10 % is rounding, not fraud. */
export const CENSUS_UNDER_TOLERANCE = 0.1;
/** Heat load caps for the two frauds. */
export const CENSUS_HEAT_LOW_CAP = 60;
export const CENSUS_HEAT_HIGH_CAP = 40;
/** At or above this heat the next cycle's advance audits the filing. */
export const CENSUS_AUDIT_THRESHOLD = 50;
/** Suspicion added by a censorial audit (written directly, never via a second briefing). */
export const CENSUS_AUDIT_SUSPICION = 8;
/** Fine: half the discrepancy, capped. The cap is a play-feel number, not Roman. */
export const CENSUS_FINE_RATE = 0.5;
export const CENSUS_FINE_CAP = 200;
/** Dominance granted once per new peak class — the dignity of a higher rank. */
export const CENSUS_DIGNITY_DOMINANCE = 2;
/** Assessment values for the household's standing property. */
export const CENSUS_BEAST_VALUE = 200;
export const CENSUS_PLANT_VALUE = 300;
export const CENSUS_ROUTE_VALUE = 200;
/** The doubling ladder: number of thresholds at or below the declared sum. */
export const CENSUS_CLASS_THRESHOLDS = [400, 1000, 2000, 4000, 8000];
/** Minimum recorded class required to hold an office of that rank. */
export const CENSUS_OFFICE_MIN_CLASS: Record<number, number> = { 4: 2, 5: 2, 6: 3, 7: 4 };

const CENSUS_CLASS_LABELS: ReadonlyArray<{ latin: string; gloss: string }> = [
  { latin: 'capite census', gloss: 'counted by the head' },
  { latin: 'classis quinta', gloss: 'fifth class' },
  { latin: 'classis quarta', gloss: 'fourth class' },
  { latin: 'classis tertia', gloss: 'third class' },
  { latin: 'classis secunda', gloss: 'second class' },
  { latin: 'classis prima', gloss: 'first class' },
];

/** The default record: "never censused". */
function defaultCensusRecord(): CensusRecord {
  return {
    lastCensusCycle: 0,
    censusClass: 0,
    peakClass: 0,
    declaredWealth: 0,
    assessedWealth: 0,
    heat: 0,
  };
}

/**
 * What the Chancery can read off the household's own ledgers:
 * purse + appraised slaves + beasts + plants + active routes − aes alienum.
 * The state fiscus is deliberately excluded; Dominance is not wealth.
 */
export function assessCensusWealth(campaign: CampaignState): number {
  if (!campaign) return 0;
  const slaves = Array.isArray(campaign.slaves) ? campaign.slaves : [];
  let slaveSum = 0;
  for (const slave of slaves) {
    if (!slave || typeof slave !== 'object') continue;
    slaveSum += num(slaveValue(slave));
  }
  const beasts = Array.isArray(campaign.pets) ? campaign.pets.length : 0;
  const plants = Array.isArray(campaign.powerPlants) ? campaign.powerPlants.length : 0;
  const activeRoutes = Array.isArray(campaign.tradeRoutes)
    ? campaign.tradeRoutes.filter((route) => route && route.active !== false).length
    : 0;
  const total =
    num(campaign.dinarii) +
    slaveSum +
    beasts * CENSUS_BEAST_VALUE +
    plants * CENSUS_PLANT_VALUE +
    activeRoutes * CENSUS_ROUTE_VALUE -
    num(campaign.personalDebt);
  // Every term is finite-guarded above; max() keeps a negative net worth at 0.
  return Math.max(0, Number.isFinite(total) ? total : 0);
}

/** Number of class thresholds at or below the declared valuation (0 … 5). */
export function censusClassFor(declaredWealth: number): number {
  const declared = Number.isFinite(declaredWealth) ? declaredWealth : 0;
  return CENSUS_CLASS_THRESHOLDS.filter((threshold) => threshold <= declared).length;
}

/** Latin ordinal plus gloss. UI and docs print these, never the stored integer. */
export function censusClassLabel(censusClass: number): { latin: string; gloss: string } {
  const value = clamp(Number.isFinite(censusClass) ? Math.floor(censusClass) : 0, 0, 5);
  return { ...CENSUS_CLASS_LABELS[value] };
}

/** The censor's standing in words (captain ruling 4: never render the number). */
export function censusTierWord(heat: number): CensusTierWord {
  const value = clamp(num(heat), 0, 100);
  if (value >= 75) return 'marked';
  if (value >= 50) return 'watched';
  if (value >= 25) return 'noted';
  return 'quiet';
}

/** Cycle the next census falls due; 0 (never censused) opens at cycle 5. */
export function nextCensusCycle(campaign: CampaignState): number {
  return money(campaign?.census?.lastCensusCycle) + CENSUS_INTERVAL_CYCLES;
}

/** True while the docket is open: a vetted citizen at or past the due cycle. */
export function censusDue(campaign: CampaignState): boolean {
  if (!campaign || !campaign.vetting?.completed) return false;
  const cycle = num(campaign.cycle);
  return cycle >= nextCensusCycle(campaign);
}

export interface CensusDocketOption {
  choice: CensusChoiceId;
  declaredWealth: number;
  censusClass: number;
  tributum: number;
  /** > 0 only for 'high' when the purse cannot cover the bill. */
  personalDebt: number;
  /** Projected 0–100; callers render `censusTierWord(heatAfter)`, never this number. */
  heatAfter: number;
}

export interface CensusDocket {
  due: boolean;
  cycle: number;
  assessedWealth: number;
  lastCensusCycle: number;
  /** null = never censused. */
  currentClass: number | null;
  currentTierWord: CensusTierWord;
  /** All three, in order honest / low / high. */
  options: CensusDocketOption[];
}

interface DeclarationMath {
  choice: CensusChoiceId;
  declaredWealth: number;
  censusClass: number;
  tributum: number;
  paid: number;
  personalDebt: number;
  heatAfter: number;
}

/** The declaration arithmetic shared by the docket preview and the deed itself. */
function declarationMath(
  campaign: CampaignState,
  choice: CensusChoiceId,
  assessedWealth: number
): DeclarationMath {
  const assessed = Math.max(0, num(assessedWealth));
  const declaredWealth =
    choice === 'honest'
      ? assessed
      : choice === 'low'
        ? Math.round(assessed * CENSUS_LOW_FACTOR)
        : Math.round(assessed * CENSUS_HIGH_FACTOR);
  const censusClass = censusClassFor(declaredWealth);
  const tributum = censusTributum(declaredWealth, censusClass);
  const purse = Math.max(0, num(campaign?.dinarii));
  const paid = Math.min(purse, tributum);
  // Only over-declaration may create debt: a proud man borrowing to hold a rank.
  const personalDebt = choice === 'high' ? Math.max(0, tributum - paid) : 0;

  // The decade's decay first (floored at zero), then the fraud's own load.
  const base = Math.max(0, money(campaign?.census?.heat) - CENSUS_HEAT_DECAY);
  const lowHeat =
    declaredWealth < assessed * (1 - CENSUS_UNDER_TOLERANCE) && assessed > 0
      ? Math.min(CENSUS_HEAT_LOW_CAP, Math.round((100 * (assessed - declaredWealth)) / assessed))
      : 0;
  const highHeat =
    declaredWealth > assessed * (1 + CENSUS_UNDER_TOLERANCE) && declaredWealth > 0
      ? Math.min(
          CENSUS_HEAT_HIGH_CAP,
          Math.round((50 * (declaredWealth - assessed)) / declaredWealth)
        )
      : 0;
  const heatAfter = clamp(base + (choice === 'low' ? lowHeat : 0) + (choice === 'high' ? highHeat : 0), 0, 100);

  return { choice, declaredWealth, censusClass, tributum, paid, personalDebt, heatAfter };
}

/** The docket the UI renders: the assessed sum, the standing and all three offers. */
export function censusDocket(campaign: CampaignState): CensusDocket {
  const assessedWealth = assessCensusWealth(campaign);
  const hasCensus = Boolean(campaign?.census);
  return {
    due: censusDue(campaign),
    cycle: num(campaign?.cycle),
    assessedWealth,
    lastCensusCycle: money(campaign?.census?.lastCensusCycle),
    currentClass: hasCensus ? clamp(num(campaign!.census!.censusClass), 0, 5) : null,
    currentTierWord: censusTierWord(campaign?.census?.heat ?? 0),
    options: (['honest', 'low', 'high'] as const).map((choice) => {
      const math = declarationMath(campaign, choice, assessedWealth);
      return {
        choice,
        declaredWealth: math.declaredWealth,
        censusClass: math.censusClass,
        tributum: math.tributum,
        personalDebt: math.personalDebt,
        heatAfter: math.heatAfter,
      };
    }),
  };
}

/**
 * Close a census: charge the tributum from purse to fiscus, record the class,
 * apply the dignity and write the Chronicle row. `lastCensusCycle` is the cycle
 * the professio was filed in (the scheduled cycle for a silent close).
 */
function closeCensus(
  campaign: CampaignState,
  choice: CensusChoiceId,
  lastCensusCycle: number
): { state: CampaignState; math: DeclarationMath; message: string } {
  const assessedWealth = assessCensusWealth(campaign);
  const math = declarationMath(campaign, choice, assessedWealth);
  const previousPeak = clamp(num(campaign.census?.peakClass), 0, 5);
  const peakClass = Math.max(previousPeak, math.censusClass);
  const dignity = math.censusClass > previousPeak ? CENSUS_DIGNITY_DOMINANCE : 0;
  const label = censusClassLabel(math.censusClass);
  const tier = censusTierWord(math.heatAfter);

  const census: CensusRecord = {
    lastCensusCycle: Math.max(0, Math.floor(num(lastCensusCycle))),
    censusClass: math.censusClass,
    peakClass,
    declaredWealth: math.declaredWealth,
    assessedWealth,
    heat: math.heatAfter,
  };

  const entry: PolityChronicleEntry = {
    id: `chron_census_${census.lastCensusCycle}_${math.censusClass}`,
    cycle: num(campaign.cycle),
    tick: num(campaign.polityTick) + 1,
    speakers: ['Markus Vellus'],
    kind: 'civic_life',
    headline: `The Lustrum Closed: ${campaign.profile?.name ?? 'the sovereign'} recorded in the ${label.latin}`,
    body:
      `The household declared ${math.declaredWealth} DA against a Chancery assessment of ${assessedWealth} DA. ` +
      `Tributum ${math.tributum} DA was carried to the fiscus. The censor is ${tier}.`,
    clauseRef: '§2.1 Census · Tributum',
  };

  const message =
    `You declared ${math.declaredWealth} DA — ${label.latin} (${label.gloss}); ` +
    `the tributum is ${math.tributum} DA and the censor is ${tier}.` +
    (math.personalDebt > 0 ? ` ${math.personalDebt} DA of that bill goes to your personal debt.` : '');

  const state: CampaignState = {
    ...campaign,
    dinarii: num(campaign.dinarii) - math.paid,
    imperialTreasury: clamp(num(campaign.imperialTreasury) + math.paid, 0, 1_000_000),
    personalDebt: num(campaign.personalDebt) + math.personalDebt,
    dominance: clamp(num(campaign.dominance) + dignity, 0, 100),
    census,
    polityChronicle: [entry, ...(Array.isArray(campaign.polityChronicle) ? campaign.polityChronicle : [])].slice(0, 24),
    markusBriefing:
      `The lustrum is closed: ${math.declaredWealth} DA declared, ${label.latin} recorded, ` +
      `${math.tributum} DA of tributum paid. The censor is ${tier}.`,
  };
  return { state, math, message };
}

/**
 * File a declaration in the open docket. Refuses (state unchanged) when the
 * lustrum is not open, naming the cadence; the success message is the toast.
 */
export function applyCensusDeclaration(
  campaign: CampaignState,
  choice: CensusChoiceId
): { state: CampaignState; ok: boolean; message: string } {
  if (!campaign || !campaign.vetting?.completed || !censusDue(campaign)) {
    return {
      state: campaign,
      ok: false,
      message: 'The lustrum is not open. The Chancery takes the census every fifth cycle.',
    };
  }
  if (choice !== 'honest' && choice !== 'low' && choice !== 'high') {
    return { state: campaign, ok: false, message: 'The Chancery accepts no such declaration.' };
  }
  const closed = closeCensus(campaign, choice, campaign.cycle);
  return { state: closed.state, ok: true, message: closed.message };
}

/**
 * The censor's audit: one cycle after a doubtful filing, deterministic, and
 * primarily a *status* punishment. Never touches `unlockedOfficeIds`,
 * `progressionStage`, `officeApplications` or `activeAuthorityGrant` — offices
 * once held stay earned, so an audit can vacate a seat but cannot demote a run.
 */
function applyAudit(campaign: CampaignState): CampaignState {
  const census = campaign.census ?? defaultCensusRecord();
  const shortfall = Math.abs(num(census.assessedWealth) - num(census.declaredWealth));
  const fine = clamp(Math.round(CENSUS_FINE_RATE * shortfall), 0, CENSUS_FINE_CAP);
  const struckClass = Math.max(0, clamp(num(census.censusClass), 0, 5) - 1);
  const previousOfficeId = campaign.currentOfficeId;
  const previousDef = getOfficeDef(previousOfficeId);
  const minClass = CENSUS_OFFICE_MIN_CLASS[previousDef.rank];
  const seatLost = minClass !== undefined && struckClass < minClass;
  const currentOfficeId = seatLost ? 'civis' : previousOfficeId;
  const label = censusClassLabel(struckClass);

  const censusRecord: CensusRecord = {
    ...census,
    censusClass: struckClass,
    // peakClass is the highest class ever recorded; a punishment never lowers it.
    heat: 0,
  };

  const seatClause = seatLost
    ? ` The seat of ${previousDef.title} is vacated; the class no longer supports it.`
    : '';

  const entry: PolityChronicleEntry = {
    id: `chron_census_audit_${num(campaign.cycle)}_${struckClass}`,
    cycle: num(campaign.cycle),
    tick: num(campaign.polityTick) + 1,
    speakers: ['Markus Vellus'],
    kind: 'civic_life',
    headline: `Audit of the Lustrum: ${campaign.profile?.name ?? 'the sovereign'} struck`,
    body:
      `The censors compared the declaration (${num(census.declaredWealth)} DA) with the ledgers ` +
      `(${num(census.assessedWealth)} DA). A nota censoria was entered: a fine of ${fine} DA, ` +
      `one class struck (${label.latin}), and the ledger settled.${seatClause}`,
    clauseRef: '§2.1 Census · Nota Censoria',
  };

  const audited: CampaignState = {
    ...campaign,
    dinarii: Math.max(0, num(campaign.dinarii) - fine),
    // Written directly, not through accrueImperialSuspicion: that helper would
    // overwrite the briefing with its own line (precedent: markusLedger.ts).
    imperialSuspicion: clamp(num(campaign.imperialSuspicion) + CENSUS_AUDIT_SUSPICION, 0, 100),
    census: censusRecord,
    currentOfficeId,
    polityChronicle: [entry, ...(Array.isArray(campaign.polityChronicle) ? campaign.polityChronicle : [])].slice(0, 24),
    markusBriefing:
      `A nota censoria is entered against your name: a fine of ${fine} DA, one class struck ` +
      `(${label.latin}).${seatClause}`,
  };

  return {
    ...audited,
    culturaeEntries: appendCulturaeEvent(audited, {
      title: `Nota Censoria: ${campaign.profile?.name ?? 'the sovereign'}`,
      latinSubtitle: 'Censura Perpetua · Nota Censoria',
      category: 'Exemplum Infamiae',
      clauseRef: '§2.1 Census · Nota Censoria',
      encounteredIn: 'Polity — The Lustrum',
      summary: `A doubtful professio was audited: ${fine} DA fine and the ${label.latin} struck.`,
      fullLoreExplanation:
        `A nota censoria is an exemplum infamiae — the mark a censor entered against a name, ` +
        `remembered long after the fine is forgotten. The Imperium's Chancery, which abolished the ` +
        `censorship and kept the census, audits a doubtful declaration one cycle after it is filed. ` +
        `Rome marked the false declarant in person and at once; the delay is a Chancery procedure, ` +
        `not a Roman one, and the class numbering is a Chancery invention on a Denarius Atlantis scale.`,
    }),
  };
}

/**
 * The cycle helper. Runs after `cycle` has been incremented: audits a doubtful
 * filing from an earlier cycle, then closes any docket the player left open
 * honestly — silence is an honest declaration; the fraud must be an act.
 */
export function stepCensus(campaign: CampaignState): CampaignState {
  if (!campaign || campaign.endingReached || !campaign.vetting?.completed) return campaign;
  let state = campaign;

  if (
    money(state.census?.heat) >= CENSUS_AUDIT_THRESHOLD &&
    num(state.cycle) > money(state.census?.lastCensusCycle)
  ) {
    state = applyAudit(state);
  }

  const scheduled = nextCensusCycle(state);
  if (num(state.cycle) > scheduled) {
    state = closeCensus(state, 'honest', scheduled).state;
  }
  return state;
}

/**
 * The office gate. Returns null when the rank is ungated, the recorded class
 * meets the minimum, or the campaign has never been censused — the mandatory
 * grandfather clause that keeps every old save and test fixture ungated.
 * The sentence names the class and the remedy, never the stored integer.
 */
export function censusOfficeShortfall(campaign: CampaignState, rank: number): string | null {
  if (!campaign) return null;
  if (money(campaign.census?.lastCensusCycle) === 0) return null;
  const minClass = CENSUS_OFFICE_MIN_CLASS[rank];
  if (minClass === undefined) return null;
  const recorded = clamp(num(campaign.census?.censusClass), 0, 5);
  if (recorded >= minClass) return null;

  const required = censusClassLabel(minClass);
  const current = recorded === 0 ? 'the capite census' : censusClassLabel(recorded).gloss;
  const requiredWord = required.gloss.replace(' ', '-');
  return (
    `The Chancery requires a ${requiredWord} valuation ` +
    `(your last declaration stood at ${current}) — declare at the next lustrum.`
  );
}
