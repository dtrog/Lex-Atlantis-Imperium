import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  ActorAnimController,
  ArenaStadiumHandle,
  ArticulatedActorRig,
  AttackVariant,
  BeastArchetype,
  CombatVfxManager,
  HUMANOID_ARCHETYPE_PRESETS,
  HumanoidArchetype,
  RigWeaponKind,
  VFX_ELEMENT_COLORS,
  VfxElementTheme,
  buildArenaStadium,
  buildArticulatedBeast,
  buildArticulatedHumanoid,
  createActorAnimController,
  detectSoftwareWebGL,
  prefersReducedMotion,
} from './scene3d';
// Wave 9 — the shared Imperial-box camera anchors. Imported straight from the
// environment module (not the barrel) so the PiP camera and the Imperator /
// Crowd presets can never drift apart.
import { ARENA_CAMERA_ANCHORS } from './scene3d/arenaEnvironment';
import { madchenBloodlust, madchenBloodlustTier } from '../game/madchenOperations';
import {
  describeVerdictCameraStage,
  layoutVerdictDuel,
  planVerdictCamera,
  VERDICT_POSTER,
  verdictPosterExtent,
  type VerdictCameraVec3,
} from '../game/arenaVerdictCamera';
import {
  IMPERATOR_OBJECT_NAME,
  IMPERATOR_RIG_SCALE,
  PRAETORIAN_OBJECT_NAMES,
  PRAETORIAN_RIG_SCALE,
} from './scene3d/arenaEnvironment';
import {
  HIGH_RES_CAST_MODELS,
  HighResCastLibrary,
  ancillaModelForSlaveUnit,
  attachHighResClone,
  CLOTHED_SLAVE_MODEL_IDS,
  hideHighResRag,
  highResCastHeight,
  liftArenaGearToHighRes,
  type HighResModelId,
} from './world3d/livingCast';
import { AI_COMPANIONS, COMBAT_ABILITIES } from '../game/data';
import { getCharacterPortrait } from '../game/characterPortraits';
import { beastAppearance } from '../game/beastLabEngine';
import {
  canonicalRoleGender,
  computeAttackPreview,
  getHeroCombatBonuses,
  getReachableTiles,
  getTileAt,
  getUnitAt,
  manhattan,
} from '../game/combatEngine';
import type {
  ArenaShowPlanId,
  ArenaBetKind,
  ArenaShowHazard,
  BoutNarrativeInput,
  CampaignState,
  CombatAbility,
  CombatState,
  CombatUnit,
  CombatVisualEvent,
  ElementType,
  SpectacleGrade,
  SpectacleInterventionEntry,
  TerrainType,
  VerdictPayout,
} from '../game/types';
import { CinematicOverlay } from './CinematicOverlay';
import { ElementIcon, TerrainBadgeIcon } from './GothicIcons';
import { BOUT_PURSES, BOUT_TITLES, buildCombatOutcome } from '../game/combatEngine';
import { getImperatorMood } from '../game/imperatorTemperament';
import { VISIBLE_BARKER_LINES, barkerLines } from '../game/arenaBarker';
import { crowdVerdict, deriveCrowd, stadiumFervor } from '../game/crowdMoodEngine';
import {
  VERDICT_CHANT_LINES,
  normalizeVerdictHistory,
  verdictPayout,
} from '../game/verdictMemory';
import { computeBrands } from '../game/deedsEngine';
import {
  ARENA_DOSE_GATE_MESSAGE,
  canDoseHere,
  SPECTACLE_BEASTS,
  SPECTACLE_DOSE_CAP,
  SPECTACLE_INTERVENTION_COSTS,
  spectacleInterventionAvailable,
  spectacleDoseCount,
  spectacleMobBought,
  spectacleRipWearers,
  type SpectacleBeast,
  type SpectacleSubstance,
} from '../game/spectacleInterventions';
import {
  WAGER_LIMITS,
  computeWagerOdds,
  projectArenaWagerResult,
  quoteArenaWager,
} from '../game/arenaWager';
import { normalizeArenaRecord } from '../game/arenaCircuitEngine';
import { arenaTitle, nextArenaMilestone, recentBouts } from '../game/arenaCareer';
import { crowdDemandPayout, evaluateCrowdDemand } from '../game/crowdDemand';
import { challengeStakeLabel, challengeTargetLabel } from '../game/championCourt';
import { arenaStipulationById } from '../game/arenaStipulations';
import { PATRON_DEFIANCE_FAVOR, stagedPatronAsk } from '../game/arenaPatronage';
import { verdictBeliefLine } from '../game/propagandaEngine';
import { worldDispatchById } from '../game/livingWorld/model';
import { arenaEnvoys } from '../game/arenaDiplomacy';
import { arenaGearSummaryForCombat, arenaGearWeaponKind, arenaWeaponForUnit } from '../game/arenaGear';
import { attachArenaGear, createArenaGearProp } from './scene3d/arenaGearProps';
import { arenaWoundEffectLabel, arenaWoundForUnit } from '../game/arenaWounds';
import { arenaTitleForUnit } from '../game/arenaHonour';
import { arenaRivalTitleForName } from '../game/arenaFoes';
import { attachArenaWound } from './scene3d/arenaWoundProps';
import {
  ARENA_SHOW_LIVE_BET_OPEN_CAP,
  ARENA_SHOW_LIVE_BET_STAKES,
  ARENA_SHOW_MOMENTUM_GAIN,
  ARENA_SHOW_PLANS,
  ARENA_SHOW_STEP_MS,
  ARENA_SHOW_SURGE,
  arenaShowMomentumOf,
  arenaShowPlanOf,
  liveBookOdds,
} from '../game/arenaShow';
import { arenaActorVoiceForUnit, arenaAudio } from '../game/arenaAudio';
import { arenaCrowdForVerdict } from '../game/arenaAudio';
import { arenaActorAudio } from '../game/arenaActorAudio';
import {
  ATTACK_CLIP_DURATION_SECONDS,
  FATALITY_ATTACK_DURATION,
  FATALITY_ATTACK_START,
  contactSeconds,
  contactVariantForStyle,
  finisherContactCues,
  finisherImpactDelay,
  finisherSoundTimeline,
  resolveArenaAttackVariant,
  resolveFinisherStyle,
  type FatalityStyleId,
} from '../game/arenaFinisher';
import { humiliationProp } from '../game/arenaHumiliation';
import {
  skeletalAttackLeadSeconds,
  type SkinnedAnimatorProbe,
  type VerdictClipName,
} from './world3d/skinnedCastAnimation';
import type { ArenaWeaponId, HumiliationPropId } from '../game/types';

/**
 * Screen-space box (root px) around the high-res condemned figure. The e2e
 * verdict-clip evidence crops the fixed 1440x900 frame to this box so the
 * baseline→rise pixel shift is measured on the body alone, not the HUD.
 */
function verdictFigureScreenRect(
  camera: THREE.Camera,
  root: THREE.Object3D,
  view: { left: number; top: number; width: number; height: number },
): string | null {
  const cloneRoot = root.getObjectByName('hires_cast_override') ?? root;
  const point = new THREE.Vector3();
  camera.updateMatrixWorld();
  camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const name of ['head', 'neck', 'chest', 'spine', 'pelvis', 'handL', 'handR', 'footL', 'footR']) {
    const bone = cloneRoot.getObjectByName(name);
    if (!bone) continue;
    bone.getWorldPosition(point);
    point.project(camera);
    if (point.z < -1 || point.z > 1) continue;
    const x = view.left + (point.x * 0.5 + 0.5) * view.width;
    const y = view.top + (-point.y * 0.5 + 0.5) * view.height;
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x);
    maxY = Math.max(maxY, y);
  }
  if (!Number.isFinite(minX) || !Number.isFinite(minY)) return null;
  const pad = 56;
  const x0 = Math.max(0, Math.round(minX - pad));
  const y0 = Math.max(0, Math.round(minY - pad));
  const x1 = Math.min(Math.round(view.left + view.width), Math.round(maxX + pad));
  const y1 = Math.min(Math.round(view.top + view.height), Math.round(maxY + pad));
  if (x1 - x0 < 2 || y1 - y0 < 2) return null;
  return `${x0},${y0},${x1 - x0},${y1 - y0}`;
}

/** Wave 95 — the verdict contact anchor: torso bones first, then head. */
const VERDICT_CONTACT_BONES = ['chest', 'spine', 'neck', 'head'] as const;

interface VerdictContactAnchor {
  root: THREE.Object3D;
  /** Latest sampled world point (updated every frame through the strike beat). */
  point: THREE.Vector3;
  scratch: THREE.Vector3;
  /** Bone that carried the sample, or `fallback` if the rig exposed none. */
  bone: string;
}

/**
 * W2-ARENA-CONTACT-01 — read the contact anchor off the fallen victim's
 * actual posed rig (the same named bones `verdictFigureScreenRect` and the
 * skeletal flinch channels use), never a fixed height above the root. The
 * old `victimSpot.y + 1.25` floated in front of a body already pitched down
 * by the defeat hold. Returns the bone name that produced the sample.
 */
function sampleVerdictContactPoint(root: THREE.Object3D, out: THREE.Vector3): string | null {
  const posed = root.getObjectByName('hires_cast_override') ?? root;
  for (const name of VERDICT_CONTACT_BONES) {
    const bone = posed.getObjectByName(name);
    if (!bone) continue;
    bone.getWorldPosition(out);
    if (Number.isFinite(out.x) && Number.isFinite(out.y) && Number.isFinite(out.z)) return name;
  }
  return null;
}

/**
 * Re-sample the anchor from the live pose and mirror it to the DOM:
 * world point, viewport point, the victim's screen rect and whether the
 * anchor sits inside it. Called at the strike beat and after every skeletal
 * update until the verdict releases the stage.
 */
function reportVerdictContact(
  host: HTMLElement | null,
  camera: THREE.Camera,
  anchor: VerdictContactAnchor,
  view: { left: number; top: number; width: number; height: number } | null,
): void {
  if (!host) return;
  const bone = sampleVerdictContactPoint(anchor.root, anchor.scratch);
  if (bone) {
    anchor.bone = bone;
    anchor.point.copy(anchor.scratch);
  }
  host.setAttribute('data-arena-verdict-contact-bone', anchor.bone);
  host.setAttribute(
    'data-arena-verdict-contact-point',
    `${anchor.point.x.toFixed(3)},${anchor.point.y.toFixed(3)},${anchor.point.z.toFixed(3)}`,
  );
  if (!view) return;
  camera.updateMatrixWorld();
  camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
  anchor.scratch.copy(anchor.point).project(camera);
  const sx = view.left + (anchor.scratch.x * 0.5 + 0.5) * view.width;
  const sy = view.top + (-anchor.scratch.y * 0.5 + 0.5) * view.height;
  host.setAttribute(
    'data-arena-verdict-contact-screen',
    `${Math.round(sx * 10) / 10},${Math.round(sy * 10) / 10}`,
  );
  const rect = verdictFigureScreenRect(camera, anchor.root, view);
  if (!rect) {
    host.removeAttribute('data-arena-verdict-contact-rect');
    host.removeAttribute('data-arena-verdict-contact-inside-rect');
    return;
  }
  host.setAttribute('data-arena-verdict-contact-rect', rect);
  // Same rect under the established name: verdicts whose rig has no high-res
  // verdict clip (fallback families) previously exposed no victim rect at all.
  host.setAttribute('data-arena-verdict-victim-rect', rect);
  const [rx, ry, rw, rh] = rect.split(',').map(Number);
  const inside = sx >= rx && sx <= rx + rw && sy >= ry && sy <= ry + rh;
  host.setAttribute('data-arena-verdict-contact-inside-rect', inside ? 'true' : 'false');
}

/**
 * Wave 95 (W2-VERDICT-SAFE-FRAME-01) — world-space silhouette samples for the
 * verdict poster framing. Every actor contributes the union of its posed
 * skeleton box (SkinnedMesh bones, world metres) and any rigid gear parented
 * to it (weapon meshes, world-transformed geometry bounds), padded for the
 * raised blade, a flinch's drift and the mockery pram. The pure planner
 * projects the eight corners of each box; nothing here is a CSS guess.
 */
function sampleVerdictPosterPoints(
  figures: Array<{ root: THREE.Object3D; isAttacker: boolean }>,
  humiliation: boolean,
): VerdictCameraVec3[] {
  const points: VerdictCameraVec3[] = [];
  const box = new THREE.Box3();
  const v = new THREE.Vector3();
  const corner = new THREE.Vector3();
  const pushBox = (minX: number, maxX: number, minY: number, maxY: number, minZ: number, maxZ: number): void => {
    for (const x of [minX, maxX]) {
      for (const y of [minY, maxY]) {
        for (const z of [minZ, maxZ]) points.push({ x, y, z });
      }
    }
  };
  for (const { root, isAttacker } of figures) {
    box.makeEmpty();
    root.updateWorldMatrix(true, true);
    root.traverse((obj) => {
      const skinned = obj as THREE.SkinnedMesh;
      if (skinned.isSkinnedMesh && skinned.skeleton) {
        for (const bone of skinned.skeleton.bones) {
          bone.getWorldPosition(v);
          box.expandByPoint(v);
        }
      }
      const mesh = obj as THREE.Mesh;
      if (mesh.isMesh && !skinned.isSkinnedMesh) {
        const geo = mesh.geometry;
        if (geo) {
          if (!geo.boundingBox) geo.computeBoundingBox();
          const bb = geo.boundingBox;
          if (bb) {
            for (const x of [bb.min.x, bb.max.x]) {
              for (const y of [bb.min.y, bb.max.y]) {
                for (const z of [bb.min.z, bb.max.z]) {
                  corner.set(x, y, z).applyMatrix4(mesh.matrixWorld);
                  box.expandByPoint(corner);
                }
              }
            }
          }
        }
      }
    });
    root.getWorldPosition(v);
    const cx = v.x;
    const cz = v.z;
    // Conservative floor: raised overhead weapon for the attacker, the mock
    // pram / a last-breath rise for a condemned victim.
    const reach = isAttacker ? 1.05 : humiliation ? 0.95 : 0.85;
    const topFloor = isAttacker ? 2.55 : humiliation ? 1.75 : 1.05;
    const minX = Math.min(box.isEmpty() ? cx - reach : box.min.x - 0.3, cx - reach);
    const maxX = Math.max(box.isEmpty() ? cx + reach : box.max.x + 0.3, cx + reach);
    const minZ = Math.min(box.isEmpty() ? cz - reach : box.min.z - 0.3, cz - reach);
    const maxZ = Math.max(box.isEmpty() ? cz + reach : box.max.z + 0.3, cz + reach);
    const maxY = Math.max(box.isEmpty() ? 0 : box.max.y + 0.25, topFloor);
    pushBox(minX, maxX, -0.02, maxY, minZ, maxZ);
  }
  return points;
}

export interface CombatArena3DProps {
  combat: CombatState;
  campaign: CampaignState;
  onSelectUnit?: (unitId: string) => void;
  onSelectAbility?: (abilityId: string) => void;
  onExecuteMove: (unitId: string, x: number, y: number) => void;
  onExecuteAbility: (unitId: string, abilityId: string, x: number, y: number) => void;
  onActivateCompanionBuff?: () => void;
  onTriggerSwarmOverwatch?: () => void;
  onToggleAdviceHighlight?: () => void;
  onEndTurn: () => void;
  onConcludeCombat: () => void;
  onSpectacleDose: (substance: 'alcohol' | 'soma' | 'nectar' | 'dust') => void;
  onSpectacleSabotage: (method: 'chemical' | 'alcohol' | 'comfort') => void;
  /** Accumulated bout event stream, oldest first (App state). Absent ⇒ the feed still opens on card_open. */
  boutEvents?: CombatVisualEvent[];
  /** Interventions already applied this bout, newest last. */
  spectacleLedger?: SpectacleInterventionEntry[];
  /** Grade computed ONCE by App; the single source of truth for the verdict card. */
  grade?: SpectacleGrade | null;
  onSpectacleUnleashBeast?: (beast: SpectacleBeast) => void;
  onSpectacleBuyMob?: (kind: 'laurels' | 'chant') => void;
  /** Humiliations clothes-rip: tear the gown off one slave unit (`arena-overlay-rip-<unitId>`) — free, once per unit per bout. */
  onSpectacleRipClothes?: (unitId: string) => void;
  onSpectacleVerdict?: (choice: 'spare' | 'slay' | 'humiliate') => void;
  /** Leave the optional vetting trial without a verdict. */
  onSkipArenaTrial?: () => void;
  /** The sovereign's pre-fight wager (Wave 2). Optional: absent means the purse stays shut. */
  onPlaceWager?: (kind: ArenaBetKind, amount: number) => void;
  /** Wave 7 — advance the real-time show by one or more fixed steps (rAF accumulator). */
  onArenaShowTick?: (dtMs: number) => void;
  /** Wave 7 — stake on the next fighter to fall in the live book. */
  onPlaceArenaShowLiveBet?: (side: 'house' | 'enemy', amount: number) => void;
  /** Wave 8 — choose how the house auto-fights before the first fall. */
  onSetArenaShowPlan?: (plan: ArenaShowPlanId) => void;
  /** Incremented by App whenever a saved payload is loaded into this mounted arena. */
  loadEpoch?: number;
  /** The world's “Enter the Real-Time Show” opens directly in the full-viewport fight theatre. */
  autoTheatre?: boolean;
}

interface ArenaActor {
  rig: ArticulatedActorRig;
  ctrl: ActorAnimController;
  current: THREE.Vector3;
  target: THREE.Vector3;
  targetYaw: number;
  isBeast: boolean;
  markers: THREE.Object3D[];
  selectionRing?: THREE.Mesh;
  defeatedAt?: number;
  /** Wave 23 — render-clock time of the last footstep sand puff. */
  lastDustAt?: number;
  /** Skinned Amphitheatrum pass: the rigged GLB selected for this unit. Null means the siege turret, which keeps its procedural mortar barrels. */
  skeletalModelId?: HighResModelId | null;
  skeletalHologram?: boolean;
  /** t84 — the Humiliations rip hid this actor's RAG_* gown mesh on the live
   * high-res clone. The BODY mesh and its skeleton are unchanged. */
  skeletalRipped?: boolean;
}

/** t54 — a severed head thrown from the neck by a cleave finisher. */
interface SeveredHeadState {
  group: THREE.Group;
  vel: THREE.Vector3;
  spin: THREE.Vector3;
  rest: boolean;
  life: number;
  bones: Array<{ bone: THREE.Object3D; scale: THREE.Vector3 }>;
}

/** Small self-contained head proxy: the skinned body has no separate head mesh. */
function buildSeveredHead(): THREE.Group {
  const head = new THREE.Group();
  head.name = 'arena-severed-head';
  const skin = new THREE.MeshStandardMaterial({ color: 0x9c6b4d, roughness: 0.82 });
  const hair = new THREE.MeshStandardMaterial({ color: 0x1d1712, roughness: 0.95 });
  const gore = new THREE.MeshStandardMaterial({ color: 0x6d1218, roughness: 0.65 });
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 12), skin);
  skull.scale.set(0.88, 1.08, 0.98);
  head.add(skull);
  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(0.121, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
    hair,
  );
  cap.position.y = 0.012;
  head.add(cap);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.09, 10), gore);
  neck.position.y = -0.135;
  head.add(neck);
  return head;
}

function disposeSeveredHead(state: SeveredHeadState | null): void {
  if (!state) return;
  state.group.removeFromParent();
  state.group.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.geometry.dispose();
      const material = mesh.material;
      if (Array.isArray(material)) material.forEach((m) => m.dispose());
      else material.dispose();
    }
  });
  for (const entry of state.bones) entry.bone.scale.copy(entry.scale);
}

type CameraPreset =
  | 'action'
  | 'tactical'
  | 'close'
  | 'imperator'
  | 'crowd'
  | 'overhead'
  | 'cinematic';

/** Deferred battle beat driven from the render loop (never a bare setTimeout). */
interface PendingBattleFx {
  at: number;
  run: () => void;
}

interface SceneCtx {
  scene: THREE.Scene;
  vfx: CombatVfxManager;
  actors: Map<string, ArenaActor>;
  tilesGroup: THREE.Group;
  tileOverlays: Map<string, THREE.Mesh>;
  tilePickables: THREE.Object3D[];
  camera: THREE.PerspectiveCamera;
  /** Wave 9 — second viewport (Imperial Box PiP) sharing the same scene. */
  insetCamera: THREE.PerspectiveCamera;
  controls: OrbitControls;
  renderer: THREE.WebGLRenderer;
  container: HTMLDivElement;
  isSoftwareGl: boolean;
  desiredCamPos: THREE.Vector3;
  desiredTarget: THREE.Vector3;
  desiredFov: number;
  cameraAnimating: boolean;
  builtTilesSig: string;
  spectacle: boolean;
  stadium: ArenaStadiumHandle;
  /** Wave 7 — glowing burning-oil hazards owned by the real-time show. */
  hazardGroup: THREE.Group;
  hazardSig: string;
  /** Seconds since mount, mirrored from the render clock for deferred beats. */
  elapsed: number;
  pendingFx: PendingBattleFx[];
  baseFervor: number;
  fervorBoost: number;
  shakeUntil: number;
  shakeStrength: number;
  deathPulseUnits: Set<string>;
  tipScratch: THREE.Vector3;
  chestScratch: THREE.Vector3;
  dustScratch: THREE.Vector3;
  sparkDirScratch: THREE.Vector3;
  highResCast?: HighResCastLibrary;
  refreshHighRes?: () => void;
}

const TILE_PITCH = 2.4;
const TILE_SIZE = 2.16;
/** Wave 23 — nameplate height as a fraction of the stage height (constant). */
const NAMEPLATE_SCREEN_FRACTION = 0.034;
/** Wave 23 — pause between footstep sand puffs for a fighter on the move. */
const FOOTSTEP_DUST_INTERVAL = 0.55;

/** The table's fixed stakes for the pre-fight purse (whole DA). */
const WAGER_STAKES = [25, 50, 100, 250] as const;

/**
 * Camera framings for the enriched bowl. The old tactical camera sat so close
 * and looked so steeply down that only the sand was in frame; these keep the
 * board usable while letting the cavea, banners, braziers and gate columns read.
 * The cinematic framing is the wider spectacle shot (arcade + gate + spire line).
 */
const CAMERA_FRAMINGS: Record<
  Exclude<CameraPreset, 'close'>,
  { fov: number; position: readonly [number, number, number]; target: readonly [number, number, number] }
> = {
  tactical: {
    fov: 46,
    position: [0, 9.6, 17.6],
    target: [0, 2.6, -1.2],
  },
  // Wave 7 action camera: the default real-time show framing. Close enough to
  // read weapons, shields, armor and nameplates across the whole 5×4 sand,
  // while the cavea, banners and eclipse still fill the frame behind it.
  action: {
    fov: 46,
    position: [0, 4.6, 9.4],
    target: [0, 1.15, 0.25],
  },
  overhead: {
    fov: 46,
    position: [0, 17.6, 5.2],
    target: [0, 0.2, 0],
  },
  cinematic: {
    // Low wide spectacle shot: the whole bowl + gate columns, the gothic
    // spire line and the blood-red eclipse all stay in frame, with the sand
    // along the bottom edge (the tactical grid is hidden during spectacles).
    fov: 70,
    position: [0, 7.0, 16.0],
    target: [0, 5.8, -2.2],
  },
  // Wave 9 — dedicated show shots. Imperator is the Imperial box + its
  // figures/tiers; the PiP inset reuses this same transform. Crowd is a
  // seat-level look across the cavea toward the far tiers and the box.
  imperator: {
    fov: ARENA_CAMERA_ANCHORS.imperator.fov,
    position: ARENA_CAMERA_ANCHORS.imperator.position,
    target: ARENA_CAMERA_ANCHORS.imperator.target,
  },
  crowd: {
    fov: ARENA_CAMERA_ANCHORS.crowd.fov,
    position: ARENA_CAMERA_ANCHORS.crowd.position,
    target: ARENA_CAMERA_ANCHORS.crowd.target,
  },
};

const CLOSE_FOV = 42;

/** The finisher hold: 1.2 s of held breath, skipped under reduced motion / software GL. */
const FINISHER_HOLD_MS = 1200;
/** Finisher Beat II: during the hold the world's animation clock runs at 40 %. */
const FINISHER_SLOWMO = 0.4;
/** Spectacle prefs live in localStorage only — never in the campaign save. */
const ARENA_PREFS_KEY = 'lex_atlantis_arena_prefs_v2';
/**
 * Wave 11 — Crowd Surge atmosphere: display-only boost for the stadium's
 * crowd fervor while a surge is active. Never written to the crowd meter,
 * engine state or save data; it ends with the surge.
 */
const SURGE_FERVOR_BOOST = 0.22;
/**
 * Wave 2 — let the 1.08 s battle swirl and App's battle call clear before the
 * arena's own horn + crowd bed enter, so the two stings no longer collide.
 */
const ARENA_START_CUE_DELAY_MS = 1150;
const ARENA_START_CUE_REDUCED_MS = 280;
/** Wave 2 — floor between crowd-verdict reactions (restless murmur / bored boo). */
const CROWD_VERDICT_CUE_GAP_MS = 6000;
/** Wave 2 — floor between the mob's laughs at a comical / humiliating rig. */
const COMICAL_LAUGH_GAP_MS = 2600;

interface ArenaPrefs {
  speed: 1 | 2;
  preset: CameraPreset;
}

function readArenaPrefs(fallbackPreset: CameraPreset): ArenaPrefs {
  const fallback: ArenaPrefs = { speed: 1, preset: fallbackPreset };
  try {
    if (typeof window === 'undefined' || !window.localStorage) return fallback;
    const raw = window.localStorage.getItem(ARENA_PREFS_KEY);
    if (!raw) return fallback;
    // Old builds also wrote `paused`. It is deliberately ignored: pause is
    // per-bout UI state, never restored from storage, so every new bout
    // starts live instead of silently stalling on the first turn.
    const parsed = JSON.parse(raw) as Partial<ArenaPrefs> & { paused?: boolean };
    const preset =
      parsed.preset === 'action' ||
      parsed.preset === 'tactical' ||
      parsed.preset === 'close' ||
      parsed.preset === 'imperator' ||
      parsed.preset === 'crowd' ||
      parsed.preset === 'overhead' ||
      parsed.preset === 'cinematic'
        ? parsed.preset
        : fallbackPreset;
    return { speed: parsed.speed === 2 ? 2 : 1, preset };
  } catch {
    return fallback;
  }
}

interface CameraPresetBarProps {
  preset: CameraPreset;
  onSelect: (preset: CameraPreset) => void;
  includeCinematic: boolean;
  /** Wave 9 — arena shows add the Imperator and Crowd full-stage shots. */
  includeArenaPresets?: boolean;
}

/** One camera bar used by both headers (the tactical bar and the spectacle bill). */
const CameraPresetBar: React.FC<CameraPresetBarProps> = ({
  preset,
  onSelect,
  includeCinematic,
  includeArenaPresets = false,
}) => {
  const arenaPresets: Array<[CameraPreset, string]> = includeArenaPresets
    ? [
        ['imperator', 'Imperator'],
        ['crowd', 'Crowd'],
      ]
    : [];
  const presets: Array<[CameraPreset, string]> = includeCinematic
    ? [
        ['action', 'Action'],
        ['close', 'Close'],
        ...arenaPresets,
        ['overhead', 'Top'],
        ['cinematic', 'Cinematic'],
      ]
    : [
        ['tactical', 'Tactical'],
        ['close', 'Close'],
        ...arenaPresets,
        ['overhead', 'Top'],
      ];
  return (
    <div className="flex flex-wrap items-center gap-1">
      {presets.map(([id, label]) => (
        <button
          key={id}
          type="button"
          data-testid={`camera-preset-${id}`}
          data-active={preset === id}
          onClick={() => onSelect(id)}
          className={`px-2 py-1 rounded text-[10px] font-mono-num uppercase border ${
            preset === id
              ? 'bg-[#261E16] border-[#D4A44A] text-[#F5DBA0]'
              : 'bg-[#121016] border-[#342C26] text-[#A39887] hover:border-[#6B573C]'
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
};

const BARKER_SPEAKER_CLASS: Record<'praeco' | 'crowd' | 'imperator', string> = {
  praeco: 'border-[#D4A44A] text-[#F5DBA0]',
  crowd: 'border-[#3EE8D2] text-[#8CF5E7]',
  imperator: 'border-[#B83232] text-[#F08E8E]',
};

const signed = (value: number): string => (value >= 0 ? `+${value}` : `${value}`);

/**
 * Wave 96 (W2-PSY-91A) — one line naming the favour arithmetic of a thumb,
 * e.g. "favour +22 · satiety +16 · chant +6". The buttons, the chant banner
 * and the receipt all read the same `VerdictPayout` the engine stamps.
 */
function verdictFavourLine(payout: VerdictPayout): string {
  const parts = [`favour ${signed(payout.favour)}`, `satiety ${signed(payout.satiety)}`];
  if (payout.chant) {
    parts.push(
      payout.chantMatched
        ? `chant +${payout.chantFavour}`
        : `chant −${Math.abs(payout.chantFavour)} ignored`,
    );
  }
  if (payout.before && payout.after && payout.applied.fervor !== payout.favour) {
    parts.push(`applied ${signed(payout.applied.fervor)} (capped)`);
  }
  return parts.join(' · ');
}

/** True on touch-first / coarse-pointer devices (safe in SSR and headless). */
function isCoarsePointer(): boolean {
  try {
    return (
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(pointer: coarse)').matches
    );
  } catch {
    return false;
  }
}

const getTerrainElevation = (terrain?: TerrainType): number =>
  terrain === 'high_ground' ? 0.28 : 0;

const gridToWorld = (x: number, y: number, terrain?: TerrainType): THREE.Vector3 =>
  new THREE.Vector3((x - 2.5) * TILE_PITCH, getTerrainElevation(terrain), (y - 2) * TILE_PITCH);

const MISSION_TITLES: Record<string, string> = {
  gladiator_games: 'Amphitheatrum Atlantidis',
  arena_trial: 'Trial of the Thumb',
  vetting_duel: 'Gladiatorum Sodalitas · Regula Octava',
  brawl: 'Under-Forum Alley Brawl',
  siege: 'Imperial Tactical Siege',
  assassination: 'Covert Regulator Strike',
};

const PRIME_BADGE_STYLE: Record<string, string> = {
  oiled: 'text-[#E06D44] border-[#E06D44]/60 bg-[#2A1712]',
  frosted: 'text-[#74A5E6] border-[#74A5E6]/60 bg-[#121D2E]',
  charged: 'text-[#3EE8D2] border-[#3EE8D2]/60 bg-[#0F2426]',
  corrupted: 'text-[#B778D6] border-[#B778D6]/60 bg-[#22142B]',
};

const TERRAIN_SHORT_LABEL: Record<TerrainType, string> = {
  stone: 'Stone',
  high_ground: 'High',
  ruins: 'Cover',
  oil_trench: 'Oil',
  aether_conduit: 'Aether',
  barricade: 'Wall',
};

function hashPhaseOffset(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) {
    h = (h * 31 + id.charCodeAt(i)) % 997;
  }
  return (h / 997) * 0.65;
}

function toVfxElement(el?: ElementType): VfxElementTheme {
  switch (el) {
    case 'pyro':
    case 'cryo':
    case 'volt':
    case 'void':
    case 'physical':
      return el;
    default:
      return 'imperial';
  }
}

const VALID_HUMANOID_ARCHETYPES = new Set<HumanoidArchetype>([
  'sovereign',
  'imperator',
  'praetorian',
  'citadel_sentinel',
  'councillor',
  'citizen',
  'shadow_agent',
  'markus',
  'spouse',
  'heir',
  'murmillo',
  'retiarius',
  'rival_hologram',
  'infiltrator',
  'barbarian_warlord',
  'barbarian_raider',
  'justiciar',
  'sentinel',
  'logician',
  'examinator',
  'speculatrix',
  'genitrix',
]);

function resolveBeastArchetype(unit: CombatUnit): BeastArchetype {
  const hint = `${unit.beastArchetype ?? ''} ${unit.id} ${unit.name} ${unit.roleTag}`.toLowerCase();
  if (hint.includes('panther')) return 'panther';
  if (hint.includes('wolf')) return 'dire_wolf';
  if (hint.includes('lion')) return 'arena_lion';
  return 'household_hound';
}

function isBeastCombatUnit(unit: CombatUnit): boolean {
  return (
    Boolean(unit.beastArchetype) ||
    unit.id.startsWith('pet_') ||
    unit.id === 'enemy_arena_lion' ||
    /lion|beast|hound|panther|wolf|venatio/i.test(`${unit.roleTag} ${unit.name}`)
  );
}

function resolveHumanoidArchetype(unit: CombatUnit, campaign: CampaignState): HumanoidArchetype {
  if (
    unit.visualArchetype &&
    VALID_HUMANOID_ARCHETYPES.has(unit.visualArchetype as HumanoidArchetype)
  ) {
    return unit.visualArchetype as HumanoidArchetype;
  }
  if (unit.id === 'hero') return 'sovereign';
  if (unit.id === 'companion') {
    const cid = campaign.profile.companionId;
    if (VALID_HUMANOID_ARCHETYPES.has(cid as HumanoidArchetype)) {
      return cid as HumanoidArchetype;
    }
    return 'sentinel';
  }
  if (unit.id.startsWith('ally_')) {
    if (unit.roleTag.toLowerCase().includes('spouse')) return 'spouse';
    if (unit.roleTag.toLowerCase().includes('child')) return 'heir';
    return 'praetorian';
  }
  if (unit.id.startsWith('swarm_')) return 'shadow_agent';
  if (unit.id.startsWith('slave_')) return 'barbarian_raider';
  if (unit.id === 'enemy_proctor') return 'examinator';
  if (unit.id === 'enemy_aspirant') return 'infiltrator';
  if (unit.id === 'enemy_murmillo') return 'murmillo';
  if (unit.id === 'enemy_retiarius') return 'retiarius';
  if (unit.id === 'enemy_brawler_1') return 'barbarian_warlord';
  if (unit.id === 'enemy_brawler_2') return 'barbarian_raider';
  if (unit.id === 'enemy_regulator' || unit.archetype === 'regulator') return 'rival_hologram';
  if (unit.archetype === 'sniper') return 'infiltrator';
  return 'praetorian';
}

function isTurretCombatUnit(unit: CombatUnit): boolean {
  return (
    unit.visualArchetype === 'turret' ||
    unit.archetype === 'turret' ||
    unit.id === 'enemy_turret'
  );
}

interface WeaponLoadout {
  weapon: RigWeaponKind;
  shield: boolean;
  label: string;
  gearId?: string;
}

const WEAPON_LABELS: Record<RigWeaponKind, string> = {
  sword: 'Gladius',
  trident: 'Energy Trident',
  halberd: 'Poleaxe',
  axe: 'Barbed Axe',
  scroll: 'Law Scroll',
  staff: 'Gilded Staff',
  none: 'Unarmed',
};

const BEAST_LOADOUT_LABELS: Record<BeastArchetype, string> = {
  arena_lion: 'Claws & Barding',
  panther: 'Claws & Barding',
  dire_wolf: 'Fangs & Barding',
  household_hound: 'Fangs & Barding',
};

/**
 * Mirrors the weapon/shield resolution inside buildCombatUnitRig so the HUD
 * badge always names the mesh the rig actually carries. Keep this in sync with
 * rigFactory's preset + heir doctrine derivation.
 */
function resolveHumanoidWeaponLoadout(
  unit: CombatUnit,
  campaign: CampaignState,
): { weapon: RigWeaponKind; shield: boolean } {
  const archetype = resolveHumanoidArchetype(unit, campaign);
  const preset = HUMANOID_ARCHETYPE_PRESETS[archetype];
  let weapon: RigWeaponKind = preset.weaponKind;
  if (archetype === 'heir') {
    const heir = campaign.dynasty.heirs.find((h) => `ally_${h.id}` === unit.id);
    if (heir?.madchen?.enrolled) {
      weapon = 'halberd';
    } else {
      switch (heir?.doctrineFocus) {
        case 'Martial':
          weapon = 'sword';
          break;
        case 'Intrigue':
          weapon = 'staff';
          break;
        case 'Jurisprudence':
        case 'Commerce':
        default:
          weapon = 'scroll';
          break;
      }
    }
  }
  return { weapon, shield: preset.hasShield };
}

function resolveUnitLoadout(unit: CombatUnit, campaign: CampaignState): WeaponLoadout {
  const gear = arenaWeaponForUnit(campaign, unit.id);
  const gearOverride = gear ? (arenaGearWeaponKind(gear.id) as RigWeaponKind | null) : null;
  if (isBeastCombatUnit(unit)) {
    if (gear) {
      return {
        weapon: (gearOverride ?? 'none') as RigWeaponKind,
        shield: false,
        label: gear.name,
        gearId: gear.id,
      };
    }
    return {
      weapon: 'none',
      shield: false,
      label: BEAST_LOADOUT_LABELS[resolveBeastArchetype(unit)],
    };
  }
  if (isTurretCombatUnit(unit)) {
    return { weapon: 'halberd', shield: true, label: 'Siege Poleaxe & Scutum' };
  }
  const { weapon, shield } = resolveHumanoidWeaponLoadout(unit, campaign);
  if (gear) {
    const gearedWeapon = (gearOverride ?? weapon) as RigWeaponKind;
    const gearedShield = gearOverride === 'none' ? false : shield;
    return {
      weapon: gearedWeapon,
      shield: gearedShield,
      label:
        gearedShield && gearedWeapon !== 'none' ? `${gear.name} & Scutum` : gear.name,
      gearId: gear.id,
    };
  }
  const base = WEAPON_LABELS[weapon];
  return {
    weapon,
    shield,
    label: shield && weapon !== 'none' ? `${base} & Scutum` : base,
  };
}

/**
 * Ability/weapon -> choreography mapping used by the attack visual events.
 * Sword families slash or chop, reach weapons thrust, axes/polearms cleave,
 * staves/scrolls/casters cast, beasts claw or bite, combos double-strike and
 * AoE lands as a slam.
 */
function resolveAttackVariant(
  unit: CombatUnit | undefined,
  campaign: CampaignState,
  ability: CombatAbility | undefined,
  eventLabel: string | undefined,
  isMelee: boolean,
  isAoE: boolean,
  hasCombo: boolean,
  attackStyle?: string,
): AttackVariant {
  return resolveArenaAttackVariant({
    attackStyle,
    isBeast: Boolean(unit && isBeastCombatUnit(unit)),
    abilityId: ability?.id,
    label: `${ability?.name ?? ''} ${eventLabel ?? ''}`.toLowerCase(),
    isMelee,
    isAoE,
    hasCombo,
    isSupport: Boolean(ability?.healsTarget || ability?.grantsShield),
    weapon: unit ? resolveUnitLoadout(unit, campaign).weapon : 'none',
  });
}

/**
 * Skinned Amphitheatrum pass — pick one of the rigged high-resolution GLBs for
 * a battle unit. The siege turret is deliberately excluded: its procedural
 * dual mortar barrels are gameplay-readable artillery, not a person.
 *
 * Immersive cast (docs/art/immersive-cast/brief.json runtime_mapping): six new
 * adult characters are cast by archetype and recorded gender in every battle,
 * including the spectator arena show (each new rig now has its own authored
 * verdict clip, so the Slay / humiliate ceremony keeps last_breath there too).
 */
export function skeletalModelForCombatUnit(
  unit: CombatUnit,
  campaign: CampaignState,
  isBeast: boolean,
  isTurret: boolean,
): HighResModelId | null {
  if (isTurret) return null;
  if (isBeast) {
    const archetype = resolveBeastArchetype(unit);
    return archetype === 'arena_lion' || archetype === 'panther' ? 'lion' : 'hound';
  }
  const archetype = resolveHumanoidArchetype(unit, campaign);
  const gender = canonicalRoleGender(unit.roleTag, unit.gender);
  // Mädchen are the enrolled daughters of the house. Unterkinder are the
  // corrupted offspring of Eugenics practice, not a single sex: let their
  // recorded gender pick the bespoke heir art (the First Blood victim is male).
  if (/mädchen|maedchen/i.test(unit.roleTag)) return 'heir_female';
  // Immersive cast runtime mapping. Pinned by tests: female citizen ->
  // vanguard, male spouse -> citizen, race slave -> executioner (the race
  // entrant mapper is separate), heirs unchanged. Female or unspecified
  // slave_* combat units take one of the four ancilla bodies or Guenevera,
  // chosen deterministically from the unit id; male slave_* fighters take the
  // retiarius body before the archetype rules. A Mädchen tag already took
  // the heir body above.
  if (unit.id.startsWith('slave_') && gender !== 'male') return ancillaModelForSlaveUnit(unit.id);
  if (unit.id.startsWith('slave_') && gender === 'male') return 'retiarius_netcaster';
  switch (archetype) {
    case 'murmillo':
    case 'sentinel':
      return gender === 'female' ? 'praetoria_sentinel' : 'murmillo_bulwark';
    case 'retiarius':
      return gender === 'female' ? 'speculatrix_shade' : 'retiarius_netcaster';
    case 'barbarian_warlord':
      return 'barbarian_warlord';
    case 'barbarian_raider':
      if (unit.id.startsWith('slave_')) break;
      return gender === 'female' ? 'praetoria_sentinel' : 'barbarian_warlord';
    case 'praetorian':
    case 'citadel_sentinel':
      if (gender === 'female') return 'praetoria_sentinel';
      break;
    case 'speculatrix':
      return 'speculatrix_shade';
    case 'shadow_agent':
    case 'infiltrator':
      if (gender !== 'male') return 'speculatrix_shade';
      break;
    case 'spouse':
      return gender === 'female' ? 'matrona_consort' : 'citizen';
    default:
      break;
  }
  switch (archetype) {
    case 'imperator':
      // Wave 2: the emperor has his own body; the legacy Carnifex remains the
      // fallback for the other male roles below.
      return 'imperator';
    case 'praetorian':
    case 'citadel_sentinel':
    case 'barbarian_raider':
      return 'executioner';
    case 'examinator':
    case 'genitrix':
      return 'psychiatrist';
    case 'councillor':
    case 'markus':
    case 'logician':
      return 'scribe';
    case 'shadow_agent':
    case 'infiltrator':
    case 'justiciar':
    case 'rival_hologram':
      return 'vanguard';
    case 'sovereign':
      // Wave 2: the player sovereign is a bespoke, gender-split body.
      return (gender ?? campaign.profile.gender) === 'female' ? 'sovereign_female' : 'sovereign_male';
    case 'heir':
      return gender === 'female' ? 'heir_female' : 'heir_male';
    case 'citizen':
    default:
      return gender === 'female' ? 'vanguard' : 'citizen';
  }
}

function buildCombatUnitRig(
  unit: CombatUnit,
  campaign: CampaignState,
  isSoftwareGl: boolean,
): { rig: ArticulatedActorRig; isBeast: boolean } {
  const castShadow = !isSoftwareGl;
  const receiveShadow = !isSoftwareGl;
  const arenaGear = arenaWeaponForUnit(campaign, unit.id);
  const arenaGearKind = arenaGear
    ? (arenaGearWeaponKind(arenaGear.id) as RigWeaponKind | null)
    : null;
  const arenaWound = arenaWoundForUnit(campaign, unit.id);

  if (isBeastCombatUnit(unit)) {
    const archetype = resolveBeastArchetype(unit);
    let colors = unit.beastColors;
    if (!colors && unit.id.startsWith('pet_')) {
      const pet = campaign.pets.find((p) => `pet_${p.id}` === unit.id);
      if (pet) colors = beastAppearance(pet);
    }
    const rig = buildArticulatedBeast({
      archetype,
      furColor: colors?.furColor,
      bardingColor: colors?.bardingColor,
      eyeColor: colors?.eyeColor,
      scale: colors?.scale ?? 1.0,
      hasMane: colors?.hasMane,
      hasHorns: colors?.hasHorns,
      hornCount: colors?.hornCount,
      extraEyes: colors?.extraEyes,
      spikes: colors?.spikes,
      tusks: colors?.tusks,
      bonePlates: colors?.bonePlates,
      mandibles: colors?.mandibles,
      asymmetry: colors?.asymmetry,
      hornColor: colors?.hornColor,
      emissiveColor: colors?.emissiveColor,
      emissiveIntensity: colors?.emissiveIntensity,
      castShadow,
      receiveShadow,
    });
    if (arenaGear) attachArenaGear(rig, arenaGear);
    if (arenaWound) attachArenaWound(rig, arenaWound.wound.woundId);
    return { rig, isBeast: true };
  }

  if (isTurretCombatUnit(unit)) {
    const rig = buildArticulatedHumanoid({
      archetype: 'praetorian',
      armorColor: 0x3b3238,
      cloakColor: 0x261d22,
      weaponKind: 'halberd',
      hasShield: true,
      crestStyle: 'none',
      scale: 1.08,
      weaponScale: 1.3,
      weaponGlow: 1.15,
      shieldAccent: 0xd4a44a,
      castShadow,
      receiveShadow,
    });
    // Augment torso with dual siege mortar barrels so turret reads unmistakably as artillery
    const barrelMat = new THREE.MeshStandardMaterial({
      color: 0x4b3d2b,
      emissive: 0xe06d44,
      emissiveIntensity: 0.5,
      metalness: 0.78,
      roughness: 0.3,
    });
    const barrelGeo = new THREE.CylinderGeometry(0.06, 0.08, 0.62, 8);
    [-0.14, 0.14].forEach((bx) => {
      const barrel = new THREE.Mesh(barrelGeo, barrelMat);
      barrel.position.set(bx, 0.28, 0.25);
      barrel.rotation.x = Math.PI * 0.34;
      rig.parts.torso.add(barrel);
    });
    rig.materials.push(barrelMat);
    return { rig, isBeast: false };
  }

  const archetype = resolveHumanoidArchetype(unit, campaign);
  const gender = canonicalRoleGender(unit.roleTag, unit.gender);
  const heirMatch =
    archetype === 'heir'
      ? campaign.dynasty.heirs.find((h) => `ally_${h.id}` === unit.id)
      : undefined;
  const spouseGender =
    archetype === 'spouse'
      ? (gender ??
        campaign.autonomousAgents.find((a) => a.id === campaign.dynasty.spouseAgentId)?.gender ??
        'female')
      : undefined;

  const rig = buildArticulatedHumanoid({
    archetype,
    gender:
      archetype === 'sovereign'
        ? (gender ?? campaign.profile.gender)
        : archetype === 'spouse'
          ? spouseGender
          : archetype === 'heir'
            ? (gender ?? heirMatch?.gender)
            : gender,
    visualTheme: archetype === 'sovereign' ? (campaign.visualTheme ?? 'imperial_gold') : undefined,
    doctrineFocus: heirMatch?.doctrineFocus,
    madchenEnrolled: heirMatch?.madchen?.enrolled,
    mood: archetype === 'spouse' ? campaign.spouseState?.mood : undefined,
    hasHoloHalo: unit.faction === 'player' ? true : undefined,
    // Arena readability: oversized weapons and a tinted shield rim so the
    // gladius / scutum / trident silhouette survives the tactical camera.
    weaponScale: 1.3,
    weaponGlow: 1.15,
    shieldAccent: unit.faction === 'player' ? 0x3ee8d2 : 0xd4a44a,
    // Wave 28 — a fitted arena weapon replaces the default weapon mesh.
    ...(arenaGearKind ? { weaponKind: arenaGearKind } : {}),
    castShadow,
    receiveShadow,
  });

  if (arenaGear) attachArenaGear(rig, arenaGear);
  if (arenaWound) attachArenaWound(rig, arenaWound.wound.woundId);
  return { rig, isBeast: false };
}

/**
 * A readable floating nameplate sprite above an actor. Shared by the enemy and
 * player-side markers (Wave 7) so heroes, rivals and allies are recognizable in
 * the bowl, with distinct house/enemy accent colours.
 */
function buildNameplate(
  unitName: string,
  prefix: string,
  strokeColor: string,
  textColor: string,
): THREE.Sprite {
  const PLATE_HEIGHT = 64;
  const FULL_NAME_FONT = 'bold 21px Cinzel, Georgia, serif';
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = PLATE_HEIGHT;
  const g = canvas.getContext('2d');
  const cleanName = unitName.split('(')[0].trim();
  const plateLabel = `${prefix} · ${cleanName}`;
  let plateWidth = 280;
  if (g) {
    // Auto-size the plate to the full unit name instead of truncating it.
    g.font = FULL_NAME_FONT;
    let fontSize = 21;
    let measured = g.measureText(plateLabel).width;
    while (measured > 430 && fontSize > 15) {
      fontSize -= 1;
      g.font = `bold ${fontSize}px Cinzel, Georgia, serif`;
      measured = g.measureText(plateLabel).width;
    }
    plateWidth = Math.max(280, Math.min(480, Math.ceil(measured) + 32));
    canvas.width = plateWidth;
    g.fillStyle = 'rgba(12,8,10,0.9)';
    g.fillRect(0, 0, plateWidth, PLATE_HEIGHT);
    g.strokeStyle = strokeColor;
    g.lineWidth = 4;
    g.strokeRect(3, 3, plateWidth - 6, PLATE_HEIGHT - 6);
    g.font = `bold ${fontSize}px Cinzel, Georgia, serif`;
    g.fillStyle = textColor;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(plateLabel, plateWidth / 2, 33);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.minFilter = THREE.LinearFilter;
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      depthTest: false,
      opacity: 0.9,
      // Wave 23 — constant screen size. Without size attenuation the sprite is
      // sized in clip space, so the plate is the same readable chip in every
      // framing instead of swelling into a banner when the Action camera closes
      // in. The render loop sizes it each frame from the live camera FOV.
      sizeAttenuation: false,
    }),
  );
  // Keep the plate clear of the torso/head so weapon silhouettes stay readable.
  // +0.6 world units reads as roughly 16-20 px at the tactical camera distance.
  sprite.name = 'nameplate';
  sprite.userData.plateAspect = plateWidth / PLATE_HEIGHT;
  sprite.scale.set(0.2, 0.03, 1);
  sprite.position.y = 3.05;
  sprite.renderOrder = 5;
  return sprite;
}

function buildEnemyMarkers(unitName: string): THREE.Object3D[] {
  const markers: THREE.Object3D[] = [];

  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(0.92, 32),
    new THREE.MeshBasicMaterial({ color: 0xff4438, transparent: true, opacity: 0.55, depthWrite: false }),
  );
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.03;
  disc.renderOrder = 2;
  markers.push(disc);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.98, 0.06, 8, 32),
    new THREE.MeshBasicMaterial({ color: 0xff6b5e }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.05;
  ring.renderOrder = 2;
  markers.push(ring);

  markers.push(buildNameplate(unitName, 'ENEMY', '#ff4438', '#ff7b6e'));

  return markers;
}

function buildPlayerMarkers(isControllable: boolean, unitName: string, berserk = false): {
  markers: THREE.Object3D[];
  selectionRing: THREE.Mesh;
} {
  const markers: THREE.Object3D[] = [];
  const baseColor = berserk ? 0xc42f20 : isControllable ? 0xd4a44a : 0x45c4a8;
  const ringColor = berserk ? 0xff6b45 : isControllable ? 0xf5dba0 : 0x7ce0c9;

  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(0.88, 32),
    new THREE.MeshBasicMaterial({ color: baseColor, transparent: true, opacity: 0.42, depthWrite: false }),
  );
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.03;
  disc.renderOrder = 2;
  markers.push(disc);

  const selectionRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.96, 0.065, 8, 32),
    new THREE.MeshBasicMaterial({ color: ringColor }),
  );
  selectionRing.rotation.x = -Math.PI / 2;
  selectionRing.position.y = 0.05;
  selectionRing.renderOrder = 2;
  markers.push(selectionRing);

  // Wave 7: house-side nameplates mirror the enemy plates so the player's own
  // fighters — and everyone they sent to the sand — are recognizable in the bowl.
  markers.push(
    buildNameplate(
      unitName,
      berserk ? 'BERSERK HEIR' : 'HOUSE',
      berserk ? '#FF5A3C' : isControllable ? '#D4A44A' : '#45C4A8',
      berserk ? '#FFD1B8' : isControllable ? '#F5DBA0' : '#7CE0C9',
    ),
  );

  return { markers, selectionRing };
}

function disposeMaterial(mat: THREE.Material): void {
  const textured = mat as THREE.MeshStandardMaterial;
  textured.map?.dispose();
  textured.emissiveMap?.dispose();
  textured.alphaMap?.dispose();
  mat.dispose();
}

function disposeObject3D(obj: THREE.Object3D): void {
  obj.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    const mat = mesh.material as THREE.Material | THREE.Material[] | undefined;
    if (Array.isArray(mat)) mat.forEach(disposeMaterial);
    else if (mat) disposeMaterial(mat);
  });
}

/**
 * Wave 7 — burning-oil hazards are field-space visuals, not 6×5 tiles: the
 * real-time engine places them at floating grid coordinates. Rebuild only when
 * the hazard set itself changes (the 50 ms tick keeps the same hazards).
 */
function syncHazardVisuals(ctx: SceneCtx, hazards: readonly ArenaShowHazard[]): void {
  const sig = hazards
    .map((h) => `${h.id}:${h.x.toFixed(2)}:${h.y.toFixed(2)}:${h.radius.toFixed(2)}`)
    .join('|');
  if (sig === ctx.hazardSig) return;
  ctx.hazardSig = sig;
  while (ctx.hazardGroup.children.length > 0) {
    const child = ctx.hazardGroup.children[0];
    ctx.hazardGroup.remove(child);
    disposeObject3D(child);
  }
  for (const hazard of hazards) {
    const radius = Number.isFinite(hazard.radius) ? Math.max(0.1, hazard.radius) : 0.72;
    const group = new THREE.Group();
    group.position.copy(gridToWorld(hazard.x, hazard.y));
    group.userData = { hazardId: hazard.id, kind: hazard.kind };
    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(radius, 28),
      new THREE.MeshStandardMaterial({
        color: 0x2a1208,
        emissive: 0xe06d44,
        emissiveIntensity: 1.05,
        roughness: 0.45,
        metalness: 0.1,
        transparent: true,
        opacity: 0.68,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = 0.045;
    disc.renderOrder = 3;
    group.add(disc);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(radius, 0.055, 6, 36),
      new THREE.MeshBasicMaterial({
        color: 0xff8a3c,
        transparent: true,
        opacity: 0.8,
        depthWrite: false,
      }),
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.06;
    ring.renderOrder = 4;
    group.add(ring);
    ctx.hazardGroup.add(group);
  }
}

function rebuildTiles(ctx: SceneCtx, combat: CombatState): void {
  while (ctx.tilesGroup.children.length > 0) {
    const child = ctx.tilesGroup.children[0];
    ctx.tilesGroup.remove(child);
    disposeObject3D(child);
  }
  ctx.tileOverlays.clear();
  ctx.tilePickables.length = 0;

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x1b1822, roughness: 0.85, metalness: 0.14 });
  const highMat = new THREE.MeshStandardMaterial({ color: 0x3b352d, roughness: 0.6, metalness: 0.22 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xd4a44a, roughness: 0.35, metalness: 0.82 });
  const ruinsMat = new THREE.MeshStandardMaterial({ color: 0x453f4d, roughness: 0.72, metalness: 0.12 });
  const oilMat = new THREE.MeshStandardMaterial({
    color: 0x2b1610,
    emissive: 0xb83214,
    emissiveIntensity: 0.72,
    roughness: 0.25,
    metalness: 0.3,
  });
  const aetherMat = new THREE.MeshStandardMaterial({
    color: 0x10282c,
    emissive: 0x3ee8d2,
    emissiveIntensity: 0.85,
    roughness: 0.2,
    metalness: 0.25,
  });
  const barricadeMat = new THREE.MeshStandardMaterial({
    color: 0x18151d,
    emissive: 0x451a22,
    emissiveIntensity: 0.22,
    roughness: 0.7,
    metalness: 0.35,
  });

  for (const tile of combat.tiles) {
    const world = gridToWorld(tile.x, tile.y, tile.terrain);
    const tileGroup = new THREE.Group();
    tileGroup.position.set(world.x, 0, world.z);
    const tileTag = {
      tile: { x: tile.x, y: tile.y },
      tileX: tile.x,
      tileY: tile.y,
      terrain: tile.terrain,
    };
    tileGroup.userData = tileTag;

    const isHigh = tile.terrain === 'high_ground';
    const slabHeight = isHigh ? 0.36 : 0.08;
    const slabCenterY = isHigh ? 0.10 : -0.04;
    const topY = isHigh ? 0.28 : 0.0;

    const baseSlab = new THREE.Mesh(
      new THREE.BoxGeometry(TILE_SIZE, slabHeight, TILE_SIZE),
      isHigh ? highMat.clone() : stoneMat.clone(),
    );
    baseSlab.position.y = slabCenterY;
    baseSlab.receiveShadow = !ctx.isSoftwareGl;
    baseSlab.castShadow = isHigh && !ctx.isSoftwareGl;
    baseSlab.userData = tileTag;
    tileGroup.add(baseSlab);
    ctx.tilePickables.push(baseSlab);

    if (isHigh) {
      const trim = new THREE.Mesh(
        new THREE.BoxGeometry(TILE_SIZE + 0.06, 0.05, TILE_SIZE + 0.06),
        trimMat.clone(),
      );
      trim.position.y = 0.255;
      tileGroup.add(trim);
    } else if (tile.terrain === 'ruins') {
      const p1 = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.56, 8), ruinsMat.clone());
      p1.position.set(-0.74, 0.28, -0.74);
      const p2 = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.34, 0.38), ruinsMat.clone());
      p2.position.set(0.74, 0.17, 0.74);
      p2.rotation.y = 0.35;
      tileGroup.add(p1, p2);
    } else if (tile.terrain === 'oil_trench') {
      const pool = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.88, 0.03, 18), oilMat.clone());
      pool.position.y = 0.015;
      tileGroup.add(pool);
    } else if (tile.terrain === 'aether_conduit') {
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.82, 0.03, 16), aetherMat.clone());
      pad.position.y = 0.015;
      const runeRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.68, 0.035, 6, 24),
        new THREE.MeshBasicMaterial({ color: 0x7ce0c9 }),
      );
      runeRing.rotation.x = Math.PI / 2;
      runeRing.position.y = 0.035;
      tileGroup.add(pad, runeRing);
    } else if (tile.terrain === 'barricade') {
      const block = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.92, 1.48), barricadeMat.clone());
      block.position.y = 0.46;
      block.castShadow = !ctx.isSoftwareGl;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.08, 1.54), trimMat.clone());
      cap.position.y = 0.92;
      tileGroup.add(block, cap);
    }

    // Dynamic highlight overlay plane (always raycastable)
    const overlayMat = new THREE.MeshBasicMaterial({
      color: 0x3ee8d2,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const overlay = new THREE.Mesh(new THREE.PlaneGeometry(TILE_SIZE - 0.1, TILE_SIZE - 0.1), overlayMat);
    overlay.rotation.x = -Math.PI / 2;
    overlay.position.y = topY + 0.024;
    overlay.renderOrder = 1;
    overlay.userData = tileTag;
    tileGroup.add(overlay);
    ctx.tileOverlays.set(`${tile.x},${tile.y}`, overlay);
    ctx.tilePickables.push(overlay);

    ctx.tilesGroup.add(tileGroup);
  }

  // Dispose temporary prototype materials
  stoneMat.dispose();
  highMat.dispose();
  trimMat.dispose();
  ruinsMat.dispose();
  oilMat.dispose();
  aetherMat.dispose();
  barricadeMat.dispose();
}

function resolvePortraitForUnit(unit: CombatUnit, campaign: CampaignState): string {
  if (unit.id === 'hero') {
    return getCharacterPortrait('player', { gender: canonicalRoleGender(unit.roleTag, unit.gender) ?? campaign.profile.gender });
  }
  if (unit.id === 'companion') {
    return getCharacterPortrait('companion', { companionId: campaign.profile.companionId });
  }
  // Every beast rig gets its beast portrait — including the spectacular card's
  // wolves, lions and the player's own Venatio companion.
  if (isBeastCombatUnit(unit)) {
    const pet = unit.id.startsWith('pet_')
      ? campaign.pets.find((p) => `pet_${p.id}` === unit.id)
      : undefined;
    return getCharacterPortrait('beast', {
      species: pet?.species ?? unit.beastArchetype ?? unit.name,
      beastId: unit.id,
    });
  }
  if (unit.id.startsWith('ally_')) {
    // Resolve by roster id first: spectacle card roleTags ("Atlantis Heir",
    // "Consort", "Atlantis Mädchen") do not spell "child"/"spouse".
    const heir = campaign.dynasty.heirs.find((h) => `ally_${h.id}` === unit.id);
    if (heir) {
      return getCharacterPortrait('heir', {
        gender: heir.gender,
        doctrineFocus: heir.doctrineFocus,
        madchen: heir.madchen?.enrolled,
      });
    }
    const agentId = unit.id.slice('ally_'.length);
    const roleTag = unit.roleTag.toLowerCase();
    if (campaign.dynasty.spouseAgentId === agentId || roleTag.includes('spouse') || roleTag.includes('consort')) {
      return getCharacterPortrait('spouse', { gender: canonicalRoleGender(unit.roleTag, unit.gender) });
    }
    if (roleTag.includes('child') || roleTag.includes('heir') || roleTag.includes('mädchen')) {
      return getCharacterPortrait('heir', { gender: canonicalRoleGender(unit.roleTag, unit.gender) });
    }
    return getCharacterPortrait('citizen', { role: unit.visualArchetype });
  }
  if (unit.id.startsWith('swarm_')) {
    return getCharacterPortrait('operative');
  }
  if (unit.id.startsWith('slave_')) {
    return getCharacterPortrait('slave');
  }
  return getCharacterPortrait('enemy', {
    archetype: unit.visualArchetype ?? unit.archetype,
    id: unit.id,
  });
}

/** W2-A11Y-100 — the verdict sheet dialog is labelled by its own heading. */
const VERDICT_SHEET_TITLE_ID = 'arena-verdict-sheet-title';

export const CombatArena3D: React.FC<CombatArena3DProps> = ({
  combat,
  campaign,
  loadEpoch = 0,
  autoTheatre = false,
  onSelectUnit,
  onSelectAbility,
  onExecuteMove,
  onExecuteAbility,
  onActivateCompanionBuff,
  onTriggerSwarmOverwatch,
  onToggleAdviceHighlight,
  onEndTurn,
  onConcludeCombat,
  onSpectacleDose,
  onSpectacleSabotage,
  boutEvents,
  spectacleLedger,
  grade,
  onSpectacleUnleashBeast,
  onSpectacleBuyMob,
  onSpectacleRipClothes,
  onSpectacleVerdict,
  onSkipArenaTrial,
  onPlaceWager,
  onArenaShowTick,
  onPlaceArenaShowLiveBet,
  onSetArenaShowPlan,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  // Wave 11 — Focus on the Sand scrolls this root back to the top.
  const arenaRootRef = useRef<HTMLDivElement | null>(null);
  // Autofocus the real-time show: the 3D stage is scrolled into view on open.
  const arenaStageRef = useRef<HTMLDivElement | null>(null);
  const autoScrolledShowRef = useRef(false);
  const sceneRef = useRef<SceneCtx | null>(null);
  // Humiliations clothes-rip, 3D half (t84): hide the RAG_<id> gown mesh on
  // the live high-res clone and throw a cloth burst from the garment's bounds.
  // The BODY_<id> mesh, its skeleton and its running mixer stay exactly where
  // they were — there is no model swap and no animator teardown. The
  // engine/ledger half runs in App (onSpectacleRipClothes).
  const fireClothesRip = useCallback((unitId: string) => {
    const ctx = sceneRef.current;
    const actor = ctx?.actors.get(unitId);
    if (!ctx || !actor || actor.skeletalRipped) return;
    actor.skeletalRipped = true;
    const rigRoot = actor.rig.root;
    const rip = hideHighResRag(rigRoot);
    const pos = rip.center ?? new THREE.Vector3();
    if (!rip.center) {
      rigRoot.getWorldPosition(pos);
      pos.y += highResCastHeight(actor.skeletalModelId ?? 'citizen', actor.rig.scale) * 0.62;
    }
    ctx.vfx.spawnHitBurst({ position: pos, color: 0x241c2c, count: 26, speed: 2.8, duration: 0.75 });
    ctx.vfx.spawnHitBurst({ position: pos, color: 0xede6d6, count: 12, speed: 2.1, duration: 0.6 });
    try {
      arenaAudio.playArenaCrowd('laugh');
    } catch {
      // Sound must never break the order.
    }
  }, []);
  const lastSeqRef = useRef<number>(combat.lastActionSeq ?? 0);
  const lastStadiumPhaseRef = useRef<CombatState['phase']>(combat.phase);
  const encounterSigRef = useRef<string>('');
  const staggerTimersRef = useRef<number[]>([]);
  const finisherHoldRef = useRef<number | null>(null);
  const lastFinisherSigRef = useRef<string>('');
  // Finisher Camera: render-clock deadline until which the death-blow push-in
  // owns the Action framing (0 = inactive). While it is armed the director
  // follow does not overwrite the shot; the hold timeout clears it and the
  // resumed sim re-arms the normal Action framing on its next tick.
  const finisherCamRef = useRef<number>(0);
  // Wave 7: latest tick callback + one-shot audio/ledger markers. Refs keep the
  // rAF loop's effect from being torn down and restarted every time App
  // re-renders with a new combat object (which happens on every 50 ms step).
  const onArenaShowTickRef = useRef(onArenaShowTick);
  onArenaShowTickRef.current = onArenaShowTick;
  const arenaShowStartedRef = useRef<boolean>(false);
  const arenaStartTimerRef = useRef<number | null>(null);
  const arenaTerminalRef = useRef<string | null>(null);
  const ledgerCountRef = useRef<number>((spectacleLedger ?? []).length);
  const prefsPersistReadyRef = useRef<boolean>(false);
  // Distinguishes pointer-originated focus (mouse/touch) from keyboard focus,
  // so only Tab-focus pins an inspect-first target (Wave 6).
  const pointerFocusRef = useRef<boolean>(false);
  const pointerHandlersRef = useRef<{
    clickEnemy: (id: string, options?: { inspectFirst?: boolean }) => void;
    clickTile: (x: number, y: number, options?: { inspectFirst?: boolean }) => void;
  }>({
    clickEnemy: () => {},
    clickTile: () => {},
  });

  const [localSelectedUnitId, setLocalSelectedUnitId] = useState<string>('hero');
  const [localSelectedAbilityId, setLocalSelectedAbilityId] = useState<string | null>(
    combat.selectedAbilityId ?? null,
  );
  const [moveMode, setMoveMode] = useState<boolean>(false);
  const [hoveredEnemyId, setHoveredEnemyId] = useState<string | null>(null);
  // Touch/keyboard inspect-first target: pinned by a first selection, cleared
  // when it dies, when the active unit changes, or once a Strike is committed.
  const [inspectedEnemyId, setInspectedEnemyId] = useState<string | null>(null);
  const [logExpanded, setLogExpanded] = useState<boolean>(false);
  const [chronicleOpen, setChronicleOpen] = useState<boolean>(false);
  const [holdActive, setHoldActive] = useState<boolean>(false);
  const [finisherBanner, setFinisherBanner] = useState<boolean>(false);
  // Spectacle cards open on the wide cinematic framing; tactical bouts open on
  // the raised board framing. Pause / speed / preset persist in localStorage.
  const [arenaPrefs, setArenaPrefs] = useState<ArenaPrefs>(() => {
    // Wave 7/8: v2 prefs make the closer Action camera the default for a
    // real-time show; old v1 board-camera prefs are ignored on purpose. A
    // saved tactical/close preset is normalised before first render so the
    // framed shot, the camera bar and the Action director always agree.
    const prefs = readArenaPrefs(
      combat.arenaShow ? 'action' : combat.spectacle ? 'cinematic' : 'tactical',
    );
    if (combat.arenaShow) {
      if (prefs.preset === 'tactical' || prefs.preset === 'close') {
        return { ...prefs, preset: 'action' };
      }
      return prefs;
    }
    // Non-arena battles always open on their own framing; carrying an
    // Imperator/Crowd/Action preference over would leave the camera bar with
    // no active button while the scene sits on the tactical default.
    const nonArenaPreset: CameraPreset = combat.spectacle ? 'cinematic' : 'tactical';
    return prefs.preset === nonArenaPreset ? prefs : { ...prefs, preset: nonArenaPreset };
  });
  // Authoritative pause: local to this bout and never restored from storage.
  // Only speed/camera ride in `arenaPrefs` (localStorage), so a new bout can
  // never open silently frozen on the first turn.
  const [paused, setPaused] = useState<boolean>(false);
  const cameraPreset = arenaPrefs.preset;
  const speed = arenaPrefs.speed;
  // The render loop closes over its first render's state; mirror the show
  // speed so the animation clock follows the 1×/2× toggle live (Wave 95).
  const speedRef = useRef(speed);
  speedRef.current = speed;
  const [webglError, setWebglError] = useState<string | null>(null);
  // The title card no longer eats the first exchange: auto-play waits for it,
  // and reduced motion skips it entirely.
  const [spectacleIntro, setSpectacleIntro] = useState<boolean>(
    () => Boolean(combat.spectacle) && !prefersReducedMotion(),
  );
  // The Purse and the Odds: which market the throne is considering.
  const [wagerKind, setWagerKind] = useState<ArenaBetKind>('win');
  // Wave 7 — the live book's selection.
  const [liveBookSide, setLiveBookSide] = useState<'house' | 'enemy'>('house');
  const [liveBookStake, setLiveBookStake] = useState<number>(() => ARENA_SHOW_LIVE_BET_STAKES[0]);
  // Wave 9 — the HTML PiP frame mirrors the render loop's 600×240 threshold so
  // it is never visible when the WebGL inset is not actually drawn.
  const [insetEligible, setInsetEligible] = useState<boolean>(false);
  // Wave 11 — Focus on the Sand hides the pre-stage briefing. Local to the
  // bout (no persistence); gated on arenaShow wherever it is used.
  const [focusMode, setFocusMode] = useState(false);
  // Battle view controls for every mode, not only the real-time spectacle:
  // the field can be decluttered (briefings/guidance/telegraphs folded) and
  // the battle root can take the whole viewport. The CSS theatre is always
  // available; the native Fullscreen API is called as an enhancement.
  const [battleFullscreen, setBattleFullscreen] = useState<boolean>(() => Boolean(autoTheatre && combat.arenaShow));
  const [battleClean, setBattleClean] = useState(false);
  const [battleIntelOpen, setBattleIntelOpen] = useState(false);
  const [arenaOverlay, setArenaOverlay] = useState<'bets' | 'humiliations' | 'schemes' | 'verdict' | null>(null);
  // Slay Fatality: a short, camera-owned execution beat that starts only when the
  // player turns a winning thumb down. null means the ordinary arena is in control.
  const [fatalityCine, setFatalityCine] = useState<{
    kind: 'fatality' | 'humiliation';
    stage: 'wind-up' | 'strike';
    attackerName: string;
    victimName: string;
    style: FatalityStyleId;
    moveName: string;
    windup: string;
    propIds?: HumiliationPropId[];
    propLabel?: string;
    crowdLine?: string;
    /** Which answer the tiers give at the strike: a laugh for the mock, a cheer for the kill. */
    reaction?: 'laugh' | 'cheer';
  } | null>(null);
  const preFullscreenCleanRef = useRef(false);
  const battleFullscreenNativeRef = useRef(false);
  const autoTheatreBootRef = useRef(false);
  const fatalityTokenRef = useRef(0);
  const fatalitySlowUntilRef = useRef(0);
  /** Live verdict-clip bearer while a slay/humiliate reaction clip plays. */
  const verdictClipRef = useRef<{ root: THREE.Object3D; name: VerdictClipName } | null>(null);
  const verdictHeadRootRef = useRef<THREE.Object3D | null>(null);
  /** t54 — the severed head thrown free by a cleave fatality, if any. */
  const decapHeadRef = useRef<SeveredHeadState | null>(null);
  const verdictHeadBaselineRef = useRef<number | null>(null);
  const verdictViewRef = useRef<{ left: number; top: number; width: number; height: number } | null>(null);
  /** Wave 95 — sampled verdict contact anchor, live from the strike beat on. */
  const verdictContactRef = useRef<VerdictContactAnchor | null>(null);
  const lastSpectacleVerdictRef = useRef(combat.spectacleVerdict);
  const lastSpectacleEpochRef = useRef(loadEpoch);
  /** Wave 95 (W2-ANIM-MOTION-PROOF-01) — additive, read-only verdict beat
   * markers feeding the per-frame data-animation-phase + window.__arenaAnimProbe. */
  const verdictBeatRef = useRef<'none' | 'wind-up' | 'strike' | 'settled' | 'restored'>('none');
  const verdictSettledRef = useRef(false);
  const verdictRestoredUntilRef = useRef(0);
  /** Show-clock time at which the mixer first reported the verdict clip `held`; -1 while not held. */
  const verdictHeldSinceRef = useRef(-1);
  const humiliationPropsRef = useRef<THREE.Object3D[]>([]);
  const trialVerdictAutoOpenedRef = useRef<string | null>(null);
  // W2-A11Y-100 — the verdict sheet is a keyboard dialog: focus moves into
  // the sheet on open (auto-open or the Verdict chip), Tab / Shift+Tab are
  // trapped inside it, Escape closes it and hands focus back to that chip.
  const verdictSheetRef = useRef<HTMLDivElement | null>(null);
  const verdictChipRef = useRef<HTMLButtonElement | null>(null);
  const previousArenaOverlayRef = useRef<'bets' | 'humiliations' | 'schemes' | 'verdict' | null>(null);

  const arenaShow = combat.arenaShow;
  const hasArenaShow = Boolean(arenaShow);
  const arenaShowLive = Boolean(arenaShow) && combat.phase === 'player' && !arenaShow?.finished;
  /** The real-time arena theatre: auto-open from the world's enter button, or
   * any show put into Full Screen Battle. Dense HUDs stay mounted behind HUD. */
  const arenaTheatre = Boolean(arenaShow && battleFullscreen);
  /** The verdict sheet only exists as a dialog while the theatre is up and the
   * verdict overlay is the open one (the outcome strip becomes that dialog). */
  const verdictSheetOpen = arenaTheatre && arenaOverlay === 'verdict';
  /** The vetting rite reuses the show, but never pays a purse or sanctions a kill. */
  const isArenaTrial = combat.missionType === 'arena_trial';
  // Wave 8 — Action director camera. Starts armed for a real-time show that
  // opens on the Action preset; a drag or another preset hands the camera back
  // to the player until they pick Action again. A ref survives combat ticks.
  const directorFollowRef = useRef<boolean>(
    Boolean(combat.arenaShow) && arenaPrefs.preset === 'action',
  );
  const arenaShowLiveRef = useRef<boolean>(arenaShowLive);
  arenaShowLiveRef.current = arenaShowLive;
  // Read by the (once-mounted) render loop to gate the Imperial Box PiP.
  const arenaShowActiveRef = useRef<boolean>(hasArenaShow);
  arenaShowActiveRef.current = hasArenaShow;
  // Wave 10 — Mob Momentum & Crowd Surge (pure, total and legacy-safe). The
  // last-seen surge count is initialised from the current engine count so a
  // mount or a save reload never replays the surge beat.
  const momentumView = arenaShow ? arenaShowMomentumOf(combat) : null;
  const arenaFavor = campaign.imperatorArenaFavor ?? 0;
  const arenaFavorTier = Math.max(-4, Math.min(8, Math.floor(Math.max(-100, Math.min(200, arenaFavor)) / 25)));
  const arenaFavorPct = arenaFavorTier * 5;
  const arenaCrowdChant = arenaShow ? computeBrands(campaign)[0] : undefined;
  const surgeCount = momentumView?.surgeCount ?? 0;
  const surgeCountSeenRef = useRef<number>(surgeCount);
  // App bumps loadEpoch when a saved combat payload replaces this mounted
  // show (including an earlier save of the same show). Baseline the surge
  // count on every load so an already-recorded surge never replays its beat.
  const surgeLoadSeenRef = useRef<number>(loadEpoch);

  // --- The Purse and the Odds (Wave 2) ---------------------------------------
  // The wager dock is only live before the first blow; once combat.arenaWager is
  // written the same panel becomes a read-only placed summary for the bout.
  const wagerOdds = computeWagerOdds(combat);
  const wagerPurse = Number.isFinite(campaign.dinarii) ? Math.max(0, campaign.dinarii) : 0;
  const wagerStakeCap = Math.min(
    WAGER_LIMITS.max,
    Math.floor(wagerPurse * WAGER_LIMITS.maxShare)
  );
  const wagerDockOpen =
    combat.missionType === 'gladiator_games' &&
    combat.phase === 'player' &&
    (arenaShow
      ? !arenaShow.finished && arenaShow.liveMarket.round === 0
      : combat.turn === 1);
  const showWagerDock =
    combat.missionType === 'gladiator_games' &&
    (wagerDockOpen || Boolean(combat.arenaWager));

  const playerUnits = combat.units.filter((u) => u.faction === 'player' && u.hp > 0);
  const enemyUnits = combat.units.filter((u) => u.faction === 'enemy' && u.hp > 0);
  const npcUnits = playerUnits.filter((u) => u.controller === 'npc');
  const controllableUnits = playerUnits.filter((u) => u.controller !== 'npc');

  const activeUnitId = combat.selectedUnitId ?? localSelectedUnitId;
  const selectedUnit =
    controllableUnits.find((u) => u.id === activeUnitId) ?? controllableUnits[0];

  const activeAbilityId = combat.selectedAbilityId ?? localSelectedAbilityId;
  const selectedAbility =
    activeAbilityId && selectedUnit?.abilityIds.includes(activeAbilityId)
      ? COMBAT_ABILITIES[activeAbilityId]
      : undefined;

  const bonuses = useMemo(() => getHeroCombatBonuses(campaign), [campaign]);
  const companionDef =
    AI_COMPANIONS.find((c) => c.id === campaign.profile.companionId) ?? AI_COMPANIONS[0];

  // --- Barker's Box & the mob's mood -----------------------------------------
  // One narrative input feeds all three derived reads: the praeco's feed, the
  // crowd meter and the stadium. `boutEvents`/`spectacleLedger` are App state
  // (transient); absent, the feed opens on card_open and the crowd is seeded.
  const narrativeInput = useMemo<BoutNarrativeInput>(
    () => ({
      combat,
      campaign,
      events: boutEvents ?? [],
      interventions: spectacleLedger ?? [],
      card: combat.spectatorBout,
    }),
    [combat, campaign, boutEvents, spectacleLedger],
  );
  const barkerFeed = useMemo(() => barkerLines(narrativeInput), [narrativeInput]);
  const crowd = useMemo(() => deriveCrowd(narrativeInput), [narrativeInput]);
  // Wave 96 (W2-PSY-91A) — the thumb remembers. The live price faces read the
  // same pure `verdictPayout` math the engine stamps on the bout when the thumb
  // falls: the satiety ladder from the last three verdicts + the pre-thumb chant.
  const verdictPreviews = useMemo(() => {
    const recentChoices = normalizeVerdictHistory(campaign.arenaVerdictHistory).map((entry) => entry.choice);
    const input = { recentChoices, crowd, demand: combat.crowdDemand ?? null };
    return {
      spare: verdictPayout('spare', input),
      slay: verdictPayout('slay', input),
      humiliate: verdictPayout('humiliate', input),
    };
  }, [campaign.arenaVerdictHistory, crowd, combat.crowdDemand]);
  const crowdView = useMemo(() => crowdVerdict(crowd), [crowd]);
  const crowdIntensity = useMemo(
    () => Math.max(0, Math.min(1, stadiumFervor(crowd))),
    [crowd],
  );
  // Wave 2 — the delayed arena start reads the latest meter when its timer
  // fires, and the verdict / comical effects keep tiny reaction floors.
  const crowdIntensityRef = useRef<number>(crowdIntensity);
  crowdIntensityRef.current = crowdIntensity;
  const crowdVerdictSeenRef = useRef<string>(crowdView.id);
  const crowdVerdictCueAtRef = useRef<number>(-Infinity);
  const comicalLaughAtRef = useRef<number>(-Infinity);
  // Comical / humiliation rigs (rubber chicken, diaper of shame, motley bells…)
  // are the units the mob laughs at — the same pure gear summary the verdict
  // card reads, so the cue always agrees with the rig the crowd can see.
  const comicalUnitIds = useMemo(() => {
    const summary = arenaGearSummaryForCombat(campaign, combat, combat.spectatorBout);
    return new Set(
      summary.weapons
        .filter((weapon) => weapon.comical || weapon.humiliation)
        .map((weapon) => weapon.unitId),
    );
  }, [campaign, combat]);
  const isArenaCard = combat.missionType === 'gladiator_games';
  const challengeDispatch = combat.livingWorldChallengeId
    ? worldDispatchById(campaign, combat.livingWorldChallengeId)
    : null;
  const openChallenge =
    challengeDispatch && challengeDispatch.kind === 'arena_challenge'
      ? challengeDispatch.payload
      : null;
  const envoys = isArenaCard ? arenaEnvoys(campaign) : [];

  const reachableTiles = useMemo(
    () => (selectedUnit && combat.phase === 'player' ? getReachableTiles(selectedUnit, combat) : []),
    [selectedUnit, combat],
  );

  const selectedUnitTile = selectedUnit
    ? getTileAt(combat.tiles, selectedUnit.x, selectedUnit.y)
    : undefined;
  const effectiveRange =
    selectedAbility && selectedUnit
      ? selectedAbility.range + (selectedUnitTile?.terrain === 'high_ground' ? 1 : 0)
      : 0;

  const hoveredEnemy = hoveredEnemyId
    ? enemyUnits.find((u) => u.id === hoveredEnemyId)
    : undefined;
  const inspectedEnemy = inspectedEnemyId
    ? enemyUnits.find((u) => u.id === inspectedEnemyId)
    : undefined;
  // Hover (desktop mouse) wins while present; otherwise the pinned touch/
  // keyboard target; otherwise the historical single-enemy preview fallback.
  const previewTarget =
    hoveredEnemy ?? inspectedEnemy ?? (enemyUnits.length === 1 ? enemyUnits[0] : undefined);
  const previewPinned = Boolean(inspectedEnemy && previewTarget?.id === inspectedEnemy.id);
  const previewAbility =
    selectedAbility ??
    (selectedUnit?.abilityIds[0] ? COMBAT_ABILITIES[selectedUnit.abilityIds[0]] : undefined);
  const attackPreview =
    selectedUnit && previewAbility && previewTarget && previewAbility.baseDamage > 0
      ? computeAttackPreview(
          selectedUnit,
          previewTarget,
          previewAbility,
          combat,
          bonuses.comboBonusPct,
          bonuses.highGroundBonusPct,
        )
      : null;

  // A pinned inspect-first target only lives while it is on the sand. The id
  // signature keeps this effect from running on every unrelated render.
  const enemyIdSig = enemyUnits.map((u) => u.id).join('|');
  useEffect(() => {
    if (inspectedEnemyId === null) return;
    if (enemyUnits.some((u) => u.id === inspectedEnemyId)) return;
    setInspectedEnemyId(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inspectedEnemyId, enemyIdSig]);

  // A new active unit invalidates the pinned target (it was previewed with
  // the old unit's abilities).
  useEffect(() => {
    setInspectedEnemyId(null);
  }, [selectedUnit?.id]);

  // Sync local selection when engine resets combat.selectedAbilityId via keyboard 1-4
  useEffect(() => {
    if (combat.selectedAbilityId) {
      setLocalSelectedAbilityId(combat.selectedAbilityId);
    }
  }, [combat.selectedAbilityId]);

  // --- Wave 7: real-time arena show rAF accumulator -------------------------
  // Only a live show ticks; pause, the 1.2 s intro card and the finisher hold
  // suspend it exactly like the old turn timers did. Real elapsed time is
  // scaled by 1×/2× and handed to App ONCE per frame (capped at 2000 ms).
  // advanceArenaShow substeps 50 ms internally and returns every event from the
  // whole batch — looping one call per 50 ms step would let React batch the
  // setState calls and drop earlier batches' `lastActionEvents`.
  useEffect(() => {
    if (!arenaShowLive) return;
    if (paused || holdActive || spectacleIntro) return;
    if (!onArenaShowTickRef.current) return;
    let raf = 0;
    let last = performance.now();
    let acc = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const elapsed = Math.max(0, Math.min(250, now - last));
      last = now;
      acc += elapsed * speed;
      if (acc < ARENA_SHOW_STEP_MS) return;
      const dtMs = Math.min(2000, acc);
      acc -= dtMs;
      onArenaShowTickRef.current?.(dtMs);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [arenaShowLive, paused, holdActive, spectacleIntro, speed]);

  // Wave 7 audio: horn + ambience on the first live render of an arena show,
  // crowd bed scaled from the same meter the HUD shows, and one-shot result
  // stings when the show ends. Every call is guarded — Web Audio may be absent
  // in headless browsers and audio must never break the simulation tick.
  // Wave 2 — the arena's own horn waits out the 1.08 s battle swirl (and the
  // App battle call with it): one stinger at a time, then the mob and the horn.
  useEffect(() => {
    if (!arenaShowLive || arenaShowStartedRef.current) return;
    arenaShowStartedRef.current = true;
    const startArenaCue = () => {
      if (!arenaShowLiveRef.current) return;
      try {
        const crowdIntensity = crowdIntensityRef.current;
        arenaAudio.unlock();
        arenaAudio.startArenaAmbience(crowdIntensity);
        arenaAudio.playArenaHorn('start');
      } catch {
        // Sound is a nicety.
      }
    };
    try {
      if (arenaStartTimerRef.current !== null) window.clearTimeout(arenaStartTimerRef.current);
      const reducedMotion =
        typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      arenaStartTimerRef.current = window.setTimeout(() => {
        arenaStartTimerRef.current = null;
        startArenaCue();
      }, reducedMotion ? ARENA_START_CUE_REDUCED_MS : ARENA_START_CUE_DELAY_MS);
    } catch {
      // A host without timers still gets the cue immediately.
      startArenaCue();
    }
  }, [arenaShowLive, crowdIntensity]);

  useEffect(() => {
    if (!arenaShowLive) return;
    try {
      arenaAudio.setArenaAmbience(crowdIntensity);
    } catch {
      // Sound is a nicety.
    }
  }, [arenaShowLive, crowdIntensity]);

  // Wave 2 — optional pre-rendered actor voice samples (public/audio/arena).
  // Sample-first with procedural fallback: the loader is inert when files are
  // missing, undecodable or Web Audio is unavailable, and every cue still
  // synthesises through arenaAudio. The marker attributes on the container
  // report progress (data-arena-actor-audio-loaded / -state).
  useEffect(() => {
    if (!arenaShowLive) return;
    const container = containerRef.current;
    try {
      arenaActorAudio.attach(container);
    } catch {
      // Samples are an enhancement; procedural voices keep playing.
    }
    return () => {
      try {
        arenaActorAudio.detach(container);
      } catch {
        // ignore
      }
    };
  }, [arenaShowLive]);

  useEffect(() => {
    if (!arenaShow) return;
    if (combat.phase !== 'victory' && combat.phase !== 'defeat') return;
    // Wave 96 (W2-AUDIO-16) — the verdict card is the only place the thumbs
    // choice can be made, so the terminal horn must not fire while a
    // spectacle verdict is pending (the card owns the sound; the bed keeps
    // running). On 'slay' / 'humiliate' the finisher score takes over and
    // plays nothing here; only 'spare' keeps today's victory fanfare.
    if (combat.phase === 'victory' && combat.spectacle && !combat.spectacleVerdict) return;
    const key = `${combat.phase}|${arenaShow.elapsedMs}`;
    if (arenaTerminalRef.current === key) return;
    arenaTerminalRef.current = key;
    const verdict = combat.spectacleVerdict;
    if (combat.phase === 'victory' && combat.spectacle && verdict !== 'spare') return;
    try {
      arenaAudio.stopArenaAmbience();
      arenaAudio.playArenaHorn(combat.phase === 'victory' ? 'victory' : 'defeat');
      arenaAudio.playArenaCrowd(combat.phase === 'victory' ? 'cheer' : 'gasp');
      // Wave 2 — the verdict carries a leitmotif: the hero's Sovereign's Rise on
      // victory, the Imperator's Iron Decree when the house itself falls.
      arenaAudio.playArenaMotif(combat.phase === 'victory' ? 'hero' : 'imperator');
    } catch {
      // Sound is a nicety.
    }
  }, [arenaShow, combat.phase, combat.spectacle, combat.spectacleVerdict]);

  // Wave 2 — the mob answers a slipping verdict: a restless cavea murmurs, a
  // bored cavea starts to boo. Rising bands stay with the existing cheer/surge
  // beats; the 6 s floor keeps verdict flapping from becoming a cue loop.
  useEffect(() => {
    const prev = crowdVerdictSeenRef.current;
    crowdVerdictSeenRef.current = crowdView.id;
    if (prev === crowdView.id || !arenaShowLive) return;
    const cue = arenaCrowdForVerdict(crowdView.id);
    if (!cue) return;
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (now - crowdVerdictCueAtRef.current < CROWD_VERDICT_CUE_GAP_MS) return;
    crowdVerdictCueAtRef.current = now;
    try {
      arenaAudio.playArenaCrowd(cue);
    } catch {
      // Sound is a nicety.
    }
  }, [crowdView.id, arenaShowLive]);

  // Wave 10 — surge beat: each NEW Crowd Surge (a higher surgeCount while the
  // show is live) gets exactly one cheer, war horn and Imperator "awe". The
  // ref is initialised from the current count on mount/reload and always
  // tracks the latest count; an App save-load (loadEpoch change) rebases it,
  // so a remount, save-load or lower count never replays the cue; the audio
  // calls stay guarded like the other cues.
  useEffect(() => {
    const loaded = surgeLoadSeenRef.current !== loadEpoch;
    surgeLoadSeenRef.current = loadEpoch;
    const prev = surgeCountSeenRef.current;
    surgeCountSeenRef.current = surgeCount;
    if (loaded) return;
    if (surgeCount <= prev || !arenaShowLive) return;
    try {
      arenaAudio.playArenaCrowd('cheer');
      arenaAudio.playArenaCue('war_horn');
      // Wave 2 — the Imperator's awe is answered by his motif (ducks the score).
      arenaAudio.playArenaMotif('imperator');
    } catch {
      // Sound is a nicety.
    }
    sceneRef.current?.stadium.triggerImperatorReaction?.('awe');
    // Wave 23 — the stands answer the surge: a rising band sweeps the cavea.
    sceneRef.current?.stadium.triggerCrowdWave?.();
  }, [surgeCount, arenaShowLive, loadEpoch]);

  useEffect(
    () => () => {
      try {
        if (arenaStartTimerRef.current !== null) {
          window.clearTimeout(arenaStartTimerRef.current);
          arenaStartTimerRef.current = null;
        }
        arenaAudio.stopArenaAudio();
        arenaActorAudio.dispose();
      } catch {
        // Sound is a nicety.
      }
    },
    [],
  );

  // Wave 7: intervention sounds follow ledger growth (one cue per new entry).
  useEffect(() => {
    const count = (spectacleLedger ?? []).length;
    if (count > ledgerCountRef.current) {
      const entry = spectacleLedger?.[count - 1];
      const kind: 'dose' | 'sabotage' | 'unleash' | 'rally' = !entry
        ? 'dose'
        : entry.kind.startsWith('dose')
          ? 'dose'
          : entry.kind.startsWith('sabotage')
            ? 'sabotage'
            : entry.kind === 'unleash_beast'
              ? 'unleash'
              : 'rally';
      try {
        arenaAudio.playArenaIntervention(kind);
      } catch {
        // Sound is a nicety.
      }
    }
    ledgerCountRef.current = count;
  }, [spectacleLedger]);

  // Spectator engagements resolve themselves: after a short beat on each turn,
  // the engine runs the enemy phase and the retinue's own actions. Spectacles
  // hold each turn a beat longer so the crowd can watch — and the sovereign can
  // still dose a fighter or sabotage the opponent before the next exchange.
  // The card must still resolve unattended: pause, the intro card and the
  // finisher hold only *delay* the timer, they never cancel it.
  useEffect(() => {
    // Wave 7: real-time arena shows are driven by the rAF tick, never by the
    // legacy auto-end-turn timer. Keep the old timer only for legacy cards.
    if (combat.arenaShow) return;
    if (!combat.spectator || combat.phase !== 'player') return;
    if (paused || holdActive || spectacleIntro) return;
    const beat = Math.round((combat.spectacle ? 1700 : 1900) / speed);
    const timer = window.setTimeout(() => {
      onEndTurn();
    }, beat);
    return () => window.clearTimeout(timer);
  }, [
    combat.spectator,
    combat.phase,
    combat.turn,
    combat.spectacle,
    onEndTurn,
    paused,
    holdActive,
    spectacleIntro,
    speed,
  ]);

  // Persist the show controls (localStorage only — never campaign state).
  // Pause is intentionally absent: it is per-bout state, not a preference.
  useEffect(() => {
    // Do not overwrite saved prefs on the very first render with the arena-show
    // cinematic default; only a later user choice should persist.
    if (!prefsPersistReadyRef.current) {
      prefsPersistReadyRef.current = true;
      return;
    }
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(
          ARENA_PREFS_KEY,
          JSON.stringify({ speed: arenaPrefs.speed, preset: arenaPrefs.preset }),
        );
      }
    } catch {
      // Storage can be unavailable (private mode); the prefs are a nicety.
    }
  }, [arenaPrefs]);

  // Wave 9 — mirror the PiP render threshold (container ≥ 600 × 240 CSS px) in
  // React state, and require a ≥768px viewport so the overlay never collides
  // with the narrow Barker's Box (which moves to the top-right at md). The
  // render loop reads the same eligibility ref, so pixels and frame agree.
  const arenaTheatreCleanRef = useRef<boolean>(false);
  arenaTheatreCleanRef.current = arenaTheatre && !battleIntelOpen;
  const theatreMarkersHiddenRef = useRef(false);
  const insetEligibleRef = useRef<boolean>(false);
  useEffect(() => {
    if (!arenaShow) {
      insetEligibleRef.current = false;
      setInsetEligible(false);
      return;
    }
    const container = containerRef.current;
    if (!container) return;
    const measure = () => {
      const next =
        window.innerWidth >= 768 &&
        container.clientWidth >= 600 &&
        container.clientHeight >= 240;
      insetEligibleRef.current = next;
      setInsetEligible((prev) => (prev === next ? prev : next));
    };
    measure();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure);
      return () => window.removeEventListener('resize', measure);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(container);
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [hasArenaShow]);

  // The finisher hold: a 1.2 s held breath on a processed defeat event. Skipped
  // entirely — no hold, no banner — under reduced motion or software WebGL.
  useEffect(() => {
    // The finisher hold is a spectacle beat; tactical battles are untouched.
    if (!combat.spectacle) return;
    const defeat = (combat.lastActionEvents ?? []).find((event) => event.kind === 'defeat');
    if (!defeat) return;
    const signature = `${combat.lastActionSeq ?? 0}:${defeat.id}`;
    if (lastFinisherSigRef.current === signature) return;
    lastFinisherSigRef.current = signature;
    const isSoftwareGl = sceneRef.current?.isSoftwareGl ?? detectSoftwareWebGL();
    if (prefersReducedMotion() || isSoftwareGl) {
      setHoldActive(false);
      setFinisherBanner(false);
      return;
    }
    if (finisherHoldRef.current !== null) window.clearTimeout(finisherHoldRef.current);
    setHoldActive(true);
    setFinisherBanner(true);
    // Finisher Camera: on that same 1.2 s held breath the Action-follow view
    // pushes in on the fallen fighter, then eases back to the director framing
    // when the sim resumes. Only while the Action follow is armed and the card
    // is a real-time arena show — explicit presets, a dragged orbit camera,
    // reduced motion and software WebGL keep their own framing (the guards
    // above already returned for the last two).
    if (combat.arenaShow && directorFollowRef.current) {
      const camCtx = sceneRef.current;
      const fallen = camCtx?.actors.get(defeat.unitId);
      if (camCtx && fallen) {
        const target = new THREE.Vector3(
          fallen.rig.root.position.x,
          fallen.isBeast ? 0.55 : 0.95,
          fallen.rig.root.position.z,
        );
        // Keep the current azimuth so the push-in reads as a dolly, not a cut.
        const dir = new THREE.Vector3().subVectors(camCtx.camera.position, target);
        dir.y = 0;
        if (dir.lengthSq() < 0.01) dir.set(0, 0, 1);
        dir.normalize();
        camCtx.desiredTarget.copy(target);
        camCtx.desiredCamPos.copy(target).addScaledVector(dir, 4.4);
        camCtx.desiredCamPos.y = target.y + 1.45;
        camCtx.desiredFov = 38;
        camCtx.cameraAnimating = true;
        finisherCamRef.current = performance.now() + FINISHER_HOLD_MS;
      }
    }
    finisherHoldRef.current = window.setTimeout(() => {
      finisherHoldRef.current = null;
      finisherCamRef.current = 0;
      setHoldActive(false);
      setFinisherBanner(false);
    }, FINISHER_HOLD_MS);
  }, [combat.lastActionSeq, combat.lastActionEvents, combat.spectacle]);

  useEffect(
    () => () => {
      if (finisherHoldRef.current !== null) window.clearTimeout(finisherHoldRef.current);
    },
    [],
  );

  const setAbility = useCallback(
    (abilityId: string | null) => {
      setLocalSelectedAbilityId(abilityId);
      setMoveMode(false);
      if (abilityId && onSelectAbility) {
        onSelectAbility(abilityId);
      }
    },
    [onSelectAbility],
  );

  const selectUnit = useCallback(
    (unitId: string) => {
      setLocalSelectedUnitId(unitId);
      setMoveMode(false);
      if (onSelectUnit) {
        onSelectUnit(unitId);
      }
    },
    [onSelectUnit],
  );

  // --- Three.js Scene Lifecycle ------------------------------------------------
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglError('WebGL rendering is unavailable in this browser context.');
      return;
    }

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b0a0c);
    // Dark-violet exponential haze: enough to seat the far stands in the
    // eclipse gloom, weak enough to leave them readable from the tactical
    // camera (well inside OrbitControls' 34-unit max distance).
    scene.fog = new THREE.FogExp2(0x120e1c, isSoftwareGl ? 0.0075 : 0.0095);

    const w0 = Math.max(320, container.clientWidth || 640);
    const h0 = Math.max(320, container.clientHeight || 480);

    // Wave 7: real-time shows open on the Action camera (weapons and
    // nameplates readable) unless the player saved another spectacle framing.
    const initialPreset: Exclude<CameraPreset, 'close'> = combat.arenaShow
      ? arenaPrefs.preset === 'close' || arenaPrefs.preset === 'tactical'
        ? 'action'
        : arenaPrefs.preset
      : combat.spectacle
        ? 'cinematic'
        : 'tactical';
    const initialFraming = CAMERA_FRAMINGS[initialPreset];
    const camera = new THREE.PerspectiveCamera(initialFraming.fov, w0 / h0, 0.1, 160);
    camera.position.set(...initialFraming.position);
    // Wave 9 — Imperial Box picture-in-picture camera. Same transform as the
    // Imperator preset, fixed to the inset frame's aspect. It is never parented
    // to the scene and has no GPU allocations of its own.
    const insetCamera = new THREE.PerspectiveCamera(
      CAMERA_FRAMINGS.imperator.fov,
      ARENA_CAMERA_ANCHORS.inset.width / ARENA_CAMERA_ANCHORS.inset.height,
      0.1,
      160,
    );
    insetCamera.name = 'imperial_inset_camera';
    insetCamera.position.set(...CAMERA_FRAMINGS.imperator.position);
    insetCamera.lookAt(...CAMERA_FRAMINGS.imperator.target);

    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w0, h0, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    // The verifier's captures read mean luma ~26-31; the arena goal needs a
    // readable dark. Lift exposure alongside the lights without clipping the
    // cyan holo seal.
    renderer.toneMappingExposure = 1.44;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    // The PiP inset renders the same scene a second time each frame. Refresh
    // the key light's shadow map once in the main pass, then let the inset
    // reuse it instead of doubling the shadow-map cost.
    renderer.shadowMap.autoUpdate = false;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...initialFraming.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    // Detail inspection: the wheel/touch pinch can come all the way in to a
    // face, a cuirass or a wound dressing (0.35 m from the orbit target) and
    // `zoomToCursor` walks the target toward whatever the pointer is on, so a
    // reader can zoom straight into one fighter instead of only circling the
    // arena centroid. The far clamp is unchanged.
    controls.minDistance = 0.35;
    controls.maxDistance = 34;
    controls.zoomToCursor = true;
    // The Imperator anchor is nearly level (phi ≈ 1.4645 rad); 0.46π would
    // clamp it to 1.445 and leave the camera lerp chasing an unreachable
    // target forever. 0.49π keeps the more elevated 3D tier under control
    // while letting the Imperial Box shot converge.
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.update();

    // Lighting — eclipse palette: cool blue-grey sky fill, a warm sand key
    // thrown from the eclipse/gate side and a cyan rim from the gate arcade.
    // The environment adds two brazier PointLights and the Imperator SpotLight,
    // keeping the whole set at seven lights (t54 adds one warm sand fill).
    // (t54) the eclipse stays, the sand reads: the three sources are lifted and
    // a warm sand fill is added below, so fighters and crowd clear the gloom.
    const hemi = new THREE.HemisphereLight(0xa9c4e2, 0x2e2224, isSoftwareGl ? 1.7 : 1.38);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xffd9a0, isSoftwareGl ? 3.3 : 3.15);
    key.position.set(7, 16, -10);
    if (!isSoftwareGl) {
      key.castShadow = true;
      key.shadow.mapSize.set(1024, 1024);
      key.shadow.camera.left = -10;
      key.shadow.camera.right = 10;
      key.shadow.camera.top = 10;
      key.shadow.camera.bottom = -10;
    }
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x49e6d8, 1.25);
    rim.position.set(-7, 7, -14);
    scene.add(rim);
    // Warm low sand fill (t54) thrown from the camera side: lifts the faces
    // and armour without touching the blood-red eclipse behind the gate.
    const sandFill = new THREE.DirectionalLight(0xffb27a, isSoftwareGl ? 0.25 : 0.28);
    sandFill.position.set(-0.6, 11, 3.2);
    scene.add(sandFill);

    // The arena environment owns the sand (a 9.6-radius disc at y=-0.02) and
    // the podium wall closes the ring around it, so the old host floor and
    // plinth are gone — no coplanar surfaces and no z-fighting under the tiles.

    const tilesGroup = new THREE.Group();
    tilesGroup.name = 'tactical_tiles';
    scene.add(tilesGroup);

    const vfx = new CombatVfxManager(scene, { maxActive: 64 });
    const actors = new Map<string, ArenaActor>();
    const hazardGroup = new THREE.Group();
    hazardGroup.name = 'arena_show_hazards';
    scene.add(hazardGroup);

    // The enriched Amphitheatrum is the setting of every bout — tactical
    // skirmishes and spectacle cards alike. The tactical grid overlays the sand.
    const stadium = buildArenaStadium(scene, {
      lowFidelity: isSoftwareGl,
      reducedMotion: prefersReducedMotion(),
      imperatorPresent:
        Boolean(combat.arenaShow) ||
        Boolean(campaign.imperatorArenaDemand) ||
        (campaign.imperatorWickedness ?? 0) > 35,
      crowdFervor: combat.spectacle ? 0.85 : 0.45,
      // Immersive-cast crowd seats — recognisable skinned spectators around the
      // sand. Software-WebGL degrades to a sparse ring; the classic instanced
      // mob fills every other seat.
      crowdCastSeats: isSoftwareGl ? 6 : 24,
      bannerArtUrls: [
        '/textures/arena-banner-crimson.jpg',
        '/textures/arena-banner-teal.jpg',
        '/textures/arena-banner-lion.jpg',
      ],
    });

    container.setAttribute('data-arena-banner-ripple', String(stadium.root.userData.bannerRipple === true));
    container.setAttribute('data-arena-banner-families', String(stadium.root.userData.bannerArtFamilies ?? 0));
    container.setAttribute('data-arena-banner-textures-loaded', String(stadium.root.userData.bannerTexturesLoaded ?? 0));

    const ctx: SceneCtx = {
      scene,
      vfx,
      actors,
      tilesGroup,
      tileOverlays: new Map(),
      tilePickables: [],
      camera,
      insetCamera,
      controls,
      renderer,
      container,
      isSoftwareGl,
      desiredCamPos: new THREE.Vector3(...initialFraming.position),
      desiredTarget: new THREE.Vector3(...initialFraming.target),
      desiredFov: initialFraming.fov,
      cameraAnimating: false,
      builtTilesSig: '',
      spectacle: Boolean(combat.spectacle),
      stadium,
      hazardGroup,
      hazardSig: '',
      elapsed: 0,
      pendingFx: [],
      baseFervor: combat.spectacle ? 0.85 : 0.45,
      fervorBoost: 0,
      shakeUntil: 0,
      shakeStrength: 0,
      deathPulseUnits: new Set<string>(),
      tipScratch: new THREE.Vector3(),
      chestScratch: new THREE.Vector3(),
      dustScratch: new THREE.Vector3(),
      sparkDirScratch: new THREE.Vector3(),
    };
    sceneRef.current = ctx;

    // Skinned Amphitheatrum: one library owns all rigged clones for the bout.
    // The onChanged callback re-attaches newly arrived models to whatever
    // actors exist at that moment; the sync effect calls refreshHighRes too.
    const highResCast = new HighResCastLibrary(() => {
      sceneRef.current?.refreshHighRes?.();
    });
    const courtCast: Array<{
      root: THREE.Group;
      modelId: HighResModelId;
      desiredHeight: number;
    }> = [];
    const imperatorRoot = scene.getObjectByName(IMPERATOR_OBJECT_NAME);
    if (imperatorRoot instanceof THREE.Group) {
      courtCast.push({
        root: imperatorRoot,
        modelId: 'imperator',
        desiredHeight: highResCastHeight('imperator', IMPERATOR_RIG_SCALE),
      });
    }
    for (const name of PRAETORIAN_OBJECT_NAMES) {
      const root = scene.getObjectByName(name);
      if (root instanceof THREE.Group) courtCast.push({ root, modelId: 'vanguard', desiredHeight: 1.85 * PRAETORIAN_RIG_SCALE });
    }
    // Immersive-cast crowd seats — the stadium offers ring anchors and the
    // library dresses them with recognisable spectators as rigs arrive (lazy:
    // attach follows preload, so every anchor reuses an already-streamed GLB).
    const isHighResModelId = (id: string): id is HighResModelId =>
      Object.prototype.hasOwnProperty.call(HIGH_RES_CAST_MODELS, id);
    const crowdCastPool = [
      'murmillo_bulwark',
      'praetoria_sentinel',
      'retiarius_netcaster',
      'barbarian_warlord',
      'speculatrix_shade',
      'matrona_consort',
      ...CLOTHED_SLAVE_MODEL_IDS,
    ].filter(isHighResModelId);
    const crowdCastSlots = stadium.getCrowdCastSlots?.() ?? [];
    ctx.highResCast = highResCast;
    ctx.refreshHighRes = () => {
      let eligible = 0;
      let applied = 0;
      let skinnedMeshes = 0;
      const activeRoots = new Set<THREE.Object3D>();
      const modelIds = new Set<string>();
      const attachHighResActor = (
        actor: ArenaActor,
        root: THREE.Group,
        modelId: HighResModelId,
        desiredHeight: number,
        hologram: boolean,
      ) => {
        eligible += 1;
        modelIds.add(modelId);
        activeRoots.add(root);
        if (attachHighResClone(root, highResCast, modelId, { desiredHeight, hologram })) {
          applied += 1;
          // t84 — a rippable slave body whose gown was torn hides only its
          // RAG_<id> mesh here; the clone may stream in after the rip click.
          if (actor.skeletalRipped) hideHighResRag(root);
          liftArenaGearToHighRes(root as THREE.Group, desiredHeight, actor.rig.scale);
          // The high-res swap hides every legacy Mesh/Line result, including
          // the selection disc and enemy ring. Those are gameplay affordances,
          // not placeholder geometry — put them back over the new body.
          for (const marker of actor.markers) {
            marker.traverse((item) => {
              const mesh = item as THREE.Mesh;
              const line = item as THREE.LineSegments;
              if (mesh.isMesh || line.isLine || line.isLineSegments) item.visible = true;
            });
          }
        }
        root.traverse((item) => {
          if ((item as THREE.SkinnedMesh).isSkinnedMesh) skinnedMeshes += 1;
        });
      };
      for (const actor of actors.values()) {
        if (!actor.skeletalModelId) continue;
        const desiredHeight = highResCastHeight(actor.skeletalModelId, actor.rig.scale);
        attachHighResActor(
          actor,
          actor.rig.root,
          actor.skeletalModelId,
          desiredHeight,
          Boolean(actor.skeletalHologram),
        );
      }
      for (const court of courtCast) {
        eligible += 1;
        activeRoots.add(court.root);
        if (attachHighResClone(court.root, highResCast, court.modelId, { desiredHeight: court.desiredHeight })) {
          applied += 1;
        }
        court.root.traverse((item) => {
          if ((item as THREE.SkinnedMesh).isSkinnedMesh) skinnedMeshes += 1;
        });
      }
      // Immersive-cast crowd seats — dress the stadium anchors with skinned
      // spectators; unattached anchors stay invisible until their rig streams.
      let crowdApplied = 0;
      for (let i = 0; i < crowdCastSlots.length; i += 1) {
        const slot = crowdCastSlots[i];
        const modelId = crowdCastPool[i % crowdCastPool.length];
        if (attachHighResClone(slot.group, highResCast, modelId, { desiredHeight: highResCastHeight(modelId, 1) })) {
          slot.group.visible = true;
          crowdApplied += 1;
          activeRoots.add(slot.group);
        }
        slot.group.traverse((item) => {
          if ((item as THREE.SkinnedMesh).isSkinnedMesh) skinnedMeshes += 1;
        });
      }
      container.setAttribute('data-battle-crowd-cast', String(crowdApplied));
      highResCast.pruneAnimators(activeRoots);
      container.setAttribute('data-battle-highres-eligible', String(eligible));
      container.setAttribute('data-battle-highres-applied', String(applied));
      container.setAttribute('data-battle-highres-models', Array.from(modelIds).join(','));
      container.setAttribute('data-battle-skeletal-meshes', String(skinnedMeshes));
    };
    highResCast.preload();

    let raf = 0;
    let last = performance.now();
    let lastRenderEnd = 0;
    let lastRenderDuration = 0;
    const clock = { elapsed: 0 };
    const footstepDustScratch = new THREE.Vector3();
    const renderSizeScratch = new THREE.Vector2();
    // Software WebGL draws the PiP every third rendered frame; the inset is a
    // slow, observational shot and this keeps SwiftShader's doubled scene pass
    // from starving the simulation. Hardware GPUs draw it every frame.
    let insetSoftGlFrame = 0;

    const renderFrame = () => {
      const t0 = performance.now();
      if (!isSoftwareGl) renderer.shadowMap.needsUpdate = true;
      renderer.render(scene, camera);
      // Wave 9 — Imperial Box PiP drawn into the same canvas after the main
      // render: a scissored bottom-right viewport (logical CSS px; WebGL's
      // origin is bottom-left) at the shared 284×152 anchor. Only during
      // arena shows and only when the stage container clears 600×240. The
      // full-canvas viewport is restored before returning so OrbitControls,
      // resize and canvas screenshots keep seeing the main render.
      if (arenaShowActiveRef.current && insetEligibleRef.current && !arenaTheatreCleanRef.current) {
        const w = container.clientWidth;
        const h = container.clientHeight;
        if (w >= 600 && h >= 240) {
          insetSoftGlFrame += 1;
          if (!isSoftwareGl || insetSoftGlFrame % 3 === 0) {
            const insetW = ARENA_CAMERA_ANCHORS.inset.width;
            const insetH = ARENA_CAMERA_ANCHORS.inset.height;
            const margin = ARENA_CAMERA_ANCHORS.inset.margin;
            const x = Math.max(0, w - insetW - margin);
            const y = Math.max(0, Math.min(h - insetH, margin));
            renderer.setScissorTest(true);
            renderer.setViewport(x, y, insetW, insetH);
            renderer.setScissor(x, y, insetW, insetH);
            renderer.clearDepth();
            renderer.render(scene, insetCamera);
            renderer.setScissorTest(false);
            renderer.getSize(renderSizeScratch);
            renderer.setViewport(0, 0, renderSizeScratch.x, renderSizeScratch.y);
          }
        }
      }
      const t1 = performance.now();
      lastRenderEnd = t1;
      lastRenderDuration = t1 - t0;
    };

    // Wave 95 (W2-ANIM-MOTION-PROOF-01) — read-only animation probe. One
    // JSON-safe read of what the live mixers are actually doing; it mirrors
    // HighResCastLibrary.updateAnimations' aggregation (playing wins over held)
    // and never writes to the scene, the controllers or the DOM.
    const animProbe = () => {
      const library = ctx.highResCast;
      const animators: Array<SkinnedAnimatorProbe & {
        unitId: string; modelId: ArenaActor['skeletalModelId'];
      }> = [];
      if (library) {
        for (const [unitId, actor] of actors) {
          const described = library.describeAnimator(actor.rig.root);
          if (!described) continue;
          animators.push({ unitId, modelId: actor.skeletalModelId ?? null, ...described });
        }
      }
      let verdictName: string | null = null;
      let verdictTime = 0;
      let verdictState: 'idle' | 'playing' | 'held' = 'idle';
      let verdictCount = 0;
      for (const animator of animators) {
        if (!animator.verdict) continue;
        verdictCount += 1;
        if (!verdictName) {
          verdictName = animator.verdict;
          verdictTime = animator.verdictTime;
        }
        if (animator.verdictState === 'playing') verdictState = 'playing';
        else if (animator.verdictState === 'held' && verdictState === 'idle') verdictState = 'held';
      }
      const bearer = verdictClipRef.current;
      if (bearer && library) {
        const bearerTime = library.verdictClipTime(bearer.root);
        if (bearerTime !== null) verdictTime = bearerTime;
      }
      return {
        t: performance.now(),
        phase: container.getAttribute('data-animation-phase'),
        beat: verdictBeatRef.current,
        reduced: prefersReducedMotion(),
        showSpeed: arenaShowLiveRef.current ? speedRef.current : 1,
        animators,
        verdict: {
          name: verdictName,
          time: verdictTime,
          state: verdictState,
          count: verdictCount,
        },
      };
    };
    (window as unknown as { __arenaAnimProbe?: unknown }).__arenaAnimProbe = animProbe;

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      // Software WebGL: throttle to the last frame cost, but never gate real
      // animation for longer than ~180ms — the enriched bowl's first frame is
      // expensive, and an uncapped 1.15x gap froze idle animation right after
      // mount on SwiftShader.
      if (
        isSoftwareGl &&
        now - lastRenderEnd < Math.min(180, Math.max(48, lastRenderDuration * 1.15))
      ) {
        return;
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      clock.elapsed += dt;
      ctx.elapsed = clock.elapsed;
      const reduced = prefersReducedMotion();
      // Finisher Beat II — while the death-blow hold is on (the same window
      // that owns the push-in camera) the world's animation clock slows to
      // FINISHER_SLOWMO: the fall unfurls, the blood mist hangs, then the next
      // frame after the hold runs at full speed again. Display only — the
      // engine is already held by setup; this just scales what the animator
      // and the VFX manager receive.
      const finisherSlow = !reduced && performance.now() < finisherCamRef.current;
      // The slayed opponent's fall also hangs in slow motion for a beat; the
      // same animDt feeds the skinned mixer and the VFX timeline.
      const fatalitySlow = !reduced && performance.now() < fatalitySlowUntilRef.current;
      const scaledAnimDt = finisherSlow || fatalitySlow ? dt * FINISHER_SLOWMO : dt;
      // Wave 95 (W2-ARENA-CONTACT-01) — the 2× show speed scales the engine
      // accumulator and must scale the animation clock with it. Otherwise the
      // same swing reaches its authored contact key twice as late in engine
      // time and the hit reaction lands after the blade. The verdict / hold
      // clocks (show not live) keep their existing 1× choreography.
      const showSpeed = arenaShowLiveRef.current ? speedRef.current : 1;
      const animDt = scaledAnimDt * showSpeed;
      // Wave 8 — the Action director keeps easing (more slowly under reduced
      // motion) while it follows living fighters; preset snaps still finish
      // immediately under reduced motion.
      const directorEase = directorFollowRef.current && arenaShowLiveRef.current;
      const cameraAlpha = reduced
        ? directorEase
          ? Math.min(1, dt * 1.8)
          : 1
        : Math.min(1, dt * (directorEase ? 3.4 : 5.5));

      if (ctx.cameraAnimating) {
        camera.position.lerp(ctx.desiredCamPos, cameraAlpha);
        controls.target.lerp(ctx.desiredTarget, cameraAlpha);
        if (
          camera.position.distanceToSquared(ctx.desiredCamPos) < 0.01 &&
          controls.target.distanceToSquared(ctx.desiredTarget) < 0.01
        ) {
          ctx.cameraAnimating = false;
        }
      }
      if (Math.abs(camera.fov - ctx.desiredFov) > 0.01) {
        camera.fov += (ctx.desiredFov - camera.fov) * cameraAlpha;
        camera.updateProjectionMatrix();
      }

      for (const [id, actor] of actors.entries()) {
        actor.rig.root.position.lerp(actor.target, reduced ? 1 : Math.min(1, dt * 9));
        // Smoothly orient yaw toward facing direction
        const dy = actor.targetYaw - actor.rig.root.rotation.y;
        actor.rig.root.rotation.y += dy * (reduced ? 1 : Math.min(1, dt * 10));
        // Clean fight theatre: the fighter rail above the sand already carries
        // the names and health. Hide the in-world sprite plates and selection
        // discs while it is the default view; restore them for the full HUD or
        // tactical battles. The fatality owns its own marker hide/restore pass.
        if (arenaTheatreCleanRef.current) {
          for (const marker of actor.markers) marker.visible = false;
          if (!theatreMarkersHiddenRef.current) {
            theatreMarkersHiddenRef.current = true;
            container.setAttribute('data-arena-inworld-markers', 'hidden');
          }
        } else if (theatreMarkersHiddenRef.current) {
          for (const marker of actor.markers) marker.visible = true;
          theatreMarkersHiddenRef.current = false;
          container.setAttribute('data-arena-inworld-markers', 'visible');
        }
        // ActorAnimController clamps one step to 50 ms. Under 2× a slow frame
        // (e.g. 30 fps → 66 ms) would silently fall back to 1× clip time, so
        // split the frame into controller-sized steps; the pose and state
        // still land exactly on `animDt` of animation time.
        let remainingAnim = animDt;
        while (remainingAnim > 1e-6) {
          const animStep = Math.min(0.05, remainingAnim);
          actor.ctrl.update(animStep, clock.elapsed, reduced);
          remainingAnim -= animStep;
        }
        // Safety net: a trail is only meaningful during a swing. If the beat
        // queue was starved (software-GL stall, hit interrupting the wind-up)
        // this guarantees the ribbon is hidden again.
        if (actor.ctrl.isWeaponTrailEnabled() && actor.ctrl.getState() !== 'attack') {
          actor.ctrl.setWeaponTrail(false);
        }

        // Wave 23 — living sand. A fighter closing on its target kicks a small
        // puff of dust every FOOTSTEP_DUST_INTERVAL on the render clock (kept
        // off the engine: purely decorative, skipped for the fallen and under
        // reduced motion). One preallocated scratch vector, no per-frame heap.
        if (!reduced && !actor.defeatedAt) {
          const dx = actor.target.x - actor.rig.root.position.x;
          const dz = actor.target.z - actor.rig.root.position.z;
          if (dx * dx + dz * dz > 0.06 &&
              clock.elapsed - (actor.lastDustAt ?? -FOOTSTEP_DUST_INTERVAL) > FOOTSTEP_DUST_INTERVAL) {
            actor.lastDustAt = clock.elapsed;
            footstepDustScratch.set(actor.rig.root.position.x, 0.06, actor.rig.root.position.z);
            vfx.spawnGroundDust({ position: footstepDustScratch, radius: 0.38 });
          }
        }

        // Clean up defeated actor after collapse animation finishes. Spectacle
        // bouts keep the fallen body on the sand so the corpse is the show.
        if (actor.defeatedAt && now - actor.defeatedAt > 680 && !ctx.spectacle) {
          actor.markers.forEach((m) => {
            if (m.parent) m.parent.remove(m);
            disposeObject3D(m);
          });
          if (actor.rig.root.parent) actor.rig.root.parent.remove(actor.rig.root);
          actor.ctrl.dispose();
          actor.rig.dispose();
          actors.delete(id);
        }
      }

      // Wave 7: pulsing burning-oil hazards (subtle; static under reduced motion).
      for (let i = 0; i < ctx.hazardGroup.children.length; i += 1) {
        const group = ctx.hazardGroup.children[i];
        const pulse = reduced ? 0.5 : 0.5 + 0.5 * Math.sin(clock.elapsed * 3.1 + i * 1.7);
        const disc = group.children[0] as THREE.Mesh | undefined;
        const ring = group.children[1] as THREE.Mesh | undefined;
        if (disc) {
          (disc.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.8 + pulse * 0.6;
        }
        if (ring) {
          (ring.material as THREE.MeshBasicMaterial).opacity = 0.5 + pulse * 0.4;
          ring.scale.setScalar(1 + pulse * 0.05);
        }
      }

      // Deferred battle beats (strike clash, trail shutoff) run on the render
      // clock so software-GL frame drops never desync them from the animation.
      for (let i = ctx.pendingFx.length - 1; i >= 0; i -= 1) {
        const pending = ctx.pendingFx[i];
        if (clock.elapsed >= pending.at) {
          ctx.pendingFx[i] = ctx.pendingFx[ctx.pendingFx.length - 1];
          ctx.pendingFx.pop();
          pending.run();
        }
      }

      // Crowd fervour spikes on hits/kills, then settles back to the base.
      if (ctx.fervorBoost > 0) {
        ctx.fervorBoost = Math.max(0, ctx.fervorBoost - dt * 0.45);
        stadium.setCrowdFervor(Math.min(1, ctx.baseFervor + ctx.fervorBoost));
      }

      stadium.update(dt, clock.elapsed);
      const crowdWave = stadium.getCrowdWaveState?.();
      if (crowdWave) {
        // Diagnostics only: read the instanced seats after their matrices have
        // been written. A moving crowd body must show actual lifted seats and
        // raised arms, not merely the selected verdict texture.
        const waveText = crowdWave.active
          ? `${crowdWave.kind}:${Math.round(crowdWave.progress * 100)}:${crowdWave.liftedSeats}:${crowdWave.raisedArms}:${crowdWave.peakLift.toFixed(3)}`
          : 'idle';
        if (container.getAttribute('data-arena-crowd-wave') !== waveText) {
          container.setAttribute('data-arena-crowd-wave', waveText);
        }
      }
      const bannerTexturesLoaded = String(stadium.root.userData.bannerTexturesLoaded ?? 0);
      if (container.getAttribute('data-arena-banner-textures-loaded') !== bannerTexturesLoaded) {
        container.setAttribute('data-arena-banner-textures-loaded', bannerTexturesLoaded);
      }
      vfx.update(animDt, reduced);
      // t54 — expose the live blood-on-sand count so E2E can wait for a real decal.
      const poolCountText = String(vfx.getBloodPoolCount());
      if (container.getAttribute('data-arena-blood-pools') !== poolCountText) container.setAttribute('data-arena-blood-pools', poolCountText);
      controls.update();

      // 6) Skinned Amphitheatrum: advance the real bone tracks after every
      // ActorAnimController has applied its state for this frame.
      // `dt` (the unscaled arena clock) drives the verdict companion clip, so
      // the finishing slow-motion does not stretch its authored 1.60/1.70 s
      // beats past the 1.95 s post-strike hold.
      const skeletal = ctx.highResCast?.updateAnimations(animDt, reduced, dt);
      if (skeletal) {
        container.setAttribute('data-battle-skeletal-animators', String(skeletal.animatorCount));
        container.setAttribute('data-battle-skeletal-bones', String(skeletal.animatedBones));
        container.setAttribute('data-battle-skeletal-moving', String(skeletal.movingCount));
        container.setAttribute('data-battle-skeletal-motion', skeletal.maxBoneStep.toFixed(5));
        container.setAttribute('data-battle-skeletal-states', JSON.stringify(skeletal.states));
        if (verdictClipRef.current) {
          container.setAttribute('data-arena-verdict-clip-state', skeletal.verdictClipState);
          // Wave 95 — live clip time straight from the verdict action, written
          // only when the displayed millisecond changes.
          const clipTime = ctx.highResCast?.verdictClipTime(verdictClipRef.current.root);
          if (clipTime !== null && clipTime !== undefined) {
            const clipTimeText = clipTime.toFixed(3);
            if (container.getAttribute('data-arena-verdict-clip-time') !== clipTimeText) {
              container.setAttribute('data-arena-verdict-clip-time', clipTimeText);
            }
          }
        }
        if (verdictHeadRootRef.current) {
          const headY = ctx.highResCast?.sampleBoneWorldY(verdictHeadRootRef.current);
          if (headY !== undefined && headY !== null) {
            container.setAttribute('data-arena-verdict-head-y', headY.toFixed(3));
          }
        }
        const viewRect = verdictViewRef.current;
        if (verdictClipRef.current && viewRect) {
          const rect = verdictFigureScreenRect(camera, verdictClipRef.current.root, viewRect);
          if (rect) container.setAttribute('data-arena-verdict-victim-rect', rect);
          else container.removeAttribute('data-arena-verdict-victim-rect');
        }
      }
      // Wave 95 (W2-ARENA-CONTACT-01) — after every skeletal update, re-read
      // the verdict's contact anchor from the fallen body's current pose so
      // the exposed point / screen position / inside-rect answer follow the
      // body through the strike beat (flinch + last_breath), not a frozen
      // pre-strike snapshot.
      const contactAnchor = verdictContactRef.current;
      if (contactAnchor) {
        reportVerdictContact(container, camera, contactAnchor, verdictViewRef.current);
      }

      // t54 — the severed head flies from the neck, bounces once and rolls to rest.
      const decap = decapHeadRef.current;
      if (decap) {
        if (!decap.rest) {
          decap.vel.y -= 9.8 * dt;
          decap.group.position.addScaledVector(decap.vel, dt);
          decap.group.rotation.x += decap.spin.x * dt;
          decap.group.rotation.y += decap.spin.y * dt;
          decap.group.rotation.z += decap.spin.z * dt;
          if (decap.group.position.y <= 0.105) {
            decap.group.position.y = 0.105;
            if (Math.abs(decap.vel.y) < 0.9) {
              decap.rest = true;
              decap.vel.set(0, 0, 0);
            } else {
              decap.vel.y = -decap.vel.y * 0.42;
              decap.vel.x *= 0.6;
              decap.vel.z *= 0.6;
              decap.spin.multiplyScalar(0.55);
            }
          }
        }
        container.setAttribute('data-arena-decap', decap.rest ? 'rest' : 'fly');
        decap.life -= dt;
        if (decap.life <= 0) {
          disposeSeveredHead(decap);
          decapHeadRef.current = null;
          container.removeAttribute('data-arena-decap');
        }
      }

      // Wave 95 (W2-ANIM-MOTION-PROOF-01) — animation-truth phase. Derived every
      // frame from the mixer's real output (movingCount / verdictClipState)
      // plus the verdict beat markers. Accepted order: wind-up →
      // verdict-playing → strike → verdict-held → settled → restored. The
      // strike-settled beat still fires at strikeDelay+0.85 (camera push); the
      // 1.60/1.70 s clip only reaches `held` at strikeDelay+1.15/1.25, so the
      // `settled` *label* waits for the held mixer frame plus a 0.25 s dwell.
      // Nothing here drives the camera, the clip or the engine — it is a label.
      if (skeletal) {
        const mixerAdvancing = skeletal.animatorCount > 0 && skeletal.movingCount > 0;
        const beat = verdictBeatRef.current;
        let phase: string;
        if (skeletal.animatorCount === 0) {
          phase = 'idle';
        } else if (verdictClipRef.current) {
          if (skeletal.verdictClipState === 'held') {
            if (verdictHeldSinceRef.current < 0) verdictHeldSinceRef.current = clock.elapsed;
            phase = verdictSettledRef.current && clock.elapsed - verdictHeldSinceRef.current >= 0.25
              ? 'settled'
              : 'verdict-held';
          } else {
            verdictHeldSinceRef.current = -1;
            if (skeletal.verdictClipState !== 'playing' || !mixerAdvancing) phase = 'verdict-stalled';
            else if (beat === 'strike' || beat === 'settled') phase = 'strike';
            else phase = 'verdict-playing';
          }
        } else if (beat === 'strike' || beat === 'settled') {
          phase = verdictSettledRef.current ? 'settled' : 'strike';
        } else if (beat === 'wind-up') {
          // Pre-clip wind-up: the beat is the truth here (the companion clip
          // has not started yet, so verdictClipState is still `idle`).
          phase = 'wind-up';
        } else if (beat === 'restored' && clock.elapsed < verdictRestoredUntilRef.current) {
          phase = 'restored';
        } else {
          if (beat === 'restored') {
            verdictBeatRef.current = 'none';
            verdictSettledRef.current = false;
          }
          phase = mixerAdvancing ? 'show' : 'show-stalled';
        }
        if (container.getAttribute('data-animation-phase') !== phase) {
          container.setAttribute('data-animation-phase', phase);
        }
      }

      // Wave 23 — screen-constant nameplates. With sizeAttenuation off the
      // sprite lives in clip space, so its height as a fraction of the stage is
      // scale.y / (2 * tan(fov / 2)). Size each plate from the live FOV (Action
      // follow and every preset move it) so a name is always ~3.4% of stage
      // height — never a distant speck, never a banner over the fighters.
      const plateTanHalf = Math.tan((camera.fov * Math.PI) / 360);
      const plateHeight = NAMEPLATE_SCREEN_FRACTION * 2 * plateTanHalf;
      for (const actor of actors.values()) {
        for (let mi = 0; mi < actor.markers.length; mi += 1) {
          const marker = actor.markers[mi];
          if (marker.name !== 'nameplate') continue;
          const sprite = marker as THREE.Sprite;
          const aspect = (sprite.userData.plateAspect as number) || 4.75;
          sprite.scale.set(plateHeight * aspect, plateHeight, 1);
        }
      }

      // Subtle impact micro-shake, applied only around the render call and
      // restored immediately so OrbitControls never accumulates the offset.
      let shakeX = 0;
      let shakeY = 0;
      let shakeZ = 0;
      if (!reduced && ctx.shakeStrength > 0 && clock.elapsed < ctx.shakeUntil) {
        const remaining = (ctx.shakeUntil - clock.elapsed) / 0.12;
        const amp = 0.08 * Math.max(0, Math.min(1, remaining)) ** 2 * ctx.shakeStrength;
        shakeX = Math.sin(clock.elapsed * 95) * amp;
        shakeY = Math.cos(clock.elapsed * 71) * amp * 0.6;
        shakeZ = Math.sin(clock.elapsed * 53 + 1.3) * amp * 0.4;
        camera.position.x += shakeX;
        camera.position.y += shakeY;
        camera.position.z += shakeZ;
      }
      renderFrame();
      if (shakeX !== 0 || shakeY !== 0 || shakeZ !== 0) {
        camera.position.x -= shakeX;
        camera.position.y -= shakeY;
        camera.position.z -= shakeZ;
      }
      if (clock.elapsed >= ctx.shakeUntil) ctx.shakeStrength = 0;
    };
    renderFrame();
    raf = requestAnimationFrame(loop);

    const resize = () => {
      const w = Math.max(280, container.clientWidth || 640);
      const h = Math.max(280, container.clientHeight || 480);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    const firstResize = requestAnimationFrame(resize);
    const observer = new ResizeObserver(() => resize());
    observer.observe(container);
    window.addEventListener('resize', resize);

    // Raycasted 3D Pointer Interaction (actors AND terrain tiles, with drag guard)
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    let downX = 0;
    let downY = 0;
    let pointerDown = false;

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      downX = e.clientX;
      downY = e.clientY;
      pointerDown = true;
    };

    const onPointerUp = (e: PointerEvent) => {
      if (e.button !== 0 || !pointerDown) return;
      pointerDown = false;
      if (Math.hypot(e.clientX - downX, e.clientY - downY) >= 6) return;

      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      // Touch/pen: the first tap only pins the preview (inspect-first). A
      // desktop mouse keeps the immediate hover→click attack flow.
      const inspectFirst = e.pointerType !== 'mouse';
      ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ndc, camera);

      // 1. Check living actor roots first
      const actorRoots = Array.from(actors.values())
        .filter((a) => !a.defeatedAt)
        .map((a) => a.rig.root);
      const actorHits = raycaster.intersectObjects(actorRoots, true);
      if (actorHits.length > 0) {
        let obj: THREE.Object3D | null = actorHits[0].object;
        while (obj && !obj.userData?.unitId) obj = obj.parent;
        const unitId = obj?.userData?.unitId as string | undefined;
        const faction = obj?.userData?.faction as string | undefined;
        if (unitId) {
          if (faction === 'enemy') {
            pointerHandlersRef.current.clickEnemy(unitId, { inspectFirst });
            return;
          }
          const tileX = obj?.userData?.tileX as number | undefined;
          const tileY = obj?.userData?.tileY as number | undefined;
          if (typeof tileX === 'number' && typeof tileY === 'number') {
            pointerHandlersRef.current.clickTile(tileX, tileY, { inspectFirst });
            return;
          }
        }
      }

      // 2. Check 3D terrain tiles
      const tileHits = raycaster.intersectObjects(ctx.tilePickables, false);
      if (tileHits.length > 0) {
        let obj: THREE.Object3D | null = tileHits[0].object;
        while (obj && typeof obj.userData?.tileX !== 'number') obj = obj.parent;
        const tx = obj?.userData?.tileX as number | undefined;
        const ty = obj?.userData?.tileY as number | undefined;
        if (typeof tx === 'number' && typeof ty === 'number') {
          pointerHandlersRef.current.clickTile(tx, ty, { inspectFirst });
        }
      }
    };

    const onControlStart = () => {
      // Wave 8 — a drag is the player taking the camera: the director must
      // never fight their orbit again until Action is picked afresh.
      directorFollowRef.current = false;
      ctx.cameraAnimating = false;
    };

    controls.addEventListener('start', onControlStart);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    return () => {
      cancelAnimationFrame(firstResize);
      cancelAnimationFrame(raf);
      for (const t of staggerTimersRef.current) window.clearTimeout(t);
      staggerTimersRef.current = [];
      ctx.pendingFx.length = 0;
      ctx.deathPulseUnits.clear();
      controls.removeEventListener('start', onControlStart);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      observer.disconnect();
      window.removeEventListener('resize', resize);
      controls.dispose();
      for (const actor of actors.values()) {
        actor.markers.forEach((m) => {
          if (m.parent) m.parent.remove(m);
          disposeObject3D(m);
        });
        actor.ctrl.dispose();
        actor.rig.dispose();
      }
      actors.clear();
      while (tilesGroup.children.length > 0) {
        const ch = tilesGroup.children[0];
        tilesGroup.remove(ch);
        disposeObject3D(ch);
      }
      while (hazardGroup.children.length > 0) {
        const ch = hazardGroup.children[0];
        hazardGroup.remove(ch);
        disposeObject3D(ch);
      }
      scene.remove(hazardGroup);
      vfx.dispose();
      // The stadium owns every geometry/material/texture it created; dispose it
      // before the renderer so nothing is left holding GPU resources.
      stadium.dispose();
      ctx.highResCast?.dispose();
      ctx.highResCast = undefined;
      ctx.refreshHighRes = undefined;
      const probeWindow = window as unknown as { __arenaAnimProbe?: unknown };
      if (probeWindow.__arenaAnimProbe === animProbe) delete probeWindow.__arenaAnimProbe;
      verdictBeatRef.current = 'none';
      verdictSettledRef.current = false;
      verdictRestoredUntilRef.current = 0;
      verdictHeldSinceRef.current = -1;
      for (const attr of [
        'data-battle-highres-eligible',
        'data-battle-highres-applied',
        'data-battle-crowd-cast',
        'data-battle-highres-models',
        'data-battle-skeletal-meshes',
        'data-battle-skeletal-animators',
        'data-battle-skeletal-bones',
        'data-battle-skeletal-moving',
        'data-battle-skeletal-motion',
        'data-battle-skeletal-states',
        'data-animation-phase',
        'data-arena-verdict-clip',
        'data-arena-verdict-clip-state',
        'data-arena-verdict-clip-time',
        'data-arena-ritual-level',
        'data-arena-inworld-markers',
        'data-arena-actor-audio-loaded',
        'data-arena-actor-audio-state',
      ]) container.removeAttribute(attr);
      // Wave 9 — the PiP camera owns no geometries/materials/textures and is
      // not in the scene graph; dropping the context reference is enough.
      insetCamera.removeFromParent();
      renderer.dispose();
      // A disposal alone leaves the WebGL context alive until GC. Reordering a
      // verdict or starting the next blood rite mounts a fresh arena; on macOS
      // headless Chrome the retained contexts grew until the browser was
      // reclaimed mid-show. Drop this context explicitly like the other heavy
      // 3D scenes (world atlas / eugenics / beast-breeding) already do.
      renderer.forceContextLoss();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
      sceneRef.current = null;
    };
  }, []);

  // --- Stadium presence & crowd energy ----------------------------------------
  // The bowl is always on the field, so the Imperator's box and the mob react to
  // the same campaign/combat state that drives the HUD.
  useEffect(() => {
    const stadium = sceneRef.current?.stadium;
    if (!stadium) return;
    stadium.setImperatorPresent(
      Boolean(combat.arenaShow) ||
        Boolean(campaign.imperatorArenaDemand) ||
        (campaign.imperatorWickedness ?? 0) > 35,
    );
  }, [campaign.imperatorArenaDemand, campaign.imperatorWickedness, combat.arenaShow]);

  useEffect(() => {
    const ctx = sceneRef.current;
    if (!ctx) return;
    // The picture and the meter finally agree: a spectacle card drives the
    // stadium from the folded crowd, the tactical board keeps its own energy.
    const crowdDriven = Boolean(combat.spectacle || combat.spectatorBout);
    const bloodOnSand = (combat.lastActionEvents ?? []).some(
      (ev) => ev.kind === 'hit' || ev.kind === 'defeat' || (ev.damage ?? 0) > 0,
    );
    const fervor = crowdDriven
      ? stadiumFervor(crowd)
      : 0.45 +
        Math.min(0.09, combat.combosTriggered * 0.015) +
        (bloodOnSand ? 0.05 : 0) +
        (combat.phase === 'victory' ? 0.08 : 0);
    // Wave 11 — display-only surge atmosphere: the stadium erupts while a
    // surge is active and settles back when it ends. The crowd meter above
    // and all engine/save values stay untouched.
    const surgeBoost = momentumView?.surgeActive ? SURGE_FERVOR_BOOST : 0;
    ctx.baseFervor = Math.min(1, Math.max(0, fervor + surgeBoost));
    ctx.stadium.setCrowdFervor(Math.min(1, ctx.baseFervor + ctx.fervorBoost));
  }, [
    combat.spectacle,
    combat.spectatorBout,
    combat.combosTriggered,
    combat.phase,
    combat.lastActionSeq,
    combat.spectator,
    crowd,
    momentumView?.surgeActive,
  ]);

  useEffect(() => {
    const previous = lastStadiumPhaseRef.current;
    lastStadiumPhaseRef.current = combat.phase;
    const victoryDecided = combat.phase === 'victory' && previous !== 'victory';
    const defeatDecided = combat.phase === 'defeat' && previous !== 'defeat';
    if (!victoryDecided && !defeatDecided) return;
    const tableau = sceneRef.current;
    if (victoryDecided) {
      tableau?.stadium.triggerVictoryPulse();
      // The victory laurel shower: rose and gold petals drift down over the sand.
      tableau?.stadium.triggerLaurelShower?.();
      // The crowd's own ovation: one full ola lap rolls round the cavea.
      tableau?.stadium.triggerCrowdWave?.();
    }
    // The winners' salute — every surviving humanoid on the winning side raises
    // its weapon arm once with the 'salute' clip (2.4 s, then back to idle). It
    // runs whichever camera is showing; beasts keep their own idle.
    if (tableau) {
      const winnerSide = victoryDecided ? 'player' : 'enemy';
      for (const actor of tableau.actors.values()) {
        if (actor.defeatedAt || actor.isBeast) continue;
        if (actor.rig.root.userData.faction !== winnerSide) continue;
        actor.ctrl.setState('attack', {
          variant: 'salute',
          duration: 2400,
          returnTo: 'idle',
          forceRestart: true,
        });
      }
    }
    // The Victory / Defeat Tableau — the Action director pulls back from the
    // last finisher close-up to a wide shot of the side that won the sand
    // (house survivors on victory, enemy survivors on defeat). Only when the
    // Action follow is armed: an explicit Close / Imperator / Crowd / Top /
    // Cinematic shot keeps the framing the player chose. A defeat fires no
    // laurels and no ovation lap — only the framing moves.
    if (tableau && directorFollowRef.current) {
      const winnerFaction = victoryDecided ? 'player' : 'enemy';
      let cx = 0;
      let cz = 0;
      let survivors = 0;
      for (const actor of tableau.actors.values()) {
        if (actor.defeatedAt) continue;
        if (actor.rig.root.userData.faction !== winnerFaction) continue;
        cx += actor.rig.root.position.x;
        cz += actor.rig.root.position.z;
        survivors += 1;
      }
      if (survivors > 0) {
        cx /= survivors;
        cz /= survivors;
        finisherCamRef.current = 0;
        tableau.desiredTarget.set(cx, 1.35, cz);
        tableau.desiredCamPos.set(cx, 6.4, cz + 11.2);
        tableau.desiredFov = 52;
        tableau.cameraAnimating = true;
      }
    }
  }, [combat.phase]);

  // Wave 7 — burning-oil hazard visuals follow the real-time show's hazard list.
  useEffect(() => {
    const ctx = sceneRef.current;
    if (!ctx) return;
    syncHazardVisuals(ctx, combat.arenaShow?.hazards ?? []);
  }, [combat.arenaShow?.hazards]);

  // --- Sync 3D Tiles, Actors, Highlights & Visual Events ----------------------
  useEffect(() => {
    const ctx = sceneRef.current;
    if (!ctx) return;
    const { actors, vfx } = ctx;

    // 1. Rebuild 30 terrain tiles only if layout changes. Spectacles skip the
    // tactical grid entirely — the sand stays a plain stage, like the race track.
    const tilesSig = combat.spectacle
      ? 'spectacle'
      : combat.tiles.map((t) => `${t.x},${t.y}:${t.terrain}`).join('|');
    if (ctx.builtTilesSig !== tilesSig) {
      ctx.builtTilesSig = tilesSig;
      if (combat.spectacle) {
        ctx.tilesGroup.clear();
        ctx.tileOverlays.clear();
        ctx.tilePickables.length = 0;
      } else {
        rebuildTiles(ctx, combat);
      }
    }

    // 2. Reset encounter tracking on new combat
    const encounterSig = `${combat.missionType}|${combat.nationId}|${combat.turn === 1 && (combat.lastActionSeq ?? 0) <= 1 ? 'init' : ''}`;
    if (
      encounterSigRef.current === '' ||
      (combat.missionType !== encounterSigRef.current.split('|')[0] ||
        combat.nationId !== encounterSigRef.current.split('|')[1])
    ) {
      encounterSigRef.current = encounterSig;
      lastSeqRef.current = combat.lastActionSeq ?? 0;
      for (const t of staggerTimersRef.current) window.clearTimeout(t);
      staggerTimersRef.current = [];
      ctx.pendingFx.length = 0;
      ctx.fervorBoost = 0;
      ctx.deathPulseUnits.clear();
    }

    // 3. Mark newly dead actors for defeat animation or remove missing ones
    for (const [id, actor] of actors.entries()) {
      const unit = combat.units.find((u) => u.id === id);
      if (!unit) {
        actor.markers.forEach((m) => {
          if (m.parent) m.parent.remove(m);
          disposeObject3D(m);
        });
        if (actor.rig.root.parent) actor.rig.root.parent.remove(actor.rig.root);
        actor.ctrl.dispose();
        actor.rig.dispose();
        actors.delete(id);
      } else if (unit.hp <= 0 && !actor.defeatedAt) {
        actor.defeatedAt = performance.now();
        actor.ctrl.setWeaponTrail(false);
        actor.ctrl.setState('defeat');
      }
    }

    // 4. Create or update living actors
    for (const unit of combat.units) {
      if (unit.hp <= 0) continue;
      const tile = getTileAt(combat.tiles, unit.x, unit.y);
      const worldPos = gridToWorld(unit.x, unit.y, tile?.terrain);
      const yaw = unit.facing === 'left' ? -Math.PI / 2 : Math.PI / 2;

      let actor = actors.get(unit.id);
      if (!actor) {
        try {
          const { rig, isBeast } = buildCombatUnitRig(unit, campaign, ctx.isSoftwareGl);
          rig.root.position.copy(worldPos);
          rig.root.rotation.y = yaw;
          rig.root.castShadow = !ctx.isSoftwareGl;
          rig.root.userData = {
            unitId: unit.id,
            faction: unit.faction,
            tileX: unit.x,
            tileY: unit.y,
          };
          const ctrl = createActorAnimController(rig, {
            phaseOffset: hashPhaseOffset(unit.id),
          });
          const markers: THREE.Object3D[] = [];
          let selectionRing: THREE.Mesh | undefined;
          if (unit.faction === 'enemy') {
            const enemyMarkers = buildEnemyMarkers(unit.name);
            enemyMarkers.forEach((m) => rig.root.add(m));
            markers.push(...enemyMarkers);
          } else {
            const pm = buildPlayerMarkers(unit.controller !== 'npc', unit.name, Boolean(unit.berserk));
            pm.markers.forEach((m) => rig.root.add(m));
            markers.push(...pm.markers);
            selectionRing = pm.selectionRing;
          }
          actor = {
            rig,
            ctrl,
            current: worldPos.clone(),
            target: worldPos.clone(),
            targetYaw: yaw,
            isBeast,
            markers,
            selectionRing,
            skeletalModelId: skeletalModelForCombatUnit(
              unit,
              campaign,
              isBeast,
              isTurretCombatUnit(unit),
            ),
            // t84 — a bout whose gown was already torn (mid-bout save/reload
            // and fresh rebuilds) reopens with the same slave GLB; only the
            // RAG_<id> mesh is hidden.
            skeletalRipped: Boolean(combat.spectacleRippedUnitIds?.includes(unit.id)),
            skeletalHologram:
              !isBeast &&
              !isTurretCombatUnit(unit) &&
              resolveHumanoidArchetype(unit, campaign) === 'rival_hologram',
          };
          ctx.scene.add(rig.root);
          actors.set(unit.id, actor);
        } catch (err) {
          console.warn(`[CombatArena3D] failed to build actor ${unit.id}`, err);
          continue;
        }
      }

      actor.rig.root.userData = {
        unitId: unit.id,
        faction: unit.faction,
        tileX: unit.x,
        tileY: unit.y,
      };
      // createActorAnimController wrote this link into userData before the
      // tile metadata above replaced the object. Restore it every pass so the
      // skinned animator reads the same live combat state as the legacy rig.
      actor.rig.root.userData.actorAnimController = actor.ctrl;
      actor.target.copy(worldPos);
      actor.targetYaw = yaw;
      if (actor.selectionRing) {
        const isSel = selectedUnit?.id === unit.id;
        (actor.selectionRing.material as THREE.MeshBasicMaterial).color.setHex(
          isSel ? 0xf5dba0 : unit.controller !== 'npc' ? 0xd4a44a : 0x45c4a8,
        );
        actor.selectionRing.scale.setScalar(isSel ? 1.15 : 0.95);
      }
    }

    // 4a. Skinned Amphitheatrum: let the loaded rigged GLBs catch up with the
    // actors created or removed by this sync, then re-register active roots.
    // t84 — a torn gown was recorded in combat state (save/reload, ledger);
    // hide the RAG_<id> mesh of any live actor that has not hidden it yet.
    for (const unit of combat.units) {
      const actor = actors.get(unit.id);
      if (!actor || actor.skeletalRipped || !combat.spectacleRippedUnitIds?.includes(unit.id)) continue;
      actor.skeletalRipped = true;
      hideHighResRag(actor.rig.root);
    }
    ctx.refreshHighRes?.();

    // 4b. Wave 8 — Action director camera. While the show is live and the
    // player has not taken the orbit controls, aim the side-on Action framing
    // at the living fighters' centroid. A wider spread pulls the camera back
    // only mildly. The render loop does the actual lerp, so this can never
    // snap or jitter. A drag or another preset sets directorFollowRef false;
    // once the show ends the guard stops the chase and keeps the last framing.
    // Finisher Camera: during the death-blow hold the pushed-in shot owns the
    // framing; the centroid follow resumes as soon as finisherCamRef expires.
    if (
      directorFollowRef.current &&
      arenaShowLive &&
      performance.now() >= finisherCamRef.current
    ) {
      const living = combat.units.filter((unit) => unit.hp > 0);
      if (living.length > 0) {
        let sumX = 0;
        let sumZ = 0;
        for (const unit of living) {
          const world = gridToWorld(
            unit.x,
            unit.y,
            getTileAt(combat.tiles, unit.x, unit.y)?.terrain,
          );
          sumX += world.x;
          sumZ += world.z;
        }
        const centroidX = sumX / living.length;
        const centroidZ = sumZ / living.length;
        let spread = 0;
        for (const unit of living) {
          const world = gridToWorld(
            unit.x,
            unit.y,
            getTileAt(combat.tiles, unit.x, unit.y)?.terrain,
          );
          spread = Math.max(spread, Math.hypot(world.x - centroidX, world.z - centroidZ));
        }
        const spreadClamped = Math.max(0, Math.min(6.5, spread));
        const reducedMotion = prefersReducedMotion();
        // Reduced motion: coarser, wider and steadier. Quantise the centroid
        // and ignore tiny drifts so the shot breathes instead of twitching.
        const goalX = reducedMotion ? Math.round(centroidX * 2) / 2 : centroidX;
        const goalZ = reducedMotion ? Math.round(centroidZ * 2) / 2 : centroidZ;
        const goalSpread = reducedMotion ? Math.max(3.2, spreadClamped) : spreadClamped;
        const followDistance = 8.3 + goalSpread * 0.5; // ~8.3–11.6 world units
        const followHeight = 4.2 + goalSpread * 0.24; // ~4.2–5.8 world units
        const planar = Math.sqrt(
          Math.max(9, followDistance * followDistance - followHeight * followHeight),
        );
        const drift = Math.hypot(goalX - ctx.desiredTarget.x, goalZ - ctx.desiredTarget.z);
        if (!reducedMotion || drift >= 0.25) {
          ctx.desiredTarget.set(goalX, 1.0, goalZ);
          ctx.desiredCamPos.set(goalX, followHeight, goalZ + planar);
          ctx.desiredFov = 45 + goalSpread * 0.55; // modest, ~45–48.6
        }
        ctx.cameraAnimating = true;
      }
    }

    // 5. Update 3D tile highlight overlays
    for (const tile of combat.tiles) {
      const overlay = ctx.tileOverlays.get(`${tile.x},${tile.y}`);
      if (!overlay) continue;
      const mat = overlay.material as THREE.MeshBasicMaterial;
      const unitOnTile = getUnitAt(combat.units, tile.x, tile.y);
      const isSelectedTile = selectedUnit && selectedUnit.x === tile.x && selectedUnit.y === tile.y;
      const isReachable = moveMode && reachableTiles.some((r) => r.x === tile.x && r.y === tile.y);
      const isAdviceMove =
        combat.showAdviceHighlight &&
        combat.advice?.highlightMove?.x === tile.x &&
        combat.advice?.highlightMove?.y === tile.y;
      const isAdviceTarget =
        combat.showAdviceHighlight &&
        combat.advice?.highlightTarget?.x === tile.x &&
        combat.advice?.highlightTarget?.y === tile.y;
      const isAttackable =
        combat.phase === 'player' &&
        !moveMode &&
        selectedUnit &&
        selectedAbility &&
        selectedUnit.ap >= selectedAbility.apCost &&
        selectedAbility.baseDamage > 0 &&
        unitOnTile?.faction === 'enemy' &&
        manhattan(selectedUnit.x, selectedUnit.y, tile.x, tile.y) <= effectiveRange;
      const isSupportable =
        combat.phase === 'player' &&
        !moveMode &&
        selectedUnit &&
        selectedAbility &&
        selectedUnit.ap >= selectedAbility.apCost &&
        Boolean(selectedAbility.healsTarget || selectedAbility.grantsShield) &&
        unitOnTile?.faction === 'player' &&
        manhattan(selectedUnit.x, selectedUnit.y, tile.x, tile.y) <= effectiveRange;

      if (isSelectedTile) {
        mat.color.setHex(0xf5dba0);
        mat.opacity = 0.42;
      } else if (isAdviceMove || isAdviceTarget) {
        mat.color.setHex(isAdviceTarget ? 0x3ee8d2 : 0x4dc4a8);
        mat.opacity = 0.58;
      } else if (isAttackable) {
        mat.color.setHex(0xd94a4a);
        mat.opacity = 0.52;
      } else if (isSupportable) {
        mat.color.setHex(0x3da68f);
        mat.opacity = 0.48;
      } else if (isReachable) {
        mat.color.setHex(0x3ee8d2);
        mat.opacity = 0.52;
      } else {
        mat.opacity = 0.0;
      }
    }

    // 6. Play new visual events (staggered by stepIndex for enemy/ally turns)
    const seq = combat.lastActionSeq ?? 0;
    if (seq > lastSeqRef.current) {
      lastSeqRef.current = seq;
      const events = combat.lastActionEvents ?? [];
      // Wave 8 — blood on the sand belongs to the arena (show/spectacle), not
      // to non-arena tactical missions.
      const bloodOnSand = Boolean(arenaShow || combat.spectacle);
      const unitById = new Map(combat.units.map((u) => [u.id, u] as const));
      const comboUnits = new Set(
        events.filter((ev) => ev.kind === 'combo').map((ev) => ev.unitId),
      );
      // Wave 9 — a fall in this visual-event batch outranks the combo flourish;
      // only real-time arena shows drive the Imperator's reactions.
      const hasDefeatEvent = events.some((ev) => ev.kind === 'defeat');
      let lastAttackEvent: CombatVisualEvent | null = null;
      const playEvent = (ev: CombatVisualEvent) => {
        // Wave 7 — one procedural cue per real-time visual event (safe no-op
        // without Web Audio); the AudioEngine mute is respected inside.
        const voiceActor = arenaActorVoiceForUnit(unitById.get(ev.unitId));
        try {
          arenaAudio.playArenaVisualEvent(ev, { includeMove: true, actor: voiceActor ?? undefined });
          // Wave 2 — the hero's own combo flourish plays the Sovereign's Rise
          // (throttled inside the engine). Wave 102 — one leitmotif per combo:
          // the hero is not also answered with the Imperator's motif below
          // (the Imperator's visual awe reaction still fires).
          if (ev.kind === 'combo' && voiceActor === 'hero' && arenaShow && !hasDefeatEvent) {
            arenaAudio.playArenaMotif('hero');
          }
        } catch {
          // Sound is a nicety.
        }
        const actor = actors.get(ev.unitId);
        const targetActor = ev.targetUnitId ? actors.get(ev.targetUnitId) : undefined;
        const elem = toVfxElement(ev.element);
        const elemHex = VFX_ELEMENT_COLORS[elem];
        const tilePos = gridToWorld(
          ev.toX,
          ev.toY,
          getTileAt(combat.tiles, ev.toX, ev.toY)?.terrain,
        );
        const fromTilePos =
          ev.fromX !== undefined && ev.fromY !== undefined
            ? gridToWorld(
                ev.fromX,
                ev.fromY,
                getTileAt(combat.tiles, ev.fromX, ev.fromY)?.terrain,
              )
            : actor?.rig.root.position.clone() ?? tilePos;

        switch (ev.kind) {
          case 'move':
            actor?.ctrl.setState('move');
            break;
          case 'attack': {
            const ability = ev.abilityId ? COMBAT_ABILITIES[ev.abilityId] : undefined;
            const unit = unitById.get(ev.unitId);
            const targetUnit = ev.targetUnitId ? unitById.get(ev.targetUnitId) : undefined;
            // Wave 7: real-time attack events carry `isRanged` from the
            // engine's fighter heuristics (float grid coordinates make the old
            // Manhattan<=1 guess unreliable). Non-arena turn-based events omit
            // it and keep the historical heuristic byte-for-byte.
            const isMelee =
              ev.isRanged !== undefined
                ? !ev.isRanged
                : ev.abilityId === 'beast_maul' ||
                  ev.abilityId === 'beast_pounce' ||
                  ev.abilityId === 'void_stiletto' ||
                  (ev.fromX !== undefined &&
                    ev.fromY !== undefined &&
                    manhattan(ev.fromX, ev.fromY, ev.toX, ev.toY) <= 1 &&
                    ev.abilityId !== 'bolter_shot');
            const isSupport = Boolean(ability?.healsTarget || ability?.grantsShield);
            const relatedHit = events.find(
              (candidate) =>
                candidate.kind === 'hit' &&
                (ev.strikeId && candidate.strikeId
                  ? candidate.strikeId === ev.strikeId
                  : candidate.stepIndex === ev.stepIndex &&
                    candidate.unitId === ev.targetUnitId),
            );
            const damage = relatedHit?.damage ?? ability?.baseDamage ?? 14;
            const variant = resolveAttackVariant(
              unit,
              campaign,
              ability,
              ev.label,
              isMelee,
              Boolean(ev.isAoE),
              comboUnits.has(ev.unitId),
              ev.attackStyle,
            );
            const power = Math.min(
              2.6,
              0.7 +
                damage / 32 +
                (ev.isAoE ? 0.25 : 0) +
                (relatedHit?.isFlank ? 0.3 : 0) +
                (comboUnits.has(ev.unitId) ? 0.2 : 0),
            );
            const origin = fromTilePos.clone().add(new THREE.Vector3(0, 1.3, 0));
            const dest = (targetActor ? targetActor.target.clone() : tilePos.clone()).add(
              new THREE.Vector3(0, 1.15, 0),
            );
            actor?.ctrl.setWeaponTrail(true);
            actor?.ctrl.setState('attack', {
              variant,
              forceRestart: true,
            });
            // Wave 95 (W2-ARENA-CONTACT-01) — wall-clock time from this swing's
            // start to its authored contact key: the same fraction the engine's
            // `hit` is scheduled on, measured in animation time and divided by
            // the show speed because the animation clock now scales with it.
            const showSpeedNow =
              arenaShowLiveRef.current && speedRef.current > 0 ? speedRef.current : 1;
            const contactDelay = Math.max(
              0.03,
              contactSeconds(
                variant,
                actor ? actor.ctrl.getSnapshot().stateDuration : ATTACK_CLIP_DURATION_SECONDS,
                unit && isBeastCombatUnit(unit) ? 'quadruped' : 'humanoid',
              ) / showSpeedNow,
            );
            if (actor) {
              const attackDuration = actor.ctrl.getSnapshot().stateDuration;
              // Sheathe the trail once the swing settles — from the render-clock
              // queue so software-GL frame drops cannot strand it on forever.
              ctx.pendingFx.push({
                at: ctx.elapsed + Math.max(0.12, attackDuration),
                run: () => {
                  const live = actors.get(ev.unitId);
                  if (live && live.ctrl.getState() !== 'attack') {
                    live.ctrl.setWeaponTrail(false);
                  }
                },
              });
              if (!isSupport) {
                const defenderArmed = targetUnit
                  ? resolveUnitLoadout(targetUnit, campaign).weapon !== 'none'
                  : false;
                const attackerFeet = fromTilePos;
                const fallbackChest = dest;
                ctx.pendingFx.push({
                  at: ctx.elapsed + contactDelay,
                  run: () => {
                    const attacker = actors.get(ev.unitId);
                    const liveTarget = ev.targetUnitId ? actors.get(ev.targetUnitId) : undefined;
                    if (liveTarget) {
                      ctx.chestScratch.copy(liveTarget.rig.root.position);
                      ctx.chestScratch.y += 1.15;
                    } else {
                      ctx.chestScratch.copy(fallbackChest);
                    }
                    const tip = attacker?.ctrl.getWeaponTipWorldPosition(ctx.tipScratch) ?? null;
                    if (attacker) {
                      ctx.sparkDirScratch.subVectors(
                        ctx.chestScratch,
                        attacker.rig.root.position,
                      );
                      ctx.sparkDirScratch.y = 0;
                    }
                    if (ctx.sparkDirScratch.lengthSq() > 0.0001) {
                      ctx.sparkDirScratch.normalize();
                    }
                    if (isMelee && tip && defenderArmed) {
                      vfx.spawnWeaponClash({
                        position: tip,
                        elementA: elem,
                        power,
                      });
                      vfx.spawnClashSparks({
                        position: tip,
                        element: elem,
                        power: power * 0.8,
                        direction: ctx.sparkDirScratch,
                      });
                    } else {
                      vfx.spawnClashSparks({
                        position: isMelee && tip ? tip : ctx.chestScratch,
                        element: elem,
                        power,
                        direction: ctx.sparkDirScratch,
                      });
                    }
                    if (variant === 'thrust' || variant === 'combo') {
                      ctx.dustScratch.set(attackerFeet.x, 0.05, attackerFeet.z);
                      vfx.spawnGroundDust({ position: ctx.dustScratch, radius: 0.85 });
                    }
                    if (power >= 1.35) {
                      ctx.dustScratch.set(ctx.chestScratch.x, 0.05, ctx.chestScratch.z);
                      vfx.spawnGroundDust({ position: ctx.dustScratch, radius: 1.05 });
                    }
                  },
                });
              }
            }
            // The strike's own VFX belong to the contact frame too, not to the
            // moment the swing was announced (P0-1: arc at t=0, every hit burst
            // at attackDuration·0.4 = 208 ms).
            if (isMelee) {
              ctx.pendingFx.push({
                at: ctx.elapsed + contactDelay,
                run: () => {
                  vfx.spawnSlashArc({ origin: dest, element: elem, scale: 1.25 });
                },
              });
            } else {
              // The bolt arrives on the contact frame: launch it one short
              // flight before the key (mid-cast), so the travel time is the
              // cast's remaining lead instead of extra lag after the hit.
              // Launching at t=0 was the Wave-94 finding; launching at the key
              // with an auto flight would land the burst after the reaction.
              const flight = Math.min(0.18, Math.max(0.06, contactDelay * 0.5));
              ctx.pendingFx.push({
                at: ctx.elapsed + Math.max(0, contactDelay - flight),
                run: () => {
                  vfx.spawnProjectile({
                    from: origin,
                    to: dest,
                    element: elem,
                    arcHeight: ev.isAoE ? 1.5 : 0.75,
                    duration: flight,
                    spawnHitBurstOnImpact: true,
                  });
                },
              });
            }
            if (ev.isAoE) {
              const ringPos = tilePos.clone().add(new THREE.Vector3(0, 0.08, 0));
              ctx.pendingFx.push({
                at: ctx.elapsed + contactDelay,
                run: () => {
                  vfx.spawnShockwaveRing({
                    position: ringPos,
                    element: elem,
                    maxRadius: 2.8,
                  });
                },
              });
            }
            break;
          }
          case 'hit': {
            const fullyShielded =
              (ev.shieldDamage ?? 0) > 0 && (ev.shieldDamage ?? 0) >= (ev.damage ?? 0);
            if (fullyShielded) {
              // The shield ate the whole blow: brace instead of staggering.
              actor?.ctrl.setState('block', { duration: 0.5, forceRestart: true });
            } else {
              actor?.ctrl.setState('hit', { hitColor: elemHex, forceRestart: true });
            }
            const hitChest = ctx.chestScratch;
            if (actor) {
              hitChest.copy(actor.rig.root.position);
              hitChest.y += 1.15;
            } else {
              hitChest.copy(tilePos);
              hitChest.y += 1.15;
            }
            vfx.spawnHitBurst({
              position: hitChest,
              element: elem,
            });
            const hitPower = Math.min(
              2.4,
              0.7 + (ev.damage ?? 10) / 30 + (ev.isFlank ? 0.3 : 0) + (ev.isAoE ? 0.2 : 0),
            );
            if (ev.isFlank || ev.isAoE || (ev.damage ?? 0) >= 20) {
              vfx.spawnClashSparks({
                position: hitChest,
                element: elem,
                power: hitPower,
              });
            }
            if (ev.shieldDamage && ev.shieldDamage > 0) {
              // A shield took the blow: flash the ward glyph at the defender.
              vfx.spawnHoloGlyphPulse({
                position: ctx.dustScratch.set(hitChest.x, 0.06, hitChest.z),
                color: 0x3ee8d2,
              });
            }
            if (combat.spectacle || ev.defeated || (ev.damage ?? 0) > 0) {
              vfx.spawnBloodMist({ position: hitChest, power: hitPower });
            }
            // A telling blow throws a second, heavier gout of blood over the
            // first (the old mist call above stays untouched for its tests).
            if (bloodOnSand && Boolean(ev.strikeId) && !ev.isSplash && (ev.damage ?? 0) >= 12) {
              vfx.spawnBloodMist({
                position: ctx.dustScratch.set(hitChest.x, hitChest.y + 0.08, hitChest.z),
                power: Math.min(4, hitPower * 1.6),
              });
            }
            // Wave 8 — heavy hits leave a smaller persistent pool at the
            // defender's feet on the sand. The mist above stays unchanged.
            // Only real strikes (they carry strikeId) leave a heavy-hit pool;
            // splash and burning-oil ticks must not churn the 16-pool ring.
            if (
              bloodOnSand &&
              Boolean(ev.strikeId) &&
              !ev.isSplash &&
              (ev.isAoE || (ev.damage ?? 0) >= 10)
            ) {
              const ground = actor ? actor.rig.root.position : tilePos;
              vfx.spawnBloodPool({
                position: ctx.dustScratch.set(ground.x, 0.03, ground.z),
                scale: Math.max(0.4, Math.min(0.72, 0.42 + (ev.damage ?? 14) / 160)),
              });
            }
            if (!prefersReducedMotion()) {
              ctx.shakeUntil = ctx.elapsed + 0.12;
              ctx.shakeStrength = Math.max(
                ctx.shakeStrength,
                ev.defeated ? 1 : Math.min(0.8, 0.25 + (ev.damage ?? 10) / 45),
              );
            }
            ctx.fervorBoost = Math.min(
              0.4,
              ctx.fervorBoost +
                0.035 +
                (ev.damage ?? 0) / 260 +
                (ev.isFlank ? 0.03 : 0) +
                (ev.defeated ? 0.1 : 0),
            );
            ctx.stadium.setCrowdFervor(Math.min(1, ctx.baseFervor + ctx.fervorBoost));
            // t54 — the stands answer: a cheer that swells with fervor, and a
            // full-stadium wave on the telling blows.
            try {
              arenaAudio.playArenaFervor(Math.min(1, ctx.baseFervor + ctx.fervorBoost));
            } catch {
              // Sound is a nicety.
            }
            if ((ev.damage ?? 0) >= 16 || ev.defeated) {
              ctx.stadium.triggerCrowdWave?.('cheer');
            }
            if (ev.damage !== undefined) {
              vfx.spawnFloatingCallout({
                position: tilePos.clone().add(new THREE.Vector3(0, 2.0, 0)),
                text: `-${ev.damage}${ev.isFlank ? ' FLANK' : ''}`,
                color: ev.isFlank ? '#7CE0C9' : '#F08E8E',
              });
            }
            break;
          }
          case 'heal':
            vfx.spawnShockwaveRing({
              position: tilePos.clone().add(new THREE.Vector3(0, 0.08, 0)),
              element: 'aether',
              maxRadius: 1.7,
            });
            vfx.spawnFloatingCallout({
              position: tilePos.clone().add(new THREE.Vector3(0, 1.9, 0)),
              text: `+${ev.healAmount ?? 12} HP`,
              color: '#66CCB5',
            });
            break;
          case 'shield': {
            actor?.ctrl.setState('block', { duration: 0.6 });
            vfx.spawnHoloGlyphPulse({
              position: ctx.dustScratch.set(tilePos.x, 0.06, tilePos.z),
              color: 0x3ee8d2,
            });
            const blockedMelee =
              lastAttackEvent !== null &&
              lastAttackEvent.fromX !== undefined &&
              lastAttackEvent.fromY !== undefined &&
              lastAttackEvent.abilityId !== 'bolter_shot' &&
              manhattan(
                lastAttackEvent.fromX,
                lastAttackEvent.fromY,
                ev.toX,
                ev.toY,
              ) <= 1;
            if (blockedMelee) {
              const blockChest = ctx.chestScratch;
              if (actor) {
                blockChest.copy(actor.rig.root.position);
                blockChest.y += 1.1;
              } else {
                blockChest.copy(tilePos);
                blockChest.y += 1.1;
              }
              vfx.spawnClashSparks({
                position: blockChest,
                element: elem,
                power: 1.05,
              });
            }
            vfx.spawnShockwaveRing({
              position: tilePos.clone().add(new THREE.Vector3(0, 0.08, 0)),
              element: 'volt',
              maxRadius: 1.7,
            });
            vfx.spawnFloatingCallout({
              position: tilePos.clone().add(new THREE.Vector3(0, 1.9, 0)),
              text: `+${ev.shieldAmount ?? 10} SHD`,
              color: '#3EE8D2',
            });
            break;
          }
          case 'combo':
            vfx.spawnShockwaveRing({
              position: tilePos.clone().add(new THREE.Vector3(0, 0.1, 0)),
              element: elem,
              maxRadius: 3.1,
            });
            vfx.spawnFloatingCallout({
              position: tilePos.clone().add(new THREE.Vector3(0, 2.35, 0)),
              text: ev.label ?? 'COMBO!',
              color: '#F5DBA0',
              scale: 1.25,
            });
            ctx.fervorBoost = Math.min(0.4, ctx.fervorBoost + 0.1);
            ctx.stadium.setCrowdFervor(Math.min(1, ctx.baseFervor + ctx.fervorBoost));
            if (!prefersReducedMotion()) {
              ctx.shakeUntil = ctx.elapsed + 0.12;
              ctx.shakeStrength = Math.max(ctx.shakeStrength, 0.55);
            }
            // Wave 9 — the Imperator leans into a combo (awe) — unless the
            // same batch already settles a fall. Wave 102 — a hero-owned combo
            // already rings the Sovereign's Rise above, so the Imperator's
            // motif answers only other units' combos: one leitmotif per combo.
            if (arenaShow && !hasDefeatEvent) {
              sceneRef.current?.stadium.triggerImperatorReaction?.('awe');
              if (voiceActor !== 'hero') arenaAudio.playArenaMotif('imperator');
            }
            break;
          case 'buff':
            actor?.ctrl.setState('attack', { variant: 'cast', forceRestart: true });
            vfx.spawnShockwaveRing({
              position: tilePos.clone().add(new THREE.Vector3(0, 0.08, 0)),
              element: 'volt',
              maxRadius: 2.0,
            });
            vfx.spawnFloatingCallout({
              position: tilePos.clone().add(new THREE.Vector3(0, 2.1, 0)),
              text: ev.label ?? 'TARGET LOCK',
              color: '#7CE0C9',
            });
            break;
          case 'expose':
            vfx.spawnShockwaveRing({
              position: tilePos.clone().add(new THREE.Vector3(0, 0.08, 0)),
              element: 'imperial',
              maxRadius: 1.8,
            });
            vfx.spawnFloatingCallout({
              position: tilePos.clone().add(new THREE.Vector3(0, 2.2, 0)),
              text: ev.label ?? 'EXPOSED +25%',
              color: '#F5DBA0',
            });
            break;
          case 'overwatch':
            vfx.spawnShockwaveRing({
              position: tilePos.clone().add(new THREE.Vector3(0, 0.08, 0)),
              element: elem,
              maxRadius: 2.4,
            });
            vfx.spawnFloatingCallout({
              position: tilePos.clone().add(new THREE.Vector3(0, 2.2, 0)),
              text: 'SWARM OVERWATCH',
              color: '#3EE8D2',
              scale: 1.15,
            });
            break;
          case 'stun_recover':
            vfx.spawnShockwaveRing({
              position: tilePos.clone().add(new THREE.Vector3(0, 0.08, 0)),
              element: 'volt',
              maxRadius: 1.5,
            });
            vfx.spawnFloatingCallout({
              position: tilePos.clone().add(new THREE.Vector3(0, 2.0, 0)),
              text: 'STUN RECOVERED',
              color: '#7CE0C9',
            });
            break;
          case 'defeat':
            try {
              arenaAudio.playArenaCrowd(
                unitById.get(ev.unitId)?.faction === 'enemy' ? 'cheer' : 'gasp',
              );
            } catch {
              // Sound is a nicety.
            }
            // Wave 9 — the Imperator approves an enemy fall and rages when the
            // house falls. Arena shows only; guarded for older handles.
            if (arenaShow) {
              const fallenFaction =
                unitById.get(ev.unitId)?.faction ?? actor?.rig.root.userData.faction;
              if (fallenFaction === 'enemy') {
                sceneRef.current?.stadium.triggerImperatorReaction?.('approve');
              } else if (fallenFaction === 'player') {
                sceneRef.current?.stadium.triggerImperatorReaction?.('rage');
              }
            }
            if (actor) {
              actor.defeatedAt = performance.now();
              actor.ctrl.setWeaponTrail(false);
              actor.ctrl.setState('defeat');
              ctx.dustScratch.set(actor.rig.root.position.x, 0.05, actor.rig.root.position.z);
              vfx.spawnGroundDust({ position: ctx.dustScratch, radius: 1.25 });
              ctx.chestScratch.copy(actor.rig.root.position);
              ctx.chestScratch.y += 0.95;
              vfx.spawnBloodMist({ position: ctx.chestScratch, power: 1.35 });
              ctx.fervorBoost = Math.min(0.4, ctx.fervorBoost + 0.16);
              ctx.stadium.setCrowdFervor(Math.min(1, ctx.baseFervor + ctx.fervorBoost));
              try {
                arenaAudio.playArenaFervor(Math.min(1, ctx.baseFervor + ctx.fervorBoost));
              } catch {
                // Sound is a nicety.
              }
              if (
                actor.rig.root.userData.faction === 'enemy' &&
                !ctx.deathPulseUnits.has(ev.unitId)
              ) {
                ctx.deathPulseUnits.add(ev.unitId);
                ctx.stadium.triggerVictoryPulse();
              }
            }
            if (bloodOnSand) {
              // Wave 8 — a lasting pool at the fallen fighter's world position
              // (or the target tile when there is no actor, e.g. a remote
              // hazard kill), sized by the blow and a beast's bulk.
              const fallenUnit = unitById.get(ev.unitId);
              const lastBlow = events.find(
                (candidate) =>
                  candidate.kind === 'hit' &&
                  candidate.unitId === ev.unitId &&
                  candidate.defeated === true,
              );
              const lastBlowDamage = lastBlow?.damage ?? 12;
              const fallenWorld = actor ? actor.rig.root.position : tilePos;
              const fallScale = Math.max(
                0.8,
                Math.min(
                  1.25,
                  0.82 +
                    lastBlowDamage / 70 +
                    (fallenUnit && isBeastCombatUnit(fallenUnit) ? 0.22 : 0),
                ),
              );
              vfx.spawnBloodPool({
                position: ctx.dustScratch.set(fallenWorld.x, 0.03, fallenWorld.z),
                scale: fallScale,
              });
            }
            vfx.spawnShockwaveRing({
              position: tilePos.clone().add(new THREE.Vector3(0, 0.08, 0)),
              element: 'void',
              maxRadius: 1.9,
            });
            break;
        }
        // Wave 2 — farce & humiliation: the mob laughs when a comical /
        // humiliating rig swings or takes a blow. Throttled so a flurry is one
        // laugh, not a cue per hit; only arena cards field these rigs.
        if (
          (ev.kind === 'attack' || ev.kind === 'hit') &&
          (arenaShow || combat.spectacle) &&
          (comicalUnitIds.has(ev.unitId) ||
            (ev.targetUnitId !== undefined && comicalUnitIds.has(ev.targetUnitId)))
        ) {
          const laughAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
          if (laughAt - comicalLaughAtRef.current >= COMICAL_LAUGH_GAP_MS) {
            comicalLaughAtRef.current = laughAt;
            try {
              arenaAudio.playArenaCrowd('laugh');
            } catch {
              // Sound is a nicety.
            }
          }
        }
        if (ev.kind === 'attack') lastAttackEvent = ev;
      };

      const grouped = new Map<number, CombatVisualEvent[]>();
      for (const ev of events) {
        const list = grouped.get(ev.stepIndex) ?? [];
        list.push(ev);
        grouped.set(ev.stepIndex, list);
      }
      const steps = Array.from(grouped.entries())
        .sort((a, b) => a[0] - b[0])
        .map(([, list]) => list);

      if (steps.length <= 1 || prefersReducedMotion()) {
        for (const ev of events) playEvent(ev);
      } else {
        steps.forEach((stepList, idx) => {
          if (idx === 0) {
            for (const ev of stepList) playEvent(ev);
          } else {
            const tid = window.setTimeout(() => {
              staggerTimersRef.current = staggerTimersRef.current.filter((id) => id !== tid);
              for (const ev of stepList) playEvent(ev);
            }, idx * 250);
            staggerTimersRef.current.push(tid);
          }
        });
      }
    }
  }, [combat, campaign, selectedUnit, selectedAbility, moveMode, reachableTiles, effectiveRange]);

  // Slay Fatality: after the winning verdict, a thumbs-down hands the arena to a
  // brief camera-owned execution. Declared AFTER the actor sync effect above on
  // purpose: on the commit combat.spectacleVerdict flips to 'slay', that sync
  // resets the living actor targets first, then this effect stages both fighters
  // and every later object leaves actor.target alone. All timed beats live on
  // ctx.pendingFx (the render clock), not on wall-clock timeouts, so pauses and
  // slow frames never split the wind-up from the strike.
  useEffect(() => {
    const previousVerdict = lastSpectacleVerdictRef.current;
    const previousEpoch = lastSpectacleEpochRef.current;
    lastSpectacleVerdictRef.current = combat.spectacleVerdict;
    lastSpectacleEpochRef.current = loadEpoch;
    if (previousEpoch !== loadEpoch) return;
    const verdict = combat.spectacleVerdict;
    if (
      previousVerdict === verdict ||
      (verdict !== 'slay' && verdict !== 'humiliate') ||
      !combat.spectacle ||
      combat.phase !== 'victory'
    ) return;
    const cineKind = verdict === 'humiliate' ? 'humiliation' : 'fatality';
    const ctx = sceneRef.current;
    if (!ctx) return;
    const attackerUnit =
      combat.units.find((u) => u.faction === 'player' && u.hp > 0 && u.id === 'hero') ??
      combat.units.find((u) => u.faction === 'player' && u.hp > 0) ??
      arenaShowLeader;
    // spectacleVerdict records the first fallen enemy; use that same opponent.
    const victimUnit = combat.units.find((u) => u.faction === 'enemy' && u.hp <= 0);
    const attacker = attackerUnit ? ctx.actors.get(attackerUnit.id) : undefined;
    const victim = victimUnit ? ctx.actors.get(victimUnit.id) : undefined;
    if (!attacker || !victim) return;

    // Humiliation dresses every fallen opponent, not only the first. The
    // verdict stored these rig assignments so the stage, log and reload agree.
    const primaryVictimName = victimUnit?.name ?? 'the fallen opponent';
    const humAssignments = cineKind === 'humiliation'
      ? (combat.spectacleHumiliations?.length
          ? combat.spectacleHumiliations
          : [{ unitId: victimUnit?.id ?? '', name: primaryVictimName, propId: 'rubber_chicken' as const, propLabel: 'Rubber Chicken' }])
      : [];
    const humTargets: Array<{ actor: typeof victim; propId: HumiliationPropId; propLabel: string }> = [];
    for (const assignment of humAssignments) {
      const actor = ctx.actors.get(assignment.unitId) ?? (assignment.unitId === victimUnit?.id || assignment.unitId === '' ? victim : undefined);
      if (actor) humTargets.push({ actor, propId: assignment.propId, propLabel: assignment.propLabel });
    }
    if (cineKind === 'humiliation' && humTargets.length === 0) {
      humTargets.push({ actor: victim, propId: 'rubber_chicken', propLabel: 'Rubber Chicken' });
    }
    const cineVictims = cineKind === 'humiliation' ? humTargets.map((target) => target.actor) : [victim];
    const finisher = resolveFinisherStyle({
      unitId: attackerUnit?.id,
      roleTag: attackerUnit?.roleTag,
      gender: attackerUnit?.gender,
      isBeast: attacker.isBeast,
      modelId: attacker.skeletalModelId,
    });
    const strikeDelay = finisherImpactDelay(finisher);
    const resolveDelay = strikeDelay + 1.95;
    // Wave 96 (W2-AUDIO-16) — the finisher's score is a pure timeline keyed
    // off the resolved strike delay (s = round(strikeDelay * 1000) ms). Every
    // cue offset below comes from finisherSoundTimeline, never from a literal.
    const s = Math.round(strikeDelay * 1000);
    const sound = finisherSoundTimeline(finisher.id, cineKind, humTargets[0]?.propId);
    containerRef.current?.setAttribute('data-arena-audio-beats', '');
    // Wave 95 — reset the animation-truth beat markers for this verdict cine.
    verdictBeatRef.current = 'wind-up';
    verdictSettledRef.current = false;
    verdictRestoredUntilRef.current = 0;
    verdictHeldSinceRef.current = -1;

    const token = ++fatalityTokenRef.current;
    const reduced = prefersReducedMotion();
    const previousOverlay = arenaOverlay;
    const savedCamera = {
      pos: ctx.camera.position.clone(),
      target: ctx.controls.target.clone(),
      fov: ctx.camera.fov,
      desiredPos: ctx.desiredCamPos.clone(),
      desiredTarget: ctx.desiredTarget.clone(),
      desiredFov: ctx.desiredFov,
      cameraAnimating: ctx.cameraAnimating,
    };
    const savedActors = Array.from(ctx.actors.values()).map((actor) => ({
      actor,
      pos: actor.rig.root.position.clone(),
      current: actor.current.clone(),
      target: actor.target.clone(),
      yaw: actor.rig.root.rotation.y,
      targetYaw: actor.targetYaw,
      visible: actor.rig.root.visible,
      markerVisible: actor.markers.map((m) => m.visible),
      state: actor.ctrl.getState(),
      defeatedAt: actor.defeatedAt,
    }));

    // Clear the arena's ordinary HUD and transient hit rings for the duration.
    ctx.pendingFx.length = 0;
    ctx.vfx.clearTransient();
    for (const timer of staggerTimersRef.current) window.clearTimeout(timer);
    staggerTimersRef.current = [];
    if (finisherHoldRef.current !== null) window.clearTimeout(finisherHoldRef.current);
    finisherHoldRef.current = null;
    finisherCamRef.current = 0;
    fatalitySlowUntilRef.current = 0;
    setHoldActive(false);
    setFinisherBanner(false);
    setArenaOverlay(null);

    // Put the pair on the nearest clean diagonal to their current world spots.
    // dir runs from the attacker to the victim; both face one another.
    const dir = new THREE.Vector3().subVectors(victim.rig.root.position, attacker.rig.root.position);
    dir.y = 0;
    if (dir.lengthSq() < 0.0001) dir.set(0, 0, 1);
    dir.normalize();
    const victimSpot = victim.rig.root.position.clone();
    victimSpot.y = 0;
    const attackerSpot = victimSpot.clone().addScaledVector(dir, -1.6);
    attackerSpot.y = 0;
    const attackerYaw = Math.atan2(dir.x, dir.z);
    const victimYaw = Math.atan2(-dir.x, -dir.z);
    // Wave two — the verdict does not raise the dead. Only the attacker resets
    // to a standing challenge; every fallen victim keeps the completed defeat
    // pose from the blowing blow. Resetting defeatedAt here used to classify
    // them as live actors and setState('idle') popped them upright for the wind-up.
    attacker.defeatedAt = undefined;
    attacker.ctrl.setWeaponTrail(false);
    attacker.ctrl.setState('idle', { forceRestart: true, duration: 10 });
    for (const actor of cineVictims) {
      actor.ctrl.setWeaponTrail(false);
      if (actor.ctrl.getState() !== 'defeat') {
        actor.ctrl.setState('defeat', { forceRestart: true, duration: 1.25 });
      }
    }
    const reportFallenPose = () => {
      const host = containerRef.current;
      host?.setAttribute(
        'data-arena-verdict-fallen',
        cineVictims.map((actor) => actor.ctrl.getState()).join(','),
      );
      if (!host) return;
      // Contact twitch readout: the 0..1 pulse converted to the torso's peak
      // pitch in degrees (0.16 rad additive pitch), so a live check can watch
      // the fallen body answer the blow without changing its defeat hold.
      const peak = Math.max(...cineVictims.map((actor) => actor.ctrl.flinchPeak), 0);
      host.setAttribute(
        'data-arena-verdict-flinch',
        String(Math.round(((peak * 180) / Math.PI) * 0.16 * 10) / 10),
      );
    };
    reportFallenPose();
    attacker.rig.root.position.copy(attackerSpot);
    attacker.current.copy(attackerSpot);
    attacker.target.copy(attackerSpot);
    attacker.rig.root.rotation.y = attackerYaw;
    attacker.targetYaw = attackerYaw;
    for (let victimIndex = 0; victimIndex < cineVictims.length; victimIndex += 1) {
      const actor = cineVictims[victimIndex];
      const spot = victimSpot.clone().addScaledVector(dir, 1.55 * victimIndex);
      spot.y = 0;
      actor.rig.root.position.copy(spot);
      actor.current.copy(spot);
      actor.target.copy(spot);
      actor.rig.root.rotation.y = victimYaw;
      actor.targetYaw = victimYaw;
    }
    for (const saved of savedActors) {
      for (const marker of saved.actor.markers) marker.visible = false;
      saved.actor.rig.root.visible = saved.actor === attacker || cineVictims.includes(saved.actor);
    }
    // W2-VERDICT-SAFE-FRAME-01 — silhouette samples for the verdict poster.
    // Taken after the restage so the solver fits the figures the audience
    // actually sees at the strike, not the pre-cinematic scatter.
    const posterPoints = sampleVerdictPosterPoints(
      [
        { root: attacker.rig.root, isAttacker: true },
        ...cineVictims.map((actor) => ({ root: actor.rig.root, isAttacker: false })),
      ],
      cineKind === 'humiliation',
    );
    // Wind-up baseline for "The Last Breath": world Y of the condemned head in
    // the held defeat pose, read before any verdict clip can move it.
    verdictHeadRootRef.current = victim.rig.root;
    verdictHeadBaselineRef.current = ctx.highResCast?.sampleBoneWorldY(victim.rig.root) ?? null;
    if (verdictHeadBaselineRef.current !== null) {
      containerRef.current?.setAttribute(
        'data-arena-verdict-head-baseline',
        verdictHeadBaselineRef.current.toFixed(3),
      );
    }

    const mid = attackerSpot.clone().lerp(cineVictims[cineVictims.length - 1].rig.root.position, 0.5);
    mid.y = 0;
    const side = new THREE.Vector3(-dir.z, 0, dir.x);
    if (side.dot(ctx.camera.position.clone().sub(mid)) < 0) side.negate();
    const midHeight = victim.isBeast ? 0.95 : 1.05;
    const lineupSpread = cineVictims.length - 1;
    // Wave two — "the house answers the verdict". The verdict camera is planned
    // from the pair's real midpoint (pure geometry in arenaVerdictCamera.ts):
    // a wider, lower establish shot and a strike shot that both keep the top
    // of the frame above the horizon so the cavea answers in shot, while the
    // lens stays on the sand (horizontal radius <= 8.6 m from the arena centre).
    const verdictCam = planVerdictCamera({
      midX: mid.x,
      midZ: mid.z,
      dirX: dir.x,
      dirZ: dir.z,
      sideX: side.x,
      sideZ: side.z,
      midHeight,
      lineupSpread,
      aspect: ctx.camera.aspect,
      poster: {
        points: posterPoints,
        topShare: VERDICT_POSTER.bandShare[cineKind],
        establishTopShare: VERDICT_POSTER.establishTopShare,
        gapShare: VERDICT_POSTER.gapShare,
        sideMarginShare: VERDICT_POSTER.sideMarginShare,
        bottomShare: VERDICT_POSTER.bottomShare,
      },
    });
    const establish = new THREE.Vector3(verdictCam.establish.pos.x, verdictCam.establish.pos.y, verdictCam.establish.pos.z);
    const establishTarget = new THREE.Vector3(verdictCam.establish.target.x, verdictCam.establish.target.y, verdictCam.establish.target.z);
    const strikePos = new THREE.Vector3(verdictCam.strike.pos.x, verdictCam.strike.pos.y, verdictCam.strike.pos.z);
    const strikeTarget = new THREE.Vector3(verdictCam.strike.target.x, verdictCam.strike.target.y, verdictCam.strike.target.z);
    if (!reduced) {
      // A crisp cut to a wide, low side-on shot that includes the tiers: no letterbox, no opaque cards.
      ctx.camera.position.copy(establish);
      ctx.controls.target.copy(establishTarget);
      ctx.camera.fov = verdictCam.establish.fovDeg;
      ctx.camera.updateProjectionMatrix();
      ctx.desiredCamPos.copy(establish);
      ctx.desiredTarget.copy(establishTarget);
      ctx.desiredFov = verdictCam.establish.fovDeg;
      ctx.cameraAnimating = false;
      // Diagnostics only: the real wind-up camera state, readable from the DOM.
      containerRef.current?.setAttribute(
        'data-arena-verdict-camera',
        describeVerdictCameraStage('wind-up', verdictCam.establish.pos, verdictCam.establish.target, verdictCam.establish.fovDeg),
      );
    }

    const primaryProp = cineKind === 'humiliation' ? humiliationProp(humTargets[0].propId) : null;
    setFatalityCine({
      kind: cineKind,
      stage: 'wind-up',
      attackerName: attackerUnit?.name ?? 'The sovereign\'s champion',
      victimName: victimUnit?.name ?? 'the fallen opponent',
      style: finisher.id,
      moveName: primaryProp?.moveName ?? finisher.label,
      windup: primaryProp?.windup ?? finisher.windup,
      ...(primaryProp ? {
        propIds: humTargets.map((target) => target.propId),
        propLabel: humTargets.map((target) => target.propLabel).join(' · '),
        crowdLine: primaryProp.crowdLine,
      } : {}),
    });
    try { arenaAudio.playArenaCrowd('gasp'); } catch { /* sound is a nicety */ }

    const stillMine = () => fatalityTokenRef.current === token && sceneRef.current === ctx;
    let hiddenWardrobeWeapon: THREE.Object3D | null = null;
    const clearHumiliationProps = () => {
      if (hiddenWardrobeWeapon) {
        hiddenWardrobeWeapon.visible = true;
        hiddenWardrobeWeapon = null;
      }
      for (const prop of humiliationPropsRef.current) prop.removeFromParent();
      humiliationPropsRef.current = [];
    };
    clearHumiliationProps();
    // The skinned actor's hand is the equipment mount for the finishing move.
    // Legacy weapons were hidden with the placeholder meshes, so clone the real
    // blade into the skinned hand instead of displaying a title card over idle.
    // Humiliation picks a hand-held mock prop when one was dealt; otherwise the
    // rubber chicken becomes the sovereign's instrument of mockery.
    const attachCinematicWeapon = (): string => {
      if (attacker.isBeast) return 'natural';
      const cloneRoot = attacker.rig.root.getObjectByName('hires_cast_override');
      const hand = cloneRoot?.getObjectByName('handR');
      if (!cloneRoot || !hand) return 'none';
      attacker.rig.root.updateWorldMatrix(true, true);
      let weapon: THREE.Object3D | null = null;
      let label = '';
      const wardrobeWeapon = cloneRoot.getObjectByName('heir_weapon');
      if (cineKind === 'humiliation') {
        if (wardrobeWeapon) {
          wardrobeWeapon.visible = false;
          hiddenWardrobeWeapon = wardrobeWeapon;
        }
        const held = humTargets.find((target) => target.propId === 'pacifier_scepter' || target.propId === 'rubber_chicken')?.propId ?? 'rubber_chicken';
        weapon = createArenaGearProp(held as ArenaWeaponId, held === 'rubber_chicken' ? 1.15 : 1.0);
        label = held;
      } else if (wardrobeWeapon) {
        // The daughter or son already carries a real hand-bound weapon. Reuse it
        // for the execution rather than mounting a second blade in the same hand.
        label = String(wardrobeWeapon.userData.heirWeaponName ?? 'heir_weapon');
        containerRef.current?.setAttribute('data-arena-cinematic-gear', label);
        return label;
      } else {
        const legacy = attacker.rig.root.getObjectByName('weapon_arm');
        if (legacy) {
          weapon = legacy.clone(true);
          weapon.traverse((part) => { part.visible = true; });
          label = 'rig_weapon';
        }
      }
      if (!weapon) return 'none';
      const handWorld = new THREE.Vector3();
      const weaponQuat = new THREE.Quaternion();
      const rootWorldQuat = new THREE.Quaternion();
      hand.getWorldPosition(handWorld);
      attacker.rig.root.getWorldQuaternion(rootWorldQuat);
      if (cineKind === 'humiliation') {
        weapon.position.copy(handWorld);
        weapon.quaternion.copy(rootWorldQuat);
      } else {
        weapon.getWorldQuaternion(weaponQuat);
        weapon.position.copy(handWorld);
        weapon.quaternion.copy(weaponQuat);
      }
      weapon.updateMatrixWorld(true);
      hand.attach(weapon);
      weapon.name = 'arena_cinematic_gear_' + label;
      weapon.userData.cinematicHandGear = true;
      humiliationPropsRef.current.push(weapon);
      containerRef.current?.setAttribute('data-arena-cinematic-gear', label);
      return label;
    };
    attachCinematicWeapon();
    const buildHumiliationProps = () => {
      const localSideX = side.x * Math.cos(victimYaw) - side.z * Math.sin(victimYaw);
      const localSideZ = side.x * Math.sin(victimYaw) + side.z * Math.cos(victimYaw);
      for (const target of humTargets) {
        // Worn mock props follow the rig part they belong on (the same anchors
        // as attachArenaGear). The defeated body is horizontal now: upright
        // root-space heights would leave a hat, chicken or diaper floating
        // above it. Ground props (pram, unattached fallback) stay on the sand.
        const rig = target.actor.rig;
        const s = rig.scale;
        const isBeast = target.actor.isBeast;
        let scale = 1.3;
        let parent: THREE.Object3D = rig.root;
        const position = new THREE.Vector3(localSideX * 0.62, 0.02, localSideZ * 0.62);
        switch (target.propId) {
          case 'rubber_chicken':
          case 'pacifier_scepter':
            scale = target.propId === 'rubber_chicken' ? 1.85 : 1.32;
            if (isBeast) {
              parent = rig.parts.head;
              position.set(0, 0.12 * s, 0.1 * s);
            } else {
              parent = rig.parts.rightArm;
              position.set(0, -0.36 * s, 0.06 * s);
            }
            break;
          case 'pram_of_the_fallen':
            scale = 1.45;
            position.set(localSideX * 0.76, 0.02, localSideZ * 0.76);
            break;
          case 'cap_and_bells':
            scale = isBeast ? 1.5 : 1.28;
            parent = rig.parts.head;
            position.set(0, 0, 0);
            break;
          case 'diaper_of_shame':
            scale = 1.38;
            parent = rig.parts.torso;
            position.set(0, 0, 0);
            break;
          default: break;
        }
        const prop = createArenaGearProp(target.propId as ArenaWeaponId, scale);
        if (!prop) continue;
        prop.name = `arena_humiliation_${target.propId}`;
        prop.userData.humiliationProp = true;
        prop.position.copy(position);
        parent.add(prop);
        humiliationPropsRef.current.push(prop);
      }
    };
    const beat = (delay: number, run: () => void) => {
      ctx.pendingFx.push({
        at: ctx.elapsed + delay,
        run: () => {
          if (!stillMine()) return;
          run();
        },
      });
    };

    // Beat 1 - start the real skinned swing early enough that its contact
    // peak lands on strikeDelay. The mixer stretches the selected variant over
    // the controller's duration, so that variant's contact frame owns the lead.
    const skinnedAttacker = Boolean(attacker.rig.root.getObjectByName('hires_cast_override'));
    const attackStart = skinnedAttacker
      ? Math.max(FATALITY_ATTACK_START, strikeDelay - skeletalAttackLeadSeconds(
          attacker.isBeast ? 'quadruped' : 'humanoid',
          finisher.clip,
          FATALITY_ATTACK_DURATION,
        ))
      : FATALITY_ATTACK_START;
    beat(attackStart, () => {
      attacker.ctrl.setState('attack', {
        variant: finisher.clip,
        duration: FATALITY_ATTACK_DURATION,
        forceRestart: true,
      });
      if (cineKind === 'fatality') attacker.ctrl.setWeaponTrail(true);
      if (!reduced) ctx.vfx.spawnGroundDust({ position: attackerSpot, radius: 0.7 });
      // Wave 96 — the wind-up riser: the timeline's riser lead minus the real
      // attack start (imperial 362 − 50 = 312 ms; every style stays ≤ 500 ms).
      try {
        const riserCue = sound.find((cue) => cue.beat === 'riser');
        if (riserCue) arenaAudio.playArenaCue('swing_riser', { volume: riserCue.volume, delayMs: Math.max(0, riserCue.atMs - Math.round(attackStart * 1000)) });
      } catch { /* sound is a nicety */ }
    });

    // Wave 93 — "The Last Breath": the condemned pushes up on a companion,
    // mesh-free clip 0.45 s before contact, then falls back into the same
    // held defeat pose. The controller's 'defeat' state remains the logic
    // truth; low-res / quadruped victims simply report the fallback.
    const verdictClipName: VerdictClipName = cineKind === 'humiliation' ? 'shame_writhe' : 'last_breath';
    beat(Math.max(0, strikeDelay - 0.45), () => {
      const host = containerRef.current;
      const library = ctx.highResCast;
      let bearer: (typeof cineVictims)[number] | null = null;
      let bearerBaseline: number | null = null;
      for (const actor of cineVictims) {
        const baseline = library?.sampleBoneWorldY(actor.rig.root) ?? null;
        if (library?.playVerdictClip(actor.rig.root, verdictClipName)) {
          if (!bearer) {
            bearer = actor;
            bearerBaseline = baseline;
          }
        }
      }
      if (!bearer) {
        host?.setAttribute('data-arena-verdict-clip', 'fallback');
        host?.setAttribute('data-arena-verdict-clip-state', 'idle');
        return;
      }
      verdictClipRef.current = { root: bearer.rig.root, name: verdictClipName };
      verdictHeadRootRef.current = bearer.rig.root;
      verdictHeadBaselineRef.current = bearerBaseline;
      // Measure the stage once, not every frame: the verdict overlay hides the
      // scrollbars and the stage cannot move during the cinematic, so a cached
      // viewport box avoids a forced layout inside the render loop.
      const view = host?.getBoundingClientRect();
      verdictViewRef.current = view
        ? { left: view.left, top: view.top, width: view.width, height: view.height }
        : null;
      if (bearerBaseline !== null) {
        host?.setAttribute('data-arena-verdict-head-baseline', bearerBaseline.toFixed(3));
      }
      host?.setAttribute('data-arena-verdict-clip', verdictClipName);
      host?.setAttribute('data-arena-verdict-clip-state', 'playing');
    });

    // Beat 2 - the killing blow. The title lands on the selected clip's own
    // contact key (overhead .56 / cleave .55 / thrust .48 / bite .50), not early.
    beat(strikeDelay, () => {
      verdictBeatRef.current = 'strike';
      // Wave 96 (W2-AUDIO-16) — the strike beat schedules the whole 0–480 ms
      // subtree on the audio clock (contact stack with per-cue gain and 18 ms
      // stagger, then apex / hush / fall / clatter, or the mockery prop /
      // laugh / razz / fall). Offsets are cue.atMs − s; nothing is literal.
      try {
        for (const cue of sound.filter((entry) => entry.atMs >= s && entry.atMs < s + 620)) {
          arenaAudio.playArenaCue(cue.cue, { volume: cue.volume, delayMs: cue.atMs - s });
        }
      } catch {
        /* sound is a nicety */
      }
      if (cineKind === 'fatality') {
        try { arenaAudio.stopArenaAmbience(); } catch { /* sound is a nicety */ }
      }
      containerRef.current?.setAttribute(
        'data-arena-audio-beats',
        cineKind === 'fatality' ? 'riser,contact,apex,hush,fall,clatter' : 'riser,prop,laugh,razz,fall',
      );
      setFatalityCine((current) =>
        current
          ? { ...current, stage: 'strike', reaction: cineKind === 'humiliation' ? 'laugh' : 'cheer' }
          : current
      );
      fatalitySlowUntilRef.current = performance.now() + 1700;
      // Wave 95 (W2-ARENA-CONTACT-01) — the strike's spatial anchor is a
      // point sampled off the fallen victim's posed torso/head right here,
      // then re-sampled every frame through the strike beat. The old fixed
      // `victimSpot.y + 1.25` floated in front of the body once the defeat
      // hold pitched it down to the sand.
      let contactAnchor = verdictContactRef.current;
      if (!contactAnchor || contactAnchor.root !== victim.rig.root) {
        contactAnchor = {
          root: victim.rig.root,
          point: new THREE.Vector3(
            victimSpot.x,
            victimSpot.y + (victim.isBeast ? 0.55 : 0.6),
            victimSpot.z,
          ),
          scratch: new THREE.Vector3(),
          bone: 'fallback',
        };
        verdictContactRef.current = contactAnchor;
      }
      if (!verdictViewRef.current) {
        const contactView = containerRef.current?.getBoundingClientRect();
        verdictViewRef.current = contactView
          ? { left: contactView.left, top: contactView.top, width: contactView.width, height: contactView.height }
          : null;
      }
      reportVerdictContact(containerRef.current, ctx.camera, contactAnchor, verdictViewRef.current);
      const contactPoint = contactAnchor.point;
      if (cineKind === 'humiliation') {
        // The mockery rigs pop on at the strike. No blade, no blood: pink
        // confetti lands over the already fallen. Do not play the upright hit
        // clip here — even a flinch would stand a defeated actor back up.
        for (const target of humTargets) {
          if (target.actor.ctrl.getState() !== 'defeat') {
            target.actor.ctrl.setState('defeat', { forceRestart: true, duration: 1.25 });
          }
          target.actor.ctrl.triggerFlinch();
        }
        reportFallenPose();
        buildHumiliationProps();
        if (!reduced) {
          for (const target of humTargets) {
            const targetPoint = target.actor.rig.root.position.clone();
            targetPoint.y = target.actor.isBeast ? 1.04 : 1.27;
            ctx.vfx.spawnHitBurst({
              position: targetPoint,
              element: 'aether',
              color: 0xff8fd0,
              count: 30,
              speed: 3.1,
              duration: 0.65,
            });
          }
          ctx.shakeStrength = Math.max(ctx.shakeStrength, 0.75);
          ctx.shakeUntil = ctx.elapsed + 0.18;
          ctx.desiredCamPos.copy(strikePos);
          ctx.desiredTarget.copy(strikeTarget);
          ctx.desiredFov = verdictCam.strike.fovDeg;
          ctx.cameraAnimating = true;
        }
        // The tiers answer the thumb at the contact beat: a wave and a laugh.
        // Mockery answers with the double-back laugh, not the stately victory ola.
        ctx.stadium.triggerCrowdWave?.('laugh');
        return;
      }
      // If the bout already left the victim in defeat, keep that pose. A hit
      // clip would revive the body just to knock it down again; only a rare
      // non-defeated victim needs the ordinary kill reaction.
      if (victim.ctrl.getState() !== 'defeat') {
        victim.ctrl.setState('hit', { forceRestart: true, duration: 0.42, hitColor: 0xff6a56 });
      }
      // Every fallen body answers the blow: an additive twitch on the held
      // defeat pose, never a state restart (the victim stays 'defeat').
      for (const fallen of cineVictims) fallen.ctrl.triggerFlinch();
      reportFallenPose();
      if (!reduced) {
        if (finisher.slashScale > 0) {
          ctx.vfx.spawnSlashArc({
            origin: contactPoint,
            directionYaw: attackerYaw,
            element: finisher.element,
            color: finisher.accent,
            scale: finisher.slashScale,
            duration: 0.58,
          });
        }
        ctx.vfx.spawnHitBurst({
          position: contactPoint,
          element: finisher.element,
          color: finisher.accent,
          count: finisher.burstCount,
          speed: 4.2,
          duration: 0.55,
        });
        ctx.vfx.spawnClashSparks({ position: contactPoint, element: finisher.element, power: 2.6, direction: dir.clone() });
        ctx.vfx.spawnBloodMist({ position: contactPoint, power: 2.4 });
        ctx.shakeStrength = Math.max(ctx.shakeStrength, 2.6);
        ctx.shakeUntil = ctx.elapsed + 0.32;
        ctx.desiredCamPos.copy(strikePos);
        ctx.desiredTarget.copy(strikeTarget);
        ctx.desiredFov = verdictCam.strike.fovDeg;
        ctx.cameraAnimating = true;
      }
      // t54 — cleave finishers take the head: the skull is thrown free of the
      // neck, spurts a heavier gush and rolls to rest on the sand while the
      // slow-mo mist hangs. The imperial overhead (the E2E default) is left
      // intact, and reduced motion never severs. ?arenaDecap=1 forces it.
      const forcedDecap = (() => {
        try { return new URLSearchParams(window.location.search).get('arenaDecap') === '1'; } catch { return false; }
      })();
      const cleaveStyle = finisher.id === 'maedchen' || finisher.id === 'carnifex' || finisher.id === 'gladiator';
      if (!reduced && !victim.isBeast && (cleaveStyle || forcedDecap)) {
        const headBones: SeveredHeadState['bones'] = [];
        const headWorlds: THREE.Vector3[] = [];
        victim.rig.root.updateMatrixWorld(true);
        victim.rig.root.traverse((child) => {
          const bone = child as THREE.Bone;
          if (bone.isBone && bone.name === 'head') {
            headBones.push({ bone, scale: bone.scale.clone() });
            if (headWorlds.length === 0) {
              const point = new THREE.Vector3();
              bone.getWorldPosition(point);
              headWorlds.push(point);
            }
          }
        });
        if (headBones.length > 0) {
          containerRef.current?.removeAttribute('data-arena-decap');
          disposeSeveredHead(decapHeadRef.current);
          for (const entry of headBones) entry.bone.scale.setScalar(0.001);
          const head = buildSeveredHead();
          const at = headWorlds[0] ?? contactPoint.clone();
          head.position.copy(at);
          ctx.scene.add(head);
          const launch = dir.clone();
          launch.y = 0;
          if (launch.lengthSq() < 1e-6) launch.set(0, 0, 1);
          launch.normalize();
          decapHeadRef.current = {
            group: head,
            vel: new THREE.Vector3(launch.x * 1.9, 2.9, launch.z * 1.9),
            spin: new THREE.Vector3(5.5, 2.4, (Math.random() - 0.5) * 4),
            rest: false,
            life: 7,
            bones: headBones,
          };
          ctx.vfx.spawnBloodMist({ position: at, power: 3.4 });
          ctx.vfx.spawnBloodMist({ position: contactPoint, power: 2.6 });
        }
      }
      // The tiers answer the thumb at the contact beat: a wave and a cheer.
      // The fatality keeps the original full-lap victory ola.
      ctx.stadium.triggerCrowdWave?.('cheer');
    });

    // Wave 96 (W2-AUDIO-16) — the cadence hand-over: the brass sting lands
    // from its own beat (strike + 0.62 s, delayMs 0) and appends ',sting' to
    // the DOM beat list. The humiliation run has no sting; its razz was
    // already scheduled on the strike beat's audio clock.
    const stingCue = sound.find((cue) => cue.beat === 'sting');
    if (stingCue) {
      beat(strikeDelay + 0.62, () => {
        try {
          arenaAudio.playArenaCue('brass_sting', { volume: stingCue.volume });
        } catch {
          /* sound is a nicety */
        }
        containerRef.current?.setAttribute(
          'data-arena-audio-beats',
          'riser,contact,apex,hush,fall,clatter,sting',
        );
      });
    }

    // Diagnostics only — once the push-in has settled (~0.85 s at the render
    // loop's lerp rate), record the real strike camera state for live checks.
    beat(strikeDelay + 0.85, () => {
      // Wave 95 — the animation-truth beat marker (set before the reduced
      // motion early-return: the timeline still settles without a camera push).
      verdictBeatRef.current = 'settled';
      verdictSettledRef.current = true;
      reportFallenPose();
      if (reduced) return;
      containerRef.current?.setAttribute(
        'data-arena-verdict-camera',
        describeVerdictCameraStage('strike', ctx.camera.position, ctx.controls.target, ctx.camera.fov),
      );
      // Diagnostics only — where the poster band ends and the real projected
      // silhouettes sit, so a live check can prove the gap without reading CSS.
      const extent = verdictPosterExtent(
        ctx.camera.position,
        ctx.controls.target,
        ctx.camera.fov,
        ctx.camera.aspect,
        posterPoints,
      );
      const view = verdictViewRef.current;
      if (extent && view) {
        const band = VERDICT_POSTER.bandShare[cineKind];
        containerRef.current?.setAttribute(
          'data-arena-verdict-poster-fit',
          JSON.stringify({
            band: Number(band.toFixed(3)),
            top: Number(extent.top.toFixed(3)),
            gapPx: Math.round((extent.top - band) * view.height),
            leftPx: Math.round(extent.left * view.width),
            rightPx: Math.round((1 - extent.right) * view.width),
            bottomPx: Math.round((1 - extent.bottom) * view.height),
          }),
        );
      }
    });

    // Beat 3 - the body drops; the second, wider gold ring sells the arena hit.
    beat(strikeDelay + 0.24, () => {
      // The fatality victim is already lying in that same defeat pose from the
      // bout and held it through wind-up. Restarting the clip here would first
      // stand the body up; only arm the fall if a save/load left it upright.
      if (cineKind === 'fatality' && victim.ctrl.getState() !== 'defeat') {
        victim.ctrl.setState('defeat', { forceRestart: true, duration: 1.25 });
      }
    });
    beat(strikeDelay + 0.46, () => {
      if (reduced) return;
      if (cineKind === 'humiliation') {
        ctx.vfx.spawnShockwaveRing({
          position: victimSpot,
          element: 'aether',
          color: 0xff8fd0,
          maxRadius: 1.7 + lineupSpread * 0.5,
          duration: 0.72,
        });
        ctx.vfx.spawnGroundDust({ position: victimSpot, radius: 1.15 + lineupSpread * 0.35 });
        return;
      }
      ctx.vfx.spawnShockwaveRing({
        position: victimSpot,
        element: finisher.element,
        color: finisher.accent,
        maxRadius: 2.25,
        duration: 0.62,
      });
      ctx.vfx.spawnBloodMist({ position: verdictContactRef.current?.point ?? victimSpot, power: 1.5 });
      ctx.vfx.spawnGroundDust({ position: victimSpot, radius: 1.15 });
    });

    // Final beat - give the arena, camera, cast and verdict buttons back.
    beat(resolveDelay, () => {
      verdictBeatRef.current = 'restored';
      verdictRestoredUntilRef.current = ctx.elapsed + 0.9;
      clearHumiliationProps();
      // t54 — the severed head is cleared with the rest of the cinematic beat.
      containerRef.current?.removeAttribute('data-arena-decap');
      disposeSeveredHead(decapHeadRef.current);
      decapHeadRef.current = null;
      for (const actor of cineVictims) ctx.highResCast?.releaseVerdictClip(actor.rig.root);
      verdictClipRef.current = null;
      verdictHeadRootRef.current = null;
      verdictHeadBaselineRef.current = null;
      verdictViewRef.current = null;
      verdictContactRef.current = null;
      containerRef.current?.removeAttribute('data-arena-verdict-clip');
      containerRef.current?.removeAttribute('data-arena-verdict-clip-state');
      containerRef.current?.removeAttribute('data-arena-verdict-clip-time');
      containerRef.current?.removeAttribute('data-arena-verdict-head-y');
      containerRef.current?.removeAttribute('data-arena-verdict-head-baseline');
      containerRef.current?.removeAttribute('data-arena-verdict-victim-rect');
      containerRef.current?.removeAttribute('data-arena-verdict-contact-bone');
      containerRef.current?.removeAttribute('data-arena-verdict-contact-point');
      containerRef.current?.removeAttribute('data-arena-verdict-contact-screen');
      containerRef.current?.removeAttribute('data-arena-verdict-contact-rect');
      containerRef.current?.removeAttribute('data-arena-verdict-contact-inside-rect');
      containerRef.current?.removeAttribute('data-arena-cinematic-gear');
      containerRef.current?.removeAttribute('data-arena-verdict-camera');
      containerRef.current?.removeAttribute('data-arena-verdict-fallen');
      containerRef.current?.removeAttribute('data-arena-verdict-flinch');
      containerRef.current?.removeAttribute('data-arena-verdict-poster-fit');
      fatalitySlowUntilRef.current = 0;
      finisherCamRef.current = 0;
      for (const saved of savedActors) {
        const actor = saved.actor;
        actor.rig.root.position.copy(saved.pos);
        actor.current.copy(saved.current);
        actor.target.copy(saved.target);
        actor.rig.root.rotation.y = saved.yaw;
        actor.targetYaw = saved.targetYaw;
        actor.rig.root.visible = saved.visible;
        actor.defeatedAt = saved.defeatedAt;
        actor.markers.forEach((marker, index) => { marker.visible = saved.markerVisible[index] ?? true; });
        actor.ctrl.setWeaponTrail(false);
        if (saved.state === 'defeat') {
          // The fallen victim never left the hold; restarting defeat here would
          // make it pop upright before falling a second time.
          if (actor.ctrl.getState() !== 'defeat') {
            actor.ctrl.setState('defeat', { forceRestart: true, duration: 1.25 });
          }
        } else if (saved.state === 'idle' || saved.state === 'move') {
          actor.ctrl.setState(saved.state, { forceRestart: true });
        }
      }
      ctx.camera.position.copy(savedCamera.pos);
      ctx.controls.target.copy(savedCamera.target);
      ctx.camera.fov = savedCamera.fov;
      ctx.camera.updateProjectionMatrix();
      ctx.desiredCamPos.copy(savedCamera.desiredPos);
      ctx.desiredTarget.copy(savedCamera.desiredTarget);
      ctx.desiredFov = savedCamera.desiredFov;
      ctx.cameraAnimating = savedCamera.cameraAnimating;
      // Wave 96 — the bed returns with the arena: only the fatality stopped it
      // at the strike (the humiliation run never stopped the room).
      if (cineKind === 'fatality') {
        try { arenaAudio.startArenaAmbience(crowdIntensityRef.current); } catch { /* sound is a nicety */ }
      }
      setFatalityCine(null);
      setArenaOverlay(previousOverlay);
    });
  }, [combat.spectacleVerdict, combat.spectacle, combat.phase, loadEpoch]);

  useEffect(() => () => {
    fatalityTokenRef.current += 1;
    containerRef.current?.removeAttribute('data-arena-decap');
    disposeSeveredHead(decapHeadRef.current);
    decapHeadRef.current = null;
    for (const prop of humiliationPropsRef.current) prop.removeFromParent();
    humiliationPropsRef.current = [];
  }, []);

  // The clean fight theatre (and the slay cut) dims the hovering holo-ritual so
  // the skinned cast stays the star; opening the Arena HUD restores the full set.
  useEffect(() => {
    const level = fatalityCine ? 0 : arenaTheatre && !battleIntelOpen ? 0.08 : 1;
    sceneRef.current?.stadium?.setRitualLevel?.(level);
    containerRef.current?.setAttribute('data-arena-ritual-level', String(level));
  }, [fatalityCine, arenaTheatre, battleIntelOpen, loadEpoch]);

  // --- Action Handlers ---------------------------------------------------------
  const applyCameraPreset = (preset: CameraPreset) => {
    setArenaPrefs((prefs) => ({ ...prefs, preset }));
    // Wave 8 — Action re-arms the director camera; every other preset is the
    // player's framing and disables tracking.
    directorFollowRef.current = preset === 'action';
    const ctx = sceneRef.current;
    if (!ctx) return;
    if (preset === 'close') {
      const center = selectedUnit ? gridToWorld(selectedUnit.x, selectedUnit.y) : new THREE.Vector3(0, 0, 0);
      // 3/4 duel shot at ~5 units: shield-bearing fighters are viewed from the
      // shield side (the scutum face reads alongside the blade), while pure
      // duelists are viewed from the weapon side so the gladius/trident
      // silhouette is against the sand rather than hidden by the cloak.
      const actor = selectedUnit ? sceneRef.current?.actors.get(selectedUnit.id) : undefined;
      const yaw =
        actor?.targetYaw ??
        (selectedUnit?.facing === 'left' ? -Math.PI / 2 : Math.PI / 2);
      const hasShield = selectedUnit
        ? resolveUnitLoadout(selectedUnit, campaign).shield
        : false;
      const localX = hasShield ? -3.0 : 3.0;
      const cosYaw = Math.cos(yaw);
      const sinYaw = Math.sin(yaw);
      ctx.desiredCamPos.set(
        center.x + localX * cosYaw + 3.0 * sinYaw,
        center.y + 3.0,
        center.z - localX * sinYaw + 3.0 * cosYaw,
      );
      ctx.desiredTarget.set(center.x, center.y + 0.9, center.z);
      ctx.desiredFov = CLOSE_FOV;
    } else {
      const framing = CAMERA_FRAMINGS[preset];
      ctx.desiredCamPos.set(...framing.position);
      ctx.desiredTarget.set(...framing.target);
      ctx.desiredFov = framing.fov;
    }
    ctx.cameraAnimating = true;
  };

  /** Commit the armed attack (or the move-mode approach) on one enemy now. */
  const commitEnemyStrike = (enemy: CombatUnit) => {
    if (!selectedUnit) return;
    if (combat.arenaShow || combat.spectacle) return;
    if (moveMode) {
      if (reachableTiles.length > 0) {
        const best = reachableTiles.reduce((a, b) =>
          manhattan(b.x, b.y, enemy.x, enemy.y) < manhattan(a.x, a.y, enemy.x, enemy.y) ? b : a,
        );
        onExecuteMove(selectedUnit.id, best.x, best.y);
      }
      setMoveMode(false);
      return;
    }
    const abilityId =
      activeAbilityId && selectedUnit.abilityIds.includes(activeAbilityId)
        ? activeAbilityId
        : selectedUnit.abilityIds[0];
    if (abilityId) {
      onExecuteAbility(selectedUnit.id, abilityId, enemy.x, enemy.y);
      setInspectedEnemyId(null);
    }
  };

  /**
   * `inspectFirst` is used by coarse pointers and keyboard activation: the
   * first selection pins the existing preview without executing; a second
   * activation (or the preview's Strike button) commits. Desktop mouse paths
   * omit it and keep the historical hover→click immediate attack.
   */
  const clickEnemy = (enemyId: string, options?: { inspectFirst?: boolean }) => {
    // Wave 7: the arena show is watch-only. Tile/actor clicks must never issue
    // an ability or move command while the real-time sand is moving.
    if (combat.arenaShow || combat.spectacle) return;
    const enemy = enemyUnits.find((u) => u.id === enemyId);
    if (!enemy || !selectedUnit || combat.phase !== 'player') return;
    if (options?.inspectFirst && !moveMode && inspectedEnemyId !== enemyId) {
      setHoveredEnemyId(null);
      setInspectedEnemyId(enemyId);
      return;
    }
    commitEnemyStrike(enemy);
  };

  const clickTile = (x: number, y: number, options?: { inspectFirst?: boolean }) => {
    if (combat.arenaShow || combat.spectacle) return;
    if (combat.phase !== 'player') return;
    const unitOnTile = getUnitAt(combat.units, x, y);

    if (unitOnTile && unitOnTile.faction === 'player') {
      if (
        selectedUnit &&
        selectedAbility &&
        (selectedAbility.healsTarget || selectedAbility.grantsShield) &&
        selectedUnit.ap >= selectedAbility.apCost &&
        manhattan(selectedUnit.x, selectedUnit.y, x, y) <= effectiveRange
      ) {
        onExecuteAbility(selectedUnit.id, selectedAbility.id, x, y);
        return;
      }
      if (unitOnTile.controller !== 'npc') {
        selectUnit(unitOnTile.id);
      }
      return;
    }

    if (unitOnTile && unitOnTile.faction === 'enemy' && selectedUnit) {
      clickEnemy(unitOnTile.id, options);
      return;
    }

    if (!unitOnTile && selectedUnit && reachableTiles.some((r) => r.x === x && r.y === y)) {
      if (moveMode) {
        onExecuteMove(selectedUnit.id, x, y);
        setMoveMode(false);
      }
    }
  };

  pointerHandlersRef.current = { clickEnemy, clickTile };

  const selectedAbilities = selectedUnit
    ? selectedUnit.abilityIds.map((id) => COMBAT_ABILITIES[id]).filter(Boolean)
    : [];

  const xpIntoLevel = campaign.xp % 150;
  const xpPct = Math.round((xpIntoLevel / 150) * 100);
  const missionTitle = MISSION_TITLES[combat.missionType] ?? 'Tactical Engagement';

  // --- Spectacle presentation: a full-screen show, like the race ---
  const SPECTACLE_TITLES: Record<string, { title: string; crowd: string }> = {
    monstrum_match: {
      title: 'Ludi Monstrorum — the Monster Games',
      crowd: 'The tiers crane forward — spliced flesh meets chimeric horror on the sand.',
    },
    ludi_asyli: {
      title: 'Ludi Asyli — the Asylum Games',
      crowd: 'The tiers howl for ridicule as the mad are led onto the sand.',
    },
    captivi_arena: {
      title: 'Ludi Captivorum — the Captive Games',
      crowd: 'A blade instead of the block — the mob roars for its last entertainment.',
    },
    unterkind_practice: {
      title: "Ludi Unterkind — the Mädchen's First Blood",
      crowd: 'Ten thousand citizens hold their breath — first blood is the whole point.',
    },
    poultry_spectacle: {
      title: 'Supplicium Gallinaceum — the Rooster Farce',
      crowd: 'Starved cockerels and a condemned fool in feathers — the oldest humiliation on the sand.',
    },
    beast_venatio: {
      title: 'The Beast Hunt — Venatio',
      crowd: 'The mob bays for blood as the beast is loosed against the wild stock.',
    },
    child_ludus: {
      title: "The Child's Trial — Ludi Pueriles",
      crowd: 'The tiers hush — a child of the house against the lion\u2019s hunger.',
    },
    spouse_arena: {
      title: "The Consort's Duel",
      crowd: 'The house holds its breath — the consort takes the blade on the sand.',
    },
    slave_ludus: {
      title: 'The Slave Games — Ludi Servorum',
      crowd: "The mob roars for the slave's steel against the murmillo's shield.",
    },
  };
  const spectacleCard = combat.spectatorBout
    ? {
        // Engine titles are the source of truth; the local map supplies the
        // crowd's line (and a fallback title for any legacy category).
        // Wave 105 — a rite bout carries its own title: Second Blood fields
        // two Unterkind, Third Blood a beast and three.
        title:
          combat.spectatorBout.category === 'unterkind_practice' && combat.spectatorBout.bloodRite
            ? `Ludi Unterkind — ${combat.spectatorBout.bloodRite === 2 ? 'Second Blood' : 'Third Blood'}`
            : BOUT_TITLES[combat.spectatorBout.category] ??
              SPECTACLE_TITLES[combat.spectatorBout.category]?.title ??
              combat.spectatorBout.category,
        crowd: SPECTACLE_TITLES[combat.spectatorBout.category]?.crowd ?? '',
      }
    : undefined;
  // Wave 7: every arenaShow also gets the show bill even when it is a house
  // card with no spectatorBout (no tactical bar, no End Turn button).
  const isHouseShow = Boolean(arenaShow) && !combat.spectatorBout;
  const houseShowTitle = combat.arenaOpponent
    ? `${combat.arenaOpponent.finale ? 'Grand Munus' : 'Patron Card'} — ${combat.arenaOpponent.name}`
    : 'House Card — The Sand Decides';
  const showSpectacleHeader = Boolean(combat.spectacle && (spectacleCard || arenaShow));
  const ownFighterKinds = ['beast', 'child', 'spouse', 'slave'] as const;
  const isOwnSpectacle = combat.spectatorBout
    ? (ownFighterKinds as readonly string[]).includes(combat.spectatorBout.fighter.kind)
    : false;
  // Match the Ludi Cursus presence rule so both arenas agree on the throne's mood.
  const spectacleImperatorPresent =
    Boolean(combat.arenaShow) ||
    Boolean(campaign.imperatorArenaDemand) ||
    (campaign.imperatorWickedness ?? 0) > 35;
  const spectacleMood = getImperatorMood(campaign.imperatorWickedness);
  const spectacleImperatorLine =
    spectacleMood === 'sadistic'
      ? 'The Imperator leans forward, savoring every scream.'
      : spectacleMood === 'benevolent'
        ? 'The Imperator watches grimly, hoping it ends quickly.'
        : 'The Imperator counts the coin against the conscience.';
  const spectacleFighterLine = combat.spectatorBout
    ? combat.spectatorBout.victim
      ? `${combat.spectatorBout.fighter.name} vs ${combat.spectatorBout.victim.name}`
      : (combat.spectatorBout.victims?.length ?? 0) > 0
        ? `${combat.spectatorBout.fighter.name} vs ${(combat.spectatorBout.victims ?? []).map((v) => v.name).join(', ')}`
        : combat.spectatorBout.fighter.name
    : '';
  const showHeading = isArenaTrial
    ? 'Trial of the Thumb — Nonlethal House Card'
    : spectacleCard?.title ?? houseShowTitle;
  const showFighterLine =
    spectacleFighterLine ||
    (arenaShow ? 'The house against the card — the sand decides' : '');
  // The real-time engine doles dose/sabotage out to the first living house
  // fighter (preferring the hero); the label names the same lead.
  const arenaShowLeader =
    combat.units.find((u) => u.faction === 'player' && u.id === 'hero' && u.hp > 0) ??
    playerUnits.find((u) => u.id === 'hero') ??
    playerUnits[0] ??
    combat.units.find((u) => u.faction === 'player');
  const spectacleLeadName =
    combat.spectatorBout?.fighter.name ?? arenaShowLeader?.name ?? 'your champion';
  // Wave 94 — the dose ladder is keyed to the fighter the engine actually
  // doses; legacy spectator bouts have no runtime counts and read as 0.
  const spectacleDoseLeadId = combat.spectatorBout
    ? combat.spectatorBout.fighter.kind === 'madchen'
      ? combat.spectatorBout.fighter.heirId ?? combat.spectatorBout.fighter.id
      : combat.spectatorBout.fighter.id
    : arenaShowLeader?.id ?? '';
  const spectacleDosesUsed = (substance: SpectacleSubstance) =>
    spectacleDoseCount(combat, spectacleDoseLeadId, substance);
  // Wave 102 (A4) — the dose tray follows the same vice predicate as the engine.
  const canDoseOnSand = canDoseHere(campaign);
  // The engine sabotages the first *living* opponent; the label must name the
  // same target or the player cannot tell who was poisoned.
  const spectacleSabotageTargetName =
    combat.units.find((u) => u.faction === 'enemy' && u.hp > 0)?.name ??
    combat.units.find((u) => u.faction === 'enemy')?.name ??
    'the opponent';
  // The Mädchen's bloodlust meter: shown in the real-time show whenever the
  // bespoke Mädchen bout is on the sand. Stored bloodlust is the ledger; fallen
  // opponents and a live bout add a visible surge up to the 100 cap.
  const berserkHeirUnit = combat.units.find((unit) => unit.berserk && unit.hp > 0);
  const madchenBoutFighter =
    combat.spectatorBout?.fighter.kind === 'madchen' ? combat.spectatorBout.fighter : undefined;
  const madchenMeterHeir = madchenBoutFighter
    ? campaign.dynasty.heirs.find((h) => h.id === (madchenBoutFighter.heirId ?? madchenBoutFighter.id))
    : undefined;
  const madchenFallenEnemies = combat.units.filter((u) => u.faction === 'enemy' && u.hp <= 0).length;
  const madchenBloodlustValue = madchenBoutFighter && madchenMeterHeir
    ? Math.min(100, madchenBloodlust(madchenMeterHeir) + madchenFallenEnemies * 10)
    : 0;
  const madchenBloodlustState = madchenBloodlustTier(madchenBloodlustValue);
  // Wave 95 (task-45 handoff) — First Blood caption for a Mädchen bout against
  // the Ludi's male Unterkind: the bout is terminal the moment it reaches
  // `victory`, but the verdict settlement (which stamps `firstBloodCycle`) may
  // not have run yet and `spectacleVerdict` can still be undefined on the
  // MORS frame. Derive "sealed" from the bout itself so the HUD stops saying
  // "awaits" on the terminal frame and never pre-empts the live bout.
  const madchenFirstBloodSealed =
    combat.phase === 'victory' &&
    combat.spectatorBout?.category === 'unterkind_practice' &&
    combat.spectatorBout?.victim?.gender === 'male' &&
    madchenBoutFighter !== undefined;
  const spectacleResultLine =
    combat.phase === 'victory'
      ? isOwnSpectacle
        ? 'The crowd roars the house name — the Imperator nods, and the purse is yours.'
        : isHouseShow
          ? 'The house card is settled — the crowd roars its verdict.'
          : 'The crowd roars — blood has been paid, and the Imperator is satisfied.'
      : combat.phase === 'defeat'
        ? isOwnSpectacle
          ? 'The crowd winces as your fighter falls — the body is left to the sand, and the Imperator looks away.'
          : isHouseShow
            ? 'The house card falls silent — the sand keeps its dead.'
            : 'The sand drinks deep — the Imperator does not flinch.'
        : undefined;
  // --- Verdict card & showman dock -------------------------------------------
  const ledger = spectacleLedger ?? [];
  const purseBase = Math.max(0, buildCombatOutcome(combat, campaign).dinariiEarned);
  const showPurse = combat.spectatorBout
    ? BOUT_PURSES[combat.spectatorBout.category] ?? 0
    : purseBase;
  const fameTotal = Math.max(
    0,
    Math.min(100, (campaign.arenaRecord?.arenaFame ?? 0) + (grade?.fameDelta ?? 0)),
  );
  const verdictGiven = Boolean(combat.spectacleVerdict);
  const verdictReceipt =
    verdictGiven &&
    combat.spectacleVerdictPayout &&
    combat.spectacleVerdictPayout.choice === combat.spectacleVerdict
      ? combat.spectacleVerdictPayout
      : null;
  const verdictSated = (verdictReceipt?.streak ?? 0) > 0;
  // W2-PSY-98A — the staged patron ask, but only when the staged card is the
  // one being fought (the same `patronRequestId` season settlement keys on).
  // A staged request for a different card is not this bout's ask.
  const stagedPatronAskView = useMemo(() => stagedPatronAsk(campaign), [campaign]);
  const patronAsk =
    stagedPatronAskView && combat.arenaSeasonCard?.patronRequestId === stagedPatronAskView.requestId
      ? stagedPatronAskView
      : null;
  // The patron's refusal price lands only on the named thumb, and only while
  // it differs from the tiers' pre-thumb chant (obeying the chant is no refusal).
  const patronNamedThumb =
    patronAsk?.requiredVerdict && !verdictGiven && patronAsk.requiredVerdict !== verdictPreviews.humiliate.chant
      ? patronAsk.requiredVerdict
      : null;
  const beastAvailability = spectacleInterventionAvailable(campaign, combat, ledger, 'unleash_beast');
  const mobAvailability = spectacleInterventionAvailable(campaign, combat, ledger, 'buy_mob');

  // --- Wave 7: fighter rail + the live book ----------------------------------
  const fighterStates = arenaShow?.fighters ?? {};
  const liveOdds = arenaShow ? liveBookOdds(combat) : null;
  const liveBookOpen = Boolean(arenaShow) && !arenaShow?.finished && combat.phase === 'player';
  const trialCoachOpen = isArenaTrial && arenaShowLive && arenaShow?.liveMarket?.round === 0 && (arenaShow?.liveBets.length ?? 0) === 0;
  const unsettledLiveBets = arenaShow
    ? arenaShow.liveBets.filter((bet) => !bet.settled).length
    : 0;
  const liveStakeCap = Math.min(
    WAGER_LIMITS.max,
    Math.floor(wagerPurse * WAGER_LIMITS.maxShare)
  );
  const liveSideOdds = liveOdds
    ? liveBookSide === 'house'
      ? liveOdds.house
      : liveOdds.enemy
    : 0;
  const liveQuotePayout = Math.round(liveBookStake * liveSideOdds);
  const livePlaceBlockedReason =
    !onPlaceArenaShowLiveBet
      ? 'The bookmaker has not opened his slate.'
      : !liveBookOpen
        ? 'The live book is closed — the sand has spoken.'
        : unsettledLiveBets >= ARENA_SHOW_LIVE_BET_OPEN_CAP
          ? `The book takes at most ${ARENA_SHOW_LIVE_BET_OPEN_CAP} open live tickets.`
          : liveBookStake > liveStakeCap
            ? `Your purse allows at most ${liveStakeCap} DA on a live ticket (25% of ${wagerPurse} DA).`
            : null;
  const liveBetsView = arenaShow ? [...arenaShow.liveBets].reverse().slice(0, 12) : [];

  // --- Wave 8: the Fight Plan (how the house auto-fights) --------------------
  // A plan may only change before the first fall; after that it is sealed and
  // all four buttons stay visible, highlighted and disabled with the reason.
  const arenaShowPlan = arenaShow ? arenaShowPlanOf(combat) : 'balanced';
  const fightPlanSealed = Boolean(
    arenaShow && (!arenaShowLive || arenaShow.liveMarket.round > 0),
  );
  // A dedicated Imperator/Crowd framing should read like a broadcast cut, not
  // be covered by the meter and barker. The overlay elements stay mounted
  // (tests and screen readers still see them) but become invisible in those
  // two static camera views; Action/Close/Top/Cinematic bring them back.
  const stageHudHidden = Boolean(arenaShow) && (cameraPreset === 'imperator' || cameraPreset === 'crowd');

  // --- The crowd's demand & the arena career (Wave 3) -------------------------
  // One live objective per arena card, judged against the same state the HUD
  // shows and settlement will pay. Legacy/non-arena states simply have none.
  const isArenaBout =
    combat.missionType === 'gladiator_games' ||
    Boolean(combat.spectator) ||
    Boolean(combat.spectatorBout);
  const crowdDemand = combat.crowdDemand;
  const crowdDemandView = crowdDemand ? evaluateCrowdDemand(combat) : null;
  const terminalPhase = combat.phase === 'victory' || combat.phase === 'defeat';
  // W2-ONB-99-01 — an arena show's verdict is not done until the thumb is on
  // the record. Every victory where the thumbs are actually offered (the
  // verdict card renders on `combat.spectacle && onSpectacleVerdict`) keeps
  // both exits — the gold-header Return and the outcome button — closed until
  // the sovereign has answered. The trial keeps its own, stricter wording.
  const verdictThumbDue =
    combat.phase === 'victory' &&
    !verdictGiven &&
    Boolean(combat.spectacle) &&
    Boolean(onSpectacleVerdict);
  const verdictGateTitle = !verdictThumbDue
    ? undefined
    : isArenaTrial
      ? 'Give the trial thumb — spare or humiliate — before leaving the sand.'
      : 'Give the thumb — spare, slay or humiliate — before leaving the sand.';
  const crowdDemandPayoutView =
    crowdDemand && terminalPhase
      ? crowdDemandPayout(crowdDemand, crowdDemandView?.met ?? false)
      : null;
  const career = isArenaBout ? normalizeArenaRecord(campaign.arenaRecord) : null;
  const careerTitle = career ? arenaTitle(career) : '';
  const careerBouts = career ? recentBouts(career, 3) : [];
  const careerMilestone = career ? nextArenaMilestone(career) : null;
  const boutLabel = (label: string): string =>
    Object.prototype.hasOwnProperty.call(BOUT_TITLES, label)
      ? BOUT_TITLES[label as keyof typeof BOUT_TITLES]
      : 'Gladiator Games';
  const crowdDemandResult =
    crowdDemand && crowdDemandView && crowdDemandPayoutView ? (
      <div
        data-testid="crowd-demand-result"
        data-met={crowdDemandView.met}
        data-bonus={crowdDemandPayoutView.dinarii}
        className={`font-mono-num text-[10px] ${
          crowdDemandView.met ? 'text-[#7CE0C9]' : 'text-[#F08E8E]'
        }`}
      >
        Crowd demand {crowdDemandView.met ? 'MET' : 'FAILED'} —{' '}
        {crowdDemandView.met
          ? `+${crowdDemandPayoutView.dinarii} DA, +${crowdDemandPayoutView.fervor} fervor, +${crowdDemandPayoutView.fame} fame`
          : `no coin; the mob is bored (+${crowdDemandPayoutView.boredom})`}
      </div>
    ) : null;
  useEffect(() => {
    if (!combat.spectacle) return;
    if (prefersReducedMotion()) {
      setSpectacleIntro(false);
      return;
    }
    setSpectacleIntro(true);
    const timer = window.setTimeout(() => setSpectacleIntro(false), 1200);
    return () => window.clearTimeout(timer);
  }, [combat.spectacle]);
  // Wave 11 — Focus on the Sand: when the briefing is folded away, bring the
  // show root back to the top after layout so the header, rail, momentum strip
  // and stage fill the first screen. Reduced motion jumps instead of animating.
  useEffect(() => {
    if (!focusMode || !hasArenaShow) return;
    const raf = window.requestAnimationFrame(() => {
      arenaRootRef.current?.scrollTo({
        top: 0,
        behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      });
    });
    return () => window.cancelAnimationFrame(raf);
  }, [focusMode, hasArenaShow]);

  // Full-screen battles: request the native fullscreen for the arena root,
  // but arm the fixed CSS theatre immediately. A refused request (sandboxed
  // iframe, kiosk policy, headless test) therefore still yields an edge-to-
  // edge battle. Entering fullscreen also folds the nonessential HUD; leaving
  // restores the HUD depth the player had before.
  const enterBattleFullscreen = () => {
    const root = arenaRootRef.current;
    if (!root) return;
    preFullscreenCleanRef.current = battleClean;
    if (!combat.spectacle) setBattleClean(true);
    setBattleIntelOpen(false);
    setArenaOverlay(null);
    setBattleFullscreen(true);
    try {
      if (typeof root.requestFullscreen === 'function') {
        void root.requestFullscreen().catch(() => {
          /* CSS edge-to-edge theatre remains active without native fullscreen. */
        });
      }
    } catch {
      /* Some embedded browsers expose the API but reject it synchronously. */
    }
  };

  const leaveBattleFullscreen = () => {
    const root = arenaRootRef.current;
    battleFullscreenNativeRef.current = false;
    if (document.fullscreenElement === root && typeof document.exitFullscreen === 'function') {
      void document.exitFullscreen().catch(() => {});
    }
    setBattleFullscreen(false);
    setBattleClean(preFullscreenCleanRef.current);
    setBattleIntelOpen(false);
    setArenaOverlay(null);
  };

  const toggleBattleFullscreen = () => {
    if (battleFullscreen) leaveBattleFullscreen();
    else enterBattleFullscreen();
  };

  // Entering the real-time show from the world's big button lands on the
  // sand, not a briefing. CSS theatre is already active from initial state;
  // the native Fullscreen API is an optional enhancement here (browsers may
  // decline a programmatic request outside the original click).
  useEffect(() => {
    if (!autoTheatre || !combat.arenaShow || autoTheatreBootRef.current) return;
    autoTheatreBootRef.current = true;
    const root = arenaRootRef.current;
    if (!root || typeof root.requestFullscreen !== 'function') return;
    try {
      void root.requestFullscreen().catch(() => {
        /* The fixed, edge-to-edge fight stage remains active without native fullscreen. */
      });
    } catch {
      /* Embedded browsers may expose the API but reject synchronously. */
    }
  }, [autoTheatre, combat.arenaShow]);
  useEffect(() => {
    const onNativeFullscreenChange = () => {
      if (document.fullscreenElement === arenaRootRef.current) {
        battleFullscreenNativeRef.current = true;
        return;
      }
      if (battleFullscreenNativeRef.current) {
        battleFullscreenNativeRef.current = false;
        setBattleFullscreen(false);
        setBattleClean(preFullscreenCleanRef.current);
        setBattleIntelOpen(false);
        setArenaOverlay(null);
      }
    };
    document.addEventListener('fullscreenchange', onNativeFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onNativeFullscreenChange);
  }, []);

  // Escape leaves the battle theatre without bubbling to the campaign shell's
  // pause-menu Escape handler. The capture-phase listener owns this one key.
  useEffect(() => {
    if (!battleFullscreen) return;
    const onEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (arenaOverlay) {
        setArenaOverlay(null);
        return;
      }
      leaveBattleFullscreen();
    };
    window.addEventListener('keydown', onEscape, true);
    return () => window.removeEventListener('keydown', onEscape, true);
  }, [battleFullscreen, arenaOverlay]);

  // W2-A11Y-100 — the verdict sheet is a real keyboard dialog. On open (the
  // terminal auto-open or the Verdict chip) focus lands on its heading; after
  // a slay / humiliation cinematic hides the sheet, it lands there again when
  // the sheet comes back.
  useEffect(() => {
    if (!verdictSheetOpen) return;
    const sheet = verdictSheetRef.current;
    if (!sheet) return;
    const heading = sheet.querySelector<HTMLElement>('[data-verdict-sheet-heading]');
    const target = heading ?? sheet.querySelector<HTMLElement>('button:not([disabled])') ?? sheet;
    target.focus({ preventScroll: true });
  }, [verdictSheetOpen, Boolean(fatalityCine)]);

  // W2-A11Y-100 — Tab and Shift+Tab cycle only through the verdict sheet's
  // live controls (heading → close → enabled thumbs → receipt / conclude),
  // never into the HUD behind the sheet. The capture listener keeps the trap
  // alive even when a just-disabled thumb drops focus to <body>.
  useEffect(() => {
    if (!verdictSheetOpen) return;
    const onTab = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return;
      const sheet = verdictSheetRef.current;
      if (!sheet) return;
      const focusables = Array.from(
        sheet.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter(
        (element) =>
          element.tabIndex >= 0 &&
          element.getClientRects().length > 0 &&
          getComputedStyle(element).visibility !== 'hidden',
      );
      if (focusables.length === 0) {
        event.preventDefault();
        return;
      }
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement as HTMLElement | null;
      const heading = sheet.querySelector<HTMLElement>('[data-verdict-sheet-heading]');
      if (!active || !sheet.contains(active)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
        return;
      }
      if (event.shiftKey && (active === first || active === heading)) {
        event.preventDefault();
        last.focus();
        return;
      }
      if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onTab, true);
    return () => window.removeEventListener('keydown', onTab, true);
  }, [verdictSheetOpen]);

  // W2-A11Y-100 — Escape (handled above) or the close button dismisses the
  // verdict sheet; if that is where focus lived, hand it back to the Verdict
  // chip in the gold header instead of dropping it on <body>. Choosing another
  // header control leaves that control's own focus alone.
  useEffect(() => {
    const previous = previousArenaOverlayRef.current;
    previousArenaOverlayRef.current = arenaOverlay;
    if (previous !== 'verdict' || arenaOverlay === 'verdict') return;
    const active = document.activeElement as HTMLElement | null;
    const sheet = verdictSheetRef.current;
    const focusLost =
      !active ||
      active === document.body ||
      active === document.documentElement ||
      Boolean(sheet && sheet.contains(active));
    if (!focusLost) return;
    const chip = verdictChipRef.current;
    if (chip && chip.isConnected) chip.focus({ preventScroll: true });
  }, [arenaOverlay]);

  // Lock page scroll while the fixed edge-to-edge battle root is up. This is
  // also what makes the CSS fallback feel like a real fullscreen mode.
  useEffect(() => {
    if (!battleFullscreen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [battleFullscreen]);

  useEffect(
    () => () => {
      if (document.fullscreenElement === arenaRootRef.current && typeof document.exitFullscreen === 'function') {
        void document.exitFullscreen().catch(() => {});
      }
    },
    [],
  );

  // Autofocus the real-time show. When a real-time arena show opens
  // (any launch path), bring the 3D stage into view once so the sand — not the
  // pre-show briefing — is what the player sees first. Briefings stay mounted
  // above and scrollable; Focus on the Sand still scrolls the root to the top.
  // Runs once per mounted show; reduced motion jumps instead of animating.
  useEffect(() => {
    if (!hasArenaShow) {
      autoScrolledShowRef.current = false;
      return;
    }
    if (autoScrolledShowRef.current) return;
    autoScrolledShowRef.current = true;
    const raf = window.requestAnimationFrame(() => {
      const stage = arenaStageRef.current;
      if (!stage) return;
      stage.scrollIntoView({
        behavior: prefersReducedMotion() ? 'auto' : 'smooth',
        block: 'center',
      });
    });
    return () => window.cancelAnimationFrame(raf);
  }, [hasArenaShow]);

  const arenaStipulationInfo = combat.arenaStipulation
    ? arenaStipulationById(combat.arenaStipulation)
    : null;

  // Wave 6: the pre-fight wager projected against the final result (pure —
  // `settleArenaWager` still runs once, on conclude). Shown in the spectacle
  // verdict and on the placed ticket so the purse never vanishes from the
  // ceremony just because settlement happens on the conclude click.
  const wagerTerminalView =
    combat.arenaWager && (combat.phase === 'victory' || combat.phase === 'defeat')
      ? projectArenaWagerResult(combat.arenaWager, combat.phase === 'victory', grade ?? null)
      : null;
  const placedWagerQuote = combat.arenaWager
    ? quoteArenaWager(combat.arenaWager.amount, combat.arenaWager.odds)
    : null;
  const wagerResultBlock = (testId: string) =>
    wagerTerminalView ? (
      <div
        data-testid={testId}
        data-kind={wagerTerminalView.kind}
        data-won={wagerTerminalView.won}
        data-stake={wagerTerminalView.stake}
        data-payout={wagerTerminalView.payout}
        data-net={wagerTerminalView.net}
        className={`w-full flex flex-wrap items-center gap-x-2 gap-y-0.5 rounded border px-2 py-1 font-mono-num text-[10px] ${
          wagerTerminalView.won
            ? 'border-[#3DA68F]/60 bg-[#132622]/70 text-[#7CE0C9]'
            : 'border-[#7A3030]/60 bg-[#1F1215]/70 text-[#F08E8E]'
        }`}
      >
        <span className="font-display font-bold uppercase tracking-wider">
          Purse {wagerTerminalView.won ? 'WON' : 'LOST'}
        </span>
        <span className="text-[#C6BAA6]">
          {wagerTerminalView.kind} market · stake {wagerTerminalView.stake} DA · payout{' '}
          {wagerTerminalView.payout} DA · net {signed(wagerTerminalView.net)} DA
        </span>
      </div>
    ) : null;

  const overlayChrome = 'px-2 py-1 rounded border text-[10px] font-mono-num uppercase disabled:opacity-40 disabled:cursor-not-allowed transition-colors';
  // W2-A11Y-100 — the verdict is not a header-only panel any more: its sheet is
  // the outcome container itself (dialog with heading, verdict, thumbs and the
  // conclude action in one box). The other overlays keep this panel.
  const arenaOverlayPanel = arenaTheatre && arenaOverlay && arenaOverlay !== 'verdict' ? (
    <div
      data-testid="arena-overlay-panel"
      data-kind={arenaOverlay}
      data-arena-overlay-panel='true'
      role="dialog"
      aria-modal="false"
      aria-label={arenaOverlay === 'bets' ? 'Bets and live book' : arenaOverlay === 'humiliations' ? 'Humiliations' : arenaOverlay === 'schemes' ? 'Schemes' : 'The verdict'}
      className="fixed z-[1100] right-3 top-[140px] w-[min(460px,calc(100vw-24px))] max-h-[calc(100dvh-152px)] overflow-y-auto rounded-2xl border border-[#5B4830]/70 p-4 text-[#EAE1D0] shadow-[0_18px_70px_rgba(0,0,0,0.5)]"
      style={{ background: 'linear-gradient(160deg, rgba(23,17,16,0.8), rgba(9,8,11,0.9))', backdropFilter: 'blur(16px)' }}
    >
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="font-display text-sm uppercase tracking-[0.25em] text-[#F5DBA0]">
          {arenaOverlay === 'bets' ? 'Bets & the Book' : arenaOverlay === 'humiliations' ? 'Humiliations' : arenaOverlay === 'schemes' ? 'Schemes' : 'The Verdict'}
        </div>
        <button type="button" data-testid="arena-overlay-close" aria-label={'Close overlay'} onClick={() => setArenaOverlay(null)} className="px-2 py-1 rounded border border-[#342C26] text-[#C6BAA6] hover:border-[#6B573C] text-xs">×</button>
      </div>
      {arenaOverlay === 'bets' && (
        <div className="space-y-3">
          {showWagerDock && (
            <div className="space-y-2">
              <div className="font-display text-[11px] font-bold uppercase tracking-wider text-[#F5DBA0]">The Purse and the Odds</div>
              {combat.arenaWager ? (
                <div data-testid="arena-overlay-wager-placed" className="rounded border border-[#5B4830] bg-[#0B0A0C]/60 px-3 py-2 font-mono-num text-[10px] text-[#C6BAA6]">
                  Locked {combat.arenaWager.amount} DA on the {combat.arenaWager.kind} market · return {placedWagerQuote?.payout ?? 0} DA
                </div>
              ) : (
                <div className="space-y-1.5">
                  <div className="flex flex-wrap gap-1.5">
                    <button type="button" data-testid="arena-overlay-wager-win" aria-pressed={wagerKind === 'win'} onClick={() => setWagerKind('win')} className={`${overlayChrome} ${wagerKind === 'win' ? 'border-[#D4A44A] bg-[#2A2114] text-[#F5DBA0]' : 'border-[#342C26] bg-[#121016] text-[#A39887]'}`}>Win {wagerOdds.win.toFixed(2)}:1</button>
                    <button type="button" data-testid="arena-overlay-wager-spectacle" aria-pressed={wagerKind === 'spectacle'} onClick={() => setWagerKind('spectacle')} className={`${overlayChrome} ${wagerKind === 'spectacle' ? 'border-[#E6C7F5] bg-[#241A2A] text-[#E6C7F5]' : 'border-[#342C26] bg-[#121016] text-[#A39887]'}`}>Spectacle {wagerOdds.spectacle.toFixed(2)}:1</button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {WAGER_STAKES.map((stake) => {
                      const blocked = !onPlaceWager ? 'The arena steward has not opened the purse.' : stake > wagerStakeCap ? `This stake is over today's ${wagerStakeCap} DA quarter-purse limit.` : null;
                      const liveOdds = wagerKind === 'win' ? wagerOdds.win : wagerOdds.spectacle;
                      const quote = quoteArenaWager(stake, liveOdds);
                      return (
                        <button key={stake} type="button" data-testid={`arena-overlay-wager-amount-${stake}`} disabled={Boolean(blocked)} title={blocked ?? `Stake ${stake} DA on the ${wagerKind} market — returns ${quote.payout} DA`} onClick={() => onPlaceWager?.(wagerKind, stake)} className={`${overlayChrome} border-[#6B4A22] bg-[#221810] text-[#E0B04E]`}>{stake} DA</button>
                      );
                    })}
                  </div>
                  <p className="font-mono-num text-[9px] text-[#A39887]">{!onPlaceWager ? 'The steward has not opened the purse.' : `Limit ${wagerStakeCap} DA · ${wagerPurse} DA purse`}</p>
                </div>
              )}
            </div>
          )}
          {liveOdds && liveBookOpen && (
            <div className="space-y-2 border-t border-[#2B241E] pt-2">
              <div className="font-display text-[11px] font-bold uppercase tracking-wider text-[#F5DBA0]">The Live Book</div>
              <div className="flex flex-wrap gap-1.5">
                <button type="button" data-testid="arena-overlay-live-house" aria-pressed={liveBookSide === 'house'} onClick={() => setLiveBookSide('house')} className={`${overlayChrome} ${liveBookSide === 'house' ? 'border-[#D4A44A] bg-[#2A2114] text-[#F5DBA0]' : 'border-[#342C26] bg-[#121016] text-[#A39887]'}`}>House {liveOdds.house.toFixed(2)}:1</button>
                <button type="button" data-testid="arena-overlay-live-enemy" aria-pressed={liveBookSide === 'enemy'} onClick={() => setLiveBookSide('enemy')} className={`${overlayChrome} ${liveBookSide === 'enemy' ? 'border-[#B83232] bg-[#241014] text-[#F08E8E]' : 'border-[#342C26] bg-[#121016] text-[#A39887]'}`}>Enemy {liveOdds.enemy.toFixed(2)}:1</button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {ARENA_SHOW_LIVE_BET_STAKES.map((stake) => (<button key={stake} type="button" data-testid={`arena-overlay-live-amount-${stake}`} aria-pressed={liveBookStake === stake} disabled={!liveBookOpen} onClick={() => setLiveBookStake(stake)} className={`${overlayChrome} ${liveBookStake === stake ? 'border-[#D4A44A] bg-[#2A2114] text-[#F5DBA0]' : 'border-[#342C26] bg-[#121016] text-[#A39887]'}`}>{stake} DA</button>))}
              </div>
              <button type="button" data-testid="arena-overlay-live-place" disabled={Boolean(livePlaceBlockedReason)} title={livePlaceBlockedReason ?? `Stake ${liveBookStake} DA at ${liveSideOdds.toFixed(2)}:1 — returns ${liveQuotePayout} DA`} onClick={() => onPlaceArenaShowLiveBet?.(liveBookSide, liveBookStake)} className="px-3 py-1.5 rounded bg-[#D4A44A] text-[#0D0B0E] text-[10px] font-display font-bold uppercase disabled:opacity-40 disabled:cursor-not-allowed">Back the {liveBookSide === 'house' ? 'House' : 'Enemy'} — {liveBookStake} DA</button>
              {livePlaceBlockedReason && <p className="font-mono-num text-[9px] text-[#A39887]">{livePlaceBlockedReason}</p>}
            </div>
          )}
        </div>
      )}
      {arenaOverlay === 'humiliations' && (
        <div className="space-y-3">
          <p className="font-mono-num text-[10px] text-[#A39887]">Dose {spectacleLeadName} or sabotage {spectacleSabotageTargetName} — the mob howls either way.</p>
          {canDoseOnSand ? (
            <div className="flex flex-wrap gap-1.5">
              {(['alcohol', 'soma', 'nectar', 'dust'] as const).map((substance) => {
                const used = spectacleDosesUsed(substance);
                const capped = used >= SPECTACLE_DOSE_CAP;
                return (
                  <button
                    key={substance}
                    type="button"
                    data-testid={`arena-overlay-dose-${substance}`}
                    onClick={() => onSpectacleDose(substance)}
                    disabled={capped}
                    title={
                      capped
                        ? `${substance} dose cap reached this bout (${used}/${SPECTACLE_DOSE_CAP}).`
                        : `Dose ${used + 1} of ${SPECTACLE_DOSE_CAP} for ${spectacleLeadName}.`
                    }
                    className={`${overlayChrome} border-[#3DA68F] bg-[#132622] text-[#7CE0C9] disabled:cursor-not-allowed disabled:opacity-40`}
                  >
                    {substance} · Dose {used}/{SPECTACLE_DOSE_CAP} · {substance === 'alcohol' ? '25 DA' : 'supply'}
                  </button>
                );
              })}
            </div>
          ) : (
            <p data-testid="arena-overlay-dose-gate" className="font-mono-num text-[10px] text-[#A39887]">{ARENA_DOSE_GATE_MESSAGE}</p>
          )}
          <div className="flex flex-wrap gap-1.5">
            {(['chemical', 'alcohol', 'comfort'] as const).map((method) => (<button key={method} type="button" data-testid={`arena-overlay-sabotage-${method}`} onClick={() => onSpectacleSabotage(method)} className={`${overlayChrome} border-[#7A3030] bg-[#1F1215] text-[#F08E8E]`}>{method} · {method === 'comfort' ? '150 DA' : '120 DA'}</button>))}
          </div>
          {(() => {
            // t40/t43/t41/t84 — the Humiliations clothes-rip. Every living
            // slave_* wearer (one GLB: BODY_<id> + RAG_<id>) gets exactly one
            // button, keyed by the unit on the sand; the engine keeps the
            // once-per-unit guard (spectacleRippedUnitIds).
            const wearers = spectacleRipWearers(combat);
            const settled = combat.phase === 'victory' || combat.phase === 'defeat';
            return (
              <div className="flex flex-wrap gap-1.5">
                {wearers.map((wearer) => {
                  const done = Boolean(combat.spectacleRippedUnitIds?.includes(wearer.unitId));
                  const why = !onSpectacleRipClothes
                    ? 'The sands await an imperial order.'
                    : done
                      ? `${wearer.name} already fights bare — there is nothing left to tear.`
                      : settled
                        ? 'The sand has already settled.'
                        : null;
                  return (
                    <button
                      key={wearer.unitId}
                      type="button"
                      data-testid={`arena-overlay-rip-${wearer.unitId}`}
                      data-rip-model={wearer.modelId}
                      disabled={Boolean(why)}
                      title={why ?? 'The mob tears her gown away — she fights bare before the tiers.'}
                      data-action-label="Mob Rip"
                      onClick={() => {
                        if (!done) fireClothesRip(wearer.unitId);
                        onSpectacleRipClothes?.(wearer.unitId);
                      }}
                      className={`${overlayChrome} border-[#7A5C8F] bg-[#1D1522] text-[#E6C7F5] disabled:cursor-not-allowed disabled:opacity-40`}
                    >
                      Mob Rip
                    </button>
                  );
                })}
              </div>
            );
          })()}
        </div>
      )}
      {arenaOverlay === 'schemes' && (
        <div className="space-y-3">
          <div className="space-y-1.5">
            <div className="font-display text-[11px] font-bold uppercase tracking-wider text-[#F5DBA0]">Fight Plan</div>
            {fightPlanSealed && <p className="font-mono-num text-[9px] text-[#C89B54]">Sealed — the first fall has spoken.</p>}
            <div className="grid gap-1.5 sm:grid-cols-2">
              {ARENA_SHOW_PLANS.map((plan) => { const active = plan.id === arenaShowPlan; return (<button key={plan.id} type="button" data-testid={`arena-overlay-plan-${plan.id}`} aria-pressed={active} disabled={fightPlanSealed} title={fightPlanSealed ? 'Sealed after the first fall.' : `${plan.label} — ${plan.effectLine}`} onClick={() => { if (!fightPlanSealed) onSetArenaShowPlan?.(plan.id); }} className={`rounded border px-2 py-1.5 text-left text-[10px] disabled:cursor-not-allowed disabled:opacity-60 ${active ? 'border-[#D4A44A] bg-[#261E16] text-[#F5DBA0]' : 'border-[#342C26] bg-[#121016] text-[#A39887]'}`}>{plan.label}</button>); })}
            </div>
          </div>
          <div className="space-y-1.5 border-t border-[#2B241E] pt-2">
            <div className="font-display text-[11px] font-bold uppercase tracking-wider text-[#F5DBA0]">Shape the Show</div>
            <div className="flex flex-wrap gap-1.5">
              {SPECTACLE_BEASTS.map((beast) => { const cost = SPECTACLE_INTERVENTION_COSTS[`unleash_${beast}`]; const blocked = !onSpectacleUnleashBeast ? 'The sands await an imperial order.' : (beastAvailability.reason ?? (campaign.dinarii < cost ? `Loosing a ${beast} costs ${cost} DA.` : null)); return (<button key={beast} type="button" data-testid={`arena-overlay-unleash-${beast}`} disabled={Boolean(blocked)} title={blocked ?? `Loose a ${beast} for ${cost} DA — +3 Suspicion, −4 Ethics`} onClick={() => onSpectacleUnleashBeast?.(beast)} className={`${overlayChrome} border-[#6B4A22] bg-[#221810] text-[#E0B04E]`}>unleash {beast} · {cost} DA</button>); })}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(['laurels', 'chant'] as const).map((kind) => { const cost = kind === 'laurels' ? SPECTACLE_INTERVENTION_COSTS.mob_laurels : SPECTACLE_INTERVENTION_COSTS.mob_chant; const bought = spectacleMobBought(combat, kind); const blocked = !onSpectacleBuyMob ? 'The sands await an imperial order.' : bought ? (kind === 'laurels' ? 'The mob has already been wined this bout.' : 'The mob has already chanted for the house this bout.') : (mobAvailability.reason ?? (campaign.dinarii < cost ? `The mob costs ${cost} DA.` : null)); return (<button key={kind} type="button" data-testid={`arena-overlay-mob-${kind}`} disabled={Boolean(blocked)} title={blocked ?? (kind === 'laurels' ? 'Scatter laurels for the house' : 'The mob chants for the house')} onClick={() => onSpectacleBuyMob?.(kind)} className={`${overlayChrome} border-[#3DA68F] bg-[#102220] text-[#7CE0C9]`}>mob {kind} · {cost} DA</button>); })}
            </div>
          </div>
        </div>
      )}
    </div>
  ) : null;

  // W2-ONB-99-01 — every arena show (and the trial) ends with the verdict
  // sheet in front of the sovereign, not hidden behind a notification button.
  // Open once at terminal for victory or defeat; closing it by hand stays
  // closed (the Verdict chip in the gold header reopens it).
  useEffect(() => {
    if (!hasArenaShow || !arenaShow?.finished) return;
    if (combat.phase !== 'victory' && combat.phase !== 'defeat') return;
    const key = `${loadEpoch}:${combat.missionType}:${combat.phase}`;
    if (trialVerdictAutoOpenedRef.current === key) return;
    trialVerdictAutoOpenedRef.current = key;
    setArenaOverlay('verdict');
  }, [hasArenaShow, arenaShow?.finished, combat.missionType, combat.phase, loadEpoch]);

  // Short/narrow watch screens: the whole show scrolls (the stage keeps a
  // usable floor), so the wager, interventions, verdict and conclude CTA are
  // always reachable. Safe-area insets keep the bill clear of notches and home
  // indicators; `dvh` tracks a moving browser chrome.
  // W2-VERDICT-SAFE-FRAME-01 — the strike poster lives in a measured top band
  // (VERDICT_POSTER.bandShare). Its duel line is wrapped/shrunk here so a long
  // heir name is set in full without running off the viewport.
  const verdictDuelVerb = fatalityCine?.kind === 'humiliation' ? 'humbles' : 'executes';
  const verdictDuelLayout = fatalityCine?.stage === 'strike'
    ? layoutVerdictDuel(fatalityCine.attackerName, verdictDuelVerb, fatalityCine.victimName, {
        maxWidthPx:
          Math.max(240, (typeof window === 'undefined' ? 1440 : window.innerWidth) * (1 - 2 * VERDICT_POSTER.sideMarginShare)),
        maxFontPx: Math.min((typeof window === 'undefined' ? 900 : window.innerHeight) * 0.024, 24),
        minFontPx: 11,
        maxLines: 2,
      })
    : null;
  const renderVerdictDuel = (testId: string, verbClass: string) => {
    if (!verdictDuelLayout) return null;
    return (
      <div
        data-testid={testId}
        className="font-display uppercase tracking-[0.16em] text-[#F5DBA0] drop-shadow-[0_4px_14px_rgba(0,0,0,.95)]"
        style={{ fontSize: `${verdictDuelLayout.fontSizePx}px`, lineHeight: 1.2 }}
      >
        {verdictDuelLayout.lines.map((line, lineIndex) => (
          <span key={lineIndex} style={{ display: 'block' }}>
            {line.split(new RegExp(`(${verdictDuelVerb})`, 'i')).map((part, partIndex) =>
              part.toLowerCase() === verdictDuelVerb ? (
                <span key={partIndex} className={verbClass}>{part}</span>
              ) : (
                <span key={partIndex}>{part}</span>
              ),
            )}
            {' '}
          </span>
        ))}
      </div>
    );
  };

  return (
    <div
      ref={arenaRootRef}
      data-testid="combat-arena-3d"
      data-mission-type={combat.missionType}
      data-combat-phase={combat.phase}
      data-combat-turn={combat.turn}
      data-grid-tiles={combat.tiles.length}
      data-arena-show={arenaShow ? 'live' : 'none'}
      data-arena-elapsed={Math.round(arenaShow?.elapsedMs ?? 0)}
      data-battle-fullscreen={battleFullscreen ? 'true' : 'false'}
      data-battle-clean={battleClean ? 'true' : 'false'}
      data-battle-intel={battleIntelOpen ? 'open' : 'closed'}
      data-arena-theatre={arenaTheatre ? 'true' : 'false'}
      data-arena-trial={isArenaTrial ? 'true' : 'false'}
      data-arena-trial-coach={trialCoachOpen ? 'available' : isArenaTrial && arenaShowLive && (arenaShow?.liveBets.length ?? 0) > 0 ? 'placed' : 'none'}
      data-arena-berserk={berserkHeirUnit ? 'true' : 'false'}
      data-arena-overlay={arenaOverlay ?? 'none'}
      data-arena-cinematic={fatalityCine ? 'true' : 'false'}
      data-arena-fatality={fatalityCine?.kind === 'fatality' ? fatalityCine.stage : 'none'}
      data-arena-humiliation={fatalityCine?.kind === 'humiliation' ? fatalityCine.stage : 'none'}
      data-arena-humiliation-props={fatalityCine?.propIds?.join(',') ?? ''}
      data-arena-humiliation-crowd={fatalityCine?.crowdLine ?? ''}
      data-arena-verdict-reaction={fatalityCine?.reaction ?? 'none'}
      data-arena-fatality-attacker={fatalityCine?.attackerName ?? ''}
      data-arena-fatality-victim={fatalityCine?.victimName ?? ''}
      data-arena-fatality-style={fatalityCine?.style ?? 'none'}
      data-arena-fatality-move={fatalityCine?.moveName ?? ''}
      onPointerDownCapture={() => {
        // A focus event that follows this pointer press is pointer-originated
        // (not keyboard Tab): don't let it pin an inspect-first target.
        pointerFocusRef.current = true;
        window.setTimeout(() => {
          pointerFocusRef.current = false;
        }, 0);
      }}
      role={combat.spectacle ? 'dialog' : undefined}
      aria-modal={combat.spectacle ? true : undefined}
      className={
        combat.spectacle
          ? 'fixed inset-0 z-[70] flex h-[100dvh] max-h-[100dvh] flex-col overflow-y-auto overflow-x-hidden overscroll-y-contain bg-[#05060a]/96 select-none' +
            (arenaShow && focusMode ? ' arena-focus-mode' : '')
          : 'space-y-3 select-none'
      }
      style={
        combat.spectacle
          ? {
              paddingTop: 'env(safe-area-inset-top)',
              paddingBottom: 'env(safe-area-inset-bottom)',
              paddingLeft: 'env(safe-area-inset-left)',
              paddingRight: 'env(safe-area-inset-right)',
            }
          : undefined
      }
    >
      {/* Wave 11 — Focus on the Sand: hide only the pre-stage briefing testids
          while the root carries the arena-focus-mode class (arenaShow only).
          The panels stay mounted and the rail, momentum strip, stage, sticky
          header, camera bar and conclusion flow are never hidden. */}
      <style>{`
        .arena-focus-mode [data-testid='arena-stipulation-banner'],
        .arena-focus-mode [data-testid='arena-rival-banner'],
        .arena-focus-mode [data-testid='arena-verdict'],
        .arena-focus-mode [data-testid='arena-fight-plan'],
        .arena-focus-mode [data-testid='arena-wager'],
        .arena-focus-mode [data-testid='arena-live-book'],
        .arena-focus-mode [data-testid='champion-court-banner'],
        .arena-focus-mode [data-testid='crowd-demand'],
        .arena-focus-mode [data-testid='arena-career'],
        .arena-focus-mode [data-testid='combat-combo-banner'],
        /* Wave 23 — once the briefing is folded away, the in-stage broadcast
           chrome folds too: card bill, live crowd meter and Barker's Box stay
           mounted but leave the sand clean. The Crowd Surge pill, fighter rail,
           momentum strip, camera bar and toggles stay visible. */
        .arena-focus-mode [data-testid='arena-stage-bill'],
        .arena-focus-mode [data-testid='crowd-meter'],
        .arena-focus-mode [data-testid='barker-box'] {
          display: none !important;
        }
      `}</style>
      {/* Battle viewing controls: the legacy focus stylesheet above stays isolated for its exact doc-parity assertions. This second scoped sheet owns the opt-in clean field and edge-to-edge theatre. */}
      <style>{`
        /* Clean field — fold nonessential briefing, advice, hostile-card and
           chronicle chrome. Everything stays mounted; the Intel button exposes
           it again and the radar stays visible because it is a control, not prose. */
        [data-testid='combat-arena-3d'][data-battle-clean='true'][data-battle-intel='closed'] [data-battle-quiet='true'],
        [data-testid='combat-arena-3d'][data-battle-clean='true'][data-battle-intel='closed'] :is(
          [data-testid='arena-stipulation-banner'],
          [data-testid='arena-rival-banner'],
          [data-testid='arena-verdict'],
          [data-testid='arena-fight-plan'],
          [data-testid='arena-wager'],
          [data-testid='arena-live-book'],
          [data-testid='champion-court-banner'],
          [data-testid='crowd-demand'],
          [data-testid='arena-career'],
          [data-testid='arena-envoys'],
          [data-testid='combat-combo-banner'],
          [data-testid='arena-imperator-favor'],
          [data-testid='arena-momentum']
        ) {
          display: none !important;
        }
        @media (min-width: 1024px) {
          [data-testid='combat-arena-3d'][data-battle-clean='true'] [data-battle-layout='true'] {
            display: flex; align-items: flex-start; gap: 16px;
          }
          [data-testid='combat-arena-3d'][data-battle-clean='true'] [data-battle-layout='true'] > :first-child {
            flex: 1 1 0%; min-width: 0;
          }
          [data-testid='combat-arena-3d'][data-battle-clean='true'] [data-battle-layout='true'] > aside {
            flex: 0 0 280px; width: 280px;
          }
          [data-testid='combat-arena-3d'][data-battle-clean='true'][data-battle-intel='open'] [data-battle-layout='true'] > aside {
            flex-basis: 350px; width: 350px;
          }
        }
        [data-testid='combat-arena-3d'][data-battle-clean='true'] [data-testid='arena-stage'] {
          height: clamp(360px, 54vh, 680px);
        }
        /* Edge-to-edge battle theatre. The root is removed from page flow even
           when the native Fullscreen API is unavailable. */
        [data-testid='combat-arena-3d'][data-battle-fullscreen='true'] {
          position: fixed !important;
          inset: 0 !important;
          z-index: 1000 !important;
          width: 100vw !important;
          height: 100dvh !important;
          max-height: 100dvh !important;
          overflow-y: auto !important;
          overflow-x: hidden !important;
          overscroll-behavior: contain;
          background: #05060a !important;
          border: 0 !important;
          border-radius: 0 !important;
          box-sizing: border-box;
          padding: max(8px, env(safe-area-inset-top)) max(12px, env(safe-area-inset-right)) max(8px, env(safe-area-inset-bottom)) max(12px, env(safe-area-inset-left)) !important;
        }
        [data-testid='combat-arena-3d'][data-battle-fullscreen='true'] > * {
          width: 100%; max-width: 1800px; margin-left: auto; margin-right: auto;
        }
        [data-testid='combat-arena-3d'][data-battle-fullscreen='true'] [data-testid='arena-stage'] {
          height: clamp(360px, 55vh, 760px);
        }
      `}</style>
      {/* Real-time show theatre. The world's Enter the Real-Time Show lands here:
          the sand is the screen, with the fighter rail and camera bar; the full
          wager/intervention console is one Arena HUD click away. The legacy
          focus stylesheet above stays isolated for its doc-parity assertions. */}
      <style>{`
        [data-testid='combat-arena-3d'][data-arena-theatre='true'] { padding: 0 !important; }
        [data-testid='combat-arena-3d'][data-arena-theatre='true'][data-battle-intel='closed'] { overflow: hidden !important; }
        [data-testid='combat-arena-3d'][data-arena-theatre='true'][data-battle-intel='closed'] > :not(style):not([data-arena-theatre-header='true']):not([data-battle-layout='true']):not([data-arena-overlay-panel='true']):not([data-testid='arena-fatality-overlay']) { display: none !important; }
        [data-testid='combat-arena-3d'][data-arena-theatre='true'][data-battle-intel='closed'] [data-arena-theatre-hud='true'],
        [data-testid='combat-arena-3d'][data-arena-theatre='true'][data-battle-intel='closed'] [data-arena-theatre-controls='true'],
        [data-testid='combat-arena-3d'][data-arena-theatre='true'][data-battle-intel='closed'] [data-testid='arena-imperator-favor'],
        [data-testid='combat-arena-3d'][data-arena-theatre='true'][data-battle-intel='closed'] [data-testid='arena-momentum'],
        [data-testid='combat-arena-3d'][data-arena-theatre='true'][data-battle-intel='closed'] [data-testid='arena-stage-bill'],
        [data-testid='combat-arena-3d'][data-arena-theatre='true'][data-battle-intel='closed'] [data-testid='crowd-meter'],
        [data-testid='combat-arena-3d'][data-arena-theatre='true'][data-battle-intel='closed'] [data-testid='barker-box'],
        [data-testid='combat-arena-3d'][data-arena-theatre='true'][data-battle-intel='closed'] [data-testid='imperial-inset'],
        [data-testid='combat-arena-3d'][data-arena-theatre='true'][data-battle-intel='closed'] [data-testid='arena-focus-toggle'] { display: none !important; }
        [data-testid='combat-arena-3d'][data-arena-theatre='true'][data-battle-intel='closed'] [data-battle-layout='true'] {
          display: flex !important; flex: 1 1 0%; flex-direction: column; min-height: 0; gap: 8px; padding: 0 12px 10px;
        }
        [data-testid='combat-arena-3d'][data-arena-theatre='true'][data-battle-intel='closed'] [data-battle-layout='true'] > :first-child {
          display: flex; flex: 1 1 0%; flex-direction: column; gap: 8px; width: 100%; min-height: 0;
        }
        [data-testid='combat-arena-3d'][data-arena-theatre='true'][data-battle-intel='closed'] [data-testid='arena-stage'] {
          flex: 1 1 0%; height: auto !important; min-height: 0 !important;
        }
        [data-testid='combat-arena-3d'][data-arena-theatre='true'] [data-arena-overlay-panel='true'] { width: min(460px, calc(100vw - 24px)) !important; max-width: none !important; margin: 0 !important; left: auto !important; }
        [data-testid='combat-arena-3d'][data-arena-theatre='true'][data-battle-intel='closed'] [data-testid='finisher-letterbox'] { display: none !important; }
        [data-testid='combat-arena-3d'][data-arena-theatre='true'][data-battle-intel='closed']:not([data-arena-overlay='verdict']) [data-arena-theatre-outcome='true'] { display: none !important; }
        [data-testid='combat-arena-3d'][data-arena-theatre='true'][data-battle-intel='closed'][data-arena-overlay='verdict'] [data-arena-theatre-outcome='true'] {
          position: fixed !important; right: 16px; top: 140px; width: min(460px, calc(100vw - 24px)); max-height: calc(100dvh - 152px); overflow-y: auto !important;
          z-index: 1100 !important; display: block !important; padding: 12px 14px !important; border: 1px solid #5B4830; border-radius: 14px;
          background: linear-gradient(160deg, rgba(23, 17, 16, 0.8), rgba(9, 8, 11, 0.9)); box-shadow: 0 18px 70px rgba(0, 0, 0, 0.5); backdrop-filter: blur(16px);
        }
        [data-testid='combat-arena-3d'][data-arena-theatre='true'][data-battle-intel='closed'][data-arena-overlay='verdict'] [data-arena-theatre-outcome='true'] [data-testid='spectacle-verdict'] {
          width: 100%; max-width: none !important; background: transparent !important; border: 0 !important;
        }
        [data-testid='combat-arena-3d'][data-arena-theatre='true'][data-battle-intel='closed'][data-arena-overlay='verdict'] [data-arena-theatre-outcome='true'] > [data-arena-theatre-actions='true'] {
          display: flex; flex-direction: column; align-items: center; gap: 8px;
        }
        /* Slay Fatality theatre — keep the sand edge to edge: no black bands or
           opaque cards. Only the stage and the typographic overlay remain. */
        [data-testid='combat-arena-3d'][data-arena-cinematic='true'] { overflow: hidden !important; padding: 0 !important; }
        [data-testid='combat-arena-3d'][data-arena-cinematic='true'] > :not(style):not([data-battle-layout='true']):not([data-testid='arena-fatality-overlay']) { display: none !important; }
        [data-testid='combat-arena-3d'][data-arena-cinematic='true'] [data-arena-theatre-header='true'],
        [data-testid='combat-arena-3d'][data-arena-cinematic='true'] [data-testid='arena-fighter-rail'],
        [data-testid='combat-arena-3d'][data-arena-cinematic='true'] [data-arena-theatre-outcome='true'],
        [data-testid='combat-arena-3d'][data-arena-cinematic='true'] [data-arena-overlay-panel='true'],
        [data-testid='combat-arena-3d'][data-arena-cinematic='true'] [data-arena-theatre-hud='true'],
        [data-testid='combat-arena-3d'][data-arena-cinematic='true'] [data-arena-theatre-controls='true'],
        [data-testid='combat-arena-3d'][data-arena-cinematic='true'] [data-testid='arena-imperator-favor'],
        [data-testid='combat-arena-3d'][data-arena-cinematic='true'] [data-testid='arena-momentum'],
        [data-testid='combat-arena-3d'][data-arena-cinematic='true'] [data-testid='arena-stage-bill'],
        [data-testid='combat-arena-3d'][data-arena-cinematic='true'] [data-testid='crowd-meter'],
        [data-testid='combat-arena-3d'][data-arena-cinematic='true'] [data-testid='barker-box'],
        [data-testid='combat-arena-3d'][data-arena-cinematic='true'] [data-testid='imperial-inset'],
        [data-testid='combat-arena-3d'][data-arena-cinematic='true'] [data-testid='finisher-letterbox'] { display: none !important; }
        [data-testid='combat-arena-3d'][data-arena-cinematic='true'] [data-battle-layout='true'] { display: flex !important; flex: 1 1 0%; flex-direction: column; min-height: 0; gap: 0; padding: 0 12px 10px; }
        [data-testid='combat-arena-3d'][data-arena-cinematic='true'] [data-battle-layout='true'] > :first-child { display: flex; flex: 1 1 0%; flex-direction: column; gap: 8px; width: 100%; min-height: 0; }
        [data-testid='combat-arena-3d'][data-arena-cinematic='true'] [data-testid='arena-stage'] { flex: 1 1 0%; height: auto !important; min-height: 0 !important; }
        @keyframes lex-fatality-slam {
          0% { opacity: 0; transform: scale(1.55) skewX(-5deg); filter: blur(7px); }
          16% { opacity: 1; transform: scale(0.96) skewX(-5deg); filter: blur(0); }
          26% { transform: scale(1.02) skewX(-5deg); }
          78% { opacity: 1; transform: scale(1) skewX(-5deg); }
          100% { opacity: 0; transform: scale(1.05) skewX(-5deg); }
        }
        @keyframes lex-fatality-wind {
          0% { opacity: 0; letter-spacing: 0.4em; transform: translateY(10px); }
          25% { opacity: 1; letter-spacing: 0.82em; transform: translateY(0); }
          100% { opacity: 0.92; letter-spacing: 0.95em; }
        }
        @keyframes lex-fatality-flare {
          0% { opacity: 0; transform: scaleX(0.1); }
          18% { opacity: 1; transform: scaleX(1); }
          100% { opacity: 0; transform: scaleX(1.15); }
        }
        [data-testid='arena-fatality-word'] { animation: lex-fatality-slam 1.95s cubic-bezier(0.16, 0.9, 0.25, 1) both; }
        [data-testid='arena-fatality-windup'] { animation: lex-fatality-wind 0.62s ease-out both; }
        [data-testid='arena-fatality-flare'] { animation: lex-fatality-flare 0.75s ease-out both; }
        @keyframes lex-humiliation-slam {
          0% { opacity: 0; transform: scale(1.55) rotate(-4deg); filter: blur(7px); }
          14% { opacity: 1; transform: scale(0.95) rotate(-4deg); filter: blur(0); }
          25% { transform: scale(1.035) rotate(-4deg); }
          37% { transform: scale(0.99) rotate(-4deg); }
          74% { opacity: 1; transform: scale(1.015) rotate(-4deg); }
          100% { opacity: 0; transform: scale(1.05) rotate(-4deg); }
        }
        [data-testid='arena-humiliation-word'] { animation: lex-humiliation-slam 1.95s cubic-bezier(0.16, 0.9, 0.25, 1) both; }
        [data-testid='arena-humiliation-windup'] { animation: lex-fatality-wind 0.62s ease-out both; }
        [data-testid='arena-humiliation-flare'] { animation: lex-fatality-flare 0.75s ease-out both; }
        @media (prefers-reduced-motion: reduce) {
          [data-testid='arena-fatality-word'], [data-testid='arena-fatality-windup'], [data-testid='arena-fatality-flare'], [data-testid='arena-humiliation-word'], [data-testid='arena-humiliation-windup'], [data-testid='arena-humiliation-flare'] { animation: none !important; }
        }
      `}</style>
      {fatalityCine && (
        <div
          data-testid="arena-fatality-overlay"
          data-kind={fatalityCine.kind}
          data-stage={fatalityCine.stage}
          aria-live="assertive"
          className="pointer-events-none fixed inset-0 z-[1300] overflow-hidden"
          style={{ background: `radial-gradient(ellipse at center, transparent 44%, ${fatalityCine.kind === 'humiliation' ? 'rgba(34, 8, 34, 0.5)' : 'rgba(20, 4, 4, 0.56)'} 100%)` }}
        >
          {fatalityCine.stage === 'wind-up' ? (
            <div data-testid={fatalityCine.kind === 'humiliation' ? 'arena-humiliation-windup' : 'arena-fatality-windup'} className="absolute inset-x-0 top-[8vh] flex flex-col items-center gap-2 text-center">
              <span className={`font-mono-num text-[11px] uppercase tracking-[0.55em] ${fatalityCine.kind === 'humiliation' ? 'text-[#FFB3D6]' : 'text-[#E0B04E]'}`}>
                {fatalityCine.kind === 'humiliation' ? 'The thumbs turn to mockery' : 'The thumbs turn down'}
              </span>
              <span className="font-display text-[clamp(20px,3vw,42px)] uppercase tracking-[0.18em] text-[#F5DBA0] drop-shadow-[0_4px_18px_rgba(0,0,0,.8)]">
                  {fatalityCine.windup}
              </span>
            </div>
          ) : (
            <div
              data-testid="arena-verdict-poster"
              data-band-share={VERDICT_POSTER.bandShare[fatalityCine.kind]}
              className="absolute inset-x-0 top-0 flex flex-col items-center justify-start text-center"
              style={{
                height: `${(VERDICT_POSTER.bandShare[fatalityCine.kind] * 100).toFixed(1)}vh`,
                paddingTop: '1.1vh',
                gap: '0.5vh',
                boxSizing: 'border-box',
              }}
            >
              <div data-testid={fatalityCine.kind === 'humiliation' ? 'arena-humiliation-flare' : 'arena-fatality-flare'} className={`h-[2px] w-[min(760px,74vw)] shrink-0 origin-center bg-gradient-to-r from-transparent ${fatalityCine.kind === 'humiliation' ? 'via-[#FFB3D6] shadow-[0_0_28px_rgba(255,139,209,0.9)]' : 'via-[#F1C36A] shadow-[0_0_28px_rgba(255,183,73,0.9)]'} to-transparent`}></div>
              <div data-testid="arena-fatality-move" data-cine-kind={fatalityCine.kind} className={`font-display uppercase tracking-[0.3em] drop-shadow-[0_3px_12px_rgba(0,0,0,.95)] ${fatalityCine.kind === 'humiliation' ? 'text-[#FFD0E6]' : 'text-[#F3C36B]'}`} style={{ fontSize: 'min(2.4vh, 27px)', lineHeight: 1.15 }}>
                {fatalityCine.moveName}
              </div>
              <div
                data-testid={fatalityCine.kind === 'humiliation' ? 'arena-humiliation-word' : 'arena-fatality-word'}
                className="font-display pb-1 font-black uppercase leading-[0.88] tracking-[0.02em]"
                style={{
                  // Wave-97 repair (V97-01): the death word is now the 4-letter MORS, which
                  // the old 13.2vh cap painted at only 397×111 px on a 1440×900 frame. The
                  // short word gets a length-aware cap (19vh → ~171 px → ~571×155 px at the
                  // same frame) and still fills the reserved 26.6vh poster band; the
                  // 11-letter HUMILIATION keeps its own, smaller cap untouched.
                  fontSize: fatalityCine.kind === 'humiliation' ? 'min(9.6vw, 11vh, 156px)' : 'min(22vw, 19vh, 280px)',
                  lineHeight: 0.88,
                  backgroundImage: fatalityCine.kind === 'humiliation' ? 'linear-gradient(180deg, #FFF6E6 0%, #FFE29A 30%, #FF9BD1 68%, #B44BD6 100%)' : 'linear-gradient(180deg, #FFF4CF 0%, #F0C35C 42%, #D06232 70%, #8E2022 100%)',
                  WebkitBackgroundClip: 'text',
                  backgroundClip: 'text',
                  color: 'transparent',
                  WebkitTextFillColor: 'transparent',
                  filter: fatalityCine.kind === 'humiliation' ? 'drop-shadow(0 0 32px rgba(255,130,210,0.8)) drop-shadow(0 6px 0 rgba(40,8,46,0.95))' : 'drop-shadow(0 0 32px rgba(255,113,46,0.8)) drop-shadow(0 6px 0 rgba(40,8,6,0.95))',
                }}
              >
                {fatalityCine.kind === 'humiliation' ? 'HUMILIATION' : 'MORS'}
              </div>
              {fatalityCine.kind === 'humiliation' ? (
                <div className="flex flex-col items-center" style={{ gap: '0.4vh' }}>
                  <div data-testid="arena-humiliation-props" className="font-display uppercase tracking-[0.14em] text-[#FFE6A8] drop-shadow-[0_4px_14px_rgba(0,0,0,.95)]" style={{ fontSize: 'min(2.2vw, 2.5vh, 30px)', lineHeight: 1.15 }}>
                    {fatalityCine.propLabel}
                  </div>
                  {renderVerdictDuel('arena-humiliation-duel', 'text-[#FF9BD1]')}
                  <div data-testid="arena-humiliation-crowd" className="font-mono-num italic text-[#FFB3D6] drop-shadow-[0_3px_10px_rgba(0,0,0,.95)]" style={{ fontSize: 'min(1.4vw, 2vh, 19px)', lineHeight: 1.2 }}>
                    The crowd roars with laughter — “{fatalityCine.crowdLine}”
                  </div>
                </div>
              ) : (
                renderVerdictDuel('arena-fatality-duel', 'text-[#E9875B]')
              )}
            </div>
          )}
        </div>
      )}
      {showSpectacleHeader && (
        /* --- Spectacle header: a show bill, not a battlefield bar --- */
        <div data-arena-theatre-header='true' className="sticky top-0 z-30 flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[#3B322B] bg-[#05060a]/95 px-5 py-2.5 backdrop-blur-sm">
          <div>
            <h2 className="font-display text-lg text-[#F5DBA0]">{showHeading}</h2>
            <p className="font-mono-num text-[10px] uppercase tracking-wider text-[#3EE8D2]">
              {isArenaTrial
                ? `${spectacleImperatorPresent ? 'IMPERATOR PRESENT' : 'IMPERATOR ABSENT'} · NONLETHAL TRIAL · NO PURSE · NO XP`
                : `${spectacleImperatorPresent ? 'IMPERATOR PRESENT' : 'IMPERATOR ABSENT'} · PURSE ${showPurse} DA · LETHAL CARD`}
            </p>
          </div>
          {/* W2-PSY-98A — the clean theatre hides the crowd meter, the card
              bill and the Barker's Box while the Intel drawer is closed, so
              the two pressures that decide the thumb (the tiers' live chant
              and the staged patron's ask) travel with the header instead.
              Same pure sources as the meter and the bill; gone once the
              thumb is recorded or the drawer exposes the full console. */}
          {arenaTheatre && !battleIntelOpen && (verdictPreviews.humiliate.chant || patronAsk) && (
            <div className="flex min-w-0 flex-1 flex-col items-start gap-0.5 font-mono-num text-[10px] leading-tight">
              {!terminalPhase && !verdictGiven && verdictPreviews.humiliate.chant && (
                <span
                  data-testid="arena-theatre-chant-forecast"
                  data-chant={verdictPreviews.humiliate.chant}
                  className="italic text-[#B9A98F]"
                >
                  {VERDICT_CHANT_LINES[verdictPreviews.humiliate.chant]}
                </span>
              )}
              {patronAsk && (
                <span
                  data-testid="arena-theatre-patron-ask"
                  data-request-id={patronAsk.requestId}
                  className="text-[#E0B04E]"
                >
                  Patron {patronAsk.patronName}: {patronAsk.conditionLine}
                </span>
              )}
            </div>
          )}
          {isArenaTrial && (
            <div className="flex flex-wrap items-center gap-1.5" data-testid="arena-trial-controls">
              {trialCoachOpen && onPlaceArenaShowLiveBet && (
                <button
                  type="button"
                  data-testid="arena-trial-coach"
                  title="Before the first fall: stake 25 DA on the house. This is the only house-backing prompt; the trial still remains optional."
                  onClick={() => onPlaceArenaShowLiveBet('house', 25)}
                  className="rounded border border-[#D4A44A] bg-[#2A2114] px-2.5 py-1 font-display text-[10px] font-bold uppercase tracking-wider text-[#F5DBA0] hover:bg-[#3B2D1B]"
                >
                  Back the House — 25 DA
                </button>
              )}
              {arenaShowLive && onSkipArenaTrial && (
                <button
                  type="button"
                  data-testid="arena-trial-skip"
                  title="Skip this optional trial. The inquiry docket is unchanged; no trial completion or career loss is recorded."
                  onClick={() => onSkipArenaTrial()}
                  className="rounded border border-[#342C26] bg-[#121016] px-2.5 py-1 font-mono-num text-[10px] uppercase text-[#C6BAA6] hover:border-[#6B573C]"
                >
                  Skip trial
                </button>
              )}
            </div>
          )}
          {berserkHeirUnit && (
            <div
              data-testid="arena-berserk-badge"
              title="Ludi Pueriles: the heir is in battle-fury — +5 attack, −1 armour"
              className="rounded border border-[#B83726] bg-[#40130e]/90 px-2.5 py-1 font-display text-[10px] uppercase tracking-[0.13em] text-[#FFD1B8]"
            >
              Battle-fury · {berserkHeirUnit.name} is berserk
            </div>
          )}
          {madchenBoutFighter && (
            <div
              data-testid="madchen-bloodlust-meter"
              data-bloodlust={madchenBloodlustValue}
              data-tier={madchenBloodlustState.id}
              data-berserk={madchenBloodlustState.id === 'berserk' ? 'true' : 'false'}
              className="min-w-[170px] flex-1 px-3 sm:max-w-[280px]"
              title="Mädchen bloodlust: rises with arena kills, spent on sabotage, bombing and assassination"
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[9px] font-display uppercase tracking-[0.18em] text-[#C89B54]">Mädchen Bloodlust</span>
                <span className="text-[10px] font-mono-num" style={{ color: madchenBloodlustState.colour }}>
                  {madchenBloodlustState.label} · {madchenBloodlustValue}/100
                </span>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded bg-[#211A1F]" aria-hidden="true">
                <div className="h-full transition-all" style={{ width: `${madchenBloodlustValue}%`, background: madchenBloodlustState.colour }} />
              </div>
              <div className="mt-0.5 text-[9px] font-mono-num uppercase tracking-wider text-[#A39887]">
                {madchenMeterHeir?.madchen?.firstBloodCycle !== undefined
                  ? `First blood · cycle ${madchenMeterHeir.madchen.firstBloodCycle}`
                  : madchenFirstBloodSealed
                    ? 'First blood sealed'
                    : 'First blood awaits'}
              </div>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <CameraPresetBar
              preset={cameraPreset}
              onSelect={applyCameraPreset}
              includeCinematic
              includeArenaPresets={Boolean(arenaShow)}
            />
            {arenaShow && (
              <button
                type="button"
                data-testid="arena-focus-toggle"
                aria-pressed={focusMode}
                aria-label={
                  focusMode
                    ? 'Show the Fight Plan, wagers and briefings'
                    : 'Hide Fight Plan, wagers and briefings to watch the arena'
                }
                title={
                  focusMode
                    ? 'Show the Fight Plan, wagers and briefings'
                    : 'Hide Fight Plan, wagers and briefings to watch the arena'
                }
                onClick={() => setFocusMode((wasFocused) => !wasFocused)}
                className={`px-2 py-1 rounded text-[10px] font-mono-num uppercase border ${
                  focusMode
                    ? 'bg-[#261E16] border-[#D4A44A] text-[#F5DBA0]'
                    : 'bg-[#121016] border-[#342C26] text-[#A39887] hover:border-[#6B573C]'
                }`}
              >
                {focusMode ? 'Show Briefing' : 'Focus on the Sand'}
              </button>
            )}
            <button
              type="button"
              data-testid="combat-fullscreen-toggle"
              aria-pressed={battleFullscreen}
              aria-label={battleFullscreen ? 'Exit full screen battle' : 'Enter full screen battle'}
              title={battleFullscreen ? 'Exit full screen battle (Esc)' : 'Take the whole viewport for this battle (Esc to exit)'}
              onClick={toggleBattleFullscreen}
              className={`px-2 py-1 rounded text-[10px] font-mono-num uppercase border transition-colors ${
                battleFullscreen
                  ? 'bg-[#1B2630] border-[#3EE8D2] text-[#8CF5E7]'
                  : 'bg-[#121016] border-[#342C26] text-[#C6BAA6] hover:border-[#3EE8D2]'
              }`}
            >
              {battleFullscreen ? 'Exit Full Screen' : 'Full Screen Battle'}
            </button>
            {arenaTheatre && (
              <>
                {(['bets', 'humiliations', 'schemes'] as const).map((kind) => (
                  <button
                    key={kind}
                    type="button"
                    data-testid={`arena-overlay-${kind}`}
                    aria-pressed={arenaOverlay === kind}
                    aria-haspopup="dialog"
                    aria-label={`Open the ${kind} overlay`}
                    title={`Open the ${kind} overlay`}
                    onClick={() => setArenaOverlay((cur) => (cur === kind ? null : kind))}
                    className={`px-2 py-1 rounded text-[10px] font-mono-num uppercase border transition-colors ${
                      arenaOverlay === kind
                        ? 'bg-[#261E16] border-[#D4A44A] text-[#F5DBA0]'
                        : 'bg-[#121016] border-[#342C26] text-[#C6BAA6] hover:border-[#D4A44A]'
                    }`}
                  >
                    {kind === 'bets' ? 'Bets' : kind === 'humiliations' ? 'Humiliations' : 'Schemes'}
                  </button>
                ))}
                {terminalPhase && (
                  <>
                    <button
                      type="button"
                      data-testid="arena-theatre-verdict-open"
                      ref={verdictChipRef}
                      aria-pressed={arenaOverlay === 'verdict'}
                      onClick={() => setArenaOverlay((cur) => (cur === 'verdict' ? null : 'verdict'))}
                      className={`px-2 py-1 rounded text-[10px] font-mono-num uppercase border transition-colors ${
                        arenaOverlay === 'verdict'
                          ? 'bg-[#261E16] border-[#D4A44A] text-[#F5DBA0]'
                          : 'bg-[#121016] border-[#342C26] text-[#C6BAA6] hover:border-[#D4A44A]'
                      }`}
                    >
                      {arenaOverlay === 'verdict' ? 'Close Verdict' : 'Verdict'}
                    </button>
                    <button
                      type="button"
                      data-testid="arena-theatre-return"
                      disabled={verdictThumbDue}
                      title={verdictGateTitle}
                      onClick={onConcludeCombat}
                      className="px-2 py-1 rounded text-[10px] font-mono-num uppercase border bg-[#D4A44A] border-[#D4A44A] text-[#0D0B0E] hover:bg-[#E4B860] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      {isArenaTrial ? 'Finish the Rite' : 'Return to Arena'}
                    </button>
                  </>
                )}
              </>
            )}
            <button
              type="button"
              data-testid="spectacle-pause"
              data-paused={paused}
              aria-pressed={paused}
              onClick={() => setPaused((wasPaused) => !wasPaused)}
              className={`px-2 py-1 rounded text-[10px] font-mono-num uppercase border ${
                paused
                  ? 'bg-[#261E16] border-[#D4A44A] text-[#F5DBA0]'
                  : 'bg-[#121016] border-[#342C26] text-[#A39887] hover:border-[#6B573C]'
              }`}
            >
              {paused ? 'Resume' : 'Pause'}
            </button>
            <button
              type="button"
              data-testid="spectacle-speed"
              data-speed={speed}
              onClick={() =>
                setArenaPrefs((prefs) => ({ ...prefs, speed: prefs.speed === 2 ? 1 : 2 }))
              }
              className="px-2 py-1 rounded text-[10px] font-mono-num uppercase border bg-[#121016] border-[#342C26] text-[#C6BAA6] hover:border-[#6B573C]"
            >
              {speed}×
            </button>
            <span className="font-mono-num text-[11px] text-[#C89B54]">
              {terminalPhase ? 'RESULT' : 'SPECTACLE · '}
              {!terminalPhase && (
                <span className="motion-safe:animate-pulse text-[#F08E8E]">LIVE</span>
              )}
            </span>
          </div>
        </div>
      )}
      {!showSpectacleHeader && (
      /* Top Battlefield Bar */
      <div className="gothic-panel rounded-md px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#E0B04E]">
            <span data-testid="combat-mission-title" className="font-display font-bold uppercase tracking-wider">
              {missionTitle}
            </span>
            <span aria-hidden="true">·</span>
            <span className="text-[#F5EFE2]">{combat.nationName}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num text-[#3EE8D2]">Turn {combat.turn}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num text-[#C6BAA6]">
              {combat.phase === 'victory'
                ? 'Victory — All Hostiles Neutralized'
                : combat.phase === 'defeat'
                  ? combat.spectatorBout
                    ? `Defeat — ${combat.spectatorBout.fighter.name} Fell`
                    : combat.spectator
                      ? 'Defeat — Your Fighters Fell'
                      : 'Defeat — Sovereign Fallen'
                  : combat.phase === 'player'
                    ? combat.spectatorBout
                      ? `Spectator Sands — ${combat.spectatorBout.fighter.name} Fights for the Crowd`
                      : combat.spectator
                        ? 'Spectator Sands — The Retinue Fights'
                        : 'Your Turn (AP Combat)'
                    : 'Enemy Turn…'}
            </span>
          </div>
          <p data-battle-quiet='true' className="text-[11px] text-[#A39887] mt-0.5">
            {combat.spectator ? (
              combat.spectatorBout ? (
                <>
                  The Imperator watches from the stands. {combat.spectatorBout.fighter.name} fights
                  alone for the crowd's ridicule — a lethal card.
                </>
              ) : (
                <>
                  The Imperator watches from the stands. Your beast, slave, battle ally and enlisted
                  professionals resolve each turn themselves.
                </>
              )
            ) : (
              <>
                Click <strong>Move</strong> then click any cyan 3D tile to reposition, select an
                ability (<strong>1–4</strong>), and click an enemy to strike &amp; detonate
                Elemental Combos.
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Camera Presets (shared with the spectacle header) */}
          <CameraPresetBar
            preset={cameraPreset}
            onSelect={applyCameraPreset}
            includeCinematic={Boolean(combat.spectacle)}
            includeArenaPresets={Boolean(arenaShow)}
          />

          {/* Battle viewing controls: declutter without losing the radar, and a true edge-to-edge theatre. */}
          <button
            type="button"
            data-testid="combat-clean-toggle"
            aria-pressed={battleClean}
            aria-label={battleClean ? 'Show the full battle HUD and briefings' : 'Declutter the field and fold nonessential battle HUD'}
            title={battleClean ? 'Show the full battle HUD and briefings' : 'Declutter the field: fold briefings, advice, telegraphs and the chronicle'}
            onClick={() => {
              setBattleClean((wasClean) => !wasClean);
              setBattleIntelOpen(false);
            }}
            className={`px-2 py-1 rounded text-[10px] font-mono-num uppercase border transition-colors ${
              battleClean
                ? 'bg-[#261E16] border-[#D4A44A] text-[#F5DBA0]'
                : 'bg-[#121016] border-[#342C26] text-[#A39887] hover:border-[#6B573C]'
            }`}
          >
            {battleClean ? 'Full HUD' : 'Clean Field'}
          </button>
          {battleClean && (
            <button
              type="button"
              data-testid="combat-intel-toggle"
              aria-pressed={battleIntelOpen}
              aria-label={battleIntelOpen ? 'Hide battle intelligence' : 'Show battle briefings, advice, hostile intent and chronicle'}
              onClick={() => setBattleIntelOpen((wasOpen) => !wasOpen)}
              className={`px-2 py-1 rounded text-[10px] font-mono-num uppercase border transition-colors ${
                battleIntelOpen
                  ? 'bg-[#231B20] border-[#F08E8E] text-[#F5DBA0]'
                  : 'bg-[#121016] border-[#342C26] text-[#A39887] hover:border-[#6B573C]'
              }`}
            >
              {battleIntelOpen ? 'Hide Intel' : 'Battle Intel'}
            </button>
          )}
          <button
            type="button"
            data-testid="combat-fullscreen-toggle"
            aria-pressed={battleFullscreen}
            aria-label={battleFullscreen ? 'Exit full screen battle' : 'Enter full screen battle'}
            title={battleFullscreen ? 'Exit full screen battle (Esc)' : 'Take the whole viewport for this battle (Esc to exit)'}
            onClick={toggleBattleFullscreen}
            className={`px-2.5 py-1 rounded text-[10px] font-mono-num uppercase border transition-colors ${
              battleFullscreen
                ? 'bg-[#1B2630] border-[#3EE8D2] text-[#8CF5E7]'
                : 'bg-[#121016] border-[#342C26] text-[#C6BAA6] hover:border-[#3EE8D2]'
            }`}
          >
            {battleFullscreen ? 'Exit Full Screen' : 'Full Screen Battle'}
          </button>

          {/* XP / Level Readout */}
          <div className="bg-[#0B0A0C]/90 border border-[#3B322B] rounded px-2.5 py-1 text-right">
            <div className="text-[10px] font-mono-num text-[#C6BAA6]">
              Lv <strong className="text-[#F5DBA0]">{campaign.level}</strong>
              {campaign.skillPoints > 0 && (
                <span className="ml-1.5 text-[#7CE0C9]">+{campaign.skillPoints} SP</span>
              )}
            </div>
            <div className="w-20 h-1 bg-[#17141C] rounded overflow-hidden mt-0.5">
              <div className="h-full bg-[#D4A44A]" style={{ width: `${xpPct}%` }} />
            </div>
          </div>

          {combat.phase === 'player' && !combat.spectator ? (
            <button
              type="button"
              data-testid="combat-end-turn"
              onClick={onEndTurn}
              className="px-4 py-2 rounded bg-[#D4A44A] text-[#0D0B0E] font-display font-bold text-xs uppercase tracking-wider hover:bg-[#E4B860] transition-colors"
            >
              End Turn [Space]
            </button>
          ) : (
            <button
              type="button"
              data-testid="combat-conclude"
              onClick={onConcludeCombat}
              className={`px-5 py-2 rounded font-display font-bold text-xs uppercase tracking-wider transition-colors ${
                combat.phase === 'victory'
                  ? 'bg-[#D4A44A] text-[#0D0B0E] hover:bg-[#E4B860]'
                  : 'bg-[#732B2B] text-[#F5DBA0] hover:bg-[#8C3B3B]'
              }`}
            >
              {combat.spectacle
                ? combat.phase === 'victory'
                  ? 'The Crowd Roars — Return to the Arena'
                  : 'The Sand Is Silent — Return to the Arena'
                : combat.phase === 'victory'
                  ? 'Claim Victory & Loot'
                  : 'Retreat & Regroup'}
            </button>
          )}
        </div>
        </div>
      )}

      {/* Ludus Magni — the vow that shaped the sand and the named rival (Wave 6) */}
      {(arenaStipulationInfo || combat.arenaOpponent) && (
        <div className="flex shrink-0 flex-col gap-1.5 sm:flex-row sm:flex-wrap">
          {arenaStipulationInfo && (
            <div
              data-testid="arena-stipulation-banner"
              data-stipulation-id={arenaStipulationInfo.id}
              className="gothic-panel rounded-md px-4 py-1.5 min-w-0 flex-1 basis-64"
            >
              <span className="font-mono-num text-[9px] uppercase tracking-widest text-[#8E8476]">
                Vow of the Sand
              </span>
              <div className="font-display text-xs font-bold uppercase tracking-wider text-[#F5DBA0]">
                {arenaStipulationInfo.label}
              </div>
              <p className="font-mono-num text-[10px] text-[#A39887] leading-snug">
                {arenaStipulationInfo.effectLine}
                {arenaStipulationInfo.stipendDinarii > 0
                  ? ` · Victory stipend ${arenaStipulationInfo.stipendDinarii} DA`
                  : ''}
              </p>
            </div>
          )}
          {combat.arenaOpponent && (
            <div
              data-testid="arena-rival-banner"
              data-rival-id={combat.arenaOpponent.rivalId}
              data-finale={combat.arenaOpponent.finale}
              className="gothic-panel rounded-md px-4 py-1.5 min-w-0 flex-1 basis-64"
            >
              <span className="font-mono-num text-[9px] uppercase tracking-widest text-[#8E8476]">
                {combat.arenaOpponent.finale ? 'Grand Munus · The Rival Champion' : 'Patron Card · The Rival Champion'}
              </span>
              <div className="font-display text-xs font-bold uppercase tracking-wider text-[#F5DBA0]">
                {combat.arenaOpponent.name}
                {combat.arenaOpponent.finale ? ' — Grand Munus' : ''}
              </div>
              <p className="font-mono-num text-[10px] text-[#A39887] leading-snug">
                {combat.arenaOpponent.epithet ? `${combat.arenaOpponent.epithet} · ` : ''}
                {combat.arenaOpponent.nationName}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Arena ceremony — the mob's judgment on a sovereign card (Wave 3) */}
      {isArenaBout && !combat.spectacle && terminalPhase && crowdDemandResult && (
        <div
          data-testid="arena-verdict"
          data-met={crowdDemandView?.met ?? false}
          className="gothic-panel rounded-md px-4 py-2.5 space-y-1"
        >
          <div className="font-display text-xs font-bold uppercase tracking-wider text-[#F5DBA0]">
            {combat.phase === 'victory'
              ? 'The Crowd Roars — The Card Is Banked'
              : 'The Sand Is Silent — The Card Is Banked'}
          </div>
          <p className="font-mono-num text-[10px] text-[#A39887]">
            {combat.phase === 'victory'
              ? 'The purse is paid on victory; the mob also remembers whether it got the show it asked for.'
              : 'A defeated card pays no card purse — but the mob still judges whether its demand was met.'}
          </p>
          {crowdDemandResult}
        </div>
      )}

      {/* Wave 8 — Fight Plan: the house's doctrine, sealed by the first fall */}
      {arenaShow && (
        <div
          data-testid="arena-fight-plan"
          data-plan={arenaShowPlan}
          className="gothic-panel rounded-md px-4 py-2.5 space-y-2"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="font-display text-xs font-bold uppercase tracking-wider text-[#F5DBA0]">
              Fight Plan — how shall the house fight?
            </div>
            <span className="font-mono-num text-[10px] uppercase tracking-wider text-[#C89B54]">
              {fightPlanSealed
                ? 'Sealed — the first fall has spoken.'
                : 'Choose before the first fall · the house fights on its own'}
            </span>
          </div>
          <div
            role="group"
            aria-label="Fight Plan"
            className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-4"
          >
            {ARENA_SHOW_PLANS.map((plan) => {
              const active = plan.id === arenaShowPlan;
              const sealedReason = fightPlanSealed
                ? 'The first fall has sealed the plan.'
                : undefined;
              return (
                <button
                  key={plan.id}
                  type="button"
                  data-testid={`arena-plan-${plan.id}`}
                  data-plan-id={plan.id}
                  aria-pressed={active}
                  disabled={fightPlanSealed}
                  title={sealedReason ?? `${plan.label} — ${plan.effectLine}`}
                  onClick={() => {
                    if (fightPlanSealed) return;
                    onSetArenaShowPlan?.(plan.id);
                  }}
                  className={`rounded border px-2.5 py-2 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                    active
                      ? 'border-[#D4A44A] bg-[#261E16] text-[#F5DBA0]'
                      : 'border-[#342C26] bg-[#121016] text-[#A39887] hover:border-[#6B573C] disabled:hover:border-[#342C26]'
                  }`}
                >
                  <span className="block font-display text-[11px] font-bold uppercase tracking-wider">
                    {plan.label}
                  </span>
                  <span className="block font-mono-num text-[9px] leading-snug text-[#C6BAA6]">
                    {plan.effectLine}
                  </span>
                </button>
              );
            })}
          </div>
          {fightPlanSealed && (
            <p className="font-mono-num text-[10px] text-[#C89B54]">
              The first fall has sealed the plan.
            </p>
          )}
        </div>
      )}

      {/* The Purse and the Odds — one pre-fight wager on the sovereign's own card */}
      {showWagerDock && (
        <div
          data-testid="arena-wager"
          data-open={wagerDockOpen}
          data-cap={wagerStakeCap}
          className="gothic-panel rounded-md px-4 py-3 space-y-2"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="font-display text-xs font-bold uppercase tracking-wider text-[#F5DBA0]">
                The Purse and the Odds
              </div>
              <p className="text-[10px] text-[#A39887]">
                Back your own card before the first blow — one wager per bout, odds locked on
                placement.
              </p>
            </div>
            <span className="font-mono-num text-[10px] uppercase tracking-wider text-[#C89B54]">
              Purse {wagerPurse} DA · stake limit {wagerStakeCap} DA
            </span>
          </div>

          {combat.arenaWager ? (
            <div
              data-testid="arena-wager-placed"
              data-kind={combat.arenaWager.kind}
              data-amount={combat.arenaWager.amount}
              data-odds={combat.arenaWager.odds}
              data-settled={Boolean(combat.arenaWager.settled)}
              className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#5B4830] bg-[#0B0A0C]/92 px-3 py-2"
            >
              <div>
                <div className="font-display text-xs uppercase tracking-wider text-[#F5DBA0]">
                  Locked ticket — {combat.arenaWager.amount} DA on the {combat.arenaWager.kind}{' '}
                  market
                </div>
                <div className="font-mono-num text-[10px] text-[#C6BAA6]">
                  Stake {combat.arenaWager.amount} DA → total return{' '}
                  {placedWagerQuote?.payout ?? 0} DA ({signed(placedWagerQuote?.profit ?? 0)} DA
                  profit) · odds locked at {combat.arenaWager.odds.toFixed(2)}:1 on turn{' '}
                  {combat.arenaWager.placedTurn}
                </div>
              </div>
              <span
                className={`px-2 py-1 rounded border font-mono-num text-[10px] uppercase tracking-wider ${
                  combat.arenaWager.settled
                    ? 'border-[#3DA68F] bg-[#132622] text-[#7CE0C9]'
                    : 'border-[#6B4A22] bg-[#221810] text-[#E0B04E]'
                }`}
              >
                {combat.arenaWager.settled ? 'Settled' : 'Riding on the sand'}
              </span>
              {wagerResultBlock('arena-wager-result')}
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  data-testid="arena-wager-win"
                  aria-pressed={wagerKind === 'win'}
                  onClick={() => setWagerKind('win')}
                  className={`px-3 py-1.5 rounded border text-[10px] font-display uppercase tracking-wider transition-colors ${
                    wagerKind === 'win'
                      ? 'border-[#D4A44A] bg-[#2A2114] text-[#F5DBA0]'
                      : 'border-[#342C26] bg-[#121016] text-[#A39887] hover:border-[#6B573C]'
                  }`}
                >
                  Win market · {wagerOdds.win.toFixed(2)}:1
                </button>
                <button
                  type="button"
                  data-testid="arena-wager-spectacle"
                  aria-pressed={wagerKind === 'spectacle'}
                  onClick={() => setWagerKind('spectacle')}
                  className={`px-3 py-1.5 rounded border text-[10px] font-display uppercase tracking-wider transition-colors ${
                    wagerKind === 'spectacle'
                      ? 'border-[#E6C7F5] bg-[#241A2A] text-[#E6C7F5]'
                      : 'border-[#342C26] bg-[#121016] text-[#A39887] hover:border-[#6B573C]'
                  }`}
                >
                  Spectacle market · {wagerOdds.spectacle.toFixed(2)}:1
                </button>
                <span className="font-mono-num text-[10px] text-[#8E8476]">
                  Win pays if the bout is won · Spectacle pays on a graded 65+
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-mono-num text-[10px] uppercase tracking-wider text-[#C89B54] mr-1">
                  Stake → total return (profit):
                </span>
                {WAGER_STAKES.map((stake) => {
                  const blocked =
                    !onPlaceWager
                      ? 'The arena steward has not opened the purse.'
                      : stake > wagerStakeCap
                        ? `This stake is over today's ${wagerStakeCap} DA quarter-purse limit.`
                        : null;
                  const liveOdds = wagerKind === 'win' ? wagerOdds.win : wagerOdds.spectacle;
                  const quote = quoteArenaWager(stake, liveOdds);
                  return (
                    <button
                      key={stake}
                      type="button"
                      data-testid={`arena-wager-amount-${stake}`}
                      disabled={Boolean(blocked)}
                      title={
                        blocked ??
                        `Stake ${stake} DA on the ${wagerKind} market at ${liveOdds.toFixed(
                          2
                        )}:1 — returns ${quote.payout} DA total (${signed(
                          quote.profit
                        )} DA profit) if it lands.`
                      }
                      onClick={() => onPlaceWager?.(wagerKind, stake)}
                      className="px-3 py-1 rounded border border-[#6B4A22] bg-[#221810] text-[#E0B04E] text-[10px] font-mono-num hover:bg-[#2E2116] disabled:opacity-40 disabled:cursor-not-allowed transition-colors text-left"
                    >
                      <span className="block">{stake} DA</span>
                      <span className="block text-[9px] text-[#C6BAA6]">
                        → return {quote.payout} DA ({signed(quote.profit)} profit)
                      </span>
                    </button>
                  );
                })}
              </div>
              <p className="font-mono-num text-[10px] text-[#A39887]">
                {!onPlaceWager
                  ? 'The arena steward has not opened the purse.'
                  : wagerStakeCap < WAGER_LIMITS.min
                    ? `A quarter of your ${wagerPurse} DA purse is ${wagerStakeCap} DA — the table asks at least ${WAGER_LIMITS.min} DA.`
                    : `Stakes ${WAGER_LIMITS.min}–${WAGER_LIMITS.max} DA, never more than ${wagerStakeCap} DA (25% of your purse) on this bout. The stake leaves your purse now; a lost market keeps it.`}
              </p>
            </>
          )}
        </div>
      )}

      {/* Wave 7 — the live book: who takes the next fall? */}
      {arenaShow && liveOdds && (
        <div
          data-testid="arena-live-book"
          data-round={arenaShow.liveMarket.round}
          data-open={liveBookOpen}
          data-finished={Boolean(arenaShow.finished)}
          className="gothic-panel rounded-md px-4 py-3 space-y-2"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="font-display text-xs font-bold uppercase tracking-wider text-[#F5DBA0]">
                The Live Book — who takes the next fall?
              </div>
              <p className="text-[10px] text-[#A39887]">
                Pick the side you think wins the next fall — House wins when an enemy falls; Enemy
                wins when a house fighter falls. Odds lock when the ticket is written; the purse
                pays on that fall.
              </p>
            </div>
            <span className="font-mono-num text-[10px] uppercase tracking-wider text-[#C89B54]">
              Round {arenaShow.liveMarket.round} ·{' '}
              {arenaShow.liveMarket.lastFallSide
                ? `last fall: ${arenaShow.liveMarket.lastFallSide}`
                : 'no fall yet'}{' '}
              · {unsettledLiveBets}/{ARENA_SHOW_LIVE_BET_OPEN_CAP} open
              {arenaShow.liveWinnings > 0 ? ` · won ${arenaShow.liveWinnings} DA` : ''}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-mono-num text-[10px] uppercase tracking-wider text-[#C89B54] mr-1">
              Next to fall:
            </span>
            <button
              type="button"
              data-testid="arena-live-side-house"
              aria-pressed={liveBookSide === 'house'}
              disabled={!liveBookOpen}
              title={
                liveBookOpen
                  ? `Back the House: the enemy must fall next — pays ${liveOdds.house.toFixed(2)}:1`
                  : 'The live book is closed — the sand has spoken.'
              }
              onClick={() => setLiveBookSide('house')}
              className={`px-3 py-1.5 rounded border text-[10px] font-display uppercase tracking-wider transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                liveBookSide === 'house'
                  ? 'border-[#3DA68F] bg-[#132622] text-[#7CE0C9]'
                  : 'border-[#342C26] bg-[#121016] text-[#A39887] hover:border-[#6B573C]'
              }`}
            >
              House wins · enemy falls · {liveOdds.house.toFixed(2)}:1
            </button>
            <button
              type="button"
              data-testid="arena-live-side-enemy"
              aria-pressed={liveBookSide === 'enemy'}
              disabled={!liveBookOpen}
              title={
                liveBookOpen
                  ? `Back the Enemy: a house fighter must fall next — pays ${liveOdds.enemy.toFixed(2)}:1`
                  : 'The live book is closed — the sand has spoken.'
              }
              onClick={() => setLiveBookSide('enemy')}
              className={`px-3 py-1.5 rounded border text-[10px] font-display uppercase tracking-wider transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                liveBookSide === 'enemy'
                  ? 'border-[#B83232] bg-[#241014] text-[#F08E8E]'
                  : 'border-[#342C26] bg-[#121016] text-[#A39887] hover:border-[#6B573C]'
              }`}
            >
              Enemy wins · house falls · {liveOdds.enemy.toFixed(2)}:1
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-mono-num text-[10px] uppercase tracking-wider text-[#C89B54] mr-1">
              Stake:
            </span>
            {ARENA_SHOW_LIVE_BET_STAKES.map((stake) => (
              <button
                key={stake}
                type="button"
                data-testid={`arena-live-amount-${stake}`}
                aria-pressed={liveBookStake === stake}
                disabled={!liveBookOpen}
                onClick={() => setLiveBookStake(stake)}
                className={`px-2.5 py-1 rounded border text-[10px] font-mono-num transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                  liveBookStake === stake
                    ? 'border-[#D4A44A] bg-[#2A2114] text-[#F5DBA0]'
                    : 'border-[#342C26] bg-[#121016] text-[#A39887] hover:border-[#6B573C]'
                }`}
              >
                {stake} DA
              </button>
            ))}
            <span className="font-mono-num text-[10px] text-[#C6BAA6]">
              → total return {liveQuotePayout} DA ({signed(liveQuotePayout - liveBookStake)} profit)
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="arena-live-book-place"
              disabled={Boolean(livePlaceBlockedReason)}
              title={
                livePlaceBlockedReason ??
                `Stake ${liveBookStake} DA on the ${liveBookSide} side to take the next fall at ${liveSideOdds.toFixed(
                  2
                )}:1 — returns ${liveQuotePayout} DA total.`
              }
              onClick={() => onPlaceArenaShowLiveBet?.(liveBookSide, liveBookStake)}
              className="px-4 py-2 rounded bg-[#D4A44A] text-[#0D0B0E] font-display font-bold text-xs uppercase tracking-wider hover:bg-[#E4B860] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              Back the {liveBookSide === 'house' ? 'House' : 'Enemy'} — {liveBookStake} DA
            </button>
            {livePlaceBlockedReason && (
              <span className="font-mono-num text-[10px] text-[#A39887]">
                {livePlaceBlockedReason}
              </span>
            )}
          </div>
          {liveBetsView.length > 0 && (
            <div className="space-y-1 border-t border-[#2B241E] pt-2">
              {liveBetsView.map((bet) => (
                <div
                  key={bet.id}
                  data-testid="arena-live-bet"
                  data-side={bet.side}
                  data-amount={bet.amount}
                  data-odds={bet.odds}
                  data-settled={bet.settled}
                  data-won={bet.settled ? String(Boolean(bet.won)) : 'false'}
                  data-payout={bet.payout ?? 0}
                  className={`flex flex-wrap items-center justify-between gap-2 rounded border px-2 py-1 font-mono-num text-[10px] ${
                    bet.settled
                      ? bet.won
                        ? 'border-[#3DA68F]/50 bg-[#10201C]/70 text-[#7CE0C9]'
                        : 'border-[#7A3030]/50 bg-[#1B1012]/70 text-[#F08E8E]'
                      : 'border-[#6B4A22] bg-[#1D160E]/70 text-[#E0B04E]'
                  }`}
                >
                  <span>
                    {bet.settled ? (bet.won ? 'WON' : 'LOST') : 'OPEN'} · {bet.amount} DA on the{' '}
                    {bet.side === 'house' ? 'house (enemy falls)' : 'enemy (house falls)'} at{' '}
                    {Number(bet.odds).toFixed(2)}:1
                  </span>
                  <span>
                    {bet.settled
                      ? bet.won
                        ? `pays +${bet.payout ?? Math.round(bet.amount * bet.odds)} DA`
                        : 'ticket lost'
                      : `returns ${Math.round(bet.amount * bet.odds)} DA if it lands`}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Champion's Court — a living-world challenge names the enemy champion (Wave 5) */}
      {openChallenge && (
        <div
          data-testid="champion-court-banner"
          className="gothic-panel rounded-md px-4 py-2 flex flex-wrap items-center justify-between gap-2"
        >
          <div>
            <span className="font-mono-num text-[9px] uppercase tracking-widest text-[#8E8476]">
              Champion’s Court
            </span>
            <div className="font-display text-sm font-bold uppercase tracking-wider text-[#F5DBA0]">
              {openChallenge.challengerName} calls out {challengeTargetLabel(openChallenge.target)}
            </div>
          </div>
          <span className="font-mono-num text-[10px] text-[#C89B54]">
            Stakes · {challengeStakeLabel(openChallenge.stakes)}
          </span>
        </div>
      )}

      {/* The crowd's demand — one live objective for this arena card (Wave 3) */}
      {crowdDemand && crowdDemandView && (
        <div
          data-testid="crowd-demand"
          data-kind={crowdDemand.kind}
          data-met={crowdDemandView.met}
          className="gothic-panel rounded-md px-4 py-2 space-y-1"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-baseline gap-2">
              <span className="font-mono-num text-[9px] uppercase tracking-widest text-[#8E8476]">
                The Mob Demands
              </span>
              <span
                data-testid="crowd-demand-label"
                className="font-display text-sm font-bold uppercase tracking-wider text-[#F5DBA0]"
              >
                {crowdDemand.label}
              </span>
            </div>
            <span className="font-mono-num text-[10px] text-[#C89B54]">
              {crowdDemand.rewardDinarii} DA · +{crowdDemand.rewardFervor} fervor · +
              {crowdDemand.rewardFame} fame
              {!crowdDemandView.met && (
                <span className="text-[#8E8476]"> · fail: +{crowdDemand.failureBoredom} boredom</span>
              )}
            </span>
          </div>
          <p className="font-mono-num text-[10px] text-[#A39887]">{crowdDemand.line}</p>
          <p
            data-testid="crowd-demand-progress"
            data-met={crowdDemandView.met}
            className={`font-mono-num text-[10px] ${
              crowdDemandView.met ? 'text-[#7CE0C9]' : 'text-[#C6BAA6]'
            }`}
          >
            {crowdDemandView.progress}
          </p>
        </div>
      )}

      {/* Arena memory — the title ladder and the last three settled bouts */}
      {career && (
        <div
          data-testid="arena-career"
          data-title={careerTitle}
          data-fame={career.arenaFame}
          data-streak={career.streak}
          className="gothic-panel rounded-md px-4 py-2 space-y-1"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-baseline gap-2">
              <span className="font-mono-num text-[9px] uppercase tracking-widest text-[#8E8476]">
                Arena Career
              </span>
              <span
                data-testid="arena-career-title"
                className="font-display text-sm font-bold uppercase tracking-wider text-[#F5DBA0]"
              >
                {careerTitle}
              </span>
            </div>
            <span className="font-mono-num text-[10px] text-[#C6BAA6]">
              Fame <strong className="text-[#E0B04E]">{career.arenaFame}</strong>/100 · Streak{' '}
              <strong className="text-[#E0B04E]">{career.streak}</strong>
            </span>
          </div>
          <div
            data-testid="arena-career-bouts"
            className="flex flex-wrap items-center gap-x-3 gap-y-0.5 font-mono-num text-[10px]"
          >
            {careerBouts.length === 0 ? (
              <span className="text-[#8E8476]">
                No bouts settled yet — the ledger is clean.
              </span>
            ) : (
              careerBouts.map((bout, index) => (
                <span
                  key={`${bout.cycle}-${bout.label}-${index}`}
                  data-label={bout.label}
                  data-victory={bout.victory}
                  data-grade={bout.grade ?? 'none'}
                  className={bout.victory ? 'text-[#7CE0C9]' : 'text-[#F08E8E]'}
                >
                  {boutLabel(bout.label)} · {bout.victory ? 'WIN' : 'LOSS'} ·{' '}
                  {bout.grade ?? 'ungraded'} · spectacle {bout.spectacle}
                </span>
              ))
            )}
          </div>
          {careerMilestone && (
            <p className="font-mono-num text-[10px] text-[#C89B54]">{careerMilestone}</p>
          )}
        </div>
      )}

      {/* The World in the Stands — foreign envoys attend every graded arena card (Wave 25) */}
      {isArenaCard && (
        <div
          data-testid="arena-envoys"
          data-envoy-count={envoys.length}
          className="gothic-panel rounded-md px-4 py-2 space-y-1"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="font-mono-num text-[9px] uppercase tracking-widest text-[#8E8476]">
              The World in the Stands
            </span>
            <span className="font-mono-num text-[10px] text-[#A39887]">
              Envoys watch the sand — a graded card moves their courts
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {envoys.length === 0 && (
              <span className="font-mono-num text-[10px] text-[#8E8476]">
                No foreign envoy attends — the stands are yours alone.
              </span>
            )}
            {envoys.map((envoy) => (
              <span
                key={envoy.nationId}
                data-testid={`arena-envoy-${envoy.nationId}`}
                data-mood={envoy.mood}
                data-standing={envoy.standing}
                className="inline-flex items-center gap-1.5 rounded border border-[#2F2822] bg-[#0D0B10] px-2 py-1 font-mono-num text-[10px] text-[#C6BAA6]"
              >
                <strong className="text-[#F5DBA0]">{envoy.envoyName}</strong>
                <span className="text-[#8E8476]">· {envoy.nationName}</span>
                <span className="text-[#C89B54]">· {envoy.moodLabel}</span>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Elemental Combo Detonation Banner */}
      {!combat.spectacle && combat.lastComboBanner && (
        <div
          role="status"
          data-testid="combat-combo-banner"
          className="px-4 py-2 bg-[#2A1812] border border-[#E06D44] rounded text-center font-display text-xs md:text-sm font-bold tracking-widest text-[#F5DBA0] uppercase"
        >
          Elemental Combo Detonated — {combat.lastComboBanner}
        </div>
      )}

      {/* Main Layout: 8-Col 3D Battlefield + Action Dock | 4-Col Advisor, Radar, Enemy Intent & Chronicle */}
      {/* No `min-h-0` here: the spectacle column must be free to grow past the
          viewport so the scrollable show root can reveal its lower panels. */}
      <div data-battle-layout='true' className={combat.spectacle ? 'flex flex-1 flex-col gap-3' : 'grid grid-cols-1 xl:grid-cols-12 gap-4'}>
        <div className={`${combat.spectacle ? 'flex-1' : 'xl:col-span-8'} flex flex-col gap-3 min-w-0`}>
          {/* Wave 7 — the fighter rail: every living and fallen unit, with
              portrait, name, weapon and HP, in house/enemy accents. */}
          {arenaShow && (
            <div
              data-testid="arena-fighter-rail"
              className="flex gap-2 overflow-x-auto px-1 pb-1"
            >
              {combat.units.map((unit) => {
                const side = unit.faction === 'player' ? 'house' : 'enemy';
                const fighterState = fighterStates[unit.id];
                const fallen = unit.hp <= 0;
                const hpPct =
                  unit.maxHp > 0
                    ? Math.max(0, Math.min(100, (unit.hp / unit.maxHp) * 100))
                    : 0;
                const railGear = arenaWeaponForUnit(campaign, unit.id);
                const railWound = arenaWoundForUnit(campaign, unit.id);
                const railTitle = arenaTitleForUnit(campaign, unit.id);
                const rivalTitle =
                  unit.faction === 'enemy' ? arenaRivalTitleForName(campaign, unit.name) : null;
                const weaponLabel =
                  railGear?.name ??
                  fighterState?.weaponLabel ??
                  (unit.beastArchetype ? 'Claws & Barding' : 'Gladius & Scutum');
                const portrait = resolvePortraitForUnit(unit, campaign);
                const sideRing =
                  side === 'house' ? 'border-[#3DA68F]/60 bg-[#0E1A18]/90' : 'border-[#7A3030]/60 bg-[#1B1012]/90';
                const statusLabel =
                  unit.id === arenaShowLeader?.id
                    ? 'LEAD'
                    : fighterState && fighterState.stunnedMs > 0
                      ? 'STUNNED'
                      : '';
                return (
                  <div
                    key={unit.id}
                    data-testid="arena-fighter-card"
                    data-unit-id={unit.id}
                    data-side={side}
                    data-hp={unit.hp}
                    data-max-hp={unit.maxHp}
                    data-weapon={weaponLabel}
                    data-gear={railGear?.id ?? 'none'}
                    data-wound={railWound?.wound.woundId ?? 'none'}
                    data-epithet={railTitle?.id ?? rivalTitle?.id ?? 'none'}
                    className={`shrink-0 w-[170px] rounded border px-2 py-1.5 ${sideRing} ${
                      fallen ? 'opacity-60' : ''
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <img
                        src={portrait}
                        alt={unit.name}
                        className={`w-9 h-9 rounded object-cover border shrink-0 ${
                          side === 'house' ? 'border-[#3DA68F]/60' : 'border-[#7A3030]/60'
                        }`}
                      />
                      <div className="min-w-0 flex-1">
                        <div
                          className={`font-display text-[11px] font-bold truncate ${
                            side === 'house' ? 'text-[#7CE0C9]' : 'text-[#F08E8E]'
                          }`}
                        >
                          {unit.name}
                        </div>
                        {railTitle && (
                          <div
                            data-testid="arena-fighter-epithet"
                            className="font-display text-[9px] italic text-[#C89B54] truncate"
                          >
                            {railTitle.label}
                          </div>
                        )}
                        {rivalTitle && (
                          <div
                            data-testid="arena-rival-epithet"
                            className="font-display text-[9px] italic text-[#E08A8A] truncate"
                          >
                            {rivalTitle.label}
                          </div>
                        )}
                        <div className="font-mono-num text-[9px] text-[#A39887] truncate">
                          {weaponLabel}
                        </div>
                        {railWound && (
                          <div
                            data-testid="arena-fighter-wound"
                            className="font-mono-num text-[9px] text-[#E7A5A5] truncate"
                          >
                            {railWound.def.name} · {arenaWoundEffectLabel(railWound.def)}
                          </div>
                        )}
                      </div>
                      <div className="text-right shrink-0 font-mono-num text-[9px] leading-tight">
                        <div className="text-[#C6BAA6]">
                          {unit.hp}/{unit.maxHp}
                        </div>
                        {fallen ? (
                          <div className="text-[#F08E8E] font-bold tracking-wider">FALLEN</div>
                        ) : statusLabel ? (
                          <div className="text-[#E0B04E] tracking-wider">{statusLabel}</div>
                        ) : null}
                      </div>
                    </div>
                    <div className="mt-1 h-1 rounded bg-[#17141C] overflow-hidden">
                      <div
                        className="h-full"
                        style={{
                          width: `${hpPct}%`,
                          backgroundColor: side === 'house' ? '#3DA68F' : '#B83232',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          {/* Wave 10 — THE MOB'S MOMENTUM. A compact strip outside the 3D
              stage, between the fighter rail and the show controls, so it is
              never covered by stage HUD and survives the dedicated Imperator
              and Crowd camera shots. Present for every arena show, including
              finished ones (the engine view is total and legacy-safe). */}
          {arenaShow && (
            <div
              data-testid="arena-imperator-favor"
              data-favor={arenaFavor}
              data-favor-tier={arenaFavorTier}
              data-chant={arenaCrowdChant ?? ''}
              className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border border-[#3B322B] bg-[#0B0A0C]/92 px-3 py-1.5"
            >
              <span className="font-display text-[10px] font-bold uppercase tracking-[0.16em] text-[#F5DBA0]">
                IMPERATOR'S FAVOUR
              </span>
              <div
                role="progressbar"
                aria-label="The Imperator's arena favour"
                aria-valuemin={-100}
                aria-valuemax={200}
                aria-valuenow={arenaFavor}
                className="h-1.5 min-w-[120px] flex-1 basis-32 overflow-hidden rounded bg-[#17141C]"
              >
                <div
                  className="h-full"
                  style={{
                    width: Math.max(0, Math.min(100, (arenaFavor + 100) / 3)) + '%',
                    backgroundColor: arenaFavor < 0 ? '#B83232' : arenaFavorTier >= 4 ? '#7CE0C9' : '#D4A44A',
                  }}
                />
              </div>
              <span className="font-mono-num text-[11px] text-[#F5DBA0]">
                {arenaFavor >= 0 ? '+' : ''}{arenaFavor}
              </span>
              <span className="font-mono-num text-[10px] text-[#A39887]">
                {arenaFavorTier === 0
                  ? 'Cursus purses neutral'
                  : 'Cursus purses ' + (arenaFavorPct >= 0 ? '+' : '') + arenaFavorPct + '%'}
              </span>
              {arenaCrowdChant && (
                <span className="font-mono-num text-[10px] tracking-[0.14em] text-[#F08E8E]">
                  “{arenaCrowdChant}! {arenaCrowdChant}!” — the mob chants
                </span>
              )}
            </div>
          )}
          {arenaShow && momentumView && (
            <div
              data-testid="arena-momentum"
              data-momentum={momentumView.momentum}
              data-surge={momentumView.surgeActive}
              data-surge-count={momentumView.surgeCount}
              data-finished={Boolean(arenaShow.finished)}
              className={`flex flex-col gap-1 rounded-md border px-3 py-1.5 ${
                momentumView.surgeActive
                  ? 'border-[#F0A43A] bg-gradient-to-r from-[#3A1410]/95 via-[#221510]/95 to-[#3A1410]/95 shadow-[0_0_16px_rgba(240,150,50,0.35)]'
                  : 'border-[#3B322B] bg-[#0B0A0C]/92'
              }`}
            >
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="font-display text-[10px] font-bold uppercase tracking-[0.16em] text-[#F5DBA0]">
                  THE MOB'S MOMENTUM
                </span>
                <div
                  role="progressbar"
                  aria-label="The mob's momentum"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={momentumView.momentum}
                  className="h-1.5 min-w-[120px] flex-1 basis-32 overflow-hidden rounded bg-[#17141C]"
                >
                  <div
                    className="h-full"
                    style={{
                      width: `${Math.max(0, Math.min(100, momentumView.momentum))}%`,
                      backgroundColor: momentumView.surgeActive ? '#FFC24A' : '#D4A44A',
                    }}
                  />
                </div>
                <span className="font-mono-num text-[11px] text-[#F5DBA0]">
                  {Math.max(0, Math.round(momentumView.momentum))}/100
                </span>
              </div>
              {momentumView.surgeActive && !arenaShow.finished ? (
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono-num text-[10px]">
                  <span className="font-display text-[11px] font-bold uppercase tracking-wider text-[#FFD36B] drop-shadow-[0_0_8px_rgba(255,150,50,0.8)]">
                    CROWD SURGE ACTIVE — {Math.ceil(momentumView.surgeRemainingMs / 1000)}s
                  </span>
                  <span className="text-[#FFB08A]">
                    House +{Math.round((ARENA_SHOW_SURGE.damageMultiplier - 1) * 100)}% damage ·{' '}
                    +{Math.round((ARENA_SHOW_SURGE.attackRateMultiplier - 1) * 100)}% attack speed ·{' '}
                    +{Math.round((ARENA_SHOW_SURGE.moveSpeedMultiplier - 1) * 100)}% move
                  </span>
                </div>
              ) : arenaShow.finished ? (
                <div className="font-mono-num text-[10px] text-[#A39887]">The sand has settled</div>
              ) : (
                <div className="font-mono-num text-[10px] text-[#A39887]">
                  Enemy falls +{ARENA_SHOW_MOMENTUM_GAIN.houseFall} · house combos +
                  {ARENA_SHOW_MOMENTUM_GAIN.houseCombo} · house falls cost{' '}
                  {ARENA_SHOW_MOMENTUM_GAIN.enemyFallLoss}
                </div>
              )}
            </div>
          )}
          {/* 3D WebGL Arena Viewport */}
          <div
            ref={arenaStageRef}
            data-testid="arena-stage"
            className={
              combat.spectacle
                ? 'relative min-h-[300px] flex-1 overflow-hidden sm:min-h-[360px]'
                : 'relative w-full h-[420px] md:h-[490px] rounded-md overflow-hidden border border-[#3B322B] bg-[#0B0A0C]'
            }
          >
            {webglError ? (
              <div className="w-full h-full flex items-center justify-center p-6 text-center text-xs text-[#C6BAA6]">
                {webglError} — Use the 6×5 Tactical Coordinate Grid on the right to command your squad.
              </div>
            ) : (
              <div ref={containerRef} className="absolute inset-0 cursor-grab active:cursor-grabbing" />
            )}
            <CinematicOverlay intensity={0.45} />
            {/* Wave 9 — Imperial Box PiP frame. Exactly matches the scissored
                WebGL viewport (right-3 bottom-3, 284×152) and is only mounted
                while an arenaShow exists at a ≥768px viewport on a ≥600×240
                stage (the same insetEligible gate as the WebGL inset). Purely
                decorative: it never takes pointer events from the orbit
                controls. */}
            {arenaShow && insetEligible && (
              <div
                data-testid="imperial-inset"
                data-inset="imperial-box"
                aria-hidden="true"
                className="absolute right-3 bottom-3 w-[284px] h-[152px] pointer-events-none z-20 overflow-hidden rounded-sm border border-[#D4A44A] bg-gradient-to-b from-[#0B0A0C]/80 via-transparent to-[#0B0A0C]/85 shadow-[0_0_18px_rgba(212,164,74,0.35)]"
              >
                <div className="absolute inset-x-0 top-0 flex items-center justify-between bg-gradient-to-b from-[#0B0A0C]/90 to-transparent px-2 py-1">
                  <span className="font-mono-num text-[8px] uppercase tracking-[0.18em] text-[#F5DBA0]">
                    IMPERIAL BOX · LIVE
                  </span>
                  <span className="font-mono-num text-[8px] text-[#B83232]">◉</span>
                </div>
                <div className="absolute inset-x-0 bottom-0 space-y-0.5 bg-gradient-to-t from-[#0B0A0C]/95 via-[#0B0A0C]/70 to-transparent px-2 pb-1.5 pt-3">
                  <div className="font-mono-num text-[9px] leading-tight text-[#D4A44A]">
                    {spectacleImperatorLine}
                  </div>
                  <div className="font-mono-num text-[8px] uppercase tracking-wider text-[#C6BAA6]">
                    The Mob: {crowdView.label}
                  </div>
                </div>
              </div>
            )}

            {/* Arena show HUD: the card bill (spectacle only), the live crowd and the barker */}
            {isArenaCard && (
              <>
                <div className={`absolute left-1/2 -translate-x-1/2 pointer-events-none w-full max-w-3xl px-4 space-y-1 z-10 md:pr-80 ${combat.spectacle ? 'top-3' : 'top-14'} ${stageHudHidden ? 'invisible' : ''}`}>
                  {combat.spectacle && (
                    <div
                      data-testid="arena-stage-bill"
                      className="flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 rounded border border-[#3B322B] bg-[#0B0A0C]/85 px-3 py-1 text-center font-mono-num text-[10px] leading-tight"
                    >
                      <span className="text-[#C6BAA6]">
                        {showHeading} · {showFighterLine}
                      </span>
                      <span aria-hidden="true" className="text-[#5E5548]">·</span>
                      <span className="text-[#E6C7F5]">
                        {spectacleCard?.crowd ||
                          (arenaShow ? 'The crowd settles in — the sand will decide.' : '')}
                      </span>
                      <span aria-hidden="true" className="text-[#5E5548]">·</span>
                      <span className="text-[#D4A44A]">{spectacleImperatorLine}</span>
                      {patronAsk && (
                        <>
                          <span aria-hidden="true" className="text-[#5E5548]">·</span>
                          <span
                            data-testid="arena-stage-bill-patron"
                            data-request-id={patronAsk.requestId}
                            className="text-[#E0B04E]"
                          >
                            Patron {patronAsk.patronName}: {patronAsk.conditionLine}
                          </span>
                        </>
                      )}
                    </div>
                  )}
                  {/* The mob's live meter, folded onto one slim line: verdict, the
                      three counters and the quote. Same test id, data attributes
                      and copy as before — only the layout is compact so the
                      Action view shows the arena instead of three stacked boxes. */}
                  <div
                    data-testid="crowd-meter"
                    data-fervor={crowd.fervor}
                    data-boredom={crowd.boredom}
                    data-bloodlust={crowd.bloodlust}
                    data-verdict={crowdView.id}
                    className="rounded border border-[#2B241E] bg-[#0B0A0C]/82 px-3 py-1 text-left"
                  >
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 font-mono-num text-[10px] uppercase tracking-wider">
                      <span className="shrink-0 text-[#F5DBA0]">The Mob · {crowdView.label}</span>
                      <span className="inline-flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                        {(
                          [
                            ['fervor', crowd.fervor, '#D4A44A'],
                            ['boredom', crowd.boredom, '#8E8476'],
                            ['bloodlust', crowd.bloodlust, '#B83232'],
                          ] as Array<[string, number, string]>
                        ).map(([label, value, color]) => (
                          <span key={label} className="inline-flex items-center gap-1">
                            <span className="text-[9px] text-[#A39887] uppercase">{label}</span>
                            <span className="inline-block h-1 w-12 overflow-hidden rounded bg-[#17141C]">
                              <span
                                className="block h-full"
                                style={{ width: `${value}%`, backgroundColor: color }}
                              />
                            </span>
                            <span className="w-5 text-right text-[9px] text-[#C6BAA6]">{value}</span>
                          </span>
                        ))}
                      </span>
                      <span className="ml-auto max-w-[45%] truncate normal-case tracking-normal text-[#8E8476]">
                        {crowdView.line}
                      </span>
                    </div>
                    {!terminalPhase && !verdictGiven && verdictPreviews.humiliate.chant && (
                      <div
                        data-testid="crowd-chant-forecast"
                        data-chant={verdictPreviews.humiliate.chant}
                        className="mt-0.5 text-[10px] italic text-[#B9A98F]"
                      >
                        {VERDICT_CHANT_LINES[verdictPreviews.humiliate.chant]}
                      </div>
                    )}
                  </div>
                  {/* Wave 10 — the stage Crowd Surge pill. Only while the surge
                      is live and the stage HUD is showing (Action/Close/Top/
                      Cinematic), so the dedicated Imperator/Crowd clean shots
                      stay clear. It renders in the top briefing stack below
                      the card bill and crowd meter (never on top of them or
                      the Barker's Box), is pointer-events-none, sits at the
                      HUD's z-10 (below the z-20/30 controls and modals) and
                      has a static gold glow with no animation, so reduced
                      motion needs no special case. */}
                  {arenaShow && momentumView?.surgeActive && !stageHudHidden && (
                    <div
                      data-testid="arena-crowd-surge"
                      role="status"
                      className="pointer-events-none flex justify-center pt-0.5"
                    >
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F0C165] bg-gradient-to-r from-[#4A1410]/95 via-[#2A1508]/95 to-[#4A1410]/95 px-3 py-1 font-display text-[11px] font-bold uppercase tracking-[0.18em] text-[#FFE6A3] shadow-[0_0_18px_rgba(255,190,80,0.75),0_0_36px_rgba(220,64,36,0.5)] [text-shadow:0_0_10px_rgba(255,200,90,0.8)]">
                        <span aria-hidden="true">✦</span>
                        CROWD SURGE — {Math.ceil(momentumView.surgeRemainingMs / 1000)}s
                      </span>
                    </div>
                  )}
                </div>
                {combat.spectacle && spectacleIntro && (
                  <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#05060a]/75 px-6 text-center">
                    <div className="font-display text-2xl md:text-4xl text-[#F5DBA0] tracking-widest uppercase">
                      {showHeading}
                    </div>
                    <div className="font-mono-num text-[11px] md:text-xs text-[#3EE8D2] mt-3 uppercase tracking-[0.3em]">
                      {showFighterLine}
                    </div>
                    <div className="font-mono-num text-[10px] text-[#A39887] mt-2">
                      {isOwnSpectacle ? 'Your own blood on the sand — a lethal spectacle card' : 'A lethal card — the sand decides'}
                    </div>
                  </div>
                )}
                {finisherBanner && (
                  <>
                    {/* Finisher Beat II — the held breath is framed like a film
                        still: soft bars top and bottom plus a vignette, gone
                        again with the banner. Display only, no pointer events,
                        no animation, so reduced motion needs no special case
                        (the hold itself is skipped there). */}
                    <div
                      aria-hidden="true"
                      data-testid="finisher-letterbox"
                      className="pointer-events-none absolute inset-0 z-20"
                    >
                      <div className="absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-black via-black/80 to-transparent" />
                      <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black via-black/80 to-transparent" />
                      <div className="absolute inset-0 shadow-[inset_0_0_90px_rgba(0,0,0,0.55)]" />
                    </div>
                    <div
                      data-testid="finisher-banner"
                      role="status"
                      aria-live="polite"
                      className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center"
                    >
                      <span className="font-display text-4xl md:text-6xl tracking-[0.5em] text-[#F5DBA0] drop-shadow-[0_0_18px_rgba(212,164,74,0.55)]">
                        MORS
                      </span>
                    </div>
                  </>
                )}
                {/* The Barker's Box: the praeco's curated feed (bottom sheet on narrow) */}
                <div
                  data-testid="barker-box"
                  className={`pointer-events-auto absolute inset-x-3 bottom-3 z-20 space-y-1.5 rounded border border-[#3B322B] bg-[#0B0A0C]/90 px-2.5 py-2 md:inset-x-auto md:right-3 md:bottom-auto md:w-80 ${combat.spectacle ? 'md:top-3' : 'md:top-16'} ${stageHudHidden ? 'invisible pointer-events-none' : ''}`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-display text-[10px] uppercase tracking-widest text-[#C89B54]">
                      Barker’s Box
                    </span>
                    <button
                      type="button"
                      data-testid="spectacle-chronicle-toggle"
                      aria-expanded={chronicleOpen}
                      onClick={() => setChronicleOpen((open) => !open)}
                      className="font-mono-num text-[9px] uppercase tracking-wider text-[#8E8476] hover:text-[#C6BAA6]"
                    >
                      Chronicle {chronicleOpen ? '▾' : '▸'}
                    </button>
                  </div>
                  {barkerFeed.length === 0 ? (
                    <p className="font-mono-num text-[10px] text-[#8E8476]">
                      The praeco clears his throat…
                    </p>
                  ) : (
                    <div className="space-y-1">
                      {barkerFeed.slice(-VISIBLE_BARKER_LINES).map((beat) => (
                        <p
                          key={beat.id}
                          data-testid="barker-line"
                          data-beat={beat.kind}
                          data-speaker={beat.speaker}
                          className={`border-l-2 pl-2 font-mono-num text-[10px] leading-snug ${BARKER_SPEAKER_CLASS[beat.speaker]}`}
                        >
                          {beat.text}
                        </p>
                      ))}
                    </div>
                  )}
                  {/* The raw engine log stays mounted, collapsed behind the Chronicle toggle */}
                  <div
                    data-testid="spectacle-chronicle"
                    className={chronicleOpen ? 'space-y-1 border-t border-[#2B241E] pt-1' : 'hidden'}
                  >
                    {combat.logs.slice(0, 5).map((entry) => (
                      <div
                        key={entry.id}
                        data-testid="spectacle-log-entry"
                        className={`font-mono-num text-[10px] leading-snug ${
                          entry.tone === 'combo'
                            ? 'text-[#F5DBA0]'
                            : entry.tone === 'warning'
                              ? 'text-[#F08E8E]'
                              : entry.tone === 'victory'
                                ? 'text-[#7CE0C9]'
                                : 'text-[#C6BAA6]'
                        }`}
                      >
                        <span className="text-[#8E8476] mr-1.5">T{entry.turn}</span>
                        {entry.text}
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* Top-left Mode & Attack Preview Pill */}
            <div data-arena-theatre-hud='true' className={`pointer-events-none absolute top-2.5 left-2.5 right-2.5 flex flex-wrap items-center justify-between gap-2 z-10 ${stageHudHidden ? 'invisible' : ''}`}>
              <div className="bg-[#0B0A0C]/88 border border-[#3B322B] rounded px-2.5 py-1 text-[11px] font-mono-num text-[#EAE1D0]">
                {combat.spectacle
                  ? arenaShow
                    ? `Real-Time Show — ${(arenaShow.elapsedMs / 1000).toFixed(1)}s · round ${arenaShow.liveMarket.round} — the sand decides; intervene below`
                    : 'Spectacle Bout — the mob decides; intervene from the side panel'
                  : moveMode
                    ? `Move Mode: Click any highlighted tile (${reachableTiles.length} reachable)`
                    : selectedAbility
                      ? `Armed: ${selectedAbility.name} (${selectedAbility.apCost} AP, Range ${effectiveRange}) — Click an ENEMY`
                      : 'Select Move or an Ability [1–4]'}
              </div>
              {combat.companionBuffActive && (
                <div className="bg-[#0C2124]/90 border border-[#3EE8D2]/50 rounded px-2.5 py-1 text-[11px] font-mono-num text-[#66CCB5] font-semibold">
                  Targeting Lock +25% DMG
                </div>
              )}
            </div>

            {/* Bottom Attack Preview Strip */}
            {!combat.spectacle && !combat.arenaShow && attackPreview && previewTarget && (
              <div
                data-testid="attack-preview"
                data-target-id={previewTarget.id}
                data-damage={attackPreview.damage}
                data-pinned={previewPinned}
                // On a coarse pointer a pinned target follows the viewport (the
                // enemy card that was tapped may be far below the 3D stage), so
                // the preview + Strike stay in reach wherever the player is.
                className={`pointer-events-none absolute bottom-2.5 left-2.5 right-2.5 z-10 flex justify-center ${
                  previewPinned
                    ? 'pointer-coarse:fixed pointer-coarse:bottom-2 pointer-coarse:z-40'
                    : ''
                }`}
              >
                <div className="bg-[#0B0A0C]/90 border border-[#5B4830] rounded px-3 py-1.5 flex flex-wrap items-center gap-2 text-xs text-[#EAE1D0]">
                  <span className="font-display text-[#F5DBA0]">Target: {previewTarget.name}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-num text-[#E06D44] font-semibold">
                    Est. {attackPreview.damage} DMG
                  </span>
                  <span
                    data-testid="attack-preview-hp"
                    className="font-mono-num text-[11px] text-[#C6BAA6]"
                  >
                    HP {previewTarget.hp}/{previewTarget.maxHp} → est.{' '}
                    {Math.max(0, previewTarget.hp - attackPreview.damage)}
                  </span>
                  {attackPreview.combo && (
                    <span className="font-display font-bold text-[#7CE0C9]">
                      COMBO: {attackPreview.combo.name}
                    </span>
                  )}
                  {attackPreview.highGround && (
                    <span className="text-[11px] text-[#F5DBA0]">
                      High Ground +25%
                      {attackPreview.highGroundBonusPct > 0 && ` · Rampart +${attackPreview.highGroundBonusPct}%`}
                    </span>
                  )}
                  {attackPreview.flanking && <span className="text-[11px] text-[#7CE0C9]">Flank +35%</span>}
                  {attackPreview.exposed && <span className="text-[11px] text-[#F5DBA0]">Exposed +25%</span>}
                  {previewPinned && (
                    <span className="font-mono-num text-[10px] text-[#C89B54]">
                      Target pinned — Strike or tap again to commit
                    </span>
                  )}
                  {!moveMode && combat.phase === 'player' && (
                    <button
                      type="button"
                      data-testid="attack-preview-strike"
                      onClick={() => commitEnemyStrike(previewTarget)}
                      className="pointer-events-auto ml-1 px-2.5 py-1 rounded border border-[#D4A44A] bg-[#2A2114] text-[#F5DBA0] text-[10px] font-display font-bold uppercase tracking-wider hover:bg-[#3A2C18] transition-colors"
                    >
                      Strike
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Spectacle interventions: dose own, sabotage theirs, shape the show */}
          {combat.spectacle && combat.phase === 'player' && (
            <div data-arena-theatre-controls='true' className="px-5 pb-4 space-y-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-mono-num text-[10px] uppercase tracking-wider text-[#7CE0C9] mr-1">
                  Dose {spectacleLeadName}:
                </span>
                {canDoseOnSand ? (
                  (['alcohol', 'soma', 'nectar', 'dust'] as const).map((substance) => {
                    const used = spectacleDosesUsed(substance);
                    const capped = used >= SPECTACLE_DOSE_CAP;
                    return (
                      <button
                        key={substance}
                        type="button"
                        data-testid={`spectacle-dose-${substance}`}
                        onClick={() => onSpectacleDose(substance)}
                        disabled={capped}
                        title={
                          capped
                            ? `${substance} dose cap reached this bout (${used}/${SPECTACLE_DOSE_CAP}).`
                            : `Dose ${used + 1} of ${SPECTACLE_DOSE_CAP} for ${spectacleLeadName}.`
                        }
                        className="px-2.5 py-1 rounded border border-[#3DA68F] bg-[#132622] text-[#7CE0C9] text-[10px] font-display uppercase hover:bg-[#1B3530] transition-colors disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-[#132622]"
                      >
                        {substance} · Dose {used}/{SPECTACLE_DOSE_CAP} · {substance === 'alcohol' ? '25 DA' : 'supply'}
                      </button>
                    );
                  })
                ) : (
                  <span data-testid="spectacle-dose-gate" className="font-mono-num text-[10px] text-[#A39887]">
                    {ARENA_DOSE_GATE_MESSAGE}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-mono-num text-[10px] uppercase tracking-wider text-[#F08E8E] mr-1">
                  Sabotage {spectacleSabotageTargetName}:
                </span>
                {(['chemical', 'alcohol', 'comfort'] as const).map((method) => (
                  <button
                    key={method}
                    type="button"
                    data-testid={`spectacle-sabotage-${method}`}
                    onClick={() => onSpectacleSabotage(method)}
                    className="px-2.5 py-1 rounded border border-[#7A3030] bg-[#1F1215] text-[#F08E8E] text-[10px] font-display uppercase hover:bg-[#2A181B] transition-colors"
                  >
                    {method} · {method === 'comfort' ? '150 DA' : '120 DA'}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-1.5 border-t border-[#2B241E] pt-2">
                <span className="font-mono-num text-[10px] uppercase tracking-wider text-[#D4A44A] mr-1">
                  Shape the show:
                </span>
                {SPECTACLE_BEASTS.map((beast) => {
                  const cost = SPECTACLE_INTERVENTION_COSTS[`unleash_${beast}`];
                  const blocked = !onSpectacleUnleashBeast
                    ? 'The sands await an imperial order.'
                    : (beastAvailability.reason ??
                      (campaign.dinarii < cost ? `Loosing a ${beast} costs ${cost} DA.` : null));
                  return (
                    <button
                      key={beast}
                      type="button"
                      data-testid={`spectacle-unleash-${beast}`}
                      disabled={Boolean(blocked)}
                      title={blocked ?? `Loose a ${beast} onto the sand for ${cost} DA — +3 Suspicion, −4 Ethics`}
                      onClick={() => onSpectacleUnleashBeast?.(beast)}
                      className="px-2.5 py-1 rounded border border-[#6B4A22] bg-[#221810] text-[#E0B04E] text-[10px] font-display uppercase hover:bg-[#2E2116] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    >
                      unleash {beast} · {cost} DA
                    </button>
                  );
                })}
                {(['laurels', 'chant'] as const).map((kind) => {
                  const cost =
                    kind === 'laurels'
                      ? SPECTACLE_INTERVENTION_COSTS.mob_laurels
                      : SPECTACLE_INTERVENTION_COSTS.mob_chant;
                  const bought = spectacleMobBought(combat, kind);
                  const blocked = !onSpectacleBuyMob
                    ? 'The sands await an imperial order.'
                    : bought
                      ? kind === 'laurels'
                        ? 'The mob has already been wined this bout.'
                        : 'The mob has already chanted for the house this bout.'
                      : (mobAvailability.reason ??
                        (campaign.dinarii < cost ? `The mob costs ${cost} DA.` : null));
                  return (
                    <button
                      key={kind}
                      type="button"
                      data-testid={`spectacle-mob-${kind}`}
                      disabled={Boolean(blocked)}
                      title={
                        blocked ??
                        (kind === 'laurels'
                          ? 'Scatter laurels: +15% house damage and move speed for 12s, +18 crowd fervor, +4 Ethics'
                          : 'The mob chants: +20% house attack speed and +15% move speed for 12s, +2 Suspicion')
                      }
                      onClick={() => onSpectacleBuyMob?.(kind)}
                      className="px-2.5 py-1 rounded border border-[#3DA68F] bg-[#102220] text-[#7CE0C9] text-[10px] font-display uppercase hover:bg-[#173029] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    >
                      mob {kind} · {cost} DA
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Spectacle outcome: the verdict card, the thumbs, then one action */}
          {combat.spectacle && (combat.phase === 'victory' || combat.phase === 'defeat') && (
            <div data-arena-theatre-outcome='true' className="px-5 pb-5 flex flex-col items-center gap-2"
              ref={verdictSheetRef}
              role={verdictSheetOpen ? 'dialog' : undefined}
              aria-modal={verdictSheetOpen ? 'true' : undefined}
              aria-labelledby={verdictSheetOpen ? VERDICT_SHEET_TITLE_ID : undefined}
              data-verdict-sheet={verdictSheetOpen ? 'true' : undefined}
            >
              {/* W2-A11Y-100 — in the clean theatre the outcome strip IS the
                  verdict sheet: one dialog box with its own heading, close
                  button, verdict card, thumbs and conclude action. */}
              {verdictSheetOpen && (
                <div className="mb-1 flex w-full items-center justify-between gap-3">
                  <h2
                    id={VERDICT_SHEET_TITLE_ID}
                    data-verdict-sheet-heading='true'
                    tabIndex={-1}
                    className="font-display text-sm uppercase tracking-[0.25em] text-[#F5DBA0] outline-none focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-[#D4A44A]"
                  >
                    The Verdict
                  </h2>
                  <button
                    type="button"
                    data-testid="arena-overlay-close"
                    aria-label="Close verdict sheet"
                    onClick={() => setArenaOverlay(null)}
                    className="px-2 py-1 rounded border border-[#342C26] text-[#C6BAA6] hover:border-[#6B573C] text-xs"
                  >
                    ✕
                  </button>
                </div>
              )}
              {isArenaTrial ? (
                <div
                  data-testid="spectacle-verdict"
                  data-trial="true"
                  data-verdict={combat.spectacleVerdict ?? 'pending'}
                  className="w-full max-w-2xl rounded-md border border-[#D4A44A]/60 bg-[#0B0A0C]/92 px-4 py-3 space-y-2"
                >
                  <div className="font-display text-lg tracking-[0.3em] text-[#F5DBA0] uppercase">
                    Trial of the Thumb
                  </div>
                  <p className="font-serif text-[13px] leading-relaxed text-[#EAE1D0]">
                    {combat.phase === 'victory'
                      ? verdictGiven
                        ? 'The rite is complete. Your thumb has been read; take this verdict back to the inquiry docket.'
                        : 'The house has carried the day. The fallen await your thumb — spare their blood or let the tiers laugh.'
                      : 'The house is beaten, but this trial takes no heads and marks no career. Return to the inquiry docket when you are ready.'}
                  </p>
                  <p className="font-mono-num text-[10px] text-[#C6BAA6]">
                    {combat.phase === 'victory' && !verdictGiven
                      ? 'This is a nonlethal rite — the slay thumb is refused here. Choose spare or humiliate to finish it.'
                      : 'The Examinator-III inquiries and the campaign beyond them remain exactly where you left them.'}
                  </p>
                </div>
              ) : grade ? (
                <div
                  data-testid="spectacle-verdict"
                  data-grade={grade.grade}
                  data-spectacle={grade.spectacle}
                  data-purse-bonus={grade.bonusDinarii}
                  data-verdict={grade.verdict}
                  className="w-full max-w-2xl rounded-md border border-[#5B4830] bg-[#0B0A0C]/92 px-4 py-3 space-y-2"
                >
                  <div>
                    <div className="font-display text-lg tracking-[0.3em] text-[#F5DBA0] uppercase">
                      {grade.latinLabel}
                    </div>
                    <div className="font-mono-num text-[10px] uppercase tracking-wider text-[#C89B54]">
                      {grade.label} · {grade.verdictLine}
                    </div>
                  </div>
                  <div className="font-mono-num text-[10px] text-[#D4A44A]">{grade.imperatorLine}</div>
                  {spectacleResultLine && (
                    <div className="font-mono-num text-[10px] text-[#C6BAA6]">{spectacleResultLine}</div>
                  )}
                  {crowdDemandResult}
                  {wagerResultBlock('spectacle-wager-result')}
                </div>
              ) : (
                (spectacleResultLine || crowdDemandResult || wagerTerminalView) && (
                  <div className="max-w-2xl text-center">
                    {spectacleResultLine && (
                      <>
                        <div className="font-mono-num text-[11px] text-[#F5DBA0]">{spectacleResultLine}</div>
                        <div className="font-mono-num text-[10px] text-[#D4A44A] mt-1">
                          {spectacleImperatorLine}
                        </div>
                      </>
                    )}
                    {crowdDemandResult}
                    {wagerResultBlock('spectacle-wager-result')}
                  </div>
                )
              )}
              <div data-arena-theatre-actions='true' className="flex flex-col items-center gap-2">
              {combat.phase === 'victory' && onSpectacleVerdict && (
                <div className="flex flex-col items-center gap-1.5">
                  {patronAsk && (
                    <div
                      data-testid="spectacle-verdict-patron"
                      data-request-id={patronAsk.requestId}
                      data-required-verdict={patronAsk.requiredVerdict ?? ''}
                      data-defiance-favor={patronAsk.requiredVerdict ? PATRON_DEFIANCE_FAVOR : undefined}
                      className="max-w-2xl rounded border border-[#E0B04E]/60 bg-[#17110A]/90 px-3 py-1.5 text-center font-mono-num text-[11px] text-[#F5DBA0]"
                    >
                      <span className="uppercase tracking-wider text-[#C89B54]">
                        {patronAsk.patronName} asks
                      </span>{' '}
                      <span>{patronAsk.conditionLine}.</span>{' '}
                      {patronAsk.requiredVerdict && (
                        <span className="text-[#C6BAA6]">
                          Give the thumb they named, or the patron will not forget.
                        </span>
                      )}
                    </div>
                  )}
                  {!verdictGiven && verdictPreviews.humiliate.chant && (
                    <div
                      data-testid="spectacle-verdict-chant"
                      data-chant={verdictPreviews.humiliate.chant}
                      data-chant-favour={verdictPreviews.humiliate.chantFavour}
                      className="max-w-2xl rounded border border-[#D4A44A]/50 bg-[#1A1409]/85 px-3 py-1.5 text-center font-mono-num text-[11px] text-[#F5DBA0]"
                    >
                      <span className="uppercase tracking-wider text-[#C89B54]">The tiers chant</span>{' '}
                      <span className="text-[#F5DBA0]">“{verdictPreviews.humiliate.chantLine}”</span>{' '}
                      <span className="text-[#C6BAA6]">
                        — give the thumb they call for, and the tiers will remember it; deny them and they will not forget.
                      </span>
                    </div>
                  )}
                  <div className="flex flex-wrap items-center justify-center gap-1.5">
                    <span className="font-mono-num text-[10px] uppercase tracking-wider text-[#C89B54] mr-1">
                      The Thumbs:
                    </span>
                    <button
                      type="button"
                      data-testid="spectacle-verdict-spare"
                      data-favour={verdictGiven ? undefined : verdictPreviews.spare.favour}
                      data-satiety={verdictGiven ? undefined : verdictPreviews.spare.satiety}
                      data-chant={verdictGiven ? undefined : verdictPreviews.spare.chant}
                      data-chant-favour={verdictGiven ? undefined : verdictPreviews.spare.chantFavour}
                      disabled={verdictGiven}
                      title={verdictGiven ? 'The thumbs have already been given.' : 'Spare the fallen — thumb up.'}
                      onClick={() => onSpectacleVerdict('spare')}
                      className="flex flex-col items-center gap-0.5 px-3 py-1 rounded border border-[#3DA68F] bg-[#132622] text-[#7CE0C9] text-[10px] font-display uppercase hover:bg-[#1B3530] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    >
                      <span>Spare the fallen — thumb up</span>
                    </button>
                    <button
                      type="button"
                      data-testid="spectacle-verdict-slay"
                      data-favour={verdictGiven || isArenaTrial ? undefined : verdictPreviews.slay.favour}
                      data-satiety={verdictGiven || isArenaTrial ? undefined : verdictPreviews.slay.satiety}
                      data-chant={verdictGiven || isArenaTrial ? undefined : verdictPreviews.slay.chant}
                      data-chant-favour={verdictGiven || isArenaTrial ? undefined : verdictPreviews.slay.chantFavour}
                      disabled={verdictGiven || isArenaTrial}
                      title={
                        verdictGiven
                          ? 'The thumbs have already been given.'
                          : isArenaTrial
                            ? 'This is a nonlethal rite: the downward thumb is forbidden.'
                            : 'Slay the fallen — thumb down.'
                      }
                      onClick={() => onSpectacleVerdict('slay')}
                      className="flex flex-col items-center gap-0.5 px-3 py-1 rounded border border-[#7A3030] bg-[#1F1215] text-[#F08E8E] text-[10px] font-display uppercase hover:bg-[#2A181B] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    >
                      <span>{isArenaTrial ? 'The rite forbids the downward thumb' : 'Slay the fallen — thumb down'}</span>
                    </button>
                    <button
                      type="button"
                      data-testid="spectacle-verdict-humiliate"
                      data-favour={verdictGiven ? undefined : verdictPreviews.humiliate.favour}
                      data-satiety={verdictGiven ? undefined : verdictPreviews.humiliate.satiety}
                      data-chant={verdictGiven ? undefined : verdictPreviews.humiliate.chant}
                      data-chant-favour={verdictGiven ? undefined : verdictPreviews.humiliate.chantFavour}
                      disabled={verdictGiven}
                      title={verdictGiven ? 'The thumbs have already been given.' : 'Humiliate the fallen — thumb sideways.'}
                      onClick={() => onSpectacleVerdict('humiliate')}
                      className="flex flex-col items-center gap-0.5 px-3 py-1 rounded border border-[#D77AA8] bg-[#2A1524] text-[#FFB3D6] text-[10px] font-display uppercase hover:bg-[#3A1D32] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    >
                      <span>Humiliate the fallen — thumb sideways</span>
                    </button>
                  </div>
                </div>
              )}
              {/* W2-LORE-101-01 — the thumbs speak prose. Every price, payout and
                  grade figure lives in this one closed reckoning, above Conclude. */}
              <details
                data-testid="spectacle-verdict-reckoning"
                className="w-full max-w-2xl rounded border border-[#3B322B] bg-[#0B0A0C]/85 px-3 py-1.5 font-mono-num text-[10px] leading-relaxed text-[#C6BAA6]"
              >
                <summary className="cursor-pointer select-none text-center text-[10px] uppercase tracking-wider text-[#C89B54] hover:text-[#F5DBA0]">
                  Read the reckoning
                </summary>
                <div className="mt-2 space-y-2">
                  {isArenaTrial && (
                    <div data-testid="spectacle-verdict-trial-meta" className="text-center">
                      A nonlethal vetting rite · no purse · no XP · no career marked
                    </div>
                  )}
                  {!isArenaTrial && grade && (
                    <div data-testid="spectacle-verdict-grade-math" className="text-center space-y-0.5">
                      <div>
                        BASE {purseBase} DA ×{grade.purseMultiplier.toFixed(2)} ={' '}
                        {grade.bonusDinarii > 0 ? `+${grade.bonusDinarii}` : '+0'} DA
                      </div>
                      <div>
                        Fervor {signed(grade.fervorDelta)} · Fame {signed(grade.fameDelta)} ({fameTotal})
                      </div>
                      <div>Spectacle {grade.spectacle}/100</div>
                      {grade.humiliationLine && (
                        <div data-testid="arena-humiliation-reaction" className="text-[#F08E8E]">
                          {grade.humiliationLine}
                          {grade.humiliationFavor
                            ? ` Throne favour ${grade.humiliationFavor > 0 ? '+' : ''}${grade.humiliationFavor}.`
                            : ''}
                        </div>
                      )}
                    </div>
                  )}
                  {combat.phase === 'victory' && onSpectacleVerdict && (
                    <div data-testid="spectacle-verdict-prices" className="space-y-2 text-left">
                      {!isArenaTrial && (
                        <div data-testid="spectacle-verdict-price-spare" data-verdict="spare">
                          <div className="uppercase tracking-wider text-[#7CE0C9]">
                            Spare the fallen — thumb up · +4 Ethics, −2 Dominance, −4 Suspicion unless the Imperator is sadistic
                          </div>
                          {!verdictGiven && (
                            <div data-testid="spectacle-verdict-spare-favour" className="text-[#9AD8C9]">
                              {verdictFavourLine(verdictPreviews.spare)}
                            </div>
                          )}
                          {patronNamedThumb === 'spare' && (
                            <div className="text-[#E0B04E]">
                              patron −{PATRON_DEFIANCE_FAVOR} if refused
                            </div>
                          )}
                          <div className="text-[#9C9283]">
                            {'Spare the fallen: +4 Ethics, −2 Dominance, and −4 Suspicion unless the Imperator is sadistic. Favour pays +8 satiety when the tiers chant for mercy (+14 with the +6 chant), −10 satiety otherwise, and −4 when they chant for another thumb.'}
                          </div>
                        </div>
                      )}
                      {!isArenaTrial && (
                        <div data-testid="spectacle-verdict-price-slay" data-verdict="slay">
                          <div className="uppercase tracking-wider text-[#F08E8E]">
                            Slay the fallen — thumb down · −6 Ethics, +3 Tyranny
                          </div>
                          {!verdictGiven && (
                            <div data-testid="spectacle-verdict-slay-favour" className="text-[#F2B6B6]">
                              {verdictFavourLine(verdictPreviews.slay)}
                            </div>
                          )}
                          {patronNamedThumb === 'slay' && (
                            <div className="text-[#E0B04E]">
                              patron −{PATRON_DEFIANCE_FAVOR} if refused
                            </div>
                          )}
                          <div className="text-[#9C9283]">
                            {'Slay the fallen: −6 Ethics, +3 Tyranny, and the body queued for the Libitinarius. Favour pays satiety +14 → +10 → +6 → +4 as the mob sates, plus +6 when the tiers bay for blood (−4 when they do not).'}
                          </div>
                        </div>
                      )}
                      {isArenaTrial && (
                        <div data-testid="spectacle-verdict-price-slay" data-verdict="slay">
                          <div className="uppercase tracking-wider text-[#F08E8E]">
                            The rite forbids the downward thumb
                          </div>
                          <div className="text-[#9C9283]">
                            {'Trial of the Thumb is nonlethal: the slay thumb is refused. Spare the fallen or humiliate them.'}
                          </div>
                        </div>
                      )}
                      <div data-testid="spectacle-verdict-price-humiliate" data-verdict="humiliate">
                        <div className="uppercase tracking-wider text-[#FFB3D6]">
                          humiliate · rivals −2 atk / −1 arm
                        </div>
                        <div className="text-[#FFD0E6]">
                          Humiliate — inner cost: −2 Ethics · +2 Dominance · +1 Tyranny. On the next arena card the rivals&apos; side enters shaken: −2 attack, −1 armour. Spectacle rises.
                        </div>
                        {!verdictGiven && (
                          <div data-testid="spectacle-verdict-humiliate-favour" className="text-[#FFD0E6]">
                            {verdictFavourLine(verdictPreviews.humiliate)}
                          </div>
                        )}
                        {patronNamedThumb === 'humiliate' && (
                          <div className="text-[#E0B04E]">
                            patron −{PATRON_DEFIANCE_FAVOR} if refused
                          </div>
                        )}
                        <div className="text-[#9C9283]">
                          {'Humiliate the fallen: dress them in random comedy rigs, spare their blood, and let the crowd roar with laughter. On the next arena card the rivals\' side enters shaken: −2 attack, −1 armour. Spectacle rises. Favour pays satiety +16 → +10 → +6 → +4 as the mob sates, plus +6 when the tiers want a jest (−4 when they do not).'}
                        </div>
                      </div>
                    </div>
                  )}
                  {patronAsk?.requiredVerdict && (
                    <div data-testid="spectacle-verdict-patron-price" className="text-center text-[#E0B04E]">
                      Give the thumb they named, or the patron takes −{PATRON_DEFIANCE_FAVOR} favour.
                    </div>
                  )}
                </div>
              </details>
              {combat.phase === 'victory' && verdictReceipt && (
                <div
                  data-testid="spectacle-verdict-receipt"
                  data-verdict={verdictReceipt.choice}
                  data-streak={verdictReceipt.streak}
                  data-satiety={verdictReceipt.satiety}
                  data-chant={verdictReceipt.chant ?? ''}
                  data-chant-matched={verdictReceipt.chantMatched ? 'true' : 'false'}
                  data-chant-favour={verdictReceipt.chantFavour}
                  data-favour={verdictReceipt.favour}
                  data-applied-favour={verdictReceipt.applied.fervor}
                  data-favour-before={verdictReceipt.before?.fervor ?? ''}
                  data-favour-after={verdictReceipt.after?.fervor ?? ''}
                  className="w-full max-w-2xl rounded border border-[#5B4830] bg-[#0B0A0C]/92 px-4 py-2 text-center font-mono-num text-[11px] text-[#EAE1D0] space-y-0.5"
                >
                  <div className="uppercase tracking-wider text-[#C89B54]">
                    The mob remembers ·{' '}
                    {verdictReceipt.choice === 'slay'
                      ? 'MORS'
                      : verdictReceipt.choice === 'humiliate'
                        ? 'HUMILIATION'
                        : 'MERCY'}
                  </div>
                  <div data-testid="spectacle-verdict-belief" data-verdict-belief={verdictReceipt.choice} className="text-[#F5DBA0]">
                    {verdictBeliefLine(verdictReceipt.choice)}
                  </div>
                  <div data-testid="spectacle-verdict-receipt-favour" className="text-[#F5DBA0]">
                    {verdictReceipt.chant
                      ? verdictReceipt.chantMatched
                        ? `They chanted that ${verdictReceipt.chantLine} — and the thumb obeyed.`
                        : `They chanted that ${verdictReceipt.chantLine} — and the thumb refused them.`
                      : 'No chant rose from the tiers.'}{' '}
                    {verdictSated ? 'They have tasted this before, and it sates them.' : ''}{' '}
                    {verdictReceipt.applied.fervor !== verdictReceipt.favour
                      ? 'The sand could hold no more of their fever.'
                      : ''}
                  </div>
                  {verdictReceipt.before && verdictReceipt.after && (
                    <div data-testid="spectacle-verdict-receipt-crowd" className="text-[10px] text-[#C6BAA6]">
                      {verdictReceipt.after.fervor > verdictReceipt.before.fervor
                        ? 'The tiers leave warmer than they came.'
                        : verdictReceipt.after.fervor < verdictReceipt.before.fervor
                          ? 'The tiers leave colder than they came.'
                          : 'The tiers leave as they came.'}{' '}
                      {verdictReceipt.after.boredom < verdictReceipt.before.boredom
                        ? 'Their boredom lifts.'
                        : verdictReceipt.after.boredom > verdictReceipt.before.boredom
                          ? 'Boredom settles over them.'
                          : ''}{' '}
                      {verdictReceipt.after.bloodlust > verdictReceipt.before.bloodlust
                        ? 'Their bloodlust runs hotter.'
                        : verdictReceipt.after.bloodlust < verdictReceipt.before.bloodlust
                          ? 'Their bloodlust cools.'
                          : ''}
                    </div>
                  )}
                </div>
              )}
              {combat.phase === 'victory' && combat.spectacleVerdict === 'humiliate' && combat.spectacleHumiliations && combat.spectacleHumiliations.length > 0 && (
                <div data-testid="spectacle-humiliation-receipt" className="max-w-2xl rounded border border-[#D77AA8]/60 bg-[#2A1524]/80 px-4 py-2 text-center font-mono-num text-[11px] text-[#FFD0E6]">
                  The tiers roar with laughter at {combat.spectacleHumiliations.map((entry) => `${entry.name} — ${entry.propLabel}`).join(' · ')}. No blood is spilled. Spectacle rises.
                </div>
              )}
              <button
                type="button"
                data-testid="combat-conclude"
                disabled={verdictThumbDue}
                title={verdictGateTitle}
                onClick={onConcludeCombat}
                className={`px-6 py-2.5 rounded font-display font-bold text-xs uppercase tracking-wider transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                  combat.phase === 'victory'
                    ? 'bg-[#D4A44A] text-[#0D0B0E] hover:bg-[#E4B860]'
                    : 'bg-[#732B2B] text-[#F5DBA0] hover:bg-[#8C3B3B]'
                }`}
              >
                {combat.phase === 'victory' ? 'The Crowd Roars — Return to the Arena' : 'The Sand Is Silent — Return to the Arena'}
              </button>
              </div>
            </div>
          )}

          {/* Squad Unit Cards (Portraits, AP Pips, HP/Shield, Primes) + Ability Dock */}
          {!combat.spectacle && (
          <div className="gothic-panel rounded-md p-3.5 space-y-3">
            {/* Allied Squad Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {playerUnits.map((u) => {
                const isSelected = selectedUnit?.id === u.id;
                const isControllable = u.controller !== 'npc';
                const portrait = resolvePortraitForUnit(u, campaign);
                const loadout = resolveUnitLoadout(u, campaign);
                const hpPct = Math.max(0, Math.min(100, Math.round((u.hp / Math.max(1, u.maxHp)) * 100)));
                return (
                  <button
                    key={u.id}
                    type="button"
                    data-testid={`combat-unit-${u.id}`}
                    data-unit-name={u.name}
                    data-unit-faction="player"
                    data-weapon={loadout.weapon}
                    data-gear={loadout.gearId ?? 'none'}
                    data-shield={loadout.shield ? 'true' : 'false'}
                    disabled={!isControllable}
                    onClick={() => isControllable && selectUnit(u.id)}
                    className={`flex items-center gap-2.5 p-2 rounded border text-left transition-colors ${
                      isSelected
                        ? 'bg-[#251E18] border-[#E0B04E] text-[#F5DBA0]'
                        : isControllable
                          ? 'bg-[#121016] border-[#342C26] text-[#EAE1D0] hover:border-[#6B573C]'
                          : 'bg-[#0F1116] border-[#2E3142]/70 text-[#A4AEBF] cursor-default'
                    }`}
                  >
                    <img
                      src={portrait}
                      alt={u.name}
                      referrerPolicy="no-referrer"
                      className="w-10 h-10 rounded object-cover border border-[#3B322B] shrink-0"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-display text-xs font-bold truncate">{u.name}</span>
                        {u.prime && (
                          <span
                            className={`font-mono-num text-[9px] uppercase px-1 rounded border ${
                              PRIME_BADGE_STYLE[u.prime] ?? ''
                            }`}
                          >
                            {u.prime.toUpperCase()}
                          </span>
                        )}
                        {u.stunned && (
                          <span className="font-mono-num text-[9px] uppercase px-1 rounded border border-[#3EE8D2] bg-[#0F2426] text-[#8CF5E7]">
                            STUNNED
                          </span>
                        )}
                      </div>

                      {/* HP + Shield Bar */}
                      <div className="flex items-center gap-1">
                        <div className="flex-1 h-1.5 bg-[#09080C] rounded overflow-hidden">
                          <div className="h-full bg-[#3DA68F]" style={{ width: `${hpPct}%` }} />
                        </div>
                        {u.shield > 0 && (
                          <div
                            className="h-1.5 bg-[#3EE8D2] rounded"
                            style={{
                              width: `${Math.min(35, Math.max(10, Math.round((u.shield / Math.max(12, u.maxHp * 0.4)) * 30)))}%`,
                            }}
                          />
                        )}
                      </div>

                      <div
                        data-testid={`combat-unit-status-${u.id}`}
                        data-hp={u.hp}
                        data-max-hp={u.maxHp}
                        data-shield={u.shield}
                        data-prime={u.prime ?? ''}
                        data-ap={u.ap}
                        data-max-ap={u.maxAp}
                        className="flex items-center justify-between text-[10px] font-mono-num text-[#C6BAA6]"
                      >
                        <span>
                          HP {u.hp}/{u.maxHp}
                          {u.shield > 0 ? ` +${u.shield} SHD` : ''}
                        </span>
                        {isControllable ? (
                          <span className="flex items-center gap-0.5 text-[#D4A44A]">
                            {Array.from({ length: u.maxAp }).map((_, idx) => (
                              <span
                                key={idx}
                                className={`inline-block w-2 h-2 rounded-full border border-[#D4A44A] ${
                                  idx < u.ap ? 'bg-[#D4A44A]' : 'bg-transparent opacity-35'
                                }`}
                              />
                            ))}
                            <span className="ml-1">
                              {u.ap}/{u.maxAp} AP
                            </span>
                          </span>
                        ) : (
                          <span className="text-[#7CE0C9]">AUTO</span>
                        )}
                      </div>
                      <span
                        data-testid={`combat-loadout-${u.id}`}
                        data-weapon={loadout.weapon}
                    data-gear={loadout.gearId ?? 'none'}
                        data-shield={loadout.shield ? 'true' : 'false'}
                        title="Equipped weapon and shield"
                        className={`inline-flex w-fit items-center gap-1 rounded border px-1.5 py-0.5 font-mono-num text-[9px] uppercase tracking-wide ${
                          loadout.shield
                            ? 'border-[#3DA68F]/60 bg-[#0F2426] text-[#7CE0C9]'
                            : 'border-[#3B322B] bg-[#0F1116] text-[#C6BAA6]'
                        }`}
                      >
                        {loadout.label}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Action Bar: Abilities (1-4) + Move */}
            {combat.phase === 'player' && selectedUnit && (
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-mono-num text-[#A39887]">
                    Active: <strong className="text-[#F5DBA0]">{selectedUnit.name}</strong> at ({selectedUnit.x},{' '}
                    {selectedUnit.y}) · Move:{' '}
                    {selectedUnit.hasMoved ? 'Used' : `${selectedUnit.moveRange} Tiles`}
                  </span>
                  <button
                    type="button"
                    data-testid="combat-move-btn"
                    disabled={selectedUnit.hasMoved || selectedUnit.stunned}
                    onClick={() => {
                      setMoveMode((m) => !m);
                      setLocalSelectedAbilityId(null);
                    }}
                    className={`px-3 py-1.5 rounded text-xs font-display uppercase tracking-wider border transition-colors ${
                      moveMode
                        ? 'bg-[#142622] border-[#3EE8D2] text-[#8CF5E7]'
                        : 'bg-[#131117] border-[#342C26] text-[#EAE1D0] hover:border-[#3DA68F]'
                    } disabled:opacity-40`}
                  >
                    {moveMode
                      ? 'Cancel Move'
                      : selectedUnit.hasMoved
                        ? 'Move Used'
                        : `Move (${selectedUnit.moveRange} Tiles)`}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                  {selectedAbilities.map((ab, idx) => {
                    const isSelected = !moveMode && selectedAbility?.id === ab.id;
                    const canAfford = selectedUnit.ap >= ab.apCost && !selectedUnit.stunned;
                    const rangeWithHg = ab.range + (selectedUnitTile?.terrain === 'high_ground' ? 1 : 0);
                    const inRange =
                      ab.healsTarget || ab.grantsShield
                        ? playerUnits.some((p) => manhattan(selectedUnit.x, selectedUnit.y, p.x, p.y) <= rangeWithHg)
                        : enemyUnits.some((e) => manhattan(selectedUnit.x, selectedUnit.y, e.x, e.y) <= rangeWithHg);
                    return (
                      <button
                        key={ab.id}
                        type="button"
                        data-testid={`combat-ability-${ab.id}`}
                        data-selected={isSelected}
                        disabled={!canAfford}
                        onClick={() => setAbility(ab.id)}
                        className={`p-2.5 rounded border text-left transition-colors ${
                          isSelected
                            ? 'bg-[#261E16] border-[#D4A44A]'
                            : 'bg-[#131117] border-[#342C26] hover:border-[#6B573C]'
                        } disabled:opacity-45`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <ElementIcon element={ab.element} className="w-4 h-4 shrink-0" />
                            <span className="font-display text-xs font-bold text-[#F5DBA0] truncate">
                              [{idx + 1}] {ab.name}
                            </span>
                          </div>
                          <span className="font-mono-num text-[10px] text-[#C89B54] shrink-0">
                            {ab.apCost} AP
                          </span>
                        </div>
                        <p className="text-[10px] text-[#A39887] mt-1 line-clamp-2 leading-snug">
                          {ab.description}
                          {!inRange ? ' (Out of range — move closer)' : ''}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
          )}
        </div>

        {/* Right 4 Columns: Companion Guidance + Swarm Overwatch + Tactical Coordinate Radar + Enemy Intent + Log */}
        {!combat.spectacle && (
        <aside className="xl:col-span-4 flex flex-col gap-3">
          {/* Companion Guidance & Swarm Overwatch Panel */}
          <div
            data-testid="combat-companion-guidance"
            data-battle-quiet='true'
            className="gothic-panel rounded-md p-3.5 space-y-2.5"
          >
            <div className="flex items-start gap-2.5">
              <img
                src={getCharacterPortrait('companion', { companionId: campaign.profile.companionId })}
                alt={companionDef.codeName}
                referrerPolicy="no-referrer"
                className="w-12 h-12 rounded object-cover border border-[#3DA68F]/70 shrink-0"
              />
              <div className="min-w-0">
                <div className="font-display text-xs font-bold text-[#7CE0C9]">
                  {companionDef.codeName} Tactical Link
                </div>
                <div className="text-[10px] text-[#A39887]">{companionDef.councilOrder}</div>
              </div>
            </div>

            {combat.advice && (
              <div data-testid="combat-guidance-advice" className="gothic-surface p-2.5 rounded space-y-1">
                <div className="font-display text-xs font-bold text-[#F5DBA0]">
                  {combat.advice.headline}
                </div>
                <p className="text-[11px] text-[#D4CBB8] leading-snug">{combat.advice.reasoning}</p>
                <p className="text-[10px] italic text-[#8BA8A0] pt-1 border-t border-[#2E2B33]">
                  {combat.advice.lexClause}
                </p>
              </div>
            )}

            <div className="space-y-1.5">
              {!combat.spectator && onActivateCompanionBuff && (
                <button
                  type="button"
                  data-testid="combat-companion-buff-btn"
                  disabled={combat.phase !== 'player' || combat.companionBuffCooldown > 0}
                  onClick={onActivateCompanionBuff}
                  className="w-full px-3 py-2 bg-[#132925] text-[#7CE0C9] border border-[#3DA68F] font-display font-bold text-[11px] uppercase tracking-wider rounded hover:bg-[#1A3832] disabled:opacity-45 transition-colors"
                >
                  {combat.companionBuffCooldown > 0
                    ? `Targeting Lock Recharging (${combat.companionBuffCooldown}T)`
                    : `Apply Buff & ${combat.advice?.suggestedBuffLabel ?? 'Expose Target'}`}
                </button>
              )}

              {onTriggerSwarmOverwatch && (
                <button
                  type="button"
                  data-testid="combat-swarm-overwatch"
                  data-overwatch-charges={combat.swarmOverwatchCharges ?? 0}
                  disabled={
                    (combat.swarmOverwatchCharges ?? 0) <= 0 ||
                    combat.phase !== 'player' ||
                    combat.swarmOverwatchUsedTurn === combat.turn
                  }
                  onClick={onTriggerSwarmOverwatch}
                  className="w-full px-3 py-2 bg-[#102427] text-[#8CF5E7] border border-[#3EE8D2] font-display font-bold text-[11px] uppercase tracking-wider rounded hover:bg-[#16353A] disabled:opacity-45 transition-colors"
                >
                  {(combat.swarmOverwatchCharges ?? 0) > 0
                    ? `Swarm Overwatch Strike · 0 AP (${combat.swarmOverwatchCharges} Left)`
                    : 'Swarm Overwatch — No Swarm Attached'}
                </button>
              )}

              {onToggleAdviceHighlight && (
                <button
                  type="button"
                  data-testid="combat-advice-toggle"
                  onClick={onToggleAdviceHighlight}
                  className={`w-full px-3 py-1.5 text-[11px] font-display uppercase tracking-wider rounded border transition-colors ${
                    combat.showAdviceHighlight
                      ? 'bg-[#261E16] border-[#D4A44A] text-[#F5DBA0]'
                      : 'bg-[#151318] border-[#3B322B] text-[#C6BAA6] hover:border-[#6B573C]'
                  }`}
                >
                  {combat.showAdviceHighlight ? 'Hide Recommended Tiles' : 'Highlight Recommended Move'}
                </button>
              )}
            </div>
          </div>

          {/* Interactive 6x5 Tactical Coordinate Radar (Synced with 3D Tiles) */}
          <div className="gothic-panel rounded-md p-3 space-y-2">
            <div className="flex items-center justify-between text-[10px] font-display uppercase tracking-wider text-[#C89B54]">
              <span>3D Tactical Radar (Click Tile)</span>
              <span className="font-mono-num text-[#8E98AD]">6×5</span>
            </div>
            <div className="grid grid-cols-6 gap-1">
              {combat.tiles.map((tile) => {
                const unit = getUnitAt(combat.units, tile.x, tile.y);
                const isReach = moveMode && reachableTiles.some((r) => r.x === tile.x && r.y === tile.y);
                const isAdv =
                  combat.showAdviceHighlight &&
                  ((combat.advice?.highlightMove?.x === tile.x && combat.advice?.highlightMove?.y === tile.y) ||
                    (combat.advice?.highlightTarget?.x === tile.x &&
                      combat.advice?.highlightTarget?.y === tile.y));
                const isSelected = unit && selectedUnit?.id === unit.id;
                const isAttackable =
                  combat.phase === 'player' &&
                  !moveMode &&
                  selectedUnit &&
                  selectedAbility &&
                  selectedUnit.ap >= selectedAbility.apCost &&
                  selectedAbility.baseDamage > 0 &&
                  unit?.faction === 'enemy' &&
                  manhattan(selectedUnit.x, selectedUnit.y, tile.x, tile.y) <= effectiveRange;

                return (
                  <button
                    key={`${tile.x}-${tile.y}`}
                    type="button"
                    data-testid={`combat-tile-${tile.x}-${tile.y}`}
                    data-tile-x={tile.x}
                    data-tile-y={tile.y}
                    data-inspected={unit?.faction === 'enemy' && inspectedEnemyId === unit.id}
                    title={`(${tile.x},${tile.y}) ${TERRAIN_SHORT_LABEL[tile.terrain]}${unit ? ` — ${unit.name}` : ''}`}
                    onClick={(event) =>
                      clickTile(tile.x, tile.y, {
                        inspectFirst: event.detail === 0 || isCoarsePointer(),
                      })
                    }
                    onFocus={() => {
                      if (pointerFocusRef.current) {
                        pointerFocusRef.current = false;
                        return;
                      }
                      if (unit?.faction === 'enemy') {
                        setHoveredEnemyId(null);
                        setInspectedEnemyId(unit.id);
                      }
                    }}
                    onPointerEnter={(event) => {
                      if (event.pointerType === 'mouse' && unit?.faction === 'enemy') {
                        setHoveredEnemyId(unit.id);
                      }
                    }}
                    onPointerLeave={(event) => {
                      if (event.pointerType === 'mouse') setHoveredEnemyId(null);
                    }}
                    className={`h-9 rounded border text-[9px] font-mono-num flex flex-col items-center justify-center leading-tight transition-colors ${
                      isSelected
                        ? 'bg-[#2A2218] border-[#F5DBA0] text-[#F5DBA0]'
                        : isAdv
                          ? 'bg-[#142622] border-[#4DC4A8] text-[#7CE0C9]'
                          : isAttackable
                            ? 'bg-[#2B1517] border-[#D94A4A] text-[#F08E8E]'
                            : isReach
                              ? 'bg-[#102427] border-[#3EE8D2] text-[#8CF5E7]'
                              : tile.terrain === 'barricade'
                                ? 'bg-[#1D1920] border-[#342C26] text-[#6E655A]'
                                : 'bg-[#121016] border-[#2A252B] text-[#8E8476] hover:border-[#5B4830]'
                    }`}
                  >
                    {unit ? (
                      <span
                        className={`font-bold ${
                          unit.faction === 'player' ? 'text-[#7CE0C9]' : 'text-[#F08E8E]'
                        }`}
                      >
                        {unit.name.slice(0, 3).toUpperCase()}
                      </span>
                    ) : (
                      <TerrainBadgeIcon terrain={tile.terrain} />
                    )}
                    <span className="text-[7px] opacity-75">
                      {tile.x},{tile.y}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Hostile Intent Telegraphs */}
          <div data-battle-quiet='true' className="gothic-panel rounded-md p-3.5 space-y-2">
            <h3 className="font-display text-xs uppercase tracking-wider text-[#F08E8E]">
              Hostile Intent Telegraphs ({enemyUnits.length})
            </h3>
            {enemyUnits.length === 0 ? (
              <p className="text-xs text-[#66CCB5]">All hostile units neutralized.</p>
            ) : (
              <div className="space-y-1.5">
                {enemyUnits.map((e) => {
                  const isExposed = combat.exposedEnemyIds.includes(e.id);
                  const loadout = resolveUnitLoadout(e, campaign);
                  const hpPct = Math.max(0, Math.min(100, Math.round((e.hp / Math.max(1, e.maxHp)) * 100)));
                  return (
                    <button
                      key={e.id}
                      type="button"
                      data-testid={`combat-enemy-${e.id}`}
                      data-unit-name={e.name}
                      data-unit-faction="enemy"
                      data-weapon={loadout.weapon}
                    data-gear={loadout.gearId ?? 'none'}
                      data-shield={loadout.shield ? 'true' : 'false'}
                      data-inspected={inspectedEnemyId === e.id}
                      onClick={(event) =>
                        clickEnemy(e.id, {
                          inspectFirst: event.detail === 0 || isCoarsePointer(),
                        })
                      }
                      onFocus={() => {
                        if (pointerFocusRef.current) {
                          pointerFocusRef.current = false;
                          return;
                        }
                        setHoveredEnemyId(null);
                        setInspectedEnemyId(e.id);
                      }}
                      onPointerEnter={(event) => {
                        if (event.pointerType === 'mouse') setHoveredEnemyId(e.id);
                      }}
                      onPointerLeave={(event) => {
                        if (event.pointerType === 'mouse') {
                          setHoveredEnemyId((prev) => (prev === e.id ? null : prev));
                        }
                      }}
                      className={`w-full text-left gothic-surface p-2 rounded border transition-colors flex items-center gap-2.5 ${
                        inspectedEnemyId === e.id
                          ? 'border-[#F5DBA0] bg-[#221A14]'
                          : 'border-[#3B2628] hover:border-[#B83232]'
                      }`}
                    >
                      <img
                        src={resolvePortraitForUnit(e, campaign)}
                        alt={e.name}
                        referrerPolicy="no-referrer"
                        className="w-9 h-9 rounded object-cover border border-[#732B2B] shrink-0"
                      />
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center justify-between gap-1 text-xs">
                          <span className="font-display font-semibold text-[#EAE1D0] truncate">
                            {e.name}
                          </span>
                          <span className="font-mono-num text-[#F08E8E] shrink-0">
                            {e.hp}/{e.maxHp}
                            {e.shield > 0 ? `+${e.shield}` : ''}
                          </span>
                        </div>
                        <div className="w-full h-1 bg-[#09080C] rounded overflow-hidden">
                          <div className="h-full bg-[#B83232]" style={{ width: `${hpPct}%` }} />
                        </div>
                        <div
                          data-testid={`combat-enemy-status-${e.id}`}
                          data-hp={e.hp}
                          data-max-hp={e.maxHp}
                          data-shield={e.shield}
                          data-prime={e.prime ?? ''}
                          data-stunned={e.stunned}
                          className="flex flex-wrap items-center justify-between gap-1 text-[10px] text-[#A39887]"
                        >
                          <span>
                            {e.stunned
                              ? 'STUNNED'
                              : `${e.intent?.label ?? 'Hostile'} (⚔${e.intent?.expectedDamage ?? e.attack})`}
                          </span>
                          <div className="flex items-center gap-1">
                            {' '}
                            <span
                              data-testid={`combat-loadout-${e.id}`}
                              data-weapon={loadout.weapon}
                    data-gear={loadout.gearId ?? 'none'}
                              data-shield={loadout.shield ? 'true' : 'false'}
                              title="Equipped weapon and shield"
                              className={`px-1 rounded border font-mono-num text-[9px] uppercase tracking-wide ${
                                loadout.shield
                                  ? 'border-[#3DA68F]/60 bg-[#0F2426] text-[#7CE0C9]'
                                  : 'border-[#4A3030] bg-[#17100F] text-[#C6A08E]'
                              }`}
                            >
                              {loadout.label}
                            </span>{' '}
                            {isExposed && (
                              <span className="px-1 rounded border border-[#F5DBA0]/60 bg-[#261E16] text-[#F5DBA0] font-mono-num text-[9px]">
                                EXPOSED
                              </span>
                            )}
                            {e.prime && (
                              <span
                                className={`px-1 rounded border font-mono-num text-[9px] uppercase ${
                                  PRIME_BADGE_STYLE[e.prime] ?? ''
                                }`}
                              >
                                {e.prime.toUpperCase()}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Collapsible Battlefield Chronicle */}
          <div data-battle-quiet='true' className="gothic-panel rounded-md p-3.5">
            <button
              type="button"
              data-testid="combat-log-toggle"
              onClick={() => setLogExpanded((v) => !v)}
              className="w-full flex items-center justify-between text-xs font-display uppercase tracking-wider text-[#C89B54]"
            >
              <span>Battlefield Chronicle ({combat.logs.length})</span>
              <span className="font-mono-num text-[10px] text-[#A39887]">
                {logExpanded ? 'Collapse ▲' : 'Expand ▼'}
              </span>
            </button>
            {logExpanded && (
              <div
                data-testid="combat-battle-log"
                data-log-count={combat.logs.length}
                role="log"
                aria-live="polite"
                aria-relevant="additions"
                className="mt-2 space-y-1.5 overflow-y-auto max-h-[180px] pr-1 text-[11px]"
              >
                {combat.logs.map((entry) => (
                  <div
                    key={entry.id}
                    data-testid="combat-log-entry"
                    className={`leading-snug pb-1 border-b border-[#252028] ${
                      entry.tone === 'combo'
                        ? 'text-[#F5DBA0]'
                        : entry.tone === 'warning'
                          ? 'text-[#F08E8E]'
                          : entry.tone === 'victory'
                            ? 'text-[#7CE0C9]'
                            : 'text-[#C6BAA6]'
                    }`}
                  >
                    <span className="font-mono-num text-[9px] text-[#8E8476] mr-1.5">T{entry.turn}</span>
                    {entry.text}
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
        )}
      </div>
      {arenaOverlayPanel}
    </div>
  );
};
