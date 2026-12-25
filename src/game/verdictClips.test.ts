// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { HIGH_RES_CAST_MODELS, prepareVerdictClips } from '../components/world3d/livingCast';
import { contactSeconds } from './arenaFinisher';
import {
  VERDICT_CLIP_DURATIONS,
  VERDICT_CLIP_SOURCES,
  SkinnedCastAnimator,
  buildSkinnedCastClips,
  type SkinnedCastClips,
  type VerdictClipName,
} from '../components/world3d/skinnedCastAnimation';

const ROOT = process.cwd();
const HUMANOIDS = [
  'citizen', 'vanguard', 'executioner', 'heir_female', 'heir_male',
  'murmillo_bulwark', 'retiarius_netcaster', 'barbarian_warlord',
  'speculatrix_shade', 'praetoria_sentinel', 'matrona_consort',
  'sovereign_male', 'sovereign_female', 'imperator',
  'ancilla_alba', 'ancilla_oliva', 'ancilla_umbra', 'ancilla_bronze',
  'guenevera',
] as const;
// Every cast entry that advertises a verdictUrl must have its verdict GLB on disk and in the manifest.
const VERDICT_RIGS = (Object.keys(HIGH_RES_CAST_MODELS) as (keyof typeof HIGH_RES_CAST_MODELS)[]).filter(
  (id) => HIGH_RES_CAST_MODELS[id].verdictUrl,
);
const VERDICT_NAMES: VerdictClipName[] = ['last_breath', 'shame_writhe'];
const HUMAN_BONES = ['cape','chest','footL','footR','foreArmL','foreArmR','handL','handR','head','neck','pelvis','root','shinL','shinR','spine','thighL','thighR','upperArmL','upperArmR'].sort();
const PEAK_BONES = ['chest', 'head', 'upperArmR'] as const;
const MANIFEST = 'docs/blender/arena_lastbreath_manifest.json';

interface VerdictJson {
  nodes?: { name?: string }[];
  meshes?: unknown[];
  materials?: unknown[];
  textures?: unknown[];
  images?: unknown[];
  skins?: unknown[];
  animations?: { name?: string; channels?: unknown[] }[];
}

function readPublic(url: string): Buffer {
  return readFileSync(join(ROOT, 'public', url));
}

function glbJson(data: Buffer): VerdictJson {
  assert.equal(data.toString('ascii', 0, 4), 'glTF');
  assert.equal(data.readUInt32LE(4), 2);
  assert.equal(data.readUInt32LE(8), data.length);
  assert.equal(data.readUInt32LE(16), 0x4e4f534a);
  return JSON.parse(data.subarray(20, 20 + data.readUInt32LE(12)).toString('utf8').trim()) as VerdictJson;
}

function toArrayBuffer(data: Buffer): ArrayBuffer {
  return data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer;
}

/** The executioner's and the six immersive-cast rigged GLBs embed images;
 * GLTFLoader would need a browser image decoder for them. Pose comparison only
 * needs the bones, so strip textures from the JSON chunk in memory (same
 * binary buffer, same skin). */
function withoutTextures(data: Buffer): Buffer {
  const jsonLength = data.readUInt32LE(12);
  const json = JSON.parse(data.subarray(20, 20 + jsonLength).toString('utf8')) as {
    materials?: Array<Record<string, unknown>>;
    textures?: unknown; images?: unknown; samplers?: unknown;
  };
  delete json.textures; delete json.images; delete json.samplers;
  for (const material of json.materials ?? []) {
    const pbr = material.pbrMetallicRoughness as Record<string, unknown> | undefined;
    if (pbr) { delete pbr.baseColorTexture; delete pbr.metallicRoughnessTexture; }
    delete material.normalTexture; delete material.occlusionTexture; delete material.emissiveTexture;
  }
  const body = Buffer.from(JSON.stringify(json), 'utf8');
  const padded = Buffer.concat([body, Buffer.alloc((4 - (body.length % 4)) % 4, 0x20)]);
  const bin = data.subarray(20 + jsonLength);
  const out = Buffer.alloc(20 + padded.length + bin.length);
  data.copy(out, 0, 0, 12);
  out.writeUInt32LE(out.length, 8);
  out.writeUInt32LE(padded.length, 12);
  out.writeUInt32LE(0x4e4f534a, 16);
  padded.copy(out, 20);
  bin.copy(out, 20 + padded.length);
  return out;
}

