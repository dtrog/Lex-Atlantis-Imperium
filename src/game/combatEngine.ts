import {
  AI_COMPANIONS,
  CITIZEN_ROLES,
  COMBAT_ABILITIES,
  RARE_LOOT_POOL,
  SKILL_TREE,
} from './data';
import { getActiveOfficeBonuses } from './polityEngine';
import { deriveAgentSpecialization } from './swarmEngine';
import { getFighterCombatStats, FighterKind } from './fighterProgression';
import { splicedArenaPhenotype } from './strainPhenotype';
import { beastAppearance } from './beastLabEngine';
import {
  arenaFighterKeyForUnit,
  arenaGearSummaryForCombat,
  arenaWeaponForFighter,
  isLudusFighterKey,
} from './arenaGear';
import {
  arenaRivalBoonForName,
  arenaRivalKeyForName,
  isArenaRivalChampionUnit,
} from './arenaFoes';
import { circuitPurseBonus } from './arenaCircuitEngine';
import { createCrowdDemand, evaluateCrowdDemand } from './crowdDemand';
import {
  BattlefieldTile,
  CampaignState,
  CombatAbility,
  CombatOutcome,
  CombatState,
  CombatUnit,
  CombatVisualEvent,
  CombatVisualEventKind,
  ElementalComboId,
  ElementalPrime,
  ElementType,
  FloatingEffect,
  MissionType,
  NationState,
  SpectatorBout,
  SwarmCommsMessage,
  TacticalAdvice,
  TerrainType,
} from './types';

/**
 * Wave 29 — the base fighter statline an asylum inmate is handed on the sand
 * in a Ludi Asyli bout. Exported so the Psychiatrist's arena preview shows the
 * template the encounter actually fields (see the `boutStats` entry below).
 */
export const LUDI_ASYLI_FIGHTER_BASE = { hp: 34, attack: 9, shield: 0 } as const;

function nextActionSeq(state: CombatState): number {
  return (state.lastActionSeq ?? 0) + 1;
}

/**
 * Mädchen are always the dynasty's daughters. Unterkinder are the corrupted
 * offspring of Eugenics practice and are not one sex: only the arena's First
 * Blood victim is explicitly male. Otherwise trust the recorded gender so a
 * female Unterkind renders as a woman rather than being recast as a boy.
 */
export function canonicalSpectatorGender(
  kind: SpectatorBout['fighter']['kind'] | undefined,
  fallback?: CombatUnit['gender'],
): CombatUnit['gender'] {
  if (kind === 'madchen') return 'female';
  return fallback;
}

/** Repair the Mädchen casting rule without imposing a blanket sex on Unterkinder. */
export function canonicalRoleGender(
  roleTag: string | undefined,
  fallback?: CombatUnit['gender'],
): CombatUnit['gender'] {
  const tag = (roleTag ?? '').toLowerCase();
  if (tag.includes('mädchen')) return 'female';
  return fallback;
}

function uniqueLogId(
  prefix: string,
  seq: number,
  existingLogs: Array<{ id: string }>,
  extraIdx: number,
  suffix?: string
): string {
  const base = suffix ? `${prefix}_${seq}_${extraIdx}_${suffix}` : `${prefix}_${seq}_${extraIdx}`;
  if (!existingLogs.some((l) => l.id === base)) return base;
  let bump = 1;
  while (existingLogs.some((l) => l.id === `${base}_${bump}`)) {
    bump += 1;
  }
  return `${base}_${bump}`;
}

function primeToElement(prime: ElementalPrime): ElementType {
  switch (prime) {
    case 'oiled':
      return 'pyro';
    case 'frosted':
      return 'cryo';
    case 'charged':
      return 'volt';
    case 'corrupted':
      return 'void';
  }
}

interface VisualEventDraft {
  kind: CombatVisualEventKind;
  unitId: string;
  targetUnitId?: string;
  abilityId?: string;
  element?: ElementType;
  comboId?: ElementalComboId;
  fromX?: number;
  fromY?: number;
  toX: number;
  toY: number;
  damage?: number;
  shieldDamage?: number;
  healAmount?: number;
  shieldAmount?: number;
  isFlank?: boolean;
  isAoE?: boolean;
  isSplash?: boolean;
  appliedPrime?: ElementalPrime;
  stunApplied?: boolean;
  defeated?: boolean;
  label?: string;
}

function pushVisualEvent(
  events: CombatVisualEvent[],
  seq: number,
  stepIndex: number,
  turn: number,
  draft: VisualEventDraft
): void {
  const idx = events.length;
  const ev: CombatVisualEvent = {
    id: `ev_${seq}_${turn}_${stepIndex}_${idx}_${draft.kind}_${draft.unitId}`,
    seq,
    stepIndex,
    turn,
    kind: draft.kind,
    unitId: draft.unitId,
    toX: draft.toX,
    toY: draft.toY,
  };
  if (draft.targetUnitId !== undefined) ev.targetUnitId = draft.targetUnitId;
  if (draft.abilityId !== undefined) ev.abilityId = draft.abilityId;
  if (draft.element !== undefined) ev.element = draft.element;
  if (draft.comboId !== undefined) ev.comboId = draft.comboId;
  if (draft.fromX !== undefined) ev.fromX = draft.fromX;
  if (draft.fromY !== undefined) ev.fromY = draft.fromY;
  if (draft.damage !== undefined) ev.damage = draft.damage;
  if (draft.shieldDamage !== undefined) ev.shieldDamage = draft.shieldDamage;
  if (draft.healAmount !== undefined) ev.healAmount = draft.healAmount;
  if (draft.shieldAmount !== undefined) ev.shieldAmount = draft.shieldAmount;
  if (draft.isFlank !== undefined) ev.isFlank = draft.isFlank;
  if (draft.isAoE !== undefined) ev.isAoE = draft.isAoE;
  if (draft.isSplash !== undefined) ev.isSplash = draft.isSplash;
  if (draft.appliedPrime !== undefined) ev.appliedPrime = draft.appliedPrime;
  if (draft.stunApplied !== undefined) ev.stunApplied = draft.stunApplied;
  if (draft.defeated !== undefined) ev.defeated = draft.defeated;
  if (draft.label !== undefined) ev.label = draft.label;
  events.push(ev);
}

export const GRID_WIDTH = 6;
export const GRID_HEIGHT = 5;

export function manhattan(ax: number, ay: number, bx: number, by: number): number {
  return Math.abs(ax - bx) + Math.abs(ay - by);
}

export function getTileAt(tiles: BattlefieldTile[], x: number, y: number): BattlefieldTile | undefined {
  return tiles.find((t) => t.x === x && t.y === y);
}

export function getUnitAt(units: CombatUnit[], x: number, y: number): CombatUnit | undefined {
  return units.find((u) => u.hp > 0 && u.x === x && u.y === y);
}

export function getHeroCombatBonuses(campaign: CampaignState) {
  const role = CITIZEN_ROLES.find((r) => r.id === campaign.profile.roleId) ?? CITIZEN_ROLES[0];
  const companion = AI_COMPANIONS.find((c) => c.id === campaign.profile.companionId) ?? AI_COMPANIONS[0];

  const officeBonus = getActiveOfficeBonuses(campaign.currentOfficeId ?? 'aspirans');
  const mightBonus = Math.max(0, (campaign.characterStats?.might ?? 6) - 5);
  const resBonus = Math.max(0, (campaign.characterStats?.resilience ?? 6) - 5) * 3;
  const brawlBonus = Math.floor((campaign.civicSkills?.brawling ?? 0) / 2);

  let attack = role.bonusStats.attack + officeBonus.attackBonus + mightBonus + brawlBonus;
  let maxHp = role.bonusStats.maxHp + resBonus;
  let armor = role.bonusStats.armor;
  let comboBonusPct = companion.bonusStats.comboBonusPct;
  let highGroundBonusPct = 0;
  const unlockedAbilities: string[] = [];

  for (const sid of campaign.unlockedSkillIds) {
    const node = SKILL_TREE.find((s) => s.id === sid);
    if (!node) continue;
    if (node.statModifiers?.attack) attack += node.statModifiers.attack;
    if (node.statModifiers?.maxHp) maxHp += node.statModifiers.maxHp;
    if (node.statModifiers?.armor) armor += node.statModifiers.armor;
    if (node.statModifiers?.comboBonusPct) comboBonusPct += node.statModifiers.comboBonusPct;
    if (node.statModifiers?.highGroundBonusPct) highGroundBonusPct += node.statModifiers.highGroundBonusPct;
    if (node.unlocksAbilityId) unlockedAbilities.push(node.unlocksAbilityId);
  }

  for (const item of Object.values(campaign.equipped)) {
    if (!item) continue;
    if (item.bonuses.attack) attack += item.bonuses.attack;
    if (item.bonuses.maxHp) maxHp += item.bonuses.maxHp;
    if (item.bonuses.armor) armor += item.bonuses.armor;
    if (item.bonuses.comboBonusPct) comboBonusPct += item.bonuses.comboBonusPct;
  }

  return {
    role,
    companion,
    attack,
    maxHp,
    armor,
    moveRange: role.bonusStats.moveRange,
    comboBonusPct,
    highGroundBonusPct,
    unlockedAbilities,
  };
}

export function resolveElementalCombo(
  existingPrime: ElementalPrime | null,
  incomingElement: ElementType
): { comboId: ElementalComboId; name: string; multiplier: number; bonusEffect: string } | null {
  if (!existingPrime || incomingElement === 'physical') return null;

  if (
    (existingPrime === 'oiled' && incomingElement === 'volt') ||
    (existingPrime === 'charged' && incomingElement === 'pyro')
  ) {
    return {
      comboId: 'overload',
      name: 'OVERLOAD DETONATION',
      multiplier: 1.55,
      bonusEffect: '14 AoE blast damage to adjacent enemies',
    };
  }

  if (
    (existingPrime === 'frosted' && incomingElement === 'pyro') ||
    (existingPrime === 'oiled' && incomingElement === 'cryo')
  ) {
    return {
      comboId: 'thermal_shatter',
      name: 'THERMAL SHATTER',
      multiplier: 1.8,
      bonusEffect: 'Ignores 100% enemy armor',
    };
  }

  if (
    (existingPrime === 'charged' && incomingElement === 'cryo') ||
    (existingPrime === 'frosted' && incomingElement === 'volt')
  ) {
    return {
      comboId: 'superconduct',
      name: 'SUPERCONDUCT LOCK',
      multiplier: 1.45,
      bonusEffect: 'Stuns target for 1 turn',
    };
  }

  if (incomingElement === 'void') {
    return {
      comboId: 'lex_annihilation',
      name: 'LEX ANNIHILATION',
      multiplier: 1.5,
      bonusEffect: 'Shatters Shield & drains 50% damage as HP',
    };
  }

  return null;
}

export function isFlankingAttack(
  attacker: CombatUnit,
  target: CombatUnit,
  units: CombatUnit[]
): boolean {
  const allies = units.filter((u) => u.hp > 0 && u.faction === attacker.faction && u.id !== attacker.id);
  const allyAdjacent = allies.some((a) => manhattan(a.x, a.y, target.x, target.y) <= 1);
  if (allyAdjacent) return true;
  // Attacking from behind enemy's facing vector
  if (target.facing === 'left' && attacker.x > target.x) return true;
  if (target.facing === 'right' && attacker.x < target.x) return true;
  return false;
}

export interface AttackPreview {
  damage: number;
  highGround: boolean;
  highGroundBonusPct: number;
  flanking: boolean;
  inCover: boolean;
  exposed: boolean;
  buffed: boolean;
  combo: ReturnType<typeof resolveElementalCombo>;
  effectiveRange: number;
}

export function computeAttackPreview(
  attacker: CombatUnit,
  target: CombatUnit,
  ability: CombatAbility,
  state: CombatState,
  comboBonusPct: number = 0,
  heroHighGroundBonusPct: number = 0
): AttackPreview {
  const attackerTile = getTileAt(state.tiles, attacker.x, attacker.y);
  const targetTile = getTileAt(state.tiles, target.x, target.y);

  const highGround = attackerTile?.terrain === 'high_ground';
  const highGroundBonusPct = attacker.id === 'hero' ? heroHighGroundBonusPct : 0;
  const effectiveRange = ability.range + (highGround ? 1 : 0);
  const flanking = isFlankingAttack(attacker, target, state.units);
  const inCover =
    targetTile?.terrain === 'ruins' && manhattan(attacker.x, attacker.y, target.x, target.y) > 1;
  const exposed = state.exposedEnemyIds.includes(target.id);
  const buffed = attacker.faction === 'player' && state.companionBuffActive;

  // Environmental terrain primes count as implicit primes if target stands on them
  let effectivePrime = target.prime;
  if (!effectivePrime && targetTile?.terrain === 'oil_trench') effectivePrime = 'oiled';
  if (!effectivePrime && targetTile?.terrain === 'aether_conduit') effectivePrime = 'charged';

  const combo = resolveElementalCombo(effectivePrime, ability.element);

  let raw = ability.baseDamage + Math.round(attacker.attack * 0.45);
  if (highGround) raw *= 1.25 * (1 + highGroundBonusPct / 100);
  if (flanking) raw *= 1.35;
  if (inCover) raw *= 0.7;
  if (exposed) raw *= 1.25;
  if (buffed) raw *= 1.25;
  if (attackerTile?.terrain === 'aether_conduit' && ability.element === 'volt') raw *= 1.2;

  if (combo) {
    raw *= combo.multiplier * (1 + comboBonusPct / 100);
  }

  const ignoreArmor = combo?.comboId === 'thermal_shatter';
  const mitigated = ignoreArmor ? raw : Math.max(4, raw - target.armor);

  return {
    damage: Math.round(mitigated),
    highGround,
    highGroundBonusPct,
    flanking,
    inCover,
    exposed,
    buffed,
    combo,
    effectiveRange,
  };
}

export function getReachableTiles(unit: CombatUnit, state: CombatState): Array<{ x: number; y: number }> {
  if (unit.hasMoved || unit.stunned || unit.hp <= 0) return [];
  const visited = new Set<string>([`${unit.x},${unit.y}`]);
  const queue: Array<{ x: number; y: number; dist: number }> = [{ x: unit.x, y: unit.y, dist: 0 }];
  const reachable: Array<{ x: number; y: number }> = [];

  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (cur.dist >= unit.moveRange) continue;
    for (const [dx, dy] of dirs) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      if (nx < 0 || nx >= state.width || ny < 0 || ny >= state.height) continue;
      const key = `${nx},${ny}`;
      if (visited.has(key)) continue;
      const tile = getTileAt(state.tiles, nx, ny);
      if (!tile || tile.terrain === 'barricade') continue;
      if (getUnitAt(state.units, nx, ny)) continue;
      visited.add(key);
      reachable.push({ x: nx, y: ny });
      queue.push({ x: nx, y: ny, dist: cur.dist + 1 });
    }
  }
  return reachable;
}

function buildTerrainMap(missionType: MissionType): BattlefieldTile[] {
  const layout: TerrainType[][] =
    missionType === 'assassination'
      ? [
          ['stone', 'high_ground', 'stone', 'ruins', 'high_ground', 'stone'],
          ['stone', 'stone', 'barricade', 'oil_trench', 'stone', 'ruins'],
          ['aether_conduit', 'stone', 'stone', 'stone', 'barricade', 'stone'],
          ['stone', 'ruins', 'oil_trench', 'aether_conduit', 'stone', 'stone'],
          ['high_ground', 'stone', 'stone', 'ruins', 'stone', 'high_ground'],
        ]
      : [
          ['high_ground', 'stone', 'ruins', 'stone', 'high_ground', 'stone'],
          ['stone', 'oil_trench', 'barricade', 'stone', 'ruins', 'stone'],
          ['stone', 'stone', 'aether_conduit', 'oil_trench', 'barricade', 'stone'],
          ['ruins', 'stone', 'stone', 'aether_conduit', 'stone', 'high_ground'],
          ['stone', 'high_ground', 'stone', 'ruins', 'stone', 'stone'],
        ];

  const tiles: BattlefieldTile[] = [];
  for (let y = 0; y < GRID_HEIGHT; y++) {
    for (let x = 0; x < GRID_WIDTH; x++) {
      tiles.push({ x, y, terrain: layout[y][x] });
    }
  }
  return tiles;
}

