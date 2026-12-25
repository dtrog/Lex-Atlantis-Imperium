/**
 * Spectacle interventions — the sovereign's own hand on the sand.
 *
 * While a cinematic spectacle bout (a ridicule card or a "send your own to the
 * sand" fight) auto-resolves turn by turn, the player may still meddle exactly
 * as the Amphitheatrum lore describes: dose their fighter with alcohol or a
 * vice substance (Soma / Nectar / Dust), or sabotage the opponent with
 * chemicals, drink, or a comfort-district distraction.
 *
 * These functions are pure over `(campaign, combat)`: they check the cost and
 * supply, apply the household/treasury consequences, and mutate the combat unit
 * (and its battle log) so the effect is visible on the sand.
 */
import type {
  CampaignState,
  CombatLogEntry,
  CombatState,
  CombatUnit,
  MadchenFamilicideRecord,
  PolityChronicleEntry,
  SpectatorBout,
  SpectacleInterventionEntry,
  SpectacleInterventionKind,
  SpectacleVerdict,
} from './types';
import { consumeSentient, hashString } from './beastLabEngine';
import { getImperatorMood } from './imperatorTemperament';
import { recordRemains } from './undertakerEngine';
import { ARENA_SHOW_TEAM_BUFF_MS } from './arenaShow';
import { assignHumiliationProps, humiliationProp } from './arenaHumiliation';
import { doseDependence, initialViceState } from './viceEngine';
import { recordArenaTrialVerdict } from './arenaTrial';
import { recordDeed } from './deedsEngine';
import { deriveCrowd } from './crowdMoodEngine';
import { verdictActa } from './actaDiurna';
import { voidEmptyCupOnDose } from './asceticEngine';
import { VERDICT_HISTORY_CAP, normalizeVerdictHistory, verdictPayout } from './verdictMemory';
import { canAccessStageFeature } from './progressionGuide';
import { canUseOffice } from './access';
import { canonicalRoleGender, createCombatEncounter } from './combatEngine';
import {
  MADCHEN_FAMILICIDE_ETHICS,
  MADCHEN_FAMILICIDE_FEAR,
  MADCHEN_FAMILICIDE_HEAT,
  MADCHEN_FAMILICIDE_NOTORIETY,
  MADCHEN_FAMILICIDE_SUSPICION,
  MADCHEN_MAX_HEAT,
  madchenFamilicideReadiness,
  madchenHeat,
  withFamilicideActa,
} from './madchenOperations';
import { MADCHEN_NOTORIETY_MAX, madchenNotoriety } from './madchenHell';
import { recordMadchenBloodRiteBout } from './madchenBloodRites';
import { resolveFamilyExecutionTarget } from './familyRelationships';
// t40: the rip verb must agree with the arena's own slave-body mapping, so it
// reads the same deterministic picker the 3D actors use (no engine cycle —
// livingCast only imports game types and arenaGear).
import { ancillaModelForSlaveUnit, HIGH_RES_RAG_MESH_PREFIX, type HighResModelId } from '../components/world3d/livingCast';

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

export type SpectacleSubstance = 'alcohol' | 'soma' | 'nectar' | 'dust';
export type SpectacleSabotageMethod = 'chemical' | 'alcohol' | 'comfort';
export type SpectacleBeast = 'wolf' | 'lion' | 'chimera' | 'bear' | 'hyena';

/** The vivarium's full roster, in the order shown on the show controls. */
export const SPECTACLE_BEASTS: readonly SpectacleBeast[] = ['wolf', 'lion', 'chimera', 'bear', 'hyena'];
export type SpectacleMobKind = 'laurels' | 'chant';

/** Wave 102 (A4) — the single vice gate for arena dosing. */
export const ARENA_DOSE_GATE_MESSAGE =
  'Arena dosing opens only at the Hegemon stage or to the Chemist office.';

/**
 * The sand answers to the same household law as the Vice & Labs panel:
 * vice_economy unlocks at Hegemon, or the Chemist office may dose by fiat.
 * Vetting trials, Citizens, Magistrates and Domus households are refused.
 */
export function canDoseHere(campaign: CampaignState): boolean {
  return canAccessStageFeature(campaign, 'vice_economy') || canUseOffice(campaign, 'chemist');
}

export interface SpectacleInterventionResult {
  campaign: CampaignState;
  combat: CombatState;
  ok: boolean;
  message: string;
}

interface DoseEffect {
  attack: number;
  maxHp: number;
  ethics: number;
  addiction: number;
}

export function doseCombatEffect(substance: SpectacleSubstance): DoseEffect {
  if (substance === 'alcohol') return { attack: 1, maxHp: -2, ethics: -1, addiction: 0 };
  if (substance === 'soma') return { attack: 3, maxHp: 4, ethics: -3, addiction: 10 };
  if (substance === 'nectar') return { attack: 2, maxHp: 2, ethics: -2, addiction: 8 };
  return { attack: 5, maxHp: -6, ethics: -4, addiction: 14 };
}

/**
 * Wave 94 (W2-CHEM-ARENA-TOLERANCE-91) — the per-bout dose ladder.
 * A fighter may take at most `SPECTACLE_DOSE_CAP` doses of one substance in a
 * bout. Each repeat rung raises the overdose risk and halves the positive stat
 * gain again (1 → 0.5 → 0.25), while the habit charge and the ethics/HP
 * penalties stay at full strength. Counts live on the arena show runtime.
 */
export const SPECTACLE_DOSE_CAP = 3;
export const SPECTACLE_DOSE_RISK_PER_PRIOR_DOSE = 8;
export const SPECTACLE_DOSE_SEED_STEP = 41;
export const SPECTACLE_DOSE_GAIN_MULTIPLIERS = [1, 0.5, 0.25] as const;

function overdoseRisk(substance: SpectacleSubstance): number {
  return substance === 'dust' ? 30 : substance === 'soma' ? 18 : substance === 'nectar' ? 12 : 6;
}

function fighterAddiction(campaign: CampaignState, kind: string, id: string): number {
  // The player's own Mädchen is an heir like any other child on the sand.
  if (kind === 'child' || kind === 'madchen') {
    return campaign.dynasty.heirs.find((h) => h.id === id)?.drugAddiction ?? 0;
  }
  if (kind === 'spouse') return campaign.spouseState?.drugAddiction ?? 0;
  if (kind === 'slave') return campaign.slaves.find((s) => s.id === id)?.drugAddiction ?? 0;
  // Wave 88 — the synthetic house fighter is the sovereign: the habit the
  // house-show dose writes is the habit that decides the next overdose roll.
  if (kind === 'player') {
    const habit = campaign.viceState?.playerAddiction;
    return typeof habit === 'number' && Number.isFinite(habit) ? habit : 0;
  }
  return 0; // beasts do not develop substance dependence
}

function spectacleDoseKey(fighterId: string, substance: SpectacleSubstance): string {
  return `${fighterId}::${substance}`;
}

/**
 * Doses of `substance` already given to `fighterId` this bout. Pure; absent
 * count maps (legacy states, other substances, other fighters) read as 0.
 */
export function spectacleDoseCount(
  combat: CombatState,
  fighterId: string,
  substance: SpectacleSubstance
): number {
  const raw = combat?.arenaShow?.spectacleDoseCounts?.[spectacleDoseKey(fighterId, substance)];
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return 0;
  return clamp(Math.floor(raw), 0, SPECTACLE_DOSE_CAP);
}

export interface SpectacleDoseRoll {
  seed: number;
  /** 0..1 roll the overdose check compares against the risk percentage. */
  roll: number;
  /** Risk percentage: base + habit + 8 per earlier dose of the same substance. */
  risk: number;
  overdosed: boolean;
}

/**
 * Pure per-dose roll. The seed carries the number of earlier doses of the same
 * compound this bout, so a second same-turn click takes the next rung of the
 * ladder instead of replaying the first roll. The dose cap is enforced by
 * `spectacleDose`, not here.
 */
