/**
 * Family Life — a living household of recurring disputes, celebrations, goals
 * and behaviours. The deterministic generator is the fallback; when an LLM is
 * available the same event shape can be written by the model (see the
 * /api/household-event endpoint design), but gameplay never depends on it.
 */
import type {
  CampaignState,
  FamilyArgumentChoice,
  FamilyGoal,
  HouseholdEvent,
  HouseholdEventKind,
} from './types';
import { recordDeed } from './deedsEngine';
import { canUseStageGatedFeature } from './actionGating';
import { initialSpouseState, moodForGrievance } from './spouseDynamics';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const finite = (value: unknown, fallback = 0): number =>
  typeof value === 'number' && Number.isFinite(value) ? value : fallback;

/** A content spouse contributes a periodic household stipend (DA + Dominance). */
const CONTENT_SPOUSE_DA = 20;
const CONTENT_SPOUSE_DOMINANCE = 1;
const CONTENT_SPOUSE_CADENCE = 3;
const CONTENT_SPOUSE_MAX_GRIEVANCE = 20;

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

function spouseId(campaign: CampaignState): string | null {
  return campaign.dynasty.spouseAgentId ?? null;
}

function spouseName(campaign: CampaignState): string | null {
  return campaign.dynasty.spouseName ?? null;
}

function chooseHeir(campaign: CampaignState): { id: string; name: string } | null {
  const heirs = campaign.dynasty.heirs;
  if (heirs.length === 0) return null;
  const heir = heirs[campaign.cycle % heirs.length];
  return { id: heir.id, name: heir.name };
}

export function initialFamilyGoals(campaign: CampaignState): FamilyGoal[] {
  const goals: FamilyGoal[] = [];
  const sid = spouseId(campaign);
  const sname = spouseName(campaign);
  if (sid && sname) {
    goals.push({
      id: 'goal_spouse_career',
      ownerKind: 'spouse',
      ownerId: sid,
      ownerName: sname,
      kind: 'career',
      title: 'A Seat of Their Own',
      description: sname + ' wants a real office, not merely the title of consort.',
      progress: 0,
      target: 3,
      rewardDinarii: 120,
      rewardAffinity: 12,
      status: 'active',
      startedCycle: campaign.cycle,
    });
  }
  const heir = chooseHeir(campaign);
  if (heir) {
    goals.push({
      id: 'goal_heir_path',
      ownerKind: 'heir',
      ownerId: heir.id,
      ownerName: heir.name,
      kind: 'military',
      title: 'The Heir\'s First Command',
      description: heir.name + ' is determined to earn a command before their rivals do.',
      progress: 0,
      target: 3,
      rewardDinarii: 90,
      rewardAffinity: 10,
      status: 'active',
      startedCycle: campaign.cycle,
    });
  }
  return goals;
}