function computeEnemyIntents(units: CombatUnit[], tiles: BattlefieldTile[]): CombatUnit[] {
  const players = units.filter((u) => u.faction === 'player' && u.hp > 0);
  if (players.length === 0) return units;

  return units.map((u) => {
    if (u.faction !== 'enemy' || u.hp <= 0) return u;
    if (u.stunned) {
      return {
        ...u,
        intent: {
          label: 'STUNNED (Recovers Next Turn)',
          targetX: u.x,
          targetY: u.y,
          expectedDamage: 0,
          element: 'physical',
        },
      };
    }

    const nearest = [...players].sort(
      (a, b) => manhattan(u.x, u.y, a.x, a.y) - manhattan(u.x, u.y, b.x, b.y)
    )[0];

    const tile = getTileAt(tiles, u.x, u.y);
    const hgMult = tile?.terrain === 'high_ground' ? 1.2 : 1;

    if (u.archetype === 'regulator') {
      return {
        ...u,
        intent: {
          label: 'Compliance Purge (Volt Audit)',
          targetX: nearest.x,
          targetY: nearest.y,
          expectedDamage: Math.round(u.attack * 1.15 * hgMult),
          element: 'volt',
        },
      };
    }
    if (u.archetype === 'turret') {
      return {
        ...u,
        intent: {
          label: 'Siege Mortar Barrage (AoE)',
          targetX: nearest.x,
          targetY: nearest.y,
          expectedDamage: Math.round(u.attack * 0.95),
          element: 'pyro',
          isAoe: true,
        },
      };
    }
    if (u.archetype === 'sniper') {
      return {
        ...u,
        intent: {
          label: 'Audit Killshot (Ranged)',
          targetX: nearest.x,
          targetY: nearest.y,
          expectedDamage: Math.round(u.attack * 1.1 * hgMult),
          element: 'physical',
        },
      };
    }
    return {
      ...u,
      intent: {
        label: 'Shield Bash & Advance',
        targetX: nearest.x,
        targetY: nearest.y,
        expectedDamage: Math.round(u.attack * 0.9),
        element: 'physical',
      },
    };
  });
}

export function analyzeTacticalBoard(
  state: CombatState,
  companionId: CampaignState['profile']['companionId']
): TacticalAdvice {
  const compDef = AI_COMPANIONS.find((c) => c.id === companionId) ?? AI_COMPANIONS[0];
  const players = state.units.filter((u) => u.faction === 'player' && u.hp > 0);
  const enemies = state.units.filter((u) => u.faction === 'enemy' && u.hp > 0);

  if (players.length === 0 || enemies.length === 0) {
    return {
      headline: 'Engagement Concluded',
      reasoning: 'Battlefield telemetry stabilized. Awaiting your next sovereign command.',
      lexClause: compDef.lexQuote,
      recommendedUnitId: 'hero',
      isComboOpportunity: false,
      suggestedBuffLabel: 'Targeting Lock',
    };
  }

  // Priority target (Chief Regulator or primed enemy or lowest HP)
  const priorityEnemy =
    enemies.find((e) => e.archetype === 'regulator') ??
    enemies.find((e) => e.prime !== null) ??
    [...enemies].sort((a, b) => a.hp - b.hp)[0];

  // 1. Check immediate Elemental Combo detonation
  for (const unit of players) {
    if (unit.ap <= 0 || unit.stunned) continue;
    for (const abId of unit.abilityIds) {
      const ab = COMBAT_ABILITIES[abId];
      if (!ab || ab.apCost > unit.ap || ab.baseDamage <= 0) continue;
      for (const enemy of enemies) {
        const preview = computeAttackPreview(unit, enemy, ab, state, compDef.bonusStats.comboBonusPct);
        if (preview.combo && manhattan(unit.x, unit.y, enemy.x, enemy.y) <= preview.effectiveRange) {
          return {
            headline: `Detonate ${preview.combo.name} on ${enemy.name}!`,
            reasoning: `Cast ${ab.name} with ${unit.name} against ${enemy.name} at (${enemy.x},${enemy.y}) for ~${preview.damage} DMG (${preview.combo.bonusEffect}).`,
            lexClause: compDef.lexQuote,
            recommendedUnitId: unit.id,
            recommendedAbilityId: ab.id,
            highlightTarget: { x: enemy.x, y: enemy.y },
            isComboOpportunity: true,
            vulnerabilityTargetId: enemy.id,
            suggestedBuffLabel: `Expose ${enemy.name} (+25% DMG)`,
          };
        }
      }
    }
  }

  // 2. Check High Ground move opportunity for hero
  const hero = players.find((p) => p.id === 'hero') ?? players[0];
  if (!hero.hasMoved) {
    const reachable = getReachableTiles(hero, state);
    const highGroundTile = reachable.find((pos) => getTileAt(state.tiles, pos.x, pos.y)?.terrain === 'high_ground');
    if (highGroundTile) {
      return {
        headline: `Seize High Ground Rampart at (${highGroundTile.x}, ${highGroundTile.y})`,
        reasoning: `Elevating ${hero.name} grants +25% damage and +1 range before priming ${priorityEnemy.name} for an Elemental Combo.`,
        lexClause: compDef.lexQuote,
        recommendedUnitId: hero.id,
        highlightMove: highGroundTile,
        highlightTarget: { x: priorityEnemy.x, y: priorityEnemy.y },
        isComboOpportunity: false,
        vulnerabilityTargetId: priorityEnemy.id,
        suggestedBuffLabel: `Lock Target: ${priorityEnemy.name}`,
      };
    }
  }

  // 3. Suggest priming priority enemy with AI Companion or Hero
  const actingUnit = players.find((u) => u.ap > 0) ?? hero;
  const primeAbility = actingUnit.abilityIds
    .map((id) => COMBAT_ABILITIES[id])
    .find((ab) => ab && ab.apCost <= actingUnit.ap && ab.appliesPrime);

  return {
    headline: `Prime ${priorityEnemy.name} for Combo Detonation`,
    reasoning: primeAbility
      ? `Use ${actingUnit.name}'s ${primeAbility.name} to apply ${primeAbility.appliesPrime?.toUpperCase()}, then detonate with your partner's elemental skill.`
      : `Reposition to flank ${priorityEnemy.name} (+35% Crit) or end turn to refresh AP.`,
    lexClause: compDef.lexQuote,
    recommendedUnitId: actingUnit.id,
    recommendedAbilityId: primeAbility?.id,
    highlightTarget: { x: priorityEnemy.x, y: priorityEnemy.y },
    isComboOpportunity: false,
    vulnerabilityTargetId: priorityEnemy.id,
    suggestedBuffLabel: `Expose ${priorityEnemy.name}`,
  };
}

