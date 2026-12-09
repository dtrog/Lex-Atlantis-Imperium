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

export interface TortureDungeon3DProps {
  prisonerNames: string[];
  onClose: () => void;
}

/**
 * A 3D walkthrough of the Torture Dungeon: a torch-lit stone corridor lined with
 * barred cells, slumped prisoners, the Iron Chair, the Wheel and the rack, and
 * an executioner pacing the length of the hall.
 */
export const TortureDungeon3D: React.FC<TortureDungeon3DProps> = ({ prisonerNames, onClose }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [phase, setPhase] = useState<'walking' | 'ready'>('walking');

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x060508);
    scene.fog = new THREE.Fog(0x060508, 10, 30);

    const camera = new THREE.PerspectiveCamera(52, 1, 0.1, 100);
    camera.position.set(0, 4.6, 13);
    camera.lookAt(0, 1.1, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    configureCinematicRenderer(renderer, { exposure: 1.02 });
    container.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0x4a3a30, 0x080608, 0.4));
    const torches: THREE.PointLight[] = [];
    for (const tx of [-7, -2.3, 2.3, 7]) {
      const t = new THREE.PointLight(0xff6a2a, 1.6, 9, 1.8);
      t.position.set(tx, 3.4, -1.5);
      scene.add(t);
      torches.push(t);
    }
    const keyLight = new THREE.DirectionalLight(0xffd8b0, 1.0);
    keyLight.position.set(3, 10, 6);
    shadowizeLight(keyLight, { size: 1024 });
    scene.add(keyLight);

    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x241f27, roughness: 0.96 });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(26, 16), new THREE.MeshStandardMaterial({ color: 0x18141c, roughness: 0.98 }));
    floor.rotation.x = -Math.PI / 2;
    enableFloorShadows(floor);
    scene.add(floor);
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(18, 8, 0.5), stoneMat);
    backWall.position.set(0, 3.6, -5);
    scene.add(backWall);
    for (const wx of [-9, 9]) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(0.5, 8, 11), stoneMat);
      wall.position.set(wx, 3.6, 0);
      scene.add(wall);
    }

    // Cell partitions with barred openings.
    const barMat = new THREE.MeshStandardMaterial({ color: 0x55505a, metalness: 0.7, roughness: 0.45 });
    const cellXs = [-4.2, 0, 4.2];
    for (const cx of cellXs) {
      const divider = new THREE.Mesh(new THREE.BoxGeometry(0.35, 6, 4.2), stoneMat);
      divider.position.set(cx - 1.8, 3, -2.9);
      scene.add(divider);
      for (let b = 0; b < 5; b += 1) {
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 5.2, 6), barMat);
        bar.position.set(cx - 1.4 + b * 0.22, 2.6, -4.7);
        scene.add(bar);
      }
    }

    const vfx = new CombatVfxManager(scene);
    const dust = addDustMotes(scene, { count: 380, color: 0xffc080, spread: 24, height: 6 });
    const prisonerRigs: Array<{ ctrl: ActorAnimController; base: number }> = [];
    const rigs: Array<ReturnType<typeof buildArticulatedHumanoid>> = [];

    for (let i = 0; i < Math.min(prisonerNames.length, 3); i += 1) {
      const rig = buildArticulatedHumanoid({ archetype: 'barbarian_raider', scale: 0.94 });
      rig.root.position.set(cellXs[i], 0, -3.2);
      rig.root.rotation.y = Math.PI;
      scene.add(rig.root);
      rigs.push(rig);
      const ctrl = createActorAnimController(rig, { phaseOffset: i * 0.6 });
      ctrl.setState('idle');
      prisonerRigs.push({ ctrl, base: i });
    }

    // Torture devices.
    const wood = new THREE.MeshStandardMaterial({ color: 0x2e2418, roughness: 0.85 });
    // Iron Chair
    const chair = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.4, 1.0), new THREE.MeshStandardMaterial({ color: 0x3a3438, metalness: 0.6, roughness: 0.5 }));
    chair.position.set(-3.2, 0.7, 1.4);
    scene.add(chair);
    // The Wheel
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.12, 8, 28), barMat);
    wheel.position.set(0, 1.4, 1.6);
    scene.add(wheel);
    const wheelStand = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.4, 0.3), wood);
    wheelStand.position.set(0, 0.7, 2.1);
    scene.add(wheelStand);
    // The Rack
    const rack = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.3, 0.9), wood);
    rack.position.set(3.4, 0.75, 1.4);
    scene.add(rack);
    const rackLeg1 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.75, 0.2), wood);
    rackLeg1.position.set(2.4, 0.38, 1.4);
    scene.add(rackLeg1);
    const rackLeg2 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.75, 0.2), wood);
    rackLeg2.position.set(4.4, 0.38, 1.4);
    scene.add(rackLeg2);

    // Executioner pacing the corridor.
    const executioner = buildArticulatedHumanoid({ archetype: 'praetorian', scale: 1.06 });
    executioner.root.position.set(-7, 0, 4);
    scene.add(executioner.root);
    rigs.push(executioner);
    const execCtrl = createActorAnimController(executioner, { phaseOffset: 0.2 });
    for (const r of rigs) enableRigShadows(r.root);

    let raf = 0;
    let last = performance.now();
    let elapsed = 0;
    let cringeTimer = 0;
    let ready = false;

    const render = (now: number) => {
      raf = requestAnimationFrame(render);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      elapsed += dt;

      // Torch flicker.
      for (const t of torches) t.intensity = 1.5 + Math.sin(elapsed * 7 + t.position.x) * 0.35;

      // Executioner paces back and forth.
      const px = -7 + Math.abs(((elapsed * 2) % 14) - 7) * 2;
      executioner.root.position.x = px;
      execCtrl.setState('move');

      // Wheel turns slowly.
      wheel.rotation.z += dt * 0.4;

      // Prisoners cringe.
      cringeTimer += dt;
      if (cringeTimer > 2.0) {
        cringeTimer = 0;
        for (const p of prisonerRigs) p.ctrl.setState('hit', { hitColor: 0xff3a24 });
        vfx.spawnHitBurst({ position: new THREE.Vector3(cellXs[0], 1.4, -3.0), color: 0xff3a24, count: 8, speed: 1.6 });
      }

      for (const p of prisonerRigs) p.ctrl.update(dt, elapsed, false);
      execCtrl.update(dt, elapsed, false);
      dust.update(dt, elapsed);
      vfx.update(dt, false);
      renderer.render(scene, camera);

      if (!ready && elapsed > 1.2) {
        ready = true;
        setPhase('ready');
      }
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
      for (const r of rigs) r.dispose();
      dust.dispose();
      vfx.dispose();
      disposeSceneResources(scene);
      renderer.dispose();
      if (renderer.domElement.parentElement === container) container.removeChild(renderer.domElement);
    };
  }, []);

  return (
    <div className="fixed inset-0 z-[70] flex flex-col bg-[#050407]/95">
      <div className="flex items-center justify-between px-5 py-3 border-b border-[#3B322B]">
        <h2 className="font-display text-lg text-[#F08E8E]">Torture Dungeon — 3D</h2>
        <span className="font-mono-num text-xs text-[#C89B54]">{prisonerNames.length} prisoner(s) in the cells</span>
      </div>
      <div className="relative flex-1 min-h-[340px]">
        <div ref={containerRef} className="absolute inset-0" />
        <CinematicOverlay intensity={0.7} />
        <div className="absolute top-3 left-1/2 -translate-x-1/2 pointer-events-none">
          <div className="bg-[#0B0A0C]/85 border border-[#3B322B] rounded px-3 py-1 font-mono-num text-[11px] text-[#C6BAA6]">
            The Corridor of the Lex · Iron Chair · The Wheel · The Rack
          </div>
        </div>
      </div>
      <div className="p-4 flex justify-center border-t border-[#3B322B]">
        <button
          type="button"
          onClick={onClose}
          className="px-8 py-2.5 rounded bg-[#8C3B3B] hover:bg-[#B83232] text-[#F5DBA0] font-display font-bold text-xs uppercase tracking-[0.2em]"
        >
          Leave the Dungeon
        </button>
      </div>
    </div>
  );
};