export function spectacleDoseRoll(
  campaign: CampaignState,
  combat: CombatState,
  fighter: { kind: string; id: string },
  substance: SpectacleSubstance,
  priorDoses: number = spectacleDoseCount(combat, fighter.id, substance)
): SpectacleDoseRoll {
  const doses = Math.max(0, Math.floor(Number.isFinite(priorDoses) ? priorDoses : 0));
  const risk =
    overdoseRisk(substance) +
    fighterAddiction(campaign, fighter.kind, fighter.id) * 0.1 +
    doses * SPECTACLE_DOSE_RISK_PER_PRIOR_DOSE;
  // Hash the full fighter id: two ids of equal length must not share a roll.
  const seed =
    campaign.cycle * 733 +
    hashString(fighter.id) * 31 +
    hashString(substance) * 7 +
    combat.turn * 17 +
    doses * SPECTACLE_DOSE_SEED_STEP;
  const roll = roll01(seed);
  return { seed, roll, risk, overdosed: roll * 100 < risk };
}

function mutateCombatUnit(
  state: CombatState,
  unitId: string,
  deltas: { attack: number; maxHp: number; hp: number },
  text: string,
  tone: CombatLogEntry['tone']
): CombatState {
  const units: CombatUnit[] = state.units.map((u) => {
    if (u.id !== unitId) return u;
    const maxHp = Math.max(1, u.maxHp + deltas.maxHp);
    const attack = clamp(u.attack + deltas.attack, 0, 99);
    const hp = clamp(u.hp + deltas.hp, 0, maxHp);
    return { ...u, attack, maxHp, hp };
  });
  const entry: CombatLogEntry = {
    id: `log_spectacle_${state.turn}_${state.logs.length}`,
    turn: state.turn,
    text,
    tone,
  };
  return { ...state, units, logs: [entry, ...state.logs].slice(0, 14) };
}

/** Dose your own spectacle fighter with alcohol or a vice substance. */
export function spectacleDose(
  campaign: CampaignState,
  combat: CombatState,
  substance: SpectacleSubstance
): SpectacleInterventionResult {
  if (!canDoseHere(campaign)) {
    return { campaign, combat, ok: false, message: ARENA_DOSE_GATE_MESSAGE };
  }
  const bout = combat.spectatorBout;
  if (!bout && !combat.arenaShow) {
    return { campaign, combat, ok: false, message: 'No spectacle fight in progress.' };
  }
  if (combat.phase === 'victory' || combat.phase === 'defeat') {
    return { campaign, combat, ok: false, message: 'The sand has already settled.' };
  }
  // House cards have no spectatorBout: the dose goes to the first living house
  // fighter, preferring the sovereign. Fighter identity is synthetic and does
  // not touch any household ledger.
  let fighter: {
    kind: SpectatorBout['fighter']['kind'] | 'player';
    id: string;
    name: string;
    heirId?: string;
  };
  let unit: CombatUnit | undefined;
  if (bout) {
    fighter = bout.fighter;
    unit = combat.units.find((u) => u.faction === 'player');
  } else {
    const players = combat.units.filter((u) => u.faction === 'player' && u.hp > 0);
    unit = players.find((u) => u.id === 'hero') ?? players[0];
    fighter = { kind: 'player', id: unit?.id ?? '', name: unit?.name ?? 'Your fighter' };
  }
  const fighterId = fighter.kind === 'madchen' ? (fighter.heirId ?? fighter.id) : fighter.id;
  if (!unit) return { campaign, combat, ok: false, message: 'Your fighter is not on the sand.' };
  const priorDoses = spectacleDoseCount(combat, fighterId, substance);
  if (priorDoses >= SPECTACLE_DOSE_CAP) {
    return {
      campaign,
      combat,
      ok: false,
      message: `${fighter.name} has reached the ${substance} dose cap (${SPECTACLE_DOSE_CAP}/${SPECTACLE_DOSE_CAP} this bout) — the medics will not permit another.`,
    };
  }

  // Pay the cost: tavern stock for alcohol, vice supply for the compounds.
  let next = campaign;
  if (substance === 'alcohol') {
    const cost = 25;
    if (next.dinarii < cost) return { campaign, combat, ok: false, message: 'Not enough DA for a round.' };
    if (!next.tavernState || (next.tavernState.stock ?? 0) < 1) {
      return { campaign, combat, ok: false, message: 'The tavern is dry.' };
    }
    next = {
      ...next,
      dinarii: next.dinarii - cost,
      tavernState: { ...next.tavernState, stock: Math.max(0, next.tavernState.stock - 1) },
    };
  } else {
    const stock = next.viceState?.substances?.[substance]?.stock ?? 0;
    if (stock < 1) {
      return { campaign, combat, ok: false, message: `No ${substance} in the vice supply. Build a lab or buy stock.` };
    }
    next = {
      ...next,
      viceState: {
        ...(next.viceState ?? {}),
        substances: {
          ...(next.viceState?.substances ?? {}),
          [substance]: { ...next.viceState?.substances?.[substance], stock: stock - 1 },
        },
      } as CampaignState['viceState'],
    };
  }

  const baseEffect = doseCombatEffect(substance);
  const { overdosed } = spectacleDoseRoll(
    campaign,
    combat,
    { kind: fighter.kind, id: fighterId },
    substance,
    priorDoses
  );
  // Tolerance ladder: dose 1 is the full rung, dose 2 half, dose 3 a quarter.
  // Only positive gains shrink; penalties and the overdose hit stay full.
  const gainMultiplier =
    SPECTACLE_DOSE_GAIN_MULTIPLIERS[priorDoses] ??
    SPECTACLE_DOSE_GAIN_MULTIPLIERS[SPECTACLE_DOSE_GAIN_MULTIPLIERS.length - 1];
  const scaledGain = (value: number) => (value > 0 ? Math.round(value * gainMultiplier) : value);
  const attackDelta = overdosed ? -6 : scaledGain(baseEffect.attack);
  const hpDelta = overdosed ? -12 : scaledGain(baseEffect.maxHp);
  const maxHpDelta = overdosed ? 0 : scaledGain(baseEffect.maxHp);

  // The dose is not a free lunch: addiction accrues on the household entity.
  if (fighter.kind === 'spouse' && next.spouseState) {
    next = {
      ...next,
      spouseState: {
        ...next.spouseState,
        alcoholism: substance === 'alcohol' ? clamp((next.spouseState.alcoholism ?? 0) + 8, 0, 100) : next.spouseState.alcoholism,
        drugAddiction: substance !== 'alcohol' ? clamp((next.spouseState.drugAddiction ?? 0) + baseEffect.addiction, 0, 100) : next.spouseState.drugAddiction,
      },
    };
  } else if (fighter.kind === 'child' || fighter.kind === 'madchen') {
    next = {
      ...next,
      dynasty: {
        ...next.dynasty,
        heirs: next.dynasty.heirs.map((h) =>
          h.id === fighterId
            ? {
                ...h,
                drugAddiction: substance !== 'alcohol' ? clamp((h.drugAddiction ?? 0) + baseEffect.addiction, 0, 100) : h.drugAddiction,
                alcoholism: substance === 'alcohol' ? clamp((h.alcoholism ?? 0) + 8, 0, 100) : h.alcoholism,
              }
            : h
        ),
      },
    };
  } else if (fighter.kind === 'slave') {
    next = {
      ...next,
      slaves: next.slaves.map((s) =>
        s.id === fighter.id
          ? {
              ...s,
              drugAddiction: substance !== 'alcohol' ? clamp((s.drugAddiction ?? 0) + baseEffect.addiction, 0, 100) : s.drugAddiction,
              health: clamp(s.health - 2, 0, 100),
            }
          : s
      ),
    };
  } else if (fighter.kind === 'player') {
    // Wave 88 — a house-show dose is charged to the sovereign's own ledger,
    // not left free because the synthetic fighter has no household entity.
    const vice = next.viceState ?? initialViceState(next);
    next = {
      ...next,
      viceState: {
        ...vice,
        playerAddiction: doseDependence(vice.playerAddiction, baseEffect.addiction),
        playerWithdrawal: substance === 'alcohol' ? (vice.playerWithdrawal ?? 0) : 0,
        // Wave 89 (W2-PK-01) — a drug dose taken on the sand this cycle is
        // still a dose: the Ascetic's Empty Cup vow sees it.
        ...(substance !== 'alcohol' ? { lastPlayerDoseCycle: next.cycle } : {}),
      },
    };
  }

  next = { ...next, ethicalScore: clamp(next.ethicalScore + baseEffect.ethics, -100, 100) };

  // W2-CHEM-EMPTY-CUP-98 — a drug dose taken on the sand after the Empty Cup
  // voids this cycle's vow exactly as a Domus dose does. Alcohol is not a dose
  // for the ledger, and non-player fighters never touch the sovereign's vow.
  let emptyCupVoidMessage = '';
  if (fighter.kind === 'player' && substance !== 'alcohol') {
    const voided = voidEmptyCupOnDose(next);
    if (voided.voided) {
      next = voided.state;
      emptyCupVoidMessage = voided.message;
    }
  }

  const outcomeText = overdosed
    ? `${fighter.name} takes a hot dose and collapses, frothing on the sand.`
    : `${fighter.name} is dosed with ${substance}. The crowd smells the fix.`;
  const doseText = emptyCupVoidMessage ? `${outcomeText} ${emptyCupVoidMessage}` : outcomeText;

  const nextCombat = mutateCombatUnit(
    combat,
    unit.id,
    { attack: attackDelta, maxHp: maxHpDelta, hp: hpDelta },
    doseText,
    overdosed ? 'warning' : 'combo'
  );
  // A lethal hot dose ends the card immediately — the sand has settled even if
  // the enemy phase has not run yet. A live arenaShow instead settles on its
  // next engine tick (the show finishes, refunds open tickets, and logs it).
  const dosedUnit = nextCombat.units.find((u) => u.id === unit.id);
  let settledCombat: CombatState =
    dosedUnit && dosedUnit.hp <= 0 && !combat.arenaShow
      ? { ...nextCombat, phase: 'defeat' }
      : nextCombat;
  // Wave 94 — record the accepted dose on the show runtime so the ladder and
  // the cap hold across same-turn clicks and a reload of the live show. Legacy
  // combats without an arenaShow runtime have nowhere to keep the count and
  // read as zero doses.
  if (settledCombat.arenaShow) {
    const show = settledCombat.arenaShow;
    settledCombat = {
      ...settledCombat,
      arenaShow: {
        ...show,
        spectacleDoseCounts: {
          ...(show.spectacleDoseCounts ?? {}),
          [spectacleDoseKey(fighterId, substance)]: priorDoses + 1,
        },
      },
    };
  }

  return { campaign: next, combat: settledCombat, ok: true, message: doseText };
}

