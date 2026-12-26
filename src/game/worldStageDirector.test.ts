// @consolidated-by scripts/consolidate-tests.mjs
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  CITADEL_STAGE_CAMERA,
  CITADEL_STAGE_LIGHTING,
  CITADEL_STAGE_SITES,
  citadelStageAzimuth,
  citadelStageFraming,
  isCitadelStageCameraClear,
  type CitadelStageLightingSnapshot,
} from './citadelStageSpec';
import { STRIKE_HOLD_TIME_SCALE, STRIKE_PUSH_IN, strikeBeats } from './strikePresentation';
import {
  MISSION_STAGE_HOLD_END_MS,
  missionBeatNames,
  missionSoundTimeline,
} from './missionAudio';
import {
  STAGE_CLOCK_MS,
  STAGE_HOLD_MS,
  STAGE_IMPACT_MS,
  STAGE_PHASE_ORDER,
  STAGE_RESTORE_MS,
  STAGE_SLOWMO,
  STAGE_TRAVEL_MS,
  stageAudioCues,
  stageAudioRequest,
  stageBeats,
  stageFrameAt,
  stageFrameFor,
  stageFraming,
  stageGhostLine,
  stageLightRig,
  stageLightingAt,
  stagePhaseAt,
  stagePhaseProgressAt,
  stageQaState,
  stageRequest,
  stageSiteFor,
  type StageRequest,
  type StageRequestInput,
  type StageSavedCamera,
} from './worldStageDirector';

const YARD = CITADEL_STAGE_SITES.madchen_yard;
const UMBRA = CITADEL_STAGE_SITES.jungen_umbra;
const CELL = CITADEL_STAGE_SITES.asylum_cell;

const FROM_YARD: StageSavedCamera = {
  position: [YARD.x + 2.4, 1.9, YARD.z + 5.2],
  target: [YARD.x, 1.1, YARD.z],
  fovDeg: 44,
};

const BASE: StageRequestInput = {
  nonce: 1,
  actorId: 'heir_1',
  actorName: 'Agrippina',
  targetId: 'madchen_citizen_0_0',
  targetName: 'Aulus',
  targetKind: 'citizen',
  school: 'madchen',
  method: 'assassinate',
  success: true,
  bloodlust: 90,
  audience: 'none',
};

function req(over: Partial<StageRequestInput> = {}): StageRequest {
  return stageRequest({ ...BASE, ...over });
}

