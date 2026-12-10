#!/usr/bin/env node
/**
 * Two-tier asset generator for Lex Atlantis: Imperium (Milestone M2).
 *
 * Generates:
 *  - 19 square character portrait plates (1024x1024 .jpg)
 *  - 4 widescreen system diagram plates (1344x756 .jpg)
 *
 * Tier 1: Gemini Image Generation API (reads GEMINI_API_KEY or L_GEMINI_API_KEY from .env).
 * Tier 2: Deterministic headless-Chromium rasterizer (via repo's CDP client + Chrome binary)
 *         exporting crisp JPEG plates (magic bytes FFD8FF) with zero .svg files left on disk.
 *
 * Usage:
 *   node scripts/generate-character-and-diagram-assets.mjs [--force] [--only=id1,id2] [--tier2-only]
 */
import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CdpClient, DEFAULT_CHROME_BIN } from '../tests/e2e/cdp-client.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(REPO_ROOT, 'src', 'assets', 'images');

const args = new Set(process.argv.slice(2));
const FORCE = args.has('--force');
const TIER2_ONLY = args.has('--tier2-only');
const onlyArg = process.argv.slice(2).find((a) => a.startsWith('--only='));
const ONLY_IDS = onlyArg
  ? new Set(onlyArg.slice('--only='.length).split(',').map((s) => s.trim()).filter(Boolean))
  : null;

export const CHARACTER_PORTRAIT_SPECS = [
  {
    id: 'portrait_spouse_female',
    kind: 'portrait',
    width: 1024,
    height: 1024,
    aspectRatio: '1:1',
    palette: 'crimsonGold',
    motif: 'spouse_female',
    prompt:
      'Oil-and-ink cyberpunk Roman portrait of an aristocratic Atlantis Imperium consort woman, crimson and brushed-gold stola with holographic cyan-gold diadem, obsidian marble column background, dramatic studio chiaroscuro, no text.',
  },
  {
    id: 'portrait_spouse_male',
    kind: 'portrait',
    width: 1024,
    height: 1024,
    aspectRatio: '1:1',
    palette: 'crimsonGold',
    motif: 'spouse_male',
    prompt:
      'Oil-and-ink cyberpunk Roman portrait of an aristocratic Atlantis Imperium male patrician consort in dark crimson-obsidian toga and brass circlet, dramatic studio lighting, no text.',
  },
  {
    id: 'portrait_heir_son',
    kind: 'portrait',
    width: 1024,
    height: 1024,
    aspectRatio: '1:1',
    palette: 'tealGold',
    motif: 'heir_son',
    prompt:
      'Oil-and-ink cyberpunk Roman portrait of a young noble patrician son with schola tablet and gladius hilt, dark teal and gold tunic, dramatic studio lighting, no text.',
  },
  {
    id: 'portrait_heir_daughter',
    kind: 'portrait',
    width: 1024,
    height: 1024,
    aspectRatio: '1:1',
    palette: 'crimsonGold',
    motif: 'heir_daughter',
    prompt:
      'Oil-and-ink cyberpunk Roman portrait of a young noble patrician daughter, Atlantis Madchen initiate with crimson-gold sash, golden laurel, glowing cyan cyber-scroll, no text.',
  },
  {
    id: 'portrait_heir_martial',
    kind: 'portrait',
    width: 1024,
    height: 1024,
    aspectRatio: '1:1',
    palette: 'crimsonAmber',
    motif: 'heir_martial',
    prompt:
      'Oil-and-ink cyberpunk Roman portrait of a young martial heir in crimson-gold praetorian breastplate with plumed officer helmet and glowing gladius, no text.',
  },
  {
    id: 'portrait_heir_scholar',
    kind: 'portrait',
    width: 1024,
    height: 1024,
    aspectRatio: '1:1',
    palette: 'tealGold',
    motif: 'heir_scholar',
    prompt:
      'Oil-and-ink cyberpunk Roman portrait of a young jurisprudence scholar heir in cyan-gold robes with holographic codex lens and laurel circlet, no text.',
  },
  {
    id: 'portrait_examinator',
    kind: 'portrait',
    width: 1024,
    height: 1024,
    aspectRatio: '1:1',
    palette: 'crimsonCyan',
    motif: 'examinator',
    prompt:
      'Oil-and-ink cyberpunk Roman portrait of Examinator-III, masked Praetorian vetting inquisitor in obsidian-gold faceplate with cyan optical slits and halberd, no text.',
  },
  {
    id: 'portrait_imperator_throne',
    kind: 'portrait',
    width: 1024,
    height: 1024,
    aspectRatio: '1:1',
    palette: 'imperialGold',
    motif: 'imperator_throne',
    prompt:
      'Oil-and-ink cyberpunk Roman portrait of Imperator Aurelian Prime on a public holographic gold throne while shadowy Markus Vellus stands behind the veil with ledger keys, no text.',
  },
  {
    id: 'portrait_sentinel',
    kind: 'portrait',
    width: 1024,
    height: 1024,
    aspectRatio: '1:1',
    palette: 'crimsonAmber',
    motif: 'sentinel',
    prompt:
      'Oil-and-ink cyberpunk Roman portrait of Sentinel-IV, imperial AI guardian construct in obsidian-crimson centurion armor with solar-amber visor, no text.',
  },
  {
    id: 'portrait_justiciar',
    kind: 'portrait',
    width: 1024,
    height: 1024,
    aspectRatio: '1:1',
    palette: 'tealGold',
    motif: 'justiciar',
    prompt:
      'Oil-and-ink cyberpunk Roman portrait of Justiciar-VII, imperial AI juridical construct with sculpted gold-emerald visage and glowing cyan scales halo, no text.',
  },
  {
    id: 'portrait_logician',
    kind: 'portrait',
    width: 1024,
    height: 1024,
    aspectRatio: '1:1',
    palette: 'sapphireCyan',
    motif: 'logician',
    prompt:
      'Oil-and-ink cyberpunk Roman portrait of Logician-XII, imperial AI strategist construct in silver-sapphire plate with cyan optic monocle and astrolabe halo, no text.',
  },
  {
    id: 'portrait_citizen_magistrate',
    kind: 'portrait',
    width: 1024,
    height: 1024,
    aspectRatio: '1:1',
    palette: 'tealGold',
    motif: 'citizen_magistrate',
    prompt:
      'Oil-and-ink cyberpunk Roman portrait of an Atlantis Imperium magistrate citizen in teal-and-gold senatorial toga holding a sealed scroll, no text.',
  },
  {
    id: 'portrait_citizen_agent',
    kind: 'portrait',
    width: 1024,
    height: 1024,
    aspectRatio: '1:1',
    palette: 'violetObsidian',
    motif: 'citizen_agent',
    prompt:
      'Oil-and-ink cyberpunk Roman portrait of a shadow chancery operative citizen in plum-obsidian hooded cloak with brass clasp and violet cipher glow, no text.',
  },
  {
    id: 'portrait_beast_lion',
    kind: 'portrait',
    width: 1024,
    height: 1024,
    aspectRatio: '1:1',
    palette: 'imperialGold',
    motif: 'beast_lion',
    prompt:
      'Oil-and-ink cyberpunk Roman portrait of an Atlantis Arena Lion with golden-amber mane, brushed-gold cybernetic barding collar and glowing amber eyes, no text.',
  },
  {
    id: 'portrait_beast_hound',
    kind: 'portrait',
    width: 1024,
    height: 1024,
    aspectRatio: '1:1',
    palette: 'amberTeal',
    motif: 'beast_hound',
    prompt:
      'Oil-and-ink cyberpunk Roman portrait of an imperial Household Molossian War Hound with chestnut coat, gilded bronze barding collar and glowing cyan eyes, no text.',
  },
  {
    id: 'portrait_beast_panther',
    kind: 'portrait',
    width: 1024,
    height: 1024,
    aspectRatio: '1:1',
    palette: 'violetObsidian',
    motif: 'beast_panther',
    prompt:
      'Oil-and-ink cyberpunk Roman portrait of a Shadow Panther war beast with obsidian fur, violet-silver barding harness and glowing amethyst eyes, no text.',
  },
  {
    id: 'portrait_beast_wolf',
    kind: 'portrait',
    width: 1024,
    height: 1024,
    aspectRatio: '1:1',
    palette: 'crimsonCyan',
    motif: 'beast_wolf',
    prompt:
      'Oil-and-ink cyberpunk Roman portrait of a Dire Wolf war beast with ash-grey mane, crimson-iron barding plates and glowing cyan eyes, no text.',
  },
  {
    id: 'portrait_enemy_gladiator',
    kind: 'portrait',
    width: 1024,
    height: 1024,
    aspectRatio: '1:1',
    palette: 'crimsonGold',
    motif: 'enemy_gladiator',
    prompt:
      'Oil-and-ink cyberpunk Roman portrait of an elite Arena Gladiator with crested bronze-steel visor helm, crimson cloak and glowing cyan trident, no text.',
  },
  {
    id: 'portrait_enemy_regulator',
    kind: 'portrait',
    width: 1024,
    height: 1024,
    aspectRatio: '1:1',
    palette: 'sapphireCyan',
    motif: 'enemy_regulator',
    prompt:
      'Oil-and-ink cyberpunk Roman portrait of a Europan Regulator Enforcer in gunmetal-cobalt riot helm with twin cyan-violet optic lenses, no text.',
  },
];

