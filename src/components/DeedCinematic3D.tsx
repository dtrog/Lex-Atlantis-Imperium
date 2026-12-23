import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  addInkOutline,
  addDustMotes,
  buildArticulatedHumanoid,
  configureCinematicRenderer,
  createActorAnimController,
  detectSoftwareWebGL,
  enableFloorShadows,
  enableRigShadows,
  prefersReducedMotion,
  retireLostCinematicRenderer,
  shadowizeLight,
} from './scene3d';
import { CinematicOverlay } from './CinematicOverlay';
import { disposeSceneResources } from './scene3d/disposeSceneResources';
import { audioEngine, type DeedCueBeat } from '../game/audio';
import { musicEngine } from '../game/musicEngine';
import {
  deedCinematicCopy,
  type DeedCinematicScene,
} from '../game/deedCinematic';

type Phase = 'one' | 'two' | 'three';
const PHASE_ORDER: Phase[] = ['one', 'two', 'three'];
const AT: Record<Phase, number> = { one: 0, two: 2.4, three: 4.8 };
const DONE_AT = 6.6;

/**
 * One brand is shown at a time, and Chrome's GPU process dislikes a budget run
 * opening many fresh WebGL contexts back-to-back. Reuse one canvas for every
 * brand, like a single repertory stage; the scene is rebuilt and disposed on
 * each mount.
 */
let sharedRenderer: THREE.WebGLRenderer | null = null;
function getSharedRenderer(): THREE.WebGLRenderer {
  sharedRenderer = retireLostCinematicRenderer(sharedRenderer);
  if (!sharedRenderer) {
    sharedRenderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  }
  return sharedRenderer;
}

export interface DeedCinematic3DProps extends DeedCinematicScene {
  onClose: () => void;
}

/**
 * A short 3D chamber for the Censor's Ledger: when the player earns a deed (or
 * a household status such as "Alcoholic" arrives), the epithet is brandished
 * above a burning sigil. Visual only — the engine already wrote the state.
 */
