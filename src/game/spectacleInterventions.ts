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
import type { CampaignState, CombatLogEntry, CombatState, CombatUnit } from './types';
import { hashString } from './beastLabEngine';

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

function doseCombatEffect(substance: SpectacleSubstance): DoseEffect {
  if (substance === 'alcohol') return { attack: 1, maxHp: -2, ethics: -1, addiction: 0 };
  if (substance === 'soma') return { attack: 3, maxHp: 4, ethics: -3, addiction: 10 };
  if (substance === 'nectar') return { attack: 2, maxHp: 2, ethics: -2, addiction: 8 };
  return { attack: 5, maxHp: -6, ethics: -4, addiction: 14 };
}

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
  return 0; // beasts do not develop substance dependence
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
  const bout = combat.spectatorBout;
  if (!bout) return { campaign, combat, ok: false, message: 'No spectacle fight in progress.' };
  if (combat.phase === 'victory' || combat.phase === 'defeat') {
    return { campaign, combat, ok: false, message: 'The sand has already settled.' };
  }
  const fighter = bout.fighter;
  const fighterId = fighter.kind === 'madchen' ? (fighter.heirId ?? fighter.id) : fighter.id;
  const unit = combat.units.find((u) => u.faction === 'player');
  if (!unit) return { campaign, combat, ok: false, message: 'Your fighter is not on the sand.' };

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
  const risk =
    overdoseRisk(substance) + fighterAddiction(campaign, fighter.kind, fighterId) * 0.1;
  // Hash the full fighter id: two ids of equal length must not share a roll.
  const seed =
    campaign.cycle * 733 +
    hashString(fighterId) * 31 +
    hashString(substance) * 7 +
    combat.turn * 17;
  const overdosed = roll01(seed) * 100 < risk;

  const attackDelta = overdosed ? -6 : baseEffect.attack;
  const hpDelta = overdosed ? -12 : baseEffect.maxHp;
  const maxHpDelta = overdosed ? 0 : baseEffect.maxHp;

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
  }

  next = { ...next, ethicalScore: clamp(next.ethicalScore + baseEffect.ethics, -100, 100) };

  const outcomeText = overdosed
    ? `${fighter.name} takes a hot dose and collapses, frothing on the sand.`
    : `${fighter.name} is dosed with ${substance}. The crowd smells the fix.`;

  const nextCombat = mutateCombatUnit(
    combat,
    unit.id,
    { attack: attackDelta, maxHp: maxHpDelta, hp: hpDelta },
    outcomeText,
    overdosed ? 'warning' : 'combo'
  );
  // A lethal hot dose ends the card immediately — the sand has settled even if
  // the enemy phase has not run yet.
  const dosedUnit = nextCombat.units.find((u) => u.id === unit.id);
  const settledCombat: CombatState =
    dosedUnit && dosedUnit.hp <= 0 ? { ...nextCombat, phase: 'defeat' } : nextCombat;

  return { campaign: next, combat: settledCombat, ok: true, message: outcomeText };
}

/** Sabotage the opponent mid-spectacle with chemicals, drink, or the comfort district. */
export function spectacleSabotage(
  campaign: CampaignState,
  combat: CombatState,
  method: SpectacleSabotageMethod
): SpectacleInterventionResult {
  const bout = combat.spectatorBout;
  if (!bout) return { campaign, combat, ok: false, message: 'No spectacle fight in progress.' };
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
