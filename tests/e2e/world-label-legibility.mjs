#!/usr/bin/env node
/**
 * Wave 7 label-legibility gate: measures the six overview district plates from
 * the LIVE Three.js camera/sprites and from the captured screenshot.
 *
 *   E2E_CHROME_NO_SANDBOX=1 node tests/e2e/world-label-legibility.mjs
 *
 * Modes:
 *   LABEL_GATE_MODE=after (default) — asserts every district title em >= 11 px,
 *     full card inside the canvas + centre inside the 0.93/0.88 safe area, no
 *     pairwise card overlap, venue/actor tiers stay hidden at overview, and the
 *     close-up Nocturne tier is unchanged (scale 1, readable).
 *   LABEL_GATE_MODE=before — records the pre-fix baseline (no >=11 px assertion).
 *
 * Outputs:
 *   docs/screenshots/label-legibility-live.png (after) or
 *   docs/screenshots/label-legibility-before.png (before)
 *   docs/screenshots/label-legibility-closeup.png (after, Nocturne landmark)
 *   LABEL_GATE_REPORT=/abs/path.json — optional machine-readable report.
 *
 * The probe window.__lexWorldLabelQa() is defined in
 * src/components/ImperiumWorld3DView.tsx (label QA helper) and is removed on
 * unmount; it is never called from the render loop.
 */
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, sleep } from './app-driver.mjs';
import { openWorldTravel } from './world-travel.mjs';
import { decodePng } from './png-diff.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT_DIR = path.join(REPO_ROOT, 'docs', 'screenshots');
const CANVAS_SELECTOR = '[data-testid="world3d-view"] canvas';

const MODE = process.env.LABEL_GATE_MODE === 'before' ? 'before' : 'after';
const SHOT_PATH = path.join(
  OUT_DIR,
  process.env.LABEL_GATE_SHOT || (MODE === 'before' ? 'label-legibility-before.png' : 'label-legibility-live.png'),
);
const CLOSEUP_PATH = path.join(OUT_DIR, 'label-legibility-closeup.png');
const REPORT_PATH = process.env.LABEL_GATE_REPORT || '';
const TITLE_MIN_EM_PX = 11;
const EXPECTED_TITLES = [
  'Basilica of Precedent',
  'PANEM ET CIRCENSES',
  'ASYLUM · MEDICUS ANIMI',
  'THE MARBLE · LIBITINARIUS',
  'NOCTURNE · TAVERN & VICE DOMUS',
  'CHANCERY OF THE VEIL',
];

/**
 * Pixels whose luma clears this threshold count as drawn (warm) title glyphs.
 * The card base is dark (luma < 60); the cream #F5DBA0 title renders at
 * 12 px em, so thin Cinzel strokes peak at ~157–193 luma depending on
 * subpixel coverage (CHANCERY measured ~157 with LinearFilter sampling).
 * 110 captures glyph + antialias pixels without counting the card.
 */
const GLYPH_LUMA_MIN = 110;

async function readQa(driver) {
  return await driver.cdp.evaluate(() => {
    const fn = window.__lexWorldLabelQa;
    return typeof fn === 'function' ? fn() : null;
  });
}

async function waitForQa(driver, label) {
  await driver.waitFor(
    (expected) => {
      const fn = window.__lexWorldLabelQa;
      if (typeof fn !== 'function') return false;
      const qa = fn();
      return Boolean(qa && qa.districts && qa.districts.length === expected);
    },
    8000,
    60,
    `${label}: label QA probe did not report 6 district plates`,
    [EXPECTED_TITLES.length],
  );
  // The label atlas re-fits once webfonts (Cinzel/JetBrains Mono) arrive.
  await driver.waitFor(
    () => document.fonts && document.fonts.status === 'loaded',
    5000,
    80,
    `${label}: webfonts never finished loading`,
  );
  await sleep(250);
  const qa = await readQa(driver);
  assert.ok(qa && qa.districts, `${label}: window.__lexWorldLabelQa() returned nothing`);
  return qa;
}

