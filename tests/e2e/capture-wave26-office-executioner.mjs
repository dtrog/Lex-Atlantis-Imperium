#!/usr/bin/env node
/**
 * Wave 26 doc screenshots:
 *   docs/screenshots/office-executioner-preview-wave26.png — the held Executioner
 *     card's live sentence preview for the default intel-20 prisoner: +72 DA.
 *   docs/screenshots/office-executioner-preview-intel100-wave26.png — the same
 *     preview after choosing the intel-100 prisoner: +160 DA.
 *
 * Boots the real app through AppDriver, seeds the autosave with the Executioner
 * office held and two war captives (infoValue 20 / 100), loads it through the
 * real Save & Load dialog, asserts the preview copy, then writes PNGs.
 *
 * Usage:
 *   SWIFTSHADER=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/capture-wave26-office-executioner.mjs
 */
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, sleep } from './app-driver.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT_DIR = path.join(REPO_ROOT, 'docs', 'screenshots');
const OUT_LOW = path.join(OUT_DIR, 'office-executioner-preview-wave26.png');
const OUT_HIGH = path.join(OUT_DIR, 'office-executioner-preview-intel100-wave26.png');
const SAVE_STORAGE_KEY = 'lex_atlantis_imperium_slots_v2';
const LOW = { id: 'e2e_wave26_captive_20', name: 'Sextus (E2E Low Intel)' };
const HIGH = { id: 'e2e_wave26_captive_100', name: 'Marcus (E2E High Intel)' };
const SELECTOR = '[data-testid="office-practice-subject-executioner"]';
const PREVIEW = '[data-testid="office-executioner-preview"]';
const previewText = (name, purse, intel) =>
  `Sentence preview · Rooster Farce on ${name}: +${purse} DA (intel ${intel}) · Public Example +4 dominance · Quiet Mercy +4 ethics`;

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

