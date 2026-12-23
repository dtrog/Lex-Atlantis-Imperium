import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  addDustMotes,
  addInkOutline,
  buildArticulatedHumanoid,
  configureCinematicRenderer,
  createActorAnimController,
  detectSoftwareWebGL,
  enableFloorShadows,
  enableRigShadows,
  retireLostCinematicRenderer,
  shadowizeLight,
} from './scene3d';
import { disposeSceneResources } from './scene3d/disposeSceneResources';
import {
  domusCeremonyCopy,
  type DomusCeremonyKind,
  type DomusCeremonyScene,
} from '../game/domusCeremony';
import { audioEngine, type DomusCueBeat } from '../game/audio';
import { rollToFace } from '../game/diceRoll';
import { LuckDie } from './LuckDie';

type Phase = 'one' | 'two' | 'three';
const PHASE_ORDER: Phase[] = ['one', 'two', 'three'];
const AT: Record<Phase, number> = { one: 0, two: 2.4, three: 4.8 };
const DONE_AT = 6.6;

const ACCENT: Record<DomusCeremonyKind, number> = {
  office: 0xd7a64c,
  dose: 0xa77aff,
  adultery: 0xc9615a,
  discipline: 0xc74b3f,
};

/**
 * One ceremony is shown at a time, and Chrome's GPU process gets unhappy when
 * a budget run opens four fresh WebGL contexts back-to-back. Reuse one canvas
 * for every rite, like a single repertory stage; the scene itself is rebuilt
 * and disposed on each mount.
 */
let sharedRenderer: THREE.WebGLRenderer | null = null;
function getSharedRenderer(): THREE.WebGLRenderer {
  sharedRenderer = retireLostCinematicRenderer(sharedRenderer);
  if (!sharedRenderer) {
    sharedRenderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  }
  return sharedRenderer;
}
const BG: Record<DomusCeremonyKind, number> = {
  office: 0x0a0807,
  dose: 0x08060d,
  adultery: 0x0b0608,
  discipline: 0x0a0606,
};

export interface DomusCeremony3DProps extends DomusCeremonyScene {
  onClose: () => void;
}

/**
 * One reusable 3D chamber for the four domestic rites: an office investiture,
 * a dosed cup, an unlawful bed and a household discipline. Visual only — the
 * engine already wrote the state; App renders this above everything on
 * `announceDomusCeremony`.
 */
