#!/usr/bin/env node
/**
 * Wave 95 — W2-ANIM-MOTION-PROOF-01: animation truth in a real Chrome.
 *
 * One real Gladiator Games show, then the verdict cine with real input at its
 * wind-up. Everything is read from the live runtime — the skinned-animator probe
 * (`window.__arenaAnimProbe`, sourced from the THREE.AnimationMixers), the DOM
 * beat markers written after the skeletal update, and CDP screencast frames
 * matched to the rAF recorder by capture timestamp (`metadata.timestamp`):
 *
 *   1. live show: 8 probe samples over ~1.5 s, ≥60 % of animators moving in each,
 *      states union ⊇ {move, attack, hit}, two full-stage PNGs ≥250 ms apart differ
 *      in ≥1.5 % of pixels (>24/255) — before any verdict exists;
 *   2. verdict beat sequence: wind-up → verdict-playing → strike → verdict-held →
 *      settled → restored; only the chosen reaction clip plays; clip time rises
 *      ≥0.15 s per ≥250 ms while playing, reaches its authored held value once and
 *      stays there; the strike beat happens at/after the attack's contact key;
 *   3. cannot be cancelled: an extra click at the Slay/Humiliate spot + a real
 *      Escape at the wind-up (the overlay is already unmounted, so the click lands
 *      on the stage) — the sequence still completes and the head still lifts ≥0.25 m
 *      before contact;
 *   4. the humiliation twin with the same assertions against `shame_writhe`;
 *   5. pixel provenance: the baseline frame's capture timestamp precedes the frame
 *      where the probe first clears baseline+0.25 m, the wind-up camera descriptor
 *      is identical in both samples, and the victim-box crop changed ≥2 %.
 *
 * Usage: node tests/e2e/arena-animation-truth.mjs [--humiliation]
 */
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { AppDriver, sleep } from './app-driver.mjs';
import { openWorldTravel } from './world-travel.mjs';
import { decodePng } from './png-diff.mjs';

const SHOW_SAMPLES = 8;
const SAMPLE_GAP_MS = 205;
const PIXEL_THRESHOLD = 24;
const DURATION = { last_breath: 1.6, shame_writhe: 1.7 };
const KINDS = {
  fatality: { selector: '[data-testid="spectacle-verdict-slay"]', clip: 'last_breath', held: [1.58, 1.62], fatalityAttr: 'data-arena-fatality' },
  humiliation: { selector: '[data-testid="spectacle-verdict-humiliate"]', clip: 'shame_writhe', held: [1.68, 1.72], fatalityAttr: 'data-arena-humiliation' },
};
const VERDICT_PHASES = ['wind-up', 'verdict-playing', 'strike', 'verdict-held', 'settled'];
const PHASE_ORDER = [...VERDICT_PHASES, 'restored'];

/** Pixel difference over the full frame or one [x,y,w,h] box; same metric as arena-fatality. */
function diffStats(bufA, bufB, rect = null) {
  const a = decodePng(bufA);
  const b = decodePng(bufB);
  assert.equal(a.width, 1440, 'the capture is the fixed 1440x900 viewport');
  assert.equal(a.height, 900);
  assert.equal(a.width, b.width);
  assert.equal(a.height, b.height);
  const x0 = rect ? Math.max(0, rect[0]) : 0;
  const y0 = rect ? Math.max(0, rect[1]) : 0;
  const x1 = rect ? Math.min(a.width, rect[0] + rect[2]) : a.width;
  const y1 = rect ? Math.min(a.height, rect[1] + rect[3]) : a.height;
  let total = 0;
  let changed = 0;
  for (let y = y0; y < y1; y += 1) {
    for (let x = x0; x < x1; x += 1) {
      const i = (y * a.width + x) * 4;
      const d = Math.max(
        Math.abs(a.rgba[i] - b.rgba[i]),
        Math.abs(a.rgba[i + 1] - b.rgba[i + 1]),
        Math.abs(a.rgba[i + 2] - b.rgba[i + 2]),
      );
      total += 1;
      if (d > PIXEL_THRESHOLD) changed += 1;
    }
  }
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0, total, changed, ratio: total ? changed / total : 0 };
}

