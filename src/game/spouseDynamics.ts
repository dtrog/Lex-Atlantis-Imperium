/**
 * The spouse as a full household character — a spouse with temperament, demands
 * and escalating grievances who must be kept content, disciplined, or, failing
 * that, feared. Neglect festers into lashing out at the children and slaves,
 * substance abuse, and finally flight. The children can be consulted about what
 * has happened to them — and, depending on character, they may lie.
 *
 * Deterministic (seeded by cycle + spouse), like the rest of the engine.
 */
import type { CampaignState, SpouseDemand, SpouseMood, SpouseState } from './types';
import { mulberry32 } from './lifeSimEngine';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export function initialSpouseState(): SpouseState {
  return {
    mood: 'content',
    grievance: 0,
    demand: null,
    abuseHousehold: false,
    substanceAbuse: false,
    committedToAsylum: false,
    runaway: false,
    lastStepCycle: 0,
  };
}

export function moodForGrievance(grievance: number): SpouseMood {
  if (grievance < 25) return 'content';
  if (grievance < 50) return 'restless';
  if (grievance < 75) return 'resentful';
  if (grievance < 95) return 'vengeful';
  return 'broken';
}

function rollDemand(rng: () => number, campaign: CampaignState): SpouseDemand {
  const roll = rng();
  if (roll < 0.3) {
    return { kind: 'status', label: 'demands an elevation of the household’s standing', amount: 1 };
  }
  if (roll < 0.55) {
    return { kind: 'money', label: 'demands a sum for the household', amount: 60 + Math.round(campaign.dinarii * 0.1) };
  }
  if (roll < 0.8) {
    return { kind: 'child', label: 'demands another heir', amount: 1 };
  }
  return { kind: 'slave', label: 'demands a slave for the household', amount: 1 };
}

function spouseEvil(campaign: CampaignState): boolean {
  const agent = campaign.autonomousAgents.find((a) => a.id === campaign.dynasty.spouseAgentId);
  return (agent?.ethicalScore ?? 0) < -20;
}

/** Advance the spouse's temperament one cycle. */
export function stepSpouseDynamics(campaign: CampaignState): CampaignState {
  const spouse = campaign.dynasty.spouseName;
  if (!spouse || campaign.dynasty.spouseAgentId == null) {
    return campaign.spouseState ? { ...campaign, spouseState: null } : campaign;
  }
  const prev = campaign.spouseState ?? initialSpouseState();
  if (prev.runaway || prev.committedToAsylum || prev.lastStepCycle >= campaign.cycle) return campaign;

  const rng = mulberry32(campaign.cycle * 7919 + spouse.length * 131 + prev.grievance * 17);
  const evil = spouseEvil(campaign);
  const next: SpouseState = { ...prev, lastStepCycle: campaign.cycle };

  // Grievance grows with neglect; an evil spouse is harder to keep content.
  next.grievance = clamp(next.grievance + (4 + (evil ? 4 : 0) + (next.demand ? 3 : 0)), 0, 100);
  next.mood = moodForGrievance(next.grievance);

  if (!next.demand && next.grievance >= 25 && rng() < 0.5) {
    next.demand = rollDemand(rng, campaign);
  }

  if (next.grievance >= 60) next.abuseHousehold = true;
  if (next.grievance >= 80) next.substanceAbuse = true;
  if (next.grievance >= 100) next.runaway = true;

  let state: CampaignState = { ...campaign, spouseState: next };

  // A resentful spouse lashes out at the children and slaves.
  if (next.abuseHousehold && campaign.dynasty.heirs.length > 0) {
    const heir = campaign.dynasty.heirs[0];
    state = {
      ...state,
      dynasty: {
        ...state.dynasty,
        heirs: state.dynasty.heirs.map((h) => (h.id === heir.id ? { ...h, affinity: clamp(h.affinity - 12, -100, 100) } : h)),
      },
      slaves: state.slaves.map((s, i) => (i === 0 ? { ...s, health: clamp(s.health - 8, 1, 100) } : s)),
      markusBriefing: `${spouse} is lashing out at the household — the children and slaves bear it.`,
    };
  }

  if (next.runaway) {
    state = {
      ...state,
      dynasty: { ...state.dynasty, spouseAgentId: null, spouseName: null, marriedCycle: null },
      markusBriefing: `${spouse} has fled the household in despair.`,
    };
  }

  return state;
}

