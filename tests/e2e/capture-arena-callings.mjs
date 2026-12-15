#!/usr/bin/env node
/**
 * Wave 15 doc screenshot: docs/screenshots/arena-callings.png
 *
 * Boots a fresh autostart campaign through the same AppDriver as the e2e
 * suites, seeds a calling-ready roster with a second, costlier slave (so the
 * Breeder, Slaver, Beastmaster and Eugenicist cards render their Wave 14
 * "Choose subject" trade <select>, and the Slaver card plus the Executioner's
 * inmate/prisoner pair render their Wave 15 "Choose spectacle subject"
 * <select>), loads it through the real Save & Load dialog and writes a
 * 1440-wide PNG of the full arena-callings panel.
 *
 * Usage:
 *   SWIFTSHADER=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/capture-arena-callings.mjs
 */
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, sleep } from './app-driver.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT_DIR = path.join(REPO_ROOT, 'docs', 'screenshots');
const OUT_FILE = path.join(OUT_DIR, 'arena-callings.png');
const SAVE_STORAGE_KEY = 'lex_atlantis_imperium_slots_v2';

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

const driver = await AppDriver.start({ swiftshader: process.env.SWIFTSHADER === '1' });
try {
  await driver.resetAndBoot('?autostart=1');
  await dismissTransientModals(driver);

  // Polity -> Arena (the panel lives full-width below both Arena columns).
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

  // Same roster as the LA-10/LA-13 fixture plus one costlier slave, seeded
  // into the real autosave so Load Autosave is the only app mutation.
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
    const panther = (camp.pets || []).find((pet) => pet.id === 'beast_caspian_panther');
    if (!panther) return { ok: false, reason: 'the base Caspian panther fixture was not found' };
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
      {
        id: 'e2e_calling_costly_slave',
        name: 'Gaius (E2E Costly Slave)',
        gender: 'male',
        origin: 'Captive',
        capturedCycle: camp.cycle ?? 1,
        stats: { might: 8, agility: 5, intellect: 3, charisma: 2, cunning: 4, resilience: 8 },
        working: false,
        health: 95,
        workRate: 90,
        rations: 'full',
        geneticTier: 1,
        combatLevel: 1,
      },
    ];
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
    camp.energyStockpile = 60.5;
    localStorage.setItem(key, JSON.stringify(archive));
    return { ok: true };
  }, SAVE_STORAGE_KEY);
  if (!seeded.ok) throw new Error(`could not seed the screenshot roster: ${seeded.reason}`);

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
    () => {
      const trade = document.querySelector('[data-testid="arena-calling-trade-slaver"]');
      return Boolean(document.querySelector('[data-testid="arena-callings"]')) && Boolean(trade) && !trade.disabled;
    },
    6000,
    40,
    'loading the seeded autosave did not enable the calling offers'
  );
  const selectors = await driver.cdp.evaluate(() =>
    ['breeder', 'slaver', 'beastmaster', 'eugenicist'].map((id) => ({
      id,
      exists: Boolean(document.querySelector(`[data-testid="arena-calling-trade-subject-${id}"]`)),
    }))
  );
  if (selectors.some((entry) => !entry.exists)) {
    throw new Error(`expected Wave 14 subject selectors are missing: ${JSON.stringify(selectors)}`);
  }
  const spectacleSelectors = await driver.cdp.evaluate(() =>
    ['breeder', 'slaver', 'beastmaster', 'psychiatrist', 'executioner', 'eugenicist', 'chemist', 'libitinarius'].map((id) => ({
      id,
      exists: Boolean(document.querySelector(`[data-testid="arena-calling-spectacle-subject-${id}"]`)),
    }))
  );
  const spectacleIds = spectacleSelectors.filter((entry) => entry.exists).map((entry) => entry.id);
  if (spectacleIds.join(',') !== 'slaver,executioner') {
    throw new Error(
      `expected Wave 15 spectacle selectors on slaver and executioner only, got: ${JSON.stringify(spectacleSelectors)}`
    );
  }

  // Make the viewport tall enough that the whole panel sits inside it without
  // scrolling (avoids the sticky Polity sub-nav overlapping the clip).
  const panelBottom = await driver.cdp.evaluate(() => {
    const panel = document.querySelector('[data-testid="arena-callings"]');
    const rect = panel.getBoundingClientRect();
    return Math.ceil(rect.bottom + window.scrollY) + 24;
  });
  await driver.cdp.send('Emulation.setDeviceMetricsOverride', {
    width: 1440,
    height: Math.max(1200, panelBottom),
    deviceScaleFactor: 1,
    mobile: false,
  });
  await sleep(450);
  await driver.cdp.evaluate(() => {
    window.scrollTo(0, 0);
    // Screenshot cleanup: the fixed Companion chat bubble overlaps the panel's
    // bottom-right corner, so hide it for this one capture only.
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
  await sleep(150);
  const clip = await driver.cdp.evaluate(() => {
    const panel = document.querySelector('[data-testid="arena-callings"]');
    const rect = panel.getBoundingClientRect();
    return {
      x: 0,
      y: Math.max(0, Math.floor(rect.top + window.scrollY) - 8),
      width: 1440,
      height: Math.ceil(rect.height) + 16,
      panelTop: Math.round(rect.top),
      panelBottom: Math.ceil(rect.bottom),
      innerHeight: window.innerHeight,
      tradeSelectCount: panel.querySelectorAll('select[data-testid^="arena-calling-trade-subject-"]').length,
      spectacleSelectCount: panel.querySelectorAll('select[data-testid^="arena-calling-spectacle-subject-"]').length,
      scrollY: window.scrollY,
    };
  });
  if (clip.panelBottom > clip.innerHeight) {
    throw new Error(`panel bottom ${clip.panelBottom} exceeds the ${clip.innerHeight}px viewport after resize`);
  }
  const png = await driver.cdp.captureScreenshot(clip);
  await mkdir(OUT_DIR, { recursive: true });
  await writeFile(OUT_FILE, png);
  console.log(
    `[capture] saved ${path.relative(REPO_ROOT, OUT_FILE)} (${png.length} bytes, ${clip.width}x${clip.height}, tradeSelectors=${clip.tradeSelectCount}, spectacleSelectors=${clip.spectacleSelectCount}, scrollY=${clip.scrollY})`
  );
  await driver.clearErrorsAndAssertClean('capture-arena-callings');
} finally {
  await driver.close();
}
