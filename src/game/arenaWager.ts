/**
 * The Purse and the Odds — the sovereign's own pre-fight wager (Wave 2).
 *
 * During the player's first turn of a `gladiator_games` bout the throne may back
 * its own card on one of two markets. (The opening ally exchange auto-resolves
 * before the player can click, so `lastActionSeq` is already set on turn 1; the
 * gate is the player's first turn, not a literal zero action counter.)
 *
 * - `win`       pays when the bout ends in victory;
 * - `spectacle` pays when the final grade's `spectacle >= 65`.
 *
 * The module is pure and deterministic: it never reads a clock or an RNG. Odds
 * are computed from the living roster (current `hp + attack + armor`) and the
 * enemy card, the stake is locked at placement, and the whole wager rides on
 * `CombatState.arenaWager` so a mid-bout save cannot place or settle twice.
 *
 * Formulas (also mirrored in `doctrine/arena-breeding-gambling.md`):
 *
 * ```
 * enemyPower  = Σ (hp + attack + armor) over living enemy units   (hp > 0)
 * playerPower = Σ (hp + attack + armor) over living player units  (hp > 0)
 * ratio       = enemyPower / max(1, playerPower)
 * win         = round2(clamp(0.80 + 0.70 × ratio, 1.40, 3.50))
 * elite       = 1 if any living enemy's roleTag names an elite commander,
 *               otherwise 0
 * spectacle   = round2(clamp(1.60 + 0.15 × (livingEnemies − 1) + 0.45 × elite,
 *                             1.60, 2.40))
 * ```
 *
 * `NaN`/missing stats count as `0`, so every returned odds value is finite.
 */
import type {
  ArenaBetKind,
  CampaignState,
  CombatOutcome,
  CombatState,
  CombatUnit,
  SpectacleGrade,
} from './types';

/** The throne's stake: whole DA, at least 25, at most 500, never more than a quarter of the purse. */
export const WAGER_LIMITS = { min: 25, max: 500, maxShare: 0.25 } as const;

/** Clamp bounds for the two markets. */
const WIN_ODDS = { min: 1.4, max: 3.5 } as const;
const SPECTACLE_ODDS = { min: 1.6, max: 2.4 } as const;

/** The spectacle market pays at or above this graded score. */
export const SPECTACLE_PAYOUT_FLOOR = 65;

/** Role tags that mark an enemy as an elite presence on the card. */
const ELITE_ROLE_MARKERS = ['elite', 'chief', 'arbiter', 'executioner', 'warlord'] as const;

const clamp = (value: number, lo: number, hi: number): number =>
  Math.max(lo, Math.min(hi, value));

/** NaN / Infinity / missing become 0 so corrupt saves cannot poison the odds. */
const finite = (value: unknown): number =>
  typeof value === 'number' && Number.isFinite(value) ? value : 0;

const round2 = (value: number): number => Math.round(value * 100) / 100;

function livingUnits(units: CombatUnit[] | undefined, faction: CombatUnit['faction']): CombatUnit[] {
  if (!Array.isArray(units)) return [];
  return units.filter(
    (unit) => Boolean(unit) && unit.faction === faction && finite(unit.hp) > 0
  );
}

/** Σ(hp + attack + armor) over living units of one faction. */
function factionPower(units: CombatUnit[] | undefined, faction: CombatUnit['faction']): number {
  return livingUnits(units, faction).reduce(
    (sum, unit) => sum + finite(unit.hp) + finite(unit.attack) + finite(unit.armor),
    0
  );
}

/** Any living enemy whose role tag names an elite commander. */
function hasElitePresence(units: CombatUnit[] | undefined): boolean {
  return livingUnits(units, 'enemy').some((unit) => {
    const tag = typeof unit.roleTag === 'string' ? unit.roleTag.toLowerCase() : '';
    return ELITE_ROLE_MARKERS.some((marker) => tag.includes(marker));
  });
}

/**
 * Live odds for both markets. Deterministic, finite, and clamped even when the
 * combat state is empty or numerically corrupt.
 */
export function computeWagerOdds(combat: CombatState): { win: number; spectacle: number } {
  const enemyPower = factionPower(combat?.units, 'enemy');
  const playerPower = factionPower(combat?.units, 'player');
  const ratio = enemyPower / Math.max(1, playerPower);

  const win = round2(clamp(0.8 + 0.7 * ratio, WIN_ODDS.min, WIN_ODDS.max));

  const livingEnemies = livingUnits(combat?.units, 'enemy').length;
  const elite = hasElitePresence(combat?.units) ? 1 : 0;
  const spectacle = round2(
    clamp(
      SPECTACLE_ODDS.min + 0.15 * (livingEnemies - 1) + 0.45 * elite,
      SPECTACLE_ODDS.min,
      SPECTACLE_ODDS.max
    )
  );

  return { win, spectacle };
}