/** Fulfil the spouse's current demand — a cost, but it soothes the household. */
export function satisfySpouseDemand(campaign: CampaignState): { state: CampaignState; ok: boolean; message: string } {
  const spouse = campaign.dynasty.spouseName;
  const s = campaign.spouseState;
  if (!spouse || !s?.demand) return { state: campaign, ok: false, message: 'Your spouse has no outstanding demand.' };

  const demand = s.demand;
  let state = campaign;
  let message = '';

  if (demand.kind === 'money') {
    if (campaign.dinarii < demand.amount) {
      return { state: campaign, ok: false, message: `Satisfying this demand requires ${demand.amount} DA.` };
    }
    state = { ...campaign, dinarii: campaign.dinarii - demand.amount };
    message = `You granted ${demand.amount} DA — ${spouse} is mollified.`;
  } else if (demand.kind === 'slave') {
    if (campaign.slaves.length === 0) {
      return { state: campaign, ok: false, message: 'You have no slave to grant the household.' };
    }
    state = { ...campaign, slaves: campaign.slaves.slice(1) };
    message = `You granted a slave to the household — ${spouse} is mollified.`;
  } else if (demand.kind === 'child') {
    state = { ...campaign };
    message = `You promised another heir — ${spouse} is content, for now.`;
  } else {
    state = { ...campaign, dominance: clamp(campaign.dominance + 1, 0, 100) };
    message = `You elevated the household's standing — ${spouse} is mollified.`;
  }

  const next: SpouseState = {
    ...s,
    demand: null,
    grievance: clamp(s.grievance - 30, 0, 100),
    mood: moodForGrievance(clamp(s.grievance - 30, 0, 100)),
  };
  return { state: { ...state, spouseState: next, markusBriefing: message }, ok: true, message };
}

/** Discipline the spouse — necessary at times, but it can backfire. */
export function disciplineSpouse(campaign: CampaignState): { state: CampaignState; ok: boolean; message: string } {
  const spouse = campaign.dynasty.spouseName;
  const s = campaign.spouseState;
  if (!spouse || !s) return { state: campaign, ok: false, message: 'You have no spouse to discipline.' };

  const rng = mulberry32(campaign.cycle * 6173 + s.grievance * 31);
  const backfireChance = s.grievance >= 70 ? 0.5 : 0.2;
  const backfires = rng() < backfireChance;

  const nextGrievance = clamp(s.grievance + (backfires ? 18 : -30), 0, 100);
  const next: SpouseState = {
    ...s,
    grievance: nextGrievance,
    mood: moodForGrievance(nextGrievance),
    demand: backfires ? s.demand : null,
  };
  const message = backfires
    ? `Your discipline backfired — ${spouse} is now ${next.mood}.`
    : `The household is brought to heel — ${spouse}'s grievance eases.`;
  return { state: { ...campaign, spouseState: next, markusBriefing: message }, ok: true, message };
}

export interface ChildReport {
  report: string;
  lying: boolean;
  accuses: 'spouse' | 'player' | null;
}

/**
 * Consult the children about what is happening in the household. A child of low
 * affinity — or one protecting a beloved parent — may lie.
 */
export function consultChildren(campaign: CampaignState): ChildReport | null {
  if (campaign.dynasty.heirs.length === 0) return null;
  const spouse = campaign.dynasty.spouseName;
  const s = campaign.spouseState;
  const heir = campaign.dynasty.heirs[0];

  const rng = mulberry32(campaign.cycle * 331 + heir.affinity * 7 + heir.id.length * 13);
  const abuse = s?.abuseHousehold ?? false;
  const lying = abuse && (heir.affinity < 20 || rng() < 0.35);

  if (!abuse) {
    return {
      report: `${heir.name}: "Nothing is wrong at home. ${spouse ?? 'Mother'} has been quiet."`,
      lying: false,
      accuses: null,
    };
  }
  if (lying) {
    return {
      report: `${heir.name}: "It was not ${spouse ?? 'Mother'}. It was the overseers. You were too harsh."`,
      lying: true,
      accuses: 'player',
    };
  }
  return {
    report: `${heir.name}: "${spouse ?? 'Mother'} struck us when you were away. Please do something."`,
    lying: false,
    accuses: 'spouse',
  };
}