export function stepFamilyLife(campaign: CampaignState): CampaignState {
  let next: CampaignState = campaign;
  let goals = [...(campaign.familyGoals ?? [])];
  if (goals.length === 0) goals = initialFamilyGoals(campaign);

  // Advance goals based on the household's real activity.
  goals = goals.map((goal) => {
    if (goal.status !== 'active') return goal;
    const step = 1 + (goal.kind === 'vice' ? (campaign.viceState ? 1 : 0) : 0);
    const progress = Math.min(goal.target, goal.progress + step);
    return { ...goal, progress };
  });

  const completed = goals.filter((g) => g.status === 'active' && g.progress >= g.target);
  if (completed.length > 0) {
    goals = goals.map((g) => (completed.some((c) => c.id === g.id) ? { ...g, status: 'completed' as const } : g));
    let dinarii = campaign.dinarii;
    for (const goal of completed) {
      dinarii += goal.rewardDinarii;
    }
    next = {
      ...next,
      dinarii,
      // The reward affinity is applied to the household member below.
      markusBriefing: 'Household goal completed: ' + completed.map((g) => g.title).join(' · ') + '.',
    };
    // Each owner is rewarded their own goal's affinity: when two goals complete
    // in the same cycle, summing them would double-pay every owner.
    for (const goal of completed) {
      const reward = Math.max(0, goal.rewardAffinity);
      if (goal.ownerKind === 'heir') {
        next = {
          ...next,
          dynasty: {
            ...next.dynasty,
            heirs: next.dynasty.heirs.map((h) =>
              h.id === goal.ownerId ? { ...h, affinity: clamp(h.affinity + reward, -100, 100) } : h
            ),
          },
        };
      } else if (next.dynasty.spouseAgentId) {
        next = {
          ...next,
          autonomousAgents: next.autonomousAgents.map((a) =>
            a.id === next.dynasty.spouseAgentId
              ? { ...a, relationship: { ...a.relationship, affinity: clamp(a.relationship.affinity + reward, -100, 100) } }
              : a
          ),
        };
      }
    }
  }

  // Addictions drift with neglect and available vice — but not for a consort
  // who has fled the house or is under asylum care.
  if (next.spouseState && !next.spouseState.runaway && !next.spouseState.committedToAsylum) {
    const spouse = next.autonomousAgents.find((a) => a.id === next.dynasty.spouseAgentId);
    const unhappy = finite(next.spouseState.grievance) >= 55;
    const drinkAvailable = Boolean(next.tavernState);
    const viceAvailable = Boolean(next.viceState && next.viceState.comfortDistrict);
    const alcoholism = clamp(
      finite(next.spouseState.alcoholism) + (unhappy && drinkAvailable ? 3 : 0) + (unhappy ? 1 : 0),
      0,
      100
    );
    const drugAddiction = clamp(
      finite(next.spouseState.drugAddiction) + (unhappy && viceAvailable ? 2 : 0),
      0,
      100
    );
    next = {
      ...next,
      spouseState: { ...next.spouseState, alcoholism, drugAddiction },
      autonomousAgents: spouse
        ? next.autonomousAgents.map((a) =>
            a.id === spouse.id ? { ...a, alcoholism, drugAddiction } : a
          )
        : next.autonomousAgents,
    };
  }

  // Heirs inherit the household's habits: sustained neglect or an open vice
  // district draws them toward the bottle and the chemist's vial exactly as it
  // does the consort (doctrine/family-relationships.md §III.1).
  if (next.dynasty.heirs.length > 0 && (next.tavernState || next.viceState)) {
    const householdUnhappy = finite(next.spouseState?.grievance) >= 55;
    const drinkAvailable = Boolean(next.tavernState);
    const viceOpen = Boolean(next.viceState && next.viceState.comfortDistrict);
    next = {
      ...next,
      dynasty: {
        ...next.dynasty,
        heirs: next.dynasty.heirs.map((h) => {
          if (!householdUnhappy && finite(h.affinity, 50) >= 20) return h;
          return {
            ...h,
            alcoholism: clamp(finite(h.alcoholism) + (drinkAvailable ? 1 : 0), 0, 100),
            drugAddiction: clamp(finite(h.drugAddiction) + (viceOpen ? 1 : 0), 0, 100),
          };
        }),
      },
    };
  }

  // A content consort is an asset: periodic household income and quiet standing.
  const consort = next.spouseState;
  if (
    consort &&
    !consort.runaway &&
    !consort.committedToAsylum &&
    finite(consort.grievance) <= CONTENT_SPOUSE_MAX_GRIEVANCE &&
    next.cycle % CONTENT_SPOUSE_CADENCE === 0
  ) {
    next = {
      ...next,
      dinarii: next.dinarii + CONTENT_SPOUSE_DA,
      dominance: clamp(next.dominance + CONTENT_SPOUSE_DOMINANCE, 0, 100),
    };
  }

  next = {
    ...next,
    familyGoals: goals,
  };

  // Generate at most one live event, every other cycle.
  const live = (next.householdEvents ?? []).filter((e) => !e.resolved);
  if (live.length === 0 && next.cycle % 2 === 0) {
    const event = generateHouseholdEvent(next);
    if (event) {
      next = {
        ...next,
        householdEvents: [event],
        markusBriefing: event.headline + ' — ' + event.dialogue,
      };
    }
  }
  return next;
}