export function createCombatEncounter(
  nation: NationState,
  missionType: MissionType,
  campaign: CampaignState,
  options?: {
    swarmId?: string | null;
    bonusDinarii?: number;
    spectator?: boolean;
    spectatorBout?: SpectatorBout;
  }
): CombatState {
  const isSpectator = options?.spectator ?? false;
  const bonuses = getHeroCombatBonuses(campaign);
  const tiles = buildTerrainMap(missionType);

  const heroAbilityIds = [
    'bolter_shot',
    'promethium_igniter',
    'cryo_sanction',
    bonuses.unlockedAbilities.includes('orbital_lance')
      ? 'orbital_lance'
      : bonuses.role.signatureAbilityId,
  ];

  const companionAbilityIds = [
    'aether_arc',
    bonuses.companion.id === 'logician' ? 'stasis_proof' : 'umbra_breach',
    'praetorian_ward',
    ...(bonuses.unlockedAbilities.includes('lex_annihilate_decree') ? ['lex_annihilate_decree'] : []),
  ];

  const startingShield = bonuses.companion.id === 'logician' ? 16 : 6;
  const powerScale = Math.max(1, nation.garrisonPower);
  const regFactor = Math.round(nation.regulatoryGrip / 35);
  // Leveling grants the sovereign more Action Points (2 at level 1, +1 per 3 levels, capped at 6).
  const heroMaxAp = Math.min(6, 2 + Math.floor(campaign.level / 3));

  const heroUnit: CombatUnit = {
    id: 'hero',
    name: campaign.profile.name,
    faction: 'player',
    roleTag: bonuses.role.name,
    visualArchetype: 'sovereign',
    gender: campaign.profile.gender,
    x: 0,
    y: 2,
    hp: bonuses.maxHp,
    maxHp: bonuses.maxHp,
    shield: startingShield,
    ap: heroMaxAp,
    maxAp: heroMaxAp,
    attack: bonuses.attack,
    armor: bonuses.armor,
    moveRange: bonuses.moveRange,
    hasMoved: false,
    prime: null,
    stunned: false,
    abilityIds: Array.from(new Set(heroAbilityIds)),
    facing: 'right',
  };

  const companionUnit: CombatUnit = {
    id: 'companion',
    name: bonuses.companion.codeName,
    faction: 'player',
    controller: 'npc',
    roleTag: bonuses.companion.councilOrder,
    visualArchetype: bonuses.companion.id,
    x: 1,
    y: 3,
    hp: bonuses.companion.bonusStats.maxHp,
    maxHp: bonuses.companion.bonusStats.maxHp,
    shield: 12,
    ap: 2,
    maxAp: 2,
    attack: bonuses.companion.bonusStats.attack,
    armor: 4,
    moveRange: 3,
    hasMoved: false,
    prime: null,
    stunned: false,
    abilityIds: Array.from(new Set(companionAbilityIds)),
    facing: 'right',
  };

  const enemies: CombatUnit[] =
    missionType === 'vetting_duel'
      ? [
          {
            id: 'enemy_proctor',
            name: 'Examinator-III (Vetting Proctor)',
            faction: 'enemy',
            roleTag: 'Gladiatorum Sodalitas Arbiter',
            archetype: 'enforcer',
            visualArchetype: 'examinator',
            x: 4,
            y: 2,
            hp: 58,
            maxHp: 58,
            shield: 8,
            ap: 2,
            maxAp: 2,
            attack: 13,
            armor: 3,
            moveRange: 2,
            hasMoved: false,
            prime: 'charged',
            stunned: false,
            abilityIds: [],
            facing: 'left',
          },
          {
            id: 'enemy_aspirant',
            name: 'Arena Sparring Automaton',
            faction: 'enemy',
            roleTag: 'Regula Octava Trial Construct',
            archetype: 'sniper',
            visualArchetype: 'infiltrator',
            x: 4,
            y: 0,
            hp: 36,
            maxHp: 36,
            shield: 0,
            ap: 2,
            maxAp: 2,
            attack: 11,
            armor: 2,
            moveRange: 2,
            hasMoved: false,
            prime: 'oiled',
            stunned: false,
            abilityIds: [],
            facing: 'left',
          },
        ]
      : missionType === 'brawl'
        ? [
            {
              id: 'enemy_brawler_1',
              name: 'Dockyard Enforcer Captain',
              faction: 'enemy',
              roleTag: 'Under-Forum Brawler',
              archetype: 'enforcer',
              visualArchetype: 'barbarian_warlord',
              x: 3,
              y: 2,
              hp: 52,
              maxHp: 52,
              shield: 6,
              ap: 2,
              maxAp: 2,
              attack: 14,
              armor: 3,
              moveRange: 2,
              hasMoved: false,
              prime: 'oiled',
              stunned: false,
              abilityIds: [],
              facing: 'left',
            },
            {
              id: 'enemy_brawler_2',
              name: 'Alley Knuckle-Bruiser',
              faction: 'enemy',
              roleTag: 'Street Fighter',
              archetype: 'enforcer',
              visualArchetype: 'barbarian_raider',
              x: 4,
              y: 3,
              hp: 40,
              maxHp: 40,
              shield: 0,
              ap: 2,
              maxAp: 2,
              attack: 12,
              armor: 2,
              moveRange: 3,
              hasMoved: false,
              prime: null,
              stunned: false,
              abilityIds: [],
              facing: 'left',
            },
          ]
        : missionType === 'gladiator_games' || missionType === 'arena_trial'
          ? [
              {
                id: 'enemy_murmillo',
                name: 'Murmillo Arena Champion',
                faction: 'enemy',
                roleTag: 'Roman Heavy Gladiator',
                archetype: 'enforcer',
                visualArchetype: 'murmillo',
                x: 4,
                y: 2,
                hp: 68 + campaign.gladiatorWins * 8,
                maxHp: 68 + campaign.gladiatorWins * 8,
                shield: 12,
                ap: 2,
                maxAp: 2,
                attack: 16 + campaign.gladiatorWins,
                armor: 5,
                moveRange: 2,
                hasMoved: false,
                prime: 'charged',
                stunned: false,
                abilityIds: [],
                facing: 'left',
              },
              {
                id: 'enemy_retiarius',
                name: 'Retiarius Trident-Master',
                faction: 'enemy',
                roleTag: 'Net & Trident Gladiator',
                archetype: 'sniper',
                visualArchetype: 'retiarius',
                x: 5,
                y: 0,
                hp: 46 + campaign.gladiatorWins * 6,
                maxHp: 46 + campaign.gladiatorWins * 6,
                shield: 0,
                ap: 2,
                maxAp: 2,
                attack: 15 + campaign.gladiatorWins,
                armor: 2,
                moveRange: 3,
                hasMoved: false,
                prime: 'oiled',
                stunned: false,
                abilityIds: [],
                facing: 'left',
              },
              {
                id: 'enemy_arena_lion',
                name: 'Caspian Arena Lion',
                faction: 'enemy',
                roleTag: 'Venatio Wild Beast',
                archetype: 'enforcer',
                beastArchetype: 'arena_lion',
                x: 4,
                y: 4,
                hp: 56 + campaign.gladiatorWins * 6,
                maxHp: 56 + campaign.gladiatorWins * 6,
                shield: 0,
                ap: 2,
                maxAp: 2,
                attack: 18 + campaign.gladiatorWins,
                armor: 2,
                moveRange: 3,
                hasMoved: false,
                prime: null,
                stunned: false,
                abilityIds: [],
                facing: 'left',
              },
              ...(missionType === 'gladiator_games'
                ? ([
              {
                id: 'enemy_praetorian',
                name: 'Praetoria Sentinel',
                faction: 'enemy',
                roleTag: 'Arena Praetorian',
                archetype: 'enforcer',
                visualArchetype: 'praetorian',
                gender: 'female',
                x: 5,
                y: 2,
                hp: 9 + campaign.gladiatorWins * 2,
                maxHp: 9 + campaign.gladiatorWins * 2,
                shield: 0,
                ap: 2,
                maxAp: 2,
                attack: 0 + campaign.gladiatorWins,
                armor: 0,
                moveRange: 3,
                hasMoved: false,
                prime: null,
                stunned: false,
                abilityIds: [],
                facing: 'left',
              },
              {
                id: 'enemy_barbarian',
                name: 'Barbarian Warlord',
                faction: 'enemy',
                roleTag: 'Arena Barbarian Warlord',
                archetype: 'enforcer',
                visualArchetype: 'barbarian_warlord',
                gender: 'male',
                x: 5,
                y: 3,
                hp: 9 + campaign.gladiatorWins * 2,
                maxHp: 9 + campaign.gladiatorWins * 2,
                shield: 0,
                ap: 2,
                maxAp: 2,
                attack: 0 + campaign.gladiatorWins,
                armor: 0,
                moveRange: 3,
                hasMoved: false,
                prime: null,
                stunned: false,
                abilityIds: [],
                facing: 'left',
              },
                ] as CombatUnit[])
                : []),
            ]
        : missionType === 'assassination'
          ? [
              {
                id: 'enemy_regulator',
                name: nation.regulatorName,
                faction: 'enemy',
                roleTag: 'Chief Regulator',
                archetype: 'regulator',
                visualArchetype: 'rival_hologram',
                x: 5,
                y: 2,
                hp: 68 + powerScale * 10,
                maxHp: 68 + powerScale * 10,
                shield: 14 + regFactor * 5,
                ap: 2,
                maxAp: 2,
                attack: 16 + powerScale * 2,
                armor: 5 + regFactor,
                moveRange: 2,
                hasMoved: false,
                prime: 'charged',
                stunned: false,
                abilityIds: [],
                facing: 'left',
              },
              {
                id: 'enemy_enforcer',
                name: 'Compliance Enforcer',
                faction: 'enemy',
                roleTag: 'Shielded Frontline',
                archetype: 'enforcer',
                visualArchetype: 'praetorian',
                x: 4,
                y: 2,
                hp: 48 + powerScale * 6,
                maxHp: 48 + powerScale * 6,
                shield: 10,
                ap: 2,
                maxAp: 2,
                attack: 13 + powerScale,
                armor: 6,
                moveRange: 2,
                hasMoved: false,
                prime: null,
                stunned: false,
                abilityIds: [],
                facing: 'left',
              },
              {
                id: 'enemy_sniper',
                name: 'Audit Marksman',
                faction: 'enemy',
                roleTag: 'High-Ground Kiter',
                archetype: 'sniper',
                visualArchetype: 'infiltrator',
                x: 4,
                y: 0,
                hp: 38 + powerScale * 5,
                maxHp: 38 + powerScale * 5,
                shield: 0,
                ap: 2,
                maxAp: 2,
                attack: 15 + powerScale,
                armor: 2,
                moveRange: 3,
                hasMoved: false,
                prime: null,
                stunned: false,
                abilityIds: [],
                facing: 'left',
              },
            ]
          : [
          {
            id: 'enemy_enforcer_1',
            name: 'Bastion Enforcer',
            faction: 'enemy',
            roleTag: 'Shielded Vanguard',
            archetype: 'enforcer',
            visualArchetype: 'praetorian',
            x: 3,
            y: 1,
            hp: 52 + powerScale * 7,
            maxHp: 52 + powerScale * 7,
            shield: 12,
            ap: 2,
            maxAp: 2,
            attack: 14 + powerScale,
            armor: 6,
            moveRange: 2,
            hasMoved: false,
            prime: 'oiled',
            stunned: false,
            abilityIds: [],
            facing: 'left',
          },
          {
            id: 'enemy_turret',
            name: 'Regulatory Siege Turret',
            faction: 'enemy',
            roleTag: 'Area-Denial Automaton',
            archetype: 'turret',
            visualArchetype: 'turret',
            x: 5,
            y: 3,
            hp: 56 + powerScale * 7,
            maxHp: 56 + powerScale * 7,
            shield: 14,
            ap: 2,
            maxAp: 2,
            attack: 16 + powerScale,
            armor: 7,
            moveRange: 0,
            hasMoved: false,
            prime: null,
            stunned: false,
            abilityIds: [],
            facing: 'left',
          },
          {
            id: 'enemy_sniper_1',
            name: 'Rampart Marksman',
            faction: 'enemy',
            roleTag: 'Ranged Suppressor',
            archetype: 'sniper',
            visualArchetype: 'infiltrator',
            x: 4,
            y: 0,
            hp: 40 + powerScale * 5,
            maxHp: 40 + powerScale * 5,
            shield: 0,
            ap: 2,
            maxAp: 2,
            attack: 15 + powerScale,
            armor: 3,
            moveRange: 3,
            hasMoved: false,
            prime: null,
            stunned: false,
            abilityIds: [],
            facing: 'left',
          },
        ];

  // Ridicule bouts field their own opponent cards: wolves and a retiarius for
  // the asylum, hardened captors for the captives, and a Mädchen cadet for the
  // Unterkind's "first blood". When the player's own Mädchen takes the sand,
  // the Unterkind victim faces her alone.
  if (isSpectator && options?.spectatorBout) {
    const bout = options.spectatorBout;
    const boutVictims = bout.victims ?? [];
    if (bout.fighter.kind === 'madchen' && (boutVictims.length > 0 || bout.victim)) {
      // First blood used to fall in 7.8s — half a house card — because a 26 hp
      // branded child met a freshly graduated Mädchen's 22 attack. Field him as
      // a cornered but dangerous opponent: 52 hp at 22 attack, then scale hp
      // with her live attack so tutoring and combat levels cannot shorten the
      // set-piece below the house card's ~15.6s. His reward and identity stay
      // untouched; this is the only first-blood opponent with these numbers.
      const heir = campaign.dynasty.heirs.find((h) => h.id === (bout.fighter.heirId ?? bout.fighter.id));
      const live = heir ? getFighterCombatStats(campaign, 'child', heir.id) : null;
      const gear = heir ? arenaWeaponForFighter(campaign, 'child', heir.id) : null;
      const attack = Math.max(1, (live?.attack ?? 14) + (gear?.attackBonus ?? 0));
      const firstBloodHp = Math.max(52, Math.ceil(attack * 2.36));
      // Wave 118 — the lone First Blood opponent was a flat 10 attack (a paper
      // tiger next to her 22+): now he hits for twice her live attack and a
      // margin more, so the rite costs her blood. His 52+ hp still scales with
      // her attack to keep the ~15.6s house card. Only this one opponent (the
      // rite packs below keep their own authored numbers).
      const firstBloodAttack = Math.ceil(attack * 2) + 2;
      if (boutVictims.length > 0) {
        // Wave 105 — a named rite bout fields its whole victim set: Second
        // Blood is the Mädchen vs two Unterkind; Third Blood adds the arena
        // beast to three Unterkind. Each Unterkind is lighter than the lone
        // First Blood opponent (so 2-vs-1 is a fight, not a formality), and
        // their combined hp still scales with her live attack.
        const unterkindVictims = boutVictims.filter((v) => v.kind === 'unterkind');
        const beastVictims = boutVictims.filter((v) => v.kind === 'beast');
        // A Third Blood pack is four bodies: one beast plus three Unterkind.
        // The arena show's minimum hit is 3 whatever the attacker's attack, so
        // four foes chip 12 hp a cycle — the pack must be much lighter than a
        // Second Blood pair or the lone girl falls in ~8s. Both halves scale
        // with her live attack so tutoring cannot make the set-piece trivial.
        const thirdBlood = beastVictims.length > 0;
        const perUnterkindHp = thirdBlood
          ? Math.max(12, Math.ceil(firstBloodHp * 0.27))
          : Math.max(30, Math.ceil((firstBloodHp * 1.05) / Math.max(1, unterkindVictims.length)));
        const riteUnits: CombatUnit[] = [];
        unterkindVictims.forEach((v, i) => {
          riteUnits.push({
            id: `enemy_bout_unterkind_${i + 1}`,
            name: v.name,
            faction: 'enemy',
            roleTag: 'Unterkind Branded Child',
            archetype: 'enforcer',
            visualArchetype: 'heir',
            gender: v.gender ?? 'male',
            x: 4 + (i % 2),
            y: 1 + ((i * 2) % 4),
            hp: perUnterkindHp,
            maxHp: perUnterkindHp,
            shield: 0,
            ap: 2,
            maxAp: 2,
            attack: 10,
            armor: 0,
            moveRange: 2,
            hasMoved: false,
            prime: null,
            stunned: false,
            abilityIds: [],
            facing: 'left',
          });
        });
        beastVictims.forEach((v, i) => {
          const beastHp = Math.max(24, Math.ceil(firstBloodHp * 0.54));
          riteUnits.push({
            id: `enemy_bout_beast_${i + 1}`,
            name: v.name,
            faction: 'enemy',
            roleTag: 'Arena Rite Beast',
            archetype: 'enforcer',
            beastArchetype: 'dire_wolf',
            x: 4,
            y: 2,
            hp: beastHp,
            maxHp: beastHp,
            shield: 0,
            ap: 2,
            maxAp: 2,
            attack: 14,
            armor: 2,
            moveRange: 3,
            hasMoved: false,
            prime: null,
            stunned: false,
            abilityIds: [],
            facing: 'left',
          });
        });
        enemies.splice(0, enemies.length, ...riteUnits);
      } else if (bout.victim) {
      enemies.splice(0, enemies.length, {
        id: 'enemy_bout_unterkind',
        name: bout.victim.name,
        faction: 'enemy',
        roleTag: 'Unterkind Branded Child',
        archetype: 'enforcer',
        visualArchetype: 'heir',
        gender: bout.victim.gender ?? 'male',
        x: 4,
        y: 2,
        hp: firstBloodHp,
        maxHp: firstBloodHp,
        shield: 0,
        ap: 2,
        maxAp: 2,
        attack: firstBloodAttack,
        armor: 0,
        moveRange: 2,
        hasMoved: false,
        prime: null,
        stunned: false,
        abilityIds: [],
        facing: 'left',
      });
      }
    } else {
      const boutOpponents: Record<SpectatorBout['category'], CombatUnit[]> = {
      monstrum_match: [
        {
          id: 'enemy_bout_chimera_1',
          name: 'Chimeric Arena Horror',
          faction: 'enemy',
          roleTag: 'Monstrum Spectacle Beast',
          archetype: 'enforcer',
          beastArchetype: 'dire_wolf',
          x: 4,
          y: 2,
          hp: 60,
          maxHp: 60,
          shield: 0,
          ap: 2,
          maxAp: 2,
          attack: 15,
          armor: 2,
          moveRange: 3,
          hasMoved: false,
          prime: null,
          stunned: false,
          abilityIds: [],
          facing: 'left',
        },
      ],
      ludi_asyli: [
        {
          id: 'enemy_bout_wolf_1',
          name: 'Starved Arena Wolf',
          faction: 'enemy',
          roleTag: 'Asylum Spectacle Beast',
          archetype: 'enforcer',
          beastArchetype: 'dire_wolf',
          x: 4,
          y: 2,
          hp: 30,
          maxHp: 30,
          shield: 0,
          ap: 2,
          maxAp: 2,
          attack: 13,
          armor: 1,
          moveRange: 3,
          hasMoved: false,
          prime: null,
          stunned: false,
          abilityIds: [],
          facing: 'left',
        },
        {
          id: 'enemy_bout_wolf_2',
          name: 'Ravenous Dire Wolf',
          faction: 'enemy',
          roleTag: 'Asylum Spectacle Beast',
          archetype: 'enforcer',
          beastArchetype: 'dire_wolf',
          x: 5,
          y: 1,
          hp: 30,
          maxHp: 30,
          shield: 0,
          ap: 2,
          maxAp: 2,
          attack: 13,
          armor: 1,
          moveRange: 3,
          hasMoved: false,
          prime: null,
          stunned: false,
          abilityIds: [],
          facing: 'left',
        },
        {
          id: 'enemy_bout_retiarius',
          name: 'The Retiarius',
          faction: 'enemy',
          roleTag: 'Net & Trident Gladiator',
          archetype: 'sniper',
          visualArchetype: 'retiarius',
          x: 5,
          y: 4,
          hp: 44,
          maxHp: 44,
          shield: 0,
          ap: 2,
          maxAp: 2,
          attack: 13,
          armor: 2,
          moveRange: 3,
          hasMoved: false,
          prime: 'oiled',
          stunned: false,
          abilityIds: [],
          facing: 'left',
        },
      ],
      captivi_arena: [
        {
          id: 'enemy_bout_champion',
          name: 'Barbarian Champion',
          faction: 'enemy',
          roleTag: 'Captive Games Warlord',
          archetype: 'enforcer',
          visualArchetype: 'barbarian_warlord',
          x: 4,
          y: 2,
          hp: 56,
          maxHp: 56,
          shield: 6,
          ap: 2,
          maxAp: 2,
          attack: 15,
          armor: 4,
          moveRange: 2,
          hasMoved: false,
          prime: 'charged',
          stunned: false,
          abilityIds: [],
          facing: 'left',
        },
        {
          id: 'enemy_bout_rival',
          name: 'Rival Captive',
          faction: 'enemy',
          roleTag: 'Involuntary Gladiator',
          archetype: 'enforcer',
          visualArchetype: 'barbarian_raider',
          x: 5,
          y: 0,
          hp: 44,
          maxHp: 44,
          shield: 0,
          ap: 2,
          maxAp: 2,
          attack: 13,
          armor: 2,
          moveRange: 3,
          hasMoved: false,
          prime: null,
          stunned: false,
          abilityIds: [],
          facing: 'left',
        },
        {
          id: 'enemy_bout_executor',
          name: 'The Executor',
          faction: 'enemy',
          roleTag: 'Arena Executioner',
          archetype: 'enforcer',
          visualArchetype: 'murmillo',
          x: 4,
          y: 4,
          hp: 58,
          maxHp: 58,
          shield: 10,
          ap: 2,
          maxAp: 2,
          attack: 16,
          armor: 5,
          moveRange: 2,
          hasMoved: false,
          prime: null,
          stunned: false,
          abilityIds: [],
          facing: 'left',
        },
      ],
      unterkind_practice: [
        {
          id: 'enemy_bout_madchen',
          name: 'Mädchen Cadet',
          faction: 'enemy',
          roleTag: 'Atlantis Mädchen Elite Cadet',
          archetype: 'enforcer',
          visualArchetype: 'heir',
          gender: 'female',
          x: 4,
          y: 2,
          hp: 40,
          maxHp: 40,
          shield: 6,
          ap: 2,
          maxAp: 2,
          attack: 14,
          armor: 3,
          moveRange: 3,
          hasMoved: false,
          prime: 'frosted',
          stunned: false,
          abilityIds: [],
          facing: 'left',
        },
        {
          id: 'enemy_bout_retiarius',
          name: 'Retiarius Trident-Master',
          faction: 'enemy',
          roleTag: 'Net & Trident Gladiator',
          archetype: 'sniper',
          visualArchetype: 'retiarius',
          x: 5,
          y: 0,
          hp: 44,
          maxHp: 44,
          shield: 0,
          ap: 2,
          maxAp: 2,
          attack: 13,
          armor: 2,
          moveRange: 3,
          hasMoved: false,
          prime: 'oiled',
          stunned: false,
          abilityIds: [],
          facing: 'left',
        },
      ],
      poultry_spectacle: [
        {
          id: 'enemy_bout_cockerel_1',
          name: 'Starved Cockerel',
          faction: 'enemy',
          roleTag: 'Gallinaceous Spectacle Fowl',
          archetype: 'enforcer',
          beastArchetype: 'household_hound',
          beastColors: { furColor: 0xb23a2a, bardingColor: 0xd4a44a, eyeColor: 0xffd24a, scale: 0.42 },
          x: 4,
          y: 2,
          hp: 16,
          maxHp: 16,
          shield: 0,
          ap: 2,
          maxAp: 2,
          attack: 7,
          armor: 0,
          moveRange: 3,
          hasMoved: false,
          prime: null,
          stunned: false,
          abilityIds: [],
          facing: 'left',
        },
        {
          id: 'enemy_bout_cockerel_2',
          name: 'Starved Cockerel',
          faction: 'enemy',
          roleTag: 'Gallinaceous Spectacle Fowl',
          archetype: 'enforcer',
          beastArchetype: 'household_hound',
          beastColors: { furColor: 0xb23a2a, bardingColor: 0xd4a44a, eyeColor: 0xffd24a, scale: 0.42 },
          x: 5,
          y: 1,
          hp: 16,
          maxHp: 16,
          shield: 0,
          ap: 2,
          maxAp: 2,
          attack: 7,
          armor: 0,
          moveRange: 3,
          hasMoved: false,
          prime: null,
          stunned: false,
          abilityIds: [],
          facing: 'left',
        },
        {
          id: 'enemy_bout_rooster',
          name: 'Battle-Fed Rooster',
          faction: 'enemy',
          roleTag: 'Gallinaceous Spectacle Fowl',
          archetype: 'enforcer',
          beastArchetype: 'household_hound',
          beastColors: { furColor: 0xc4452e, bardingColor: 0xd4a44a, eyeColor: 0xffe08a, scale: 0.58 },
          x: 4,
          y: 4,
          hp: 30,
          maxHp: 30,
          shield: 0,
          ap: 2,
          maxAp: 2,
          attack: 10,
          armor: 1,
          moveRange: 3,
          hasMoved: false,
          prime: 'oiled',
          stunned: false,
          abilityIds: [],
          facing: 'left',
        },
      ],
      beast_venatio: [
        {
          id: 'enemy_bout_wolf',
          name: 'Starved Arena Wolf',
          faction: 'enemy',
          roleTag: 'Venatio Spectacle Beast',
          archetype: 'enforcer',
          beastArchetype: 'dire_wolf',
          x: 4,
          y: 2,
          hp: 30,
          maxHp: 30,
          shield: 0,
          ap: 2,
          maxAp: 2,
          attack: 12,
          armor: 1,
          moveRange: 3,
          hasMoved: false,
          prime: null,
          stunned: false,
          abilityIds: [],
          facing: 'left',
        },
        {
          id: 'enemy_bout_lion',
          name: 'Wild Caspian Lion',
          faction: 'enemy',
          roleTag: 'Venatio Spectacle Beast',
          archetype: 'enforcer',
          beastArchetype: 'arena_lion',
          x: 5,
          y: 0,
          hp: 40,
          maxHp: 40,
          shield: 0,
          ap: 2,
          maxAp: 2,
          attack: 15,
          armor: 2,
          moveRange: 3,
          hasMoved: false,
          prime: null,
          stunned: false,
          abilityIds: [],
          facing: 'left',
        },
      ],
      child_ludus: [
        {
          id: 'enemy_bout_lion',
          name: 'Wild Caspian Lion',
          faction: 'enemy',
          roleTag: 'Venatio Spectacle Beast',
          archetype: 'enforcer',
          beastArchetype: 'arena_lion',
          x: 4,
          y: 2,
          hp: 40,
          maxHp: 40,
          shield: 0,
          ap: 2,
          maxAp: 2,
          attack: 15,
          armor: 2,
          moveRange: 3,
          hasMoved: false,
          prime: null,
          stunned: false,
          abilityIds: [],
          facing: 'left',
        },
      ],
      spouse_arena: [
        {
          id: 'enemy_bout_retiarius',
          name: 'The Retiarius',
          faction: 'enemy',
          roleTag: 'Net & Trident Gladiator',
          archetype: 'sniper',
          visualArchetype: 'retiarius',
          x: 4,
          y: 2,
          hp: 46,
          maxHp: 46,
          shield: 0,
          ap: 2,
          maxAp: 2,
          attack: 13,
          armor: 2,
          moveRange: 3,
          hasMoved: false,
          prime: 'oiled',
          stunned: false,
          abilityIds: [],
          facing: 'left',
        },
      ],
      slave_ludus: [
        {
          id: 'enemy_bout_murmillo',
          name: 'Murmillo Champion',
          faction: 'enemy',
          roleTag: 'Arena Shield Champion',
          archetype: 'enforcer',
          visualArchetype: 'murmillo',
          x: 4,
          y: 2,
          hp: 48,
          maxHp: 48,
          shield: 8,
          ap: 2,
          maxAp: 2,
          attack: 14,
          armor: 4,
          moveRange: 2,
          hasMoved: false,
          prime: null,
          stunned: false,
          abilityIds: [],
          facing: 'left',
        },
      ],
      pram_spectacle: [
        {
          id: 'enemy_bout_pram_wolf',
          name: 'Starved Arena Wolf',
          faction: 'enemy',
          roleTag: 'Gilded Pram Spectacle Beast',
          archetype: 'enforcer',
          beastArchetype: 'dire_wolf',
          x: 4,
          y: 2,
          hp: 30,
          maxHp: 30,
          shield: 0,
          ap: 2,
          maxAp: 2,
          attack: 12,
          armor: 1,
          moveRange: 3,
          hasMoved: false,
          prime: null,
          stunned: false,
          abilityIds: [],
          facing: 'left',
        },
        {
          id: 'enemy_bout_pram_lion',
          name: 'Wild Caspian Lion',
          faction: 'enemy',
          roleTag: 'Gilded Pram Spectacle Beast',
          archetype: 'enforcer',
          beastArchetype: 'arena_lion',
          x: 5,
          y: 0,
          hp: 40,
          maxHp: 40,
          shield: 0,
          ap: 2,
          maxAp: 2,
          attack: 15,
          armor: 2,
          moveRange: 3,
          hasMoved: false,
          prime: null,
          stunned: false,
          abilityIds: [],
          facing: 'left',
        },
      ],
      cruelty_match: [
        {
          id: 'enemy_bout_cruelty_executor',
          name: 'The Executor',
          faction: 'enemy',
          roleTag: 'Red Sand Executioner',
          archetype: 'enforcer',
          visualArchetype: 'murmillo',
          x: 4,
          y: 2,
          hp: 58,
          maxHp: 58,
          shield: 10,
          ap: 2,
          maxAp: 2,
          attack: 16,
          armor: 5,
          moveRange: 2,
          hasMoved: false,
          prime: null,
          stunned: false,
          abilityIds: [],
          facing: 'left',
        },
        {
          id: 'enemy_bout_cruelty_lion',
          name: 'Wild Caspian Lion',
          faction: 'enemy',
          roleTag: 'Red Sand Beast',
          archetype: 'enforcer',
          beastArchetype: 'arena_lion',
          x: 5,
          y: 0,
          hp: 40,
          maxHp: 40,
          shield: 0,
          ap: 2,
          maxAp: 2,
          attack: 15,
          armor: 2,
          moveRange: 3,
          hasMoved: false,
          prime: null,
          stunned: false,
          abilityIds: [],
          facing: 'left',
        },
      ],
      hybrid_spectacle: [
        {
          id: 'enemy_bout_colossus_murmillo',
          name: 'Murmillo Champion',
          faction: 'enemy',
          roleTag: 'Colossus Trial Gladiator',
          archetype: 'enforcer',
          visualArchetype: 'murmillo',
          x: 4,
          y: 2,
          hp: 52,
          maxHp: 52,
          shield: 8,
          ap: 2,
          maxAp: 2,
          attack: 15,
          armor: 4,
          moveRange: 2,
          hasMoved: false,
          prime: null,
          stunned: false,
          abilityIds: [],
          facing: 'left',
        },
        {
          id: 'enemy_bout_colossus_retiarius',
          name: 'Retiarius Trident-Master',
          faction: 'enemy',
          roleTag: 'Colossus Trial Gladiator',
          archetype: 'sniper',
          visualArchetype: 'retiarius',
          x: 5,
          y: 0,
          hp: 46,
          maxHp: 46,
          shield: 0,
          ap: 2,
          maxAp: 2,
          attack: 13,
          armor: 2,
          moveRange: 3,
          hasMoved: false,
          prime: 'oiled',
          stunned: false,
          abilityIds: [],
          facing: 'left',
        },
      ],
      };
      enemies.splice(0, enemies.length, ...boutOpponents[bout.category]);
    }
    // Multi-combatant cards: the player builds the opposing card. Every chosen
    // opponent becomes one CombatUnit with its own id and tile; nothing here
    // touches the single-fighter cards above.
    if (bout.opponents && bout.opponents.length > 0) {
      const count = Math.min(5, bout.opponents.length);
      const seen: Record<string, number> = {};
      let asylumSeats = 0;
      const built: CombatUnit[] = [];
      for (let i = 0; i < count; i += 1) {
        const kind = bout.opponents[i].kind;
        seen[kind] = (seen[kind] ?? 0) + 1;
        const y = Math.max(0, Math.min(4, Math.round(2 + (i - (count - 1) / 2) * 1.2)));
        const x = 4 + (i % 2);
        const common = {
          faction: 'enemy' as const,
          archetype: 'enforcer' as const,
          x,
          y,
          shield: 0,
          ap: 2,
          maxAp: 2,
          hasMoved: false,
          prime: null,
          stunned: false,
          abilityIds: [] as string[],
          facing: 'left' as const,
        };
        if (kind === 'asylum_wolf') {
          const inmate = campaign.asylumInmates?.[asylumSeats];
          asylumSeats += 1;
          built.push({
            ...common,
            id: `enemy_bout_asylum_wolf_${i + 1}`,
            name: inmate?.name?.trim() || 'Starved Asylum Wolf',
            roleTag: 'Asylum Spectacle Beast',
            beastArchetype: 'dire_wolf',
            hp: 30,
            maxHp: 30,
            attack: 13,
            armor: 1,
            moveRange: 3,
          });
        } else if (kind === 'arena_lion') {
          built.push({
            ...common,
            id: `enemy_bout_arena_lion_${i + 1}`,
            name: 'Wild Caspian Lion',
            roleTag: 'Venatio Spectacle Beast',
            beastArchetype: 'arena_lion',
            hp: 40,
            maxHp: 40,
            attack: 15,
            armor: 2,
            moveRange: 3,
          });
        } else if (kind === 'murmillo') {
          built.push({
            ...common,
            id: `enemy_bout_murmillo_${i + 1}`,
            name: 'Murmillo Champion',
            roleTag: 'Arena Shield Champion',
            visualArchetype: 'murmillo',
            hp: 48,
            maxHp: 48,
            shield: 8,
            attack: 14,
            armor: 4,
            moveRange: 2,
          });
        } else if (kind === 'retiarius') {
          built.push({
            ...common,
            id: `enemy_bout_retiarius_${i + 1}`,
            name: 'The Retiarius',
            roleTag: 'Net & Trident Gladiator',
            archetype: 'sniper' as const,
            visualArchetype: 'retiarius',
            hp: 46,
            maxHp: 46,
            attack: 13,
            armor: 2,
            moveRange: 3,
            prime: 'oiled' as const,
          });
        } else {
          built.push({
            ...common,
            id: `enemy_bout_barbarian_warlord_${i + 1}`,
            name: 'Barbarian Warlord',
            roleTag: 'Arena Barbarian Warlord',
            visualArchetype: 'barbarian_warlord',
            gender: 'male' as const,
            hp: 44,
            maxHp: 44,
            attack: 14,
            armor: 2,
            moveRange: 3,
          });
        }
      }
      for (const unit of built) {
        const copies = built.filter((u) => u.name === unit.name);
        if (copies.length > 1) {
          const nth = copies.indexOf(unit) + 1;
          unit.name = `${unit.name} ${['I', 'II', 'III', 'IV', 'V'][nth - 1]}`;
        }
      }
      enemies.splice(0, enemies.length, ...built);
    }
  }

  // Spectator engagements leave the sovereign in the stands: only the retinue
  // (beast, slave, battle ally, enlisted professionals) takes the field.
  // A ridicule bout instead puts a single involuntary fighter on the sand —
  // no retinue support at all.
  const alliedUnits: CombatUnit[] = isSpectator ? [] : [heroUnit, companionUnit];

  if (isSpectator && options?.spectatorBout) {
    const bout = options.spectatorBout;
    // The lead fighter plus any party chosen on a multi-combatant card. Party
    // members are household fighters only; each one becomes its own unit with
    // its own id (slave_<id>, ally_<id>, pet_<id>) beside the lead.
    const ownFighters = [bout.fighter, ...(bout.party ?? [])];
    for (let ownIndex = 0; ownIndex < ownFighters.length; ownIndex += 1) {
    const own = ownFighters[ownIndex];
    const alliedBefore = alliedUnits.length;
    if (own.kind === 'madchen') {
      // The player's own Mädchen takes the sand for her first kill.
      const heir = campaign.dynasty.heirs.find((h) => h.id === (own.heirId ?? own.id));
      if (heir) {
        const live = getFighterCombatStats(campaign, 'child', heir.id);
        const gear = arenaWeaponForFighter(campaign, 'child', heir.id);
        // Wave 105 — Third Blood fields four bodies against one girl. The
        // arena show's minimum hit is 3 whatever the attacker's attack, so a
        // 58 hp Mädchen fell in ~8s before the beast was ever added. The rite's
        // fever carries her through: a Third Blood bout fights with at least
        // 140 hp, while its victims stay scaled to her live attack. Simulated
        // from the real arena show: 18s victory at 8 hp, and a win at
        // tutoring 2/4/6 too.
        const thirdBloodBout = bout.bloodRite === 3 && (bout.victims?.length ?? 0) > 0;
        const herAttack = Math.max(1, (live?.attack ?? 14) + (gear?.attackBonus ?? 0));
        // Wave 118 — the lone First Blood opponent now hits for twice her live
        // attack + 2 (see the enemy card above), so the old 52-60 hp girl fell
        // in ~10s. The rite answers with a blood-fever floor scaled to her own
        // attack, the same way Third Blood carries her with 140 hp: simulated
        // from the real arena show, every tutorial tier wins at 15.5s or 14.3s
        // with 4-22 hp left (a near-death first kill, not a formality). The
        // rite packs keep their authored hp; only the lone First Blood bout
        // takes this floor.
        const firstBloodLone = (bout.victims?.length ?? 0) === 0 && !!bout.victim;
        const boutHp = thirdBloodBout
          ? Math.max(live?.maxHp ?? 52, 140)
          : firstBloodLone
            ? Math.max(live?.maxHp ?? 52, Math.ceil(herAttack * 5.5))
            : live?.maxHp ?? 52;
        alliedUnits.push({
          id: `ally_${heir.id}`,
          name: own.name,
          faction: 'player',
          controller: 'npc',
          roleTag: 'Atlantis Mädchen',
          visualArchetype: 'heir',
          gender: canonicalSpectatorGender('madchen', heir.gender),
          x: 0,
          y: 2,
          hp: boutHp,
          maxHp: boutHp,
          shield: 8,
          ap: 2,
          maxAp: 2,
          attack: herAttack,
          armor: 4,
          moveRange: 3,
          hasMoved: false,
          prime: null,
          stunned: false,
          abilityIds: ['ally_spear', 'ally_rally'],
          facing: 'right',
        });
      }
    } else if (
      own.kind === 'beast' ||
      own.kind === 'child' ||
      own.kind === 'spouse' ||
      own.kind === 'slave'
    ) {
      // The player's own roster takes the sand: a cinematic spectacle fought
      // with each fighter's live combat stats. The card is lethal — a loss
      // removes the fighter and queues the body for the Libitinarius (settled
      // in strategyEngine.applyCombatOutcomeBase).
      const fighter = own;
      const kind: FighterKind = own.kind;
      const live = getFighterCombatStats(campaign, kind, fighter.id);
      // Fitted arena gear raises (or humiliating gear lowers) combat power.
      const gearAttack = arenaWeaponForFighter(campaign, fighter.kind, fighter.id)?.attackBonus ?? 0;
      const ownAttack = (fallback: number) => Math.max(1, (live?.attack ?? fallback) + gearAttack);
      if (fighter.kind === 'beast') {
        const beast = campaign.pets?.find((p) => p.id === fighter.id);
        const hint = `${beast?.species ?? ''} ${beast?.name ?? ''} ${fighter.id}`.toLowerCase();
        const resolved = hint.includes('panther')
          ? 'panther'
          : hint.includes('wolf')
            ? 'dire_wolf'
            : hint.includes('lion')
              ? 'arena_lion'
              : 'household_hound';
        alliedUnits.push({
          id: `pet_${fighter.id}`,
          name: fighter.name,
          faction: 'player',
          controller: 'npc',
          roleTag: 'Venatio Companion',
          visualArchetype: resolved,
          beastArchetype: resolved,
          beastColors: beast ? beastAppearance(beast) : undefined,
          x: 0,
          y: 2,
          hp: live?.maxHp ?? 40,
          maxHp: live?.maxHp ?? 40,
          shield: 4,
          ap: 2,
          maxAp: 2,
          attack: ownAttack(12),
          armor: 2,
          moveRange: 3,
          hasMoved: false,
          prime: null,
          stunned: false,
          abilityIds: ['ally_spear'],
          facing: 'right',
        });
      } else if (fighter.kind === 'child') {
        const heir = campaign.dynasty.heirs.find((h) => h.id === (fighter.heirId ?? fighter.id));
        alliedUnits.push({
          id: `ally_${fighter.id}`,
          name: fighter.name,
          faction: 'player',
          controller: 'npc',
          roleTag: 'Atlantis Heir',
          visualArchetype: 'heir',
          gender: heir?.gender,
          x: 0,
          y: 2,
          hp: live?.maxHp ?? 52,
          maxHp: live?.maxHp ?? 52,
          shield: 6,
          ap: 2,
          maxAp: 2,
          attack: ownAttack(14),
          armor: 3,
          moveRange: 3,
          hasMoved: false,
          prime: null,
          stunned: false,
          abilityIds: ['ally_spear', 'ally_rally'],
          facing: 'right',
        });
      } else if (fighter.kind === 'spouse') {
        alliedUnits.push({
          id: `ally_${fighter.id}`,
          name: fighter.name,
          faction: 'player',
          controller: 'npc',
          roleTag: 'Consort',
          visualArchetype: 'spouse',
          x: 0,
          y: 2,
          hp: live?.maxHp ?? 58,
          maxHp: live?.maxHp ?? 58,
          shield: 6,
          ap: 2,
          maxAp: 2,
          attack: ownAttack(16),
          armor: 3,
          moveRange: 3,
          hasMoved: false,
          prime: null,
          stunned: false,
          abilityIds: ['ally_spear', 'ally_rally'],
          facing: 'right',
        });
      } else {
        // Wave 40 — Strain Phenotype on the Sand: the stored strain gives its one
        // physical trait here (Legion +1 armour, Venator +1 move range; Oracle
        // adds none because Lucid already bends its attack and shield through
        // applySubjectPsychologyToEncounter). Unreadable legacy text keeps the
        // plain slave block (armour 2, move 3).
        const phenotype = splicedArenaPhenotype(
          campaign.slaves?.find((s) => s && s.id === fighter.id)?.experimentalStrain
        );
        alliedUnits.push({
          id: `slave_${fighter.id}`,
          name: fighter.name,
          faction: 'player',
          controller: 'npc',
          roleTag: 'Enslaved Fighter',
          visualArchetype: 'barbarian_raider',
          x: 0,
          y: 2,
          hp: live?.maxHp ?? 44,
          maxHp: live?.maxHp ?? 44,
          shield: 4,
          ap: 2,
          maxAp: 2,
          attack: ownAttack(11),
          armor: phenotype.armor,
          moveRange: phenotype.moveRange,
          hasMoved: false,
          prime: null,
          stunned: false,
          abilityIds: ['ally_spear'],
          facing: 'right',
        });
      }
    } else {
      const boutStats: Record<SpectatorBout['category'], { hp: number; attack: number; visualArchetype: CombatUnit['visualArchetype']; gender?: 'male' | 'female'; abilityIds: string[] }> = {
        monstrum_match: { hp: 50, attack: 13, visualArchetype: 'citizen', abilityIds: ['ally_spear'] },
        ludi_asyli: { hp: LUDI_ASYLI_FIGHTER_BASE.hp, attack: LUDI_ASYLI_FIGHTER_BASE.attack, visualArchetype: 'barbarian_raider', abilityIds: ['ally_spear'] },
        captivi_arena: { hp: 44, attack: 12, visualArchetype: 'barbarian_warlord', abilityIds: ['ally_spear'] },
        unterkind_practice: { hp: 24, attack: 7, visualArchetype: 'heir', abilityIds: ['ally_spear'] },
        poultry_spectacle: { hp: 30, attack: 8, visualArchetype: 'barbarian_raider', abilityIds: ['ally_spear'] },
        beast_venatio: { hp: 40, attack: 12, visualArchetype: 'barbarian_raider', abilityIds: ['ally_spear'] },
        child_ludus: { hp: 52, attack: 14, visualArchetype: 'heir', gender: 'female', abilityIds: ['ally_spear'] },
        spouse_arena: { hp: 58, attack: 16, visualArchetype: 'citizen', abilityIds: ['ally_spear'] },
        slave_ludus: { hp: 44, attack: 11, visualArchetype: 'citizen', abilityIds: ['ally_spear'] },
        pram_spectacle: { hp: 44, attack: 11, visualArchetype: 'citizen', abilityIds: ['ally_spear'] },
        cruelty_match: { hp: 44, attack: 12, visualArchetype: 'barbarian_warlord', abilityIds: ['ally_spear'] },
        hybrid_spectacle: { hp: 40, attack: 12, visualArchetype: 'barbarian_raider', abilityIds: ['ally_spear'] },
      };
      const stats = boutStats[bout.category];
      // A player-side Unterkind shows the sex recorded on her/his own
      // Eugenics record; only the First Blood Ludi opponent above is male by rule.
      const unterkindRecord =
        own.kind === 'unterkind'
          ? campaign.unterkind?.find((u) => u.id === own.id)
          : undefined;
      const roleTag =
        own.kind === 'asylum'
          ? 'Asylum Inmate'
          : own.kind === 'prisoner'
            ? 'War Captive'
            : 'Unterkind Branded Child';
      alliedUnits.push({
        id: `ally_bout_${own.id}`,
        name: own.name,
        faction: 'player',
        controller: 'npc',
        roleTag,
        visualArchetype: stats.visualArchetype,
        gender: canonicalSpectatorGender(own.kind, unterkindRecord?.gender ?? stats.gender),
        x: 0,
        y: 2,
        hp: stats.hp,
        maxHp: stats.hp,
        shield: 0,
        ap: 2,
        maxAp: 2,
        attack: stats.attack,
        armor: 1,
        moveRange: 2,
        hasMoved: false,
        prime: null,
        stunned: false,
        abilityIds: stats.abilityIds,
        facing: 'right',
      });
    }
    if (alliedUnits.length > alliedBefore) {
      // Own fighters stand in a column on the left edge; the lead keeps the
      // historic centre tile, party members take the tiles beside it.
      const placed = alliedUnits[alliedUnits.length - 1];
      placed.y = Math.max(0, Math.min(4, Math.round(2 + (ownIndex - (ownFighters.length - 1) / 2) * 1.2)));
    }
    }
  }

  const activeBeast = !options?.spectatorBout
    ? campaign.pets?.find((p) => p.id === campaign.activePetId && p.tamed)
    : undefined;
  if (activeBeast) {
    const beastSpeciesHint = `${activeBeast.species} ${activeBeast.name} ${activeBeast.id}`.toLowerCase();
    const resolvedBeastArchetype = beastSpeciesHint.includes('panther')
      ? 'panther'
      : beastSpeciesHint.includes('wolf')
        ? 'dire_wolf'
        : beastSpeciesHint.includes('lion')
          ? 'arena_lion'
          : 'household_hound';
    // Live progression stats: a beast that has earned combat XP deploys with its
    // level bonus, exactly as the spectacle and racing cards do.
    const liveBeast = getFighterCombatStats(campaign, 'beast', activeBeast.id);
    alliedUnits.push({
      id: `pet_${activeBeast.id}`,
      name: activeBeast.name,
      faction: 'player',
      controller: 'npc',
      roleTag: `${activeBeast.origin} Companion`,
      beastArchetype: resolvedBeastArchetype,
      beastColors: beastAppearance(activeBeast),
      x: 1,
      y: 1,
      hp: liveBeast?.maxHp ?? activeBeast.stats.maxHp,
      maxHp: liveBeast?.maxHp ?? activeBeast.stats.maxHp,
      shield: 4,
      ap: 2,
      maxAp: 2,
      attack: Math.max(
        1,
        (liveBeast?.attack ?? activeBeast.stats.attack) +
          (arenaWeaponForFighter(campaign, 'beast', activeBeast.id)?.attackBonus ?? 0)
      ),
      armor: activeBeast.stats.armor,
      moveRange: activeBeast.stats.moveRange,
      hasMoved: false,
      prime: null,
      stunned: false,
      abilityIds: [activeBeast.abilityId],
      facing: 'right',
    });
  }

  if (campaign.activeAllySupport && !options?.spectatorBout) {
    const matchedCitizen = campaign.autonomousAgents?.find(
      (a) => a.id === campaign.activeAllySupport?.id
    );
    const specAbilities = matchedCitizen
      ? (matchedCitizen.specialization ?? deriveAgentSpecialization(matchedCitizen.role)).combatAbilityIds
      : (['ally_spear', 'ally_rally'] as [string, string]);

    // Recompute stats live from the source entity so combat experience matters.
    const allyKind: FighterKind = campaign.activeAllySupport.source === 'Child' ? 'child' : 'spouse';
    const liveStats = getFighterCombatStats(campaign, allyKind, campaign.activeAllySupport.id);

    const matchedHeir = campaign.dynasty?.heirs?.find((h) => h.id === campaign.activeAllySupport?.id);
    const allyGender =
      campaign.activeAllySupport.source === 'Child'
        ? matchedHeir?.gender
        : campaign.activeAllySupport.source === 'Spouse'
          ? (campaign.autonomousAgents?.find((a) => a.id === campaign.dynasty?.spouseAgentId)?.gender ?? 'female')
          : matchedCitizen?.gender;
    const allyVisualArchetype =
      campaign.activeAllySupport.source === 'Spouse'
        ? 'spouse'
        : campaign.activeAllySupport.source === 'Child'
          ? 'heir'
          : matchedCitizen?.role === 'custos_umbrae'
            ? 'shadow_agent'
            : matchedCitizen?.role.startsWith('consiliarius') || matchedCitizen?.role === 'legifer'
              ? 'councillor'
              : 'praetorian';
    // Fitted arena gear raises (or humiliating rigs lower) the ally's attack.
    const allyGearAttack =
      arenaWeaponForFighter(campaign, allyKind, campaign.activeAllySupport.id)?.attackBonus ?? 0;

    alliedUnits.push({
      id: `ally_${campaign.activeAllySupport.id}`,
      name: campaign.activeAllySupport.name,
      faction: 'player',
      controller: 'npc',
      roleTag: `${campaign.activeAllySupport.source} Ally`,
      visualArchetype: allyVisualArchetype,
      gender: allyGender,
      x: 0,
      y: 4,
      hp: liveStats?.maxHp ?? campaign.activeAllySupport.maxHp,
      maxHp: liveStats?.maxHp ?? campaign.activeAllySupport.maxHp,
      shield: 8,
      ap: 2,
      maxAp: 2,
      attack: Math.max(1, (liveStats?.attack ?? campaign.activeAllySupport.attack) + allyGearAttack),
      armor: 4,
      moveRange: 3,
      hasMoved: false,
      prime: null,
      stunned: false,
      abilityIds: [...specAbilities],
      facing: 'right',
    });
  }

  // An enslaved fighter enlisted to fight beside the player.
  const activeSlave = !options?.spectatorBout
    ? campaign.slaves?.find((s) => s.id === campaign.activeSlaveId && s.health > 0)
    : undefined;
  if (activeSlave) {
    const slaveStats = getFighterCombatStats(campaign, 'slave', activeSlave.id);
    if (slaveStats) {
      const slaveGearAttack = arenaWeaponForFighter(campaign, 'slave', activeSlave.id)?.attackBonus ?? 0;
      alliedUnits.push({
        id: `slave_${activeSlave.id}`,
        name: activeSlave.name,
        faction: 'player',
        controller: 'npc',
        roleTag: 'Enslaved Fighter',
        visualArchetype: 'barbarian_raider',
        gender: activeSlave.gender,
        x: 2,
        y: 1,
        hp: slaveStats.maxHp,
        maxHp: slaveStats.maxHp,
        shield: 2,
        ap: 2,
        maxAp: 2,
        attack: Math.max(1, slaveStats.attack + slaveGearAttack),
        armor: 2,
        moveRange: 3,
        hasMoved: false,
        prime: null,
        stunned: false,
        abilityIds: ['ally_spear', 'ally_rally'],
        facing: 'right',
      });
    }
  }

  // Enlisted war professionals (Professions of Blood) deploy for real arena and
  // contract missions. The player target is the sovereign themself; consorts
  // and heirs fight as NPC allies with live stats (Mädchen training included).
  if (
    !options?.spectatorBout &&
    (missionType === 'gladiator_games' || missionType === 'siege' || missionType === 'assassination')
  ) {
    const deployedProfessionals = (campaign.warProfessionals ?? []).filter(
      (p) => p.status === 'active' && p.targetKind !== 'player'
    );
    const proSpawnTiles = [
      { x: 0, y: 0 },
      { x: 0, y: 1 },
      { x: 1, y: 0 },
      { x: 1, y: 1 },
      { x: 2, y: 0 },
      { x: 2, y: 1 },
      { x: 0, y: 4 },
      { x: 1, y: 4 },
    ];
    for (const prof of deployedProfessionals) {
      const unitId = `ally_${prof.targetId}`;
      if (!prof.targetId || alliedUnits.some((u) => u.id === unitId)) continue;
      const isHeir = prof.targetKind === 'heir';
      const liveStats = getFighterCombatStats(campaign, isHeir ? 'child' : 'spouse', prof.targetId);
      if (!liveStats) continue; // the fighter no longer exists in the roster
      const matchedHeir = isHeir
        ? campaign.dynasty.heirs.find((h) => h.id === prof.targetId)
        : undefined;
      const gender = isHeir
        ? matchedHeir?.gender
        : campaign.autonomousAgents.find((a) => a.id === prof.targetId)?.gender ?? 'female';
      const openSpot = proSpawnTiles.find((pt) => {
        const tile = getTileAt(tiles, pt.x, pt.y);
        if (!tile || tile.terrain === 'barricade') return false;
        return (
          !alliedUnits.some((u) => u.x === pt.x && u.y === pt.y) &&
          !enemies.some((e) => e.x === pt.x && e.y === pt.y)
        );
      });
      if (!openSpot) continue;
      const gearKind = isHeir ? 'child' : 'spouse';
      const profGearAttack = arenaWeaponForFighter(campaign, gearKind, prof.targetId)?.attackBonus ?? 0;
      alliedUnits.push({
        id: unitId,
        name: prof.name,
        faction: 'player',
        controller: 'npc',
        roleTag: isHeir ? `Heir · ${prof.profession} Contract` : `Consort · ${prof.profession} Contract`,
        visualArchetype: isHeir ? 'heir' : 'spouse',
        gender,
        x: openSpot.x,
        y: openSpot.y,
        hp: liveStats.maxHp,
        maxHp: liveStats.maxHp,
        shield: 8,
        ap: 2,
        maxAp: 2,
        attack: Math.max(1, liveStats.attack + profGearAttack),
        armor: 4,
        moveRange: 3,
        hasMoved: false,
        prime: null,
        stunned: false,
        abilityIds: ['ally_spear', 'ally_rally'],
        facing: 'right',
      });
    }
  }

  // Deploy Multi-Agent Swarm Strike Retinue if requested. A cinematic spectacle
  // card fields exactly one fighter — no retinue, swarm or recon support.
  const boutSpectacle = Boolean(options?.spectatorBout);
  const swarms = campaign.swarms ?? [];
  const deployedSwarm =
    options?.swarmId && !boutSpectacle
      ? swarms.find((s) => s.id === options.swarmId)
      : undefined;
  const stationedSwarm = !boutSpectacle
    ? deployedSwarm ??
      (missionType !== 'vetting_duel' && missionType !== 'brawl'
        ? swarms.find((s) => s.stationedNationId === nation.id)
        : undefined)
    : undefined;

  const combatCommsFeed: SwarmCommsMessage[] = [];
  if (deployedSwarm) {
    const candidateSpawnTiles = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 0, y: 3 },
      { x: 1, y: 4 },
      { x: 0, y: 1 },
      { x: 1, y: 2 },
    ];
    const swarmMembers = deployedSwarm.memberAgentIds
      .map((id) => campaign.autonomousAgents.find((a) => a.id === id))
      .filter((a): a is NonNullable<typeof a> => Boolean(a))
      .filter((a) => !alliedUnits.some((u) => u.id === `ally_${a.id}`))
      .slice(0, 2);

    for (const agent of swarmMembers) {
      const openSpot = candidateSpawnTiles.find((pt) => {
        const tile = getTileAt(tiles, pt.x, pt.y);
        if (!tile || tile.terrain === 'barricade') return false;
        return !alliedUnits.some((u) => u.x === pt.x && u.y === pt.y) && !enemies.some((e) => e.x === pt.x && e.y === pt.y);
      });
      if (!openSpot) continue;
      const spec = agent.specialization ?? deriveAgentSpecialization(agent.role);
      const swarmVisualArchetype =
        agent.role === 'custos_umbrae'
          ? 'shadow_agent'
          : agent.role.startsWith('consiliarius') || agent.role === 'legifer'
            ? 'councillor'
            : agent.role === 'civis_gladiator'
              ? 'murmillo'
              : 'praetorian';
      alliedUnits.push({
        id: `swarm_${agent.id}`,
        name: agent.name,
        faction: 'player',
        controller: 'npc',
        roleTag: `${deployedSwarm.codenameBadge} · ${agent.officeTitle}`,
        visualArchetype: swarmVisualArchetype,
        gender: agent.gender,
        x: openSpot.x,
        y: openSpot.y,
        hp: spec.combatStats.maxHp,
        maxHp: spec.combatStats.maxHp,
        shield: 10,
        ap: 2,
        maxAp: 2,
        attack: spec.combatStats.attack,
        armor: spec.combatStats.armor,
        moveRange: spec.combatStats.moveRange,
        hasMoved: false,
        prime: null,
        stunned: false,
        abilityIds: [...spec.combatAbilityIds],
        facing: 'right',
      });
    }

    const lead =
      campaign.autonomousAgents.find((a) => a.id === deployedSwarm.leadAgentId) ??
      swarmMembers[0];
    if (lead) {
      combatCommsFeed.push({
        id: `cmsg_deploy_${deployedSwarm.id}`,
        cycle: campaign.cycle,
        tick: campaign.polityTick,
        timestamp: new Date().toISOString(),
        swarmId: deployedSwarm.id,
        channel: 'arena_tactical',
        senderId: lead.id,
        senderName: lead.name,
        senderRole: lead.officeTitle,
        mentions: ['player'],
        intent: 'combat_callout',
        body: `@${campaign.profile.name} — [${deployedSwarm.codenameBadge}] deployed into the 3D tactical arena with 2 Overwatch charges ready!`,
        clauseRef: '§4.4 & §12.1',
        providerUsed: 'deterministic',
      });
    }
  }

  const hasReconHandoff = (campaign.activeHandoffs ?? []).some(
    (h) => h.status === 'accepted' && h.artifactKind === 'recon_vector' && h.targetId === nation.id
  );
  const initialExposedIds: string[] = [];
  if (!boutSpectacle && (hasReconHandoff || deployedSwarm)) {
    const priorityTarget = enemies.find((e) => e.archetype === 'regulator') ?? enemies[0];
    if (priorityTarget) {
      initialExposedIds.push(priorityTarget.id);
    }
  }

  const allUnits = computeEnemyIntents([...alliedUnits, ...enemies], tiles);
  const overwatchCharges = deployedSwarm ? 2 : stationedSwarm ? 1 : 0;

  const state: CombatState = {
    width: GRID_WIDTH,
    height: GRID_HEIGHT,
    turn: 1,
    phase: 'player',
    nationId: nation.id,
    nationName:
      missionType === 'gladiator_games'
        ? 'Amphitheatrum Atlantidis (Roman Games)'
        : missionType === 'arena_trial'
          ? 'Amphitheatrum Atlantidis (Trial of the Thumb)'
          : nation.name,
    missionType,
    tiles,
    units: allUnits,
    selectedUnitId: isSpectator ? null : 'hero',
    selectedAbilityId: isSpectator ? null : heroAbilityIds[0],
    combosTriggered: 0,
    enemiesDefeated: 0,
    regulatorsAssassinated: 0,
    logs: [
      {
        id: 'log_init',
        turn: 1,
        text:
          missionType === 'gladiator_games'
            ? `AMPHITHEATRUM GAMES: Ten thousand citizens roar as Roman Gladiators and a Wild Caspian Lion charge the sands!${activeBeast ? ` ${activeBeast.name} prowls beside you.` : ''}${campaign.activeAllySupport ? ` ${campaign.activeAllySupport.name} fights at your flank!` : ''}${options?.spectatorBout ? (options.spectatorBout.fighter.kind === 'madchen' ? ` The crowd falls silent: ${options.spectatorBout.fighter.name} takes the sand for her first kill (${BOUT_TITLES[options.spectatorBout.category]}).` : (options.spectatorBout.fighter.kind === 'beast' || options.spectatorBout.fighter.kind === 'child' || options.spectatorBout.fighter.kind === 'spouse' || options.spectatorBout.fighter.kind === 'slave') ? ` The crowd rises: ${options.spectatorBout.fighter.name} enters the sand (${BOUT_TITLES[options.spectatorBout.category]}).` : ` The crowd bays for blood: ${options.spectatorBout.fighter.name} is thrown to the sand (${BOUT_TITLES[options.spectatorBout.category]}).`) : isSpectator ? ' The Imperator watches from the stands — the retinue fights alone.' : ''}`
            : missionType === 'arena_trial'
              ? `TRIAL OF THE THUMB: Before the Examinator calls your name, the Amphitheatrum offers one nonlethal house card. Watch your retinue take the sand, decide whether the fallen are spared or humiliated — and climb the gallery benches to the Rotunda when you are ready.`
            : missionType === 'vetting_duel'
              ? `VETTING DUEL (§9999.9999): Examinator-III awaits under Regula Octava. Defeat both trial combatants to win full Atlantis citizenship.`
              : missionType === 'brawl'
                ? `UNDER-FORUM ALLEY BRAWL: Smash the dockyard bruisers to claim street Dinarii and notoriety.`
                : missionType === 'assassination'
                  ? `Covert strike initiated in ${nation.capital}. Eliminate ${nation.regulatorName}.${deployedSwarm ? ` [${deployedSwarm.codenameBadge} Swarm Deployed]` : ''}`
                  : `Real-world siege commenced at ${nation.name}. Break the defensive garrison.${deployedSwarm ? ` [${deployedSwarm.codenameBadge} Swarm Deployed]` : ''}`,
        tone: 'neutral',
      },
    ],
    lastComboBanner: null,
    floatingEffects: [],
    advice: null,
    showAdviceHighlight: false,
    companionBuffActive: false,
    companionBuffCooldown: 0,
    exposedEnemyIds: initialExposedIds,
    deployedSwarmId: stationedSwarm?.id ?? null,
    swarmOverwatchCharges: overwatchCharges,
    swarmOverwatchUsedTurn: 0,
    combatCommsFeed,
    commissionedBonusDinarii: options?.bonusDinarii ?? 0,
    lastActionSeq: 0,
    lastActionEvents: [],
    spectator: isSpectator,
    spectatorBout: options?.spectatorBout,
    spectacle: Boolean(options?.spectatorBout),
  };

  // Wave 3: every arena card carries one live crowd demand. The draw happens on
  // the fully-built state so the card, the crowd record and the deployed units
  // all feed the deterministic seed; non-arena missions never get one.
  if (missionType === 'gladiator_games') {
    state.crowdDemand = createCrowdDemand(campaign, state);
    // A humiliation shakes the rivals' side for exactly one arena card. The
    // player's own roster never pays for the mockery, and the shock is spent
    // when that card concludes (spendArenaDestabilisation).
    const shock = campaign.arenaDestabilisation;
    if (shock && campaign.cycle <= shock.cycle + 1) {
      state.units = state.units.map((unit) =>
        unit.faction === 'enemy'
          ? {
              ...unit,
              attack: Math.max(1, unit.attack - shock.attack),
              armor: Math.max(0, unit.armor - shock.armor),
            }
          : unit
      );
      state.logs = [
        ...state.logs,
        {
          id: 'log_humiliation_shock',
          turn: 1,
          text: `The crowd is still laughing: the rivals' side enters this card shaken (−${shock.attack} attack, −${shock.armor} armour).`,
          tone: 'warning',
        },
      ];
    }
  }

  state.advice = analyzeTacticalBoard(state, campaign.profile.companionId);
  return state;
}