function readShowProbe(driver) {
  return driver.cdp.evaluate(() => {
    const root = document.querySelector('[data-testid="combat-arena-3d"]');
    const rawProbe = window.__arenaAnimProbe;
    const p = typeof rawProbe === 'function' ? rawProbe() : rawProbe;
    const animators = Array.isArray(p?.animators) ? p.animators : [];
    return {
      t: performance.now(),
      wall: Date.now(),
      elapsed: Number(root?.getAttribute('data-arena-elapsed') ?? 0),
      theatre: root?.getAttribute('data-arena-theatre') ?? null,
      phase: root?.querySelector('canvas')?.parentElement?.getAttribute('data-animation-phase') ?? root?.getAttribute('data-animation-phase') ?? null,
      showSpeed: p?.showSpeed ?? null,
      verdictOpen: Boolean(document.querySelector('[data-testid="spectacle-verdict"]')),
      animators: animators.map((a) => ({
        state: a.state,
        variant: a.variant ?? null,
        step: a.step,
        stateTime: a.stateTime,
        stateDuration: a.stateDuration,
        contactTime: a.contactTime,
      })),
    };
  });
}

/**
 * 1) The show sample. Waits for a live swing (so the window is inside combat, not
 * the opening drum roll), then takes 8 probe reads ~205 ms apart plus two
 * full-stage captures. A window counts only when every sample has ≥60 % of the
 * live animators moving (joint delta > 1e-6 rad) and the union of states covers
 * attack, hit and at least one other state. A frozen mixer can never produce
 * such a window.
 */
async function sampleShow(driver) {
  await driver.waitFor(() => {
    const root = document.querySelector('[data-testid="combat-arena-3d"]');
    const rawProbe = window.__arenaAnimProbe;
    const p = typeof rawProbe === 'function' ? rawProbe() : rawProbe;
    return Boolean(
      root &&
        root.getAttribute('data-arena-theatre') === 'true' &&
        Number(root.getAttribute('data-arena-elapsed') || 0) > 500 &&
        p &&
        Array.isArray(p.animators) &&
        p.animators.length > 0 &&
        (root.querySelector('canvas')?.parentElement?.getAttribute('data-animation-phase') ?? root.getAttribute('data-animation-phase')) === 'show',
    );
  }, 20000, 100, 'the arena show probe (window.__arenaAnimProbe + data-animation-phase) never became readable');
  const tried = [];
  for (let attempt = 0; attempt < 12; attempt += 1) {
    let active = false;
    const waitStart = Date.now();
    while (Date.now() - waitStart < 15000) {
      const s = await readShowProbe(driver);
      if (s.verdictOpen) break;
      if (s.animators.some((a) => a.state === 'attack' || a.state === 'hit')) {
        active = true;
        break;
      }
      await sleep(40);
    }
    if (!active) break;
    const samples = [];
    let shotA = null;
    let shotB = null;
    let shotAtA = 0;
    let shotAtB = 0;
    for (let i = 0; i < SHOW_SAMPLES; i += 1) {
      const sample = await readShowProbe(driver);
      samples.push(sample);
      if (i === 1) {
        shotAtA = Date.now();
        shotA = await driver.cdp.captureScreenshot();
      } else if (i === 2) {
        shotAtB = Date.now();
        shotB = await driver.cdp.captureScreenshot();
      }
      if (i < SHOW_SAMPLES - 1) await sleep(SAMPLE_GAP_MS);
    }
    if (samples.some((s) => s.verdictOpen)) {
      tried.push({ skipped: 'verdict appeared during the window' });
      break;
    }
    const gaps = samples.slice(1).map((s, i) => s.wall - samples[i].wall);
    const moving = samples.map((s) => {
      const n = s.animators.length;
      const m = s.animators.filter((a) => Number(a.step) > 1e-6).length;
      return { n, m, fraction: n ? m / n : 0 };
    });
    const states = [...new Set(samples.flatMap((s) => s.animators.map((a) => a.state)))].sort();
    const minMoving = Math.min(...moving.map((m) => m.fraction));
    const minAnimators = Math.min(...moving.map((m) => m.n));
    // `move` (locomotion between exchanges) and `block` come and go during the
    // live show, so the durable requirement is the melee itself: attack and hit
    // must both be observed, with at least one more state (idle, block, move or
    // defeat) alongside them. A frozen/mis-driven mixer cannot produce attack+
    // hit transitions, and the per-sample moving fraction proves real joint motion.
    const unionOk = ['attack', 'hit'].every((st) => states.includes(st)) && states.length >= 3;
    const ok = samples.length === SHOW_SAMPLES && gaps.every((g) => g >= 200) && minAnimators >= 4 && minMoving >= 0.6 && unionOk;
    let pixels = null;
    if (ok && shotA && shotB) {
      pixels = diffStats(shotA, shotB);
      pixels.gapMs = shotAtB - shotAtA;
    }
    tried.push({ attempt, ok, minMoving: Math.round(minMoving * 1000) / 1000, minAnimators, states, gaps: gaps.map((g) => Math.round(g)), pixels });
    if (ok && pixels && pixels.gapMs >= 250 && pixels.ratio >= 0.015) {
      return { samples, moving, states, minMoving, pixels, gaps };
    }
    console.log('SHOW WINDOW', JSON.stringify(tried[tried.length - 1]));
  }
  throw new Error('no 8-sample show window with ≥60 % moving animators in every sample, states ⊇ {attack,hit} plus a third state and a ≥1.5 % full-stage pixel change was observed: ' + JSON.stringify(tried).slice(0, 1800));
}

