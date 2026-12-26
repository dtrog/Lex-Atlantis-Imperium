#!/usr/bin/env node
/**
 * Wave 201 proof — the whole living Imperium stands in the 3D world.
 *
 * Boots the real app into the 3D Imperium, waits until the dynamic actors
 * settle, then asserts from the DOM markers written by rebuildDynamicActors:
 *   - every living autonomous agent has a rig seat and an entity_agent_<id> pickable;
 *   - the four authorities (Imperator + three Councillors) have authority seats;
 *   - Markus is the single hologram; the three civic councillors are not;
 *   - every living slave has a rig on the dedicated Slave Field;
 *   - population total = citizens + authorities + slaves + holograms.
 * It then captures docs/screenshots/wave-201-imperium-population.png.
 *
 *   CIVIC_E2E_BUILD=1 node scripts/world-population-proof.mjs
 *   SWIFTSHADER=1 CIVIC_E2E_BUILD=1 node scripts/world-population-proof.mjs   # no-GPU hosts
 */
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, sleep } from '../tests/e2e/app-driver.mjs';
import { openWorldTravel } from '../tests/e2e/world-travel.mjs';
import { analyzePng } from '../tests/e2e/png-diff.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = path.join(REPO_ROOT, 'docs', 'screenshots');
const SHOT = path.join(OUT_DIR, 'wave-201-imperium-population.png');
const REPORT = path.join(OUT_DIR, 'wave-201-imperium-population.json');
const AUTHORITY_IDS = [
  'entity_authority_imperator',
  'entity_authority_council_law',
  'entity_authority_council_ethics',
  'entity_authority_council_integrity',
];

const driver = await AppDriver.start({
  build: process.env.CIVIC_E2E_BUILD === '1',
  swiftshader: process.env.SWIFTSHADER === '1',
});
try {
  await mkdir(OUT_DIR, { recursive: true });
  await driver.resetAndBoot('?autostart=1', { unlockStage: 'citizen', reducedMotion: false });
  await sleep(420);
  if (!(await driver.cdp.evaluate(() => Boolean(document.querySelector('[data-testid="world3d-view"]'))))) {
    await driver.clickNavTab(/^3D Imperium$/i);
  }
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="world3d-view"] canvas')), 12000, 60, 'world canvas did not mount');
  await driver.waitFor(() => {
    const holder = document.querySelector('[data-world-canvas]');
    if (!holder) return false;
    const c = holder.getAttribute('data-world-population-citizens');
    return c !== null && holder.getAttribute('data-world-rig-citizens') === c;
  }, 30000, 100, 'population data attributes did not settle');
  await openWorldTravel(driver);
  await driver.cdp.evaluate(() => document.querySelector('[data-testid="world3d-landmark-overview"]')?.click());
  await sleep(1900);
  await driver.cdp.evaluate(() => document.querySelector('[data-world-canvas]')?.scrollIntoView({ block: 'start', behavior: 'instant' }));
  await sleep(1200);

  const state = await driver.cdp.evaluate(() => {
    const holder = document.querySelector('[data-world-canvas]');
    const get = (k) => holder?.getAttribute(k) ?? null;
    let campaign = null;
    try {
      campaign = JSON.parse(localStorage.getItem('lex_atlantis_imperium_slots_v2') || 'null')?.autosave?.payload?.campaign ?? null;
    } catch { /* read below reports an empty roll */ }
    return {
      citizens: Number(get('data-world-population-citizens')),
      authorities: Number(get('data-world-population-authorities')),
      slaves: Number(get('data-world-population-slaves')),
      holograms: Number(get('data-world-population-holograms')),
      total: Number(get('data-world-population-total')),
      rigCitizens: Number(get('data-world-rig-citizens')),
      rigSlaves: Number(get('data-world-rig-slaves')),
      slaveField: get('data-world-slave-field'),
      entities: (get('data-world-population-entities') || '').split(';').filter(Boolean),
      rebuilds: get('data-world-dynamic-rebuilds'),
      highResApplied: get('data-highres-cast-applied'),
      agentIds: (campaign?.autonomousAgents ?? []).map((a) => a.id),
      livingSlaveIds: (campaign?.slaves ?? []).filter((s) => s.health > 0).map((s) => s.id),
    };
  });

  assert.ok(state.citizens >= 21, `every living autonomous agent must stand in the world (got ${state.citizens})`);
  assert.equal(state.agentIds.length, state.citizens, 'citizen count must equal the living autonomous-agent roll');
  assert.equal(state.rigCitizens, state.citizens, 'one citizen rig per living autonomous agent');
  assert.equal(state.authorities, 4, 'Imperator + three civic Councillors must be present');
  assert.equal(state.holograms, 1, 'Markus is the single hologram');
  assert.equal(state.total, state.citizens + state.authorities + state.slaves + state.holograms, 'population total is the sum of its parts');
  assert.equal(state.rigSlaves, state.slaves, 'one slave rig per living slave');
  assert.equal(state.slaveField, '-13,2.4,3,2.8', 'the Slave Field site marker must be present');
  assert.equal(state.livingSlaveIds.length, state.slaves);
  for (const id of AUTHORITY_IDS) assert.ok(state.entities.includes(id), `missing authority entity ${id}`);
  assert.ok(state.entities.includes('entity_markus'), 'Markus hologram entity missing');
  for (const id of state.agentIds) assert.ok(state.entities.includes(`entity_agent_${id}`), `missing pickable entity for agent ${id}`);
  for (const id of state.livingSlaveIds) assert.ok(state.entities.includes(`entity_slave_${id}`), `missing pickable entity for slave ${id}`);
  assert.equal(state.entities.length, state.total, 'every population member has exactly one pickable entity');

  const buf = await driver.cdp.captureScreenshot();
  const png = analyzePng(buf);
  assert.equal(png.isBlank, false, 'the population screenshot must not be blank');
  await writeFile(SHOT, buf);
  await driver.clearErrorsAndAssertClean('world-population');

  const summary = { ok: true, shot: path.relative(REPO_ROOT, SHOT), png: { width: png.width, height: png.height }, state };
  await writeFile(REPORT, JSON.stringify(summary, null, 2) + '\n');
  console.log(JSON.stringify(summary, null, 2));
} finally {
  await driver.close();
}