async function capturePage(driver, clipWidth, clipHeight) {
  const shot = await driver.cdp.send(
    'Page.captureScreenshot',
    {
      format: 'png',
      captureBeyondViewport: true,
      clip: { x: 0, y: 0, width: clipWidth, height: clipHeight, scale: 1 },
    },
    20000,
  );
  return Buffer.from(shot.data, 'base64');
}

/**
 * Empirical screenshot check: for each district card rect (canvas CSS px mapped
 * through the canvas offset into the 1440×1120 page capture), count warm/bright
 * pixels in the title band and report their vertical extent (glyph rows).
 */
function measureGlyphsInScreenshot(pngBuffer, qa) {
  const { width, height, rgba } = decodePng(pngBuffer);
  assert.ok(width >= 1400 && height >= 1100, `screenshot is ${width}x${height}, expected at least 1440x1120`);
  const out = {};
  for (const d of qa.districts) {
    if (!d.visible) continue;
    const left = Math.max(0, Math.floor(qa.canvas.left + d.rectPx.left));
    const right = Math.min(width, Math.ceil(qa.canvas.left + d.rectPx.right));
    const top = Math.max(0, Math.floor(qa.canvas.top + d.rectPx.top));
    const bottom = Math.min(height, Math.ceil(qa.canvas.top + d.rectPx.bottom));
    // Title band in the 320×84 atlas layout: the card interior spans rows
    // 9.5–74.5, the title baseline is y=38 (fitted 12–21 px → ascender top
    // ≥21.2, descender bottom ≤43), and sub-label ascenders start at y≈50.6.
    // Rows 20–47 therefore hold the title glyphs only — no transparent scene
    // above the card, no border and no subtitle; x is inset 4% to skip the
    // rounded side borders. Card top starts at sprite top (y=0).
    const bandTop = Math.max(top, Math.floor(qa.canvas.top + d.rectPx.top + d.sizePx.height * (20 / 84)));
    const bandBottom = Math.min(bottom, Math.ceil(qa.canvas.top + d.rectPx.top + d.sizePx.height * (47 / 84)));
    const insetX = Math.max(1, Math.round((right - left) * 0.04));
    let brightPixels = 0;
    let firstRow = -1;
    let lastRow = -1;
    for (let y = bandTop; y < bandBottom; y += 1) {
      let rowBright = 0;
      for (let x = left + insetX; x < right - insetX; x += 1) {
        const i = (y * width + x) * 4;
        const r = rgba[i];
        const g = rgba[i + 1];
        const b = rgba[i + 2];
        const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        const warm = r >= b - 8; // #F5DBA0 title is warm; the card border is excluded by the band
        if (luma >= GLYPH_LUMA_MIN && warm) {
          rowBright += 1;
          brightPixels += 1;
        }
      }
      if (rowBright >= 2) {
        if (firstRow < 0) firstRow = y;
        lastRow = y;
      }
    }
    out[d.title] = {
      bandTop,
      bandBottom,
      brightPixels,
      glyphRowsPx: firstRow >= 0 ? lastRow - firstRow + 1 : 0,
      firstRow,
      lastRow,
    };
  }
  return { width, height, perLabel: out };
}

function assertCardInsideCanvas(qa, label) {
  for (const d of qa.districts) {
    assert.equal(d.visible, true, `${label}: district plate "${d.title}" is hidden at the overview camera`);
    assert.ok(
      d.inSafeArea,
      `${label}: "${d.title}" centre NDC (${d.ndc.x.toFixed(3)}, ${d.ndc.y.toFixed(3)}) is outside the 0.93/0.88 safe area`,
    );
    assert.ok(
      d.rectPx.left >= 0 &&
        d.rectPx.right <= qa.canvas.width &&
        d.rectPx.top >= 0 &&
        d.rectPx.bottom <= qa.canvas.height,
      `${label}: "${d.title}" card rect ${JSON.stringify(d.rectPx)} leaves the ${qa.canvas.width}x${qa.canvas.height} canvas`,
    );
  }
}

