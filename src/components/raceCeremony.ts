import * as THREE from 'three';
import {
  LAUREL_PETAL_COUNT,
  LAUREL_PETAL_COUNT_LOW_FIDELITY,
  LAUREL_SHOWER_DURATION,
} from './scene3d/arenaEnvironment';

/**
 * Wave 40 — the Cursus ceremony set: a stone-and-gold podium, the Golden
 * Cursus wheel (rim, spokes, hub, laurel wreath, leaves) and the laurel
 * shower. Pure Three.js, no React, zero new lights.
 */
export type CursusCeremonyOutcome = 'house' | 'rival' | 'none' | 'round';

export interface CursusCeremonyOptions {
  finishX: number;
  lowFidelity?: boolean;
  reducedMotion?: boolean;
}

export interface CursusCeremony {
  root: THREE.Group;
  podiumX: number;
  heroX: number;
  slotX: (rank: 1 | 2 | 3) => number;
  slotY: (rank: 1 | 2 | 3) => number;
  show: (outcome: CursusCeremonyOutcome, opts?: { posthumous?: boolean; championColour?: number }) => void;
  /** Show the 3D champion nameplate above the podium; hidden on low fidelity (the DOM strip carries it). */
  showNameplate: (name: string, sub: string, colour?: number) => void;
  triggerWheel: () => void;
  triggerPetals: (seed?: number) => void;
  update: (dt: number, elapsed: number) => void;
  dispose: () => void;
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function buildCursusCeremony(scene: THREE.Scene, opts: CursusCeremonyOptions): CursusCeremony {
  const lowFidelity = Boolean(opts.lowFidelity);
  const reducedMotion = Boolean(opts.reducedMotion);
  const podiumX = opts.finishX + 4.2;
  const heroX = podiumX;
  const root = new THREE.Group();
  root.name = 'cursus_ceremony';
  scene.add(root);

  // 3D champion nameplate sprite (P1 art polish). Built lazily; skipped on low fidelity.
  let nameplate: THREE.Sprite | null = null;
  let nameplateMat: THREE.SpriteMaterial | null = null;
  const drawNameplateTexture = (name: string, sub: string, colour?: number): THREE.CanvasTexture | null => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 80;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    const accent = typeof colour === 'number' && Number.isFinite(colour) ? '#' + (colour & 0xffffff).toString(16).padStart(6, '0') : '#d4a44a';
    ctx.fillStyle = 'rgba(10, 8, 12, 0.92)';
    ctx.beginPath();
    ctx.roundRect(2, 2, 252, 76, 9);
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = accent;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f5dba0';
    ctx.font = 'bold 14px serif';
    ctx.fillText('CURSUS CHAMPION', 128, 23);
    ctx.fillStyle = '#fff1d6';
    ctx.font = 'bold 24px serif';
    ctx.fillText(name.slice(0, 24), 128, 48);
    ctx.fillStyle = '#e6c7f5';
    ctx.font = 'italic 12px serif';
    ctx.fillText(sub.slice(0, 46), 128, 67);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 1;
    return texture;
  };

