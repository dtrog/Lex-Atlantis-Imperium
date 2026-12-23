#!/usr/bin/env node
/**
 * Wave 88 W2-PROGRAMMER-01 — the structural scene key must stay structural.
 *
 * ImperiumWorld3DView publishes a monotonic `data-world-dynamic-rebuilds`
 * counter (incremented once after every successful rebuildDynamicActors) and
 * the renderer.info telemetry on the world canvas container. Rival influence
 * is a volatile label number: when it changes, the «Rival · Inf N%» sprite
 * texture is repainted in place, so an Advance Cycle tick must leave the
 * dynamic-cast rebuild counter unchanged.
 *
 * This focused E2E boots the citizen stage at the world, waits for the
 * dynamic cast to settle, reads `data-world-dynamic-rebuilds`, clicks
 * [data-testid="hud-advance-cycle-btn"], dismisses the cycle digest (plus the
 * Imperial Briefing / Chancery preflight that can open in front of it), waits
 * for fresh telemetry and asserts the counter is unchanged. Draw calls
 * before/after are recorded (not frozen: a cycle may toggle a small ornament).
 *
 * Kept separate from world-perf-budget.mjs because that six-landmark sweep is
 * already close to macOS 26's ~30 s Background Task Management kill window.
 *
 * Usage:
 *   E2E_CHROME_NO_SANDBOX=1 node tests/e2e/world-dynamic-rebuilds.mjs
 *   CIVIC_E2E_BUILD=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/world-dynamic-rebuilds.mjs
 *   SWIFTSHADER=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/world-dynamic-rebuilds.mjs
 */

import assert from 'node:assert/strict';
import { AppDriver, WORLD_CANVAS_SELECTOR, sleep } from './app-driver.mjs';

const IS_SWIFTSHADER = process.env.SWIFTSHADER === '1';

const readWorldState = (driver) =>
  driver.cdp.evaluate(() => {
    const el = document.querySelector('[data-world-draw-calls]');
    const n = (name) => {
      const raw = el ? el.getAttribute(name) : null;
      return raw === null || raw === '' ? NaN : Number(raw);
    };
    return {
      rebuilds: n('data-world-dynamic-rebuilds'),
      drawCalls: n('data-world-draw-calls'),
      perfAt: n('data-world-perf-at'),
    };
  });

/**
 * A cycle can open an Imperial Briefing (z-78) on top of the cycle digest
 * (z-58); a Chancery preflight ("Before the Cycle Turns") can gate the cycle
 * first. Click by DOM (.click()) rather than by pointer: the briefing overlay
 * covers the digest button, and React sees a DOM click all the same.
 */
async function dismissCycleOverlays(driver) {
  for (let pass = 0; pass < 6; pass += 1) {
    const clicked = await driver.cdp.evaluate(() => {
      const wanted = [
        /^Accept the Assignment$/i,
        /^Return to the Imperium$/i,
        /^Acknowledge & Close$/i,
        /^Seal the Ledger$/i,
      ];
      const buttons = Array.from(document.querySelectorAll('button')).filter((b) => {
        const r = b.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
      });
      for (const re of wanted) {
        const b = buttons.find((btn) => re.test((btn.textContent || '').trim()));
        if (b) {
          b.click();
          return (b.textContent || '').trim();
        }
      }
      return null;
    });
    if (!clicked) break;
    await sleep(120);
  }
}

const driver = await AppDriver.start({
  build: process.env.CIVIC_E2E_BUILD === '1',
  swiftshader: IS_SWIFTSHADER,
});