export const DIAGRAM_SPECS = [
  {
    id: 'diagram_shadow_rule',
    kind: 'diagram',
    width: 1344,
    height: 756,
    aspectRatio: '16:9',
    palette: 'violetGold',
    motif: 'diagram_shadow_rule',
    prompt:
      'High-craft editorial cyberpunk-Roman architectural schematic diagram of Markus Vellus Shadow Chancery (§2.10) governing above the Public Imperator Throne and BFT Collegium, obsidian gold and cyan.',
  },
  {
    id: 'diagram_progression_flow',
    kind: 'diagram',
    width: 1344,
    height: 756,
    aspectRatio: '16:9',
    palette: 'tealGold',
    motif: 'diagram_progression_flow',
    prompt:
      'High-craft editorial cyberpunk-Roman progression flow diagram showing 5 stages: Vetting, Citizen, Magistrate, Domus, Hegemon, with unlocked theater badges, obsidian gold and cyan.',
  },
  {
    id: 'diagram_combat_ap_3d',
    kind: 'diagram',
    width: 1344,
    height: 756,
    aspectRatio: '16:9',
    palette: 'crimsonCyan',
    motif: 'diagram_combat_ap_3d',
    prompt:
      'High-craft editorial cyberpunk-Roman tactical diagram of 3D Turn-Based AP Combat on a 6x5 elevated terrain grid with Oil Trenches, Aether Conduits, AP pips, and 4 Elemental Combos.',
  },
  {
    id: 'diagram_domus_dynasty',
    kind: 'diagram',
    width: 1344,
    height: 756,
    aspectRatio: '16:9',
    palette: 'imperialGold',
    motif: 'diagram_domus_dynasty',
    prompt:
      'High-craft editorial cyberpunk-Roman architectural diagram of Domus Imperii showing Sovereign, Spouse, Heirs, and War Beasts rendered with dual 2D portraits and shared-WebGL 3D CharacterStage3D.',
  },
];

export const ALL_ASSET_SPECS = [...CHARACTER_PORTRAIT_SPECS, ...DIAGRAM_SPECS];

const PALETTES = {
  crimsonGold: { bg0: '#0a0709', bg1: '#230b12', bg2: '#3d121c', primary: '#d4a44a', secondary: '#c8323e', glow: '#3ee8d2', ink: '#f2e4c9' },
  tealGold: { bg0: '#070b0d', bg1: '#0b2228', bg2: '#153942', primary: '#d4a44a', secondary: '#3ee8d2', glow: '#7ce0c9', ink: '#e8f3f1' },
  crimsonAmber: { bg0: '#0b0706', bg1: '#2a100c', bg2: '#461a12', primary: '#f2c45a', secondary: '#e8531e', glow: '#ff9442', ink: '#f8e6d0' },
  crimsonCyan: { bg0: '#09090d', bg1: '#1a0d16', bg2: '#2d1420', primary: '#d4a44a', secondary: '#b83232', glow: '#3ee8d2', ink: '#eee4e1' },
  imperialGold: { bg0: '#0b0806', bg1: '#21180b', bg2: '#3a2912', primary: '#f2c45a', secondary: '#b83232', glow: '#ff9442', ink: '#faecd2' },
  sapphireCyan: { bg0: '#070a11', bg1: '#0f1c33', bg2: '#182b4d', primary: '#8fa7ff', secondary: '#3ee8d2', glow: '#5be3d0', ink: '#e6eeff' },
  violetObsidian: { bg0: '#08060c', bg1: '#190d26', bg2: '#2a1540', primary: '#c792e8', secondary: '#d4a44a', glow: '#b778d6', ink: '#efe4fa' },
  amberTeal: { bg0: '#090807', bg1: '#211912', bg2: '#34261a', primary: '#d4a44a', secondary: '#8c6239', glow: '#3ee8d2', ink: '#f2eadc' },
  violetGold: { bg0: '#09070d', bg1: '#1b1126', bg2: '#291a38', primary: '#d4a44a', secondary: '#b778d6', glow: '#3ee8d2', ink: '#f4ecde' },
};

