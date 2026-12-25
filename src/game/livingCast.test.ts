// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import * as THREE from 'three';
import { createInitialCampaign } from './strategyEngine';
import {
  HIGH_RES_CAST_MODELS,
  HIGH_RES_RAG_MESH_PREFIX,
  ancillaModelForSlaveUnit,
  heirModelIdForGender,
  hideHighResRag,
  highResCastHeight,
  liftArenaGearToHighRes,
  resolveLivingRetinue,
  retinueFormationPoint,
} from '../components/world3d/livingCast';
import type { CampaignState } from './types';

const ROOT = process.cwd();
const sha256 = (data: Buffer) => createHash('sha256').update(data).digest('hex');
const PROFILE = {
  name: 'Living Cast Tester', gender: 'female' as const, roleId: 'tactician' as const,
  companionId: 'sentinel' as const, sigilId: 'trident' as const,
  traitIds: ['silver_tongued' as const],
};

function glbJson(data: Buffer): { meshes?: { primitives?: { indices?: number; attributes: Record<string, number> }[] }[]; accessors?: { count: number }[] } {
  assert.equal(data.toString('ascii', 0, 4), 'glTF', 'a binary GLB magic header');
  assert.equal(data.readUInt32LE(4), 2, 'glTF 2.0 binary');
  assert.equal(data.readUInt32LE(8), data.length, 'GLB declared byte length');
  const jsonLength = data.readUInt32LE(12);
  assert.equal(data.readUInt32LE(16), 0x4e4f534a, 'first GLB chunk is JSON');
  return JSON.parse(data.subarray(20, 20 + jsonLength).toString('utf8').trim());
}

function triangleCount(glb: ReturnType<typeof glbJson>): number {
  let triangles = 0;
  for (const mesh of glb.meshes || []) {
    for (const primitive of mesh.primitives || []) {
      const count = primitive.indices === undefined
        ? (glb.accessors?.[primitive.attributes.POSITION]?.count || 0)
        : (glb.accessors?.[primitive.indices]?.count || 0);
      triangles += Math.floor(count / 3);
    }
  }
  return triangles;
}