try {
  await driver.resetAndBoot('?autostart=1', { unlockStage: 'citizen' });
  await sleep(400);
  if (!(await driver.cdp.evaluate(() => Boolean(document.querySelector('[data-testid="world3d-view"]'))))) {
    await driver.clickNavTab(/^3D Imperium$/i);
  }
  await driver.waitFor(
    () => Boolean(document.querySelector('[data-testid="world3d-view"]')),
    8000,
    40,
    'The 3D world view did not mount',
  );
  await driver.waitForCanvasReady(WORLD_CANVAS_SELECTOR, 300, 300);
  await driver.waitFor(
    () => {
      const el = document.querySelector('[data-world-draw-calls]');
      return (
        Boolean(el) &&
        Number(el.getAttribute('data-world-draw-calls')) > 0 &&
        Number(el.getAttribute('data-world-dynamic-rebuilds')) > 0
      );
    },
    8000,
    60,
    'World telemetry (draw calls / dynamic rebuilds) never became numeric non-zero',
  );

  // Let the initial async GLB arrivals land: a real cast swap may legitimately
  // rebuild. Wait until the counter has been stable for >1s.
  let before = await readWorldState(driver);
  let stableAt = Date.now();
  const settleDeadline = Date.now() + 12000;
  while (Date.now() - stableAt < 1200 && Date.now() < settleDeadline) {
    await sleep(200);
    const current = await readWorldState(driver);
    if (current.rebuilds !== before.rebuilds) {
      before = current;
      stableAt = Date.now();
    }
  }
  before = await readWorldState(driver);
  assert.ok(
    Number.isFinite(before.rebuilds) && before.rebuilds > 0,
    `data-world-dynamic-rebuilds must be numeric non-zero before the cycle (got ${before.rebuilds})`,
  );

  const clicked = await driver.cdp.evaluate(() => {
    const button = document.querySelector('[data-testid="hud-advance-cycle-btn"]');
    if (!button) return false;
    button.click();
    return true;
  });
  assert.equal(clicked, true, 'hud-advance-cycle-btn was not found');

  // A Chancery preflight warning ("Before the Cycle Turns") may gate the application.
  await driver.waitFor(
    () =>
      Boolean(document.querySelector('#cycle-ledger-title')) ||
      Array.from(document.querySelectorAll('button')).some((b) =>
        /^Cross the Cycle$/i.test((b.textContent || '').trim()),
      ),
    6000,
    40,
    'neither the cycle digest nor the preflight warning opened after Advance Cycle',
  );
  if (await driver.hasButton(/^Cross the Cycle$/i)) {
    await driver.clickButton(/^Cross the Cycle$/i);
    await sleep(150);
  }

  await driver.waitFor(
    () => Boolean(document.querySelector('#cycle-ledger-title')),
    6000,
    40,
    'the "Cycle Settled" digest did not open after Advance Cycle',
  );
  await dismissCycleOverlays(driver);
  await driver.waitFor(
    () => !document.querySelector('#cycle-ledger-title'),
    4000,
    40,
    'the cycle digest did not dismiss',
  );

  // Wait for a telemetry publication produced after the cycle settled.
  await driver.waitFor(
    (prev) => {
      const el = document.querySelector('[data-world-draw-calls]');
      const at = el ? Number(el.getAttribute('data-world-perf-at')) : NaN;
      return Number.isFinite(at) && at > prev;
    },
    8000,
    50,
    'telemetry did not refresh after the cycle',
    [before.perfAt],
  );
  await sleep(400);
  const after = await readWorldState(driver);

  assert.equal(
    after.rebuilds,
    before.rebuilds,
    `Advance Cycle rebuilt the dynamic cast: data-world-dynamic-rebuilds went ${before.rebuilds} → ${after.rebuilds}`,
  );
  // Draw calls are recorded, not frozen: a cycle may toggle one small
  // ornament/label visibility. The rebuild counter above is the structural
  // gate; only guard against a scene-wide jump betraying a hidden rebuild.
  const drawDelta = after.drawCalls - before.drawCalls;
  assert.ok(
    Math.abs(drawDelta) <= Math.max(8, Math.ceil(before.drawCalls * 0.02)),
    `Advance Cycle caused a scene-wide draw-call jump: ${before.drawCalls} → ${after.drawCalls}`,
  );
  await driver.clearErrorsAndAssertClean('W2-PROGRAMMER-01');
  console.log(
    JSON.stringify(
      {
        ok: true,
        test: 'W2-PROGRAMMER-01',
        rebuildsBefore: before.rebuilds,
        rebuildsAfter: after.rebuilds,
        drawCallsBefore: before.drawCalls,
        drawCallsAfter: after.drawCalls,
        drawDelta,
        swiftshader: IS_SWIFTSHADER,
      },
      null,
      2,
    ),
  );
} finally {
  await driver.close();
}
