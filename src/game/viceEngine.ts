/**
 * The Vice Economy — Soma, Nectar, Dust, dealers, the comfort district and the
 * drug laboratories. Availability is a direct function of the Imperator's
 * temperament: a sadistic throne opens the dens, a benevolent one drives them
 * underground.
 *
 * All substances are fictional. The comfort district is an economic and
 * atmospheric system, not an explicit one.
 */
import type { CampaignState, DrugLab, Slave, SubstanceId, ViceState } from './types';
import { canUseStageGatedFeature } from './actionGating';
import { pragmaticTithe } from './titheEngine';
import { aetherCapacity } from './diplomacyEngine';
import { voidEmptyCupOnDose } from './asceticEngine';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

function blockedViceAction(campaign: CampaignState): { state: CampaignState; ok: false; message: string } | null {
  const gate = canUseStageGatedFeature(campaign, 'vice_economy');
  return gate.allowed ? null : { state: campaign, ok: false, message: gate.reason };
}

const SUBSTANCE_META: Record<SubstanceId, { label: string; basePrice: number; morality: number }> = {
  soma: { label: 'Soma', basePrice: 18, morality: -1 },
  nectar: { label: 'Nectar', basePrice: 35, morality: -2 },
  dust: { label: 'Dust', basePrice: 70, morality: -4 },
};

/** Street-price movement per unit traded, and the bid/ask spread on resale. */
const PRICE_IMPACT_PER_UNIT = 0.3;
const SELL_SPREAD = 0.72;

/** A finite street price clamped to the substance's legal band (0.6x .. 2x base). */
function streetPrice(id: SubstanceId, price: number): number {
  const meta = SUBSTANCE_META[id];
  const fallback = meta.basePrice;
  const value = Number.isFinite(price) ? price : fallback;
  return clamp(value, meta.basePrice * 0.6, meta.basePrice * 2);
}

/** A finite, non-negative stock count; corrupt saves cannot mint free doses. */
function streetStock(stock: number): number {
  return Number.isFinite(stock) && stock > 0 ? Math.floor(stock) : 0;
}

/**
 * What a cycle without supply costs the sovereign's Aether Grid. Any
 * withdrawal is felt: one energy per 20 points of habit, and at least one
 * while the body is still in withdrawal. A clean sovereign pays nothing, and
 * supply keeps the craving at bay.
 */
export function playerWithdrawalEnergyCost(playerAddiction: number, playerWithdrawal: number): number {
  const habit = clamp(Number.isFinite(playerAddiction) ? playerAddiction : 0, 0, 100);
  const withdrawal = clamp(Number.isFinite(playerWithdrawal) ? playerWithdrawal : 0, 0, 100);
  return withdrawal > 0 && habit > 0 ? Math.max(1, Math.round(habit / 20)) : 0;
}

/**
 * Wave 90 (W2-PK-02) — the dose's high. The first dose of a cycle gives the
 * sovereign a bounded surge of Aether scaled to the compound; any further
 * dose in the same cycle only deepens the habit. The come-down is the
 * existing withdrawal: the next unsupplied cycle drains the grid by
 * `playerWithdrawalEnergyCost`, so the high is a trade, not a gift.
 */
export const PLAYER_DOSE_HIGH_ENERGY: Record<SubstanceId, number> = {
  soma: 4,
  nectar: 8,
  dust: 14,
};

/**
 * One shared dependence ledger (Wave 88): the Chemist's draught and the
 * sovereign's own house-show dose charge what a Cursus dose charges (10–14).
 * A missing or corrupt field starts at zero; the result is a 0–100 habit.
 * The helper never touches withdrawal or any other field on the subject.
 */
export const CHEMIST_DOSE_DEPENDENCE = 12;

export function doseDependence(current: number | undefined, amount: number): number {
  const before = Number.isFinite(current) ? (current as number) : 0;
  const step = Number.isFinite(amount) ? amount : 0;
  return clamp(before + step, 0, 100);
}

export function addDrugDependence<T extends object>(
  subject: T,
  amount: number = CHEMIST_DOSE_DEPENDENCE
): T & { drugAddiction: number } {
  const current = (subject as { drugAddiction?: number }).drugAddiction;
  return { ...subject, drugAddiction: doseDependence(current, amount) } as T & {
    drugAddiction: number;
  };
}

export function initialViceState(campaign: CampaignState): ViceState {
  const wicked = (campaign.imperatorWickedness ?? 0) >= 40;
  const benevolent = (campaign.imperatorWickedness ?? 0) <= -40;
  return {
    heat: benevolent ? 45 : wicked ? 10 : 25,
    dealers: benevolent ? 0 : wicked ? 4 : 2,
    comfortDistrict: wicked,
    substances: {
      soma: { stock: wicked ? 30 : benevolent ? 0 : 12, price: SUBSTANCE_META.soma.basePrice, quality: 55 },
      nectar: { stock: wicked ? 18 : benevolent ? 0 : 6, price: SUBSTANCE_META.nectar.basePrice, quality: 65 },
      dust: { stock: wicked ? 8 : 0, price: SUBSTANCE_META.dust.basePrice, quality: 75 },
    },
    playerAddiction: 0,
    playerWithdrawal: 0,
    lastStepCycle: 0,
  };
}

