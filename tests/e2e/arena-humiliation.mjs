#!/usr/bin/env node
/** Real Chrome proof: choosing Humiliate after victory performs the non-lethal, prop-driven HUMILIATION spectacle, keeps the arena full-bleed, and lifts the Spectacle score. */
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, sleep } from './app-driver.mjs';
import { openWorldTravel } from './world-travel.mjs';
import { decodePng } from './png-diff.mjs';
import { installCinematicRecorder, stopCinematicRecorder, readCinematic, waitCinematic, waitRiseFrame, castFrameBetween, waitCastFrameBetween, describeTransitions } from './arena-cinematic-wait.mjs';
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
const widenCdp = (d) => {
  const rawSend = d.cdp.send.bind(d.cdp);
  d.cdp.send = (method, params = {}, timeoutMs = 15000) => rawSend(method, params, timeoutMs === 15000 ? 45000 : timeoutMs);
};
widenCdp(driver);
let phase = 'boot';
// The rise frame is picked from the CDP screencast: frames arrive from the compositor
// asynchronously (about 10 fps, delivery 100-400 ms after the pixels). metadata.timestamp
// is the capture time in epoch seconds, so frames are matched to the in-page monitor by
// that stamp and never by Node receipt time. The wind-up baseline is the last screencast
// frame captured during the wind-up, before the rise tick (the same delivery path).
const castFrames = { list: [] };
driver.cdp.on('Page.screencastFrame', (p) => {
  castFrames.list.push({ at: Date.now(), ts: p.metadata?.timestamp ?? null, png: Buffer.from(p.data, 'base64') });
  if (castFrames.list.length > 150) castFrames.list.shift();
  driver.cdp.send('Page.screencastFrameAck', { sessionId: p.sessionId }).catch(() => {});
});
const snapPage = () => {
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
    propsAttr: a(root,'data-arena-humiliation-props'), crowdAttr: a(root,'data-arena-humiliation-crowd'), reaction: a(root,'data-arena-verdict-reaction'), crowdWave: a(host,'data-arena-crowd-wave'), audioBeats: a(host,'data-arena-audio-beats'),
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
    // Wave 96 (W2-PSY-91A) — the thumb remembers: pre-thumb chant banner,
    // live price faces and the post-verdict receipt.
    chantBanner: (() => { const el = q('spectacle-verdict-chant'); if (!el) return null; return { shown: shown(el), chant: a(el,'data-chant'), favour: Number(a(el,'data-chant-favour')), text: el.textContent?.replace(/\s+/g,' ').trim() ?? null }; })(),
    memory: (() => {
      const face = (id) => {
        const el = q('spectacle-verdict-' + id);
        if (!el) return null;
        const chip = q('spectacle-verdict-' + id + '-favour');
        const chipBox = chip?.getBoundingClientRect();
        return {
          favour: a(el,'data-favour'), satiety: a(el,'data-satiety'), chant: a(el,'data-chant'), chantFavour: a(el,'data-chant-favour'),
          disabled: el.disabled === true,
          shownFavour: Boolean(chipBox && chipBox.width > 2 && chipBox.height > 2 && getComputedStyle(chip).visibility !== 'hidden' && getComputedStyle(chip).display !== 'none'),
          favourText: chip?.textContent?.replace(/\s+/g,' ').trim() ?? null,
          text: el.textContent?.replace(/\s+/g,' ').trim() ?? null,
        };
      };
      const r = q('spectacle-verdict-receipt');
      return {
        hum: face('humiliate'), slay: face('slay'), spare: face('spare'),
        receipt: r ? { shown: shown(r), verdict: a(r,'data-verdict'), satiety: Number(a(r,'data-satiety')), streak: Number(a(r,'data-streak')), chant: a(r,'data-chant'), chantMatched: a(r,'data-chant-matched'), chantFavour: Number(a(r,'data-chant-favour')), favour: Number(a(r,'data-favour')), appliedFavour: Number(a(r,'data-applied-favour')), before: a(r,'data-favour-before'), after: a(r,'data-favour-after'), favourText: q('spectacle-verdict-receipt-favour')?.textContent?.replace(/\s+/g,' ').trim() ?? null, crowdText: q('spectacle-verdict-receipt-crowd')?.textContent?.replace(/\s+/g,' ').trim() ?? null } : null,
      };
    })(),
    // Wave 99 (W2-ONB-99-01) — the verdict gate that keeps both exits closed
    // until the thumb is on the record.
    gate: (() => {
      const ret = q('arena-theatre-return');
      const wide = (el) => Boolean(el && el.getBoundingClientRect().width > 10);
      const concludes = Array.from(root?.querySelectorAll('[data-testid="combat-conclude"]') || []).filter(wide);
      return {
        returnDisabled: Boolean(ret && ret.disabled === true),
        returnTitle: ret?.getAttribute('title') ?? null,
        concludeDisabled: concludes.length > 0 && concludes.every((b) => b.disabled === true),
        concludeTitle: concludes.map((b) => b.getAttribute('title') ?? null),
      };
    })(),
    // Wave 99 (W2-PSY-98A) — the live chant forecast and the staged patron ask.
    forecast: (() => {
      const el = q('crowd-chant-forecast');
      return el ? { shown: shown(el), chant: a(el, 'data-chant'), text: el.textContent?.replace(/\s+/g, ' ').trim() ?? null } : null;
    })(),
    theatreForecast: (() => {
      const el = q('arena-theatre-chant-forecast');
      return el ? { shown: shown(el), chant: a(el, 'data-chant'), text: el.textContent?.replace(/\s+/g, ' ').trim() ?? null } : null;
    })(),
    patron: (() => {
      const el = q('spectacle-verdict-patron');
      const bill = q('arena-stage-bill-patron');
      const notes = ['spare', 'slay', 'humiliate'].map((id) => {
        const n = q('spectacle-verdict-' + id + '-patron');
        return { id, shown: shown(n), text: n?.textContent?.replace(/\s+/g, ' ').trim() ?? null };
      });
      return {
        victory: el ? { shown: shown(el), requestId: a(el, 'data-request-id'), requiredVerdict: a(el, 'data-required-verdict'), text: el.textContent?.replace(/\s+/g, ' ').trim() ?? null } : null,
        bill: bill ? { shown: shown(bill), requestId: a(bill, 'data-request-id'), text: bill.textContent?.replace(/\s+/g, ' ').trim() ?? null } : null,
        notes,
      };
    })(),
    headerShown: shown(root?.querySelector('[data-arena-theatre-header="true"]')), railShown: shown(q('arena-fighter-rail')),
    stage: boxOf(q('arena-stage')), rootScroll: root ? { top:Math.round(root.scrollTop), height:Math.round(root.scrollHeight), client:Math.round(root.clientHeight) } : null, viewport:[innerWidth,innerHeight],
  };
};
const snap = () => driver.cdp.evaluate(snapPage);
const signedFavour = (value) => (Number(value) >= 0 ? '+' + Number(value) : String(Number(value)));
/**
 * Wave 96 — the three thumbs must all carry their numeric price visibly before
 * the click: "favour ±N · satiety ±M · chant ±6" (never title-only), each equal
 * to satiety + the chant favour (+6 obeyed / −4 ignored) of the shared helper.
 */
