#!/usr/bin/env node
/** Real Chrome proof: the world's Enter the Real-Time Show stays a full-viewport arena through the verdict. */
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, sleep } from './app-driver.mjs';
import { openWorldTravel } from './world-travel.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(HERE, '..', '..', 'docs', 'screenshots', 'arena-postfight-theatre-live.png');
const driver = await AppDriver.start({ build: process.env.CIVIC_E2E_BUILD === '1' });
const rawSend = driver.cdp.send.bind(driver.cdp);
driver.cdp.send = (method, params = {}, timeoutMs = 15000) => rawSend(method, params, timeoutMs === 15000 ? 45000 : timeoutMs);
let phase = 'boot';
const snap = () => driver.cdp.evaluate(() => {
  const root = document.querySelector('[data-testid="combat-arena-3d"]');
  const stage = document.querySelector('[data-testid="arena-stage"]');
  const canvas = stage?.querySelector('canvas');
  const outcome = document.querySelector('[data-arena-theatre-outcome="true"]');
  const letterbox = document.querySelector('[data-testid="finisher-letterbox"]');
  const box = (el) => { const r = el?.getBoundingClientRect(); return r ? { x:Math.round(r.x), y:Math.round(r.y), width:Math.round(r.width), height:Math.round(r.height), right:Math.round(r.right), bottom:Math.round(r.bottom) } : null; };
  const visible = (id) => { const el = document.querySelector('[data-testid="' + id + '"]'); if (!el) return false; const r = el.getBoundingClientRect(); return r.width > 10 && r.height > 10 && getComputedStyle(el).display !== 'none' && getComputedStyle(el).visibility !== 'hidden'; };
  const verdictOpen = root?.querySelector('[data-testid="arena-theatre-verdict-open"]');
  const returnBtn = root?.querySelector('[data-testid="arena-theatre-return"]');
  return {
    attrs: root ? Object.fromEntries(['data-combat-phase','data-arena-show','data-arena-elapsed','data-battle-fullscreen','data-battle-intel','data-arena-theatre'].map((k) => [k, root.getAttribute(k)])) : null,
    root: box(root), stage: box(stage), canvas: box(canvas), outcome: box(outcome),
    rootScroll: root ? { top: Math.round(root.scrollTop), height: Math.round(root.scrollHeight), client: Math.round(root.clientHeight) } : null,
    viewport: [innerWidth, innerHeight],
    bodyOverflow: document.body.style.overflow,
    letterboxDisplay: letterbox ? getComputedStyle(letterbox).display : 'absent',
    verdictVisible: visible('spectacle-verdict'), concludeVisible: visible('combat-conclude'), concludeBox: box(document.querySelector('[data-testid="combat-conclude"]')),
    spareVisible: visible('spectacle-verdict-spare'), slayVisible: visible('spectacle-verdict-slay'),
    oldHudToggle: Boolean(document.querySelector('[data-testid="arena-theatre-hud-toggle"]')),
    verdictOpenVisible: visible('arena-theatre-verdict-open'), verdictOpenText: verdictOpen?.textContent?.replace(/\s+/g, ' ').trim() ?? null,
    returnVisible: visible('arena-theatre-return'), returnText: returnBtn?.textContent?.replace(/\s+/g, ' ').trim() ?? null,
  };
});
try {
  await driver.resetAndBoot('?autostart=1');
  await driver.navigateToWorld3D();
  await openWorldTravel(driver);
  await driver.clickButton(/Gladiator Arena Fight/i);
  await sleep(700);
  await driver.clickSelector('[data-testid="world3d-launch-ap-combat"]');
  await driver.waitForCombatArenaReady();
  phase = 'auto theatre ready';
  await driver.waitFor(() => document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-theatre') === 'true', 5000, 100, 'auto theatre did not start');
  await driver.waitFor(() => Number(document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-elapsed') || 0) > 500, 10000, 100, 'show clock did not pass the intro');
  const speedBefore = await driver.cdp.evaluate(() => document.querySelector('[data-testid="spectacle-speed"]')?.getAttribute('data-speed'));
  if (speedBefore === '1') await driver.clickSelector('[data-testid="spectacle-speed"]');
  const before = await snap();
  assert.ok(before && before.attrs, 'battle host missing after entering the show');
  assert.equal(before.attrs['data-battle-fullscreen'], 'true');
  assert.equal(before.attrs['data-battle-intel'], 'closed');
  assert.ok(before.stage.width >= 1300 && before.stage.height >= 700, 'clean show should already fill the viewport before the result');
  assert.equal(before.rootScroll.height, before.rootScroll.client);
  assert.equal(before.verdictVisible, false);
  phase = 'play through to the verdict';
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="spectacle-verdict"]')), 90000, 250, 'the show never produced a verdict');
  await sleep(300);
  const after = await snap();
  assert.ok(after && after.attrs, 'battle host missing after the verdict');
  assert.ok(['victory','defeat'].includes(after.attrs['data-combat-phase']), 'show should be in a terminal phase');
  assert.equal(after.attrs['data-arena-theatre'], 'true', 'theatre must survive the verdict');
  assert.equal(after.attrs['data-battle-fullscreen'], 'true', 'fullscreen state must survive the verdict');
  assert.equal(after.attrs['data-battle-intel'], 'closed');
  assert.equal(after.verdictVisible, false, 'the default post-fight arena must not paint the verdict card over the 3D view');
  assert.equal(after.concludeVisible, false, 'the in-flow conclude button stays folded by default');
  assert.equal(after.oldHudToggle, false);
  assert.equal(after.verdictOpenVisible, true, 'a Verdict overlay trigger must appear in the header after the fight');
  assert.equal(after.returnVisible, true, 'a Return to Arena button must appear in the header after the fight');
  assert.equal(after.letterboxDisplay, 'none', 'the finisher letterbox black bands must be gone in clean theatre');
  assert.ok(after.stage.width >= 1300 && after.stage.height >= 700, 'arena stage must not lose height to the result card, was ' + JSON.stringify(after.stage));
  assert.ok(after.stage.height >= before.stage.height - 40, 'stage must remain essentially as tall as before the verdict (before ' + before.stage.height + ' after ' + after.stage.height + ')');
  assert.equal(after.rootScroll.height, after.rootScroll.client, 'the verdict must not reintroduce root scrolling');
  assert.equal(after.rootScroll.top, 0);
  assert.equal(after.bodyOverflow, 'hidden');
  assert.ok(!after.outcome || after.outcome.width === 0 || after.outcome.height === 0, 'no verdict overlay may cover the sand by default');
  assert.ok(after.returnText, 'return button must be labelled');
  await writeFile(OUT, await driver.cdp.captureScreenshot());
  phase = 'open and close the post-fight verdict overlay';
  await driver.clickSelector('[data-testid="arena-theatre-verdict-open"]');
  await driver.waitFor(() => document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-overlay') === 'verdict', 2000, 80, 'post-fight verdict overlay did not open');
  await sleep(250);
  const verdict = await snap();
  assert.equal(verdict.verdictVisible, true, 'the verdict card must be readable inside its overlay');
  assert.equal(verdict.concludeVisible, true, 'the conclusion action must be reachable inside the verdict overlay');
  assert.ok(verdict.outcome && verdict.outcome.width <= 470 && verdict.outcome.right <= 1440 && verdict.outcome.bottom <= 900, 'verdict overlay must stay a slim side sheet: ' + JSON.stringify(verdict.outcome));
  assert.ok(verdict.stage.height >= 700 && verdict.rootScroll.height === verdict.rootScroll.client, 'opening the verdict keeps the arena full-size and unscrolled');
  await writeFile(OUT, await driver.cdp.captureScreenshot());
  await driver.clickSelector('[data-testid="arena-overlay-close"]');
  await driver.waitFor(() => document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-overlay') === 'none', 2000, 80, 'post-fight verdict overlay did not close');
  const again = await snap();
  assert.ok(again.stage.height >= 700 && again.rootScroll.height === again.rootScroll.client, 'closing the verdict restores the uninterrupted arena');
  assert.ok(['none', 'absent'].includes(again.letterboxDisplay), 'no finisher letterbox may return after closing the verdict overlay');
  await driver.clearErrorsAndAssertClean('post-fight theatre');
  console.log('POSTFIGHT THEATRE', JSON.stringify({ phase: after.attrs['data-combat-phase'], elapsed: after.attrs['data-arena-elapsed'], stageBefore: before.stage, stageAfter: after.stage, defaultOutcomeVisible: after.verdictVisible, headerVerdictOpen: after.verdictOpenVisible, headerReturn: after.returnVisible, rootScrollAfter: after.rootScroll, letterboxAfter: after.letterboxDisplay, verdictOverlayRect: verdict.outcome, screenshot: 'arena-postfight-theatre-live.png' }));
  console.log(JSON.stringify({ ok: true, screenshot: 'arena-postfight-theatre-live.png', stage: after.stage, outcome: after.outcome, letterbox: after.letterboxDisplay, rootScroll: after.rootScroll, phase: after.attrs['data-combat-phase'] }));
} catch (error) { console.error('FAILED AT PHASE:', phase); throw error; } finally { await driver.close(); }