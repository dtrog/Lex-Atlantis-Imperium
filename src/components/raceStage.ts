import * as THREE from 'three';
import {
  addDustMotes,
  DustMotesHandle,
  enableFloorShadows,
  shadowizeLight,
} from './scene3d';
import type { RaceConditionId } from '../game/types';
import { CURSUS_ROUNDS } from '../game/cursusChampionship';
import { crowdFlashIntensity } from './scene3d/arenaEnvironment';

/**
 * The straight track of the Ludi Cursus: five lanes of sand, gold rails, a
 * checkered finish, tiered stands, and the Imperator's box. Wave 40 adds the
 * condition atmosphere (mud/heat/night), a one-draw-call raised-arm crowd with
 * energy, straight-stand ola and laugh ripples, and Championship banners.
 */
export interface RaceStageCursus {
  series: number;
  round: number;
  houseColour?: number;
}

export interface RaceStageOptions {
  imperatorPresent?: boolean;
  condition?: RaceConditionId;
  lowFidelity?: boolean;
  reducedMotion?: boolean;
  cursus?: RaceStageCursus | null;
}

export interface RaceStage {
  root: THREE.Group;
  laneZs: number[];
  startX: number;
  finishX: number;
  imperatorAnchor: THREE.Vector3;
  crowd: THREE.InstancedMesh;
  crowdHeads: THREE.InstancedMesh;
  crowdArms: THREE.InstancedMesh;
  dust: DustMotesHandle;
  update: (dt: number, elapsed: number) => void;
  setCrowdMood: (energy: number) => void;
  triggerLaughRipple: (strength: number) => void;
  triggerCrowdWave: () => void;
  triggerCeremonyWhip: () => void;
  dispose: () => void;
}

const GOLD = 0xd4a44a;
const CYAN = 0x3ee8d2;
const CRIMSON = 0x8c2f36;
const OLA_DURATION = 2.6;
const RIPPLE_DURATION = 1.5;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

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

function puddleTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);
  let seed = 41;
  const rand = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 0xffffffff);
  for (let i = 0; i < 60; i += 1) {
    ctx.strokeStyle = 'rgba(190,210,220,' + (0.05 + rand() * 0.12) + ')';
    ctx.lineWidth = 1 + rand() * 2;
    const y = rand() * 128;
    ctx.beginPath();
    ctx.moveTo(rand() * 256, y);
    ctx.lineTo(rand() * 256, y + (rand() - 0.5) * 4);
    ctx.stroke();
  }
  for (let i = 0; i < 5; i += 1) {
    const x = 30 + rand() * 196;
    const y = 20 + rand() * 88;
    const rx = 22 + rand() * 34;
    const ry = 7 + rand() * 12;
    const grad = ctx.createRadialGradient(x, y, 1, x, y, rx);
    grad.addColorStop(0, 'rgba(190,215,230,0.38)');
    grad.addColorStop(0.7, 'rgba(90,110,120,0.22)');
    grad.addColorStop(1, 'rgba(40,50,55,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function paintMotif(
  ctx: CanvasRenderingContext2D,
  motif: 'laurel' | 'wheel' | 'broken' | 'none' | undefined,
  colour: string
): void {
  if (!motif || motif === 'none') return;
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = 3;
  for (const cx of [44, 468]) {
    if (motif === 'wheel') {
      ctx.beginPath();
      ctx.arc(cx, 44, 13, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(cx, 44);
        ctx.lineTo(cx + Math.cos(a) * 12, 44 + Math.sin(a) * 12);
        ctx.stroke();
      }
    } else if (motif === 'laurel') {
      ctx.beginPath();
      ctx.arc(cx, 44, 14, Math.PI * 0.15, Math.PI * 0.85);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, 44, 9, Math.PI * 0.15, Math.PI * 0.85);
      ctx.stroke();
    } else if (motif === 'broken') {
      ctx.beginPath();
      ctx.arc(cx, 44, 13, Math.PI * 0.6, Math.PI * 1.45);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, 44, 13, Math.PI * 1.6, Math.PI * 2.45);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function bannerTexture(
  label: string,
  sub: string,
  opts: { trim?: number; motif?: 'laurel' | 'wheel' | 'broken' | 'none'; subColor?: string } = {}
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);
  ctx.fillStyle = '#120d08';
  ctx.fillRect(0, 0, 512, 160);
  const trim = typeof opts.trim === 'number' ? '#' + opts.trim.toString(16).padStart(6, '0') : '#d4a44a';
  ctx.strokeStyle = trim;
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 496, 144);
  paintMotif(ctx, opts.motif, opts.motif === 'wheel' ? '#f5dba0' : trim);
  ctx.fillStyle = opts.trim !== undefined ? '#f5dba0' : '#f5dba0';
  ctx.font = 'bold 62px serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, 256, 78, 470);
  ctx.fillStyle = opts.subColor ?? '#3ee8d2';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(sub, 256, 118, 478);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function buildRaceStage(scene: THREE.Scene, opts: RaceStageOptions = {}): RaceStage {
  const root = new THREE.Group();
  root.name = 'ludi_cursus_stage';
  scene.add(root);

  const condition: RaceConditionId = opts.condition ?? 'clear';
  const lowFidelity = Boolean(opts.lowFidelity);
  const reducedMotion = Boolean(opts.reducedMotion);
  const laneZs = [-8, -4, 0, 4, 8];
  const startX = -28;
  const finishX = 28;

  // Atmosphere — the builder owns background/fog so condition lights never stack.
  const palette: Record<RaceConditionId, { bg: number; fogNear: number; fogFar: number; hemi: [number, number, number]; key: [number, number]; fill: [number, number]; rim: [number, number] }> = {
    clear: { bg: 0x080a12, fogNear: 22, fogFar: 55, hemi: [0xffe6c4, 0x17111a, 1.05], key: [0xfff0cc, 2.7], fill: [0x5fe3d2, 0.85], rim: [0xc33a3a, 1.2] },
    mud: { bg: 0x0c0a08, fogNear: 16, fogFar: 46, hemi: [0x6b5a3a, 0x080604, 0.9], key: [0xffe2b8, 1.9], fill: [0x5fe3d2, 0.5], rim: [0xc33a3a, 0.7] },
    heat: { bg: 0x1a0d08, fogNear: 20, fogFar: 52, hemi: [0xffd6a0, 0x1a0e08, 1.1], key: [0xfff0cc, 2.9], fill: [0x5fe3d2, 0.85], rim: [0xff6a3a, 1.5] },
    night: { bg: 0x050918, fogNear: 22, fogFar: 55, hemi: [0x4060a0, 0x05060a, 0.62], key: [0xcfd8ff, 1.45], fill: [0x5fe3d2, 0.9], rim: [0x6a7aa8, 0.9] },
  };
  const pal = palette[condition];
  scene.background = new THREE.Color(pal.bg);
  scene.fog = new THREE.Fog(pal.bg, pal.fogNear, pal.fogFar);

  root.add(new THREE.HemisphereLight(pal.hemi[0], pal.hemi[1], pal.hemi[2]));
  const key = new THREE.DirectionalLight(pal.key[0], pal.key[1]);
  key.position.set(-8, 14, 10);
  shadowizeLight(key, { size: lowFidelity ? 512 : 1024 });
  root.add(key);
  const fill = new THREE.DirectionalLight(pal.fill[0], pal.fill[1]);
  fill.position.set(8, 8, -8);
  root.add(fill);
  const rim = new THREE.DirectionalLight(pal.rim[0], pal.rim[1]);
  rim.position.set(0, 5, -15);
  root.add(rim);
  if (condition === 'heat' && !lowFidelity) {
    const heatLight = new THREE.PointLight(0xffa050, 12, 40, 2);
    heatLight.position.set(0, 6, 0);
    root.add(heatLight);
  }

  // The track.
  const trackMat = new THREE.MeshStandardMaterial({ map: sandTexture(), roughness: 0.95, metalness: 0.02 });
  if (condition === 'mud') trackMat.color.setHex(0x9a8a74);
  const track = new THREE.Mesh(new THREE.PlaneGeometry(72, 26), trackMat);
  track.rotation.x = -Math.PI / 2;
  enableFloorShadows(track);
  root.add(track);

  if (condition === 'mud') {
    const puddle = new THREE.Mesh(
      new THREE.PlaneGeometry(72, 26),
      new THREE.MeshBasicMaterial({ map: puddleTexture(), transparent: true, opacity: 0.5, depthWrite: false })
    );
    puddle.rotation.x = -Math.PI / 2;
    puddle.position.y = 0.062;
    puddle.renderOrder = 1;
    root.add(puddle);
  }
  if (condition === 'heat') {
    const glare = new THREE.Mesh(
      new THREE.PlaneGeometry(36, 11),
      new THREE.MeshBasicMaterial({ color: 0xff6a2a, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })
    );
    glare.position.set(0, 13, -36);
    root.add(glare);
  }
  if (condition === 'night') {
    const moon = new THREE.Mesh(
      new THREE.CircleGeometry(6.5, 24),
      new THREE.MeshBasicMaterial({ color: 0xbfd8ff, fog: false })
    );
    moon.position.set(-30, 19, -40);
    root.add(moon);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(7.3, 0.07, 4, 28),
      new THREE.MeshBasicMaterial({ color: 0x3ee8d2, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, fog: false })
    );
    ring.position.set(-30, 19, -40);
    root.add(ring);
    if (!lowFidelity) {
      const starPositions: number[] = [];
      let starSeed = 7;
      const srand = () => ((starSeed = (starSeed * 1664525 + 1013904223) >>> 0) / 0xffffffff);
      for (let i = 0; i < 48; i += 1) {
        starPositions.push((srand() - 0.5) * 56, 16 + srand() * 18, -44 + srand() * 16);
      }
      const starGeo = new THREE.BufferGeometry();
      starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPositions, 3));
      const stars = new THREE.Points(
        starGeo,
        new THREE.PointsMaterial({ color: 0xcfe2ff, size: 0.32, sizeAttenuation: true, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending })
      );
      root.add(stars);
    }
  }

  // Gold lane rails.
  const railMat = new THREE.MeshStandardMaterial({ color: GOLD, metalness: 0.7, roughness: 0.35 });
  if (condition === 'night') railMat.color.setHex(0x9fb6d8);
  for (const z of [-10, -6, -2, 2, 6, 10]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(58, 0.045, 0.07), railMat);
    rail.position.set(0, 0.05, z);
    root.add(rail);
  }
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

  const cursus = opts.cursus ?? null;
  const houseTrim = typeof cursus?.houseColour === 'number' ? cursus.houseColour : GOLD;
  const finishTex = cursus
    ? bannerTexture('FINIS', 'SERIES ' + cursus.series + ' · ROUND ' + cursus.round + ' OF 3', { trim: houseTrim, motif: 'wheel' })
    : bannerTexture('FINIS', 'LUDI CURSUS');
  const finishBanner = new THREE.Mesh(new THREE.PlaneGeometry(11, 3.4), new THREE.MeshBasicMaterial({ map: finishTex }));
  finishBanner.position.set(finishX, 4.6, 0);
  root.add(finishBanner);
  const roundName = (CURSUS_ROUNDS[clamp(cursus?.round ?? 1, 1, 3) - 1]?.name ?? 'The Trial').toUpperCase();
  const startTex = cursus
    ? bannerTexture('CARCERES', 'ROUND ' + cursus.round + ' · ' + roundName, { trim: houseTrim, motif: 'wheel', subColor: '#F5DBA0' })
    : bannerTexture('CARCERES', 'FIVE LANES · ONE FINISH');
  const startBanner = new THREE.Mesh(new THREE.PlaneGeometry(10, 3.1), new THREE.MeshBasicMaterial({ map: startTex }));
  startBanner.position.set(startX, 4.5, 0);
  root.add(startBanner);

  // Checkered finish strip.
  const checkGeo = new THREE.BoxGeometry(0.52, 0.02, 1.7);
  const checkWhite = new THREE.MeshBasicMaterial({ color: 0xf5efe0 });
  const checkBlack = new THREE.MeshBasicMaterial({ color: 0x17120f });
  for (let li = 0; li < 5; li += 1) {
    for (let c = 0; c < 8; c += 1) {
      const tile = new THREE.Mesh(checkGeo, (li + c) % 2 === 0 ? checkWhite : checkBlack);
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

  // Instanced crowd: bodies, heads and the Wave 40 raised arms (+1 draw call).
  const cols = lowFidelity ? 13 : 20;
  const count = 2 * 4 * cols;
  const bodyGeo = new THREE.CylinderGeometry(0.16, 0.22, 0.62, 6);
  const headGeo = new THREE.SphereGeometry(0.15, 6, 5);
  const armGeo = new THREE.CylinderGeometry(0.045, 0.07, 0.62, 5);
  armGeo.translate(0, 0.31, 0);
  const bodyMat = new THREE.MeshStandardMaterial({ roughness: 0.9 });
  const headMat = new THREE.MeshStandardMaterial({ color: 0xc9a07a, roughness: 0.9 });
  const crowd = new THREE.InstancedMesh(bodyGeo, bodyMat, count);
  const crowdHeads = new THREE.InstancedMesh(headGeo, headMat, count);
  const crowdArms = new THREE.InstancedMesh(armGeo, bodyMat, count);
  crowdArms.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  crowdArms.frustumCulled = false;
  const colours = [0x8c2f36, 0x2a4d6b, 0x6b4a2c, 0x4a2a5a, 0x2f5a4a, 0xa08040];
  const dummy = new THREE.Object3D();
  const bases: Array<{ x: number; y: number; z: number; phase: number; u: number; side: number; armRank: number }> = [];
  let index = 0;
  for (const side of [-1, 1]) {
    for (let row = 0; row < 4; row += 1) {
      for (let i = 0; i < cols; i += 1) {
        const x = lowFidelity ? -27 + i * 4.15 + (row % 2) * 0.7 : -27 + i * 2.7 + (row % 2) * 0.7;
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
        dummy.position.set(x, y + 0.3, z - side * 0.2);
        dummy.scale.set(0.001, 0.001, 0.001);
        dummy.updateMatrix();
        crowdArms.setMatrixAt(index, dummy.matrix);
        const baseColour = new THREE.Color(colours[(index + row) % colours.length]);
        crowd.setColorAt(index, baseColour);
        const lifted = baseColour.clone();
        lifted.offsetHSL(0, 0, 0.09);
        crowdArms.setColorAt(index, lifted);
        bases.push({
          x, y, z,
          phase: (index * 0.73) % (Math.PI * 2),
          u: (x - startX) / (finishX - startX),
          side,
          armRank: ((index * 2654435761) >>> 0) % 1000,
        });
        index += 1;
      }
    }
  }
  crowd.instanceMatrix.needsUpdate = true;
  crowdHeads.instanceMatrix.needsUpdate = true;
  crowdArms.instanceMatrix.needsUpdate = true;
  if (crowd.instanceColor) crowd.instanceColor.needsUpdate = true;
  if (crowdArms.instanceColor) crowdArms.instanceColor.needsUpdate = true;
  root.add(crowd, crowdHeads, crowdArms);

  // P2 — camera flashes in the stands: a single Points draw call, skipped for
  // reduced motion and thinned to 8 specks on low-fidelity software WebGL.
  let crowdFlashGeo: THREE.BufferGeometry | null = null;
  let crowdFlashMat: THREE.PointsMaterial | null = null;
  let crowdFlashes: THREE.Points | null = null;
  if (!reducedMotion) {
    const flashCount = lowFidelity ? 8 : 18;
    const flashPositions = new Float32Array(flashCount * 3);
    for (let i = 0; i < flashCount; i += 1) {
      const pick = bases[Math.min(bases.length - 1, Math.floor(((i + 0.5) / flashCount) * bases.length))];
      flashPositions[i * 3] = pick.x;
      flashPositions[i * 3 + 1] = pick.y + 0.95;
      flashPositions[i * 3 + 2] = pick.z;
    }
    crowdFlashGeo = new THREE.BufferGeometry();
    crowdFlashGeo.setAttribute('position', new THREE.BufferAttribute(flashPositions, 3));
    crowdFlashMat = new THREE.PointsMaterial({
      color: 0xfff1c4,
      size: 0.22,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });
    crowdFlashes = new THREE.Points(crowdFlashGeo, crowdFlashMat);
    crowdFlashes.name = 'race_crowd_flashes';
    crowdFlashes.frustumCulled = false;
    root.add(crowdFlashes);
  }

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

  // Torch pools along the rails (4 on low-fidelity, 10 on full).
  const torchLights: THREE.PointLight[] = [];
  const torchColour = condition === 'night' ? 0x7f9cff : 0xff7b32;
  const torchBase = condition === 'night' ? 3.6 : lowFidelity ? 4.2 : 6.5;
  if (lowFidelity) {
    [-18, -2, 12, 22].forEach((x, i) => {
      const torch = new THREE.PointLight(torchColour, torchBase, 12, 1.8);
      torch.position.set(x, 3.0, (i % 2 === 0 ? 1 : -1) * 12.2);
      root.add(torch);
      torchLights.push(torch);
    });
  } else {
    for (const side of [-1, 1]) {
      for (const x of [-20, -10, 0, 10, 20]) {
        const torch = new THREE.PointLight(torchColour, torchBase, 12, 1.8);
        torch.position.set(x, 3.0, side * 12.2);
        root.add(torch);
        torchLights.push(torch);
      }
    }
  }

  const dustConfig: Record<RaceConditionId, { count: number; colour: number; size: number; opacity: number; height: number }> = {
    clear: { count: 360, colour: 0xffd8a0, size: 0.045, opacity: 0.45, height: 7 },
    mud: { count: 150, colour: 0xa8957a, size: 0.055, opacity: 0.5, height: 5 },
    heat: { count: 130, colour: 0xffb070, size: 0.04, opacity: 0.55, height: 5 },
    night: { count: 120, colour: 0x8fb8ff, size: 0.04, opacity: 0.42, height: 6 },
  };
  const dustDef = dustConfig[condition];
  const dust = addDustMotes(root, {
    count: lowFidelity ? Math.round(dustDef.count / 2) : dustDef.count,
    color: dustDef.colour,
    spread: 26,
    height: dustDef.height,
    size: dustDef.size,
    opacity: dustDef.opacity,
  });

  // Crowd energy and pulses.
  let targetEnergy = 0.22;
  let energy = 0.22;
  let lastElapsed = 0;
  let olaStart = -100;
  let rippleStart = -100;
  let rippleU = 0.5;
  let rippleStrength = 0;
  let whipAt = -100;

  const setCrowdMood = (next: number) => {
    targetEnergy = Number.isFinite(next) ? clamp(next, 0, 1) : 0.22;
  };
  const triggerLaughRipple = (strength: number) => {
    if (reducedMotion) return;
    const s = Number.isFinite(strength) ? clamp(strength, 0, 1) : 0.3;
    if (lastElapsed - rippleStart < 0.25 && s <= rippleStrength) return;
    rippleStart = lastElapsed;
    rippleStrength = s;
  };
  const triggerCrowdWave = () => {
    if (reducedMotion) return;
    olaStart = lastElapsed;
    whipAt = lastElapsed;
  };
  const triggerCeremonyWhip = () => {
    whipAt = lastElapsed;
  };

  const update = (dt: number, elapsed: number) => {
    lastElapsed = elapsed;
    dust.update(dt, elapsed);
    energy += (targetEnergy - energy) * (1 - Math.exp(-2.2 * dt));

    const olaK = (elapsed - olaStart) / OLA_DURATION;
    const olaActive = !reducedMotion && olaK >= 0 && olaK < 1;
    const ripK = (elapsed - rippleStart) / RIPPLE_DURATION;
    const ripActive = !reducedMotion && ripK >= 0 && ripK < 1;
    const bobAmp = (0.035 + 0.115 * energy) * (reducedMotion ? 0.35 : 1);
    const bobSpeed = (2.0 + 4.4 * energy) * (reducedMotion ? 0.45 : 1);
    const armCut = Math.floor(energy * 820);

    for (let i = 0; i < bases.length; i += 1) {
      const b = bases[i];
      let olaBand = 0;
      let olaLift = 0;
      if (olaActive) {
        const lag = b.side < 0 ? 0.06 / OLA_DURATION : 0;
        const progress = clamp(olaK - lag, 0, 1);
        const band = clamp(1 - Math.abs(b.u - progress) / 0.2, 0, 1);
        olaBand = band * band * Math.sin(Math.PI * progress);
        olaLift = 0.34 * olaBand;
      }
      let ripBand = 0;
      let ripLift = 0;
      if (ripActive) {
        const band = clamp(1 - Math.abs(b.u - rippleU) / 0.34, 0, 1);
        ripBand = band * band * Math.sin(Math.PI * clamp(ripK, 0, 1)) * rippleStrength;
        ripLift = 0.2 * ripBand;
      }
      const bob = Math.sin(elapsed * bobSpeed + b.phase) * bobAmp + olaLift + ripLift;
      const yaw = Math.sin(elapsed * (1.6 + 2.4 * energy) + b.phase * 0.5) * 0.22 * energy;
      const pulseBand = Math.max(olaBand, ripBand);

      dummy.position.set(b.x, b.y + bob, b.z);
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      crowd.setMatrixAt(i, dummy.matrix);

      dummy.position.set(b.x, b.y + 0.48 + bob * 1.15, b.z);
      dummy.rotation.set(-0.22 * ripBand, yaw, 0);
      dummy.updateMatrix();
      crowdHeads.setMatrixAt(i, dummy.matrix);

      const raised = b.armRank < armCut || pulseBand > 0.12;
      const armScale = raised ? clamp(0.55 + energy * 0.45 + pulseBand * 0.6, 0, 1) : 0.001;
      dummy.position.set(b.x, b.y + 0.3 + bob * 0.6, b.z - b.side * 0.22);
      dummy.rotation.set(0, 0, b.side * 0.35 + Math.sin(elapsed * (2.2 + 2 * energy) + b.phase) * 0.16);
      dummy.scale.set(1, armScale, 1);
      dummy.updateMatrix();
      crowdArms.setMatrixAt(i, dummy.matrix);
    }
    crowd.instanceMatrix.needsUpdate = true;
    crowdHeads.instanceMatrix.needsUpdate = true;
    crowdArms.instanceMatrix.needsUpdate = true;
    if (crowdFlashMat) {
      const flash = crowdFlashIntensity(elapsed * (0.9 + 1.4 * energy) + 0.37, energy, reducedMotion);
      crowdFlashMat.opacity = flash * (lowFidelity ? 0.7 : 1);
    }
    for (let i = 0; i < torchLights.length; i += 1) {
      torchLights[i].intensity = torchBase + Math.sin(elapsed * 10 + i * 1.7) * (torchBase * 0.23);
    }
    holo.rotation.z += dt * 0.9;
    // Banner whip is stored for the ceremony/track; banners stay legible without per-frame allocation.
    if (elapsed - whipAt > 1) whipAt = -100;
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
    crowdFlashGeo?.dispose();
    crowdFlashMat?.dispose();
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
    crowdArms,
    dust,
    update,
    setCrowdMood,
    triggerLaughRipple,
    triggerCrowdWave,
    triggerCeremonyWhip,
    dispose,
  };
}
