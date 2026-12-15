#!/usr/bin/env node
/**
 * Wave 24 doc screenshots:
 *   docs/screenshots/office-aether-pips-wave24.png — the held Libitinarius card
 *     with the office-aether-pips strip: 15 pips (14 filled) and the exact
 *     "281/300 aether · 19 free · Study up to +20" readout.
 *   docs/screenshots/inmate-care-wave24.png — Polity → Citizens → Insane Asylum
 *     after one care visit: the Rehabilitate button disabled with the exact
 *     "Already received care this cycle." reason title.
 *
 * Boots the real app through AppDriver, seeds the autosave, loads it through
 * the real Save & Load dialog, asserts the Wave 24 surfaces, then writes PNGs.
 *
 * Usage:
 *   SWIFTSHADER=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/capture-wave24-office-aether.mjs
 */
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, sleep } from './app-driver.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT_DIR = path.join(REPO_ROOT, 'docs', 'screenshots');
const OUT_AETHER = path.join(OUT_DIR, 'office-aether-pips-wave24.png');
const OUT_CARE = path.join(OUT_DIR, 'inmate-care-wave24.png');
const SAVE_STORAGE_KEY = 'lex_atlantis_imperium_slots_v2';
const INMATE_ID = 'e2e_wave24_inmate';
const REHAB_SELECTOR = `[data-testid="inmate-rehabilitate-${INMATE_ID}"]`;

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

/** Screenshot cleanup: hide the fixed Companion chat bubble for captures. */
const hideCompanionBubble = () => {
  document.querySelectorAll('button').forEach((button) => {
    if (
      button.classList.contains('fixed') &&
      button.classList.contains('bottom-4') &&
      button.classList.contains('right-4')
    ) {
      button.style.visibility = 'hidden';
    }
  });
};