export const DomusCeremony3D: React.FC<DomusCeremony3DProps> = (props) => {
  const { kind, actorName, targetName, targetRole, title, subtitle, detail, roll, threshold, outcome, onClose } = props;
  const copy = domusCeremonyCopy(props);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [phase, setPhase] = useState<Phase>('one');
  const [done, setDone] = useState(false);
  // W2-PSY-01 — a repeat offender must not be held for the full 6.6 s. After a
  // one-second beat the rite can be skipped (Escape or the Skip button); the
  // engine result was already committed before the chamber opened.
  const [skippable, setSkippable] = useState(false);
  const phaseRef = useRef<Phase>('one');
  // One cue per beat per mount, even if React replays the mount effect (StrictMode).
  const cueRef = useRef<{ key: string; fired: Set<DomusCueBeat> }>({ key: '', fired: new Set() });

  // Phase clock. The scene reads phaseRef, the overlay reads state. Each beat
  // re-arms the score duck and plays its procedural cue exactly once.
  useEffect(() => {
    const cueKey = [kind, actorName, targetName, title, detail].join('|');
    if (cueRef.current.key !== cueKey) cueRef.current = { key: cueKey, fired: new Set() };
    const fire = (beat: DomusCueBeat) => {
      if (cueRef.current.fired.has(beat)) return;
      cueRef.current.fired.add(beat);
      audioEngine.playDomusCue(kind, beat);
    };
    phaseRef.current = 'one';
    setPhase('one');
    setDone(false);
    setSkippable(false);
    fire('one');
    const tSkip = window.setTimeout(() => setSkippable(true), 1000);
    const t1 = window.setTimeout(() => {
      phaseRef.current = 'two';
      setPhase('two');
      fire('two');
    }, AT.two * 1000);
    const t2 = window.setTimeout(() => {
      phaseRef.current = 'three';
      setPhase('three');
      fire('three');
    }, AT.three * 1000);
    const t3 = window.setTimeout(() => {
      fire('done');
      setDone(true);
    }, DONE_AT * 1000);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(tSkip);
    };
  }, [kind, actorName, targetName, title, detail]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      // Esc skips the remainder of a rite once its first beat has played, and
      // closes it after the last beat — never before the player has seen a beat.
      if (event.key === 'Escape' && (done || skippable)) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [done, skippable, onClose]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const accent = ACCENT[kind];

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(BG[kind]);
    scene.fog = new THREE.Fog(BG[kind], 13, 30);
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    camera.position.set(0, 3.2, 9.5);
    camera.lookAt(0, 1.45, 0.55);

    const renderer = getSharedRenderer();
    configureCinematicRenderer(renderer, { exposure: 1.55 });
    container.appendChild(renderer.domElement);
    const isSoftwareGl = detectSoftwareWebGL();

    const addBox = (
      w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number,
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
      rTop: number, rBottom: number, h: number, seg: number, mat: THREE.Material,
      x: number, y: number, z: number, parent: THREE.Object3D = scene,
    ) => {
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBottom, h, seg), mat);
      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    };

    scene.add(new THREE.HemisphereLight(0xd9c7ff, 0x17100c, 1.15));
    const key = new THREE.DirectionalLight(0xffe2c0, 2.5);
    key.position.set(4.5, 10, 8);
    shadowizeLight(key, { size: 1024 });
    scene.add(key);
    const rim = new THREE.DirectionalLight(accent, 1.45);
    rim.position.set(-6, 5, -7);
    scene.add(rim);
    const glowLight = new THREE.PointLight(accent, 3.2, 13, 1.9);
    glowLight.position.set(0, 3.3, 1.2);
    scene.add(glowLight);
    const flashLight = new THREE.PointLight(0xffffff, 0, 22, 1.5);
    flashLight.position.set(0, 3.2, 0.8);
    scene.add(flashLight);

    const dust = addDustMotes(scene, { count: 280, color: accent, spread: 26, height: 9, size: 0.045, opacity: 0.38 });

    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x9a8c7e, roughness: 0.93, metalness: 0.05 });
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x554c5e, roughness: 0.72, metalness: 0.22 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd0a05a, roughness: 0.32, metalness: 0.85 });
    const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x4a3328, roughness: 0.8, metalness: 0.1 });
    const marbleMat = new THREE.MeshStandardMaterial({ color: 0xe2d8c4, roughness: 0.44, metalness: 0.08 });
    const clothMat = new THREE.MeshStandardMaterial({ color: 0xe8decb, roughness: 0.95 });
    const oxbloodMat = new THREE.MeshStandardMaterial({ color: 0x8a2630, roughness: 0.85 });
    const accentMat = new THREE.MeshBasicMaterial({
      color: accent, transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    const accentSolidMat = new THREE.MeshStandardMaterial({
      color: accent, emissive: accent, emissiveIntensity: 1.6, roughness: 0.3, metalness: 0.2,
    });
    const floorMat = new THREE.MeshStandardMaterial({ color: 0x5a4e44, roughness: 0.82, metalness: 0.18 });

    // Wave 14 — the physical stage: basalt for the wall, marble underfoot and on
    // the dais, oxblood damask for the bed curtains. Textures stream in over the
    // raised flat-colour fallback; a failed load simply leaves the fallback.
    let disposed = false;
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
    loadStageTexture('/textures/basalt_ashlar.jpg', stoneMat, 5, 3, 0xd8cec2);
    loadStageTexture('/textures/marble_opus.jpg', marbleMat, 3, 2, 0xffffff);
    loadStageTexture('/textures/marble_opus.jpg', floorMat, 7, 7, 0x9c8f82);
    loadStageTexture('/textures/oxblood_damask.jpg', oxbloodMat, 2, 1, 0xf2e2da);

    // The chamber: a round stone floor, a back wall and four pillars.
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(15, 64),
      floorMat,
    );
    floor.rotation.x = -Math.PI / 2;
    enableFloorShadows(floor);
    scene.add(floor);
    addBox(16, 7.4, 0.4, stoneMat, 0, 3.5, -3.8);
    for (const px of [-6.2, -2.9, 2.9, 6.2]) addCyl(0.32, 0.4, 6.6, 14, pillarMat, px, 3.3, -3.25);
    addBox(13.4, 0.28, 0.55, brassMat, 0, 6.42, -3.2);

    // The glowing floor ring is the shared heart of every rite.
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.55, 0.045, 8, 72), accentMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(0, 0.035, 0.6);
    ring.name = 'domus_ring';
    scene.add(ring);
    const ringInner = new THREE.Mesh(new THREE.TorusGeometry(1.9, 0.018, 6, 64), accentMat);
    ringInner.rotation.x = -Math.PI / 2;
    ringInner.position.set(0, 0.04, 0.6);
    scene.add(ringInner);

    const controllers: ReturnType<typeof createActorAnimController>[] = [];
    const rigs: ReturnType<typeof buildArticulatedHumanoid>[] = [];
    const CAST_SCALE = { sovereign: 1.48, councillor: 1.42, citizen: 1.4 } as const;
    const daisY = kind === 'office' ? 0.34 : 0;
    const addRig = (
      archetype: 'sovereign' | 'councillor' | 'citizen',
      x: number, z: number, yaw: number,
      gender: 'male' | 'female' = 'male',
      cloakColor = 0x1c1a22,
    ) => {
      const rig = buildArticulatedHumanoid({
        archetype, gender, cloakColor, armorColor: accent, visualTheme: 'cyber_cyan',
        scale: CAST_SCALE[archetype],
        castShadow: true, receiveShadow: true,
      });
      rig.root.position.set(x, daisY, z);
      rig.root.rotation.y = yaw;
      scene.add(rig.root);
      enableRigShadows(rig.root);
      controllers.push(createActorAnimController(rig, { phaseOffset: 0.2 + rigs.length * 0.3 }));
      rigs.push(rig);
      return rig;
    };

    let targetRig: ReturnType<typeof buildArticulatedHumanoid> | null = null;
    let rod: THREE.Mesh | null = null;
    let sealGlow: THREE.Mesh | null = null;
    let laurel: THREE.Mesh | null = null;
    let cupLight: THREE.PointLight | null = null;
    let roseMat: THREE.MeshBasicMaterial | null = null;
    let poisonLight: THREE.PointLight | null = null;
    let witnessFigure: THREE.Group | null = null;

    if (kind === 'office') {
      addBox(4.6, 0.28, 2.6, marbleMat, 0, 0.14, 0.4);
      addBox(5.0, 0.08, 2.9, brassMat, 0, 0.30, 0.4);
      // Lectern and the wax seal.
      addBox(0.9, 1.0, 0.55, darkWoodMat, 1.55, 0.85, 0.75);
      addBox(1.06, 0.08, 0.7, marbleMat, 1.55, 1.39, 0.75);
      const scroll = addBox(0.52, 0.03, 0.34, clothMat, 1.45, 1.46, 0.78);
      scroll.rotation.y = -0.18;
      addCyl(0.07, 0.09, 0.16, 12, brassMat, 1.72, 1.54, 0.72);
      addCyl(0.2, 0.2, 0.045, 20, accentSolidMat, 1.72, 1.47, 0.72);
      sealGlow = new THREE.Mesh(
        new THREE.RingGeometry(0.26, 0.36, 24),
        new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false }),
      );
      sealGlow.rotation.x = -Math.PI / 2;
      sealGlow.position.set(1.72, 1.50, 0.72);
      scene.add(sealGlow);

      addRig('sovereign', 0.1, 0.55, 0.06, 'male', 0x5a1820);
      addRig('councillor', -2.2, -0.35, 0.55, 'male', 0x1e2030);

      laurel = new THREE.Mesh(
        new THREE.TorusGeometry(0.95, 0.05, 8, 48),
        new THREE.MeshStandardMaterial({ color: 0xd7a64c, roughness: 0.3, metalness: 0.85, emissive: 0x6b4710, emissiveIntensity: 0.6 }),
      );
      laurel.position.set(0.1, 2.25, -0.6);
      scene.add(laurel);
    } else if (kind === 'dose') {
      addBox(2.8, 0.1, 1.05, marbleMat, 0.25, 1.1, 1.15);
      for (const [lx, lz] of [[-1.0, 0.8], [1.5, 0.8], [-1.0, 1.5], [1.5, 1.5]] as const) {
        addCyl(0.06, 0.07, 1.05, 10, brassMat, lx, 0.52, lz);
      }
      addBox(1.3, 0.05, 0.7, clothMat, 0.2, 1.165, 1.15);
      const goblet = addCyl(0.15, 0.07, 0.26, 16, brassMat, 0.25, 1.36, 1.15);
      addCyl(0.12, 0.12, 0.06, 16, accentSolidMat, 0.25, 1.51, 1.15);
      goblet.castShadow = true;
      const vial = addCyl(0.06, 0.08, 0.3, 12, accentSolidMat, -0.42, 1.36, 1.06);
      vial.rotation.z = -0.22;
      addCyl(0.2, 0.24, 0.36, 12, darkWoodMat, 0.9, 1.39, 1.05);
      cupLight = new THREE.PointLight(accent, 2.2, 6, 2);
      cupLight.position.set(0.25, 1.9, 1.25);
      scene.add(cupLight);

      addRig('councillor', -2.2, 0.25, Math.PI / 2, 'male', 0x2a2030);
      targetRig = addRig('citizen', 2.0, 0.25, -Math.PI / 2, 'female', 0x5a3030);
    } else if (kind === 'adultery') {
      // The curtained bed: dais, mattress, two pillows, four posts and a canopy.
      addBox(4.8, 0.5, 2.7, darkWoodMat, 0, 0.25, -0.8);
      addBox(4.4, 0.34, 2.3, clothMat, 0, 0.68, -0.8);
      for (const px of [-1.1, 1.0]) addBox(0.8, 0.16, 0.5, clothMat, px, 0.92, -1.45);
      for (const [px, pz] of [[-2.25, -2.05], [2.25, -2.05], [-2.25, 0.45], [2.25, 0.45]] as const) {
        addCyl(0.07, 0.08, 2.9, 10, darkWoodMat, px, 1.9, pz);
        addCyl(0.11, 0.11, 0.08, 10, brassMat, px, 3.38, pz);
      }
      addBox(4.6, 0.12, 0.14, darkWoodMat, 0, 3.35, -2.05);
      addBox(4.6, 0.12, 0.14, darkWoodMat, 0, 3.35, 0.45);
      addBox(0.12, 2.7, 2.6, oxbloodMat, -2.3, 1.95, -0.8);
      addBox(0.12, 2.7, 2.6, oxbloodMat, 2.3, 1.95, -0.8);
      addBox(4.5, 0.16, 1.0, oxbloodMat, 0, 3.05, 0.15);
      // Candles at the bedposts.
      for (const cx of [-2.25, 2.25]) {
        addCyl(0.025, 0.025, 0.28, 8, clothMat, cx, 3.55, 0.45);
        addCyl(0.04, 0.04, 0.06, 10, accentSolidMat, cx, 3.74, 0.45);
      }
      // Rose petals on the floor.
      roseMat = new THREE.MeshBasicMaterial({ color: 0x9b2731, transparent: true, opacity: 0.85, side: THREE.DoubleSide });
      for (let i = 0; i < 22; i++) {
        const petal = new THREE.Mesh(new THREE.CircleGeometry(0.09 + (i % 3) * 0.02, 8), roseMat);
        petal.rotation.x = -Math.PI / 2;
        petal.position.set(Math.sin(i * 2.3) * 2.6, 0.045, 0.7 + Math.abs(Math.cos(i * 1.7)) * 2.4);
        scene.add(petal);
      }
      if (outcome === 'poisoned') {
        // W2-PSY-01 — the fatal branch gets its own prop: a poured goblet by
        // the bed and a sickly green lamp that comes up at the last beat.
        addBox(0.5, 0.55, 0.5, darkWoodMat, 2.05, 0.28, 1.05);
        addCyl(0.14, 0.07, 0.24, 16, brassMat, 2.05, 0.69, 1.05);
        addCyl(
          0.11,
          0.11,
          0.03,
          16,
          new THREE.MeshBasicMaterial({ color: 0x86e09a }),
          2.05,
          0.82,
          1.05,
        );
        if (!isSoftwareGl) {
          poisonLight = new THREE.PointLight(0x7fd18a, 1.8, 6.5, 2);
          poisonLight.position.set(2.05, 1.35, 1.05);
          scene.add(poisonLight);
        }
      }
      addRig('sovereign', -1.35, 1.3, 1.15, 'male', 0x3a1820);
      targetRig = addRig('citizen', 1.35, 1.3, -1.15, 'female', 0x5a2030);
      if (outcome === 'caught') {
        // W2-PSY-14 — a discovered affair has a witness at the door and a cold
        // lamp that comes up at the last beat; an unseen affair keeps the dark.
        // The witness is a cheap hooded silhouette, not a full rig: a fourth
        // articulated cast member wedges the headless GPU chamber (W2-DOMUS-GPU-02).
        witnessFigure = new THREE.Group();
        const witnessMat = new THREE.MeshStandardMaterial({ color: 0x8a8fa0, roughness: 0.9, metalness: 0.05 });
        addCyl(0.16, 0.3, 1.15, 10, witnessMat, 0, 0.58, 0, witnessFigure);
        const witnessHead = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), witnessMat);
        witnessHead.position.set(0, 1.28, 0);
        witnessFigure.add(witnessHead);
        witnessFigure.position.set(2.55, 0, 2.45);
        witnessFigure.rotation.y = -2.2;
        scene.add(witnessFigure);
      }
    } else {
      // Discipline: low stool, a rod and a fasces on the wall.
      for (const sx of [-1.1, 1.3]) {
        for (const sz of [-0.15, 0.75]) addCyl(0.06, 0.07, 0.42, 10, darkWoodMat, sx, 0.21, sz);
      }
      addBox(2.9, 0.12, 1.1, darkWoodMat, 0.1, 0.47, 0.3);
      addBox(2.9, 0.07, 1.1, oxbloodMat, 0.1, 0.545, 0.3);
      for (const fx of [-2.7, 2.7]) {
        const bundle = new THREE.Group();
        for (let i = 0; i < 5; i++) addCyl(0.045, 0.05, 2.2, 8, darkWoodMat, fx, 2.0, -3.55 + (i - 2) * 0.06, bundle);
        addCyl(0.19, 0.19, 0.2, 12, brassMat, fx, 2.45, -3.43, bundle);
        addBox(0.34, 0.72, 0.08, accentSolidMat, fx, 2.35, -3.38, bundle);
        scene.add(bundle);
      }
      addRig('sovereign', -1.5, 0.55, 1.25, 'male', 0x3a1820);
      targetRig = addRig('citizen', 1.15, 0.55, -1.25, 'female', 0x4a2030);
      rod = addCyl(0.035, 0.05, 3.0, 8, darkWoodMat, -0.10, 1.45, 0.82, scene);
      rod.rotation.z = -1.05;
      rod.rotation.x = 0.2;
    }

    // Ink Stage Kit — every stage mesh (props and cast) takes a crisp contour.
    const inkLines = addInkOutline(scene, { isSoftwareGl });
    container.dataset.inkStageLines = String(inkLines);
    // W2-PSY-14 — the stage now diverges by outcome; E2E can read which
    // staging branch was built (witness at the door / upright target / base).
    container.dataset.outcomeStaging = outcome === 'caught' ? 'witness' : outcome === 'backfired' ? 'upright' : 'base';
    container.dataset.witness = witnessFigure ? 'true' : 'false';

    let raf = 0;
    let flash = 0;
    let last = performance.now();
    let seenPhase: Phase | null = null;
    let elapsed = 0;

    const render = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      elapsed = (now - start) / 1000;
      const stage = phaseRef.current;
      if (stage !== seenPhase) {
        if (stage === 'two') flash = 1;
        seenPhase = stage;
      }
      flash = Math.max(0, flash - dt * 2.3);
      flashLight.intensity = flash * 13;
      renderer.toneMappingExposure = 1.55 + flash * 0.42;
      glowLight.intensity = 2.3 + Math.sin(elapsed * 2.3) * 0.35 + (stage !== 'one' ? 0.8 : 0);
      ring.rotation.z = elapsed * (stage === 'three' ? 0.42 : 0.22);
      ringInner.rotation.z = -elapsed * 0.35;
      accentMat.opacity = 0.34 + Math.sin(elapsed * 2.8) * 0.1 + (stage !== 'one' ? 0.12 : 0);
      if (sealGlow) sealGlow.scale.setScalar(0.9 + Math.sin(elapsed * 4.2) * 0.12 + (stage === 'two' ? 0.5 : 0));
      if (laurel) laurel.rotation.z = Math.sin(elapsed * 0.9) * 0.05;
      if (cupLight) cupLight.intensity = 2.0 + Math.sin(elapsed * 5.2) * 0.5 + (stage === 'two' ? 1.2 : 0);
      if (roseMat) roseMat.opacity = 0.7 + Math.sin(elapsed * 1.8) * 0.12;
      if (poisonLight) poisonLight.intensity = 1.5 + Math.sin(elapsed * 3.1) * 0.5 + (stage === 'three' ? 0.9 : 0);
      if (witnessFigure) witnessFigure.rotation.x = stage === 'three' ? 0.08 : 0;

      // Dosing: the cup-bearer tips the vial; the dosed guest sags at the last beat.
      if (kind === 'dose' && targetRig) {
        const k = stage === 'three' ? Math.min(1, Math.max(0, (elapsed - AT.three) / 1.4)) : 0;
        const eased = 1 - Math.pow(1 - k, 3);
        targetRig.root.rotation.x = eased * 0.32;
      }
      if (kind === 'discipline' && targetRig) {
        const k = stage === 'three' ? Math.min(1, Math.max(0, (elapsed - AT.three) / 1.2)) : 0;
        const eased = 1 - Math.pow(1 - k, 3);
        // W2-PSY-14 — a backfired discipline ends with the target standing
        // straighter, not cowed; only a held/struck order bows them.
        const sag = outcome === 'backfired' ? -0.2 : 0.34;
        targetRig.root.rotation.x = eased * sag;
        if (rod) rod.rotation.z = -1.05 + Math.sin(elapsed * 5.5) * (stage === 'two' ? 0.22 : 0.03);
      }
      if (kind === 'adultery' && targetRig) {
        targetRig.root.position.x = 1.35 - Math.sin(elapsed * 0.6) * 0.06;
      }
      if (kind === 'office') {
        glowLight.position.x = Math.sin(elapsed * 0.8) * 0.7;
      }

      for (const controller of controllers) controller.update(dt, elapsed, false);
      dust.update(dt, elapsed);
      renderer.render(scene, camera);
      raf = requestAnimationFrame(render);
    };
    const start = performance.now();
    raf = requestAnimationFrame(render);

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
      for (const rig of rigs) rig.dispose();
      for (const texture of stageTextures) texture.dispose();
      disposeSceneResources(scene);
      // Keep the shared renderer alive for the next ceremony; only the scene
      // and its geometries/materials/rigs are torn down above.
      if (renderer.domElement.parentElement === container) container.removeChild(renderer.domElement);
    };
    // The room is rebuilt only for a different rite; copy is handled by React.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind]);

  const hasLuckRoll = typeof roll === 'number' && Number.isFinite(roll);
  const luckFace = hasLuckRoll ? rollToFace(roll as number, 100) : null;
  const luckThresholdPct = typeof threshold === 'number' && Number.isFinite(threshold) ? Math.round(threshold * 100) : undefined;
  const luckThresholdLabel =
    luckThresholdPct === undefined
      ? undefined
      : `${luckThresholdPct} ${outcome === 'caught' || outcome === 'hidden' ? 'to catch' : 'to backfire'}`;
  const luckOutcomeLabel = outcome === 'hidden' ? 'unseen' : outcome;

  const phaseIndex = PHASE_ORDER.indexOf(phase);
  const phaseCopy = copy.phases[phaseIndex] ?? copy.phases[0];
  const accentCss = { office: '#D7A64C', dose: '#B695FF', adultery: '#D98A84', discipline: '#E08074' }[kind];

  return (
    <div
      data-testid="domus-cinematic"
      data-kind={kind}
      data-phase={phase}
      data-domus-skip={skippable ? 'true' : 'false'}
      role="dialog"
      aria-modal="true"
      aria-labelledby="domus-cinematic-title"
      className="fixed inset-0 z-[70] flex flex-col bg-[#070609]/96 text-[#EAE1D0]"
    >
      <style>{`
        @keyframes domusRise { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }
      `}</style>
      <header className="flex items-center justify-between gap-3 border-b border-[#3B322B] px-5 py-3">
        <div className="min-w-0">
          <div className="font-mono-num text-[10px] uppercase tracking-[0.34em]" style={{ color: accentCss }}>
            {copy.eyebrow}
          </div>
          <h2 id="domus-cinematic-title" className="font-display text-xl text-[#F5DBA0]">
            {copy.heading}
          </h2>
          {/* The authored title ("A Secret Affair", "The Poisoned Bed", "The Blow Is
              Struck") is the chamber's honest one-line verdict — show it. */}
          <div data-testid="domus-ceremony-title" className="mt-0.5 font-display text-sm text-[#D9C7A0]">
            {copy.title}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <span
            data-testid="domus-ceremony-phase-label"
            className="hidden items-center gap-2 rounded border border-[#5A4632] bg-[#16101A] px-3 py-1 font-mono-num text-[11px] tracking-[0.16em] text-[#E6D2B0] sm:flex"
          >
            <span style={{ color: accentCss }}>{done ? 'DONE' : 'IN PROGRESS'}</span>
            <span>{phaseCopy.label.replace(/^[IVX]+ · /, '')}</span>
          </span>
          {skippable && !done && (
            <button
              type="button"
              data-testid="domus-ceremony-skip"
              onClick={onClose}
              className="rounded border border-[#5A4632] bg-[#16101A] px-3 py-2 font-display text-[11px] uppercase tracking-[0.16em] text-[#C6BAA6] transition hover:border-[#8C6B3D] hover:text-[#F5DBA0]"
            >
              Skip the rite ›
            </button>
          )}
          <button
            type="button"
            data-testid="domus-ceremony-close"
            onClick={onClose}
            disabled={!done}
            className="rounded border border-[#8C6B3D] bg-[#2D2415] px-4 py-2 font-display text-[11px] font-bold uppercase tracking-[0.16em] text-[#F5DBA0] transition hover:bg-[#40311C] disabled:cursor-not-allowed disabled:opacity-45"
          >
            {done ? 'Close the Chamber' : 'The rite is in progress…'}
          </button>
        </div>
      </header>

      <div className="relative min-h-0 flex-1">
        <div ref={containerRef} data-testid="domus-ceremony-canvas-wrap" className="absolute inset-0" />

        <div className="pointer-events-none absolute left-4 top-4 w-[260px] rounded-lg border border-[#3B322B] bg-[#09080C]/88 px-4 py-3 shadow-xl sm:left-6 sm:top-6">
          <div className="font-mono-num text-[10px] uppercase tracking-[0.28em] text-[#9B8FB0]">{copy.primaryLabel}</div>
          <div className="mt-1 font-display text-xl leading-tight text-[#F5DBA0]" data-testid="domus-ceremony-primary">
            {copy.primaryValue}
          </div>
          <div className="my-2 h-px bg-[#3B322B]" />
          <div className="font-mono-num text-[10px] uppercase tracking-[0.28em] text-[#9B8FB0]">{copy.secondaryLabel}</div>
          <div className="mt-1 text-sm text-[#E6DED0]" data-testid="domus-ceremony-secondary">
            {copy.secondaryValue}
          </div>
          <div className="mt-3 font-mono-num text-[11px] leading-relaxed text-[#A39887]" data-testid="domus-ceremony-subtitle">
            {copy.subtitle}
          </div>
        </div>

        <div
          data-testid="domus-ceremony-ledger"
          className="pointer-events-none absolute right-4 top-4 w-[264px] rounded-lg border border-[#3B322B] bg-[#09080C]/88 px-4 py-3 shadow-xl sm:right-6 sm:top-6"
        >
          <div className="font-mono-num text-[10px] uppercase tracking-[0.28em] text-[#9B8FB0]">THE HOUSEHOLD LEDGER</div>
          {hasLuckRoll && luckFace !== null && (
            <div className="mt-2 rounded-md border border-[#6B4E27] bg-[#121019] p-2.5 shadow-[inset_0_0_22px_rgba(224,176,78,0.06)]">
              <LuckDie
                face={luckFace}
                sides={100}
                thresholdPct={luckThresholdPct}
                thresholdLabel={luckThresholdLabel}
                outcomeLabel={luckOutcomeLabel}
                rollKey={`${kind}-${actorName}-${roll}`}
                testId="domus-luck-dice"
              />
            </div>
          )}
          <div className="mt-2 space-y-1.5">
            {copy.ledger.map((row) => (
              <div key={row.label} className="flex items-baseline justify-between gap-3 font-mono-num text-[11px]">
                <span className="shrink-0 whitespace-nowrap text-[#A39887]" data-testid="domus-ledger-label">{row.label}</span>
                <span className="text-right" style={{ color: accentCss }} data-testid="domus-ledger-value">{row.value}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="pointer-events-none absolute inset-x-0 bottom-14 px-4 sm:bottom-16">
          <div className="mx-auto max-w-2xl rounded-lg border border-[#3B322B] bg-[#09080C]/92 px-5 py-4 text-center shadow-2xl">
            <div data-testid="domus-phase-label" className="font-mono-num text-[10px] uppercase tracking-[0.3em]" style={{ color: accentCss }}>
              {phaseCopy.label}
            </div>
            <p data-testid="domus-phase-line" className="mt-1 text-[13px] leading-relaxed text-[#E6DED0]">
              {phaseCopy.line}
            </p>
            <div className="mt-3 flex items-center justify-center gap-2">
              {copy.phases.map((p, i) => (
                <span
                  key={p.label}
                  className="h-1 w-12 rounded"
                  style={{ background: i <= phaseIndex ? accentCss : '#3B322B', opacity: i === phaseIndex ? 1 : 0.65 }}
                />
              ))}
            </div>
          </div>
        </div>

        <div
          className="pointer-events-none absolute bottom-4 left-4 font-mono-num text-[10px] uppercase tracking-[0.28em] text-[#7E7262] sm:left-6"
          aria-hidden="true"
        >
          {actorName} · DOMUS CORVUS
        </div>
      </div>
    </div>
  );
};

export default DomusCeremony3D;
