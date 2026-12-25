/**
 * The Mercenary and the Gladiator — the willing professionals of blood and war.
 *
 * They take up the trade for pay and accumulate bloodlust and glory, but all
 * tactical fighting now resolves through CombatArena3D. The cycle advances only
 * their readiness; it never auto-resolves hidden bouts.
 */
import type {
  CampaignState,
  CombatOutcome,
  MadchenLegendRankId,
  MadchenLegendRecord,
  WarProfession,
  WarProfessional,
  WarTargetKind,
} from './types';
import { canUseStageGatedFeature } from './actionGating';

export const MERCENARY_PAY = 90;
export const GLADIATOR_PAY = 70;
export const WAR_BLOODLUST_IDLE_GAIN = 8;
/** A graduated Atlantis Mädchen commands the elite professional circuit rates. */
export const MADCHEN_CONTRACT_BONUS_DA = 30;
export const MADCHEN_CONTRACT_GLORY_BONUS = 5;

/* ------------------------------------------------------------------------- *
 * Wave 103 (E5) — the Mädchen legend ladder.
 *
 * The rank is DERIVED from her record — successful covert operations, contract
 * wins, successful assassinations — and gated on graduation: a girl still in
 * the camps is always a Knife. Graduation is no longer terminal; the Legend
 * rung is the ceiling. Each rung raises her contract pay multiplier and resists
 * a slice of the heat decay, and tier 2+ unlocks the "request anything" favour
 * (read by the arena request lane). `madchen.legend` is only a snapshot.
 * ------------------------------------------------------------------------- */

/** One rung of the legend ladder, lowest first. */
export interface MadchenLegendRankDef {
  id: MadchenLegendRankId;
  label: string;
  /** Arena byname a Legend carries (read via fighterProgression). */
  byname: string;
  /** 0-based rung index into MADCHEN_LEGEND_RANKS. */
  tier: number;
  /** Successful covert operations needed; 0 means the ops path is not offered here. */
  minOps: number;
  /** Contract wins needed; 0 means the wins path is not offered here. */
  minContractWins: number;
  /** Successful assassinations needed; 0 means the assassination path is not offered here. */
  minAssassinations: number;
  /** Multiplier on her contract pay at settlement. */
  payMultiplier: number;
  /** Fraction of the per-cycle heat decay this rung resists (0–1). */
  heatDecayResistance: number;
}

export const MADCHEN_LEGEND_RANKS: readonly MadchenLegendRankDef[] = [
  {
    id: 'knife',
    label: 'Knife',
    byname: 'the Knife',
    tier: 0,
    minOps: 0,
    minContractWins: 0,
    minAssassinations: 0,
    payMultiplier: 1,
    heatDecayResistance: 0,
  },
  {
    id: 'silent_knife',
    label: 'Silent Knife',
    byname: 'the Silent Knife',
    tier: 1,
    minOps: 5,
    minContractWins: 5,
    minAssassinations: 0,
    payMultiplier: 1.1,
    heatDecayResistance: 0.1,
  },
  {
    id: 'night_regulator',
    label: 'Night Regulator',
    byname: 'the Night Regulator',
    tier: 2,
    minOps: 15,
    minContractWins: 0,
    minAssassinations: 3,
    payMultiplier: 1.25,
    heatDecayResistance: 0.25,
  },
  {
    id: 'legend',
    label: 'Legend',
    byname: 'the Legend',
    tier: 3,
    minOps: 30,
    minContractWins: 0,
    minAssassinations: 8,
    payMultiplier: 1.5,
    heatDecayResistance: 0.4,
  },
];

/** Rung at which a Mädchen may "request anything" of the arena (tier 2, Night Regulator). */
export const MADCHEN_LEGEND_REQUEST_ANYTHING_TIER = 2;

/** What the ladder counts: successful ops, contract wins, successful assassinations. */
export interface MadchenLegendProgress {
  operations: number;
  contractWins: number;
  assassinations: number;
}

/**
 * Count the deeds the legend ladder reads. Only successful operations count
 * (any kind); assassinations are the successful `assassination` kind. Contract
 * wins are the sum of `wins` on her heir contracts; garbage is treated as zero.
 */
