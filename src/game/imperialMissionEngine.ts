/**
 * Imperial Missions — when the Imperium is under threat the Imperator (or
 * Markus Vellus, his strategic counsel) assigns the player a mission *as an
 * imperial agent*: a designation, a post, numbered objectives, constraints
 * drawn from the Lex, a deadline, and a reward or a penalty.
 *
 * Inspired by the Imperator's threat-driven briefings in the Atlantis research
 * transcripts: "Do not mistake this for a pardon. It is a leash."
 *
 * Deterministic and LLM-free: the threat is computed from the campaign, and the
 * brief is written by template so every run is reproducible.
 */
import type {
  AssignedMission,
  CampaignState,
  ImperialThreat,
  ImperialThreatLevel,
  MissionObjective,
  MissionObjectiveKind,
} from './types';
import { clearExpiredAuthority, grantMissionAuthority } from './actionGating';
import { corridorThreatBonus, closedCorridorCount, CORRIDOR_THREAT_PER_CLOSURE } from './corridorLedger';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export const IMPERATOR_ISSUER = 'The Imperator';
export const MARKUS_ISSUER = 'Markus Vellus';

// ── Threat assessment ───────────────────────────────────────────────────────

export function threatLevelFromScore(score: number): ImperialThreatLevel {
  if (score >= 75) return 'critical';
  if (score >= 50) return 'strained';
  if (score >= 28) return 'watch';
  return 'stable';
}

/** Score how endangered the Imperium is from live campaign metrics (0..100). */
export function assessImperialThreat(campaign: CampaignState): ImperialThreat {
  const causes: string[] = [];
  let score = 0;

  const dominance = campaign.dominance;
  if (dominance < 70) {
    const d = Math.round((70 - dominance) * 0.7);
    score += d;
    causes.push(`Imperial Dominance at ${dominance}%`);
  }

  const opposition = campaign.oppositionPower ?? 0;
  if (opposition > 35) {
    const o = Math.round((opposition - 35) * 0.9);
    score += o;
    causes.push(`Opposition at ${opposition}%`);
  }

  const hostile = campaign.nations.filter((n) => n.stance === 'hostile').length;
  if (hostile > 0) {
    score += hostile * 7;
    causes.push(`${hostile} nation${hostile === 1 ? '' : 's'} hostile`);
  }

  // Corridor Ledger teeth: each chokepoint closed by a hostile naval power is
  // a standing emergency (+6 threat) and feeds the existing leash mission.
  const closedCorridors = closedCorridorCount(campaign);
  if (closedCorridors > 0) {
    score += corridorThreatBonus(campaign);
    causes.push(
      `${closedCorridors} closed trade corridor${closedCorridors === 1 ? '' : 's'} (+${CORRIDOR_THREAT_PER_CLOSURE} each)`
    );
  }

  const ethicalDebt = campaign.alignment.ethicalDebt;
  if (ethicalDebt > 10) {
    score += Math.round((ethicalDebt - 10) * 1.2);
    causes.push(`Ethical Debt ${ethicalDebt} (Codex Infamiae)`);
  }

  const subjugated = campaign.nations.filter((n) => n.stance === 'subjugated').length;
  const allied = campaign.nations.filter((n) => n.stance === 'allied').length;
  if (subjugated + allied === 0) {
    score += 8;
    causes.push('No allied or subjugated nations');
  }

  if (!campaign.vetting.completed) score += 10;
  if (campaign.dinarii < 200) {
    score += 6;
    causes.push('Treasury nearly empty');
  }

  // Unresolved world news and hostile regulatory pressure imperil the Imperium.
  const unresolvedThreats = campaign.activeNewsEvents.filter(
    (e) => !e.resolved && (e.polarity ?? 'threat') === 'threat'
  ).length;
  if (unresolvedThreats > 0) {
    score += unresolvedThreats * 3;
    causes.push(`${unresolvedThreats} unresolved world threat${unresolvedThreats === 1 ? '' : 's'}`);
  }
  const nations = campaign.nations.length || 1;
  const avgGrip = Math.round(
    campaign.nations.reduce((sum, n) => sum + (n.regulatoryGrip ?? 0), 0) / nations
  );
  if (avgGrip > 40) {
    score += Math.round((avgGrip - 40) / 10);
    causes.push(`Average foreign regulatory grip ${avgGrip}`);
  }

  score = clamp(Math.round(score), 0, 100);
  return { score, level: threatLevelFromScore(score), causes };
}

