#!/usr/bin/env node
/** Real Chrome proof that turn-based battle actors run the skinned high-res cast, with actual move/attack/hit clips. */
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, sleep } from './app-driver.mjs';
const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = (name) => path.join(REPO_ROOT, 'docs', 'screenshots', name);
const driver = await AppDriver.start({ build: process.env.CIVIC_E2E_BUILD === '1' });
const rawCdpSend = driver.cdp.send.bind(driver.cdp);
driver.cdp.send = (method, params = {}, timeoutMs = 15000) => rawCdpSend(method, params, timeoutMs === 15000 ? 45000 : timeoutMs);
let phase = 'boot';
const snap = () => driver.cdp.evaluate(() => {
  const h = document.querySelector('[data-testid="combat-arena-3d"] canvas')?.parentElement;
  if (!h) return null;
  const num = (key) => Number(h.getAttribute(key) || 0);
  return {
    eligible: num('data-battle-highres-eligible'), applied: num('data-battle-highres-applied'),
    models: h.getAttribute('data-battle-highres-models') || '', meshes: num('data-battle-skeletal-meshes'),
    animators: num('data-battle-skeletal-animators'), bones: num('data-battle-skeletal-bones'),
    moving: num('data-battle-skeletal-moving'), motion: num('data-battle-skeletal-motion'),
    states: JSON.parse(h.getAttribute('data-battle-skeletal-states') || '{}'),
  };
});
try {
  await driver.resetAndBoot('?autostart=1');
  await sleep(5000);
  await driver.launchSkirmish();
  phase = 'wait for battle skinned cast';
  await driver.waitFor(() => {
    const h = document.querySelector('[data-testid="combat-arena-3d"] canvas')?.parentElement;
    if (!h) return false;
    return Number(h.getAttribute('data-battle-highres-eligible') || 0) > 0
      && h.getAttribute('data-battle-highres-applied') === h.getAttribute('data-battle-highres-eligible')
      && Number(h.getAttribute('data-battle-skeletal-animators') || 0) > 0;
  }, 40000, 160, 'battle skeletal cast did not apply');
  await sleep(300);
  const base = await snap();
  assert.ok(base, 'battle host disappeared');
  assert.equal(base.applied, base.eligible, 'every battle actor should use the high-res skinned cast');
  assert.ok(base.eligible >= 9, 'player squad, enemies, Imperator and guards must be covered');
  assert.ok(base.animators >= 9, 'each actor needs a skeletal animator');
  assert.ok(base.bones >= 20, 'humanoid and beast bone rigs must be live');
  assert.ok(base.meshes >= 100, 'battle stage must contain real SkinnedMeshes');
  assert.ok(base.motion > 0.0001 && base.moving > 0, 'idle bones must already be moving');
  for (const model of ['sovereign_male', 'murmillo_bulwark', 'executioner', 'hound', 'vanguard', 'speculatrix_shade']) assert.ok(base.models.includes(model), 'battle cast should include ' + model);
  const seen = new Set(); const record = (s) => { if (!s) return; for (const [name, n] of Object.entries(s.states)) if (n > 0) seen.add(name); }; record(base);
  let maxMotion = base.motion;
  const tiles = await driver.getGridTiles();
  const valerius = tiles.find((t) => t.unitName === 'Valerius Corvus');
  const enforcer = tiles.find((t) => t.unitName === 'Compliance Enforcer');
  assert.ok(valerius && enforcer, 'expected the seeded skirmish units');
  const moveTile = tiles.find((t) => t.x === valerius.x + 1 && t.y === valerius.y);
  assert.ok(moveTile && !moveTile.unitName && !/Wall/.test(moveTile.ariaLabel || ''), 'expected a legal Stone step toward the Enforcer');
  phase = 'skeletal move';
  await driver.clickTile(moveTile.x, moveTile.y);
  let sawMove = false;
  for (let i = 0; i < 45; i += 1) {
    const s = await snap(); record(s);
    if (s) { maxMotion = Math.max(maxMotion, s.motion); if ((s.states.move || 0) > 0) { sawMove = true; break; } }
    await sleep(40);
  }
  assert.ok(sawMove, 'moving Valerius must put him in the skeletal move clip');
  phase = 'skeletal attack';
  await driver.clickAbility(1);
  await driver.clickTile(enforcer.x, enforcer.y);
  let sawAttack = false; let sawHit = false; let shot = false;
  for (let i = 0; i < 60; i += 1) {
    const s = await snap(); record(s);
    if (s) {
      maxMotion = Math.max(maxMotion, s.motion);
      if ((s.states.attack || 0) > 0) sawAttack = true;
      if ((s.states.hit || 0) > 0) sawHit = true;
      if (!shot && sawAttack) { await driver.cdp.evaluate(() => window.scrollTo(0, 0)); await sleep(30); await writeFile(OUT('battle-skeletal-attack-live.png'), await driver.cdp.captureScreenshot()); shot = true; }
    }
    if (sawAttack && sawHit) break;
    await sleep(35);
  }
  assert.ok(sawAttack, 'firing Imperial Carbine must start a skeletal attack clip');
  assert.ok(sawHit, 'the struck Enforcer must play a skeletal hit reaction');
  assert.ok(shot, 'the active attack screenshot was not captured');
  for (const clip of ['idle', 'move', 'attack', 'hit']) assert.ok(seen.has(clip), 'battle skeletal histogram should show ' + clip);
  assert.ok(maxMotion > 0.001, 'bone motion amplitude must be real, not a static mesh swap');
  await driver.clearErrorsAndAssertClean('skeletal battle');
  console.log('BATTLE SKELETAL', JSON.stringify({ eligible: base.eligible, applied: base.applied, models: base.models, animators: base.animators, bones: base.bones, meshes: base.meshes, baseStates: base.states, clipsSeen: [...seen], maxMotion, moveTile: [moveTile.x, moveTile.y], target: [enforcer.x, enforcer.y], screenshot: 'battle-skeletal-attack-live.png' }));
  console.log(JSON.stringify({ ok: true, screenshot: 'battle-skeletal-attack-live.png', eligible: base.eligible, applied: base.applied, animators: base.animators, bones: base.bones, meshes: base.meshes, clipsSeen: [...seen], maxMotion, moveTile: [moveTile.x, moveTile.y], target: [enforcer.x, enforcer.y] }));
} catch (error) { console.error('FAILED AT PHASE:', phase); throw error; } finally { await driver.close(); }