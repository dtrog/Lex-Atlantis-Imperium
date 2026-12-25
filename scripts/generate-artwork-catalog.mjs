#!/usr/bin/env node
/**
 * Generates src/game/artworkCatalog.ts from the canonical plate archive
 * (doctrine/artwork-gallery.md) and the ASSET_PATHS registry (src/game/data.ts).
 *
 * Every plate in doctrine/artwork-gallery.md is parsed into a typed entry so the
 * in-game Atlas, Codex and screen banners can address the same catalogue the
 * documentation describes. Run: node scripts/generate-artwork-catalog.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DOC = path.join(REPO_ROOT, 'docs', 'dev', 'artwork-gallery.md');
const DATA = path.join(REPO_ROOT, 'src', 'game', 'data.ts');
const OUT = path.join(REPO_ROOT, 'src', 'game', 'artworkCatalog.ts');

const SECTION_CATEGORY = [
  [/prolegomena|fiscus|civic mastery/i, 'civic'],
  [/amphitheatrum|beast|ludi cursus/i, 'arena'],
  [/servitude|elevatio|bellum totale/i, 'servitude'],
  [/concilium umbrae|zersetzung|propaganda/i, 'shadow'],
  [/eugenics|legio|faith/i, 'eugenics'],
  [/swarms|language forge|acoustics/i, 'acoustics'],
  [/professions of blood|marble|vice vaults/i, 'professions'],
  [/foundational dioramas|sovereign portraits|frontier plates/i, 'sovereign'],
  [/character roster|system architecture diagrams/i, 'roster'],
];

const CATEGORIES = [
  { id: 'civic', label: 'Fiscus & Civic Mastery', blurb: 'Treasury, clemency, the doctrinal Schola and the vice district.' },
  { id: 'arena', label: 'Amphitheatrum & Beasts', blurb: 'The Arena, the menagerie, venatio and the Ludi Cursus.' },
  { id: 'servitude', label: 'Servitude, Elevatio & War', blurb: 'The pens, manumission, total war and the broken charter.' },
  { id: 'shadow', label: 'Shadow Rule & Propaganda', blurb: 'The Zersetzung, Vox Atlantis, the Panopticon and the operative cadre.' },
  { id: 'eugenics', label: 'Eugenics, Legio & Faith', blurb: 'Magister Generis, the gene-vats, the superorganic Legio and Imperator Deus.' },
  { id: 'acoustics', label: 'Swarms, Language & Acoustics', blurb: 'The BFT Collegium, the Lingua Atlantea forge and the Basilica organ.' },
  { id: 'professions', label: 'Professions of Blood & Vice', blurb: 'Gladiators, the Atlantis Mädchen, the vice vaults and the Libitinarius.' },
  { id: 'sovereign', label: 'Imperial Dioramas & Sovereignty', blurb: 'Neo-Roma, the throne, the frontier and the sovereign portraits.' },
  { id: 'roster', label: 'Roster Portraits & Diagrams', blurb: 'Consorts, heirs, AI constructs, beasts and the system diagrams.' },
];

const doc = fs.readFileSync(DOC, 'utf8').replace(/\r\n/g, '\n').split('\n');
const dataSrc = fs.readFileSync(DATA, 'utf8');

// filename -> ASSET_PATHS key
const keyByFile = new Map();
for (const m of dataSrc.matchAll(/([A-Za-z0-9_]+):\s*'\/src\/assets\/images\/([^']+)'/g)) {
  keyByFile.set(m[2], m[1]);
}

const plates = [];
let category = null;
let pending = null;

for (const raw of doc) {
  const line = raw.trim();
  const section = line.match(/^##\s+(.+)$/);
  if (section) {
    category = null;
    for (const [re, id] of SECTION_CATEGORY) {
      if (re.test(section[1])) { category = id; break; }
    }
    continue;
  }
  const img = line.match(/^!\[[^\]]*\]\(\.\.\/src\/assets\/images\/([^)]+)\)$/);
  if (img) { pending = img[1]; continue; }
  if (!pending) continue;
  const cap = line.match(/^\*Plate ([^—]+?)\s*—\s*\*\*(.+?)\*\*\s*\((?:\x60([^\x60]+)\x60)?[^)]*\):\s*(.*?)\*$/);
  if (!cap) continue;
  const plateNumber = cap[1].trim();
  const fileName = cap[3] || pending;
  const thumbFile = path.join(REPO_ROOT, 'src', 'assets', 'images', 'thumbs', fileName);
  if (!fs.existsSync(thumbFile)) {
    throw new Error(
      'Missing gallery thumbnail for ' + fileName + ' — run scripts/generate-artwork-thumbnails.sh first.',
    );
  }
  const key = keyByFile.get(fileName);
  if (!key) throw new Error('No ASSET_PATHS key for ' + fileName);
  if (!category) throw new Error('No category for ' + fileName);
  const rawCaption = cap[4].replace(/\*+/g, '').replace(/\s+/g, ' ').trim();
  const clauseMatch = rawCaption.match(/\(§[^)]*\)/);
  const clause = clauseMatch
    ? clauseMatch[0].slice(1, -1).replace(/§§/g, '§').trim()
    : '';
  const caption = rawCaption
    .replace(/\(§[^)]*\)\s*/g, '')
    .replace(/\s*\(§[^)]*\)/g, '')
    .replace(/\s+([.,;:])/g, '$1')
    .replace(/\s{2,}/g, ' ')
    .trim();
  plates.push({ key, file: fileName, category, plate: plateNumber, title: cap[2].trim(), clause, caption });
  pending = null;
}

