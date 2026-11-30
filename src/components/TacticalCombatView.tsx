import React, { useMemo, useState } from 'react';
import { AI_COMPANIONS, ASSET_PATHS, COMBAT_ABILITIES } from '../game/data';
import {
  computeAttackPreview,
  getHeroCombatBonuses,
  getReachableTiles,
  getUnitAt,
  manhattan,
} from '../game/combatEngine';
import { CampaignState, CombatState, CombatUnit } from '../game/types';
import { ElementIcon, TerrainBadgeIcon } from './GothicIcons';

interface TacticalCombatViewProps {
  combat: CombatState;
  campaign: CampaignState;
  onSelectUnit: (unitId: string) => void;
  onSelectAbility: (abilityId: string) => void;
  onMoveUnit: (unitId: string, x: number, y: number) => void;
  onCastAbility: (unitId: string, abilityId: string, x: number, y: number) => void;
  onToggleAdviceHighlight: () => void;
  onActivateCompanionBuff: () => void;
  onTriggerSwarmOverwatch?: () => void;
  onEndTurn: () => void;
  onConcludeCombat: () => void;
}

const TERRAIN_LABEL: Record<string, string> = {
  stone: 'Flagstone',
  high_ground: 'High Ground (+25% DMG, +1 Rng)',
  ruins: 'Ruins Cover (-30% Ranged)',
  oil_trench: 'Promethium Oil (Primes Oiled)',
  aether_conduit: 'Aether Conduit (Primes Charged)',
  barricade: 'Impassable Barricade',
};

