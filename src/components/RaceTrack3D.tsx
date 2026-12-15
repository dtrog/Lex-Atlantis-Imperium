import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  ActorAnimController,
  ArticulatedActorRig,
  CombatVfxManager,
  buildArticulatedBeast,
  buildArticulatedHumanoid,
  configureCinematicRenderer,
  createActorAnimController,
  enableRigShadows,
} from './scene3d';
import { CinematicOverlay } from './CinematicOverlay';
import { disposeSceneResources } from './scene3d/disposeSceneResources';
import { buildRaceStage, RaceStage } from './raceStage';
import type { RaceBetKind, RaceEvent, RaceHazardKind, RaceInterventionKind } from '../game/types';
import { RACE_CONDITIONS, raceHazardCost } from '../game/raceEngine';

export interface RaceTrack3DProps {
  race: RaceEvent;
  onResolve: () => void;
  onIntervene: (kind: RaceInterventionKind, targetKey: string) => void;
  onUnleashHazard: (kind: RaceHazardKind) => void;
  onDose: (substance: 'alcohol' | 'soma' | 'nectar' | 'dust', targetKey: string) => void;
  onSabotage: (method: 'chemical' | 'alcohol' | 'comfort', targetKey: string) => void;
  onBet: (entrantKey: string, amount: number, kind: RaceBetKind) => void;
  onClose: () => void;
}

const RACE_DURATION = 10;

function rigFor(entrant: RaceEvent['entrants'][number]): ArticulatedActorRig {
  if (entrant.model === 'beast') {
    const look = entrant.colors;
    const monstrous = look?.hasHorns || (look?.scale ?? 1) > 1.2;
    return buildArticulatedBeast({
      archetype: monstrous ? 'arena_lion' : entrant.kind === 'hybrid' ? 'panther' : 'household_hound',
      furColor: look?.furColor ?? 0xb8843e,
      bardingColor: look?.bardingColor ?? 0xd4a44a,
      eyeColor: look?.eyeColor ?? 0xff9442,
      scale: (entrant.kind === 'hybrid' ? 1.15 : 1.0) * (look?.scale ?? 1),
      hasSaddle: true,
      hasMane: look?.hasMane ?? entrant.kind === 'hybrid',
      hasHorns: look?.hasHorns ?? false,
      emissiveColor: look?.emissiveColor,
      emissiveIntensity: look?.emissiveIntensity,
      castShadow: true,
      receiveShadow: true,
    });
  }
  const archetype =
    entrant.kind === 'child' ? 'heir' : entrant.kind === 'spouse' ? 'spouse' : entrant.kind === 'slave' ? 'murmillo' : 'citizen';
  const starving = entrant.hunger > 60;
  const overfed = entrant.fatness > 55;
  const baseScale = entrant.kind === 'child' ? 0.74 : 1.0;
  return buildArticulatedHumanoid({
    archetype,
    scale: baseScale * (starving ? 0.9 : overfed ? 1.08 : 1.0),
    skinColor: starving ? 0xb89a7a : overfed ? 0xe0b48a : undefined,
    castShadow: true,
    receiveShadow: true,
  });
}

/**
 * The Ludi Cursus in 3D: five lanes, five racers, a checkered finish, a
 * laughing crowd, the Imperator's box and a starved hellhound. The 3D is a
 * visual layer; the deterministic raceEngine decides the official finish and
 * the reward, and the overlay exposes the player's mid-race cruelty.
 */