export function ensureVice(campaign: CampaignState): CampaignState {
  return campaign.viceState ? campaign : { ...campaign, viceState: initialViceState(campaign) };
}

export function stepVice(campaign: CampaignState): CampaignState {
  let next = ensureVice(campaign);
  const vice = next.viceState!;
  if (vice.lastStepCycle === next.cycle) return next;

  const wicked = (next.imperatorWickedness ?? 0) >= 40;
  const benevolent = (next.imperatorWickedness ?? 0) <= -40;
  // A worker who died, was sold, or left the household must stop producing.
  // Prune stale ids before the lab counts its workforce, so a dead slave cannot
  // keep a laboratory running (and drawing addictive exposure) forever.
  const livingSlaveIds = new Set(
    (next.slaves ?? []).filter((s) => Number.isFinite(s.health) && s.health > 0).map((s) => s.id)
  );
  const livingHeirIds = new Set((next.dynasty?.heirs ?? []).map((h) => h.id));
  const spouseAgentId = next.dynasty?.spouseAgentId ?? null;
  // A worker may labour in exactly one laboratory. Old saves could contain the
  // same id in several labs; the first lab in the roster keeps the worker and
  // every later duplicate is stripped.
  const seenSlaveIds = new Set<string>();
  const seenHeirIds = new Set<string>();
  let spouseAssigned = false;
  const labs = (next.drugLabs ?? []).map((lab) => {
    const assignedSlaveIds = (lab.assignedSlaveIds ?? []).filter((id) => {
      if (!livingSlaveIds.has(id) || seenSlaveIds.has(id)) return false;
      seenSlaveIds.add(id);
      return true;
    });
    const assignedHeirIds = (lab.assignedHeirIds ?? []).filter((id) => {
      if (!livingHeirIds.has(id) || seenHeirIds.has(id)) return false;
      seenHeirIds.add(id);
      return true;
    });
    const assignedSpouseIds = (lab.assignedSpouseIds ?? []).filter((id) => {
      if (spouseAgentId === null || id !== spouseAgentId || spouseAssigned) return false;
      spouseAssigned = true;
      return true;
    });
    return { ...lab, assignedSlaveIds, assignedHeirIds, assignedSpouseIds };
  });
  const heat = clamp(
    vice.heat +
      (labs.length > 0 ? labs.length * 3 : 0) +
      (vice.comfortDistrict ? 2 : 0) -
      (benevolent ? 4 : wicked ? 0 : 1),
    0,
    100
  );
  const dealers = clamp(vice.dealers + (wicked ? 1 : benevolent ? -2 : 0), 0, 12);
  const comfortDistrict = wicked ? true : benevolent ? false : vice.comfortDistrict;

  let nextVice: ViceState = {
    ...vice,
    heat,
    dealers,
    comfortDistrict,
    // A hand-edited save can carry NaN here. Repair before the comfort
    // district adds its quiet +1 or the withdrawal drift reads it.
    playerAddiction: clamp(Number.isFinite(vice.playerAddiction) ? vice.playerAddiction! : 0, 0, 100),
    playerWithdrawal: clamp(Number.isFinite(vice.playerWithdrawal) ? vice.playerWithdrawal! : 0, 0, 100),
    lastStepCycle: next.cycle,
  };

  // The comfort district pays a quiet tithe, and the throne takes notice.
  let comfortRevenue = 0;
  if (comfortDistrict) {
    // A corrupt crowdFervor must not turn the district's take into NaN.
    const fervor = next.arenaRecord?.crowdFervor ?? 0;
    comfortRevenue = 20 + Math.round((Number.isFinite(fervor) ? fervor : 0) / 4);
    nextVice = { ...nextVice, playerAddiction: clamp((nextVice.playerAddiction ?? 0) + 1, 0, 100) };
  }

  // Drug labs produce and poison their workers.
  const labsNext = labs.map((lab) => {
    if (lab.sabotaged) return lab;
    // A lab whose output substance is missing from the market listing (a corrupt
    // or hand-edited save, e.g. produces: 'meth') must not crash the cycle or
    // write into a nonexistent listing — skip its production safely.
    if (!nextVice.substances[lab.produces]) return lab;
    const workerCount = new Set([
      ...lab.assignedSlaveIds,
      ...lab.assignedHeirIds,
      ...(lab.assignedSpouseIds ?? []),
    ]).size;
    if (workerCount === 0) return lab;
    const produced = Math.max(1, Math.round(lab.capacity / 8 + workerCount * 2));
    const quality = clamp(lab.purity + (workerCount > 2 ? -1 : 1), 10, 100);
    nextVice = {
      ...nextVice,
      substances: {
        ...nextVice.substances,
        [lab.produces]: {
          ...nextVice.substances[lab.produces],
          stock: clamp(nextVice.substances[lab.produces].stock + produced, 0, 9999),
          quality: Math.round((nextVice.substances[lab.produces].quality + quality) / 2),
        },
      },
    };
    return { ...lab, purity: quality };
  });

  // Withdrawal and addiction drift for the household and the workforce.
  const stepAddiction = (value: number, withdrawal: number, hasSupply: boolean): { addiction: number; withdrawal: number } => ({
    addiction: value,
    withdrawal: clamp(withdrawal + (value > 0 ? (hasSupply ? -1 : 3) : -2), 0, 100),
  });
  // The sovereign's own habit is on the same clock as the household's, but a
  // withdrawing sovereign also drains the Aether Grid while no dealer supplies
  // the palace. Clean players and supplied cycles pay no energy cost.
  const playerDrift = stepAddiction(
    nextVice.playerAddiction ?? 0,
    nextVice.playerWithdrawal ?? 0,
    dealers > 0
  );
  nextVice = {
    ...nextVice,
    playerAddiction: playerDrift.addiction,
    playerWithdrawal: playerDrift.withdrawal,
  };
  const withdrawalCost =
    dealers > 0 ? 0 : playerWithdrawalEnergyCost(playerDrift.addiction, playerDrift.withdrawal);
  let spouseState = next.spouseState;
  if (spouseState && (spouseState.drugAddiction ?? 0) > 0) {
    const drift = stepAddiction(spouseState.drugAddiction ?? 0, spouseState.withdrawal ?? 0, vice.dealers > 0);
    spouseState = { ...spouseState, withdrawal: drift.withdrawal };
  }
  let heirs = next.dynasty.heirs.map((h) => {
    if ((h.drugAddiction ?? 0) <= 0) return h;
    const drift = stepAddiction(h.drugAddiction ?? 0, h.withdrawal ?? 0, vice.dealers > 0);
    return { ...h, withdrawal: drift.withdrawal };
  });
  const labWorkerSlaveIds = new Set<string>();
  const labWorkerHeirIds = new Set<string>();
  const labWorkerSpouseIds = new Set<string>();
  for (const lab of labsNext) {
    lab.assignedSlaveIds.forEach((id) => labWorkerSlaveIds.add(id));
    lab.assignedHeirIds.forEach((id) => labWorkerHeirIds.add(id));
    (lab.assignedSpouseIds ?? []).forEach((id) => labWorkerSpouseIds.add(id));
  }

  const slaves = next.slaves.map((s) => {
    const working = labWorkerSlaveIds.has(s.id);
    const baseAddiction = (s.drugAddiction ?? 0);
    const drift = stepAddiction(baseAddiction, s.withdrawal ?? 0, vice.dealers > 0);
    // A non-finite health from a corrupt in-memory save is treated as dead
    // stock (the same 0 fallback the other engines use) rather than poisoning
    // the ledger with NaN.
    const health = Number.isFinite(s.health) ? s.health : 0;
    return {
      ...s,
      drugAddiction: clamp(baseAddiction + (working ? 3 : 0), 0, 100),
      withdrawal: drift.withdrawal,
      health: clamp(
        health - (working ? 2 : 0) - ((s.withdrawal ?? 0) >= 60 ? 2 : 0),
        0,
        100
      ),
    };
  });
  heirs = heirs.map((h) => {
    if (!labWorkerHeirIds.has(h.id)) return h;
    return { ...h, drugAddiction: clamp((h.drugAddiction ?? 0) + 3, 0, 100) };
  });
  if (spouseState && next.dynasty.spouseAgentId && labWorkerSpouseIds.has(next.dynasty.spouseAgentId)) {
    spouseState = { ...spouseState, drugAddiction: clamp((spouseState.drugAddiction ?? 0) + 3, 0, 100) };
  }

  next = {
    ...next,
    dinarii: (Number.isFinite(next.dinarii) ? next.dinarii : 0) + comfortRevenue,
    energyStockpile: Math.max(0, (Number.isFinite(next.energyStockpile) ? next.energyStockpile : 0) - withdrawalCost),
    viceState: nextVice,
    drugLabs: labsNext,
    spouseState,
    dynasty: { ...next.dynasty, heirs },
    slaves,
    ethicalScore: clamp(next.ethicalScore - (comfortDistrict ? 1 : 0), -100, 100),
  };

  if (heat >= 70) {
    next = {
      ...next,
      imperialSuspicion: clamp((next.imperialSuspicion ?? 0) + 3, 0, 100),
      markusBriefing: 'The vice economy is drawing heat. A regulator raid is becoming likely.',
      viceState: { ...next.viceState!, heat: clamp(heat - 12, 0, 100) },
    };
  }

  return next;
}