export function madchenLegendProgress(campaign: CampaignState, heirId: string): MadchenLegendProgress {
  const heir = campaign.dynasty.heirs.find((h) => h.id === heirId);
  const ops = Array.isArray(heir?.madchen?.operations) ? heir!.madchen!.operations! : [];
  let operations = 0;
  let assassinations = 0;
  for (const op of ops) {
    if (!op || op.success !== true) continue;
    operations += 1;
    if (op.kind === 'assassination') assassinations += 1;
  }
  let contractWins = 0;
  for (const p of campaign.warProfessionals ?? []) {
    if (p.targetKind !== 'heir' || p.targetId !== heirId) continue;
    contractWins += Number.isFinite(p.wins) ? Math.max(0, Math.floor(p.wins)) : 0;
  }
  return { operations, contractWins, assassinations };
}

/** Tolerant reader for a persisted snapshot; unknown or missing data reads as the Knife rung. */
export function normalizeMadchenLegend(value: unknown): MadchenLegendRecord {
  const raw = (value && typeof value === 'object' ? value : {}) as Partial<MadchenLegendRecord>;
  const rank = MADCHEN_LEGEND_RANKS.find((r) => r.id === raw.rank) ?? MADCHEN_LEGEND_RANKS[0];
  const updated = typeof raw.updatedCycle === 'number' && Number.isFinite(raw.updatedCycle) ? raw.updatedCycle : undefined;
  return updated === undefined
    ? { rank: rank.id, tier: rank.tier }
    : { rank: rank.id, tier: rank.tier, updatedCycle: updated };
}

/**
 * Derive a Mädchen's legend rung. Non-enrolled, ungraduated or unknown heirs are
 * always the base Knife; a graduate holds the HIGHEST rung any threshold
 * qualifies for (ops OR contract wins OR assassinations).
 */
export function madchenLegendRank(campaign: CampaignState, heirId: string): MadchenLegendRankDef {
  const heir = campaign.dynasty.heirs.find((h) => h.id === heirId);
  if (!heir?.madchen?.enrolled || !heir.madchen.graduated) return MADCHEN_LEGEND_RANKS[0];
  const { operations, contractWins, assassinations } = madchenLegendProgress(campaign, heirId);
  let best = MADCHEN_LEGEND_RANKS[0];
  for (const rank of MADCHEN_LEGEND_RANKS) {
    if (rank.tier === 0) continue;
    const qualifies =
      (rank.minOps > 0 && operations >= rank.minOps) ||
      (rank.minContractWins > 0 && contractWins >= rank.minContractWins) ||
      (rank.minAssassinations > 0 && assassinations >= rank.minAssassinations);
    if (qualifies && rank.tier > best.tier) best = rank;
  }
  return best;
}

/** 0–3 rung index of her derived legend rank. */
export function madchenLegendTier(campaign: CampaignState, heirId: string): number {
  return madchenLegendRank(campaign, heirId).tier;
}

/** 1.0 / 1.1 / 1.25 / 1.5 contract-pay multiplier of her derived legend rank. */
export function madchenLegendPayMultiplier(campaign: CampaignState, heirId: string): number {
  return madchenLegendRank(campaign, heirId).payMultiplier;
}

/** Tier 2 (Night Regulator) and above may "request anything" of the arena. */
export function madchenLegendUnlocksRequestAnything(campaign: CampaignState, heirId: string): boolean {
  return madchenLegendTier(campaign, heirId) >= MADCHEN_LEGEND_REQUEST_ANYTHING_TIER;
}

/** Fraction of the base per-cycle heat decay her legend rank resists (0–0.4). */
export function madchenLegendHeatDecayResistance(campaign: CampaignState, heirId: string): number {
  return madchenLegendRank(campaign, heirId).heatDecayResistance;
}

/** Effective per-cycle heat decay after her legend rank's resistance (rounded to whole heat). */
export function madchenLegendHeatDecay(campaign: CampaignState, heirId: string, baseDecay: number): number {
  const base = Number.isFinite(baseDecay) ? Math.max(0, baseDecay) : 0;
  return Math.round(base * (1 - madchenLegendHeatDecayResistance(campaign, heirId)));
}

/** The snapshot persisted on `heir.madchen.legend` at settlement time. */
export function madchenLegendSnapshot(campaign: CampaignState, heirId: string, cycle: number): MadchenLegendRecord {
  const rank = madchenLegendRank(campaign, heirId);
  return { rank: rank.id, tier: rank.tier, updatedCycle: cycle };
}

export function warProfessionals(campaign: CampaignState): WarProfessional[] {
  return campaign.warProfessionals ?? [];
}

function targetKey(campaign: CampaignState, kind: WarTargetKind, id?: string): string {
  if (kind === 'player') return 'player';
  if (kind === 'spouse') return campaign.dynasty.spouseAgentId ?? '';
  return id ?? '';
}