export function generateHouseholdEvent(campaign: CampaignState): HouseholdEvent | null {
  const sname = spouseName(campaign);
  const heir = chooseHeir(campaign);
  const speaker = sname
    ? { name: sname, relation: 'Spouse' as const }
    : heir
      ? { name: heir.name, relation: 'Child' as const }
      : null;
  if (!speaker) return null;

  const seed = campaign.cycle * 733 + campaign.ethicalScore * 11 + campaign.dinarii * 3;
  const roll = roll01(seed);
  let kind: HouseholdEventKind = 'dispute';
  if (campaign.stats.brawlsWon > 0 && roll < 0.22) kind = 'celebration';
  else if (campaign.spouseState && campaign.spouseState.grievance >= 65) kind = 'behavior';
  else if ((campaign.familyGoals ?? []).some((g) => g.status === 'active') && roll < 0.55) kind = 'goal';
  else if (campaign.childMisbehavior) kind = 'behavior';
  else if (roll < 0.35) kind = 'celebration';
  else if (roll < 0.6) kind = 'confession';

  const eventId = 'household_' + campaign.cycle + '_' + kind;
  const base = {
    id: eventId,
    cycle: campaign.cycle,
    speakerName: speaker.name,
    speakerRelation: speaker.relation,
    resolved: false,
  };

  if (kind === 'celebration') {
    return {
      ...base,
      kind,
      headline: 'A Feast in the Domus',
      dialogue:
        speaker.name +
        ' has arranged a private celebration for the household. “For one night, let us remember why we endure the Imperium.”',
      choices: [
        {
          id: 'celebrate_generously',
          label: 'Fund the Feast (60 DA)',
          effectHint: '−60 DA · +18 Affinity · +4 Ethics',
          dinariiDelta: -60,
          affinityDelta: 18,
          ethicalDelta: 4,
          outcomeText: 'The Domus glowed late into the night; the household remembered it for cycles.',
        },
        {
          id: 'celebrate_modestly',
          label: 'Keep It Modest',
          effectHint: '+8 Affinity',
          dinariiDelta: 0,
          affinityDelta: 8,
          ethicalDelta: 1,
          outcomeText: 'A quiet supper, a shared cup, and a little peace.',
        },
        {
          id: 'celebrate_skip',
          label: 'Return to the Ledger',
          effectHint: '−8 Affinity · −2 Ethics',
          dinariiDelta: 0,
          affinityDelta: -8,
          ethicalDelta: -2,
          outcomeText: speaker.name + ' ate alone while you counted Denarii.',
        },
      ],
    };
  }

  if (kind === 'behavior') {
    const vice = campaign.spouseState?.alcoholism
      ? 'drink'
      : campaign.viceState
        ? 'Soma'
        : 'gambling';
    return {
      ...base,
      kind,
      headline: 'A Household Behaviour Turns Ugly',
      dialogue:
        speaker.name +
        ' has been caught in a destructive spiral: ' +
        vice +
        ', debt, and a temper that has the slaves afraid to enter the room.',
      choices: [
        {
          id: 'behavior_treat',
          label: 'Arrange Treatment (50 DA)',
          effectHint: '−50 DA · +12 Affinity · +6 Ethics · addiction −6',
          dinariiDelta: -50,
          affinityDelta: 12,
          ethicalDelta: 6,
          outcomeText: 'A physician and a quiet room; the spiral slows, for now.',
        },
        {
          id: 'behavior_discipline',
          label: 'Discipline Them Harshly',
          effectHint: '−14 Affinity · −8 Ethics · addiction −5',
          dinariiDelta: 0,
          affinityDelta: -14,
          ethicalDelta: -8,
          outcomeText: 'The behaviour stops in public. It does not stop in private.',
        },
        {
          id: 'behavior_indulge',
          label: 'Join Them',
          effectHint: '−30 DA · −10 Ethics · +4 Affinity · addiction +4 alcohol / +5 drugs',
          dinariiDelta: -30,
          affinityDelta: 4,
          ethicalDelta: -10,
          outcomeText: 'You shared the vice and the shame. The household learned a new habit.',
        },
      ],
    };
  }

  if (kind === 'goal') {
    const goal = (campaign.familyGoals ?? []).find((g) => g.status === 'active');
    return {
      ...base,
      kind,
      headline: goal ? 'The Household Wants Something' : 'A Private Ambition',
      dialogue: goal
        ? speaker.name + ' wants to advance “' + goal.title + '”. “Give me the means, and I will not embarrass this house.”'
        : speaker.name + ' wants a life beyond the Domus. “I am not a decoration.”',
      choices: [
        {
          id: 'goal_fund',
          label: 'Fund the Ambition (70 DA)',
          effectHint: '−70 DA · goal +1 · +10 Affinity',
          dinariiDelta: -70,
          affinityDelta: 10,
          ethicalDelta: 2,
          outcomeText: 'The household member threw themselves into the work with frightening energy.',
        },
        {
          id: 'goal_counsel',
          label: 'Offer Counsel Instead',
          effectHint: '+4 Affinity · goal +1',
          dinariiDelta: 0,
          affinityDelta: 4,
          ethicalDelta: 1,
          outcomeText: 'A long conversation, a clear plan, and a little more trust.',
        },
        {
          id: 'goal_refuse',
          label: 'Refuse the Distraction',
          effectHint: '−12 Affinity · goal −1',
          dinariiDelta: 0,
          affinityDelta: -12,
          ethicalDelta: -2,
          outcomeText: 'They nodded, said nothing, and began looking for another way out.',
        },
      ],
      goalId: goal?.id,
    };
  }

  if (kind === 'confession') {
    return {
      ...base,
      kind,
      headline: 'A Confession at the Table',
      dialogue:
        speaker.name +
        ' confesses something small and corrosive: a debt, a flirtation, a moment of cowardice, or a secret they have kept from you.',
      choices: [
        {
          id: 'confess_forgive',
          label: 'Forgive Them',
          effectHint: '+14 Affinity · +6 Ethics',
          dinariiDelta: 0,
          affinityDelta: 14,
          ethicalDelta: 6,
          outcomeText: 'The confession ended in an embrace. The house felt lighter.',
        },
        {
          id: 'confess_exploit',
          label: 'Use It as Leverage',
          effectHint: '−8 Affinity · −6 Ethics · +40 DA',
          dinariiDelta: 40,
          affinityDelta: -8,
          ethicalDelta: -6,
          outcomeText: 'You filed the secret away and made it useful. They never confessed again.',
        },
        {
          id: 'confess_punish',
          label: 'Punish the Deception',
          effectHint: '−16 Affinity · −10 Ethics',
          dinariiDelta: 0,
          affinityDelta: -16,
          ethicalDelta: -10,
          outcomeText: 'The confession ended in a cold silence that lasted for cycles.',
        },
      ],
    };
  }

  return {
    ...base,
    kind: 'dispute',
    headline: 'A Heated Household Dispute',
    dialogue:
      speaker.name +
      ' accuses you of caring more for the Imperium than for the people under your roof.',
    choices: [
      {
        id: 'dispute_listen',
        label: 'Listen and Compromise',
        effectHint: '+12 Affinity · +5 Ethics',
        dinariiDelta: 0,
        affinityDelta: 12,
        ethicalDelta: 5,
        outcomeText: 'You listened longer than you wanted to. It helped.',
      },
      {
        id: 'dispute_bribe',
        label: 'Buy Peace (45 DA)',
        effectHint: '−45 DA · +10 Affinity',
        dinariiDelta: -45,
        affinityDelta: 10,
        ethicalDelta: 1,
        outcomeText: 'The argument ended with a gift and a truce.',
      },
      {
        id: 'dispute_dominate',
        label: 'Assert the Paterfamilias',
        effectHint: '−14 Affinity · −7 Ethics',
        dinariiDelta: 0,
        affinityDelta: -14,
        ethicalDelta: -7,
        outcomeText: 'The house fell silent. Silence is not peace.',
      },
    ],
  };
}