function summarize(qa, glyphs) {
  return qa.districts.map((d) => ({
    title: d.title,
    titleText: d.titleText,
    titleFontPx: d.titleFontPx,
    subFontPx: d.subFontPx,
    lodScale: Number(d.lodScale.toFixed(3)),
    distanceM: Number(d.distance.toFixed(2)),
    centerPx: [Number(d.centerPx.x.toFixed(1)), Number(d.centerPx.y.toFixed(1))],
    cardPx: [Number(d.sizePx.width.toFixed(1)), Number(d.sizePx.height.toFixed(1))],
    cardHeightPx: Number(d.cardHeightPx.toFixed(2)),
    titleEmPx: Number(d.titleEmPx.toFixed(2)),
    screenshotGlyphRowsPx: glyphs.perLabel[d.title]?.glyphRowsPx ?? null,
    screenshotBrightPixels: glyphs.perLabel[d.title]?.brightPixels ?? null,
    ndc: [Number(d.ndc.x.toFixed(3)), Number(d.ndc.y.toFixed(3))],
    inSafeArea: d.inSafeArea,
    visible: d.visible,
  }));
}

const driver = await AppDriver.start({
  build: process.env.CIVIC_E2E_BUILD === '1',
  swiftshader: process.env.SWIFTSHADER === '1',
});

