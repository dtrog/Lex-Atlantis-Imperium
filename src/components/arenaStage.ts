import * as THREE from 'three';
import {
  addDustMotes,
  DustMotesHandle,
  enableFloorShadows,
  shadowizeLight,
} from './scene3d';

/**
 * Shared amphitheatre stage for the 3D arena set pieces (BeastArenaBout3D and
 * ArenaTournament3D). The brief: neo-Roman cyberpunk spectacle — sand and
 * marble, gold and cyan neon, a torch-lit ring, tiered stands, and the
 * Imperator's gilded box watching from the dark.
 *
 * The stage is deliberately self-contained: one root group, one dispose pass,
 * and an update(dt, elapsed) hook for crowd bob, torch flicker and holograms.
 */

export const ARENA_CAMERA = {
  position: new THREE.Vector3(0, 3.4, 7.2),
  lookAt: new THREE.Vector3(0, 1.1, 0),
  fov: 45,
};

export const ARENA_BACKGROUND = 0x0b0a0c;

const GOLD = 0xd4a44a;
const CYAN = 0x3ee8d2;
const CRIMSON = 0x8c2f36;
const SAND = 0x7a5434;

export interface ArenaStage {
  root: THREE.Group;
  floor: THREE.Mesh;
  ring: THREE.Mesh;
  crowdGroup: THREE.Group;
  dust: DustMotesHandle;
  /** Animate crowd bob, torches, banners and the imperial hologram. */
  update: (dt: number, elapsed: number) => void;
}

function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

/** Procedural sand: warm grain, scuffs, a faint laurel roundel and blood. */
function createSandTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  const grad = ctx.createRadialGradient(256, 256, 30, 256, 256, 320);
  grad.addColorStop(0, '#6e4c2c');
  grad.addColorStop(0.55, '#533722');
  grad.addColorStop(1, '#2e1d12');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  const rand = rng(1337);
  for (let i = 0; i < 2600; i += 1) {
    const x = rand() * 512;
    const y = rand() * 512;
    const a = 0.05 + rand() * 0.22;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,220,160,' + a + ')' : 'rgba(20,12,8,' + a + ')';
    const s = 1 + rand() * 2.4;
    ctx.fillRect(x, y, s, s);
  }

  // Faint laurel roundel in the centre of the sand.
  ctx.strokeStyle = 'rgba(212,164,74,0.22)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(256, 256, 150, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(256, 256, 116, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(212,164,74,0.32)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 24; i += 1) {
    const angle = (i / 24) * Math.PI * 2;
    const x1 = 256 + Math.cos(angle) * 126;
    const y1 = 256 + Math.sin(angle) * 126;
    const x2 = 256 + Math.cos(angle) * 142;
    const y2 = 256 + Math.sin(angle) * 142;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  // Faint dried blood, kept sparse and small so the sand reads as sand.
  for (let i = 0; i < 5; i += 1) {
    const x = 90 + rand() * 332;
    const y = 90 + rand() * 332;
    ctx.fillStyle = 'rgba(55,10,10,' + (0.08 + rand() * 0.1) + ')';
    ctx.beginPath();
    ctx.ellipse(x, y, 6 + rand() * 16, 3 + rand() * 7, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** A cloth banner with a Latin word and a gold border. */
function createBannerTexture(label: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#5a121c');
  grad.addColorStop(0.55, '#2a0a10');
  grad.addColorStop(1, '#14060a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 256);

  ctx.strokeStyle = 'rgba(212,164,74,0.9)';
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, 112, 240);
  ctx.strokeStyle = 'rgba(62,232,210,0.4)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(16, 16, 96, 224);

  ctx.save();
  ctx.translate(64, 128);
  ctx.fillStyle = '#e8c76a';
  ctx.font = 'bold 26px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 0, 0);
  ctx.restore();

  // Laurel chevrons.
  ctx.strokeStyle = 'rgba(212,164,74,0.55)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i += 1) {
    const y = 34 + i * 42;
    ctx.beginPath();
    ctx.moveTo(30, y + 8);
    ctx.quadraticCurveTo(64, y - 6, 98, y + 8);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function makeBanner(label: string): THREE.Group {
  const group = new THREE.Group();
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.035, 3.1, 6),
    new THREE.MeshStandardMaterial({ color: GOLD, metalness: 0.8, roughness: 0.3 })
  );
  pole.position.y = 1.55;
  const cloth = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 1.9),
    new THREE.MeshBasicMaterial({ map: createBannerTexture(label), side: THREE.DoubleSide })
  );
  cloth.position.set(0, 2.25, 0.03);
  group.add(pole, cloth);
  return group;
}