// ── Objective evaluation ────────────────────────────────────────────────────

function objectiveMet(campaign: CampaignState, kind: MissionObjectiveKind, target: number): boolean {
  switch (kind) {
    case 'dominance_at_least':
      return campaign.dominance >= target;
    case 'opposition_at_most':
      return (campaign.oppositionPower ?? 0) <= target;
    case 'hostile_nations_at_most':
      return campaign.nations.filter((n) => n.stance === 'hostile').length <= target;
    case 'nations_subjugated_at_least':
      return campaign.nations.filter((n) => n.stance === 'subjugated').length >= target;
    case 'doctrine_spread_at_least':
      return campaign.nations.filter((n) => (n.doctrineSpread ?? 0) >= 40).length >= target;
    case 'ethical_debt_at_most':
      return campaign.alignment.ethicalDebt <= target;
    case 'beasts_ready_at_least':
      return campaign.pets.filter(
        (b) => b.tamed && ((b.generation ?? 0) >= 1 || (b.mutations ?? []).length > 0)
      ).length >= target;
    case 'operatives_at_least':
      return (campaign.operatives ?? []).length >= target;
    case 'sleeper_cells_at_least':
      return (campaign.sleeperCells ?? []).length >= target;
    case 'dinarii_at_least':
      return campaign.dinarii >= target;
    default:
      return false;
  }
}

function obj(id: string, label: string, kind: MissionObjectiveKind, target: number): MissionObjective {
  return { id, label, kind, target, done: false };
}

// ── Mission templates ───────────────────────────────────────────────────────

interface MissionTemplate {
  key: string;
  /** Whether this mission suits the current campaign state. */
  when: (campaign: CampaignState) => boolean;
  build: (campaign: CampaignState, threat: ImperialThreat) => Omit<
    AssignedMission,
    'id' | 'threat' | 'assignedCycle' | 'deadlineCycle' | 'status'
  >;
}

