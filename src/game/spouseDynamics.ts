/**
 * The spouse as a full household character — a spouse with temperament, demands
 * and escalating grievances who must be kept content, disciplined, or, failing
 * that, feared. Neglect festers into lashing out at the children and slaves,
 * substance abuse, and finally flight. The children can be consulted about what
 * has happened to them — and, depending on character, they may lie.
 *
 * Deterministic (seeded by cycle + spouse), like the rest of the engine.
 */
import type { CampaignState, DynastyHeir, SpouseDemand, SpouseMood, SpouseState } from './types';
import { mulberry32 } from './lifeSimEngine';
import { consumeSentient } from './beastLabEngine';
import { pragmaticTithe } from './titheEngine';
import { DEED_DEFINITIONS, recordDeed } from './deedsEngine';
import { favourRoll, luckBias, statValue, weaknessExposure } from './attributes';
import { applyHeirChatOutcome } from './heirInteractions';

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
    childrenHappy: 50,
    abuseToleratedCycles: 0,
    disciplineBackfires: 0,
  };
}

export function moodForGrievance(grievance: number): SpouseMood {
  if (grievance < 25) return 'content';
  if (grievance < 50) return 'restless';
  if (grievance < 75) return 'resentful';
  if (grievance < 95) return 'vengeful';
  return 'broken';
}

/** How the household's pets shift spouse grievance and the children's happiness. */
export interface PetHappinessInfluence {
  grievanceDelta: number; // negative = happier spouse
  childrenHappyDelta: number;
}

export function petHappinessInfluence(campaign: CampaignState): PetHappinessInfluence {
  const pets = campaign.pets ?? [];
  let childrenHappyDelta = 0;
  let grievanceDelta = 0;
  for (const p of pets) {
    if (!p.tamed) continue;
    if (p.loyalty >= 50) {
      childrenHappyDelta += 2;
      grievanceDelta -= 1;
    } else if (p.loyalty < 20) {
      childrenHappyDelta -= 2;
      grievanceDelta += 1;
    }
  }
  return { grievanceDelta: clamp(grievanceDelta, -8, 8), childrenHappyDelta: clamp(childrenHappyDelta, -12, 12) };
}

function rollDemand(rng: () => number, campaign: CampaignState): SpouseDemand {
  const roll = rng();
  if (roll < 0.25) {
    return { kind: 'status', label: 'demands an elevation of the household’s standing', amount: 1 };
  }
  if (roll < 0.5) {
    return { kind: 'money', label: 'demands a sum for the household', amount: 60 + Math.round(campaign.dinarii * 0.1) };
  }
  if (roll < 0.7 && campaign.dynasty.heirs.length > 0) {
    return { kind: 'eliminate_heirs', label: 'demands the removal of the heir(s)', amount: 1 };
  }
  if (roll < 0.85) {
    return { kind: 'child', label: 'demands another heir', amount: 1 };
  }
  return { kind: 'slave', label: 'demands a slave for the household', amount: 1 };
}

function spouseEvil(campaign: CampaignState): boolean {
  const agent = campaign.autonomousAgents.find((a) => a.id === campaign.dynasty.spouseAgentId);
  return (agent?.ethicalScore ?? 0) < -20;
}

/**
 * A weak sovereign (Might below the threshold) is more easily struck at home:
 * an embittered spouse may strike them, and a rebellious child with low
 * affinity may lash out too. Strength is the only deterrent, so the chance
 * scales with the Might deficit and the household's hostility.
 */
