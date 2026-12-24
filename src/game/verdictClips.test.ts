import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { HIGH_RES_CAST_MODELS, prepareVerdictClips } from '../components/world3d/livingCast';
import {
  VERDICT_CLIP_DURATIONS,
  VERDICT_CLIP_SOURCES,
  SkinnedCastAnimator,
  buildSkinnedCastClips,
  type SkinnedCastClips,
  type VerdictClipName,
} from '../components/world3d/skinnedCastAnimation';

const ROOT = process.cwd();
const HUMANOIDS = ['citizen', 'vanguard', 'executioner', 'heir_female', 'heir_male'] as const;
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

/** The executioner's rigged GLB embeds one image; GLTFLoader would need a
 * browser image decoder for it. Pose comparison only needs the bones, so strip
 * textures from the JSON chunk in memory (same binary buffer, same skin). */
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
  const gltf = await parseGlb(toArrayBuffer(id === 'executioner' ? withoutTextures(data) : data));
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

test('The Last Breath: five armature-only verdict GLBs, within budget, manifest records the real bytes and sha256', () => {
  const manifest = JSON.parse(readFileSync(join(ROOT, MANIFEST), 'utf8')) as {
    files?: { path: string; bytes: number; sha256: string; clips?: { name: string; seconds: number; frames: number; fps: number; tracks: number }[] }[];
    totals?: { files: number; bytes: number; tris: number; textures: number; meshes: number; materials: number };
  };
  let total = 0;
  for (const id of HUMANOIDS) {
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
  assert.ok(total <= 600 * 1024, `five verdict files total ${total} B is over 600 KB`);
  assert.equal(manifest.totals?.files, 5);
  assert.equal(manifest.totals?.bytes, total);
  assert.equal(manifest.totals?.tris, 0);
  assert.equal(manifest.totals?.meshes, 0);
  for (const id of ['scribe', 'psychiatrist', 'hound', 'lion'] as const) {
    assert.equal(HIGH_RES_CAST_MODELS[id].verdictUrl, undefined, id + ': no verdict clip (low-res / quadruped keep defeat)');
  }
});

test('GLTFLoader parses both verdict clips per rig: exact names, durations, ≥16 quaternion tracks that target real bones', async () => {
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
});

test('every verdict clip starts and ends on its rig\'s procedural defeat end pose and rises ≥0.25 rad during 0.15–0.80 s', async () => {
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
});

test('prepareVerdictClips accepts the shipped citizen assets and rejects a wrong-duration or wrong-pose copy', async () => {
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
});

test('a live mixer plays last_breath over the held defeat: the head rises >= 0.25 m around 0.45 s and settles back', async () => {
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
});

test('the arena wires verdict clips to the three verdict gates with a fallback attribute', () => {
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
});
