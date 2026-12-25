#!/usr/bin/env node
/**
 * Wave 46 — the high-resolution living cast and the reworked Amphitheatrum.
 *
 * Proves in real Chrome/WebGL that:
 *   - all twenty-five Blender GLBs load and every eligible placeholder rig is replaced;
 *   - the 33 civic rigs and 11 amphitheatre figures report full high-res coverage;
 *   - the enlarged pulvinar, high-res mob and humiliation gear are present;
 *   - the seeded battle-bound ally, slave and pet bring their equipped props
 *     into formation after the high-res swap (lift count equals equip count).
 *
 * Run with CIVIC_E2E_BUILD=1 to rebuild dist first.
 */
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, sleep } from './app-driver.mjs';
import { openWorldTravel } from './world-travel.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = (name) => path.join(REPO_ROOT, 'docs', 'screenshots', name);
const SAVE_KEY = 'lex_atlantis_imperium_slots_v2';
const ALL_HIGH_RES = ['citizen', 'vanguard', 'executioner', 'scribe', 'psychiatrist', 'hound', 'lion', 'heir_female', 'heir_male', 'murmillo_bulwark', 'retiarius_netcaster', 'barbarian_warlord', 'speculatrix_shade', 'praetoria_sentinel', 'matrona_consort', 'sovereign_male', 'sovereign_female', 'imperator', 'ancilla_alba', 'ancilla_oliva', 'ancilla_umbra', 'ancilla_bronze', 'guenevera', 'mercuria', 'jovia'];

// LANDMARK_CAMERAS.overview, used only to translate a known open-ground world
// point to canvas pixels for a REAL mouse walk (same projection as world-click-pick).
const OVERVIEW_CAMERA = { pos: [2.5, 26, 36], target: [2.4, 1.0, -4.2], fovDeg: 44 };
function projectOverview(world, aspect) {
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]); return [a[0] / l, a[1] / l, a[2] / l]; };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const z = norm(sub(OVERVIEW_CAMERA.pos, OVERVIEW_CAMERA.target));
  const x = norm(cross([0, 1, 0], z));
  const y = cross(z, x);
  const v = sub(world, OVERVIEW_CAMERA.pos);
  const cx = dot(v, x), cy = dot(v, y), cz = dot(v, z);
  assert.ok(cz < 0, 'projected ground point must be in front of the overview camera');
  const f = 1 / Math.tan((OVERVIEW_CAMERA.fovDeg * Math.PI) / 360);
  return { u: ((f / aspect) * cx / -cz) * 0.5 + 0.5, v: 1 - ((f * cy / -cz) * 0.5 + 0.5) };
}
async function projectToClient(world) {
  const info = await driver.getCanvasInfo('[data-testid="world3d-view"] canvas');
  assert.ok(info.found && info.width > 200 && info.height > 200, 'world canvas geometry not available');
  const { u, v } = projectOverview(world, info.width / info.height);
  assert.ok(u > 0.02 && u < 0.98 && v > 0.02 && v < 0.98, 'projected open ground is outside the canvas');
  return { x: info.x + info.width * u, y: info.y + info.height * v };
}

const driver = await AppDriver.start({ build: process.env.CIVIC_E2E_BUILD === '1' });
// This suite runs two consecutive 30+ high-res renders; on a busy workstation a
// Runtime.evaluate reply can take longer than the generic 15 s CDP default.
// Keep the wait semantics but give replies a longer budget for this suite only.
const rawCdpSend = driver.cdp.send.bind(driver.cdp);
driver.cdp.send = (method, params = {}, timeoutMs = 15000) => rawCdpSend(method, params, timeoutMs === 15000 ? 45000 : timeoutMs);
const snap = () => driver.cdp.evaluate(() => {
  const h = document.querySelector('[data-world-canvas]');
  if (!h) return null;
  return {
    loaded: h.getAttribute('data-highres-cast-loaded') || '',
    failed: h.getAttribute('data-highres-cast-failed') || '',
    applied: Number(h.getAttribute('data-highres-cast-applied') || 0),
    eligible: Number(h.getAttribute('data-highres-cast-eligible') || 0),
    arenaMob: Number(h.getAttribute('data-arena-highres-mob') || 0),
    arenaEligible: Number(h.getAttribute('data-arena-highres-eligible') || 0),
    arenaGear: (h.getAttribute('data-arena-humiliation-gear') || '').split(',').filter(Boolean),
    arenaVicious: h.getAttribute('data-arena-vicious-atmosphere') || '',
    retinueGear: Number(h.getAttribute('data-highres-retinue-gear') || 0),
    retinueCount: Number(h.getAttribute('data-living-retinue') || 0),
    retinueNames: h.getAttribute('data-living-retinue-names') || '',
    retinueGearNames: h.getAttribute('data-living-retinue-gear') || '',
    followDistance: Number(h.getAttribute('data-living-retinue-max-distance') || 0),
    skeletalAnimators: Number(h.getAttribute('data-highres-skeletal-animators') || 0),
    skeletalBones: Number(h.getAttribute('data-highres-skeletal-bones') || 0),
    skeletalMoving: Number(h.getAttribute('data-highres-skeletal-moving') || 0),
    skeletalMotion: Number(h.getAttribute('data-highres-skeletal-motion') || 0),
    skeletalStates: JSON.parse(h.getAttribute('data-highres-skeletal-states') || '{}'),
    arenaSkeletalMeshes: Number(h.getAttribute('data-arena-skeletal-meshes') || 0),
    arenaSkeletalState: JSON.parse(h.getAttribute('data-arena-skeletal-state') || '{}'),
  };
});