/**
 * Every living slave_* combat unit on the sand wearing one of the seven t84
 * slave GLBs — the Humiliations clothes-rip targets. Each GLB carries two
 * skinned meshes (BODY_<id> + RAG_<id> on one skin); the rip hides the RAG
 * mesh on the live clone. Mirrors the arena's own mapping (slave_ prefix +
 * non-male gender -> `ancillaModelForSlaveUnit`).
 */
export interface SpectacleRipWearer {
  unitId: string;
  modelId: HighResModelId;
  /** Node name of the removable gown mesh inside the merged slave GLB. */
  ragMesh: string;
  name: string;
}

export function spectacleRipWearers(combat: CombatState): SpectacleRipWearer[] {
  const wearers: SpectacleRipWearer[] = [];
  for (const unit of combat.units) {
    if (!(unit.hp > 0) || !unit.id.startsWith('slave_')) continue;
    if (canonicalRoleGender(unit.roleTag, unit.gender) === 'male') continue;
    const modelId = ancillaModelForSlaveUnit(unit.id);
    wearers.push({ unitId: unit.id, modelId, ragMesh: HIGH_RES_RAG_MESH_PREFIX + '_' + modelId, name: unit.name });
  }
  return wearers;
}

/**
 * The slave_* combat unit currently wearing the Mercuria body on the sand —
 * kept for the t40 callers that only know her. Returns the first living
 * match, or null when no Mercuria fights this bout.
 */
export function spectacleMercuriaWearerId(combat: CombatState): string | null {
  return spectacleRipWearers(combat).find((wearer) => wearer.modelId === 'mercuria')?.unitId ?? null;
}

/**
 * Humiliations clothes-rip (t40 Mercuria, t43 Jovia, t84 merged slave GLBs):
 * the mob tears the gown away and she finishes the bout bare. A free,
 * once-per-unit verb — the crowd lifts and the sand keeps the state:
 * `spectacleRippedUnitIds` drives the idempotence guard here and tells the
 * arena to hide the RAG_<id> mesh on the live clone (no model swap). No stat
 * change: the humiliation is the effect.
 *
 * `unitId` names the wearer to strip (the `arena-overlay-rip-<unitId>`
 * button). When omitted the first rippable wearer is taken, which is the
 * original t40 Mercuria call path.
 */
export function spectacleRipClothes(
  campaign: CampaignState,
  combat: CombatState,
  unitId?: string,
): SpectacleInterventionResult {
  const bout = combat.spectatorBout;
  if (!bout && !combat.arenaShow) {
    return { campaign, combat, ok: false, message: 'No spectacle fight in progress.' };
  }
  if (combat.phase === 'victory' || combat.phase === 'defeat') {
    return { campaign, combat, ok: false, message: 'The sand has already settled.' };
  }
  const wearers = spectacleRipWearers(combat);
  const wearer = unitId ? wearers.find((candidate) => candidate.unitId === unitId) : wearers[0];
  if (!wearer) {
    return {
      campaign,
      combat,
      ok: false,
      message: unitId ? 'That slave is not wearing a tearable gown on the sand.' : 'Mercuria is not on the sand.',
    };
  }
  const already = combat.spectacleRippedUnitIds ?? [];
  if (already.includes(wearer.unitId)) {
    return { campaign, combat, ok: false, message: `${wearer.name} already fights bare — there is nothing left to tear.` };
  }
  const text = `${wearer.name} is stripped before the tiers — the mob roars as the gown comes away.`;
  const entry: CombatLogEntry = {
    id: `log_spectacle_${combat.turn}_${combat.logs.length}`,
    turn: combat.turn,
    text,
    tone: 'combo',
  };
  const nextCombat: CombatState = {
    ...combat,
    logs: [entry, ...combat.logs].slice(0, 14),
    spectacleRippedUnitIds: [...already, wearer.unitId],
  };
  return { campaign, combat: nextCombat, ok: true, message: text };
}



/** Sabotage the opponent mid-spectacle with chemicals, drink, or the comfort district. */
export function spectacleSabotage(
  campaign: CampaignState,
  combat: CombatState,
  method: SpectacleSabotageMethod
): SpectacleInterventionResult {
  const bout = combat.spectatorBout;
  if (!bout && !combat.arenaShow) {
    return { campaign, combat, ok: false, message: 'No spectacle fight in progress.' };
  }
  if (combat.phase === 'victory' || combat.phase === 'defeat') {
    return { campaign, combat, ok: false, message: 'The sand has already settled.' };
  }
  const target = combat.units.find((u) => u.faction === 'enemy' && u.hp > 0) ?? combat.units.find((u) => u.faction === 'enemy');
  if (!target) return { campaign, combat, ok: false, message: 'No opponent is left on the sand.' };

  const cost = method === 'comfort' ? 150 : 120;
  if (campaign.dinarii < cost) return { campaign, combat, ok: false, message: `Sabotage costs ${cost} DA.` };
  if (method === 'comfort' && !(campaign.viceState?.comfortDistrict || (campaign.viceState?.dealers ?? 0) > 0)) {
    return { campaign, combat, ok: false, message: 'The comfort district is closed under this Imperator.' };
  }

  let attackDelta: number;
  let hpDelta: number;
  let ethicsDelta: number;
  let suspicionDelta: number;
  let outcomeText: string;
  if (method === 'chemical') {
    attackDelta = -4; hpDelta = -6; ethicsDelta = -5; suspicionDelta = 3;
    outcomeText = `${target.name} inhales a doctored water bucket — legs turn to lead.`;
  } else if (method === 'alcohol') {
    attackDelta = -2; hpDelta = -3; ethicsDelta = -2; suspicionDelta = 1;
    outcomeText = `${target.name} is plied with strong drink until the fight blurs.`;
  } else {
    attackDelta = -3; hpDelta = -4; ethicsDelta = -3; suspicionDelta = 2;
    outcomeText = `${target.name} is kept up all night by the comfort district. They limp to the start.`;
  }

  const next: CampaignState = {
    ...campaign,
    dinarii: campaign.dinarii - cost,
    ethicalScore: clamp(campaign.ethicalScore + ethicsDelta, -100, 100),
    imperialSuspicion: clamp((campaign.imperialSuspicion ?? 0) + suspicionDelta, 0, 100),
  };

  const nextCombat = mutateCombatUnit(
    combat,
    target.id,
    { attack: attackDelta, maxHp: hpDelta, hp: hpDelta },
    outcomeText,
    'warning'
  );

  return { campaign: next, combat: nextCombat, ok: true, message: outcomeText };
}

