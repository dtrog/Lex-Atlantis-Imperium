// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as cloneSkinnedObject } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { CLOTHED_SLAVE_MODEL_IDS, HIGH_RES_CAST_MODELS, HighResCastLibrary } from '../components/world3d/livingCast';
import {
  SKELETAL_ATTACK_VARIANTS, SKELETAL_CLIP_DURATIONS, SKELETAL_CLIP_NAMES, SkinnedCastAnimator, buildSkinnedCastClips,
  type SkeletalKind,
} from '../components/world3d/skinnedCastAnimation';

const ROOT = process.cwd();
const HUMAN_BONES = ['cape','chest','footL','footR','foreArmL','foreArmR','handL','handR','head','neck','pelvis','root','shinL','shinR','spine','thighL','thighR','upperArmL','upperArmR'].sort();
const BEAST_BONES = ['foreLowerL','foreLowerR','forePawL','forePawR','foreUpperL','foreUpperR','head','hindLowerL','hindLowerR','hindPawL','hindPawR','hindUpperL','hindUpperR','jaw','neck','root','spine','tail1','tail2','tail3'].sort();

interface GlbJson { meshes?: { primitives?: { attributes: Record<string, number> }[] }[]; skins?: { joints: number[] }[]; nodes?: { name?: string; mesh?: number }[]; animations?: unknown[]; }
function glbJson(data: Buffer): GlbJson {
  assert.equal(data.toString('ascii', 0, 4), 'glTF');
  assert.equal(data.readUInt32LE(4), 2);
  assert.equal(data.readUInt32LE(8), data.length);
  assert.equal(data.readUInt32LE(16), 0x4e4f534a);
  return JSON.parse(data.subarray(20, 20 + data.readUInt32LE(12)).toString('utf8').trim()) as GlbJson;
}

function loadGlb(path: string): Promise<GLTF> {
  const data = readFileSync(join(ROOT, 'public', path));
  // Rigged GLBs may embed a texture atlas; Node has no DOM Image, so drop the
  // texture references and parse skin, geometry and weights only.
  const jsonLength = data.readUInt32LE(12);
  const json = JSON.parse(data.subarray(20, 20 + jsonLength).toString('utf8').trim());
  const strip = (node: unknown) => {
    if (Array.isArray(node)) node.forEach(strip);
    else if (node && typeof node === 'object') {
      for (const key of Object.keys(node as Record<string, unknown>)) {
        const value = (node as Record<string, unknown>)[key];
        if (/Texture$/.test(key) && value && typeof value === 'object' && 'index' in value) delete (node as Record<string, unknown>)[key];
        else strip(value);
      }
    }
  };
  strip(json);
  delete json.images; delete json.textures; delete json.samplers;
  const jsonChunk = Buffer.from(JSON.stringify(json), 'utf8');
  const padded = Buffer.concat([jsonChunk, Buffer.alloc((4 - (jsonChunk.length % 4)) % 4, 0x20)]);
  const header = Buffer.from(data.subarray(0, 20));
  header.writeUInt32LE(padded.length, 12);
  header.writeUInt32LE(data.length - jsonLength + padded.length, 8);
  const rebuilt = Buffer.concat([header, padded, data.subarray(20 + jsonLength)]);
  const bytes = rebuilt.buffer.slice(rebuilt.byteOffset, rebuilt.byteOffset + rebuilt.byteLength) as ArrayBuffer;
  return new Promise((resolve, reject) => {
    new GLTFLoader().parse(bytes, '', (gltf) => resolve(gltf), (err) => reject(err));
  });
}

