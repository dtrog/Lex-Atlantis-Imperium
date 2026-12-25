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
import { ThreadGlyph } from './ThreadGlyph';
import { disposeSceneResources } from './scene3d/disposeSceneResources';
import { ZERSETZUNG_TECHNIQUES, zersetzungPsycheHit } from '../game/propagandaEngine';

export interface Zersetzung3DProps {
  targetName: string;
  techniqueId: string;
  techniqueName: string;
  onClose: () => void;
}

/** Techniques inflicting at least this much psyche damage read as a fracture. */
const FRACTURE_THRESHOLD = 22;

/**
 * A 3D animated Zersetzung performance: the target sits alone in a cold, dim
 * room while shadow observers close in and the technique's own props appear,
 * their psyche-aura rotting from steady teal to paranoid crimson.
 */
export const Zersetzung3D: React.FC<Zersetzung3DProps> = ({
  targetName,
  techniqueId,
  techniqueName,
  onClose,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [phase, setPhase] = useState<'opening' | 'decomposing' | 'broken'>('opening');

  useEffect(() => {
    // A new technique restarts the performance from the opening beat.
    setPhase('opening');
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x05050a);
    scene.fog = new THREE.Fog(0x05050a, 9, 24);

    const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 100);
    camera.position.set(0, 3.2, 8.4);
    camera.lookAt(0, 1.2, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    configureCinematicRenderer(renderer, { exposure: 1.0 });
    container.appendChild(renderer.domElement);

    // Cold, oppressive lighting.
    scene.add(new THREE.HemisphereLight(0x3a4658, 0x05050a, 0.35));
    const moon = new THREE.DirectionalLight(0x9fc0ff, 1.1);
    moon.position.set(-3, 8, 4);
    shadowizeLight(moon, { size: 1024 });
    scene.add(moon);
    const dust = addDustMotes(scene, { count: 300, color: 0x9fb8ff, spread: 20, height: 6, size: 0.04, opacity: 0.35 });
    const lamp = new THREE.PointLight(0xffb060, 0.9, 9, 1.6);
    lamp.position.set(2.4, 2.2, 1.2);
    scene.add(lamp);

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(22, 22),
      new THREE.MeshStandardMaterial({ color: 0x15131b, roughness: 0.95 })
    );
    floor.rotation.x = -Math.PI / 2;
    enableFloorShadows(floor);
    scene.add(floor);

    const wallMat = new THREE.MeshStandardMaterial({ color: 0x201c26, roughness: 0.96 });
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(16, 7, 0.4), wallMat);
    backWall.position.set(0, 3.2, -4);
    scene.add(backWall);
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.4, 7, 9), wallMat);
    leftWall.position.set(-6.2, 3.2, -0.5);
    scene.add(leftWall);
    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.4, 7, 9), wallMat);
    rightWall.position.set(6.2, 3.2, -0.5);
    scene.add(rightWall);

    // Cold window light; a door.
    const windowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(2.2, 2.6),
      new THREE.MeshStandardMaterial({ color: 0x2c3d55, emissive: 0x3a5a7a, emissiveIntensity: 0.55 })
    );
    windowPlane.position.set(-4.6, 3.2, -3.8);
    scene.add(windowPlane);
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.3, 0.12), new THREE.MeshStandardMaterial({ color: 0x2a2019, roughness: 0.8 }));
    door.position.set(3.6, 1.15, -3.78);
    scene.add(door);

    // The target's chair.
    const wood = new THREE.MeshStandardMaterial({ color: 0x2e2418, roughness: 0.85 });
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.12, 0.9), wood);
    seat.position.set(0, 0.55, 0.4);
    scene.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.0, 0.1), wood);
    back.position.set(0, 1.05, 0.85);
    scene.add(back);

    const vfx = new CombatVfxManager(scene);

    const target = buildArticulatedHumanoid({ archetype: 'citizen', scale: 0.98 });
    target.root.position.set(0, 0, 0.4);
    target.root.rotation.y = Math.PI;
    scene.add(target.root);
    const targetCtrl: ActorAnimController = createActorAnimController(target, { phaseOffset: 0.3 });

    // Psyche aura (degrades teal → amber → crimson).
    const auraMat = new THREE.MeshStandardMaterial({
      color: 0x3ee8d2,
      emissive: 0x3ee8d2,
      emissiveIntensity: 0.8,
      transparent: true,
      opacity: 0.22,
      roughness: 0.3,
    });
    const aura = new THREE.Mesh(new THREE.SphereGeometry(0.85, 20, 16), auraMat);
    aura.position.set(0, 1.1, 0.4);
    scene.add(aura);
    const auraLight = new THREE.PointLight(0x3ee8d2, 1.4, 6, 1.6);
    auraLight.position.set(0, 1.3, 0.4);
    scene.add(auraLight);

    // Shadow observers closing in — and one Junge of the Concilium Umbrae among
    // them, wearing the shadow school's silhouette: the councillor rig in ink
    // and thread-violet, no holo halo (the same fallback the world post uses).
    const shadowRigs: Array<{ rig: ReturnType<typeof buildArticulatedHumanoid>; angle: number; radius: number }> = [];
    for (let i = 0; i < 4; i += 1) {
      const isJunge = i === 3;
      const rig = isJunge
        ? buildArticulatedHumanoid({
            archetype: 'councillor',
            gender: 'male',
            cloakColor: 0x14131c,
            armorColor: 0x5c3a72,
            weaponKind: 'none',
            crestStyle: 'none',
            hasHoloHalo: false,
            scale: 0.96,
          })
        : buildArticulatedHumanoid({ archetype: 'shadow_agent', scale: 1.0 });
      const angle = (i / 4) * Math.PI * 2 + 0.4;
      rig.root.position.set(Math.cos(angle) * 4.6, 0, Math.sin(angle) * 3.4 - 0.4);
      rig.root.rotation.y = -angle + Math.PI / 2;
      rig.root.userData.observer = isJunge ? 'jungen' : 'shadow_agent';
      scene.add(rig.root);
      shadowRigs.push({ rig, angle, radius: 4.6 });
    }
    enableRigShadows(target.root);
    for (const s of shadowRigs) enableRigShadows(s.rig.root);

    // Technique-specific props.
    const movingProps: Array<{ obj: THREE.Object3D; kind: string }> = [];
    if (techniqueId === 'dead_bird') {
      const bird = new THREE.Group();
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), new THREE.MeshStandardMaterial({ color: 0x1a1218, roughness: 0.9 }));
      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.16, 8), new THREE.MeshStandardMaterial({ color: 0x3a2a1a }));
      beak.rotation.x = Math.PI / 2;
      beak.position.set(0.16, 0.02, 0);
      bird.add(body, beak);
      bird.position.set(2.6, 0.1, 2.0);
      bird.rotation.y = 0.6;
      scene.add(bird);
    } else if (techniqueId === 'pebble_counters') {
      const pebbleMat = new THREE.MeshStandardMaterial({ color: 0x6a6a72, roughness: 1 });
      for (let i = 0; i < 9; i += 1) {
        const pebble = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), pebbleMat);
        const a = (i / 9) * Math.PI * 2;
        pebble.position.set(Math.cos(a) * 2.2, 0.07, Math.sin(a) * 1.8);
        pebble.scale.setScalar(0.001);
        scene.add(pebble);
        movingProps.push({ obj: pebble, kind: 'pebble' });
      }
    } else if (techniqueId === 'hiring_actors') {
      for (let i = 0; i < 2; i += 1) {
        const actor = buildArticulatedHumanoid({ archetype: i === 0 ? 'citizen' : 'councillor', scale: 0.95 });
        actor.root.position.set(i === 0 ? -1.6 : 1.7, 0, 1.6);
        actor.root.scale.setScalar(0.001);
        scene.add(actor.root);
        movingProps.push({ obj: actor.root, kind: 'actor' });
      }
    } else if (techniqueId === 'time_is_a_circle') {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.9, 0.05, 8, 40),
        new THREE.MeshStandardMaterial({ color: 0x5c3a72, emissive: 0x4a2c5e, emissiveIntensity: 1.0 })
      );
      ring.position.set(0, 2.3, 0.4);
      scene.add(ring);
      movingProps.push({ obj: ring, kind: 'ring' });
    } else if (techniqueId === 'simple_sabotage') {
      const cog = new THREE.Group();
      const hub = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.12, 8, 20), new THREE.MeshStandardMaterial({ color: 0x8a7a5a, metalness: 0.7, roughness: 0.4 }));
      cog.add(hub);
      for (let i = 0; i < 6; i += 1) {
        const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.4, 0.16), new THREE.MeshStandardMaterial({ color: 0x8a7a5a, metalness: 0.7, roughness: 0.4 }));
        const a = (i / 6) * Math.PI * 2;
        tooth.position.set(Math.cos(a) * 0.6, Math.sin(a) * 0.6, 0);
        tooth.rotation.z = a;
        cog.add(tooth);
      }
      cog.position.set(-3.2, 2.4, 0.6);
      scene.add(cog);
      movingProps.push({ obj: cog, kind: 'cog' });
    }

    const cTeal = new THREE.Color(0x3ee8d2);
    const cAmber = new THREE.Color(0xe0b04e);
    const cRed = new THREE.Color(0xff3a24);
    // Lighter techniques only stain the aura amber; deep decomposition reaches
    // crimson. Floor the factor so even an 8-point strike visibly changes hue.
    const strain = Math.min(1, Math.max(0.45, zersetzungPsycheHit(techniqueId) / 30));

    let raf = 0;
    let last = performance.now();
    let elapsed = 0;
    let whisperTimer = 0;
    let pressTimer = 0;
    let broken = false;

    const render = (now: number) => {
      raf = requestAnimationFrame(render);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      elapsed += dt;

      if (elapsed > 0.4) {
        targetCtrl.setState('idle');
        setPhase((p) => (p === 'opening' ? 'decomposing' : p));
      }

      const progress = THREE.MathUtils.clamp((elapsed - 1) / 5.2, 0, 1);

      // Psyche aura degrades; the final hue scales with the actual psyche hit.
      const auraColor =
        progress < 0.5
          ? cTeal.clone().lerp(cAmber, progress * 2)
          : cAmber.clone().lerp(cRed, (progress - 0.5) * 2 * strain);
      auraMat.color.copy(auraColor);
      auraMat.emissive.copy(auraColor);
      auraLight.color.copy(auraColor);
      aura.scale.setScalar(1 + Math.sin(elapsed * 3) * 0.05 + progress * 0.15);

      // Shadows close in.
      for (const s of shadowRigs) {
        const r = THREE.MathUtils.lerp(s.radius, 2.0, progress);
        s.rig.root.position.x = Math.cos(s.angle) * r;
        s.rig.root.position.z = Math.sin(s.angle) * (r * 0.75) - 0.4;
      }

      // Whispers and the technique's own rhythm.
      if (elapsed > 1.2) {
        whisperTimer += dt;
        if (whisperTimer > 0.55) {
          whisperTimer = 0;
          vfx.spawnHitBurst({
            position: new THREE.Vector3((Math.random() - 0.5) * 2.4, 1.6 + Math.random() * 0.8, 0.4),
            color: 0x5c3a72,
            count: 6,
            speed: 1.1,
            duration: 0.8,
          });
        }
        pressTimer += dt;
        if (pressTimer > 1.4) {
          pressTimer = 0;
          targetCtrl.setState('hit', { hitColor: 0x5c3a72 });
        }
      }

      // Animate technique props.
      for (const mp of movingProps) {
        if (mp.kind === 'pebble') {
          mp.obj.scale.setScalar(THREE.MathUtils.lerp(mp.obj.scale.x, 1, dt * 3));
        } else if (mp.kind === 'actor') {
          mp.obj.scale.setScalar(THREE.MathUtils.lerp(mp.obj.scale.x, 1, dt * 2));
        } else if (mp.kind === 'ring') {
          mp.obj.rotation.z += dt * (1.6 - progress * 1.2);
        } else if (mp.kind === 'cog') {
          mp.obj.rotation.z += dt * (2.0 - progress * 1.8);
        }
      }

      if (elapsed > 6.4 && !broken) {
        broken = true;
        targetCtrl.setState('defeat');
        target.root.rotation.z = THREE.MathUtils.lerp(target.root.rotation.z, 0.5, dt * 2);
        setPhase('broken');
      }

      targetCtrl.update(dt, elapsed, false);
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
      target.dispose();
      for (const s of shadowRigs) s.rig.dispose();
      dust.dispose();
      vfx.dispose();
      disposeSceneResources(scene);
      renderer.dispose();
      if (renderer.domElement.parentElement === container) container.removeChild(renderer.domElement);
    };
  }, [techniqueId]);

  // Render directly from the engine catalogue so the 3D dialogue can never
  // drift from the technique text or the psyche damage the engine applies.
  const technique = ZERSETZUNG_TECHNIQUES.find((t) => t.id === techniqueId);
  const hint = technique?.description ?? 'The decomposition proceeds without a sound.';
  const psycheHit = zersetzungPsycheHit(techniqueId);
  const severe = psycheHit >= FRACTURE_THRESHOLD;

  return (
    <div className="fixed inset-0 z-[70] flex flex-col bg-[#10121d]/95">
      <div className="flex items-center justify-between gap-4 px-5 py-3 border-b-2 border-[#1e1d26] shadow-[0_1px_0_#04060b]">
        <div className="flex items-center gap-3 min-w-0">
          <ThreadGlyph
            height={22}
            className="shrink-0"
            threadColor="#4a2c5e"
            knotColor="#22ccb8"
            title="The thread: closed eye, needle and knot"
          />
          <h2 className="font-display text-lg text-[#ffcf78] truncate">Zersetzung — Decomposition in Progress</h2>
        </div>
        <span className="font-mono-num text-xs text-[#22ccb8]">
          {phase === 'broken' ? (severe ? 'WILL FRACTURED' : 'WILL STRAINED') : 'DECOMPOSING'} · {techniqueName} · PSYCHE −{psycheHit}
        </span>
      </div>
      <div className="relative flex-1 min-h-[340px]">
        <div ref={containerRef} className="absolute inset-0" />
        <CinematicOverlay intensity={0.72} />
        <div className="absolute top-3 left-1/2 -translate-x-1/2 pointer-events-none max-w-[80%] text-center">
          <div className="bg-[#10121d]/90 border border-[#1e1d26] rounded px-3 py-1 font-mono-num text-[11px] text-[#C6BAA6] shadow-[0_1px_0_#04060b]">
            Target: {targetName} · Technique: {techniqueName}
          </div>
        </div>
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 pointer-events-none max-w-[80%] text-center">
          <div className="bg-[#10121d]/90 border border-[#1e1d26] border-l-2 border-l-[#22ccb8] rounded px-3 py-1 text-[10px] text-[#C6BAA6] italic shadow-[0_1px_0_#04060b]">
            {hint}
          </div>
        </div>
        {phase === 'broken' && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="bg-[#10121d]/95 border-2 border-[#1e1d26] rounded-lg px-8 py-5 text-center shadow-[0_1px_0_#04060b,0_0_60px_rgba(4,6,11,0.9)]">
              <div className="font-mono-num text-[11px] uppercase tracking-[0.3em] text-[#22ccb8]">
                {severe ? 'Decomposed' : 'Strained'}
              </div>
              <div className="font-display text-2xl font-bold text-[#ffcf78] mt-1">{targetName}</div>
              <div className="font-mono-num text-sm text-[#C6BAA6] mt-1">
                {severe
                  ? `the will fractures under ${techniqueName} (−${psycheHit} psyche)`
                  : `the will bends under ${techniqueName} (−${psycheHit} psyche)`}
              </div>
            </div>
          </div>
        )}
      </div>
      <div className="p-4 flex justify-center border-t-2 border-[#1e1d26] shadow-[0_-1px_0_#04060b]">
        <button
          type="button"
          onClick={onClose}
          disabled={phase !== 'broken'}
          className="px-8 py-2.5 rounded bg-[#4a2c5e] hover:bg-[#5c3a72] text-[#e6e1d8] font-display font-bold text-xs uppercase tracking-[0.2em] disabled:opacity-40"
        >
          {phase === 'broken' ? 'Leave the Apartment' : 'The decomposition proceeds…'}
        </button>
      </div>
    </div>
  );
};
