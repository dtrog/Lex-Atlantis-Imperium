/**
 * The Tavern — drink, debt and dependence. The bartender runs the house; any
 * citizen can drink in it. Alcoholism is a real stat on spouses, heirs and
 * slaves, raised by misery and access, lowered by treatment.
 */
import type { CampaignState, Slave, TavernState } from './types';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Tavern fields are user-editable via imported JSON; never trust a raw number. */
const num = (v: unknown, fallback: number): number =>
  typeof v === 'number' && Number.isFinite(v) ? v : fallback;

export const MIN_DRINK_PRICE = 1;
export const MAX_DRINK_PRICE = 40;
export const INITIAL_DRINK_PRICE = 8;
export const INITIAL_TAVERN_STOCK = 120;
export const TAVERN_STOCK_CAP = 2000;

export function initialTavernState(): TavernState {
  return {
    stock: INITIAL_TAVERN_STOCK,
    pricePerDrink: INITIAL_DRINK_PRICE,
    regulars: 35,
    revenue: 0,
    lastStepCycle: 0,
  };
}

export function ensureTavern(campaign: CampaignState): CampaignState {
  if (campaign.tavernState) return campaign;
  return { ...campaign, tavernState: initialTavernState() };
}

export interface TavernForecast {
  sold: number;
  revenue: number;
  pricePerDrink: number;
  crowdFervor: number;
  moodDrink: number;
}

/**
 * Wave 40 (43a R6) — pure forecast of the next cycle's tavern demand, mirroring
 * stepTavern's four lines with the same clamps and number guards. Non-finite
 * fields fall back to the initial tavern values.
 */
export function tavernForecast(campaign: CampaignState): TavernForecast {
  const tavern = campaign.tavernState ?? initialTavernState();
  const stock = clamp(num(tavern.stock, 0), 0, TAVERN_STOCK_CAP);
  const pricePerDrink = clamp(num(tavern.pricePerDrink, INITIAL_DRINK_PRICE), MIN_DRINK_PRICE, MAX_DRINK_PRICE);
  const regulars = clamp(num(tavern.regulars, 0), 0, 200);
  const crowdFervor = clamp(num(campaign.arenaRecord?.crowdFervor, 20), 0, 100);
  const wicked = num(campaign.imperatorWickedness, 0);
  const moodDrink = wicked > 40 ? 1.15 : wicked < -40 ? 0.9 : 1;
  const sold = Math.min(stock, Math.max(0, Math.round(regulars * (0.45 + crowdFervor / 250) * moodDrink)));
  return { sold, revenue: sold * pricePerDrink, pricePerDrink, crowdFervor, moodDrink };
}

export function stepTavern(campaign: CampaignState): CampaignState {
  let next = ensureTavern(campaign);
  const tavern = next.tavernState!;
  if (num(tavern.lastStepCycle, -1) === next.cycle) return next;

  const stock = clamp(num(tavern.stock, 0), 0, TAVERN_STOCK_CAP);
  const price = clamp(num(tavern.pricePerDrink, INITIAL_DRINK_PRICE), MIN_DRINK_PRICE, MAX_DRINK_PRICE);
  const regulars = clamp(num(tavern.regulars, 0), 0, 200);
  const priorRevenue = num(tavern.revenue, 0);
  const crowd = clamp(num(next.arenaRecord?.crowdFervor, 20), 0, 100);
  const moodDrink = (next.imperatorWickedness ?? 0) > 40 ? 1.15 : (next.imperatorWickedness ?? 0) < -40 ? 0.9 : 1;
  const sold = Math.min(stock, Math.max(0, Math.round(regulars * (0.45 + crowd / 250) * moodDrink)));
  const revenue = sold * price;
  const nextTavern: TavernState = {
    ...tavern,
    stock: clamp(stock - sold, 0, TAVERN_STOCK_CAP),
    pricePerDrink: price,
    revenue: priorRevenue + revenue,
    regulars: clamp(regulars + (revenue > 0 ? 1 : -2), 0, 200),
    lastStepCycle: next.cycle,
  };

  next = {
    ...next,
    dinarii: next.dinarii + revenue,
    tavernState: nextTavern,
  };

  // Misery finds the cup.
  if (next.spouseState) {
    const grief = next.spouseState.grievance;
    const alcoholism = clamp(
      (next.spouseState.alcoholism ?? 0) + (grief >= 50 ? 2 : 0) + (sold > 0 ? 1 : 0),
      0,
      100
    );
    next = { ...next, spouseState: { ...next.spouseState, alcoholism } };
    if (next.dynasty.spouseAgentId) {
      next = {
        ...next,
        autonomousAgents: next.autonomousAgents.map((a) =>
          a.id === next.dynasty.spouseAgentId ? { ...a, alcoholism } : a
        ),
      };
    }
  }
  next = {
    ...next,
    dynasty: {
      ...next.dynasty,
      heirs: next.dynasty.heirs.map((h) => ({
        ...h,
        alcoholism: clamp((h.alcoholism ?? 0) + (h.affinity < 0 ? 2 : 1), 0, 100),
      })),
    },
  };

  return next;
}