export function substanceLabel(id: SubstanceId): string {
  return SUBSTANCE_META[id].label;
}

/**
 * Validate a trade quantity. A non-finite quantity (NaN/Infinity from user
 * input or an LLM reply) would make hostile stock/price comparisons false and
 * write NaN into the treasury, so it is rejected outright.
 */
function normalizeQuantity(quantity: number): number | null {
  return Number.isFinite(quantity) ? Math.max(1, Math.floor(quantity)) : null;
}

export function buySubstance(
  campaign: CampaignState,
  id: SubstanceId,
  quantity: number
): { state: CampaignState; ok: boolean; message: string } {
  const blocked = blockedViceAction(campaign);
  if (blocked) return blocked;
  const next = ensureVice(campaign);
  const vice = next.viceState!;
  if (vice.dealers <= 0) return { state: next, ok: false, message: 'No dealer will touch this market under the current Imperator.' };
  const meta = SUBSTANCE_META[id];
  const item = vice.substances[id];
  if (!meta || !item) return { state: next, ok: false, message: 'Unknown substance.' };
  const qty = normalizeQuantity(quantity);
  if (qty === null) return { state: next, ok: false, message: 'That is not a valid quantity.' };
  const currentPrice = streetPrice(id, item.price);
  const nextPrice = streetPrice(id, currentPrice + qty * PRICE_IMPACT_PER_UNIT);
  // Slippage: a large buy pays the average of the pre- and post-impact price.
  // Charging the whole purchase at the pre-impact price let a big order mark
  // the street up and resell at the inflated quote — a money printer.
  const cost = Math.round(qty * ((currentPrice + nextPrice) / 2));
  const purse = Number.isFinite(next.dinarii) ? next.dinarii : 0;
  if (purse < cost) return { state: next, ok: false, message: 'That costs ' + cost + ' DA.' };
  return {
    state: {
      ...next,
      dinarii: purse - cost,
      viceState: {
        ...vice,
        heat: clamp(vice.heat + 1, 0, 100),
        substances: {
          ...vice.substances,
          [id]: {
            ...item,
            stock: streetStock(item.stock) + qty,
            // Buying tightens supply: the street price rises a little.
            price: nextPrice,
          },
        },
      },
      markusBriefing: 'A dealer delivers ' + qty + ' ' + meta.label + ' for ' + cost + ' DA.',
    },
    ok: true,
    message: 'Bought ' + qty + ' ' + meta.label + '.',
  };
}