/**
 * A humiliation's after-shock lasts for exactly one arena card. Called when a
 * bout is concluded: a gladiator_games card spends the shock it inherited, so
 * the card after it starts clean. Any other mission type leaves it untouched
 * (the inequality guard in createCombatEncounter stays as a staleness backstop).
 */
export function spendArenaDestabilisation(campaign: CampaignState, missionType: MissionType): CampaignState {
  if (missionType !== 'gladiator_games' || !campaign.arenaDestabilisation) return campaign;
  return { ...campaign, arenaDestabilisation: null };
}

/**
 * Wave 39 — apply rival byname boons to the enemy units of a finished arena card.
 * Called once by startArenaShow AFTER branding/stipulation/calling transforms, so the
 * boon is looked up by the name the rival actually fights under. Returns the same
 * combat reference when no enemy has a boon; never adds a boon twice by itself.
 */
export function applyArenaRivalBoons(combat: CombatState, campaign: CampaignState): CombatState {
  if (!combat || typeof combat !== 'object' || !Array.isArray(combat.units)) return combat;
  let changed = false;
  const units = combat.units.map((unit) => {
    if (!unit || typeof unit !== 'object' || unit.faction !== 'enemy') return unit;
    const foe = unit;
    const rivalBoon = arenaRivalBoonForName(campaign, foe.name);
    if (!rivalBoon || (rivalBoon.attack === 0 && rivalBoon.maxHp === 0)) return unit;
    const next = { ...unit };
    if (rivalBoon.attack !== 0) next.attack = Math.max(1, foe.attack + rivalBoon.attack);
    if (rivalBoon.maxHp !== 0) {
      next.maxHp = Math.max(1, foe.maxHp + rivalBoon.maxHp);
      next.hp = Math.max(1, foe.hp + rivalBoon.maxHp);
    }
    changed = true;
    return next;
  });
  return changed ? { ...combat, units } : combat;
}