async function waitForCast() {
  await driver.waitFor(() => Boolean(document.querySelector('[data-world-canvas]')), 12000, 50, 'world canvas did not mount');
  await driver.waitFor(() => Boolean(document.querySelector('[data-atmosphere-sky-loaded="1"]') && document.querySelector('[data-atmosphere-water-loaded="1"]') && document.querySelector('[data-atmosphere-aquila-loaded="1"]')), 30000, 80, 'atmosphere plates did not load');
  await driver.waitFor((ids) => {
    const loaded = (document.querySelector('[data-world-canvas]')?.getAttribute('data-highres-cast-loaded') || '').split(',');
    return ids.every((id) => loaded.includes(id));
  }, 40000, 120, 'all twenty-five high-resolution GLBs did not load', [ALL_HIGH_RES]);
  await driver.waitFor(() => {
    const h = document.querySelector('[data-world-canvas]');
    const applied = Number(h?.getAttribute('data-highres-cast-applied') || 0);
    const eligible = Number(h?.getAttribute('data-highres-cast-eligible') || 0);
    const mob = Number(h?.getAttribute('data-arena-highres-mob') || 0);
    const arenaEligible = Number(h?.getAttribute('data-arena-highres-eligible') || 0);
    return Boolean(applied > 20 && applied === eligible && arenaEligible > 0 && mob === arenaEligible);
  }, 12000, 120, 'high-resolution coverage never reached applied === eligible');
  await driver.waitFor(() => {
    const h = document.querySelector('[data-world-canvas]');
    return Boolean(Number(h?.getAttribute('data-highres-skeletal-animators') || 0) >= 44
      && Number(h?.getAttribute('data-highres-skeletal-bones') || 0) >= 19
      && Number(h?.getAttribute('data-highres-skeletal-motion') || 0) > 0
      && h?.getAttribute('data-arena-skeletal-state'));
  }, 15000, 120, 'skeletal animators did not become live after the rigged GLBs loaded');
}

async function readArenaSkeletalState() {
  return driver.cdp.evaluate(() => JSON.parse(document.querySelector('[data-world-canvas]')?.getAttribute('data-arena-skeletal-state') || '{}'));
}

async function settleCanvasTop(pad = 70) {
  await driver.cdp.evaluate((p) => {
    const canvas = document.querySelector('[data-world-canvas]');
    if (!canvas) return;
    canvas.scrollIntoView({ block: 'start' });
    window.scrollBy(0, -p);
  }, pad);
  await sleep(350);
}

