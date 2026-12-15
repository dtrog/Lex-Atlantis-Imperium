import React from 'react';

/** Wave 40 — inline SVG ceremony glyphs (no emoji, all aria-hidden, currentColor). */

interface GlyphProps {
  className?: string;
}

export const GoldenCursusIcon: React.FC<GlyphProps> = ({ className }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true" focusable="false">
    <circle cx="12" cy="12" r="7.2" />
    <circle cx="12" cy="12" r="1.8" />
    {[0, 45, 90, 135].map((angle) => (
      <line key={angle} x1="12" y1="12" x2={12 + Math.cos((angle * Math.PI) / 180) * 7.2} y2={12 + Math.sin((angle * Math.PI) / 180) * 7.2} />
    ))}
    {[0, 45, 90, 135].map((angle) => (
      <line key={'b' + angle} x1="12" y1="12" x2={12 - Math.cos((angle * Math.PI) / 180) * 7.2} y2={12 - Math.sin((angle * Math.PI) / 180) * 7.2} />
    ))}
    <path d="M4.6 15.4 C2.8 17.6 3.4 20 5 21.4" />
    <path d="M19.4 15.4 C21.2 17.6 20.6 20 19 21.4" />
  </svg>
);

export const WheelGlyph: React.FC<GlyphProps> = ({ className }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true" focusable="false">
    <circle cx="12" cy="12" r="8" />
    <circle cx="12" cy="12" r="2" />
    <line x1="12" y1="4" x2="12" y2="20" />
    <line x1="4" y1="12" x2="20" y2="12" />
    <line x1="6.4" y1="6.4" x2="17.6" y2="17.6" />
    <line x1="17.6" y1="6.4" x2="6.4" y2="17.6" />
  </svg>
);

export const LaurelDivider: React.FC<GlyphProps> = ({ className }) => (
  <svg className={className} viewBox="0 0 240 20" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true" focusable="false">
    <line x1="0" y1="10" x2="92" y2="10" />
    <line x1="148" y1="10" x2="240" y2="10" />
    <path d="M100 12 C104 4 112 3 120 3" />
    <path d="M140 12 C136 4 128 3 120 3" />
    <path d="M102 8 C110 10 114 14 116 17" />
    <path d="M138 8 C130 10 126 14 124 17" />
    <circle cx="120" cy="17" r="1.3" />
  </svg>
);

export const BrokenWreathIcon: React.FC<GlyphProps> = ({ className }) => (
  <svg className={className} viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true" focusable="false">
    <path d="M10 30 C8 20 14 11 24 10" />
    <path d="M38 18 C40 28 34 37 24 38" />
    <path d="M14 17 L18 21 M18 13 L21 17 M30 35 L34 31" />
    <line x1="24" y1="17" x2="24" y2="31" strokeDasharray="2 3" />
  </svg>
);

export const DaggerMark: React.FC<GlyphProps> = ({ className }) => (
  <span className={className} aria-hidden="true">†</span>
);
