/**
 * The crowd has demands — one live objective per arena bout (Wave 3 §1).
 *
 * At encounter creation a `gladiator_games` bout (sovereign or spectator) draws
 * exactly one demand from the card, the crowd record, the cycle and the nation.
 * The HUD shows it and its live progress; the verdict card pays or shames it.
 *
 * Everything here is pure and deterministic: the kind and every reward come from
 * a 32-bit hash of the same seed — never `Math.random`, never `Date.now` — and
 * every returned number is finite. A legacy combat state without a demand reads
 * as "no demand" and never throws.
 */
import type { CampaignState, CombatState, CrowdDemand, CrowdDemandKind } from './types';

/** BEAST_UNLEASHED_PREFIX: the unit id a loosed arena beast carries. */
const BEAST_UNLEASHED_PREFIX = 'beast_unleashed_';

/** Safe integer read: corrupt counters (NaN/Infinity/negative) read as zero. */
function finiteInt(value: number | undefined): number {
  return Number.isFinite(value) ? Math.max(0, Math.round(value as number)) : 0;
}

/** FNV-1a, 32-bit — the same deterministic family the other arena engines use. */
function hashString(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/** Five kinds, in documented order; the index is part of the seed. */
export const CROWD_DEMAND_KINDS: ReadonlyArray<CrowdDemandKind> = [
  'first_blood',
  'butcher',
  'showman',
  'beast',
  'swift_doom',
];

interface DemandTemplate {
  kind: CrowdDemandKind;
  label: string;
  line: string;
  /** Base weight before the context bias (sum = 100 before adjustments). */
  weight: number;
}

/**
 * The five demands. Labels match the Wave 3 table; lines are the crowd's own
 * voice, one line, shown under the headline.
 */
const DEMAND_TEMPLATES: ReadonlyArray<DemandTemplate> = [
  {
    kind: 'first_blood',
    label: 'First Blood',
    line: 'First blood, and early — the mob will not wait past the third turn.',
    weight: 26,
  },
  {
    kind: 'butcher',
    label: "The Butcher's Toll",
    line: 'Two bodies, minimum. The sand is thirsty and the mob counts.',
    weight: 24,
  },
  {
    kind: 'showman',
    label: 'Give Them a Show',
    line: 'One elemental combo at least — the tiers came for a show, not a sparring bout.',
    weight: 18,
  },
  {
    kind: 'beast',
    label: 'Loose the Beast',
    line: 'Something with teeth, not a soldier. Put a beast on the sand.',
    weight: 16,
  },
  {
    kind: 'swift_doom',
    label: 'Swift Doom',
    line: 'End it inside five turns. The mob has other games to see.',
    weight: 16,
  },
];

/** A beast already in the starting line-up (a tamed pet or a loosed beast). */
function hasBeastPresence(combat: CombatState): boolean {
  const units = Array.isArray(combat?.units) ? combat.units : [];
  return units.some((unit) => {
    const id = typeof unit?.id === 'string' ? unit.id : '';
    return id.startsWith('pet_') || id.startsWith(BEAST_UNLEASHED_PREFIX);
  });
}

/** Is this a spectator card whose whole point is monstrosity? */
function isBeastCard(combat: CombatState): boolean {
  const category = combat?.spectatorBout?.category;
  return category === 'beast_venatio' || category === 'monstrum_match';
}

/**
 * Pick the kind from the deterministic seed. The bias only shifts the odds; it
 * never excludes a kind the card can satisfy. `Loose the Beast` is only
 * reachable on a spectacle card, which is the only place a beast can be loosed.
 */
function pickKind(seed: number, context: { spectator: boolean; beastAvailable: boolean; beastPresence: boolean; beastCard: boolean; wins: number; fame: number; streak: number }): CrowdDemandKind {
  const weights = DEMAND_TEMPLATES.map((template) => template.weight);
  const index = (kind: CrowdDemandKind) => DEMAND_TEMPLATES.findIndex((t) => t.kind === kind);
  // Only a spectacle card can loose a beast (spectacleUnleashBeast requires a
  // spectatorBout). Never hand the mob a demand the card cannot satisfy.
  if (!context.beastAvailable) weights[index('beast')] = 0;
  else if (context.beastPresence || context.beastCard) weights[index('beast')] += 12;
  // Spectators want a show; a proven favourite is asked for a fast finish.
  if (context.spectator) weights[index('showman')] += 6;
  if (context.wins < 3) weights[index('first_blood')] += 6;
  if (context.streak >= 3 || context.fame >= 50) weights[index('swift_doom')] += 8;

  const total = weights.reduce((sum, weight) => sum + weight, 0);
  let roll = seed % total;
  for (let i = 0; i < weights.length; i += 1) {
    roll -= weights[i];
    if (roll < 0) return DEMAND_TEMPLATES[i].kind;
  }
  return DEMAND_TEMPLATES[DEMAND_TEMPLATES.length - 1].kind;
}

/**
 * Draw the mob's demand for this bout. Deterministic for identical inputs: the
 * kind comes from cycle + arena record + nation + the units/spectator context,
 * and the rewards from the same seed plus the chosen kind.
 */
export function createCrowdDemand(campaign: CampaignState, combat: CombatState): CrowdDemand {
  const cycle = finiteInt(campaign?.cycle);
  const record = campaign?.arenaRecord;
  const held = finiteInt(record?.tournamentsHeld);
  const wins = finiteInt(record?.tournamentsWon);
  const fame = Math.min(100, finiteInt(record?.arenaFame));
  const streak = finiteInt(record?.streak);
  const crowdFervor = Math.min(100, finiteInt(record?.crowdFervor));
  const nationId = typeof campaign?.nations?.[0]?.id === 'string' ? campaign.nations[0].id : '';
  const combatNationId =
    typeof combat?.nationId === 'string' && combat.nationId.length > 0 ? combat.nationId : nationId;
  const spectator = combat?.spectator === true;

  const baseSeed = hashString(
    [
      'crowd-demand',
      cycle,
      held,
      wins,
      fame,
      streak,
      crowdFervor,
      combatNationId,
      spectator ? 'spectator' : 'sovereign',
      hasBeastPresence(combat) ? 'beast' : 'none',
      combat?.spectatorBout?.category ?? 'gladiator_games',
    ].join('|')
  );

  const kind = pickKind(baseSeed, {
    spectator,
    beastAvailable: Boolean(combat?.spectatorBout),
    beastPresence: hasBeastPresence(combat),
    beastCard: isBeastCard(combat),
    wins,
    fame,
    streak,
  });
  const kindIndex = DEMAND_TEMPLATES.findIndex((t) => t.kind === kind);
  const template = DEMAND_TEMPLATES[kindIndex >= 0 ? kindIndex : 0];

  // Reward rolls: 30–80 DA, 6–12 fervor, 2–4 fame, 4–8 boredom. Every value is a
  // pure function of the base seed and the kind index.
  const rewardSeed = hashString(`${baseSeed}|reward|${template.kind}`);
  const rewardDinarii = 30 + (rewardSeed % 51);
  const rewardFervor = 6 + (hashString(`${baseSeed}|fervor|${template.kind}`) % 7);
  const rewardFame = 2 + (hashString(`${baseSeed}|fame|${template.kind}`) % 3);
  const failureBoredom = 4 + (hashString(`${baseSeed}|boredom|${template.kind}`) % 5);

  return {
    id: `crowd_demand_${cycle}_${template.kind}`,
    kind: template.kind,
    label: template.label,
    line: template.line,
    rewardDinarii,
    rewardFervor,
    rewardFame,
    failureBoredom,
  };
}

/** Any unit id starts with `beast_unleashed_`? (The loosed-beast marker.) */
function unleashedBeastOnSand(combat: CombatState): boolean {
  const units = Array.isArray(combat?.units) ? combat.units : [];
  return units.some((unit) => {
    const id = typeof unit?.id === 'string' ? unit.id : '';
    return id.startsWith(BEAST_UNLEASHED_PREFIX);
  });
}

/**
 * Judge the bout against its own demand. Called live by the HUD and again on the
 * terminal state by `buildCombatOutcome`, so the banner and the payout agree.
 * `progress` is a short live line; a legacy state without a demand is safe.
 */
export function evaluateCrowdDemand(combat: CombatState): { met: boolean; progress: string } {
  const demand = combat?.crowdDemand;
  if (!demand || typeof demand.kind !== 'string') {
    return { met: false, progress: 'No crowd demand for this card.' };
  }

  const kills = finiteInt(combat.enemiesDefeated);
  const turn = finiteInt(combat.turn);
  const combos = finiteInt(combat.combosTriggered);
  const victory = combat.phase === 'victory';
  const defeat = combat.phase === 'defeat';

  switch (demand.kind) {
    case 'first_blood': {
      const met = kills >= 1 && turn <= 3;
      return {
        met,
        progress: met
          ? `Blood by turn ${turn} — the mob is satisfied.`
          : kills >= 1
            ? `First blood spilled, but on turn ${turn} — the mob wanted it by turn 3.`
            : `No blood yet — the mob counts every turn (turn ${turn}/3).`,
      };
    }
    case 'butcher': {
      const met = kills >= 2;
      return {
        met,
        progress: met
          ? `${kills} bodies on the sand — the Butcher's Toll is paid.`
          : `${kills}/2 fallen — the sand wants more.`,
      };
    }
    case 'showman': {
      const met = combos >= 1;
      return {
        met,
        progress: met
          ? `${combos} elemental combo${combos === 1 ? '' : 's'} detonated — the tiers got their show.`
          : 'No elemental combo yet — the mob came for spectacle.',
      };
    }
    case 'beast': {
      const met = unleashedBeastOnSand(combat);
      return {
        met,
        progress: met
          ? 'A beast prowls the sand — the mob is on its feet.'
          : 'No beast loosed yet — the mob wants teeth, not steel.',
      };
    }
    case 'swift_doom': {
      const met = victory && turn <= 5;
      return {
        met,
        progress: met
          ? `Done in ${turn} turns — swift enough for the mob.`
          : victory
            ? `Victory in ${turn} turns — too slow for a swift doom.`
            : defeat
              ? `The card fell flat on turn ${turn} — the mob wanted a swift kill.`
              : `Turn ${turn}/5 — end it fast, or the mob drifts.`,
      };
    }
    default:
      return { met: false, progress: 'The mob waits for a card worth watching.' };
  }
}

/** What the demand pays once it is judged. Failed demands pay shame, not coin. */
export function crowdDemandPayout(
  demand: CrowdDemand,
  met: boolean
): { dinarii: number; fervor: number; fame: number; boredom: number } {
  if (!met) {
    return { dinarii: 0, fervor: 0, fame: 0, boredom: finiteInt(demand?.failureBoredom) };
  }
  return {
    dinarii: finiteInt(demand?.rewardDinarii),
    fervor: finiteInt(demand?.rewardFervor),
    fame: finiteInt(demand?.rewardFame),
    boredom: 0,
  };
}
