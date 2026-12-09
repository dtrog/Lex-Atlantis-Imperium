import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  ActorAnimController,
  CombatVfxManager,
  addDustMotes,
  buildArticulatedBeast,
  configureCinematicRenderer,
  createActorAnimController,
  enableFloorShadows,
  enableRigShadows,
  shadowizeLight,
} from './scene3d';
import { CinematicOverlay } from './CinematicOverlay';
import { disposeSceneResources } from './scene3d/disposeSceneResources';

export interface BeastColors {
  furColor: number;
  bardingColor: number;
  eyeColor: number;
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

    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(11, 56),
      new THREE.MeshStandardMaterial({ color: 0x121019, roughness: 0.9 })
    );
    floor.rotation.x = -Math.PI / 2;
    enableFloorShadows(floor);
    scene.add(floor);

    // Aether vats (glowing cylinders) around the pen.
    const vatMat = new THREE.MeshStandardMaterial({
      color: mode === 'crossbreed' ? 0x7a2ea0 : 0x1f6f66,
      emissive: mode === 'crossbreed' ? 0x9a3ad0 : 0x2fa89a,
      emissiveIntensity: 0.9,
      transparent: true,
      opacity: 0.5,
      roughness: 0.2,
    });
    for (const [vx, vz] of [[-6, -2], [6, -2], [-5, 3], [5, 3]] as const) {
      const vat = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.8, 2.2, 16), vatMat);
      vat.position.set(vx, 1.1, vz);
      scene.add(vat);
    }

    const vfx = new CombatVfxManager(scene);

    const rigA = buildArticulatedBeast({ furColor: parentAColors.furColor, bardingColor: parentAColors.bardingColor, eyeColor: parentAColors.eyeColor });
    rigA.root.position.set(-3.4, 0, 0.4);
    rigA.root.rotation.y = Math.PI / 2.4;
    scene.add(rigA.root);
    const ctrlA: ActorAnimController = createActorAnimController(rigA, { phaseOffset: 0.1 });

    const rigB = buildArticulatedBeast({ furColor: parentBColors.furColor, bardingColor: parentBColors.bardingColor, eyeColor: parentBColors.eyeColor });
    rigB.root.position.set(3.4, 0, 0.4);
    rigB.root.rotation.y = -Math.PI / 2.4;
    scene.add(rigB.root);
    const ctrlB: ActorAnimController = createActorAnimController(rigB, { phaseOffset: 0.55 });

    const rigProgeny = buildArticulatedBeast({
      furColor: progenyColors.furColor,
      bardingColor: progenyColors.bardingColor,
      eyeColor: progenyColors.eyeColor,
      scale: 0.7,
    });
    rigProgeny.root.position.set(0, 0, 0.4);
    rigProgeny.root.scale.setScalar(0.001);
    scene.add(rigProgeny.root);
    const ctrlProgeny: ActorAnimController = createActorAnimController(rigProgeny, { phaseOffset: 0.3 });
    enableRigShadows(rigA.root);
    enableRigShadows(rigB.root);
    enableRigShadows(rigProgeny.root);

    let raf = 0;
    let last = performance.now();
    let elapsed = 0;
    let bloomTimer = 0;
    let born = false;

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
        bloomTimer += dt;
        if (bloomTimer > 0.5) {
          bloomTimer = 0;
          const mid = new THREE.Vector3(0, 1.1, 0);
          vfx.spawnShockwaveRing({ position: mid.clone(), color: mode === 'crossbreed' ? 0xb44bff : 0x3ee8d2, maxRadius: 4 });
          vfx.spawnHitBurst({ position: mid.clone(), color: mode === 'crossbreed' ? 0xd06cff : 0x7cffe3 });
        }
      }

      if (elapsed > 3.8) {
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
      dust.dispose();
      vfx.dispose();
      disposeSceneResources(scene);
      renderer.dispose();
      if (renderer.domElement.parentElement === container) container.removeChild(renderer.domElement);
    };
  }, [mode, parentAColors, parentBColors, progenyColors]);

  return (
    <div className="fixed inset-0 z-[70] flex flex-col bg-[#050407]/95">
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
