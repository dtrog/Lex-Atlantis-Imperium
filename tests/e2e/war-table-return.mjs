#!/usr/bin/env node
/**
 * Focused E2E proof for Wave 10: the War Table and foreign campaigns are
 * playable again from Magistrate+ rank.
 *
 * The civic-age pivot had filtered the War Table out of the nav and rejected
 * `siege` / `assassination` at launch. This run boots a Magistrate+ campaign
 * through the standard Save/Load unlock flow and proves:
 *   - the War Table is back in the campaign nav;
 *   - the War Table renders both foreign-campaign launches (siege + assassination);
 *   - a 3D AP Siege actually opens CombatArena3D with its siege units;
 *   - the War Table snapshot is written to docs/screenshots/war-table-return-live.png.
 *
 * Usage:
 *   E2E_CHROME_NO_SANDBOX=1 node tests/e2e/war-table-return.mjs
 *   WAR_TABLE_E2E_BUILD=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/war-table-return.mjs
 */
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, sleep } from './app-driver.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT_DIR = path.join(REPO_ROOT, 'docs', 'screenshots');
const WAR_TABLE_SHOT = path.join(OUT_DIR, 'war-table-return-live.png');
const SIEGE_SHOT = path.join(OUT_DIR, 'war-table-siege-live.png');

const driver = await AppDriver.start({
  build: process.env.WAR_TABLE_E2E_BUILD === '1',
  swiftshader: process.env.SWIFTSHADER === '1',
});

try {
  await driver.resetAndBoot('?autostart=1');

  const nav = await driver.cdp.evaluate(() =>
    Array.from(document.querySelectorAll('[data-testid^="nav-tab-"]'))
      .map((el) => (el.textContent || '').trim())
      .filter(Boolean),
  );
  assert.ok(
    nav.some((label) => /War Table/i.test(label)),
    `The War Table must be back in the campaign nav at Magistrate+ (got ${JSON.stringify(nav)})`,
  );
  assert.ok(
    await driver.cdp.evaluate(() => Boolean(document.querySelector('[data-testid="nav-tab-wartable"]'))),
    'The War Table nav tab should have its stable test id',
  );

  await driver.clickNavTab(/^War Table$/i);
  await driver.waitFor(
    () =>
      /Launch 3D AP Tactical Siege/i.test(document.body.innerText || '') &&
      /Assassinate Chief Regulator/i.test(document.body.innerText || ''),
    10000,
    40,
    'War Table did not render the siege and assassination launches',
  );

  const warTable = await driver.cdp.evaluate(() => {
    const text = document.body.innerText || '';
    const buttons = Array.from(document.querySelectorAll('button')).map((b) =>
      (b.textContent || '').replace(/\s+/g, ' ').trim(),
    );
    const siege = buttons.find((label) => /Launch 3D AP Tactical Siege/i.test(label)) || null;
    const assassination = buttons.find((label) => /Assassinate Chief Regulator/i.test(label)) || null;
    const pairStanding = Boolean(document.querySelector('[data-testid="war-table-pair-standing"]'));
    const tabs = Array.from(document.querySelectorAll('[data-testid^="wartable-tab-"]')).map((t) => ({
      id: t.getAttribute('data-testid'),
      selected: t.getAttribute('aria-selected') === 'true',
    }));
    return {
      hasWarTableHeading: /War Table|Imperial War|Theater/i.test(text),
      siegeButton: siege,
      assassinationButton: assassination,
      pairStanding,
      tabs,
      textLength: text.length,
    };
  });
  assert.ok(warTable.siegeButton, 'The War Table siege launch button is missing');
  assert.ok(warTable.assassinationButton, 'The War Table assassination launch button is missing');

  await sleep(500);
  await writeFile(WAR_TABLE_SHOT, await driver.cdp.captureScreenshot());

  await driver.clickButton(/Launch 3D AP Tactical Siege/i);
  await driver.waitForCombatArenaReady();
  const combat = await driver.cdp.evaluate(() => {
    const text = document.body.innerText || '';
    return {
      arenaMounted: Boolean(document.querySelector('[data-testid="combat-arena-3d"]')),
      hasBastionEnforcer: /Bastion Enforcer/i.test(text),
      hasSiegeTurret: /Regulatory Siege Turret/i.test(text),
      hasCombatHeading: /Combat|Battle|Skirmish|Siege/i.test(text),
      hud: text.slice(0, 260),
    };
  });
  assert.equal(combat.arenaMounted, true, 'The 3D AP Siege did not open CombatArena3D');
  assert.ok(
    combat.hasBastionEnforcer || combat.hasSiegeTurret,
    'The 3D AP Siege opened without its Bastion Enforcer / Regulatory Siege Turret units',
  );

  await sleep(650);
  await writeFile(SIEGE_SHOT, await driver.cdp.captureScreenshot());

  await driver.clearErrorsAndAssertClean('war-table-return');
  console.log(
    JSON.stringify(
      {
        ok: true,
        nav,
        warTable,
        combat,
        screenshots: { warTable: WAR_TABLE_SHOT, siege: SIEGE_SHOT },
      },
      null,
      2,
    ),
  );
} finally {
  await driver.close();
}
