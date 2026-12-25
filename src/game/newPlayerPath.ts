/**
 * New Player Path — a five-step guided arc that walks a brand-new campaign
 * through the opening of the Imperium, in order:
 *
 *   1. Be vetted            — the Trial of Spirit: Examinator-III's inquiries
 *                             and the Regula Octava duel.
 *   2. Become a Vetting Agent — take the Rank 2 office of the Office of
 *                             Examination.
 *   3. Find a spouse        — court a compatible citizen and propose.
 *   4. Have an heir         — welcome a child into your house.
 *   5. Obtain an Atlantis Mädchen — enrol a daughter of promise in the camps.
 *
 * Every step is DERIVED from the campaign's real state. No marks, no counters
 * and no new save fields: the path ticks off exactly as the player does the
 * real thing, and an old or mid-game save reads the steps it has already
 * cleared. Pure TypeScript (no React) so it can be unit-tested and reused.
 */
import type { ActiveTheater, CampaignState, DynastyHeir } from './types';
import type { CampaignObjective, GuideAnchor, PolitySubTabId } from './progressionGuide';
import { VETTING_INQUIRIES, checkOfficeEligibility, getOfficeDef } from './polityEngine';
import { MADCHEN_POTENTIAL, hasMadchenPotential } from './madchenEngine';

export type NewPlayerPathStepId =
  | 'vetted'
  | 'vetting_agent'
  | 'spouse'
  | 'heirs'
  | 'madchen';

export interface NewPlayerPathStep {
  id: NewPlayerPathStepId;
  /** 1-based position in the arc. */
  index: number;
  title: string;
  /** What to do right now (state-aware), or the closing line once done. */
  instruction: string;
  /** Short phrase naming what clearing the step gives the player. */
  reward: string;
  /** CTA label that routes to the real screen where the step is done. */
  cta: string;
  theater: ActiveTheater;
  politySubTab?: Exclude<PolitySubTabId, 'overview'>;
  anchor?: GuideAnchor;
  done: boolean;
  /** The first step not yet done — the one the panel tells the player to take now. */
  active: boolean;
  /** Not done yet, but a later step: shown dimmed, never as a call to action. */
  locked: boolean;
  /** Optional in-step counter, e.g. "2/4 inquiries answered". */
  progressLabel?: string;
}

/** The arc, in order. */
export const NEW_PLAYER_PATH_STEP_IDS: readonly NewPlayerPathStepId[] = [
  'vetted',
  'vetting_agent',
  'spouse',
  'heirs',
  'madchen',
];

export const NEW_PLAYER_PATH_TOTAL = NEW_PLAYER_PATH_STEP_IDS.length;

type StepSeed = Omit<NewPlayerPathStep, 'index' | 'active' | 'locked'>;

// ---------------------------------------------------------------------------
// Step 1 — Be vetted
// ---------------------------------------------------------------------------

function vettingInquiryCounts(campaign: CampaignState): { passed: number; total: number } {
  const vetting = campaign.vetting;
  const inquiries =
    vetting?.inquiries && vetting.inquiries.length > 0 ? vetting.inquiries : VETTING_INQUIRIES;
  const total = Math.max(1, inquiries.length || 4);
  const passedRaw = vetting?.passedInquiryIds?.length ?? 0;
  const passed = Math.min(total, Math.max(0, passedRaw));
  return { passed, total };
}

function vettedStep(campaign: CampaignState): StepSeed {
  const done = Boolean(campaign.vetting?.completed);
  const { passed, total } = vettingInquiryCounts(campaign);
  const duelWon = Boolean(campaign.vetting?.duelWon);

  let instruction: string;
  let cta: string;
  if (done) {
    instruction =
      'You answered Examinator-III and won the Regula Octava duel. Civis Atlantis is yours.';
    cta = 'Return to the City';
  } else if (passed < total) {
    instruction = `Cross the north bridge to the Gate of Initiation and meet Examinator-III in the 3D city. Answer his speech-bubble inquiries (${passed}/${total} given) under §9999.9999.`;
    cta = 'Face Examinator-III';
  } else if (!duelWon) {
    instruction =
      'Your inquiries are verified. Return to Examinator-III in the city and enter the Regula Octava duel from his speech bubble.';
    cta = 'Enter Regula Octava Duel';
  } else {
    instruction = 'The duel is won. Return to Examinator-III to seal your citizenship record.';
    cta = 'Seal Your Citizenship';
  }

  return {
    id: 'vetted',
    title: 'Be vetted: pass the Trial of Spirit',
    instruction,
    reward: 'Civis Atlantis · +120 DA · +1 skill point',
    cta,
    theater: 'world3d',
    done,
    ...(done ? {} : { progressLabel: `${passed}/${total} inquiries answered` }),
  };
}

// ---------------------------------------------------------------------------
// Step 2 — Become a Vetting Agent
// ---------------------------------------------------------------------------

