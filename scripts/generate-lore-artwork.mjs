#!/usr/bin/env node
/**
 * Procedural lore-artwork generator for Lex Atlantis: Imperium.
 *
 * Emits rich SVG "art plates" (1200 x 675) in the game's gothic gold / crimson /
 * aether palette, for the systems that had no artwork yet: eugenics, the beast
 * menagerie, the Legio Superorganico, the Faith of Atlantis, the Operative
 * Cadre, infiltration, Zersetzung, propaganda, and more.
 *
 * Run with:  node scripts/generate-lore-artwork.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const OUT_DIR = path.join(process.cwd(), 'src', 'assets', 'images');
const W = 1200;
const H = 675;

const P = {
  crimson: { bg1: '#1a0a0e', bg2: '#3a0f16', a: '#B83232', a2: '#F08E8E', gold: '#D4A44A', teal: '#3EE8D2', purple: '#B778D6' },
  teal: { bg1: '#06120f', bg2: '#0c2620', a: '#3EE8D2', a2: '#7CE0C9', gold: '#D4A44A', crimson: '#B83232', purple: '#B778D6' },
  gold: { bg1: '#1a1206', bg2: '#2e2211', a: '#D4A44A', a2: '#F5DBA0', crimson: '#B83232', teal: '#3EE8D2', purple: '#B778D6' },
  purple: { bg1: '#120818', bg2: '#251137', a: '#B778D6', a2: '#E6C7F5', gold: '#D4A44A', crimson: '#B83232', teal: '#3EE8D2' },
  void: { bg1: '#0a0a10', bg2: '#1b1b26', a: '#8A8FA8', a2: '#C6BAA6', gold: '#D4A44A', crimson: '#B83232', teal: '#3EE8D2', purple: '#B778D6' },
};

function rng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// ---------------------------------------------------------------------------
// Shared layers
// ---------------------------------------------------------------------------

const header = (p) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img">
<defs>
  <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="${p.bg1}"/>
    <stop offset="0.55" stop-color="${p.bg2}"/>
    <stop offset="1" stop-color="${p.bg1}"/>
  </linearGradient>
  <radialGradient id="pool" cx="0.5" cy="0.42" r="0.55">
    <stop offset="0" stop-color="${p.a}" stop-opacity="0.30"/>
    <stop offset="1" stop-color="${p.a}" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="vig" cx="0.5" cy="0.45" r="0.78">
    <stop offset="0.42" stop-color="#000" stop-opacity="0"/>
    <stop offset="1" stop-color="#000" stop-opacity="0.88"/>
  </radialGradient>
  <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="${p.bg2}" stop-opacity="0"/>
    <stop offset="1" stop-color="#000" stop-opacity="0.75"/>
  </linearGradient>
  <filter id="glow" x="-40%" y="-40%" width="180%" height="180%">
    <feGaussianBlur stdDeviation="7" result="b"/>
    <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
  </filter>
  <filter id="soft"><feGaussianBlur stdDeviation="2.4"/></filter>
  <pattern id="scan" width="4" height="4" patternUnits="userSpaceOnUse">
    <line x1="0" y1="0" x2="4" y2="0" stroke="#ffffff" stroke-opacity="0.028" stroke-width="1"/>
  </pattern>
  <pattern id="grain" width="160" height="160" patternUnits="userSpaceOnUse">
    <filter id="grainNoise"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" stitchTiles="stitch"/></filter>
    <rect width="160" height="160" filter="url(#grainNoise)" opacity="0.045"/>
  </pattern>
</defs>
<rect width="${W}" height="${H}" fill="url(#bg)"/>
<rect width="${W}" height="${H}" fill="url(#pool)"/>
<rect y="${H * 0.6}" width="${W}" height="${H * 0.4}" fill="url(#floor)"/>`;

const footer = (p, title, subtitle) => `<rect width="${W}" height="${H}" fill="url(#scan)"/>
<rect width="${W}" height="${H}" fill="url(#grain)"/>
<rect width="${W}" height="${H}" fill="url(#vig)"/>
${frame(p)}
<g>
  <rect x="64" y="${H - 108}" width="${W - 128}" height="72" rx="6" fill="#080606" fill-opacity="0.74" stroke="${p.a}" stroke-opacity="0.45"/>
  <path d="M64 ${H - 108} L100 ${H - 108} L100 ${H - 36}" fill="none" stroke="${p.a}" stroke-opacity="0.5" stroke-width="2"/>
  <text x="96" y="${H - 70}" font-family="Georgia, 'Times New Roman', serif" font-size="30" letter-spacing="7" font-weight="bold" fill="${p.a}">${esc(title.toUpperCase())}</text>
  <text x="96" y="${H - 46}" font-family="Georgia, serif" font-size="15" letter-spacing="2" font-style="italic" fill="#C6BAA6">${esc(subtitle)}</text>
  <circle cx="${W - 108}" cy="${H - 72}" r="16" fill="none" stroke="${p.a2}" stroke-opacity="0.6"/>
  <path d="M${W - 108} ${H - 60} L${W - 103} ${H - 74} L${W - 108} ${H - 69} L${W - 113} ${H - 74} Z" fill="${p.a2}"/>
</g>
</svg>`;

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

const frame = (p) => `<g>
  <rect x="20" y="20" width="${W - 40}" height="${H - 40}" rx="10" fill="none" stroke="${p.a}" stroke-opacity="0.45" stroke-width="2"/>
  <rect x="28" y="28" width="${W - 56}" height="${H - 56}" rx="8" fill="none" stroke="${p.a}" stroke-opacity="0.16" stroke-width="1"/>
  <path d="M20 66 L20 20 L66 20" fill="none" stroke="${p.a}" stroke-width="4"/>
  <path d="M${W - 20} 66 L${W - 20} 20 L${W - 66} 20" fill="none" stroke="${p.a}" stroke-width="4"/>
  <path d="M20 ${H - 66} L20 ${H - 20} L66 ${H - 20}" fill="none" stroke="${p.a}" stroke-width="4"/>
  <path d="M${W - 20} ${H - 66} L${W - 20} ${H - 20} L${W - 66} ${H - 20}" fill="none" stroke="${p.a}" stroke-width="4"/>
</g>`;

function circuits(r, p, count = 9) {
  let out = '<g opacity="0.5">';
  for (let i = 0; i < count; i += 1) {
    const x = r() * W;
    const y = r() * H * 0.7;
    const len = 60 + r() * 160;
    const dir = r() > 0.5 ? 1 : -1;
    out += `<path d="M${x.toFixed(1)} ${y.toFixed(1)} L${(x + len).toFixed(1)} ${y.toFixed(1)} L${(x + len).toFixed(1)} ${(y + dir * (10 + r() * 40)).toFixed(1)}" fill="none" stroke="${p.teal || p.a}" stroke-opacity="0.16" stroke-width="1.2"/>`;
    out += `<circle cx="${(x + len).toFixed(1)}" cy="${y.toFixed(1)}" r="2" fill="${p.teal || p.a}" fill-opacity="0.4"/>`;
  }
  return out + '</g>';
}

function motes(r, p, count = 70) {
  let out = '<g>';
  for (let i = 0; i < count; i += 1) {
    const x = r() * W;
    const y = r() * H;
    const rad = 0.6 + r() * 1.8;
    out += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${rad.toFixed(2)}" fill="${p.a2}" fill-opacity="${(0.12 + r() * 0.4).toFixed(2)}"/>`;
  }
  return out + '</g>';
}

// ---------------------------------------------------------------------------
// Motifs
// ---------------------------------------------------------------------------

const skull = (cx, cy, rad, p) => `<g>
  <ellipse cx="${cx}" cy="${cy}" rx="${rad}" ry="${rad * 0.92}" fill="#0b090c" stroke="${p.a2}" stroke-opacity="0.85" stroke-width="2"/>
  <path d="M${cx - rad * 0.45} ${cy + rad * 0.55} Q${cx} ${cy + rad * 1.05} ${cx + rad * 0.45} ${cy + rad * 0.55} L${cx + rad * 0.45} ${cy + rad * 0.95} Q${cx} ${cy + rad * 1.2} ${cx - rad * 0.45} ${cy + rad * 0.95} Z" fill="#0b090c" stroke="${p.a2}" stroke-opacity="0.6" stroke-width="1.5"/>
  <circle cx="${cx - rad * 0.38}" cy="${cy - rad * 0.05}" r="${rad * 0.24}" fill="${p.a}" fill-opacity="0.9"/>
  <circle cx="${cx + rad * 0.38}" cy="${cy - rad * 0.05}" r="${rad * 0.24}" fill="${p.a}" fill-opacity="0.9"/>
  <path d="M${cx - rad * 0.06} ${cy + rad * 0.2} L${cx} ${cy + rad * 0.45} L${cx + rad * 0.06} ${cy + rad * 0.2} Z" fill="#0b090c" stroke="${p.a2}" stroke-opacity="0.5"/>
  <g stroke="${p.a2}" stroke-opacity="0.5" stroke-width="1">
    ${[-0.28, -0.09, 0.1, 0.29].map((t) => `<line x1="${cx + rad * t}" y1="${cy + rad * 0.62}" x2="${cx + rad * t}" y2="${cy + rad * 0.95}"/>`).join('')}
  </g>
</g>`;

const column = (x, baseY, h, w, p) => `<g>
  <rect x="${x - w / 2}" y="${baseY - h}" width="${w}" height="${h}" fill="#100d12" stroke="${p.a}" stroke-opacity="0.5" stroke-width="1.5"/>
  <rect x="${x - w / 2 - 8}" y="${baseY - h - 14}" width="${w + 16}" height="14" fill="#151016" stroke="${p.a}" stroke-opacity="0.55" stroke-width="1.2"/>
  <rect x="${x - w / 2 - 10}" y="${baseY - 10}" width="${w + 20}" height="10" fill="#151016" stroke="${p.a}" stroke-opacity="0.55" stroke-width="1.2"/>
  ${[0.22, 0.42, 0.62, 0.82].map((t) => `<line x1="${x - w / 2 + 4}" y1="${baseY - h * t}" x2="${x + w / 2 - 4}" y2="${baseY - h * t}" stroke="${p.a}" stroke-opacity="0.18" stroke-width="1"/>`).join('')}
</g>`;

const laurel = (cx, cy, rad, p) => {
  let leaves = '';
  for (let side = -1; side <= 1; side += 2) {
    for (let i = 0; i < 7; i += 1) {
      const t = 0.6 + i * 0.18;
      const ang = Math.PI * 0.5 + side * t;
      const lx = cx + Math.cos(ang) * rad;
      const ly = cy + Math.sin(ang) * rad * 0.9;
      leaves += `<ellipse cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" rx="9" ry="17" transform="rotate(${((ang * 180) / Math.PI + 90).toFixed(1)} ${lx.toFixed(1)} ${ly.toFixed(1)})" fill="${p.a}" fill-opacity="0.22" stroke="${p.a}" stroke-opacity="0.6"/>`;
    }
  }
  return `<g>${leaves}</g>`;
};

const chain = (x1, y1, x2, y2, p, links = 10) => {
  let out = '<g>';
  for (let i = 0; i < links; i += 1) {
    const t = i / (links - 1);
    const cx = x1 + (x2 - x1) * t;
    const cy = y1 + (y2 - y1) * t;
    out += `<ellipse cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" rx="6" ry="10" transform="rotate(${((Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI).toFixed(1)} ${cx.toFixed(1)} ${cy.toFixed(1)})" fill="none" stroke="${p.a2}" stroke-opacity="0.55" stroke-width="2"/>`;
  }
  return out + '</g>';
};

const vat = (cx, cy, w, h, p) => `<g>
  <rect x="${cx - w / 2}" y="${cy - h / 2}" width="${w}" height="${h}" rx="${w / 2}" fill="${p.a}" fill-opacity="0.12" stroke="${p.a}" stroke-opacity="0.7" stroke-width="2"/>
  <rect x="${cx - w / 2 + 6}" y="${cy - h / 2 + 12}" width="${w - 12}" height="${h * 0.55}" rx="${w / 2 - 6}" fill="${p.a}" fill-opacity="0.28" filter="url(#soft)"/>
  <rect x="${cx - w / 2 - 6}" y="${cy - h / 2 - 10}" width="${w + 12}" height="12" rx="4" fill="#141016" stroke="${p.a}" stroke-opacity="0.6"/>
  <rect x="${cx - w / 2 - 6}" y="${cy + h / 2 - 2}" width="${w + 12}" height="12" rx="4" fill="#141016" stroke="${p.a}" stroke-opacity="0.6"/>
  <ellipse cx="${cx}" cy="${cy - h * 0.18}" rx="${w * 0.22}" ry="${h * 0.1}" fill="#0b090c" fill-opacity="0.9"/>
  <path d="M${cx - w * 0.2} ${cy + h * 0.3} Q${cx} ${cy + h * 0.16} ${cx + w * 0.2} ${cy + h * 0.3}" fill="none" stroke="${p.a2}" stroke-opacity="0.5" stroke-width="1.5"/>
</g>`;

const beast = (cx, cy, s, p) => `<g transform="translate(${cx} ${cy}) scale(${s})" fill="none" stroke="${p.a2}" stroke-opacity="0.85" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">
  <path d="M-120 40 Q-110 -10 -60 -20 Q-20 -30 20 -20 Q60 -12 90 0 Q110 10 118 30"/>
  <path d="M-120 40 L-120 78 M-92 42 L-92 80 M70 34 L70 78 M96 30 L96 76"/>
  <path d="M-60 -20 Q-54 -48 -36 -56 L-22 -44 Q-34 -30 -32 -18"/>
  <path d="M-36 -56 L-30 -70 M-22 -44 L-14 -54"/>
  <path d="M20 -20 Q34 -44 58 -46 L70 -32"/>
  <path d="M118 30 Q140 24 150 36 Q140 46 118 40"/>
  <path d="M-120 40 Q-150 30 -160 8 Q-146 24 -124 26"/>
  <circle cx="-30" cy="-48" r="3" fill="${p.a}" stroke="none"/>
</g>`;

const eye = (cx, cy, rad, p) => `<g>
  <path d="M${cx - rad} ${cy} Q${cx} ${cy - rad * 0.72} ${cx + rad} ${cy} Q${cx} ${cy + rad * 0.72} ${cx - rad} ${cy} Z" fill="#0b090c" stroke="${p.a2}" stroke-opacity="0.8" stroke-width="2"/>
  <circle cx="${cx}" cy="${cy}" r="${rad * 0.34}" fill="${p.a}" fill-opacity="0.85"/>
  <circle cx="${cx}" cy="${cy}" r="${rad * 0.14}" fill="#05050a"/>
  <circle cx="${cx - rad * 0.14}" cy="${cy - rad * 0.12}" r="${rad * 0.06}" fill="#ffffff" fill-opacity="0.7"/>
</g>`;

const voxCaster = (cx, cy, s, p) => `<g transform="translate(${cx} ${cy}) scale(${s})" fill="none" stroke="${p.a2}" stroke-opacity="0.85" stroke-width="2">
  <rect x="-34" y="-30" width="58" height="60" rx="6" fill="#120f14" stroke="${p.a}" stroke-opacity="0.7"/>
  <circle cx="-5" cy="0" r="16" fill="${p.a}" fill-opacity="0.25" stroke="${p.a}"/>
  <path d="M34 -22 Q58 0 34 22" stroke="${p.a}"/>
  <path d="M48 -34 Q82 0 48 34" stroke="${p.a}" stroke-opacity="0.6"/>
  <path d="M62 -46 Q106 0 62 46" stroke="${p.a}" stroke-opacity="0.3"/>
</g>`;

const threadWeb = (cx, cy, rad, p) => {
  let out = '<g>';
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2;
    const x = cx + Math.cos(a) * rad;
    const y = cy + Math.sin(a) * rad * 0.8;
    out += `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="${p.a}" stroke-opacity="0.35" stroke-width="1.4"/>`;
    out += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3" fill="${p.a}" fill-opacity="0.5"/>`;
  }
  for (let ring = 1; ring <= 3; ring += 1) {
    const rr = (rad / 3.4) * ring;
    out += `<ellipse cx="${cx}" cy="${cy}" rx="${rr}" ry="${rr * 0.8}" fill="none" stroke="${p.a}" stroke-opacity="0.22" stroke-width="1"/>`;
  }
  return out + `<circle cx="${cx}" cy="${cy}" r="7" fill="${p.a}" filter="url(#glow)"/></g>`;
};

const ledger = (cx, cy, p) => `<g transform="translate(${cx} ${cy})">
  <rect x="-150" y="-90" width="300" height="180" rx="8" fill="#170f0a" stroke="${p.gold}" stroke-opacity="0.7" stroke-width="2"/>
  <rect x="-150" y="-90" width="26" height="180" rx="4" fill="${p.gold}" fill-opacity="0.18" stroke="${p.gold}" stroke-opacity="0.5"/>
  <line x1="0" y1="-90" x2="0" y2="90" stroke="${p.gold}" stroke-opacity="0.35" stroke-width="2"/>
  ${[0.25, 0.45, 0.65, 0.85].map((t) => `<line x1="-108" y1="${-60 + 150 * t}" x2="-24" y2="${-60 + 150 * t}" stroke="#C6BAA6" stroke-opacity="0.18" stroke-width="2"/>`).join('')}
  ${[0.25, 0.45, 0.65, 0.85].map((t) => `<line x1="24" y1="${-60 + 150 * t}" x2="108" y2="${-60 + 150 * t}" stroke="#C6BAA6" stroke-opacity="0.18" stroke-width="2"/>`).join('')}
  <path d="M24 -66 L104 -18 M104 -66 L24 -18" stroke="${p.a}" stroke-width="3" stroke-opacity="0.85"/>
  <path d="M-108 6 L-28 54 M-28 6 L-108 54" stroke="${p.a}" stroke-width="3" stroke-opacity="0.6"/>
</g>`;

const sand = (p) => `<g>
  <rect x="0" y="${H - 210}" width="${W}" height="150" fill="${p.a}" fill-opacity="0.05"/>
  ${Array.from({ length: 60 }, (_, i) => {
    const rr = rng(i + 7)();
    return `<circle cx="${(rr * W).toFixed(1)}" cy="${(H - 190 + (i % 20) * 7).toFixed(1)}" r="1.4" fill="${p.a2}" fill-opacity="0.14"/>`;
  }).join('')}
</g>`;

const crowd = (p, y = H - 120) => `<g fill="#050508">${Array.from({ length: 16 }, (_, i) => {
  const x = 90 + i * 70;
  const h = 60 + ((i * 37) % 40);
  return `<path d="M${x} ${y} Q${x + 12} ${y - h} ${x + 24} ${y} Z" fill="#050508" stroke="${p.a}" stroke-opacity="0.25"/>`;
}).join('')}</g>`;

const halo = (cx, cy, rad, p) => `<g filter="url(#glow)">
  <circle cx="${cx}" cy="${cy}" r="${rad}" fill="none" stroke="${p.a2}" stroke-opacity="0.7" stroke-width="3"/>
  <circle cx="${cx}" cy="${cy}" r="${rad + 16}" fill="none" stroke="${p.a}" stroke-opacity="0.35" stroke-width="2"/>
  <circle cx="${cx}" cy="${cy}" r="${rad + 34}" fill="none" stroke="${p.a}" stroke-opacity="0.16" stroke-width="1.5"/>
</g>`;

const standingFigure = (cx, baseY, s, p, hooded = false) => `<g transform="translate(${cx} ${baseY}) scale(${s})">
  <path d="M0 -150 Q-26 -150 -30 -118 L-30 -60 Q-32 -20 -20 0 L20 0 Q32 -20 30 -60 L30 -118 Q26 -150 0 -150 Z" fill="#0c0a10" stroke="${p.a2}" stroke-opacity="0.7" stroke-width="2"/>
  <circle cx="0" cy="-164" r="20" fill="#0c0a10" stroke="${p.a2}" stroke-opacity="0.7" stroke-width="2"/>
  ${hooded ? `<path d="M-26 -168 Q0 -200 26 -168 Q18 -146 0 -146 Q-18 -146 -26 -168 Z" fill="#0c0a10" stroke="${p.a}" stroke-opacity="0.7" stroke-width="2"/><ellipse cx="0" cy="-160" rx="14" ry="9" fill="#030305"/>` : ''}
  <path d="M-30 -96 Q-56 -74 -58 -50 M30 -96 Q56 -74 58 -50" fill="none" stroke="${p.a2}" stroke-opacity="0.7" stroke-width="2"/>
</g>`;

const banner = (x, y, w, h, p) => `<g>
  <path d="M${x} ${y} L${x + w} ${y} L${x + w} ${y + h} L${x + w / 2} ${y + h - 20} L${x} ${y + h} Z" fill="${p.a}" fill-opacity="0.16" stroke="${p.a}" stroke-opacity="0.65" stroke-width="2"/>
  <path d="M${x + w / 2} ${y + 14} L${x + w / 2 + 8} ${y + h * 0.42} L${x + w / 2} ${y + h * 0.34} L${x + w / 2 - 8} ${y + h * 0.42} Z" fill="${p.a}" fill-opacity="0.7"/>
</g>`;


const aquila = (cx, cy, s, p) => `<g transform="translate(${cx} ${cy}) scale(${s})" fill="${p.a}" fill-opacity="0.22" stroke="${p.a2}" stroke-opacity="0.85" stroke-width="2.4" stroke-linejoin="round">
  <path d="M0 -40 L16 -14 L54 -30 L48 6 L84 22 L40 26 L24 60 L0 34 L-24 60 L-40 26 L-84 22 L-48 6 L-54 -30 L-16 -14 Z"/>
  <path d="M0 -40 L0 40" stroke="${p.a2}" stroke-opacity="0.6"/>
  <circle cx="0" cy="-8" r="4" fill="${p.a2}" stroke="none"/>
</g>`;

const openBook = (cx, cy, s, p) => `<g transform="translate(${cx} ${cy}) scale(${s})" fill="none" stroke="${p.a2}" stroke-opacity="0.8" stroke-width="2.2">
  <path d="M-96 18 Q-48 -12 0 6 Q48 -12 96 18 L96 -6 Q48 -34 0 -14 Q-48 -34 -96 -6 Z" fill="#120d12" stroke="${p.gold}" stroke-opacity="0.5"/>
  <path d="M0 6 L0 -14" stroke="${p.a2}" stroke-opacity="0.6"/>
  ${[-62, -40, -18, 40, 62].map((x) => `<line x1="${x}" y1="2" x2="${x}" y2="-14" stroke="${p.gold}" stroke-opacity="0.18"/>`).join('')}
</g>`;

const crossedSwords = (cx, cy, s, p) => `<g transform="translate(${cx} ${cy}) scale(${s})" fill="none" stroke="${p.a2}" stroke-opacity="0.85" stroke-width="5" stroke-linecap="round">
  <line x1="-90" y1="90" x2="70" y2="-110"/>
  <line x1="90" y1="90" x2="-70" y2="-110"/>
  <path d="M70 -110 L88 -132 L98 -104 Z" fill="${p.a}" stroke="${p.a2}" stroke-width="2"/>
  <path d="M-70 -110 L-88 -132 L-98 -104 Z" fill="${p.a}" stroke="${p.a2}" stroke-width="2"/>
  <line x1="-30" y1="30" x2="10" y2="-10" stroke="${p.gold}" stroke-width="6"/>
  <line x1="30" y1="30" x2="-10" y2="-10" stroke="${p.gold}" stroke-width="6"/>
</g>`;

const flame = (cx, cy, s, p) => `<g transform="translate(${cx} ${cy}) scale(${s})" fill="${p.a}" fill-opacity="0.35" stroke="${p.a2}" stroke-opacity="0.85" stroke-width="2" filter="url(#glow)">
  <path d="M0 -60 Q22 -28 14 -4 Q28 4 22 26 Q12 46 0 46 Q-12 46 -22 26 Q-28 4 -14 -4 Q-10 -20 0 -60 Z"/>
  <path d="M0 -20 Q8 -6 4 8 Q-2 22 -8 8 Q-6 -2 0 -20 Z" fill="${p.a2}" fill-opacity="0.6" stroke="none"/>
</g>`;

const recitingFigure = (cx, baseY, s, p) => `<g transform="translate(${cx} ${baseY}) scale(${s})">
  <path d="M0 -132 Q-22 -132 -25 -104 L-25 -54 Q-26 -18 -16 0 L16 0 Q26 -18 25 -54 L25 -104 Q22 -132 0 -132 Z" fill="#0c0a10" stroke="${p.a2}" stroke-opacity="0.7" stroke-width="2"/>
  <circle cx="0" cy="-146" r="18" fill="#0c0a10" stroke="${p.a2}" stroke-opacity="0.7" stroke-width="2"/>
  <path d="M-14 -140 Q0 -156 14 -140" fill="none" stroke="${p.a}" stroke-opacity="0.7" stroke-width="2"/>
</g>`;

// ---------------------------------------------------------------------------
// Scenes
// ---------------------------------------------------------------------------

const SCENES = [
  {
    id: 'lore_eugenicist',
    title: 'Magister Generis',
    subtitle: 'The Blood of Atlantis — phrenology and the pruning of the line',
    palette: 'crimson',
    seed: 11,
    draw: (p) => `
      ${column(150, H - 40, 420, 54, p)}
      ${column(W - 150, H - 40, 420, 54, p)}
      ${skull(W * 0.5, H * 0.42, 96, p)}
      <g transform="translate(${W * 0.5} ${H * 0.42})" stroke="${p.a2}" stroke-opacity="0.55" stroke-width="2" fill="none">
        <path d="M-140 -120 L-40 -40 M140 -120 L40 -40"/>
        <circle cx="-40" cy="-40" r="6" fill="${p.a2}" stroke="none"/>
        <circle cx="40" cy="-40" r="6" fill="${p.a2}" stroke="none"/>
      </g>
      ${laurel(W * 0.5, H * 0.42, 150, p)}
    `,
  },
  {
    id: 'lore_genetics_lab',
    title: 'The Gene-Vats',
    subtitle: 'Splices of beast and sentient — the Imperium\u2019s living laboratory',
    palette: 'teal',
    seed: 23,
    draw: (p) => `
      ${vat(240, H * 0.52, 130, 300, p)}
      ${vat(600, H * 0.52, 150, 340, p)}
      ${vat(960, H * 0.52, 130, 300, p)}
      <g transform="translate(${W * 0.5} ${H * 0.3})" fill="none" stroke="${p.a2}" stroke-opacity="0.6" stroke-width="2">
        <path d="M-120 80 Q-60 -80 0 0 Q60 80 120 -80"/>
        <path d="M-120 -80 Q-60 80 0 0 Q60 -80 120 80"/>
        ${[-96, -48, 0, 48, 96].map((x) => `<line x1="${x}" y1="-88" x2="${x}" y2="88" stroke="${p.a}" stroke-opacity="0.3"/>`).join('')}
      </g>
    `,
  },
  {
    id: 'lore_breeding_ledger',
    title: 'The Bloodline Ledger',
    subtitle: 'Every lineage recorded, every failure struck through in red',
    palette: 'gold',
    seed: 31,
    draw: (p) => `${ledger(W * 0.5, H * 0.42, p)}
      ${column(120, H - 40, 360, 40, p)}${column(W - 120, H - 40, 360, 40, p)}`,
  },
  {
    id: 'lore_organic_plants',
    title: 'Organic Power Plants',
    subtitle: 'The unfit rendered into light for the Imperium',
    palette: 'teal',
    seed: 41,
    draw: (p) => {
      let rows = '';
      for (let i = 0; i < 5; i += 1) {
        const x = 150 + i * 200;
        rows += `<g transform="translate(${x} ${H * 0.62})">
          <path d="M-38 0 Q-46 -90 0 -110 Q46 -90 38 0 Z" fill="${p.a}" fill-opacity="0.16" stroke="${p.a}" stroke-opacity="0.7" stroke-width="2"/>
          <circle cx="0" cy="-58" r="20" fill="${p.a}" fill-opacity="0.3" filter="url(#glow)" stroke="${p.a}" stroke-opacity="0.6"/>
          <path d="M-30 -10 Q0 20 30 -10" fill="none" stroke="${p.a2}" stroke-opacity="0.5" stroke-width="2"/>
        </g>`;
      }
      return rows + `<rect x="120" y="${H * 0.62}" width="${W - 240}" height="8" fill="${p.a}" fill-opacity="0.25"/>`;
    },
  },
  {
    id: 'lore_beastmaster',
    title: 'The Beastmaster',
    subtitle: 'The Imperator beside a bred war-beast on the arena sand',
    palette: 'gold',
    seed: 53,
    draw: (p) => `${sand(p)}
      ${beast(W * 0.56, H * 0.52, 2.0, p)}
      ${standingFigure(W * 0.24, H * 0.78, 1.15, p)}
      ${laurel(W * 0.24, H * 0.24, 92, p)}`,
  },
  {
    id: 'lore_menagerie',
    title: 'The Imperial Menagerie',
    subtitle: 'Hounds and panthers behind iron',
    palette: 'gold',
    seed: 61,
    draw: (p) => {
      let bars = '';
      for (let i = 0; i < 22; i += 1) {
        bars += `<line x1="${110 + i * 48}" y1="${H * 0.18}" x2="${110 + i * 48}" y2="${H - 70}" stroke="${p.a2}" stroke-opacity="0.35" stroke-width="3"/>`;
      }
      return `${beast(W * 0.32, H * 0.6, 1.4, p)}${beast(W * 0.72, H * 0.64, 1.6, p)}${bars}
        <line x1="96" y1="${H * 0.18}" x2="${W - 96}" y2="${H * 0.18}" stroke="${p.a}" stroke-opacity="0.6" stroke-width="4"/>`;
    },
  },
  {
    id: 'lore_venatio',
    title: 'Venatio',
    subtitle: 'Coin and blood on the marble',
    palette: 'crimson',
    seed: 71,
    draw: (p) => `${sand(p)}
      <circle cx="${W * 0.5}" cy="${H * 0.4}" r="110" fill="${p.gold}" fill-opacity="0.12" stroke="${p.gold}" stroke-opacity="0.7" stroke-width="3"/>
      <circle cx="${W * 0.5}" cy="${H * 0.4}" r="92" fill="none" stroke="${p.gold}" stroke-opacity="0.4" stroke-width="1.5"/>
      <text x="${W * 0.5}" y="${H * 0.4 + 18}" text-anchor="middle" font-family="Georgia, serif" font-size="52" fill="${p.gold}" fill-opacity="0.85">V</text>
      <path d="M${W * 0.22} ${H * 0.72} L${W * 0.36} ${H * 0.24}" stroke="${p.a2}" stroke-opacity="0.7" stroke-width="5"/>
      <path d="M${W * 0.36} ${H * 0.24} L${W * 0.4} ${H * 0.15} L${W * 0.44} ${H * 0.27} L${W * 0.36} ${H * 0.24} Z" fill="${p.a}" fill-opacity="0.8"/>
      <path d="M${W * 0.74} ${H * 0.72} L${W * 0.64} ${H * 0.3}" stroke="${p.a2}" stroke-opacity="0.5" stroke-width="4" stroke-dasharray="10 8"/>`,
  },
  {
    id: 'lore_sentient_arena',
    title: 'The Sentient Arena',
    subtitle: 'A prisoner driven into the sand, seen only from behind',
    palette: 'crimson',
    seed: 83,
    draw: (p) => `${sand(p)}
      ${crowd(p, H * 0.78)}
      <g transform="translate(${W * 0.5} ${H * 0.78})">
        <ellipse cx="0" cy="0" rx="150" ry="34" fill="#000" fill-opacity="0.5"/>
        ${standingFigure(0, 0, 1.35, p, true)}
      </g>
      <circle cx="${W * 0.5}" cy="${H * 0.34}" r="130" fill="${p.a}" fill-opacity="0.08" filter="url(#soft)"/>`,
  },
  {
    id: 'lore_manciparius',
    title: 'The Manciparius',
    subtitle: 'The slaver before the pens of the Amphitheatre',
    palette: 'gold',
    seed: 97,
    draw: (p) => {
      let bars = '';
      for (let i = 0; i < 16; i += 1) {
        bars += `<line x1="${140 + i * 62}" y1="${H * 0.3}" x2="${140 + i * 62}" y2="${H - 90}" stroke="${p.a2}" stroke-opacity="0.3" stroke-width="3"/>`;
      }
      return `${bars}${chain(300, H * 0.7, 900, H * 0.7, p, 14)}
        ${standingFigure(W * 0.5, H * 0.82, 1.2, p)}
        <circle cx="${W * 0.5}" cy="${H * 0.24}" r="26" fill="${p.gold}" fill-opacity="0.2" stroke="${p.gold}" stroke-opacity="0.7" stroke-width="2"/>`;
    },
  },
  {
    id: 'lore_zersetzer',
    title: 'The Zersetzer',
    subtitle: 'A hooded Quaestor Animi holding a single red thread',
    palette: 'purple',
    seed: 101,
    draw: (p) => `${threadWeb(W * 0.5, H * 0.42, 240, p)}
      ${standingFigure(W * 0.5, H * 0.82, 1.3, p, true)}
      <path d="M${W * 0.5} ${H * 0.62} Q${W * 0.6} ${H * 0.44} ${W * 0.5} ${H * 0.42}" fill="none" stroke="${p.a}" stroke-width="3" stroke-opacity="0.9" filter="url(#glow)"/>`,
  },
  {
    id: 'lore_propaganda',
    title: 'Vox Atlantis',
    subtitle: 'The Imperial vox-casters broadcast a golden face over the skyline',
    palette: 'gold',
    seed: 113,
    draw: (p) => `${voxCaster(W * 0.28, H * 0.56, 2.1, p)}
      ${voxCaster(W * 0.72, H * 0.56, 1.6, p)}
      <g transform="translate(${W * 0.5} ${H * 0.34})" filter="url(#glow)">
        <circle cx="0" cy="0" r="86" fill="${p.gold}" fill-opacity="0.16" stroke="${p.gold}" stroke-opacity="0.7" stroke-width="3"/>
        <circle cx="-28" cy="-12" r="8" fill="${p.gold}" fill-opacity="0.8"/>
        <circle cx="28" cy="-12" r="8" fill="${p.gold}" fill-opacity="0.8"/>
        <path d="M-34 26 Q0 48 34 26" fill="none" stroke="${p.gold}" stroke-opacity="0.75" stroke-width="4"/>
      </g>
      <g fill="#0a0806">${Array.from({ length: 9 }, (_, i) => {
        const x = 80 + i * 130;
        return `<rect x="${x}" y="${H - 250 - (i % 4) * 40}" width="80" height="${260 + (i % 4) * 40}" stroke="${p.gold}" stroke-opacity="0.18"/>`;
      }).join('')}</g>`,
  },
  {
    id: 'lore_state_control',
    title: 'The Panopticon',
    subtitle: 'Every eye of the Forum of Echoes turned upon the citizenry',
    palette: 'void',
    seed: 127,
    draw: (p) => {
      let eyes = '';
      const pts = [[W * 0.5, H * 0.3], [W * 0.26, H * 0.4], [W * 0.74, H * 0.4], [W * 0.16, H * 0.56], [W * 0.5, H * 0.5], [W * 0.84, H * 0.56], [W * 0.36, H * 0.66], [W * 0.64, H * 0.66]];
      for (const [x, y] of pts) eyes += eye(x, y, 56, p);
      return eyes + `<circle cx="${W * 0.5}" cy="${H * 0.42}" r="300" fill="none" stroke="${p.a}" stroke-opacity="0.16" stroke-width="2"/>`;
    },
  },
  {
    id: 'lore_legio',
    title: 'Legio Superorganico',
    subtitle: 'Bred, mutated and cloned war-stock unleashed upon the world',
    palette: 'crimson',
    seed: 137,
    draw: (p) => `${banner(150, 90, 120, 220, p)}${banner(W - 270, 90, 120, 220, p)}
      ${beast(W * 0.26, H * 0.55, 1.25, p)}
      ${beast(W * 0.5, H * 0.6, 1.55, p)}
      ${beast(W * 0.76, H * 0.54, 1.2, p)}
      <circle cx="${W * 0.5}" cy="${H * 0.36}" r="150" fill="${p.a}" fill-opacity="0.08" filter="url(#soft)"/>`,
  },
  {
    id: 'lore_faith',
    title: 'Imperator Deus',
    subtitle: 'The Faith of Atlantis and the deification of the sovereign',
    palette: 'gold',
    seed: 149,
    draw: (p) => `${halo(W * 0.5, H * 0.36, 120, p)}
      ${standingFigure(W * 0.5, H * 0.82, 1.35, p)}
      <g fill="${p.gold}" fill-opacity="0.5">
        ${Array.from({ length: 24 }, (_, i) => {
          const a = (i / 24) * Math.PI * 2;
          const r1 = 150;
          const r2 = 178;
          const x1 = W * 0.5 + Math.cos(a) * r1;
          const y1 = H * 0.36 + Math.sin(a) * r1;
          const x2 = W * 0.5 + Math.cos(a) * r2;
          const y2 = H * 0.36 + Math.sin(a) * r2;
          return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${p.gold}" stroke-opacity="0.35" stroke-width="2"/>`;
        }).join('')}
      </g>`,
  },
  {
    id: 'lore_operatives',
    title: 'The Operative Cadre',
    subtitle: 'Doctrine-grounded agents executing their roles unseen',
    palette: 'void',
    seed: 151,
    draw: (p) => `<g opacity="0.85">
        ${[0.2, 0.36, 0.5, 0.64, 0.8].map((t, i) => standingFigure(W * t, H * 0.78, 0.9 + (i % 3) * 0.08, p, true)).join('')}
      </g>
      ${threadWeb(W * 0.5, H * 0.36, 180, p)}`,
  },
  {
    id: 'lore_infiltration',
    title: 'Infiltration & Subversion',
    subtitle: 'Spies and saboteurs rewriting a foreign nation\u2019s laws',
    palette: 'teal',
    seed: 163,
    draw: (p) => `<g>
        <rect x="${W * 0.3}" y="${H * 0.22}" width="360" height="260" rx="8" fill="#0b0d10" stroke="${p.a}" stroke-opacity="0.5"/>
        ${[0.2, 0.34, 0.48, 0.62, 0.76].map((t, i) => `<line x1="${W * 0.3 + 40}" y1="${H * 0.22 + 260 * t}" x2="${W * 0.3 + (i % 2 === 0 ? 300 : 240)}" y2="${H * 0.22 + 260 * t}" stroke="${p.a2}" stroke-opacity="0.3" stroke-width="3"/>`).join('')}
        <path d="M${W * 0.3 + 40} ${H * 0.22 + 260 * 0.48} L${W * 0.3 + 220} ${H * 0.22 + 260 * 0.48} L${W * 0.3 + 260} ${H * 0.22 + 260 * 0.48 - 40} L${W * 0.3 + 300} ${H * 0.22 + 260 * 0.48} L${W * 0.3 + 40} ${H * 0.22 + 260 * 0.48}" fill="none" stroke="${p.a}" stroke-width="4" stroke-opacity="0.8"/>
      </g>
      ${standingFigure(W * 0.72, H * 0.82, 1.15, p, true)}
      <circle cx="${W * 0.72}" cy="${H * 0.26}" r="90" fill="${p.a}" fill-opacity="0.08" filter="url(#soft)"/>`,
  },
  {
    id: 'lore_elevatio',
    title: 'Elevatio',
    subtitle: 'The propaganda relief: a shackled figure raised toward an Aquila',
    palette: 'gold',
    seed: 171,
    draw: (p) => `${aquila(W * 0.5, H * 0.26, 1.5, p)}
      ${openBook(W * 0.5, H * 0.56, 1.25, p)}
      ${chain(W * 0.3, H * 0.78, W * 0.44, H * 0.62, p, 7)}
      ${standingFigure(W * 0.4, H * 0.82, 1.0, p)}
      <circle cx="${W * 0.5}" cy="${H * 0.4}" r="210" fill="${p.gold}" fill-opacity="0.06" filter="url(#soft)"/>`,
  },
  {
    id: 'lore_slave_schola',
    title: 'The Schola Silentii',
    subtitle: 'Captives reciting the Lingua Atlantea under the Schola tutelage',
    palette: 'teal',
    seed: 181,
    draw: (p) => `${[0.18, 0.32, 0.46, 0.6, 0.74].map((t) => recitingFigure(W * t, H * 0.8, 1.1, p)).join('')}
      ${openBook(W * 0.5, H * 0.3, 1.5, p)}
      <g stroke="${p.a}" stroke-opacity="0.35" stroke-width="2" fill="none">
        ${[0.18, 0.32, 0.46, 0.6, 0.74].map((t) => `<path d="M${W * t} ${H * 0.66} Q${W * t + 18} ${H * 0.56} ${W * t + 34} ${H * 0.64}"/>`).join('')}
      </g>`,
  },
  {
    id: 'lore_bellum_totale',
    title: 'Bellum Totale',
    subtitle: 'Markus Vellus burns the war-crimes charter before the Council',
    palette: 'crimson',
    seed: 191,
    draw: (p) => `${flame(W * 0.5, H * 0.52, 2.0, p)}
      ${openBook(W * 0.5, H * 0.62, 1.2, p)}
      ${standingFigure(W * 0.24, H * 0.84, 1.1, p)}
      ${standingFigure(W * 0.76, H * 0.84, 1.1, p)}
      <circle cx="${W * 0.5}" cy="${H * 0.44}" r="200" fill="${p.a}" fill-opacity="0.07" filter="url(#soft)"/>`,
  },
  {
    id: 'lore_broken_charter',
    title: 'The Broken Charter',
    subtitle: 'The shattered Conventio Barbarorum beneath the swords of the Legions',
    palette: 'crimson',
    seed: 199,
    draw: (p) => `${crossedSwords(W * 0.5, H * 0.46, 1.6, p)}
      <g transform="translate(${W * 0.5} ${H * 0.66})">
        <circle cx="0" cy="0" r="120" fill="none" stroke="${p.a2}" stroke-opacity="0.5" stroke-width="3"/>
        <path d="M-80 -38 L-20 -6 L-54 44 Z M80 -38 L20 -6 L54 44 Z M-20 -6 L20 -6" fill="none" stroke="${p.gold}" stroke-opacity="0.7" stroke-width="3"/>
        <path d="M-60 20 L-10 -10 L10 24 L48 -6" fill="none" stroke="${p.a}" stroke-opacity="0.85" stroke-width="4"/>
      </g>`,
  },
];

// ---------------------------------------------------------------------------
// Build + write
// ---------------------------------------------------------------------------

if (!fs.existsSync(OUT_DIR)) fs.mkdirSync(OUT_DIR, { recursive: true });

let written = 0;
for (const scene of SCENES) {
  const p = P[scene.palette];
  const r = rng(scene.seed);
  const svg =
    header(p) +
    circuits(r, p) +
    scene.draw(p) +
    motes(r, p) +
    footer(p, scene.title, scene.subtitle);
  const file = path.join(OUT_DIR, `${scene.id}.svg`);
  fs.writeFileSync(file, svg, 'utf8');
  written += 1;
  console.log(`✓ ${scene.id}.svg (${svg.length} bytes)`);
}

console.log(`\nWrote ${written} lore art plates to ${OUT_DIR}`);
