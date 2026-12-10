/**
 * Slave Economy — captured slaves can be put to work (income) at the cost of
 * food. They have no rights: they may be disciplined to work harder or eat
 * less, sold or traded on the market, or killed. Starve or overwork them and
 * they perish.
 */
import type { CampaignState, Slave } from './types';
import { canUseStageGatedFeature } from './actionGating';
import { depositAtrocityDebt } from './atrocityDebt';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export const SLAVE_MARKET_PRICE = 60;

/** A slave's market value in DA. */
export function slaveValue(slave: Slave): number {
  return Math.round(SLAVE_MARKET_PRICE + slave.workRate / 5 + slave.health / 5);
}

/** Income a working slave generates per cycle. */
export function slaveIncome(slave: Slave): number {
  return slave.working ? 2 + Math.floor(slave.workRate / 20) : 0;
}

/** Food a slave consumes per cycle. */
export function slaveFoodCost(slave: Slave): number {
  if (slave.rations === 'reduced') return slave.working ? 1 : 0;
  return slave.working ? 2 : 1;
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
      if (s.id !== slaveId || s.health <= 0) return s;
      if (mode === 'work_harder') {
        return { ...s, workRate: clamp(s.workRate + 20, 0, 100), health: clamp(s.health - 4, 1, 100) };
      }
      if (mode === 'eat_less') {
        return { ...s, rations: 'reduced' as const, health: clamp(s.health - 4, 1, 100) };
      }
      if (mode === 'work_less') {
        return { ...s, workRate: clamp(s.workRate - 20, 0, 100), health: clamp(s.health + 6, 1, 100) };
      }
      return { ...s, rations: 'full' as const, health: clamp(s.health + 6, 1, 100) };
    }),
    markusBriefing: SLAVE_MODE_BRIEFING[mode],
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
      ethicalScore: clamp(campaign.ethicalScore - 6, -100, 100),
      alignment: { ...campaign.alignment, tyranny: campaign.alignment.tyranny + 3, shadow: campaign.alignment.shadow + 2 },
      markusBriefing: `${slave.name} was killed. A slave has no rights under the Lex — only a price.`,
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
      dinarii: campaign.dinarii + price,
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
  const gate = canUseStageGatedFeature(campaign);
  if (!gate.allowed) return { state: campaign, ok: false, message: gate.reason };
  if (campaign.dinarii < SLAVE_MARKET_PRICE) {
    return { state: campaign, ok: false, message: `A slave costs ${SLAVE_MARKET_PRICE} DA (have ${campaign.dinarii}).` };
  }
  const idx = campaign.slaves.length;
  const seed = campaign.cycle + idx;
  const names = ['Draven', 'Livia', 'Corvus', 'Sabina', 'Ferox', 'Aelia', 'Marius', 'Tacita'];
  const slave: Slave = {
    id: `slave_bought_${campaign.cycle}_${idx}`,
    name: `${names[seed % names.length]} ${campaign.cycle}-${idx + 1}`,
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
    state: { ...campaign, dinarii: campaign.dinarii - SLAVE_MARKET_PRICE, slaves: [...campaign.slaves, slave] },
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
  const price = slaveValue(slave) + Math.round(nation.tradeValue * 0.2);
  return {
    state: {
      ...campaign,
      slaves: campaign.slaves.filter((s) => s.id !== slaveId),
      dinarii: campaign.dinarii + price,
      nations: campaign.nations.map((n) =>
        n.id === nationId ? { ...n, stability: clamp(n.stability + 2, 0, 100) } : n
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
  for (const s of slaves) {
    if (s.health <= 0) continue;
    income += slaveIncome(s);
    foodCost += slaveFoodCost(s);
  }

  let food = campaign.foodStockpile;
  let starvation = 0;
  if (food >= foodCost) {
    food -= foodCost;
  } else {
    starvation = foodCost - food;
    food = 0;
  }

  const nextSlaves: Slave[] = [];
  for (const s of slaves) {
    if (s.health <= 0) continue;
    let health = s.health;
    // Overwork.
    if (s.working && s.workRate > 60) {
      health -= Math.round((s.workRate - 60) / 10);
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
    dinarii: campaign.dinarii + income,
    foodStockpile: clamp(food, 0, 10000),
    slaves: nextSlaves,
    markusBriefing: perished > 0
      ? `${perished} slave(s) perished this cycle — starved or worked to death. The ledger notes the loss.`
      : `Slaves worked (+${income} DA) and consumed ${foodCost} food.`,
  };
}