function dist(a: readonly [number, number, number], b: readonly [number, number, number]): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['stage clock is seat-09’s one clock, 2670 ms from travel to restored', () => {
    assert.equal(STAGE_TRAVEL_MS, 600);
    assert.equal(STAGE_IMPACT_MS, 1020);
    assert.equal(STAGE_HOLD_MS, 2220);
    assert.equal(STAGE_RESTORE_MS, 2670);
    assert.equal(STAGE_CLOCK_MS, 2670);
    assert.equal(STAGE_SLOWMO, 0.4);
    assert.deepEqual([...STAGE_PHASE_ORDER], ['travel', 'impact', 'hold', 'restore', 'restored']);
  }],
  ['stagePhaseAt walks travel → impact → hold → restore → restored at the window edges', () => {
    assert.equal(stagePhaseAt(0), 'travel');
    assert.equal(stagePhaseAt(599), 'travel');
    assert.equal(stagePhaseAt(600), 'impact');
    assert.equal(stagePhaseAt(1019), 'impact');
    assert.equal(stagePhaseAt(1020), 'hold');
    assert.equal(stagePhaseAt(2219), 'hold');
    assert.equal(stagePhaseAt(2220), 'restore');
    assert.equal(stagePhaseAt(2669), 'restore');
    assert.equal(stagePhaseAt(2670), 'restored');
    assert.equal(stagePhaseAt(1e6), 'restored');
    assert.equal(stagePhaseAt(-10), 'travel');
    assert.equal(stagePhaseAt(Number.NaN), 'travel');
  }],
  ['stagePhaseProgressAt reports the 0..1 fraction inside the current window', () => {
    assert.equal(stagePhaseProgressAt(0), 0);
    assert.ok(Math.abs(stagePhaseProgressAt(300) - 0.5) < 1e-9);
    assert.ok(Math.abs(stagePhaseProgressAt(810) - 0.5) < 1e-9);
    assert.ok(Math.abs(stagePhaseProgressAt(1620) - 0.5) < 1e-9);
    assert.ok(Math.abs(stagePhaseProgressAt(2445) - 0.5) < 1e-9);
    assert.equal(stagePhaseProgressAt(2670), 1);
    assert.equal(stagePhaseProgressAt(99999), 1);
    assert.equal(stagePhaseProgressAt(Number.NaN), 0);
  }],
  ['stageRequest resolves Mädchen severity from the bloodlust ladder', () => {
    assert.equal(req({ bloodlust: 10 }).severity, 'blood');
    assert.equal(req({ bloodlust: 35 }).severity, 'wound');
    assert.equal(req({ bloodlust: 70 }).severity, 'dismember');
    assert.equal(req({ bloodlust: 90 }).severity, 'decapitate');
    assert.equal(req({ success: false, bloodlust: 90 }).severity, 'miss');
    assert.equal(req({ success: false }).depth, 0);
    assert.equal(req({ bloodlust: 90 }).depth, 4);
  }],
  ['stageRequest resolves a landed Junge act at the wound rung, a failure to miss', () => {
    for (const method of ['zersetzung', 'torture', 'interrogation', 'splicing'] as const) {
      const r = req({ school: 'jungen', method, bloodlust: undefined });
      assert.equal(r.severity, 'wound', method);
      assert.equal(r.depth, 2, method);
    }
    assert.equal(req({ school: 'jungen', method: 'torture', success: false }).severity, 'miss');
  }],
  ['victim kinds fold through strikeVictimKind and read as themselves', () => {
    assert.equal(req({ targetKind: 'beast' }).victimKind, 'beast');
    assert.equal(req({ targetKind: 'wild beast' }).victimKind, 'beast');
    assert.equal(req({ targetKind: 'pet' }).victimKind, 'pet');
    assert.equal(req({ targetKind: 'slave' }).victimKind, 'slave');
    assert.equal(req({ targetKind: 'prisoner' }).victimKind, 'slave');
    assert.equal(req({ targetKind: 'captive' }).victimKind, 'slave');
    assert.equal(req({ targetKind: 'citizen' }).victimKind, 'citizen');
    assert.equal(req({ targetKind: 'heir' }).victimKind, 'citizen');
    assert.equal(req({ targetKind: undefined }).victimKind, 'citizen');
    assert.equal(req({ targetKind: null }).victimKind, 'citizen');
  }],
  ['stageRequest fills its defaults: names fall back to ids, audience none, species null', () => {
    const r = stageRequest({ nonce: 7, actorId: 'a', targetId: 'b', school: 'jungen', method: 'zersetzung', success: true });
    assert.equal(r.nonce, 7);
    assert.equal(r.actorName, 'a');
    assert.equal(r.targetName, 'b');
    assert.equal(r.audience, 'none');
    assert.equal(r.species, null);
    assert.equal(r.propId, undefined);
    assert.equal(r.reducedMotion, false);
    assert.equal(r.softwareGl, false);
    assert.equal(r.siteId, 'jungen_umbra');
  }],
  ['the duel’s technique and gang names are optional display fields preserved by stageRequest', () => {
    const plain = req({ school: 'jungen', method: 'zersetzung' });
    assert.equal(plain.techniqueName, undefined);
    assert.equal(plain.gangBrotherName, undefined);

    const duel = req({
      school: 'jungen',
      method: 'zersetzung',
      techniqueName: 'The Dead Bird',
      gangBrotherName: 'Gaius',
    });
    assert.equal(duel.techniqueName, 'The Dead Bird');
    assert.equal(duel.gangBrotherName, 'Gaius');
    // Display only: every other field — site, severity, depth, victim fold — is
    // exactly what the same deed without the names produced.
    assert.deepEqual({ ...duel, techniqueName: undefined, gangBrotherName: undefined }, plain);
    assert.equal(duel.siteId, 'jungen_umbra');
    assert.equal(duel.severity, 'wound');

    // Whitespace is trimmed; blank labels read as absent (no empty chip in the banner).
    const trimmed = req({ school: 'jungen', method: 'zersetzung', techniqueName: '  The Dead Bird  ', gangBrotherName: '  ' });
    assert.equal(trimmed.techniqueName, 'The Dead Bird');
    assert.equal(trimmed.gangBrotherName, undefined);

    // A lone duelist names only his technique; a gang call alone names only the brother.
    const alone = req({ school: 'jungen', method: 'zersetzung', techniqueName: 'Simple Sabotage' });
    assert.equal(alone.techniqueName, 'Simple Sabotage');
    assert.equal(alone.gangBrotherName, undefined);
    const gangOnly = req({ school: 'jungen', method: 'zersetzung', gangBrotherName: 'Gaius' });
    assert.equal(gangOnly.techniqueName, undefined);
    assert.equal(gangOnly.gangBrotherName, 'Gaius');

    // Everyday stages carry neither label unless a caller hands one over.
    assert.equal(req().techniqueName, undefined);
    assert.equal(req().gangBrotherName, undefined);
    assert.equal(req({ school: 'jungen', method: 'torture' }).techniqueName, undefined);
    assert.equal(req({ school: 'jungen', method: 'torture' }).gangBrotherName, undefined);

    // The audio request reads neither field, so the beat clock is untouched.
    assert.deepEqual(stageAudioRequest(duel), stageAudioRequest(plain));
  }],
  ['the walking-ghost ending is a display-only flag kept only on a Junge Zersetzung request', () => {
    const plain = req({ school: 'jungen', method: 'zersetzung' });
    assert.equal(plain.ghost, undefined);
    assert.equal(plain.humiliationAfter, undefined);
    assert.equal(stageGhostLine(plain), null);

    const ghost = req({ school: 'jungen', method: 'zersetzung', ghost: true, humiliationAfter: 100 });
    assert.equal(ghost.ghost, true);
    assert.equal(ghost.humiliationAfter, 100);
    // Display only: site, severity, depth and the beat clock are exactly what
    // the same duel without the ending produced.
    assert.deepEqual({ ...ghost, ghost: undefined, humiliationAfter: undefined }, plain);
    assert.equal(ghost.siteId, 'jungen_umbra');
    assert.equal(ghost.severity, 'wound');
    assert.equal(ghost.depth, plain.depth);
    assert.deepEqual(stageAudioRequest(ghost), stageAudioRequest(plain));
    assert.equal(stageGhostLine(ghost), 'walking ghost · humiliation 100');

    // A flag without the number still names the ghost; the chip drops the number.
    const bare = req({ school: 'jungen', method: 'zersetzung', ghost: true });
    assert.equal(bare.ghost, true);
    assert.equal(bare.humiliationAfter, undefined);
    assert.equal(stageGhostLine(bare), 'walking ghost');

    // false, a missing flag, a non-finite number: all absent, so the banner's
    // truthiness guard renders nothing.
    const living = req({ school: 'jungen', method: 'zersetzung', ghost: false, humiliationAfter: 80 });
    assert.equal(living.ghost, undefined);
    assert.equal(living.humiliationAfter, undefined);
    assert.equal(stageGhostLine(living), null);
    const numberOnly = req({ school: 'jungen', method: 'zersetzung', humiliationAfter: 100 });
    assert.equal(numberOnly.ghost, undefined);
    assert.equal(numberOnly.humiliationAfter, undefined);
    const nan = req({ school: 'jungen', method: 'zersetzung', ghost: true, humiliationAfter: Number.NaN });
    assert.equal(nan.ghost, true);
    assert.equal(nan.humiliationAfter, undefined);
    assert.equal(stageGhostLine(nan), 'walking ghost');

    // Only a Junge Zersetzung may carry the ending: a ghost flag handed to any
    // other path is dropped rather than rendered.
    for (const other of [
      req({ ghost: true, humiliationAfter: 100 }),
      req({ school: 'jungen', method: 'torture', ghost: true, humiliationAfter: 100 }),
      req({ school: 'jungen', method: 'interrogation', ghost: true, humiliationAfter: 100 }),
    ]) {
      assert.equal(other.ghost, undefined);
      assert.equal(other.humiliationAfter, undefined);
      assert.equal(stageGhostLine(other), null);
    }
    // stageGhostLine reads only the two fields; a hand-built absent request is null.
    assert.equal(stageGhostLine({}), null);
    assert.equal(stageGhostLine({ ghost: false, humiliationAfter: 100 }), null);
    assert.equal(stageGhostLine({ ghost: true, humiliationAfter: 100 }), 'walking ghost · humiliation 100');
  }],
  ['stageSiteFor: Mädchen on the yard, Junge zersetzung on the umbra, torture in the cell', () => {
    for (const m of ['assassinate', 'humiliate', 'assassination', 'sabotage', 'bombing', 'kidnapping', 'arson', 'garrison_turn', 'spectacle_execution', 'execution'] as const) {
      assert.equal(stageSiteFor('madchen', m), 'madchen_yard', m);
    }
    assert.equal(stageSiteFor('jungen', 'zersetzung'), 'jungen_umbra');
    assert.equal(stageSiteFor('jungen', 'interrogation'), 'jungen_umbra');
    assert.equal(stageSiteFor('jungen', 'splicing'), 'jungen_umbra');
    assert.equal(stageSiteFor('jungen', 'torture'), 'asylum_cell');
  }],
  ['stageFraming holds the walked azimuth and targets the victim’s midpoint', () => {
    const r = req();
    const f = stageFraming(r, { from: FROM_YARD });
    const walked = citadelStageAzimuth(FROM_YARD.position, { x: YARD.x, z: YARD.z });
    assert.ok(Math.abs(f.azimuthRad - walked) < 1e-9);
    assert.equal(f.usedDefaultAzimuth, false);
    assert.equal(f.siteId, 'madchen_yard');
    assert.deepEqual([...f.establish.target], [YARD.x, CITADEL_STAGE_CAMERA.targetHeight, YARD.z]);
    assert.ok(isCitadelStageCameraClear(f.establish.position));
    assert.ok(isCitadelStageCameraClear(f.strike.position));
    const dx = f.establish.position[0] - YARD.x;
    const dz = f.establish.position[2] - YARD.z;
    assert.ok(Math.abs(Math.hypot(dx, dz) - CITADEL_STAGE_CAMERA.establish.distance) < 1e-6);
    assert.ok(Math.abs(f.establish.position[1] - (CITADEL_STAGE_CAMERA.targetHeight + CITADEL_STAGE_CAMERA.establish.rise)) < 1e-6);
  }],
  ['stageFraming falls back to the site’s default azimuth when the walked lens would sit inside the Amphitheatre wall', () => {
    const r = req();
    const wallward: StageSavedCamera = {
      position: [YARD.x, 1.45, YARD.z - 5.6],
      target: [YARD.x, 0.95, YARD.z],
      fovDeg: 44,
    };
    const f = stageFraming(r, { from: wallward });
    assert.equal(f.usedDefaultAzimuth, true);
    assert.ok(Math.abs(f.azimuthRad - YARD.defaultAzimuthRad) < 1e-9);
    assert.ok(isCitadelStageCameraClear(f.establish.position));
    assert.ok(isCitadelStageCameraClear(f.strike.position));
  }],
  ['stageFraming reads the beast and pet victim at .55 m, citizen and slave at .95 m', () => {
    const beast = stageFraming(req({ targetKind: 'beast' }), { from: FROM_YARD });
    assert.equal(beast.establish.target[1], CITADEL_STAGE_CAMERA.beastTargetHeight);
    const pet = stageFraming(req({ targetKind: 'pet' }), { from: FROM_YARD });
    assert.equal(pet.establish.target[1], CITADEL_STAGE_CAMERA.beastTargetHeight);
    const slave = stageFraming(req({ targetKind: 'slave' }), { from: FROM_YARD });
    assert.equal(slave.establish.target[1], CITADEL_STAGE_CAMERA.targetHeight);
    const explicit = stageFraming(req(), { from: FROM_YARD, targetHeight: 1.2 });
    assert.equal(explicit.establish.target[1], 1.2);
  }],
  ['stageFrameAt(0) is exactly the saved camera — no jump on open', () => {
    const r = req();
    const f = stageFraming(r, { from: FROM_YARD });
    const frame = stageFrameAt(r, f, FROM_YARD, 0);
    assert.equal(frame.phase, 'travel');
    assert.deepEqual([...frame.position], [...FROM_YARD.position]);
    assert.deepEqual([...frame.target], [...FROM_YARD.target]);
    assert.equal(frame.fovDeg, FROM_YARD.fovDeg);
    assert.equal(frame.impactFired, false);
    assert.equal(frame.timeScale, 1);
  }],
  ['travel is an eased move from the saved camera to the establish pose', () => {
    const r = req();
    const f = stageFraming(r, { from: FROM_YARD });
    const mid = stageFrameAt(r, f, FROM_YARD, 300);
    assert.equal(mid.phase, 'travel');
    for (let i = 0; i < 3; i += 1) {
      const want = (FROM_YARD.position[i] + f.establish.position[i]) / 2;
      assert.ok(Math.abs(mid.position[i] - want) < 1e-9, 'position ' + i);
      const wantT = (FROM_YARD.target[i] + f.establish.target[i]) / 2;
      assert.ok(Math.abs(mid.target[i] - wantT) < 1e-9, 'target ' + i);
    }
    assert.ok(Math.abs(mid.fovDeg - (FROM_YARD.fovDeg + f.establish.fovDeg) / 2) < 1e-9);
    const landed = stageFrameAt(r, f, FROM_YARD, 600);
    assert.equal(landed.phase, 'impact');
    assert.deepEqual([...landed.position], [...f.establish.position]);
    assert.deepEqual([...landed.target], [...f.establish.target]);
    assert.equal(landed.fovDeg, f.establish.fovDeg);
  }],
  ['the impact beat pushes in from 44°/5.6 m to 38°/4.4 m for a decapitate', () => {
    const r = req({ bloodlust: 90 });
    const f = stageFraming(r, { from: FROM_YARD });
    const mid = stageFrameAt(r, f, FROM_YARD, 810);
    for (let i = 0; i < 3; i += 1) {
      assert.ok(Math.abs(mid.position[i] - (f.establish.position[i] + f.strike.position[i]) / 2) < 1e-9);
    }
    assert.ok(Math.abs(mid.fovDeg - (f.establish.fovDeg + f.strike.fovDeg) / 2) < 1e-9);
    assert.equal(mid.phase, 'impact');
    assert.equal(mid.impactFired, false);
    const landed = stageFrameAt(r, f, FROM_YARD, 1020);
    assert.equal(landed.phase, 'hold');
    assert.equal(landed.impactFired, true);
    assert.deepEqual([...landed.position], [...f.strike.position]);
    assert.deepEqual([...landed.target], [...f.strike.target]);
    assert.equal(landed.fovDeg, CITADEL_STAGE_CAMERA.strike.fovDeg);
    assert.equal(landed.fovDeg, 38);
    assert.equal(STRIKE_PUSH_IN.distanceM, 4.4);
    assert.equal(STRIKE_PUSH_IN.riseM, 1.45);
  }],
  ['hold is held: the strike pose without drift, and timeScale is 0.4 only when the rung holds', () => {
    const r = req({ bloodlust: 90 });
    const f = stageFraming(r, { from: FROM_YARD });
    for (const t of [1020, 1300, 1620, 2219]) {
      const frame = stageFrameAt(r, f, FROM_YARD, t);
      assert.equal(frame.phase, 'hold');
      assert.deepEqual([...frame.position], [...f.strike.position]);
      assert.equal(frame.timeScale, 0.4);
    }
    const wound = req({ bloodlust: 35 });
    const wf = stageFraming(wound, { from: FROM_YARD });
    const wHold = stageFrameAt(wound, wf, FROM_YARD, 1500);
    assert.equal(wHold.phase, 'hold');
    assert.deepEqual([...wHold.position], [...wf.establish.position]);
    assert.equal(wHold.timeScale, 1, 'a wound does not hold');
    assert.equal(wHold.fovDeg, wf.establish.fovDeg);
  }],
  ['a miss never pushes in and never slows time', () => {
    const r = req({ success: false });
    const f = stageFraming(r, { from: FROM_YARD });
    for (const t of [810, 1200, 2220]) {
      const frame = stageFrameAt(r, f, FROM_YARD, t);
      assert.deepEqual([...frame.position], [...f.establish.position]);
      assert.equal(frame.fovDeg, 44);
      assert.equal(frame.timeScale, 1);
    }
  }],
  ['reduced motion collapses the hold; software WebGL keeps the hold but drops the push-in', () => {
    const calm = req({ bloodlust: 90, reducedMotion: true });
    const cf = stageFraming(calm, { from: FROM_YARD });
    const ch = stageFrameAt(calm, cf, FROM_YARD, 1500);
    assert.equal(ch.phase, 'hold');
    assert.deepEqual([...ch.position], [...cf.establish.position]);
    assert.equal(ch.timeScale, 1);
    assert.equal(strikeBeats(calm.severity, { reducedMotion: true }).pushIn, false);
    const soft = req({ bloodlust: 90, softwareGl: true });
    const sf = stageFraming(soft, { from: FROM_YARD });
    const sh = stageFrameAt(soft, sf, FROM_YARD, 1500);
    assert.equal(sh.phase, 'hold');
    assert.deepEqual([...sh.position], [...sf.establish.position]);
    assert.equal(sh.fovDeg, sf.establish.fovDeg);
    assert.equal(sh.timeScale, STRIKE_HOLD_TIME_SCALE);
    assert.equal(strikeBeats(soft.severity, { softwareGl: true }).pushIn, false);
  }],
  ['restore travels back and lands on the saved camera exactly — position, target and fov', () => {
    const r = req({ bloodlust: 90 });
    const f = stageFraming(r, { from: FROM_YARD });
    assert.deepEqual([...stageFrameAt(r, f, FROM_YARD, 2220).position], [...f.strike.position]);
    const mid = stageFrameAt(r, f, FROM_YARD, 2445);
    assert.equal(mid.phase, 'restore');
    for (let i = 0; i < 3; i += 1) {
      assert.ok(Math.abs(mid.position[i] - (f.strike.position[i] + FROM_YARD.position[i]) / 2) < 1e-9);
    }
    assert.ok(Math.abs(mid.fovDeg - (f.strike.fovDeg + FROM_YARD.fovDeg) / 2) < 1e-9);
    for (const t of [2670, 3000, 100000]) {
      const end = stageFrameAt(r, f, FROM_YARD, t);
      assert.equal(end.phase, 'restored');
      assert.deepEqual([...end.position], [...FROM_YARD.position]);
      assert.deepEqual([...end.target], [...FROM_YARD.target]);
      assert.equal(end.fovDeg, FROM_YARD.fovDeg);
      assert.equal(end.timeScale, 1);
      assert.equal(end.impactFired, true);
    }
  }],
  ['the stage never cuts: every 10 ms sample moves the lens under 0.5 m and fov under 2°', () => {
    const r = req({ bloodlust: 90 });
    const f = stageFraming(r, { from: FROM_YARD });
    let prev = stageFrameAt(r, f, FROM_YARD, 0);
    for (let t = 10; t <= 2800; t += 10) {
      const cur = stageFrameAt(r, f, FROM_YARD, t);
      assert.ok(dist(prev.position, cur.position) < 0.5, 'position jump at ' + t);
      assert.ok(Math.abs(prev.fovDeg - cur.fovDeg) < 2, 'fov jump at ' + t);
      prev = cur;
    }
  }],
  ['stageFrameFor clamps a non-finite clock: Infinity is the restored end, NaN is the first frame', () => {
    const r = req({ bloodlust: 90 });
    const f = stageFraming(r, { from: FROM_YARD });
    assert.equal(stageFrameFor(r, f, FROM_YARD, Number.POSITIVE_INFINITY).phase, 'restored');
    assert.deepEqual([...stageFrameFor(r, f, FROM_YARD, Number.POSITIVE_INFINITY).position], [...FROM_YARD.position]);
    const nan = stageFrameFor(r, f, FROM_YARD, Number.NaN);
    assert.equal(nan.phase, 'travel');
    assert.deepEqual([...nan.position], [...FROM_YARD.position]);
    assert.equal(stageFrameFor(r, f, FROM_YARD, -50).phase, 'travel');
  }],
  ['stageBeats carries the presentation’s own beats and seat-09’s audio timeline', () => {
    for (const input of [
      req({ bloodlust: 35 }),
      req({ bloodlust: 90 }),
      req({ school: 'jungen', method: 'zersetzung', bloodlust: undefined }),
      req({ school: 'jungen', method: 'torture', bloodlust: undefined }),
      req({ success: false }),
    ]) {
      const plan = stageBeats(input, { from: FROM_YARD });
      assert.equal(plan.request, input);
      assert.deepEqual(plan.audio, missionSoundTimeline({
        school: input.school,
        method: input.method,
        severity: input.severity,
        success: input.success,
        targetKind: input.victimKind,
        propId: input.propId,
        audience: input.audience,
      }));
      assert.equal(plan.beatNames, missionBeatNames(plan.audio));
      assert.ok(plan.beatNames.length > 0);
      assert.deepEqual(plan.beats, strikeBeats(input.severity, {
        reducedMotion: input.reducedMotion,
        softwareGl: input.softwareGl,
      }));
      const cues = stageAudioCues(plan);
      for (let i = 0; i < cues.length; i += 1) {
        assert.ok(cues[i].atMs <= MISSION_STAGE_HOLD_END_MS, cues[i].beat + ' lands after the hold');
        if (i > 0) assert.ok(cues[i].atMs >= cues[i - 1].atMs);
      }
    }
  }],
  ['stageBeats: Mädchen and Jungen land on their own audio shapes', () => {
    const cut = stageBeats(req({ bloodlust: 90 }), { from: FROM_YARD });
    assert.ok(cut.beatNames.includes('contact'));
    assert.ok(cut.beatNames.includes('sting'));
    const zersetzung = stageBeats(req({ school: 'jungen', method: 'zersetzung', bloodlust: undefined }), { from: FROM_YARD });
    assert.ok(zersetzung.beatNames.includes('whisper'));
    assert.ok(zersetzung.audio.some((c) => c.cue === 'whisper'));
    const torture = stageBeats(req({ school: 'jungen', method: 'torture', bloodlust: undefined }), { from: FROM_YARD });
    assert.ok(torture.beatNames.includes('blow'));
    assert.notEqual(torture.beatNames, zersetzung.beatNames);
    const miss = stageBeats(req({ success: false }), { from: FROM_YARD });
    assert.equal(miss.beatNames, 'riser');
  }],
  ['stageBeats keeps the site of the deed: torture in the asylum cell, zersetzung in the umbra', () => {
    const z = stageBeats(req({ school: 'jungen', method: 'zersetzung', bloodlust: undefined }), { from: FROM_YARD });
    assert.equal(z.framing.siteId, 'jungen_umbra');
    assert.equal(z.framing.establish.target[0], UMBRA.x);
    assert.equal(z.framing.establish.target[2], UMBRA.z);
    const t = stageBeats(req({ school: 'jungen', method: 'torture', bloodlust: undefined }), {
      from: { position: [CELL.x - 5, 1.5, CELL.z + 2], target: [CELL.x, 0.95, CELL.z], fovDeg: 44 },
    });
    assert.equal(t.framing.siteId, 'asylum_cell');
    assert.equal(t.framing.establish.target[0], CELL.x);
    assert.equal(t.framing.establish.target[2], CELL.z);
    assert.ok(isCitadelStageCameraClear(t.framing.establish.position));
    assert.ok(isCitadelStageCameraClear(t.framing.strike.position));
  }],
  ['stageLightingAt dims from the live snapshot and restores it exactly', () => {
    const saved: CitadelStageLightingSnapshot = {
      exposure: 1.18,
      sunIntensity: 2.35,
      hemisphereIntensity: 1.15,
      fogDensity: 0.012,
      fogColorHex: '#0b1220',
      backgroundColorHex: '#0b1220',
      environmentIntensity: 0.8,
      pointLightIntensities: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    };
    for (const school of ['madchen', 'jungen'] as const) {
      const lit = stageLightingAt(saved, school, true);
      assert.equal(lit.sunIntensity, saved.sunIntensity * CITADEL_STAGE_LIGHTING[school].sunScale);
      assert.equal(lit.hemisphereIntensity, saved.hemisphereIntensity * CITADEL_STAGE_LIGHTING[school].hemisphereScale);
      assert.equal(lit.exposure, CITADEL_STAGE_LIGHTING[school].exposure);
      assert.notEqual(lit.fogDensity, saved.fogDensity);
      assert.deepEqual(stageLightingAt(saved, school, false), saved);
      assert.equal(stageLightRig(school), CITADEL_STAGE_LIGHTING[school]);
    }
    const darkMadchen = stageLightingAt(saved, 'madchen', true);
    const darkJungen = stageLightingAt(saved, 'jungen', true);
    assert.notEqual(darkMadchen.sunIntensity, darkJungen.sunIntensity);
  }],
  ['stageQaState reports plain numbers the browser proof can read after restore', () => {
    const r = req({ bloodlust: 90 });
    const f = stageFraming(r, { from: FROM_YARD });
    const targetPos: [number, number, number] = [YARD.x, 0.95, YARD.z];
    const held = stageQaState(stageFrameAt(r, f, FROM_YARD, 1200), targetPos);
    assert.equal(held.phase, 'hold');
    assert.deepEqual(held.pos, [...f.strike.position]);
    assert.deepEqual(held.targetPos, targetPos);
    assert.equal(held.fov, 38);
    const done = stageQaState(stageFrameAt(r, f, FROM_YARD, 2670), targetPos);
    assert.equal(done.phase, 'restored');
    assert.deepEqual(done.pos, [...FROM_YARD.position]);
    assert.deepEqual(done.target, [...FROM_YARD.target]);
    assert.equal(done.fov, FROM_YARD.fovDeg);
    assert.ok(Array.isArray(done.pos) && done.pos.length === 3);
    assert.ok(done.pos.every((n) => typeof n === 'number' && Number.isFinite(n)));
  }],
  ['an explicit citadelStageFraming matches the director’s framing for the same azimuth', () => {
    const r = req();
    const az = citadelStageAzimuth(FROM_YARD.position, { x: YARD.x, z: YARD.z });
    const direct = citadelStageFraming('madchen_yard', { azimuthRad: az, targetHeight: 0.95 });
    assert.deepEqual(stageFraming(r, { from: FROM_YARD }), direct);
  }],
];

test('worldStageDirector.test.ts — 28 cases', async () => {
  const failures: Array<{ caseName: string; error: unknown }> = [];
  for (const [caseName, run] of CASES) {
    try {
      await run();
    } catch (error) {
      failures.push({ caseName, error });
    }
  }
  if (failures.length === 0) return;
  const lines = failures.map(({ caseName, error }) => {
    const message = error instanceof Error ? error.message : String(error);
    return '  - ' + caseName + ': ' + message;
  });
  throw new Error(
    failures.length + ' of ' + CASES.length + ' case(s) failed in ' + 'worldStageDirector.test.ts' + ':\n' + lines.join('\n'),
    { cause: failures.map(({ error }) => error) },
  );
});
