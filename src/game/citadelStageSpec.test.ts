// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { isWalkableWorldPoint, SOVEREIGN_BOUNDS } from '../components/world3d/worldSimulators';
import { findBannedJungenColours, JUNGEN_PALETTE } from './jungenPalette';
import { MADCHEN_YARD_SITE } from './madchenYardStory';
import {
  CITADEL_AMPHITHEATRE_KEEPOUT,
  CITADEL_ASYLUM_ISLE,
  CITADEL_STAGE_CAMERA,
  CITADEL_STAGE_CAMERA_BOUNDS,
  CITADEL_STAGE_LIGHTING,
  CITADEL_STAGE_PALETTE,
  CITADEL_STAGE_SITES,
  CITADEL_STAGE_SITE_IDS,
  CITADEL_WORLD_LIGHTING_BASE,
  citadelStageAzimuth,
  citadelStageFraming,
  clampCitadelStageCamera,
  dimCitadelLighting,
  isCitadelStageCameraClear,
  isCitadelStageCameraInBounds,
  restoreCitadelLighting,
} from './citadelStageSpec';

const ROOT = process.cwd();
const WORLD = 'src/components/ImperiumWorld3DView.tsx';
const ARENA = 'src/components/CombatArena3D.tsx';
const MADCHEN_STAGE = 'src/components/MadchenStrikeCinematic3D.tsx';
const STRIKE_PANEL = 'src/components/SchoolStrikePanel.tsx';
const read = (relative: string) => readFileSync(join(ROOT, relative), 'utf8');

const close = (actual: number, expected: number, what: string) => {
  assert.ok(Math.abs(actual - expected) < 1e-9, what + ': expected ' + expected + ', got ' + actual);
};

