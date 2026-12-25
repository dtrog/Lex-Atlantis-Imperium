/**
 * The mob has a mood.
 *
 * `BoutCrowd` is a derived, never-persisted read of the bout: three counters
 * (fervor / boredom / bloodlust), a high-water mark and a verdict band. The fold
 * is exactly `createCrowd` then one `stepCrowd` per structured event, so the
 * live meter in `CombatArena3D` and the graded settlement agree by construction.
 *
 * Every output is clamped to 0..100 and `peakFervor >= fervor` always holds.
 * No randomness: the fold is a pure accumulation over `CombatVisualEvent[]`.
 */
import type {
  BoutCrowd,
  BoutCrowdVerdictId,
  BoutNarrativeInput,
  CampaignState,
  CombatState,
  CombatVisualEvent,
  SpectacleInterventionKind,
  SpectatorBout,
} from './types';
import { arenaGearSummaryForCombat } from './arenaGear';
import { arenaBoonSummaryForCombat } from './arenaHonour';
import { arenaFallenFervor } from './arenaFallen';
import { LEGACY_VERDICT_DELTAS, isSpectacleVerdict } from './verdictMemory';

const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));

/** Total arithmetic: corrupt events (NaN/Infinity) read as zero, never poison the meter. */
const finiteOr = (v: number, fallback = 0): number => (Number.isFinite(v) ? v : fallback);

/** A crowd that has just walked into the bowl: warm, but not yet committed. */
export const INITIAL_CROWD: Readonly<BoutCrowd> = Object.freeze({
  fervor: 35,
  boredom: 0,
  bloodlust: 0,
  peakFervor: 35,
  verdict: 'watchful',
});

/**
 * Some cards arrive already bloodthirsty: the mob knows what it was sold.
 * (Card-aware seeding — the rest of the meter is earned on the sand.)
 */
const CARD_BLOODLUST: Record<SpectatorBout['category'], number> = {
  monstrum_match: 14,
  ludi_asyli: 8,
  captivi_arena: 10,
  unterkind_practice: 6,
  poultry_spectacle: 2,
  beast_venatio: 12,
  child_ludus: 8,
  spouse_arena: 6,
  slave_ludus: 8,
  pram_spectacle: 8,
  cruelty_match: 16,
  hybrid_spectacle: 12,
};

/** A farce or a practice card opens with the tiers already half-tired of it. */
const CARD_BOREDOM: Record<SpectatorBout['category'], number> = {
  monstrum_match: 0,
  ludi_asyli: 0,
  captivi_arena: 0,
  unterkind_practice: 2,
  poultry_spectacle: 6,
  beast_venatio: 0,
  child_ludus: 0,
  spouse_arena: 0,
  slave_ludus: 0,
  pram_spectacle: 0,
  cruelty_match: 0,
  hybrid_spectacle: 0,
};

const VERDICT_LABEL: Record<BoutCrowdVerdictId, string> = {
  baying: 'Baying',
  roaring: 'Roaring',
  watchful: 'Watchful',
  restless: 'Restless',
  bored: 'Bored',
};

const VERDICT_LINE: Record<BoutCrowdVerdictId, string> = {
  baying: 'The mob is baying for blood — anything less will be booed.',
  roaring: 'The tiers are roaring; the card has them.',
  watchful: 'The tiers are watching, arms folded, waiting to be impressed.',
  restless: 'A restless murmur runs around the cavea — the mob wants more.',
  bored: 'The mob is bored and starting to talk over the sand.',
};

/** The verdict band, in documented order. */
function verdictBand(crowd: BoutCrowd): BoutCrowdVerdictId {
  if (crowd.fervor >= 75 && crowd.bloodlust >= 50) return 'baying';
  if (crowd.fervor >= 55) return 'roaring';
  if (crowd.boredom >= 60) return 'bored';
  if (crowd.boredom >= 40) return 'restless';
  return 'watchful';
}

/** Clamp a counter and re-derive the band and the high-water mark. */
function normalizeCrowd(crowd: BoutCrowd): BoutCrowd {
  const fervor = clamp(Math.round(finiteOr(crowd.fervor)), 0, 100);
  const boredom = clamp(Math.round(finiteOr(crowd.boredom)), 0, 100);
  const bloodlust = clamp(Math.round(finiteOr(crowd.bloodlust)), 0, 100);
  const peakFervor = clamp(Math.max(Math.round(finiteOr(crowd.peakFervor)), fervor), 0, 100);
  const next: BoutCrowd = { fervor, boredom, bloodlust, peakFervor, verdict: 'watchful' };
  next.verdict = verdictBand(next);
  return next;
}

