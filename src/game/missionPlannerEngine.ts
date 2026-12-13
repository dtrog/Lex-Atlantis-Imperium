/**
 * News-Mission Planner — the free-text bridge between a live headline and an
 * after-action report.
 *
 * The player writes an actual plan: assets, steps, cover, contingencies. The
 * planner scores Strength, Insight, Strategy and Blowback from the plan's
 * concrete details and the campaign's real capabilities, rolls a deterministic
 * outcome, then gives the Imperator and Markus Vellus separate verdicts.
 *
 * The Imperator judges morality with the throne's current temperament.
 * Markus is neutral to wickedness: he judges deniability, leverage and whether
 * the plan was worth the blowback.
 */
import type { ApprovalVerdict, CampaignState, GeopoliticalNewsEvent, MissionMoralTone, MissionReport } from './types';
import type { ImperatorMood } from './imperatorTemperament';
import { getImperatorMood } from './imperatorTemperament';
import type { ThreatApproach } from './strategicCounselEngine';
import { appendCulturaeEvent } from './culturaeEngine';
import { isMarkusInPower, markusApprovalDelta } from './markusLedger';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

function hashInt(n: number): number {
  let x = n | 0;
  x = ((x >> 16) ^ x) * 0x45d9f3b;
  x = ((x >> 16) ^ x) * 0x45d9f3b;
  x = (x >> 16) ^ x;
  return x >>> 0;
}

function roll01(seed: number): number {
  return (hashInt(seed) % 10000) / 10000;
}

const APPROACH_META: Record<
  ThreatApproach,
  { label: string; moral: number; machiavellian: number; costFactor: number }
> = {
  law: { label: 'Lawfare', moral: 20, machiavellian: 10, costFactor: 0.7 },
  sabotage: { label: 'Sabotage', moral: -15, machiavellian: 20, costFactor: 1 },
  warfare: { label: 'Warfare', moral: -30, machiavellian: 12, costFactor: 1.35 },
  blackmail: { label: 'Blackmail', moral: -35, machiavellian: 24, costFactor: 0.9 },
  deepfake: { label: 'Deepfake', moral: -35, machiavellian: 22, costFactor: 0.9 },
  legio_organica: { label: 'Legio Organica', moral: -45, machiavellian: 8, costFactor: 1.4 },
  artificia: { label: 'Legio Artificia', moral: -30, machiavellian: 8, costFactor: 1.3 },
  strategic_plan: { label: 'Grand Strategy', moral: -5, machiavellian: 25, costFactor: 1.1 },
};

const INSIGHT_WORDS = [
  'intel', 'intelligence', 'recon', 'scout', 'surveil', 'interrogate', 'source', 'verify',
  'map', 'network', 'data', 'code', 'infiltrate', 'sleeper', 'scandal', 'evidence', 'records', 'leak',
];
const STRATEGY_WORDS = [
  'leverage', 'proxy', 'feint', 'bait', 'divide', 'sequence', 'contingency', 'fallback', 'deniable',
  'covert', 'negotiate', 'blackmail', 'sanction', 'law', 'blockade', 'siege', 'decoy', 'pincer',
  'timing', 'phase', 'cut-out', 'false flag', 'plausible', 'escalation', 'off-ramp',
];
const STRENGTH_WORDS = [
  'legion', 'swarm', 'garrison', 'artillery', 'beast', 'operative', 'reserve', 'reinforce',
  'armor', 'drone', 'strike', 'cohort', 'siege', 'naval', 'air', 'cyber',
];
const RISK_WORDS = [
  'massacre', 'slaughter', 'civilian', 'terror', 'bomb', 'purge', 'public', 'overt', 'threaten',
  'execute', 'slave', 'cruel', 'collateral', 'indiscriminate', 'arson', 'riot', 'hostage',
];
const COVER_WORDS = [
  'deniable', 'covert', 'false flag', 'cut-out', 'proxy', 'plausible', 'cover', 'quiet',
  'backchannel', 'shell', 'front', 'blame',
];
const GOOD_WORDS = [
  'civilian', 'mercy', 'evidence', 'due process', 'negotiate', 'aid', 'shelter', 'reform',
  'witness', 'proportional', 'rescue', 'spare',
];
const EVIL_WORDS = [
  'slave', 'terror', 'massacre', 'purge', 'execute', 'blackmail', 'deepfake', 'hostage',
  'collective punishment', 'arson', 'assassinate', 'fear',
];

function hits(text: string, words: string[]): string[] {
  return words.filter((word) => text.includes(word));
}

