import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  ActorAnimController,
  CombatVfxManager,
  buildArticulatedBeast,
  configureCinematicRenderer,
  createActorAnimController,
  detectSoftwareWebGL,
  enableRigShadows,
} from './scene3d';
import { ARENA_BACKGROUND, ARENA_CAMERA, buildArenaStage, disposeArenaStage } from './arenaStage';
import { CinematicOverlay } from './CinematicOverlay';

export interface BeastArenaBoutProps {
  playerBeastName: string;
  playerColors: { furColor: number; bardingColor: number; eyeColor: number };
  enemyName: string;
  winner: 'player' | 'enemy';
  prize: number;
  imperatorPresent?: boolean;
  onClose: () => void;
}

/**
 * A short, fully animated 3D beast-vs-beast arena bout. Two articulated beasts
 * charge, trade blows with VFX, and the loser collapses — purely a visualization
 * of the deterministic bout result passed in.
 */
export const BeastArenaBout3D: React.FC<BeastArenaBoutProps> = ({
  playerBeastName,
  playerColors,
  enemyName,
  winner,
  prize,
  imperatorPresent = false,
  onClose,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [phase, setPhase] = useState<'charging' | 'clash' | 'result'>('charging');

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(ARENA_BACKGROUND);
    scene.fog = new THREE.Fog(ARENA_BACKGROUND, 9, 26);

    const camera = new THREE.PerspectiveCamera(ARENA_CAMERA.fov, 1, 0.1, 100);
    camera.position.copy(ARENA_CAMERA.position);
    camera.lookAt(ARENA_CAMERA.lookAt);

    const isSoftwareGl = detectSoftwareWebGL();
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    });
    configureCinematicRenderer(renderer, { exposure: 1.22, shadows: !isSoftwareGl, pixelRatioCap: isSoftwareGl ? 1 : 2 });
    container.appendChild(renderer.domElement);

    const stage = buildArenaStage(scene, { imperatorPresent });

    const vfx = new CombatVfxManager(scene);

    const playerRig = buildArticulatedBeast({ furColor: playerColors.furColor, bardingColor: playerColors.bardingColor, eyeColor: playerColors.eyeColor, scale: 2.0 });
    playerRig.root.position.set(-3, 0, 0);
    playerRig.root.rotation.y = Math.PI / 2;
    scene.add(playerRig.root);
    const playerCtrl: ActorAnimController = createActorAnimController(playerRig, { phaseOffset: 0.1 });

    const enemyRig = buildArticulatedBeast({ furColor: 0x6a3030, bardingColor: 0x3a2430, eyeColor: 0xff4438, scale: 2.0 });
    enemyRig.root.position.set(3, 0, 0);
    enemyRig.root.rotation.y = -Math.PI / 2;
    scene.add(enemyRig.root);
    const enemyCtrl: ActorAnimController = createActorAnimController(enemyRig, { phaseOffset: 0.5 });
    enableRigShadows(playerRig.root);
    enableRigShadows(enemyRig.root);

    let raf = 0;
    let last = performance.now();
    let started = false;
    let clashTimer = 0;
    let resultFx = false;
    const clock = { e: 0 };
    const cameraBase = ARENA_CAMERA.position.clone();

    const render = (now: number) => {
      raf = requestAnimationFrame(render);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      clock.e += dt;

      if (!started && clock.e > 0.4) {
        started = true;
        playerCtrl.setState('move');
        enemyCtrl.setState('move');
      }
      // Charge inward for ~1.2s, then clash.
      if (clock.e > 1.2) {
        playerRig.root.position.x = THREE.MathUtils.lerp(playerRig.root.position.x, -1.2, dt * 3);
        enemyRig.root.position.x = THREE.MathUtils.lerp(enemyRig.root.position.x, 1.2, dt * 3);
        clashTimer += dt;
        if (clashTimer > 0.4) {
          clashTimer = 0;
          playerCtrl.setState('attack');
          enemyCtrl.setState('attack');
          const mid = new THREE.Vector3(0, 1.5, 0);
          vfx.spawnHitBurst({ position: mid.clone().add(new THREE.Vector3(-0.3, 0, 0)), color: 0xff7b32 });
          vfx.spawnHitBurst({ position: mid.clone().add(new THREE.Vector3(0.3, 0, 0)), color: 0xff4438 });
          setPhase('clash');
        }
      }

      const winnerCtrl = winner === 'player' ? playerCtrl : enemyCtrl;
      const loserCtrl = winner === 'player' ? enemyCtrl : playerCtrl;
      const loserRig = winner === 'player' ? enemyRig : playerRig;

      if (clock.e > 3.6) {
        winnerCtrl.setState('attack');
        loserCtrl.setState('defeat');
        loserRig.root.rotation.z = THREE.MathUtils.lerp(loserRig.root.rotation.z, Math.PI / 2.4, dt * 2);
        setPhase('result');
        if (!resultFx) {
          resultFx = true;
          vfx.spawnShockwaveRing({ position: new THREE.Vector3(0, 0.08, 0), color: 0xd4a44a, maxRadius: 5.2, duration: 0.9 });
          vfx.spawnHitBurst({ position: new THREE.Vector3(0, 1.8, 0), color: 0xffd27a });
          vfx.spawnFloatingCallout({
            position: new THREE.Vector3(0, 2.6, 0),
            text: winner === 'player' ? 'VENATIO WON' : 'VENATIO LOST',
            color: winner === 'player' ? '#F5DBA0' : '#F08E8E',
            duration: 1.4,
            riseDistance: 0.5,
            scale: 1.3,
          });
        }
      }

      playerCtrl.update(dt, clock.e, false);
      enemyCtrl.update(dt, clock.e, false);
      stage.update(dt, clock.e);
      const shake = clock.e > 1.2 && clock.e < 3.6 ? Math.sin(clock.e * 47) * 0.018 : 0;
      camera.position.x = cameraBase.x + Math.sin(clock.e * 0.32) * 0.45 + shake;
      camera.position.y = cameraBase.y + Math.sin(clock.e * 0.5) * 0.12;
      camera.position.z = cameraBase.z + Math.cos(clock.e * 0.28) * 0.18;
      camera.lookAt(0, 1.15, 0);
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
      playerRig.dispose();
      enemyRig.dispose();
      disposeArenaStage(stage);
      vfx.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === container) container.removeChild(renderer.domElement);
    };
  }, [playerColors, winner, imperatorPresent]);

  const playerWins = winner === 'player';
  return (
    <div className="fixed inset-0 z-[60] flex flex-col bg-[#050407]/95">
      <div className="flex items-center justify-between px-5 py-3 border-b border-[#3B322B]">
        <h2 className="font-display text-lg text-[#F5DBA0]">Amphitheatrum Beast Bout</h2>
        <span className="font-mono-num text-xs text-[#C89B54]">
          {phase === 'result' ? 'LUDUS COMPLETE' : 'VENATIO'}
          {imperatorPresent ? ' · IMPERATOR PRESENT' : ''}
        </span>
      </div>
      <div className="relative flex-1 min-h-[360px]">
        <div ref={containerRef} className="absolute inset-0" />
        <CinematicOverlay intensity={0.6} />
        <div className="absolute top-3 left-1/2 -translate-x-1/2 pointer-events-none">
          <div className="bg-[#0B0A0C]/85 border border-[#3B322B] rounded px-3 py-1 font-mono-num text-[11px] text-[#C6BAA6]">
            {playerBeastName} <span className="text-[#C89B54]">vs</span> {enemyName}
          </div>
        </div>
        {phase === 'result' && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="bg-[#0B0A0C]/92 border-2 border-[#D4A44A] rounded-lg px-8 py-5 text-center shadow-[0_0_60px_rgba(212,164,74,0.4)]">
              <div className="font-mono-num text-[11px] uppercase tracking-[0.3em] text-[#C89B54]">Victory</div>
              <div className="font-display text-2xl font-bold text-[#F5DBA0] mt-1">
                {playerWins ? playerBeastName : enemyName}
              </div>
              <div className="font-mono-num text-sm text-[#7CE0C9] mt-1">
                {playerWins ? `+${prize} DA prize` : 'Defeated'}
              </div>
            </div>
          </div>
        )}
      </div>
      <div className="p-4 flex justify-center border-t border-[#3B322B]">
        <button
          type="button"
          onClick={onClose}
          disabled={phase !== 'result'}
          className="px-8 py-2.5 rounded bg-[#D4A44A] hover:bg-[#E4B860] text-[#0D0B0E] font-display font-bold text-xs uppercase tracking-[0.2em] disabled:opacity-40"
        >
          {phase === 'result' ? 'Return to the Menagerie' : 'The beasts fight…'}
        </button>
      </div>
    </div>
  );
};