export function activateCompanionGuidance(
  state: CombatState,
  companionId: CampaignState['profile']['companionId']
): CombatState {
  if (state.phase !== 'player' || state.companionBuffCooldown > 0) return state;
  const advice = analyzeTacticalBoard(state, companionId);
  const exposedIds = advice.vulnerabilityTargetId
    ? Array.from(new Set([...state.exposedEnemyIds, advice.vulnerabilityTargetId]))
    : state.exposedEnemyIds;

  const targetUnit = state.units.find((u) => u.id === advice.vulnerabilityTargetId);
  const companionUnit = state.units.find((u) => u.id === 'companion');
  const seq = nextActionSeq(state);
  const visualEvents: CombatVisualEvent[] = [];

  pushVisualEvent(visualEvents, seq, 0, state.turn, {
    kind: 'buff',
    unitId: companionUnit?.id ?? 'companion',
    element: 'volt',
    toX: companionUnit?.x ?? 1,
    toY: companionUnit?.y ?? 3,
    label: 'TARGETING LOCK +25%',
  });

  if (targetUnit) {
    pushVisualEvent(visualEvents, seq, 0, state.turn, {
      kind: 'expose',
      unitId: targetUnit.id,
      targetUnitId: targetUnit.id,
      fromX: companionUnit?.x ?? 1,
      fromY: companionUnit?.y ?? 3,
      toX: targetUnit.x,
      toY: targetUnit.y,
      element: 'volt',
      label: 'EXPOSED +25%',
    });
  }

  const effects: FloatingEffect[] = targetUnit
    ? [
        {
          id: `fx_expose_${seq}_0_${targetUnit.id}`,
          x: targetUnit.x,
          y: targetUnit.y,
          label: 'EXPOSED +25%',
          tone: 'flank',
        },
      ]
    : [];

  return {
    ...state,
    companionBuffActive: true,
    companionBuffCooldown: 2,
    exposedEnemyIds: exposedIds,
    showAdviceHighlight: true,
    advice,
    floatingEffects: effects,
    lastActionSeq: seq,
    lastActionEvents: visualEvents,
    logs: [
      {
        id: uniqueLogId('log_guidance', seq, state.logs, 0),
        turn: state.turn,
        text: `AI Companion activated Praetorian Targeting Lock (+25% Squad DMG) and exposed ${
          targetUnit?.name ?? 'hostile defenses'
        }.`,
        tone: 'combo' as const,
      },
      ...state.logs,
    ].slice(0, 14),
  };
}