function bonesOf(root: THREE.Object3D): THREE.Bone[] {
  const bones: THREE.Bone[] = [];
  root.traverse((item) => { if ((item as THREE.Bone).isBone) bones.push(item as THREE.Bone); });
  return bones;
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['all nine rigged GLBs have one skin, expected joints, weighted primitives and no baked animations', () => {
  for (const id of Object.keys(HIGH_RES_CAST_MODELS) as (keyof typeof HIGH_RES_CAST_MODELS)[]) {
    const model = HIGH_RES_CAST_MODELS[id];
    assert.match(model.url, /^\/models\/rigged\/[a-z0-9_]+\.glb$/);
    const raw = glbJson(readFileSync(join(ROOT, 'public', model.url)));
    assert.equal(raw.skins?.length, 1, model.url + ': one skin');
    // t84 — the seven slave GLBs carry two skinned meshes on the same skin:
    // BODY_<id> (skin, hair, shoes) and RAG_<id> (the removable gown). Every
    // other cast member is still one skinned mesh.
    const slaveBody = (CLOTHED_SLAVE_MODEL_IDS as readonly string[]).includes(id);
    const meshNodes = (raw.nodes || []).filter((node) => node.mesh !== undefined).map((node) => node.name || '').sort();
    assert.deepEqual(
      { meshes: raw.meshes?.length, meshNodes: slaveBody ? meshNodes : null },
      { meshes: slaveBody ? 2 : 1, meshNodes: slaveBody ? ['BODY_' + id, 'RAG_' + id] : null },
      model.url + ': one skinned mesh (BODY_ + RAG_ on one skin for a t84 slave)',
    );
    assert.equal(raw.animations?.length ?? 0, 0, model.url + ': skeletal clips are built at runtime');
    const joints = raw.skins![0].joints.map((i) => raw.nodes?.[i]?.name || '').sort();
    assert.deepEqual(joints, id === 'hound' || id === 'lion' ? BEAST_BONES : HUMAN_BONES, model.url + ': joint set');
    const primitives = raw.meshes!.flatMap((mesh) => mesh.primitives || []);
    assert.ok(primitives.length >= 11, model.url + ': material splits retained');
    for (const primitive of primitives) {
      assert.ok(primitive.attributes.JOINTS_0 !== undefined, model.url + ': JOINTS_0 on every primitive');
      assert.ok(primitive.attributes.WEIGHTS_0 !== undefined, model.url + ': WEIGHTS_0 on every primitive');
    }
  }
}],
  ['a real rigged humanoid produces six clips and the mixer rotates its bones through every state', async () => {
  const gltf = await loadGlb(HIGH_RES_CAST_MODELS.citizen.url);
  let meshes = 0;
  gltf.scene.traverse((item) => { if ((item as THREE.SkinnedMesh).isSkinnedMesh) meshes += 1; });
  assert.ok(meshes >= 1, 'the loader creates real SkinnedMesh nodes');
  assert.equal(bonesOf(gltf.scene).length, 19);
  const built = buildSkinnedCastClips(gltf.scene, 'humanoid');
  assert.ok(built, 'clips build from the exported bones');
  assert.equal(built.kind, 'humanoid');
  assert.deepEqual(Object.keys(built.clips).sort(), [...SKELETAL_CLIP_NAMES].sort());
  assert.equal(built.sampleBone, 'head');
  assert.ok(built.animatedBones.includes('head') && built.animatedBones.includes('foreArmL') && built.animatedBones.includes('thighR'));
  assert.ok(built.trackCount >= 70, 'six clips cover dozens of quaternion tracks');
  for (const name of SKELETAL_CLIP_NAMES) {
    assert.equal(built.clips[name].duration, SKELETAL_CLIP_DURATIONS[name]);
    assert.ok(built.clips[name].tracks.length >= 10);
    assert.ok(built.clips[name].tracks.every((track) => track.name.endsWith('.quaternion')));
  }
  const signatures = new Set<string>();
  for (const variant of SKELETAL_ATTACK_VARIANTS) {
    const clip = built.attackClips[variant];
    assert.ok(clip && clip.tracks.length >= 5, variant + ' has its own skeletal tracks');
    if (variant === 'claw' || variant === 'bite') continue;
    const signature = JSON.stringify(clip.tracks.map((track) => [track.name, ...track.values]));
    assert.ok(!signatures.has(signature), variant + ' is not a duplicate generic attack');
    signatures.add(signature);
  }
  let state: string = 'idle';
  const animator = new SkinnedCastAnimator(gltf.scene, built, { getState: () => state }, 0);
  let idleStep = 0;
  for (let i = 0; i < 4; i += 1) idleStep += animator.update(0.08, false);
  assert.ok(idleStep > 0.0001, 'idle breathing/head scan rotates the head');
  for (const name of SKELETAL_CLIP_NAMES) {
    state = name;
    let step = 0;
    for (let i = 0; i < 4; i += 1) step += animator.update(0.07, false);
    assert.equal(animator.state, name, 'controller state maps to the requested clip');
    assert.ok(step > 0.0001, name + ' clip produces actual bone rotation');
  }
  animator.dispose();

  const leftRoot = cloneSkinnedObject(gltf.scene);
  const rightRoot = cloneSkinnedObject(gltf.scene);
  const variantController = (attackVariant: string) => ({
    getState: () => 'attack',
    getSnapshot: () => ({ state: 'attack', attackVariant, stateTime: 15, stateDuration: 30, progress: 0.5 }),
  });
  const thrust = new SkinnedCastAnimator(leftRoot, built, variantController('thrust'), 0);
  const cleave = new SkinnedCastAnimator(rightRoot, built, variantController('cleave'), 0);
  thrust.update(0.2, false); thrust.update(0, false);
  cleave.update(0.2, false); cleave.update(0, false);
  const thrustArm = leftRoot.getObjectByName('upperArmR')!;
  const cleaveArm = rightRoot.getObjectByName('upperArmR')!;
  assert.ok(thrustArm.quaternion.angleTo(cleaveArm.quaternion) > 0.1, 'controller variant selects a different live bone pose');
  thrust.dispose(); cleave.dispose();
}],
  ['the quadruped rig carries a 20-bone chain and animated jaw/tail; reduced motion scales the mixer', async () => {
  const gltf = await loadGlb(HIGH_RES_CAST_MODELS.hound.url);
  const bones = bonesOf(gltf.scene).map((b) => b.name).sort();
  assert.deepEqual(bones, BEAST_BONES);
  const built = buildSkinnedCastClips(gltf.scene, 'quadruped' as SkeletalKind);
  assert.ok(built);
  assert.equal(built.sampleBone, 'tail1');
  assert.ok(built.animatedBones.includes('jaw') && built.animatedBones.includes('foreUpperL') && built.animatedBones.includes('tail3'));
  const claw = built.attackClips.claw;
  const bite = built.attackClips.bite;
  assert.ok(claw && bite && claw.tracks.length >= 5 && bite.tracks.length >= 5);
  assert.notDeepEqual(claw.tracks.map((track) => [track.name, ...track.values]), bite.tracks.map((track) => [track.name, ...track.values]), 'bite and claw have different skeletal choreography');
  let state = 'idle';
  const controller = { getState: () => state };
  const fastRoot = gltf.scene;
  const slowRoot = cloneSkinnedObject(gltf.scene);
  const fast = new SkinnedCastAnimator(fastRoot, built, controller, 0);
  const slow = new SkinnedCastAnimator(slowRoot, built, controller, 0);
  let fastSum = 0; let slowSum = 0;
  for (let i = 0; i < 6; i += 1) fastSum += fast.update(0.06, false);
  for (let i = 0; i < 6; i += 1) slowSum += slow.update(0.06, true);
  assert.ok(fastSum > 0.0001 && slowSum > 0.0001);
  assert.ok(slowSum < fastSum, 'prefers-reduced-motion slows skeletal motion instead of freezing the pose');
  state = 'attack';
  assert.ok(fast.update(0.05, false) > 0.0001);
  assert.equal(fast.state, 'attack');
  fast.dispose(); slow.dispose();
}],
  ['a real skinned humanoid holds the clamped defeat clip until its controller deliberately leaves defeat', async () => {
  const gltf = await loadGlb(HIGH_RES_CAST_MODELS.citizen.url);
  const built = buildSkinnedCastClips(gltf.scene, 'humanoid');
  assert.ok(built, 'clips build from the exported citizen bones');
  const controller = { value: 'defeat' };
  const animator = new SkinnedCastAnimator(gltf.scene, built, { getState: () => controller.value }, 0);
  for (let i = 0; i < 30; i += 1) animator.update(0.05, false);
  assert.equal(animator.state, 'defeat');
  const head = gltf.scene.getObjectByName('head')!;
  const pelvis = gltf.scene.getObjectByName('pelvis')!;
  const settledHead = head.quaternion.clone();
  const settledPelvis = pelvis.quaternion.clone();
  for (let i = 0; i < 60; i += 1) {
    // A clamped mixer can leave sub-millidegree slerp noise; an upright loop would move radians.
    assert.ok(animator.update(0.05, false) < 0.002, 'the held defeat pose must not drift or loop upright');
  }
  assert.ok(head.quaternion.angleTo(settledHead) < 0.05, 'head remains on the settled fall frame');
  assert.ok(pelvis.quaternion.angleTo(settledPelvis) < 0.05, 'pelvis remains on the settled fall frame');
  assert.equal(animator.state, 'defeat');
  controller.value = 'idle';
  let releaseStep = 0;
  for (let i = 0; i < 8; i += 1) releaseStep += animator.update(0.05, false);
  assert.equal(animator.state, 'idle', 'only the controller can release the fall');
  assert.ok(releaseStep > 0.0001, 'the explicit return to idle is animated, not a pose snap during the hold');
  animator.dispose();
}],
  ['HighResCastLibrary registers one mixer per live owner and reports, prunes and disposes skeletal diagnostics', async () => {
  const gltf = await loadGlb(HIGH_RES_CAST_MODELS.citizen.url);
  const built = buildSkinnedCastClips(gltf.scene, 'humanoid');
  assert.ok(built);
  const state = { value: 'idle' };
  const owner = new THREE.Group();
  const library = new HighResCastLibrary();
  assert.equal(library.registerAnimator(owner, gltf.scene, built, { getState: () => state.value }), true);
  assert.equal(library.registerAnimator(owner, gltf.scene, built, null), false, 'duplicate owner is rejected');
  const idle = library.updateAnimations(0.1, false);
  assert.equal(idle.animatorCount, 1);
  assert.equal(idle.states.idle, 1);
  assert.ok(idle.animatedBones >= 10 && idle.movingCount === 1 && idle.maxBoneStep > 0);
  state.value = 'move';
  const moving = library.updateAnimations(0.1, false);
  assert.equal(moving.states.move, 1);
  assert.equal(library.pruneAnimators(new Set([owner])), 0);
  assert.equal(library.pruneAnimators(new Set()), 1);
  assert.equal(library.animatorCount(), 0);
  library.dispose();
}],
  ['the skeletal runtime is wired to actor controllers and the live arena simulator', () => {
  const view = readFileSync(join(ROOT, 'src/components/ImperiumWorld3DView.tsx'), 'utf8');
  for (const token of ['data-arena-skeletal-meshes','data-arena-skeletal-state','arenaDuelSim.step(','arenaCrowdGesture','highResCast.updateAnimations(dt, reducedMotion)','data-highres-skeletal-animators']) assert.ok(view.includes(token), token);
  const rig = readFileSync(join(ROOT, 'src/components/scene3d/actorAnimator.ts'), 'utf8');
  assert.ok(rig.includes('root.userData.actorAnimController = this'));
}],
  ['walk keeps a soft heel strike and capped swing flexion; fangs ride the head', async () => {
  const flexDeg = (root: THREE.Object3D, upper: string, lower: string, foot: string) => {
    const a = root.getObjectByName(upper)!.getWorldPosition(new THREE.Vector3());
    const b = root.getObjectByName(lower)!.getWorldPosition(new THREE.Vector3());
    const c = root.getObjectByName(foot)!.getWorldPosition(new THREE.Vector3());
    return THREE.MathUtils.radToDeg(b.clone().sub(a).angleTo(c.sub(b)));
  };
  const sampleMove = (root: THREE.Object3D, kind: SkeletalKind) => {
    const built = buildSkinnedCastClips(root, kind);
    assert.ok(built);
    const mixer = new THREE.AnimationMixer(root);
    const clip = built.clips.move;
    return (p: number) => {
      mixer.stopAllAction();
      const action = mixer.clipAction(clip);
      action.loop = THREE.LoopOnce; action.clampWhenFinished = true;
      action.reset().play(); action.time = p * clip.duration * 0.999999; mixer.update(0);
      root.updateMatrixWorld(true);
    };
  };
  // humanoids: every rig must reach the same authored knee angles
  for (const id of ['citizen', 'murmillo_bulwark', 'praetoria_sentinel'] as const) {
    const gltf = await loadGlb(HIGH_RES_CAST_MODELS[id].url);
    const measure = sampleMove(gltf.scene, 'humanoid');
    let peak = 0;
    for (let i = 0; i <= 36; i += 1) {
      measure(i / 36);
      for (const side of ['L', 'R']) peak = Math.max(peak, flexDeg(gltf.scene, 'thigh' + side, 'shin' + side, 'foot' + side));
    }
    // the two legs are half a cycle apart, so L strikes at p=0 and R at p=0.5
    measure(0);
    const contactL = flexDeg(gltf.scene, 'thighL', 'shinL', 'footL');
    measure(0.5);
    const contactR = flexDeg(gltf.scene, 'thighR', 'shinR', 'footR');
    const contact = Math.max(contactL, contactR);
    assert.ok(contact <= 10.1, id + ' heel strike knee ' + contact.toFixed(1) + ' deg must stay under 10 deg');
    measure(0.09);
    const loadingL = flexDeg(gltf.scene, 'thighL', 'shinL', 'footL');
    measure(0.59);
    const loadingR = flexDeg(gltf.scene, 'thighR', 'shinR', 'footR');
    const loading = Math.min(loadingL, loadingR);
    assert.ok(loading >= 14 && loading <= 21, id + ' loading knee ' + loading.toFixed(1) + ' deg should sit in 15-20 deg');
    assert.ok(peak >= 55 && peak <= 65, id + ' swing peak ' + peak.toFixed(1) + ' deg should sit in 55-65 deg');
  }
  // quadrupeds: no leg folds past the 75 deg cap
  for (const id of ['hound', 'lion'] as const) {
    const gltf = await loadGlb(HIGH_RES_CAST_MODELS[id].url);
    const measure = sampleMove(gltf.scene, 'quadruped');
    let peak = 0;
    for (let i = 0; i <= 36; i += 1) {
      measure(i / 36);
      for (const leg of ['foreUpperL', 'foreUpperR', 'hindUpperL', 'hindUpperR']) {
        peak = Math.max(peak, flexDeg(gltf.scene, leg, leg.replace('Upper', 'Lower'), leg.replace('Upper', 'Paw')));
      }
    }
    assert.ok(peak > 45 && peak <= 75.5, id + ' quadruped knee peak ' + peak.toFixed(1) + ' deg must stay at or under 75 deg');
  }
  // fangs are skinned to the head bone (IC-03): a spine-weighted fang row floats off the snout
  for (const id of ['hound', 'lion'] as const) {
    const gltf = await loadGlb(HIGH_RES_CAST_MODELS[id].url);
    let fang = 0;
    gltf.scene.traverse((item) => {
      const mesh = item as THREE.SkinnedMesh;
      if (!mesh.isSkinnedMesh) return;
      const material = mesh.material as THREE.Material;
      if (!/fang/i.test(material.name)) return;
      const skinIndex = mesh.geometry.getAttribute('skinIndex');
      for (let i = 0; i < skinIndex.count; i += 1) {
        assert.equal(mesh.skeleton.bones[skinIndex.getX(i)].name, 'head', id + ' fang vertex rides the head bone');
        fang += 1;
      }
    });
    assert.ok(fang > 0, id + ' fang material is skinned');
  }
}],
];






test('skinnedCastAnimation.test.ts — 7 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'skinnedCastAnimation.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});