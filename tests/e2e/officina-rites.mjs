#!/usr/bin/env node
/**
 * Focused E2E for Wave 2's two new in-world systems:
 *   • Officina Generis — Magister GLB, Bloodline Ledger dossier / pickable
 *   • The Three Dark Verbs — Broker's Scale proximity and a real Gutter's Cut
 *
 * Uses the real client at the citizen stage. No engine state is forged beyond
 * AppDriver's standard stage unlock.
 *
 *   E2E_CHROME_NO_SANDBOX=1 node tests/e2e/officina-rites.mjs
 */
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, WORLD_CANVAS_SELECTOR, sleep } from './app-driver.mjs';
import { openWorldTravel } from './world-travel.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT_DIR = path.join(REPO_ROOT, 'docs', 'screenshots');
const OFFICINA_SHOT = path.join(OUT_DIR, 'officina-generis-live.png');
const RITES_SHOT = path.join(OUT_DIR, 'dark-rites-live.png');
const SAVE_KEY = 'lex_atlantis_imperium_slots_v2';

const driver = await AppDriver.start({
  build: process.env.CIVIC_E2E_BUILD === '1',
  swiftshader: process.env.SWIFTSHADER === '1',
});

try {
  await driver.resetAndBoot('?autostart=1', { unlockStage: 'citizen' });
  await sleep(400);
  await driver.clickNavTab(/^3D Imperium$/i);
  await driver.waitFor(
    () => Boolean(document.querySelector('[data-testid="world3d-view"]')),
    8000,
    40,
    'The 3D world did not mount for the Officina/rites proof',
  );
  await sleep(700);

  // Frame the Doctrinal Offices row, then open the Eugenecist pavilion.
  await openWorldTravel(driver);
  const clickedOffices = await driver.cdp.evaluate(() => {
    const button = Array.from(document.querySelectorAll('button')).find((candidate) =>
      /^Doctrinal Offices$/i.test((candidate.textContent || '').replace(/\s+/g, ' ').trim()),
    );
    if (!button) return false;
    button.click();
    return true;
  });
  assert.equal(clickedOffices, true, 'Doctrinal Offices landmark was not found');
  await sleep(1000);
  await driver.waitFor(
    () => Boolean(document.querySelector('[data-testid="world3d-office-chip-eugenicist"]')),
    5000,
    40,
    'Eugenicist office chip did not mount',
  );

  const clickedEugenicist = await driver.cdp.evaluate(() => {
    const chip = document.querySelector('[data-testid="world3d-office-chip-eugenicist"]');
    if (!chip) return false;
    chip.click();
    return true;
  });
  assert.equal(clickedEugenicist, true, 'Eugenicist office chip was not clickable');
  await driver.waitFor(
    () => Boolean(document.querySelector('[data-testid="world3d-open-bloodline-ledger"]')),
    5000,
    35,
    'The Eugenecist dossier did not expose the Bloodline Ledger button',
  );

  await driver.waitFor(
    () => performance.getEntriesByType('resource').some((entry) => entry.name.includes('magister_generis.glb')),
    10000,
    50,
    'The Magister Generis GLB was not requested',
  );
  await driver.waitFor(
    () => Boolean(document.querySelector('[data-magister-loaded="1"]')),
    8000,
    50,
    'The Magister Generis GLB did not finish loading into the scene',
  );
  const magisterEntry = await driver.cdp.evaluate(() =>
    performance.getEntriesByType('resource')
      .filter((entry) => entry.name.includes('magister_generis.glb'))
      .map((entry) => ({ name: entry.name, transferSize: entry.transferSize })),
  );
  assert.ok(
    magisterEntry.length > 0 && magisterEntry[0].transferSize > 100_000,
    'The Magister Generis GLB must load as a real payload',
  );

  await driver.cdp.evaluate(() => {
    document.querySelector('[data-testid="world3d-open-bloodline-ledger"]')?.click();
  });
  await sleep(700);
  const ledger = await driver.cdp.evaluate(() => {
    const dossier = document.querySelector('[data-testid="world3d-dossier"]');
    const lines = Array.from(document.querySelectorAll('[data-testid^="bloodline-ledger-line-"]'));
    return {
      entityId: dossier?.getAttribute('data-entity-id') || '',
      lineCount: lines.length,
      lines: lines.map((line) => (line.textContent || '').replace(/\s+/g, ' ').trim()),
      text: (dossier?.innerText || '').replace(/\s+/g, ' ').trim(),
    };
  });
  assert.equal(ledger.entityId, 'entity_bloodline_ledger', 'The Eugenicist Ledger button must select entity_bloodline_ledger');
  assert.ok(ledger.lineCount >= 1 && ledger.lineCount <= 5, `The ledger shows 1–5 lines (got ${ledger.lineCount})`);
  assert.match(ledger.text, /Trait Standard/i, 'The Bloodline Ledger shows the Trait Standard');
  assert.match(ledger.text, /Struck|Heirs|Stock|Vats/i, 'The Bloodline Ledger shows live heir/stock/vat lines');
  assert.ok(
    ledger.lines.some((line) => /FIT|UNFIT|no heirs|Trait Standard/i.test(line)),
    'The ledger lines include a verdict or standard line',
  );

  await mkdir(OUT_DIR, { recursive: true });
  // Let the 4.2 s "Loaded" autosave toast clear, then shoot the top of the page.
  await sleep(1600);
  await driver.cdp.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await sleep(400);
  const topShot = await driver.cdp.send(
    'Page.captureScreenshot',
    { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: 1440, height: 1260, scale: 1 } },
    15000,
  );
  await writeFile(OFFICINA_SHOT, Buffer.from(topShot.data, 'base64'));

  // ── The Gutter's Cut at the Broker's Scale ──
  const clickedScale = await driver.cdp.evaluate(() => {
    const button = Array.from(document.querySelectorAll('[data-testid="world3d-dossier"] button')).find((candidate) =>
      /The Broker's Scale/i.test((candidate.textContent || '').replace(/\s+/g, ' ').trim()),
    );
    if (!button) return false;
    button.click();
    return true;
  });
  assert.equal(clickedScale, true, 'The Broker’s Scale was not in the roster');
  const brokerDossierId = await driver.cdp.evaluate(
    () => document.querySelector('[data-testid="world3d-dossier"]')?.getAttribute('data-entity-id') || '',
  );
  assert.equal(brokerDossierId, 'entity_brokers_scale', 'The Broker’s Scale roster entry must select entity_brokers_scale');
  await driver.waitFor(
    () => Boolean(document.querySelector('[data-testid="world3d-rite-gutter"]')),
    5000,
    35,
    'The Gutter’s Cut panel did not mount at the Broker’s Scale',
  );
  const gutterBefore = await driver.cdp.evaluate(() => {
    const root = document.querySelector('[data-testid="world3d-rite-gutter"]');
    return {
      text: (root?.innerText || '').replace(/\s+/g, ' ').trim(),
      status: root?.getAttribute('data-status') || '',
      actionDisabled: Boolean(document.querySelector('[data-testid="world3d-rite-gutter-action"]')?.hasAttribute('disabled')),
    };
  });
  assert.match(gutterBefore.text, /The Gutter's Cut/i);
  assert.equal(gutterBefore.status, 'ready', 'A fresh citizen campaign should have a ready Gutter’s Cut offer');
  assert.equal(gutterBefore.actionDisabled, false, 'The Gutter’s Cut action should be enabled');

  const dinariiBefore = await driver.cdp.evaluate((key) => {
    try {
      return Number(JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign?.dinarii ?? NaN);
    } catch {
      return NaN;
    }
  }, SAVE_KEY);

  await driver.cdp.evaluate(() => {
    document
      .querySelector('[data-testid="world3d-rite-gutter"]')
      ?.scrollIntoView({ behavior: 'instant', block: 'center' });
  });
  await sleep(400);
  const ritesShot = await driver.cdp.captureScreenshot();
  await writeFile(RITES_SHOT, ritesShot);

  await driver.cdp.evaluate(() => {
    document.querySelector('[data-testid="world3d-rite-gutter-action"]')?.click();
  });
  await driver.waitFor(
    () => (document.querySelector('[data-testid="world3d-rite-feedback"]')?.textContent || '').trim().length > 12,
    5000,
    40,
    'The Gutter’s Cut did not produce feedback',
  );
  await sleep(1300);
  const afterCut = await driver.cdp.evaluate((key) => {
    const feedback = (document.querySelector('[data-testid="world3d-rite-feedback"]')?.textContent || '').replace(/\s+/g, ' ').trim();
    let camp = null;
    try {
      camp = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign ?? null;
    } catch {
      camp = null;
    }
    return {
      feedback,
      dinarii: Number(camp?.dinarii ?? NaN),
      lastDuty: camp?.civicRole?.lastResult?.dutyId || '',
      lastLabel: camp?.civicRole?.lastResult?.label || '',
    };
  }, SAVE_KEY);
  assert.ok(afterCut.feedback.length > 12, 'The cut should echo an in-world result');
  assert.equal(afterCut.lastDuty, 'citizen-water-rota', 'The Gutter’s Cut should seal The Water Rota via its corrupt choice');
  assert.match(afterCut.lastLabel, /broker|Sell your turn/i, "The sealed result should be the broker's choice");
  if (Number.isFinite(dinariiBefore) && Number.isFinite(afterCut.dinarii)) {
    assert.ok(afterCut.dinarii >= dinariiBefore + 5, `The cut should pay the +6 DA offer (before ${dinariiBefore}, after ${afterCut.dinarii})`);
  }

  await driver.clearErrorsAndAssertClean('officina-rites');
  console.log(
    JSON.stringify(
      {
        ok: true,
        ledger: { entityId: ledger.entityId, lineCount: ledger.lineCount, lines: ledger.lines },
        gutter: {
          before: gutterBefore.text.slice(0, 220),
          feedback: afterCut.feedback,
          lastDuty: afterCut.lastDuty,
          lastLabel: afterCut.lastLabel,
          dinariiBefore,
          dinariiAfter: afterCut.dinarii,
        },
        magisterGlb: magisterEntry,
        screenshots: { officina: OFFICINA_SHOT, rites: RITES_SHOT },
      },
      null,
      2,
    ),
  );
} finally {
  await driver.close();
}