const driver = await AppDriver.start({ swiftshader: process.env.SWIFTSHADER === '1' });
try {
  await driver.resetAndBoot('?autostart=1');
  await dismissTransientModals(driver);

  // Polity → Arena: the Doctrinal Office Practica lives in the Arena subtab.
  await driver.clickNavTab(/^Polity$/i);
  await driver.waitFor(
    () => Boolean(document.querySelector('[data-testid="polity-subtab-arena"]')),
    5000,
    40,
    'Arena sub-tab did not render'
  );
  await driver.clickSelector('[data-testid="polity-subtab-arena"]');
  await driver.waitFor(
    () => Boolean(document.querySelector('[data-testid="office-practices"]')),
    6000,
    40,
    'the Doctrinal Office Practica panel did not mount in the Arena tab'
  );

  // Wave 24 fixture: Libitinarius held (opens by default), 281 aether of a
  // 300 capacity, one feral inmate for the care screenshot.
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
      camp.currentOfficeId = 'libitinarius';
      camp.unlockedOfficeIds = Array.from(
        new Set([...(camp.unlockedOfficeIds || []), 'libitinarius'])
      );
      localStorage.setItem(key, JSON.stringify(archive));
      return {
        ok: true,
        cycle: camp.cycle,
        ethicalScore: camp.ethicalScore,
        energyStockpile: camp.energyStockpile,
        office: camp.currentOfficeId,
      };
    },
    SAVE_STORAGE_KEY,
    INMATE_ID
  );
  if (!seeded.ok) throw new Error(`could not seed the Wave 24 screenshot fixture: ${seeded.reason}`);
  if (seeded.energyStockpile !== 281) throw new Error(`expected 281 aether, got ${seeded.energyStockpile}`);
  if (seeded.office !== 'libitinarius') throw new Error(`unexpected seeded office ${seeded.office}`);
  if (seeded.ethicalScore !== 20) throw new Error(`expected ethics 20, got ${seeded.ethicalScore}`);

  // Real Save & Load flow.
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
  await driver.waitFor(
    () => Boolean(document.querySelector('[data-testid="office-practices"]')),
    6000,
    40,
    'loading the seeded autosave did not render the office panel'
  );
  await driver.waitFor(
    () => {
      const strip = document.querySelector('[data-testid="office-aether-pips"]');
      return Boolean(strip && strip.getClientRects().length && strip.querySelectorAll('[data-filled]').length === 15);
    },
    6000,
    50,
    'the Libitinarius aether pips did not render after the load'
  );
  // Lazy images: scroll the panel into view so its art actually requests.
  await driver.cdp.evaluate(() => {
    document.querySelector('[data-testid="office-practices"]')?.scrollIntoView({ block: 'start' });
  });
  await driver.waitFor(
    () => {
      const panel = document.querySelector('[data-testid="office-practices"]');
      if (!panel) return false;
      const images = Array.from(panel.querySelectorAll('img'));
      return images.length >= 12 && images.every((img) => img.complete && img.naturalWidth > 0);
    },
    8000,
    60,
    'the office art and crests did not load for the capture'
  );

  // --- Screenshot 1: the held Libitinarius card with aether pips ------------
  const panelBottom = await driver.cdp.evaluate(() => {
    const panel = document.querySelector('[data-testid="office-practices"]');
    return Math.ceil(panel.getBoundingClientRect().bottom + window.scrollY) + 24;
  });
  await driver.cdp.send('Emulation.setDeviceMetricsOverride', {
    width: 1440,
    height: Math.max(1000, panelBottom),
    deviceScaleFactor: 1,
    mobile: false,
  });
  await sleep(450);
  await driver.cdp.evaluate(() => {
    window.scrollTo(0, 0);
  });
  await driver.cdp.evaluate(hideCompanionBubble);
  await sleep(200);
  const aetherClip = await driver.cdp.evaluate(() => {
    const panel = document.querySelector('[data-testid="office-practices"]');
    const rect = panel.getBoundingClientRect();
    const strip = panel.querySelector('[data-testid="office-aether-pips"]');
    const card = strip?.closest('article[data-office-practice]');
    const pips = Array.from(strip?.querySelectorAll('[data-filled]') || []);
    const textOf = (el) => (el?.textContent || '').replace(/\s+/g, ' ').trim();
    const stripRect = strip?.getBoundingClientRect();
    return {
      x: 0,
      y: Math.max(0, Math.floor(rect.top + window.scrollY) - 8),
      width: 1440,
      height: Math.ceil(rect.height) + 16,
      panelTop: Math.round(rect.top),
      panelBottom: Math.ceil(rect.bottom),
      innerHeight: window.innerHeight,
      cardOffice: card?.getAttribute('data-office-practice') ?? null,
      officeHeld: card?.getAttribute('data-practice-office-held') ?? null,
      stripVisible: Boolean(strip && strip.getClientRects().length),
      stripText: textOf(strip),
      total: pips.length,
      filled: pips.filter((pip) => pip.getAttribute('data-filled') === 'true').length,
      stripInViewport: Boolean(
        stripRect && stripRect.width > 0 && stripRect.top >= 0 && stripRect.bottom <= window.innerHeight
      ),
      cardCount: panel.querySelectorAll('article[data-office-practice]').length,
    };
  });
  if (aetherClip.cardOffice !== 'libitinarius' || aetherClip.officeHeld !== 'true') {
    throw new Error(`expected the held Libitinarius card, got ${aetherClip.cardOffice}/${aetherClip.officeHeld}`);
  }
  if (!aetherClip.stripVisible || !aetherClip.stripInViewport) {
    throw new Error(`the aether strip is not visible for the capture: ${JSON.stringify(aetherClip)}`);
  }
  if (aetherClip.total !== 15 || aetherClip.filled !== 14) {
    throw new Error(`expected 15 pips / 14 filled, got ${aetherClip.total}/${aetherClip.filled}`);
  }
  if (aetherClip.stripText !== '281/300 aether · 19 free · Study up to +20') {
    throw new Error(`unexpected aether strip text: "${aetherClip.stripText}"`);
  }
  if (aetherClip.panelBottom > aetherClip.innerHeight) {
    throw new Error(`panel bottom ${aetherClip.panelBottom} exceeds the ${aetherClip.innerHeight}px viewport after resize`);
  }
  if (aetherClip.cardCount !== 5) throw new Error(`expected five office cards, got ${aetherClip.cardCount}`);
  const aetherPng = await driver.cdp.captureScreenshot(aetherClip);
  await mkdir(OUT_DIR, { recursive: true });
  await writeFile(OUT_AETHER, aetherPng);
  console.log(
    `[capture] saved ${path.relative(REPO_ROOT, OUT_AETHER)} (${aetherPng.length} bytes, ${aetherClip.width}x${aetherClip.height}, pips=${aetherClip.filled}/${aetherClip.total}, strip="${aetherClip.stripText}")`
  );

  // --- Screenshot 2: the care-locked inmate card in Polity → Citizens -------
  await driver.cdp.send('Emulation.setDeviceMetricsOverride', {
    width: 1440,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await sleep(250);
  await driver.clickSelector('[data-testid="polity-subtab-citizens"]');
  await driver.waitFor(
    (sel) => Boolean(document.querySelector(sel)),
    6000,
    40,
    'the Rehabilitate button did not mount under Polity → Citizens',
    [REHAB_SELECTOR]
  );
  await driver.cdp.evaluate(
    (sel) => document.querySelector(sel)?.scrollIntoView({ block: 'center' }),
    REHAB_SELECTOR
  );
  await sleep(150);
  const beforeCare = await driver.cdp.evaluate((sel) => {
    const btn = document.querySelector(sel);
    return btn ? { disabled: Boolean(btn.disabled), title: btn.getAttribute('title') } : null;
  }, REHAB_SELECTOR);
  if (!beforeCare || beforeCare.disabled) throw new Error('the Rehabilitate button should start enabled for the capture');
  await driver.clickSelector(REHAB_SELECTOR);
  const afterCare = await driver.waitFor(
    (sel) => {
      const btn = document.querySelector(sel);
      return btn && btn.disabled
        ? { disabled: true, title: btn.getAttribute('title'), className: btn.className }
        : null;
    },
    5000,
    50,
    'the Rehabilitate button did not lock after care for the capture',
    [REHAB_SELECTOR]
  );
  if (afterCare.title !== 'Already received care this cycle.') {
    throw new Error(`unexpected care-lock title: "${afterCare.title}"`);
  }
  const savedAfterCare = await driver.waitFor(
    (key, inmateId, cycle) => {
      const raw = localStorage.getItem(key);
      if (!raw) return null;
      let camp;
      try {
        camp = JSON.parse(raw)?.autosave?.payload?.campaign;
      } catch {
        return null;
      }
      const inmate = camp?.asylumInmates?.find((i) => i.id === inmateId);
      if (!inmate || inmate.lastCareCycle !== cycle) return null;
      return {
        ethicalScore: camp.ethicalScore,
        psyche: inmate.psyche,
        criminalRecord: inmate.criminalRecord,
        psychState: inmate.psychState,
        lastCareCycle: inmate.lastCareCycle,
      };
    },
    6000,
    60,
    'the care visit was not autosaved for the capture',
    [SAVE_STORAGE_KEY, INMATE_ID, seeded.cycle]
  );
  if (savedAfterCare.ethicalScore !== seeded.ethicalScore + 2) {
    throw new Error(`care ethics should be ${seeded.ethicalScore + 2}, got ${savedAfterCare.ethicalScore}`);
  }
  if (savedAfterCare.psyche !== 72 || savedAfterCare.criminalRecord !== 15 || savedAfterCare.psychState !== 'steady') {
    throw new Error(`unexpected post-care inmate: ${JSON.stringify(savedAfterCare)}`);
  }

  // Let the inmate portraits settle, then take a tall viewport shot of the
  // Insane Asylum section so the sticky Polity sub-nav cannot cover it.
  await sleep(500);
  const sectionBottom = await driver.cdp.evaluate((sel) => {
    const section = document.querySelector(sel)?.closest('section');
    if (!section) return null;
    const rect = section.getBoundingClientRect();
    return Math.ceil(rect.bottom + window.scrollY) + 32;
  }, REHAB_SELECTOR);
  if (!sectionBottom) throw new Error('the Insane Asylum section was not found for the capture');
  await driver.cdp.send('Emulation.setDeviceMetricsOverride', {
    width: 1440,
    height: Math.max(900, sectionBottom),
    deviceScaleFactor: 1,
    mobile: false,
  });
  await sleep(450);
  await driver.cdp.evaluate(hideCompanionBubble);
  await sleep(200);
  const careClip = await driver.cdp.evaluate((sel) => {
    const section = document.querySelector(sel)?.closest('section');
    const rect = section.getBoundingClientRect();
    const btn = document.querySelector(sel);
    const imgState = Array.from(section.querySelectorAll('img')).map((img) => ({
      complete: Boolean(img.complete),
      naturalWidth: img.naturalWidth,
      visible: img.getClientRects().length > 0,
    }));
    return {
      x: 0,
      y: Math.max(0, Math.floor(rect.top + window.scrollY) - 8),
      width: 1440,
      height: Math.ceil(rect.height) + 16,
      sectionTop: Math.round(rect.top),
      sectionBottom: Math.ceil(rect.bottom),
      innerHeight: window.innerHeight,
      scrollY: Math.round(window.scrollY),
      disabled: Boolean(btn.disabled),
      title: btn.getAttribute('title'),
      heading: (section.querySelector('h3')?.textContent || '').replace(/\s+/g, ' ').trim(),
      images: imgState,
    };
  }, REHAB_SELECTOR);
  if (careClip.sectionBottom > careClip.innerHeight) {
    throw new Error(`care section bottom ${careClip.sectionBottom} exceeds the ${careClip.innerHeight}px viewport after resize`);
  }
  if (!careClip.disabled || careClip.title !== 'Already received care this cycle.') {
    throw new Error(`the care button is not locked for the capture: ${JSON.stringify(careClip)}`);
  }
  const carePng = await driver.cdp.captureScreenshot(careClip);
  await writeFile(OUT_CARE, carePng);
  console.log(
    `[capture] saved ${path.relative(REPO_ROOT, OUT_CARE)} (${carePng.length} bytes, ${careClip.width}x${careClip.height}, heading="${careClip.heading}", title="${careClip.title}", images=${JSON.stringify(careClip.images.map((i) => i.complete && i.naturalWidth > 0))})`
  );

  await driver.clearErrorsAndAssertClean('capture-wave24-office-aether');
} finally {
  await driver.close();
}