// ---------------------------------------------------------------------------
// The sovereign's showman verbs — unleash a beast, buy the mob, and the thumbs.
// All three follow the same `(campaign, combat) → { campaign, combat, ok, message }`
// shape as dose/sabotage: pure, deterministic, and safe to call twice.
// ---------------------------------------------------------------------------

/** What the showman verbs cost, in DA. Printed on every button. */
export const SPECTACLE_INTERVENTION_COSTS = {
  unleash_wolf: 180,
  unleash_lion: 220,
  unleash_chimera: 300,
  unleash_bear: 260,
  unleash_hyena: 210,
  mob_laurels: 150,
  mob_chant: 250,
} as const;

/** Ledger marker prefixes. The ledger itself is App state; combat markers are the durable guard. */
const BEAST_UNLEASHED_PREFIX = 'beast_unleashed_';
const MOB_LOG_PREFIX = 'log_mob_';

/** One entry for the intervention ledger (App state, newest last). */
export function interventionEntry(
  kind: SpectacleInterventionKind,
  turn: number,
  cost: number,
  note: string
): SpectacleInterventionEntry {
  return { kind, turn, cost, note };
}

/** Has this kind already been spent in the ledger? */
export function interventionUsed(
  ledger: readonly SpectacleInterventionEntry[],
  kind: SpectacleInterventionKind
): boolean {
  return ledger.some((entry) => entry.kind === kind);
}

/** A beast already prowls the sand from this bout? (Durable: the unit is in CombatState.) */
export function spectacleBeastUnleashed(combat: CombatState): boolean {
  return combat.units.some((unit) => unit.id.startsWith(BEAST_UNLEASHED_PREFIX));
}

/**
 * Has the mob already been bought with this coin? Durable: the purchase is
 * recorded on `CombatState.spectacleMobBought`, so a mid-bout save keeps the
 * guard and the 14-entry log cap cannot evict it. The `log_mob_*` marker is
 * still honoured for a bout saved before the durable field existed.
 */
export function spectacleMobBought(combat: CombatState, kind: SpectacleMobKind): boolean {
  if (Array.isArray(combat.spectacleMobBought) && combat.spectacleMobBought.includes(kind)) {
    return true;
  }
  return combat.logs.some((entry) => entry.id.startsWith(`${MOB_LOG_PREFIX}${kind}_`));
}

/** Record a successful mob purchase on the durable once-per-bout field. */
function withMobBought(combat: CombatState, kind: SpectacleMobKind): CombatState {
  const bought = Array.isArray(combat.spectacleMobBought) ? combat.spectacleMobBought : [];
  if (bought.includes(kind)) return combat;
  return { ...combat, spectacleMobBought: [...bought, kind] };
}

/**
 * A live arenaShow also carries the mob's short team boon. The real-time engine
 * reads it on every fighter update; older turn-based spectacle cards keep their
 * existing AP/stat behaviour and simply have no arenaShow to stamp.
 */
function withArenaTeamBuff(combat: CombatState, kind: SpectacleMobKind): CombatState {
  const show = combat.arenaShow;
  if (!show) return combat;
  const elapsed = Number.isFinite(show.elapsedMs) ? show.elapsedMs : 0;
  return {
    ...combat,
    arenaShow: {
      ...show,
      teamBuff: { kind, expiresAtMs: Math.max(0, elapsed) + ARENA_SHOW_TEAM_BUFF_MS },
    },
  };
}

interface UnleashedBeastStats {
  name: string;
  hp: number;
  attack: number;
  armor: number;
  beastArchetype: string;
  scale: number;
  furColor?: number;
  bardingColor?: number;
  eyeColor?: number;
}

const UNLEASHED_BEASTS: Record<SpectacleBeast, UnleashedBeastStats> = {
  wolf: {
    name: 'Unleashed Arena Wolf',
    hp: 64,
    attack: 15,
    armor: 2,
    beastArchetype: 'dire_wolf',
    scale: 1,
  },
  lion: {
    name: 'Unleashed Arena Lion',
    hp: 88,
    attack: 19,
    armor: 3,
    beastArchetype: 'arena_lion',
    scale: 1,
  },
  chimera: {
    name: 'Unleashed Chimera',
    hp: 120,
    attack: 23,
    armor: 5,
    beastArchetype: 'arena_lion',
    scale: 1.5,
  },
  bear: {
    name: 'Unleashed Cave Bear',
    hp: 112,
    attack: 22,
    armor: 6,
    beastArchetype: 'arena_lion',
    scale: 1.32,
    furColor: 0x4b3524,
    bardingColor: 0x8a6d3a,
    eyeColor: 0xff8a3d,
  },
  hyena: {
    name: 'Unleashed Pack Hyena',
    hp: 74,
    attack: 18,
    armor: 2,
    beastArchetype: 'dire_wolf',
    scale: 1.07,
    furColor: 0x8a7752,
    bardingColor: 0x3a3128,
    eyeColor: 0xffc857,
  },
};

const beastCost = (beast: SpectacleBeast): number => SPECTACLE_INTERVENTION_COSTS[`unleash_${beast}`];

const mobCost = (kind: SpectacleMobKind): number =>
  kind === 'laurels' ? SPECTACLE_INTERVENTION_COSTS.mob_laurels : SPECTACLE_INTERVENTION_COSTS.mob_chant;

function isTerminalPhase(combat: CombatState): boolean {
  return combat.phase === 'victory' || combat.phase === 'defeat';
}

function pushSpectacleLog(combat: CombatState, text: string, tone: CombatLogEntry['tone'], idPrefix: string): CombatState {
  const entry: CombatLogEntry = {
    id: `${idPrefix}_${combat.turn}_${combat.logs.length}`,
    turn: combat.turn,
    text,
    tone,
  };
  return { ...combat, logs: [entry, ...combat.logs].slice(0, 14) };
}

/**
 * Deterministic spawn tile, sorted by row then column.
 *
 * Live arenaShow cards fight on a float grid, so their spawn point is chosen
 * with Euclidean clearances: at least 1.25 grid units from every living player
 * unit and strictly more than 0.4 from every living enemy. Legacy turn-based
 * spectacle cards keep the old tile-occupancy / Manhattan rule.
 */