const CASES: Array<[string, () => void | Promise<void>]> = [
  ['three stage sites, one per act, each with its school and anchor', () => {
    assert.deepEqual([...CITADEL_STAGE_SITE_IDS], ['madchen_yard', 'jungen_umbra', 'asylum_cell']);
    assert.equal(CITADEL_STAGE_SITES.madchen_yard.school, 'madchen');
    assert.equal(CITADEL_STAGE_SITES.madchen_yard.act, 'madchen_strike');
    assert.equal(CITADEL_STAGE_SITES.jungen_umbra.school, 'jungen');
    assert.equal(CITADEL_STAGE_SITES.jungen_umbra.act, 'jungen_zersetzung');
    assert.equal(CITADEL_STAGE_SITES.asylum_cell.school, 'jungen');
    assert.equal(CITADEL_STAGE_SITES.asylum_cell.act, 'jungen_torture');
    for (const id of CITADEL_STAGE_SITE_IDS) assert.equal(CITADEL_STAGE_SITES[id].id, id);
    const sites = CITADEL_STAGE_SITE_IDS.map((id) => CITADEL_STAGE_SITES[id]);
    for (const a of sites) {
      for (const b of sites) {
        if (a === b) continue;
        assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 1.5, a.id + ' and ' + b.id + ' need their own stage ground');
      }
    }
  }],

  ['the Mädchen site is the Training Yard; the Junge site is the world’s shadow post', () => {
    const yard = CITADEL_STAGE_SITES.madchen_yard;
    assert.equal(yard.x, MADCHEN_YARD_SITE.x);
    assert.equal(yard.z, MADCHEN_YARD_SITE.z);
    assert.equal(yard.label, 'Mädchen · Training Yard');
    const world = read(WORLD);
    assert.match(world, /const JUNGEN_UMBRA_SITE = \{ x: 9\.78, z: 11\.8 \} as const;/);
    assert.equal(CITADEL_STAGE_SITES.jungen_umbra.x, 9.78);
    assert.equal(CITADEL_STAGE_SITES.jungen_umbra.z, 11.8);
    assert.equal(CITADEL_STAGE_SITES.jungen_umbra.anchorEntityId, 'entity_jungen_umbra');
  }],

  ['every anchor entity id is the world’s own id', () => {
    const world = read(WORLD);
    for (const site of Object.values(CITADEL_STAGE_SITES)) {
      assert.ok(world.includes("id: '" + site.anchorEntityId + "',"), site.id + ': ' + site.anchorEntityId);
    }
  }],

  ['all three stage marks stand on walkable citadel ground', () => {
    for (const site of Object.values(CITADEL_STAGE_SITES)) {
      assert.equal(isWalkableWorldPoint(site.x, site.z), true, site.id + ' at ' + site.x + ', ' + site.z);
    }
  }],

  ['the torture mark is the panopticon court floor, south-west of the Speculum pedestal', () => {
    const world = read(WORLD);
    assert.match(world, /const ASYLUM_ISLE_POS: \[number, number\] = \[21\.5, 2\.0\];/);
    assert.equal(CITADEL_ASYLUM_ISLE.x, 21.5);
    assert.equal(CITADEL_ASYLUM_ISLE.z, 2.0);
    const cell = CITADEL_STAGE_SITES.asylum_cell;
    const radius = Math.hypot(cell.x - CITADEL_ASYLUM_ISLE.x, cell.z - CITADEL_ASYLUM_ISLE.z);
    assert.ok(Math.abs(radius - 1.7) < 1e-3, 'cell mark radius from the isle centre: ' + radius);
    assert.ok(radius > 0.82, 'outside the Speculum pedestal base');
    assert.ok(radius < 2.3, 'inside the brass watch ring');
    assert.ok(cell.x < CITADEL_ASYLUM_ISLE.x, 'west of the pedestal');
    assert.ok(cell.z > CITADEL_ASYLUM_ISLE.z, 'south of the pedestal');
    assert.equal(cell.anchorEntityId, 'entity_asylum');
  }],

  ['the camera numbers are the arena finisher’s own', () => {
    assert.equal(CITADEL_STAGE_CAMERA.strike.distance, 4.4);
    assert.equal(CITADEL_STAGE_CAMERA.strike.rise, 1.45);
    assert.equal(CITADEL_STAGE_CAMERA.strike.fovDeg, 38);
    assert.equal(CITADEL_STAGE_CAMERA.targetHeight, 0.95);
    assert.equal(CITADEL_STAGE_CAMERA.beastTargetHeight, 0.55);
    assert.equal(CITADEL_STAGE_CAMERA.holdMs, 1200);
    assert.equal(CITADEL_STAGE_CAMERA.slowmo, 0.4);
    assert.deepEqual(CITADEL_STAGE_CAMERA.establish, { distance: 5.6, rise: 0.5, fovDeg: 44 });
    const arena = read(ARENA);
    assert.match(arena, /const FINISHER_HOLD_MS = 1200;/);
    assert.match(arena, /const FINISHER_SLOWMO = 0\.4;/);
    assert.match(arena, /fallen\.isBeast \? 0\.55 : 0\.95,/);
    assert.match(arena, /addScaledVector\(dir, 4\.4\)/);
    assert.match(arena, /desiredCamPos\.y = target\.y \+ 1\.45;/);
    assert.match(arena, /desiredFov = 38;/);
    assert.match(arena, /renderer\.toneMappingExposure = 1\.44;/);
  }],

  ['the camera bounds are the walk rectangle plus one standoff, floor to overview ceiling', () => {
    const b = CITADEL_STAGE_CAMERA_BOUNDS;
    const s = CITADEL_STAGE_CAMERA.strike.distance;
    close(b.minX, SOVEREIGN_BOUNDS.minX - s, 'minX');
    close(b.maxX, SOVEREIGN_BOUNDS.maxX + s, 'maxX');
    close(b.minZ, SOVEREIGN_BOUNDS.minZ - s, 'minZ');
    close(b.maxZ, SOVEREIGN_BOUNDS.maxZ + s, 'maxZ');
    assert.equal(b.minY, CITADEL_STAGE_CAMERA.floorClearance);
    assert.equal(b.maxY, CITADEL_STAGE_CAMERA.ceiling);
    assert.equal(b.minY, 0.6);
    assert.equal(b.maxY, 26);
    assert.ok(b.minX < SOVEREIGN_BOUNDS.minX && b.maxX > SOVEREIGN_BOUNDS.maxX);
    assert.ok(b.minZ < SOVEREIGN_BOUNDS.minZ && b.maxZ > SOVEREIGN_BOUNDS.maxZ);
  }],

  ['clampCitadelStageCamera pins every axis and returns a fresh tuple', () => {
    const b = CITADEL_STAGE_CAMERA_BOUNDS;
    assert.deepEqual(clampCitadelStageCamera([999, -5, -999]), [b.maxX, b.minY, b.minZ]);
    assert.deepEqual(clampCitadelStageCamera([-999, 999, 999]), [b.minX, b.maxY, b.maxZ]);
    const inside: [number, number, number] = [0, 5, 0];
    const same = clampCitadelStageCamera(inside);
    assert.deepEqual(same, inside);
    assert.notEqual(same, inside);
    assert.equal(isCitadelStageCameraInBounds([b.maxX, b.maxY, b.maxZ]), true);
    assert.equal(isCitadelStageCameraInBounds([b.maxX + 0.01, 0, 0]), false);
    assert.equal(isCitadelStageCameraInBounds([0, b.minY - 0.01, 0]), false);
  }],

  ['the Amphitheatre wall is the one camera keep-out and the graph cites it', () => {
    assert.deepEqual(CITADEL_AMPHITHEATRE_KEEPOUT, { x: 10.2, z: 6.2, radius: 4.92 });
    assert.ok(read(WORLD).includes('Amphitheatre wall (4.92 m'));
    assert.ok(read(WORLD).includes('around 10.2, 6.2)'));
    assert.equal(isCitadelStageCameraClear([10.2, 2.4, 6.2]), false);
    assert.equal(isCitadelStageCameraInBounds([10.2, 2.4, 6.2]), true);
    assert.equal(isCitadelStageCameraClear([10.2 + 4.92 + 0.01, 2.4, 6.2]), true);
    assert.equal(isCitadelStageCameraClear([10.2, 2.4, 6.2 - 4.92 - 0.01]), true);
  }],

  ['the default framing of every site is in bounds, wall-clear and the 4.4 m / 38° push-in', () => {
    for (const id of CITADEL_STAGE_SITE_IDS) {
      const site = CITADEL_STAGE_SITES[id];
      const framing = citadelStageFraming(id);
      assert.equal(framing.siteId, id);
      assert.equal(framing.school, site.school);
      assert.equal(framing.usedDefaultAzimuth, true);
      assert.equal(framing.azimuthRad, site.defaultAzimuthRad);
      assert.equal(framing.strike.fovDeg, 38);
      assert.equal(framing.establish.fovDeg, 44);
      for (const pose of [framing.establish, framing.strike]) {
        assert.equal(isCitadelStageCameraInBounds(pose.position), true, id + ' in bounds');
        assert.equal(isCitadelStageCameraClear(pose.position), true, id + ' clear of the wall');
        assert.deepEqual(pose.target, [site.x, 0.95, site.z]);
      }
      close(Math.hypot(framing.strike.position[0] - site.x, framing.strike.position[2] - site.z), 4.4, id + ' strike standoff');
      close(Math.hypot(framing.establish.position[0] - site.x, framing.establish.position[2] - site.z), 5.6, id + ' establish standoff');
      close(framing.strike.position[1], 0.95 + 1.45, id + ' strike eye');
      close(framing.establish.position[1], 0.95 + 0.5, id + ' establish eye');
      close(Math.atan2(framing.strike.position[0] - site.x, framing.strike.position[2] - site.z), framing.azimuthRad, id + ' azimuth');
    }
  }],

  ['a clear walked azimuth is kept — a dolly, not a cut', () => {
    const site = CITADEL_STAGE_SITES.madchen_yard;
    const fromSouthWest: [number, number, number] = [6, 2, 18];
    const azimuth = citadelStageAzimuth(fromSouthWest, site);
    close(azimuth, Math.atan2(6 - site.x, 18 - site.z), 'azimuth from the camera');
    const framing = citadelStageFraming('madchen_yard', { azimuthRad: azimuth });
    assert.equal(framing.usedDefaultAzimuth, false);
    assert.equal(framing.azimuthRad, azimuth);
    close(Math.atan2(framing.strike.position[0] - site.x, framing.strike.position[2] - site.z), azimuth, 'kept strike azimuth');
    assert.equal(isCitadelStageCameraClear(framing.strike.position), true);
  }],

  ['an azimuth that would go through the Amphitheatre wall falls back to the site default', () => {
    const site = CITADEL_STAGE_SITES.madchen_yard;
    const fromNorth = citadelStageAzimuth([site.x, 2.0, 7.0], site);
    assert.ok(Math.abs(fromNorth) > 3, 'the probe camera is due north of the yard');
    const framing = citadelStageFraming('madchen_yard', { azimuthRad: fromNorth });
    assert.equal(framing.usedDefaultAzimuth, true);
    assert.equal(framing.azimuthRad, site.defaultAzimuthRad);
    assert.equal(isCitadelStageCameraClear(framing.strike.position), true);
    assert.equal(isCitadelStageCameraClear(framing.establish.position), true);
  }],

  ['the beast / pet target height drops the push-in eye to 2.0 m', () => {
    const framing = citadelStageFraming('madchen_yard', { targetHeight: CITADEL_STAGE_CAMERA.beastTargetHeight });
    assert.deepEqual(framing.strike.target, [8.15, 0.55, 11.9]);
    close(framing.strike.position[1], 0.55 + 1.45, 'beast strike eye');
    close(framing.establish.position[1], 0.55 + 0.5, 'beast establish eye');
    assert.equal(isCitadelStageCameraClear(framing.strike.position), true);
  }],

  ['the stage camera sits inside the OrbitControls envelope and the world fov', () => {
    const strikeDistance = Math.hypot(CITADEL_STAGE_CAMERA.strike.distance, CITADEL_STAGE_CAMERA.strike.rise);
    assert.ok(strikeDistance > 3.2 && strikeDistance < 58, 'within OrbitControls min/max distance');
    const polar = Math.PI / 2 - Math.atan2(CITADEL_STAGE_CAMERA.strike.rise, CITADEL_STAGE_CAMERA.strike.distance);
    assert.ok(polar < Math.PI * 0.475, 'inside OrbitControls maxPolarAngle');
    const world = read(WORLD);
    assert.match(world, /controls\.minDistance = 3\.2;/);
    assert.match(world, /controls\.maxDistance = 58;/);
    assert.match(world, /controls\.maxPolarAngle = Math\.PI \* 0\.475;/);
    assert.match(world, /new THREE\.PerspectiveCamera\(44,/);
    assert.equal(CITADEL_STAGE_CAMERA.establish.fovDeg, 44);
  }],

  ['the lighting baseline is the world’s own: exposure 1.18, sun 2.35, hemi 1.15, fog 0.012', () => {
    const base = CITADEL_WORLD_LIGHTING_BASE;
    assert.equal(base.exposure, 1.18);
    assert.equal(base.sunIntensity, 2.35);
    assert.equal(base.hemisphereIntensity, 1.15);
    assert.equal(base.fogDensity, 0.012);
    assert.equal(base.fogColorHex, '#0b1220');
    assert.equal(base.backgroundColorHex, '#0b1220');
    assert.equal(base.environmentIntensity, 0.5);
    assert.equal(base.pointLightIntensities.length, 10);
    const world = read(WORLD);
    assert.match(world, /renderer\.toneMappingExposure = 1\.18;/);
    assert.match(world, /scene\.fog = new THREE\.FogExp2\(0x0b1220, 0\.012\);/);
    assert.match(world, /new THREE\.HemisphereLight\(0x7fb5d9, 0x241912, isSoftwareGl \? 1\.65 : 1\.15\)/);
    assert.match(world, /new THREE\.DirectionalLight\(0xffdfb0, isSoftwareGl \? 2\.75 : 2\.35\)/);
    assert.match(world, /scene\.environmentIntensity = 0\.5;/);
    assert.match(world, /const sunBaseIntensity = sunLight\.intensity;/);
  }],

  ['dim: exposure 1.44, sun 0.28× / 0.20×, fog 1.75× / 2.0×, colours from the stage palette', () => {
    const base = CITADEL_WORLD_LIGHTING_BASE;
    const mad = dimCitadelLighting(base, 'madchen');
    const jun = dimCitadelLighting(base, 'jungen');
    assert.equal(mad.exposure, 1.44);
    assert.equal(jun.exposure, 1.44);
    close(mad.sunIntensity, 2.35 * 0.28, 'madchen sun');
    close(jun.sunIntensity, 2.35 * 0.2, 'jungen sun');
    close(mad.hemisphereIntensity, 1.15 * 0.45, 'madchen hemi');
    close(jun.hemisphereIntensity, 1.15 * 0.38, 'jungen hemi');
    close(mad.fogDensity, 0.012 * 1.75, 'madchen fog');
    close(jun.fogDensity, 0.012 * 2.0, 'jungen fog');
    close(mad.environmentIntensity, 0.5 * 0.4, 'madchen environment');
    close(jun.environmentIntensity, 0.5 * 0.3, 'jungen environment');
    assert.equal(mad.fogColorHex, CITADEL_STAGE_PALETTE.madchen.hazeHex);
    assert.equal(mad.backgroundColorHex, CITADEL_STAGE_PALETTE.madchen.groundHex);
    assert.equal(jun.fogColorHex, CITADEL_STAGE_PALETTE.jungen.hazeHex);
    assert.equal(jun.backgroundColorHex, CITADEL_STAGE_PALETTE.jungen.groundHex);
    assert.ok(jun.sunIntensity < mad.sunIntensity, 'the Junge beat is the deeper dark');
    assert.ok(jun.fogDensity > mad.fogDensity);
  }],

  ['dim leaves the snapshot untouched and scales the point lights one for one', () => {
    const saved = { ...CITADEL_WORLD_LIGHTING_BASE, pointLightIntensities: [...CITADEL_WORLD_LIGHTING_BASE.pointLightIntensities] };
    const before = JSON.stringify(saved);
    const mad = dimCitadelLighting(saved, 'madchen');
    const jun = dimCitadelLighting(saved, 'jungen');
    assert.equal(JSON.stringify(saved), before);
    assert.notEqual(mad.pointLightIntensities, saved.pointLightIntensities);
    assert.equal(mad.pointLightIntensities.length, saved.pointLightIntensities.length);
    for (let i = 0; i < saved.pointLightIntensities.length; i += 1) {
      close(mad.pointLightIntensities[i], saved.pointLightIntensities[i] * 0.42, 'madchen point ' + i);
      close(jun.pointLightIntensities[i], saved.pointLightIntensities[i] * 0.32, 'jungen point ' + i);
    }
    assert.deepEqual(dimCitadelLighting(saved, 'madchen'), mad, 'dimming twice from the same snapshot is stable');
  }],

  ['restore returns a fresh copy of the saved snapshot, value for value', () => {
    const saved = { ...CITADEL_WORLD_LIGHTING_BASE, pointLightIntensities: [...CITADEL_WORLD_LIGHTING_BASE.pointLightIntensities] };
    const restored = restoreCitadelLighting(saved);
    assert.deepEqual(restored, saved);
    assert.notEqual(restored, saved);
    assert.notEqual(restored.pointLightIntensities, saved.pointLightIntensities);
    restored.pointLightIntensities[0] = 99;
    assert.equal(saved.pointLightIntensities[0], 2.8);
    assert.equal(saved.exposure, 1.18);
    assert.equal(restoreCitadelLighting(saved).exposure, 1.18);
    assert.equal(restoreCitadelLighting(saved).sunIntensity, 2.35);
  }],

  ['the Junge stage palette is jungenPalette.ts and holds no banned colour', () => {
    const palette = CITADEL_STAGE_PALETTE.jungen;
    const allowed = new Set(Object.values(JUNGEN_PALETTE));
    for (const [key, value] of Object.entries(palette)) {
      assert.ok(allowed.has(value), key + ' is not a JUNGEN_PALETTE token: ' + value);
    }
    assert.deepEqual(findBannedJungenColours(Object.values(palette).join(' ')), []);
    assert.equal(palette.accentHex, JUNGEN_PALETTE.threadTeal);
    assert.equal(palette.goldHex, JUNGEN_PALETTE.speaker);
    assert.equal(palette.groundHex, JUNGEN_PALETTE.basalt);
    assert.equal(palette.hazeHex, JUNGEN_PALETTE.ink);
    assert.notEqual(palette.accentHex, JUNGEN_PALETTE.psychiatristCyan);
    assert.notEqual(palette.goldHex, JUNGEN_PALETTE.brassAlly);
  }],

  ['the Mädchen stage palette is the strike room’s own crimson and gold', () => {
    const palette = CITADEL_STAGE_PALETTE.madchen;
    assert.equal(palette.accentHex, '#e05b4e');
    assert.equal(palette.secondaryHex, '#b93b46');
    assert.equal(palette.groundHex, '#0c0a11');
    assert.equal(palette.hazeHex, '#2a1230');
    assert.equal(palette.goldHex, '#f5dba0');
    assert.equal(palette.shadowHex, '#130f16');
    const stage = read(MADCHEN_STAGE);
    assert.ok(stage.includes("'#E05B4E'"));
    assert.ok(stage.includes('0xb93b46'));
    assert.ok(stage.includes('0x0c0a11'));
    assert.ok(stage.includes('0x2a1230'));
    assert.ok(stage.includes('text-[#F5DBA0]'));
    assert.ok(read(STRIKE_PANEL).includes('bg-[#130F16]'));
  }],

  ['every palette value is a lowercase six-digit hex and each rig reads its own palette', () => {
    for (const school of ['madchen', 'jungen'] as const) {
      for (const [key, value] of Object.entries(CITADEL_STAGE_PALETTE[school])) {
        assert.match(value, /^#[0-9a-f]{6}$/, school + '.' + key + ' = ' + value);
      }
      const rig = CITADEL_STAGE_LIGHTING[school];
      assert.equal(rig.backgroundHex, CITADEL_STAGE_PALETTE[school].groundHex);
      assert.equal(rig.fogColorHex, CITADEL_STAGE_PALETTE[school].hazeHex);
      assert.ok(rig.fogDensityScale > 1, 'the stage adds haze');
      assert.ok(rig.sunScale > 0 && rig.sunScale < 1);
      assert.ok(rig.hemisphereScale > 0 && rig.hemisphereScale < 1);
      assert.ok(rig.environmentScale > 0 && rig.environmentScale < 1);
      assert.ok(rig.pointLightScale > 0 && rig.pointLightScale < 1);
      assert.equal(rig.exposure, 1.44);
    }
  }],

  ['the per-frame living-world writers the stage must suspend are in the world source', () => {
    const world = read(WORLD);
    assert.match(world, /const livingMood = reducedMotion \? 0\.2 : 1;/);
    assert.match(world, /sunLight\.intensity = sunBaseIntensity \* \(/);
    assert.match(world, /scene\.fog\.density = 0\.012 \* \(1 \+ Math\.sin\(simElapsed \* 0\.11 \+ 0\.4\) \* 0\.04 \* livingMood\);/);
    assert.match(world, /pulse\.light\.intensity = pulse\.base \* \(1 \+ pulse\.amount \* shimmer \* livingMood\);/);
    assert.match(world, /const hemiLight = new THREE\.HemisphereLight\(0x7fb5d9, 0x241912, isSoftwareGl \? 1\.65 : 1\.15\);/);
    assert.match(world, /scene\.add\(hemiLight\);/);
  }],

  ['dimmed values stay finite and positive, and never exceed the baseline light', () => {
    const base = CITADEL_WORLD_LIGHTING_BASE;
    for (const school of ['madchen', 'jungen'] as const) {
      const dim = dimCitadelLighting(base, school);
      for (const value of [dim.exposure, dim.sunIntensity, dim.hemisphereIntensity, dim.fogDensity, dim.environmentIntensity, ...dim.pointLightIntensities]) {
        assert.ok(Number.isFinite(value) && value > 0, school + ' finite positive');
      }
      assert.ok(dim.sunIntensity < base.sunIntensity);
      assert.ok(dim.hemisphereIntensity < base.hemisphereIntensity);
      assert.ok(dim.environmentIntensity < base.environmentIntensity);
      assert.ok(dim.fogDensity > base.fogDensity);
      assert.ok(dim.exposure > base.exposure);
      assert.ok(dim.pointLightIntensities.every((value, i) => value < base.pointLightIntensities[i]));
    }
  }],
];

test('citadelStageSpec.test.ts — ' + CASES.length + ' cases', async () => {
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
    failures.length + ' of ' + CASES.length + ' case(s) failed in ' + 'citadelStageSpec.test.ts' + ':\n' + lines.join('\n'),
    { cause: failures.map(({ error }) => error) },
  );
});
