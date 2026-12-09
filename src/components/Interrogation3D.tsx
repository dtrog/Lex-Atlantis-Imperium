import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  ActorAnimController,
  CombatVfxManager,
  addDustMotes,
  buildArticulatedHumanoid,
  configureCinematicRenderer,
  createActorAnimController,
  enableFloorShadows,
  enableRigShadows,
  shadowizeLight,
} from './scene3d';
import { CinematicOverlay } from './CinematicOverlay';
import { disposeSceneResources } from './scene3d/disposeSceneResources';

export interface Interrogation3DProps {
  prisonerName: string;
  techniqueName: string;
  /** 'evil' shows the harsher spectacle; 'good' shows a measured interview. */
  moralPath?: 'good' | 'evil';
  onClose: () => void;
}

/**
 * A 3D dungeon interrogation chamber: a masked examiner paces before a chained
 * prisoner, pressing the technique home with dread and pain pulses. Purely a
 * visualization — the outcome is decided by the deterministic engine.
 */
export const Interrogation3D: React.FC<Interrogation3DProps> = ({
  prisonerName,
  techniqueName,
  moralPath = 'evil',
  onClose,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [phase, setPhase] = useState<'opening' | 'pressing' | 'broken'>('opening');
  const harsh = moralPath !== 'good';

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x07060a);
    scene.fog = new THREE.Fog(0x07060a, 10, 26);

    const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 100);
    camera.position.set(0, 3.4, 8.2);
    camera.lookAt(0, 1.2, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    configureCinematicRenderer(renderer, { exposure: 1.02 });
    container.appendChild(renderer.domElement);

    // Ambient + a cold overhead + warm torch pools.
    scene.add(new THREE.HemisphereLight(0x5a6a80, 0x0a0a10, 0.5));
    const overhead = new THREE.SpotLight(0xdfe8ff, 2.4, 20, Math.PI / 5, 0.5, 1.4);
    overhead.position.set(0, 8, 3);
    overhead.target.position.set(0, 0.8, 0);
    overhead.castShadow = true;
    shadowizeLight(overhead, { size: 1024 });
    scene.add(overhead);
    scene.add(overhead.target);
    const torchA = new THREE.PointLight(0xff7b32, 2.0, 12, 1.8);
    torchA.position.set(-4, 3, 1);
    scene.add(torchA);
    const torchB = new THREE.PointLight(0xff5a2a, 1.6, 12, 1.8);
    torchB.position.set(4, 2.6, 1);
    scene.add(torchB);
    const dust = addDustMotes(scene, { count: 340, color: 0xffc090, spread: 20, height: 6, size: 0.045 });

    // Dungeon stone floor + walls.
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 24),
      new THREE.MeshStandardMaterial({ color: 0x1b1720, roughness: 0.96 })
    );
    floor.rotation.x = -Math.PI / 2;
    enableFloorShadows(floor);
    scene.add(floor);

    const stone = new THREE.MeshStandardMaterial({ color: 0x262129, roughness: 0.95 });
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(16, 7, 0.5), stone);
    backWall.position.set(0, 3.2, -4.2);
    scene.add(backWall);
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.5, 7, 9), stone);
    leftWall.position.set(-7.5, 3.2, -0.5);
    scene.add(leftWall);
    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.5, 7, 9), stone);
    rightWall.position.set(7.5, 3.2, -0.5);
    scene.add(rightWall);

    // Interrogation table + chair.
    const wood = new THREE.MeshStandardMaterial({ color: 0x3a2a1c, roughness: 0.8 });
    const table = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.16, 1.1), wood);
    table.position.set(-2.6, 0.9, 0.4);
    scene.add(table);
    const chairSeat = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.14, 0.9), wood);
    chairSeat.position.set(2.0, 0.55, 0.6);
    scene.add(chairSeat);
    const chairBack = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.0, 0.12), wood);
    chairBack.position.set(2.0, 1.05, 1.0);
    scene.add(chairBack);

    // Chains from the ceiling.
    const chainMat = new THREE.MeshStandardMaterial({ color: 0x55505a, roughness: 0.5, metalness: 0.8 });
    for (const cx of [1.6, 2.4]) {
      const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.0, 8), chainMat);
      chain.position.set(cx, 2.5, 0.85);
      scene.add(chain);
    }

    const vfx = new CombatVfxManager(scene);

    const examiner = buildArticulatedHumanoid({ archetype: 'praetorian', scale: 1.06 });
    examiner.root.position.set(-1.6, 0, 0.6);
    examiner.root.rotation.y = Math.PI / 2;
    scene.add(examiner.root);
    const examinerCtrl: ActorAnimController = createActorAnimController(examiner, { phaseOffset: 0.2 });

    const prisoner = buildArticulatedHumanoid({ archetype: 'barbarian_raider', scale: 0.96 });
    prisoner.root.position.set(2.0, 0, 0.6);
    prisoner.root.rotation.y = -Math.PI / 2;
    scene.add(prisoner.root);
    const prisonerCtrl: ActorAnimController = createActorAnimController(prisoner, { phaseOffset: 0.7 });
    enableRigShadows(examiner.root);
    enableRigShadows(prisoner.root);

    const pulsePos = new THREE.Vector3(2.0, 1.2, 0.9);

    let raf = 0;
    let last = performance.now();
    let elapsed = 0;
    let pressTimer = 0;
    let phaseSet = false;

    const render = (now: number) => {
      raf = requestAnimationFrame(render);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      elapsed += dt;

      if (elapsed > 0.5) {
        examinerCtrl.setState('move');
        prisonerCtrl.setState('idle');
        if (!phaseSet) {
          phaseSet = true;
          setPhase('pressing');
        }
      }

      if (elapsed > 1.6) {
        examiner.root.position.x = THREE.MathUtils.lerp(examiner.root.position.x, 0.2, dt * 2.4);
        pressTimer += dt;
        if (pressTimer > 0.7) {
          pressTimer = 0;
          examinerCtrl.setState('attack');
          prisonerCtrl.setState('hit', { hitColor: harsh ? 0xff2a2a : 0x8a6aff });
          vfx.spawnHitBurst({ position: pulsePos.clone(), color: harsh ? 0xff3a24 : 0x8a6aff });
        }
      }

      if (elapsed > 4.6) {
        prisonerCtrl.setState('defeat');
        prisoner.root.rotation.z = THREE.MathUtils.lerp(prisoner.root.rotation.z, -0.35, dt * 2);
        setPhase((p) => (p === 'broken' ? p : 'broken'));
      }

      examinerCtrl.update(dt, elapsed, false);
      prisonerCtrl.update(dt, elapsed, false);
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
      examiner.dispose();
      prisoner.dispose();
      dust.dispose();
      vfx.dispose();
      disposeSceneResources(scene);
      renderer.dispose();
      if (renderer.domElement.parentElement === container) container.removeChild(renderer.domElement);
    };
  }, [harsh]);

  return (
    <div className="fixed inset-0 z-[70] flex flex-col bg-[#050407]/95">
      <div className="flex items-center justify-between px-5 py-3 border-b border-[#3B322B]">
        <h2 className="font-display text-lg text-[#F5DBA0]">Torture Dungeon — Interrogation</h2>
        <span className="font-mono-num text-xs text-[#F08E8E]">
          {phase === 'broken' ? 'CONFESSION EXTRACTED' : 'IN PRESSING'} · {techniqueName}
        </span>
      </div>
      <div className="relative flex-1 min-h-[340px]">
        <div ref={containerRef} className="absolute inset-0" />
        <CinematicOverlay intensity={0.7} />
        <div className="absolute top-3 left-1/2 -translate-x-1/2 pointer-events-none">
          <div className="bg-[#0B0A0C]/85 border border-[#3B322B] rounded px-3 py-1 font-mono-num text-[11px] text-[#C6BAA6]">
            Examinator-III <span className="text-[#C89B54]">vs</span> {prisonerName}
          </div>
        </div>
        {phase === 'broken' && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="bg-[#0B0A0C]/92 border-2 border-[#8C3B3B] rounded-lg px-8 py-5 text-center shadow-[0_0_60px_rgba(184,50,50,0.4)]">
              <div className="font-mono-num text-[11px] uppercase tracking-[0.3em] text-[#F08E8E]">Confession</div>
              <div className="font-display text-2xl font-bold text-[#F5DBA0] mt-1">{prisonerName}</div>
              <div className="font-mono-num text-sm text-[#7CE0C9] mt-1">broke under {techniqueName}</div>
            </div>
          </div>
        )}
      </div>
      <div className="p-4 flex justify-center border-t border-[#3B322B]">
        <button
          type="button"
          onClick={onClose}
          disabled={phase !== 'broken'}
          className="px-8 py-2.5 rounded bg-[#8C3B3B] hover:bg-[#B83232] text-[#F5DBA0] font-display font-bold text-xs uppercase tracking-[0.2em] disabled:opacity-40"
        >
          {phase === 'broken' ? 'Leave the Dungeon' : 'The interrogation proceeds…'}
        </button>
      </div>
    </div>
  );
};
