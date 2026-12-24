// @consolidated-by scripts/consolidate-tests.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  VERDICT_POSTER,
  VERDICT_CAMERA,
  VERDICT_LINEUP,
  describeVerdictCameraStage,
  horizontalFrameFraction,
  layoutVerdictDuel,
  measureVerdictCamera,
  planVerdictCamera,
  projectVerdictPoint,
  topFrustumClearanceDeg,
  verdictCameraPlanWithinLimits,
  verdictLineupOffsets,
  verdictPosterExtent,
  type VerdictCameraVec3,
  type VerdictPosterSpec,
} from './arenaVerdictCamera';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['clearance definition reproduces the pre-wave-two audit: old verdict shots had the horizon above the frame', () => {
  // Pre-wave-two establish: fov 36, eye 2.25 m, target 1.05 m, offset 4.15 m side + 0.65 m along dir.
  const oldEstablish = topFrustumClearanceDeg(36, 2.25 - 1.05, Math.hypot(4.15, 0.65));
  // Pre-wave-two strike push-in: fov 33, eye 2.0 m, target 1.01 m, 3.15 m side + 0.42 m along dir.
  const oldStrike = topFrustumClearanceDeg(33, 2.0 - 1.01, Math.hypot(3.15, 0.42));
  assert.ok(Math.abs(oldEstablish - 2.05) < 0.06, `old establish top edge was +2.05°, got ${oldEstablish.toFixed(2)}`);
  assert.ok(Math.abs(oldStrike - -0.80) < 0.07, `old strike top edge was −0.80°, got ${oldStrike.toFixed(2)}`);
  assert.ok(oldEstablish < VERDICT_CAMERA.minEstablishClearanceDeg && oldStrike < VERDICT_CAMERA.minStrikeClearanceDeg,
    'the audited shots fail the new clearance floors, as the review found');
}],
  ['live three-opponent card: the verdict camera puts the cavea in frame at wind-up and blow', () => {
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
}],
  ['radius, clearance and framing hold over the whole arena: any mid, any heading, any line-up, 16:9 / 4:3 / 1:1', () => {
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
}],
  ['single-victim slay keeps the bowl in view and still pushes in', () => {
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
}],
  ['a pair at the wall swings the lens toward the arena centre instead of leaving the sand', () => {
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
}],
  ['the bowl constants agree with the shipped arena: sand radius 9.6 m, first tier 10.85 m', async () => {
  const env = await readFile(path.join(REPO_ROOT, 'src/components/scene3d/arenaEnvironment.ts'), 'utf8');
  const sand = /const SAND_RADIUS = ([0-9.]+);/.exec(env);
  assert.ok(sand, 'SAND_RADIUS found in arenaEnvironment.ts');
  assert.equal(Number(sand[1]), 9.6);
  assert.equal(VERDICT_CAMERA.maxHorizontalRadius, Number(sand[1]) - 1.0, 'lens limit is SAND_RADIUS − 1.0 m');
  const tier = /const tierRadius = ([0-9.]+) \+ tier \* TIER_DEPTH;/.exec(env);
  assert.ok(tier, 'first seat tier radius found in arenaEnvironment.ts');
  assert.ok(VERDICT_CAMERA.maxHorizontalRadius + 1.0 <= Number(tier[1]), 'the lens stays at least 2 m inside the first seat ring');
}],
  ['measureVerdictCamera + describeVerdictCameraStage report the live numbers in a DOM-safe form', () => {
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
}],
  ['line-up offsets mirror the component: attacker −halfSpan, victims 1.6 m then 1.55 m apart', () => {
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
}],
  ['source wiring: both verdict branches use the planned camera and the t9 crowd reaction survives', async () => {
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
}],
  ['poster contract: the band is a hard ≤34% ceiling and leaves ≥16 px margins at 1440×900', () => {
  assert.ok(VERDICT_POSTER.maxBandShare <= 0.34, 'wave-94 ceiling: lettering bottom ≤ 34% of the frame');
  assert.ok(VERDICT_POSTER.bandShare.fatality <= VERDICT_POSTER.maxBandShare);
  assert.ok(VERDICT_POSTER.bandShare.humiliation <= VERDICT_POSTER.maxBandShare);
  const { width, height } = VERDICT_POSTER.reference;
  assert.equal(width, 1440);
  assert.equal(height, 900);
  for (const kind of ['fatality', 'humiliation'] as const) {
    const bandPx = VERDICT_POSTER.bandShare[kind] * height;
    assert.ok(bandPx <= 306, `${kind}: band ${bandPx.toFixed(1)} px inside the 306 px (34%) audit ceiling`);
    assert.ok(VERDICT_POSTER.gapShare * height >= VERDICT_POSTER.minMarginPx, 'band → figure gap ≥ 16 px');
    assert.ok(VERDICT_POSTER.sideMarginShare * width >= VERDICT_POSTER.minMarginPx, 'side margins ≥ 16 px');
    assert.ok(VERDICT_POSTER.bottomShare * height >= VERDICT_POSTER.minMarginPx, 'bottom margin ≥ 16 px');
  }
}],
  ['poster projection: centre maps to (0.5, 0.5); right/above move the expected way; behind the lens is null', () => {
  const pos = { x: 0, y: 2, z: 6 };
  const target = { x: 0, y: 1, z: 0 };
  const centre = projectVerdictPoint(pos, target, 40, 16 / 9, target);
  assert.ok(centre && Math.abs(centre.x - 0.5) < 1e-9 && Math.abs(centre.y - 0.5) < 1e-9);
  const right = projectVerdictPoint(pos, target, 40, 16 / 9, { x: 1.5, y: 1, z: 0 });
  assert.ok(right && right.x > 0.5 && Math.abs(right.y - 0.5) < 1e-9, 'a point on the camera-right side lands right of centre');
  const above = projectVerdictPoint(pos, target, 40, 16 / 9, { x: 0, y: 3, z: 0 });
  assert.ok(above && above.y < 0.5 && Math.abs(above.x - 0.5) < 1e-9, 'a higher point lands nearer the top edge');
  assert.equal(projectVerdictPoint(pos, target, 40, 16 / 9, { x: 0, y: 1, z: 9 }), null, 'a point behind the lens has no screen position');
  assert.equal(verdictPosterExtent(pos, target, 40, 16 / 9, []), null);
  const extent = verdictPosterExtent(pos, target, 40, 16 / 9, [target, { x: 1.5, y: 1, z: 0 }, { x: 0, y: 3, z: 0 }, { x: -1, y: 0, z: 1 }]);
  assert.ok(extent && extent.left < 0.5 && extent.right > 0.5 && extent.top < 0.5 && extent.bottom > 0.5);
}],
  ['poster fit: centre fatality & humiliation put every silhouette below the band with margins at 1440×900', () => {
  const { width, height } = VERDICT_POSTER.reference;
  for (const kind of ['fatality', 'humiliation'] as const) {
    for (const aspect of [16 / 9, 4 / 3]) {
      const poster = posterSpecFor(0, 0, 0, 1, 0, kind);
      const plan = planVerdictCamera({ midX: 0, midZ: 0, dirX: 0, dirZ: 1, sideX: 1, sideZ: 0, midHeight: 1.05, lineupSpread: 0, aspect, poster });
      const e = plan.strike.posterExtent;
      assert.ok(e, `${kind} @${aspect.toFixed(2)}: strike extent exists`);
      const band = VERDICT_POSTER.bandShare[kind];
      assert.ok(e.top >= band + VERDICT_POSTER.gapShare - 1e-4, `${kind}: the top-most figure point sits below band + 2% gap (got ${e.top.toFixed(3)})`);
      assert.ok((e.top - band) * height >= 16, `${kind}: measured band → figure gap ≥ 16 px at 900p (got ${((e.top - band) * height).toFixed(1)} px)`);
      assert.ok(e.left * width >= 16, `${kind}: left margin ≥ 16 px (got ${(e.left * width).toFixed(1)} px)`);
      assert.ok((1 - e.right) * width >= 16, `${kind}: right margin ≥ 16 px (got ${((1 - e.right) * width).toFixed(1)} px)`);
      assert.ok((1 - e.bottom) * height >= 16, `${kind}: bottom margin ≥ 16 px (got ${((1 - e.bottom) * height).toFixed(1)} px)`);
      assert.ok(plan.strike.posterLiftM > 0.2, `${kind}: lens and target lift together over the poster band (lift ${plan.strike.posterLiftM.toFixed(2)} m)`);
      assert.ok(verdictCameraPlanWithinLimits(plan), `${kind}: radius, both clearances and worst torso fraction still hold`);
      assert.ok(plan.strike.fovDeg <= plan.establish.fovDeg + 1e-9, `${kind}: the strike lens tightens or holds (${plan.establish.fovDeg} → ${plan.strike.fovDeg})`);
      assert.ok(plan.strike.horizontalDistance > 3.9, `${kind}: the old 3.9 m push-in would clip the body, so the fit backs off (now ${plan.strike.horizontalDistance.toFixed(2)} m)`);
    }
  }
}],
  ['poster fit sweep: any mid, any heading, 1–3 opponents, 1:1/4:3/16:9/21:9 stay inside the frame and below the band', () => {
  const positions = [
    [0, 0, 0, 1, 1, 0, 'centre'],
    [3.2, -2.4, 0.866, -0.5, 0.5, 0.866, 'off-centre'],
    [2, 0, 0, 1, 0.94, 0.34, 'side toward the wall'],
    [7.5, 0, 0, 1, 1, 0, 'wall-outward'],
    [6, 6, 0, 1, 1, 0, 'corner'],
  ] as const;
  for (const aspect of [1, 1.2, 16 / 9, 4 / 3, 2.4]) {
    for (const [midX, midZ, dirX, dirZ, sideX, sideZ, label] of positions) {
      for (const spread of [0, 2]) {
        for (const kind of ['fatality', 'humiliation'] as const) {
          const poster = posterSpecFor(midX, midZ, dirX, dirZ, spread, kind);
          const plan = planVerdictCamera({ midX, midZ, dirX, dirZ, sideX, sideZ, midHeight: 1.05, lineupSpread: spread, aspect, poster });
          const tag = `${label} · spread ${spread} · ${kind} · aspect ${aspect.toFixed(2)}`;
          const e = plan.strike.posterExtent;
          assert.ok(e, `${tag}: strike extent exists`);
          assert.ok(e.left >= 0 && e.right <= 1 && e.top >= 0 && e.bottom <= 1, `${tag}: intact silhouette inside the frame (${e.left.toFixed(3)}/${e.right.toFixed(3)}/${e.top.toFixed(3)}/${e.bottom.toFixed(3)})`);
          assert.ok(e.left >= VERDICT_POSTER.sideMarginShare - 1e-3, `${tag}: left side margin (${e.left.toFixed(3)})`);
          assert.ok(e.right <= 1 - VERDICT_POSTER.sideMarginShare + 1e-3, `${tag}: right side margin (${e.right.toFixed(3)})`);
          assert.ok(e.top >= VERDICT_POSTER.bandShare[kind] + VERDICT_POSTER.gapShare - 1e-4, `${tag}: silhouettes below band + gap (top ${e.top.toFixed(3)})`);
          assert.ok((1 - e.bottom) * VERDICT_POSTER.reference.height >= VERDICT_POSTER.minMarginPx, `${tag}: ≥16 px of sand remains below the silhouette (bottom ${e.bottom.toFixed(3)})`);
          assert.ok(verdictCameraPlanWithinLimits(plan), `${tag}: camera contract holds`);
          assert.ok(plan.strike.fovDeg <= plan.establish.fovDeg + 1e-9, `${tag}: strike lens never widens past the wind-up lens (${plan.establish.fovDeg} → ${plan.strike.fovDeg})`);
          const wind = plan.establish.posterExtent;
          assert.ok(wind, `${tag}: wind-up extent exists`);
          assert.ok(wind.top >= VERDICT_POSTER.establishTopShare + VERDICT_POSTER.gapShare - 1e-4, `${tag}: wind-up card also clears the figures (top ${wind.top.toFixed(3)})`);
          assert.ok(wind.left >= VERDICT_POSTER.sideMarginShare - 1e-3 && wind.right <= 1 - VERDICT_POSTER.sideMarginShare + 1e-3, `${tag}: wind-up side margins (${wind.left.toFixed(3)}/${wind.right.toFixed(3)})`);
        }
      }
    }
  }
}],
  ['no poster spec ⇒ legacy shot numbers untouched; empty points are treated like no spec', () => {
  const legacy = planVerdictCamera({ midX: 0, midZ: 0, dirX: 0, dirZ: 1, sideX: 1, sideZ: 0, midHeight: 1.05, lineupSpread: 0, aspect: 16 / 9 });
  assert.equal(legacy.establish.fovDeg, 44);
  assert.equal(legacy.strike.fovDeg, 36);
  assert.ok(Math.abs(legacy.establish.horizontalDistance - 5.6) < 1e-9);
  assert.ok(Math.abs(legacy.strike.horizontalDistance - 3.9) < 1e-9);
  assert.equal(legacy.establish.posterLiftM, 0);
  assert.equal(legacy.strike.posterLiftM, 0);
  assert.equal(legacy.establish.posterExtent, null);
  assert.equal(legacy.strike.posterExtent, null);
  const empty = planVerdictCamera({ midX: 0, midZ: 0, dirX: 0, dirZ: 1, sideX: 1, sideZ: 0, midHeight: 1.05, lineupSpread: 0, aspect: 16 / 9, poster: { points: [], topShare: 0.266 } });
  assert.equal(empty.strike.posterLiftM, 0);
  assert.equal(empty.strike.horizontalDistance, legacy.strike.horizontalDistance);
  assert.equal(empty.strike.fovDeg, legacy.strike.fovDeg);
}],
  ['duel line layout: short stays one line, a long heir name wraps to two, absurd names shrink to the 11 px floor without truncation', () => {
  const widthEm = (text: string): number => [...text].reduce((w, ch) => w + (ch === ' ' ? 0.34 : 0.86), 0);
  const maxWidthPx = 1325.4; // 1440 * (1 − 2 * 0.04) − rounding slack
  const short = layoutVerdictDuel('Valerius Corvus', 'executes', 'Dia', { maxWidthPx, maxFontPx: 21.6 });
  assert.deepEqual(short.lines, ['Valerius Corvus executes Dia']);
  assert.equal(short.fontSizePx, 21.6);

  const longAttacker = 'Lucius Aurelius Valentinianus Corvinus Maximus';
  const longVictim = 'Theodoricus Exsuperantius Longinus';
  const wrapped = layoutVerdictDuel(longAttacker, 'executes', longVictim, { maxWidthPx, maxFontPx: 21.6, minFontPx: 11, maxLines: 2 });
  assert.equal(wrapped.lines.length, 2, 'the 83-character duel line wraps to two lines');
  assert.equal(wrapped.lines.join(' '), `${longAttacker} executes ${longVictim}`, 'every word is set verbatim — nothing truncated or invented');
  assert.ok(wrapped.lines.some((line) => line.includes('executes')), 'the verb stays whole');
  for (const line of wrapped.lines) assert.ok(widthEm(line) * wrapped.fontSizePx <= maxWidthPx + 1e-6, `line fits: "${line}" (${(widthEm(line) * wrapped.fontSizePx).toFixed(0)} px)`);
  assert.ok(wrapped.fontSizePx <= 21.6 && wrapped.fontSizePx >= 11);

  const hugeAttacker = 'Lucius Aurelius Valentinianus Corvinus Maximus Decimus Meridius Aquilius Quintus Severus';
  const hugeVictim = 'Theodoricus Exsuperantius Longinus Germanicus Flavius Aurelianus';
  const huge = layoutVerdictDuel(hugeAttacker, 'humbles', hugeVictim, { maxWidthPx, maxFontPx: 21.6, minFontPx: 11, maxLines: 2 });
  assert.ok(huge.lines.length <= 2);
  assert.equal(huge.lines.join(' '), `${hugeAttacker} humbles ${hugeVictim}`);
  assert.ok(huge.fontSizePx < 21.6, 'a longer heir name shrinks the duel font');
  assert.ok(huge.fontSizePx >= 11, 'never below the 11 px floor');
  for (const line of huge.lines) assert.ok(widthEm(line) * huge.fontSizePx <= maxWidthPx + 1e-6);

  // A single unbreakable token cannot wrap or fit at any size: keep it whole at the floor.
  const absurd = 'Aurelianus'.repeat(30);
  const floor = layoutVerdictDuel(absurd, 'executes', 'Dia', { maxWidthPx, maxFontPx: 21.6, minFontPx: 11, maxLines: 2 });
  assert.equal(floor.fontSizePx, 11);
  assert.equal(floor.lines.join(' '), `${absurd} executes Dia`);
  assert.ok(floor.lines.includes(absurd), 'an unbreakable name is never chopped');

  const capped = layoutVerdictDuel('Dia', 'humbles', 'Corvus', { maxWidthPx, maxFontPx: 19, minFontPx: 11, maxLines: 2 });
  assert.equal(capped.fontSizePx, 19, 'maxFontPx is honoured');
}],
  ['source wiring: the verdict camera and overlay consume the shared poster contract', async () => {
  const src = await readFile(path.join(REPO_ROOT, 'src/components/CombatArena3D.tsx'), 'utf8');
  assert.match(src, /function sampleVerdictPosterPoints\(/);
  assert.match(src, /const posterPoints = sampleVerdictPosterPoints\(/);
  assert.match(src, /poster: \{\s+points: posterPoints,\s+topShare: VERDICT_POSTER\.bandShare\[cineKind\],\s+establishTopShare: VERDICT_POSTER\.establishTopShare,/);
  assert.match(src, /data-testid="arena-verdict-poster"/);
  assert.match(src, /data-band-share=\{VERDICT_POSTER\.bandShare\[fatalityCine\.kind\]\}/);
  assert.match(src, /height: `\$\{\(VERDICT_POSTER\.bandShare\[fatalityCine\.kind\] \* 100\)\.toFixed\(1\)\}vh`/);
  assert.doesNotMatch(src, /top-\[7vh\]/, 'the old viewport-relative top offset is gone');
  assert.match(src, /'min\(22vw, 19vh, 280px\)'/, 'the short MORS word is capped in vh as well as vw (V97-01: the old 13.2vh cap painted it 397 px wide)');
  assert.match(src, /'min\(9\.6vw, 11vh, 156px\)'/, 'HUMILIATION word is capped in vh as well as vw');
  assert.match(src, /layoutVerdictDuel\(fatalityCine\.attackerName, verdictDuelVerb, fatalityCine\.victimName,/);
  assert.match(src, /verdictDuelLayout\.lines\.map\(/);
  assert.match(src, /setAttribute\(\s*'data-arena-verdict-poster-fit',/);
  assert.match(src, /removeAttribute\('data-arena-verdict-poster-fit'\);/);
  assert.match(src, /verdictPosterExtent\(\s*ctx\.camera\.position,\s*ctx\.controls\.target,\s*ctx\.camera\.fov,\s*ctx\.camera\.aspect,\s*posterPoints,/);
  assert.match(src, /renderVerdictDuel\('arena-humiliation-duel', 'text-\[#FF9BD1\]'\)/);
  assert.match(src, /renderVerdictDuel\('arena-fatality-duel', 'text-\[#E9875B\]'\)/);
}],
];









// ---------------------------------------------------------------------------
// Wave 95 — W2-VERDICT-SAFE-FRAME-01. The strike type block is confined to a
// measured top band and the verdict camera keeps the sampled silhouettes of
// every actor below it. These tests pin the pure contract and its wiring.
// ---------------------------------------------------------------------------

function posterBox(minX: number, maxX: number, minY: number, maxY: number, minZ: number, maxZ: number): VerdictCameraVec3[] {
  const points: VerdictCameraVec3[] = [];
  for (const x of [minX, maxX]) for (const y of [minY, maxY]) for (const z of [minZ, maxZ]) points.push({ x, y, z });
  return points;
}

/** Mirrors sampleVerdictPosterPoints in CombatArena3D.tsx: padded union boxes, world space. */
function posterSpecFor(
  midX: number,
  midZ: number,
  dirX: number,
  dirZ: number,
  lineupSpread: number,
  kind: 'fatality' | 'humiliation',
): VerdictPosterSpec {
  const halfSpan = (1.6 + 1.55 * lineupSpread) / 2;
  const offsets = [-halfSpan];
  for (let i = 0; i <= lineupSpread; i += 1) offsets.push(-halfSpan + 1.6 + 1.55 * i);
  const points: VerdictCameraVec3[] = [];
  offsets.forEach((offset, index) => {
    const cx = midX + dirX * offset;
    const cz = midZ + dirZ * offset;
    if (index === 0) points.push(...posterBox(cx - 1.05, cx + 1.05, -0.02, 2.55, cz - 1.05, cz + 1.05));
    else if (kind === 'humiliation') points.push(...posterBox(cx - 0.95, cx + 0.95, -0.02, 1.75, cz - 0.95, cz + 0.95));
    else points.push(...posterBox(cx - 0.85, cx + 0.85, -0.02, 1.05, cz - 0.85, cz + 0.85));
  });
  return {
    points,
    topShare: VERDICT_POSTER.bandShare[kind],
    establishTopShare: VERDICT_POSTER.establishTopShare,
    gapShare: VERDICT_POSTER.gapShare,
    sideMarginShare: VERDICT_POSTER.sideMarginShare,
    bottomShare: VERDICT_POSTER.bottomShare,
  };
}








test('arenaVerdictCamera.test.ts — 16 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'arenaVerdictCamera.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
