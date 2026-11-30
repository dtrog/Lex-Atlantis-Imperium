import React from 'react';
import { ElementType, HouseSigilId, TerrainType } from '../game/types';

export const ImperialTitleLockup: React.FC = () => (
  <svg
    viewBox="0 0 540 165"
    className="w-full max-w-[500px] h-auto select-none"
    role="img"
    aria-label="Lex Atlantis: Imperium"
  >
    <defs>
      <linearGradient id="goldLeaf" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#F5DBA0" />
        <stop offset="50%" stopColor="#D4A44A" />
        <stop offset="100%" stopColor="#8F6726" />
      </linearGradient>
      <filter id="inkDrop" x="-10%" y="-10%" width="120%" height="120%">
        <feDropShadow dx="0" dy="3" stdDeviation="3" floodColor="#050406" floodOpacity="0.88" />
      </filter>
    </defs>

    {/* Gothic Crest Emblem above lockup */}
    <g transform="translate(270, 26)" filter="url(#inkDrop)">
      <path
        d="M0,-22 L7,-8 L28,-10 L14,2 L20,16 L0,8 L-20,16 L-14,2 L-28,-10 L-7,-8 Z"
        fill="none"
        stroke="url(#goldLeaf)"
        strokeWidth="1.6"
      />
      <circle cx="0" cy="-2" r="5" fill="#B83232" stroke="#F5DBA0" strokeWidth="1.2" />
      <line x1="-185" y1="2" x2="-38" y2="2" stroke="#9C7838" strokeWidth="1" opacity="0.7" />
      <line x1="38" y1="2" x2="185" y2="2" stroke="#9C7838" strokeWidth="1" opacity="0.7" />
      <polygon points="-42,2 -36,-2 -30,2 -36,6" fill="#D4A44A" />
      <polygon points="30,2 36,-2 42,2 36,6" fill="#D4A44A" />
    </g>

    {/* Main Engraved Title */}
    <text
      x="270"
      y="96"
      textAnchor="middle"
      fill="url(#goldLeaf)"
      stroke="#09080A"
      strokeWidth="3.5"
      paintOrder="stroke fill"
      fontFamily="'Cinzel', Georgia, serif"
      fontWeight="700"
      fontSize="50"
      letterSpacing="6"
      filter="url(#inkDrop)"
    >
      LEX ATLANTIS
    </text>

    {/* Crimson Wax Subtitle Rule */}
    <g transform="translate(270, 128)">
      <line x1="-170" y1="0" x2="-78" y2="0" stroke="#B83232" strokeWidth="1.4" />
      <line x1="78" y1="0" x2="170" y2="0" stroke="#B83232" strokeWidth="1.4" />
      <text
        x="0"
        y="5"
        textAnchor="middle"
        fill="#EAE1D0"
        fontFamily="'Cinzel', Georgia, serif"
        fontWeight="600"
        fontSize="16"
        letterSpacing="8"
      >
        IMPERIUM
      </text>
    </g>
  </svg>
);

export const HouseSigilIcon: React.FC<{ sigil: HouseSigilId; className?: string }> = ({
  sigil,
  className = 'w-6 h-6',
}) => {
  switch (sigil) {
    case 'aquila':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="M12 4L15 8L21 7L17 13L19 18L12 15L5 18L7 13L3 7L9 8L12 4Z" fill="currentColor" fillOpacity="0.16" />
          <circle cx="12" cy="11" r="2" fill="currentColor" />
        </svg>
      );
    case 'trident':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.7">
          <path d="M12 3V21M6 6V11C6 13.5 9 14.5 12 14.5C15 14.5 18 13.5 18 11V6" />
          <path d="M12 3L10 6H14L12 3ZM6 5L4.5 7.5H7.5L6 5ZM18 5L16.5 7.5H19.5L18 5Z" fill="currentColor" />
        </svg>
      );
    case 'scales':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="M12 3V20M7 20H17M5 7H19" />
          <path d="M5 7L3 13H7L5 7ZM19 7L17 13H21L19 7Z" fill="currentColor" fillOpacity="0.18" />
        </svg>
      );
    case 'eclipse':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.6">
          <circle cx="12" cy="12" r="7" fill="currentColor" fillOpacity="0.2" />
          <circle cx="14" cy="12" r="5" fill="#0B0A0C" stroke="none" />
          <path d="M12 2V4M12 20V22M2 12H4M20 12H22" />
        </svg>
      );
  }
};