let phase = 'boot';
try {
  await driver.resetAndBoot('?autostart=1', { unlockStage: 'citizen' });
  await sleep(450);
  if (!(await driver.cdp.evaluate(() => Boolean(document.querySelector('[data-testid="world3d-view"]'))))) {
    await driver.clickNavTab(/^3D Imperium$/i);
  }
  await waitForCast();
  phase = 'initial cast';
  let s = await snap();
  assert.ok(s, 'world canvas should expose its high-res coverage counters');
  const loaded = s.loaded.split(',').filter(Boolean).sort();
  assert.deepEqual(loaded, [...ALL_HIGH_RES].sort(), 'all twenty-five high-resolution Blender GLBs must load');
  assert.equal(s.failed, '', 'no high-resolution GLB may fail');
  assert.equal(s.applied, s.eligible, 'every eligible civic placeholder rig must be replaced');
  // 25-id single-model roster (t87): a probe on this bundle reads applied 34 /
  // eligible 34, 50 world skeletal animators, 262 arena skinned meshes and
  // 11/11 amphitheatre seats. The floors are recomputed against those numbers
  // (30 / 44 / 44) and keep their old spirit: a cast that silently falls back
  // to placeholders, or an animator layer that stops registering, still fails.
  assert.ok(s.applied >= 30, 'the complete civic living cast should be replaced (expected at least 30)');
  assert.equal(s.arenaMob, s.arenaEligible, 'every amphitheatre placeholder slot must be high-resolution');
  assert.ok(s.arenaMob >= 10, 'the amphitheatre mob + royal pulvinar should be populated');
  assert.match(s.arenaVicious, /imperator-pulvinar/);
  assert.match(s.arenaVicious, /vicious-mob/);
  assert.match(s.arenaVicious, /humiliation-gear/);
  for (const id of ['rubber_chicken', 'pacifier_scepter', 'cap_and_bells', 'thorn_crown', 'gilded_manacles', 'shock_collar', 'wooden_rudis']) {
    assert.ok(s.arenaGear.includes(id), 'arena humiliation gear should include ' + id);
  }
  assert.equal(s.retinueCount, 1, 'default Brutus the battle hound is already battle-bound');
  assert.match(s.retinueNames, /Brutus/);
  assert.ok(s.skeletalAnimators >= 44, 'skinned animators should cover the whole high-res cast and arena: ' + s.skeletalAnimators);
  assert.ok(s.skeletalBones >= 20, 'the runtime has both 19-bone humanoid and 20-bone quadruped rigs');
  assert.ok(s.skeletalMotion > 0 && s.skeletalMoving > 0, 'real skeleton tracks must rotate, not just exist');
  assert.equal(Object.values(s.skeletalStates).reduce((a, b) => a + b, 0), s.skeletalAnimators, 'clip histogram enumerates every animator');
  assert.ok(s.arenaSkeletalMeshes >= 44, 'arena group should contain real SkinnedMeshes: ' + s.arenaSkeletalMeshes);

  phase = 'overview';
  await openWorldTravel(driver);
  await driver.cdp.evaluate(() => document.querySelector('[data-testid="world3d-landmark-overview"]')?.click());
  await sleep(1300);
  await sleep(4500); // let the autosave toast fade before the clean overview plate
  await settleCanvasTop(70);
  await writeFile(OUT('highres-cast-overview-live.png'), await driver.cdp.captureScreenshot());
  phase = 'palace';
  await openWorldTravel(driver);
  await driver.cdp.evaluate(() => document.querySelector('[data-testid="world3d-landmark-palace"]')?.click());
  await sleep(1300);
  await settleCanvasTop(70);
  await writeFile(OUT('highres-cast-palace-live.png'), await driver.cdp.captureScreenshot());
  phase = 'amphitheatre';
  await openWorldTravel(driver);
  await driver.cdp.evaluate(() => document.querySelector('[data-testid="world3d-landmark-gladiators"]')?.click());
  await sleep(1300);
  await settleCanvasTop(70);
  await writeFile(OUT('arena-highres-mob-live.png'), await driver.cdp.captureScreenshot());
  assert.equal(await driver.cdp.evaluate(() => document.querySelector('[data-world-canvas]')?.getAttribute('data-world-arena-focus')), '1', 'the arena landmark should enable its focused camera');


  // Seed a real battle-bound trio using the archive fields the Polity enlist
  // buttons write: active ally, active slave and active pet. Loadouts use the
  // same kind:id keys as arenaWeaponForFighter.
  phase = 'retinue seed';
  const seeded = await driver.cdp.evaluate((key) => {
    const archive = JSON.parse(localStorage.getItem(key) || 'null');
    const camp = archive?.autosave?.payload?.campaign;
    if (!camp) return 'no autosave campaign';
    const ally = camp.autonomousAgents?.find((a) => a.id === 'agent_aurelia') || camp.autonomousAgents?.[0];
    const pet = camp.pets?.find((p) => p.id === camp.activePetId) || camp.pets?.[0];
    if (!ally || !pet) return 'missing ally or pet';
    camp.activeAllySupport = { id: ally.id, name: ally.name, roleTag: ally.officeTitle || 'Ally', source: 'Citizen', attack: 24, maxHp: 64 };
    const slaveId = 'slave_e2e_retinue_lyra';
    camp.slaves = [
      ...(camp.slaves || []).filter((slave) => slave.id !== slaveId),
      { id: slaveId, name: 'Lyra the Unbroken', gender: 'male', origin: 'E2E retinue', capturedCycle: 1, stats: { ...ally.stats }, working: false, health: 86, workRate: 50, rations: 'full' },
    ];
    camp.activeSlaveId = slaveId;
    camp.activePetId = pet.id;
    camp.arenaWeaponLoadouts = {
      ...(camp.arenaWeaponLoadouts || {}),
      ['ally:' + ally.id]: 'rubber_chicken',
      ['slave:' + slaveId]: 'cap_and_bells',
      ['beast:' + pet.id]: 'pacifier_scepter',
    };
    localStorage.setItem(key, JSON.stringify(archive));
    return ally.name + '|' + slaveId + '|' + pet.id;
  }, SAVE_KEY);
  assert.notEqual(seeded, 'no autosave campaign', seeded);
  assert.notEqual(seeded, 'missing ally or pet', seeded);
  assert.match(seeded, /\|/, 'retinue seed should return the three ids');

  // Load in place through the real Save/Load dialog. A reload would trigger the
  // app's beforeunload autosave and overwrite this hand-seeded archive.
  const SAVE_DIALOG = '[aria-labelledby="save-load-modal-title"]';
  await sleep(600);
  await driver.activateButtonByText(/^Save$/i);
  await driver.waitFor(() => Boolean(document.querySelector('[aria-labelledby="save-load-modal-title"]')), 5000, 40, 'Save dialog did not open for the retinue fixture');
  await driver.waitFor(() => Array.from(document.querySelectorAll('[aria-labelledby="save-load-modal-title"] button')).some((b) => /^Load Autosave$/i.test((b.textContent || '').trim())), 5000, 40, 'Load Autosave did not appear');
  await driver.activateButtonByText(/^Load Autosave$/i, SAVE_DIALOG);
  await driver.waitFor(() => !document.querySelector('[aria-labelledby="save-load-modal-title"]'), 5000, 40, 'Save dialog did not close after load');
  await sleep(900);
  await waitForCast();
  await driver.waitFor(() => Number(document.querySelector('[data-world-canvas]')?.getAttribute('data-living-retinue') || 0) === 3, 6000, 80, 'three battle-bound followers did not appear');
  await driver.waitFor(() => Number(document.querySelector('[data-world-canvas]')?.getAttribute('data-highres-retinue-gear') || 0) >= 3, 8000, 100, 'battle-bound gear did not survive the high-res lift');
  await driver.waitFor(() => { const v = Number(document.querySelector('[data-world-canvas]')?.getAttribute('data-living-retinue-max-distance') || 0); return v > 0.5 && v < 4.5; }, 6000, 120, 'retinue never settled in wedge formation behind the sovereign');
  const followBefore = Number(await driver.cdp.evaluate(() => document.querySelector('[data-world-canvas]')?.getAttribute('data-living-retinue-max-distance') || 0));
  phase = 'retinue proof snap';
  s = await snap();
  phase = 'retinue proof asserts';
  assert.equal(s.retinueCount, 3, 'ally + slave + pet should form a three-strong retinue');
  assert.match(s.retinueNames, /Aurelia-VII/);
  assert.match(s.retinueNames, /Lyra the Unbroken/);
  assert.match(s.retinueNames, /Brutus/);
  assert.match(s.retinueGearNames, /Ceremonial Rubber Chicken/);
  assert.match(s.retinueGearNames, /Motley Cap & Bells/);
  assert.match(s.retinueGearNames, /Pacifier Scepter/);
  assert.equal(s.retinueGear, 3, 'all three equipped retinue props must be lifted onto the high-res rig scale');
  assert.equal(s.applied, s.eligible, 'full high-res coverage must survive the restored archive');
  const chips = await driver.cdp.evaluate(() => ['ally', 'slave', 'pet'].map((kind) => {
    const el = document.querySelector('[data-testid="world3d-retinue-' + kind + '"]');
    return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : null;
  }));
  for (const [i, kind] of ['ally', 'slave', 'pet'].entries()) {
    assert.ok(chips[i], 'missing retinue chip ' + kind);
    assert.match(chips[i], /following/i);
  }
  phase = 'retinue overview'; await openWorldTravel(driver); await driver.cdp.evaluate(() => document.querySelector('[data-testid="world3d-landmark-overview"]')?.click());
  await sleep(1300);
  await sleep(4500); // let the autosave toast fade
  phase = 'retinue overview capture'; await settleCanvasTop(40);
  await writeFile(OUT('highres-retinue-live.png'), await driver.cdp.captureScreenshot());
  phase = 'retinue gear capture'; await driver.cdp.evaluate(() => document.querySelector('[data-testid="world3d-retinue"]')?.scrollIntoView({ block: 'center' }));
  await sleep(300);
  await writeFile(OUT('highres-retinue-gear-live.png'), await driver.cdp.captureScreenshot());

  // Real-ground click: the hero walks, and the three high-res followers must
  // remain in a tight moving wedge instead of staying at their old spots.
  phase = 'retinue walk';
  await settleCanvasTop(70);
  const walkPoint = await projectToClient([1.0, 0, 9.1]);
  const hit = await driver.cdp.evaluate((x, y) => document.elementFromPoint(x, y)?.tagName.toLowerCase() || 'none', walkPoint.x, walkPoint.y);
  assert.equal(hit, 'canvas', 'the retinue walk point must hit the actual world canvas');
  await driver.cdp.mouseClick(walkPoint.x, walkPoint.y);
  await driver.waitFor(() => /Sovereign:\s*MOVE/i.test(document.querySelector('[data-testid="world3d-sovereign-state"]')?.textContent || ''), 1800, 40, 'real ground click did not start the sovereign walk');
  let followMaxDuringWalk = 0;
  let followSamples = 0;
  for (let i = 0; i < 30; i += 1) {
    await sleep(100);
    const value = Number(await driver.cdp.evaluate(() => document.querySelector('[data-world-canvas]')?.getAttribute('data-living-retinue-max-distance') || 0));
    assert.ok(Number.isFinite(value) && value > 0, 'retinue follow-distance proof hook should stay live while walking');
    followSamples += 1;
    followMaxDuringWalk = Math.max(followMaxDuringWalk, value);
    const hud = await driver.cdp.evaluate(() => document.querySelector('[data-testid="world3d-sovereign-state"]')?.textContent || '');
    if (i > 2 && /Sovereign:\s*IDLE/i.test(hud)) break;
  }
  await driver.waitFor(() => /Sovereign:\s*IDLE/i.test(document.querySelector('[data-testid="world3d-sovereign-state"]')?.textContent || ''), 6000, 50, 'sovereign did not arrive after the follow walk');
  await sleep(650);
  const followAfter = Number(await driver.cdp.evaluate(() => document.querySelector('[data-world-canvas]')?.getAttribute('data-living-retinue-max-distance') || 0));
  assert.ok(followBefore > 0.5 && followBefore < 4.5, 'followers start close behind the hero: ' + followBefore);
  assert.ok(followSamples >= 3, 'expected sampled follow-distance during the walk');
  assert.ok(followMaxDuringWalk < 4.8, 'followers stayed attached through the actual walk: ' + followMaxDuringWalk);
  assert.ok(followAfter < 3.8, 'followers settled back into wedge after the walk: ' + followAfter);
  console.log('FOLLOW', JSON.stringify({ before: followBefore, maxDuringWalk: followMaxDuringWalk, after: followAfter, samples: followSamples, click: walkPoint }));

  await driver.clearErrorsAndAssertClean('high-resolution living cast and amphitheatre');
  console.log(JSON.stringify({
    ok: true,
    loaded,
    cast: { applied: s.applied, eligible: s.eligible },
    amphitheatre: { mob: s.arenaMob, eligible: s.arenaEligible, gear: s.arenaGear, vicious: s.arenaVicious },
    retinue: { count: s.retinueCount, names: s.retinueNames, gear: s.retinueGearNames, liftedGear: s.retinueGear, followDistanceBefore: followBefore, followDistanceMaxDuringWalk: followMaxDuringWalk, followDistanceAfter: followAfter, followSamples },
    skeletal: { animators: s.skeletalAnimators, bones: s.skeletalBones, moving: s.skeletalMoving, motion: s.skeletalMotion, states: s.skeletalStates, arenaSkinnedMeshes: s.arenaSkeletalMeshes },
    screenshots: ['highres-cast-overview-live.png', 'highres-cast-palace-live.png', 'arena-highres-mob-live.png', 'highres-retinue-live.png', 'highres-retinue-gear-live.png'],
  }, null, 2));
} catch (error) {
  console.error('FAILED AT PHASE:', phase);
  throw error;
} finally {
  await driver.close();
}
