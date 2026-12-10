import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  ActorAnimController,
  ArticulatedActorRig,
  CombatVfxManager,
  HumanoidArchetype,
  buildArticulatedBeast,
  buildArticulatedHumanoid,
  configureCinematicRenderer,
  createActorAnimController,
  detectSoftwareWebGL,
  enableRigShadows,
} from './scene3d';
import { ARENA_BACKGROUND, ARENA_CAMERA, buildArenaStage, disposeArenaStage } from './arenaStage';
import { CinematicOverlay } from './CinematicOverlay';
import { simulateTournament } from '../game/arenaTournamentEngine';
import { arenaCommentary } from '../game/imperatorTemperament';
import type { ArenaCategory, ArenaFighterKind, ArenaTournament } from '../game/types';

export interface ArenaTournament3DProps {
  tournament: ArenaTournament;
  ethicalScore: number;
  imperatorWickedness: number;
  playerBeastColors: { furColor: number; bardingColor: number; eyeColor: number } | null;
  /** Commit the resolved card once; the settled tournament returns through props. */
  onResolve: () => void;
  onClose: () => void;
}

const FIGHTER_ARCHETYPE: Record<Exclude<ArenaFighterKind, 'beast' | 'hybrid'>, HumanoidArchetype> = {
  child: 'heir',
  spouse: 'spouse',
  slave: 'barbarian_raider',
  asylum: 'barbarian_raider',
  prisoner: 'barbarian_raider',
  unterkind: 'heir',
};

/** Arena scale per fighter kind — the sand favours visible, dramatic fighters. */
const FIGHTER_SCALE: Record<ArenaFighterKind, number> = {
  beast: 2.0,
  hybrid: 2.0,
  child: 0.95,
  spouse: 1.12,
  slave: 1.12,
  asylum: 1.0,
  prisoner: 1.08,
  unterkind: 0.85,
};

/**
 * Humiliation props for the humanoid rigs: a diaper, an oversized pacifier,
 * and — for the pram card — a gilded pram. They are deliberately absurd
 * low-poly props so the satire reads at a glance from the arena camera.
 */
function addHumiliationProps(rig: ArticulatedActorRig, pram: boolean): void {
  if (rig.kind !== 'humanoid') return;
  const s = rig.scale;
  const cloth = new THREE.MeshStandardMaterial({ color: 0xf3efe2, roughness: 0.9 });
  const gilt = new THREE.MeshStandardMaterial({ color: 0xd4a44a, roughness: 0.35, metalness: 0.8, emissive: 0x2a1c05, emissiveIntensity: 0.45 });

  const diaper = new THREE.Mesh(new THREE.BoxGeometry(0.26 * s, 0.18 * s, 0.22 * s), cloth);
  diaper.position.set(0, -0.04 * s, 0.09 * s);
  rig.parts.pelvis.add(diaper);

  const pacifier = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.06 * s, 0.014 * s, 6, 16), gilt);
  const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.055 * s, 0.055 * s, 0.018 * s, 12), cloth);
  shield.rotation.x = Math.PI / 2;
  const teat = new THREE.Mesh(new THREE.CylinderGeometry(0.018 * s, 0.025 * s, 0.055 * s, 8), cloth);
  teat.rotation.x = Math.PI / 2;
  teat.position.z = -0.04 * s;
  pacifier.add(ring, shield, teat);
  pacifier.position.set(0.15 * s, 0.06 * s, 0.24 * s);
  pacifier.rotation.y = -0.35;
  rig.parts.head.add(pacifier);

  if (!pram) return;
  const pramGroup = new THREE.Group();
  pramGroup.name = 'gilded_pram';
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.15 * s, 0.3 * s, 0.68 * s), gilt);
  body.position.set(0, 0.35 * s, 0.04 * s);
  const blanket = new THREE.Mesh(new THREE.BoxGeometry(0.95 * s, 0.08 * s, 0.5 * s), cloth);
  blanket.position.set(0, 0.52 * s, 0.04 * s);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.5 * s, 0.025 * s, 6, 24), gilt);
  rim.rotation.x = Math.PI / 2;
  rim.position.set(0, 0.55 * s, 0.04 * s);
  pramGroup.add(body, blanket, rim);

  const wheelGeo = new THREE.TorusGeometry(0.16 * s, 0.028 * s, 6, 14);
  for (const x of [-0.46, 0.46]) {
    for (const z of [-0.24, 0.24]) {
      const wheel = new THREE.Mesh(wheelGeo, gilt);
      wheel.position.set(x * s, 0.17 * s, z * s);
      wheel.rotation.y = Math.PI / 2;
      pramGroup.add(wheel);
    }
  }
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.018 * s, 0.018 * s, 0.75 * s, 6), gilt);
  handle.position.set(0, 0.78 * s, -0.34 * s);
  handle.rotation.x = -0.35;
  pramGroup.add(handle);
  rig.root.add(pramGroup);
}

