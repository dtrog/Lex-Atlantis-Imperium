#!/usr/bin/env node
/**
 * Wave 16 doc screenshot: docs/screenshots/office-practica.png
 *
 * Boots a fresh autostart campaign through the same AppDriver as the e2e
 * suites, seeds the hegemon autosave with the Eugenicist office held, two
 * living slaves (Calla at Splice Tier 2 and Gaius at Splice Tier 1), one
 * asylum inmate, one war captive and one remains record, loads it through the
 * real Save & Load dialog, runs the Eugenicist's Legion Strain practice on the
 * chosen tier-1 slave through the real DOM controls, and writes a 1440-wide
 * PNG of the full Doctrinal Office Practica panel in its post-practice
 * (PERFORMED THIS CYCLE) state: four OFFICE REQUIRED cards, the locked
 * Eugenicist protocols, and the spliced subject refreshed to Splice Tier 2.
 *
 * Usage:
 *   SWIFTSHADER=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/capture-office-practica.mjs
 */
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, sleep } from './app-driver.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT_DIR = path.join(REPO_ROOT, 'docs', 'screenshots');
const OUT_FILE = path.join(OUT_DIR, 'office-practica.png');
const SAVE_STORAGE_KEY = 'lex_atlantis_imperium_slots_v2';
const TIER1_SLAVE_ID = 'e2e_office_tier1';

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

  // Polity -> Arena (the office panel lives inside the Arena subtab).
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

  // Same Wave 16 roster as the LA-18/LA-19 fixtures, seeded into the real
  // autosave so Load Autosave is the only app mutation.
  await sleep(900);
  const seeded = await driver.cdp.evaluate((key, tier1Id) => {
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
        id: tier1Id,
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
    // Hold the Eugenicist: the base autostart roster already carries the valid
    // chain through legifer (the prerequisite for the office).
    camp.currentOfficeId = 'eugenicist';
    camp.unlockedOfficeIds = [
      ...new Set([...(camp.unlockedOfficeIds || []), 'eugenicist']),
    ];
    localStorage.setItem(key, JSON.stringify(archive));
    return { ok: true, dinarii: camp.dinarii, cycle: camp.cycle };
  }, SAVE_STORAGE_KEY, TIER1_SLAVE_ID);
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
    () =>
      Boolean(document.querySelector('[data-testid="office-practices"]')) &&
      !document.querySelector('[data-testid="office-practice-eugenicist-legion"]')?.disabled,
    6000,
    40,
    'loading the seeded autosave did not render the armed office panel'
  );

  // Choose the tier-1 Gaius through the real React select path, then run the
  // Legion protocol through the real button.
  const changed = await driver.cdp.evaluate((value) => {
    const el = document.querySelector('[data-testid="office-practice-subject-eugenicist"]');
    if (!el) return { ok: false, reason: 'no Eugenicist subject selector' };
    const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set;
    setter.call(el, value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
    return { ok: true, value: el.value };
  }, TIER1_SLAVE_ID);
  if (!changed.ok) throw new Error(`could not choose the tier-1 slave: ${changed.reason}`);
  await driver.waitFor(
    (id) => document.querySelector('[data-testid="office-practice-subject-eugenicist"]')?.value === id,
    3000,
    30,
    'the Eugenicist selector did not keep the chosen tier-1 slave',
    [TIER1_SLAVE_ID]
  );
  const clicked = await driver.cdp.evaluate(() => {
    const el = document.querySelector('[data-testid="office-practice-eugenicist-legion"]');
    if (!el) return { found: false };
    if (el.disabled) return { found: true, disabled: true };
    el.click();
    return { found: true, disabled: false };
  });
  if (!clicked.found || clicked.disabled) {
    throw new Error('the Eugenicist Legion protocol button was missing or disabled for the capture');
  }
  await driver.waitFor(
    () => {
      const card = document.querySelector(
        '[data-testid="office-practices"] [data-office-practice="eugenicist"]'
      );
      if (!card || card.getAttribute('data-practice-used') !== 'true') return null;
      const select = card.querySelector('[data-testid="office-practice-subject-eugenicist"]');
      const selected = select?.selectedOptions?.[0]?.textContent || '';
      if (!/Splice tier 2 .* health 85/.test(selected)) return null;
      return true;
    },
    5000,
    40,
    'the Legion practice did not lock the Eugenicist card and refresh the chosen slave to Splice Tier 2'
  );

  // Make the viewport tall enough that the whole office panel sits inside it
  // without scrolling (avoids the sticky Polity sub-nav overlapping the clip).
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
    const callings = document.querySelector('[data-testid="arena-callings"]');
    const panel = document.querySelector('[data-testid="office-practices"]');
    const rect = panel.getBoundingClientRect();
    return {
      x: 0,
      y: Math.max(0, Math.floor(rect.top + window.scrollY) - 8),
      width: 1440,
      height: Math.ceil(rect.height) + 16,
      panelTop: Math.round(rect.top),
      panelBottom: Math.ceil(rect.bottom),
      innerHeight: window.innerHeight,
      cardCount: panel.querySelectorAll('article[data-office-practice]').length,
      performed: panel
        .querySelector('[data-office-practice="eugenicist"]')
        ?.getAttribute('data-practice-used'),
      callingsFollowed: Boolean(
        callings &&
          callings.compareDocumentPosition(panel) & Node.DOCUMENT_POSITION_FOLLOWING
      ),
      scrollY: window.scrollY,
    };
  });
  if (clip.panelBottom > clip.innerHeight) {
    throw new Error(`panel bottom ${clip.panelBottom} exceeds the ${clip.innerHeight}px viewport after resize`);
  }
  if (clip.cardCount !== 5 || clip.performed !== 'true') {
    throw new Error(`unexpected office panel state for the capture: ${JSON.stringify(clip)}`);
  }
  const png = await driver.cdp.captureScreenshot(clip);
  await mkdir(OUT_DIR, { recursive: true });
  await writeFile(OUT_FILE, png);
  console.log(
    `[capture] saved ${path.relative(REPO_ROOT, OUT_FILE)} (${png.length} bytes, ${clip.width}x${clip.height}, cards=${clip.cardCount}, performed=${clip.performed}, panelTop=${clip.panelTop}, scrollY=${clip.scrollY})`
  );
  await driver.clearErrorsAndAssertClean('capture-office-practica');
} finally {
  await driver.close();
}
