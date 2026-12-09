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

export interface Vetting3DProps {
  vettingAgentName: string;
  playerName: string;
  question: string;
  pillar: string;
  onClose: () => void;
}

/**
 * The Trial of Spirit, visualised: Examinator-III presides from a gilded dais
 * while the aspirant stands before the Lex. A hologram of the current inquiry
 * hangs between them, and the agent presses the question home. Purely a
 * visualisation — the verdict stays with the deterministic engine.
 */
export const Vetting3D: React.FC<Vetting3DProps> = ({
  vettingAgentName,
  playerName,
  question,
  pillar,
  onClose,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [phase, setPhase] = useState<'opening' | 'pressing' | 'answered'>('opening');

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x080a12);
    scene.fog = new THREE.Fog(0x080a12, 10, 30);

    const camera = new THREE.PerspectiveCamera(46, 1, 0.1, 100);
    camera.position.set(0, 3.6, 8.6);
    camera.lookAt(0, 1.3, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    configureCinematicRenderer(renderer, { exposure: 1.12 });
    container.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0x9ab4d6, 0x0a0a12, 0.7));
    const key = new THREE.SpotLight(0xffe6c4, 3.2, 22, Math.PI / 5, 0.5, 1.5);
    key.position.set(3, 8, 5);
    key.target.position.set(0, 1, 0);
    key.castShadow = true;
    shadowizeLight(key, { size: 1024 });
    scene.add(key);
    scene.add(key.target);
    const cyan = new THREE.PointLight(0x3ee8d2, 1.8, 14, 1.8);
    cyan.position.set(-5, 4, 2);
    scene.add(cyan);
    const torch = new THREE.PointLight(0xd4a44a, 2.2, 14, 1.8);
    torch.position.set(4, 3, -2);
    scene.add(torch);
    const dust = addDustMotes(scene, { count: 300, color: 0xffd8a0, spread: 18, height: 6, size: 0.04 });

    // Marble floor with a gold roundel.
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(26, 26),
      new THREE.MeshStandardMaterial({ color: 0x1a1620, roughness: 0.92 })
    );
    floor.rotation.x = -Math.PI / 2;
    enableFloorShadows(floor);
    scene.add(floor);
    const roundel = new THREE.Mesh(
      new THREE.TorusGeometry(3.4, 0.06, 8, 72),
      new THREE.MeshBasicMaterial({ color: 0xd4a44a, transparent: true, opacity: 0.7 })
    );
    roundel.rotation.x = -Math.PI / 2;
    roundel.position.y = 0.02;
    scene.add(roundel);
    const innerRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.2, 0.02, 6, 72),
      new THREE.MeshBasicMaterial({ color: 0x3ee8d2, transparent: true, opacity: 0.5 })
    );
    innerRing.rotation.x = -Math.PI / 2;
    innerRing.position.y = 0.03;
    scene.add(innerRing);

    // Columns framing the chamber.
    const columnMat = new THREE.MeshStandardMaterial({ color: 0x2a2330, roughness: 0.85 });
    const capitalMat = new THREE.MeshStandardMaterial({ color: 0xd4a44a, metalness: 0.8, roughness: 0.3, emissive: 0x2a1c05, emissiveIntensity: 0.5 });
    for (const side of [-1, 1]) {
      for (let i = -1; i <= 1; i += 1) {
        const column = new THREE.Group();
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 5.2, 10), columnMat);
        shaft.position.y = 2.6;
        const capital = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.2, 0.66), capitalMat);
        capital.position.y = 5.3;
        column.add(shaft, capital);
        column.position.set(side * 6.4, 0, i * 5.2 - 1);
        scene.add(column);
      }
    }
    const lintel = new THREE.Mesh(
      new THREE.BoxGeometry(13, 0.18, 0.4),
      capitalMat
    );
    lintel.position.set(0, 5.5, -1);
    scene.add(lintel);

    // Vetting dais for the agent.
    const dais = new THREE.Mesh(
      new THREE.CylinderGeometry(1.3, 1.6, 0.5, 8),
      new THREE.MeshStandardMaterial({ color: 0x2a2118, roughness: 0.85 })
    );
    dais.position.set(-2.4, 0.25, -0.2);
    scene.add(dais);
    const pulpit = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.9, 0.5),
      new THREE.MeshStandardMaterial({ color: 0x3a2a1c, roughness: 0.7 })
    );
    pulpit.position.set(-2.4, 0.95, 0.7);
    scene.add(pulpit);

    // Player's stool.
    const stool = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 0.65, 0.5, 10),
      new THREE.MeshStandardMaterial({ color: 0x1c1720, roughness: 0.9 })
    );
    stool.position.set(2.4, 0.25, -0.2);
    scene.add(stool);

    const vfx = new CombatVfxManager(scene);

    // The vetting agent (Examinator-III) and the aspirant.
    const examiner = buildArticulatedHumanoid({ archetype: 'praetorian', scale: 1.08 });
    examiner.root.position.set(-2.4, 0.5, -0.2);
    examiner.root.rotation.y = Math.PI / 2.6;
    scene.add(examiner.root);
    const examinerCtrl: ActorAnimController = createActorAnimController(examiner, { phaseOffset: 0.2 });

    const player = buildArticulatedHumanoid({ archetype: 'citizen', scale: 0.98 });
    player.root.position.set(2.4, 0.5, -0.2);
    player.root.rotation.y = -Math.PI / 2.6;
    scene.add(player.root);
    const playerCtrl: ActorAnimController = createActorAnimController(player, { phaseOffset: 0.7 });
    enableRigShadows(examiner.root);
    enableRigShadows(player.root);

    // Rotating hologram of the Lex between them.
    const holo = new THREE.Group();
    const holoRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.55, 0.03, 8, 48),
      new THREE.MeshBasicMaterial({ color: 0x3ee8d2, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending })
    );
    const holoCore = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.2, 0),
      new THREE.MeshBasicMaterial({ color: 0xd4a44a, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending })
    );
    holo.add(holoRing, holoCore);
    holo.position.set(0, 2.2, -0.2);
    scene.add(holo);

    let raf = 0;
    let last = performance.now();
    let elapsed = 0;
    let pressTimer = 0;
    let answeredSet = false;

    const render = (now: number) => {
      raf = requestAnimationFrame(render);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      elapsed += dt;

      holo.rotation.y += dt * 0.9;
      holo.position.y = 2.2 + Math.sin(elapsed * 1.4) * 0.08;

      if (elapsed > 0.6) {
        examinerCtrl.setState('move');
        playerCtrl.setState('idle');
        setPhase((p) => (p === 'opening' ? 'pressing' : p));
      }
      if (elapsed > 1.8) {
        pressTimer += dt;
        if (pressTimer > 0.9) {
          pressTimer = 0;
          examinerCtrl.setState('attack');
          playerCtrl.setState('hit', { hitColor: 0x3ee8d2 });
          vfx.spawnHitBurst({ position: new THREE.Vector3(0, 1.4, 0), color: 0x3ee8d2 });
        }
      }
      if (elapsed > 5.2) {
        examinerCtrl.setState('idle');
        playerCtrl.setState('idle');
        if (!answeredSet) {
          answeredSet = true;
          setPhase('answered');
        }
      }

      examinerCtrl.update(dt, elapsed, false);
      playerCtrl.update(dt, elapsed, false);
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
      player.dispose();
      dust.dispose();
      vfx.dispose();
      disposeSceneResources(scene);
      renderer.dispose();
      if (renderer.domElement.parentElement === container) container.removeChild(renderer.domElement);
    };
  }, []);

  return (
    <div className="fixed inset-0 z-[70] flex flex-col bg-[#05060a]/95" role="dialog" aria-modal="true">
      <div className="flex items-center justify-between px-5 py-3 border-b border-[#3B322B]">
        <div>
          <h2 className="font-display text-lg text-[#F5DBA0]">Trial of Spirit — §9999.9999</h2>
          <p className="font-mono-num text-[10px] uppercase tracking-wider text-[#3EE8D2]">
            {vettingAgentName} presiding · {pillar}
          </p>
        </div>
        <span className="font-mono-num text-[11px] text-[#C89B54]">
          {phase === 'answered' ? 'ANSWERED' : phase === 'pressing' ? 'IN PRESSING' : 'OPENING'}
        </span>
      </div>

      <div className="relative flex-1 min-h-[360px]">
        <div ref={containerRef} className="absolute inset-0" data-testid="vetting-3d-canvas" />
        <CinematicOverlay intensity={0.55} />
        <div className="absolute top-3 left-1/2 -translate-x-1/2 pointer-events-none max-w-2xl w-full px-4">
          <div className="bg-[#0B0A0C]/85 border border-[#3B322B] rounded px-3 py-1.5 font-mono-num text-[11px] text-[#C6BAA6] text-center">
            {vettingAgentName} <span className="text-[#C89B54]">→</span> {playerName}
          </div>
        </div>
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 pointer-events-none max-w-2xl w-full px-4">
          <div className="bg-[#0B0A0C]/90 border border-[#3EE8D2]/40 rounded-lg px-4 py-3 shadow-[0_0_40px_rgba(62,232,210,0.15)]">
            <div className="font-mono-num text-[9px] uppercase tracking-[0.22em] text-[#3EE8D2]">{pillar}</div>
            <p className="font-display text-sm text-[#F5DBA0] mt-1 leading-relaxed">{question}</p>
          </div>
        </div>
      </div>

      <div className="p-4 flex justify-center border-t border-[#3B322B]">
        <button
          type="button"
          onClick={onClose}
          className="px-8 py-2.5 rounded bg-[#D4A44A] hover:bg-[#E5B85C] text-[#0D0B0E] font-display font-bold text-xs uppercase tracking-[0.2em]"
        >
          Return to the Trial
        </button>
      </div>
    </div>
  );
};