function campaignFixture(): CampaignState {
  const c = createInitialCampaign(PROFILE);
  const ally = c.autonomousAgents.find((agent) => agent.gender === 'female') || c.autonomousAgents[0];
  assert.ok(ally, 'the initial campaign includes autonomous agents');
  c.activeAllySupport = {
    id: ally.id, name: ally.name, roleTag: ally.officeTitle, source: 'Citizen', attack: 24, maxHp: 64,
  };
  c.slaves = [...c.slaves, {
    id: 'slave_unit_lyra', name: 'Lyra the Unbroken', gender: 'male', origin: 'Unit fixture',
    capturedCycle: 1, stats: { might: 50, agility: 50, intellect: 50, charisma: 50, cunning: 50, resilience: 50, luck: 50 }, working: false, health: 86, workRate: 50, rations: 'full',
  }];
  c.activeSlaveId = 'slave_unit_lyra';
  const pet = c.pets.find((entry) => entry.id === c.activePetId);
  assert.ok(pet, 'the initial campaign includes the active pet');
  c.arenaWeaponLoadouts = {
    ...(c.arenaWeaponLoadouts || {}),
    ['ally:' + ally.id]: 'rubber_chicken',
    ['slave:' + c.activeSlaveId]: 'cap_and_bells',
    ['beast:' + pet.id]: 'pacifier_scepter',
  };
  return c;
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['all nine high-resolution cast sources exist and carry detailed glTF 2.0 geometry', () => {
  const ids = Object.keys(HIGH_RES_CAST_MODELS).sort();
  assert.deepEqual(ids, ['ancilla_alba', 'ancilla_bronze', 'ancilla_oliva', 'ancilla_umbra', 'barbarian_warlord', 'citizen', 'executioner', 'guenevera', 'heir_female', 'heir_male', 'hound', 'imperator', 'jovia', 'lion', 'matrona_consort', 'mercuria', 'murmillo_bulwark', 'praetoria_sentinel', 'psychiatrist', 'retiarius_netcaster', 'scribe', 'sovereign_female', 'sovereign_male', 'speculatrix_shade', 'vanguard']);
  const seen = new Set<string>();
  for (const id of ids) {
    const model = HIGH_RES_CAST_MODELS[id as keyof typeof HIGH_RES_CAST_MODELS];
    assert.match(model.url, /^\/models\/(?:rigged\/)?[a-z0-9_]+\.glb$/);
    assert.equal(seen.has(model.url), false, 'each role maps to a distinct Blender GLB: ' + id);
    seen.add(model.url);
    const path = join(ROOT, 'public', model.url);
    assert.equal(existsSync(path), true, model.url + ' must exist');
    const data = readFileSync(path);
    const glb = glbJson(data);
    const triangles = triangleCount(glb);
    assert.ok(triangles >= 12000, model.url + ' must be a high-resolution mesh (got ' + triangles + ' triangles)');
    assert.ok(data.length > 250000, model.url + ' must not be a placeholder GLB');
  }
}],
  ['the two new beast GLBs match the Blender manifest byte-for-byte', () => {
  const manifest = JSON.parse(readFileSync(join(ROOT, 'docs/blender/living_cast_manifest.json'), 'utf8')) as {
    assets: { asset: string; glb: { path: string; bytes: number; sha256: string }; tris: number }[];
  };
  assert.equal(manifest.assets.length, 2);
  for (const asset of manifest.assets) {
    const data = readFileSync(join(ROOT, asset.glb.path));
    assert.equal(data.length, asset.glb.bytes, asset.asset + ' byte count');
    assert.equal(sha256(data), asset.glb.sha256, asset.asset + ' sha256');
    assert.equal(triangleCount(glbJson(data)), asset.tris, asset.asset + ' triangle count');
    assert.equal(HIGH_RES_CAST_MODELS[asset.asset.includes('lion') ? 'lion' : 'hound'].sourceUrl, '/models/' + asset.glb.path.split('/').pop());
    assert.match(HIGH_RES_CAST_MODELS[asset.asset.includes('lion') ? 'lion' : 'hound'].url, /\/models\/rigged\//);
  }
}],
  ['active ally, slave and pet resolve in order with their real loadout gear', () => {
  const c = campaignFixture();
  const members = resolveLivingRetinue(c);
  assert.deepEqual(members.map((m) => m.kind), ['ally', 'slave', 'pet']);
  assert.equal(members[0].modelId, 'vanguard', 'a female ally gets the vanguard mesh');
  assert.equal(members[1].modelId, 'citizen', 'a male slave gets the veteran citizen mesh');
  assert.equal(members[0].gearId, 'rubber_chicken');
  assert.equal(members[0].gearName, 'Ceremonial Rubber Chicken');
  assert.equal(members[1].gearId, 'cap_and_bells');
  assert.equal(members[2].gearId, 'pacifier_scepter');
  assert.equal(members[2].modelId, 'hound', 'the default Molossian hound uses the bespoke hound');
  assert.match(members[0].roleTag, /Battle-bound/);
  assert.equal(members.filter((m) => m.gearId).length, 3);
}],
  ['a tamed lion maps to the lion mesh and an untamed or unselected unit is omitted', () => {
  const c = campaignFixture();
  c.activeAllySupport = null;
  c.activeSlaveId = null;
  const lion = c.pets.find((p) => p.id === 'beast_nemean_lion');
  assert.ok(lion);
  lion.tamed = true;
  c.activePetId = lion.id;
  const members = resolveLivingRetinue(c);
  assert.equal(members.length, 1);
  assert.equal(members[0].kind, 'pet');
  assert.equal(members[0].modelId, 'lion');
  lion.tamed = false;
  assert.equal(resolveLivingRetinue(c).length, 0);
}],
  ['a spouse ally and an heir ally receive their role tags and gendered high-resolution models', () => {
  const spouse = createInitialCampaign(PROFILE);
  const spouseAgent = spouse.autonomousAgents.find((a) => a.gender === 'female') || spouse.autonomousAgents[0];
  spouse.dynasty.spouseAgentId = spouseAgent.id;
  spouse.activePetId = null; spouse.activeSlaveId = null;
  spouse.activeAllySupport = { id: spouseAgent.id, name: spouseAgent.name, roleTag: 'Consort', source: 'Spouse', attack: 20, maxHp: 60 };
  const consort = resolveLivingRetinue(spouse);
  assert.equal(consort.length, 1);
  assert.equal(consort[0].roleTag, 'Consort · Battle-bound');
  assert.equal(consort[0].modelId, spouseAgent.gender === 'female' ? 'vanguard' : 'citizen');
  const heirCampaign = createInitialCampaign(PROFILE);
  heirCampaign.dynasty.spouseAgentId = null; heirCampaign.activePetId = null; heirCampaign.activeSlaveId = null;
  heirCampaign.dynasty.heirs.push({ id: 'heir_unit_youth', name: 'Heir Unit Youth', gender: 'female' } as unknown as (typeof heirCampaign.dynasty.heirs)[number]);
  heirCampaign.activeAllySupport = { id: 'heir_unit_youth', name: 'Heir Unit Youth', roleTag: 'Heir Apparent', source: 'Child', attack: 18, maxHp: 50 };
  const heir = resolveLivingRetinue(heirCampaign);
  assert.equal(heir[0].roleTag, 'Heir · Battle-bound');
  assert.equal(heir[0].modelId, 'heir_female', 'a daughter uses the bespoke female heir model');
  assert.equal(heirModelIdForGender('female'), 'heir_female');
  assert.equal(heirModelIdForGender('male'), 'heir_male');
  assert.equal(heirModelIdForGender(undefined), 'heir_male');
  heirCampaign.dynasty.heirs.push({ id: 'heir_unit_son', name: 'Heir Unit Son', gender: 'male' } as unknown as (typeof heirCampaign.dynasty.heirs)[number]);
  heirCampaign.activeAllySupport = { id: 'heir_unit_son', name: 'Heir Unit Son', roleTag: 'Heir Apparent', source: 'Child', attack: 18, maxHp: 50 };
  const son = resolveLivingRetinue(heirCampaign);
  assert.equal(son[0].modelId, 'heir_male', 'a son uses the bespoke male heir model, not a generic soldier or spouse');
}],
  ['formation points stay at a stable lateral offset behind the hero through rotation', () => {
  const origin = retinueFormationPoint(3, -2, 0, 0);
  assert.ok(Math.abs(origin.x - (3 - 0.92)) < 1e-9);
  assert.ok(Math.abs(origin.z - (-2 - 1.45)) < 1e-9);
  for (const yaw of [0, 0.7, Math.PI / 2, Math.PI, -1.3]) {
    const points = [0, 1, 2, 3, 4, 5].map((i) => retinueFormationPoint(3, -2, yaw, i));
    const keys = new Set(points.map((p) => p.x.toFixed(3) + ',' + p.z.toFixed(3)));
    assert.equal(keys.size, 6, 'six slots remain distinct at yaw ' + yaw);
    for (const [i, point] of points.entries()) {
      const distance = Math.hypot(point.x - 3, point.z + 2);
      const row = Math.floor(i / 2);
      assert.ok(Math.abs(distance - Math.hypot(0.92 + row * 0.52, 1.45 + row * 0.95)) < 1e-9);
    }
  }
}],
  ['a worn arena prop is lifted to the high-res rig scale and made visible, idempotently', () => {
  const root = new THREE.Group();
  root.position.set(5, 0, -3);
  const bone = new THREE.Group(); bone.position.set(0.3, 0.8, 0.1); root.add(bone);
  const prop = new THREE.Group(); prop.name = 'arena_gear_rubber_chicken'; prop.userData.gearId = 'rubber_chicken';
  prop.position.set(0.1, -0.2, 0.05);
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial()); mesh.visible = false; prop.add(mesh);
  bone.add(prop); root.updateMatrixWorld(true);
  const beforeWorld = new THREE.Vector3(); prop.getWorldPosition(beforeWorld);
  const lifted = liftArenaGearToHighRes(root, 1.85, 1);
  assert.equal(lifted, 1, 'the worn prop is lifted once');
  assert.equal(prop.parent, root, 'the prop is reparented to the high-res rig root');
  assert.equal(prop.userData.highResGearLift, true);
  assert.equal(mesh.visible, true, 'the inherited old-rig hidden flag is cleared');
  assert.ok(Math.abs(prop.scale.x - 1.85 / 1.28) < 1e-9);
  const afterWorld = new THREE.Vector3(); prop.getWorldPosition(afterWorld);
  const expected = root.position.clone().add(beforeWorld.clone().sub(root.position).multiplyScalar(1.85 / 1.28));
  assert.ok(afterWorld.distanceTo(expected) < 1e-6, 'lift scales the prop about the rig root, not the world origin');
  assert.equal(liftArenaGearToHighRes(root, 1.85, 1), 0, 'lifting twice is a no-op');
}],
  ['world wiring exposes complete high-res coverage, retinue diagnostics and visible dice', () => {
  const view = readFileSync(join(ROOT, 'src/components/ImperiumWorld3DView.tsx'), 'utf8');
  assert.ok(view.includes('data-highres-cast-eligible'));
  assert.ok(view.includes('data-highres-cast-applied'));
  assert.ok(view.includes('data-arena-highres-eligible'));
  assert.ok(view.includes('data-arena-skeletal-meshes'));
  assert.ok(view.includes('data-arena-skeletal-state'));
  assert.ok(view.includes('data-highres-skeletal-animators'));
  assert.ok(view.includes('highResCast.updateAnimations(dt, reducedMotion)'));
  assert.ok(view.includes('arenaDuelSim.step('));
  assert.ok(view.includes('arenaCrowdGesture'));
  const actorAnimator = readFileSync(join(ROOT, 'src/components/scene3d/actorAnimator.ts'), 'utf8');
  assert.ok(actorAnimator.includes('root.userData.actorAnimController = this'));
  assert.ok(view.includes('data-living-retinue-max-distance'));
  assert.ok(view.includes('data-arena-humiliation-gear'));
  assert.ok(view.includes('liftArenaGearToHighRes('));
  assert.ok(!view.includes('Humiliation &middot;'));
  const ceremony = readFileSync(join(ROOT, 'src/components/DomusCeremony3D.tsx'), 'utf8');
  const war = readFileSync(join(ROOT, 'src/components/WarTableView.tsx'), 'utf8');
  assert.ok(ceremony.includes('domus-luck-dice'));
  assert.ok(war.includes('war-table-luck-die'));
  assert.ok(ceremony.includes('rollToFace(roll as number, 100)'));
}],
  ['mercuria joins the slave pool with a bare rip variant for the Humiliations stage', () => {
  // t84 — one GLB, two skinned meshes (BODY_mercuria + RAG_mercuria). The
  // Humiliations rip hides the RAG mesh on the live clone: no bare id exists.
  assert.ok(HIGH_RES_CAST_MODELS.mercuria.url === '/models/rigged/mercuria_rigged.glb' && (HIGH_RES_CAST_MODELS as Record<string, unknown>).mercuria_bare === undefined && HIGH_RES_RAG_MESH_PREFIX === 'RAG', 'mercuria is one id and her removable gown mesh is the RAG_<id> one');
  const rig = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1)); body.name = 'BODY_mercuria';
  const rag = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1)); rag.name = 'RAG_mercuria';
  rag.position.set(0, 1, 0);
  rig.add(body, rag); rig.updateMatrixWorld(true);
  const rip = hideHighResRag(rig);
  assert.equal(rip.meshes, 1, 'the RAG_mercuria mesh is found beneath the clone');
  assert.ok(rag.visible === false && body.visible === true, 'the gown mesh is hidden on the live clone and the BODY mesh stays visible');
  assert.ok(rip.center && Math.abs(rip.center.y - 1) < 1e-6, 'the cloth burst is centred on the gown bounds');
  assert.equal(hideHighResRag(rig).center, null, 'hiding twice leaves nothing more to burst');
  // The FNV-1a slave pool now hands out mercuria, so some deterministic unit
  // id wears her on the sand — exactly what the Humiliations rip probes for.
  let wearer: string | null = null;
  for (let i = 0; i < 200; i += 1) {
    const id = 'slave_rip_probe_' + i;
    if (ancillaModelForSlaveUnit(id) === 'mercuria') {
      wearer = id;
      break;
    }
  }
  assert.ok(wearer, 'the slave pool must include mercuria');
  // Tearing the gown must not rescale the rig: BODY and RAG share a bind pose.
  const hClothed = highResCastHeight('mercuria', 1);
  assert.ok(Math.abs(hClothed - 1.6501) < 0.01, 'the gown rip never rescales the rig');
}],
];








test('livingCast.test.ts — 9 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'livingCast.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});