#!/usr/bin/env node
/**
 * Wave 29 doc screenshots:
 *   docs/screenshots/psych-arena-preview-steady-wave29.png — held Psychiatrist
 *     card, default steady inmate (Sextus), preview "now Steady 34 HP · 9 ATK · 0 SHD".
 *   docs/screenshots/psych-arena-preview-wave29.png — the same preview after
 *     choosing the feral inmate (Livia), "now Feral 31 HP · 11 ATK · 0 SHD".
 *
 * Boots the real app through AppDriver, seeds the autosave with the Psychiatrist
 * office held, two non-enslaved inmates (steady / feral) and an enslaved twin
 * (inmate record steady, slave_asylum_<id> feral), loads it through the real
 * Save & Load dialog, asserts the preview copy, then writes PNGs.
 *
 * Usage:
 *   SWIFTSHADER=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/capture-wave29-psych-arena-preview.mjs
 */
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, sleep } from './app-driver.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT_DIR = path.join(REPO_ROOT, 'docs', 'screenshots');
const OUT_STEADY = path.join(OUT_DIR, 'psych-arena-preview-steady-wave29.png');
const OUT_FERAL = path.join(OUT_DIR, 'psych-arena-preview-wave29.png');
const SAVE_STORAGE_KEY = 'lex_atlantis_imperium_slots_v2';
const STEADY = { id: 'e2e_calling_inmate', name: 'Sextus (E2E Inmate)' };
const FERAL = { id: 'e2e_wave29_feral', name: 'Livia (E2E Feral)' };
const TWIN = { id: 'e2e_wave29_twinned', name: 'Brutus (E2E Enslaved)' };
const SELECTOR = '[data-testid="office-practice-subject-psychiatrist"]';
const PREVIEW = '[data-testid="office-psych-arena-preview"]';
const HEAD = 'On the sand, before calling boons (Ludi Asyli 34 HP · 9 ATK · 0 shield): ';
const TAIL =
  ' · Serene 34 HP · 9 ATK · 8 SHD · Devout 39 HP · 8 ATK · 4 SHD · Feral 31 HP · 11 ATK · 0 SHD';
const steadyText = `${HEAD}now Steady 34 HP · 9 ATK · 0 SHD${TAIL}`;
const feralText = `${HEAD}now Feral 31 HP · 11 ATK · 0 SHD${TAIL}`;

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

