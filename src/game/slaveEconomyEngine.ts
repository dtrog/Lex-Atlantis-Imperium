/**
 * Slave Economy — captured slaves can be put to work (income) at the cost of
 * food. They have no rights: they may be disciplined to work harder or eat
 * less, sold or traded on the market, or killed. Starve or overwork them and
 * they perish.
 */
import type { CampaignState, Slave } from './types';
import { canUseStageGatedFeature } from './actionGating';
import { depositAtrocityDebt } from './atrocityDebt';
import { slaveSlotCursor } from './slaveIdentity';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Treat undefined/NaN/Infinity as a safe fallback so corrupt saves cannot poison a sum. */
const num = (v: unknown, fallback = 0): number =>
  typeof v === 'number' && Number.isFinite(v) ? v : fallback;

export const SLAVE_MARKET_PRICE = 60;

/** Auction stock can never be resold for more than this — see `slaveValue`. */
export const SLAVE_MARKET_RESALE_CAP = SLAVE_MARKET_PRICE - 1;

/** Wave 20 — the granary market and the fields that feed the pens. */
export const SLAVE_GRAIN_BATCH = 25;
export const SLAVE_GRAIN_PRICE = 40;
export const SLAVE_GRAIN_CAP = 10_000;
export const SLAVE_GRAIN_YIELD_PER_WORKER = 1;

/** Wave 21 — pen-wide ration orders. */
export type SlaveRationPolicy = 'all_full' | 'idle_reduced' | 'all_reduced';
export const SLAVE_RATION_POLICIES: readonly SlaveRationPolicy[] = [
  'all_full',
  'idle_reduced',
  'all_reduced',
];

/**
 * A slave's market value in DA. Captives taken by raid/transfer fetch the full
 * appraisal (`60 + workRate/5 + health/5`). Stock bought at auction is capped
 * at 59 DA because the auction house takes its margin: without the cap, buying
 * at 60 and selling the same body back would mint money every cycle.
 */
export function slaveValue(slave: Slave): number {
  // §IV Market Valuation: appraisal = 60 + round(workRate / 5) + round(health / 5).
  // Each term rounds before summing so a 43 workRate / 88 health captive appraises
  // at 87 DA (60 + 9 + 18), not 86 — rounding the whole sum would undercount by a
  // denarius whenever fractional parts push the total past a half denarius.
  const appraisal =
    SLAVE_MARKET_PRICE +
    Math.round(num(slave.workRate) / 5) +
    Math.round(num(slave.health) / 5);
  if (slave.origin === 'Market Auction') {
    return Math.min(appraisal, SLAVE_MARKET_RESALE_CAP);
  }
  return appraisal;
}

/**
 * Wave 90 — reduced rations are half rations. A working slave kept on `reduced`
 * rations banks half the income (floored), so the 1 grain/cycle the cheap ration
 * saves (worth 1.6 DA at SLAVE_GRAIN_PRICE / SLAVE_GRAIN_BATCH) is paid back in
 * lost wages: a workRate-40 worker earns 4 DA on full rations and 2 DA on
 * reduced rations. The cheap ration is a real trade (useful under granary
 * pressure) rather than a free saving, and `all_full` out-earns `all_reduced`
 * net of grain value.
 */
export const SLAVE_REDUCED_RATION_INCOME_DIVISOR = 2;

/** Income a working slave generates per cycle (halved on reduced rations). */
export function slaveIncome(slave: Slave): number {
  const workRate = clamp(num(slave.workRate), 0, 100);
  if (!slave.working) return 0;
  const pay = 2 + Math.floor(workRate / 20);
  return slave.rations === 'reduced'
    ? Math.floor(pay / SLAVE_REDUCED_RATION_INCOME_DIVISOR)
    : pay;
}

/** Food a slave consumes per cycle. */
export function slaveFoodCost(slave: Slave): number {
  if (slave.rations === 'reduced') return slave.working ? 1 : 0;
  return slave.working ? 2 : 1;
}

/**
 * Working slaves tend the granary plots as part of their labour, so a pen is
 * not a pure drain on the stockpile. One working body yields one grain per
 * cycle; idle slaves yield nothing. This cannot by itself feed a full-ration
 * worker (who eats 2) — the player must still choose rations, buy grain, or raid.
 */
export function slaveFoodYield(slave: Slave): number {
  return slave.working && num(slave.health) > 0 ? SLAVE_GRAIN_YIELD_PER_WORKER : 0;
}

