#!/usr/bin/env node
/**
 * t85 — face-pass evidence: one fresh in-game capture of the rebuilt heir_female and heir_male (W2V2-10).
 * Seeds three enrolled Mädchen and two sons through the real Save dialog and
 * proves the 3D world no longer silently drops the fifth child at the old
 * four-heir cap. All five rigged children must be instantiated, listed in the
 * roster, and visible left-to-right under the wide Domus group camera.
 */
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, sleep } from './app-driver.mjs';
import { openWorldTravel } from './world-travel.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT_DIR = path.join(REPO_ROOT, 'docs', 'screenshots');
const SHOT = path.join(OUT_DIR, 'immersive-cast-face-pass-live.png');
const IMMERSIVE_SHOT = path.join(OUT_DIR, 'immersive-cast-face-pass-immersive-live.png');
const SAVE_STORAGE_KEY = 'lex_atlantis_imperium_slots_v2';
const SAVE_DIALOG = '[aria-labelledby="save-load-modal-title"]';
const HEIR_BASE = {
  generation: 2, bornCycle: 0, parentSpouseName: 'Livia Corvus', inheritedTraitIds: [],
  potentialStats: {}, doctrineFocus: 'Martial', isDesignatedHeir: false, tutoringLevel: 0,
  affinity: 22, politicalStance: 'Iron Tyranny', autonomyMood: 'Devoted', willingToJoinMission: false,
};
const EXPECTED = [
  ['heir_e2e_seraphina', 'Seraphina Corvus', 'female', 'heir_female'],
  ['heir_e2e_lyra', 'Lyra Corvus', 'female', 'heir_female'],
  ['heir_e2e_cornelia', 'Cornelia Corvus', 'female', 'heir_female'],
  ['heir_e2e_aurelian', 'Aurelian Corvus', 'male', 'heir_male'],
  ['heir_e2e_gaius', 'Gaius Corvus', 'male', 'heir_male'],
];

const driver = await AppDriver.start({ build: process.env.CIVIC_E2E_BUILD === '1' });
const rawSend = driver.cdp.send.bind(driver.cdp);
driver.cdp.send = (method, params = {}, timeoutMs = 15000) => rawSend(method, params, timeoutMs === 15000 ? 45000 : timeoutMs);
const readWorld = () => driver.cdp.evaluate(() => {
  const host = document.querySelector('[data-world-canvas]');
  const key = (name) => host?.getAttribute(name) ?? '';
  return { eligible: Number(key('data-highres-cast-eligible') || 0), applied: Number(key('data-highres-cast-applied') || 0),
    loaded: key('data-highres-cast-loaded'), female: Number(key('data-highres-heir-female') || 0), male: Number(key('data-highres-heir-male') || 0),
    animators: Number(key('data-highres-skeletal-animators') || 0), bones: Number(key('data-highres-skeletal-bones') || 0),
    moving: Number(key('data-highres-skeletal-moving') || 0), motion: Number(key('data-highres-skeletal-motion') || 0),
    labelsHidden: key('data-world-labels-hidden') };
});

