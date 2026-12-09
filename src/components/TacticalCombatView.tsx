import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { motion, MotionConfig, useAnimate, useReducedMotion } from 'motion/react';
import { AI_COMPANIONS, ASSET_PATHS, COMBAT_ABILITIES } from '../game/data';
import {
  computeAttackPreview,
  getHeroCombatBonuses,
  getReachableTiles,
  getUnitAt,
  manhattan,
} from '../game/combatEngine';
import {
  CampaignState,
  CombatState,
  CombatUnit,
  CombatVisualEvent,
  ElementType,
  FloatingEffect,
} from '../game/types';
import { ElementIcon, TerrainBadgeIcon } from './GothicIcons';
import { UnitSprite, UnitAnimState } from './combat/UnitSprite';
import { ActiveVfxItem, DefeatGhost, TacticalVfxLayer } from './combat/TacticalVfxLayer';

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

interface BufferedFloatingEffect extends FloatingEffect {
  expiresAt: number;
}

interface MoveAnimState {
  dx: number;
  dy: number;
  key: number;
}

interface MotionKeyframeOffset {
  x: number[];
  y: number[];
  scale?: number[];
  key: number;
}

const TERRAIN_LABEL: Record<string, string> = {
  stone: 'Flagstone',
  high_ground: 'High Ground (+25% DMG, +1 Rng)',
  ruins: 'Ruins Cover (-30% Ranged)',
  oil_trench: 'Promethium Oil (Primes Oiled)',
  aether_conduit: 'Aether Conduit (Primes Charged)',
  barricade: 'Impassable Barricade',
};

const PRIME_BADGE_STYLE: Record<string, string> = {
  oiled: 'text-[#E06D44] border-[#E06D44]/50 bg-[#2A1712]',
  frosted: 'text-[#74A5E6] border-[#74A5E6]/50 bg-[#121D2E]',
  charged: 'text-[#3EE8D2] border-[#3EE8D2]/50 bg-[#0F2426]',
  corrupted: 'text-[#B778D6] border-[#B778D6]/50 bg-[#22142B]',
};

const MELEE_ABILITY_IDS = new Set(['beast_maul', 'beast_pounce', 'void_stiletto']);
const ARTILLERY_ABILITY_IDS = new Set(['promethium_salvo', 'orbital_lance']);

function getNormalizedDir(fromX: number, fromY: number, toX: number, toY: number): { vx: number; vy: number } {
  const dx = toX - fromX;
  const dy = toY - fromY;
  const len = Math.hypot(dx, dy) || 1;
  return { vx: dx / len, vy: dy / len };
}

interface TacticalUnitTokenProps {
  unit: CombatUnit;
  unitAnim: UnitAnimState;
  isExposed: boolean;
  moveInfo?: MoveAnimState;
  motionOffset?: MotionKeyframeOffset;
  reducedMotion: boolean | null;
}