/**
 * Buy one batch of grain for the pens. A deliberate emergency valve for food
 * shortages; no stage gate so early captives can be fed before Hegemon.
 */
export function buySlaveGrain(campaign: CampaignState): {
  state: CampaignState;
  ok: boolean;
  message: string;
} {
  const food = clamp(num(campaign.foodStockpile), 0, SLAVE_GRAIN_CAP);
  if (food >= SLAVE_GRAIN_CAP) {
    return { state: campaign, ok: false, message: 'The granary is already full.' };
  }
  if (num(campaign.dinarii) < SLAVE_GRAIN_PRICE) {
    return {
      state: campaign,
      ok: false,
      message: `Requires ${SLAVE_GRAIN_PRICE} DA to buy grain.`,
    };
  }
  const added = Math.min(SLAVE_GRAIN_BATCH, SLAVE_GRAIN_CAP - food);
  const message = `Bought ${added} grain for ${SLAVE_GRAIN_PRICE} DA — the pens are fed.`;
  return {
    state: {
      ...campaign,
      dinarii: num(campaign.dinarii) - SLAVE_GRAIN_PRICE,
      foodStockpile: food + added,
      markusBriefing: message,
    },
    ok: true,
    message,
  };
}

/** Put a captured slave to work. */
export function assignSlaveToWork(campaign: CampaignState, slaveId: string): CampaignState {
  return {
    ...campaign,
    slaves: campaign.slaves.map((s) => (s.id === slaveId && s.health > 0 ? { ...s, working: true } : s)),
  };
}

/** Discipline a slave: work harder (more income, overwork risk) or eat less (less food, starvation risk). */
export type SlaveWorkMode = 'work_harder' | 'eat_less' | 'work_less' | 'eat_more';

const SLAVE_MODE_BRIEFING: Record<SlaveWorkMode, string> = {
  work_harder: 'The slave is driven harder — more output, but the body wears thin.',
  eat_less: 'The slave is put on reduced rations — cheaper to keep, closer to the bone.',
  work_less: 'The slave is given lighter work — output falls, but strength returns.',
  eat_more: 'The slave is fed full rations — strength and morale return.',
};

export function disciplineSlave(
  campaign: CampaignState,
  slaveId: string,
  mode: SlaveWorkMode
): CampaignState {
  return {
    ...campaign,
    slaves: campaign.slaves.map((s) => {
      const health = num(s.health);
      if (s.id !== slaveId || health <= 0) return s;
      const workRate = clamp(num(s.workRate), 0, 100);
      if (mode === 'work_harder') {
        if (workRate >= 100) return s;
        return { ...s, workRate: clamp(workRate + 20, 0, 100), health: clamp(health - 4, 1, 100) };
      }
      if (mode === 'eat_less') {
        if (s.rations === 'reduced') return s;
        return { ...s, rations: 'reduced' as const, health: clamp(health - 4, 1, 100) };
      }
      if (mode === 'work_less') {
        if (workRate <= 0) return s;
        return { ...s, workRate: clamp(workRate - 20, 0, 100), health: clamp(health + 6, 1, 100) };
      }
      if (s.rations === 'full') return s;
      return { ...s, rations: 'full' as const, health: clamp(health + 6, 1, 100) };
    }),
    markusBriefing: SLAVE_MODE_BRIEFING[mode],
  };
}

/**
 * Set the ration tier for the whole living pen in one order. This is an
 * administrative policy, not a discipline command: it changes rations only,
 * with no immediate health bonus or penalty. A dead slave is left untouched.
 */
export function setSlaveRationPolicy(
  campaign: CampaignState,
  policy: SlaveRationPolicy
): { state: CampaignState; ok: boolean; message: string } {
  if (!SLAVE_RATION_POLICIES.includes(policy)) {
    return { state: campaign, ok: false, message: 'Unknown ration policy.' };
  }
  const living = (campaign.slaves ?? []).filter((s) => num(s.health) > 0);
  if (living.length === 0) {
    return { state: campaign, ok: false, message: 'No living slaves in the pens.' };
  }
  let changed = 0;
  const slaves = (campaign.slaves ?? []).map((s) => {
    if (num(s.health) <= 0) return s;
    const rations: Slave['rations'] =
      policy === 'all_reduced'
        ? 'reduced'
        : policy === 'all_full'
          ? 'full'
          : s.working
            ? 'full'
            : 'reduced';
    if (s.rations === rations) return s;
    changed += 1;
    return { ...s, rations };
  });
  const label =
    policy === 'all_full'
      ? 'full rations for the whole pen'
      : policy === 'idle_reduced'
        ? 'full rations for workers and reduced rations for the idle'
        : 'reduced rations for the whole pen';
  const message =
    changed > 0
      ? `Ration policy set — ${label}; ${changed} slave${changed === 1 ? '' : 's'} changed.`
      : `The pen already follows the ration policy: ${label}.`;
  return {
    state: { ...campaign, slaves, markusBriefing: message },
    ok: true,
    message,
  };
}

