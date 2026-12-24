// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { isWalkableWorldPoint } from '../components/world3d/worldSimulators';
import {
  AETHER_ACTION_LABEL,
  AETHER_BOARD_CLOSING,
  AETHER_CATEGORY,
  AETHER_FLAMEN_NAME,
  AETHER_FLAMEN_OFFSET,
  AETHER_FLAMEN_SUBTITLE,
  AETHER_FLAMEN_WORLD,
  AETHER_FOOTPRINT,
  AETHER_INTERACT_RADIUS,
  AETHER_LANDMARK_LABEL,
  AETHER_SANCTUARY_NAME,
  AETHER_SANCTUARY_YAW,
  AETHER_SITE,
  AETHER_SUBTITLE,
  aetherGridSnapshot,
  aetherSanctuaryBlurb,
  aetherSanctuaryBoard,
  aetherSanctuaryStatsLine,
  flamenAetherisBlurb,
  flamenAetherisLine,
  flamenAetherisStatsLine,
} from './aetherSanctuaryStory';
import { NOCTURNE_FOOTPRINT } from './nocturneStory';
import { ASSET_PATHS } from './data';
import { createInitialCampaign } from './strategyEngine';
import type { CampaignState } from './types';

const PROFILE = {
  name: 'Aurelia Vex',
  gender: 'female' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};
const base = () => createInitialCampaign(PROFILE);
const patch = (over: Partial<CampaignState>): CampaignState => ({ ...base(), ...over });
const readWorld = () =>
  readFile(new URL('../../src/components/ImperiumWorld3DView.tsx', import.meta.url), 'utf8');
const readStory = () =>
  readFile(new URL('../../src/game/aetherSanctuaryStory.ts', import.meta.url), 'utf8');

