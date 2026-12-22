#!/usr/bin/env node
/** Aether Eclipse overture: the title-screen cold open is explicit, full-viewport,
 * pausable, keyboard-safe, reduced-motion friendly, and never auto-starts a save. */
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, sleep } from './app-driver.mjs';
import { analyzePng } from './png-diff.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SHOTS = path.join(REPO_ROOT, 'docs', 'screenshots');
const OVERLAY = '[data-testid="aether-overture"]';
const TITLE_OPEN = '[data-testid="title-aether-overture-btn"]';
const HEADS = [
  'Night falls a second time.',
  "The sea keeps the city's accounts in light.",
  'The Aquila keeps its post.',
  'The heavens are silent. The lamps are not.',
  'The ledger is open.',
];
const IDS = ['signal', 'ledger', 'watcher', 'city', 'invitation'];

async function readState(driver) {
  return driver.cdp.evaluate(() => {
    const root = document.querySelector('[data-testid="aether-overture"]');
    if (!root) return null;
    const r = root.getBoundingClientRect();
    const selected = document.querySelector('[data-testid^="overture-step-"][aria-current="step"]');
    const progress = root.querySelector('[role="progressbar"]');
    const images = Array.from(root.querySelectorAll('img')).map((img) => ({
      src: img.getAttribute('src'), alt: img.alt, complete: img.complete, width: img.naturalWidth, height: img.naturalHeight,
    }));
    return {
      beat: Number(root.dataset.beat), id: root.dataset.beatId, paused: root.dataset.paused,
      finished: root.dataset.finished, reduced: root.dataset.reducedMotion,
      heading: document.getElementById('aether-overture-title')?.textContent ?? null,
      active: document.activeElement?.id || document.activeElement?.getAttribute('data-testid') || document.activeElement?.tagName,
      viewport: [window.innerWidth, window.innerHeight],
      rect: [r.x, r.y, r.width, r.height], position: getComputedStyle(root).position,
      bodyOverflow: document.body.style.overflow, bodyState: document.body.dataset.state,
      role: root.getAttribute('role'), modal: root.getAttribute('aria-modal'),
      labelledby: root.getAttribute('aria-labelledby'),
      progress: progress ? [progress.getAttribute('aria-valuemin'), progress.getAttribute('aria-valuenow'), progress.getAttribute('aria-valuemax')] : null,
      ariaCurrent: selected?.getAttribute('aria-label') || null,
      finale: Boolean(document.querySelector('[data-testid="overture-finale"]')),
      images, scrollWidth: document.documentElement.scrollWidth,
      artAnimation: getComputedStyle(root.querySelector('.aether-overture-art')).animationName,
      controlsVisible: Array.from(root.querySelectorAll('button')).filter((b) => {
        const s = getComputedStyle(b); const br = b.getBoundingClientRect();
        return s.display !== 'none' && s.visibility !== 'hidden' && br.width > 0 && br.height > 0;
      }).map((b) => { const br = b.getBoundingClientRect(); return { id: b.dataset.testid || b.getAttribute('aria-label') || b.textContent, x: br.x, y: br.y, right: br.right, bottom: br.bottom, width: br.width, height: br.height }; }),
    };
  });
}

async function openOverture(driver) {
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="title-aether-overture-btn"]')), 8000, 40, 'title overture button missing');
  assert.equal(await driver.cdp.evaluate(() => Boolean(document.querySelector('[data-testid="aether-overture"]'))), false, 'overture must never autoplay');
  await driver.clickSelector(TITLE_OPEN);
  await driver.waitFor(() => document.querySelector('[data-testid="aether-overture"]')?.dataset.beat === '0', 4000, 30, 'overture did not open at beat 0');
  await driver.waitFor(() => Array.from(document.querySelectorAll('[data-testid="aether-overture"] img')).every((img) => img.complete && img.naturalWidth > 0), 6000, 50, 'overture plate did not decode');
  await driver.cdp.evaluate(() => document.fonts?.ready);
}

async function shot(driver, file) {
  const buf = await driver.cdp.captureScreenshot();
  await writeFile(path.join(SHOTS, file), buf);
  const info = analyzePng(buf);
  assert.equal(info.isBlank, false, `${file} must not be blank`);
  return { file: `docs/screenshots/${file}`, bytes: buf.length, width: info.width, height: info.height, colors: info.uniqueSampleColors };
}

