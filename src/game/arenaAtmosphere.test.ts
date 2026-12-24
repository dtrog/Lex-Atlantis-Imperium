// @consolidated-by scripts/consolidate-tests.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from 'three';
import {
  buildArenaStadium,
  crowdFlashIntensity,
  sandMoteMotionScale,
  CROWD_FLASH_COUNT,
  CROWD_FLASH_COUNT_LOW_FIDELITY,
  SAND_MOTE_COUNT,
  SAND_MOTE_COUNT_LOW_FIDELITY,
} from '../components/scene3d/arenaEnvironment';

function positionsOf(object: THREE.Object3D | undefined): Float32Array {
  assert.ok(object instanceof THREE.Points, 'expected a THREE.Points layer');
  return (object.geometry.getAttribute('position') as THREE.BufferAttribute).array as Float32Array;
}

function colorsOf(object: THREE.Object3D | undefined): Float32Array {
  assert.ok(object instanceof THREE.Points, 'expected a THREE.Points layer');
  const attr = object.geometry.getAttribute('color') as THREE.BufferAttribute | undefined;
  assert.ok(attr, 'expected a color attribute');
  return attr.array as Float32Array;
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['crowdFlashIntensity is a bounded pure envelope that strengthens with crowd fervor', () => {
  // Outside the flash window => exactly zero, regardless of phase wrap.
  for (const cycle of [0.3, 0.7, 1.3, 2.9, 0.099]) {
    assert.equal(crowdFlashIntensity(cycle, 0.2), 0);
  }
  // Higher fervor widens the window (longer flash) and brightens the peak.
  assert.ok(crowdFlashIntensity(0.09, 0.95) > 0, 'high fervor flashes longer');
  assert.equal(crowdFlashIntensity(0.09, 0.1), 0, 'low fervor flash is brief');
  assert.ok(
    crowdFlashIntensity(0.01, 0.9) > crowdFlashIntensity(0.01, 0.1),
    'peak brightness scales with fervor',
  );
  // Cycle wrapping and decay shape.
  assert.ok(Math.abs(crowdFlashIntensity(0.01, 0.8) - crowdFlashIntensity(1.01, 0.8)) < 1e-12);
  assert.ok(crowdFlashIntensity(0.01, 0.8) > crowdFlashIntensity(0.06, 0.8), 'flash decays over its window');
  // Reduced motion dims/shortens the flash.
  assert.ok(crowdFlashIntensity(0.01, 0.8, true) < crowdFlashIntensity(0.01, 0.8, false));
  // Always finite and bounded in [0, 1], even with garbage input.
  for (const [cycle, fervor] of [
    [Number.NaN, 0.5],
    [Number.POSITIVE_INFINITY, 0.5],
    [0.01, Number.NaN],
    [0.01, Number.POSITIVE_INFINITY],
    [0.01, -3],
    [0.01, 4],
    [-0.01, 0.5],
  ] as Array<[number, number]>) {
    const value = crowdFlashIntensity(cycle, fervor);
    assert.ok(Number.isFinite(value), `finite for ${cycle}/${fervor}`);
    assert.ok(value >= 0 && value <= 1, `bounded for ${cycle}/${fervor}: ${value}`);
  }
  // Pure: repeated calls return identical values.
  assert.equal(crowdFlashIntensity(0.02, 0.6), crowdFlashIntensity(0.02, 0.6));
  // Reduced-motion motive rate is slower.
  assert.ok(sandMoteMotionScale(true) > 0 && sandMoteMotionScale(true) < sandMoteMotionScale(false));
  assert.equal(sandMoteMotionScale(false), 1);
}],
  ['stadium adds bounded camera-flash and sand-mote layers (full and low fidelity) without disposables leaks', () => {
  // --- Full fidelity ---
  const fullScene = new THREE.Scene();
  const full = buildArenaStadium(fullScene, { crowdFervor: 0.7 });
  const flashes = full.root.getObjectByName('arena_crowd_flashes');
  const motes = full.root.getObjectByName('arena_sand_motes');
  assert.ok(flashes instanceof THREE.Points);
  assert.ok(motes instanceof THREE.Points);
  const arms = full.root.getObjectByName('arena_crowd_arms');
  assert.ok(arms instanceof THREE.InstancedMesh, 'the stadium carries the crowd-arms instanced layer');

  const fullFlashPositions = positionsOf(flashes);
  assert.equal(fullFlashPositions.length / 3, CROWD_FLASH_COUNT);
  assert.equal(CROWD_FLASH_COUNT, 24);
  const fullMotePositions = positionsOf(motes);
  assert.equal(fullMotePositions.length / 3, SAND_MOTE_COUNT);
  assert.equal(SAND_MOTE_COUNT, 64);

  // Additive, unlit, non-depth-writing materials; no new THREE.Light.
  const flashMat = (flashes as THREE.Points).material as THREE.PointsMaterial;
  const moteMat = (motes as THREE.Points).material as THREE.PointsMaterial;
  assert.equal(flashMat.blending, THREE.AdditiveBlending);
  assert.equal(moteMat.blending, THREE.AdditiveBlending);
  assert.equal(flashMat.transparent, true);
  assert.equal(flashMat.depthWrite, false);
  assert.equal(moteMat.depthWrite, false);
  assert.equal(flashMat.vertexColors, true);
  const lightCountBefore = full.root.children.filter((c) => (c as THREE.Light).isLight).length;
  assert.ok(lightCountBefore <= 4, 'atmosphere layers must not add lights');
  assert.equal(full.root.children.filter((c) => c instanceof THREE.Light).length, lightCountBefore);

  // Flashes sit among the crowd (outside the sand), motes hover above the sand.
  for (let i = 0; i < CROWD_FLASH_COUNT; i++) {
    const x = fullFlashPositions[i * 3];
    const y = fullFlashPositions[i * 3 + 1];
    const z = fullFlashPositions[i * 3 + 2];
    assert.ok(Math.hypot(x, z) > 10, 'flash samples a seat in the stands');
    assert.ok(y > 1.5 && y < 8, `flash at stand height, got ${y}`);
  }
  for (let i = 0; i < SAND_MOTE_COUNT; i++) {
    const x = fullMotePositions[i * 3];
    const y = fullMotePositions[i * 3 + 1];
    const z = fullMotePositions[i * 3 + 2];
    assert.ok(Math.hypot(x, z) < 9.6, 'mote drifts above the sand');
    assert.ok(y > 0 && y < 3, 'mote stays low above the sand');
  }

  // Deterministic seeding: a second identical build has the same flash/mote layout.
  const twinScene = new THREE.Scene();
  const twin = buildArenaStadium(twinScene, { crowdFervor: 0.7 });
  assert.deepEqual(
    Array.from(positionsOf(twin.root.getObjectByName('arena_crowd_flashes'))),
    Array.from(fullFlashPositions),
    'flash seats are deterministically sampled',
  );
  assert.deepEqual(
    Array.from(positionsOf(twin.root.getObjectByName('arena_sand_motes'))),
    Array.from(fullMotePositions),
  );
  twin.dispose();

  // Fervor drives flash frequency and brightness via the existing setter.
  const beforeChildCount = full.root.children.length;
  const beforeGeometryId = (flashes as THREE.Points).geometry.id;
  const beforeMaterialId = flashMat.id;
  let anyBrightAtLow = 0;
  full.setCrowdFervor(0.05);
  for (let i = 0; i < 400; i++) {
    full.update(0.016, i * 0.016);
    const colors = colorsOf(flashes);
    for (let k = 0; k < colors.length; k++) anyBrightAtLow = Math.max(anyBrightAtLow, colors[k]);
  }
  let anyBrightAtHigh = 0;
  full.setCrowdFervor(1);
  for (let i = 0; i < 400; i++) {
    full.update(0.016, 6.4 + i * 0.016);
    const colors = colorsOf(flashes);
    for (let k = 0; k < colors.length; k++) anyBrightAtHigh = Math.max(anyBrightAtHigh, colors[k]);
  }
  assert.ok(anyBrightAtHigh > 0, 'camera flashes fire at high fervor');
  assert.ok(anyBrightAtLow > 0, 'camera flashes still fire occasionally at low fervor');
  assert.ok(anyBrightAtHigh >= anyBrightAtLow, 'higher fervor flashes at least as bright');
  assert.equal(full.root.children.length, beforeChildCount, 'update allocates no new root objects');
  assert.equal((flashes as THREE.Points).geometry.id, beforeGeometryId, 'no per-frame geometry replacement');
  assert.equal((flashMat as THREE.PointsMaterial).id, beforeMaterialId, 'no per-frame material replacement');
  {
    const colors = colorsOf(flashes);
    for (let i = 0; i < colors.length; i++) {
      assert.ok(Number.isFinite(colors[i]) && colors[i] >= 0 && colors[i] <= 1.001);
    }
  }

  // Motes drift; reducedMotion drifts slower.
  const referenceMotePositions = positionsOf(motes).slice();
  const driftScene = new THREE.Scene();
  const drifting = buildArenaStadium(driftScene, { reducedMotion: false });
  const reducedScene = new THREE.Scene();
  const reduced = buildArenaStadium(reducedScene, { reducedMotion: true });
  const driftMotes = drifting.root.getObjectByName('arena_sand_motes');
  const reducedMotes = reduced.root.getObjectByName('arena_sand_motes');
  const driftStart = positionsOf(driftMotes).slice();
  const reducedStart = positionsOf(reducedMotes).slice();
  drifting.update(0.016, 2.0);
  reduced.update(0.016, 2.0);
  const driftNow = positionsOf(driftMotes);
  const reducedNow = positionsOf(reducedMotes);
  let driftTotal = 0;
  let reducedTotal = 0;
  for (let i = 0; i < driftNow.length; i += 3) {
    driftTotal += Math.abs(driftNow[i] - driftStart[i]) + Math.abs(driftNow[i + 2] - driftStart[i + 2]);
    reducedTotal += Math.abs(reducedNow[i] - reducedStart[i]) + Math.abs(reducedNow[i + 2] - reducedStart[i + 2]);
  }
  assert.ok(driftTotal > 0, 'sand motes drift over time');
  assert.ok(reducedTotal > 0, 'reduced motion still drifts, just slower');
  assert.ok(reducedTotal < driftTotal, `reduced motion drift ${reducedTotal} < normal ${driftTotal}`);
  // Other points (motes) are untouched by camera flash logic.
  assert.ok(referenceMotePositions.length > 0);

  // --- Low fidelity: half counts, no extra draw-call explosion ---
  const lowScene = new THREE.Scene();
  const low = buildArenaStadium(lowScene, { lowFidelity: true });
  const lowFlashes = low.root.getObjectByName('arena_crowd_flashes');
  const lowMotes = low.root.getObjectByName('arena_sand_motes');
  assert.ok(lowFlashes instanceof THREE.Points);
  assert.ok(lowMotes instanceof THREE.Points);
  assert.equal(positionsOf(lowFlashes).length / 3, CROWD_FLASH_COUNT_LOW_FIDELITY);
  assert.equal(CROWD_FLASH_COUNT_LOW_FIDELITY, 12);
  assert.equal(positionsOf(lowMotes).length / 3, SAND_MOTE_COUNT_LOW_FIDELITY);
  assert.equal(SAND_MOTE_COUNT_LOW_FIDELITY, 32);
  assert.equal(low.root.children.filter((c) => c instanceof THREE.Points).length >= 2, true);
  low.update(0.016, 1);
  for (const child of low.root.children) {
    if (child instanceof THREE.Points) {
      const arr = (child.geometry.getAttribute('position') as THREE.BufferAttribute).array as Float32Array;
      for (let i = 0; i < arr.length; i++) assert.ok(Number.isFinite(arr[i]));
    }
  }
  low.dispose();

  // --- Disposal: layers removed, geometry/material released, update/post-dispose safe ---
  const moteGeometry = (motes as THREE.Points).geometry;
  const flashGeometry = (flashes as THREE.Points).geometry;
  let moteGeoDisposed = 0;
  let flashGeoDisposed = 0;
  const origMoteDispose = moteGeometry.dispose.bind(moteGeometry);
  moteGeometry.dispose = () => {
    moteGeoDisposed++;
    origMoteDispose();
  };
  const origFlashDispose = flashGeometry.dispose.bind(flashGeometry);
  flashGeometry.dispose = () => {
    flashGeoDisposed++;
    origFlashDispose();
  };
  full.dispose();
  full.dispose();
  assert.equal(fullScene.children.length, 0);
  assert.equal(full.root.parent, null);
  assert.equal(moteGeoDisposed, 1, 'sand mote geometry disposed exactly once');
  assert.equal(flashGeoDisposed, 1, 'camera flash geometry disposed exactly once');
  assert.equal(
    fullScene.getObjectByName('arena_crowd_flashes'),
    undefined,
    'the disposed arena root is detached from the scene (layers are no longer reachable)'
  );
  assert.equal(
    fullScene.getObjectByName('arena_crowd_arms'),
    undefined,
    'the crowd-arms layer is detached on dispose'
  );
  // Post-dispose calls are inert.
  full.update(0.016, 1);
  full.setCrowdFervor(1);
  full.triggerVictoryPulse();
  assert.equal(typeof full.triggerLaurelShower, 'function', 'the stadium handle exposes the laurel shower trigger');
  full.triggerLaurelShower?.();
  assert.equal(fullScene.children.length, 0);

  drifting.dispose();
  reduced.dispose();
  assert.equal(driftScene.children.length, 0);
  assert.equal(reducedScene.children.length, 0);
}],
  ['arena ritual-level wiring dims the seal and rune hoops in the clean theatre and clears them for the fatality', async () => {
  const env = await readFile(new URL('../components/scene3d/arenaEnvironment.ts', import.meta.url), 'utf8');
  const ui = await readFile(new URL('../components/CombatArena3D.tsx', import.meta.url), 'utf8');
  assert.match(env, /setRitualLevel\?\(level: number\): void;/, 'the stadium handle exposes the ritual control');
  assert.match(env, /ring\.pivot\.visible = ritualLevel > 0\.004;/, 'floating rings hidden at zero');
  assert.match(env, /holoRingMat\.opacity = \(0\.74 \+ Math\.sin\(elapsed \* 1\.4\) \* 0\.05 \+ pulse \* 0\.16\) \* ritualLevel;/, 'ring opacity is gated');
  assert.match(env, /sealMesh\.visible = ritualLevel > 0\.004;/, 'sand seal hidden at zero');
  assert.match(env, /sealMat\.opacity = \(0\.76 \+ Math\.sin\(elapsed \* 1\.25\) \* 0\.05 \+ pulse \* 0\.16\) \* ritualLevel;/, 'seal opacity is gated');
  assert.ok(ui.includes('setRitualLevel?.(level)'), 'the combat scene calls the stadium ritual control');
  assert.ok(ui.includes('fatalityCine ? 0 : arenaTheatre && !battleIntelOpen ? 0.08 : 1'), 'zero during the kill; 8% for the clean show; full when HUD or tactical');
  assert.ok(ui.includes("containerRef.current?.setAttribute('data-arena-ritual-level', String(level));"), 'the chosen level is observable for the E2E proof');
  assert.ok(ui.includes('fatalityCine, arenaTheatre, battleIntelOpen, loadEpoch'), 'effect re-applies when the cinematic or show chrome changes');
}],
  ['the clean fight theatre hides in-world nameplates and selection discs, then restores them outside the clean show', async () => {
  const ui = await readFile(new URL('../components/CombatArena3D.tsx', import.meta.url), 'utf8');
  assert.ok(ui.includes('const theatreMarkersHiddenRef = useRef(false);'), 'the marker visibility state is tracked');
  assert.ok(ui.includes('if (arenaTheatreCleanRef.current) {\n          for (const marker of actor.markers) marker.visible = false;'), 'clean theatre suppresses sprite markers');
  assert.ok(ui.includes("container.setAttribute('data-arena-inworld-markers', 'hidden');"), 'the hidden state is observable in the browser proof');
  assert.ok(ui.includes('for (const marker of actor.markers) marker.visible = true;'), 'opening the HUD restores the marker affordances');
  assert.ok(ui.includes("'data-arena-inworld-markers',"), 'the diagnostic attribute is part of effect cleanup');
}],
];





test('arenaAtmosphere.test.ts — 4 cases', async () => {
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
    return "  - " + caseName + ": " + message;
  });
  throw new Error(
    failures.length + " of " + CASES.length + " case(s) failed in " + 'arenaAtmosphere.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