function beastSpawnTile(combat: CombatState): { x: number; y: number } | null {
  const tiles = [...combat.tiles].sort((a, b) => a.y - b.y || a.x - b.x);
  if (combat.arenaShow) {
    const num = (value: number): number => (Number.isFinite(value) ? value : 0);
    const players = combat.units.filter((unit) => unit.faction === 'player' && unit.hp > 0);
    const enemies = combat.units.filter((unit) => unit.faction === 'enemy' && unit.hp > 0);
    for (const tile of tiles) {
      const tx = num(tile.x);
      const ty = num(tile.y);
      const tooCloseToPlayers = players.some(
        (player) => Math.hypot(num(player.x) - tx, num(player.y) - ty) < 1.25
      );
      if (tooCloseToPlayers) continue;
      const tooCloseToEnemies = enemies.some(
        (enemy) => Math.hypot(num(enemy.x) - tx, num(enemy.y) - ty) <= 0.4
      );
      if (tooCloseToEnemies) continue;
      return { x: tile.x, y: tile.y };
    }
    return null;
  }
  const occupied = new Set(
    combat.units.filter((unit) => unit.hp > 0).map((unit) => `${unit.x},${unit.y}`)
  );
  const players = combat.units.filter((unit) => unit.faction === 'player' && unit.hp > 0);
  for (const tile of tiles) {
    if (occupied.has(`${tile.x},${tile.y}`)) continue;
    const adjacentToPlayer = players.some(
      (player) => Math.abs(player.x - tile.x) + Math.abs(player.y - tile.y) === 1
    );
    if (adjacentToPlayer) continue;
    return { x: tile.x, y: tile.y };
  }
  return null;
}

/** The once-per-bout gate plus the cost, for the intervention dock. */
export function spectacleInterventionAvailable(
  campaign: CampaignState,
  combat: CombatState,
  ledger: readonly SpectacleInterventionEntry[],
  kind: SpectacleInterventionKind
): { available: boolean; reason: string | null; cost: number } {
  const cost = (() => {
    switch (kind) {
      case 'dose_alcohol':
        return 25;
      case 'dose_soma':
      case 'dose_nectar':
      case 'dose_dust':
        return 0;
      case 'sabotage_chemical':
      case 'sabotage_alcohol':
        return 120;
      case 'sabotage_comfort':
        return 150;
      case 'unleash_beast':
        return Math.min(
          SPECTACLE_INTERVENTION_COSTS.unleash_wolf,
          SPECTACLE_INTERVENTION_COSTS.unleash_lion,
          SPECTACLE_INTERVENTION_COSTS.unleash_chimera
        );
      case 'buy_mob':
        return SPECTACLE_INTERVENTION_COSTS.mob_laurels;
      case 'rip_clothes':
        // The mob tears the gown for free — the scandal is the price.
        return 0;
    }
  })();

  const deny = (reason: string) => ({ available: false, reason, cost });

  if (!combat.spectatorBout && !combat.arenaShow) return deny('No spectacle fight in progress.');
  if (isTerminalPhase(combat)) return deny('The sand has already settled.');

  switch (kind) {
    case 'unleash_beast': {
      if (interventionUsed(ledger, kind) || spectacleBeastUnleashed(combat)) {
        return deny('A beast has already been loosed this bout.');
      }
      if (campaign.dinarii < cost) return deny(`Loosing a beast costs at least ${cost} DA.`);
      if (!beastSpawnTile(combat)) return deny('No open sand remains for the beast.');
      return { available: true, reason: null, cost };
    }
    case 'buy_mob': {
      // The ledger cannot tell laurels from chant (one `buy_mob` kind), so the
      // durable combat markers are authoritative for the two separate purchases.
      const bothBought = spectacleMobBought(combat, 'laurels') && spectacleMobBought(combat, 'chant');
      if (bothBought) return deny('The mob has already been bought this bout.');
      if (campaign.dinarii < cost) return deny(`Buying the mob costs at least ${cost} DA.`);
      return { available: true, reason: null, cost };
    }
    case 'dose_alcohol': {
      if (!canDoseHere(campaign)) return deny(ARENA_DOSE_GATE_MESSAGE);
      if (campaign.dinarii < cost) return deny('Not enough DA for a round.');
      if (!campaign.tavernState || (campaign.tavernState.stock ?? 0) < 1) return deny('The tavern is dry.');
      return { available: true, reason: null, cost };
    }
    case 'dose_soma':
    case 'dose_nectar':
    case 'dose_dust': {
      if (!canDoseHere(campaign)) return deny(ARENA_DOSE_GATE_MESSAGE);
      const substance = kind.replace('dose_', '') as SpectacleSubstance;
      const stock =
        campaign.viceState?.substances?.[substance as 'soma' | 'nectar' | 'dust']?.stock ?? 0;
      if (stock < 1) return deny(`No ${substance} in the vice supply.`);
      return { available: true, reason: null, cost };
    }
    case 'sabotage_chemical':
    case 'sabotage_alcohol':
    case 'sabotage_comfort': {
      if (campaign.dinarii < cost) return deny(`Sabotage costs ${cost} DA.`);
      if (
        kind === 'sabotage_comfort' &&
        !(campaign.viceState?.comfortDistrict || (campaign.viceState?.dealers ?? 0) > 0)
      ) {
        return deny('The comfort district is closed under this Imperator.');
      }
      return { available: true, reason: null, cost };
    }
    case 'rip_clothes': {
      const wearer = spectacleRipWearers(combat).find(
        (candidate) => !(combat.spectacleRippedUnitIds ?? []).includes(candidate.unitId),
      );
      if (!wearer) return deny('No clothed slave stands on the sand.');
      return { available: true, reason: null, cost };
    }
  }
}

/**
 * Loose a beast onto the sand. 180 / 220 / 300 DA by beast, `+3` Imperial
 * Suspicion, `−4` Ethical Score, once per bout, non-terminal only. Spawns one
 * hostile unit on the first open tile that is not adjacent to a player fighter.
 */
export function spectacleUnleashBeast(
  campaign: CampaignState,
  combat: CombatState,
  beast: SpectacleBeast
): SpectacleInterventionResult {
  if (!combat.spectatorBout && !combat.arenaShow) {
    return { campaign, combat, ok: false, message: 'No spectacle fight in progress.' };
  }
  if (isTerminalPhase(combat)) {
    return { campaign, combat, ok: false, message: 'The sand has already settled.' };
  }
  if (spectacleBeastUnleashed(combat)) {
    return { campaign, combat, ok: false, message: 'A beast has already been loosed this bout.' };
  }
  const stats = UNLEASHED_BEASTS[beast];
  if (!stats) {
    return { campaign, combat, ok: false, message: 'No such beast waits in the vivarium.' };
  }
  const cost = beastCost(beast);
  if (campaign.dinarii < cost) {
    return { campaign, combat, ok: false, message: `Loosing a ${beast} costs ${cost} DA.` };
  }
  const tile = beastSpawnTile(combat);
  if (!tile) {
    return { campaign, combat, ok: false, message: 'No open sand remains for the beast.' };
  }

  let id = `${BEAST_UNLEASHED_PREFIX}${combat.turn}_${beast}`;
  let suffix = 1;
  while (combat.units.some((unit) => unit.id === id)) {
    suffix += 1;
    id = `${BEAST_UNLEASHED_PREFIX}${combat.turn}_${beast}_${suffix}`;
  }

  const unit: CombatUnit = {
    id,
    name: stats.name,
    faction: 'enemy',
    roleTag: 'Unleashed Arena Beast',
    archetype: 'enforcer',
    visualArchetype: stats.beastArchetype,
    beastArchetype: stats.beastArchetype,
    beastColors: {
      furColor: stats.furColor ?? 0xb23a2a,
      bardingColor: stats.bardingColor ?? 0xd4a44a,
      eyeColor: stats.eyeColor ?? 0xffd24a,
      scale: stats.scale,
    },
    x: tile.x,
    y: tile.y,
    hp: stats.hp,
    maxHp: stats.hp,
    shield: 0,
    ap: 2,
    maxAp: 2,
    attack: stats.attack,
    armor: stats.armor,
    moveRange: 3,
    hasMoved: false,
    prime: null,
    stunned: false,
    abilityIds: [],
    facing: 'left',
  };

  const outcomeText = `A ${beast} is loosed through the gate — the mob shrieks for more.`;
  const next: CampaignState = {
    ...campaign,
    dinarii: campaign.dinarii - cost,
    ethicalScore: clamp(campaign.ethicalScore - 4, -100, 100),
    imperialSuspicion: clamp((campaign.imperialSuspicion ?? 0) + 3, 0, 100),
  };
  const nextCombat = pushSpectacleLog(
    { ...combat, units: [...combat.units, unit] },
    outcomeText,
    'warning',
    'log_spectacle_unleash'
  );

  return { campaign: next, combat: nextCombat, ok: true, message: outcomeText };
}