export function sellSubstance(
  campaign: CampaignState,
  id: SubstanceId,
  quantity: number
): { state: CampaignState; ok: boolean; message: string } {
  const blocked = blockedViceAction(campaign);
  if (blocked) return blocked;
  const next = ensureVice(campaign);
  const vice = next.viceState!;
  const meta = SUBSTANCE_META[id];
  const item = vice.substances[id];
  if (!meta || !item) return { state: next, ok: false, message: 'Unknown substance.' };
  const qty = normalizeQuantity(quantity);
  if (qty === null) return { state: next, ok: false, message: 'That is not a valid quantity.' };
  const stock = streetStock(item.stock);
  if (stock < qty) return { state: next, ok: false, message: 'Not enough stock.' };
  const currentPrice = streetPrice(id, item.price);
  const nextPrice = streetPrice(id, currentPrice - qty * PRICE_IMPACT_PER_UNIT);
  // Bid/ask spread plus sell-side slippage (the average of the pre- and
  // post-impact price, then 0.72x). A buy -> sell round trip — at any quantity —
  // is always a loss: the "money printer" is closed.
  const revenue = Math.round(qty * ((currentPrice + nextPrice) / 2) * SELL_SPREAD);
  const ethics = Number.isFinite(next.ethicalScore) ? next.ethicalScore : 0;
  const suspicion = Number.isFinite(next.imperialSuspicion) ? (next.imperialSuspicion ?? 0) : 0;
  return {
    state: {
      ...next,
      dinarii: (Number.isFinite(next.dinarii) ? next.dinarii : 0) + revenue,
      // Selling the compounds is a vice, not a virtue: `morality` is negative,
      // so it must reduce Ethical Score rather than raise it.
      ethicalScore: clamp(ethics + qty * meta.morality, -100, 100),
      imperialSuspicion: clamp(suspicion + (vice.heat > 50 ? 1 : 0), 0, 100),
      viceState: {
        ...vice,
        heat: clamp(vice.heat + qty * 2, 0, 100),
        substances: {
          ...vice.substances,
          [id]: {
            ...item,
            stock: stock - qty,
            // Flooding the market crashes the street price.
            price: nextPrice,
          },
        },
      },
      markusBriefing: 'Sold ' + qty + ' ' + meta.label + ' for ' + revenue + ' DA. The heat rises.',
    },
    ok: true,
    message: 'Sold ' + qty + ' ' + meta.label + ' (+' + revenue + ' DA).',
  };
}

