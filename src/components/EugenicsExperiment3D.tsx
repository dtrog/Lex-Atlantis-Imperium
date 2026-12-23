import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import {
  ActorAnimController,
  CombatVfxManager,
  addDustMotes,
  addInkOutline,
  buildArticulatedBeast,
  buildArticulatedHumanoid,
  configureCinematicRenderer,
  createActorAnimController,
  detectSoftwareWebGL,
  enableFloorShadows,
  enableRigShadows,
  shadowizeLight,
} from './scene3d';
import { disposeSceneResources } from './scene3d/disposeSceneResources';
import type { BeastColors } from './BeastBreeding3D';
import { audioEngine, type EugenicsBeat } from '../game/audio';

export type EugenicsPhase = 'prep' | 'charge' | 'fallen' | 'born';
export type EugenicsMode = 'sentient' | 'beast';
export type EugenicsSubjectKind = 'slave' | 'heir' | 'spouse';

/** Plain data needed to stage the Eugenecist's operating-theatre cinematic. */
export interface EugenicsCinematicScene {
  mode: EugenicsMode;
  sireName: string;
  sireColors: BeastColors;
  /** The second beast for beast x beast cross-breeding. */
  damName?: string;
  damColors?: BeastColors;
  /** The sacrificed sentient (sentient mode only). */
  subjectName?: string;
  subjectRole?: string;
  subjectKind?: EugenicsSubjectKind;
  progenyName: string;
  progenyColors: BeastColors;
  progenyStrainName?: string;
  cost: number;
  /** Sentient splice only — beast × beast spends no sentient and carries no ethics/tyranny entry. */
  ethicsDelta?: number;
  tyrannyDelta?: number;
}

export interface EugenicsExperiment3DProps extends EugenicsCinematicScene {
  onClose: () => void;
}

/** Real seconds from the start of the operation. */
const PHASE_AT = { charge: 2.4, fallen: 5.0, born: 7.6 } as const;

const PHASE_ORDER: EugenicsPhase[] = ['prep', 'charge', 'fallen', 'born'];

const PHASE_LABEL: Record<EugenicsPhase, string> = {
  prep: 'THE BINDING',
  charge: 'THE TRANSFUSION',
  fallen: 'THE FALLEN',
  born: 'THE PROGENY',
};

const PHASE_STEP: Record<EugenicsPhase, string> = {
  prep: 'I',
  charge: 'II',
  fallen: 'III',
  born: 'IV',
};

const PHASE_PROGRESS: Record<EugenicsPhase, number> = {
  prep: 18,
  charge: 44,
  fallen: 74,
  born: 100,
};

/**
 * The Eugenecist's operating theatre — a Frankenstein-style 3D sequence for
 * cross-breeding. The beasts and the Magister Generis (the office GLB) stage
 * a gothic laboratory; at the transfusion the victim is covered and the
 * "THE FALLEN" card names the sentient that was spent. At the fourth beat the
 * spliced progeny rises on the same marble slab.
 *
 * This component is visual only: the deterministic engine has already
 * consumed the subject and added the hybrid before the curtain goes up.
 */
