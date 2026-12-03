import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  ActorAnimController,
  ArticulatedActorRig,
  CombatVfxManager,
  HumanoidArchetype,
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
import { simulateTournament } from '../game/arenaTournamentEngine';
import { arenaCommentary } from '../game/imperatorTemperament';
import type { ArenaCategory, ArenaFighterKind, ArenaTournament } from '../game/types';

export interface ArenaTournament3DProps {
  tournament: ArenaTournament;
  ethicalScore: number;
  imperatorWickedness: number;
  playerBeastColors: { furColor: number; bardingColor: number; eyeColor: number } | null;
  /** Commit the result (resolveTournament) once the playback reaches its end. */
  onResolve: () => void;
  onClose: () => void;
}

const FIGHTER_ARCHETYPE: Record<Exclude<ArenaFighterKind, 'beast' | 'hybrid'>, HumanoidArchetype> = {
  child: 'heir',
  spouse: 'spouse',
  slave: 'barbarian_raider',
};

function buildFighterRig(
  kind: ArenaFighterKind,
  isPlayer: boolean,
  playerBeastColors: { furColor: number; bardingColor: number; eyeColor: number } | null
): ArticulatedActorRig {
  if (kind === 'beast' || kind === 'hybrid') {
    const colors = isPlayer
      ? playerBeastColors ?? { furColor: 0x9a7040, bardingColor: 0xd4a44a, eyeColor: 0xff9442 }
      : { furColor: 0x6a3030, bardingColor: 0x3a2430, eyeColor: 0xff4438 };
    return buildArticulatedBeast(colors);
  }
  const archetype = FIGHTER_ARCHETYPE[kind];
  return buildArticulatedHumanoid({
    archetype,
    ...(isPlayer ? {} : { armorColor: 0xb05a4a, cloakColor: 0x3a2020 }),
  });
}

interface BoutSceneProps {
  roundLabel: string;
  playerName: string;
  opponentName: string;
  playerKind: ArenaFighterKind;
  opponentKind: ArenaFighterKind;
  playerPower: number;
  opponentPower: number;
  category: ArenaCategory;
  wickedness: number;
  monstrous: boolean;
  comical: boolean;
  playerBeastColors: { furColor: number; bardingColor: number; eyeColor: number } | null;
  winner: 'player' | 'enemy';
  imperatorPresent: boolean;
  onDone: () => void;
}