export const RaceTrack3D: React.FC<RaceTrack3DProps> = ({ race, onResolve, onIntervene, onUnleashHazard, onDose, onSabotage, onBet, onClose }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const raceRef = useRef(race);
  const onResolveRef = useRef(onResolve);
  const onInterveneRef = useRef(onIntervene);
  raceRef.current = race;
  onResolveRef.current = onResolve;
  onInterveneRef.current = onIntervene;

  const [phase, setPhase] = useState<'racing' | 'photo' | 'results'>('racing');
  const [selectedTarget, setSelectedTarget] = useState<string>(race.playerKey);
  const [timeLeft, setTimeLeft] = useState<number>(RACE_DURATION);
  const resolvingRef = useRef(false);

  // Wall-clock race timer: independent of the software renderer's frame rate.
  useEffect(() => {
    if (race.status !== 'running') return;
    resolvingRef.current = false;
    const start = performance.now();
    const tick = () => {
      const remaining = Math.max(0, RACE_DURATION - (performance.now() - start) / 1000);
      setTimeLeft(remaining);
      if (remaining <= 0 && !resolvingRef.current) {
        resolvingRef.current = true;
        setPhase('photo');
        onResolveRef.current();
      }
    };
    tick();
    const interval = window.setInterval(tick, 200);
    return () => window.clearInterval(interval);
  }, [race.status]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const initial = raceRef.current;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x080a12);
    scene.fog = new THREE.Fog(0x080a12, 22, 55);

    const camera = new THREE.PerspectiveCamera(44, 1, 0.1, 120);
    camera.position.set(0, 7.4, 24);
    camera.lookAt(0, 1.4, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    configureCinematicRenderer(renderer, { exposure: 1.1 });
    container.appendChild(renderer.domElement);

    const stage: RaceStage = buildRaceStage(scene, { imperatorPresent: initial.imperatorPresent });
    const condition = initial.condition ?? 'clear';
    if (condition === 'night') {
      scene.background = new THREE.Color(0x050918);
      scene.fog = new THREE.Fog(0x050918, 22, 55);
      scene.add(new THREE.HemisphereLight(0x4060a0, 0x05060a, 0.5));
    } else if (condition === 'heat') {
      scene.background = new THREE.Color(0x1a0d08);
      scene.fog = new THREE.Fog(0x1a0d08, 20, 52);
      scene.add(new THREE.PointLight(0xffa050, 12, 40, 2));
    } else if (condition === 'mud') {
      scene.background = new THREE.Color(0x0c0a08);
      scene.fog = new THREE.Fog(0x0c0a08, 16, 46);
      scene.add(new THREE.HemisphereLight(0x6b5a3a, 0x080604, 0.5));
    }
    const vfx = new CombatVfxManager(scene);

    const imperator = buildArticulatedHumanoid({ archetype: 'imperator', scale: 1.15, castShadow: true });
    imperator.root.position.copy(stage.imperatorAnchor);
    imperator.root.rotation.y = 0;
    scene.add(imperator.root);
    const imperatorCtrl = createActorAnimController(imperator);
    enableRigShadows(imperator.root);

    const racerRigs: Array<{
      entrantKey: string;
      rig: ArticulatedActorRig;
      controller: ActorAnimController;
      laneZ: number;
      finishRank: number;
    }> = [];
    initial.entrants.forEach((entrant, index) => {
      const rig = rigFor(entrant);
      const laneZ = stage.laneZs[index] ?? 0;
      rig.root.position.set(stage.startX - index * 0.7, 0, laneZ);
      rig.root.rotation.y = Math.PI / 2;
      scene.add(rig.root);
      const controller = createActorAnimController(rig, { phaseOffset: index * 0.4 });
      enableRigShadows(rig.root);
      racerRigs.push({ entrantKey: entrant.key, rig, controller, laneZ, finishRank: -1 });
    });

    const hound = buildArticulatedBeast({
      archetype: 'household_hound',
      furColor: 0x3a2a26,
      bardingColor: 0x6b1f24,
      eyeColor: 0xff3a24,
      scale: 0.95,
      hasSaddle: false,
      castShadow: true,
    });
    hound.root.position.set(stage.startX - 5, 0, 0);
    hound.root.rotation.y = Math.PI / 2;
    hound.root.visible = initial.starvingHellhound;
    scene.add(hound.root);
    const houndCtrl = createActorAnimController(hound, { phaseOffset: 0.9 });
    enableRigShadows(hound.root);
    const hazardHumanoid = buildArticulatedHumanoid({
      archetype: 'barbarian_raider',
      scale: 1.05,
      castShadow: true,
    });
    hazardHumanoid.root.position.set(stage.startX - 7, 0, 0);
    hazardHumanoid.root.rotation.y = Math.PI / 2;
    hazardHumanoid.root.visible = false;
    scene.add(hazardHumanoid.root);
    const hazardHumanoidCtrl = createActorAnimController(hazardHumanoid, { phaseOffset: 0.5 });
    enableRigShadows(hazardHumanoid.root);

    const ravens = new THREE.Group();
    const ravenMat = new THREE.MeshStandardMaterial({ color: 0x111018, roughness: 0.9 });
    for (let i = 0; i < 9; i += 1) {
      const raven = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.35, 4), ravenMat);
      raven.position.set((i % 3) * 0.4 - 0.4, 1.2 + Math.floor(i / 3) * 0.25, (i % 4) * 0.3 - 0.45);
      raven.rotation.z = Math.PI / 2;
      ravens.add(raven);
    }
    ravens.position.set(stage.startX - 7, 0, 0);
    ravens.visible = false;
    scene.add(ravens);
    const hazardLion = buildArticulatedBeast({
      archetype: 'arena_lion',
      furColor: 0x8a5a20,
      bardingColor: 0x8c2f36,
      eyeColor: 0xff4438,
      scale: 1.5,
      hasMane: true,
      hasSaddle: false,
      castShadow: true,
    });
    hazardLion.root.position.set(stage.startX - 6, 0, 0);
    hazardLion.root.rotation.y = Math.PI / 2;
    hazardLion.root.visible = false;
    scene.add(hazardLion.root);
    const hazardLionCtrl = createActorAnimController(hazardLion, { phaseOffset: 0.3 });
    enableRigShadows(hazardLion.root);

    const hazardBreeder = buildArticulatedBeast({
      archetype: 'panther',
      furColor: 0x6c727f,
      bardingColor: 0x6e2f8c,
      eyeColor: 0xe05cff,
      scale: 1.3,
      hasMane: true,
      hasHorns: true,
      emissiveColor: 0x2a1040,
      emissiveIntensity: 0.6,
      hasSaddle: false,
      castShadow: true,
    });
    hazardBreeder.root.position.set(stage.startX - 6, 0, 0);
    hazardBreeder.root.rotation.y = Math.PI / 2;
    hazardBreeder.root.visible = false;
    scene.add(hazardBreeder.root);
    const hazardBreederCtrl = createActorAnimController(hazardBreeder, { phaseOffset: 0.6 });
    enableRigShadows(hazardBreeder.root);

    const hazardSpouse = buildArticulatedHumanoid({
      archetype: 'spouse',
      scale: 1.0,
      armorColor: 0x8c2f36,
      castShadow: true,
    });
    hazardSpouse.root.position.set(stage.startX - 7, 0, 0);
    hazardSpouse.root.rotation.y = Math.PI / 2;
    hazardSpouse.root.visible = false;
    scene.add(hazardSpouse.root);
    const hazardSpouseCtrl = createActorAnimController(hazardSpouse, { phaseOffset: 0.2 });
    enableRigShadows(hazardSpouse.root);



    let raf = 0;
    const startedAt = performance.now();
    let last = startedAt;
    let elapsed = 0;
    let resolveSent = false;
    let lastInterventionCount = initial.interventions.length;
    let lastHitAt = -1;
    let finishFxDone = false;

    const render = (now: number) => {
      raf = requestAnimationFrame(render);
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      // Race time is wall-clock, not frame-accumulated: a slow software
      // renderer must not stretch a 10-second race into minutes.
      elapsed = Math.max(0, (now - startedAt) / 1000);
      const current = raceRef.current;

      stage.update(dt, elapsed);
      imperatorCtrl.update(dt, elapsed, false);

      // Reposition anything whose racer was just removed.
      const byKey = new Map(current.entrants.map((e) => [e.key, e]));

      if (current.status === 'resolved') {
        // Snap to the official finish order on the final frame.
        if (phase !== 'results') setPhase('results');
        current.finish.forEach((key, rank) => {
          const entry = racerRigs.find((r) => r.entrantKey === key);
          if (!entry) return;
          if (entry.finishRank >= 0) return;
          entry.finishRank = rank;
          entry.controller.setState('idle');
          entry.rig.root.position.x = stage.finishX + 1.2 + rank * 1.35;
          entry.rig.root.rotation.y = Math.PI / 2;
        });
        for (const entry of racerRigs) {
          const e = byKey.get(entry.entrantKey);
          if (e && e.alive === false) entry.controller.setState('defeat');
          entry.controller.update(dt, elapsed, false);
        }
        hound.root.visible = false;
        hazardLion.root.visible = false;
        hazardBreeder.root.visible = false;
        hazardSpouse.root.visible = false;
        hazardHumanoid.root.visible = false;
        ravens.visible = false;
        if (!finishFxDone) {
          finishFxDone = true;
          const winner = racerRigs.find((r) => r.entrantKey === current.finish[0]);
          if (winner) {
            const origin = winner.rig.root.position.clone();
            origin.y = 0.15;
            vfx.spawnShockwaveRing({ position: origin, color: 0xd4a44a, maxRadius: 5.5, duration: 1.1 });
            for (let c = 0; c < 3; c += 1) {
              vfx.spawnHitBurst({
                position: new THREE.Vector3(stage.finishX + 2 + c * 1.5, 1.6, -6 + c * 6),
                color: 0xf5dba0,
                count: 40,
                speed: 4.2,
                duration: 1.2,
              });
            }
          }
        }
        vfx.update(dt, false);
        renderer.render(scene, camera);
        return;
      }

      // A new intervention triggers a visible hit at the target.
      if (current.interventions.length > lastInterventionCount) {
        const lastIntervention = current.interventions[current.interventions.length - 1];
        const entry = racerRigs.find((r) => r.entrantKey === lastIntervention.targetKey);
        if (entry) {
          entry.controller.setState('hit', { hitColor: 0xff3a24 });
          vfx.spawnHitBurst({
            position: entry.rig.root.position.clone().add(new THREE.Vector3(0, 1.1, 0)),
            color: lastIntervention.kind === 'nourish' || lastIntervention.kind === 'motivate' ? 0x3ee8d2 : 0xff3a24,
          });
          lastHitAt = elapsed;
        }
        lastInterventionCount = current.interventions.length;
      }

      const progress = Math.min(1, elapsed / RACE_DURATION);
      let leaderX = stage.startX;
      for (let i = 0; i < racerRigs.length; i += 1) {
        const entry = racerRigs[i];
        const e = byKey.get(entry.entrantKey);
        if (!e) continue;
        if (e.alive === false) {
          entry.controller.setState('defeat');
          entry.controller.update(dt, elapsed, false);
          continue;
        }
        const speedFactor = 0.8 + e.speed / 240 - e.fatness / 600 + (e.hunger > 60 && progress < 0.55 ? 0.12 : 0);
        const p = Math.min(1, progress * speedFactor + i * 0.004);
        const targetX = stage.startX + (stage.finishX - stage.startX) * p;
        entry.rig.root.position.x = THREE.MathUtils.lerp(entry.rig.root.position.x, targetX, dt * 6);
        entry.rig.root.position.y = Math.abs(Math.sin(elapsed * 8 + i)) * 0.05;
        entry.rig.root.rotation.y = Math.PI / 2;
        leaderX = Math.max(leaderX, entry.rig.root.position.x);
        if (p >= 1) {
          entry.controller.setState('idle');
        } else {
          entry.controller.setState('move');
        }
        if (elapsed - lastHitAt > 0.5) entry.controller.update(dt, elapsed, false);
        else entry.controller.update(dt, elapsed, false);
      }

      const hazardKinds = new Set((current.hazards ?? []).map((h) => h.kind));
      if (current.starvingHellhound) hazardKinds.add('hellhound');
      const hellOn = hazardKinds.has('hellhound');
      const maulOn = hazardKinds.has('mauling_beast');
      const breedOn = hazardKinds.has('breeding_beast');
      const spouseOn = hazardKinds.has('angry_spouse');
      const cannibalOn = hazardKinds.has('cannibals');
      const ravensOn = hazardKinds.has('ravens');
      hound.root.visible = hellOn;
      hazardLion.root.visible = maulOn;
      hazardBreeder.root.visible = breedOn;
      hazardSpouse.root.visible = spouseOn;
      hazardHumanoid.root.visible = cannibalOn;
      ravens.visible = ravensOn;
      if (hellOn || maulOn || breedOn || spouseOn || cannibalOn || ravensOn) {
        const chaseX = Math.max(stage.startX - 9, leaderX - 6);
        const hazardZ = Math.sin(elapsed * 3.1) * 2.6;
        if (hellOn) {
          hound.root.position.x = THREE.MathUtils.lerp(hound.root.position.x, chaseX, dt * 4);
          hound.root.position.z = hazardZ;
          hound.root.position.y = Math.abs(Math.sin(elapsed * 11)) * 0.08;
          houndCtrl.setState('move');
        }
        if (maulOn) {
          hazardLion.root.position.x = THREE.MathUtils.lerp(hazardLion.root.position.x, chaseX + 0.6, dt * 3.6);
          hazardLion.root.position.z = -hazardZ;
          hazardLionCtrl.setState('move');
        }
        if (breedOn) {
          hazardBreeder.root.position.x = THREE.MathUtils.lerp(hazardBreeder.root.position.x, chaseX + 1.2, dt * 3.2);
          hazardBreeder.root.position.z = hazardZ * 0.5;
          hazardBreederCtrl.setState('move');
        }
        if (spouseOn) {
          hazardSpouse.root.position.x = THREE.MathUtils.lerp(hazardSpouse.root.position.x, chaseX - 0.8, dt * 3.8);
          hazardSpouse.root.position.z = -hazardZ * 0.8;
          hazardSpouseCtrl.setState('move');
        }
        if (cannibalOn) {
          hazardHumanoid.root.position.x = THREE.MathUtils.lerp(hazardHumanoid.root.position.x, chaseX - 1.4, dt * 3.4);
          hazardHumanoid.root.position.z = -hazardZ;
          hazardHumanoidCtrl.setState('move');
        }
        if (ravensOn) {
          ravens.position.x = THREE.MathUtils.lerp(ravens.position.x, leaderX - 3, dt * 5);
          ravens.position.y = 1.4 + Math.sin(elapsed * 6) * 0.4;
          ravens.position.z = Math.sin(elapsed * 5.2) * 3;
        }
      }
      houndCtrl.update(dt, elapsed, false);
      hazardLionCtrl.update(dt, elapsed, false);
      hazardBreederCtrl.update(dt, elapsed, false);
      hazardSpouseCtrl.update(dt, elapsed, false);
      hazardHumanoidCtrl.update(dt, elapsed, false);

      // Camera gently tracks the pack.
      const targetCamX = stage.startX + (stage.finishX - stage.startX) * progress * 0.35;
      camera.position.x = THREE.MathUtils.lerp(camera.position.x, targetCamX * 0.25, dt * 1.2);
      camera.position.z = THREE.MathUtils.lerp(camera.position.z, 24 - progress * 3, dt * 1.2);
      camera.lookAt(targetCamX * 0.4, 1.4, 0);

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
      for (const entry of racerRigs) entry.rig.dispose();
      imperator.dispose();
      hound.dispose();
      hazardLion.dispose();
      hazardBreeder.dispose();
      hazardSpouse.dispose();
      hazardHumanoid.dispose();
      stage.dispose();
      vfx.dispose();
      disposeSceneResources(scene);
      renderer.dispose();
      if (renderer.domElement.parentElement === container) container.removeChild(renderer.domElement);
    };
  }, []);

  const running = race.status === 'running';
  const mood = race.imperatorMood ?? 'pragmatic';
  const lastAct = race.interventions[race.interventions.length - 1];
  const hazardNames = (race.hazards ?? []).map((h) => h.name).join(', ');
  const crowdLine = lastAct
    ? lastAct.outcomeText
    : hazardNames
      ? 'The crowd watches the ' + hazardNames + ' work the track.'
      : 'The crowd waits, hungry for a mistake.';
  const imperatorLine = race.imperatorPresent
    ? lastAct
      ? mood === 'sadistic'
        ? 'The Imperator leans forward, counting the humiliation.'
        : mood === 'benevolent'
          ? 'The Imperator watches the cruelty with a cold, disappointed silence.'
          : 'The Imperator studies the odds, not the suffering.'
      : mood === 'sadistic'
        ? 'The Imperator wants a nightmare. Give the mob one.'
        : mood === 'benevolent'
          ? 'The Imperator wants a clean race. The mob wants a scandal.'
          : 'The Imperator wants a profitable race. The bookmakers agree.'
    : null;
  const player = race.entrants.find((e) => e.key === race.playerKey);
  const conditionDef = RACE_CONDITIONS[race.condition ?? 'clear'];
  const avgSpeed = race.entrants.length
    ? race.entrants.reduce((sum, e) => sum + e.speed, 0) / race.entrants.length
    : 1;
  const winOdds = (e: RaceEvent['entrants'][number]) => Math.max(1.3, 2.2 - (e.speed - avgSpeed) / 60);
  const targetOptions = race.entrants.filter((e) => e.alive !== false);

  return (
    <div className="fixed inset-0 z-[70] flex flex-col bg-[#05060a]/96" role="dialog" aria-modal="true">
      <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-2.5 border-b border-[#3B322B]">
        <div>
          <h2 className="font-display text-lg text-[#F5DBA0]">Ludi Cursus — the Beast & Household Race</h2>
          <p className="font-mono-num text-[10px] uppercase tracking-wider text-[#3EE8D2]">
            {race.imperatorPresent ? 'IMPERATOR PRESENT' : 'IMPERATOR ABSENT'} · WAGER {race.wager} DA · PURSE {race.purse} DA
            {race.starvingHellhound ? ' · STARVING HELLHOUND LOOSED' : ''}
          </p>
        </div>
        <span className="font-mono-num text-[11px] text-[#C89B54]">
          {race.status === 'resolved' ? 'OFFICIAL RESULT' : phase === 'photo' ? 'PHOTO FINISH' : 'RACING · ' + timeLeft.toFixed(1) + 's'}
        </span>
      </div>

      <div className="relative flex-1 min-h-[360px]">
        <div ref={containerRef} className="absolute inset-0" data-testid="race-track-canvas" />
        <CinematicOverlay intensity={0.5} />
        <div className="absolute top-3 left-1/2 -translate-x-1/2 pointer-events-none w-full max-w-3xl px-4 space-y-1">
          <div className="bg-[#0B0A0C]/85 border border-[#3B322B] rounded px-3 py-1.5 font-mono-num text-[11px] text-[#C6BAA6] text-center">
            {race.title} · {player?.name ?? 'Your racer'} in lane {race.entrants.findIndex((e) => e.key === race.playerKey) + 1}
            {race.starvingHellhound ? ' · run faster, or be chewed' : ''}
          </div>
          <div className="bg-[#0B0A0C]/80 border border-[#473A2B] rounded px-3 py-0.5 text-center font-mono-num text-[10px] text-[#D4A44A]">
            {conditionDef.name} — {conditionDef.effect}
          </div>
          <div className="bg-[#0B0A0C]/80 border border-[#473A2B] rounded px-3 py-1 text-center">
            <div className="font-mono-num text-[10px] text-[#E6C7F5]">{crowdLine}</div>
            {imperatorLine && <div className="font-mono-num text-[10px] text-[#D4A44A] mt-0.5">{imperatorLine}</div>}
            {race.crowdChant && (
              <div className="font-mono-num text-[11px] text-[#F08E8E] tracking-[0.2em] mt-0.5">
                “{race.crowdChant}! {race.crowdChant}!” — the mob chants
              </div>
            )}
          </div>
        </div>

        {running && (
          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-full max-w-5xl px-3">
            <div className="bg-[#0B0A0C]/92 border border-[#3B322B] rounded-lg p-2.5 space-y-2">
              <div className="flex flex-wrap items-center gap-1.5 border-b border-[#2F2823] pb-1.5">
                <span className="font-mono-num text-[9px] uppercase tracking-wider text-[#C89B54]">Live odds:</span>
                {race.entrants.map((e) => (
                  <span
                    key={e.key}
                    className={
                      'rounded border px-1.5 py-0.5 font-mono-num text-[9px] ' +
                      (e.alive === false
                        ? 'border-[#3B322B] text-[#6B6258] line-through'
                        : selectedTarget === e.key
                          ? 'border-[#D4A44A] bg-[#2D2415] text-[#F5DBA0]'
                          : 'border-[#3B322B] bg-[#15121A] text-[#C6BAA6]')
                    }
                  >
                    {e.name} <strong className="text-[#D4A44A]">{winOdds(e).toFixed(1)}×</strong>
                  </span>
                ))}
                {(race.bets ?? []).length > 0 && (
                  <span className="font-mono-num text-[9px] text-[#8B7B63]">
                    · {race.bets!.length} bet(s):{' '}
                    {race.bets!.map((b) => {
                      const e = race.entrants.find((x) => x.key === b.entrantKey);
                      return e ? e.name.split(' ')[0] + ' ' + b.kind + ' ' + b.amount + ' DA' : b.kind;
                    }).join(' · ')}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-mono-num text-[9px] uppercase tracking-wider text-[#C89B54]">Target:</span>
                {race.entrants.map((e) => (
                  <button
                    key={e.key}
                    type="button"
                    onClick={() => setSelectedTarget(e.key)}
                    className={
                      'px-2 py-0.5 rounded text-[10px] font-mono-num border ' +
                      (selectedTarget === e.key
                        ? 'border-[#D4A44A] bg-[#2D2415] text-[#F5DBA0]'
                        : 'border-[#3B322B] bg-[#15121A] text-[#A39887]') +
                      (e.alive === false ? ' opacity-40 line-through' : '')
                    }
                  >
                    {e.name}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {([
                  ['aid', 'Aid', '#3DA68F'],
                  ['beat', 'Beat', '#B83232'],
                  ['humiliate', 'Humiliate', '#B778D6'],
                  ['nourish', 'Nourish', '#7CE0C9'],
                  ['motivate', 'Motivate', '#E0B04E'],
                  ['enter_track', 'Enter Track', '#3EE8D2'],
                  ['decapitate', 'Decapitate', '#F08E8E'],
                  ['familicide', 'Familicide', '#8C3B3B'],
                ] as Array<[RaceInterventionKind, string, string]>).map(([kind, label, colour]) => (
                  <button
                    key={kind}
                    type="button"
                    onClick={() => onInterveneRef.current(kind, selectedTarget)}
                    className="px-2.5 py-1 rounded text-[10px] font-display uppercase tracking-wider border bg-[#15121A] hover:bg-[#221B24]"
                    style={{ borderColor: colour, color: colour }}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-mono-num text-[9px] uppercase tracking-wider text-[#C89B54]">Loose a hazard:</span>
                {([
                  ['hellhound', 'Hellhound'],
                  ['mauling_beast', 'Mauling Beast'],
                  ['breeding_beast', 'Breeding Beast'],
                  ['angry_spouse', 'Angry Spouse'],
                  ['ravens', 'Ravens'],
                  ['cannibals', 'Cannibals'],
                ] as Array<[RaceHazardKind, string]>).map(([kind, label]) => {
                  const active = (race.hazards ?? []).some((h) => h.kind === kind);
                  const cost = raceHazardCost(kind, (race.hazards ?? []).length);
                  return (
                    <button
                      key={kind}
                      type="button"
                      disabled={active}
                      onClick={() => onUnleashHazard(kind)}
                      className="px-2 py-0.5 rounded text-[9px] font-mono-num uppercase border border-[#6E5327] bg-[#1A1410] text-[#E0B04E] hover:border-[#D4A44A] disabled:opacity-40"
                    >
                      {active ? label + ' ✓' : label + ' · ' + cost + ' DA'}
                    </button>
                  );
                })}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-mono-num text-[9px] uppercase tracking-wider text-[#C89B54]">Dose target:</span>
                {(['alcohol', 'soma', 'nectar', 'dust'] as Array<'alcohol' | 'soma' | 'nectar' | 'dust'>).map((substance) => (
                  <button
                    key={substance}
                    type="button"
                    onClick={() => onDose(substance, selectedTarget)}
                    className="px-2 py-0.5 rounded text-[9px] font-mono-num uppercase border border-[#3DA68F]/70 bg-[#102422] text-[#7CE0C9] hover:border-[#3EE8D2]"
                  >
                    {substance}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-mono-num text-[9px] uppercase tracking-wider text-[#C89B54]">Sabotage rival:</span>
                {(['chemical', 'alcohol', 'comfort'] as Array<'chemical' | 'alcohol' | 'comfort'>).map((method) => (
                  <button
                    key={method}
                    type="button"
                    onClick={() => onSabotage(method, selectedTarget)}
                    className="px-2 py-0.5 rounded text-[9px] font-mono-num uppercase border border-[#B83232]/70 bg-[#241317] text-[#F4B4B8] hover:border-[#F08E8E]"
                  >
                    {method}
                  </button>
                ))}
                <span className="font-mono-num text-[9px] uppercase tracking-wider text-[#C89B54] ml-2">Bet:</span>
                {([
                  ['win', 'Win 50'],
                  ['place', 'Place 50'],
                  ['spectacle', 'Spectacle 50'],
                  ['last_place', 'Last Place 50'],
                  ['first_casualty', 'First Blood 50'],
                ] as Array<[RaceBetKind, string]>).map(([kind, label]) => (
                  <button
                    key={kind}
                    type="button"
                    onClick={() => onBet(selectedTarget, 50, kind)}
                    className="px-2 py-0.5 rounded text-[9px] font-mono-num uppercase border border-[#D4A44A]/70 bg-[#241B14] text-[#F5DBA0] hover:border-[#E0B04E]"
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {race.status === 'resolved' && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="bg-[#0B0A0C]/94 border-2 border-[#D4A44A] rounded-xl px-6 py-5 max-w-2xl w-full mx-4 shadow-[0_0_80px_rgba(212,164,74,0.35)] pointer-events-auto">
              <div className="font-mono-num text-[10px] uppercase tracking-[0.28em] text-[#3EE8D2]">Official Finish</div>
              <div className="font-display text-2xl text-[#F5DBA0] mt-1">
                {race.finish[0] === race.playerKey && player?.alive !== false
                  ? 'YOUR RACER WINS'
                  : 'THE CROWD HAS DECIDED'}
              </div>
              {race.winnerByname && (
                <div className="mt-0.5 font-mono-num text-[11px] italic text-[#E6C7F5]">
                  The crowd calls the winner {race.winnerByname}.
                </div>
              )}
              <div className="mt-3 space-y-1">
                {race.finish.map((key, rank) => {
                  const e = race.entrants.find((x) => x.key === key);
                  if (!e) return null;
                  return (
                    <div key={key} className="flex items-center justify-between font-mono-num text-[11px] text-[#C6BAA6]">
                      <span>
                        {rank + 1}. {e.name}
                        {e.alive === false ? ' (chewed / out of the race)' : ''}
                      </span>
                      <span className="text-[#D4A44A]">{e.kind}</span>
                    </div>
                  );
                })}
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 font-mono-num text-[11px]">
                <div className="rounded border border-[#3B322B] bg-[#15121A] px-2 py-1">Spectacle <span className="text-[#F5DBA0]">{race.spectacle}</span></div>
                <div className="rounded border border-[#3B322B] bg-[#15121A] px-2 py-1">Imperator score <span className="text-[#F5DBA0]">{race.imperatorScore}</span></div>
                <div className="rounded border border-[#3B322B] bg-[#15121A] px-2 py-1">Prize <span className="text-[#7CE0C9]">+{race.prizePaid} DA</span></div>
                <div className="rounded border border-[#3B322B] bg-[#15121A] px-2 py-1">Wager <span className="text-[#F08E8E]">{race.wager} DA</span></div>
              </div>
              {race.awards && (
                <div className="mt-2 grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                  <div className="rounded border border-[#3B322B] bg-[#15121A] px-2 py-1">
                    <div className="font-mono-num text-[8px] uppercase tracking-wider text-[#C89B54]">Most Humiliated</div>
                    <div className="text-[10px] text-[#F08E8E]">{race.awards.mostHumiliatedName}</div>
                  </div>
                  <div className="rounded border border-[#3B322B] bg-[#15121A] px-2 py-1">
                    <div className="font-mono-num text-[8px] uppercase tracking-wider text-[#C89B54]">First Blood</div>
                    <div className="text-[10px] text-[#F5DBA0]">{race.awards.firstCasualtyName ?? 'Nobody — a clean race'}</div>
                  </div>
                  <div className="rounded border border-[#3B322B] bg-[#15121A] px-2 py-1">
                    <div className="font-mono-num text-[8px] uppercase tracking-wider text-[#C89B54]">Loudest Laugh</div>
                    <div className="text-[10px] text-[#E6C7F5]">{race.awards.funniestName}</div>
                  </div>
                </div>
              )}
              {race.eulogies && race.eulogies.length > 0 && (
                <div className="mt-2 rounded border border-[#3B322B] bg-[#100D12] px-2 py-1.5">
                  <div className="font-mono-num text-[9px] uppercase tracking-wider text-[#8B7B63]">The crowd remembers</div>
                  {race.eulogies.slice(-4).map((line, index) => (
                    <div key={index} className="text-[10px] text-[#C6BAA6] italic">{line}</div>
                  ))}
                </div>
              )}
              <p className="mt-2 text-[11px] text-[#C6BAA6] leading-relaxed">{race.imperatorReaction}</p>
              <div className="mt-4 flex justify-center">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-8 py-2.5 rounded bg-[#D4A44A] hover:bg-[#E5B85C] text-[#0D0B0E] font-display font-bold text-xs uppercase tracking-[0.2em]"
                >
                  Return to the Arena
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="px-4 py-2 border-t border-[#3B322B] flex flex-wrap justify-between gap-2 font-mono-num text-[10px] text-[#8B7B63]">
        <span>{race.entrants.length} racers · {race.interventions.length} interventions · breeding and mutations change the gait, colour and pace</span>
        <button type="button" onClick={onClose} className="text-[#C89B54] hover:text-[#F5DBA0] uppercase tracking-wider">
          Close
        </button>
      </div>
    </div>
  );
};