function isValidJpegFile(filePath) {
  try {
    const stat = fs.statSync(filePath);
    if (stat.size < 10_000) return false;
    const fd = fs.openSync(filePath, 'r');
    const head = Buffer.alloc(3);
    fs.readSync(fd, head, 0, 3, 0);
    fs.closeSync(fd);
    return head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
  } catch {
    return false;
  }
}

function hashSeed(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h || 1;
}

function makePrng(seedStr) {
  let s = hashSeed(seedStr);
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function buildPortraitSvg(spec) {
  const W = spec.width;
  const H = spec.height;
  const p = PALETTES[spec.palette] || PALETTES.crimsonGold;
  const r = makePrng(spec.id);

  // Circuit tracery & atmospheric particles
  let bgDetails = '';
  for (let i = 0; i < 16; i++) {
    const x1 = (r() * W).toFixed(1);
    const y1 = (r() * H * 0.85).toFixed(1);
    const dx = ((r() - 0.5) * 220).toFixed(1);
    const dy = ((r() - 0.5) * 140).toFixed(1);
    bgDetails += `<path d="M${x1} ${y1} h${dx} v${dy}" fill="none" stroke="${p.glow}" stroke-opacity="0.16" stroke-width="1.5"/>`;
    bgDetails += `<circle cx="${Number(x1) + Number(dx)}" cy="${Number(y1) + Number(dy)}" r="2.8" fill="${p.glow}" fill-opacity="0.35"/>`;
  }
  for (let i = 0; i < 95; i++) {
    const mx = (r() * W).toFixed(1);
    const my = (r() * H).toFixed(1);
    const mr = (0.8 + r() * 2.4).toFixed(2);
    bgDetails += `<circle cx="${mx}" cy="${my}" r="${mr}" fill="${p.primary}" fill-opacity="${(0.08 + r() * 0.35).toFixed(2)}"/>`;
  }

  // Classical fluted columns flanking the subject
  const pillars = `
    <g opacity="0.72">
      <rect x="64" y="90" width="96" height="844" fill="#0d0b0e" stroke="${p.primary}" stroke-opacity="0.35" stroke-width="2"/>
      <rect x="50" y="76" width="124" height="22" fill="#171216" stroke="${p.primary}" stroke-opacity="0.5"/>
      <rect x="864" y="90" width="96" height="844" fill="#0d0b0e" stroke="${p.primary}" stroke-opacity="0.35" stroke-width="2"/>
      <rect x="850" y="76" width="124" height="22" fill="#171216" stroke="${p.primary}" stroke-opacity="0.5"/>
      ${[82, 102, 122, 142].map((x) => `<line x1="${x}" y1="100" x2="${x}" y2="930" stroke="${p.primary}" stroke-opacity="0.14" stroke-width="2"/>`).join('')}
      ${[882, 902, 922, 942].map((x) => `<line x1="${x}" y1="100" x2="${x}" y2="930" stroke="${p.primary}" stroke-opacity="0.14" stroke-width="2"/>`).join('')}
    </g>
    <path d="M180 940 V390 A332 332 0 0 1 844 390 V940" fill="none" stroke="${p.primary}" stroke-opacity="0.32" stroke-width="3"/>
    <path d="M204 940 V400 A308 308 0 0 1 820 400 V940" fill="none" stroke="${p.glow}" stroke-opacity="0.18" stroke-width="1.5" stroke-dasharray="10 8"/>
  `;

  let subject = '';
  const m = spec.motif;
  if (m.startsWith('beast_')) {
    const isLion = m === 'beast_lion';
    const isHound = m === 'beast_hound';
    const isPanther = m === 'beast_panther';
    const isWolf = m === 'beast_wolf';

    const furMain = isLion ? '#b98338' : isHound ? '#6a4b35' : isPanther ? '#1a1924' : '#6c7584';
    const furDark = isLion ? '#754e1d' : isHound ? '#3c291c' : isPanther ? '#0c0b12' : '#3a414c';
    const furLight = isLion ? '#e3b260' : isHound ? '#946b4c' : isPanther ? '#37344a' : '#a1abb9';
    const barding = isPanther ? '#8b68f0' : isWolf ? '#9c362e' : '#d4a44a';
    const eyeCol = isLion ? '#ffaa38' : isPanther ? '#d496ff' : '#3ee8d2';

    // Mane / ruff
    let manePaths = '';
    if (isLion || isWolf) {
      const spikes = isLion ? 28 : 22;
      for (let i = 0; i < spikes; i++) {
        const ang = (i / spikes) * Math.PI * 2;
        const r1 = 230;
        const r2 = isLion ? 315 + (i % 2) * 28 : 285 + (i % 3) * 20;
        const x1 = 512 + Math.cos(ang - 0.14) * r1;
        const y1 = 445 + Math.sin(ang - 0.14) * r1;
        const xt = 512 + Math.cos(ang) * r2;
        const yt = 445 + Math.sin(ang) * r2;
        const x2 = 512 + Math.cos(ang + 0.14) * r1;
        const y2 = 445 + Math.sin(ang + 0.14) * r1;
        manePaths += `<polygon points="${x1.toFixed(1)},${y1.toFixed(1)} ${xt.toFixed(1)},${yt.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}" fill="${i % 2 === 0 ? furDark : furMain}" stroke="${p.primary}" stroke-opacity="0.28" stroke-width="1.5"/>`;
      }
    }

    // Ears
    const ears = isLion || isPanther
      ? `<ellipse cx="348" cy="270" rx="48" ry="44" fill="${furMain}" stroke="${furDark}" stroke-width="4"/>
         <ellipse cx="676" cy="270" rx="48" ry="44" fill="${furMain}" stroke="${furDark}" stroke-width="4"/>
         <ellipse cx="352" cy="274" rx="22" ry="20" fill="${furDark}"/>
         <ellipse cx="672" cy="274" rx="22" ry="20" fill="${furDark}"/>`
      : `<polygon points="325,315 268,140 420,235" fill="${furMain}" stroke="${p.primary}" stroke-opacity="0.4" stroke-width="3"/>
         <polygon points="699,315 756,140 604,235" fill="${furMain}" stroke="${p.primary}" stroke-opacity="0.4" stroke-width="3"/>
         <polygon points="335,295 292,175 400,242" fill="${furDark}"/>
         <polygon points="689,295 732,175 624,242" fill="${furDark}"/>`;

    // Cyber-barding shoulders & armored collar
    const bardingArmor = `
      <path d="M180 960 Q220 670 365 620 L659 620 Q804 670 844 960 Z" fill="url(#metalGrad)" stroke="${barding}" stroke-width="4"/>
      <path d="M270 670 Q512 760 754 670 L735 760 Q512 848 289 760 Z" fill="#171319" stroke="${barding}" stroke-width="4"/>
      <circle cx="512" cy="778" r="34" fill="${barding}" stroke="#120f12" stroke-width="4"/>
      <circle cx="512" cy="778" r="14" fill="${eyeCol}" filter="url(#glow)"/>
      <path d="M295 720 L385 750 M729 720 L639 750" stroke="${eyeCol}" stroke-opacity="0.7" stroke-width="3"/>
    `;

    // Cranium & snout
    const snoutW = isWolf || isHound ? 88 : 108;
    subject = `
      <g>
        ${bardingArmor}
        ${manePaths}
        ${ears}
        <path d="M320 430 Q315 245 512 232 Q709 245 704 430 Q690 610 512 652 Q334 610 320 430 Z" fill="${furMain}" stroke="${furDark}" stroke-width="5"/>
        <path d="M350 420 Q512 315 674 420 Q655 570 512 618 Q369 570 350 420 Z" fill="${furLight}" fill-opacity="0.24"/>
        <!-- Cybernetic temple plates -->
        <path d="M335 380 L392 405 L385 462 L342 455 Z" fill="#18161d" stroke="${barding}" stroke-width="2.5"/>
        <path d="M689 380 L632 405 L639 462 L682 455 Z" fill="#18161d" stroke="${barding}" stroke-width="2.5"/>
        <!-- Brow ridge & glowing eyes -->
        <path d="M374 395 L465 422 L442 442 L382 428 Z" fill="${furDark}"/>
        <path d="M650 395 L559 422 L582 442 L642 428 Z" fill="${furDark}"/>
        <ellipse cx="428" cy="426" rx="28" ry="15" fill="#09080c" stroke="${barding}" stroke-width="2"/>
        <ellipse cx="596" cy="426" rx="28" ry="15" fill="#09080c" stroke="${barding}" stroke-width="2"/>
        <circle cx="432" cy="426" r="10" fill="${eyeCol}" filter="url(#glow)"/>
        <circle cx="592" cy="426" r="10" fill="${eyeCol}" filter="url(#glow)"/>
        <!-- Snout & fangs -->
        <path d="M${512 - snoutW} 505 Q512 455 ${512 + snoutW} 505 L${512 + snoutW * 0.8} 605 Q512 648 ${512 - snoutW * 0.8} 605 Z" fill="${furLight}" fill-opacity="0.32" stroke="${furDark}" stroke-width="3"/>
        <polygon points="482,535 542,535 512,572" fill="#140f12" stroke="${barding}" stroke-width="1.5"/>
        <path d="M448 594 Q512 630 576 594" fill="none" stroke="#140f12" stroke-width="5"/>
        <polygon points="462,598 474,634 486,603" fill="#f3ead8"/>
        <polygon points="562,598 550,634 538,603" fill="#f3ead8"/>
        ${isHound ? `<circle cx="512" cy="295" r="18" fill="#18151d" stroke="${barding}" stroke-width="2.5"/><circle cx="512" cy="295" r="6" fill="${eyeCol}" filter="url(#glow)"/>` : ''}
      </g>
    `;
  } else {
    // Enemy Gladiator / Regulator armored bust
    const isGladiator = m === 'enemy_gladiator';
    const armorBase = isGladiator ? '#684e2e' : '#253142';
    const armorTrim = isGladiator ? '#d4a44a' : '#8fa7ff';
    const cloakCol = isGladiator ? '#8f1d24' : '#182233';
    const visorGlow = isGladiator ? '#3ee8d2' : '#7ce0ff';

    subject = `
      <g>
        <!-- Shoulders & cloak -->
        <path d="M160 960 Q220 620 512 605 Q804 620 864 960 Z" fill="${cloakCol}" stroke="${armorTrim}" stroke-width="3"/>
        <path d="M235 960 Q275 660 512 645 Q749 660 789 960 Z" fill="${armorBase}" stroke="${armorTrim}" stroke-width="4"/>
        <!-- Pauldrons -->
        <path d="M180 740 Q260 605 390 650 L360 770 Q240 800 180 740 Z" fill="${armorBase}" stroke="${armorTrim}" stroke-width="4"/>
        <path d="M844 740 Q764 605 634 650 L664 770 Q784 800 844 740 Z" fill="${armorBase}" stroke="${armorTrim}" stroke-width="4"/>
        <!-- Chest crest -->
        <polygon points="512,685 572,745 512,835 452,745" fill="#11131a" stroke="${armorTrim}" stroke-width="3"/>
        <circle cx="512" cy="745" r="16" fill="${visorGlow}" filter="url(#glow)"/>
        ${isGladiator ? `
          <!-- Trident silhouette behind right shoulder -->
          <line x1="785" y1="210" x2="735" y2="950" stroke="${armorTrim}" stroke-width="9"/>
          <path d="M745 220 L785 115 L825 220" fill="none" stroke="${visorGlow}" stroke-width="7" filter="url(#glow)"/>
          <line x1="785" y1="90" x2="785" y2="235" stroke="${visorGlow}" stroke-width="7" filter="url(#glow)"/>
          <!-- Plume crest -->
          <path d="M475 110 Q512 60 549 110 L565 245 L459 245 Z" fill="#a8202c" stroke="${armorTrim}" stroke-width="3"/>
        ` : `
          <!-- Regulator comms antennae -->
          <line x1="335" y1="185" x2="352" y2="330" stroke="${armorTrim}" stroke-width="6"/>
          <circle cx="335" cy="178" r="8" fill="${visorGlow}" filter="url(#glow)"/>
          <line x1="689" y1="185" x2="672" y2="330" stroke="${armorTrim}" stroke-width="6"/>
          <circle cx="689" cy="178" r="8" fill="${visorGlow}" filter="url(#glow)"/>
        `}
        <!-- Helmet -->
        <path d="M350 420 Q350 205 512 195 Q674 205 674 420 L645 575 Q512 645 379 575 Z" fill="${armorBase}" stroke="${armorTrim}" stroke-width="5"/>
        <path d="M392 385 L498 408 L488 452 L396 438 Z" fill="#090c12" stroke="${armorTrim}" stroke-width="2.5"/>
        <path d="M632 385 L526 408 L536 452 L628 438 Z" fill="#090c12" stroke="${armorTrim}" stroke-width="2.5"/>
        <ellipse cx="445" cy="422" rx="30" ry="11" fill="${visorGlow}" filter="url(#glow)"/>
        <ellipse cx="579" cy="422" rx="30" ry="11" fill="${visorGlow}" filter="url(#glow)"/>
        <!-- Faceplate grille -->
        <path d="M440 488 L584 488 L556 592 Q512 618 468 592 Z" fill="#12141c" stroke="${armorTrim}" stroke-width="3"/>
        ${[476, 494, 512, 530, 548].map((x) => `<line x1="${x}" y1="504" x2="${x}" y2="578" stroke="${armorTrim}" stroke-opacity="0.55" stroke-width="2.5"/>`).join('')}
      </g>
    `;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
    <defs>
      <radialGradient id="bgRad" cx="0.5" cy="0.42" r="0.65">
        <stop offset="0%" stop-color="${p.bg2}"/>
        <stop offset="55%" stop-color="${p.bg1}"/>
        <stop offset="100%" stop-color="${p.bg0}"/>
      </radialGradient>
      <radialGradient id="spot" cx="0.5" cy="0.44" r="0.44">
        <stop offset="0%" stop-color="${p.glow}" stop-opacity="0.24"/>
        <stop offset="65%" stop-color="${p.primary}" stop-opacity="0.08"/>
        <stop offset="100%" stop-color="#000" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="metalGrad" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#2a242c"/>
        <stop offset="50%" stop-color="#17141a"/>
        <stop offset="100%" stop-color="#0e0c10"/>
      </linearGradient>
      <radialGradient id="vig" cx="0.5" cy="0.46" r="0.72">
        <stop offset="45%" stop-color="#000" stop-opacity="0"/>
        <stop offset="100%" stop-color="#000" stop-opacity="0.82"/>
      </radialGradient>
      <filter id="glow" x="-40%" y="-40%" width="180%" height="180%">
        <feGaussianBlur stdDeviation="8" result="b"/>
        <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
      </filter>
    </defs>
    <rect width="${W}" height="${H}" fill="url(#bgRad)"/>
    <rect width="${W}" height="${H}" fill="url(#spot)"/>
    ${bgDetails}
    ${pillars}
    ${subject}
    <rect width="${W}" height="${H}" fill="url(#vig)"/>
    <rect x="22" y="22" width="${W - 44}" height="${H - 44}" rx="8" fill="none" stroke="${p.primary}" stroke-opacity="0.48" stroke-width="2.5"/>
    <path d="M22 86 V22 H86 M${W - 22} 86 V22 H${W - 86} M22 ${H - 86} V${H - 22} H86 M${W - 22} ${H - 86} V${H - 22} H${W - 86}" fill="none" stroke="${p.primary}" stroke-width="5"/>
  </svg>`;
}

function cardBox(x, y, w, h, title, subtitle, lines, accent, borderCol = '#d4a44a') {
  const lineMarkup = lines
    .map(
      (ln, idx) =>
        `<text x="${x + 16}" y="${y + 74 + idx * 22}" font-family="ui-monospace, Menlo, monospace" font-size="${w < 260 ? 11.5 : w < 420 ? 12.2 : 13.5}" fill="#d8d0c4">${escapeXml(ln)}</text>`,
    )
    .join('');
  return `
    <g>
      <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="#100d14" fill-opacity="0.9" stroke="${borderCol}" stroke-opacity="0.78" stroke-width="2"/>
      <rect x="${x}" y="${y}" width="${w}" height="46" rx="10" fill="${accent}" fill-opacity="0.22"/>
      <line x1="${x}" y1="${y + 46}" x2="${x + w}" y2="${y + 46}" stroke="${borderCol}" stroke-opacity="0.45" stroke-width="1.2"/>
      <text x="${x + 16}" y="${y + 24}" font-family="Georgia, serif" font-size="${w < 260 ? 14 : 15.5}" font-weight="bold" letter-spacing="1.2" fill="${borderCol}">${escapeXml(title)}</text>
      <text x="${x + 16}" y="${y + 40}" font-family="ui-monospace, Menlo, monospace" font-size="${w < 260 ? 10.5 : 11.5}" fill="#9fd9cf">${escapeXml(subtitle)}</text>
      ${lineMarkup}
    </g>
  `;
}

function escapeXml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function buildDiagramSvg(spec) {
  const W = spec.width;
  const H = spec.height;
  const p = PALETTES[spec.palette] || PALETTES.imperialGold;
  const r = makePrng(spec.id);

  let gridLines = '';
  for (let gx = 48; gx < W; gx += 48) {
    gridLines += `<line x1="${gx}" y1="0" x2="${gx}" y2="${H}" stroke="${p.glow}" stroke-opacity="0.06" stroke-width="1"/>`;
  }
  for (let gy = 48; gy < H; gy += 48) {
    gridLines += `<line x1="0" y1="${gy}" x2="${W}" y2="${gy}" stroke="${p.glow}" stroke-opacity="0.06" stroke-width="1"/>`;
  }
  for (let i = 0; i < 60; i++) {
    gridLines += `<circle cx="${(r() * W).toFixed(1)}" cy="${(r() * H).toFixed(1)}" r="${(0.8 + r() * 1.5).toFixed(2)}" fill="${p.primary}" fill-opacity="0.24"/>`;
  }

  let headerTitle = '';
  let headerSub = '';
  let content = '';

  if (spec.motif === 'diagram_shadow_rule') {
    headerTitle = 'CONCILIUM UMBRAE (§2.10) — SHADOW GOVERNANCE ARCHITECTURE';
    headerSub = 'Markus Vellus retains the Shadow Chancery, Master Ledger & Keys behind the Public Throne';
    content = `
      <defs>
        <marker id="arrGold" markerWidth="10" markerHeight="10" refX="8" refY="3" orient="auto"><path d="M0,0 L8,3 L0,6 Z" fill="#d4a44a"/></marker>
        <marker id="arrCyan" markerWidth="10" markerHeight="10" refX="8" refY="3" orient="auto"><path d="M0,0 L8,3 L0,6 Z" fill="#3ee8d2"/></marker>
      </defs>
      <!-- Connecting lines -->
      <path d="M672 248 L672 308" stroke="#d4a44a" stroke-width="2.5" marker-end="url(#arrGold)"/>
      <path d="M470 212 L290 296" stroke="#b778d6" stroke-width="2.5" stroke-dasharray="6 5" marker-end="url(#arrCyan)"/>
      <path d="M874 212 L1054 296" stroke="#3ee8d2" stroke-width="2.5" stroke-dasharray="6 5" marker-end="url(#arrCyan)"/>
      <path d="M290 460 L540 538" stroke="#b778d6" stroke-width="2" marker-end="url(#arrGold)"/>
      <path d="M1054 460 L804 538" stroke="#3ee8d2" stroke-width="2" marker-end="url(#arrGold)"/>
      <path d="M672 478 L672 526" stroke="#d4a44a" stroke-width="2.5" marker-end="url(#arrGold)"/>
      ${cardBox(432, 108, 480, 140, 'MARKUS VELLUS — MAGISTER UMBRAE', 'SHADOW CHANCERY (§2.10) • PERMANENT ARCHITECT', [
        '• Holds the Master Ledger & Iron Keys behind the veil',
        '• Never deposed; installs & steers Divus / Imperator mantle',
        '• Evaluates competence before direct Takeover (§2.10)',
      ], '#b778d6', '#d4a44a')}
      ${cardBox(72, 302, 380, 158, 'MANUS VELIUM & PROVISIONAL AI', 'COVERT CHANCERY CONSTRUCTS', [
        '• Sentinel-IV / Justiciar-VII / Logician-XII',
        '• Sleeper Cells, Zersetzung & Shadow Audits',
        '• Terminated on Markus Takeover Tier 2',
      ], '#8b68f0', '#b778d6')}
      ${cardBox(492, 314, 360, 162, 'PUBLIC SOVEREIGN THRONE', 'IMPERATOR AURELIAN / DIVUS MANTLE', [
        '• Visible Sovereign Crown & Altar Presence',
        '• Executes decrees within Markus Ledger',
        '• §10.1 Lex Ultima dissolves Foreign Senates',
      ], '#b83232', '#d4a44a')}
      ${cardBox(892, 302, 380, 158, 'BFT COLLEGIUM (3f+1 QUORUM)', 'WITNESS CHAIN & SWARM CONSENSUS', [
        '• Tolerates f Byzantine equivocating councillors',
        '• Ratifies Offices, Laws & Swarm Operations',
        '• Anchored to Markus Vellus Witness Ledger',
      ], '#3ee8d2', '#3ee8d2')}
      ${cardBox(362, 534, 620, 148, 'IMPERIUM POLITY • AMS 40 / 30 / 20 / 10 TREASURY SPLIT', 'CITIZENS • PROVINCES • LEGIONS • FOUNDRIES', [
        '• 40% Sovereign Treasury | 30% Military & Legions | 20% Infrastructure | 10% Reserve',
        '• Shadow Chancery covertly re-weights real levers while public ledgers stay orderly',
      ], '#d4a44a', '#d4a44a')}
    `;
  } else if (spec.motif === 'diagram_progression_flow') {
    headerTitle = 'LEX ATLANTIS — 5-STAGE GUIDED CAMPAIGN FLOW';
    headerSub = 'Contextual UI Gating: Only stage-unlocked theaters, sub-tabs & verified actions appear';
    const stages = [
      {
        title: 'I. VETTING',
        sub: 'Civis Aspirans',
        col: '#b83232',
        lines: ['• 4 Trial of Spirit Qs', '• Regula Octava 3D Duel', '• Locked: War/Domus'],
      },
      {
        title: 'II. CITIZEN',
        sub: 'Civis (20% Dom)',
        col: '#3ee8d2',
        lines: ['• Polity, Skills, Armory', '• Alley Brawl 3D Combat', '• Claim Vetting Office'],
      },
      {
        title: 'III. MAGISTRATE',
        sub: 'Office / 26% Dom',
        col: '#d4a44a',
        lines: ['• + War Table & Council', '• + 3D Gladiator Arena', '• Power, Trade & Laws'],
      },
      {
        title: 'IV. DOMUS',
        sub: 'Marriage / Rank ≥ 3',
        col: '#e09f3e',
        lines: ['• + Domus (2D+3D Stage)', '• Spouse, Heirs, Beasts', '• Ludi Cursus Racing'],
      },
      {
        title: 'V. HEGEMON',
        sub: 'Rank ≥ 4 / 45% Dom',
        col: '#b778d6',
        lines: ['• + Swarms & Culturae', '• Wunderwaffen & Faith', '• Divus under Markus'],
      },
    ];
    content = stages
      .map((st, idx) => {
        const x = 44 + idx * 256;
        const y = 175 + (idx % 2 === 1 ? 36 : 0);
        const arrow =
          idx < stages.length - 1
            ? `<path d="M${x + 236} ${y + 165} L${x + 262} ${175 + ((idx + 1) % 2 === 1 ? 36 : 0) + 165}" stroke="#d4a44a" stroke-width="3.5" stroke-linecap="round"/>`
            : '';
        return (
          arrow +
          cardBox(x, y, 232, 330, st.title, st.sub, st.lines, st.col, st.col)
        );
      })
      .join('') +
      cardBox(44, 568, 1256, 114, 'CONTEXTUAL GATE INVARIANTS (UI + SAVE HARDENING)', 'ZERO STALE CLUTTER • ZERO BYPASS', [
        '• Un-unlocked tabs, buttons & dead-end actions are omitted from DOM (never grayed-out walls)',
        '• saveSystem.ts recomputes progressionStage on load & clamps active theater; engine rejects gated calls',
      ], '#3ee8d2', '#3ee8d2');
  } else if (spec.motif === 'diagram_combat_ap_3d') {
    headerTitle = 'BELLUM TACTICUM — 3D TURN-BASED AP COMBAT (6×5 ARENA)';
    headerSub = 'Single Canonical Combat Mode: Vetting Duel • Alley Brawl • Gladiator Games • Siege • Assassination';
    // Draw 6x5 isometric/tilted tactical grid on left
    let gridCells = '';
    const tileTypes = [
      ['stone', 'ruins', 'high_ground', 'stone', 'oil_trench', 'stone'],
      ['stone', 'oil_trench', 'stone', 'aether_conduit', 'stone', 'ruins'],
      ['barricade', 'stone', 'high_ground', 'stone', 'stone', 'barricade'],
      ['stone', 'aether_conduit', 'stone', 'oil_trench', 'ruins', 'stone'],
      ['stone', 'stone', 'ruins', 'stone', 'high_ground', 'stone'],
    ];
    const tileCol = {
      stone: '#23202a',
      high_ground: '#5b441f',
      ruins: '#35313d',
      oil_trench: '#5c2116',
      aether_conduit: '#14494c',
      barricade: '#121016',
    };
    const tileLbl = {
      stone: '',
      high_ground: 'HIGH',
      ruins: 'COVER',
      oil_trench: 'OIL',
      aether_conduit: 'AETHER',
      barricade: 'WALL',
    };
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 6; col++) {
        const t = tileTypes[row][col];
        const tx = 66 + col * 108;
        const ty = 136 + row * 94;
        const stroke = t === 'aether_conduit' ? '#3ee8d2' : t === 'oil_trench' ? '#e8531e' : t === 'high_ground' ? '#f2c45a' : '#585266';
        gridCells += `
          <rect x="${tx}" y="${ty}" width="98" height="82" rx="6" fill="${tileCol[t]}" stroke="${stroke}" stroke-width="${t === 'stone' ? 1.2 : 2.4}"/>
          ${tileLbl[t] ? `<text x="${tx + 49}" y="${ty + 74}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" fill="${stroke}">${tileLbl[t]}</text>` : ''}
        `;
      }
    }
    // Player & Beast & Enemy tokens positioned cleanly in stone/uncluttered cells
    gridCells += `
      <circle cx="115" cy="360" r="22" fill="#d4a44a" stroke="#fff" stroke-width="2.5"/>
      <text x="115" y="365" text-anchor="middle" font-family="Georgia" font-size="12" font-weight="bold" fill="#0b0806">HERO</text>
      <circle cx="223" cy="450" r="20" fill="#3ee8d2" stroke="#fff" stroke-width="2"/>
      <text x="223" y="455" text-anchor="middle" font-family="Georgia" font-size="11" font-weight="bold" fill="#061210">BEAST</text>
      <circle cx="439" cy="172" r="22" fill="#b83232" stroke="#f5b8b8" stroke-width="2.5"/>
      <text x="439" y="177" text-anchor="middle" font-family="Georgia" font-size="11.5" font-weight="bold" fill="#fff">ENEMY</text>
      <circle cx="547" cy="266" r="20" fill="#8b3232" stroke="#f5b8b8" stroke-width="2"/>
      <text x="547" y="271" text-anchor="middle" font-family="Georgia" font-size="11" font-weight="bold" fill="#fff">FOE</text>
      <path d="M136 348 Q285 235 416 178" fill="none" stroke="#ff9442" stroke-width="3" stroke-dasharray="7 5"/>
    `;
    content = `
      ${gridCells}
      ${cardBox(746, 128, 540, 165, 'ACTION POINTS (AP) & TACTICAL TURN LOOP', 'ZERO AUTO-RESOLVE • ZERO 2D FALLBACK', [
        '• Move (1 AP): Click highlighted reachable 3D tile',
        '• Cast Ability (1–3 AP): Hotkeys 1–4 or Target Click',
        '• Companion Guidance & Swarm Overwatch support skills',
        '• End Turn [Space]: Staggered AI intent execution',
      ], '#3ee8d2', '#3ee8d2')}
      ${cardBox(746, 314, 540, 178, 'ELEMENTAL PRIMES & 4 DETONATION COMBOS', 'TERRAIN + SKILL SYNERGY', [
        '• PYRO + Oiled       → OVERLOAD (+AoE Blast)',
        '• CRYO + Pyro/Oiled  → THERMAL SHATTER (Armor Break)',
        '• VOLT + Frosted     → SUPERCONDUCT (Chain Arc)',
        '• VOID + Charged     → LEX ANNIHILATION (True Dmg)',
      ], '#e8531e', '#d4a44a')}
      ${cardBox(746, 512, 540, 152, 'TERRAIN ADVANTAGES & MISSION TYPES', 'ALL 5 ENCOUNTERS IN COMBATARENA3D', [
        '• High Ground: +15% Dmg & +1 Range | Ruins: Cover -20%',
        '• Oil Trench / Aether Conduit: Auto-applies Elemental Prime',
        '• Modes: Vetting Duel, Brawl, Gladiator, Siege, Assassination',
      ], '#d4a44a', '#d4a44a')}
    `;
  } else {
    headerTitle = 'DOMUS IMPERII — CHARACTERS, DYNASTY & 2D+3D STAGE';
    headerSub = 'Every Sovereign, Spouse, Heir, Councillor, Citizen & Beast renders BOTH 2D Artwork & Live 3D Rig';
    content = `
      ${cardBox(58, 124, 385, 250, '1. SHARED WEBGL BLIT PIPELINE', 'CHARACTERSTAGE3D + SNAPSHOT RENDERER', [
        '• 1 singleton offscreen THREE.WebGLRenderer',
        '• preserveDrawingBuffer: true + alpha: true',
        '• Single shared Scene + 3-point studio lights',
        '• Synchronous Frame-0 paint on mount',
        '• IntersectionObserver + Software GL throttle',
        '• Zero WebGL context exhaustion across N cards',
      ], '#3ee8d2', '#3ee8d2')}
      ${cardBox(478, 124, 385, 250, '2. SPOUSE & DYNASTY HEIRS', 'GENDER, MOOD, FOCUS & MÄDCHEN RIGS', [
        '• Spouse: Female diadem vs Male toga',
        '• Mood cues: Gold vs Vengeful crimson',
        '• Heir Focus: Martial sword, Scholar scroll,',
        '  Intrigue void staff, Commerce gold trim',
        '• Atlantis Mädchen: Crimson sash & halberd',
        '• Paired 2D portrait + live 3D on every card',
      ], '#d4a44a', '#d4a44a')}
      ${cardBox(898, 124, 388, 250, '3. MENAGERIE & WAR BEASTS', 'ARENA LION, HOUND, PANTHER & WOLF', [
        '• 4 quadruped rigs + mutation emissives/horns',
        '• Dedicated 2D portraits per species',
        '• Fight alongside player in 3D AP Combat',
        '• Compete in non-combat Ludi Cursus races',
        '• Zero instant auto-resolve beast bouts',
      ], '#ff9442', '#ff9442')}
      ${cardBox(58, 410, 1228, 266, '4. FULL 2D + 3D ROSTER COVERAGE ACROSS EVERY THEATER', 'DETERMINISTIC PORTRAIT RESOLVER + HUMANOID/BEAST RIG FACTORY', [
        '• Protagonist & Markus Vellus: Customizer, Polity Header, Companion Drawer, Council, 3D Imperium, CombatArena3D',
        '• Examinator-III & Imperator Aurelian Prime: Trial of Spirit, Audience Chamber & Imperator Disposition Panel',
        '• AI Companions (Sentinel-IV, Justiciar-VII, Logician-XII): Distinct 2D plates + dedicated 3D rigs',
        '• Citizens, Vetting Candidates, Slaves, Prisoners, Asylum Inmates, Operatives & Foreign/Rival Leaders: Role-matched 2D + 3D',
      ], '#b778d6', '#d4a44a')}
    `;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
    <defs>
      <linearGradient id="dBg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${p.bg0}"/>
        <stop offset="50%" stop-color="${p.bg1}"/>
        <stop offset="100%" stop-color="${p.bg0}"/>
      </linearGradient>
    </defs>
    <rect width="${W}" height="${H}" fill="url(#dBg)"/>
    ${gridLines}
    <rect x="20" y="20" width="${W - 40}" height="${H - 40}" rx="12" fill="none" stroke="${p.primary}" stroke-opacity="0.52" stroke-width="2.5"/>
    <rect x="34" y="34" width="${W - 68}" height="68" rx="8" fill="#120e16" fill-opacity="0.92" stroke="${p.primary}" stroke-opacity="0.5"/>
    <text x="56" y="64" font-family="Georgia, serif" font-size="22" font-weight="bold" letter-spacing="2" fill="${p.primary}">${escapeXml(headerTitle)}</text>
    <text x="56" y="88" font-family="ui-monospace, Menlo, monospace" font-size="13" fill="#b8cfc9">${escapeXml(headerSub)}</text>
    ${content}
  </svg>`;
}

async function tryGeminiImageApi(spec) {
  const apiKey = process.env.GEMINI_API_KEY || process.env.L_GEMINI_API_KEY;
  if (!apiKey || TIER2_ONLY) return null;

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: spec.prompt }] }],
          generationConfig: {
            responseModalities: ['IMAGE'],
            imageConfig: { aspectRatio: spec.aspectRatio },
          },
        }),
      },
    );
    if (!res.ok) return null;
    const data = await res.json();
    const part = data?.candidates?.[0]?.content?.parts?.find((pt) => pt.inlineData?.data);
    if (!part) return null;
    const raw = Buffer.from(part.inlineData.data, 'base64');
    if (raw.length < 10_000) return null;
    return { buffer: raw, mimeType: part.inlineData.mimeType || 'image/png' };
  } catch {
    return null;
  }
}