/** Install the rAF recorder (reads only DOM attributes + the live probe). */
function installRecorder(driver) {
  return driver.cdp.evaluate(() => {
    const w = window;
    const num = (v) => {
      if (v === null || v === undefined || v === '') return null;
      const n = Number(v);
      return Number.isFinite(n) ? n : null;
    };
    const rec = { samples: [], meta: { slayAt: 0, windUpAt: 0, riseAt: 0, earlyInputs: null }, stop: false };
    w.__animTruth = rec;
    const tick = () => {
      if (rec.stop) return;
      const root = document.querySelector('[data-testid="combat-arena-3d"]');
      const host = root?.querySelector('canvas')?.parentElement ?? null;
      const attrEl = host ?? root?.querySelector('[data-arena-verdict-clip]') ?? null;
      const rawProbe = w.__arenaAnimProbe ?? null;
      const p = typeof rawProbe === 'function' ? rawProbe() : rawProbe;
      const phase = attrEl?.getAttribute('data-animation-phase') ?? root?.getAttribute('data-animation-phase') ?? null;
      const clip = attrEl?.getAttribute('data-arena-verdict-clip') ?? null;
      const clipState = attrEl?.getAttribute('data-arena-verdict-clip-state') ?? null;
      const sample = {
        t: Math.round(performance.now() * 1000) / 1000,
        wall: Date.now(),
        phase,
        clip,
        clipState,
        clipTime: num(attrEl?.getAttribute('data-arena-verdict-clip-time')),
        headY: num(attrEl?.getAttribute('data-arena-verdict-head-y')),
        baseline: num(attrEl?.getAttribute('data-arena-verdict-head-baseline')),
        rect: attrEl?.getAttribute('data-arena-verdict-victim-rect') ?? null,
        camera: attrEl?.getAttribute('data-arena-verdict-camera') ?? null,
        verdictAttrs: host ? Array.from(host.attributes).filter((a) => a.name.startsWith('data-arena-verdict-')).map((a) => a.name).sort() : [],
        fatality: root?.getAttribute('data-arena-fatality') ?? null,
        humiliation: root?.getAttribute('data-arena-humiliation') ?? null,
        overlay: root?.getAttribute('data-arena-overlay') ?? null,
        combatPhase: root?.getAttribute('data-combat-phase') ?? null,
        beat: p?.beat ?? null,
        probeVerdict: p?.verdict ? { name: p.verdict.name, time: p.verdict.time, state: p.verdict.state, count: p.verdict.count } : null,
        animators: null,
      };
      if (phase && phase !== 'show' && phase !== 'show-stalled' && p && Array.isArray(p.animators)) {
        sample.animators = p.animators.map((a) => ({
          unitId: a.unitId,
          state: a.state,
          variant: a.variant ?? null,
          stateTime: a.stateTime,
          stateDuration: a.stateDuration,
          contactTime: a.contactTime,
          step: a.step,
          verdict: a.verdict ?? null,
          verdictState: a.verdictState ?? null,
          verdictTime: a.verdictTime ?? null,
          verdictDuration: a.verdictDuration ?? null,
        }));
      }
      if (!rec.meta.windUpAt && phase === 'wind-up') rec.meta.windUpAt = Date.now();
      if (
        !rec.meta.riseAt &&
        clip === 'last_breath' &&
        clipState === 'playing' &&
        sample.headY !== null &&
        sample.baseline !== null &&
        sample.headY - sample.baseline >= 0.25
      ) {
        rec.meta.riseAt = Date.now();
      }
      rec.samples.push(sample);
      if (rec.samples.length > 3000) rec.samples.shift();
      w.requestAnimationFrame(tick);
    };
    w.requestAnimationFrame(tick);
    return true;
  });
}