const BoutScene: React.FC<BoutSceneProps> = ({
  roundLabel,
  playerName,
  opponentName,
  playerKind,
  opponentKind,
  playerPower,
  opponentPower,
  category,
  wickedness,
  monstrous,
  comical,
  playerBeastColors,
  winner,
  imperatorPresent,
  onDone,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [phase, setPhase] = useState<'charging' | 'clash' | 'result'>('charging');
  const doneRef = useRef(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b0a0c);
    scene.fog = new THREE.Fog(0x0b0a0c, 16, 40);

    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    camera.position.set(0, 7, 11);
    camera.lookAt(0, 1, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    configureCinematicRenderer(renderer, { exposure: 1.15 });
    container.appendChild(renderer.domElement);

    const hemi = new THREE.HemisphereLight(0xffffff, 0x1a1620, 1.1);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xfff2d8, 2.2);
    key.position.set(6, 12, 8);
    shadowizeLight(key, { size: 2048 });
    scene.add(key);
    const dust = addDustMotes(scene, { count: 360, color: 0xffd8a0, spread: 24, height: 7, size: 0.05 });
    const rim = new THREE.DirectionalLight(0xb83232, 0.9);
    rim.position.set(-6, 4, -6);
    scene.add(rim);

    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(10, 48),
      new THREE.MeshStandardMaterial({ color: 0x1a1216, roughness: 0.95 })
    );
    floor.rotation.x = -Math.PI / 2;
    enableFloorShadows(floor);
    scene.add(floor);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(10, 0.12, 8, 64),
      new THREE.MeshBasicMaterial({ color: 0x5a1a22 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.02;
    scene.add(ring);

    // The crowd and the Imperator's box.
    const crowdGroup = new THREE.Group();
    const platform = new THREE.Mesh(
      new THREE.TorusGeometry(12.6, 0.7, 8, 72),
      new THREE.MeshStandardMaterial({ color: 0x241a18, roughness: 0.95 })
    );
    platform.rotation.x = -Math.PI / 2;
    platform.position.y = 0.45;
    crowdGroup.add(platform);
    const crowdGeo = new THREE.BoxGeometry(0.42, 0.9, 0.3);
    const crowdMat = new THREE.MeshStandardMaterial({ color: 0x1c1722, roughness: 0.9 });
    for (let i = 0; i < 56; i++) {
      const theta = (i / 56) * Math.PI * 2;
      const h = 0.55 + (((i * 37) % 100) / 100) * 0.75;
      const member = new THREE.Mesh(crowdGeo, crowdMat);
      member.position.set(Math.cos(theta) * 12.5, h / 2 + 0.55, Math.sin(theta) * 12.5);
      member.lookAt(0, member.position.y, 0);
      crowdGroup.add(member);
    }
    if (imperatorPresent) {
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(1.9, 1.2, 1.2),
        new THREE.MeshStandardMaterial({ color: 0x8a6a2a, roughness: 0.45, metalness: 0.6, emissive: 0x2a1c05, emissiveIntensity: 0.7 })
      );
      box.position.set(0, 1.9, -13.2);
      crowdGroup.add(box);
      const banner = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 2.6, 0.12),
        new THREE.MeshStandardMaterial({ color: 0xd4a44a, emissive: 0x5a3a10, emissiveIntensity: 0.8 })
      );
      banner.position.set(0, 3.0, -13.2);
      crowdGroup.add(banner);
    }
    scene.add(crowdGroup);

    const vfx = new CombatVfxManager(scene);

    const playerRig = buildFighterRig(playerKind, true, playerBeastColors);
    playerRig.root.position.set(-4, 0, 0);
    playerRig.root.rotation.y = Math.PI / 2;
    scene.add(playerRig.root);
    const playerCtrl: ActorAnimController = createActorAnimController(playerRig, { phaseOffset: 0.1 });

    const enemyRig = buildFighterRig(opponentKind, false, null);
    enemyRig.root.position.set(4, 0, 0);
    enemyRig.root.rotation.y = -Math.PI / 2;
    scene.add(enemyRig.root);
    const enemyCtrl: ActorAnimController = createActorAnimController(enemyRig, { phaseOffset: 0.5 });
    enableRigShadows(playerRig.root);
    enableRigShadows(enemyRig.root);

    let raf = 0;
    let last = performance.now();
    let started = false;
    let clashTimer = 0;
    const clock = { e: 0 };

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
      if (clock.e > 1.2) {
        playerRig.root.position.x = THREE.MathUtils.lerp(playerRig.root.position.x, -1.4, dt * 3);
        enemyRig.root.position.x = THREE.MathUtils.lerp(enemyRig.root.position.x, 1.4, dt * 3);
        clashTimer += dt;
        if (clashTimer > 0.4) {
          clashTimer = 0;
          playerCtrl.setState('attack');
          enemyCtrl.setState('attack');
          const mid = new THREE.Vector3(0, 1.2, 0);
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
      }
      if (clock.e > 5.0 && !doneRef.current) {
        doneRef.current = true;
        onDone();
      }

      playerCtrl.update(dt, clock.e, false);
      enemyCtrl.update(dt, clock.e, false);
      dust.update(dt, 0);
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
      crowdGroup.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (mesh.isMesh) {
          mesh.geometry?.dispose();
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          mats.forEach((m) => m?.dispose());
        }
      });
      dust.dispose();
      vfx.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === container) container.removeChild(renderer.domElement);
    };
  }, [playerKind, opponentKind, winner, imperatorPresent, playerBeastColors, onDone]);

  const playerWins = winner === 'player';
  const commentary = arenaCommentary({
    phase: phase === 'charging' ? 'charge' : phase === 'clash' ? 'clash' : 'result',
    playerPower,
    opponentPower,
    playerWon: playerWins,
    category,
    imperatorPresent,
    wickedness,
    monstrous,
    comical,
  });
  return (
    <div className="relative flex-1 min-h-[360px]">
      <div ref={containerRef} data-testid="arena-tournament-canvas" className="absolute inset-0" />
      <CinematicOverlay intensity={0.6} />
      <div className="absolute top-3 left-1/2 -translate-x-1/2 pointer-events-none">
        <div className="bg-[#0B0A0C]/85 border border-[#3B322B] rounded px-3 py-1 font-mono-num text-[11px] text-[#C6BAA6]">
          <span className="text-[#C89B54] uppercase">{roundLabel}</span> · {playerName}{' '}
          <span className="text-[#C89B54]">vs</span> {opponentName}
        </div>
      </div>
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 w-[min(92%,640px)] pointer-events-none space-y-1.5">
        <div className="bg-[#0B0A0C]/85 border border-[#3B322B] rounded px-3 py-1.5 text-[11px] text-[#C6BAA6]">
          <span className="font-mono-num text-[10px] uppercase tracking-wider text-[#C89B54] mr-1.5">Crowd</span>
          {commentary.crowd}
        </div>
        {commentary.imperator && (
          <div className="bg-[#0B0A0C]/85 border border-[#D4A44A] rounded px-3 py-1.5 text-[11px] text-[#F5DBA0]">
            <span className="font-mono-num text-[10px] uppercase tracking-wider text-[#C89B54] mr-1.5">Imperator</span>
            {commentary.imperator}
          </div>
        )}
      </div>
      {phase === 'result' && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="bg-[#0B0A0C]/92 border-2 border-[#D4A44A] rounded-lg px-8 py-5 text-center shadow-[0_0_60px_rgba(212,164,74,0.4)]">
            <div className="font-mono-num text-[11px] uppercase tracking-[0.3em] text-[#C89B54]">{roundLabel}</div>
            <div className="font-display text-2xl font-bold text-[#F5DBA0] mt-1">
              {playerWins ? playerName : opponentName}
            </div>
            <div className="font-mono-num text-sm text-[#7CE0C9] mt-1">{playerWins ? 'Victory' : 'Defeated'}</div>
          </div>
        </div>
      )}
    </div>
  );
};

