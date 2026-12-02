import React from 'react';

/**
 * A reusable cinematic overlay for the 3D set pieces: a soft vignette, faint
 * film grain, and subtle scanlines to make the rendered scene read as film.
 * Rendered above the canvas but transparent to pointer events.
 */
export const CinematicOverlay: React.FC<{ intensity?: number; grain?: boolean }> = ({
  intensity = 0.62,
  grain = true,
}) => (
  <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
    <div
      className="absolute inset-0"
      style={{
        background: `radial-gradient(ellipse at center, rgba(0,0,0,0) 42%, rgba(0,0,0,${intensity}) 100%)`,
      }}
    />
    {grain && (
      <div
        className="absolute inset-0 opacity-[0.05] mix-blend-overlay"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='120' height='120' filter='url(%23n)' opacity='0.9'/%3E%3C/svg%3E\")",
          backgroundSize: '160px 160px',
        }}
      />
    )}
    <div
      className="absolute inset-0 opacity-[0.035]"
      style={{
        backgroundImage:
          'repeating-linear-gradient(0deg, rgba(255,255,255,0.6) 0px, rgba(255,255,255,0.6) 1px, transparent 1px, transparent 3px)',
      }}
    />
  </div>
);
