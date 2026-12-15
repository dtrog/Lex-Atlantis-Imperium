#!/usr/bin/env node
/**
 * Wave 20 doc screenshot: docs/screenshots/servitude-grain.png
 *
 * Boots a fresh autostart campaign through the same AppDriver as the e2e
 * suites, seeds two full-ration slaves (one working the fields, one idle),
 * a one-grain granary and 500 DA into the real autosave, loads it through the
 * Save & Load dialog, opens Polity → Servitude and captures the header row
 * showing the red "short 1" granary status next to the Buy Grain button.
 *
 * Usage:
 *   SWIFTSHADER=1 node tests/e2e/capture-servitude-grain.mjs
 */
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, sleep } from './app-driver.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT_DIR = path.join(REPO_ROOT, 'docs', 'screenshots');
const OUT_FILE = path.join(OUT_DIR, 'servitude-grain.png');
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

async function loadAutosaveThroughSaveDialog(driver) {
  await driver.activateButtonByText(/^Save$/i);
  const saveModalSelector = '[aria-labelledby="save-load-modal-title"]';
  await driver.waitFor(
    () => Boolean(document.querySelector('[aria-labelledby="save-load-modal-title"]')),
    4000,
    25,
    'save dialog did not open for the grain fixture'
  );
  await driver.waitFor(
    () =>
      Array.from(
        document.querySelectorAll('[aria-labelledby="save-load-modal-title"] button')
      ).some((b) => /^Load Autosave$/i.test((b.textContent || '').trim())),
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
}

const driver = await AppDriver.start({ swiftshader: process.env.SWIFTSHADER === '1' });
try {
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
    camp.slaves = [
      slave('e2e_grain_worker', 'Tiro (Working Slave)', true),
      slave('e2e_grain_idle', 'Otium (Idle Slave)', false),
    ];
    camp.foodStockpile = 1;
    camp.dinarii = 500;
    camp.unlockedOfficeIds = Array.from(
      new Set([...(camp.unlockedOfficeIds || []), 'consiliarius_ethicorum'])
    );
    localStorage.setItem(key, JSON.stringify(archive));
    return { ok: true, cycle: camp.cycle };
  }, SAVE_STORAGE_KEY);
  if (!seeded.ok) throw new Error(`could not seed the grain autosave: ${seeded.reason}`);

  await loadAutosaveThroughSaveDialog(driver);
  await driver.cdp.evaluate(() => {
    const re = /^Polity$/i;
    const nav = document.querySelector('nav[aria-label="Campaign Theaters"]');
    Array.from(nav?.querySelectorAll('button') || [])
      .find((b) => re.test((b.textContent || '').trim()))
      ?.click();
  });
  await driver.waitFor(
    () => Boolean(document.querySelector('[data-testid="polity-subtab-lineage"]')),
    5000,
    40,
    'Polity sub-tabs did not render'
  );
  await driver.cdp.evaluate(() =>
    document.querySelector('[data-testid="polity-subtab-lineage"]')?.click()
  );
  await driver.waitFor(
    () => Boolean(document.querySelector('[data-testid="slave-grain-status"]')),
    6000,
    40,
    'the Servitude grain status did not mount under Polity → Domus & Lineage'
  );
  const status = await driver.cdp.evaluate(() => {
    const el = document.querySelector('[data-testid="slave-grain-status"]');
    const text = (el?.textContent || '').replace(/\s+/g, ' ').trim();
    if (text !== 'Food 1 · fields +1 · upkeep 3 · short 1') {
      throw new Error(`unexpected grain status for the capture: "${text}"`);
    }
    return text;
  });
  await sleep(500);

  // Put the Servitude header row at the top of the viewport, clear of the
  // sticky Polity sub-nav, then clip just the header and the first slave row.
  const clip = await driver.cdp.evaluate(() => {
    const statusEl = document.querySelector('[data-testid="slave-grain-status"]');
    const section = statusEl?.closest('section');
    if (!section) return null;
    const top = section.getBoundingClientRect().top + window.scrollY;
    window.scrollTo(0, Math.max(0, top - 150));
    const rect = section.getBoundingClientRect();
    return {
      x: 0,
      y: Math.round(rect.top + window.scrollY - 8),
      width: 1440,
      height: 430,
      sectionTop: Math.round(rect.top),
      scrollY: Math.round(window.scrollY),
      innerHeight: window.innerHeight,
    };
  });
  if (!clip) throw new Error('could not locate the Servitude section for the capture');
  await sleep(350);
  const png = await driver.cdp.captureScreenshot(clip);
  await mkdir(OUT_DIR, { recursive: true });
  await writeFile(OUT_FILE, png);
  console.log(
    `[capture] saved ${path.relative(REPO_ROOT, OUT_FILE)} (${png.length} bytes, ${clip.width}x${clip.height}, status="${status}", sectionTop=${clip.sectionTop}, scrollY=${clip.scrollY}, innerHeight=${clip.innerHeight})`
  );
  await driver.clearErrorsAndAssertClean('capture-servitude-grain');
} finally {
  await driver.close();
}
