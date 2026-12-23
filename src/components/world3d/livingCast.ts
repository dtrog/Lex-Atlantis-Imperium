import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { clone as cloneSkinnedObject } from 'three/examples/jsm/utils/SkeletonUtils.js';
import {
  buildSkinnedCastClips,
  SkinnedCastAnimator,
  type SkeletalController,
  type SkinnedCastClips,
  type SkeletalClipName,
} from './skinnedCastAnimation';
import type { CampaignState } from '../../game/types';
import { arenaWeaponForUnit } from '../../game/arenaGear';
import { applyHeirWardrobe } from './heirWardrobe';

/** The roster-facing high-resolution meshes are the same Blender-authored GLBs
 * used by the existing office keepers. Each source is merged by material once
 * and cloned from that shared geometry, so a whole retinue is cheap to render. */
export type HighResModelId =
  | 'citizen'
  | 'vanguard'
  | 'executioner'
  | 'scribe'
  | 'psychiatrist'
  | 'hound'
  | 'lion'
  | 'heir_female'
  | 'heir_male';

export const HIGH_RES_CAST_MODELS: Record<HighResModelId, { url: string; label: string; sourceUrl: string }> = {
  citizen: { url: '/models/rigged/civic_citizen_rigged.glb', sourceUrl: '/models/civic_citizen.glb', label: 'Veteran Citizen' },
  vanguard: { url: '/models/rigged/madchen_vanguard_rigged.glb', sourceUrl: '/models/madchen_vanguard.glb', label: 'Vanguard' },
  executioner: { url: '/models/rigged/executioner_carnifex_imperii_rigged.glb', sourceUrl: '/models/executioner_carnifex_imperii.glb', label: 'Carnifex' },
  scribe: { url: '/models/rigged/chancery_scribe_rigged.glb', sourceUrl: '/models/chancery_scribe.glb', label: 'Chancery Scribe' },
  psychiatrist: { url: '/models/rigged/psychiatrist_medicus_mentis_rigged.glb', sourceUrl: '/models/psychiatrist_medicus_mentis.glb', label: 'Medicus Mentis' },
  hound: { url: '/models/rigged/sovereign_hound_highres_rigged.glb', sourceUrl: '/models/sovereign_hound_highres.glb', label: 'Molossian War Hound' },
  lion: { url: '/models/rigged/arena_lion_highres_rigged.glb', sourceUrl: '/models/arena_lion_highres.glb', label: 'Arena Lion' },
  heir_female: { url: '/models/rigged/heir_female_rigged.glb', sourceUrl: '/models/heir_female.glb', label: 'Imperial Heir · Daughter' },
  heir_male: { url: '/models/rigged/heir_male_rigged.glb', sourceUrl: '/models/heir_male.glb', label: 'Imperial Heir · Son' },
};

export interface HighResModel {
  group: THREE.Group;
  sourceHeight: number;
  sourceMinY: number;
  sourceCenterX: number;
  sourceCenterZ: number;
  clips: SkinnedCastClips | null;
}