export function consumeSubstance(
  campaign: CampaignState,
  id: SubstanceId,
  target: 'player' | 'spouse' | 'heir' | 'slave',
  targetId?: string
): { state: CampaignState; ok: boolean; message: string } {
  // Wave 127 — dosing a household member is a matter of supply, not office or
  // rank: the Vice Economy stage gate guards the market, the labs and the
  // sovereign's own habit, never a son's, a spouse's or a slave's dose. As
  // long as the stock is there, any player may administer it.
  if (target === 'player') {
    const blocked = blockedViceAction(campaign);
    if (blocked) return blocked;
  }
  const next = ensureVice(campaign);
  const vice = next.viceState!;
  const meta = SUBSTANCE_META[id];
  const item = vice.substances[id];
  if (!meta || !item) return { state: next, ok: false, message: 'Unknown substance.' };
  const label = meta.label;
  const stock = streetStock(item.stock);
  if (stock <= 0) return { state: next, ok: false, message: 'No ' + label + ' left.' };

  // Resolve and validate the target before spending a dose, so a refused
  // target cannot fall through to (and dose) a different household member.
  let heir: (typeof next.dynasty.heirs)[number] | undefined;
  let slave: (typeof next.slaves)[number] | undefined;
  if (target === 'spouse' && !next.spouseState) {
    return { state: next, ok: false, message: 'No spouse to dose.' };
  }
  if (target === 'heir') {
    // A dose must name the heir it targets. An unknown or missing id is
    // refused rather than falling through to (and dosing) heirs[0].
    heir = targetId ? next.dynasty.heirs.find((h) => h.id === targetId) : undefined;
    if (!heir) {
      return {
        state: next,
        ok: false,
        message: targetId ? 'Heir not found.' : 'No heir to dose.',
      };
    }
  }
  if (target === 'slave') {
    // Same rule for slaves: a picked row id must resolve, otherwise refuse —
    // no id and no fallback to slaves[0].
    slave = targetId ? next.slaves.find((s) => s.id === targetId) : undefined;
    if (!slave) {
      return {
        state: next,
        ok: false,
        message: targetId ? 'Slave not found.' : 'No slave to dose.',
      };
    }
  }
  if (target !== 'player' && target !== 'spouse' && target !== 'heir' && target !== 'slave') {
    return { state: next, ok: false, message: 'Unknown dosing target.' };
  }

  let state: CampaignState = {
    ...next,
    viceState: {
      ...vice,
      substances: { ...vice.substances, [id]: { ...item, stock: stock - 1 } },
    },
  };

  if (target === 'player') {
    // Wave 90 (W2-PK-02) — the high. Only the first dose of a cycle pays, and
    // only into the room the Aether Grid has left (never past its capacity),
    // so repeat doses in one cycle cannot farm the grid. Next cycle without
    // supply is the existing withdrawal crash the high is traded against.
    const alreadyHighThisCycle = state.viceState!.lastPlayerDoseCycle === state.cycle;
    const aetherBefore = Number.isFinite(state.energyStockpile) ? Math.max(0, state.energyStockpile) : 0;
    const aetherRoom = Math.max(0, aetherCapacity(state) - aetherBefore);
    const doseHigh = alreadyHighThisCycle ? 0 : Math.min(PLAYER_DOSE_HIGH_ENERGY[id] ?? 0, aetherRoom);
    const habitBefore = Number.isFinite(state.viceState!.playerAddiction) ? state.viceState!.playerAddiction! : 0;
    state = {
      ...state,
      energyStockpile: aetherBefore + doseHigh,
      ethicalScore: clamp(state.ethicalScore - 2, -100, 100),
      viceState: {
        ...state.viceState!,
        playerAddiction: clamp(habitBefore + 8, 0, 100),
        playerWithdrawal: 0,
        // Wave 89 (W2-PK-01) — lets the Ascetic's Empty Cup vow see that a
        // dose was taken this cycle (no number on the vice economy changes).
        lastPlayerDoseCycle: state.cycle,
      },
    };
    // W2-CHEM-EMPTY-CUP-98 — a player dose taken after the Empty Cup voids
    // this cycle's vow (a no-op when no Empty Cup is on the ledger).
    const voided = voidEmptyCupOnDose(state);
    const doseMessage =
      doseHigh > 0
        ? 'You take the ' + label + '. The edges of the world soften — your thoughts quicken (+' + doseHigh + ' Aether).'
        : 'You take the ' + label + '. The edges of the world soften.';
    return {
      state: voided.state,
      ok: true,
      message: voided.voided ? doseMessage + ' ' + voided.message : doseMessage,
    };
  }

  if (target === 'spouse') {
    const addiction = clamp((state.spouseState!.drugAddiction ?? 0) + 10, 0, 100);
    state = {
      ...state,
      spouseState: { ...state.spouseState!, drugAddiction: addiction, withdrawal: 0, grievance: clamp(state.spouseState!.grievance - 4, 0, 100) },
      autonomousAgents: state.autonomousAgents.map((a) =>
        a.id === state.dynasty.spouseAgentId ? { ...a, drugAddiction: addiction } : a
      ),
    };
    return {
      state,
      ok: true,
      message: (state.dynasty.spouseName ?? 'Your spouse') + ' takes the ' + label + '.',
    };
  }

  if (target === 'heir') {
    state = {
      ...state,
      dynasty: {
        ...state.dynasty,
        heirs: state.dynasty.heirs.map((h) =>
          h.id === heir!.id
            ? { ...h, drugAddiction: clamp((h.drugAddiction ?? 0) + 12, 0, 100), withdrawal: 0, affinity: clamp(h.affinity + 2, -100, 100) }
            : h
        ),
      },
    };
    return { state, ok: true, message: heir!.name + ' is given the ' + label + '.' };
  }

  state = {
    ...state,
    slaves: state.slaves.map((s) =>
      s.id === slave!.id
        ? { ...s, drugAddiction: clamp((s.drugAddiction ?? 0) + 14, 0, 100), withdrawal: 0, health: clamp(s.health + 4, 0, 100), workRate: clamp(s.workRate + 3, 0, 100) }
        : s
    ),
    ethicalScore: clamp(state.ethicalScore - 3, -100, 100),
  };
  return { state, ok: true, message: slave!.name + ' is given the ' + label + '. The work will be faster, for now.' };
}

