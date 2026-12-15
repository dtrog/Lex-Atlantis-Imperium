/**
 * Ludus Magni — the named rival champions (Wave 6).
 *
 * Four durable rivals headline the patron season. Their roster is built once
 * from the living world (named citizens first, then deterministic house
 * champions), they keep career totals across seasons, and each cycle they fight
 * one deterministic off-screen showcase that pays laurels toward the standings.
 *
 * Everything here is pure and total: no clock, no randomness, no mutation of
 * the campaign or combat passed in.
 */
import type {
  ArenaOpponent,
  ArenaRivalStyleId,
  AutonomousAgent,
  CampaignState,
  CombatState,
  CombatUnit,
  RivalChampion,
} from './types';
import { CHAMPION_BOOST, challengerChampionOf } from './championCourt';
import { hashString32, roll01 } from './livingWorld/model';

/** Exactly four rival champions contest the Ludus Magni. */
export const RIVAL_COUNT = 4;

/** The finale headliner's extra edge, applied once after the champion boost. */
export const FINALE_RIVAL_BOOST: { hpMultiplier: number; attack: number } = {
  hpMultiplier: 1.1,
  attack: 1,
};

const STYLE_ORDER: readonly ArenaRivalStyleId[] = [
  'murmillo',
  'retiarius',
  'praetorian',
  'barbarian_warlord',
];

const STYLE_SET: ReadonlySet<string> = new Set(STYLE_ORDER);

const HOUSE_NAMES: readonly string[] = [
  'Kaeso Vorenus',
  'Aelia Scaeva',
  'Titus Morax',
  'Drusa Vell',
];

const HOUSE_EPITHETS: readonly string[] = [
  'The Bronze Bull',
  'The Eel of Ostia',
  'The Praetorian Wraith',
  'The Salt-Blooded',
];

const SHOWCASE_OPPONENTS: readonly string[] = [
  'a Capuan veteran',
  'a Numidian netman',
  'the Ostian Butcher',
  'a Samnite axeman',
  'a Parthian bowman',
  'the Gaulish hound',
  'a Sicilian thraex',
  'the Marble Colossus',
];

