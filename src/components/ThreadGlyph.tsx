// Wave 116 Lane D — ThreadGlyph: the one heraldic mark of the Atlantis Jungen.
// Doctrine (doctrine/atlantis-jungen.md): a single continuous thread that forms a
// closed eye on the left, threads a needle on the right and knots at the centre —
// shadow-violet thread, cyan knot. Pure SVG, no ids, themed by currentColor/props,
// and the same path geometry can be painted to a canvas for the world dais seal.

import React from 'react';

/** viewBox shared by the SVG component and the 3D dais canvas texture. */
export const THREAD_GLYPH_VIEWBOX = '0 0 96 40';

/**
 * The thread glyph as SVG path data: closed eye + lashes, the thread through
 * the needle's eye, the needle itself, and the central overhand knot.
 */
export const THREAD_GLYPH_PATHS = {
  eye: 'M4 17 C9 27 22 29 32 20 C36 17 40 15 45 14',
  lashes: 'M10 24.5 L8 29.5 M17 27 L17 32.5 M24 26 L26 31',
  thread: 'M48 15 C56 16 60 21 66 19 C71 17.5 73 13.6 77 13 C80.5 12.6 84 15.6 86.5 19.5',
  needle: 'M72.2 7.5 L75.9 5.6 L89 35 Z',
  needleEye: 'M75.39 9.21 A2.5 1.05 61 1 1 77.81 13.59 A2.5 1.05 61 1 1 75.39 9.21 Z',
  knot: 'M42 19 C41 12 49 9 52 14 C55 19 49 25 44 22 C40 19 43 13 48 14',
} as const;

/** Stroke weights in viewBox units (the mark is designed to hold at 16–20 px tall). */
export const THREAD_GLYPH_STROKE = { thread: 1.8, needle: 1.5, knot: 2.2 } as const;

/** Default knot colour — the doctrine cyan knot. */
export const THREAD_GLYPH_KNOT_COLOR = '#22ccb8';

export interface ThreadGlyphProps {
  /** Rendered height in px. Width follows the 96:40 viewBox. Default 20. */
  height?: number;
  /** Accessible name; omit for a decorative glyph (aria-hidden). */
  title?: string;
  className?: string;
  /** Closed eye, thread line and needle. Defaults to currentColor. */
  threadColor?: string;
  /** The central knot and its tail. Defaults to #22ccb8. */
  knotColor?: string;
}

export const ThreadGlyph: React.FC<ThreadGlyphProps> = ({
  height = 20,
  title,
  className,
  threadColor = 'currentColor',
  knotColor = THREAD_GLYPH_KNOT_COLOR,
}) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox={THREAD_GLYPH_VIEWBOX}
    height={height}
    width={(height * 96) / 40}
    fill="none"
    className={className}
    role={title ? 'img' : undefined}
    aria-label={title}
    aria-hidden={title ? undefined : true}
    data-thread-glyph="thread"
  >
    {title ? <title>{title}</title> : null}
    <g
      stroke={threadColor}
      strokeWidth={THREAD_GLYPH_STROKE.thread}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={THREAD_GLYPH_PATHS.eye} />
      <path d={THREAD_GLYPH_PATHS.lashes} />
      <path d={THREAD_GLYPH_PATHS.thread} />
    </g>
    <g
      stroke={threadColor}
      strokeWidth={THREAD_GLYPH_STROKE.needle}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={THREAD_GLYPH_PATHS.needle} />
      <path d={THREAD_GLYPH_PATHS.needleEye} />
    </g>
    <path
      d={THREAD_GLYPH_PATHS.knot}
      stroke={knotColor}
      strokeWidth={THREAD_GLYPH_STROKE.knot}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export interface ThreadGlyphInk {
  /** Eye, thread line and needle. Defaults to thread-violet #5c3a72. */
  thread?: string;
  /** Knot. Defaults to doctrine cyan #22ccb8. */
  knot?: string;
}

/**
 * Paint the same ThreadGlyph geometry into a 2D canvas (used for the world
 * dais seal texture). Clears the canvas first; the glyph fills the given size.
 */
export function drawThreadGlyph(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  ink: ThreadGlyphInk = {},
): void {
  const thread = ink.thread ?? '#5c3a72';
  const knot = ink.knot ?? THREAD_GLYPH_KNOT_COLOR;
  ctx.save();
  ctx.clearRect(0, 0, width, height);
  ctx.scale(width / 96, height / 40);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = thread;
  ctx.lineWidth = THREAD_GLYPH_STROKE.thread;
  ctx.stroke(new Path2D(THREAD_GLYPH_PATHS.eye));
  ctx.stroke(new Path2D(THREAD_GLYPH_PATHS.lashes));
  ctx.stroke(new Path2D(THREAD_GLYPH_PATHS.thread));
  ctx.lineWidth = THREAD_GLYPH_STROKE.needle;
  ctx.stroke(new Path2D(THREAD_GLYPH_PATHS.needle));
  ctx.stroke(new Path2D(THREAD_GLYPH_PATHS.needleEye));
  ctx.strokeStyle = knot;
  ctx.lineWidth = THREAD_GLYPH_STROKE.knot;
  ctx.stroke(new Path2D(THREAD_GLYPH_PATHS.knot));
  ctx.restore();
}
