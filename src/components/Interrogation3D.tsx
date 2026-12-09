import React, { useEffect, useMemo, useRef, useState } from 'react';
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
  prefersReducedMotion,
  shadowizeLight,
} from './scene3d';
import { CinematicOverlay } from './CinematicOverlay';
import { disposeSceneResources } from './scene3d/disposeSceneResources';
import { buildTortureStage } from './TortureStage3D';
import {
  advanceTortureSequence,
  attackVariantForDevice,
  cameraForShot,
  createTortureSequenceState,
  poseExaminerAtDevice,
  posePrisonerInRig,
} from './TortureSequenceTimeline';
import { techniqueNarration, techniqueSceneConfig } from './tortureSceneConfig';
import { TORTURE_TECHNIQUES } from '../game/tortureEngine';

export interface Interrogation3DProps {
  prisonerName: string;
  techniqueId: string; // e.g. 'cold_interrogation', 'the_wheel', 'kubark_dread'
  /** 'evil' shows the harsher spectacle; 'good' shows a measured interview. */
  moralPath?: 'good' | 'evil';
  onClose: () => void;
}

/**
 * One-on-one 3D interrogation chamber. The same technique stage as the
 * corridor dungeon, framed tight: the prisoner is posed into the device,
 * the examiner works it, and the sequence plays to the confession.
 * Purely a visualization — outcomes stay with the deterministic engine.
 */
