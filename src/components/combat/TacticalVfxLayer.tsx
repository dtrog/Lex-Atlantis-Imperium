import React from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { CombatUnit, ElementalComboId, ElementType } from '../../game/types';
import { UnitSprite } from './UnitSprite';

export type VfxKind = 'trail' | 'projectile' | 'slash' | 'aoe' | 'combo' | 'hit' | 'pulse';

export interface ActiveVfxItem {
  id: string;
  kind: VfxKind;
  element: ElementType;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  comboId?: ElementalComboId;
  abilityId?: string;
  expiresAt: number;
}

export interface DefeatGhost {
  id: string;
  unit: CombatUnit;
  x: number;
  y: number;
  element: ElementType;
  expiresAt: number;
}

const ELEMENT_COLOR: Record<ElementType, { primary: string; secondary: string }> = {
  physical: { primary: '#E0B04E', secondary: '#F5DBA0' },
  pyro: { primary: '#E06D44', secondary: '#F5A962' },
  cryo: { primary: '#74A5E6', secondary: '#C5E1FF' },
  volt: { primary: '#3EE8D2', secondary: '#B6FFF5' },
  void: { primary: '#B778D6', secondary: '#E5B8FF' },
};

function cx(x: number): number {
  return x * 100 + 50;
}

function cy(y: number): number {
  return y * 100 + 50;
}

function buildVoltZigZag(ax: number, ay: number, bx: number, by: number, seed: number): string {
  const dx = bx - ax;
  const dy = by - ay;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const segments = 5;
  const pts: string[] = [`${ax},${ay}`];
  for (let i = 1; i < segments; i++) {
    const t = i / segments;
    const jitter = ((i + seed) % 2 === 0 ? 1 : -1) * 14;
    const px = ax + dx * t + nx * jitter;
    const py = ay + dy * t + ny * jitter;
    pts.push(`${px.toFixed(1)},${py.toFixed(1)}`);
  }
  pts.push(`${bx},${by}`);
  return `M ${pts.join(' L ')}`;
}

