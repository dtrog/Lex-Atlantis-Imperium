import React from 'react';

/**
 * Feature Emblems — bespoke inline-SVG artwork for the newest systems of
 * Lex Atlantis: Imperium. Each emblem is drawn in the game's gothic
 * gold / crimson / aether palette and sized for use in section headers.
 */

type EmblemProps = { className?: string };

const base = (className?: string) => `w-5 h-5 shrink-0 ${className ?? ''}`.trim();

export const SleeperCellEmblem: React.FC<EmblemProps> = ({ className }) => (
  <svg viewBox="0 0 24 24" className={base(className)} role="img" aria-label="Sleeper cell">
    <path d="M2 12 L9 9 L12 2 L15 9 L22 12 L15 15 L12 22 L9 15 Z" fill="none" stroke="#C89B54" strokeWidth="1.4" />
    <line x1="12" y1="6" x2="12" y2="18" stroke="#3EE8D2" strokeWidth="1" opacity="0.7" />
    <line x1="6" y1="12" x2="18" y2="12" stroke="#3EE8D2" strokeWidth="1" opacity="0.7" />
    <circle cx="12" cy="12" r="2" fill="#B83232" />
  </svg>
);

export const EspionageEmblem: React.FC<EmblemProps> = ({ className }) => (
  <svg viewBox="0 0 24 24" className={base(className)} role="img" aria-label="Espionage">
    <path d="M3 8 a4 4 0 0 1 8 0 a4 4 0 0 1 -8 0 Z" fill="none" stroke="#C89B54" strokeWidth="1.4" />
    <path d="M7 11 L7 16" stroke="#C89B54" strokeWidth="1.4" />
    <path d="M3 20 L21 20" stroke="#C89B54" strokeWidth="1.2" />
    <path d="M14 3 L20 3 L22 6 L20 9 L14 9 L12 6 Z" fill="#132622" stroke="#3EE8D2" strokeWidth="1.2" />
    <circle cx="17" cy="6" r="1.4" fill="#3EE8D2" />
  </svg>
);

export const EnergyEmblem: React.FC<EmblemProps> = ({ className }) => (
  <svg viewBox="0 0 24 24" className={base(className)} role="img" aria-label="Energy sovereignty">
    <path d="M13 2 L6 13 L11 13 L9 22 L18 10 L12 10 Z" fill="none" stroke="#E0B04E" strokeWidth="1.4" />
    <circle cx="12" cy="12" r="9.5" fill="none" stroke="#3A343B" strokeWidth="0.8" strokeDasharray="2 2" />
  </svg>
);

export const WonderWeaponEmblem: React.FC<EmblemProps> = ({ className }) => (
  <svg viewBox="0 0 24 24" className={base(className)} role="img" aria-label="Wonder weapon">
    <path d="M12 2 L14 9 L21 11 L14 13 L12 20 L10 13 L3 11 L10 9 Z" fill="none" stroke="#F5DBA0" strokeWidth="1.3" />
    <circle cx="12" cy="11" r="2" fill="#B83232" stroke="#F5DBA0" strokeWidth="0.8" />
  </svg>
);

export const CouncilEmblem: React.FC<EmblemProps> = ({ className }) => (
  <svg viewBox="0 0 24 24" className={base(className)} role="img" aria-label="Councils and departments">
    <path d="M6 20 L6 8 L10 4 L10 8 L14 4 L14 8 L18 8 L18 20 Z" fill="none" stroke="#C89B54" strokeWidth="1.3" />
    <line x1="4" y1="20" x2="20" y2="20" stroke="#C89B54" strokeWidth="1.2" />
    <path d="M10 4 L10 8 M14 4 L14 8" stroke="#C89B54" strokeWidth="1" />
    <rect x="11.2" y="10" width="1.6" height="4" fill="#3EE8D2" />
    <rect x="8.2" y="12" width="1.6" height="2" fill="#3EE8D2" opacity="0.7" />
    <rect x="14.2" y="12" width="1.6" height="2" fill="#3EE8D2" opacity="0.7" />
  </svg>
);

export const LineageEmblem: React.FC<EmblemProps> = ({ className }) => (
  <svg viewBox="0 0 24 24" className={base(className)} role="img" aria-label="Lineage laws">
    <circle cx="12" cy="5" r="3" fill="none" stroke="#F5DBA0" strokeWidth="1.3" />
    <circle cx="6" cy="18" r="3" fill="none" stroke="#C89B54" strokeWidth="1.3" />
    <circle cx="18" cy="18" r="3" fill="none" stroke="#C89B54" strokeWidth="1.3" />
    <path d="M11 8 L7 15 M13 8 L17 15 M9 18 L15 18" stroke="#9C7838" strokeWidth="1" />
  </svg>
);

export const DictateEmblem: React.FC<EmblemProps> = ({ className }) => (
  <svg viewBox="0 0 24 24" className={base(className)} role="img" aria-label="Imperial dictate">
    <rect x="5" y="3" width="14" height="18" rx="1.5" fill="none" stroke="#C89B54" strokeWidth="1.3" />
    <line x1="8" y1="7" x2="16" y2="7" stroke="#F5DBA0" strokeWidth="1" />
    <line x1="8" y1="10" x2="16" y2="10" stroke="#F5DBA0" strokeWidth="1" />
    <line x1="8" y1="13" x2="14" y2="13" stroke="#F5DBA0" strokeWidth="1" />
    <circle cx="17.5" cy="17.5" r="2.5" fill="#B83232" stroke="#F5DBA0" strokeWidth="0.8" />
  </svg>
);