function mergeLoadedScene(source: THREE.Object3D, modelId: string): HighResModel | null {
  source.updateMatrixWorld(true);
  const buckets = new Map<
    string,
    { material: THREE.Material; geometries: THREE.BufferGeometry[] }
  >();
  source.traverse((item) => {
    const mesh = item as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry || !mesh.visible) return;
    const material = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
    if (!material) return;
    const attrKey = Object.keys(mesh.geometry.attributes).sort().join(',');
    const key = material.uuid + '|' + attrKey;
    let bucket = buckets.get(key);
    if (!bucket) {
      bucket = { material, geometries: [] };
      buckets.set(key, bucket);
    }
    const geometry = mesh.geometry.index
      ? mesh.geometry.toNonIndexed()
      : mesh.geometry.clone();
    geometry.applyMatrix4(mesh.matrixWorld);
    bucket.geometries.push(geometry);
  });
  if (buckets.size === 0) return null;
  const group = new THREE.Group();
  group.name = 'high_res_' + modelId + '_merged';
  let index = 0;
  for (const bucket of buckets.values()) {
    const merged =
      bucket.geometries.length === 1
        ? bucket.geometries[0]
        : mergeGeometries(bucket.geometries, false);
    if (!merged) {
      for (const geometry of bucket.geometries) {
        const fallback = new THREE.Mesh(geometry, bucket.material);
        fallback.castShadow = true;
        fallback.receiveShadow = true;
        group.add(fallback);
      }
      continue;
    }
    const mesh = new THREE.Mesh(merged, bucket.material);
    mesh.name = 'high_res_' + modelId + '_part_' + index++;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    const material = bucket.material as THREE.MeshStandardMaterial;
    if ('envMapIntensity' in material) material.envMapIntensity = 0.9;
    group.add(mesh);
  }
  group.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(group);
  const size = bounds.getSize(new THREE.Vector3());
  const center = bounds.getCenter(new THREE.Vector3());
  if (!Number.isFinite(size.y) || size.y <= 0) return null;
  group.userData.highResModel = modelId;
  return {
    group,
    sourceHeight: size.y,
    sourceMinY: bounds.min.y,
    sourceCenterX: center.x,
    sourceCenterZ: center.z,
    clips: null,
  };
}

/** The rigged export is kept as a real SkinnedMesh + Bone hierarchy. Unlike
 * the old merged decoration, SkeletonUtils clones let each actor pose its own
 * bones while all GPUs buffers and materials remain shared. */
function skinnedLoadedScene(source: THREE.Object3D, modelId: string): HighResModel | null {
  source.updateMatrixWorld(true);
  const meshes: THREE.SkinnedMesh[] = [];
  source.traverse((item) => {
    const mesh = item as THREE.SkinnedMesh;
    if (!mesh.isSkinnedMesh) return;
    meshes.push(mesh);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const material of materials) {
      const standard = material as THREE.MeshStandardMaterial;
      if ('envMapIntensity' in standard) standard.envMapIntensity = 0.9;
    }
  });
  if (meshes.length === 0) return null;
  const bounds = new THREE.Box3();
  for (const mesh of meshes) {
    if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
    const box = mesh.geometry.boundingBox;
    if (box) bounds.union(box.clone().applyMatrix4(mesh.matrixWorld));
  }
  if (bounds.isEmpty()) return null;
  const size = bounds.getSize(new THREE.Vector3());
  const center = bounds.getCenter(new THREE.Vector3());
  if (!Number.isFinite(size.y) || size.y <= 0) return null;
  const kind = meshes.some((mesh) => mesh.skeleton?.bones.some((bone) => bone.name === 'foreUpperL')) ? 'quadruped' : 'humanoid';
  const clips = buildSkinnedCastClips(source, kind);
  if (!clips || clips.trackCount === 0) return null;
  source.name = 'high_res_' + modelId + '_skinned';
  source.userData.highResModel = modelId;
  return {
    group: source as THREE.Group,
    sourceHeight: size.y,
    sourceMinY: bounds.min.y,
    sourceCenterX: center.x,
    sourceCenterZ: center.z,
    clips,
  };
}

/** Loads each Blender GLB once and keeps its shared skeleton, buffers and
 * materials. Clones are cheap: SkeletonUtils shares GPU geometry. */
export class HighResCastLibrary {
  private readonly loader = new GLTFLoader();
  private readonly models = new Map<HighResModelId, HighResModel>();
  private readonly pending = new Set<HighResModelId>();
  private readonly failed = new Set<HighResModelId>();
  private readonly animators = new Map<THREE.Object3D, SkinnedCastAnimator>();
  private phaseSeed = 0;
  private disposed = false;

  constructor(private readonly onChanged?: () => void) {}

