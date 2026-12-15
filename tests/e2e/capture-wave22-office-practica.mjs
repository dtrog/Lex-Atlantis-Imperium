#!/usr/bin/env node
/**
 * Wave 22 doc screenshot: docs/screenshots/office-practica-wave22.png
 *
 * Boots a fresh autostart campaign through the same AppDriver as the e2e
 * suites, seeds the hegemon autosave with the Eugenicist office held, two
 * living slaves (Calla at Splice Tier 2 and Gaius at Splice Tier 1), Markus
 * Vellus in power at 20 displeasure and the cycle-1 docket, loads it through
 * the real Save & Load dialog, opens the held Eugenicist accordion (default)
 * and the Chemist accordion, asserts the six Wave 22 crests are loaded, the
 * in-power Purse copy and per-office "His purse · +10 DA" chips are present,
 * and writes a 1440-wide PNG of the full Doctrinal Office Practica panel.
 *
 * Usage:
 *   SWIFTSHADER=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/capture-wave22-office-practica.mjs
 */
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, sleep } from './app-driver.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT_DIR = path.join(REPO_ROOT, 'docs', 'screenshots');
const OUT_FILE = path.join(OUT_DIR, 'office-practica-wave22.png');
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

  // Polity -> Arena (the office panel lives inside the Arena subtab).
  await driver.cdp.evaluate(() => {
    const nav = document.querySelector('nav[aria-label="Campaign Theaters"]');
    Array.from(nav?.querySelectorAll('button') || [])
      .find((b) => /^Polity$/i.test((b.textContent || '').trim()))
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

  // Wave 22 fixture: Eugenicist held, two spliced cohorts, Markus in power at
  // cycle 1 so the docket marks venator / serenity / aversion / rooster_farce / grave.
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
        id: 'e2e_wave22_calla',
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
        id: 'e2e_wave22_tier1',
        name: 'Gaius (E2E Tier One)',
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
    camp.currentOfficeId = 'eugenicist';
    camp.unlockedOfficeIds = [...new Set([...(camp.unlockedOfficeIds || []), 'eugenicist'])];
    camp.markusAttention = {
      ...(camp.markusAttention || {}),
      tier: 2,
      noticeCount: 2,
      lastTutorCycle: camp.cycle ?? 1,
      seenLineIds: [],
      takenOver: true,
    };
    camp.markusDispleasure = 20;
    localStorage.setItem(key, JSON.stringify(archive));
    return { ok: true, cycle: camp.cycle, office: camp.currentOfficeId };
  }, SAVE_STORAGE_KEY);
  if (!seeded.ok) throw new Error(`could not seed the Wave 22 screenshot roster: ${seeded.reason}`);
  if (seeded.cycle !== 1) throw new Error(`expected the cycle-1 docket, got cycle ${seeded.cycle}`);
  if (seeded.office !== 'eugenicist') throw new Error(`unexpected seeded office ${seeded.office}`);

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
  // The six Wave 22 crests use loading="lazy" — scroll the panel into view so
  // the accordion headers and audit strip actually request them.
  await driver.cdp.evaluate(() =>
    document
      .querySelector('[data-testid="office-practices"]')
      ?.scrollIntoView({ block: 'start' })
  );
  await driver.waitFor(
    () => {
      const panel = document.querySelector('[data-testid="office-practices"]');
      if (!panel) return false;
      const crests = panel.querySelectorAll(
        '[data-testid^="office-crest-"], [data-testid="office-chancery-crest"]'
      );
      const images = Array.from(panel.querySelectorAll('img'));
      return (
        crests.length === 6 &&
        images.length >= 12 &&
        images.every((img) => img.complete && img.naturalWidth > 0)
      );
    },
    6000,
    50,
    'the Wave 22 crests and office art did not load for the capture'
  );

  // Open the Chemist accordion too, so a second office's marked Purse chip
  // (serenity) is visible beside the held Eugenicist's (venator).
  const openedChemist = await driver.cdp.evaluate(() => {
    const btn = document.querySelector('[data-testid="office-practice-toggle-chemist"]');
    if (!btn) return false;
    if (btn.getAttribute('aria-expanded') !== 'true') btn.click();
    return true;
  });
  if (!openedChemist) throw new Error('the Chemist accordion toggle was not found');
  await driver.waitFor(
    () => {
      const btn = document.querySelector('[data-testid="office-practice-toggle-chemist"]');
      const body = document.querySelector('[id="office-practice-body-chemist"]');
      const chip = document.querySelector('[data-testid="office-practice-purse-chemist-serenity"]');
      return Boolean(
        btn?.getAttribute('aria-expanded') === 'true' &&
          body &&
          !body.hidden &&
          body.getClientRects().length > 0 &&
          chip &&
          chip.getClientRects().length > 0
      );
    },
    4000,
    40,
    'the Chemist accordion did not open with its Serenity purse chip'
  );

  // Tall viewport so the whole panel sits inside it without scrolling (avoids
  // the sticky Polity sub-nav overlapping the clip).
  const panelBottom = await driver.cdp.evaluate(() => {
    const panel = document.querySelector('[data-testid="office-practices"]');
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
  await sleep(150);
  const clip = await driver.cdp.evaluate(() => {
    const panel = document.querySelector('[data-testid="office-practices"]');
    const rect = panel.getBoundingClientRect();
    const textOf = (el) => (el?.textContent || '').replace(/\s+/g, ' ').trim();
    return {
      x: 0,
      y: Math.max(0, Math.floor(rect.top + window.scrollY) - 8),
      width: 1440,
      height: Math.ceil(rect.height) + 16,
      panelTop: Math.round(rect.top),
      panelBottom: Math.ceil(rect.bottom),
      innerHeight: window.innerHeight,
      cardCount: panel.querySelectorAll('article[data-office-practice]').length,
      crests: Array.from(
        panel.querySelectorAll('[data-testid^="office-crest-"], [data-testid="office-chancery-crest"]')
      ).map((img) => ({
        id: img.getAttribute('data-testid'),
        loaded: Boolean(img.complete && img.naturalWidth === 512 && img.naturalHeight === 512),
      })),
      inPower: panel
        .querySelector('[data-testid="office-practica-audit"]')
        ?.getAttribute('data-markus-in-power'),
      purseCopy: textOf(panel.querySelector('[data-testid="office-practice-purse-copy"]')),
      purseChips: Array.from(
        panel.querySelectorAll(
          'article[data-office-practice] [data-testid^="office-practice-purse-"]'
        )
      ).map((chip) => ({
        id: chip.getAttribute('data-testid'),
        text: textOf(chip),
        visible: chip.getClientRects().length > 0,
      })),
      auditChips: Array.from(
        panel.querySelectorAll('[data-testid^="office-practice-audit-"]')
      ).map((chip) => chip.getAttribute('data-audit-verdict')),
      eugExpanded: panel
        .querySelector('[data-testid="office-practice-toggle-eugenicist"]')
        ?.getAttribute('aria-expanded'),
      chemExpanded: panel
        .querySelector('[data-testid="office-practice-toggle-chemist"]')
        ?.getAttribute('aria-expanded'),
    };
  });
  if (clip.panelBottom > clip.innerHeight) {
    throw new Error(`panel bottom ${clip.panelBottom} exceeds the ${clip.innerHeight}px viewport after resize`);
  }
  if (clip.cardCount !== 5) throw new Error(`expected five office cards, got ${clip.cardCount}`);
  if (clip.crests.length !== 6 || clip.crests.some((c) => !c.loaded)) {
    throw new Error(`the six crests did not decode as 512x512 for the capture: ${JSON.stringify(clip.crests)}`);
  }
  if (clip.inPower !== 'true') throw new Error(`expected Markus in power for the capture, got ${clip.inPower}`);
  if (
    clip.purseCopy !==
    'The Chancery’s Purse · this cycle he pays 10 DA for the marked rite in each office. His audit still takes its due.'
  ) {
    throw new Error(`unexpected in-power Purse copy: ${clip.purseCopy}`);
  }
  if (clip.eugExpanded !== 'true' || clip.chemExpanded !== 'true') {
    throw new Error(`expected Eugenicist and Chemist open, got eug=${clip.eugExpanded}, chem=${clip.chemExpanded}`);
  }
  if (clip.auditChips.length !== 15) {
    throw new Error(`expected 15 protocol verdict chips, got ${clip.auditChips.length}`);
  }
  const visiblePurse = clip.purseChips.filter((c) => c.visible);
  if (
    visiblePurse.length !== 2 ||
    !visiblePurse.some((c) => c.id === 'office-practice-purse-eugenicist-venator') ||
    !visiblePurse.some((c) => c.id === 'office-practice-purse-chemist-serenity')
  ) {
    throw new Error(`expected the two visible docket chips (venator, serenity), got ${JSON.stringify(visiblePurse)}`);
  }
  const png = await driver.cdp.captureScreenshot(clip);
  await mkdir(OUT_DIR, { recursive: true });
  await writeFile(OUT_FILE, png);
  console.log(
    `[capture] saved ${path.relative(REPO_ROOT, OUT_FILE)} (${png.length} bytes, ${clip.width}x${clip.height}, cards=${clip.cardCount}, crests=${clip.crests.length}, inPower=${clip.inPower}, purseChips=${clip.purseChips.length}, visiblePurse=${visiblePurse.length}, verdicts=${clip.auditChips.length}, panelTop=${clip.panelTop})`
  );
  await driver.clearErrorsAndAssertClean('capture-wave22-office-practica');
} finally {
  await driver.close();
}
