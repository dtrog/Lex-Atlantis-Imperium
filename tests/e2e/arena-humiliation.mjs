#!/usr/bin/env node
/** Real Chrome proof: choosing Humiliate after victory performs the non-lethal, prop-driven HUMILIATION spectacle, keeps the arena full-bleed, and lifts the Spectacle score. */
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, sleep } from './app-driver.mjs';
import { openWorldTravel } from './world-travel.mjs';
import { decodePng } from './png-diff.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const shot = (name) => path.join(HERE, '..', '..', 'docs', 'screenshots', name);
function cropDiff(bufA, bufB, [x, y, w, h], threshold = 24) {
  const a = decodePng(bufA);
  const b = decodePng(bufB);
  assert.equal(a.width, 1440, 'the verdict evidence frame is the fixed 1440x900 capture');
  assert.equal(a.height, 900);
  assert.equal(a.width, b.width);
  assert.equal(a.height, b.height);
  let total = 0;
  let changed = 0;
  for (let yy = Math.max(0, y); yy < Math.min(a.height, y + h); yy += 1) {
    for (let xx = Math.max(0, x); xx < Math.min(a.width, x + w); xx += 1) {
      const i = (yy * a.width + xx) * 4;
      const d = Math.max(
        Math.abs(a.rgba[i] - b.rgba[i]),
        Math.abs(a.rgba[i + 1] - b.rgba[i + 1]),
        Math.abs(a.rgba[i + 2] - b.rgba[i + 2]),
      );
      total += 1;
      if (d > threshold) changed += 1;
    }
  }
  return { x, y, w, h, total, changed, ratio: total ? changed / total : 0 };
}
const ALLOWED_PROPS = new Set(['pacifier_scepter', 'rubber_chicken', 'pram_of_the_fallen', 'cap_and_bells', 'diaper_of_shame']);
const driver = await AppDriver.start({ build: process.env.CIVIC_E2E_BUILD === '1' });
const rawSend = driver.cdp.send.bind(driver.cdp);
driver.cdp.send = (method, params = {}, timeoutMs = 15000) => rawSend(method, params, timeoutMs === 15000 ? 45000 : timeoutMs);
let phase = 'boot';
// The rise frame is picked from the CDP screencast: frames arrive from the compositor
// asynchronously (about 10 fps, delivery 100-400 ms after the pixels). metadata.timestamp
// is the capture time in epoch seconds, so frames are matched to the in-page monitor by
// that stamp and never by Node receipt time. The wind-up baseline is a separate
// Page.captureScreenshot requested at the wind-up snapshot and awaited only at the end.
const castFrames = { list: [] };
driver.cdp.on('Page.screencastFrame', (p) => {
  castFrames.list.push({ at: Date.now(), ts: p.metadata?.timestamp ?? null, png: Buffer.from(p.data, 'base64') });
  if (castFrames.list.length > 90) castFrames.list.shift();
  driver.cdp.send('Page.screencastFrameAck', { sessionId: p.sessionId }).catch(() => {});
});
const snap = () => driver.cdp.evaluate(() => {
  const root = document.querySelector('[data-testid="combat-arena-3d"]');
  const host = root?.querySelector('canvas')?.parentElement;
  const a = (el, k) => el?.getAttribute(k) ?? null;
  const boxOf = (el) => { const b = el?.getBoundingClientRect(); return b ? { x:Math.round(b.x), y:Math.round(b.y), width:Math.round(b.width), height:Math.round(b.height), right:Math.round(b.right), bottom:Math.round(b.bottom) } : null; };
  const shown = (el) => { if (!el) return false; const b = el.getBoundingClientRect(); const s = getComputedStyle(el); return b.width > 2 && b.height > 2 && s.display !== 'none' && s.visibility !== 'hidden' && Number(s.opacity || 1) > 0.02; };
  const q = (id) => root?.querySelector('[data-testid="' + id + '"]');
  const word = q('arena-humiliation-word');
  const verdictEl = q('spectacle-verdict');
  return {
    humiliation: a(root,'data-arena-humiliation'), fatality: a(root,'data-arena-fatality'), cinematic: a(root,'data-arena-cinematic'),
    propsAttr: a(root,'data-arena-humiliation-props'), crowdAttr: a(root,'data-arena-humiliation-crowd'), reaction: a(root,'data-arena-verdict-reaction'), crowdWave: a(host,'data-arena-crowd-wave'),
    camera: root?.querySelector('[data-arena-verdict-camera]')?.getAttribute('data-arena-verdict-camera') ?? null,
    fallen: root?.querySelector('[data-arena-verdict-fallen]')?.getAttribute('data-arena-verdict-fallen') ?? null,
    attacker: a(root,'data-arena-fatality-attacker'), victim: a(root,'data-arena-fatality-victim'),
    combatPhase: a(root,'data-combat-phase'), overlay: a(root,'data-arena-overlay'), theatre: a(root,'data-arena-theatre'),
    eligible: a(host,'data-battle-highres-eligible'), applied: a(host,'data-battle-highres-applied'), meshes: a(host,'data-battle-skeletal-meshes'), animators: a(host,'data-battle-skeletal-animators'), bones: a(host,'data-battle-skeletal-bones'),
    ritual: a(root,'data-arena-ritual-level') || a(host,'data-arena-ritual-level'), inworldMarkers: a(host,'data-arena-inworld-markers'),
    verdict: shown(verdictEl), humBtn: shown(q('spectacle-verdict-humiliate')), grade: verdictEl?.getAttribute('data-spectacle') ?? null,
    wordText: word?.textContent?.trim() ?? null, wordBox: boxOf(word), wordOpacity: word ? Number(getComputedStyle(word).opacity) : 0,
    windupText: q('arena-humiliation-windup')?.textContent?.replace(/\s+/g,' ').trim() ?? null,
    moveText: q('arena-fatality-move')?.textContent?.replace(/\s+/g,' ').trim() ?? null,
    clip: a(host,'data-arena-verdict-clip'), clipState: a(host,'data-arena-verdict-clip-state'),
    headY: a(host,'data-arena-verdict-head-y') === null ? null : Number(a(host,'data-arena-verdict-head-y')),
    headBaseline: a(host,'data-arena-verdict-head-baseline') === null ? null : Number(a(host,'data-arena-verdict-head-baseline')),
    victimRect: a(host,'data-arena-verdict-victim-rect'),
    duelText: q('arena-humiliation-duel')?.textContent?.replace(/\s+/g,' ').trim() ?? null,
    propsText: q('arena-humiliation-props')?.textContent?.replace(/\s+/g,' ').trim() ?? null,
    crowdText: q('arena-humiliation-crowd')?.textContent?.replace(/\s+/g,' ').trim() ?? null,
    receipt: q('spectacle-humiliation-receipt')?.textContent?.replace(/\s+/g,' ').trim() ?? null,
    headerShown: shown(root?.querySelector('[data-arena-theatre-header="true"]')), railShown: shown(q('arena-fighter-rail')),
    stage: boxOf(q('arena-stage')), rootScroll: root ? { top:Math.round(root.scrollTop), height:Math.round(root.scrollHeight), client:Math.round(root.clientHeight) } : null, viewport:[innerWidth,innerHeight],
  };
});
try {
  phase = 'world → real-time show';
  await driver.resetAndBoot('?autostart=1');
  await driver.navigateToWorld3D();
  await openWorldTravel(driver);
  await driver.clickButton(/Gladiator Arena Fight/i);
  await sleep(700);
  await driver.clickSelector('[data-testid="world3d-launch-ap-combat"]');
  await driver.waitForCombatArenaReady();
  await driver.waitFor(() => document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-elapsed') !== null, 5000, 100, 'show clock missing');
  await driver.waitFor(() => Number(document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-elapsed') || 0) > 500, 12000, 100, 'show clock did not pass the intro');
  if (await driver.cdp.evaluate(() => document.querySelector('[data-testid="spectacle-speed"]')?.getAttribute('data-speed')) === '1') await driver.clickSelector('[data-testid="spectacle-speed"]');
  phase = 'verdict → humiliate';
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="spectacle-verdict"]')), 90000, 250, 'the show never produced a verdict');
  await sleep(300);
  await driver.clickSelector('[data-testid="arena-theatre-verdict-open"]');
  await driver.waitFor(() => document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-overlay') === 'verdict', 2500, 80, 'verdict overlay did not open');
  await sleep(200);
  const opened = await snap();
  console.log('VERDICT OPEN', JSON.stringify({phase:opened.combatPhase, humBtn:opened.humBtn, grade:opened.grade, skinned:{eligible:opened.eligible,applied:opened.applied,meshes:opened.meshes,animators:opened.animators,bones:opened.bones}}));
  assert.equal(opened.combatPhase, 'victory', 'this run must reach a victory verdict to expose the player choice');
  assert.equal(opened.humBtn, true, 'Humiliate choice must be visible in the opened verdict');
  const gradeBefore = Number(opened.grade);
  assert.ok(Number.isFinite(gradeBefore) && gradeBefore >= 0 && gradeBefore <= 100, 'the verdict carries the pre-choice spectacle score');
  await driver.cdp.evaluate(() => {
    window.__shameMonitor = { rise: null, contact: null, peak: 0, samples: 0, lowY: null, trace: [] };
    const tick = () => {
      const rec = window.__shameMonitor;
      if (!rec) return;
      const root = document.querySelector('[data-testid="combat-arena-3d"]');
      const host = root?.querySelector('canvas')?.parentElement;
      const clip = host?.getAttribute('data-arena-verdict-clip');
      const state = host?.getAttribute('data-arena-verdict-clip-state');
      const y = Number(host?.getAttribute('data-arena-verdict-head-y') ?? 'NaN');
      const baseline = Number(host?.getAttribute('data-arena-verdict-head-baseline') ?? 'NaN');
      const stage = root?.getAttribute('data-arena-humiliation');
      rec.samples += 1;
      if (clip === 'shame_writhe' && state === 'playing' && Number.isFinite(y) && Number.isFinite(baseline)) {
        rec.peak = Math.max(rec.peak, y - baseline);
        if (!rec.rise && y - baseline >= 0.25) rec.rise = { wall: Date.now(), clip, state, y, baseline, stage, rect: host.getAttribute('data-arena-verdict-victim-rect') };
      }
      if (rec.rise && !rec.contact && stage === 'strike') rec.contact = { wall: Date.now(), y: Number.isFinite(y) ? y : null };
      if (rec.contact && Number.isFinite(y) && (rec.lowY === null || y < rec.lowY)) rec.lowY = y;
      rec.trace.push({ t: Date.now(), y: Number.isFinite(y) ? Math.round(y * 1000) / 1000 : null, c: clip || null, s: state || null, f: stage || null });
      if (rec.trace.length > 1500) rec.trace.shift();
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  await driver.cdp.send('Page.startScreencast', { format: 'png', everyNthFrame: 1, maxWidth: 1440, maxHeight: 900 });
  const humiliateAt = Date.now();
  await driver.clickSelector('[data-testid="spectacle-verdict-humiliate"]');
  phase = 'humiliation wind-up';
  await driver.waitFor(() => document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-humiliation') === 'wind-up', 4000, 20, 'Humiliation wind-up never started');
  const wind = await snap();
  console.log('HUMILIATION WIND-UP', JSON.stringify({stage:wind.stage, windup:wind.windupText, props:wind.propsAttr, ritual:wind.ritual, scroll:wind.rootScroll}));
  assert.equal(wind.fatality, 'none', 'choosing Humiliation must not start the FATALITY cinematic');
  assert.equal(wind.reaction, 'none', 'the tiers answer at the contact beat, not at the wind-up');
  assert.ok(wind.fallen && wind.fallen.split(',').every((s) => s === 'defeat'), 'every fallen mockery subject stays in its collapsed defeat pose at wind-up, got ' + wind.fallen);
  assert.equal(wind.overlay, 'none', 'the verdict sheet leaves the sand for the mockery');
  assert.ok((wind.windupText || '').includes('The thumbs turn to mockery'), 'the wind-up uses the Humiliation line, not the slay line');
  assert.equal(wind.headerShown, false, 'header chrome hides for Humiliation');
  assert.equal(wind.railShown, false, 'fighter rail hides for Humiliation');
  assert.ok(wind.stage.width >= 1300 && wind.stage.height >= 700, 'the mockery keeps the full-bleed arena canvas: ' + JSON.stringify(wind.stage));
  assert.equal(wind.rootScroll.height, wind.rootScroll.client, 'no scroll while framing the mockery');
  assert.equal(wind.ritual, '0', 'the holo-seal and floating rings vanish for Humiliation');
  const windCam = JSON.parse(wind.camera || 'null');
  console.log('VERDICT CAMERA WIND-UP', JSON.stringify(windCam));
  assert.ok(windCam && windCam.stage === 'wind-up', 'the verdict establishes on the planned wind-up camera');
  assert.ok(windCam.radius <= 8.6, 'the wind-up lens stays on the sand (radius ≤ 8.6 m), got ' + windCam.radius);
  assert.ok(windCam.clearanceDeg >= 14, 'the wind-up frame clears the horizon by ≥ 14°, got ' + windCam.clearanceDeg);
  phase = 'shame writhe verdict clip';
  const baselineHeadY = wind.headY;
  assert.ok(Number.isFinite(baselineHeadY) && baselineHeadY > 0, 'the wind-up snapshot records a mocked head world Y, got ' + wind.headY);
  // The screencast is sparse (~10 fps) and the pre-clip wind-up window is ~300 ms, so a
  // frame is not guaranteed there. The baseline is a Page.captureScreenshot requested at
  // the wind-up snapshot; it is NOT awaited here because its round-trip can outlast the
  // show (~1.7 s on this box) while the rAF clock keeps running. The returned image is
  // still the wind-up surface: mocked bodies collapsed, before the writhe lifts them.
  const windShotPromise = driver.cdp.captureScreenshot().then((png) => {
    console.log('WIND SHOT', JSON.stringify({ ms: Date.now() - humiliateAt, bytes: png.length }));
    return png;
  });
  await driver.waitFor(() => Boolean(window.__shameMonitor && window.__shameMonitor.rise), 12000, 10, 'a mocked head never rose 0.25 m on the shame_writhe clip');
  const monitor = await driver.cdp.evaluate(() => JSON.parse(JSON.stringify(window.__shameMonitor)));
  console.log('SHAME WRITHE MONITOR', JSON.stringify({ rise: monitor.rise, contact: monitor.contact, peak: monitor.peak, samples: monitor.samples, riseMs: monitor.rise ? monitor.rise.wall - humiliateAt : null }));
  const riseInfo = monitor.rise;
  assert.ok(riseInfo, 'the in-page rAF monitor recorded the shame_writhe rise');
  assert.equal(riseInfo.clip, 'shame_writhe', 'the verdict reaction clip is named on the arena');
  assert.equal(riseInfo.state, 'playing', 'the shame_writhe clip is live, not held or idle, on the rise frame');
  assert.equal(riseInfo.stage, 'wind-up', 'the rise is measured inside the wind-up, before contact');
  assert.ok(riseInfo.y - wind.headY >= 0.25, 'the mocked head sits at least 0.25 m above its wind-up baseline: ' + JSON.stringify({ wind: wind.headY, rise: riseInfo.y }));
  assert.ok(Number.isFinite(riseInfo.baseline) && Math.abs(riseInfo.baseline - wind.headY) <= 0.02, 'the reported baseline matches the wind-up head Y, got ' + riseInfo.baseline + ' vs ' + wind.headY);
  // Frames arrive 100-400 ms after they were captured and metadata.timestamp is the
  // capture time (epoch seconds) on the same clock as Date.now(). The rise frame is the
  // first frame whose capture time is at/after the rAF rise tick and before contact.
  let riseFrame = null;
  const riseWindowEnd = monitor.contact ? monitor.contact.wall : humiliateAt + 3000;
  const tsT0 = Date.now();
  while (Date.now() - tsT0 < 3000) {
    riseFrame = castFrames.list.find((f) => f.ts !== null && f.ts * 1000 >= riseInfo.wall && f.ts * 1000 <= riseWindowEnd);
    if (riseFrame) break;
    await sleep(20);
  }
  assert.ok(riseFrame, 'the screencast delivered a frame whose capture time falls inside the rise window');
  console.log('RISE FRAME', JSON.stringify({ at: riseFrame.at - humiliateAt, ts: Math.round(riseFrame.ts * 1000 - humiliateAt), bytes: riseFrame.png.length, contactAt: monitor.contact ? monitor.contact.wall - humiliateAt : null, riseWall: Math.round(riseInfo.wall - humiliateAt) }));
  const risePng = riseFrame.png;
  await writeFile(shot('arena-shame-writhe-live.png'), risePng);
  await driver.cdp.send('Page.stopScreencast');
  const rise = { clip: riseInfo.clip, clipState: riseInfo.state, headY: riseInfo.y, humiliation: riseInfo.stage, victimRect: riseInfo.rect, headBaseline: riseInfo.baseline };
  const rect = (rise.victimRect || '').split(',').map(Number);
  assert.equal(rect.length, 4, 'the arena reports a victim screen box for the crop check: ' + rise.victimRect);
  let crop = null;
  phase = 'humiliation strike';
  await driver.waitFor(() => document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-humiliation') === 'strike', 6500, 20, 'Humiliation strike never started');
  await sleep(350);
  const flat = await snap();
  const late = await driver.cdp.evaluate(() => ({ lowY: window.__shameMonitor.lowY }));
  console.log('SHAME WRITHE LATE FALL', JSON.stringify({ clip: flat.clip, clipState: flat.clipState, headY: flat.headY, baseline: wind.headY, delta: flat.headY - wind.headY, lowY: late.lowY, lowDelta: late.lowY === null ? null : late.lowY - wind.headY }));
  assert.ok(late.lowY !== null && late.lowY < wind.headY, 'the mocked head falls below its wind-up baseline after contact: low ' + late.lowY + ' vs ' + wind.headY);
  await driver.waitFor(() => {
    const root = document.querySelector('[data-testid="combat-arena-3d"]');
    const host = root?.querySelector('canvas')?.parentElement;
    const parts = (host?.getAttribute('data-arena-crowd-wave') || '').split(':');
    const w = document.querySelector('[data-testid="arena-humiliation-word"]');
    const crowdMoves = root?.getAttribute('data-arena-verdict-reaction') === 'laugh' && parts[0] === 'laugh' && Number(parts[2]) > 0 && Number(parts[3]) > 0;
    return crowdMoves && Boolean(w) && Number(getComputedStyle(w).opacity) >= 0.8;
  }, 2500, 20, 'the laughing crowd never moved while the HUMILIATION word was bright');
  const strike = await snap();
  const propIds = (strike.propsAttr || '').split(',').map((id) => id.trim()).filter(Boolean);
  console.log('HUMILIATION STRIKE', JSON.stringify({word:strike.wordText, move:strike.moveText, duel:strike.duelText, props:strike.propsAttr, propsText:strike.propsText, crowd:strike.crowdText, grade:strike.grade, wordBox:strike.wordBox, opacity:strike.wordOpacity, stage:strike.stage, scroll:strike.rootScroll}));
  assert.equal(strike.fatality, 'none', 'the strike is Humiliation, not a fatal blow');
  assert.equal(strike.humiliation, 'strike');
  assert.equal(strike.reaction, 'laugh', 'the tiers answer a humiliation with a laugh at the strike');
  const laughWave = (strike.crowdWave || '').split(':');
  assert.equal(laughWave[0], 'laugh', 'the live sample names the mocking laugh wave');
  assert.ok(Number(laughWave[2]) > 0 && Number(laughWave[3]) > 0, 'actual spectator bodies lift and arms rise during the laugh: ' + strike.crowdWave);
  assert.ok(Number(laughWave[4]) > 0.03 && Number(laughWave[4]) <= 0.29, 'the laugh stays at its measurably lower lift budget, got ' + laughWave[4]);
  console.log('CROWD LAUGH WAVE', JSON.stringify({sample:strike.crowdWave, liftedSeats:Number(laughWave[2]), raisedArms:Number(laughWave[3]), peakLiftM:Number(laughWave[4])}));
  assert.equal(strike.wordText, 'HUMILIATION', 'the big title reads HUMILIATION, not FATALITY');
  assert.ok(strike.wordBox && strike.wordBox.width >= 500 && strike.wordBox.height >= 80, 'the mockery title must be a large screen-filling word');
  assert.ok(strike.wordOpacity >= 0.8, 'the title is painted, not hidden under the capture');
  assert.ok((strike.moveText || '').length > 3, 'a prop-specific move title names the humiliation');
  assert.match(strike.duelText || '', / humbles /i, 'the duel caption names attacker and mocked opponent');
  assert.ok(propIds.length === 3, 'all three fallen arena opponents get one prop each, got ' + JSON.stringify(propIds));
  assert.equal(new Set(propIds).size, propIds.length, 'random props are dealt without replacement for this three-opponent card');
  for (const id of propIds) assert.ok(ALLOWED_PROPS.has(id), 'only the approved Humiliation props are rigged, got ' + id);
  assert.ok(strike.propsText && strike.propsText.length > 12, 'the prop names are shown on the strike overlay');
  assert.ok((strike.crowdText || '').includes('roars with laughter'), 'the mocking crowd line is shown on the strike overlay');
  assert.equal(strike.ritual, '0', 'the cinematic stage keeps the ritual cleared');
  assert.equal(strike.inworldMarkers, 'hidden', 'no in-world markers cover the mockery');
  assert.equal(strike.headerShown, false, 'no HUD returns under the title');
  assert.equal(strike.stage.height >= 700, true, 'no black-band shrink during Humiliation');
  assert.equal(strike.rootScroll.height, strike.rootScroll.client, 'no scroll in the middle of Humiliation');
  await writeFile(shot('arena-humiliation-strike-live.png'), await driver.cdp.captureScreenshot());
  phase = 'humiliation strike camera settle';
  await driver.waitFor(() => { const raw = document.querySelector('[data-testid="combat-arena-3d"] [data-arena-verdict-camera]')?.getAttribute('data-arena-verdict-camera') || ''; try { return JSON.parse(raw).stage === 'strike'; } catch { return false; } }, 9000, 25, 'verdict camera never settled on the strike shot');
  // The mockery keeps the already fallen bodies in defeat: no upright hit clip
  // is layered over them. Confirm that hold survives the strike and the camera settle.
  await driver.waitFor(() => { const states = document.querySelector('[data-testid="combat-arena-3d"] [data-arena-verdict-fallen]')?.getAttribute('data-arena-verdict-fallen') || ''; return states.length > 0 && states.split(',').every((s) => s === 'defeat'); }, 5000, 40, 'a mocked victim left the defeated hold after the strike');
  const settledSnap = await snap();
  const settledCam = JSON.parse(settledSnap.camera || 'null');
  const settledFallen = (settledSnap.fallen || '').split(',').filter(Boolean);
  console.log('VERDICT CAMERA STRIKE', JSON.stringify(settledCam));
  console.log('FALLEN POSE SETTLED', JSON.stringify({windup:wind.fallen,strike:strike.fallen,settled:settledSnap.fallen}));
  assert.ok(settledFallen.length >= 1 && settledFallen.every((s) => s === 'defeat'), 'after the strike every mocked opponent is still held in defeat, got ' + settledSnap.fallen);
  assert.ok(settledCam && settledCam.stage === 'strike', 'the push-in reports the settled strike camera');
  assert.ok(settledCam.radius <= 8.6, 'the strike lens stays on the sand (radius ≤ 8.6 m), got ' + settledCam.radius);
  assert.ok(settledCam.clearanceDeg >= 4, 'the strike frame still clears the horizon by ≥ 4°, got ' + settledCam.clearanceDeg);
  assert.ok(settledCam.fov <= windCam.fov, 'the strike tightens or holds the lens, never widens it');
  await writeFile(shot('arena-humiliation-strike-settled-live.png'), await driver.cdp.captureScreenshot());
  phase = 'humiliation restore';
  await driver.waitFor(() => document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-humiliation') === 'none', 10000, 80, 'Humiliation never restored to the verdict');
  await sleep(350);
  const restored = await snap();
  console.log('RESTORED', JSON.stringify({overlay:restored.overlay, verdict:restored.verdict, receipt:restored.receipt, gradeBefore, gradeAfter:restored.grade, stage:restored.stage, ritual:restored.ritual}));
  assert.equal(restored.combatPhase, 'victory');
  assert.equal(restored.overlay, 'verdict', 'the verdict returns after the short spectacle');
  assert.equal(restored.reaction, 'none', 'the reaction is cleared with the cutscene');
  assert.equal(restored.camera, null, 'the camera diagnostic is cleared with the cutscene');
  assert.equal(restored.fallen, null, 'the fallen-pose diagnostic is cleared with the cutscene');
  assert.equal(restored.clip, null, 'the verdict reaction clip name is cleared with the cutscene');
  assert.equal(restored.clipState, null, 'the verdict clip state is cleared with the cutscene');
  assert.equal(restored.victimRect, null, 'the victim screen box is cleared with the cutscene');
  assert.equal(restored.headY, null, 'the mocked head diagnostic is cleared with the cutscene');
  assert.equal(restored.verdict, true, 'the receipt is visible again');
  assert.ok((restored.receipt || '').includes('No blood is spilled'), 'the receipt says the fallen were not executed');
  assert.ok((restored.receipt || '').toLowerCase().includes('spectacle rises'), 'the receipt announces the spectacle lift');
  assert.ok(restored.grade && Number(restored.grade) > gradeBefore, 'Humiliation must raise the show score: ' + gradeBefore + ' → ' + restored.grade);
  assert.ok(restored.stage.width >= 1300 && restored.stage.height >= 700, 'the restored verdict keeps the large stage');
  assert.equal(restored.rootScroll.height, restored.rootScroll.client, 'no root scroll after Humiliation');
  assert.ok(Math.abs(Number(restored.ritual) - 0.08) < 0.001, 'the clean show ritual returns to 8% afterward');
  assert.equal(restored.headerShown, true, 'header chrome returns after Humiliation');
  assert.equal(restored.railShown, true, 'fighter rail returns after Humiliation');
  await writeFile(shot('arena-humiliation-restored-live.png'), await driver.cdp.captureScreenshot());
  // The deferred wind-up capture (requested before the lift) is the baseline frame.
  const windShot = await windShotPromise;
  await writeFile(shot('arena-humiliation-windup-live.png'), windShot);
  crop = cropDiff(windShot, risePng, rect, 24);
  console.log('SHAME WRITHE CROP', JSON.stringify({ rect, ...crop }));
  assert.ok(crop.ratio >= 0.02, 'the fixed victim crop changed at least 2 % of pixels (>24/255) between the wind-up baseline and the rise: ' + JSON.stringify(crop));
  await driver.clearErrorsAndAssertClean('arena humiliation');
  console.log(JSON.stringify({ ok:true, screenshots:['arena-humiliation-windup-live.png','arena-shame-writhe-live.png','arena-humiliation-strike-live.png','arena-humiliation-strike-settled-live.png','arena-humiliation-restored-live.png'], verdictClip:{name:rise.clip,state:rise.clipState,baselineY:wind.headY,riseY:rise.headY,crop}, camera:{windup:windCam,strike:settledCam}, fallen:{windup:wind.fallen,settled:settledSnap.fallen}, props:propIds, grade:{before:gradeBefore,after:Number(restored.grade)}, title:strike.wordText, stage:strike.stage, crowd:{reaction:strike.reaction, wave:strike.crowdWave} }));
} catch (error) { console.error('FAILED AT PHASE:', phase); throw error; } finally { await driver.close(); }
