import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  ActorAnimController,
  CombatVfxManager,
  addDustMotes,
  buildArticulatedHumanoid,
  configureCinematicRenderer,
  enableFloorShadows,
  enableRigShadows,
  shadowizeLight,
  createActorAnimController,
  prefersReducedMotion,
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
  type TortureSequenceState,
} from './TortureSequenceTimeline';
import { techniqueNarration, techniqueSceneConfig } from './tortureSceneConfig';
import { TORTURE_TECHNIQUES } from '../game/tortureEngine';

export interface TortureDungeonTechniqueOption {
  id: string;
  name: string;
  available: boolean;
}

export interface TortureDungeon3DProps {
  prisonerNames: string[];
  /** Techniques the player may watch (office-gated in PolityView/App). */
  techniques?: TortureDungeonTechniqueOption[];
  /** Preselected technique when the dungeon opens from a technique button. */
  initialTechniqueId?: string;
  onClose: () => void;
}

/**
 * Interactive 3D Torture Dungeon stage.
 *
 * Select a prisoner and a technique, then watch it play out: the prisoner is
 * posed into the device (seated in the Iron Chair, bound to the Wheel, laid
 * out on the Rack, chained under the Coil/Mirror/lamps), the examiner works
 * the device at the technique's cadence, and the prisoner breaks on cue.
 *
 * Visualisation only — outcomes remain with the deterministic engine.
 */
