#!/usr/bin/env node
/**
 * Focused E2E proof for Wave 22 / W2-PROP-01 — the city answers power.
 *
 * A Hegemon campaign opens the War Table's Covert tab and proves:
 *   - every propaganda button shows its DA price on the label;
 *   - the engine's real receipt is toasted and written into the newest-first
 *     "Broadcast receipts" log (not only into state);
 *   - a domestic broadcast changes State Control and the 3D world HUD's
 *     always-on `cityMoodLine`;
 *   - a 20 DA treasury (seeded through the real autosave, then resumed with
 *     Quick Resume) disables the 60 DA and 170 DA buttons with an honest
 *     "Requires N DA" title instead of letting the click fail silently.
 *
 * Usage:
 *   E2E_CHROME_NO_SANDBOX=1 node tests/e2e/propaganda-mood.mjs
 *   PROPAGANDA_E2E_BUILD=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/propaganda-mood.mjs
 */
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, sleep } from './app-driver.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT_DIR = path.join(REPO_ROOT, 'docs', 'screenshots');
const MOOD_SHOT = path.join(OUT_DIR, 'propaganda-mood-live.png');
const BROKE_SHOT = path.join(OUT_DIR, 'propaganda-broke-live.png');
const HUD_SHOT = path.join(OUT_DIR, 'propaganda-mood-hud-live.png');
const SAVE_STORAGE_KEY = 'lex_atlantis_imperium_slots_v2';

const driver = await AppDriver.start({
  build: process.env.PROPAGANDA_E2E_BUILD === '1',
  swiftshader: process.env.SWIFTSHADER === '1',
});

const readVisiblePropaganda = () =>
  driver.cdp.evaluate(() => {
    const visible = (el) => Boolean(el && el.offsetParent !== null);
    const section = document.querySelector('[data-testid="propaganda-section"]');
    const text = (sel) => (document.querySelector(sel)?.textContent || '').trim();
    const techButtons = Array.from(
      document.querySelectorAll(
        '[data-testid^="propaganda-nation-"], [data-testid^="propaganda-rival-"], [data-testid="propaganda-domestic-white"]'
      )
    ).filter(visible);
    const receipts = Array.from(document.querySelectorAll('[data-testid="propaganda-receipt"]'))
      .filter(visible)
      .map((li) => (li.textContent || '').replace(/\s+/g, ' ').trim());
    const buttons = techButtons.map((b) => ({
      id: b.getAttribute('data-testid'),
      label: (b.textContent || '').replace(/\s+/g, ' ').trim(),
      disabled: b.disabled,
      title: b.getAttribute('title') || '',
    }));
    const toast = document.querySelector('[role="status"][aria-live="polite"]');
    return {
      sectionVisible: Boolean(section && section.offsetParent !== null),
      stateControl: text('[data-testid="propaganda-state-control"]'),
      buttons,
      receipts,
      toast: (toast?.textContent || '').replace(/\s+/g, ' ').trim(),
    };
  });

const readMoodHud = () =>
  driver.cdp.evaluate(() => {
    const el = document.querySelector('[data-testid="world3d-city-mood"]');
    return {
      present: Boolean(el && el.offsetParent !== null),
      text: (el?.textContent || '').replace(/\s+/g, ' ').trim(),
    };
  });

/** A propaganda deed opens the Censor's Ledger; let it finish, then dismiss it. */
async function closeDeedCinematic() {
  await driver.waitFor(
    () => Boolean(document.querySelector('[data-testid="deed-cinematic"]')),
    8000,
    50,
    'the propaganda deed did not open the Censor\'s Ledger'
  );
  await driver.waitFor(
    () => {
      const close = document.querySelector('[data-testid="deed-cinematic-close"]');
      return Boolean(close && !close.disabled);
    },
    12000,
    80,
    'the Censor\'s Ledger Close button never unlocked'
  );
  await driver.clickSelector('[data-testid="deed-cinematic-close"]');
  await driver.waitFor(
    () => !document.querySelector('[data-testid="deed-cinematic"]'),
    5000,
    50,
    'the Censor\'s Ledger did not close'
  );
  await sleep(150);
}