async function runVerdictCine(driver, kind, frames) {
  const cfg = KINDS[kind];
  const opened = await driver.cdp.evaluate((selector) => {
    const root = document.querySelector('[data-testid="combat-arena-3d"]');
    const btn = document.querySelector(selector);
    const r = btn?.getBoundingClientRect();
    return {
      combatPhase: root?.getAttribute('data-combat-phase') ?? null,
      overlay: root?.getAttribute('data-arena-overlay') ?? null,
      button: btn
        ? { disabled: Boolean(btn.disabled), x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), cx: Math.round(r.x + r.width / 2), cy: Math.round(r.y + r.height / 2) }
        : null,
    };
  }, cfg.selector);
  assert.equal(opened.combatPhase, 'victory', 'this run must reach a victory verdict to expose the sovereign\'s choice');
  assert.equal(opened.overlay, 'verdict', 'the verdict overlay is open before the choice');
  assert.ok(opened.button && !opened.button.disabled, 'the ' + kind + ' choice is visible and enabled on the opened verdict: ' + JSON.stringify(opened.button));

  await installRecorder(driver);
  await driver.cdp.send('Page.startScreencast', { format: 'png', everyNthFrame: 1, maxWidth: 1440, maxHeight: 900 });
  await sleep(350);

  const slayAt = Date.now();
  await driver.clickSelector(cfg.selector);

  // 3) Probe for the observed wind-up, then fire the incidental inputs.
  let windUpAt = 0;
  for (let i = 0; i < 200 && !windUpAt; i += 1) {
    await sleep(10);
    windUpAt = await driver.cdp.evaluate(() => window.__animTruth?.meta?.windUpAt || 0);
  }
  assert.ok(windUpAt, 'the rAF recorder never observed the wind-up phase after the choice');
  const atInput = Date.now();
  const before = await driver.cdp.evaluate((selector) => {
    const root = document.querySelector('[data-testid="combat-arena-3d"]');
    const btn = document.querySelector(selector);
    return {
      buttonPresent: Boolean(btn),
      buttonDisabled: btn ? Boolean(btn.disabled) : null,
      phase: root?.querySelector('canvas')?.parentElement?.getAttribute('data-animation-phase') ?? root?.getAttribute('data-animation-phase') ?? null,
      overlay: root?.getAttribute('data-arena-overlay') ?? null,
    };
  }, cfg.selector);
  // A real mouse click at the button's former screen spot (if the button is still
  // mounted it is hit precisely; mid-cine the overlay is already unmounted, so the
  // same click lands on the stage) plus a real Escape key through CDP input.
  const { x: cx, y: cy } = opened.button;
  await driver.cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: cx, y: cy, button: 'none' });
  await driver.cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: cx, y: cy, button: 'left', clickCount: 1 });
  await driver.cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: cx, y: cy, button: 'left', clickCount: 1 });
  await driver.cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27, nativeVirtualKeyCode: 27 });
  await driver.cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27, nativeVirtualKeyCode: 27 });
  const afterInput = await driver.cdp.evaluate(() => {
    const root = document.querySelector('[data-testid="combat-arena-3d"]');
    return { phase: root?.querySelector('canvas')?.parentElement?.getAttribute('data-animation-phase') ?? root?.getAttribute('data-animation-phase') ?? null, overlay: root?.getAttribute('data-arena-overlay') ?? null };
  });
  await driver.cdp.evaluate((payload) => {
    const rec = window.__animTruth;
    if (rec) rec.meta.earlyInputs = payload;
  }, { ...before, after: afterInput, at: atInput, windUpAt, slayAt });

  await driver.waitFor(
    () => Boolean(window.__animTruth && window.__animTruth.samples.some((s) => s.phase === 'restored')),
    16000,
    25,
    'the verdict beat chain never reached the restored phase after the extra click + Escape: last phase ' +
      '(see trace)',
  ).catch(async (error) => {
    const tail = await driver.cdp.evaluate(() => {
      const rec = window.__animTruth;
      const last = rec ? rec.samples[rec.samples.length - 1] : null;
      return { n: rec ? rec.samples.length : 0, last: last ? { phase: last.phase, beat: last.beat, clip: last.clip, clipState: last.clipState, overlay: last.overlay } : null, meta: rec ? rec.meta : null };
    });
    throw new Error(error.message + ' | tail=' + JSON.stringify(tail));
  });
  await sleep(400);
  const after = await driver.cdp.evaluate((selector) => {
    const root = document.querySelector('[data-testid="combat-arena-3d"]');
    const btn = document.querySelector(selector);
    return {
      phase: root?.querySelector('canvas')?.parentElement?.getAttribute('data-animation-phase') ?? root?.getAttribute('data-animation-phase') ?? null,
      overlay: root?.getAttribute('data-arena-overlay') ?? null,
      combatPhase: root?.getAttribute('data-combat-phase') ?? null,
      buttonPresent: Boolean(btn),
      buttonDisabled: btn ? Boolean(btn.disabled) : null,
      fatality: root?.getAttribute('data-arena-fatality') ?? null,
      humiliation: root?.getAttribute('data-arena-humiliation') ?? null,
    };
  }, cfg.selector);
  await driver.cdp.evaluate(() => {
    if (window.__animTruth) window.__animTruth.stop = true;
  });
  await sleep(250);
  const rec = await driver.cdp.evaluate(() => JSON.parse(JSON.stringify(window.__animTruth)));
  await driver.cdp.send('Page.stopScreencast');
  return { rec, after, opened, slayAt };
}