function safeOfficeEligibility(campaign: CampaignState): {
  eligible: boolean;
  unmetReasons: string[];
} {
  try {
    return checkOfficeEligibility(campaign, 'vetting_agent');
  } catch {
    // A malformed legacy campaign must never take the panel down with it.
    return {
      eligible: false,
      unmetReasons: ['Open Polity → Offices to review the Vetting Agent requirements.'],
    };
  }
}

function vettingAgentStep(campaign: CampaignState): StepSeed {
  const unlocked = campaign.unlockedOfficeIds ?? [];
  const held = campaign.currentOfficeId === 'vetting_agent' || unlocked.includes('vetting_agent');
  const def = getOfficeDef('vetting_agent');
  const fee = def.requirements.applicationFee;

  let instruction: string;
  if (held) {
    instruction =
      'You held the Vetting Agent office in the Office of Examination. Your examination duties stand open in the Civic Quarter.';
  } else {
    const eligibility = safeOfficeEligibility(campaign);
    if (eligibility.eligible) {
      instruction = `In Polity → Offices, apply for the Vetting Agent office (Rank ${def.rank}, ${fee} DA filing fee). It opens the Office of Examination and three examination duties in the Civic Quarter.`;
    } else {
      instruction = `In Polity → Offices, take the Vetting Agent office (Rank ${def.rank}): ${
        eligibility.unmetReasons[0] ?? 'review the office requirements.'
      }`;
    }
  }

  return {
    id: 'vetting_agent',
    title: 'Become a Vetting Agent',
    instruction,
    reward: 'Office of Examination · three examination duties + Council audiences',
    cta: 'Open Offices',
    theater: 'polity',
    politySubTab: 'offices',
    done: held,
  };
}

// ---------------------------------------------------------------------------
// Step 3 — Find a spouse
// ---------------------------------------------------------------------------

function spouseStep(campaign: CampaignState): StepSeed {
  const dynasty = campaign.dynasty;
  const done = Boolean(dynasty?.spouseAgentId || dynasty?.spouseName);

  let instruction: string;
  if (done) {
    instruction = `You are wed to ${dynasty.spouseName ?? 'your spouse'}. ${dynasty.houseName} has its consort.`;
  } else if (campaign.courtship) {
    const courtship = campaign.courtship;
    const agent = (campaign.autonomousAgents ?? []).find((a) => a.id === courtship.agentId);
    if (!agent) {
      instruction =
        'Open Polity → Citizens to continue your courtship: gifts and conversation raise the bond; propose at 60/100.';
    } else {
      const affinity = agent.relationship?.affinity ?? 0;
      const gap = Math.abs(campaign.ethicalScore - agent.ethicalScore);
      if (gap > 50) {
        instruction = `${agent.name}'s moral compass is ${gap} points from yours — too opposed for matrimony (limit 50). Court a citizen closer to your ethics in Polity → Citizens.`;
      } else if (courtship.progress >= 60 && affinity >= 45) {
        instruction = `${agent.name} is ready: bond ${Math.round(courtship.progress)}/100, affinity ${affinity}. Propose matrimonium in Polity → Citizens.`;
      } else {
        instruction = `You are courting ${agent.name} — bond ${Math.round(courtship.progress)}/100, affinity ${affinity}/45. Keep giving gifts and talking in Polity → Citizens; at bond 60/100 and affinity 45, propose matrimonium.`;
      }
    }
  } else {
    instruction =
      'In Polity → Citizens, choose a citizen whose moral compass lies within 50 of yours. Court them with gifts and conversation until your bond reaches 60/100 and their affinity is 45, then propose matrimonium.';
  }

  return {
    id: 'spouse',
    title: 'Find a spouse',
    instruction,
    reward: 'Matrimonium · +10 Ethical Score · +2 Favors',
    cta: 'Open Citizens',
    theater: 'polity',
    politySubTab: 'citizens',
    done,
  };
}

// ---------------------------------------------------------------------------
// Step 4 — Have an heir
// ---------------------------------------------------------------------------

function heirStep(campaign: CampaignState): StepSeed {
  const dynasty = campaign.dynasty;
  const heirs = dynasty?.heirs ?? [];
  const done = heirs.length > 0;
  const houseName = dynasty?.houseName || 'your house';
  const married = Boolean(dynasty?.spouseAgentId || dynasty?.spouseName);

  let instruction: string;
  if (done) {
    instruction = `Your line continues: ${heirs.map((h) => h.name).join(', ')}.`;
  } else if (!married) {
    instruction =
      'You must be married first. Win a spouse through courtship in Polity → Citizens.';
  } else {
    instruction = `In Polity → Domus & Lineage, press "Welcome Heir Into ${houseName}": name the child, pick a doctrine, and pay the 50 DA endowment. Your firstborn is a daughter.`;
  }

  return {
    id: 'heirs',
    title: 'Have an heir',
    instruction,
    reward: 'A dynastic heir — your firstborn is a daughter',
    cta: 'Open Domus & Lineage',
    theater: 'polity',
    politySubTab: 'lineage',
    done,
  };
}