export function executeMove(
  state: CombatState,
  unitId: string,
  destX: number,
  destY: number,
  companionId: CampaignState['profile']['companionId']
): CombatState {
  if (state.phase !== 'player') return state;
  const unit = state.units.find((u) => u.id === unitId && u.faction === 'player' && u.hp > 0);
  if (!unit || unit.hasMoved) return state;

  const reachable = getReachableTiles(unit, state);
  if (!reachable.some((r) => r.x === destX && r.y === destY)) return state;

  const tile = getTileAt(state.tiles, destX, destY);
  const nextUnits = state.units.map((u) => {
    if (u.id !== unitId) return u;
    return {
      ...u,
      x: destX,
      y: destY,
      hasMoved: true,
      facing: (destX >= u.x ? 'right' : 'left') as 'left' | 'right',
    };
  });

  const terrainNote =
    tile?.terrain === 'high_ground'
      ? ' — seized High Ground (+25% DMG, +1 Range)!'
      : tile?.terrain === 'ruins'
        ? ' — entered Ruins Cover (-30% incoming DMG from distance > 1).'
        : '.';

  const seq = nextActionSeq(state);
  const visualEvents: CombatVisualEvent[] = [];
  pushVisualEvent(visualEvents, seq, 0, state.turn, {
    kind: 'move',
    unitId: unit.id,
    fromX: unit.x,
    fromY: unit.y,
    toX: destX,
    toY: destY,
  });

  const nextState: CombatState = {
    ...state,
    units: nextUnits,
    floatingEffects: [],
    lastActionSeq: seq,
    lastActionEvents: visualEvents,
    logs: [
      {
        id: uniqueLogId('log_mv', seq, state.logs, 0),
        turn: state.turn,
        text: `${unit.name} repositioned to (${destX}, ${destY})${terrainNote}`,
        tone: 'neutral' as const,
      },
      ...state.logs,
    ].slice(0, 14),
  };

  nextState.advice = analyzeTacticalBoard(nextState, companionId);
  return nextState;
}