await mkdir(SHOTS, { recursive: true });
const driver = await AppDriver.start({ build: process.env.CIVIC_E2E_BUILD === '1' });
try {
  await driver.resetAndBoot('', { unlockStage: null });
  assert.equal(await driver.cdp.evaluate(() => document.body.dataset.state), 'title');

  await openOverture(driver);
  await sleep(550);
  let s = await readState(driver);
  assert.ok(s);
  assert.equal(s.beat, 0); assert.equal(s.id, 'signal'); assert.equal(s.heading, HEADS[0]);
  assert.equal(s.role, 'dialog'); assert.equal(s.modal, 'true'); assert.equal(s.labelledby, 'aether-overture-title');
  assert.equal(s.position, 'fixed');
  assert.deepEqual(s.rect.map(Math.round), [0, 0, s.viewport[0], s.viewport[1]]);
  assert.equal(s.active, 'aether-overture-title', 'opening moves focus to the dialog heading');
  assert.equal(s.bodyOverflow, 'hidden'); assert.equal(s.bodyState, 'title');
  assert.deepEqual(s.progress, ['1', '1', '5']);
  assert.match(s.ariaCurrent || '', /Chapter 1 of 5/);
  assert.ok(s.images.every((img) => img.alt.length > 8 && img.width > 0), 'every plate has alt text and decoded pixels');
  const blackSun = await shot(driver, 'aether-overture-black-sun.png');

  await driver.clickSelector('[data-testid="overture-pause-toggle"]');
  await driver.waitFor(() => document.querySelector('[data-testid="aether-overture"]')?.dataset.paused === 'true', 2000, 25, 'pause did not hold the beat');
  const held = await readState(driver); await sleep(420);
  assert.equal((await readState(driver)).beat, held.beat, 'paused overture must not auto-advance');

  await driver.cdp.keyTap('ArrowRight');
  await driver.waitFor(() => document.querySelector('[data-testid="aether-overture"]')?.dataset.beat === '1', 2000, 25, 'ArrowRight did not change chapter');
  s = await readState(driver); assert.equal(s.id, 'ledger'); assert.equal(s.heading, HEADS[1]); assert.equal(s.paused, 'true');
  assert.deepEqual(s.progress, ['1', '2', '5']);
  const ledger = await shot(driver, 'aether-overture-tidal-ledger.png');
  await driver.cdp.keyTap('ArrowLeft');
  await driver.waitFor(() => document.querySelector('[data-testid="aether-overture"]')?.dataset.beat === '0', 2000, 25, 'ArrowLeft did not go back');
  await driver.cdp.evaluate(() => document.getElementById('aether-overture-title')?.focus());
  await driver.cdp.keyTap('Space');
  await driver.waitFor(() => document.querySelector('[data-testid="aether-overture"]')?.dataset.paused === 'false', 2000, 25, 'Space on heading did not resume');
  await driver.cdp.evaluate(() => document.getElementById('aether-overture-title')?.focus());
  await driver.cdp.keyTap('Space');
  await driver.waitFor(() => document.querySelector('[data-testid="aether-overture"]')?.dataset.paused === 'true', 2000, 25, 'Space on heading did not pause');

  await driver.clickSelector('[data-testid="overture-step-4"]');
  await driver.waitFor(() => document.querySelector('[data-testid="aether-overture"]')?.dataset.beat === '4', 2000, 25, 'chapter dot did not select finale beat');
  await driver.cdp.evaluate(() => document.getElementById('aether-overture-title')?.focus());
  await driver.cdp.keyTap('Enter');
  await driver.waitFor(() => document.querySelector('[data-testid="aether-overture"]')?.dataset.finished === 'true', 2000, 25, 'Enter on the heading did not finish the overture');
  s = await readState(driver);
  assert.equal(s.finale, true, 'finale actions must appear after beat five');
  assert.equal(s.bodyState, 'title', 'finishing the overture must not start a campaign by itself');
  await sleep(420);
  assert.equal(await driver.cdp.evaluate(() => Boolean(document.querySelector('[data-testid="aether-overture"]'))), true, 'finale must hold and never auto-close');
  const finale = await shot(driver, 'aether-overture-finale.png');

  await driver.cdp.keyTap('Escape');
  await driver.waitFor(() => !document.querySelector('[data-testid="aether-overture"]'), 2000, 25, 'Escape did not close overture');
  s = await driver.cdp.evaluate(() => ({ state: document.body.dataset.state, active: document.activeElement?.getAttribute('data-testid'), overflow: document.body.style.overflow }));
  assert.equal(s.state, 'title'); assert.equal(s.active, 'title-aether-overture-btn', 'focus returns to the invoking button');
  assert.equal(s.overflow, '', 'body scroll is restored');

  await driver.cdp.setReducedMotion(true);
  await openOverture(driver);
  await sleep(550);
  s = await readState(driver);
  assert.equal(s.reduced, 'true'); assert.equal(s.paused, 'true', 'reduced motion starts paused'); assert.equal(s.beat, 0);
  assert.equal(s.artAnimation, 'none', 'reduced motion removes plate animation');
  await sleep(520); assert.equal((await readState(driver)).beat, 0, 'reduced motion must not auto-advance');
  await driver.clickSelector('[data-testid="overture-next"]');
  await driver.waitFor(() => document.querySelector('[data-testid="aether-overture"]')?.dataset.beat === '1', 2000, 25, 'manual next must work under reduced motion');
  await driver.cdp.keyTap('Escape');
  await driver.waitFor(() => !document.querySelector('[data-testid="aether-overture"]'), 2000, 25, 'Escape did not close reduced motion overture');
  await driver.cdp.setReducedMotion(false);

  await driver.cdp.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await driver.resetAndBoot('', { unlockStage: null });
  await openOverture(driver);
  await sleep(350);
  s = await readState(driver);
  assert.deepEqual(s.viewport, [390, 844]);
  assert.ok(s.scrollWidth <= s.viewport[0] + 1, 'mobile overture must not create horizontal scroll');
  const clipped = s.controlsVisible.filter((c) => c.x < -1 || c.right > 391 || c.y < -1 || c.bottom > 845);
  assert.deepEqual(clipped, [], 'no visible overture control may be clipped at 390x844');
  for (const c of s.controlsVisible) assert.ok(c.height >= 20, `control ${c.id} collapsed to ${c.height}px`);
  const mobile = await shot(driver, 'aether-overture-mobile.png');
  await driver.clearErrorsAndAssertClean('aether overture proof');
  await driver.cdp.keyTap('Escape');
  await driver.cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  console.log('AETHER_OVERTURE_OK', JSON.stringify({ blackSun, ledger, finale, mobile }));
} finally { await driver.close(); }