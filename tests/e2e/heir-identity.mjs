#!/usr/bin/env node
/**
 * Wave 15 — Heir identity on the Domus terrace.
 * Seeds two female heirs (one enrolled Mädchen) and one male heir through the
 * real Save dialog, verifies the built world shows the correct high-res heir
 * rigs and roster identities, and proves the Domus camera opens a clear family
 * portrait whose overlapping nameplates can be toggled without leaving.
 *
 * Run: CIVIC_E2E_BUILD=1 node tests/e2e/heir-identity.mjs
 */
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, analyzePng, sleep } from './app-driver.mjs';
import { openWorldTravel } from './world-travel.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT_DIR = path.join(REPO_ROOT, 'docs', 'screenshots');
const SHOT = path.join(OUT_DIR, 'heir-models-live.png');
const IMMERSIVE_SHOT = path.join(OUT_DIR, 'heir-models-immersive-live.png');
const SAVE_STORAGE_KEY = 'lex_atlantis_imperium_slots_v2';
const SAVE_DIALOG = '[aria-labelledby="save-load-modal-title"]';
const HEIR_BASE = {
  generation: 2,
  bornCycle: 0,
  parentSpouseName: 'Livia Corvus',
  inheritedTraitIds: [],
  potentialStats: {},
  doctrineFocus: 'Martial',
  isDesignatedHeir: false,
  tutoringLevel: 0,
  affinity: 22,
  politicalStance: 'Iron Tyranny',
  autonomyMood: 'Devoted',
  willingToJoinMission: false,
};
const EXPECTED = [
  ['heir_e2e_seraphina', 'Seraphina Corvus', 'female', 'heir_female'],
  ['heir_e2e_lyra', 'Lyra Corvus', 'female', 'heir_female'],
  ['heir_e2e_aurelian', 'Aurelian Corvus', 'male', 'heir_male'],
];

const driver = await AppDriver.start({
  build: process.env.CIVIC_E2E_BUILD === '1',
  swiftshader: process.env.SWIFTSHADER === '1',
});
const rawSend = driver.cdp.send.bind(driver.cdp);
driver.cdp.send = (method, params = {}, timeoutMs = 15000) =>
  rawSend(method, params, timeoutMs === 15000 ? 45000 : timeoutMs);

const readWorld = () =>
  driver.cdp.evaluate(() => {
    const host = document.querySelector('[data-world-canvas]');
    const key = (name) => host?.getAttribute(name) ?? '';
    return {
      eligible: Number(key('data-highres-cast-eligible') || 0),
      applied: Number(key('data-highres-cast-applied') || 0),
      loaded: key('data-highres-cast-loaded'),
      female: Number(key('data-highres-heir-female') || 0),
      male: Number(key('data-highres-heir-male') || 0),
      animators: Number(key('data-highres-skeletal-animators') || 0),
      bones: Number(key('data-highres-skeletal-bones') || 0),
      moving: Number(key('data-highres-skeletal-moving') || 0),
      motion: Number(key('data-highres-skeletal-motion') || 0),
      labelsHidden: key('data-world-labels-hidden'),
    };
  });

