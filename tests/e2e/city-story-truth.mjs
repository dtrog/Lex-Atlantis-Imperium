#!/usr/bin/env node
/**
 * W2-STORY-01 — the city admits the war.
 *
 * Boots a Magistrate+ save and proves the 3D city now tells one story:
 *   - the world header no longer claims "no war abroad" / "no world map";
 *   - the palace hologram reads the live Hostile War footing from the campaign;
 *   - a rival legation whose base nation is in Hostile War says so, while a
 *     neutral legation keeps its regulatory-sanctions line;
 *   - the dynasty villa is "Domus Corvus", never "Domus Domus Corvus";
 *   - no pickable was added (41) and the capture lands in docs/screenshots.
 * Then boots a Citizen save and checks the same header copy is clean while the
 * War Table stays hidden from the nav.
 *
 *   E2E_CHROME_NO_SANDBOX=1 node tests/e2e/city-story-truth.mjs
 */
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, sleep } from './app-driver.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT_DIR = path.join(REPO_ROOT, 'docs', 'screenshots');
const STORY_SHOT = path.join(OUT_DIR, 'world-war-footing-live.png');
// 41 entities after Wave 8 + the three Mädchen Yard entities added in Waves 14–15.
// W2-STORY-01 is copy-only: it adds no mesh, label, pickable, entity or roster row.
const EXPECTED_PICKABLES = 44;

const driver = await AppDriver.start({
  build: process.env.CITY_STORY_E2E_BUILD === '1',
  swiftshader: process.env.SWIFTSHADER === '1',
});

const readWorld = () =>
  driver.cdp.evaluate(() => {
    const root = document.querySelector('[data-testid="world3d-view"]');
    const bodyText = document.body.innerText || '';
    const headerParagraph = Array.from(root?.querySelectorAll('p') || []).find((node) =>
      /Walk your city with/.test(node.textContent || '')
    );
    const pickMatch = bodyText.match(/(\d+) Interactive 3D Characters & Landmarks Active/);
    return {
      header: (headerParagraph?.textContent || '').replace(/\s+/g, ' ').trim(),
      nav: Array.from(document.querySelectorAll('[data-testid^="nav-tab-"]'))
        .map((node) => (node.textContent || '').replace(/\s+/g, ' ').trim())
        .filter(Boolean),
      warTableNav: Boolean(document.querySelector('[data-testid="nav-tab-wartable"]')),
      pickableCount: pickMatch ? Number(pickMatch[1]) : null,
      worldText: (root?.innerText || '').replace(/\s+/g, ' ').trim(),
    };
  });

const readDossier = () =>
  driver.cdp.evaluate(() => {
    const dossier = document.querySelector('[data-testid="world3d-dossier"]');
    return {
      entityId: dossier?.getAttribute('data-entity-id') || '',
      text: (dossier?.innerText || '').replace(/\s+/g, ' ').trim(),
    };
  });

const selectEntity = async (entityId) => {
  await driver.waitFor(
    (id) => Boolean(document.querySelector(`[data-testid="world3d-roster-${id}"]`)),
    6000,
    40,
    `The roster row for ${entityId} did not mount`,
    [entityId]
  );
  await driver.cdp.evaluate((id) => {
    document.querySelector(`[data-testid="world3d-roster-${id}"]`)?.click();
  }, entityId);
  await driver.waitFor(
    (id) =>
      document.querySelector('[data-testid="world3d-dossier"]')?.getAttribute('data-entity-id') ===
      id,
    6000,
    40,
    `The dossier did not select ${entityId}`,
    [entityId]
  );
  await sleep(300);
  return readDossier();
};