function targetName(campaign: CampaignState, kind: WarTargetKind, id: string): string {
  if (kind === 'player') return campaign.profile.name;
  if (kind === 'spouse') return campaign.dynasty.spouseName ?? 'Your consort';
  return campaign.dynasty.heirs.find((h) => h.id === id)?.name ?? 'An heir';
}

/** Whether the person behind a contract is still in the realm's roster. */
function professionalTargetExists(campaign: CampaignState, prof: WarProfessional): boolean {
  if (prof.targetKind === 'player') return true;
  if (prof.targetKind === 'heir') {
    return campaign.dynasty.heirs.some((h) => h.id === prof.targetId);
  }
  return campaign.autonomousAgents.some((a) => a.id === prof.targetId);
}

/**
 * Whether a professional actually entered the arena for this engagement — the
 * same deployment rule the combat engine uses. The sovereign fights every
 * non-spectator contract; a consort/heir only counts if they still exist in the
 * roster. Spectator retinue engagements keep the sovereign in the stands, and
 * a cinematic spectacle bout deploys no contract retinue at all.
 */
function deployedForContract(
  campaign: CampaignState,
  outcome: CombatOutcome,
  prof: WarProfessional
): boolean {
  if (prof.status !== 'active') return false;
  if (outcome.spectatorBout) return false;
  if (prof.targetKind === 'player') return outcome.spectator !== true;
  return professionalTargetExists(campaign, prof);
}

/**
 * Take up (or switch) the trade — no discrimination, only the target. The player
 * may assume it; a consort or heir may be sent to it.
 */
export function takeUpWarProfession(
  campaign: CampaignState,
  profession: WarProfession,
  targetKind: WarTargetKind,
  targetId?: string
): { state: CampaignState; ok: boolean; message: string } {
  const gate = canUseStageGatedFeature(campaign, 'polity_arena');
  if (!gate.allowed) return { state: campaign, ok: false, message: gate.reason };
  const id = targetKey(campaign, targetKind, targetId);
  // A legacy save may carry a spouse name without an agent id; without the id
  // the fighter can never deploy, so refuse rather than mint a dead contract.
  if (targetKind === 'spouse' && (!campaign.dynasty.spouseName || !campaign.dynasty.spouseAgentId)) {
    return { state: campaign, ok: false, message: 'You have no consort to send to the sand.' };
  }
  if (targetKind === 'heir' && !campaign.dynasty.heirs.some((h) => h.id === id)) {
    return { state: campaign, ok: false, message: 'No such heir to send to the sand.' };
  }
  const name = targetName(campaign, targetKind, id);
  const existing = (campaign.warProfessionals ?? []).find((p) => p.targetKind === targetKind && p.targetId === id);
  if (existing && existing.status === 'dead') {
    return { state: campaign, ok: false, message: `${name} is already dead.` };
  }
  const payPerFight = profession === 'mercenary' ? MERCENARY_PAY : GLADIATOR_PAY;

  const list = existing
    ? (campaign.warProfessionals ?? []).map((p) =>
        p.targetKind === targetKind && p.targetId === id ? { ...p, profession, payPerFight } : p
      )
    : [
        ...(campaign.warProfessionals ?? []),
        {
          id: `war_${targetKind}_${id}`,
          name,
          profession,
          targetKind,
          targetId: id,
          fights: 0,
          wins: 0,
          injuries: 0,
          glory: 0,
          bloodlust: 25, // they already lust for it
          payPerFight,
          status: 'active' as const,
        } satisfies WarProfessional,
      ];

  return {
    state: {
      ...campaign,
      warProfessionals: list,
      markusBriefing: `${name} takes up the ${profession}'s trade — ${payPerFight} DA a fight, and a blade that hungers. Atlantis does not discriminate; it only pays.`,
    },
    ok: true,
    message: `${name} is now a ${profession}.`,
  };
}

/**
 * Settle enlistment contracts after a real 3D AP battle. Only fighters who were
 * actually deployed are credited; the cycle itself never resolves a bout.
 */