export function buyTavernStock(
  campaign: CampaignState,
  quantity: number
): { state: CampaignState; ok: boolean; message: string } {
  const next = ensureTavern(campaign);
  // NaN/Infinity from a numeric input or a parsed LLM reply would make the
  // cost comparison false and write NaN into the treasury.
  if (!Number.isFinite(quantity)) {
    return { state: next, ok: false, message: 'That is not a valid stock order.' };
  }
  const qty = Math.max(1, Math.floor(quantity));
  const cost = qty * 4;
  if (next.dinarii < cost) return { state: next, ok: false, message: 'Stock costs ' + cost + ' DA.' };
  return {
    state: {
      ...next,
      dinarii: next.dinarii - cost,
      tavernState: {
        ...next.tavernState!,
        stock: clamp(num(next.tavernState!.stock, 0) + qty, 0, TAVERN_STOCK_CAP),
      },
      markusBriefing: 'The cellar is restocked: +' + qty + ' drinks for ' + cost + ' DA.',
    },
    ok: true,
    message: 'Restocked ' + qty + ' drinks.',
  };
}

/**
 * Set the tap-room price (the Bartender's documented lever). Every drink sale
 * and every poured cup earns this price, so the sovereign trades crowd volume
 * for margin. Bounded to a sane 1–40 DA so a forged JSON value cannot mint coin.
 */
export function setDrinkPrice(
  campaign: CampaignState,
  price: number
): { state: CampaignState; ok: boolean; message: string } {
  const next = ensureTavern(campaign);
  if (!Number.isFinite(price)) {
    return { state: next, ok: false, message: 'That is not a valid drink price.' };
  }
  const rounded = Math.round(price);
  if (rounded < MIN_DRINK_PRICE || rounded > MAX_DRINK_PRICE) {
    return {
      state: next,
      ok: false,
      message: `Drink prices must be between ${MIN_DRINK_PRICE} and ${MAX_DRINK_PRICE} DA.`,
    };
  }
  return {
    state: {
      ...next,
      tavernState: { ...next.tavernState!, pricePerDrink: rounded },
      markusBriefing: `The tap-room board now reads ${rounded} DA a cup.`,
    },
    ok: true,
    message: `Drink price set to ${rounded} DA.`,
  };
}

export function serveDrink(
  campaign: CampaignState,
  target: 'player' | 'spouse' | 'heir' | 'slave',
  targetId?: string
): { state: CampaignState; ok: boolean; message: string } {
  let next = ensureTavern(campaign);
  const tavern = next.tavernState!;
  const stock = clamp(num(tavern.stock, 0), 0, TAVERN_STOCK_CAP);
  if (stock <= 0) return { state: next, ok: false, message: 'The cellar is empty.' };

  // Resolve and validate the target *before* taking payment or pouring stock:
  // a failed pour must not still credit the till.
  let heir: (typeof next.dynasty.heirs)[number] | undefined;
  let slave: Slave | undefined;
  if (target === 'spouse' && !next.spouseState) {
    return { state: next, ok: false, message: 'No spouse to serve.' };
  }
  if (target === 'heir') {
    heir = next.dynasty.heirs.find((h) => h.id === targetId) ?? next.dynasty.heirs[0];
    if (!heir) return { state: next, ok: false, message: 'No heir to serve.' };
  }
  if (target === 'slave') {
    slave = next.slaves.find((s) => s.id === targetId) ?? next.slaves[0];
    if (!slave) return { state: next, ok: false, message: 'No slave to serve.' };
  }
  if (target !== 'player' && target !== 'spouse' && target !== 'heir' && target !== 'slave') {
    return { state: next, ok: false, message: 'Unknown drinking companion.' };
  }

  const price = clamp(num(tavern.pricePerDrink, INITIAL_DRINK_PRICE), MIN_DRINK_PRICE, MAX_DRINK_PRICE);
  let message = 'You pour a drink and take ' + price + ' DA from the till.';
  next = {
    ...next,
    dinarii: next.dinarii + price,
    tavernState: {
      ...tavern,
      pricePerDrink: price,
      stock: stock - 1,
      regulars: clamp(num(tavern.regulars, 0) + 1, 0, 200),
    },
  };

  if (target === 'player') {
    next = { ...next, ethicalScore: clamp(next.ethicalScore - 1, -100, 100) };
    message = 'You drink alone behind the bar. The ledger can wait.';
  } else if (target === 'spouse') {
    const alcoholism = clamp((next.spouseState!.alcoholism ?? 0) + 6, 0, 100);
    next = {
      ...next,
      spouseState: {
        ...next.spouseState!,
        alcoholism,
        grievance: clamp(next.spouseState!.grievance - 3, 0, 100),
      },
      autonomousAgents: next.autonomousAgents.map((a) =>
        a.id === next.dynasty.spouseAgentId ? { ...a, alcoholism } : a
      ),
    };
    message = (next.dynasty.spouseName ?? 'Your spouse') + ' drinks. For a moment, the grievance eases.';
  } else if (target === 'heir') {
    next = {
      ...next,
      dynasty: {
        ...next.dynasty,
        heirs: next.dynasty.heirs.map((h) =>
          h.id === heir!.id
            ? { ...h, alcoholism: clamp((h.alcoholism ?? 0) + 7, 0, 100), affinity: clamp(h.affinity + 2, -100, 100) }
            : h
        ),
      },
    };
    message = heir!.name + ' takes the cup. You have taught the child a new habit.';
  } else {
    next = {
      ...next,
      slaves: next.slaves.map((s) =>
        s.id === slave!.id
          ? { ...s, alcoholism: clamp((s.alcoholism ?? 0) + 8, 0, 100), health: clamp(s.health + 2, 0, 100) }
          : s
      ),
      ethicalScore: clamp(next.ethicalScore - 2, -100, 100),
    };
    message = slave!.name + " is given a drink. The cellar's ledger and the slave's health both move.";
  }

  return { state: next, ok: true, message };
}