export const Interrogation3D: React.FC<Interrogation3DProps> = ({
  prisonerName,
  techniqueId,
  moralPath = 'evil',
  onClose,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [phase, setPhase] = useState<'opening' | 'pressing' | 'broken'>('opening');
  const [caption, setCaption] = useState('');
  const [sequenceKey, setSequenceKey] = useState(0);
  const harsh = moralPath !== 'good';
  const technique = useMemo(
    () => TORTURE_TECHNIQUES.find((t) => t.id === techniqueId) ?? TORTURE_TECHNIQUES[0],
    [techniqueId],
  );
  const techName = technique.name;
  const isCoercive = technique.coercive === true;
  const cfg = useMemo(() => techniqueSceneConfig(technique.id), [technique.id]);

  const replay = () => {
    setPhase('opening');
    setSequenceKey((k) => k + 1);
  };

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
    scene.add(overhead, overhead.target);

    // Technique accent spot.
    const accent = new THREE.SpotLight(cfg.accentColor, 1.6, 18, Math.PI / 6, 0.6, 1.2);
    accent.position.set(cfg.prisonerPos.x - 2, 6, cfg.prisonerPos.z + 4);
    accent.target.position.set(cfg.prisonerPos.x, 1.1, cfg.prisonerPos.z);
    accent.castShadow = true;
    shadowizeLight(accent, { size: 1024 });
    scene.add(accent, accent.target);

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
      new THREE.MeshStandardMaterial({ color: 0x1b1720, roughness: 0.96 }),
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

    // Full technique stage (chair, wheel, rack, coil, mirror, table, hood).
    const stage = buildTortureStage();
    scene.add(stage.group);

    // Chains from the ceiling above the prisoner station.
    const chainMat = new THREE.MeshStandardMaterial({ color: 0x55505a, roughness: 0.5, metalness: 0.8 });
    for (const cx of [cfg.prisonerPos.x - 0.4, cfg.prisonerPos.x + 0.4]) {
      const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.0, 8), chainMat);
      chain.position.set(cx, 2.5, cfg.prisonerPos.z + 0.25);
      scene.add(chain);
    }

    const vfx = new CombatVfxManager(scene);
    const reducedMotion = prefersReducedMotion();

    const examiner = buildArticulatedHumanoid({ archetype: 'praetorian', scale: 1.06 });
    scene.add(examiner.root);
    const examinerCtrl: ActorAnimController = createActorAnimController(examiner, { phaseOffset: 0.2 });

    const prisoner = buildArticulatedHumanoid({ archetype: 'barbarian_raider', scale: 0.96 });
    scene.add(prisoner.root);
    const prisonerCtrl: ActorAnimController = createActorAnimController(prisoner, { phaseOffset: 0.7 });
    enableRigShadows(examiner.root);
    enableRigShadows(prisoner.root);

    let seq = createTortureSequenceState(performance.now());
    (seq as unknown as { __key?: number }).__key = sequenceKey;
    let raf = 0;
    let last = performance.now();
    let elapsed = 0;
    let pulseAcc = 0;
    let lastCaption = '';
    let phaseSet = false;
    let brokenAnnounced = false;

    const render = (now: number) => {
      raf = requestAnimationFrame(render);
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      elapsed += dt;

      if ((seq as unknown as { __key?: number }).__key !== sequenceKey) {
        seq = createTortureSequenceState(now);
        (seq as unknown as { __key?: number }).__key = sequenceKey;
        brokenAnnounced = false;
        phaseSet = false;
      }

      const seqNow = advanceTortureSequence(seq, now, cfg);
      const progress = seqNow.progress;

      const torchScale = cfg.device === 'darkness' && harsh ? 0.25 : 1;
      torchA.intensity = (2.0 + Math.sin(elapsed * 6.3) * 0.35) * torchScale;
      torchB.intensity = (1.6 + Math.cos(elapsed * 5.1) * 0.3) * torchScale;
      accent.intensity = 1.6 * cfg.lightBoost * (harsh ? 1 : 0.6) * (cfg.device === 'darkness' ? 0.4 : 1);
      accent.color.setHex(cfg.accentColor);

      stage.update(dt, elapsed, progress, cfg, { isolateActiveDevice: true });

      if (elapsed > 0.5 && !phaseSet) {
        phaseSet = true;
        examinerCtrl.setState('move');
        prisonerCtrl.setState('idle');
        setPhase('pressing');
      }

      pulseAcc += dt;
      if (progress < 1 && pulseAcc >= cfg.pulseInterval && elapsed > 1.2) {
        pulseAcc = 0;
        examinerCtrl.setState('attack', {
          variant: attackVariantForDevice(cfg.device),
          duration: reducedMotion ? 0.8 : 0.52,
        });
        prisonerCtrl.setState('hit', {
          hitColor: harsh ? cfg.hitColor : 0x8a6aff,
          duration: reducedMotion ? 0.45 : 0.36,
          returnTo: 'idle',
        });
        vfx.spawnHitBurst({
          position: new THREE.Vector3(cfg.prisonerPos.x, 1.35 + cfg.prisonerHeight * 0.4, cfg.prisonerPos.z + 0.3),
          color: harsh ? cfg.hitColor : 0x8a6aff,
          count: reducedMotion ? 8 : 16,
          speed: 1.8,
        });
      }

      if (progress >= 1) {
        prisonerCtrl.setState('defeat');
        if (!brokenAnnounced) {
          brokenAnnounced = true;
          setPhase('broken');
          vfx.spawnShockwaveRing({
            position: new THREE.Vector3(cfg.prisonerPos.x, 0.4, cfg.prisonerPos.z),
            color: cfg.accentColor,
            maxRadius: 2.2,
          });
        }
      }

      examinerCtrl.update(dt, elapsed, reducedMotion);
      prisonerCtrl.update(dt, elapsed, reducedMotion);
      // Device posing AFTER the animator (it overwrites joints each frame).
      posePrisonerInRig(prisoner, cfg, { progress, wheelAngle: stage.wheelAngle, reducedMotion });
      poseExaminerAtDevice(examiner, cfg, elapsed, reducedMotion);
      dust.update(dt, elapsed);
      vfx.update(dt, reducedMotion);

      const shotPos = cameraForShot(cfg.camera, cfg.prisonerPos, elapsed, progress, reducedMotion);
      camera.position.lerp(shotPos.position, 1 - Math.exp(-dt * 2.2));
      camera.lookAt(shotPos.lookAt);
      renderer.render(scene, camera);

      const narration = techniqueNarration(cfg, progress);
      if (narration.caption !== lastCaption) {
        lastCaption = narration.caption;
        setCaption(narration.caption);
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
      examiner.dispose();
      prisoner.dispose();
      stage.dispose();
      dust.dispose();
      vfx.dispose();
      disposeSceneResources(scene);
      renderer.dispose();
      if (renderer.domElement.parentElement === container) container.removeChild(renderer.domElement);
    };
  }, [harsh, cfg, sequenceKey]);

  return (
    <div className="fixed inset-0 z-[70] flex flex-col bg-[#050407]/95">
      <div className="flex items-center justify-between px-5 py-3 border-b border-[#3B322B]">
        <h2 className="font-display text-lg text-[#F5DBA0]">Torture Dungeon — Interrogation</h2>
        <span className="font-mono-num text-xs text-[#F08E8E]">
          {phase === 'broken' ? 'CONFESSION EXTRACTED' : 'IN PRESSING'} · {techName} · {isCoercive ? 'COERCIVE' : 'CLEAN'}
        </span>
      </div>
      <div className="relative flex-1 min-h-[340px]">
        <div ref={containerRef} className="absolute inset-0" />
        <CinematicOverlay intensity={0.7} />
        <div className="absolute top-3 left-1/2 -translate-x-1/2 pointer-events-none max-w-[92%]">
          <div className="bg-[#0B0A0C]/85 border border-[#3B322B] rounded px-3 py-1 font-mono-num text-[11px] text-[#C6BAA6] text-center">
            Examinator-III <span className="text-[#C89B54]">vs</span> {prisonerName}
            <span className="text-[#F08E8E]"> — {caption || cfg.caption}</span>
          </div>
        </div>
        {phase === 'broken' && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="bg-[#0B0A0C]/92 border-2 border-[#8C3B3B] rounded-lg px-8 py-5 text-center shadow-[0_0_60px_rgba(184,50,50,0.4)]">
              <div className="font-mono-num text-[11px] uppercase tracking-[0.3em] text-[#F08E8E]">Confession</div>
              <div className="font-display text-2xl font-bold text-[#F5DBA0] mt-1">{prisonerName}</div>
              <div className="font-mono-num text-sm text-[#7CE0C9] mt-1">broke under {techName} {isCoercive ? '(coercive)' : '(clean)'}</div>
            </div>
          </div>
        )}
      </div>
      <div className="p-4 flex justify-center gap-3 border-t border-[#3B322B]">
        <button
          type="button"
          onClick={replay}
          className="px-5 py-2.5 rounded border border-[#6E487D] bg-[#1D1624] text-[#E6C7F5] font-display font-bold text-xs uppercase tracking-[0.2em] hover:border-[#B778D6]"
        >
          Replay
        </button>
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