const TacticalUnitToken: React.FC<TacticalUnitTokenProps> = ({
  unit,
  unitAnim,
  isExposed,
  moveInfo,
  motionOffset,
  reducedMotion,
}) => {
  const [scope, animate] = useAnimate<HTMLDivElement>();
  const moveControlsRef = useRef<ReturnType<typeof animate> | null>(null);

  useLayoutEffect(() => {
    const el = scope.current;
    if (!el) return;
    if (!moveInfo || reducedMotion) {
      if (moveControlsRef.current) {
        moveControlsRef.current.complete();
        moveControlsRef.current = null;
      }
      return;
    }
    if (moveControlsRef.current) {
      moveControlsRef.current.stop();
    }
    moveControlsRef.current = animate(
      el,
      { x: [moveInfo.dx, 0], y: [moveInfo.dy, 0] },
      { duration: 0.28, ease: [0.22, 1, 0.36, 1] }
    );
  }, [moveInfo, reducedMotion, animate, scope]);

  useEffect(() => {
    return () => {
      moveControlsRef.current?.stop();
      moveControlsRef.current = null;
    };
  }, []);

  return (
    <div
      ref={scope}
      data-testid={`tactical-unit-${unit.id}`}
      data-unit-id={unit.id}
      data-anim-state={unitAnim}
      data-facing={unit.facing}
      className="w-full pointer-events-none relative z-10"
    >
      <motion.div
        animate={
          motionOffset
            ? {
                x: motionOffset.x,
                y: motionOffset.y,
                scale: motionOffset.scale ?? 1,
              }
            : { x: 0, y: 0, scale: 1 }
        }
        transition={{
          duration: reducedMotion ? 0 : 0.26,
          ease: [0.22, 1, 0.36, 1],
        }}
        className="w-full space-y-0.5"
      >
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
            <span
              className={`font-mono-num text-[8px] uppercase px-1 rounded border leading-tight ${
                PRIME_BADGE_STYLE[unit.prime] ?? 'text-[#E09B44] border-[#E09B44]/40'
              }`}
            >
              {unit.prime.slice(0, 3)}
            </span>
          )}
        </div>

        <UnitSprite unit={unit} animState={unitAnim} isExposed={isExposed} />

        {/* HP + Shield Bar */}
        <div className="w-full flex items-center gap-0.5">
          <div className="flex-1 h-1.5 bg-[#0A090C] rounded overflow-hidden">
            <div
              className={`h-full transition-all duration-200 ${
                unit.faction === 'player' ? 'bg-[#3DA68F]' : 'bg-[#B83232]'
              }`}
              style={{ width: `${Math.max(4, Math.round((unit.hp / unit.maxHp) * 100))}%` }}
            />
          </div>
          {unit.shield > 0 && (
            <div
              data-testid={`unit-shield-bar-${unit.id}`}
              className="h-1.5 bg-[#3EE8D2] rounded"
              style={{
                width: `${Math.min(36, Math.max(12, Math.round((unit.shield / Math.max(12, unit.maxHp * 0.4)) * 32)))}%`,
              }}
            />
          )}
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
      </motion.div>
    </div>
  );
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
  const reducedMotion = useReducedMotion();
  const [hoveredCoord, setHoveredCoord] = useState<{ x: number; y: number } | null>(null);
  const [shaking, setShaking] = useState(false);

  const gridRef = useRef<HTMLDivElement | null>(null);
  const cellSizeRef = useRef<{ w: number; h: number }>({ w: 110, h: 92 });

  const [animStateMap, setAnimStateMap] = useState<Record<string, UnitAnimState>>({});
  const [moveAnimMap, setMoveAnimMap] = useState<Record<string, MoveAnimState>>({});
  const [motionOffsetMap, setMotionOffsetMap] = useState<Record<string, MotionKeyframeOffset>>({});
  const [activeVfx, setActiveVfx] = useState<ActiveVfxItem[]>([]);
  const [defeatGhosts, setDefeatGhosts] = useState<DefeatGhost[]>([]);
  const [activeFloatingFx, setActiveFloatingFx] = useState<BufferedFloatingEffect[]>([]);
  const [playbackUnitsOverride, setPlaybackUnitsOverride] = useState<CombatUnit[] | null>(null);

  const hasMountedRef = useRef<boolean>(false);
  const lastSeenSeqRef = useRef<number>(combat.lastActionSeq ?? 0);
  const prevUnitsRef = useRef<CombatUnit[]>(combat.units);
  const prevFloatingEffectsRef = useRef<FloatingEffect[]>(combat.floatingEffects);
  const prevTurnRef = useRef<number>(combat.turn);
  const prevNationRef = useRef<string>(combat.nationId);
  const prevMissionRef = useRef<CombatState['missionType']>(combat.missionType);
  const moveCounterRef = useRef<number>(0);
  const motionCounterRef = useRef<number>(0);
  const vfxCounterRef = useRef<number>(0);
  const beatTimersRef = useRef<number[]>([]);
  const fxTimersRef = useRef<number[]>([]);
  const shakeTimerRef = useRef<number | null>(null);

  const scheduleFxTimer = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      fxTimersRef.current = fxTimersRef.current.filter((t) => t !== id);
      fn();
    }, ms);
    fxTimersRef.current.push(id);
    return id;
  }, []);

  const scheduleBeatTimer = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      beatTimersRef.current = beatTimersRef.current.filter((t) => t !== id);
      fn();
    }, ms);
    beatTimersRef.current.push(id);
    return id;
  }, []);

  const preemptPlayback = useCallback(() => {
    for (const id of beatTimersRef.current) {
      window.clearTimeout(id);
    }
    beatTimersRef.current = [];
    setPlaybackUnitsOverride(null);
  }, []);

  const resetVisualTracking = useCallback(() => {
    for (const id of beatTimersRef.current) {
      window.clearTimeout(id);
    }
    beatTimersRef.current = [];
    for (const id of fxTimersRef.current) {
      window.clearTimeout(id);
    }
    fxTimersRef.current = [];
    if (shakeTimerRef.current !== null) {
      window.clearTimeout(shakeTimerRef.current);
      shakeTimerRef.current = null;
    }
    setPlaybackUnitsOverride(null);
    setActiveVfx([]);
    setDefeatGhosts([]);
    setActiveFloatingFx([]);
    setAnimStateMap({});
    setMoveAnimMap({});
    setMotionOffsetMap({});
    setShaking(false);
  }, []);

  const triggerBoardShake = useCallback(() => {
    if (reducedMotion) return;
    if (shakeTimerRef.current !== null) {
      window.clearTimeout(shakeTimerRef.current);
    }
    setShaking(true);
    shakeTimerRef.current = window.setTimeout(() => {
      setShaking(false);
      shakeTimerRef.current = null;
    }, 260);
  }, [reducedMotion]);

  const pushFloatingEffects = useCallback(
    (incoming: FloatingEffect[]) => {
      if (incoming.length === 0) return;
      const ttl = reducedMotion ? 350 : 950;
      const now = Date.now();
      setActiveFloatingFx((prev) => {
        const seenIds = new Set(prev.map((p) => p.id));
        const additions: Array<FloatingEffect & { expiresAt: number }> = [];
        for (const f of incoming) {
          if (seenIds.has(f.id)) continue;
          seenIds.add(f.id);
          additions.push({ ...f, expiresAt: now + ttl });
        }
        if (additions.length === 0) return prev;
        return [...prev, ...additions];
      });
      scheduleFxTimer(() => {
        const cutoff = Date.now();
        setActiveFloatingFx((prev) => prev.filter((f) => f.expiresAt > cutoff + 20));
      }, ttl + 30);
    },
    [reducedMotion, scheduleFxTimer]
  );

  const pushVfxItem = useCallback(
    (draft: Omit<ActiveVfxItem, 'id' | 'expiresAt'>, durationMs: number) => {
      const id = `vfx_${++vfxCounterRef.current}`;
      const expiresAt = Date.now() + durationMs;
      setActiveVfx((prev) => [...prev, { ...draft, id, expiresAt }]);
      scheduleFxTimer(() => {
        setActiveVfx((prev) => prev.filter((item) => item.id !== id));
      }, durationMs);
    },
    [scheduleFxTimer]
  );

  const setUnitTempAnim = useCallback(
    (unitId: string, state: UnitAnimState, durationMs: number) => {
      setAnimStateMap((prev) => ({ ...prev, [unitId]: state }));
      scheduleFxTimer(() => {
        setAnimStateMap((prev) => {
          if (prev[unitId] !== state) return prev;
          const next = { ...prev };
          delete next[unitId];
          return next;
        });
      }, durationMs);
    },
    [scheduleFxTimer]
  );

  const spawnDefeatGhost = useCallback(
    (unitSnapshot: CombatUnit, x: number, y: number, element: ElementType = 'physical') => {
      const ttl = reducedMotion ? 160 : 520;
      const id = `ghost_${unitSnapshot.id}_${++vfxCounterRef.current}`;
      setDefeatGhosts((prev) => [
        ...prev.filter((g) => g.unit.id !== unitSnapshot.id),
        { id, unit: unitSnapshot, x, y, element, expiresAt: Date.now() + ttl },
      ]);
      scheduleFxTimer(() => {
        setDefeatGhosts((prev) => prev.filter((g) => g.id !== id));
      }, ttl);
    },
    [reducedMotion, scheduleFxTimer]
  );

  const playVisualEvents = useCallback(
    (events: CombatVisualEvent[], preUnitsSnapshot: CombatUnit[]) => {
      const scale = reducedMotion ? 0.15 : 1;
      let shouldShake = false;

      for (const ev of events) {
        if (ev.kind === 'move') {
          const fromX = ev.fromX ?? ev.toX;
          const fromY = ev.fromY ?? ev.toY;
          const dx = reducedMotion ? 0 : (fromX - ev.toX) * cellSizeRef.current.w;
          const dy = reducedMotion ? 0 : (fromY - ev.toY) * cellSizeRef.current.h;
          const key = ++moveCounterRef.current;
          setMoveAnimMap((prev) => ({ ...prev, [ev.unitId]: { dx, dy, key } }));
          setUnitTempAnim(ev.unitId, 'move', Math.round(280 * scale));
          pushVfxItem(
            {
              kind: 'trail',
              element: 'volt',
              fromX,
              fromY,
              toX: ev.toX,
              toY: ev.toY,
            },
            Math.round(340 * scale)
          );
          scheduleFxTimer(() => {
            setMoveAnimMap((prev) => {
              if (prev[ev.unitId]?.key !== key) return prev;
              const next = { ...prev };
              delete next[ev.unitId];
              return next;
            });
          }, Math.round(300 * scale));
        } else if (ev.kind === 'attack') {
          const fromX = ev.fromX ?? ev.toX;
          const fromY = ev.fromY ?? ev.toY;
          const ability = ev.abilityId ? COMBAT_ABILITIES[ev.abilityId] : undefined;
          const isSupport = Boolean(ability?.healsTarget || ability?.grantsShield);
          const isArtillery = Boolean(
            (ev.abilityId && ARTILLERY_ABILITY_IDS.has(ev.abilityId)) || ev.unitId === 'enemy_turret'
          );
          const dist = manhattan(fromX, fromY, ev.toX, ev.toY);
          const isMelee =
            !isSupport &&
            !isArtillery &&
            (Boolean(ev.abilityId && MELEE_ABILITY_IDS.has(ev.abilityId)) ||
              (dist <= 1 && ev.abilityId !== 'bolter_shot'));

          const { vx, vy } = getNormalizedDir(fromX, fromY, ev.toX, ev.toY);
          setUnitTempAnim(ev.unitId, 'attack', Math.round(320 * scale));

          if (!reducedMotion) {
            const motionKey = ++motionCounterRef.current;
            const offset: MotionKeyframeOffset = isSupport
              ? { x: [0, 0, 0], y: [0, -7, 0], scale: [1, 1.06, 1], key: motionKey }
              : isArtillery
                ? { x: [0, 0, 0], y: [0, 4, -5, 0], scale: [1, 0.96, 1.05, 1], key: motionKey }
                : isMelee
                  ? { x: [0, vx * 18, 0], y: [0, vy * 14, 0], key: motionKey }
                  : { x: [0, -vx * 7, 0], y: [0, -vy * 4, 0], key: motionKey };
            setMotionOffsetMap((prev) => ({ ...prev, [ev.unitId]: offset }));
            scheduleFxTimer(() => {
              setMotionOffsetMap((prev) => {
                if (prev[ev.unitId]?.key !== motionKey) return prev;
                const next = { ...prev };
                delete next[ev.unitId];
                return next;
              });
            }, 310);
          }

          const elem = ev.element ?? ability?.element ?? 'physical';
          if (isSupport) {
            pushVfxItem(
              {
                kind: 'pulse',
                element: elem,
                fromX,
                fromY,
                toX: ev.toX,
                toY: ev.toY,
              },
              Math.round(440 * scale)
            );
          } else {
            pushVfxItem(
              {
                kind: isMelee ? 'slash' : 'projectile',
                element: elem,
                fromX,
                fromY,
                toX: ev.toX,
                toY: ev.toY,
                abilityId: ev.abilityId,
              },
              Math.round(360 * scale)
            );
            if (ev.isAoE) {
              pushVfxItem(
                {
                  kind: 'aoe',
                  element: elem,
                  fromX,
                  fromY,
                  toX: ev.toX,
                  toY: ev.toY,
                  abilityId: ev.abilityId,
                },
                Math.round(460 * scale)
              );
            }
          }
        } else if (ev.kind === 'hit') {
          shouldShake = true;
          const elem = ev.element ?? 'physical';
          const fromX = ev.fromX ?? ev.toX;
          const fromY = ev.fromY ?? ev.toY;
          const { vx, vy } = getNormalizedDir(fromX, fromY, ev.toX, ev.toY);
          setUnitTempAnim(ev.unitId, 'hit', Math.round(260 * scale));
          if (!reducedMotion) {
            const motionKey = ++motionCounterRef.current;
            setMotionOffsetMap((prev) => ({
              ...prev,
              [ev.unitId]: { x: [0, vx * 7, -vx * 3, 0], y: [0, vy * 5, 0], key: motionKey },
            }));
            scheduleFxTimer(() => {
              setMotionOffsetMap((prev) => {
                if (prev[ev.unitId]?.key !== motionKey) return prev;
                const next = { ...prev };
                delete next[ev.unitId];
                return next;
              });
            }, 260);
          }
          pushVfxItem(
            {
              kind: 'hit',
              element: elem,
              fromX,
              fromY,
              toX: ev.toX,
              toY: ev.toY,
            },
            Math.round(300 * scale)
          );
        } else if (ev.kind === 'combo') {
          shouldShake = true;
          const elem = ev.element ?? 'volt';
          pushVfxItem(
            {
              kind: 'combo',
              element: elem,
              comboId: ev.comboId,
              fromX: ev.fromX ?? ev.toX,
              fromY: ev.fromY ?? ev.toY,
              toX: ev.toX,
              toY: ev.toY,
            },
            Math.round(520 * scale)
          );
          if (ev.comboId === 'overload') {
            pushVfxItem(
              {
                kind: 'aoe',
                element: 'pyro',
                fromX: ev.toX,
                fromY: ev.toY,
                toX: ev.toX,
                toY: ev.toY,
              },
              Math.round(480 * scale)
            );
          }
        } else if (
          ev.kind === 'heal' ||
          ev.kind === 'shield' ||
          ev.kind === 'buff' ||
          ev.kind === 'expose' ||
          ev.kind === 'overwatch' ||
          ev.kind === 'stun_recover'
        ) {
          if (ev.kind === 'overwatch') shouldShake = true;
          pushVfxItem(
            {
              kind: 'pulse',
              element: ev.element ?? (ev.kind === 'heal' || ev.kind === 'shield' ? 'volt' : 'physical'),
              fromX: ev.fromX ?? ev.toX,
              fromY: ev.fromY ?? ev.toY,
              toX: ev.toX,
              toY: ev.toY,
            },
            Math.round(440 * scale)
          );
        } else if (ev.kind === 'defeat') {
          const snap = preUnitsSnapshot.find((u) => u.id === ev.unitId);
          if (snap) {
            spawnDefeatGhost(snap, ev.toX, ev.toY, ev.element ?? 'physical');
          }
        }
      }

      if (shouldShake) {
        triggerBoardShake();
      }
    },
    [
      pushVfxItem,
      reducedMotion,
      scheduleFxTimer,
      setUnitTempAnim,
      spawnDefeatGhost,
      triggerBoardShake,
    ]
  );

  // Measure grid tile pitch for smooth coordinate-delta interpolation
  useEffect(() => {
    const el = gridRef.current;
    if (!el) return;

    const measure = () => {
      const children = el.children;
      if (children.length >= 7) {
        const first = children[0] as HTMLElement;
        const right = children[1] as HTMLElement;
        const below = children[6] as HTMLElement;
        const dx = right.offsetLeft - first.offsetLeft;
        const dy = below.offsetTop - first.offsetTop;
        if (dx > 10 && dy > 10) {
          cellSizeRef.current = { w: dx, h: dy };
          return;
        }
      }
      if (el.clientWidth > 0 && el.clientHeight > 0) {
        cellSizeRef.current = { w: el.clientWidth / 6, h: el.clientHeight / 5 };
      }
    };

    measure();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(measure);
      ro.observe(el);
      return () => ro.disconnect();
    }
  }, []);

  // Cleanup all timers on unmount
  useEffect(() => {
    return () => {
      for (const id of beatTimersRef.current) window.clearTimeout(id);
      for (const id of fxTimersRef.current) window.clearTimeout(id);
      if (shakeTimerRef.current !== null) window.clearTimeout(shakeTimerRef.current);
    };
  }, []);

  // React to combat state transitions (engine visual events + legacy save diff fallback)
  useEffect(() => {
    const seq = combat.lastActionSeq ?? 0;

    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      lastSeenSeqRef.current = seq;
      prevUnitsRef.current = combat.units;
      prevFloatingEffectsRef.current = combat.floatingEffects;
      prevTurnRef.current = combat.turn;
      prevNationRef.current = combat.nationId;
      prevMissionRef.current = combat.missionType;
      return;
    }

    // Reset tracking without animating if a different encounter or earlier save is loaded while mounted
    if (
      seq < lastSeenSeqRef.current ||
      combat.nationId !== prevNationRef.current ||
      combat.turn < prevTurnRef.current ||
      combat.missionType !== prevMissionRef.current
    ) {
      resetVisualTracking();
      lastSeenSeqRef.current = seq;
      prevUnitsRef.current = combat.units;
      prevFloatingEffectsRef.current = combat.floatingEffects;
      prevTurnRef.current = combat.turn;
      prevNationRef.current = combat.nationId;
      prevMissionRef.current = combat.missionType;
      return;
    }

    const prevUnits = prevUnitsRef.current;
    const prevFloatingEffects = prevFloatingEffectsRef.current;
    const prevTurn = prevTurnRef.current;
    const events = combat.lastActionEvents ?? [];

    if (seq > lastSeenSeqRef.current && events.length > 0) {
      preemptPlayback();
      const isEnemyTurn = combat.turn > prevTurn;

      if (isEnemyTurn) {
        // Group events by stepIndex for non-blocking sequential enemy-turn playback
        const grouped = new Map<number, CombatVisualEvent[]>();
        for (const ev of events) {
          const list = grouped.get(ev.stepIndex) ?? [];
          list.push(ev);
          grouped.set(ev.stepIndex, list);
        }
        const steps = Array.from(grouped.entries())
          .sort((a, b) => a[0] - b[0])
          .map(([, list]) => list);

        if (reducedMotion || steps.length <= 1) {
          pushFloatingEffects(combat.floatingEffects);
          playVisualEvents(events, prevUnits);
        } else {
          let workingUnits = prevUnits.map((u) => ({ ...u }));
          setPlaybackUnitsOverride(workingUnits);

          const stepDuration = 320;
          steps.forEach((stepEvents, idx) => {
            const stepDelay = idx * stepDuration;
            const moveEvents = stepEvents.filter((e) => e.kind === 'move' || e.kind === 'stun_recover');
            const actionEvents = stepEvents.filter((e) => e.kind !== 'move' && e.kind !== 'stun_recover');

            // Beat part 1: movement / stun recovery
            scheduleBeatTimer(() => {
              if (moveEvents.length > 0) {
                workingUnits = workingUnits.map((u) => {
                  const mv = moveEvents.find((m) => m.unitId === u.id && m.kind === 'move');
                  if (mv) {
                    return {
                      ...u,
                      x: mv.toX,
                      y: mv.toY,
                      facing: (mv.toX >= (mv.fromX ?? mv.toX) ? 'right' : 'left') as 'left' | 'right',
                    };
                  }
                  const stunRec = moveEvents.find((m) => m.unitId === u.id && m.kind === 'stun_recover');
                  if (stunRec) {
                    return { ...u, stunned: false };
                  }
                  return u;
                });
                setPlaybackUnitsOverride(workingUnits);
                playVisualEvents(moveEvents, workingUnits);
              }
            }, stepDelay);

            // Beat part 2: attack -> hit -> defeat + floating popup
            const actionDelay = stepDelay + (moveEvents.length > 0 ? 115 : 0);
            scheduleBeatTimer(() => {
              if (actionEvents.length > 0) {
                const preBeatUnits = workingUnits;
                workingUnits = workingUnits.map((u) => {
                  const atk = actionEvents.find((a) => a.kind === 'attack' && a.unitId === u.id);
                  if (atk) {
                    return {
                      ...u,
                      facing: (atk.toX >= u.x ? 'right' : 'left') as 'left' | 'right',
                    };
                  }
                  const hit = actionEvents.find((h) => h.kind === 'hit' && h.unitId === u.id);
                  if (hit) {
                    const dmg = hit.damage ?? 0;
                    const shdAbs = Math.min(u.shield, dmg);
                    const hpLoss = Math.max(0, dmg - shdAbs);
                    return {
                      ...u,
                      shield: Math.max(0, u.shield - shdAbs),
                      hp: Math.max(0, u.hp - hpLoss),
                    };
                  }
                  return u;
                });
                setPlaybackUnitsOverride(workingUnits);
                playVisualEvents(actionEvents, preBeatUnits);

                const stepFloating: FloatingEffect[] = [];
                for (const ev of actionEvents) {
                  if (ev.kind === 'hit' && ev.damage !== undefined) {
                    stepFloating.push({
                      id: `fx_step_${seq}_${idx}_${ev.id}`,
                      x: ev.toX,
                      y: ev.toY,
                      label: `-${ev.damage}`,
                      tone: 'damage',
                    });
                  }
                }
                pushFloatingEffects(stepFloating);
              }
            }, actionDelay);
          });

          scheduleBeatTimer(() => {
            setPlaybackUnitsOverride(null);
          }, steps.length * stepDuration + 180);
        }
      } else {
        pushFloatingEffects(combat.floatingEffects);
        playVisualEvents(events, prevUnits);
      }
    } else if (
      combat.lastActionSeq === undefined &&
      (combat.units !== prevUnits || combat.floatingEffects !== prevFloatingEffects)
    ) {
      // Legacy save fallback: diff prevUnits vs combat.units when no lastActionSeq exists
      pushFloatingEffects(combat.floatingEffects);

      const scale = reducedMotion ? 0.15 : 1;
      let anyHit = false;
      for (const nextU of combat.units) {
        const prevU = prevUnits.find((p) => p.id === nextU.id);
        if (!prevU) continue;
        if (prevU.hp > 0 && nextU.hp > 0 && (prevU.x !== nextU.x || prevU.y !== nextU.y)) {
          const dx = reducedMotion ? 0 : (prevU.x - nextU.x) * cellSizeRef.current.w;
          const dy = reducedMotion ? 0 : (prevU.y - nextU.y) * cellSizeRef.current.h;
          const key = ++moveCounterRef.current;
          setMoveAnimMap((prev) => ({ ...prev, [nextU.id]: { dx, dy, key } }));
          setUnitTempAnim(nextU.id, 'move', Math.round(280 * scale));
          pushVfxItem(
            { kind: 'trail', element: 'volt', fromX: prevU.x, fromY: prevU.y, toX: nextU.x, toY: nextU.y },
            Math.round(320 * scale)
          );
          scheduleFxTimer(() => {
            setMoveAnimMap((prev) => {
              if (prev[nextU.id]?.key !== key) return prev;
              const next = { ...prev };
              delete next[nextU.id];
              return next;
            });
          }, Math.round(300 * scale));
        }
        if (nextU.hp < prevU.hp || nextU.shield < prevU.shield) {
          anyHit = true;
          setUnitTempAnim(nextU.id, 'hit', Math.round(260 * scale));
          pushVfxItem(
            { kind: 'hit', element: 'physical', fromX: prevU.x, fromY: prevU.y, toX: prevU.x, toY: prevU.y },
            Math.round(280 * scale)
          );
        }
        if (prevU.hp > 0 && nextU.hp === 0) {
          spawnDefeatGhost(prevU, prevU.x, prevU.y, 'physical');
        }
      }
      if (anyHit) {
        triggerBoardShake();
      }
    }

    lastSeenSeqRef.current = seq;
    prevUnitsRef.current = combat.units;
    prevFloatingEffectsRef.current = combat.floatingEffects;
    prevTurnRef.current = combat.turn;
    prevNationRef.current = combat.nationId;
    prevMissionRef.current = combat.missionType;
  }, [
    combat,
    playVisualEvents,
    preemptPlayback,
    pushFloatingEffects,
    pushVfxItem,
    reducedMotion,
    resetVisualTracking,
    scheduleBeatTimer,
    scheduleFxTimer,
    setUnitTempAnim,
    spawnDefeatGhost,
    triggerBoardShake,
  ]);

  const displayUnits = playbackUnitsOverride ?? combat.units;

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

  const handleTileClick = (x: number, y: number) => {
    preemptPlayback();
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
    <MotionConfig reducedMotion="user">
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
                  onClick={() => {
                    preemptPlayback();
                    onEndTurn();
                  }}
                  className="px-4 py-2 bg-[#D4A44A] text-[#0D0B0E] font-display font-bold text-xs uppercase tracking-wider rounded hover:bg-[#E4B860] transition-colors whitespace-nowrap shrink-0"
                >
                  End Turn [Space]
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    preemptPlayback();
                    onConcludeCombat();
                  }}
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
            <div className="relative">
              <div ref={gridRef} className="grid grid-cols-6 gap-1.5 md:gap-2">
                {combat.tiles.map((tile) => {
                  const unit = getUnitAt(displayUnits, tile.x, tile.y);
                  const isReachable = reachableTiles.some((r) => r.x === tile.x && r.y === tile.y);
                  const isSelected = unit && unit.id === selectedUnit?.id;
                  const isAttackable =
                    !playbackUnitsOverride &&
                    selectedUnit &&
                    selectedAbility &&
                    selectedUnit.ap >= selectedAbility.apCost &&
                    unit &&
                    unit.faction === 'enemy' &&
                    selectedAbility.baseDamage > 0 &&
                    manhattan(selectedUnit.x, selectedUnit.y, tile.x, tile.y) <= effectiveRange;

                  const isSupportable =
                    !playbackUnitsOverride &&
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
                  const fxHere = activeFloatingFx.filter((f) => f.x === tile.x && f.y === tile.y);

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

                  const unitAnim: UnitAnimState = unit ? animStateMap[unit.id] ?? 'idle' : 'idle';
                  const moveInfo = unit ? moveAnimMap[unit.id] : undefined;
                  const motionOffset = unit ? motionOffsetMap[unit.id] : undefined;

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
                      }${isSelected ? ' selected' : ''}${isReachable ? ' reachable' : ''}${
                        isAttackable ? ' attackable' : ''
                      }${isAdviceMove || isAdviceTarget ? ' advised' : ''}`}
                      className={`relative min-h-[90px] md:min-h-[104px] rounded border p-1.5 flex flex-col justify-between text-left transition-colors duration-150 ink-hatch-tile focus-visible:outline-2 focus-visible:outline-[#F5DBA0] ${terrainBg} ${borderStyle} ${
                        isReachable || isAttackable || unit ? 'cursor-pointer hover:brightness-115' : 'cursor-default'
                      }`}
                    >
                      {/* Top Row: Coords & Terrain Icon */}
                      <div className="flex items-center justify-between w-full">
                        <span className="font-mono-num text-[9px] ink-meta">
                          {tile.x},{tile.y}
                        </span>
                        <div className="flex items-center gap-1">
                          {isExposed && (
                            <span className="font-mono-num text-[9px] font-bold text-[#F5DBA0] animate-status-pulse">
                              EXP
                            </span>
                          )}
                          <TerrainBadgeIcon terrain={tile.terrain} />
                        </div>
                      </div>

                      {/* Unit Representation */}
                      {unit ? (
                        <TacticalUnitToken
                          key={unit.id}
                          unit={unit}
                          unitAnim={unitAnim}
                          isExposed={Boolean(isExposed)}
                          moveInfo={moveInfo}
                          motionOffset={motionOffset}
                          reducedMotion={reducedMotion}
                        />
                      ) : (
                        <div className="text-[9px] ink-meta truncate">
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

                      {/* Persistent Floating Combat Numbers */}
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

              <TacticalVfxLayer items={activeVfx} defeatGhosts={defeatGhosts} />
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
                    onClick={() => {
                      preemptPlayback();
                      onSelectUnit(u.id);
                    }}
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
                      onClick={() => {
                        preemptPlayback();
                        onSelectAbility(ab.id);
                      }}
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
                onClick={() => {
                  preemptPlayback();
                  onActivateCompanionBuff();
                }}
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
                  onClick={() => {
                    preemptPlayback();
                    onTriggerSwarmOverwatch();
                  }}
                  className="w-full px-3.5 py-2.5 bg-[#102427] text-[#8CF5E7] border border-[#3EE8D2] font-display font-bold text-xs uppercase tracking-wider rounded hover:bg-[#16353A] disabled:opacity-45 transition-colors"
                >
                  Swarm Overwatch Strike · 0 AP ({combat.swarmOverwatchCharges} Left)
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  preemptPlayback();
                  onToggleAdviceHighlight();
                }}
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
            <div
              role="log"
              aria-live="polite"
              aria-relevant="additions"
              aria-label="Battlefield chronicle — combat log"
              className="space-y-1.5 overflow-y-auto max-h-[210px] pr-1 text-xs"
            >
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
                  <span className="font-mono-num text-[10px] ink-meta mr-1.5">T{entry.turn}</span>
                  {entry.text}
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </MotionConfig>
  );
};