/** Kill a slave outright — no rights, no trial. */
export function killSlave(campaign: CampaignState, slaveId: string): CampaignState {
  const slave = campaign.slaves.find((s) => s.id === slaveId);
  if (!slave) return campaign;
  return depositAtrocityDebt(
    {
      ...campaign,
      slaves: campaign.slaves.filter((s) => s.id !== slaveId),
      ...(campaign.activeSlaveId === slaveId ? { activeSlaveId: null } : {}),
      ethicalScore: clamp(campaign.ethicalScore - 6, -100, 100),
      alignment: { ...campaign.alignment, tyranny: campaign.alignment.tyranny + 3, shadow: campaign.alignment.shadow + 2 },
      markusBriefing: `${slave.name} was killed. A slave has no rights under the Lex — only a price. The chained take note.`,
    },
    'slavery',
    35,
    `You killed ${slave.name}; the chained take note.`
  );
}

/** Sell a slave on the open market. */
export function sellSlave(
  campaign: CampaignState,
  slaveId: string
): { state: CampaignState; ok: boolean; message: string } {
  const slave = campaign.slaves.find((s) => s.id === slaveId);
  if (!slave) return { state: campaign, ok: false, message: 'Slave not found.' };
  const price = slaveValue(slave);
  return {
    state: {
      ...campaign,
      slaves: campaign.slaves.filter((s) => s.id !== slaveId),
      ...(campaign.activeSlaveId === slaveId ? { activeSlaveId: null } : {}),
      dinarii: num(campaign.dinarii) + price,
      markusBriefing: `${slave.name} was sold on the market for ${price} DA.`,
    },
    ok: true,
    message: `Sold ${slave.name} for ${price} DA.`,
  };
}

/** Buy a fresh captive from the market. */
export function buySlave(
  campaign: CampaignState
): { state: CampaignState; ok: boolean; message: string } {
  // The market pens unlock with the rest of the slave economy (Hegemon).
  const gate = canUseStageGatedFeature(campaign, 'slave_economy');
  if (!gate.allowed) return { state: campaign, ok: false, message: gate.reason };
  const purse = num(campaign.dinarii);
  if (purse < SLAVE_MARKET_PRICE) {
    return { state: campaign, ok: false, message: `A slave costs ${SLAVE_MARKET_PRICE} DA (have ${purse}).` };
  }
  // Selling a captive shortens the roster, so a naive `slaves.length` index can
  // collide with an existing purchased id after a sale + repurchase. Scan for
  // the first free index instead of trusting the roster length.
  const usedIds = new Set(campaign.slaves.map((s) => s.id));
  const usedNames = new Set(campaign.slaves.map((s) => s.name));
  const names = ['Draven', 'Livia', 'Corvus', 'Sabina', 'Ferox', 'Aelia', 'Marius', 'Tacita'];
  const slotCursor = slaveSlotCursor(campaign);
  let idx = Math.max(campaign.slaves.length, slotCursor);
  let id = `slave_bought_${campaign.cycle}_${idx}`;
  let name = `${names[(campaign.cycle + idx) % names.length]} ${campaign.cycle}-${idx + 1}`;
  while (usedIds.has(id) || usedNames.has(name)) {
    idx += 1;
    id = `slave_bought_${campaign.cycle}_${idx}`;
    name = `${names[(campaign.cycle + idx) % names.length]} ${campaign.cycle}-${idx + 1}`;
  }
  const seed = campaign.cycle + idx;
  const slave: Slave = {
    id,
    name,
    gender: idx % 2 === 0 ? 'male' : 'female',
    origin: 'Market Auction',
    capturedCycle: campaign.cycle,
    stats: {
      might: 5 + (seed % 3),
      agility: 5 + ((seed * 2) % 3),
      intellect: 4 + ((seed * 3) % 4),
      charisma: 4 + ((seed * 5) % 4),
      cunning: 4 + ((seed * 7) % 3),
      resilience: 6 + (seed % 3),
    },
    working: false,
    health: 80,
    workRate: 40,
    rations: 'full',
  };
  return {
    state: {
      ...campaign,
      dinarii: purse - SLAVE_MARKET_PRICE,
      slaves: [...campaign.slaves, slave],
      nextSlaveSlot: Math.max(slotCursor, idx + 1),
    },
    ok: true,
    message: `Purchased ${slave.name} for ${SLAVE_MARKET_PRICE} DA.`,
  };
}