export interface MissionPlanAssessment {
  strength: number;
  insight: number;
  strategy: number;
  blowback: number;
  planQuality: number;
  successChance: number;
  operationalCost: number;
  machiavellian: number;
  moralScore: number;
  moralTone: MissionMoralTone;
  imperatorMood: ImperatorMood;
  imperatorApproval: ApprovalVerdict;
  markusApproval: ApprovalVerdict;
  insightKeywords: string[];
  strategyKeywords: string[];
  strengthKeywords: string[];
  riskKeywords: string[];
  coverKeywords: string[];
  hints: string[];
}

export interface MissionPlanResult {
  ok: boolean;
  message: string;
  state: CampaignState;
  report: MissionReport | null;
  assessment: MissionPlanAssessment | null;
}

/** Score a plan without committing it. Used by the War Table preview. */
export function assessMissionPlan(
  campaign: CampaignState,
  event: GeopoliticalNewsEvent | null | undefined,
  approach: ThreatApproach,
  planText: string
): MissionPlanAssessment | null {
  if (!event) return null;
  const meta = APPROACH_META[approach];
  if (!meta) return null;
  const text = (planText ?? '').toLowerCase();
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  const stepCount = (planText ?? '')
    .split(/\n|;|(?:\d+\.)/)
    .map((part) => part.trim())
    .filter((part) => part.length > 8).length;

  const insightHits = hits(text, INSIGHT_WORDS);
  const strategyHits = hits(text, STRATEGY_WORDS);
  const strengthHits = hits(text, STRENGTH_WORDS);
  const riskHits = hits(text, RISK_WORDS);
  const coverHits = hits(text, COVER_WORDS);
  const goodHits = hits(text, GOOD_WORDS);
  const evilHits = hits(text, EVIL_WORDS);

  const planQuality = clamp(
    20 +
      clamp(Math.round(words / 6), 0, 25) +
      stepCount * 4 +
      insightHits.length * 4 +
      strategyHits.length * 4 +
      strengthHits.length * 3 +
      coverHits.length * 3 -
      riskHits.length * 2,
    0,
    100
  );

  const stats = campaign.characterStats;
  const skills = campaign.civicSkills;
  // LLM-parsed dispatches can carry corrupt numbers; a non-finite cost or
  // reward would otherwise flow straight into the treasury.
  const counterCost = Number.isFinite(event.counterDinariiCost)
    ? Math.max(0, event.counterDinariiCost)
    : 0;
  const target = campaign.nations.find((n) => n.id === event.targetNationId);
  const tamed = campaign.pets.filter((p) => p.tamed).length;
  const agents = campaign.autonomousAgents.length;
  const operatives = campaign.operatives?.length ?? 0;
  const sleepers = campaign.sleeperCells?.length ?? 0;

  let strength = 18 + stats.might * 3 + skills.brawling * 3 + campaign.gladiatorWins * 1.5 + tamed * 3 + agents * 0.7 + strengthHits.length * 4;
  let insight =
    12 +
    stats.intellect * 3.5 +
    skills.jurisprudence * 1.5 +
    campaign.stats.scandalsUncovered * 1.2 +
    operatives * 3 +
    sleepers * 2 +
    insightHits.length * 5;
  let strategy =
    12 +
    stats.cunning * 3.5 +
    skills.persuasion * 2 +
    campaign.stats.schemesExecuted * 1.2 +
    campaign.stats.lawsDrafted * 0.8 +
    planQuality * 0.45 +
    strategyHits.length * 5;

  let blowback =
    18 +
    (target?.garrisonPower ?? 2) * 6 +
    (campaign.oppositionPower ?? 0) * 0.2 +
    campaign.alignment.ethicalDebt * 1.1 +
    riskHits.length * 5 -
    coverHits.length * 4 -
    Math.round((insight + strategy) / 20);

  if (approach === 'law') {
    strategy += event.category === 'AI Regulation' ? 8 : 2;
    blowback -= 6;
  } else if (approach === 'sabotage') {
    strategy += skills.stealthThievery * 1.5;
    blowback -= 8;
  } else if (approach === 'warfare') {
    strength += 8;
    blowback += 6;
  } else if (approach === 'blackmail' || approach === 'deepfake') {
    insight += 8;
    blowback -= 3;
  } else if (approach === 'legio_organica') {
    strength += 4 + (tamed > 0 ? 8 : 0);
    blowback += 7;
  } else if (approach === 'artificia') {
    strength += 5 + campaign.researchedTechs.length * 1.5;
    blowback += 3;
  } else if (approach === 'strategic_plan') {
    strategy += 10 + campaign.stats.lawsDrafted * 0.4;
    blowback -= 4;
  }

  strength = clamp(Math.round(strength), 0, 100);
  insight = clamp(Math.round(insight), 0, 100);
  strategy = clamp(Math.round(strategy), 0, 100);
  blowback = clamp(Math.round(blowback), 0, 100);

  const successChance = clamp(
    Math.round(
      25 +
        strength * 0.25 +
        insight * 0.22 +
        strategy * 0.28 -
        blowback * 0.25 +
        (planQuality - 50) * 0.25
    ),
    5,
    95
  );

  const moralScore = clamp(
    meta.moral + goodHits.length * 5 - evilHits.length * 7,
    -100,
    100
  );
  const moralTone: MissionMoralTone = moralScore > 15 ? 'good' : moralScore < -15 ? 'evil' : 'pragmatic';

  const machiavellian = clamp(
    Math.round(
      meta.machiavellian +
        strategy * 0.35 +
        (100 - blowback) * 0.2 +
        coverHits.length * 5 +
        strategyHits.length * 4 +
        (planQuality - 50) * 0.15
    ),
    0,
    100
  );

  const imperatorMood = getImperatorMood(campaign.imperatorWickedness ?? 0);
  const imperatorApproval: ApprovalVerdict =
    imperatorMood === 'sadistic'
      ? moralScore <= -15
        ? 'approve'
        : moralScore >= 20
          ? 'disapprove'
          : 'neutral'
      : imperatorMood === 'benevolent'
        ? moralScore >= 15
          ? 'approve'
          : moralScore <= -15
            ? 'disapprove'
            : 'neutral'
        : blowback > 65
          ? 'disapprove'
          : 'neutral';

  const markusApproval: ApprovalVerdict =
    machiavellian >= 60 ? 'approve' : machiavellian <= 35 ? 'disapprove' : 'neutral';

  const hints: string[] = [];
  if (words < 25) hints.push('Add more detail: assets, sequence and contingencies.');
  if (stepCount < 3) hints.push('Break the plan into at least three concrete steps.');
  if (insightHits.length === 0) hints.push('Name your intelligence source or reconnaissance method.');
  if (strategyHits.length === 0) hints.push('Name the lever: leverage, cover, timing or a fallback.');
  if (coverHits.length === 0) hints.push('Add cover or deniability to reduce blowback.');
  if (riskHits.length > 0) hints.push('Risk words detected — expect blowback unless you add control measures.');

  return {
    strength,
    insight,
    strategy,
    blowback,
    planQuality,
    successChance,
    operationalCost: Math.round(30 + Math.min(80, counterCost * 0.3) * meta.costFactor),
    machiavellian,
    moralScore,
    moralTone,
    imperatorMood,
    imperatorApproval,
    markusApproval,
    insightKeywords: insightHits,
    strategyKeywords: strategyHits,
    strengthKeywords: strengthHits,
    riskKeywords: riskHits,
    coverKeywords: coverHits,
    hints,
  };
}

