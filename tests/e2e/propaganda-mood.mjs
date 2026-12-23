#!/usr/bin/env node
/**
 * Focused E2E proof for Wave 22 / W2-PROP-01 + Wave 89 / W2-PROP-02 — the city answers power.
 *
 * A Hegemon campaign opens the War Table's Covert tab and proves:
 *   - every propaganda button shows its DA price on the label, and all eight
 *     `PROPAGANDA_TECHNIQUES` are offered for the domestic citizenry;
 *   - the engine's real receipt is toasted and written into the newest-first
 *     "Broadcast receipts" log (not only into state);
 *   - a domestic White broadcast buys its table's Dominance / State Control and
 *     White belief (trust up, resentment down); a domestic Black broadcast
 *     leaves its own summary/receipt and its own belief vector (fear up,
 *     trust down against White);
 *   - every expected total below is read from `DOMESTIC_PROPAGANDA_EFFECTS`
 *     (via tsx), not kept as a literal copy;
 *   - a 20 DA treasury (seeded through the real autosave, then resumed with
 *     Quick Resume) disables every unaffordable craft with an honest
 *     "Requires N DA" title instead of letting the click fail silently.
 *
 * Usage:
 *   E2E_CHROME_NO_SANDBOX=1 node tests/e2e/propaganda-mood.mjs
 *   PROPAGANDA_E2E_BUILD=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/propaganda-mood.mjs
 */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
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

/**
 * Wave 89 — the domestic effects table is the single source for every expected
 * total and every expected receipt sentence. Reading it through tsx keeps the
 * E2E free of copied `+N State Control` numbers.
 */
function readDomesticEffects() {
  const probe = [
    "import { DOMESTIC_PROPAGANDA_EFFECTS, PROPAGANDA_TECHNIQUES, domesticPropagandaSummary } from './src/game/propagandaEngine';",
    'const effects = DOMESTIC_PROPAGANDA_EFFECTS;',
    'const techniques = PROPAGANDA_TECHNIQUES.map((t) => ({ id: t.id, name: t.name, kind: t.kind, costDinarii: t.costDinarii }));',
    'const summaries = Object.fromEntries(PROPAGANDA_TECHNIQUES.map((t) => [t.id, domesticPropagandaSummary(t.name, effects[t.kind])]));',
    'console.log(JSON.stringify({ effects, techniques, summaries }));',
  ].join('\n');
  const proc = spawnSync(path.join(REPO_ROOT, 'node_modules', '.bin', 'tsx'), ['-e', probe], {
    cwd: REPO_ROOT,
    encoding: 'utf8',
  });
  if (proc.status !== 0) {
    throw new Error(`cannot read DOMESTIC_PROPAGANDA_EFFECTS from the engine: ${proc.stderr || proc.stdout}`);
  }
  return JSON.parse(proc.stdout.trim());
}