export const EugenicsExperiment3D: React.FC<EugenicsExperiment3DProps> = (props) => {
  const {
    mode,
    sireName,
    sireColors,
    damName,
    damColors,
    subjectName,
    subjectRole,
    subjectKind,
    progenyName,
    progenyColors,
    progenyStrainName,
    cost,
    ethicsDelta = 0,
    tyrannyDelta = 0,
    onClose,
  } = props;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const [phase, setPhase] = useState<EugenicsPhase>('prep');
  const cuedRef = useRef<EugenicsPhase>('prep');

  // Stage-driven score spine: one cue per beat, never per frame. `prep` is silent.
  useEffect(() => {
    if (phase === 'prep') {
      cuedRef.current = 'prep';
      return;
    }
    if (cuedRef.current === phase) return;
    cuedRef.current = phase;
    audioEngine.playEugenicsBeat(phase as EugenicsBeat);
  }, [phase]);

  const subjectDisplay = mode === 'sentient' ? subjectName ?? 'the condemned' : damName ?? 'the second beast';
  const fallenRole = subjectRole ?? 'a life spent on the slab';

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050409);
    scene.fog = new THREE.Fog(0x050409, 14, 34);

    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
    camera.position.set(0, 4.0, 10.2);
    const camLook = new THREE.Vector3(0, 1.55, 0.7);
    camera.lookAt(camLook);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    configureCinematicRenderer(renderer, { exposure: 1.28 });
    container.appendChild(renderer.domElement);
    const isSoftwareGl = detectSoftwareWebGL();
    let disposed = false;
    let inkLines = 0;

    // ---------------------------------------------------------------- helpers
    const addBox = (
      w: number,
      h: number,
      d: number,
      mat: THREE.Material,
      x: number,
      y: number,
      z: number,
      parent: THREE.Object3D = scene,
    ) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    };
    const addCyl = (
      rTop: number,
      rBottom: number,
      h: number,
      seg: number,
      mat: THREE.Material,
      x: number,
      y: number,
      z: number,
      parent: THREE.Object3D = scene,
    ) => {
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBottom, h, seg), mat);
      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    };

    // ---------------------------------------------------------------- lights
    scene.add(new THREE.HemisphereLight(0xb2a0ff, 0x1c140f, 0.85));
    const key = new THREE.DirectionalLight(0xffd9b0, 2.3);
    key.position.set(-6, 8, 8);
    shadowizeLight(key, { size: 1024 });
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x8a7bff, 1.45);
    rim.position.set(-7, 6, -8);
    scene.add(rim);

    const lampLight = new THREE.PointLight(0xffd6a0, 3.2, 13, 1.8);
    lampLight.position.set(0, 5.2, 0.7);
    scene.add(lampLight);
    const sigilLight = new THREE.PointLight(0x9a6bff, 2.2, 12, 1.8);
    sigilLight.position.set(0, 2.2, 0.8);
    scene.add(sigilLight);
    const operatorLight = new THREE.PointLight(0xffb46a, 2.6, 8, 2);
    operatorLight.position.set(-3.8, 3.0, -0.3);
    scene.add(operatorLight);
    const flashLight = new THREE.PointLight(0xffffff, 0, 22, 1.5);
    flashLight.position.set(0, 3.4, 0.7);
    scene.add(flashLight);
    const soulLight = new THREE.PointLight(0x8feaff, 0, 9, 2);
    soulLight.position.set(0, 2.0, 0.7);
    scene.add(soulLight);

    const dust = addDustMotes(scene, {
      count: 320,
      color: 0xc8b3ff,
      spread: 26,
      height: 9,
      size: 0.05,
      opacity: 0.42,
    });

    // ---------------------------------------------------------------- materials
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x9a8c80, roughness: 0.92, metalness: 0.05 });
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x5c4d6c, roughness: 0.72, metalness: 0.22 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd9aa5c, roughness: 0.32, metalness: 0.85 });
    const copperMat = new THREE.MeshStandardMaterial({ color: 0xa85e38, roughness: 0.38, metalness: 0.8 });
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x24222c, roughness: 0.55, metalness: 0.7 });
    const marbleMat = new THREE.MeshStandardMaterial({ color: 0xe2d8c4, roughness: 0.42, metalness: 0.08 });
    const darkMarbleMat = new THREE.MeshStandardMaterial({ color: 0x1c1823, roughness: 0.55, metalness: 0.25 });
    const clothMat = new THREE.MeshStandardMaterial({ color: 0xe8decb, roughness: 0.95, metalness: 0.0 });
    const leatherMat = new THREE.MeshStandardMaterial({ color: 0x2f221c, roughness: 0.8, metalness: 0.15 });
    const oxbloodMat = new THREE.MeshStandardMaterial({ color: 0x8a2630, roughness: 0.85, metalness: 0.05 });
    const floorMat = new THREE.MeshStandardMaterial({ color: 0x4a4038, roughness: 0.82, metalness: 0.22 });

    // Wave 14 — basalt over the wall, gilded bronze on the coil/portal hardware.
    const stageTextures: THREE.Texture[] = [];
    const loadStageTexture = (
      url: string,
      material: THREE.MeshStandardMaterial,
      repeatX: number,
      repeatY: number,
      albedo: number,
    ) => {
      const texture = new THREE.TextureLoader().load(
        url,
        (loaded) => {
          loaded.colorSpace = THREE.SRGBColorSpace;
          loaded.wrapS = THREE.RepeatWrapping;
          loaded.wrapT = THREE.RepeatWrapping;
          loaded.repeat.set(repeatX, repeatY);
          loaded.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
          loaded.needsUpdate = true;
          if (disposed) {
            loaded.dispose();
            return;
          }
          material.map = loaded;
          material.color.setHex(albedo);
          material.needsUpdate = true;
        },
        undefined,
        () => {
          // Fallback flat colour stays.
        },
      );
      stageTextures.push(texture);
    };
    loadStageTexture('/textures/basalt_ashlar.jpg', stoneMat, 8, 4, 0xd8cec2);
    loadStageTexture('/textures/gilded_bronze.jpg', brassMat, 2, 2, 0xfff1d6);

    // ---------------------------------------------------------------- floor + sigil
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(15, 64),
      floorMat,
    );
    floor.rotation.x = -Math.PI / 2;
    enableFloorShadows(floor);
    scene.add(floor);

    const sigilMat = new THREE.MeshBasicMaterial({
      color: 0xa77aff,
      transparent: true,
      opacity: 0.46,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const sigil = new THREE.Mesh(new THREE.TorusGeometry(2.85, 0.055, 8, 72), sigilMat);
    sigil.name = 'eugenics_sigil';
    sigil.rotation.x = -Math.PI / 2;
    sigil.position.set(0, 0.035, 0.7);
    scene.add(sigil);
    const sigilInner = new THREE.Mesh(new THREE.RingGeometry(1.15, 1.32, 48), sigilMat);
    sigilInner.name = 'eugenics_sigil_inner';
    sigilInner.rotation.x = -Math.PI / 2;
    sigilInner.position.set(0, 0.04, 0.7);
    scene.add(sigilInner);
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2;
      const tick = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.015, 0.5), sigilMat);
      tick.position.set(Math.sin(a) * 2.2, 0.04, 0.7 + Math.cos(a) * 2.2);
      tick.rotation.y = a;
      scene.add(tick);
    }

    // ---------------------------------------------------------------- gothic back wall
    addBox(28, 11, 0.6, stoneMat, 0, 5.5, -6.5);
    for (const px of [-7.9, -3.0, 3.0, 7.9]) {
      addBox(0.6, 8.6, 0.7, pillarMat, px, 4.3, -6.0);
      addBox(0.86, 0.26, 0.86, pillarMat, px, 8.48, -6.0);
      addBox(0.82, 0.24, 0.82, pillarMat, px, 0.16, -6.0);
    }
    for (const [wx, glow] of [
      [-5.7, 0x1e1a48],
      [0, 0x311b5c],
      [5.7, 0x1e1a48],
    ] as const) {
      const glass = new THREE.Mesh(
        new THREE.PlaneGeometry(1.7, 3.0),
        new THREE.MeshBasicMaterial({ color: glow, transparent: true, opacity: 0.9 }),
      );
      glass.position.set(wx, 4.25, -6.12);
      scene.add(glass);
      const arch = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.12, 8, 28, Math.PI), pillarMat);
      arch.position.set(wx, 5.75, -6.08);
      scene.add(arch);
      addBox(0.13, 3.0, 0.24, pillarMat, wx - 0.85, 4.25, -6.08);
      addBox(0.13, 3.0, 0.24, pillarMat, wx + 0.85, 4.25, -6.08);
      addBox(0.06, 3.0, 0.06, pillarMat, wx, 4.25, -6.04);
      addBox(1.7, 0.06, 0.06, pillarMat, wx, 4.25, -6.04);
      addBox(1.7, 0.06, 0.06, pillarMat, wx, 5.1, -6.04);
    }
    // Watchful oculus above the nave.
    const oculusRing = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.13, 10, 36), brassMat);
    oculusRing.position.set(0, 8.55, -6.0);
    scene.add(oculusRing);
    const oculusGlass = new THREE.Mesh(
      new THREE.CircleGeometry(0.86, 36),
      new THREE.MeshBasicMaterial({ color: 0x3b1e66 }),
    );
    oculusGlass.position.set(0, 8.55, -6.05);
    scene.add(oculusGlass);
    addBox(0.06, 1.7, 0.05, pillarMat, 0, 8.55, -5.99);
    addBox(1.7, 0.06, 0.05, pillarMat, 0, 8.55, -5.99);

    // Hanging oxblood banners with a brass spine and tassel bar.
    const bannerMat = new THREE.MeshStandardMaterial({
      color: 0x4b1322,
      roughness: 0.9,
      metalness: 0.05,
      side: THREE.DoubleSide,
    });
    for (const bx of [-6.95, 6.95]) {
      const banner = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 3.1), bannerMat);
      banner.position.set(bx, 4.6, -5.95);
      scene.add(banner);
      addBox(1.05, 0.07, 0.07, brassMat, bx, 6.18, -5.9);
      addBox(0.9, 0.12, 0.05, brassMat, bx, 3.0, -5.9);
      addBox(0.07, 2.7, 0.02, brassMat, bx, 4.6, -5.88);
    }

    // ---------------------------------------------------------------- portal ring + tesla coils
    const portalMat = new THREE.MeshStandardMaterial({
      color: 0x4b3a7a,
      emissive: 0x9a6bff,
      emissiveIntensity: 1.2,
      metalness: 0.75,
      roughness: 0.3,
    });
    const portal = new THREE.Group();
    portal.name = 'eugenics_portal';
    portal.position.set(0, 3.6, -1.9);
    scene.add(portal);
    const portalOuter = new THREE.Mesh(new THREE.TorusGeometry(2.72, 0.085, 10, 72), portalMat);
    portal.add(portalOuter);
    const portalInner = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.035, 8, 64), portalMat);
    portalInner.rotation.z = 0.6;
    portal.add(portalInner);
    const portalDisc = new THREE.Mesh(
      new THREE.CircleGeometry(2.68, 48),
      new THREE.MeshBasicMaterial({
        color: 0x2a1450,
        transparent: true,
        opacity: 0.28,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    portalDisc.position.z = -0.05;
    portal.add(portalDisc);
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      const stud = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), brassMat);
      stud.position.set(Math.cos(a) * 2.72, Math.sin(a) * 2.72, 0.06);
      portal.add(stud);
    }

    const coilOrbs: THREE.MeshStandardMaterial[] = [];
    for (const sx of [-3.6, 3.6]) {
      addCyl(0.5, 0.7, 0.5, 16, ironMat, sx, 0.25, -1.2);
      addCyl(0.16, 0.2, 3.3, 12, copperMat, sx, 2.15, -1.2);
      for (let k = 0; k < 4; k += 1) {
        const coil = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.055, 8, 20), brassMat);
        coil.rotation.x = Math.PI / 2;
        coil.position.set(sx, 1.1 + k * 0.7, -1.2);
        coil.castShadow = true;
        scene.add(coil);
      }
      const orbMat = new THREE.MeshStandardMaterial({
        color: 0xe7d6ff,
        emissive: 0xb98cff,
        emissiveIntensity: 2.8,
        roughness: 0.25,
      });
      coilOrbs.push(orbMat);
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), orbMat);
      orb.position.set(sx, 4.05, -1.2);
      scene.add(orb);
      const orbRing = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.04, 8, 28), brassMat);
      orbRing.position.set(sx, 4.05, -1.2);
      scene.add(orbRing);
    }

    // Suspended surgical lamp.
    const shade = new THREE.Mesh(
      new THREE.CylinderGeometry(0.5, 1.5, 0.55, 28, 1, true),
      new THREE.MeshStandardMaterial({
        color: 0x3a2a1a,
        metalness: 0.8,
        roughness: 0.4,
        side: THREE.DoubleSide,
      }),
    );
    shade.position.set(0, 5.75, 0.7);
    scene.add(shade);
    const lampDisc = new THREE.Mesh(
      new THREE.CircleGeometry(1.38, 36),
      new THREE.MeshBasicMaterial({ color: 0xffe4b5, side: THREE.DoubleSide }),
    );
    lampDisc.rotation.x = Math.PI / 2;
    lampDisc.position.set(0, 5.46, 0.7);
    scene.add(lampDisc);
    addCyl(0.045, 0.045, 4.2, 8, brassMat, 0, 7.8, 0.7);

    // Glass gene-vats glowing behind the theatre.
    for (const [vx, vz, coreColor] of [
      [-6.8, -3.5, 0x6fe8a8],
      [6.8, -3.5, 0xffb45e],
    ] as const) {
      const glassMat = new THREE.MeshStandardMaterial({
        color: 0x25435c,
        roughness: 0.15,
        metalness: 0.2,
        transparent: true,
        opacity: 0.28,
      });
      const vat = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.78, 2.8, 20), glassMat);
      vat.position.set(vx, 1.6, vz);
      scene.add(vat);
      const coreMat = new THREE.MeshBasicMaterial({ color: coreColor, transparent: true, opacity: 0.62 });
      const core = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 2.2, 14), coreMat);
      core.position.set(vx, 1.5, vz);
      scene.add(core);
      for (const [ry, rr] of [
        [0.2, 0.8],
        [3.0, 0.72],
      ] as const) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.08, 8, 24), ironMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.set(vx, ry, vz);
        scene.add(ring);
      }
    }

    // Candelabra flanking the slab.
    for (const sx of [-5.25, 5.25]) {
      addCyl(0.06, 0.18, 2.1, 10, brassMat, sx, 1.05, 1.55);
      addBox(0.9, 0.06, 0.06, brassMat, sx, 2.05, 1.55);
      for (const dx of [-0.4, 0, 0.4]) {
        addCyl(0.035, 0.035, 0.22, 8, clothMat, sx + dx, 2.2, 1.55);
        const flame = new THREE.Mesh(
          new THREE.SphereGeometry(0.055, 8, 8),
          new THREE.MeshBasicMaterial({ color: 0xffc978 }),
        );
        flame.scale.y = 1.6;
        flame.position.set(sx + dx, 2.37, 1.55);
        scene.add(flame);
      }
    }

    // ---------------------------------------------------------------- operating table
    addBox(3.7, 0.24, 1.5, darkMarbleMat, 0, 0.86, 0.7);
    addBox(3.9, 0.1, 1.66, marbleMat, 0, 1.01, 0.7);
    addBox(3.98, 0.035, 1.74, brassMat, 0, 0.965, 0.7);
    for (const lx of [-1.55, 1.55]) {
      for (const lz of [0.05, 1.35]) {
        addCyl(0.075, 0.11, 0.82, 10, brassMat, lx, 0.43, lz);
      }
    }
    addBox(3.1, 0.08, 0.08, brassMat, 0, 0.3, 0.05);
    addBox(3.1, 0.08, 0.08, brassMat, 0, 0.3, 1.35);

    // The victim: a bound sentient on the slab, assembled from simple volumes.
    const victim = new THREE.Group();
    victim.name = 'eugenics_victim';
    scene.add(victim);
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xc8b197, roughness: 0.85 });
    const tunicColor = subjectKind === 'slave' ? 0x4b4639 : subjectKind === 'heir' ? 0x6a2230 : 0x2d3350;
    const tunicMat = new THREE.MeshStandardMaterial({ color: tunicColor, roughness: 0.9 });
    const hairMat = new THREE.MeshStandardMaterial({ color: subjectKind === 'heir' ? 0x5a3b22 : 0x1f1814, roughness: 0.95 });

    addBox(1.0, 0.28, 0.5, tunicMat, 0, 1.22, 0.7, victim);
    addBox(0.42, 0.24, 0.44, tunicMat, 0.62, 1.2, 0.7, victim);
    for (const lz of [0.56, 0.84]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.9, 10), tunicMat);
      leg.rotation.z = Math.PI / 2;
      leg.position.set(1.16, 1.19, lz);
      leg.castShadow = true;
      victim.add(leg);
      addBox(0.24, 0.13, 0.18, leatherMat, 1.66, 1.16, lz, victim);
    }
    for (const az of [0.31, 1.09]) {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.055, 0.85, 8), skinMat);
      arm.rotation.z = Math.PI / 2;
      arm.position.set(0.08, 1.22, az);
      arm.castShadow = true;
      victim.add(arm);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), skinMat);
      hand.position.set(-0.38, 1.22, az);
      victim.add(hand);
    }
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.2, 10), skinMat);
    neck.rotation.z = Math.PI / 2;
    neck.position.set(-0.55, 1.3, 0.7);
    victim.add(neck);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 18, 14), skinMat);
    head.scale.set(1, 0.9, 1);
    head.position.set(-0.82, 1.34, 0.7);
    head.castShadow = true;
    victim.add(head);
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), hairMat);
    hair.scale.set(0.92, 0.72, 1.0);
    hair.position.set(-0.9, 1.4, 0.7);
    victim.add(hair);
    for (const ez of [0.64, 0.76]) {
      addBox(0.06, 0.018, 0.035, new THREE.MeshBasicMaterial({ color: 0x2a2019 }), -0.86, 1.508, ez, victim);
    }
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.06, 6), skinMat);
    nose.position.set(-0.79, 1.52, 0.7);
    victim.add(nose);

    // Restraints across the wrists, chest and ankles.
    for (const sx of [-1.28, -0.62, 0.34, 1.16]) {
      addBox(0.075, 0.045, 1.38, leatherMat, sx, 1.385, 0.7, victim);
      addBox(0.11, 0.07, 0.13, brassMat, sx, 1.41, 1.14, victim);
    }
    if (subjectKind === 'heir') {
      const circlet = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.028, 8, 24), brassMat);
      circlet.rotation.y = Math.PI / 2;
      circlet.position.set(-0.82, 1.37, 0.7);
      victim.add(circlet);
    } else if (subjectKind === 'slave') {
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.03, 8, 20), ironMat);
      collar.rotation.y = Math.PI / 2;
      collar.position.set(-0.57, 1.29, 0.7);
      victim.add(collar);
    } else {
      const shawl = addBox(0.5, 0.08, 0.62, new THREE.MeshStandardMaterial({ color: 0x394263, roughness: 0.9 }), -0.98, 1.2, 0.7, victim);
      shawl.name = 'eugenics_victim_shawl';
    }

    // Shroud: dropped over the slab when the victim is taken by the splice.
    const shroudGroup = new THREE.Group();
    shroudGroup.name = 'eugenics_shroud';
    // The draped oxblood shroud GLB (scripts/blender/eugenics_shroud.py) has
    // its origin at the slab-top centre: head at -x, feet at +x, +y up.
    shroudGroup.position.set(0, 1.055, 0.7);
    shroudGroup.visible = false;
    shroudGroup.scale.x = 0.001;
    scene.add(shroudGroup);
    // Fallback only: the flat box shroud if the GLB cannot be fetched.
    const addFallbackShroud = () => {
      addBox(3.05, 0.11, 0.98, clothMat, 0, 0.06, 0, shroudGroup);
      addBox(0.34, 0.02, 0.2, oxbloodMat, 0.62, 0.14, 0.42, shroudGroup);
      const fallbackSeal = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 12), brassMat);
      fallbackSeal.rotation.x = Math.PI / 2;
      fallbackSeal.position.set(0.62, 0.15, 0.54);
      shroudGroup.add(fallbackSeal);
      container.setAttribute('data-eugenics-shroud-loaded', 'fallback');
    };

    // Soul wisp rising from the fallen body toward the portal.
    const wisp = new THREE.Group();
    wisp.visible = false;
    wisp.position.set(0, 1.62, 0.7);
    scene.add(wisp);
    const wispMat = new THREE.MeshBasicMaterial({
      color: 0x9adfff,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    wisp.add(new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 12), wispMat));
    for (const [dx, dy, dz, r] of [
      [0.18, 0.15, 0.08, 0.06],
      [-0.15, 0.28, -0.05, 0.05],
      [0.05, 0.42, 0.12, 0.045],
    ] as const) {
      const mote = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), wispMat);
      mote.position.set(dx, dy, dz);
      wisp.add(mote);
    }
    const wispHalo = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.012, 6, 24), wispMat);
    wispHalo.rotation.x = Math.PI / 2;
    wisp.add(wispHalo);

    // ---------------------------------------------------------------- rigs
    const vfx = new CombatVfxManager(scene);
    const controllers: ActorAnimController[] = [];
    let fallbackRig: ReturnType<typeof buildArticulatedHumanoid> | null = null;

    const parentA = buildArticulatedBeast({ ...sireColors, scale: 0.86 });
    parentA.root.position.set(-4.45, 0, 1.05);
    parentA.root.rotation.y = Math.PI / 2.4;
    scene.add(parentA.root);
    const ctrlA = createActorAnimController(parentA, { phaseOffset: 0.1 });
    controllers.push(ctrlA);
    enableRigShadows(parentA.root);

    let parentB: ReturnType<typeof buildArticulatedBeast> | null = null;
    let ctrlB: ActorAnimController | null = null;
    if (mode === 'beast' && damColors) {
      parentB = buildArticulatedBeast({ ...damColors, scale: 0.86 });
      parentB.root.position.set(4.45, 0, 1.05);
      parentB.root.rotation.y = -Math.PI / 2.4;
      scene.add(parentB.root);
      ctrlB = createActorAnimController(parentB, { phaseOffset: 0.55 });
      controllers.push(ctrlB);
      enableRigShadows(parentB.root);
    }

    const progenyRig = buildArticulatedBeast({ ...progenyColors, scale: 1.25 });
    progenyRig.root.position.set(0, 1.08, 0.7);
    progenyRig.root.rotation.y = 0.24;
    progenyRig.root.scale.setScalar(0.001);
    progenyRig.root.visible = false;
    scene.add(progenyRig.root);
    const ctrlProgeny = createActorAnimController(progenyRig, { phaseOffset: 0.3 });
    controllers.push(ctrlProgeny);
    enableRigShadows(progenyRig.root);

    // A brass tray of vials next to the Magister.
    const tray = new THREE.Group();
    tray.position.set(-2.7, 0, -0.7);
    scene.add(tray);
    addBox(0.95, 0.68, 0.55, ironMat, 0, 0.34, 0, tray);
    addBox(1.02, 0.07, 0.62, marbleMat, 0, 0.71, 0, tray);
    for (const [vx, color] of [
      [-0.28, 0xc08cff],
      [0.0, 0x7feed0],
      [0.28, 0xffc36e],
    ] as const) {
      const vial = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.055, 0.26, 10),
        new THREE.MeshBasicMaterial({ color }),
      );
      vial.position.set(vx, 0.88, 0.02);
      tray.add(vial);
    }
    addBox(0.5, 0.05, 0.18, brassMat, 0.0, 0.82, -0.15, tray);

    // In sentient mode the right side carries the blood ledger instead of a second beast.
    if (mode === 'sentient') {
      const ledger = new THREE.Group();
      ledger.position.set(4.35, 0, 0.55);
      scene.add(ledger);
      addBox(0.9, 0.8, 0.55, ironMat, 0, 0.4, 0, ledger);
      addBox(1.02, 0.07, 0.68, marbleMat, 0, 0.84, 0, ledger);
      for (const px of [-0.22, 0.22]) {
        const page = new THREE.Mesh(
          new THREE.PlaneGeometry(0.38, 0.27),
          new THREE.MeshStandardMaterial({ color: 0xd9c9a4, roughness: 0.9 }),
        );
        page.rotation.x = -Math.PI / 2;
        page.rotation.z = px < 0 ? 0.05 : -0.05;
        page.position.set(px, 0.89, 0.02);
        ledger.add(page);
      }
      addBox(0.05, 0.012, 0.36, oxbloodMat, 0, 0.9, 0.02, ledger);
    }

    // Ink Stage Kit — draw every static mesh first; the Magister GLB joins the
    // contour pass when it resolves, or the fallback rig does if it cannot.
    inkLines = addInkOutline(scene, { isSoftwareGl });
    container.dataset.inkStageLines = String(inkLines);

    // Load the Eugenecist office model; a hooded fallback keeps the room readable if it fails.
    const addFallbackOperator = () => {
      if (disposed) return;
      fallbackRig = buildArticulatedHumanoid({
        archetype: 'councillor',
        cloakColor: 0x1e2a2a,
        armorColor: 0x6e1820,
        visualTheme: 'cyber_cyan',
        castShadow: true,
        receiveShadow: true,
      });
      fallbackRig.root.position.set(-3.95, 0, -0.75);
      fallbackRig.root.rotation.y = 1.2;
      fallbackRig.root.scale.setScalar(1.02);
      scene.add(fallbackRig.root);
      if (!isSoftwareGl) {
        inkLines += addInkOutline(fallbackRig.root, { isSoftwareGl });
        container.dataset.inkStageLines = String(inkLines);
      }
      enableRigShadows(fallbackRig.root);
      controllers.push(createActorAnimController(fallbackRig, { phaseOffset: 0.2 }));
      container.setAttribute('data-eugenicist-loaded', 'fallback');
    };
    const gltfLoader = new GLTFLoader();
    gltfLoader.load(
      '/models/eugenicist_magister_generis.glb',
      (gltf) => {
        if (disposed) return;
        const magister = gltf.scene;
        magister.name = 'eugenics_magister_glb';
        magister.position.set(-3.95, 0, -0.75);
        magister.rotation.y = 1.2;
        magister.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            const mesh = child as THREE.Mesh;
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
            for (const m of mats) {
              const standard = m as THREE.MeshStandardMaterial;
              if (standard && 'envMapIntensity' in standard) standard.envMapIntensity = 0.9;
            }
          }
        });
        scene.add(magister);
        if (!isSoftwareGl) {
          inkLines += addInkOutline(magister, { isSoftwareGl });
          container.dataset.inkStageLines = String(inkLines);
        }
        container.setAttribute('data-eugenicist-loaded', '1');
      },
      undefined,
      () => {
        console.warn('Eugenicist GLB unavailable; using a hooded procedural Magister.');
        addFallbackOperator();
      },
    );

    // AD-09 (Wave 40): the draped oxblood shroud built in Blender.  The
    // height-field sheet carries the body silhouette, gold hem braid and a
    // brass chest seal; it unrolls over the body on the fallen beat exactly
    // like the old box did (scale.x 0.001 → 1, synchronised in render()).
    gltfLoader.load(
      '/models/eugenics_shroud.glb',
      (gltf) => {
        if (disposed) return;
        const shroud = gltf.scene;
        shroud.name = 'eugenics_shroud_glb';
        shroud.traverse((child) => {
          if (!(child as THREE.Mesh).isMesh) return;
          const mesh = child as THREE.Mesh;
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          for (const m of mats) {
            const standard = m as THREE.MeshStandardMaterial;
            if (!standard) continue;
            if ('envMapIntensity' in standard) standard.envMapIntensity = 0.8;
            // A single height-field sheet + flat ribbons: render both faces.
            standard.side = THREE.DoubleSide;
            // Push the woven swatch from dusty rose to oxblood under the
            // purple lamps: keep the red, cut the green/blue sheen channels.
            if (standard.name === 'Shroud_OxbloodLinen') {
              standard.color.setRGB(1.0, 0.5, 0.45);
              standard.roughness = 0.95;
            }
            standard.needsUpdate = true;
          }
        });
        shroudGroup.add(shroud);
        container.setAttribute('data-eugenics-shroud-loaded', '1');
        if (!isSoftwareGl) {
          inkLines += addInkOutline(shroud, { isSoftwareGl });
          container.dataset.inkStageLines = String(inkLines);
        }
      },
      undefined,
      () => {
        console.warn('Eugenics shroud GLB unavailable; using the flat box shroud.');
        addFallbackShroud();
      },
    );

    // ---------------------------------------------------------------- lightning arcs
    const ARC_SEG = 9;
    const arcMat = new THREE.LineBasicMaterial({
      color: 0xe2ccff,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const arcLines: THREE.Line[] = [];
    for (let i = 0; i < 3; i += 1) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((ARC_SEG + 1) * 3), 3));
      const line = new THREE.Line(geo, arcMat);
      line.frustumCulled = false;
      line.visible = false;
      scene.add(line);
      arcLines.push(line);
    }
    const arcOrigins = [
      new THREE.Vector3(-3.6, 4.05, -1.2),
      new THREE.Vector3(3.6, 4.05, -1.2),
      new THREE.Vector3(-3.6, 4.05, -1.2),
    ];
    const arcTargets = [
      new THREE.Vector3(0, 1.6, 0.7),
      new THREE.Vector3(0, 1.6, 0.7),
      new THREE.Vector3(3.6, 4.05, -1.2),
    ];
    const drawArcs = (t: number) => {
      for (let l = 0; l < arcLines.length; l += 1) {
        const attr = arcLines[l].geometry.getAttribute('position') as THREE.BufferAttribute;
        const o = arcOrigins[l];
        const e = arcTargets[l];
        for (let j = 0; j <= ARC_SEG; j += 1) {
          const f = j / ARC_SEG;
          const wobble = Math.sin(Math.PI * f) * (0.55 + 0.2 * Math.sin(t * 7 + l));
          attr.setXYZ(
            j,
            THREE.MathUtils.lerp(o.x, e.x, f) + Math.sin(f * 17 + t * 31 + l * 2.1) * wobble * 0.65,
            THREE.MathUtils.lerp(o.y, e.y, f) + Math.sin(f * 13 + t * 27 + l) * wobble * 0.55,
            THREE.MathUtils.lerp(o.z, e.z, f) + Math.cos(f * 15 + t * 29 + l * 3.3) * wobble * 0.6,
          );
        }
        attr.needsUpdate = true;
      }
    };

    // ---------------------------------------------------------------- animation
    const targetPos = new THREE.Vector3(0, 4.0, 10.2);
    const targetLook = new THREE.Vector3(0, 1.55, 0.7);
    const tgtPos = new THREE.Vector3();
    const tgtLook = new THREE.Vector3();

    const start = performance.now();
    let last = start;
    let elapsed = 0;
    let stage: EugenicsPhase = 'prep';
    let flash = 0;
    let chargeFxTimer = 0;
    let raf = 0;

    const render = (now: number) => {
      raf = requestAnimationFrame(render);
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      elapsed = Math.max(0, (now - start) / 1000);

      const nextStage: EugenicsPhase =
        elapsed >= PHASE_AT.born ? 'born' : elapsed >= PHASE_AT.fallen ? 'fallen' : elapsed >= PHASE_AT.charge ? 'charge' : 'prep';
      if (nextStage !== stage) {
        const prev = stage;
        stage = nextStage;
        setPhase(nextStage);

        if (stage === 'charge') {
          ctrlA.setState('attack');
          if (ctrlB) ctrlB.setState('attack');
          vfx.spawnShockwaveRing({ position: new THREE.Vector3(0, 0.06, 0.7), color: 0xb98cff, maxRadius: 5, duration: 0.9 });
          vfx.spawnHitBurst({ position: new THREE.Vector3(0, 1.6, 0.7), color: 0xd6b3ff, count: 22, speed: 3.4, duration: 0.6 });
        } else if (stage === 'fallen') {
          flash = 1.05;
          victim.visible = false;
          shroudGroup.visible = true;
          shroudGroup.scale.x = 0.001;
          wisp.visible = true;
          ctrlA.setState('idle');
          if (ctrlB) ctrlB.setState('idle');
          vfx.spawnShockwaveRing({ position: new THREE.Vector3(0, 0.06, 0.7), color: 0xb07aff, maxRadius: 6.2, duration: 1.0 });
          vfx.spawnHitBurst({ position: new THREE.Vector3(0, 1.6, 0.7), color: 0xcf9dff, count: 30, speed: 4.3, duration: 0.7 });
          vfx.spawnHitBurst({ position: new THREE.Vector3(0, 1.3, 0.7), color: 0x9ff0ff, count: 14, speed: 2.6, duration: 1.1 });
        } else if (stage === 'born') {
          flash = 1.35;
          shroudGroup.visible = false;
          wisp.visible = false;
          progenyRig.root.visible = true;
          ctrlProgeny.setState('attack');
          vfx.spawnShockwaveRing({ position: new THREE.Vector3(0, 0.06, 0.7), color: 0xffd27a, maxRadius: 7.2, duration: 1.1 });
          vfx.spawnShockwaveRing({ position: new THREE.Vector3(0, 0.07, 0.7), color: 0xfff1c9, maxRadius: 3.2, duration: 0.55 });
          vfx.spawnHitBurst({ position: new THREE.Vector3(0, 2.1, 0.7), color: 0xffd27a, count: 40, speed: 4.8, duration: 0.85 });
        }
        void prev;
      }

      // Camera choreography: press in for the transfusion, drift to the shroud, pull back for the progeny.
      if (stage === 'charge') {
        tgtPos.set(0, 3.6, 9.5);
        tgtLook.set(0, 1.75, 0.7);
      } else if (stage === 'fallen') {
        tgtPos.set(-0.95, 3.3, 8.8);
        tgtLook.set(0, 1.45, 0.7);
      } else if (stage === 'born') {
        tgtPos.set(0, 3.6, 8.4);
        tgtLook.set(0, 1.9, 0.6);
      } else {
        tgtPos.set(0, 4.0, 10.2);
        tgtLook.set(0, 1.55, 0.7);
      }
      targetPos.lerp(tgtPos, Math.min(1, dt * 2.2));
      targetLook.lerp(tgtLook, Math.min(1, dt * 2.2));
      camera.position.copy(targetPos);
      if (stage === 'charge' || stage === 'fallen') {
        camera.position.x += Math.sin(elapsed * 43) * 0.03;
        camera.position.y += Math.cos(elapsed * 37) * 0.025;
      } else if (stage === 'born' && elapsed < PHASE_AT.born + 0.65) {
        camera.position.y += Math.sin(elapsed * 60) * 0.02 * (1 - (elapsed - PHASE_AT.born) / 0.65);
      }
      camera.lookAt(targetLook);

      // Shroud closes over the fallen; the wisp climbs toward the portal.
      if (stage === 'fallen') {
        const k = Math.min(1, Math.max(0, (elapsed - PHASE_AT.fallen) / 0.55));
        shroudGroup.scale.x = 0.05 + 0.95 * k;
      }
      if (wisp.visible) {
        const t = Math.max(0, elapsed - PHASE_AT.fallen);
        const climb = Math.min(1, t / 2.35);
        wisp.position.y = 1.62 + climb * 3.3;
        wisp.position.x = Math.sin(t * 2.8) * 0.55 * Math.min(1, t);
        wisp.position.z = 0.7 - climb * 0.9;
        const fade = t < 0.25 ? t / 0.25 : t > 2.2 ? Math.max(0, 1 - (t - 2.2) / 0.45) : 1;
        wispMat.opacity = 0.9 * fade;
        soulLight.position.copy(wisp.position);
        soulLight.intensity = 3.4 * fade;
      } else {
        soulLight.intensity = 0;
      }

      // The progeny swells onto the slab in the first second after birth.
      if (stage === 'born') {
        const k = Math.min(1, Math.max(0, (elapsed - PHASE_AT.born) / 1.15));
        const eased = 1 - Math.pow(1 - k, 3);
        const scale = 0.001 + eased * 0.999;
        progenyRig.root.scale.setScalar(scale);
        progenyRig.root.position.y = 1.08 + Math.sin(k * Math.PI) * 0.14;
      }

      // Lightning arcs crackle during the charge and linger briefly after.
      let arcOpacity = 0;
      if (stage === 'charge') arcOpacity = 0.55 + 0.35 * Math.sin(elapsed * 23);
      else if (stage === 'fallen') arcOpacity = Math.max(0, 0.55 - (elapsed - PHASE_AT.fallen) * 0.45);
      else if (stage === 'born') arcOpacity = Math.max(0, 0.4 - (elapsed - PHASE_AT.born) * 0.8);
      arcMat.opacity = Math.max(0, arcOpacity);
      const showArcs = arcMat.opacity > 0.02;
      if (showArcs) drawArcs(elapsed);
      for (const line of arcLines) line.visible = showArcs;

      // Charge pulses: rings from the slab and sparks off the portal.
      if (stage === 'charge') {
        chargeFxTimer += dt;
        if (chargeFxTimer > 0.55) {
          chargeFxTimer = 0;
          vfx.spawnShockwaveRing({ position: new THREE.Vector3(0, 0.06, 0.7), color: 0x9c6bff, maxRadius: 4.2, duration: 0.8 });
          vfx.spawnHitBurst({ position: new THREE.Vector3(0, 1.65, 0.7), color: 0xd6b3ff, count: 12, speed: 3.0, duration: 0.45 });
        }
      } else {
        chargeFxTimer = 0;
      }

      // Animate the room's hardware.
      flash = Math.max(0, flash - dt * 2.5);
      flashLight.intensity = flash * 14;
      renderer.toneMappingExposure = 1.28 + flash * 0.65;
      lampLight.intensity = 3.0 + Math.sin(elapsed * 2.3) * 0.35;
      sigilLight.intensity = 1.8 + Math.sin(elapsed * 3.8) * 0.5 + (stage === 'charge' ? 1.8 : 0);
      portalMat.emissiveIntensity = 1.0 + Math.sin(elapsed * 3.1) * 0.3 + (stage === 'charge' ? 1.4 : stage === 'born' ? 1.6 : 0);
      sigilMat.opacity = 0.36 + Math.sin(elapsed * 3.3) * 0.12 + (stage === 'charge' ? 0.18 : 0);
      sigil.rotation.z = elapsed * (stage === 'charge' ? 0.75 : 0.35);
      sigilInner.rotation.z = -elapsed * 0.55;
      portalOuter.rotation.z = elapsed * (stage === 'charge' ? 0.25 : 0.08);
      portalInner.rotation.z = 0.6 - elapsed * 0.32;
      for (const orbMat of coilOrbs) orbMat.emissiveIntensity = 2.2 + Math.sin(elapsed * 9) * 0.6 + (stage === 'charge' ? 2.4 : 0);
      if (parentA) parentA.root.position.x = -4.45 + Math.sin(elapsed * 1.8) * 0.04;
      if (parentB) parentB.root.position.x = 4.45 - Math.sin(elapsed * 1.8 + 0.7) * 0.04;

      for (const controller of controllers) controller.update(dt, elapsed, false);
      dust.update(dt, elapsed);
      vfx.update(dt, false);

      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(render);

    // ---------------------------------------------------------------- sizing + cleanup
    const resize = () => {
      const w = container.clientWidth || 1;
      const h = container.clientHeight || 1;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      renderer.domElement.style.display = 'block';
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(container);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      observer.disconnect();
      dust.dispose();
      vfx.dispose();
      parentA.dispose();
      parentB?.dispose();
      progenyRig.dispose();
      fallbackRig?.dispose();
      for (const texture of stageTextures) texture.dispose();
      disposeSceneResources(scene);
      renderer.dispose();
      renderer.forceContextLoss();
      if (renderer.domElement.parentElement === container) container.removeChild(renderer.domElement);
      container.removeAttribute('data-eugenicist-loaded');
      container.removeAttribute('data-eugenics-shroud-loaded');
      container.removeAttribute('data-ink-stage-lines');
    };
    // The scene is rebuilt only when the cast or the mode changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, subjectKind, sireColors, damColors, progenyColors, subjectName, sireName, damName]);

  const copy =
    phase === 'prep'
      ? {
          kicker: 'PHASE I · THE BINDING',
          line:
            mode === 'sentient'
              ? `${sireName} is loosed from its cage. ${subjectDisplay} is bound to the slab.`
              : `${sireName} and ${subjectDisplay} are chained inside the splice ring.`,
        }
      : phase === 'charge'
        ? {
            kicker: 'PHASE II · THE TRANSFUSION',
            line:
              mode === 'sentient'
                ? 'The coils howl. Lightning carries the beast into the sentient marrow.'
                : 'The coils howl. Lightning locks the two bloodlines into one.',
          }
        : phase === 'fallen'
          ? {
              kicker: 'PHASE III · THE FALLEN',
              line:
                mode === 'sentient'
                  ? `${subjectDisplay} is consumed — the body feeds the splice.`
                  : 'The old bloodlines are spent. No sentient is taken.',
            }
          : {
              kicker: 'PHASE IV · THE PROGENY',
              line:
                mode === 'sentient'
                  ? 'The fallen is no more. Something new rises from the slab.'
                  : 'A chimera rises from the slab.',
            };

  const phaseLabel = PHASE_LABEL[phase];
  const phaseIndex = PHASE_ORDER.indexOf(phase);

  return (
    <div
      data-testid="eugenics-cinematic"
      data-mode={mode}
      data-phase={phase}
      role="dialog"
      aria-modal="true"
      aria-labelledby="eugenics-cinematic-title"
      className="fixed inset-0 z-[70] flex flex-col bg-[#050407]/96 text-[#EAE1D0]"
    >
      <style>{`
        @keyframes eugenicsRise { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes eugenicsFade { from { opacity: 0; } to { opacity: 1; } }
      `}</style>
      <header className="flex items-center justify-between gap-3 border-b border-[#3B322B] px-5 py-3">
        <div className="min-w-0">
          <div className="font-mono-num text-[10px] uppercase tracking-[0.34em] text-[#C7A6FF]">
            OFFICINA GENERIS · OPERATING THEATRE
          </div>
          <h2 id="eugenics-cinematic-title" className="font-display text-xl text-[#F5DBA0]">
            THE EUGENICIST&apos;S FRANKENSTEIN
          </h2>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <span
            data-testid="eugenics-phase-label"
            className="hidden items-center gap-2 rounded border border-[#6C4B93] bg-[#161022] px-3 py-1 font-mono-num text-[11px] tracking-[0.16em] text-[#E6C7F5] sm:flex"
          >
            <span className="text-[#9B7BFF]">{phase === 'born' ? 'BORN' : 'IN PROGRESS'}</span>
            <span>{phaseLabel}</span>
          </span>
          <button
            type="button"
            data-testid="eugenics-close"
            onClick={onClose}
            disabled={phase !== 'born'}
            className="rounded border border-[#8C6B3D] bg-[#2D2415] px-4 py-2 font-display text-[11px] font-bold uppercase tracking-[0.16em] text-[#F5DBA0] transition hover:bg-[#40311C] disabled:cursor-not-allowed disabled:opacity-45"
          >
            {phase === 'born' ? 'Leave the Theatre' : 'The operation is in progress…'}
          </button>
        </div>
      </header>

      <div className="relative min-h-0 flex-1">
        <div ref={containerRef} data-testid="eugenics-canvas-wrap" className="absolute inset-0" />

        {/* Dossier: who is on the slab / who is in the ring */}
        <div className="pointer-events-none absolute left-4 top-4 w-[245px] rounded-lg border border-[#3B322B] bg-[#09080C]/88 px-4 py-3 shadow-xl sm:left-6 sm:top-6">
          <div className="font-mono-num text-[10px] uppercase tracking-[0.28em] text-[#9B8FB0]">
            {mode === 'sentient' ? 'THE SUBJECT' : 'THE PARENTS'}
          </div>
          {mode === 'sentient' ? (
            <>
              <div data-testid="eugenics-subject-name" className="mt-1 font-display text-lg leading-tight text-[#F5DBA0]">
                {subjectDisplay}
              </div>
              <div data-testid="eugenics-subject-role" className="mt-0.5 text-[12px] text-[#D8A4A4]">
                {fallenRole}
              </div>
              <div className="mt-2 border-t border-[#2A2420] pt-2 font-mono-num text-[10px] uppercase tracking-[0.12em] text-[#A99A86]">
                Sire · {sireName}
              </div>
            </>
          ) : (
            <>
              <div className="mt-1 font-display text-lg leading-tight text-[#F5DBA0]">{sireName}</div>
              <div className="text-[11px] text-[#A99A86]">×</div>
              <div className="font-display text-lg leading-tight text-[#F5DBA0]">{damName}</div>
              <div className="mt-2 border-t border-[#2A2420] pt-2 font-mono-num text-[10px] uppercase tracking-[0.12em] text-[#A99A86]">
                No sentient is spent
              </div>
            </>
          )}
        </div>

        {/* Ledger of consequences */}
        <div className="pointer-events-none absolute right-4 top-4 w-[232px] rounded-lg border border-[#3B322B] bg-[#09080C]/88 px-4 py-3 shadow-xl sm:right-6 sm:top-6">
          <div className="font-mono-num text-[10px] uppercase tracking-[0.28em] text-[#9B8FB0]">THE LEDGER</div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="font-mono-num text-[10px] uppercase tracking-[0.16em] text-[#A99A86]">Cost</span>
            <span className="font-mono-num text-lg text-[#F5DBA0]">−{cost} DA</span>
          </div>
          {mode === 'sentient' ? (
            <>
              <div className="mt-1 flex items-baseline justify-between">
                <span className="font-mono-num text-[10px] uppercase tracking-[0.16em] text-[#A99A86]">Ethics</span>
                <span className="font-mono-num text-sm text-[#F08E8E]">{ethicsDelta > 0 ? `+${ethicsDelta}` : ethicsDelta}</span>
              </div>
              <div className="mt-1 flex items-baseline justify-between">
                <span className="font-mono-num text-[10px] uppercase tracking-[0.16em] text-[#A99A86]">Tyranny</span>
                <span className="font-mono-num text-sm text-[#D9A4F0]">{tyrannyDelta > 0 ? `+${tyrannyDelta}` : tyrannyDelta}</span>
              </div>
              <div className="mt-2 border-t border-[#2A2420] pt-2 font-mono-num text-[10px] uppercase leading-relaxed tracking-[0.12em] text-[#D8A4A4]">
                A grave deed · {subjectKind === 'heir' ? 'infanticide' : 'eugenics'}
              </div>
            </>
          ) : (
            <div className="mt-2 border-t border-[#2A2420] pt-2 font-mono-num text-[10px] uppercase leading-relaxed tracking-[0.12em] text-[#A99A86]">
              Cross-species chimera · no ethical entry
            </div>
          )}
        </div>

        {/* The fallen: the heart of the sequence. */}
        {mode === 'sentient' && (phase === 'fallen' || phase === 'born') && (
          <div
            data-testid="eugenics-fallen-card"
            className="absolute bottom-24 left-4 w-[255px] rounded-lg border-2 border-[#8C3B3B] bg-[#0D0709]/94 px-5 py-4 shadow-[0_0_45px_rgba(140,59,59,0.35)] sm:left-6"
            style={{ animation: 'eugenicsRise 0.55s ease-out both' }}
          >
            <div data-testid="eugenics-fallen-kicker" className="font-mono-num text-[10px] uppercase tracking-[0.32em] text-[#F08E8E]">
              {phase === 'born' ? 'IN MEMORIAM' : 'THE FALLEN'}
            </div>
            <div data-testid="eugenics-fallen-name" className="mt-1 font-display text-2xl font-bold leading-tight text-[#F5DBA0]">
              {subjectDisplay}
            </div>
            <div className="mt-0.5 font-mono-num text-[10px] uppercase tracking-[0.14em] text-[#C4A6A6]">
              {fallenRole}
            </div>
            <p data-testid="eugenics-fallen-line" className="mt-2 border-t border-[#3A2024] pt-2 text-[12px] leading-relaxed text-[#D3B7B7]">
              Consumed on the slab. The beast&apos;s seed{' '}
              {phase === 'born' ? 'took what remained.' : 'takes what remains.'}
            </p>
          </div>
        )}

        {/* The progeny rises. */}
        {phase === 'born' && (
          <div
            data-testid="eugenics-progeny-card"
            className="absolute bottom-24 right-4 w-[270px] rounded-lg border-2 border-[#D8B06A] bg-[#0C0A08]/94 px-5 py-4 shadow-[0_0_45px_rgba(216,176,106,0.3)] sm:right-6"
            style={{ animation: 'eugenicsRise 0.55s ease-out both' }}
          >
            <div className="font-mono-num text-[10px] uppercase tracking-[0.32em] text-[#F5DBA0]">THE PROGENY</div>
            <div data-testid="eugenics-progeny-name" className="mt-1 font-display text-2xl font-bold leading-tight text-[#FFE7B0]">
              {progenyName}
            </div>
            {progenyStrainName && (
              <div className="mt-0.5 font-mono-num text-[10px] uppercase tracking-[0.14em] text-[#F08E8E]">
                {progenyStrainName} strain
              </div>
            )}
            <p className="mt-2 border-t border-[#3A3020] pt-2 text-[12px] leading-relaxed text-[#D8CBB2]">
              {mode === 'sentient'
                ? 'The fallen is no more. Something new rises from the slab.'
                : 'A chimera rises from the slab. The bloodline is changed.'}
            </p>
          </div>
        )}

        {/* Phase narrative at the bottom of the stage */}
        <div className="pointer-events-none absolute bottom-4 left-1/2 w-[min(620px,92%)] -translate-x-1/2 rounded-lg border border-[#2E2735] bg-[#09080C]/90 px-4 py-3 text-center">
          <div data-testid="eugenics-phase-title" className="font-mono-num text-[10px] uppercase tracking-[0.3em] text-[#C7A6FF]">
            {copy.kicker}
          </div>
          <p data-testid="eugenics-phase-line" className="mt-1 text-[13px] leading-relaxed text-[#E6DED0]">
            {copy.line}
          </p>
        </div>
      </div>

      <footer className="flex flex-col gap-2 border-t border-[#3B322B] px-5 py-3">
        <div className="flex items-center justify-between gap-2 font-mono-num text-[10px] uppercase tracking-[0.16em]">
          {PHASE_ORDER.map((p, i) => (
            <span
              key={p}
              className={
                i === phaseIndex
                  ? 'text-[#F5DBA0]'
                  : i < phaseIndex
                    ? 'text-[#9B7BFF]'
                    : 'text-[#5C5463]'
              }
            >
              {PHASE_STEP[p]} · {PHASE_LABEL[p]}
            </span>
          ))}
        </div>
        <div
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={PHASE_PROGRESS[phase]}
          aria-label="The operation"
          className="h-1 w-full overflow-hidden rounded-full bg-[#1C1822]"
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#6C4B93] via-[#B98CFF] to-[#F5DBA0] transition-all duration-700"
            style={{ width: `${PHASE_PROGRESS[phase]}%` }}
          />
        </div>
      </footer>
    </div>
  );
};
