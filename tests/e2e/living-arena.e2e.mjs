/**
 * Living Arena E2E smoke — the Wave 1-3 surfaces in a real browser.
 *
 * Covers the arena show (barker, crowd meter, crowd demand, career strip,
 * wager dock) and the living-world inbox (pending dispatch badge, drawer,
 * response resolution). Also covers Wave 6's Ludus Magni season board, staging
 * a patron card, and settling a terminal-victory autosave through the real
 * Save & Load flow. Runs headless like every other tier-1 test.
 */
import assert from 'node:assert/strict';
import { COMBAT_CANVAS_SELECTOR, WORLD_CANVAS_SELECTOR } from './app-driver.mjs';
import { openWorldTravel } from './world-travel.mjs';
import { analyzePng } from './png-diff.mjs';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const SAVE_STORAGE_KEY = 'lex_atlantis_imperium_slots_v2';
const STIPULATION_LABELS = {
  burning_sand: 'The Burning Sand',
  beast_gate: 'The Beast Gate',
  no_quarter: 'No Quarter',
};

async function dismissTransientModals(driver) {
  // Order matters: accepting a briefing opens the return modal.
  for (let pass = 0; pass < 3; pass += 1) {
    let clicked = false;
    for (const re of [
      /^Accept the Assignment$/i,
      /^Return to the Imperium$/i,
      /^Acknowledge & Close$/i,
      /^Seal the Ledger$/i,
      /^Cross the Cycle$/i,
      /^Continue$/i,
    ]) {
      if (await driver.hasButton(re)) {
        await driver.clickButton(re);
        clicked = true;
        await sleep(120);
      }
    }
    if (!clicked) break;
  }
}

async function openArenaTabAndBoard(driver) {
  await driver.clickNavTab(/^Polity$/i);
  await driver.waitFor(
    () => Boolean(document.querySelector('[data-testid="polity-subtab-arena"]')),
    5000,
    40,
    'Arena sub-tab did not render'
  );
  await driver.clickSelector('[data-testid="polity-subtab-arena"]');
  await driver.waitFor(
    () => Boolean(document.querySelector('[data-testid="arena-season-board"]')),
    6000,
    40,
    'Ludus Magni board did not mount in the Arena tab'
  );
}

/** Proclaim a season if the HUD save has none, then wait for its patron cards. */
async function ensureArenaSeasonOpen(driver) {
  const phase = await driver.cdp.evaluate(() =>
    document.querySelector('[data-testid="arena-season-board"]')?.getAttribute('data-phase')
  );
  if (phase === 'none') {
    await driver.clickSelector('[data-testid="arena-open-season"]');
    await driver.waitFor(
      () =>
        document
          .querySelector('[data-testid="arena-season-board"]')
          ?.getAttribute('data-phase') !== 'none',
      6000,
      40,
      'Proclaiming the Ludus Magni did not open a season'
    );
  }
  await driver.waitFor(
    () => document.querySelectorAll('[data-testid="arena-patron-card"]').length > 0,
    6000,
    40,
    'the open season posted no patron cards'
  );
  return await driver.cdp.evaluate(() =>
    document.querySelector('[data-testid="arena-season-board"]')?.getAttribute('data-phase')
  );
}

// --- Wave 9: Imperial Box PiP inset, Imperator/Crowd camera presets ---------
// The inset overlay is 284×152 at the stage's bottom-right (12px margin) and
// only renders when the viewport is ≥768px and the stage container is
// ≥600×240. These helpers read the real DOM geometry so the browser test pins
// the same numbers the plan and parity rows do.
const WAVE9_INSET_WIDTH = 284;
const WAVE9_INSET_HEIGHT = 152;
const WAVE9_INSET_MARGIN = 12;
const WAVE9_STAGE_MIN_WIDTH = 600;
const WAVE9_STAGE_MIN_HEIGHT = 240;
const WAVE9_VIEWPORT_MIN_WIDTH = 768;

/**
 * One CDP round-trip for everything the Wave 9 assertions need. When `scroll`
 * is true the inset is scrolled into the fixed show scroller first so the
 * "visible on the 1440×900 screen" assertion is about the actual on-screen
 * rect, not just computed style.
 */
async function readArenaWave9Surface(driver, { scroll = false } = {}) {
  return await driver.cdp.evaluate((doScroll) => {
    const root = document.querySelector('[data-testid="combat-arena-3d"]');
    const canvas = root ? root.querySelector('canvas') : null;
    const stage = canvas ? canvas.parentElement?.parentElement ?? null : null;
    const inset = document.querySelector('[data-testid="imperial-inset"]');
    if (doScroll && inset) {
      inset.scrollIntoView({ block: 'center', inline: 'nearest' });
    }
    const style = inset ? getComputedStyle(inset) : null;
    const toRect = (r) =>
      r
        ? {
            left: r.left,
            top: r.top,
            right: r.right,
            bottom: r.bottom,
            width: r.width,
            height: r.height,
          }
        : null;
    const attr = (id, name) =>
      document.querySelector(`[data-testid="${id}"]`)?.getAttribute(name) ?? null;
    const exists = (id) => Boolean(document.querySelector(`[data-testid="${id}"]`));
    return {
      viewport: { width: window.innerWidth, height: window.innerHeight },
      rootShow: root?.getAttribute('data-arena-show') ?? null,
      rootPhase: root?.getAttribute('data-combat-phase') ?? null,
      inset: inset
        ? {
            text: (inset.textContent || '').replace(/\s+/g, ' ').trim(),
            dataInset: inset.getAttribute('data-inset'),
            display: style.display,
            visibility: style.visibility,
            opacity: Number(style.opacity),
            pointerEvents: style.pointerEvents,
            rect: toRect(inset.getBoundingClientRect()),
          }
        : null,
      insetExists: Boolean(inset),
      canvas: canvas
        ? {
            ...toRect(canvas.getBoundingClientRect()),
            drawingWidth: canvas.width,
            drawingHeight: canvas.height,
          }
        : null,
      stage: stage ? toRect(stage.getBoundingClientRect()) : null,
      camera: {
        action: attr('camera-preset-action', 'data-active'),
        close: attr('camera-preset-close', 'data-active'),
        imperator: attr('camera-preset-imperator', 'data-active'),
        crowd: attr('camera-preset-crowd', 'data-active'),
        imperatorButton: exists('camera-preset-imperator'),
        crowdButton: exists('camera-preset-crowd'),
        buttonLabels: ['imperator', 'crowd'].map((id) => ({
          id,
          label: (
            document.querySelector(`[data-testid="camera-preset-${id}"]`)?.textContent || ''
          ).trim(),
        })),
      },
    };
  }, scroll);
}

/** Assert the live Imperial Box frame is a visible, correctly placed overlay. */
function assertImperialInsetVisible(surface, label) {
  assert.ok(surface, `${label}: no arena surface snapshot`);
  assert.equal(surface.rootShow, 'live', `${label}: the arena show should still be live`);
  assert.ok(surface.canvas, `${label}: the 3D stage canvas is missing`);
  assert.ok(
    surface.canvas.width >= WAVE9_STAGE_MIN_WIDTH &&
      surface.canvas.height >= WAVE9_STAGE_MIN_HEIGHT,
    `${label}: the stage is below the 600x240 inset threshold (${surface.canvas.width}x${surface.canvas.height})`
  );
  assert.ok(
    surface.viewport.width >= WAVE9_VIEWPORT_MIN_WIDTH,
    `${label}: viewport ${surface.viewport.width}px is below the 768px inset threshold`
  );
  assert.ok(
    surface.inset,
    `${label}: imperial-inset overlay is not rendered at ${surface.viewport.width}x${surface.viewport.height}`
  );
  assert.equal(surface.inset.dataInset, 'imperial-box', `${label}: data-inset hook`);
  assert.notEqual(surface.inset.display, 'none', `${label}: imperial-inset is display:none`);
  assert.equal(surface.inset.visibility, 'visible', `${label}: imperial-inset is not visible`);
  assert.ok(surface.inset.opacity > 0.99, `${label}: imperial-inset opacity ${surface.inset.opacity}`);
  assert.equal(surface.inset.pointerEvents, 'none', `${label}: the inset must not eat orbit pointer events`);
  assert.match(surface.inset.text, /IMPERIAL BOX · LIVE/, `${label}: the inset should show its live label`);
  assert.ok(surface.inset.rect, `${label}: imperial-inset has no layout rect`);
  assert.ok(
    Math.abs(surface.inset.rect.width - WAVE9_INSET_WIDTH) <= 1.5,
    `${label}: inset width ${surface.inset.rect.width} should be ${WAVE9_INSET_WIDTH}`
  );
  assert.ok(
    Math.abs(surface.inset.rect.height - WAVE9_INSET_HEIGHT) <= 1.5,
    `${label}: inset height ${surface.inset.rect.height} should be ${WAVE9_INSET_HEIGHT}`
  );
  assert.ok(
    Math.abs(surface.canvas.right - surface.inset.rect.right - WAVE9_INSET_MARGIN) <= 2,
    `${label}: the inset should sit 12px inside the stage's right edge`
  );
  assert.ok(
    Math.abs(surface.canvas.bottom - surface.inset.rect.bottom - WAVE9_INSET_MARGIN) <= 2,
    `${label}: the inset should sit 12px above the stage's bottom edge`
  );
  assert.ok(
    surface.inset.rect.left >= -1 &&
      surface.inset.rect.top >= -1 &&
      surface.inset.rect.right <= surface.viewport.width + 1 &&
      surface.inset.rect.bottom <= surface.viewport.height + 1,
    `${label}: the inset rect is outside the ${surface.viewport.width}x${surface.viewport.height} viewport once scrolled into view`
  );
  return surface;
}

/** True when the inset is absent, display:none, or has zero rendered size. */
function insetIsHidden(surface) {
  if (!surface.inset) return true;
  const r = surface.inset.rect;
  return (
    surface.inset.display === 'none' ||
    surface.inset.visibility !== 'visible' ||
    !r ||
    r.width < 1 ||
    r.height < 1
  );
}

async function clickCameraPreset(driver, id) {
  const result = await driver.cdp.evaluate((presetId) => {
    const button = document.querySelector(`[data-testid="camera-preset-${presetId}"]`);
    if (!button) return 'not-found';
    button.click();
    return 'clicked';
  }, id);
  assert.equal(result, 'clicked', `camera-preset-${id} could not be activated (${result})`);
}

/** Capture the main stage canvas once and fail if the WebGL frame is blank. */
async function captureNonBlankArenaCanvas(driver, label) {
  let png = null;
  let stats = null;
  for (let attempt = 0; attempt < 6; attempt += 1) {
    png = await driver.captureCanvasPng(COMBAT_CANVAS_SELECTOR);
    stats = analyzePng(png);
    if (!stats.isBlank) break;
    await sleep(300);
  }
  assert.equal(
    stats.isBlank,
    false,
    `${label}: the arena canvas is blank (colors=${stats.uniqueSampleColors}, nonBg=${stats.nonBackgroundRatio})`
  );
  return { png, stats };
}

// --- Wave 10: Mob Momentum strip & Crowd Surge ------------------------------
// The momentum strip lives OUTSIDE the 3D stage (so dedicated Imperator/Crowd
// clean shots keep it visible) and carries the engine state on data attributes.
// `scroll` scrolls the strip into the fixed show scroller before reading its
// rect so the visibility assertions are about the real on-screen box.
async function readArenaMomentumSurface(driver, { scroll = false } = {}) {
  return await driver.cdp.evaluate((doScroll) => {
    const strip = document.querySelector('[data-testid="arena-momentum"]');
    if (doScroll && strip) strip.scrollIntoView({ block: 'center', inline: 'nearest' });
    const style = strip ? getComputedStyle(strip) : null;
    const r = strip ? strip.getBoundingClientRect() : null;
    const text = (el) => (el?.textContent || '').replace(/\s+/g, ' ').trim();
    const isVisible = (el) => {
      if (!el) return false;
      const s = getComputedStyle(el);
      const b = el.getBoundingClientRect();
      return (
        s.display !== 'none' &&
        s.visibility === 'visible' &&
        Number(s.opacity) > 0.99 &&
        b.width > 0 &&
        b.height > 0
      );
    };
    const pill = document.querySelector('[data-testid="arena-crowd-surge"]');
    const crowdMeter = document.querySelector('[data-testid="crowd-meter"]');
    const barker = document.querySelector('[data-testid="barker-box"]');
    const bar = strip?.querySelector('[role="progressbar"]') ?? null;
    const activePresets = ['action', 'close', 'imperator', 'crowd'].filter(
      (id) =>
        document.querySelector(`[data-testid="camera-preset-${id}"]`)?.getAttribute('data-active') === 'true'
    );
    return {
      viewport: { width: window.innerWidth, height: window.innerHeight },
      exists: Boolean(strip),
      raw: {
        momentum: strip?.getAttribute('data-momentum') ?? null,
        surge: strip?.getAttribute('data-surge') ?? null,
        surgeCount: strip?.getAttribute('data-surge-count') ?? null,
        finished: strip?.getAttribute('data-finished') ?? null,
      },
      momentum: strip ? Number(strip.getAttribute('data-momentum')) : NaN,
      text: text(strip),
      label: text(strip?.querySelector('.font-display')),
      display: style?.display ?? null,
      visibility: style?.visibility ?? null,
      opacity: style ? Number(style.opacity) : null,
      rect: r
        ? { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height }
        : null,
      visible: isVisible(strip),
      progressbar: bar
        ? { now: bar.getAttribute('aria-valuenow'), max: bar.getAttribute('aria-valuemax') }
        : null,
      pill: {
        exists: Boolean(pill),
        visible: isVisible(pill),
        text: text(pill),
        pointerEvents: pill ? getComputedStyle(pill).pointerEvents : null,
      },
      stageHud: {
        crowdMeterExists: Boolean(crowdMeter),
        crowdMeterVisible: isVisible(crowdMeter),
        crowdMeterVisibility: crowdMeter ? getComputedStyle(crowdMeter).visibility : null,
        barkerExists: Boolean(barker),
        barkerVisible: isVisible(barker),
        barkerVisibility: barker ? getComputedStyle(barker).visibility : null,
      },
      activePresets,
    };
  }, scroll);
}

/** Assert the Wave 10 momentum strip renders as a real, numeric, on-screen surface. */
function assertArenaMomentumStrip(surface, label) {
  assert.ok(surface, `${label}: no momentum surface snapshot`);
  assert.equal(surface.exists, true, `${label}: the arena-momentum strip did not render`);
  assert.equal(surface.visible, true, `${label}: the arena-momentum strip is not visible`);
  assert.notEqual(surface.display, 'none', `${label}: the momentum strip is display:none`);
  assert.equal(surface.visibility, 'visible', `${label}: the momentum strip is visibility:${surface.visibility}`);
  assert.ok(surface.opacity > 0.99, `${label}: the momentum strip opacity ${surface.opacity}`);
  assert.ok(
    /^\d+$/.test(String(surface.raw.momentum)),
    `${label}: data-momentum should be a numeric string (got ${surface.raw.momentum})`
  );
  assert.ok(
    Number.isFinite(surface.momentum) && surface.momentum >= 0 && surface.momentum <= 100,
    `${label}: data-momentum out of 0..100 (got ${surface.momentum})`
  );
  assert.ok(
    ['true', 'false'].includes(String(surface.raw.surge)),
    `${label}: data-surge should be true/false (got ${surface.raw.surge})`
  );
  assert.ok(
    /^\d+$/.test(String(surface.raw.surgeCount)),
    `${label}: data-surge-count should be a numeric string (got ${surface.raw.surgeCount})`
  );
  assert.ok(
    surface.text.includes("THE MOB'S MOMENTUM"),
    `${label}: the strip should be labelled THE MOB'S MOMENTUM (got "${surface.text.slice(0, 120)}")`
  );
  assert.ok(surface.progressbar, `${label}: the momentum strip should render a progressbar`);
  assert.equal(
    String(surface.progressbar.now),
    String(surface.momentum),
    `${label}: the progressbar aria-valuenow should mirror data-momentum`
  );
  assert.equal(surface.progressbar.max, '100', `${label}: the progressbar should be capped at 100`);
  assert.ok(surface.rect && surface.rect.width > 0 && surface.rect.height > 0, `${label}: the momentum strip has no layout box`);
  assert.ok(
    surface.rect.left >= -1 &&
      surface.rect.top >= -1 &&
      surface.rect.right <= surface.viewport.width + 1 &&
      surface.rect.bottom <= surface.viewport.height + 1,
    `${label}: the momentum strip is outside the ${surface.viewport.width}x${surface.viewport.height} viewport once scrolled into view`
  );
  return surface;
}

/** The real Save & Load drawer -> Load Autosave path (the Wave 7 overlay covers the HUD Save button). */
async function loadAutosaveThroughSaveDialog(driver, label) {
  await driver.activateButtonByText(/^Save$/i);
  const saveModalSelector = '[aria-labelledby="save-load-modal-title"]';
  await driver.waitFor(
    () => Boolean(document.querySelector('[aria-labelledby="save-load-modal-title"]')),
    4000,
    25,
    'save dialog did not open for the quick-fall fixture'
  );
  await driver.waitFor(
    () =>
      Array.from(
        document.querySelectorAll('[aria-labelledby="save-load-modal-title"] button')
      ).some((b) => /^Load Autosave$/i.test((b.textContent || '').trim())),
    4000,
    25,
    `${label}: save dialog did not offer Load Autosave`
  );
  await driver.activateButtonByText(/^Load Autosave$/i, saveModalSelector);
  await driver.waitFor(
    () => !document.querySelector('[aria-labelledby="save-load-modal-title"]'),
    4000,
    25,
    `${label}: save dialog did not close after Load Autosave`
  );
}

// --- Wave 11: Focus on the Sand --------------------------------------------
// The ids the root's scoped `.arena-focus-mode` CSS hides. Only the ones that
// actually mounted are asserted (e.g. the verdict only exists on a finished
// show), but a live show must carry the fight plan, wager, live book and the
// demand/career panels, so those are pinned as present below.
const ARENA_FOCUS_HIDDEN_IDS = [
  'arena-stipulation-banner',
  'arena-rival-banner',
  'arena-verdict',
  'arena-fight-plan',
  'arena-wager',
  'arena-live-book',
  'champion-court-banner',
  'crowd-demand',
  'arena-career',
  'combat-combo-banner',
];
const ARENA_FOCUS_LIVE_BRIEFING_IDS = [
  'arena-fight-plan',
  'arena-wager',
  'arena-live-book',
  'crowd-demand',
  'arena-career',
];

/**
 * One CDP round-trip for the Wave 11 assertions: the focus toggle, the sticky
 * show header, the briefing panels' computed styles/bounding boxes and the
 * surfaces that must stay visible (rail, momentum, stage/canvas, camera bar,
 * pause, inset). `stageTop/Bottom` are viewport-relative, so they show the
 * one-screen layout directly.
 */
async function readArenaFocusSurface(driver) {
  return await driver.cdp.evaluate((hiddenIds) => {
    const root = document.querySelector('[data-testid="combat-arena-3d"]');
    const canvas = root ? root.querySelector('canvas') : null;
    const stage = canvas ? canvas.parentElement?.parentElement ?? null : null;
    const toggle = document.querySelector('[data-testid="arena-focus-toggle"]');
    let header = toggle;
    while (header && header !== root && !header.classList.contains('sticky')) {
      header = header.parentElement;
    }
    const readBox = (el) => {
      if (!el) return null;
      const s = getComputedStyle(el);
      const b = el.getBoundingClientRect();
      return {
        display: s.display,
        visibility: s.visibility,
        opacity: Number(s.opacity),
        position: s.position,
        left: b.left,
        top: b.top,
        right: b.right,
        bottom: b.bottom,
        width: b.width,
        height: b.height,
        visible:
          s.display !== 'none' &&
          s.visibility === 'visible' &&
          Number(s.opacity) > 0.99 &&
          b.width > 0 &&
          b.height > 0,
      };
    };
    const text = (el) => (el?.textContent || '').replace(/\s+/g, ' ').trim();
    return {
      viewport: { width: window.innerWidth, height: window.innerHeight },
      root: root
        ? {
            show: root.getAttribute('data-arena-show'),
            phase: root.getAttribute('data-combat-phase'),
            focusClass: root.classList.contains('arena-focus-mode'),
            scrollTop: root.scrollTop,
            scrollHeight: root.scrollHeight,
            clientHeight: root.clientHeight,
          }
        : null,
      toggle: toggle
        ? {
            text: text(toggle),
            ariaPressed: toggle.getAttribute('aria-pressed'),
            ariaLabel: toggle.getAttribute('aria-label'),
            title: toggle.getAttribute('title'),
            box: readBox(toggle),
          }
        : null,
      header: header
        ? {
            position: getComputedStyle(header).position,
            box: readBox(header),
            text: text(header),
          }
        : null,
      briefings: hiddenIds.map((id) => {
        const el = document.querySelector(`[data-testid="${id}"]`);
        if (!el) return { id, present: false };
        return { id, present: true, ...readBox(el) };
      }),
      rail: readBox(document.querySelector('[data-testid="arena-fighter-rail"]')),
      momentum: readBox(document.querySelector('[data-testid="arena-momentum"]')),
      stage: readBox(stage),
      canvas: canvas
        ? { ...readBox(canvas), drawingWidth: canvas.width, drawingHeight: canvas.height }
        : null,
      cameraBar: readBox(document.querySelector('[data-testid="camera-preset-action"]')),
      pause: readBox(document.querySelector('[data-testid="spectacle-pause"]')),
      inset: readBox(document.querySelector('[data-testid="imperial-inset"]')),
    };
  }, ARENA_FOCUS_HIDDEN_IDS);
}

function assertArenaFocusBoxVisible(box, label) {
  assert.ok(box, `${label}: element did not render`);
  assert.notEqual(box.display, 'none', `${label}: display:none`);
  assert.equal(box.visibility, 'visible', `${label}: visibility is ${box.visibility}`);
  assert.ok(box.opacity > 0.99, `${label}: opacity ${box.opacity}`);
  assert.ok(box.width > 0 && box.height > 0, `${label}: zero layout box (${box.width}x${box.height})`);
  assert.equal(box.visible, true, `${label}: element is not visibly rendered`);
  return box;
}

/** Real mouse click at the focus button's current (sticky) viewport rect. */
async function clickArenaFocusToggle(driver) {
  const pos = await driver.cdp.evaluate(() => {
    const button = document.querySelector('[data-testid="arena-focus-toggle"]');
    if (!button) return null;
    const r = button.getBoundingClientRect();
    return {
      x: r.x + r.width / 2,
      y: r.y + r.height / 2,
      top: r.top,
      width: r.width,
      height: r.height,
      viewportHeight: window.innerHeight,
    };
  });
  assert.ok(pos, 'arena-focus-toggle did not render in the sticky show header');
  assert.ok(
    pos.top >= -1 && pos.top + pos.height <= pos.viewportHeight + 1,
    `arena-focus-toggle is outside the header viewport (top ${pos.top}, height ${pos.height})`
  );
  await driver.cdp.mouseClick(pos.x, pos.y);
  return pos;
}

export function registerTests(register) {
  register({
    id: 'LA-01',
    tier: 1,
    feature: 'LA',
    track: 'living_arena',
    name: 'Gladiator Games opens a watch-only real-time show: fighter rail, live book, auto clock, crowd HUD and a wager placeable before the first fall',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      // Open the show without blocking on the WebGL canvas: the pre-fight wager
      // dock closes at the first fall, so stake before the intro card finishes.
      await driver.launchGladiatorGamesWatch();
      await driver.waitFor(
        () => Boolean(document.querySelector('[data-testid="arena-wager"]')),
        8000,
        20,
        'arena wager dock did not mount'
      );

      const beforeBet = await driver.cdp.evaluate(() => {
        const book = document.querySelector('[data-testid="arena-live-book"]');
        return {
          round: book?.getAttribute('data-round') ?? null,
          open: book?.getAttribute('data-open') ?? null,
          rootShow: document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-show'),
          winDisabled: Boolean(document.querySelector('[data-testid="arena-wager-win"]')?.disabled),
          amountDisabled: Boolean(document.querySelector('[data-testid="arena-wager-amount-25"]')?.disabled),
        };
      });
      assert.equal(beforeBet.rootShow, 'live', 'launching Gladiator Games should start an arena show');
      assert.equal(beforeBet.round, '0', 'a fresh show should still be on live-book round 0');
      assert.equal(beforeBet.open, 'true', 'the live book should be open before the first fall');
      assert.equal(beforeBet.winDisabled, false, 'the win market must be placeable before the first fall');
      assert.equal(beforeBet.amountDisabled, false, 'the pre-fight stakes must be selectable before the first fall');

      // Pick the win market and a 25 DA stake; the dock should lock the wager.
      await driver.clickSelector('[data-testid="arena-wager-win"]');
      await driver.clickSelector('[data-testid="arena-wager-amount-25"]');
      await driver.waitFor(
        () => Boolean(document.querySelector('[data-testid="arena-wager-placed"]')),
        4000,
        20,
        'placed wager summary did not appear'
      );
      const placed = await driver.cdp.evaluate(() => {
        const el = document.querySelector('[data-testid="arena-wager-placed"]');
        return el
          ? {
              kind: el.getAttribute('data-kind'),
              amount: el.getAttribute('data-amount'),
              odds: el.getAttribute('data-odds'),
            }
          : null;
      });
      assert.equal(placed?.kind, 'win', 'placed wager should lock the win market');
      assert.equal(placed?.amount, '25', 'placed wager should lock the chosen stake');
      const odds = Number(placed?.odds);
      assert.ok(Number.isFinite(odds) && odds >= 1.4 && odds <= 3.5, `odds out of range: ${placed?.odds}`);

      // The real-time show must be mounted in its watch-only form.
      const show = await driver.cdp.evaluate(() => {
        const root = document.querySelector('[data-testid="combat-arena-3d"]');
        const text = (el) => (el?.textContent || '').replace(/\s+/g, ' ').trim();
        const present = (id) => Boolean(document.querySelector(`[data-testid="${id}"]`));
        const cards = Array.from(root?.querySelectorAll('[data-testid="arena-fighter-card"]') || []).map(
          (el) => ({
            unitId: el.getAttribute('data-unit-id') || '',
            side: el.getAttribute('data-side') || '',
            hp: Number(el.getAttribute('data-hp')),
            maxHp: Number(el.getAttribute('data-max-hp')),
            text: text(el),
          })
        );
        return {
          rootShow: root?.getAttribute('data-arena-show'),
          elapsed: Number(root?.getAttribute('data-arena-elapsed') ?? -1),
          cards,
          rail: present('arena-fighter-rail'),
          liveBook: present('arena-live-book'),
          endTurn: Boolean(document.querySelector('[data-testid="combat-end-turn"]')),
          endTurnButton: Boolean(root?.querySelector('[data-testid="combat-end-turn"]')),
          abilities: root?.querySelectorAll('[data-testid^="combat-ability-"]').length ?? -1,
          tiles: root?.querySelectorAll('[data-testid^="combat-tile-"]').length ?? -1,
          move: Boolean(root?.querySelector('[data-testid="combat-move-btn"]')),
          bodyHasEndTurn: /\bEnd Turn\b/i.test(document.body.innerText || ''),
          surfaces: [
            'combat-arena-3d',
            'barker-box',
            'crowd-meter',
            'crowd-demand',
            'crowd-demand-label',
            'crowd-demand-progress',
            'arena-career',
            'arena-career-title',
            'arena-envoys',
          ].map((id) => ({ id, present: present(id) })),
          demandText: text(document.querySelector('[data-testid="crowd-demand"]')),
        };
      });

      for (const surface of show.surfaces) {
        assert.equal(surface.present, true, `missing arena surface: ${surface.id}`);
      }
      const envoyCount = await driver.cdp.evaluate(() =>
        Number(document.querySelector('[data-testid="arena-envoys"]')?.getAttribute('data-envoy-count') ?? -1)
      );
      assert.ok(envoyCount > 0, `the World in the Stands should seat at least one envoy (got ${envoyCount})`);
      assert.equal(show.rootShow, 'live', 'the arena root should advertise a live arena show');
      assert.equal(show.rail, true, 'arena-fighter-rail did not render');
      assert.equal(show.liveBook, true, 'arena-live-book did not render');
      assert.ok(
        Number.isFinite(show.elapsed) && show.elapsed >= 0,
        `data-arena-elapsed should be a number (got ${show.elapsed})`
      );

      assert.equal(show.endTurnButton, false, 'watch-only arena shows must not render an End Turn button');
      assert.equal(show.endTurn, false, 'watch-only arena shows must not render a combat-end-turn control');
      assert.equal(show.abilities, 0, 'watch-only arena shows must hide ability buttons');
      assert.equal(show.tiles, 0, 'watch-only arena shows must hide the tactical tile radar');
      assert.equal(show.move, false, 'watch-only arena shows must hide the move control');
      assert.equal(show.bodyHasEndTurn, false, 'the page must not offer an End Turn action during an arena show');

      assert.ok(show.cards.length >= 2, `the fighter rail should list the fighters (got ${show.cards.length})`);
      const sides = new Set(show.cards.map((card) => card.side));
      assert.ok(sides.has('house'), 'the fighter rail should list house fighters');
      assert.ok(sides.has('enemy'), 'the fighter rail should list enemy fighters');
      for (const card of show.cards) {
        assert.ok(card.unitId.length > 0, 'each fighter card should carry data-unit-id');
        assert.ok(card.maxHp > 0, `fighter ${card.unitId} should carry a positive data-max-hp`);
        assert.ok(
          Number.isFinite(card.hp) && card.hp >= 0 && card.hp <= card.maxHp,
          `fighter ${card.unitId} has an impossible hp/max-hp pair (${card.hp}/${card.maxHp})`
        );
        assert.ok(card.text.length > 8, `fighter card ${card.unitId} should render its name, weapon and HP`);
      }
      assert.ok(
        show.cards.some((card) => /Gladius|Scutum|Trident|Claws|Fangs|Barding|Maul|Spear|Blade/i.test(card.text)),
        'fighter cards should name their weapons'
      );
      assert.ok(show.demandText.length > 10, 'crowd demand banner should render text');

      // --- Wave 9: live Imperial Box inset + Imperator/Crowd camera presets --
      // The stage is measured at the default 1440×900 viewport: the overlay
      // must be an actual, on-screen 284×152 frame at the stage's bottom-right,
      // labelled exactly IMPERIAL BOX · LIVE, and never intercept orbit input.
      const wave9Live = await readArenaWave9Surface(driver, { scroll: true });
      assertImperialInsetVisible(wave9Live, 'LA-01 live 1440x900 arena show');
      assert.equal(wave9Live.camera.imperatorButton, true, 'camera-preset-imperator should exist during an arena show');
      assert.equal(wave9Live.camera.crowdButton, true, 'camera-preset-crowd should exist during an arena show');
      assert.equal(
        wave9Live.camera.buttonLabels.find((entry) => entry.id === 'imperator')?.label,
        'Imperator',
        'the arena camera bar should label the Imperator preset'
      );
      assert.equal(
        wave9Live.camera.buttonLabels.find((entry) => entry.id === 'crowd')?.label,
        'Crowd',
        'the arena camera bar should label the Crowd preset'
      );
      assert.equal(wave9Live.camera.action, 'true', 'a fresh arena show should arm the Action camera');
      assert.equal(wave9Live.camera.imperator, 'false', 'Imperator should not start active');
      assert.equal(wave9Live.camera.crowd, 'false', 'Crowd should not start active');

      // --- Wave 10: the Mob Momentum strip (outside the 3D stage) ----------
      // A live arena show always carries the numeric momentum state plus the
      // inactive rules copy; no stage surge pill is mounted before the mob
      // rises. The strip is a real on-screen box, not just DOM text.
      const momentumLive = await readArenaMomentumSurface(driver, { scroll: true });
      assertArenaMomentumStrip(momentumLive, 'LA-01 live arena show');
      assert.equal(momentumLive.raw.finished, 'false', 'a fresh arena show should not be finished');
      assert.equal(momentumLive.raw.surge, 'false', 'a fresh arena show should start outside a Crowd Surge');
      assert.equal(momentumLive.raw.surgeCount, '0', 'a fresh arena show should start with zero surges');
      assert.match(momentumLive.text, /Enemy falls \+55/i, 'the inactive momentum strip should explain the enemy-fall gain');
      assert.match(momentumLive.text, /house combos \+15/i, 'the inactive momentum strip should explain the combo gain');
      assert.match(momentumLive.text, /house falls cost 25/i, 'the inactive momentum strip should explain the house-fall loss');
      assert.equal(momentumLive.pill.exists, false, 'no stage CROWD SURGE pill should mount before any surge');
      assert.equal(momentumLive.stageHud.crowdMeterVisible, true, 'the Action view should show the live stage crowd meter');
      assert.equal(momentumLive.activePresets.includes('action'), true, 'the live momentum check should run in the Action view');

      await clickCameraPreset(driver, 'imperator');
      await driver.waitFor(
        () => {
          const active = (id) =>
            document.querySelector(`[data-testid="camera-preset-${id}"]`)?.getAttribute('data-active');
          return active('imperator') === 'true' && active('action') === 'false' && active('crowd') === 'false';
        },
        3000,
        20,
        'selecting the Imperator camera did not toggle data-active off Action and onto Imperator'
      );
      // Wave 10 clean shot: the dedicated Imperator cut hides the stage HUD
      // (crowd meter + barker box) but the momentum strip lives outside the
      // stage and must stay visible with its numeric engine state intact.
      const momentumImperator = await readArenaMomentumSurface(driver, { scroll: true });
      assertArenaMomentumStrip(momentumImperator, 'LA-01 Imperator clean shot');
      assert.equal(momentumImperator.stageHud.crowdMeterVisible, false, 'the Imperator clean shot must hide the stage crowd meter');
      assert.equal(momentumImperator.stageHud.crowdMeterVisibility, 'hidden', 'the hidden crowd meter should be visibility:hidden');
      assert.equal(momentumImperator.stageHud.barkerVisible, false, 'the Imperator clean shot must hide the stage Barker box');
      assert.equal(momentumImperator.pill.exists, false, 'no stage CROWD SURGE pill should render in the dedicated clean shot');
      assert.equal(momentumImperator.activePresets.includes('imperator'), true, 'Imperator should still be the active preset');

      // The compositor PNG is the ground truth that the main WebGL frame (not
      // just the DOM) is alive after switching camera.
      await sleep(400);
      const imperatorFrame = await captureNonBlankArenaCanvas(driver, 'LA-01 Imperator camera');
      const afterImperator = await readArenaWave9Surface(driver);
      assert.equal(afterImperator.camera.imperator, 'true', 'Imperator should stay active after its frame is captured');
      assert.equal(afterImperator.camera.action, 'false', 'Action should stay unset after selecting Imperator');
      assert.equal(afterImperator.insetExists, true, 'the Imperial inset should survive a camera preset switch');

      await clickCameraPreset(driver, 'crowd');
      await driver.waitFor(
        () => {
          const active = (id) =>
            document.querySelector(`[data-testid="camera-preset-${id}"]`)?.getAttribute('data-active');
          return active('crowd') === 'true' && active('imperator') === 'false' && active('action') === 'false';
        },
        3000,
        20,
        'selecting the Crowd camera did not toggle data-active off Imperator and onto Crowd'
      );
      const afterCrowd = await readArenaWave9Surface(driver);
      assert.equal(afterCrowd.camera.crowd, 'true', 'Crowd should be the active preset after its click');
      assert.equal(afterCrowd.camera.action, 'false', 'Action should remain unset while Crowd is active');
      assert.equal(afterCrowd.camera.imperator, 'false', 'Imperator should be unset while Crowd is active');
      assert.equal(afterCrowd.insetExists, true, 'the Imperial inset should survive selecting Crowd');
      // Wave 9 keeps v2 camera prefs: choosing Crowd must persist the preset
      // (the hook the arena UI reads back on the next show).
      await driver.waitFor(
        (key) => {
          try {
            return JSON.parse(localStorage.getItem(key) || '{}').preset === 'crowd';
          } catch {
            return false;
          }
        },
        2000,
        25,
        'selecting the Crowd camera did not persist lex_atlantis_arena_prefs_v2.preset = crowd',
        ['lex_atlantis_arena_prefs_v2']
      );

      // No input from here on: the real-time clock must advance on its own.
      const elapsedBefore = await driver.cdp.evaluate(() =>
        Number(document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-elapsed') ?? -1)
      );
      await driver.waitFor(
        (started) =>
          Number(document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-elapsed') ?? -1) >=
          started + 150,
        6000,
        40,
        'data-arena-elapsed did not advance automatically without input',
        [elapsedBefore]
      );

      await driver.clearErrorsAndAssertClean('LA-01');
    },
  });

  register({
    id: 'LA-02',
    tier: 1,
    feature: 'LA',
    track: 'living_arena',
    name: 'Advancing cycles generates a dispatch; the inbox opens and resolves a response',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      const badgePresent = await driver.cdp.evaluate(() =>
        Boolean(document.querySelector('[data-testid="hud-world-inbox-btn"]'))
      );
      assert.equal(badgePresent, true, 'hegemon HUD should expose the Dispatches button');

      let pending = 0;
      for (let i = 0; i < 6 && pending === 0; i += 1) {
        await driver.clickSelector('[data-testid="hud-advance-cycle-btn"]');
        await sleep(220);
        await dismissTransientModals(driver);
        await sleep(160);
        pending = await driver.cdp.evaluate(() =>
          Number(
            document.querySelector('[data-testid="hud-world-inbox-count"]')?.getAttribute('data-count') ?? 0
          )
        );
      }
      assert.ok(pending > 0, 'the living world should generate at least one pending dispatch');

      await driver.clickSelector('[data-testid="hud-world-inbox-btn"]');
      await driver.waitFor(
        () => Boolean(document.querySelector('[data-testid="world-inbox"]')),
        4000,
        40,
        'dispatch inbox did not open'
      );

      const before = await driver.cdp.evaluate(() => ({
        cards: document.querySelectorAll('[data-testid="world-dispatch-card"]').length,
        empty: Boolean(document.querySelector('[data-testid="world-dispatch-empty"]')),
      }));
      assert.ok(before.cards > 0, 'inbox should list at least one dispatch card');
      assert.equal(before.empty, false, 'inbox should not show the empty state while pending');

      const responseClick = await driver.cdp.evaluate(() => {
        const buttons = Array.from(
          document.querySelectorAll('[data-testid^="world-dispatch-response-"]')
        ).filter((b) => !b.disabled);
        const first = buttons[0];
        if (!first) return null;
        const testId = first.getAttribute('data-testid');
        const label = (first.textContent || '').trim().slice(0, 60);
        first.click();
        return { testId, label };
      });
      assert.ok(responseClick, 'a pending dispatch should offer an enabled response');
      await sleep(500);
      await dismissTransientModals(driver);

      const after = await driver.cdp.evaluate(() => ({
        inboxOpen: Boolean(document.querySelector('[data-testid="world-inbox"]')),
        cards: document.querySelectorAll('[data-testid="world-dispatch-card"]').length,
        empty: Boolean(document.querySelector('[data-testid="world-dispatch-empty"]')),
        pending: Number(
          document.querySelector('[data-testid="hud-world-inbox-count"]')?.getAttribute('data-count') ?? 0
        ),
      }));
      // The response either removed the card or launched a bout and closed the inbox.
      assert.ok(
        !after.inboxOpen || after.cards < before.cards || after.empty,
        `resolving a dispatch should consume it (before ${before.cards}, after ${after.cards})`
      );
      if (after.inboxOpen) {
        await driver.clickSelector('[data-testid="world-inbox-close"]');
      }

      await driver.clearErrorsAndAssertClean('LA-02');
    },
  });

  register({
    id: 'LA-03',
    tier: 1,
    feature: 'LA',
    track: 'living_arena',
    name: "Champion's Court: an accepted arena challenge brands the named champion and shows the banner",
    async run(driver) {
      const championName = 'Cassius the Unbroken';
      await driver.resetAndBoot('?autostart=1');
      await dismissTransientModals(driver);

      // Let the boot-time autosave debounce settle before rewriting its payload.
      await sleep(900);
      // Seed one accepted arena_challenge into the autosave, then load it via the
      // real Save & Load drawer (no manual save-slot click needed).
      let seeded = 'not seeded';
      for (let attempt = 0; attempt < 25 && seeded !== 'ok'; attempt += 1) {
        seeded = await driver.cdp.evaluate((challengerNameIn) => {
        const key = 'lex_atlantis_imperium_slots_v2';
        const raw = localStorage.getItem(key);
        if (!raw) return 'no archive';
        const archive = JSON.parse(raw);
        const campaign = archive?.autosave?.payload?.campaign;
        if (!campaign) return 'no autosave campaign';
        const lw = campaign.livingWorld || {
          version: 1,
          seq: 0,
          dispatches: [],
          history: [],
          relations: [],
          bonds: [],
          lastStepCycle: 0,
        };
        const id = 'wd_e2e_champion';
        if (!lw.dispatches.some((d) => d.id === id)) {
          lw.dispatches = [
            {
              id,
              cycle: campaign.cycle || 1,
              expiresCycle: (campaign.cycle || 1) + 5,
              seq: 1,
              source: 'character',
              actorId: 'e2e_champion',
              actorName: challengerNameIn,
              title: 'A champion calls out the throne',
              body: 'The sand awaits an answer.',
              participants: [
                { kind: 'agent', id: 'e2e_champion', name: challengerNameIn, role: 'actor' },
              ],
              responses: [
                {
                  id: 'accept',
                  label: 'Enter the sand',
                  hint: 'Free · opens a real bout',
                  requiresDinarii: 0,
                  effects: {},
                  outcomeText: 'Accepted.',
                },
                {
                  id: 'refuse',
                  label: 'Refuse',
                  hint: 'Free',
                  requiresDinarii: 0,
                  effects: {},
                  outcomeText: 'Refused.',
                },
              ],
              status: 'accepted',
              chosenResponseId: 'accept',
              resolvedCycle: null,
              consequenceNote: null,
              chainId: null,
              linkedMissionId: null,
              linkedRouteIds: [],
              seed: 7,
              kind: 'arena_challenge',
              payload: {
                challengerAgentId: null,
                challengerName: challengerNameIn,
                target: 'player',
                stakes: 'purse',
                category: 'beast_venatio',
              },
            },
            ...(lw.dispatches || []),
          ].slice(0, 8);
          lw.seq = Math.max(Number(lw.seq) || 0, 1);
        }
        campaign.livingWorld = lw;
        localStorage.setItem(key, JSON.stringify(archive));
        return 'ok';
        }, championName);
        if (seeded !== 'ok') await sleep(200);
      }
      assert.equal(
        seeded,
        'ok',
        `the accepted challenge fixture must be seeded into the saved campaign (got: ${seeded})`
      );

      await driver.clickButton(/^Save$/i);
      await driver.waitFor(
        () =>
          Array.from(document.querySelectorAll('[role="dialog"] button')).some((b) =>
            /^Load Autosave$/i.test((b.textContent || '').trim())
          ),
        4000,
        25,
        'save dialog did not offer Load Autosave'
      );
      await driver.clickButton(/^Load Autosave$/i, '[role="dialog"]');
      await driver.waitFor(
        () => !document.querySelector('[role="dialog"]'),
        4000,
        25,
        'save dialog did not close after Load Autosave'
      );
      await sleep(250);
      await dismissTransientModals(driver);

      await driver.clickSelector('[data-testid="hud-world-inbox-btn"]');
      await driver.waitFor(
        () => Boolean(document.querySelector('[data-testid="world-inbox"]')),
        4000,
        40,
        'dispatch inbox did not open'
      );
      // The accepted challenge is a court (character) dispatch — open that tab.
      if (await driver.clickSelector('[data-testid="world-dispatch-tab-character"]').catch(() => false)) {
        await sleep(150);
      }
      await driver.waitFor(
        () => Boolean(document.querySelector('[data-testid="world-dispatch-enter-sand"]')),
        5000,
        40,
        'accepted challenge did not offer Enter the sand'
      );
      await driver.clickSelector('[data-testid="world-dispatch-enter-sand"]');
      await driver.waitForCombatArenaReady();
      await driver.waitFor(
        () => Boolean(document.querySelector('[data-testid="champion-court-banner"]')),
        6000,
        40,
        "Champion's Court banner did not mount"
      );
      const court = await driver.cdp.evaluate(() => {
        const banner = document.querySelector('[data-testid="champion-court-banner"]');
        return {
          text: banner?.textContent || '',
          bodyHasName: document.body.innerText.includes('Cassius the Unbroken'),
        };
      });
      assert.ok(
        court.text.includes('Cassius the Unbroken'),
        `banner should name the challenger (got: ${court.text.slice(0, 120)})`
      );
      assert.ok(/Champion/.test(court.text), "banner should read Champion's Court");
      assert.ok(/purse/i.test(court.text), 'banner should name the declared stake');
      assert.equal(court.bodyHasName, true, 'the named champion should appear in the bout UI');

      await driver.clearErrorsAndAssertClean('LA-03');
    },
  });

  register({
    id: 'LA-04',
    tier: 1,
    feature: 'LA',
    track: 'living_arena',
    name: 'Ludus Magni board at hegemon: proclaim, four rivals, patron cards, scoring text and no narrow-viewport overflow',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await dismissTransientModals(driver);
      await openArenaTabAndBoard(driver);
      const phase = await ensureArenaSeasonOpen(driver);
      assert.equal(phase, 'programme', `a freshly proclaimed season should be in programme (got ${phase})`);

      const board = await driver.cdp.evaluate(() => {
        const root = document.querySelector('[data-testid="arena-season-board"]');
        const text = (el) => (el?.textContent || '').replace(/\s+/g, ' ').trim();
        const rivals = Array.from(root.querySelectorAll('[data-testid^="arena-rival-row-"]'));
        const cards = Array.from(root.querySelectorAll('[data-testid="arena-patron-card"]'));
        return {
          headerText: text(root.querySelector('[data-testid="arena-season-header"]')),
          rivalIds: rivals.map((r) => r.getAttribute('data-testid') || ''),
          rivalWins: rivals.map((r) => r.getAttribute('data-wins')),
          rivalLaurels: rivals.map((r) => r.getAttribute('data-laurels')),
          rivalTexts: rivals.map((r) => text(r)),
          cards: cards.map((c) => ({
            id: c.getAttribute('data-request-id') || '',
            status: c.getAttribute('data-status') || '',
            rivalId: c.getAttribute('data-rival-id') || '',
            text: text(c),
            stageButtons: Array.from(c.querySelectorAll('[data-testid="arena-patron-stage"]')).map((b) => ({
              id: b.getAttribute('data-request-id') || '',
              disabled: Boolean(b.disabled),
              title: b.getAttribute('title') || '',
              text: text(b),
            })),
          })),
          stageButtons: Array.from(document.querySelectorAll('[data-testid="arena-patron-stage"]')).map(
            (b) => ({ id: b.getAttribute('data-request-id') || '', disabled: Boolean(b.disabled) })
          ),
          finaleReason: text(root.querySelector('[data-testid="arena-finale-reason"]')),
          finaleButton: Boolean(root.querySelector('[data-testid="arena-finale-btn"]')),
          honours: Boolean(root.querySelector('[data-testid="arena-season-honours"]')),
          laurels: root.querySelector('[data-testid="arena-laurels"]')?.getAttribute('data-laurels'),
          recap: Boolean(root.querySelector('[data-testid="arena-season-recap"]')),
        };
      });

      assert.match(board.headerText, /Ludus Magni/, 'board header should title the Ludus Magni');
      assert.match(board.headerText, /Season\s+1/, 'board header should name the season number');
      assert.match(board.headerText, /Round\s+1\s+of\s+3/, 'board header should show round 1 of 3');
      assert.match(board.headerText, /Laurels/, 'board header should show the live laurel count');
      assert.match(board.headerText, /Rank/, 'board header should show the player rank');
      assert.ok(board.headerText.length > 40, 'board header should carry the next-step sentence');

      assert.equal(board.rivalIds.length, 4, `the season should list four rivals (got ${board.rivalIds.length})`);
      assert.equal(new Set(board.rivalIds).size, 4, 'each rival row should have a unique test id');
      for (const id of board.rivalIds) {
        assert.match(id, /^arena-rival-row-.+/, `rival row test id should be arena-rival-row-<id> (got ${id})`);
      }
      board.rivalWins.forEach((wins, index) => {
        assert.ok(wins !== null && Number.isFinite(Number(wins)) && Number(wins) >= 0, `rival #${index} is missing numeric data-wins`);
      });
      board.rivalLaurels.forEach((laurels, index) => {
        assert.ok(laurels !== null && Number.isFinite(Number(laurels)) && Number(laurels) >= 0, `rival #${index} is missing numeric data-laurels`);
      });
      board.rivalTexts.forEach((text, index) => {
        assert.ok(text.length > 10, `rival #${index} row should render its champion details`);
      });

      assert.ok(board.cards.length >= 2, `the open season should post patron cards (got ${board.cards.length})`);
      for (const card of board.cards) {
        assert.ok(card.id.length > 0, 'each patron card should carry data-request-id');
        assert.ok(card.rivalId.length > 0, 'each patron card should name a headliner rival');
        assert.match(card.text, /Pay\s+\d+\s+DA/, 'patron card should show its pay');
        assert.match(card.text, /Favor/, 'patron card should show favor gain/loss');
        assert.match(card.text, /Stipend/, 'patron card should show the stipend');
        assert.match(card.text, /Expires cycle/, 'patron card should show its expiry');
        assert.match(card.text, /Headliner:/, 'patron card should name its headliner');
        assert.match(card.text, /Vow:/, 'patron card should name its stipulation');
        assert.equal(card.stageButtons.length, 1, 'each patron card should have one stage button');
        assert.equal(card.stageButtons[0].id, card.id, 'stage button should target its own request id');
        assert.match(card.stageButtons[0].text, /Stage the patron's card/i, 'stage button should carry the expected label');
        assert.ok(card.stageButtons[0].title.length > 0, 'stage button should expose a title reason/tooltip');
      }
      const enabledStages = board.stageButtons.filter((b) => !b.disabled);
      assert.ok(enabledStages.length >= 1, 'a fresh programme should offer at least one stageable patron card');

      assert.match(board.finaleReason, /top two/i, 'programme phase should explain the top-two Grand Munus qualification');
      assert.match(board.finaleReason, /Grand Munus/, 'programme phase should name the Grand Munus');
      assert.equal(board.finaleButton, false, 'the finale button should not show during the programme');
      assert.equal(board.honours, true, 'the honours strip should be present');
      assert.equal(String(board.laurels), '0', 'a fresh season should start at 0 laurels');
      assert.equal(board.recap, false, 'a fresh season should not show a recap');

      let narrow = null;
      try {
        // Use desktop-style emulation here: with mobile:true Chrome shrink-to-fits
        // the page around its (pre-existing) overflowing fixed HUD, so
        // window.innerWidth becomes 569 and never reports 375. mobile:false gives
        // the real 375x667 layout viewport for the board's own overflow checks.
        await driver.cdp.send('Emulation.setDeviceMetricsOverride', {
          width: 375,
          height: 667,
          deviceScaleFactor: 1,
          mobile: false,
        });
        // The override is acknowledged before the page has actually resized;
        // wait for the 375px layout instead of racing a fixed sleep.
        await driver.waitFor(
          () => window.innerWidth === 375 && window.innerHeight === 667,
          5000,
          25,
          'the 375x667 device metrics override never applied to the page'
        );
        await sleep(120);
        narrow = await driver.cdp.evaluate(() => {
          const board = document.querySelector('[data-testid="arena-season-board"]');
          if (!board) return null;
          const vw = window.innerWidth;
          const rect = board.getBoundingClientRect();
          const overflowing = Array.from(board.querySelectorAll('*'))
            .filter((el) => {
              const r = el.getBoundingClientRect();
              return r.width > 0 && (r.left < -1 || r.right > vw + 1);
            })
            .slice(0, 5)
            .map((el) => ({
              tag: el.tagName,
              testid: el.getAttribute('data-testid') || '',
              right: Math.round(el.getBoundingClientRect().right),
            }));
          return {
            vw,
            docScrollWidth: document.documentElement.scrollWidth,
            bodyScrollWidth: document.body.scrollWidth,
            boardWidth: Math.round(rect.width),
            overflowing,
          };
        });
      } finally {
        await driver.cdp.send('Emulation.setDeviceMetricsOverride', {
          width: 1440,
          height: 900,
          deviceScaleFactor: 1,
          mobile: false,
        });
        await sleep(120);
      }
      assert.ok(narrow, 'the season board disappeared at the narrow viewport');
      assert.equal(narrow.vw, 375, 'the narrow viewport should be 375px wide');
      assert.ok(
        narrow.docScrollWidth <= narrow.vw + 1 && narrow.bodyScrollWidth <= narrow.vw + 1,
        `the Arena page overflows horizontally at 375px (document ${narrow.docScrollWidth}px, body ${narrow.bodyScrollWidth}px)`
      );
      assert.ok(narrow.boardWidth <= narrow.vw + 1, `the season board is wider than the 375px viewport (${narrow.boardWidth}px)`);
      assert.deepEqual(narrow.overflowing, [], `season board children overflow the 375px viewport: ${JSON.stringify(narrow.overflowing)}`);

      await driver.clearErrorsAndAssertClean('LA-04');
    },
  });

  register({
    id: 'LA-05',
    tier: 1,
    feature: 'LA',
    track: 'living_arena',
    name: 'Ludus Magni: patron card launches a stipulated rival bout; terminal-victory autosave settles onto the board once',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await dismissTransientModals(driver);
      await openArenaTabAndBoard(driver);
      const phase = await ensureArenaSeasonOpen(driver);
      assert.equal(phase, 'programme', `a freshly proclaimed season should be in programme (got ${phase})`);

      const card = await driver.cdp.evaluate(() => {
        const btn = document.querySelector('[data-testid="arena-patron-stage"]:not([disabled])');
        if (!btn) return null;
        const host = btn.closest('[data-testid="arena-patron-card"]');
        const rivalId = host?.getAttribute('data-rival-id') || '';
        const row = rivalId ? document.querySelector(`[data-testid="arena-rival-row-${rivalId}"]`) : null;
        return {
          requestId: btn.getAttribute('data-request-id') || '',
          rivalId,
          rivalName: (row?.querySelector('.font-display')?.textContent || '').trim(),
          cardText: (host?.textContent || '').replace(/\s+/g, ' ').trim(),
        };
      });
      assert.ok(card?.requestId, 'no enabled patron card was available to stage');
      assert.ok(card.rivalId, 'the patron card should name a headliner rival');
      assert.match(card.cardText, /Headliner:/, 'patron card should name its headliner');
      assert.match(card.cardText, /Vow:/, 'patron card should name its stipulation');

      // Activate the card through its own click handler: the pointer path does a
      // scrollIntoView + repaint of the long Arena page that SwiftShader charges
      // several seconds for, and this test only needs the resulting bout state.
      const stagedClick = await driver.cdp.evaluate((id) => {
        const btn = Array.from(document.querySelectorAll('[data-testid="arena-patron-stage"]')).find(
          (b) => b.getAttribute('data-request-id') === id
        );
        if (!btn) return 'not-found';
        if (btn.disabled) return 'disabled';
        btn.click();
        return 'clicked';
      }, card.requestId);
      assert.equal(stagedClick, 'clicked', `patron stage button ${card.requestId} could not be activated (${stagedClick})`);
      // Wave 7: the staged card is now a real-time show. Hold its clock with the
      // show's own Pause control as soon as the show DOM mounts (the SwiftShader
      // canvas first paint is slow and this test only needs the show state), then
      // inspect and rewrite the staged autosave into the terminal fixture.
      await driver.pauseArenaShow();

      const staged = await driver.waitFor(
        (key, requestId) => {
          const raw = localStorage.getItem(key);
          if (!raw) return null;
          let archive;
          try {
            archive = JSON.parse(raw);
          } catch {
            return null;
          }
          const payload = archive?.autosave?.payload;
          const combat = payload?.combat;
          const campaign = payload?.campaign;
          if (!combat || !campaign) return null;
          if (!combat.arenaSeasonCard || !combat.arenaStipulation || !combat.arenaOpponent) return null;
          if (combat.arenaSeasonCard.kind !== 'patron') return null;
          if (combat.arenaSeasonCard.patronRequestId !== requestId) return null;
          const request = (campaign.arenaSeason?.patronRequests || []).find((r) => r.id === requestId);
          if (!request || request.status !== 'staged') return null;
          return {
            kind: combat.arenaSeasonCard.kind,
            opponentName: combat.arenaOpponent.name,
            rivalId: combat.arenaOpponent.rivalId,
            finale: combat.arenaOpponent.finale === true,
            stipulationId: combat.arenaStipulation,
            requestStipulationId: request.stipulationId,
            condition: request.condition,
            phase: combat.phase,
            theater: payload.theater,
          };
        },
        9000,
        120,
        'autosave never captured the staged patron card',
        [SAVE_STORAGE_KEY, card.requestId]
      );
      assert.equal(staged.kind, 'patron', 'the launched card should be a patron card');
      assert.equal(staged.rivalId, card.rivalId, 'the launched rival should be the card headliner');
      assert.equal(staged.opponentName, card.rivalName, 'the launched rival should be the board headliner');
      assert.equal(staged.stipulationId, staged.requestStipulationId, 'the patron card vow should shape the bout');
      assert.equal(staged.finale, false, 'a patron card is not the Grand Munus');
      assert.equal(staged.theater, 'combat', 'staging should enter the combat theater');
      const stipulationLabel = STIPULATION_LABELS[staged.stipulationId];
      assert.ok(stipulationLabel, `unexpected stipulation id: ${staged.stipulationId}`);

      const banners = await driver.cdp.evaluate(() => {
        const stip = document.querySelector('[data-testid="arena-stipulation-banner"]');
        const rival = document.querySelector('[data-testid="arena-rival-banner"]');
        return {
          stipText: (stip?.textContent || '').replace(/\s+/g, ' ').trim(),
          stipId: stip?.getAttribute('data-stipulation-id') ?? null,
          rivalText: (rival?.textContent || '').replace(/\s+/g, ' ').trim(),
          rivalId: rival?.getAttribute('data-rival-id') ?? null,
          finale: rival?.getAttribute('data-finale') ?? null,
        };
      });
      assert.ok(banners.stipText.length > 0, 'arena-stipulation-banner did not render');
      assert.ok(banners.rivalText.length > 0, 'arena-rival-banner did not render');
      assert.equal(banners.stipId, staged.stipulationId, 'stipulation banner should carry the applied vow id');
      assert.equal(banners.rivalId, card.rivalId, 'rival banner should carry the headliner rival id');
      assert.equal(banners.finale, 'false', 'rival banner should mark a patron card as not the finale');
      assert.ok(banners.stipText.includes(stipulationLabel), `stipulation banner should name ${stipulationLabel}: ${banners.stipText}`);
      assert.ok(banners.rivalText.includes(staged.opponentName), `rival banner should name ${staged.opponentName}: ${banners.rivalText}`);

      // Rewrite the staged autosave into a terminal victory: enemies dead, a
      // maxed spectacle legacy score, a short decisive bout, and a crowd demand
      // that is satisfied by the same numbers. Card metadata stays untouched.
      const injected = await driver.cdp.evaluate((key) => {
        const raw = localStorage.getItem(key);
        if (!raw) return { ok: false, reason: 'no archive' };
        const archive = JSON.parse(raw);
        const payload = archive?.autosave?.payload;
        const combat = payload?.combat;
        if (!combat) return { ok: false, reason: 'no combat in autosave' };
        const enemies = (combat.units || []).filter((u) => u && u.faction === 'enemy');
        combat.phase = 'victory';
        combat.turn = 2;
        if (combat.arenaShow) {
          // Real-time show: the terminal fixture must also close the live runtime,
          // otherwise the UI would still call this show live.
          combat.arenaShow.finished = true;
          combat.arenaShow.elapsedMs = Math.max(Number(combat.arenaShow.elapsedMs) || 0, 5400);
        }
        combat.enemiesDefeated = Math.max(3, Number(combat.enemiesDefeated) || 0, enemies.length);
        combat.combosTriggered = Math.max(8, Number(combat.combosTriggered) || 0);
        combat.units = (combat.units || []).map((u) =>
          u && u.faction === 'enemy' ? { ...u, hp: 0, ap: 0 } : u
        );
        let demandKind = combat.crowdDemand?.kind ?? null;
        // The only demand this fixture cannot satisfy by numbers or combos is a
        // loosed beast; rewrite that one to the kill-count demand instead.
        if (demandKind === 'beast') {
          combat.crowdDemand = {
            ...combat.crowdDemand,
            kind: 'butcher',
            label: "Butcher's Toll",
            line: 'Two bodies on the sand.',
          };
          demandKind = 'butcher';
        }
        payload.theater = 'combat';
        localStorage.setItem(key, JSON.stringify(archive));
        return {
          ok: true,
          phase: combat.phase,
          showFinished: Boolean(combat.arenaShow?.finished),
          enemyCount: enemies.length,
          deadEnemies: combat.units.filter((u) => u && u.faction === 'enemy' && u.hp <= 0).length,
          enemiesDefeated: combat.enemiesDefeated,
          demandKind,
          cardKind: combat.arenaSeasonCard?.kind ?? null,
          rivalId: combat.arenaOpponent?.rivalId ?? null,
          stipulationId: combat.arenaStipulation ?? null,
        };
      }, SAVE_STORAGE_KEY);
      assert.equal(injected.ok, true, `victory injection failed: ${injected.reason}`);
      assert.equal(injected.phase, 'victory', 'injected fixture should be terminal victory');
      assert.equal(injected.showFinished, true, 'the injected terminal fixture must finish the real-time arena show');
      assert.ok(injected.enemyCount > 0, 'staged bout had no enemy units to kill');
      assert.equal(injected.deadEnemies, injected.enemyCount, 'every enemy should be dead in the terminal fixture');
      assert.ok(injected.enemiesDefeated >= injected.enemyCount, 'enemiesDefeated should cover the dead enemies');
      assert.equal(injected.cardKind, 'patron', 'injection must keep the patron card metadata');
      assert.equal(injected.rivalId, card.rivalId, 'injection must keep the rival metadata');
      assert.equal(injected.stipulationId, staged.stipulationId, 'injection must keep the stipulation metadata');
      assert.ok(injected.demandKind, 'staged bout should carry a crowd demand');

      // The real Save & Load drawer -> Load Autosave path. Wave 7 arena shows are
      // a fixed z-70 overlay over the HUD and the z-50 Save & Load modal, so the
      // real Save / Load Autosave buttons are activated through their own click
      // handlers instead of pointer hit-testing the covered controls.
      await driver.activateButtonByText(/^Save$/i);
      const saveModalSelector = '[aria-labelledby="save-load-modal-title"]';
      await driver.waitFor(
        () => Boolean(document.querySelector('[aria-labelledby="save-load-modal-title"]')),
        4000,
        25,
        'save dialog did not open'
      );
      await driver.waitFor(
        () =>
          Array.from(document.querySelectorAll('[aria-labelledby="save-load-modal-title"] button')).some((b) =>
            /^Load Autosave$/i.test((b.textContent || '').trim())
          ),
        4000,
        25,
        'save dialog did not offer Load Autosave'
      );
      await driver.activateButtonByText(/^Load Autosave$/i, saveModalSelector);
      await driver.waitFor(
        () => !document.querySelector('[aria-labelledby="save-load-modal-title"]'),
        4000,
        25,
        'save dialog did not close after Load Autosave'
      );
      await driver.waitFor(
        () => {
          const root = document.querySelector('[data-testid="combat-arena-3d"]');
          return (
            Boolean(root) &&
            root.getAttribute('data-combat-phase') === 'victory' &&
            Boolean(document.querySelector('[data-testid="combat-conclude"]'))
          );
        },
        8000,
        40,
        'loaded terminal autosave did not mount the victory card with combat-conclude'
      );

      const terminalBook = await driver.cdp.evaluate(() => {
        const book = document.querySelector('[data-testid="arena-live-book"]');
        const place = document.querySelector('[data-testid="arena-live-book-place"]');
        return {
          present: Boolean(book),
          open: book?.getAttribute('data-open') ?? null,
          finished: book?.getAttribute('data-finished') ?? null,
          placeDisabled: place ? Boolean(place.disabled) : null,
          placeTitle: place?.getAttribute('title') ?? '',
          endTurn: Boolean(document.querySelector('[data-testid="combat-end-turn"]')),
        };
      });
      assert.equal(terminalBook.present, true, 'a terminal arena show should still render its live book result panel');
      assert.equal(terminalBook.finished, 'true', 'a finished show should mark its live book finished');
      assert.equal(terminalBook.open, 'false', 'a finished show must close its live book to new tickets');
      assert.equal(terminalBook.placeDisabled, true, 'the live-book place button must be disabled once the show is over');
      assert.ok(terminalBook.placeTitle.length > 0, 'the closed live book should expose a reason on its disabled place button');
      assert.equal(terminalBook.endTurn, false, 'a terminal arena show must still not render an End Turn control');

      // Wave 9: the Imperial Box inset is part of every arena show, including
      // the terminal victory card that is about to settle and conclude.
      const terminalWave9 = await readArenaWave9Surface(driver, { scroll: true });
      assertImperialInsetVisible(terminalWave9, 'LA-05 terminal arena show');
      assert.equal(terminalWave9.rootPhase, 'victory', 'the terminal inset check should run on the victory card');

      // Wave 10: the momentum strip belongs to every arena show, including a
      // finished one — where it reads the settled copy with no active countdown
      // and no surge pill.
      const terminalMomentum = await readArenaMomentumSurface(driver, { scroll: true });
      assertArenaMomentumStrip(terminalMomentum, 'LA-05 terminal arena show');
      assert.equal(terminalMomentum.raw.finished, 'true', 'the terminal momentum strip should know the show has finished');
      assert.equal(terminalMomentum.raw.surge, 'false', 'a finished show should not report an active Crowd Surge');
      assert.match(terminalMomentum.text, /The sand has settled/i, 'a finished show should show the settled momentum copy');
      assert.doesNotMatch(terminalMomentum.text, /CROWD SURGE ACTIVE/i, 'a finished show must not show an active surge countdown');
      assert.equal(terminalMomentum.pill.exists, false, 'a finished show should not mount the stage CROWD SURGE pill');

      const beforeSettle = await driver.cdp.evaluate(
        (key, requestId) => {
          const archive = JSON.parse(localStorage.getItem(key) || '{}');
          const payload = archive?.autosave?.payload;
          const campaign = payload?.campaign;
          if (!campaign) return null;
          const request = (campaign.arenaSeason?.patronRequests || []).find((r) => r.id === requestId);
          return {
            dinarii: campaign.dinarii,
            laurels: campaign.arenaSeason?.laurels ?? null,
            status: request?.status ?? null,
            combatPhase: payload?.combat?.phase ?? null,
            lastResult: campaign.arenaSeason?.lastResult ?? null,
          };
        },
        SAVE_STORAGE_KEY,
        card.requestId
      );
      assert.ok(beforeSettle, 'could not read the loaded autosave campaign');
      assert.equal(beforeSettle.status, 'staged', `settlement has not run yet; patron should be staged (got ${beforeSettle.status})`);
      assert.equal(beforeSettle.combatPhase, 'victory', 'loaded combat should be in victory phase');

      // Short-screen check: the conclusive CTA must be scrollable into view at
      // 375x667 (a phone in portrait). Restore desktop metrics afterwards.
      let narrow = null;
      let narrowWave9 = null;
      try {
        // Use desktop-style emulation here: with mobile:true Chrome shrink-to-fits
        // the page around its (pre-existing) overflowing fixed HUD, so
        // window.innerWidth becomes 569 and never reports 375. mobile:false gives
        // the real 375x667 layout viewport for the board's own overflow checks.
        await driver.cdp.send('Emulation.setDeviceMetricsOverride', {
          width: 375,
          height: 667,
          deviceScaleFactor: 1,
          mobile: false,
        });
        // The override is acknowledged before the page has actually resized;
        // wait for the 375px layout instead of racing a fixed sleep.
        await driver.waitFor(
          () => window.innerWidth === 375 && window.innerHeight === 667,
          5000,
          25,
          'the 375x667 device metrics override never applied to the page'
        );
        await sleep(120);
        // Wave 9: below the 768px viewport threshold the Imperial Box overlay
        // (and its scissored WebGL viewport) must not render at all.
        narrowWave9 = await readArenaWave9Surface(driver);
        narrow = await driver.cdp.evaluate(() => {
          const el = document.querySelector('[data-testid="combat-conclude"]');
          if (!el) return null;
          el.scrollIntoView({ block: 'center', inline: 'nearest' });
          const r = el.getBoundingClientRect();
          return {
            vw: window.innerWidth,
            vh: window.innerHeight,
            top: r.top,
            bottom: r.bottom,
            left: r.left,
            right: r.right,
            label: (el.textContent || '').trim(),
          };
        });
      } finally {
        await driver.cdp.send('Emulation.setDeviceMetricsOverride', {
          width: 1440,
          height: 900,
          deviceScaleFactor: 1,
          mobile: false,
        });
        await sleep(120);
      }
      assert.ok(narrow, 'victory card did not expose combat-conclude at 375x667');
      assert.equal(narrow.vw, 375, 'the narrow viewport should be 375px wide');
      assert.equal(narrow.vh, 667, 'the narrow viewport should be 667px tall');
      assert.ok(
        narrow.top >= -1 && narrow.bottom <= narrow.vh + 1,
        `combat-conclude could not be scrolled into the 375x667 viewport (top ${narrow.top}, bottom ${narrow.bottom})`
      );
      assert.ok(narrow.right > 0 && narrow.left < narrow.vw, 'combat-conclude is outside the viewport horizontally');

      assert.ok(narrowWave9, 'could not read the Wave 9 arena surfaces at 375x667');
      assert.equal(narrowWave9.viewport.width, 375, 'the narrow Wave 9 check should run at a 375px viewport');
      assert.equal(
        insetIsHidden(narrowWave9),
        true,
        `the Imperial Box inset must be hidden below 768px (got ${JSON.stringify(narrowWave9.inset)})`
      );

      // Back on the 1440×900 viewport the inset must come back for the terminal show.
      const restoredWave9 = await readArenaWave9Surface(driver, { scroll: true });
      assertImperialInsetVisible(restoredWave9, 'LA-05 terminal arena show restored to 1440x900');

      // Conclude through the real CTA. The engine settles the patron purse,
      // stipend, laurels and recap; the UI returns to the Arena.
      await driver.clickSelector('[data-testid="combat-conclude"]');
      await driver.waitFor(
        () => !document.querySelector('[data-testid="combat-arena-3d"]'),
        6000,
        40,
        'combat did not close after conclude'
      );
      const insetAfterConclude = await driver.cdp.evaluate(() =>
        Boolean(document.querySelector('[data-testid="imperial-inset"]'))
      );
      assert.equal(
        insetAfterConclude,
        false,
        'the Imperial Box inset must unmount once the arena show is concluded'
      );
      await dismissTransientModals(driver);
      await openArenaTabAndBoard(driver);

      const settled = await driver.waitFor(
        (requestId) => {
          const board = document.querySelector('[data-testid="arena-season-board"]');
          if (!board) return null;
          const card = Array.from(board.querySelectorAll('[data-testid="arena-patron-card"]')).find(
            (c) => c.getAttribute('data-request-id') === requestId
          );
          const recap = board.querySelector('[data-testid="arena-season-recap"]');
          if (!card || card.getAttribute('data-status') !== 'met' || !recap) return null;
          return {
            status: card.getAttribute('data-status'),
            cardText: (card.textContent || '').replace(/\s+/g, ' ').trim(),
            laurels: Number(board.querySelector('[data-testid="arena-laurels"]')?.getAttribute('data-laurels')),
            recapTitle: (recap.querySelector('.font-display')?.textContent || '').trim(),
            recapText: (recap.textContent || '').replace(/\s+/g, ' ').trim(),
            headerText: (board.querySelector('[data-testid="arena-season-header"]')?.textContent || '')
              .replace(/\s+/g, ' ')
              .trim(),
          };
        },
        5000,
        60,
        'the board did not show the settled patron card with recap and updated laurels',
        [card.requestId]
      );
      assert.equal(settled.status, 'met', 'the injected victory should settle the patron card as met');
      assert.ok(
        Number.isFinite(settled.laurels) && settled.laurels > Number(beforeSettle.laurels ?? 0),
        `laurels should rise after settlement (before ${beforeSettle.laurels}, after ${settled.laurels})`
      );
      assert.ok(
        settled.recapTitle.includes("Patron's card answered"),
        `recap should title the patron result, got "${settled.recapTitle}"`
      );
      assert.ok(/Victory on the sand/.test(settled.recapText), `recap should narrate the victory: ${settled.recapText}`);
      assert.ok(
        settled.recapText.includes(staged.opponentName),
        `recap should name the rival ${staged.opponentName}: ${settled.recapText}`
      );
      assert.ok(settled.cardText.includes('Met'), 'settled patron card should read Met');
      assert.ok(
        settled.headerText.includes(`Laurels ${settled.laurels}`),
        `board header should show the live laurel count: ${settled.headerText}`
      );

      // The debounced autosave must contain the settled campaign with the
      // combat cleared. Reloading it through Save & Load must not pay again.
      const settledSave = await driver.waitFor(
        (key, requestId) => {
          const raw = localStorage.getItem(key);
          if (!raw) return null;
          let archive;
          try {
            archive = JSON.parse(raw);
          } catch {
            return null;
          }
          const payload = archive?.autosave?.payload;
          const campaign = payload?.campaign;
          if (!payload || payload.combat || !campaign) return null;
          const request = (campaign.arenaSeason?.patronRequests || []).find((r) => r.id === requestId);
          if (!request || request.status !== 'met') return null;
          if (!campaign.arenaSeason?.lastResult) return null;
          return {
            dinarii: campaign.dinarii,
            laurels: campaign.arenaSeason.laurels,
            status: request.status,
            recapTitle: campaign.arenaSeason.lastResult.title,
          };
        },
        8000,
        120,
        'autosave did not persist the settled campaign with the combat cleared',
        [SAVE_STORAGE_KEY, card.requestId]
      );
      assert.ok(
        settledSave.dinarii > beforeSettle.dinarii,
        `settlement should pay the patron purse and stipend (before ${beforeSettle.dinarii}, after ${settledSave.dinarii})`
      );
      assert.equal(settledSave.laurels, settled.laurels, 'autosave laurels should match the board');
      assert.equal(settledSave.recapTitle, settled.recapTitle, 'autosave recap should match the board');

      await driver.clickButton(/^Save$/i);
      await driver.waitFor(
        () =>
          Array.from(document.querySelectorAll('[role="dialog"] button')).some((b) =>
            /^Load Autosave$/i.test((b.textContent || '').trim())
          ),
        4000,
        25,
        'save dialog did not offer Load Autosave after settlement'
      );
      await driver.clickButton(/^Load Autosave$/i, '[role="dialog"]');
      await driver.waitFor(
        () => !document.querySelector('[role="dialog"]'),
        4000,
        25,
        'save dialog did not close after loading the settled autosave'
      );
      await dismissTransientModals(driver);
      await openArenaTabAndBoard(driver);

      const reloadedBoard = await driver.cdp.evaluate(
        (requestId) => {
          const board = document.querySelector('[data-testid="arena-season-board"]');
          if (!board) return null;
          const card = Array.from(board.querySelectorAll('[data-testid="arena-patron-card"]')).find(
            (c) => c.getAttribute('data-request-id') === requestId
          );
          return {
            laurels: Number(board.querySelector('[data-testid="arena-laurels"]')?.getAttribute('data-laurels')),
            status: card?.getAttribute('data-status') ?? null,
            recap: Boolean(board.querySelector('[data-testid="arena-season-recap"]')),
            combatOpen: Boolean(document.querySelector('[data-testid="combat-arena-3d"]')),
          };
        },
        card.requestId
      );
      assert.ok(reloadedBoard, 'settled board did not remount after reloading the autosave');
      assert.equal(reloadedBoard.combatOpen, false, 'reloading the settled autosave must not reopen combat');
      assert.equal(reloadedBoard.status, 'met', 'reloaded board should keep the patron as met');
      assert.equal(reloadedBoard.laurels, settledSave.laurels, 'reloaded board laurels should not change');
      assert.equal(reloadedBoard.recap, true, 'reloaded board should keep the settlement recap');

      const afterReload = await driver.cdp.evaluate(
        (key, requestId) => {
          const archive = JSON.parse(localStorage.getItem(key) || '{}');
          const payload = archive?.autosave?.payload;
          const campaign = payload?.campaign;
          if (!campaign) return null;
          const request = (campaign.arenaSeason?.patronRequests || []).find((r) => r.id === requestId);
          return {
            dinarii: campaign.dinarii,
            laurels: campaign.arenaSeason?.laurels ?? null,
            status: request?.status ?? null,
            combat: Boolean(payload?.combat),
            recapTitle: campaign.arenaSeason?.lastResult?.title ?? null,
          };
        },
        SAVE_STORAGE_KEY,
        card.requestId
      );
      assert.ok(afterReload, 'settled autosave disappeared after reload');
      assert.equal(afterReload.combat, false, 'reloading the settled autosave must not restore a conclusive combat');
      assert.equal(afterReload.dinarii, settledSave.dinarii, 'dinarii must not be paid again on reload');
      assert.equal(afterReload.laurels, settledSave.laurels, 'laurels must not be awarded again on reload');
      assert.equal(afterReload.status, 'met', 'patron status must stay met after reload');
      assert.equal(afterReload.recapTitle, settledSave.recapTitle, 'recap must stay unchanged after reload');

      await driver.clearErrorsAndAssertClean('LA-05');
    },
  });

  register({
    id: 'LA-06',
    tier: 1,
    feature: 'LA',
    track: 'living_arena',
    name: 'The Live Book: choose side + stake, ticket appears and persists in the autosave, then settles on the next fall',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      // The boot helper clears the local save store after unlocking theaters, so
      // read the live purse from the HUD (the same number the autosave carries).
      const startingDinarii = await driver.cdp.evaluate(() => {
        const el = document.querySelector('[title="Denarius Atlantis Treasury"] strong');
        const value = el ? Number((el.textContent || '').replace(/[^0-9-]/g, '')) : NaN;
        return Number.isFinite(value) ? value : null;
      });
      assert.ok(
        typeof startingDinarii === 'number' && startingDinarii > 50,
        `the HUD should show a purse able to stake 50 DA (got ${startingDinarii})`
      );

      await driver.launchGladiatorGamesWatch();
      await driver.waitFor(
        () =>
          Boolean(document.querySelector('[data-testid="arena-live-book"]')) &&
          Boolean(document.querySelector('[data-testid="arena-live-amount-50"]')),
        5000,
        20,
        'the live book did not mount with its stakes'
      );
      const bookBefore = await driver.cdp.evaluate(() => {
        const book = document.querySelector('[data-testid="arena-live-book"]');
        const text = (id) => (document.querySelector(`[data-testid="${id}"]`)?.textContent || '').trim();
        return {
          round: book?.getAttribute('data-round') ?? null,
          open: book?.getAttribute('data-open') ?? null,
          houseText: text('arena-live-side-house'),
          enemyText: text('arena-live-side-enemy'),
          houseDisabled: Boolean(document.querySelector('[data-testid="arena-live-side-house"]')?.disabled),
          enemyDisabled: Boolean(document.querySelector('[data-testid="arena-live-side-enemy"]')?.disabled),
          amountDisabled: Boolean(document.querySelector('[data-testid="arena-live-amount-50"]')?.disabled),
        };
      });
      assert.equal(bookBefore.round, '0', 'the live book should open on round 0');
      assert.equal(bookBefore.open, 'true', 'the live book should be open while the show is live');
      assert.equal(bookBefore.houseDisabled, false, 'the house side should be selectable');
      assert.equal(bookBefore.enemyDisabled, false, 'the enemy side should be selectable');
      assert.equal(bookBefore.amountDisabled, false, 'the 50 DA stake should be selectable');
      assert.match(bookBefore.houseText, /House wins/i);
      assert.match(bookBefore.houseText, /[0-9]+\.[0-9]+:1/);
      assert.match(bookBefore.enemyText, /Enemy wins/i);

      await driver.clickSelector('[data-testid="arena-live-side-house"]');
      await driver.clickSelector('[data-testid="arena-live-amount-50"]');
      const quote = await driver.cdp.evaluate(() => {
        const place = document.querySelector('[data-testid="arena-live-book-place"]');
        return {
          housePressed: document.querySelector('[data-testid="arena-live-side-house"]')?.getAttribute('aria-pressed'),
          amountPressed: document.querySelector('[data-testid="arena-live-amount-50"]')?.getAttribute('aria-pressed'),
          title: place?.getAttribute('title') || '',
          text: (place?.textContent || '').trim(),
          disabled: Boolean(place?.disabled),
        };
      });
      assert.equal(quote.housePressed, 'true', 'the house side should be selected');
      assert.equal(quote.amountPressed, 'true', 'the 50 DA stake should be selected');
      assert.equal(quote.disabled, false, 'the live book should accept the chosen ticket');
      const quoteMatch = quote.title.match(/at\s+([0-9]+(?:\.[0-9]+)?):1\s+—\s+returns\s+([0-9]+)\s+DA\s+total/i);
      assert.ok(quoteMatch, `the live book should quote locked odds and a total return (title: ${quote.title})`);
      const quotedOdds = Number(quoteMatch[1]);
      const quotedReturn = Number(quoteMatch[2]);
      assert.equal(quotedReturn, Math.round(50 * quotedOdds), 'the quoted return should be stake × odds');
      assert.match(quote.text, /Back the House\s+—\s+50 DA/i);

      await driver.clickSelector('[data-testid="arena-live-book-place"]');
      const ticket = await driver.waitFor(
        () => {
          const el = document.querySelector('[data-testid="arena-live-bet"]');
          if (!el) return null;
          return {
            side: el.getAttribute('data-side'),
            amount: el.getAttribute('data-amount'),
            odds: el.getAttribute('data-odds'),
            settled: el.getAttribute('data-settled'),
            text: (el.textContent || '').replace(/\s+/g, ' ').trim(),
          };
        },
        3000,
        20,
        'the placed live ticket did not appear in the live book'
      );
      assert.equal(ticket.side, 'house', 'the ticket should record the chosen side');
      assert.equal(ticket.amount, '50', 'the ticket should record the chosen stake');
      assert.equal(ticket.settled, 'false', 'a fresh ticket should be open');
      assert.equal(Number(ticket.odds), quotedOdds, 'the ticket should lock the quoted odds');
      assert.match(ticket.text, /OPEN/, 'an open ticket should read OPEN');
      assert.match(ticket.text, /50 DA on the house/i);

      // Wave 7 rebalance slows the show to ~16s: use the show bill's own 2×
      // speed control after the ticket is written so the next fall (and its
      // settlement) arrives well inside the test budget.
      await driver.clickSelector('[data-testid="spectacle-speed"]');
      await driver.waitFor(
        () => document.querySelector('[data-testid="spectacle-speed"]')?.getAttribute('data-speed') === '2',
        3000,
        20,
        'the show speed control did not switch to 2×'
      );
      assert.match(
        (await driver.cdp.evaluate(() => (document.querySelector('[data-testid="spectacle-speed"]')?.textContent || '').trim())),
        /2×/,
        'the speed control should read 2× after the toggle'
      );

      // The engine writes liveBets into combat.arenaShow and the tick loop
      // flushes the autosave on a slow cadence while a show is running.
      const expectedAfterStake = startingDinarii - 50;
      const persisted = await driver.waitFor(
        (key, side, amount, dinariiExpected) => {
          let archive;
          try {
            archive = JSON.parse(localStorage.getItem(key) || '{}');
          } catch {
            return null;
          }
          const payload = archive?.autosave?.payload;
          const runtime = payload?.combat?.arenaShow;
          if (!runtime || !Array.isArray(runtime.liveBets)) return null;
          if (payload.campaign?.dinarii !== dinariiExpected) return null;
          const bet = runtime.liveBets.find((entry) => entry && entry.side === side && entry.amount === amount);
          if (!bet) return null;
          return {
            dinarii: payload.campaign?.dinarii,
            odds: bet.odds,
            round: bet.round,
            id: bet.id,
            tickets: runtime.liveBets.length,
          };
        },
        15000,
        80,
        'the autosave did not persist the ticket under combat.arenaShow.liveBets with the staked purse',
        [SAVE_STORAGE_KEY, 'house', 50, expectedAfterStake]
      );
      assert.ok(persisted.id, 'the persisted ticket should carry an id');
      assert.equal(persisted.round, 0, 'the ticket should be stamped with the round it was placed in');
      assert.equal(persisted.odds, quotedOdds, 'the persisted ticket should keep the locked odds');
      assert.equal(persisted.dinarii, expectedAfterStake, 'the persisted purse should show the 50 DA stake deducted once');
      assert.ok(persisted.tickets >= 1, 'the persisted runtime should list the live ticket');

      // Wave 9/headless: under SwiftShader a live arena's next natural fall can
      // land at the very end of this environment's ~32s headless-Chrome
      // lifetime (the runner sees CDP drops while waiting). The ticket is
      // already placed and persisted at locked odds. Pause the clock (so the
      // app's debounced autosave cannot overwrite the fixture), seed the live
      // autosave with near-dead enemies — ticket, liveBets, round and odds
      // untouched — and load it through the real Save & Load → Load Autosave
      // path, so the next house strike produces an enemy fall that settles the
      // ticket almost immediately. Only enemies are weakened: every fall in
      // this fixture is then a house win, so the book's latest "last fall"
      // stays consistent with the ticket even if two enemies fall in one tick.
      await driver.pauseArenaShow();
      const seeded = await driver.cdp.evaluate(
        (key, betId) => {
          const raw = localStorage.getItem(key);
          if (!raw) return { ok: false, reason: 'no autosave archive' };
          const archive = JSON.parse(raw);
          const payload = archive?.autosave?.payload;
          const combat = payload?.combat;
          const runtime = combat?.arenaShow;
          if (!combat || !runtime) return { ok: false, reason: 'no live arena runtime in the autosave' };
          const living = (combat.units || []).filter(
            (unit) =>
              unit &&
              (unit.faction === 'player' || unit.faction === 'enemy') &&
              Number(unit.hp) > 0
          );
          if (!living.some((unit) => unit.faction === 'enemy')) {
            return { ok: false, reason: 'no living enemy to weaken' };
          }
          const bet = (runtime.liveBets || []).find((entry) => entry && entry.id === betId);
          if (!bet || bet.settled) return { ok: false, reason: 'the live ticket is not open in the autosave' };
          const enemies = living.filter((unit) => unit.faction === 'enemy');
          for (const unit of enemies) {
            unit.hp = 1;
            unit.shield = 0;
          }
          localStorage.setItem(key, JSON.stringify(archive));
          return {
            ok: true,
            weakened: enemies.length,
            enemies: enemies.length,
            bets: runtime.liveBets.length,
            side: bet.side,
            amount: bet.amount,
            odds: bet.odds,
            round: runtime.liveMarket?.round ?? null,
            finished: Boolean(runtime.finished),
            elapsedMs: runtime.elapsedMs ?? null,
          };
        },
        SAVE_STORAGE_KEY,
        persisted.id
      );
      assert.equal(seeded.ok, true, `could not seed a quick fall into the live autosave: ${seeded.reason}`);
      assert.ok(seeded.enemies >= 1, 'the fixture should leave at least one living enemy');
      assert.ok(seeded.weakened >= 1, 'the fixture should leave near-dead enemies in the autosave');
      assert.equal(seeded.side, 'house', 'the seeded autosave must keep the ticket side');
      assert.equal(seeded.amount, 50, 'the seeded autosave must keep the ticket stake');
      assert.equal(seeded.odds, quotedOdds, 'the seeded autosave must keep the locked odds');
      assert.equal(seeded.finished, false, 'the show must still be live when the quick-fall fixture is written');
      assert.equal(seeded.round, 0, 'the quick-fall fixture should be written before the first fall');

      // Real UI path to pick the rewritten autosave back up. The arena show
      // overlay covers the HUD Save button, so activate the real controls
      // through their own click handlers (same approach as LA-05).
      await driver.activateButtonByText(/^Save$/i);
      const saveModalSelector = '[aria-labelledby="save-load-modal-title"]';
      await driver.waitFor(
        () => Boolean(document.querySelector('[aria-labelledby="save-load-modal-title"]')),
        4000,
        25,
        'save dialog did not open for the quick-fall fixture'
      );
      await driver.waitFor(
        () =>
          Array.from(
            document.querySelectorAll('[aria-labelledby="save-load-modal-title"] button')
          ).some((b) => /^Load Autosave$/i.test((b.textContent || '').trim())),
        4000,
        25,
        'save dialog did not offer Load Autosave for the quick-fall fixture'
      );
      await driver.activateButtonByText(/^Load Autosave$/i, saveModalSelector);
      await driver.waitFor(
        () => !document.querySelector('[aria-labelledby="save-load-modal-title"]'),
        4000,
        25,
        'save dialog did not close after Load Autosave of the quick-fall fixture'
      );
      await driver.waitFor(
        () => {
          const root = document.querySelector('[data-testid="combat-arena-3d"]');
          return (
            Boolean(root) &&
            root.getAttribute('data-arena-show') === 'live' &&
            Boolean(root.querySelector('[data-testid="arena-live-bet"]'))
          );
        },
        6000,
        30,
        'loading the quick-fall autosave did not re-mount the live show with its ticket'
      );
      // If the loaded component kept the local pause state, resume the clock;
      // a remount starts unpaused on its own.
      const stillPaused = await driver.cdp.evaluate(() => {
        const button = document.querySelector('[data-testid="spectacle-pause"]');
        if (!button) return null;
        const paused = button.getAttribute('data-paused') === 'true';
        if (paused) button.click();
        return paused;
      });
      if (stillPaused !== null) {
        await driver.waitFor(
          () =>
            document.querySelector('[data-testid="spectacle-pause"]')?.getAttribute('data-paused') === 'false',
          3000,
          20,
          'the quick-fall show did not resume after Load Autosave'
        );
      }

      // The next fall settles every open ticket from the round it was written in.
      const settled = await driver.waitFor(
        () => {
          const el = document.querySelector('[data-testid="arena-live-bet"]');
          const book = document.querySelector('[data-testid="arena-live-book"]');
          if (!el || el.getAttribute('data-settled') !== 'true') return null;
          return {
            side: el.getAttribute('data-side'),
            amount: el.getAttribute('data-amount'),
            won: el.getAttribute('data-won'),
            payout: el.getAttribute('data-payout'),
            round: book?.getAttribute('data-round'),
            bookText: (book?.textContent || '').replace(/\s+/g, ' ').trim(),
            text: (el.textContent || '').replace(/\s+/g, ' ').trim(),
          };
        },
        15000,
        50,
        'the live ticket did not settle on the next fall'
      );
      assert.equal(settled.side, 'house', 'the settled ticket should keep its side');
      assert.equal(settled.amount, '50', 'the settled ticket should keep its stake');
      const fallMatch = settled.bookText.match(/last fall:\s*(house|enemy)/i);
      assert.ok(fallMatch, `the live book should name the last fall side (${settled.bookText.slice(0, 160)})`);
      const lastFallSide = fallMatch[1].toLowerCase();
      assert.equal(
        settled.won,
        String(lastFallSide === 'house'),
        `a house ticket wins only when the house side took the fall (last fall: ${lastFallSide})`
      );
      assert.ok(Number(settled.round) >= 1, 'a settled ticket should advance the live market round');
      const expectedAfterSettlement = expectedAfterStake + (settled.won === 'true' ? Number(settled.payout) : 0);
      if (settled.won === 'true') {
        assert.equal(Number(settled.payout), Math.round(50 * quotedOdds), 'a winning ticket should pay stake × locked odds');
        assert.match(settled.text, /WON/);
        assert.match(settled.text, /pays \+/);
      } else {
        assert.equal(Number(settled.payout), 0, 'a losing ticket should pay nothing');
        assert.match(settled.text, /LOST/);
      }

      const settledSave = await driver.waitFor(
        (key, id, dinariiExpected) => {
          let archive;
          try {
            archive = JSON.parse(localStorage.getItem(key) || '{}');
          } catch {
            return null;
          }
          const payload = archive?.autosave?.payload;
          const runtime = payload?.combat?.arenaShow;
          if (!runtime || !Array.isArray(runtime.liveBets)) return null;
          if (payload.campaign?.dinarii !== dinariiExpected) return null;
          const bet = runtime.liveBets.find((entry) => entry && entry.id === id);
          if (!bet || !bet.settled) return null;
          return { won: Boolean(bet.won), payout: bet.payout, dinarii: payload.campaign?.dinarii };
        },
        15000,
        80,
        'the settled live ticket and its payout were not persisted to the autosave',
        [SAVE_STORAGE_KEY, persisted.id, expectedAfterSettlement]
      );
      assert.equal(settledSave.won, settled.won === 'true', 'the persisted winner flag should match the ticket UI');
      assert.equal(settledSave.dinarii, expectedAfterSettlement, 'settlement should credit exactly the posted payout once');

      await driver.clearErrorsAndAssertClean('LA-06');
    },
  });

  register({
    id: 'LA-07',
    tier: 1,
    feature: 'LA',
    track: 'living_arena',
    name: 'Fight Plan: choose before the first fall, persisted to the autosave, the Action camera is armed, and the first fall seals all four plans',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.launchGladiatorGamesWatch();
      await driver.waitFor(
        () => Boolean(document.querySelector('[data-testid="arena-fight-plan"]')),
        8000,
        20,
        'arena-fight-plan panel did not mount'
      );
      // Wave 8: freeze the real-time clock while we look at the plan panel.
      // SwiftShader's first arena paint can be slow and a fall would seal the
      // plan before the assertions had their say.
      await driver.pauseArenaShow();

      const readPlan = () =>
        driver.cdp.evaluate(() => {
          const panel = document.querySelector('[data-testid="arena-fight-plan"]');
          const btn = (id) => document.querySelector(`[data-testid="arena-plan-${id}"]`);
          return {
            present: Boolean(panel),
            plan: panel?.getAttribute('data-plan') ?? null,
            text: (panel?.textContent || '').replace(/\s+/g, ' ').trim(),
            buttons: ['balanced', 'ferocity', 'discipline', 'spectacle'].map((id) => ({
              id,
              planId: btn(id)?.getAttribute('data-plan-id') ?? null,
              pressed: btn(id)?.getAttribute('aria-pressed') ?? null,
              disabled: Boolean(btn(id)?.disabled),
              hasDisabledAttr: btn(id)?.hasAttribute('disabled') ?? false,
              title: btn(id)?.getAttribute('title') ?? '',
              label: (btn(id)?.textContent || '').replace(/\s+/g, ' ').trim(),
            })),
          };
        });

      const initial = await readPlan();
      assert.equal(initial.present, true, 'arena-fight-plan panel should be in the DOM');
      assert.equal(initial.plan, 'balanced', `a fresh show should default to the balanced plan (got ${initial.plan})`);
      assert.equal(initial.buttons.length, 4, 'all four Fight Plan buttons should render');
      for (const expectedId of ['balanced', 'ferocity', 'discipline', 'spectacle']) {
        const button = initial.buttons.find((entry) => entry.id === expectedId);
        assert.ok(button, `missing Fight Plan button: ${expectedId}`);
        assert.equal(button.planId, expectedId, `arena-plan-${expectedId} should carry data-plan-id`);
        assert.equal(button.disabled, false, `arena-plan-${expectedId} should be selectable before the first fall`);
        assert.equal(button.hasDisabledAttr, false, `arena-plan-${expectedId} should not be marked disabled before the first fall`);
        assert.equal(
          button.pressed,
          expectedId === 'balanced' ? 'true' : 'false',
          `arena-plan-${expectedId} aria-pressed should reflect the initial balanced plan`
        );
        assert.ok(button.label.length > 4, `arena-plan-${expectedId} should show its label and effect copy`);
      }
      assert.match(initial.text, /Fight Plan/i, 'the panel should be titled Fight Plan');
      assert.match(initial.text, /Choose before the first fall/i, 'the open panel should explain the window');
      assert.doesNotMatch(initial.text, /Sealed — the first fall has spoken/i, 'the open panel should not claim to be sealed');

      // Wave 8 optional hook: a fresh arena show arms the Action director
      // camera by default (the preset button carries the active state). This
      // is a DOM hook, not a pixel assertion: no screenshots are compared.
      const camera = await driver.cdp.evaluate(() => {
        const active = (id) => document.querySelector(`[data-testid="camera-preset-${id}"]`)?.getAttribute('data-active') ?? null;
        return { action: active('action'), close: active('close') };
      });
      assert.equal(camera.action, 'true', 'the Action director camera should be armed by default on a fresh arena show');
      assert.equal(camera.close, 'false', 'Close should not be the active camera preset by default');

      // Pick Ferocity through the button's own click handler (the same path a
      // pointer click takes) and read the resulting plan state back off the DOM.
      const clicked = await driver.cdp.evaluate(() => {
        const button = document.querySelector('[data-testid="arena-plan-ferocity"]');
        if (!button) return 'not-found';
        if (button.disabled) return 'disabled';
        button.click();
        return 'clicked';
      });
      assert.equal(clicked, 'clicked', `arena-plan-ferocity could not be activated (${clicked})`);
      await driver.waitFor(
        () => document.querySelector('[data-testid="arena-fight-plan"]')?.getAttribute('data-plan') === 'ferocity',
        4000,
        20,
        'selecting Ferocity did not update arena-fight-plan data-plan'
      );
      const chosen = await readPlan();
      assert.equal(chosen.plan, 'ferocity', 'the panel data-plan should read ferocity after the click');
      for (const button of chosen.buttons) {
        assert.equal(
          button.pressed,
          button.id === 'ferocity' ? 'true' : 'false',
          `arena-plan-${button.id} aria-pressed should mark Ferocity as the only pressed plan`
        );
        assert.equal(button.disabled, false, `arena-plan-${button.id} should stay selectable before the first fall`);
      }
      const ferocityCopy = chosen.buttons.find((entry) => entry.id === 'ferocity')?.label || '';
      assert.match(ferocityCopy, /Ferocity/i, 'the pressed button should be Ferocity');
      assert.match(ferocityCopy, /22% house damage/i, 'Ferocity should show its outgoing-damage effect copy');

      // The engine writes the plan into combat.arenaShow.plan and App's debounced
      // autosave persists it to localStorage.
      const savedPlan = await driver.waitFor(
        (key) => {
          let archive;
          try {
            archive = JSON.parse(localStorage.getItem(key) || '{}');
          } catch {
            return null;
          }
          const runtime = archive?.autosave?.payload?.combat?.arenaShow;
          if (!runtime || runtime.plan !== 'ferocity') return null;
          return {
            plan: runtime.plan,
            finished: Boolean(runtime.finished),
            round: runtime.liveMarket?.round ?? null,
          };
        },
        6000,
        60,
        'the autosave did not persist combat.arenaShow.plan = ferocity',
        [SAVE_STORAGE_KEY]
      );
      assert.equal(savedPlan.plan, 'ferocity', 'the autosaved runtime plan should be ferocity');
      assert.equal(savedPlan.finished, false, 'the plan should have been chosen while the show is still live');
      assert.equal(savedPlan.round, 0, 'the plan should have been chosen before the first fall');

      // Speed the show up; the clock is still paused while we stage the fall.
      const toggledSpeed = await driver.cdp.evaluate(() => {
        const button = document.querySelector('[data-testid="spectacle-speed"]');
        if (!button) return 'not-found';
        if (button.getAttribute('data-speed') !== '2') button.click();
        return button.getAttribute('data-speed');
      });
      assert.notEqual(toggledSpeed, 'not-found', 'spectacle-speed toggle did not render');
      await driver.waitFor(
        () => document.querySelector('[data-testid="spectacle-speed"]')?.getAttribute('data-speed') === '2',
        3000,
        20,
        'the show speed control did not switch to 2×'
      );

      // Headless SwiftShader: the natural first fall can land at the very end
      // of this environment's ~32s Chrome lifetime, so waiting for it makes
      // the seal flaky. The plan is already persisted; seed the live autosave
      // with near-dead enemies (plan, round and every Fight Plan button state
      // untouched) and load it through the real Save & Load → Load Autosave
      // path. The first house strike then produces the fall that seals the
      // plan within a second or two of resuming at 2×.
      const seededFall = await driver.cdp.evaluate((key) => {
        const raw = localStorage.getItem(key);
        if (!raw) return { ok: false, reason: 'no autosave archive' };
        const archive = JSON.parse(raw);
        const payload = archive?.autosave?.payload;
        const combat = payload?.combat;
        const runtime = combat?.arenaShow;
        if (!combat || !runtime) return { ok: false, reason: 'no live arena runtime in the autosave' };
        if (runtime.plan !== 'ferocity') return { ok: false, reason: `the persisted plan is ${runtime.plan}` };
        if (runtime.finished) return { ok: false, reason: 'the show is already finished' };
        const enemies = (combat.units || []).filter(
          (unit) => unit && unit.faction === 'enemy' && Number(unit.hp) > 0
        );
        if (enemies.length === 0) return { ok: false, reason: 'no living enemy to weaken' };
        for (const enemy of enemies) {
          enemy.hp = 1;
          enemy.shield = 0;
        }
        localStorage.setItem(key, JSON.stringify(archive));
        return {
          ok: true,
          enemies: enemies.length,
          plan: runtime.plan,
          round: runtime.liveMarket?.round ?? null,
          finished: Boolean(runtime.finished),
          elapsedMs: runtime.elapsedMs ?? null,
        };
      }, SAVE_STORAGE_KEY);
      assert.equal(
        seededFall.ok,
        true,
        `could not seed a quick first fall into the live autosave: ${seededFall.reason}`
      );
      assert.ok(seededFall.enemies >= 1, 'the quick-fall fixture should leave living enemies');
      assert.equal(seededFall.plan, 'ferocity', 'the quick-fall autosave must keep the chosen Ferocity plan');
      assert.equal(seededFall.round, 0, 'the quick-fall fixture should be written before the first fall');
      assert.equal(seededFall.finished, false, 'the show must still be live when the quick-fall fixture is written');

      // Real UI path to pick the rewritten autosave back up. The arena show
      // overlay covers the HUD Save button, so activate the real controls
      // through their own click handlers (same approach as LA-05/LA-06).
      await driver.activateButtonByText(/^Save$/i);
      const saveModalSelector = '[aria-labelledby="save-load-modal-title"]';
      await driver.waitFor(
        () => Boolean(document.querySelector('[aria-labelledby="save-load-modal-title"]')),
        4000,
        25,
        'save dialog did not open for the quick-fall fixture'
      );
      await driver.waitFor(
        () =>
          Array.from(
            document.querySelectorAll('[aria-labelledby="save-load-modal-title"] button')
          ).some((b) => /^Load Autosave$/i.test((b.textContent || '').trim())),
        4000,
        25,
        'save dialog did not offer Load Autosave for the quick-fall fixture'
      );
      await driver.activateButtonByText(/^Load Autosave$/i, saveModalSelector);
      await driver.waitFor(
        () => !document.querySelector('[aria-labelledby="save-load-modal-title"]'),
        4000,
        25,
        'save dialog did not close after Load Autosave of the quick-fall fixture'
      );
      await driver.waitFor(
        () => {
          const root = document.querySelector('[data-testid="combat-arena-3d"]');
          return (
            Boolean(root) &&
            root.getAttribute('data-arena-show') === 'live' &&
            Boolean(root.querySelector('[data-testid="arena-fight-plan"]')) &&
            Boolean(root.querySelector('[data-testid="arena-plan-ferocity"]'))
          );
        },
        6000,
        30,
        'loading the quick-fall autosave did not re-mount the live arena Fight Plan'
      );
      // If the loaded component kept the local pause state, resume the clock;
      // a remount starts unpaused on its own.
      const resumed = await driver.cdp.evaluate(() => {
        const button = document.querySelector('[data-testid="spectacle-pause"]');
        if (!button) return 'not-found';
        if (button.getAttribute('data-paused') === 'true') button.click();
        return button.getAttribute('data-paused');
      });
      assert.notEqual(resumed, 'not-found', 'spectacle-pause toggle did not render');
      await driver.waitFor(
        () => document.querySelector('[data-testid="spectacle-pause"]')?.getAttribute('data-paused') === 'false',
        3000,
        20,
        'the show did not resume after loading the quick-fall autosave'
      );

      const sealed = await driver.waitFor(
        () => {
          const panel = document.querySelector('[data-testid="arena-fight-plan"]');
          const ferocity = document.querySelector('[data-testid="arena-plan-ferocity"]');
          if (!panel || !ferocity?.disabled) return null;
          return {
            plan: panel.getAttribute('data-plan') ?? null,
            text: (panel.textContent || '').replace(/\s+/g, ' ').trim(),
            ferocityPressed: ferocity.getAttribute('aria-pressed'),
            ferocityTitle: ferocity.getAttribute('title') ?? '',
            anyEnabled: Array.from(panel.querySelectorAll('button')).some((button) => !button.disabled),
            buttons: Array.from(panel.querySelectorAll('button')).map((button) => ({
              id: button.getAttribute('data-plan-id'),
              pressed: button.getAttribute('aria-pressed'),
              disabled: Boolean(button.disabled),
              title: button.getAttribute('title') ?? '',
            })),
          };
        },
        25000,
        100,
        'the first fall did not seal the Fight Plan controls'
      );
      assert.equal(sealed.plan, 'ferocity', 'the chosen Ferocity plan should survive the first fall');
      assert.equal(sealed.ferocityPressed, 'true', 'Ferocity should still be the pressed plan after the seal');
      assert.equal(sealed.anyEnabled, false, 'every Fight Plan button should be disabled after the first fall');
      assert.equal(
        sealed.ferocityTitle,
        'The first fall has sealed the plan.',
        `a sealed plan button should carry the sealed reason in its title (got ${sealed.ferocityTitle})`
      );
      for (const button of sealed.buttons) {
        assert.equal(button.disabled, true, `arena-plan-${button.id} should be disabled after the first fall`);
        assert.equal(
          button.title,
          'The first fall has sealed the plan.',
          `arena-plan-${button.id} should expose the sealed reason after the first fall`
        );
        assert.equal(
          button.pressed,
          button.id === 'ferocity' ? 'true' : 'false',
          `arena-plan-${button.id} aria-pressed should still mark Ferocity after sealing`
        );
      }
      assert.match(sealed.text, /Sealed — the first fall has spoken/i, 'the sealed panel should say it is sealed');
      assert.match(sealed.text, /The first fall has sealed the plan\./i, 'the sealed panel should print the reason');

      // A disabled plan button must not change the plan when clicked.
      await driver.cdp.evaluate(() => {
        document.querySelector('[data-testid="arena-plan-discipline"]')?.click();
      });
      await sleep(150);
      const afterSealClick = await readPlan();
      assert.equal(afterSealClick.plan, 'ferocity', 'clicking a sealed plan button must not change the plan');
      assert.equal(
        afterSealClick.buttons.find((entry) => entry.id === 'ferocity')?.pressed,
        'true',
        'Ferocity should remain pressed after clicking a sealed button'
      );

      // Wave 9: the live Imperial Box inset belongs to the whole show, not just
      // the pre-fall window — it must still be a visible 284×152 frame after
      // the first fall has sealed all four Fight Plan buttons.
      const sealedWave9 = await readArenaWave9Surface(driver, { scroll: true });
      assertImperialInsetVisible(sealedWave9, 'LA-07 sealed Fight Plan');
      assert.equal(sealedWave9.camera.imperatorButton, true, 'camera-preset-imperator should still exist after the seal');
      assert.equal(sealedWave9.camera.crowdButton, true, 'camera-preset-crowd should still exist after the seal');

      // Wave 10: after the quick first fall the momentum strip stays live and
      // numeric, and its carried total shows the house-fall momentum was
      // awarded (55 per enemy fall, +15 per combo, -25 per house fall). Read
      // the total as momentum + 100 × surges to undo the threshold subtraction.
      // The show is allowed to have finished by now: a finished runtime still
      // carries its momentum/surgeCount and the strip renders "The sand has
      // settled" with the same numeric engine values.
      const momentumSealed = await readArenaMomentumSurface(driver, { scroll: true });
      assertArenaMomentumStrip(momentumSealed, 'LA-07 sealed Fight Plan');
      const momentumEarned =
        Number(momentumSealed.raw.momentum) + 100 * Number(momentumSealed.raw.surgeCount);
      assert.ok(
        momentumEarned >= 55,
        `the quick first fall should have awarded at least one house-fall gain (earned ${momentumEarned}: momentum ${momentumSealed.raw.momentum}, surges ${momentumSealed.raw.surgeCount})`
      );

      await driver.clearErrorsAndAssertClean('LA-07');
    },
  });

  register({
    id: 'LA-08',
    tier: 1,
    feature: 'LA',
    track: 'living_arena',
    name: 'Wave 10: Mob Momentum reads as a numeric strip; a seeded quick fall triggers Crowd Surge with the Action-view pill, and the dedicated Imperator clean shot hides the pill but keeps the strip',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.launchGladiatorGamesWatch();
      await driver.waitFor(
        () =>
          Boolean(document.querySelector('[data-testid="arena-momentum"]')) &&
          Boolean(document.querySelector('[data-testid="arena-fight-plan"]')),
        8000,
        20,
        'arena momentum strip did not mount'
      );
      await driver.pauseArenaShow();

      // --- Wave 10 baseline: numeric strip + inactive explanation copy ------
      const initial = await readArenaMomentumSurface(driver, { scroll: true });
      assertArenaMomentumStrip(initial, 'LA-08 pre-fall arena show');
      assert.equal(initial.raw.finished, 'false', 'the pre-fall momentum strip belongs to a live show');
      assert.equal(initial.raw.surge, 'false', 'a fresh show should start outside a Crowd Surge');
      assert.equal(initial.raw.surgeCount, '0', 'a fresh show should start with zero surges');
      assert.match(initial.text, /Enemy falls \+55/i, 'the inactive momentum strip should explain the enemy-fall gain');
      assert.match(initial.text, /house combos \+15/i, 'the inactive momentum strip should explain the combo gain');
      assert.match(initial.text, /house falls cost 25/i, 'the inactive momentum strip should explain the house-fall loss');
      assert.equal(initial.pill.exists, false, 'no stage CROWD SURGE pill before the mob rises');
      assert.equal(initial.stageHud.crowdMeterVisible, true, 'the Action view should show the live stage crowd meter');

      // --- Deterministic quick fall ----------------------------------------
      // Seed the live autosave with momentum 90 and near-dead enemies: the very
      // next house fall (+55) crosses the 100 threshold in the engine and fires
      // the first Crowd Surge — 90 + 55 = 145 -> 1 surge, 45 carry-over. No
      // natural-time waits under SwiftShader.
      const speedSet = await driver.cdp.evaluate(() => {
        const button = document.querySelector('[data-testid="spectacle-speed"]');
        if (!button) return 'not-found';
        if (button.getAttribute('data-speed') !== '2') button.click();
        return 'clicked';
      });
      assert.equal(speedSet, 'clicked', 'spectacle-speed toggle did not render');
      await driver.waitFor(
        () => document.querySelector('[data-testid="spectacle-speed"]')?.getAttribute('data-speed') === '2',
        3000,
        20,
        'the show speed control did not switch to 2×'
      );

      // Let the app's own debounced autosave flush the fresh show (so our seed
      // can never be overwritten by a pending save while the clock is held).
      await driver.waitFor(
        (key) => {
          let archive;
          try {
            archive = JSON.parse(localStorage.getItem(key) || '{}');
          } catch {
            return false;
          }
          const runtime = archive?.autosave?.payload?.combat?.arenaShow;
          return Boolean(runtime) && runtime.finished !== true && typeof runtime.momentum === 'number';
        },
        6000,
        80,
        'the autosave did not capture the live Wave 10 arena runtime before seeding',
        [SAVE_STORAGE_KEY]
      );

      const seeded = await driver.cdp.evaluate((key) => {
        const raw = localStorage.getItem(key);
        if (!raw) return { ok: false, reason: 'no autosave archive' };
        const archive = JSON.parse(raw);
        const payload = archive?.autosave?.payload;
        const combat = payload?.combat;
        const runtime = combat?.arenaShow;
        if (!combat || !runtime) return { ok: false, reason: 'no live arena runtime in the autosave' };
        if (runtime.finished) return { ok: false, reason: 'the show is already finished' };
        const enemies = (combat.units || []).filter(
          (unit) => unit && unit.faction === 'enemy' && Number(unit.hp) > 0
        );
        if (enemies.length === 0) return { ok: false, reason: 'no living enemy to weaken' };
        // Leave the last living enemy untouched so a single splash/combo tick
        // cannot kill the whole enemy team and finish the show on the same tick
        // that fires the surge. The weakened enemies still make the first fall
        // arrive on the next house strike.
        const weakened = enemies.length > 1 ? enemies.slice(0, -1) : enemies;
        for (const enemy of weakened) {
          enemy.hp = 1;
          enemy.shield = 0;
        }
        runtime.momentum = 90;
        runtime.surgeUntilMs = 0;
        runtime.surgeCount = 0;
        localStorage.setItem(key, JSON.stringify(archive));
        return {
          ok: true,
          enemies: enemies.length,
          weakened: weakened.length,
          healthy: enemies.length - weakened.length,
          momentum: runtime.momentum,
          surgeUntilMs: runtime.surgeUntilMs,
          surgeCount: runtime.surgeCount,
          finished: Boolean(runtime.finished),
          elapsedMs: runtime.elapsedMs ?? null,
        };
      }, SAVE_STORAGE_KEY);
      assert.equal(seeded.ok, true, `could not seed the Wave 10 quick-fall fixture: ${seeded.reason}`);
      assert.ok(seeded.enemies >= 1, 'the quick-fall fixture should leave living enemies');
      assert.ok(seeded.weakened >= 1, 'the quick-fall fixture should weaken at least one enemy to 1 HP');
      assert.equal(seeded.momentum, 90, 'the seeded runtime should sit one enemy fall below the surging threshold');
      assert.equal(seeded.surgeUntilMs, 0, 'the seeded runtime should have no active surge');
      assert.equal(seeded.surgeCount, 0, 'the seeded runtime should have no prior surges');
      assert.equal(seeded.finished, false, 'the show must still be live when the quick-fall fixture is written');

      // Real Save & Load → Load Autosave path picks the rewritten autosave up.
      await loadAutosaveThroughSaveDialog(driver, 'LA-08');
      await driver.waitFor(
        () => {
          const root = document.querySelector('[data-testid="combat-arena-3d"]');
          const strip = document.querySelector('[data-testid="arena-momentum"]');
          return (
            Boolean(root) &&
            root.getAttribute('data-arena-show') === 'live' &&
            strip?.getAttribute('data-momentum') === '90' &&
            strip?.getAttribute('data-surge') === 'false'
          );
        },
        6000,
        30,
        'loading the seeded autosave did not restore the live show at momentum 90'
      );
      // Make sure the Action view is armed (it owns the stage surge pill).
      const actionArmed = await driver.cdp.evaluate(() => {
        const button = document.querySelector('[data-testid="camera-preset-action"]');
        if (!button) return 'not-found';
        if (button.getAttribute('data-active') !== 'true') button.click();
        return 'ok';
      });
      assert.equal(actionArmed, 'ok', 'camera-preset-action did not exist for the surge pill check');
      await driver.waitFor(
        () => document.querySelector('[data-testid="camera-preset-action"]')?.getAttribute('data-active') === 'true',
        3000,
        20,
        'the Action view did not arm after loading the seeded autosave'
      );
      const loaded = await readArenaMomentumSurface(driver, { scroll: true });
      assertArenaMomentumStrip(loaded, 'LA-08 seeded pre-surge arena show');
      assert.equal(loaded.raw.momentum, '90', 'the loaded momentum strip should read the seeded 90');
      assert.equal(loaded.raw.surge, 'false', 'the loaded seeded show should not surge before the fall');
      assert.equal(loaded.raw.surgeCount, '0', 'the loaded seeded show should start with zero surges');
      assert.match(loaded.text, /Enemy falls \+55/i, 'the seeded pre-surge strip should still show the inactive rules copy');

      // Resume the clock (a remount starts unpaused; only click when paused).
      await driver.cdp.evaluate(() => {
        const button = document.querySelector('[data-testid="spectacle-pause"]');
        if (button && button.getAttribute('data-paused') === 'true') button.click();
      });
      await driver.waitFor(
        () => document.querySelector('[data-testid="spectacle-pause"]')?.getAttribute('data-paused') === 'false',
        3000,
        20,
        'the seeded quick-fall show did not resume after Load Autosave'
      );

      // --- The seeded fall must cross 100 and trigger the first surge -------
      const surged = await driver.waitFor(
        () => {
          const root = document.querySelector('[data-testid="combat-arena-3d"]');
          const strip = document.querySelector('[data-testid="arena-momentum"]');
          if (!root || root.getAttribute('data-arena-show') !== 'live') return null;
          if (!strip || strip.getAttribute('data-surge') !== 'true') return null;
          const count = Number(strip.getAttribute('data-surge-count'));
          const momentum = Number(strip.getAttribute('data-momentum'));
          if (!(count >= 1) || !Number.isFinite(momentum)) return null;
          // Freeze the clock in the SAME round-trip that observes the surge:
          // at 2× the 8s surge is only ~4s of wall time, and separate CDP
          // round-trips (waitFor -> clickSelector -> waitFor) can burn that
          // under SwiftShader. Pausing here keeps it live for the camera and
          // canvas assertions below.
          const pause = document.querySelector('[data-testid="spectacle-pause"]');
          if (pause && pause.getAttribute('data-paused') !== 'true') pause.click();
          return { momentum, count, raw: strip.getAttribute('data-momentum') };
        },
        15000,
        40,
        'the seeded quick fall did not trigger a Crowd Surge'
      );
      // The in-page click above must have held the clock; confirm it before
      // reading the (now frozen) surge state.
      await driver.waitFor(
        () => document.querySelector('[data-testid="spectacle-pause"]')?.getAttribute('data-paused') === 'true',
        3000,
        20,
        'the arena show did not pause when the Crowd Surge was triggered'
      );

      const postSurge = await readArenaMomentumSurface(driver, { scroll: true });
      assertArenaMomentumStrip(postSurge, 'LA-08 active Crowd Surge');
      assert.equal(postSurge.raw.surge, 'true', 'the seeded fall should leave a live Crowd Surge');
      assert.ok(Number(postSurge.raw.surgeCount) >= 1, 'the seeded fall should increment data-surge-count');
      assert.equal(postSurge.raw.momentum, String(surged.momentum), 'the paused strip momentum should not change mid-assert');
      assert.notEqual(Number(postSurge.raw.momentum), 90, 'the enemy fall must change the momentum value');
      assert.equal(Number(postSurge.raw.surgeCount), Number(surged.count), 'pausing must not change the surge count');
      // Every legal post-fall value is (90 + 55×falls + 15×combos) mod 100 with
      // the crossed thresholds counted as surges. A combo may land in the same
      // batch, so accept any such carry-over while still pinning the +55/+15
      // gain math (no other delta may appear).
      const legalMomentum = new Set();
      for (let falls = 1; falls <= 4; falls += 1) {
        for (let combos = 0; combos <= 4; combos += 1) {
          let remaining = 90 + 55 * falls + 15 * combos;
          let surges = 0;
          while (remaining >= 100) {
            remaining -= 100;
            surges += 1;
          }
          if (surges >= 1) legalMomentum.add(remaining);
        }
      }
      assert.ok(
        legalMomentum.has(Number(postSurge.raw.momentum)),
        `post-fall momentum ${postSurge.raw.momentum} is not a legal +55/+15 carry-over from 90`
      );
      assert.match(postSurge.text, /CROWD SURGE ACTIVE — \d+s/i, 'the active strip should show the surge countdown');
      assert.match(postSurge.text, /House \+15% damage/i, 'the active strip should show the surge damage effect');
      assert.match(postSurge.text, /\+15% attack speed/i, 'the active strip should show the surge attack-speed effect');
      assert.match(postSurge.text, /\+10% move/i, 'the active strip should show the surge move effect');
      assert.equal(postSurge.activePresets.includes('action'), true, 'the surge pill check should run in the Action view');
      assert.equal(postSurge.pill.exists, true, 'the Action view should render the stage CROWD SURGE pill while surged');
      assert.equal(postSurge.pill.visible, true, 'the stage CROWD SURGE pill should be visible in the Action view');
      assert.match(postSurge.pill.text, /CROWD SURGE/i, 'the stage pill should say CROWD SURGE');
      assert.match(postSurge.pill.text, /\d+s/i, 'the stage pill should include the remaining surge seconds');
      assert.equal(postSurge.pill.pointerEvents, 'none', 'the stage pill must not swallow pointer events');

      // --- Dedicated Imperator clean shot during the surge ------------------
      // The stage HUD + surge pill hide (clean cut), while the momentum strip
      // outside the stage must stay visible and keep showing the live engine
      // state. The Imperial inset survives and the WebGL canvas stays non-blank.
      await clickCameraPreset(driver, 'imperator');
      await driver.waitFor(
        () => {
          const active = (id) =>
            document.querySelector(`[data-testid="camera-preset-${id}"]`)?.getAttribute('data-active');
          return active('imperator') === 'true' && active('action') === 'false';
        },
        3000,
        20,
        'selecting the Imperator camera did not activate it during the Crowd Surge'
      );
      const clean = await readArenaMomentumSurface(driver, { scroll: true });
      assertArenaMomentumStrip(clean, 'LA-08 Imperator clean shot');
      assert.equal(clean.raw.surge, 'true', 'the paused surge should survive switching to the Imperator cut');
      assert.equal(clean.raw.momentum, postSurge.raw.momentum, 'the momentum value should be unchanged by the camera cut');
      assert.equal(clean.stageHud.crowdMeterVisible, false, 'the Imperator clean shot must hide the stage crowd meter');
      assert.equal(clean.stageHud.barkerVisible, false, 'the Imperator clean shot must hide the Barker box');
      assert.equal(clean.pill.exists, false, 'the stage CROWD SURGE pill must not render in the dedicated clean shot');
      assert.match(clean.text, /CROWD SURGE ACTIVE/i, 'the strip outside the stage must keep showing the surge');
      const cleanWave9 = await readArenaWave9Surface(driver, { scroll: true });
      assertImperialInsetVisible(cleanWave9, 'LA-08 Imperator clean shot with an active surge');
      assert.equal(cleanWave9.camera.imperator, 'true', 'the Imperator preset should still be active');
      assert.equal(cleanWave9.camera.action, 'false', 'the Action preset should be unset in the clean shot');
      const cleanFrame = await captureNonBlankArenaCanvas(driver, 'LA-08 Imperator clean shot with an active surge');
      assert.equal(cleanFrame.stats.isBlank, false, 'the Imperator clean-shot canvas should be non-blank');

      // Back to Action: the stage pill must return while the surge is still live.
      await clickCameraPreset(driver, 'action');
      await driver.waitFor(
        () => {
          const active = (id) =>
            document.querySelector(`[data-testid="camera-preset-${id}"]`)?.getAttribute('data-active');
          return (
            active('action') === 'true' &&
            active('imperator') === 'false' &&
            Boolean(document.querySelector('[data-testid="arena-crowd-surge"]'))
          );
        },
        3000,
        20,
        'returning to the Action view did not restore the stage CROWD SURGE pill'
      );
      const backToAction = await readArenaMomentumSurface(driver, { scroll: true });
      assert.equal(backToAction.pill.exists, true, 'the stage CROWD SURGE pill should return in the Action view');
      assert.equal(backToAction.pill.visible, true, 'the restored stage CROWD SURGE pill should be visible');
      assert.equal(backToAction.stageHud.crowdMeterVisible, true, 'the Action view should restore the stage crowd meter');

      await driver.clearErrorsAndAssertClean('LA-08');
    },
  });

  register({
    id: 'LA-09',
    tier: 1,
    feature: 'LA',
    track: 'living_arena',
    name: 'Wave 11: Focus on the Sand folds every mounted briefing panel with display:none, scrolls the show to the top, lifts the stage into one 1440x900 screen, and restores the briefing on toggle-off',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.launchGladiatorGamesWatch();
      await driver.waitFor(
        () =>
          Boolean(document.querySelector('[data-testid="arena-focus-toggle"]')) &&
          Boolean(document.querySelector('[data-testid="arena-fight-plan"]')) &&
          Boolean(document.querySelector('[data-testid="arena-wager"]')) &&
          Boolean(document.querySelector('[data-testid="arena-momentum"]')),
        8000,
        20,
        'the live arena show did not mount its focus toggle and briefing panels'
      );
      // Freeze the real-time clock so every assertion below reads a static show.
      await driver.pauseArenaShow();
      // Pause is clicked through scrollIntoView; put the show root back at its
      // top so "before" is the same starting frame Focus on the Sand restores.
      await driver.cdp.evaluate(() => {
        const root = document.querySelector('[data-testid="combat-arena-3d"]');
        if (root) root.scrollTop = 0;
      });

      // --- Before: the briefing is mounted, visible and pushes the stage down -
      const before = await readArenaFocusSurface(driver);
      assert.ok(before.root, 'LA-09: the arena show root did not render');
      assert.equal(before.viewport.width, 1440, 'LA-09 runs at 1440x900');
      assert.equal(before.viewport.height, 900, 'LA-09 runs at 1440x900');
      assert.equal(before.root.show, 'live', 'LA-09 needs a live arena show');
      assert.equal(before.root.focusClass, false, 'Focus mode must start off (no arena-focus-mode class)');
      assert.equal(before.root.scrollTop, 0, 'the before frame should be at the top of the show root');

      assert.ok(before.toggle, 'arena-focus-toggle did not render');
      assert.equal(before.toggle.text, 'Focus on the Sand', 'the off label should be Focus on the Sand');
      assert.equal(before.toggle.ariaPressed, 'false', 'the off toggle should have aria-pressed=false');
      assertArenaFocusBoxVisible(before.toggle.box, 'LA-09 focus toggle (off)');
      assert.ok(before.header, 'the sticky show header did not render');
      assert.equal(before.header.position, 'sticky', 'the show header must be sticky');
      assertArenaFocusBoxVisible(before.header.box, 'LA-09 sticky show header (before)');

      const presentBriefings = before.briefings.filter((entry) => entry.present);
      for (const id of ARENA_FOCUS_LIVE_BRIEFING_IDS) {
        const entry = before.briefings.find((b) => b.id === id);
        assert.equal(entry?.present, true, `${id} did not exist in the live arena show`);
      }
      assert.ok(presentBriefings.length >= 5, `expected at least 5 mounted briefing panels (got ${presentBriefings.length})`);
      const visibleBefore = presentBriefings.filter((entry) => entry.visible);
      assert.ok(
        visibleBefore.length >= 5,
        `the live briefing panels should be visible before toggling (visible ${visibleBefore.length}/${presentBriefings.length})`
      );
      const planBefore = before.briefings.find((entry) => entry.id === 'arena-fight-plan');
      assert.equal(planBefore.visible, true, 'the Fight Plan panel should be visible before Focus on the Sand');
      assert.ok(planBefore.height > 40, `the Fight Plan panel should have a real layout box before focus (h=${planBefore.height})`);
      assertArenaFocusBoxVisible(before.rail, 'LA-09 fighter rail (before)');
      assertArenaFocusBoxVisible(before.momentum, 'LA-09 momentum strip (before)');
      assertArenaFocusBoxVisible(before.stage, 'LA-09 3D stage (before)');
      assertArenaFocusBoxVisible(before.canvas, 'LA-09 3D canvas (before)');
      assert.ok(before.canvas.drawingWidth > 0 && before.canvas.drawingHeight > 0, 'the 3D canvas should have a drawable backing store');
      assertArenaFocusBoxVisible(before.cameraBar, 'LA-09 camera bar (before)');
      assertArenaFocusBoxVisible(before.pause, 'LA-09 Pause button (before)');
      assert.ok(
        before.stage.height >= 300,
        `the stage should be at its full pre-focus height (got ${before.stage.height})`
      );

      // Scroll the show root down first so the toggle must also pull it back to
      // the top: a fixed layout alone would leave root.scrollTop > 0.
      const scrollBefore = await driver.cdp.evaluate(() => {
        const root = document.querySelector('[data-testid="combat-arena-3d"]');
        if (!root) return { ok: false, scrollTop: null };
        root.scrollTop = Math.min(600, Math.max(0, root.scrollHeight - root.clientHeight));
        return {
          ok: root.scrollTop > 0,
          scrollTop: root.scrollTop,
          headerSticky: Boolean(
            document
              .querySelector('[data-testid="arena-focus-toggle"]')
              ?.closest('.sticky')
          ),
        };
      });
      assert.equal(scrollBefore.ok, true, `the live show should scroll before the focus toggle (scrollTop=${scrollBefore.scrollTop})`);
      assert.equal(scrollBefore.headerSticky, true, 'the focus toggle should live inside the sticky show header');

      // --- Toggle ON with a real mouse click on the sticky header button ----
      await clickArenaFocusToggle(driver);
      await driver.waitFor(
        () => {
          const root = document.querySelector('[data-testid="combat-arena-3d"]');
          const toggle = document.querySelector('[data-testid="arena-focus-toggle"]');
          return (
            root?.classList.contains('arena-focus-mode') === true &&
            toggle?.getAttribute('aria-pressed') === 'true' &&
            (toggle?.textContent || '').trim() === 'Show Briefing' &&
            root.scrollTop === 0
          );
        },
        3000,
        20,
        'Focus on the Sand did not set the class, aria-pressed/label, or settle root scrollTop at 0'
      );

      const focused = await readArenaFocusSurface(driver);
      assert.equal(focused.root.focusClass, true, 'the show root should carry the arena-focus-mode class while focused');
      assert.equal(focused.root.show, 'live', 'the show should still be live in Focus on the Sand');
      assert.equal(focused.root.scrollTop, 0, 'the show root scrollTop should settle at 0 in Focus mode');
      assert.ok(focused.toggle, 'the focus toggle must stay mounted in Focus mode');
      assert.equal(focused.toggle.text, 'Show Briefing', 'the on label should read Show Briefing');
      assert.equal(focused.toggle.ariaPressed, 'true', 'the on toggle should have aria-pressed=true');
      assert.match(
        focused.toggle.ariaLabel || '',
        /Show the Fight Plan, wagers and briefings/i,
        'the on toggle aria-label should offer to show the briefing again'
      );
      assert.match(
        focused.toggle.title || '',
        /Show the Fight Plan, wagers and briefings/i,
        'the on toggle title should offer to show the briefing again'
      );
      assertArenaFocusBoxVisible(focused.toggle.box, 'LA-09 focus toggle (on)');

      // Every briefing panel that mounted before the toggle must still be in
      // the DOM (state stays reachable) but compute display:none and collapse.
      for (const entry of presentBriefings) {
        const after = focused.briefings.find((b) => b.id === entry.id);
        assert.equal(after?.present, true, `${entry.id} should stay mounted while the briefing is hidden`);
        assert.equal(
          after.display,
          'none',
          `${entry.id} should compute display:none in Focus mode (got ${after.display})`
        );
        assert.equal(after.width, 0, `${entry.id} should collapse to zero width while hidden`);
        assert.equal(after.height, 0, `${entry.id} should collapse to zero height while hidden`);
      }
      const visibleFocused = focused.briefings.filter((entry) => entry.present && entry.display !== 'none');
      assert.equal(visibleFocused.length, 0, `no briefing panel may stay displayed in Focus mode (${visibleFocused.map((b) => b.id).join(', ')})`);
      for (const id of ARENA_FOCUS_LIVE_BRIEFING_IDS) {
        assert.equal(
          focused.briefings.find((b) => b.id === id)?.display,
          'none',
          `${id} should be hidden by Focus on the Sand`
        );
      }

      // The rail, momentum strip, 3D stage/canvas, sticky header, camera bar,
      // Pause and the Imperial inset must survive Focus mode.
      assertArenaFocusBoxVisible(focused.header.box, 'LA-09 sticky show header (focused)');
      assert.equal(focused.header.position, 'sticky', 'the show header should stay sticky in Focus mode');
      assert.ok(
        focused.header.box.top >= -1 && focused.header.box.top <= 1,
        `the sticky header should sit at the top of the viewport (top ${focused.header.box.top})`
      );
      assertArenaFocusBoxVisible(focused.rail, 'LA-09 fighter rail (focused)');
      assertArenaFocusBoxVisible(focused.momentum, 'LA-09 momentum strip (focused)');
      assertArenaFocusBoxVisible(focused.stage, 'LA-09 3D stage (focused)');
      assertArenaFocusBoxVisible(focused.canvas, 'LA-09 3D canvas (focused)');
      assert.ok(focused.canvas.drawingWidth > 0 && focused.canvas.drawingHeight > 0, 'the 3D canvas should still own a drawable backing store');
      assertArenaFocusBoxVisible(focused.cameraBar, 'LA-09 camera bar (focused)');
      assertArenaFocusBoxVisible(focused.pause, 'LA-09 Pause button (focused)');
      assertArenaFocusBoxVisible(focused.inset, 'LA-09 Imperial Box inset (focused)');
      assert.ok(
        focused.stage.width >= 600 && focused.stage.height >= 240,
        `the focused stage should stay above the 600x240 inset threshold (${focused.stage.width}x${focused.stage.height})`
      );

      // Folding the briefing lifts the stage and fits header + rail + momentum
      // strip + full stage inside the one 1440x900 screen.
      assert.ok(
        focused.stage.top < before.stage.top - 100,
        `the stage top should move higher after the briefing collapses (before ${before.stage.top}, after ${focused.stage.top})`
      );
      assert.ok(
        focused.rail.top >= focused.header.box.bottom - 1,
        'the fighter rail should sit directly below the sticky header in Focus mode'
      );
      assert.ok(
        focused.momentum.bottom <= focused.stage.top + 1,
        'the momentum strip should stay above the stage in Focus mode'
      );
      assert.ok(
        focused.stage.bottom <= focused.viewport.height + 1,
        `the focused stage should fit one screen (stage bottom ${focused.stage.bottom}, viewport ${focused.viewport.height})`
      );
      assert.ok(
        focused.root.scrollHeight < before.root.scrollHeight,
        `the focused show should collapse its scroll height (before ${before.root.scrollHeight}, after ${focused.root.scrollHeight})`
      );

      // --- Toggle OFF: the briefing comes back and the layout is restored -----
      await clickArenaFocusToggle(driver);
      await driver.waitFor(
        () => {
          const root = document.querySelector('[data-testid="combat-arena-3d"]');
          const toggle = document.querySelector('[data-testid="arena-focus-toggle"]');
          return (
            root?.classList.contains('arena-focus-mode') === false &&
            toggle?.getAttribute('aria-pressed') === 'false' &&
            (toggle?.textContent || '').trim() === 'Focus on the Sand'
          );
        },
        3000,
        20,
        'turning Focus on the Sand off did not clear the class or restore the toggle state'
      );

      const restored = await readArenaFocusSurface(driver);
      assert.equal(restored.root.focusClass, false, 'turning focus off should remove the arena-focus-mode class');
      assert.equal(restored.root.show, 'live', 'the show should remain live after toggling focus off');
      assert.equal(restored.toggle.text, 'Focus on the Sand', 'the off label should return Focus on the Sand');
      assert.equal(restored.toggle.ariaPressed, 'false', 'turning focus off should restore aria-pressed=false');
      assertArenaFocusBoxVisible(restored.toggle.box, 'LA-09 focus toggle (restored)');
      for (const entry of presentBriefings) {
        const after = restored.briefings.find((b) => b.id === entry.id);
        assert.equal(after?.present, true, `${entry.id} should remain mounted after toggling focus off`);
        assert.notEqual(after.display, 'none', `${entry.id} should be displayed again after toggling focus off`);
        assert.ok(
          after.width > 0 && after.height > 0,
          `${entry.id} should regain its layout box after toggling focus off (${after.width}x${after.height})`
        );
      }
      const planRestored = restored.briefings.find((entry) => entry.id === 'arena-fight-plan');
      assert.equal(planRestored.visible, true, 'the Fight Plan panel should be visible again after toggling focus off');
      assert.ok(
        restored.stage.top >= before.stage.top - 4,
        `the stage should drop back below the restored briefing (before ${before.stage.top}, restored ${restored.stage.top})`
      );
      assert.ok(restored.root.scrollHeight >= before.root.scrollHeight - 4, 'the restored briefing should restore the show scroll height');

      await driver.clearErrorsAndAssertClean('LA-09');
    },
  });

  // --- Wave 12–14: The Eight Callings of the Ludus ----------------------------
  // The panel lives full-width below both Arena columns in Polity -> Arena.
  // The baseline hegemon boot has no slaves, inmates, prisoners or remains and
  // only one tamed (active) beast, so every offer except the Beastmaster's hunt
  // and the Chemist's 60-energy tincture shows its disabled reason. A
  // calling-ready roster is seeded into the real autosave and loaded through
  // the real Save & Load flow.
  //
  // This box's headless SwiftShader Chrome dies after ~32s of soft-GL, so the
  // panel/trade assertions (LA-10, LA-13) and the real arena-show launch
  // (LA-11, LA-14) are separate tests, each with a fresh browser. Clicks are the
  // app's own DOM button clicks (the same route as activateButtonByText): a
  // pointer click that has to scroll this tall tab costs several seconds under
  // SwiftShader.

  const C_CALLING_IDS = [
    'breeder',
    'slaver',
    'beastmaster',
    'psychiatrist',
    'executioner',
    'eugenicist',
    'chemist',
    'libitinarius',
  ];
  const C_OFFICE_BY_CALLING = {
    breeder: 'free',
    slaver: 'free',
    beastmaster: 'free',
    psychiatrist: 'psychiatrist',
    executioner: 'executioner',
    eugenicist: 'eugenicist',
    chemist: 'chemist',
    libitinarius: 'libitinarius',
  };
  // Exact disabled reasons on the unseeded hegemon roster. The Beastmaster's
  // hunt and the Chemist's tincture batch are the only offers already enabled.
  const C_BASELINE_LOCKS = {
    'arena-calling-trade-breeder': 'A tamed beast of generation 1+ is needed.',
    'arena-calling-spectacle-breeder': 'A living tier-2+ spliced slave is needed.',
    'arena-calling-trade-slaver': 'A healthy non-active slave is needed.',
    'arena-calling-spectacle-slaver': 'A living slave is needed.',
    'arena-calling-trade-beastmaster': 'A non-active tamed beast is needed.',
    'arena-calling-trade-psychiatrist': 'An asylum inmate is needed for a consultation.',
    'arena-calling-spectacle-psychiatrist': 'An asylum inmate is needed for the Asylum Games.',
    'arena-calling-trade-executioner': 'A war captive under your seal is needed.',
    'arena-calling-spectacle-executioner':
      'Someone condemned — an asylum inmate, captive or Unterkind — is needed.',
    'arena-calling-trade-eugenicist': 'A living slave is needed for the pedigree assay.',
    'arena-calling-spectacle-eugenicist': 'A living tier-2+ spliced slave is needed.',
    'arena-calling-spectacle-chemist': 'A war captive is needed for the dosed games.',
    'arena-calling-trade-libitinarius': 'A body awaiting the rites is needed.',
    'arena-calling-spectacle-libitinarius': 'An asylum inmate is needed for the Asylum Games.',
  };
  const C_SPECTACLE_PURSE = {
    breeder: 180,
    slaver: 80,
    beastmaster: 140,
    psychiatrist: 110,
    executioner: 120,
    eugenicist: 180,
    chemist: 200,
    libitinarius: 110,
  };
  const C_BOON_TIER0 = {
    breeder: 'Bloodline Pride — Unlocks at Journeyman (30 standing): house +8% max HP.',
    slaver: 'Desperation of the Chain — Unlocks at Journeyman (30 standing): house +8% attack.',
    beastmaster: 'Pack Fury — Unlocks at Journeyman (30 standing): house +8% max HP and attack.',
    psychiatrist: 'Nerves of Steel — Unlocks at Journeyman (30 standing): house +8 starting shield.',
    executioner: 'Deterrence — Unlocks at Journeyman (30 standing): enemy −8% attack.',
    eugenicist:
      'Selective Perfection — Unlocks at Journeyman (30 standing): house +8% max HP and +8 starting shield.',
    chemist:
      'Adrenal Fire — Unlocks at Journeyman (30 standing): house +8% attack and +8 starting shield.',
    libitinarius: 'Grave Tithe — Unlocks at Journeyman (30 standing): enemy −8% max HP.',
  };

  const eightCallingsClick = async (driver, selector, label = selector) => {
    const clicked = await driver.cdp.evaluate((sel) => {
      const el = document.querySelector(sel);
      if (!el) return { found: false };
      if (el.disabled) return { found: true, disabled: true };
      el.click();
      return { found: true, disabled: false };
    }, selector);
    assert.equal(clicked.found, true, `${label}: ${selector} not found`);
    assert.notEqual(clicked.disabled, true, `${label}: ${selector} is disabled`);
  };

  const readEightCallings = (driver) =>
    driver.cdp.evaluate(() => {
      const panel = document.querySelector('[data-testid="arena-callings"]');
      if (!panel) return null;
      const textOf = (el) => (el?.textContent || '').replace(/\s+/g, ' ').trim();
      const treasury = document.querySelector('span[title="Denarius Atlantis Treasury"] strong');
      const bodyOf = (card, id) => card.querySelector(`[id="arena-calling-body-${id}"]`);
      return {
        treasury: Number((treasury?.textContent || '').trim()),
        about: (() => {
          const details = panel.querySelector('[data-testid="arena-callings-about"]');
          if (!details) return null;
          const intro = details.querySelector('p');
          return {
            tag: details.tagName,
            open: Boolean(details.open),
            summary: textOf(details.querySelector('summary')),
            intro: textOf(intro),
            // A closed <details> still gives its paragraphs a layout rect in
            // Chrome; checkVisibility() is what reports the ::details-content
            // content-visibility:hidden state honestly.
            introVisible: intro
              ? typeof intro.checkVisibility === 'function'
                ? intro.checkVisibility({ checkVisibilityCSS: true, contentVisibilityAuto: true })
                : Boolean(intro.getClientRects().length)
              : false,
          };
        })(),
        cards: Array.from(panel.querySelectorAll('article[data-calling]')).map((card) => {
          const id = card.getAttribute('data-calling') || '';
          const body = bodyOf(card, id);
          const toggle = card.querySelector(`[data-testid="arena-calling-toggle-${id}"]`);
          const progress = card.querySelector('[role="progressbar"]');
          const chips = Array.from(card.querySelectorAll('span'))
            .filter((el) =>
              /^(Trade ready|Trade locked|Spectacle ready|Spectacle locked)/.test(textOf(el))
            )
            .map((el) => ({
              text: textOf(el),
              visible: Boolean(el.getClientRects().length),
            }));
          return {
            id,
            standing: card.getAttribute('data-standing') || '',
            office: card.getAttribute('data-office') || '',
            hasOfficeLabel: /Doctrinal Office/.test(textOf(card)),
            text: textOf(card),
            progress: progress?.getAttribute('aria-valuenow') || '',
            progressLabel: progress?.getAttribute('aria-label') || '',
            progressVisible: Boolean(progress?.getClientRects().length),
            expanded: toggle?.getAttribute('aria-expanded') === 'true',
            blurb: (() => {
              const el = card.querySelector(':scope > p');
              return el ? { text: textOf(el), visible: Boolean(el.getClientRects().length) } : null;
            })(),
            boon: (() => {
              const el = card.querySelector('[data-testid^="arena-calling-boon-"]');
              if (!el) return null;
              return {
                testid: el.getAttribute('data-testid') || '',
                tier: el.getAttribute('data-boon-tier') || '',
                text: textOf(el),
                label: textOf(el.querySelector('strong')),
                visible: Boolean(el.getClientRects().length),
              };
            })(),
            toggle: toggle
              ? {
                  id: toggle.getAttribute('data-testid') || '',
                  expanded: toggle.getAttribute('aria-expanded'),
                  controls: toggle.getAttribute('aria-controls'),
                  visible: Boolean(toggle.getClientRects().length),
                  text: textOf(toggle),
                }
              : null,
            body: body
              ? {
                  id: body.id,
                  hidden: Boolean(body.hidden),
                  rects: body.getClientRects().length,
                  visible: Boolean(body.getClientRects().length),
                }
              : null,
            chips,
            buttons: Array.from(card.querySelectorAll('button[data-testid]'))
              .filter(
                (b) => !(b.getAttribute('data-testid') || '').startsWith('arena-calling-toggle-')
              )
              .map((b) => ({
                id: b.getAttribute('data-testid') || '',
                disabled: Boolean(b.disabled),
                title: b.getAttribute('title') || '',
                text: textOf(b),
              })),
          };
        }),
      };
    });

  const eightCallingsCard = (panel, id) => panel.cards.find((card) => card.id === id);
  const eightCallingsButton = (card, id) => card?.buttons.find((b) => b.id === id);

  async function openEightCallingsPanel(driver) {
    await driver.cdp.evaluate(() => {
      const re = /^Polity$/i;
      const nav = document.querySelector('nav[aria-label="Campaign Theaters"]');
      Array.from(nav?.querySelectorAll('button') || [])
        .find((b) => re.test((b.textContent || '').trim()))
        ?.click();
    });
    await driver.waitFor(
      () => Boolean(document.querySelector('[data-testid="polity-subtab-arena"]')),
      5000,
      40,
      'Arena sub-tab did not render'
    );
    await driver.cdp.evaluate(() =>
      document.querySelector('[data-testid="polity-subtab-arena"]')?.click()
    );
    await driver.waitFor(
      () => Boolean(document.querySelector('[data-testid="arena-callings"]')),
      6000,
      40,
      'The Eight Callings panel did not mount in the Arena tab'
    );
  }

  async function seedEightCallingsRoster(driver, standings = null, extras = null) {
    // Let the boot-time autosave debounce settle before rewriting its payload.
    await sleep(900);
    return await driver.cdp.evaluate((key, seededStanding, seedingExtras) => {
      const raw = localStorage.getItem(key);
      if (!raw) return { ok: false, reason: 'no autosave archive' };
      let archive;
      try {
        archive = JSON.parse(raw);
      } catch {
        return { ok: false, reason: 'autosave archive is not valid JSON' };
      }
      const payload = archive?.autosave?.payload;
      const camp = payload?.campaign;
      if (!camp) return { ok: false, reason: 'no campaign in the autosave' };
      if (payload.combat) return { ok: false, reason: 'expected a non-combat autosave before seeding' };
      const panther = (camp.pets || []).find((pet) => pet.id === 'beast_caspian_panther');
      if (!panther) return { ok: false, reason: 'the base Caspian panther fixture was not found' };
      // Tame a non-active beast at generation 1: enables both the Breeder's
      // stud contract and the Beastmaster's menagerie sale while leaving
      // Brutus (the active hound) for the Beast Hunt.
      panther.tamed = true;
      panther.generation = Math.max(1, Number(panther.generation) || 0);
      camp.pets = [
        ...(camp.pets || []),
        {
          id: 'e2e_calling_beast',
          name: 'Ferrum (E2E Tamed Beast)',
          species: 'Test Beast',
          origin: 'Wild Beast',
          summary: 'A tamed beast seeded for the Eight Callings smoke.',
          costDinarii: 100,
          tamed: true,
          loyalty: 70,
          stats: { maxHp: 60, attack: 10, armor: 2, moveRange: 3 },
          abilityId: 'beast_bite',
          generation: 1,
        },
      ];
      // One healthy non-active tier-2 spliced slave: auction lot, Ludi
      // Monstrorum and the Slaver's own Ludi Servorum spectacle.
      camp.slaves = [
        ...(camp.slaves || []),
        {
          id: 'e2e_calling_slave',
          name: 'Calla (E2E Spliced Slave)',
          gender: 'female',
          origin: 'Captive',
          capturedCycle: camp.cycle ?? 1,
          stats: { might: 6, agility: 6, intellect: 4, charisma: 4, cunning: 5, resilience: 6 },
          working: false,
          health: 85,
          workRate: 50,
          rations: 'full',
          geneticTier: 2,
          combatLevel: 2,
        },
      ];
      // Wave 14 subject-choice proof: an optional second, more expensive slave
      // (appraisal 97 vs Calla's 87) so the Slaver card has two selectable
      // auction lots while the cheapest stays the automatic default.
      // Only LA-16 passes this; every other caller keeps its one-slave roster.
      if (seedingExtras && seedingExtras.extraSlave) {
        const extra = seedingExtras.extraSlave;
        camp.slaves = [
          ...camp.slaves,
          {
            id: extra.id,
            name: extra.name,
            gender: 'male',
            origin: 'Captive',
            capturedCycle: camp.cycle ?? 1,
            stats: { might: 8, agility: 5, intellect: 3, charisma: 2, cunning: 4, resilience: 8 },
            working: false,
            health: extra.health,
            workRate: extra.workRate,
            rations: 'full',
            geneticTier: extra.geneticTier,
            combatLevel: 1,
          },
        ];
      }
      // One asylum inmate for the Psychiatrist's consultation / Ludi Asyli.
      camp.asylumInmates = [
        ...(camp.asylumInmates || []),
        {
          id: 'e2e_calling_inmate',
          name: 'Sextus (E2E Inmate)',
          originKind: 'citizen',
          originId: 'cit_e2e_calling',
          psyche: 22,
          disorder: 'E2E Melancholia',
          criminalRecord: 18,
          institutionalized: true,
          enslaved: false,
          tortured: false,
          committedCycle: camp.cycle ?? 1,
        },
      ];
      // Wave 16: optional second inmate so the Psychiatrist's practice subject
      // selector (and the Psychiatrist calling spectacle selector) render with
      // more than one eligible subject.
      if (seedingExtras && seedingExtras.extraInmate) {
        const extra = seedingExtras.extraInmate;
        camp.asylumInmates = [
          ...camp.asylumInmates,
          {
            id: extra.id,
            name: extra.name,
            originKind: 'citizen',
            originId: 'cit_e2e_calling',
            psyche: extra.psyche,
            disorder: extra.disorder ?? 'E2E Mania',
            criminalRecord: extra.criminalRecord,
            institutionalized: true,
            enslaved: false,
            tortured: false,
            committedCycle: camp.cycle ?? 1,
          },
        ];
      }
      // Wave 14: one war captive (Executioner trade + rooster farce + Ludi
      // Captivorum) and one unburied remains record (Libitinarius rites).
      camp.prisoners = [
        ...(camp.prisoners || []),
        {
          id: 'e2e_calling_prisoner',
          name: 'Drusus (E2E War Captive)',
          originNationId: camp.nations?.[0]?.id ?? 'e2e_nation',
          originNationName: camp.nations?.[0]?.name ?? 'E2E Enemy',
          source: 'siege',
          capturedCycle: camp.cycle ?? 1,
          infoValue: 55,
          broken: false,
        },
      ];
      camp.remains = [
        ...(camp.remains || []),
        {
          id: 'e2e_calling_remains',
          name: 'Lucius (E2E Remains)',
          kind: 'other',
          cause: 'E2E arena death',
          cycle: camp.cycle ?? 1,
          location: 'Ludus',
        },
      ];
      // 60.5 energy: enough for the Chemist's 20-energy alembic, and the .5
      // proves the trade deducts exactly 20 without flooring the stockpile.
      camp.energyStockpile = 60.5;
      // Wave 13: optional calling-standing fixture for the rank boon proof.
      // Callers that pass nothing keep the untouched standing-0 roster that
      // LA-10/LA-11 assert; LA-12/LA-14 seed explicit tiers.
      if (seededStanding && typeof seededStanding === 'object') {
        const callings = { ...(camp.arenaCallings || {}) };
        for (const [id, standing] of Object.entries(seededStanding)) {
          callings[id] = { standing, trades: 0, spectacles: 0 };
        }
        camp.arenaCallings = callings;
      }
      // Wave 16: optional held Doctrinal Office. The base autostart roster is
      // the legitimate hegemon chain (aspirans → civis → vetting_agent →
      // legifer → consiliarius_ethicorum), which already satisfies the
      // requirement by which both the Eugenicist and the Psychiatrist follow
      // the Legifer, so appending the office keeps the unlock closure valid.
      if (seedingExtras && seedingExtras.currentOfficeId) {
        const officeId = seedingExtras.currentOfficeId;
        camp.currentOfficeId = officeId;
        camp.unlockedOfficeIds = Array.from(
          new Set([...(camp.unlockedOfficeIds || []), officeId])
        );
      }
      // Wave 18: optional Chancery-audit fixtures. "in power" is the same
      // predicate the engine and panel use (markusAttention.takenOver).
      if (seedingExtras && seedingExtras.markusInPower) {
        camp.markusAttention = {
          ...(camp.markusAttention || {}),
          tier: 2,
          noticeCount: 2,
          lastTutorCycle: camp.cycle ?? 1,
          seenLineIds: [],
          takenOver: true,
        };
      }
      if (seedingExtras && typeof seedingExtras.markusDispleasure === 'number') {
        camp.markusDispleasure = seedingExtras.markusDispleasure;
      }
      localStorage.setItem(key, JSON.stringify(archive));
      return {
        ok: true,
        dinarii: camp.dinarii,
        cycle: camp.cycle,
        currentOfficeId: camp.currentOfficeId,
        tamedBeasts: camp.pets.filter((pet) => pet.tamed).map((pet) => pet.id),
        slaves: camp.slaves.length,
        inmates: camp.asylumInmates.length,
        prisoners: camp.prisoners.length,
        remains: camp.remains.length,
        energyStockpile: camp.energyStockpile,
        theater: payload.theater ?? null,
        callings: camp.arenaCallings ?? null,
        markusInPower: Boolean(camp.markusAttention?.takenOver || camp.markusTakeover),
        markusDispleasure: camp.markusDispleasure ?? 0,
        imperialSuspicion: camp.imperialSuspicion ?? 0,
        dominance: camp.dominance ?? 0,
        agentIds: (camp.autonomousAgents || []).map((agent) => agent.id),
        remainsCount: (camp.remains || []).length,
      };
    }, SAVE_STORAGE_KEY, standings, extras);
  }

  async function loadSeededEightCallings(driver, label) {
    await loadAutosaveThroughSaveDialog(driver, label);
    // Loading keeps the Arena tab mounted; if the subtab state ever resets,
    // reopen it before waiting for the seeded offers.
    const panelMounted = await driver.cdp.evaluate(() =>
      Boolean(document.querySelector('[data-testid="arena-callings"]'))
    );
    if (!panelMounted) {
      await driver.cdp.evaluate(() =>
        document.querySelector('[data-testid="polity-subtab-arena"]')?.click()
      );
    }
    await driver.waitFor(
      () => {
        const panel = document.querySelector('[data-testid="arena-callings"]');
        const trade = document.querySelector('[data-testid="arena-calling-trade-slaver"]');
        return Boolean(panel) && Boolean(trade) && !trade.disabled;
      },
      6000,
      40,
      `loading the seeded autosave did not enable the Eight Callings offers (${label})`
    );
  }

  // --- Wave 16: Doctrinal Office Practica ------------------------------------
  const OFFICE_PRACTICE_ORDER = [
    'eugenicist',
    'chemist',
    'psychiatrist',
    'executioner',
    'libitinarius',
  ];
  const OFFICE_PRACTICE_NAMES = {
    eugenicist: 'Eugenicist',
    chemist: 'Chemist',
    psychiatrist: 'Psychiatrist',
    executioner: 'Executioner',
    libitinarius: 'Libitinarius',
  };
  const OFFICE_BANNER_ART = {
    eugenicist: 'office_eugenicist_magister_generis.jpg',
    chemist: 'office_chemist_magister_chemiae.jpg',
    psychiatrist: 'office_psychiatrist_medicus_mentis.jpg',
    executioner: 'office_executioner_carnifex_imperii.jpg',
    libitinarius: 'office_libitinarius_undertaker_of_the_marble.jpg',
  };
  const OFFICE_LEGEND_PHRASES = [
    'Feral: +15% attack (min +2), −10% max HP',
    'Serene: +8 shield',
    // Wave 22: Devout also grants +4 shield in the derived psych legend.
    'Devout: +15% max HP (min +2), +4 shield, −5% attack',
    'Lucid: +10% attack, +4 shield',
    'Steady has no effect',
  ];

  const readOfficePractices = (driver) =>
    driver.cdp.evaluate(() => {
      const panel = document.querySelector('[data-testid="office-practices"]');
      if (!panel) return null;
      const textOf = (el) => (el?.textContent || '').replace(/\s+/g, ' ').trim();
      const legend = panel.querySelector('[data-testid="office-practica-psych-legend"]');
      const auditStrip = panel.querySelector('[data-testid="office-practica-audit"]');
      const auditImg = auditStrip?.querySelector('img') ?? null;
      const imgState = (img) =>
        img
          ? {
              src: img.getAttribute('src') || '',
              complete: Boolean(img.complete),
              naturalWidth: img.naturalWidth,
              visible: img.getClientRects().length > 0,
            }
          : null;
      return {
        title: textOf(panel.querySelector('h4')),
        legend: legend ? textOf(legend) : null,
        legendVisible: Boolean(legend && legend.getClientRects().length),
        auditStrip: auditStrip
          ? {
              exists: true,
              inPower: auditStrip.getAttribute('data-markus-in-power'),
              text: textOf(auditStrip),
              img: imgState(auditImg),
            }
          : { exists: false, inPower: null, text: '', img: null },
        cards: Array.from(panel.querySelectorAll('article[data-office-practice]')).map((card) => {
          const select = card.querySelector('select');
          const toggle = card.querySelector('[data-testid^="office-practice-toggle-"]');
          const body = card.querySelector('[id^="office-practice-body-"]');
          const banner = body?.querySelector('img') ?? null;
          const bodyVisible = Boolean(
            body &&
              !body.hidden &&
              body.getClientRects().length > 0 &&
              body.getBoundingClientRect().height > 0
          );
          return {
            id: card.getAttribute('data-office-practice') || '',
            used: card.getAttribute('data-practice-used') === 'true',
            officeHeld: card.getAttribute('data-practice-office-held') === 'true',
            text: textOf(card),
            toggle: {
              id: toggle?.getAttribute('data-testid') || '',
              expanded: toggle?.getAttribute('aria-expanded') ?? null,
              controls: toggle?.getAttribute('aria-controls') || '',
            },
            body: {
              id: body?.id || '',
              hidden: body ? Boolean(body.hidden) : null,
              rects: body ? body.getClientRects().length : 0,
              visible: bodyVisible,
            },
            banner: imgState(banner),
            audit: Array.from(card.querySelectorAll('[data-testid^="office-practice-audit-"]')).map(
              (chip) => ({
                id: chip.getAttribute('data-testid') || '',
                verdict: chip.getAttribute('data-audit-verdict') || '',
                text: textOf(chip),
              })
            ),
            buttons: Array.from(card.querySelectorAll('button[data-protocol]')).map((button) => ({
              id: button.getAttribute('data-testid') || '',
              protocol: button.getAttribute('data-protocol') || '',
              text: textOf(button),
              title: button.getAttribute('title') || '',
              disabled: Boolean(button.disabled),
            })),
            select: select
              ? {
                  id: select.getAttribute('data-testid') || '',
                  value: select.value,
                  aria: select.getAttribute('aria-label') || '',
                  disabled: Boolean(select.disabled),
                  options: Array.from(select.options).map((option) => ({
                    value: option.value,
                    text: textOf(option),
                  })),
                }
              : null,
          };
        }),
      };
    });

  const readOfficeCalling = (driver, callingId) =>
    driver.cdp.evaluate((id) => {
      const card = document.querySelector(`article[data-calling="${id}"]`);
      if (!card) return null;
      const textOf = (el) => (el?.textContent || '').replace(/\s+/g, ' ').trim();
      const button = card.querySelector(`[data-testid="arena-calling-spectacle-${id}"]`);
      const select = card.querySelector(`[data-testid="arena-calling-spectacle-subject-${id}"]`);
      const block = button?.parentElement;
      return {
        text: textOf(card),
        detail: textOf(block?.querySelector('p')),
        button: button
          ? {
              text: textOf(button),
              title: button.getAttribute('title') || '',
              disabled: Boolean(button.disabled),
            }
          : null,
        select: select
          ? {
              value: select.value,
              aria: select.getAttribute('aria-label') || '',
              disabled: Boolean(select.disabled),
              options: Array.from(select.options).map((option) => ({
                value: option.value,
                text: textOf(option),
              })),
            }
          : null,
      };
    }, callingId);

  const officeCard = (panel, id) => panel.cards.find((card) => card.id === id);
  const officeButton = (card, id) => card?.buttons.find((button) => button.id === id);

  /** Change a <select> through React's real onChange path (native value setter). */
  const setSelectById = async (driver, testId, value, label) => {
    const changed = await driver.cdp.evaluate((tid, nextValue) => {
      const el = document.querySelector(`[data-testid="${tid}"]`);
      if (!el) return { ok: false, reason: `no select ${tid}` };
      const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set;
      setter.call(el, nextValue);
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      return { ok: true, value: el.value };
    }, testId, value);
    assert.equal(
      changed.ok,
      true,
      `${label}: could not choose a subject in ${testId}: ${changed.reason || ''}`
    );
    assert.equal(changed.value, value, `${label}: ${testId} should hold the chosen value ${value}`);
    await driver.waitFor(
      (tid, expected) => document.querySelector(`[data-testid="${tid}"]`)?.value === expected,
      3000,
      30,
      `${label}: ${testId} did not re-render with the chosen subject ${value}`,
      [testId, value]
    );
  };

  /** The office panel is mounted in the Arena tab directly after the callings. */
  const assertOfficePanelBelowCallings = async (driver, label) => {
    const placement = await driver.cdp.evaluate(() => {
      const callings = document.querySelector('[data-testid="arena-callings"]');
      const panel = document.querySelector('[data-testid="office-practices"]');
      if (!callings || !panel) return null;
      return {
        follows: Boolean(
          callings.compareDocumentPosition(panel) & Node.DOCUMENT_POSITION_FOLLOWING
        ),
        officeTop: panel.getBoundingClientRect().top,
        callingsTop: callings.getBoundingClientRect().top,
      };
    });
    assert.ok(placement, `${label}: the arena tab should mount both the callings and office panels`);
    assert.equal(
      placement.follows,
      true,
      `${label}: the office-practices panel should follow the callings panel in the Arena tab`
    );
    assert.ok(
      placement.officeTop > placement.callingsTop,
      `${label}: the office-practices panel should be laid out below the callings panel`
    );
  };

  register({
    id: 'LA-10',
    tier: 1,
    feature: 'LA',
    track: 'living_arena',
    name: 'Wave 12/14: Eight Callings panel — 8 cards / 16 offers with office badges, purse badges and tier-0 hints; baseline disabled reasons, seeded roster enables every offer, Breeder stud trade pays DA, raises standing to 8 and locks for the cycle',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await dismissTransientModals(driver);
      await openEightCallingsPanel(driver);

      // --- Baseline: eight cards, sixteen offers, visible reasons on every lock
      const baseline = await readEightCallings(driver);
      assert.ok(baseline, 'arena-callings must render in the Arena tab');
      assert.deepEqual(
        baseline.cards.map((card) => card.id),
        C_CALLING_IDS,
        'the panel must list the eight callings in order'
      );
      assert.equal(
        baseline.cards.flatMap((card) => card.buttons).length,
        16,
        'each calling must render a trade and a spectacle button'
      );
      for (const card of baseline.cards) {
        const name = card.id.charAt(0).toUpperCase() + card.id.slice(1);
        assert.equal(
          card.office,
          C_OFFICE_BY_CALLING[card.id],
          `${card.id} should expose data-office=${C_OFFICE_BY_CALLING[card.id]}`
        );
        assert.equal(
          card.hasOfficeLabel,
          C_OFFICE_BY_CALLING[card.id] !== 'free',
          `${card.id} should show the Doctrinal Office badge only on the five office callings`
        );
        assert.equal(card.standing, '0', `${card.id} should start at standing 0`);
        assert.equal(card.progress, '0', `${card.id} progressbar should start at 0`);
        assert.equal(card.progressLabel, `${name} standing`);
        assert.match(card.text, /Standing 0\/100/, `${card.id} should show its standing total and rank ladder`);
        assert.match(card.text, /Apprentice/, `${card.id} should start at Apprentice rank`);
        assert.ok(
          card.text.includes(`Purse ${C_SPECTACLE_PURSE[card.id]} DA · Lethal`),
          `${card.id} should show its spectacle purse badge (got "${card.text.slice(0, 200)}")`
        );
        assert.ok(card.boon, `${card.id} should render its rank boon line`);
        assert.equal(
          card.boon.testid,
          `arena-calling-boon-${card.id}`,
          `${card.id} boon line should carry its testid`
        );
        assert.equal(card.boon.tier, '0', `${card.id} should start at boon tier 0`);
        assert.equal(
          card.boon.text,
          C_BOON_TIER0[card.id],
          `${card.id} tier-0 boon line should be the Journeyman unlock hint`
        );
        assert.equal(card.boon.label, C_BOON_TIER0[card.id].split(' — ')[0]);
        assert.equal(
          card.boon.visible,
          card.expanded,
          `${card.id} boon line visibility should follow the Wave 19 callings accordion (expanded=${card.expanded})`
        );
        for (const kind of ['trade', 'spectacle']) {
          assert.ok(
            eightCallingsButton(card, `arena-calling-${kind}-${card.id}`),
            `${card.id} is missing arena-calling-${kind}-${card.id}`
          );
        }
      }
      for (const [buttonId, expectedReason] of Object.entries(C_BASELINE_LOCKS)) {
        const card = baseline.cards.find((entry) => entry.buttons.some((b) => b.id === buttonId));
        const button = eightCallingsButton(card, buttonId);
        assert.equal(button.disabled, true, `baseline ${buttonId} should be disabled on the fresh hegemon roster`);
        assert.equal(button.title, expectedReason, `baseline ${buttonId} should expose its exact disabled reason`);
        assert.match(
          button.text,
          buttonId.includes('-trade-') ? /Trade unavailable/i : /Spectacle unavailable/i,
          `baseline ${buttonId} should label itself unavailable`
        );
      }
      const baselineHunt = eightCallingsButton(
        eightCallingsCard(baseline, 'beastmaster'),
        'arena-calling-spectacle-beastmaster'
      );
      assert.equal(
        baselineHunt.disabled,
        false,
        'the active tamed hound should make the Beast Hunt available on a fresh boot'
      );
      assert.match(baselineHunt.title, /Beast Hunt/, 'the armed hunt title should name its spectacle');
      assert.match(baselineHunt.title, /Lethal card\. /, 'an armed spectacle must warn that the card is lethal');
      assert.match(
        baselineHunt.title,
        /Pack Fury: Unlocks at Journeyman \(30 standing\): house \+8% max HP and attack\.$/,
        'the armed hunt title should end with its tier-0 boon hint'
      );
      assert.equal(baselineHunt.text, 'Stage Spectacle', 'the available hunt should read Stage Spectacle');
      const baselineTincture = eightCallingsButton(
        eightCallingsCard(baseline, 'chemist'),
        'arena-calling-trade-chemist'
      );
      assert.equal(baselineTincture.disabled, false, 'the baseline 60 energy should make the Tincture Batch available');
      assert.equal(baselineTincture.text, 'Trade · +35 DA', 'the Chemist trade should preview its 35 DA base payout');
      assert.equal(
        baselineTincture.title,
        'Distil a tincture batch from 20 energy; the energy is consumed.',
        'the Chemist trade should explain its 20-energy cost'
      );
      assert.deepEqual(
        baseline.cards
          .flatMap((card) => card.buttons)
          .filter((button) => !button.disabled)
          .map((button) => button.id)
          .sort(),
        ['arena-calling-spectacle-beastmaster', 'arena-calling-trade-chemist'],
        'only the Beast Hunt and the Chemist tincture may be armed on the fresh hegemon roster'
      );
      assert.equal(Object.keys(C_BASELINE_LOCKS).length, 14, 'fourteen baseline offers should stay locked');

      // --- Calling-ready roster in the real autosave -> real Save & Load ------
      const seeded = await seedEightCallingsRoster(driver);
      assert.equal(seeded.ok, true, `could not seed the Eight Callings fixture: ${seeded.reason}`);
      assert.equal(seeded.tamedBeasts.includes('beast_molossian_hound'), true, 'Brutus should stay tamed');
      assert.equal(seeded.tamedBeasts.includes('beast_caspian_panther'), true, 'the seeded panther should be tamed');
      assert.equal(seeded.slaves, 1, 'the seeded autosave should carry one slave');
      assert.equal(seeded.inmates, 1, 'the seeded autosave should carry one inmate');
      assert.equal(seeded.prisoners, 1, 'the seeded autosave should carry one war captive');
      assert.equal(seeded.remains, 1, 'the seeded autosave should carry one unburied remains record');
      assert.equal(seeded.energyStockpile, 60.5, 'the seeded autosave should carry 60.5 energy');
      await loadSeededEightCallings(driver, 'LA-10');

      // --- Stocked roster: every one of the sixteen offers is now available --
      const stocked = await readEightCallings(driver);
      assert.ok(stocked, 'the callings panel must still mount after loading the seeded autosave');
      assert.equal(stocked.treasury, seeded.dinarii, 'the HUD treasury should read the seeded DA');
      assert.equal(stocked.cards.length, 8, 'all eight calling cards should mount after loading');
      assert.equal(
        stocked.cards.flatMap((card) => card.buttons).length,
        16,
        'all sixteen calling offer buttons should mount after loading'
      );
      for (const card of stocked.cards) {
        assert.equal(card.standing, '0', `${card.id} should still have no calling record in the seeded save`);
        assert.equal(card.office, C_OFFICE_BY_CALLING[card.id], `${card.id} should keep its data-office after loading`);
        for (const button of card.buttons) {
          assert.equal(button.disabled, false, `a stocked roster should enable ${button.id} (title: ${button.title})`);
          if (button.id.includes('-spectacle-')) {
            assert.equal(button.text, 'Stage Spectacle', `${button.id} should offer Stage Spectacle`);
            assert.match(button.title, /Purse \d+ DA\. Lethal card\. /, `${button.id} should warn of the purse and lethal card`);
            assert.ok(
              button.title.endsWith(`: ${C_BOON_TIER0[card.id].split(' — ')[1]}`),
              `${button.id} should end with its tier-0 boon detail (got "${button.title}")`
            );
          } else {
            assert.match(button.text, /Trade · \+\d+ DA/, `${button.id} should preview its DA payout`);
          }
        }
        assert.equal(card.boon?.tier, '0', `${card.id} should stay at boon tier 0 with no calling record`);
        assert.equal(
          card.boon?.text,
          C_BOON_TIER0[card.id],
          `${card.id} should keep its tier-0 unlock hint after loading`
        );
      }

      // --- Trade: Breeder's Stud Contract pays DA, +8 standing, then locks ----
      const breederTrade = eightCallingsButton(eightCallingsCard(stocked, 'breeder'), 'arena-calling-trade-breeder');
      const payoutMatch = /\+(\d+)\s*DA/.exec(breederTrade.text);
      assert.ok(payoutMatch, `the Breeder trade button should preview a payout (got "${breederTrade.text}")`);
      const payout = Number(payoutMatch[1]);
      assert.ok(payout > 0, 'the Breeder stud payout should be positive');
      const beforeTreasury = stocked.treasury;

      await eightCallingsClick(driver, '[data-testid="arena-calling-trade-breeder"]', 'Breeder trade');
      await driver.waitFor(
        () => {
          const card = document.querySelector('article[data-calling="breeder"]');
          const button = document.querySelector('[data-testid="arena-calling-trade-breeder"]');
          return (
            card?.getAttribute('data-standing') === '8' &&
            button?.disabled === true &&
            (button?.getAttribute('title') || '') === 'Already traded this cycle.'
          );
        },
        4000,
        30,
        'the Breeder stud trade did not raise standing to 8 and lock its button'
      );
      const traded = await readEightCallings(driver);
      const breederAfter = eightCallingsCard(traded, 'breeder');
      assert.equal(breederAfter.standing, '8', 'the Breeder card should carry data-standing=8 after one trade');
      assert.equal(breederAfter.progress, '8', 'the Breeder progressbar should read 8');
      assert.match(breederAfter.text, /Standing 8\/100/, 'the standing copy should read 8/100');
      assert.match(breederAfter.text, /1 trade\b/, 'the Breeder should count one trade');
      assert.match(breederAfter.text, /0 spectacles/, 'the trade must not count as a spectacle');
      const breederTradeAfter = eightCallingsButton(breederAfter, 'arena-calling-trade-breeder');
      assert.equal(breederTradeAfter.disabled, true, 'the Breeder trade button should lock after trading');
      assert.equal(breederTradeAfter.text, 'Trade unavailable', 'the locked trade should label itself unavailable');
      assert.equal(breederTradeAfter.title, 'Already traded this cycle.', 'the locked trade should explain the per-cycle lock');
      assert.equal(
        eightCallingsButton(breederAfter, 'arena-calling-spectacle-breeder').disabled,
        false,
        'the Breeder spectacle should stay available after the trade'
      );
      for (const id of ['slaver', 'beastmaster', 'psychiatrist', 'executioner', 'eugenicist', 'chemist', 'libitinarius']) {
        const other = eightCallingsCard(traded, id);
        assert.equal(other.standing, '0', `${id} should not gain standing from the Breeder trade`);
        assert.equal(
          other.buttons.every((button) => !button.disabled),
          true,
          `${id}'s offers should stay available after another calling trades`
        );
      }
      assert.equal(
        traded.treasury,
        beforeTreasury + payout,
        `the HUD DA should rise by the previewed ${payout} DA (got ${traded.treasury}, before ${beforeTreasury})`
      );

      // The debounced autosave must carry both the calling record and the DA.
      const tradedSave = await driver.waitFor(
        (key, expectedTreasury) => {
          try {
            const archive = JSON.parse(localStorage.getItem(key) || '{}');
            const payload = archive?.autosave?.payload;
            const camp = payload?.campaign;
            const breeder = camp?.arenaCallings?.breeder;
            if (!breeder || breeder.trades !== 1 || breeder.standing !== 8) return null;
            if (breeder.lastTradeCycle !== camp.cycle) return null;
            if (camp.dinarii !== expectedTreasury) return null;
            return {
              dinarii: camp.dinarii,
              standing: breeder.standing,
              trades: breeder.trades,
              spectacles: breeder.spectacles,
              lastTradeCycle: breeder.lastTradeCycle,
              cycle: camp.cycle,
              theater: payload.theater ?? null,
            };
          } catch {
            return null;
          }
        },
        6000,
        60,
        'the Breeder trade (standing, trades, lastTradeCycle, DA) did not persist to the autosave',
        [SAVE_STORAGE_KEY, beforeTreasury + payout]
      );
      assert.equal(tradedSave.lastTradeCycle, tradedSave.cycle, 'the trade should be stamped with the current cycle');
      assert.equal(tradedSave.spectacles, 0, 'the trade should not record a spectacle');
      assert.equal(tradedSave.dinarii, beforeTreasury + payout, 'the autosave should carry the paid DA');

      await driver.clearErrorsAndAssertClean('LA-10');
    },
  });

  register({
    id: 'LA-11',
    tier: 1,
    feature: 'LA',
    track: 'living_arena',
    name: 'Wave 12: Eight Callings — the Slaver spectacle launches the real Ludi Servorum arena show (Fight Plan + Live Book, no End Turn) and autosaves the live bout and +12 calling standing',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await dismissTransientModals(driver);
      await openEightCallingsPanel(driver);
      const seeded = await seedEightCallingsRoster(driver);
      assert.equal(seeded.ok, true, `could not seed the Eight Callings roster: ${seeded.reason}`);
      assert.equal(seeded.slaves, 1, 'the seeded autosave should carry one slave');
      await loadSeededEightCallings(driver, 'LA-11');

      const ready = await driver.cdp.evaluate(() => {
        const button = document.querySelector('[data-testid="arena-calling-spectacle-slaver"]');
        return {
          exists: Boolean(button),
          disabled: Boolean(button?.disabled),
          title: button?.getAttribute('title') || '',
          text: (button?.textContent || '').trim(),
        };
      });
      assert.equal(ready.exists, true, 'the Slaver spectacle button should render');
      assert.equal(ready.disabled, false, 'the Slaver spectacle should be available with a living slave');
      assert.match(ready.title, /Send Calla \(E2E Spliced Slave\) to the sand/, 'the Slaver spectacle title should send the offered slave to the Murmillo Champion');
      assert.match(ready.title, /Purse 80 DA\. Lethal card\. /, 'the Slaver spectacle should warn of its purse and lethal card');
      assert.match(
        ready.title,
        /Desperation of the Chain: Unlocks at Journeyman \(30 standing\): house \+8% attack\.$/,
        'the Slaver spectacle title should end with its tier-0 boon hint'
      );
      assert.equal(ready.text, 'Stage Spectacle', 'the Slaver spectacle should read Stage Spectacle');

      // --- Click the real button: the Ludi Servorum show must mount -----------
      await eightCallingsClick(driver, '[data-testid="arena-calling-spectacle-slaver"]', 'Slaver spectacle');
      await driver.waitFor(
        () =>
          Boolean(document.querySelector('[data-testid="combat-arena-3d"]')) &&
          Boolean(document.querySelector('[data-testid="arena-fight-plan"]')) &&
          Boolean(document.querySelector('[data-testid="arena-live-book"]')) &&
          Boolean(document.querySelector('[data-testid="spectacle-pause"]')),
        8000,
        30,
        'the Slaver spectacle did not launch the real arena show with its Fight Plan and Live Book'
      );
      await eightCallingsClick(driver, '[data-testid="spectacle-pause"]', 'Arena show pause');

      const show = await driver.waitFor(
        () => {
          const root = document.querySelector('[data-testid="combat-arena-3d"]');
          const pause = document.querySelector('[data-testid="spectacle-pause"]');
          if (!root || !root.querySelector('[data-testid="arena-fight-plan"]')) return null;
          if (!root.querySelector('[data-testid="arena-live-book"]')) return null;
          if (pause?.getAttribute('data-paused') !== 'true') return null;
          const textOf = (el) => (el?.textContent || '').replace(/\s+/g, ' ').trim();
          const inner = root.innerText || '';
          return {
            arenaShow: root.getAttribute('data-arena-show') || '',
            headings: Array.from(root.querySelectorAll('h2')).map(textOf).join(' | '),
            bodyHasFighter: inner.includes('Calla (E2E Spliced Slave)'),
            fightPlan: Boolean(root.querySelector('[data-testid="arena-fight-plan"]')),
            liveBook: Boolean(root.querySelector('[data-testid="arena-live-book"]')),
            endTurn: /\bEnd Turn\b/i.test(inner),
            paused: pause?.getAttribute('data-paused') || '',
          };
        },
        4000,
        30,
        'the paused Ludi Servorum show did not expose its live Fight Plan and Live Book'
      );
      assert.equal(show.arenaShow, 'live', 'the Slaver spectacle should mount the live auto-resolved arena show');
      assert.match(show.headings, /The Slave Games/, 'the show bill should be the Ludi Servorum (Slave Games)');
      assert.equal(show.bodyHasFighter, true, 'the seeded slave should be the fighter named on the show bill');
      assert.equal(show.fightPlan, true, 'the live show should mount the Fight Plan panel');
      assert.equal(show.liveBook, true, 'the live show should mount the Live Book panel');
      assert.equal(show.endTurn, false, 'the auto-resolved arena show must not expose tactical End Turn buttons');
      assert.equal(show.paused, 'true', 'the show should be paused while the autosave is inspected');

      // --- Autosave: live bout + Slaver calling record (+12 standing) ---------
      const showSave = await driver.waitFor(
        (key) => {
          try {
            const archive = JSON.parse(localStorage.getItem(key) || '{}');
            const payload = archive?.autosave?.payload;
            const camp = payload?.campaign;
            const combat = payload?.combat;
            const runtime = combat?.arenaShow;
            const slaver = camp?.arenaCallings?.slaver;
            if (!payload || !camp || !combat || !runtime) return null;
            if (runtime.finished === true) return null;
            if (!slaver || slaver.spectacles !== 1 || slaver.standing !== 12) return null;
            if (slaver.lastSpectacleCycle !== camp.cycle) return null;
            return {
              theater: payload.theater ?? null,
              category: combat.spectatorBout?.category ?? null,
              fighterId: combat.spectatorBout?.fighter?.id ?? null,
              finished: Boolean(runtime.finished),
              slaverStanding: slaver.standing,
              slaverSpectacles: slaver.spectacles,
              lastSpectacleCycle: slaver.lastSpectacleCycle,
              cycle: camp.cycle,
              dinarii: camp.dinarii,
              units: Array.isArray(combat.units) ? combat.units.length : 0,
            };
          } catch {
            return null;
          }
        },
        7000,
        60,
        'the Slaver spectacle launch did not autosave the live show and the Slaver calling record',
        [SAVE_STORAGE_KEY]
      );
      assert.equal(showSave.theater, 'combat', 'the autosave should record the combat theater');
      assert.equal(showSave.category, 'slave_ludus', 'the autosave should carry the slave_ludus spectator bout');
      assert.equal(showSave.fighterId, 'e2e_calling_slave', 'the spectacle should use the offered slave asset');
      assert.equal(showSave.finished, false, 'the paused show should still be live in the autosave');
      assert.equal(showSave.slaverStanding, 12, 'the Slaver should gain +12 standing for the spectacle');
      assert.equal(showSave.slaverSpectacles, 1, 'the Slaver should count one spectacle');
      assert.equal(showSave.lastSpectacleCycle, showSave.cycle, 'the spectacle should be stamped with the current cycle');
      assert.equal(showSave.dinarii, seeded.dinarii, 'the spectacle launch must not change the treasury');
      assert.ok(showSave.units >= 2, 'the autosaved show should carry its fighter units');

      await driver.clearErrorsAndAssertClean('LA-11');
    },
  });

  register({
    id: 'LA-12',
    tier: 1,
    feature: 'LA',
    track: 'living_arena',
    name: 'Wave 13: Calling rank boons — the panel shows tier-1/2/3 boon lines and a tier-0 unlock hint, and a standing-30 Slaver spectacle applies the rounded +8% house attack (25 vs 23) while the Murmillo stays at 14 and standing records at 42',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await dismissTransientModals(driver);
      await openEightCallingsPanel(driver);

      // --- Fresh boot: every unseeded calling shows the tier-0 unlock hint -----
      const cold = await readEightCallings(driver);
      assert.ok(cold, 'arena-callings must render in the Arena tab before seeding');
      for (const card of cold.cards) {
        assert.ok(card.boon, `${card.id} should render its rank boon line at tier 0`);
        assert.equal(card.boon.testid, `arena-calling-boon-${card.id}`, `${card.id} boon line should carry its testid`);
        assert.equal(card.boon.tier, '0', `${card.id} fresh-boot boon should be tier 0`);
        assert.equal(
          card.boon.text,
          C_BOON_TIER0[card.id],
          `${card.id} fresh-boot boon line should be the exact Journeyman unlock hint`
        );
        assert.equal(card.boon.label, C_BOON_TIER0[card.id].split(' — ')[0], `${card.id} boon label`);
        assert.equal(
          card.boon.visible,
          card.expanded,
          `${card.id} tier-0 unlock hint visibility should follow the Wave 19 callings accordion`
        );
      }

      // --- Seed a calling-ready roster plus every rank ------------------------
      // Tier 1 = 30-59, tier 2 = 60-84, tier 3 = 85+. The five office callings
      // share the same ladder; Psychiatrist and Libitinarius stay unseeded so
      // the panel must still carry their tier-0 unlock hints later.
      const seeded = await seedEightCallingsRoster(driver, {
        slaver: 30,
        breeder: 60,
        beastmaster: 85,
        executioner: 30,
        eugenicist: 60,
        chemist: 85,
      });
      assert.equal(seeded.ok, true, `could not seed the Eight Callings ranked fixture: ${seeded.reason}`);
      assert.equal(seeded.callings?.slaver?.standing, 30, 'the autosave should carry slaver standing 30');
      assert.equal(seeded.callings?.breeder?.standing, 60, 'the autosave should carry breeder standing 60');
      assert.equal(seeded.callings?.beastmaster?.standing, 85, 'the autosave should carry beastmaster standing 85');
      assert.equal(seeded.callings?.executioner?.standing, 30, 'the autosave should carry executioner standing 30');
      assert.equal(seeded.callings?.eugenicist?.standing, 60, 'the autosave should carry eugenicist standing 60');
      assert.equal(seeded.callings?.chemist?.standing, 85, 'the autosave should carry chemist standing 85');
      await loadSeededEightCallings(driver, 'LA-12');

      // --- Panel boons: data-boon-tier + gold copy per rank, tier-0 hint ------
      const ranked = await readEightCallings(driver);
      assert.ok(ranked, 'the callings panel must mount after loading the ranked autosave');
      const expectedBoons = {
        breeder: ['2', 'Bloodline Pride', 'Bloodline Pride — House +16% max HP in this show.', '60'],
        slaver: ['1', 'Desperation of the Chain', 'Desperation of the Chain — House +8% attack in this show.', '30'],
        beastmaster: ['3', 'Pack Fury', 'Pack Fury — House +24% max HP and attack in this show.', '85'],
        psychiatrist: ['0', 'Nerves of Steel', C_BOON_TIER0.psychiatrist, '0'],
        executioner: ['1', 'Deterrence', 'Deterrence — Enemy −8% attack in this show.', '30'],
        eugenicist: [
          '2',
          'Selective Perfection',
          'Selective Perfection — House +16% max HP and +16 starting shield in this show.',
          '60',
        ],
        chemist: [
          '3',
          'Adrenal Fire',
          'Adrenal Fire — House +24% attack and +24 starting shield in this show.',
          '85',
        ],
        libitinarius: ['0', 'Grave Tithe', C_BOON_TIER0.libitinarius, '0'],
      };
      for (const [id, [tier, label, text, standing]] of Object.entries(expectedBoons)) {
        const card = eightCallingsCard(ranked, id);
        assert.ok(card, `${id} card should exist after loading the ranked autosave`);
        assert.equal(card.office, C_OFFICE_BY_CALLING[id], `${id} card should keep its data-office`);
        assert.equal(card.standing, standing, `${id} card should show data-standing=${standing}`);
        assert.match(card.text, new RegExp(`Standing ${standing}/100`), `${id} card should show Standing ${standing}/100`);
        assert.ok(card.boon, `${id} should render its boon line`);
        assert.equal(card.boon.testid, `arena-calling-boon-${id}`, `${id} boon testid`);
        assert.equal(card.boon.tier, tier, `${id} boon should declare data-boon-tier=${tier}`);
        assert.equal(card.boon.label, label, `${id} boon should name "${label}"`);
        assert.equal(card.boon.text, text, `${id} boon copy should match tier ${tier}`);
        assert.equal(
          card.boon.visible,
          card.expanded,
          `${id} boon line visibility should follow the Wave 19 callings accordion`
        );
      }
      for (const id of ['psychiatrist', 'libitinarius']) {
        const unseededHint = eightCallingsCard(ranked, id);
        assert.equal(unseededHint.standing, '0', `the unseeded ${id} should still have standing 0`);
        assert.equal(
          unseededHint.boon.text,
          C_BOON_TIER0[id],
          `the unseeded ${id} should still advertise its exact tier-0 unlock hint`
        );
      }

      const slaverSpectacle = eightCallingsButton(
        eightCallingsCard(ranked, 'slaver'),
        'arena-calling-spectacle-slaver'
      );
      assert.equal(slaverSpectacle.disabled, false, 'the ranked Slaver spectacle should be available with a living slave');
      assert.match(
        slaverSpectacle.title,
        /Purse 80 DA\. Lethal card\. Desperation of the Chain: House \+8% attack in this show\.$/,
        'the Slaver spectacle title should include its tier-1 boon text'
      );
      assert.equal(slaverSpectacle.text, 'Stage Spectacle', 'the ranked Slaver spectacle should read Stage Spectacle');

      // --- Stage the ranked Slaver spectacle: real show, no extra flags -------
      await eightCallingsClick(
        driver,
        '[data-testid="arena-calling-spectacle-slaver"]',
        'Ranked Slaver spectacle'
      );
      await driver.waitFor(
        () =>
          Boolean(document.querySelector('[data-testid="combat-arena-3d"]')) &&
          Boolean(document.querySelector('[data-testid="arena-fight-plan"]')) &&
          Boolean(document.querySelector('[data-testid="arena-live-book"]')) &&
          Boolean(document.querySelector('[data-testid="spectacle-pause"]')),
        8000,
        30,
        'the ranked Slaver spectacle did not launch the real arena show with its Fight Plan and Live Book'
      );
      await eightCallingsClick(driver, '[data-testid="spectacle-pause"]', 'Arena show pause');
      await driver.waitFor(
        () => document.querySelector('[data-testid="spectacle-pause"]')?.getAttribute('data-paused') === 'true',
        4000,
        30,
        'the ranked Ludi Servorum show did not pause for the autosave read'
      );

      // --- Autosave: pre-record 30 standing gave tier 1; record adds +12 ------
      const showSave = await driver.waitFor(
        (key) => {
          try {
            const archive = JSON.parse(localStorage.getItem(key) || '{}');
            const payload = archive?.autosave?.payload;
            const camp = payload?.campaign;
            const combat = payload?.combat;
            const runtime = combat?.arenaShow;
            const slaver = camp?.arenaCallings?.slaver;
            if (!payload || !camp || !combat || !runtime) return null;
            if (runtime.finished === true) return null;
            if (!slaver || slaver.spectacles !== 1 || slaver.standing !== 42) return null;
            if (slaver.lastSpectacleCycle !== camp.cycle) return null;
            return {
              theater: payload.theater ?? null,
              category: combat.spectatorBout?.category ?? null,
              fighterId: combat.spectatorBout?.fighter?.id ?? null,
              finished: Boolean(runtime.finished),
              cycle: camp.cycle,
              dinarii: camp.dinarii,
              slaver: {
                standing: slaver.standing,
                trades: slaver.trades,
                spectacles: slaver.spectacles,
                lastSpectacleCycle: slaver.lastSpectacleCycle,
              },
              callings: Object.fromEntries(
                Object.entries(camp.arenaCallings || {}).map(([id, record]) => [
                  id,
                  {
                    standing: record?.standing ?? null,
                    trades: record?.trades ?? null,
                    spectacles: record?.spectacles ?? null,
                  },
                ])
              ),
              units: (Array.isArray(combat.units) ? combat.units : []).map((u) => ({
                id: u.id,
                name: u.name,
                faction: u.faction,
                attack: u.attack,
                hp: u.hp,
                maxHp: u.maxHp,
                shield: u.shield,
                armor: u.armor,
              })),
            };
          } catch {
            return null;
          }
        },
        7000,
        60,
        'the ranked Slaver spectacle did not autosave the live show with slaver standing 42 (+12 recorded after the launch)',
        [SAVE_STORAGE_KEY]
      );

      assert.equal(showSave.theater, 'combat', 'the autosave should record the combat theater');
      assert.equal(showSave.category, 'slave_ludus', 'the autosave should carry the slave_ludus spectator bout');
      assert.equal(showSave.fighterId, 'e2e_calling_slave', 'the spectacle should use the offered slave asset');
      assert.equal(showSave.finished, false, 'the paused show should still be live in the autosave');
      assert.equal(showSave.dinarii, seeded.dinarii, 'the spectacle launch must not change the treasury');
      assert.equal(showSave.slaver.standing, 42, 'the Slaver should record seeded 30 + 12 spectacle standing');
      assert.equal(showSave.slaver.spectacles, 1, 'the Slaver should count one spectacle');
      assert.equal(showSave.slaver.trades, 0, 'the seeded Slaver should not gain a phantom trade');
      assert.equal(showSave.slaver.lastSpectacleCycle, showSave.cycle, 'the spectacle should be stamped with the current cycle');
      assert.equal(showSave.callings.breeder?.standing, 60, 'staging the Slaver spectacle must not touch the Breeder standing');
      assert.equal(showSave.callings.beastmaster?.standing, 85, 'staging the Slaver spectacle must not touch the Beastmaster standing');
      assert.equal(showSave.callings.executioner?.standing, 30, 'staging the Slaver spectacle must not touch the Executioner standing');
      assert.equal(showSave.callings.eugenicist?.standing, 60, 'staging the Slaver spectacle must not touch the Eugenicist standing');
      assert.equal(showSave.callings.chemist?.standing, 85, 'staging the Slaver spectacle must not touch the Chemist standing');
      assert.equal(showSave.callings.psychiatrist, undefined, 'staging the Slaver spectacle must not create a Psychiatrist record');
      assert.equal(showSave.callings.libitinarius, undefined, 'staging the Slaver spectacle must not create a Libitinarius record');

      // --- The boon: player attack 23 -> 25 (round(23 * 1.08)) ---------------
      // Baseline for this exact LA-12 fixture: the seeded slave has
      // stats { might 6, agility 6, resilience 6 } and combatLevel 2, so
      // characterCombatStats gives attack 8 + round(6*1.5 + 6*0.5) = 20, plus
      // fighterPowerBonus(2) = 3 -> 23. Tier 1 adds round(23 * 0.08) = +2 -> 25.
      const BASELINE_ATTACK = 23;
      const BOOSTED_ATTACK = BASELINE_ATTACK + Math.round(BASELINE_ATTACK * 0.08);
      assert.equal(BOOSTED_ATTACK, 25, 'the tier-1 Slaver boon should round 23 * 1.08 to 25');
      const playerUnits = showSave.units.filter((u) => u.faction === 'player');
      assert.equal(playerUnits.length, 1, 'the Slaver spectacle should field exactly one house fighter');
      const playerUnit = playerUnits[0];
      assert.equal(playerUnit.name, 'Calla (E2E Spliced Slave)', 'the boosted house unit should be the offered slave');
      assert.equal(
        playerUnit.attack,
        BOOSTED_ATTACK,
        `the house fighter should carry the tier-1 Slaver boon: ${BASELINE_ATTACK} + round(8%) = ${BOOSTED_ATTACK} (got ${playerUnit.attack})`
      );
      assert.ok(
        playerUnit.attack > BASELINE_ATTACK,
        `the ranked Slaver show must raise the house attack above the unboosted ${BASELINE_ATTACK} baseline`
      );

      const murmillo = showSave.units.find((u) => u.id === 'enemy_bout_murmillo');
      assert.ok(murmillo, 'the Murmillo Champion should be on the sand in the autosaved show');
      assert.equal(murmillo.faction, 'enemy', 'the Murmillo should be an enemy unit');
      assert.equal(
        murmillo.attack,
        14,
        `the enemy Murmillo attack must stay at its unboosted 14 baseline (got ${murmillo.attack})`
      );
      for (const enemy of showSave.units.filter((u) => u.faction === 'enemy')) {
        assert.equal(
          enemy.attack,
          14,
          `${enemy.name} is an enemy and must not receive the house attack boon (got ${enemy.attack})`
        );
      }

      await driver.clearErrorsAndAssertClean('LA-12');
    },
  });

  register({
    id: 'LA-13',
    tier: 1,
    feature: 'LA',
    track: 'living_arena',
    name: 'Wave 14: Office callings panel — eight cards in order with Doctrinal Office badges, full-width mount below both Arena columns, all 16 offers armed by the seeded roster, Executioner Deterrence Fee and Chemist Tincture Batch pay DA, raise standing to 8, lock the cycle, spend exactly 20 energy and preserve every carrier',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await dismissTransientModals(driver);
      await openEightCallingsPanel(driver);

      // --- Panel shell: title, subtitle, full-width mount below both columns --
      const shell = await driver.cdp.evaluate(() => {
        const panel = document.querySelector('[data-testid="arena-callings"]');
        if (!panel) return null;
        const wrap = panel.parentElement;
        const grid = wrap?.parentElement;
        if (!wrap || !grid) return null;
        const textOf = (el) => (el?.textContent || '').replace(/\s+/g, ' ').trim();
        const rectOf = (el) => {
          const r = el.getBoundingClientRect();
          return {
            top: Math.round(r.top + scrollY),
            bottom: Math.round(r.bottom + scrollY),
            left: Math.round(r.left),
            width: Math.round(r.width),
          };
        };
        const columns = Array.from(grid.children).filter(
          (el) => el.tagName === 'SECTION' && /lg:col-span-(5|7)/.test(el.className)
        );
        return {
          title: textOf(panel.querySelector('h4')),
          kicker: textOf(panel.querySelector('h4')?.previousElementSibling),
          subtitle: textOf(panel.querySelector('h4')?.parentElement?.parentElement?.querySelector('p')),
          wrapClass: wrap.className,
          panel: rectOf(panel),
          grid: rectOf(grid),
          columns: columns.map((el) => ({ cls: el.className, ...rectOf(el) })),
        };
      });
      assert.ok(shell, 'the callings panel should mount in the Arena tab');
      assert.equal(shell.title, 'The Eight Callings of the Ludus', 'the panel title should name the eight callings');
      assert.equal(shell.kicker, 'Collegia of the Sand', 'the panel kicker should read Collegia of the Sand');
      assert.equal(
        shell.subtitle,
        'Five Doctrinal Office callings, three guild trades — one trade and one spectacle per calling each cycle',
        'the subtitle should state the five office callings, three guild trades and per-cycle limit'
      );
      assert.equal(shell.wrapClass, 'lg:col-span-12', 'the panel wrapper should be a full-width lg:col-span-12 block');
      assert.equal(shell.columns.length, 2, 'both Arena columns (lg:col-span-5 and lg:col-span-7) should be present');
      assert.ok(
        shell.panel.left === shell.grid.left && shell.panel.width === shell.grid.width,
        `the panel should span the full Arena grid (panel ${shell.panel.left}/${shell.panel.width}, grid ${shell.grid.left}/${shell.grid.width})`
      );
      for (const column of shell.columns) {
        assert.ok(
          shell.panel.top >= column.bottom - 1,
          `the callings panel should mount below both Arena columns (panel top ${shell.panel.top}, column bottom ${column.bottom}, ${column.cls})`
        );
      }

      // --- Baseline: eight cards in order, 5 office badges, 3 guild cards -----
      const baseline = await readEightCallings(driver);
      assert.ok(baseline, 'arena-callings must render in the Arena tab before seeding');
      assert.deepEqual(baseline.cards.map((card) => card.id), C_CALLING_IDS, 'the panel must list the eight callings in order');
      assert.equal(baseline.cards.length, 8, 'the panel should render eight calling cards');
      assert.equal(baseline.cards.flatMap((card) => card.buttons).length, 16, 'the panel should render sixteen offer buttons');
      for (const card of baseline.cards) {
        const expectedOffice = C_OFFICE_BY_CALLING[card.id];
        assert.equal(card.office, expectedOffice, `${card.id} should expose data-office=${expectedOffice}`);
        assert.equal(card.hasOfficeLabel, expectedOffice !== 'free', `${card.id} Doctrinal Office badge visibility`);
        assert.equal(
          card.buttons.length,
          2,
          `${card.id} should render exactly one trade and one spectacle button`
        );
        assert.match(card.text, /Apprentice/, `${card.id} should start at Apprentice`);
      }
      for (const id of ['psychiatrist', 'executioner', 'eugenicist', 'chemist', 'libitinarius']) {
        const card = eightCallingsCard(baseline, id);
        assert.equal(card.office, id, `${id} should expose its office id as data-office`);
        assert.match(card.text, /Doctrinal Office/, `${id} should show the Doctrinal Office label`);
        assert.ok(
          card.text.includes(`Purse ${C_SPECTACLE_PURSE[id]} DA · Lethal`),
          `${id} should show its spectacle purse badge`
        );
      }
      for (const id of ['breeder', 'slaver', 'beastmaster']) {
        const card = eightCallingsCard(baseline, id);
        assert.equal(card.office, 'free', `${id} should be a guild trade with data-office=free`);
        assert.doesNotMatch(card.text, /Doctrinal Office/, `${id} must not carry a Doctrinal Office badge`);
      }

      // --- Baseline office offers: Chemist armed by 60 energy, the rest locked --
      for (const card of baseline.cards.filter((entry) => C_OFFICE_BY_CALLING[entry.id] !== 'free')) {
        for (const button of card.buttons) {
          const expectedReason = C_BASELINE_LOCKS[button.id];
          if (button.id === 'arena-calling-trade-chemist') {
            assert.equal(button.disabled, false, 'the baseline 60 energy should arm the Chemist Tincture Batch');
            assert.equal(button.text, 'Trade · +35 DA', 'the Chemist should preview its 35 DA base payout');
            assert.equal(
              button.title,
              'Distil a tincture batch from 20 energy; the energy is consumed.',
              'the Chemist trade title should state its 20-energy cost'
            );
          } else {
            assert.ok(expectedReason, `${button.id} should have a baseline disabled reason in the fixture`);
            assert.equal(button.disabled, true, `baseline ${button.id} should be disabled on the fresh hegemon roster`);
            assert.equal(button.title, expectedReason, `baseline ${button.id} should expose its exact disabled reason`);
          }
        }
      }

      // --- Calling-ready roster in the real autosave -> real Save & Load ------
      const seeded = await seedEightCallingsRoster(driver);
      assert.equal(seeded.ok, true, `could not seed the Eight Callings fixture: ${seeded.reason}`);
      assert.equal(seeded.slaves, 1, 'the seeded autosave should carry one spliced slave');
      assert.equal(seeded.inmates, 1, 'the seeded autosave should carry one asylum inmate');
      assert.equal(seeded.prisoners, 1, 'the seeded autosave should carry one war captive');
      assert.equal(seeded.remains, 1, 'the seeded autosave should carry one remains record');
      assert.equal(seeded.energyStockpile, 60.5, 'the seeded autosave should carry 60.5 energy');
      await loadSeededEightCallings(driver, 'LA-13');

      // --- Stocked: every one of the sixteen offers is now available ----------
      const stocked = await readEightCallings(driver);
      assert.ok(stocked, 'the callings panel must still mount after loading the seeded autosave');
      assert.equal(stocked.cards.length, 8, 'all eight cards should mount after loading the seeded roster');
      const stockedButtons = stocked.cards.flatMap((card) => card.buttons);
      assert.equal(stockedButtons.length, 16, 'all sixteen offer buttons should mount after loading');
      for (const button of stockedButtons) {
        assert.equal(button.disabled, false, `the seeded roster should enable ${button.id} (${button.title})`);
      }
      const previewPayouts = {
        'arena-calling-trade-executioner': 30,
        'arena-calling-trade-eugenicist': 45,
        'arena-calling-trade-chemist': 35,
        'arena-calling-trade-libitinarius': 35,
      };
      for (const [id, payout] of Object.entries(previewPayouts)) {
        const button = stockedButtons.find((entry) => entry.id === id);
        assert.ok(button, `${id} should exist in the stocked panel`);
        assert.equal(button.text, `Trade · +${payout} DA`, `${id} should preview its computed payout`);
      }
      assert.match(
        stockedButtons.find((entry) => entry.id === 'arena-calling-trade-executioner').title,
        /no prisoner is consumed/,
        'the Deterrence Fee should say its prisoners stay on the roster'
      );
      assert.match(
        stockedButtons.find((entry) => entry.id === 'arena-calling-trade-chemist').title,
        /the energy is consumed/,
        'the Tincture Batch should say its 20 energy is spent'
      );
      for (const [id, name, purge] of [
        ['executioner', 'Supplicium Gallinaceum', 120],
        ['eugenicist', 'Ludi Monstrorum', 180],
        ['chemist', 'Ludi Captivorum', 200],
        ['libitinarius', 'Ludi Asyli', 110],
      ]) {
        const button = stockedButtons.find((entry) => entry.id === `arena-calling-spectacle-${id}`);
        assert.ok(button, `arena-calling-spectacle-${id} should exist`);
        assert.equal(button.text, 'Stage Spectacle', `${id} spectacle should read Stage Spectacle once armed`);
        assert.ok(button.title.includes(name), `${id} spectacle title should name ${name} (got "${button.title}")`);
        assert.ok(
          button.title.includes(`Purse ${purge} DA. Lethal card. `),
          `${id} spectacle title should carry its ${purge} DA lethal-card warning`
        );
        assert.ok(
          button.title.endsWith(`: ${C_BOON_TIER0[id].split(' — ')[1]}`),
          `${id} spectacle title should end with its tier-0 boon detail`
        );
        assert.ok(
          eightCallingsCard(stocked, id).text.includes(`Purse ${C_SPECTACLE_PURSE[id]} DA · Lethal`),
          `${id} card should keep its purse badge`
        );
      }

      // --- Trade 1: Executioner Deterrence Fee (30 DA, +8 standing) -----------
      const treasuryBefore = stocked.treasury;
      await eightCallingsClick(
        driver,
        '[data-testid="arena-calling-trade-executioner"]',
        'Executioner Deterrence Fee'
      );
      await driver.waitFor(
        () => {
          const card = document.querySelector('article[data-calling="executioner"]');
          const button = document.querySelector('[data-testid="arena-calling-trade-executioner"]');
          return (
            card?.getAttribute('data-standing') === '8' &&
            button?.disabled === true &&
            (button?.getAttribute('title') || '') === 'Already traded this cycle.'
          );
        },
        4000,
        30,
        'the Executioner trade did not raise standing to 8 and lock its button'
      );
      const afterExecutioner = await readEightCallings(driver);
      const executionerAfter = eightCallingsCard(afterExecutioner, 'executioner');
      assert.equal(executionerAfter.standing, '8', 'the Executioner card should carry data-standing=8 after one trade');
      assert.equal(executionerAfter.progress, '8', 'the Executioner progressbar should read 8');
      assert.match(executionerAfter.text, /Standing 8\/100/, 'the Executioner standing copy should read 8/100');
      assert.match(executionerAfter.text, /1 trade\b/, 'the Executioner should count one trade');
      assert.match(executionerAfter.text, /0 spectacles/, 'the trade must not count as a spectacle');
      const executionerTradeAfter = eightCallingsButton(
        executionerAfter,
        'arena-calling-trade-executioner'
      );
      assert.equal(executionerTradeAfter.disabled, true, 'the Executioner trade should lock after trading');
      assert.equal(executionerTradeAfter.text, 'Trade unavailable', 'the locked Executioner trade should label itself unavailable');
      assert.equal(
        executionerTradeAfter.title,
        'Already traded this cycle.',
        'the locked Executioner trade should explain the per-cycle lock'
      );
      assert.equal(
        eightCallingsButton(executionerAfter, 'arena-calling-spectacle-executioner').disabled,
        false,
        'the Executioner spectacle should stay available after its trade'
      );
      assert.deepEqual(
        afterExecutioner.cards
          .flatMap((card) => card.buttons)
          .filter((button) => button.disabled)
          .map((button) => button.id),
        ['arena-calling-trade-executioner'],
        'only the Executioner trade may lock; every other offer must stay armed'
      );
      assert.equal(
        afterExecutioner.treasury,
        treasuryBefore + 30,
        `the HUD DA should rise by the previewed 30 DA (got ${afterExecutioner.treasury}, before ${treasuryBefore})`
      );
      for (const id of ['breeder', 'slaver', 'beastmaster', 'psychiatrist', 'eugenicist', 'chemist', 'libitinarius']) {
        assert.equal(eightCallingsCard(afterExecutioner, id).standing, '0', `${id} should not gain standing from the Executioner trade`);
      }

      // The debounced autosave must carry the Deterrence Fee, the DA and every
      // carrier (prisoner, slave, inmate, remains, tamed beasts, energy).
      const afterExecutionerSave = await driver.waitFor(
        (key, expected) => {
          try {
            const archive = JSON.parse(localStorage.getItem(key) || '{}');
            const payload = archive?.autosave?.payload;
            const camp = payload?.campaign;
            const ex = camp?.arenaCallings?.executioner;
            if (!camp) return null;
            if (!ex || ex.trades !== 1 || ex.standing !== 8) return null;
            if (ex.lastTradeCycle !== camp.cycle) return null;
            if (camp.dinarii !== expected.dinarii) return null;
            if (camp.energyStockpile !== expected.energy) return null;
            if ((camp.prisoners || []).length !== 1) return null;
            if ((camp.remains || []).length !== 1) return null;
            if ((camp.slaves || []).length !== 1) return null;
            if ((camp.asylumInmates || []).length !== 1) return null;
            return {
              theater: payload.theater ?? null,
              cycle: camp.cycle,
              dinarii: camp.dinarii,
              energyStockpile: camp.energyStockpile,
              executioner: {
                standing: ex.standing,
                trades: ex.trades,
                spectacles: ex.spectacles,
                lastTradeCycle: ex.lastTradeCycle,
              },
              callingKeys: Object.keys(camp.arenaCallings || {}).sort(),
              prisonerIds: (camp.prisoners || []).map((p) => p.id),
              remainIds: (camp.remains || []).map((r) => r.id),
              slaveIds: (camp.slaves || []).map((s) => s.id),
              slaveTiers: (camp.slaves || []).map((s) => s.geneticTier),
              inmateIds: (camp.asylumInmates || []).map((p) => p.id),
              inmatePsyches: (camp.asylumInmates || []).map((p) => p.psyche),
              tamedBeasts: (camp.pets || []).filter((p) => p.tamed).map((p) => p.id),
            };
          } catch {
            return null;
          }
        },
        6000,
        60,
        'the Executioner Deterrence Fee (standing, trade count, cycle stamp, DA, carriers, energy) did not persist to the autosave',
        [SAVE_STORAGE_KEY, { dinarii: treasuryBefore + 30, energy: 60.5 }]
      );
      assert.equal(afterExecutionerSave.theater, 'polity', 'the trade should stay in the polity theater');
      assert.equal(afterExecutionerSave.cycle, seeded.cycle, 'the trade should not advance the cycle');
      assert.equal(afterExecutionerSave.dinarii, treasuryBefore + 30, 'the autosave should carry the paid DA');
      assert.equal(afterExecutionerSave.energyStockpile, 60.5, 'the Executioner trade must not touch energy');
      assert.equal(afterExecutionerSave.executioner.lastTradeCycle, afterExecutionerSave.cycle, 'the trade should be stamped with the current cycle');
      assert.equal(afterExecutionerSave.executioner.spectacles, 0, 'the trade should not record a spectacle');
      assert.deepEqual(afterExecutionerSave.callingKeys, ['executioner'], 'no other calling record should exist');
      assert.deepEqual(afterExecutionerSave.prisonerIds, ['e2e_calling_prisoner'], 'the Executioner trade must not consume its war captive');
      assert.deepEqual(afterExecutionerSave.remainIds, ['e2e_calling_remains'], 'the Executioner trade must not consume the remains');
      assert.deepEqual(afterExecutionerSave.slaveIds, ['e2e_calling_slave'], 'the Executioner trade must not consume the slave');
      assert.deepEqual(afterExecutionerSave.slaveTiers, [2], 'the seeded tier-2 spliced slave should stay on the roster');
      assert.deepEqual(afterExecutionerSave.inmateIds, ['e2e_calling_inmate'], 'the Executioner trade must not consume the asylum inmate');
      assert.deepEqual(afterExecutionerSave.inmatePsyches, [22], 'the Executioner trade must not treat the inmate');
      assert.equal(afterExecutionerSave.tamedBeasts.length, 3, 'the three tamed beasts should stay on the roster');
      assert.ok(afterExecutionerSave.tamedBeasts.includes('e2e_calling_beast'), 'the seeded tamed beast must survive');

      // --- Trade 2: Chemist Tincture Batch (35 DA, +8 standing, -20 energy) ----
      const treasuryBeforeChemist = afterExecutioner.treasury;
      await eightCallingsClick(
        driver,
        '[data-testid="arena-calling-trade-chemist"]',
        'Chemist Tincture Batch'
      );
      await driver.waitFor(
        () => {
          const card = document.querySelector('article[data-calling="chemist"]');
          const button = document.querySelector('[data-testid="arena-calling-trade-chemist"]');
          return (
            card?.getAttribute('data-standing') === '8' &&
            button?.disabled === true &&
            (button?.getAttribute('title') || '') === 'Already traded this cycle.'
          );
        },
        4000,
        30,
        'the Chemist trade did not raise standing to 8 and lock its button'
      );
      const afterChemist = await readEightCallings(driver);
      const chemistAfter = eightCallingsCard(afterChemist, 'chemist');
      assert.equal(chemistAfter.standing, '8', 'the Chemist card should carry data-standing=8 after one trade');
      assert.equal(chemistAfter.progress, '8', 'the Chemist progressbar should read 8');
      assert.match(chemistAfter.text, /Standing 8\/100/, 'the Chemist standing copy should read 8/100');
      assert.match(chemistAfter.text, /1 trade\b/, 'the Chemist should count one trade');
      assert.equal(
        eightCallingsButton(chemistAfter, 'arena-calling-trade-chemist').title,
        'Already traded this cycle.',
        'the locked Chemist trade should explain the per-cycle lock'
      );
      assert.equal(
        eightCallingsButton(chemistAfter, 'arena-calling-spectacle-chemist').disabled,
        false,
        'the Chemist spectacle should stay available after its trade'
      );
      assert.deepEqual(
        afterChemist.cards
          .flatMap((card) => card.buttons)
          .filter((button) => button.disabled)
          .map((button) => button.id)
          .sort(),
        ['arena-calling-trade-chemist', 'arena-calling-trade-executioner'],
        'the two executed trades should be the only locked offers'
      );
      assert.equal(
        afterChemist.treasury,
        treasuryBeforeChemist + 35,
        `the HUD DA should rise by the previewed 35 DA (got ${afterChemist.treasury}, before ${treasuryBeforeChemist})`
      );
      for (const id of ['breeder', 'slaver', 'beastmaster', 'psychiatrist', 'executioner', 'eugenicist', 'libitinarius']) {
        const expectedStanding = id === 'executioner' ? '8' : '0';
        assert.equal(
          eightCallingsCard(afterChemist, id).standing,
          expectedStanding,
          `${id} should have standing ${expectedStanding} after the Chemist trade`
        );
      }

      const afterChemistSave = await driver.waitFor(
        (key, expected) => {
          try {
            const archive = JSON.parse(localStorage.getItem(key) || '{}');
            const payload = archive?.autosave?.payload;
            const camp = payload?.campaign;
            const ex = camp?.arenaCallings?.executioner;
            const chemist = camp?.arenaCallings?.chemist;
            if (!camp) return null;
            if (!ex || ex.trades !== 1 || ex.standing !== 8) return null;
            if (!chemist || chemist.trades !== 1 || chemist.standing !== 8) return null;
            if (ex.lastTradeCycle !== camp.cycle || chemist.lastTradeCycle !== camp.cycle) return null;
            if (camp.dinarii !== expected.dinarii) return null;
            if (camp.energyStockpile !== expected.energy) return null;
            return {
              cycle: camp.cycle,
              dinarii: camp.dinarii,
              energyStockpile: camp.energyStockpile,
              executioner: {
                standing: ex.standing,
                trades: ex.trades,
                spectacles: ex.spectacles,
                lastTradeCycle: ex.lastTradeCycle,
              },
              chemist: {
                standing: chemist.standing,
                trades: chemist.trades,
                spectacles: chemist.spectacles,
                lastTradeCycle: chemist.lastTradeCycle,
              },
              callingKeys: Object.keys(camp.arenaCallings || {}).sort(),
              prisonerIds: (camp.prisoners || []).map((p) => p.id),
              remainIds: (camp.remains || []).map((r) => r.id),
              slaveIds: (camp.slaves || []).map((s) => s.id),
              inmateIds: (camp.asylumInmates || []).map((p) => p.id),
              tamedBeasts: (camp.pets || []).filter((p) => p.tamed).map((p) => p.id),
            };
          } catch {
            return null;
          }
        },
        6000,
        60,
        'the Chemist Tincture Batch (standing 8, 35 DA, energy 60.5 -> 40.5, carriers) did not persist to the autosave',
        [SAVE_STORAGE_KEY, { dinarii: treasuryBefore + 30 + 35, energy: 40.5 }]
      );
      assert.equal(afterChemistSave.dinarii, treasuryBefore + 65, 'the autosave should carry both trade payouts');
      assert.equal(
        afterChemistSave.energyStockpile,
        40.5,
        'the Chemist trade should deduct exactly 20 energy from the fractional 60.5 stockpile (60.5 -> 40.5)'
      );
      assert.equal(afterChemistSave.chemist.lastTradeCycle, afterChemistSave.cycle, 'the Chemist trade should be stamped with the current cycle');
      assert.equal(afterChemistSave.chemist.spectacles, 0, 'the Chemist trade should not record a spectacle');
      assert.equal(afterChemistSave.executioner.standing, 8, 'the Executioner record should stay at standing 8');
      assert.deepEqual(afterChemistSave.callingKeys, ['chemist', 'executioner'], 'only the two traded callings should have records');
      assert.deepEqual(afterChemistSave.prisonerIds, ['e2e_calling_prisoner'], 'the Chemist trade must not consume the war captive');
      assert.deepEqual(afterChemistSave.remainIds, ['e2e_calling_remains'], 'the Chemist trade must not consume the remains');
      assert.deepEqual(afterChemistSave.slaveIds, ['e2e_calling_slave'], 'the Chemist trade must not consume the slave');
      assert.deepEqual(afterChemistSave.inmateIds, ['e2e_calling_inmate'], 'the Chemist trade must not consume the inmate');
      assert.equal(afterChemistSave.tamedBeasts.length, 3, 'the Chemist trade must not consume a beast');

      await driver.clearErrorsAndAssertClean('LA-13');
    },
  });

  register({
    id: 'LA-14',
    tier: 1,
    feature: 'LA',
    track: 'living_arena',
    name: 'Wave 14: Executioner office spectacle — seeded standing 30 unlocks Deterrence tier 1, Supplicium Gallinaceum stages the real poultry_spectacle show, pauses live and autosaves standing 42 with cockerel attacks 7→6 and the Battle-Fed Rooster 10→9',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await dismissTransientModals(driver);
      await openEightCallingsPanel(driver);

      // --- Seed the calling-ready roster with Executioner standing 30 --------
      const seeded = await seedEightCallingsRoster(driver, { executioner: 30 });
      assert.equal(seeded.ok, true, `could not seed the Executioner-ranked fixture: ${seeded.reason}`);
      assert.equal(seeded.callings?.executioner?.standing, 30, 'the autosave should carry Executioner standing 30');
      assert.equal(seeded.inmates, 1, 'the seeded autosave should carry one asylum inmate');
      assert.equal(seeded.prisoners, 1, 'the seeded autosave should carry one war captive');
      await loadSeededEightCallings(driver, 'LA-14');

      // --- Panel: the office card and its tier-1 gold boon --------------------
      const ranked = await readEightCallings(driver);
      assert.ok(ranked, 'the callings panel must mount after loading the ranked autosave');
      const card = eightCallingsCard(ranked, 'executioner');
      assert.ok(card, 'the Executioner card should exist after loading the ranked autosave');
      assert.equal(card.office, 'executioner', 'the Executioner card should carry data-office=executioner');
      assert.equal(card.standing, '30', 'the Executioner card should show data-standing=30');
      assert.match(card.text, /Standing 30\/100/, 'the Executioner standing copy should read 30/100');
      assert.match(card.text, /Journeyman/, 'standing 30 should show the Journeyman rank');
      assert.ok(card.boon, 'the Executioner card should render its boon line');
      assert.equal(card.boon.testid, 'arena-calling-boon-executioner', 'the Executioner boon testid');
      assert.equal(card.boon.tier, '1', 'standing 30 should unlock boon tier 1');
      assert.equal(card.boon.label, 'Deterrence', 'the tier-1 Executioner boon should be Deterrence');
      assert.equal(
        card.boon.text,
        'Deterrence — Enemy −8% attack in this show.',
        'the Executioner tier-1 boon copy should promise enemy −8% attack'
      );
      assert.equal(
        card.boon.visible,
        card.expanded,
        'the tier-1 boon line visibility should follow the Wave 19 callings accordion'
      );
      assert.ok(
        card.text.includes('Purse 120 DA · Lethal'),
        'the Executioner card should show its 120 DA lethal spectacle purse'
      );
      const spectacle = eightCallingsButton(card, 'arena-calling-spectacle-executioner');
      assert.equal(spectacle.disabled, false, 'the Executioner spectacle should be available with an asylum inmate');
      assert.equal(spectacle.text, 'Stage Spectacle', 'the armed Executioner spectacle should read Stage Spectacle');
      assert.equal(
        spectacle.title,
        'Hand Sextus (E2E Inmate) to the roosters in the Supplicium Gallinaceum. Purse 120 DA. Lethal card. Deterrence: Enemy −8% attack in this show.',
        'the Executioner spectacle title should name the condemned, its category, purse and tier-1 boon'
      );
      for (const id of ['breeder', 'slaver', 'beastmaster', 'psychiatrist', 'eugenicist', 'chemist', 'libitinarius']) {
        assert.equal(eightCallingsCard(ranked, id).standing, '0', `${id} should stay at standing 0`);
        assert.equal(eightCallingsCard(ranked, id).boon.tier, '0', `${id} should stay at tier 0`);
      }

      // --- Click the real button: the Supplicium Gallinaceum show mounts ------
      await eightCallingsClick(
        driver,
        '[data-testid="arena-calling-spectacle-executioner"]',
        'Executioner Supplicium Gallinaceum'
      );
      await driver.waitFor(
        () =>
          Boolean(document.querySelector('[data-testid="combat-arena-3d"]')) &&
          Boolean(document.querySelector('[data-testid="arena-fight-plan"]')) &&
          Boolean(document.querySelector('[data-testid="arena-live-book"]')) &&
          Boolean(document.querySelector('[data-testid="spectacle-pause"]')),
        8000,
        30,
        'the Executioner spectacle did not launch the real arena show with its Fight Plan and Live Book'
      );
      await eightCallingsClick(driver, '[data-testid="spectacle-pause"]', 'Arena show pause');
      await driver.waitFor(
        () => document.querySelector('[data-testid="spectacle-pause"]')?.getAttribute('data-paused') === 'true',
        4000,
        30,
        'the Supplicium Gallinaceum show did not pause for the autosave read'
      );
      const show = await driver.cdp.evaluate(() => {
        const root = document.querySelector('[data-testid="combat-arena-3d"]');
        const pause = document.querySelector('[data-testid="spectacle-pause"]');
        if (!root) return null;
        const inner = root.innerText || '';
        return {
          arenaShow: root.getAttribute('data-arena-show') || '',
          headings: Array.from(root.querySelectorAll('h2')).map((h) =>
            (h.textContent || '').replace(/\s+/g, ' ').trim()
          ),
          bodyHasFighter: inner.includes('Sextus (E2E Inmate)'),
          fightPlan: Boolean(root.querySelector('[data-testid="arena-fight-plan"]')),
          liveBook: Boolean(root.querySelector('[data-testid="arena-live-book"]')),
          endTurn: /\bEnd Turn\b/i.test(inner),
          paused: pause?.getAttribute('data-paused') || '',
        };
      });
      assert.ok(show, 'the combat arena root should exist after the Executioner spectacle launch');
      assert.equal(show.arenaShow, 'live', 'the Executioner spectacle should mount the live auto-resolved arena show');
      assert.ok(
        show.headings.includes('Supplicium Gallinaceum — the Rooster Farce'),
        `the show bill h2 should be the rooster farce (got "${show.headings.join(' | ')}")`
      );
      assert.equal(show.bodyHasFighter, true, 'the seeded asylum inmate should be the condemned named on the show bill');
      assert.equal(show.fightPlan, true, 'the live show should mount the Fight Plan panel');
      assert.equal(show.liveBook, true, 'the live show should mount the Live Book panel');
      assert.equal(show.endTurn, false, 'the auto-resolved arena show must not expose tactical End Turn buttons');
      assert.equal(show.paused, 'true', 'the show should be paused while the autosave is inspected');

      // --- Autosave: live bout + Executioner record (+12 standing -> 42) ------
      const showSave = await driver.waitFor(
        (key) => {
          try {
            const archive = JSON.parse(localStorage.getItem(key) || '{}');
            const payload = archive?.autosave?.payload;
            const camp = payload?.campaign;
            const combat = payload?.combat;
            const runtime = combat?.arenaShow;
            const ex = camp?.arenaCallings?.executioner;
            if (!payload || !camp || !combat || !runtime) return null;
            if (runtime.finished === true) return null;
            if (!ex || ex.spectacles !== 1 || ex.standing !== 42) return null;
            if (ex.lastSpectacleCycle !== camp.cycle) return null;
            return {
              theater: payload.theater ?? null,
              category: combat.spectatorBout?.category ?? null,
              fighterId: combat.spectatorBout?.fighter?.id ?? null,
              fighterKind: combat.spectatorBout?.fighter?.kind ?? null,
              finished: Boolean(runtime.finished),
              cycle: camp.cycle,
              dinarii: camp.dinarii,
              executioner: {
                standing: ex.standing,
                trades: ex.trades,
                spectacles: ex.spectacles,
                lastSpectacleCycle: ex.lastSpectacleCycle,
              },
              callingKeys: Object.keys(camp.arenaCallings || {}),
              prisoners: (camp.prisoners || []).length,
              inmates: (camp.asylumInmates || []).length,
              units: (Array.isArray(combat.units) ? combat.units : []).map((u) => ({
                id: u.id,
                name: u.name,
                faction: u.faction,
                attack: u.attack,
                hp: u.hp,
                maxHp: u.maxHp,
                shield: u.shield,
                armor: u.armor,
              })),
            };
          } catch {
            return null;
          }
        },
        7000,
        60,
        'the Executioner spectacle did not autosave the live Supplicium Gallinaceum show with Executioner standing 42 (+12 recorded after the launch)',
        [SAVE_STORAGE_KEY]
      );
      assert.equal(showSave.theater, 'combat', 'the autosave should record the combat theater');
      assert.equal(showSave.category, 'poultry_spectacle', 'the autosave should carry the poultry_spectacle spectator bout');
      assert.equal(showSave.fighterId, 'e2e_calling_inmate', 'the rooster farce should use the first asylum inmate');
      assert.equal(showSave.fighterKind, 'asylum', 'the condemned fighter should be the asylum inmate');
      assert.equal(showSave.finished, false, 'the paused show should still be live in the autosave');
      assert.equal(showSave.dinarii, seeded.dinarii, 'the spectacle launch must not change the treasury');
      assert.equal(showSave.executioner.standing, 42, 'the Executioner should record seeded 30 + 12 spectacle standing');
      assert.equal(showSave.executioner.trades, 0, 'the seeded Executioner should not gain a phantom trade');
      assert.equal(showSave.executioner.spectacles, 1, 'the Executioner should count one spectacle');
      assert.equal(showSave.executioner.lastSpectacleCycle, showSave.cycle, 'the spectacle should be stamped with the current cycle');
      assert.deepEqual(showSave.callingKeys, ['executioner'], 'staging the Executioner spectacle must not create another calling record');
      assert.equal(showSave.prisoners, 1, 'the rooster farce should not consume the war captive while the show is live');
      assert.equal(showSave.inmates, 1, 'the rooster farce should not consume the asylum inmate while the show is live');

      // --- The boon: tier 1 Deterrence on the pre-record standing 30 ----------
      // Real poultry_spectacle enemy stats: two Starved Cockerels at attack 7
      // and the Battle-Fed Rooster at attack 10. round(7 * 0.08) = 1 -> 6;
      // round(10 * 0.08) = 1 -> 9.
      const enemyBaseAttack = {
        enemy_bout_cockerel_1: 7,
        enemy_bout_cockerel_2: 7,
        enemy_bout_rooster: 10,
      };
      const enemies = showSave.units.filter((unit) => unit.faction === 'enemy');
      assert.equal(enemies.length, Object.keys(enemyBaseAttack).length, 'the rooster farce should field its three enemies');
      for (const enemy of enemies) {
        const base = enemyBaseAttack[enemy.id];
        assert.ok(base, `unexpected enemy ${enemy.id} in the rooster farce`);
        const expectedAttack = base - Math.round(base * 0.08);
        assert.equal(
          enemy.attack,
          expectedAttack,
          `${enemy.name} should carry the tier-1 Deterrence attack: ${base} - round(8%) = ${expectedAttack} (got ${enemy.attack})`
        );
        assert.ok(
          enemy.attack < base,
          `${enemy.name} attack must be lowered below its unboosted ${base}`
        );
        assert.equal(
          enemy.maxHp,
          enemy.id === 'enemy_bout_rooster' ? 30 : 16,
          `${enemy.name} maxHp should stay at its unboosted value under Deterrence`
        );
      }
      assert.equal(
        enemies.find((unit) => unit.id === 'enemy_bout_cockerel_1').attack,
        6,
        'the Starved Cockerel should read attack 6 after Deterrence'
      );
      assert.equal(
        enemies.find((unit) => unit.id === 'enemy_bout_rooster').attack,
        9,
        'the Battle-Fed Rooster should read attack 9 after Deterrence'
      );
      const playerUnits = showSave.units.filter((unit) => unit.faction === 'player');
      assert.equal(playerUnits.length, 1, 'the rooster farce should field exactly one condemned house fighter');
      const condemned = playerUnits[0];
      assert.equal(condemned.id, 'ally_bout_e2e_calling_inmate', 'the condemned unit should be the seeded inmate');
      assert.equal(condemned.name, 'Sextus (E2E Inmate)', 'the condemned unit should keep the inmate name');
      assert.equal(condemned.attack, 8, 'the Executioner debuff must not change the condemned house fighter attack');
      assert.equal(condemned.hp, 30, 'the Executioner debuff must not change the condemned house fighter HP');
      assert.equal(condemned.maxHp, 30, 'the Executioner debuff must not change the condemned house fighter max HP');
      assert.equal(condemned.shield, 0, 'the Executioner debuff must not add a shield to the house fighter');

      await driver.clearErrorsAndAssertClean('LA-14');
    },
  });

  register({
    id: 'LA-15',
    tier: 1,
    feature: 'LA',
    track: 'living_arena',
    name: 'Wave 14: Libitinarius office spectacle — seeded standing 60 unlocks Grave Tithe tier 2, Ludi Asyli stages the real ludi_asyli show, pauses live and autosaves standing 72 with enemy maxHp 30→25 and 44→37 (hp clamped, attack unchanged)',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await dismissTransientModals(driver);
      await openEightCallingsPanel(driver);

      const seeded = await seedEightCallingsRoster(driver, { libitinarius: 60 });
      assert.equal(seeded.ok, true, `could not seed the Libitinarius-ranked fixture: ${seeded.reason}`);
      assert.equal(seeded.callings?.libitinarius?.standing, 60, 'the autosave should carry Libitinarius standing 60');
      assert.equal(seeded.inmates, 1, 'the seeded autosave should carry one asylum inmate');
      assert.equal(seeded.remains, 1, 'the seeded autosave should carry one remains record');
      await loadSeededEightCallings(driver, 'LA-15');

      const ranked = await readEightCallings(driver);
      assert.ok(ranked, 'the callings panel must mount after loading the ranked autosave');
      const card = eightCallingsCard(ranked, 'libitinarius');
      assert.ok(card, 'the Libitinarius card should exist after loading the ranked autosave');
      assert.equal(card.office, 'libitinarius', 'the Libitinarius card should carry data-office=libitinarius');
      assert.equal(card.standing, '60', 'the Libitinarius card should show data-standing=60');
      assert.match(card.text, /Standing 60\/100/, 'the Libitinarius standing copy should read 60/100');
      assert.match(card.text, /Master/, 'standing 60 should show the Master rank');
      assert.ok(card.boon, 'the Libitinarius card should render its boon line');
      assert.equal(card.boon.testid, 'arena-calling-boon-libitinarius', 'the Libitinarius boon testid');
      assert.equal(card.boon.tier, '2', 'standing 60 should unlock boon tier 2');
      assert.equal(card.boon.label, 'Grave Tithe', 'the tier-2 Libitinarius boon should be Grave Tithe');
      assert.equal(
        card.boon.text,
        'Grave Tithe — Enemy −16% max HP in this show.',
        'the Libitinarius tier-2 boon copy should promise enemy −16% max HP'
      );
      assert.equal(
        card.boon.visible,
        card.expanded,
        'the tier-2 boon line visibility should follow the Wave 19 callings accordion'
      );
      assert.ok(
        card.text.includes('Purse 110 DA · Lethal'),
        'the Libitinarius card should show its 110 DA lethal spectacle purse'
      );
      const spectacle = eightCallingsButton(card, 'arena-calling-spectacle-libitinarius');
      assert.equal(spectacle.disabled, false, 'the Libitinarius spectacle should be available with an asylum inmate');
      assert.equal(spectacle.text, 'Stage Spectacle', 'the armed Libitinarius spectacle should read Stage Spectacle');
      assert.equal(
        spectacle.title,
        'Lead Sextus (E2E Inmate) out for the Ludi Asyli with the Libitinarius at the graveside. Purse 110 DA. Lethal card. Grave Tithe: Enemy −16% max HP in this show.',
        'the Libitinarius spectacle title should name the inmate, its category, purse and tier-2 boon'
      );
      for (const id of ['breeder', 'slaver', 'beastmaster', 'psychiatrist', 'executioner', 'eugenicist', 'chemist']) {
        assert.equal(eightCallingsCard(ranked, id).standing, '0', `${id} should stay at standing 0`);
        assert.equal(eightCallingsCard(ranked, id).boon.tier, '0', `${id} should stay at tier 0`);
      }

      // --- Click the real button: the Ludi Asyli show mounts and pauses ------
      await eightCallingsClick(
        driver,
        '[data-testid="arena-calling-spectacle-libitinarius"]',
        'Libitinarius Ludi Asyli'
      );
      await driver.waitFor(
        () =>
          Boolean(document.querySelector('[data-testid="combat-arena-3d"]')) &&
          Boolean(document.querySelector('[data-testid="arena-fight-plan"]')) &&
          Boolean(document.querySelector('[data-testid="arena-live-book"]')) &&
          Boolean(document.querySelector('[data-testid="spectacle-pause"]')),
        8000,
        30,
        'the Libitinarius spectacle did not launch the real arena show with its Fight Plan and Live Book'
      );
      await eightCallingsClick(driver, '[data-testid="spectacle-pause"]', 'Arena show pause');
      await driver.waitFor(
        () => document.querySelector('[data-testid="spectacle-pause"]')?.getAttribute('data-paused') === 'true',
        4000,
        30,
        'the Ludi Asyli show did not pause for the autosave read'
      );
      const show = await driver.cdp.evaluate(() => {
        const root = document.querySelector('[data-testid="combat-arena-3d"]');
        const pause = document.querySelector('[data-testid="spectacle-pause"]');
        if (!root) return null;
        return {
          arenaShow: root.getAttribute('data-arena-show') || '',
          headings: Array.from(root.querySelectorAll('h2')).map((h) =>
            (h.textContent || '').replace(/\s+/g, ' ').trim()
          ),
          paused: pause?.getAttribute('data-paused') || '',
        };
      });
      assert.ok(show, 'the combat arena root should exist after the Libitinarius spectacle launch');
      assert.equal(show.arenaShow, 'live', 'the Libitinarius spectacle should mount the live auto-resolved arena show');
      assert.ok(
        show.headings.includes('Ludi Asyli — the Asylum Games'),
        `the show bill h2 should be the Ludi Asyli (got "${show.headings.join(' | ')}")`
      );
      assert.equal(show.paused, 'true', 'the show should be paused while the autosave is inspected');

      // --- Autosave: live bout + Libitinarius record (+12 standing -> 72) -----
      const showSave = await driver.waitFor(
        (key) => {
          try {
            const archive = JSON.parse(localStorage.getItem(key) || '{}');
            const payload = archive?.autosave?.payload;
            const camp = payload?.campaign;
            const combat = payload?.combat;
            const runtime = combat?.arenaShow;
            const lib = camp?.arenaCallings?.libitinarius;
            if (!payload || !camp || !combat || !runtime) return null;
            if (runtime.finished === true) return null;
            if (!lib || lib.spectacles !== 1 || lib.standing !== 72) return null;
            if (lib.lastSpectacleCycle !== camp.cycle) return null;
            return {
              theater: payload.theater ?? null,
              category: combat.spectatorBout?.category ?? null,
              fighterId: combat.spectatorBout?.fighter?.id ?? null,
              finished: Boolean(runtime.finished),
              cycle: camp.cycle,
              dinarii: camp.dinarii,
              libitinarius: {
                standing: lib.standing,
                trades: lib.trades,
                spectacles: lib.spectacles,
                lastSpectacleCycle: lib.lastSpectacleCycle,
              },
              callingKeys: Object.keys(camp.arenaCallings || {}),
              units: (Array.isArray(combat.units) ? combat.units : []).map((u) => ({
                id: u.id,
                name: u.name,
                faction: u.faction,
                attack: u.attack,
                hp: u.hp,
                maxHp: u.maxHp,
                shield: u.shield,
                armor: u.armor,
              })),
            };
          } catch {
            return null;
          }
        },
        7000,
        60,
        'the Libitinarius spectacle did not autosave the live Ludi Asyli show with Libitinarius standing 72 (+12 recorded after the launch)',
        [SAVE_STORAGE_KEY]
      );
      assert.equal(showSave.theater, 'combat', 'the autosave should record the combat theater');
      assert.equal(showSave.category, 'ludi_asyli', 'the autosave should carry the ludi_asyli spectator bout');
      assert.equal(showSave.fighterId, 'e2e_calling_inmate', 'the Ludi Asyli should use the first asylum inmate');
      assert.equal(showSave.finished, false, 'the paused show should still be live in the autosave');
      assert.equal(showSave.dinarii, seeded.dinarii, 'the spectacle launch must not change the treasury');
      assert.equal(showSave.libitinarius.standing, 72, 'the Libitinarius should record seeded 60 + 12 spectacle standing');
      assert.equal(showSave.libitinarius.trades, 0, 'the seeded Libitinarius should not gain a phantom trade');
      assert.equal(showSave.libitinarius.spectacles, 1, 'the Libitinarius should count one spectacle');
      assert.equal(showSave.libitinarius.lastSpectacleCycle, showSave.cycle, 'the spectacle should be stamped with the current cycle');
      assert.deepEqual(showSave.callingKeys, ['libitinarius'], 'staging the Libitinarius spectacle must not create another calling record');

      // --- The boon: tier 2 Grave Tithe on the pre-record standing 60 --------
      // Real ludi_asyli enemy stats: two wolves maxHp 30 and the Retiarius
      // maxHp 44. round(30 * 0.16) = 5 -> 25; round(44 * 0.16) = 7 -> 37.
      // The debuff clamps current hp to the new max and leaves attack alone.
      const enemyBaseMaxHp = {
        enemy_bout_wolf_1: 30,
        enemy_bout_wolf_2: 30,
        enemy_bout_retiarius: 44,
      };
      const enemies = showSave.units.filter((unit) => unit.faction === 'enemy');
      assert.equal(enemies.length, Object.keys(enemyBaseMaxHp).length, 'the Ludi Asyli should field its three enemies');
      for (const enemy of enemies) {
        const base = enemyBaseMaxHp[enemy.id];
        assert.ok(base, `unexpected enemy ${enemy.id} in the Ludi Asyli`);
        const expectedMaxHp = base - Math.round(base * 0.16);
        assert.equal(
          enemy.maxHp,
          expectedMaxHp,
          `${enemy.name} should carry the tier-2 Grave Tithe maxHp: ${base} - round(16%) = ${expectedMaxHp} (got ${enemy.maxHp})`
        );
        assert.equal(
          enemy.hp,
          expectedMaxHp,
          `${enemy.name} current hp should be clamped to its reduced maxHp (got ${enemy.hp})`
        );
        assert.equal(enemy.attack, 13, `${enemy.name} attack should stay at its unboosted 13 under Grave Tithe`);
      }
      assert.equal(
        enemies.find((unit) => unit.id === 'enemy_bout_wolf_1').maxHp,
        25,
        'the Starved Arena Wolf should read maxHp 25 after Grave Tithe'
      );
      assert.equal(
        enemies.find((unit) => unit.id === 'enemy_bout_retiarius').maxHp,
        37,
        'the Retiarius should read maxHp 37 after Grave Tithe'
      );
      const playerUnits = showSave.units.filter((unit) => unit.faction === 'player');
      assert.equal(playerUnits.length, 1, 'the Ludi Asyli should field exactly one house fighter');
      const houseFighter = playerUnits[0];
      assert.equal(houseFighter.id, 'ally_bout_e2e_calling_inmate', 'the house fighter should be the seeded inmate');
      assert.equal(houseFighter.name, 'Sextus (E2E Inmate)', 'the house fighter should keep the inmate name');
      assert.equal(houseFighter.attack, 9, 'the Grave Tithe debuff must not change the house fighter attack');
      assert.equal(houseFighter.hp, 34, 'the Grave Tithe debuff must not change the house fighter HP');
      assert.equal(houseFighter.maxHp, 34, 'the Grave Tithe debuff must not change the house fighter max HP');
      assert.equal(houseFighter.shield, 0, 'the Grave Tithe debuff must not add a shield to the house fighter');

      await driver.clearErrorsAndAssertClean('LA-15');
    },
  });

  register({
    id: 'LA-16',
    tier: 1,
    feature: 'LA',
    track: 'living_arena',
    name: 'Wave 14: Calling trade subject selector — the Slaver card lists both seeded auction lots (default cheapest first), choosing the non-default lot re-previewes payout/detail, trading consumes only the chosen slave and leaves the default, standing 0→8 and the autosave matches; Chemist and single-subject cards render no selector',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await dismissTransientModals(driver);
      await openEightCallingsPanel(driver);

      const seeded = await seedEightCallingsRoster(driver, null, {
        extraSlave: {
          id: 'e2e_calling_costly_slave',
          name: 'Gaius (E2E Costly Slave)',
          health: 95,
          workRate: 90,
          geneticTier: 1,
        },
      });
      assert.equal(seeded.ok, true, `could not seed the Wave 14 subject fixture: ${seeded.reason}`);
      assert.equal(seeded.slaves, 2, 'the seeded autosave should carry two auction-eligible slaves');
      await loadSeededEightCallings(driver, 'LA-16');

      const readTradeUi = (id) =>
        driver.cdp.evaluate((callingId) => {
          const card = document.querySelector(`article[data-calling="${callingId}"]`);
          if (!card) return null;
          const textOf = (el) => (el?.textContent || '').replace(/\s+/g, ' ').trim();
          const button = card.querySelector(`[data-testid="arena-calling-trade-${callingId}"]`);
          const select = card.querySelector(`[data-testid="arena-calling-trade-subject-${callingId}"]`);
          const block = button?.parentElement;
          return {
            standing: card.getAttribute('data-standing') || '',
            text: textOf(card),
            button: button
              ? {
                  text: textOf(button),
                  title: button.getAttribute('title') || '',
                  disabled: Boolean(button.disabled),
                }
              : null,
            detail: textOf(block?.querySelector('p')),
            select: select
              ? {
                  value: select.value,
                  disabled: Boolean(select.disabled),
                  aria: select.getAttribute('aria-label') || '',
                  options: Array.from(select.options).map((option) => ({
                    value: option.value,
                    text: textOf(option),
                  })),
                }
              : null,
          };
        }, id);

      // --- Selector presence: only callings with >1 eligible subject render it
      const selectorPresence = await driver.cdp.evaluate((ids) =>
        ids.map((callingId) => ({
          id: callingId,
          exists: Boolean(
            document.querySelector(
              `article[data-calling="${callingId}"] [data-testid="arena-calling-trade-subject-${callingId}"]`
            )
          ),
        })), ['breeder', 'slaver', 'beastmaster', 'psychiatrist', 'executioner', 'eugenicist', 'chemist', 'libitinarius']);
      assert.deepEqual(
        Object.fromEntries(selectorPresence.map((entry) => [entry.id, entry.exists])),
        {
          breeder: true,
          slaver: true,
          beastmaster: true,
          psychiatrist: false,
          executioner: false,
          eugenicist: true,
          chemist: false,
          libitinarius: false,
        },
        'the selector must render only where more than one subject is eligible (Chemist has none)'
      );

      // --- Default preview: auto-pick is the cheapest slave (Calla, 87 DA) ----
      const before = await readTradeUi('slaver');
      const loaded = await readEightCallings(driver);
      assert.ok(before && before.select, 'the Slaver card must render its subject selector with two seeded slaves');
      assert.equal(before.select.aria, 'Slaver trade subject', 'the selector should carry its aria-label');
      assert.deepEqual(
        before.select.options,
        [
          { value: 'e2e_calling_slave', text: 'Calla (E2E Spliced Slave) — appraisal 87 DA' },
          { value: 'e2e_calling_costly_slave', text: 'Gaius (E2E Costly Slave) — appraisal 97 DA' },
        ],
        'the selector should list both slaves, cheapest first, with name — detail options'
      );
      assert.equal(before.select.value, 'e2e_calling_slave', 'the selector must default to the previous auto-pick');
      assert.equal(before.button.text, 'Trade · +87 DA', 'the default preview should quote the default slave payout');
      assert.equal(
        before.button.title,
        'Auction Calla (E2E Spliced Slave); the slave leaves your roster.',
        'the default preview title should name the default slave'
      );
      assert.equal(
        before.detail,
        'Auction Calla (E2E Spliced Slave); the slave leaves your roster.',
        'the default preview detail should name the default slave'
      );
      assert.equal(loaded.treasury, seeded.dinarii, 'the loaded HUD treasury should match the seeded autosave');

      // --- Choose the non-default subject through the real React change path -
      const changed = await driver.cdp.evaluate(() => {
        const el = document.querySelector('[data-testid="arena-calling-trade-subject-slaver"]');
        if (!el) return { ok: false, reason: 'no selector' };
        const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set;
        setter.call(el, 'e2e_calling_costly_slave');
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
        return { ok: true, value: el.value };
      });
      assert.equal(changed.ok, true, `could not select the non-default subject: ${changed.reason}`);
      await driver.waitFor(
        () => {
          const card = document.querySelector('article[data-calling="slaver"]');
          const button = card?.querySelector('[data-testid="arena-calling-trade-slaver"]');
          const select = card?.querySelector('[data-testid="arena-calling-trade-subject-slaver"]');
          const textOf = (el) => (el?.textContent || '').replace(/\s+/g, ' ').trim();
          return Boolean(
            button &&
              select &&
              select.value === 'e2e_calling_costly_slave' &&
              textOf(button) === 'Trade · +97 DA' &&
              (button.getAttribute('title') || '') ===
                'Auction Gaius (E2E Costly Slave); the slave leaves your roster.'
          );
        },
        4000,
        30,
        'choosing the non-default slave did not update the subject selector, payout preview and detail'
      );

      const chosen = await readTradeUi('slaver');
      assert.equal(chosen.select.value, 'e2e_calling_costly_slave', 'the selector should keep the chosen slave after re-render');
      assert.equal(chosen.select.options.length, 2, 'choosing a subject must not drop the other option');
      assert.equal(chosen.button.text, 'Trade · +97 DA', 'the traded payout preview should now quote the costly slave');
      assert.equal(
        chosen.button.title,
        'Auction Gaius (E2E Costly Slave); the slave leaves your roster.',
        'the traded preview title should name the chosen slave'
      );
      assert.equal(
        chosen.detail,
        'Auction Gaius (E2E Costly Slave); the slave leaves your roster.',
        'the traded preview detail should name the chosen slave'
      );

      // --- Trade the chosen subject: payout follows preview, standing 0 -> 8 --
      const treasuryBefore = loaded.treasury;
      await eightCallingsClick(driver, '[data-testid="arena-calling-trade-slaver"]', 'Slaver auction of chosen slave');
      await driver.waitFor(
        () => {
          const card = document.querySelector('article[data-calling="slaver"]');
          const button = card?.querySelector('[data-testid="arena-calling-trade-slaver"]');
          return (
            card?.getAttribute('data-standing') === '8' &&
            button?.disabled === true &&
            (button?.getAttribute('title') || '') === 'Already traded this cycle.'
          );
        },
        4000,
        30,
        'the Slaver trade did not raise standing to 8 and lock its button'
      );
      const after = await readTradeUi('slaver');
      const afterPanel = await readEightCallings(driver);
      assert.equal(after.standing, '8', 'the Slaver card should carry data-standing=8 after one trade');
      assert.match(after.text, /Standing 8\/100/, 'the Slaver standing copy should read 8/100');
      assert.match(after.text, /1 trade\b/, 'the Slaver should count one trade');
      assert.match(after.text, /0 spectacles/, 'the trade must not count as a spectacle');
      assert.equal(after.button.disabled, true, 'the Slaver trade should lock after trading');
      assert.equal(after.button.title, 'Already traded this cycle.', 'the locked Slaver trade should explain the cycle lock');
      assert.equal(
        after.select,
        null,
        'with only the default slave left the Slaver card should drop its selector'
      );
      assert.equal(
        afterPanel.treasury,
        treasuryBefore + 97,
        `the HUD DA should rise by the previewed 97 DA (got ${afterPanel.treasury}, before ${treasuryBefore})`
      );

      // --- Autosave: only the chosen slave is consumed; standing 8, payout ----
      const saved = await driver.waitFor(
        (key, expected) => {
          try {
            const archive = JSON.parse(localStorage.getItem(key) || '{}');
            const payload = archive?.autosave?.payload;
            const camp = payload?.campaign;
            const sl = camp?.arenaCallings?.slaver;
            if (!camp || !sl) return null;
            if (sl.trades !== 1 || sl.standing !== 8) return null;
            if (sl.lastTradeCycle !== camp.cycle) return null;
            if (camp.dinarii !== expected.dinarii) return null;
            return {
              theater: payload.theater ?? null,
              cycle: camp.cycle,
              dinarii: camp.dinarii,
              energy: camp.energyStockpile,
              slaver: {
                standing: sl.standing,
                trades: sl.trades,
                spectacles: sl.spectacles,
                lastTradeCycle: sl.lastTradeCycle,
              },
              callingKeys: Object.keys(camp.arenaCallings || {}).sort(),
              slaveIds: (camp.slaves || []).map((s) => s.id),
              inmateIds: (camp.asylumInmates || []).map((p) => p.id),
              inmatePsyches: (camp.asylumInmates || []).map((p) => p.psyche),
              prisonerIds: (camp.prisoners || []).map((p) => p.id),
              remainIds: (camp.remains || []).map((r) => r.id),
              tamedBeasts: (camp.pets || []).filter((p) => p.tamed).map((p) => p.id),
            };
          } catch {
            return null;
          }
        },
        6000,
        60,
        'the chosen-subject Slaver trade did not persist to the autosave (chosen slave consumed, default kept, standing 8, 97 DA)',
        [SAVE_STORAGE_KEY, { dinarii: treasuryBefore + 97 }]
      );
      assert.equal(saved.theater, 'polity', 'the trade should stay in the polity theater');
      assert.equal(saved.cycle, seeded.cycle, 'the trade should not advance the cycle');
      assert.equal(saved.dinarii, treasuryBefore + 97, 'the autosave should carry the previewed 97 DA payout');
      assert.equal(saved.energy, 60.5, 'the Slaver trade must not touch energy');
      assert.equal(saved.slaver.standing, 8, 'the autosave should carry Slaver standing 8');
      assert.equal(saved.slaver.trades, 1, 'the autosave should carry the single Slaver trade');
      assert.equal(saved.slaver.spectacles, 0, 'the trade should not record a spectacle');
      assert.equal(saved.slaver.lastTradeCycle, saved.cycle, 'the trade should be stamped with the current cycle');
      assert.deepEqual(saved.callingKeys, ['slaver'], 'no other calling record should exist');
      assert.deepEqual(
        saved.slaveIds,
        ['e2e_calling_slave'],
        'only the chosen costly slave may be consumed; the default Calla must remain on the roster'
      );
      assert.deepEqual(saved.inmateIds, ['e2e_calling_inmate'], 'the Slaver trade must not touch the asylum inmate');
      assert.deepEqual(saved.inmatePsyches, [22], 'the Slaver trade must not treat the inmate');
      assert.deepEqual(saved.prisonerIds, ['e2e_calling_prisoner'], 'the Slaver trade must not touch the prisoner');
      assert.deepEqual(saved.remainIds, ['e2e_calling_remains'], 'the Slaver trade must not touch the remains');
      assert.equal(saved.tamedBeasts.length, 3, 'the three tamed beasts should stay on the roster');

      await driver.clearErrorsAndAssertClean('LA-16');
    },
  });

  register({
    id: 'LA-17',
    tier: 1,
    feature: 'LA',
    track: 'living_arena',
    name: 'Wave 15: Calling spectacle subject selector — the Executioner lists the asylum inmate then the prisoner, choosing the war captive re-previews the title and launches the Supplicium Gallinaceum with exactly that prisoner (not the default inmate), autosaves Executioner standing 12 / 1 spectacle / lastSpectacleCycle and leaves the inmate on the roster; 0/1-subject cards and the baseline render no spectacle selector',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await dismissTransientModals(driver);
      await openEightCallingsPanel(driver);

      const readSpectacleUi = (id) =>
        driver.cdp.evaluate((callingId) => {
          const card = document.querySelector(`article[data-calling="${callingId}"]`);
          if (!card) return null;
          const textOf = (el) => (el?.textContent || '').replace(/\s+/g, ' ').trim();
          const button = card.querySelector(`[data-testid="arena-calling-spectacle-${callingId}"]`);
          const select = card.querySelector(
            `[data-testid="arena-calling-spectacle-subject-${callingId}"]`
          );
          const block = button?.parentElement;
          return {
            standing: card.getAttribute('data-standing') || '',
            text: textOf(card),
            button: button
              ? {
                  text: textOf(button),
                  title: button.getAttribute('title') || '',
                  disabled: Boolean(button.disabled),
                }
              : null,
            detail: textOf(block?.querySelector('p')),
            select: select
              ? {
                  value: select.value,
                  disabled: Boolean(select.disabled),
                  aria: select.getAttribute('aria-label') || '',
                  options: Array.from(select.options).map((option) => ({
                    value: option.value,
                    text: textOf(option),
                  })),
                }
              : null,
          };
        }, id);

      const readSpectacleSelectors = () =>
        driver.cdp.evaluate(() => {
          const panel = document.querySelector('[data-testid="arena-callings"]');
          if (!panel) return null;
          return {
            count: panel.querySelectorAll('select[data-testid^="arena-calling-spectacle-subject-"]')
              .length,
            byCalling: Object.fromEntries(
              Array.from(panel.querySelectorAll('article[data-calling]')).map((card) => {
                const id = card.getAttribute('data-calling') || '';
                return [
                  id,
                  Boolean(
                    card.querySelector(
                      `[data-testid="arena-calling-spectacle-subject-${id}"]`
                    )
                  ),
                ];
              })
            ),
          };
        });

      // --- Baseline: no one eligible for any spectacle => no selector --------
      const baseline = await readSpectacleSelectors();
      assert.ok(baseline, 'the callings panel must mount on the baseline hegemon roster');
      assert.equal(
        baseline.count,
        0,
        'the baseline hegemon has no eligible spectacle subject, so no spectacle selector may render'
      );

      // The shared fixture seeds exactly one inmate (Sextus) and one prisoner
      // (Drusus): two eligible condemned for the Executioner and at most one
      // for every other calling's spectacle.
      const seeded = await seedEightCallingsRoster(driver);
      assert.equal(seeded.ok, true, `could not seed the Wave 15 fixture: ${seeded.reason}`);
      assert.equal(seeded.inmates, 1, 'the seeded autosave should carry one asylum inmate');
      assert.equal(seeded.prisoners, 1, 'the seeded autosave should carry one prisoner');
      await loadSeededEightCallings(driver, 'LA-17');

      // --- Selector presence: only the Executioner has 2+ options -----------
      const presence = await readSpectacleSelectors();
      assert.ok(presence, 'the callings panel must mount after loading the seeded autosave');
      assert.equal(
        presence.count,
        1,
        'only the Executioner spectacle has more than one eligible subject in the shared fixture'
      );
      assert.deepEqual(
        presence.byCalling,
        {
          breeder: false,
          slaver: false,
          beastmaster: false,
          psychiatrist: false,
          executioner: true,
          eugenicist: false,
          chemist: false,
          libitinarius: false,
        },
        '0/1-subject callings (Beastmaster single active beast, Chemist single prisoner, Psychiatrist single inmate, ...) must not render a spectacle selector'
      );

      // --- Default preview: the Executioner auto-picks the asylum inmate -----
      const executionerBoonTitle = C_BOON_TIER0.executioner.replace(' — ', ': ');
      const before = await readSpectacleUi('executioner');
      assert.ok(
        before && before.select,
        'the Executioner card must render its spectacle selector with an inmate and a prisoner'
      );
      assert.equal(
        before.select.aria,
        'Executioner spectacle subject',
        'the spectacle selector should carry its aria-label'
      );
      assert.deepEqual(
        before.select.options,
        [
          { value: 'e2e_calling_inmate', text: 'Sextus (E2E Inmate) — asylum inmate' },
          { value: 'e2e_calling_prisoner', text: 'Drusus (E2E War Captive) — war captive' },
        ],
        'the spectacle selector should list the condemned in precedence order (asylum inmate, then war captive) with name — detail options'
      );
      assert.equal(
        before.select.value,
        'e2e_calling_inmate',
        'the selector must default to the previous auto-pick (the first asylum inmate)'
      );
      assert.equal(before.select.disabled, false, 'the spectacle selector should be enabled while the show is available');
      assert.equal(before.button.disabled, false, 'the Executioner spectacle should be available with condemned fighters');
      assert.equal(before.button.text, 'Stage Spectacle', 'the armed Executioner spectacle should read Stage Spectacle');
      assert.equal(
        before.detail,
        'Hand Sextus (E2E Inmate) to the roosters in the Supplicium Gallinaceum.',
        'the default spectacle preview should hand the default inmate to the roosters'
      );
      assert.equal(
        before.button.title,
        `Hand Sextus (E2E Inmate) to the roosters in the Supplicium Gallinaceum. Purse ${C_SPECTACLE_PURSE.executioner} DA. Lethal card. ${executionerBoonTitle}`,
        'the default spectacle title should name the inmate, category, purse and tier-0 boon'
      );

      // --- Choose the non-default prisoner through the real React change path -
      const changed = await driver.cdp.evaluate(() => {
        const el = document.querySelector(
          '[data-testid="arena-calling-spectacle-subject-executioner"]'
        );
        if (!el) return { ok: false, reason: 'no spectacle selector' };
        const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set;
        setter.call(el, 'e2e_calling_prisoner');
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
        return { ok: true, value: el.value };
      });
      assert.equal(changed.ok, true, `could not select the non-default spectacle subject: ${changed.reason}`);
      await driver.waitFor(
        () => {
          const card = document.querySelector('article[data-calling="executioner"]');
          const button = card?.querySelector('[data-testid="arena-calling-spectacle-executioner"]');
          const select = card?.querySelector(
            '[data-testid="arena-calling-spectacle-subject-executioner"]'
          );
          const textOf = (el) => (el?.textContent || '').replace(/\s+/g, ' ').trim();
          return Boolean(
            button &&
              select &&
              select.value === 'e2e_calling_prisoner' &&
              textOf(button) === 'Stage Spectacle' &&
              (button.getAttribute('title') || '').startsWith(
                'Hand Drusus (E2E War Captive) to the roosters in the Supplicium Gallinaceum.'
              )
          );
        },
        4000,
        30,
        'choosing the non-default prisoner did not update the spectacle selector and preview title'
      );

      const chosen = await readSpectacleUi('executioner');
      assert.equal(
        chosen.select.value,
        'e2e_calling_prisoner',
        'the selector should keep the chosen prisoner after re-render'
      );
      assert.equal(chosen.select.options.length, 2, 'choosing a subject must not drop the other condemned option');
      assert.equal(chosen.button.text, 'Stage Spectacle', 'the button text should stay Stage Spectacle');
      assert.equal(chosen.button.disabled, false, 'the button should remain enabled for the chosen prisoner');
      assert.equal(
        chosen.detail,
        'Hand Drusus (E2E War Captive) to the roosters in the Supplicium Gallinaceum.',
        'the spectacle preview detail should now name the chosen prisoner'
      );
      assert.equal(
        chosen.button.title,
        `Hand Drusus (E2E War Captive) to the roosters in the Supplicium Gallinaceum. Purse ${C_SPECTACLE_PURSE.executioner} DA. Lethal card. ${executionerBoonTitle}`,
        'the spectacle button title should name the chosen prisoner with the same purse and boon'
      );

      // --- Click the real button: the rooster farce mounts and pauses --------
      await eightCallingsClick(
        driver,
        '[data-testid="arena-calling-spectacle-executioner"]',
        'Executioner Supplicium Gallinaceum'
      );
      await driver.waitFor(
        () =>
          Boolean(document.querySelector('[data-testid="combat-arena-3d"]')) &&
          Boolean(document.querySelector('[data-testid="arena-fight-plan"]')) &&
          Boolean(document.querySelector('[data-testid="arena-live-book"]')) &&
          Boolean(document.querySelector('[data-testid="spectacle-pause"]')),
        8000,
        30,
        'the Executioner spectacle did not launch the real arena show with its Fight Plan and Live Book'
      );
      await eightCallingsClick(driver, '[data-testid="spectacle-pause"]', 'Arena show pause');
      const show = await driver.waitFor(
        () => {
          const root = document.querySelector('[data-testid="combat-arena-3d"]');
          const pause = document.querySelector('[data-testid="spectacle-pause"]');
          if (!root || !root.querySelector('[data-testid="arena-fight-plan"]')) return null;
          if (!root.querySelector('[data-testid="arena-live-book"]')) return null;
          if (pause?.getAttribute('data-paused') !== 'true') return null;
          const inner = root.innerText || '';
          return {
            arenaShow: root.getAttribute('data-arena-show') || '',
            headings: Array.from(root.querySelectorAll('h2')).map((h) =>
              (h.textContent || '').replace(/\s+/g, ' ').trim()
            ),
            bodyHasChosen: inner.includes('Drusus (E2E War Captive)'),
            bodyHasDefault: inner.includes('Sextus (E2E Inmate)'),
            paused: pause?.getAttribute('data-paused') || '',
          };
        },
        4000,
        30,
        'the paused Supplicium Gallinaceum did not expose its live Fight Plan, Live Book and chosen fighter'
      );
      assert.equal(show.arenaShow, 'live', 'the Executioner spectacle should mount the live auto-resolved arena show');
      assert.ok(
        show.headings.includes('Supplicium Gallinaceum — the Rooster Farce'),
        `the show bill h2 should be the Supplicium Gallinaceum (got "${show.headings.join(' | ')}")`
      );
      assert.equal(show.bodyHasChosen, true, 'the show bill should name the chosen prisoner Drusus');
      assert.equal(show.bodyHasDefault, false, 'the default inmate Sextus must not be sent on the sand');
      assert.equal(show.paused, 'true', 'the show should be paused while the autosave is inspected');

      // --- Autosave: live bout + Executioner record (+12 standing) -----------
      const showSave = await driver.waitFor(
        (key) => {
          try {
            const archive = JSON.parse(localStorage.getItem(key) || '{}');
            const payload = archive?.autosave?.payload;
            const camp = payload?.campaign;
            const combat = payload?.combat;
            const runtime = combat?.arenaShow;
            const executioner = camp?.arenaCallings?.executioner;
            if (!payload || !camp || !combat || !runtime) return null;
            if (runtime.finished === true) return null;
            if (!executioner || executioner.spectacles !== 1 || executioner.standing !== 12) return null;
            if (executioner.lastSpectacleCycle !== camp.cycle) return null;
            return {
              theater: payload.theater ?? null,
              category: combat.spectatorBout?.category ?? null,
              fighterId: combat.spectatorBout?.fighter?.id ?? null,
              fighterKind: combat.spectatorBout?.fighter?.kind ?? null,
              fighterName: combat.spectatorBout?.fighter?.name ?? null,
              finished: Boolean(runtime.finished),
              cycle: camp.cycle,
              dinarii: camp.dinarii,
              markusBriefing: camp.markusBriefing ?? '',
              executioner: {
                standing: executioner.standing,
                trades: executioner.trades,
                spectacles: executioner.spectacles,
                lastSpectacleCycle: executioner.lastSpectacleCycle,
              },
              callingKeys: Object.keys(camp.arenaCallings || {}),
              slaveIds: (camp.slaves || []).map((s) => s.id),
              inmateIds: (camp.asylumInmates || []).map((p) => p.id),
              prisonerIds: (camp.prisoners || []).map((p) => p.id),
              remainIds: (camp.remains || []).map((r) => r.id),
              units: (Array.isArray(combat.units) ? combat.units : []).map((u) => ({
                id: u.id,
                name: u.name,
                faction: u.faction,
                roleTag: u.roleTag ?? '',
                hp: u.hp,
                maxHp: u.maxHp,
                attack: u.attack,
              })),
            };
          } catch {
            return null;
          }
        },
        7000,
        60,
        'the Executioner spectacle did not autosave the live Supplicium Gallinaceum with Executioner standing 12 (+12 recorded after the launch)',
        [SAVE_STORAGE_KEY]
      );
      assert.equal(showSave.theater, 'combat', 'the autosave should record the combat theater');
      assert.equal(
        showSave.category,
        'poultry_spectacle',
        'the autosave should carry the poultry_spectacle spectator bout'
      );
      assert.equal(
        showSave.fighterId,
        'e2e_calling_prisoner',
        'the strict spectacle launch must use the chosen prisoner, not the default asylum inmate'
      );
      assert.equal(showSave.fighterKind, 'prisoner', 'the chosen prisoner should launch with the prisoner fighter kind');
      assert.equal(showSave.fighterName, 'Drusus (E2E War Captive)', 'the bout fighter should carry the prisoner name');
      assert.equal(showSave.finished, false, 'the paused show should still be live in the autosave');
      assert.equal(showSave.dinarii, seeded.dinarii, 'the spectacle launch must not change the treasury');
      assert.equal(
        showSave.markusBriefing,
        'Executioner stages Supplicium Gallinaceum with Drusus (E2E War Captive); calling standing +12.',
        'the recorded calling briefing should name the chosen prisoner, not the default inmate'
      );
      assert.equal(showSave.executioner.standing, 12, 'the Executioner should record +12 spectacle standing');
      assert.equal(showSave.executioner.trades, 0, 'the Executioner should not gain a phantom trade');
      assert.equal(showSave.executioner.spectacles, 1, 'the Executioner should count one spectacle');
      assert.equal(
        showSave.executioner.lastSpectacleCycle,
        showSave.cycle,
        'the spectacle should be stamped with the current cycle'
      );
      assert.deepEqual(
        showSave.callingKeys,
        ['executioner'],
        'staging the Executioner spectacle must not create another calling record'
      );
      assert.deepEqual(
        showSave.inmateIds,
        ['e2e_calling_inmate'],
        'the unselected default inmate Sextus must remain in the asylum roster'
      );
      assert.deepEqual(
        showSave.prisonerIds,
        ['e2e_calling_prisoner'],
        'the chosen prisoner should remain on the roster (a spectacle does not consume its fighter)'
      );
      assert.deepEqual(showSave.slaveIds, ['e2e_calling_slave'], 'the spectacle must not touch the slave roster');
      assert.deepEqual(showSave.remainIds, ['e2e_calling_remains'], 'the spectacle must not touch the remains');

      // The house fighter unit must be the prisoner, not the default inmate.
      const playerUnits = showSave.units.filter((unit) => unit.faction === 'player');
      assert.equal(playerUnits.length, 1, 'the rooster farce should field exactly one house fighter');
      const houseFighter = playerUnits[0];
      assert.equal(
        houseFighter.id,
        'ally_bout_e2e_calling_prisoner',
        'the house fighter unit should be built from the chosen prisoner'
      );
      assert.equal(houseFighter.name, 'Drusus (E2E War Captive)', 'the house fighter should keep the prisoner name');
      assert.equal(
        houseFighter.roleTag,
        'War Captive',
        'the house fighter role should prove the prisoner branch, not the asylum inmate branch'
      );
      assert.equal(
        showSave.units.some((unit) => unit.id === 'ally_bout_e2e_calling_inmate'),
        false,
        'the default inmate must not be fielded alongside or instead of the chosen prisoner'
      );

      await driver.clearErrorsAndAssertClean('LA-17');
    },
  });

  register({
    id: 'LA-18',
    tier: 1,
    feature: 'LA',
    track: 'living_arena',
    name: 'Wave 16/18: the Doctrinal Office Practica accordion opens the held Eugenicist by default and collapses the four unheld offices (OFFICE REQUIRED + disabled protocols); a Legion practice on the chosen tier-1 slave autosaves −60 DA / −15 energy, tier 2, might +3, resilience +3, health −10, Legion Strain and lastCycle.eugenicist === cycle, locks the three Eugenicist protocols for the cycle, appends the advisory NOTED Chancery audit, and turns that slave into a selectable tier-2 Ludi Monstrorum subject for the Eugenicist and Breeder callings',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await dismissTransientModals(driver);
      await openEightCallingsPanel(driver);

      const seeded = await seedEightCallingsRoster(driver, null, {
        extraSlave: {
          id: 'e2e_office_tier1',
          name: 'Gaius (E2E Tier One)',
          health: 95,
          workRate: 90,
          geneticTier: 1,
        },
        currentOfficeId: 'eugenicist',
      });
      assert.equal(seeded.ok, true, `could not seed the Wave 16 Eugenicist fixture: ${seeded.reason}`);
      assert.equal(seeded.currentOfficeId, 'eugenicist', 'the seeded autosave should hold the Eugenicist office');
      assert.equal(seeded.slaves, 2, 'the seeded autosave should carry two living slaves below Splice Tier 3');
      assert.equal(seeded.cycle, 1, 'the Wave 16 fixture should start in cycle 1');
      assert.equal(seeded.dinarii, 600, 'the Wave 16 fixture should carry the baseline 600 DA');
      assert.equal(seeded.energyStockpile, 60.5, 'the Wave 16 fixture should carry 60.5 energy');
      await loadSeededEightCallings(driver, 'LA-18');
      await driver.waitFor(
        () => Boolean(document.querySelector('[data-testid="office-practices"]')),
        5000,
        30,
        'the office practices panel did not mount below the callings panel'
      );
      // Wave 22: the six crests are loading="lazy"; bring the panel (its header
      // crests and the Chancery audit strip sit at its top) into the viewport
      // before requiring every office image to be decoded.
      await driver.cdp.evaluate(() =>
        document
          .querySelector('[data-testid="office-practices"]')
          ?.scrollIntoView({ block: 'start' })
      );
      await driver.waitFor(
        () => {
          const images = Array.from(
            document.querySelectorAll('[data-testid="office-practices"] img')
          );
          return images.length >= 6 && images.every((img) => img.complete && img.naturalWidth > 0);
        },
        5000,
        40,
        'the Wave 18 office banners and Chancery audit art did not load in the panel'
      );
      const loadedOffice = await driver.cdp.evaluate((key) => {
        const campaign = JSON.parse(localStorage.getItem(key) || '{}')?.autosave?.payload?.campaign;
        return {
          office: campaign?.currentOfficeId ?? null,
          unlocked: campaign?.unlockedOfficeIds ?? [],
        };
      }, SAVE_STORAGE_KEY);
      assert.equal(
        loadedOffice.office,
        'eugenicist',
        'loading the seeded save must keep the Eugenicist office active (save normalization must not demote it)'
      );
      assert.equal(
        loadedOffice.unlocked.includes('eugenicist'),
        true,
        'the seeded unlock closure should still contain the Eugenicist'
      );

      await assertOfficePanelBelowCallings(driver, 'LA-18');
      const before = await readOfficePractices(driver);
      assert.ok(before, 'the office practices panel should render in the Arena tab');
      assert.equal(before.title, 'Doctrinal Office Practica', 'the panel title should read Doctrinal Office Practica');
      assert.equal(before.legendVisible, true, 'the psychological-state legend should be visible');
      for (const phrase of OFFICE_LEGEND_PHRASES) {
        assert.ok(
          (before.legend || '').includes(phrase),
          `the psychological-state legend should contain "${phrase}" (got "${before.legend}")`
        );
      }
      assert.deepEqual(
        before.cards.map((card) => card.id),
        OFFICE_PRACTICE_ORDER,
        'the five office cards should render in engine order: eugenicist, chemist, psychiatrist, executioner, libitinarius'
      );
      assert.deepEqual(
        before.cards.map((card) => card.used),
        [false, false, false, false, false],
        'no office should be locked before any practice'
      );
      assert.deepEqual(
        before.cards.map((card) => card.officeHeld),
        [true, false, false, false, false],
        'with currentOfficeId eugenicist only the Eugenicist card should be office-held'
      );

      // --- Wave 18: held office open by default, the other four collapsed ---
      for (const id of OFFICE_PRACTICE_ORDER) {
        const card = officeCard(before, id);
        const shouldBeOpen = id === 'eugenicist';
        assert.equal(
          card.toggle.id,
          `office-practice-toggle-${id}`,
          `${id} should carry its accordion toggle id`
        );
        assert.equal(
          card.toggle.expanded,
          shouldBeOpen ? 'true' : 'false',
          `${id} aria-expanded should be ${shouldBeOpen} by default`
        );
        assert.equal(
          card.toggle.controls,
          `office-practice-body-${id}`,
          `${id} toggle should control the office body`
        );
        assert.equal(card.body.id, `office-practice-body-${id}`, `${id} body id should match aria-controls`);
        assert.equal(card.body.hidden, !shouldBeOpen, `${id} body hidden should be ${!shouldBeOpen} by default`);
        assert.equal(card.body.visible, shouldBeOpen, `${id} body visibility should be ${shouldBeOpen} by default`);
      }

      // --- Wave 18: Chancery Audit strip + per-office banner art ---
      assert.equal(before.auditStrip.exists, true, 'the Chancery Audit strip should render');
      assert.equal(
        before.auditStrip.inPower,
        'false',
        'the baseline fixture (no Markus takeover) should expose data-markus-in-power="false"'
      );
      assert.ok(
        before.auditStrip.text.includes('Chancery Audit · Markus Vellus'),
        'the audit strip should name Markus Vellus'
      );
      assert.ok(
        before.auditStrip.text.includes('bind only once Markus Vellus has taken the Shadow Chancellor'),
        'the advisory strip should explain that the verdicts bind only once Markus takes the seat'
      );
      assert.match(
        before.auditStrip.img?.src || '',
        /office_chancery_markus_vellus_audit\.jpg$/,
        'the audit strip should use the new Markus Vellus audit art'
      );
      assert.equal(before.auditStrip.img?.complete, true, 'the audit strip art should finish loading');
      assert.ok(
        (before.auditStrip.img?.naturalWidth || 0) > 0,
        'the audit strip art should decode to a real image'
      );
      for (const [id, file] of Object.entries(OFFICE_BANNER_ART)) {
        const card = officeCard(before, id);
        assert.match(
          card.banner?.src || '',
          new RegExp(`${file.replace('.', '\\.')}$`),
          `${id} body banner should use ${file}`
        );
        assert.equal(card.banner?.complete, true, `${id} body banner should finish loading`);
        assert.ok(
          (card.banner?.naturalWidth || 0) > 0,
          `${id} body banner should decode to a real image`
        );
      }
      const eugStamps = officeCard(before, 'eugenicist').audit;
      assert.deepEqual(
        Object.fromEntries(eugStamps.map((chip) => [chip.id, [chip.verdict, chip.text]])),
        {
          'office-practice-audit-eugenicist-legion': ['noted', 'NOTED'],
          'office-practice-audit-eugenicist-venator': ['flagged', 'FLAGGED'],
          'office-practice-audit-eugenicist-oracle': ['sealed', 'SEALED'],
        },
        'the Eugenicist protocols should carry their Wave 18 Chancery verdict chips'
      );

      // --- Gate: the held Eugenicist is READY; the other four require office
      const eug = officeCard(before, 'eugenicist');
      assert.ok(eug, 'the eugenicist office card should exist');
      assert.ok(!eug.text.includes('OFFICE REQUIRED'), 'the held Eugenicist card must not show OFFICE REQUIRED');
      assert.ok(eug.text.includes('READY'), 'the held Eugenicist card should show its READY badge');
      assert.equal(eug.select?.aria, 'Eugenicist practice subject', 'the Eugenicist selector should carry its aria-label');
      assert.deepEqual(
        eug.select.options,
        [
          { value: 'e2e_calling_slave', text: 'Calla (E2E Spliced Slave) — Splice tier 2 · health 85' },
          { value: 'e2e_office_tier1', text: 'Gaius (E2E Tier One) — Splice tier 1 · health 95' },
        ],
        'the Eugenicist selector should list both eligible slaves with splice tier and health detail'
      );
      assert.equal(eug.select.value, 'e2e_calling_slave', 'the selector should default to the first eligible slave');
      assert.deepEqual(
        eug.buttons.map((button) => button.protocol),
        ['legion', 'venator', 'oracle'],
        'the Eugenicist card should expose its three protocols'
      );
      for (const button of eug.buttons) {
        assert.equal(
          button.disabled,
          false,
          `the held Eugenicist ${button.protocol} protocol should be enabled (costs met, subjects available)`
        );
        assert.ok(button.text.includes('60 DA · 15 energy'), `${button.protocol} should show the 60 DA + 15 energy cost`);
        assert.ok(
          !button.title.startsWith('Requires the office of'),
          `${button.protocol} should not carry the office gate reason when the office is held`
        );
      }
      assert.ok(
        officeButton(eug, 'office-practice-eugenicist-legion').text.includes(
          'Might +3, resilience +3, health −10; splice tier +1; becomes a Legion Strain experimental creature.'
        ),
        'the Legion protocol button should show its full outcome text'
      );
      for (const id of ['chemist', 'psychiatrist', 'executioner', 'libitinarius']) {
        const card = officeCard(before, id);
        assert.ok(card, `the ${id} office card should exist`);
        const reason = `Requires the office of ${OFFICE_PRACTICE_NAMES[id]} (or the Imperium).`;
        assert.ok(card.text.includes('OFFICE REQUIRED'), `${id} should show OFFICE REQUIRED without its office`);
        assert.equal(card.buttons.length, 3, `${id} should still expose its three protocols`);
        for (const button of card.buttons) {
          assert.equal(button.disabled, true, `${id} ${button.protocol} should be disabled without its office`);
          assert.ok(
            button.title.startsWith(reason),
            `${id} ${button.protocol} tooltip should start with the office gate reason (got "${button.title.slice(0, 70)}")`
          );
        }
      }

      // --- Subject selectors render only for offices with >1 eligible subject
      assert.deepEqual(
        Object.fromEntries(before.cards.map((card) => [card.id, Boolean(card.select)])),
        {
          eugenicist: true,
          chemist: true,
          psychiatrist: false,
          executioner: false,
          libitinarius: false,
        },
        'a practice subject selector should render only where the office has more than one eligible subject (two slaves for Eugenicist/Chemist; one inmate, one prisoner, one remains otherwise)'
      );
      // Wave 26: Chemist slave subjects append the live dose counter via DOM.
      assert.deepEqual(
        officeCard(before, 'chemist').select.options,
        [
          {
            value: 'e2e_calling_slave',
            text: 'Calla (E2E Spliced Slave) — Health 85 · Steady — no arena effect · Dose 0/2',
          },
          {
            value: 'e2e_office_tier1',
            text: 'Gaius (E2E Tier One) — Health 95 · Steady — no arena effect · Dose 0/2',
          },
          {
            value: 'e2e_calling_prisoner',
            text: 'Drusus (E2E War Captive) — War captive · Steady — no arena effect',
          },
        ],
        'Wave 26: the Chemist selector should list each slave with health, psych state and a Dose N/2 suffix (prisoners stay dose-free)'
      );

      // --- Callings preview before the splice: one tier-2 slave (Calla), no selector
      const eugCallingBefore = await readOfficeCalling(driver, 'eugenicist');
      assert.ok(eugCallingBefore, 'the Eugenicist calling card should exist');
      assert.equal(eugCallingBefore.select, null, 'one tier-2+ slave means the Ludi Monstrorum selector should not render yet');
      assert.equal(eugCallingBefore.button.disabled, false, 'the Ludi Monstrorum should already be stageable with Calla');
      assert.equal(
        eugCallingBefore.detail,
        "Present Calla (E2E Spliced Slave) in the Ludi Monstrorum as the Eugenicist's perfected specimen.",
        'the Eugenicist spectacle preview should name the only eligible tier-2+ slave'
      );
      assert.ok(
        eugCallingBefore.button.title.startsWith(
          `${eugCallingBefore.detail} Purse 180 DA. Lethal card. `
        ),
        'the Eugenicist spectacle title should quote its preview, 180 DA purse and tier-0 boon'
      );
      const breederCallingBefore = await readOfficeCalling(driver, 'breeder');
      assert.ok(breederCallingBefore, 'the Breeder calling card should exist');
      assert.equal(breederCallingBefore.select, null, 'the Breeder Ludi Monstrorum selector should not render with one tier-2+ slave');
      assert.equal(breederCallingBefore.button.disabled, false, 'the Breeder Ludi Monstrorum should be stageable with Calla');
      assert.equal(
        breederCallingBefore.detail,
        'Present Calla (E2E Spliced Slave) in the Ludi Monstrorum against the chimeric horror.',
        'the Breeder spectacle preview should name the only eligible tier-2+ slave'
      );

      // --- Choose the tier-1 Gaius (not the default tier-2 Calla), then splice
      await setSelectById(
        driver,
        'office-practice-subject-eugenicist',
        'e2e_office_tier1',
        'LA-18 Eugenicist practice subject'
      );
      const chosen = await readOfficePractices(driver);
      assert.equal(
        officeCard(chosen, 'eugenicist').select.value,
        'e2e_office_tier1',
        'the Eugenicist card should keep the chosen tier-1 Gaius after its re-render'
      );
      await eightCallingsClick(
        driver,
        '[data-testid="office-practice-eugenicist-legion"]',
        'Eugenicist Legion protocol'
      );

      // --- Autosave: exact costs, stat/health/tier/strain deltas, cycle lock
      const saved = await driver.waitFor(
        (key, targetId) => {
          try {
            const archive = JSON.parse(localStorage.getItem(key) || '{}');
            const payload = archive?.autosave?.payload;
            const camp = payload?.campaign;
            if (!camp) return null;
            if (camp.officePractices?.lastCycle?.eugenicist !== camp.cycle) return null;
            const target = (camp.slaves || []).find((slave) => slave.id === targetId);
            if (!target || target.experimentalStrain !== 'Legion Strain') return null;
            const other = (camp.slaves || []).find((slave) => slave.id !== targetId) || null;
            return {
              theater: payload.theater ?? null,
              cycle: camp.cycle,
              dinarii: camp.dinarii,
              energy: camp.energyStockpile,
              lastCycle: camp.officePractices?.lastCycle ?? null,
              callingKeys: Object.keys(camp.arenaCallings || {}),
              target: {
                id: target.id,
                geneticTier: target.geneticTier,
                health: target.health,
                experimentalStrain: target.experimentalStrain ?? null,
                stats: target.stats ?? null,
              },
              other: other
                ? {
                    id: other.id,
                    geneticTier: other.geneticTier,
                    health: other.health,
                    experimentalStrain: other.experimentalStrain ?? null,
                    stats: other.stats ?? null,
                  }
                : null,
              slaveIds: (camp.slaves || []).map((slave) => slave.id),
              inmateIds: (camp.asylumInmates || []).map((inmate) => inmate.id),
              prisonerIds: (camp.prisoners || []).map((prisoner) => prisoner.id),
              remainIds: (camp.remains || []).map((remain) => remain.id),
              currentOfficeId: camp.currentOfficeId,
              markusBriefing: camp.markusBriefing ?? '',
              markusDispleasure: camp.markusDispleasure ?? 0,
            };
          } catch {
            return null;
          }
        },
        6000,
        50,
        'the Eugenicist Legion practice did not autosave the tier-2 Legion Strain slave with lastCycle.eugenicist set',
        [SAVE_STORAGE_KEY, 'e2e_office_tier1']
      );
      assert.equal(saved.theater, 'polity', 'the office practice should stay in the polity theater');
      assert.equal(saved.cycle, seeded.cycle, 'an office practice must not advance the cycle');
      assert.equal(
        saved.dinarii,
        seeded.dinarii - 60,
        `the Legion practice should charge exactly 60 DA (got ${saved.dinarii}, before ${seeded.dinarii})`
      );
      assert.equal(
        saved.energy,
        seeded.energyStockpile - 15,
        'the Legion practice should burn exactly 15 energy without flooring the fractional stockpile'
      );
      assert.equal(saved.currentOfficeId, 'eugenicist', 'the practice must not change the held office');
      assert.deepEqual(
        saved.lastCycle,
        { eugenicist: saved.cycle },
        'only the Eugenicist should be stamped as practised this cycle'
      );
      assert.deepEqual(saved.callingKeys, [], 'the practice must not create a calling trade/spectacle record');
      assert.deepEqual(saved.slaveIds, ['e2e_calling_slave', 'e2e_office_tier1'], 'the practice must not add or remove slaves');
      assert.deepEqual(saved.inmateIds, ['e2e_calling_inmate'], 'the practice must not touch the asylum roster');
      assert.deepEqual(saved.prisonerIds, ['e2e_calling_prisoner'], 'the practice must not touch the prisoner roster');
      assert.deepEqual(saved.remainIds, ['e2e_calling_remains'], 'the practice must not touch the remains roster');
      assert.deepEqual(
        saved.target,
        {
          id: 'e2e_office_tier1',
          geneticTier: 2,
          health: 85,
          experimentalStrain: 'Legion Strain',
          stats: { might: 11, agility: 5, intellect: 3, charisma: 2, cunning: 4, resilience: 11 },
        },
        'the chosen tier-1 slave should autosave at tier 2, health 95−10=85, might 8+3=11, resilience 8+3=11, all other stats unchanged, and the Legion Strain marker'
      );
      assert.deepEqual(
        saved.other,
        {
          id: 'e2e_calling_slave',
          geneticTier: 2,
          health: 85,
          experimentalStrain: null,
          stats: { might: 6, agility: 6, intellect: 4, charisma: 4, cunning: 5, resilience: 6 },
        },
        'the unchosen Calla must keep her tier, health, stats and lack of a strain marker'
      );
      assert.match(
        saved.markusBriefing,
        /Legion Strain/,
        'the autosave briefing should record the Legion Strain outcome'
      );
      assert.match(
        saved.markusBriefing,
        /Eligible for the Ludi Monstrorum/,
        'the autosave briefing should mark the new tier-2 creature as Ludi Monstrorum eligible'
      );
      assert.equal(
        saved.markusBriefing.endsWith(
          ' Chancery audit — NOTED (advisory): “Bulk is honest, and honesty is expensive. I note the purchase.”'
        ),
        true,
        'the advisory NOTED audit should end the briefing with its remark and no ledger sentence'
      );
      assert.equal(
        saved.markusDispleasure,
        0,
        'an advisory audit (Markus not in power) must not move the markusDispleasure meter'
      );

      // --- UI after: cycle lock on all three Eugenicist protocols
      await driver.waitFor(
        () => {
          const card = document.querySelector(
            '[data-testid="office-practices"] [data-office-practice="eugenicist"]'
          );
          if (!card || card.getAttribute('data-practice-used') !== 'true') return null;
          const buttons = Array.from(card.querySelectorAll('button[data-protocol]'));
          if (buttons.length !== 3 || buttons.some((button) => !button.disabled)) return null;
          return true;
        },
        4000,
        30,
        'the Eugenicist card did not switch to its performed-this-cycle lock state'
      );
      const after = await readOfficePractices(driver);
      const eugAfter = officeCard(after, 'eugenicist');
      assert.equal(eugAfter.used, true, 'the Eugenicist should be marked used this cycle');
      assert.ok(eugAfter.text.includes('PERFORMED THIS CYCLE'), 'the Eugenicist badge should read PERFORMED THIS CYCLE');
      assert.ok(eugAfter.text.includes('Already practised this cycle.'), 'the Eugenicist card should carry the cycle lock reason');
      for (const button of eugAfter.buttons) {
        assert.equal(button.disabled, true, `the Eugenicist ${button.protocol} protocol should be disabled after the practice`);
        assert.ok(
          button.title.startsWith('Already practised this cycle.'),
          `the Eugenicist ${button.protocol} tooltip should explain the cycle lock (got "${button.title.slice(0, 60)}")`
        );
      }
      assert.equal(
        eugAfter.select?.value,
        'e2e_office_tier1',
        'the Eugenicist selector should keep the chosen Gaius after the practice re-render'
      );
      assert.deepEqual(
        eugAfter.select.options,
        [
          { value: 'e2e_calling_slave', text: 'Calla (E2E Spliced Slave) — Splice tier 2 · health 85' },
          { value: 'e2e_office_tier1', text: 'Gaius (E2E Tier One) — Splice tier 2 · health 85' },
        ],
        'the refreshed subject list should show Gaius at Splice tier 2 / health 85 and still offer the now-tier-2 Calla'
      );
      for (const id of ['chemist', 'psychiatrist', 'executioner', 'libitinarius']) {
        const card = officeCard(after, id);
        assert.equal(card.officeHeld, false, `${id} should remain unheld after the Eugenicist practice`);
        assert.equal(card.used, false, `${id} must not be marked used by the Eugenicist practice`);
        assert.ok(card.text.includes('OFFICE REQUIRED'), `${id} should still show OFFICE REQUIRED`);
        assert.ok(
          card.buttons.every((button) => button.disabled && button.title.startsWith('Requires the office of')),
          `${id} protocols should stay disabled with the office gate reason`
        );
      }

      // --- The spliced slave is now a selectable tier-2 Ludi Monstrorum subject
      await driver.waitFor(
        () => {
          const select = document.querySelector(
            'article[data-calling="eugenicist"] [data-testid="arena-calling-spectacle-subject-eugenicist"]'
          );
          return Boolean(select) && select.options.length === 2;
        },
        4000,
        30,
        'the Eugenicist calling card did not grow a two-option Ludi Monstrorum selector after the splice'
      );
      const eugCallingAfter = await readOfficeCalling(driver, 'eugenicist');
      assert.ok(eugCallingAfter.select, 'the Ludi Monstrorum subject selector should appear for the Eugenicist with two tier-2+ slaves');
      assert.deepEqual(
        eugCallingAfter.select.options,
        [
          { value: 'e2e_calling_slave', text: 'Calla (E2E Spliced Slave) — genetic tier 2 · health 85' },
          { value: 'e2e_office_tier1', text: 'Gaius (E2E Tier One) — genetic tier 2 · health 85' },
        ],
        'the new experimental Gaius should be listed as a selectable tier-2 Ludi Monstrorum subject'
      );
      assert.equal(eugCallingAfter.button.disabled, false, 'the Eugenicist Ludi Monstrorum should remain stageable');
      const breederCallingAfter = await readOfficeCalling(driver, 'breeder');
      assert.ok(breederCallingAfter.select, 'the Breeder Ludi Monstrorum selector should also list both tier-2+ slaves');
      assert.ok(
        breederCallingAfter.select.options.some(
          (option) => option.value === 'e2e_office_tier1' && /genetic tier 2/.test(option.text)
        ),
        'the Breeder Ludi Monstrorum selector should include the new experimental Gaius at genetic tier 2'
      );
      await setSelectById(
        driver,
        'arena-calling-spectacle-subject-eugenicist',
        'e2e_office_tier1',
        'LA-18 Eugenicist spectacle subject'
      );
      const eugCallingChosen = await driver.waitFor(
        () => {
          const card = document.querySelector('article[data-calling="eugenicist"]');
          const button = card?.querySelector('[data-testid="arena-calling-spectacle-eugenicist"]');
          const title = button?.getAttribute('title') || '';
          if (!title.startsWith('Present Gaius (E2E Tier One) in the Ludi Monstrorum')) return null;
          const block = button.parentElement;
          return {
            detail: (block?.querySelector('p')?.textContent || '').replace(/\s+/g, ' ').trim(),
            title,
            disabled: Boolean(button.disabled),
          };
        },
        4000,
        30,
        'choosing the new experimental slave did not re-preview the Ludi Monstrorum for Gaius'
      );
      assert.equal(
        eugCallingChosen.detail,
        "Present Gaius (E2E Tier One) in the Ludi Monstrorum as the Eugenicist's perfected specimen.",
        'the refreshed Ludi Monstrorum preview should name the new experimental slave'
      );
      assert.equal(eugCallingChosen.disabled, false, 'the Ludi Monstrorum should be stageable with the new experimental slave');
      assert.ok(
        eugCallingChosen.title.startsWith(`${eugCallingChosen.detail} Purse 180 DA. Lethal card. `),
        'the refreshed Ludi Monstrorum title should quote the 180 DA purse for the new experimental slave'
      );

      await driver.clearErrorsAndAssertClean('LA-18');
    },
  });

  register({
    id: 'LA-19',
    tier: 1,
    feature: 'LA',
    track: 'living_arena',
    name: 'Wave 16/18: Psychiatrist Conditioning on the chosen of two inmates autosaves −10 DA, psyche 42→37, unchanged criminal record, feral state, an advisory FLAGGED Chancery audit that leaves markusDispleasure at 20 and lastCycle.psychiatrist === cycle; the Psychiatrist calling stages the Ludi Asyli with that inmate and autosaves ally_bout_<inmate> at attack 11 (base 9 + max(2, round(15%))), maxHp/hp 31 (34 − round(10%)) while enemies stay 30/30/44 HP and attack 13, spectatorBout.fighter.id === inmate, and Psychiatrist standing 12 / 1 spectacle',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await dismissTransientModals(driver);
      await openEightCallingsPanel(driver);

      const seeded = await seedEightCallingsRoster(driver, null, {
        extraInmate: {
          id: 'e2e_office_inmate_two',
          name: 'Marcus (E2E Second Inmate)',
          psyche: 42,
          criminalRecord: 9,
        },
        currentOfficeId: 'psychiatrist',
        markusDispleasure: 20,
      });
      assert.equal(seeded.ok, true, `could not seed the Wave 16 Psychiatrist fixture: ${seeded.reason}`);
      assert.equal(seeded.currentOfficeId, 'psychiatrist', 'the seeded autosave should hold the Psychiatrist office');
      assert.equal(seeded.inmates, 2, 'the seeded autosave should carry two asylum inmates for the selector');
      assert.equal(seeded.cycle, 1, 'the Wave 16 fixture should start in cycle 1');
      assert.equal(seeded.dinarii, 600, 'the Wave 16 fixture should carry the baseline 600 DA');
      assert.equal(seeded.energyStockpile, 60.5, 'the Wave 16 fixture should carry 60.5 energy');
      await loadSeededEightCallings(driver, 'LA-19');
      await driver.waitFor(
        () => Boolean(document.querySelector('[data-testid="office-practices"]')),
        5000,
        30,
        'the office practices panel did not mount below the callings panel'
      );
      const loadedOffice = await driver.cdp.evaluate((key) => {
        const campaign = JSON.parse(localStorage.getItem(key) || '{}')?.autosave?.payload?.campaign;
        return {
          office: campaign?.currentOfficeId ?? null,
          ethicalScore: campaign?.ethicalScore ?? null,
          inmates: (campaign?.asylumInmates || []).map((inmate) => ({
            id: inmate.id,
            psyche: inmate.psyche,
            criminalRecord: inmate.criminalRecord,
            psychState: inmate.psychState ?? null,
          })),
        };
      }, SAVE_STORAGE_KEY);
      assert.equal(
        loadedOffice.office,
        'psychiatrist',
        'loading the seeded save must keep the Psychiatrist office active (save normalization must not demote it)'
      );
      assert.equal(
        typeof loadedOffice.ethicalScore,
        'number',
        'the loaded fixture should expose a numeric ethicalScore for the Conditioning −2 assertion'
      );
      assert.deepEqual(
        loadedOffice.inmates,
        [
          { id: 'e2e_calling_inmate', psyche: 22, criminalRecord: 18, psychState: null },
          { id: 'e2e_office_inmate_two', psyche: 42, criminalRecord: 9, psychState: null },
        ],
        'the loaded fixture should preserve both inmates and their pre-practice psyches/records with no psych state'
      );

      await assertOfficePanelBelowCallings(driver, 'LA-19');
      const before = await readOfficePractices(driver);
      assert.ok(before, 'the office practices panel should render in the Arena tab');
      assert.equal(before.title, 'Doctrinal Office Practica', 'the panel title should read Doctrinal Office Practica');
      assert.equal(before.legendVisible, true, 'the psychological-state legend should be visible');
      for (const phrase of OFFICE_LEGEND_PHRASES) {
        assert.ok(
          (before.legend || '').includes(phrase),
          `the psychological-state legend should contain "${phrase}" (got "${before.legend}")`
        );
      }
      assert.deepEqual(before.cards.map((card) => card.id), OFFICE_PRACTICE_ORDER, 'the five card order');
      assert.deepEqual(
        before.cards.map((card) => card.officeHeld),
        [false, false, true, false, false],
        'with currentOfficeId psychiatrist only the Psychiatrist card should be office-held'
      );
      for (const id of OFFICE_PRACTICE_ORDER) {
        const card = officeCard(before, id);
        const shouldBeOpen = id === 'psychiatrist';
        assert.equal(
          card.toggle.expanded,
          shouldBeOpen ? 'true' : 'false',
          `${id} accordion aria-expanded should be ${shouldBeOpen} when the Psychiatrist is held`
        );
        assert.equal(card.body.hidden, !shouldBeOpen, `${id} body hidden should be ${!shouldBeOpen}`);
        assert.equal(card.body.visible, shouldBeOpen, `${id} body visibility should be ${shouldBeOpen}`);
      }
      assert.equal(
        before.auditStrip.inPower,
        'false',
        'the Psychiatrist fixture has no Markus takeover, so the audit strip is advisory'
      );

      const psych = officeCard(before, 'psychiatrist');
      assert.ok(psych, 'the psychiatrist office card should exist');
      assert.ok(!psych.text.includes('OFFICE REQUIRED'), 'the held Psychiatrist card must not show OFFICE REQUIRED');
      assert.ok(psych.text.includes('READY'), 'the held Psychiatrist card should show its READY badge');
      assert.equal(psych.select?.aria, 'Psychiatrist practice subject', 'the Psychiatrist selector should carry its aria-label');
      assert.deepEqual(
        psych.select.options,
        [
          {
            value: 'e2e_calling_inmate',
            text: 'Sextus (E2E Inmate) — Psyche 22 · Steady — no arena effect',
          },
          {
            value: 'e2e_office_inmate_two',
            text: 'Marcus (E2E Second Inmate) — Psyche 42 · Steady — no arena effect',
          },
        ],
        'the Psychiatrist selector should list both non-enslaved inmates with psyche and psych-state detail'
      );
      assert.equal(psych.select.value, 'e2e_calling_inmate', 'the selector should default to the first asylum inmate');
      assert.deepEqual(
        psych.buttons.map((button) => button.protocol),
        ['catharsis', 'aversion', 'conditioning'],
        'the Psychiatrist card should expose its three protocols'
      );
      const psychCosts = { catharsis: '15 DA', aversion: '5 DA', conditioning: '10 DA' };
      for (const button of psych.buttons) {
        assert.equal(button.disabled, false, `the held Psychiatrist ${button.protocol} protocol should be enabled`);
        assert.ok(
          button.text.includes(psychCosts[button.protocol]),
          `${button.protocol} should show its ${psychCosts[button.protocol]} cost (got "${button.text}")`
        );
        assert.ok(
          !button.title.startsWith('Requires the office of'),
          `${button.protocol} should not carry the office gate reason when the office is held`
        );
      }
      assert.equal(
        officeButton(psych, 'office-practice-psychiatrist-aversion').title,
        'Psyche −15, ethical score −3; psych state becomes devout. — Chancery SEALED: The ledger eases.',
        'the Aversion button title should state its Wave 18 devout outcome and SEALED audit'
      );
      assert.equal(
        officeButton(psych, 'office-practice-psychiatrist-conditioning').title,
        'Psyche −5, ethical score −2; psych state becomes feral. — Chancery FLAGGED: The ledger is marked against you.',
        'the Conditioning button title should state its feral outcome and FLAGGED audit'
      );
      for (const id of ['eugenicist', 'chemist', 'executioner', 'libitinarius']) {
        const card = officeCard(before, id);
        const reason = `Requires the office of ${OFFICE_PRACTICE_NAMES[id]} (or the Imperium).`;
        assert.ok(card.text.includes('OFFICE REQUIRED'), `${id} should show OFFICE REQUIRED without its office`);
        for (const button of card.buttons) {
          assert.equal(button.disabled, true, `${id} ${button.protocol} should be disabled without its office`);
          assert.ok(button.title.startsWith(reason), `${id} ${button.protocol} tooltip should start with the office gate reason`);
        }
      }
      assert.deepEqual(
        Object.fromEntries(before.cards.map((card) => [card.id, Boolean(card.select)])),
        {
          eugenicist: false,
          chemist: true,
          psychiatrist: true,
          executioner: false,
          libitinarius: false,
        },
        'the practice subject selector should render only for offices with multiple eligible subjects (Chemist: one slave + one war captive; Psychiatrist: two inmates)'
      );

      // --- Callings preview before the practice: two inmates, selector present
      const psychCallingBefore = await readOfficeCalling(driver, 'psychiatrist');
      assert.ok(psychCallingBefore, 'the Psychiatrist calling card should exist');
      assert.ok(psychCallingBefore.select, 'with two inmates the Psychiatrist calling should offer its spectacle subject selector');
      assert.equal(
        psychCallingBefore.select.aria,
        'Psychiatrist spectacle subject',
        'the Psychiatrist spectacle selector should carry its aria-label'
      );
      assert.deepEqual(
        psychCallingBefore.select.options,
        [
          { value: 'e2e_calling_inmate', text: 'Sextus (E2E Inmate) — psyche 22 · Steady — no arena effect' },
          { value: 'e2e_office_inmate_two', text: 'Marcus (E2E Second Inmate) — psyche 42 · Steady — no arena effect' },
        ],
        'the Psychiatrist spectacle selector should list both inmates with their psyche and psych state before treatment'
      );
      assert.equal(psychCallingBefore.select.value, 'e2e_calling_inmate', 'the spectacle selector should default to the first inmate');
      assert.equal(psychCallingBefore.button.disabled, false, 'the Psychiatrist Ludi Asyli should be stageable');

      // --- Choose Marcus (not the default Sextus) and run Conditioning
      await setSelectById(
        driver,
        'office-practice-subject-psychiatrist',
        'e2e_office_inmate_two',
        'LA-19 Psychiatrist practice subject'
      );
      const chosen = await readOfficePractices(driver);
      assert.equal(
        officeCard(chosen, 'psychiatrist').select.value,
        'e2e_office_inmate_two',
        'the Psychiatrist card should keep the chosen Marcus after its re-render'
      );
      await eightCallingsClick(
        driver,
        '[data-testid="office-practice-psychiatrist-conditioning"]',
        'Psychiatrist Conditioning protocol'
      );

      // --- Autosave: −10 DA, psyche 42−5=37, criminal record unchanged, feral, lock
      const saved = await driver.waitFor(
        (key, inmateId) => {
          try {
            const archive = JSON.parse(localStorage.getItem(key) || '{}');
            const payload = archive?.autosave?.payload;
            const camp = payload?.campaign;
            if (!camp) return null;
            if (camp.officePractices?.lastCycle?.psychiatrist !== camp.cycle) return null;
            const target = (camp.asylumInmates || []).find((inmate) => inmate.id === inmateId);
            if (!target || target.psychState !== 'feral') return null;
            return {
              theater: payload.theater ?? null,
              cycle: camp.cycle,
              dinarii: camp.dinarii,
              energy: camp.energyStockpile,
              lastCycle: camp.officePractices?.lastCycle ?? null,
              callingKeys: Object.keys(camp.arenaCallings || {}),
              target: {
                id: target.id,
                name: target.name,
                psyche: target.psyche,
                criminalRecord: target.criminalRecord,
                psychState: target.psychState,
              },
              ethicalScore: camp.ethicalScore ?? null,
              others: (camp.asylumInmates || [])
                .filter((inmate) => inmate.id !== inmateId)
                .map((inmate) => ({
                  id: inmate.id,
                  psyche: inmate.psyche,
                  criminalRecord: inmate.criminalRecord,
                  psychState: inmate.psychState ?? null,
                })),
              inmateIds: (camp.asylumInmates || []).map((inmate) => inmate.id),
              slaveIds: (camp.slaves || []).map((slave) => slave.id),
              markusBriefing: camp.markusBriefing ?? '',
              markusDispleasure: camp.markusDispleasure ?? 0,
            };
          } catch {
            return null;
          }
        },
        6000,
        50,
        'the Psychiatrist Conditioning practice did not autosave the feral inmate with lastCycle.psychiatrist set',
        [SAVE_STORAGE_KEY, 'e2e_office_inmate_two']
      );
      assert.equal(saved.theater, 'polity', 'the office practice should stay in the polity theater');
      assert.equal(saved.cycle, seeded.cycle, 'an office practice must not advance the cycle');
      assert.equal(
        saved.dinarii,
        seeded.dinarii - 10,
        `Conditioning should charge exactly 10 DA (got ${saved.dinarii}, before ${seeded.dinarii})`
      );
      assert.equal(saved.energy, seeded.energyStockpile, 'the Psychiatrist practice must not touch energy');
      assert.deepEqual(
        saved.lastCycle,
        { psychiatrist: saved.cycle },
        'only the Psychiatrist should be stamped as practised this cycle'
      );
      assert.deepEqual(saved.callingKeys, [], 'the practice must not create a calling trade/spectacle record');
      assert.deepEqual(
        saved.target,
        {
          id: 'e2e_office_inmate_two',
          name: 'Marcus (E2E Second Inmate)',
          psyche: 37,
          criminalRecord: 9,
          psychState: 'feral',
        },
        'the chosen inmate should autosave with psyche 42−5=37, criminalRecord unchanged at 9, and psychState feral'
      );
      assert.equal(
        saved.ethicalScore,
        loadedOffice.ethicalScore - 2,
        'Conditioning should apply its Wave 18 ethical score −2 delta'
      );
      assert.deepEqual(
        saved.others,
        [{ id: 'e2e_calling_inmate', psyche: 22, criminalRecord: 18, psychState: null }],
        'the unchosen Sextus must stay at psyche 22 / record 18 with no psych state'
      );
      assert.deepEqual(saved.slaveIds, ['e2e_calling_slave'], 'the Psychiatrist practice must not touch the slave roster');
      assert.match(
        saved.markusBriefing,
        /Conditioning/,
        'the autosave briefing should record the Conditioning outcome'
      );
      assert.match(saved.markusBriefing, /psyche 37\/100/, 'the briefing should record the new 37/100 psyche');
      assert.match(
        saved.markusBriefing,
        /Feral — \+15% attack \(min \+2\), −10% max HP/,
        'the briefing should record the Wave 18 feral psych state'
      );
      assert.equal(
        saved.markusBriefing.endsWith(
          ' Chancery audit — FLAGGED (advisory): “You spend a patient to make a brute. The Chancery dislikes waste.”'
        ),
        true,
        'the advisory FLAGGED audit should end the briefing with its remark and no ledger sentence'
      );
      assert.equal(
        saved.markusDispleasure,
        20,
        'an advisory audit must leave the pre-seeded markusDispleasure of 20 untouched'
      );

      // --- UI after: cycle lock and the refreshed feral subject detail
      await driver.waitFor(
        () => {
          const card = document.querySelector(
            '[data-testid="office-practices"] [data-office-practice="psychiatrist"]'
          );
          if (!card || card.getAttribute('data-practice-used') !== 'true') return null;
          const buttons = Array.from(card.querySelectorAll('button[data-protocol]'));
          if (buttons.length !== 3 || buttons.some((button) => !button.disabled)) return null;
          return true;
        },
        4000,
        30,
        'the Psychiatrist card did not switch to its performed-this-cycle lock state'
      );
      const after = await readOfficePractices(driver);
      const psychAfter = officeCard(after, 'psychiatrist');
      assert.equal(psychAfter.used, true, 'the Psychiatrist should be marked used this cycle');
      assert.ok(psychAfter.text.includes('PERFORMED THIS CYCLE'), 'the Psychiatrist badge should read PERFORMED THIS CYCLE');
      assert.ok(psychAfter.text.includes('Already practised this cycle.'), 'the Psychiatrist card should carry the cycle lock reason');
      for (const button of psychAfter.buttons) {
        assert.equal(button.disabled, true, `the Psychiatrist ${button.protocol} protocol should be disabled after the practice`);
        assert.ok(
          button.title.startsWith('Already practised this cycle.'),
          `the Psychiatrist ${button.protocol} tooltip should explain the cycle lock (got "${button.title.slice(0, 60)}")`
        );
      }
      assert.equal(psychAfter.select?.value, 'e2e_office_inmate_two', 'the Psychiatrist selector should keep the chosen Marcus');
      assert.deepEqual(
        psychAfter.select.options,
        [
          {
            value: 'e2e_calling_inmate',
            text: 'Sextus (E2E Inmate) — Psyche 22 · Steady — no arena effect',
          },
          {
            value: 'e2e_office_inmate_two',
            text: 'Marcus (E2E Second Inmate) — Psyche 37 · Feral — +15% attack (min +2), −10% max HP',
          },
        ],
        'the refreshed Psychiatrist subject list should show Marcus at Psyche 37 with the Wave 18 feral state'
      );
      for (const id of ['eugenicist', 'chemist', 'executioner', 'libitinarius']) {
        const card = officeCard(after, id);
        assert.equal(card.officeHeld, false, `${id} should remain unheld after the Psychiatrist practice`);
        assert.equal(card.used, false, `${id} must not be marked used by the Psychiatrist practice`);
      }

      // --- Stage the Ludi Asyli with the treated inmate via the calling card
      const psychCallingAfter = await readOfficeCalling(driver, 'psychiatrist');
      assert.ok(psychCallingAfter.select, 'the Psychiatrist calling should still list both inmates after treatment');
      assert.deepEqual(
        psychCallingAfter.select.options,
        [
          { value: 'e2e_calling_inmate', text: 'Sextus (E2E Inmate) — psyche 22 · Steady — no arena effect' },
          {
            value: 'e2e_office_inmate_two',
            text: 'Marcus (E2E Second Inmate) — psyche 37 · Feral — +15% attack (min +2), −10% max HP',
          },
        ],
        'the Psychiatrist spectacle selector should reflect Marcus at psyche 37 with his feral psych state'
      );
      await setSelectById(
        driver,
        'arena-calling-spectacle-subject-psychiatrist',
        'e2e_office_inmate_two',
        'LA-19 Psychiatrist spectacle subject'
      );
      const chosenCalling = await driver.waitFor(
        () => {
          const card = document.querySelector('article[data-calling="psychiatrist"]');
          const button = card?.querySelector('[data-testid="arena-calling-spectacle-psychiatrist"]');
          const select = card?.querySelector(
            '[data-testid="arena-calling-spectacle-subject-psychiatrist"]'
          );
          const title = button?.getAttribute('title') || '';
          if (!select || select.value !== 'e2e_office_inmate_two') return null;
          if (!title.startsWith('Lead Marcus (E2E Second Inmate) out for the Ludi Asyli.')) return null;
          const block = button.parentElement;
          return {
            detail: (block?.querySelector('p')?.textContent || '').replace(/\s+/g, ' ').trim(),
            title,
            disabled: Boolean(button.disabled),
            text: (button.textContent || '').replace(/\s+/g, ' ').trim(),
          };
        },
        4000,
        30,
        'choosing the treated inmate did not re-preview the Psychiatrist Ludi Asyli'
      );
      assert.equal(chosenCalling.detail, 'Lead Marcus (E2E Second Inmate) out for the Ludi Asyli.');
      assert.equal(chosenCalling.text, 'Stage Spectacle');
      assert.equal(chosenCalling.disabled, false);
      assert.ok(
        chosenCalling.title.startsWith(
          'Lead Marcus (E2E Second Inmate) out for the Ludi Asyli. Purse 110 DA. Lethal card. '
        ),
        'the Psychiatrist spectacle title should name Marcus with the 110 DA purse and tier-0 boon'
      );
      await eightCallingsClick(
        driver,
        '[data-testid="arena-calling-spectacle-psychiatrist"]',
        'Psychiatrist Ludi Asyli'
      );
      await driver.waitFor(
        () =>
          Boolean(document.querySelector('[data-testid="combat-arena-3d"]')) &&
          Boolean(document.querySelector('[data-testid="arena-fight-plan"]')) &&
          Boolean(document.querySelector('[data-testid="arena-live-book"]')) &&
          Boolean(document.querySelector('[data-testid="spectacle-pause"]')),
        8000,
        30,
        'the Psychiatrist spectacle did not launch the real arena show with its Fight Plan and Live Book'
      );
      await eightCallingsClick(driver, '[data-testid="spectacle-pause"]', 'Arena show pause');
      const show = await driver.waitFor(
        () => {
          const root = document.querySelector('[data-testid="combat-arena-3d"]');
          const pause = document.querySelector('[data-testid="spectacle-pause"]');
          if (!root || !root.querySelector('[data-testid="arena-fight-plan"]')) return null;
          if (!root.querySelector('[data-testid="arena-live-book"]')) return null;
          if (pause?.getAttribute('data-paused') !== 'true') return null;
          const inner = root.innerText || '';
          return {
            arenaShow: root.getAttribute('data-arena-show') || '',
            headings: Array.from(root.querySelectorAll('h2')).map((heading) =>
              (heading.textContent || '').replace(/\s+/g, ' ').trim()
            ),
            bodyHasChosen: inner.includes('Marcus (E2E Second Inmate)'),
            bodyHasDefault: inner.includes('Sextus (E2E Inmate)'),
            paused: pause?.getAttribute('data-paused') || '',
          };
        },
        5000,
        30,
        'the paused Ludi Asyli did not expose its live Fight Plan, Live Book and chosen inmate'
      );
      assert.equal(show.arenaShow, 'live', 'the Psychiatrist spectacle should mount the live auto-resolved arena show');
      assert.ok(
        show.headings.includes('Ludi Asyli — the Asylum Games'),
        `the show bill h2 should be the Ludi Asyli (got "${show.headings.join(' | ')}")`
      );
      assert.equal(show.bodyHasChosen, true, 'the show bill should name the treated inmate Marcus');
      assert.equal(show.bodyHasDefault, false, 'the default inmate Sextus must not be sent on the sand');
      assert.equal(show.paused, 'true', 'the show should be paused while the autosave is inspected');

      // --- Autosave: the feral ally unit, the chosen bout fighter, standing 12
      const showSave = await driver.waitFor(
        (key, expectedId) => {
          try {
            const archive = JSON.parse(localStorage.getItem(key) || '{}');
            const payload = archive?.autosave?.payload;
            const camp = payload?.campaign;
            const combat = payload?.combat;
            const runtime = combat?.arenaShow;
            const record = camp?.arenaCallings?.psychiatrist;
            if (!payload || !camp || !combat || !runtime) return null;
            if (runtime.finished === true) return null;
            if (!record || record.spectacles !== 1 || record.standing !== 12) return null;
            if (record.lastSpectacleCycle !== camp.cycle) return null;
            if (combat.spectatorBout?.fighter?.id !== expectedId) return null;
            const inmate = (camp.asylumInmates || []).find((entry) => entry.id === expectedId) || null;
            return {
              theater: payload.theater ?? null,
              category: combat.spectatorBout?.category ?? null,
              fighter: {
                id: combat.spectatorBout.fighter.id,
                kind: combat.spectatorBout.fighter.kind ?? null,
                name: combat.spectatorBout.fighter.name ?? null,
              },
              finished: Boolean(runtime.finished),
              cycle: camp.cycle,
              dinarii: camp.dinarii,
              energy: camp.energyStockpile,
              record: {
                standing: record.standing,
                trades: record.trades,
                spectacles: record.spectacles,
                lastSpectacleCycle: record.lastSpectacleCycle,
              },
              lastCycle: camp.officePractices?.lastCycle ?? null,
              callingKeys: Object.keys(camp.arenaCallings || {}),
              inmate: inmate
                ? {
                    id: inmate.id,
                    psyche: inmate.psyche,
                    criminalRecord: inmate.criminalRecord,
                    psychState: inmate.psychState ?? null,
                  }
                : null,
              otherInmate: (() => {
                const other = (camp.asylumInmates || []).find((entry) => entry.id !== expectedId);
                return other
                  ? {
                      id: other.id,
                      psyche: other.psyche,
                      criminalRecord: other.criminalRecord,
                      psychState: other.psychState ?? null,
                    }
                  : null;
              })(),
              units: (Array.isArray(combat.units) ? combat.units : []).map((unit) => ({
                id: unit.id,
                name: unit.name,
                faction: unit.faction,
                roleTag: unit.roleTag ?? '',
                hp: unit.hp,
                maxHp: unit.maxHp,
                attack: unit.attack,
                shield: unit.shield,
                armor: unit.armor,
              })),
              markusBriefing: camp.markusBriefing ?? '',
            };
          } catch {
            return null;
          }
        },
        7000,
        60,
        'the Psychiatrist spectacle did not autosave the live Ludi Asyli with the feral inmate unit, the chosen bout fighter and standing 12',
        [SAVE_STORAGE_KEY, 'e2e_office_inmate_two']
      );
      assert.equal(showSave.theater, 'combat', 'the autosave should record the combat theater');
      assert.equal(showSave.category, 'ludi_asyli', 'the autosave should carry the ludi_asyli spectator bout');
      assert.deepEqual(
        showSave.fighter,
        {
          id: 'e2e_office_inmate_two',
          kind: 'asylum',
          name: 'Marcus (E2E Second Inmate)',
        },
        'combat.spectatorBout.fighter should be the treated inmate Marcus, not the default Sextus'
      );
      assert.equal(showSave.finished, false, 'the paused show should still be live in the autosave');
      assert.equal(
        showSave.dinarii,
        seeded.dinarii - 10,
        'staging the calling spectacle must not change the post-practice treasury (580 DA)'
      );
      assert.equal(showSave.energy, seeded.energyStockpile, 'the spectacle must not touch energy');
      assert.equal(showSave.cycle, seeded.cycle, 'staging the spectacle must not advance the cycle');
      assert.deepEqual(
        showSave.record,
        {
          standing: 12,
          trades: 0,
          spectacles: 1,
          lastSpectacleCycle: showSave.cycle,
        },
        'the Psychiatrist calling should record +12 standing, one spectacle, no trade and the current-cycle stamp'
      );
      assert.deepEqual(
        showSave.callingKeys,
        ['psychiatrist'],
        'staging the Psychiatrist spectacle must not create another calling record'
      );
      assert.deepEqual(
        showSave.lastCycle,
        { psychiatrist: showSave.cycle },
        'the office practice cycle lock must survive the calling spectacle into the autosave'
      );
      assert.deepEqual(
        showSave.inmate,
        {
          id: 'e2e_office_inmate_two',
          psyche: 37,
          criminalRecord: 9,
          psychState: 'feral',
        },
        'the autosaved treated inmate should still be feral at psyche 37 with criminalRecord 9'
      );
      assert.deepEqual(
        showSave.otherInmate,
        {
          id: 'e2e_calling_inmate',
          psyche: 22,
          criminalRecord: 18,
          psychState: null,
        },
        'the unselected Sextus must remain untouched in the autosave'
      );
      assert.equal(
        showSave.markusBriefing,
        'Psychiatrist stages Ludi Asyli with Marcus (E2E Second Inmate); calling standing +12.',
        'the recording briefing should name the treated inmate and the +12 calling standing'
      );

      // --- Wave 18 feral: attack 9 + max(2, round(9×0.15)) = 11;
      //     maxHp 34 − max(1, round(34×0.10)) = 31 and hp is clamped to 31.
      const playerUnits = showSave.units.filter((unit) => unit.faction === 'player');
      assert.equal(playerUnits.length, 1, 'the Ludi Asyli should field exactly one house fighter');
      const houseFighter = playerUnits[0];
      assert.equal(
        houseFighter.id,
        'ally_bout_e2e_office_inmate_two',
        'the house fighter unit should be built from the chosen inmate'
      );
      assert.equal(houseFighter.faction, 'player', 'the feral unit must be the player-side house fighter');
      assert.equal(houseFighter.name, 'Marcus (E2E Second Inmate)', 'the house fighter should keep the inmate name');
      assert.equal(houseFighter.roleTag, 'Asylum Inmate', 'the house fighter role should prove the asylum branch');
      assert.equal(houseFighter.attack, 11, 'feral gives base attack 9 + max(2, round(9×0.15)=1) → 11');
      assert.equal(houseFighter.hp, 31, 'feral clamps the Ludi Asyli base 34 HP to the reduced 31 maxHp');
      assert.equal(houseFighter.maxHp, 31, 'feral gives base maxHp 34 − max(1, round(34×0.10)=3) → 31');
      assert.equal(houseFighter.shield, 0, 'feral must not add a shield');
      assert.equal(houseFighter.armor, 1, 'feral must not change armor');
      assert.equal(
        showSave.units.some((unit) => unit.id === 'ally_bout_e2e_calling_inmate'),
        false,
        'the default inmate Sextus must not be fielded alongside or instead of the chosen inmate'
      );
      const enemyBase = {
        enemy_bout_wolf_1: 30,
        enemy_bout_wolf_2: 30,
        enemy_bout_retiarius: 44,
      };
      const enemies = showSave.units.filter((unit) => unit.faction === 'enemy');
      assert.equal(enemies.length, 3, 'the Ludi Asyli should field its three unmodified enemies');
      for (const enemy of enemies) {
        assert.equal(enemy.maxHp, enemyBase[enemy.id], `${enemy.name} maxHp should stay ${enemyBase[enemy.id]} with no rank boon at standing 0`);
        assert.equal(enemy.hp, enemyBase[enemy.id], `${enemy.name} hp should stay ${enemyBase[enemy.id]}`);
        assert.equal(enemy.attack, 13, `${enemy.name} attack should stay 13`);
        assert.equal(enemy.shield, 0, `${enemy.name} should have no shield`);
      }

      await driver.clearErrorsAndAssertClean('LA-19');
    },
  });

  // --- Wave 17: Simpler tournaments + 3D World Doctrinal Offices -------------
  // One CDP round-trip for the simplified Ludus Magni board. "visible" is a
  // real layout box, so a hidden wrapper (hidden attribute -> display:none in
  // the UA stylesheet) reports zero rects and zero height instead of merely
  // "present in the DOM". The hidden details nodes still existing underneath
  // is deliberately asserted too, because the old LA-04/05/06 flows rely on it.
  const readSimpleTournamentState = (driver) =>
    driver.cdp.evaluate(() => {
      const byId = (id) => document.querySelector(`[data-testid="${id}"]`);
      const text = (el) => (el?.textContent || '').replace(/\s+/g, ' ').trim();
      const box = (el) => {
        if (!el) return null;
        const rect = el.getBoundingClientRect();
        const style = getComputedStyle(el);
        const rects = el.getClientRects().length;
        return {
          hidden: Boolean(el.hidden),
          display: style.display,
          visibility: style.visibility,
          width: rect.width,
          height: rect.height,
          rects,
          visible:
            !el.hidden &&
            style.display !== 'none' &&
            style.visibility !== 'hidden' &&
            rect.width > 0 &&
            rect.height > 0 &&
            rects > 0,
        };
      };
      const board = byId('arena-season-board');
      const details = byId('arena-season-details');
      const toggle = byId('arena-season-details-toggle');
      const quick = byId('arena-quick-stage');
      const quickFinale = byId('arena-quick-finale');
      const enabledStage = Array.from(
        document.querySelectorAll('[data-testid="arena-patron-stage"]:not([disabled])')
      )[0];
      const enabledCard = enabledStage?.closest('[data-testid="arena-patron-card"]') ?? null;
      const rivals = Array.from(document.querySelectorAll('[data-testid^="arena-rival-row-"]'));
      const cards = Array.from(document.querySelectorAll('[data-testid="arena-patron-card"]'));
      const honours = byId('arena-season-honours');
      const circuit = byId('arena-circuit-details');
      const circuitSummary = circuit?.querySelector('summary') ?? null;
      const circuitBody = circuit?.querySelector(':scope > div') ?? null;
      return {
        board: Boolean(board),
        phase: board?.getAttribute('data-phase') ?? null,
        nextAction: {
          exists: Boolean(byId('arena-season-next-action')),
          ...box(byId('arena-season-next-action')),
          text: text(byId('arena-season-next-action')),
        },
        details: { exists: Boolean(details), ...box(details) },
        toggle: {
          exists: Boolean(toggle),
          expanded: toggle?.getAttribute('aria-expanded') ?? null,
          text: text(toggle),
        },
        quickStage: quick
          ? {
              exists: true,
              ...box(quick),
              disabled: Boolean(quick.disabled),
              text: text(quick),
              title: quick.getAttribute('title') ?? '',
            }
          : { exists: false },
        quickFinale: { exists: Boolean(quickFinale), visible: box(quickFinale)?.visible ?? false },
        rivals: {
          count: rivals.length,
          visibleCount: rivals.filter((el) => box(el).visible).length,
        },
        cards: {
          count: cards.length,
          visibleCount: cards.filter((el) => box(el).visible).length,
        },
        honours: { exists: Boolean(honours), ...(box(honours) ?? { visible: false }) },
        enabledStage: enabledStage
          ? {
              requestId: enabledStage.getAttribute('data-request-id') ?? '',
              cardRequestId: enabledCard?.getAttribute('data-request-id') ?? '',
              patronName: text(enabledCard?.querySelector('.font-display')),
              visible: box(enabledStage).visible,
            }
          : null,
        circuit: {
          exists: Boolean(circuit),
          open: Boolean(circuit?.open),
          summaryText: text(circuitSummary),
          bodyText: text(circuitBody),
          bodyVisible: box(circuitBody)?.visible ?? false,
        },
      };
    });

  async function assertCircuitDetailsClosedByDefault(driver, label) {
    const circuit = await driver.cdp.evaluate(() => {
      const details = document.querySelector('[data-testid="arena-circuit-details"]');
      return {
        tag: details?.tagName ?? null,
        open: details?.open ?? null,
        summary: (details?.querySelector('summary')?.textContent || '').replace(/\s+/g, ' ').trim(),
      };
    });
    assert.equal(circuit.tag, 'DETAILS', `${label}: arena-circuit-details should be a native <details>`);
    assert.equal(circuit.open, false, `${label}: Arena Circuit & Imperator's Demand should be collapsed by default`);
    assert.match(
      circuit.summary,
      /Arena Circuit & Imperator['’]s Demand/,
      `${label}: the summary should read Arena Circuit & Imperator's Demand (got "${circuit.summary}")`
    );
  }

  // Wave 18 arena layout: the season board sits in its own full-width grid row
  // before the games row, and the gallery is a native closed <details>.
  const readArenaWave18Layout = (driver) =>
    driver.cdp.evaluate(() => {
      const mount = document.querySelector('[data-testid="arena-season-mount"]');
      const board = document.querySelector('[data-testid="arena-season-board"]');
      const grid = mount?.parentElement ?? null;
      const gallery = document.querySelector('[data-testid="arena-gallery-details"]');
      const games = gallery?.closest('section') ?? null;
      const rect = (el) => {
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, width: r.width, height: r.height };
      };
      const galleryBody = gallery?.querySelector(':scope > div') ?? null;
      return {
        mount: {
          exists: Boolean(mount),
          className: mount?.className ?? '',
          rect: rect(mount),
          boardInside: Boolean(board && mount?.contains(board)),
        },
        grid: { exists: Boolean(grid), rect: rect(grid) },
        board: { exists: Boolean(board), rect: rect(board) },
        games: { exists: Boolean(games), rect: rect(games) },
        boardBeforeGames: Boolean(
          board && games && board.compareDocumentPosition(games) & Node.DOCUMENT_POSITION_FOLLOWING
        ),
        gallery: {
          exists: Boolean(gallery),
          tag: gallery?.tagName ?? null,
          open: gallery?.open ?? null,
          summary: (gallery?.querySelector('summary')?.textContent || '').replace(/\s+/g, ' ').trim(),
          rect: rect(gallery),
          // Closed <details> content can still have client rects in modern
          // Chrome (content-visibility), so use the native visibility check.
          bodyVisible: Boolean(galleryBody && galleryBody.checkVisibility()),
        },
      };
    });

  register({
    id: 'LA-20',
    tier: 1,
    feature: 'LA',
    track: 'living_arena',
    name: "Wave 17: Ludus Magni defaults to a compact next-action board (details wrapper hidden with zero layout), the toggle reveals/re-hides rivals, patron cards and honours via a real pointer click, and Arena Circuit is a closed native <details> that opens to reveal its text",
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await dismissTransientModals(driver);
      await openArenaTabAndBoard(driver);
      const phase = await ensureArenaSeasonOpen(driver);
      assert.equal(phase, 'programme', `LA-20 needs a fresh programme season (got ${phase})`);

      // --- Wave 18: full-width season mount above the games row; gallery closed ---
      const wave18Layout = await readArenaWave18Layout(driver);
      assert.equal(wave18Layout.mount.exists, true, 'arena-season-mount should exist');
      assert.match(
        wave18Layout.mount.className,
        /(^|\s)lg:col-span-12(\s|$)/,
        'arena-season-mount should be the full-width lg:col-span-12 grid child'
      );
      assert.equal(wave18Layout.grid.exists, true, 'the mount should sit directly in the arena grid');
      assert.equal(wave18Layout.mount.boardInside, true, 'the season board should render inside arena-season-mount');
      assert.ok(
        wave18Layout.mount.rect.width >= wave18Layout.grid.rect.width - 2,
        `arena-season-mount should span the grid width (mount ${wave18Layout.mount.rect.width}, grid ${wave18Layout.grid.rect.width})`
      );
      assert.equal(wave18Layout.games.exists, true, 'the left real-time games section should still exist');
      assert.ok(
        wave18Layout.mount.rect.width > wave18Layout.games.rect.width * 1.5,
        `the season mount should be wider than the 5-column games section (mount ${wave18Layout.mount.rect.width}, games ${wave18Layout.games.rect.width})`
      );
      assert.equal(wave18Layout.boardBeforeGames, true, 'the season board should come before the games section in the DOM');
      assert.ok(
        wave18Layout.board.rect.top < wave18Layout.games.rect.top,
        'the full-width season board should be laid out above the games row'
      );
      assert.equal(wave18Layout.gallery.exists, true, 'arena-gallery-details should exist');
      assert.equal(wave18Layout.gallery.tag, 'DETAILS', 'arena-gallery-details should be a native <details>');
      assert.equal(wave18Layout.gallery.open, false, 'Gallery of the sands should be collapsed by default');
      assert.equal(wave18Layout.gallery.summary, 'Gallery of the sands', 'the gallery summary should read Gallery of the sands');
      assert.equal(wave18Layout.gallery.bodyVisible, false, 'the collapsed gallery body should have no layout box');
      const galleryToggle = await driver.cdp.evaluate(() => {
        const details = document.querySelector('[data-testid="arena-gallery-details"]');
        if (!details) return null;
        if (!details.open) details.querySelector('summary')?.click();
        const body = details.querySelector(':scope > div');
        const opened = {
          open: details.open,
          bodyVisible: Boolean(body && body.checkVisibility()),
          imageCount: details.querySelectorAll('img').length,
        };
        details.querySelector('summary')?.click();
        return { ...opened, reclosed: details.open === false };
      });
      assert.ok(galleryToggle, 'the gallery details should be reachable for its toggle proof');
      assert.equal(galleryToggle.open, true, 'clicking the gallery summary should open the details');
      assert.equal(galleryToggle.bodyVisible, true, 'the opened gallery should have a layout box');
      assert.ok(galleryToggle.imageCount >= 1, 'the gallery should contain its art image(s)');
      assert.equal(galleryToggle.reclosed, true, 'the gallery summary should close it again');

      // --- Default compact board ---
      const compact = await readSimpleTournamentState(driver);
      assert.equal(compact.board, true, 'the Ludus Magni board did not mount');
      assert.equal(compact.nextAction.exists, true, 'arena-season-next-action should exist in the compact view');
      assert.equal(compact.nextAction.visible, true, 'arena-season-next-action should be visible in the compact view');
      assert.ok(compact.nextAction.text.includes('Next action'), 'the next-action strip should be labelled Next action');
      assert.equal(compact.details.exists, true, 'arena-season-details should still exist in the DOM');
      assert.equal(compact.details.hidden, true, 'arena-season-details should carry hidden=true by default');
      assert.equal(compact.details.height, 0, 'arena-season-details should have zero height by default');
      assert.equal(compact.details.rects, 0, 'arena-season-details should have no layout box by default');
      assert.equal(compact.details.visible, false, 'arena-season-details should not be visible by default');
      assert.equal(compact.toggle.exists, true, 'arena-season-details-toggle should exist');
      assert.equal(compact.toggle.expanded, 'false', 'the details toggle should report aria-expanded="false"');
      assert.equal(compact.toggle.text, 'Show tournament details', 'the collapsed toggle should read Show tournament details');
      assert.equal(compact.quickStage.exists, true, 'a stageable fresh programme should expose arena-quick-stage');
      assert.equal(compact.quickStage.visible, true, 'arena-quick-stage should be visible in the compact view');
      assert.equal(compact.quickStage.disabled, false, 'arena-quick-stage should be enabled for a stageable card');
      assert.equal(compact.quickFinale.exists, false, 'the finale quick action should not exist during the programme');
      assert.equal(compact.rivals.count, 4, 'all four rival rows should remain in the DOM behind the hidden wrapper');
      assert.equal(compact.rivals.visibleCount, 0, 'no rival row should be visible in the compact default');
      assert.ok(compact.cards.count >= 2, `the programme should have patron cards in the DOM (got ${compact.cards.count})`);
      assert.equal(compact.cards.visibleCount, 0, 'no patron card should be visible in the compact default');
      assert.equal(compact.honours.exists, true, 'the honours strip should remain in the DOM');
      assert.equal(compact.honours.visible, false, 'honours should not be visible in the compact default');
      assert.ok(compact.enabledStage, 'the programme should have at least one enabled patron stage button');
      assert.equal(
        compact.enabledStage.requestId,
        compact.enabledStage.cardRequestId,
        'the first stageable patron button should target its own card request id'
      );
      assert.equal(
        compact.quickStage.text,
        `Stage ${compact.enabledStage.patronName}'s card`,
        'the quick-stage label should name the same patron as the first stageable card'
      );
      assert.equal(compact.quickStage.title, `Send ${compact.enabledStage.patronName}'s card to the sand.`, 'the quick-stage title should name the same patron');

      // --- Arena Circuit & Imperator's Demand: native collapsed details ---
      await assertCircuitDetailsClosedByDefault(driver, 'LA-20 default');
      const circuitOpened = await driver.cdp.evaluate(() => {
        const details = document.querySelector('[data-testid="arena-circuit-details"]');
        if (!details) return { found: false };
        if (!details.open) details.querySelector('summary')?.click();
        const body = details.querySelector(':scope > div');
        return {
          found: true,
          open: details.open,
          bodyVisible: Boolean(body && body.getClientRects().length && body.getBoundingClientRect().height > 0),
          bodyText: (body?.textContent || '').replace(/\s+/g, ' ').trim(),
        };
      });
      assert.equal(circuitOpened.found, true, 'arena-circuit-details did not render');
      assert.equal(circuitOpened.open, true, 'clicking the arena-circuit summary should open the details');
      assert.equal(circuitOpened.bodyVisible, true, 'the opened circuit body should have a layout box');
      assert.ok(circuitOpened.bodyText.includes('Arena Circuit'), 'opening the circuit details should reveal Arena Circuit text');
      // Fold it back so the rest of the test runs against the default view.
      const circuitClosed = await driver.cdp.evaluate(() => {
        const details = document.querySelector('[data-testid="arena-circuit-details"]');
        details?.querySelector('summary')?.click();
        return details ? { open: details.open } : null;
      });
      assert.equal(circuitClosed?.open, false, 'clicking the arena-circuit summary again should close the details');

      // --- Toggle via a real pointer click: details revealed ---
      await driver.clickSelector('[data-testid="arena-season-details-toggle"]');
      await driver.waitFor(
        () => {
          const details = document.querySelector('[data-testid="arena-season-details"]');
          return Boolean(details && details.hidden === false && details.getBoundingClientRect().height > 0);
        },
        5000,
        40,
        'the details toggle did not reveal arena-season-details'
      );
      const expanded = await readSimpleTournamentState(driver);
      assert.equal(expanded.toggle.expanded, 'true', 'the open details toggle should report aria-expanded="true"');
      assert.equal(expanded.toggle.text, 'Hide tournament details', 'the open toggle should read Hide tournament details');
      assert.equal(expanded.details.hidden, false, 'arena-season-details should no longer be hidden');
      assert.equal(expanded.details.visible, true, 'arena-season-details should be visible when expanded');
      assert.ok(expanded.details.height > 0, 'the expanded details wrapper should have a real height');
      assert.equal(expanded.rivals.visibleCount, 4, 'all four rival rows should be visible once details are expanded');
      assert.equal(expanded.cards.visibleCount, expanded.cards.count, 'every patron card in the DOM should be visible once expanded');
      assert.equal(expanded.honours.visible, true, 'honours should be visible once details are expanded');

      // The revealed patron card button must be hit-testable (a real pointer
      // click there would reach the control, not a covering overlay).
      const hit = await driver.cdp.evaluate(() => {
        const btn = document.querySelector('[data-testid="arena-patron-stage"]:not([disabled])');
        if (!btn) return { found: false };
        btn.scrollIntoView({ block: 'center', inline: 'nearest' });
        const r = btn.getBoundingClientRect();
        const at = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        return {
          found: true,
          disabled: Boolean(btn.disabled),
          width: r.width,
          height: r.height,
          hitTest: at === btn || btn.contains(at),
        };
      });
      assert.equal(hit.found, true, 'no enabled patron stage button was revealed');
      assert.equal(hit.disabled, false, 'the revealed patron stage button should be enabled');
      assert.ok(hit.width > 0 && hit.height > 0, 'the revealed patron stage button should have a real layout box');
      assert.equal(hit.hitTest, true, 'the revealed patron stage button should be hit-testable at its centre');

      // --- Toggle back closed (DOM click: the pointer path costs seconds of
      // full-page repaint under SwiftShader and the close proof is about state) ---
      const closedClick = await driver.cdp.evaluate(() => {
        const btn = document.querySelector('[data-testid="arena-season-details-toggle"]');
        if (!btn) return 'not-found';
        btn.click();
        return 'clicked';
      });
      assert.equal(closedClick, 'clicked', 'the details toggle could not be activated to close');
      await driver.waitFor(
        () => document.querySelector('[data-testid="arena-season-details"]')?.hidden === true,
        5000,
        40,
        'the details toggle did not re-hide arena-season-details'
      );
      const collapsedAgain = await readSimpleTournamentState(driver);
      assert.equal(collapsedAgain.toggle.expanded, 'false', 'the re-hidden toggle should report aria-expanded="false"');
      assert.equal(collapsedAgain.toggle.text, 'Show tournament details', 'the re-hidden toggle should read Show tournament details');
      assert.equal(collapsedAgain.details.hidden, true, 'arena-season-details should be hidden again');
      assert.equal(collapsedAgain.details.height, 0, 'the re-hidden details wrapper should return to zero height');
      assert.equal(collapsedAgain.rivals.visibleCount, 0, 'rival rows should be invisible again');
      assert.equal(collapsedAgain.cards.visibleCount, 0, 'patron cards should be invisible again');
      assert.equal(collapsedAgain.honours.visible, false, 'honours should be invisible again');
      assert.equal(collapsedAgain.quickStage.visible, true, 'arena-quick-stage should still be visible after collapsing');
      assert.equal(collapsedAgain.quickStage.disabled, false, 'arena-quick-stage should still be enabled');

      await driver.clearErrorsAndAssertClean('LA-20');
    },
  });

  register({
    id: 'LA-21',
    tier: 1,
    feature: 'LA',
    track: 'living_arena',
    name: "Wave 17: the compact board's arena-quick-stage button names the first stageable patron, launches the real patron-card arena show for that same request id, pauses it, and the autosave records theater combat + a live arenaShow + the request staged",
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await dismissTransientModals(driver);
      await openArenaTabAndBoard(driver);
      const phase = await ensureArenaSeasonOpen(driver);
      assert.equal(phase, 'programme', `LA-21 needs a fresh programme season (got ${phase})`);

      // The compact default still offers the ready action (the full card list is hidden).
      const compact = await readSimpleTournamentState(driver);
      assert.equal(compact.details.hidden, true, 'the quick-stage proof should start from the compact default board');
      assert.equal(compact.quickStage.exists, true, 'a fresh programme should expose arena-quick-stage');
      assert.equal(compact.quickStage.visible, true, 'arena-quick-stage should be visible');
      assert.equal(compact.quickStage.disabled, false, 'arena-quick-stage should be enabled');
      assert.ok(compact.enabledStage, 'the programme should have an enabled details-stage button for comparison');
      assert.equal(
        compact.quickStage.text,
        `Stage ${compact.enabledStage.patronName}'s card`,
        'the quick-stage label should name the same patron as the first stageable card'
      );
      assert.equal(
        compact.quickStage.title,
        `Send ${compact.enabledStage.patronName}'s card to the sand.`,
        'the quick-stage title should name the same patron as the first stageable card'
      );

      // --- Quick stage launches the real patron-card show for the first stageable card ---
      const firstStageRequestId = compact.enabledStage.requestId;
      const quickClicked = await driver.cdp.evaluate(() => {
        const btn = document.querySelector('[data-testid="arena-quick-stage"]');
        if (!btn) return 'not-found';
        if (btn.disabled) return 'disabled';
        btn.click();
        return 'clicked';
      });
      assert.equal(quickClicked, 'clicked', `arena-quick-stage could not be activated (${quickClicked})`);
      await driver.pauseArenaShow();
      const showSave = await driver.waitFor(
        (key, requestId) => {
          const raw = localStorage.getItem(key);
          if (!raw) return null;
          let archive;
          try {
            archive = JSON.parse(raw);
          } catch {
            return null;
          }
          const payload = archive?.autosave?.payload;
          const combat = payload?.combat;
          const campaign = payload?.campaign;
          if (!combat || !campaign || !combat.arenaShow) return null;
          if (payload.theater !== 'combat') return null;
          if (combat.arenaSeasonCard?.kind !== 'patron') return null;
          if (combat.arenaSeasonCard.patronRequestId !== requestId) return null;
          const request = (campaign.arenaSeason?.patronRequests || []).find((r) => r.id === requestId);
          if (!request || request.status !== 'staged') return null;
          return {
            theater: payload.theater,
            cardKind: combat.arenaSeasonCard.kind,
            cardRequestId: combat.arenaSeasonCard.patronRequestId,
            requestStatus: request.status,
            phase: combat.phase,
            showFinished: combat.arenaShow.finished === true,
          };
        },
        9000,
        120,
        'the quick stage button did not autosave the staged patron-card show for the first stageable request id',
        [SAVE_STORAGE_KEY, firstStageRequestId]
      );
      assert.equal(showSave.theater, 'combat', 'the quick stage button should switch to the combat theater');
      assert.equal(showSave.cardKind, 'patron', 'the quick stage button should launch a patron-card show');
      assert.equal(showSave.cardRequestId, firstStageRequestId, 'the quick stage request id should match the first stageable card');
      assert.equal(showSave.requestStatus, 'staged', 'the quick stage button should mark the patron request staged');
      assert.equal(showSave.showFinished, false, 'the paused show should still be live');
      const showRoot = await driver.cdp.evaluate(() => {
        const root = document.querySelector('[data-testid="combat-arena-3d"]');
        const pause = document.querySelector('[data-testid="spectacle-pause"]');
        return {
          present: Boolean(root),
          arenaShow: root?.getAttribute('data-arena-show') ?? null,
          paused: pause?.getAttribute('data-paused') ?? null,
        };
      });
      assert.equal(showRoot.present, true, 'the quick stage button did not mount the arena show');
      assert.equal(showRoot.arenaShow, 'live', 'the quick stage show should be a real arena show');
      assert.equal(showRoot.paused, 'true', 'the quick stage show should be paused by the test');

      await driver.clearErrorsAndAssertClean('LA-21');
    },
  });

  // --- Wave 17: 3D World Doctrinal Offices ----------------------------------
  const readOfficeWorldPanel = (driver) =>
    driver.cdp.evaluate(() => {
      const strip = document.querySelector('[data-testid="world3d-offices"]');
      const chips = Array.from(strip?.querySelectorAll('[data-testid^="world3d-office-chip-"]') || []);
      const text = (el) => (el?.textContent || '').replace(/\s+/g, ' ').trim();
      const landmarkButtons = Array.from(document.querySelectorAll('button')).filter(
        (b) => text(b) === 'Doctrinal Offices'
      );
      const roster = Array.from(document.querySelectorAll('aside button')).map((b) => text(b));
      const aside = document.querySelector('aside');
      const h3 = aside?.querySelector('h3') ?? null;
      const subtitleEl = h3?.nextElementSibling ?? null;
      const action = aside
        ? Array.from(aside.querySelectorAll('button')).find((b) => text(b) === 'Open Office Practica')
        : null;
      const actionRect = action?.getBoundingClientRect() ?? null;
      return {
        strip: Boolean(strip),
        stripText: text(strip),
        chipIds: chips.map((c) => c.getAttribute('data-testid') ?? ''),
        chipTexts: chips.map((c) => text(c)),
        chipPressed: chips.map((c) => c.getAttribute('aria-pressed')),
        chipRects: chips.map((c) => {
          const r = c.getBoundingClientRect();
          return { width: r.width, height: r.height };
        }),
        landmarkButtons: landmarkButtons.map((b) => {
          const r = b.getBoundingClientRect();
          return { text: text(b), visible: r.width > 0 && r.height > 0, disabled: Boolean(b.disabled) };
        }),
        introMentionsOffices: /Doctrinal Office/.test(text(document.body)),
        rosterHasAllFive: [
          'Office of the Eugenicist',
          'Office of the Chemist',
          'Office of the Psychiatrist',
          'Office of the Executioner',
          'Office of the Libitinarius',
        ].every((name) => roster.some((label) => label.includes(name))),
        dossier: aside
          ? {
              title: text(h3),
              subtitle: text(subtitleEl),
              image: (() => {
                const img = aside.querySelector('img');
                return img
                  ? {
                      src: img.getAttribute('src') || '',
                      alt: img.getAttribute('alt') || '',
                      complete: Boolean(img.complete),
                      naturalWidth: img.naturalWidth,
                    }
                  : null;
              })(),
              category: Array.from(aside.querySelectorAll('span'))
                .map((s) => text(s))
                .find((t) => t === 'Doctrinal Office' || t === 'Palace & Holograms' || t === 'Sovereign') ?? null,
              description: text(aside.querySelector('p')),
              text: text(aside),
              action: action
                ? {
                    label: text(action),
                    disabled: Boolean(action.disabled),
                    visible: Boolean(actionRect && actionRect.width > 0 && actionRect.height > 0),
                  }
                : null,
            }
          : null,
      };
    });

  register({
    id: 'LA-22',
    tier: 1,
    feature: 'LA',
    track: 'living_arena',
    name: "Wave 17: the 3D World shows the Doctrinal Offices landmark and five office chips (held Eugenicist marked, palace selected by default); office chips swap the dossier (held vs Not currently held + office-required wording), the Eugenicist dossier's Open Office Practica action lands on Polity → Arena with the OfficePractica panel and the office held, and the WebGL offices canvas is non-blank",
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await dismissTransientModals(driver);

      // Seed the hegemon autosave with the Eugenicist office held (the same
      // roster helper LA-18 uses; its unlock closure already satisfies the
      // Legifer prerequisite and still derives the hegemon stage).
      await sleep(900);
      const seeded = await seedEightCallingsRoster(driver, null, { currentOfficeId: 'eugenicist' });
      assert.equal(seeded.ok, true, `could not seed the Wave 17 office fixture: ${seeded.reason}`);
      assert.equal(seeded.currentOfficeId, 'eugenicist', 'the seeded autosave should hold the Eugenicist office');
      await loadAutosaveThroughSaveDialog(driver, 'LA-22');
      await driver.waitFor(
        (key) => {
          try {
            return JSON.parse(localStorage.getItem(key) || '{}')?.autosave?.payload?.campaign?.currentOfficeId === 'eugenicist';
          } catch {
            return false;
          }
        },
        4000,
        40,
        'loading the seeded autosave did not keep the Eugenicist office active',
        [SAVE_STORAGE_KEY]
      );

      // Driver path: nav "3D Imperium" -> world canvas ready.
      await driver.navigateToWorld3D();
      await driver.waitFor(
        () => Boolean(document.querySelector('[data-testid="world3d-offices"]')),
        6000,
        40,
        'the Doctrinal Offices strip did not mount in the 3D World'
      );

      await openWorldTravel(driver);
      const initial = await readOfficeWorldPanel(driver);
      assert.equal(initial.strip, true, 'world3d-offices strip did not render');
      assert.equal(initial.landmarkButtons.length, 1, 'expected exactly one Doctrinal Offices landmark button');
      assert.equal(initial.landmarkButtons[0].visible, true, 'the Doctrinal Offices landmark button should be visible');
      assert.equal(initial.landmarkButtons[0].disabled, false, 'the Doctrinal Offices landmark button should be enabled');
      assert.deepEqual(
        initial.chipIds,
        [
          'world3d-office-chip-eugenicist',
          'world3d-office-chip-chemist',
          'world3d-office-chip-psychiatrist',
          'world3d-office-chip-executioner',
          'world3d-office-chip-libitinarius',
        ],
        'the five office chips should render in engine order'
      );
      initial.chipRects.forEach((rect, index) => {
        assert.ok(rect.width > 0 && rect.height > 0, `office chip #${index} should have a layout box`);
      });
      assert.ok(initial.chipTexts[0].includes('Eugenicist'), 'the first chip should be the Eugenicist');
      assert.ok(initial.chipTexts[0].includes('Your office'), 'the held Eugenicist chip should be marked Your office');
      for (let i = 1; i < initial.chipTexts.length; i += 1) {
        assert.ok(
          !initial.chipTexts[i].includes('Your office'),
          `unheld office chip #${i} must not be marked Your office (got "${initial.chipTexts[i]}")`
        );
      }
      assert.equal(initial.introMentionsOffices, true, 'the 3D intro copy should mention Doctrinal Offices');
      assert.equal(initial.rosterHasAllFive, true, 'the 3D world roster should list all five office entities');
      assert.equal(
        initial.dossier.title,
        'Palatium Imperatoris & Planetary Hologram',
        'the selected dossier should initially be the palace'
      );
      assert.equal(initial.dossier.category, 'Palace & Holograms', 'the initial palace dossier should show its category');

      // --- Landmark button: preferred target is the held office ---
      const landmarkClicked = await driver.cdp.evaluate(() => {
        const btn = Array.from(document.querySelectorAll('button')).find(
          (b) => (b.textContent || '').replace(/\s+/g, ' ').trim() === 'Doctrinal Offices'
        );
        if (!btn) return false;
        btn.click();
        return true;
      });
      assert.equal(landmarkClicked, true, 'the Doctrinal Offices landmark button could not be clicked');
      await driver.waitFor(
        () => (document.querySelector('aside h3')?.textContent || '').trim() === 'Office of the Eugenicist',
        4000,
        40,
        'the Doctrinal Offices landmark should select the held Eugenicist office dossier'
      );
      await driver.waitFor(
        () => {
          const img = document.querySelector('aside img');
          return Boolean(
            img &&
              img.complete &&
              img.naturalWidth > 0 &&
              /office_eugenicist_magister_generis\.jpg$/.test(img.getAttribute('src') || '')
          );
        },
        3000,
        40,
        'the Eugenicist 3D dossier art did not load'
      );

      const eug = await readOfficeWorldPanel(driver);
      assert.equal(eug.dossier.title, 'Office of the Eugenicist', 'the Eugenicist dossier should be selected');
      assert.ok(eug.dossier.subtitle.includes('Magister Generis'), 'the Eugenicist subtitle should carry its latin title');
      assert.ok(eug.dossier.subtitle.includes('Your Office'), 'the held Eugenicist subtitle should include Your Office');
      assert.equal(eug.dossier.category, 'Doctrinal Office', 'the template tag should read Doctrinal Office');
      assert.match(
        eug.dossier.description,
        /You may enter this office[’']s practica from the Arena tab\./,
        'the held Eugenicist description should carry the allowed-access wording'
      );
      assert.match(eug.dossier.text, /Held by you/, 'the Eugenicist stats line should read Held by you');
      assert.equal(eug.dossier.action?.label, 'Open Office Practica', 'the Eugenicist dossier action label should match');
      assert.equal(eug.dossier.action?.visible, true, 'the Eugenicist dossier action should be visible');
      assert.equal(eug.dossier.action?.disabled, false, 'the Eugenicist dossier action should be enabled');
      assert.match(
        eug.dossier.image?.src || '',
        /office_eugenicist_magister_generis\.jpg$/,
        'the Eugenicist 3D dossier should use the Wave 18 Eugenicist art'
      );
      assert.equal(eug.dossier.image?.complete, true, 'the Eugenicist dossier art should finish loading');
      assert.ok(
        (eug.dossier.image?.naturalWidth || 0) > 0,
        'the Eugenicist dossier art should decode to a real image'
      );
      assert.equal(eug.chipPressed[0], 'true', 'the selected Eugenicist chip should be aria-pressed');

      // --- Chip click: a dossier for an office that is not held ---
      const chemistClicked = await driver.cdp.evaluate(() => {
        const btn = document.querySelector('[data-testid="world3d-office-chip-chemist"]');
        if (!btn) return false;
        btn.click();
        return true;
      });
      assert.equal(chemistClicked, true, 'the Chemist office chip could not be clicked');
      await driver.waitFor(
        () => (document.querySelector('aside h3')?.textContent || '').trim() === 'Office of the Chemist',
        4000,
        40,
        'clicking the Chemist chip did not switch the dossier'
      );
      await driver.waitFor(
        () => {
          const img = document.querySelector('aside img');
          return Boolean(
            img &&
              img.complete &&
              img.naturalWidth > 0 &&
              /office_chemist_magister_chemiae\.jpg$/.test(img.getAttribute('src') || '')
          );
        },
        3000,
        40,
        'the Chemist 3D dossier art did not load'
      );
      const chem = await readOfficeWorldPanel(driver);
      assert.equal(chem.dossier.title, 'Office of the Chemist', 'the Chemist dossier should be selected');
      assert.ok(chem.dossier.subtitle.includes('Magister Chemiae'), 'the Chemist subtitle should carry its latin title');
      assert.ok(chem.dossier.subtitle.includes('Not currently held'), 'the unheld Chemist subtitle should say Not currently held');
      assert.ok(
        !chem.dossier.subtitle.includes('Your Office'),
        'the unheld Chemist subtitle must not claim the office is yours'
      );
      assert.equal(chem.dossier.category, 'Doctrinal Office', 'the Chemist category should be Doctrinal Office');
      assert.match(
        chem.dossier.description,
        /require holding the office of Chemist/,
        'the unheld Chemist description should say its practica require holding that office'
      );
      assert.match(chem.dossier.text, /Not held/, 'the Chemist stats line should read Not held');
      assert.match(
        chem.dossier.image?.src || '',
        /office_chemist_magister_chemiae\.jpg$/,
        'the Chemist 3D dossier should use the Wave 18 Chemist art'
      );
      assert.equal(chem.dossier.image?.complete, true, 'the Chemist dossier art should finish loading');
      assert.ok(
        (chem.dossier.image?.naturalWidth || 0) > 0,
        'the Chemist dossier art should decode to a real image'
      );
      assert.equal(chem.chipPressed[1], 'true', 'the selected Chemist chip should be aria-pressed');
      assert.equal(chem.chipPressed[0], 'false', 'the previous Eugenicist chip should no longer be aria-pressed');

      // --- Back to the held office via its chip ---
      const backClicked = await driver.cdp.evaluate(() => {
        const btn = document.querySelector('[data-testid="world3d-office-chip-eugenicist"]');
        if (!btn) return false;
        btn.click();
        return true;
      });
      assert.equal(backClicked, true, 'the Eugenicist chip could not be clicked a second time');
      await driver.waitFor(
        () => (document.querySelector('aside h3')?.textContent || '').trim() === 'Office of the Eugenicist',
        4000,
        40,
        'clicking the Eugenicist chip again did not restore its dossier'
      );

      // Canvas proof: the Doctrinal Offices camera lands on a rendered WebGL
      // frame (non-blank), i.e. the five pavilions are not a DOM-only fake.
      let worldPng = null;
      let worldStats = null;
      for (let attempt = 0; attempt < 6; attempt += 1) {
        worldPng = await driver.captureCanvasPng(WORLD_CANVAS_SELECTOR);
        worldStats = analyzePng(worldPng);
        if (!worldStats.isBlank) break;
        await sleep(300);
      }
      assert.equal(
        worldStats.isBlank,
        false,
        `LA-22: the 3D World canvas is blank at the Doctrinal Offices camera (colors=${worldStats.uniqueSampleColors}, nonBg=${worldStats.nonBackgroundRatio})`
      );

      // --- Dossier action: World -> Polity, Arena tab, Office Practica panel ---
      const actionClicked = await driver.cdp.evaluate(() => {
        const aside = document.querySelector('aside');
        const btn = Array.from(aside?.querySelectorAll('button') || []).find(
          (b) => (b.textContent || '').replace(/\s+/g, ' ').trim() === 'Open Office Practica'
        );
        if (!btn) return 'not-found';
        if (btn.disabled) return 'disabled';
        btn.click();
        return 'clicked';
      });
      assert.equal(actionClicked, 'clicked', `the Open Office Practica dossier action could not be activated (${actionClicked})`);
      await driver.waitFor(
        () => {
          const nav = document.querySelector('[data-testid="nav-tab-polity"]');
          const arenaTab = document.querySelector('[data-testid="polity-subtab-arena"]');
          const panel = document.querySelector('[data-testid="office-practices"]');
          const r = panel?.getBoundingClientRect();
          return Boolean(
            nav?.getAttribute('aria-current') === 'page' &&
              arenaTab?.getAttribute('aria-selected') === 'true' &&
              panel &&
              r &&
              r.width > 0 &&
              r.height > 0
          );
        },
        6000,
        40,
        'the Open Office Practica dossier action did not land on Polity → Arena with a visible office-practices panel'
      );
      const landed = await driver.cdp.evaluate(() => {
        const nav = document.querySelector('[data-testid="nav-tab-polity"]');
        const arenaTab = document.querySelector('[data-testid="polity-subtab-arena"]');
        const panel = document.querySelector('[data-testid="office-practices"]');
        const card = panel?.querySelector('[data-office-practice="eugenicist"]');
        const text = (el) => (el?.textContent || '').replace(/\s+/g, ' ').trim();
        return {
          navCurrent: nav?.getAttribute('aria-current') ?? null,
          arenaSelected: arenaTab?.getAttribute('aria-selected') ?? null,
          panelTitle: text(panel?.querySelector('h4')),
          visible: Boolean(panel && panel.getBoundingClientRect().height > 0),
          heldCount: panel?.querySelectorAll('[data-practice-office-held="true"]').length ?? -1,
          eugenicistHeld: card?.getAttribute('data-practice-office-held') ?? null,
          eugenicistCardId: card?.getAttribute('data-office-practice') ?? null,
          eugenicistText: text(card),
        };
      });
      assert.equal(landed.navCurrent, 'page', 'the Polity nav tab should be current after the dossier action');
      assert.equal(landed.arenaSelected, 'true', 'the Arena sub-tab should be selected after the dossier action');
      assert.equal(landed.panelTitle, 'Doctrinal Office Practica', 'the landed panel should be the Doctrinal Office Practica');
      assert.equal(landed.visible, true, 'the office-practices panel should be visible after the dossier action');
      assert.equal(landed.eugenicistHeld, 'true', 'the loaded hold should mark the Eugenicist card as office-held');
      assert.equal(landed.heldCount, 1, 'exactly the one held office card should be office-held');
      assert.ok(landed.eugenicistText.includes('READY'), 'the held Eugenicist card should be READY');
      assert.equal(
        landed.eugenicistCardId,
        'eugenicist',
        'the held card should be the Eugenicist card (data-office-practice)'
      );
      assert.ok(landed.eugenicistText.includes('Eugenicist'), 'the held card should name the Eugenicist');
      assert.ok(
        !landed.eugenicistText.includes('OFFICE REQUIRED'),
        'the held Eugenicist card must not show OFFICE REQUIRED'
      );

      // --- Wave 18: the landed office panel opens the held card and collapses the rest ---
      const landedPanel = await readOfficePractices(driver);
      assert.ok(landedPanel, 'the landed office panel should be readable');
      assert.equal(
        officeCard(landedPanel, 'eugenicist').toggle.expanded,
        'true',
        'the held Eugenicist accordion should be open when the dossier action lands on the Arena tab'
      );
      assert.equal(
        officeCard(landedPanel, 'eugenicist').body.hidden,
        false,
        'the held Eugenicist body should not be hidden after landing'
      );
      for (const id of ['chemist', 'psychiatrist', 'executioner', 'libitinarius']) {
        const card = officeCard(landedPanel, id);
        assert.equal(card.toggle.expanded, 'false', `${id} accordion should stay collapsed after landing`);
        assert.equal(card.body.hidden, true, `${id} body should stay hidden after landing`);
      }

      await driver.clearErrorsAndAssertClean('LA-22');
    },
  });

  // --- Wave 18: Office Practica accordion, art, Chancery Audit in power ------
  register({
    id: 'LA-23',
    tier: 1,
    feature: 'LA',
    track: 'living_arena',
    name: 'Wave 18: the held Eugenicist accordion opens by default and the other four stay collapsed; toggling Chemist opens its body and loaded banner art; every office banner and the Chancery Audit strip use loaded Wave 18 art; seeded with Markus in power the strip reports data-markus-in-power="true" and all 15 protocols carry their verdict stamp; a FLAGGED Venator practice on the tier-1 slave costs 60 DA / 15 energy, autosaves the Venator Strain at tier 2, raises markusDispleasure 20→22 without an immediate levy, ends markusBriefing with the exact FLAGGED audit sentence, and locks the Eugenicist cycle (Wave 22: cycle 1 marks Venator, so the in-power Purse appends its sentence and pays +10 DA → net −50 DA)',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await dismissTransientModals(driver);
      await openEightCallingsPanel(driver);

      const seeded = await seedEightCallingsRoster(driver, null, {
        extraSlave: {
          id: 'e2e_office_tier1',
          name: 'Gaius (E2E Tier One)',
          health: 95,
          workRate: 90,
          geneticTier: 1,
        },
        currentOfficeId: 'eugenicist',
        markusInPower: true,
        markusDispleasure: 20,
      });
      assert.equal(seeded.ok, true, `could not seed the Wave 18 Chancery fixture: ${seeded.reason}`);
      assert.equal(seeded.markusInPower, true, 'the Wave 18 fixture should seed Markus Vellus in power');
      assert.equal(seeded.markusDispleasure, 20, 'the Wave 18 fixture should seed markusDispleasure at 20');
      assert.equal(seeded.currentOfficeId, 'eugenicist', 'the seeded autosave should hold the Eugenicist office');
      await loadSeededEightCallings(driver, 'LA-23');
      await driver.waitFor(
        () => Boolean(document.querySelector('[data-testid="office-practices"]')),
        5000,
        30,
        'the office practices panel did not mount below the callings panel'
      );
      // Wave 22: scroll the panel into the viewport so its lazy crest images
      // (accordion headers + the Chancery audit strip) begin to load.
      await driver.cdp.evaluate(() =>
        document
          .querySelector('[data-testid="office-practices"]')
          ?.scrollIntoView({ block: 'start' })
      );
      await driver.waitFor(
        () => {
          const images = Array.from(
            document.querySelectorAll('[data-testid="office-practices"] img')
          );
          return images.length >= 6 && images.every((img) => img.complete && img.naturalWidth > 0);
        },
        5000,
        40,
        'the Wave 18 office banners and Chancery audit art did not load in the in-power panel'
      );

      const before = await readOfficePractices(driver);
      assert.ok(before, 'the office practices panel should render in the Arena tab');
      assert.deepEqual(before.cards.map((card) => card.id), OFFICE_PRACTICE_ORDER, 'the five card order');
      assert.deepEqual(
        before.cards.map((card) => card.officeHeld),
        [true, false, false, false, false],
        'with currentOfficeId eugenicist only the Eugenicist card should be office-held'
      );

      // --- Chancery Audit strip in power + loaded Markus art ---
      assert.equal(before.auditStrip.exists, true, 'the Chancery Audit strip should render');
      assert.equal(
        before.auditStrip.inPower,
        'true',
        'the seeded Markus takeover should expose data-markus-in-power="true"'
      );
      assert.ok(
        before.auditStrip.text.includes('The Chancery has noted you.'),
        'at markusDispleasure 20 the strip should use the standing line The Chancery has noted you.'
      );
      assert.ok(
        before.auditStrip.text.includes('SEALED eases his displeasure by 1'),
        'the in-power strip should explain the ledger effect of each verdict'
      );
      assert.match(
        before.auditStrip.img?.src || '',
        /office_chancery_markus_vellus_audit\.jpg$/,
        'the audit strip should use the new Markus Vellus audit art'
      );
      assert.equal(before.auditStrip.img?.complete, true, 'the audit strip art should finish loading');
      assert.ok(
        (before.auditStrip.img?.naturalWidth || 0) > 0,
        'the audit strip art should decode to a real image'
      );

      // --- Accordion default: the held Eugenicist is open, the rest collapsed ---
      for (const id of OFFICE_PRACTICE_ORDER) {
        const card = officeCard(before, id);
        const shouldBeOpen = id === 'eugenicist';
        assert.equal(
          card.toggle.id,
          `office-practice-toggle-${id}`,
          `${id} should carry its accordion toggle id`
        );
        assert.equal(
          card.toggle.expanded,
          shouldBeOpen ? 'true' : 'false',
          `${id} aria-expanded should be ${shouldBeOpen} by default`
        );
        assert.equal(card.toggle.controls, `office-practice-body-${id}`, `${id} aria-controls should match`);
        assert.equal(card.body.id, `office-practice-body-${id}`, `${id} body id should match aria-controls`);
        assert.equal(card.body.hidden, !shouldBeOpen, `${id} body hidden should be ${!shouldBeOpen} by default`);
        assert.equal(card.body.visible, shouldBeOpen, `${id} body visibility should be ${shouldBeOpen} by default`);
        assert.equal(card.body.rects > 0, shouldBeOpen, `${id} body should have ${shouldBeOpen ? 'a' : 'no'} layout box`);
        assert.equal(
          card.buttons.length,
          3,
          `${id} should keep all three protocol buttons in the DOM while its body is collapsed`
        );
      }

      // --- Banner art for every office + loaded state ---
      for (const [id, file] of Object.entries(OFFICE_BANNER_ART)) {
        const card = officeCard(before, id);
        assert.match(
          card.banner?.src || '',
          new RegExp(`${file.replace('.', '\\.')}$`),
          `${id} body banner should use ${file}`
        );
        assert.equal(card.banner?.complete, true, `${id} body banner should finish loading`);
        assert.ok(
          (card.banner?.naturalWidth || 0) > 0,
          `${id} body banner should decode to a real image`
        );
      }
      assert.equal(
        officeCard(before, 'eugenicist').banner?.visible,
        true,
        'the open Eugenicist banner should be visible'
      );
      assert.equal(
        officeCard(before, 'chemist').banner?.visible,
        false,
        'the collapsed Chemist banner should have no layout box yet'
      );

      // --- All 15 protocol verdict stamps and their remarks ---
      const expectedStamps = [
        ['office-practice-audit-eugenicist-legion', 'noted', 'NOTED'],
        ['office-practice-audit-eugenicist-venator', 'flagged', 'FLAGGED'],
        ['office-practice-audit-eugenicist-oracle', 'sealed', 'SEALED'],
        ['office-practice-audit-chemist-fury', 'flagged', 'FLAGGED'],
        ['office-practice-audit-chemist-serenity', 'sealed', 'SEALED'],
        ['office-practice-audit-chemist-clarity', 'noted', 'NOTED'],
        ['office-practice-audit-psychiatrist-catharsis', 'noted', 'NOTED'],
        ['office-practice-audit-psychiatrist-aversion', 'sealed', 'SEALED'],
        ['office-practice-audit-psychiatrist-conditioning', 'flagged', 'FLAGGED'],
        ['office-practice-audit-executioner-public_example', 'noted', 'NOTED'],
        ['office-practice-audit-executioner-rooster_farce', 'sealed', 'SEALED'],
        ['office-practice-audit-executioner-quiet_mercy', 'flagged', 'FLAGGED'],
        ['office-practice-audit-libitinarius-pyre', 'noted', 'NOTED'],
        ['office-practice-audit-libitinarius-grave', 'flagged', 'FLAGGED'],
        ['office-practice-audit-libitinarius-study', 'sealed', 'SEALED'],
      ];
      const stamps = Object.fromEntries(
        before.cards.flatMap((card) => card.audit.map((chip) => [chip.id, chip]))
      );
      assert.equal(Object.keys(stamps).length, 15, 'all fifteen protocol verdict chips should render');
      for (const [id, verdict, label] of expectedStamps) {
        assert.ok(stamps[id], `missing protocol audit chip ${id}`);
        assert.equal(stamps[id].verdict, verdict, `${id} should carry data-audit-verdict="${verdict}"`);
        assert.equal(stamps[id].text, label, `${id} should read ${label}`);
      }
      assert.ok(
        officeCard(before, 'eugenicist').text.includes(
          'A hunter answers to blood, not to the ledger. I distrust an instrument I cannot audit.'
        ),
        'the Venator verdict should quote its remark'
      );

      // --- Accordion interaction: close/reopen Eugenicist, open Chemist -----
      const clickToggle = async (id) => {
        const clicked = await driver.cdp.evaluate((officeId) => {
          const btn = document.querySelector(`[data-testid="office-practice-toggle-${officeId}"]`);
          if (!btn) return 'not-found';
          btn.click();
          return 'clicked';
        }, id);
        assert.equal(clicked, 'clicked', `LA-23: could not click the ${id} accordion toggle`);
      };
      await clickToggle('eugenicist');
      await driver.waitFor(
        () => {
          const btn = document.querySelector('[data-testid="office-practice-toggle-eugenicist"]');
          const body = document.querySelector('[id="office-practice-body-eugenicist"]');
          return btn?.getAttribute('aria-expanded') === 'false' && Boolean(body?.hidden);
        },
        3000,
        30,
        'clicking the Eugenicist toggle did not collapse its body'
      );
      const collapsedEug = await readOfficePractices(driver);
      assert.equal(officeCard(collapsedEug, 'eugenicist').toggle.expanded, 'false', 'Eugenicist aria-expanded should become false');
      assert.equal(officeCard(collapsedEug, 'eugenicist').body.hidden, true, 'Eugenicist body should be hidden when collapsed');
      assert.equal(officeCard(collapsedEug, 'eugenicist').body.rects, 0, 'the collapsed Eugenicist body should have no layout box');
      assert.equal(officeCard(collapsedEug, 'eugenicist').body.visible, false, 'the collapsed Eugenicist body should not be visible');
      await clickToggle('eugenicist');
      await driver.waitFor(
        () => {
          const btn = document.querySelector('[data-testid="office-practice-toggle-eugenicist"]');
          const body = document.querySelector('[id="office-practice-body-eugenicist"]');
          return btn?.getAttribute('aria-expanded') === 'true' && Boolean(body && !body.hidden);
        },
        3000,
        30,
        'clicking the Eugenicist toggle again did not reopen its body'
      );
      await clickToggle('chemist');
      await driver.waitFor(
        () => {
          const btn = document.querySelector('[data-testid="office-practice-toggle-chemist"]');
          const card = document.querySelector('[data-office-practice="chemist"]');
          const body = card?.querySelector('[id="office-practice-body-chemist"]');
          const img = body?.querySelector('img');
          return Boolean(
            btn?.getAttribute('aria-expanded') === 'true' &&
              body &&
              !body.hidden &&
              body.getClientRects().length > 0 &&
              img &&
              img.complete &&
              img.naturalWidth > 0
          );
        },
        3000,
        30,
        'the Chemist accordion did not open its body and loaded banner art'
      );
      const toggled = await readOfficePractices(driver);
      const chem = officeCard(toggled, 'chemist');
      assert.equal(chem.toggle.expanded, 'true', 'the Chemist toggle should report aria-expanded="true"');
      assert.equal(chem.body.id, 'office-practice-body-chemist', 'the Chemist body should carry its id');
      assert.equal(chem.body.hidden, false, 'the Chemist body should no longer be hidden');
      assert.equal(chem.body.visible, true, 'the open Chemist body should be visible');
      assert.match(
        chem.banner?.src || '',
        /office_chemist_magister_chemiae\.jpg$/,
        'the opened Chemist banner should use the new Chemist art'
      );
      assert.equal(chem.banner?.complete, true, 'the opened Chemist art should be loaded');
      assert.ok((chem.banner?.naturalWidth || 0) > 0, 'the opened Chemist art should decode');
      assert.equal(chem.banner?.visible, true, 'the opened Chemist banner should be visible');
      assert.equal(
        officeCard(toggled, 'eugenicist').toggle.expanded,
        'true',
        'opening Chemist must not collapse the held Eugenicist accordion'
      );
      for (const id of ['psychiatrist', 'executioner', 'libitinarius']) {
        const card = officeCard(toggled, id);
        assert.equal(card.toggle.expanded, 'false', `${id} should stay collapsed while Chemist is open`);
        assert.equal(card.body.hidden, true, `${id} body should stay hidden while Chemist is open`);
      }
      await clickToggle('chemist');
      await driver.waitFor(
        () => {
          const btn = document.querySelector('[data-testid="office-practice-toggle-chemist"]');
          const body = document.querySelector('[data-testid="office-practices"] [data-office-practice="chemist"] [id="office-practice-body-chemist"]');
          return btn?.getAttribute('aria-expanded') === 'false' && Boolean(body?.hidden);
        },
        3000,
        30,
        'clicking the Chemist toggle again did not re-collapse its body'
      );

      // --- Perform the FLAGGED Venator protocol on the tier-1 slave -------
      await setSelectById(
        driver,
        'office-practice-subject-eugenicist',
        'e2e_office_tier1',
        'LA-23 Eugenicist practice subject'
      );
      const chosen = await readOfficePractices(driver);
      assert.equal(
        officeCard(chosen, 'eugenicist').select.value,
        'e2e_office_tier1',
        'the Eugenicist select should keep Gaius after re-render'
      );
      await eightCallingsClick(
        driver,
        '[data-testid="office-practice-eugenicist-venator"]',
        'Eugenicist Venator protocol'
      );

      const saved = await driver.waitFor(
        (key, targetId) => {
          try {
            const archive = JSON.parse(localStorage.getItem(key) || '{}');
            const payload = archive?.autosave?.payload;
            const camp = payload?.campaign;
            if (!camp) return null;
            if (camp.officePractices?.lastCycle?.eugenicist !== camp.cycle) return null;
            const target = (camp.slaves || []).find((slave) => slave.id === targetId);
            if (!target || target.experimentalStrain !== 'Venator Strain') return null;
            const other = (camp.slaves || []).find((slave) => slave.id !== targetId) || null;
            return {
              theater: payload.theater ?? null,
              cycle: camp.cycle,
              dinarii: camp.dinarii,
              energy: camp.energyStockpile,
              lastCycle: camp.officePractices?.lastCycle ?? null,
              markusDispleasure: camp.markusDispleasure ?? 0,
              markusBriefing: camp.markusBriefing ?? '',
              imperialSuspicion: camp.imperialSuspicion ?? 0,
              dominance: camp.dominance ?? 0,
              agentIds: (camp.autonomousAgents || []).map((agent) => agent.id),
              target: {
                id: target.id,
                name: target.name,
                geneticTier: target.geneticTier,
                health: target.health,
                experimentalStrain: target.experimentalStrain,
                psychState: target.psychState ?? null,
                stats: target.stats ?? null,
              },
              other: other
                ? {
                    id: other.id,
                    geneticTier: other.geneticTier,
                    health: other.health,
                    experimentalStrain: other.experimentalStrain ?? null,
                    stats: other.stats ?? null,
                  }
                : null,
              slaveIds: (camp.slaves || []).map((slave) => slave.id),
              remainsCount: (camp.remains || []).length,
              prisonerIds: (camp.prisoners || []).map((p) => p.id),
              inmateIds: (camp.asylumInmates || []).map((p) => p.id),
            };
          } catch {
            return null;
          }
        },
        6000,
        50,
        'the FLAGGED Eugenicist Venator practice did not autosave the tier-2 Venator Strain and markusDispleasure 22',
        [SAVE_STORAGE_KEY, 'e2e_office_tier1']
      );
      assert.equal(saved.theater, 'polity', 'the office practice should stay in the polity theater');
      assert.equal(saved.cycle, seeded.cycle, 'an office practice must not advance the cycle');
      assert.equal(
        saved.dinarii,
        seeded.dinarii - 60 + 10,
        `Wave 22: the Venator practice charges 60 DA, then in-power cycle 1 marks Venator on the docket and the Chancery's Purse pays +10 DA (got ${saved.dinarii}, before ${seeded.dinarii})`
      );
      assert.equal(
        saved.energy,
        seeded.energyStockpile - 15,
        'the Venator practice should burn exactly 15 energy without flooring the fractional stockpile'
      );
      assert.equal(
        saved.markusDispleasure,
        22,
        'the FLAGGED Chancery audit should raise markusDispleasure from 20 by exactly 2'
      );
      assert.equal(
        saved.imperialSuspicion,
        seeded.imperialSuspicion,
        'the audit must not collect an immediate suspicion levy'
      );
      assert.equal(saved.dominance, seeded.dominance, 'the audit must not change dominance');
      assert.deepEqual(saved.agentIds, seeded.agentIds, 'no immediate purge: the household agents must be unchanged');
      assert.deepEqual(saved.slaveIds, ['e2e_calling_slave', 'e2e_office_tier1'], 'the practice must not add or remove slaves');
      assert.equal(saved.remainsCount, seeded.remainsCount, 'the practice must not create or consume remains');
      assert.deepEqual(saved.prisonerIds, ['e2e_calling_prisoner'], 'the practice must not touch the prisoner roster');
      assert.deepEqual(saved.inmateIds, ['e2e_calling_inmate'], 'the practice must not touch the asylum roster');
      assert.deepEqual(saved.lastCycle, { eugenicist: saved.cycle }, 'only the Eugenicist should be stamped this cycle');
      assert.deepEqual(
        saved.target,
        {
          id: 'e2e_office_tier1',
          name: 'Gaius (E2E Tier One)',
          geneticTier: 2,
          health: 87,
          experimentalStrain: 'Venator Strain',
          psychState: 'steady',
          stats: { might: 10, agility: 9, intellect: 3, charisma: 2, cunning: 4, resilience: 8 },
        },
        'the Venator practice should autosave tier 2, health 95−8=87, agility 5+4=9, might 8+2=10 and the Wave 24 steady psych state (only the Oracle is Lucid)'
      );
      assert.deepEqual(
        saved.other,
        {
          id: 'e2e_calling_slave',
          geneticTier: 2,
          health: 85,
          experimentalStrain: null,
          stats: { might: 6, agility: 6, intellect: 4, charisma: 4, cunning: 5, resilience: 6 },
        },
        'the unchosen Calla must keep her tier, health, stats and lack of a strain marker'
      );
      const expectedBriefing =
        'The Eugenicist splices Gaius (E2E Tier One) into the Venator Strain: splice tier 2/3, experimental creature ready for the arena. The splice steadies the creature and clears any prior arena condition. Eligible for the Ludi Monstrorum.' +
        ' Chancery audit — FLAGGED: “A hunter answers to blood, not to the ledger. I distrust an instrument I cannot audit.” The ledger is marked against you.' +
        ' The Chancery’s Purse: Venator Strain was marked on this cycle’s docket. His clerk counts out 10 DA.';
      assert.equal(
        saved.markusBriefing,
        expectedBriefing,
        'the briefing should end with the exact FLAGGED Chancery audit, remark and ledger sentence, then the Wave 22 in-power Purse sentence for the cycle-1 docket (Venator)'
      );
      assert.equal(
        saved.markusBriefing.includes('Chancery’s Due is collected'),
        false,
        'a FLAGGED audit must not trigger the next-cycle levy collector immediately'
      );
      assert.equal(
        saved.markusBriefing.includes('closes an account'),
        false,
        'a FLAGGED audit must not trigger an immediate purge'
      );
      assert.equal(saved.markusDispleasure < 40, true, 'the ledger should not have been settled as a levy at 40');

      // --- UI after: cycle lock + refreshed Gaius, with the accordion still open ---
      await driver.waitFor(
        () => {
          const card = document.querySelector(
            '[data-testid="office-practices"] [data-office-practice="eugenicist"]'
          );
          if (!card || card.getAttribute('data-practice-used') !== 'true') return null;
          const buttons = Array.from(card.querySelectorAll('button[data-protocol]'));
          if (buttons.length !== 3 || buttons.some((button) => !button.disabled)) return null;
          return true;
        },
        4000,
        30,
        'the Eugenicist card did not switch to its performed-this-cycle lock state'
      );
      const after = await readOfficePractices(driver);
      const eugAfter = officeCard(after, 'eugenicist');
      assert.equal(eugAfter.used, true, 'the Eugenicist should be marked used this cycle');
      assert.ok(eugAfter.text.includes('PERFORMED THIS CYCLE'), 'the Eugenicist badge should read PERFORMED THIS CYCLE');
      assert.ok(eugAfter.text.includes('Already practised this cycle.'), 'the Eugenicist card should carry the cycle lock reason');
      assert.ok(eugAfter.text.includes('60 DA · 15 energy'), 'the locked Eugenicist protocols should still show the 60 DA / 15 energy cost');
      for (const button of eugAfter.buttons) {
        assert.equal(button.disabled, true, `the Eugenicist ${button.protocol} protocol should be disabled after the practice`);
        assert.ok(
          button.title.startsWith('Already practised this cycle.'),
          `the Eugenicist ${button.protocol} tooltip should explain the cycle lock (got "${button.title.slice(0, 60)}")`
        );
        assert.ok(button.text.includes('60 DA · 15 energy'), `${button.protocol} should keep the new cost`);
      }
      assert.equal(eugAfter.select?.value, 'e2e_office_tier1', 'the Eugenicist select should keep Gaius after the practice');
      assert.deepEqual(
        eugAfter.select.options,
        [
          { value: 'e2e_calling_slave', text: 'Calla (E2E Spliced Slave) — Splice tier 2 · health 85' },
          { value: 'e2e_office_tier1', text: 'Gaius (E2E Tier One) — Splice tier 2 · health 87' },
        ],
        'the refreshed subject list should show Gaius at Splice tier 2 / health 87'
      );
      assert.equal(eugAfter.toggle.expanded, 'true', 'the Eugenicist accordion should remain open after the practice');
      assert.equal(eugAfter.body.hidden, false, 'the open Eugenicist body should stay visible after the practice');
      assert.equal(after.auditStrip.inPower, 'true', 'the Chancery Audit strip should stay in power after the practice');
      assert.equal(after.cards.length, 5, 'the practice must not change the five office cards');

      await driver.clearErrorsAndAssertClean('LA-23');
    },
  });

  // --- Wave 19: Arena quick nav + the Eight Callings accordion --------------
  register({
    id: 'LA-24',
    tier: 1,
    feature: 'LA',
    track: 'living_arena',
    name: 'Wave 19: Arena quick nav has four working jump targets; the callings accordion defaults to the first ready calling (the Beastmaster on the fresh roster, not the first Breeder card), hides non-default bodies while keeping headers/standing/status chips and the offer buttons mounted, single-opens, closes all on re-click, reveals the intro only from the closed about details, and a ready Chemist trade still executes from the opened body',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await dismissTransientModals(driver);
      await openEightCallingsPanel(driver);

      const loaded = await readEightCallings(driver);
      assert.ok(loaded, 'arena-callings must render in the Arena tab');
      assert.equal(loaded.cards.length, 8, 'all eight calling cards should mount');
      assert.deepEqual(
        loaded.cards.map((card) => card.id),
        C_CALLING_IDS,
        'the accordion should keep the canonical eight-calling order'
      );

      // The expected default is computed from the rendered offers: the first
      // card with an enabled trade or spectacle, else the Breeder fallback.
      const expectedDefault = await driver.cdp.evaluate(() => {
        const cards = Array.from(
          document.querySelectorAll('[data-testid="arena-callings"] article[data-calling]')
        );
        for (const card of cards) {
          const id = card.getAttribute('data-calling');
          const trade = card.querySelector(`[data-testid="arena-calling-trade-${id}"]`);
          const spectacle = card.querySelector(`[data-testid="arena-calling-spectacle-${id}"]`);
          if ((trade && !trade.disabled) || (spectacle && !spectacle.disabled)) return id;
        }
        return 'breeder';
      });
      assert.equal(
        expectedDefault,
        'beastmaster',
        'the fresh hegemon roster should make the Beastmaster the first calling with a ready offer'
      );
      assert.notEqual(
        expectedDefault,
        C_CALLING_IDS[0],
        'the fixture should prove the default is the first ready calling, not the first Breeder card'
      );

      // --- Accordion defaults: exactly the first ready calling is expanded --
      const expandedIds = loaded.cards.filter((card) => card.expanded).map((card) => card.id);
      assert.deepEqual(
        expandedIds,
        [expectedDefault],
        'exactly the first ready calling should start expanded'
      );
      const CALLING_LATIN = {
        breeder: 'Vivarius',
        slaver: 'Manciparius',
        beastmaster: 'Bestiarius',
        psychiatrist: 'Medicus Mentis',
        executioner: 'Carnifex Imperii',
        eugenicist: 'Magister Generis',
        chemist: 'Magister Chemiae',
        libitinarius: 'Undertaker of the Marble',
      };
      for (const card of loaded.cards) {
        const id = card.id;
        const name = id.charAt(0).toUpperCase() + id.slice(1);
        const isExpanded = id === expectedDefault;
        const trade = eightCallingsButton(card, `arena-calling-trade-${id}`);
        const spectacle = eightCallingsButton(card, `arena-calling-spectacle-${id}`);

        // Header/latin/office/name/rank/blurb/standing progress sit outside the
        // hidden body and must stay visible on every collapsed card.
        assert.ok(card.toggle, `${id} should carry its accordion toggle`);
        assert.equal(card.toggle.id, `arena-calling-toggle-${id}`, `${id} toggle testid`);
        assert.equal(
          card.toggle.controls,
          `arena-calling-body-${id}`,
          `${id} aria-controls should point at its body`
        );
        assert.equal(card.toggle.expanded, isExpanded ? 'true' : 'false', `${id} aria-expanded default`);
        assert.equal(card.toggle.visible, true, `${id} header toggle should stay visible`);
        assert.ok(card.toggle.text.includes(name), `${id} header should show its name`);
        assert.ok(card.toggle.text.includes(CALLING_LATIN[id]), `${id} header should show its latin`);
        assert.ok(card.toggle.text.includes('Apprentice'), `${id} header should show its Apprentice rank`);
        assert.equal(
          card.toggle.text.includes('Doctrinal Office'),
          card.office !== 'free',
          `${id} header office label should follow data-office`
        );
        assert.ok(
          card.blurb && card.blurb.visible && card.blurb.text.length > 20,
          `${id} blurb should stay visible`
        );
        assert.equal(card.progressVisible, true, `${id} standing progressbar should stay visible`);
        assert.equal(card.progressLabel, `${name} standing`, `${id} progressbar label`);
        assert.equal(card.progress, '0', `${id} fresh-boot standing`);

        // Two always-visible status chips, even on collapsed cards.
        assert.equal(card.chips.length, 2, `${id} should render exactly two status chips`);
        const tradeChip = card.chips.find((chip) => chip.text.startsWith('Trade '));
        const spectacleChip = card.chips.find((chip) => chip.text.startsWith('Spectacle '));
        const payout = /\+(\d+)\s*DA/.exec(trade?.text || '');
        assert.equal(
          tradeChip?.text,
          trade?.disabled ? 'Trade locked' : `Trade ready · +${payout?.[1]} DA`,
          `${id} trade status chip should mirror the trade offer`
        );
        assert.equal(
          spectacleChip?.text,
          spectacle?.disabled ? 'Spectacle locked' : 'Spectacle ready',
          `${id} spectacle status chip should mirror the spectacle offer`
        );
        assert.equal(tradeChip?.visible, true, `${id} trade chip should stay visible`);
        assert.equal(spectacleChip?.visible, true, `${id} spectacle chip should stay visible`);

        // The hidden body keeps its offer buttons, boon and subject selectors
        // mounted; hidden={!isExpanded} and aria-expanded agree.
        assert.equal(card.body?.id, `arena-calling-body-${id}`, `${id} body id`);
        assert.equal(card.body?.hidden, !isExpanded, `${id} body hidden default`);
        assert.equal(card.body?.visible, isExpanded, `${id} body visibility default`);
        assert.equal(card.body?.rects > 0, isExpanded, `${id} body layout box default`);
        assert.equal(card.boon?.testid, `arena-calling-boon-${id}`, `${id} boon testid`);
        assert.equal(card.boon?.visible, isExpanded, `${id} boon visibility default`);
        assert.equal(card.buttons.length, 2, `${id} should keep both offer buttons mounted in its body`);
        assert.ok(trade && spectacle, `${id} offer buttons should remain mounted`);
      }

      // Fixture sanity: the fresh roster shows ready and locked chips together.
      const breeder = eightCallingsCard(loaded, 'breeder');
      assert.deepEqual(
        breeder.chips.map((chip) => chip.text),
        ['Trade locked', 'Spectacle locked'],
        'the locked Breeder card should show both locked chips'
      );
      const beastDefault = eightCallingsCard(loaded, expectedDefault);
      assert.equal(beastDefault.chips[0].text, 'Trade locked', 'the Beastmaster trade chip should be locked');
      assert.equal(
        beastDefault.chips[1].text,
        'Spectacle ready',
        'the Beastmaster spectacle chip should be ready'
      );
      const chemBefore = eightCallingsCard(loaded, 'chemist');
      assert.match(
        chemBefore.chips[0].text,
        /^Trade ready · \+\d+ DA$/,
        'the collapsed Chemist card should show its ready trade chip'
      );
      assert.equal(chemBefore.chips[1].text, 'Spectacle locked', 'the Chemist spectacle chip should be locked');

      // --- About details: closed by default, opens to the intro ---------------
      assert.ok(loaded.about, 'the callings about details should render');
      assert.equal(loaded.about.tag, 'DETAILS', 'the about intro should live in a details element');
      assert.equal(loaded.about.open, false, 'the callings about details should start closed');
      assert.equal(loaded.about.summary, 'How the Eight Callings work');
      assert.equal(
        loaded.about.introVisible,
        false,
        'the intro paragraph should not be visible while the details is closed'
      );
      assert.ok(
        loaded.about.intro.startsWith('The Breeder sells pedigree'),
        'the intro copy should live inside the closed details'
      );
      assert.ok(
        loaded.about.intro.includes('Each calling’s spectacle carries its own rank boon onto the sand.'),
        'the closed details should still contain the full intro copy'
      );
      const summaryClicked = await driver.cdp.evaluate(() => {
        const details = document.querySelector('[data-testid="arena-callings-about"]');
        const summary = details?.querySelector('summary');
        if (!details || !summary) return false;
        summary.click();
        return true;
      });
      assert.equal(summaryClicked, true, 'the about summary should be clickable');
      await driver.waitFor(
        () => {
          const details = document.querySelector('[data-testid="arena-callings-about"]');
          const intro = details?.querySelector('p');
          if (!details?.open || !intro) return false;
          return typeof intro.checkVisibility === 'function'
            ? intro.checkVisibility({ checkVisibilityCSS: true, contentVisibilityAuto: true })
            : Boolean(intro.getClientRects().length);
        },
        2500,
        30,
        'opening the callings about details did not reveal the intro'
      );
      const withAbout = await readEightCallings(driver);
      assert.equal(withAbout.about.open, true, 'the about details should open');
      assert.equal(
        withAbout.about.introVisible,
        true,
        'the intro paragraph should be visible after opening the details'
      );

      // --- Accordion interaction: single-open, then close-all -----------------
      const clickToggle = async (id) => {
        const clicked = await driver.cdp.evaluate((callingId) => {
          const button = document.querySelector(`[data-testid="arena-calling-toggle-${callingId}"]`);
          if (!button) return false;
          button.click();
          return true;
        }, id);
        assert.equal(clicked, true, `LA-24: could not click the ${id} accordion toggle`);
      };
      const waitAccordion = (expectedId, label) =>
        driver.waitFor(
          (callingId) => {
            const cards = Array.from(
              document.querySelectorAll('[data-testid="arena-callings"] article[data-calling]')
            );
            const expanded = cards
              .filter(
                (card) =>
                  card.querySelector('button[aria-expanded]')?.getAttribute('aria-expanded') === 'true'
              )
              .map((card) => card.getAttribute('data-calling'));
            if (callingId === null) return expanded.length === 0;
            return expanded.length === 1 && expanded[0] === callingId;
          },
          2500,
          30,
          label,
          [expectedId]
        );

      await clickToggle('chemist');
      await waitAccordion('chemist', 'opening the Chemist calling did not single-open its body');
      const openedChemist = await readEightCallings(driver);
      const chemOpen = eightCallingsCard(openedChemist, 'chemist');
      assert.equal(chemOpen.toggle.expanded, 'true', 'the Chemist toggle should be expanded');
      assert.equal(chemOpen.body.hidden, false, 'the Chemist body should not be hidden when open');
      assert.equal(chemOpen.body.visible, true, 'the Chemist body should be laid out when open');
      for (const card of openedChemist.cards) {
        if (card.id === 'chemist') continue;
        assert.equal(card.toggle.expanded, 'false', `${card.id} should close when Chemist opens`);
        assert.equal(card.body.hidden, true, `${card.id} body should be hidden when Chemist opens`);
        assert.equal(card.body.visible, false, `${card.id} body should not be laid out when Chemist opens`);
      }
      const previousDefault = eightCallingsCard(openedChemist, expectedDefault);
      assert.equal(
        previousDefault.toggle.expanded,
        'false',
        'the previously expanded first-ready calling should close when Chemist opens'
      );
      assert.equal(
        previousDefault.body.hidden,
        true,
        'the previously expanded first-ready body should be hidden while Chemist is open'
      );
      assert.equal(
        previousDefault.buttons.length,
        2,
        'the closed previous card should still keep both offer buttons mounted'
      );

      await clickToggle('chemist');
      await waitAccordion(null, 're-clicking the open Chemist toggle did not close every body');
      const closed = await readEightCallings(driver);
      assert.equal(
        closed.cards.filter((card) => card.expanded).length,
        0,
        'no toggle should report aria-expanded="true" after clicking the open one'
      );
      for (const card of closed.cards) {
        assert.equal(card.toggle.expanded, 'false', `${card.id} should be collapsed after close-all`);
        assert.equal(card.body.hidden, true, `${card.id} body should be hidden after close-all`);
        assert.equal(card.body.visible, false, `${card.id} body should not be laid out after close-all`);
        assert.equal(card.toggle.visible, true, `${card.id} header should remain visible after close-all`);
        assert.equal(card.progressVisible, true, `${card.id} standing should remain visible after close-all`);
        assert.equal(card.chips.length, 2, `${card.id} status chips should remain mounted after close-all`);
        assert.equal(
          card.chips.every((chip) => chip.visible),
          true,
          `${card.id} status chips should remain visible after close-all`
        );
        assert.equal(card.buttons.length, 2, `${card.id} offer buttons should remain mounted after close-all`);
      }

      // --- Reopen Chemist: a ready trade still fires from the expanded body ---
      await clickToggle('chemist');
      await waitAccordion('chemist', 'reopening the Chemist calling did not single-open its body');
      const chemReady = eightCallingsCard(await readEightCallings(driver), 'chemist');
      const chemPayout = Number(/\+(\d+)\s*DA/.exec(chemReady.chips[0].text)?.[1]);
      assert.ok(chemPayout > 0, 'the Chemist ready trade chip should preview a positive payout');
      const chemTreasuryBefore = (await readEightCallings(driver)).treasury;
      await eightCallingsClick(
        driver,
        '[data-testid="arena-calling-trade-chemist"]',
        'Chemist tincture trade from its expanded accordion body'
      );
      await driver.waitFor(
        () => {
          const card = document.querySelector(
            '[data-testid="arena-callings"] article[data-calling="chemist"]'
          );
          const button = document.querySelector('[data-testid="arena-calling-trade-chemist"]');
          return Boolean(
            card &&
              card.getAttribute('data-standing') === '8' &&
              button?.disabled === true &&
              button.getAttribute('title') === 'Already traded this cycle.'
          );
        },
        4000,
        30,
        'the Chemist trade in the opened accordion body did not execute and lock'
      );
      const traded = await readEightCallings(driver);
      const chemAfter = eightCallingsCard(traded, 'chemist');
      assert.equal(chemAfter.toggle.expanded, 'true', 'the Chemist accordion should stay open after its trade');
      assert.equal(chemAfter.body.hidden, false, 'the Chemist body should stay visible after its trade');
      assert.equal(chemAfter.standing, '8', 'the Chemist trade should raise standing to 8');
      assert.equal(chemAfter.chips[0].text, 'Trade locked', 'the Chemist trade chip should turn locked after the trade');
      assert.equal(
        traded.treasury,
        chemTreasuryBefore + chemPayout,
        'the Chemist trade from the expanded body should pay its previewed DA'
      );
      assert.equal(
        eightCallingsCard(traded, expectedDefault).standing,
        '0',
        'the trade must not change another calling standing'
      );

      // --- Arena quick nav: four buttons, four anchors, real scrolling --------
      await driver.cdp.evaluate(() => window.scrollTo(0, 0));
      await driver.waitFor(
        () => window.scrollY === 0,
        3000,
        60,
        'could not reset the Arena scroll to the top before the quick nav check'
      );
      const nav = await driver.cdp.evaluate(() => {
        const bar = document.querySelector('[data-testid="arena-quick-nav"]');
        if (!bar) return null;
        return {
          text: (bar.textContent || '').replace(/\s+/g, ' ').trim(),
          visible: Boolean(bar.getClientRects().length),
          buttons: Array.from(bar.querySelectorAll('button[data-testid]')).map((button) => ({
            id: button.getAttribute('data-testid'),
            text: (button.textContent || '').replace(/\s+/g, ' ').trim(),
            visible: Boolean(button.getClientRects().length),
            disabled: Boolean(button.disabled),
          })),
          targets: ['arena-season-board', 'arena-callings', 'office-practices', 'arena-menagerie'].map(
            (id) => ({ id, exists: Boolean(document.querySelector(`[data-testid="${id}"]`)) })
          ),
        };
      });
      assert.ok(nav, 'arena-quick-nav should render at the top of the Arena tab');
      assert.equal(nav.visible, true, 'arena-quick-nav should be visible at the top of the tab');
      assert.ok(nav.text.includes('Arena quick nav'), 'the quick nav should carry its label');
      assert.deepEqual(
        nav.buttons.map((button) => button.id),
        [
          'arena-quick-nav-tournament',
          'arena-quick-nav-callings',
          'arena-quick-nav-offices',
          'arena-quick-nav-menagerie',
        ],
        'the quick nav should render its four jump buttons in order'
      );
      assert.deepEqual(
        nav.buttons.map((button) => button.text),
        ['Tournament', 'Callings', 'Office Practica', 'Menagerie'],
        'the quick nav button labels'
      );
      for (const button of nav.buttons) {
        assert.equal(button.visible, true, `${button.id} should be visible`);
        assert.equal(button.disabled, false, `${button.id} should be enabled`);
      }
      for (const target of nav.targets) {
        assert.equal(target.exists, true, `Arena quick nav target ${target.id} should exist in the Arena tab`);
      }

      const NAV_STEPS = [
        ['tournament', 'arena-season-board'],
        ['callings', 'arena-callings'],
        ['offices', 'office-practices'],
        ['menagerie', 'arena-menagerie'],
      ];
      for (const [key, targetId] of NAV_STEPS) {
        const before = await driver.cdp.evaluate((target) => {
          const el = document.querySelector(`[data-testid="${target}"]`);
          return {
            y: Math.round(window.scrollY),
            top: Math.round(el.getBoundingClientRect().top),
          };
        }, targetId);
        const clicked = await driver.cdp.evaluate((k) => {
          const button = document.querySelector(`[data-testid="arena-quick-nav-${k}"]`);
          if (!button) return false;
          button.click();
          return true;
        }, key);
        assert.equal(clicked, true, `Arena quick nav button ${key} should be clickable`);
        const landed = await driver.waitFor(
          (target, start) => {
            const el = document.querySelector(`[data-testid="${target}"]`);
            if (!el) return null;
            const top = el.getBoundingClientRect().top;
            const y = window.scrollY;
            if (Math.abs(y - start.y) <= 20 || Math.abs(top - start.top) <= 20) return null;
            const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
            const atTop = top >= -8 && top <= 10;
            const atPageEnd = y >= maxScroll - 2;
            if (!atTop && !atPageEnd) return null;
            return {
              top: Math.round(top),
              y: Math.round(y),
              maxScroll: Math.round(maxScroll),
              atTop,
              atPageEnd,
            };
          },
          7000,
          150,
          `Arena quick nav "${key}" did not scroll ${targetId} to the viewport top (or the page end)`,
          [targetId, before]
        );
        assert.ok(
          landed.atTop || landed.atPageEnd,
          `Arena quick nav "${key}" should land ${targetId} near the top (top=${landed.top}, scrollY=${landed.y}, maxScroll=${landed.maxScroll})`
        );
        if (landed.atTop) {
          assert.ok(
            Math.abs(landed.top) <= 10,
            `Arena quick nav "${key}" should put ${targetId} at the viewport top (got ${landed.top}px)`
          );
        }
      }

      await driver.clearErrorsAndAssertClean('LA-24');
    },
  });

  register({
    id: 'LA-25',
    tier: 1,
    feature: 'LA',
    track: 'living_arena',
    name: 'Wave 20: Servitude shows the granary balance and a red shortfall, Buy Grain turns 40 DA into 25 grain (status, toast and autosave agree), and a real cycle adds working-slave field yield before charging upkeep',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await dismissTransientModals(driver);

      // Let the boot-time autosave debounce settle before rewriting the payload.
      await sleep(900);
      const seeded = await driver.cdp.evaluate((key) => {
        const raw = localStorage.getItem(key);
        if (!raw) return { ok: false, reason: 'no autosave archive' };
        let archive;
        try {
          archive = JSON.parse(raw);
        } catch {
          return { ok: false, reason: 'autosave archive is not valid JSON' };
        }
        const payload = archive?.autosave?.payload;
        const camp = payload?.campaign;
        if (!camp) return { ok: false, reason: 'no campaign in the autosave' };
        if (payload.combat) return { ok: false, reason: 'expected a non-combat autosave' };
        const slave = (id, name, working) => ({
          id,
          name,
          gender: 'male',
          origin: 'Captive',
          capturedCycle: camp.cycle ?? 1,
          stats: { might: 5, agility: 5, intellect: 5, charisma: 5, cunning: 5, resilience: 5 },
          working,
          health: 80,
          workRate: 40,
          rations: 'full',
        });
        // Two living full-ration slaves: one works the fields (+1 grain, eats
        // 2), one idles (eats 1). Upkeep 3, yield 1, stock 1 → short 1.
        camp.slaves = [
          slave('e2e_grain_worker', 'Tiro (E2E Working Slave)', true),
          slave('e2e_grain_idle', 'Otium (E2E Idle Slave)', false),
        ];
        camp.foodStockpile = 1;
        camp.dinarii = 500;
        // Keep the already-unlocked hegemon progression intact for Servitude.
        camp.unlockedOfficeIds = Array.from(
          new Set([...(camp.unlockedOfficeIds || []), 'consiliarius_ethicorum'])
        );
        localStorage.setItem(key, JSON.stringify(archive));
        return {
          ok: true,
          cycle: camp.cycle,
          dinarii: camp.dinarii,
          food: camp.foodStockpile,
          slaves: camp.slaves.map((s) => ({ id: s.id, working: s.working, rations: s.rations })),
        };
      }, SAVE_STORAGE_KEY);
      assert.equal(seeded.ok, true, `LA-25: could not seed the grain autosave (${seeded.reason})`);
      assert.equal(seeded.dinarii, 500, 'seeded purse');
      assert.equal(seeded.food, 1, 'seeded granary');
      assert.deepEqual(
        seeded.slaves.map((s) => [s.working, s.rations]),
        [
          [true, 'full'],
          [false, 'full'],
        ],
        'seeded roster: one working full-ration slave and one idle full-ration slave'
      );

      await loadAutosaveThroughSaveDialog(driver, 'LA-25 grain');

      await driver.clickNavTab(/^Polity$/i);
      await driver.waitFor(
        () => Boolean(document.querySelector('[data-testid="polity-subtab-lineage"]')),
        5000,
        40,
        'LA-25: Polity sub-tabs did not render'
      );
      // Servitude lives inside Polity → Domus & Lineage.
      await driver.clickSelector('[data-testid="polity-subtab-lineage"]');
      await driver.waitFor(
        () => Boolean(document.querySelector('[data-testid="slave-grain-status"]')),
        6000,
        40,
        'LA-25: Servitude grain status did not mount under Polity → Domus & Lineage'
      );

      const readGrain = () =>
        driver.cdp.evaluate(() => {
          const statusEl = document.querySelector('[data-testid="slave-grain-status"]');
          const buy = document.querySelector('[data-testid="slave-buy-grain"]');
          if (!statusEl || !buy) return null;
          const text = (statusEl.textContent || '').replace(/\s+/g, ' ').trim();
          const parsed =
            /^Food (-?\d+(?:\.\d+)?) · fields \+(\d+) · upkeep (\d+)(?: · short (\d+))?$/.exec(text);
          const shortEl = statusEl.querySelector('strong');
          const toast = Array.from(document.querySelectorAll('[role="status"]'))
            .map((el) => (el.textContent || '').replace(/\s+/g, ' ').trim())
            .find((t) => t.includes('grain')) || '';
          return {
            text,
            food: parsed ? Number(parsed[1]) : null,
            yield: parsed ? Number(parsed[2]) : null,
            upkeep: parsed ? Number(parsed[3]) : null,
            shortfall: parsed && parsed[4] != null ? Number(parsed[4]) : 0,
            parsed: Boolean(parsed),
            shortText: shortEl ? (shortEl.textContent || '').replace(/\s+/g, ' ').trim() : null,
            shortColor: shortEl ? getComputedStyle(shortEl).color : null,
            buyText: (buy.textContent || '').replace(/\s+/g, ' ').trim(),
            buyDisabled: Boolean(buy.disabled),
            buyVisible: Boolean(buy.getClientRects().length),
            toast,
          };
        });

      // Scroll the Servitude header into view before asserting.
      await driver.cdp.evaluate(() =>
        document
          .querySelector('[data-testid="slave-grain-status"]')
          ?.scrollIntoView({ block: 'center' })
      );

      const before = await readGrain();
      assert.ok(before, 'LA-25: Servitude grain status/buy controls should be mounted');
      assert.equal(before.parsed, true, `LA-25: unexpected grain status text "${before.text}"`);
      assert.ok(Number.isFinite(before.food), `LA-25: Food must be finite (got ${before.food})`);
      assert.equal(before.food, 1, 'LA-25: seeded Food value');
      assert.equal(before.yield, 1, 'LA-25: fields +Y should equal the one working slave');
      assert.equal(before.upkeep, 3, 'LA-25: upkeep should equal 2 (working) + 1 (idle) full-ration slaves');
      assert.equal(before.shortfall, 1, 'LA-25: shortfall should be upkeep − stock − yield = 1');
      assert.equal(before.text, 'Food 1 · fields +1 · upkeep 3 · short 1', 'LA-25: shortage status text');
      assert.equal(before.shortText, '· short 1', 'LA-25: the red shortfall marker should render');
      const rgb = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(before.shortColor || '');
      assert.ok(rgb, `LA-25: could not read the shortfall colour (${before.shortColor})`);
      assert.ok(
        Number(rgb[1]) > Number(rgb[2]) && Number(rgb[1]) > Number(rgb[3]),
        `LA-25: the shortfall marker should be red (got ${before.shortColor})`
      );
      assert.equal(before.buyVisible, true, 'LA-25: Buy Grain should be visible');
      assert.equal(before.buyDisabled, false, 'LA-25: Buy Grain should be enabled at 500 DA / 1 food');
      assert.equal(
        before.buyText,
        'Buy Grain (+25 · 40 DA)',
        'LA-25: Buy Grain should advertise the batch and price'
      );

      // Real pointer click on the Buy Grain button.
      await driver.clickSelector('[data-testid="slave-buy-grain"]');
      await driver.waitFor(
        () => {
          const text = (
            document.querySelector('[data-testid="slave-grain-status"]')?.textContent || ''
          )
            .replace(/\s+/g, ' ')
            .trim();
          return text === 'Food 26 · fields +1 · upkeep 3';
        },
        4000,
        40,
        'LA-25: grain status did not move from Food 1 · short 1 to Food 26 after Buy Grain'
      );
      const afterBuy = await readGrain();
      assert.equal(afterBuy.food, 26, 'LA-25: +25 grain after the purchase (1 → 26)');
      assert.equal(afterBuy.shortfall, 0, 'LA-25: the shortfall should clear once stock+yield covers upkeep');
      assert.equal(afterBuy.shortText, null, 'LA-25: the red short marker should disappear');
      assert.equal(afterBuy.text, 'Food 26 · fields +1 · upkeep 3', 'LA-25: post-purchase status text');
      assert.match(
        afterBuy.toast,
        /Bought 25 grain for 40 DA/,
        `LA-25: purchase toast missing (got "${afterBuy.toast}")`
      );

      // The debounced autosave must agree with the DOM and toast.
      const savedAfterBuy = await driver.waitFor(
        (key) => {
          const raw = localStorage.getItem(key);
          if (!raw) return null;
          let camp;
          try {
            camp = JSON.parse(raw)?.autosave?.payload?.campaign;
          } catch {
            return null;
          }
          if (!camp) return null;
          if (camp.foodStockpile !== 26 || camp.dinarii !== 460) return null;
          return {
            food: camp.foodStockpile,
            dinarii: camp.dinarii,
            slaves: camp.slaves.map((s) => ({ id: s.id, working: s.working, rations: s.rations })),
          };
        },
        5000,
        80,
        'LA-25: autosave did not persist the Buy Grain purchase (want 26 food / 460 DA)',
        [SAVE_STORAGE_KEY]
      );
      assert.equal(savedAfterBuy.dinarii, seeded.dinarii - 40, 'LA-25: autosave must show Dinarii −40');
      assert.equal(savedAfterBuy.food, before.food + 25, 'LA-25: autosave must show Food +25');
      assert.deepEqual(
        savedAfterBuy.slaves.map((s) => [s.working, s.rations]),
        [
          [true, 'full'],
          [false, 'full'],
        ],
        'LA-25: buying grain must not disturb the slave roster'
      );

      // Advance one real cycle: the field yield comes in before the meals are
      // charged, so 26 + 1 − 3 = 24 food (and nobody starves).
      await driver.clickSelector('[data-testid="polity-advance-cycle-btn"]');
      await driver.waitFor(
        () => {
          const heading = Array.from(document.querySelectorAll('[role="dialog"]')).some((d) =>
            /Seal the Ledger/i.test(d.textContent || '')
          );
          return heading;
        },
        5000,
        40,
        'LA-25: advancing the cycle did not surface the cycle ledger digest'
      );
      await driver.clickButton(/^Seal the Ledger$/i, '[role="dialog"]');
      await driver.waitFor(
        () => {
          const text = (
            document.querySelector('[data-testid="slave-grain-status"]')?.textContent || ''
          )
            .replace(/\s+/g, ' ')
            .trim();
          return text === 'Food 24 · fields +1 · upkeep 3';
        },
        6000,
        50,
        'LA-25: after one cycle the granary should be 24 food (26 + 1 tended − 3 upkeep)'
      );

      const savedAfterCycle = await driver.waitFor(
        (key, expectedCycle) => {
          const raw = localStorage.getItem(key);
          if (!raw) return null;
          let camp;
          try {
            camp = JSON.parse(raw)?.autosave?.payload?.campaign;
          } catch {
            return null;
          }
          if (!camp) return null;
          if (camp.cycle !== expectedCycle || camp.foodStockpile !== 24) return null;
          const living = camp.slaves.filter((s) => s.health > 0);
          return {
            cycle: camp.cycle,
            food: camp.foodStockpile,
            living: living.map((s) => ({ id: s.id, working: s.working, health: s.health })),
          };
        },
        5000,
        80,
        'LA-25: autosave did not persist the post-cycle granary (Food 24, cycle +1)',
        [SAVE_STORAGE_KEY, seeded.cycle + 1]
      );
      assert.equal(savedAfterCycle.food, 24, 'LA-25: working fields yielded +1 before 3 upkeep');
      assert.equal(savedAfterCycle.living.length, 2, 'LA-25: neither fed slave should starve');
      assert.deepEqual(
        savedAfterCycle.living.map((s) => s.working),
        [true, false],
        'LA-25: both slaves should survive the cycle with their assignments intact'
      );
      assert.ok(
        savedAfterCycle.living.every((s) => s.health === 80),
        'LA-25: a fed, non-overworked slave should keep full health'
      );

      await driver.clearErrorsAndAssertClean('LA-25');
    },
  });

  register({
    id: 'LA-26',
    tier: 1,
    feature: 'LA',
    track: 'living_arena',
    name: 'Wave 21: the Servitude Ration policy buttons retier the three-slave pen (working full, idle full, idle reduced) with no health change; per-slave rows show Eats/tends and update with the policy; All reduced / Workers full · idle reduced / Full rations persist through autosave; the limit buttons (Eat More on full, Eat Less on reduced, Work Harder at 100) are disabled and a click on each does not change health twice',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await dismissTransientModals(driver);

      // Let the boot-time autosave debounce settle before rewriting the payload.
      await sleep(900);
      const seeded = await driver.cdp.evaluate((key) => {
        const raw = localStorage.getItem(key);
        if (!raw) return { ok: false, reason: 'no autosave archive' };
        let archive;
        try {
          archive = JSON.parse(raw);
        } catch {
          return { ok: false, reason: 'autosave archive is not valid JSON' };
        }
        const payload = archive?.autosave?.payload;
        const camp = payload?.campaign;
        if (!camp) return { ok: false, reason: 'no campaign in the autosave' };
        if (payload.combat) return { ok: false, reason: 'expected a non-combat autosave' };
        const slave = (id, name, working, rations, health, workRate) => ({
          id,
          name,
          gender: 'male',
          origin: 'Captive',
          capturedCycle: camp.cycle ?? 1,
          stats: { might: 5, agility: 5, intellect: 5, charisma: 5, cunning: 5, resilience: 5 },
          working,
          health,
          workRate,
          rations,
        });
        camp.slaves = [
          slave('e2e_ration_worker', 'Tiro (E2E Working Full)', true, 'full', 80, 85),
          slave('e2e_ration_idle_full', 'Otium (E2E Idle Full)', false, 'full', 70, 40),
          slave('e2e_ration_idle_reduced', 'Ieiunius (E2E Idle Reduced)', false, 'reduced', 60, 25),
        ];
        camp.foodStockpile = 10;
        camp.dinarii = 500;
        // Keep the already-unlocked hegemon progression intact for Servitude.
        camp.unlockedOfficeIds = Array.from(
          new Set([...(camp.unlockedOfficeIds || []), 'consiliarius_ethicorum'])
        );
        localStorage.setItem(key, JSON.stringify(archive));
        return {
          ok: true,
          cycle: camp.cycle,
          dinarii: camp.dinarii,
          food: camp.foodStockpile,
          slaves: camp.slaves.map((s) => ({
            id: s.id,
            working: Boolean(s.working),
            rations: s.rations,
            health: s.health,
            workRate: s.workRate,
          })),
        };
      }, SAVE_STORAGE_KEY);
      assert.equal(seeded.ok, true, `LA-26: could not seed the ration autosave (${seeded.reason})`);
      assert.equal(seeded.food, 10, 'LA-26: seeded granary');
      assert.deepEqual(
        seeded.slaves.map((s) => [s.working, s.rations, s.health, s.workRate]),
        [
          [true, 'full', 80, 85],
          [false, 'full', 70, 40],
          [false, 'reduced', 60, 25],
        ],
        'LA-26: seeded pen = working full, idle full, idle reduced'
      );

      await loadAutosaveThroughSaveDialog(driver, 'LA-26 rations');

      await driver.clickNavTab(/^Polity$/i);
      await driver.waitFor(
        () => Boolean(document.querySelector('[data-testid="polity-subtab-lineage"]')),
        5000,
        40,
        'LA-26: Polity sub-tabs did not render'
      );
      // Servitude lives inside Polity → Domus & Lineage.
      await driver.clickSelector('[data-testid="polity-subtab-lineage"]');
      await driver.waitFor(
        () => Boolean(document.querySelector('[data-testid="slave-ration-policy"]')),
        6000,
        40,
        'LA-26: the Servitude ration policy did not mount under Polity → Domus & Lineage'
      );

      const readRationState = () =>
        driver.cdp.evaluate(() => {
          const policy = document.querySelector('[data-testid="slave-ration-policy"]');
          const section = policy?.closest('section');
          if (!policy || !section) return null;
          const textOf = (el) => (el?.textContent || '').replace(/\s+/g, ' ').trim();
          const policyButtons = Array.from(policy.querySelectorAll('button')).map((b) => ({
            id: b.getAttribute('data-testid') || '',
            text: textOf(b),
            title: b.getAttribute('title') || '',
            disabled: Boolean(b.disabled),
          }));
          const cards = Array.from(section.querySelectorAll('button'))
            .filter((b) => textOf(b) === 'Work Harder')
            .map((btn) => {
              const card = btn.parentElement?.parentElement;
              if (!card) return null;
              const buttons = Array.from(card.querySelectorAll('button')).map((b) => ({
                text: textOf(b),
                disabled: Boolean(b.disabled),
              }));
              const pick = (label) => buttons.find((b) => b.text === label) || null;
              const detail = textOf(card);
              const hp = /HP (-?\d+(?:\.\d+)?)/.exec(detail);
              const work = /Work (-?\d+(?:\.\d+)?)/.exec(detail);
              const food = /Eats (\d+) · tends (\d+)/.exec(detail);
              const eatLess = pick('Eat Less');
              const eatMore = pick('Eat More');
              return {
                name: textOf(card.querySelector('.font-display.font-bold')),
                hp: hp ? Number(hp[1]) : null,
                work: work ? Number(work[1]) : null,
                eats: food ? Number(food[1]) : null,
                tends: food ? Number(food[2]) : null,
                working: Boolean(pick('Working')),
                rations: eatLess?.disabled ? 'reduced' : eatMore?.disabled ? 'full' : 'unknown',
                workHarder: pick('Work Harder'),
                eatLess,
                workLess: pick('Work Less'),
                eatMore,
              };
            })
            .filter(Boolean);
          return {
            policyButtons,
            policyText: textOf(policy),
            cards,
            grain: textOf(section.querySelector('[data-testid="slave-grain-status"]')),
          };
        });

      const readSavedSlaves = () =>
        driver.cdp.evaluate((key) => {
          try {
            const camp = JSON.parse(localStorage.getItem(key) || '{}')?.autosave?.payload?.campaign;
            if (!camp) return null;
            return {
              cycle: camp.cycle,
              food: camp.foodStockpile,
              slaves: (camp.slaves || []).map((s) => ({
                id: s.id,
                rations: s.rations,
                health: s.health,
                workRate: s.workRate,
              })),
            };
          } catch {
            return null;
          }
        }, SAVE_STORAGE_KEY);

      const waitSavedSlaves = (label, rations, health, workRate) =>
        driver.waitFor(
          (key, expRations, expHealth, expWork) => {
            try {
              const camp = JSON.parse(localStorage.getItem(key) || '{}')?.autosave?.payload?.campaign;
              if (!camp || !Array.isArray(camp.slaves) || camp.slaves.length !== expRations.length) {
                return null;
              }
              const matches = camp.slaves.every(
                (s, i) =>
                  s.rations === expRations[i] &&
                  s.health === expHealth[i] &&
                  (expWork == null || s.workRate === expWork[i])
              );
              return matches
                ? {
                    cycle: camp.cycle,
                    food: camp.foodStockpile,
                    slaves: camp.slaves.map((s) => ({
                      id: s.id,
                      rations: s.rations,
                      health: s.health,
                      workRate: s.workRate,
                    })),
                  }
                : null;
            } catch {
              return null;
            }
          },
          5000,
          80,
          `LA-26: autosave did not persist ${label}`,
          [SAVE_STORAGE_KEY, rations, health, workRate ?? null]
        );

      const waitGrain = (text, label) =>
        driver.waitFor(
          (expected) =>
            (document.querySelector('[data-testid="slave-grain-status"]')?.textContent || '')
              .replace(/\s+/g, ' ')
              .trim() === expected,
          4000,
          50,
          label,
          [text]
        );

      const cardOf = (state, name) => state.cards.find((c) => c.name === name);
      const WORKER = 'Tiro (E2E Working Full)';
      const IDLE_FULL = 'Otium (E2E Idle Full)';
      const IDLE_REDUCED = 'Ieiunius (E2E Idle Reduced)';

      const waitCard = async (name, expected, label, timeout = 4000) => {
        const deadline = Date.now() + timeout;
        let last = null;
        while (Date.now() < deadline) {
          const state = await readRationState();
          last = state?.cards.find((c) => c.name === name) || null;
          if (last && Object.entries(expected).every(([key, value]) => last[key] === value)) {
            return last;
          }
          await sleep(60);
        }
        assert.fail(`LA-26: ${label} (last=${JSON.stringify(last)})`);
      };

      // Click a per-slave discipline button through its real DOM node; a
      // disabled button still receives `.click()` (a no-op) so the test can
      // prove the ceiling does not silently repeat its health change.
      const clickSlaveButton = async (name, label) => {
        const res = await driver.cdp.evaluate((slaveName, buttonLabel) => {
          const policy = document.querySelector('[data-testid="slave-ration-policy"]');
          const section = policy?.closest('section');
          if (!section) return { ok: false, reason: 'no servitude section' };
          const textOf = (el) => (el?.textContent || '').replace(/\s+/g, ' ').trim();
          const btn = Array.from(section.querySelectorAll('button')).find(
            (b) =>
              textOf(b) === buttonLabel &&
              textOf(
                b.parentElement?.parentElement?.querySelector('.font-display.font-bold')
              ) === slaveName
          );
          if (!btn) return { ok: false, reason: 'no button for slave' };
          const disabled = Boolean(btn.disabled);
          btn.click();
          return { ok: true, disabled };
        }, name, label);
        assert.equal(
          res.ok,
          true,
          `LA-26: could not find the ${label} button for ${name} (${res.reason || 'unknown'})`
        );
        // Wave 24: an enabled slave order opens the stakes-first Rite of
        // Consequence. Bypass pointer hit-testing (a ceremony overlay may be
        // mounted from the previous order), wait for the armed confirm, then
        // seal it through the real DOM node.
        if (!res.disabled) {
          let armed = false;
          const armDeadline = Date.now() + 4000;
          while (Date.now() < armDeadline) {
            armed = await driver.cdp.evaluate(() => {
              const dialog = document.querySelector('[role="dialog"][aria-labelledby="rite-title"]');
              if (!dialog) return false;
              const confirm = Array.from(dialog.querySelectorAll('button')).find(
                (button) =>
                  !button.disabled && /^Carry out the order$/i.test((button.textContent || '').trim())
              );
              if (!confirm) return false;
              confirm.click();
              return true;
            });
            if (armed) break;
            await sleep(50);
          }
          assert.equal(armed, true, `LA-26: the ${label} wager never armed`);
          await driver.waitFor(
            () => !document.querySelector('[role="dialog"][aria-labelledby="rite-title"]'),
            4000,
            50,
            'LA-26: the slave-order wager did not close'
          );
        }
        return res;
      };

      // --- Baseline: policy buttons, rows, Eats/tends, disabled limits ------
      await driver.cdp.evaluate(() =>
        document
          .querySelector('[data-testid="slave-ration-policy"]')
          ?.scrollIntoView({ block: 'center' })
      );
      const before = await readRationState();
      assert.ok(before, 'LA-26: the Servitude ration panel should render');
      assert.deepEqual(
        before.policyButtons.map((b) => [b.id, b.text]),
        [
          ['slave-ration-policy-all_full', 'Full rations'],
          ['slave-ration-policy-idle_reduced', 'Workers full · idle reduced'],
          ['slave-ration-policy-all_reduced', 'All reduced'],
        ],
        'LA-26: the three policy buttons should carry the exact Wave 21 labels/ids in order'
      );
      assert.equal(
        before.policyText.includes('Ration policy'),
        true,
        'LA-26: the policy row should be labelled Ration policy'
      );
      assert.equal(
        before.policyButtons.some((b) => b.disabled),
        false,
        'LA-26: none of the ration policy buttons should be disabled'
      );
      assert.deepEqual(
        before.cards.map((c) => [c.name, c.working, c.hp, c.work, c.eats, c.tends, c.rations]),
        [
          [WORKER, true, 80, 85, 2, 1, 'full'],
          [IDLE_FULL, false, 70, 40, 1, 0, 'full'],
          [IDLE_REDUCED, false, 60, 25, 0, 0, 'reduced'],
        ],
        'LA-26: baseline rows should show the seeded working full / idle full / idle reduced pen with Eats · tends'
      );
      assert.deepEqual(
        before.cards.map((c) => [
          c.workHarder.disabled,
          c.eatLess.disabled,
          c.workLess.disabled,
          c.eatMore.disabled,
        ]),
        [
          [false, false, false, true],
          [false, false, false, true],
          [false, true, false, false],
        ],
        'LA-26: baseline discipline states — Eat More disabled on full, Eat Less disabled on reduced'
      );
      assert.equal(before.grain, 'Food 10 · fields +1 · upkeep 3', 'LA-26: baseline granary upkeep 3');

      // --- All reduced: every living slave goes reduced, nobody loses health --
      await driver.clickSelector('[data-testid="slave-ration-policy-all_reduced"]');
      await waitGrain(
        'Food 10 · fields +1 · upkeep 1',
        'LA-26: All reduced did not lower the pen upkeep to 1 in the Servitude header'
      );
      const allReduced = await readRationState();
      assert.deepEqual(
        allReduced.cards.map((c) => c.rations),
        ['reduced', 'reduced', 'reduced'],
        'LA-26: All reduced should retier every one of the three living slaves'
      );
      assert.deepEqual(
        allReduced.cards.map((c) => [c.hp, c.work, c.eats, c.tends]),
        [
          [80, 85, 1, 1],
          [70, 40, 0, 0],
          [60, 25, 0, 0],
        ],
        'LA-26: All reduced changes rations only — health and workRate unchanged, Eats/tends reflects reduced'
      );
      assert.deepEqual(
        allReduced.cards.map((c) => [c.eatLess.disabled, c.eatMore.disabled]),
        [
          [true, false],
          [true, false],
          [true, false],
        ],
        'LA-26: once all are reduced, Eat Less is disabled and Eat More enabled on every row'
      );
      const savedAllReduced = await waitSavedSlaves(
        'All reduced',
        ['reduced', 'reduced', 'reduced'],
        [80, 70, 60],
        [85, 40, 25]
      );
      assert.equal(savedAllReduced.cycle, seeded.cycle, 'LA-26: a ration policy must not advance the cycle');
      assert.equal(savedAllReduced.food, seeded.food, 'LA-26: a ration policy must not change the granary stock');

      // --- Workers full · idle reduced: worker back to full, both idle reduced -
      await driver.clickSelector('[data-testid="slave-ration-policy-idle_reduced"]');
      await waitGrain(
        'Food 10 · fields +1 · upkeep 2',
        'LA-26: Workers full · idle reduced did not set the pen upkeep to 2'
      );
      const idlePolicy = await readRationState();
      assert.deepEqual(
        idlePolicy.cards.map((c) => c.rations),
        ['full', 'reduced', 'reduced'],
        'LA-26: Workers full · idle reduced should leave only the working slave on full rations'
      );
      assert.deepEqual(
        idlePolicy.cards.map((c) => [c.hp, c.work, c.eats, c.tends]),
        [
          [80, 85, 2, 1],
          [70, 40, 0, 0],
          [60, 25, 0, 0],
        ],
        'LA-26: the working slave returns to Eats 2 · tends 1 with no health change'
      );
      assert.deepEqual(
        idlePolicy.cards.map((c) => [
          c.workHarder.disabled,
          c.eatLess.disabled,
          c.workLess.disabled,
          c.eatMore.disabled,
        ]),
        [
          [false, false, false, true],
          [false, true, false, false],
          [false, true, false, false],
        ],
        'LA-26: the full worker has Eat More disabled; both reduced idle slaves have Eat Less disabled'
      );
      await waitSavedSlaves(
        'Workers full · idle reduced',
        ['full', 'reduced', 'reduced'],
        [80, 70, 60],
        [85, 40, 25]
      );

      // --- Full rations: the pen back to full, still no health change --------
      await driver.clickSelector('[data-testid="slave-ration-policy-all_full"]');
      await waitGrain(
        'Food 10 · fields +1 · upkeep 4',
        'LA-26: Full rations did not restore the all-full upkeep of 4'
      );
      const allFull = await readRationState();
      assert.deepEqual(
        allFull.cards.map((c) => c.rations),
        ['full', 'full', 'full'],
        'LA-26: Full rations should retier all three living slaves to full'
      );
      assert.deepEqual(
        allFull.cards.map((c) => [c.hp, c.work, c.eats, c.tends]),
        [
          [80, 85, 2, 1],
          [70, 40, 1, 0],
          [60, 25, 1, 0],
        ],
        'LA-26: Full rations changes rations only — health/workRate unchanged, Eats 2/1/1'
      );
      assert.deepEqual(
        allFull.cards.map((c) => [c.eatMore.disabled, c.eatLess.disabled]),
        [
          [true, false],
          [true, false],
          [true, false],
        ],
        'LA-26: Eat More is disabled again on every full-ration slave'
      );
      const savedAllFull = await waitSavedSlaves(
        'Full rations',
        ['full', 'full', 'full'],
        [80, 70, 60],
        [85, 40, 25]
      );
      assert.equal(savedAllFull.cycle, seeded.cycle, 'LA-26: Full rations must not advance the cycle');

      // --- A repeated policy click is safe: same tiers, same health ----------
      await driver.clickSelector('[data-testid="slave-ration-policy-idle_reduced"]');
      await waitGrain(
        'Food 10 · fields +1 · upkeep 2',
        'LA-26: the repeated Workers full · idle reduced click did not restore upkeep 2'
      );
      await waitSavedSlaves(
        'a repeated Workers full · idle reduced click',
        ['full', 'reduced', 'reduced'],
        [80, 70, 60],
        [85, 40, 25]
      );
      const beforeDiscipline = await readRationState();
      assert.deepEqual(
        beforeDiscipline.cards.map((c) => [c.hp, c.work]),
        [
          [80, 85],
          [70, 40],
          [60, 25],
        ],
        'LA-26: repeated policy clicks must not touch health or workRate'
      );

      // --- Work Harder: one normal click, then the ceiling disables the button -
      const harder = await clickSlaveButton(WORKER, 'Work Harder');
      assert.equal(harder.disabled, false, 'LA-26: Work Harder should be enabled at workRate 85');
      await waitCard(
        WORKER,
        { work: 100, hp: 76, rations: 'full' },
        'Work Harder did not take the worker to workRate 100 / health 76'
      );
      const atCeiling = await readRationState();
      assert.equal(
        cardOf(atCeiling, WORKER).workHarder.disabled,
        true,
        'LA-26: Work Harder should be disabled once workRate reaches 100'
      );
      await waitSavedSlaves(
        'Work Harder (workRate 100, health 76)',
        ['full', 'reduced', 'reduced'],
        [76, 70, 60],
        [100, 40, 25]
      );
      const harderRetry = await clickSlaveButton(WORKER, 'Work Harder');
      assert.equal(harderRetry.disabled, true, 'LA-26: Work Harder should stay disabled at the 100 ceiling');
      await sleep(450);
      const afterHarderRetry = await readRationState();
      assert.deepEqual(
        [cardOf(afterHarderRetry, WORKER).hp, cardOf(afterHarderRetry, WORKER).work],
        [76, 100],
        'LA-26: a click on the disabled Work Harder must not cost another 4 health'
      );
      const savedAfterHarderRetry = await readSavedSlaves();
      assert.deepEqual(
        savedAfterHarderRetry.slaves.map((s) => [s.health, s.workRate]),
        [
          [76, 100],
          [70, 40],
          [60, 25],
        ],
        'LA-26: autosave health/workRate must stay unchanged after the repeated Work Harder attempt'
      );

      // --- Eat Less: full → reduced costs 4 health once, then the limit holds --
      const less = await clickSlaveButton(WORKER, 'Eat Less');
      assert.equal(less.disabled, false, 'LA-26: Eat Less should be enabled for the full-ration worker');
      await waitCard(
        WORKER,
        { rations: 'reduced', hp: 72 },
        'Eat Less did not move the worker to reduced rations / health 72'
      );
      const afterLess = await readRationState();
      const workerLess = cardOf(afterLess, WORKER);
      assert.equal(workerLess.eatLess.disabled, true, 'LA-26: Eat Less should disable itself once reduced');
      assert.equal(workerLess.eatMore.disabled, false, 'LA-26: Eat More should enable once reduced');
      assert.deepEqual(
        [workerLess.eats, workerLess.tends, afterLess.grain],
        [1, 1, 'Food 10 · fields +1 · upkeep 1'],
        'LA-26: the reduced worker now reads Eats 1 · tends 1 and the pen upkeep falls to 1'
      );
      await waitSavedSlaves(
        'Eat Less (reduced rations, health 72)',
        ['reduced', 'reduced', 'reduced'],
        [72, 70, 60],
        [100, 40, 25]
      );
      const lessRetry = await clickSlaveButton(WORKER, 'Eat Less');
      assert.equal(lessRetry.disabled, true, 'LA-26: Eat Less should stay disabled once rations are reduced');
      await sleep(450);
      const savedAfterLessRetry = await readSavedSlaves();
      assert.deepEqual(
        savedAfterLessRetry.slaves.map((s) => [s.health, s.rations]),
        [
          [72, 'reduced'],
          [70, 'reduced'],
          [60, 'reduced'],
        ],
        'LA-26: a click on the disabled Eat Less must not cost another 4 health'
      );

      // --- Eat More: reduced → full heals +6 once, then the limit holds -------
      const more = await clickSlaveButton(WORKER, 'Eat More');
      assert.equal(more.disabled, false, 'LA-26: Eat More should be enabled for the reduced worker');
      await waitCard(
        WORKER,
        { rations: 'full', hp: 78 },
        'Eat More did not move the worker back to full rations / health 78'
      );
      const afterMore = await readRationState();
      const workerMore = cardOf(afterMore, WORKER);
      assert.equal(workerMore.eatMore.disabled, true, 'LA-26: Eat More should disable itself once full');
      assert.equal(workerMore.eatLess.disabled, false, 'LA-26: Eat Less should enable once full');
      assert.deepEqual(
        [workerMore.eats, workerMore.tends],
        [2, 1],
        'LA-26: the full worker reads Eats 2 · tends 1 again'
      );
      await waitSavedSlaves(
        'Eat More (full rations, health 78)',
        ['full', 'reduced', 'reduced'],
        [78, 70, 60],
        [100, 40, 25]
      );
      const moreRetry = await clickSlaveButton(WORKER, 'Eat More');
      assert.equal(moreRetry.disabled, true, 'LA-26: Eat More should stay disabled at full rations');
      await sleep(450);
      const savedAfterMoreRetry = await readSavedSlaves();
      assert.deepEqual(
        savedAfterMoreRetry.slaves.map((s) => [s.id, s.rations, s.health, s.workRate]),
        [
          ['e2e_ration_worker', 'full', 78, 100],
          ['e2e_ration_idle_full', 'reduced', 70, 40],
          ['e2e_ration_idle_reduced', 'reduced', 60, 25],
        ],
        'LA-26: a click on the disabled Eat More must not heal again; all three slaves remain and the pen is stable'
      );
      assert.equal(savedAfterMoreRetry.cycle, seeded.cycle, 'LA-26: ration policy and discipline must not advance the cycle');
      assert.equal(savedAfterMoreRetry.food, seeded.food, 'LA-26: ration policy and discipline must not change the granary stock');
      const finalState = await readRationState();
      assert.equal(finalState.cards.length, 3, 'LA-26: the three-slave pen should survive every click');
      assert.equal(finalState.grain, 'Food 10 · fields +1 · upkeep 2', 'LA-26: final granary upkeep (full worker 2 + reduced idle 0 + 0)');

      await driver.clearErrorsAndAssertClean('LA-26');
    },
  });

  register({
    id: 'LA-27',
    tier: 1,
    feature: 'LA',
    track: 'living_arena',
    name: "Wave 22: the six loaded crests render in the Office Practica (five accordion-header crests, the Chancery crest inside the audit strip), the in-power Purse copy and round protocol chips mark each cycle-1 docket protocol with 'His purse · +10 DA', the audit verdict pills are rounded-full, and the 3D World replaces the office dossier crest when the selected office changes while the offices canvas stays non-blank",
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await dismissTransientModals(driver);
      await openEightCallingsPanel(driver);

      // Wave 18 Chancery fixture (Markus in power at cycle 1): the docket
      // protocol for each office is the second of its three (venator, serenity,
      // aversion, rooster_farce, grave).
      const seeded = await seedEightCallingsRoster(driver, null, {
        extraSlave: {
          id: 'e2e_wave22_tier1',
          name: 'Gaius (E2E Tier One)',
          health: 95,
          workRate: 90,
          geneticTier: 1,
        },
        currentOfficeId: 'eugenicist',
        markusInPower: true,
        markusDispleasure: 20,
      });
      assert.equal(seeded.ok, true, `LA-27: could not seed the Wave 22 office fixture: ${seeded.reason}`);
      assert.equal(seeded.markusInPower, true, 'LA-27: Markus Vellus should be in power');
      assert.equal(seeded.cycle, 1, 'LA-27: the autostart fixture is the cycle-1 Chancery docket');
      assert.equal(seeded.currentOfficeId, 'eugenicist', 'LA-27: the seeded autosave should hold the Eugenicist office');
      await loadSeededEightCallings(driver, 'LA-27');

      await driver.waitFor(
        () => Boolean(document.querySelector('[data-testid="office-practices"]')),
        5000,
        30,
        'LA-27: the office practices panel did not mount below the callings panel'
      );
      // The Wave 22 crests are loading="lazy": scroll the panel into the
      // viewport so its headers and audit strip actually request them.
      await driver.cdp.evaluate(() =>
        document
          .querySelector('[data-testid="office-practices"]')
          ?.scrollIntoView({ block: 'start' })
      );
      await driver.waitFor(
        () => {
          const panel = document.querySelector('[data-testid="office-practices"]');
          const images = Array.from(panel?.querySelectorAll('img') || []);
          const crests = Array.from(
            panel?.querySelectorAll(
              '[data-testid^="office-crest-"], [data-testid="office-chancery-crest"]'
            ) || []
          );
          return (
            crests.length === 6 &&
            images.length >= 12 &&
            images.every((img) => img.complete && img.naturalWidth > 0)
          );
        },
        6000,
        50,
        'LA-27: the five office crests, the Chancery crest and the existing art did not all load in the office panel'
      );

      const surface = await driver.cdp.evaluate(() => {
        const panel = document.querySelector('[data-testid="office-practices"]');
        if (!panel) return null;
        const textOf = (el) => (el?.textContent || '').replace(/\s+/g, ' ').trim();
        const imgState = (img) =>
          img
            ? {
                id: img.getAttribute('data-testid') || '',
                src: img.getAttribute('src') || '',
                complete: Boolean(img.complete),
                naturalWidth: img.naturalWidth,
                naturalHeight: img.naturalHeight,
                visible: img.getClientRects().length > 0,
                roundedFull: img.classList.contains('rounded-full'),
                ariaHidden: img.getAttribute('aria-hidden'),
                inToggle:
                  img
                    .closest('button[data-testid^="office-practice-toggle-"]')
                    ?.getAttribute('data-testid') || null,
                width: Math.round(img.getBoundingClientRect().width),
                height: Math.round(img.getBoundingClientRect().height),
              }
            : null;
        const auditStrip = panel.querySelector('[data-testid="office-practica-audit"]');
        const chancery = panel.querySelector('[data-testid="office-chancery-crest"]');
        const chanceryState = imgState(chancery);
        if (chanceryState) {
          chanceryState.inAudit = Boolean(auditStrip && auditStrip.contains(chancery));
          chanceryState.hiddenOnSmall = chancery.classList.contains('hidden');
          chanceryState.visibleOnSmallUp = chancery.classList.contains('sm:block');
        }
        const cards = Array.from(panel.querySelectorAll('article[data-office-practice]')).map(
          (card) => {
            const id = card.getAttribute('data-office-practice') || '';
            return {
              id,
              crest: imgState(card.querySelector(`[data-testid="office-crest-${id}"]`)),
              toggleId:
                card
                  .querySelector('[data-testid^="office-practice-toggle-"]')
                  ?.getAttribute('data-testid') || '',
              purseChips: Array.from(
                card.querySelectorAll('[data-testid^="office-practice-purse-"]')
              ).map((chip) => ({
                id: chip.getAttribute('data-testid') || '',
                text: textOf(chip),
                roundedFull: chip.classList.contains('rounded-full'),
                visible: chip.getClientRects().length > 0,
              })),
              auditChips: Array.from(
                card.querySelectorAll('[data-testid^="office-practice-audit-"]')
              ).map((chip) => ({
                id: chip.getAttribute('data-testid') || '',
                roundedFull: chip.classList.contains('rounded-full'),
                text: textOf(chip),
              })),
            };
          }
        );
        const allPurseChips = Array.from(
          panel.querySelectorAll(
            'article[data-office-practice] [data-testid^="office-practice-purse-"]'
          )
        ).map((chip) => ({
          id: chip.getAttribute('data-testid') || '',
          text: textOf(chip),
          roundedFull: chip.classList.contains('rounded-full'),
          visible: chip.getClientRects().length > 0,
        }));
        return {
          cardIds: cards.map((c) => c.id),
          cards,
          crestCount: panel.querySelectorAll('[data-testid^="office-crest-"]').length,
          chanceryCrest: chanceryState,
          auditStripInPower:
            auditStrip?.getAttribute('data-markus-in-power') ?? null,
          purseCopy: textOf(panel.querySelector('[data-testid="office-practice-purse-copy"]')),
          purseCopyExists: Boolean(
            panel.querySelector('[data-testid="office-practice-purse-copy"]')
          ),
          allPurseChips,
          auditChipCount: cards.reduce((n, card) => n + card.auditChips.length, 0),
          auditChipsAllRounded: cards.every((card) =>
            card.auditChips.every((chip) => chip.roundedFull)
          ),
          allPurseChipsRounded: cards.every((card) =>
            card.purseChips.every((chip) => chip.roundedFull)
          ),
          panelText: textOf(panel),
        };
      });
      assert.ok(surface, 'LA-27: the office practices panel should render in the Arena tab');
      assert.deepEqual(surface.cardIds, OFFICE_PRACTICE_ORDER, 'LA-27: the five office cards in engine order');

      // --- Five loaded crests in the accordion headers -----------------------
      assert.equal(surface.crestCount, 5, 'LA-27: exactly five office-accordion crest images should render');
      const CREST_FILES = {
        eugenicist: 'office_crest_eugenicist.jpg',
        chemist: 'office_crest_chemist.jpg',
        psychiatrist: 'office_crest_psychiatrist.jpg',
        executioner: 'office_crest_executioner.jpg',
        libitinarius: 'office_crest_libitinarius.jpg',
      };
      for (const id of OFFICE_PRACTICE_ORDER) {
        const card = surface.cards.find((c) => c.id === id);
        assert.ok(card, `LA-27: missing ${id} office card`);
        const crest = card.crest;
        assert.ok(crest, `LA-27: the ${id} accordion header is missing its crest image`);
        assert.equal(crest.id, `office-crest-${id}`, `LA-27: the ${id} header crest should carry its testid`);
        assert.match(
          crest.src,
          new RegExp(`/src/assets/images/crests/${CREST_FILES[id].replace('.', '\\.')}$`),
          `LA-27: the ${id} header crest should use the Wave 22 ${CREST_FILES[id]} file`
        );
        assert.equal(crest.complete, true, `LA-27: the ${id} header crest should finish loading`);
        assert.equal(crest.naturalWidth, 512, `LA-27: the ${id} header crest should decode at 512px wide`);
        assert.equal(crest.naturalHeight, 512, `LA-27: the ${id} header crest should decode at 512px high`);
        assert.equal(
          crest.inToggle,
          `office-practice-toggle-${id}`,
          `LA-27: the ${id} crest should sit inside its accordion header button`
        );
        assert.equal(crest.ariaHidden, 'true', `LA-27: the ${id} crest is decorative (aria-hidden)`);
        assert.equal(crest.roundedFull, true, `LA-27: the ${id} crest should be circular (rounded-full)`);
        assert.equal(crest.visible, true, `LA-27: the ${id} header crest should have a layout box even when collapsed`);
        assert.ok(
          crest.width >= 24 && crest.height >= 24,
          `LA-27: the ${id} header crest should render at a legible size (got ${crest.width}x${crest.height})`
        );
        assert.equal(card.toggleId, `office-practice-toggle-${id}`, `LA-27: ${id} toggle id`);
      }

      // --- Chancery crest in the loaded, in-power audit strip ----------------
      const chancery = surface.chanceryCrest;
      assert.ok(chancery, 'LA-27: the audit strip should carry the Chancery crest image');
      assert.match(
        chancery.src,
        /\/src\/assets\/images\/crests\/office_crest_chancery_markus\.jpg$/,
        'LA-27: the audit-strip crest should use the Wave 22 Chancery file'
      );
      assert.equal(chancery.complete, true, 'LA-27: the Chancery crest should finish loading');
      assert.equal(chancery.naturalWidth, 512, 'LA-27: the Chancery crest should decode at 512px wide');
      assert.equal(chancery.naturalHeight, 512, 'LA-27: the Chancery crest should decode at 512px high');
      assert.equal(chancery.inAudit, true, 'LA-27: the Chancery crest should sit inside the audit strip');
      assert.equal(chancery.roundedFull, true, 'LA-27: the Chancery crest should be circular');
      assert.equal(chancery.visible, true, 'LA-27: the Chancery crest should be visible at the 1440px viewport');
      assert.equal(chancery.hiddenOnSmall, true, 'LA-27: the Chancery crest should be hidden on small viewports');
      assert.equal(chancery.visibleOnSmallUp, true, 'LA-27: the Chancery crest should show again from the sm breakpoint');
      assert.equal(surface.auditStripInPower, 'true', 'LA-27: the seeded audit strip should report Markus in power');

      // --- Wave 22 Purse copy and the cycle-1 marked protocol per office -----
      assert.equal(surface.purseCopyExists, true, 'LA-27: the audit strip should carry the Purse copy paragraph');
      assert.equal(
        surface.purseCopy,
        'The Chancery’s Purse · this cycle he pays 10 DA for the marked rite in each office. His audit still takes its due.',
        'LA-27: the in-power Purse copy should be the exact Wave 22 sentence'
      );
      const expectedPurse = [
        ['eugenicist', 'eugenicist-venator'],
        ['chemist', 'chemist-serenity'],
        ['psychiatrist', 'psychiatrist-aversion'],
        ['executioner', 'executioner-rooster_farce'],
        ['libitinarius', 'libitinarius-grave'],
      ];
      assert.deepEqual(
        surface.allPurseChips.map((c) => c.id),
        expectedPurse.map(([, suffix]) => `office-practice-purse-${suffix}`),
        'LA-27: cycle 1 should mark exactly the second protocol of each office'
      );
      assert.equal(surface.allPurseChips.length, 5, 'LA-27: exactly one marked protocol chip per office in power');
      for (const chip of surface.allPurseChips) {
        assert.equal(chip.text, 'His purse · +10 DA', `LA-27: ${chip.id} should read His purse · +10 DA`);
        assert.equal(chip.roundedFull, true, `LA-27: ${chip.id} should be a rounded-full pill`);
      }
      for (const [office, suffix] of expectedPurse) {
        const card = surface.cards.find((c) => c.id === office);
        assert.equal(
          card.purseChips.length,
          1,
          `LA-27: the ${office} card should carry only its one marked-protocol purse chip`
        );
        assert.equal(
          card.purseChips[0].id,
          `office-practice-purse-${suffix}`,
          `LA-27: the ${office} purse chip should be on the cycle-1 docket protocol ${suffix}`
        );
      }
      const eugPurse = surface.cards
        .find((c) => c.id === 'eugenicist')
        .purseChips[0];
      assert.equal(eugPurse.visible, true, 'LA-27: the open Eugenicist card should visibly show its marked Venator purse chip');
      assert.equal(
        surface.panelText.includes('Marked in the margin'),
        false,
        'LA-27: the advisory margin marker must not show while Markus holds the seat'
      );
      assert.equal(surface.allPurseChipsRounded, true, 'LA-27: every Purse chip should be rounded-full');

      // --- Audit verdict pills are rounded-full ------------------------------
      assert.equal(surface.auditChipCount, 15, 'LA-27: all fifteen protocol verdict pills should still render');
      assert.equal(surface.auditChipsAllRounded, true, 'LA-27: every audit verdict pill should carry rounded-full');

      // --- 3D World: the office dossier's crest follows the selected office --
      await driver.navigateToWorld3D();
      await driver.waitFor(
        () => Boolean(document.querySelector('[data-testid="world3d-offices"]')),
        6000,
        40,
        'LA-27: the Doctrinal Offices strip did not mount in the 3D World'
      );
      // Select the Doctrinal Offices landmark first (the held Eugenicist is its default).
      const landmarkClicked = await driver.cdp.evaluate(() => {
        const btn = Array.from(document.querySelectorAll('button')).find(
          (b) => (b.textContent || '').replace(/\s+/g, ' ').trim() === 'Doctrinal Offices'
        );
        if (!btn) return false;
        btn.click();
        return true;
      });
      assert.equal(landmarkClicked, true, 'LA-27: the Doctrinal Offices landmark could not be clicked');
      await driver.waitFor(
        () => (document.querySelector('aside h3')?.textContent || '').trim() === 'Office of the Eugenicist',
        4000,
        40,
        'LA-27: the Doctrinal Offices landmark did not select the held Eugenicist dossier'
      );
      await driver.waitFor(
        () => {
          const img = document.querySelector('aside [data-testid="world3d-office-dossier-crest"]');
          return Boolean(
            img &&
              img.complete &&
              img.naturalWidth > 0 &&
              /\/src\/assets\/images\/crests\/office_crest_eugenicist\.jpg$/.test(
                img.getAttribute('src') || ''
              )
          );
        },
        4000,
        40,
        'LA-27: the selected Eugenicist dossier did not load its Wave 22 crest'
      );
      const readDossierCrest = () =>
        driver.cdp.evaluate(() => {
          const aside = document.querySelector('aside');
          const crest = aside?.querySelector(
            '[data-testid="world3d-office-dossier-crest"]'
          ) ?? null;
          const stageImage = aside?.querySelector('img[alt]:not([aria-hidden="true"])') ?? null;
          return {
            title: (aside?.querySelector('h3')?.textContent || '').trim(),
            crest: crest
              ? {
                  src: crest.getAttribute('src') || '',
                  complete: Boolean(crest.complete),
                  naturalWidth: crest.naturalWidth,
                  naturalHeight: crest.naturalHeight,
                  visible: crest.getClientRects().length > 0,
                  roundedFull: crest.classList.contains('rounded-full'),
                  ariaHidden: crest.getAttribute('aria-hidden'),
                  count: aside.querySelectorAll(
                    '[data-testid="world3d-office-dossier-crest"]'
                  ).length,
                  width: Math.round(crest.getBoundingClientRect().width),
                  height: Math.round(crest.getBoundingClientRect().height),
                }
              : null,
            stageImage: stageImage
              ? {
                  src: stageImage.getAttribute('src') || '',
                  complete: Boolean(stageImage.complete),
                  naturalWidth: stageImage.naturalWidth,
                }
              : null,
          };
        });
      const eugDossier = await readDossierCrest();
      assert.equal(eugDossier.title, 'Office of the Eugenicist', 'LA-27: the Eugenicist dossier should be selected');
      assert.ok(eugDossier.crest, 'LA-27: selecting an office should add the 3D dossier crest');
      assert.match(
        eugDossier.crest.src,
        /\/src\/assets\/images\/crests\/office_crest_eugenicist\.jpg$/,
        'LA-27: the Eugenicist dossier crest should use the Eugenicist crest file'
      );
      assert.equal(eugDossier.crest.complete, true, 'LA-27: the Eugenicist dossier crest should finish loading');
      assert.equal(eugDossier.crest.naturalWidth, 512, 'LA-27: the dossier crest should decode at 512px wide');
      assert.equal(eugDossier.crest.naturalHeight, 512, 'LA-27: the dossier crest should decode at 512px high');
      assert.equal(eugDossier.crest.visible, true, 'LA-27: the Eugenicist dossier crest should be visible');
      assert.equal(eugDossier.crest.count, 1, 'LA-27: exactly one dossier crest should overlay the selected office plate');
      assert.equal(eugDossier.crest.roundedFull, true, 'LA-27: the dossier crest should be circular');
      assert.equal(eugDossier.crest.ariaHidden, 'true', 'LA-27: the dossier crest is decorative');
      assert.ok(
        eugDossier.crest.width >= 40 && eugDossier.crest.height >= 40,
        `LA-27: the dossier crest should render at a legible size (got ${eugDossier.crest.width}x${eugDossier.crest.height})`
      );
      assert.match(
        eugDossier.stageImage?.src || '',
        /office_eugenicist_magister_generis\.jpg$/,
        'LA-27: the existing Eugenicist dossier art should remain the stage image'
      );

      // Switch to another office through its chip: the crest must follow.
      const chemistClicked = await driver.cdp.evaluate(() => {
        const btn = document.querySelector('[data-testid="world3d-office-chip-chemist"]');
        if (!btn) return false;
        btn.click();
        return true;
      });
      assert.equal(chemistClicked, true, 'LA-27: the Chemist office chip could not be clicked');
      await driver.waitFor(
        () => (document.querySelector('aside h3')?.textContent || '').trim() === 'Office of the Chemist',
        4000,
        40,
        'LA-27: clicking the Chemist chip did not switch the 3D dossier'
      );
      await driver.waitFor(
        () => {
          const img = document.querySelector('aside [data-testid="world3d-office-dossier-crest"]');
          return Boolean(
            img &&
              img.complete &&
              img.naturalWidth > 0 &&
              /\/src\/assets\/images\/crests\/office_crest_chemist\.jpg$/.test(
                img.getAttribute('src') || ''
              )
          );
        },
        4000,
        40,
        'LA-27: switching to the Chemist dossier did not swap in the Chemist crest'
      );
      const chemDossier = await readDossierCrest();
      assert.equal(chemDossier.title, 'Office of the Chemist', 'LA-27: the Chemist dossier should be selected');
      assert.ok(chemDossier.crest, 'LA-27: the Chemist dossier should still show its crest');
      assert.match(
        chemDossier.crest.src,
        /\/src\/assets\/images\/crests\/office_crest_chemist\.jpg$/,
        'LA-27: selecting the Chemist should swap the dossier crest to the Chemist file'
      );
      assert.equal(chemDossier.crest.complete, true, 'LA-27: the Chemist dossier crest should finish loading');
      assert.equal(chemDossier.crest.visible, true, 'LA-27: the Chemist dossier crest should be visible');
      assert.equal(chemDossier.crest.count, 1, 'LA-27: still exactly one dossier crest after the office switch');

      // Canvas proof: the 3D offices camera is alive and rendering a non-blank frame.
      const canvas = await driver.getCanvasInfo(WORLD_CANVAS_SELECTOR);
      assert.equal(canvas.found, true, 'LA-27: the 3D World canvas should be mounted');
      assert.equal(canvas.hasContext, true, 'LA-27: the 3D World canvas should hold a live WebGL context');
      assert.equal(canvas.contextLost, false, 'LA-27: the 3D World WebGL context must not be lost');
      assert.ok(
        canvas.width >= 200 && canvas.height >= 200,
        `LA-27: the 3D World canvas should have a real layout box (got ${JSON.stringify(canvas)})`
      );
      let worldPng = null;
      let worldStats = null;
      for (let attempt = 0; attempt < 6; attempt += 1) {
        worldPng = await driver.captureCanvasPng(WORLD_CANVAS_SELECTOR);
        worldStats = analyzePng(worldPng);
        if (!worldStats.isBlank) break;
        await sleep(300);
      }
      assert.equal(
        worldStats.isBlank,
        false,
        `LA-27: the 3D World canvas is blank at the Doctrinal Offices camera (colors=${worldStats.uniqueSampleColors}, nonBg=${worldStats.nonBackgroundRatio})`
      );
      assert.ok(
        worldStats.uniqueSampleColors > 12,
        `LA-27: the offices canvas should render a rich frame (got ${worldStats.uniqueSampleColors} sample colours)`
      );

      await driver.clearErrorsAndAssertClean('LA-27');
    },
  });

  register({
    id: 'LA-28',
    tier: 1,
    feature: 'LA',
    track: 'living_arena',
    name: "Wave 24: care is once per cycle — Rehabilitate on a feral inmate pays only +2 ethics (was +6), psyche +30, criminal record −15, returns psychState steady and stamps lastCareCycle; the button then disables with the exact reason title and a forced DOM click changes nothing; one real cycle re-enables it; the held Libitinarius card alone shows 15 aether pips with 14 filled and reads '281/300 aether · 19 free · Study up to +20'",
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await dismissTransientModals(driver);

      const INMATE_ID = 'e2e_wave24_inmate';
      // Let the boot-time autosave debounce settle before rewriting its payload.
      await sleep(900);
      const seeded = await driver.cdp.evaluate(
        (key, inmateId) => {
          const raw = localStorage.getItem(key);
          if (!raw) return { ok: false, reason: 'no autosave archive' };
          let archive;
          try {
            archive = JSON.parse(raw);
          } catch {
            return { ok: false, reason: 'autosave archive is not valid JSON' };
          }
          const payload = archive?.autosave?.payload;
          const camp = payload?.campaign;
          if (!camp) return { ok: false, reason: 'no campaign in the autosave' };
          if (payload.combat) return { ok: false, reason: 'expected a non-combat autosave before seeding' };
          camp.dinarii = 500;
          camp.ethicalScore = 20;
          camp.energyStockpile = 281;
          // One feral inmate: 42 psyche / 30 record are the pre-care fixture,
          // and no lastCareCycle means the legacy-save path is eligible now.
          camp.asylumInmates = [
            {
              id: inmateId,
              name: 'Livia (E2E Inmate)',
              originKind: 'citizen',
              originId: 'cit_e2e_wave24',
              psyche: 42,
              disorder: 'E2E Melancholia',
              criminalRecord: 30,
              institutionalized: true,
              enslaved: false,
              tortured: false,
              committedCycle: camp.cycle ?? 1,
              psychState: 'feral',
            },
          ];
          // Wave 24 fixture: hold the Libitinarius office so its accordion is
          // the default-open card and its aether strip is visible (the base
          // autostart chain already satisfies the hegemon progression).
          camp.currentOfficeId = 'libitinarius';
          camp.unlockedOfficeIds = Array.from(
            new Set([...(camp.unlockedOfficeIds || []), 'libitinarius'])
          );
          localStorage.setItem(key, JSON.stringify(archive));
          return {
            ok: true,
            cycle: camp.cycle,
            ethicalScore: camp.ethicalScore,
            dinarii: camp.dinarii,
            energyStockpile: camp.energyStockpile,
            currentOfficeId: camp.currentOfficeId,
            inmates: camp.asylumInmates.length,
          };
        },
        SAVE_STORAGE_KEY,
        INMATE_ID
      );
      assert.equal(seeded.ok, true, `LA-28: could not seed the Wave 24 autosave (${seeded.reason})`);
      assert.equal(seeded.ethicalScore, 20, 'LA-28: seeded ethics');
      assert.equal(seeded.ethicalScore + 2, 22, 'LA-28: care should lift ethics 20 → 22, not 20 → 26');
      assert.equal(seeded.dinarii, 500, 'LA-28: seeded purse');
      assert.equal(seeded.energyStockpile, 281, 'LA-28: seeded aether stock');
      assert.equal(seeded.currentOfficeId, 'libitinarius', 'LA-28: the Libitinarius office should be held');
      assert.equal(seeded.inmates, 1, 'LA-28: exactly one seeded asylum inmate');

      await loadAutosaveThroughSaveDialog(driver, 'LA-28 care');

      // --- Care cap: Polity → Citizens → Insane Asylum ------------------------
      await driver.clickNavTab(/^Polity$/i);
      await driver.waitFor(
        () => Boolean(document.querySelector('[data-testid="polity-subtab-citizens"]')),
        5000,
        40,
        'LA-28: Polity sub-tabs did not render'
      );
      await driver.clickSelector('[data-testid="polity-subtab-citizens"]');
      const rehabSelector = `[data-testid="inmate-rehabilitate-${INMATE_ID}"]`;
      await driver.waitFor(
        (sel) => Boolean(document.querySelector(sel)),
        6000,
        40,
        'LA-28: the Rehabilitate button did not mount under Polity → Citizens',
        [rehabSelector]
      );

      const readCare = () =>
        driver.cdp.evaluate(
          (sel, inmateId) => {
            const btn = document.querySelector(sel);
            if (!btn) return null;
            const rect = btn.getBoundingClientRect();
            const section = btn.closest('section');
            const ethics = Array.from(document.querySelectorAll('strong'))
              .map((el) => (el.textContent || '').replace(/\s+/g, ' ').trim())
              .filter((text) => /^Pragmatic Citizen \(\+\d+\)$/.test(text));
            const status = Array.from(document.querySelectorAll('[role="status"]')).find((el) =>
              /Already received care this cycle\./.test(el.textContent || '')
            );
            return {
              disabled: Boolean(btn.disabled),
              title: btn.getAttribute('title'),
              text: (btn.textContent || '').replace(/\s+/g, ' ').trim(),
              className: btn.className,
              visible: btn.getClientRects().length > 0,
              inViewport: rect.width > 0 && rect.top >= 0 && rect.bottom <= window.innerHeight,
              sectionHeading: section
                ? (section.querySelector('h3')?.textContent || '').replace(/\s+/g, ' ').trim()
                : '',
              ethics,
              toast: status
                ? (status.querySelector('span')?.textContent || '').replace(/\s+/g, ' ').trim()
                : null,
            };
          },
          [rehabSelector, INMATE_ID]
        );

      // Scroll the button into view before asserting (the asylum sits mid-page).
      await driver.cdp.evaluate((sel) => {
        document.querySelector(sel)?.scrollIntoView({ block: 'center' });
      }, rehabSelector);
      await sleep(120);
      const before = await readCare();
      assert.ok(before, 'LA-28: the Rehabilitate button should be mounted');
      assert.equal(before.disabled, false, 'LA-28: a never-treated inmate should be eligible');
      assert.equal(before.title, null, 'LA-28: an eligible Rehabilitate button should have no reason title');
      assert.equal(before.text, 'Rehabilitate', 'LA-28: Rehabilitate button label');
      assert.equal(before.visible, true, 'LA-28: the Rehabilitate button should be visible after scrolling');
      assert.equal(before.inViewport, true, 'LA-28: the Rehabilitate button should sit in the 1440×900 viewport after scrolling');
      assert.ok(before.sectionHeading.includes('Insane Asylum'), `LA-28: expected the Insane Asylum section (got "${before.sectionHeading}")`);
      assert.deepEqual(before.ethics, ['Pragmatic Citizen (+20)'], 'LA-28: the Polity ethics strip should read +20 before care');
      assert.equal(before.className.includes('opacity-40'), false, 'LA-28: an eligible button must not look disabled');

      // Real mouse click via the AppDriver (scroll → element center → CDP click).
      await driver.clickSelector(rehabSelector);

      const cared = await driver.waitFor(
        (key, inmateId, cycle) => {
          const raw = localStorage.getItem(key);
          if (!raw) return null;
          let camp;
          try {
            camp = JSON.parse(raw)?.autosave?.payload?.campaign;
          } catch {
            return null;
          }
          if (!camp) return null;
          const inmate = (camp.asylumInmates || []).find((i) => i.id === inmateId);
          if (!inmate || inmate.lastCareCycle !== cycle) return null;
          return {
            cycle: camp.cycle,
            ethicalScore: camp.ethicalScore,
            dinarii: camp.dinarii,
            energyStockpile: camp.energyStockpile,
            psyche: inmate.psyche,
            criminalRecord: inmate.criminalRecord,
            psychState: inmate.psychState,
            lastCareCycle: inmate.lastCareCycle,
            markusBriefing: camp.markusBriefing ?? null,
            careDeeds: (camp.deeds || []).filter(
              (d) => d?.kind === 'mercy' && d?.note === 'Rehabilitated Livia (E2E Inmate) by care.'
            ).length,
          };
        },
        6000,
        60,
        'LA-28: autosave did not persist the care visit (lastCareCycle === cycle)',
        [SAVE_STORAGE_KEY, INMATE_ID, seeded.cycle]
      );
      assert.equal(cared.cycle, seeded.cycle, 'LA-28: care must not advance the cycle');
      assert.equal(cared.ethicalScore, 22, 'LA-28: care now pays +2 ethics (20 → 22), not the old +6');
      assert.equal(cared.psyche, 72, 'LA-28: care adds +30 psyche (42 → 72)');
      assert.equal(cared.criminalRecord, 15, 'LA-28: care removes 15 criminal record (30 → 15)');
      assert.equal(cared.psychState, 'steady', 'LA-28: care unwinds feral conditioning and returns psychState steady');
      assert.equal(cared.lastCareCycle, seeded.cycle, 'LA-28: lastCareCycle is stamped with the current cycle');
      assert.equal(cared.dinarii, 500, 'LA-28: care is free in dinarii');
      assert.equal(cared.energyStockpile, 281, 'LA-28: care must not touch the aether stockpile');
      assert.equal(cared.careDeeds, 1, 'LA-28: exactly one mercy deed recorded');
      assert.equal(
        cared.markusBriefing,
        'Livia (E2E Inmate) was healed by care, not cruelty. Their psyche recovers toward wholeness and their arena condition returns to steady.',
        'LA-28: the care briefing should carry the exact care sentence'
      );

      // The button now locks itself for the rest of the cycle.
      const after = await driver.waitFor(
        (sel) => {
          const btn = document.querySelector(sel);
          if (!btn || !btn.disabled) return null;
          const rect = btn.getBoundingClientRect();
          return {
            disabled: Boolean(btn.disabled),
            title: btn.getAttribute('title'),
            className: btn.className,
            visible: btn.getClientRects().length > 0,
            inViewport: rect.width > 0 && rect.top >= 0 && rect.bottom <= window.innerHeight,
            ethics: Array.from(document.querySelectorAll('strong'))
              .map((el) => (el.textContent || '').replace(/\s+/g, ' ').trim())
              .filter((text) => /^Pragmatic Citizen \(\+\d+\)$/.test(text)),
          };
        },
        3000,
        50,
        'LA-28: the Rehabilitate button did not disable itself after care',
        [rehabSelector]
      );
      assert.equal(after.disabled, true, 'LA-28: the cared-for inmate button should be disabled');
      assert.equal(after.title, 'Already received care this cycle.', 'LA-28: the disabled button title should give the exact reason');
      assert.ok(after.className.includes('opacity-40'), `LA-28: disabled button should carry opacity-40 (got "${after.className}")`);
      assert.ok(after.className.includes('cursor-not-allowed'), 'LA-28: disabled button should carry cursor-not-allowed');
      assert.equal(after.visible, true, 'LA-28: the disabled button should stay mounted and visible');
      assert.equal(after.inViewport, true, 'LA-28: the disabled button should stay in the viewport');
      assert.deepEqual(after.ethics, ['Pragmatic Citizen (+22)'], 'LA-28: the Polity ethics strip should read +22 after care');
      assert.equal(cared.ethicalScore - seeded.ethicalScore, 2, 'LA-28: the autosaved ethics delta is exactly +2');

      // Forced DOM attempt: re-enable the control, strip its title, click it.
      // React does not dispatch the handler for a control it believes is
      // disabled; either way the autosave must not move and no second care
      // may land, so the ethics/psyche/record/deed stay exactly where they are.
      const forced = await driver.cdp.evaluate((sel) => {
        const btn = document.querySelector(sel);
        if (!btn) return { ok: false, reason: 'button missing' };
        btn.disabled = false;
        btn.removeAttribute('title');
        btn.click();
        return { ok: true };
      }, rehabSelector);
      assert.equal(forced.ok, true, `LA-28: forced DOM attempt could not run (${forced.reason})`);

      // Wait past the autosave debounce and confirm nothing moved.
      await sleep(1100);
      const afterForced = await driver.cdp.evaluate(
        (key, inmateId) => {
          const raw = localStorage.getItem(key);
          if (!raw) return null;
          let camp;
          try {
            camp = JSON.parse(raw)?.autosave?.payload?.campaign;
          } catch {
            return null;
          }
          if (!camp) return null;
          const inmate = (camp.asylumInmates || []).find((i) => i.id === inmateId);
          if (!inmate) return null;
          return {
            ethicalScore: camp.ethicalScore,
            psyche: inmate.psyche,
            criminalRecord: inmate.criminalRecord,
            psychState: inmate.psychState,
            lastCareCycle: inmate.lastCareCycle,
            careDeeds: (camp.deeds || []).filter(
              (d) => d?.kind === 'mercy' && d?.note === 'Rehabilitated Livia (E2E Inmate) by care.'
            ).length,
          };
        },
        SAVE_STORAGE_KEY,
        INMATE_ID
      );
      assert.ok(afterForced, 'LA-28: autosave should still hold the inmate after the forced attempt');
      assert.equal(afterForced.ethicalScore, 22, 'LA-28: a forced same-cycle attempt must not pay ethics again');
      assert.equal(afterForced.psyche, 72, 'LA-28: a forced same-cycle attempt must not heal psyche again');
      assert.equal(afterForced.criminalRecord, 15, 'LA-28: a forced same-cycle attempt must not erase record again');
      assert.equal(afterForced.psychState, 'steady', 'LA-28: psychState stays steady');
      assert.equal(afterForced.lastCareCycle, seeded.cycle, 'LA-28: lastCareCycle is unchanged by the refusal');
      assert.equal(afterForced.careDeeds, 1, 'LA-28: a forced same-cycle attempt must not record another deed');

      // Re-mount the Citizens view: a fresh read must still show the cycle
      // lock (disabled + exact title) from the persisted lastCareCycle.
      await driver.clickSelector('[data-testid="polity-subtab-overview"]');
      await driver.waitFor(
        () => Boolean(document.querySelector('[data-testid="polity-subtab-citizens"]')),
        4000,
        40,
        'LA-28: Polity sub-tabs should remain after the forced attempt'
      );
      await driver.clickSelector('[data-testid="polity-subtab-citizens"]');
      const relocked = await driver.waitFor(
        (sel) => {
          const btn = document.querySelector(sel);
          if (!btn || !btn.disabled) return null;
          btn.scrollIntoView({ block: 'center' });
          return { title: btn.getAttribute('title'), disabled: Boolean(btn.disabled) };
        },
        5000,
        50,
        'LA-28: a fresh Citizens mount did not re-apply the care lock',
        [rehabSelector]
      );
      assert.equal(relocked.disabled, true, 'LA-28: the re-mounted button should be disabled again');
      assert.equal(relocked.title, 'Already received care this cycle.', 'LA-28: the re-mounted button should carry the exact reason title');

      // --- Libitinarius aether pips (the held card, default-open) -------------
      await driver.clickSelector('[data-testid="polity-subtab-arena"]');
      await driver.waitFor(
        () => Boolean(document.querySelector('[data-testid="office-practices"]')),
        6000,
        40,
        'LA-28: the Doctrinal Office Practica panel did not mount under Polity → Arena'
      );
      await driver.waitFor(
        (sel) => {
          const strip = document.querySelector(sel);
          if (!strip || !strip.getClientRects().length) return false;
          return strip.querySelectorAll('[data-filled]').length === 15;
        },
        6000,
        50,
        'LA-28: the Libitinarius office-aether-pips strip did not render 15 visible pips',
        ['[data-testid="office-aether-pips"]']
      );
      await driver.cdp.evaluate(() => {
        document
          .querySelector('[data-testid="office-aether-pips"]')
          ?.scrollIntoView({ block: 'center' });
      });
      await sleep(150);

      const pips = await driver.cdp.evaluate(() => {
        const strips = Array.from(document.querySelectorAll('[data-testid="office-aether-pips"]'));
        const strip = strips[0];
        if (!strip) return null;
        const card = strip.closest('article[data-office-practice]');
        const toggle = card?.querySelector('[data-testid="office-practice-toggle-libitinarius"]');
        const body = card?.querySelector('#office-practice-body-libitinarius');
        const pips = Array.from(strip.querySelectorAll('[data-filled]'));
        const rect = strip.getBoundingClientRect();
        const p = (el) => (el?.textContent || '').replace(/\s+/g, ' ').trim();
        const filledBg = pips[0] ? getComputedStyle(pips[0]).backgroundColor : null;
        const emptyBg = pips[14] ? getComputedStyle(pips[14]).backgroundColor : null;
        return {
          stripCount: strips.length,
          cardOffice: card?.getAttribute('data-office-practice') ?? null,
          officeHeld: card?.getAttribute('data-practice-office-held') ?? null,
          toggleExpanded: toggle?.getAttribute('aria-expanded') ?? null,
          bodyHidden: body ? Boolean(body.hidden) : null,
          cardCount: document.querySelectorAll('article[data-office-practice]').length,
          cardStripCounts: Array.from(document.querySelectorAll('article[data-office-practice]')).map((a) => ({
            office: a.getAttribute('data-office-practice'),
            strips: a.querySelectorAll('[data-testid="office-aether-pips"]').length,
          })),
          total: pips.length,
          filled: pips.filter((pip) => pip.getAttribute('data-filled') === 'true').length,
          flags: pips.map((pip) => pip.getAttribute('data-filled')),
          text: p(strip.querySelector(':scope > span')),
          stripText: p(strip),
          visible: strip.getClientRects().length > 0,
          inViewport: rect.width > 0 && rect.height > 0 && rect.top >= 0 && rect.bottom <= window.innerHeight,
          width: rect.width,
          height: rect.height,
          pipWidths: pips.map((pip) => pip.getBoundingClientRect().width),
          pipHeights: pips.map((pip) => pip.getBoundingClientRect().height),
          filledBg,
          emptyBg,
          allPipsHaveBox: pips.every((pip) => pip.getClientRects().length > 0 && pip.getBoundingClientRect().width > 0),
        };
      });
      assert.ok(pips, 'LA-28: office-aether-pips should be mounted on the held Libitinarius card');
      assert.equal(pips.stripCount, 1, 'LA-28: exactly one aether pip strip should exist (Libitinarius only)');
      assert.equal(pips.cardCount, 5, 'LA-28: all five office cards should still render');
      assert.equal(pips.cardOffice, 'libitinarius', 'LA-28: the pip strip belongs to the Libitinarius card');
      assert.equal(pips.officeHeld, 'true', 'LA-28: the Libitinarius office should be held in this fixture');
      assert.equal(pips.toggleExpanded, 'true', 'LA-28: the held Libitinarius accordion should be open by default');
      assert.equal(pips.bodyHidden, false, 'LA-28: the Libitinarius card body should not be hidden');
      for (const card of pips.cardStripCounts) {
        assert.equal(
          card.strips,
          card.office === 'libitinarius' ? 1 : 0,
          `LA-28: only the Libitinarius card may render office-aether-pips (got ${card.office}:${card.strips})`
        );
      }
      assert.equal(pips.total, 15, 'LA-28: 300 aether capacity should draw ceil(300/20) = 15 pips');
      assert.equal(pips.filled, 14, 'LA-28: floor(281/20) = 14 pips should be filled');
      assert.equal(pips.flags.slice(0, 14).every((flag) => flag === 'true'), true, 'LA-28: the first 14 pips should be data-filled="true"');
      assert.equal(pips.flags[14], 'false', 'LA-28: the 15th pip should be data-filled="false"');
      assert.equal(pips.text, '281/300 aether · 19 free · Study up to +20', 'LA-28: exact aether readout under the pips');
      assert.equal(pips.visible, true, 'LA-28: the aether strip should be visible once scrolled into view');
      assert.equal(pips.inViewport, true, 'LA-28: the aether strip should sit inside the 1440×900 viewport after scrolling');
      assert.ok(pips.width > 100 && pips.height > 0, `LA-28: the aether strip should have a real layout box (got ${pips.width}x${pips.height})`);
      assert.equal(pips.allPipsHaveBox, true, 'LA-28: all 15 pips should have a non-zero layout box');
      assert.ok(pips.pipWidths.every((w) => w >= 8), `LA-28: pips should render as legible 8px marks (got ${JSON.stringify(pips.pipWidths)})`);
      assert.notEqual(pips.filledBg, pips.emptyBg, 'LA-28: filled and empty pips should be visually distinct');

      // --- Next cycle: care reopens ------------------------------------------
      // (after the aether assertions, since a real cycle alters the stockpile)
      await driver.clickSelector('[data-testid="polity-advance-cycle-btn"]');
      await driver.waitFor(
        () => {
          return Array.from(document.querySelectorAll('[role="dialog"]')).some((d) =>
            /Seal the Ledger/i.test(d.textContent || '')
          );
        },
        5000,
        40,
        'LA-28: advancing the cycle did not surface the cycle ledger digest'
      );
      await driver.clickButton(/^Seal the Ledger$/i, '[role="dialog"]');
      const nextCycle = await driver.waitFor(
        (key, expectedCycle, inmateId, priorCycle) => {
          const raw = localStorage.getItem(key);
          if (!raw) return null;
          let camp;
          try {
            camp = JSON.parse(raw)?.autosave?.payload?.campaign;
          } catch {
            return null;
          }
          if (!camp || camp.cycle !== expectedCycle) return null;
          const inmate = (camp.asylumInmates || []).find((i) => i.id === inmateId);
          if (!inmate) return null;
          return {
            cycle: camp.cycle,
            lastCareCycle: inmate.lastCareCycle,
            priorCycle,
          };
        },
        7000,
        80,
        'LA-28: the autosave did not advance to the next cycle',
        [SAVE_STORAGE_KEY, seeded.cycle + 1, INMATE_ID, seeded.cycle]
      );
      assert.equal(nextCycle.cycle, seeded.cycle + 1, 'LA-28: a real cycle should advance the campaign by one');
      assert.equal(nextCycle.lastCareCycle, seeded.cycle, 'LA-28: the old-cycle stamp survives the cycle advance');

      // Close any post-cycle briefing modal, then re-open Citizens.
      await dismissTransientModals(driver);
      await driver.waitFor(
        () => Boolean(document.querySelector('[data-testid="polity-subtab-citizens"]')),
        5000,
        40,
        'LA-28: Polity sub-tabs should remain after the cycle advance'
      );
      await driver.clickSelector('[data-testid="polity-subtab-citizens"]');
      const reopened = await driver.waitFor(
        (sel) => {
          const btn = document.querySelector(sel);
          if (!btn || btn.disabled || btn.hasAttribute('title')) return null;
          btn.scrollIntoView({ block: 'center' });
          return {
            disabled: Boolean(btn.disabled),
            title: btn.getAttribute('title'),
            className: btn.className,
            visible: btn.getClientRects().length > 0,
          };
        },
        6000,
        50,
        'LA-28: Rehabilitate did not re-enable on the next cycle',
        [rehabSelector]
      );
      assert.equal(reopened.disabled, false, 'LA-28: care should be available again on the next cycle');
      assert.equal(reopened.title, null, 'LA-28: the re-enabled button should drop the reason title');
      assert.equal(reopened.className.includes('opacity-40'), false, 'LA-28: the re-enabled button should drop the disabled styling');
      assert.equal(reopened.visible, true, 'LA-28: the re-enabled button should be visible after scrolling');

      await driver.clearErrorsAndAssertClean('LA-28');
    },
  });

  register({
    id: 'LA-29',
    tier: 1,
    feature: 'LA',
    track: 'living_arena',
    name: 'The World in the Stands: the arena seats up to three named foreign envoys',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.launchGladiatorGamesWatch();
      await driver.waitFor(
        () => Boolean(document.querySelector('[data-testid="arena-envoys"]')),
        8000,
        40,
        'World in the Stands strip did not mount'
      );
      const info = await driver.cdp.evaluate(() => {
        const strip = document.querySelector('[data-testid="arena-envoys"]');
        const envoys = Array.from(document.querySelectorAll('[data-testid^="arena-envoy-"]')).map((el) => ({
          id: el.getAttribute('data-testid'),
          mood: el.getAttribute('data-mood'),
          standing: Number(el.getAttribute('data-standing')),
          text: (el.textContent || '').replace(/\s+/g, ' ').trim(),
        }));
        return {
          count: Number(strip?.getAttribute('data-envoy-count') ?? -1),
          text: (strip?.textContent || '').replace(/\s+/g, ' ').trim(),
          envoys,
        };
      });
      assert.equal(info.count, 3, 'three courts should send envoys by default');
      assert.equal(info.envoys.length, 3, 'the strip should render three envoy chips');
      assert.ok(/World in the Stands/.test(info.text), 'strip should carry its title');
      for (const envoy of info.envoys) {
        assert.ok(/^arena-envoy-/.test(envoy.id), 'each envoy chip has a per-nation test id');
        assert.ok(
          ['admiring', 'warm', 'neutral', 'wary', 'scornful'].includes(envoy.mood),
          `unexpected envoy mood ${envoy.mood}`
        );
        assert.ok(Number.isFinite(envoy.standing), 'envoy standing should be numeric');
      assert.ok(envoy.text.length > 3, 'envoy chip should name the envoy and his court');
      }
      await driver.clearErrorsAndAssertClean('LA-25');
    },
  });

  register({
    id: 'LA-30',
    tier: 1,
    feature: 'LA',
    track: 'living_arena',
    name: "Wave 26: the held Executioner's Office Practica sentence preview prices Rooster Farce live — +72 DA at intel 20, then +160 DA after choosing the intel-100 prisoner — and mounts only inside the Executioner card",
    async run(driver) {
      const LOW = { id: 'e2e_wave26_captive_20', name: 'Sextus (E2E Low Intel)' };
      const HIGH = { id: 'e2e_wave26_captive_100', name: 'Marcus (E2E High Intel)' };
      const SELECTOR = '[data-testid="office-practice-subject-executioner"]';
      const PREVIEW = '[data-testid="office-executioner-preview"]';
      const previewText = (name, purse, intel) =>
        `Sentence preview · Rooster Farce on ${name}: +${purse} DA (intel ${intel}) · Public Example +4 dominance · Quiet Mercy +4 ethics`;

      await driver.resetAndBoot('?autostart=1');
      await dismissTransientModals(driver);
      // Let the boot-time autosave debounce settle before rewriting its payload.
      await sleep(900);
      const seeded = await driver.cdp.evaluate(
        (key, low, high) => {
          const raw = localStorage.getItem(key);
          if (!raw) return { ok: false, reason: 'no autosave archive' };
          let archive;
          try {
            archive = JSON.parse(raw);
          } catch {
            return { ok: false, reason: 'autosave archive is not valid JSON' };
          }
          const payload = archive?.autosave?.payload;
          const camp = payload?.campaign;
          if (!camp) return { ok: false, reason: 'no campaign in the autosave' };
          if (payload.combat) return { ok: false, reason: 'expected a non-combat autosave before seeding' };
          const nationId = camp.nations?.[0]?.id ?? 'e2e_nation';
          const nationName = camp.nations?.[0]?.name ?? 'E2E Enemy';
          camp.prisoners = [
            {
              id: low.id,
              name: low.name,
              originNationId: nationId,
              originNationName: nationName,
              source: 'siege',
              capturedCycle: camp.cycle ?? 1,
              infoValue: 20,
              broken: false,
              psychState: 'steady',
            },
            {
              id: high.id,
              name: high.name,
              originNationId: nationId,
              originNationName: nationName,
              source: 'siege',
              capturedCycle: camp.cycle ?? 1,
              infoValue: 100,
              broken: false,
              psychState: 'steady',
            },
          ];
          // Wave 26 fixture: hold the Executioner office so its accordion is the
          // default-open card and the sentence preview is visible.
          camp.currentOfficeId = 'executioner';
          camp.unlockedOfficeIds = Array.from(
            new Set([...(camp.unlockedOfficeIds || []), 'executioner'])
          );
          localStorage.setItem(key, JSON.stringify(archive));
          return {
            ok: true,
            cycle: camp.cycle,
            currentOfficeId: camp.currentOfficeId,
            prisoners: camp.prisoners.map((p) => ({ id: p.id, infoValue: p.infoValue })),
          };
        },
        SAVE_STORAGE_KEY,
        LOW,
        HIGH
      );
      assert.equal(seeded.ok, true, `LA-30: could not seed the Wave 26 autosave (${seeded.reason})`);
      assert.equal(seeded.currentOfficeId, 'executioner', 'LA-30: the Executioner office should be held');
      assert.deepEqual(
        seeded.prisoners,
        [
          { id: LOW.id, infoValue: 20 },
          { id: HIGH.id, infoValue: 100 },
        ],
        'LA-30: the fixture should carry two prisoners at intel 20 and 100'
      );

      await loadAutosaveThroughSaveDialog(driver, 'LA-30 executioner preview');
      await driver.clickNavTab(/^Polity$/i);
      await driver.waitFor(
        () => Boolean(document.querySelector('[data-testid="polity-subtab-arena"]')),
        5000,
        40,
        'LA-30: Polity sub-tabs did not render'
      );
      await driver.clickSelector('[data-testid="polity-subtab-arena"]');
      await driver.waitFor(
        () => Boolean(document.querySelector('[data-testid="office-practices"]')),
        6000,
        40,
        'LA-30: the Doctrinal Office Practica panel did not mount under Polity → Arena'
      );

      const readPreview = () =>
        driver.cdp.evaluate(
          (sel, previewSel) => {
            const select = document.querySelector(sel);
            const preview = document.querySelector(previewSel);
            const card = document.querySelector('article[data-office-practice="executioner"]');
            if (!select || !preview || !card) return null;
            const textOf = (el) => (el?.textContent || '').replace(/\s+/g, ' ').trim();
            const toggle = card.querySelector('[data-testid="office-practice-toggle-executioner"]');
            const body = card.querySelector('#office-practice-body-executioner');
            const rect = preview.getBoundingClientRect();
            return {
              selectId: select.getAttribute('data-testid'),
              selectAria: select.getAttribute('aria-label'),
              selectValue: select.value,
              options: Array.from(select.options).map((option) => ({
                value: option.value,
                text: textOf(option),
              })),
              previewCount: document.querySelectorAll(previewSel).length,
              previewText: textOf(preview),
              previewStrong: textOf(preview.querySelector('strong')),
              previewTag: preview.tagName,
              previewInExecutioner: card.contains(preview),
              previewVisible: preview.getClientRects().length > 0 && rect.width > 0 && rect.height > 0,
              officeHeld: card.getAttribute('data-practice-office-held'),
              toggleExpanded: toggle?.getAttribute('aria-expanded') ?? null,
              bodyHidden: body ? Boolean(body.hidden) : null,
              cardCount: document.querySelectorAll('article[data-office-practice]').length,
              perCard: Array.from(document.querySelectorAll('article[data-office-practice]')).map(
                (article) => ({
                  office: article.getAttribute('data-office-practice'),
                  previews: article.querySelectorAll(previewSel).length,
                })
              ),
            };
          },
          SELECTOR,
          PREVIEW
        );

      // --- Default subject: the first prisoner at intel 20 -------------------
      const mounted = await driver.waitFor(
        (sel, previewSel) => {
          const select = document.querySelector(sel);
          const preview = document.querySelector(previewSel);
          return Boolean(select && preview && preview.getClientRects().length);
        },
        5000,
        40,
        'LA-30: the Executioner subject selector and sentence preview did not mount visibly',
        [SELECTOR, PREVIEW]
      );
      assert.equal(mounted, true, 'LA-30: the held Executioner preview should be mounted and visible');
      const initial = await readPreview();
      assert.ok(initial, 'LA-30: could not read the initial Executioner preview');
      assert.equal(initial.cardCount, 5, 'LA-30: all five office cards should render');
      assert.equal(initial.officeHeld, 'true', 'LA-30: the Executioner office should be held');
      assert.equal(initial.toggleExpanded, 'true', 'LA-30: the held Executioner accordion should be open by default');
      assert.equal(initial.bodyHidden, false, 'LA-30: the Executioner card body should not be hidden');
      assert.equal(initial.selectId, 'office-practice-subject-executioner', 'LA-30: the subject select testid');
      assert.equal(initial.selectAria, 'Executioner practice subject', 'LA-30: the subject select aria-label');
      assert.equal(initial.selectValue, LOW.id, 'LA-30: the selector should default to the first prisoner');
      assert.deepEqual(
        initial.options,
        [
          { value: LOW.id, text: `${LOW.name} — war captive · intel 20` },
          { value: HIGH.id, text: `${HIGH.name} — war captive · intel 100` },
        ],
        'LA-30: the Executioner selector should list both prisoners with their intel'
      );
      assert.equal(initial.previewCount, 1, 'LA-30: exactly one speech preview should mount');
      assert.equal(initial.previewTag, 'P', 'LA-30: the preview should be the paragraph with the testid');
      assert.equal(initial.previewInExecutioner, true, 'LA-30: the preview should live inside the Executioner card');
      assert.equal(initial.previewVisible, true, 'LA-30: the preview should be visible');
      assert.deepEqual(
        initial.perCard,
        [
          { office: 'eugenicist', previews: 0 },
          { office: 'chemist', previews: 0 },
          { office: 'psychiatrist', previews: 0 },
          { office: 'executioner', previews: 1 },
          { office: 'libitinarius', previews: 0 },
        ],
        'LA-30: only the Executioner card may render office-executioner-preview'
      );
      assert.equal(
        initial.previewText,
        previewText(LOW.name, 72, 20),
        'LA-30: the default intel-20 preview should price Rooster Farce at 50 + round(20 × 1.1) = +72 DA'
      );
      assert.equal(initial.previewStrong, '+72 DA', 'LA-30: the purse should be the emphasized +72 DA');

      // --- Choose the intel-100 prisoner through React's real onChange path --
      const changed = await driver.cdp.evaluate(
        (sel, nextValue) => {
          const el = document.querySelector(sel);
          if (!el) return { ok: false, reason: `no select ${sel}` };
          const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set;
          setter.call(el, nextValue);
          el.dispatchEvent(new Event('input', { bubbles: true }));
          el.dispatchEvent(new Event('change', { bubbles: true }));
          return { ok: true, value: el.value };
        },
        SELECTOR,
        HIGH.id
      );
      assert.equal(changed.ok, true, `LA-30: could not choose the second prisoner (${changed.reason || ''})`);
      assert.equal(changed.value, HIGH.id, 'LA-30: the select should hold the intel-100 prisoner');
      const chosen = await driver.waitFor(
        (sel, previewSel, expectedName, expectedValue) => {
          const select = document.querySelector(sel);
          const preview = document.querySelector(previewSel);
          if (!select || select.value !== expectedValue) return null;
          const text = (preview?.textContent || '').replace(/\s+/g, ' ').trim();
          if (!text.includes(`Rooster Farce on ${expectedName}:`)) return null;
          return text;
        },
        4000,
        40,
        'LA-30: choosing the intel-100 prisoner did not re-price the preview live',
        [SELECTOR, PREVIEW, HIGH.name, HIGH.id]
      );
      assert.equal(
        chosen,
        previewText(HIGH.name, 160, 100),
        'LA-30: the intel-100 preview should price Rooster Farce at 50 + round(100 × 1.1) = +160 DA'
      );
      const after = await readPreview();
      assert.ok(after, 'LA-30: could not re-read the Executioner preview after choosing');
      assert.equal(after.selectValue, HIGH.id, 'LA-30: the selector should keep the chosen intel-100 prisoner');
      assert.deepEqual(after.options, initial.options, 'LA-30: choosing a subject must not drop the other option');
      assert.equal(after.previewCount, 1, 'LA-30: still exactly one preview after the switch');
      assert.equal(after.previewInExecutioner, true, 'LA-30: the updated preview stays on the Executioner card');
      assert.equal(after.previewStrong, '+160 DA', 'LA-30: the updated purse should be emphasized +160 DA');

      // --- Opening another office card must not create a second preview ------
      await driver.clickSelector('[data-testid="office-practice-toggle-chemist"]');
      const expanded = await driver.waitFor(
        (sel, previewSel) => {
          const chemBody = document.querySelector('#office-practice-body-chemist');
          const chemCard = document.querySelector('article[data-office-practice="chemist"]');
          const toggle = document.querySelector('[data-testid="office-practice-toggle-chemist"]');
          if (!chemBody || chemBody.hidden || !chemBody.getClientRects().length) return null;
          return {
            toggleExpanded: toggle?.getAttribute('aria-expanded') ?? null,
            previewsTotal: document.querySelectorAll(previewSel).length,
            previewsInChemist: chemCard?.querySelectorAll(previewSel).length ?? -1,
            executionerPreviewText: (document
              .querySelector('article[data-office-practice="executioner"]')
              ?.querySelector(previewSel)?.textContent || '')
              .replace(/\s+/g, ' ')
              .trim(),
          };
        },
        4000,
        40,
        'LA-30: opening the Chemist card should not disturb the Executioner preview',
        [SELECTOR, PREVIEW]
      );
      assert.equal(expanded.toggleExpanded, 'true', 'LA-30: the Chemist accordion should open on click');
      assert.equal(expanded.previewsTotal, 1, 'LA-30: opening the Chemist card must not mount another preview');
      assert.equal(expanded.previewsInChemist, 0, 'LA-30: the Chemist card must never render the Executioner preview');
      assert.equal(
        expanded.executionerPreviewText,
        previewText(HIGH.name, 160, 100),
        'LA-30: the Executioner preview should stay priced for the chosen intel-100 prisoner'
      );

      await driver.clearErrorsAndAssertClean('LA-30');
    },
  });

  register({
    id: 'LA-31',
    tier: 1,
    feature: 'LA',
    track: 'living_arena',
    name: 'Arena Armory gear is fitted, shown in the armory list and worn by the gladiator in the arena show',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await dismissTransientModals(driver);

      // Let the boot-time autosave debounce settle before rewriting its payload.
      await sleep(900);
      // Seed the active beast with a comical armory fitting in the autosave.
      let seeded = 'not seeded';
      for (let attempt = 0; attempt < 25 && seeded !== 'ok'; attempt += 1) {
        seeded = await driver.cdp.evaluate(() => {
          const key = 'lex_atlantis_imperium_slots_v2';
          const raw = localStorage.getItem(key);
          if (!raw) return 'no archive';
          const archive = JSON.parse(raw);
          const campaign = archive?.autosave?.payload?.campaign;
          if (!campaign) return 'no autosave campaign';
          const petId = campaign.activePetId || campaign.pets?.find((p) => p.tamed)?.id;
          if (!petId) return 'no active pet to fit';
          campaign.arenaArmory = Array.from(
            new Set([...(campaign.arenaArmory || []), 'rubber_chicken'])
          );
          campaign.arenaWeaponLoadouts = {
            ...(campaign.arenaWeaponLoadouts || {}),
            [`beast:${petId}`]: 'rubber_chicken',
          };
          localStorage.setItem(key, JSON.stringify(archive));
          return 'ok';
        });
        if (seeded !== 'ok') await sleep(200);
      }
      assert.equal(
        seeded,
        'ok',
        `the armory fitting must be seeded into the autosave (got: ${seeded})`
      );

      await loadAutosaveThroughSaveDialog(driver, 'LA-31');
      await sleep(250);
      await dismissTransientModals(driver);

      await driver.clickNavTab(/^(Polity|Vetting.*)$/i);
      await driver.clickSelector('[data-testid="polity-subtab-arena"]');
      await driver.waitFor(
        () => Boolean(document.querySelector('[data-testid="arena-armory-fitted"]')),
        5000,
        40,
        'LA-31: Currently fitted panel did not render in the armory'
      );
      const armory = await driver.cdp.evaluate(() => {
        const fitted = document.querySelector('[data-testid="arena-armory-fitted"]');
        return {
          text: (fitted?.textContent || '').replace(/\s+/g, ' ').trim(),
          chip: Boolean(document.querySelector('[data-testid^="arena-fitted-beast:"]')),
        };
      });
      assert.ok(
        armory.text.includes('Ceremonial Rubber Chicken'),
        `LA-31: the armory list should name the fitted gear (got: ${armory.text.slice(0, 120)})`
      );
      assert.equal(armory.chip, true, 'LA-31: a per-fighter fitted chip should render');

      // Enter the arena show and read the fighter rail.
      await driver.clickSelector('[data-testid="arena-gladiator-games-btn"]');
      await driver.waitFor(
        () => Boolean(document.querySelector('[data-testid="arena-fighter-rail"]')),
        9000,
        40,
        'LA-31: arena fighter rail did not render'
      );
      const rail = await driver.cdp.evaluate(() => {
        const cards = Array.from(
          document.querySelectorAll('[data-testid="arena-fighter-card"]')
        ).map((el) => ({
          unitId: el.getAttribute('data-unit-id') || '',
          weapon: el.getAttribute('data-weapon') || '',
          gear: el.getAttribute('data-gear') || '',
          text: (el.textContent || '').replace(/\s+/g, ' ').trim(),
        }));
        return { cards };
      });
      const gearedCard = rail.cards.find((card) => card.gear === 'rubber_chicken');
      assert.ok(gearedCard, `LA-31: a fighter card should carry data-gear="rubber_chicken" (${JSON.stringify(rail.cards.map((c) => [c.unitId, c.gear, c.weapon]))})`);
      assert.ok(
        /Ceremonial Rubber Chicken/i.test(gearedCard.weapon) ||
          /Ceremonial Rubber Chicken/i.test(gearedCard.text),
        `LA-31: the fighter should be labelled with the gear (got ${gearedCard.weapon})`
      );

      await driver.clearErrorsAndAssertClean('LA-31');
    },
  });

  register({
    id: 'LA-32',
    tier: 1,
    feature: 'LA',
    track: 'living_arena',
    name: 'Wave 29: the held Psychiatrist shows a live Ludi Asyli statline preview for two non-enslaved inmates (Steady 34/9/0 then Feral 31/11/0) inside the Psychiatrist card only, hides it when the card collapses, and the Polity asylum list shows the effective psych state of an enslaved inpatient from its slave_asylum_<id> twin (Feral, not raw Steady)',
    async run(driver) {
      const STEADY_ID = 'e2e_calling_inmate';
      const FERAL_ID = 'e2e_wave29_feral';
      const TWIN_ID = 'e2e_wave29_twinned';
      const PSYCH_SELECT = '[data-testid="office-practice-subject-psychiatrist"]';
      const PSYCH_PREVIEW = '[data-testid="office-psych-arena-preview"]';
      const PSYCH_TOGGLE = '[data-testid="office-practice-toggle-psychiatrist"]';
      const HEAD = 'On the sand, before calling boons (Ludi Asyli 34 HP · 9 ATK · 0 shield): ';
      const TAIL =
        ' · Serene 34 HP · 9 ATK · 8 SHD · Devout 39 HP · 8 ATK · 4 SHD · Feral 31 HP · 11 ATK · 0 SHD';
      const STEADY_TEXT = `${HEAD}now Steady 34 HP · 9 ATK · 0 SHD${TAIL}`;
      const FERAL_TEXT = `${HEAD}now Feral 31 HP · 11 ATK · 0 SHD${TAIL}`;
      const STEADY_LABEL = 'Steady — no arena effect';
      const FERAL_LABEL = 'Feral — +15% attack (min +2), −10% max HP';

      await driver.resetAndBoot('?autostart=1');
      await dismissTransientModals(driver);
      await openEightCallingsPanel(driver);

      // Wave 29 fixture: Psychiatrist held, two non-enslaved inmates (steady,
      // feral) plus an enslaved inmate whose condition lives on its slave twin.
      const seeded = await seedEightCallingsRoster(driver, null, {
        extraInmate: {
          id: FERAL_ID,
          name: 'Livia (E2E Feral)',
          psyche: 37,
          criminalRecord: 11,
          disorder: 'E2E Mania',
        },
        currentOfficeId: 'psychiatrist',
      });
      assert.equal(seeded.ok, true, `LA-32: could not seed the Wave 29 fixture: ${seeded.reason}`);
      assert.equal(seeded.currentOfficeId, 'psychiatrist', 'LA-32: the Psychiatrist office should be held');
      assert.equal(seeded.inmates, 2, 'LA-32: the helper should seed the two non-enslaved inmates first');

      const wave29 = await driver.cdp.evaluate(
        (key, steadyId, feralId, twinId) => {
          const raw = localStorage.getItem(key);
          if (!raw) return { ok: false, reason: 'no autosave archive' };
          let archive;
          try {
            archive = JSON.parse(raw);
          } catch {
            return { ok: false, reason: 'autosave archive is not valid JSON' };
          }
          const camp = archive?.autosave?.payload?.campaign;
          if (!camp) return { ok: false, reason: 'no campaign in the autosave' };
          const byId = Object.fromEntries((camp.asylumInmates || []).map((i) => [i.id, i]));
          if (!byId[steadyId] || !byId[feralId]) {
            return { ok: false, reason: 'the seeded inmates were not found' };
          }
          byId[steadyId].psychState = 'steady';
          byId[feralId].psychState = 'feral';
          const twinInmate = {
            ...byId[steadyId],
            id: twinId,
            name: 'Brutus (E2E Enslaved)',
            originId: 'cit_e2e_wave29_twin',
            psyche: 51,
            disorder: 'E2E Melancholia',
            criminalRecord: 27,
            psychState: 'steady',
            enslaved: true,
          };
          camp.asylumInmates.push(twinInmate);
          const template =
            (camp.slaves || []).find((s) => s.id === 'e2e_calling_slave') || (camp.slaves || [])[0];
          if (!template) return { ok: false, reason: 'no slave template to clone the twin from' };
          camp.slaves.push({
            ...template,
            id: `slave_asylum_${twinId}`,
            name: twinInmate.name,
            psychState: 'feral',
          });
          localStorage.setItem(key, JSON.stringify(archive));
          return {
            ok: true,
            inmateIds: camp.asylumInmates.map((i) => i.id),
            twinState: twinInmate.psychState,
            twinSlaveState: camp.slaves.find((s) => s.id === `slave_asylum_${twinId}`)?.psychState ?? null,
          };
        },
        SAVE_STORAGE_KEY,
        STEADY_ID,
        FERAL_ID,
        TWIN_ID
      );
      assert.equal(wave29.ok, true, `LA-32: could not seed the Wave 29 psych states (${wave29.reason})`);
      assert.deepEqual(
        wave29.inmateIds,
        [STEADY_ID, FERAL_ID, TWIN_ID],
        'LA-32: the asylum roster should hold steady, feral and the enslaved inpatient in order'
      );
      assert.equal(wave29.twinState, 'steady', 'LA-32: the enslaved inmate record keeps its raw Steady state');
      assert.equal(wave29.twinSlaveState, 'feral', 'LA-32: the slave twin carries the moved Feral state');

      await loadSeededEightCallings(driver, 'LA-32');
      await driver.waitFor(
        () => Boolean(document.querySelector('[data-testid="office-practices"]')),
        6000,
        40,
        'LA-32: the Doctrinal Office Practica panel did not mount under Polity → Arena'
      );
      await driver.waitFor(
        (sel) => {
          const el = document.querySelector(sel);
          return Boolean(el && el.getClientRects().length && el.getBoundingClientRect().height > 0);
        },
        6000,
        50,
        'LA-32: the Psychiatrist arena preview did not become visible',
        [PSYCH_PREVIEW]
      );

      const readPsych = () =>
        driver.cdp.evaluate(
          (previewSel, selectSel, toggleSel) => {
            const panel = document.querySelector('[data-testid="office-practices"]');
            if (!panel) return null;
            const textOf = (el) => (el?.textContent || '').replace(/\s+/g, ' ').trim();
            const preview = panel.querySelector(previewSel);
            const card = preview?.closest('article[data-office-practice]');
            const body = card?.querySelector('[id="office-practice-body-psychiatrist"]');
            const select = panel.querySelector(selectSel);
            const toggle = panel.querySelector(toggleSel);
            const cards = Array.from(panel.querySelectorAll('article[data-office-practice]'));
            return {
              panelTitle: textOf(panel.querySelector('h4')),
              cardCount: cards.length,
              previewCount: panel.querySelectorAll(previewSel).length,
              previewTag: preview?.tagName ?? null,
              previewText: textOf(preview),
              previewCard: card?.getAttribute('data-office-practice') ?? null,
              previewVisible: Boolean(preview && preview.getClientRects().length > 0),
              previewInViewport: (() => {
                if (!preview) return false;
                const r = preview.getBoundingClientRect();
                return r.width > 0 && r.height > 0 && r.top >= 0 && r.bottom <= window.innerHeight;
              })(),
              previewBox: preview
                ? { width: preview.getBoundingClientRect().width, height: preview.getBoundingClientRect().height }
                : null,
              previewClosestHidden: preview ? Boolean(preview.closest('[hidden]')) : null,
              bodyHidden: body ? Boolean(body.hidden) : null,
              bodyRects: body ? body.getClientRects().length : null,
              toggleExpanded: toggle?.getAttribute('aria-expanded') ?? null,
              selectValue: select?.value ?? null,
              selectAria: select?.getAttribute('aria-label') ?? null,
              selectDisabled: select ? Boolean(select.disabled) : null,
              selectOptions: Array.from(select?.options || []).map((o) => ({
                value: o.value,
                text: textOf(o),
              })),
              cards: cards.map((c) => ({
                office: c.getAttribute('data-office-practice'),
                previews: c.querySelectorAll(previewSel).length,
                held: c.getAttribute('data-practice-office-held'),
                expanded: c
                  .querySelector('[data-testid^="office-practice-toggle-"]')
                  ?.getAttribute('aria-expanded') ?? null,
                bodyHidden: Boolean(c.querySelector('[id^="office-practice-body-"]')?.hidden),
              })),
            };
          },
          PSYCH_PREVIEW,
          PSYCH_SELECT,
          PSYCH_TOGGLE
        );

      // The practica sits well below the fold on the Arena tab; bring the
      // preview into the 1440×900 viewport before asserting it can be seen.
      await driver.cdp.evaluate(
        (sel) => {
          document.querySelector(sel)?.scrollIntoView({ block: 'center' });
        },
        PSYCH_PREVIEW
      );
      await sleep(150);

      // --- Steady (default = first eligible non-enslaved inmate) -------------
      const steady = await readPsych();
      assert.ok(steady, 'LA-32: the office panel should render in the Arena tab');
      assert.equal(steady.panelTitle, 'Doctrinal Office Practica', 'LA-32: the panel title');
      assert.equal(steady.cardCount, 5, 'LA-32: all five office cards should render');
      assert.equal(steady.previewCount, 1, 'LA-32: exactly one arena preview should mount');
      assert.equal(steady.previewTag, 'P', 'LA-32: the preview should be a paragraph');
      assert.equal(steady.previewCard, 'psychiatrist', 'LA-32: the preview should sit inside the Psychiatrist card');
      assert.deepEqual(
        steady.cards.map((c) => [c.office, c.previews]),
        [
          ['eugenicist', 0],
          ['chemist', 0],
          ['psychiatrist', 1],
          ['executioner', 0],
          ['libitinarius', 0],
        ],
        'LA-32: only the Psychiatrist card may render office-psych-arena-preview'
      );
      const steadyCard = steady.cards.find((c) => c.office === 'psychiatrist');
      assert.equal(steadyCard.held, 'true', 'LA-32: the Psychiatrist card should be office-held');
      assert.equal(steadyCard.expanded, 'true', 'LA-32: the held Psychiatrist accordion should be open by default');
      assert.equal(steadyCard.bodyHidden, false, 'LA-32: the open Psychiatrist body must not be hidden');
      assert.equal(steady.selectAria, 'Psychiatrist practice subject', 'LA-32: the subject selector aria-label');
      assert.equal(steady.selectValue, STEADY_ID, 'LA-32: the selector should default to the first non-enslaved inmate');
      assert.equal(steady.selectDisabled, false, 'LA-32: the held Psychiatrist subject selector should be enabled');
      assert.deepEqual(
        steady.selectOptions,
        [
          {
            value: STEADY_ID,
            text: `Sextus (E2E Inmate) — Psyche 22 · ${STEADY_LABEL}`,
          },
          {
            value: FERAL_ID,
            text: `Livia (E2E Feral) — Psyche 37 · ${FERAL_LABEL}`,
          },
        ],
        'LA-32: the Psychiatrist selector lists only the two non-enslaved inmates with their psych detail'
      );
      assert.equal(
        steady.previewText,
        STEADY_TEXT,
        `LA-32: the Steady preview should be the exact Ludi Asyli template (got "${steady.previewText}")`
      );
      assert.equal(steady.previewVisible, true, 'LA-32: the Steady preview should be visible');
      assert.equal(steady.previewInViewport, true, 'LA-32: the Steady preview should sit inside the 1440×900 viewport');
      assert.ok(
        steady.previewBox.width > 100 && steady.previewBox.height > 0,
        `LA-32: the preview should have a real layout box (got ${JSON.stringify(steady.previewBox)})`
      );
      assert.equal(steady.previewClosestHidden, false, 'LA-32: the Steady preview must not sit inside a hidden body');

      // --- Switch to the Feral inmate: the preview live-updates ---------------
      await setSelectById(driver, 'office-practice-subject-psychiatrist', FERAL_ID, 'LA-32 Psychiatrist subject');
      await driver.waitFor(
        (previewSel, expected) => {
          const preview = document.querySelector(previewSel);
          return (preview?.textContent || '').replace(/\s+/g, ' ').trim() === expected;
        },
        3000,
        30,
        'LA-32: the Psychiatrist arena preview did not live-update to the Feral statline',
        [PSYCH_PREVIEW, FERAL_TEXT]
      );
      const feral = await readPsych();
      assert.ok(feral, 'LA-32: the office panel should still render after switching subjects');
      assert.equal(feral.selectValue, FERAL_ID, 'LA-32: the selector should hold the chosen Feral inmate');
      assert.equal(feral.previewCount, 1, 'LA-32: still exactly one arena preview after the switch');
      assert.equal(feral.previewCard, 'psychiatrist', 'LA-32: the updated preview stays on the Psychiatrist card');
      assert.equal(
        feral.previewText,
        FERAL_TEXT,
        `LA-32: the Feral preview should be the exact Ludi Asyli template (got "${feral.previewText}")`
      );
      assert.equal(feral.previewVisible, true, 'LA-32: the Feral preview should be visible');
      assert.deepEqual(feral.selectOptions, steady.selectOptions, 'LA-32: switching subjects must not drop the other option');
      assert.deepEqual(
        feral.cards.map((c) => [c.office, c.previews]),
        steady.cards.map((c) => [c.office, c.previews]),
        'LA-32: the preview should never leak into another office card after the switch'
      );

      // --- Collapse the Psychiatrist card: the preview hides with the body ----
      await driver.clickSelector(PSYCH_TOGGLE);
      await driver.waitFor(
        (sel, toggleSel) =>
          document.querySelector(toggleSel)?.getAttribute('aria-expanded') === 'false' &&
          !document.querySelector(sel)?.getClientRects().length,
        3000,
        30,
        'LA-32: collapsing the Psychiatrist card did not hide the arena preview',
        [PSYCH_PREVIEW, PSYCH_TOGGLE]
      );
      const collapsed = await readPsych();
      assert.ok(collapsed, 'LA-32: the office panel should still render when the Psychiatrist card is collapsed');
      assert.equal(collapsed.toggleExpanded, 'false', 'LA-32: the Psychiatrist accordion aria-expanded should be false');
      assert.equal(collapsed.bodyHidden, true, 'LA-32: the collapsed Psychiatrist body should be hidden');
      assert.equal(collapsed.bodyRects, 0, 'LA-32: the collapsed Psychiatrist body should have no layout box');
      assert.equal(collapsed.previewCount, 1, 'LA-32: the collapsed preview should stay mounted inside the hidden body');
      assert.equal(collapsed.previewVisible, false, 'LA-32: the preview must not be visible when the card is collapsed');
      assert.equal(collapsed.previewClosestHidden, true, 'LA-32: the hidden preview should be inside the hidden body');
      assert.deepEqual(
        collapsed.cards.filter((c) => c.office !== 'psychiatrist').map((c) => [c.expanded, c.bodyHidden]),
        [
          ['false', true],
          ['false', true],
          ['false', true],
          ['false', true],
        ],
        'LA-32: collapsing the Psychiatrist must not open any other office card'
      );

      // --- Re-open: the chosen subject and its Feral preview survive ----------
      await driver.clickSelector(PSYCH_TOGGLE);
      await driver.waitFor(
        (sel, toggleSel) =>
          document.querySelector(toggleSel)?.getAttribute('aria-expanded') === 'true' &&
          Boolean(document.querySelector(sel)?.getClientRects().length),
        3000,
        30,
        'LA-32: re-opening the Psychiatrist card did not bring the arena preview back',
        [PSYCH_PREVIEW, PSYCH_TOGGLE]
      );
      const reopened = await readPsych();
      assert.ok(reopened, 'LA-32: the office panel should still render after re-opening');
      assert.equal(reopened.selectValue, FERAL_ID, 'LA-32: re-opening should keep the chosen Feral inmate');
      assert.equal(reopened.previewText, FERAL_TEXT, 'LA-32: re-opening should keep the Feral statline preview');
      assert.equal(reopened.previewVisible, true, 'LA-32: the preview should be visible again after re-opening');

      // --- Polity → Citizens: the asylum line shows the effective psych state -
      await driver.clickSelector('[data-testid="polity-subtab-citizens"]');
      await driver.waitFor(
        (steadyId, feralId, twinId) =>
          Boolean(document.querySelector(`[data-testid="inmate-psych-state-${steadyId}"]`)) &&
          Boolean(document.querySelector(`[data-testid="inmate-psych-state-${feralId}"]`)) &&
          Boolean(document.querySelector(`[data-testid="inmate-psych-state-${twinId}"]`)),
        6000,
        40,
        'LA-32: the Polity → Citizens asylum cards did not mount their psych-state lines',
        [STEADY_ID, FERAL_ID, TWIN_ID]
      );
      const lines = await driver.cdp.evaluate(
        (steadyId, feralId, twinId) => {
          const read = (id) => {
            const el = document.querySelector(`[data-testid="inmate-psych-state-${id}"]`);
            if (!el) return null;
            const section = el.closest('section');
            return {
              text: (el.textContent || '').replace(/\s+/g, ' ').trim(),
              state: el.getAttribute('data-psych-state'),
              visible: el.getClientRects().length > 0,
              sectionHeading: (section?.querySelector('h3')?.textContent || '').replace(/\s+/g, ' ').trim(),
            };
          };
          return { steady: read(steadyId), feral: read(feralId), twin: read(twinId) };
        },
        STEADY_ID,
        FERAL_ID,
        TWIN_ID
      );
      assert.equal(
        lines.steady.sectionHeading,
        'Insane Asylum (3)',
        'LA-32: the asylum card lines should render inside the Polity Insane Asylum section'
      );
      assert.deepEqual(
        lines.steady,
        {
          text: `psyche 22 · ${STEADY_LABEL}`,
          state: 'steady',
          visible: true,
          sectionHeading: 'Insane Asylum (3)',
        },
        'LA-32: the steady inmate card should show its psyche and effective Steady label'
      );
      assert.deepEqual(
        lines.feral,
        {
          text: `psyche 37 · ${FERAL_LABEL}`,
          state: 'feral',
          visible: true,
          sectionHeading: 'Insane Asylum (3)',
        },
        'LA-32: the feral inmate card should show its psyche and effective Feral label'
      );
      assert.deepEqual(
        lines.twin,
        {
          text: `psyche 51 · ${FERAL_LABEL}`,
          state: 'feral',
          visible: true,
          sectionHeading: 'Insane Asylum (3)',
        },
        'LA-32: the enslaved inmate card should show the effective Feral state from its slave twin, not raw Steady'
      );

      const persisted = await driver.cdp.evaluate(
        (key, twinId) => {
          const camp = JSON.parse(localStorage.getItem(key) || '{}')?.autosave?.payload?.campaign;
          const inmate = (camp?.asylumInmates || []).find((i) => i.id === twinId) || null;
          const slave = (camp?.slaves || []).find((s) => s.id === `slave_asylum_${twinId}`) || null;
          return {
            inmatePsychState: inmate?.psychState ?? null,
            enslaved: inmate?.enslaved ?? null,
            slavePsychState: slave?.psychState ?? null,
          };
        },
        SAVE_STORAGE_KEY,
        TWIN_ID
      );
      assert.deepEqual(
        persisted,
        { inmatePsychState: 'steady', enslaved: true, slavePsychState: 'feral' },
        'LA-32: the autosave should keep the raw Steady inmate record while the slave_asylum_ twin carries Feral'
      );

      await driver.clearErrorsAndAssertClean('LA-32');
    },
  });

  register({
    id: 'LA-33',
    tier: 1,
    feature: 'LA',
    track: 'living_arena',
    name: 'Wave 30: a seeded arena wound is listed in the Armory wound panel and worn by the gladiator in the arena show',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await dismissTransientModals(driver);

      // Seed one active ribs wound on the active beast in the autosave.
      let seeded = 'not seeded';
      for (let attempt = 0; attempt < 25 && seeded !== 'ok'; attempt += 1) {
        seeded = await driver.cdp.evaluate(() => {
          const key = 'lex_atlantis_imperium_slots_v2';
          const raw = localStorage.getItem(key);
          if (!raw) return 'no archive';
          const archive = JSON.parse(raw);
          const campaign = archive?.autosave?.payload?.campaign;
          if (!campaign) return 'no autosave campaign';
          const petId = campaign.activePetId || campaign.pets?.find((p) => p.tamed)?.id;
          if (!petId) return 'no active pet';
          const pet = campaign.pets?.find((p) => p.id === petId);
          const cycle = Number.isFinite(campaign.cycle) ? campaign.cycle : 1;
          campaign.arenaWounds = [
            {
              woundId: 'rib_wrap',
              fighterKey: `beast:${petId}`,
              fighterName: pet?.name || 'Brutus',
              gainedCycle: cycle,
              healOnCycle: cycle + 5,
            },
          ];
          localStorage.setItem(key, JSON.stringify(archive));
          return 'ok';
        });
        if (seeded !== 'ok') await sleep(200);
      }
      assert.equal(seeded, 'ok', `LA-33: the wound must be seeded into the autosave (got: ${seeded})`);

      await loadAutosaveThroughSaveDialog(driver, 'LA-33');
      await sleep(250);
      await dismissTransientModals(driver);

      await driver.clickNavTab(/^(Polity|Vetting.*)$/i);
      await driver.clickSelector('[data-testid="polity-subtab-arena"]');
      await driver.waitFor(
        () => Boolean(document.querySelector('[data-testid="arena-wound-list"]')),
        5000,
        40,
        'LA-33: the armory wound panel did not render'
      );
      const armory = await driver.cdp.evaluate(() => {
        const list = document.querySelector('[data-testid="arena-wound-list"]');
        return {
          text: (list?.textContent || '').replace(/\s+/g, ' ').trim(),
          chip: Boolean(document.querySelector('[data-testid^="arena-wound-beast:"]')),
          treat: Boolean(document.querySelector('[data-testid^="arena-treat-beast:"]')),
        };
      });
      assert.ok(
        armory.text.includes('Cracked Ribs'),
        `LA-33: the Armory wound panel should name Cracked Ribs (got: ${armory.text.slice(0, 160)})`
      );
      assert.equal(armory.chip, true, 'LA-33: a per-fighter wound chip should render');
      assert.equal(armory.treat, true, 'LA-33: the Medicus button should render');

      await driver.clickSelector('[data-testid="arena-gladiator-games-btn"]');
      await driver.waitFor(
        () => Boolean(document.querySelector('[data-testid="arena-fighter-rail"]')),
        9000,
        40,
        'LA-33: arena fighter rail did not render'
      );
      const rail = await driver.cdp.evaluate(() => {
        const cards = Array.from(
          document.querySelectorAll('[data-testid="arena-fighter-card"]')
        ).map((el) => ({
          unitId: el.getAttribute('data-unit-id') || '',
          wound: el.getAttribute('data-wound') || '',
          text: (el.textContent || '').replace(/\s+/g, ' ').trim(),
        }));
        return {
          cards,
          woundLine: Boolean(document.querySelector('[data-testid="arena-fighter-wound"]')),
        };
      });
      const wounded = rail.cards.find((card) => card.wound === 'rib_wrap');
      assert.ok(
        wounded,
        `LA-33: a fighter card should carry data-wound="rib_wrap" (${JSON.stringify(rail.cards.map((c) => [c.unitId, c.wound]))})`
      );
      assert.ok(
        /Cracked Ribs/i.test(wounded.text),
        `LA-33: the wounded card should show Cracked Ribs (got: ${wounded.text})`
      );
      assert.equal(rail.woundLine, true, 'LA-33: the arena-fighter-wound line should mount');

      await driver.clearErrorsAndAssertClean('LA-33');
    },
  });

  register({
    id: 'LA-34',
    tier: 1,
    feature: 'LA',
    track: 'living_arena',
    name: 'Wave 33: a career with five wins earns the Crowd\'s Own byname in the Armory Roll of Honour and on the arena fighter rail',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await dismissTransientModals(driver);

      // Let the boot-time autosave debounce settle before rewriting its payload.
      await sleep(900);
      // Seed a champion career for the active beast in the autosave.
      let seeded = 'not seeded';
      for (let attempt = 0; attempt < 25 && seeded !== 'ok'; attempt += 1) {
        seeded = await driver.cdp.evaluate(() => {
          const key = 'lex_atlantis_imperium_slots_v2';
          const raw = localStorage.getItem(key);
          if (!raw) return 'no archive';
          const archive = JSON.parse(raw);
          const campaign = archive?.autosave?.payload?.campaign;
          if (!campaign) return 'no autosave campaign';
          const petId = campaign.activePetId || campaign.pets?.find((p) => p.tamed)?.id;
          if (!petId) return 'no active pet';
          const pet = campaign.pets?.find((p) => p.id === petId);
          const fighterKey = `beast:${petId}`;
          campaign.arenaCareers = {
            ...(campaign.arenaCareers || {}),
            [fighterKey]: {
              fighterKey,
              name: pet?.name || 'Brutus',
              bouts: 6,
              wins: 5,
              currentStreak: 3,
              bestStreak: 3,
              lastBoutCycle: Number.isFinite(campaign.cycle) ? campaign.cycle : 1,
            },
          };
          localStorage.setItem(key, JSON.stringify(archive));
          return 'ok';
        });
        if (seeded !== 'ok') await sleep(200);
      }
      assert.equal(seeded, 'ok', `LA-34: the career must be seeded into the autosave (got: ${seeded})`);

      await loadAutosaveThroughSaveDialog(driver, 'LA-34');
      await sleep(250);
      await dismissTransientModals(driver);

      await driver.clickNavTab(/^(Polity|Vetting.*)$/i);
      await driver.clickSelector('[data-testid="polity-subtab-arena"]');
      await driver.waitFor(
        () => Boolean(document.querySelector('[data-testid="arena-roll-of-honour"]')),
        5000,
        40,
        'LA-34: the Roll of Honour panel did not render'
      );
      const honour = await driver.cdp.evaluate(() => {
        const board = document.querySelector('[data-testid="arena-roll-of-honour"]');
        const chip = document.querySelector('[data-testid^="arena-career-beast:"]');
        return {
          text: (board?.textContent || '').replace(/\s+/g, ' ').trim(),
          chip: (chip?.textContent || '').replace(/\s+/g, ' ').trim(),
        };
      });
      assert.ok(
        honour.text.includes("Crowd's Own") || honour.text.includes('the Crowd'),
        `LA-34: the Roll of Honour should show the Crowd's Own byname (got: ${honour.text.slice(0, 180)})`
      );
      assert.ok(
        honour.chip.includes('5W/6B'),
        `LA-34: the career chip should show 5W/6B (got: ${honour.chip.slice(0, 120)})`
      );

      await driver.clickSelector('[data-testid="arena-gladiator-games-btn"]');
      await driver.waitFor(
        () => Boolean(document.querySelector('[data-testid="arena-fighter-rail"]')),
        9000,
        40,
        'LA-34: arena fighter rail did not render'
      );
      const rail = await driver.cdp.evaluate(() => {
        const cards = Array.from(
          document.querySelectorAll('[data-testid="arena-fighter-card"]')
        ).map((el) => ({
          unitId: el.getAttribute('data-unit-id') || '',
          epithet: el.getAttribute('data-epithet') || '',
          text: (el.textContent || '').replace(/\s+/g, ' ').trim(),
        }));
        return {
          cards,
          epithetLine: Boolean(document.querySelector('[data-testid="arena-fighter-epithet"]')),
        };
      });
      const titled = rail.cards.find((card) => card.epithet === 'crowd_own');
      assert.ok(
        titled,
        `LA-34: a fighter card should carry data-epithet="crowd_own" (${JSON.stringify(rail.cards.map((c) => [c.unitId, c.epithet]))})`
      );
      assert.ok(
        /Crowd's Own/i.test(titled.text),
        `LA-34: the titled card should show the byname (got: ${titled.text})`
      );
      assert.equal(rail.epithetLine, true, 'LA-34: the arena-fighter-epithet line should mount');

      await driver.clearErrorsAndAssertClean('LA-34');
    },
  });

  register({
    id: 'LA-35',
    tier: 1,
    feature: 'LA',
    track: 'living_arena',
    name: 'Wave 35: the Crowd\'s Own byname shows its boon in the Armory Roll of Honour and stays on the arena rail',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await dismissTransientModals(driver);

      // Let the boot-time autosave debounce settle before rewriting its payload.
      await sleep(900);
      let seeded = 'not seeded';
      for (let attempt = 0; attempt < 25 && seeded !== 'ok'; attempt += 1) {
        seeded = await driver.cdp.evaluate(() => {
          const key = 'lex_atlantis_imperium_slots_v2';
          const raw = localStorage.getItem(key);
          if (!raw) return 'no archive';
          const archive = JSON.parse(raw);
          const campaign = archive?.autosave?.payload?.campaign;
          if (!campaign) return 'no autosave campaign';
          const petId = campaign.activePetId || campaign.pets?.find((p) => p.tamed)?.id;
          if (!petId) return 'no active pet';
          const pet = campaign.pets?.find((p) => p.id === petId);
          const fighterKey = `beast:${petId}`;
          campaign.arenaCareers = {
            ...(campaign.arenaCareers || {}),
            [fighterKey]: {
              fighterKey,
              name: pet?.name || 'Brutus',
              bouts: 6,
              wins: 5,
              currentStreak: 3,
              bestStreak: 3,
              lastBoutCycle: Number.isFinite(campaign.cycle) ? campaign.cycle : 1,
            },
          };
          localStorage.setItem(key, JSON.stringify(archive));
          return 'ok';
        });
        if (seeded !== 'ok') await sleep(200);
      }
      assert.equal(seeded, 'ok', `LA-35: the career must be seeded into the autosave (got: ${seeded})`);

      await loadAutosaveThroughSaveDialog(driver, 'LA-35');
      await sleep(250);
      await dismissTransientModals(driver);

      await driver.clickNavTab(/^(Polity|Vetting.*)$/i);
      await driver.clickSelector('[data-testid="polity-subtab-arena"]');
      await driver.waitFor(
        () => Boolean(document.querySelector('[data-testid="arena-roll-of-honour"]')),
        5000,
        40,
        'LA-35: the Roll of Honour panel did not render'
      );
      const honour = await driver.cdp.evaluate(() => {
        const boon = document.querySelector('[data-testid^="arena-boon-beast:"]');
        const board = document.querySelector('[data-testid="arena-roll-of-honour"]');
        return {
          boon: (boon?.textContent || '').replace(/\s+/g, ' ').trim(),
          text: (board?.textContent || '').replace(/\s+/g, ' ').trim(),
        };
      });
      assert.ok(
        honour.boon.includes('+3 spectacle') && honour.boon.includes('+6 fervor'),
        `LA-35: the Crowd's Own boon should read +3 spectacle, +6 fervor (got: ${honour.boon})`
      );
      assert.ok(
        honour.text.includes("Crowd's Own"),
        `LA-35: the Roll of Honour should still name the byname (got: ${honour.text.slice(0, 160)})`
      );

      await driver.clickSelector('[data-testid="arena-gladiator-games-btn"]');
      await driver.waitFor(
        () => Boolean(document.querySelector('[data-testid="arena-fighter-rail"]')),
        9000,
        40,
        'LA-35: arena fighter rail did not render'
      );
      const rail = await driver.cdp.evaluate(() => {
        const card = Array.from(
          document.querySelectorAll('[data-testid="arena-fighter-card"]')
        ).find((el) => el.getAttribute('data-epithet') === 'crowd_own');
        return {
          found: Boolean(card),
          text: (card?.textContent || '').replace(/\s+/g, ' ').trim(),
        };
      });
      assert.equal(rail.found, true, 'LA-35: the Crowd\'s Own fighter card should be on the arena rail');
      assert.ok(/Crowd's Own/i.test(rail.text), `LA-35: the card should show the byname (got: ${rail.text})`);

      await driver.clearErrorsAndAssertClean('LA-35');
    },
  });

  register({
    id: 'LA-36',
    tier: 1,
    feature: 'LA',
    track: 'living_arena',
    name: 'Wave 34: the Chemist and Eugenicist subject ledgers show the selected slave’s exact stats, health, dose/tier and state, and all five offices preview the next docket while collapsed',
    async run(driver) {
      const A = { id: 'e2e_wave34_chemist_a', name: 'Drusa (E2E Chemist)' };
      const B = { id: 'e2e_wave34_chemist_b', name: 'Tiro (E2E Chemist)' };
      const STATS_A = { might: 9, agility: 4, intellect: 11, charisma: 6, cunning: 7, resilience: 8 };
      const STATS_B = { might: 2, agility: 10, intellect: 3, charisma: 12, cunning: 4, resilience: 6 };
      const LINE_A = 'MGT 9 · AGI 4 · INT 11 · CHA 6 · CUN 7 · RES 8';
      const LINE_B = 'MGT 2 · AGI 10 · INT 3 · CHA 12 · CUN 4 · RES 6';
      const SERENE = 'Serene — +8 shield';
      const FERAL = 'Feral — +15% attack (min +2), −10% max HP';
      // Cycle 1 rotates every office to its second protocol; cycle 2 is the next docket.
      const DOCKET = [
        { id: 'eugenicist', marked: 'venator', next: 'oracle', nextName: 'Oracle Strain' },
        { id: 'chemist', marked: 'serenity', next: 'clarity', nextName: 'Clarity Tonic' },
        { id: 'psychiatrist', marked: 'aversion', next: 'conditioning', nextName: 'Conditioning' },
        { id: 'executioner', marked: 'rooster_farce', next: 'quiet_mercy', nextName: 'Quiet Mercy' },
        { id: 'libitinarius', marked: 'grave', next: 'study', nextName: 'Anatomical Study' },
      ];

      await driver.resetAndBoot('?autostart=1');
      await dismissTransientModals(driver);
      // Let the boot-time autosave debounce settle before rewriting its payload.
      await sleep(900);
      const seeded = await driver.cdp.evaluate(
        (key, a, b, statsA, statsB) => {
          const raw = localStorage.getItem(key);
          if (!raw) return { ok: false, reason: 'no autosave archive' };
          let archive;
          try {
            archive = JSON.parse(raw);
          } catch {
            return { ok: false, reason: 'autosave archive is not valid JSON' };
          }
          const payload = archive?.autosave?.payload;
          const camp = payload?.campaign;
          if (!camp) return { ok: false, reason: 'no campaign in the autosave' };
          if (payload.combat) return { ok: false, reason: 'expected a non-combat autosave before seeding' };
          const slave = (id, name, stats, health, doses, psychState, geneticTier) => ({
            id,
            name,
            gender: 'male',
            origin: 'Captive',
            capturedCycle: 1,
            stats,
            working: false,
            health,
            workRate: 40,
            rations: 'full',
            psychState,
            chemistDoses: doses,
            geneticTier,
          });
          // Wave 34 fixture: cycle 1, Chemist held, two Chemist/Eugenicist-eligible
          // slaves with known stats and different dose/tier/state values.
          camp.cycle = 1;
          camp.dinarii = Math.max(Number(camp.dinarii) || 0, 1000);
          camp.energyStockpile = Math.max(Number(camp.energyStockpile) || 0, 100);
          camp.currentOfficeId = 'chemist';
          camp.unlockedOfficeIds = Array.from(
            new Set([...(camp.unlockedOfficeIds || []), 'scientist', 'chemist'])
          );
          camp.slaves = [
            slave(a.id, a.name, statsA, 61, 1, 'serene', 2),
            slave(b.id, b.name, statsB, 74, 2, 'feral', 0),
          ];
          camp.prisoners = [];
          camp.officePractices = { lastCycle: {} };
          camp.markusTakeover = null;
          if (camp.markusAttention) {
            camp.markusAttention = { ...camp.markusAttention, takenOver: false };
          }
          localStorage.setItem(key, JSON.stringify(archive));
          return {
            ok: true,
            cycle: camp.cycle,
            currentOfficeId: camp.currentOfficeId,
            slaves: camp.slaves.map((s) => ({
              id: s.id,
              health: s.health,
              chemistDoses: s.chemistDoses,
              geneticTier: s.geneticTier,
              psychState: s.psychState,
            })),
          };
        },
        SAVE_STORAGE_KEY,
        A,
        B,
        STATS_A,
        STATS_B
      );
      assert.equal(seeded.ok, true, `LA-36: could not seed the Wave 34 autosave (${seeded.reason || ''})`);
      assert.equal(seeded.cycle, 1, 'LA-36: the fixture should set the current cycle to 1');
      assert.equal(seeded.currentOfficeId, 'chemist', 'LA-36: the Chemist office should be held');
      assert.deepEqual(
        seeded.slaves,
        [
          { id: A.id, health: 61, chemistDoses: 1, geneticTier: 2, psychState: 'serene' },
          { id: B.id, health: 74, chemistDoses: 2, geneticTier: 0, psychState: 'feral' },
        ],
        'LA-36: the fixture should carry both slaves with their known stats/health/dose/tier/state'
      );

      await loadAutosaveThroughSaveDialog(driver, 'LA-36 office docket ledger');
      await sleep(250);
      await dismissTransientModals(driver);

      await driver.clickNavTab(/^Polity$/i);
      await driver.waitFor(
        () => Boolean(document.querySelector('[data-testid="polity-subtab-arena"]')),
        5000,
        40,
        'LA-36: Polity sub-tabs did not render'
      );
      await driver.clickSelector('[data-testid="polity-subtab-arena"]');
      await driver.waitFor(
        () => Boolean(document.querySelector('[data-testid="office-practices"]')),
        6000,
        40,
        'LA-36: the Doctrinal Office Practica panel did not mount under Polity → Arena'
      );

      const readSurface = () =>
        driver.cdp.evaluate(() => {
          const textOf = (el) => (el?.textContent || '').replace(/\s+/g, ' ').trim();
          const ids = ['eugenicist', 'chemist', 'psychiatrist', 'executioner', 'libitinarius'];
          const cards = ids.map((id) => {
            const card = document.querySelector(`article[data-office-practice="${id}"]`);
            const body = document.querySelector(`#office-practice-body-${id}`);
            const toggle = document.querySelector(`[data-testid="office-practice-toggle-${id}"]`);
            const ledger = document.querySelector(`[data-testid="office-subject-ledger-${id}"]`);
            const next = document.querySelector(`[data-testid="office-next-docket-${id}"]`);
            const ledgerStats = ledger?.querySelector('span');
            const ledgerRects = ledger ? ledger.getClientRects() : [];
            const nextRects = next ? next.getClientRects() : [];
            const nextRect = next ? next.getBoundingClientRect() : null;
            const select = document.querySelector(`[data-testid="office-practice-subject-${id}"]`);
            return {
              id,
              exists: Boolean(card),
              held: card?.getAttribute('data-practice-office-held') ?? null,
              expanded: toggle?.getAttribute('aria-expanded') ?? null,
              bodyHidden: body ? Boolean(body.hidden) : null,
              bodyRects: body ? body.getClientRects().length : -1,
                  ledger: ledger
                ? {
                    text: textOf(ledger),
                    statsText: textOf(ledgerStats),
                    spans: Array.from(ledger.children).map((el) => textOf(el)),
                    rects: ledgerRects.length,
                    visible: ledgerRects.length > 0,
                    inBody: Boolean(body?.contains(ledger)),
                    insideCard: Boolean(card?.contains(ledger)),
                  }
                : null,
              ledgerInCard: card
                ? card.querySelectorAll('[data-testid^="office-subject-ledger-"]').length
                : -1,
              next: next
                ? {
                    text: textOf(next),
                    protocol: next.getAttribute('data-next-protocol'),
                    tag: next.tagName,
                    rects: nextRects.length,
                    visible:
                      nextRects.length > 0 &&
                      Boolean(nextRect) &&
                      nextRect.width > 0 &&
                      nextRect.height > 0,
                    inBody: Boolean(body?.contains(next)),
                    inHidden: Boolean(next.closest('[hidden]')),
                    display: getComputedStyle(next).display,
                    visibility: getComputedStyle(next).visibility,
                  }
                : null,
              nextCount: document.querySelectorAll(`[data-testid="office-next-docket-${id}"]`).length,
              purseMarked: Array.from(
                card?.querySelectorAll('[data-testid^="office-practice-purse-"]') ?? []
              ).map((el) => el.getAttribute('data-testid')),
              protocolButtons: Array.from(card?.querySelectorAll('button[data-protocol]') ?? []).map(
                (el) => ({
                  protocol: el.getAttribute('data-protocol'),
                  testid: el.getAttribute('data-testid'),
                })
              ),
              select: select
                ? {
                    value: select.value,
                    options: Array.from(select.options).map((option) => ({
                      value: option.value,
                      text: textOf(option),
                    })),
                  }
                : null,
            };
          });
          return {
            cards,
            allLedgerIds: Array.from(
              document.querySelectorAll('[data-testid^="office-subject-ledger-"]')
            ).map((el) => el.getAttribute('data-testid')),
            allNextCount: document.querySelectorAll('[data-testid^="office-next-docket-"]').length,
          };
        });

      const cardOf = (surface, id) => surface.cards.find((c) => c.id === id);
      const waitSurface = async (label, predicate, extra = (s) => s) => {
        let last = null;
        for (let attempt = 0; attempt < 160; attempt += 1) {
          last = await readSurface();
          if (predicate(last)) return last;
          await sleep(60);
        }
        throw new Error(`${label}: condition not met; last=${JSON.stringify(extra(last)).slice(0, 1800)}`);
      };
      const choose = async (testId, value) => {
        const changed = await driver.cdp.evaluate(
          (sel, nextValue) => {
            const el = document.querySelector(sel);
            if (!el) return { ok: false, reason: `no select ${sel}` };
            const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set;
            setter.call(el, nextValue);
            el.dispatchEvent(new Event('input', { bubbles: true }));
            el.dispatchEvent(new Event('change', { bubbles: true }));
            return { ok: true, value: el.value };
          },
          `[data-testid="${testId}"]`,
          value
        );
        assert.equal(changed.ok, true, `LA-36: could not choose ${value} in ${testId} (${changed.reason || ''})`);
        assert.equal(changed.value, value, `LA-36: ${testId} should hold the chosen subject`);
      };

      // --- Held Chemist card: ledger is visible with the selected slave's exact values ----
      const initial = await waitSurface(
        'LA-36: the held Chemist card did not show its subject ledger',
        (s) => cardOf(s, 'chemist')?.expanded === 'true' && cardOf(s, 'chemist')?.ledger?.visible === true
      );
      assert.deepEqual(
        initial.cards.map((c) => c.id),
        DOCKET.map((d) => d.id),
        'LA-36: all five office cards should render in rotation order'
      );
      assert.ok(initial.cards.every((c) => c.exists), 'LA-36: every office card should exist');
      assert.deepEqual(
        initial.allLedgerIds,
        ['office-subject-ledger-eugenicist', 'office-subject-ledger-chemist'],
        'LA-36: only the Chemist and Eugenicist cards may mount a subject ledger'
      );
      for (const id of ['psychiatrist', 'executioner', 'libitinarius']) {
        assert.equal(cardOf(initial, id).ledger, null, `LA-36: the ${id} card must not render a subject ledger`);
        assert.equal(cardOf(initial, id).ledgerInCard, 0, `LA-36: the ${id} card must contain no ledger`);
      }

      const chem = cardOf(initial, 'chemist');
      assert.equal(chem.held, 'true', 'LA-36: the Chemist office should be held');
      assert.equal(chem.expanded, 'true', 'LA-36: the held Chemist accordion should be open by default');
      assert.equal(chem.bodyHidden, false, 'LA-36: the Chemist card body should not be hidden');
      assert.equal(chem.ledger.inBody, true, 'LA-36: the Chemist ledger should live inside the card body');
      assert.equal(chem.ledger.insideCard, true, 'LA-36: the Chemist ledger should stay inside the Chemist card');
      assert.equal(
        chem.ledger.statsText,
        LINE_A,
        'LA-36: the Chemist stats line should read the exact seeded stat block'
      );
      assert.equal(
        chem.ledger.spans.join(' | '),
        `${LINE_A} | health 61 | Dose 1/2 | ${SERENE}`,
        'LA-36: the Chemist ledger should show the exact stats, health, dose and effective state label'
      );
      assert.deepEqual(
        chem.select,
        {
          value: A.id,
          options: [
            { value: A.id, text: `${A.name} — Health 61 · ${SERENE} · Dose 1/2` },
            { value: B.id, text: `${B.name} — Health 74 · ${FERAL} · Dose 2/2` },
          ],
        },
        'LA-36: the Chemist subject select should list both slaves and default to the first'
      );

      const chemCollapsedBefore = cardOf(initial, 'eugenicist');
      assert.equal(chemCollapsedBefore.expanded, 'false', 'LA-36: the unheld Eugenicist card should start collapsed');
      assert.equal(chemCollapsedBefore.bodyHidden, true, 'LA-36: the collapsed Eugenicist body should be hidden');
      assert.equal(
        chemCollapsedBefore.ledger.visible,
        false,
        'LA-36: the Eugenicist ledger should be hidden while its body is collapsed'
      );
      assert.equal(
        chemCollapsedBefore.ledger.inBody,
        true,
        'LA-36: the hidden Eugenicist ledger should still live inside the card body'
      );
      assert.deepEqual(
        chemCollapsedBefore.select,
        {
          value: A.id,
          options: [
            { value: A.id, text: `${A.name} — Splice tier 2 · health 61` },
            { value: B.id, text: `${B.name} — Splice tier 0 · health 74` },
          ],
        },
        'LA-36: the Eugenicist subject select should list both eligible slaves with tier and health'
      );

      // --- Collapsing the Chemist card hides the ledger inside the body -------------------
      await driver.clickSelector('[data-testid="office-practice-toggle-chemist"]');
      const collapsed = await waitSurface(
        'LA-36: collapsing the Chemist card did not hide its ledger',
        (s) => {
          const c = cardOf(s, 'chemist');
          return c.expanded === 'false' && c.bodyHidden === true && Boolean(c.ledger) && c.ledger.visible === false;
        }
      );
      const chemCollapsed = cardOf(collapsed, 'chemist');
      assert.equal(chemCollapsed.ledger.inBody, true, 'LA-36: the collapsed Chemist ledger should stay inside the card body');
      assert.equal(chemCollapsed.bodyRects, 0, 'LA-36: the collapsed Chemist body should render no boxes');
      assert.equal(
        collapsed.allLedgerIds.filter((x) => x === 'office-subject-ledger-chemist').length,
        1,
        'LA-36: the Chemist ledger should stay mounted in the DOM while hidden'
      );

      await driver.clickSelector('[data-testid="office-practice-toggle-chemist"]');
      const reopened = await waitSurface(
        'LA-36: reopening the Chemist card did not restore its ledger',
        (s) => cardOf(s, 'chemist')?.expanded === 'true' && cardOf(s, 'chemist')?.ledger?.visible === true
      );
      assert.equal(
        cardOf(reopened, 'chemist').ledger.spans.join(' | '),
        `${LINE_A} | health 61 | Dose 1/2 | ${SERENE}`,
        'LA-36: reopening the Chemist card should restore the same ledger'
      );

      // --- Switching the Chemist subject through the real select onChange path -----------
      await choose('office-practice-subject-chemist', B.id);
      const switched = await waitSurface(
        'LA-36: choosing the second Chemist subject did not update the ledger',
        (s) => cardOf(s, 'chemist').select?.value === B.id && cardOf(s, 'chemist').ledger.statsText === LINE_B
      );
      const chemB = cardOf(switched, 'chemist');
      assert.equal(
        chemB.ledger.spans.join(' | '),
        `${LINE_B} | health 74 | Dose 2/2 | ${FERAL}`,
        'LA-36: switching the Chemist subject should update stats, health, dose and state together'
      );
      assert.equal(chemB.ledger.visible, true, 'LA-36: the updated Chemist ledger should stay visible');
      assert.equal(chemB.ledger.inBody, true, 'LA-36: the updated Chemist ledger should stay inside the body');
      assert.deepEqual(chemB.select.options, chem.select.options, 'LA-36: switching must keep both Chemist options');

      await choose('office-practice-subject-chemist', A.id);
      const back = await waitSurface(
        'LA-36: switching the Chemist subject back did not restore the first ledger',
        (s) => cardOf(s, 'chemist').select?.value === A.id && cardOf(s, 'chemist').ledger.statsText === LINE_A
      );
      assert.equal(
        cardOf(back, 'chemist').ledger.spans.join(' | '),
        `${LINE_A} | health 61 | Dose 1/2 | ${SERENE}`,
        'LA-36: switching the Chemist subject back should restore the original ledger'
      );

      // --- Eugenicist card: open it, then show tier/health and switch subject ------------
      await driver.clickSelector('[data-testid="office-practice-toggle-eugenicist"]');
      const eugOpen = await waitSurface(
        'LA-36: opening the Eugenicist card did not reveal its ledger',
        (s) => {
          const e = cardOf(s, 'eugenicist');
          return e.expanded === 'true' && e.bodyHidden === false && e.ledger?.visible === true;
        }
      );
      const eug = cardOf(eugOpen, 'eugenicist');
      assert.equal(eug.ledger.inBody, true, 'LA-36: the Eugenicist ledger should live inside the card body');
      assert.equal(eug.ledger.insideCard, true, 'LA-36: the Eugenicist ledger should stay inside the Eugenicist card');
      assert.equal(eug.ledger.statsText, LINE_A, 'LA-36: the Eugenicist stats line should read the exact seeded stat block');
      assert.equal(
        eug.ledger.spans.join(' | '),
        `${LINE_A} | health 61 | Splice tier 2/3`,
        'LA-36: the Eugenicist ledger should show stats, health and the splice tier'
      );
      assert.equal(eug.select.value, A.id, 'LA-36: the Eugenicist select should default to the first slave');

      await choose('office-practice-subject-eugenicist', B.id);
      const eugSwitched = await waitSurface(
        'LA-36: choosing the second Eugenicist subject did not update the ledger',
        (s) => cardOf(s, 'eugenicist').select?.value === B.id && cardOf(s, 'eugenicist').ledger.statsText === LINE_B
      );
      const eugB = cardOf(eugSwitched, 'eugenicist');
      assert.equal(
        eugB.ledger.spans.join(' | '),
        `${LINE_B} | health 74 | Splice tier 0/3`,
        'LA-36: switching the Eugenicist subject should update stats, health and tier together'
      );
      assert.equal(
        cardOf(eugSwitched, 'chemist').ledger.spans.join(' | '),
        `${LINE_A} | health 61 | Dose 1/2 | ${SERENE}`,
        'LA-36: switching the Eugenicist subject must not disturb the Chemist ledger'
      );

      // --- Next docket line on all five cards, visible with every card collapsed --------
      let current = await readSurface();
      for (const card of current.cards) {
        if (card.expanded === 'true') {
          await driver.clickSelector(`[data-testid="office-practice-toggle-${card.id}"]`);
          const closingId = card.id;
          current = await waitSurface(
            `LA-36: the ${closingId} card did not collapse`,
            (s) => cardOf(s, closingId).expanded === 'false' && cardOf(s, closingId).bodyHidden === true
          );
        }
      }
      const allCollapsed = await waitSurface(
        'LA-36: not every office card was collapsed',
        (s) => s.cards.every((c) => c.expanded === 'false' && c.bodyHidden === true)
      );
      assert.equal(
        allCollapsed.allNextCount,
        5,
        'LA-36: exactly one next-docket line should mount for each of the five offices'
      );
      for (const entry of DOCKET) {
        const card = cardOf(allCollapsed, entry.id);
        assert.ok(card.next, `LA-36: office-next-docket-${entry.id} should exist`);
        assert.equal(card.nextCount, 1, `LA-36: exactly one next-docket line should mount for ${entry.id}`);
        assert.equal(card.next.tag, 'P', `LA-36: office-next-docket-${entry.id} should be a paragraph`);
        assert.equal(
          card.next.text,
          `Next docket · ${entry.nextName}`,
          `LA-36: ${entry.id} should preview cycle 2 as "Next docket · ${entry.nextName}"`
        );
        assert.equal(
          card.next.protocol,
          entry.next,
          `LA-36: ${entry.id} data-next-protocol should be cycle 2's protocol id (${entry.next})`
        );
        assert.notEqual(entry.next, entry.marked, 'LA-36: the cycle 1 fixture must preview a different protocol');
        assert.equal(
          card.next.inBody,
          false,
          `LA-36: ${entry.id}'s next-docket line should sit outside the collapsible body`
        );
        assert.equal(card.next.inHidden, false, `LA-36: ${entry.id}'s next-docket line must not be inside a hidden ancestor`);
        assert.notEqual(card.next.display, 'none', `LA-36: ${entry.id}'s next-docket line should not be display:none`);
        assert.notEqual(card.next.visibility, 'hidden', `LA-36: ${entry.id}'s next-docket line should not be visually hidden`);
        assert.equal(
          card.next.visible,
          true,
          `LA-36: ${entry.id}'s next-docket line should stay visible with its card collapsed`
        );
        assert.deepEqual(
          card.purseMarked,
          [`office-practice-purse-${entry.id}-${entry.marked}`],
          `LA-36: ${entry.id}'s current-cycle marked protocol should remain the cycle 1 slot (${entry.marked}), not the next docket`
        );
        assert.ok(
          card.protocolButtons.some(
            (b) => b.protocol === entry.next && b.testid === `office-practice-${entry.id}-${entry.next}`
          ),
          `LA-36: ${entry.id}'s next docket protocol id should belong to the office's protocol buttons`
        );
      }

      // --- Capture evidence: both ledgers and all five next docket lines -----------------
      let shot = await readSurface();
      for (const id of ['chemist', 'eugenicist']) {
        if (cardOf(shot, id).expanded !== 'true') {
          await driver.clickSelector(`[data-testid="office-practice-toggle-${id}"]`);
        }
      }
      shot = await waitSurface(
        'LA-36: the Chemist and Eugenicist ledgers did not become visible for the capture',
        (s) =>
          cardOf(s, 'chemist').expanded === 'true' &&
          cardOf(s, 'eugenicist').expanded === 'true' &&
          cardOf(s, 'chemist').ledger.visible === true &&
          cardOf(s, 'eugenicist').ledger.visible === true
      );
      assert.equal(
        shot.cards.filter((c) => c.expanded === 'true').length,
        2,
        'LA-36: only the two ledger cards should be open for the capture'
      );
      await driver.cdp.evaluate(() => {
        document.querySelector('[data-testid="office-practices"]')?.scrollIntoView({ block: 'start' });
        document.querySelectorAll('button').forEach((button) => {
          if (
            button.classList.contains('fixed') &&
            button.classList.contains('bottom-4') &&
            button.classList.contains('right-4')
          ) {
            button.style.visibility = 'hidden';
          }
        });
      });
      await sleep(200);
      const panelBottom = await driver.cdp.evaluate(() => {
        const panel = document.querySelector('[data-testid="office-practices"]');
        if (!panel) return null;
        const rect = panel.getBoundingClientRect();
        return Math.ceil(rect.bottom + window.scrollY) + 32;
      });
      assert.ok(panelBottom, 'LA-36: the office-practices panel was not found for the screenshot');
      let screenshot = null;
      try {
        await driver.cdp.send('Emulation.setDeviceMetricsOverride', {
          width: 1440,
          height: Math.max(900, panelBottom),
          deviceScaleFactor: 1,
          mobile: false,
        });
        await sleep(350);
        await driver.cdp.evaluate(() => window.scrollTo(0, 0));
        await sleep(150);
        const clip = await driver.cdp.evaluate(() => {
          const panel = document.querySelector('[data-testid="office-practices"]');
          if (!panel) return null;
          const rect = panel.getBoundingClientRect();
          return {
            x: 0,
            y: Math.max(0, Math.floor(rect.top + window.scrollY) - 12),
            width: 1440,
            height: Math.ceil(rect.height) + 24,
            panelBottom: Math.ceil(rect.bottom),
            innerHeight: window.innerHeight,
          };
        });
        assert.ok(clip, 'LA-36: the office-practices panel was not found for the screenshot clip');
        assert.ok(
          clip.panelBottom <= clip.innerHeight,
          `LA-36: the screenshot panel bottom ${clip.panelBottom} exceeds the ${clip.innerHeight}px viewport`
        );
        screenshot = await driver.cdp.captureScreenshot(clip);
      } finally {
        await driver.cdp.send('Emulation.clearDeviceMetricsOverride').catch(() => {});
        await driver.cdp.evaluate(() => window.scrollTo(0, 0)).catch(() => {});
      }
      const { writeFile } = await import('node:fs/promises');
      const shotPath = new URL('../../docs/screenshots/office-docket-ledger-wave34.png', import.meta.url);
      await writeFile(shotPath, screenshot);

      await driver.clearErrorsAndAssertClean('LA-36');
    },
  });

  register({
    id: 'LA-37',
    tier: 1,
    feature: 'LA',
    track: 'living_arena',
    name: 'Wave 36: a rival with five wins vs the house shows as the Scourge of the House in the Armory Rivals\' Dossier and on the enemy arena rail card',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await dismissTransientModals(driver);

      // Let the boot-time autosave debounce settle before rewriting its payload.
      await sleep(900);
      let seeded = 'not seeded';
      for (let attempt = 0; attempt < 25 && seeded !== 'ok'; attempt += 1) {
        seeded = await driver.cdp.evaluate(() => {
          const key = 'lex_atlantis_imperium_slots_v2';
          const raw = localStorage.getItem(key);
          if (!raw) return 'no archive';
          const archive = JSON.parse(raw);
          const campaign = archive?.autosave?.payload?.campaign;
          if (!campaign) return 'no autosave campaign';
          const foeKey = 'foe:murmillo-arena-champion';
          const cycle = Number.isFinite(campaign.cycle) ? campaign.cycle : 1;
          campaign.arenaRivals = {
            ...(campaign.arenaRivals || {}),
            [foeKey]: {
              foeKey,
              name: 'Murmillo Arena Champion',
              bouts: 5,
              wins: 5,
              losses: 0,
              currentStreak: 5,
              bestStreak: 5,
              lastBoutCycle: cycle,
            },
          };
          localStorage.setItem(key, JSON.stringify(archive));
          return 'ok';
        });
        if (seeded !== 'ok') await sleep(200);
      }
      assert.equal(seeded, 'ok', `LA-37: the rival record must be seeded into the autosave (got: ${seeded})`);

      await loadAutosaveThroughSaveDialog(driver, 'LA-37');
      await sleep(250);
      await dismissTransientModals(driver);

      await driver.clickNavTab(/^(Polity|Vetting.*)$/i);
      await driver.clickSelector('[data-testid="polity-subtab-arena"]');
      await driver.waitFor(
        () => Boolean(document.querySelector('[data-testid="arena-rivals"]')),
        5000,
        40,
        'LA-37: the Rivals\' Dossier panel did not render'
      );
      const dossier = await driver.cdp.evaluate(() => {
        const panel = document.querySelector('[data-testid="arena-rivals"]');
        const chip = document.querySelector('[data-testid^="arena-rival-foe:"]');
        return {
          text: (panel?.textContent || '').replace(/\s+/g, ' ').trim(),
          chip: (chip?.textContent || '').replace(/\s+/g, ' ').trim(),
        };
      });
      assert.ok(
        dossier.text.includes('Scourge of the House'),
        `LA-37: the dossier should name the Scourge of the House (got: ${dossier.text.slice(0, 180)})`
      );
      assert.ok(
        dossier.chip.includes('5W/0L'),
        `LA-37: the rival chip should show 5W/0L against the house (got: ${dossier.chip.slice(0, 140)})`
      );

      await driver.clickSelector('[data-testid="arena-gladiator-games-btn"]');
      await driver.waitFor(
        () => Boolean(document.querySelector('[data-testid="arena-fighter-rail"]')),
        9000,
        40,
        'LA-37: arena fighter rail did not render'
      );
      const rail = await driver.cdp.evaluate(() => {
        const cards = Array.from(
          document.querySelectorAll('[data-testid="arena-fighter-card"]')
        ).map((el) => ({
          side: el.getAttribute('data-side') || '',
          epithet: el.getAttribute('data-epithet') || '',
          text: (el.textContent || '').replace(/\s+/g, ' ').trim(),
        }));
        return {
          cards,
          rivalLine: Boolean(document.querySelector('[data-testid="arena-rival-epithet"]')),
        };
      });
      const titled = rail.cards.find(
        (card) => card.side === 'enemy' && card.epithet === 'scourge'
      );
      assert.ok(
        titled,
        `LA-37: an enemy card should carry data-epithet="scourge" (${JSON.stringify(rail.cards.map((c) => [c.side, c.epithet]))})`
      );
      assert.ok(
        /Scourge of the House/i.test(titled.text),
        `LA-37: the enemy card should show the rival byname (got: ${titled.text})`
      );
      assert.equal(rail.rivalLine, true, 'LA-37: the arena-rival-epithet line should mount');

      await driver.clearErrorsAndAssertClean('LA-37');
    },
  });

  register({
    id: 'LA-38',
    tier: 1,
    feature: 'LA',
    track: 'living_arena',
    name: 'Wave 31: the Gilded Pram, Red Sand Mandate and Colossus Trial cards enable from the roster and launch their real-time shows',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await dismissTransientModals(driver);

      // Let the boot-time autosave debounce settle before rewriting its payload.
      await sleep(900);
      let seeded = 'not seeded';
      for (let attempt = 0; attempt < 25 && seeded !== 'ok'; attempt += 1) {
        seeded = await driver.cdp.evaluate(() => {
          const key = 'lex_atlantis_imperium_slots_v2';
          const raw = localStorage.getItem(key);
          if (!raw) return 'no archive';
          const archive = JSON.parse(raw);
          const campaign = archive?.autosave?.payload?.campaign;
          if (!campaign) return 'no autosave campaign';
          if (!Array.isArray(campaign.nations) || campaign.nations.length === 0) return 'no nations';
          if (!Array.isArray(campaign.pets) || campaign.pets.length === 0) return 'no pets';
          const nation = campaign.nations[0];
          const cycle = Number.isFinite(campaign.cycle) ? campaign.cycle : 1;
          const slave = {
            id: 'slave_pram_e2e',
            name: 'Pram-Bearer',
            gender: 'male',
            origin: 'Germania',
            capturedCycle: cycle,
            stats: { might: 6, agility: 5, intellect: 4, charisma: 3, cunning: 4, resilience: 5 },
            working: false,
            health: 100,
            workRate: 0,
            rations: 'full',
          };
          const prisoner = {
            id: 'prisoner_red_e2e',
            name: 'Red Sand Captive',
            originNationId: nation.id,
            originNationName: nation.name,
            source: 'raid',
            capturedCycle: cycle,
            infoValue: 20,
            broken: false,
          };
          campaign.slaves = [...(campaign.slaves || []).filter((s) => s.id !== slave.id), slave];
          campaign.prisoners = [...(campaign.prisoners || []).filter((p) => p.id !== prisoner.id), prisoner];
          const pet = campaign.pets.find((p) => p.tamed) || campaign.pets[0];
          if (!pet) return 'no tamed pet';
          pet.tamed = true;
          pet.mutations = Array.from(new Set([...(pet.mutations || []), 'sentient_hybrid']));
          localStorage.setItem(key, JSON.stringify(archive));
          return 'ok';
        });
        if (seeded !== 'ok') await sleep(200);
      }
      assert.equal(seeded, 'ok', `LA-38: the arena roster must be seeded into the autosave (got: ${seeded})`);

      await loadAutosaveThroughSaveDialog(driver, 'LA-38');
      await sleep(250);
      await dismissTransientModals(driver);

      await driver.clickNavTab(/^(Polity|Vetting.*)$/i);
      await driver.clickSelector('[data-testid="polity-subtab-arena"]');
      await driver.waitFor(
        () => Boolean(document.querySelector('[data-testid="arena-bout-pram"]')),
        5000,
        40,
        'LA-38: the Gilded Pram card button did not render'
      );

      const cards = await driver.cdp.evaluate(() => {
        const read = (id) => {
          const el = document.querySelector(`[data-testid="${id}"]`);
          if (!el) return null;
          return {
            disabled: el.disabled === true,
            text: (el.textContent || '').replace(/\s+/g, ' ').trim(),
          };
        };
        return {
          pram: read('arena-bout-pram'),
          cruelty: read('arena-bout-cruelty'),
          hybrid: read('arena-bout-hybrid'),
        };
      });
      assert.ok(cards.pram && !cards.pram.disabled, `LA-38: the Gilded Pram card must be enabled with a seeded slave (${JSON.stringify(cards.pram)})`);
      assert.ok(cards.cruelty && !cards.cruelty.disabled, 'LA-38: the Red Sand Mandate card must be enabled with a seeded prisoner');
      assert.ok(cards.hybrid && !cards.hybrid.disabled, 'LA-38: the Colossus Trial card must be enabled with a hybrid tamed beast');
      assert.match(cards.pram.text, /130 DA/);
      assert.match(cards.cruelty.text, /200 DA/);
      assert.match(cards.hybrid.text, /180 DA/);

      await driver.clickSelector('[data-testid="arena-bout-pram"]');
      await driver.waitFor(
        () => Boolean(document.querySelector('[data-testid="combat-arena-3d"]')),
        9000,
        40,
        'LA-38: the Gilded Pram card did not launch its real-time arena show'
      );
      await driver.waitFor(
        () => Boolean(document.querySelector('[data-testid="arena-fighter-rail"]')),
        9000,
        40,
        'LA-38: the arena fighter rail did not render'
      );

      const show = await driver.cdp.evaluate(() => {
        const railCards = Array.from(document.querySelectorAll('[data-testid="arena-fighter-card"]')).map((el) => ({
          side: el.getAttribute('data-side') || '',
          text: (el.textContent || '').replace(/\s+/g, ' ').trim(),
        }));
        return {
          railCards,
          text: (document.body.innerText || '').replace(/\s+/g, ' '),
        };
      });
      assert.ok(
        show.railCards.some((card) => card.side === 'house' && /Pram-Bearer/.test(card.text)),
        `LA-38: the Pram-Bearer slave should be the house fighter on the rail (${JSON.stringify(show.railCards.map((c) => [c.side, c.text.slice(0, 60)]))})`
      );
      assert.ok(/The Gilded Pram/i.test(show.text), 'LA-38: the show bill should name The Gilded Pram');

      await driver.clearErrorsAndAssertClean('LA-38');
    },
  });

  register({
    id: 'LA-39',
    tier: 1,
    feature: 'LA',
    track: 'living_arena',
    name: 'Wave 37: the Training Yard shows the active beast at Lv 1 with 90/100 XP; one 30 DA session levels it to Lv 2 (130/200 XP), marks it trained this cycle and is written to the autosave',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await dismissTransientModals(driver);

      let seeded = 'not seeded';
      for (let attempt = 0; attempt < 25 && seeded !== 'ok'; attempt += 1) {
        seeded = await driver.cdp.evaluate(() => {
          const key = 'lex_atlantis_imperium_slots_v2';
          const raw = localStorage.getItem(key);
          if (!raw) return 'no archive';
          const archive = JSON.parse(raw);
          const campaign = archive?.autosave?.payload?.campaign;
          if (!campaign) return 'no autosave campaign';
          const petId = campaign.activePetId || campaign.pets?.find((p) => p.tamed)?.id;
          if (!petId) return 'no active pet';
          campaign.dinarii = 500;
          campaign.arenaTraining = {};
          campaign.pets = (campaign.pets || []).map((pet) =>
            pet.id === petId ? { ...pet, combatXp: 90, combatLevel: 1 } : pet
          );
          localStorage.setItem(key, JSON.stringify(archive));
          return 'ok';
        });
        if (seeded !== 'ok') await sleep(200);
      }
      assert.equal(seeded, 'ok', `LA-39: the training fixture must be seeded into the autosave (got: ${seeded})`);

      await loadAutosaveThroughSaveDialog(driver, 'LA-39');
      await sleep(250);
      await dismissTransientModals(driver);

      await driver.clickNavTab(/^(Polity|Vetting.*)$/i);
      await driver.clickSelector('[data-testid="polity-subtab-arena"]');
      await driver.waitFor(
        () => Boolean(document.querySelector('[data-testid="arena-training"]')),
        5000,
        40,
        'LA-39: the Training Yard panel did not render'
      );
      const before = await driver.cdp.evaluate(() => {
        const chip = document.querySelector('[data-testid^="arena-trainer-beast:"]');
        const button = chip ? chip.querySelector('button') : null;
        return {
          chipText: (chip?.textContent || '').replace(/\s+/g, ' ').trim(),
          buttonTestId: button?.getAttribute('data-testid') || '',
          buttonText: (button?.textContent || '').replace(/\s+/g, ' ').trim(),
          disabled: button?.disabled ?? null,
        };
      });
      assert.ok(
        /Lv 1/.test(before.chipText) && /90\/100 XP/.test(before.chipText),
        `LA-39: the trainer chip should show Lv 1 and 90/100 XP (got: ${before.chipText.slice(0, 140)})`
      );
      assert.ok(
        /Train · 30 DA \(\+40 XP\)/.test(before.buttonText),
        `LA-39: the train button should read Train · 30 DA (+40 XP) (got: ${before.buttonText})`
      );
      assert.equal(before.disabled, false, 'LA-39: the train button should be enabled');
      assert.ok(before.buttonTestId.startsWith('arena-train-beast:'), 'LA-39: the button should carry arena-train-beast:<id>');
      const petId = before.buttonTestId.split(':')[1];

      await driver.clickSelector(`[data-testid="${before.buttonTestId}"]`);

      let saved = null;
      for (let attempt = 0; attempt < 30; attempt += 1) {
        saved = await driver.cdp.evaluate((id) => {
          const raw = localStorage.getItem('lex_atlantis_imperium_slots_v2');
          if (!raw) return null;
          const campaign = JSON.parse(raw)?.autosave?.payload?.campaign;
          if (!campaign) return null;
          const pet = (campaign.pets || []).find((p) => p.id === id);
          return {
            xp: pet?.combatXp ?? null,
            level: pet?.combatLevel ?? null,
            dinarii: campaign.dinarii,
            marker: campaign.arenaTraining?.[`beast:${id}`] ?? null,
            cycle: campaign.cycle,
          };
        }, petId);
        if (saved && saved.xp === 130 && saved.level === 2) break;
        await sleep(150);
      }
      assert.equal(saved?.xp, 130, `LA-39: the autosave should hold the beast at 130 XP (got: ${JSON.stringify(saved)})`);
      assert.equal(saved?.level, 2, 'LA-39: the beast should be Lv 2 in the autosave');
      assert.equal(saved?.dinarii, 470, 'LA-39: the 30 DA session should be deducted');
      assert.equal(saved?.marker, saved?.cycle, 'LA-39: arenaTraining should mark the beast trained this cycle');

      await driver.waitFor(
        () => {
          const chip = document.querySelector('[data-testid^="arena-trainer-beast:"]');
          const text = chip?.textContent || '';
          return /Lv 2/.test(text) && /130\/200 XP/.test(text) && /Trained this cycle/i.test(text);
        },
        5000,
        40,
        'LA-39: the Training Yard chip did not update to Lv 2 / 130/200 XP / Trained this cycle'
      );
      const after = await driver.cdp.evaluate(() => {
        const chip = document.querySelector('[data-testid^="arena-trainer-beast:"]');
        const button = chip ? chip.querySelector('button') : null;
        return {
          chipText: (chip?.textContent || '').replace(/\s+/g, ' ').trim(),
          disabled: button?.disabled ?? null,
        };
      });
      assert.equal(after.disabled, true, 'LA-39: the train button should be disabled after training this cycle');

      await driver.clearErrorsAndAssertClean('LA-39');
    },
  });

  register({
    id: 'LA-40',
    tier: 1,
    feature: 'LA',
    track: 'living_arena',
    name: 'Wave 38: the Wall of Names lists the seeded fallen fighters with their bynames, records and the +2 opening fervor line',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await dismissTransientModals(driver);

      let seeded = 'not seeded';
      for (let attempt = 0; attempt < 25 && seeded !== 'ok'; attempt += 1) {
        seeded = await driver.cdp.evaluate(() => {
          const key = 'lex_atlantis_imperium_slots_v2';
          const raw = localStorage.getItem(key);
          if (!raw) return 'no archive';
          const archive = JSON.parse(raw);
          const campaign = archive?.autosave?.payload?.campaign;
          if (!campaign) return 'no autosave campaign';
          const cycle = Number.isFinite(campaign.cycle) ? campaign.cycle : 1;
          campaign.arenaFallen = [
            {
              fighterKey: 'beast:beast_molossian_hound',
              name: 'Brutus',
              byname: 'the Blooded',
              wins: 2,
              bouts: 4,
              bestStreak: 2,
              fellCycle: cycle,
            },
            {
              fighterKey: 'slave:fallen_daga',
              name: 'Daga',
              byname: 'the Shamed',
              wins: 1,
              bouts: 3,
              bestStreak: 1,
              fellCycle: cycle,
            },
          ];
          localStorage.setItem(key, JSON.stringify(archive));
          return 'ok';
        });
        if (seeded !== 'ok') await sleep(200);
      }
      assert.equal(seeded, 'ok', `LA-40: the Wall of Names fixture must be seeded into the autosave (got: ${seeded})`);

      await loadAutosaveThroughSaveDialog(driver, 'LA-40');
      await sleep(250);
      await dismissTransientModals(driver);

      await driver.clickNavTab(/^(Polity|Vetting.*)$/i);
      await driver.clickSelector('[data-testid="polity-subtab-arena"]');
      await driver.waitFor(
        () => Boolean(document.querySelector('[data-testid="arena-fallen"]')),
        5000,
        40,
        'LA-40: the Wall of Names panel did not render'
      );
      const wall = await driver.cdp.evaluate(() => {
        const panel = document.querySelector('[data-testid="arena-fallen"]');
        return {
          text: (panel?.textContent || '').replace(/\s+/g, ' ').trim(),
          chips: Array.from(document.querySelectorAll('[data-testid^="arena-fallen-"]')).map((el) =>
            (el.textContent || '').replace(/\s+/g, ' ').trim()
          ),
        };
      });
      assert.ok(
        wall.text.includes('the Blooded') && wall.text.includes('the Shamed'),
        `LA-40: the wall should show both bynames (got: ${wall.text.slice(0, 200)})`
      );
      assert.ok(
        wall.text.includes('Brutus') && wall.text.includes('Daga'),
        `LA-40: the wall should name both fallen fighters (got: ${wall.text.slice(0, 200)})`
      );
      assert.ok(
        /\+2 opening fervor/.test(wall.text),
        `LA-40: two carved names should lend +2 opening fervor (got: ${wall.text.slice(0, 200)})`
      );
      assert.ok(
        wall.chips.some((chip) => chip.includes('2W/4B')),
        `LA-40: a fallen chip should show its career record (got: ${JSON.stringify(wall.chips)})`
      );

      await driver.clearErrorsAndAssertClean('LA-40');
    },
  });

  register({
    id: 'LA-41',
    tier: 1,
    feature: 'LA',
    track: 'living_arena',
    name: 'Wave 38: the Chemist and Eugenicist cards preview exact per-protocol outcomes for the selected slave (including dose cap copy), stay inside the collapsed body, and no other office gains a preview',
    async run(driver) {
      const A = { id: 'e2e_wave38_slave_a', name: 'Drusa (E2E Wave 38)' };
      const B = { id: 'e2e_wave38_slave_b', name: 'Tiro (E2E Wave 38)' };
      // Baseline A: all stats 5, health 80, tier 0, no doses. B differs everywhere
      // that matters and sits at the 2/2 dose cap so only its condition shifts.
      const STATS_A = { might: 5, agility: 5, intellect: 5, charisma: 5, cunning: 5, resilience: 5 };
      const STATS_B = { might: 9, agility: 4, intellect: 11, charisma: 6, cunning: 7, resilience: 8 };
      const EUG_HEADER = 'Eugenicist outcome preview';
      const EUG_LINES_A = [
        'Legion → might 5→8 · resilience 5→8 · health 80→70 · tier 0/3→1/3 · Steady',
        'Venator → agility 5→9 · might 5→7 · health 80→72 · tier 0/3→1/3 · Steady',
        'Oracle → intellect 5→9 · resilience 5→8 · health 80→74 · tier 0/3→1/3 · Lucid',
      ];
      const EUG_LINES_B = [
        'Legion → might 9→12 · resilience 8→11 · health 80→70 · tier 0/3→1/3 · Steady',
        'Venator → agility 4→8 · might 9→11 · health 80→72 · tier 0/3→1/3 · Steady',
        'Oracle → intellect 11→12 · resilience 8→11 · health 80→74 · tier 0/3→1/3 · Lucid',
      ];
      const CHEM_HEADER_A = 'Chemist outcome preview · Dose 0/2';
      const CHEM_LINES_A = [
        'Fury → Feral · might 5→7 · health 80→74',
        'Serenity → Serene · resilience 5→7 · health 80→88',
        'Clarity → Lucid · intellect 5→7 · agility 5→7',
      ];
      const CHEM_HEADER_B = 'Chemist outcome preview · Dose 2/2 · capped';
      const CHEM_LINES_B = [
        'Fury → Feral · stats fixed · only the condition shifts',
        'Serenity → Serene · stats fixed · only the condition shifts',
        'Clarity → Lucid · stats fixed · only the condition shifts',
      ];
      const OTHER_OFFICES = ['psychiatrist', 'executioner', 'libitinarius'];

      await driver.resetAndBoot('?autostart=1');
      await dismissTransientModals(driver);
      // Let the boot-time autosave debounce settle before rewriting its payload.
      await sleep(900);
      const seeded = await driver.cdp.evaluate(
        (key, a, b, statsA, statsB) => {
          const raw = localStorage.getItem(key);
          if (!raw) return { ok: false, reason: 'no autosave archive' };
          let archive;
          try {
            archive = JSON.parse(raw);
          } catch {
            return { ok: false, reason: 'autosave archive is not valid JSON' };
          }
          const payload = archive?.autosave?.payload;
          const camp = payload?.campaign;
          if (!camp) return { ok: false, reason: 'no campaign in the autosave' };
          if (payload.combat) return { ok: false, reason: 'expected a non-combat autosave before seeding' };
          const slave = (id, name, stats, health, doses, psychState, geneticTier) => ({
            id,
            name,
            gender: 'male',
            origin: 'Captive',
            capturedCycle: 1,
            stats,
            working: false,
            health,
            workRate: 40,
            rations: 'full',
            psychState,
            chemistDoses: doses,
            geneticTier,
          });
          // Wave 38 fixture: cycle 1, Chemist held; A is the clean baseline and B
          // is a second living slave already at the Chemist dose cap.
          camp.cycle = 1;
          camp.dinarii = Math.max(Number(camp.dinarii) || 0, 1000);
          camp.energyStockpile = Math.max(Number(camp.energyStockpile) || 0, 100);
          camp.currentOfficeId = 'chemist';
          camp.unlockedOfficeIds = Array.from(
            new Set([...(camp.unlockedOfficeIds || []), 'scientist', 'chemist'])
          );
          camp.slaves = [
            slave(a.id, a.name, statsA, 80, 0, 'steady', 0),
            slave(b.id, b.name, statsB, 80, 2, 'feral', 0),
          ];
          camp.prisoners = [];
          camp.officePractices = { lastCycle: {} };
          camp.markusTakeover = null;
          if (camp.markusAttention) {
            camp.markusAttention = { ...camp.markusAttention, takenOver: false };
          }
          localStorage.setItem(key, JSON.stringify(archive));
          return {
            ok: true,
            cycle: camp.cycle,
            currentOfficeId: camp.currentOfficeId,
            slaves: camp.slaves.map((s) => ({
              id: s.id,
              health: s.health,
              chemistDoses: s.chemistDoses,
              geneticTier: s.geneticTier,
              psychState: s.psychState,
            })),
          };
        },
        SAVE_STORAGE_KEY,
        A,
        B,
        STATS_A,
        STATS_B
      );
      assert.equal(seeded.ok, true, `LA-41: could not seed the Wave 38 autosave (${seeded.reason || ''})`);
      assert.equal(seeded.cycle, 1, 'LA-41: the fixture should set the current cycle to 1');
      assert.equal(seeded.currentOfficeId, 'chemist', 'LA-41: the Chemist office should be held');
      assert.deepEqual(
        seeded.slaves,
        [
          { id: A.id, health: 80, chemistDoses: 0, geneticTier: 0, psychState: 'steady' },
          { id: B.id, health: 80, chemistDoses: 2, geneticTier: 0, psychState: 'feral' },
        ],
        'LA-41: the fixture should carry both slaves with their known stats/health/dose/tier/state'
      );

      await loadAutosaveThroughSaveDialog(driver, 'LA-41 outcome preview');
      await sleep(250);
      await dismissTransientModals(driver);

      await driver.clickNavTab(/^Polity$/i);
      await driver.waitFor(
        () => Boolean(document.querySelector('[data-testid="polity-subtab-arena"]')),
        5000,
        40,
        'LA-41: Polity sub-tabs did not render'
      );
      await driver.clickSelector('[data-testid="polity-subtab-arena"]');
      await driver.waitFor(
        () => Boolean(document.querySelector('[data-testid="office-practices"]')),
        6000,
        40,
        'LA-41: the Doctrinal Office Practica panel did not mount under Polity → Arena'
      );

      const readSurface = () =>
        driver.cdp.evaluate(() => {
          const textOf = (el) => (el?.textContent || '').replace(/\s+/g, ' ').trim();
          const ids = ['eugenicist', 'chemist', 'psychiatrist', 'executioner', 'libitinarius'];
          const previews = {};
          for (const id of ids) {
            const el = document.querySelector(`[data-testid="office-${id}-outcome-preview"]`);
            const card = document.querySelector(`article[data-office-practice="${id}"]`);
            const body = document.querySelector(`#office-practice-body-${id}`);
            const toggle = document.querySelector(`[data-testid="office-practice-toggle-${id}"]`);
            const select = document.querySelector(`[data-testid="office-practice-subject-${id}"]`);
            if (el) {
              const children = Array.from(el.children).map((child) => textOf(child));
              const rects = el.getClientRects();
              previews[id] = {
                text: textOf(el),
                header: children[0] ?? '',
                lines: children.slice(1),
                count: document.querySelectorAll(`[data-testid="office-${id}-outcome-preview"]`).length,
                inCard: Boolean(card?.contains(el)),
                inBody: Boolean(body?.contains(el)),
                inHidden: Boolean(el.closest('[hidden]')),
                visible:
                  rects.length > 0 &&
                  Boolean(el.getBoundingClientRect().width) &&
                  Boolean(el.getBoundingClientRect().height),
              };
            } else {
              previews[id] = null;
            }
            previews[id] = previews[id]
              ? {
                  ...previews[id],
                  card: {
                    exists: Boolean(card),
                    expanded: toggle?.getAttribute('aria-expanded') ?? null,
                    bodyHidden: body ? Boolean(body.hidden) : null,
                    previewsInCard: card
                      ? card.querySelectorAll('[data-testid$="-outcome-preview"]').length
                      : -1,
                    selectValue: select?.value ?? null,
                  },
                }
              : null;
          }
          const cardState = {};
          for (const id of ids) {
            const card = document.querySelector(`article[data-office-practice="${id}"]`);
            const body = document.querySelector(`#office-practice-body-${id}`);
            const toggle = document.querySelector(`[data-testid="office-practice-toggle-${id}"]`);
            cardState[id] = {
              exists: Boolean(card),
              expanded: toggle?.getAttribute('aria-expanded') ?? null,
              bodyHidden: body ? Boolean(body.hidden) : null,
            };
          }
          return {
            previews,
            cards: cardState,
            allOutcomeTestIds: Array.from(
              document.querySelectorAll('[data-testid="office-practices"] [data-testid$="-outcome-preview"]')
            ).map((el) => el.getAttribute('data-testid')),
          };
        });

      const waitSurface = async (label, predicate) => {
        let last = null;
        for (let attempt = 0; attempt < 160; attempt += 1) {
          last = await readSurface();
          if (predicate(last)) return last;
          await sleep(60);
        }
        throw new Error(`${label}: condition not met; last=${JSON.stringify(last).slice(0, 2400)}`);
      };
      const choose = async (office, value) => {
        const changed = await driver.cdp.evaluate(
          (officeId, nextValue) => {
            const el = document.querySelector(`[data-testid="office-practice-subject-${officeId}"]`);
            if (!el) return { ok: false, reason: `no select for ${officeId}` };
            const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set;
            setter.call(el, nextValue);
            el.dispatchEvent(new Event('input', { bubbles: true }));
            el.dispatchEvent(new Event('change', { bubbles: true }));
            return { ok: true, value: el.value };
          },
          office,
          value
        );
        assert.equal(changed.ok, true, `LA-41: could not choose ${value} in ${office} (${changed.reason || ''})`);
        assert.equal(changed.value, value, `LA-41: the ${office} select should hold the chosen subject`);
      };

      // --- Initial surface: held Chemist open, Eugenicist collapsed, other offices clean ----
      const initial = await waitSurface(
        'LA-41: the held Chemist outcome preview did not become visible',
        (s) =>
          s.cards.chemist?.expanded === 'true' &&
          s.previews.chemist?.visible === true &&
          s.previews.eugenicist?.count === 1
      );
      assert.deepEqual(
        initial.allOutcomeTestIds,
        ['office-eugenicist-outcome-preview', 'office-chemist-outcome-preview'],
        'LA-41: only the Eugenicist and Chemist cards may mount an outcome preview'
      );
      for (const id of OTHER_OFFICES) {
        assert.equal(initial.previews[id], null, `LA-41: the ${id} card must not render an outcome preview`);
        assert.equal(initial.cards[id].exists, true, `LA-41: the ${id} card should exist`);
        assert.equal(initial.cards[id].expanded, 'false', `LA-41: the ${id} card should start collapsed`);
      }
      const chem0 = initial.previews.chemist;
      assert.equal(chem0.count, 1, 'LA-41: exactly one Chemist outcome preview should mount');
      assert.equal(chem0.inCard, true, 'LA-41: the Chemist preview should live inside the Chemist card');
      assert.equal(chem0.inBody, true, 'LA-41: the Chemist preview should live inside the Chemist card body');
      assert.equal(chem0.inHidden, false, 'LA-41: the open Chemist preview must not be inside a hidden ancestor');
      assert.equal(chem0.visible, true, 'LA-41: the held Chemist preview should be visible');
      assert.equal(chem0.header, CHEM_HEADER_A, 'LA-41: the Chemist header should read the baseline Dose 0/2 line');
      assert.deepEqual(chem0.lines, CHEM_LINES_A, 'LA-41: the Chemist preview should spell out all three protocols');
      assert.equal(chem0.card.previewsInCard, 1, 'LA-41: the Chemist card should contain exactly its own preview');
      assert.equal(chem0.card.selectValue, A.id, 'LA-41: the Chemist select should default to the baseline slave');

      const eugHidden = initial.previews.eugenicist;
      assert.equal(eugHidden.count, 1, 'LA-41: exactly one Eugenicist outcome preview should mount');
      assert.equal(eugHidden.inCard, true, 'LA-41: the Eugenicist preview should live inside the Eugenicist card');
      assert.equal(eugHidden.inBody, true, 'LA-41: the Eugenicist preview should live inside the Eugenicist card body');
      assert.equal(eugHidden.card.previewsInCard, 1, 'LA-41: the Eugenicist card should contain exactly its own preview');
      assert.equal(initial.cards.eugenicist.expanded, 'false', 'LA-41: the unheld Eugenicist card should start collapsed');
      assert.equal(initial.cards.eugenicist.bodyHidden, true, 'LA-41: the collapsed Eugenicist body should be hidden');
      assert.equal(eugHidden.inHidden, true, 'LA-41: the collapsed Eugenicist preview should sit inside a hidden ancestor');
      assert.equal(eugHidden.visible, false, 'LA-41: the collapsed Eugenicist preview should not be visible');

      // --- Collapsing the held Chemist card hides the preview but keeps it mounted -------------
      await driver.clickSelector('[data-testid="office-practice-toggle-chemist"]');
      const collapsed = await waitSurface(
        'LA-41: collapsing the Chemist card did not hide its outcome preview',
        (s) =>
          s.cards.chemist?.expanded === 'false' &&
          s.cards.chemist?.bodyHidden === true &&
          s.previews.chemist?.inHidden === true &&
          s.previews.chemist?.visible === false
      );
      assert.equal(collapsed.previews.chemist.count, 1, 'LA-41: the hidden Chemist preview should stay mounted in the DOM');
      assert.equal(collapsed.previews.chemist.inBody, true, 'LA-41: the hidden Chemist preview should stay inside the card body');
      assert.equal(collapsed.previews.chemist.lines.length, 3, 'LA-41: the hidden Chemist preview should keep its three lines');

      await driver.clickSelector('[data-testid="office-practice-toggle-chemist"]');
      const reopened = await waitSurface(
        'LA-41: reopening the Chemist card did not restore its outcome preview',
        (s) =>
          s.cards.chemist?.expanded === 'true' &&
          s.previews.chemist?.visible === true &&
          s.previews.chemist?.inHidden === false
      );
      assert.equal(reopened.previews.chemist.header, CHEM_HEADER_A, 'LA-41: reopening should restore the same Chemist header');
      assert.deepEqual(reopened.previews.chemist.lines, CHEM_LINES_A, 'LA-41: reopening should restore the same Chemist lines');

      // --- Switch the Chemist subject to the Dose 2/2 slave: header shows · capped ------------
      await choose('chemist', B.id);
      const chemCapped = await waitSurface(
        'LA-41: choosing the Dose 2/2 Chemist subject did not show the capped preview',
        (s) =>
          s.previews.chemist?.card.selectValue === B.id &&
          s.previews.chemist?.header === CHEM_HEADER_B &&
          s.previews.chemist?.visible === true
      );
      const chemB = chemCapped.previews.chemist;
      assert.equal(chemB.inBody, true, 'LA-41: the capped Chemist preview should stay inside the card body');
      assert.equal(chemB.inCard, true, 'LA-41: the capped Chemist preview should stay inside the Chemist card');
      assert.deepEqual(chemB.lines, CHEM_LINES_B, 'LA-41: the capped Chemist preview should show stats fixed for every protocol');
      assert.ok(
        chemB.lines.every((line) => line.includes('stats fixed · only the condition shifts')),
        `LA-41: every capped line should say stats fixed (got: ${JSON.stringify(chemB.lines)})`
      );
      assert.equal(
        chemB.lines.some((line) => line.includes('might 9→') || line.includes('agility 4→') || line.includes('intellect 11→')),
        false,
        'LA-41: a capped preview must not advertise the second slave’s stat gains'
      );
      assert.equal(chemB.count, 1, 'LA-41: the capped preview should still mount exactly once');

      await choose('chemist', A.id);
      const chemBack = await waitSurface(
        'LA-41: switching the Chemist subject back did not restore the baseline preview',
        (s) => s.previews.chemist?.card.selectValue === A.id && s.previews.chemist?.header === CHEM_HEADER_A
      );
      assert.deepEqual(chemBack.previews.chemist.lines, CHEM_LINES_A, 'LA-41: switching back should restore the baseline Chemist lines');

      // --- Open the Eugenicist card: exact baseline lines, then switch subject -----------------
      await driver.clickSelector('[data-testid="office-practice-toggle-eugenicist"]');
      const eugOpen = await waitSurface(
        'LA-41: opening the Eugenicist card did not reveal its outcome preview',
        (s) =>
          s.cards.eugenicist?.expanded === 'true' &&
          s.cards.eugenicist?.bodyHidden === false &&
          s.previews.eugenicist?.visible === true &&
          s.previews.eugenicist?.inHidden === false
      );
      const eugA = eugOpen.previews.eugenicist;
      assert.equal(eugA.count, 1, 'LA-41: exactly one Eugenicist outcome preview should mount after opening');
      assert.equal(eugA.inCard, true, 'LA-41: the opened Eugenicist preview should live inside the Eugenicist card');
      assert.equal(eugA.inBody, true, 'LA-41: the opened Eugenicist preview should live inside the Eugenicist card body');
      assert.equal(eugA.header, EUG_HEADER, 'LA-41: the Eugenicist preview header should read exactly');
      assert.deepEqual(eugA.lines, EUG_LINES_A, 'LA-41: the Eugenicist preview should spell out all three strains');
      assert.equal(eugA.card.selectValue, A.id, 'LA-41: the Eugenicist select should default to the baseline slave');

      await choose('eugenicist', B.id);
      const eugSwitched = await waitSurface(
        'LA-41: choosing the second Eugenicist subject did not update its outcome preview',
        (s) =>
          s.previews.eugenicist?.card.selectValue === B.id &&
          s.previews.eugenicist?.header === EUG_HEADER &&
          s.previews.eugenicist?.lines?.[0] === EUG_LINES_B[0]
      );
      const eugB = eugSwitched.previews.eugenicist;
      assert.equal(eugB.inBody, true, 'LA-41: the switched Eugenicist preview should stay inside the card body');
      assert.equal(eugB.visible, true, 'LA-41: the switched Eugenicist preview should stay visible');
      assert.deepEqual(eugB.lines, EUG_LINES_B, 'LA-41: switching the Eugenicist subject should recompute every strain line');
      assert.notDeepEqual(eugB.lines, EUG_LINES_A, 'LA-41: the Eugenicist preview should change with the subject');
      assert.equal(
        eugSwitched.previews.chemist?.header,
        CHEM_HEADER_A,
        'LA-41: switching the Eugenicist subject must not disturb the Chemist preview'
      );
      assert.deepEqual(
        eugSwitched.previews.chemist?.lines,
        CHEM_LINES_A,
        'LA-41: switching the Eugenicist subject must not disturb the Chemist lines'
      );

      await choose('eugenicist', A.id);
      const eugBack = await waitSurface(
        'LA-41: switching the Eugenicist subject back did not restore the baseline preview',
        (s) =>
          s.previews.eugenicist?.card.selectValue === A.id &&
          s.previews.eugenicist?.lines?.[0] === EUG_LINES_A[0]
      );
      assert.deepEqual(eugBack.previews.eugenicist.lines, EUG_LINES_A, 'LA-41: switching back should restore the baseline Eugenicist lines');
      assert.deepEqual(
        eugBack.allOutcomeTestIds,
        ['office-eugenicist-outcome-preview', 'office-chemist-outcome-preview'],
        'LA-41: still only the two outcome previews after both cards are open'
      );
      for (const id of OTHER_OFFICES) {
        assert.equal(eugBack.previews[id], null, `LA-41: the ${id} card must stay without an outcome preview`);
      }

      // --- Capture evidence: both outcome previews visible on the baseline slave --------------
      await driver.cdp.evaluate(() => {
        document.querySelector('[data-testid="office-practices"]')?.scrollIntoView({ block: 'start' });
        document.querySelectorAll('button').forEach((button) => {
          if (
            button.classList.contains('fixed') &&
            button.classList.contains('bottom-4') &&
            button.classList.contains('right-4')
          ) {
            button.style.visibility = 'hidden';
          }
        });
      });
      await sleep(200);
      const panelBottom = await driver.cdp.evaluate(() => {
        const panel = document.querySelector('[data-testid="office-practices"]');
        if (!panel) return null;
        const rect = panel.getBoundingClientRect();
        return Math.ceil(rect.bottom + window.scrollY) + 32;
      });
      assert.ok(panelBottom, 'LA-41: the office-practices panel was not found for the screenshot');
      let screenshot = null;
      try {
        await driver.cdp.send('Emulation.setDeviceMetricsOverride', {
          width: 1440,
          height: Math.max(900, panelBottom),
          deviceScaleFactor: 1,
          mobile: false,
        });
        await sleep(350);
        await driver.cdp.evaluate(() => window.scrollTo(0, 0));
        await sleep(150);
        const clip = await driver.cdp.evaluate(() => {
          const panel = document.querySelector('[data-testid="office-practices"]');
          if (!panel) return null;
          const rect = panel.getBoundingClientRect();
          return {
            x: 0,
            y: Math.max(0, Math.floor(rect.top + window.scrollY) - 12),
            width: 1440,
            height: Math.ceil(rect.height) + 24,
            panelBottom: Math.ceil(rect.bottom),
            innerHeight: window.innerHeight,
          };
        });
        assert.ok(clip, 'LA-41: the office-practices panel was not found for the screenshot clip');
        assert.ok(
          clip.panelBottom <= clip.innerHeight,
          `LA-41: the screenshot panel bottom ${clip.panelBottom} exceeds the ${clip.innerHeight}px viewport`
        );
        screenshot = await driver.cdp.captureScreenshot(clip);
      } finally {
        await driver.cdp.send('Emulation.clearDeviceMetricsOverride').catch(() => {});
        await driver.cdp.evaluate(() => window.scrollTo(0, 0)).catch(() => {});
      }
      const { writeFile } = await import('node:fs/promises');
      const shotPath = new URL('../../docs/screenshots/office-outcomes-wave38.png', import.meta.url);
      await writeFile(shotPath, screenshot);

      await driver.clearErrorsAndAssertClean('LA-41');
    },
  });

  register({
    id: 'LA-42',
    tier: 1,
    feature: 'LA',
    track: 'living_arena',
    name: 'Wave 39: the Ludus Roll-Call shows a living beast in one line (byname, boon, gear, wound, XP, W/B), a ghost slave stays out of the living panels, a fallen career reads fallen with no boon, and Strip removes the fitted rig and persists',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await dismissTransientModals(driver);
      // Let the boot-time autosave debounce settle before rewriting its payload.
      await sleep(900);

      let seeded = 'not seeded';
      for (let attempt = 0; attempt < 25 && seeded !== 'ok'; attempt += 1) {
        seeded = await driver.cdp.evaluate(() => {
          const key = 'lex_atlantis_imperium_slots_v2';
          const raw = localStorage.getItem(key);
          if (!raw) return 'no archive';
          const archive = JSON.parse(raw);
          const campaign = archive?.autosave?.payload?.campaign;
          if (!campaign) return 'no autosave campaign';
          const petId = campaign.activePetId || campaign.pets?.find((p) => p.tamed)?.id;
          if (!petId) return 'no active pet';
          const pet = campaign.pets?.find((p) => p.id === petId);
          const petKey = `beast:${petId}`;
          const ghostKey = 'slave:gone_daga';
          const cycle = Number.isFinite(campaign.cycle) ? campaign.cycle : 1;
          campaign.dinarii = 500;
          campaign.slaves = (campaign.slaves || []).filter((slave) => slave.id !== 'gone_daga');
          campaign.arenaArmory = Array.from(new Set([...(campaign.arenaArmory || []), 'gladius']));
          campaign.arenaWeaponLoadouts = {
            ...(campaign.arenaWeaponLoadouts || {}),
            [petKey]: 'gladius',
            [ghostKey]: 'gladius',
          };
          campaign.pets = (campaign.pets || []).map((entry) =>
            entry.id === petId ? { ...entry, combatXp: 90, combatLevel: 1 } : entry
          );
          campaign.arenaWounds = [
            {
              woundId: 'rib_wrap',
              fighterKey: petKey,
              fighterName: pet?.name || 'Brutus',
              gainedCycle: cycle,
              healOnCycle: cycle + 5,
            },
            {
              woundId: 'rib_wrap',
              fighterKey: ghostKey,
              fighterName: 'Daga',
              gainedCycle: cycle,
              healOnCycle: cycle + 5,
            },
          ];
          campaign.arenaTraining = { ...(campaign.arenaTraining || {}), [ghostKey]: cycle };
          campaign.arenaCareers = {
            ...(campaign.arenaCareers || {}),
            [petKey]: {
              fighterKey: petKey,
              name: pet?.name || 'Brutus',
              bouts: 4,
              wins: 2,
              currentStreak: 1,
              bestStreak: 2,
              lastBoutCycle: cycle,
            },
            [ghostKey]: {
              fighterKey: ghostKey,
              name: 'Daga',
              bouts: 3,
              wins: 1,
              currentStreak: 0,
              bestStreak: 1,
              lastBoutCycle: cycle,
            },
          };
          campaign.arenaFallen = [
            ...(campaign.arenaFallen || []).filter((entry) => entry?.fighterKey !== ghostKey),
            {
              fighterKey: ghostKey,
              name: 'Daga',
              byname: 'the Shamed',
              wins: 1,
              bouts: 3,
              bestStreak: 1,
              fellCycle: cycle,
            },
          ];
          localStorage.setItem(key, JSON.stringify(archive));
          return 'ok';
        });
        if (seeded !== 'ok') await sleep(200);
      }
      assert.equal(seeded, 'ok', `LA-42: the Roll-Call fixture must be seeded into the autosave (got: ${seeded})`);

      await loadAutosaveThroughSaveDialog(driver, 'LA-42');
      await sleep(250);
      await dismissTransientModals(driver);

      await driver.clickNavTab(/^(Polity|Vetting.*)$/i);
      await driver.clickSelector('[data-testid="polity-subtab-arena"]');
      await driver.waitFor(
        () => Boolean(document.querySelector('[data-testid="arena-roll-call"]')),
        5000,
        40,
        'LA-42: the Ludus Roll-Call panel did not render'
      );

      const initial = await driver.cdp.evaluate(() => {
        const textOf = (el) => (el?.textContent || '').replace(/\s+/g, ' ').trim();
        const rollCall = document.querySelector('[data-testid="arena-roll-call"]');
        const chips = Array.from(document.querySelectorAll('[data-testid^="arena-rollcall-"]'));
        const beastChip = chips.find((el) => (el.getAttribute('data-testid') || '').startsWith('arena-rollcall-beast:'));
        const fitted = document.querySelector('[data-testid="arena-armory-fitted"]');
        const wounds = document.querySelector('[data-testid="arena-wound-list"]');
        const dagaChip = document.querySelector('[data-testid="arena-career-slave:gone_daga"]');
        return {
          rollCallText: textOf(rollCall),
          rollCallTestIds: chips.map((el) => el.getAttribute('data-testid')),
          beastTestId: beastChip?.getAttribute('data-testid') || '',
          beastText: textOf(beastChip),
          fittedText: textOf(fitted),
          hasGhostFitted: Boolean(document.querySelector('[data-testid="arena-fitted-slave:gone_daga"]')),
          hasBeastFitted: Boolean(document.querySelector('[data-testid^="arena-fitted-beast:"]')),
          woundText: textOf(wounds),
          hasGhostTreat: Boolean(document.querySelector('[data-testid="arena-treat-slave:gone_daga-rib_wrap"]')),
          hasBeastTreat: Boolean(document.querySelector('[data-testid^="arena-treat-beast:"]')),
          ghostRollCall: Boolean(document.querySelector('[data-testid="arena-rollcall-slave:gone_daga"]')),
          dagaText: textOf(dagaChip),
          ghostBoon: Boolean(document.querySelector('[data-testid="arena-boon-slave:gone_daga"]')),
          beastBoon: Boolean(document.querySelector('[data-testid^="arena-boon-beast:"]')),
          hasStrip: Boolean(document.querySelector('[data-testid^="arena-unequip-beast:"]')),
        };
      });

      assert.ok(initial.beastTestId.startsWith('arena-rollcall-beast:'), `LA-42: the Roll-Call chip should carry arena-rollcall-beast:<id> (got: ${initial.beastTestId})`);
      assert.equal(
        initial.beastText.includes('the Scarred'),
        true,
        `LA-42: the beast chip should show the Scarred byname (got: ${initial.beastText.slice(0, 260)})`
      );
      assert.equal(
        initial.beastText.includes('+1 attack, +2 spectacle, +2 fervor'),
        true,
        `LA-42: the beast chip should show the Scarred boon label (got: ${initial.beastText.slice(0, 260)})`
      );
      assert.ok(initial.beastText.includes('Arena Gladius'), `LA-42: the beast chip should name its fitted weapon (got: ${initial.beastText.slice(0, 260)})`);
      assert.ok(initial.beastText.includes('Cracked Ribs'), `LA-42: the beast chip should name its active wound (got: ${initial.beastText.slice(0, 260)})`);
      assert.ok(initial.beastText.includes('Lv 1'), `LA-42: the beast chip should show Lv 1 (got: ${initial.beastText.slice(0, 260)})`);
      assert.ok(initial.beastText.includes('90/100 XP'), `LA-42: the beast chip should show 90/100 XP (got: ${initial.beastText.slice(0, 260)})`);
      assert.ok(initial.beastText.includes('2W/4B'), `LA-42: the beast chip should show 2W/4B (got: ${initial.beastText.slice(0, 260)})`);
      assert.equal(initial.ghostRollCall, false, 'LA-42: the ghost slave must not appear in the Roll-Call');
      assert.equal(initial.rollCallTestIds.some((id) => id.includes('gone_daga')), false);

      assert.equal(initial.hasBeastFitted, true, 'LA-42: the living beast should still have a fitted chip');
      assert.equal(initial.hasGhostFitted, false, 'LA-42: the ghost must be absent from Currently fitted');
      assert.equal(/Daga|gone_daga/.test(initial.fittedText), false, `LA-42: Currently fitted should not name the ghost (got: ${initial.fittedText.slice(0, 200)})`);
      assert.equal(initial.hasBeastTreat, true, 'LA-42: the living beast wound should keep its Medicus button');
      assert.equal(initial.hasGhostTreat, false, 'LA-42: the ghost wound must have no Medicus button');
      assert.equal(/Daga|gone_daga/.test(initial.woundText), false, `LA-42: Wounds & the Medicus should not list the ghost (got: ${initial.woundText.slice(0, 200)})`);

      assert.ok(initial.dagaText.includes('fallen'), `LA-42: Daga's Roll of Honour chip should be marked fallen (got: ${initial.dagaText.slice(0, 200)})`);
      assert.ok(initial.dagaText.includes('the Shamed'), `LA-42: Daga's chip should print the wall snapshot byname (got: ${initial.dagaText.slice(0, 200)})`);
      assert.ok(initial.dagaText.includes('1W/3B'), `LA-42: Daga's chip should keep her career record (got: ${initial.dagaText.slice(0, 200)})`);
      assert.equal(initial.ghostBoon, false, 'LA-42: a fallen career must render no arena-boon-<key> span');
      assert.equal(initial.beastBoon, true, 'LA-42: the living beast keeps its arena-boon span');
      assert.equal(initial.hasStrip, true, 'LA-42: the fitted beast chip should carry a Strip button');

      const petKey = initial.beastTestId.slice('arena-rollcall-'.length);
      await driver.clickSelector(`[data-testid="arena-unequip-${petKey}"]`);

      let saved = null;
      for (let attempt = 0; attempt < 40; attempt += 1) {
        saved = await driver.cdp.evaluate((key) => {
          const raw = localStorage.getItem('lex_atlantis_imperium_slots_v2');
          if (!raw) return null;
          const campaign = JSON.parse(raw)?.autosave?.payload?.campaign;
          if (!campaign) return null;
          const loadouts = campaign.arenaWeaponLoadouts || {};
          return {
            hasKey: Object.prototype.hasOwnProperty.call(loadouts, key),
            value: loadouts[key] ?? null,
            hasGhostKey: Object.prototype.hasOwnProperty.call(loadouts, 'slave:gone_daga'),
            ghostValue: loadouts['slave:gone_daga'] ?? null,
            hasHybridKey: Object.prototype.hasOwnProperty.call(
              loadouts,
              `hybrid:${key.slice('beast:'.length)}`
            ),
          };
        }, petKey);
        if (saved && saved.hasKey === false) break;
        await sleep(150);
      }
      assert.equal(saved?.hasKey, false, `LA-42: the autosave should drop arenaWeaponLoadouts[${petKey}] after Strip (got: ${JSON.stringify(saved)})`);
      assert.equal(
        saved?.hasGhostKey,
        true,
        `LA-42: Strip must not destructively migrate the ghost's stored loadout key (got: ${JSON.stringify(saved)})`
      );
      assert.equal(saved?.ghostValue, 'gladius', 'LA-42: the ghost loadout value stays untouched in the save');
      assert.equal(
        saved?.hasHybridKey,
        false,
        `LA-42: no hybrid:<petId> fitting may remain after Strip (got: ${JSON.stringify(saved)})`
      );

      await driver.waitFor(
        () => {
          const fitted = document.querySelector('[data-testid="arena-armory-fitted"]');
          const beastChip = document.querySelector('[data-testid^="arena-rollcall-beast:"]');
          const text = (beastChip?.textContent || '').replace(/\s+/g, ' ');
          return !fitted?.querySelector('[data-testid^="arena-fitted-beast:"]') && /\bbare\b/.test(text) && !/Arena Gladius/.test(text);
        },
        5000,
        40,
        'LA-42: stripping the beast rig should remove its fitted chip and show bare on the Roll-Call'
      );
      const after = await driver.cdp.evaluate(() => {
        const fitted = document.querySelector('[data-testid="arena-armory-fitted"]');
        const beastChip = document.querySelector('[data-testid^="arena-rollcall-beast:"]');
        return {
          hasBeastFitted: Boolean(document.querySelector('[data-testid^="arena-fitted-beast:"]')),
          fittedText: (fitted?.textContent || '').replace(/\s+/g, ' ').trim(),
          beastText: (beastChip?.textContent || '').replace(/\s+/g, ' ').trim(),
        };
      });
      assert.equal(after.hasBeastFitted, false, 'LA-42: the striped beast should have no fitted chip');
      assert.ok(/\bbare\b/.test(after.beastText), `LA-42: the Roll-Call should read bare after Strip (got: ${after.beastText.slice(0, 240)})`);
      assert.equal(/Arena Gladius/.test(after.beastText), false, 'LA-42: the stripped weapon name should leave the Roll-Call chip');

      await driver.clearErrorsAndAssertClean('LA-42');
    },
  });

  register({
    id: 'LA-43',
    tier: 1,
    feature: 'LA',
    track: 'living_arena',
    name: 'Wave 42: the War Table dossier carries the read-only Court Ledger for the selected nation (standing/mood, casus belli, foreign war, newest touching consequence), swaps when another nation is selected, and a missing pair reads the empty Neutral ledger',
    async run(driver) {
      const FX = {
        aStanding: 42,
        aCasusBelli: 'The Europan grain fleet was seized in the strait',
        aWarSinceCycle: 3,
        bStanding: -40,
        aTitle: 'The Europan Tribute',
        aNote: 'The Europan court accepted the tribute and lowered its tariffs',
        aCycle: 4,
        bTitle: 'The North Atlantic Truce',
        bNote: 'North Atlantic envoys signed a grain truce',
        bCycle: 6,
        olderTitle: 'Older Europan Note',
        olderNote: 'An older Europan note that must not surface',
        olderCycle: 2,
      };

      await driver.resetAndBoot('?autostart=1');
      await dismissTransientModals(driver);
      // Let the boot-time autosave debounce settle before rewriting its payload.
      await sleep(900);

      let seeded = null;
      for (let attempt = 0; attempt < 25; attempt += 1) {
        seeded = await driver.cdp.evaluate(
          (key, fx) => {
            const raw = localStorage.getItem(key);
            if (!raw) return { ok: false, reason: 'no autosave archive yet' };
            let archive;
            try {
              archive = JSON.parse(raw);
            } catch {
              return { ok: false, reason: 'autosave archive is not valid JSON' };
            }
            const campaign = archive?.autosave?.payload?.campaign;
            if (!campaign) return { ok: false, reason: 'no campaign in the autosave' };
            const nations = Array.isArray(campaign.nations) ? campaign.nations : [];
            if (nations.length < 3) return { ok: false, reason: 'expected at least three nations' };
            const [a, b, c] = nations;
            if (!a?.id || !b?.id || !c?.id) return { ok: false, reason: 'nations missing ids' };
            // The id the ledger sorts 'imperium' against, by code unit.
            const pairKey = (id) => (id <= 'imperium' ? `${id}|imperium` : `imperium|${id}`);
            const response = (id, label) => ({
              id,
              label,
              hint: '',
              requiresDinarii: 0,
              effects: {},
              outcomeText: '',
            });
            const dispatch = (id, cycle, nation, title, note) => ({
              id,
              kind: 'tribute_demand',
              source: 'nation',
              status: 'resolved',
              cycle,
              expiresCycle: cycle + 2,
              resolvedCycle: cycle,
              seq: cycle,
              actorId: nation.id,
              actorName: `${nation.name} Envoy`,
              title,
              body: 'A tribute demand dispatched to the Imperium.',
              participants: [{ kind: 'nation', id: nation.id, name: nation.name, role: 'actor' }],
              payload: { nationId: nation.id, amountDinarii: 120 },
              responses: [
                response('accept', 'Accept the tribute'),
                response('refuse', 'Refuse the tribute'),
              ],
              chosenResponseId: 'accept',
              consequenceNote: note,
              chainId: null,
              linkedMissionId: null,
              linkedRouteIds: [],
              seed: cycle * 17 + 3,
            });
            // Wave 42 fixture: A has a full pair record and two touching
            // consequences (the newer cycle wins); B has its own pair record
            // and its own newer consequence; C has no pair record at all.
            campaign.livingWorld = {
              version: 1,
              seq: 12,
              dispatches: [],
              history: [
                dispatch('wd_e2e42_b', fx.bCycle, b, fx.bTitle, fx.bNote),
                dispatch('wd_e2e42_a', fx.aCycle, a, fx.aTitle, fx.aNote),
                dispatch('wd_e2e42_a_old', fx.olderCycle, a, fx.olderTitle, fx.olderNote),
              ],
              relations: [
                {
                  pairKey: pairKey(a.id),
                  value: fx.aStanding,
                  casusBelli: fx.aCasusBelli,
                  atWarWith: b.id,
                  warSinceCycle: fx.aWarSinceCycle,
                  lastEventCycle: fx.aCycle,
                },
                {
                  pairKey: pairKey(b.id),
                  value: fx.bStanding,
                  casusBelli: null,
                  atWarWith: null,
                  warSinceCycle: null,
                  lastEventCycle: fx.bCycle,
                },
              ],
              bonds: [],
              lastStepCycle: 0,
            };
            localStorage.setItem(key, JSON.stringify(archive));
            return {
              ok: true,
              a: { id: a.id, name: a.name },
              b: { id: b.id, name: b.name },
              c: { id: c.id, name: c.name },
              pairKeys: [pairKey(a.id), pairKey(b.id), pairKey(c.id)],
            };
          },
          SAVE_STORAGE_KEY,
          FX
        );
        if (seeded?.ok) break;
        await sleep(200);
      }
      assert.equal(seeded?.ok, true, `LA-43: could not seed the Wave 42 autosave (${seeded?.reason || ''})`);
      const A = seeded.a;
      const B = seeded.b;
      const C = seeded.c;
      assert.equal(
        seeded.pairKeys.filter((key) => key.startsWith('imperium|') || key.endsWith('|imperium')).length,
        3,
        'LA-43: every seeded pair key should anchor on the imperium actor'
      );

      await loadAutosaveThroughSaveDialog(driver, 'LA-43 court ledger');
      await sleep(250);
      await dismissTransientModals(driver);
      await driver.clickNavTab(/^War Table$/i);
      await driver.waitFor(
        () => Boolean(document.querySelector('[data-testid="war-table-pair-standing"]')),
        6000,
        40,
        'LA-43: the War Table Court Ledger strip did not mount'
      );

      const escapeRx = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const selectNation = async (nation) => {
        await driver.clickButton(new RegExp(`^Select ${escapeRx(nation.name)} \\(`));
        await driver.waitFor(
          (name) => {
            const strip = document.querySelector('[data-testid="war-table-pair-standing"]');
            const heading = strip?.closest('aside')?.querySelector('h3');
            return (heading?.textContent || '').trim() === name;
          },
          5000,
          40,
          `LA-43: selecting ${nation.name} did not swap the War Table dossier`,
          [nation.name]
        );
      };
      const readStrip = () =>
        driver.cdp.evaluate(() => {
          const strip = document.querySelector('[data-testid="war-table-pair-standing"]');
          if (!strip) return null;
          const rect = strip.getBoundingClientRect();
          const aside = strip.closest('aside');
          return {
            tagName: strip.tagName,
            standing: strip.getAttribute('data-standing'),
            mood: strip.getAttribute('data-mood'),
            casusBelli: strip.getAttribute('data-casus-belli'),
            atWarWith: strip.getAttribute('data-at-war-with'),
            lastConsequence: strip.getAttribute('data-last-consequence'),
            text: (strip.textContent || '').replace(/\s+/g, ' ').trim(),
            dossierHeading: (aside?.querySelector('h3')?.textContent || '').trim(),
            interactive: strip.querySelectorAll(
              'button, a, input, select, textarea, [role="button"], [tabindex], [contenteditable="true"]'
            ).length,
            stripCount: document.querySelectorAll('[data-testid="war-table-pair-standing"]').length,
            visible: rect.width > 0 && rect.height > 0,
          };
        });

      // ---- Nation A: full pair record + two touching consequences -----------
      await selectNation(A);
      const a = await readStrip();
      assert.ok(a, 'LA-43: the Court Ledger strip should be present for the first nation');
      assert.equal(a.visible, true, 'LA-43: the Court Ledger strip should be visible');
      assert.equal(a.stripCount, 1, 'LA-43: exactly one Court Ledger strip should render');
      assert.equal(a.tagName, 'DIV', 'LA-43: the Court Ledger strip should be a display-only div');
      assert.equal(a.dossierHeading, A.name, `LA-43: the dossier should be showing ${A.name}`);
      assert.equal(a.standing, '42', `LA-43: data-standing should carry the pair value (got: ${a.standing})`);
      assert.equal(a.mood, 'admiring', `LA-43: data-mood should be admiring at 42 (got: ${a.mood})`);
      assert.equal(a.casusBelli, FX.aCasusBelli, 'LA-43: data-casus-belli should carry the pair casus belli');
      assert.equal(a.atWarWith, B.id, `LA-43: data-at-war-with should carry ${B.id} (got: ${a.atWarWith})`);
      assert.equal(a.lastConsequence, FX.aNote, 'LA-43: data-last-consequence should carry the newest touching note');
      assert.ok(a.text.includes('Court Ledger'), `LA-43: the strip should be headed Court Ledger (got: ${a.text.slice(0, 240)})`);
      assert.ok(a.text.includes('Standing 42 · Admiring'), `LA-43: the strip should read Standing 42 · Admiring (got: ${a.text.slice(0, 240)})`);
      assert.ok(a.text.includes(`Casus belli: ${FX.aCasusBelli}`), `LA-43: the strip should print the casus belli (got: ${a.text.slice(0, 300)})`);
      assert.ok(a.text.includes(`Foreign war: ${B.name} (${B.id})`), `LA-43: the strip should resolve the foreign war name and id (got: ${a.text.slice(0, 300)})`);
      assert.ok(
        a.text.includes(`Last consequence: ${FX.aTitle} — ${FX.aNote} · Cycle ${FX.aCycle}`),
        `LA-43: the strip should print the newest touching consequence with title, note and cycle (got: ${a.text.slice(0, 360)})`
      );
      assert.equal(a.text.includes(FX.olderNote), false, 'LA-43: an older consequence must not surface above the newest one');
      assert.equal(a.interactive, 0, 'LA-43: the Court Ledger strip must carry no interactive controls');

      // ---- Nation B: different standing, no casus belli / foreign war -------
      await selectNation(B);
      const b = await readStrip();
      assert.ok(b, 'LA-43: the Court Ledger strip should still be present after switching nation');
      assert.equal(b.dossierHeading, B.name, `LA-43: the dossier should have swapped to ${B.name}`);
      assert.equal(b.standing, '-40', `LA-43: data-standing should follow the selected nation (got: ${b.standing})`);
      assert.equal(b.mood, 'scornful', `LA-43: data-mood should be scornful at -40 (got: ${b.mood})`);
      assert.equal(b.casusBelli, '', 'LA-43: a null casus belli should read as an empty attribute');
      assert.equal(b.atWarWith, '', 'LA-43: a null atWarWith should read as an empty attribute');
      assert.equal(b.lastConsequence, FX.bNote, 'LA-43: data-last-consequence should switch to the second nation’s newest note');
      assert.ok(b.text.includes('Standing -40 · Scornful'), `LA-43: the strip should read Standing -40 · Scornful (got: ${b.text.slice(0, 240)})`);
      assert.ok(b.text.includes('Casus belli: No casus belli recorded'), `LA-43: an absent casus belli should read No casus belli recorded (got: ${b.text.slice(0, 300)})`);
      assert.ok(b.text.includes('Foreign war: No foreign war'), `LA-43: an absent foreign war should read No foreign war (got: ${b.text.slice(0, 300)})`);
      assert.ok(
        b.text.includes(`Last consequence: ${FX.bTitle} — ${FX.bNote} · Cycle ${FX.bCycle}`),
        `LA-43: the strip should print the second nation’s newest consequence (got: ${b.text.slice(0, 360)})`
      );
      assert.equal(b.text.includes(FX.aNote), false, 'LA-43: the first nation’s consequence must leave the strip after switching');
      assert.equal(b.interactive, 0, 'LA-43: the Court Ledger strip must carry no interactive controls after switching');

      // ---- Nation C: no pair record → empty Neutral ledger -------------------
      await selectNation(C);
      const c = await readStrip();
      assert.ok(c, 'LA-43: the Court Ledger strip should still be present for a nation with no pair record');
      assert.equal(c.dossierHeading, C.name, `LA-43: the dossier should have swapped to ${C.name}`);
      assert.equal(c.standing, '0', `LA-43: a missing pair should read standing 0 (got: ${c.standing})`);
      assert.equal(c.mood, 'neutral', `LA-43: a missing pair should read neutral (got: ${c.mood})`);
      assert.equal(c.casusBelli, '', 'LA-43: a missing pair should leave data-casus-belli empty');
      assert.equal(c.atWarWith, '', 'LA-43: a missing pair should leave data-at-war-with empty');
      assert.equal(c.lastConsequence, '', 'LA-43: an untouched nation should leave data-last-consequence empty');
      assert.ok(c.text.includes('Standing 0 · Neutral'), `LA-43: a missing pair should read Standing 0 · Neutral (got: ${c.text.slice(0, 240)})`);
      assert.ok(c.text.includes('Casus belli: No casus belli recorded'), `LA-43: a missing pair should read No casus belli recorded (got: ${c.text.slice(0, 300)})`);
      assert.ok(c.text.includes('Foreign war: No foreign war'), `LA-43: a missing pair should read No foreign war (got: ${c.text.slice(0, 300)})`);
      assert.ok(c.text.includes('Last consequence: No consequence recorded'), `LA-43: an untouched nation should read No consequence recorded (got: ${c.text.slice(0, 320)})`);
      assert.equal(c.interactive, 0, 'LA-43: the empty Court Ledger still carries no interactive controls');

      // ---- Screenshot: back to the full readout, clip the dossier + ledger ---
      await selectNation(A);
      const restored = await readStrip();
      assert.equal(restored?.standing, '42', 'LA-43: the dossier should return to the seeded first nation');
      assert.equal(restored?.mood, 'admiring', 'LA-43: returning to the first nation should restore Admiring');

      const clip = await driver.cdp.evaluate(() => {
        const strip = document.querySelector('[data-testid="war-table-pair-standing"]');
        const aside = strip?.closest('aside');
        const header = aside?.querySelector('h3')?.closest('div');
        if (!strip || !aside || !header) return null;
        strip.scrollIntoView({ block: 'center', inline: 'nearest' });
        document.querySelectorAll('button').forEach((button) => {
          if (
            button.classList.contains('fixed') &&
            button.classList.contains('bottom-4') &&
            button.classList.contains('right-4')
          ) {
            button.style.visibility = 'hidden';
          }
        });
        const s = strip.getBoundingClientRect();
        const h = header.getBoundingClientRect();
        const a = aside.getBoundingClientRect();
        const top = Math.min(h.top, s.top);
        const bottom = Math.max(s.bottom, h.bottom);
        return {
          x: Math.max(0, Math.floor(a.left) - 14),
          y: Math.max(0, Math.floor(top + window.scrollY) - 14),
          width: Math.ceil(a.width) + 28,
          height: Math.ceil(bottom - top) + 28,
          viewportTop: Math.floor(top),
          viewportBottom: Math.ceil(bottom),
          innerHeight: window.innerHeight,
          innerWidth: window.innerWidth,
          scrollWidth: document.documentElement.scrollWidth,
        };
      });
      assert.ok(clip, 'LA-43: the dossier header and Court Ledger strip were not found for the screenshot');
      assert.ok(
        clip.viewportTop >= 0 && clip.viewportBottom <= clip.innerHeight,
        `LA-43: the screenshot region should fit the viewport (top=${clip.viewportTop}, bottom=${clip.viewportBottom}, innerHeight=${clip.innerHeight})`
      );
      assert.ok(
        clip.x + clip.width <= Math.max(clip.innerWidth, clip.scrollWidth) && clip.width > 200,
        `LA-43: the screenshot clip should stay inside the page (x=${clip.x}, width=${clip.width}, innerWidth=${clip.innerWidth})`
      );
      await sleep(250);
      let screenshot = null;
      try {
        screenshot = await driver.cdp.captureScreenshot(clip);
      } finally {
        await driver.cdp
          .send('Emulation.setDeviceMetricsOverride', {
            width: 1440,
            height: 900,
            deviceScaleFactor: 1,
            mobile: false,
          })
          .catch(() => {});
        await driver.cdp.evaluate(() => window.scrollTo(0, 0)).catch(() => {});
      }
      assert.ok(Buffer.isBuffer(screenshot) && screenshot.length > 10_000, 'LA-43: the screenshot capture should return a real PNG');
      assert.equal(
        screenshot.subarray(0, 8).toString('hex'),
        '89504e470d0a1a0a',
        'LA-43: the screenshot artifact should be a PNG'
      );
      const { writeFile } = await import('node:fs/promises');
      const shotPath = new URL('../../docs/screenshots/war-table-court-ledger-wave42.png', import.meta.url);
      await writeFile(shotPath, screenshot);

      await driver.clearErrorsAndAssertClean('LA-43');
    },
  });

  register({
    id: 'LA-44',
    tier: 1,
    feature: 'LA',
    track: 'living_arena',
    name: "The Keeper's Ledger: each Menagerie beast shows one primary action plus at most one Manage disclosure; collapsed cards carry at most two buttons (untamed one); Manage opens the grouped Train & Gear / War-Stock / The House's Justice drawer with the original actions (Train (50 DA), Arm: Iron Fang (60 DA), 3D Lab, five experiment strains); only one beast is open at a time and re-clicking closes all; the quick nav keeps four buttons",
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await dismissTransientModals(driver);
      // Let the boot-time autosave debounce settle before rewriting its payload.
      await sleep(900);

      // Seed only enough coin to tame a second beast through its real CTA, so the
      // active hound gains a partner and The House's Justice group.
      let seeded = 'not seeded';
      for (let attempt = 0; attempt < 25 && seeded !== 'ok'; attempt += 1) {
        seeded = await driver.cdp.evaluate(() => {
          const key = 'lex_atlantis_imperium_slots_v2';
          const raw = localStorage.getItem(key);
          if (!raw) return 'no archive';
          const archive = JSON.parse(raw);
          const campaign = archive?.autosave?.payload?.campaign;
          if (!campaign) return 'no autosave campaign';
          campaign.dinarii = Math.max(Number(campaign.dinarii) || 0, 900);
          localStorage.setItem(key, JSON.stringify(archive));
          return 'ok';
        });
        if (seeded !== 'ok') await sleep(200);
      }
      assert.equal(seeded, 'ok', `LA-44: the Menagerie autosave must be seeded (got: ${seeded})`);

      await loadAutosaveThroughSaveDialog(driver, 'LA-44 menagerie');
      await sleep(250);
      await dismissTransientModals(driver);
      await driver.clickNavTab(/^(Polity|Vetting.*)$/i);
      await driver.clickSelector('[data-testid="polity-subtab-arena"]');
      await driver.waitFor(
        () => Boolean(document.querySelector('[data-testid="arena-menagerie"]')),
        6000,
        40,
        'LA-44: the Imperial Menagerie did not render in the Arena tab'
      );

      const readMenagerie = () =>
        driver.cdp.evaluate(() => {
          const panel = document.querySelector('[data-testid="arena-menagerie"]');
          if (!panel) return null;
          const text = (el) => (el?.textContent || '').replace(/\s+/g, ' ').trim();
          const cards = Array.from(
            panel.querySelectorAll('[data-testid="menagerie-beast-card"]')
          ).map((card) => {
            const buttons = Array.from(card.querySelectorAll('button')).map((button) => ({
              text: text(button),
              testid: button.getAttribute('data-testid') || '',
              expanded: button.getAttribute('aria-expanded'),
              controls: button.getAttribute('aria-controls'),
            }));
            const manage = card.querySelector('[data-testid^="menagerie-manage-"]');
            const actions = card.querySelector('[data-testid^="menagerie-actions-"]');
            return {
              buttons,
              manageId: manage?.getAttribute('data-testid') || null,
              expanded: manage?.getAttribute('aria-expanded') ?? null,
              controls: manage?.getAttribute('aria-controls') ?? null,
              actionsTestid: actions?.getAttribute('data-testid') || null,
              actionsId: actions?.getAttribute('id') || null,
              actionsRole: actions?.getAttribute('role') || null,
              actionsLabel: actions?.getAttribute('aria-label') || null,
              drawerText: text(actions),
              groups: actions
                ? Array.from(actions.querySelectorAll('[role="group"]')).map((group) =>
                    group.getAttribute('aria-label')
                  )
                : [],
              groupHeadings: actions
                ? Array.from(actions.querySelectorAll('[role="group"] > div:first-child')).map((el) =>
                    text(el)
                  )
                : [],
              actionButtons: actions
                ? Array.from(actions.querySelectorAll('button')).map((button) => ({
                    text: text(button),
                    testid: button.getAttribute('data-testid') || '',
                    disabled: Boolean(button.disabled),
                  }))
                : [],
            };
          });
          const nav = document.querySelector('[data-testid="arena-quick-nav"]');
          return {
            cardCount: cards.length,
            cards,
            openDrawers: panel.querySelectorAll('[data-testid^="menagerie-actions-"]').length,
            quickNav: nav
              ? {
                  text: text(nav),
                  buttons: Array.from(nav.querySelectorAll('button')).map((button) => ({
                    testid: button.getAttribute('data-testid') || '',
                    text: text(button),
                    visible: button.getClientRects().length > 0,
                  })),
                }
              : null,
            zooButton: Array.from(panel.querySelectorAll('button')).some(
              (button) => text(button) === '3D Zoo'
            ),
          };
        });

      const collapsed = await readMenagerie();
      assert.ok(collapsed, 'LA-44: the Menagerie panel must be readable');
      assert.equal(collapsed.cardCount, 25, 'LA-44: the full roster of 25 beast cards renders');
      assert.equal(collapsed.zooButton, true, 'LA-44: the header 3D Zoo button is untouched');
      assert.ok(collapsed.quickNav, 'LA-44: the Arena quick nav still renders');
      assert.deepEqual(
        collapsed.quickNav.buttons.map((button) => button.testid),
        [
          'arena-quick-nav-tournament',
          'arena-quick-nav-callings',
          'arena-quick-nav-offices',
          'arena-quick-nav-menagerie',
        ],
        'LA-44: the quick nav keeps its four buttons in order'
      );
      assert.deepEqual(
        collapsed.quickNav.buttons.map((button) => button.text),
        ['Tournament', 'Callings', 'Office Practica', 'Menagerie'],
        'LA-44: the quick nav keeps its four labels'
      );
      assert.ok(
        collapsed.quickNav.buttons.every((button) => button.visible),
        'LA-44: every quick nav button stays visible'
      );
      assert.equal(collapsed.openDrawers, 0, 'LA-44: every Manage drawer starts collapsed (unmounted)');
      const houndId = 'beast_molossian_hound';
      const wolfId = 'beast_alpine_wolf';
      for (const [index, card] of collapsed.cards.entries()) {
        assert.ok(
          card.buttons.length <= 2,
          `LA-44: collapsed card ${index} shows at most two buttons (got ${card.buttons.length}: ${card.buttons.map((b) => b.text).join(' | ')})`
        );
        if (card.manageId) {
          assert.equal(card.buttons.length, 2, `LA-44: a collapsed tamed card ${index} shows exactly its primary CTA + Manage`);
          const manage = card.buttons.find((button) => button.testid === card.manageId);
          assert.ok(manage, `LA-44: the Manage toggle ${card.manageId} is a button on its card`);
          assert.equal(manage.text, 'Manage', 'LA-44: the disclosure is labelled Manage');
          assert.equal(manage.expanded, 'false', 'LA-44: a fresh Manage toggle reports aria-expanded=false');
          assert.equal(card.actionsTestid, null, 'LA-44: a collapsed card mounts no menagerie-actions drawer');
        } else {
          assert.equal(card.buttons.length, 1, `LA-44: an untamed card ${index} shows only its primary CTA`);
          assert.match(card.buttons[0].text, /^Adopt \/ Tame \(\d+ DA\)$/, 'LA-44: the untamed CTA is the original Adopt / Tame button');
        }
      }
      const tamedBefore = collapsed.cards.filter((card) => card.manageId);
      assert.deepEqual(
        tamedBefore.map((card) => card.manageId),
        [`menagerie-manage-${houndId}`],
        'LA-44: fresh boot has exactly the hound tamed and manageable'
      );
      const houndCard = collapsed.cards.find((card) => card.manageId === `menagerie-manage-${houndId}`);
      assert.equal(houndCard.expanded, 'false');
      assert.equal(houndCard.controls, `menagerie-actions-${houndId}`, 'LA-44: Manage points aria-controls at its drawer id');
      assert.equal(houndCard.buttons[0].text, 'Active 3D Combat Companion', 'LA-44: the primary CTA keeps its active label');

      // Open the hound drawer through its real Manage toggle.
      await driver.clickSelector(`[data-testid="menagerie-manage-${houndId}"]`);
      await driver.waitFor(
        (id) => Boolean(document.querySelector(`[data-testid="menagerie-actions-${id}"]`)),
        5000,
        40,
        'LA-44: clicking Manage did not open the hound action drawer',
        [houndId]
      );
      const opened = await readMenagerie();
      assert.equal(opened.openDrawers, 1, 'LA-44: exactly one drawer is open after clicking Manage');
      const openedHound = opened.cards.find((card) => card.manageId === `menagerie-manage-${houndId}`);
      assert.equal(openedHound.expanded, 'true', 'LA-44: the open Manage toggle reports aria-expanded=true');
      assert.equal(openedHound.actionsTestid, `menagerie-actions-${houndId}`, 'LA-44: the hound drawer carries its data-testid');
      assert.equal(openedHound.actionsId, `menagerie-actions-${houndId}`, 'LA-44: the hound drawer carries its id');
      assert.equal(openedHound.actionsRole, 'region', 'LA-44: the open drawer is one bordered region');
      assert.match(openedHound.actionsLabel, /actions$/, 'LA-44: the drawer is labelled for its beast');
      assert.deepEqual(openedHound.groups, ['Train & Gear', 'War-Stock'], 'LA-44: the active hound with no partner opens Train & Gear + War-Stock only (empty groups are not rendered)');
      assert.deepEqual(openedHound.groupHeadings, ['Train & Gear', 'War-Stock'], 'LA-44: each group prints its heading');
      for (const label of ['Train (50 DA)', 'Arm: Iron Fang (60 DA)', '3D Lab']) {
        assert.ok(
          openedHound.drawerText.includes(label),
          `LA-44: the open hound drawer carries "${label}" (got: ${openedHound.drawerText.slice(0, 200)})`
        );
      }
      assert.ok(openedHound.buttons.length > 2, 'LA-44: the open drawer adds its action buttons to the card');
      for (const key of ['arena-quick-nav-menagerie']) {
        assert.ok(opened.quickNav.buttons.some((button) => button.testid === key && button.visible), `LA-44: ${key} stays visible while a drawer is open`);
      }

      // Tame the Alpine Dire Wolf through its real primary CTA (120 DA).
      await driver.clickButton(/^Adopt \/ Tame \(120 DA\)$/);
      await driver.waitFor(
        () => document.querySelectorAll('[data-testid^="menagerie-manage-"]').length === 2,
        6000,
        40,
        'LA-44: taming the wolf did not add a second Manage disclosure'
      );
      await sleep(150);
      const afterTame = await readMenagerie();
      assert.equal(afterTame.openDrawers, 1, 'LA-44: the still-open hound drawer survives the tame (single state)');
      const houndAfter = afterTame.cards.find((card) => card.manageId === `menagerie-manage-${houndId}`);
      const wolfAfter = afterTame.cards.find((card) => card.manageId === `menagerie-manage-${wolfId}`);
      assert.ok(wolfAfter, 'LA-44: the newly tamed wolf gains a Manage toggle');
      assert.equal(houndAfter.expanded, 'true', 'LA-44: the already-open hound drawer stays open after taming the wolf');
      assert.ok(houndAfter.buttons.length > 2, 'LA-44: the open hound card shows its drawer actions');
      assert.ok(houndAfter.groups.includes('War-Stock'), 'LA-44: the open hound drawer keeps its War-Stock group');
      assert.equal(wolfAfter.buttons.length, 2, 'LA-44: the new active wolf is also a two-button card');
      assert.equal(wolfAfter.expanded, 'false', 'LA-44: the new wolf starts collapsed');
      assert.equal(wolfAfter.buttons[0].text, 'Active 3D Combat Companion', 'LA-44: the newly tamed wolf becomes the active companion CTA');
      assert.equal(houndAfter.buttons[0].text, 'Deploy in 3D Battle', 'LA-44: the hound primary CTA returns to Deploy in 3D Battle');

      // Single-open: opening the wolf closes the hound.
      await driver.clickSelector(`[data-testid="menagerie-manage-${wolfId}"]`);
      await driver.waitFor(
        (hound, wolf) =>
          Boolean(document.querySelector(`[data-testid="menagerie-actions-${wolf}"]`)) &&
          !document.querySelector(`[data-testid="menagerie-actions-${hound}"]`),
        5000,
        40,
        'LA-44: opening the wolf Manage should close the hound drawer',
        [houndId, wolfId]
      );
      const wolfOpen = await readMenagerie();
      assert.equal(wolfOpen.openDrawers, 1, 'LA-44: only one drawer is open at a time');
      const wolfOpenCard = wolfOpen.cards.find((card) => card.manageId === `menagerie-manage-${wolfId}`);
      assert.equal(wolfOpenCard.expanded, 'true');
      assert.ok(wolfOpenCard.drawerText.includes('Train (50 DA)'), 'LA-44: the wolf drawer carries Train (50 DA)');
      assert.ok(
        wolfOpen.cards.find((card) => card.manageId === `menagerie-manage-${houndId}`).expanded === 'false',
        'LA-44: the hound Manage toggle reports collapsed once the wolf opens'
      );

      // Opening the inactive hound reveals all three groups: partner breed/cross, Sell and Trade join Train & Gear and War-Stock.
      await driver.clickSelector(`[data-testid="menagerie-manage-${houndId}"]`);
      await driver.waitFor(
        (hound, wolf) =>
          Boolean(document.querySelector(`[data-testid="menagerie-actions-${hound}"]`)) &&
          !document.querySelector(`[data-testid="menagerie-actions-${wolf}"]`),
        5000,
        40,
        'LA-44: opening the hound Manage should close the wolf drawer',
        [houndId, wolfId]
      );
      const houndOpen = await readMenagerie();
      assert.equal(houndOpen.openDrawers, 1);
      const houndDrawer = houndOpen.cards.find((card) => card.manageId === `menagerie-manage-${houndId}`);
      assert.deepEqual(
        houndDrawer.groups,
        ['Train & Gear', 'War-Stock', "The House's Justice"],
        "LA-44: the inactive hound with a partner renders all three groups in order"
      );
      assert.deepEqual(houndDrawer.groupHeadings, ['Train & Gear', 'War-Stock', "The House's Justice"]);
      for (const label of [
        'Train (50 DA)',
        'Arm: Iron Fang (60 DA)',
        '3D Lab',
        'Breed w/ Lupa (250 DA)',
        'Cross-Breed (350 DA)',
        'Sell',
      ]) {
        assert.ok(
          houndDrawer.drawerText.includes(label),
          `LA-44: the inactive hound drawer carries "${label}" (got: ${houndDrawer.drawerText.slice(0, 260)})`
        );
      }
      assert.ok(houndDrawer.drawerText.includes('Trade to '), 'LA-44: the inactive hound keeps its Trade action');
      const experiments = houndDrawer.actionButtons.filter((button) =>
        button.testid.startsWith('beast-experiment-')
      );
      assert.equal(experiments.length, 5, 'LA-44: all five Experimental Strains stay available inside Manage -> War-Stock');
      assert.ok(
        experiments.every((button) => /^Experiment: .+ \(\d+ DA\)/.test(button.text)),
        'LA-44: each strain keeps its Experiment: <name> (<cost> DA) label'
      );

      // Re-clicking the open Manage closes every drawer.
      await driver.clickSelector(`[data-testid="menagerie-manage-${houndId}"]`);
      await driver.waitFor(
        () => document.querySelectorAll('[data-testid^="menagerie-actions-"]').length === 0,
        5000,
        40,
        'LA-44: re-clicking the open Manage should close every drawer'
      );
      const closedAgain = await readMenagerie();
      assert.equal(closedAgain.openDrawers, 0, 'LA-44: re-clicking closes all drawers');
      for (const card of closedAgain.cards) {
        assert.ok(card.buttons.length <= 2, `LA-44: collapsed card stays at most two buttons (got ${card.buttons.length})`);
        assert.equal(card.actionsTestid, null, 'LA-44: collapsed actions are unmounted again');
        if (card.manageId) assert.equal(card.buttons.length, 2);
        else assert.equal(card.buttons.length, 1);
      }
      assert.equal(
        closedAgain.cards.filter((card) => card.manageId).length,
        2,
        'LA-44: both tamed beasts keep their Manage disclosure after closing'
      );

      await driver.clearErrorsAndAssertClean('LA-44');
    },
  });

  register({
    id: 'LA-45',
    tier: 1,
    feature: 'LA',
    track: 'living_arena',
    name: "Wave 42 True Names: an autosave seeded with legacy alias key foe:the-retiarius (The Retiarius, 5W/0L) plus a non-champion Starved Cockerel loads through the Save dialog with one canonical Rivals' Dossier chip (arena-rival-foe:retiarius-trident-master: Retiarius Trident-Master, Scourge of the House, 5W/0L, best streak 5), no alias-keyed chip and no Starved Cockerel",
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await dismissTransientModals(driver);
      // Let the boot-time autosave debounce settle before rewriting its payload.
      await sleep(900);

      let seeded = 'not seeded';
      for (let attempt = 0; attempt < 25 && seeded !== 'ok'; attempt += 1) {
        seeded = await driver.cdp.evaluate(() => {
          const key = 'lex_atlantis_imperium_slots_v2';
          const raw = localStorage.getItem(key);
          if (!raw) return 'no archive';
          const archive = JSON.parse(raw);
          const campaign = archive?.autosave?.payload?.campaign;
          if (!campaign) return 'no autosave campaign';
          const cycle = Number.isFinite(campaign.cycle) ? campaign.cycle : 1;
          campaign.arenaRivals = {
            ...(campaign.arenaRivals || {}),
            'foe:the-retiarius': {
              foeKey: 'foe:the-retiarius',
              name: 'The Retiarius',
              bouts: 5,
              wins: 5,
              losses: 0,
              currentStreak: 5,
              bestStreak: 5,
              lastBoutCycle: cycle,
            },
            'foe:starved-cockerel': {
              foeKey: 'foe:starved-cockerel',
              name: 'Starved Cockerel',
              bouts: 3,
              wins: 2,
              losses: 1,
              currentStreak: 0,
              bestStreak: 2,
              lastBoutCycle: cycle,
            },
          };
          localStorage.setItem(key, JSON.stringify(archive));
          return 'ok';
        });
        if (seeded !== 'ok') await sleep(200);
      }
      assert.equal(seeded, 'ok', `LA-45: the rival records must be seeded into the autosave (got: ${seeded})`);

      await loadAutosaveThroughSaveDialog(driver, 'LA-45 true names');
      await sleep(250);
      await dismissTransientModals(driver);

      await driver.clickNavTab(/^(Polity|Vetting.*)$/i);
      await driver.clickSelector('[data-testid="polity-subtab-arena"]');
      await driver.waitFor(
        () => Boolean(document.querySelector('[data-testid="arena-rivals"]')),
        6000,
        40,
        "LA-45: the Rivals' Dossier panel did not render"
      );
      const dossier = await driver.cdp.evaluate(() => {
        const panel = document.querySelector('[data-testid="arena-rivals"]');
        const text = (el) => (el?.textContent || '').replace(/\s+/g, ' ').trim();
        return {
          text: text(panel),
          chips: Array.from(panel?.querySelectorAll('[data-testid^="arena-rival-foe:"]') ?? []).map(
            (chip) => ({
              id: chip.getAttribute('data-testid'),
              text: text(chip),
              title: chip.getAttribute('title') || '',
            })
          ),
        };
      });
      const canonicalId = 'arena-rival-foe:retiarius-trident-master';
      const canonical = dossier.chips.find((chip) => chip.id === canonicalId);
      assert.ok(
        canonical,
        `LA-45: the canonical chip ${canonicalId} must exist (got: ${dossier.chips.map((chip) => chip.id).join(', ') || 'none'})`
      );
      assert.ok(
        canonical.text.includes('Retiarius Trident-Master'),
        `LA-45: the canonical name must replace The Retiarius (got: ${canonical.text})`
      );
      assert.ok(
        /Scourge of the House/i.test(canonical.text),
        `LA-45: five wins vs the house must show the Scourge of the House byname (got: ${canonical.text})`
      );
      assert.ok(
        canonical.text.includes('5W/0L'),
        `LA-45: the canonical chip must show 5W/0L against the house (got: ${canonical.text})`
      );
      assert.ok(
        canonical.text.includes('best streak 5'),
        `LA-45: the canonical chip must keep the 5-bout streak (got: ${canonical.text})`
      );
      assert.equal(
        dossier.chips.some((chip) => chip.id === 'arena-rival-foe:the-retiarius'),
        false,
        'LA-45: the legacy alias key must never mint its own chip'
      );
      assert.equal(
        dossier.chips.some((chip) => chip.id === 'arena-rival-foe:starved-cockerel'),
        false,
        'LA-45: the stock non-champion must not reach the Dossier'
      );
      assert.ok(
        !/Starved Cockerel/i.test(dossier.text),
        `LA-45: the Dossier must not mention Starved Cockerel (got: ${dossier.text.slice(0, 220)})`
      );
      assert.equal(
        dossier.chips.length,
        1,
        `LA-45: only the one canonical champion is on the Dossier board (got: ${dossier.chips.map((chip) => chip.id).join(', ')})`
      );

      await driver.clearErrorsAndAssertClean('LA-45');
    },
  });

  register({
    id: 'LA-46',
    tier: 1,
    feature: 'LA',
    track: 'living_arena',
    name: 'Autofocus: every real-time arena show scrolls its 3D stage into view on open (focus mode stays off, briefings remain mounted above)',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await dismissTransientModals(driver);
      await driver.clickNavTab(/^(Polity|Vetting.*)$/i);
      await driver.clickSelector('[data-testid="polity-subtab-arena"]');
      await driver.waitFor(
        () => Boolean(document.querySelector('[data-testid="arena-gladiator-games-btn"]')),
        6000,
        40,
        'LA-46: the arena gladiator games button did not render'
      );
      await driver.clickSelector('[data-testid="arena-gladiator-games-btn"]');
      await driver.waitFor(
        () => Boolean(document.querySelector('[data-testid="arena-fighter-rail"]')),
        9000,
        40,
        'LA-46: the real-time show did not mount'
      );
      await driver.waitFor(
        () => {
          const root = document.querySelector('[data-testid="combat-arena-3d"]');
          const stage = document.querySelector('[data-testid="arena-stage"]');
          if (!root || !stage) return false;
          const rect = stage.getBoundingClientRect();
          return root.scrollTop > 0 && rect.bottom > 0 && rect.top < window.innerHeight;
        },
        6000,
        50,
        'LA-46: the 3D stage should be scrolled into view when the show opens'
      );
      const surface = await driver.cdp.evaluate(() => {
        const root = document.querySelector('[data-testid="combat-arena-3d"]');
        const stage = document.querySelector('[data-testid="arena-stage"]');
        const rect = stage.getBoundingClientRect();
        return {
          scrollTop: root.scrollTop,
          stageTop: Math.round(rect.top),
          stageBottom: Math.round(rect.bottom),
          viewportHeight: window.innerHeight,
          focusClass: root.classList.contains('arena-focus-mode'),
          fightPlan: Boolean(document.querySelector('[data-testid="arena-fight-plan"]')),
        };
      });
      assert.ok(surface.scrollTop > 0, `LA-46: the show root should have scrolled to the stage (scrollTop=${surface.scrollTop})`);
      assert.ok(
        surface.stageBottom > 0 && surface.stageTop < surface.viewportHeight,
        `LA-46: the 3D stage must be inside the viewport (top=${surface.stageTop}, bottom=${surface.stageBottom}, vh=${surface.viewportHeight})`
      );
      assert.equal(surface.focusClass, false, 'LA-46: autofocus must not switch on Focus-on-the-Sand mode');
      assert.equal(surface.fightPlan, true, 'LA-46: the briefing panels remain mounted above the stage');
      await driver.clearErrorsAndAssertClean('LA-46');
    },
  });
}