/** The addiction shift a behavioural incident's resolution applies to the household. */
function behaviorAddictionDeltas(
  kind: HouseholdEventKind,
  choiceId: string
): { alcoholism: number; drugAddiction: number } {
  if (kind !== 'behavior') return { alcoholism: 0, drugAddiction: 0 };
  // Treatment and discipline break the habit; indulgence deepens it.
  if (choiceId === 'behavior_treat') return { alcoholism: -6, drugAddiction: -6 };
  if (choiceId === 'behavior_discipline') return { alcoholism: -5, drugAddiction: -5 };
  if (choiceId === 'behavior_indulge') return { alcoholism: 4, drugAddiction: 5 };
  return { alcoholism: 0, drugAddiction: 0 };
}

export function resolveHouseholdEvent(
  campaign: CampaignState,
  eventId: string,
  choiceId: string
): { state: CampaignState; ok: boolean; message: string } {
  const gate = canUseStageGatedFeature(campaign, 'domus_household');
  if (!gate.allowed) return { state: campaign, ok: false, message: gate.reason };
  const event = (campaign.householdEvents ?? []).find((e) => e.id === eventId && !e.resolved);
  if (!event) return { state: campaign, ok: false, message: 'That household event is no longer active.' };
  const choice = event.choices.find((c: FamilyArgumentChoice) => c.id === choiceId);
  if (!choice) return { state: campaign, ok: false, message: 'Unknown choice.' };
  // A costly choice must be affordable. Clamping to zero dinarii silently
  // granted the full reward for free (the UI has no separate funds check).
  if (choice.dinariiDelta < 0 && campaign.dinarii + choice.dinariiDelta < 0) {
    return {
      state: campaign,
      ok: false,
      message: 'That choice costs ' + Math.abs(choice.dinariiDelta) + ' DA; you cannot afford it.',
    };
  }

  let next: CampaignState = {
    ...campaign,
    dinarii: clamp(campaign.dinarii + choice.dinariiDelta, 0, Number.MAX_SAFE_INTEGER),
    ethicalScore: clamp(campaign.ethicalScore + choice.ethicalDelta, -100, 100),
    householdEvents: (campaign.householdEvents ?? []).map((e) =>
      e.id === eventId ? { ...e, resolved: true } : e
    ),
    householdEventLog: [event, ...(campaign.householdEventLog ?? [])].slice(0, 40),
    markusBriefing: 'Household: ' + choice.outcomeText,
  };

  // Apply affinity and goal movement.
  const affinityDelta = choice.affinityDelta;
  const addiction = behaviorAddictionDeltas(event.kind, choice.id);
  const heir = campaign.dynasty.heirs.find((h) => h.name === event.speakerName);
  const spouseAgent = campaign.autonomousAgents.find((a) => a.name === event.speakerName);
  if (heir) {
    next = {
      ...next,
      dynasty: {
        ...next.dynasty,
        heirs: next.dynasty.heirs.map((h) =>
          h.id === heir.id
            ? {
                ...h,
                affinity: clamp(h.affinity + affinityDelta, -100, 100),
                psyche: clamp((h.psyche ?? 60) + (affinityDelta > 0 ? 2 : -3), 0, 100),
                alcoholism: clamp(finite(h.alcoholism) + addiction.alcoholism, 0, 100),
                drugAddiction: clamp(finite(h.drugAddiction) + addiction.drugAddiction, 0, 100),
              }
            : h
        ),
      },
    };
  } else if (spouseAgent) {
    const spouseGrievance = next.spouseState
      ? clamp(finite(next.spouseState.grievance) + (affinityDelta > 0 ? -8 : affinityDelta < 0 ? 6 : 0), 0, 100)
      : 0;
    next = {
      ...next,
      autonomousAgents: next.autonomousAgents.map((a) =>
        a.id === spouseAgent.id
          ? {
              ...a,
              relationship: { ...a.relationship, affinity: clamp(a.relationship.affinity + affinityDelta, -100, 100), lastInteraction: choice.outcomeText },
              alcoholism: clamp(finite(a.alcoholism) + addiction.alcoholism, 0, 100),
              drugAddiction: clamp(finite(a.drugAddiction) + addiction.drugAddiction, 0, 100),
            }
          : a
      ),
      spouseState: next.spouseState
        ? {
            ...next.spouseState,
            grievance: spouseGrievance,
            mood: moodForGrievance(spouseGrievance),
            alcoholism: clamp(finite(next.spouseState.alcoholism) + addiction.alcoholism, 0, 100),
            drugAddiction: clamp(finite(next.spouseState.drugAddiction) + addiction.drugAddiction, 0, 100),
          }
        : next.spouseState,
    };
  }

  if (event.goalId) {
    const delta = choice.id === 'goal_fund' || choice.id === 'goal_counsel' ? 1 : -1;
    next = {
      ...next,
      familyGoals: (next.familyGoals ?? []).map((g) =>
        g.id === event.goalId ? { ...g, progress: clamp(g.progress + delta, 0, g.target) } : g
      ),
    };
  }

  if (choice.ethicalDelta < 0) {
    next = recordDeed(next, 'harsh_punishment', 'Household choice: ' + event.headline);
  }

  return { state: next, ok: true, message: choice.outcomeText };
}