function oddsFor(odds: { win: number; spectacle: number }, kind: ArenaBetKind): number {
  if (kind === 'win') return odds.win;
  if (kind === 'spectacle') return odds.spectacle;
  return 0;
}

/** The largest legal stake for a purse: `floor(dinarii × 0.25)`, never above the table max. */
function stakeCap(dinarii: number): number {
  const purse = Math.max(0, finite(dinarii));
  return Math.min(WAGER_LIMITS.max, Math.floor(purse * WAGER_LIMITS.maxShare));
}

/** `stake → total return (profit)` for quoting a wager before it is placed. */
export interface ArenaWagerQuote {
  /** The stake the sovereign would put up. */
  stake: number;
  /** Total returned if the market lands — the stake included. */
  payout: number;
  /** `payout − stake`, positive on any winning quote. */
  profit: number;
}

/** Quote a stake at locked odds using the same rounding as `placeArenaWager`. */
export function quoteArenaWager(stake: number, odds: number): ArenaWagerQuote {
  const safeStake = Math.max(0, finite(stake));
  const safeOdds = Math.max(0, finite(odds));
  const payout = Math.round(safeStake * safeOdds);
  return { stake: safeStake, payout, profit: payout - safeStake };
}

/**
 * A placed wager projected against the final result (the verdict card's
 * pre-settlement view). Pure: it mirrors `settleArenaWager`'s decision without
 * touching the treasury or marking the wager settled.
 */
export interface ArenaWagerResult {
  kind: ArenaBetKind;
  /** The stake locked at placement. */
  stake: number;
  /** The locked multiplier. */
  odds: number;
  /** Total returned on a win (stake included); 0 when the market loses. */
  payout: number;
  /** `payout − stake`: positive on a win, `−stake` on a loss. */
  net: number;
  won: boolean;
  /** Whether the engine has already paid this wager. */
  settled: boolean;
}

export function projectArenaWagerResult(
  wager: CombatState['arenaWager'] | null | undefined,
  victory: boolean | null | undefined,
  grade: SpectacleGrade | null | undefined
): ArenaWagerResult | null {
  if (!wager) return null;
  const stake = Math.max(0, finite(wager.amount));
  const odds = Math.max(0, finite(wager.odds));
  const spectacle = grade && Number.isFinite(grade.spectacle) ? grade.spectacle : null;
  const won =
    wager.kind === 'win'
      ? Boolean(victory)
      : wager.kind === 'spectacle'
        ? spectacle !== null && spectacle >= SPECTACLE_PAYOUT_FLOOR
        : false;
  const payout = won ? Math.round(stake * odds) : 0;
  return {
    kind: wager.kind,
    stake,
    odds,
    payout,
    net: payout - stake,
    won,
    settled: Boolean(wager.settled),
  };
}

/**
 * Place the sovereign's one wager on this bout.
 *
 * Rejections never touch either argument: only a successful placement deducts
 * `amount` from `campaign.dinarii` (exactly once) and writes
 * `combat.arenaWager` with the locked odds and `placedTurn`.
 */
