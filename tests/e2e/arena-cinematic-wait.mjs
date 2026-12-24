/**
 * Wave 100 (W2-E2E-STABILITY-99) — shared continuous sampler for the arena's
 * verdict cinematics (Slay → fatality, Humiliate → mockery).
 *
 * Why this exists: the verdict cinematic is driven by the page's own rAF clock,
 * not by the harness. A Node round-trip (a 1.4 MB PNG decode, a screenshot, a
 * busy host) can easily outlast the ~0.7 s wind-up, the ~0.6 s beat list or the
 * ~1.1 s settled-camera window. Polling the DOM from Node after each piece of
 * Node-side work therefore judges the host's speed, not the product.
 *
 * This module installs ONE in-page rAF sampler before the thumb is clicked. It
 * reads the product's own data-arena-* diagnostics every frame and records, with
 * the wall time of the exact frame it observed:
 *   - every data-arena-<kind> stage transition (wind-up → strike → none),
 *   - the wind-up snapshot (same DOM probe the scripts use for their asserts),
 *   - the rise (head lifted ≥ 0.25 m above the *recorded* head baseline),
 *   - contact, the low point of the fall, the strike snapshot (word painted,
 *     reaction and crowd wave live) and the settled snapshot (camera on strike,
 *     every fallen actor held in defeat),
 *   - the frame where the full audio beat list is on the host.
 * Node then waits on those recorded flags and asserts on the recorded samples,
 * so "the product did this while Node was busy with a PNG" is provable.
 *
 * The recorder never invents a stage: a strike that never lands leaves
 * flags.strikeStage === false and the wait still fails.
 */

/**
 * @param {object} driver AppDriver (uses driver.cdp.evaluate / driver.waitFor)
 * @param {Function} snapPage the page-side snapshot probe (an arrow function
 *   literal that only reads document/window); it is installed in-page as
 *   window.__arenaSnap so the sampler can take a full sample on its own rAF.
 * @param {object} spec
 * @param {string} spec.stageAttr  'data-arena-fatality' | 'data-arena-humiliation'
 * @param {string} spec.clip       'last_breath' | 'shame_writhe'
 * @param {string} spec.wordTestId 'arena-fatality-word' | 'arena-humiliation-word'
 * @param {string} spec.reaction   'cheer' | 'laugh'
 * @param {string} spec.waveKind   data-arena-crowd-wave kind, same as reaction
 * @param {string} spec.beats      the full expected data-arena-audio-beats list
 */