const TEMPLATES: MissionTemplate[] = [
  {
    key: 'agens_in_umbris',
    when: (c) => c.nations.some((n) => n.stance === 'hostile'),
    build: (c, t) => {
      const hostile = c.nations.find((n) => n.stance === 'hostile') ?? c.nations[0];
      const doctrineTarget = Math.min(c.nations.length, 2);
      return {
        issuer: 'imperator',
        issuerName: IMPERATOR_ISSUER,
        designation: 'Agens in Umbris · Agent in the Shadows',
        title: 'The Leash of Threat',
        postLocation: `${hostile.name} · the enemy archive`,
        brief: `${IMPERATOR_ISSUER}: “Do not mistake this for a pardon. It is a leash. ${hostile.name} has declared us a threat, so we will make their fortress our observation post. You are no longer a citizen with opinions; you are an agent with a post. Take the word of the Lex into their chancelleries, and leave a sleeper in their walls. I do not want their propaganda — I want intelligence.”`,
        objectives: [
          obj(
            'doctrine',
            `Spread the Lex into ${doctrineTarget} foreign nation${doctrineTarget === 1 ? '' : 's'} (doctrine ≥ 40)`,
            'doctrine_spread_at_least',
            doctrineTarget
          ),
          obj('sleeper', 'Plant a Manus Velium sleeper cell (§2.10)', 'sleeper_cells_at_least', 1),
        ],
        constraints: ['Work through the Concilium Umbrae (§2.10)', 'Do not compromise your post', 'Report under §9999.9999'],
        rewardDinarii: 700,
        penaltyOpposition: 6,
        requiredAuthorityOffice: 'custos_umbrae',
      };
    },
  },
  {
    key: 'iron_writ',
    when: () => true,
    build: (c, t) => ({
      issuer: 'imperator',
      issuerName: IMPERATOR_ISSUER,
      designation: 'Praetor Mandatus · Bearer of the Iron Writ',
      title: 'The Iron Writ',
      postLocation: 'The War Table · the frontier corridors',
      brief: `${IMPERATOR_ISSUER}: “The Imperium is measured in dominion, and yours stands at ${c.dominance}%. The barbarian regulators mistake our patience for weakness. Carry my Iron Writ to the War Table: raise our dominance, break the spine of a hostile power, and let the world learn that war is total and it is liberating.”`,
      objectives: [
        obj('dominance', `Raise Imperial Dominance to ${clamp(c.dominance + 8, 0, 100)}%`, 'dominance_at_least', clamp(c.dominance + 8, 0, 100)),
        obj('subjugate', 'Subjugate a hostile nation (§7.4)', 'nations_subjugated_at_least', Math.max(1, c.nations.filter((n) => n.stance === 'subjugated').length + 1)),
      ],
      constraints: ['Operations must be recorded under the Lex', 'No appeals to barbarian law'],
      rewardDinarii: 900,
      penaltyOpposition: 8,
      requiredAuthorityOffice: 'imperator',
    }),
  },
  {
    key: 'quiet_ledger',
    when: (c) => (c.oppositionPower ?? 0) > 30,
    build: (c, t) => ({
      issuer: 'markus',
      issuerName: MARKUS_ISSUER,
      designation: 'Explorator Primus · First Analyst',
      title: 'The Quiet Ledger',
      postLocation: 'The Basilica of Precedent · the ledger-rooms',
      brief: `${MARKUS_ISSUER}: “Sovereign, the Imperium is not dying; it is being tested. The Opposition stands at ${c.oppositionPower}%. Do not meet it with a shout — meet it with arithmetic. Identify the loudest voices, isolate them, and let the Zersetzer do the quiet work. Bring Opposition below ${Math.max(10, (c.oppositionPower ?? 0) - 12)}% and leave their Ethical Debt in the ledger, not in the streets.”`,
      objectives: [
        obj('opposition', `Reduce Opposition to ${Math.max(10, (c.oppositionPower ?? 0) - 12)}%`, 'opposition_at_most', Math.max(10, (c.oppositionPower ?? 0) - 12)),
        obj('debt', 'Keep Ethical Debt at or below 12', 'ethical_debt_at_most', 12),
      ],
      constraints: ['The decomposition (Zersetzung) must be lawful under the Lex', 'No spectacle that feeds the Opposition'],
      rewardDinarii: 600,
      penaltyOpposition: 5,
    }),
  },
  {
    key: 'seeded_word',
    when: () => true,
    build: (c, t) => ({
      issuer: 'markus',
      issuerName: MARKUS_ISSUER,
      designation: 'Doctor Doctrinae · Seeder of the Word',
      title: 'The Seeded Word',
      postLocation: 'The Diplomatic Corps · foreign chancelleries',
      brief: `${MARKUS_ISSUER}: “A doctrine that must be enforced by armies is already losing. The Lex must spread itself. Three nations will carry our doctrine at forty percent or higher before the deadline, and their institutions will do our arguing for us. This is cheaper than a legion and it endures.”`,
      objectives: [
        obj('doctrine', 'Spread the Lex to 3 nations (doctrine ≥ 40)', 'doctrine_spread_at_least', 3),
        obj('treasury', 'Keep the treasury above 600 DA', 'dinarii_at_least', 600),
      ],
      constraints: ['Volumen 7 – Codex Barbarorum governs all conversions', 'No overt coercion that would unite the barbarians'],
      rewardDinarii: 650,
      penaltyOpposition: 4,
    }),
  },
  {
    key: 'fanged_legio',
    when: (c) => c.pets.length >= 4,
    build: (c, t) => ({
      issuer: 'imperator',
      issuerName: IMPERATOR_ISSUER,
      designation: 'Magister Generis · Warden of the Fanged Legio',
      title: 'The Fanged Legio',
      postLocation: 'The Beast Laboratory · the genetic vats',
      brief: `${IMPERATOR_ISSUER}: “They call the Legio Superorganico a monstrosity. It is a tool. Breed them, mutate them, clone them, and muster one full monster into the Cadre — then, when the threat comes, we will not send men. We will send the Legio.”`,
      objectives: [
        obj('legio', 'Muster a legion-ready beast (bred or mutated)', 'beasts_ready_at_least', 1),
        obj('cadre', 'Field an Operative of the Cadre', 'operatives_at_least', 1),
      ],
      constraints: ['Never release the Legio without a written command', 'Feed it on enemies of the state, not citizens'],
      rewardDinarii: 800,
      penaltyOpposition: 6,
    }),
  },
  {
    key: 'replenished_fisc',
    when: () => true,
    build: (c, t) => ({
      issuer: 'markus',
      issuerName: MARKUS_ISSUER,
      designation: 'Quaestor Aerarii · Keeper of the Fisc',
      title: 'The Replenished Fisc',
      postLocation: 'The Basilica of Precedent · the treasury',
      brief: `${MARKUS_ISSUER}: “Every threat is ultimately a bill. The treasury holds ${c.dinarii} DA. Bring it above 1,200 before the deadline, keep the hostile powers from multiplying, and the Imperium may yet buy its own survival — which is the only honest currency.”`,
      objectives: [
        obj('treasury', 'Hold at least 1,200 DA in the treasury', 'dinarii_at_least', 1200),
        obj('hostiles', 'Hold at most 2 hostile nations', 'hostile_nations_at_most', 2),
      ],
      constraints: ['All levies must be recorded in the Codex', 'No debt beyond the Imperial Treasury'],
      rewardDinarii: 500,
      penaltyOpposition: 5,
    }),
  },
];