function stepHouseholdViolence(campaign: CampaignState, spouseNext: SpouseState): CampaignState {
  const exposure = weaknessExposure(campaign.characterStats);
  if (exposure <= 0) return campaign;
  const spouse = campaign.dynasty.spouseName ?? 'Your spouse';
  const might = statValue(campaign.characterStats, 'might');
  let state = campaign;

  const spouseHostility = clamp((spouseNext.grievance - 40) / 60, 0, 1);
  if (spouseHostility > 0) {
    const rng = mulberry32(campaign.cycle * 6029 + Math.round(spouseNext.grievance) * 17 + might * 101 + spouse.length);
    if (rng() < exposure * spouseHostility) {
      state = {
        ...state,
        dominance: clamp(state.dominance - 3, 0, 100),
        markusBriefing: `${spouse} struck you in the household. Weakness invites blows — and the court hears of it.`,
      };
    }
  }

  const rebel = campaign.dynasty.heirs.find((h) => h.affinity < 0 && h.autonomyMood === 'Rebellious');
  if (rebel) {
    const rng = mulberry32(campaign.cycle * 6053 + rebel.id.length * 37 + might * 53);
    if (rng() < exposure * 0.5) {
      state = {
        ...state,
        dominance: clamp(state.dominance - 1, 0, 100),
        dynasty: {
          ...state.dynasty,
          heirs: state.dynasty.heirs.map((h) => (h.id === rebel.id ? { ...h, affinity: clamp(h.affinity - 3, -100, 100) } : h)),
        },
        markusBriefing: `${rebel.name} struck you — a child who sees the sovereign's weakness. The household is no longer safe.`,
      };
    }
  }
  return state;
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
  // The household's pets ease it (or, if neglected, sharpen it).
  const petInf = petHappinessInfluence(campaign);
  next.grievance = clamp(next.grievance + (4 + (evil ? 4 : 0) + (next.demand ? 3 : 0)) + petInf.grievanceDelta, 0, 100);
  next.mood = moodForGrievance(next.grievance);
  next.childrenHappy = clamp((prev.childrenHappy ?? 50) + petInf.childrenHappyDelta, 0, 100);

  if (!next.demand && next.grievance >= 25 && rng() < 0.5) {
    next.demand = rollDemand(rng, campaign);
  }

  if (next.grievance >= 60) next.abuseHousehold = true;
  if (next.grievance >= 80) next.substanceAbuse = true;
  if (next.grievance >= 100) next.runaway = true;
  // Tolerating the spouse's abuse for long enough brands the sovereign a Doormat.
  // The brand is recorded once, when the three-cycle threshold is first crossed —
  // not on every cycle the abuse continues (which would spam the ledger and
  // drain notoriety cycle after cycle for a single state).
  next.abuseToleratedCycles = next.abuseHousehold ? (prev.abuseToleratedCycles ?? 0) + 1 : 0;

  let state: CampaignState = { ...campaign, spouseState: next };

  if ((prev.abuseToleratedCycles ?? 0) < 3 && (next.abuseToleratedCycles ?? 0) >= 3) {
    state = recordDeed(state, 'weakling', `Tolerated ${spouse}'s abuse of the household for three cycles.`);
  }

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

  state = stepHouseholdViolence(state, next);

  if (next.runaway) {
    // A vengeful, evil spouse may turn on the sovereign instead of fleeing.
    const rng2 = mulberry32(campaign.cycle * 5519 + spouse.length * 7 + (spouseEvil(campaign) ? 13 : 0));
    if (spouseEvil(campaign) && rng2() < 0.5) {
      state = {
        ...state,
        murderedBySpouse: true,
        markusBriefing: `${spouse} has turned on you — a blade in the dark.`,
      };
    } else {
      state = {
        ...state,
        dynasty: { ...state.dynasty, spouseAgentId: null, spouseName: null, marriedCycle: null },
        markusBriefing: `${spouse} has fled the household in despair.`,
      };
    }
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
  } else if (demand.kind === 'eliminate_heirs') {
    if (campaign.dynasty.heirs.length === 0) {
      return { state: campaign, ok: false, message: 'There are no heirs to remove.' };
    }
    let after = campaign;
    const removed = campaign.dynasty.heirs.slice(0, demand.amount);
    for (const heir of removed) {
      after = consumeSentient(after, heir.id, 'heir');
    }
    state = recordDeed(after, 'infanticide', `Removed heir(s) to satisfy ${spouse}.`);
    message = `You sacrificed the heir(s) to keep ${spouse}.`;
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

/** Refuse the spouse's demand — the children live, but the spouse's grievance festers. */
export function defySpouseDemand(campaign: CampaignState): { state: CampaignState; ok: boolean; message: string } {
  const spouse = campaign.dynasty.spouseName;
  const s = campaign.spouseState;
  if (!spouse || !s?.demand) return { state: campaign, ok: false, message: 'Your spouse has no outstanding demand.' };
  const next: SpouseState = {
    ...s,
    demand: null,
    grievance: clamp(s.grievance + 25, 0, 100),
    mood: moodForGrievance(clamp(s.grievance + 25, 0, 100)),
  };
  return {
    state: { ...campaign, spouseState: next, markusBriefing: `${spouse} is enraged by your refusal.` },
    ok: true,
    message: `You refused ${spouse}'s demand.`,
  };
}

/**
 * A resolved-but-uncommitted spouse discipline. `state` is the exact next
 * CampaignState the commit will apply; the `roll`, `threshold` and `chance`
 * are the same values the chamber quotes back to the player.
 */
export interface DisciplinePreview {
  state: CampaignState;
  ok: boolean;
  message: string;
  roll?: number;
  /** Base backfire threshold: 20% normally, 50% at grievance ≥ 70. */
  threshold?: number;
  /** The effective backfire chance after the sovereign's Luck tilt. */
  chance?: number;
  backfires?: boolean;
  outcome?: 'backfired' | 'held';
  /** Grievance change on each branch (+18 backfire / −30 held). */
  grievanceDelta?: number;
  nextGrievance?: number;
  /** True when this roll completes the third backfire and records the brand. */
  brands?: boolean;
  deedWeight?: number;
  brand?: string;
  spouseName?: string;
}

/**
 * Resolve a spouse discipline without applying it. The commit path calls this
 * same function, so the preview is the roll the player actually gets.
 */
export function previewDisciplineSpouse(campaign: CampaignState): DisciplinePreview {
  const spouse = campaign.dynasty.spouseName;
  const s = campaign.spouseState;
  if (!spouse || !s) return { state: campaign, ok: false, message: 'You have no spouse to discipline.' };

  const rng = mulberry32(campaign.cycle * 6173 + s.grievance * 31);
  const backfireChance = s.grievance >= 70 ? 0.5 : 0.2;
  // Luck tilts the dice against a backfire: a lucky sovereign's discipline usually lands.
  const bias = luckBias(campaign.characterStats);
  const roll = favourRoll(rng(), bias, false);
  const chance = clamp(backfireChance - bias, 0, 1);
  const backfires = roll < backfireChance;

  const nextGrievance = clamp(s.grievance + (backfires ? 18 : -30), 0, 100);
  const disciplineBackfires = (s.disciplineBackfires ?? 0) + (backfires ? 1 : 0);
  const next: SpouseState = {
    ...s,
    grievance: nextGrievance,
    mood: moodForGrievance(nextGrievance),
    demand: backfires ? s.demand : null,
    // A successful disciplining eases the household and resets tolerated abuse.
    abuseHousehold: backfires ? s.abuseHousehold : nextGrievance >= 60,
    substanceAbuse: backfires ? s.substanceAbuse : nextGrievance >= 80,
    abuseToleratedCycles: backfires ? s.abuseToleratedCycles : 0,
    disciplineBackfires,
  };
  const message = backfires
    ? `Your discipline backfired — ${spouse} is now ${next.mood}.`
    : `The household is brought to heel — ${spouse}'s grievance eases.`;
  let state: CampaignState = { ...campaign, spouseState: next, markusBriefing: message };
  // Brand the Spouse-Beater on the third backfire only — not on every later
  // discipline once the counter already sits at three or more.
  const brands = (s.disciplineBackfires ?? 0) < 3 && disciplineBackfires >= 3;
  if (brands) {
    state = recordDeed(state, 'spouse_beater', `Disciplined ${spouse} so harshly it backfired three times.`);
  }
  return {
    state,
    ok: true,
    message,
    roll,
    threshold: backfireChance,
    chance,
    backfires,
    outcome: backfires ? 'backfired' : 'held',
    grievanceDelta: backfires ? 18 : -30,
    nextGrievance,
    brands,
    deedWeight: Math.abs(DEED_DEFINITIONS.spouse_beater.ethical),
    brand: DEED_DEFINITIONS.spouse_beater.epithet,
    spouseName: spouse,
  };
}

/** Discipline the spouse — necessary at times, but it can backfire. */
export function disciplineSpouse(campaign: CampaignState): DisciplinePreview {
  return previewDisciplineSpouse(campaign);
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

/**
 * Attempt adultery with a slave to produce offspring for the arena. Only one
 * spouse is allowed — if the affair is discovered, the sovereign is branded an
 * Adulterer, and an evil spouse may poison and slay the sovereign.
 */
/**
 * Wave 103 (Lane C, E3) — the consort as a domestic-target handle: the
 * spouseAgentId when the agent exists, else the spouseName, else null. The
 * family-execution resolver in familyRelationships.ts accepts all three
 * handles (agent id, name, `spouse`).
 */
export interface ConsortTarget {
  /** The id the family-execution resolver hands on (agent id, else the name). */
  id: string;
  agentId: string | null;
  name: string;
}

export function consortTarget(campaign: Pick<CampaignState, 'dynasty'>): ConsortTarget | null {
  const rawName = campaign?.dynasty?.spouseName;
  const rawAgent = campaign?.dynasty?.spouseAgentId;
  const name = typeof rawName === 'string' ? rawName.trim() : '';
  const agentId = typeof rawAgent === 'string' ? rawAgent.trim() : '';
  if (!name && !agentId) return null;
  return { id: agentId || name, agentId: agentId || null, name: name || 'the consort' };
}

export interface AdulteryPreview {
  state: CampaignState;
  ok: boolean;
  message: string;
  roll?: number;
  /** Base catch threshold: 50%. */
  threshold?: number;
  /** Effective catch chance after the sovereign's Luck tilt. */
  chance?: number;
  caught?: boolean;
  outcome?: 'hidden' | 'caught' | 'poisoned';
  /** 35% if the spouse is evil, otherwise 0. */
  poisonRisk: number;
  spouseEvil: boolean;
  deedWeight?: number;
  brand?: string;
  slaveName?: string;
  hiddenHeirName?: string;
  grievanceDelta?: number;
  nextGrievance?: number;
}

/**
 * Resolve an adultery attempt without applying it. The commit path calls this
 * same function, so the preview is the roll the player actually gets.
 */
export function previewAdultery(campaign: CampaignState, slaveId: string): AdulteryPreview {
  const spouse = campaign.dynasty.spouseName;
  if (!spouse) {
    return { state: campaign, ok: false, message: 'You have no spouse to betray.', poisonRisk: 0, spouseEvil: false };
  }
  const slave = campaign.slaves.find((s) => s.id === slaveId && s.health > 0);
  if (!slave) {
    return { state: campaign, ok: false, message: 'Choose a living slave.', poisonRisk: 0, spouseEvil: false };
  }

  const rng = mulberry32(campaign.cycle * 4051 + slaveId.length * 23 + spouse.length * 11);
  // Luck tilts the dice toward the affair going unnoticed.
  const bias = luckBias(campaign.characterStats);
  const roll = favourRoll(rng(), bias, false);
  const threshold = 0.5;
  const chance = clamp(threshold - bias, 0, 1);
  const caught = roll < threshold;
  const evil = spouseEvil(campaign);
  const poisonRisk = evil ? 0.35 : 0;
  const deedWeight = Math.abs(DEED_DEFINITIONS.adultery.ethical);

  if (!caught) {
    // A hidden bastard heir, usable in the child games.
    const bastard: DynastyHeir = {
      id: `heir_bastard_${campaign.cycle}_${campaign.dynasty.heirs.length}`,
      name: `Bastard of ${slave.name.split(' ')[0]}`,
      // Wave 103 (Lane C, E3): flagged as a bastard so she may be made a
      // family-execution target; legitimate heirs stay off the list.
      isBastard: true,
      // Wave 105 — both sexes: the child's sex is the same seeded die as the
      // affair roll, never a hardcoded male. A caught affair draws no sex die
      // (no child), so the caught-branch rng sequence is unchanged.
      gender: rng() < 0.5 ? 'female' : 'male',
      stats: { ...slave.stats },
      generation: campaign.dynasty.generation + 1,
      bornCycle: campaign.cycle,
      ageCycles: 1,
      parentSpouseName: slave.name,
      inheritedTraitIds: [],
      potentialStats: {},
      doctrineFocus: 'Martial',
      isDesignatedHeir: false,
      tutoringLevel: 0,
      affinity: 30,
      politicalStance: 'Shadow Intrigue',
      autonomyMood: 'Restless',
      willingToJoinMission: true,
    };
    return {
      state: {
        ...campaign,
        dynasty: { ...campaign.dynasty, heirs: [...campaign.dynasty.heirs, bastard] },
        markusBriefing: `A hidden child of ${slave.name} is born. It may yet fight for the house.`,
      },
      ok: true,
      message: `A secret offspring is born: ${bastard.name}.`,
      roll,
      threshold,
      chance,
      caught,
      outcome: 'hidden',
      poisonRisk,
      spouseEvil: evil,
      deedWeight,
      brand: DEED_DEFINITIONS.adultery.epithet,
      slaveName: slave.name,
      hiddenHeirName: bastard.name,
    };
  }

  // Caught — brand the Adulterer, and risk the spouse's wrath.
  let state = recordDeed(campaign, 'adultery', `Committed adultery with the slave ${slave.name}.`);
  state = {
    ...state,
    spouseState: {
      ...(state.spouseState ?? initialSpouseState()),
      grievance: clamp((state.spouseState?.grievance ?? 0) + 40, 0, 100),
      mood: moodForGrievance(clamp((state.spouseState?.grievance ?? 0) + 40, 0, 100)),
    },
    markusBriefing: `${spouse} has discovered your adultery.`,
  };

  // An evil spouse may poison the sovereign.
  const poisoned = evil && rng() < 0.35;
  if (poisoned) {
    state = { ...state, murderedBySpouse: true, markusBriefing: `${spouse} has poisoned you for the betrayal.` };
  }
  return {
    state,
    ok: true,
    message: 'Your adultery has been discovered.',
    roll,
    threshold,
    chance,
    caught,
    outcome: poisoned ? 'poisoned' : 'caught',
    poisonRisk,
    spouseEvil: evil,
    deedWeight,
    brand: DEED_DEFINITIONS.adultery.epithet,
    slaveName: slave.name,
    grievanceDelta: 40,
    nextGrievance: state.spouseState?.grievance,
  };
}

export function attemptAdultery(campaign: CampaignState, slaveId: string): AdulteryPreview {
  return previewAdultery(campaign, slaveId);
}

/** Bribe the spouse to smooth over the household — costly, but quieter than discipline. */
export function bribeSpouse(campaign: CampaignState): { state: CampaignState; ok: boolean; message: string } {
  const spouse = campaign.dynasty.spouseName;
  // Legacy saves may have a marriage with no spouseState — repair on first action
  // rather than rejecting every bribe (matches familyRelationships.spouse()).
  const s = campaign.spouseState ?? initialSpouseState();
  if (!spouse) return { state: campaign, ok: false, message: 'You have no spouse to bribe.' };
  const cost = 100;
  const tithed = pragmaticTithe(campaign, cost);
  if (!tithed) return { state: campaign, ok: false, message: `A bribe requires ${cost} DA.` };
  const next: SpouseState = {
    ...s,
    grievance: clamp(s.grievance - 25, 0, 100),
    mood: moodForGrievance(clamp(s.grievance - 25, 0, 100)),
  };
  return {
    state: { ...tithed, spouseState: next, markusBriefing: `${spouse} is placated — for now.` },
    ok: true,
    message: `You bribed ${spouse} (-${cost} DA).`,
  };
}

const CHAT_WARM_WORDS = [
  'love', 'thank', 'proud', 'sorry', 'forgive', 'help', 'support', 'beautiful',
  'dear', 'kind', 'wonderful', 'precious', 'faithful', 'cherish', 'apologize',
  'gift', 'adore', 'bless', 'honour', 'honor', 'missed',
];
const CHAT_COLD_WORDS = [
  'hate', 'divorce', 'punish', 'worthless', 'kill', 'useless', 'shut', 'leave',
  'disown', 'ugly', 'failure', 'disappointment', 'beat', 'stupid', 'die',
  'beast', 'arena', 'sell', 'terrible',
];

/** A deterministic warmth score (-15..+15) for a chat message. Positive = kind. */
export function chatWarmth(message: string): number {
  const m = message.toLowerCase();
  let w = 0;
  for (const k of CHAT_WARM_WORDS) if (m.includes(k)) w += 3;
  for (const k of CHAT_COLD_WORDS) if (m.includes(k)) w -= 3;
  return clamp(w, -15, 15);
}

/**
 * Apply a family chat exchange to the relationship: kind words ease the
 * spouse's grievance or raise a child's affinity; cruel words do the reverse.
 * `memberId` is null for the spouse, otherwise a heir id.
 * Now accepts optional grievanceDelta/childrenHappyDelta from LLM response.
 */
export function applyFamilyChatOutcome(
  campaign: CampaignState,
  memberId: string | null,
  message: string,
  grievanceDelta?: number,
  childrenHappyDelta?: number
): CampaignState {
  const warmth = chatWarmth(message);
  // Use LLM deltas if provided, otherwise fall back to warmth-based calculation
  const gDelta = typeof grievanceDelta === 'number' ? grievanceDelta : -warmth;
  const cDelta = typeof childrenHappyDelta === 'number' ? childrenHappyDelta : warmth; // use warmth for children when no LLM delta
  if (gDelta === 0 && cDelta === 0 && warmth === 0) return campaign;

  if (memberId == null) {
    const s = campaign.spouseState;
    if (!s) return campaign;
    const nextGrievance = clamp(s.grievance + gDelta, 0, 100);
    const nextChildrenHappy = clamp((s.childrenHappy ?? 50) + cDelta, 0, 100);
    return {
      ...campaign,
      spouseState: { ...s, grievance: nextGrievance, childrenHappy: nextChildrenHappy, mood: moodForGrievance(nextGrievance) },
    };
  }

  const heir = campaign.dynasty.heirs.find((h) => h.id === memberId);
  if (!heir) return campaign;
  // Wave 105 — the child's mood is re-read from the new affinity, not left stale.
  const afterHeir = applyHeirChatOutcome(campaign, memberId, cDelta);
  return {
    ...afterHeir,
    spouseState: campaign.spouseState
      ? {
          ...campaign.spouseState,
          childrenHappy: clamp((campaign.spouseState.childrenHappy ?? 50) + cDelta, 0, 100),
        }
      : undefined,
  };
}
