#!/usr/bin/env node
/** Real Chrome/WebGL proof that SkinnedMesh joints drive the live Amphitheatrum duel. */
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, sleep } from './app-driver.mjs';
import { openWorldTravel } from './world-travel.mjs';
const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = (name) => path.join(REPO_ROOT, 'docs', 'screenshots', name);
const driver = await AppDriver.start({ build: process.env.CIVIC_E2E_BUILD === '1' });
const rawCdpSend = driver.cdp.send.bind(driver.cdp);
driver.cdp.send = (method, params = {}, timeoutMs = 15000) => rawCdpSend(method, params, timeoutMs === 15000 ? 45000 : timeoutMs);
let phase = 'boot';
try {
  await driver.resetAndBoot('?autostart=1', { unlockStage: 'citizen' });
  await sleep(450);
  if (!(await driver.cdp.evaluate(() => Boolean(document.querySelector('[data-testid="world3d-view"]'))))) await driver.clickNavTab(/^3D Imperium$/i);
  await driver.waitFor(() => Boolean(document.querySelector('[data-world-canvas]')?.getAttribute('data-highres-cast-loaded')?.includes('lion')), 60000, 120, 'rigged cast did not load');
  await driver.waitFor(() => { const h = document.querySelector('[data-world-canvas]'); return Boolean(Number(h?.getAttribute('data-highres-skeletal-animators') || 0) >= 44 && Number(h?.getAttribute('data-arena-skeletal-meshes') || 0) >= 44 && h?.getAttribute('data-arena-skeletal-state')); }, 20000, 120, 'arena skinned meshes did not become live');
  phase = 'open amphitheatre';
  await openWorldTravel(driver);
  await driver.cdp.evaluate(() => document.querySelector('[data-testid="world3d-landmark-gladiators"]')?.click());
  await sleep(800);
  await driver.cdp.evaluate(() => { const c = document.querySelector('[data-world-canvas]'); if (c) { c.scrollIntoView({ block: 'start' }); window.scrollBy(0, -70); } });
  await sleep(350);
  const base = await driver.cdp.evaluate(() => { const h = document.querySelector('[data-world-canvas]'); return { animators: Number(h?.getAttribute('data-highres-skeletal-animators') || 0), bones: Number(h?.getAttribute('data-highres-skeletal-bones') || 0), arenaMeshes: Number(h?.getAttribute('data-arena-skeletal-meshes') || 0), state: JSON.parse(h?.getAttribute('data-arena-skeletal-state') || '{}') }; });
  assert.ok(base.animators >= 44, 'skeletal animators must cover cast and arena');
  assert.ok(base.bones >= 20, '19-bone humanoid and 20-bone quadruped rigs must both be live');
  assert.ok(base.arenaMeshes >= 44, 'the arena group must contain real SkinnedMeshes');
  const phasesSeen = new Set(); const clipStatesSeen = new Set();
  const actorsSeen = { murmillo: new Set(), retiarius: new Set(), lion: new Set() };
  let arenaBoutMax = 0;
  phase = 'amphitheatre skeletal cycle';
  for (let i = 0; i < 85; i += 1) {
    const [st, hist] = await driver.cdp.evaluate(() => { const h = document.querySelector('[data-world-canvas]'); return [JSON.parse(h?.getAttribute('data-arena-skeletal-state') || '{}'), JSON.parse(h?.getAttribute('data-highres-skeletal-states') || '{}')]; });
    if (st.phase) phasesSeen.add(st.phase);
    if (Number.isFinite(st.bout)) arenaBoutMax = Math.max(arenaBoutMax, st.bout);
    for (const who of Object.keys(actorsSeen)) if (st[who]) actorsSeen[who].add(st[who]);
    for (const [name, count] of Object.entries(hist)) if (Number(count) > 0) clipStatesSeen.add(name);
    if (phasesSeen.size === 7 && actorsSeen.murmillo.has('attack') && actorsSeen.retiarius.has('attack') && actorsSeen.lion.has('attack') && (actorsSeen.murmillo.has('defeat') || actorsSeen.retiarius.has('defeat') || actorsSeen.lion.has('defeat'))) break;
    await sleep(170);
  }
  assert.equal(phasesSeen.size, 7, 'all seven arena duel phases should run: ' + [...phasesSeen].join(','));
  for (const who of Object.keys(actorsSeen)) assert.ok(actorsSeen[who].has('attack'), who + ' must show a skeletal attack state: ' + [...actorsSeen[who]].join(','));
  assert.ok(actorsSeen.murmillo.has('hit') && actorsSeen.retiarius.has('hit'), 'gladiators must react to strikes');
  assert.ok(actorsSeen.murmillo.has('defeat') || actorsSeen.retiarius.has('defeat') || actorsSeen.lion.has('defeat'), 'one gladiator must play the skeletal defeat clip');
  for (const name of ['idle', 'move', 'attack', 'hit', 'defeat']) assert.ok(clipStatesSeen.has(name), 'skeletal clip histogram should show ' + name);
  assert.ok(arenaBoutMax >= 1, 'the skeletal duel should complete at least one bout');
  console.log('ARENA SKELETAL', JSON.stringify({ phases: [...phasesSeen], clips: [...clipStatesSeen], actors: Object.fromEntries(Object.entries(actorsSeen).map(([k, v]) => [k, [...v]])), bout: arenaBoutMax, meshes: base.arenaMeshes }));
  phase = 'amphitheatre skeletal zoom';
  await driver.wheelCanvas('[data-world-canvas] canvas', -420);
  await sleep(500);
  let skeletalShot = false;
  for (let i = 0; i < 50; i += 1) {
    const st = JSON.parse(await driver.cdp.evaluate(() => document.querySelector('[data-world-canvas]')?.getAttribute('data-arena-skeletal-state') || '{}'));
    if (['murmillo_slash', 'retiarius_thrust', 'lion_pounce', 'finisher_defeat'].includes(st.phase)) {
      await writeFile(OUT('arena-skeletal-duel-live.png'), await driver.cdp.captureScreenshot());
      skeletalShot = true; break;
    }
    await sleep(120);
  }
  assert.ok(skeletalShot, 'could not capture an active skeletal duel phase after zooming');
  await driver.clearErrorsAndAssertClean('skeletal arena duel');
  console.log(JSON.stringify({ ok: true, animators: base.animators, bones: base.bones, arenaSkinnedMeshes: base.arenaMeshes, phases: [...phasesSeen], clips: [...clipStatesSeen], actors: Object.fromEntries(Object.entries(actorsSeen).map(([k, v]) => [k, [...v]])), bout: arenaBoutMax, screenshot: 'arena-skeletal-duel-live.png' }, null, 2));
} catch (error) { console.error('FAILED AT PHASE:', phase); throw error; } finally { await driver.close(); }