/**
 * Commission a drug laboratory for a chosen substance. Multiple labs are
 * allowed; each names its output so the player can tell them apart. Existing
 * zero-argument callers keep building a Soma lab.
 */
export function buildDrugLab(
  campaign: CampaignState,
  produces: SubstanceId = 'soma'
): { state: CampaignState; ok: boolean; message: string } {
  if (typeof produces !== 'string' || !Object.prototype.hasOwnProperty.call(SUBSTANCE_META, produces)) {
    return {
      state: campaign,
      ok: false,
      message: 'Unknown substance "' + String(produces) + '". A lab can make Soma, Nectar or Dust.',
    };
  }
  const blocked = blockedViceAction(campaign);
  if (blocked) return blocked;
  if (campaign.currentOfficeId !== 'chemist' && campaign.currentOfficeId !== 'imperator') {
    return { state: campaign, ok: false, message: 'Requires the Chemist office (or the Imperator).' };
  }
  const cost = 600;
  if (campaign.dinarii < cost) return { state: campaign, ok: false, message: 'A lab costs ' + cost + ' DA.' };
  if ((campaign.resources.promethium ?? 0) < 3 || (campaign.resources.aetherCores ?? 0) < 2) {
    return { state: campaign, ok: false, message: 'Requires 3 Promethium and 2 Aether Cores.' };
  }
  const substance = SUBSTANCE_META[produces];
  const lab: DrugLab = {
    id: 'lab_' + campaign.cycle + '_' + (campaign.drugLabs?.length ?? 0),
    name: 'Vivarium Annex ' + ((campaign.drugLabs?.length ?? 0) + 1) + ' — ' + substance.label,
    level: 1,
    capacity: 20,
    assignedSlaveIds: [],
    assignedHeirIds: [],
    assignedSpouseIds: [],
    produces,
    purity: 55,
  };
  return {
    state: {
      ...campaign,
      dinarii: campaign.dinarii - cost,
      resources: {
        ...campaign.resources,
        promethium: campaign.resources.promethium - 3,
        aetherCores: campaign.resources.aetherCores - 2,
      },
      drugLabs: [...(campaign.drugLabs ?? []), lab],
      markusBriefing: 'A new ' + substance.label + ' laboratory has been commissioned. The Vivarium smells of solvent and ambition.',
    },
    ok: true,
    message: 'Built ' + lab.name + '.',
  };
}

