import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  ActorAnimController,
  CombatVfxManager,
  addDustMotes,
  buildArticulatedBeast,
  buildArticulatedHumanoid,
  configureCinematicRenderer,
  createActorAnimController,
  enableFloorShadows,
  enableRigShadows,
  prefersReducedMotion,
  shadowizeLight,
} from './scene3d';
import { CinematicOverlay } from './CinematicOverlay';
import { disposeSceneResources } from './scene3d/disposeSceneResources';

export interface BeastColors {
  furColor: number;
  bardingColor: number;
  eyeColor: number;
  scale?: number;
  hasMane?: boolean;
  hasHorns?: boolean;
  emissiveColor?: number;
  emissiveIntensity?: number;
  strainId?: string;
  strainName?: string;
  hornCount?: number;
  extraEyes?: number;
  spikes?: boolean;
  tusks?: boolean;
  bonePlates?: boolean;
  mandibles?: boolean;
  asymmetry?: number;
  hornColor?: number;
  maneColor?: number;
}

export interface BeastBreeding3DProps {
  parentAName: string;
  parentAColors: BeastColors;
  parentBName: string;
  parentBColors: BeastColors;
  progenyName: string;
  progenyColors: BeastColors;
  mode: 'breed' | 'crossbreed';
  onClose: () => void;
}

/**
 * A 3D beast laboratory breeding view: two parents circle and mingle, a genetic
 * bloom erupts, and the new progeny rises out of the aether vats. Visualization
 * only — the offspring's stats are decided by the deterministic engine.
 */
