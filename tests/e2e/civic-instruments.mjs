#!/usr/bin/env node
/**
 * Focused E2E proof for the role-bound Civic Instruments panel (Wave 9).
 *
 * Before Wave 9 the War Table was the only way to reach the research window,
 * allied tech licensing and AMS trade corridors. This run proves those three
 * systems now live under their civic roles in the 3D world:
 *   - a Scientist office (Archivist role) opens Officina Scientiae and researches;
 *   - a Diplomat office (Envoy role) licenses an allied technology via exchangeTech;
 *   - a Debt Collector office (Steward role) opens the richest trade corridor;
 *   - every other instrument is visibly locked behind its role.
 *
 * Office changes go through the real Save & Load flow (mutating the autosave's
 * currentOfficeId / unlockedOfficeIds, then loading it). No engine state is
 * invented: research, licensing and trade all persist to the autosave.
 *
 * Usage:
 *   E2E_CHROME_NO_SANDBOX=1 node tests/e2e/civic-instruments.mjs
 *   CIVIC_E2E_BUILD=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/civic-instruments.mjs
 */
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, WORLD_CANVAS_SELECTOR, sleep } from './app-driver.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT_DIR = path.join(REPO_ROOT, 'docs', 'screenshots');
const INSTRUMENTS_SHOT = path.join(OUT_DIR, 'civic-instruments-live.png');
const SAVE_STORAGE_KEY = 'lex_atlantis_imperium_slots_v2';
const SAVE_DIALOG = '[aria-labelledby="save-load-modal-title"]';

const driver = await AppDriver.start({
  build: process.env.CIVIC_E2E_BUILD === '1',
  swiftshader: process.env.SWIFTSHADER === '1',
});

/** Read the diagnostic-only view of the instrument cards. */
async function readInstruments() {
  return await driver.cdp.evaluate(() => {
    const root = document.querySelector('[data-testid="civic-instruments"]');
    const locked = (id) =>
      document.querySelector(`[data-testid="civic-instrument-${id}"]`)?.getAttribute('data-locked') || '';
    return {
      mounted: Boolean(root),
      role: root?.getAttribute('data-role') || '',
      active: (document.querySelector('[data-testid="civic-instrument-active"]')?.textContent || '').trim(),
      locks: { research: locked('research'), licensing: locked('licensing'), trade: locked('trade') },
      researchCount: (document.querySelector('[data-testid="civic-research-count"]')?.textContent || '').trim(),
      message: (document.querySelector('[data-testid="civic-instrument-message"]')?.textContent || '').trim(),
    };
  });
}

/** Load the persisted campaign for before/after arithmetic. */
async function readArchiveCampaign() {
  return await driver.cdp.evaluate((key) => {
    try {
      const archive = JSON.parse(localStorage.getItem(key) || 'null');
      return archive?.autosave?.payload?.campaign || null;
    } catch {
      return null;
    }
  }, SAVE_STORAGE_KEY);
}

/**
 * Promote the autosaved campaign to one doctrinal office through the real Save
 * & Load dialog (the same flow a player uses), then wait for the role-bound
 * instruments to reflect the office's civic role.
 */
async function switchOffice(officeId, expectedRole) {
  await driver.activateButtonByText(/^Save$/i);
  await driver.waitFor(
    () => Boolean(document.querySelector('[aria-labelledby="save-load-modal-title"]')),
    5000,
    35,
    `Save dialog did not open for the ${officeId} switch`,
  );
  await driver.waitFor(
    () =>
      Array.from(document.querySelectorAll('[aria-labelledby="save-load-modal-title"] button')).some((button) =>
        /^Load Autosave$/i.test((button.textContent || '').trim()),
      ),
    5000,
    35,
    'Save dialog did not offer Load Autosave',
  );
  await driver.cdp.evaluate((key, office) => {
    const archive = JSON.parse(localStorage.getItem(key) || 'null');
    const camp = archive?.autosave?.payload?.campaign;
    if (!camp) return;
    camp.currentOfficeId = office;
    camp.unlockedOfficeIds = [...new Set([...(camp.unlockedOfficeIds || []), 'civis', office])];
    camp.dinarii = Math.max(2000, Number(camp.dinarii) || 0);
    camp.energyStockpile = Math.max(250, Number(camp.energyStockpile) || 0);
    localStorage.setItem(key, JSON.stringify(archive));
  }, SAVE_STORAGE_KEY, officeId);
  await driver.activateButtonByText(/^Load Autosave$/i, SAVE_DIALOG);
  await driver.waitFor(
    () => !document.querySelector('[aria-labelledby="save-load-modal-title"]'),
    5000,
    35,
    `Save dialog did not close after loading the ${officeId} autosave`,
  );
  await sleep(700);
  if (!(await driver.cdp.evaluate(() => Boolean(document.querySelector('[data-testid="civic-instruments"]'))))) {
    await driver.clickNavTab(/^3D Imperium$/i);
  }
  await driver.waitFor(
    (role) =>
      document.querySelector('[data-testid="civic-instruments"]')?.getAttribute('data-role') === role,
    8000,
    40,
    `Civic instruments did not resolve to the ${expectedRole} role after switching to ${officeId}`,
    [expectedRole],
  );
}

