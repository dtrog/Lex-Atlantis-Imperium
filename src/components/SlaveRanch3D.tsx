import React, { useEffect, useRef } from 'react';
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

export interface SlaveRanch3DProps {
  slaveNames: string[];
  onClose: () => void;
}

/**
 * A 3D Slave Ranch: rows of captives toiling in the fields under an overseer,
 * a genetic mutation vat glowing in the yard, and — as the cycle turns — one
 * labourer dragged to the vat and another worked to death.
 */
export const SlaveRanch3D: React.FC<SlaveRanch3DProps> = ({ slaveNames, onClose }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x2a2018);
    scene.fog = new THREE.Fog(0x2a2018, 16, 40);

    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 120);
    camera.position.set(0, 8.5, 19);
    camera.lookAt(0, 1.0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    configureCinematicRenderer(renderer, { exposure: 1.16 });
    container.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xffd6a0, 0x2a1e14, 1.0));
    const sun = new THREE.DirectionalLight(0xffcf8a, 2.1);
    sun.position.set(-6, 14, 6);
    shadowizeLight(sun, { size: 2048 });
    scene.add(sun);
    const dust = addDustMotes(scene, { count: 420, color: 0xe8c890, spread: 34, height: 8, size: 0.055 });

    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(40, 30),
      new THREE.MeshStandardMaterial({ color: 0x4a3a26, roughness: 1 })
    );
    ground.rotation.x = -Math.PI / 2;
    enableFloorShadows(ground);
    scene.add(ground);

    // Barn.
    const barnMat = new THREE.MeshStandardMaterial({ color: 0x5a2e22, roughness: 0.9 });
    const barn = new THREE.Mesh(new THREE.BoxGeometry(6, 4, 5), barnMat);
    barn.position.set(-10, 2, -5);
    scene.add(barn);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(4.6, 2.2, 4), new THREE.MeshStandardMaterial({ color: 0x3a2018, roughness: 0.9 }));
    roof.rotation.y = Math.PI / 4;
    roof.position.set(-10, 5.1, -5);
    scene.add(roof);

    // Field crop rows.
    const cropMat = new THREE.MeshStandardMaterial({ color: 0x6a7a3a, roughness: 1 });
    for (let r = 0; r < 5; r += 1) {
      for (let c = 0; c < 9; c += 1) {
        const crop = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.5, 0.25), cropMat);
        crop.position.set(-6 + c * 1.4, 0.25, -1 + r * 1.2);
        scene.add(crop);
      }
    }

    // Fence posts.
    const postMat = new THREE.MeshStandardMaterial({ color: 0x4a3420, roughness: 0.9 });
    for (let i = 0; i < 12; i += 1) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.2, 6), postMat);
      p.position.set(-13 + i * 2.4, 0.6, 6.5);
      scene.add(p);
    }

    const vfx = new CombatVfxManager(scene);

    // Mutation vat (glowing tank with a captive inside).
    const vatMat = new THREE.MeshStandardMaterial({
      color: 0x3aa06a,
      emissive: 0x2a7a4a,
      emissiveIntensity: 0.9,
      transparent: true,
      opacity: 0.55,
      roughness: 0.2,
    });
    const vat = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.2, 2.6, 20), vatMat);
    vat.position.set(8, 1.3, -2);
    scene.add(vat);
    const vatLight = new THREE.PointLight(0x3affa0, 1.8, 10, 1.6);
    vatLight.position.set(8, 2.0, -2);
    scene.add(vatLight);

    const hasCaptives = slaveNames.length > 0;
    const rigs: Array<ReturnType<typeof buildArticulatedHumanoid>> = [];
    const slaves: Array<{ ctrl: ActorAnimController; x: number; z: number; phase: number }> = [];
    slaveNames.slice(0, 6).forEach((_n, i) => {
      const rig = buildArticulatedHumanoid({ archetype: 'barbarian_raider', scale: 0.92 });
      const x = -5 + (i % 3) * 1.6;
      const z = 2.2 + Math.floor(i / 3) * 1.4;
      rig.root.position.set(x, 0, z);
      rig.root.rotation.x = 0.25; // hunched over the work
      scene.add(rig.root);
      rigs.push(rig);
      const ctrl = createActorAnimController(rig, { phaseOffset: i * 0.5 });
      ctrl.setState('idle');
      slaves.push({ ctrl, x, z, phase: i * 1.1 });
    });

    // Overseer.
    const overseer = buildArticulatedHumanoid({ archetype: 'praetorian', scale: 1.08, weaponKind: 'axe' });
    overseer.root.position.set(0, 0, 5);
    scene.add(overseer.root);
    rigs.push(overseer);
    const overseerCtrl = createActorAnimController(overseer, { phaseOffset: 0.3 });
    overseerCtrl.setState('move');

    // The victim dragged toward the vat — only when there is a captive to drag.
    // An empty pen must not stage a phantom labourer (or let the mortality
    // animation knock down the overseer at rigs[0]).
    const victim = hasCaptives
      ? buildArticulatedHumanoid({ archetype: 'barbarian_raider', scale: 0.92 })
      : null;
    let victimCtrl: ActorAnimController | null = null;
    if (victim) {
      victim.root.position.set(4.6, 0, -1.4);
      scene.add(victim.root);
      rigs.push(victim);
      victimCtrl = createActorAnimController(victim, { phaseOffset: 0.2 });
      victimCtrl.setState('move');
    }
    for (const r of rigs) enableRigShadows(r.root);

    let raf = 0;
    let last = performance.now();
    let elapsed = 0;
    let whipTimer = 0;
    let mutated = false;
    let died = false;

    const render = (now: number) => {
      raf = requestAnimationFrame(render);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      elapsed += dt;

      // Slaves hoe and bow in rhythm.
      for (const s of slaves) {
        s.ctrl.update(dt, elapsed, false);
        const rig = rigs[slaves.indexOf(s)];
        rig.root.position.y = Math.sin(elapsed * 2.2 + s.phase) * 0.05;
        rig.root.rotation.x = 0.25 + Math.sin(elapsed * 2.2 + s.phase) * 0.08;
      }

      // Overseer paces the row.
      overseer.root.position.x = Math.sin(elapsed * 0.6) * 5.5;
      overseerCtrl.update(dt, elapsed, false);

      // Whip cracks.
      whipTimer += dt;
      if (whipTimer > 1.6) {
        whipTimer = 0;
        overseerCtrl.setState('attack');
        vfx.spawnHitBurst({ position: new THREE.Vector3(overseer.root.position.x, 1.2, 3), color: 0xffb060, count: 6, speed: 1.4 });
      }

      // Victim is dragged to the vat, then mutated.
      if (victim && victimCtrl) {
        victim.root.position.x = THREE.MathUtils.lerp(victim.root.position.x, 7.4, dt * 0.4);
        victimCtrl.setState('move');
        victimCtrl.update(dt, elapsed, false);
        if (!mutated && victim.root.position.x > 7.0) {
          mutated = true;
          vfx.spawnShockwaveRing({ position: new THREE.Vector3(8, 1.4, -2), color: 0x3affa0, maxRadius: 3.4 });
          vfx.spawnHitBurst({ position: new THREE.Vector3(8, 1.6, -2), color: 0x7cffb0, count: 20, speed: 2.2 });
        }
      }
      vat.scale.y = 1 + Math.sin(elapsed * 3) * 0.03;

      // One labourer worked to death (never the overseer, and never in an empty pen).
      if (!died && hasCaptives && elapsed > 7) {
        died = true;
        const first = rigs[0];
        first.root.rotation.z = 0.6;
        first.root.position.y = 0.2;
      }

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
        <h2 className="font-display text-lg text-[#E6C7F5]">Slave Ranch — 3D</h2>
        <span className="font-mono-num text-xs text-[#C89B54]">{slaveNames.length} captive(s) toiling</span>
      </div>
      <div className="relative flex-1 min-h-[340px]">
        <div ref={containerRef} className="absolute inset-0" />
        <CinematicOverlay intensity={0.6} />
        <div className="absolute top-3 left-1/2 -translate-x-1/2 pointer-events-none">
          <div className="bg-[#0B0A0C]/85 border border-[#3B322B] rounded px-3 py-1 font-mono-num text-[11px] text-[#C6BAA6]">
            {slaveNames.length > 0
              ? 'Fields · Work to Death · Genetic Mutation Vat'
              : 'The pens stand empty — no captives to labour.'}
          </div>
        </div>
      </div>
      <div className="p-4 flex justify-center border-t border-[#3B322B]">
        <button
          type="button"
          onClick={onClose}
          className="px-8 py-2.5 rounded bg-[#6E487D] hover:bg-[#8a5a9e] text-[#F5DBA0] font-display font-bold text-xs uppercase tracking-[0.2em]"
        >
          Leave the Ranch
        </button>
      </div>
    </div>
  );
};