const seen = new Set();
for (const p of plates) {
  if (seen.has(p.key)) throw new Error('Duplicate plate key ' + p.key);
  seen.add(p.key);
}
const missing = [...keyByFile.entries()].filter(([file]) => !plates.some((p) => p.file === file));
if (missing.length) throw new Error('Uncatalogued plates: ' + missing.map(([f]) => f).join(', '));

const esc = (s) => s.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
const body = plates.map((p) => `  {
    id: '${p.key}',
    key: '${p.key}',
    image: ASSET_PATHS.${p.key},
    thumb: '/src/assets/images/thumbs/${p.file}',
    category: '${p.category}',
    plate: '${p.plate}',
    title: '${esc(p.title)}',
    clause: '${esc(p.clause)}',
    caption: '${esc(p.caption)}',
  },`).join('\n');

const out = `/**
 * Canonical Imperial Plate Archive — every artwork plate in \x60src/assets/images\x60,
 * generated from \x60doctrine/artwork-gallery.md\x60 by \x60scripts/generate-artwork-catalog.mjs\x60.
 *
 * Pure data (no React): the in-game Illustrated Atlas, Codex and per-screen art
 * banners all address this single catalogue so the game artwork matches the
 * documented archive exactly. Regenerate after adding plates or editing the doc.
 */
import { ASSET_PATHS } from './data';

export type ArtworkCategoryId =
  | 'civic'
  | 'arena'
  | 'servitude'
  | 'shadow'
  | 'eugenics'
  | 'acoustics'
  | 'professions'
  | 'sovereign'
  | 'roster';

export interface ArtworkCategory {
  id: ArtworkCategoryId;
  label: string;
  blurb: string;
}

export interface ArtworkPlate {
  /** Stable id (matches the \x60ASSET_PATHS\x60 key). */
  id: string;
  /** \x60ASSET_PATHS\x60 registry key. */
  key: keyof typeof ASSET_PATHS;
  /** Resolved web path for the full-resolution plate (lightbox). */
  image: string;
  /** Resolved web path for the lightweight gallery thumbnail (grid tiles). */
  thumb: string;
  category: ArtworkCategoryId;
  /** Archival plate number (Roman numeral) as catalogued in the artwork gallery. */
  plate: string;
  title: string;
  clause: string;
  caption: string;
}

export const ARTWORK_CATEGORIES: readonly ArtworkCategory[] = [
${CATEGORIES.map((c) => `  { id: '${c.id}', label: '${esc(c.label)}', blurb: '${esc(c.blurb)}' },`).join('\n')}
] as const;

export const ARTWORK_PLATES: readonly ArtworkPlate[] = [
${body}
] as const;

export const ARTWORK_BY_KEY: Readonly<Record<string, ArtworkPlate>> = Object.fromEntries(
  ARTWORK_PLATES.map((plate) => [plate.key, plate]),
);

export function getArtworkPlates(category?: ArtworkCategoryId | 'all'): readonly ArtworkPlate[] {
  if (!category || category === 'all') return ARTWORK_PLATES;
  return ARTWORK_PLATES.filter((plate) => plate.category === category);
}

export function getArtworkPlate(key: string): ArtworkPlate {
  const plate = ARTWORK_BY_KEY[key];
  if (!plate) throw new Error(\x60Unknown artwork plate: \x60 + key);
  return plate;
}
`;

fs.writeFileSync(OUT, out);
console.log('Wrote ' + path.relative(REPO_ROOT, OUT) + ' with ' + plates.length + ' plates in ' + CATEGORIES.length + ' categories.');