export const ArenaTournament3D: React.FC<ArenaTournament3DProps> = ({
  tournament,
  ethicalScore,
  imperatorWickedness,
  playerBeastColors,
  onResolve,
  onClose,
}) => {
  const simulated = useMemo(() => simulateTournament(tournament, ethicalScore), [tournament, ethicalScore]);
  const [boutIndex, setBoutIndex] = useState(0);
  const [phase, setPhase] = useState<'fighting' | 'final'>('fighting');
  const committedRef = useRef(false);

  const commit = () => {
    if (committedRef.current) return;
    committedRef.current = true;
    onResolve();
  };

  const finish = () => {
    commit();
    setPhase('final');
  };

  const playerKind = tournament.playerFighter.kind;
  const opponentKind: ArenaFighterKind = tournament.lethal ? 'beast' : playerKind;
  const playerWonOverall = simulated.winnerName === tournament.playerFighter.name;
  const playerTags = tournament.playerFighter.spectacleTags;
  const bouts = simulated.rounds;
  const current = bouts[boutIndex];
  const hasNext = boutIndex < bouts.length - 1;

  return (
    <div className="fixed inset-0 z-[60] flex flex-col bg-[#050407]/95">
      <div className="flex items-center justify-between px-5 py-3 border-b border-[#3B322B]">
        <div>
          <h2 className="font-display text-lg text-[#F5DBA0]">{tournament.title}</h2>
          <div className="font-mono-num text-[10px] uppercase text-[#C89B54]">
            Amphitheatrum Atlantidis{tournament.imperatorPresent ? ' · Imperator present' : ''}
          </div>
        </div>
        {phase === 'fighting' && (
          <button
            type="button"
            onClick={finish}
            className="px-4 py-2 rounded bg-[#D4A44A] hover:bg-[#E4B860] text-[#0D0B0E] font-display font-bold text-xs uppercase tracking-wider"
          >
            Skip to End
          </button>
        )}
      </div>

      {phase === 'fighting' && current ? (
        <BoutScene
          key={boutIndex}
          roundLabel={boutIndex === 0 ? 'Semifinal' : 'Final'}
          playerName={current.playerName}
          opponentName={current.opponentName}
          playerKind={playerKind}
          opponentKind={opponentKind}
          playerPower={current.playerPower}
          opponentPower={current.opponentPower}
          category={tournament.category}
          wickedness={imperatorWickedness}
          monstrous={playerTags.includes('monstrous')}
          comical={playerTags.includes('comical')}
          playerBeastColors={playerBeastColors}
          winner={current.playerWon ? 'player' : 'enemy'}
          imperatorPresent={tournament.imperatorPresent}
          onDone={() => {
            if (hasNext) setBoutIndex((i) => i + 1);
            else finish();
          }}
        />
      ) : (
        <div className="relative flex-1 min-h-[360px] flex items-center justify-center">
          <div className="bg-[#0B0A0C]/92 border-2 border-[#D4A44A] rounded-lg px-10 py-8 text-center shadow-[0_0_80px_rgba(212,164,74,0.45)] max-w-md">
            <div className="font-mono-num text-[11px] uppercase tracking-[0.3em] text-[#C89B54]">
              {playerWonOverall ? 'Champion of the Arena' : 'The Crowd Is Sated'}
            </div>
            <div className="font-display text-2xl font-bold text-[#F5DBA0] mt-2">{simulated.winnerName}</div>
            <div className="font-mono-num text-sm text-[#7CE0C9] mt-1">Prize +{simulated.prizePaid} DA</div>
            <div className="font-mono-num text-xs text-[#C6BAA6] mt-1">Spectacle {simulated.spectacle}/100</div>
            {tournament.imperatorPresent && (
              <div className="font-mono-num text-[10px] uppercase text-[#C89B54] mt-2">The Imperator watched</div>
            )}
          </div>
        </div>
      )}

      {phase === 'final' && (
        <div className="p-4 flex justify-center border-t border-[#3B322B]">
          <button
            type="button"
            onClick={onClose}
            className="px-8 py-2.5 rounded bg-[#D4A44A] hover:bg-[#E4B860] text-[#0D0B0E] font-display font-bold text-xs uppercase tracking-[0.2em]"
          >
            Return to the Arena
          </button>
        </div>
      )}
    </div>
  );
};