try {
  await driver.resetAndBoot('?autostart=1', { unlockStage: 'citizen' });
  await driver.navigateToWorld3D();
  await driver.waitFor(
    () => Boolean(document.querySelector('[data-testid="world3d-landmark-overview"]')),
    8000,
    40,
    'The Imperium Overview landmark chip did not mount',
  );
  await sleep(500);
  await openWorldTravel(driver);
  await driver.clickButton(/Imperium Overview/i);
  await sleep(500);
  await driver.cdp.evaluate(() => {
    document.querySelector('button[aria-label="Dismiss notification"]')?.click();
    window.scrollTo({ top: 0, behavior: 'instant' });
  });
  await sleep(250);

  // 1) Canonical live layout: classic 11 px scrollbar visible, canvas 1147×720.
  const canonicalQa = await waitForQa(driver, `${MODE} overview (canonical)`);

  // 2) Screenshot-parity layout: Page.captureScreenshot with a 1440-wide clip
  // lays the page out without that scrollbar (content is 1440 wide, the canvas
  // container widens 1147→1158), so pixel-space checks against the 1440×1120
  // capture need the same layout live. Hiding the scrollbar is measurement-only
  // (scrolled to top, DOM untouched otherwise) and leaves camera height/FOV
  // unchanged, hence identical title em px. Both layouts are recorded.
  await driver.cdp.evaluate(() => {
    // Page.captureScreenshot with a 1440-wide clip lays the page out without
    // the 11 px classic scrollbar, which shifts horizontally centred content
    // by +5.5 px relative to the live getBoundingClientRect coordinates.
    // Hide the scrollbar for the measurement so QA rects and screenshot pixels
    // share one layout (we are scrolled to the top and only read the DOM).
    const style = document.createElement('style');
    style.id = 'label-gate-no-scrollbar';
    style.textContent = 'html{overflow-y:hidden !important;scrollbar-width:none !important}';
    document.head.appendChild(style);
    window.scrollTo({ top: 0, behavior: 'instant' });
  });
  await sleep(200);

  const qa = await waitForQa(driver, `${MODE} overview (screenshot parity)`);
  await driver.waitFor(
    () => window.__lexWorldLabelQa && window.__lexWorldLabelQa().canvas.width >= 1150,
    4000,
    60,
    'World canvas never widened to the 1440-wide screenshot layout',
  );

  // Profile + environment details for the report.
  const env = await driver.cdp.evaluate(() => {
    const c = document.querySelector('[data-testid="world3d-view"] canvas');
    let gl = null;
    let rendererName = '';
    try {
      gl = c.getContext('webgl2') || c.getContext('webgl');
      if (gl) {
        const dbg = gl.getExtension('WEBGL_debug_renderer_info');
        rendererName = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '') : '';
      }
    } catch {
      /* ignore */
    }
    return {
      viewport: [window.innerWidth, window.innerHeight],
      devicePixelRatio: window.devicePixelRatio,
      scroll: [window.scrollX, window.scrollY],
      rendererName,
      webgl: Boolean(gl),
    };
  });

  const titles = qa.districts.map((d) => d.title).sort();
  assert.deepEqual(titles, [...EXPECTED_TITLES].sort(), 'overview must expose exactly the six district plates');
  assert.ok(qa.canvas.height >= 700 && qa.canvas.height <= 740, `unexpected canvas height ${qa.canvas.height}`);
  assert.ok(qa.canvas.width >= 1100 && qa.canvas.width <= 1200, `unexpected canvas width ${qa.canvas.width}`);
  assertCardInsideCanvas(qa, MODE);
  assert.equal(qa.labels.visibleVenue, 0, 'venue plates must stay hidden at the overview camera');
  assert.equal(qa.labels.visibleOther, 0, 'actor/close-up plates must stay hidden at the overview camera');

  const png = await capturePage(driver, 1440, 1120);
  await mkdir(OUT_DIR, { recursive: true });
  await writeFile(SHOT_PATH, png);
  const glyphs = measureGlyphsInScreenshot(png, qa);

  const report = {
    mode: MODE,
    env,
    canvas: qa.canvas,
    canonicalLayout: {
      canvas: canonicalQa.canvas,
      districts: canonicalQa.districts.map((d) => ({
        title: d.title,
        titleFontPx: d.titleFontPx,
        lodScale: Number(d.lodScale.toFixed(3)),
        titleEmPx: Number(d.titleEmPx.toFixed(2)),
        inSafeArea: d.inSafeArea,
        visible: d.visible,
      })),
      overlaps: canonicalQa.overlaps.length,
    },
    camera: qa.camera,
    safeArea: qa.safeArea,
    labelCounts: qa.labels,
    overlaps: qa.overlaps,
    districts: summarize(qa, glyphs),
    screenshots: { overview: SHOT_PATH },
    assertions: {},
  };
  if (REPORT_PATH) await writeFile(REPORT_PATH, JSON.stringify(report, null, 2));

  // Every district title must be empirically drawn in the screenshot (not a
  // blank/hidden sprite) — glyph rows prove real pixels inside the card.
  for (const d of qa.districts) {
    const g = glyphs.perLabel[d.title];
    assert.ok(g && g.brightPixels >= 120, `${MODE}: "${d.title}" has too few drawn title pixels (${g?.brightPixels})`);
    assert.ok(g.glyphRowsPx >= 5, `${MODE}: "${d.title}" title glyph rows = ${g.glyphRowsPx}px`);
  }

  if (MODE === 'after') {
    for (const d of qa.districts) {
      assert.ok(
        d.titleEmPx >= TITLE_MIN_EM_PX,
        `"${d.title}" title em = ${d.titleEmPx.toFixed(2)} px, below the ${TITLE_MIN_EM_PX} px gate ` +
          `(lodScale ${d.lodScale.toFixed(2)}, fitted font ${d.titleFontPx}px, card ${d.sizePx.width.toFixed(0)}x${d.sizePx.height.toFixed(0)})`,
      );
    }
    assert.equal(
      qa.overlaps.length,
      0,
      `district cards overlap at overview: ${JSON.stringify(qa.overlaps)}`,
    );
    for (const d of canonicalQa.districts) {
      assert.ok(
        d.visible && d.inSafeArea && d.titleEmPx >= TITLE_MIN_EM_PX,
        `canonical 1147×720 layout: "${d.title}" visible=${d.visible} inSafeArea=${d.inSafeArea} titleEmPx=${d.titleEmPx.toFixed(2)}`,
      );
    }
    assert.equal(canonicalQa.overlaps.length, 0, 'canonical 1147×720 layout: district cards overlap');
    assert.ok(
      canonicalQa.canvas.width >= 1100 && canonicalQa.canvas.width < qa.canvas.width,
      `expected canonical canvas narrower than screenshot-parity canvas (scrollbar): ${canonicalQa.canvas.width} vs ${qa.canvas.width}`,
    );
    report.assertions.overview = {
      allTitlesAtLeast11EmPx: true,
      noOverlap: true,
      allInsideCanvasAndSafeArea: true,
      venueAndActorTiersHidden: true,
    };

    // Close-up tier: jump to the Nocturne landmark (canvas distance ~6.9 m) and
    // confirm the close tier is still scale 1 and even more legible.
    await openWorldTravel(driver);
    await driver.cdp.evaluate(() => {
      document.querySelector('[data-testid="world3d-landmark-nocturne"]')?.click();
    });
    await sleep(900);
    const closeQa = await waitForQa(driver, 'closeup nocturne');
    const nocturne = closeQa.districts.find((d) => /^NOCTURNE/i.test(d.title));
    assert.ok(nocturne, 'Nocturne district plate missing at its landmark');
    assert.ok(nocturne.visible, 'Nocturne district plate must be visible at its own landmark');
    assert.ok(
      Math.abs(nocturne.lodScale - 1) < 0.001,
      `close-up Nocturne plate scale changed: ${nocturne.lodScale} (expected 1)`,
    );
    assert.ok(
      nocturne.titleEmPx >= TITLE_MIN_EM_PX,
      `close-up Nocturne title em = ${nocturne.titleEmPx.toFixed(2)} px`,
    );
    await sleep(200);
    const closePng = await capturePage(driver, 1440, 1120);
    await writeFile(CLOSEUP_PATH, closePng);
    const closeGlyphs = measureGlyphsInScreenshot(closePng, closeQa);
    report.closeup = {
      camera: closeQa.camera,
      nocturne: {
        title: nocturne.title,
        lodScale: nocturne.lodScale,
        distanceM: Number(nocturne.distance.toFixed(2)),
        titleEmPx: Number(nocturne.titleEmPx.toFixed(2)),
        cardPx: [Number(nocturne.sizePx.width.toFixed(1)), Number(nocturne.sizePx.height.toFixed(1))],
        screenshotGlyphRowsPx: closeGlyphs.perLabel[nocturne.title]?.glyphRowsPx ?? null,
      },
      screenshot: CLOSEUP_PATH,
    };
    report.assertions.closeup = { nocturneLodScaleUnchanged: true, nocturneTitleAtLeast11EmPx: true };
  } else {
    report.assertions.baseline = { sixDistrictPlatesVisible: true, safeAreaAndInsideCanvas: true };
  }

  await driver.clearErrorsAndAssertClean('world-label-legibility');
  if (REPORT_PATH) await writeFile(REPORT_PATH, JSON.stringify(report, null, 2));

  console.log(
    JSON.stringify(
      {
        ok: true,
        mode: MODE,
        canvas: [qa.canvas.width, qa.canvas.height],
        camera: qa.camera,
        districts: report.districts,
        overlaps: qa.overlaps,
        labelCounts: qa.labels,
        closeup: report.closeup,
        screenshots: { overview: SHOT_PATH, closeup: MODE === 'after' ? CLOSEUP_PATH : null },
      },
      null,
      2,
    ),
  );
} finally {
  await driver.close();
}
