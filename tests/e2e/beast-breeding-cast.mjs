#!/usr/bin/env node
/**
 * Wave 25 — the Beast Laboratory has its cast.
 *
 * The breeding theatre used to show two beasts circling under an empty
 * observation balcony. This proof opens the real "3D Lab" from the Polity
 * menagerie, watches the Magister and assistant stand through the bloom and
 * the birth, checks the declared cast and canvas, then leaves the lab.
 *
 * Usage:
 *   E2E_CHROME_NO_SANDBOX=1 node tests/e2e/beast-breeding-cast.mjs
 */
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, sleep } from './app-driver.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SHOT = path.join(REPO_ROOT, 'docs', 'screenshots', 'beast-breeding-live.png');
const DOG = 'beast_molossian_hound';

const driver = await AppDriver.start({
  build: process.env.CIVIC_E2E_BUILD === '1',
  swiftshader: process.env.SWIFTSHADER === '1',
});

async function evaluateRetry(fnOrExpr, ...args) {
  let lastErr = null;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    try {
      return await driver.cdp.evaluate(fnOrExpr, ...args);
    } catch (err) {
      lastErr = err;
      await sleep(250);
    }
  }
  throw lastErr;
}

async function waitForCondition(fnOrExpr, timeoutMs, pollMs, message, args = []) {
  const deadline = Date.now() + timeoutMs;
  let lastErr = null;
  while (Date.now() < deadline) {
    try {
      const value = await evaluateRetry(fnOrExpr, ...args);
      if (value) return value;
    } catch (err) {
      lastErr = err;
    }
    await sleep(pollMs);
  }
  throw new Error(`${message} (after ${timeoutMs}ms)${lastErr ? ` [lastErr: ${lastErr.message}]` : ''}`);
}

async function readLab() {
  return await evaluateRetry(() => {
    const root = document.querySelector('[data-testid="beast-breeding"]');
    if (!root) return { mounted: false };
    const text = (selector) => (document.querySelector(selector)?.textContent || '').replace(/\s+/g, ' ').trim();
    return {
      mounted: true,
      cast: root.getAttribute('data-cast'),
      canvas: Boolean(root.querySelector('canvas')),
      header: text('[data-testid="beast-breeding"] h2'),
      status: text('[data-testid="beast-breeding"] .font-mono-num'),
      born: Boolean(root.textContent?.includes('a new bloodline for the Imperium')),
      leave: Array.from(root.querySelectorAll('button')).some((b) => /^Leave the Laboratory$/i.test((b.textContent || '').trim())),
    };
  });
}

try {
  await driver.resetAndBoot('?autostart=1');
  await sleep(900);

  await driver.clickNavTab(/^Polity$/i);
  await waitForCondition(
    () => Boolean(document.querySelector('[data-testid="polity-subtab-arena"]')),
    8000,
    50,
    'Polity did not show the Arena subtab',
  );
  await driver.clickSelector('[data-testid="polity-subtab-arena"]');
  await waitForCondition(
    () => Boolean(document.querySelector('[data-testid="arena-menagerie"]')),
    8000,
    50,
    'The Imperial Menagerie did not render',
  );

  // Brutus the Molossian hound is tamed in the initial roster: open his drawer and the 3D Lab.
  await driver.clickSelector(`[data-testid="menagerie-manage-${DOG}"]`);
  await waitForCondition(
    (id) => Boolean(document.querySelector(`[data-testid="menagerie-actions-${id}"]`)),
    6000,
    50,
    'The Keeper’s Ledger drawer did not open for Brutus',
    [DOG],
  );
  await driver.clickButton(/^3D Lab$/);
  await waitForCondition(
    () => Boolean(document.querySelector('[data-testid="beast-breeding"]')),
    12000,
    60,
    'The 3D Lab did not open the beast-breeding theatre',
  );

  const opening = await readLab();
  assert.equal(opening.mounted, true, 'the beast-breeding stage must be mounted');
  assert.equal(opening.cast, 'magister,assistant', 'the Magister and assistant must be declared as the lab cast');
  assert.equal(opening.canvas, true, 'the stage must hold a live 3D canvas');
  assert.equal(opening.born, false, 'the progeny overlay is not shown before the birth');

  await waitForCondition(
    () => {
      const root = document.querySelector('[data-testid="beast-breeding"]');
      const button = Array.from(root?.querySelectorAll('button') || []).find((b) =>
        /^Leave the Laboratory$/i.test((b.textContent || '').trim()),
      );
      return Boolean(button && !button.disabled);
    },
    24000,
    80,
    'The laboratory never reached the progeny birth',
  );
  await sleep(650);
  const born = await readLab();
  assert.equal(born.born, true, 'the PROGENY overlay must be visible at birth');
  assert.match(born.status || '', /PROGENY BORN/i, 'the status chip should announce PROGENY BORN');
  assert.equal(born.leave, true, 'Leave the Laboratory must appear once the progeny is born');

  await writeFile(SHOT, await driver.cdp.captureScreenshot());

  await driver.clickButton(/^Leave the Laboratory$/);
  await waitForCondition(
    () => !document.querySelector('[data-testid="beast-breeding"]'),
    9000,
    60,
    'Leaving the laboratory did not close the theatre',
  );

  await driver.clearErrorsAndAssertClean('beast-breeding-cast');
  console.log(JSON.stringify({ ok: true, cast: born.cast, born: born.born, screenshot: SHOT }, null, 2));
} finally {
  await driver.close();
}