  preload(ids: HighResModelId[] = Object.keys(HIGH_RES_CAST_MODELS) as HighResModelId[]): void {
    for (const id of ids) {
      if (this.models.has(id) || this.pending.has(id)) continue;
      this.pending.add(id);
      this.loader.load(
        HIGH_RES_CAST_MODELS[id].url,
        (gltf) => {
          this.pending.delete(id);
          if (this.disposed) return;
          const loaded = skinnedLoadedScene(gltf.scene, id) ?? mergeLoadedScene(gltf.scene, id);
          if (!loaded) { this.failed.add(id); this.onChanged?.(); return; }
          this.models.set(id, loaded);
          this.onChanged?.();
        },
        undefined,
        (error) => {
          this.pending.delete(id);
          if (this.disposed) return;
          this.failed.add(id);
          console.warn('[living-cast] high-res GLB failed; procedural fallback remains', id, error);
          this.onChanged?.();
        },
      );
    }
  }

  getModel(id: HighResModelId): HighResModel | null { return this.models.get(id) ?? null; }
  loadedIds(): HighResModelId[] { return [...this.models.keys()]; }
  failedIds(): HighResModelId[] { return [...this.failed]; }
  pendingCount(): number { return this.pending.size; }

  /** Register one mixer per live skinned clone, owned by its original rig root. */
  registerAnimator(
    ownerRoot: THREE.Object3D,
    cloneRoot: THREE.Object3D,
    clips: SkinnedCastClips,
    controller: SkeletalController | null,
  ): boolean {
    if (this.disposed || this.animators.has(ownerRoot)) return false;
    this.animators.set(ownerRoot, new SkinnedCastAnimator(cloneRoot, clips, controller, this.phaseSeed++));
    return true;
  }

  pruneAnimators(activeRoots: Set<THREE.Object3D>): number {
    let removed = 0;
    for (const [owner, animator] of this.animators) {
      if (activeRoots.has(owner)) continue;
      animator.dispose();
      this.animators.delete(owner);
      removed += 1;
    }
    return removed;
  }

  updateAnimations(dt: number, reducedMotion: boolean): {
    animatorCount: number; animatedBones: number; movingCount: number; maxBoneStep: number;
    states: Record<SkeletalClipName, number>;
  } {
    let maxBoneStep = 0;
    let movingCount = 0;
    let animatedBones = 0;
    const states: Record<SkeletalClipName, number> = { idle: 0, move: 0, attack: 0, block: 0, hit: 0, defeat: 0 };
    for (const animator of this.animators.values()) {
      const step = animator.update(dt, reducedMotion);
      if (step > maxBoneStep) maxBoneStep = step;
      if (step > 1e-6) movingCount += 1;
      animatedBones = Math.max(animatedBones, animator.animatedBoneCount);
      states[animator.state] += 1;
    }
    return { animatorCount: this.animators.size, animatedBones, movingCount, maxBoneStep, states };
  }

  animatorCount(): number { return this.animators.size; }

  dispose(): void {
    this.disposed = true;
    for (const animator of this.animators.values()) animator.dispose();
    this.animators.clear();
    for (const model of this.models.values()) {
      model.group.traverse((item) => {
        const mesh = item as THREE.Mesh;
        if (mesh.isMesh) mesh.geometry.dispose();
      });
    }
    this.models.clear();
  }
}

export interface HighResAttachOptions {
  desiredHeight: number;
  hologram?: boolean;
  /** Stable sibling index; the shared heir sculpt is recoloured per wardrobe. */
  heirWardrobeIndex?: number;
}

/** Attach a high-res clone to an animated rig root and hide the placeholder
 * meshes. Labels, sprites, lights and pickable metadata stay untouched. */