function parseGlb(bytes: ArrayBuffer): Promise<GLTF> {
  return new Promise((resolve, reject) => {
    new GLTFLoader().parse(bytes, '', (gltf) => resolve(gltf), (error) => reject(error));
  });
}

async function loadVerdict(id: (typeof HUMANOIDS)[number]): Promise<GLTF> {
  const url = HIGH_RES_CAST_MODELS[id].verdictUrl;
  assert.ok(url, id + ': verdictUrl is set');
  return parseGlb(toArrayBuffer(readPublic(url)));
}

async function loadRigged(id: (typeof HUMANOIDS)[number]): Promise<THREE.Object3D> {
  const data = readPublic(HIGH_RES_CAST_MODELS[id].url);
  const gltf = await parseGlb(toArrayBuffer(withoutTextures(data)));
  return gltf.scene;
}

function defeatEnd(clips: SkinnedCastClips): Map<string, THREE.Quaternion> {
  const end = new Map<string, THREE.Quaternion>();
  for (const track of clips.clips.defeat.tracks) {
    if (!track.name.endsWith('.quaternion')) continue;
    end.set(track.name, new THREE.Quaternion().fromArray(track.values, track.values.length - 4).normalize());
  }
  return end;
}

function quaternionAt(track: THREE.KeyframeTrack, index: number): THREE.Quaternion {
  const values = track.values;
  const offset = index < 0 ? values.length + index * 4 : index * 4;
  return new THREE.Quaternion().fromArray(values, offset).normalize();
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['The Last Breath: five armature-only verdict GLBs, within budget, manifest records the real bytes and sha256', () => {
  const manifest = JSON.parse(readFileSync(join(ROOT, MANIFEST), 'utf8')) as {
    files?: { path: string; bytes: number; sha256: string; clips?: { name: string; seconds: number; frames: number; fps: number; tracks: number }[] }[];
    totals?: { files: number; bytes: number; tris: number; textures: number; meshes: number; materials: number };
  };
  let total = 0;
  for (const id of VERDICT_RIGS) {
    const url = HIGH_RES_CAST_MODELS[id].verdictUrl;
    assert.ok(url, id + ': has a verdictUrl');
    assert.match(url!, /^\/models\/verdict\/arena_lastbreath_[a-z_]+\.glb$/);
    const data = readPublic(url!);
    total += data.length;
    assert.ok(data.length <= 120 * 1024, `${id}: ${data.length} B is over 120 KB`);
    const raw = glbJson(data);
    assert.ok(!raw.meshes || raw.meshes.length === 0, id + ': no meshes');
    assert.ok(!raw.materials || raw.materials.length === 0, id + ': no materials');
    assert.ok(!raw.textures || raw.textures.length === 0, id + ': no textures');
    assert.ok(!raw.images || raw.images.length === 0, id + ': no images');
    assert.ok(!raw.skins || raw.skins.length === 0, id + ': armature only, no skin');
    const boneNodes = (raw.nodes ?? []).map((node) => node.name ?? '').filter((name) => HUMAN_BONES.includes(name)).sort();
    assert.deepEqual(boneNodes, HUMAN_BONES, id + ': the 19 humanoid bone nodes are present');
    assert.deepEqual((raw.animations ?? []).map((animation) => animation.name).sort(), ['verdict_last_breath', 'verdict_shame_writhe'], id + ': exactly two clips');
    const entry = manifest.files?.find((file) => file.path === 'public' + url);
    assert.ok(entry, id + ': manifest entry exists');
    const sha = createHash('sha256').update(data).digest('hex');
    assert.equal(entry!.bytes, data.length, id + ': manifest bytes match disk');
    assert.equal(entry!.sha256, sha, id + ': manifest sha256 match disk');
    assert.equal(entry!.clips?.length, 2, id + ': manifest lists both clips');
  }
  assert.ok(total <= 20 * 120 * 1024, `twenty verdict files total ${total} B is over 2,400 KB`);
  assert.equal(manifest.totals?.files, (manifest.files ?? []).length);
  assert.equal(manifest.totals?.bytes, (manifest.files ?? []).reduce((sum, file) => sum + file.bytes, 0));
  assert.equal(manifest.totals?.tris, 0);
  assert.equal(manifest.totals?.meshes, 0);
  for (const id of ['scribe', 'psychiatrist', 'hound', 'lion'] as const) {
    assert.equal(HIGH_RES_CAST_MODELS[id].verdictUrl, undefined, id + ': no verdict clip (low-res / quadruped keep defeat)');
  }
}],
  ['GLTFLoader parses both verdict clips per rig: exact names, durations, ≥16 quaternion tracks that target real bones', async () => {
  for (const id of HUMANOIDS) {
    const gltf = await loadVerdict(id);
    assert.equal(gltf.animations.length, 2, id + ': two animations');
    for (const name of VERDICT_NAMES) {
      const source = VERDICT_CLIP_SOURCES[name];
      const clip = gltf.animations.find((item) => item.name === source);
      assert.ok(clip, `${id}: ${source} exists`);
      assert.ok(Math.abs(clip!.duration - VERDICT_CLIP_DURATIONS[name]) <= 0.02, `${id}: ${source} duration ${clip!.duration} ≈ ${VERDICT_CLIP_DURATIONS[name]}`);
      const quaternionTracks = clip!.tracks.filter((track) => track.name.endsWith('.quaternion'));
      assert.ok(quaternionTracks.length >= 16, `${id}: ${source} quaternion tracks=${quaternionTracks.length}`);
      const targets = new Set(quaternionTracks.map((track) => track.name.slice(0, -'.quaternion'.length)));
      for (const target of targets) assert.ok(HUMAN_BONES.includes(target), `${id}: ${source} targets unknown bone ${target}`);
    }
  }
}],
  ['every verdict clip starts and ends on its rig\'s procedural defeat end pose and rises ≥0.25 rad during 0.15–0.80 s', async () => {
  for (const id of HUMANOIDS) {
    const rig = await loadRigged(id);
    const clips = buildSkinnedCastClips(rig, 'humanoid');
    assert.ok(clips, id + ': procedural clips build');
    const end = defeatEnd(clips!);
    assert.ok(end.has('head.quaternion') && end.has('chest.quaternion') && end.has('upperArmR.quaternion'));
    const gltf = await loadVerdict(id);
    for (const name of VERDICT_NAMES) {
      const clip = gltf.animations.find((item) => item.name === VERDICT_CLIP_SOURCES[name])!;
      for (const track of clip.tracks) {
        if (!track.name.endsWith('.quaternion')) continue;
        // The procedural defeat clip animates 15 bones; the rest keep the
        // rig's rest orientation (same fallback prepareVerdictClips uses).
        const held = end.get(track.name)
          ?? (rig.getObjectByName(track.name.slice(0, -'.quaternion'.length)) as THREE.Bone | null)?.quaternion;
        assert.ok(held, `${id}: ${track.name} has a procedural defeat end pose`);
        const first = quaternionAt(track, 0);
        const last = quaternionAt(track, -1);
        assert.ok(first.angleTo(held!) <= 0.02, `${id} ${name} ${track.name}: first sample ${first.angleTo(held!).toFixed(4)} rad from defeat end`);
        assert.ok(last.angleTo(held!) <= 0.02, `${id} ${name} ${track.name}: last sample ${last.angleTo(held!).toFixed(4)} rad from defeat end`);
      }
      for (const bone of PEAK_BONES) {
        const track = clip.tracks.find((item) => item.name === bone + '.quaternion');
        assert.ok(track, `${id} ${name}: ${bone} track exists`);
        let peak = 0;
        for (let i = 0; i < track!.times.length; i += 1) {
          const time = track!.times[i];
          if (time < 0.15 || time > 0.80) continue;
          peak = Math.max(peak, quaternionAt(track!, i).angleTo(end.get(bone + '.quaternion')!));
        }
        assert.ok(peak >= 0.25, `${id} ${name} ${bone}: peak ${peak.toFixed(3)} rad in 0.15–0.80 s (< 0.25)`);
      }
    }
  }
}],
  ['prepareVerdictClips accepts the shipped citizen assets and rejects a wrong-duration or wrong-pose copy', async () => {
  const rig = await loadRigged('citizen');
  const clips = buildSkinnedCastClips(rig, 'humanoid');
  assert.ok(clips);
  const gltf = await loadVerdict('citizen');
  const prepared = prepareVerdictClips(gltf.animations, rig, clips!);
  assert.deepEqual(Object.keys(prepared).sort(), ['last_breath', 'shame_writhe']);
  assert.equal(prepared.last_breath!.tracks.every((track) => track.name.endsWith('.quaternion')), true);
  const bad = gltf.animations.map((clip) => clip.name === 'verdict_last_breath'
    ? new THREE.AnimationClip(clip.name, clip.duration + 0.2, clip.tracks)
    : clip);
  assert.throws(() => prepareVerdictClips(bad, rig, clips!), /duration/);
  const wrongPose = gltf.animations.map((clip) => {
    if (clip.name !== 'verdict_last_breath') return clip;
    const tracks = clip.tracks.map((track) => track.clone());
    const first = tracks.find((track) => track.name === 'head.quaternion');
    assert.ok(first);
    first!.values[0] = 0; first!.values[1] = 0.7071; first!.values[2] = 0; first!.values[3] = 0.7071;
    return new THREE.AnimationClip(clip.name, clip.duration, tracks);
  });
  assert.throws(() => prepareVerdictClips(wrongPose, rig, clips!), /defeat pose/);
}],
  ['a live mixer plays last_breath over the held defeat: the head rises >= 0.25 m around 0.45 s and settles back', async () => {
  const rig = await loadRigged('citizen');
  const built = buildSkinnedCastClips(rig, 'humanoid');
  assert.ok(built);
  built!.verdictClips = prepareVerdictClips((await loadVerdict('citizen')).animations, rig, built!);
  const controller = { value: 'defeat' };
  const animator = new SkinnedCastAnimator(rig, built!, { getState: () => controller.value }, 0);
  for (let i = 0; i < 60; i += 1) animator.update(0.05, false);
  const baseline = animator.sampleBoneWorldY();
  assert.ok(baseline !== null);
  assert.equal(animator.verdictState, 'idle');
  assert.equal(animator.playVerdictClip('last_breath'), true);
  assert.equal(animator.playVerdictClip('shame_writhe'), false, 'one verdict clip per actor');
  assert.equal(animator.verdictState, 'playing');
  let peak = baseline!;
  let peakAt = 0;
  for (let i = 1; i <= 32; i += 1) {
    animator.update(0.05, false);
    const y = animator.sampleBoneWorldY()!;
    if (y > peak) { peak = y; peakAt = i * 0.05; }
  }
  assert.ok(peak - baseline! >= 0.25, `head rise ${(peak - baseline!).toFixed(3)} m is under 0.25 m`);
  assert.ok(peakAt >= 0.15 && peakAt <= 0.80, `peak at ${peakAt.toFixed(2)} s is outside the rise window`);
  assert.equal(animator.verdictState, 'held', 'clampWhenFinished holds the last frame');
  const held = animator.sampleBoneWorldY()!;
  assert.ok(Math.abs(held - baseline!) <= 0.02, `held head Y ${held.toFixed(3)} vs baseline ${baseline!.toFixed(3)}`);
  animator.releaseVerdictClip();
  assert.equal(animator.verdictState, 'idle');
  for (let i = 0; i < 10; i += 1) animator.update(0.05, false);
  assert.equal(animator.state, 'defeat', 'the controller still owns the held defeat state');
  animator.dispose();
}],
  ['the arena wires verdict clips to the three verdict gates with a fallback attribute', () => {
  const fight = readFileSync(join(ROOT, 'src/components/CombatArena3D.tsx'), 'utf8');
  for (const token of [
    'data-arena-verdict-clip',
    'data-arena-verdict-clip-state',
    "playVerdictClip(actor.rig.root, verdictClipName)",
    'releaseVerdictClip(actor.rig.root)',
    "cineKind === 'humiliation' ? 'shame_writhe' : 'last_breath'",
  ]) assert.ok(fight.includes(token), token);
  const cast = readFileSync(join(ROOT, 'src/components/world3d/livingCast.ts'), 'utf8');
  for (const token of [
    'verdict clips failed; procedural defeat remains',
    'verdictDt: number = dt',
    'playVerdictClip(ownerRoot',
  ]) assert.ok(cast.includes(token), token);
  const clips = readFileSync(join(ROOT, 'src/components/world3d/skinnedCastAnimation.ts'), 'utf8');
  for (const token of ['verdictClips?: Partial<Record<VerdictClipName, THREE.AnimationClip>>', 'playVerdictClip(name: VerdictClipName)', 'releaseVerdictClip(): void']) assert.ok(clips.includes(token), token);
}],
  ['probe getters follow the live mixer: verdict clip time/state, running flag and a clean release', async () => {
  const rig = await loadRigged('citizen');
  const built = buildSkinnedCastClips(rig, 'humanoid');
  assert.ok(built);
  built.verdictClips = prepareVerdictClips((await loadVerdict('citizen')).animations, rig, built);
  const controller = { value: 'defeat' };
  const animator = new SkinnedCastAnimator(rig, built, { getState: () => controller.value }, 0);
  assert.equal(animator.isRunning, false, 'the mixer has not run before its first update');
  assert.equal(animator.mixerTime, 0);
  assert.equal(animator.verdictClipTime, 0);
  assert.equal(animator.verdictState, 'idle');
  for (let i = 0; i < 10; i += 1) animator.update(0.05, false);
  assert.equal(animator.isRunning, true);
  assert.ok(animator.mixerTime >= 0.49, 'mixer time is the real mixer clock');
  assert.equal(animator.playVerdictClip('last_breath'), true);
  const samples: number[] = [];
  for (let i = 0; i < 8; i += 1) {
    assert.ok(animator.update(0.05, false) > 0.0001, 'the verdict clip really poses bones');
    samples.push(animator.verdictClipTime);
  }
  assert.ok(Math.abs(samples[7] - 0.4) <= 0.06, `clip time tracked the mixer (got ${samples[7]})`);
  for (let i = 1; i < samples.length; i += 1) assert.ok(samples[i] > samples[i - 1], 'clip time advances monotonically');
  const mid = animator.describe();
  assert.equal(mid.verdict, 'last_breath');
  assert.equal(mid.verdictState, 'playing');
  assert.equal(mid.verdictTime, animator.verdictClipTime);
  assert.ok(Math.abs(mid.verdictDuration - VERDICT_CLIP_DURATIONS.last_breath) <= 1e-6, 'verdict duration is the clip duration');
  assert.equal(mid.mixerTime, animator.mixerTime);
  assert.equal(mid.isRunning, true);
  assert.equal(animator.playVerdictClip('shame_writhe'), false, 'a second verdict clip cannot replace the live one');
  assert.equal(animator.verdictClipName, 'last_breath');
  for (let i = 0; i < 40; i += 1) animator.update(0.05, false);
  assert.equal(animator.verdictState, 'held');
  assert.ok(Math.abs(animator.verdictClipTime - VERDICT_CLIP_DURATIONS.last_breath) <= 0.02);
  const held = animator.describe();
  assert.equal(held.verdictState, 'held');
  assert.equal(held.verdictTime, animator.verdictClipTime);
  animator.releaseVerdictClip();
  assert.equal(animator.verdictClipName, null);
  assert.equal(animator.verdictClipTime, 0);
  assert.equal(animator.verdictState, 'idle');
  const released = animator.describe();
  assert.equal(released.verdict, null);
  assert.equal(released.verdictState, 'idle');
  assert.equal(released.verdictTime, 0);
  // A second animator that never played a verdict sees none of the first one's time.
  const otherRig = await loadRigged('citizen');
  const otherBuilt = buildSkinnedCastClips(otherRig, 'humanoid');
  assert.ok(otherBuilt);
  otherBuilt.verdictClips = built.verdictClips;
  const other = new SkinnedCastAnimator(otherRig, otherBuilt, { getState: () => 'idle' }, 0);
  for (let i = 0; i < 5; i += 1) other.update(0.05, false);
  assert.equal(other.verdictClipTime, 0);
  assert.equal(other.verdictClipName, null);
  assert.equal(other.verdictState, 'idle');
  assert.equal(other.describe().verdict, null);
  other.dispose();
  animator.dispose();
  assert.equal(animator.isRunning, false);
}],
  ['the Last Breath cape hangs with gravity: world tilt stays under 30 degrees through both verdict clips', async () => {
  // Before the Wave-99 cape re-author (additive torso pitch inherited), the live
  // 0.05 s sampling peaked at 108.0° on last_breath and 98.9° on shame_writhe.
  for (const name of VERDICT_NAMES) {
    const rig = await loadRigged('citizen');
    const built = buildSkinnedCastClips(rig, 'humanoid');
    assert.ok(built);
    built.verdictClips = prepareVerdictClips((await loadVerdict('citizen')).animations, rig, built);
    const animator = new SkinnedCastAnimator(rig, built, { getState: () => 'defeat' }, 0);
    for (let i = 0; i < 60; i += 1) animator.update(0.05, false);
    rig.updateMatrixWorld(true);
    const cape = rig.getObjectByName('cape');
    assert.ok(cape, 'the rig has a cape bone');
    const baseline = cape.getWorldQuaternion(new THREE.Quaternion()).clone();
    assert.equal(animator.playVerdictClip(name), true);
    const duration = VERDICT_CLIP_DURATIONS[name];
    const samples = Math.ceil((duration + 0.05) / 0.05);
    let peak = 0;
    let peakAt = 0;
    for (let i = 1; i <= samples; i += 1) {
      animator.update(0.05, false);
      rig.updateMatrixWorld(true);
      const tilt = cape.getWorldQuaternion(new THREE.Quaternion()).angleTo(baseline);
      if (tilt > peak) { peak = tilt; peakAt = i * 0.05; }
    }
    const degrees = (peak * 180) / Math.PI;
    assert.ok(
      degrees <= 30,
      `${name}: cape world tilt peaks at ${degrees.toFixed(1)}° (${peak.toFixed(3)} rad) at ${peakAt.toFixed(2)} s, above the 30° ceiling`,
    );
    animator.dispose();
  }
}],
  ['the animator probe reports attack variant, duration and the authored contact key from the live snapshot', async () => {
  const rig = await loadRigged('executioner');
  const built = buildSkinnedCastClips(rig, 'humanoid');
  assert.ok(built);
  const snap: { state: string; attackVariant?: string; stateTime: number; stateDuration: number; progress: number } = {
    state: 'attack', attackVariant: 'overhead', stateTime: 0.24, stateDuration: 1.2, progress: 0.2,
  };
  const animator = new SkinnedCastAnimator(rig, built, { getState: () => snap.state, getSnapshot: () => ({ ...snap }) }, 0);
  assert.ok(animator.update(0.05, false) > 0.0001);
  const probe = animator.describe();
  assert.equal(probe.state, 'attack');
  assert.equal(probe.variant, 'overhead');
  assert.equal(probe.stateDuration, 1.2);
  assert.equal(probe.progress, 0.2);
  assert.ok(probe.contactTime !== null);
  assert.equal(probe.contactTime, contactSeconds('overhead', 1.2, 'humanoid'));
  assert.ok(Math.abs(probe.contactTime - 0.672) < 1e-9, 'overhead contact key lands 0.672 s into the 1.2 s strike');
  assert.ok(probe.step > 0.0001, 'a real joint delta is reported');
  snap.state = 'idle';
  animator.update(0.05, false);
  const rest = animator.describe();
  assert.equal(rest.variant, null);
  assert.equal(rest.contactTime, null);
  animator.dispose();
}],
  ['reduced-motion verdict replay: both verdict clips reach held in wall-clock clip duration at 1x speed', async () => {
  for (const name of ['last_breath', 'shame_writhe'] as const) {
    const rig = await loadRigged('citizen');
    const built = buildSkinnedCastClips(rig, 'humanoid');
    assert.ok(built);
    built.verdictClips = prepareVerdictClips((await loadVerdict('citizen')).animations, rig, built);
    const animator = new SkinnedCastAnimator(rig, built, { getState: () => 'defeat' }, 0);
    for (let i = 0; i < 40; i += 1) animator.update(0.05, true);
    assert.equal(animator.playVerdictClip(name), true);
    const head = rig.getObjectByName('head')!;
    const start = head.quaternion.clone();
    let frames = 0;
    let rose = false;
    while (animator.verdictState === 'playing' && frames < 80) {
      animator.update(0.05, true, 0.05);
      frames += 1;
      if (head.quaternion.angleTo(start) > 0.08) rose = true;
    }
    assert.ok(rose, name + ' really animates the rig under reduced motion');
    assert.equal(animator.verdictState, 'held', name + ' reaches its held state');
    const wall = frames * 0.05;
    const duration = VERDICT_CLIP_DURATIONS[name];
    assert.ok(wall >= duration - 0.051 && wall <= duration + 0.051, `${name}: held after ${wall.toFixed(2)} s wall clock, clip ${duration} s`);
    assert.ok(Math.abs(animator.verdictClipTime - duration) <= 0.051, name + ' clip time ends on the clip duration');
    animator.dispose();
  }
}],
];









test('verdictClips.test.ts — 10 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'verdictClips.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