// ---------------------------------------------------------------------------
// Step 5 — Obtain an Atlantis Mädchen
// ---------------------------------------------------------------------------

function madchenPotentialOf(heir: DynastyHeir): { potential: boolean; reason: string } {
  try {
    return hasMadchenPotential(heir);
  } catch {
    return {
      potential: false,
      reason: 'Her heir record is incomplete — open her heir card to enrol her.',
    };
  }
}

function madchenStep(campaign: CampaignState): StepSeed {
  const heirs = campaign.dynasty?.heirs ?? [];
  const enrolled = heirs.find((h) => h.madchen?.enrolled);
  const done = Boolean(enrolled);

  let instruction: string;
  let cta: string;
  let anchor: GuideAnchor | undefined;

  if (done) {
    instruction = `${enrolled?.name ?? 'Your daughter'} wears the colours of the Atlantis Mädchen — the camps, the bloods and Elite rank lie ahead.`;
    cta = 'Open Domus & Lineage';
  } else if (heirs.length === 0) {
    instruction = `First bring an heir into the world. The Atlantis Mädchen enlist daughters of grit ${MADCHEN_POTENTIAL} (might + agility + resilience).`;
    cta = 'Open Domus & Lineage';
  } else {
    anchor = 'domus-heir-card';
    const candidate = heirs.find((h) => madchenPotentialOf(h).potential);
    if (candidate) {
      instruction = `In Polity → Domus & Lineage, open ${candidate.name}'s heir card and press "Atlantis Mädchen". ${madchenPotentialOf(candidate).reason}`;
      cta = 'Open the Heir Card';
    } else {
      const verdict = madchenPotentialOf(heirs[0]);
      instruction = `${verdict.reason} The camps enlist daughters whose grit (might + agility + resilience) reaches ${MADCHEN_POTENTIAL}; tutoring a Martial daughter (75 DA a tier) adds +1 might each tier.`;
      cta = 'Open the Heir Card';
    }
  }

  return {
    id: 'madchen',
    title: 'Obtain an Atlantis Mädchen',
    instruction,
    reward: 'Atlantis Mädchen · the camps, the four bloods, Elite',
    cta,
    theater: 'polity',
    politySubTab: 'lineage',
    ...(anchor ? { anchor } : {}),
    done,
  };
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * The five steps of the path, each with `done` read from real campaign state,
 * `active` on the first unfinished step and `locked` on the ones after it.
 */
export function newPlayerPathSteps(campaign: CampaignState): NewPlayerPathStep[] {
  const seeds: StepSeed[] = [
    vettedStep(campaign),
    vettingAgentStep(campaign),
    spouseStep(campaign),
    heirStep(campaign),
    madchenStep(campaign),
  ];
  const activeIndex = seeds.findIndex((seed) => !seed.done);
  return seeds.map((seed, i) => ({
    ...seed,
    index: i + 1,
    active: i === activeIndex,
    locked: i !== activeIndex && !seed.done,
  }));
}

export interface NewPlayerPath {
  steps: NewPlayerPathStep[];
  done: number;
  total: number;
  complete: boolean;
  /** The first unfinished step — the one thing to do now (null when complete). */
  current: NewPlayerPathStep | null;
}

/** The whole path in one read: steps, count, completion and the current step. */
export function newPlayerPath(campaign: CampaignState): NewPlayerPath {
  const steps = newPlayerPathSteps(campaign);
  const done = steps.filter((step) => step.done).length;
  return {
    steps,
    done,
    total: steps.length,
    complete: done === steps.length,
    current: steps.find((step) => step.active) ?? null,
  };
}

/** The one step to do right now, or null when the whole path is complete. */
export function currentNewPlayerStep(campaign: CampaignState): NewPlayerPathStep | null {
  return newPlayerPath(campaign).current;
}

/** How many steps are cleared, for the "n/5" badge. */
export function newPlayerPathProgress(campaign: CampaignState): {
  done: number;
  total: number;
  complete: boolean;
} {
  const path = newPlayerPath(campaign);
  return { done: path.done, total: path.total, complete: path.complete };
}

/**
 * Adapt a step to the same `CampaignObjective` shape the existing guided banner
 * routes through (`handleSelectObjective` in App.tsx), so the panel opens the
 * real screen (world3d trial, Offices, Citizens, Domus & Lineage) without any
 * new navigation code.
 */
export function newPlayerPathObjective(step: NewPlayerPathStep): CampaignObjective {
  return {
    id: `newplayer_${step.id}`,
    title: step.title,
    detail: step.instruction,
    cta: step.cta,
    theater: step.theater,
    ...(step.politySubTab ? { politySubTab: step.politySubTab } : {}),
    ...(step.anchor ? { anchor: step.anchor } : {}),
    done: step.done,
    priority: 1,
  };
}