export function attachHighResClone(
  rigRoot: THREE.Group,
  library: HighResCastLibrary,
  modelId: HighResModelId,
  options: HighResAttachOptions,
): boolean {
  if (rigRoot.getObjectByName('hires_cast_override')) return true;
  const source = library.getModel(modelId);
  if (!source) return false;
  const clone = source.clips ? cloneSkinnedObject(source.group) : source.group.clone(true);
  clone.name = 'hires_cast_override';
  clone.userData.highResModel = modelId;
  const scale = options.desiredHeight / source.sourceHeight;
  clone.scale.setScalar(scale);
  clone.position.set(
    -source.sourceCenterX * scale,
    -source.sourceMinY * scale,
    -source.sourceCenterZ * scale,
  );
  const oldMeshes: THREE.Object3D[] = [];
  rigRoot.traverse((item) => {
    if (item === rigRoot) return;
    const mesh = item as THREE.Mesh;
    const line = item as THREE.LineSegments;
    if (mesh.isMesh || line.isLineSegments || line.isLine) oldMeshes.push(item);
  });
  for (const item of oldMeshes) item.visible = false;
  if (options.hologram) {
    const materialCache = new Map<THREE.Material, THREE.Material>();
    clone.traverse((item) => {
      const mesh = item as THREE.Mesh;
      if (!mesh.isMesh) return;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const next = mats.map((mat) => {
        let cloned = materialCache.get(mat);
        if (!cloned) {
          const sm = (mat as THREE.MeshStandardMaterial).clone();
          sm.transparent = true;
          sm.opacity = 0.58;
          sm.depthWrite = false;
          sm.color = new THREE.Color(0x8b68f0);
          if (sm.emissive) sm.emissive = new THREE.Color(0x5a2bb5);
          sm.emissiveIntensity = 0.75;
          cloned = sm;
          materialCache.set(mat, cloned);
        }
        return cloned;
      });
      mesh.material = Array.isArray(mesh.material) ? next : next[0];
    });
  }
  const entityId = rigRoot.userData.entityId as string | undefined;
  if (entityId) clone.traverse((item) => { item.userData.entityId = entityId; });
  rigRoot.add(clone);
  rigRoot.userData.highResApplied = modelId;
  if (!options.hologram && (modelId === 'heir_female' || modelId === 'heir_male')) {
    applyHeirWardrobe(rigRoot, modelId, options.heirWardrobeIndex ?? (modelId === 'heir_male' ? 3 : 0));
  }
  if (source.clips) {
    const controller = (rigRoot.userData.actorAnimController as SkeletalController | undefined) ?? null;
    library.registerAnimator(rigRoot, clone, source.clips, controller);
  }
  return true;
}

export type RetinueKind = 'ally' | 'slave' | 'pet';
export interface RetinueMember {
  kind: RetinueKind;
  id: string;
  name: string;
  roleTag: string;
  modelId: HighResModelId;
  gearId?: string;
  gearName?: string;
  humiliation?: boolean;
}

function genderModel(gender: 'male' | 'female' | undefined): HighResModelId {
  return gender === 'female' ? 'vanguard' : 'citizen';
}

/** Heirs are bespoke art, not a recoloured adult: daughters get the teal scroll-bearer and sons the laurel-and-mantle prince. */
export function heirModelIdForGender(gender: 'male' | 'female' | undefined): HighResModelId {
  return gender === 'female' ? 'heir_female' : 'heir_male';
}

/** The people who have actually been asked to join the next battle. This
 * mirrors the existing Polity enlist buttons; no new combat state is invented. */
