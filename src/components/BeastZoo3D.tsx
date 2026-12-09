import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import {
  ActorAnimController,
  addDustMotes,
  buildArticulatedBeast,
  buildArticulatedHumanoid,
  configureCinematicRenderer,
  createActorAnimController,
  enableFloorShadows,
  enableRigShadows,
  shadowizeLight,
} from './scene3d';
import { CinematicOverlay } from './CinematicOverlay';
import { disposeSceneResources } from './scene3d/disposeSceneResources';

export interface ZooBeast {
  name: string;
  colors: { furColor: number; bardingColor: number; eyeColor: number };
}

export interface BeastZoo3DProps {
  beasts: ZooBeast[];
  onClose: () => void;
}

/**
 * A 3D walkthrough of the Imperial Menagerie: beasts and pets wander their pens
 * under a warm sky while a keeper patrols the walkway.
 */
export const BeastZoo3D: React.FC<BeastZoo3DProps> = ({ beasts, onClose }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x1a2030);
    scene.fog = new THREE.Fog(0x1a2030, 18, 44);

    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 120);
    camera.position.set(0, 9, 20);
    camera.lookAt(0, 1.2, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    configureCinematicRenderer(renderer, { exposure: 1.18 });
    container.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xbfd4ff, 0x3a2e1e, 1.1));
    const sun = new THREE.DirectionalLight(0xffe6b0, 2.0);
    sun.position.set(8, 16, 8);
    shadowizeLight(sun, { size: 2048 });
    scene.add(sun);
    const dust = addDustMotes(scene, { count: 320, color: 0xffe8c0, spread: 40, height: 10, size: 0.06 });

    const ground = new THREE.Mesh(
      new THREE.CircleGeometry(26, 64),
      new THREE.MeshStandardMaterial({ color: 0x3a4a30, roughness: 1 })
    );
    ground.rotation.x = -Math.PI / 2;
    enableFloorShadows(ground);
    scene.add(ground);

    // Stone walkway.
    const path = new THREE.Mesh(
      new THREE.RingGeometry(8, 9.4, 56),
      new THREE.MeshStandardMaterial({ color: 0x6a6058, roughness: 0.9 })
    );
    path.rotation.x = -Math.PI / 2;
    path.position.y = 0.02;
    scene.add(path);

    // Pens: low fences in a ring.
    const fenceMat = new THREE.MeshStandardMaterial({ color: 0x6a5236, roughness: 0.8 });
    const penCount = 6;
    for (let i = 0; i < penCount; i += 1) {
      const angle = (i / penCount) * Math.PI * 2;
      const cx = Math.cos(angle) * 13;
      const cz = Math.sin(angle) * 13;
      const fence = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.1, 6, 28), fenceMat);
      fence.rotation.x = -Math.PI / 2;
      fence.position.set(cx, 0.55, cz);
      scene.add(fence);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.1, 8), fenceMat);
      post.position.set(cx + 2.6, 0.55, cz);
      scene.add(post);
    }

    const rigs: Array<ReturnType<typeof buildArticulatedBeast>> = [];
    const beastCtrls: Array<{ ctrl: ActorAnimController; cx: number; cz: number; phase: number }> = [];
    const list = beasts.slice(0, 6);
    list.forEach((b, i) => {
      const angle = (i / Math.max(1, penCount)) * Math.PI * 2;
      const cx = Math.cos(angle) * 13;
      const cz = Math.sin(angle) * 13;
      const rig = buildArticulatedBeast({ furColor: b.colors.furColor, bardingColor: b.colors.bardingColor, eyeColor: b.colors.eyeColor, scale: 0.95 });
      rig.root.position.set(cx, 0, cz);
      scene.add(rig.root);
      rigs.push(rig);
      const ctrl = createActorAnimController(rig, { phaseOffset: i * 0.4 });
      ctrl.setState('idle');
      beastCtrls.push({ ctrl, cx, cz, phase: i * 1.3 });
    });

    // Keeper walking the ring.
    const keeper = buildArticulatedHumanoid({ archetype: 'citizen', scale: 1.0 });
    scene.add(keeper.root);
    const keeperCtrl = createActorAnimController(keeper, { phaseOffset: 0.2 });
    keeperCtrl.setState('move');
    for (const r of rigs) enableRigShadows(r.root);
    enableRigShadows(keeper.root);

    let raf = 0;
    let last = performance.now();
    let elapsed = 0;

    const render = (now: number) => {
      raf = requestAnimationFrame(render);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      elapsed += dt;

      // Beasts circle within their pens.
      for (const bc of beastCtrls) {
        const a = elapsed * 0.35 + bc.phase;
        bc.ctrl.update(dt, elapsed, false);
        const rig = rigs[beastCtrls.indexOf(bc)];
        rig.root.position.x = bc.cx + Math.cos(a) * 1.1;
        rig.root.position.z = bc.cz + Math.sin(a) * 1.1;
        rig.root.rotation.y = -a + Math.PI / 2;
      }

      // Keeper patrols the walkway ring.
      const ka = elapsed * 0.25;
      keeper.root.position.x = Math.cos(ka) * 8.6;
      keeper.root.position.z = Math.sin(ka) * 8.6;
      keeper.root.rotation.y = -ka + Math.PI / 2;
      keeperCtrl.update(dt, elapsed, false);

      dust.update(dt, elapsed);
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
      keeper.dispose();
      dust.dispose();
      disposeSceneResources(scene);
      renderer.dispose();
      if (renderer.domElement.parentElement === container) container.removeChild(renderer.domElement);
    };
  }, []);

  return (
    <div className="fixed inset-0 z-[70] flex flex-col bg-[#050407]/95">
      <div className="flex items-center justify-between px-5 py-3 border-b border-[#3B322B]">
        <h2 className="font-display text-lg text-[#F5DBA0]">Imperial Menagerie — 3D Zoo</h2>
        <span className="font-mono-num text-xs text-[#C89B54]">
          {beasts.length} beast{beasts.length === 1 ? '' : 's'} in the pens
        </span>
      </div>
      <div className="relative flex-1 min-h-[340px]">
        <div ref={containerRef} className="absolute inset-0" />
        <CinematicOverlay intensity={0.55} />
        <div className="absolute top-3 left-1/2 -translate-x-1/2 pointer-events-none">
          <div className="bg-[#0B0A0C]/85 border border-[#3B322B] rounded px-3 py-1 font-mono-num text-[11px] text-[#C6BAA6]">
            {beasts.slice(0, 4).map((b) => b.name.split(' (')[0]).join(' · ') || 'No beasts'}
          </div>
        </div>
      </div>
      <div className="p-4 flex justify-center border-t border-[#3B322B]">
        <button
          type="button"
          onClick={onClose}
          className="px-8 py-2.5 rounded bg-[#D4A44A] hover:bg-[#E4B860] text-[#0D0B0E] font-display font-bold text-xs uppercase tracking-[0.2em]"
        >
          Leave the Menagerie
        </button>
      </div>
    </div>
  );
};