/**
 * Buy the mob. `laurels` (150 DA) warms the tiers (`+4` Ethical Score — the
 * crowd's favour is a currency); `chant` (250 DA) buys `+1` AP for the first
 * living player fighter and `+2` Imperial Suspicion. Each once per bout.
 * (The 2-turn cooldown in the design is subsumed by the once-per-bout limit.)
 */
export function spectacleBuyMob(
  campaign: CampaignState,
  combat: CombatState,
  kind: SpectacleMobKind
): SpectacleInterventionResult {
  if (!combat.spectatorBout && !combat.arenaShow) {
    return { campaign, combat, ok: false, message: 'No spectacle fight in progress.' };
  }
  if (isTerminalPhase(combat)) {
    return { campaign, combat, ok: false, message: 'The sand has already settled.' };
  }
  if (spectacleMobBought(combat, kind)) {
    return {
      campaign,
      combat,
      ok: false,
      message:
        kind === 'laurels'
          ? 'The mob has already been wined this bout.'
          : 'The mob has already chanted for the house this bout.',
    };
  }
  const cost = mobCost(kind);
  if (campaign.dinarii < cost) {
    return { campaign, combat, ok: false, message: `Buying the mob costs ${cost} DA.` };
  }

  const fighter = combat.units.find((unit) => unit.faction === 'player' && unit.hp > 0);
  if (kind === 'chant' && !fighter) {
    return { campaign, combat, ok: false, message: 'No fighter of yours stands to hear the chant.' };
  }

  let next: CampaignState = { ...campaign, dinarii: campaign.dinarii - cost };
  let outcomeText: string;
  if (kind === 'laurels') {
    next = { ...next, ethicalScore: clamp(next.ethicalScore + 4, -100, 100) };
    outcomeText = 'Laurels are scattered across the tiers — the mob roars the house name.';
  } else {
    next = {
      ...next,
      imperialSuspicion: clamp((next.imperialSuspicion ?? 0) + 2, 0, 100),
    };
    const target = fighter as CombatUnit;
    const ap = Math.min(target.maxAp, target.ap + 1);
    outcomeText = `The mob chants the house name — ${target.name} sucks in a breath and finds another step.`;
    const combatWithAp: CombatState = {
      ...combat,
      units: combat.units.map((unit) => (unit.id === target.id ? { ...unit, ap } : unit)),
    };
    const nextCombat = pushSpectacleLog(
      withArenaTeamBuff(withMobBought(combatWithAp, kind), kind),
      outcomeText,
      'combo',
      `${MOB_LOG_PREFIX}chant`
    );
    return { campaign: next, combat: nextCombat, ok: true, message: outcomeText };
  }

  const nextCombat = pushSpectacleLog(
    withArenaTeamBuff(withMobBought(combat, kind), kind),
    outcomeText,
    'victory',
    `${MOB_LOG_PREFIX}laurels`
  );
  return { campaign: next, combat: nextCombat, ok: true, message: outcomeText };
}

/**
 * Wave 96 (W2-PSY-91A) — after a verdict the mob remembers: one capped
 * verdict history (the satiety run), a deed, and one chronicle line that
 * reaches the Acta as its newest act.
 */
function withVerdictMemory(
  campaign: CampaignState,
  memory: {
    choice: SpectacleVerdict;
    fallenNames: string[];
    /** The sovereign's fighter / the hand that gave the thumb, when there is one. */
    fighter?: string;
    props?: Array<{ name: string; propLabel: string }>;
    /**
     * RT-97-01: a Mädchen-vs-Unterkind card settles its death in
     * `applyArenaOutcomePost` (one remains entry + the "took her first kill"
     * execution deed). That settlement is the single writer for that card, so
     * the Thumb passes `false` here and writes no second deed of its own.
     */
    executionDeed?: boolean;
  }
): CampaignState {
  const cycle = Math.max(0, Math.trunc(Number.isFinite(campaign.cycle) ? campaign.cycle : 0));
  const previous = normalizeVerdictHistory(campaign.arenaVerdictHistory);
  const lead = memory.fallenNames[0] ?? 'the fallen opponent';
  const others = memory.fallenNames.length - 1;
  const more = others > 0 ? ` (+${others} more)` : '';
  const assignments = memory.props ?? [];
  const propList = assignments.map((entry) => `${entry.name} — ${entry.propLabel}`).join(' · ');

  // Wave 96 (W2-PROP-04): the Acta act is authored by the pure verdictActa
  // helper so the verdict and its settlement share one wording.
  const headline =
    verdictActa(memory.choice, {
      fighter: memory.fighter,
      victim: lead,
      propLabel: assignments[0]?.propLabel,
      others,
    }) ?? `Arena verdict — ${memory.choice}: ${lead}`;
  const body =
    memory.choice === 'humiliate'
      ? `The tiers roar with laughter at ${propList || lead}. No blood is spilled; the rivals' side enters the next card shaken (−2 attack, −1 armour).`
      : memory.choice === 'slay'
        ? `The thumb turns down. ${lead} is finished on the sand and given to the Libitinarius.`
        : `The thumb turns up. The mob respects mercy; ${lead} keeps their life.`;

  const chronicle = Array.isArray(campaign.polityChronicle) ? campaign.polityChronicle : [];
  const entry: PolityChronicleEntry = {
    id: `arena_verdict_${cycle}_${chronicle.length}_${memory.choice}`,
    cycle,
    tick: Number.isFinite(campaign.polityTick) ? Math.max(0, Math.trunc(campaign.polityTick ?? 0)) : 0,
    speakers: ['The Praeco', 'The Tiers'],
    kind: 'arena',
    headline: headline.slice(0, 140),
    body,
  };

  let next: CampaignState = {
    ...campaign,
    arenaVerdictHistory: [
      ...previous,
      { cycle, choice: memory.choice, victimName: lead },
    ].slice(-VERDICT_HISTORY_CAP),
    polityChronicle: [entry, ...chronicle].slice(0, 28),
  };
  if (memory.choice === 'humiliate') {
    next = recordDeed(next, 'arena_humiliation', `Humiliated ${propList || lead} before the tiers at the verdict.`);
  } else if (memory.choice === 'slay' && memory.executionDeed !== false) {
    next = recordDeed(next, 'execution', `${lead} was slain by the sovereign's thumb on the sand.`);
  }
  return next;
}

/**
 * The thumbs. Only at `phase === 'victory'`, once per bout (for the remembered
 * history and chronicle, not only the combat), never touching `combat.phase`.
 *
 * - `slay`: `−6` Ethical Score, `+3` Tyranny, and the body queues for the
 *   Libitinarius through the existing remains path (it changes nothing about
 *   *who* died — the sand already decided that).
 * - `spare`: `+4` Ethical Score, `−2` Dominance, and `−4` Imperial Suspicion —
 *   unless the Imperator is sadistic, in which case mercy buys no relief.
 *
 * Wave 96: the verdict also moves the crowd's favour by the satiety ladder
 * (repeating humiliate/slay sates the mob) plus the pre-thumb chant (+6 for
 * obeying it, −4 for ignoring it). `verdictPayout` resolves that arithmetic
 * once here and stamps it on the combat; `deriveCrowd` applies exactly it.
 */
