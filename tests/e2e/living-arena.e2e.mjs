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
import { COMBAT_CANVAS_SELECTOR } from './app-driver.mjs';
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
          ].map((id) => ({ id, present: present(id) })),
          demandText: text(document.querySelector('[data-testid="crowd-demand"]')),
        };
      });

      for (const surface of show.surfaces) {
        assert.equal(surface.present, true, `missing arena surface: ${surface.id}`);
      }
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
}