const readPanel = (previewSel, selectSel) => {
  const panel = document.querySelector('[data-testid="office-practices"]');
  if (!panel) return null;
  const textOf = (el) => (el?.textContent || '').replace(/\s+/g, ' ').trim();
  const preview = panel.querySelector(previewSel);
  const card = preview?.closest('article[data-office-practice]');
  const select = panel.querySelector(selectSel);
  return {
    previewText: textOf(preview),
    previewCount: panel.querySelectorAll(previewSel).length,
    previewCard: card?.getAttribute('data-office-practice') ?? null,
    previewVisible: Boolean(preview && preview.getClientRects().length),
    selectValue: select?.value ?? null,
    selectText: textOf(select?.selectedOptions?.[0]),
    selectOptions: Array.from(select?.options || []).map((option) => textOf(option)),
    cardCount: panel.querySelectorAll('article[data-office-practice]').length,
    cards: Array.from(panel.querySelectorAll('article[data-office-practice]')).map((article) => ({
      office: article.getAttribute('data-office-practice'),
      previews: article.querySelectorAll(previewSel).length,
      held: article.getAttribute('data-practice-office-held'),
    })),
  };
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

  // Wave 29 fixture: Psychiatrist held, two non-enslaved inmates at steady and
  // feral state, plus an enslaved inpatient whose Feral state lives on its
  // slave_asylum_<id> twin while the inmate record keeps raw Steady.
  await sleep(900);
  const seeded = await driver.cdp.evaluate(
    (key, steady, feral, twin) => {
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
      const cycle = camp.cycle ?? 1;
      const baseInmate = {
        originKind: 'citizen',
        originId: 'cit_e2e_wave29',
        disorder: 'E2E Melancholia',
        criminalRecord: 18,
        institutionalized: true,
        enslaved: false,
        tortured: false,
        committedCycle: cycle,
      };
      camp.asylumInmates = [
        {
          ...baseInmate,
          id: steady.id,
          name: steady.name,
          psyche: 22,
          psychState: 'steady',
        },
        {
          ...baseInmate,
          id: feral.id,
          name: feral.name,
          psyche: 37,
          criminalRecord: 11,
          disorder: 'E2E Mania',
          psychState: 'feral',
        },
        {
          ...baseInmate,
          id: twin.id,
          name: twin.name,
          originId: 'cit_e2e_wave29_twin',
          psyche: 51,
          criminalRecord: 27,
          psychState: 'steady',
          enslaved: true,
        },
      ];
      camp.slaves = [
        ...(camp.slaves || []).filter((s) => s.id !== `slave_asylum_${twin.id}`),
        {
          id: `slave_asylum_${twin.id}`,
          name: twin.name,
          gender: 'male',
          origin: 'Captive',
          capturedCycle: cycle,
          stats: { might: 6, agility: 6, intellect: 4, charisma: 4, cunning: 5, resilience: 6 },
          working: false,
          health: 85,
          workRate: 50,
          rations: 'full',
          geneticTier: 2,
          combatLevel: 2,
          psychState: 'feral',
        },
      ];
      camp.currentOfficeId = 'psychiatrist';
      camp.unlockedOfficeIds = Array.from(
        new Set([...(camp.unlockedOfficeIds || []), 'psychiatrist'])
      );
      localStorage.setItem(key, JSON.stringify(archive));
      return {
        ok: true,
        cycle,
        office: camp.currentOfficeId,
        inmates: camp.asylumInmates.map((i) => ({
          id: i.id,
          psychState: i.psychState,
          enslaved: i.enslaved,
        })),
      };
    },
    SAVE_STORAGE_KEY,
    STEADY,
    FERAL,
    TWIN
  );
  if (!seeded.ok) throw new Error(`could not seed the Wave 29 screenshot fixture: ${seeded.reason}`);
  if (seeded.office !== 'psychiatrist') throw new Error(`unexpected seeded office ${seeded.office}`);
  if (seeded.inmates.length !== 3) throw new Error(`expected 3 seeded inmates, got ${seeded.inmates.length}`);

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
  await driver.clickNavTab(/^Polity$/i);
  await driver.waitFor(
    () => Boolean(document.querySelector('[data-testid="polity-subtab-arena"]')),
    5000,
    40,
    'Arena sub-tab did not render after loading'
  );
  await driver.clickSelector('[data-testid="polity-subtab-arena"]');
  await driver.waitFor(
    () => Boolean(document.querySelector('[data-testid="office-practices"]')),
    6000,
    40,
    'loading the seeded autosave did not render the office panel'
  );
  await driver.waitFor(
    (sel) => {
      const el = document.querySelector(sel);
      return Boolean(el && el.getClientRects().length);
    },
    5000,
    50,
    'the Psychiatrist arena preview did not render after the load',
    [PREVIEW]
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

  const steadyPanel = await driver.cdp.evaluate(readPanel, PREVIEW, SELECTOR);
  if (!steadyPanel) throw new Error('the office panel was not found for the capture');
  if (steadyPanel.previewCount !== 1 || steadyPanel.previewCard !== 'psychiatrist') {
    throw new Error(
      `expected one preview inside the Psychiatrist card, got count=${steadyPanel.previewCount} card=${steadyPanel.previewCard}`
    );
  }
  if (!steadyPanel.previewVisible) throw new Error('the default arena preview is not visible for the capture');
  if (steadyPanel.previewText !== steadyText) {
    throw new Error(`unexpected default preview text: "${steadyPanel.previewText}"`);
  }
  if (steadyPanel.selectValue !== STEADY.id) {
    throw new Error(`unexpected default subject: ${steadyPanel.selectValue}`);
  }
  if (steadyPanel.cardCount !== 5) throw new Error(`expected five office cards, got ${steadyPanel.cardCount}`);

  const capturePanel = async (label) => {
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
    const clip = await driver.cdp.evaluate(
      (previewSel, selectSel) => {
        const panel = document.querySelector('[data-testid="office-practices"]');
        const rect = panel.getBoundingClientRect();
        const preview = panel.querySelector(previewSel);
        const previewRect = preview?.getBoundingClientRect();
        const select = panel.querySelector(selectSel);
        const selectRect = select?.getBoundingClientRect();
        return {
          x: 0,
          y: Math.max(0, Math.floor(rect.top + window.scrollY) - 8),
          width: 1440,
          height: Math.ceil(rect.height) + 16,
          panelTop: Math.round(rect.top),
          panelBottom: Math.ceil(rect.bottom),
          innerHeight: window.innerHeight,
          previewText: (preview?.textContent || '').replace(/\s+/g, ' ').trim(),
          selectValue: select?.value ?? null,
          previewVisible: Boolean(preview && preview.getClientRects().length),
          previewInViewport: Boolean(
            previewRect &&
              previewRect.width > 0 &&
              previewRect.top >= 0 &&
              previewRect.bottom <= window.innerHeight
          ),
          selectInViewport: Boolean(
            selectRect &&
              selectRect.width > 0 &&
              selectRect.top >= 0 &&
              selectRect.bottom <= window.innerHeight
          ),
          cardCount: panel.querySelectorAll('article[data-office-practice]').length,
        };
      },
      PREVIEW,
      SELECTOR
    );
    if (!clip.previewVisible || !clip.previewInViewport) {
      throw new Error(`${label}: the arena preview is not visible in the capture: ${JSON.stringify(clip)}`);
    }
    if (!clip.selectInViewport) {
      throw new Error(`${label}: the Psychiatrist subject selector is not in the capture viewport`);
    }
    if (clip.panelBottom > clip.innerHeight) {
      throw new Error(
        `${label}: panel bottom ${clip.panelBottom} exceeds the ${clip.innerHeight}px viewport after resize`
      );
    }
    if (clip.cardCount !== 5) throw new Error(`${label}: expected five office cards, got ${clip.cardCount}`);
    return clip;
  };

  // --- Screenshot 1: default steady inmate → "now Steady 34 HP · 9 ATK · 0 SHD"
  const steadyClip = await capturePanel('wave29 steady');
  const steadyPng = await driver.cdp.captureScreenshot(steadyClip);
  await mkdir(OUT_DIR, { recursive: true });
  await writeFile(OUT_STEADY, steadyPng);
  console.log(
    `[capture] saved ${path.relative(REPO_ROOT, OUT_STEADY)} (${steadyPng.length} bytes, ${steadyClip.width}x${steadyClip.height}, preview="${steadyClip.previewText}")`
  );

  // --- Choose the feral inmate through React's real onChange path -----------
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
    FERAL.id
  );
  if (!changed.ok) throw new Error(`could not choose the feral inmate: ${changed.reason}`);
  await driver.waitFor(
    (sel, previewSel, expected) => {
      const select = document.querySelector(sel);
      const preview = document.querySelector(previewSel);
      return (
        select?.value === expected.value &&
        (preview?.textContent || '').replace(/\s+/g, ' ').trim() === expected.text
      );
    },
    4000,
    40,
    'the Psychiatrist arena preview did not live-update to the feral statline',
    [SELECTOR, PREVIEW, { value: FERAL.id, text: feralText }]
  );

  const feralPanel = await driver.cdp.evaluate(readPanel, PREVIEW, SELECTOR);
  if (!feralPanel) throw new Error('the office panel was not found after switching subjects');
  if (feralPanel.previewText !== feralText) {
    throw new Error(`unexpected feral preview text: "${feralPanel.previewText}"`);
  }
  if (feralPanel.selectValue !== FERAL.id) throw new Error(`unexpected chosen subject: ${feralPanel.selectValue}`);
  if (feralPanel.previewCount !== 1) throw new Error(`expected one preview after switching, got ${feralPanel.previewCount}`);

  // --- Screenshot 2: chosen feral inmate → "now Feral 31 HP · 11 ATK · 0 SHD"
  const feralClip = await capturePanel('wave29 feral');
  const feralPng = await driver.cdp.captureScreenshot(feralClip);
  await writeFile(OUT_FERAL, feralPng);
  console.log(
    `[capture] saved ${path.relative(REPO_ROOT, OUT_FERAL)} (${feralPng.length} bytes, ${feralClip.width}x${feralClip.height}, preview="${feralClip.previewText}")`
  );

  await driver.clearErrorsAndAssertClean('capture-wave29-psych-arena-preview');
} finally {
  await driver.close();
}
