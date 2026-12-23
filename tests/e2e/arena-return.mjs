#!/usr/bin/env node
/** Real Chrome proof: a gladiator card opened in the living 3D city returns to the Amphitheatrum, not Polity. */
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, sleep } from './app-driver.mjs';
import { openWorldTravel } from './world-travel.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(HERE, '..', '..', 'docs', 'screenshots', 'arena-return-world-live.png');
let driver = await AppDriver.start({ build: process.env.CIVIC_E2E_BUILD === '1' });
function widenCdpTimeout(d) {
  const rawSend = d.cdp.send.bind(d.cdp);
  d.cdp.send = (method, params = {}, timeoutMs = 15000) => rawSend(method, params, timeoutMs === 15000 ? 45000 : timeoutMs);
}
widenCdpTimeout(driver);
let phase = 'boot';

const worldSnap = () => driver.cdp.evaluate(() => {
  const view = document.querySelector('[data-testid="world3d-view"]');
  const canvas = document.querySelector('[data-world-canvas]');
  const rect = canvas?.getBoundingClientRect();
  const numeric = (name) => Number(canvas?.getAttribute(name) || 0);
  const loaded = canvas?.getAttribute('data-highres-cast-loaded') || '';
  const hasContinue = Array.from(document.querySelectorAll('button')).some((b) => (b.textContent || '').trim() === 'Continue' && b.getBoundingClientRect().width > 0);
  return {
    view: Boolean(view), hasCombat: Boolean(document.querySelector('[data-testid="combat-arena-3d"]')),
    hasPolityArena: Boolean(document.querySelector('[data-testid="polity-subtab-arena"]')),
    hasContinue,
    active: canvas?.getAttribute('data-world-active-landmark') ?? null,
    focus: canvas?.getAttribute('data-world-arena-focus') ?? null,
    eligible: numeric('data-highres-cast-eligible'), applied: numeric('data-highres-cast-applied'),
    loaded, beastsLoaded: ['lion', 'hound'].every((id) => loaded.split(',').includes(id)),
    animators: numeric('data-highres-skeletal-animators'), bones: numeric('data-highres-skeletal-bones'),
    motion: canvas?.getAttribute('data-highres-skeletal-motion') ?? null,
    canvas: rect ? { width: Math.round(rect.width), height: Math.round(rect.height) } : null,
    bodyOverflow: document.body.style.overflow,
    url: location.pathname + location.search,
  };
});

