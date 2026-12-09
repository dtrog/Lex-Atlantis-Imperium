import * as THREE from 'three';
import {
  addDustMotes,
  DustMotesHandle,
  enableFloorShadows,
  shadowizeLight,
} from './scene3d';

/**
 * The straight track of the Ludi Cursus: five lanes of sand, gold rails, a
 * checkered finish, tiered stands, and the Imperator's box. The stage is
 * self-contained and exposes anchors so RaceTrack3D can place the racers and
 * the hellhound without knowing the crowd internals.
 */
export interface RaceStage {
  root: THREE.Group;
  laneZs: number[];
  startX: number;
  finishX: number;
  imperatorAnchor: THREE.Vector3;
  crowd: THREE.InstancedMesh;
  crowdHeads: THREE.InstancedMesh;
  dust: DustMotesHandle;
  update: (dt: number, elapsed: number) => void;
  dispose: () => void;
}

const GOLD = 0xd4a44a;
const CYAN = 0x3ee8d2;
const CRIMSON = 0x8c2f36;

function sandTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);
  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, '#6e4c2c');
  grad.addColorStop(0.5, '#513521');
  grad.addColorStop(1, '#2f1e13');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);
  let seed = 99;
  const rand = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 0xffffffff);
  for (let i = 0; i < 3200; i += 1) {
    const a = 0.05 + rand() * 0.2;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,220,160,' + a + ')' : 'rgba(18,10,6,' + a + ')';
    ctx.fillRect(rand() * 512, rand() * 512, 1 + rand() * 2.5, 1 + rand() * 2.5);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function bannerTexture(label: string, sub: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);
  ctx.fillStyle = '#120d08';
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = '#d4a44a';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 496, 144);
  ctx.fillStyle = '#f5dba0';
  ctx.font = 'bold 62px serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, 256, 78);
  ctx.fillStyle = '#3ee8d2';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(sub, 256, 118);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function buildRaceStage(
  scene: THREE.Scene,
  opts: { imperatorPresent?: boolean } = {}
): RaceStage {
  const root = new THREE.Group();
  root.name = 'ludi_cursus_stage';
  scene.add(root);

  const laneZs = [-8, -4, 0, 4, 8];
  const startX = -28;
  const finishX = 28;

  root.add(new THREE.HemisphereLight(0xffe6c4, 0x17111a, 1.05));
  const key = new THREE.DirectionalLight(0xfff0cc, 2.7);
  key.position.set(-8, 14, 10);
  shadowizeLight(key, { size: 1024 });
  root.add(key);
  const fill = new THREE.DirectionalLight(0x5fe3d2, 0.85);
  fill.position.set(8, 8, -8);
  root.add(fill);
  const rim = new THREE.DirectionalLight(0xc33a3a, 1.2);
  rim.position.set(0, 5, -15);
  root.add(rim);

  // The track.
  const track = new THREE.Mesh(
    new THREE.PlaneGeometry(72, 26),
    new THREE.MeshStandardMaterial({ map: sandTexture(), roughness: 0.95, metalness: 0.02 })
  );
  track.rotation.x = -Math.PI / 2;
  enableFloorShadows(track);
  root.add(track);

  // Gold lane rails.
  const railMat = new THREE.MeshStandardMaterial({ color: GOLD, metalness: 0.7, roughness: 0.35 });
  for (const z of [-10, -6, -2, 2, 6, 10]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(58, 0.045, 0.07), railMat);
    rail.position.set(0, 0.05, z);
    root.add(rail);
  }
  // Cyan centre guide.
  const guide = new THREE.Mesh(
    new THREE.BoxGeometry(58, 0.02, 0.025),
    new THREE.MeshBasicMaterial({ color: CYAN, transparent: true, opacity: 0.55 })
  );
  guide.position.set(0, 0.07, 0);
  root.add(guide);

  // Start and finish gates.
  const postGeo = new THREE.CylinderGeometry(0.18, 0.22, 5.2, 8);
  const postMat = new THREE.MeshStandardMaterial({ color: GOLD, metalness: 0.8, roughness: 0.28 });
  for (const x of [startX, finishX]) {
    for (const z of [-11.4, 11.4]) {
      const post = new THREE.Mesh(postGeo, postMat);
      post.position.set(x, 2.6, z);
      root.add(post);
    }
  }
  const finishBanner = new THREE.Mesh(
    new THREE.PlaneGeometry(11, 3.4),
    new THREE.MeshBasicMaterial({ map: bannerTexture('FINIS', 'LUDI CURSUS') })
  );
  finishBanner.position.set(finishX, 4.6, 0);
  root.add(finishBanner);
  const startBanner = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 3.1),
    new THREE.MeshBasicMaterial({ map: bannerTexture('CARCERES', 'FIVE LANES · ONE FINISH') })
  );
  startBanner.position.set(startX, 4.5, 0);
  root.add(startBanner);

  // Checkered finish strip.
  const checkGeo = new THREE.BoxGeometry(0.52, 0.02, 1.7);
  for (let li = 0; li < 5; li += 1) {
    for (let c = 0; c < 8; c += 1) {
      const tile = new THREE.Mesh(
        checkGeo,
        new THREE.MeshBasicMaterial({ color: (li + c) % 2 === 0 ? 0xf5efe0 : 0x17120f })
      );
      tile.position.set(finishX + (c - 3.5) * 0.53, 0.06, laneZs[li] + (c % 2 === 0 ? 0.8 : -0.8));
      root.add(tile);
    }
  }

  // Tiered stands along both sides.
  const standMat = new THREE.MeshStandardMaterial({ color: 0x241c20, roughness: 0.9 });
  for (const side of [-1, 1]) {
    for (let row = 0; row < 4; row += 1) {
      const stand = new THREE.Mesh(new THREE.BoxGeometry(58, 0.8, 2.4), standMat);
      stand.position.set(0, 0.4 + row * 0.8, side * (14 + row * 2.1));
      root.add(stand);
    }
  }

  // Instanced crowd: cheap, bobbed and coloured.
  const bodyGeo = new THREE.CylinderGeometry(0.16, 0.22, 0.62, 6);
  const headGeo = new THREE.SphereGeometry(0.15, 6, 5);
  const bodyMat = new THREE.MeshStandardMaterial({ roughness: 0.9 });
  const headMat = new THREE.MeshStandardMaterial({ color: 0xc9a07a, roughness: 0.9 });
  const count = 160;
  const crowd = new THREE.InstancedMesh(bodyGeo, bodyMat, count);
  const crowdHeads = new THREE.InstancedMesh(headGeo, headMat, count);
  const colours = [0x8c2f36, 0x2a4d6b, 0x6b4a2c, 0x4a2a5a, 0x2f5a4a, 0xa08040];
  const dummy = new THREE.Object3D();
  const bases: Array<{ x: number; y: number; z: number; phase: number; laugh: number }> = [];
  let index = 0;
  for (const side of [-1, 1]) {
    for (let row = 0; row < 4; row += 1) {
      for (let i = 0; i < 20; i += 1) {
        const x = -27 + i * 2.7 + (row % 2) * 0.7;
        const y = 0.95 + row * 0.8;
        const z = side * (14 + row * 2.1) - side * 0.3;
        dummy.position.set(x, y, z);
        dummy.scale.set(1, 1, 1);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        crowd.setMatrixAt(index, dummy.matrix);
        dummy.position.set(x, y + 0.48, z);
        dummy.updateMatrix();
        crowdHeads.setMatrixAt(index, dummy.matrix);
        crowd.setColorAt(index, new THREE.Color(colours[(index + row) % colours.length]));
        bases.push({ x, y, z, phase: (index * 0.73) % (Math.PI * 2), laugh: index % 7 === 0 ? 1 : 0 });
        index += 1;
      }
    }
  }
  crowd.instanceMatrix.needsUpdate = true;
  crowdHeads.instanceMatrix.needsUpdate = true;
  if (crowd.instanceColor) crowd.instanceColor.needsUpdate = true;
  root.add(crowd, crowdHeads);

  // Imperator's box on the far side.
  const imperial = new THREE.Group();
  const platform = new THREE.Mesh(
    new THREE.BoxGeometry(9, 1.1, 4.2),
    new THREE.MeshStandardMaterial({ color: 0x2a2118, roughness: 0.7 })
  );
  platform.position.set(0, 3.1, -17.5);
  imperial.add(platform);
  const canopy = new THREE.Mesh(
    new THREE.BoxGeometry(9.2, 0.18, 4.4),
    new THREE.MeshStandardMaterial({ color: 0x3a1a24, metalness: 0.3, roughness: 0.6 })
  );
  canopy.position.set(0, 6.4, -17.5);
  imperial.add(canopy);
  for (const x of [-4.2, 4.2]) {
    for (const z of [-19.4, -15.6]) {
      const post = new THREE.Mesh(postGeo, postMat);
      post.position.set(x, 5, z);
      imperial.add(post);
    }
  }
  const throne = new THREE.Mesh(
    new THREE.BoxGeometry(1.7, 0.22, 1.7),
    new THREE.MeshStandardMaterial({ color: 0x6b4a1c, metalness: 0.7, roughness: 0.3 })
  );
  throne.position.set(0, 3.95, -17.5);
  imperial.add(throne);
  const throneBack = new THREE.Mesh(
    new THREE.BoxGeometry(1.7, 2.2, 0.16),
    new THREE.MeshStandardMaterial({ color: 0x6b4a1c, metalness: 0.7, roughness: 0.3 })
  );
  throneBack.position.set(0, 5, -18.3);
  imperial.add(throneBack);
  const holo = new THREE.Mesh(
    new THREE.TorusGeometry(1.0, 0.03, 6, 48),
    new THREE.MeshBasicMaterial({ color: CYAN, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending })
  );
  holo.position.set(0, 7.1, -17.5);
  holo.rotation.x = Math.PI / 2;
  imperial.add(holo);
  const boxSpot = new THREE.SpotLight(0xffd9a0, opts.imperatorPresent ? 26 : 7, 20, Math.PI / 7, 0.5, 1.4);
  boxSpot.position.set(0, 7.5, -15.5);
  boxSpot.target.position.set(0, 3.6, -17.5);
  imperial.add(boxSpot, boxSpot.target);
  root.add(imperial);

  // Torch pools along the rails.
  const torchLights: THREE.PointLight[] = [];
  for (const side of [-1, 1]) {
    for (const x of [-20, -10, 0, 10, 20]) {
      const torch = new THREE.PointLight(0xff7b32, 6.5, 12, 1.8);
      torch.position.set(x, 3.0, side * 12.2);
      root.add(torch);
      torchLights.push(torch);
    }
  }

  const dust = addDustMotes(root, { count: 360, color: 0xffd8a0, spread: 26, height: 7, size: 0.045, opacity: 0.45 });

  const update = (dt: number, elapsed: number) => {
    dust.update(dt, elapsed);
    for (let i = 0; i < bases.length; i += 1) {
      const b = bases[i];
      const bob = Math.sin(elapsed * (b.laugh ? 5.2 : 2.4) + b.phase) * (b.laugh ? 0.1 : 0.055);
      dummy.position.set(b.x, b.y + bob, b.z);
      dummy.rotation.set(0, Math.sin(elapsed * 1.7 + b.phase) * 0.18, 0);
      dummy.updateMatrix();
      crowd.setMatrixAt(i, dummy.matrix);
      dummy.position.set(b.x, b.y + 0.48 + bob * 1.15, b.z);
      dummy.updateMatrix();
      crowdHeads.setMatrixAt(i, dummy.matrix);
    }
    crowd.instanceMatrix.needsUpdate = true;
    crowdHeads.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < torchLights.length; i += 1) {
      torchLights[i].intensity = 6.5 + Math.sin(elapsed * 10 + i * 1.7) * 1.5;
    }
    holo.rotation.z += dt * 0.9;
  };

  const dispose = () => {
    const seen = new Set<THREE.Material>();
    root.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.geometry?.dispose();
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const mat of mats) {
        if (!mat || seen.has(mat)) continue;
        seen.add(mat);
        const textured = mat as THREE.MeshStandardMaterial;
        textured.map?.dispose();
        mat.dispose();
      }
    });
    dust.dispose();
    const parent = root.parent;
    if (parent) parent.remove(root);
  };

  return {
    root,
    laneZs,
    startX,
    finishX,
    imperatorAnchor: new THREE.Vector3(0, 4.1, -17.5),
    crowd,
    crowdHeads,
    dust,
    update,
    dispose,
  };
}