try {
  await driver.resetAndBoot('?autostart=1', { unlockStage: 'magistrate' });
  await sleep(400);
  if (!(await driver.cdp.evaluate(() => Boolean(document.querySelector('[data-testid="world3d-view"]'))))) {
    await driver.clickNavTab(/^3D Imperium$/i);
  }
  await driver.waitFor(
    () => Boolean(document.querySelector('[data-testid="world3d-view"]')),
    8000,
    40,
    'The 3D world did not mount for the story-truth proof'
  );

  const magistrate = await readWorld();
  assert.match(magistrate.header, /Walk your city with/, 'the world header is readable');
  assert.ok(
    !/no war abroad|no world map/i.test(magistrate.header),
    'the world header must no longer deny the war or the wider world'
  );
  assert.match(
    magistrate.header,
    /War Table spends/,
    'the world header names the War Table as the seat of the war'
  );
  assert.ok(magistrate.nav.includes('War Table'), 'a Magistrate sees the War Table in the nav');
  assert.equal(magistrate.warTableNav, true, 'the War Table nav tab is addressable at Magistrate+');
  assert.equal(magistrate.pickableCount, EXPECTED_PICKABLES, 'the story pass adds no pickable');
  assert.ok(
    !/no war abroad|no world map/i.test(magistrate.worldText),
    'no stale war-denial copy remains in the world view'
  );

  // The palace hologram is the one place in the city where the war footing is legible.
  const palace = await selectEntity('entity_palace_holo');
  assert.equal(palace.entityId, 'entity_palace_holo');
  assert.match(palace.text, /Hostile War: 3/, 'the palace dossier reads the live Hostile War count');
  assert.match(
    palace.text,
    /3 powers stand in Hostile War: Europan Regulatory Directorate, Eurasian Iron Syndicate, Celestial Mandate Directorate\./,
    'the palace dossier names the hostile powers from the campaign'
  );
  assert.ok(!/War Table is quiet/.test(palace.text), 'the war footing is not reported as quiet');

  // Return to the wide overview for the hero capture (the palace stays selected
  // in the dossier below; the header, stage nav and city are the evidence here).
  await driver.cdp.evaluate(() => {
    const overview = Array.from(document.querySelectorAll('button')).find((button) =>
      /Imperium Overview/i.test(button.textContent || '')
    );
    overview?.click();
  });
  await sleep(1100);
  // Let the "Loaded" autosave toast clear, then capture the city.
  await driver.waitFor(
    () => !(document.body.innerText || '').includes('Loaded "'),
    7000,
    100,
    'The Loaded toast did not clear before the story-truth capture'
  );
  await driver.cdp.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await mkdir(OUT_DIR, { recursive: true });
  await sleep(500);
  const shot = await driver.cdp.send(
    'Page.captureScreenshot',
    { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: 1440, height: 1260, scale: 1 } },
    15000
  );
  await writeFile(STORY_SHOT, Buffer.from(shot.data, 'base64'));

  // A rival whose base nation is in Hostile War names that war.
  const hostileRival = await selectEntity('entity_rival_geneva_coalition');
  assert.equal(hostileRival.entityId, 'entity_rival_geneva_coalition');
  assert.match(
    hostileRival.text,
    /Hostile War — Europan Regulatory Directorate, Regulatory Grip 85%\. Atlantis answers at the War Table\./,
    'a hostile base nation turns the rival legation into a war legation'
  );
  assert.match(hostileRival.text, /Ideology:/, 'the rival dossier still leads with its ideology');

  // The same line falls back to regulatory sanctions when the base nation is neutral.
  const neutralRival = await selectEntity('entity_rival_atlantic_hawks');
  assert.equal(neutralRival.entityId, 'entity_rival_atlantic_hawks');
  assert.match(
    neutralRival.text,
    /Holographic foreign legation projecting regulatory sanctions against Atlantis\./
  );
  assert.ok(!/Hostile War —/.test(neutralRival.text), 'a neutral base nation is not called Hostile War');

  // The house name is said once.
  const villa = await selectEntity('entity_domus_villa');
  assert.match(villa.text, /Domus Corvus & Patrician Houses/, 'the villa is Domus Corvus, not Domus Domus Corvus');
  assert.ok(!/Domus Domus/.test(villa.text), 'the doubled house prefix is gone from the villa dossier');
  assert.equal(magistrate.pickableCount, EXPECTED_PICKABLES);

  // A Citizen gets the same true header but not the war room.
  await driver.resetAndBoot('?autostart=1', { unlockStage: 'citizen' });
  await sleep(400);
  if (!(await driver.cdp.evaluate(() => Boolean(document.querySelector('[data-testid="world3d-view"]'))))) {
    await driver.clickNavTab(/^3D Imperium$/i);
  }
  await driver.waitFor(
    () => Boolean(document.querySelector('[data-testid="world3d-view"]')),
    8000,
    40,
    'The 3D world did not mount for the Citizen story-truth proof'
  );
  const citizen = await readWorld();
  assert.match(citizen.header, /Walk your city with/);
  assert.ok(!/no war abroad|no world map/i.test(citizen.header));
  assert.match(citizen.header, /War Table spends/);
  assert.ok(!citizen.nav.includes('War Table'), 'a Citizen has no War Table in the nav');
  assert.equal(citizen.warTableNav, false, 'the War Table nav tab must stay absent at Citizen');
  assert.equal(citizen.pickableCount, EXPECTED_PICKABLES, 'the Citizen pickable count is unchanged');

  await driver.clearErrorsAndAssertClean('city-story-truth');
  console.log(
    JSON.stringify(
      {
        ok: true,
        magistrate: {
          header: magistrate.header,
          nav: magistrate.nav,
          pickables: magistrate.pickableCount,
        },
        palace: palace.text.slice(0, 420),
        hostileRival: hostileRival.text.slice(0, 260),
        neutralRival: neutralRival.text.slice(0, 200),
        villa: villa.text.slice(0, 180),
        citizen: {
          header: citizen.header,
          warTableNav: citizen.warTableNav,
          pickables: citizen.pickableCount,
        },
        screenshot: STORY_SHOT,
      },
      null,
      2
    )
  );
} finally {
  await driver.close();
}
