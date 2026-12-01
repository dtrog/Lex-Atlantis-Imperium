import React from 'react';
import { CombatUnit, ElementalPrime } from '../../game/types';

export type UnitAnimState = 'idle' | 'move' | 'attack' | 'hit' | 'defeat';

interface UnitSpriteProps {
  unit: CombatUnit;
  animState: UnitAnimState;
  isExposed?: boolean;
}

const PRIME_COLORS: Record<ElementalPrime, string> = {
  oiled: '#E06D44',
  frosted: '#74A5E6',
  charged: '#3EE8D2',
  corrupted: '#B778D6',
};

type UnitVisualKind =
  | 'hero_arbitrator'
  | 'hero_tactician'
  | 'hero_magnate'
  | 'hero_inquisitor'
  | 'companion_justiciar'
  | 'companion_sentinel'
  | 'companion_logician'
  | 'beast_falcon'
  | 'beast_panther'
  | 'beast_hound'
  | 'ally_praetorian'
  | 'swarm_operative'
  | 'enemy_arena_lion'
  | 'enemy_murmillo'
  | 'enemy_retiarius'
  | 'enemy_turret'
  | 'enemy_regulator'
  | 'enemy_sniper'
  | 'enemy_enforcer';

export function resolveUnitVisualKind(unit: CombatUnit): UnitVisualKind {
  if (unit.id === 'hero') {
    const tag = unit.roleTag.toLowerCase();
    if (tag.includes('tactician')) return 'hero_tactician';
    if (tag.includes('magnate')) return 'hero_magnate';
    if (tag.includes('inquisitor')) return 'hero_inquisitor';
    return 'hero_arbitrator';
  }
  if (unit.id === 'companion') {
    const name = unit.name.toLowerCase();
    if (name.includes('sentinel')) return 'companion_sentinel';
    if (name.includes('logician')) return 'companion_logician';
    return 'companion_justiciar';
  }
  if (unit.id.startsWith('pet_')) {
    if (
      unit.abilityIds.includes('beast_swoop') ||
      unit.name.toLowerCase().includes('falcon') ||
      unit.name.toLowerCase().includes('aquila')
    ) {
      return 'beast_falcon';
    }
    if (
      unit.abilityIds.includes('beast_pounce') ||
      unit.name.toLowerCase().includes('panther')
    ) {
      return 'beast_panther';
    }
    return 'beast_hound';
  }
  if (unit.id.startsWith('ally_')) {
    return 'ally_praetorian';
  }
  if (unit.id.startsWith('swarm_')) {
    return 'swarm_operative';
  }
  if (unit.id === 'enemy_arena_lion' || unit.roleTag.toLowerCase().includes('beast')) {
    return 'enemy_arena_lion';
  }
  if (unit.id === 'enemy_murmillo') {
    return 'enemy_murmillo';
  }
  if (unit.id === 'enemy_retiarius' || unit.roleTag.toLowerCase().includes('trident')) {
    return 'enemy_retiarius';
  }
  if (unit.archetype === 'turret') return 'enemy_turret';
  if (unit.archetype === 'regulator') return 'enemy_regulator';
  if (unit.archetype === 'sniper') return 'enemy_sniper';
  return 'enemy_enforcer';
}

