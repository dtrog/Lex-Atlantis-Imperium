import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  VERDICT_CAMERA,
  VERDICT_LINEUP,
  describeVerdictCameraStage,
  horizontalFrameFraction,
  measureVerdictCamera,
  planVerdictCamera,
  topFrustumClearanceDeg,
  verdictCameraPlanWithinLimits,
  verdictLineupOffsets,
} from './arenaVerdictCamera';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

test('clearance definition reproduces the pre-wave-two audit: old verdict shots had the horizon above the frame', () => {
  // Pre-wave-two establish: fov 36, eye 2.25 m, target 1.05 m, offset 4.15 m side + 0.65 m along dir.
  const oldEstablish = topFrustumClearanceDeg(36, 2.25 - 1.05, Math.hypot(4.15, 0.65));
  // Pre-wave-two strike push-in: fov 33, eye 2.0 m, target 1.01 m, 3.15 m side + 0.42 m along dir.
  const oldStrike = topFrustumClearanceDeg(33, 2.0 - 1.01, Math.hypot(3.15, 0.42));
  assert.ok(Math.abs(oldEstablish - 2.05) < 0.06, `old establish top edge was +2.05°, got ${oldEstablish.toFixed(2)}`);
  assert.ok(Math.abs(oldStrike - -0.80) < 0.07, `old strike top edge was −0.80°, got ${oldStrike.toFixed(2)}`);
  assert.ok(oldEstablish < VERDICT_CAMERA.minEstablishClearanceDeg && oldStrike < VERDICT_CAMERA.minStrikeClearanceDeg,
    'the audited shots fail the new clearance floors, as the review found');
});

test('live three-opponent card: the verdict camera puts the cavea in frame at wind-up and blow', () => {
  // The humiliation e2e card dresses three fallen opponents → lineupSpread 2.
  for (const [midX, midZ, dirX, dirZ, sideX, sideZ, label] of [
    [0, 0, 0, 1, 1, 0, 'centre pair'],
    [3.2, -2.4, 0.866, -0.5, 0.5, 0.866, 'off-centre pair'],
    [2.0, 0.0, 0, 1, 0.94, 0.34, 'pair with the preferred side toward the wall'],
  ] as const) {
    const plan = planVerdictCamera({ midX, midZ, dirX, dirZ, sideX, sideZ, midHeight: 1.05, lineupSpread: 2, aspect: 16 / 9 });
    assert.ok(verdictCameraPlanWithinLimits(plan), `${label}: plan within limits`);
    assert.ok(plan.establish.horizontalRadius <= VERDICT_CAMERA.maxHorizontalRadius + 1e-6, `${label}: establish lens on the sand`);
    assert.ok(plan.strike.horizontalRadius <= VERDICT_CAMERA.maxHorizontalRadius + 1e-6, `${label}: strike lens on the sand`);
    assert.ok(plan.establish.topFrustumClearanceDeg >= 14, `${label}: establish clearance ${plan.establish.topFrustumClearanceDeg.toFixed(2)}° ≥ 14°`);
    assert.ok(plan.strike.topFrustumClearanceDeg >= 4, `${label}: strike clearance ${plan.strike.topFrustumClearanceDeg.toFixed(2)}° ≥ 4°`);
    assert.ok(plan.pathMinClearanceDeg >= 4, `${label}: lerp path never dips below 4° (${plan.pathMinClearanceDeg.toFixed(2)}°)`);
    assert.ok(plan.strike.horizontalDistance < plan.establish.horizontalDistance, `${label}: the strike shot is a real push-in`);
    assert.ok(plan.establish.worstActorFrameFraction <= VERDICT_CAMERA.frameShare + 1e-6, `${label}: all four actors inside the establish frame`);
    assert.ok(plan.strike.worstActorFrameFraction <= VERDICT_CAMERA.frameShare + 1e-6, `${label}: all four actors inside the strike frame`);
  }
  // The nominal centre card, pinned so a tuning regression shows up in the diff.
  const nominal = planVerdictCamera({ midX: 0, midZ: 0, dirX: 0, dirZ: 1, sideX: 1, sideZ: 0, midHeight: 1.05, lineupSpread: 2, aspect: 16 / 9 });
  assert.ok(nominal.establish.topFrustumClearanceDeg >= 17, `nominal establish clearance ${nominal.establish.topFrustumClearanceDeg.toFixed(2)}°`);
  assert.ok(nominal.strike.topFrustumClearanceDeg >= 14, `nominal strike clearance ${nominal.strike.topFrustumClearanceDeg.toFixed(2)}°`);
  assert.ok(nominal.establish.pos.y < 1.7 && nominal.strike.pos.y < nominal.establish.pos.y, 'the lens sits at chest height and drops into the blow');
  assert.ok(nominal.establish.fovDeg > 40 && nominal.strike.fovDeg < 40, 'wide establish, tighter strike lens');
});