export async function installCinematicRecorder(driver, snapPage, spec) {
  const snapSrc = snapPage.toString();
  if (!/^\s*(async\s*)?\([^)]*\)\s*=>|^\s*function\s*\(/.test(snapSrc)) {
    throw new Error('installCinematicRecorder needs a page-side arrow function');
  }
  await driver.cdp.evaluate('(window.__arenaSnap = ' + snapSrc + ', true)');
  await driver.cdp.evaluate((spec) => {
    const rec = {
      installedAt: Date.now(), samples: 0, stage: null, leftNone: false, transitions: [],
      flags: { wind: false, rise: false, contact: false, strikeStage: false, strike: false, settled: false, beats: false, fall: false, restored: false },
      wind: null, rise: null, contact: null, peak: 0, lowY: null, strike: null, settled: null, beatsDone: null,
      maxWordOpacity: 0, trace: [],
    };
    window.__arenaCine = rec;
    let lastStage;
    const tick = () => {
      if (window.__arenaCine !== rec) return;
      const root = document.querySelector('[data-testid="combat-arena-3d"]');
      const host = root?.querySelector('canvas')?.parentElement;
      const attr = (el, k) => el?.getAttribute(k) ?? null;
      const stage = attr(root, spec.stageAttr);
      const clip = attr(host, 'data-arena-verdict-clip');
      const state = attr(host, 'data-arena-verdict-clip-state');
      const y = Number(attr(host, 'data-arena-verdict-head-y') ?? 'NaN');
      const baseline = Number(attr(host, 'data-arena-verdict-head-baseline') ?? 'NaN');
      const reaction = attr(root, 'data-arena-verdict-reaction');
      const wave = (attr(host, 'data-arena-crowd-wave') || '').split(':');
      const word = root?.querySelector('[data-testid="' + spec.wordTestId + '"]');
      const opacity = word ? Number(getComputedStyle(word).opacity) : 0;
      const cameraRaw = root?.querySelector('[data-arena-verdict-camera]')?.getAttribute('data-arena-verdict-camera') ?? null;
      let camStage = null;
      try { camStage = cameraRaw ? JSON.parse(cameraRaw).stage : null; } catch { camStage = null; }
      const fallen = root?.querySelector('[data-arena-verdict-fallen]')?.getAttribute('data-arena-verdict-fallen') ?? null;
      const beats = attr(host, 'data-arena-audio-beats');
      const now = Date.now();
      rec.samples += 1;
      if (stage !== lastStage) {
        rec.transitions.push({ stage, wall: now });
        if (rec.transitions.length > 60) rec.transitions.shift();
        lastStage = stage;
      }
      rec.stage = stage;
      if (stage && stage !== 'none') rec.leftNone = true;
      // The wind-up sample is taken on the first frame the wind-up is fully
      // painted: the root reports wind-up and the clean-fight ritual dim effect
      // (data-arena-ritual-level '0') has flushed. The first rAF after the click
      // can still see the previous 8% ritual level, one effect-flush early.
      const ritual = root?.getAttribute('data-arena-ritual-level') || attr(host, 'data-arena-ritual-level');
      if (stage === 'wind-up' && !rec.wind && ritual === '0' && window.__arenaSnap) rec.wind = { wall: now, snap: window.__arenaSnap() };
      if (clip === spec.clip && state === 'playing' && Number.isFinite(y) && Number.isFinite(baseline)) {
        rec.peak = Math.max(rec.peak, y - baseline);
        if (!rec.rise && y - baseline >= 0.25) {
          rec.rise = { wall: now, clip, state, y, baseline, stage, fatality: stage, rect: attr(host, 'data-arena-verdict-victim-rect') };
        }
      }
      if (rec.rise && !rec.contact && stage === 'strike') rec.contact = { wall: now, y: Number.isFinite(y) ? y : null };
      if (rec.contact && Number.isFinite(y) && (rec.lowY === null || y < rec.lowY)) rec.lowY = y;
      if (stage === 'strike') {
        if (word) rec.maxWordOpacity = Math.max(rec.maxWordOpacity, opacity);
        if (!rec.strike && window.__arenaSnap && reaction === spec.reaction && wave[0] === spec.waveKind
          && Number(wave[2]) > 0 && Number(wave[3]) > 0 && word && opacity >= 0.8) {
          rec.strike = { wall: now, snap: window.__arenaSnap() };
        }
        if (!rec.settled && window.__arenaSnap && camStage === 'strike' && fallen) {
          const parts = fallen.split(',').filter(Boolean);
          if (parts.length > 0 && parts.every((s) => s === 'defeat')) rec.settled = { wall: now, snap: window.__arenaSnap() };
        }
      }
      if (!rec.beatsDone && beats === spec.beats) rec.beatsDone = { wall: now, beats };
      rec.trace.push({ t: now, y: Number.isFinite(y) ? Math.round(y * 1000) / 1000 : null, c: clip || null, s: state || null, f: stage || null, o: word ? Math.round(opacity * 100) / 100 : null });
      if (rec.trace.length > 2400) rec.trace.shift();
      rec.flags = {
        wind: Boolean(rec.wind),
        rise: Boolean(rec.rise),
        contact: Boolean(rec.contact),
        strikeStage: rec.transitions.some((t) => t.stage === 'strike'),
        strike: Boolean(rec.strike),
        settled: Boolean(rec.settled),
        beats: Boolean(rec.beatsDone),
        fall: rec.lowY !== null && Boolean(rec.rise) && rec.lowY < rec.rise.baseline,
        restored: rec.leftNone && stage === 'none',
      };
      requestAnimationFrame(tick);
    };
    lastStage = document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute(spec.stageAttr) ?? null;
    requestAnimationFrame(tick);
  }, spec);
}