export function spectacleVerdict(
  campaign: CampaignState,
  combat: CombatState,
  choice: SpectacleVerdict
): SpectacleInterventionResult {
  if (!combat.spectatorBout && !combat.arenaShow) {
    return { campaign, combat, ok: false, message: 'No spectacle fight in progress.' };
  }
  if (combat.phase !== 'victory') {
    return { campaign, combat, ok: false, message: 'The thumbs are decided only at the victory.' };
  }
  if (combat.spectacleVerdict) {
    return { campaign, combat, ok: false, message: 'The thumbs have already been given.' };
  }
  if (combat.missionType === 'arena_trial' && choice === 'slay') {
    return {
      campaign,
      combat,
      ok: false,
      message: 'Trial of the Thumb is a nonlethal rite: spare the fallen or humiliate them. A death sentence belongs to a later, sanctioned arena card.',
    };
  }

  // Wave 96 (W2-PSY-91A) — read the moment before the thumb falls: this
  // combat is still un-verdict-ed, so its derived crowd is the pre-thumb
  // crowd. With the remembered history and the live demand it decides the
  // satiety step and the chant. The resolved payout is stamped on the combat,
  // so the meter, the receipt and the buttons' price faces agree exactly.
  const preCrowd = deriveCrowd({
    combat,
    campaign,
    events: combat.boutEvents ?? [],
    interventions: combat.spectacleLedger ?? [],
    card: combat.spectatorBout,
  });
  const history = normalizeVerdictHistory(campaign.arenaVerdictHistory);
  const payout = verdictPayout(choice, {
    recentChoices: history.map((entry) => entry.choice),
    crowd: preCrowd,
    demand: combat.crowdDemand ?? null,
  });

  if (choice === 'humiliate') {
    const fallen = combat.units
      .filter((unit) => unit.faction === 'enemy' && unit.hp <= 0)
      .map((unit) => ({ id: unit.id, name: unit.name }));
    const assigned = assignHumiliationProps(fallen);
    const assignments = assigned.length > 0
      ? assigned
      : [{ unitId: '', name: 'the fallen opponent', propId: 'rubber_chicken' as const, propLabel: 'Rubber Chicken' }];
    const propList = assignments.map((a) => `${a.name} — ${a.propLabel}`).join(' · ');
    const next: CampaignState = {
      ...campaign,
      ethicalScore: clamp(campaign.ethicalScore - 2, -100, 100),
      dominance: clamp(campaign.dominance + 2, 0, 100),
      alignment: {
        ...campaign.alignment,
        tyranny: clamp((campaign.alignment?.tyranny ?? 0) + 1, 0, 100),
      },
      // Humiliation does not end at the jest: the rivals' side enters the next
      // arena card shaken (−2 attack, −1 armour). The player's own roster is
      // untouched, and that one card spends the shock when it concludes.
      arenaDestabilisation: { cycle: campaign.cycle, attack: 2, armor: 1, source: 'humiliation' },
    };
    // No recordRemains: a humiliation is a jest, not a death. The fallen opponent
    // lives to be laughed at, and the crowd's merriment is the greater punishment.
    const crowdLine = humiliationProp(assignments[0].propId).crowdLine;
    const outcomeText = `The thumbs turn to mockery — ${propList}. No blood is spilled; the tiers roar with laughter. “${crowdLine}” The rivals' side enters the next arena card shaken: −2 attack, −1 armour.`;
    const remembered = withVerdictMemory(next, {
      choice,
      fallenNames: fallen.map((unit) => unit.name),
      fighter: combat.spectatorBout?.fighter?.name,
      props: assignments.map((entry) => ({ name: entry.name, propLabel: entry.propLabel })),
    });
    const nextCombat = pushSpectacleLog(
      {
        ...combat,
        spectacleVerdict: 'humiliate',
        spectacleVerdictPayout: payout,
        spectacleHumiliations: assignments,
      },
      outcomeText,
      'victory',
      'log_verdict'
    );
    return {
      campaign: combat.missionType === 'arena_trial'
        ? recordArenaTrialVerdict(remembered, 'humiliated')
        : remembered,
      combat: nextCombat,
      ok: true,
      message: outcomeText,
    };
  }

  if (choice === 'slay') {
    const fallen = combat.units.find((unit) => unit.faction === 'enemy' && unit.hp <= 0);
    const name = fallen?.name ?? 'the fallen opponent';
    let next: CampaignState = {
      ...campaign,
      ethicalScore: clamp(campaign.ethicalScore - 6, -100, 100),
      alignment: {
        ...campaign.alignment,
        tyranny: clamp((campaign.alignment?.tyranny ?? 0) + 3, 0, 100),
      },
    };
    // RT-97-01 — the player's Mädchen vs an Unterkind: `applyArenaOutcomePost`
    // (strategyEngine) queues the body and records the "took her first kill"
    // execution deed when the bout settles. It is the single writer for that
    // card, so the Thumb only adds history + chronicle here; writing the body
    // or an `execution` deed too would list the same dead twice. Legacy
    // in-flight saves that already carry the thumb's remains are settled the
    // same way the old code settled them (nothing is dropped by this branch).
    const madchenUnterkind = combat.spectatorBout?.fighter?.kind === 'madchen';
    if (!madchenUnterkind) {
      next = recordRemains(next, {
        name,
        kind: 'other',
        cause: 'slain by the sovereign\u2019s thumbs on the sand',
      });
    }
    // Wave 103 (Lane C, E3) — the family-execution bout: the thumbs-down IS
    // the public execution. `settleMadchenFamilicideSpectacle` is the single
    // writer for the family-target removal, the notoriety/heat/ethics/standing
    // books, the `familicide` deed and the Acta "Public execution" headline.
    // The target's body is still queued by `applyArenaOutcomePost` (the
    // Mädchen card's remains path) — this helper writes no second remains.
    const family = combat.spectatorBout?.familicide;
    let familySettled = false;
    let remembered = withVerdictMemory(next, {
      choice,
      fallenNames: fallen ? [fallen.name] : [],
      fighter: combat.spectatorBout?.fighter?.name,
      executionDeed: !madchenUnterkind,
    });
    if (family && !family.settled && combat.spectatorBout) {
      // After the verdict memory, so the Acta "Public execution" headline is
      // the newest entry the city reads.
      const settlement = settleMadchenFamilicideSpectacle(remembered, combat);
      if (settlement.settled) {
        remembered = settlement.state;
        familySettled = true;
      }
    }
    const outcomeText = familySettled
      ? `The thumbs turn down — ${name} is publicly executed on the sand before the tiers.`
      : `The thumbs turn down — ${name} is finished on the sand and given to the Libitinarius.`;
    const verdictCombat: CombatState = familySettled && combat.spectatorBout?.familicide
      ? {
          ...combat,
          spectatorBout: { ...combat.spectatorBout, familicide: { ...combat.spectatorBout.familicide, settled: true } },
        }
      : combat;
    const nextCombat = pushSpectacleLog(
      { ...verdictCombat, spectacleVerdict: 'slay', spectacleVerdictPayout: payout },
      outcomeText,
      'warning',
      'log_verdict'
    );
    return { campaign: remembered, combat: nextCombat, ok: true, message: outcomeText };
  }

  const sadistic = getImperatorMood(campaign.imperatorWickedness) === 'sadistic';
  const suspicionDelta = sadistic ? 0 : -4;
  const next: CampaignState = {
    ...campaign,
    ethicalScore: clamp(campaign.ethicalScore + 4, -100, 100),
    dominance: clamp(campaign.dominance - 2, 0, 100),
    imperialSuspicion: clamp((campaign.imperialSuspicion ?? 0) + suspicionDelta, 0, 100),
  };
  const outcomeText = sadistic
    ? 'The thumbs turn up — mercy on the sand. The Imperator\u2019s lip curls, and the throne will remember it.'
    : 'The thumbs turn up — the mob respects mercy, and the court is quieter for it.';
  const remembered = withVerdictMemory(next, {
    choice,
    fallenNames: combat.units
      .filter((unit) => unit.faction === 'enemy' && unit.hp <= 0)
      .map((unit) => unit.name),
    fighter: combat.spectatorBout?.fighter?.name,
  });
  const nextCombat = pushSpectacleLog(
    { ...combat, spectacleVerdict: 'spare', spectacleVerdictPayout: payout },
    outcomeText,
    'victory',
    'log_verdict'
  );
  return {
    campaign: combat.missionType === 'arena_trial'
      ? recordArenaTrialVerdict(remembered, 'spared')
      : remembered,
    combat: nextCombat,
    ok: true,
    message: outcomeText,
  };
}

