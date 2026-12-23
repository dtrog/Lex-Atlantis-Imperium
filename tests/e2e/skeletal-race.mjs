#!/usr/bin/env node
/** Real Chrome proof that the newly rigged cast runs the Ludi Cursus 3D race with SkinnedMesh animation. */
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
  const h = document.querySelector('[data-testid="race-track-canvas"]');
  if (!h) return null;
  const num = (key) => Number(h.getAttribute(key) || 0);
  return {
    eligible: num('data-race-highres-eligible'), applied: num('data-race-highres-applied'),
    models: h.getAttribute('data-race-highres-models') || '', loaded: h.getAttribute('data-race-highres-loaded') || '',
    meshes: num('data-race-skeletal-meshes'), animators: num('data-race-skeletal-animators'),
    bones: num('data-race-skeletal-bones'), moving: num('data-race-skeletal-moving'),
    motion: num('data-race-skeletal-motion'), states: JSON.parse(h.getAttribute('data-race-skeletal-states') || '{}'),
  };
});
try {
  await driver.resetAndBoot('?autostart=1');
  await sleep(5000);
  await driver.clickNavTab(/^Polity$/i);
  await driver.clickSelector('[data-testid="polity-subtab-arena"]');
  await driver.clickButton(/Adopt \/ Tame/i);
  await driver.clickButton(/Open the Ludi Cursus/i);
  const raceCanvas = '[data-testid="race-track-canvas"] canvas';
  const info = await driver.waitForCanvasReady(raceCanvas, 240, 200);
  assert.ok(info.hasContext, 'Ludi Cursus race canvas must have a WebGL context');
  assert.equal(info.contextLost, false);
  assert.equal(info.glError, 0);
  phase = 'wait for all race skins';
  await driver.waitFor(() => {
    const h = document.querySelector('[data-testid="race-track-canvas"]');
    if (!h) return false;
    return Number(h.getAttribute('data-race-highres-eligible') || 0) > 0
      && h.getAttribute('data-race-highres-applied') === h.getAttribute('data-race-highres-eligible')
      && Number(h.getAttribute('data-race-skeletal-animators') || 0) > 0;
  }, 20000, 100, 'race skeletal cast did not apply');
  phase = 'active race screenshot';
  let active = null;
  for (let i = 0; i < 70; i += 1) {
    const s = await snap();
    if (s && s.applied === s.eligible && s.animators > 0 && s.moving > 0 && (s.states.move || 0) > 0) { active = s; break; }
    await sleep(90);
  }
  assert.ok(active, 'race skins never entered the moving clip while the race was live');
  await writeFile(OUT('race-skeletal-live.png'), await driver.cdp.captureScreenshot());
  assert.equal(active.eligible, active.applied, 'every race actor must use the skeletal cast');
  assert.ok(active.eligible >= 11, 'racers, Imperator and hazards should all be covered');
  assert.ok(active.animators >= 10, 'each high-res race actor gets its own skeletal animator');
  assert.ok(active.bones >= 20, 'both the 19-bone humanoid and 20-bone quadruped rigs must be live');
  assert.ok(active.meshes >= 100, 'the race stage must contain real SkinnedMeshes');
  assert.ok(active.motion > 0.0001, 'bones must be moving (not a static replacement mesh)');
  for (const model of ['hound', 'lion', 'executioner', 'vanguard']) assert.ok(active.models.includes(model), 'race cast should include ' + model);
  for (const model of ['citizen', 'vanguard', 'scribe', 'hound', 'lion', 'executioner', 'psychiatrist']) assert.ok(active.loaded.includes(model), 'loaded rig missing ' + model);
  assert.ok((active.states.idle || 0) > 0 && (active.states.move || 0) > 0, 'race should show both idle and moving skeletons');
  phase = 'race state sampling';
  const clipStatesSeen = new Set(Object.entries(active.states).filter(([, n]) => n > 0).map(([k]) => k));
  let maxMoving = active.moving; let maxMotion = active.motion; let sawFinish = false;
  for (let i = 0; i < 60; i += 1) {
    const s = await snap();
    if (s) {
      for (const [name, n] of Object.entries(s.states)) if (n > 0) clipStatesSeen.add(name);
      maxMoving = Math.max(maxMoving, s.moving); maxMotion = Math.max(maxMotion, s.motion);
    }
    const live = await driver.cdp.evaluate(() => Boolean(document.querySelector('[data-testid="race-track-canvas"]')));
    const finished = await driver.cdp.evaluate(() => Boolean(document.body.innerText.includes('OFFICIAL FINISH')));
    if (finished) { sawFinish = true; break; }
    if (!live) break;
    await sleep(160);
  }
  assert.ok(maxMoving >= 5 && maxMotion > 0.001, 'at least five racers must animate at speed');
  assert.ok(clipStatesSeen.has('move'), 'move clip must be present in the skeletal histogram');
  await driver.clearErrorsAndAssertClean('skeletal race');
  console.log('RACE SKELETAL', JSON.stringify({ eligible: active.eligible, applied: active.applied, models: active.models, animators: active.animators, bones: active.bones, meshes: active.meshes, initialStates: active.states, clipStatesSeen: [...clipStatesSeen], maxMoving, maxMotion, sawFinish }));
  console.log(JSON.stringify({ ok: true, screenshot: 'race-skeletal-live.png', eligible: active.eligible, applied: active.applied, animators: active.animators, bones: active.bones, meshes: active.meshes, initialMotion: active.motion, maxMoving, maxMotion, clipStatesSeen: [...clipStatesSeen], sawFinish }));
} catch (error) { console.error('FAILED AT PHASE:', phase); throw error; } finally { await driver.close(); }