export function assignLabWorker(
  campaign: CampaignState,
  labId: string,
  kind: 'slave' | 'heir' | 'spouse',
  targetId?: string
): { state: CampaignState; ok: boolean; message: string } {
  const blocked = blockedViceAction(campaign);
  if (blocked) return blocked;
  const labs = campaign.drugLabs ?? [];
  const lab = labs.find((l) => l.id === labId);
  if (!lab) return { state: campaign, ok: false, message: 'Unknown laboratory.' };

  if (kind === 'slave') {
    // An explicit id must resolve; silently substituting the first slave on a
    // stale id would poison the wrong person.
    const explicit = targetId ? campaign.slaves.find((s) => s.id === targetId) : undefined;
    if (targetId && !explicit) return { state: campaign, ok: false, message: 'Slave not found.' };
    if (explicit && !(explicit.health > 0)) return { state: campaign, ok: false, message: explicit.name + ' is dead.' };
    // With no target, cycle through slaves not already working in any lab.
    const slave = explicit ?? campaign.slaves.find(
      (s) => s.health > 0 && !labs.some((l) => (l.assignedSlaveIds ?? []).includes(s.id))
    );
    if (!slave) {
      return {
        state: campaign,
        ok: false,
        message: campaign.slaves.length > 0
          ? 'Every living slave is already assigned to a laboratory.'
          : 'No slave to assign.',
      };
    }
    if ((lab.assignedSlaveIds ?? []).includes(slave.id)) {
      return { state: campaign, ok: false, message: slave.name + ' is already assigned to ' + lab.name + '.' };
    }
    const moving = labs.some((l) => l.id !== labId && (l.assignedSlaveIds ?? []).includes(slave.id));
    const nextLabs = labs.map((l) => {
      const ids = (l.assignedSlaveIds ?? []).filter((id) => id !== slave.id);
      return l.id === labId ? { ...l, assignedSlaveIds: [slave.id, ...ids] } : { ...l, assignedSlaveIds: ids };
    });
    return {
      state: {
        ...campaign,
        slaves: campaign.slaves.map((s) => (s.id === slave.id ? { ...s, assignedLabId: labId } : s)),
        drugLabs: nextLabs,
        markusBriefing: slave.name + (moving ? ' is moved to ' : ' is assigned to ') + lab.name + '. The work will poison them.',
      },
      ok: true,
      message: slave.name + (moving ? ' moved to ' : ' assigned to ') + lab.name + '.',
    };
  }

  if (kind === 'heir') {
    const explicit = targetId ? campaign.dynasty.heirs.find((h) => h.id === targetId) : undefined;
    if (targetId && !explicit) return { state: campaign, ok: false, message: 'Heir not found.' };
    const heir = explicit ?? campaign.dynasty.heirs.find(
      (h) => !labs.some((l) => (l.assignedHeirIds ?? []).includes(h.id))
    );
    if (!heir) {
      return {
        state: campaign,
        ok: false,
        message: campaign.dynasty.heirs.length > 0
          ? 'Every heir is already assigned to a laboratory.'
          : 'No heir to assign.',
      };
    }
    if ((lab.assignedHeirIds ?? []).includes(heir.id)) {
      return { state: campaign, ok: false, message: heir.name + ' is already assigned to ' + lab.name + '.' };
    }
    const moving = labs.some((l) => l.id !== labId && (l.assignedHeirIds ?? []).includes(heir.id));
    const nextLabs = labs.map((l) => {
      const ids = (l.assignedHeirIds ?? []).filter((id) => id !== heir.id);
      return l.id === labId ? { ...l, assignedHeirIds: [heir.id, ...ids] } : { ...l, assignedHeirIds: ids };
    });
    return {
      state: {
        ...campaign,
        // Moving an already-broken heir between rooms is not a fresh outrage.
        dynasty: moving
          ? campaign.dynasty
          : { ...campaign.dynasty, heirs: campaign.dynasty.heirs.map((h) => (h.id === heir.id ? { ...h, affinity: clamp(h.affinity - 8, -100, 100) } : h)) },
        drugLabs: nextLabs,
        ethicalScore: moving ? campaign.ethicalScore : clamp(campaign.ethicalScore - 5, -100, 100),
        markusBriefing: heir.name + (moving ? ' is moved to ' : ' is assigned to ') + lab.name + '. The household will not forgive this.',
      },
      ok: true,
      message: heir.name + (moving ? ' moved to ' : ' assigned to ') + lab.name + '.',
    };
  }

  const agentId = campaign.dynasty.spouseAgentId;
  if (!agentId || !campaign.dynasty.spouseName) return { state: campaign, ok: false, message: 'No spouse to assign.' };
  if ((lab.assignedSpouseIds ?? []).includes(agentId)) {
    return { state: campaign, ok: false, message: campaign.dynasty.spouseName + ' is already assigned to ' + lab.name + '.' };
  }
  const moving = labs.some((l) => l.id !== labId && (l.assignedSpouseIds ?? []).includes(agentId));
  const nextLabs = labs.map((l) => {
    const ids = (l.assignedSpouseIds ?? []).filter((id) => id !== agentId);
    return l.id === labId ? { ...l, assignedSpouseIds: [agentId, ...ids] } : { ...l, assignedSpouseIds: ids };
  });
  return {
    state: {
      ...campaign,
      autonomousAgents: moving
        ? campaign.autonomousAgents
        : campaign.autonomousAgents.map((a) =>
            a.id === agentId ? { ...a, relationship: { ...a.relationship, affinity: clamp(a.relationship.affinity - 12, -100, 100) } } : a
          ),
      spouseState: moving
        ? campaign.spouseState
        : campaign.spouseState
          ? { ...campaign.spouseState, grievance: clamp(campaign.spouseState.grievance + 12, 0, 100) }
          : campaign.spouseState,
      drugLabs: nextLabs,
      ethicalScore: moving ? campaign.ethicalScore : clamp(campaign.ethicalScore - 7, -100, 100),
      markusBriefing: campaign.dynasty.spouseName + (moving ? ' is moved to ' : ' is assigned to ') + lab.name + '. The marriage is now a labour contract.',
    },
    ok: true,
    message: campaign.dynasty.spouseName + (moving ? ' moved to ' : ' assigned to ') + lab.name + '.',
  };
}