export function buildArenaStage(scene: THREE.Scene, opts: { imperatorPresent?: boolean } = {}): ArenaStage {
  const root = new THREE.Group();
  root.name = 'amphitheatrum_stage';
  scene.add(root);

  // ---------------------------------------------------------------------
  // Lighting: warm key, cyan fill, crimson rim, torch points, throne spot.
  // ---------------------------------------------------------------------
  const hemi = new THREE.HemisphereLight(0xffe6c4, 0x1a1418, 1.12);
  root.add(hemi);

  const key = new THREE.DirectionalLight(0xfff1d0, 2.9);
  key.position.set(7, 13, 9);
  shadowizeLight(key, { size: 1024 });
  root.add(key);

  const fill = new THREE.DirectionalLight(0x5fe3d2, 0.95);
  fill.position.set(-8, 6, 4);
  root.add(fill);

  const rim = new THREE.DirectionalLight(0xc33a3a, 1.45);
  rim.position.set(-4, 5, -9);
  root.add(rim);

  // ---------------------------------------------------------------------
  // Sand, ring and tile accents.
  // ---------------------------------------------------------------------
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(5.35, 64),
    new THREE.MeshStandardMaterial({
      map: createSandTexture(),
      color: 0xd9c6ad,
      roughness: 0.94,
      metalness: 0.03,
    })
  );
  floor.rotation.x = -Math.PI / 2;
  enableFloorShadows(floor);
  root.add(floor);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(5.32, 0.09, 8, 72),
    new THREE.MeshBasicMaterial({ color: GOLD })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.025;
  root.add(ring);

  const cyberRing = new THREE.Mesh(
    new THREE.TorusGeometry(5.0, 0.026, 6, 72),
    new THREE.MeshBasicMaterial({ color: CYAN, transparent: true, opacity: 0.8 })
  );
  cyberRing.rotation.x = -Math.PI / 2;
  cyberRing.position.y = 0.04;
  root.add(cyberRing);

  const innerRing = new THREE.Mesh(
    new THREE.TorusGeometry(3.3, 0.018, 6, 64),
    new THREE.MeshBasicMaterial({ color: 0xc792e8, transparent: true, opacity: 0.36 })
  );
  innerRing.rotation.x = -Math.PI / 2;
  innerRing.position.y = 0.03;
  root.add(innerRing);

  // Subtle blood pools on the sand.
  const bloodMat = new THREE.MeshBasicMaterial({ color: 0x2a090c, transparent: true, opacity: 0.24, depthWrite: false });
  const rand = rng(99);
  for (let i = 0; i < 2; i += 1) {
    const patch = new THREE.Mesh(new THREE.CircleGeometry(0.14 + rand() * 0.2, 16), bloodMat);
    patch.rotation.x = -Math.PI / 2;
    const angle = rand() * Math.PI * 2;
    const radius = 2.6 + rand() * 1.8;
    patch.position.set(Math.cos(angle) * radius, 0.012, Math.sin(angle) * radius);
    root.add(patch);
  }

  // ---------------------------------------------------------------------
  // Tiered stands and crowd.
  // ---------------------------------------------------------------------
  const crowdGroup = new THREE.Group();
  crowdGroup.name = 'crowd';
  root.add(crowdGroup);

  const tiers = [
    { radius: 6.55, y: 0.55, count: 52, tube: 0.55 },
    { radius: 8.05, y: 1.0, count: 64, tube: 0.75 },
    { radius: 9.55, y: 1.45, count: 76, tube: 0.9 },
  ];
  const crowdMeshes: THREE.Mesh[] = [];
  const crowdHeads: THREE.Mesh[] = [];
  // Lambert keeps the crowd cheap: hundreds of lit Standard materials with
  // four point lights is the most expensive thing in the arena scene.
  const crowdMaterials = [
    new THREE.MeshLambertMaterial({ color: 0x2b2432 }),
    new THREE.MeshLambertMaterial({ color: 0x3a1f27 }),
    new THREE.MeshLambertMaterial({ color: 0x1f2a36 }),
    new THREE.MeshLambertMaterial({ color: 0x3a3024 }),
  ];
  const crowdGeo = new THREE.BoxGeometry(0.34, 0.8, 0.26);
  const headGeo = new THREE.SphereGeometry(0.105, 6, 6);
  const headMaterials = [
    new THREE.MeshLambertMaterial({ color: 0x8a6046 }),
    new THREE.MeshLambertMaterial({ color: 0x5c463a }),
  ];

  tiers.forEach((tier, tierIndex) => {
    const platform = new THREE.Mesh(
      new THREE.TorusGeometry(tier.radius, tier.tube, 8, 80),
      new THREE.MeshStandardMaterial({ color: tierIndex === 2 ? 0x2a2118 : 0x241b20, roughness: 0.95, metalness: 0.05 })
    );
    platform.rotation.x = -Math.PI / 2;
    platform.position.y = tier.y;
    platform.receiveShadow = true;
    crowdGroup.add(platform);

    // Neon lip along each tier.
    const lip = new THREE.Mesh(
      new THREE.TorusGeometry(tier.radius - 0.55, 0.026, 6, 80),
      new THREE.MeshBasicMaterial({ color: tierIndex % 2 === 0 ? CYAN : GOLD, transparent: true, opacity: 0.55 })
    );
    lip.rotation.x = -Math.PI / 2;
    lip.position.y = tier.y + tier.tube * 0.55;
    crowdGroup.add(lip);

    for (let i = 0; i < tier.count; i += 1) {
      const theta = (i / tier.count) * Math.PI * 2 + tierIndex * 0.11;
      const jitter = (rand() - 0.5) * 0.5;
      const h = 0.7 + rand() * 0.65;
      const member = new THREE.Mesh(crowdGeo, crowdMaterials[(i + tierIndex) % crowdMaterials.length]);
      const r = tier.radius + jitter;
      const baseY = tier.y + tier.tube * 0.6 + h / 2;
      member.position.set(Math.cos(theta) * r, baseY, Math.sin(theta) * r);
      member.scale.y = h / 0.8;
      member.lookAt(0, member.position.y, 0);
      member.castShadow = false;
      member.receiveShadow = false;
      member.userData.baseY = baseY;
      member.userData.phase = rand() * Math.PI * 2;
      crowdGroup.add(member);
      crowdMeshes.push(member);

      const head = new THREE.Mesh(headGeo, headMaterials[i % headMaterials.length]);
      const headY = baseY + h * 0.5 + 0.11;
      head.position.set(Math.cos(theta) * r, headY, Math.sin(theta) * r);
      head.castShadow = false;
      head.receiveShadow = false;
      head.userData.baseY = headY;
      head.userData.phase = member.userData.phase;
      crowdGroup.add(head);
      crowdHeads.push(head);
    }
  });

  // ---------------------------------------------------------------------
  // Colonnade, gold lintel, neon ring, banners and torches.
  // ---------------------------------------------------------------------
  const columnMat = new THREE.MeshStandardMaterial({ color: 0x3a3038, roughness: 0.85, metalness: 0.08 });
  const capitalMat = new THREE.MeshStandardMaterial({ color: GOLD, roughness: 0.35, metalness: 0.85, emissive: 0x2a1c05, emissiveIntensity: 0.5 });
  const neonMat = new THREE.MeshBasicMaterial({ color: CYAN });
  const columnCount = 10;
  for (let i = 0; i < columnCount; i += 1) {
    const theta = (i / columnCount) * Math.PI * 2;
    const x = Math.cos(theta) * 10.7;
    const z = Math.sin(theta) * 10.7;
    const column = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 3.6, 10), columnMat);
    shaft.position.y = 1.8;
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.22, 0.62), columnMat);
    base.position.y = 0.11;
    const capital = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.18, 0.58), capitalMat);
    capital.position.y = 3.7;
    const bandA = new THREE.Mesh(new THREE.TorusGeometry(0.235, 0.018, 6, 16), neonMat);
    bandA.rotation.x = Math.PI / 2;
    bandA.position.y = 1.2;
    const bandB = bandA.clone();
    bandB.position.y = 2.7;
    column.add(shaft, base, capital, bandA, bandB);
    column.position.set(x, 0, z);
    column.lookAt(0, 1.8, 0);
    root.add(column);
  }
  const lintel = new THREE.Mesh(
    new THREE.TorusGeometry(10.7, 0.075, 6, 80),
    new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: 0.75 })
  );
  lintel.rotation.x = -Math.PI / 2;
  lintel.position.y = 3.78;
  root.add(lintel);
  const neonHalo = new THREE.Mesh(
    new THREE.TorusGeometry(10.7, 0.022, 6, 80),
    new THREE.MeshBasicMaterial({ color: CYAN, transparent: true, opacity: 0.6 })
  );
  neonHalo.rotation.x = -Math.PI / 2;
  neonHalo.position.y = 3.7;
  root.add(neonHalo);

  const bannerLabels = ['LEX', 'ATLANTIS', 'GLORIA', 'MORS', 'IMPERIUM', 'SANGUIS'];
  bannerLabels.forEach((label, i) => {
    const theta = (i / bannerLabels.length) * Math.PI * 2 + Math.PI / 12;
    const banner = makeBanner(label);
    banner.position.set(Math.cos(theta) * 9.95, 1.0, Math.sin(theta) * 9.95);
    banner.lookAt(0, 2.2, 0);
    root.add(banner);
  });

  const torchFlames: THREE.Mesh[] = [];
  const torchLights: THREE.PointLight[] = [];
  const torchMat = new THREE.MeshBasicMaterial({ color: 0xffb15a, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
  const torchCount = 8;
  for (let i = 0; i < torchCount; i += 1) {
    const theta = (i / torchCount) * Math.PI * 2 + Math.PI / 8;
    const x = Math.cos(theta) * 6.15;
    const z = Math.sin(theta) * 6.15;
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.05, 1.7, 6),
      new THREE.MeshStandardMaterial({ color: 0x2a2420, roughness: 0.7, metalness: 0.5 })
    );
    pole.position.set(x, 0.85, z);
    root.add(pole);

    const bowl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.1, 0.14, 8),
      new THREE.MeshStandardMaterial({ color: GOLD, metalness: 0.8, roughness: 0.3, emissive: 0x3a1c05, emissiveIntensity: 0.6 })
    );
    bowl.position.set(x, 1.72, z);
    root.add(bowl);

    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.4, 7), torchMat.clone());
    flame.position.set(x, 1.95, z);
    flame.userData.phase = i * 0.7;
    root.add(flame);
    torchFlames.push(flame);

    // Four point lights are enough to sell the torch pools; eight would double
    // the per-fragment light cost for no visible gain.
    if (i % 2 === 0) {
      const light = new THREE.PointLight(0xff9a4a, 8, 8, 2);
      light.position.set(x, 2.05, z);
      root.add(light);
      torchLights.push(light);
    }
  }

  // ---------------------------------------------------------------------
  // The Imperator's gilded box.
  // ---------------------------------------------------------------------
  const imperialGroup = new THREE.Group();
  imperialGroup.name = 'imperial_box';
  const boxZ = -8.6;
  const dais = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 0.35, 2.6),
    new THREE.MeshStandardMaterial({ color: 0x2b2118, roughness: 0.8 })
  );
  dais.position.set(0, 1.55, boxZ);
  imperialGroup.add(dais);

  const backWall = new THREE.Mesh(
    new THREE.BoxGeometry(4.0, 2.6, 0.24),
    new THREE.MeshStandardMaterial({ color: 0x1c1410, roughness: 0.75, metalness: 0.15 })
  );
  backWall.position.set(0, 2.95, boxZ - 1.15);
  imperialGroup.add(backWall);

  const canopy = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 0.12, 2.9),
    new THREE.MeshStandardMaterial({ color: GOLD, metalness: 0.8, roughness: 0.3, emissive: 0x2a1c05, emissiveIntensity: 0.5 })
  );
  canopy.position.set(0, 4.35, boxZ);
  imperialGroup.add(canopy);

  // Throne.
  const throne = new THREE.Group();
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.18, 0.8), new THREE.MeshStandardMaterial({ color: 0x5a2a22, roughness: 0.6 }));
  seat.position.y = 1.95;
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.5, 0.16), new THREE.MeshStandardMaterial({ color: 0x5a2a22, roughness: 0.6 }));
  back.position.set(0, 2.65, -0.34);
  const crownBar = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.08, 0.08), new THREE.MeshBasicMaterial({ color: GOLD }));
  crownBar.position.set(0, 3.4, -0.34);
  throne.add(seat, back, crownBar);
  throne.position.set(0, 0, boxZ);
  imperialGroup.add(throne);

  // Seated Imperator silhouette.
  const imperator = new THREE.Group();
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.55, 0.3), new THREE.MeshStandardMaterial({ color: 0x2a1a18, roughness: 0.6 }));
  torso.position.y = 2.3;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 10), new THREE.MeshStandardMaterial({ color: 0xc99a72, roughness: 0.6 }));
  head.position.y = 2.72;
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.14, 0.11, 10), new THREE.MeshStandardMaterial({ color: GOLD, metalness: 0.9, roughness: 0.2, emissive: 0x4a2c05, emissiveIntensity: 0.8 }));
  crown.position.y = 2.86;
  imperator.add(torso, head, crown);
  imperator.position.set(0, 0, boxZ + 0.12);
  imperialGroup.add(imperator);

  // Praetorian silhouettes flanking the box.
  for (const side of [-1, 1]) {
    const guard = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.8, 0.22), new THREE.MeshStandardMaterial({ color: 0x1a1c24, roughness: 0.5, metalness: 0.4 }));
    body.position.y = 2.25;
    const guardHead = new THREE.Mesh(new THREE.SphereGeometry(0.105, 8, 8), new THREE.MeshStandardMaterial({ color: 0x1a1c24, roughness: 0.4, metalness: 0.6 }));
    guardHead.position.y = 2.75;
    const spear = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.9, 5), new THREE.MeshStandardMaterial({ color: GOLD, metalness: 0.8, roughness: 0.3 }));
    spear.position.set(side * 0.24, 2.3, 0.05);
    guard.add(body, guardHead, spear);
    guard.position.set(side * 1.35, 0, boxZ + 0.55);
    imperialGroup.add(guard);
  }

  // Holographic aquila above the box.
  const holo = new THREE.Group();
  const holoRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.42, 0.025, 6, 40),
    new THREE.MeshBasicMaterial({ color: CYAN, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending })
  );
  holoRing.rotation.x = Math.PI / 2;
  const eagle = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.22, 0),
    new THREE.MeshBasicMaterial({ color: CYAN, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending })
  );
  holo.add(holoRing, eagle);
  holo.position.set(0, 4.9, boxZ);
  imperialGroup.add(holo);

  const throneSpot = new THREE.SpotLight(0xffd9a0, 30, 18, Math.PI / 7, 0.5, 1.4);
  throneSpot.position.set(0, 4.8, boxZ + 1.2);
  throneSpot.target.position.set(0, 0, 0);
  imperialGroup.add(throneSpot, throneSpot.target);
  root.add(imperialGroup);

  // The throne box is always built; the flag only changes its glow. This keeps
  // the silhouette consistent and avoids a jarring pop when the Imperator attends.
  if (!opts.imperatorPresent) {
    holo.visible = false;
    throneSpot.intensity = 7;
  }

  // ---------------------------------------------------------------------
  // Atmosphere.
  // ---------------------------------------------------------------------
  const dust = addDustMotes(root, { count: 420, color: 0xffd8a0, spread: 15, height: 6.5, size: 0.045, opacity: 0.4 });

  const update = (dt: number, elapsed: number) => {
    dust.update(dt, elapsed);
    for (const member of crowdMeshes) {
      member.position.y = (member.userData.baseY as number) + Math.sin(elapsed * 2.1 + (member.userData.phase as number)) * 0.045;
    }
    for (const head of crowdHeads) {
      head.position.y = (head.userData.baseY as number) + Math.sin(elapsed * 2.1 + (head.userData.phase as number)) * 0.045;
    }
    for (const flame of torchFlames) {
      const phase = flame.userData.phase as number;
      const pulse = 0.82 + Math.sin(elapsed * 9 + phase) * 0.12 + Math.sin(elapsed * 17 + phase * 2) * 0.06;
      flame.scale.set(0.9 + Math.sin(elapsed * 7 + phase) * 0.1, pulse, 0.9 + Math.cos(elapsed * 8 + phase) * 0.1);
      const mat = flame.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.65 + pulse * 0.25;
    }
    for (let i = 0; i < torchLights.length; i += 1) {
      torchLights[i].intensity = 7 + Math.sin(elapsed * 11 + i * 1.7) * 1.6;
    }
    holo.rotation.y += dt * 0.9;
    holo.position.y = 4.9 + Math.sin(elapsed * 1.8) * 0.06;
  };

  return { root, floor, ring, crowdGroup, dust, update };
}

/** Dispose every geometry, material and texture owned by the stage. */
export function disposeArenaStage(stage: ArenaStage): void {
  const seen = new Set<THREE.Material>();
  stage.root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.geometry?.dispose();
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const mat of mats) {
        if (!mat || seen.has(mat)) continue;
        seen.add(mat);
        const textured = mat as THREE.MeshStandardMaterial;
        textured.map?.dispose();
        mat.dispose();
      }
    }
  });
  stage.dust.dispose();
  const parent = stage.root.parent;
  if (parent) parent.remove(stage.root);
}