try {
  await mkdir(OUT_DIR, { recursive: true });
  await driver.resetAndBoot('?autostart=1');
  await driver.navigateToWorld3D();
  await driver.waitFor(
    () => {
      const host = document.querySelector('[data-world-canvas]');
      const loaded = host?.getAttribute('data-highres-cast-loaded') ?? '';
      return loaded.includes('heir_female') && loaded.includes('heir_male');
    },
    30000,
    150,
    'The two new heir rigs did not finish loading into the world',
  );
  await driver.waitFor(
    () => {
      const host = document.querySelector('[data-world-canvas]');
      return Number(host?.getAttribute('data-highres-cast-applied') || 0) ===
        Number(host?.getAttribute('data-highres-cast-eligible') || 0);
    },
    20000,
    150,
    'High-res cast attachments did not settle before seeding',
  );
  const before = await readWorld();
  console.log('HEIR BEFORE', JSON.stringify(before));

  // Seed through the real Save dialog. Mutate the archive and click Load
  // Autosave in the SAME task so an autosave tick cannot overwrite the seed.
  await driver.activateButtonByText(/^Save$/i);
  await driver.waitFor(
    () => Boolean(document.querySelector('[aria-labelledby="save-load-modal-title"]')),
    5000,
    60,
    'The Save dialog did not open for the heir seed',
  );
  const seeded = await driver.cdp.evaluate((key, base) => {
    const archive = JSON.parse(localStorage.getItem(key) || 'null');
    const campaign = archive?.autosave?.payload?.campaign;
    if (!campaign) return 'no autosave campaign';
    const stats = { might: 26, agility: 28, intellect: 24, charisma: 30, cunning: 22, resilience: 28 };
    campaign.dynasty = {
      ...campaign.dynasty,
      spouseName: 'Livia Corvus',
      heirs: [
        {
          ...base,
          id: 'heir_e2e_seraphina',
          name: 'Seraphina Corvus',
          gender: 'female',
          stats: { ...stats },
          ageCycles: 20,
          doctrineFocus: 'Jurisprudence',
        },
        {
          ...base,
          id: 'heir_e2e_lyra',
          name: 'Lyra Corvus',
          gender: 'female',
          stats: { ...stats, might: 28 },
          ageCycles: 20,
          madchen: { enrolled: true, trainingCycles: 4, graduated: true },
        },
        {
          ...base,
          id: 'heir_e2e_aurelian',
          name: 'Aurelian Corvus',
          gender: 'male',
          stats: { ...stats },
          ageCycles: 19,
          isDesignatedHeir: true,
        },
      ],
    };
    localStorage.setItem(key, JSON.stringify(archive));
    const load = Array.from(document.querySelectorAll('[aria-labelledby="save-load-modal-title"] button')).find((button) =>
      /^Load Autosave$/i.test((button.textContent || '').trim()),
    );
    if (!load) return 'no Load Autosave button';
    load.click();
    return 'ok';
  }, SAVE_STORAGE_KEY, HEIR_BASE);
  assert.equal(seeded, 'ok', 'The atomic autosave seed + Load Autosave click must succeed');
  await driver.waitFor(
    () => !document.querySelector('[aria-labelledby="save-load-modal-title"]'),
    5000,
    80,
    'The Save dialog did not close after loading the heir archive',
  );
  await driver.waitFor(
    () => {
      const host = document.querySelector('[data-world-canvas]');
      return Number(host?.getAttribute('data-highres-heir-female') || 0) >= 2 &&
        Number(host?.getAttribute('data-highres-heir-male') || 0) >= 1 &&
        Number(host?.getAttribute('data-highres-cast-applied') || 0) ===
          Number(host?.getAttribute('data-highres-cast-eligible') || 0);
    },
    15000,
    150,
    'The seeded female and male heir rigs did not appear in the world',
  );
  const after = await readWorld();
  assert.ok(after.female >= 2, 'Two female heirs should use the high-res heir_female cast');
  assert.ok(after.male >= 1, 'The male heir should use the high-res heir_male cast');
  assert.ok(after.applied === after.eligible, 'Every eligible cast slot should be resolved after seeding');
  assert.ok(after.animators >= 35 && after.bones >= 19, 'The seeded heir rigs should remain skinned and animated');
  assert.ok(after.motion > 0 && after.moving > 0, 'The seeded world cast should motion after loading');
  assert.equal(after.labelsHidden, 'false', 'Labels should be visible before choosing the Domus portrait');

  // Roster identity: the actual seeded names must be rendered, with the roles
  // derived from the two female and one male archive entries.
  const roster = await driver.cdp.evaluate(() =>
    Array.from(document.querySelectorAll('[data-testid^="world3d-roster-entity_heir_"]')).map((el) => ({
      testid: el.getAttribute('data-testid'),
      text: (el.textContent || '').replace(/\s+/g, ' ').trim(),
    })),
  );
  for (const [, name] of EXPECTED) {
    assert.ok(roster.some((row) => row.text.includes(name)), `Roster should include ${name}`);
  }
  assert.equal(roster.length, 3, 'Exactly the three seeded heirs should be listed in the world roster');
  console.log('HEIR ROSTER', JSON.stringify(roster.map((row) => row.text.slice(0, 90))));

  // Entity → high-res rig contract. QA helper is read-only and returns the
  // projected position of every heir-labelled clone in the scene.
  const casts = await driver.cdp.evaluate(() => window.__lexWorldCastList?.() ?? []);
  for (const [id, , , rig] of EXPECTED) {
    const picked = casts.find((entry) => entry.entityId === `entity_heir_${id}`);
    assert.ok(picked, `QA cast list should contain entity_heir_${id}`);
    assert.equal(picked.id, rig, `${id} should render via ${rig}`);
  }
  const local = casts.filter((entry) => entry.entityId.startsWith('entity_heir_heir_e2e_'));
  assert.equal(local.length, 3, 'Three seeded high-res heir clones should be in the world');
  assert.equal(new Set(local.map((entry) => entry.entityId)).size, 3, 'Each heir should own a distinct clone');
  console.log('HEIR CAST', JSON.stringify(local));

  // Clicking the Domus family landmark must switch to the clear close camera
  // and auto-hide the overlapping nameplates, while Show Labels remains one click away.
  await openWorldTravel(driver);
  await driver.clickSelector('[data-testid="world3d-landmark-domus"]');
  await sleep(1200);
  await driver.waitFor(
    () => document.querySelector('[data-world-canvas]')?.getAttribute('data-world-labels-hidden') === 'true',
    3500,
    80,
    'The Domus portrait should hide the overlapping household labels',
  );
  const domusControls = await driver.cdp.evaluate(() => {
    const btn = document.querySelector('[data-testid="world3d-labels-toggle"]');
    return {
      hidden: document.querySelector('[data-world-canvas]')?.getAttribute('data-world-labels-hidden'),
      pressed: btn?.getAttribute('aria-pressed'),
      text: (btn?.textContent || '').replace(/\s+/g, ' ').trim(),
    };
  });
  assert.equal(domusControls.hidden, 'true');
  assert.equal(domusControls.pressed, 'true');
  assert.match(domusControls.text, /Show Labels/i);
  console.log('HEIR DOMUS CONTROLS', JSON.stringify(domusControls));
  const domusCasts = await driver.cdp.evaluate(() => window.__lexWorldCastList?.() ?? []);
  console.log('HEIR DOMUS CAST', JSON.stringify(domusCasts.filter((entry) => entry.entityId.startsWith('entity_heir_heir_e2e_'))));
  const screen = await driver.cdp.evaluate(() => {
    const r = document.querySelector('[data-world-canvas]')?.getBoundingClientRect();
    return r ? { left: r.left, right: r.right, top: r.top, bottom: r.bottom } : null;
  });
  assert.ok(screen, 'The world canvas must have a screen rectangle');
  const framedHeirs = domusCasts.filter((entry) => entry.entityId.startsWith('entity_heir_heir_e2e_'));
  assert.equal(framedHeirs.length, 3, 'All three seeded heirs should remain in the cast list after the Domus camera switch');
  for (const entry of framedHeirs) {
    assert.ok(entry.sx > screen.left + 18 && entry.sx < screen.right - 18 && entry.sy > screen.top + 18 && entry.sy < screen.bottom - 18, `The Domus camera should frame ${entry.entityId} on screen (got ${entry.sx},${entry.sy})`);
  }
  assert.ok(Math.max(...framedHeirs.map((entry) => entry.sx)) - Math.min(...framedHeirs.map((entry) => entry.sx)) >= 80, 'The three heirs should project to distinct screen columns, not overlap into one figure');

  // Let the load toast clear; frame the canvas top in the viewport; capture.
  await sleep(4500);
  await driver.cdp.evaluate(() => {
    const canvas = document.querySelector('[data-world-canvas]');
    canvas?.scrollIntoView({ block: 'start' });
    window.scrollBy(0, -70);
  });
  await sleep(500);
  const png = await driver.cdp.captureScreenshot();
  await writeFile(SHOT, png);
  const analysis = analyzePng(png);
  assert.ok(analysis.width >= 1200 && analysis.height >= 700, 'The heir portrait should be a full desktop screenshot');
  console.log('HEIR SHOT', JSON.stringify({ path: SHOT, bytes: png.length, width: analysis.width, height: analysis.height }));

  // Show Labels must restore the collision-filtered labels without leaving the view.
  await driver.cdp.evaluate(() => document.querySelector('[data-testid="world3d-labels-toggle"]')?.click());
  await sleep(700);
  assert.equal(await driver.cdp.evaluate(() => document.querySelector('[data-world-canvas]')?.getAttribute('data-world-labels-hidden')), 'false');
  // Return to a clean view (the seeded state is preserved), then enter immersive.
  await driver.cdp.evaluate(() => document.querySelector('[data-testid="world3d-labels-toggle"]')?.click());
  await sleep(400);
  await driver.clickSelector('[data-testid="world3d-immersive-enter"]');
  await sleep(900);
  const immersivePng = await driver.cdp.captureScreenshot();
  await writeFile(IMMERSIVE_SHOT, immersivePng);
  console.log('HEIR IMMERSIVE SHOT', JSON.stringify({ path: IMMERSIVE_SHOT, bytes: immersivePng.length }));

  const final = await readWorld();
  assert.equal(final.labelsHidden, 'true', 'Immersive family view should still have labels hidden');
  assert.ok(final.applied === final.eligible, 'High-res cast remains fully applied at the end');
  console.log('HEIR FINAL', JSON.stringify(final));

  await driver.clearErrorsAndAssertClean('heir identity');
  console.log('HEIR IDENTITY OK', JSON.stringify({ roster: roster.length, seeded: 3, female: after.female, male: after.male, animators: after.animators }));
} finally {
  await driver.close();
}
