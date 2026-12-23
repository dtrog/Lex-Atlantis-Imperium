#!/usr/bin/env node
/**
 * Wave 22 doc screenshot: docs/screenshots/world3d-offices-wave22.png
 *
 * Boots a fresh autostart campaign through the same AppDriver as the e2e
 * suites, seeds the hegemon autosave with the Eugenicist office held plus one
 * eligible slave, loads it through the real Save & Load dialog, opens the 3D
 * Imperium, clicks the Doctrinal Offices landmark and the Eugenicist office
 * chip, asserts the office dossier and the non-blank WebGL offices canvas, and
 * asserts the dossier's loaded Wave 18 Eugenicist art plus the Wave 22 circular
 * 80x80 wordless office crest, and writes a 1440-wide PNG of the Doctrinal
 * Offices strip + 3D pavilion view + selected office dossier.
 *
 * Usage:
 *   SWIFTSHADER=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/capture-wave22-world3d-offices.mjs
 */
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, sleep } from './app-driver.mjs';
import { openWorldTravel } from './world-travel.mjs';
import { analyzePng } from './png-diff.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT_DIR = path.join(REPO_ROOT, 'docs', 'screenshots');
const OUT_FILE = path.join(OUT_DIR, 'world3d-offices-wave22.png');
const SAVE_STORAGE_KEY = 'lex_atlantis_imperium_slots_v2';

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

  // Let the boot-time autosave debounce settle before rewriting its payload.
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
    if (payload.combat) return { ok: false, reason: 'expected a non-combat autosave before seeding' };
    camp.slaves = [
      ...(camp.slaves || []),
      {
        id: 'e2e_world3d_office_slave',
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
    camp.currentOfficeId = 'eugenicist';
    camp.unlockedOfficeIds = [...new Set([...(camp.unlockedOfficeIds || []), 'eugenicist'])];
    localStorage.setItem(key, JSON.stringify(archive));
    return { ok: true, cycle: camp.cycle, office: camp.currentOfficeId };
  }, SAVE_STORAGE_KEY);
  if (!seeded.ok) throw new Error(`could not seed the office screenshot save: ${seeded.reason}`);

  // Real Save & Load -> Load Autosave flow.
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
      Array.from(document.querySelectorAll('[aria-labelledby="save-load-modal-title"] button')).some(
        (b) => /^Load Autosave$/i.test((b.textContent || '').trim())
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

  // Nav "3D Imperium" -> world canvas.
  await driver.navigateToWorld3D();
  await driver.waitFor(
    () => Boolean(document.querySelector('[data-testid="world3d-offices"]')),
    6000,
    40,
    'the Doctrinal Offices strip did not mount in the 3D World'
  );

  // Doctrinal Offices landmark -> held Eugenicist dossier; then the chip so the
  // selected chip and the office camera are unambiguous.
  await openWorldTravel(driver);
  const clickedLandmark = await driver.cdp.evaluate(() => {
    const btn = Array.from(document.querySelectorAll('button')).find(
      (b) => (b.textContent || '').replace(/\s+/g, ' ').trim() === 'Doctrinal Offices'
    );
    if (!btn) return false;
    btn.click();
    return true;
  });
  if (!clickedLandmark) throw new Error('the Doctrinal Offices landmark button was not found');
  await driver.waitFor(
    () => (document.querySelector('aside h3')?.textContent || '').trim() === 'Office of the Eugenicist',
    4000,
    40,
    'the Doctrinal Offices landmark did not select the held Eugenicist dossier'
  );
  const clickedChip = await driver.cdp.evaluate(() => {
    const chip = document.querySelector('[data-testid="world3d-office-chip-eugenicist"]');
    if (!chip) return false;
    chip.click();
    return true;
  });
  if (!clickedChip) throw new Error('the Eugenicist office chip was not found');
  await sleep(700);
  await openWorldTravel(driver);

  const packed = await driver.cdp.evaluate(() => {
    const strip = document.querySelector('[data-testid="world3d-offices"]');
    const chips = Array.from(strip?.querySelectorAll('[data-testid^="world3d-office-chip-"]') || []);
    const aside = document.querySelector('aside');
    const image = aside?.querySelector('img');
    return {
      chips: chips.map((c) => (c.textContent || '').replace(/\s+/g, ' ').trim()),
      dossierTitle: (aside?.querySelector('h3')?.textContent || '').trim(),
      dossierSubtitle: (aside?.querySelector('h3')?.nextElementSibling?.textContent || '').trim(),
      dossierImage: image
        ? {
            src: image.getAttribute('src') || '',
            complete: Boolean(image.complete),
            naturalWidth: image.naturalWidth,
          }
        : null,
      cardCount: document.querySelectorAll('[data-testid="office-practices"]').length,
    };
  });
  if (packed.chips.length !== 5) throw new Error(`expected five office chips, got ${packed.chips.length}`);
  if (packed.dossierTitle !== 'Office of the Eugenicist') {
    throw new Error(`unexpected dossier for the screenshot: ${packed.dossierTitle}`);
  }
  if (
    !packed.dossierImage ||
    !/office_eugenicist_magister_generis\.jpg$/.test(packed.dossierImage.src) ||
    !packed.dossierImage.complete ||
    packed.dossierImage.naturalWidth <= 0
  ) {
    throw new Error(`the 3D office dossier did not load the Wave 18 Eugenicist art: ${JSON.stringify(packed.dossierImage)}`);
  }

  // Wave 22: the selected office dossier must overlay its loaded circular crest.
  await driver.waitFor(
    () => {
      const img = document.querySelector('aside [data-testid="world3d-office-dossier-crest"]');
      return Boolean(
        img &&
          img.complete &&
          img.naturalWidth === 512 &&
          img.naturalHeight === 512 &&
          /\/src\/assets\/images\/crests\/office_crest_eugenicist\.jpg$/.test(
            img.getAttribute('src') || ''
          )
      );
    },
    4000,
    40,
    'the Wave 22 Eugenicist dossier crest did not load'
  );
  const dossierCrest = await driver.cdp.evaluate(() => {
    const img = document.querySelector('aside [data-testid="world3d-office-dossier-crest"]');
    if (!img) return null;
    const rect = img.getBoundingClientRect();
    const s = getComputedStyle(img);
    return {
      src: img.getAttribute('src') || '',
      complete: img.complete,
      naturalWidth: img.naturalWidth,
      naturalHeight: img.naturalHeight,
      visible: rect.width > 0 && rect.height > 0,
      width: Math.round(rect.width),
      height: Math.round(rect.height),
      borderRadius: s.borderRadius,
      roundedFull: img.classList.contains('rounded-full'),
      count: document.querySelectorAll('aside [data-testid="world3d-office-dossier-crest"]').length,
    };
  });
  if (
    !dossierCrest ||
    dossierCrest.count !== 1 ||
    !dossierCrest.visible ||
    !dossierCrest.roundedFull ||
    dossierCrest.width !== 80 ||
    dossierCrest.height !== 80
  ) {
    throw new Error(`unexpected Wave 22 dossier crest state: ${JSON.stringify(dossierCrest)}`);
  }

  // WebGL proof: the Doctrinal Offices camera renders a non-blank frame.
  let canvasPng = null;
  let canvasStats = null;
  for (let attempt = 0; attempt < 6; attempt += 1) {
    canvasPng = await driver.captureCanvasPng('main canvas');
    canvasStats = analyzePng(canvasPng);
    if (!canvasStats.isBlank) break;
    await sleep(300);
  }
  if (canvasStats.isBlank) {
    throw new Error(
      `the 3D World offices canvas is blank (colors=${canvasStats.uniqueSampleColors}, nonBg=${canvasStats.nonBackgroundRatio})`
    );
  }

  // Tall viewport so the top panel (chips) + 3D canvas + office dossier all fit.
  await driver.cdp.send('Emulation.setDeviceMetricsOverride', {
    width: 1440,
    height: 1250,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await sleep(600);
  await driver.cdp.evaluate(() => {
    window.scrollTo(0, 0);
    // Screenshot cleanup: hide the fixed Companion chat bubble for this capture.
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
  await sleep(500);
  const layout = await driver.cdp.evaluate(() => {
    const strip = document.querySelector('[data-testid="world3d-offices"]');
    const canvas = document.querySelector('main canvas');
    const aside = document.querySelector('aside');
    const rect = (el) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { top: Math.round(r.top), bottom: Math.round(r.bottom), left: Math.round(r.left), right: Math.round(r.right) };
    };
    return {
      strip: rect(strip),
      canvas: rect(canvas),
      dossier: rect(aside),
      innerHeight: window.innerHeight,
      drawn: canvas ? { width: canvas.width, height: canvas.height } : null,
    };
  });
  const png = await driver.cdp.captureScreenshot();
  const stats = analyzePng(png);
  if (stats.isBlank) throw new Error('the world3d-offices screenshot is blank');
  await mkdir(OUT_DIR, { recursive: true });
  await writeFile(OUT_FILE, png);
  console.log(
    `[capture] saved ${path.relative(REPO_ROOT, OUT_FILE)} (${png.length} bytes, ${stats.width}x${stats.height}, chips=${packed.chips.length}, dossier="${packed.dossierTitle}", dossierCrest=${JSON.stringify(dossierCrest)}, canvas=${JSON.stringify(layout.canvas)}, drawn=${JSON.stringify(layout.drawn)}, canvasColors=${canvasStats.uniqueSampleColors}, canvasNonBg=${canvasStats.nonBackgroundRatio.toFixed(3)})`
  );
  await driver.clearErrorsAndAssertClean('capture-wave22-world3d-offices');
} finally {
  await driver.close();
}