/** Snapshot of the recorder state (everything except the raw per-frame trace). */
export async function readCinematic(driver) {
  return await driver.cdp.evaluate(() => {
    const c = window.__arenaCine;
    if (!c) return null;
    const out = {};
    for (const k of Object.keys(c)) if (k !== 'trace') out[k] = c[k];
    return JSON.parse(JSON.stringify(out));
  });
}

/** Stop sampling (after the first cinematic, so later bouts pay no sampler cost). */
export async function stopCinematicRecorder(driver) {
  await driver.cdp.evaluate(() => { window.__arenaCine = null; window.__arenaSnap = null; return true; });
}

/** The raw per-frame trace, for failure diagnostics only. */
export async function readCinematicTrace(driver) {
  return await driver.cdp.evaluate(() => JSON.parse(JSON.stringify(window.__arenaCine?.trace ?? [])));
}

/** Wait until the sampler has recorded `flag` true (label it with `message`). */
export async function waitCinematic(driver, flag, timeoutMs, message, pollMs = 16) {
  await driver.waitFor((k) => Boolean(window.__arenaCine && window.__arenaCine.flags && window.__arenaCine.flags[k]), timeoutMs, pollMs, message, [flag]);
}

/**
 * First screencast frame whose compositor capture time is inside [fromMs, toMs).
 * `includeEnd` makes the upper bound inclusive (the rise window does the same).
 */
export function castFrameBetween(castFrames, fromMs, toMs, includeEnd = false) {
  return castFrames.list.find((f) => f.ts !== null && f.ts * 1000 >= fromMs && (includeEnd ? f.ts * 1000 <= toMs : f.ts * 1000 < toMs)) || null;
}

/** Poll for such a frame until timeoutMs; frames may still be in delivery. */
export async function waitCastFrameBetween(castFrames, fromMs, toMs, timeoutMs, message, includeEnd = false, pollMs = 20, sleep = (ms) => new Promise((r) => setTimeout(r, ms))) {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    const hit = castFrameBetween(castFrames, fromMs, toMs, includeEnd);
    if (hit) return hit;
    if (Date.now() >= deadline) throw new Error(message + ' (after ' + timeoutMs + 'ms)');
    await sleep(pollMs);
  }
}

/**
 * Loaded-host still for the mid-cinematic rise. The compositor screencast runs
 * at a few frames per second when the host is busy, so a 300-450 ms rise window
 * can fall entirely between two captured frames while the in-page rAF sampler
 * still recorded the rise tick. The rise *state* is asserted from that in-page
 * sample, never from this still. This picks a frame that shows the rise: one
 * captured inside [fromMs, toMs] when one arrives, otherwise the nearest
 * captured frame within `toleranceMs` on either side. `inWindow` and `offsetMs`
 * are returned so a fallback frame is never logged as if it was captured
 * inside the window. A deferred rise (the sampler never sets the rise flag)
 * never reaches this helper.
 */
export async function waitRiseFrame(castFrames, fromMs, toMs, { toleranceMs = 450, timeoutMs = 3000, pollMs = 20, sleep = (ms) => new Promise((r) => setTimeout(r, ms)) } = {}) {
  const deadline = Date.now() + timeoutMs;
  const inWin = (f) => f.ts !== null && f.ts * 1000 >= fromMs && f.ts * 1000 <= toMs;
  const distance = (f) => (f.ts * 1000 < fromMs ? fromMs - f.ts * 1000 : f.ts * 1000 - toMs);
  for (;;) {
    const hit = castFrames.list.find(inWin);
    if (hit) return { frame: hit, inWindow: true, offsetMs: 0, toleranceMs };
    const near = castFrames.list.filter((f) => f.ts !== null && f.ts * 1000 >= fromMs - toleranceMs && f.ts * 1000 <= toMs + toleranceMs);
    if (Date.now() >= deadline) {
      if (!near.length) return { frame: null, inWindow: false, offsetMs: null, toleranceMs };
      const best = near.reduce((a, b) => (distance(b) < distance(a) ? b : a));
      return { frame: best, inWindow: false, offsetMs: distance(best), toleranceMs };
    }
    await sleep(pollMs);
  }
}

/** Human-readable stage transition list for logs / error context. */
export function describeTransitions(rec, t0 = 0) {
  return (rec?.transitions || []).map((t) => (t.wall - t0) + ':' + t.stage).join(' ');
}