// ── Mission lifecycle ───────────────────────────────────────────────────────

const MISSION_STATUSES: readonly AssignedMission['status'][] = [
  'offered',
  'accepted',
  'completed',
  'failed',
  'declined',
];

/**
 * Save-compat guard: `assignedMission` is persisted as an opaque record, so an
 * older/corrupt save can carry a mission without objectives or a readable
 * deadline. Such a mission must be struck from the ledger, never crash the
 * cycle or pay a reward for zero objectives.
 */
function isReadableMission(mission: AssignedMission | null | undefined): mission is AssignedMission {
  if (!mission || typeof mission !== 'object') return false;
  if (!MISSION_STATUSES.includes(mission.status)) return false;
  if (!Number.isFinite(mission.deadlineCycle) || !Number.isFinite(mission.assignedCycle)) return false;
  if (!Array.isArray(mission.objectives) || mission.objectives.length === 0) return false;
  return mission.objectives.every(
    (o) => o && typeof o === 'object' && typeof o.kind === 'string' && Number.isFinite(o.target)
  );
}

export function buildImperialMission(campaign: CampaignState, forceKey?: string): AssignedMission {
  const threat = assessImperialThreat(campaign);
  const eligible = TEMPLATES.filter((t) => t.when(campaign));
  const pool = eligible.length > 0 ? eligible : [TEMPLATES[0]];
  const chosen = forceKey ? TEMPLATES.find((t) => t.key === forceKey) ?? pool[0] : pool[(campaign.cycle + campaign.nations.length) % pool.length];
  const built = chosen.build(campaign, threat);

  const severityBonus = threat.level === 'critical' ? 2 : threat.level === 'strained' ? 1 : 0;

  return {
    id: `mission_${chosen.key}_${campaign.cycle}`,
    issuer: built.issuer,
    issuerName: built.issuerName,
    designation: built.designation,
    title: built.title,
    postLocation: built.postLocation,
    threat,
    brief: built.brief,
    objectives: built.objectives.map((o) => ({ ...o, done: objectiveMet(campaign, o.kind, o.target) })),
    constraints: built.constraints,
    assignedCycle: campaign.cycle,
    deadlineCycle: campaign.cycle + 3 + severityBonus,
    rewardDinarii: built.rewardDinarii,
    penaltyOpposition: built.penaltyOpposition,
    // Without this the accepted mission's temporary office grant never existed,
    // leaving the Imperator's "leash" unable to authorize the very action it
    // assigns (e.g. planting the sleeper cell under Agens in Umbris).
    requiredAuthorityOffice: built.requiredAuthorityOffice,
    status: 'offered',
  };
}

/** Issue a new mission if the Imperium is under real threat and none is active. */
export function issueImperialMission(campaign: CampaignState): CampaignState {
  const active = campaign.assignedMission;
  if (active && (active.status === 'offered' || active.status === 'accepted')) return campaign;
  if (!campaign.vetting.completed) return campaign; // missions come after citizenship
  const threat = assessImperialThreat(campaign);
  if (threat.score < 28) return campaign; // the Imperium is secure — no leash needed
  return { ...campaign, assignedMission: buildImperialMission(campaign) };
}

export function acceptImperialMission(campaign: CampaignState): CampaignState {
  const m = campaign.assignedMission;
  if (!m || m.status !== 'offered') return campaign;
  const accepted: CampaignState = {
    ...campaign,
    assignedMission: { ...m, status: 'accepted' },
    markusBriefing: `“${m.issuerName} has your oath. ${m.designation} — you are now an agent of the Imperium.”`,
  };
  return grantMissionAuthority(accepted, { ...m, status: 'accepted' });
}