export const TacticalCombatView: React.FC<TacticalCombatViewProps> = ({
  combat,
  campaign,
  onSelectUnit,
  onSelectAbility,
  onMoveUnit,
  onCastAbility,
  onToggleAdviceHighlight,
  onActivateCompanionBuff,
  onTriggerSwarmOverwatch,
  onEndTurn,
  onConcludeCombat,
}) => {
  const [hoveredCoord, setHoveredCoord] = useState<{ x: number; y: number } | null>(null);
  const [shaking, setShaking] = useState(false);

  const selectedUnit = combat.units.find(
    (u) => u.id === combat.selectedUnitId && u.faction === 'player' && u.hp > 0
  );
  const selectedAbility = combat.selectedAbilityId
    ? COMBAT_ABILITIES[combat.selectedAbilityId]
    : undefined;

  const bonuses = useMemo(() => getHeroCombatBonuses(campaign), [campaign]);
  const companionDef = AI_COMPANIONS.find((c) => c.id === campaign.profile.companionId) ?? AI_COMPANIONS[0];

  const reachableTiles = useMemo(
    () => (selectedUnit && combat.phase === 'player' ? getReachableTiles(selectedUnit, combat) : []),
    [selectedUnit, combat]
  );

  const selectedUnitTile = selectedUnit
    ? combat.tiles.find((t) => t.x === selectedUnit.x && t.y === selectedUnit.y)
    : undefined;
  const effectiveRange =
    selectedAbility && selectedUnit
      ? selectedAbility.range + (selectedUnitTile?.terrain === 'high_ground' ? 1 : 0)
      : 0;

  const hoveredEnemy = hoveredCoord
    ? combat.units.find((u) => u.hp > 0 && u.faction === 'enemy' && u.x === hoveredCoord.x && u.y === hoveredCoord.y)
    : undefined;

  const hoveredPreview =
    selectedUnit && selectedAbility && hoveredEnemy && selectedAbility.baseDamage > 0
      ? computeAttackPreview(selectedUnit, hoveredEnemy, selectedAbility, combat, bonuses.comboBonusPct)
      : null;

  const triggerShakeIfCombo = () => {
    setShaking(true);
    window.setTimeout(() => setShaking(false), 260);
  };

  const handleTileClick = (x: number, y: number) => {
    if (combat.phase !== 'player') return;
    const unitOnTile = getUnitAt(combat.units, x, y);

    // Selecting an ally unit (unless casting a support ability on them)
    if (unitOnTile && unitOnTile.faction === 'player') {
      if (
        selectedUnit &&
        selectedAbility &&
        (selectedAbility.healsTarget || selectedAbility.grantsShield) &&
        selectedUnit.ap >= selectedAbility.apCost &&
        manhattan(selectedUnit.x, selectedUnit.y, x, y) <= effectiveRange
      ) {
        onCastAbility(selectedUnit.id, selectedAbility.id, x, y);
        return;
      }
      onSelectUnit(unitOnTile.id);
      return;
    }

    // Attacking an enemy unit in range
    if (unitOnTile && unitOnTile.faction === 'enemy' && selectedUnit && selectedAbility) {
      if (
        selectedUnit.ap >= selectedAbility.apCost &&
        selectedAbility.baseDamage > 0 &&
        manhattan(selectedUnit.x, selectedUnit.y, x, y) <= effectiveRange
      ) {
        triggerShakeIfCombo();
        onCastAbility(selectedUnit.id, selectedAbility.id, x, y);
        return;
      }
    }

    // Moving to an empty reachable tile
    if (!unitOnTile && selectedUnit && reachableTiles.some((r) => r.x === x && r.y === y)) {
      onMoveUnit(selectedUnit.id, x, y);
    }
  };

  const playerUnits = combat.units.filter((u) => u.faction === 'player');
  const enemyUnits = combat.units.filter((u) => u.faction === 'enemy' && u.hp > 0);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 h-full">
      {/* Left 8 Columns: 6x5 Hand-Drawn Tactical Battlefield + Action Bar */}
      <div className="xl:col-span-8 flex flex-col gap-4 min-w-0">
        {/* Visually Rich Mission-Matched Cyberpunk-Roman Battlefield Header Bar */}
        <div className="relative rounded-md overflow-hidden border border-[#5B4830] px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <img
            src={
              combat.missionType === 'gladiator_games'
                ? ASSET_PATHS.loreCulture
                : combat.missionType === 'vetting_duel'
                  ? ASSET_PATHS.loreDoctrine
                  : combat.missionType === 'assassination' || combat.missionType === 'brawl'
                    ? ASSET_PATHS.loreHistory
                    : ASSET_PATHS.loreSanctuary
            }
            alt="Battlefield atmosphere"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-center opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#090B13]/96 via-[#0C0E18]/82 to-[#090B13]/72" />
          <div className="relative z-10">
            <div className="flex items-center gap-2 text-xs text-[#E0B04E]">
              <span className="font-display font-bold uppercase tracking-wider">
                {combat.missionType === 'gladiator_games'
                  ? 'Roman Gladiator Games'
                  : combat.missionType === 'vetting_duel'
                    ? 'Gladiatorum Vetting Duel'
                    : combat.missionType === 'brawl'
                      ? 'Under-Forum Alley Brawl'
                      : combat.missionType === 'assassination'
                        ? 'Regulator Neutralization'
                        : 'Imperial Siege'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-[#F5EFE2]">{combat.nationName}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num text-[#3EE8D2]">Turn {combat.turn}</span>
            </div>
            <p className="text-xs text-[#D1CBBF] mt-0.5">
              Click green-outlined tiles to move, select a skill (1–4), and strike enemies to detonate Elemental Combos.
            </p>
          </div>

          <div className="relative z-10 flex items-center gap-2.5">
            {combat.companionBuffActive && (
              <span className="text-xs font-mono-num text-[#66CCB5] font-semibold bg-[#0C2124]/90 border border-[#3EE8D2]/40 px-2.5 py-1 rounded">
                Targeting Lock +25% DMG
              </span>
            )}
            {combat.phase === 'player' ? (
              <button
                type="button"
                onClick={onEndTurn}
                className="px-4 py-2 bg-[#D4A44A] text-[#0D0B0E] font-display font-bold text-xs uppercase tracking-wider rounded hover:bg-[#E4B860] transition-colors whitespace-nowrap shrink-0"
              >
                End Turn [Space]
              </button>
            ) : (
              <button
                type="button"
                onClick={onConcludeCombat}
                className="px-5 py-2 bg-[#D4A44A] text-[#0D0B0E] font-display font-bold text-xs uppercase tracking-wider rounded hover:bg-[#E4B860] transition-colors whitespace-nowrap shrink-0"
              >
                {combat.phase === 'victory' ? 'Claim Victory & Loot' : 'Retreat to War Table'}
              </button>
            )}
          </div>
        </div>

        {/* Combo Detonation Banner */}
        {combat.lastComboBanner && (
          <div
            role="status"
            className="px-4 py-2.5 bg-[#2A1812] border border-[#E06D44] rounded text-center font-display text-sm font-bold tracking-widest text-[#F5DBA0] uppercase"
          >
            Elemental Combo Detonated — {combat.lastComboBanner}
          </div>
        )}

        {/* 6x5 Tactical Grid */}
        <div
          className={`gothic-panel rounded-md p-3 md:p-4 relative ${shaking ? 'animate-board-shake' : ''}`}
          data-testid="tactical-grid"
        >
          <div className="grid grid-cols-6 gap-1.5 md:gap-2">
            {combat.tiles.map((tile) => {
              const unit = getUnitAt(combat.units, tile.x, tile.y);
              const isReachable = reachableTiles.some((r) => r.x === tile.x && r.y === tile.y);
              const isSelected = unit && unit.id === selectedUnit?.id;
              const isAttackable =
                selectedUnit &&
                selectedAbility &&
                selectedUnit.ap >= selectedAbility.apCost &&
                unit &&
                unit.faction === 'enemy' &&
                selectedAbility.baseDamage > 0 &&
                manhattan(selectedUnit.x, selectedUnit.y, tile.x, tile.y) <= effectiveRange;

              const isSupportable =
                selectedUnit &&
                selectedAbility &&
                selectedUnit.ap >= selectedAbility.apCost &&
                unit &&
                unit.faction === 'player' &&
                Boolean(selectedAbility.healsTarget || selectedAbility.grantsShield) &&
                manhattan(selectedUnit.x, selectedUnit.y, tile.x, tile.y) <= effectiveRange;

              const isAdviceMove =
                combat.showAdviceHighlight &&
                combat.advice?.highlightMove?.x === tile.x &&
                combat.advice?.highlightMove?.y === tile.y;
              const isAdviceTarget =
                combat.showAdviceHighlight &&
                combat.advice?.highlightTarget?.x === tile.x &&
                combat.advice?.highlightTarget?.y === tile.y;

              const isExposed = unit && combat.exposedEnemyIds.includes(unit.id);
              const fxHere = combat.floatingEffects.filter((f) => f.x === tile.x && f.y === tile.y);

              const terrainBg =
                tile.terrain === 'high_ground'
                  ? 'bg-[#25211B]'
                  : tile.terrain === 'oil_trench'
                    ? 'bg-[#231815]'
                    : tile.terrain === 'aether_conduit'
                      ? 'bg-[#122220]'
                      : tile.terrain === 'barricade'
                        ? 'bg-[#1B181A]'
                        : tile.terrain === 'ruins'
                          ? 'bg-[#1E1C21]'
                          : 'bg-[#151319]';

              let borderStyle = 'border-[#2E2722]';
              if (isSelected) borderStyle = 'border-[#F5DBA0] ring-2 ring-[#F5DBA0]/70';
              else if (isAdviceMove || isAdviceTarget) borderStyle = 'border-[#4DC4A8] ring-2 ring-[#4DC4A8]/70';
              else if (isAttackable) borderStyle = 'border-[#D94A4A] ring-1 ring-[#D94A4A]/70';
              else if (isSupportable) borderStyle = 'border-[#4DC4A8]';
              else if (isReachable) borderStyle = 'border-[#6A9E7D]';

              return (
                <button
                  key={`${tile.x}-${tile.y}`}
                  type="button"
                  onClick={() => handleTileClick(tile.x, tile.y)}
                  onMouseEnter={() => setHoveredCoord({ x: tile.x, y: tile.y })}
                  onMouseLeave={() => setHoveredCoord(null)}
                  title={`(${tile.x},${tile.y}) ${TERRAIN_LABEL[tile.terrain]}${unit ? ` — ${unit.name}` : ''}`}
                  aria-label={`Tile ${tile.x},${tile.y} ${tile.terrain}${
                    unit ? ` occupied by ${unit.name} HP ${unit.hp} of ${unit.maxHp}` : ''
                  }`}
                  className={`relative min-h-[76px] md:min-h-[88px] rounded border p-1.5 flex flex-col justify-between text-left transition-transform duration-150 ink-hatch-tile focus-visible:outline-2 focus-visible:outline-[#F5DBA0] ${terrainBg} ${borderStyle} ${
                    isReachable || isAttackable || unit ? 'cursor-pointer hover:brightness-115' : 'cursor-default'
                  }`}
                >
                  {/* Top Row: Coords & Terrain Icon */}
                  <div className="flex items-center justify-between w-full">
                    <span className="font-mono-num text-[9px] text-[#786E62]">
                      {tile.x},{tile.y}
                    </span>
                    <div className="flex items-center gap-1">
                      {isExposed && (
                        <span className="font-mono-num text-[9px] font-bold text-[#F5DBA0]">EXP</span>
                      )}
                      <TerrainBadgeIcon terrain={tile.terrain} />
                    </div>
                  </div>

                  {/* Unit Representation */}
                  {unit ? (
                    <div className="w-full space-y-1">
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className={`font-display text-[10px] md:text-[11px] font-bold truncate ${
                            unit.faction === 'player'
                              ? unit.id === 'companion'
                                ? 'text-[#7CE0C9]'
                                : 'text-[#F5DBA0]'
                              : unit.archetype === 'regulator'
                                ? 'text-[#F08E8E]'
                                : 'text-[#EAE1D0]'
                          }`}
                        >
                          {unit.name.split(' ')[0]}
                        </span>
                        {unit.prime && (
                          <span className="font-mono-num text-[9px] uppercase text-[#E09B44]">
                            {unit.prime.slice(0, 3)}
                          </span>
                        )}
                      </div>

                      {/* HP + Shield Bar */}
                      <div className="w-full h-1.5 bg-[#0A090C] rounded overflow-hidden flex">
                        <div
                          className={`h-full ${
                            unit.faction === 'player' ? 'bg-[#3DA68F]' : 'bg-[#B83232]'
                          }`}
                          style={{ width: `${Math.max(4, Math.round((unit.hp / unit.maxHp) * 100))}%` }}
                        />
                      </div>

                      <div className="flex items-center justify-between font-mono-num text-[9px] text-[#C6BAA6]">
                        <span>
                          {unit.hp}/{unit.maxHp}
                          {unit.shield > 0 ? `+${unit.shield}` : ''}
                        </span>
                        {unit.faction === 'player' ? (
                          <span className="text-[#D4A44A]">{unit.ap}AP</span>
                        ) : (
                          <span className="text-[#E06D6D]">
                            {unit.stunned ? 'STUN' : `⚔${unit.intent?.expectedDamage ?? unit.attack}`}
                          </span>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="text-[9px] text-[#7D7265] truncate">
                      {tile.terrain === 'high_ground'
                        ? 'High Grd'
                        : tile.terrain === 'oil_trench'
                          ? 'Oil Pool'
                          : tile.terrain === 'aether_conduit'
                            ? 'Conduit'
                            : tile.terrain === 'barricade'
                              ? 'Blocked'
                              : tile.terrain === 'ruins'
                                ? 'Cover'
                                : ''}
                    </div>
                  )}

                  {/* Floating Combat Numbers */}
                  {fxHere.map((fx) => (
                    <span
                      key={fx.id}
                      className={`pointer-events-none absolute left-1/2 top-1/3 z-30 whitespace-nowrap font-mono-num text-xs font-bold animate-float-damage ${
                        fx.tone === 'combo'
                          ? 'text-[#F5DBA0]'
                          : fx.tone === 'flank'
                            ? 'text-[#7CE0C9]'
                            : fx.tone === 'heal' || fx.tone === 'shield'
                              ? 'text-[#66CCB5]'
                              : 'text-[#F07A7A]'
                      }`}
                    >
                      {fx.label}
                    </span>
                  ))}
                </button>
              );
            })}
          </div>

          {/* Hover Attack Preview Footer */}
          <div className="mt-3 pt-2.5 border-t border-[#2E2722] flex flex-wrap items-center justify-between gap-2 text-xs text-[#A39887]">
            {hoveredPreview && hoveredEnemy ? (
              <div className="flex flex-wrap items-center gap-2 text-[#EAE1D0]">
                <span className="font-display text-[#F5DBA0]">Target: {hoveredEnemy.name}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num text-[#E06D44] font-semibold">
                  Est. {hoveredPreview.damage} DMG
                </span>
                {hoveredPreview.combo && (
                  <span className="font-display font-bold text-[#7CE0C9]">
                    COMBO: {hoveredPreview.combo.name}
                  </span>
                )}
                {hoveredPreview.highGround && <span>High Ground (+25%)</span>}
                {hoveredPreview.flanking && <span>Flank (+35%)</span>}
                {hoveredPreview.exposed && <span>Exposed (+25%)</span>}
              </div>
            ) : (
              <span>
                Combos: Pyro+Volt = Overload AoE · Cryo+Pyro = Thermal Shatter · Volt+Cryo = Superconduct Stun · Void+Any = Lex Annihilation
              </span>
            )}
          </div>
        </div>

        {/* Selected Unit Ability Dock */}
        <div className="gothic-panel rounded-md p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {playerUnits.map((u: CombatUnit) => (
                <button
                  key={u.id}
                  type="button"
                  disabled={u.hp <= 0}
                  onClick={() => onSelectUnit(u.id)}
                  className={`px-3 py-1.5 rounded text-xs font-display border transition-colors ${
                    selectedUnit?.id === u.id
                      ? 'bg-[#2A2218] border-[#D4A44A] text-[#F5DBA0]'
                      : 'bg-[#121015] border-[#342C26] text-[#A39887] hover:border-[#6B573C]'
                  }`}
                >
                  {u.name} · <span className="font-mono-num">{u.ap}/{u.maxAp} AP</span>
                </button>
              ))}
            </div>
            {selectedUnit && (
              <span className="text-xs font-mono-num text-[#A39887]">
                Move: {selectedUnit.hasMoved ? 'Used' : `${selectedUnit.moveRange} Tiles`} · HP {selectedUnit.hp}/{selectedUnit.maxHp}
              </span>
            )}
          </div>

          {selectedUnit && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {selectedUnit.abilityIds.map((abId, idx) => {
                const ab = COMBAT_ABILITIES[abId];
                if (!ab) return null;
                const active = selectedAbility?.id === ab.id;
                const canAfford = selectedUnit.ap >= ab.apCost;
                return (
                  <button
                    key={ab.id}
                    type="button"
                    disabled={!canAfford || combat.phase !== 'player'}
                    onClick={() => onSelectAbility(ab.id)}
                    className={`p-3 rounded border text-left transition-colors ${
                      active
                        ? 'bg-[#261E16] border-[#D4A44A]'
                        : 'bg-[#131117] border-[#342C26] hover:border-[#6B573C]'
                    } disabled:opacity-45`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <ElementIcon element={ab.element} className="w-4 h-4 shrink-0" />
                        <span className="font-display text-xs font-bold text-[#F5DBA0] truncate">
                          [{idx + 1}] {ab.name}
                        </span>
                      </div>
                      <span className="font-mono-num text-[11px] text-[#C89B54] shrink-0">
                        {ab.apCost} AP
                      </span>
                    </div>
                    <p className="text-[11px] text-[#A39887] mt-1 line-clamp-2 leading-snug">
                      {ab.description}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Right 4 Columns: Live AI Companion Battle Advisor + Enemy Intent Telegraphs + Combat Log */}
      <aside className="xl:col-span-4 flex flex-col gap-4">
        {/* AI Companion Strategic Battle Advice Panel */}
        <div className="gothic-panel rounded-md p-4 space-y-3">
          <div className="flex items-start gap-3">
            <img
              src={ASSET_PATHS.companionPortrait}
              alt={companionDef.codeName}
              referrerPolicy="no-referrer"
              className="w-14 h-14 rounded object-cover border border-[#3DA68F]/70 shrink-0"
            />
            <div className="min-w-0">
              <div className="font-display text-sm font-bold text-[#7CE0C9]">
                {companionDef.codeName} Tactical Link
              </div>
              <div className="text-[11px] text-[#A39887]">{companionDef.councilOrder}</div>
            </div>
          </div>

          {combat.advice && (
            <div className="gothic-surface p-3 rounded space-y-1.5">
              <div className="font-display text-xs font-bold text-[#F5DBA0]">
                {combat.advice.headline}
              </div>
              <p className="text-xs text-[#D4CBB8] leading-relaxed">{combat.advice.reasoning}</p>
              <p className="text-[11px] italic text-[#8BA8A0] pt-1 border-t border-[#2E2B33]">
                {combat.advice.lexClause}
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-1 gap-2">
            <button
              type="button"
              disabled={combat.phase !== 'player' || combat.companionBuffCooldown > 0}
              onClick={onActivateCompanionBuff}
              className="w-full px-3.5 py-2.5 bg-[#132925] text-[#7CE0C9] border border-[#3DA68F] font-display font-bold text-xs uppercase tracking-wider rounded hover:bg-[#1A3832] disabled:opacity-45 transition-colors"
            >
              {combat.companionBuffCooldown > 0
                ? `Targeting Lock Recharging (${combat.companionBuffCooldown}T)`
                : `Apply Buff & ${combat.advice?.suggestedBuffLabel ?? 'Expose Target'}`}
            </button>

            {onTriggerSwarmOverwatch && (combat.swarmOverwatchCharges ?? 0) > 0 && (
              <button
                type="button"
                disabled={
                  combat.phase !== 'player' || combat.swarmOverwatchUsedTurn === combat.turn
                }
                onClick={onTriggerSwarmOverwatch}
                className="w-full px-3.5 py-2.5 bg-[#102427] text-[#8CF5E7] border border-[#3EE8D2] font-display font-bold text-xs uppercase tracking-wider rounded hover:bg-[#16353A] disabled:opacity-45 transition-colors"
              >
                Swarm Overwatch Strike · 0 AP ({combat.swarmOverwatchCharges} Left)
              </button>
            )}

            <button
              type="button"
              onClick={onToggleAdviceHighlight}
              className={`w-full px-3.5 py-2 text-xs font-display uppercase tracking-wider rounded border transition-colors ${
                combat.showAdviceHighlight
                  ? 'bg-[#261E16] border-[#D4A44A] text-[#F5DBA0]'
                  : 'bg-[#151318] border-[#3B322B] text-[#C6BAA6] hover:border-[#6B573C]'
              }`}
            >
              {combat.showAdviceHighlight ? 'Hide Recommended Tiles' : 'Highlight Recommended Move'}
            </button>
          </div>
        </div>

        {/* Enemy Intent Telegraphs */}
        <div className="gothic-panel rounded-md p-4 space-y-2.5">
          <h3 className="font-display text-xs uppercase tracking-wider text-[#F08E8E]">
            Hostile Intent Telegraphs ({enemyUnits.length})
          </h3>
          {enemyUnits.length === 0 ? (
            <p className="text-xs text-[#66CCB5]">All hostile units neutralized.</p>
          ) : (
            <div className="space-y-2">
              {enemyUnits.map((e) => (
                <div key={e.id} className="gothic-surface p-2.5 rounded text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display font-semibold text-[#EAE1D0] truncate">{e.name}</span>
                    <span className="font-mono-num text-[#F08E8E] shrink-0">
                      HP {e.hp}/{e.maxHp}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-[#A39887] mt-1">
                    <span>{e.intent?.label}</span>
                    <span className="font-mono-num text-[#D4A44A]">
                      {e.prime ? `Primed: ${e.prime.toUpperCase()}` : `Armor ${e.armor}`}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Tactical Ledger / Combat Log */}
        <div className="gothic-panel rounded-md p-4 flex-1 min-h-[160px] flex flex-col">
          <h3 className="font-display text-xs uppercase tracking-wider text-[#C89B54] mb-2">
            Battlefield Chronicle
          </h3>
          <div className="space-y-1.5 overflow-y-auto max-h-[210px] pr-1 text-xs">
            {combat.logs.map((entry) => (
              <div
                key={entry.id}
                className={`leading-snug pb-1.5 border-b border-[#252028] ${
                  entry.tone === 'combo'
                    ? 'text-[#F5DBA0]'
                    : entry.tone === 'warning'
                      ? 'text-[#F08E8E]'
                      : entry.tone === 'victory'
                        ? 'text-[#7CE0C9]'
                        : 'text-[#C6BAA6]'
                }`}
              >
                <span className="font-mono-num text-[10px] text-[#7D7265] mr-1.5">T{entry.turn}</span>
                {entry.text}
              </div>
            ))}
          </div>
        </div>
      </aside>
    </div>
  );
};