const TABLE = readDomesticEffects();
const WHITE_TECH = TABLE.techniques.find((tech) => tech.id === 'white_propaganda');
const BLACK_TECH = TABLE.techniques.find((tech) => tech.id === 'black_propaganda');
assert.ok(WHITE_TECH && BLACK_TECH, 'the engine must expose White and Black techniques');
const WHITE_EFFECT = TABLE.effects[WHITE_TECH.kind];
const BLACK_EFFECT = TABLE.effects[BLACK_TECH.kind];
const WHITE_SUMMARY = TABLE.summaries.white_propaganda;
const BLACK_SUMMARY = TABLE.summaries.black_propaganda;
const WHITE_BELIEF = WHITE_EFFECT.belief;
const BLACK_BELIEF = BLACK_EFFECT.belief;
const BELIEF_AFTER_WHITE = { ...WHITE_BELIEF };
const BELIEF_AFTER_BLACK = {
  trust: WHITE_BELIEF.trust + BLACK_BELIEF.trust,
  fear: WHITE_BELIEF.fear + BLACK_BELIEF.fear,
  resentment: WHITE_BELIEF.resentment + BLACK_BELIEF.resentment,
};
/** The legacy white selector is kept; the other seven follow the tech id. */
const domesticTestId = (tech) =>
  tech.id === 'white_propaganda' ? 'propaganda-domestic-white' : `propaganda-domestic-${tech.id}`;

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
        '[data-testid^="propaganda-nation-"], [data-testid^="propaganda-rival-"], [data-testid^="propaganda-domestic-"]'
      )
    ).filter(visible);
    const receipts = Array.from(document.querySelectorAll('[data-testid="propaganda-receipt"]'))
      .filter(visible)
      .map((li) => (li.textContent || '').replace(/\s+/g, ' ').trim());
    const buttons = techButtons.map((b) => ({
      id: b.getAttribute('data-testid'),
      technique: b.getAttribute('data-technique'),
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

const readAutosaveCampaign = () =>
  driver.cdp.evaluate(
    (key) => JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign,
    SAVE_STORAGE_KEY
  );

/**
 * Wave 89 — the domestic block now carries eight crafts plus the receipts, so
 * centring the taller section would push the State Control meter out of frame.
 * Frame it from its heading instead: heading, meter, all eight crafted buttons.
 */
const framePropagandaSection = () =>
  driver.cdp.evaluate(() => {
    const section = document.querySelector('[data-testid="propaganda-section"]');
    if (!section) return null;
    window.scrollTo(0, Math.max(0, section.getBoundingClientRect().top + window.scrollY - 48));
    return {
      scrollY: window.scrollY,
      sectionHeight: Math.round(section.getBoundingClientRect().height),
      stateControlTop: Math.round(
        document.querySelector('[data-testid="propaganda-state-control"]')?.getBoundingClientRect().top ?? -1
      ),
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

  const before = await readVisiblePropaganda();
  assert.equal(before.sectionVisible, true, 'Propaganda & State Control is not visible');
  assert.ok(
    before.buttons.length >= TABLE.techniques.length * 3,
    `expected nation + rival + domestic buttons, got ${before.buttons.length}`
  );
  for (const button of before.buttons) {
    assert.match(button.label, /· \d+ DA$/, `propaganda button ${button.id} does not show its DA cost: "${button.label}"`);
  }

  // Wave 89 — the domestic target offers all eight crafts, each priced and
  // disabled by the same affordability rule as the foreign menus.
  const domesticButtons = before.buttons.filter((b) => b.id.startsWith('propaganda-domestic-'));
  assert.equal(domesticButtons.length, TABLE.techniques.length, 'all eight domestic crafts must render');
  assert.equal(
    new Set(domesticButtons.map((b) => b.id)).size,
    TABLE.techniques.length,
    'each domestic craft must have its own button'
  );
  for (const tech of TABLE.techniques) {
    const button = domesticButtons.find((b) => b.id === domesticTestId(tech));
    assert.ok(button, `missing domestic control for ${tech.id} (expected ${domesticTestId(tech)})`);
    assert.equal(button.technique, tech.id, `${tech.id} domestic button must name its technique`);
    assert.equal(button.label, `${tech.name} · ${tech.costDinarii} DA`, `${tech.id} must show its table price`);
    assert.equal(
      button.disabled,
      beforeDinarii < tech.costDinarii,
      `${tech.id} must disable exactly when the treasury is short`
    );
    if (!button.disabled) {
      assert.ok(button.title.length > 0, `${tech.id} must explain itself when enabled`);
    }
  }
  const white = before.buttons.find((b) => b.id === 'propaganda-nation-white_propaganda');
  const memetic = before.buttons.find((b) => b.id === 'propaganda-nation-memetic_warfare');
  const domestic = domesticButtons.find((b) => b.id === 'propaganda-domestic-white');
  assert.ok(white && white.label === `White Propaganda · ${WHITE_TECH.costDinarii} DA`, 'the White Propaganda button must show its table price');
  assert.ok(memetic && memetic.label === `Memetic Warfare · ${TABLE.techniques.find((t) => t.id === 'memetic_warfare').costDinarii} DA`, 'the Memetic Warfare button must show its table price');
  assert.ok(domestic && domestic.label === `White Propaganda · ${WHITE_TECH.costDinarii} DA`, 'the domestic White button must show its table price');
  assert.equal(white.disabled, false, 'White Propaganda should be affordable at the starting treasury');
  assert.equal(memetic.disabled, false, 'Memetic Warfare should be affordable at the starting treasury');
  assert.equal(domestic.disabled, false, 'domestic White should be affordable at the starting treasury');
  const beforeControl = Number.parseInt(before.stateControl, 10);
  assert.ok(Number.isFinite(beforeControl), `unexpected starting State Control: ${before.stateControl}`);
  const expectedAfterWhiteControl = `${Math.min(100, beforeControl + WHITE_EFFECT.stateControl)}/100`;
  const expectedAfterBlackControl = `${Math.min(100, beforeControl + WHITE_EFFECT.stateControl + BLACK_EFFECT.stateControl)}/100`;
  assert.equal(before.receipts.length, 0, 'a fresh War Table should have no receipts yet');

  // 1) Domestic White: real spend, real toast, real receipt, real belief.
  await driver.clickSelector('[data-testid="propaganda-domestic-white"]');
  await driver.waitFor(
    (summary) => {
      const toast = document.querySelector('[role="status"][aria-live="polite"]');
      return (toast?.textContent || '').replace(/\s+/g, ' ').includes(summary);
    },
    6000,
    40,
    `successful domestic White did not toast the engine summary (${WHITE_SUMMARY})`,
    [WHITE_SUMMARY]
  );
  await driver.waitFor(() => document.querySelectorAll('[data-testid="propaganda-receipt"]').length >= 1, 4000, 40, 'first receipt row missing');
  const afterDomestic = await readVisiblePropaganda();
  assert.equal(
    afterDomestic.stateControl,
    expectedAfterWhiteControl,
    'domestic White should raise State Control by DOMESTIC_PROPAGANDA_EFFECTS.white.stateControl (clamped at 100)'
  );
  assert.ok(afterDomestic.receipts[0].includes('White Propaganda → Atlantis'), `newest receipt should name White Propaganda → Atlantis: ${afterDomestic.receipts[0]}`);
  assert.ok(afterDomestic.receipts[0].includes(WHITE_SUMMARY), 'receipt should carry the engine summary, belief clause included');
  assert.ok(afterDomestic.toast.includes(WHITE_SUMMARY), 'the success toast should be visible');
  await driver.waitFor(
    (key) => {
      try {
        return JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign?.propagandaCampaigns?.length >= 1;
      } catch {
        return false;
      }
    },
    6000,
    100,
    'the autosave never recorded the domestic White broadcast',
    [SAVE_STORAGE_KEY]
  );
  const afterWhiteSave = await readAutosaveCampaign();
  assert.deepEqual(afterWhiteSave.propagandaBelief, BELIEF_AFTER_WHITE, 'domestic White writes its belief vector');
  await closeDeedCinematic();

  // 2) The dark craft: one Black click yields its own summary/receipt and its
  //    own belief vector — fear bought, trust spent.
  const blackButtonId = domesticTestId(BLACK_TECH);
  await driver.clickSelector(`[data-testid="${blackButtonId}"]`);
  await driver.waitFor(
    (summary) => {
      const toast = document.querySelector('[role="status"][aria-live="polite"]');
      return (toast?.textContent || '').replace(/\s+/g, ' ').includes(summary);
    },
    6000,
    40,
    `successful domestic Black did not toast its own engine summary (${BLACK_SUMMARY})`,
    [BLACK_SUMMARY]
  );
  await driver.waitFor(() => document.querySelectorAll('[data-testid="propaganda-receipt"]').length >= 2, 4000, 40, 'second receipt row missing');
  const afterBlack = await readVisiblePropaganda();
  assert.notEqual(BLACK_SUMMARY, WHITE_SUMMARY, 'a dark craft has its own receipt sentence');
  assert.equal(
    afterBlack.stateControl,
    expectedAfterBlackControl,
    'domestic Black should add its own State Control tier from the table'
  );
  assert.ok(afterBlack.receipts[0].includes('Black Propaganda → Atlantis'), `newest receipt should name Black Propaganda → Atlantis: ${afterBlack.receipts[0]}`);
  assert.ok(afterBlack.receipts[0].includes(BLACK_SUMMARY), 'Black receipt should carry the Black engine summary');
  assert.ok(!afterBlack.receipts[0].includes(WHITE_SUMMARY), 'Black receipt must not repeat the White summary');
  assert.ok(afterBlack.toast.includes(BLACK_SUMMARY), 'the Black success toast should be visible');
  assert.ok(afterBlack.receipts[1].includes(WHITE_SUMMARY), 'the earlier White receipt must remain');
  await driver.waitFor(
    (key) => {
      try {
        return JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign?.propagandaCampaigns?.length >= 2;
      } catch {
        return false;
      }
    },
    6000,
    100,
    'the autosave never recorded the domestic Black broadcast',
    [SAVE_STORAGE_KEY]
  );
  const afterBlackSave = await readAutosaveCampaign();
  assert.deepEqual(afterBlackSave.propagandaBelief, BELIEF_AFTER_BLACK, 'domestic Black accumulates its belief on White\'s');
  assert.ok(BELIEF_AFTER_BLACK.fear > BELIEF_AFTER_WHITE.fear, 'Black buys fear over White');
  assert.ok(BELIEF_AFTER_BLACK.trust < BELIEF_AFTER_WHITE.trust, 'Black spends trust against White');
  await closeDeedCinematic();

  // 3) A foreign broadcast: the other target kind also toasts and leaves a receipt.
  await driver.clickSelector('[data-testid="propaganda-nation-white_propaganda"]');
  await driver.waitFor(
    () => /Spreading white propaganda through .+ \(\+12 doctrine, -6 stability\)/.test(document.querySelector('[role="status"][aria-live="polite"]')?.textContent || ''),
    6000,
    40,
    'successful foreign propaganda did not toast the engine summary'
  );
  await driver.waitFor(() => document.querySelectorAll('[data-testid="propaganda-receipt"]').length >= 3, 4000, 40, 'third receipt row missing');
  const afterNation = await readVisiblePropaganda();
  assert.ok(afterNation.receipts[0].includes('White Propaganda →'), `newest receipt should be the foreign broadcast: ${afterNation.receipts[0]}`);
  assert.ok(!afterNation.receipts[0].includes('→ Atlantis'), 'the nation receipt must not pretend to be domestic');
  await closeDeedCinematic();
  const moodFrame = await framePropagandaSection();
  assert.ok(moodFrame && moodFrame.stateControlTop > 0, 'the State Control meter must be in frame for the mood capture');
  await sleep(350);
  await writeFile(MOOD_SHOT, await driver.cdp.captureScreenshot());

  // 4) Seed a nearly-empty treasury from the real autosave and resume it.
  //    Each broadcast brands its actor and opens a full Censor's Ledger
  //    chamber; too many in one page make the headless GPU wedge (the same
  //    W2-DOMUS-GPU-01 family as the Domus chambers). Seeding 20 DA via the
  //    autosave proves the same disabled/price branch without another WebGL
  //    theatre in one page.
  await driver.waitFor(
    (key) => {
      try {
        const camp = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
        return Array.isArray(camp?.propagandaCampaigns) && camp.propagandaCampaigns.length >= 3;
      } catch {
        return false;
      }
    },
    8000,
    100,
    'the autosave never caught up with all three broadcasts',
    [SAVE_STORAGE_KEY]
  );
  const archiveRaw = await driver.cdp.evaluate((key) => localStorage.getItem(key), SAVE_STORAGE_KEY);
  assert.ok(archiveRaw, 'an autosave archive should exist before the low-treasury reseed');
  const archive = JSON.parse(archiveRaw);
  const archiveCampaign = archive?.autosave?.payload?.campaign;
  assert.ok(archiveCampaign, 'the autosave should carry a campaign payload');
  const spentOnBroadcasts =
    WHITE_TECH.costDinarii + BLACK_TECH.costDinarii + WHITE_TECH.costDinarii;
  assert.equal(
    archiveCampaign.dinarii,
    beforeDinarii - spentOnBroadcasts,
    'the archive should have spent exactly the three table-priced domestic/foreign broadcasts'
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
  const brokeDomestic = broke.buttons.filter((b) => b.id.startsWith('propaganda-domestic-'));
  assert.equal(brokeWhite?.disabled, true, 'White Propaganda must be disabled at 20 DA');
  assert.equal(brokeMemetic?.disabled, true, 'Memetic Warfare must be disabled at 20 DA');
  assert.equal(brokeWhite?.title, `Requires ${WHITE_TECH.costDinarii} DA`);
  assert.equal(brokeMemetic?.title, `Requires ${TABLE.techniques.find((t) => t.id === 'memetic_warfare').costDinarii} DA`);
  assert.equal(brokeDomestic.length, TABLE.techniques.length, 'the resumed War Table must still offer all eight domestic crafts');
  for (const tech of TABLE.techniques) {
    const button = brokeDomestic.find((b) => b.id === domesticTestId(tech));
    assert.equal(button?.disabled, true, `${tech.name} (${tech.costDinarii} DA) must be disabled at 20 DA`);
    assert.equal(button?.title, `Requires ${tech.costDinarii} DA`, `${tech.name} must give its honest short-treasury title`);
    assert.equal(button?.label, `${tech.name} · ${tech.costDinarii} DA`, `${tech.name} must keep its table price`);
  }
  assert.equal(broke.receipts.length, 3, `receipt log should still show both broadcasts, got ${broke.receipts.length}`);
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
  const brokeFrame = await framePropagandaSection();
  assert.ok(brokeFrame && brokeFrame.stateControlTop > 0, 'the State Control meter must be in frame for the broke capture');
  await sleep(500);
  await writeFile(BROKE_SHOT, await driver.cdp.captureScreenshot());

  // 5) Back in the 3D city: the same HUD now speaks the changed mood.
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
  assert.notEqual(afterMood.text, initialMood.text, 'the 3D city mood line should reflect the domestic broadcasts');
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
        startingDinarii: beforeDinarii,
        startingStateControl: before.stateControl,
        stateControlAfterWhite: afterDomestic.stateControl,
        stateControlAfterBlack: afterBlack.stateControl,
        whiteSummary: WHITE_SUMMARY,
        blackSummary: BLACK_SUMMARY,
        whiteBelief: BELIEF_AFTER_WHITE,
        blackBelief: BELIEF_AFTER_BLACK,
        priceLabels: before.buttons.map((b) => b.label),
        firstReceipt: afterDomestic.receipts[0],
        blackReceipt: afterBlack.receipts[0],
        latestReceipt: afterNation.receipts[0],
        domesticLabels: domesticButtons.map((b) => b.label),
        frame: { mood: moodFrame, broke: brokeFrame },
        broke: {
          whiteDisabled: brokeWhite?.disabled,
          memeticDisabled: brokeMemetic?.disabled,
          domesticDisabled: brokeDomestic.every((b) => b.disabled),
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