async function transcodeToJpegViaChrome(cdp, rawBuffer, mimeType, width, height) {
  const dataUrl = `data:${mimeType};base64,${rawBuffer.toString('base64')}`;
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await cdp.evaluate(
    async ({ src, w, h }) => {
      document.documentElement.style.margin = '0';
      document.body.style.margin = '0';
      document.body.style.background = '#09070a';
      document.body.innerHTML = '';
      const img = document.createElement('img');
      img.style.width = `${w}px`;
      img.style.height = `${h}px`;
      img.style.objectFit = 'cover';
      img.style.display = 'block';
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
        img.src = src;
      });
      document.body.appendChild(img);
    },
    { src: dataUrl, w: width, h: height },
  );
  const shot = await cdp.send('Page.captureScreenshot', {
    format: 'jpeg',
    quality: 92,
  });
  return Buffer.from(shot.data, 'base64');
}

async function renderSvgToJpegViaChrome(cdp, svgMarkup, width, height) {
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await cdp.evaluate(
    async ({ svg, w, h }) => {
      document.documentElement.style.margin = '0';
      document.body.style.margin = '0';
      document.body.style.overflow = 'hidden';
      document.body.style.background = '#08060a';
      document.body.style.width = `${w}px`;
      document.body.style.height = `${h}px`;
      document.body.innerHTML = svg;
      await document.fonts.ready;
    },
    { svg: svgMarkup, w: width, h: height },
  );
  const shot = await cdp.send('Page.captureScreenshot', {
    format: 'jpeg',
    quality: 92,
  });
  return Buffer.from(shot.data, 'base64');
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const targets = ALL_ASSET_SPECS.filter((spec) => {
    if (ONLY_IDS && !ONLY_IDS.has(spec.id)) return false;
    const outPath = path.join(OUT_DIR, `${spec.id}.jpg`);
    if (!FORCE && isValidJpegFile(outPath)) return false;
    return true;
  });

  if (targets.length === 0) {
    console.log('All 23 target .jpg plates already present and valid.');
    return;
  }

  let cdp = null;
  const ensureCdp = async () => {
    if (cdp) return cdp;
    if (!fs.existsSync(DEFAULT_CHROME_BIN)) {
      throw new Error(`Chrome binary not found at ${DEFAULT_CHROME_BIN}`);
    }
    cdp = await CdpClient.launch({
      headless: true,
      swiftshader: false,
      windowWidth: 1344,
      windowHeight: 756,
    });
    await cdp.send('Page.enable');
    await cdp.navigate('about:blank');
    return cdp;
  };

  try {
    for (const spec of targets) {
      const outPath = path.join(OUT_DIR, `${spec.id}.jpg`);
      let jpegBuf = null;
      let tier = 'tier2-chrome';

      const geminiRes = await tryGeminiImageApi(spec);
      if (geminiRes) {
        const isJpg =
          geminiRes.buffer[0] === 0xff &&
          geminiRes.buffer[1] === 0xd8 &&
          geminiRes.buffer[2] === 0xff;
        if (isJpg) {
          jpegBuf = geminiRes.buffer;
        } else {
          const client = await ensureCdp();
          jpegBuf = await transcodeToJpegViaChrome(
            client,
            geminiRes.buffer,
            geminiRes.mimeType,
            spec.width,
            spec.height,
          );
        }
        tier = 'tier1-gemini';
      }

      if (!jpegBuf) {
        const client = await ensureCdp();
        const svg =
          spec.kind === 'diagram'
            ? buildDiagramSvg(spec)
            : buildPortraitSvg(spec);
        jpegBuf = await renderSvgToJpegViaChrome(client, svg, spec.width, spec.height);
        tier = 'tier2-chrome';
      }

      if (
        !jpegBuf ||
        jpegBuf.length < 10_000 ||
        jpegBuf[0] !== 0xff ||
        jpegBuf[1] !== 0xd8 ||
        jpegBuf[2] !== 0xff
      ) {
        throw new Error(`Generated invalid JPEG for ${spec.id}`);
      }

      fs.writeFileSync(outPath, jpegBuf);
      console.log(`[${tier}] wrote ${spec.id}.jpg (${jpegBuf.length} bytes)`);
    }
  } finally {
    if (cdp) await cdp.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
