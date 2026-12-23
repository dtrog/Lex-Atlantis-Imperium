#!/usr/bin/env node
/** Real Chrome proof for the declutterable, full-viewport 3D battle theatre. */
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

const snapshot = () => driver.cdp.evaluate(() => {
  const root = document.querySelector('[data-testid="combat-arena-3d"]');
  const rect = root ? root.getBoundingClientRect() : null;
  const style = root ? getComputedStyle(root) : null;
  const visible = (el) => {
    if (!el) return false;
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && s.display !== 'none' && s.visibility !== 'hidden' && el.getClientRects().length > 0;
  };
  const quiet = Array.from(root?.querySelectorAll('[data-battle-quiet="true"]') ?? []);
  const tiles = Array.from(root?.querySelectorAll('[data-testid^="combat-tile-"]') ?? []);
  const abilities = Array.from(root?.querySelectorAll('[data-testid^="combat-ability-"]') ?? []);
  const aside = root?.querySelector('[data-battle-layout="true"] > aside');
  return {
    fullscreen: root?.getAttribute('data-battle-fullscreen'),
    clean: root?.getAttribute('data-battle-clean'),
    intel: root?.getAttribute('data-battle-intel'),
    viewport: { width: innerWidth, height: innerHeight, dpr: devicePixelRatio },
    rect: rect ? { x: Math.round(rect.x), y: Math.round(rect.y), width: Math.round(rect.width), height: Math.round(rect.height) } : null,
    position: style?.position,
    zIndex: style?.zIndex,
    bodyOverflow: document.body.style.overflow,
    nativeFullscreen: Boolean(document.fullscreenElement),
    nativeOnArena: document.fullscreenElement === root,
    quiet: { count: quiet.length, visible: quiet.filter(visible).length },
    tiles: { count: tiles.length, visible: tiles.filter(visible).length },
    abilities: { count: abilities.length, visible: abilities.filter(visible).length },
    moveVisible: visible(root?.querySelector('[data-testid="combat-move-btn"]')),
    endTurnVisible: visible(root?.querySelector('[data-testid="combat-end-turn"]')),
    asideWidth: aside ? Math.round(aside.getBoundingClientRect().width) : null,
    docScrollWidth: document.documentElement.scrollWidth,
    rootScrollWidth: root?.scrollWidth ?? null,
    paused: Boolean(document.querySelector('#pause-modal-title')),
    missionTitle: root?.querySelector('[data-testid="combat-mission-title"]')?.textContent?.trim() ?? null,
  };
});