export const ElementIcon: React.FC<{ element: ElementType; className?: string }> = ({
  element,
  className = 'w-4 h-4',
}) => {
  switch (element) {
    case 'pyro':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="#E06D44" strokeWidth="1.8">
          <path d="M12 3C14 7 18 9 18 14C18 17.5 15.3 20 12 20C8.7 20 6 17.5 6 14C6 11 8 8.5 9.5 6.5C10 8 11 8.5 12 3Z" fill="#E06D44" fillOpacity="0.25" />
        </svg>
      );
    case 'cryo':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="#74A5E6" strokeWidth="1.8">
          <path d="M12 3V21M4.5 7.5L19.5 16.5M19.5 7.5L4.5 16.5" />
          <circle cx="12" cy="12" r="2.5" fill="#74A5E6" fillOpacity="0.35" />
        </svg>
      );
    case 'volt':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="#4DC4A8" strokeWidth="1.8">
          <path d="M13 2L5 13H12L11 22L19 11H12L13 2Z" fill="#4DC4A8" fillOpacity="0.25" />
        </svg>
      );
    case 'void':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="#B778D6" strokeWidth="1.8">
          <circle cx="12" cy="12" r="6" fill="#B778D6" fillOpacity="0.25" />
          <path d="M3 12C6 8 18 8 21 12C18 16 6 16 3 12Z" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="#D4A44A" strokeWidth="1.8">
          <path d="M5 19L19 5M14 5H19V10" />
        </svg>
      );
  }
};

export const TerrainBadgeIcon: React.FC<{ terrain: TerrainType }> = ({ terrain }) => {
  if (terrain === 'high_ground') {
    return (
      <svg viewBox="0 0 20 20" className="w-3.5 h-3.5 text-[#D4A44A]" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M4 15L10 6L16 15H4Z" fill="currentColor" fillOpacity="0.22" />
      </svg>
    );
  }
  if (terrain === 'ruins') {
    return (
      <svg viewBox="0 0 20 20" className="w-3.5 h-3.5 text-[#A39887]" fill="none" stroke="currentColor" strokeWidth="1.7">
        <path d="M4 16V7H8V10H12V5H16V16H4Z" fill="currentColor" fillOpacity="0.22" />
      </svg>
    );
  }
  if (terrain === 'oil_trench') {
    return (
      <svg viewBox="0 0 20 20" className="w-3.5 h-3.5 text-[#E06D44]" fill="none" stroke="currentColor" strokeWidth="1.7">
        <path d="M10 3C13 7 15 9.5 15 12.5C15 15 12.8 17 10 17C7.2 17 5 15 5 12.5C5 9.5 7 7 10 3Z" fill="currentColor" fillOpacity="0.25" />
      </svg>
    );
  }
  if (terrain === 'aether_conduit') {
    return (
      <svg viewBox="0 0 20 20" className="w-3.5 h-3.5 text-[#4DC4A8]" fill="none" stroke="currentColor" strokeWidth="1.7">
        <path d="M11 2L5 11H10L9 18L15 9H10L11 2Z" fill="currentColor" fillOpacity="0.25" />
      </svg>
    );
  }
  if (terrain === 'barricade') {
    return (
      <svg viewBox="0 0 20 20" className="w-4 h-4 text-[#7D6E61]" fill="none" stroke="currentColor" strokeWidth="1.8">
        <rect x="3" y="5" width="14" height="10" rx="1" fill="currentColor" fillOpacity="0.3" />
        <path d="M3 10H17M8 5V15M12 5V15" />
      </svg>
    );
  }
  return null;
};
