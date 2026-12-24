// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import {
  ActorAnimController,
  buildArticulatedBeast,
  buildArticulatedHumanoid,
} from '../components/scene3d/index';
import {
  OCEAN_MAX_WAVE,
  buildShoreFoamGeometry,
  livingOceanHeight,
} from '../components/world3d/livingAtmosphere';

function range(values: number[]): number {
  return Math.max(...values) - Math.min(...values);
}

function sampleIdle(
  ctrl: ActorAnimController,
  rig: ReturnType<typeof buildArticulatedHumanoid> | ReturnType<typeof buildArticulatedBeast>,
  reducedMotion: boolean,
) {
  const pelvisX: number[] = [];
  const headY: number[] = [];
  const torsoY: number[] = [];
  const tailY: number[] = [];
  for (let i = 0; i < 480; i += 1) {
    ctrl.update(0.06, i * 0.06, reducedMotion);
    pelvisX.push(rig.parts.pelvis.position.x);
    headY.push(rig.parts.head.rotation.y);
    torsoY.push(rig.parts.torso.rotation.y);
    if (rig.parts.tail) tailY.push(rig.parts.tail.rotation.y);
  }
  return { pelvisX, headY, torsoY, tailY };
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['the living ocean is a bounded, time-varying swell that never leaves its crest envelope', () => {
  let min = Infinity;
  let max = -Infinity;
  for (let t = 0; t < 28; t += 0.73) {
    for (let x = -20; x <= 20; x += 1.77) {
      for (let z = -20; z <= 20; z += 2.03) {
        const h = livingOceanHeight(x, z, t);
        assert.ok(Number.isFinite(h), 'wave height must be finite');
        min = Math.min(min, h);
        max = Math.max(max, h);
      }
    }
  }
  assert.ok(max <= OCEAN_MAX_WAVE + 1e-12, 'crest never exceeds the declared 0.07 m envelope');
  assert.ok(min >= -OCEAN_MAX_WAVE - 1e-12, 'trough never exceeds the declared envelope');
  assert.ok(max - min > 0.1, 'sampled ocean has visible troughs and crests');
  assert.ok(Math.abs(livingOceanHeight(0.2, -1.6, 0) - livingOceanHeight(0.2, -1.6, 6)) > 0.025);
  assert.ok(Math.abs(livingOceanHeight(0.2, -1.6, 2) - livingOceanHeight(3.2, -1.6, 2)) > 0.01);
}],
  ['foam ribbons form a closed annulus with radial UVs and no missing quads', () => {
  const segments = 64;
  const tiles = 5;
  const geometry = buildShoreFoamGeometry(7.66, 8.05, segments, tiles);
  const position = geometry.getAttribute('position');
  const uv = geometry.getAttribute('uv');
  assert.equal(position.count, (segments + 1) * 2);
  assert.equal(uv.count, position.count);
  assert.equal(geometry.index?.count, segments * 6);
  assert.equal(uv.getX(position.count - 2), tiles, 'u wraps around the entire shore');
  assert.equal(uv.getX(position.count - 1), tiles);
  assert.ok(Math.abs(position.getX(0) - position.getX(position.count - 2)) < 1e-12, 'the ring closes without a seam');
  assert.ok(Math.abs(position.getZ(0) - position.getZ(position.count - 2)) < 1e-12);
  for (let i = 0; i < position.count; i += 1) {
    const r = Math.hypot(position.getX(i), position.getZ(i));
    assert.ok(r >= 7.659 && r <= 8.051);
    assert.ok(Number.isFinite(geometry.getAttribute('normal').getY(i)));
  }
  assert.equal(uv.getY(0), 0);
  assert.equal(uv.getY(1), 1);
  geometry.dispose();
}],
  ['human and beast idles now carry weight shift, look-around and richer secondary motion', () => {
  const human = buildArticulatedHumanoid({ archetype: 'sovereign' });
  const humanCtrl = new ActorAnimController(human, { phaseOffset: 0 });
  humanCtrl.setState('idle');
  const humanNormal = sampleIdle(humanCtrl, human, false);
  assert.ok(range(humanNormal.pelvisX) > 0.015, 'weight shifts across the hips');
  assert.ok(range(humanNormal.headY) > 0.08, 'idle gaze travels across the crowd');
  assert.ok(range(humanNormal.torsoY) > 0.02, 'the shoulder line answers the glance');
  assert.ok(range(humanNormal.pelvisX) > 0, 'pelvis movement exists');
  humanCtrl.dispose();
  human.dispose();

  const reducedHuman = buildArticulatedHumanoid({ archetype: 'sovereign' });
  const reducedCtrl = new ActorAnimController(reducedHuman, { phaseOffset: 0 });
  reducedCtrl.setState('idle');
  const humanReduced = sampleIdle(reducedCtrl, reducedHuman, true);
  assert.ok(range(humanReduced.pelvisX) > 0, 'reduced motion still has a restrained idle');
  assert.ok(range(humanReduced.pelvisX) < range(humanNormal.pelvisX) * 0.5);
  assert.ok(range(humanReduced.headY) < range(humanNormal.headY) * 0.5);
  reducedCtrl.dispose();
  reducedHuman.dispose();

  const beast = buildArticulatedBeast({ archetype: 'arena_lion' });
  const beastCtrl = new ActorAnimController(beast, { phaseOffset: 0 });
  beastCtrl.setState('idle');
  const beastNormal = sampleIdle(beastCtrl, beast, false);
  assert.ok(range(beastNormal.headY) > 0.1, 'lion scans the amphitheatre');
  assert.ok(range(beastNormal.tailY) > 0.25, 'tail swishes through two frequencies');
  beastCtrl.dispose();
  beast.dispose();
}],
  ['world motion layer is wired to every update path and keeps reduced-motion scaling', () => {
  const root = process.cwd();
  const atmosphere = readFileSync(join(root, 'src/components/world3d/livingAtmosphere.ts'), 'utf8');
  const animator = readFileSync(join(root, 'src/components/scene3d/actorAnimator.ts'), 'utf8');
  const view = readFileSync(join(root, 'src/components/ImperiumWorld3DView.tsx'), 'utf8');
  assert.ok(atmosphere.includes("data-atmosphere-sea-motion', '1'"));
  assert.ok(atmosphere.includes("data-atmosphere-foam-ribbons'"));
  assert.ok(atmosphere.includes('updateSeaSurface(t)'));
  assert.ok(animator.includes('const lookSweep ='));
  assert.ok(animator.includes('tgt.pelvisX = 0.016 * s * weightShift * motionAmp'));
  assert.ok(animator.includes('tgt.tailRx = 0.035 * Math.sin(t * 0.85 + 1.1) * motionAmp'));
  assert.ok(view.includes('const ambientPulseLights'));
  assert.ok(view.includes('ambientPulseLights.push({ light: brazierLight'));
  assert.ok(view.includes('banner.rotation.x = ('));
  assert.ok(view.includes('const livingMood = reducedMotion ? 0.2 : 1;'));
  assert.ok(view.includes("container.setAttribute('data-living-world-motion', 'ocean+citizens+lamps+wind')"));
  assert.ok(view.includes("container.removeAttribute('data-living-world-motion')"));
}],
];




test('livingWorldMotion.test.ts — 4 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'livingWorldMotion.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