const FREE_SANDS = 'The Free Sands';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function finiteNumber(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function nonNegativeInt(value: unknown, fallback = 0): number {
  return Math.max(0, Math.floor(finiteNumber(value, fallback)));
}

function text(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function safeId(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

/**
 * The deterministic four-rival roster. Named autonomous citizens fill the first
 * slots (best combat record first); any shortfall is filled by the four house
 * champions by slot. Styles and nations are dealt round-robin so the four
 * entries always differ.
 */
export function buildRivalRoster(campaign: CampaignState): RivalChampion[] {
  const agentsRaw = Array.isArray(campaign?.autonomousAgents) ? campaign.autonomousAgents : [];
  const named = agentsRaw
    .filter((agent): agent is AutonomousAgent => {
      if (!isRecord(agent)) return false;
      return safeId(agent.id).length > 0 && text(agent.name).trim().length > 0;
    })
    .slice()
    .sort((a, b) => {
      const xpDiff = finiteNumber(b.combatXp) - finiteNumber(a.combatXp);
      if (xpDiff !== 0) return xpDiff;
      const levelDiff = finiteNumber(b.combatLevel) - finiteNumber(a.combatLevel);
      if (levelDiff !== 0) return levelDiff;
      const aId = safeId(a.id);
      const bId = safeId(b.id);
      return aId < bId ? -1 : aId > bId ? 1 : 0;
    });
  const linked = named.slice(0, RIVAL_COUNT);

  const nationsRaw = Array.isArray(campaign?.nations) ? campaign.nations : [];
  const nations: Array<{ id: string; name: string }> = [];
  for (const nation of nationsRaw) {
    if (!isRecord(nation)) continue;
    const id = safeId(nation.id);
    if (!id) continue;
    nations.push({ id, name: text(nation.name, '') });
  }

  const roster: RivalChampion[] = [];
  for (let slot = 0; slot < RIVAL_COUNT; slot += 1) {
    const styleId = STYLE_ORDER[slot % STYLE_ORDER.length];
    const nation = nations.length > 0 ? nations[slot % nations.length] : null;
    const nationId = nation ? safeId(nation.id) : null;
    const nationName = nation ? text(nation.name, '') || nationId || FREE_SANDS : FREE_SANDS;
    const agent = linked[slot];

    if (agent) {
      const id = `rival_${safeId(agent.id)}`;
      const name = text(agent.name, '').trim() || safeId(agent.id);
      const epithet =
        text(agent.officeTitle, '').trim() ||
        text(agent.designation, '').trim() ||
        HOUSE_EPITHETS[slot % HOUSE_EPITHETS.length];
      roster.push({
        id,
        agentId: safeId(agent.id),
        name,
        epithet,
        nationId,
        nationName,
        styleId,
        bouts: 0,
        wins: 0,
        bestSpectacle: 0,
        titles: [],
        seasonLaurels: 0,
        seasonBouts: 0,
        seasonWins: 0,
        showcaseCycle: 0,
        lastShowcaseLine: '',
      });
    } else {
      roster.push({
        id: `rival_house_${slot + 1}`,
        agentId: null,
        name: HOUSE_NAMES[slot % HOUSE_NAMES.length],
        epithet: HOUSE_EPITHETS[slot % HOUSE_EPITHETS.length],
        nationId,
        nationName,
        styleId,
        bouts: 0,
        wins: 0,
        bestSpectacle: 0,
        titles: [],
        seasonLaurels: 0,
        seasonBouts: 0,
        seasonWins: 0,
        showcaseCycle: 0,
        lastShowcaseLine: '',
      });
    }
  }
  return roster;
}

/** The banner/outcome copy of a rival: identity only, no mutable career state. */
export function opponentFromRival(rival: RivalChampion, finale: boolean): ArenaOpponent {
  return {
    rivalId: text(rival?.id, ''),
    name: text(rival?.name, ''),
    epithet: text(rival?.epithet, ''),
    styleId: (STYLE_SET.has(rival?.styleId) ? rival.styleId : 'murmillo') as ArenaRivalStyleId,
    nationId: typeof rival?.nationId === 'string' && rival.nationId.length > 0 ? rival.nationId : null,
    nationName: text(rival?.nationName, '') || FREE_SANDS,
    finale: finale === true,
  };
}

/**
 * Brand the strongest living enemy as the named rival champion. Applies the
 * Champion's Court boost (+20% HP, +2 attack, +1 armour) exactly once and, for
 * the Grand Munus, the finale boost on top. Re-entering an already branded card
 * for the same rival returns the combat unchanged.
 */
export function brandGladiatorRival(
  combat: CombatState,
  rival: RivalChampion,
  finale = false
): CombatState {
  if (!isRecord(combat) || !isRecord(rival)) return combat;
  const rivalId = text(rival.id, '');
  if (!rivalId) return combat;
  if (combat.arenaOpponent && combat.arenaOpponent.rivalId === rivalId) return combat;

  const target = challengerChampionOf(combat);
  if (!target) return combat;

  const units = combat.units.map((unit) => {
    if (!unit || unit.id !== target.id) return unit;
    const baseMax = Math.max(1, finiteNumber(unit.maxHp, 1));
    const baseHp = Math.max(1, finiteNumber(unit.hp, 1));
    let maxHp = Math.max(1, Math.ceil(baseMax * CHAMPION_BOOST.hpMultiplier));
    let hp = Math.min(maxHp, Math.max(1, Math.ceil(baseHp * CHAMPION_BOOST.hpMultiplier)));
    let attack = Math.max(0, Math.round(finiteNumber(unit.attack) + CHAMPION_BOOST.attack));
    let armor = Math.max(0, Math.round(finiteNumber(unit.armor) + CHAMPION_BOOST.armor));
    if (finale === true) {
      const boostedMax = Math.max(1, Math.ceil(maxHp * FINALE_RIVAL_BOOST.hpMultiplier));
      hp = Math.min(boostedMax, Math.max(1, Math.ceil(hp * FINALE_RIVAL_BOOST.hpMultiplier)));
      maxHp = boostedMax;
      attack = Math.max(0, Math.round(attack + FINALE_RIVAL_BOOST.attack));
    }
    const currentRoleTag = text(unit.roleTag, '');
    const roleTag = /\brival champion\b/i.test(currentRoleTag)
      ? currentRoleTag
      : currentRoleTag
        ? `${currentRoleTag} Rival Champion`
        : 'Rival Champion';
    return {
      ...unit,
      name: text(rival.name, '') || unit.name,
      maxHp,
      hp,
      attack,
      armor,
      roleTag,
      // Every Ludus Magni style rig is a humanoid gladiator archetype.
      visualArchetype: STYLE_SET.has(rival.styleId) ? rival.styleId : unit.visualArchetype,
    } satisfies CombatUnit;
  });

  return {
    ...combat,
    units,
    arenaOpponent: opponentFromRival(rival, finale === true),
  };
}

/** Laurels a rival earns from one showcase card: a win pays 3 (+1 for a great show), a brave loss 1. */
export function rivalShowcaseLaurels(win: boolean, spectacle: number): number {
  const show = finiteNumber(spectacle, 0);
  if (win === true) return 3 + (show >= 80 ? 1 : 0);
  return show >= 60 ? 1 : 0;
}

/**
 * One deterministic off-screen showcase for a rival, guarded by
 * `showcaseCycle`: a rival already simulated for this cycle is returned
 * untouched. Career and season counts both move, and laurels match the table.
 */
export function simulateRivalShowcase(
  rival: RivalChampion,
  campaign: CampaignState,
  cycle: number
): RivalChampion {
  void campaign;
  if (!isRecord(rival)) return rival;
  const safeCycle = Math.max(0, Math.floor(finiteNumber(cycle, 0)));
  const already = Math.max(0, Math.floor(finiteNumber(rival.showcaseCycle, 0)));
  if (already >= safeCycle) return rival;

  const id = text(rival.id, 'rival');
  const seasonBouts = nonNegativeInt(rival.seasonBouts);
  const seasonWins = nonNegativeInt(rival.seasonWins);
  const seasonLaurels = nonNegativeInt(rival.seasonLaurels);
  const seed = hashString32(
    `arena_rival_showcase|${id}|${seasonBouts}|${seasonWins}|${seasonLaurels}|${safeCycle}`
  );
  const won = roll01(seed) < 0.5;
  const spectacle = Math.min(100, Math.floor(roll01(seed ^ 0x9e3779b9) * 101));
  const opponent =
    SHOWCASE_OPPONENTS[Math.floor(roll01(seed ^ 0x51ed270b) * SHOWCASE_OPPONENTS.length) %
      SHOWCASE_OPPONENTS.length] ?? SHOWCASE_OPPONENTS[0];
  const name = text(rival.name, '') || id;
  const line = won
    ? `${name} broke ${opponent} on the sand — victory at ${spectacle} spectacle.`
    : `${name} fell to ${opponent} — brave defeat at ${spectacle} spectacle.`;

  return {
    ...rival,
    bouts: nonNegativeInt(rival.bouts) + 1,
    wins: nonNegativeInt(rival.wins) + (won ? 1 : 0),
    seasonBouts: seasonBouts + 1,
    seasonWins: seasonWins + (won ? 1 : 0),
    bestSpectacle: Math.max(nonNegativeInt(rival.bestSpectacle), spectacle),
    seasonLaurels: seasonLaurels + rivalShowcaseLaurels(won, spectacle),
    showcaseCycle: safeCycle,
    lastShowcaseLine: line,
  };
}