export function executeAbility(
  state: CombatState,
  unitId: string,
  abilityId: string,
  targetX: number,
  targetY: number,
  campaign: CampaignState
): CombatState {
  if (state.phase !== 'player') return state;
  const attacker = state.units.find((u) => u.id === unitId && u.faction === 'player' && u.hp > 0);
  const ability = COMBAT_ABILITIES[abilityId];
  if (!attacker || !ability || attacker.ap < ability.apCost) return state;

  const attackerTile = getTileAt(state.tiles, attacker.x, attacker.y);
  const effectiveRange = ability.range + (attackerTile?.terrain === 'high_ground' ? 1 : 0);
  if (manhattan(attacker.x, attacker.y, targetX, targetY) > effectiveRange) return state;

  const bonuses = getHeroCombatBonuses(campaign);
  const floatingEffects: FloatingEffect[] = [];
  let combosTriggered = state.combosTriggered;
  let enemiesDefeated = state.enemiesDefeated;
  let regulatorsAssassinated = state.regulatorsAssassinated;
  let lastComboBanner: string | null = null;
  const newLogs = [...state.logs];
  const seq = nextActionSeq(state);
  const visualEvents: CombatVisualEvent[] = [];
  let nextFxIdx = 0;
  let nextLogIdx = 0;

  let nextUnits = state.units.map((u) =>
    u.id === attacker.id
      ? {
          ...u,
          ap: u.ap - ability.apCost,
          facing: (targetX >= u.x ? 'right' : 'left') as 'left' | 'right',
        }
      : { ...u }
  );

  // Support / Heal / Shield ability on ally
  if (ability.healsTarget || ability.grantsShield) {
    const ally = nextUnits.find((u) => u.x === targetX && u.y === targetY && u.faction === 'player' && u.hp > 0);
    if (!ally) return state;
    nextUnits = nextUnits.map((u) => {
      if (u.id !== ally.id) return u;
      return {
        ...u,
        hp: Math.min(u.maxHp, u.hp + (ability.healsTarget ?? 0)),
        shield: u.shield + (ability.grantsShield ?? 0),
      };
    });
    pushVisualEvent(visualEvents, seq, 0, state.turn, {
      kind: 'attack',
      unitId: attacker.id,
      targetUnitId: ally.id,
      abilityId: ability.id,
      element: ability.element,
      fromX: attacker.x,
      fromY: attacker.y,
      toX: ally.x,
      toY: ally.y,
      label: ability.name,
    });
    if (ability.healsTarget) {
      pushVisualEvent(visualEvents, seq, 0, state.turn, {
        kind: 'heal',
        unitId: ally.id,
        targetUnitId: ally.id,
        abilityId: ability.id,
        element: ability.element,
        toX: ally.x,
        toY: ally.y,
        healAmount: ability.healsTarget,
      });
    }
    if (ability.grantsShield) {
      pushVisualEvent(visualEvents, seq, 0, state.turn, {
        kind: 'shield',
        unitId: ally.id,
        targetUnitId: ally.id,
        abilityId: ability.id,
        element: ability.element,
        toX: ally.x,
        toY: ally.y,
        shieldAmount: ability.grantsShield,
      });
    }
    floatingEffects.push({
      id: `fx_heal_${seq}_${nextFxIdx++}_${ally.id}`,
      x: ally.x,
      y: ally.y,
      label: `+${ability.healsTarget ?? 0} HP / +${ability.grantsShield ?? 0} SHD`,
      tone: 'shield',
    });
    newLogs.unshift({
      id: uniqueLogId('log_sup', seq, newLogs, nextLogIdx++, ally.id),
      turn: state.turn,
      text: `${attacker.name} cast ${ability.name} on ${ally.name} (+${ability.grantsShield ?? 0} Shield, +${ability.healsTarget ?? 0} HP).`,
      tone: 'neutral',
    });
  } else {
    // Offensive ability (single or AoE)
    const radius = ability.aoeRadius ?? 0;
    const hitTargets = nextUnits.filter(
      (u) => u.faction === 'enemy' && u.hp > 0 && manhattan(u.x, u.y, targetX, targetY) <= radius
    );
    if (hitTargets.length === 0) return state;

    pushVisualEvent(visualEvents, seq, 0, state.turn, {
      kind: 'attack',
      unitId: attacker.id,
      targetUnitId: hitTargets[0]?.id,
      abilityId: ability.id,
      element: ability.element,
      fromX: attacker.x,
      fromY: attacker.y,
      toX: targetX,
      toY: targetY,
      isAoE: radius > 0,
      label: ability.name,
    });

    for (const rawTarget of hitTargets) {
      const target = nextUnits.find((u) => u.id === rawTarget.id);
      if (!target || target.hp <= 0) continue;

      const preview = computeAttackPreview(
        attacker,
        target,
        ability,
        state,
        bonuses.comboBonusPct,
        bonuses.highGroundBonusPct
      );
      let dmgRemaining = preview.damage;

      // Shield absorption (Lex Annihilation shatters shields outright)
      let newShield = target.shield;
      if (preview.combo?.comboId === 'lex_annihilation') {
        newShield = 0;
      } else if (newShield > 0) {
        const absorbed = Math.min(newShield, dmgRemaining);
        newShield -= absorbed;
        dmgRemaining -= absorbed;
      }

      const shieldAbsorbed = target.shield - newShield;
      const newHp = Math.max(0, target.hp - dmgRemaining);
      const wasAlive = target.hp > 0;
      const targetDefeated = wasAlive && newHp === 0;
      let newPrime = target.prime;
      let newStunned = target.stunned;

      pushVisualEvent(visualEvents, seq, 0, state.turn, {
        kind: 'hit',
        unitId: target.id,
        targetUnitId: target.id,
        abilityId: ability.id,
        element: ability.element,
        fromX: attacker.x,
        fromY: attacker.y,
        toX: target.x,
        toY: target.y,
        damage: preview.damage,
        shieldDamage: shieldAbsorbed,
        isFlank: preview.flanking,
        isAoE: radius > 0,
        appliedPrime: preview.combo ? undefined : ability.appliesPrime,
        stunApplied: preview.combo?.comboId === 'superconduct' ? true : undefined,
        defeated: targetDefeated,
      });

      if (preview.combo) {
        combosTriggered += 1;
        lastComboBanner = `${preview.combo.name}!`;
        newPrime = null; // Consumed on detonation
        pushVisualEvent(visualEvents, seq, 0, state.turn, {
          kind: 'combo',
          comboId: preview.combo.comboId,
          unitId: attacker.id,
          targetUnitId: target.id,
          abilityId: ability.id,
          element: ability.element,
          fromX: attacker.x,
          fromY: attacker.y,
          toX: target.x,
          toY: target.y,
          label: preview.combo.name,
        });
        if (preview.combo.comboId === 'superconduct') {
          newStunned = true;
        }
        if (preview.combo.comboId === 'lex_annihilation') {
          const healAmt = Math.max(8, Math.round(preview.damage * 0.5));
          nextUnits = nextUnits.map((u) =>
            u.id === attacker.id ? { ...u, hp: Math.min(u.maxHp, u.hp + healAmt) } : u
          );
          pushVisualEvent(visualEvents, seq, 0, state.turn, {
            kind: 'heal',
            unitId: attacker.id,
            targetUnitId: attacker.id,
            element: 'void',
            fromX: target.x,
            fromY: target.y,
            toX: attacker.x,
            toY: attacker.y,
            healAmount: healAmt,
          });
          floatingEffects.push({
            id: `fx_drain_${seq}_${nextFxIdx++}_${target.id}`,
            x: attacker.x,
            y: attacker.y,
            label: `+${healAmt} HP`,
            tone: 'heal',
          });
        }
        if (preview.combo.comboId === 'overload') {
          // Splash 14 AoE damage to adjacent enemies
          nextUnits = nextUnits.map((adj) => {
            if (
              adj.faction === 'enemy' &&
              adj.id !== target.id &&
              adj.hp > 0 &&
              manhattan(adj.x, adj.y, target.x, target.y) <= 1
            ) {
              const adjShieldAbsorbed = Math.min(adj.shield, 14);
              const splashShield = adj.shield - adjShieldAbsorbed;
              const splashHp = Math.max(0, adj.hp - (14 - adjShieldAbsorbed));
              const splashDefeated = splashHp === 0;
              pushVisualEvent(visualEvents, seq, 0, state.turn, {
                kind: 'hit',
                unitId: adj.id,
                targetUnitId: adj.id,
                element: 'pyro',
                fromX: target.x,
                fromY: target.y,
                toX: adj.x,
                toY: adj.y,
                damage: 14,
                shieldDamage: adjShieldAbsorbed,
                isSplash: true,
                defeated: splashDefeated,
              });
              if (splashDefeated) {
                enemiesDefeated += 1;
                if (adj.archetype === 'regulator') regulatorsAssassinated += 1;
                pushVisualEvent(visualEvents, seq, 0, state.turn, {
                  kind: 'defeat',
                  unitId: adj.id,
                  element: 'pyro',
                  toX: adj.x,
                  toY: adj.y,
                });
              }
              floatingEffects.push({
                id: `fx_splash_${seq}_${nextFxIdx++}_${adj.id}`,
                x: adj.x,
                y: adj.y,
                label: `-14 OVERLOAD`,
                tone: 'combo',
              });
              return { ...adj, hp: splashHp, shield: splashShield };
            }
            return adj;
          });
        }
        floatingEffects.push({
          id: `fx_combo_${seq}_${nextFxIdx++}_${target.id}`,
          x: target.x,
          y: target.y,
          label: `${preview.combo.name} -${preview.damage}`,
          tone: 'combo',
        });
        newLogs.unshift({
          id: uniqueLogId('log_cb', seq, newLogs, nextLogIdx++, target.id),
          turn: state.turn,
          text: `${preview.combo.name}! ${attacker.name} detonated ${target.name} for ${preview.damage} DMG (${preview.combo.bonusEffect}).`,
          tone: 'combo',
        });
      } else {
        if (ability.appliesPrime) {
          newPrime = ability.appliesPrime;
        }
        const tags: string[] = [];
        if (preview.highGround) tags.push('High Ground');
        if (preview.flanking) tags.push('Flank');
        if (preview.exposed) tags.push('Exposed');
        floatingEffects.push({
          id: `fx_dmg_${seq}_${nextFxIdx++}_${target.id}`,
          x: target.x,
          y: target.y,
          label: `-${preview.damage}${preview.flanking ? ' FLANK' : ''}`,
          tone: preview.flanking ? 'flank' : 'damage',
        });
        newLogs.unshift({
          id: uniqueLogId('log_atk', seq, newLogs, nextLogIdx++, target.id),
          turn: state.turn,
          text: `${attacker.name} struck ${target.name} with ${ability.name} for ${preview.damage} DMG${
            tags.length ? ` [${tags.join(', ')}]` : ''
          }.`,
          tone: 'neutral',
        });
      }

      if (targetDefeated) {
        enemiesDefeated += 1;
        if (target.archetype === 'regulator') regulatorsAssassinated += 1;
        pushVisualEvent(visualEvents, seq, 0, state.turn, {
          kind: 'defeat',
          unitId: target.id,
          element: ability.element,
          toX: target.x,
          toY: target.y,
        });
        newLogs.unshift({
          id: uniqueLogId('log_ko', seq, newLogs, nextLogIdx++, target.id),
          turn: state.turn,
          text: `${target.name} neutralized!`,
          tone: 'victory',
        });
      }

      nextUnits = nextUnits.map((u) =>
        u.id === target.id ? { ...u, hp: newHp, shield: newShield, prime: newPrime, stunned: newStunned } : u
      );
    }
  }

  const remainingEnemies = nextUnits.filter((u) => u.faction === 'enemy' && u.hp > 0);
  const nextPhase = remainingEnemies.length === 0 ? 'victory' : 'player';

  const nextState: CombatState = {
    ...state,
    phase: nextPhase,
    units: nextPhase === 'victory' ? nextUnits : computeEnemyIntents(nextUnits, state.tiles),
    combosTriggered,
    enemiesDefeated,
    regulatorsAssassinated,
    lastComboBanner,
    floatingEffects,
    lastActionSeq: seq,
    lastActionEvents: visualEvents,
    logs: newLogs.slice(0, 14),
  };

  nextState.advice = analyzeTacticalBoard(nextState, campaign.profile.companionId);
  return nextState;
}

/**
 * Autonomous allied NPCs — the AI companion, spouse/child allies, tamed beasts
 * and deployed swarm retinue decide their own actions: advance on the nearest
 * enemy and strike when in range, using their highest-damage ability.
 */
export function executeNpcAlliesTurn(state: CombatState, campaign: CampaignState): CombatState {
  if (state.phase !== 'player') return state;
  const companionId = campaign.profile.companionId;
  let next = state;
  const combinedEvents = [...(state.lastActionEvents ?? [])];
  const combinedFloating = [...state.floatingEffects];
  let stepOffset = combinedEvents.reduce((m, e) => Math.max(m, e.stepIndex + 1), 0);
  let npcActed = false;

  const npcIds = next.units
    .filter((u) => u.faction === 'player' && u.controller === 'npc' && u.hp > 0 && u.ap > 0 && !u.hasMoved)
    .map((u) => u.id);

  for (const npcId of npcIds) {
    const npc = next.units.find((u) => u.id === npcId);
    if (!npc || npc.hp <= 0 || npc.ap <= 0) continue;
    const enemies = next.units.filter((u) => u.faction === 'enemy' && u.hp > 0);
    if (enemies.length === 0) break;

    const target = enemies.reduce((a, b) =>
      manhattan(npc.x, npc.y, a.x, a.y) <= manhattan(npc.x, npc.y, b.x, b.y) ? a : b
    );

    const ability = npc.abilityIds
      .map((id) => COMBAT_ABILITIES[id])
      .filter(Boolean)
      .sort((a, b) => (b.baseDamage ?? 0) - (a.baseDamage ?? 0))[0];

    const tile = getTileAt(next.tiles, npc.x, npc.y);
    const range = ability ? ability.range + (tile?.terrain === 'high_ground' ? 1 : 0) : 1;

    if (ability && manhattan(npc.x, npc.y, target.x, target.y) <= range && npc.ap >= ability.apCost) {
      const after = executeAbility(next, npc.id, ability.id, target.x, target.y, campaign);
      if (after !== next) {
        npcActed = true;
        for (const ev of after.lastActionEvents ?? []) {
          combinedEvents.push({ ...ev, stepIndex: ev.stepIndex + stepOffset });
        }
        stepOffset = combinedEvents.reduce((m, e) => Math.max(m, e.stepIndex + 1), stepOffset);
        combinedFloating.push(...after.floatingEffects);
        next = after;
      }
    } else {
      const reachable = getReachableTiles(npc, next);
      if (reachable.length > 0) {
        const best = reachable.reduce((a, b) =>
          manhattan(b.x, b.y, target.x, target.y) < manhattan(a.x, a.y, target.x, target.y) ? b : a
        );
        const afterMove = executeMove(next, npc.id, best.x, best.y, companionId);
        if (afterMove !== next) {
          npcActed = true;
          for (const ev of afterMove.lastActionEvents ?? []) {
            combinedEvents.push({ ...ev, stepIndex: ev.stepIndex + stepOffset });
          }
          stepOffset = combinedEvents.reduce((m, e) => Math.max(m, e.stepIndex + 1), stepOffset);
          combinedFloating.push(...afterMove.floatingEffects);
          next = afterMove;
        }
      }
    }
  }

  if (!npcActed) {
    return next;
  }

  const seq = next.lastActionSeq ?? nextActionSeq(state);
  const unifiedEvents = combinedEvents.map((e, idx) => ({
    ...e,
    seq,
    id: `ev_${seq}_${next.turn}_${e.stepIndex}_${idx}_${e.kind}_${e.unitId}`,
  }));

  return {
    ...next,
    lastActionSeq: seq,
    lastActionEvents: unifiedEvents,
    floatingEffects: combinedFloating,
  };
}

export function executeEnemyTurn(
  state: CombatState,
  companionId: CampaignState['profile']['companionId']
): CombatState {
  if (state.phase === 'victory' || state.phase === 'defeat') return state;

  let nextUnits = state.units.map((u) => ({ ...u }));
  const newLogs = [...state.logs];
  const floatingEffects: FloatingEffect[] = [];
  const seq = nextActionSeq(state);
  const visualEvents: CombatVisualEvent[] = [];
  let stepIdx = 0;
  let nextFxIdx = 0;
  let nextLogIdx = 0;

  const livingEnemies = nextUnits.filter((u) => u.faction === 'enemy' && u.hp > 0);

  for (const enemy of livingEnemies) {
    const players = nextUnits.filter((u) => u.faction === 'player' && u.hp > 0);
    if (players.length === 0) break;

    if (enemy.stunned) {
      nextUnits = nextUnits.map((u) => (u.id === enemy.id ? { ...u, stunned: false } : u));
      pushVisualEvent(visualEvents, seq, stepIdx, state.turn, {
        kind: 'stun_recover',
        unitId: enemy.id,
        element: 'volt',
        toX: enemy.x,
        toY: enemy.y,
        label: 'STUN RECOVERED',
      });
      stepIdx += 1;
      newLogs.unshift({
        id: uniqueLogId('log_stun', seq, newLogs, nextLogIdx++, enemy.id),
        turn: state.turn,
        text: `${enemy.name} recovers from Superconduct Stun.`,
        tone: 'neutral',
      });
      continue;
    }

    // Archetype-specific movement
    const targetPlayer = [...players].sort(
      (a, b) => manhattan(enemy.x, enemy.y, a.x, a.y) - manhattan(enemy.x, enemy.y, b.x, b.y)
    )[0];

    let curX = enemy.x;
    let curY = enemy.y;

    if (enemy.archetype === 'enforcer' || enemy.archetype === 'regulator') {
      // Advance 1 tile toward nearest player if not adjacent
      const dist = manhattan(curX, curY, targetPlayer.x, targetPlayer.y);
      if (dist > 1) {
        const candidates = [
          { x: curX - 1, y: curY },
          { x: curX + 1, y: curY },
          { x: curX, y: curY - 1 },
          { x: curX, y: curY + 1 },
        ].filter((c) => {
          if (c.x < 0 || c.x >= state.width || c.y < 0 || c.y >= state.height) return false;
          const tile = getTileAt(state.tiles, c.x, c.y);
          if (!tile || tile.terrain === 'barricade') return false;
          return !getUnitAt(nextUnits, c.x, c.y);
        });
        candidates.sort(
          (a, b) =>
            manhattan(a.x, a.y, targetPlayer.x, targetPlayer.y) -
            manhattan(b.x, b.y, targetPlayer.x, targetPlayer.y)
        );
        if (candidates[0]) {
          curX = candidates[0].x;
          curY = candidates[0].y;
        }
      }
    }

    if (curX !== enemy.x || curY !== enemy.y) {
      pushVisualEvent(visualEvents, seq, stepIdx, state.turn, {
        kind: 'move',
        unitId: enemy.id,
        fromX: enemy.x,
        fromY: enemy.y,
        toX: curX,
        toY: curY,
      });
    }

    // Compute attack against targetPlayer
    const targetTile = getTileAt(state.tiles, targetPlayer.x, targetPlayer.y);
    const inCover = targetTile?.terrain === 'ruins' && manhattan(curX, curY, targetPlayer.x, targetPlayer.y) > 1;
    const rawDmg = enemy.intent?.expectedDamage ?? enemy.attack;
    const finalDmg = Math.max(4, Math.round(rawDmg * (inCover ? 0.7 : 1)) - targetPlayer.armor);

    let remaining = finalDmg;
    let newShield = targetPlayer.shield;
    if (newShield > 0) {
      const absorbed = Math.min(newShield, remaining);
      newShield -= absorbed;
      remaining -= absorbed;
    }
    const shieldAbsorbed = targetPlayer.shield - newShield;
    const newHp = Math.max(0, targetPlayer.hp - remaining);
    const playerDefeated = targetPlayer.hp > 0 && newHp === 0;
    const attackElement = enemy.intent?.element ?? 'physical';

    pushVisualEvent(visualEvents, seq, stepIdx, state.turn, {
      kind: 'attack',
      unitId: enemy.id,
      targetUnitId: targetPlayer.id,
      element: attackElement,
      isAoE: enemy.intent?.isAoe,
      fromX: curX,
      fromY: curY,
      toX: targetPlayer.x,
      toY: targetPlayer.y,
      label: enemy.intent?.label,
    });

    pushVisualEvent(visualEvents, seq, stepIdx, state.turn, {
      kind: 'hit',
      unitId: targetPlayer.id,
      targetUnitId: targetPlayer.id,
      element: attackElement,
      isAoE: enemy.intent?.isAoe,
      fromX: curX,
      fromY: curY,
      toX: targetPlayer.x,
      toY: targetPlayer.y,
      damage: finalDmg,
      shieldDamage: shieldAbsorbed,
      defeated: playerDefeated,
    });

    if (playerDefeated) {
      pushVisualEvent(visualEvents, seq, stepIdx, state.turn, {
        kind: 'defeat',
        unitId: targetPlayer.id,
        element: attackElement,
        toX: targetPlayer.x,
        toY: targetPlayer.y,
      });
    }

    stepIdx += 1;

    floatingEffects.push({
      id: `fx_edmg_${seq}_${nextFxIdx++}_${enemy.id}`,
      x: targetPlayer.x,
      y: targetPlayer.y,
      label: `-${finalDmg}`,
      tone: 'damage',
    });

    newLogs.unshift({
      id: uniqueLogId('log_eatk', seq, newLogs, nextLogIdx++, enemy.id),
      turn: state.turn,
      text: `${enemy.name} executed ${enemy.intent?.label ?? 'Strike'} on ${targetPlayer.name} for ${finalDmg} DMG.`,
      tone: 'warning',
    });

    nextUnits = nextUnits.map((u) => {
      if (u.id === enemy.id) {
        return {
          ...u,
          x: curX,
          y: curY,
          facing: (targetPlayer.x >= curX ? 'right' : 'left') as 'left' | 'right',
        };
      }
      if (u.id === targetPlayer.id) {
        return { ...u, hp: newHp, shield: newShield };
      }
      return u;
    });
  }

  // Check defeat: the hero falling ends a sovereign engagement; a spectator
  // engagement ends when the entire retinue is down.
  const heroAlive = nextUnits.some((u) => u.id === 'hero' && u.hp > 0);
  const retinueAlive = nextUnits.some((u) => u.faction === 'player' && u.hp > 0);
  const nextPhase = (state.spectator ? retinueAlive : heroAlive) ? 'player' : 'defeat';

  // Refresh player AP & movement for next turn
  nextUnits = nextUnits.map((u) =>
    u.faction === 'player' && u.hp > 0 ? { ...u, ap: u.maxAp, hasMoved: false } : u
  );

  const nextState: CombatState = {
    ...state,
    turn: state.turn + 1,
    phase: nextPhase,
    units: computeEnemyIntents(nextUnits, state.tiles),
    companionBuffActive: false,
    companionBuffCooldown: Math.max(0, state.companionBuffCooldown - 1),
    exposedEnemyIds: [],
    lastComboBanner: null,
    floatingEffects,
    lastActionSeq: seq,
    lastActionEvents: visualEvents,
    logs: newLogs.slice(0, 14),
  };

  nextState.advice = analyzeTacticalBoard(nextState, companionId);
  return nextState;
}