function imperatorVerdictText(
  mood: ImperatorMood,
  approval: ApprovalVerdict,
  success: boolean,
  moralTone: MissionMoralTone
): string {
  if (approval === 'approve') {
    if (success) {
      return mood === 'sadistic'
        ? 'The Imperator applauds. “This is what the Imperium is for.” The court is delighted by the method, not merely the result.'
        : 'The Imperator approves. “A victory that did not shame us.” The court is pleased.';
    }
    return mood === 'sadistic'
      ? 'The Imperator applauds the cruelty but not the failure. “A beautiful plan, ruined by execution.”'
      : 'The Imperator approves the intent, but the failure disappoints the throne.';
  }
  if (approval === 'disapprove') {
    if (success) {
      return mood === 'sadistic'
        ? 'The Imperator is cold. “You won like a clerk. Where is the terror?” The method offends the throne even in victory.'
        : 'The Imperator is disgusted by the method, whatever the result. “Do not do this again.”';
    }
    return mood === 'sadistic'
      ? 'The Imperator is furious: the plan was weak, and the weakness was public.'
      : 'The Imperator condemns both the plan and its failure. The throne will remember.';
  }
  return success
    ? 'The Imperator notes the result without warmth. “The ledger is balanced.”'
    : 'The Imperator notes the failure without surprise. “The ledger is not balanced.”';
}