test('radius, clearance and framing hold over the whole arena: any mid, any heading, any line-up, 16:9 / 4:3 / 1:1', () => {
  let worstRadius = 0;
  let worstEstablish = Infinity;
  let worstStrike = Infinity;
  let worstPath = Infinity;
  let worstFrame = 0;
  let checked = 0;
  for (const aspect of [16 / 9, 4 / 3, 1.0]) {
    for (const spread of [0, 1, 2, 3, 4, 5, 6]) {
      for (let r = 0; r <= 8.5 + 1e-9; r += 0.5) {
        for (let k = 0; k < 12; k += 1) {
          const theta = (k / 12) * Math.PI * 2;
          const dirX = Math.cos(theta);
          const dirZ = Math.sin(theta);
          for (const sign of [1, -1]) {
            const plan = planVerdictCamera({
              midX: Math.cos(theta * 1.7) * r,
              midZ: Math.sin(theta * 1.7) * r,
              dirX,
              dirZ,
              sideX: -dirZ * sign,
              sideZ: dirX * sign,
              midHeight: sign > 0 ? 1.05 : 0.95,
              lineupSpread: spread,
              aspect,
            });
            checked += 1;
            worstRadius = Math.max(worstRadius, plan.establish.horizontalRadius, plan.strike.horizontalRadius);
            worstEstablish = Math.min(worstEstablish, plan.establish.topFrustumClearanceDeg);
            worstStrike = Math.min(worstStrike, plan.strike.topFrustumClearanceDeg);
            worstPath = Math.min(worstPath, plan.pathMinClearanceDeg);
            worstFrame = Math.max(worstFrame, plan.establish.worstActorFrameFraction, plan.strike.worstActorFrameFraction);
            assert.ok(verdictCameraPlanWithinLimits(plan), `plan outside limits: aspect ${aspect} spread ${spread} r ${r} k ${k} sign ${sign}: ${JSON.stringify({ e: plan.establish, s: plan.strike })}`);
          }
        }
      }
    }
  }
  assert.ok(checked > 5000, `swept ${checked} camera plans`);
  assert.ok(worstRadius <= VERDICT_CAMERA.maxHorizontalRadius + 1e-6, `worst lens radius ${worstRadius} ≤ 8.6 m`);
  assert.ok(worstEstablish >= VERDICT_CAMERA.minEstablishClearanceDeg, `worst establish clearance ${worstEstablish.toFixed(2)}° ≥ 14°`);
  assert.ok(worstStrike >= VERDICT_CAMERA.minStrikeClearanceDeg, `worst strike clearance ${worstStrike.toFixed(2)}° ≥ 4°`);
  assert.ok(worstPath >= VERDICT_CAMERA.minStrikeClearanceDeg, `worst lerp clearance ${worstPath.toFixed(2)}° ≥ 4°`);
  assert.ok(worstFrame <= VERDICT_CAMERA.frameShare + 1e-6, `worst actor torso corner at ${worstFrame.toFixed(3)} ≤ 0.92 of the half-width`);
  console.log(`[verdict camera sweep] ${checked} plans · worst radius ${worstRadius.toFixed(3)} m · worst establish ${worstEstablish.toFixed(2)}° · worst strike ${worstStrike.toFixed(2)}° · worst path ${worstPath.toFixed(2)}° · worst frame ${worstFrame.toFixed(3)}`);
});

test('single-victim slay keeps the bowl in view and still pushes in', () => {
  const plan = planVerdictCamera({ midX: 0, midZ: 0, dirX: 1, dirZ: 0, sideX: 0, sideZ: 1, midHeight: 1.05, lineupSpread: 0, aspect: 16 / 9 });
  assert.equal(plan.establish.horizontalDistance, 5.6);
  assert.equal(plan.strike.horizontalDistance, 3.9);
  assert.ok(plan.establish.topFrustumClearanceDeg >= 16.5, `single-victim establish clearance ${plan.establish.topFrustumClearanceDeg.toFixed(2)}°`);
  assert.ok(plan.strike.topFrustumClearanceDeg >= 13, `single-victim strike clearance ${plan.strike.topFrustumClearanceDeg.toFixed(2)}°`);
  assert.ok(plan.establish.pos.y === 1.55 && plan.strike.pos.y === 1.31, 'eye lines: 1.55 m at wind-up, 1.31 m at the blow');
  // Beast victim (shorter target): the lens rides down with it and clearance is unchanged.
  const beast = planVerdictCamera({ midX: 0, midZ: 0, dirX: 1, dirZ: 0, sideX: 0, sideZ: 1, midHeight: 0.95, lineupSpread: 0, aspect: 16 / 9 });
  assert.ok(Math.abs(beast.establish.topFrustumClearanceDeg - plan.establish.topFrustumClearanceDeg) < 1e-9, 'clearance is independent of victim height');
  assert.ok(beast.establish.pos.y < plan.establish.pos.y, 'lens follows a beast target down');
});