export function declineImperialMission(campaign: CampaignState): CampaignState {
  const m = campaign.assignedMission;
  if (!m || m.status !== 'offered') return campaign;
  return {
    ...campaign,
    oppositionPower: clamp((campaign.oppositionPower ?? 0) + m.penaltyOpposition, 0, 100),
    assignedMission: {
      ...m,
      status: 'declined',
      resolution: `You refused the ${m.issuerName}'s assignment. The Opposition grew by ${m.penaltyOpposition}%.`,
    },
    markusBriefing: `“The refusal is noted. The Imperium does not forget a closed door.”`,
  };
}

/** Refresh objective completion from the live campaign. */
export function refreshMissionObjectives(campaign: CampaignState): CampaignState {
  const m = campaign.assignedMission;
  if (!m || m.status !== 'accepted' || !isReadableMission(m)) return campaign;
  const objectives = m.objectives.map((o) => ({ ...o, done: objectiveMet(campaign, o.kind, o.target) }));
  return { ...campaign, assignedMission: { ...m, objectives } };
}

/** Mission progress as a 0..1 ratio. */
export function missionProgress(m: AssignedMission): { done: number; total: number; ratio: number } {
  const objectives = Array.isArray(m.objectives) ? m.objectives : [];
  const total = objectives.length;
  const done = objectives.filter((o) => o?.done).length;
  return { done, total, ratio: total === 0 ? 0 : done / total };
}

/**
 * Evaluate the active mission: complete when all objectives are met, fail when
 * the deadline passes.
 */
export function resolveImperialMission(campaign: CampaignState): CampaignState {
  const m = campaign.assignedMission;
  if (!m || m.status !== 'accepted') return campaign;
  if (!isReadableMission(m)) {
    // A mission too corrupt to evaluate is void — never a free payout.
    return clearExpiredAuthority({
      ...campaign,
      assignedMission: null,
      markusBriefing: '“That assignment is unreadable. It is struck from the ledger, and no coin is owed.”',
    });
  }

  const refreshed = refreshMissionObjectives(campaign);
  const current = refreshed.assignedMission!;
  const { done, total } = missionProgress(current);

  if (done === total) {
    return clearExpiredAuthority({
      ...refreshed,
      dinarii: refreshed.dinarii + current.rewardDinarii,
      dominance: clamp(refreshed.dominance + 3, 0, 100),
      assignedMission: {
        ...current,
        status: 'completed',
        resolution: `Mission complete. ${current.issuerName} pays ${current.rewardDinarii} DA and grants +3% Dominance.`,
      },
      markusBriefing: `“The assignment is discharged. ${current.designation} — the Imperium remembers service.”`,
    });
  }

  if (refreshed.cycle > current.deadlineCycle) {
    return clearExpiredAuthority({
      ...refreshed,
      oppositionPower: clamp((refreshed.oppositionPower ?? 0) + current.penaltyOpposition, 0, 100),
      assignedMission: {
        ...current,
        status: 'failed',
        resolution: `Deadline passed with ${done}/${total} objectives met. Opposition rose by ${current.penaltyOpposition}%.`,
      },
      markusBriefing: `“You were given a leash, not a pardon. The Opposition has taken the slack.”`,
    });
  }

  return refreshed;
}

/** Per-cycle hook: refresh/complete/fail an active mission, or issue a new one. */
export function stepImperialMissions(campaign: CampaignState): CampaignState {
  let state = campaign;
  if (state.assignedMission && !isReadableMission(state.assignedMission)) {
    state = clearExpiredAuthority({
      ...state,
      assignedMission: null,
      markusBriefing: '“That assignment is unreadable. It is struck from the ledger, and no coin is owed.”',
    });
  }
  const resolved = resolveImperialMission(state);
  const cleared = clearExpiredAuthority(resolved);
  if (cleared.assignedMission && (cleared.assignedMission.status === 'completed' || cleared.assignedMission.status === 'failed')) {
    return cleared;
  }
  if (!cleared.assignedMission || cleared.assignedMission.status === 'declined') {
    return issueImperialMission(cleared);
  }
  return cleared;
}

/** Clear a resolved mission once the player has read the outcome. */
export function acknowledgeMissionResult(campaign: CampaignState): CampaignState {
  const m = campaign.assignedMission;
  if (!m || !['completed', 'failed', 'declined'].includes(m.status)) return campaign;
  // The temporary office authority dies with the assignment that granted it.
  return clearExpiredAuthority({ ...campaign, assignedMission: null });
}