export function treatDrugAddiction(
  campaign: CampaignState,
  target: 'player' | 'spouse' | 'heir' | 'slave',
  targetId?: string
): { state: CampaignState; ok: boolean; message: string } {
  const blocked = blockedViceAction(campaign);
  if (blocked) return blocked;
  const cost = 150;
  if (campaign.dinarii < cost) return { state: campaign, ok: false, message: 'Treatment costs ' + cost + ' DA.' };
  let next: CampaignState = { ...campaign, dinarii: campaign.dinarii - cost };
  if (target === 'player') {
    next = {
      ...next,
      viceState: {
        ...(next.viceState ?? initialViceState(next)),
        playerAddiction: clamp((next.viceState?.playerAddiction ?? 0) - 35, 0, 100),
        playerWithdrawal: 0,
      },
    };
    return { state: next, ok: true, message: 'The physician begins your treatment.' };
  }
  if (target === 'spouse') {
    // Explicitly refuse rather than fall through to a slave: a household with
    // no spouse must not have someone else treated (and charged) in their place.
    if (!next.spouseState) return { state: campaign, ok: false, message: 'No spouse to treat.' };
    const addiction = clamp((next.spouseState.drugAddiction ?? 0) - 30, 0, 100);
    next = {
      ...next,
      spouseState: { ...next.spouseState, drugAddiction: addiction, withdrawal: 0 },
      autonomousAgents: next.autonomousAgents.map((a) => (a.id === next.dynasty.spouseAgentId ? { ...a, drugAddiction: addiction } : a)),
    };
    return { state: next, ok: true, message: 'Treatment begun for ' + (next.dynasty.spouseName ?? 'the spouse') + '.' };
  }
  if (target === 'heir') {
    const heir = next.dynasty.heirs.find((h) => h.id === targetId) ?? next.dynasty.heirs[0];
    if (!heir) return { state: campaign, ok: false, message: 'No heir to treat.' };
    next = { ...next, dynasty: { ...next.dynasty, heirs: next.dynasty.heirs.map((h) => (h.id === heir.id ? { ...h, drugAddiction: clamp((h.drugAddiction ?? 0) - 30, 0, 100), withdrawal: 0 } : h)) } };
    return { state: next, ok: true, message: 'Treatment begun for ' + heir.name + '.' };
  }
  if (target !== 'slave') {
    return { state: campaign, ok: false, message: 'Unknown treatment target.' };
  }
  const slave = next.slaves.find((s) => s.id === targetId) ?? next.slaves[0];
  if (!slave) return { state: campaign, ok: false, message: 'No slave to treat.' };
  next = { ...next, slaves: next.slaves.map((s) => (s.id === slave.id ? { ...s, drugAddiction: clamp((s.drugAddiction ?? 0) - 25, 0, 100), withdrawal: 0 } : s)) };
  return { state: next, ok: true, message: 'Treatment begun for ' + slave.name + '.' };
}

export function bribeViceRegulators(campaign: CampaignState): { state: CampaignState; ok: boolean; message: string } {
  const blocked = blockedViceAction(campaign);
  if (blocked) return blocked;
  const cost = 200;
  const tithed = pragmaticTithe(campaign, cost);
  if (!tithed) return { state: campaign, ok: false, message: 'The regulators want ' + cost + ' DA.' };
  return {
    state: {
      ...tithed,
      viceState: { ...(tithed.viceState ?? initialViceState(campaign)), heat: clamp((tithed.viceState?.heat ?? 0) - 25, 0, 100) },
      markusBriefing: 'The regulators have been paid. The heat drops, for now.',
    },
    ok: true,
    message: 'Regulators bribed (−25 heat).',
  };
}