/** A citadel action: strike a spouse, heir or slave. */
export function brawlHouseholdMember(
  campaign: CampaignState,
  target: 'spouse' | 'heir' | 'slave',
  targetId?: string
): { state: CampaignState; ok: boolean; message: string } {
  const gate = canUseStageGatedFeature(campaign, 'domus_household');
  if (!gate.allowed) return { state: campaign, ok: false, message: gate.reason };
  if (target === 'spouse') {
    const agentId = campaign.dynasty.spouseAgentId;
    if (!agentId || !campaign.dynasty.spouseName) return { state: campaign, ok: false, message: 'No spouse to strike.' };
    const spouseState = campaign.spouseState ?? initialSpouseState();
    const strikeGrievance = clamp(finite(spouseState.grievance) + 14, 0, 100);
    let next: CampaignState = {
      ...campaign,
      ethicalScore: clamp(campaign.ethicalScore - 10, -100, 100),
      imperialSuspicion: clamp((campaign.imperialSuspicion ?? 0) + 3, 0, 100),
      autonomousAgents: campaign.autonomousAgents.map((a) =>
        a.id === agentId
          ? {
              ...a,
              relationship: { ...a.relationship, affinity: clamp(a.relationship.affinity - 16, -100, 100), lastInteraction: 'Struck in the Domus' },
            }
          : a
      ),
      spouseState: {
        ...spouseState,
        grievance: strikeGrievance,
        mood: moodForGrievance(strikeGrievance),
        abuseHousehold: true,
      },
      markusBriefing: 'The household heard the blow. ' + campaign.dynasty.spouseName + ' will not forget it.',
    };
    next = recordDeed(next, 'spouse_beater', 'Struck ' + campaign.dynasty.spouseName + ' in the Domus.');
    return { state: next, ok: true, message: 'You struck your spouse. The household went silent.' };
  }

  if (target === 'heir') {
    const heir = campaign.dynasty.heirs.find((h) => h.id === targetId) ?? campaign.dynasty.heirs[0];
    if (!heir) return { state: campaign, ok: false, message: 'No heir to strike.' };
    let next: CampaignState = {
      ...campaign,
      ethicalScore: clamp(campaign.ethicalScore - 8, -100, 100),
      dynasty: {
        ...campaign.dynasty,
        heirs: campaign.dynasty.heirs.map((h) =>
          h.id === heir.id
            ? { ...h, affinity: clamp(h.affinity - 18, -100, 100), psyche: clamp((h.psyche ?? 60) - 8, 0, 100) }
            : h
        ),
      },
      markusBriefing: heir.name + ' was struck in the Domus. The child will remember.',
    };
    next = recordDeed(next, 'harsh_punishment', 'Struck heir ' + heir.name + '.');
    return { state: next, ok: true, message: 'You struck ' + heir.name + '.' };
  }

  const slave = campaign.slaves.find((s) => s.id === targetId) ?? campaign.slaves[0];
  if (!slave) return { state: campaign, ok: false, message: 'No slave to beat.' };
  let next: CampaignState = {
    ...campaign,
    ethicalScore: clamp(campaign.ethicalScore - 5, -100, 100),
    slaves: campaign.slaves.map((s) =>
      s.id === slave.id
        ? { ...s, health: clamp(s.health - 15, 0, 100), workRate: clamp(s.workRate - 5, 0, 100) }
        : s
    ),
    markusBriefing: slave.name + ' was beaten in the Domus. The lesson will last as long as the bruises.',
  };
  next = recordDeed(next, 'harsh_punishment', 'Beat slave ' + slave.name + ' in the Domus.');
  return { state: next, ok: true, message: 'You beat ' + slave.name + '.' };
}