  // Podium: three stone steps + gold caps + a house-colour ribbon on the top step.
  const podium = new THREE.Group();
  podium.visible = false;
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x241c20, roughness: 0.86, metalness: 0.04 });
  const capMat = new THREE.MeshStandardMaterial({ color: 0xd4a44a, metalness: 0.8, roughness: 0.3 });
  const ribbonMat = new THREE.MeshStandardMaterial({ color: 0xd4a44a, metalness: 0.4, roughness: 0.5 });
  const stepSpecs: Array<{ rank: 1 | 2 | 3; x: number; y: number; h: number }> = [
    { rank: 1, x: podiumX, y: 0.45, h: 0.9 },
    { rank: 2, x: podiumX - 2.35, y: 0.29, h: 0.58 },
    { rank: 3, x: podiumX + 2.35, y: 0.16, h: 0.32 },
  ];
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const steps = new THREE.InstancedMesh(unitBox, stoneMat, 3);
  const caps = new THREE.InstancedMesh(unitBox, capMat, 3);
  const dummy = new THREE.Object3D();
  stepSpecs.forEach((spec, i) => {
    dummy.position.set(spec.x, spec.y, 0);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(2.2, spec.h, 1.9);
    dummy.updateMatrix();
    steps.setMatrixAt(i, dummy.matrix);
    dummy.position.set(spec.x, spec.h + 0.025, 0);
    dummy.scale.set(2.22, 0.05, 1.92);
    dummy.updateMatrix();
    caps.setMatrixAt(i, dummy.matrix);
  });
  steps.instanceMatrix.needsUpdate = true;
  caps.instanceMatrix.needsUpdate = true;
  podium.add(steps, caps);
  const ribbon = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.12, 0.04), ribbonMat);
  ribbon.position.set(podiumX, 0.84, 0.96);
  podium.add(ribbon);
  // Posthumous: an empty top step with a glowing ring inlay.
  const emptyRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.5, 0.03, 4, 20),
    new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  emptyRing.rotation.x = -Math.PI / 2;
  emptyRing.position.set(podiumX, 0.93, 0);
  emptyRing.visible = false;
  podium.add(emptyRing);
  root.add(podium);

  // The Golden Cursus prop.
  const wheel = new THREE.Group();
  wheel.visible = false;
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xd4a44a, metalness: 0.85, roughness: 0.25, emissive: 0x4a3510, emissiveIntensity: 0.4,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xb8b4ac, metalness: 0.8, roughness: 0.3, emissive: 0x1a1a1a, emissiveIntensity: 0.4,
  });
  const wreathMat = new THREE.MeshStandardMaterial({
    color: 0xb9a24a, metalness: 0.6, roughness: 0.4, emissive: 0x2a2408, emissiveIntensity: 0.35,
  });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, side: THREE.DoubleSide });
  const wheelMetals: THREE.Mesh[] = [];

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.075, 6, 24), goldMat);
  wheel.add(rim);
  wheelMetals.push(rim);

  const spokeGeo = new THREE.BoxGeometry(0.055, 0.56, 0.055);
  const spokes = new THREE.InstancedMesh(spokeGeo, goldMat, 8);
  for (let i = 0; i < 8; i += 1) {
    dummy.position.set(0, 0, 0);
    dummy.rotation.set(0, 0, (i * Math.PI) / 4);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    spokes.setMatrixAt(i, dummy.matrix);
  }
  spokes.instanceMatrix.needsUpdate = true;
  wheel.add(spokes);

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.22, 10), goldMat);
  hub.rotation.x = Math.PI / 2;
  wheel.add(hub);
  wheelMetals.push(hub);

  const arcGeo = new THREE.TorusGeometry(0.86, 0.035, 4, 14, Math.PI * 0.86);
  const arcA = new THREE.Mesh(arcGeo, wreathMat);
  arcA.rotation.set(0.25, 0, -0.62);
  arcA.position.y = -0.05;
  const arcB = new THREE.Mesh(arcGeo, wreathMat);
  arcB.rotation.set(0.25, 0, Math.PI * 0.18);
  arcB.position.y = -0.05;
  wheel.add(arcA, arcB);

  if (!lowFidelity) {
    const leafGeo = new THREE.PlaneGeometry(0.13, 0.26);
    const leaves = new THREE.InstancedMesh(leafGeo, leafMat, 12);
    const leafGreen = new THREE.Color(0x7a8a3a);
    const leafGold = new THREE.Color(0xd4a44a);
    for (let i = 0; i < 12; i += 1) {
      const sideSign = i % 2 === 0 ? -1 : 1;
      const angle = Math.PI * 0.15 + (Math.floor(i / 2) / 5) * Math.PI * 0.72;
      const r = 0.98;
      dummy.position.set(sideSign * Math.cos(angle) * r, -0.42 - Math.sin(angle) * r * 0.55, 0);
      dummy.rotation.set(0, 0, sideSign * 0.7 + Math.cos(angle) * 0.4);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      leaves.setMatrixAt(i, dummy.matrix);
      leaves.setColorAt(i, i % 3 === 0 ? leafGold : leafGreen);
    }
    leaves.instanceMatrix.needsUpdate = true;
    if (leaves.instanceColor) leaves.instanceColor.needsUpdate = true;
    wheel.add(leaves);
  }

  let wheelBaseY = 2.45;
  let wheelRevealAt = -1;
  let elapsedNow = 0;
  root.add(wheel);

  // Laurel shower (house finals only).
  const petalCount = lowFidelity ? LAUREL_PETAL_COUNT_LOW_FIDELITY : LAUREL_PETAL_COUNT;
  const petalGeo = new THREE.PlaneGeometry(0.12, 0.2);
  const petalMat = new THREE.MeshBasicMaterial({
    color: 0xffffff, side: THREE.DoubleSide, transparent: true, opacity: 0.95, depthWrite: false,
  });
  const petals = new THREE.InstancedMesh(petalGeo, petalMat, petalCount);
  petals.visible = false;
  petals.frustumCulled = false;
  const petalPalette = [0xd4a44a, 0xf0c060, 0xc0392b, 0xe56b6b, 0xf5e6c8, 0xb83232];
  const pBaseX = new Float32Array(petalCount);
  const pBaseZ = new Float32Array(petalCount);
  const pY = new Float32Array(petalCount);
  const pFall = new Float32Array(petalCount);
  const pDrift = new Float32Array(petalCount);
  const pSway = new Float32Array(petalCount);
  const pRate = new Float32Array(petalCount);
  const pPhase = new Float32Array(petalCount);
  const pRotX = new Float32Array(petalCount);
  const pRotY = new Float32Array(petalCount);
  const pRotZ = new Float32Array(petalCount);
  const pSpin = new Float32Array(petalCount);
  for (let i = 0; i < petalCount; i += 1) {
    petals.setColorAt(i, new THREE.Color(petalPalette[i % petalPalette.length]));
  }
  if (petals.instanceColor) petals.instanceColor.needsUpdate = true;
  let petalStart = -1;
  let petalsActive = false;
  root.add(petals);

  const triggerPetals = (seed = 1) => {
    const rng = mulberry32(seed * 7919 + 13);
    for (let i = 0; i < petalCount; i += 1) {
      pBaseX[i] = podiumX + (rng() * 2 - 1) * 4.2;
      pBaseZ[i] = (rng() * 2 - 1) * 2.6;
      pY[i] = 8 + rng() * 6;
      pFall[i] = 1.3 + rng() * 1.5;
      pDrift[i] = (rng() * 2 - 1) * 0.5;
      pSway[i] = 0.4 + rng() * 0.6;
      pRate[i] = 1.2 + rng() * 2.2;
      pPhase[i] = rng() * Math.PI * 2;
      pRotX[i] = rng() * Math.PI;
      pRotY[i] = rng() * Math.PI;
      pRotZ[i] = rng() * Math.PI;
      pSpin[i] = 1.5 + rng() * 3;
    }
    petalStart = elapsedNow;
    petalsActive = true;
    petals.visible = true;
  };

  const show = (
    outcome: CursusCeremonyOutcome,
    showOpts: { posthumous?: boolean; championColour?: number } = {}
  ) => {
    const finalChampion = outcome === 'house' || outcome === 'rival';
    if (nameplate) nameplate.visible = false;
    podium.visible = finalChampion;
    wheel.visible = finalChampion;
    wheelRevealAt = -1;
    wheel.scale.setScalar(0.001);
    const steel = outcome === 'rival';
    rim.material = steel ? steelMat : goldMat;
    hub.material = steel ? steelMat : goldMat;
    spokes.material = steel ? steelMat : goldMat;
    wreathMat.color.setHex(steel ? 0x7f8a8f : 0xb9a24a);
    wreathMat.emissive.setHex(steel ? 0x11181a : 0x2a2408);
    const posthumous = Boolean(showOpts.posthumous);
    emptyRing.visible = finalChampion && posthumous;
    wheelBaseY = posthumous ? 2.25 : 2.45;
    wheel.position.set(podiumX, wheelBaseY, posthumous ? 0 : 0.55);
    if (typeof showOpts.championColour === 'number' && Number.isFinite(showOpts.championColour)) {
      ribbonMat.color.setHex(showOpts.championColour);
    } else {
      ribbonMat.color.setHex(0xd4a44a);
    }
    if (!finalChampion) {
      petalsActive = false;
      petals.visible = false;
    }
  };

  const showNameplate = (name: string, sub: string, colour?: number) => {
    if (lowFidelity) {
      if (nameplate) nameplate.visible = false;
      return;
    }
    if (!nameplate) {
      nameplateMat = new THREE.SpriteMaterial({
        transparent: true,
        depthTest: false,
        depthWrite: false,
      });
      nameplate = new THREE.Sprite(nameplateMat);
      nameplate.name = 'cursus_champion_nameplate';
      nameplate.position.set(podiumX, 4.55, 0);
      nameplate.scale.set(3.4, 1.06, 1);
      nameplate.renderOrder = 15;
      root.add(nameplate);
    }
    const texture = drawNameplateTexture(name, sub, colour);
    if (!texture || !nameplateMat || !nameplate) return;
    const old = nameplateMat.map;
    nameplateMat.map = texture;
    nameplateMat.needsUpdate = true;
    nameplate.visible = true;
    old?.dispose();
  };

  const triggerWheel = () => {
    if (!wheel.visible) return;
    wheelRevealAt = elapsedNow;
  };

  const update = (dt: number, elapsed: number) => {
    elapsedNow = elapsed;
    if (wheel.visible) {
      const spin = reducedMotion ? 0.15 : 0.9;
      wheel.rotation.y += dt * spin;
      wheel.position.y = wheelBaseY + (reducedMotion ? 0 : Math.sin(elapsed * 1.6) * 0.06);
      if (wheelRevealAt >= 0) {
        const t = clamp((elapsed - wheelRevealAt) / 0.45, 0, 1);
        const scale = reducedMotion || lowFidelity ? t : 1 - Math.pow(1 - t, 3) + Math.sin(t * Math.PI * 3) * 0.06 * (1 - t);
        wheel.scale.setScalar(Math.max(0.001, scale));
      }
    }
    if (petalsActive && petalStart >= 0) {
      const t = elapsed - petalStart;
      if (t >= LAUREL_SHOWER_DURATION) {
        petalsActive = false;
        petals.visible = false;
      } else {
        const fade = Math.min(1, (LAUREL_SHOWER_DURATION - t) / 0.8);
        const fallScale = reducedMotion ? 0.5 : 1;
        for (let i = 0; i < petalCount; i += 1) {
          pY[i] -= pFall[i] * dt * fallScale;
          if (pY[i] < 0) pY[i] += 12;
          pRotX[i] += pSpin[i] * dt * 0.6;
          pRotY[i] += pSpin[i] * dt * 0.4;
          pRotZ[i] += pSpin[i] * dt;
          dummy.position.set(
            pBaseX[i] + Math.sin(elapsed * pRate[i] + pPhase[i]) * pSway[i] + pDrift[i] * Math.min(1, t),
            pY[i],
            pBaseZ[i]
          );
          dummy.rotation.set(pRotX[i], pRotY[i], pRotZ[i]);
          dummy.scale.setScalar(fade);
          dummy.updateMatrix();
          petals.setMatrixAt(i, dummy.matrix);
        }
        petals.instanceMatrix.needsUpdate = true;
      }
    }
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
    if (nameplateMat) {
      nameplateMat.map?.dispose();
      nameplateMat.dispose();
      nameplateMat = null;
    }
    if (nameplate) {
      root.remove(nameplate);
      nameplate = null;
    }
    if (petals.instanceColor) petals.instanceColor = null;
    const parent = root.parent;
    if (parent) parent.remove(root);
  };

  return {
    root,
    podiumX,
    heroX,
    slotX: (rank) => (rank === 1 ? podiumX : rank === 2 ? podiumX - 2.35 : podiumX + 2.35),
    slotY: (rank) => (rank === 1 ? 0.9 : rank === 2 ? 0.58 : 0.32),
    show,
    showNameplate,
    triggerWheel,
    triggerPetals,
    update,
    dispose,
  };
}