/**
 * Seat the crowd: the campaign's durable fervor/boredom seed the meter, and the
 * card's reputation seeds bloodlust. Mid-bout reloads re-derive from here.
 */
export function createCrowd(
  campaign: CampaignState,
  card?: SpectatorBout,
  combat?: CombatState | null
): BoutCrowd {
  const record = campaign.arenaRecord;
  let fervor = clamp(Math.round(25 + (record?.crowdFervor ?? 0) / 4), 0, 100);
  // Wave 38 — every name on the Wall of Names lends the house its opening fervor.
  fervor = clamp(fervor + arenaFallenFervor(campaign), 0, 100);
  const seededBoredom = Math.round(record?.crowdBoredom ?? 0) + (card ? CARD_BOREDOM[card.category] ?? 0 : 0);
  let boredom = clamp(seededBoredom, 0, 100);
  let bloodlust = card ? CARD_BLOODLUST[card.category] ?? 0 : 0;
  // Wave 28: worn arena gear warms the tiers before the first blow. Comical
  // pieces add fervor (and cut a little boredom), humiliation rigs add
  // bloodlust, and infamy adds a small fervor bump on top.
  if (combat) {
    const gear = arenaGearSummaryForCombat(campaign, combat, card);
    if (gear.unitCount > 0) {
      fervor = clamp(fervor + Math.min(10, gear.comical * 4 + Math.min(6, gear.infamyBonus)), 0, 100);
      boredom = clamp(boredom - Math.min(4, gear.comical * 2), 0, 100);
      bloodlust = clamp(bloodlust + Math.min(8, gear.humiliation * 4), 0, 100);
    }
    // Wave 35 — byname boons also open the crowd: the Crowd's Own warms the
    // tiers, the Shamed sharpens the bloodlust, the Laughing-Stock draws a laugh.
    const boons = arenaBoonSummaryForCombat(campaign, combat, card);
    fervor = clamp(fervor + Math.min(10, boons.fervor), 0, 100);
    bloodlust = clamp(bloodlust + Math.min(8, boons.bloodlust), 0, 100);
  }
  return normalizeCrowd({
    fervor,
    boredom,
    bloodlust,
    peakFervor: fervor,
    verdict: 'watchful',
  });
}

/**
 * Fold one structured event into the crowd.
 *
 * A damage-free `attack` (a fighter swings and connects with nothing) is the
 * event-level signal that the exchange, and with it the turn, produced no
 * damage: the mob's attention slips (−4 fervor, +6 boredom, −1 bloodlust). A
 * bare `move` is milder (−1 / +2). This keeps `deriveCrowd` a strict single
 * fold — the result at event prefix *n* is exactly the incremental `stepCrowd`.
 */
export function stepCrowd(
  crowd: BoutCrowd,
  event: CombatVisualEvent,
  _ctx: { card?: SpectatorBout }
): BoutCrowd {
  let fervor = crowd.fervor;
  let boredom = crowd.boredom;
  let bloodlust = crowd.bloodlust;
  const damage = Math.max(0, finiteOr(event.damage ?? 0));
  const bigStrike = 2 + Math.min(6, Math.floor(damage / 5));

  switch (event.kind) {
    case 'hit':
      if (damage > 0) {
        fervor += bigStrike;
        boredom -= 1;
      } else if ((event.shieldDamage ?? 0) > 0) {
        fervor += 1;
        boredom -= 1;
      }
      if (event.isFlank || event.isAoE) {
        fervor += 2;
        boredom -= 1;
      }
      break;
    case 'combo':
      fervor += 6;
      boredom -= 4;
      bloodlust += 2;
      break;
    case 'defeat':
      fervor += 12;
      boredom -= 8;
      bloodlust += 10;
      break;
    case 'heal':
    case 'shield':
      fervor -= 1;
      boredom += 1;
      break;
    case 'attack':
      if (damage > 0) {
        fervor += bigStrike;
        boredom -= 1;
      } else {
        // A whiffed exchange reads as a lull: the turn produced no damage.
        fervor -= 4;
        boredom += 6;
        bloodlust -= 1;
      }
      break;
    case 'move':
      fervor -= 1;
      boredom += 2;
      break;
    default:
      break;
  }

  return normalizeCrowd({
    fervor,
    boredom,
    bloodlust,
    peakFervor: Math.max(crowd.peakFervor, fervor),
    verdict: crowd.verdict,
  });
}

/**
 * The sovereign's hand on the mob: a loosed beast or a bought crowd lifts the
 * meter immediately (dose/sabotage have no crowd line of their own).
 */