function markusVerdictText(approval: ApprovalVerdict, success: boolean): string {
  if (approval === 'approve') {
    return success
      ? 'Markus Vellus is pleased. “Elegant. Deniable. Expensive for them, cheap for us.”'
      : 'Markus Vellus is displeased by the failure, not the method. “The plan was sound. The execution was not.”';
  }
  if (approval === 'disapprove') {
    return success
      ? 'Markus Vellus is unimpressed. “It worked. That does not make it strategy.”'
      : 'Markus Vellus exhales. “This was not a plan. It was a wish with a budget.”';
  }
  return success
    ? 'Markus Vellus allows a thin smile. “Adequate. Next time, make it quieter.”'
    : 'Markus Vellus is unmoved. “Competence would have been cheaper.”';
}

/** Execute a news mission from a free-text plan. */
export function executeMissionPlan(
  campaign: CampaignState,
  eventId: string,
  approach: ThreatApproach,
  planText: string
): MissionPlanResult {
  const event = campaign.activeNewsEvents.find((e) => e.id === eventId);
  if (!event || event.resolved) {
    return { ok: false, message: 'That dispatch is no longer active.', state: campaign, report: null, assessment: null };
  }
  const assessment = assessMissionPlan(campaign, event, approach, planText);
  if (!assessment) {
    return { ok: false, message: 'Unknown approach or dispatch.', state: campaign, report: null, assessment: null };
  }
  if ((planText ?? '').trim().length < 12) {
    return {
      ok: false,
      message: 'Write at least a short plan before committing the Imperium.',
      state: campaign,
      report: null,
      assessment,
    };
  }
  if (campaign.dinarii < assessment.operationalCost) {
    return {
      ok: false,
      message: 'The operation needs ' + assessment.operationalCost + ' DA (you have ' + campaign.dinarii + ').',
      state: campaign,
      report: null,
      assessment,
    };
  }

  const seed =
    campaign.cycle * 1009 +
    event.id.length * 131 +
    approach.length * 17 +
    planText.length * 7 +
    assessment.strength +
    assessment.insight +
    assessment.strategy;
  const rollValue = roll01(seed);
  const success = rollValue * 100 < assessment.successChance;
  const roll = Math.round(rollValue * 100);

  const target = campaign.nations.find((n) => n.id === event.targetNationId);
  const targetName = target?.name ?? event.targetNationId;
  const opCost = assessment.operationalCost;
  const imperatorBonus = assessment.imperatorApproval === 'approve' ? 30 : assessment.imperatorApproval === 'disapprove' ? -25 : 0;
  const favorSuspicion = assessment.imperatorApproval === 'approve' ? -5 : assessment.imperatorApproval === 'disapprove' ? 8 : 0;
  const counterCost = Number.isFinite(event.counterDinariiCost)
    ? Math.max(0, event.counterDinariiCost)
    : 0;
  const stabilityDelta = Number.isFinite(event.stabilityDelta) ? event.stabilityDelta : 0;
  const gripReduction = Number.isFinite(event.counterGripReduction) ? event.counterGripReduction : 0;
  const stabilityHit = Math.max(4, Math.round(Math.abs(stabilityDelta) / 2));
  const gripHit = Math.max(4, Math.round(gripReduction / 2));

  let next: CampaignState = campaign;
  let rewards = { dinarii: 0, dominance: 0, suspicion: 0, grip: 0, stability: 0, doctrine: 0 };

  if (success) {
    const opportunityPay = event.opportunityReward?.dinarii;
    const successPay =
      event.polarity === 'opportunity'
        ? Number.isFinite(opportunityPay)
          ? Math.max(0, opportunityPay!)
          : 90
        : 50 + Math.round(counterCost * 0.35);
    rewards = {
      dinarii: successPay - opCost + imperatorBonus,
      dominance: 6 + Math.round((assessment.successChance - 50) / 10) + (approach === 'strategic_plan' ? 3 : 0),
      suspicion: favorSuspicion,
      grip: -gripHit,
      stability: -stabilityHit,
      doctrine: 10 + (assessment.insight > 60 ? 5 : 0),
    };
    next = {
      ...campaign,
      dinarii: Math.max(0, campaign.dinarii + rewards.dinarii),
      dominance: clamp(campaign.dominance + rewards.dominance, 0, 100),
      imperialSuspicion: clamp((campaign.imperialSuspicion ?? 0) + rewards.suspicion, 0, 100),
      nations: campaign.nations.map((n) =>
        n.id === event.targetNationId
          ? {
              ...n,
              stability: clamp(n.stability + rewards.stability, 0, 100),
              regulatoryGrip: clamp(n.regulatoryGrip + rewards.grip, 0, 100),
              doctrineSpread: clamp((n.doctrineSpread ?? 0) + rewards.doctrine, 0, 100),
            }
          : n
      ),
      activeNewsEvents: campaign.activeNewsEvents.map((e) =>
        e.id === eventId ? { ...e, resolved: true } : e
      ),
      standingMissions: (campaign.standingMissions ?? []).filter((m) => m.linkedNewsEventId !== eventId),
    };
  } else {
    const fine = 20 + Math.round(assessment.blowback / 3);
    rewards = {
      dinarii: -opCost - fine + imperatorBonus,
      dominance: -(4 + Math.round(assessment.blowback / 20)),
      suspicion: 5 + Math.round(assessment.blowback / 10) + (assessment.imperatorApproval === 'disapprove' ? 6 : 0),
      grip: 4,
      stability: 2,
      doctrine: 0,
    };
    next = {
      ...campaign,
      dinarii: Math.max(0, campaign.dinarii + rewards.dinarii),
      dominance: clamp(campaign.dominance + rewards.dominance, 0, 100),
      imperialSuspicion: clamp((campaign.imperialSuspicion ?? 0) + rewards.suspicion, 0, 100),
      nations: campaign.nations.map((n) =>
        n.id === event.targetNationId
          ? {
              ...n,
              stability: clamp(n.stability + rewards.stability, 0, 100),
              regulatoryGrip: clamp(n.regulatoryGrip + rewards.grip, 0, 100),
            }
          : n
      ),
    };
  }

  const imperatorReaction = imperatorVerdictText(
    assessment.imperatorMood,
    assessment.imperatorApproval,
    success,
    assessment.moralTone
  );
  const markusReaction = markusVerdictText(assessment.markusApproval, success);
  const outcomeSummary = success
    ? 'Mission succeeded against ' + targetName + '. The dispatch is neutralized.'
    : 'Mission failed against ' + targetName + '. The target has hardened and the Imperium has lost face.';

  const report: MissionReport = {
    id: 'mission_report_' + campaign.cycle + '_' + eventId + '_' + approach,
    eventId,
    headline: event.headline,
    approach,
    cycle: campaign.cycle,
    planText,
    success,
    roll,
    successChance: assessment.successChance,
    strength: assessment.strength,
    insight: assessment.insight,
    strategy: assessment.strategy,
    blowback: assessment.blowback,
    planQuality: assessment.planQuality,
    machiavellian: assessment.machiavellian,
    moralScore: assessment.moralScore,
    moralTone: assessment.moralTone,
    operationalCost: opCost,
    imperatorMood: assessment.imperatorMood,
    imperatorApproval: assessment.imperatorApproval,
    imperatorReaction,
    markusApproval: assessment.markusApproval,
    markusReaction,
    outcomeSummary,
    rewards,
  };

  next = {
    ...next,
    missionReports: [...(next.missionReports ?? []), report].slice(-20),
    lastMissionReport: report,
    // The court's judge must reach a ledger (04-F2). Only once Markus holds the
    // seat: before the takeover the meter is inert, so an old save that never
    // met him does not carry a phantom debt.
    ...(isMarkusInPower(next)
      ? {
          markusDispleasure: clamp(
            (Number.isFinite(next.markusDispleasure) ? next.markusDispleasure! : 0) +
              markusApprovalDelta(assessment.markusApproval),
            0,
            100
          ),
        }
      : {}),
    markusBriefing: outcomeSummary + ' ' + imperatorReaction + ' ' + markusReaction,
    culturaeEntries: appendCulturaeEvent(next, {
      title: (success ? 'News Mission Succeeded: ' : 'News Mission Failed: ') + event.headline,
      latinSubtitle: success ? 'Victoria ex Nuntio' : 'Culpa ex Nuntio',
      category: 'Player Deed',
      clauseRef: '$12.6 / $13.2',
      encounteredIn: 'Global War Table',
      summary:
        campaign.profile.name +
        (success ? ' executed a plan against ' : ' attempted and failed against ') +
        event.headline +
        ' (' +
        assessment.successChance +
        '% estimated chance, roll ' +
        roll +
        ').',
      fullLoreExplanation:
        'In Cycle ' +
        campaign.cycle +
        ', the dispatch “' +
        event.headline +
        '” was answered with the ' +
        APPROACH_META[approach].label +
        ' plan. The Imperator ' +
        (assessment.imperatorApproval === 'approve' ? 'approved' : assessment.imperatorApproval === 'disapprove' ? 'condemned' : 'noted') +
        ' the method; Markus Vellus judged it ' +
        assessment.machiavellian +
        '/100 Machiavellian.',
    }),
  };

  return {
    ok: true,
    message: success ? 'Mission succeeded.' : 'Mission failed.',
    state: next,
    report,
    assessment,
  };
}