export const TacticalVfxLayer: React.FC<{
  items: ActiveVfxItem[];
  defeatGhosts: DefeatGhost[];
}> = ({ items, defeatGhosts }) => {
  const reduced = useReducedMotion();
  const dur = reduced ? 0.05 : 1;

  return (
    <>
      {/* Non-blocking SVG VFX Overlay */}
      <svg
        viewBox="0 0 600 500"
        preserveAspectRatio="none"
        data-testid="tactical-vfx-layer"
        className="pointer-events-none absolute inset-0 w-full h-full z-20 overflow-visible"
        aria-hidden="true"
      >
        <AnimatePresence>
          {items.map((item, idx) => {
            const ax = cx(item.fromX);
            const ay = cy(item.fromY);
            const bx = cx(item.toX);
            const by = cy(item.toY);
            const palette = ELEMENT_COLOR[item.element];

            return (
              <g
                key={item.id}
                data-vfx-kind={item.kind}
                data-element={item.element}
                data-combo-id={item.comboId}
              >
                {item.kind === 'trail' && (
                  <g>
                    <motion.line
                      x1={ax}
                      y1={ay}
                      x2={bx}
                      y2={by}
                      stroke="#3EE8D2"
                      strokeWidth="4"
                      strokeDasharray="8 6"
                      strokeLinecap="round"
                      initial={{ opacity: 0.85, pathLength: 0 }}
                      animate={{ opacity: 0, pathLength: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.34 * dur, ease: 'easeOut' }}
                    />
                    <motion.circle
                      cx={ax}
                      cy={ay}
                      r="14"
                      fill="none"
                      stroke="#E0B04E"
                      strokeWidth="2"
                      initial={{ opacity: 0.7, scale: 0.5 }}
                      animate={{ opacity: 0, scale: 1.4 }}
                      transition={{ duration: 0.3 * dur }}
                    />
                  </g>
                )}

                {item.kind === 'projectile' && (
                  <g>
                    {item.abilityId === 'orbital_lance' ? (
                      <>
                        <motion.line
                          x1={bx}
                          y1={0}
                          x2={bx}
                          y2={by}
                          stroke={palette.primary}
                          strokeWidth="16"
                          strokeLinecap="round"
                          initial={{ opacity: 0.95, scaleX: 1.4 }}
                          animate={{ opacity: 0, scaleX: 0.2 }}
                          transition={{ duration: 0.42 * dur }}
                        />
                        <motion.line
                          x1={bx}
                          y1={0}
                          x2={bx}
                          y2={by}
                          stroke="#FFF6E5"
                          strokeWidth="5"
                          initial={{ opacity: 1 }}
                          animate={{ opacity: 0 }}
                          transition={{ duration: 0.35 * dur }}
                        />
                      </>
                    ) : item.element === 'volt' ? (
                      <>
                        <motion.path
                          d={buildVoltZigZag(ax, ay, bx, by, idx)}
                          fill="none"
                          stroke={palette.primary}
                          strokeWidth="5.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          initial={{ opacity: 1, pathLength: 0.2 }}
                          animate={{ opacity: [1, 1, 0], pathLength: 1 }}
                          transition={{ duration: 0.34 * dur }}
                        />
                        <motion.path
                          d={buildVoltZigZag(ax, ay, bx, by, idx + 1)}
                          fill="none"
                          stroke="#FFFFFF"
                          strokeWidth="2"
                          initial={{ opacity: 0.95 }}
                          animate={{ opacity: 0 }}
                          transition={{ duration: 0.28 * dur }}
                        />
                      </>
                    ) : item.element === 'cryo' ? (
                      <>
                        <motion.line
                          x1={ax}
                          y1={ay}
                          x2={bx}
                          y2={by}
                          stroke={palette.primary}
                          strokeWidth="6"
                          strokeLinecap="round"
                          initial={{ opacity: 0.95, pathLength: 0 }}
                          animate={{ opacity: [0.95, 0.85, 0], pathLength: 1 }}
                          transition={{ duration: 0.32 * dur }}
                        />
                        <motion.polygon
                          points="0,-10 7,0 0,10 -7,0"
                          fill={palette.secondary}
                          stroke={palette.primary}
                          strokeWidth="2"
                          initial={{ x: ax, y: ay, opacity: 1, scale: 0.9 }}
                          animate={{ x: bx, y: by, opacity: 0, scale: 1.3 }}
                          transition={{ duration: 0.28 * dur }}
                        />
                      </>
                    ) : item.element === 'void' ? (
                      <>
                        <motion.path
                          d={`M ${ax} ${ay} Q ${(ax + bx) / 2} ${Math.min(ay, by) - 36} ${bx} ${by}`}
                          fill="none"
                          stroke={palette.primary}
                          strokeWidth="4"
                          strokeDasharray="6 4"
                          initial={{ opacity: 0.9, pathLength: 0 }}
                          animate={{ opacity: 0, pathLength: 1 }}
                          transition={{ duration: 0.35 * dur }}
                        />
                        <motion.circle
                          r="10"
                          fill={palette.primary}
                          stroke={palette.secondary}
                          strokeWidth="2.5"
                          initial={{ cx: ax, cy: ay, opacity: 1 }}
                          animate={{ cx: bx, cy: by, opacity: 0 }}
                          transition={{ duration: 0.3 * dur }}
                        />
                      </>
                    ) : (
                      <>
                        {/* Physical / Pyro tracer */}
                        <motion.line
                          x1={ax}
                          y1={ay}
                          x2={bx}
                          y2={by}
                          stroke={palette.primary}
                          strokeWidth={item.element === 'pyro' ? '6' : '4'}
                          strokeLinecap="round"
                          initial={{ opacity: 0.95, pathLength: 0 }}
                          animate={{ opacity: [1, 0.7, 0], pathLength: 1 }}
                          transition={{ duration: 0.28 * dur }}
                        />
                        <motion.circle
                          r={item.element === 'pyro' ? '8' : '5'}
                          fill={palette.secondary}
                          initial={{ cx: ax, cy: ay, opacity: 1 }}
                          animate={{ cx: bx, cy: by, opacity: 0 }}
                          transition={{ duration: 0.26 * dur }}
                        />
                      </>
                    )}
                  </g>
                )}

                {item.kind === 'slash' && (
                  <g transform={`translate(${bx}, ${by})`}>
                    <motion.path
                      d="M -28 -22 Q 0 -6 28 22"
                      fill="none"
                      stroke={palette.secondary}
                      strokeWidth="5"
                      strokeLinecap="round"
                      initial={{ pathLength: 0, opacity: 1 }}
                      animate={{ pathLength: 1, opacity: 0 }}
                      transition={{ duration: 0.28 * dur }}
                    />
                    <motion.path
                      d="M 26 -24 Q 2 -2 -26 24"
                      fill="none"
                      stroke={palette.primary}
                      strokeWidth="4.5"
                      strokeLinecap="round"
                      initial={{ pathLength: 0, opacity: 1 }}
                      animate={{ pathLength: 1, opacity: 0 }}
                      transition={{ duration: 0.32 * dur }}
                    />
                  </g>
                )}

                {item.kind === 'aoe' && (
                  <g transform={`translate(${bx}, ${by})`}>
                    <motion.polygon
                      points="0,-138 138,0 0,138 -138,0"
                      fill={palette.primary}
                      fillOpacity="0.16"
                      stroke={palette.secondary}
                      strokeWidth="3.5"
                      initial={{ scale: 0.35, opacity: 0.95 }}
                      animate={{ scale: 1.05, opacity: 0 }}
                      transition={{ duration: 0.44 * dur, ease: 'easeOut' }}
                    />
                    <motion.circle
                      cx={0}
                      cy={0}
                      r="96"
                      fill="none"
                      stroke={palette.primary}
                      strokeWidth="3"
                      strokeDasharray="10 6"
                      initial={{ scale: 0.3, opacity: 0.9 }}
                      animate={{ scale: 1.15, opacity: 0 }}
                      transition={{ duration: 0.46 * dur }}
                    />
                  </g>
                )}

                {item.kind === 'combo' && (
                  <g>
                    {item.comboId === 'overload' && (
                      <g transform={`translate(${bx}, ${by})`}>
                        <motion.circle
                          cx={0}
                          cy={0}
                          r="125"
                          fill="#E06D44"
                          fillOpacity="0.2"
                          stroke="#E06D44"
                          strokeWidth="5"
                          initial={{ scale: 0.25, opacity: 1 }}
                          animate={{ scale: 1.15, opacity: 0 }}
                          transition={{ duration: 0.52 * dur }}
                        />
                        <motion.circle
                          cx={0}
                          cy={0}
                          r="95"
                          fill="none"
                          stroke="#3EE8D2"
                          strokeWidth="4"
                          strokeDasharray="12 6"
                          initial={{ scale: 0.2, opacity: 1, rotate: 0 }}
                          animate={{ scale: 1.1, opacity: 0, rotate: 60 }}
                          transition={{ duration: 0.48 * dur }}
                        />
                        <motion.path
                          d="M -90 0 L 90 0 M 0 -90 L 0 90 M -62 -62 L 62 62 M 62 -62 L -62 62"
                          stroke="#F5DBA0"
                          strokeWidth="2.5"
                          initial={{ opacity: 1, scale: 0.4 }}
                          animate={{ opacity: 0, scale: 1.1 }}
                          transition={{ duration: 0.45 * dur }}
                        />
                      </g>
                    )}

                    {item.comboId === 'thermal_shatter' && (
                      <g transform={`translate(${bx}, ${by})`}>
                        <motion.polygon
                          points="0,-42 30,-30 42,0 30,30 0,42 -30,30 -42,0 -30,-30"
                          fill="#74A5E6"
                          fillOpacity="0.3"
                          stroke="#C5E1FF"
                          strokeWidth="3.5"
                          initial={{ scale: 0.45, opacity: 1 }}
                          animate={{ scale: 1.45, opacity: 0 }}
                          transition={{ duration: 0.48 * dur }}
                        />
                        <motion.path
                          d="M -18 -18 L -42 -42 M 18 -18 L 42 -42 M -18 18 L -42 42 M 18 18 L 42 42"
                          stroke="#E06D44"
                          strokeWidth="4"
                          strokeLinecap="round"
                          initial={{ opacity: 1, scale: 0.6 }}
                          animate={{ opacity: 0, scale: 1.35 }}
                          transition={{ duration: 0.5 * dur }}
                        />
                      </g>
                    )}

                    {item.comboId === 'superconduct' && (
                      <g transform={`translate(${bx}, ${by})`}>
                        <motion.polygon
                          points="0,-44 38,-22 38,22 0,44 -38,22 -38,-22"
                          fill="#3EE8D2"
                          fillOpacity="0.22"
                          stroke="#3EE8D2"
                          strokeWidth="3.5"
                          initial={{ scale: 1.4, rotate: 0, opacity: 0.95 }}
                          animate={{ scale: 0.65, rotate: 90, opacity: 0 }}
                          transition={{ duration: 0.5 * dur }}
                        />
                        <motion.path
                          d="M -28 -10 L -8 -4 L -16 14 M 28 -10 L 8 -4 L 16 14"
                          fill="none"
                          stroke="#74A5E6"
                          strokeWidth="3.2"
                          initial={{ opacity: 1 }}
                          animate={{ opacity: 0 }}
                          transition={{ duration: 0.48 * dur }}
                        />
                      </g>
                    )}

                    {item.comboId === 'lex_annihilation' && (
                      <g>
                        <g transform={`translate(${bx}, ${by})`}>
                          <motion.circle
                            cx={0}
                            cy={0}
                            r="42"
                            fill="#B778D6"
                            fillOpacity="0.28"
                            stroke="#E0B04E"
                            strokeWidth="3.5"
                            initial={{ scale: 1.35, opacity: 1 }}
                            animate={{ scale: 0.3, opacity: 0 }}
                            transition={{ duration: 0.5 * dur }}
                          />
                          <motion.path
                            d="M -30 -30 L 30 30 M 30 -30 L -30 30"
                            stroke="#E5B8FF"
                            strokeWidth="3.5"
                            initial={{ opacity: 1 }}
                            animate={{ opacity: 0 }}
                            transition={{ duration: 0.48 * dur }}
                          />
                        </g>
                        {/* Lifesteal siphon arc returning from target to attacker */}
                        <motion.path
                          d={`M ${bx} ${by} Q ${(ax + bx) / 2} ${Math.min(ay, by) - 46} ${ax} ${ay}`}
                          fill="none"
                          stroke="#66CCB5"
                          strokeWidth="4"
                          strokeDasharray="8 4"
                          initial={{ pathLength: 0, opacity: 1 }}
                          animate={{ pathLength: 1, opacity: 0 }}
                          transition={{ duration: 0.52 * dur }}
                        />
                      </g>
                    )}
                  </g>
                )}

                {item.kind === 'hit' && (
                  <g transform={`translate(${bx}, ${by})`}>
                    <motion.circle
                      cx={0}
                      cy={0}
                      r="22"
                      fill={palette.primary}
                      fillOpacity="0.3"
                      stroke={palette.secondary}
                      strokeWidth="2.5"
                      initial={{ scale: 0.4, opacity: 1 }}
                      animate={{ scale: 1.35, opacity: 0 }}
                      transition={{ duration: 0.28 * dur }}
                    />
                    <motion.path
                      d="M -22 -14 L -10 -6 M 22 -14 L 10 -6 M -22 14 L -10 6 M 22 14 L 10 6"
                      stroke={palette.secondary}
                      strokeWidth="3"
                      strokeLinecap="round"
                      initial={{ opacity: 1, scale: 0.7 }}
                      animate={{ opacity: 0, scale: 1.3 }}
                      transition={{ duration: 0.28 * dur }}
                    />
                  </g>
                )}

                {item.kind === 'pulse' && (
                  <g transform={`translate(${bx}, ${by})`}>
                    <motion.circle
                      cx={0}
                      cy={0}
                      r="34"
                      fill={palette.primary}
                      fillOpacity="0.18"
                      stroke={palette.secondary}
                      strokeWidth="3"
                      initial={{ scale: 0.45, opacity: 0.95 }}
                      animate={{ scale: 1.25, opacity: 0 }}
                      transition={{ duration: 0.44 * dur }}
                    />
                    <motion.path
                      d="M 0 -24 V 24 M -24 0 H 24"
                      stroke="#66CCB5"
                      strokeWidth="2.5"
                      initial={{ opacity: 0.9, scale: 0.6 }}
                      animate={{ opacity: 0, scale: 1.15 }}
                      transition={{ duration: 0.4 * dur }}
                    />
                  </g>
                )}
              </g>
            );
          })}
        </AnimatePresence>
      </svg>

      {/* Non-blocking Defeat Ghost Layer (retains defeated unit visually for ~520ms collapse/dissolve) */}
      {defeatGhosts.length > 0 && (
        <div className="pointer-events-none absolute inset-0 z-20 overflow-visible">
          {defeatGhosts.map((ghost) => (
            <div
              key={ghost.id}
              data-testid={`defeat-ghost-${ghost.unit.id}`}
              data-unit-id={ghost.unit.id}
              data-anim-state="defeat"
              data-facing={ghost.unit.facing}
              style={{
                left: `${(ghost.x / 6) * 100}%`,
                top: `${(ghost.y / 5) * 100}%`,
                width: `${100 / 6}%`,
                height: `${100 / 5}%`,
              }}
              className="absolute p-1.5 flex flex-col items-center justify-center pointer-events-none"
            >
              <UnitSprite unit={ghost.unit} animState="defeat" />
            </div>
          ))}
        </div>
      )}
    </>
  );
};