const readPanel = (previewSel) => {
  const panel = document.querySelector('[data-testid="office-practices"]');
  if (!panel) return null;
  const textOf = (el) => (el?.textContent || '').replace(/\s+/g, ' ').trim();
  const preview = panel.querySelector(previewSel);
  const card = preview?.closest('article[data-office-practice]');
  const select = panel.querySelector('[data-testid="office-practice-subject-executioner"]');
  return {
    panelText: textOf(panel),
    previewText: textOf(preview),
    previewStrong: textOf(preview?.querySelector('strong')),
    previewCount: panel.querySelectorAll(previewSel).length,
    previewCard: card?.getAttribute('data-office-practice') ?? null,
    previewVisible: Boolean(preview && preview.getClientRects().length),
    selectValue: select?.value ?? null,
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

  // Wave 26 fixture: Executioner held (opens by default), two war captives at
  // infoValue 20 and 100.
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
      camp.currentOfficeId = 'executioner';
      camp.unlockedOfficeIds = Array.from(
        new Set([...(camp.unlockedOfficeIds || []), 'executioner'])
      );
      localStorage.setItem(key, JSON.stringify(archive));
      return {
        ok: true,
        cycle: camp.cycle,
        office: camp.currentOfficeId,
        prisoners: camp.prisoners.map((p) => ({ id: p.id, infoValue: p.infoValue })),
      };
    },
    SAVE_STORAGE_KEY,
    LOW,
    HIGH
  );
  if (!seeded.ok) throw new Error(`could not seed the Wave 26 screenshot fixture: ${seeded.reason}`);
  if (seeded.office !== 'executioner') throw new Error(`unexpected seeded office ${seeded.office}`);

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
    'the Executioner sentence preview did not render after the load',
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

  const lowPanel = await driver.cdp.evaluate(readPanel, PREVIEW);
  if (!lowPanel) throw new Error('the office panel was not found for the capture');
  if (lowPanel.previewCount !== 1 || lowPanel.previewCard !== 'executioner') {
    throw new Error(
      `expected one preview inside the Executioner card, got count=${lowPanel.previewCount} card=${lowPanel.previewCard}`
    );
  }
  if (!lowPanel.previewVisible) throw new Error('the default sentence preview is not visible for the capture');
  if (lowPanel.previewText !== previewText(LOW.name, 72, 20)) {
    throw new Error(`unexpected default preview text: "${lowPanel.previewText}"`);
  }
  if (lowPanel.previewStrong !== '+72 DA') {
    throw new Error(`unexpected default purse emphasis: "${lowPanel.previewStrong}"`);
  }
  if (lowPanel.selectValue !== LOW.id) throw new Error(`unexpected default subject: ${lowPanel.selectValue}`);
  if (lowPanel.cardCount !== 5) throw new Error(`expected five office cards, got ${lowPanel.cardCount}`);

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
    const clip = await driver.cdp.evaluate((previewSel) => {
      const panel = document.querySelector('[data-testid="office-practices"]');
      const rect = panel.getBoundingClientRect();
      const preview = panel.querySelector(previewSel);
      const previewRect = preview?.getBoundingClientRect();
      return {
        x: 0,
        y: Math.max(0, Math.floor(rect.top + window.scrollY) - 8),
        width: 1440,
        height: Math.ceil(rect.height) + 16,
        panelTop: Math.round(rect.top),
        panelBottom: Math.ceil(rect.bottom),
        innerHeight: window.innerHeight,
        previewText: (preview?.textContent || '').replace(/\s+/g, ' ').trim(),
        previewVisible: Boolean(preview && preview.getClientRects().length),
        previewInViewport: Boolean(
          previewRect &&
            previewRect.width > 0 &&
            previewRect.top >= 0 &&
            previewRect.bottom <= window.innerHeight
        ),
        cardCount: panel.querySelectorAll('article[data-office-practice]').length,
      };
    }, PREVIEW);
    if (!clip.previewVisible || !clip.previewInViewport) {
      throw new Error(`${label}: the sentence preview is not visible in the capture: ${JSON.stringify(clip)}`);
    }
    if (clip.panelBottom > clip.innerHeight) {
      throw new Error(
        `${label}: panel bottom ${clip.panelBottom} exceeds the ${clip.innerHeight}px viewport after resize`
      );
    }
    if (clip.cardCount !== 5) throw new Error(`${label}: expected five office cards, got ${clip.cardCount}`);
    return clip;
  };

  // --- Screenshot 1: default prisoner (intel 20) → +72 DA --------------------
  const lowClip = await capturePanel('wave26 default');
  const lowPng = await driver.cdp.captureScreenshot(lowClip);
  await mkdir(OUT_DIR, { recursive: true });
  await writeFile(OUT_LOW, lowPng);
  console.log(
    `[capture] saved ${path.relative(REPO_ROOT, OUT_LOW)} (${lowPng.length} bytes, ${lowClip.width}x${lowClip.height}, preview="${lowClip.previewText}")`
  );

  // --- Choose the intel-100 prisoner through React's real onChange path ------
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
  if (!changed.ok) throw new Error(`could not choose the intel-100 prisoner: ${changed.reason}`);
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
    'the sentence preview did not re-price for the intel-100 prisoner',
    [SELECTOR, PREVIEW, { value: HIGH.id, text: previewText(HIGH.name, 160, 100) }]
  );

  const highPanel = await driver.cdp.evaluate(readPanel, PREVIEW);
  if (!highPanel) throw new Error('the office panel was not found after switching subjects');
  if (highPanel.previewText !== previewText(HIGH.name, 160, 100)) {
    throw new Error(`unexpected intel-100 preview text: "${highPanel.previewText}"`);
  }
  if (highPanel.previewStrong !== '+160 DA') {
    throw new Error(`unexpected intel-100 purse emphasis: "${highPanel.previewStrong}"`);
  }
  if (highPanel.selectValue !== HIGH.id) throw new Error(`unexpected chosen subject: ${highPanel.selectValue}`);
  if (highPanel.previewCount !== 1) throw new Error(`expected one preview after switching, got ${highPanel.previewCount}`);

  // --- Screenshot 2: chosen prisoner (intel 100) → +160 DA -------------------
  const highClip = await capturePanel('wave26 intel 100');
  const highPng = await driver.cdp.captureScreenshot(highClip);
  await writeFile(OUT_HIGH, highPng);
  console.log(
    `[capture] saved ${path.relative(REPO_ROOT, OUT_HIGH)} (${highPng.length} bytes, ${highClip.width}x${highClip.height}, preview="${highClip.previewText}")`
  );

  await driver.clearErrorsAndAssertClean('capture-wave26-office-executioner');
} finally {
  await driver.close();
}
