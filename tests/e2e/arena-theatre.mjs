#!/usr/bin/env node
/** Real Chrome proof: Enter the Real-Time Show opens an edge-to-edge arena whose bets, humiliations and schemes live in on-demand overlays, not a scrollable HUD. */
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
const QUIET_IDS = ['arena-fight-plan','arena-wager','arena-live-book','crowd-demand','arena-career','arena-envoys','arena-imperator-favor','arena-momentum','arena-stage-bill','crowd-meter','barker-box','imperial-inset','arena-focus-toggle'];
const OVERLAY_KINDS = ['bets', 'humiliations', 'schemes'];
const snapshot = () => driver.cdp.evaluate((quietIds, overlayKinds) => {
  const root = document.querySelector('[data-testid="combat-arena-3d"]');
  const stage = root?.querySelector('[data-testid="arena-stage"]');
  const canvas = root?.querySelector('canvas');
  const panel = document.querySelector('[data-testid="arena-overlay-panel"]');
  const r = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), width: Math.round(b.width), height: Math.round(b.height), right: Math.round(b.right), bottom: Math.round(b.bottom) }; };
  const vis = (el) => { if (!el) return false; const b = el.getBoundingClientRect(); const s = getComputedStyle(el); return b.width > 0 && b.height > 0 && s.display !== 'none' && s.visibility !== 'hidden' && el.getClientRects().length > 0; };
  const quietVisibility = Object.fromEntries(quietIds.map((id) => [id, { mounted: Boolean(root?.querySelector('[data-testid="' + id + '"]')), visible: vis(root?.querySelector('[data-testid="' + id + '"]')) }]));
  const overlayButtons = Object.fromEntries(overlayKinds.map((k) => [k, { present: Boolean(root?.querySelector('[data-testid="arena-overlay-' + k + '"]')), visible: vis(root?.querySelector('[data-testid="arena-overlay-' + k + '"]')), pressed: root?.querySelector('[data-testid="arena-overlay-' + k + '"]')?.getAttribute('aria-pressed') }]));
  return {
    attrs: root ? { show: root.getAttribute('data-arena-show'), theatre: root.getAttribute('data-arena-theatre'), fullscreen: root.getAttribute('data-battle-fullscreen'), intel: root.getAttribute('data-battle-intel'), elapsed: root.getAttribute('data-arena-elapsed'), overlay: root.getAttribute('data-arena-overlay') } : null,
    viewport: { width: innerWidth, height: innerHeight }, rootRect: r(root), stage: r(stage), canvas: r(canvas), panel: r(panel), panelKind: panel?.getAttribute('data-kind') ?? null, panelVisible: vis(panel),
    position: root ? getComputedStyle(root).position : null, zIndex: root ? getComputedStyle(root).zIndex : null,
    rootScroll: root ? { top: Math.round(root.scrollTop), height: Math.round(root.scrollHeight), client: Math.round(root.clientHeight) } : null,
    bodyOverflow: document.body.style.overflow, nativeOnArena: document.fullscreenElement === root,
    quietVisibility, visibleQuiet: Object.values(quietVisibility).filter((x) => x.visible).length, mountedQuiet: Object.values(quietVisibility).filter((x) => x.mounted).length,
    fighterCards: Array.from(root?.querySelectorAll('[data-testid="arena-fighter-card"]') ?? []).length,
    oldHudToggle: Boolean(root?.querySelector('[data-testid="arena-theatre-hud-toggle"]')),
    overlayButtons, overlayPanelOpen: Boolean(panel),
    paused: Boolean(document.querySelector('#pause-modal-title')),
    heading: root?.querySelector('[data-arena-theatre-header="true"] h2')?.textContent?.trim() ?? null,
  };
}, QUIET_IDS, OVERLAY_KINDS);
let phase = 'boot';
try {
  await driver.resetAndBoot('?autostart=1');
  await driver.navigateToWorld3D();
  await openWorldTravel(driver);
  await driver.clickButton(/Gladiator Arena Fight/i);
  await sleep(700);
  phase = 'click the world Enter the Real-Time Show button';
  await driver.clickSelector('[data-testid="world3d-launch-ap-combat"]');
  await driver.waitForCombatArenaReady();
  await driver.waitFor(() => document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-theatre') === 'true', 5000, 60, 'real-time show did not enter auto theatre');
  await driver.waitFor(() => Number(document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-elapsed') || 0) > 450, 10000, 100, 'the real-time show clock did not start past its intro');
  await sleep(250);
  phase = 'clean auto theatre assertions';
  const clean = await snapshot();
  console.log('THEATRE CLEAN', JSON.stringify({ attrs: clean.attrs, stage: clean.stage, rootScroll: clean.rootScroll, visibleQuiet: clean.visibleQuiet, overlayButtons: clean.overlayButtons, oldHudToggle: clean.oldHudToggle, heading: clean.heading }));
  assert.equal(clean.attrs.show, 'live'); assert.equal(clean.attrs.theatre, 'true'); assert.equal(clean.attrs.fullscreen, 'true'); assert.equal(clean.attrs.overlay, 'none');
  assert.ok(clean.stage && clean.stage.width >= 1380 && clean.stage.height >= 700, 'stage must fill the viewport: ' + JSON.stringify(clean.stage));
  assert.equal(clean.rootScroll.top, 0); assert.equal(clean.rootScroll.height, clean.rootScroll.client, 'the default theatre must never require scrolling');
  assert.equal(clean.bodyOverflow, 'hidden'); assert.equal(clean.paused, false);
  assert.equal(clean.mountedQuiet, QUIET_IDS.length); assert.equal(clean.visibleQuiet, 0, 'no HUD panels may sit on the 3D view by default');
  assert.equal(clean.oldHudToggle, false, 'the old Arena HUD toggle is gone');
  for (const kind of OVERLAY_KINDS) { assert.equal(clean.overlayButtons[kind].present, true, kind + ' overlay trigger must exist'); assert.equal(clean.overlayButtons[kind].visible, true); assert.equal(clean.overlayButtons[kind].pressed, 'false'); }
  await writeFile(OUT('arena-theatre-clean-live.png'), await driver.cdp.captureScreenshot());
  phase = 'open each overlay menu and keep the arena underneath';
  for (const kind of OVERLAY_KINDS) {
    await driver.clickSelector('[data-testid="arena-overlay-' + kind + '"]');
    await driver.waitFor((k) => document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-overlay') === k, 3000, 60, kind + ' overlay did not open', [kind]);
    await sleep(250);
    const open = await snapshot();
    assert.equal(open.attrs.overlay, kind); assert.equal(open.panelKind, kind); assert.equal(open.overlayPanelOpen, true); assert.equal(open.panelVisible, true);
    assert.ok(open.panel && open.panel.width <= 470 && open.panel.right <= 1440 && open.panel.y >= 120 && open.panel.bottom <= 900, kind + ' overlay must stay a slim side sheet inside the viewport: ' + JSON.stringify(open.panel));
    assert.ok(open.stage && open.stage.height >= 700, 'the arena stage must remain full-size behind the ' + kind + ' overlay');
    assert.equal(open.rootScroll.height, open.rootScroll.client, 'opening ' + kind + ' must not reintroduce scrolling');
    assert.equal(open.attrs.fullscreen, 'true'); assert.equal(open.visibleQuiet, 0);
    const control = kind === 'bets' ? 'arena-overlay-wager-win' : kind === 'humiliations' ? 'arena-overlay-dose-alcohol' : 'arena-overlay-plan-balanced';
    assert.ok(await driver.cdp.evaluate((id) => { const el = document.querySelector('[data-testid="' + id + '"]'); if (!el) return false; const b = el.getBoundingClientRect(); return b.width > 0 && b.height > 0 && getComputedStyle(el).display !== 'none'; }, control), control + ' must be visible inside the ' + kind + ' overlay');
    await writeFile(OUT('arena-overlay-' + kind + '-live.png'), await driver.cdp.captureScreenshot());
    await driver.clickSelector('[data-testid="arena-overlay-close"]');
    await driver.waitFor(() => document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-overlay') === 'none', 3000, 60, kind + ' overlay did not close');
    await sleep(150);
    const closed = await snapshot();
    assert.equal(closed.overlayPanelOpen, false); assert.ok(closed.stage && closed.stage.height >= 700);
  }
  phase = 'Escape closes an open overlay before it exits the theatre';
  await driver.clickSelector('[data-testid="arena-overlay-schemes"]');
  await driver.waitFor(() => document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-overlay') === 'schemes', 3000, 60, 'schemes did not reopen for Escape');
  await driver.cdp.keyTap('Escape');
  await driver.waitFor(() => document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-overlay') === 'none', 3000, 60, 'Escape did not close the open overlay');
  const stillTheatre = await snapshot();
  assert.equal(stillTheatre.attrs.fullscreen, 'true', 'Escape must close only the overlay, not the fight theatre'); assert.ok(stillTheatre.stage.height >= 700);
  phase = 'second Escape exits the theatre without pausing the campaign';
  await driver.cdp.keyTap('Escape');
  await driver.waitFor(() => document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-battle-fullscreen') === 'false', 4000, 60, 'second Escape did not exit the theatre');
  await sleep(300);
  const exited = await snapshot();
  assert.equal(exited.attrs.theatre, 'false'); assert.equal(exited.attrs.fullscreen, 'false'); assert.notEqual(exited.bodyOverflow, 'hidden');
  assert.equal(exited.paused, false, 'Escape must never open Campaign Suspended'); assert.ok(exited.visibleQuiet > 0, 'leaving the theatre returns the legacy HUD'); assert.ok(exited.stage.height < 600);
  phase = 're-enter with Full Screen Battle button';
  await driver.clickSelector('[data-testid="combat-fullscreen-toggle"]');
  await driver.waitFor(() => document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-theatre') === 'true', 5000, 60, 'fullscreen button did not re-enter theatre');
  await sleep(300);
  const reentered = await snapshot();
  assert.ok(reentered.stage.height >= 700 && reentered.visibleQuiet === 0, 'the button restores the clean full-viewport fight');
  await driver.clearErrorsAndAssertClean('real-time show overlay theatre');
  console.log(JSON.stringify({ ok: true, via: 'world Enter the Real-Time Show', viewport: clean.viewport, stageClean: clean.stage, rootScroll: clean.rootScroll, quietAfter: clean.visibleQuiet, quietTotal: clean.mountedQuiet, oldHudToggle: clean.oldHudToggle, overlayButtons: clean.overlayButtons, nativeOnArena: clean.nativeOnArena, screenshots: ['arena-theatre-clean-live.png','arena-overlay-bets-live.png','arena-overlay-humiliations-live.png','arena-overlay-schemes-live.png'] }, null, 2));
} catch (error) { console.error('FAILED AT PHASE:', phase); throw error; } finally { await driver.close(); }