export function crowdAfterIntervention(
  crowd: BoutCrowd,
  kind: SpectacleInterventionKind
): BoutCrowd {
  let { fervor, boredom, bloodlust } = crowd;
  switch (kind) {
    case 'unleash_beast':
      fervor += 12;
      boredom -= 4;
      bloodlust += 4;
      break;
    case 'buy_mob':
      fervor += 18;
      boredom -= 6;
      break;
    case 'rip_clothes':
      // The clothes-rip (t40): scandal warms the tiers without blood.
      fervor += 8;
      boredom -= 3;
      break;
    default:
      break;
  }
  return normalizeCrowd({
    fervor,
    boredom,
    bloodlust,
    peakFervor: Math.max(crowd.peakFervor, fervor),
    verdict: crowd.verdict,
  });
}

/**
 * The single fold: seat the crowd, fold every event, apply the interventions
 * that were actually paid for, then the recorded thumbs. Legacy states with no
 * events or no ledger return the seeded crowd and never throw.
 *
 * Wave 42 (M5) — a corrupt saved bout can carry `null`, primitive or
 * kind-less elements inside `boutEvents` / `spectacleLedger`. Those entries are
 * skipped, so the fold matches a clean bout of the readable entries instead of
 * crashing the arena meter and grading.
 */
export function deriveCrowd(input: BoutNarrativeInput): BoutCrowd {
  let crowd = createCrowd(input.campaign, input.card, input.combat);
  const events: readonly unknown[] = Array.isArray(input.events) ? input.events : [];
  for (const event of events) {
    if (!event || typeof event !== 'object' || typeof (event as CombatVisualEvent).kind !== 'string') {
      continue;
    }
    crowd = stepCrowd(crowd, event as CombatVisualEvent, { card: input.card });
  }
  const interventions: readonly unknown[] = Array.isArray(input.interventions) ? input.interventions : [];
  for (const entry of interventions) {
    if (!entry || typeof entry !== 'object') continue;
    const kind = (entry as { kind?: unknown }).kind;
    if (typeof kind !== 'string') continue;
    crowd = crowdAfterIntervention(crowd, kind as SpectacleInterventionKind);
  }
  const verdict = input.combat.spectacleVerdict;
  if (isSpectacleVerdict(verdict)) {
    // Wave 96 (W2-PSY-91A): the thumb remembers. A bout resolved by the
    // current engine carries the stamped payout (satiety ladder + chant,
    // already clamped against the pre-verdict crowd); a legacy save with a
    // verdict but no payout keeps the pre-Wave-96 fresh-crowd constants.
    const stamped = input.combat.spectacleVerdictPayout;
    const stampedDeltas =
      stamped && stamped.choice === verdict && stamped.applied ? stamped.applied : null;
    const legacy = LEGACY_VERDICT_DELTAS[verdict];
    const deltas =
      stampedDeltas &&
      Number.isFinite(stampedDeltas.fervor) &&
      Number.isFinite(stampedDeltas.boredom) &&
      Number.isFinite(stampedDeltas.bloodlust)
        ? stampedDeltas
        : legacy;
    crowd = normalizeCrowdForVerdict(crowd, deltas.fervor, deltas.boredom, deltas.bloodlust);
  }
  return crowd;
}

function normalizeCrowdForVerdict(
  crowd: BoutCrowd,
  fervorDelta: number,
  boredomDelta: number,
  bloodlustDelta: number
): BoutCrowd {
  return normalizeCrowd({
    fervor: crowd.fervor + fervorDelta,
    boredom: crowd.boredom + boredomDelta,
    bloodlust: crowd.bloodlust + bloodlustDelta,
    peakFervor: Math.max(crowd.peakFervor, crowd.fervor + fervorDelta),
    verdict: crowd.verdict,
  });
}

/** The word and the one-line mob quote for the current band. */
export function crowdVerdict(crowd: BoutCrowd): {
  id: BoutCrowdVerdictId;
  label: string;
  line: string;
} {
  const id = verdictBand(crowd);
  return { id, label: VERDICT_LABEL[id], line: VERDICT_LINE[id] };
}

/** Map the meter onto the stadium's 0..1 crowd-energetic argument. */
export function stadiumFervor(crowd: BoutCrowd): number {
  const value = 0.25 + 0.75 * ((0.6 * clamp(crowd.fervor, 0, 100)) / 100 + (0.4 * clamp(crowd.bloodlust, 0, 100)) / 100);
  return clamp(value, 0, 1);
}
