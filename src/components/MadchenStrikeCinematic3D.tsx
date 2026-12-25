import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  buildArticulatedHumanoid,
  configureCinematicRenderer,
  detectSoftwareWebGL,
  enableFloorShadows,
  enableRigShadows,
  prefersReducedMotion,
  retireLostCinematicRenderer,
  shadowizeLight,
} from './scene3d';
import { disposeSceneResources } from './scene3d/disposeSceneResources';
import type { MadchenStrikeScene, MadchenStrikeSeverity } from '../game/madchenStrikeCine';
import { MADCHEN_STRIKE_SEVERITY_LABEL } from '../game/madchenStrikeCine';

/**
 * Wave 108 — the Mädchen's strike, a 3D kill stage in the citadel's night.
 *
 * The engine already wrote the outcome. This stage only plays it: the Mädchen
 * steps from the colonnade, the sword swings, and the blood and the wound
 * answer her bloodlust (a miss → a clean cut → a deep wound → an arm → a head).
 */
let sharedRenderer: THREE.WebGLRenderer | null = null;
function getSharedRenderer(): THREE.WebGLRenderer {
  sharedRenderer = retireLostCinematicRenderer(sharedRenderer);
  if (!sharedRenderer) {
    sharedRenderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  }
  return sharedRenderer;
}

type Beat = 'stalk' | 'strike' | 'aftermath' | 'done';
const SEVERITY_DEPTH: Record<MadchenStrikeSeverity, number> = {
  miss: 0,
  blood: 1,
  wound: 2,
  dismember: 3,
  decapitate: 4,
};

export interface MadchenStrikeCinematic3DProps {
  scene: MadchenStrikeScene;
  onClose: () => void;
}