let phase = 'boot';
try {
  await driver.resetAndBoot('?autostart=1');
  await sleep(500);
  phase = 'launch skirmish';
  await driver.launchSkirmish();
  await sleep(500);
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="combat-arena-3d"] canvas')), 15000, 120, 'battle canvas did not mount');
  phase = 'wait for skinned cast';
  await driver.waitFor(() => {
    const c = document.querySelector('[data-testid="combat-arena-3d"] canvas');
    const h = c?.parentElement;
    const e = Number(h?.getAttribute('data-battle-highres-eligible') || 0);
    const a = Number(h?.getAttribute('data-battle-highres-applied') || 0);
    const s = Number(h?.getAttribute('data-battle-skeletal-animators') || 0);
    return Boolean(e > 0 && a >= e && s >= e);
  }, 45000, 180, 'skinned battle cast did not become live');
  await sleep(5200); // let the autosave toast fade before the clean proof frames

  phase = 'initial';
  const initial = await snapshot();
  console.log('INITIAL', JSON.stringify(initial));
  assert.equal(initial.fullscreen, 'false', 'default battle must not start edge-to-edge');
  assert.equal(initial.clean, 'false', 'the full HUD remains the default for existing battle controls');
  assert.ok(initial.quiet.count > 0 && initial.quiet.visible === initial.quiet.count, 'full HUD should show advice, telegraphs and the chronicle');
  assert.equal(initial.tiles.count, 30, 'all 30 radar tiles should remain mounted');
  assert.ok(initial.tiles.visible >= 1, 'the radar must be usable before decluttering');
  assert.equal(initial.moveVisible, true, 'the move control should be visible on the player turn');
  assert.ok(initial.abilities.count > 0 && initial.abilities.visible > 0, 'ability controls should be visible');

  phase = 'enter battle fullscreen';
  await driver.clickSelector('[data-testid="combat-fullscreen-toggle"]');
  await driver.waitFor(() => document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-battle-fullscreen') === 'true', 5000, 60, 'battle did not enter fullscreen state');
  await sleep(700);
  const full = await snapshot();
  console.log('FULLSCREEN', JSON.stringify(full));
  assert.equal(full.fullscreen, 'true');
  assert.equal(full.clean, 'true', 'entering full screen should also clean the field for a tactical battle');
  assert.equal(full.intel, 'closed');
  assert.equal(full.position, 'fixed', 'the CSS fixed theatre must work even when native fullscreen is unavailable');
  assert.ok(Number(full.zIndex) >= 1000, 'full-screen battle must sit above the campaign shell');
  assert.ok(full.rect, 'battle root must have a box');
  assert.ok(Math.abs(full.rect.x) <= 1 && Math.abs(full.rect.y) <= 1, 'battle root must touch the viewport edges: ' + JSON.stringify(full.rect));
  assert.ok(Math.abs(full.rect.width - full.viewport.width) <= 1, 'battle root must span the viewport width');
  assert.ok(Math.abs(full.rect.height - full.viewport.height) <= 1, 'battle root must span the viewport height');
  assert.equal(full.bodyOverflow, 'hidden', 'the page behind the battle must not scroll');
  assert.ok(full.docScrollWidth <= full.viewport.width + 1, 'full-screen battle must not create horizontal overflow');
  assert.equal(full.quiet.visible, 0, 'clean field should hide briefings, advice, telegraph cards and the chronicle');
  assert.ok(full.quiet.count >= 4, 'clean field hides blocks instead of deleting their DOM');
  assert.equal(full.tiles.count, 30, 'radar tiles stay in the DOM');
  assert.ok(full.tiles.visible >= 1, 'radar tiles remain rendered and usable in clean field');
  assert.ok(full.abilities.count > 0 && full.abilities.visible > 0, 'ability buttons remain usable in clean field');
  assert.equal(full.moveVisible, true, 'move control remains visible in clean field');
  assert.equal(full.endTurnVisible, true, 'end-turn control remains visible in clean field');
  assert.equal(full.paused, false);
  await writeFile(OUT('battle-fullscreen-clean-live.png'), await driver.cdp.captureScreenshot());

  phase = 'full HUD inside fullscreen';
  await driver.clickSelector('[data-testid="combat-clean-toggle"]');
  await driver.waitFor(() => document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-battle-clean') === 'false', 3000, 60, 'Full HUD did not return');
  await sleep(350);
  const fullHud = await snapshot();
  assert.equal(fullHud.fullscreen, 'true', 'returning to the full HUD must not leave full-screen mode');
  assert.equal(fullHud.clean, 'false');
  assert.ok(fullHud.quiet.visible > 0, 'Full HUD should re-expose briefings and advice');
  assert.equal(fullHud.position, 'fixed');
  assert.ok(Math.abs(fullHud.rect.height - fullHud.viewport.height) <= 1, 'full HUD stays edge-to-edge');
  await writeFile(OUT('battle-fullscreen-hud-live.png'), await driver.cdp.captureScreenshot());

  phase = 'battle intel in fullscreen';
  await driver.clickSelector('[data-testid="combat-clean-toggle"]');
  await driver.waitFor(() => document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-battle-clean') === 'true', 3000, 60, 'clean field did not return');
  await driver.clickSelector('[data-testid="combat-intel-toggle"]');
  await driver.waitFor(() => document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-battle-intel') === 'open', 3000, 60, 'Battle Intel did not open');
  await sleep(350);
  const intel = await snapshot();
  console.log('INTEL', JSON.stringify(intel));
  assert.equal(intel.fullscreen, 'true');
  assert.equal(intel.clean, 'true');
  assert.equal(intel.intel, 'open');
  assert.ok(intel.quiet.visible > 0, 'Battle Intel should selectively reveal the hidden briefing blocks');
  assert.ok(intel.asideWidth !== null && intel.asideWidth > full.asideWidth, 'opening intel should widen the reading lane from the 280px clean aside');
  await writeFile(OUT('battle-fullscreen-intel-live.png'), await driver.cdp.captureScreenshot());
  await driver.clickSelector('[data-testid="combat-intel-toggle"]');
  await driver.waitFor(() => document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-battle-intel') === 'closed', 3000, 60, 'Battle Intel did not close');
  await sleep(150);
  const cleanAgain = await snapshot();
  assert.equal(cleanAgain.quiet.visible, 0);

  phase = 'escape leaves battle without pausing the campaign';
  await driver.cdp.keyTap('Escape');
  await driver.waitFor(() => document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-battle-fullscreen') === 'false', 4000, 60, 'Escape did not leave battle fullscreen');
  await sleep(350);
  const restored = await snapshot();
  console.log('RESTORED', JSON.stringify(restored));
  assert.equal(restored.fullscreen, 'false');
  assert.equal(restored.clean, 'false', 'leaving fullscreen should restore the pre-fullscreen HUD depth');
  assert.equal(restored.position, 'static', 'battle root must return to normal page flow');
  assert.notEqual(restored.bodyOverflow, 'hidden', 'body scrolling should be released');
  assert.equal(restored.paused, false, 'Escape from fullscreen must not bubble into the Campaign Suspended pause modal');
  assert.ok(restored.rect.height !== restored.viewport.height, 'restored inline battle should no longer be exactly viewport-height');
  assert.ok(restored.quiet.visible > 0, 'the full HUD should return after leaving fullscreen');

  phase = 'fullscreen button exit';
  await driver.clickSelector('[data-testid="combat-fullscreen-toggle"]');
  await driver.waitFor(() => document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-battle-fullscreen') === 'true', 5000, 60, 'fullscreen did not re-enter');
  await sleep(300);
  await driver.clickSelector('[data-testid="combat-fullscreen-toggle"]');
  await driver.waitFor(() => document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-battle-fullscreen') === 'false', 5000, 60, 'fullscreen button did not exit');
  await sleep(200);
  const buttonExit = await snapshot();
  assert.equal(buttonExit.paused, false);
  assert.equal(buttonExit.clean, 'false');

  await driver.clearErrorsAndAssertClean('battle fullscreen and clean field');
  console.log(JSON.stringify({
    ok: true,
    mission: initial.missionTitle,
    viewport: initial.viewport,
    nativeFullscreenOnArena: full.nativeOnArena,
    fallbackFixedCss: full.position === 'fixed',
    initialQuietVisible: initial.quiet.visible,
    cleanQuietVisible: full.quiet.visible,
    radarTiles: full.tiles.count,
    radarVisible: full.tiles.visible,
    abilityButtons: full.abilities.count,
    asideWidths: { clean: full.asideWidth, intel: intel.asideWidth },
    screenshots: ['battle-fullscreen-clean-live.png', 'battle-fullscreen-hud-live.png', 'battle-fullscreen-intel-live.png'],
  }, null, 2));
} catch (error) {
  console.error('FAILED AT PHASE:', phase);
  throw error;
} finally {
  await driver.close();
}
