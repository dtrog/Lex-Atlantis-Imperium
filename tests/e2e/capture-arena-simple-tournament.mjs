#!/usr/bin/env node
/**
 * Wave 18/19 doc screenshot: docs/screenshots/arena-simple-tournament.png
 *
 * Boots a fresh autostart campaign through the same AppDriver as the e2e
 * suites, opens Polity -> Arena, proclaims the Ludus Magni if the save has no
 * season, verifies the simplified default compact board (details hidden, next
 * action visible, toggle collapsed), plus the Wave 18 full-width season mount
 * above the games row and the default-closed Gallery of the sands <details>,
 * gates the Wave 19 Arena quick nav (four jump buttons over the four Arena
 * anchors), and writes a 1440x900 screenshot with the quick nav above the
 * default tournament view.
 *
 * Usage:
 *   SWIFTSHADER=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/capture-arena-simple-tournament.mjs
 */
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, sleep } from './app-driver.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT_DIR = path.join(REPO_ROOT, 'docs', 'screenshots');
const OUT_FILE = path.join(OUT_DIR, 'arena-simple-tournament.png');

async function dismissTransientModals(driver) {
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

const driver = await AppDriver.start({ swiftshader: process.env.SWIFTSHADER === '1' });
try {
  await driver.resetAndBoot('?autostart=1');
  await dismissTransientModals(driver);

  // Polity -> Arena.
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
    () => Boolean(document.querySelector('[data-testid="arena-season-board"]')),
    6000,
    40,
    'Ludus Magni board did not mount in the Arena tab'
  );

  // Proclaim the season when the fresh autostart save has none yet.
  const phase = await driver.cdp.evaluate(() =>
    document.querySelector('[data-testid="arena-season-board"]')?.getAttribute('data-phase')
  );
  if (phase === 'none') {
    await driver.cdp.evaluate(() => document.querySelector('[data-testid="arena-open-season"]')?.click());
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

  // Gate the screenshot on the simplified compact default.
  const compact = await driver.cdp.evaluate(() => {
    const details = document.querySelector('[data-testid="arena-season-details"]');
    const toggle = document.querySelector('[data-testid="arena-season-details-toggle"]');
    const quick = document.querySelector('[data-testid="arena-quick-stage"]');
    const r = quick?.getBoundingClientRect();
    return {
      phase: document.querySelector('[data-testid="arena-season-board"]')?.getAttribute('data-phase'),
      detailsHidden: Boolean(details?.hidden),
      detailsHeight: details?.getBoundingClientRect().height ?? -1,
      toggleExpanded: toggle?.getAttribute('aria-expanded'),
      toggleText: (toggle?.textContent || '').trim(),
      quickText: (quick?.textContent || '').trim(),
      quickVisible: Boolean(r && r.width > 0 && r.height > 0),
      quickDisabled: Boolean(quick?.disabled),
    };
  });
  if (compact.phase !== 'programme') throw new Error(`season is not in programme: ${JSON.stringify(compact)}`);
  if (!compact.detailsHidden || compact.detailsHeight !== 0) {
    throw new Error(`the board is not compact by default: ${JSON.stringify(compact)}`);
  }
  if (compact.toggleExpanded !== 'false' || compact.toggleText !== 'Show tournament details') {
    throw new Error(`the details toggle is not collapsed by default: ${JSON.stringify(compact)}`);
  }
  if (!compact.quickVisible || compact.quickDisabled) {
    throw new Error(`the compact board has no ready quick-stage action: ${JSON.stringify(compact)}`);
  }

  // Wave 18 layout gate: full-width season mount before the games row and the
  // gallery collapsed by default.
  const wave18 = await driver.cdp.evaluate(() => {
    const mount = document.querySelector('[data-testid="arena-season-mount"]');
    const board = document.querySelector('[data-testid="arena-season-board"]');
    const grid = mount?.parentElement;
    const gallery = document.querySelector('[data-testid="arena-gallery-details"]');
    const games = gallery?.closest('section');
    const width = (el) => el?.getBoundingClientRect().width ?? -1;
    const galleryBody = gallery?.querySelector(':scope > div');
    return {
      mountExists: Boolean(mount),
      mountClass: mount?.className ?? '',
      mountWidth: width(mount),
      gridWidth: width(grid),
      gamesWidth: width(games),
      boardInside: Boolean(board && mount?.contains(board)),
      boardBeforeGames: Boolean(
        board && games && board.compareDocumentPosition(games) & Node.DOCUMENT_POSITION_FOLLOWING
      ),
      galleryTag: gallery?.tagName ?? null,
      galleryOpen: gallery?.open ?? null,
      gallerySummary: (gallery?.querySelector('summary')?.textContent || '').trim(),
      galleryBodyVisible: Boolean(galleryBody && galleryBody.checkVisibility()),
    };
  });
  if (
    !wave18.mountExists ||
    !/(^|\s)lg:col-span-12(\s|$)/.test(wave18.mountClass) ||
    !wave18.boardInside ||
    !wave18.boardBeforeGames ||
    wave18.mountWidth < wave18.gridWidth - 2 ||
    wave18.mountWidth <= wave18.gamesWidth * 1.5
  ) {
    throw new Error(`the season board is not the full-width Wave 18 mount: ${JSON.stringify(wave18)}`);
  }
  if (
    wave18.galleryTag !== 'DETAILS' ||
    wave18.galleryOpen !== false ||
    wave18.gallerySummary !== 'Gallery of the sands' ||
    wave18.galleryBodyVisible
  ) {
    throw new Error(`the arena gallery is not the default-closed Wave 18 details: ${JSON.stringify(wave18)}`);
  }

  // Wave 19: the Arena quick nav sits at the top of the tab, above the season
  // board, and links the four Arena anchors.
  const wave19 = await driver.cdp.evaluate(() => {
    const bar = document.querySelector('[data-testid="arena-quick-nav"]');
    if (!bar) return null;
    const rect = bar.getBoundingClientRect();
    return {
      text: (bar.textContent || '').replace(/\s+/g, ' ').trim(),
      visible: Boolean(rect.width > 0 && rect.height > 0),
      buttons: Array.from(bar.querySelectorAll('button[data-testid]')).map((button) => ({
        id: button.getAttribute('data-testid'),
        text: (button.textContent || '').trim(),
        visible: Boolean(button.getClientRects().length),
      })),
      anchors: ['arena-season-board', 'arena-callings', 'office-practices', 'arena-menagerie'].map(
        (id) => Boolean(document.querySelector(`[data-testid="${id}"]`))
      ),
    };
  });
  if (!wave19 || !wave19.visible) {
    throw new Error(`the Wave 19 Arena quick nav did not mount: ${JSON.stringify(wave19)}`);
  }
  if (
    wave19.buttons.map((button) => button.id).join(',') !==
      'arena-quick-nav-tournament,arena-quick-nav-callings,arena-quick-nav-offices,arena-quick-nav-menagerie' ||
    wave19.buttons.some((button) => !button.visible) ||
    wave19.anchors.some((exists) => !exists)
  ) {
    throw new Error(`the Wave 19 Arena quick nav is incomplete: ${JSON.stringify(wave19)}`);
  }

  // 1440x900 viewport scrolled so the Wave 19 quick nav and the compact
  // season board both sit below the sticky Arena sub-tabs.
  await driver.cdp.send('Emulation.setDeviceMetricsOverride', {
    width: 1440,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await sleep(300);
  await driver.cdp.evaluate(() => {
    const quick = document.querySelector('[data-testid="arena-quick-nav"]');
    const rect = quick.getBoundingClientRect();
    window.scrollTo(0, Math.max(0, rect.top + window.scrollY - 150));
    // Screenshot cleanup: the season-open toast floats over the sticky Arena
    // sub-tabs at this scroll offset, so dismiss it for this one capture.
    document.querySelector('[role="status"] button[aria-label="Dismiss notification"]')?.click();
    // Screenshot cleanup: the fixed Companion chat bubble overlaps the
    // board area's bottom-right corner, so hide it for this one capture only.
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
  await sleep(300);
  const layout = await driver.cdp.evaluate(() => {
    const board = document.querySelector('[data-testid="arena-season-board"]');
    const rect = board.getBoundingClientRect();
    const quick = document.querySelector('[data-testid="arena-quick-nav"]');
    const quickRect = quick.getBoundingClientRect();
    return {
      quickTop: Math.round(quickRect.top),
      quickBottom: Math.round(quickRect.bottom),
      boardTop: Math.round(rect.top),
      boardBottom: Math.round(rect.bottom),
      boardWidth: Math.round(rect.width),
      innerHeight: window.innerHeight,
      scrollY: Math.round(window.scrollY),
    };
  });
  if (layout.boardTop < 0 || layout.boardBottom > layout.innerHeight) {
    throw new Error(`compact board is not fully in the viewport: ${JSON.stringify(layout)}`);
  }
  if (layout.quickTop < 0 || layout.quickBottom > layout.innerHeight) {
    throw new Error(`the Wave 19 quick nav is not inside the tournament capture: ${JSON.stringify(layout)}`);
  }
  await sleep(150);
  const png = await driver.cdp.captureScreenshot();
  await mkdir(OUT_DIR, { recursive: true });
  await writeFile(OUT_FILE, png);
  console.log(
    `[capture] saved ${path.relative(REPO_ROOT, OUT_FILE)} (${png.length} bytes, 1440x900, quickTop=${layout.quickTop}, boardTop=${layout.boardTop}, boardBottom=${layout.boardBottom}, quick="${compact.quickText}")`
  );
  await driver.clearErrorsAndAssertClean('capture-arena-simple-tournament');
} finally {
  await driver.close();
}