export function triggerSwarmOverwatch(
  state: CombatState,
  campaign: CampaignState
): CombatState {
  const charges = state.swarmOverwatchCharges ?? 0;
  if (
    state.phase !== 'player' ||
    charges <= 0 ||
    state.swarmOverwatchUsedTurn === state.turn
  ) {
    return state;
  }

  const swarms = campaign.swarms ?? [];
  const activeSwarm =
    swarms.find((s) => s.id === state.deployedSwarmId) ??
    swarms.find((s) => s.stationedNationId === state.nationId) ??
    swarms[0];

  const leadAgent =
    campaign.autonomousAgents.find((a) => a.id === activeSwarm?.leadAgentId) ??
    campaign.autonomousAgents[0];

  const spec = leadAgent
    ? leadAgent.specialization ?? deriveAgentSpecialization(leadAgent.role)
    : deriveAgentSpecialization('custos_umbrae');

  const livingEnemies = state.units.filter((u) => u.faction === 'enemy' && u.hp > 0);
  if (livingEnemies.length === 0) return state;

  // Pick unprimed highest-HP enemy first, else highest-HP enemy
  const sortedTargets = [...livingEnemies].sort((a, b) => {
    const aUnprimed = a.prime === null ? 1 : 0;
    const bUnprimed = b.prime === null ? 1 : 0;
    if (aUnprimed !== bUnprimed) return bUnprimed - aUnprimed;
    return b.hp - a.hp;
  });
  const primeTarget = sortedTargets[0];
  const appliedPrime = primeTarget.prime ?? spec.preferredPrime;
  const owElement = primeToElement(appliedPrime);
  const chip = Math.max(0, Math.min(primeTarget.hp - 1, 8));
  const seq = nextActionSeq(state);
  const visualEvents: CombatVisualEvent[] = [];

  pushVisualEvent(visualEvents, seq, 0, state.turn, {
    kind: 'overwatch',
    unitId: 'hero',
    targetUnitId: primeTarget.id,
    element: owElement,
    appliedPrime,
    toX: primeTarget.x,
    toY: primeTarget.y,
    label: 'SWARM OVERWATCH',
  });

  pushVisualEvent(visualEvents, seq, 0, state.turn, {
    kind: 'expose',
    unitId: primeTarget.id,
    targetUnitId: primeTarget.id,
    element: owElement,
    toX: primeTarget.x,
    toY: primeTarget.y,
    label: 'EXPOSED',
  });

  if (chip > 0) {
    pushVisualEvent(visualEvents, seq, 0, state.turn, {
      kind: 'hit',
      unitId: primeTarget.id,
      targetUnitId: primeTarget.id,
      element: owElement,
      toX: primeTarget.x,
      toY: primeTarget.y,
      damage: chip,
      shieldDamage: 0,
      appliedPrime,
      defeated: false,
    });
  }

  let nextFxIdx = 0;
  const effects: FloatingEffect[] = [
    {
      id: `fx_sw_prime_${seq}_${nextFxIdx++}_${primeTarget.id}`,
      x: primeTarget.x,
      y: primeTarget.y,
      label: `SWARM ${spec.preferredPrime.toUpperCase()}`,
      tone: 'combo',
    },
  ];

  const nextUnits = state.units.map((u) => {
    if (u.faction === 'player' && u.hp > 0) {
      effects.push({
        id: `fx_sw_sh_${seq}_${nextFxIdx++}_${u.id}`,
        x: u.x,
        y: u.y,
        label: `+10 SHIELD`,
        tone: 'shield',
      });
      pushVisualEvent(visualEvents, seq, 0, state.turn, {
        kind: 'shield',
        unitId: u.id,
        targetUnitId: u.id,
        element: 'volt',
        toX: u.x,
        toY: u.y,
        shieldAmount: 10,
      });
      return { ...u, shield: u.shield + 10 };
    }
    if (u.id === primeTarget.id) {
      return {
        ...u,
        hp: Math.max(1, u.hp - chip),
        prime: u.prime ?? spec.preferredPrime,
      };
    }
    return u;
  });

  const badge = activeSwarm?.codenameBadge ?? 'TF-SWARM';
  const senderName = leadAgent?.name ?? 'Vespera-IX';
  const callout: SwarmCommsMessage = {
    id: `cmsg_ow_${state.turn}`,
    cycle: campaign.cycle,
    tick: campaign.polityTick,
    timestamp: new Date().toISOString(),
    swarmId: activeSwarm?.id ?? null,
    channel: 'arena_tactical',
    senderId: leadAgent?.id ?? 'agent_vespera',
    senderName,
    senderRole: leadAgent?.officeTitle ?? 'Custos Umbrae',
    mentions: ['player'],
    intent: 'combat_callout',
    body: `@${campaign.profile.name} — [${badge}] Overwatch synchronized: primed ${primeTarget.name} (${spec.preferredPrime.toUpperCase()}) & projected +10 Aether Shield across your squad!`,
    clauseRef: '§4.4 & §12.6',
    providerUsed: 'deterministic',
  };

  const nextState: CombatState = {
    ...state,
    units: nextUnits,
    exposedEnemyIds: Array.from(new Set([...state.exposedEnemyIds, primeTarget.id])),
    swarmOverwatchCharges: charges - 1,
    swarmOverwatchUsedTurn: state.turn,
    combatCommsFeed: [callout, ...(state.combatCommsFeed ?? [])].slice(0, 12),
    floatingEffects: effects,
    lastActionSeq: seq,
    lastActionEvents: visualEvents,
    logs: [
      {
        id: uniqueLogId('log_ow', seq, state.logs, 0),
        turn: state.turn,
        text: `[${badge}] ${senderName} executed Swarm Overwatch: primed & exposed ${primeTarget.name} (${spec.preferredPrime}) and granted +10 Squad Shield!`,
        tone: 'combo' as const,
      },
      ...state.logs,
    ].slice(0, 14),
  };

  nextState.advice = analyzeTacticalBoard(nextState, campaign.profile.companionId);
  return nextState;
}

export const BOUT_PURSES: Record<SpectatorBout['category'], number> = {
  monstrum_match: 180,
  ludi_asyli: 110,
  captivi_arena: 200,
  unterkind_practice: 60,
  poultry_spectacle: 120,
  beast_venatio: 140,
  child_ludus: 90,
  spouse_arena: 160,
  slave_ludus: 80,
  pram_spectacle: 130,
  cruelty_match: 200,
  hybrid_spectacle: 180,
};

export const BOUT_TITLES: Record<SpectatorBout['category'], string> = {
  monstrum_match: 'Ludi Monstrorum — the Monster Games',
  ludi_asyli: 'Ludi Asyli — the Asylum Games',
  captivi_arena: 'Ludi Captivorum — the Captive Games',
  unterkind_practice: "Ludi Unterkind — the Mädchen's First Blood",
  poultry_spectacle: 'Supplicium Gallinaceum — the Rooster Farce',
  beast_venatio: 'The Beast Hunt — Venatio',
  child_ludus: "The Child's Trial — Ludi Pueriles",
  spouse_arena: "The Consort's Duel",
  slave_ludus: 'The Slave Games — Ludi Servorum',
  pram_spectacle: 'The Gilded Pram — Humiliation on the Sand',
  cruelty_match: 'The Red Sand Mandate — the Blood Game',
  hybrid_spectacle: "The Colossus Trial — the Hybrid's Champion",
};

export function buildCombatOutcome(state: CombatState, campaign: CampaignState): CombatOutcome {
  const victory = state.phase === 'victory';
  const nation = campaign.nations.find((n) => n.id === state.nationId);
  const baseDinarii = victory
    ? state.spectatorBout
      ? BOUT_PURSES[state.spectatorBout.category] ?? 0
      : state.missionType === 'assassination'
        ? 190
        : 230
    : 0;
  // A cinematic spectacle card pays its fixed BOUT_PURSES purse. The sovereign
  // commands no combos from the stands, so combo bonuses never inflate it.
  const comboBonus = state.spectatorBout ? 0 : state.combosTriggered * 35;

  // Deterministic rare loot drop on victory
  let lootDrop = null;
  if (victory) {
    const ownedIds = new Set(campaign.inventory.map((i) => i.id));
    const unowned = RARE_LOOT_POOL.filter((item) => !ownedIds.has(item.id));
    if (unowned.length > 0) {
      const idx = (campaign.cycle + state.combosTriggered + state.enemiesDefeated) % unowned.length;
      lootDrop = { ...unowned[idx] };
    }
  }

  const materialsEarned: CombatOutcome['materialsEarned'] = victory
    ? state.missionType === 'gladiator_games'
      ? {
          // The Munera is fought on the Amphitheatrum sand, not a foreign front:
          // gladiator victories always yield arena crafting stock.
          promethium: 2,
          voidShards: state.regulatorsAssassinated > 0 ? 1 : 0,
        }
      : {
          [nation?.primaryResource ?? 'promethium']: 2,
          voidShards: state.regulatorsAssassinated > 0 ? 1 : 0,
        }
    : {};

  const xpEarned = state.spectator ? 0 : victory ? 120 + state.combosTriggered * 30 : 25;
  const dinariiEarned = baseDinarii + comboBonus + (victory ? state.commissionedBonusDinarii ?? 0 : 0);
  // StrategyEngine pays the circuit bonus on sovereign gladiator cards (purse
  // on victory, consolation on defeat). Mirror that exact base so the reported
  // figure matches what settlement pays; spectator/spectacle cards are fixed
  // purses and receive no circuit bonus.
  const circuitBonus =
    !state.spectator && state.missionType === 'gladiator_games'
      ? circuitPurseBonus(
          campaign.arenaRecord,
          victory ? dinariiEarned + 85 : Math.round(xpEarned / 2)
        )
      : 0;

  // Wave 3: report the live crowd demand for arena cards. The met bonus is paid
  // by settlement (strategyEngine) on top of `dinariiEarned` — never folded in.
  const crowdDemand = state.crowdDemand;
  const isArena = state.missionType === 'gladiator_games' || state.spectator === true;
  const crowdDemandMet = crowdDemand && isArena ? evaluateCrowdDemand(state).met : undefined;
  const crowdDemandBonus =
    crowdDemandMet === undefined || !crowdDemand
      ? undefined
      : crowdDemandMet
        ? crowdDemand.rewardDinarii
        : 0;
  // Wave 28: summarise the arena gear worn by the house's fielded units so
  // settlement can credit the humiliation ledger.
  const gearSummary = isArena
    ? arenaGearSummaryForCombat(campaign, state, state.spectatorBout)
    : null;
  // Wave 30: the house roster that actually took the sand, for scar settlement.
  const arenaFighters: Array<{
    fighterKey: string;
    unitId: string;
    name: string;
    survived: boolean;
  }> = [];
  if (isArena) {
    for (const unit of Array.isArray(state.units) ? state.units : []) {
      if (!unit || unit.faction !== 'player') continue;
      const fighterKey = arenaFighterKeyForUnit(campaign, unit.id);
      if (!fighterKey) continue;
      // Wave 39 H1: only roster-backed house fighters enter the Ludus ledgers.
      if (!isLudusFighterKey(campaign, fighterKey)) continue;
      // Wave 39 H1: ridicule-bout victims (`ally_bout_*` units) are stage
      // props, never house fighters in the arena ledgers.
      if (fighterKey.startsWith('ally:bout_') || unit.id.startsWith('ally_bout_')) continue;
      arenaFighters.push({
        fighterKey,
        unitId: unit.id,
        name: unit.name,
        survived: unit.hp > 0,
      });
    }
  }
  // Wave 36 — the enemy champions on the card, for the Rivals' Dossier.
  const arenaFoes: Array<{
    fighterKey: string;
    unitId: string;
    name: string;
    survived: boolean;
  }> = [];
  if (isArena) {
    for (const unit of Array.isArray(state.units) ? state.units : []) {
      if (!unit || unit.faction !== 'enemy') continue;
      // Wave 42 — only champions are rivals: stock champions/aliases or a
      // roleTag branded `champion`/`Rival Champion`. Spectacle beasts, fowl,
      // captives and cadets never enter the Rivals' Dossier.
      if (!isArenaRivalChampionUnit(unit)) continue;
      arenaFoes.push({
        fighterKey: arenaRivalKeyForName(unit.name),
        unitId: unit.id,
        name: unit.name,
        survived: unit.hp > 0,
      });
    }
  }

  return {
    victory,
    nationId: state.nationId,
    missionType: state.missionType,
    turnsTaken: state.turn,
    combosTriggered: state.combosTriggered,
    enemiesDefeated: state.enemiesDefeated,
    regulatorsAssassinated: state.regulatorsAssassinated,
    // The sovereign earns no personal experience from the stands.
    xpEarned,
    dinariiEarned,
    circuitBonus,
    lootDrop: state.spectator ? null : lootDrop,
    materialsEarned: state.spectator ? {} : materialsEarned,
    spectator: state.spectator ?? false,
    spectatorBout: state.spectatorBout
      ? { ...state.spectatorBout, boutId: state.spectatorBout.boutId ?? globalThis.crypto.randomUUID() }
      : undefined,
    ...(state.spectacleVerdict ? { spectacleVerdict: state.spectacleVerdict } : {}),
    ...(crowdDemandMet !== undefined ? { crowdDemandMet, crowdDemandBonus } : {}),
    // The full demand rides along so settlement pays exactly the rewards the
    // verdict card displayed — it is never folded into `dinariiEarned`.
    ...(crowdDemand && isArena ? { crowdDemand } : {}),
    ...(gearSummary && gearSummary.unitCount > 0
      ? {
          gear: {
            spectacle: gearSummary.spectacleBonus,
            infamy: gearSummary.infamyBonus,
            comical: gearSummary.comical > 0,
            humiliation: gearSummary.humiliation > 0,
          },
        }
      : {}),
    ...(arenaFighters.length > 0 ? { arenaFighters } : {}),
    ...(arenaFoes.length > 0 ? { arenaFoes } : {}),
    // Wave 6: the Ludus Magni card metadata rides with the outcome so
    // settlement (still only in strategyEngine) can record the season bout.
    ...(state.arenaOpponent ? { arenaOpponent: state.arenaOpponent } : {}),
    ...(state.arenaStipulation ? { arenaStipulation: state.arenaStipulation } : {}),
    ...(state.arenaSeasonCard ? { arenaSeasonCard: state.arenaSeasonCard } : {}),
  };
}