async function waitForTerminalAndPressReturn(label) {
  await driver.waitFor(() => Number(document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-elapsed') || 0) > 500, 12000, 100, label + ': show clock did not pass intro');
  const speed = await driver.cdp.evaluate(() => document.querySelector('[data-testid="spectacle-speed"]')?.getAttribute('data-speed'));
  if (speed === '1') await driver.clickSelector('[data-testid="spectacle-speed"]');
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="spectacle-verdict"]')), 90000, 250, label + ': show never produced a verdict');
  await sleep(300);
  const terminal = await driver.cdp.evaluate(() => { const r = document.querySelector('[data-testid="combat-arena-3d"]'); const wide = (el) => Boolean(el && el.getBoundingClientRect().width > 10); const h = r?.querySelector('[data-testid="arena-theatre-return"]'); const c = Array.from(r?.querySelectorAll('[data-testid="combat-conclude"]') || []).find(wide); const b = wide(h) ? h : c; return { phase:r?.getAttribute('data-combat-phase'), text:b?.textContent?.replace(/\s+/g,' ').trim() ?? null, control:b?.getAttribute('data-testid') ?? null, visible:Boolean(b) }; });
  assert.ok(['victory','defeat'].includes(terminal.phase), label + ': terminal phase missing, got ' + terminal.phase);
  assert.equal(terminal.visible, true, label + ': return-to-arena control is missing');
  console.log(label + ' TERMINAL', JSON.stringify(terminal));
  if (terminal.control === 'arena-theatre-return') await driver.clickSelector('[data-testid="arena-theatre-return"]');
  else {
    const clicked = await driver.cdp.evaluate(() => { const b = Array.from(document.querySelectorAll('[data-testid="combat-conclude"]')).find((el) => el.getBoundingClientRect().width > 10); if (!b) return false; b.click(); return true; });
    assert.equal(clicked, true, label + ': could not press the visible in-flow conclusion control');
  }
  return terminal;
}

async function dismissBattleSummary(label) {
  await driver.waitFor(() => Array.from(document.querySelectorAll('button')).some((b) => (b.textContent || '').trim() === 'Continue' && b.getBoundingClientRect().width > 0), 8000, 80, label + ': battle summary Continue did not appear');
  const clicked = await driver.cdp.evaluate(() => { const b = Array.from(document.querySelectorAll('button')).find((b) => (b.textContent || '').trim() === 'Continue' && b.getBoundingClientRect().width > 0); if (!b) return false; b.click(); return true; });
  assert.equal(clicked, true, label + ': could not dismiss BattleSummary');
  await driver.waitFor(() => !Array.from(document.querySelectorAll('button')).some((b) => (b.textContent || '').trim() === 'Continue' && b.getBoundingClientRect().width > 0), 3000, 60, label + ': battle summary stayed open');
  await sleep(900);
}

try {
  await driver.resetAndBoot('?autostart=1');
  await driver.navigateToWorld3D();
  await openWorldTravel(driver);
  await driver.clickButton(/Gladiator Arena Fight/i);
  await sleep(700);
  await driver.clickSelector('[data-testid="world3d-launch-ap-combat"]');
  await driver.waitForCombatArenaReady();
  phase = 'world-origin show';
  await driver.waitFor(() => document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-theatre') === 'true', 5000, 100, 'auto theatre did not start');
  const worldRun = await waitForTerminalAndPressReturn('WORLD SHOW');
  assert.equal(worldRun.control, 'arena-theatre-return', 'world theatre should use its dedicated header return control');
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="world3d-view"]')), 15000, 120, 'world did not remount after conclusion');
  const beforeContinue = await worldSnap();
  assert.equal(beforeContinue.hasContinue, true, 'BattleSummary should be the only modal waiting over the returned world');
  await dismissBattleSummary('WORLD SHOW');
  phase = 'world-origin landing';
  await driver.waitFor(() => document.querySelector('[data-world-canvas]')?.getAttribute('data-world-active-landmark') === 'gladiators', 8000, 100, 'gladiator arena focus was not restored');
  await driver.waitFor(() => Number(document.querySelector('[data-world-canvas]')?.getAttribute('data-highres-cast-loaded')?.split(',').length || 0) >= 9, 8000, 100, 'world high-res cast did not reload');
  await sleep(700);
  const landed = await worldSnap();
  assert.equal(landed.view, true, 'world3d-view is not on screen after dismissing the summary');
  assert.equal(landed.hasCombat, false, 'old arena component is still mounted');
  assert.equal(landed.active, 'gladiators', 'return did not focus the Amphitheatrum and beasts');
  assert.equal(landed.focus, '1', 'arena-focus camera path was not reapplied');
  assert.equal(landed.beastsLoaded, true, 'lion and hound models are not loaded in the returned arena');
  assert.ok(landed.applied > 0 && landed.applied === landed.eligible, 'skeletal cast attachment is incomplete after returning: ' + JSON.stringify({eligible:landed.eligible,applied:landed.applied}));
  assert.ok(landed.animators >= 35 && landed.bones >= 19 && Number(landed.motion) > 0, 'skinned cast is not animating after return: ' + JSON.stringify({animators:landed.animators,bones:landed.bones,motion:landed.motion}));
  assert.ok(landed.canvas && landed.canvas.width >= 800 && landed.canvas.height >= 500, 'returned world canvas is not visible: ' + JSON.stringify(landed.canvas));
  await driver.cdp.evaluate(() => { const c = document.querySelector('[data-world-canvas]'); c.scrollIntoView({ block: 'start' }); window.scrollBy(0, -70); });
  await sleep(800);
  await writeFile(OUT, await driver.cdp.captureScreenshot());
  console.log('WORLD ORIGIN RETURN', JSON.stringify({ terminal:worldRun, landed }));
  await driver.clearErrorsAndAssertClean('world-origin arena return');

  phase = 'polity-origin negative control';
  // Fresh renderer for the control: reloading the heavy world arena in the same
  // software-GL page can stall the next WebGL setup (the world path itself passed).
  await driver.close();
  driver = await AppDriver.start({ build: false });
  widenCdpTimeout(driver);
  await driver.resetAndBoot('?autostart=1');
  await driver.launchGladiatorGamesWatch();
  await driver.waitForCombatArenaReady();
  await waitForTerminalAndPressReturn('POLITY SHOW');
  await dismissBattleSummary('POLITY SHOW');
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="polity-subtab-arena"]')), 8000, 100, 'Polity arena tab did not return for a Polity-launched show');
  await driver.waitFor(() => !document.querySelector('[data-testid="world3d-view"]'), 3000, 80, 'Polity-launched show incorrectly navigated into the 3D world');
  const polity = await worldSnap();
  assert.equal(polity.hasPolityArena, true, 'Polity arena tab must remain the landing screen');
  assert.equal(polity.view, false, 'Polity-origin battle must not force the world view');
  assert.equal(polity.active, null, 'no world arena focus may be present after a Polity-origin battle');
  console.log('POLITY ORIGIN FALLBACK', JSON.stringify(polity));
  await driver.clearErrorsAndAssertClean('Polity-origin arena fallback');
  console.log(JSON.stringify({ ok:true, screenshot:'arena-return-world-live.png', terminal:worldRun.phase, active:landed.active, focus:landed.focus, loaded:landed.loaded, applied:landed.applied, eligible:landed.eligible, animators:landed.animators, bones:landed.bones, polityFallback:polity.hasPolityArena && !polity.view }));
} catch (error) { console.error('FAILED AT PHASE:', phase); throw error; } finally { await driver.close(); }
