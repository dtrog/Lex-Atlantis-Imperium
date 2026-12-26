#!/usr/bin/env node
/**
 * Wave 118 — Lane F: the in-citadel strike stage, proven in Chrome.
 *
 * One fresh Chrome per school. The Elite heir is seeded through the real Save
 * dialog (localStorage autosave -> Load Autosave). The deed is fired from the
 * shared SchoolStrikePanel inside Polity -> lineage: Mädchen 'humiliate' (coin
 * forced with Math.random for one synchronous click) and the Junge's
 * 'zersetzung' on a target the engine's own FNV-1a coin says will land.
 * The landed deed opens DeedCinematic3D first (Escape skips it), then the
 * '3D Imperium' theater mounts a FRESH viewport and consumes the pending
 * stage request. The script reads window.__lexWorldStageQa() every animation
 * frame from before the theater switch, so the whole travel -> impact -> hold
 * -> restore -> restored clock is captured without a fixed sleep.
 *
 * Asserted: the world-stage overlay carries school / method / target; the
 * camera travels > 1 m, frames the target on the hold beat and returns to the
 * pre-stage camera; two whole-canvas frames at least 250 ms apart differ by
 * >= 1.5% of pixels while the camera is moving; the active landmark never
 * changes and there is still exactly ONE canvas; no legacy full-screen
 * madchen-strike-cinematic is mounted; the autosave carries exactly one deed
 * (and the Junge's zersetzung rite is sealed with the REAL target); a Quick
 * Resume round-trip keeps it and the stage does not replay.
 *
 * Run: E2E_CHROME_NO_SANDBOX=1 node tests/e2e/world-stage-proof.mjs
 * Optional: CIVIC_E2E_BUILD=1 (vite build first), SWIFTSHADER=1 (software GL).
 */
import assert from 'node:assert/strict';
import { AppDriver, sleep } from './app-driver.mjs';
import { decodePng } from './png-diff.mjs';

const CANVAS = '[data-world-canvas] canvas';
const KEY = 'lex_atlantis_imperium_slots_v2';
const DIALOG = '[aria-labelledby="save-load-modal-title"]';
const PIXEL_THRESHOLD = 24;
const MIN_CHANGED = 0.015;
const PHASE_ORDER = ['travel', 'impact', 'hold', 'restore', 'restored'];
const EDGE_TOLERANCE_M = 0.15;
const EDGE_TOLERANCE_FOV = 0.2;
const MIN_MOVED_M = 1.0;
const BETWEEN_MIN_MOVED_M = 0.5;

const RUNS = [
  {
    school: 'madchen',
    label: 'Mädchen',
    eliteId: 'heir_e2e_stage_madchen',
    eliteName: 'Vespera Umbra',
    eliteGender: 'female',
    targetId: 'heir_e2e_stage_target_m',
    targetName: 'Titus Umbra',
    pick: { method: 'humiliate', targetId: 'heir_e2e_stage_target_m' },
  },
  {
    school: 'jungen',
    label: 'Jungen',
    eliteId: 'heir_e2e_stage_jungen',
    eliteName: 'Draco Umbra',
    eliteGender: 'male',
    targetId: 'heir_e2e_stage_target_j',
    targetName: 'Cassian Umbra',
    pick: null,
  },
];

const JUNGE_CHANCE = { zersetzung: 0.55, torture: 0.5 };

function hashUnit(seed) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967296;
}