try {
  await mkdir(OUT_DIR, { recursive: true });
  await driver.resetAndBoot('?autostart=1');
  await driver.navigateToWorld3D();
  await driver.waitFor(() => {
    const host = document.querySelector('[data-world-canvas]');
    const loaded = host?.getAttribute('data-highres-cast-loaded') ?? '';
    return loaded.includes('heir_female') && loaded.includes('heir_male');
  }, 30000, 150, 'The two Blender heir rigs did not finish loading');
  await driver.waitFor(() => {
    const host = document.querySelector('[data-world-canvas]');
    return Number(host?.getAttribute('data-highres-cast-applied') || 0) === Number(host?.getAttribute('data-highres-cast-eligible') || 0);
  }, 20000, 150, 'The initial high-res cast did not finish attaching');
  const before = await readWorld();
  await driver.activateButtonByText(/^Save$/i);
  await driver.waitFor(() => Boolean(document.querySelector('[aria-labelledby="save-load-modal-title"]')), 5000, 60, 'Save dialog did not open');
  const seeded = await driver.cdp.evaluate((key, base) => {
    const archive = JSON.parse(localStorage.getItem(key) || 'null');
    const camp = archive?.autosave?.payload?.campaign;
    if (!camp) return 'no campaign';
    const stats = { might: 26, agility: 28, intellect: 24, charisma: 30, cunning: 22, resilience: 28 };
    camp.dynasty = { ...camp.dynasty, spouseName: 'Livia Corvus', heirs: [
      { ...base, id: 'heir_e2e_seraphina', name: 'Seraphina Corvus', gender: 'female', stats: { ...stats }, ageCycles: 20, doctrineFocus: 'Martial', madchen: { enrolled: true, trainingCycles: 4, graduated: true } },
      { ...base, id: 'heir_e2e_lyra', name: 'Lyra Corvus', gender: 'female', stats: { ...stats, might: 28 }, ageCycles: 19, doctrineFocus: 'Marshal', madchen: { enrolled: true, trainingCycles: 2, graduated: false } },
      { ...base, id: 'heir_e2e_cornelia', name: 'Cornelia Corvus', gender: 'female', stats: { ...stats, intellect: 28 }, ageCycles: 18, doctrineFocus: 'Jurisprudence', madchen: { enrolled: true, trainingCycles: 3, graduated: false } },
      { ...base, id: 'heir_e2e_aurelian', name: 'Aurelian Corvus', gender: 'male', stats: { ...stats }, ageCycles: 19, isDesignatedHeir: true },
      { ...base, id: 'heir_e2e_gaius', name: 'Gaius Corvus', gender: 'male', stats: { ...stats }, ageCycles: 17, doctrineFocus: 'Jurisprudence' },
    ] };
    localStorage.setItem(key, JSON.stringify(archive));
    const button = Array.from(document.querySelectorAll('[aria-labelledby="save-load-modal-title"] button')).find((b) => /^Load Autosave$/i.test((b.textContent || '').trim()));
    if (!button) return 'no Load Autosave button';
    button.click();
    return camp.dynasty.heirs.map((heir) => heir.id + ':' + heir.gender).join(',');
  }, SAVE_STORAGE_KEY, HEIR_BASE);
  assert.match(seeded, /heir_e2e_gaius:male/, 'the five-child fixture must contain three daughters and two sons');
  await driver.waitFor(() => !document.querySelector('[aria-labelledby="save-load-modal-title"]'), 5000, 60, 'Save dialog did not close');
  await driver.waitFor(() => {
    const host = document.querySelector('[data-world-canvas]');
    return Number(host?.getAttribute('data-highres-heir-female') || 0) >= 5 && Number(host?.getAttribute('data-highres-heir-male') || 0) >= 2 && Number(host?.getAttribute('data-highres-cast-applied') || 0) === Number(host?.getAttribute('data-highres-cast-eligible') || 0);
  }, 20000, 180, 'The three-daughter two-son cast did not all instantiate after the load');
  const after = await readWorld();
  assert.equal(after.female, 5, 'three daughters plus the two yard rigs use the female rig');
  assert.equal(after.male, 2, 'both sons use the male rig — the fifth child must not be dropped');
  assert.equal(after.applied, after.eligible, 'every high-resolution cast member must attach');
  assert.ok(after.animators >= 35 && after.bones >= 19 && after.motion > 0, 'both new sons and all daughters must animate');
  console.log('HEIR HOUSEHOLD COUNTS', JSON.stringify({ before: { eligible: before.eligible, applied: before.applied, female: before.female, male: before.male }, after: { eligible: after.eligible, applied: after.applied, female: after.female, male: after.male, animators: after.animators, bones: after.bones, moving: after.moving, motion: after.motion } }));
  await openWorldTravel(driver);
  await driver.clickSelector('[data-testid="world3d-landmark-domus"]');
  await driver.waitFor(() => document.querySelector('[data-world-canvas]')?.getAttribute('data-world-labels-hidden') === 'true', 6000, 100, 'Domus did not enter its label-free family portrait');
  await sleep(4700);
  await driver.cdp.evaluate(() => { const c = document.querySelector('[data-world-canvas]'); c.scrollIntoView({ block: 'start' }); window.scrollBy(0, -70); });
  await sleep(500);
  const view = await driver.cdp.evaluate(() => {
    const canvas = document.querySelector('[data-world-canvas]');
    const rect = canvas.getBoundingClientRect();
    const cast = window.__lexWorldCastList ? window.__lexWorldCastList() : [];
    const roster = [...document.querySelectorAll('[data-testid^="world3d-roster-entity_heir_heir_e2e_"]')].map((row) => row.innerText.replace(/\s+/g, ' ').trim());
    return { rect: { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom, width: rect.width, height: rect.height }, cast, roster };
  });
  assert.equal(view.roster.length, 5, 'all three Mädchen and two sons must appear in the character roster');
  const cast = view.cast.filter((entry) => /^entity_heir_heir_e2e_/.test(entry.entityId || ''));
  assert.equal(cast.length, 5, 'all five dynamic heirs must be live in the 3D scene');
  assert.deepEqual(cast.map((entry) => entry.entityId), EXPECTED.map(([id]) => 'entity_heir_' + id), 'the five live entities must be the seeded household in order');
  assert.deepEqual(cast.map((entry) => entry.id), EXPECTED.map(([, , , model]) => model), 'three heir_female and two heir_male models must all be attached');
  for (const entry of cast) {
    assert.ok(entry.sx > view.rect.left + 20 && entry.sx < view.rect.right - 20, entry.entityId + ' must be horizontally inside the family frame');
    assert.ok(entry.sy > view.rect.top + 20 && entry.sy < view.rect.bottom - 20, entry.entityId + ' must be vertically inside the family frame');
  }
  for (let i = 1; i < cast.length; i += 1) assert.ok(cast[i].sx - cast[i - 1].sx >= 60, 'each child must have a separate left-to-right place in the wide family portrait');
  const shot = await driver.cdp.captureScreenshot();
  await writeFile(SHOT, shot);
  console.log('HEIR HOUSEHOLD CAST', JSON.stringify(cast.map((e) => ({ id: e.id, entityId: e.entityId, x: e.x, z: e.z, sx: e.sx, sy: e.sy }))));
  console.log('HEIR HOUSEHOLD ROSTER', JSON.stringify(view.roster));
  console.log('HEIR HOUSEHOLD SHOT', JSON.stringify({ path: SHOT, bytes: shot.length, width: 1440, height: 900 }));
  await driver.clickSelector('[data-testid="world3d-immersive-enter"]');
  await sleep(900);
  const immersive = await driver.cdp.captureScreenshot();
  await writeFile(IMMERSIVE_SHOT, immersive);
  await driver.clearErrorsAndAssertClean('heir household');
  console.log('HEIR HOUSEHOLD OK', JSON.stringify({ daughters: cast.filter((e) => e.id === 'heir_female').length, sons: cast.filter((e) => e.id === 'heir_male').length, eligible: after.eligible, applied: after.applied }));
} finally {
  await driver.close();
}