export const UnitSprite: React.FC<UnitSpriteProps> = ({ unit, animState, isExposed }) => {
  const kind = resolveUnitVisualKind(unit);
  const phaseDelay = `${((unit.x + unit.y * 6) % 7) * 180}ms`;
  const isLevitating =
    kind.startsWith('companion_') || kind === 'enemy_regulator' || kind === 'beast_falcon';

  const bodyIdleClass =
    animState === 'idle'
      ? isLevitating
        ? 'animate-unit-hover'
        : kind === 'enemy_turret'
          ? ''
          : 'animate-unit-idle-breath'
      : '';

  const primeColor = unit.prime ? PRIME_COLORS[unit.prime] : null;
  const flipTransform = unit.facing === 'left' ? 'translate(64, 0) scale(-1, 1)' : undefined;

  return (
    <div
      className={`relative w-full h-9 md:h-11 flex items-center justify-center pointer-events-none select-none ${
        animState === 'hit' ? 'animate-hit-flash' : ''
      } ${animState === 'defeat' ? 'animate-unit-defeat' : ''}`}
      data-unit-kind={kind}
    >
      <svg
        viewBox="0 0 64 48"
        className="w-14 h-9 md:w-16 md:h-11 overflow-visible"
        aria-hidden="true"
      >
        {/* Ground shadow / hover pad */}
        <ellipse
          cx="32"
          cy="43"
          rx={kind === 'enemy_turret' ? 18 : 14}
          ry="3.2"
          fill="#05060A"
          fillOpacity="0.72"
        />

        {/* Prime status aura */}
        {primeColor && (
          <ellipse
            cx="32"
            cy="42"
            rx="18"
            ry="4.5"
            fill="none"
            stroke={primeColor}
            strokeWidth="1.4"
            strokeDasharray="4 2"
            className="animate-status-pulse"
          />
        )}

        {/* Exposed reticle brackets */}
        {isExposed && (
          <g stroke="#F5DBA0" strokeWidth="1.4" fill="none" className="animate-status-pulse">
            <path d="M12 10 L12 5 L17 5" />
            <path d="M52 10 L52 5 L47 5" />
            <path d="M12 38 L12 43 L17 43" />
            <path d="M52 38 L52 43 L47 43" />
          </g>
        )}

        {/* Stunned electric lock cage */}
        {unit.stunned && (
          <g stroke="#3EE8D2" strokeWidth="1.3" fill="none" className="animate-unit-spin-slow">
            <circle cx="32" cy="23" r="17" strokeDasharray="5 4" opacity="0.85" />
            <path d="M26 7 L31 12 L27 14 M38 39 L33 34 L37 32" strokeWidth="1.6" />
          </g>
        )}

        {/* Directional unit silhouette */}
        <g transform={flipTransform}>
          <g className={bodyIdleClass} style={{ animationDelay: phaseDelay }}>
            {/* HERO ARCHETYPES */}
            {kind === 'hero_arbitrator' && (
              <g>
                {/* Sovereign halo */}
                <circle cx="30" cy="14" r="10" fill="none" stroke="#E0B04E" strokeWidth="0.9" opacity="0.45" strokeDasharray="3 3" />
                {/* Obsidian cloak */}
                <path d="M22 18 L15 41 L29 39 Z" fill="#181523" stroke="#7A5DA0" strokeWidth="1" />
                {/* Legs & Armored Torso */}
                <path d="M26 30 L24 41 M33 30 L35 41" stroke="#5E5247" strokeWidth="3" strokeLinecap="round" />
                <path d="M24 18 L36 18 L35 31 L25 31 Z" fill="#23202E" stroke="#E0B04E" strokeWidth="1.2" />
                {/* Crested Galea + Visor */}
                <path d="M24 9 L35 9 L36 17 L24 17 Z" fill="#1C1924" stroke="#E0B04E" strokeWidth="1.2" />
                <path d="M22 6 Q30 2 37 8 L33 10 L25 10 Z" fill="#C9333E" />
                <rect x="29" y="12" width="6" height="2" rx="1" fill="#3EE8D2" />
                {/* Twin Void Stiletto Blades */}
                <path d="M36 22 L49 16 L45 24 Z" fill="#B778D6" stroke="#ECE5D8" strokeWidth="0.8" />
                <path d="M35 28 L47 32 L41 25 Z" fill="#9A5CC2" stroke="#E0B04E" strokeWidth="0.8" />
              </g>
            )}

            {kind === 'hero_tactician' && (
              <g>
                <circle cx="30" cy="14" r="10" fill="none" stroke="#E0B04E" strokeWidth="0.9" opacity="0.45" strokeDasharray="3 3" />
                <path d="M25 30 L23 41 M34 30 L36 41" stroke="#6E5A44" strokeWidth="3.2" strokeLinecap="round" />
                {/* Heavy Pauldrons & Breastplate */}
                <path d="M22 18 L38 18 L36 32 L24 32 Z" fill="#2B221B" stroke="#E0B04E" strokeWidth="1.3" />
                <ellipse cx="22" cy="20" rx="4" ry="3" fill="#8F6726" stroke="#F5DBA0" strokeWidth="1" />
                <ellipse cx="38" cy="20" rx="4" ry="3" fill="#8F6726" stroke="#F5DBA0" strokeWidth="1" />
                {/* Transverse Centurion Crest */}
                <path d="M20 6 Q30 0 40 6 L37 10 L23 10 Z" fill="#C9333E" stroke="#E0B04E" strokeWidth="0.8" />
                <rect x="25" y="10" width="10" height="8" rx="2" fill="#2B221B" stroke="#E0B04E" strokeWidth="1.2" />
                <rect x="29" y="13" width="5" height="2" fill="#E0B04E" />
                {/* Imperial Carbine / Siege Cannon */}
                <rect x="33" y="21" width="18" height="4.5" rx="1" fill="#3B3D47" stroke="#E0B04E" strokeWidth="1" />
                <rect x="47" y="20" width="5" height="6.5" rx="1" fill="#E06D44" />
              </g>
            )}

            {kind === 'hero_magnate' && (
              <g>
                <path d="M21 18 L15 41 L31 41 Z" fill="#2B1A22" stroke="#E0B04E" strokeWidth="1" />
                <path d="M27 30 L25 41 M33 30 L35 41" stroke="#7A654A" strokeWidth="2.8" strokeLinecap="round" />
                <path d="M24 18 L36 18 L37 32 L23 32 Z" fill="#1F2433" stroke="#E0B04E" strokeWidth="1.2" />
                {/* Laurel Cyber-Diadem */}
                <circle cx="30" cy="12" r="5" fill="#23202B" stroke="#E0B04E" strokeWidth="1.2" />
                <path d="M24 10 Q30 4 36 10" fill="none" stroke="#F5DBA0" strokeWidth="1.5" />
                <rect x="29" y="11" width="5" height="2" fill="#74A5E6" />
                {/* Cryo-Core Ledger Staff */}
                <line x1="42" y1="8" x2="42" y2="41" stroke="#E0B04E" strokeWidth="2" />
                <polygon points="42,4 46,9 42,14 38,9" fill="#74A5E6" stroke="#ECE5D8" strokeWidth="0.9" />
              </g>
            )}

            {kind === 'hero_inquisitor' && (
              <g>
                <circle cx="30" cy="13" r="11" fill="none" stroke="#3EE8D2" strokeWidth="1" opacity="0.5" strokeDasharray="2 3" />
                <path d="M23 19 L17 41 L32 39 Z" fill="#2A1219" stroke="#C9333E" strokeWidth="1" />
                <path d="M27 30 L25 41 M33 30 L35 41" stroke="#5A4D5E" strokeWidth="2.8" strokeLinecap="round" />
                <path d="M24 18 L36 18 L35 31 L25 31 Z" fill="#1A1724" stroke="#E0B04E" strokeWidth="1.2" />
                {/* Horned/Haloed Inquisitor Helm */}
                <path d="M25 10 L35 10 L35 17 L25 17 Z" fill="#241D2E" stroke="#E0B04E" strokeWidth="1.2" />
                <path d="M25 10 L21 4 M35 10 L39 4" stroke="#E0B04E" strokeWidth="1.6" strokeLinecap="round" />
                <rect x="29" y="12" width="5" height="2" fill="#3EE8D2" />
                {/* Voltaic Rod */}
                <line x1="41" y1="12" x2="46" y2="39" stroke="#9C7838" strokeWidth="2" />
                <path d="M40 7 L43 12 L39 14 L43 19" fill="none" stroke="#3EE8D2" strokeWidth="1.8" />
              </g>
            )}

            {/* AI COMPANION DRONES */}
            {kind === 'companion_justiciar' && (
              <g>
                <g className="animate-unit-spin-slow">
                  <circle cx="32" cy="21" r="14" fill="none" stroke="#3EE8D2" strokeWidth="1.2" strokeDasharray="6 4" />
                </g>
                {/* Wing Vanes */}
                <path d="M16 18 L24 21 L18 26 Z" fill="#193338" stroke="#3EE8D2" strokeWidth="1" />
                <path d="M48 18 L40 21 L46 26 Z" fill="#193338" stroke="#3EE8D2" strokeWidth="1" />
                {/* Scales Core */}
                <circle cx="32" cy="21" r="8" fill="#102128" stroke="#E0B04E" strokeWidth="1.4" />
                <path d="M27 21 H37 M32 16 V26" stroke="#3EE8D2" strokeWidth="1.4" />
                <circle cx="32" cy="21" r="2.3" fill="#F5DBA0" />
              </g>
            )}

            {kind === 'companion_sentinel' && (
              <g>
                <g className="animate-unit-spin-reverse">
                  <circle cx="32" cy="21" r="13" fill="none" stroke="#3EE8D2" strokeWidth="1" strokeDasharray="3 5" />
                </g>
                {/* Angular Stealth Diamond */}
                <polygon points="32,8 46,21 32,34 18,21" fill="#111A24" stroke="#3EE8D2" strokeWidth="1.4" />
                <polygon points="32,12 41,21 32,30 23,21" fill="#1C2736" stroke="#C9333E" strokeWidth="0.9" />
                <circle cx="33" cy="21" r="3" fill="#C9333E" className="animate-unit-optic" />
                <circle cx="33" cy="21" r="1.2" fill="#ECE5D8" />
              </g>
            )}

            {kind === 'companion_logician' && (
              <g>
                <g className="animate-unit-spin-slow">
                  <polygon points="32,7 44,14 44,28 32,35 20,28 20,14" fill="none" stroke="#74A5E6" strokeWidth="1.2" strokeDasharray="4 3" />
                </g>
                <polygon points="32,12 40,17 40,26 32,31 24,26 24,17" fill="#112238" stroke="#3EE8D2" strokeWidth="1.4" />
                <circle cx="32" cy="21.5" r="3.5" fill="#74A5E6" stroke="#ECE5D8" strokeWidth="1" />
                <circle cx="17" cy="21" r="2" fill="#3EE8D2" />
                <circle cx="47" cy="21" r="2" fill="#3EE8D2" />
              </g>
            )}

            {/* TAMED BEASTS */}
            {kind === 'beast_falcon' && (
              <g>
                {/* Flapping Cyber-Aquila Wings */}
                <g className="animate-unit-wing">
                  <path d="M30 22 L12 9 L19 23 Z" fill="#8F6726" stroke="#F5DBA0" strokeWidth="1.1" />
                  <path d="M34 22 L52 9 L45 23 Z" fill="#8F6726" stroke="#F5DBA0" strokeWidth="1.1" />
                </g>
                <ellipse cx="32" cy="23" rx="6" ry="8" fill="#2A2218" stroke="#E0B04E" strokeWidth="1.2" />
                <circle cx="34" cy="14" r="4" fill="#382B1C" stroke="#E0B04E" strokeWidth="1" />
                <polygon points="37,13 43,15 37,17" fill="#F5DBA0" />
                <circle cx="35.5" cy="13.5" r="1.1" fill="#3EE8D2" />
                <path d="M29 30 L27 36 M35 30 L37 36" stroke="#E0B04E" strokeWidth="1.5" />
              </g>
            )}

            {(kind === 'beast_panther' || kind === 'beast_hound') && (
              <g>
                {/* Animated Tail */}
                <path
                  d="M19 27 Q10 21 12 14"
                  fill="none"
                  stroke={kind === 'beast_panther' ? '#B778D6' : '#D4A44A'}
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  className="animate-unit-tail"
                />
                {/* Quadruped Legs */}
                <path d="M22 31 L20 41 M27 31 L27 41 M36 31 L36 41 M41 31 L43 41" stroke={kind === 'beast_panther' ? '#2A2238' : '#5E4B3B'} strokeWidth="2.6" strokeLinecap="round" />
                {/* Body */}
                <ellipse
                  cx="31"
                  cy="27"
                  rx="12"
                  ry="6.2"
                  fill={kind === 'beast_panther' ? '#1E162B' : '#3A2E26'}
                  stroke={kind === 'beast_panther' ? '#B778D6' : '#E0B04E'}
                  strokeWidth="1.2"
                />
                {/* Cyber Collar */}
                <line x1="38" y1="21" x2="40" y2="30" stroke="#3EE8D2" strokeWidth="2" />
                {/* Head + Ears + Glowing Eye */}
                <polygon
                  points="38,20 48,18 51,24 41,28"
                  fill={kind === 'beast_panther' ? '#251C36' : '#47392E'}
                  stroke={kind === 'beast_panther' ? '#B778D6' : '#E0B04E'}
                  strokeWidth="1.1"
                />
                <polygon points="39,19 41,13 44,18" fill={kind === 'beast_panther' ? '#B778D6' : '#E0B04E'} />
                <circle cx="45" cy="21" r="1.3" fill={kind === 'beast_panther' ? '#B778D6' : '#3EE8D2'} />
              </g>
            )}

            {/* ALLIED PRAETORIAN NPC */}
            {kind === 'ally_praetorian' && (
              <g>
                <path d="M23 19 L17 40 L29 39 Z" fill="#17332D" stroke="#66CCB5" strokeWidth="1" />
                <path d="M27 30 L25 41 M33 30 L35 41" stroke="#6E5A44" strokeWidth="2.8" strokeLinecap="round" />
                <path d="M24 18 L36 18 L35 31 L25 31 Z" fill="#2A2620" stroke="#66CCB5" strokeWidth="1.2" />
                <path d="M25 10 L35 10 L35 17 L25 17 Z" fill="#2E2922" stroke="#E0B04E" strokeWidth="1.2" />
                <path d="M24 8 Q30 3 36 8 Z" fill="#66CCB5" />
                <rect x="29" y="12" width="5" height="1.8" fill="#E0B04E" />
                {/* Praetorian Buckler + Pilum Spear */}
                <ellipse cx="23" cy="25" rx="4" ry="7" fill="#1B3A33" stroke="#E0B04E" strokeWidth="1.2" />
                <line x1="41" y1="8" x2="41" y2="41" stroke="#D4A44A" strokeWidth="1.8" />
                <polygon points="41,3 44,9 38,9" fill="#ECE5D8" stroke="#3EE8D2" strokeWidth="0.7" />
              </g>
            )}

            {/* SWARM RETINUE OPERATIVE */}
            {kind === 'swarm_operative' && (
              <g>
                {/* Orbiting telemetry pips */}
                <g className="animate-unit-spin-slow">
                  <circle cx="16" cy="18" r="2.1" fill="#3EE8D2" />
                  <circle cx="48" cy="24" r="2.1" fill="#8CF5E7" />
                  <circle cx="32" cy="21" r="16" fill="none" stroke="#3EE8D2" strokeWidth="0.6" strokeDasharray="2 6" opacity="0.55" />
                </g>
                <path d="M26 30 L24 41 M34 30 L36 41" stroke="#2D3B40" strokeWidth="2.6" strokeLinecap="round" />
                <path d="M23 17 L37 17 L38 32 L22 32 Z" fill="#122126" stroke="#3EE8D2" strokeWidth="1.2" />
                {/* Hooded Cowl + Visor */}
                <polygon points="24,16 30,7 37,16" fill="#16282E" stroke="#3EE8D2" strokeWidth="1.2" />
                <rect x="28" y="12" width="6" height="2" rx="1" fill="#8CF5E7" />
                <path d="M36 22 L48 19 L46 25 Z" fill="#3EE8D2" fillOpacity="0.85" />
              </g>
            )}

            {/* ENEMY: CASPIAN ARENA LION */}
            {kind === 'enemy_arena_lion' && (
              <g>
                <path
                  d="M19 27 Q10 22 12 15"
                  fill="none"
                  stroke="#E06D44"
                  strokeWidth="2.3"
                  strokeLinecap="round"
                  className="animate-unit-tail"
                />
                <path d="M22 31 L20 41 M27 31 L27 41 M36 31 L36 41 M41 31 L43 41" stroke="#6E3B25" strokeWidth="2.8" strokeLinecap="round" />
                <ellipse cx="30" cy="27" rx="11.5" ry="6.2" fill="#4D291C" stroke="#E06D44" strokeWidth="1.2" />
                {/* Spiked Mane */}
                <polygon points="35,15 41,13 44,18 45,25 40,30 34,27" fill="#7D291D" stroke="#E0B04E" strokeWidth="1" />
                {/* Cyber Collar */}
                <line x1="36" y1="21" x2="38" y2="29" stroke="#C9333E" strokeWidth="2" />
                <polygon points="40,18 50,19 49,25 40,26" fill="#5E3121" stroke="#E06D44" strokeWidth="1" />
                <circle cx="46" cy="21" r="1.3" fill="#F08E8E" />
              </g>
            )}

            {/* ENEMY: MURMILLO GLADIATOR */}
            {kind === 'enemy_murmillo' && (
              <g>
                <path d="M26 30 L24 41 M34 30 L36 41" stroke="#5E4538" strokeWidth="3" strokeLinecap="round" />
                <path d="M24 18 L36 18 L35 31 L25 31 Z" fill="#3B1C1E" stroke="#E0B04E" strokeWidth="1.2" />
                {/* Tall Dorsal Murmillo Fin Helm */}
                <path d="M25 10 L35 10 L36 18 L24 18 Z" fill="#4F3B2B" stroke="#E0B04E" strokeWidth="1.2" />
                <path d="M23 4 L35 4 L32 10 L26 10 Z" fill="#C9333E" stroke="#E0B04E" strokeWidth="0.9" />
                <rect x="29" y="13" width="5" height="2" fill="#F08E8E" />
                {/* Curved Gladiator Scutum + Gladius */}
                <rect x="33" y="17" width="8" height="17" rx="2.5" fill="#4D191D" stroke="#E0B04E" strokeWidth="1.3" />
                <line x1="37" y1="20" x2="37" y2="31" stroke="#E0B04E" strokeWidth="1.2" />
                <path d="M40 22 L51 17 L48 24 Z" fill="#ECE5D8" stroke="#C9333E" strokeWidth="0.8" />
              </g>
            )}

            {/* ENEMY: RETIARIUS TRIDENT-MASTER */}
            {kind === 'enemy_retiarius' && (
              <g>
                <path d="M26 30 L24 41 M34 30 L36 41" stroke="#4D4245" strokeWidth="2.8" strokeLinecap="round" />
                <path d="M24 18 L36 18 L35 31 L25 31 Z" fill="#291E29" stroke="#E06D44" strokeWidth="1.2" />
                <circle cx="30" cy="13" r="4.8" fill="#2A2029" stroke="#E0B04E" strokeWidth="1.1" />
                <rect x="29" y="12" width="5" height="1.8" fill="#E06D44" />
                {/* Shoulder Galerus Guard + Energy Net */}
                <path d="M20 14 L25 18 L22 26 Z" fill="#4F3B2B" stroke="#E0B04E" strokeWidth="1" />
                <path d="M14 23 Q20 29 15 36" fill="none" stroke="#3EE8D2" strokeWidth="1" strokeDasharray="2 2" />
                {/* Three-Pronged Trident */}
                <line x1="36" y1="24" x2="52" y2="14" stroke="#E0B04E" strokeWidth="1.8" />
                <path d="M48 11 L54 12 M50 14 L56 14 M50 17 L54 17" stroke="#3EE8D2" strokeWidth="1.5" strokeLinecap="round" />
              </g>
            )}

            {/* ENEMY: SIEGE TURRET (No legs, tripod + radar) */}
            {kind === 'enemy_turret' && (
              <g>
                {/* Anchored Tripod Base */}
                <path d="M24 31 L16 42 M32 31 L32 43 M40 31 L48 42" stroke="#5A5250" strokeWidth="3.2" strokeLinecap="round" />
                <polygon points="20,24 44,24 41,33 23,33" fill="#261D22" stroke="#E06D44" strokeWidth="1.4" />
                {/* Oscillating Radar Dish */}
                <g className="animate-unit-radar">
                  <path d="M23 16 Q28 11 33 16" fill="none" stroke="#3EE8D2" strokeWidth="1.6" />
                  <line x1="28" y1="16" x2="28" y2="24" stroke="#9C7838" strokeWidth="1.5" />
                </g>
                {/* Dual Mortar Barrels */}
                <rect x="33" y="18" width="18" height="4" rx="1" fill="#3B3238" stroke="#E0B04E" strokeWidth="1" />
                <rect x="35" y="23" width="15" height="3.5" rx="1" fill="#2E262B" stroke="#E06D44" strokeWidth="1" />
                <circle cx="31" cy="28" r="2.6" fill="#E06D44" className="animate-unit-optic" />
              </g>
            )}

            {/* ENEMY: CHIEF REGULATOR */}
            {kind === 'enemy_regulator' && (
              <g>
                {/* Counter-rotating compliance halo */}
                <g className="animate-unit-spin-reverse">
                  <circle cx="30" cy="18" r="14" fill="none" stroke="#B778D6" strokeWidth="1.2" strokeDasharray="5 3" />
                </g>
                {/* Levitating Magistrate Coat */}
                <path d="M21 17 L18 40 L40 40 L37 17 Z" fill="#2A1228" stroke="#F08E8E" strokeWidth="1.3" />
                {/* Compliance Halo Collar */}
                <ellipse cx="30" cy="17" rx="8" ry="2.6" fill="none" stroke="#3EE8D2" strokeWidth="1.3" />
                <circle cx="30" cy="11" r="4.8" fill="#1D1224" stroke="#E0B04E" strokeWidth="1.2" />
                <rect x="29" y="10" width="5" height="2" fill="#F08E8E" />
                {/* Audit Sceptre */}
                <line x1="42" y1="9" x2="42" y2="39" stroke="#E0B04E" strokeWidth="1.8" />
                <circle cx="42" cy="8" r="3.2" fill="#3EE8D2" stroke="#B778D6" strokeWidth="1.2" />
              </g>
            )}

            {/* ENEMY: SNIPER MARKSMAN */}
            {kind === 'enemy_sniper' && (
              <g>
                <path d="M26 30 L24 41 M33 30 L35 41" stroke="#453A40" strokeWidth="2.6" strokeLinecap="round" />
                <path d="M23 18 L35 18 L34 31 L24 31 Z" fill="#1E1821" stroke="#C9333E" strokeWidth="1.2" />
                {/* Hood + Optic Visor */}
                <polygon points="23,17 29,8 36,17" fill="#2B1A20" stroke="#C9333E" strokeWidth="1.1" />
                <circle cx="32" cy="13" r="1.8" fill="#FF4D5A" className="animate-unit-optic" />
                {/* Long Rail-Rifle */}
                <rect x="29" y="21" width="25" height="3.2" rx="1" fill="#2C2E38" stroke="#E0B04E" strokeWidth="0.9" />
                <line x1="54" y1="22.5" x2="60" y2="22.5" stroke="#FF4D5A" strokeWidth="1.2" strokeDasharray="2 1" className="animate-unit-optic" />
              </g>
            )}

            {/* ENEMY: ENFORCER (DEFAULT) */}
            {kind === 'enemy_enforcer' && (
              <g>
                <path d="M26 30 L24 41 M34 30 L36 41" stroke="#4D3D3E" strokeWidth="3" strokeLinecap="round" />
                <path d="M23 18 L36 18 L35 31 L24 31 Z" fill="#29171B" stroke="#C9333E" strokeWidth="1.2" />
                <rect x="25" y="10" width="10" height="8" rx="2" fill="#211518" stroke="#C9333E" strokeWidth="1.2" />
                <rect x="29" y="13" width="5" height="2" fill="#FF4D5A" />
                {/* Tower Riot Shield + Shock Baton */}
                <rect x="33" y="16" width="8" height="19" rx="1.5" fill="#3B151A" stroke="#E0B04E" strokeWidth="1.3" />
                <line x1="37" y1="19" x2="37" y2="32" stroke="#C9333E" strokeWidth="1.4" />
                <line x1="41" y1="22" x2="50" y2="15" stroke="#9EA4B3" strokeWidth="2.2" strokeLinecap="round" />
                <circle cx="50" cy="15" r="2.2" fill="#3EE8D2" />
              </g>
            )}
          </g>

          {/* Attack weapon flare */}
          {animState === 'attack' && (
            <g>
              <circle cx="51" cy="21" r="6" fill="#F5DBA0" fillOpacity="0.65" />
              <path d="M46 21 L57 21 M51 15 L51 27" stroke="#3EE8D2" strokeWidth="1.6" />
            </g>
          )}
        </g>

        {/* Hit impact burst overlay */}
        {animState === 'hit' && (
          <g stroke="#FF6E6E" strokeWidth="1.8" strokeLinecap="round">
            <circle cx="32" cy="23" r="14" fill="#C9333E" fillOpacity="0.22" stroke="#F5DBA0" strokeWidth="1.3" />
            <path d="M18 12 L25 18 M46 12 L39 18 M18 34 L25 28 M46 34 L39 28" />
          </g>
        )}
      </svg>
    </div>
  );
};