function assertFavourFaces(snapObj, label) {
  assert.ok(snapObj.chantBanner && snapObj.chantBanner.shown, label + ': the pre-thumb chant banner is not visible');
  const chant = snapObj.chantBanner.chant;
  assert.ok(['slay', 'humiliate', 'spare'].includes(chant), label + ': chant is not one of the three thumbs: ' + chant);
  for (const [key, id] of [['spare', 'spare'], ['slay', 'slay'], ['hum', 'humiliate']]) {
    const face = snapObj.memory[key];
    assert.ok(face, label + ': the ' + id + ' button is missing before the verdict');
    assert.equal(face.shownFavour, true, label + ': the ' + id + ' price chip is not visible (title-only is forbidden)');
    assert.equal(face.disabled, false, label + ': the ' + id + ' thumb should be live before the click');
    assert.equal(face.chant, chant, label + ': ' + id + ' reads a different chant than the banner');
    assert.equal(Number(face.chantFavour), id === chant ? 6 : -4, label + ': ' + id + ' chant favour must be +6 obeyed / −4 ignored');
    assert.equal(Number(face.favour), Number(face.satiety) + Number(face.chantFavour), label + ': ' + id + ' favour must be satiety + chant favour');
    assert.ok(face.favourText && face.favourText.includes('favour ' + signedFavour(face.favour)), label + ': ' + id + ' visible chip does not state its favour: ' + face.favourText);
    assert.ok(face.favourText.includes('satiety ' + signedFavour(face.satiety)), label + ': ' + id + ' visible chip does not state its satiety: ' + face.favourText);
    assert.ok(face.favourText.includes('chant '), label + ': ' + id + ' visible chip does not state its chant term: ' + face.favourText);
  }
  return chant;
}
function assertReceiptVerdict(r, expected, label) {
  assert.ok(r && r.shown, label + ': the verdict receipt is not visible');
  assert.equal(r.verdict, expected.choice, label + ': receipt names the wrong thumb');
  assert.equal(r.satiety, expected.satiety, label + ': receipt satiety mismatch');
  assert.equal(r.streak, expected.streak, label + ': receipt streak mismatch');
  assert.equal(r.chant, expected.chant, label + ': receipt chant mismatch');
  assert.equal(r.chantMatched, String(expected.chant === expected.choice), label + ': receipt chantMatched mismatch');
  assert.equal(r.chantFavour, expected.chant === expected.choice ? 6 : -4, label + ': receipt chant favour mismatch');
  assert.equal(r.favour, r.satiety + r.chantFavour, label + ': receipt favour must equal satiety + chant favour');
  assert.equal(r.appliedFavour, Number(r.after) - Number(r.before), label + ': receipt applied favour must equal the meter delta');
  // Wave 97 (W2-VOICE-97-01) — the receipt narrates the mob; the numbers stay in data-*.
  const narr =
    r.chantMatched === 'true'
      ? 'and the thumb obeyed.'
      : r.chant
        ? 'and the thumb refused them.'
        : 'No chant rose from the tiers.';
  assert.ok(r.favourText && r.favourText.includes(narr), label + ': receipt line does not narrate the chant: ' + r.favourText);
  assert.ok(r.crowdText && r.crowdText.includes('The tiers leave '), label + ': receipt line does not narrate the crowd: ' + r.crowdText);
  assert.ok(!/satiety|streak|→/.test((r.favourText || '') + ' ' + (r.crowdText || '')), label + ': receipt still recites arithmetic: ' + r.favourText + ' / ' + r.crowdText);
  return r;
}
try {
  phase = 'world → real-time show';
  await driver.resetAndBoot('?autostart=1');
  // Wave 96 (W2-AUDIO-16) — a WebAudio spy that tags every oscillator created
  // under playArenaHorn: the only horn this show may sound is the start one,
  // so the withheld terminal fanfare is proved, not assumed.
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
  await driver.waitFor(() => document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-elapsed') !== null, 5000, 100, 'show clock missing');
  await driver.waitFor(() => Number(document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-elapsed') || 0) > 500, 12000, 100, 'show clock did not pass the intro');
  if (await driver.cdp.evaluate(() => document.querySelector('[data-testid="spectacle-speed"]')?.getAttribute('data-speed')) === '1') await driver.clickSelector('[data-testid="spectacle-speed"]');
  // W2-PSY-98A — during the bout the crowd meter forecasts the chant in words.
  phase = 'bout → live chant forecast';
  const live = await snap();
  const CHANT_LINES = { slay: 'the tiers bay for blood', humiliate: 'they want a jest', spare: 'they would see mercy' };
  // The arena opens in the default clean real-time theatre: the crowd meter's
  // forecast is mounted behind the clean theatre, and the compact header strip
  // carries the same live forecast in words.
  assert.ok(live.theatreForecast && live.theatreForecast.shown, 'the clean theatre header shows the live chant forecast during the bout: ' + JSON.stringify(live.theatreForecast));
  assert.ok(['slay', 'humiliate', 'spare'].includes(live.theatreForecast.chant), 'the forecast names one of the three chants: ' + live.theatreForecast.chant);
  assert.equal(live.theatreForecast.text, CHANT_LINES[live.theatreForecast.chant], 'the forecast prints the verbatim VERDICT_CHANT_LINES line');
  assert.ok(!/\d/.test(live.theatreForecast.text || ''), 'the live forecast carries no digits: ' + live.theatreForecast.text);
  assert.ok(live.forecast && ['slay', 'humiliate', 'spare'].includes(live.forecast.chant), 'the crowd meter forecast is mounted with the same chant: ' + JSON.stringify(live.forecast));
  assert.equal(live.forecast.chant, live.theatreForecast.chant, 'header strip and crowd meter name the same chant');
  assert.equal(live.forecast.text, live.theatreForecast.text, 'header strip and crowd meter print the same chant line');
  assert.notEqual(live.overlay, 'verdict', 'the verdict sheet is not open while the bout is live');
  console.log('LIVE FORECAST', JSON.stringify({ theatre: live.theatreForecast, meter: live.forecast }));
  phase = 'verdict → humiliate';
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="spectacle-verdict"]')), 90000, 250, 'the show never produced a verdict');
  // W2-ONB-99-01 — every arena show now ends with the verdict sheet in front
  // of the sovereign: wait for the auto-open, do not click the chip (it is a
  // toggle and would close the drawer again).
  await driver.waitFor(() => document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-overlay') === 'verdict', 4000, 60, 'verdict overlay did not auto-open on victory');
  await sleep(200);
  const opened = await snap();
  console.log('VERDICT OPEN', JSON.stringify({phase:opened.combatPhase, humBtn:opened.humBtn, grade:opened.grade, skinned:{eligible:opened.eligible,applied:opened.applied,meshes:opened.meshes,animators:opened.animators,bones:opened.bones}}));
  assert.equal(opened.combatPhase, 'victory', 'this run must reach a victory verdict to expose the player choice');
  assert.equal(opened.humBtn, true, 'Humiliate choice must be visible in the opened verdict');
  assert.equal(opened.overlay, 'verdict', 'the victory verdict sheet auto-opened without a chip click');
  assert.equal(opened.gate.returnDisabled, true, 'the gold Return is gated until a thumb falls');
  assert.equal(opened.gate.returnTitle, 'Give the thumb — spare, slay or humiliate — before leaving the sand.', 'the gated Return carries the arena gate message');
  assert.equal(opened.gate.concludeDisabled, true, 'the outcome combat-conclude is gated until a thumb falls');
  assert.ok(opened.gate.concludeTitle.length >= 1 && opened.gate.concludeTitle.every((t) => t === 'Give the thumb — spare, slay or humiliate — before leaving the sand.'), 'every visible outcome CTA carries the gate message: ' + JSON.stringify(opened.gate.concludeTitle));
  assert.equal(opened.forecast, null, 'the live chant forecast is hidden once the victory sheet owns the chant');
  assert.equal(opened.patron.victory, null, 'a plain house card shows no patron ask');
  assert.equal(opened.patron.bill, null, 'a plain house card shows no patron bill line');
  assert.ok(opened.chantBanner && opened.chantBanner.shown, 'the pre-thumb chant banner is visible before the thumb falls');
  assert.ok(['slay','humiliate','spare'].includes(opened.chantBanner.chant), 'the chant names one of the three thumbs: ' + opened.chantBanner.chant);
  assert.ok(opened.chantBanner.text && opened.chantBanner.text.includes('The tiers chant'), 'the banner shows the tiers chanting');
  assert.ok(opened.memory.hum, 'the humiliate price face is present before the verdict');
  assert.equal(Number(opened.memory.hum.satiety), 16, 'a fresh campaign pays the first humiliate at satiety 16');
  assert.equal(opened.memory.hum.chant, opened.chantBanner.chant, 'every thumb reads the same pre-thumb chant');
  assert.equal(Number(opened.memory.hum.chantFavour), opened.chantBanner.chant === 'humiliate' ? 6 : -4, 'obeying the chant pays +6, ignoring it costs −4');
  assert.equal(Number(opened.memory.hum.favour), 16 + Number(opened.memory.hum.chantFavour), 'the price face is satiety + chant');
  assert.equal(opened.memory.hum.disabled, false, 'the price face is a live button before the verdict');
  assert.equal(opened.memory.receipt, null, 'no receipt exists before a thumb falls');
  assertFavourFaces(opened, 'bout 1 open');
  console.log('VERDICT MEMORY OPEN', JSON.stringify({ chantBanner: opened.chantBanner, hum: opened.memory.hum }));
  const gradeBefore = Number(opened.grade);
  assert.ok(Number.isFinite(gradeBefore) && gradeBefore >= 0 && gradeBefore <= 100, 'the verdict carries the pre-choice spectacle score');
  // Wave 100 (W2-E2E-STABILITY-99): the verdict cinematic runs on the page's
  // rAF clock. The page samples every frame from before the click (stage
  // transitions, wind-up sample, rise, contact, low point, painted-word strike
  // sample, settled strike camera, completed beat list); Node asserts on those
  // recorded samples instead of re-reading the DOM after its own PNG work. The
  // old __shameMonitor only recorded the rise/contact; it never recorded what
  // the strike or the settled camera actually showed, and its Node-side waits
  // (line 341's baseline, the 6500 ms strike poll) judged the host's speed.
  await installCinematicRecorder(driver, snapPage, {
    stageAttr: 'data-arena-humiliation', clip: 'shame_writhe', wordTestId: 'arena-humiliation-word', reaction: 'laugh', waveKind: 'laugh',
    beats: 'riser,prop,laugh,razz,fall',
  });
  await driver.cdp.send('Page.startScreencast', { format: 'png', everyNthFrame: 1, maxWidth: 1440, maxHeight: 900 });
  const humiliateAt = Date.now();
  await driver.clickSelector('[data-testid="spectacle-verdict-humiliate"]');
  phase = 'humiliation wind-up';
  await waitCinematic(driver, 'wind', 4000, 'Humiliation wind-up never reached its painted state (data-arena-ritual-level 0)');
  const windRec = await readCinematic(driver);
  console.log('HUMILIATION STAGE TRANSITIONS', describeTransitions(windRec, humiliateAt));
  assert.ok(windRec.wind && windRec.wind.snap, 'the in-page sampler recorded the wind-up sample');
  const wind = windRec.wind.snap;
  console.log('HUMILIATION WIND-UP', JSON.stringify({stage:wind.stage, windup:wind.windupText, props:wind.propsAttr, ritual:wind.ritual, scroll:wind.rootScroll, headY:wind.headY, headBaseline:wind.headBaseline, transitions:describeTransitions(windRec, humiliateAt)}));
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
  // Wave 100 (W2-E2E-STABILITY-99): the rise is measured from the baseline the
  // product records before the clip can lift anything
  // (data-arena-verdict-head-baseline, snapshotted at wind-up). wind.headY is the
  // head's *current* Y at the wind-up sample and may already be lifted by the
  // clip's first frames (V99-01 saw 0.852 / 0.914 / 1.147 against 0.84); the old
  // line 341 compared the rise to it and line 342 demanded the recorded baseline
  // equal it within 0.02.
  assert.ok(Number.isFinite(wind.headY) && wind.headY > 0, 'the wind-up snapshot records a mocked head world Y, got ' + wind.headY);
  assert.ok(Number.isFinite(wind.headBaseline) && wind.headBaseline > 0, 'the wind-up snapshot records the verdict head baseline (data-arena-verdict-head-baseline), got ' + wind.headBaseline);
  // Wave 96: the wind-up baseline comes from the same screencast as the rise frame —
  // the last frame whose capture time is inside the wind-up, before the rise tick. The
  // old baseline (a Page.captureScreenshot requested here) blocked the sparse
  // screencast through the whole ~300 ms rise window on this box (the round-trip
  // outlasted the clip) and made the rise-frame assertion flake. The screenshot is
  // only taken after the show, so the frames flow uninterrupted.
  const windAt = Date.now();
  await waitCinematic(driver, 'rise', 12000, 'a mocked head never rose 0.25 m on the shame_writhe clip', 10);
  const monitor = await readCinematic(driver);
  console.log('SHAME WRITHE MONITOR', JSON.stringify({ rise: monitor.rise, contact: monitor.contact, peak: monitor.peak, samples: monitor.samples, riseMs: monitor.rise ? monitor.rise.wall - humiliateAt : null, transitions: describeTransitions(monitor, humiliateAt) }));
  const riseInfo = monitor.rise;
  // Loaded-host safety net for the rise still. The in-page rAF sampler just
  // recorded the rise tick; if the newest captured frame predates that tick by
  // more than 400 ms (or none exists) the screencast has stalled and the
  // compositor may skip the whole 300-450 ms rise window (hostile run: frames
  // at 16 ms, then nothing until 3049 ms). Only in that stalled case, ask the
  // browser for a still right at the rise tick and keep the request in flight
  // while the screencast is awaited. A screencast frame inside the window or
  // its ±450 ms tolerance is always preferred; the fallback is used only when
  // that pick is empty, and RISE FRAME logs which source the still came from.
  // The rise state itself is asserted from the sampler's recorded sample.
  const newestCastMs = castFrames.list.reduce((m, f) => (f.ts !== null && f.ts * 1000 > m ? f.ts * 1000 : m), 0);
  const castStalled = newestCastMs === 0 || newestCastMs < riseInfo.wall - 400;
  const safetyAt = Date.now();
  const safetyCapture = castStalled
    ? driver.cdp.captureScreenshot().then((png) => ({ png, at: Date.now() })).catch((err) => ({ err: String((err && err.message) || err), at: Date.now() }))
    : Promise.resolve({ skipped: true });
  assert.ok(riseInfo, 'the in-page rAF monitor recorded the shame_writhe rise');
  assert.equal(riseInfo.clip, 'shame_writhe', 'the verdict reaction clip is named on the arena');
  assert.equal(riseInfo.state, 'playing', 'the shame_writhe clip is live, not held or idle, on the rise frame');
  assert.equal(riseInfo.stage, 'wind-up', 'the rise is measured inside the wind-up, before contact');
  assert.ok(Number.isFinite(riseInfo.baseline) && riseInfo.baseline > 0, 'the rise frame reports the recorded head baseline, got ' + riseInfo.baseline);
  assert.ok(riseInfo.y - riseInfo.baseline >= 0.25, 'the mocked head sits at least 0.25 m above its recorded wind-up baseline: ' + JSON.stringify({ baseline: riseInfo.baseline, rise: riseInfo.y }));
  assert.ok(Math.abs(riseInfo.baseline - wind.headBaseline) <= 0.02, 'the baseline reported on the rise frame is the one recorded at wind-up, got ' + riseInfo.baseline + ' vs ' + wind.headBaseline);
  // The wind-up baseline: the last screencast frame captured inside the wind-up and
  // strictly before the rise tick (so it can never be the same frame as the rise one).
  let windFrame = null;
  for (const windT0 = Date.now(); Date.now() - windT0 < 2500; await sleep(20)) {
    // The lower bound is the click, not the (late) windAt stamp: the wind-up state is
    // committed synchronously on the click, and waiting for snap() pushed windAt so far
    // into the clip that the wind-up window could be empty.
    const inWind = castFrames.list.filter((f) => f.ts !== null && f.ts * 1000 >= humiliateAt && f.ts * 1000 < riseInfo.wall);
    if (inWind.length) { windFrame = inWind[inWind.length - 1]; break; }
  }
  console.log('CAST FRAMES', JSON.stringify({ windAt: windAt - humiliateAt, list: castFrames.list.map((f) => ({ ts: f.ts === null ? null : Math.round(f.ts * 1000 - humiliateAt), at: f.at - humiliateAt, kb: Math.round(f.png.length / 1024) })) }));
  assert.ok(windFrame, 'the screencast delivered a wind-up frame (capture time after the thumb fell, before the rise tick)');
  const windShot = windFrame.png;
  console.log('WIND FRAME', JSON.stringify({ at: windFrame.at - humiliateAt, ts: Math.round(windFrame.ts * 1000 - humiliateAt), bytes: windFrame.png.length, riseWall: Math.round(riseInfo.wall - humiliateAt) }));
  // Frames arrive 100-400 ms after they were captured and metadata.timestamp is the
  // capture time (epoch seconds) on the same clock as Date.now(). The rise frame is the
  // first frame whose capture time is at/after the rAF rise tick and before contact.
  const riseWindowEnd = monitor.contact ? monitor.contact.wall : humiliateAt + 3000;
  // Wave 100 (W2-E2E-STABILITY-99): the rise state is judged by the in-page rAF
  // sample; under host load the screencast may skip the brief rise window, so the
  // still comes from that window when present, else the nearest frame within ±450 ms.
  const risePick = await waitRiseFrame(castFrames, riseInfo.wall, riseWindowEnd, { toleranceMs: 450, timeoutMs: 3000 });
  let riseFrame = risePick.frame;
  let riseSource = 'screencast';
  if (!riseFrame) {
    const safety = await safetyCapture;
    if (safety.png) { riseFrame = { at: safety.at, ts: null, png: safety.png }; riseSource = 'capture-at-rise'; }
    else if (!safety.skipped) console.log('RISE SAFETY CAPTURE FAILED', JSON.stringify(safety));
  }
  assert.ok(riseFrame, 'the screencast delivered a frame at the rise (inside the rise window, or within 450 ms of it on a loaded host), or the stall-triggered capture at the rise tick returned a still' + JSON.stringify(castFrames.list.map((f) => (f.ts === null ? null : Math.round(f.ts * 1000 - humiliateAt)))));
  console.log('RISE FRAME', JSON.stringify({ source: riseSource, at: riseFrame.at - humiliateAt, ts: riseFrame.ts === null ? null : Math.round(riseFrame.ts * 1000 - humiliateAt), safetyAt: safetyAt - humiliateAt, castStalled, bytes: riseFrame.png.length, contactAt: monitor.contact ? monitor.contact.wall - humiliateAt : null, riseWall: Math.round(riseInfo.wall - humiliateAt), inWindow: risePick.inWindow, offsetMs: risePick.offsetMs === null ? null : Math.round(risePick.offsetMs) }));
  const risePng = riseFrame.png;
  await writeFile(shot('arena-shame-writhe-live.png'), risePng);
  // The screencast keeps running through the strike and the settle: the
  // strike-live and strike-settled stills are picked from it by compositor
  // capture time below. No PNG decode or captureScreenshot sits between the rise
  // and the strike any more (V99-02).
  const rise = { clip: riseInfo.clip, clipState: riseInfo.state, headY: riseInfo.y, humiliation: riseInfo.stage, victimRect: riseInfo.rect, headBaseline: riseInfo.baseline };
  const rect = (rise.victimRect || '').split(',').map(Number);
  assert.equal(rect.length, 4, 'the arena reports a victim screen box for the crop check: ' + rise.victimRect);
  let crop = null;
  phase = 'humiliation strike';
  // "Humiliation strike never started" is decided by the sampler's recorded
  // stage transition from the product's own data-arena-humiliation attribute,
  // not by a Node poll that could arrive after wind-up → strike → none ran.
  await waitCinematic(driver, 'strikeStage', 6500, 'Humiliation strike never started');
  await waitCinematic(driver, 'strike', 2500, 'the laughing crowd never moved while the HUMILIATION word was bright');
  const strikeRec = await readCinematic(driver);
  console.log('HUMILIATION STAGE TRANSITIONS', describeTransitions(strikeRec, humiliateAt));
  const strikeStageTransition = strikeRec.transitions.find((t) => t.stage === 'strike');
  assert.ok(strikeStageTransition, 'the sampler recorded the wind-up → strike transition');
  const strikeAt = strikeStageTransition.wall - humiliateAt;
  assert.ok(strikeAt >= 600, 'the strike waits for the overhead clip contact (~722ms), got ' + strikeAt + 'ms');
  assert.ok(strikeRec.strike && strikeRec.strike.snap, 'the in-page sampler recorded the painted-HUMILIATION strike sample');
  const strike = strikeRec.strike.snap;
  const propIds = (strike.propsAttr || '').split(',').map((id) => id.trim()).filter(Boolean);
  console.log('HUMILIATION STRIKE', JSON.stringify({word:strike.wordText, move:strike.moveText, duel:strike.duelText, props:strike.propsAttr, propsText:strike.propsText, crowd:strike.crowdText, grade:strike.grade, wordBox:strike.wordBox, opacity:strike.wordOpacity, stage:strike.stage, scroll:strike.rootScroll, strikeAt}));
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
  // The fall is read from the sampler's recorded low point after contact; the
  // baseline is the recorded one, never wind.headY.
  await waitCinematic(driver, 'fall', 6000, 'the mocked head never fell below its recorded wind-up baseline after contact');
  const fallenRec = await readCinematic(driver);
  console.log('SHAME WRITHE LATE FALL', JSON.stringify({ contactAt: fallenRec.contact ? fallenRec.contact.wall - humiliateAt : null, lowY: fallenRec.lowY, baseline: fallenRec.rise.baseline, lowDelta: fallenRec.lowY === null ? null : fallenRec.lowY - fallenRec.rise.baseline, peak: fallenRec.peak }));
  assert.ok(fallenRec.lowY !== null && fallenRec.lowY < fallenRec.rise.baseline, 'the mocked head falls below its recorded wind-up baseline after contact: low ' + fallenRec.lowY + ' vs ' + fallenRec.rise.baseline);
  // Wave 96 (W2-AUDIO-16) — the mockery's beat list ends at the slide fall:
  // no sting, no apex/hush/clatter, and the bed was never stopped for it. The
  // sampler records the frame where the full list is on the host.
  phase = 'humiliation audio beat list';
  await waitCinematic(driver, 'beats', 4000, 'the mockery score never completed its beat list');
  const audioStrike = await snap();
  console.log('HUMILIATION AUDIO BEATS', JSON.stringify({ beats: audioStrike.audioBeats }));
  assert.equal(audioStrike.audioBeats, 'riser,prop,laugh,razz,fall', 'the humiliation scores riser → prop → laugh → razz → fall with no sting');
  assert.ok(!/horn|fanfare|sting/i.test(audioStrike.audioBeats || ''), 'the mockery never borrows the terminal fanfare or the kill sting');
  const hornSpy = await driver.cdp.evaluate(() => ({ calls: window.__arenaHornSpy?.calls ?? -1, horns: window.__arenaHornSpy?.hornStacks ?? [] }));
  console.log('HUMILIATION HORN SPY', JSON.stringify({ calls: hornSpy.calls, horns: hornSpy.horns.length }));
  assert.ok(hornSpy.calls > 0, 'the WebAudio spy saw oscillator creation (the arena audio context is live)');
  assert.ok(hornSpy.horns.length >= 1, 'the show-start horn was captured by the spy (positive control for playArenaHorn)');
  const hornSites = [...new Set(hornSpy.horns)];
  console.log('HUMILIATION HORN SITES', JSON.stringify(hornSites));
  assert.equal(hornSites.length, 1, 'only the start horn may sound: the terminal fanfare is withheld for a Humiliate verdict — ' + JSON.stringify(hornSites));
  assert.ok((strike.moveText || '').length > 3, 'a prop-specific move title names the humiliation');
  assert.match(strike.duelText || '', / humbles /i, 'the duel caption names attacker and mocked opponent');
  assert.ok(propIds.length === 5, 'all five fallen arena opponents get one prop each, got ' + JSON.stringify(propIds));
  assert.equal(new Set(propIds).size, propIds.length, 'random props are dealt without replacement for this five-opponent card');
  for (const id of propIds) assert.ok(ALLOWED_PROPS.has(id), 'only the approved Humiliation props are rigged, got ' + id);
  assert.ok(strike.propsText && strike.propsText.length > 12, 'the prop names are shown on the strike overlay');
  assert.ok((strike.crowdText || '').includes('roars with laughter'), 'the mocking crowd line is shown on the strike overlay');
  assert.equal(strike.ritual, '0', 'the cinematic stage keeps the ritual cleared');
  assert.equal(strike.inworldMarkers, 'hidden', 'no in-world markers cover the mockery');
  assert.equal(strike.headerShown, false, 'no HUD returns under the title');
  assert.equal(strike.stage.height >= 700, true, 'no black-band shrink during Humiliation');
  assert.equal(strike.rootScroll.height, strike.rootScroll.client, 'no scroll in the middle of Humiliation');
  phase = 'humiliation strike camera settle';
  // The mockery keeps the already fallen bodies in defeat: no upright hit clip
  // is layered over them. The sampler's settled sample needs the strike camera
  // AND every fallen actor held in defeat on the same frame.
  await waitCinematic(driver, 'settled', 9000, 'verdict camera never settled on the strike shot');
  const settleRec = await readCinematic(driver);
  assert.ok(settleRec.settled && settleRec.settled.snap, 'the in-page sampler recorded the settled strike-camera sample');
  const settledSnap = settleRec.settled.snap;
  const settledCam = JSON.parse(settledSnap.camera || 'null');
  const settledFallen = (settledSnap.fallen || '').split(',').filter(Boolean);
  console.log('VERDICT CAMERA STRIKE', JSON.stringify(settledCam));
  console.log('FALLEN POSE SETTLED', JSON.stringify({windup:wind.fallen,strike:strike.fallen,settled:settledSnap.fallen}));
  assert.ok(settledFallen.length >= 1 && settledFallen.every((s) => s === 'defeat'), 'after the strike every mocked opponent is still held in defeat, got ' + settledSnap.fallen);
  assert.ok(settledCam && settledCam.stage === 'strike', 'the push-in reports the settled strike camera');
  assert.ok(settledCam.radius <= 8.6, 'the strike lens stays on the sand (radius ≤ 8.6 m), got ' + settledCam.radius);
  assert.ok(settledCam.clearanceDeg >= 4, 'the strike frame still clears the horizon by ≥ 4°, got ' + settledCam.clearanceDeg);
  assert.ok(settledCam.fov <= windCam.fov, 'the strike tightens or holds the lens, never widens it');
  // "strike live" and "settled" are picked only after the restore, once the
  // screencast had time to deliver what it captured. "strike live" is the
  // earliest frame captured after the complete beat list was on the host and
  // before the restore (before the camera push-in whenever the screencast
  // delivered such a frame — the brief beat-list → push-in window can be
  // skipped under load, and the earliest strike frame still shows
  // HUMILIATION with the laugh and the pushed-in camera under way). "settled"
  // is the first frame captured while the strike camera and the defeat hold are
  // on the host. Compositor capture time, not Node wake-up time, decides.
  phase = 'humiliation restore';
  await waitCinematic(driver, 'restored', 10000, 'Humiliation never restored to the verdict');
  const restRec = await readCinematic(driver);
  const restoredTransition = restRec.transitions.filter((t) => t.stage === 'none').pop();
  assert.ok(restoredTransition, 'the sampler recorded the stage transition back to none');
  console.log('HUMILIATION STAGE TRANSITIONS', describeTransitions(restRec, humiliateAt));
  console.log('CAST FRAMES', JSON.stringify(castFrames.list.map((f) => Math.round(f.ts * 1000 - humiliateAt)).filter((t) => t >= 0)));
  await waitCastFrameBetween(castFrames, settleRec.beatsDone.wall, restoredTransition.wall, 3000, 'the screencast delivered no frame between the completed beat list and the restore');
  const strikePng = castFrameBetween(castFrames, settleRec.beatsDone.wall, restoredTransition.wall);
  assert.ok(strikePng, 'the screencast delivered no frame between the completed beat list and the restore');
  console.log('STRIKE FRAME', JSON.stringify({ ts: Math.round(strikePng.ts * 1000 - humiliateAt), beatsAt: settleRec.beatsDone.wall - humiliateAt, settledAt: settleRec.settled.wall - humiliateAt, beforePushIn: Math.round(strikePng.ts * 1000) < settleRec.settled.wall, bytes: strikePng.png.length }));
  await writeFile(shot('arena-humiliation-strike-live.png'), strikePng.png);
  await waitCastFrameBetween(castFrames, settleRec.settled.wall, restoredTransition.wall, 3000, 'the screencast delivered no frame while the strike camera was settled');
  const settledPng = castFrameBetween(castFrames, settleRec.settled.wall, restoredTransition.wall);
  assert.ok(settledPng, 'the screencast delivered no frame while the strike camera was settled');
  console.log('SETTLED FRAME', JSON.stringify({ ts: Math.round(settledPng.ts * 1000 - humiliateAt), settledAt: settleRec.settled.wall - humiliateAt, restoredAt: restoredTransition.wall - humiliateAt, bytes: settledPng.png.length }));
  await driver.cdp.send('Page.stopScreencast');
  await writeFile(shot('arena-humiliation-strike-settled-live.png'), settledPng.png);
  // Release the ~150 full-page PNG frames (up to ~240 MB) held for the first
  // cinematic before the four remaining bouts and their fresh-browser handoffs.
  castFrames.list.length = 0;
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
  // Wave 96 — the verdict receipt proves the thumb remembers.
  const rm = restored.memory.receipt;
  assert.ok(restored.chantBanner === null, 'the chant banner is spent once the thumb has fallen');
  assert.ok(rm && rm.shown, 'the verdict receipt is visible after the mockery');
  assert.equal(rm.verdict, 'humiliate', 'the receipt names the thumb that fell');
  assert.equal(rm.satiety, 16, 'the receipt repeats the first humiliate satiety');
  assert.equal(rm.streak, 0, 'a fresh campaign has no streak before this verdict');
  assert.equal(rm.chant, opened.chantBanner.chant, 'the receipt repeats the chant that preceded the thumb');
  assert.equal(rm.chantMatched, String(rm.chant === 'humiliate'), 'the receipt says whether the chant was obeyed');
  assert.equal(rm.chantFavour, rm.chantMatched === 'true' ? 6 : -4, 'the receipt repeats the chant favour (+6 obeyed / −4 ignored)');
  assert.equal(rm.favour, rm.satiety + rm.chantFavour, 'receipt favour = satiety + chant');
  const rb = Number(rm.before), ra = Number(rm.after);
  assert.ok(Number.isFinite(rb) && Number.isFinite(ra), 'the receipt records the crowd favour before and after');
  assert.equal(rm.appliedFavour, ra - rb, 'applied favour is exactly the delta the meter took');
  assert.ok(rm.favourText && rm.favourText.includes(rm.chantMatched === 'true' ? 'and the thumb obeyed.' : 'and the thumb refused them.'), 'the receipt line narrates whether the thumb obeyed the chant: ' + rm.favourText);
  assert.ok(rm.crowdText && rm.crowdText.includes('The tiers leave '), 'the receipt narrates the crowd mood in prose: ' + rm.crowdText);
  assert.ok(restored.memory.hum && restored.memory.hum.disabled === true, 'the thumbs are disabled after the verdict');
  assert.equal(restored.memory.hum.favour, null, 'the live price faces are gone once the verdict is given');
  console.log('VERDICT MEMORY RESTORED', JSON.stringify({ receipt: rm }));
  assert.ok(restored.grade && Number(restored.grade) > gradeBefore, 'Humiliation must raise the show score: ' + gradeBefore + ' → ' + restored.grade);
  assert.ok(restored.stage.width >= 1300 && restored.stage.height >= 700, 'the restored verdict keeps the large stage');
  assert.equal(restored.gate.returnDisabled, false, 'once the thumb is on the record the gold Return unlocks');
  assert.equal(restored.gate.concludeDisabled, false, 'once the thumb is on the record combat-conclude unlocks');
  assert.equal(restored.rootScroll.height, restored.rootScroll.client, 'no root scroll after Humiliation');
  assert.ok(Math.abs(Number(restored.ritual) - 0.08) < 0.001, 'the clean show ritual returns to 8% afterward');
  assert.equal(restored.headerShown, true, 'header chrome returns after Humiliation');
  assert.equal(restored.railShown, true, 'fighter rail returns after Humiliation');
  await writeFile(shot('arena-humiliation-restored-live.png'), await driver.cdp.captureScreenshot());
  // The wind-up screencast frame (captured before the lift) is the baseline image.
  await writeFile(shot('arena-humiliation-windup-live.png'), windShot);
  // Deferred PNG work (V99-02): the crop diff runs after the cinematic is over,
  // so it can no longer starve the show's clock.
  crop = cropDiff(windShot, risePng, rect, 24);
  console.log('SHAME WRITHE CROP', JSON.stringify({ rect, ...crop }));
  assert.ok(crop.ratio >= 0.02, 'the fixed victim crop changed at least 2 % of pixels (>24/255) between the wind-up baseline and the rise: ' + JSON.stringify(crop));
  // The sampler is only needed for bout 1; bouts 2–5 keep their own receipt path.
  await stopCinematicRecorder(driver);
  await driver.clearErrorsAndAssertClean('arena humiliation');

  // ── Wave 96 (W2-PSY-91A): the mob remembers across bouts ───────────────────
  // Round 1 was humiliate (satiety +16). Then: humiliate again (+10, streak 1),
  // a slay (+14 fresh, breaks the run), a humiliate reset by that slay (+16),
  // and a spare (satiety −10, or +8 when the tiers chant for mercy) — all through the real world → show → verdict path.
  const concludeAndDismiss = async (label, expectedHistory) => {
    phase = label + ' → conclude';
    const control = await driver.cdp.evaluate(() => {
      const r = document.querySelector('[data-testid="combat-arena-3d"]');
      const wide = (el) => Boolean(el && el.getBoundingClientRect().width > 10);
      const h = r?.querySelector('[data-testid="arena-theatre-return"]');
      const c = Array.from(r?.querySelectorAll('[data-testid="combat-conclude"]') || []).find(wide);
      const b = wide(h) ? h : c;
      if (!b) return null;
      b.click();
      return b.getAttribute('data-testid');
    });
    assert.ok(control, label + ': no return control after the verdict');
    await driver.waitFor(() => !document.querySelector('[data-testid="combat-arena-3d"]'), 20000, 120, label + ': arena stayed mounted after Return');
    console.log('CONCLUDE', JSON.stringify({ label, control, arenaUnmounted: true }));
    await driver.waitFor(() => Array.from(document.querySelectorAll('button')).some((b) => (b.textContent || '').trim() === 'Continue' && b.getBoundingClientRect().width > 0), 10000, 80, label + ': BattleSummary Continue did not appear');
    const clicked = await driver.cdp.evaluate(() => { const b = Array.from(document.querySelectorAll('button')).find((b) => (b.textContent || '').trim() === 'Continue' && b.getBoundingClientRect().width > 0); if (!b) return false; b.click(); return true; });
    assert.equal(clicked, true, label + ': could not dismiss BattleSummary');
    console.log('CONCLUDE', JSON.stringify({ label, summaryDismissed: true }));
    await driver.waitFor(() => !Array.from(document.querySelectorAll('button')).some((b) => (b.textContent || '').trim() === 'Continue' && b.getBoundingClientRect().width > 0), 5000, 60, label + ': BattleSummary stayed open');
    await sleep(600);
    // The verdict must reach the real autosave before the handoff to the next
    // browser. Read the raw string and count the rows in its history segment:
    // JSON.parsing a multi-megabyte save on every poll churns the renderer heap.
    await driver.waitFor((count) => {
      try {
        const raw = localStorage.getItem('lex_atlantis_imperium_slots_v2') || '';
        const at = raw.indexOf('"arenaVerdictHistory":[');
        if (at < 0) return false;
        const seg = raw.slice(at + 23);
        const end = seg.indexOf(']');
        if (end < 0) return false;
        return (seg.slice(0, end).match(/"choice":/g) || []).length === count;
      } catch { return false; }
    }, 10000, 100, label + ': the autosave does not carry ' + expectedHistory + ' verdict history row(s) after the verdict', [expectedHistory]);
    console.log('CONCLUDE', JSON.stringify({ label, autosaveHistory: expectedHistory }));
    return control;
  };
  // A second show mounted in the same headless Chrome loses the WebGL arena channel on
  // this box (madchen-arena-gameplay.mjs handles its feed bouts the same way): every
  // further bout runs in a fresh browser that loads the real autosave through
  // Save → Load Autosave, so the verdict memory it proves is the persisted one.
  let lastSlots = null;
  const handoffToFreshBrowser = async (label) => {
    let slots = null;
    try { slots = await driver.cdp.evaluate(() => localStorage.getItem('lex_atlantis_imperium_slots_v2')); } catch (e) { console.log('HANDOFF READ FAILED', String(e?.message || e).slice(0, 70)); }
    if (slots && slots.length > 1000) lastSlots = slots;
    assert.ok(lastSlots && lastSlots.length > 1000, label + ': no real campaign autosave exists to hand off');
    const history = JSON.parse(lastSlots)?.autosave?.payload?.campaign?.arenaVerdictHistory;
    console.log('HANDOFF', JSON.stringify({ label, slots: lastSlots.length, history: Array.isArray(history) ? history.map((h) => h.choice) : null }));
    await driver.relaunchBrowser();
    widenCdp(driver);
    await driver.resetAndBoot('?autostart=1');
    await sleep(500);
    await driver.waitFor(() => Boolean(document.querySelector('[data-testid="world3d-view"]')), 9000, 100, label + ': the fresh browser did not boot to the world');
    await driver.activateButtonByText(/^Save$/i);
    await driver.waitFor(() => Boolean(document.querySelector('[aria-labelledby="save-load-modal-title"]')), 5000, 80, label + ': Save modal did not open in the fresh browser');
    const res = await driver.cdp.evaluate((s) => {
      localStorage.setItem('lex_atlantis_imperium_slots_v2', s);
      const dlg = document.querySelector('[aria-labelledby="save-load-modal-title"]');
      const btn = Array.from(dlg?.querySelectorAll('button') || []).find((x) => /^Load Autosave$/i.test((x.textContent || '').trim()));
      if (!btn) return 'nobtn'; if (btn.disabled) return 'disabled'; btn.click(); return 'clicked';
    }, lastSlots);
    assert.equal(res, 'clicked', label + ': the fresh browser loads the handed-off autosave');
    await driver.waitFor(() => !document.querySelector('[aria-labelledby="save-load-modal-title"]'), 6000, 80, label + ': the Save dialog stayed open after Load Autosave');
    await sleep(900);
    await driver.waitFor(() => Boolean(document.querySelector('[data-testid="world3d-view"]')), 9000, 100, label + ': the loaded save did not land on the 3D world');
  };
  const startNextBout = async (label) => {
    phase = label + ' → fresh browser handoff';
    await handoffToFreshBrowser(label);
    phase = label + ' → re-enter the Amphitheatrum';
    await openWorldTravel(driver);
    console.log(label, 'world travel open');
    await driver.clickButton(/Gladiator Arena Fight/i);
    await sleep(700);
    console.log(label, 'destination chosen');
    await driver.clickSelector('[data-testid="world3d-launch-ap-combat"]');
    console.log(label, 'launch clicked');
    await driver.waitForCombatArenaReady();
    console.log(label, 'arena ready');
    await driver.waitFor(() => document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-elapsed') !== null, 5000, 100, label + ': show clock missing');
    await driver.waitFor(() => Number(document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-elapsed') || 0) > 500, 12000, 100, label + ': show clock did not pass the intro');
    if (await driver.cdp.evaluate(() => document.querySelector('[data-testid="spectacle-speed"]')?.getAttribute('data-speed')) === '1') await driver.clickSelector('[data-testid="spectacle-speed"]');
    await driver.waitFor(() => Boolean(document.querySelector('[data-testid="spectacle-verdict"]')), 90000, 250, label + ': show never produced a verdict');
    // W2-ONB-99-01 — the drawer auto-opens on this show too; never click the toggle here.
    await driver.waitFor(() => document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-overlay') === 'verdict', 4000, 60, label + ': verdict overlay did not auto-open');
    await sleep(200);
    const preSnap = await snap();
    assert.equal(preSnap.overlay, 'verdict', label + ': the victory sheet auto-opened');
    assert.equal(preSnap.gate.returnDisabled, true, label + ': the Return is gated before a thumb');
    assert.equal(preSnap.gate.concludeDisabled, true, label + ': combat-conclude is gated before a thumb');
    assert.equal(preSnap.forecast, null, label + ': the forecast is hidden on the victory sheet');
    return preSnap;
  };
  const clickThumbAndAwaitReceipt = async (thumb, expected, label) => {
    phase = label + ' → ' + thumb;
    await driver.clickSelector('[data-testid="spectacle-verdict-' + thumb + '"]');
    if (thumb === 'slay') {
      // A slay launches the fatality cine: the verdict sheet leaves the sand
      // (overlay none) and comes back with the receipt once the kill resolves.
      await driver.waitFor(() => {
        const r = document.querySelector('[data-testid="combat-arena-3d"]');
        const fat = r?.getAttribute('data-arena-fatality');
        return (Boolean(fat) && fat !== 'none') || r?.getAttribute('data-arena-overlay') === 'none';
      }, 8000, 40, label + ': the fatality cine did not start after the slay');
    }
    // The predicate is stringified and evaluated in the page: pass the values as args.
    await driver.waitFor((choice, satiety) => {
      const root = document.querySelector('[data-testid="combat-arena-3d"]');
      const r = document.querySelector('[data-testid="spectacle-verdict-receipt"]');
      if (!r || root?.getAttribute('data-arena-overlay') !== 'verdict') return false;
      if (r.getAttribute('data-verdict') !== choice || Number(r.getAttribute('data-satiety')) !== satiety) return false;
      const b = r.getBoundingClientRect();
      const s = getComputedStyle(r);
      return b.width > 2 && b.height > 2 && s.display !== 'none' && s.visibility !== 'hidden' && Number(s.opacity || 1) > 0.02;
    }, 25000, 100, label + ': the receipt for ' + thumb + ' at satiety ' + expected.satiety + ' never appeared', [thumb, expected.satiety]);
    await sleep(350);
    const postSnap = await snap();
    assert.equal(postSnap.gate.returnDisabled, false, label + ': the Return unlocks once the thumb is recorded');
    assert.equal(postSnap.gate.concludeDisabled, false, label + ': combat-conclude unlocks once the thumb is recorded');
    return postSnap;
  };
  const assertReceiptGoneFaces = (snapObj, label) => {
    for (const key of ['hum', 'slay', 'spare']) {
      const face = snapObj.memory[key];
      assert.equal(face.disabled, true, label + ': the ' + key + ' thumb should be disabled after the verdict');
      assert.equal(face.favour, null, label + ': the live ' + key + ' price face should be gone after the verdict');
    }
  };
  const memoryBouts = [];
  await concludeAndDismiss('bout 1 humiliate', 1);
  {
    const expected = (pre) => ({ choice: 'humiliate', satiety: 10, streak: 1, chant: pre.chantBanner.chant });
    const pre = await startNextBout('bout 2');
    console.log('BOUT 2 OPEN', JSON.stringify({ chant: pre.chantBanner, satiety: { hum: pre.memory.hum.satiety, slay: pre.memory.slay.satiety, spare: pre.memory.spare.satiety }, favour: { hum: pre.memory.hum.favour, slay: pre.memory.slay.favour, spare: pre.memory.spare.favour } }));
    assert.equal(pre.combatPhase, 'victory', 'bout 2: must reach a victory verdict');
    assertFavourFaces(pre, 'bout 2 open');
    assert.equal(Number(pre.memory.hum.satiety), 10, 'the second consecutive humiliate pays satiety +10');
    assert.equal(Number(pre.memory.hum.favour), 10 + Number(pre.memory.hum.chantFavour), 'bout 2 price = 10 + chant');
    assert.equal(Number(pre.memory.slay.satiety), 14, 'a slay after a humiliate is a fresh slay: +14');
    // W2-PSY-97A — an obeyed mercy chant pays spare satiety +8 (+14 with the +6 chant); otherwise spare stays −10.
    const spareSatiety = pre.chantBanner.chant === 'spare' ? 8 : -10;
    assert.equal(Number(pre.memory.spare.satiety), spareSatiety, pre.chantBanner.chant === 'spare'
      ? 'an obeyed mercy chant pays spare satiety +8'
      : 'spare still pays satiety −10 when the tiers chant for another thumb');
    if (pre.chantBanner.chant === 'spare') {
      assert.equal(Number(pre.memory.spare.favour), 14, 'obeyed mercy chant: +8 satiety + 6 chant favour = +14');
    }
    const exp = expected(pre);
    const post = await clickThumbAndAwaitReceipt('humiliate', exp, 'bout 2');
    const receipt = assertReceiptVerdict(post.memory.receipt, exp, 'bout 2');
    assert.ok(receipt.favourText.includes('tasted this before'), 'bout 2 receipt narrates the repeated thumb sating the mob: ' + receipt.favourText);
    assert.equal(post.overlay, 'verdict', 'bout 2: verdict overlay is back after the mockery');
    assert.equal(post.chantBanner, null, 'bout 2: the chant banner is spent');
    assertReceiptGoneFaces(post, 'bout 2');
    memoryBouts.push({ bout: 2, choice: 'humiliate', satiety: receipt.satiety, streak: receipt.streak, chant: receipt.chant, chantMatched: receipt.chantMatched, chantFavour: receipt.chantFavour, favour: receipt.favour, appliedFavour: receipt.appliedFavour, before: receipt.before, after: receipt.after });
    console.log('BOUT 2 RECEIPT', JSON.stringify(receipt));
    await driver.clearErrorsAndAssertClean('arena verdict memory bout 2');
  }

  await concludeAndDismiss('bout 2 humiliate', 2);
  {
    const pre = await startNextBout('bout 3');
    console.log('BOUT 3 OPEN', JSON.stringify({ chant: pre.chantBanner, satiety: { hum: pre.memory.hum.satiety, slay: pre.memory.slay.satiety, spare: pre.memory.spare.satiety }, favour: { hum: pre.memory.hum.favour, slay: pre.memory.slay.favour, spare: pre.memory.spare.favour } }));
    assert.equal(pre.combatPhase, 'victory', 'bout 3: must reach a victory verdict');
    assertFavourFaces(pre, 'bout 3 open');
    assert.equal(Number(pre.memory.hum.satiety), 6, 'the third humiliate in a row is sated down to +6');
    assert.equal(Number(pre.memory.slay.satiety), 14, 'a slay after humiliates is a fresh slay: +14');
    const exp = { choice: 'slay', satiety: 14, streak: 0, chant: pre.chantBanner.chant };
    const post = await clickThumbAndAwaitReceipt('slay', exp, 'bout 3');
    const receipt = assertReceiptVerdict(post.memory.receipt, exp, 'bout 3');
    assert.equal(post.overlay, 'verdict', 'bout 3: verdict overlay is back after the slay');
    assert.equal(post.chantBanner, null, 'bout 3: the chant banner is spent');
    assertReceiptGoneFaces(post, 'bout 3');
    memoryBouts.push({ bout: 3, choice: 'slay', satiety: receipt.satiety, streak: receipt.streak, chant: receipt.chant, chantMatched: receipt.chantMatched, chantFavour: receipt.chantFavour, favour: receipt.favour, appliedFavour: receipt.appliedFavour, before: receipt.before, after: receipt.after });
    console.log('BOUT 3 RECEIPT', JSON.stringify(receipt));
    await driver.clearErrorsAndAssertClean('arena verdict memory bout 3');
  }

  await concludeAndDismiss('bout 3 slay', 3);
  {
    const pre = await startNextBout('bout 4');
    console.log('BOUT 4 OPEN', JSON.stringify({ chant: pre.chantBanner, satiety: { hum: pre.memory.hum.satiety, slay: pre.memory.slay.satiety, spare: pre.memory.spare.satiety }, favour: { hum: pre.memory.hum.favour, slay: pre.memory.slay.favour, spare: pre.memory.spare.favour } }));
    assert.equal(pre.combatPhase, 'victory', 'bout 4: must reach a victory verdict');
    assertFavourFaces(pre, 'bout 4 open');
    assert.equal(Number(pre.memory.hum.satiety), 16, 'a slay resets the next humiliate to +16');
    assert.equal(Number(pre.memory.slay.satiety), 10, 'the slay just given sates the next slay to +10');
    const exp = { choice: 'humiliate', satiety: 16, streak: 0, chant: pre.chantBanner.chant };
    const post = await clickThumbAndAwaitReceipt('humiliate', exp, 'bout 4');
    const receipt = assertReceiptVerdict(post.memory.receipt, exp, 'bout 4');
    assert.equal(post.chantBanner, null, 'bout 4: the chant banner is spent');
    assertReceiptGoneFaces(post, 'bout 4');
    memoryBouts.push({ bout: 4, choice: 'humiliate', satiety: receipt.satiety, streak: receipt.streak, chant: receipt.chant, chantMatched: receipt.chantMatched, chantFavour: receipt.chantFavour, favour: receipt.favour, appliedFavour: receipt.appliedFavour, before: receipt.before, after: receipt.after });
    console.log('BOUT 4 RECEIPT', JSON.stringify(receipt));
    await driver.clearErrorsAndAssertClean('arena verdict memory bout 4');
  }

  await concludeAndDismiss('bout 4 humiliate', 3);
  {
    const pre = await startNextBout('bout 5');
    console.log('BOUT 5 OPEN', JSON.stringify({ chant: pre.chantBanner, satiety: { hum: pre.memory.hum.satiety, slay: pre.memory.slay.satiety, spare: pre.memory.spare.satiety }, favour: { hum: pre.memory.hum.favour, slay: pre.memory.slay.favour, spare: pre.memory.spare.favour } }));
    assert.equal(pre.combatPhase, 'victory', 'bout 5: must reach a victory verdict');
    assertFavourFaces(pre, 'bout 5 open');
    assert.equal(Number(pre.memory.hum.satiety), 10, 'after the reset humiliate the next humiliate reads +10 again');
    const spareObeyed = pre.chantBanner.chant === 'spare';
    assert.equal(Number(pre.memory.spare.satiety), spareObeyed ? 8 : -10, spareObeyed
      ? 'an obeyed mercy chant pays spare satiety +8'
      : 'spare still pays satiety −10 when the tiers chant for another thumb');
    const exp = { choice: 'spare', satiety: spareObeyed ? 8 : -10, streak: 0, chant: pre.chantBanner.chant };
    const post = await clickThumbAndAwaitReceipt('spare', exp, 'bout 5');
    const receipt = assertReceiptVerdict(post.memory.receipt, exp, 'bout 5');
    assert.equal(post.overlay, 'verdict', 'bout 5: verdict overlay is back after the spare');
    assert.equal(post.chantBanner, null, 'bout 5: the chant banner is spent');
    assertReceiptGoneFaces(post, 'bout 5');
    memoryBouts.push({ bout: 5, choice: 'spare', satiety: receipt.satiety, streak: receipt.streak, chant: receipt.chant, chantMatched: receipt.chantMatched, chantFavour: receipt.chantFavour, favour: receipt.favour, appliedFavour: receipt.appliedFavour, before: receipt.before, after: receipt.after });
    console.log('BOUT 5 RECEIPT', JSON.stringify(receipt));
    await driver.clearErrorsAndAssertClean('arena verdict memory bout 5');
  }
  console.log('VERDICT MEMORY BOUTS', JSON.stringify(memoryBouts));
  console.log(JSON.stringify({ ok:true, screenshots:['arena-humiliation-windup-live.png','arena-shame-writhe-live.png','arena-humiliation-strike-live.png','arena-humiliation-strike-settled-live.png','arena-humiliation-restored-live.png'], verdictClip:{name:rise.clip,state:rise.clipState,baselineY:wind.headBaseline,windHeadY:wind.headY,riseY:rise.headY,crop,transitions:describeTransitions(restRec, humiliateAt)}, camera:{windup:windCam,strike:settledCam}, fallen:{windup:wind.fallen,settled:settledSnap.fallen}, props:propIds, grade:{before:gradeBefore,after:Number(restored.grade)}, title:strike.wordText, stage:strike.stage, crowd:{reaction:strike.reaction, wave:strike.crowdWave}, memory:{chant:opened.chantBanner.chant, opened:opened.memory.hum, receipt:restored.memory.receipt, bouts:memoryBouts} }));
} catch (error) { console.error('FAILED AT PHASE:', phase); throw error; } finally { await driver.close(); }