export function placeArenaWager(
  campaign: CampaignState,
  combat: CombatState,
  kind: ArenaBetKind,
  amount: number
): { campaign: CampaignState; combat: CombatState; ok: boolean; message: string; odds: number } {
  const odds = computeWagerOdds(combat);

  if (combat?.missionType !== 'gladiator_games') {
    return {
      campaign,
      combat,
      ok: false,
      message: 'The purse opens only on the gladiator games.',
      odds: oddsFor(odds, kind),
    };
  }
  if (combat.phase !== 'player') {
    return {
      campaign,
      combat,
      ok: false,
      message: 'The purse closes once the sand moves.',
      odds: oddsFor(odds, kind),
    };
  }
  if (combat.arenaShow) {
    // Wave 7: a real-time show starts on turn 1 but the engine advances
    // `combat.turn` every 8 s of show time. The pre-fight market therefore
    // closes at the first fall (`liveMarket.round >= 1`) or at the finish,
    // not when the clock happens to tick past 8 s with no fall.
    const round =
      combat.arenaShow.liveMarket && Number.isFinite(combat.arenaShow.liveMarket.round)
        ? combat.arenaShow.liveMarket.round
        : 0;
    if (combat.arenaShow.finished || round >= 1) {
      return {
        campaign,
        combat,
        ok: false,
        message: 'The pre-fight purse closes at the first fall — the live book takes it from here.',
        odds: oddsFor(odds, kind),
      };
    }
  } else if (combat.turn !== 1) {
    return {
      campaign,
      combat,
      ok: false,
      message: 'The purse opens only on turn 1 — the sovereign’s first turn.',
      odds: oddsFor(odds, kind),
    };
  }
  if (combat.arenaWager) {
    return {
      campaign,
      combat,
      ok: false,
      message: 'A purse is already staked on this bout.',
      odds: combat.arenaWager.settled
        ? combat.arenaWager.odds
        : oddsFor(odds, combat.arenaWager.kind),
    };
  }
  if (kind !== 'win' && kind !== 'spectacle') {
    return {
      campaign,
      combat,
      ok: false,
      message: 'The throne backs win or spectacle — nothing else.',
      odds: 0,
    };
  }
  if (!Number.isInteger(amount)) {
    return {
      campaign,
      combat,
      ok: false,
      message: 'Stakes are whole denarii.',
      odds: oddsFor(odds, kind),
    };
  }
  if (amount < WAGER_LIMITS.min) {
    return {
      campaign,
      combat,
      ok: false,
      message: `The purse asks at least ${WAGER_LIMITS.min} DA.`,
      odds: oddsFor(odds, kind),
    };
  }
  if (amount > WAGER_LIMITS.max) {
    return {
      campaign,
      combat,
      ok: false,
      message: `The purse takes at most ${WAGER_LIMITS.max} DA on one bout.`,
      odds: oddsFor(odds, kind),
    };
  }
  const cap = stakeCap(campaign?.dinarii);
  if (amount > cap) {
    return {
      campaign,
      combat,
      ok: false,
      message: `Your purse allows at most ${cap} DA (${Math.round(
        WAGER_LIMITS.maxShare * 100
      )}% of ${Math.max(0, finite(campaign?.dinarii))} DA) on this bout.`,
      odds: oddsFor(odds, kind),
    };
  }

  const lockedOdds = oddsFor(odds, kind);
  const payout = Math.round(amount * lockedOdds);

  return {
    campaign: {
      ...campaign,
      dinarii: finite(campaign.dinarii) - amount,
    },
    combat: {
      ...combat,
      arenaWager: {
        kind,
        amount,
        odds: lockedOdds,
        placedTurn: combat.turn,
      },
    },
    ok: true,
    message: `Purse staked: ${amount} DA on ${kind} at ${lockedOdds}:1 — pays ${payout} DA.`,
    odds: lockedOdds,
  };
}

/**
 * Settle the wager exactly once.
 *
 * The returned `combat` carries `arenaWager.settled: true` whatever the result,
 * so a second settlement is a documented no-op. The winning market pays
 * `round(amount × odds)` into `campaign.dinarii`; a losing stake stays lost.
 */
export function settleArenaWager(
  campaign: CampaignState,
  combat: CombatState,
  outcome: CombatOutcome,
  grade: SpectacleGrade | null
): {
  campaign: CampaignState;
  combat: CombatState;
  message: string;
  won: boolean;
  payout: number;
} {
  const wager = combat?.arenaWager;
  if (!wager) {
    return {
      campaign,
      combat,
      message: 'No purse was staked on this bout.',
      won: false,
      payout: 0,
    };
  }
  if (wager.settled) {
    return {
      campaign,
      combat,
      message: 'This purse has already been paid.',
      won: false,
      payout: 0,
    };
  }

  const amount = Math.max(0, finite(wager.amount));
  const odds = Math.max(0, finite(wager.odds));
  const projected = projectArenaWagerResult(wager, outcome?.victory, grade);
  const won = projected?.won ?? false;
  const payout = projected?.payout ?? 0;

  return {
    campaign:
      payout > 0
        ? { ...campaign, dinarii: finite(campaign.dinarii) + payout }
        : campaign,
    combat: { ...combat, arenaWager: { ...wager, settled: true } },
    message: won
      ? `The purse pays ${payout} DA (${amount} DA at ${odds}:1).`
      : `The purse is lost: ${amount} DA remains on the sand.`,
    won,
    payout,
  };
}