export function buyRound(campaign: CampaignState): { state: CampaignState; ok: boolean; message: string } {
  let next = ensureTavern(campaign);
  const cost = 40;
  if (next.dinarii < cost) return { state: next, ok: false, message: 'A round costs ' + cost + ' DA.' };
  next = {
    ...next,
    dinarii: next.dinarii - cost,
    tavernState: {
      ...next.tavernState!,
      regulars: clamp(num(next.tavernState!.regulars, 0) + 8, 0, 200),
    },
    markusBriefing: 'A round for the house. The regulars will remember the gesture — and the tab.',
  };
  return { state: next, ok: true, message: 'You buy the house a round.' };
}

export function treatAlcoholism(
  campaign: CampaignState,
  target: 'spouse' | 'heir' | 'slave',
  targetId?: string
): { state: CampaignState; ok: boolean; message: string } {
  const cost = 100;
  if (campaign.dinarii < cost) return { state: campaign, ok: false, message: 'Treatment costs ' + cost + ' DA.' };
  let next: CampaignState = { ...campaign, dinarii: campaign.dinarii - cost };
  if (target === 'spouse') {
    // Explicitly refuse rather than fall through to the slave branch: a
    // household with no spouse must not have a slave treated in their place.
    if (!next.spouseState) return { state: campaign, ok: false, message: 'No spouse to treat.' };
    const alcoholism = clamp((next.spouseState.alcoholism ?? 0) - 35, 0, 100);
    next = {
      ...next,
      spouseState: { ...next.spouseState, alcoholism },
      autonomousAgents: next.autonomousAgents.map((a) =>
        a.id === next.dynasty.spouseAgentId ? { ...a, alcoholism } : a
      ),
      markusBriefing: 'The physician has been paid. The household breathes a little easier.',
    };
    return { state: next, ok: true, message: 'Treatment begun for the spouse.' };
  }
  if (target === 'heir') {
    const heir = next.dynasty.heirs.find((h) => h.id === targetId) ?? next.dynasty.heirs[0];
    if (!heir) return { state: campaign, ok: false, message: 'No heir to treat.' };
    next = {
      ...next,
      dynasty: {
        ...next.dynasty,
        heirs: next.dynasty.heirs.map((h) =>
          h.id === heir.id ? { ...h, alcoholism: clamp((h.alcoholism ?? 0) - 30, 0, 100) } : h
        ),
      },
    };
    return { state: next, ok: true, message: 'Treatment begun for ' + heir.name + '.' };
  }
  if (target !== 'slave') {
    return { state: campaign, ok: false, message: 'Unknown treatment target.' };
  }
  const slave = next.slaves.find((s) => s.id === targetId) ?? next.slaves[0];
  if (!slave) return { state: campaign, ok: false, message: 'No slave to treat.' };
  next = {
    ...next,
    slaves: next.slaves.map((s) =>
      s.id === slave.id ? { ...s, alcoholism: clamp((s.alcoholism ?? 0) - 25, 0, 100) } : s
    ),
  };
  return { state: next, ok: true, message: 'Treatment begun for ' + slave.name + '.' };
}