export const InterrogationEmblem: React.FC<EmblemProps> = ({ className }) => (
  <svg viewBox="0 0 24 24" className={base(className)} role="img" aria-label="Interrogation">
    <path d="M12 3 L14.5 9 L21 9 L16 13 L18 20 L12 16 L6 20 L8 13 L3 9 L9.5 9 Z" fill="none" stroke="#F08E8E" strokeWidth="1.2" />
    <circle cx="12" cy="11" r="2" fill="#B83232" />
  </svg>
);

export const AccusationEmblem: React.FC<EmblemProps> = ({ className }) => (
  <svg viewBox="0 0 24 24" className={base(className)} role="img" aria-label="Accusation and the amphitheater">
    <circle cx="12" cy="13" r="8" fill="none" stroke="#C89B54" strokeWidth="1.3" />
    <circle cx="12" cy="13" r="4.5" fill="none" stroke="#9C7838" strokeWidth="1" />
    <path d="M12 4 C14 7 16 8 18 7" fill="none" stroke="#B83232" strokeWidth="1.4" />
    <path d="M12 4 C10 7 8 8 6 7" fill="none" stroke="#B83232" strokeWidth="1.4" />
    <circle cx="12" cy="13" r="1.2" fill="#B83232" />
  </svg>
);

export const CourtingEmblem: React.FC<EmblemProps> = ({ className }) => (
  <svg viewBox="0 0 24 24" className={base(className)} role="img" aria-label="Courtship">
    <circle cx="9" cy="9" r="4" fill="none" stroke="#F08E8E" strokeWidth="1.2" />
    <circle cx="15" cy="9" r="4" fill="none" stroke="#F08E8E" strokeWidth="1.2" />
    <path d="M12 13 C12 18 7 20 4 22 M12 13 C12 18 17 20 20 22" fill="none" stroke="#C89B54" strokeWidth="1.2" />
  </svg>
);

export const DiceEmblem: React.FC<EmblemProps> = ({ className }) => (
  <svg viewBox="0 0 24 24" className={base(className)} role="img" aria-label="Dice-roll creation">
    <rect x="3.5" y="3.5" width="17" height="17" rx="2" fill="none" stroke="#C89B54" strokeWidth="1.3" />
    <circle cx="8" cy="8" r="1.2" fill="#3EE8D2" />
    <circle cx="16" cy="8" r="1.2" fill="#3EE8D2" />
    <circle cx="12" cy="12" r="1.2" fill="#B83232" />
    <circle cx="8" cy="16" r="1.2" fill="#3EE8D2" />
    <circle cx="16" cy="16" r="1.2" fill="#3EE8D2" />
  </svg>
);

export const SlaverEmblem: React.FC<EmblemProps> = ({ className }) => (
  <svg viewBox="0 0 24 24" className={base(className)} role="img" aria-label="Servitude and the Manciparius">
    {/* manacle ring */}
    <path d="M6 12 a6 6 0 1 1 12 0 a6 6 0 0 1 -12 0 Z" fill="none" stroke="#C89B54" strokeWidth="1.4" />
    <path d="M7 7 L9 5 M17 7 L15 5" stroke="#9C7838" strokeWidth="1.2" />
    {/* keyhole (enlightenment / education) */}
    <circle cx="12" cy="11" r="1.6" fill="none" stroke="#3EE8D2" strokeWidth="1.1" />
    <line x1="12" y1="12.4" x2="12" y2="15" stroke="#3EE8D2" strokeWidth="1.1" />
    {/* chain link */}
    <path d="M18 13 a2.4 2.4 0 1 0 4.8 0" fill="none" stroke="#C89B54" strokeWidth="1.2" />
    <path d="M19.2 10.6 a2.4 2.4 0 1 1 4.8 0" fill="none" stroke="#9C7838" strokeWidth="1" />
  </svg>
);

export const BellumTotaleEmblem: React.FC<EmblemProps> = ({ className }) => (
  <svg viewBox="0 0 24 24" className={base(className)} role="img" aria-label="Total war and the fall of the war-crimes charter">
    {/* crossed swords */}
    <line x1="5" y1="5" x2="19" y2="19" stroke="#C89B54" strokeWidth="1.6" />
    <line x1="19" y1="5" x2="5" y2="19" stroke="#C89B54" strokeWidth="1.6" />
    <path d="M4 4 L7 4 L5 6.5 Z" fill="#C89B54" />
    <path d="M20 4 L17 4 L19 6.5 Z" fill="#C89B54" />
    {/* shattered charter tablet */}
    <path d="M9 9 L15 9 L15 15 L9 15 Z" fill="#2B1517" stroke="#B83232" strokeWidth="1" />
    <path d="M12 9 L12 15 M9 11.5 L12 12.5 M15 11.5 L12 12.5" stroke="#B83232" strokeWidth="0.8" />
    <path d="M7 17 L12 13 M17 17 L12 13" stroke="#B83232" strokeWidth="0.8" />
  </svg>
);