export const MadchenStrikeCinematic3D: React.FC<MadchenStrikeCinematic3DProps> = ({ scene, onClose }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [beat, setBeat] = useState<Beat>('stalk');
  const [done, setDone] = useState(false);
  const [skippable, setSkippable] = useState(false);
  const beatRef = useRef<Beat>('stalk');

  useEffect(() => {
    beatRef.current = 'stalk';
    setBeat('stalk');
    setDone(false);
    setSkippable(false);
    const tSkip = window.setTimeout(() => setSkippable(true), 700);
    const t1 = window.setTimeout(() => {
      beatRef.current = 'strike';
      setBeat('strike');
    }, 800);
    const t2 = window.setTimeout(() => {
      beatRef.current = 'aftermath';
      setBeat('aftermath');
    }, 1350);
    const t3 = window.setTimeout(() => {
      beatRef.current = 'done';
      setBeat('done');
      setDone(true);
    }, 3000);
    return () => {
      window.clearTimeout(tSkip);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [scene.id]);

  const close = useCallback(() => onClose(), [onClose]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && (done || skippable)) close();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [done, skippable, close]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene3 = new THREE.Scene();
    scene3.background = new THREE.Color(0x06050a);
    scene3.fog = new THREE.Fog(0x06050a, 12, 30);
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
    camera.position.set(0.4, 3.1, 8.6);
    camera.lookAt(0.15, 1.45, 0.2);

    const renderer = getSharedRenderer();
    configureCinematicRenderer(renderer, { exposure: 1.3 });
    container.appendChild(renderer.domElement);

    const addBox = (w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      scene3.add(mesh);
      return mesh;
    };
    const addCyl = (rTop: number, rBottom: number, h: number, seg: number, mat: THREE.Material, x: number, y: number, z: number) => {
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBottom, h, seg), mat);
      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      scene3.add(mesh);
      return mesh;
    };

    scene3.add(new THREE.HemisphereLight(0xc9c3ff, 0x0c0a0d, 0.62));
    const key = new THREE.DirectionalLight(0xffe2c0, 1.7);
    key.position.set(4.5, 10, 8);
    shadowizeLight(key, { size: 1024 });
    scene3.add(key);
    const rim = new THREE.DirectionalLight(0xb93b46, 1.2);
    rim.position.set(-6, 5, -7);
    scene3.add(rim);
    const flashLight = new THREE.PointLight(0xff4a3a, 0, 20, 1.5);
    flashLight.position.set(0.2, 2.2, 1.2);
    scene3.add(flashLight);

    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x15121a, roughness: 0.93, metalness: 0.05 });
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x2a2532, roughness: 0.72, metalness: 0.22 });

    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(15, 64),
      new THREE.MeshStandardMaterial({ color: 0x0c0a11, roughness: 0.82, metalness: 0.28 })
    );
    floor.rotation.x = -Math.PI / 2;
    enableFloorShadows(floor);
    scene3.add(floor);
    addBox(16, 7.4, 0.4, stoneMat, 0, 3.5, -3.8);
    for (const px of [-6.2, -2.9, 2.9, 6.2]) addCyl(0.32, 0.4, 6.6, 14, pillarMat, px, 3.3, -3.25);

    // The victim's kind only changes the silhouette (scale, colours) — the same
    // humanoid rig carries a citizen, a kinsman, a pet or a held authority.
    const kindScale = scene.victimKind === 'pet' ? 0.72 : scene.victimKind === 'beast' ? 0.85 : 1;
    const killer = buildArticulatedHumanoid({
      archetype: 'citizen',
      gender: 'female',
      cloakColor: 0x2a1230,
      armorColor: 0x8e2436,
      weaponKind: 'sword',
      visualTheme: 'cyber_cyan',
      scale: 1.28,
      castShadow: true,
      receiveShadow: true,
    });
    killer.root.position.set(-2.5, 0, 0.35);
    killer.root.rotation.y = 0.55;
    scene3.add(killer.root);
    enableRigShadows(killer.root);

    const victim = buildArticulatedHumanoid({
      archetype: 'citizen',
      gender: scene.victimKind === 'family' ? 'female' : 'male',
      cloakColor: scene.victimKind === 'authority' ? 0x2f2a44 : 0x2a221c,
      armorColor: 0xb08a46,
      weaponKind: 'none',
      visualTheme: 'cyber_cyan',
      scale: 1.22 * kindScale,
      castShadow: true,
      receiveShadow: true,
    });
    victim.root.position.set(1.25, 0, 0.35);
    victim.root.rotation.y = -0.5;
    scene3.add(victim.root);
    enableRigShadows(victim.root);

    // Blood: small dark-red spheres that fly out and fall.
    const bloodMat = new THREE.MeshBasicMaterial({ color: 0x9b1620 });
    const droplets: { mesh: THREE.Mesh; v: THREE.Vector3; alive: boolean }[] = [];
    const spawnBlood = (count: number) => {
      for (let i = 0; i < count; i += 1) {
        const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.03 + Math.random() * 0.035, 6, 5), bloodMat);
        mesh.position.set(1.05 + Math.random() * 0.3, 1.5 + Math.random() * 0.5, 0.35 + Math.random() * 0.3);
        mesh.visible = false;
        scene3.add(mesh);
        droplets.push({
          mesh,
          v: new THREE.Vector3((Math.random() - 0.45) * 3.4, 1.4 + Math.random() * 2.6, (Math.random() - 0.5) * 2.2),
          alive: false,
        });
      }
    };

    const severity = SEVERITY_DEPTH[scene.severity] ?? 0;
    const success = scene.outcome === 'success';
    let severed: THREE.Object3D[] = [];
    const severPart = (part: THREE.Object3D | undefined, dropAt: number) => {
      if (!part) return;
      scene3.attach(part);
      severed.push(part);
      (part as THREE.Object3D & { userData: { dropAt?: number } }).userData.dropAt = dropAt;
    };

    let spilled = false;
    let severedOnce = false;
    let disposed = false;
    let raf = 0;
    const start = performance.now();
    let last = start;
    const reducedMotion = prefersReducedMotion();
    const isSoftware = detectSoftwareWebGL();

    const render = (now: number) => {
      if (disposed) return;
      const t = (now - start) / 1000;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      if (!reducedMotion) {
        // stalk → lunge → recoil
        if (t < 0.8) {
          const p = Math.min(1, t / 0.8);
          killer.root.position.x = -2.5 + p * 1.5;
          killer.root.position.y = Math.abs(Math.sin(t * 7)) * 0.03;
        } else if (t < 1.3) {
          const p = Math.min(1, (t - 0.8) / 0.25);
          killer.root.position.x = -1.0 + p * 0.95;
          killer.parts.rightArm.rotation.x = -1.5 * p;
        } else {
          killer.parts.rightArm.rotation.x = -1.5 + Math.min(1, (t - 1.3) / 0.5) * 1.2;
          killer.root.position.x = -0.05 - Math.min(0.5, (t - 1.3) * 0.25);
        }
        victim.root.rotation.z = Math.sin(t * 1.1) * 0.02;
        if (success && t > 1.3) {
          victim.root.rotation.x = -Math.min(1.35, (t - 1.3) * 2.4);
          victim.root.position.y = -Math.min(0.25, (t - 1.3) * 0.35);
        } else if (!success && t > 0.95) {
          victim.root.rotation.z = -Math.min(0.55, (t - 0.95) * 1.8);
        }
      }

      if (success && !spilled && t >= 1.02) {
        spilled = true;
        spawnBlood(isSoftware ? 24 + severity * 12 : 40 + severity * 22);
        flashLight.intensity = Math.max(flashLight.intensity, 6);
      }
      if (success && !severedOnce && t >= 1.12 && severity >= 3) {
        severedOnce = true;
        if (severity >= 4) severPart(victim.parts.head, t);
        else severPart(victim.parts.rightArm, t);
      }

      flashLight.intensity = Math.max(0, flashLight.intensity - dt * 14);
      for (const d of droplets) {
        if (!d.alive && t > 1.05) d.alive = true;
        if (!d.alive) continue;
        d.mesh.visible = true;
        d.v.y -= 9.8 * dt;
        d.mesh.position.addScaledVector(d.v, dt);
        if (d.mesh.position.y < 0.03) {
          d.mesh.position.y = 0.03;
          d.v.set(0, 0, 0);
        }
      }
      for (const part of severed) {
        const dropAt = (part.userData as { dropAt?: number }).dropAt ?? 1.12;
        if (t >= dropAt) {
          part.position.y -= 4.5 * dt;
          part.rotation.x += dt * 1.7;
          if (part.position.y < 0.08) part.position.y = 0.08;
        }
      }

      renderer.render(scene3, camera);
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
      killer.dispose();
      victim.dispose();
      disposeSceneResources(scene3);
      if (renderer.domElement.parentElement === container) container.removeChild(renderer.domElement);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene.id]);

  const accent = scene.outcome === 'success' ? '#E05B4E' : '#C6BAA6';

  return (
    <div
      data-testid="madchen-strike-cinematic"
      data-outcome={scene.outcome}
      data-severity={scene.severity}
      data-victim-kind={scene.victimKind}
      data-beat={beat}
      role="dialog"
      aria-modal="true"
      aria-labelledby="madchen-strike-title"
      className="fixed inset-0 z-[70] flex flex-col bg-[#050407]/96 text-[#EAE1D0]"
    >
      <header className="flex items-center justify-between gap-3 border-b border-[#3B322B] px-5 py-3">
        <div className="min-w-0">
          <div className="font-mono-num text-[10px] uppercase tracking-[0.34em]" style={{ color: accent }}>
            The Mädchen&rsquo;s Work · {scene.victimKind}
          </div>
          <h2 id="madchen-strike-title" className="font-display text-xl text-[#F5DBA0]">
            {scene.title}
          </h2>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          {skippable && !done && (
            <button
              type="button"
              data-testid="madchen-strike-skip"
              onClick={close}
              className="rounded border border-[#5A4632] bg-[#16101A] px-3 py-2 font-display text-[11px] uppercase tracking-[0.16em] text-[#C6BAA6] hover:border-[#8C6B3D] hover:text-[#F5DBA0]"
            >
              Skip the strike ›
            </button>
          )}
          <button
            type="button"
            data-testid="madchen-strike-close"
            onClick={close}
            disabled={!done}
            className="rounded border border-[#8C6B3D] bg-[#2D2415] px-4 py-2 font-display text-[11px] font-bold uppercase tracking-[0.16em] text-[#F5DBA0] hover:bg-[#40311C] disabled:cursor-not-allowed disabled:opacity-45"
          >
            Close
          </button>
        </div>
      </header>

      <div ref={containerRef} className="relative min-h-0 flex-1" />

      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[#3B322B] px-5 py-3">
        <div className="min-w-0">
          <div className="font-mono-num text-[11px] text-[#C6BAA6]" data-testid="madchen-strike-verdict">
            {scene.killerName} → {scene.victimName} · {MADCHEN_STRIKE_SEVERITY_LABEL[scene.severity]}
          </div>
          {scene.lines.map((line) => (
            <div key={line} className="text-[11px] text-[#9D9184]">
              {line}
            </div>
          ))}
        </div>
        <div className="font-mono-num text-[10px] uppercase tracking-[0.2em] text-[#9D9184]">
          Bloodlust {scene.bloodlust} · {done ? 'done' : beat}
        </div>
      </footer>
    </div>
  );
};

export default MadchenStrikeCinematic3D;