function buildFighterRig(
  kind: ArenaFighterKind,
  isPlayer: boolean,
  playerBeastColors: { furColor: number; bardingColor: number; eyeColor: number } | null
): ArticulatedActorRig {
  if (kind === 'beast' || kind === 'hybrid') {
    const colors = isPlayer
      ? playerBeastColors ?? { furColor: 0x9a7040, bardingColor: 0xd4a44a, eyeColor: 0xff9442 }
      : { furColor: 0x6a3030, bardingColor: 0x3a2430, eyeColor: 0xff4438 };
    return buildArticulatedBeast({ ...colors, scale: FIGHTER_SCALE[kind] });
  }
  const archetype = FIGHTER_ARCHETYPE[kind];
  return buildArticulatedHumanoid({
    archetype,
    scale: FIGHTER_SCALE[kind],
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
  humiliated: boolean;
  pram: boolean;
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
  humiliated,
  pram,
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

    const playerRig = buildFighterRig(playerKind, true, playerBeastColors);
    playerRig.root.position.set(-3, 0, 0);
    playerRig.root.rotation.y = Math.PI / 2;
    scene.add(playerRig.root);
    const playerCtrl: ActorAnimController = createActorAnimController(playerRig, { phaseOffset: 0.1 });

    const enemyRig = buildFighterRig(opponentKind, false, null);
    enemyRig.root.position.set(3, 0, 0);
    enemyRig.root.rotation.y = -Math.PI / 2;
    scene.add(enemyRig.root);
    const enemyCtrl: ActorAnimController = createActorAnimController(enemyRig, { phaseOffset: 0.5 });
    enableRigShadows(playerRig.root);
    enableRigShadows(enemyRig.root);
    if (humiliated) addHumiliationProps(playerRig, pram);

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
            text: (winner === 'player' ? playerName : opponentName) + ' WINS',
            color: winner === 'player' ? '#F5DBA0' : '#F08E8E',
            duration: 1.4,
            riseDistance: 0.5,
            scale: 1.4,
          });
        }
      }
      if (clock.e > 5.0 && !doneRef.current) {
        doneRef.current = true;
        onDone();
      }

      playerCtrl.update(dt, clock.e, false);
      enemyCtrl.update(dt, clock.e, false);
      stage.update(dt, clock.e);
      // Slow cinematic drift, with a tiny impact shake during the clash.
      const shake = clock.e > 1.2 && clock.e < 3.6 ? Math.sin(clock.e * 47) * 0.018 : 0;
      camera.position.x = cameraBase.x + Math.sin(clock.e * 0.32) * 0.45 + shake;
      camera.position.y = cameraBase.y + Math.sin(clock.e * 0.5) * 0.12;
      camera.position.z = cameraBase.z + Math.cos(clock.e * 0.28) * 0.18;
      camera.lookAt(0, 1.15, 0);
      vfx.update(dt, false);
      renderer.render(scene, camera);
    };
    // Populate the drawing buffer immediately so a slow software renderer does
    // not show an empty arena while the first RAF is still warming up.
    renderer.render(scene, camera);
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
  }, [playerKind, opponentKind, winner, imperatorPresent, playerBeastColors, humiliated, pram, onDone]);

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
  const playerWonOverall = simulated.fighters[0]?.key === tournament.playerKey;
  const playerTags = tournament.playerFighter.spectacleTags;
  const bouts = simulated.rounds;
  const current = bouts[boutIndex];
  const hasNext = boutIndex < bouts.length - 1;
  const settled = tournament.status === 'resolved';
  const displayWinner = settled ? tournament.winnerName : simulated.winnerName;
  const displayPrize = settled ? tournament.prizePaid : simulated.prizePaid;
  const displaySpectacle = settled ? tournament.spectacle : simulated.spectacle;

  return (
    <div className="fixed inset-0 z-[60] flex flex-col bg-[#050407]/95">
      <div className="flex items-center justify-between px-5 py-3 border-b border-[#3B322B]">
        <div>
          <h2 className="font-display text-lg text-[#F5DBA0]">{tournament.title}</h2>
          <div className="font-mono-num text-[10px] uppercase text-[#C89B54]">
            Amphitheatrum Atlantidis{tournament.imperatorPresent ? ' · Imperator present' : ''}
            {tournament.demandTitle ? ' · Demand: ' + tournament.demandTitle : ''}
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
          humiliated={playerTags.includes('humiliated')}
          pram={tournament.category === 'pram_spectacle'}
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
            <div className="font-display text-2xl font-bold text-[#F5DBA0] mt-2">{displayWinner}</div>
            <div className="font-mono-num text-sm text-[#7CE0C9] mt-1">Prize +{displayPrize} DA</div>
            <div className="font-mono-num text-xs text-[#C6BAA6] mt-1">Spectacle {displaySpectacle}/100</div>
            {tournament.demandTitle && (
              <div className="font-mono-num text-[10px] mt-1 text-[#C89B54]">
                Demand: {tournament.demandTitle}
                {tournament.demandReward ? ' · Imperator\'s Purse ' + tournament.demandReward + ' DA' : ''}
              </div>
            )}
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