export const BeastBreeding3D: React.FC<BeastBreeding3DProps> = ({
  parentAName,
  parentAColors,
  parentBName,
  parentBColors,
  progenyName,
  progenyColors,
  mode,
  onClose,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [phase, setPhase] = useState<'opening' | 'mingling' | 'born'>('opening');

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x06070a);
    scene.fog = new THREE.Fog(0x06070a, 12, 30);

    const camera = new THREE.PerspectiveCamera(46, 1, 0.1, 100);
    camera.position.set(0, 6, 12);
    camera.lookAt(0, 1.2, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    configureCinematicRenderer(renderer, { exposure: 1.14 });
    container.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0x9fd0ff, 0x120c18, 0.7));
    const key = new THREE.DirectionalLight(0xdff0ff, 1.8);
    key.position.set(5, 12, 6);
    shadowizeLight(key, { size: 2048 });
    scene.add(key);
    const dust = addDustMotes(scene, { count: 340, color: 0xc8ffe8, spread: 26, height: 8, size: 0.05 });
    const labGlow = new THREE.PointLight(mode === 'crossbreed' ? 0xb44bff : 0x3ee8d2, 2.2, 18, 1.6);
    labGlow.position.set(0, 2.4, 0);
    scene.add(labGlow);
    // Wave 43 — rim light and a pulsing summoning sigil give the vats depth.
    const labRim = new THREE.DirectionalLight(mode === 'crossbreed' ? 0xff6bd6 : 0x7cffe3, 1.35);
    labRim.position.set(-7, 5, -8);
    scene.add(labRim);

    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(11, 56),
      new THREE.MeshStandardMaterial({ color: 0x121019, roughness: 0.9 })
    );
    floor.rotation.x = -Math.PI / 2;
    enableFloorShadows(floor);
    scene.add(floor);

    const sigilColor = mode === 'crossbreed' ? 0xb44bff : 0x3ee8d2;
    const sigilMat = new THREE.MeshStandardMaterial({
      color: sigilColor,
      emissive: sigilColor,
      emissiveIntensity: 1.4,
      transparent: true,
      opacity: 0.55,
      roughness: 0.3,
    });
    const sigil = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.07, 8, 48), sigilMat);
    sigil.name = 'lab_summoning_sigil';
    sigil.rotation.x = -Math.PI / 2;
    sigil.position.set(0, 0.04, 0.4);
    scene.add(sigil);
    const sigilInner = new THREE.Mesh(new THREE.RingGeometry(1.2, 1.32, 36), sigilMat);
    sigilInner.name = 'lab_summoning_sigil_inner';
    sigilInner.rotation.x = -Math.PI / 2;
    sigilInner.position.set(0, 0.05, 0.4);
    scene.add(sigilInner);

    // Aether vats (glowing cylinders) around the pen.
    const vatColor = mode === 'crossbreed' ? 0x7a2ea0 : 0x1f6f66;
    const vatEmissive = mode === 'crossbreed' ? 0x9a3ad0 : 0x2fa89a;
    const vatMat = new THREE.MeshStandardMaterial({
      color: vatColor,
      emissive: vatEmissive,
      emissiveIntensity: 0.9,
      transparent: true,
      opacity: 0.5,
      roughness: 0.2,
    });
    const vatCoreMat = new THREE.MeshBasicMaterial({
      color: vatEmissive,
      transparent: true,
      opacity: 0.75,
    });
    const vatRingMat = new THREE.MeshStandardMaterial({
      color: 0x2a2434,
      emissive: vatEmissive,
      emissiveIntensity: 0.8,
      metalness: 0.7,
      roughness: 0.35,
    });
    for (const [vx, vz] of [[-6, -2], [6, -2], [-5, 3], [5, 3]] as const) {
      const vat = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.8, 2.2, 16), vatMat);
      vat.position.set(vx, 1.1, vz);
      scene.add(vat);
      const core = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 1.5, 10), vatCoreMat);
      core.name = 'lab_vat_core';
      core.position.set(vx, 1.15, vz);
      scene.add(core);
      const cap = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.08, 8, 20), vatRingMat);
      cap.name = 'lab_vat_ring';
      cap.rotation.x = -Math.PI / 2;
      cap.position.set(vx, 2.2, vz);
      scene.add(cap);
      const base = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.09, 8, 20), vatRingMat);
      base.rotation.x = -Math.PI / 2;
      base.position.set(vx, 0.08, vz);
      scene.add(base);
    }

    const vfx = new CombatVfxManager(scene);

    const rigA = buildArticulatedBeast({ ...parentAColors, scale: 1.0 });
    rigA.root.position.set(-3.4, 0, 0.4);
    rigA.root.rotation.y = Math.PI / 2.4;
    scene.add(rigA.root);
    const ctrlA: ActorAnimController = createActorAnimController(rigA, { phaseOffset: 0.1 });

    const rigB = buildArticulatedBeast({ ...parentBColors, scale: 1.0 });
    rigB.root.position.set(3.4, 0, 0.4);
    rigB.root.rotation.y = -Math.PI / 2.4;
    scene.add(rigB.root);
    const ctrlB: ActorAnimController = createActorAnimController(rigB, { phaseOffset: 0.55 });

    const rigProgeny = buildArticulatedBeast({
      ...progenyColors,
      scale: 0.7,
    });
    rigProgeny.root.position.set(0, 0, 0.4);
    rigProgeny.root.scale.setScalar(0.001);
    scene.add(rigProgeny.root);
    const ctrlProgeny: ActorAnimController = createActorAnimController(rigProgeny, { phaseOffset: 0.3 });
    enableRigShadows(rigA.root);
    enableRigShadows(rigB.root);
    enableRigShadows(rigProgeny.root);

    // Wave 25 — the laboratory is never watched by nobody. The Magister stands
    // at the observation desk with the ledger; the assistant attends the vats
    // on the other side. They flinch at the bloom and raise the scroll at birth.
    const castWood = new THREE.MeshStandardMaterial({ color: 0x2b1e16, roughness: 0.72, metalness: 0.18 });
    const castPaper = new THREE.MeshStandardMaterial({
      color: 0xcbbd9a, roughness: 0.8, emissive: sigilColor, emissiveIntensity: 0.18,
    });
    const magister = buildArticulatedHumanoid({
      archetype: 'councillor',
      gender: 'male',
      cloakColor: 0x241a33,
      armorColor: 0xd4a44a,
      weaponKind: 'scroll',
      crestStyle: 'none',
      hasHoloHalo: false,
      visualTheme: 'cyber_cyan',
      scale: 1.34,
      castShadow: true,
      receiveShadow: true,
    });
    magister.root.position.set(-3.7, 0, -1.9);
    magister.root.rotation.y = 0.36;
    scene.add(magister.root);
    enableRigShadows(magister.root);
    const magisterCtrl = createActorAnimController(magister, { phaseOffset: 0.3 });

    const assistant = buildArticulatedHumanoid({
      archetype: 'citizen',
      gender: 'female',
      cloakColor: 0x1c3037,
      armorColor: 0x9fb4c4,
      weaponKind: 'scroll',
      crestStyle: 'none',
      hasHoloHalo: false,
      visualTheme: 'cyber_cyan',
      scale: 1.28,
      castShadow: true,
      receiveShadow: true,
    });
    assistant.root.position.set(3.7, 0, -1.9);
    assistant.root.rotation.y = -0.36;
    scene.add(assistant.root);
    enableRigShadows(assistant.root);
    const assistantCtrl = createActorAnimController(assistant, { phaseOffset: 0.7 });

    const observationDesk = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.85, 0.42), castWood);
    observationDesk.position.set(-3.7, 0.43, -1.15);
    observationDesk.castShadow = true;
    observationDesk.receiveShadow = true;
    scene.add(observationDesk);
    const observationTop = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.07, 0.55), castWood);
    observationTop.position.set(-3.7, 0.89, -1.15);
    observationTop.castShadow = true;
    observationTop.receiveShadow = true;
    scene.add(observationTop);
    const observationBook = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.045, 0.32), castPaper);
    observationBook.position.set(-3.7, 0.95, -1.15);
    observationBook.rotation.y = 0.16;
    observationBook.castShadow = true;
    scene.add(observationBook);

    let raf = 0;
    let last = performance.now();
    let elapsed = 0;
    let bloomTimer = 0;
    let born = false;
    let sawBloom = false;
    let sawBirth = false;
    const reducedMotion = prefersReducedMotion();

    const render = (now: number) => {
      raf = requestAnimationFrame(render);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      elapsed += dt;

      if (elapsed > 0.4) {
        ctrlA.setState('move');
        ctrlB.setState('move');
        rigA.root.position.x = THREE.MathUtils.lerp(rigA.root.position.x, -1.4, dt * 2.2);
        rigB.root.position.x = THREE.MathUtils.lerp(rigB.root.position.x, 1.4, dt * 2.2);
        if (!born) setPhase((p) => (p === 'opening' ? 'mingling' : p));
      }

      if (elapsed > 2.4) {
        if (!sawBloom) {
          sawBloom = true;
          // The bloom catches the assistant; the Magister calls the result.
          assistantCtrl.setState('hit', { hitColor: sigilColor, duration: reducedMotion ? 0.45 : 0.55, returnTo: 'idle' });
          magisterCtrl.setState('attack', { variant: 'cast', duration: reducedMotion ? 0.8 : 0.8 });
        }
        bloomTimer += dt;
        if (bloomTimer > 0.5) {
          bloomTimer = 0;
          const mid = new THREE.Vector3(0, 1.1, 0);
          vfx.spawnShockwaveRing({ position: mid.clone(), color: mode === 'crossbreed' ? 0xb44bff : 0x3ee8d2, maxRadius: 4 });
          vfx.spawnHitBurst({ position: mid.clone(), color: mode === 'crossbreed' ? 0xd06cff : 0x7cffe3 });
        }
      }

      if (elapsed > 3.8) {
        if (!sawBirth) {
          sawBirth = true;
          magisterCtrl.setState('attack', { variant: 'cast', duration: 0.9, forceRestart: true });
        }
        const k = THREE.MathUtils.lerp(rigProgeny.root.scale.x, 1, dt * 2.5);
        rigProgeny.root.scale.setScalar(k);
        rigProgeny.root.position.y = THREE.MathUtils.lerp(rigProgeny.root.position.y, 0, dt * 2);
        ctrlProgeny.setState('attack');
        if (!born && k > 0.6) {
          born = true;
          setPhase('born');
        }
      }

      ctrlA.update(dt, elapsed, false);
      ctrlB.update(dt, elapsed, false);
      ctrlProgeny.update(dt, elapsed, false);
      if (!reducedMotion) {
        magister.root.rotation.y = 0.36 + Math.sin(elapsed * 0.65) * 0.035;
        assistant.root.rotation.y = -0.36 + Math.sin(elapsed * 0.8 + 1.2) * 0.035;
        magister.root.position.y = Math.sin(elapsed * 0.9) * 0.006;
        assistant.root.position.y = Math.sin(elapsed * 0.9 + 0.8) * 0.006;
      }
      magisterCtrl.update(dt, elapsed, reducedMotion);
      assistantCtrl.update(dt, elapsed, reducedMotion);
      // Wave 43 — living lab pulse: vats breathe and the sigil turns.
      vatMat.emissiveIntensity = 0.8 + Math.sin(elapsed * 2.4) * 0.25;
      labGlow.intensity = 2.0 + Math.sin(elapsed * 3.1) * 0.45;
      sigil.rotation.z = elapsed * 0.45;
      sigilInner.rotation.z = -elapsed * 0.7;
      sigilMat.emissiveIntensity = 1.2 + Math.sin(elapsed * 4) * 0.4;
      dust.update(dt, elapsed);
      vfx.update(dt, false);
      renderer.render(scene, camera);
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
    const firstResize = requestAnimationFrame(resize);
    const observer = new ResizeObserver(resize);
    observer.observe(container);

    return () => {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(firstResize);
      observer.disconnect();
      rigA.dispose();
      rigB.dispose();
      rigProgeny.dispose();
      magister.dispose();
      assistant.dispose();
      dust.dispose();
      vfx.dispose();
      disposeSceneResources(scene);
      renderer.dispose();
      renderer.forceContextLoss();
      if (renderer.domElement.parentElement === container) container.removeChild(renderer.domElement);
    };
  }, [mode, parentAColors, parentBColors, progenyColors]);

  return (
    <div
      data-testid="beast-breeding"
      data-cast="magister,assistant"
      className="fixed inset-0 z-[70] flex flex-col bg-[#050407]/95"
    >
      <div className="flex items-center justify-between px-5 py-3 border-b border-[#3B322B]">
        <h2 className="font-display text-lg text-[#F5DBA0]">
          Beast Laboratory — {mode === 'crossbreed' ? 'Cross-Species Breeding' : 'Breeding'}
        </h2>
        <span className="font-mono-num text-xs text-[#E6C7F5]">{phase === 'born' ? 'PROGENY BORN' : 'GENETIC BLOOM'}</span>
      </div>
      <div className="relative flex-1 min-h-[340px]">
        <div ref={containerRef} className="absolute inset-0" />
        <CinematicOverlay intensity={0.6} />
        <div className="absolute top-3 left-1/2 -translate-x-1/2 pointer-events-none">
          <div className="bg-[#0B0A0C]/85 border border-[#3B322B] rounded px-3 py-1 font-mono-num text-[11px] text-[#C6BAA6]">
            {parentAName} <span className="text-[#B778D6]">×</span> {parentBName}
          </div>
        </div>
        {phase === 'born' && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="bg-[#0B0A0C]/92 border-2 border-[#B778D6] rounded-lg px-8 py-5 text-center shadow-[0_0_60px_rgba(183,120,214,0.45)]">
              <div className="font-mono-num text-[11px] uppercase tracking-[0.3em] text-[#E6C7F5]">Progeny</div>
              <div className="font-display text-2xl font-bold text-[#F5DBA0] mt-1">{progenyName}</div>
              {progenyColors.strainName && (
                <div className="font-mono-num text-[11px] uppercase tracking-[0.2em] text-[#F08E8E] mt-1">
                  {progenyColors.strainName} strain
                </div>
              )}
              <div className="font-mono-num text-sm text-[#7CE0C9] mt-1">a new bloodline for the Imperium</div>
            </div>
          </div>
        )}
      </div>
      <div className="p-4 flex justify-center border-t border-[#3B322B]">
        <button
          type="button"
          onClick={onClose}
          disabled={phase !== 'born'}
          className="px-8 py-2.5 rounded bg-[#6E487D] hover:bg-[#8a5a9e] text-[#F5DBA0] font-display font-bold text-xs uppercase tracking-[0.2em] disabled:opacity-40"
        >
          {phase === 'born' ? 'Leave the Laboratory' : 'The lines are mingling…'}
        </button>
      </div>
    </div>
  );
};