try {
  await driver.resetAndBoot('?autostart=1');

  await driver.waitFor(
    () => {
      const el = document.querySelector('[data-testid="world3d-city-mood"]');
      return Boolean(el && el.offsetParent !== null && (el.textContent || '').trim().length > 0);
    },
    15000,
    50,
    'the 3D world HUD did not render the always-on city mood line'
  );
  const initialMood = await readMoodHud();
  assert.match(initialMood.text, /trust \d+ · fear \d+ · resentment \d+/, 'the boot mood line should be readable');

  await driver.clickNavTab(/^War Table$/i);
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="wartable-tab-covert"]')), 8000, 40, 'War Table Covert tab missing');
  await driver.clickSelector('[data-testid="wartable-tab-covert"]');
  await driver.waitFor(
    () => {
      const el = document.querySelector('[data-testid="propaganda-domestic-white"]');
      return Boolean(el && el.offsetParent !== null);
    },
    6000,
    40,
    'the Covert tab did not reveal Propaganda & State Control'
  );

  const before = await readVisiblePropaganda();
  assert.equal(before.sectionVisible, true, 'Propaganda & State Control is not visible');
  assert.ok(before.buttons.length >= 9, `expected nation + rival + domestic buttons, got ${before.buttons.length}`);
  for (const button of before.buttons) {
    assert.match(button.label, /· \d+ DA$/, `propaganda button ${button.id} does not show its DA cost: "${button.label}"`);
  }
  const white = before.buttons.find((b) => b.id === 'propaganda-nation-white_propaganda');
  const memetic = before.buttons.find((b) => b.id === 'propaganda-nation-memetic_warfare');
  const domestic = before.buttons.find((b) => b.id === 'propaganda-domestic-white');
  assert.ok(white && /^White Propaganda · 60 DA$/.test(white.label), 'the White Propaganda button must read "White Propaganda · 60 DA"');
  assert.ok(memetic && /^Memetic Warfare · 170 DA$/.test(memetic.label), 'the Memetic Warfare button must read "Memetic Warfare · 170 DA"');
  assert.ok(domestic && /^Domestic Broadcast · 60 DA$/.test(domestic.label), 'the domestic button must show its 60 DA cost');
  assert.equal(white.disabled, false, 'White Propaganda should be affordable at 600 DA');
  assert.equal(memetic.disabled, false, 'Memetic Warfare should be affordable at 600 DA');
  const beforeControl = Number.parseInt(before.stateControl, 10);
  assert.ok(Number.isFinite(beforeControl), `unexpected starting State Control: ${before.stateControl}`);
  const expectedControl = `${Math.min(100, beforeControl + 4)}/100`;
  assert.equal(before.receipts.length, 0, 'a fresh War Table should have no receipts yet');
  await driver.waitFor(
    (key) => {
      try {
        return Number.isFinite(JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign?.dinarii);
      } catch {
        return false;
      }
    },
    6000,
    100,
    'the autosave did not appear before the broadcasts',
    [SAVE_STORAGE_KEY]
  );
  const beforeDinarii = await driver.cdp.evaluate(
    (key) => JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign?.dinarii,
    SAVE_STORAGE_KEY
  );

  // 1) Domestic broadcast: real spend, real toast, real receipt, real HUD mood.
  await driver.clickSelector('[data-testid="propaganda-domestic-white"]');
  await driver.waitFor(
    () => {
      const toast = document.querySelector('[role="status"][aria-live="polite"]');
      return /White Propaganda broadcast across the Imperium \(\+3% Dominance, \+4 State Control\)/.test((toast?.textContent || '').replace(/\s+/g, ' '));
    },
    6000,
    40,
    'successful domestic propaganda did not toast the engine summary'
  );
  await driver.waitFor(() => document.querySelectorAll('[data-testid="propaganda-receipt"]').length >= 1, 4000, 40, 'first receipt row missing');
  const afterDomestic = await readVisiblePropaganda();
  assert.equal(afterDomestic.stateControl, expectedControl, 'domestic propaganda should raise State Control by 4 (clamped at 100)');
  assert.ok(afterDomestic.receipts[0].includes('White Propaganda → Atlantis'), `newest receipt should name White Propaganda → Atlantis: ${afterDomestic.receipts[0]}`);
  assert.ok(afterDomestic.receipts[0].includes('+3% Dominance, +4 State Control'), 'receipt should carry the engine summary');
  assert.ok(afterDomestic.toast.includes('White Propaganda broadcast across the Imperium'), 'the success toast should be visible');
  await closeDeedCinematic();

  // 2) A foreign broadcast: the other target kind also toasts and leaves a receipt.
  await driver.clickSelector('[data-testid="propaganda-nation-white_propaganda"]');
  await driver.waitFor(
    () => /Spreading white propaganda through .+ \(\+12 doctrine, -6 stability\)/.test(document.querySelector('[role="status"][aria-live="polite"]')?.textContent || ''),
    6000,
    40,
    'successful foreign propaganda did not toast the engine summary'
  );
  await driver.waitFor(() => document.querySelectorAll('[data-testid="propaganda-receipt"]').length >= 2, 4000, 40, 'second receipt row missing');
  const afterNation = await readVisiblePropaganda();
  assert.ok(afterNation.receipts[0].includes('White Propaganda →'), `newest receipt should be the foreign broadcast: ${afterNation.receipts[0]}`);
  assert.ok(!afterNation.receipts[0].includes('→ Atlantis'), 'the nation receipt must not pretend to be domestic');
  await closeDeedCinematic();
  await driver.cdp.evaluate(() =>
    document.querySelector('[data-testid="propaganda-section"]')?.scrollIntoView({ block: 'center' })
  );
  await sleep(350);
  await writeFile(MOOD_SHOT, await driver.cdp.captureScreenshot());

  // 3) Seed a nearly-empty treasury from the real autosave and resume it.
  //    Each broadcast brands its actor and opens a full Censor's Ledger
  //    chamber; four more in the same page makes the headless GPU wedge (the
  //    same W2-DOMUS-GPU-01 family as the Domus chambers). Seeding 20 DA via
  //    the autosave proves the same disabled/price branch without a fifth
  //    WebGL theatre in one page.
  await driver.waitFor(
    (key) => {
      try {
        const camp = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
        return Array.isArray(camp?.propagandaCampaigns) && camp.propagandaCampaigns.length >= 2;
      } catch {
        return false;
      }
    },
    8000,
    100,
    'the autosave never caught up with both broadcasts',
    [SAVE_STORAGE_KEY]
  );
  const archiveRaw = await driver.cdp.evaluate((key) => localStorage.getItem(key), SAVE_STORAGE_KEY);
  assert.ok(archiveRaw, 'an autosave archive should exist before the low-treasury reseed');
  const archive = JSON.parse(archiveRaw);
  const archiveCampaign = archive?.autosave?.payload?.campaign;
  assert.ok(archiveCampaign, 'the autosave should carry a campaign payload');
  assert.equal(
    archiveCampaign.dinarii,
    beforeDinarii - 120,
    'the archive should have spent exactly two 60 DA broadcasts'
  );
  archiveCampaign.dinarii = 20;
  const reseededRaw = JSON.stringify(archive);
  await driver.relaunchBrowser();
  await driver.resetAndBoot('', { clearStorage: false });
  await driver.cdp.evaluate(
    (key, raw) => localStorage.setItem(key, raw),
    SAVE_STORAGE_KEY,
    reseededRaw
  );
  await driver.reload();
  await sleep(500);
  await driver.waitFor(
    () => Array.from(document.querySelectorAll('button')).some((button) => /^Quick Resume$/i.test((button.textContent || '').trim())),
    8000,
    60,
    'no Quick Resume button after the low-treasury relaunch'
  );
  await driver.clickButton(/^Quick Resume$/i);
  await sleep(1800);
  await driver.waitFor(
    () => Boolean(document.querySelector('nav[aria-label="Campaign Theaters"]')),
    10000,
    60,
    'the campaign navigation did not resume after Quick Resume'
  );
  await driver.clickNavTab(/War Table/i);
  await driver.waitFor(
    () => Boolean(document.querySelector('[data-testid="propaganda-section"]')),
    8000,
    60,
    'the War Table did not return after Quick Resume'
  );
  await driver.clickSelector('[data-testid="wartable-tab-covert"]');
  await sleep(300);
  const broke = await readVisiblePropaganda();
  assert.equal(broke.stateControl, afterNation.stateControl, 'the resumed city should keep the raised State Control');
  assert.equal(broke.buttons.length, afterNation.buttons.length, 'the resumed War Table should show the same propaganda buttons');
  const brokeWhite = broke.buttons.find((b) => b.id === 'propaganda-nation-white_propaganda');
  const brokeMemetic = broke.buttons.find((b) => b.id === 'propaganda-nation-memetic_warfare');
  const brokeDomestic = broke.buttons.find((b) => b.id === 'propaganda-domestic-white');
  assert.equal(brokeWhite?.disabled, true, 'White Propaganda (60 DA) must be disabled at 20 DA');
  assert.equal(brokeMemetic?.disabled, true, 'Memetic Warfare (170 DA) must be disabled at 20 DA');
  assert.equal(brokeDomestic?.disabled, true, 'Domestic Broadcast (60 DA) must be disabled at 20 DA');
  assert.equal(brokeWhite?.title, 'Requires 60 DA');
  assert.equal(brokeMemetic?.title, 'Requires 170 DA');
  assert.equal(broke.receipts.length, 2, `receipt log should still show both broadcasts, got ${broke.receipts.length}`);
  await driver
    .waitFor(
      () => {
        const toast = document.querySelector('[role="status"][aria-live="polite"]');
        return !/^(Resumed |Loaded )/.test((toast?.textContent || '').trim());
      },
      8000,
      100,
      'the Quick Resume toast did not clear before the low-treasury screenshot'
    )
    .catch(() => {});
  const beforeBrokeShot = await driver.cdp.evaluate(() => (document.querySelector('[data-testid="propaganda-section"]')?.scrollIntoView({ block: 'center' }), true));
  assert.equal(beforeBrokeShot, true);
  await sleep(500);
  await writeFile(BROKE_SHOT, await driver.cdp.captureScreenshot());

  // 4) Back in the 3D city: the same HUD now speaks the changed mood.
  await driver.clickNavTab(/3D Imperium/i);
  await driver.waitFor(
    () => {
      const el = document.querySelector('[data-testid="world3d-city-mood"]');
      return Boolean(el && el.offsetParent !== null && (el.textContent || '').trim().length > 0);
    },
    12000,
    50,
    'the 3D city HUD did not return after the war-table broadcast'
  );
  const afterMood = await readMoodHud();
  assert.notEqual(afterMood.text, initialMood.text, 'the 3D city mood line should reflect the domestic broadcast');
  assert.ok(
    afterMood.text !== '' && /trust \d+ · fear \d+ · resentment \d+/.test(afterMood.text),
    `the 3D HUD should keep speaking the numeric mood tally: ${afterMood.text}`
  );
  await driver.cdp.evaluate(() => document.querySelector('[data-testid="world3d-city-mood"]')?.scrollIntoView({ block: 'center' }));
  await sleep(450);
  await writeFile(HUD_SHOT, await driver.cdp.captureScreenshot());

  await driver.clearErrorsAndAssertClean('propaganda-mood');
  console.log(
    JSON.stringify(
      {
        ok: true,
        initialMood: initialMood.text,
        afterMood: afterMood.text,
        startingStateControl: before.stateControl,
        stateControlAfterDomestic: afterDomestic.stateControl,
        priceLabels: before.buttons.map((b) => b.label),
        firstReceipt: afterDomestic.receipts[0],
        latestReceipt: afterNation.receipts[0],
        broke: {
          whiteDisabled: brokeWhite?.disabled,
          memeticDisabled: brokeMemetic?.disabled,
          domesticDisabled: brokeDomestic?.disabled,
          whiteTitle: brokeWhite?.title,
          memeticTitle: brokeMemetic?.title,
          receiptsShown: broke.receipts.length,
        },
        screenshots: { mood: MOOD_SHOT, broke: BROKE_SHOT, hud: HUD_SHOT },
      },
      null,
      2
    )
  );
} finally {
  await driver.close().catch(() => {});
}