function dist3(a, b) {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

function distXZ(a, b) {
  return Math.hypot(a[0] - b[0], a[2] - b[2]);
}

function round(v) {
  return typeof v === 'number' && Number.isFinite(v) ? Math.round(v * 1000) / 1000 : v;
}

function diffRatio(bufA, bufB) {
  const a = decodePng(bufA);
  const b = decodePng(bufB);
  assert.equal(a.width, b.width, 'canvas frame widths differ');
  assert.equal(a.height, b.height, 'canvas frame heights differ');
  let changed = 0;
  const total = a.width * a.height;
  for (let i = 0; i < total; i += 1) {
    const j = i * 4;
    const dr = Math.abs(a.rgba[j] - b.rgba[j]);
    const dg = Math.abs(a.rgba[j + 1] - b.rgba[j + 1]);
    const db = Math.abs(a.rgba[j + 2] - b.rgba[j + 2]);
    if (Math.max(dr, dg, db) > PIXEL_THRESHOLD) changed += 1;
  }
  return { width: a.width, height: a.height, changed, total, ratio: changed / total };
}

async function readAutosave(cdp) {
  return await cdp.evaluate((key) => {
    const archive = JSON.parse(localStorage.getItem(key) || 'null');
    const c = archive && archive.autosave && archive.autosave.payload && archive.autosave.payload.campaign;
    if (!c) return { missing: true };
    const heirs = (c.dynasty && c.dynasty.heirs) || [];
    return {
      missing: false,
      cycle: c.cycle,
      dinarii: c.dinarii,
      notoriety: c.notoriety,
      deeds: (c.deeds || []).map((d) => ({ id: d.id, kind: d.kind, label: d.label, note: d.note, cycle: d.cycle })),
      heirs: heirs.map((h) => ({
        id: h.id,
        name: h.name,
        madchen: h.madchen ? { enrolled: h.madchen.enrolled, graduated: h.madchen.graduated, firstBloodCycle: h.madchen.firstBloodCycle, bloodlust: h.madchen.bloodlust, heat: h.madchen.heat, operations: Array.isArray(h.madchen.operations) ? h.madchen.operations.length : 0 } : null,
        jungen: h.jungen ? {
          enrolled: h.jungen.enrolled,
          graduated: h.jungen.graduated,
          trainingCycles: h.jungen.trainingCycles,
          darkness: h.jungen.darkness,
          heat: h.jungen.heat,
          operations: (h.jungen.operations || []).map((o) => ({ id: o.id, kind: o.kind, success: o.success, targetId: o.targetId, targetName: o.targetName, cycle: o.cycle, detail: o.detail, method: o.method, darknessDelta: o.darknessDelta, heatDelta: o.heatDelta })),
          mindRites: h.jungen.mindRites || {},
          lastStrikeCycle: h.jungen.lastStrikeCycle || {},
        } : null,
      })),
    };
  }, KEY);
}

async function setSelect(cdp, driver, selector, value) {
  const res = await cdp.evaluate(({ s, v }) => {
    const el = document.querySelector(s);
    if (!el) return 'missing';
    const setter = Object.getOwnPropertyDescriptor(window.HTMLSelectElement.prototype, 'value').set;
    setter.call(el, v);
    el.dispatchEvent(new Event('change', { bubbles: true }));
    return 'set';
  }, { s: selector, v: value });
  assert.equal(res, 'set', 'strike target select missing: ' + selector);
  await driver.waitFor(({ s, v }) => {
    const el = document.querySelector(s);
    return Boolean(el && el.value === v);
  }, 3000, 50, 'strike target did not select ' + value, [{ s: selector, v: value }]);
}

async function dismissDeedCinematics(cdp, driver) {
  let skipped = 0;
  for (let i = 0; i < 6; i += 1) {
    if (!(await cdp.evaluate(() => Boolean(document.querySelector('[data-testid="deed-cinematic"]'))))) {
      await sleep(400);
      if (!(await cdp.evaluate(() => Boolean(document.querySelector('[data-testid="deed-cinematic"]'))))) break;
    }
    await driver.waitFor(() => document.querySelector('[data-testid="deed-cinematic"]')?.getAttribute('data-deed-skip') === 'true', 6000, 60, 'the deed cinematic never became skippable');
    await driver.cdp.keyTap('Escape');
    await driver.waitFor(() => !document.querySelector('[data-testid="deed-cinematic"]'), 5000, 60, 'Escape did not close the deed cinematic');
    skipped += 1;
    await sleep(250);
  }
  return skipped;
}

async function runSchool(run) {
  const driver = await AppDriver.start({
    build: process.env.CIVIC_E2E_BUILD === '1',
    swiftshader: process.env.SWIFTSHADER === '1',
  });
  const cdp = driver.cdp;
  let phase = 'boot';
  const say = (label, value) => console.log('[' + run.school + '] ' + label + (value === undefined ? '' : ' ' + (typeof value === 'string' ? value : JSON.stringify(value))));
  try {
    // ---------------------------------------------------------------------
    // 1) Fresh autostart boot; seed the Elite and a victim heir via the real
    //    Save dialog (the same door a player uses).
    // ---------------------------------------------------------------------
    await driver.resetAndBoot('?autostart=1');
    await driver.waitFor(() => Boolean(document.querySelector('[data-testid="world3d-view"]')), 20000, 60, 'world3d-view did not mount');
    await sleep(400);
    phase = 'seed';
    await driver.activateButtonByText(/^Save$/i);
    await driver.waitFor(() => Boolean(document.querySelector('[aria-labelledby="save-load-modal-title"]')), 6000, 60, 'Save dialog did not open');
    const seeded = await cdp.evaluate(({ key, dialog, spec }) => {
      const archive = JSON.parse(localStorage.getItem(key) || 'null');
      const c = archive && archive.autosave && archive.autosave.payload && archive.autosave.payload.campaign;
      if (!c) return 'no-campaign';
      const heirBase = { generation: 2, bornCycle: 0, parentSpouseName: 'Livia Corvus', inheritedTraitIds: [], potentialStats: {}, doctrineFocus: 'Martial', isDesignatedHeir: false, tutoringLevel: 4, affinity: 22, politicalStance: 'Iron Tyranny', autonomyMood: 'Devoted', willingToJoinMission: false };
      const stats = { might: 30, agility: 30, intellect: 22, charisma: 24, cunning: 22, resilience: 30 };
      const elite = { ...heirBase, id: spec.eliteId, name: spec.eliteName, gender: spec.eliteGender, ageCycles: 22, stats, combatLevel: 3 };
      if (spec.school === 'madchen') {
        elite.madchen = { enrolled: true, trainingCycles: 4, graduated: true, firstBloodCycle: 1, bloodlust: 100, heat: 0, notoriety: 0, operations: [] };
      } else {
        elite.jungen = { enrolled: true, trainingCycles: 4, graduated: true, darkness: 0, heat: 0, psychiatristSessions: 0, mindRites: {}, operations: [], gang: [], viceDoses: [] };
      }
      const target = { ...heirBase, id: spec.targetId, name: spec.targetName, gender: 'male', ageCycles: 20, stats, combatLevel: 1 };
      c.dynasty = { ...c.dynasty, spouseName: (c.dynasty && c.dynasty.spouseName) || 'Livia Corvus', heirs: [elite, target] };
      c.dinarii = Math.max(Number(c.dinarii) || 0, 5000);
      localStorage.setItem(key, JSON.stringify(archive));
      const dlg = document.querySelector(dialog);
      const btn = Array.from((dlg && dlg.querySelectorAll('button')) || []).find((x) => /^Load Autosave$/i.test((x.textContent || '').trim()));
      if (!btn) return 'nobtn';
      if (btn.disabled) return 'disabled';
      btn.click();
      return 'clicked';
    }, { key: KEY, dialog: DIALOG, spec: run });
    assert.equal(seeded, 'clicked', 'Load Autosave could not be clicked');
    await driver.waitFor(() => !document.querySelector('[aria-labelledby="save-load-modal-title"]'), 8000, 60, 'Save dialog did not close after Load Autosave');
    await sleep(800);

    // ---------------------------------------------------------------------
    // 2) Baseline: the untouched world viewport (landmark, canvas count, a
    //    whole-canvas frame before any strike).
    // ---------------------------------------------------------------------
    phase = 'baseline';
    const info = await driver.waitForCanvasReady(CANVAS, 240, 200);
    await sleep(250);
    const baseline = await cdp.evaluate(() => {
      const c = document.querySelector('[data-world-canvas]');
      const s = document.querySelector('[data-testid="world-stage"]');
      const qa = typeof window.__lexWorldLabelQa === 'function' ? window.__lexWorldLabelQa() : null;
      return {
        landmark: c ? c.getAttribute('data-world-active-landmark') : null,
        stagePresent: Boolean(s),
        canvases: document.querySelectorAll('canvas').length,
        camera: qa && qa.camera ? qa.camera : null,
      };
    });
    say('baseline', { canvas: { w: info.width, h: info.height, renderer: info.renderer }, landmark: baseline.landmark, canvases: baseline.canvases, stagePresent: baseline.stagePresent });
    const preShot = await driver.captureCanvasPng(CANVAS);
    const pre = await readAutosave(cdp);
    assert.equal(pre.missing, false, 'autosave missing after Load Autosave');
    const preElite = pre.heirs.find((h) => h.id === run.eliteId);
    assert.ok(preElite, 'seeded elite missing from the autosave: ' + JSON.stringify(pre.heirs.map((h) => h.id)));
    say('pre', { cycle: pre.cycle, dinarii: pre.dinarii, deeds: pre.deeds.length, elite: run.school === 'madchen' ? preElite.madchen : { graduated: preElite.jungen.graduated, trainingCycles: preElite.jungen.trainingCycles, operations: preElite.jungen.operations.length } });

    // ---------------------------------------------------------------------
    // 3) Polity -> lineage, where the shared SchoolStrikePanel lives.
    // ---------------------------------------------------------------------
    phase = 'polity';
    const onPolity = await cdp.evaluate(() => document.querySelector('[data-testid="nav-tab-polity"]')?.getAttribute('aria-current') === 'page');
    if (!onPolity) { await driver.clickNavTab(/^(Polity|Vetting.*)$/i); await sleep(350); }
    await cdp.evaluate(() => { const el = document.querySelector('[data-testid="polity-subtab-lineage"]'); if (el) el.click(); });
    await sleep(500);
    await driver.waitFor((sel) => Boolean(document.querySelector(sel)), 8000, 80, run.school + '-strike-panel did not appear', ['[data-testid="' + run.school + '-strike-panel"]']);
    const selSelector = '[data-testid="' + run.school + '-strike-target-' + run.eliteId + '"]';
    const optionInfo = await cdp.evaluate((s) => {
      const el = document.querySelector(s);
      if (!el) return null;
      return { options: Array.from(el.options).map((o) => ({ value: o.value, text: (o.textContent || '').trim() })), value: el.value };
    }, selSelector);
    assert.ok(optionInfo, 'strike target select missing: ' + selSelector);
    say('palette', { targets: optionInfo.options.length, sample: optionInfo.options.slice(0, 4) });

    // ---------------------------------------------------------------------
    // 4) Pick the method/target: Mädchen humiliate on the seeded heir (coin
    //    forced inside one synchronous click); Junge zersetzung on a target
    //    the engine's own FNV-1a coin lands, preferring the seeded heir.
    // ---------------------------------------------------------------------
    let chosen = null;
    if (run.pick) {
      assert.ok(optionInfo.options.some((o) => o.value === run.pick.targetId), 'seeded Mädchen target not in the SchoolStrikePanel options');
      chosen = { method: run.pick.method, targetId: run.pick.targetId, targetName: run.targetName };
    } else {
      const ordered = optionInfo.options.slice().sort((a, b) => (a.value === run.targetId ? -1 : b.value === run.targetId ? 1 : 0));
      for (const method of ['zersetzung', 'torture']) {
        for (const o of ordered) {
          if (hashUnit(pre.cycle + '|' + run.eliteId + '|' + o.value + '|' + method + '|junge_strike') < JUNGE_CHANCE[method]) {
            chosen = { method, targetId: o.value, targetName: o.value === run.targetId ? run.targetName : (o.text || '').split(' · ')[0] };
            break;
          }
        }
        if (chosen) break;
      }
      assert.ok(chosen, 'no Jungen target/method the deterministic coin lands on: ' + JSON.stringify(optionInfo.options.map((o) => o.value)));
    }
    say('chosen', chosen);
    phase = 'strike';
    await setSelect(cdp, driver, selSelector, chosen.targetId);
    await sleep(180);
    const btnSelector = '[data-testid="' + run.school + '-strike-' + chosen.method + '-' + run.eliteId + '"]';
    const clicked = await cdp.evaluate(({ sel, forceRoll }) => {
      const b = document.querySelector(sel);
      if (!b) return 'missing';
      if (b.disabled) return 'disabled';
      if (forceRoll) {
        const orig = Math.random;
        Math.random = () => forceRoll;
        try { b.click(); } finally { Math.random = orig; }
      } else {
        b.click();
      }
      return 'clicked';
    }, { sel: btnSelector, forceRoll: run.pick ? 0.01 : 0 });
    assert.equal(clicked, 'clicked', 'strike button not clickable: ' + btnSelector + ' (' + clicked + ')');

    // A landed strike books a deed and opens the full-screen DeedCinematic3D
    // ABOVE Polity; the stage request stays pending behind it. Skip it the way
    // a player does (Escape), then the theater switch is free.
    phase = 'strike-deed';
    const skipped = await dismissDeedCinematics(cdp, driver);
    assert.ok(skipped >= 1, 'a landed strike should open the deed cinematic for the brand it earns');
    const navHit = await cdp.evaluate(() => {
      const tab = document.querySelector('[data-testid="nav-tab-world3d"]');
      if (!tab) return 'no-tab';
      const r = tab.getBoundingClientRect();
      const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
      return hit && tab.contains(hit) ? 'clear' : 'blocked by ' + (hit ? hit.tagName + ' ' + (hit.textContent || '').slice(0, 60) : 'null');
    });
    assert.equal(navHit, 'clear', 'an overlay still covers the theater nav after the strike deed: ' + navHit);
    say('deed cinematic', { skipped, nav: navHit });

    // ---------------------------------------------------------------------
    // 5) Install the per-frame recorder, switch to 3D Imperium: the world
    //    mounts fresh and consumes the pending stage request.
    // ---------------------------------------------------------------------
    await cdp.evaluate(() => {
      window.__stageRec = true;
      window.__stageRecorder = [];
      const tick = () => {
        try {
          const q = typeof window.__lexWorldStageQa === 'function' ? window.__lexWorldStageQa() : null;
          const c = document.querySelector('[data-world-canvas]');
          const s = document.querySelector('[data-testid="world-stage"]');
          window.__stageRecorder.push({
            wall: Date.now(),
            phase: q ? q.phase : null,
            pos: q ? q.pos : null,
            target: q ? q.target : null,
            fov: q ? q.fov : null,
            targetPos: q ? q.targetPos : null,
            landmark: c ? c.getAttribute('data-world-active-landmark') : null,
            canvases: document.querySelectorAll('canvas').length,
            legacy: Boolean(document.querySelector('[data-testid="madchen-strike-cinematic"]')),
            overlay: s ? {
              phase: s.getAttribute('data-stage-phase'),
              school: s.getAttribute('data-stage-school'),
              method: s.getAttribute('data-stage-method'),
              target: s.getAttribute('data-stage-target'),
              targetName: s.getAttribute('data-stage-target-name'),
              canvasPhase: c ? c.getAttribute('data-world-stage-phase') : null,
            } : null,
          });
          if (window.__stageRecorder.length > 30000) window.__stageRecorder.splice(0, 5000);
        } catch (err) { /* keep sampling */ }
        if (window.__stageRec) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    phase = 'stage';
    await driver.clickNavTab(/^3D Imperium$/i);
    await driver.waitFor(() => (window.__stageRecorder || []).some((r) => r.phase === 'travel'), 20000, 25, 'the in-citadel stage never began after the theater switch');
    const tA = Date.now();
    const shotA = await driver.captureCanvasPng(CANVAS);
    await driver.waitFor(() => (window.__stageRecorder || []).some((r) => r.phase === 'hold'), 10000, 20, 'the in-citadel stage never reached hold');
    const tB = Date.now();
    const qaAtB = await cdp.evaluate(() => (typeof window.__lexWorldStageQa === 'function' ? window.__lexWorldStageQa() : null));
    const shotB = await driver.captureCanvasPng(CANVAS);
    await driver.waitFor(() => {
      const q = typeof window.__lexWorldStageQa === 'function' ? window.__lexWorldStageQa() : null;
      const s = document.querySelector('[data-testid="world-stage"]');
      const c = document.querySelector('[data-world-canvas]');
      return Boolean(q && q.phase === 'restored' && s && s.getAttribute('data-stage-phase') === 'restored' && c && c.getAttribute('data-world-stage-phase') === 'restored');
    }, 15000, 25, 'the in-citadel stage never reached restored');
    await sleep(300);
    const stageDom = await cdp.evaluate(() => {
      const s = document.querySelector('[data-testid="world-stage"]');
      const c = document.querySelector('[data-world-canvas]');
      const label = typeof window.__lexWorldLabelQa === 'function' ? window.__lexWorldLabelQa() : null;
      return {
        overlay: s ? { phase: s.getAttribute('data-stage-phase'), school: s.getAttribute('data-stage-school'), method: s.getAttribute('data-stage-method'), target: s.getAttribute('data-stage-target'), targetName: s.getAttribute('data-stage-target-name'), audioBeats: s.getAttribute('data-mission-audio-beats'), mark: s.getAttribute('data-stage-mark'), palette: s.getAttribute('data-stage-palette') } : null,
        canvasPhase: c ? c.getAttribute('data-world-stage-phase') : null,
        landmark: c ? c.getAttribute('data-world-active-landmark') : null,
        stageRoots: document.querySelectorAll('[data-testid="world-stage"]').length,
        canvases: document.querySelectorAll('canvas').length,
        legacy: Boolean(document.querySelector('[data-testid="madchen-strike-cinematic"]')),
        skip: Boolean(document.querySelector('[data-testid="world-stage-skip"]')),
        view: Boolean(document.querySelector('[data-testid="world3d-view"]')),
        qa: typeof window.__lexWorldStageQa === 'function' ? window.__lexWorldStageQa() : null,
        cam: label && label.camera ? label.camera : null,
      };
    });
    const recorder = await cdp.evaluate(() => { window.__stageRec = false; return window.__stageRecorder || []; });

    // ---------------------------------------------------------------------
    // 6) The stage clock: phase order, camera travel, aim, restore.
    // ---------------------------------------------------------------------
    const samples = recorder.filter((r) => r.phase);
    assert.ok(samples.length > 10, 'recorder captured too few stage samples: ' + samples.length);
    const seq = [];
    for (const s of samples) if (seq[seq.length - 1] !== s.phase) seq.push(s.phase);
    for (let i = 1; i < seq.length; i += 1) {
      assert.ok(PHASE_ORDER.indexOf(seq[i]) > PHASE_ORDER.indexOf(seq[i - 1]), 'stage phases out of order: ' + JSON.stringify(seq));
    }
    assert.equal(seq[0], 'travel', 'stage did not start at travel: ' + JSON.stringify(seq));
    assert.equal(seq[seq.length - 1], 'restored', 'stage did not end at restored: ' + JSON.stringify(seq));
    assert.equal(seq.filter((p) => p === 'travel').length, 1, 'more than one stage ran for one deed: ' + JSON.stringify(seq));
    assert.ok(seq.includes('hold'), 'stage never reached hold: ' + JSON.stringify(seq));
    const first = samples[0];
    const restoredSamples = samples.filter((r) => r.phase === 'restored');
    const last = restoredSamples[restoredSamples.length - 1];
    let moved = 0;
    for (const s of samples) moved = Math.max(moved, dist3(s.pos, first.pos));
    assert.ok(moved > MIN_MOVED_M, 'camera never travelled more than ' + MIN_MOVED_M + ' m: ' + round(moved));
    const restorePos = dist3(last.pos, first.pos);
    const restoreTarget = dist3(last.target, first.target);
    const restoreFov = Math.abs(last.fov - first.fov);
    assert.ok(restorePos <= EDGE_TOLERANCE_M, 'restored camera position drifted from the pre-stage camera: ' + round(restorePos) + ' m');
    assert.ok(restoreTarget <= EDGE_TOLERANCE_M, 'restored look-at drifted from the pre-stage target: ' + round(restoreTarget) + ' m');
    assert.ok(restoreFov <= EDGE_TOLERANCE_FOV, 'restored fov drifted: ' + round(restoreFov));
    const hold = samples.find((s) => s.phase === 'hold');
    const aimXZ = distXZ(hold.target, hold.targetPos);
    const holdDistance = Math.hypot(hold.pos[0] - hold.targetPos[0], hold.pos[2] - hold.targetPos[2]);
    assert.ok(aimXZ <= 0.75, 'the hold camera does not look at the staged target (xz aim error ' + round(aimXZ) + ' m)');
    assert.ok(holdDistance >= 3.0 && holdDistance <= 6.5, 'hold framing distance out of range: ' + round(holdDistance) + ' m');
    say('clock', { seq, samples: samples.length, moved: round(moved), restorePos: round(restorePos), restoreTarget: round(restoreTarget), restoreFov: round(restoreFov), holdDistance: round(holdDistance), holdFov: round(hold.fov), holdAimXZ: round(aimXZ), holdDurationMs: Math.round((samples.filter((s) => s.phase === 'hold').slice(-1)[0].wall - hold.wall)) });

    // 7) DOM: the overlay, the single canvas, the untouched landmark.
    assert.ok(stageDom.overlay, 'world-stage overlay missing after restored');
    assert.equal(stageDom.view, true, 'world3d-view missing after the stage');
    assert.equal(stageDom.overlay.school, run.school, 'data-stage-school');
    assert.equal(stageDom.overlay.method, chosen.method, 'data-stage-method');
    assert.equal(stageDom.overlay.target, chosen.targetId, 'data-stage-target');
    assert.equal(stageDom.overlay.targetName, chosen.targetName, 'data-stage-target-name');
    assert.equal(stageDom.overlay.phase, 'restored', 'data-stage-phase on the overlay after restore');
    assert.equal(stageDom.overlay.canvasPhase, 'restored', 'data-world-stage-phase on the canvas container after restore');
    assert.equal(stageDom.canvasPhase, 'restored', 'data-world-stage-phase on [data-world-canvas]');
    assert.equal(stageDom.stageRoots, 1, '[data-testid="world-stage"] roots: ' + stageDom.stageRoots);
    assert.equal(stageDom.skip, false, 'the skip button must be gone once restored');
    assert.equal(stageDom.legacy, false, 'the legacy full-screen madchen-strike-cinematic must not be mounted');
    assert.equal(stageDom.canvases, baseline.canvases, 'canvas count changed by the stage: ' + baseline.canvases + ' -> ' + stageDom.canvases);
    assert.equal(stageDom.canvases, 1, 'expected exactly one WebGL canvas during/after the stage: ' + stageDom.canvases);
    assert.ok(stageDom.qa && stageDom.qa.phase === 'restored', 'window.__lexWorldStageQa() not restored');
    const viewLandmarks = new Set(recorder.map((r) => r.landmark).filter((v) => v !== null && v !== undefined));
    assert.equal(viewLandmarks.size, 1, 'the active landmark changed while the stage played: ' + JSON.stringify(Array.from(viewLandmarks)));
    assert.equal(stageDom.landmark, Array.from(viewLandmarks)[0], 'landmark after restore differs from the one during the stage');
    if (stageDom.cam && stageDom.cam.position) {
      const livePos = dist3(stageDom.cam.position, last.pos);
      assert.ok(livePos <= 0.05, 'window.__lexWorldLabelQa().camera differs from the restored stage camera: ' + round(livePos) + ' m');
    }
    const overlaySamples = samples.filter((s) => s.overlay);
    for (const s of overlaySamples) {
      assert.equal(s.overlay.school, run.school, 'overlay school during the stage');
      assert.equal(s.overlay.method, chosen.method, 'overlay method during the stage');
      assert.equal(s.overlay.target, chosen.targetId, 'overlay target during the stage');
    }
    assert.ok(overlaySamples.length > 0, 'the world-stage overlay was never readable during the stage');
    assert.ok(samples.every((s) => s.canvases === 1), 'canvas count during the stage was not 1: ' + JSON.stringify(Array.from(new Set(samples.map((s) => s.canvases)))));
    assert.ok(samples.every((s) => s.legacy === false), 'a legacy madchen-strike-cinematic appeared during the stage');
    say('dom', { overlay: stageDom.overlay, stageRoots: stageDom.stageRoots, canvases: stageDom.canvases, landmark: stageDom.landmark, viewLandmarks: Array.from(viewLandmarks), audioBeats: stageDom.overlay.audioBeats });

    // 8) Pixels: two whole-canvas frames at least 250 ms apart differ by >= 1.5%
    //    while the camera moved; the hold frame differs from the pre-strike frame.
    const gap = tB - tA;
    const dAB = diffRatio(shotA, shotB);
    const dBase = diffRatio(preShot, shotB);
    const windowSamples = samples.filter((s) => s.wall >= tA && s.wall <= tB);
    let betweenMoved = 0;
    if (windowSamples.length > 1) {
      for (const s of windowSamples) betweenMoved = Math.max(betweenMoved, dist3(s.pos, windowSamples[0].pos));
    }
    say('pixels', { gapMs: gap, betweenMoved: round(betweenMoved), windowSamples: windowSamples.length, aToB: { changed: dAB.changed, total: dAB.total, ratio: round(dAB.ratio) }, size: { w: dAB.width, h: dAB.height }, baselineToHold: round(dBase.ratio), phaseAtB: qaAtB ? qaAtB.phase : null });
    assert.ok(gap >= 250, 'the two stage frames were captured less than 250 ms apart: ' + gap);
    assert.ok(dAB.ratio >= MIN_CHANGED, 'stage frames differ by only ' + round(dAB.ratio) + ' of pixels (need ' + MIN_CHANGED + ')');
    assert.ok(betweenMoved > BETWEEN_MIN_MOVED_M, 'the camera did not move between the two compared frames: ' + round(betweenMoved) + ' m');
    assert.ok(dBase.ratio >= MIN_CHANGED, 'the hold frame differs from the pre-strike world frame by only ' + round(dBase.ratio));

    // 9) Autosave: exactly one deed booked, coin outcome, cost, rite seal.
    phase = 'autosave';
    await sleep(1400);
    const post = await readAutosave(cdp);
    const postElite = post.heirs.find((h) => h.id === run.eliteId);
    assert.ok(postElite, 'elite missing from the autosave after the stage');
    assert.equal(post.cycle, pre.cycle, 'the stage must not advance the cycle');
    assert.equal(post.deeds.length, pre.deeds.length + 1, 'expected exactly one new deed, got ' + post.deeds.length + ' before ' + pre.deeds.length);
    const newDeed = post.deeds[post.deeds.length - 1];
    if (run.school === 'madchen') {
      assert.equal(newDeed.kind, 'arena_humiliation', 'Mädchen humiliate deed kind: ' + newDeed.kind);
      assert.ok(String(newDeed.note || '').includes(run.targetName), 'the deed note should name the target: ' + newDeed.note);
      assert.equal(post.dinarii, pre.dinarii - 25, 'humiliate costs 25 dinarii');
      assert.equal(preElite.madchen.heat, 0, 'seeded heat');
      assert.equal(postElite.madchen.heat, 4, 'humiliate books heat 4');
      assert.equal(postElite.madchen.operations, preElite.madchen.operations, 'a strike does not append Mädchen operations');
    } else {
      const ops = postElite.jungen.operations;
      assert.equal(ops.length, preElite.jungen.operations.length + 1, 'exactly one strike operation booked');
      const op = ops[ops.length - 1];
      assert.equal(op.kind, 'strike');
      assert.equal(op.success, true, 'the deterministic coin must have landed');
      assert.equal(op.targetId, chosen.targetId, 'strike target');
      assert.equal(op.cycle, pre.cycle);
      if (chosen.method === 'zersetzung') {
        assert.match(String(op.detail || ''), /^Zersetzung: landed against /, 'strike detail label: ' + op.detail);
        assert.equal(newDeed.kind, 'zersetzung', 'Jungen zersetzung deed kind: ' + newDeed.kind);
        assert.equal(post.dinarii, pre.dinarii - 60, 'zersetzung costs 60 dinarii');
        assert.equal(postElite.jungen.darkness, (preElite.jungen.darkness || 0) + 10, 'zersetzung books darkness 10');
        assert.equal(postElite.jungen.heat, (preElite.jungen.heat || 0) + 8, 'zersetzung books heat 8');
        const rite = postElite.jungen.mindRites.zersetzung;
        assert.ok(rite && rite.sealed === true, 'the landed zersetzung must seal the zersetzung rite');
        assert.equal(rite.targetId, chosen.targetId, 'the sealed rite must name the REAL target, not the heir');
        assert.notEqual(rite.targetId, run.eliteId, 'the rite target must not be the Junge himself');
        say('rite', { sealed: rite.sealed, targetId: rite.targetId, targetName: rite.targetName, cycle: rite.cycle });
      } else {
        assert.match(String(op.detail || ''), /^Torture: landed against /, 'strike detail label: ' + op.detail);
        assert.equal(newDeed.kind, 'torture', 'Jungen torture deed kind: ' + newDeed.kind);
        assert.equal(post.dinarii, pre.dinarii - 90, 'torture costs 90 dinarii');
        assert.deepEqual(postElite.jungen.mindRites, preElite.jungen.mindRites, 'torture does not seal the zersetzung rite');
      }
      assert.equal(preElite.jungen.operations.length, 0, 'the seeded elite must start with no operations');
    }
    say('autosave', { cycle: post.cycle, dinarii: post.dinarii, deeds: post.deeds.length, newDeed: { kind: newDeed.kind, note: newDeed.note, cycle: newDeed.cycle }, eliteOps: postElite.jungen ? postElite.jungen.operations.length : postElite.madchen.operations });

    // 10) Quick Resume round-trip: the answer persists and the stage does not replay.
    phase = 'round-trip';
    await driver.resetAndBoot('', { clearStorage: false });
    await sleep(500);
    await driver.waitFor(() => Array.from(document.querySelectorAll('button')).some((b) => /^Quick Resume$/i.test((b.textContent || '').trim())), 8000, 80, 'Quick Resume button did not appear on the title screen');
    await driver.clickButton(/^Quick Resume$/i);
    await sleep(1800);
    await driver.waitFor(() => Boolean(document.querySelector('nav[aria-label="Campaign Theaters"]')), 10000, 80, 'the campaign did not resume after Quick Resume');
    await sleep(500);
    const reloaded = await readAutosave(cdp);
    assert.equal(reloaded.deeds.length, post.deeds.length, 'deeds did not survive Quick Resume');
    const reloadedElite = reloaded.heirs.find((h) => h.id === run.eliteId);
    assert.ok(reloadedElite, 'the elite disappeared after Quick Resume');
    if (run.school === 'madchen') {
      assert.equal(reloadedElite.madchen.heat, postElite.madchen.heat, 'Mädchen heat survived');
    } else {
      assert.equal(reloadedElite.jungen.operations.length, postElite.jungen.operations.length, 'Jungen operations survived');
      assert.deepEqual(reloadedElite.jungen.mindRites, postElite.jungen.mindRites, 'Jungen mindRites survived');
      assert.equal(reloadedElite.jungen.operations[reloadedElite.jungen.operations.length - 1].targetId, chosen.targetId, 'strike target survived');
    }
    say('round-trip', { deeds: reloaded.deeds.length, persisted: true });
    const on3d = await cdp.evaluate(() => document.querySelector('[data-testid="nav-tab-world3d"]')?.getAttribute('aria-current') === 'page');
    if (!on3d) await driver.clickNavTab(/^3D Imperium$/i);
    await driver.waitFor(() => Boolean(document.querySelector('[data-testid="world3d-view"]')), 15000, 60, 'the 3D world did not mount after Quick Resume');
    await sleep(700);
    const afterReloadStage = await cdp.evaluate(() => ({
      stage: Boolean(document.querySelector('[data-testid="world-stage"]')),
      qa: typeof window.__lexWorldStageQa === 'function' ? window.__lexWorldStageQa() : null,
      view: Boolean(document.querySelector('[data-testid="world3d-view"]')),
    }));
    assert.equal(afterReloadStage.view, true);
    assert.equal(afterReloadStage.stage, false, 'the stage replayed after Quick Resume (it must be a one-shot)');
    assert.equal(afterReloadStage.qa, null, 'a fresh world mount should have no stage QA until a new stage runs');

    await driver.assertNoBrowserErrors(run.school + '-world-stage-proof');

    const summary = {
      school: run.school,
      method: chosen.method,
      targetId: chosen.targetId,
      targetName: chosen.targetName,
      phases: seq,
      movedM: round(moved),
      restorePosM: round(restorePos),
      holdDistanceM: round(holdDistance),
      holdFov: round(hold.fov),
      holdAimXZ: round(aimXZ),
      gapMs: gap,
      betweenMovedM: round(betweenMoved),
      aToB: round(dAB.ratio),
      baselineToHold: round(dBase.ratio),
      deedKind: newDeed.kind,
      deeds: post.deeds.length,
    };
    say('PASS', summary);
    return summary;
  } catch (err) {
    console.error('E2E FAIL [' + run.school + ':' + phase + ']', err && err.stack ? err.stack : err);
    try { const fi = driver.cdp && driver.cdp.fatalInfo; console.error('CDP FATAL', JSON.stringify({ message: fi && fi.message, signal: fi && fi.signal, code: fi && fi.code, stderrTail: String((fi && fi.stderrTail) || '').slice(-1500) })); } catch (e) { /* ignore */ }
    try { console.error('BROWSER ERRORS', JSON.stringify(driver.cdp.getErrors()).slice(0, 4000)); } catch (e) { /* ignore */ }
    try { const snap = await readAutosave(cdp); console.error('SAVE SNAPSHOT', JSON.stringify(snap).slice(0, 1800)); } catch (e) { /* ignore */ }
    throw err;
  } finally {
    try { await driver.close(); } catch (e) { /* ignore */ }
  }
}

let exitCode = 0;
const summaries = [];
for (const run of RUNS) {
  try {
    summaries.push(await runSchool(run));
  } catch (err) {
    exitCode = 1;
    break;
  }
}
if (exitCode === 0) {
  console.log('WORLD_STAGE_PROOF_OK ' + JSON.stringify(summaries));
}
process.exitCode = exitCode;
