#!/usr/bin/env node
/** Real Chrome proof: the world real-time show is skinned high-res, clean-sand theatre is readable again, and choosing Slay plays a wind-up → strike → restore fatality with no black bars or scrolling. */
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
// Wave 99 (W2-LASTBREATH-CAPE-01): crimson cloth ledger on the fixed victim
// box. A cape that hangs with gravity leaves only a narrow crimson strip; the
// pre-fix board measured 4,431 px in the rise frame (longest row 130-268 px)
// against 117 px settled. Rule: 70 < R < 200 and R > 1.9*G and R > 1.6*B.
const CRIMSON_BOX = { x: 880, y: 380, w: 420, h: 200 };
function crimsonStats(buf) {
  const img = decodePng(buf);
  assert.equal(img.width, 1440, 'the crimson ledger expects the fixed 1440x900 capture');
  assert.equal(img.height, 900);
  const { x, y, w, h } = CRIMSON_BOX;
  let pixels = 0, longestRow = 0, longestRowY = -1;
  for (let yy = y; yy < y + h; yy += 1) {
    let row = 0;
    for (let xx = x; xx < x + w; xx += 1) {
      const i = (yy * img.width + xx) * 4;
      const r = img.rgba[i], g = img.rgba[i + 1], b = img.rgba[i + 2];
      if (r > 70 && r < 200 && r > 1.9 * g && r > 1.6 * b) { pixels += 1; row += 1; }
    }
    if (row > longestRow) { longestRow = row; longestRowY = yy; }
  }
  return { ...CRIMSON_BOX, pixels, longestRow, longestRowY };
}
const driver = await AppDriver.start({ build: process.env.CIVIC_E2E_BUILD === '1' });
const rawSend = driver.cdp.send.bind(driver.cdp);
driver.cdp.send = (method, params = {}, timeoutMs = 15000) => rawSend(method, params, timeoutMs === 15000 ? 45000 : timeoutMs);
let phase = 'boot';
driver.cdp.on('Runtime.consoleAPICalled', (p) => { if (p.type === 'warning' || p.type === 'error') console.log('BROWSER-CONSOLE', p.type, (p.args || []).map((a) => a.value ?? a.description ?? '').join(' ').slice(0, 800)); });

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
  const word = q('arena-fatality-word');
  return {
    fatality: a(root,'data-arena-fatality'), attacker: a(root,'data-arena-fatality-attacker'), victim: a(root,'data-arena-fatality-victim'), reaction: a(root,'data-arena-verdict-reaction'), crowdWave: a(host,'data-arena-crowd-wave'), audioBeats: a(host,'data-arena-audio-beats'),
    combatPhase: a(root,'data-combat-phase'), overlay: a(root,'data-arena-overlay'), theatre: a(root,'data-arena-theatre'), fullscreen: a(root,'data-battle-fullscreen'), intel: a(root,'data-battle-intel'),
    eligible: a(host,'data-battle-highres-eligible'), applied: a(host,'data-battle-highres-applied'), models: a(host,'data-battle-highres-models'), meshes: a(host,'data-battle-skeletal-meshes'), animators: a(host,'data-battle-skeletal-animators'), bones: a(host,'data-battle-skeletal-bones'), moving: a(host,'data-battle-skeletal-moving'), motion: a(host,'data-battle-skeletal-motion'), states: a(host,'data-battle-skeletal-states'), ritual: a(root,'data-arena-ritual-level') || a(host,'data-arena-ritual-level'), inworldMarkers: a(host,'data-arena-inworld-markers'),
    verdict: shown(q('spectacle-verdict')), slay: shown(q('spectacle-verdict-slay')), spare: shown(q('spectacle-verdict-spare')), verdictOpenButton: shown(q('arena-theatre-verdict-open')),
    style: a(root,'data-arena-fatality-style'), move: a(root,'data-arena-fatality-move'),
    camera: root?.querySelector('[data-arena-verdict-camera]')?.getAttribute('data-arena-verdict-camera') ?? null,
    fallen: root?.querySelector('[data-arena-verdict-fallen]')?.getAttribute('data-arena-verdict-fallen') ?? null,
    windupText: q('arena-fatality-windup')?.textContent?.replace(/\s+/g,' ').trim() ?? null,
    moveText: q('arena-fatality-move')?.textContent?.replace(/\s+/g,' ').trim() ?? null,
    clip: a(host,'data-arena-verdict-clip'), clipState: a(host,'data-arena-verdict-clip-state'),
    headY: a(host,'data-arena-verdict-head-y') === null ? null : Number(a(host,'data-arena-verdict-head-y')),
    headBaseline: a(host,'data-arena-verdict-head-baseline') === null ? null : Number(a(host,'data-arena-verdict-head-baseline')),
    victimRect: a(host,'data-arena-verdict-victim-rect'),
    wordText: word?.textContent?.trim() ?? null, wordBox: boxOf(word), wordOpacity: word ? Number(getComputedStyle(word).opacity) : 0,
    duelText: q('arena-fatality-duel')?.textContent?.replace(/\s+/g,' ').trim() ?? null,
    headerShown: shown(root?.querySelector('[data-arena-theatre-header="true"]')), railShown: shown(q('arena-fighter-rail')),
    stage: boxOf(q('arena-stage')), rootScroll: root ? { top:Math.round(root.scrollTop), height:Math.round(root.scrollHeight), client:Math.round(root.clientHeight) } : null, viewport:[innerWidth,innerHeight],
  };
});
try {
  phase = 'world → real-time show';
  await driver.resetAndBoot('?autostart=1');
  // Wave 96 (W2-AUDIO-16) — a WebAudio spy that tags every oscillator created
  // under playArenaHorn: the only horn this show may sound is the start one,
  // so the withheld terminal victory fanfare is proved, not assumed.
  await driver.cdp.evaluate(() => {
    const log = { calls: 0, hornStacks: [] };
    window.__arenaHornSpy = log;
    const proto = (window.AudioContext || window.webkitAudioContext)?.prototype;
    if (!proto || proto.__w96HornSpy) return;
    const orig = proto.createOscillator;
    proto.createOscillator = function patchedCreateOscillator() {
      log.calls += 1;
      try {
        const stack = String(new Error().stack || '');
        const lines = stack.split('\n');
        const at = lines.findIndex((l) => /playArenaHorn/.test(l));
        // One entry per oscillator, tagged with the playArenaHorn frame and its
        // caller site: deduped, it counts how many horn CALL SITES fired.
        if (at >= 0) log.hornStacks.push((lines[at].trim() + ' <- ' + (lines[at + 1] || '').trim()).slice(0, 320));
      } catch { /* stack capture is best-effort */ }
      return orig.apply(this, arguments);
    };
    proto.__w96HornSpy = true;
  });
  await driver.navigateToWorld3D();
  await openWorldTravel(driver);
  await driver.clickButton(/Gladiator Arena Fight/i);
  await sleep(700);
  await driver.clickSelector('[data-testid="world3d-launch-ap-combat"]');
  await driver.waitForCombatArenaReady();
  await driver.waitFor(() => document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-theatre') === 'true', 5000, 100, 'auto theatre did not start');
  await driver.waitFor(() => Number(document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-elapsed') || 0) > 500, 12000, 100, 'show clock did not pass the intro');
  if (await driver.cdp.evaluate(() => document.querySelector('[data-testid="spectacle-speed"]')?.getAttribute('data-speed')) === '1') await driver.clickSelector('[data-testid="spectacle-speed"]');
  await sleep(450);
  phase = 'skinned show is visible';
  const live = await snap();
  console.log('ARENA SKINNED SHOW', JSON.stringify({ eligible:live.eligible, applied:live.applied, models:live.models, meshes:live.meshes, animators:live.animators, bones:live.bones, moving:live.moving, motion:live.motion, states:live.states, ritual:live.ritual }));
  assert.ok(Number(live.eligible) >= 9 && live.applied === live.eligible, 'every real-time show actor must get a high-res skinned attach: ' + JSON.stringify({eligible:live.eligible,applied:live.applied}));
  assert.equal(live.models, 'citizen,executioner,hound,lion', 'both human and beast skinned models are on the sand');
  assert.ok(Number(live.meshes) >= 140, 'hundreds of skinned meshes are in the show, not legacy placeholders');
  assert.ok(Number(live.animators) >= 9 && Number(live.bones) >= 20 && Number(live.moving) >= 1, 'the show is running real skeletal animation');
  assert.ok(Number(live.motion) > 0, 'skeletal bone motion is non-zero');
  const states0 = JSON.parse(live.states || '{}');
  assert.ok(Object.values(states0).reduce((a,b)=>a+b,0) === Number(live.animators), 'every animator reports one clip state');
  assert.ok(Math.abs(Number(live.ritual) - 0.08) < 0.001, 'clean theatre dims the holo-ritual to 8%, got ' + live.ritual);
  assert.equal(live.inworldMarkers, 'hidden', 'clean theatre hides floating nameplates and selection discs so the skinned cast reads');
  assert.ok(live.stage.width >= 1300 && live.stage.height >= 700, 'the skinned show fills the viewport at entry: ' + JSON.stringify(live.stage));
  assert.equal(live.rootScroll.height, live.rootScroll.client, 'no page scroll in the clean show');
  assert.equal(live.verdict, false, 'no verdict card covers the skinned cast before the result');
  await writeFile(shot('arena-show-clean-live.png'), await driver.cdp.captureScreenshot());
  phase = 'verdict → slay';
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="spectacle-verdict"]')), 90000, 250, 'the show never produced a verdict');
  await sleep(300);
  // Wave 99 integration: lane B's W2-ONB-99-01 auto-opens the verdict sheet at
  // terminal and the gold-header chip is a toggle ("Close Verdict" when open).
  // Only click the chip when the sheet is still closed so the test can never
  // toggle the auto-opened verdict shut.
  const verdictAlreadyOpen = await driver.cdp.evaluate(() => document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-overlay') === 'verdict');
  if (!verdictAlreadyOpen) {
    await driver.clickSelector('[data-testid="arena-theatre-verdict-open"]');
  }
  await driver.waitFor(() => document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-overlay') === 'verdict', 2500, 80, 'verdict overlay did not open');
  await sleep(200);
  const opened = await snap();
  console.log('VERDICT OPEN', JSON.stringify({phase:opened.combatPhase, slay:opened.slay, victim:opened.victim, verdict:opened.verdict}));
  assert.equal(opened.combatPhase, 'victory', 'this run must reach a victory verdict to expose the player choice');
  assert.equal(opened.slay, true, 'Slay choice must be visible in the opened verdict');
  // The rise window is ~250 ms of show clock and CDP evaluate round-trips can take
  // as long again, so the page itself watches every rAF for the first head lift
  // and records the state + wall time of that exact frame.
  await driver.cdp.evaluate(() => {
    window.__lastBreathMonitor = { rise: null, contact: null, peak: 0, samples: 0, lowY: null, trace: [] };
    const tick = () => {
      const rec = window.__lastBreathMonitor;
      if (!rec) return;
      const root = document.querySelector('[data-testid="combat-arena-3d"]');
      const host = root?.querySelector('canvas')?.parentElement;
      const clip = host?.getAttribute('data-arena-verdict-clip');
      const state = host?.getAttribute('data-arena-verdict-clip-state');
      const y = Number(host?.getAttribute('data-arena-verdict-head-y') ?? 'NaN');
      const baseline = Number(host?.getAttribute('data-arena-verdict-head-baseline') ?? 'NaN');
      const fatality = root?.getAttribute('data-arena-fatality');
      rec.samples += 1;
      if (clip === 'last_breath' && state === 'playing' && Number.isFinite(y) && Number.isFinite(baseline)) {
        rec.peak = Math.max(rec.peak, y - baseline);
        if (!rec.rise && y - baseline >= 0.25) rec.rise = { wall: Date.now(), clip, state, y, baseline, fatality, rect: host.getAttribute('data-arena-verdict-victim-rect') };
      }
      if (rec.rise && !rec.contact && fatality === 'strike') rec.contact = { wall: Date.now(), y: Number.isFinite(y) ? y : null };
      if (rec.contact && Number.isFinite(y) && (rec.lowY === null || y < rec.lowY)) rec.lowY = y;
      rec.trace.push({ t: Date.now(), y: Number.isFinite(y) ? Math.round(y * 1000) / 1000 : null, c: clip || null, s: state || null, f: fatality || null });
      if (rec.trace.length > 1500) rec.trace.shift();
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  await driver.cdp.send('Page.startScreencast', { format: 'png', everyNthFrame: 1, maxWidth: 1440, maxHeight: 900 });
  const slayAt = Date.now();
  await driver.clickSelector('[data-testid="spectacle-verdict-slay"]');
  phase = 'fatality wind-up';
  await driver.waitFor(() => document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-fatality') === 'wind-up', 4000, 20, 'fatality wind-up never started');
  const wind = await snap();
  console.log('WIND SNAP', JSON.stringify({ ms: Date.now() - slayAt, fatality: wind.fatality, attacker: wind.attacker, victim: wind.victim, clip: wind.clip, clipState: wind.clipState, headY: wind.headY, headBaseline: wind.headBaseline, fallen: wind.fallen, models: wind.models, eligible: wind.eligible, applied: wind.applied }));
  assert.equal(wind.style, 'imperial', 'the hero Valerius resolves to the Imperial finisher');
  assert.equal(wind.move, 'Imperial Judgment', 'the signature move name is on the root');
  assert.ok((wind.windupText || '').includes('The throne answers'), 'the wind-up shows the signature line');
  assert.ok(!/sand claims/i.test(wind.windupText || ''), 'the old shared placeholder line is gone');
  assert.equal(wind.overlay, 'none', 'the verdict sheet leaves the sand for the kill');
  assert.ok(wind.fallen && wind.fallen.split(',').every((s) => s === 'defeat'), 'the victim is already fallen and holds defeat through the wind-up, got ' + wind.fallen);
  assert.equal(wind.verdict, false, 'no verdict card covers the kill');
  assert.equal(wind.headerShown, false, 'header chrome hides for the kill');
  assert.equal(wind.railShown, false, 'fighter rail hides for the kill');
  assert.ok(wind.stage.width >= 1300 && wind.stage.height >= 700, 'the kill keeps the full-bleed arena canvas: ' + JSON.stringify(wind.stage));
  assert.equal(wind.rootScroll.height, wind.rootScroll.client, 'no scroll while framing the kill');
  assert.equal(wind.ritual, '0', 'the holo-seal and floating rings vanish for the kill');
  const windCam = JSON.parse(wind.camera || 'null');
  console.log('VERDICT CAMERA WIND-UP', JSON.stringify(windCam));
  assert.ok(windCam && windCam.stage === 'wind-up', 'the fatality establishes on the planned wind-up camera');
  assert.ok(windCam.radius <= 8.6, 'the fatality wind-up lens stays on the sand (radius ≤ 8.6 m), got ' + windCam.radius);
  assert.ok(windCam.clearanceDeg >= 14, 'the fatality wind-up frame clears the horizon by ≥ 14°, got ' + windCam.clearanceDeg);
  phase = 'last breath verdict clip';
  const baselineHeadY = wind.headY;
  assert.ok(Number.isFinite(baselineHeadY) && baselineHeadY > 0, 'the wind-up snapshot records the condemned head world Y, got ' + wind.headY);
  // Baseline = a Page.captureScreenshot requested at the wind-up snapshot. It is NOT
  // awaited here: its round-trip can outlast the show while the rAF clock keeps
  // running. The returned image is the wind-up surface (condemned still collapsed).
  const windShotPromise = driver.cdp.captureScreenshot().then((png) => {
    console.log('WIND SHOT', JSON.stringify({ ms: Date.now() - slayAt, bytes: png.length }));
    return png;
  });
  await driver.waitFor(() => Boolean(window.__lastBreathMonitor && window.__lastBreathMonitor.rise), 12000, 10, 'the last_breath clip never lifted the condemned head 0.25 m above its wind-up baseline');
  const monitor = await driver.cdp.evaluate(() => JSON.parse(JSON.stringify(window.__lastBreathMonitor)));
  console.log('LAST BREATH MONITOR', JSON.stringify({ rise: monitor.rise, contact: monitor.contact, peak: monitor.peak, samples: monitor.samples, riseMs: monitor.rise ? monitor.rise.wall - slayAt : null }));
  const riseInfo = monitor.rise;
  assert.ok(riseInfo, 'the in-page rAF monitor recorded the last_breath rise');
  assert.equal(riseInfo.clip, 'last_breath', 'the verdict reaction clip is named on the arena');
  assert.equal(riseInfo.state, 'playing', 'the last_breath clip is live, not held or idle, on the rise frame');
  assert.equal(riseInfo.fatality, 'wind-up', 'the rise is measured inside the wind-up, before contact');
  assert.ok(riseInfo.y - wind.headY >= 0.25, 'the condemned head sits at least 0.25 m above its wind-up baseline: ' + JSON.stringify({ wind: wind.headY, rise: riseInfo.y }));
  assert.ok(Number.isFinite(riseInfo.baseline) && Math.abs(riseInfo.baseline - wind.headY) <= 0.02, 'the reported baseline matches the wind-up head Y, got ' + riseInfo.baseline + ' vs ' + wind.headY);
  let riseFrame = null;
  const riseWindowEnd = monitor.contact ? monitor.contact.wall : slayAt + 3000;
  const tsT0 = Date.now();
  while (Date.now() - tsT0 < 3000) {
    riseFrame = castFrames.list.find((f) => f.ts !== null && f.ts * 1000 >= riseInfo.wall && f.ts * 1000 <= riseWindowEnd);
    if (riseFrame) break;
    await sleep(20);
  }
  assert.ok(riseFrame, 'the screencast delivered a frame whose capture time falls inside the rise window');
  console.log('RISE FRAME', JSON.stringify({ at: riseFrame.at - slayAt, ts: Math.round(riseFrame.ts * 1000 - slayAt), bytes: riseFrame.png.length, contactAt: monitor.contact ? monitor.contact.wall - slayAt : null, riseWall: Math.round(riseInfo.wall - slayAt) }));
  const risePng = riseFrame.png;
  await writeFile(shot('arena-lastbreath-rise-live.png'), risePng);
  const riseCrimson = crimsonStats(risePng);
  console.log('LAST BREATH CRIMSON RISE', JSON.stringify(riseCrimson));
  assert.ok(riseCrimson.pixels <= 900, 'the cape hangs with gravity: crimson pixels in x 880-1300, y 380-580 on the rise <= 900, got ' + riseCrimson.pixels + ' ' + JSON.stringify(riseCrimson));
  assert.ok(riseCrimson.longestRow <= 150, 'no crimson board: the longest crimson row on the rise <= 150 px, got ' + riseCrimson.longestRow + ' at y=' + riseCrimson.longestRowY);
  await driver.cdp.send('Page.stopScreencast');
  const rise = { clip: riseInfo.clip, clipState: riseInfo.state, headY: riseInfo.y, fatality: riseInfo.fatality, victimRect: riseInfo.rect, headBaseline: riseInfo.baseline };
  const rect = (rise.victimRect || '').split(',').map(Number);
  assert.equal(rect.length, 4, 'the arena reports a victim screen box for the crop check: ' + rise.victimRect);
  let crop = null;
  phase = 'fatality strike';
  await driver.waitFor(() => document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-fatality') === 'strike', 6500, 20, 'fatality strike never started');
  const strikeAt = Date.now() - slayAt;
  assert.ok(strikeAt >= 600, 'the strike waits for the overhead clip contact (~722ms), got ' + strikeAt + 'ms');
  await sleep(350);
  const flat = await snap();
  const late = await driver.cdp.evaluate(() => ({ lowY: window.__lastBreathMonitor.lowY }));
  console.log('LAST BREATH LATE FALL', JSON.stringify({ clip: flat.clip, clipState: flat.clipState, headY: flat.headY, baseline: wind.headY, delta: flat.headY - wind.headY, lowY: late.lowY, lowDelta: late.lowY === null ? null : late.lowY - wind.headY }));
  assert.ok(late.lowY !== null && late.lowY < wind.headY, 'the condemned head falls below its wind-up baseline after contact: low ' + late.lowY + ' vs ' + wind.headY);
  await driver.waitFor(() => {
    const root = document.querySelector('[data-testid="combat-arena-3d"]');
    const host = root?.querySelector('canvas')?.parentElement;
    const parts = (host?.getAttribute('data-arena-crowd-wave') || '').split(':');
    const w = document.querySelector('[data-testid="arena-fatality-word"]');
    const crowdMoves = root?.getAttribute('data-arena-verdict-reaction') === 'cheer' && parts[0] === 'cheer' && Number(parts[2]) > 0 && Number(parts[3]) > 0;
    return crowdMoves && Boolean(w) && Number(getComputedStyle(w).opacity) >= 0.8;
  }, 2500, 20, 'the cheering crowd never moved while the MORS word was bright');
  const strike = await snap();
  console.log('FATALITY STRIKE', JSON.stringify({attacker:strike.attacker, victim:strike.victim, word:strike.wordText, style:strike.style, move:strike.move, moveText:strike.moveText, strikeAt, duel:strike.duelText, wordBox:strike.wordBox, opacity:strike.wordOpacity, ritual:strike.ritual, stage:strike.stage, scroll:strike.rootScroll}));
  assert.equal(strike.wordText, 'MORS', 'the poster death word is the same MORS the finisher banner and the praeco say');
  assert.equal(strike.reaction, 'cheer', 'the tiers answer a slay with the cheer reaction');
  const cheerWave = (strike.crowdWave || '').split(':');
  assert.equal(cheerWave[0], 'cheer', 'the live sample names the full-lap cheer ola');
  assert.ok(Number(cheerWave[2]) > 0 && Number(cheerWave[3]) > 0, 'actual spectator bodies lift and arms rise during the cheer: ' + strike.crowdWave);
  assert.ok(Number(cheerWave[4]) > 0.03 && Number(cheerWave[4]) <= 0.36, 'the cheer stays within the full-height ola budget, got ' + cheerWave[4]);
  console.log('CROWD CHEER WAVE', JSON.stringify({sample:strike.crowdWave, liftedSeats:Number(cheerWave[2]), raisedArms:Number(cheerWave[3]), peakLiftM:Number(cheerWave[4])}));
  assert.equal(strike.style, 'imperial', 'the attack keeps the same signature style at strike');
  assert.equal(strike.moveText, 'Imperial Judgment', 'the move name remains above the MORS title');
  assert.ok(strike.wordBox && strike.wordBox.width >= 500 && strike.wordBox.height >= 80, 'the title must be a large screen-filling word');
  assert.ok(strike.wordOpacity >= 0.8, 'the title is painted, not hidden under the capture');
  // Wave 96 (W2-AUDIO-16) — the finisher score's beat list lands in order and
  // completes with the brass sting at strike + 0.62 s.
  phase = 'fatality audio beat list';
  await driver.waitFor(() => document.querySelector('[data-testid="combat-arena-3d"] canvas')?.parentElement?.getAttribute('data-arena-audio-beats') === 'riser,contact,apex,hush,fall,clatter,sting', 4000, 20, 'the finisher score never completed its beat list');
  const audioStrike = await snap();
  console.log('FATALITY AUDIO BEATS', JSON.stringify({ beats: audioStrike.audioBeats }));
  assert.equal(audioStrike.audioBeats, 'riser,contact,apex,hush,fall,clatter,sting', 'the slay scores riser → contact → apex → hush → fall → clatter and hands over to the brass sting');
  assert.ok(!/horn|fanfare|victory/i.test(audioStrike.audioBeats || ''), 'the terminal victory fanfare is not in the finisher beat list');
  const hornSpy = await driver.cdp.evaluate(() => ({ calls: window.__arenaHornSpy?.calls ?? -1, horns: window.__arenaHornSpy?.hornStacks ?? [] }));
  console.log('FATALITY HORN SPY', JSON.stringify({ calls: hornSpy.calls, horns: hornSpy.horns.length }));
  assert.ok(hornSpy.calls > 0, 'the WebAudio spy saw oscillator creation (the arena audio context is live)');
  assert.ok(hornSpy.horns.length >= 1, 'the show-start horn was captured by the spy (positive control for playArenaHorn)');
  const hornSites = [...new Set(hornSpy.horns)];
  console.log('FATALITY HORN SITES', JSON.stringify(hornSites));
  assert.equal(hornSites.length, 1, 'only the start horn may sound: the terminal victory fanfare is withheld for a Slay verdict — ' + JSON.stringify(hornSites));
  assert.match(strike.duelText || '', / executes /i, 'the duel caption names the attacker and victim');
  assert.ok(strike.attacker && strike.victim, 'attacker and victim are recorded as data attributes');
  assert.equal(strike.ritual, '0', 'the cinematic stage keeps the ritual cleared');
  assert.equal(strike.inworldMarkers, 'hidden', 'no in-world markers cover the kill');
  assert.equal(strike.headerShown, false, 'no HUD returns under the title');
  assert.equal(strike.stage.height >= 700, true, 'no black-band shrink during the kill');
  const strikePng = await driver.cdp.captureScreenshot();
  await writeFile(shot('arena-fatality-strike-live.png'), strikePng);
  await writeFile(shot('arena-lastbreath-strike-live.png'), strikePng);
  phase = 'fatality strike camera settle';
  await driver.waitFor(() => { const raw = document.querySelector('[data-testid="combat-arena-3d"] [data-arena-verdict-camera]')?.getAttribute('data-arena-verdict-camera') || ''; try { return JSON.parse(raw).stage === 'strike'; } catch { return false; } }, 9000, 25, 'fatality verdict camera never settled on the strike shot');
  const settled = await snap();
  const strikeCam = JSON.parse(settled.camera || 'null');
  const settledFallen = (settled.fallen || '').split(',').filter(Boolean);
  console.log('VERDICT CAMERA STRIKE', JSON.stringify(strikeCam));
  console.log('FALLEN POSE SETTLED', JSON.stringify({windup:wind.fallen,strike:strike.fallen,settled:settled.fallen}));
  assert.ok(settledFallen.length === 1 && settledFallen[0] === 'defeat', 'the executed victim remains in defeat after the strike, got ' + settled.fallen);
  assert.ok(strikeCam && strikeCam.stage === 'strike', 'the fatality push-in reports the settled strike camera');
  assert.ok(strikeCam.radius <= 8.6, 'the fatality strike lens stays on the sand (radius ≤ 8.6 m), got ' + strikeCam.radius);
  assert.ok(strikeCam.clearanceDeg >= 4, 'the fatality strike frame still clears the horizon by ≥ 4°, got ' + strikeCam.clearanceDeg);
  assert.ok(strikeCam.fov <= windCam.fov, 'the fatality strike tightens or holds the lens, never widens it');
  const settledPng = await driver.cdp.captureScreenshot();
  await writeFile(shot('arena-fatality-strike-settled-live.png'), settledPng);
  const settledCrimson = crimsonStats(settledPng);
  console.log('LAST BREATH CRIMSON SETTLED', JSON.stringify(settledCrimson));
  assert.ok(settledCrimson.pixels <= 200, 'the settled frame keeps the crimson cloth tucked: <= 200 crimson pixels, got ' + settledCrimson.pixels + ' ' + JSON.stringify(settledCrimson));
  phase = 'fatality restore';
  await driver.waitFor(() => document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-fatality') === 'none', 10000, 80, 'fatality never restored to the verdict');
  await sleep(350);
  const restored = await snap();
  console.log('RESTORED', JSON.stringify({phase:restored.combatPhase, overlay:restored.overlay, verdict:restored.verdict, slay:restored.slay, stage:restored.stage, ritual:restored.ritual, scroll:restored.rootScroll}));
  assert.equal(restored.combatPhase, 'victory');
  assert.equal(restored.overlay, 'verdict', 'the verdict returns after the kill cinematic');
  assert.equal(restored.verdict, true, 'the verdict sheet is reachable again');
  assert.equal(restored.slay, true, 'Slay is visible again only after the cinematic completes');
  assert.ok(restored.stage.width >= 1300 && restored.stage.height >= 700, 'the restored verdict keeps the large stage');
  assert.equal(restored.rootScroll.height, restored.rootScroll.client, 'no root scroll after the kill');
  assert.ok(Math.abs(Number(restored.ritual) - 0.08) < 0.001, 'the clean show ritual returns to 8% after the kill');
  assert.equal(restored.headerShown, true, 'header chrome returns after the kill');
  assert.equal(restored.railShown, true, 'fighter rail returns after the kill');
  assert.equal(restored.inworldMarkers, 'hidden', 'the clean show stays free of overlapping in-world plates after the kill');
  assert.equal(restored.camera, null, 'the verdict-camera diagnostic is cleared with the cinematic');
  assert.equal(restored.fallen, null, 'the fallen-pose diagnostic is cleared with the cinematic');
  assert.equal(restored.clip, null, 'the verdict reaction clip name is cleared with the cinematic');
  assert.equal(restored.clipState, null, 'the verdict clip state is cleared with the cinematic');
  assert.equal(restored.victimRect, null, 'the victim screen box is cleared with the cinematic');
  assert.equal(restored.headY, null, 'the condemned head diagnostic is cleared with the cinematic');
  await writeFile(shot('arena-fatality-restored-live.png'), await driver.cdp.captureScreenshot());
  // The deferred wind-up capture (requested before the lift) is the baseline frame.
  const windShot = await windShotPromise;
  await writeFile(shot('arena-fatality-windup-live.png'), windShot);
  crop = cropDiff(windShot, risePng, rect, 24);
  console.log('LAST BREATH CROP', JSON.stringify({ rect, ...crop }));
  assert.ok(crop.ratio >= 0.02, 'the fixed victim crop changed at least 2 % of pixels (>24/255) between the wind-up baseline and the rise: ' + JSON.stringify(crop));
  await driver.clearErrorsAndAssertClean('arena fatality');
  console.log(JSON.stringify({ ok: true, screenshots: ['arena-show-clean-live.png','arena-fatality-windup-live.png','arena-lastbreath-rise-live.png','arena-lastbreath-strike-live.png','arena-fatality-strike-live.png','arena-fatality-strike-settled-live.png','arena-fatality-restored-live.png'], verdictClip: {name: rise.clip, state: rise.clipState, baselineY: wind.headY, riseY: rise.headY, crop}, crimson: {rise: riseCrimson, settled: settledCrimson}, camera: {windup: windCam, strike: strikeCam}, fallen: {windup: wind.fallen, settled: settled.fallen}, skinned: {eligible:live.eligible, applied:live.applied, meshes:live.meshes, animators:live.animators, bones:live.bones}, fatality: {attacker:strike.attacker, victim:strike.victim, style:strike.style, move:strike.move, strikeAt, stage:strike.stage, word:strike.wordText, opacity:strike.wordOpacity}, crowd: {reaction:strike.reaction, wave:strike.crowdWave} }));
} catch (error) { console.error('FAILED AT PHASE:', phase); throw error; } finally { await driver.close(); }