try {
  await driver.resetAndBoot('?autostart=1', { unlockStage: 'citizen' });
  await sleep(350);

  await driver.clickNavTab(/^3D Imperium$/i);
  await driver.waitFor(
    () => Boolean(document.querySelector('[data-testid="civic-role-panel"]')),
    8000,
    40,
    'The 3D civic role panel did not mount',
  );
  await driver.waitFor(
    () => Boolean(document.querySelector('[data-testid="civic-instruments"]')),
    8000,
    40,
    'The role-bound Civic Instruments panel did not mount',
  );
  await driver.waitForCanvasReady(WORLD_CANVAS_SELECTOR, 300, 300);
  await driver.waitFor(
    () => performance.getEntriesByType('resource').some((entry) => entry.name.includes('civic_quarter.glb')),
    10000,
    50,
    'The Civic Quarter GLB was not requested',
  );

  const baseline = await readInstruments();
  assert.equal(baseline.role, 'citizen', `A fresh civic stage should start as Citizen (got ${baseline.role})`);
  assert.deepEqual(baseline.locks, { research: 'true', licensing: 'true', trade: 'true' });
  assert.match(baseline.active, /No instrument for this role/i);

  // 1) Scientist (Archivist role) → research window, then one real research unlock.
  await switchOffice('scientist', 'archivist');
  const scientist = await readInstruments();
  assert.equal(scientist.locks.research, 'false', 'Scientist office must unlock the research instrument');
  assert.equal(scientist.locks.licensing, 'true', 'Research does not unlock Envoy licensing');
  assert.equal(scientist.locks.trade, 'true', 'Research does not unlock Steward trade');
  assert.match(scientist.active, /Officina Scientiae/i);
  assert.match(scientist.researchCount, /^\d+\/11$/);

  const beforeResearch = await readArchiveCampaign();
  assert.ok(beforeResearch, 'Autosave campaign missing after Scientist load');

  await driver.clickSelector('[data-testid="civic-instrument-research-open"]');
  await driver.waitFor(
    () => (document.body.innerText || '').includes('Four Lanes of the Imperium'),
    6000,
    40,
    'The research window did not open from the Scientist instrument',
  );
  const researchWindow = await driver.cdp.evaluate(() => ({
    header: document.querySelector('[role="dialog"]')?.innerText?.includes('OFFICINA SCIENTIAE') || false,
    researchNowButtons: Array.from(document.querySelectorAll('button')).filter((button) =>
      /^Research now$/i.test((button.textContent || '').trim()),
    ).length,
    closeButton: Array.from(document.querySelectorAll('button')).some((button) =>
      /^Close the Research Window$/i.test((button.textContent || '').trim()),
    ),
  }));
  assert.equal(researchWindow.header, true, 'TechTreeModal must open as the Officina Scientiae window');
  assert.ok(researchWindow.researchNowButtons >= 1, 'The research window must offer a research action');
  assert.equal(researchWindow.closeButton, true, 'The research window must be closable');

  await driver.activateButtonByText(/^Research now$/i);
  await driver.waitFor(
    (key, expected) => {
      try {
        const archive = JSON.parse(localStorage.getItem(key) || 'null');
        const camp = archive?.autosave?.payload?.campaign;
        return (camp?.researchedTechs || []).length === expected;
      } catch {
        return false;
      }
    },
    6000,
    60,
    'Research from the Scientist instrument did not persist',
    [SAVE_STORAGE_KEY, beforeResearch.researchedTechs.length + 1],
  );
  await driver.waitFor(
    () => (document.body.innerText || '').includes(`/${11} researched`),
    4000,
    40,
    'The research window did not update its researched count after the click',
  );
  await driver.activateButtonByText(/^Close the Research Window$/i);
  await driver.waitFor(
    () => !(document.body.innerText || '').includes('Four Lanes of the Imperium'),
    4000,
    40,
    'The research window did not close',
  );
  assert.notEqual(
    (await readInstruments()).researchCount,
    scientist.researchCount,
    'The panel research count should move after a research action',
  );

  // 2) Diplomat (Envoy role) → one allied licence via the real exchangeTech.
  await switchOffice('diplomat', 'envoy');
  const envoy = await readInstruments();
  assert.equal(envoy.locks.licensing, 'false', 'Diplomat office must unlock the licensing instrument');
  assert.equal(envoy.locks.research, 'true', 'Licensing does not unlock the Archivist research window');
  assert.equal(envoy.locks.trade, 'true', 'Licensing does not unlock Steward trade');
  assert.match(envoy.active, /Legation Licences/i);

  const beforeLicense = await readArchiveCampaign();
  const licenseUi = await driver.cdp.evaluate(() => {
    const select = document.querySelector('[data-testid="civic-license-select"]');
    const submit = document.querySelector('[data-testid="civic-license-submit"]');
    return {
      optionCount: select?.options?.length ?? 0,
      value: select?.value ?? '',
      label: select?.selectedOptions?.[0]?.textContent?.trim() ?? '',
      submitDisabled: submit?.disabled ?? null,
    };
  });
  assert.ok(licenseUi.optionCount >= 1, 'Diplomat must see at least one allied licence option');
  assert.ok(licenseUi.value.includes('::'), `Licence select value should carry ally::tech (got ${licenseUi.value})`);
  assert.equal(licenseUi.submitDisabled, false, 'The default licence option should be affordable and actionable');
  const [allyId, techId] = licenseUi.value.split('::');

  await driver.clickSelector('[data-testid="civic-license-submit"]');
  await driver.waitFor(
    (key, ally, tech, expectedCount, previousFunds) => {
      try {
        const archive = JSON.parse(localStorage.getItem(key) || 'null');
        const camp = archive?.autosave?.payload?.campaign;
        if (!camp) return false;
        return (
          (camp.researchedTechs || []).includes(tech) &&
          (camp.researchedTechs || []).length === expectedCount &&
          camp.dinarii < previousFunds
        );
      } catch {
        return false;
      }
    },
    6000,
    60,
    'Licensing from the Envoy instrument did not persist',
    [SAVE_STORAGE_KEY, allyId, techId, beforeLicense.researchedTechs.length + 1, beforeLicense.dinarii],
  );
  await driver.waitFor(
    () => /Acquired /i.test(document.querySelector('[data-testid="civic-instrument-message"]')?.textContent || ''),
    4000,
    40,
    'Envoy licence did not echo an Acquired message inline',
  );
  const afterLicense = await readArchiveCampaign();
  const licensedNation = afterLicense.nations.find((nation) => nation.id === allyId);
  assert.ok(licensedNation, 'The allied legation should still exist after licensing');
  assert.ok((afterLicense.researchedTechs || []).includes(techId), 'The licensed technology must be researched');
  assert.ok(afterLicense.dinarii < beforeLicense.dinarii, 'Licensing must take DA');

  // 3) Debt Collector (Steward role) → open the best real corridor.
  await switchOffice('debt_collector', 'steward');
  const steward = await readInstruments();
  assert.equal(steward.locks.trade, 'false', 'Debt Collector office must unlock the trade instrument');
  assert.equal(steward.locks.research, 'true', 'Trade does not unlock the Archivist research window');
  assert.equal(steward.locks.licensing, 'true', 'Trade does not unlock Envoy licensing');
  assert.match(steward.active, /Port Ledger/i);

  const beforeTrade = await readArchiveCampaign();
  const tradeUi = await driver.cdp.evaluate(() => ({
    offer: (document.querySelector('[data-testid="civic-trade-offer"]')?.textContent || '').trim(),
    stats: (document.querySelector('[data-testid="civic-trade-stats"]')?.textContent || '').trim(),
    disabled: document.querySelector('[data-testid="civic-trade-open-best"]')?.disabled ?? null,
  }));
  const offerNet = Number((tradeUi.offer.match(/\+(\d+) DA\/cycle/) || [])[1] || NaN);
  assert.ok(Number.isFinite(offerNet), `Trade offer should name a net yield (got "${tradeUi.offer}")`);
  assert.equal(tradeUi.disabled, false, 'The Steward should be able to afford the richest corridor');
  assert.match(tradeUi.stats, /^\d+\/\d+ · \+\d+ DA\/cycle$/);

  await driver.clickSelector('[data-testid="civic-trade-open-best"]');
  await driver.waitFor(
    (key, expectedRoutes, previousFunds) => {
      try {
        const archive = JSON.parse(localStorage.getItem(key) || 'null');
        const camp = archive?.autosave?.payload?.campaign;
        return (camp?.tradeRoutes || []).length === expectedRoutes && camp.dinarii === previousFunds - 200;
      } catch {
        return false;
      }
    },
    6000,
    60,
    'Opening a corridor from the Steward instrument did not persist',
    [SAVE_STORAGE_KEY, beforeTrade.tradeRoutes.length + 1, beforeTrade.dinarii],
  );
  await driver.waitFor(
    () => /Opened a trade corridor/i.test(document.querySelector('[data-testid="civic-instrument-message"]')?.textContent || ''),
    4000,
    40,
    'Steward trade action did not echo an Opened a trade corridor message inline',
  );
  const afterTrade = await readArchiveCampaign();
  const newestRoute = afterTrade.tradeRoutes[afterTrade.tradeRoutes.length - 1];
  assert.ok(newestRoute, 'A new trade corridor should exist after the Steward action');
  assert.equal(newestRoute.netYield, offerNet, 'The corridor opened must clear the net DA/cycle the panel promised');
  assert.equal(offerNet > 0, true, 'The best open corridor should clear a positive net yield');
  assert.ok(afterTrade.dinarii === beforeTrade.dinarii - 200, 'A corridor must cost exactly 200 DA');

  // Review capture: the Steward panel after the trade action.
  await driver.waitFor(
    () => !(document.body.innerText || '').includes('Loaded "'),
    6000,
    100,
    'The Loaded Autosave toast did not clear before the instruments capture',
  );
  await driver.cdp.evaluate(() => {
    document
      .querySelector('[data-testid="civic-instruments"]')
      ?.scrollIntoView({ behavior: 'instant', block: 'center' });
  });
  await sleep(500);
  await writeFile(INSTRUMENTS_SHOT, await driver.cdp.captureScreenshot());

  await driver.clearErrorsAndAssertClean('civic-instruments');
  console.log(
    JSON.stringify(
      {
        ok: true,
        baseline,
        scientist: {
          role: scientist.role,
          active: scientist.active,
          locks: scientist.locks,
          researchBefore: beforeResearch.researchedTechs.length,
          researchAfter: (await readArchiveCampaign()).researchedTechs.length,
          researchWindow,
        },
        envoy: {
          role: envoy.role,
          active: envoy.active,
          locks: envoy.locks,
          optionCount: licenseUi.optionCount,
          chosen: licenseUi.label,
          licensedTechId: techId,
          daBefore: beforeLicense.dinarii,
          daAfter: afterLicense.dinarii,
        },
        steward: {
          role: steward.role,
          active: steward.active,
          locks: steward.locks,
          offer: tradeUi.offer,
          statsBefore: tradeUi.stats,
          routesBefore: beforeTrade.tradeRoutes.length,
          routesAfter: afterTrade.tradeRoutes.length,
          daBefore: beforeTrade.dinarii,
          daAfter: afterTrade.dinarii,
          newRoute: { from: newestRoute.fromNationId, to: newestRoute.toNationId, netYield: newestRoute.netYield },
        },
        screenshot: INSTRUMENTS_SHOT,
      },
      null,
      2,
    ),
  );
} finally {
  await driver.close();
}
