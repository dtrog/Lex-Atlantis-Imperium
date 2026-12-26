// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  assertJungenColour,
  findBannedJungenColours,
  isJungenBannedColour,
  JUNGEN_BANNED_COLOURS,
  JUNGEN_CORE_TOKENS,
  JUNGEN_DARKNESS_GRADIENT,
  JUNGEN_HOLO_VIOLET,
  JUNGEN_PALETTE,
  JUNGEN_SHADOW_TIER_COLOURS,
  jungenDarknessColour,
  jungenTierColour,
} from './jungenPalette';
import { JUNGEN_SHADOW_SEIZURE_THRESHOLD } from './jungenEngine';
import { JUNGEN_SHADOW_TIERS, jungenShadowTier } from './jungenStory';
import {
  drawThreadGlyph,
  THREAD_GLYPH_KNOT_COLOR,
  THREAD_GLYPH_PATHS,
  THREAD_GLYPH_STROKE,
  THREAD_GLYPH_VIEWBOX,
  ThreadGlyph,
} from '../components/ThreadGlyph';

const ROOT = process.cwd();
const readSource = (relative: string) => readFileSync(join(ROOT, relative), 'utf8');
const PANEL = 'src/components/JungenOperationsPanel.tsx';
const MISSION_BOARD = 'src/components/JungenMissionBoardPanel.tsx';
const SCHOOL_STRIKE = 'src/components/SchoolStrikePanel.tsx';
const ZERSETZUNG = 'src/components/Zersetzung3D.tsx';
const WORLD = 'src/components/ImperiumWorld3DView.tsx';

// Literals held for the Mädchen branch of SchoolStrikePanel — byte for byte the
// strings that were there before Wave 116. Only the Jungen side changed.
const MADCHEN_LITERALS = [
  'rounded border border-[#3A2B36] bg-[#130F16] p-2.5 space-y-2',
  'text-[#F5DBA0]',
  'text-[#C89B54]',
  'bg-[#120F14] border border-[#4A3E33] rounded px-2 py-1 text-[#EAE1D0] text-xs',
  'px-2 py-1 rounded border border-[#6C4262] bg-[#241627] text-[#E6C7F5] text-[10px] font-display uppercase tracking-wider hover:border-[#D4A44A] disabled:opacity-40 disabled:cursor-not-allowed',
  'gothic-panel rounded-lg p-4 space-y-3 border border-[#5C3148]',
  'text-[#E6C7F5]',
  'text-xs text-[#F5DBA0] border-l-2 border-[#D4A44A] pl-2',
];