export function resolveLivingRetinue(campaign: CampaignState): RetinueMember[] {
  const result: RetinueMember[] = [];
  const ally = campaign.activeAllySupport;
  if (ally) {
    const spouseId = campaign.dynasty.spouseAgentId;
    const spouseAgent = spouseId
      ? campaign.autonomousAgents.find((agent) => agent.id === spouseId)
      : undefined;
    const heir = campaign.dynasty.heirs.find((child) => child.id === ally.id);
    const citizen = campaign.autonomousAgents.find((agent) => agent.id === ally.id);
    const heirModelId = heir ? heirModelIdForGender(heir.gender) : null;
    const gear = arenaWeaponForUnit(campaign, 'ally_' + ally.id);
    result.push({
      kind: 'ally',
      id: ally.id,
      name: ally.name,
      roleTag: ally.source === 'Spouse' ? 'Consort · Battle-bound'
        : ally.source === 'Child' ? 'Heir · Battle-bound' : 'Ally · Battle-bound',
      modelId: heirModelId ?? genderModel(spouseAgent?.gender ?? citizen?.gender),
      ...(gear ? { gearId: gear.id, gearName: gear.name, humiliation: Boolean(gear.humiliation) } : {}),
    });
  }
  const slave = campaign.slaves.find(
    (entry) => entry.id === campaign.activeSlaveId && entry.health > 0,
  );
  if (slave) {
    const gear = arenaWeaponForUnit(campaign, 'slave_' + slave.id);
    result.push({
      kind: 'slave',
      id: slave.id,
      name: slave.name,
      roleTag: 'Enlisted Slave · Battle-bound',
      modelId: genderModel(slave.gender),
      ...(gear ? { gearId: gear.id, gearName: gear.name, humiliation: Boolean(gear.humiliation) } : {}),
    });
  }
  const pet = campaign.pets.find(
    (entry) => entry.id === campaign.activePetId && entry.tamed,
  );
  if (pet) {
    const gear = arenaWeaponForUnit(campaign, 'pet_' + pet.id);
    result.push({
      kind: 'pet',
      id: pet.id,
      name: pet.name,
      roleTag: 'Battle Beast · Battle-bound',
      modelId: /lion|panther|wolf|hybrid|dire/i.test(pet.species) ? 'lion' : 'hound',
      ...(gear ? { gearId: gear.id, gearName: gear.name, humiliation: Boolean(gear.humiliation) } : {}),
    });
  }
  return result;
}

/** Formation offsets behind the sovereign, staggered left/right with a small
 * trailing stagger. Pure so the follow behaviour is cheap to unit test. */

/** Legacy articulated rigs are 1.28 m tall; their worn arena props are parented
 * to the hidden placeholder bones. After a high-res clone replaces those
 * meshes, lift each arena gear group to the clone's scale and keep it on the
 * rig root so an equipped battle-bound ally remains visibly costumed. */
const LEGACY_ACTOR_HEIGHT = 1.28;
export function liftArenaGearToHighRes(rigRoot: THREE.Group, desiredHeight: number, rigScale: number): number {
  rigRoot.updateWorldMatrix(true, true);
  const scaleLift = desiredHeight / Math.max(0.01, LEGACY_ACTOR_HEIGHT * rigScale);
  const rootInverse = new THREE.Matrix4().copy(rigRoot.matrixWorld).invert();
  const props: THREE.Object3D[] = [];
  rigRoot.traverse((item) => {
    if (
      item !== rigRoot &&
      item.name.startsWith('arena_gear_') &&
      item.userData.gearId &&
      !item.userData.highResGearLift
    ) props.push(item);
  });
  let lifted = 0;
  for (const prop of props) {
    const local = new THREE.Matrix4().multiplyMatrices(rootInverse, prop.matrixWorld);
    const pos = new THREE.Vector3();
    const quat = new THREE.Quaternion();
    const scale = new THREE.Vector3();
    local.decompose(pos, quat, scale);
    prop.removeFromParent();
    rigRoot.add(prop);
    prop.position.copy(pos.multiplyScalar(scaleLift));
    prop.quaternion.copy(quat);
    prop.scale.copy(scale.multiplyScalar(scaleLift));
    prop.userData.highResGearLift = true;
    prop.traverse((item) => {
      const mesh = item as THREE.Mesh;
      const line = item as THREE.LineSegments;
      if (mesh.isMesh || line.isLine || line.isLineSegments) item.visible = true;
    });
    lifted += 1;
  }
  return lifted;
}

export function retinueFormationPoint(
  heroX: number, heroZ: number, yaw: number, index: number,
): { x: number; z: number } {
  const row = Math.floor(index / 2);
  const side = index % 2 === 0 ? -1 : 1;
  const back = 1.45 + row * 0.95;
  const lateral = side * (0.92 + row * 0.52);
  const sin = Math.sin(yaw);
  const cos = Math.cos(yaw);
  return {
    x: heroX - sin * back + cos * lateral,
    z: heroZ - cos * back - sin * lateral,
  };
}