test('a pair at the wall swings the lens toward the arena centre instead of leaving the sand', () => {
  // mid 7 m out, preferred side pointing straight at the wall: the old 4.15 m offset would sit at 11.15 m — inside the cavea.
  const wall = planVerdictCamera({ midX: 7, midZ: 0, dirX: 0, dirZ: 1, sideX: 1, sideZ: 0, midHeight: 1.05, lineupSpread: 0, aspect: 16 / 9 });
  assert.ok(wall.establish.rotatedInwardDeg > 60, `establish offset swung ${wall.establish.rotatedInwardDeg.toFixed(1)}° inward`);
  assert.ok(wall.establish.horizontalRadius <= VERDICT_CAMERA.maxHorizontalRadius + 1e-6, 'establish lens still on the sand');
  assert.ok(wall.strike.horizontalRadius <= VERDICT_CAMERA.maxHorizontalRadius + 1e-6, 'strike lens still on the sand');
  assert.ok(Math.abs(wall.establish.horizontalDistance - 5.6) < 1e-6, 'the swing keeps the planned distance');
  // A centred pair needs no swing at all.
  const centre = planVerdictCamera({ midX: 0, midZ: 0, dirX: 0, dirZ: 1, sideX: 1, sideZ: 0, midHeight: 1.05, lineupSpread: 0, aspect: 16 / 9 });
  assert.equal(centre.establish.rotatedInwardDeg, 0);
  assert.equal(centre.strike.rotatedInwardDeg, 0);
});

test('the bowl constants agree with the shipped arena: sand radius 9.6 m, first tier 10.85 m', async () => {
  const env = await readFile(path.join(REPO_ROOT, 'src/components/scene3d/arenaEnvironment.ts'), 'utf8');
  const sand = /const SAND_RADIUS = ([0-9.]+);/.exec(env);
  assert.ok(sand, 'SAND_RADIUS found in arenaEnvironment.ts');
  assert.equal(Number(sand[1]), 9.6);
  assert.equal(VERDICT_CAMERA.maxHorizontalRadius, Number(sand[1]) - 1.0, 'lens limit is SAND_RADIUS − 1.0 m');
  const tier = /const tierRadius = ([0-9.]+) \+ tier \* TIER_DEPTH;/.exec(env);
  assert.ok(tier, 'first seat tier radius found in arenaEnvironment.ts');
  assert.ok(VERDICT_CAMERA.maxHorizontalRadius + 1.0 <= Number(tier[1]), 'the lens stays at least 2 m inside the first seat ring');
});

test('measureVerdictCamera + describeVerdictCameraStage report the live numbers in a DOM-safe form', () => {
  const pos = { x: 6.99, y: 1.55, z: 0 };
  const target = { x: 0, y: 1.05, z: 0 };
  const m = measureVerdictCamera(pos, target, 44);
  assert.ok(Math.abs(m.horizontalRadius - 6.99) < 1e-9);
  assert.ok(Math.abs(m.topFrustumClearanceDeg - topFrustumClearanceDeg(44, 0.5, 6.99)) < 1e-9);
  const raw = describeVerdictCameraStage('wind-up', pos, target, 44);
  const parsed = JSON.parse(raw);
  assert.deepEqual(Object.keys(parsed).sort(), ['clearanceDeg', 'fov', 'radius', 'stage']);
  assert.equal(parsed.stage, 'wind-up');
  assert.equal(parsed.radius, 6.99);
  assert.equal(parsed.fov, 44);
  assert.ok(parsed.clearanceDeg > 14);
  // frame fraction: a point on the view axis is 0, a point at the horizontal edge is 1.
  assert.equal(horizontalFrameFraction(pos, target, 44, 16 / 9, 0, 0), 0);
  const halfW = 6.99 * Math.tan((44 / 2) * Math.PI / 180) * (16 / 9);
  assert.ok(Math.abs(horizontalFrameFraction(pos, target, 44, 16 / 9, 0, halfW) - 1) < 1e-9);
});

