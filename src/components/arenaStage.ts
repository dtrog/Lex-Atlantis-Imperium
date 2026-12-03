import * as THREE from 'three';
import {
  addDustMotes,
  DustMotesHandle,
  enableFloorShadows,
  shadowizeLight,
} from './scene3d';

/**
 * Shared amphitheatre stage for the 3D arena set pieces (BeastArenaBout3D and
 * ArenaTournament3D). A tight, well-lit sand ring sized for the articulated
 * fighters, ringed by a cheering crowd and, when the Imperator deigns to watch,
 * his gilded box.
 */

export const ARENA_CAMERA = {
  position: new THREE.Vector3(0, 3.4, 7.2),
  lookAt: new THREE.Vector3(0, 1.1, 0),
  fov: 45,
};

export const ARENA_BACKGROUND = 0x0b0a0c;

export interface ArenaStage {
  floor: THREE.Mesh;
  ring: THREE.Mesh;
  crowdGroup: THREE.Group;
  dust: DustMotesHandle;
}

export function buildArenaStage(scene: THREE.Scene, opts: { imperatorPresent?: boolean } = {}): ArenaStage {
  const hemi = new THREE.HemisphereLight(0xffffff, 0x241a18, 1.6);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xfff2d8, 3.2);
  key.position.set(6, 12, 8);
  shadowizeLight(key, { size: 1024 });
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xb83232, 1.2);
  rim.position.set(-6, 4, -6);
  scene.add(rim);

  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(5.2, 48),
    new THREE.MeshStandardMaterial({ color: 0x2a1c16, roughness: 0.95 })
  );
  floor.rotation.x = -Math.PI / 2;
  enableFloorShadows(floor);
  scene.add(floor);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(5.2, 0.12, 8, 64),
    new THREE.MeshBasicMaterial({ color: 0x7a2a2a })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.02;
  scene.add(ring);

  const crowdGroup = new THREE.Group();
  const platform = new THREE.Mesh(
    new THREE.TorusGeometry(7.0, 0.8, 8, 72),
    new THREE.MeshStandardMaterial({ color: 0x2a2018, roughness: 0.95 })
  );
  platform.rotation.x = -Math.PI / 2;
  platform.position.y = 0.5;
  crowdGroup.add(platform);

  const crowdGeo = new THREE.BoxGeometry(0.5, 1.1, 0.36);
  const crowdMat = new THREE.MeshStandardMaterial({ color: 0x241c2a, roughness: 0.9 });
  for (let i = 0; i < 64; i += 1) {
    const theta = (i / 64) * Math.PI * 2;
    const h = 0.6 + (((i * 37) % 100) / 100) * 1.1;
    const member = new THREE.Mesh(crowdGeo, crowdMat);
    member.position.set(Math.cos(theta) * 6.8, h / 2 + 0.6, Math.sin(theta) * 6.8);
    member.lookAt(0, member.position.y, 0);
    crowdGroup.add(member);
  }

  if (opts.imperatorPresent) {
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 1.4, 1.4),
      new THREE.MeshStandardMaterial({
        color: 0x8a6a2a,
        roughness: 0.45,
        metalness: 0.6,
        emissive: 0x2a1c05,
        emissiveIntensity: 0.7,
      })
    );
    box.position.set(0, 2.2, -8.2);
    crowdGroup.add(box);
    const banner = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 3.0, 0.14),
      new THREE.MeshStandardMaterial({
        color: 0xd4a44a,
        emissive: 0x5a3a10,
        emissiveIntensity: 0.8,
      })
    );
    banner.position.set(0, 3.4, -8.2);
    crowdGroup.add(banner);
  }
  scene.add(crowdGroup);

  const dust = addDustMotes(scene, { count: 360, color: 0xffd8a0, spread: 12, height: 5, size: 0.05 });

  return { floor, ring, crowdGroup, dust };
}

/** Dispose the crowd group's meshes (called from each scene's cleanup). */
export function disposeArenaStage(stage: ArenaStage): void {
  stage.crowdGroup.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.geometry?.dispose();
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((m) => m?.dispose());
    }
  });
  stage.dust.dispose();
}