export function settleWarProfessionContracts(
  campaign: CampaignState,
  outcome: CombatOutcome
): CampaignState {
  if (!['gladiator_games', 'siege', 'assassination'].includes(outcome.missionType)) return campaign;
  const list = campaign.warProfessionals ?? [];
  // Credit only the fighters who actually deployed into this encounter — never
  // an idle professional, a sovereign watching from the stands, or a bout that
  // did not field the contract retinue.
  const deployed = list.filter((p) => deployedForContract(campaign, outcome, p));
  if (deployed.length === 0) return campaign;

  let purse = 0;
  const names: string[] = [];
  const next = list.map((p) => {
    if (!deployed.some((d) => d.id === p.id)) return p;
    const pay = Number.isFinite(p.payPerFight) ? Math.max(0, p.payPerFight) : 0;
    const fights = Number.isFinite(p.fights) ? p.fights : 0;
    const wins = Number.isFinite(p.wins) ? p.wins : 0;
    const injuries = Number.isFinite(p.injuries) ? p.injuries : 0;
    const glory = Number.isFinite(p.glory) ? p.glory : 0;
    const bloodlust = Number.isFinite(p.bloodlust) ? Math.max(0, p.bloodlust) : 0;
    // A graduated Atlantis Mädchen is an elite professional blade: the
    // documented +30 DA / +5 Glory circuit bonus, on top of her contract pay.
    const graduate =
      p.targetKind === 'heir'
        ? campaign.dynasty.heirs.find((h) => h.id === p.targetId)
        : undefined;
    const eliteMadchen = Boolean(graduate?.madchen?.enrolled && graduate?.madchen?.graduated);
    // Wave 103 (E5): the rank she already holds on entering this settlement
    // sets her pay multiplier on top of the elite circuit bonus.
    const basePay = pay + (eliteMadchen ? MADCHEN_CONTRACT_BONUS_DA : 0);
    const contractPay = eliteMadchen
      ? Math.round(basePay * madchenLegendRank(campaign, p.targetId).payMultiplier)
      : basePay;
    purse += contractPay;
    names.push(p.name);
    return {
      ...p,
      fights: fights + 1,
      wins: wins + (outcome.victory ? 1 : 0),
      injuries: injuries + (outcome.victory ? 0 : 1),
      glory: glory + (outcome.victory ? 3 : 1) + (eliteMadchen ? MADCHEN_CONTRACT_GLORY_BONUS : 0),
      bloodlust: Math.max(0, bloodlust - (outcome.victory ? 45 : 25)),
    };
  });

  const settled: CampaignState = {
    ...campaign,
    warProfessionals: next,
    dinarii: (Number.isFinite(campaign.dinarii) ? campaign.dinarii : 0) + purse,
    markusBriefing: `${outcome.victory ? 'Victory' : 'Defeat'} on the sand. ${names.join(', ')} settled a contract (+${purse} DA).`,
  };

  // Wave 103 (E5) — refresh the derived legend snapshot on every Mädchen who
  // deployed, so the persisted ladder rung matches her newly banked record.
  const deployedHeirIds = new Set(deployed.filter((p) => p.targetKind === 'heir').map((p) => p.targetId));
  let legendChanged = false;
  const heirs = settled.dynasty.heirs.map((h) => {
    if (!deployedHeirIds.has(h.id) || !h.madchen?.enrolled || !h.madchen.graduated) return h;
    legendChanged = true;
    return { ...h, madchen: { ...h.madchen, legend: madchenLegendSnapshot(settled, h.id, campaign.cycle) } };
  });
  return legendChanged ? { ...settled, dynasty: { ...settled.dynasty, heirs } } : settled;
}

/**
 * Each cycle, idle professionals grow hungrier. At full bloodlust they are
 * ready for a player-committed 3D AP contract; the cycle never auto-resolves.
 */
export function stepWarProfessions(campaign: CampaignState): CampaignState {
  const list = campaign.warProfessionals ?? [];
  if (list.length === 0) return campaign;
  let changed = false;
  const next = list.map((prof) => {
    if (prof.status !== 'active') return prof;
    // A consort or heir who has died, been exiled or been cast to the beasts
    // can no longer answer a contract — close the ledger instead of accruing
    // readiness for a fighter who no longer exists.
    if (!professionalTargetExists(campaign, prof)) {
      changed = true;
      return { ...prof, status: 'dead' as const };
    }
    const current = Number.isFinite(prof.bloodlust) ? Math.max(0, prof.bloodlust) : 0;
    const bloodlust = Math.min(100, current + WAR_BLOODLUST_IDLE_GAIN);
    if (bloodlust === current) return prof;
    changed = true;
    return { ...prof, bloodlust };
  });
  const ready = next.filter((p) => p.status === 'active' && p.bloodlust >= 100);
  if (!changed && ready.length === 0) return campaign;
  return {
    ...campaign,
    warProfessionals: next,
    ...(ready.length > 0
      ? {
          markusBriefing: `${ready.map((p) => p.name).join(', ')} ${
            ready.length === 1 ? 'is' : 'are'
          } at full bloodlust and ready for a 3D AP contract. No bout was auto-resolved.`,
        }
      : {}),
  };
}