export const TortureDungeon3D: React.FC<TortureDungeon3DProps> = ({
  prisonerNames,
  techniques,
  initialTechniqueId,
  onClose,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const options = useMemo<TortureDungeonTechniqueOption[]>(() => {
    if (techniques && techniques.length > 0) return techniques;
    return TORTURE_TECHNIQUES.map((t) => ({ id: t.id, name: t.name, available: true }));
  }, [techniques]);

  const [prisonerIndex, setPrisonerIndex] = useState(0);
  const [techniqueId, setTechniqueId] = useState<string>(() => {
    const initial = initialTechniqueId
      ? options.find((o) => o.id === initialTechniqueId && o.available)
      : undefined;
    return (initial ?? options.find((o) => o.available) ?? options[0])?.id ?? 'cold_interrogation';
  });
  const [sequenceKey, setSequenceKey] = useState(0);
  const [caption, setCaption] = useState('');
  const [broken, setBroken] = useState(false);
  const [ready, setReady] = useState(false);

  const prisonerName = prisonerNames[prisonerIndex] ?? prisonerNames[0] ?? 'Prisoner';
  const cfg = useMemo(() => techniqueSceneConfig(techniqueId), [techniqueId]);
  const technique = useMemo(
    () => TORTURE_TECHNIQUES.find((t) => t.id === techniqueId) ?? TORTURE_TECHNIQUES[0],
    [techniqueId],
  );

  const replay = () => {
    setBroken(false);
    setSequenceKey((k) => k + 1);
  };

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

    // Technique spotlight that tracks the active device.
    const spot = new THREE.SpotLight(cfg.accentColor, 2.2, 22, Math.PI / 5, 0.55, 1.2);
    spot.position.set(cfg.prisonerPos.x - 3, 7, cfg.prisonerPos.z + 5);
    spot.target.position.set(cfg.prisonerPos.x, 1.1, cfg.prisonerPos.z);
    spot.castShadow = true;
    shadowizeLight(spot, { size: 1024 });
    scene.add(spot, spot.target);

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

    const stage = buildTortureStage();
    scene.add(stage.group);
    // The corridor is a display hall: devices stay in the stage's own
    // coordinates (chair/wheel at the focus cluster, rack to the side) so
    // the prisoner staging from techniqueSceneConfig lands on the device.
    // (No repositioning here — the stage builder already placed them.)

    const vfx = new CombatVfxManager(scene);
    const dust = addDustMotes(scene, { count: 380, color: 0xffc080, spread: 24, height: 6 });
    const reducedMotion = prefersReducedMotion();

    // Cell prisoners (ambient) + the staged prisoner/examiner pair.
    const cellRigs: Array<{ ctrl: ActorAnimController; rig: ReturnType<typeof buildArticulatedHumanoid> }> = [];
    for (let i = 0; i < Math.min(Math.max(prisonerNames.length - 1, 0), 2); i += 1) {
      const rig = buildArticulatedHumanoid({ archetype: 'barbarian_raider', scale: 0.94 });
      rig.root.position.set(cellXs[i], 0, -3.2);
      rig.root.rotation.y = Math.PI;
      scene.add(rig.root);
      const ctrl = createActorAnimController(rig, { phaseOffset: i * 0.6 });
      ctrl.setState('idle');
      cellRigs.push({ ctrl, rig });
    }

    const prisoner = buildArticulatedHumanoid({ archetype: 'barbarian_raider', scale: 0.96 });
    scene.add(prisoner.root);
    const prisonerCtrl = createActorAnimController(prisoner, { phaseOffset: 0.7 });

    const examiner = buildArticulatedHumanoid({ archetype: 'praetorian', scale: 1.06 });
    scene.add(examiner.root);
    const examinerCtrl = createActorAnimController(examiner, { phaseOffset: 0.2 });
    enableRigShadows(prisoner.root);
    enableRigShadows(examiner.root);
    for (const c of cellRigs) enableRigShadows(c.rig.root);

    let seq: TortureSequenceState = createTortureSequenceState(performance.now());
    let raf = 0;
    let last = performance.now();
    let elapsed = 0;
    let cringeTimer = 0;
    let lastCaption = '';
    let lastBroken = false;
    let entered = false;
    let pulseAcc = 0;

    const render = (now: number) => {
      raf = requestAnimationFrame(render);
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      elapsed += dt;

      const seqNow = advanceTortureSequence(seq, now, cfg);
      const progress = seqNow.progress;

      // Restart if the sequence object was replaced (replay/technique change).
      if ((seq as unknown as { __key?: number }).__key !== sequenceKey) {
        seq = createTortureSequenceState(now);
        (seq as unknown as { __key?: number }).__key = sequenceKey;
      }

      // Torch flicker, dimmed for the Darkness technique.
      const torchScale = cfg.device === 'darkness' ? 0.25 : 1;
      for (const t of torches) t.intensity = (1.5 + Math.sin(elapsed * 7 + t.position.x) * 0.35) * torchScale;
      spot.intensity = 2.2 * cfg.lightBoost * (cfg.device === 'darkness' ? 0.4 : 1);
      spot.color.setHex(cfg.accentColor);
      spot.target.position.set(cfg.prisonerPos.x, 1.1, cfg.prisonerPos.z);

      // Stage devices.
      stage.update(dt, elapsed, progress, cfg, { isolateActiveDevice: true });

      if (progress >= 1) {
        prisonerCtrl.setState('defeat');
        if (!lastBroken) {
          lastBroken = true;
          setBroken(true);
          vfx.spawnShockwaveRing({
            position: new THREE.Vector3(cfg.prisonerPos.x, 0.4, cfg.prisonerPos.z),
            color: cfg.accentColor,
            maxRadius: 2.4,
          });
        }
      } else if (elapsed > 0.5) {
        prisonerCtrl.setState('idle');
      }

      // Examiner pulses at the technique cadence.
      pulseAcc += dt;
      if (progress < 1 && pulseAcc >= cfg.pulseInterval && elapsed > 1.2) {
        pulseAcc = 0;
        examinerCtrl.setState('attack', {
          variant: attackVariantForDevice(cfg.device),
          duration: reducedMotion ? 0.8 : 0.52,
        });
        prisonerCtrl.setState('hit', {
          hitColor: cfg.hitColor,
          duration: reducedMotion ? 0.45 : 0.36,
          returnTo: 'idle',
        });
        vfx.spawnHitBurst({
          position: new THREE.Vector3(cfg.prisonerPos.x, 1.35 + cfg.prisonerHeight * 0.4, cfg.prisonerPos.z + 0.3),
          color: cfg.hitColor,
          count: reducedMotion ? 8 : 16,
          speed: 1.8,
        });
      }

      // Ambient cell prisoners cringe on their own timer.
      cringeTimer += dt;
      if (cringeTimer > 2.4) {
        cringeTimer = 0;
        for (const c of cellRigs) c.ctrl.setState('hit', { hitColor: 0xff3a24 });
      }
      for (const c of cellRigs) c.ctrl.update(dt, elapsed, reducedMotion);

      prisonerCtrl.update(dt, elapsed, reducedMotion);
      examinerCtrl.update(dt, elapsed, reducedMotion);
      // Device posing AFTER the animator (it overwrites joints each frame).
      posePrisonerInRig(prisoner, cfg, { progress, wheelAngle: stage.wheelAngle, reducedMotion });
      poseExaminerAtDevice(examiner, cfg, elapsed, reducedMotion);
      dust.update(dt, elapsed);
      vfx.update(dt, reducedMotion);

      // Technique camera with a slow push-in.
      const shotPos = cameraForShot(cfg.camera, cfg.prisonerPos, elapsed, progress, reducedMotion);
      camera.position.lerp(shotPos.position, 1 - Math.exp(-dt * 2.2));
      camera.lookAt(shotPos.lookAt);
      renderer.render(scene, camera);

      const narration = techniqueNarration(cfg, progress);
      if (narration.caption !== lastCaption) {
        lastCaption = narration.caption;
        setCaption(narration.caption);
      }
      if (!entered && elapsed > 0.6) {
        entered = true;
        setReady(true);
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
      prisoner.dispose();
      examiner.dispose();
      for (const c of cellRigs) c.rig.dispose();
      stage.dispose();
      dust.dispose();
      vfx.dispose();
      disposeSceneResources(scene);
      renderer.dispose();
      if (renderer.domElement.parentElement === container) container.removeChild(renderer.domElement);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [techniqueId, prisonerIndex, sequenceKey, cfg]);

  return (
    <div className="fixed inset-0 z-[70] flex flex-col bg-[#050407]/95">
      <div className="flex items-center justify-between px-5 py-3 border-b border-[#3B322B]">
        <h2 className="font-display text-lg text-[#F08E8E]">Torture Dungeon — 3D</h2>
        <span className="font-mono-num text-xs text-[#C89B54]">
          {ready ? (broken ? 'CONFESSION EXTRACTED' : 'IN PRESSING') : 'ENTERING…'} · {technique.name}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2 px-4 py-2 border-b border-[#3B322B]">
        <label className="font-mono-num text-[11px] uppercase text-[#A39887]">
          Prisoner&nbsp;
          <select
            value={prisonerIndex}
            onChange={(e) => { setPrisonerIndex(Number(e.target.value)); setBroken(false); setSequenceKey((k) => k + 1); }}
            className="bg-[#0F0D12] border border-[#4A3E33] rounded px-2 py-1 text-xs text-[#EAE1D0]"
          >
            {prisonerNames.map((n, i) => (
              <option key={`${n}-${i}`} value={i}>{n}</option>
            ))}
          </select>
        </label>
        <label className="font-mono-num text-[11px] uppercase text-[#A39887]">
          Technique&nbsp;
          <select
            value={techniqueId}
            onChange={(e) => { setTechniqueId(e.target.value); setBroken(false); setSequenceKey((k) => k + 1); }}
            className="bg-[#0F0D12] border border-[#4A3E33] rounded px-2 py-1 text-xs text-[#EAE1D0]"
          >
            {options.map((o) => (
              <option key={o.id} value={o.id} disabled={!o.available}>
                {o.name}{o.available ? '' : ' (office required)'}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          onClick={replay}
          className="ml-auto px-3 py-1.5 rounded border border-[#6E487D] bg-[#1D1624] text-[#E6C7F5] text-[10px] font-display uppercase hover:border-[#B778D6]"
        >
          Replay
        </button>
      </div>

      <div className="relative flex-1 min-h-[340px]">
        <div ref={containerRef} className="absolute inset-0" />
        <CinematicOverlay intensity={0.7} />
        <div className="absolute top-3 left-1/2 -translate-x-1/2 pointer-events-none max-w-[92%]">
          <div className="bg-[#0B0A0C]/85 border border-[#3B322B] rounded px-3 py-1 font-mono-num text-[11px] text-[#C6BAA6] text-center">
            {prisonerName} · {technique.name}
            <span className="text-[#F08E8E]"> — {caption || cfg.caption}</span>
          </div>
        </div>
        {broken && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="bg-[#0B0A0C]/92 border-2 border-[#8C3B3B] rounded-lg px-8 py-5 text-center shadow-[0_0_60px_rgba(184,50,50,0.4)]">
              <div className="font-mono-num text-[11px] uppercase tracking-[0.3em] text-[#F08E8E]">Confession Extracted</div>
              <div className="font-display text-2xl font-bold text-[#F5DBA0] mt-1">{prisonerName}</div>
              <div className="font-mono-num text-sm text-[#7CE0C9] mt-1">broke under {technique.name}{technique.coercive ? ' (coercive)' : ' (clean)'}</div>
            </div>
          </div>
        )}
      </div>

      <div className="px-4 py-2 border-t border-[#3B322B] flex items-center gap-3">
        <p className="font-mono-num text-[11px] text-[#A39887] flex-1">{technique.description}</p>
        <p className="font-mono-num text-[11px] text-[#C89B54]">ethical cost −{technique.ethicalCost} · {technique.coercive ? 'coercive' : 'clean'}</p>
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