const CASES: Array<[string, () => void | Promise<void>]> = [
  ['palette constants are the doctrine hexes', () => {
    assert.equal(JUNGEN_PALETTE.shadowViolet, '#4a2c5e');
    assert.equal(JUNGEN_PALETTE.threadViolet, '#5c3a72');
    assert.equal(JUNGEN_PALETTE.threadTeal, '#22ccb8');
    assert.equal(JUNGEN_PALETTE.basalt, '#10121d');
    assert.equal(JUNGEN_PALETTE.ink, '#1e1d26');
    assert.equal(JUNGEN_PALETTE.soot, '#04060b');
    assert.equal(JUNGEN_PALETTE.speaker, '#ffcf78');
    assert.equal(JUNGEN_PALETTE.psychiatristCyan, '#3ee8d2');
    assert.equal(JUNGEN_PALETTE.brassAlly, '#d4a44a');
    for (const colour of Object.values(JUNGEN_PALETTE)) assert.match(colour, /^#[0-9a-f]{6}$/);
    assert.deepEqual([...JUNGEN_CORE_TOKENS], ['#4a2c5e', '#5c3a72', '#22ccb8', '#10121d', '#1e1d26']);
    for (const colour of JUNGEN_CORE_TOKENS) assert.equal(isJungenBannedColour(colour), false, colour);
    assert.equal(JUNGEN_HOLO_VIOLET, '#c792e8');
    assert.equal(JUNGEN_BANNED_COLOURS.length, 13);
    for (const colour of JUNGEN_BANNED_COLOURS) assert.equal(isJungenBannedColour(colour), true, colour);
  }],
  ['banned-colour guard catches hex, 0x, rgb/rgba and lets the thread palette through', () => {
    for (const value of [
      '#c792e8', '#C792E8', '  #c792e8 ', '0xb778d6', '0xB778D6', 'rgba(183,120,214,0.45)',
      'rgba(183, 120, 214, 1)', 'rgb(183,120,214)', '#E6C7F5', '#5C3148', '#6C4262',
      '#241627', '#261E23', '#F08E8E', '#C9A85A', '#E6B58C', '#B58AD9', '#7B4FA6', '#6E487D',
    ]) {
      assert.equal(isJungenBannedColour(value), true, value);
    }
    for (const value of [
      ...JUNGEN_CORE_TOKENS, '#04060b', '#ffcf78', '#3ee8d2', '#d4a44a', '#EAE1D0', '#C7B89D',
      'currentColor', 'transparent', '', 'nonsense', '#c792e9', '#b778d7',
    ]) {
      assert.equal(isJungenBannedColour(value), false, value);
    }
  }],
  ['assertJungenColour passes thread tokens and throws a useful message on banned colours', () => {
    assert.equal(assertJungenColour('#4a2c5e'), '#4a2c5e');
    assert.equal(assertJungenColour('#22ccb8', 'knot'), '#22ccb8');
    assert.throws(() => assertJungenColour('#C792E8'), /Jungen colour: #C792E8 is banned on Jungen surfaces; use the shadow-violet thread palette\./);
    assert.throws(() => assertJungenColour('rgba(183,120,214,0.45)', 'overlay burst'), /overlay burst: rgba\(183,120,214,0\.45\) is banned on Jungen surfaces/);
  }],
  ['findBannedJungenColours finds every banned literal in a source string', () => {
    const dirty = 'a:#C792E8 b:0xb778d6 c:rgba(183,120,214,0.45) d:#4a2c5e e:#E6C7F5 f:0xB778D6 g:rgb(183,120,214) h:#e6b58c i:rgba(4,6,11,0.9)';
    assert.deepEqual(findBannedJungenColours(dirty).sort(), ['#b778d6', '#c792e8', '#e6b58c', '#e6c7f5']);
    assert.deepEqual(findBannedJungenColours('color:#4a2c5e; background:#10121d; border:#1e1d26; knot:#22ccb8'), []);
    assert.deepEqual(findBannedJungenColours(''), []);
  }],
  ['every JUNGEN_SHADOW_TIER resolves to a doctrine thread dye', () => {
    assert.deepEqual(JUNGEN_SHADOW_TIERS.map((tier) => tier.id), ['shadowless', 'cunning', 'dark', 'umbrae', 'seized']);
    assert.deepEqual(Object.keys(JUNGEN_SHADOW_TIER_COLOURS).sort(), JUNGEN_SHADOW_TIERS.map((tier) => tier.id).sort());
    assert.equal(Object.isFrozen(JUNGEN_SHADOW_TIER_COLOURS), true);
    assert.deepEqual({ ...JUNGEN_SHADOW_TIER_COLOURS }, { shadowless: '#5c3a72', cunning: '#4a2c5e', dark: '#1e1d26', umbrae: '#10121d', seized: '#22ccb8' });
    for (const tier of JUNGEN_SHADOW_TIERS) {
      const colour = jungenTierColour(tier.id);
      assert.equal(colour, JUNGEN_SHADOW_TIER_COLOURS[tier.id], tier.id);
      assert.equal(isJungenBannedColour(colour), false, tier.id);
      assert.ok((Object.values(JUNGEN_PALETTE) as readonly string[]).includes(colour), tier.id + ' must use a JUNGEN_PALETTE token');
    }
  }],
  ['darkness values cross the tier thresholds at 25 / 50 / 75 / 85', () => {
    assert.equal(JUNGEN_SHADOW_SEIZURE_THRESHOLD, 85);
    const cases: Array<[number, string]> = [
      [-5, '#5c3a72'], [0, '#5c3a72'], [24, '#5c3a72'], [25, '#4a2c5e'], [49, '#4a2c5e'], [50, '#1e1d26'],
      [74, '#1e1d26'], [75, '#10121d'], [84, '#10121d'], [85, '#22ccb8'], [100, '#22ccb8'], [150, '#22ccb8'],
    ];
    for (const [darkness, colour] of cases) assert.equal(jungenDarknessColour(darkness), colour, String(darkness));
    assert.equal(jungenDarknessColour(Number.NaN), '#5c3a72');
    assert.equal(jungenDarknessColour(Number.POSITIVE_INFINITY), '#5c3a72');
    for (let darkness = 0; darkness <= 100; darkness += 1) {
      assert.equal(jungenDarknessColour(darkness), jungenTierColour(jungenShadowTier(darkness).id), String(darkness));
    }
    assert.equal(JUNGEN_DARKNESS_GRADIENT, 'linear-gradient(90deg,#4a2c5e,#10121d)');
  }],
  ['ThreadGlyph renders a pure, themeable SVG: closed eye + needle + knot without ids', () => {
    assert.equal(THREAD_GLYPH_VIEWBOX, '0 0 96 40');
    assert.equal(THREAD_GLYPH_KNOT_COLOR, '#22ccb8');
    assert.deepEqual(Object.keys(THREAD_GLYPH_PATHS), ['eye', 'lashes', 'thread', 'needle', 'needleEye', 'knot']);
    assert.equal(THREAD_GLYPH_STROKE.thread, 1.8);
    const bare = renderToStaticMarkup(createElement(ThreadGlyph, {}));
    assert.ok(bare.startsWith('<svg'), 'root is an svg');
    assert.ok(bare.includes('viewBox="0 0 96 40"'));
    assert.ok(bare.includes('height="20"'));
    assert.ok(bare.includes('width="48"'));
    assert.ok(bare.includes('data-thread-glyph="thread"'));
    assert.ok(bare.includes('aria-hidden="true"'));
    assert.ok(!bare.includes('role="img"'));
    assert.ok(bare.includes('stroke="currentColor"'));
    assert.ok(bare.includes('stroke="#22ccb8"'));
    for (const d of Object.values(THREAD_GLYPH_PATHS)) assert.ok(bare.includes(d), d.slice(0, 24));
    assert.equal((bare.match(/<path/g) ?? []).length, 6);
    assert.ok(!bare.includes('id="'), 'no ids (multiple glyphs on one page stay independent)');
    assert.ok(!bare.includes('<defs') && !bare.includes('<filter'));
    assert.ok(!bare.includes('NaN') && !bare.includes('undefined'));

    const titled = renderToStaticMarkup(createElement(ThreadGlyph, { title: 'The thread', height: 16, threadColor: '#4a2c5e', knotColor: '#10121d', className: 'shrink-0' }));
    assert.ok(titled.includes('role="img"'));
    assert.ok(titled.includes('aria-label="The thread"'));
    assert.ok(titled.includes('<title>The thread</title>'));
    assert.ok(titled.includes('height="16"'));
    assert.ok(titled.includes('width="38.4"'));
    assert.ok(titled.includes('class="shrink-0"'));
    assert.ok(titled.includes('stroke="#4a2c5e"'));
    assert.ok(titled.includes('stroke="#10121d"'));
    assert.ok(!titled.includes('aria-hidden'));

    const glyphSource = readSource('src/components/ThreadGlyph.tsx');
    assert.ok(!glyphSource.includes('useId'));
    assert.ok(glyphSource.includes('export function drawThreadGlyph'));
    assert.ok(glyphSource.includes('export const ThreadGlyph'));
    assert.ok(glyphSource.includes("import React from 'react';"));
  }],
  ['drawThreadGlyph paints the same six paths on a canvas with thread-violet and the cyan knot', () => {
    const hadPath2D = 'Path2D' in globalThis;
    const OriginalPath2D = globalThis.Path2D;
    const strokes: Array<{ style: string; width: number; d: string }> = [];
    const calls: string[] = [];
    class StubPath2D {
      d: string;
      constructor(d: string) {
        this.d = d;
      }
    }
    (globalThis as { Path2D: unknown }).Path2D = StubPath2D;
    try {
      const ctx = {
        strokeStyle: '',
        lineWidth: 0,
        lineCap: '',
        lineJoin: '',
        save: () => calls.push('save'),
        restore: () => calls.push('restore'),
        clearRect: (...args: number[]) => calls.push('clear:' + args.join(',')),
        scale: (x: number, y: number) => calls.push('scale:' + x + ',' + y),
        stroke(path: unknown) {
          strokes.push({ style: this.strokeStyle, width: this.lineWidth, d: (path as { d: string }).d });
        },
      };
      drawThreadGlyph(ctx as unknown as CanvasRenderingContext2D, 384, 160, { thread: '#5c3a72', knot: '#22ccb8' });
      assert.deepEqual(calls, ['save', 'clear:0,0,384,160', 'scale:4,4', 'restore']);
      assert.equal(strokes.length, 6);
      assert.deepEqual(
        strokes.filter((s) => s.style === '#5c3a72').map((s) => s.d),
        [THREAD_GLYPH_PATHS.eye, THREAD_GLYPH_PATHS.lashes, THREAD_GLYPH_PATHS.thread, THREAD_GLYPH_PATHS.needle, THREAD_GLYPH_PATHS.needleEye],
      );
      assert.equal(strokes[5].style, '#22ccb8');
      assert.equal(strokes[5].d, THREAD_GLYPH_PATHS.knot);
      assert.equal(strokes[0].width, THREAD_GLYPH_STROKE.thread);
      assert.equal(strokes[3].width, THREAD_GLYPH_STROKE.needle);
      assert.equal(strokes[5].width, THREAD_GLYPH_STROKE.knot);
      strokes.length = 0;
      calls.length = 0;
      drawThreadGlyph(ctx as unknown as CanvasRenderingContext2D, 96, 40);
      assert.equal(strokes[0].style, '#5c3a72');
      assert.equal(strokes[5].style, '#22ccb8');
      assert.deepEqual(calls, ['save', 'clear:0,0,96,40', 'scale:1,1', 'restore']);
    } finally {
      if (hadPath2D) globalThis.Path2D = OriginalPath2D;
      else delete (globalThis as { Path2D?: unknown }).Path2D;
    }
  }],
  ['Jungen panels and the Zersetzung overlay carry the thread palette and no banned colour', () => {
    for (const file of [PANEL, MISSION_BOARD, ZERSETZUNG]) {
      assert.deepEqual(findBannedJungenColours(readSource(file)), [], file);
    }
    for (const file of [PANEL, MISSION_BOARD, ZERSETZUNG]) {
      const source = readSource(file).toLowerCase();
      for (const token of JUNGEN_CORE_TOKENS) assert.ok(source.includes(token), file + ' carries ' + token);
    }
    assert.ok(!readSource(PANEL).includes('function darknessColour'));
  }],
  ['the darkness meter is a shadow-violet to basalt gradient with an ink bar, cyan sliver, tier label and a ThreadGlyph marker at 85%', () => {
    const panel = readSource(PANEL);
    assert.ok(panel.includes("import { ThreadGlyph } from './ThreadGlyph';"));
    assert.ok(panel.includes("import { JUNGEN_DARKNESS_GRADIENT, jungenTierColour } from '../game/jungenPalette';"));
    assert.ok(panel.includes("import { jungenLedgerShareLine, jungenShadowTier } from '../game/jungenStory';"));
    assert.ok(panel.includes('const tier = jungenShadowTier(darkness);'));
    assert.ok(panel.includes('const tierColour = jungenTierColour(tier.id);'));
    assert.ok(panel.includes('const darknessPercent = Math.min(100, Math.max(0, (darkness / JUNGEN_DARKNESS_MAX) * 100));'));
    assert.ok(panel.includes('background: JUNGEN_DARKNESS_GRADIENT'));
    assert.ok(panel.includes('className="relative h-2 rounded bg-[#1e1d26] overflow-hidden"'));
    for (const hook of ['jungen-darkness-bar-', 'jungen-darkness-fill-', 'jungen-darkness-sliver-', 'jungen-darkness-threshold-', 'jungen-darkness-tier-']) {
      assert.ok(panel.includes(hook), hook);
    }
    assert.ok(panel.includes('aria-valuetext={`${tier.label} · ${darkness}/${JUNGEN_DARKNESS_MAX}`}'));
    assert.ok(panel.includes('data-tier={tier.id}'));
    assert.ok(panel.includes('{tier.label}'));
    assert.ok(panel.includes('style={{ backgroundColor: tierColour }}'));
    assert.ok(panel.includes('style={{ width: `${darknessPercent}%`, background: JUNGEN_DARKNESS_GRADIENT }}'));
    assert.ok(panel.includes('className="absolute top-0 bottom-0 w-px bg-[#22ccb8]"'));
    assert.ok(panel.includes('left: `calc(${darknessPercent}% - 1px)`'));
    assert.ok(panel.includes('style={{ left: `${JUNGEN_SHADOW_SEIZURE_THRESHOLD}%` }}'));
    assert.ok(panel.includes("style={{ color: pastThreshold ? '#22ccb8' : '#EAE1D0' }}"));
    const markerStart = panel.indexOf('data-testid={`jungen-darkness-threshold-');
    const markerEnd = panel.indexOf('/>', markerStart);
    assert.ok(markerStart > 0 && markerEnd > markerStart, 'threshold marker block found');
    const marker = panel.slice(markerStart, markerEnd);
    assert.ok(marker.includes('<ThreadGlyph'), 'the 85% marker is the thread glyph');
    assert.ok(marker.includes('height={16}'));
    assert.ok(marker.includes('threadColor="#5c3a72"'));
    assert.ok(marker.includes('knotColor="#22ccb8"'));
    assert.ok(marker.includes('drop-shadow-[0_1px_0_#04060b]'));
    assert.ok((panel.match(/<ThreadGlyph/g) ?? []).length >= 2);
    assert.ok(panel.includes('title="The thread: closed eye, needle and knot"'));
  }],
  ['SchoolStrikePanel keeps every Mädchen literal byte-identical and paints only the Jungen branch shadow-violet', () => {
    const source = readSource(SCHOOL_STRIKE);
    let remaining = source;
    for (const literal of [...MADCHEN_LITERALS].sort((a, b) => b.length - a.length)) {
      assert.ok(remaining.includes(literal), 'Mädchen literal must stay byte-identical: ' + literal);
      remaining = remaining.split(literal).join('');
    }
    assert.deepEqual(findBannedJungenColours(remaining), [], 'Jungen branches carry no banned colour');
    assert.ok(source.includes('The Strike Palette · Atlantis Mädchen'));
    assert.ok(source.includes('The Shadow Palette · Atlantis Jungen'));
    assert.ok(source.includes('<strong className="text-[#E6C7F5]">assassinate and humiliate</strong>'));
    assert.ok(source.includes('<strong className="text-[#22ccb8]">Zersetzung and torture</strong>'));
    for (const jungenLiteral of [
      'rounded border border-[#5c3a72]/60 bg-[#1e1d26] p-2.5 space-y-2',
      'px-2 py-1 rounded border border-[#5c3a72] bg-[#1e1d26] text-[#EAE1D0] text-[10px] font-display uppercase tracking-wider hover:border-[#22ccb8] disabled:opacity-40 disabled:cursor-not-allowed',
      'bg-[#10121d] border border-[#5c3a72]/60 rounded px-2 py-1 text-[#EAE1D0] text-xs',
      'gothic-panel rounded-lg p-4 space-y-3 border border-[#5c3a72] bg-[#10121d]',
      'text-xs text-[#EAE1D0] border-l-2 border-[#22ccb8] pl-2',
    ]) {
      assert.ok(source.includes(jungenLiteral), 'Jungen branch literal: ' + jungenLiteral);
    }
    assert.ok(source.includes("const methodSchool = school === 'jungen' ? 'junge' : 'madchen';"));
    assert.ok(source.includes('SCHOOL_METHODS.filter((m) => m.schools === methodSchool)'));
  }],
  ['Zersetzung overlay: ink panel, basalt border, soot shadow, warm speaker label, cyan whisper-tail, shadow-violet burst and one Junge among the observers', () => {
    const source = readSource(ZERSETZUNG);
    for (const needle of [
      "import { ThreadGlyph } from './ThreadGlyph';",
      '<ThreadGlyph',
      'threadColor="#4a2c5e"',
      'knotColor="#22ccb8"',
      'bg-[#10121d]/95',
      'border-b-2 border-[#1e1d26] shadow-[0_1px_0_#04060b]',
      'text-[#ffcf78]',
      '<h2 className="font-display text-lg text-[#ffcf78] truncate">Zersetzung — Decomposition in Progress</h2>',
      'border-l-2 border-l-[#22ccb8]',
      'border-2 border-[#1e1d26]',
      'shadow-[0_1px_0_#04060b,0_0_60px_rgba(4,6,11,0.9)]',
      'bg-[#4a2c5e] hover:bg-[#5c3a72]',
      'color: 0x5c3a72, emissive: 0x4a2c5e, emissiveIntensity: 1.0',
      'hitColor: 0x5c3a72',
      'for (let i = 0; i < 4; i += 1)',
      'const isJunge = i === 3;',
      "buildArticulatedHumanoid({ archetype: 'shadow_agent', scale: 1.0 })",
      "archetype: 'councillor',",
      'armorColor: 0x5c3a72,',
      'hasHoloHalo: false,',
      "rig.root.userData.observer = isJunge ? 'jungen' : 'shadow_agent';",
    ]) {
      assert.ok(source.includes(needle), needle);
    }
    const violetKinds = source.match(/color: 0x5c3a72/g) ?? [];
    assert.ok(violetKinds.length >= 2, 'ring material and hit burst both use shadow-violet');
  }],
  ['world dais: thread seal replaces the octahedron, keeps the light-touch footprint and palette', () => {
    const world = readSource(WORLD);
    assert.match(world, /import \{[^}]*\bdrawThreadGlyph\b[^}]*\} from '\.\/ThreadGlyph';/);
    assert.ok(world.includes("const JUNGEN_UMBRA_LABEL_COLOR = '#22ccb8';"));
    const start = world.indexOf('const jungenThreadMat =');
    const end = world.indexOf("attachPickableTo(staticPickables, jungenPostGroup, 'entity_jungen_umbra');", start);
    assert.ok(start > 0 && end > start, 'Jungen dais block found');
    const dais = world.slice(start, end);
    assert.ok(!dais.includes('OctahedronGeometry'), 'the octahedron sigil is gone');
    assert.ok(!dais.includes('0x7b4fa6'));
    assert.ok(dais.includes('const jungenThreadMat = new THREE.MeshBasicMaterial({ color: 0x5c3a72 });'));
    assert.ok(dais.includes('const jungenThreadDarkMat = createSurfaceMat(0x4a2c5e, 0.82, 0.08);'));
    assert.ok(dais.includes("drawThreadGlyph(jungenSigilCtx, 384, 160, { thread: '#5c3a72', knot: '#22ccb8' });"));
    assert.ok(dais.includes("jungenSigil.name = 'jungen_thread_sigil';"));
    assert.ok(dais.includes('new THREE.Sprite(jungenSigilMaterial)'));
    assert.ok(dais.includes('new THREE.CanvasTexture(jungenSigilCanvas)'));
    assert.ok(dais.includes('jungenSigil.position.set(0.32, 0.36, -0.26);'));
    assert.ok(dais.includes('jungenSigil.scale.set(0.24, 0.1, 1);'));
    assert.ok(dais.includes('new THREE.BoxGeometry(0.84, 0.1, 0.7)'));
    assert.ok(dais.includes('staticTextures.push(jungenSigilTexture);'));
    assert.ok(dais.includes('staticSpriteMats.push(jungenSigilMaterial);'));
    assert.deepEqual(findBannedJungenColours(dais), []);
    for (const token of ['#5c3a72', '#22ccb8', '0x5c3a72', '0x4a2c5e']) assert.ok(dais.toLowerCase().includes(token), token);
    assert.ok(world.includes('const jungenBasaltMat = createSurfaceMat(0x10121d, 0.9, 0.06);'));
    assert.ok(!world.includes('OctahedronGeometry(0.03, 0)'));
  }],
];

test('jungenPalette.test.ts — 13 cases', async () => {
  const failures: Array<{ caseName: string; error: unknown }> = [];
  for (const [caseName, run] of CASES) {
    try {
      await run();
    } catch (error) {
      failures.push({ caseName, error });
    }
  }
  if (failures.length === 0) return;
  const lines = failures.map(({ caseName, error }) => {
    const message = error instanceof Error ? error.message : String(error);
    return '  - ' + caseName + ': ' + message;
  });
  throw new Error(
    failures.length + ' of ' + CASES.length + ' case(s) failed in ' + 'jungenPalette.test.ts' + ':\n' + lines.join('\n'),
    { cause: failures.map(({ error }) => error) },
  );
});