type Box = { minX: number; maxX: number; minZ: number; maxZ: number };
const rectDistance = (a: Box, b: Box): number => {
  const dx = Math.max(0, a.minX - b.maxX, b.minX - a.maxX);
  const dz = Math.max(0, a.minZ - b.maxZ, b.minZ - a.maxZ);
  return Math.hypot(dx, dz);
};
const pointDistance = (px: number, pz: number, b: Box): number => {
  const dx = Math.max(b.minX - px, 0, px - b.maxX);
  const dz = Math.max(b.minZ - pz, 0, pz - b.maxZ);
  return Math.hypot(dx, dz);
};

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['the Aetherium site is walkable, inside the southern rim, and clear of its neighbours', () => {
  assert.equal(AETHER_SANCTUARY_NAME, 'Sanctuarium Aetheris');
  assert.equal(AETHER_LANDMARK_LABEL, 'Sanctuarium Aetheris · Flamen');
  assert.equal(AETHER_FLAMEN_NAME, 'Flamen Aetheris');
  assert.equal(AETHER_FLAMEN_SUBTITLE, 'Keeper of the Coil');
  assert.equal(AETHER_CATEGORY, 'Aetheric Faith');
  assert.ok(AETHER_ACTION_LABEL.length > 0);
  assert.equal(AETHER_SITE.x, -0.8);
  assert.equal(AETHER_SITE.z, 13.1);
  assert.equal(AETHER_SITE.width, 2.8);
  assert.equal(AETHER_SITE.depth, 2.4);
  assert.equal(AETHER_SANCTUARY_YAW, Math.PI, 'the open nave faces north across the plaza');
  assert.ok(Math.abs(AETHER_FOOTPRINT.minX + 2.2) < 1e-9);
  assert.ok(Math.abs(AETHER_FOOTPRINT.maxX - 0.6) < 1e-9);
  assert.ok(Math.abs(AETHER_FOOTPRINT.minZ - 11.9) < 1e-9);
  assert.ok(Math.abs(AETHER_FOOTPRINT.maxZ - 14.3) < 1e-9);
  assert.ok(ASSET_PATHS.loreSanctuary.endsWith('lore_sanctuary_aether_1796066304415.jpg'));

  // Every sampled point of the 2.8 × 2.4 footprint, and the north-front apron, walks.
  for (let x = AETHER_FOOTPRINT.minX; x <= AETHER_FOOTPRINT.maxX + 1e-9; x += 0.2) {
    for (let z = AETHER_FOOTPRINT.minZ; z <= AETHER_FOOTPRINT.maxZ + 1e-9; z += 0.2) {
      assert.equal(isWalkableWorldPoint(x, z), true, `footprint point (${x.toFixed(1)}, ${z.toFixed(1)}) is walkable`);
    }
  }
  const apronZ = AETHER_FOOTPRINT.minZ - 0.8;
  assert.equal(isWalkableWorldPoint(AETHER_SITE.x, apronZ), true, 'the 0.8 m front apron is walkable');
  assert.equal(isWalkableWorldPoint(AETHER_SITE.x - 1.0, apronZ), true);
  assert.equal(isWalkableWorldPoint(AETHER_SITE.x + 1.0, apronZ), true);

  // Every corner stays ≥ 1.7 m inside the r = 15.2 main island (centre 0, 1).
  const corners: Array<[number, number]> = [
    [AETHER_FOOTPRINT.minX, AETHER_FOOTPRINT.minZ],
    [AETHER_FOOTPRINT.maxX, AETHER_FOOTPRINT.minZ],
    [AETHER_FOOTPRINT.maxX, AETHER_FOOTPRINT.maxZ],
    [AETHER_FOOTPRINT.minX, AETHER_FOOTPRINT.maxZ],
  ];
  for (const [x, z] of corners) {
    assert.ok(Math.hypot(x, z - 1) <= 15.2 - 1.7, `corner (${x}, ${z}) has shore margin`);
  }

  // Southern-rim neighbours: the Marble court (5.2 × 3.4 at 4.0, 11.8), the
  // Nocturne footprint, the civic-post plaza and the fountain at (-8.2, 7.6).
  const site: Box = { ...AETHER_FOOTPRINT };
  const marbleCourt: Box = { minX: 1.4, maxX: 6.6, minZ: 10.1, maxZ: 13.5 };
  const plazaPosts: Box = { minX: -2.2, maxX: 1.9, minZ: 6.8, maxZ: 8.2 };
  assert.ok(rectDistance(site, marbleCourt) >= 0.75, 'clear of the Marble court');
  assert.ok(rectDistance(site, NOCTURNE_FOOTPRINT) >= 1.5, 'clear of the Nocturne');
  assert.ok(rectDistance(site, plazaPosts) >= 3.5, 'clear of the civic-post plaza');
  const fountainGap = pointDistance(-8.2, 7.6, site) - 0.85;
  assert.ok(fountainGap >= 6.4, `clear of the fountain (gap ${fountainGap.toFixed(2)} m)`);

  // The Flamen's lectern sits inside the footprint after the 180° yaw, and
  // both its local offset and its world position stay inside the interact ring.
  const fx = AETHER_FLAMEN_WORLD.x;
  const fz = AETHER_FLAMEN_WORLD.z;
  assert.ok(Math.abs(fx - (AETHER_SITE.x - AETHER_FLAMEN_OFFSET.x)) < 1e-9);
  assert.ok(Math.abs(fz - (AETHER_SITE.z - AETHER_FLAMEN_OFFSET.z)) < 1e-9);
  assert.equal(isWalkableWorldPoint(fx, fz), true, 'the Flamen slot is walkable');
  assert.ok(fx > AETHER_FOOTPRINT.minX && fx < AETHER_FOOTPRINT.maxX);
  assert.ok(fz > AETHER_FOOTPRINT.minZ && fz < AETHER_FOOTPRINT.maxZ);
  assert.ok(Math.hypot(AETHER_FLAMEN_OFFSET.x, AETHER_FLAMEN_OFFSET.z) < AETHER_INTERACT_RADIUS);
  assert.equal(isWalkableWorldPoint(AETHER_SITE.x, AETHER_FOOTPRINT.minZ - AETHER_INTERACT_RADIUS + 0.2), true);
}],
  ['the Flamen speaks from the real faith flags — undeclared, declared, and Imperator-God', () => {
  const fresh = base();
  assert.equal(fresh.religionDeclared, false);
  const silent = flamenAetherisLine(fresh);
  assert.ok(silent.includes('No creed is spoken'), 'fresh undeclared campaign gets the silent-coil line');

  const whispered = flamenAetherisLine(patch({ religionDeclared: false, faithLevel: 35 }));
  assert.ok(whispered.includes('not yet spoken'), 'undeclared but whispered faith');
  assert.ok(whispered.includes('35/100'), 'undeclared line carries the live faith number');

  const declaredLow = flamenAetherisLine(
    patch({ religionDeclared: true, imperatorGod: false, faithLevel: 18 }),
  );
  assert.ok(declaredLow.includes('declared, and only declared'));
  assert.ok(declaredLow.includes('18/100'));

  const declaredHigh = flamenAetherisLine(
    patch({ religionDeclared: true, imperatorGod: false, faithLevel: 66 }),
  );
  assert.ok(declaredHigh.includes('no god sits the throne'));
  assert.ok(declaredHigh.includes('66/100'));
  assert.ok(declaredHigh.includes('Established Cult'));

  const godHigh = flamenAetherisLine(
    patch({ religionDeclared: true, imperatorGod: true, faithLevel: 80 }),
  );
  assert.ok(godHigh.includes('Imperator is God, and the whole city hums his name'));
  assert.ok(godHigh.includes('coil holds'));

  const godLow = flamenAetherisLine(
    patch({ religionDeclared: true, imperatorGod: true, faithLevel: 30 }),
  );
  assert.ok(godLow.includes('young flame'));
  assert.ok(godLow.includes('30/100'));

  // A declaration gate: imperatorGod alone without a declared creed is not God.
  const undeclaredGod = flamenAetherisLine(
    patch({ religionDeclared: false, imperatorGod: true, faithLevel: 10 }),
  );
  assert.ok(undeclaredGod.includes('not yet spoken'));

  for (const line of [silent, whispered, declaredLow, declaredHigh, godHigh, godLow, undeclaredGod]) {
    assert.equal(typeof line, 'string');
    assert.ok(line.length > 20);
    assert.equal(/NaN|undefined|Infinity/.test(line), false, `line is clean: ${line}`);
  }
}],
  ['the Aetherium board carries live Faith, Dominance, the Aether grid, cores and Creed', () => {
  const fresh = base();
  const freshBoard = aetherSanctuaryBoard(fresh);
  assert.equal(freshBoard.rows.length, 5);
  assert.equal(freshBoard.closing, AETHER_BOARD_CLOSING);
  assert.ok(freshBoard.title.length > 0 && freshBoard.caption.length > 0);
  assert.deepEqual(
    freshBoard.rows.map((r) => r.id),
    ['faith', 'dominance', 'aether', 'aether-cores', 'creed'],
  );
  const freshById = Object.fromEntries(freshBoard.rows.map((r) => [r.id, r]));
  assert.equal(freshById.faith.value, '0 / 100 · No Faith');
  assert.equal(freshById.dominance.value, '18%');
  assert.equal(freshById.aether.label, 'Aether grid');
  assert.equal(freshById.aether.value, '60 / 300 charged', 'fresh energyStockpile 60 against the 300 cap');
  assert.equal(freshById['aether-cores'].label, 'Aether cores');
  assert.equal(freshById['aether-cores'].value, '2 in reserve');
  assert.equal(freshById.creed.value, 'Undeclared');
  assert.equal(freshById.creed.tone, 'muted');

  const loud = patch({
    faithLevel: 72,
    dominance: 41,
    religionDeclared: true,
    imperatorGod: true,
    energyStockpile: 145,
    resources: { ...fresh.resources, aetherCores: 7 },
  });
  const board = aetherSanctuaryBoard(loud);
  const byId = Object.fromEntries(board.rows.map((r) => [r.id, r]));
  assert.equal(byId.faith.value, '72 / 100 · Established Cult');
  assert.equal(byId.faith.tone, 'cyan');
  assert.equal(byId.dominance.value, '41%');
  assert.equal(byId.dominance.tone, 'gold');
  assert.equal(byId.aether.value, '145 / 300 charged');
  assert.equal(byId.aether.tone, 'cyan');
  assert.equal(byId['aether-cores'].value, '7 in reserve');
  assert.equal(byId.creed.value, 'Declared · Imperator God');
  assert.equal(byId.creed.tone, 'gold');
  assert.ok(board.rows.every((r) => r.label.length > 0 && r.value.length > 0));

  // Void Capacitor lifts the *energy* cap to 500; Aether cores are a separate stock.
  const capacitated = patch({
    faithLevel: 72,
    energyStockpile: 480,
    resources: { ...fresh.resources, aetherCores: 7 },
    researchedTechs: [...fresh.researchedTechs, 'void_capacitor'],
  });
  const capBoard = Object.fromEntries(aetherSanctuaryBoard(capacitated).rows.map((r) => [r.id, r]));
  assert.equal(capBoard.aether.value, '480 / 500 charged');
  assert.equal(capBoard['aether-cores'].value, '7 in reserve');

  const mortal = Object.fromEntries(
    aetherSanctuaryBoard(patch({ religionDeclared: true, imperatorGod: false })).rows.map((r) => [r.id, r]),
  );
  assert.equal(mortal.creed.value, 'Declared · no god named');
  assert.equal(mortal.creed.tone, 'gold');
}],
  ['missing, NaN, negative or out-of-range fields degrade to labelled numbers, never NaN', () => {
  const broken = {
    ...base(),
    faithLevel: Number.NaN,
    dominance: Number.POSITIVE_INFINITY,
    energyStockpile: Number.NaN,
    resources: { ...base().resources, aetherCores: Number.NaN },
    researchedTechs: undefined,
  } as unknown as CampaignState;
  const g = aetherGridSnapshot(broken);
  assert.equal(g.faith, 0);
  assert.equal(g.faithTierLabel, 'No Faith');
  assert.equal(g.dominance, 0);
  assert.equal(g.gridCharge, 0);
  assert.equal(g.capacity, 300, 'a corrupt researchedTechs still yields the base capacity');
  assert.equal(g.aetherCores, 0);
  assert.equal(g.religionDeclared, false);
  assert.equal(g.imperatorGod, false);

  const outOfRange = patch({
    faithLevel: 425,
    dominance: -50,
    energyStockpile: 9999,
    resources: { ...base().resources, aetherCores: -4 },
  });
  const clamped = aetherGridSnapshot(outOfRange);
  assert.equal(clamped.faith, 100, 'faith clamps to 100');
  assert.equal(clamped.dominance, 0, 'dominance clamps to 0');
  assert.equal(clamped.gridCharge, 300, 'grid charge clamps to capacity');
  assert.equal(clamped.aetherCores, 0, 'cores floor at zero');
  assert.equal(clamped.faithTierLabel, 'Universal Faith');

  const noCampaign = undefined as unknown as CampaignState;
  assert.doesNotThrow(() => aetherSanctuaryBoard(noCampaign));
  assert.doesNotThrow(() => flamenAetherisLine(noCampaign));
  assert.equal(/NaN|undefined|Infinity/.test(JSON.stringify(aetherSanctuaryBoard(broken))), false);
  assert.equal(
    /NaN|undefined|Infinity/.test(
      [
        aetherSanctuaryBlurb(broken),
        flamenAetherisBlurb(broken),
        aetherSanctuaryStatsLine(broken),
        flamenAetherisStatsLine(broken),
        flamenAetherisLine(broken),
      ].join(' '),
    ),
    false,
  );
}],
  ['stats lines and blurbs read the same live grid, and the story stays pure', async () => {
  const loud = patch({
    faithLevel: 72,
    dominance: 41,
    religionDeclared: true,
    imperatorGod: true,
    energyStockpile: 145,
    resources: { ...base().resources, aetherCores: 7 },
  });
  const sanctuaryStats = aetherSanctuaryStatsLine(loud);
  assert.ok(sanctuaryStats.includes('Faith 72/100'));
  assert.ok(sanctuaryStats.includes('Established Cult'));
  assert.ok(sanctuaryStats.includes('Dominance 41%'));
  assert.ok(sanctuaryStats.includes('145/300'));
  assert.ok(sanctuaryStats.includes('7 cores'));

  assert.ok(flamenAetherisStatsLine(loud).includes('Voice of the God-Imperator'));
  assert.ok(
    flamenAetherisStatsLine(patch({ religionDeclared: true, imperatorGod: false })).includes(
      'Priest of a mortal creed',
    ),
  );
  assert.ok(flamenAetherisStatsLine(base()).includes('Keeper of an undeclared coil'));

  const sanctuaryBlurb = aetherSanctuaryBlurb(loud);
  assert.ok(sanctuaryBlurb.includes('72/100'));
  assert.ok(sanctuaryBlurb.includes('145 of 300'));
  assert.ok(sanctuaryBlurb.includes('7 Aether cores'));
  assert.ok(sanctuaryBlurb.includes('proclaimed God'));
  const flamenBlurb = flamenAetherisBlurb(loud);
  assert.ok(flamenBlurb.includes('72/100'));
  assert.ok(flamenBlurb.includes('145 of 300'));
  assert.ok(flamenBlurb.includes('7 Aether cores'));

  const story = await readStory();
  assert.equal(/from ['"](react|three)['"]/.test(story), false, 'story is pure (no React/Three imports)');
  assert.equal(/localStorage|window\.|document\./.test(story), false, 'story touches no DOM or save storage');
}],
  ['the world view wires the Aetherium: landmark, camera, jump map, entities, board, bubble, keeper', async () => {
  const world = await readWorld();
  assert.ok(world.includes("from '../game/aetherSanctuaryStory';"), 'world imports aetherSanctuaryStory');
  for (const name of [
    'AETHER_SANCTUARY_NAME',
    'AETHER_SUBTITLE',
    'AETHER_FLAMEN_NAME',
    'AETHER_FLAMEN_SUBTITLE',
    'AETHER_CATEGORY',
    'AETHER_ACTION_LABEL',
    'AETHER_LANDMARK_LABEL',
    'AETHER_SITE',
    'AETHER_SANCTUARY_YAW',
    'AETHER_FLAMEN_OFFSET',
    'AETHER_FLAMEN_WORLD',
    'AETHER_INTERACT_RADIUS',
    'aetherSanctuaryBlurb',
    'flamenAetherisBlurb',
    'aetherSanctuaryStatsLine',
    'flamenAetherisStatsLine',
    'aetherSanctuaryBoard',
    'flamenAetherisLine',
  ]) {
    assert.ok(world.includes(name), `world imports/uses ${name}`);
  }

  // Landmark: the original union pins survive; 'aether' is appended via an alias.
  assert.ok(world.includes("  | 'marble'\n  | 'nocturne'\n  | 'offices';"), 'Nocturne union pin survives');
  assert.ok(world.includes("| 'offices';"), 'offices union pin survives');
  assert.ok(world.includes("  | 'chancery'\n"), 'chancery union pin survives');
  assert.ok(world.includes("export type WorldLandmarkId = BaseWorldLandmarkId | 'aether' | 'madchen';"));
  assert.ok(world.includes('  aether: {\n    label: AETHER_LANDMARK_LABEL,'), 'aether camera uses the shared landmark label');
  assert.ok(
    world.indexOf('  aether: {') > world.indexOf("offices: { label: 'Doctrinal Offices', pos: [0, 7.2, 13.5], target: [0, 0.4, 2.6] },"),
    'aether camera is appended after the offices literal',
  );
  const aetherCam = world.slice(world.indexOf('  aether: {'), world.indexOf('};', world.indexOf('  aether: {')));
  assert.match(aetherCam, /pos: \[[-\d., ]+\]/);
  assert.match(aetherCam, /target: \[[-\d., ]+\]/);
  assert.ok(world.includes("aether: 'entity_flamen_aetheris',"), 'jumpToLandmark maps aether to the Flamen');
  assert.equal(world.includes('voiceSpeakerForEntity'), false, 'voice mapping removed with TTS');
  assert.equal(
    world.includes("if (id === 'entity_sanctuary_aetheris' || id === 'entity_flamen_aetheris') return 'narrator';"),
    false,
    'no dossier voice casting remains for the sanctuary actors',
  );

  // Entities.
  assert.ok(world.includes("| 'Aetheric Faith'"), 'Aetheric Faith is in the WorldEntityMetadata union');
  assert.ok(world.includes("id: 'entity_sanctuary_aetheris',"));
  assert.ok(world.includes("id: 'entity_flamen_aetheris',"));
  assert.ok(world.includes('name: AETHER_SANCTUARY_NAME,'));
  assert.ok(world.includes('name: AETHER_FLAMEN_NAME,'));
  assert.ok(world.includes('subtitle: AETHER_SUBTITLE,'));
  assert.ok(world.includes('subtitle: AETHER_FLAMEN_SUBTITLE,'));
  assert.ok(world.includes('category: AETHER_CATEGORY,'));
  assert.ok(world.includes('description: aetherSanctuaryBlurb(campaign),'));
  assert.ok(world.includes('description: flamenAetherisBlurb(campaign),'));
  assert.ok(world.includes('statsLine: aetherSanctuaryStatsLine(campaign),'));
  assert.ok(world.includes('statsLine: flamenAetherisStatsLine(campaign),'));
  assert.ok(world.includes('imagePath: ASSET_PATHS.loreSanctuary,'), 'uses the existing sanctuary plate');
  assert.ok(world.includes('position: [AETHER_SITE.x, 0, AETHER_SITE.z],'));
  assert.ok(world.includes('position: [AETHER_FLAMEN_WORLD.x, 0, AETHER_FLAMEN_WORLD.z],'));
  assert.ok(world.includes('step.x - AETHER_FLAMEN_WORLD.x'));
  assert.ok(world.includes('step.z - AETHER_FLAMEN_WORLD.z'));
  assert.ok(world.includes('aetherSanctuaryGroup.rotation.y = AETHER_SANCTUARY_YAW;'));
  assert.equal((world.match(/imagePath: ASSET_PATHS\.loreSanctuary,/g) ?? []).length, 2);
  for (const bad of ['loreEugenicist', 'loreChemistViceVaults', 'loreMedicusAnimiAsylum', 'loreDamnatioAdBestias', 'loreLibitinariusMortuary']) {
    assert.equal(world.includes(`imagePath: ASSET_PATHS.${bad},`), false, `${bad} stays out of the world view`);
  }

  // Build block: district plate, keeper, pickables, ink outline, one hardware-only light.
  const start = world.indexOf('// ==================== 7a6. SANCTUARIUM AETHERIS');
  const end = world.indexOf('// ==================== 8. COMBAT VFX MANAGER', start);
  assert.ok(start > 0 && end > start, 'sanctuary block sits after the Civic Quarter and before the VFX layer');
  const block = world.slice(start, end);
  assert.ok(block.includes("addStaticLabel(aetherSanctuaryGroup, 'SANCTUARIUM AETHERIS'"), 'district label');
  assert.ok(block.includes("addStaticLabel(aetherFlamenSlot, 'FLAMEN AETHERIS'"), 'keeper label');
  assert.ok(block.includes('AETHER_SUBTITLE'), 'district subtitle');
  assert.ok(block.includes('AETHER_FLAMEN_SUBTITLE'), 'keeper subtitle');
  assert.ok(block.includes('addInkOutline(aetherSanctuaryGroup);'), 'ink outline on the sanctuary');
  assert.ok(block.includes("attachPickableTo(staticPickables, aetherSanctuaryGroup, 'entity_sanctuary_aetheris');"));
  assert.ok(block.includes("attachPickableTo(staticPickables, aetherFlamenSlot, 'entity_flamen_aetheris');"));
  assert.ok(block.includes('buildArticulatedHumanoid('), 'procedural Flamen fallback is built');
  assert.ok(block.includes("'/models/aether_flamen.glb'"), 'Blender Flamen GLB takes over the slot');
  assert.ok(block.includes('data-aether-flamen-loaded'), 'load marker is set on success');
  assert.ok(block.includes('aetherFlamenFallback.root.visible = false;'), 'fallback yields to the GLB');
  assert.ok(block.includes('addInkOutline(flamenModel);'), 'GLB takes the ink outline');
  assert.ok(block.includes('staticPickables.push(flamenModel);'), 'GLB becomes pickable');
  assert.ok(block.includes('envMapIntensity = 0.9'), 'GLB material envMapIntensity');
  assert.ok(world.includes('aetherFlamenDisposed = true;'), 'loader disposal flag reset in cleanup');
  assert.ok(block.includes("slot.name = 'aether_flamen_slot'") || block.includes("aetherFlamenSlot.name = 'aether_flamen_slot'"));
  assert.ok(block.includes('scene.add(aetherSanctuaryGroup);'));
  assert.ok(block.includes('if (!isSoftwareGl)'));
  const lightAt = block.indexOf('new THREE.PointLight');
  assert.ok(lightAt > 0, 'a cyan Aether point light exists');
  assert.ok(block.indexOf('if (!isSoftwareGl)') < lightAt, 'the point light is hardware-only');
  assert.equal((block.match(/new THREE\.PointLight/g) ?? []).length, 1, 'exactly one, hardware-only light');
  assert.ok(world.includes('aetherCore.rotation.y = simElapsed'), 'core group precesses in the animate loop');
  assert.ok(world.includes('aetherCoreMesh.rotation.y = simElapsed'), 'faceted core spins in the animate loop');
  assert.ok(world.includes('aetherCore.position.y ='), 'core bobs in the animate loop');
  assert.ok(world.includes('aetherGyroRings[i].rotation.x ='), 'gyroscope rings counter-rotate');

  // Animate-loop proximity + per-frame motion.
  assert.ok(world.includes('const [nearFlamen, setNearFlamen] = useState(false);'));
  assert.ok(world.includes('const nearFlamenRef = useRef(false);'));
  assert.ok(world.includes('nextNearFlamen'));
  assert.ok(world.includes('setNearFlamen(nextNearFlamen);'));
  assert.ok(world.includes('AETHER_INTERACT_RADIUS'));
  assert.ok(world.includes('reducedMotion'), 'animate loop still respects reduced motion');

  // Status bubble.
  assert.ok(world.includes('data-testid="aether-bubble"'));
  assert.ok(world.includes('role="status"'));
  assert.ok(world.includes('data-testid="aether-bubble-text"'));
  assert.ok(world.includes('FLAMEN AETHERIS'));
  assert.ok(world.includes('Keeper of the Coil'));
  assert.ok(world.includes('{flamenAetherisLine(campaign)}'));
  assert.match(world, /nearFlamen && !nearExaminator && !nearLibitinarius && !nearNocturne/);

  // Dossier board for both new entities.
  assert.ok(world.includes('data-testid="aether-grid-board"'));
  assert.ok(world.includes('data-testid={`aether-grid-row-${row.id}`}'));
  assert.ok(world.includes('data-testid="aether-flamen-line"'));
  assert.ok(world.includes('aetherSanctuaryBoard(campaign)'));
  assert.ok(
    world.includes(
      "selectedEntity.id === 'entity_sanctuary_aetheris' || selectedEntity.id === 'entity_flamen_aetheris'",
    ),
    'the board renders for both new entities',
  );
  // Wave 7's label gate pins exactly six overview district plates, so the
  // SANCTUARIUM AETHERIS plate stays in the close-up 'other' LOD tier (visible
  // ≤ 9.5 m; the aether camera sits ~7.2 m from it) rather than district tier.
  assert.ok(world.includes("addStaticLabel(aetherSanctuaryGroup, 'SANCTUARIUM AETHERIS'"), 'the sanctuary plate is added');
  const labelReturnStart = world.indexOf('return /Basilica', world.indexOf('function isDistrictLabel'));
  const labelReturn = world.slice(labelReturnStart, world.indexOf(';', labelReturnStart));
  assert.equal(/SANCTUARIUM/i.test(labelReturn), false, 'the six-plate district gate stays intact');

  // Landmark gate compatibility: the existing chancery camera literal still holds.
  assert.ok(
    world.includes(
      "    label: 'Chancery of the Veil · Cursus Honorum',\n    pos: [-7.0, 4.2, -5.0],\n    target: [-6.0, 1.5, -9.7],",
    ),
  );
  assert.ok(world.includes("chancery: 'entity_chancery',"));
}],
];






test('aetherSanctuaryStory.test.ts — 6 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'aetherSanctuaryStory.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
