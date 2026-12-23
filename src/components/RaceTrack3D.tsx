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
  detectSoftwareWebGL,
  enableRigShadows,
  prefersReducedMotion,
} from './scene3d';
import { CinematicOverlay } from './CinematicOverlay';
import { disposeSceneResources } from './scene3d/disposeSceneResources';
import { buildRaceStage, RaceStage } from './raceStage';
import { buildCursusCeremony, CursusCeremony, CursusCeremonyOutcome } from './raceCeremony';
import {
  CEREMONY_CAM,
  CONDITION_ART,
  FINISH_CAM,
  HILARITY_BAND_ART,
  HILARITY_RAMP,
  MOMENTUM_ART,
  isHilarityBoosted,
  momentumArtId,
  raceCrowdEnergy,
  roundPlaceLabel,
} from './raceArt';
import { BrokenWreathIcon, GoldenCursusIcon, LaurelDivider, WheelGlyph } from './CursusGlyphs';
import type {
  CursusChampionship,
  CursusRoundResult,
  RaceBetKind,
  RaceCareer,
  RaceConditionId,
  RaceEvent,
  RaceHazardKind,
  RaceInterventionKind,
} from '../game/types';
import {
  RACE_CONDITIONS,
  cursusHazardPreview,
  cursusOverdoseRisk,
  raceHazardCost,
} from '../game/raceEngine';
import {
  CURSUS_ROUNDS,
  cursusCrowdReaction,
  cursusHilarityBand,
  cursusMomentumTier,
  cursusPostRaceBeat,
  cursusRoundLedger,
  cursusSoftnessBoos,
  cursusThroneLedger,
} from '../game/cursusChampionship';
import type { CursusPostRaceBeat } from '../game/cursusChampionship';
import type { TavernForecast } from '../game/tavernEngine';
import { arenaAudio, arenaCrowdForReaction } from '../game/arenaAudio';
import { HighResCastLibrary, attachHighResClone, type HighResModelId } from './world3d/livingCast';

export interface RaceTrack3DProps {
  race: RaceEvent;
  /** Child racers carry only an heir id; this joins their gender to the bespoke heir skin. */
  heirGenders?: Record<string, string | undefined>;
  championship?: CursusChampionship | null;
  raceCareers?: Record<string, RaceCareer>;
  houseStreak?: number;
  viceHeat?: number | null;
  tavernForecastData?: TavernForecast | null;
  onResolve: () => void;
  onIntervene: (kind: RaceInterventionKind, targetKey: string) => void;
  onUnleashHazard: (kind: RaceHazardKind) => void;
  onDose: (substance: 'alcohol' | 'soma' | 'nectar' | 'dust', targetKey: string) => void;
  onSabotage: (method: 'chemical' | 'alcohol' | 'comfort', targetKey: string) => void;
  onBet: (entrantKey: string, amount: number, kind: RaceBetKind) => void;
  onClose: () => void;
}

const RACE_DURATION = 10;
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const clampHilarity = (v: unknown) => {
  const n = typeof v === 'number' && Number.isFinite(v) ? v : 0;
  return Math.max(0, Math.min(100, Math.round(n)));
};
const smoothstep = (edge0: number, edge1: number, x: number) => {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
};
const signed = (n: number) => (n >= 0 ? '+' + n : String(n));

function rigFor(entrant: RaceEvent['entrants'][number], castShadow: boolean): ArticulatedActorRig {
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
      hornCount: look?.hornCount,
      extraEyes: look?.extraEyes,
      spikes: look?.spikes,
      tusks: look?.tusks,
      bonePlates: look?.bonePlates,
      mandibles: look?.mandibles,
      asymmetry: look?.asymmetry,
      hornColor: look?.hornColor,
      emissiveColor: look?.emissiveColor,
      emissiveIntensity: look?.emissiveIntensity,
      castShadow,
      receiveShadow: castShadow,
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
    castShadow,
    receiveShadow: castShadow,
  });
}

export function skeletalModelForRaceEntrant(
  entrant: RaceEvent['entrants'][number],
  heirGenders?: Record<string, string | undefined>,
): HighResModelId {
  if (entrant.model === 'beast') {
    const look = entrant.colors;
    const monstrous = Boolean(look?.hasHorns) || (look?.scale ?? 1) > 1.2;
    return monstrous || entrant.kind === 'hybrid' ? 'lion' : 'hound';
  }
  if (entrant.kind === 'child') return heirGenders?.[entrant.id] === 'female' ? 'heir_female' : 'heir_male';
  if (entrant.kind === 'slave') return 'executioner';
  if (entrant.kind === 'spouse' || entrant.kind === 'hybrid') return 'vanguard';
  return 'citizen';
}

export function skeletalDesiredHeightForRace(modelId: HighResModelId, rigScale: number): number {
  return modelId === 'lion' ? 2.03 * rigScale : modelId === 'hound' ? 1.70 * rigScale : 1.85 * rigScale;
}