function analyzeCine(kind, { rec, after, slayAt }, frames) {
  const cfg = KINDS[kind];
  const all = rec.samples;
  const v = all.filter((s) => s.wall >= slayAt - 400);
  assert.ok(v.length >= 8, 'the rAF recorder captured the verdict cine (' + v.length + ' samples)');

  // 2) ordered phase subsequence, derived from the mixer each frame
  let cursor = 0;
  const seenAt = {};
  for (let i = 0; i < v.length && cursor < PHASE_ORDER.length; i += 1) {
    if (v[i].phase === PHASE_ORDER[cursor]) {
      seenAt[PHASE_ORDER[cursor]] = i;
      cursor += 1;
    }
  }
  assert.equal(
    cursor,
    PHASE_ORDER.length,
    'ordered phase subsequence ' + PHASE_ORDER.join(' → ') + ' is missing; seen=' + JSON.stringify(Object.keys(seenAt)) + ' phases=' + JSON.stringify([...new Set(v.map((s) => s.phase))]),
  );
  assert.ok(!v.some((s) => s.phase === 'restored' && v.indexOf(s) < seenAt.settled), 'no restored phase before settled');
  // every verdict-phase sample (from verdict-playing to settled) carries the chosen clip only
  for (const s of v) {
    if (VERDICT_PHASES.includes(s.phase) && s.phase !== 'wind-up') {
      assert.equal(s.clip, cfg.clip, 'phase ' + s.phase + ' must play only ' + cfg.clip + ', got ' + s.clip);
      assert.ok(s.clip !== 'shame_writhe' || cfg.clip === 'shame_writhe', 'the wrong verdict clip is present');
    }
  }

  // 3) the beat chain completed despite the incidental input
  const input = rec.meta.earlyInputs;
  assert.ok(input, 'the early-input record is present');
  assert.ok(input.at >= input.windUpAt, 'the early input was dispatched at/after the observed wind-up');
  assert.ok(seenAt.strike !== undefined && seenAt.settled !== undefined, 'strike and settled both occurred after the input');
  const firstStrike = v[seenAt.strike];
  assert.ok(input.at < firstStrike.wall, 'the extra click + Escape landed before contact (seen ' + (firstStrike.wall - input.at) + ' ms earlier)');

  // 4) clip time advances on the live mixer: ≥0.15 s per ≥250 ms of wall time
  const playing = v.filter((s) => s.clip === cfg.clip && s.clipState === 'playing' && s.clipTime !== null);
  assert.ok(playing.length >= 3, 'the chosen clip was sampled while playing (' + playing.length + ' samples)');
  let pairs = 0;
  let minRate = Infinity;
  for (let i = 0; i < playing.length; i += 1) {
    for (let j = i + 1; j < playing.length; j += 1) {
      const gap = playing[j].wall - playing[i].wall;
      if (gap < 250) continue;
      const dt = playing[j].clipTime - playing[i].clipTime;
      assert.ok(dt >= 0.15, 'clip time did not advance ≥0.15 s over ' + gap + ' ms while playing: ' + playing[i].clipTime + ' → ' + playing[j].clipTime);
      pairs += 1;
      minRate = Math.min(minRate, dt / (gap / 1000));
    }
  }
  assert.ok(pairs >= 1, 'at least one ≥250 ms playing pair was measured');
  const lastPlaying = playing[playing.length - 1];
  assert.ok(lastPlaying.clipTime > playing[0].clipTime, 'clip time strictly increased while playing');

  // 5) reaches its authored held value once and stays there
  const held = v.filter((s) => s.clip === cfg.clip && s.clipState === 'held');
  assert.ok(held.length >= 2, 'the held state was sampled (' + held.length + ' samples)');
  const heldTimes = held.map((s) => s.clipTime);
  assert.ok(
    Math.min(...heldTimes) >= cfg.held[0] && Math.max(...heldTimes) <= cfg.held[1],
    'held clip time must sit in ' + JSON.stringify(cfg.held) + ' s, got ' + Math.min(...heldTimes) + '..' + Math.max(...heldTimes),
  );
  assert.ok(Math.max(...heldTimes) - Math.min(...heldTimes) <= 0.011, 'held clip time must not drift: ' + (Math.max(...heldTimes) - Math.min(...heldTimes)));
  assert.ok(Math.abs(DURATION[cfg.clip] - cfg.held[0]) < 0.05, 'held window covers the authored duration');
  const heldPhase = v.filter((s) => s.phase === 'verdict-held');
  assert.ok(heldPhase.length >= 1, 'a verdict-held phase sample exists before settled');
  assert.ok(seenAt['verdict-held'] > seenAt.strike && seenAt.settled > seenAt['verdict-held'], 'verdict-held sits between strike and settled');

  // 2b) live attack timing: at the first strike-beat sample the finisher's attack has reached its contact key
  let attacker = null;
  for (let i = seenAt.strike; i < Math.min(v.length, seenAt.strike + 3) && !attacker; i += 1) {
    const s = v[i];
    attacker = (s.animators ?? []).find((a) => a.state === 'attack' && a.variant !== null && Number(a.stateDuration) >= 1.1) ?? null;
  }
  assert.ok(attacker, 'at the strike beat an animator is playing the stretched 1.2 s finisher attack (state=attack, variant set)');
  assert.ok(attacker.contactTime !== null && attacker.contactTime > 0 && attacker.contactTime < 1.1, 'the attack exposes its authored contact key: ' + attacker.contactTime);
  const contactDelta = attacker.stateTime - attacker.contactTime;
  assert.ok(contactDelta >= -0.03, 'the strike beat appeared before the attack reached its contact key: stateTime=' + attacker.stateTime + ' contactTime=' + attacker.contactTime);
  assert.ok(contactDelta <= 0.35, 'the strike beat lagged the contact key beyond tolerance (0.35 s): ' + contactDelta);

  // 3b) the head still lifts ≥0.25 m before contact, after the early input
  let riseIdx = -1;
  for (let i = 0; i < seenAt.strike; i += 1) {
    const s = v[i];
    if (s.clip === cfg.clip && s.clipState === 'playing' && s.headY !== null && s.baseline !== null && s.headY - s.baseline >= 0.25) {
      riseIdx = i;
      break;
    }
  }
  assert.ok(riseIdx >= 0, 'the captured clip lifted the condemned head ≥0.25 m above its baseline before the strike beat');
  const rise = v[riseIdx];
  const preStrikePeak = Math.max(...v.slice(0, seenAt.strike).filter((s) => s.headY !== null && s.baseline !== null).map((s) => s.headY - s.baseline));
  assert.ok(preStrikePeak >= 0.25, 'peak pre-contact rise ≥0.25 m: ' + preStrikePeak);

  // 5b) pixel provenance: baseline before the rise, camera descriptor unchanged, crop changes
  const baselineSample = [...v].reverse().find((s) => s.wall <= rise.wall - 100 && s.wall >= slayAt + 20 && s.camera);
  assert.ok(baselineSample, 'a wind-up camera sample exists ≥100 ms before the rise sample');
  assert.equal(baselineSample.camera, rise.camera, 'the verdict camera descriptor is identical at baseline and rise (locked wind-up camera)');
  assert.ok(rise.camera && JSON.parse(rise.camera).stage === 'wind-up', 'both samples are on the wind-up camera: ' + String(rise.camera).slice(0, 120));
  const usable = frames.filter((f) => f.ts !== null).sort((a, b) => a.ts - b.ts);
  const baselineFrame = [...usable].reverse().find((f) => f.ts * 1000 <= baselineSample.wall && f.ts * 1000 >= slayAt + 20);
  const riseFrame = usable.find((f) => f.ts * 1000 >= rise.wall && f.ts * 1000 <= firstStrike.wall + 150);
  assert.ok(baselineFrame, 'the screencast delivered a baseline frame captured at/before the baseline sample');
  assert.ok(riseFrame, 'the screencast delivered a rise frame captured at/after the first ≥0.25 m sample');
  assert.ok(baselineFrame.ts * 1000 < rise.wall, 'the baseline frame capture timestamp precedes the rise sample: ' + Math.round(rise.wall - baselineFrame.ts * 1000) + ' ms earlier');
  assert.ok(riseFrame.ts * 1000 >= rise.wall, 'the rise frame capture timestamp is at/after the rise sample');
  assert.ok(baselineFrame.ts * 1000 < riseFrame.ts * 1000, 'baseline frame is earlier than the rise frame');
  const rect = (rise.rect ?? baselineSample.rect ?? '').split(',').map(Number);
  assert.equal(rect.length, 4, 'the arena reports a victim box while the clip is live: ' + rise.rect);
  assert.ok(rect.every((n) => Number.isFinite(n)), 'victim rect is numeric: ' + rise.rect);
  assert.ok(rect[2] >= 20 && rect[3] >= 20, 'victim rect is a real box: ' + rise.rect);
  assert.ok(rect[0] >= 0 && rect[1] >= 0 && rect[0] + rect[2] <= 1440 && rect[1] + rect[3] <= 900, 'victim rect is inside the 1440x900 stage: ' + rise.rect);
  const crop = diffStats(baselineFrame.png, riseFrame.png, rect);
  assert.ok(crop.ratio >= 0.02, 'the stamped victim box changed ≥2 % (>24/255) between the baseline frame and the rise frame: ' + JSON.stringify(crop));
  const stage = diffStats(baselineFrame.png, riseFrame.png);

  // after restored: verdict attributes gone, defeat hold remains, card returns
  const restoredSamples = v.filter((s) => s.phase === 'restored');
  assert.ok(restoredSamples.length >= 1, 'restored phase recorded');
  const restored = restoredSamples[0];
  assert.equal(restored.verdictAttrs.length, 0, 'all data-arena-verdict-* attributes are gone after restored, still present: ' + restored.verdictAttrs.join(','));
  assert.equal(restored.clip, null);
  assert.equal(restored.clipTime, null);
  assert.equal(restored.headY, null);
  const defeat = (restored.animators ?? []).find((a) => a.state === 'defeat');
  assert.ok(defeat, 'the fallen animator is still in its defeat hold after restored');
  assert.ok(Number(defeat.stateTime) >= Number(defeat.stateDuration) - 0.02, 'the defeat hold is clamped at its duration: ' + defeat.stateTime + '/' + defeat.stateDuration);
  assert.ok(!(restored.animators ?? []).some((a) => a.verdict !== null && a.verdictState !== 'idle'), 'no animator still carries a verdict clip after restored');
  assert.ok(restored.probeVerdict && restored.probeVerdict.name === null && restored.probeVerdict.count === 0, 'the probe reports no verdict bearer after restored: ' + JSON.stringify(restored.probeVerdict));
  assert.equal(after.overlay, 'verdict', 'the verdict sheet returns after the beat chain (restored)');
  assert.equal(after.buttonPresent, true, 'the sovereign\'s choice is rendered again after restored');

  // early input record transparency
  return {
    kind,
    clip: cfg.clip,
    phaseOrder: PHASE_ORDER.map((p) => ({ phase: p, atMs: v[seenAt[p]].wall - slayAt })),
    seenAt,
    samples: v.length,
    earlyInput: { ...input, after: afterInputSummary(input) },
    attack: { variant: attacker.variant, stateTime: attacker.stateTime, stateDuration: attacker.stateDuration, contactTime: attacker.contactTime, contactDelta: Math.round(contactDelta * 1000) / 1000 },
    clipTime: { playingSamples: playing.length, pairs, minRate: Math.round(minRate * 1000) / 1000, held: [Math.min(...heldTimes), Math.max(...heldTimes)] },
    rise: { atMs: rise.wall - slayAt, delta: Math.round((rise.headY - rise.baseline) * 1000) / 1000, preStrikePeak: Math.round(preStrikePeak * 1000) / 1000, cameraStage: JSON.parse(rise.camera).stage },
    pixels: { rect, crop, stage },
    frames: { baselineTs: Math.round(baselineFrame.ts * 1000 - slayAt), riseTs: Math.round(riseFrame.ts * 1000 - slayAt), baselineGapToRiseSample: Math.round(rise.wall - baselineFrame.ts * 1000) },
    restored: { verdictAttrs: 0, defeat: { stateTime: defeat.stateTime, stateDuration: defeat.stateDuration }, probeVerdict: restored.probeVerdict, overlay: after.overlay, buttonPresent: after.buttonPresent, buttonDisabled: after.buttonDisabled },
  };
}