export const DeedCinematic3D: React.FC<DeedCinematic3DProps> = (props) => {
  const { onClose } = props;
  const copy = deedCinematicCopy(props);
  const accent = copy.virtue ? 0xd7a64c : 0xd04038;
  const bg = copy.virtue ? 0x0a0807 : 0x0a0505;
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [phase, setPhase] = useState<Phase>('one');
  const [done, setDone] = useState(false);
  // W2-PSY-01 — after a one-second beat the brand may be skipped (Escape or
  // the Skip button); the deed is already in the ledger before the stage opens.
  const [skippable, setSkippable] = useState(false);
  const phaseRef = useRef<Phase>('one');
  const cueRef = useRef<DeedCueBeat | null>(null);

  useEffect(() => {
    phaseRef.current = 'one';
    setPhase('one');
    setDone(false);
    setSkippable(false);
    const tSkip = window.setTimeout(() => setSkippable(true), 1000);
    const t1 = window.setTimeout(() => {
      phaseRef.current = 'two';
      setPhase('two');
    }, AT.two * 1000);
    const t2 = window.setTimeout(() => {
      phaseRef.current = 'three';
      setPhase('three');
    }, AT.three * 1000);
    const t3 = window.setTimeout(() => setDone(true), DONE_AT * 1000);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(tSkip);
    };
  }, [props.epithet, props.note]);

  // Wave-21 sound spine: one cue per scheduled beat, then the done resolve.
  // The score is lifted only when the player deliberately closes the Ledger.
  useEffect(() => {
    const beat: DeedCueBeat = done ? 'done' : phase;
    if (cueRef.current === beat) return;
    cueRef.current = beat;
    audioEngine.playDeedCue(copy.virtue, beat);
  }, [phase, done, copy.virtue]);

  const closeLedger = useCallback(() => {
    musicEngine.releaseDuck();
    onClose();
  }, [onClose]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      // Esc skips the rest of the brand once its first beat has played.
      if (event.key === 'Escape' && (done || skippable)) closeLedger();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [done, skippable, closeLedger]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(bg);
    scene.fog = new THREE.Fog(bg, 13, 30);
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    camera.position.set(0, 4.6, 11.8);
    camera.lookAt(0, 1.6, 0.3);

    const renderer = getSharedRenderer();
    configureCinematicRenderer(renderer, { exposure: 1.42 });
    container.appendChild(renderer.domElement);

    const addBox = (
      w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number,
    ) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      scene.add(mesh);
      return mesh;
    };
    const addCyl = (
      rTop: number, rBottom: number, h: number, seg: number, mat: THREE.Material,
      x: number, y: number, z: number,
    ) => {
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBottom, h, seg), mat);
      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      scene.add(mesh);
      return mesh;
    };

    scene.add(new THREE.HemisphereLight(0xd6c8ff, 0x0e0a08, 0.7));
    const key = new THREE.DirectionalLight(0xffe2c0, 1.9);
    key.position.set(4.5, 10, 8);
    shadowizeLight(key, { size: 1024 });
    scene.add(key);
    const rim = new THREE.DirectionalLight(accent, 1.2);
    rim.position.set(-6, 5, -7);
    scene.add(rim);
    const glowLight = new THREE.PointLight(accent, 3.4, 13, 1.9);
    glowLight.position.set(0, 2.9, 1.0);
    scene.add(glowLight);
    const flashLight = new THREE.PointLight(0xffffff, 0, 22, 1.5);
    flashLight.position.set(0, 3.0, 0.7);
    scene.add(flashLight);

    const dust = addDustMotes(scene, { count: 260, color: accent, spread: 26, height: 9, size: 0.042, opacity: 0.38 });

    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x15121a, roughness: 0.93, metalness: 0.05 });
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x2a2532, roughness: 0.72, metalness: 0.22 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xb98a45, roughness: 0.32, metalness: 0.85 });
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x1a1412, roughness: 0.55, metalness: 0.7 });
    const accentMat = new THREE.MeshBasicMaterial({
      color: accent, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    const accentSolidMat = new THREE.MeshStandardMaterial({
      color: accent, emissive: accent, emissiveIntensity: 1.7, roughness: 0.3, metalness: 0.2,
    });

    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(15, 64),
      new THREE.MeshStandardMaterial({ color: 0x0c0a11, roughness: 0.82, metalness: 0.28 }),
    );
    floor.rotation.x = -Math.PI / 2;
    enableFloorShadows(floor);
    scene.add(floor);
    addBox(16, 7.4, 0.4, stoneMat, 0, 3.5, -3.8);
    for (const px of [-6.2, -2.9, 2.9, 6.2]) addCyl(0.32, 0.4, 6.6, 14, pillarMat, px, 3.3, -3.25);
    addBox(13.4, 0.28, 0.55, brassMat, 0, 6.42, -3.2);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.05, 8, 72), accentMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(0, 0.035, 0.6);
    ring.name = 'deed_ring';
    scene.add(ring);
    const ringInner = new THREE.Mesh(new THREE.TorusGeometry(1.95, 0.018, 6, 64), accentMat);
    ringInner.rotation.x = -Math.PI / 2;
    ringInner.position.set(0, 0.04, 0.6);
    scene.add(ringInner);
    const sigil = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.75, 0.08, 64), accentSolidMat);
    sigil.position.set(0, 0.1, 0.6);
    scene.add(sigil);
    const brand = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 2.3, 10), ironMat);
    brand.position.set(0, 1.35, 0.6);
    brand.castShadow = true;
    scene.add(brand);
    const brandHead = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.12), accentSolidMat);
    brandHead.position.set(0, 2.6, 0.6);
    brandHead.castShadow = true;
    scene.add(brandHead);

    const braziers: THREE.PointLight[] = [];
    for (const bx of [-2.9, 2.9]) {
      addCyl(0.05, 0.05, 1.4, 8, ironMat, bx, 0.7, 1.4);
      addCyl(0.24, 0.1, 0.16, 14, brassMat, bx, 1.45, 1.4);
      const flame = addCyl(0.14, 0.26, 0.42, 12, accentSolidMat, bx, 1.75, 1.4);
      flame.name = 'deed_flame';
      const brazierLight = new THREE.PointLight(accent, 1.6, 7, 1.8);
      brazierLight.position.set(bx, 2.05, 1.4);
      scene.add(brazierLight);
      braziers.push(brazierLight);
    }

    // Wave 25 — the ledger is not read in an empty room. The Censor stands at
    // the reading desk with the scroll; the accused waits inside the ring; two
    // hooded witnesses keep the court's silence behind them. The brand stays
    // between the two principals so the old silhouette still reads first.
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x231814, roughness: 0.7, metalness: 0.15 });
    const pageMat = new THREE.MeshStandardMaterial({
      color: 0xd9c49a, roughness: 0.85, metalness: 0.02, emissive: accent, emissiveIntensity: 0.22,
    });
    const castRigs: ReturnType<typeof buildArticulatedHumanoid>[] = [];
    const castControllers: ReturnType<typeof createActorAnimController>[] = [];
    const addCast = (
      archetype: 'councillor' | 'citizen',
      x: number, z: number, yaw: number,
      gender: 'male' | 'female',
      cloakColor: number, armorColor: number, scale: number,
      weaponKind: 'scroll' | 'none',
    ) => {
      const rig = buildArticulatedHumanoid({
        archetype,
        gender,
        cloakColor,
        armorColor,
        weaponKind,
        crestStyle: 'none',
        hasHoloHalo: false,
        visualTheme: 'cyber_cyan',
        scale,
        castShadow: true,
        receiveShadow: true,
      });
      rig.root.position.set(x, 0, z);
      rig.root.rotation.y = yaw;
      scene.add(rig.root);
      enableRigShadows(rig.root);
      castRigs.push(rig);
      castControllers.push(createActorAnimController(rig, { phaseOffset: 0.15 + castControllers.length * 0.32 }));
      return rig;
    };
    const censorRig = addCast('councillor', 2.05, 0.25, -0.44, 'male', 0x211b2c, 0xb08a46, 1.46, 'scroll');
    const accusedRig = addCast(
      'citizen', -2.05, 0.5, 0.34, 'male',
      copy.virtue ? 0x3d2c1f : 0x3d1a22, 0xc9a35a, 1.4, 'none',
    );
    addCast('citizen', -4.15, -1.65, 0.2, 'female', 0x1a1924, 0x7c6b52, 1.26, 'none');
    addCast('citizen', 4.15, -1.65, -0.2, 'male', 0x201b25, 0x7c6b52, 1.26, 'none');

    // The Censor's lectern and open ledger: the book the name is entered into.
    addBox(0.66, 0.72, 0.34, woodMat, 2.05, 0.56, 0.95);
    addBox(0.9, 0.07, 0.46, woodMat, 2.05, 0.95, 0.95);
    addBox(0.64, 0.03, 0.4, brassMat, 2.05, 1.0, 0.95);
    const bookCover = addBox(0.6, 0.035, 0.36, woodMat, 2.05, 1.027, 0.95);
    bookCover.rotation.y = -0.12;
    const openPage = addBox(0.52, 0.018, 0.29, pageMat, 2.05, 1.055, 0.95);
    openPage.rotation.y = -0.12;
    const quill = addCyl(0.012, 0.022, 0.5, 6, pageMat, 2.37, 1.24, 0.9);
    quill.rotation.z = 0.38;
    quill.rotation.x = -0.2;

    const isSoftwareGl = detectSoftwareWebGL();
    container.dataset.inkStageLines = String(addInkOutline(scene, { isSoftwareGl }));

    let disposed = false;
    let raf = 0;
    let flash = 0;
    let last = performance.now();
    let elapsed = 0;
    let seenPhase: Phase | null = null;
    const start = performance.now();
    const reducedMotion = prefersReducedMotion();

    const render = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      elapsed = (now - start) / 1000;
      const stage = phaseRef.current;
      if (stage !== seenPhase) {
        if (stage === 'two') {
          flash = 1;
          // The iron settles: the Censor drives the brand down and the accused takes the blow.
          castControllers[0]?.setState('attack', { variant: 'slam', duration: reducedMotion ? 0.8 : 0.6, forceRestart: true });
          castControllers[1]?.setState('hit', {
            hitColor: accent,
            duration: reducedMotion ? 0.5 : 0.7,
            returnTo: 'idle',
            forceRestart: true,
          });
        }
        seenPhase = stage;
      }
      flash = Math.max(0, flash - dt * 2.3);
      flashLight.intensity = flash * 13;
      renderer.toneMappingExposure = 1.42 + flash * 0.42;
      glowLight.intensity = 2.4 + Math.sin(elapsed * 2.3) * 0.35 + (stage !== 'one' ? 0.9 : 0);
      ring.rotation.z = elapsed * (stage === 'three' ? 0.42 : 0.22);
      ringInner.rotation.z = -elapsed * 0.35;
      sigil.rotation.y = elapsed * 0.3;
      accentMat.opacity = 0.34 + Math.sin(elapsed * 2.8) * 0.1 + (stage !== 'one' ? 0.12 : 0);
      brand.position.y = 1.35 + (stage === 'two' ? 0.18 : 0) + Math.sin(elapsed * 2.1) * 0.03;
      brandHead.rotation.y = elapsed * 0.6;
      brandHead.scale.setScalar(1 + (stage === 'two' ? 0.25 : 0) + Math.sin(elapsed * 4.2) * 0.06);
      for (const [i, brazierLight] of braziers.entries()) {
        brazierLight.intensity = 1.4 + Math.sin(elapsed * 5.2 + i * 2.1) * 0.4 + (stage === 'two' ? 0.6 : 0);
      }
      if (!reducedMotion) {
        // The accused bows under the weight of the name; the Censor leans into the ledger.
        const bow = stage === 'three' ? Math.min(1, Math.max(0, (elapsed - AT.three) / 1.3)) : 0;
        accusedRig.root.rotation.x = (1 - Math.pow(1 - bow, 3)) * 0.22;
        censorRig.root.rotation.z = Math.sin(elapsed * 0.8) * 0.016;
        censorRig.root.position.z = 0.25 + Math.sin(elapsed * 1.7) * 0.012;
      }
      for (const controller of castControllers) controller.update(dt, elapsed, reducedMotion);
      dust.update(dt, elapsed);
      renderer.render(scene, camera);
      raf = requestAnimationFrame(render);
    };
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
      for (const rig of castRigs) rig.dispose();
      disposeSceneResources(scene);
      if (renderer.domElement.parentElement === container) container.removeChild(renderer.domElement);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.epithet, copy.virtue]);

  const phaseIndex = PHASE_ORDER.indexOf(phase);
  const phaseCopy = copy.phases[phaseIndex] ?? copy.phases[0];
  const accentCss = copy.virtue ? '#D7A64C' : '#E05B4E';

  return (
    <div
      data-testid="deed-cinematic"
      data-kind={props.kind}
      data-deed={props.deedKind ?? props.statusId ?? ''}
      data-virtue={copy.virtue}
      data-phase={phase}
      data-deed-skip={skippable ? 'true' : 'false'}
      data-cast="censor,accused,witness-1,witness-2"
      role="dialog"
      aria-modal="true"
      aria-labelledby="deed-cinematic-title"
      className="fixed inset-0 z-[69] flex flex-col bg-[#070609]/96 text-[#EAE1D0]"
    >
      <style>{`
        @keyframes deedRise { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }
      `}</style>
      <header className="flex items-center justify-between gap-3 border-b border-[#3B322B] px-5 py-3">
        <div className="min-w-0">
          <div className="font-mono-num text-[10px] uppercase tracking-[0.34em]" style={{ color: accentCss }}>
            {copy.eyebrow}
          </div>
          <h2 id="deed-cinematic-title" className="font-display text-xl text-[#F5DBA0]">
            {copy.heading}
          </h2>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <span
            data-testid="deed-cinematic-phase-label"
            className="hidden items-center gap-2 rounded border border-[#5A4632] bg-[#16101A] px-3 py-1 font-mono-num text-[11px] tracking-[0.16em] text-[#E6D2B0] sm:flex"
          >
            <span style={{ color: accentCss }}>{done ? 'DONE' : 'IN PROGRESS'}</span>
            <span>{phaseCopy.label.replace(/^[IVX]+ · /, '')}</span>
          </span>
          {skippable && !done && (
            <button
              type="button"
              data-testid="deed-cinematic-skip"
              onClick={closeLedger}
              className="rounded border border-[#5A4632] bg-[#16101A] px-3 py-2 font-display text-[11px] uppercase tracking-[0.16em] text-[#C6BAA6] transition hover:border-[#8C6B3D] hover:text-[#F5DBA0]"
            >
              Skip the brand ›
            </button>
          )}
          <button
            type="button"
            data-testid="deed-cinematic-close"
            onClick={closeLedger}
            disabled={!done}
            className="rounded border border-[#8C6B3D] bg-[#2D2415] px-4 py-2 font-display text-[11px] font-bold uppercase tracking-[0.16em] text-[#F5DBA0] transition hover:bg-[#40311C] disabled:cursor-not-allowed disabled:opacity-45"
          >
            {done ? 'Close the Ledger' : 'The brand is being set…'}
          </button>
        </div>
      </header>

      <div className="relative min-h-0 flex-1">
        <div ref={containerRef} data-testid="deed-cinematic-canvas-wrap" className="absolute inset-0" />
        <CinematicOverlay intensity={0.56} />

        <div className="pointer-events-none absolute left-4 top-4 w-[280px] rounded-lg border border-[#3B322B] bg-[#09080C]/88 px-4 py-3 shadow-xl sm:left-6 sm:top-6">
          <div className="font-mono-num text-[10px] uppercase tracking-[0.28em] text-[#9B8FB0]">{copy.primaryLabel}</div>
          <div className="mt-1 font-display text-2xl leading-tight text-[#F5DBA0]" data-testid="deed-cinematic-primary">
            {copy.primaryValue}
          </div>
          <div className="my-2 h-px bg-[#3B322B]" />
          <div className="font-mono-num text-[10px] uppercase tracking-[0.28em] text-[#9B8FB0]">{copy.secondaryLabel}</div>
          <div className="mt-1 text-sm text-[#E6DED0]" data-testid="deed-cinematic-secondary">
            {copy.secondaryValue}
          </div>
          <div className="mt-3 font-mono-num text-[11px] leading-relaxed text-[#A39887]" data-testid="deed-cinematic-subtitle">
            {copy.subtitle}
          </div>
        </div>

        <div
          data-testid="deed-cinematic-ledger"
          className="pointer-events-none absolute right-4 top-4 w-[230px] rounded-lg border border-[#3B322B] bg-[#09080C]/88 px-4 py-3 shadow-xl sm:right-6 sm:top-6"
        >
          <div className="font-mono-num text-[10px] uppercase tracking-[0.28em] text-[#9B8FB0]">THE CENSOR'S LEDGER</div>
          <div className="mt-2 space-y-1.5">
            {copy.ledger.map((row) => (
              <div key={row.label} className="flex items-baseline justify-between gap-3 font-mono-num text-[11px]">
                <span className="text-[#A39887]">{row.label}</span>
                <span style={{ color: accentCss }} data-testid="deed-ledger-value">{row.value}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="pointer-events-none absolute inset-x-0 bottom-14 px-4 sm:bottom-16">
          <div className="mx-auto max-w-2xl rounded-lg border border-[#3B322B] bg-[#09080C]/92 px-5 py-4 text-center shadow-2xl">
            <div data-testid="deed-phase-label" className="font-mono-num text-[10px] uppercase tracking-[0.3em]" style={{ color: accentCss }}>
              {phaseCopy.label}
            </div>
            <p data-testid="deed-phase-line" className="mt-1 text-[13px] leading-relaxed text-[#E6DED0]">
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
          CYCLE {props.cycle} · {props.note}
        </div>
      </div>
    </div>
  );
};

export default DeedCinematic3D;