/* -------------------------------------------------------------------------- */
/* Wave 103 (Lane C, E3) — the public family execution on the sand             */
/* -------------------------------------------------------------------------- */

/**
 * The card a family execution rides on: the lethal public blood game. The
 * category only names the card; the enemy slot is the chosen family target
 * (see createMadchenFamilicideCombat), not the category's default opponent.
 */
export const MADCHEN_FAMILICIDE_BOUT_CATEGORY = 'cruelty_match' as const;

/** Stable per-bout key: one family execution per (cycle, Mädchen, target). */
export function madchenFamilicideBoutId(campaign: CampaignState, heirId: string, targetId: string): string {
  return `madchen_familicide_bout_${campaign.cycle}_${heirId}_${targetId}`;
}

export interface MadchenFamilicideCombatResult {
  ok: boolean;
  reason: string;
  combat?: CombatState;
}

/**
 * Build the spectacle bout: her own Mädchen against the chosen family target,
 * behind the SAME gate as the covert killing (Berserk ≥ 95 + failing keeper +
 * a bastard child or the consort — the Imperator and legitimate heirs are
 * refused by `madchenFamilicideReadiness`).
 *
 * This is the createCombatEncounter special-case for E3: `createCombatEncounter`
 * already fields a Mädchen's chosen victim alone in the enemy slot (the
 * Unterkind First Blood card). Here the same card shape carries
 * `spectatorBout.familicide`, the victim is the family target, and the enemy
 * unit is renamed/re-roled from "Unterkind Branded Child" to the family
 * target. Nothing is charged or changed yet: the killing resolves at the
 * thumbs-down (`settleMadchenFamilicideSpectacle`, called by `spectacleVerdict`).
 */
export function createMadchenFamilicideCombat(
  campaign: CampaignState,
  heirId: string,
  targetId: string
): MadchenFamilicideCombatResult {
  const readiness = madchenFamilicideReadiness(campaign, heirId, targetId);
  const target = readiness.target;
  const heir = campaign.dynasty.heirs.find((h) => h.id === heirId);
  const nation = campaign.nations[0];
  if (!readiness.ok || !target || !heir) {
    return { ok: false, reason: readiness.reason || 'No such family target in the house.' };
  }
  if (!nation) return { ok: false, reason: 'No nation to host an arena card.' };

  const boutId = madchenFamilicideBoutId(campaign, heirId, targetId);
  const bout: SpectatorBout = {
    category: MADCHEN_FAMILICIDE_BOUT_CATEGORY,
    fighter: { kind: 'madchen', id: heirId, name: heir.name, heirId },
    boutId,
    victim: { kind: target.kind === 'spouse' ? 'spouse' : 'bastard', id: target.id, name: target.name },
    familicide: {
      heirId,
      targetId: target.id,
      targetKind: target.kind,
      targetName: target.name,
      boutId,
    },
  };
  const raw = createCombatEncounter(nation, 'gladiator_games', campaign, {
    spectator: true,
    spectatorBout: bout,
  });
  // createCombatEncounter fields the Mädchen's victim in the enemy slot with
  // the Unterkind identity. Re-role that one enemy to the family target; its
  // calibrated body (52 hp scaled to her live attack) stays the same card.
  const units = raw.units.map((unit) =>
    unit.faction !== 'enemy'
      ? unit
      : {
          ...unit,
          name: target.name,
          roleTag: target.kind === 'spouse' ? 'Consort — Family Execution' : 'Bastard — Family Execution',
        }
  );
  return { ok: true, reason: `Public execution staged: ${heir.name} vs ${target.name}`, combat: { ...raw, units } };
}

export interface MadchenFamilicideSpectacleSettlement {
  state: CampaignState;
  settled: boolean;
  message: string;
}

/**
 * Settle a family-execution bout at the thumbs-down (`slay`). Idempotent per
 * `boutId`: a bout already marked `familicide.settled`, or a Mädchen ledger
 * already holding that spectacle bout, settles nothing twice.
 *
 * On settlement: the target (bastard heir or consort) is removed through
 * `consumeSentient` (no remains here — `applyArenaOutcomePost` queues the
 * public body for the Mädchen card); +25 notoriety, +20 heat, −20 ethics,
 * −10 dynasty standing (`imperialSuspicion` +10), +10 `dynasty.fear`; the
 * blood rite is fed (`slay`, deduped by boutId so the arena settlement's own
 * call is a no-op); a `familicide` deed and the Acta Diurna "Public
 * execution: …" headline are written. Spare/humiliate/absent verdict leaves
 * the target alive — only the thumbs-down executes, as on the First Blood card.
 */
export function settleMadchenFamilicideSpectacle(
  campaign: CampaignState,
  combat: CombatState
): MadchenFamilicideSpectacleSettlement {
  const bout = combat.spectatorBout;
  const family = bout?.familicide;
  const heirId = family?.heirId ?? bout?.fighter?.heirId ?? bout?.fighter?.id;
  const heir = heirId ? campaign.dynasty.heirs.find((h) => h.id === heirId) : undefined;
  if (!family || !heir || !heirId) {
    return { state: campaign, settled: false, message: 'No family execution to settle.' };
  }
  const alreadySettled =
    family.settled === true ||
    (heir.madchen?.familicides ?? []).some((r) => r.mode === 'spectacle' && r.boutId === family.boutId);
  if (alreadySettled) {
    return { state: campaign, settled: false, message: `${family.targetName} has already been executed on the sand.` };
  }
  const resolved = resolveFamilyExecutionTarget(campaign, family.targetId);
  if (!resolved.ok || !resolved.target) {
    return { state: campaign, settled: false, message: resolved.reason || 'No such family target in the house.' };
  }
  const target = resolved.target;
  const record: MadchenFamilicideRecord = {
    kind: 'familicide',
    targetId: target.id,
    targetName: target.name,
    targetKind: target.kind,
    cycle: campaign.cycle,
    success: true,
    mode: 'spectacle',
    boutId: family.boutId,
  };
  const notoriety = clamp(madchenNotoriety(heir) + MADCHEN_FAMILICIDE_NOTORIETY, 0, MADCHEN_NOTORIETY_MAX);
  const heat = clamp(madchenHeat(heir) + MADCHEN_FAMILICIDE_HEAT, 0, MADCHEN_MAX_HEAT);
  let next: CampaignState = {
    ...campaign,
    ethicalScore: clamp((campaign.ethicalScore ?? 0) + MADCHEN_FAMILICIDE_ETHICS, -100, 100),
    // −10 dynasty standing: the throne's standing read of the house.
    imperialSuspicion: clamp((campaign.imperialSuspicion ?? 0) + MADCHEN_FAMILICIDE_SUSPICION, 0, 100),
    dynasty: {
      ...campaign.dynasty,
      fear: clamp((campaign.dynasty.fear ?? 0) + MADCHEN_FAMILICIDE_FEAR, 0, 100),
      heirs: campaign.dynasty.heirs.map((h) =>
        h.id === heirId
          ? {
              ...h,
              madchen: {
                ...h.madchen!,
                heat,
                notoriety,
                familicides: [...(h.madchen?.familicides ?? []), record],
              },
            }
          : h
      ),
    },
  };
  next = consumeSentient(next, target.id, target.kind === 'bastard' ? 'heir' : 'spouse');
  next = recordDeed(
    next,
    'familicide',
    `${heir.name} publicly executed ${target.name} on the sand before the tiers.`
  );
  // Feed the blood rite on the slay verdict; applyArenaOutcomePost's later
  // call carries the same boutId and is deduped by `lastBoutId`.
  next = recordMadchenBloodRiteBout(next, heirId, 'slay', family.boutId);
  next = withFamilicideActa(next, heirId, target, 'spectacle', heir.name);
  const message = `Public execution: ${heir.name} puts ${target.name} to death on the sand. Notoriety +${MADCHEN_FAMILICIDE_NOTORIETY} to ${notoriety}, heat ${heat}.`;
  return { state: { ...next, markusBriefing: message }, settled: true, message };
}