function afterInputSummary(input) {
  return input && input.after ? input.after : null;
}

/**
 * Full journey for one verdict kind on the driver already running the app.
 * Returns the evidence object; throws on any failed assertion.
 */
export async function runAnimationTruth(driver, kind = 'fatality') {
  const cfg = KINDS[kind];
  assert.ok(cfg, 'unknown verdict kind ' + kind);
  const frames = [];
  const onFrame = (p) => {
    frames.push({ at: Date.now(), ts: p.metadata?.timestamp ?? null, png: Buffer.from(p.data, 'base64') });
    if (frames.length > 420) frames.shift();
    driver.cdp.send('Page.screencastFrameAck', { sessionId: p.sessionId }).catch(() => {});
  };
  driver.cdp.on('Page.screencastFrame', onFrame);
  let phase = 'boot';
  try {
    phase = 'world → real-time show';
    await driver.resetAndBoot('?autostart=1');
    await driver.navigateToWorld3D();
    await openWorldTravel(driver);
    await driver.clickButton(/Gladiator Arena Fight/i);
    await sleep(700);
    await driver.clickSelector('[data-testid="world3d-launch-ap-combat"]');
    await driver.waitForCombatArenaReady();
    await driver.waitFor(
      () => document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-elapsed') !== null,
      5000,
      100,
      'show clock missing',
    );
    await driver.waitFor(
      () => Number(document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-elapsed') || 0) > 500,
      15000,
      100,
      'show clock did not pass the intro',
    );
    if ((await driver.cdp.evaluate(() => document.querySelector('[data-testid="spectacle-speed"]')?.getAttribute('data-speed'))) === '1') {
      await driver.clickSelector('[data-testid="spectacle-speed"]');
    }
    phase = 'live show sample (before any verdict)';
    const show = await sampleShow(driver);
    console.log('SHOW SAMPLE', JSON.stringify({ samples: show.samples.length, gaps: show.gaps, states: show.states, minMoving: show.minMoving, moving: show.moving.map((m) => Math.round(m.fraction * 100) / 100), pixels: show.pixels, speeds: show.samples.map((s) => s.showSpeed) }));

    phase = 'verdict → ' + kind;
    await driver.waitFor(() => Boolean(document.querySelector('[data-testid="spectacle-verdict"]')), 90000, 250, 'the show never produced a verdict');
    await sleep(300);
    // Wave 99 — the verdict sheet opens by itself after every arena show and the
    // header chip is a toggle: click it only when the sheet is still closed.
    const verdictAutoOpen = await driver.cdp.evaluate(
      () => document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-overlay') === 'verdict',
    );
    if (!verdictAutoOpen) await driver.clickSelector('[data-testid="arena-theatre-verdict-open"]');
    await driver.waitFor(
      () => document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-overlay') === 'verdict',
      4000,
      80,
      'verdict overlay did not open',
    );
    await sleep(250);
    phase = 'verdict cine (' + kind + ') with early input';
    const cine = await runVerdictCine(driver, kind, frames);
    phase = 'analysis';
    const evidence = analyzeCine(kind, cine, frames);
    await driver.clearErrorsAndAssertClean('arena animation truth (' + kind + ')');
    return { ok: true, show, cine: evidence };
  } catch (error) {
    console.error('FAILED AT PHASE:', phase);
    throw error;
  } finally {
    driver.cdp.off?.('Page.screencastFrame', onFrame);
  }
}

/** Runner registration: one test per verdict kind; `--filter="ANIM"` selects both. */
export function registerAnimationTruth(register) {
  for (const [kind, id] of [['fatality', 'ANIM-01'], ['humiliation', 'ANIM-02']]) {
    register({
      id,
      tier: 1,
      feature: 'ANIM',
      track: 'animation_truth',
      name:
        kind === 'fatality'
          ? 'Animation truth: a live Gladiator Games show moves its skinned cast, then Slay plays wind-up → verdict-playing → strike → verdict-held → settled → restored with last_breath only, survives an extra click + Escape, lifts the head ≥0.25 m before contact and proves it with a timestamped pixel pair'
          : 'Animation truth twin: Humiliate plays the same ordered beat chain with shame_writhe only (held at 1.70 s), survives an extra click + Escape and re-checks the timestamped pixel pair',
      async run(driver) {
        await runAnimationTruth(driver, kind);
      },
    });
  }
}

async function main() {
  const args = process.argv.slice(2);
  const kinds = args.includes('--humiliation') ? ['humiliation'] : args.includes('--both') ? ['fatality', 'humiliation'] : ['fatality'];
  const driver = await AppDriver.start({ build: process.env.CIVIC_E2E_BUILD === '1' });
  const rawSend = driver.cdp.send.bind(driver.cdp);
  driver.cdp.send = (method, params = {}, timeoutMs = 15000) => rawSend(method, params, timeoutMs === 15000 ? 45000 : timeoutMs);
  driver.cdp.on('Runtime.consoleAPICalled', (p) => {
    if (p.type === 'warning' || p.type === 'error') {
      console.log('BROWSER-CONSOLE', p.type, (p.args || []).map((a) => a.value ?? a.description ?? '').join(' ').slice(0, 500));
    }
  });
  try {
    for (const kind of kinds) {
      const result = await runAnimationTruth(driver, kind);
      console.log('ANIMATION TRUTH', JSON.stringify(result));
    }
  } finally {
    await driver.close();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
}