test('line-up offsets mirror the component: attacker −halfSpan, victims 1.6 m then 1.55 m apart', () => {
  assert.deepEqual(verdictLineupOffsets(0), [-0.8, 0.8]);
  const three = verdictLineupOffsets(2);
  assert.deepEqual(three, [-2.35, -0.75, 0.8, 2.35]);
  assert.equal(three.length, 4);
  for (let s = 1; s <= 5; s += 1) {
    const o = verdictLineupOffsets(s);
    assert.equal(o.length, s + 2);
    assert.ok(Math.abs(o[0] + o[o.length - 1]) < 1e-9, 'line-up is centred on mid');
    assert.ok(Math.abs((o[1] - o[0]) - VERDICT_LINEUP.attackerLead) < 1e-9, 'first victim sits 1.6 m from the attacker');
    for (let i = 2; i < o.length; i += 1) assert.ok(Math.abs((o[i] - o[i - 1]) - VERDICT_LINEUP.victimSpacing) < 1e-9, 'victims 1.55 m apart');
  }
});

test('source wiring: both verdict branches use the planned camera and the t9 crowd reaction survives', async () => {
  const src = await readFile(path.join(REPO_ROOT, 'src/components/CombatArena3D.tsx'), 'utf8');
  assert.match(src, /from '\.\.\/game\/arenaVerdictCamera'/);
  assert.match(src, /const verdictCam = planVerdictCamera\(\{/);
  assert.match(src, /dirX: dir\.x,[\s\S]{0,80}dirZ: dir\.z,/);
  assert.match(src, /aspect: ctx\.camera\.aspect,/);
  assert.match(src, /ctx\.camera\.fov = verdictCam\.establish\.fovDeg;/);
  assert.match(src, /ctx\.desiredFov = verdictCam\.establish\.fovDeg;/);
  assert.equal((src.match(/ctx\.desiredFov = verdictCam\.strike\.fovDeg;/g) ?? []).length, 2, 'humiliation and fatality both push in to the planned strike shot');
  assert.equal((src.match(/ctx\.desiredCamPos\.copy\(strikePos\);/g) ?? []).length, 2);
  assert.equal((src.match(/ctx\.desiredTarget\.copy\(strikeTarget\);/g) ?? []).length, 2);
  // Old hard-coded verdict framing is gone.
  assert.doesNotMatch(src, /addScaledVector\(side, 4\.15/, 'old establish offset removed');
  assert.doesNotMatch(src, /pushCam/, 'old push-in distance removed');
  assert.doesNotMatch(src, /desiredFov = 33;/, 'old fov 33 push-in removed');
  assert.doesNotMatch(src, /establish\.y = 2\.25;/, 'old 2.25 m eye line removed');
  // The component still lays the line-up out with the distances the planner assumes.
  assert.match(src, /addScaledVector\(dir, -1\.6\)/, 'attacker lead 1.6 m intact');
  assert.match(src, /addScaledVector\(dir, 1\.55 \* victimIndex\)/, 'victim spacing 1.55 m intact');
  // t9's reaction wiring must not be undone.
  assert.ok((src.match(/ctx\.stadium\.triggerCrowdWave\?\.\('(laugh|cheer)'\);/g) ?? []).length >= 2, 'crowd wave still fires at the strike with a named reaction');
  assert.ok(src.includes("triggerCrowdWave?.('laugh')"), 'humiliation uses the back-and-forth laugh wave');
  assert.ok(src.includes("triggerCrowdWave?.('cheer')"), 'fatality keeps the full-lap cheer wave');
  assert.match(src, /arenaAudio\.playArenaCrowd\('laugh'\)/);
  assert.match(src, /arenaAudio\.playArenaCrowd\('cheer'\)/);
  assert.match(src, /data-arena-verdict-reaction=\{fatalityCine\?\.reaction \?\? 'none'\}/);
  assert.match(src, /reaction: cineKind === 'humiliation' \? 'laugh' : 'cheer'/);
  // Live diagnostics: written at wind-up and after the push-in settles, removed at resolve.
  assert.equal((src.match(/setAttribute\(\s*'data-arena-verdict-camera'/g) ?? []).length, 2, 'attribute written at wind-up and at the settled strike');
  assert.match(src, /removeAttribute\('data-arena-verdict-camera'\)/);
  assert.match(src, /describeVerdictCameraStage\('wind-up', verdictCam\.establish\.pos/);
  assert.match(src, /describeVerdictCameraStage\('strike', ctx\.camera\.position, ctx\.controls\.target, ctx\.camera\.fov\)/);
});