/** Trade a slave to a nation in exchange for Denarii. */
export function tradeSlave(
  campaign: CampaignState,
  slaveId: string,
  nationId: string
): { state: CampaignState; ok: boolean; message: string } {
  const slave = campaign.slaves.find((s) => s.id === slaveId);
  const nation = campaign.nations.find((n) => n.id === nationId);
  if (!slave) return { state: campaign, ok: false, message: 'Slave not found.' };
  if (!nation) return { state: campaign, ok: false, message: 'Unknown nation.' };
  // Auction stock is capped even when the foreign premium is added, so trading
  // a market purchase back to any nation cannot close the buy -> sell loop.
  const basePrice = slaveValue(slave);
  const premium = Math.round(num(nation.tradeValue) * 0.2);
  const price = slave.origin === 'Market Auction'
    ? Math.min(basePrice + premium, SLAVE_MARKET_RESALE_CAP)
    : basePrice + premium;
  return {
    state: {
      ...campaign,
      slaves: campaign.slaves.filter((s) => s.id !== slaveId),
      ...(campaign.activeSlaveId === slaveId ? { activeSlaveId: null } : {}),
      dinarii: num(campaign.dinarii) + price,
      nations: campaign.nations.map((n) =>
        n.id === nationId ? { ...n, stability: clamp(num(n.stability) + 2, 0, 100) } : n
      ),
      markusBriefing: `${slave.name} was traded to ${nation.name} for ${price} DA.`,
    },
    ok: true,
    message: `Traded ${slave.name} to ${nation.name} for ${price} DA.`,
  };
}

/** Advance one cycle: slaves work for income, eat food, and perish if starved or overworked. */
export function stepSlaveEconomy(campaign: CampaignState): CampaignState {
  const slaves = campaign.slaves ?? [];
  if (slaves.length === 0) return campaign;

  let income = 0;
  let foodCost = 0;
  let foodYield = 0;
  for (const s of slaves) {
    if (num(s.health) <= 0) continue;
    income += slaveIncome(s);
    foodCost += slaveFoodCost(s);
    foodYield += slaveFoodYield(s);
  }

  // A corrupt save can carry a negative granary; clamp it before the shortfall
  // ratio so a zero-food pen (reduced idle rations) cannot divide by zero and
  // starve the whole roster with -Infinity health.
  let food = Math.min(SLAVE_GRAIN_CAP, Math.max(0, num(campaign.foodStockpile)));
  // Working the fields yields grain before the cycle's meals are counted.
  food = Math.min(SLAVE_GRAIN_CAP, food + foodYield);
  let starvation = 0;
  if (food >= foodCost) {
    food -= foodCost;
  } else {
    starvation = foodCost - food;
    food = 0;
  }

  const nextSlaves: Slave[] = [];
  for (const s of slaves) {
    let health = num(s.health);
    if (health <= 0) continue;
    // Overwork.
    const workRate = clamp(num(s.workRate), 0, 100);
    if (s.working && workRate > 60) {
      health -= Math.round((workRate - 60) / 10);
    }
    // Starvation (proportional to shortage).
    if (starvation > 0) {
      health -= Math.max(3, Math.round(18 * (starvation / foodCost)));
    }
    if (health <= 0) continue; // perished
    nextSlaves.push({ ...s, health: clamp(health, 1, 100) });
  }

  const perished = slaves.length - nextSlaves.length;
  return {
    ...campaign,
    dinarii: num(campaign.dinarii) + income,
    foodStockpile: clamp(food, 0, SLAVE_GRAIN_CAP),
    slaves: nextSlaves,
    markusBriefing: perished > 0
      ? `${perished} slave(s) perished this cycle — starved or worked to death. The ledger notes the loss.`
      : starvation > 0
        ? `Slaves worked (+${income} DA), tended ${foodYield} grain and consumed ${foodCost} food — the granary ran short and the pen is weakened.`
        : `Slaves worked (+${income} DA), tended ${foodYield} grain and consumed ${foodCost} food.`,
  };
}