export const RaceTrack3D: React.FC<RaceTrack3DProps> = ({
  race,
  heirGenders,
  championship = null,
  raceCareers,
  houseStreak = 0,
  viceHeat = null,
  tavernForecastData = null,
  onResolve,
  onIntervene,
  onUnleashHazard,
  onDose,
  onSabotage,
  onBet,
  onClose,
}) => {
  const lowFidelity = detectSoftwareWebGL();
  const reducedMotion = prefersReducedMotion();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const raceRef = useRef(race);
  const heirGendersRef = useRef(heirGenders);
  heirGendersRef.current = heirGenders;
  const onResolveRef = useRef(onResolve);
  const onInterveneRef = useRef(onIntervene);
  raceRef.current = race;
  onResolveRef.current = onResolve;
  onInterveneRef.current = onIntervene;

  const championshipRef = useRef<CursusChampionship | null>(championship);
  championshipRef.current = championship;
  const raceCareersRef = useRef<Record<string, RaceCareer> | undefined>(raceCareers);
  raceCareersRef.current = raceCareers;

  const activeChampionship = championship?.phase === 'active' ? championship : null;
  const lastResult = championship?.lastResult ?? null;
  const momentumForMood = activeChampionship
    ? activeChampionship.momentum
    : lastResult?.kind === 'final'
      ? (lastResult.momentumAfter ?? 0)
      : 0;
  const hilarityNow = clampHilarity(race.hilarity ?? 0);
  const moodRef = useRef<{ energy: number; hilarity: number }>({ energy: 0.22, hilarity: 0 });
  moodRef.current = { energy: raceCrowdEnergy(hilarityNow, momentumForMood, reducedMotion), hilarity: hilarityNow };
  // Wave 2 — the Ludi Cursus mob: the shared arena crowd bed, scaled by the
  // same hilarity-driven energy the 3D stands animate to.
  const raceAmbienceIntensity = Math.min(1, 0.25 + 0.75 * moodRef.current.energy);
  const raceAmbienceIntensityRef = useRef<number>(raceAmbienceIntensity);
  raceAmbienceIntensityRef.current = raceAmbienceIntensity;

  const [phase, setPhase] = useState<'racing' | 'photo' | 'results'>('racing');
  const [selectedTarget, setSelectedTarget] = useState<string>(race.playerKey);
  const [timeLeft, setTimeLeft] = useState<number>(RACE_DURATION);
  const resolvingRef = useRef(false);
  const prevHilarityRef = useRef<number>(hilarityNow);
  const prevCountRef = useRef<number>(race.interventions.length);
  const [deltaInfo, setDeltaInfo] = useState<{ value: number; key: number } | null>(null);
  const [reactionInfo, setReactionInfo] = useState<{ key: number; line: string } | null>(null);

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

  // Wave 2 — the track has a voice: war horn + the shared crowd bed at the
  // gate while the race runs (the finish sting lives in the render loop), and
  // a fade-out on unmount so closing the track never leaves a mob behind.
  useEffect(() => {
    if (raceRef.current.status === 'resolved') return;
    try {
      arenaAudio.unlock();
      arenaAudio.startArenaAmbience(raceAmbienceIntensityRef.current);
      arenaAudio.playArenaHorn('start');
    } catch {
      // Sound is a nicety.
    }
    return () => {
      try {
        arenaAudio.stopArenaAmbience();
      } catch {
        // Sound is a nicety.
      }
    };
  }, []);

  useEffect(() => {
    if (race.status !== 'running') return;
    try {
      arenaAudio.setArenaAmbience(raceAmbienceIntensity);
    } catch {
      // Sound is a nicety.
    }
  }, [race.status, raceAmbienceIntensity]);

  useEffect(() => {
    const len = race.interventions.length;
    const h = hilarityNow;
    if (len > prevCountRef.current) {
      const last = race.interventions[len - 1];
      const before = prevHilarityRef.current;
      const value = h - before;
      setDeltaInfo({ value, key: len });
      const casualty = last.kind === 'decapitate' || last.kind === 'familicide' || last.label.startsWith('Overdose ');
      const boo = cursusSoftnessBoos(race.interventions, race.imperatorMood).lastWasBoo;
      const reaction = cursusCrowdReaction({
        before,
        after: h,
        kind: last.kind,
        comedyDelta: last.comedyDelta,
        casualty,
        boo,
      });
      setReactionInfo({ key: len, line: reaction.line });
      // Wave 2 — every Cursus reaction (boo / gasp / cheer / laugh / silence)
      // now has a crowd voice; silence is the mob's polite murmur.
      try {
        const crowdVoice = arenaCrowdForReaction(reaction.kind);
        if (crowdVoice) arenaAudio.playArenaCrowd(crowdVoice);
      } catch {
        // Sound is a nicety.
      }
    }
    prevCountRef.current = len;
    prevHilarityRef.current = h;
  }, [race.interventions.length, race.hilarity]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const initial = raceRef.current;
    const initialChamp = championshipRef.current;
    const initialCondition: RaceConditionId = initial.condition ?? 'clear';

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(44, 1, 0.1, 120);
    camera.position.set(0, 7.4, 24);
    camera.lookAt(0, 1.4, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: !lowFidelity,
      powerPreference: 'high-performance',
      alpha: false,
    });
    configureCinematicRenderer(renderer, {
      exposure: 1.1,
      pixelRatioCap: lowFidelity ? 1 : 2,
      shadows: !lowFidelity,
    });
    renderer.setPixelRatio(lowFidelity ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    container.appendChild(renderer.domElement);

    const houseKeyForColour = initialChamp?.phase === 'active' ? initialChamp.championKey : initial.playerKey;
    const houseEntrantForColour = initial.entrants.find((e) => e.key === houseKeyForColour);
    const stage: RaceStage = buildRaceStage(scene, {
      imperatorPresent: initial.imperatorPresent,
      condition: initialCondition,
      lowFidelity,
      reducedMotion,
      cursus: initial.cursus
        ? {
            series: initial.cursus.series,
            round: initial.cursus.round,
            houseColour: houseEntrantForColour?.colors?.bardingColor,
          }
        : null,
    });
    const ceremony: CursusCeremony = buildCursusCeremony(scene, {
      finishX: stage.finishX,
      lowFidelity,
      reducedMotion,
    });
    const vfx = new CombatVfxManager(scene);
    const raceCastAttachments: Array<{ root: THREE.Group; modelId: HighResModelId; desiredHeight: number }> = [];

    const imperator = buildArticulatedHumanoid({ archetype: 'imperator', scale: 1.15, castShadow: !lowFidelity });
    imperator.root.position.copy(stage.imperatorAnchor);
    imperator.root.rotation.y = 0;
    scene.add(imperator.root);
    const imperatorCtrl = createActorAnimController(imperator);
    if (!lowFidelity) enableRigShadows(imperator.root);

    const racerRigs: Array<{
      entrantKey: string;
      rig: ArticulatedActorRig;
      controller: ActorAnimController;
      laneZ: number;
      finishRank: number;
    }> = [];
    initial.entrants.forEach((entrant, index) => {
      const rig = rigFor(entrant, !lowFidelity);
      const laneZ = stage.laneZs[index] ?? 0;
      rig.root.position.set(stage.startX - index * 0.7, 0, laneZ);
      rig.root.rotation.y = Math.PI / 2;
      scene.add(rig.root);
      const controller = createActorAnimController(rig, { phaseOffset: index * 0.4 });
      if (!lowFidelity) enableRigShadows(rig.root);
      const skeletalModelId = skeletalModelForRaceEntrant(entrant, heirGendersRef.current);
      raceCastAttachments.push({
        root: rig.root,
        modelId: skeletalModelId,
        desiredHeight: skeletalDesiredHeightForRace(skeletalModelId, rig.scale),
      });
      racerRigs.push({ entrantKey: entrant.key, rig, controller, laneZ, finishRank: -1 });
    });

    const hound = buildArticulatedBeast({
      archetype: 'household_hound',
      furColor: 0x3a2a26,
      bardingColor: 0x6b1f24,
      eyeColor: 0xff3a24,
      scale: 0.95,
      hasSaddle: false,
      castShadow: !lowFidelity,
    });
    hound.root.position.set(stage.startX - 5, 0, 0);
    hound.root.rotation.y = Math.PI / 2;
    hound.root.visible = initial.starvingHellhound;
    scene.add(hound.root);
    const houndCtrl = createActorAnimController(hound, { phaseOffset: 0.9 });
    if (!lowFidelity) enableRigShadows(hound.root);
    const hazardHumanoid = buildArticulatedHumanoid({
      archetype: 'barbarian_raider',
      scale: 1.05,
      castShadow: !lowFidelity,
    });
    hazardHumanoid.root.position.set(stage.startX - 7, 0, 0);
    hazardHumanoid.root.rotation.y = Math.PI / 2;
    hazardHumanoid.root.visible = false;
    scene.add(hazardHumanoid.root);
    const hazardHumanoidCtrl = createActorAnimController(hazardHumanoid, { phaseOffset: 0.5 });
    if (!lowFidelity) enableRigShadows(hazardHumanoid.root);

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
      castShadow: !lowFidelity,
    });
    hazardLion.root.position.set(stage.startX - 6, 0, 0);
    hazardLion.root.rotation.y = Math.PI / 2;
    hazardLion.root.visible = false;
    scene.add(hazardLion.root);
    const hazardLionCtrl = createActorAnimController(hazardLion, { phaseOffset: 0.3 });
    if (!lowFidelity) enableRigShadows(hazardLion.root);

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
      castShadow: !lowFidelity,
    });
    hazardBreeder.root.position.set(stage.startX - 6, 0, 0);
    hazardBreeder.root.rotation.y = Math.PI / 2;
    hazardBreeder.root.visible = false;
    scene.add(hazardBreeder.root);
    const hazardBreederCtrl = createActorAnimController(hazardBreeder, { phaseOffset: 0.6 });
    if (!lowFidelity) enableRigShadows(hazardBreeder.root);

    const hazardSpouse = buildArticulatedHumanoid({
      archetype: 'spouse',
      scale: 1.0,
      armorColor: 0x8c2f36,
      castShadow: !lowFidelity,
    });
    hazardSpouse.root.position.set(stage.startX - 7, 0, 0);
    hazardSpouse.root.rotation.y = Math.PI / 2;
    hazardSpouse.root.visible = false;
    scene.add(hazardSpouse.root);
    const hazardSpouseCtrl = createActorAnimController(hazardSpouse, { phaseOffset: 0.2 });
    if (!lowFidelity) enableRigShadows(hazardSpouse.root);

    raceCastAttachments.push(
      { root: imperator.root, modelId: 'executioner', desiredHeight: skeletalDesiredHeightForRace('executioner', imperator.scale) },
      { root: hound.root, modelId: 'hound', desiredHeight: skeletalDesiredHeightForRace('hound', hound.scale) },
      { root: hazardHumanoid.root, modelId: 'executioner', desiredHeight: skeletalDesiredHeightForRace('executioner', hazardHumanoid.scale) },
      { root: hazardLion.root, modelId: 'lion', desiredHeight: skeletalDesiredHeightForRace('lion', hazardLion.scale) },
      { root: hazardBreeder.root, modelId: 'lion', desiredHeight: skeletalDesiredHeightForRace('lion', hazardBreeder.scale) },
      { root: hazardSpouse.root, modelId: 'vanguard', desiredHeight: skeletalDesiredHeightForRace('vanguard', hazardSpouse.scale) },
    );

    // High-resolution, skinned cast: racers, the pulvinar's Imperator, and the
    // released hazards all animate through the same GLB libraries as the city.
    const highResCast = new HighResCastLibrary(() => refreshRaceCast());
    function refreshRaceCast() {
      const host = container;
      if (!host) return;
      let applied = 0;
      for (const attachment of raceCastAttachments) {
        if (
          attachHighResClone(attachment.root, highResCast, attachment.modelId, {
            desiredHeight: attachment.desiredHeight,
          })
        ) {
          applied += 1;
        }
      }
      highResCast.pruneAnimators(new Set(raceCastAttachments.map((attachment) => attachment.root)));
      let skinnedMeshes = 0;
      for (const attachment of raceCastAttachments) {
        attachment.root.traverse((item) => {
          if ((item as THREE.SkinnedMesh).isSkinnedMesh) skinnedMeshes += 1;
        });
      }
      host.setAttribute('data-race-highres-eligible', String(raceCastAttachments.length));
      host.setAttribute('data-race-highres-applied', String(applied));
      host.setAttribute('data-race-highres-models', [...new Set(raceCastAttachments.map((a) => a.modelId))].join(','));
      host.setAttribute('data-race-highres-loaded', highResCast.loadedIds().join(','));
      host.setAttribute('data-race-skeletal-meshes', String(skinnedMeshes));
      host.setAttribute('data-race-skeletal-animators', String(highResCast.animatorCount()));
    }
    highResCast.preload();
    let lastRaceSkeletalAt = -1;
    const updateRaceSkeletal = (stepDt: number) => {
      const skeletal = highResCast.updateAnimations(stepDt, reducedMotion);
      if (elapsed - lastRaceSkeletalAt >= 0.2) {
        lastRaceSkeletalAt = elapsed;
        container.setAttribute('data-race-skeletal-animators', String(skeletal.animatorCount));
        container.setAttribute('data-race-skeletal-bones', String(skeletal.animatedBones));
        container.setAttribute('data-race-skeletal-moving', String(skeletal.movingCount));
        container.setAttribute('data-race-skeletal-motion', skeletal.maxBoneStep.toFixed(5));
        container.setAttribute('data-race-skeletal-states', JSON.stringify(skeletal.states));
      }
    };

    let raf = 0;
    const startedAt = performance.now();
    let last = startedAt;
    let elapsed = 0;
    let lastHitAt = -1;
    let lastInterventionCount = initial.interventions.length;
    let startOlaDone = false;
    let prevLoopHilarity = clampHilarity(initial.hilarity ?? 0);
    let resolvedAt = -1;
    let resolvedOutcome: CursusCeremonyOutcome = 'round';
    let resolvedMatched = false;
    let resultsReported = false;
    let finishFxDone = false;
    let finishAudioDone = false;
    let wheelTriggered = false;
    let petalsTriggered = false;
    let olaFinalDone = false;
    let ceremonyFxDone = false;
    let ceremonyMarksBuilt = false;
    const camStartPos = new THREE.Vector3();
    const camStartLook = new THREE.Vector3(0, 1.4, 0);
    const camLook = new THREE.Vector3(0, 1.4, 0);
    const camPosScratch = new THREE.Vector3();
    const camTargetScratch = new THREE.Vector3();
    const ceremonyMarks: Array<{
      entry: (typeof racerRigs)[number];
      target: THREE.Vector3;
      startPos: THREE.Vector3;
      rotY: number;
    }> = [];

    const render = (now: number) => {
      raf = requestAnimationFrame(render);
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      elapsed = Math.max(0, (now - startedAt) / 1000);
      const current = raceRef.current;
      const liveChamp = championshipRef.current;

      stage.setCrowdMood(moodRef.current.energy);
      stage.update(dt, elapsed);
      imperatorCtrl.update(dt, elapsed, false);

      const byKey = new Map(current.entrants.map((e) => [e.key, e]));

      if (current.status === 'resolved') {
        if (!resultsReported) {
          resultsReported = true;
          setPhase('results');
        }
        const lastRes = liveChamp?.lastResult ?? null;
        const matched =
          Boolean(current.cursus) &&
          Boolean(lastRes) &&
          lastRes!.series === current.cursus!.series &&
          lastRes!.round === current.cursus!.round;
        const isFinal = matched && lastRes!.kind === 'final';
        if (resolvedAt < 0) {
          resolvedAt = elapsed;
          resolvedMatched = matched;
          resolvedOutcome = isFinal
            ? lastRes!.championKey == null
              ? 'none'
              : lastRes!.houseChampion
                ? 'house'
                : 'rival'
            : 'round';
          camStartPos.copy(camera.position);
          camStartLook.copy(camLook);
          if (matched) {
            const championEntrant = lastRes!.championKey
              ? current.entrants.find((e) => e.key === lastRes!.championKey)
              : undefined;
            const posthumous =
              resolvedOutcome === 'house' && Boolean(championEntrant && championEntrant.alive === false);
            ceremony.show(resolvedOutcome, {
              posthumous,
              championColour: championEntrant?.colors?.bardingColor,
            });
            if (resolvedOutcome === 'house' && championEntrant && !lowFidelity) {
              const career = raceCareersRef.current?.[championEntrant.key];
              const subParts = ['Series ' + (lastRes!.series ?? 1)];
              if (career?.byname) subParts.push(career.byname);
              if ((career?.cursusTitles ?? 0) > 1) subParts.push('Cursus Champion ×' + (career?.cursusTitles ?? 0));
              ceremony.showNameplate(championEntrant.name, subParts.join(' · '), championEntrant.colors?.bardingColor);
            }
            if (isFinal && resolvedOutcome !== 'none') stage.triggerCeremonyWhip();
          }
        }
        current.finish.forEach((key, rank) => {
          const entry = racerRigs.find((r) => r.entrantKey === key);
          if (!entry) return;
          if (entry.finishRank >= 0) return;
          entry.finishRank = rank;
          entry.controller.setState('idle');
          entry.rig.root.position.x = stage.finishX + 1.2 + rank * 1.35;
          entry.rig.root.rotation.y = Math.PI / 2;
        });
        if (matched && isFinal && resolvedOutcome !== 'none' && !ceremonyMarksBuilt) {
          ceremonyMarksBuilt = true;
          const standings = lastRes!.standings ?? [];
          const topKeys = standings.slice(0, 3).map((s) => s.key);
          racerRigs.forEach((entry, idx) => {
            const ent = byKey.get(entry.entrantKey);
            const alive = Boolean(ent && ent.alive !== false);
            const rankIdx = topKeys.indexOf(entry.entrantKey);
            let target: THREE.Vector3;
            let rotY = 0;
            if (rankIdx >= 0 && alive) {
              const rank = (rankIdx + 1) as 1 | 2 | 3;
              target = new THREE.Vector3(ceremony.slotX(rank), ceremony.slotY(rank), 0);
              rotY = 0;
            } else if (alive) {
              target = new THREE.Vector3(ceremony.podiumX + 5.6 + idx * 1.05, 0, -3.4);
              rotY = Math.PI / 2;
            } else {
              target = new THREE.Vector3(ceremony.podiumX - 6.0 - idx * 0.9, 0, -3.4);
              rotY = Math.PI / 2;
            }
            ceremonyMarks.push({ entry, target, startPos: entry.rig.root.position.clone(), rotY });
          });
        }
        if (ceremonyMarks.length > 0) {
          const mk = reducedMotion ? 1 : smoothstep(0, 1, Math.min(1, (elapsed - resolvedAt) / 0.9));
          for (const mark of ceremonyMarks) {
            mark.entry.rig.root.position.lerpVectors(mark.startPos, mark.target, mk);
            mark.entry.rig.root.rotation.y = THREE.MathUtils.lerp(Math.PI / 2, mark.rotY, mk);
            mark.entry.controller.setState('idle');
          }
        }
        for (const entry of racerRigs) {
          const e = byKey.get(entry.entrantKey);
          if (e && e.alive === false) entry.controller.setState('defeat');
          entry.controller.update(dt, elapsed, false);
        }
        updateRaceSkeletal(dt);
        hound.root.visible = false;
        hazardLion.root.visible = false;
        hazardBreeder.root.visible = false;
        hazardSpouse.root.visible = false;
        hazardHumanoid.root.visible = false;
        ravens.visible = false;
        if (!finishFxDone) {
          finishFxDone = true;
          if (!(resolvedMatched && isFinal && resolvedOutcome === 'house')) {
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
        }
        // Wave 2 — the finish sting: victory fanfare + cheer for a house win,
        // the defeat drone + a gasp when the race goes to a rival. The bed is
        // faded before the fanfare so the horn and the mob land clean.
        if (!finishAudioDone) {
          finishAudioDone = true;
          try {
            const houseWon = current.finish[0] === (houseKeyForColour || initial.playerKey);
            arenaAudio.stopArenaAmbience();
            arenaAudio.playArenaHorn(houseWon ? 'victory' : 'defeat');
            arenaAudio.playArenaCrowd(houseWon ? 'cheer' : 'gasp');
          } catch {
            // Sound is a nicety.
          }
        }
        if (resolvedMatched) {
          const ct = elapsed - resolvedAt;
          const houseFinal = resolvedOutcome === 'house';
          if (ct >= 0.9 && !wheelTriggered) {
            wheelTriggered = true;
            ceremony.triggerWheel();
            if (houseFinal && !ceremonyFxDone) {
              ceremonyFxDone = true;
              vfx.spawnShockwaveRing({
                position: new THREE.Vector3(ceremony.podiumX, 0.12, 0),
                color: 0xd4a44a,
                maxRadius: 6.0,
                duration: 1.2,
              });
              if (!lowFidelity) {
                for (const side of [-2.2, 2.2]) {
                  vfx.spawnHitBurst({
                    position: new THREE.Vector3(ceremony.podiumX + side, 2.6, 0.6),
                    color: 0xf5dba0,
                    count: 32,
                    speed: 4.0,
                    duration: 1.1,
                  });
                }
              }
            }
          }
          if (ct >= 1.3 && !petalsTriggered) {
            petalsTriggered = true;
            if (houseFinal) ceremony.triggerPetals(lastRes!.series ?? 1);
          }
          if (ct >= 1.8 && !olaFinalDone) {
            olaFinalDone = true;
            if (houseFinal) stage.triggerCrowdWave();
          }
        }
        const useCeremonyCam = resolvedMatched && isFinal;
        const camSpec = useCeremonyCam ? CEREMONY_CAM : FINISH_CAM;
        camPosScratch.set(stage.finishX + camSpec.pos[0], camSpec.pos[1], camSpec.pos[2]);
        camTargetScratch.set(stage.finishX + camSpec.target[0], camSpec.target[1], camSpec.target[2]);
        const duration = useCeremonyCam ? 1.3 : 0.8;
        const k = reducedMotion ? 1 : smoothstep(0, 1, Math.min(1, (elapsed - resolvedAt) / duration));
        camera.position.lerpVectors(camStartPos, camPosScratch, k);
        camLook.lerpVectors(camStartLook, camTargetScratch, k);
        if (useCeremonyCam && resolvedOutcome === 'house' && !reducedMotion && !lowFidelity) {
          camera.position.x += Math.sin(elapsed * 0.25) * 0.45;
        }
        camera.lookAt(camLook);
        const exposureTarget = useCeremonyCam
          ? resolvedOutcome === 'house'
            ? 1.22
            : resolvedOutcome === 'rival'
              ? 0.96
              : 0.82
          : 1.1;
        renderer.toneMappingExposure = THREE.MathUtils.lerp(1.1, exposureTarget, k);
        ceremony.update(dt, elapsed);
        vfx.update(dt, false);
        renderer.render(scene, camera);
        return;
      }

      if (initial.cursus && !startOlaDone && elapsed > 0.4) {
        startOlaDone = true;
        stage.triggerCrowdWave();
        try {
          arenaAudio.playArenaCrowd('cheer');
        } catch {
          // Sound is a nicety.
        }
      }
      const currentH = clampHilarity(current.hilarity ?? 0);
      if (currentH > prevLoopHilarity) {
        const gain = currentH - prevLoopHilarity;
        const bandNow = cursusHilarityBand(currentH).index;
        const bandPrev = cursusHilarityBand(prevLoopHilarity).index;
        if (gain >= 4) stage.triggerLaughRipple(Math.max(0.25, Math.min(1, gain / 18)));
        if (gain >= 4 && !lowFidelity && !reducedMotion) {
          const packX =
            racerRigs.reduce((sum, r) => sum + r.rig.root.position.x, 0) / Math.max(1, racerRigs.length);
          vfx.spawnFloatingCallout({
            text: gain >= 12 ? 'HA HA HA!' : gain >= 7 ? 'HA HA!' : 'HA!',
            position: new THREE.Vector3(packX, 3.1, 0),
            color: '#F5DBA0',
            duration: 0.9,
            riseDistance: 0.7,
            scale: 0.85,
          });
        }
        if (bandNow >= 2 && bandPrev < 2) stage.triggerCrowdWave();
      }
      prevLoopHilarity = currentH;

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
        if (p >= 1) entry.controller.setState('idle');
        else entry.controller.setState('move');
        entry.controller.update(dt, elapsed, false);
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
      updateRaceSkeletal(dt);

      const targetCamX = stage.startX + (stage.finishX - stage.startX) * progress * 0.35;
      camera.position.x = THREE.MathUtils.lerp(camera.position.x, targetCamX * 0.25, dt * 1.2);
      camera.position.z = THREE.MathUtils.lerp(camera.position.z, 24 - progress * 3, dt * 1.2);
      camLook.set(targetCamX * 0.4, 1.4, 0);
      camera.lookAt(camLook);
      ceremony.update(dt, elapsed);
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
      for (const key of ['data-race-highres-eligible', 'data-race-highres-applied', 'data-race-highres-models', 'data-race-highres-loaded', 'data-race-skeletal-meshes', 'data-race-skeletal-animators', 'data-race-skeletal-bones', 'data-race-skeletal-moving', 'data-race-skeletal-motion', 'data-race-skeletal-states']) container.removeAttribute(key);
      highResCast.dispose();
      ceremony.dispose();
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
  const condition: RaceConditionId = race.condition ?? 'clear';
  const conditionDef = RACE_CONDITIONS[condition];
  const conditionArt = CONDITION_ART[condition];
  const hilarity = hilarityNow;
  const band = cursusHilarityBand(hilarity);
  const bandArt = HILARITY_BAND_ART[band.id];
  const tier = cursusMomentumTier(activeChampionship ? activeChampionship.momentum : 0);
  const tierArt = MOMENTUM_ART[momentumArtId(tier.id)];
  const cursusInfo = race.cursus ?? null;
  const roundDef = cursusInfo ? CURSUS_ROUNDS[cursusInfo.round - 1] ?? CURSUS_ROUNDS[0] : null;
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
  const avgSpeed = race.entrants.length
    ? race.entrants.reduce((sum, e) => sum + e.speed, 0) / race.entrants.length
    : 1;
  const winOdds = (e: RaceEvent['entrants'][number]) => Math.max(1.3, 2.2 - (e.speed - avgSpeed) / 60);
  const selectedEntrant = race.entrants.find((e) => e.key === selectedTarget) ?? player;

  const houseKey = activeChampionship?.championKey || race.playerKey;
  const houseEntrant = race.entrants.find((e) => e.key === houseKey);
  const bynameIsFinalWinner = race.status === 'resolved' && lastResult?.kind === 'final' && lastResult.championKey != null;
  const stripName = bynameIsFinalWinner
    ? (lastResult?.championName ?? '')
    : houseEntrant?.name ?? player?.name ?? 'Your racer';
  const stripKey = bynameIsFinalWinner ? (lastResult?.championKey ?? houseKey) : houseKey;
  const stripCareer = raceCareers?.[stripKey];
  const stripByname = stripCareer?.byname ?? '';
  const stripTitles = stripCareer?.cursusTitles ?? 0;

  const crueltyCount = race.interventions.filter((i) => i.kind === 'decapitate' || i.kind === 'familicide').length;
  const mercyCount = race.interventions.filter((i) => i.kind === 'aid' || i.kind === 'nourish' || i.kind === 'motivate').length;
  const hazardBonus = (race.hazards?.length ?? 0) * 10 + ((race.hazards ?? []).some((h) => h.kind === 'hellhound') ? 10 : 0);
  const projectedHumiliation = race.entrants.reduce((sum, e) => sum + e.humiliation, 0);
  const throneProjection = cursusThroneLedger({
    mood,
    crueltyCount,
    mercyCount,
    hazardBonus,
    humiliation: projectedHumiliation,
    playerWon: false,
  });

  const matchedCeremony =
    race.status === 'resolved' &&
    Boolean(race.cursus) &&
    Boolean(lastResult) &&
    lastResult!.series === race.cursus!.series &&
    lastResult!.round === race.cursus!.round;
  const houseWon = race.finish[0] === race.playerKey && player?.alive !== false;
  const openPlace = player?.alive === false ? 0 : race.finish.indexOf(race.playerKey) + 1;
  const resolvedHousePlace = matchedCeremony ? (lastResult?.housePlace ?? 0) : openPlace;
  const houseActs = race.interventions.filter((i) => i.targetKey === race.playerKey);
  const lastHouseAct = houseActs[houseActs.length - 1];
  let dnfCause: 'overdose' | 'hazard' | 'cruelty' | 'unknown' = 'unknown';
  if (resolvedHousePlace === 0) {
    if (lastHouseAct && lastHouseAct.kind.startsWith('dose_') && lastHouseAct.label.startsWith('Overdose ')) dnfCause = 'overdose';
    else if (lastHouseAct && (lastHouseAct.kind === 'decapitate' || lastHouseAct.kind === 'familicide')) dnfCause = 'cruelty';
    else if ((race.hazards?.length ?? 0) > 0) dnfCause = 'hazard';
  }
  const booResult = cursusSoftnessBoos(race.interventions, race.imperatorMood ?? 'pragmatic');
  const beatFinalHilarity = matchedCeremony ? (lastResult?.hilarity ?? hilarity) : hilarity;
  const beat: CursusPostRaceBeat = cursusPostRaceBeat({
    isChampionship: matchedCeremony,
    isFinal: matchedCeremony && lastResult?.kind === 'final',
    houseChampion: Boolean(lastResult?.houseChampion),
    championExists: lastResult?.championKey != null,
    series: lastResult?.series ?? race.cursus?.series ?? 0,
    championName: lastResult?.championName ?? '',
    championPoints: lastResult?.standings?.[0]?.points ?? 0,
    houseName: player?.name ?? 'Your racer',
    houseWon,
    housePlace: resolvedHousePlace,
    houseDnfCause: dnfCause,
    finalHilarity: beatFinalHilarity,
    booCount: booResult.count,
    booPenalty: booResult.penalty,
    dividend: lastResult?.dividend ?? 0,
    placementPurse: lastResult?.placementPurse ?? 0,
  });

  const receipts: string[] = [];
  if (matchedCeremony) {
    receipts.push(
      'Hilarity dividend +' + (lastResult?.dividend ?? 0) + ' DA (final Hilarity ' + beatFinalHilarity +
        ' · ' + HILARITY_BAND_ART[cursusHilarityBand(beatFinalHilarity).id].label + ').'
    );
  }
  if (booResult.count > 0) {
    receipts.push(
      mood === 'benevolent'
        ? 'The mob booed ' + booResult.count + '×, but the Imperator’s glare waived the price.'
        : 'The mob booed softness ' + booResult.count + '× (Momentum −' + booResult.penalty + ').'
    );
  }
  receipts.push(
    cursusThroneLedger({
      mood,
      crueltyCount,
      mercyCount,
      hazardBonus,
      humiliation: projectedHumiliation,
      playerWon: houseWon,
    }).line
  );
  const roundLedger = cursusRoundLedger({
    interventions: race.interventions,
    hazards: race.hazards,
    imperatorMood: race.imperatorMood,
  });
  receipts.push(
    'The Price of the Sand — cruelty ' + roundLedger.crueltyCount + ' · mercy ' + roundLedger.mercyCount +
      ' · schemes ' + roundLedger.schemeCount + ' · hazards ' + roundLedger.hazardCount +
      ' · ethics ' + signed(roundLedger.ethicsDelta) + ' · suspicion ' + signed(roundLedger.suspicionDelta) + '.'
  );
  if (roundLedger.mercyCount > 0) {
    const aidN = race.interventions.filter((i) => i.kind === 'aid').length;
    const motN = race.interventions.filter((i) => i.kind === 'motivate').length;
    const norN = race.interventions.filter((i) => i.kind === 'nourish').length;
    const cooled = 3 * aidN + 2 * motN + 3 * norN;
    const imperatorPay = mood === 'benevolent' ? '+10 each' : mood === 'sadistic' ? '−5 each' : '0';
    receipts.push(
      'Mercy ' + roundLedger.mercyCount + '×: the mob cooled ' + cooled + ' Hilarity; the Imperator ' + imperatorPay +
        '. Grants: aid +10/+10 ×' + aidN + ' · motivate +8/+8 ×' + motN + ' · nourish +4/+10 ×' + norN + '.'
    );
  }
  const alcoholActs = race.interventions.filter((i) => i.kind === 'dose_alcohol' || i.kind === 'sabotage_alcohol').length;
  if (alcoholActs > 0 && tavernForecastData) {
    receipts.push(
      'The cellar: ' + alcoholActs + ' cup(s) on the sand; next cycle’s forecast ' + tavernForecastData.sold +
        ' cups × ' + tavernForecastData.pricePerDrink + ' DA = ' + tavernForecastData.revenue + ' DA.'
    );
  }

  const deltaText =
    deltaInfo == null
      ? ''
      : deltaInfo.value > 0
        ? '+' + deltaInfo.value
        : deltaInfo.value < 0
          ? '−' + Math.abs(deltaInfo.value)
          : '+0';

  const priorKinds = race.interventions.map((i) => i.kind);
  const hazardsOnTrack = (race.hazards ?? []).length;
  const nextConditionId =
    matchedCeremony && lastResult && lastResult.kind === 'round'
      ? championship?.conditions?.[lastResult.round]
      : undefined;
  const nextConditionName = nextConditionId ? RACE_CONDITIONS[nextConditionId].name : '';
  const keyframes =
    '@keyframes cursus-delta { 0% { opacity: 0; transform: translateY(4px); } 15% { opacity: 1; } 100% { opacity: 0; transform: translateY(-12px); } } ' +
    '@keyframes cursus-haze { 0% { background-position: 0 0; } 100% { background-position: 0 7px; } }';

  return (
    <div className="fixed inset-0 z-[70] flex flex-col bg-[#05060a]/96" role="dialog" aria-modal="true">
      <style>{keyframes}</style>
      <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-2.5 border-b border-[#3B322B]">
        <div>
          <h2 className="font-display text-lg text-[#F5DBA0]">Ludi Cursus — the Beast &amp; Household Race</h2>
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
        {condition === 'heat' && !lowFidelity && !reducedMotion && (
          <div
            data-testid="race-heat-haze"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              backgroundImage:
                'repeating-linear-gradient(0deg, rgba(255,170,100,0.05) 0px, rgba(255,170,100,0.05) 3px, transparent 3px, transparent 7px)',
              animation: 'cursus-haze 1.5s linear infinite',
            }}
          />
        )}
        <CinematicOverlay intensity={0.5} />
        <div className="absolute top-3 left-1/2 -translate-x-1/2 pointer-events-none w-full max-w-3xl px-4 space-y-1">
          {cursusInfo && (
            <div
              data-testid="race-cursus-banner"
              data-series={cursusInfo.series}
              data-round={cursusInfo.round}
              className="rounded border border-[#6E5327] bg-[linear-gradient(90deg,rgba(140,47,54,0.42),rgba(11,10,12,0.88)_46%)] px-3 py-1.5 border-l-[3px]"
              style={{ borderLeftColor: '#' + ((houseEntrant?.colors?.bardingColor ?? 0xd4a44a) >>> 0).toString(16).padStart(6, '0') }}
            >
              <div className="font-mono-num text-[9px] uppercase tracking-[0.24em] text-[#C89B54]">
                CURSUS CHAMPIONSHIP · SERIES {cursusInfo.series}
              </div>
              <div data-testid="race-cursus-steps" className="flex items-start justify-center gap-1 my-0.5">
                {[1, 2, 3].map((r) => {
                  const st = r < cursusInfo.round ? 'done' : r === cursusInfo.round ? 'current' : 'upcoming';
                  const rd = CURSUS_ROUNDS[r - 1];
                  const condId = championship?.conditions?.[r - 1];
                  const condName = condId ? RACE_CONDITIONS[condId].name : '';
                  return (
                    <React.Fragment key={r}>
                      {r > 1 && <span className="h-px w-4 bg-[#6E5327] mt-2" aria-hidden="true" />}
                      <div data-testid={'race-cursus-step-' + r} data-state={st} data-condition={condId ?? ''} className="text-center">
                        <span
                          className={
                            'inline-flex h-4 w-4 items-center justify-center rounded-full font-display text-[9px] ' +
                            (st === 'done'
                              ? 'bg-[#D4A44A] text-[#0B0A0C]'
                              : st === 'current'
                                ? 'border border-[#D4A44A] text-[#F5DBA0]'
                                : 'border border-[#3B322B] text-[#6B6258]')
                          }
                        >
                          {['I', 'II', 'III'][r - 1]}
                        </span>
                        <div className="text-[8px] text-[#F5DBA0]">{rd.name.replace('The ', '')}</div>
                        <div className="text-[8px] text-[#8B7B63]">{condName}</div>
                      </div>
                    </React.Fragment>
                  );
                })}
              </div>
              <div data-testid="race-cursus-round" className="font-mono-num text-[10px] text-[#C6BAA6] text-center">
                Cursus Championship · Round {cursusInfo.round} of 3 — {roundDef?.name ?? ''}
              </div>
              {activeChampionship && (
                <div
                  data-testid="race-cursus-momentum"
                  data-momentum={activeChampionship.momentum}
                  data-tier={tier.id}
                  className="font-mono-num text-[9px] text-center mt-0.5"
                  style={{ color: tierArt.colour }}
                >
                  MOMENTUM {activeChampionship.momentum} · {tier.name}{' '}
                  {tier.speed > 0 ? '+' + tier.speed + ' Speed, ' + tier.comedy + ' Comedy' : 'no favour'}
                </div>
              )}
            </div>
          )}

          <div className="bg-[#0B0A0C]/85 border border-[#3B322B] rounded px-3 py-1.5 font-mono-num text-[11px] text-[#C6BAA6] text-center">
            {race.title} · {player?.name ?? 'Your racer'} in lane {race.entrants.findIndex((e) => e.key === race.playerKey) + 1}
            {race.starvingHellhound ? ' · run faster, or be chewed' : ''}
          </div>
          <div
            data-testid="race-byname-strip"
            data-byname={stripByname}
            className="font-mono-num text-[10px] flex flex-wrap items-center justify-center gap-1"
          >
            <span className="text-[#F5DBA0]">{stripName}</span>
            {stripByname ? (
              <>
                <span className="text-[#8B7B63]">·</span>
                <span className="italic font-display text-[#E6C7F5]">{stripByname}</span>
              </>
            ) : (
              <span className="text-[#8B7B63]">Unproven</span>
            )}
            {stripTitles > 0 && (
              <span
                data-testid="race-byname-title-chip"
                className="ml-1 inline-flex items-center gap-1 rounded-full border border-[#6E5327] bg-[#241B14] px-1.5 py-px font-mono-num text-[9px] uppercase tracking-[0.14em] text-[#F5DBA0]"
              >
                <WheelGlyph className="h-2.5 w-2.5" />
                Cursus Champion ×{stripTitles}
              </span>
            )}
          </div>
          <div
            className="bg-[#0B0A0C]/80 border border-[#473A2B] rounded px-3 py-0.5 text-center font-mono-num text-[10px] text-[#D4A44A]"
            style={{ borderColor: conditionArt.tint }}
          >
            <span>{conditionDef.name} — {conditionDef.effect}</span>{' '}
            <span
              data-testid="race-condition-bonus"
              className="rounded-full border px-1.5 py-px text-[9px] font-mono-num"
              style={{ color: conditionArt.colour, borderColor: conditionArt.border }}
            >
              {conditionArt.chip}
            </span>
          </div>

          {race.hilarity !== undefined && (
            <div
              data-testid="race-hilarity"
              role="meter"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={hilarity}
              data-hilarity={hilarity}
              data-hilarity-band={band.id}
              data-hilarity-max={hilarity >= 100 ? 'true' : undefined}
              className="rounded border border-[#3B322B] bg-[#0B0A0C]/85 px-3 py-1.5"
            >
              <div className="flex items-center justify-between gap-2 font-mono-num text-[10px]">
                <div>
                  <span className="text-[#F5DBA0]">Hilarity {hilarity}/100</span>
                  <span className="text-[#8B7B63]"> · </span>
                  <span data-testid="race-hilarity-band" data-band-index={band.index} data-band-id={band.id} style={{ color: bandArt.colour }}>
                    {bandArt.label}
                  </span>
                </div>
                {running && deltaInfo && (
                  <span
                    key={deltaInfo.key}
                    data-testid="race-hilarity-delta"
                    data-delta={String(deltaInfo.value)}
                    className="font-mono-num text-[11px]"
                    style={{ color: deltaInfo.value >= 0 ? '#F08E8E' : '#7CE0C9', animation: 'cursus-delta 1.1s ease-out forwards' }}
                  >
                    {deltaText}
                  </span>
                )}
              </div>
              <div className="relative h-2 rounded-full bg-[#15121A] border border-[#3B322B] overflow-hidden mt-1">
                <div
                  data-testid="race-hilarity-bar"
                  data-value={hilarity}
                  style={{
                    height: '100%',
                    width: Math.max(0, Math.min(100, hilarity)) + '%',
                    background: HILARITY_RAMP,
                    transition: 'width 220ms ease-out',
                    boxShadow: hilarity >= 75 ? '0 0 10px rgba(240,142,142,0.45)' : undefined,
                  }}
                />
                {[25, 50, 75].map((tick) => (
                  <span key={tick} aria-hidden="true" className="absolute top-0 bottom-0 w-px bg-[#3B322B]" style={{ left: tick + '%' }} />
                ))}
              </div>
              <div className="flex justify-between font-mono-num text-[8px] text-[#8B7B63] mt-0.5">
                <span>0</span>
                <span>Tittering ↑ at 25</span>
                <span>Howling ↑ at 50</span>
                <span>Hysterical ↑ at 75</span>
              </div>
            </div>
          )}

          {running && (
            <>
              <div data-testid="race-throne-ledger" className="bg-[#0B0A0C]/80 border border-[#473A2B] rounded px-3 py-0.5 text-center font-mono-num text-[9px] text-[#D4A44A]">
                Projected {throneProjection.line}
              </div>
              {viceHeat != null && (
                <div data-testid="race-vice-heat" className="font-mono-num text-[9px] text-[#F08E8E] text-center">
                  Vice heat {viceHeat}/100
                </div>
              )}
              {tavernForecastData && (
                <div data-testid="race-tavern-forecast" className="font-mono-num text-[9px] text-[#7CE0C9] text-center">
                  Tavern forecast next cycle: {tavernForecastData.sold} cups × {tavernForecastData.pricePerDrink} DA = {tavernForecastData.revenue} DA · crowd fervor {tavernForecastData.crowdFervor} · ×{tavernForecastData.moodDrink} mood
                </div>
              )}
            </>
          )}

          <div className="bg-[#0B0A0C]/80 border border-[#473A2B] rounded px-3 py-1 text-center">
            <div className="font-mono-num text-[10px] text-[#E6C7F5]">{crowdLine}</div>
            {running && race.interventions.length > 0 && reactionInfo && (
              <div data-testid="race-crowd-reaction" className="font-mono-num text-[10px] text-[#E6C7F5] mt-0.5">
                {reactionInfo.line}
              </div>
            )}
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
                ] as Array<[RaceInterventionKind, string, string]>).map(([kind, label, colour]) => {
                  const boosted = isHilarityBoosted(condition, kind);
                  return (
                    <button
                      key={kind}
                      type="button"
                      data-hilarity-boosted={boosted ? 'true' : undefined}
                      title={boosted ? 'Boosted ×1.25 by ' + conditionDef.name : undefined}
                      onClick={() => onInterveneRef.current(kind, selectedTarget)}
                      className="px-2.5 py-1 rounded text-[10px] font-display uppercase tracking-wider border bg-[#15121A] hover:bg-[#221B24]"
                      style={{ borderColor: colour, color: colour }}
                    >
                      {boosted && <span aria-hidden="true" className="text-[#F5DBA0] mr-0.5">▴</span>}
                      {label}
                    </button>
                  );
                })}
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
                  const cost = raceHazardCost(kind, hazardsOnTrack);
                  const preview = cursusHazardPreview({ kind, hazardsOnTrack, priorKinds, houseStreak, condition });
                  const boosted = isHilarityBoosted(condition, kind);
                  return (
                    <button
                      key={kind}
                      type="button"
                      disabled={active}
                      data-testid={'race-hazard-preview-' + kind}
                      data-hilarity-boosted={boosted ? 'true' : undefined}
                      title={'+' + preview.hilarity + ' hilarity · ' + preview.warning + ' · ' + preview.cost + ' DA'}
                      onClick={() => onUnleashHazard(kind)}
                      className="px-2 py-0.5 rounded text-[9px] font-mono-num uppercase border border-[#6E5327] bg-[#1A1410] text-[#E0B04E] hover:border-[#D4A44A] disabled:opacity-40"
                    >
                      {boosted && <span aria-hidden="true" className="text-[#F5DBA0] mr-0.5">▴</span>}
                      {active ? label + ' ✓' : label + ' · ' + cost + ' DA'}
                    </button>
                  );
                })}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-mono-num text-[9px] uppercase tracking-wider text-[#C89B54]">Dose target:</span>
                {(['alcohol', 'soma', 'nectar', 'dust'] as Array<'alcohol' | 'soma' | 'nectar' | 'dust'>).map((substance) => {
                  const risk = cursusOverdoseRisk(substance, (selectedEntrant?.doses ?? 0) + 1, selectedEntrant?.withdrawal ?? 0);
                  const shownRisk = Math.min(100, Math.round(risk));
                  const boosted = isHilarityBoosted(condition, ('dose_' + substance) as RaceInterventionKind);
                  return (
                    <button
                      key={substance}
                      type="button"
                      data-testid={'race-overdose-risk-' + substance}
                      data-hilarity-boosted={boosted ? 'true' : undefined}
                      title={'Next dose: ' + shownRisk + '% overdose · collapses at dose ≥ 2 (or stamina ≤ 20, withdrawal ≥ 50)'}
                      onClick={() => onDose(substance, selectedTarget)}
                      className="px-2 py-0.5 rounded text-[9px] font-mono-num uppercase border border-[#3DA68F]/70 bg-[#102422] text-[#7CE0C9] hover:border-[#3EE8D2]"
                    >
                      {boosted && <span aria-hidden="true" className="text-[#F5DBA0] mr-0.5">▴</span>}
                      {substance} · {shownRisk}%
                    </button>
                  );
                })}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-mono-num text-[9px] uppercase tracking-wider text-[#C89B54]">Sabotage rival:</span>
                {(['chemical', 'alcohol', 'comfort'] as Array<'chemical' | 'alcohol' | 'comfort'>).map((method) => {
                  const boosted = isHilarityBoosted(condition, ('sabotage_' + method) as RaceInterventionKind);
                  return (
                    <button
                      key={method}
                      type="button"
                      data-hilarity-boosted={boosted ? 'true' : undefined}
                      title={boosted ? 'Boosted ×1.5 by ' + conditionDef.name : undefined}
                      onClick={() => onSabotage(method, selectedTarget)}
                      className="px-2 py-0.5 rounded text-[9px] font-mono-num uppercase border border-[#B83232]/70 bg-[#241317] text-[#F4B4B8] hover:border-[#F08E8E]"
                    >
                      {boosted && <span aria-hidden="true" className="text-[#F5DBA0] mr-0.5">▴</span>}
                      {method}
                    </button>
                  );
                })}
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

        {race.status === 'resolved' && matchedCeremony && lastResult && (
          <CursusCeremonyCard
            race={race}
            last={lastResult}
            career={lastResult.championKey ? raceCareers?.[lastResult.championKey] : undefined}
            beat={beat}
            receipts={receipts}
            nextConditionName={nextConditionName}
            onClose={onClose}
          />
        )}

        {race.status === 'resolved' && !matchedCeremony && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="bg-[#0B0A0C]/94 border-2 border-[#D4A44A] rounded-xl px-6 py-5 max-w-2xl w-full mx-4 shadow-[0_0_80px_rgba(212,164,74,0.35)] pointer-events-auto max-h-[86%] overflow-y-auto">
              <div className="font-mono-num text-[10px] uppercase tracking-[0.28em] text-[#3EE8D2]">Official Finish</div>
              <div data-testid="race-post-race-beat" className="font-display text-2xl text-[#F5DBA0] mt-1">
                {beat.headline}
              </div>
              {beat.id !== 'open_race' && beat.subline && (
                <div className="font-mono-num text-[11px] text-[#C6BAA6] mt-1">{beat.subline}</div>
              )}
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
              <div
                data-testid="race-post-race-receipt"
                className="mt-2 rounded border border-[#3B322B] bg-[#15121A] px-2 py-1 font-mono-num text-[10px] text-[#C6BAA6] space-y-0.5"
              >
                {receipts.map((line, i) => (
                  <div key={i}>{line}</div>
                ))}
              </div>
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

function clampInt(v: number, lo: number, hi: number): number {
  if (!Number.isFinite(v)) return lo;
  return Math.max(lo, Math.min(hi, Math.floor(v)));
}

interface CursusCeremonyCardProps {
  race: RaceEvent;
  last: CursusRoundResult;
  career?: RaceCareer;
  beat: CursusPostRaceBeat;
  receipts: string[];
  nextConditionName?: string;
  onClose: () => void;
}

const CursusCeremonyCard: React.FC<CursusCeremonyCardProps> = ({ race, last, career, beat, receipts, nextConditionName, onClose }) => {
  const isFinal = last.kind === 'final';
  const outcome: 'house' | 'rival' | 'none' = isFinal
    ? last.championKey == null
      ? 'none'
      : last.houseChampion
        ? 'house'
        : 'rival'
    : last.housePlace === 1
      ? 'house'
      : 'rival';
  const championEntrant = last.championKey ? race.entrants.find((e) => e.key === last.championKey) : undefined;
  const posthumous = outcome === 'house' && isFinal && Boolean(championEntrant && championEntrant.alive === false);
  const top = last.standings?.[0];
  const championName = last.championName ?? championEntrant?.name ?? '';
  const roundDef = CURSUS_ROUNDS[clampInt(last.round, 1, 3) - 1];
  const tier = cursusMomentumTier(last.momentumAfter ?? 0);
  const houseName = race.entrants.find((e) => e.key === race.playerKey)?.name ?? 'Your racer';
  const nextRoundDef = last.round < 3 ? CURSUS_ROUNDS[last.round] : null;
  const hilarityShown = last.hilarity ?? 0;
  const borderClass =
    outcome === 'house' && isFinal
      ? 'border-[#D4A44A] shadow-[0_0_80px_rgba(212,164,74,0.35)]'
      : outcome === 'rival' && isFinal
        ? 'border-[#8C8A84] shadow-none'
        : !isFinal
          ? 'border-[#D4A44A] shadow-[0_0_50px_rgba(212,164,74,0.22)]'
          : 'border-[#4A443C] shadow-none';
  const podiumRows = (last.standings ?? []).slice(0, 3);
  const remainingRows = (last.standings ?? []).slice(3);
  const awardsEmpty =
    outcome === 'rival'
      ? 'No house awards. A rival wears the Golden Cursus.'
      : outcome === 'none'
        ? 'No awards — the laurel is withheld.'
        : 'No house racer reached the final three.';

  return (
    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
      <div
        data-testid="race-ceremony"
        data-ceremony={isFinal ? 'final' : 'round'}
        data-outcome={outcome}
        data-series={last.series}
        data-round={last.round}
        data-posthumous={posthumous ? 'true' : undefined}
        className={
          'bg-[#0B0A0C]/94 border-2 rounded-xl px-6 py-5 w-full mx-4 pointer-events-auto max-h-[86%] overflow-y-auto ' +
          (isFinal ? 'max-w-2xl ' : 'max-w-xl ') +
          borderClass
        }
      >
        {!isFinal ? (
          <>
            <div className="font-mono-num text-[10px] uppercase tracking-[0.24em] text-[#C89B54] text-center">
              ROUND {last.round} OF 3 SETTLED · SERIES {last.series}
            </div>
            <h2 data-testid="race-ceremony-title" className="font-display text-2xl text-[#F5DBA0] text-center mt-1">
              {roundDef.name}
            </h2>
            <div className="text-center font-mono-num text-[11px] text-[#C6BAA6] mt-1">
              {houseName} places {roundPlaceLabel(last.housePlace ?? 0)} — {last.pointsAwarded ?? 0} pts
            </div>
            <div data-testid="race-ceremony-awards" className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-1.5 font-mono-num text-[10px]">
              <div data-testid="race-ceremony-round-purse" className="rounded border border-[#3B322B] bg-[#15121A] px-2 py-1">
                Round purse <span className="text-[#7CE0C9]">+{last.placementPurse ?? 0} DA</span>
              </div>
              <div data-testid="race-ceremony-dividend" className="rounded border border-[#3B322B] bg-[#15121A] px-2 py-1">
                Hilarity <span className="text-[#E6C7F5]">{hilarityShown}/100</span> → <span className="text-[#7CE0C9]">+{last.dividend ?? 0} DA</span>
              </div>
              <div data-testid="race-ceremony-momentum" className="rounded border border-[#3B322B] bg-[#15121A] px-2 py-1">
                Momentum <span className="text-[#F5DBA0]">{last.momentumBefore ?? 0} → {last.momentumAfter ?? 0}</span> · {tier.name}
              </div>
              <div className="rounded border border-[#3B322B] bg-[#15121A] px-2 py-1">
                Round {last.round} of 3 — {roundDef.name}
              </div>
              {nextRoundDef && (
                <div className="rounded border border-[#3B322B] bg-[#15121A] px-2 py-1 sm:col-span-2">
                  Next Round {last.round + 1} of 3 — {nextRoundDef.name}
                  {(nextConditionName || last.condition) && (
                    <span className="text-[#8B7B63]">
                      {' '}· {nextConditionName || (last.condition ? RACE_CONDITIONS[last.condition].name : '')}
                    </span>
                  )}
                </div>
              )}
              <div className="rounded border border-[#3B322B] bg-[#15121A] px-2 py-1 sm:col-span-2">
                Race top three:{' '}
                {race.finish.slice(0, 3).map((key, i) => {
                  const e = race.entrants.find((x) => x.key === key);
                  return (i > 0 ? ' · ' : '') + (i + 1) + '. ' + (e?.name ?? key);
                })}
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="flex flex-col items-center text-center">
              <div className="font-mono-num text-[10px] uppercase tracking-[0.28em] text-[#C89B54] flex items-center gap-1.5">
                {outcome === 'none' ? <BrokenWreathIcon className="h-4 w-4" /> : <GoldenCursusIcon className="h-4 w-4" />}
                THE GOLDEN CURSUS
              </div>
              {outcome !== 'none' && <LaurelDivider className="h-4 w-48 text-[#D4A44A]" />}
              <h2
                data-testid="race-ceremony-title"
                className={
                  'font-display text-3xl sm:text-4xl mt-1 ' +
                  (outcome === 'rival' ? 'text-[#CFC7B8]' : outcome === 'none' ? 'text-[#B8AFA0]' : 'text-[#F5DBA0]')
                }
              >
                {outcome === 'none' ? 'No champion is crowned' : 'Cursus Champion, Series ' + last.series}
              </h2>
              {outcome !== 'none' && (
                <>
                  <div data-testid="race-ceremony-champion" className="font-display text-2xl text-[#F5DBA0] mt-1">
                    {championName}
                    {(posthumous || (championEntrant && championEntrant.alive === false)) && (
                      <span className="text-[#8B7B63] ml-1" aria-label="deceased">†</span>
                    )}
                  </div>
                  {(career?.byname || (outcome === 'house' && (career?.cursusTitles ?? 0) > 0)) && (
                    <div className="flex flex-wrap items-center justify-center gap-2 mt-0.5">
                      {career?.byname && (
                        <span data-testid="race-ceremony-byname" className="italic font-display text-[#E6C7F5] text-base">
                          {career.byname}
                        </span>
                      )}
                      {outcome === 'house' && (career?.cursusTitles ?? 0) > 0 && (
                        <span
                          data-testid="race-ceremony-title-chip"
                          className="ml-1 inline-flex items-center gap-1 rounded-full border border-[#6E5327] bg-[#241B14] px-1.5 py-px font-mono-num text-[9px] uppercase tracking-[0.14em] text-[#F5DBA0]"
                        >
                          <WheelGlyph className="h-2.5 w-2.5" />
                          Cursus Champion ×{career?.cursusTitles ?? 0}
                        </span>
                      )}
                    </div>
                  )}
                  {top && (
                    <div className="font-mono-num text-[10px] text-[#C89B54] mt-1">
                      {top.points} points · {top.roundWins} round wins
                    </div>
                  )}
                  <div className="italic font-display text-[#D9E8D8] text-sm mt-1">
                    {posthumous
                      ? 'Crowned in absentia — the laurel does not ask for a pulse.'
                      : outcome === 'house'
                        ? '— the Golden Cursus is yours. —'
                        : '— the laurel leaves the house.'}
                  </div>
                </>
              )}
              {outcome === 'none' && (
                <div className="italic font-display text-[#C6BAA6] text-sm mt-1">
                  The Cursus ends without a champion — the laurel is withheld.
                </div>
              )}
            </div>

            {outcome !== 'none' && podiumRows.length > 0 && (
              <div data-testid="race-ceremony-podium" className="mt-4 grid grid-cols-3 gap-2 items-end">
                {[podiumRows[1], podiumRows[0], podiumRows[2]].map((row, col) => {
                  if (!row) return <div key={'empty' + col} />;
                  const dead = race.entrants.some((e) => e.key === row.key && e.alive === false);
                  return (
                    <div
                      key={row.key}
                      data-testid={'race-ceremony-podium-' + row.rank}
                      data-key={row.key}
                      className={
                        'rounded border px-2 py-2 text-center ' +
                        (row.rank === 1
                          ? '-mt-2 border-[#D4A44A] bg-[#1D1710]'
                          : row.house
                            ? 'border-[#6E5327] bg-[#15121A] border-l-2 border-l-[#D4A44A]'
                            : 'border-[#3B322B] bg-[#15121A]')
                      }
                    >
                      <div className="font-mono-num text-[8px] uppercase tracking-wider text-[#C89B54]">
                        {roundPlaceLabel(row.rank)}
                      </div>
                      <div className="font-display text-xs text-[#F5DBA0] leading-tight">
                        {row.name}
                        {row.house ? ' (house)' : ''}
                        {dead ? ' †' : ''}
                      </div>
                      <div className="font-mono-num text-[9px] text-[#C6BAA6]">{row.points} pts</div>
                    </div>
                  );
                })}
              </div>
            )}

            <div
              data-testid="race-ceremony-awards"
              data-total={last.seriesAwardTotal ?? 0}
              className="mt-3 rounded border border-[#3B322B] bg-[#15121A] px-2.5 py-1.5 font-mono-num text-[10px] text-[#C6BAA6] space-y-0.5"
            >
              <div className="text-[8px] uppercase tracking-wider text-[#C89B54]">Series awards</div>
              {(last.seriesAwards ?? []).length > 0 ? (
                (last.seriesAwards ?? []).map((a) => (
                  <div key={a.rank + a.key} className="flex justify-between gap-2">
                    <span>
                      {a.rank === 1 ? "Champion's Purse" : a.rank === 2 ? "Runner-up's Purse" : 'Third Laurel'} · {a.name}
                      {a.key.startsWith('rival:') ? '' : ' (house)'}
                    </span>
                    <span className="text-[#7CE0C9]">+{a.amount} DA</span>
                  </div>
                ))
              ) : (
                <div className="text-[#8B7B63]">{awardsEmpty}</div>
              )}
            </div>

            <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-1.5 font-mono-num text-[10px]">
              <div className="rounded border border-[#3B322B] bg-[#15121A] px-2 py-1">
                Hilarity <span className="text-[#E6C7F5]">{hilarityShown}/100</span> → <span className="text-[#7CE0C9]">+{last.dividend ?? 0} DA</span> · Momentum {last.momentumBefore ?? 0} → {last.momentumAfter ?? 0} · {tier.name}
              </div>
              <div className="rounded border border-[#3B322B] bg-[#15121A] px-2 py-1">
                Round 3 purse <span className="text-[#7CE0C9]">+{last.placementPurse ?? 0} DA</span>
              </div>
            </div>

            {remainingRows.length > 0 && (
              <div data-testid="race-ceremony-standings" className="mt-2 font-mono-num text-[10px] text-[#C6BAA6] space-y-0.5">
                {remainingRows.map((row) => (
                  <div key={row.key} className="flex justify-between gap-2">
                    <span>
                      {row.rank}. {row.name}
                      {row.house ? ' (house)' : ''}
                    </span>
                    <span className="text-[#D4A44A]">{row.points} pts</span>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        <div data-testid="race-ceremony-verdict" className="mt-3 font-mono-num text-[10px] text-[#C6BAA6] space-y-1">
          <div data-testid="race-post-race-beat">
            <div className="font-display text-[13px] uppercase tracking-wider text-[#F5DBA0]">{beat.headline}</div>
            {beat.id !== 'open_race' && beat.subline && <div className="mt-0.5">{beat.subline}</div>}
          </div>
          <div data-testid="race-post-race-receipt" className="rounded border border-[#3B322B] bg-[#15121A] px-2 py-1 space-y-0.5">
            {receipts.map((line, i) => (
              <div key={i}>{line}</div>
            ))}
          </div>
        </div>

        <div className="mt-4 flex justify-center">
          <button
            type="button"
            data-testid="race-ceremony-continue"
            onClick={onClose}
            className="px-8 py-2.5 rounded bg-[#D4A44A] hover:bg-[#E5B85C] text-[#0D0B0E] font-display font-bold text-xs uppercase tracking-[0.2em]"
          >
            Return to the Arena
          </button>
        </div>
      </div>
    </div>
  );
};
