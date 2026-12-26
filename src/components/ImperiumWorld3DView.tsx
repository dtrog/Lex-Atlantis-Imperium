import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { audioEngine } from '../game/audio';
import { arenaTrialPending } from '../game/arenaTrial';
import { examinatorSting, nextZoneCue, worldZoneFor, type WorldZoneId } from '../game/worldAudio';
import { AI_COMPANIONS, ASSET_PATHS } from '../game/data';
import {
  ARTWORK_CATEGORIES,
  ARTWORK_PLATES,
  type ArtworkCategoryId,
  type ArtworkPlate,
} from '../game/artworkCatalog';
import { getCharacterPortrait } from '../game/characterPortraits';
import { getOfficeDef, resolveVettingInquiries } from '../game/polityEngine';
import { asylumWardBoard } from '../game/asylumWard';
import { bierCountFor, libitinariusLine, marbleRemainsBoard } from '../game/marbleStory';
import {
  NOCTURNE_INTERACT_RADIUS,
  NOCTURNE_NAME,
  NOCTURNE_SITE,
  NOCTURNE_TAPSTER_NAME,
  NOCTURNE_TAPSTER_OFFSET,
  nocturneBlurb,
  nocturneLedger,
  nocturneLedgerLines,
  nocturneStatsLine,
  nocturneTapsterBlurb,
  nocturneTapsterStatsLine,
  tapsterLine,
} from '../game/nocturneStory';
import {
  CHANCERY_MARKUS_NAME,
  CHANCERY_MARKUS_OFFSET,
  CHANCERY_NAME,
  CHANCERY_SCRIBE_NAME,
  CHANCERY_SCRIBE_OFFSET,
  CHANCERY_SEAT_COUNT,
  CHANCERY_SITE,
  chanceryBlurb,
  chanceryDossierLines,
  chanceryLacuna,
  chanceryLedger,
  chanceryMarkusBlurb,
  chanceryMarkusStatsLine,
  chanceryOfficeId,
  chanceryScribeBlurb,
  chanceryScribeStatsLine,
  chanceryStatsLine,
  cursusHonorumSeats,
} from '../game/chanceryStory';
import {
  AETHER_ACTION_LABEL,
  AETHER_CATEGORY,
  AETHER_CORE_HEIGHT,
  AETHER_FLAMEN_NAME,
  AETHER_FLAMEN_OFFSET,
  AETHER_FLAMEN_SUBTITLE,
  AETHER_FLAMEN_WORLD,
  AETHER_INTERACT_RADIUS,
  AETHER_LANDMARK_LABEL,
  AETHER_SANCTUARY_NAME,
  AETHER_SANCTUARY_YAW,
  AETHER_SITE,
  AETHER_SUBTITLE,
  aetherSanctuaryBlurb,
  aetherSanctuaryBoard,
  aetherSanctuaryStatsLine,
  flamenAetherisBlurb,
  flamenAetherisLine,
  flamenAetherisStatsLine,
} from '../game/aetherSanctuaryStory';
import {
  ACTA_DIURNA_CATEGORY,
  ACTA_DIURNA_ENTITY_ID,
  ACTA_DIURNA_NAME,
  ACTA_DIURNA_SITE,
  ACTA_DIURNA_SUBTITLE,
  actaDiurnaBlurb,
  actaDiurnaBoard,
  actaDiurnaInscription,
  actaDiurnaVeteranBlurb,
} from '../game/actaDiurna';
import {
  MADCHEN_DRILLMASTER_NAME,
  MADCHEN_DRILLMASTER_OFFSET,
  MADCHEN_DRILLMASTER_SUBTITLE,
  MADCHEN_DRILLMASTER_WORLD,
  MADCHEN_VANGUARD_OFFSET,
  MADCHEN_VANGUARD_NAME,
  MADCHEN_VANGUARD_SUBTITLE,
  MADCHEN_VANGUARD_WORLD,
  MADCHEN_YARD_ACTION_LABEL,
  MADCHEN_YARD_CATEGORY,
  MADCHEN_YARD_ENTITY_SUBTITLE,
  MADCHEN_YARD_INTERACT_RADIUS,
  MADCHEN_YARD_LABEL,
  MADCHEN_YARD_NAME,
  MADCHEN_YARD_SITE,
  madchenVanguardLine,
  madchenYardBlurb,
  madchenYardBoard,
  madchenYardStatsLine,
  madchenYardTrainerLine,
} from '../game/madchenYardStory';
import { jungenUmbraBlurb, jungenUmbraStatsLine } from '../game/jungenStory';
import { drawThreadGlyph, ThreadGlyph } from './ThreadGlyph';
import { cityMoodLine, cityWarFooting, houseShortName, rivalLegationLine } from '../game/cityChronicle';
import { BROKERS_SCALE_COPY, BROKERS_SCALE_NAME } from '../game/worldRites';
import {
  buildBloodlineRegistry,
  bloodlineLedgerBlurb,
  bloodlineLedgerLines,
  bloodlineLedgerStatsLine,
} from '../game/bloodlineRegistry';
import { heirOverlayLabel } from '../game/madchenEngine';
import { OFFICE_PRACTICE_IDS, officePracticeView } from '../game/officePractices';
import { psychWardTally } from '../game/officePractices';
import { OFFICE_CRESTS } from '../game/officeCrests';
import {
  civicRoleDuties,
  civicRoleProgress,
  currentCivicRole,
} from '../game/civicRoleEngine';
import { ActiveTheater, ArenaWeaponId, CampaignState, OfficePracticeId } from '../game/types';
import { CharacterStage3D, type CharacterStage3DProps } from './CharacterStage3D';
import { CivicRolePanel } from './CivicRolePanel';
import { CivicInstrumentsPanel } from './CivicInstrumentsPanel';
import { VettingSpeechOverlay } from './VettingSpeechOverlay';
import { WorldRitesPanel, type WorldRiteOutcome } from './WorldRitesPanel';
import {
  ActorAnimController,
  ActorAnimState,
  ArticulatedActorRig,
  CombatVfxManager,
  type HumanoidArchetype,
  THEME_RIG_PALETTES,
  addDustMotes,
  addInkOutline as addSharedInkOutline,
  buildArticulatedBeast,
  buildArticulatedHumanoid,
  createActorAnimController,
  prefersReducedMotion,
} from './scene3d';
import {
  ARENA_CENTER_WORLD,
  ArenaDuelSimulator,
  HEIR_ATTACK_DURATION,
  NpcCrowdController,
  SOVEREIGN_BOUNDS,
  computeHeirCourtyardPose,
  computeCitizenPatrolPose,
  computeSoftwareGlCooldownMs,
  computeSovereignStep,
  computeStructuralSceneKey,
  isOnPalaceAcropolis,
  isSoftwareWebGLRendererName,
  resolveCitizenArchetype,
  resolveSovereignRigOptions,
  routeWalkTarget,
  shouldThrottleSoftwareFrame,
} from './world3d';
import { WORLD_TEXTURES, WORLD_TEXTURE_KEYS, type WorldTextureKey } from './world3d/worldTextures';
import { WAVE18_TEXTURES, WAVE18_TEXTURE_KEYS, type Wave18TextureKey } from './world3d/worldTexturesWave18';
import { WAVE87_TEXTURES, WAVE87_TEXTURE_KEYS, type Wave87TextureKey } from './world3d/worldTexturesWave87';
import { createLivingAtmosphere } from './world3d/livingAtmosphere';
import {
  HighResCastLibrary,
  ancillaModelForSlaveUnit,
  attachHighResClone,
  highResCastHeight,
  liftArenaGearToHighRes,
  resolveLivingRetinue,
  retinueFormationPoint,
  type HighResModelId,
  type RetinueMember,
} from './world3d/livingCast';
import { attachArenaGear, createArenaGearProp } from './scene3d/arenaGearProps';
import { arenaWeaponForUnit } from '../game/arenaGear';
import {
  InkOutlineBudget,
  InkOutlineLodController,
  collectInkOutlineLines,
} from './world3d/inkOutlineBudget';
import {
  STAGE_CLOCK_MS,
  STAGE_IMPACT_MS,
  stageBeats,
  stageFrameFor,
  stageGhostLine,
  stageLightingAt,
  stageQaState,
  type StagePlan,
  type StageRequest,
  type StagePhase,
  type StageQaState,
  type CitadelStageLightingSnapshot,
  type CitadelStageVec3,
  type StageSavedCamera,
} from '../game/worldStageDirector';
import { playMissionCue } from '../game/missionAudio';
import { beastArchetypeForSpecies, strikePresentation } from '../game/strikePresentation';
import {
  CIVIC_HOLOGRAM_REFUSAL,
  imperiumAuthorities,
  SLAVE_FIELD_LABEL,
  SLAVE_FIELD_SITE,
  SLAVE_FIELD_SUBLABEL,
  imperiumPopulationCounts,
  imperiumPopulationEntityIds,
  isHologramEntityId,
  livingImperiumSlaves,
  slaveEntityId,
  slaveFieldPose,
} from '../game/imperiumPopulation';

type BaseWorldLandmarkId =
  | 'overview'
  | 'palace'
  | 'chancery'
  | 'councils'
  | 'domus'
  | 'houses'
  | 'gladiators'
  | 'rivals'
  | 'forum'
  | 'vetting'
  | 'asylum'
  | 'marble'
  | 'nocturne'
  | 'offices';

// Wave 8 appends the Aetherium without disturbing the Wave 3–7 union literals
// pinned by nocturneStory.test.ts and world3dOfficesUi.test.ts.
export type WorldLandmarkId = BaseWorldLandmarkId | 'aether' | 'madchen';

export interface WorldEntityMetadata {
  id: string;
  name: string;
  subtitle: string;
  category:
    | 'Sovereign'
    | 'Palace & Holograms'
    | 'Council & AI'
    | 'Spouse & Children'
    | 'Houses & Citizens'
    | 'Gladiator Arena'
    | 'Rival Leader'
    | 'Civic Duty'
    | 'Vetting Agent'
    | 'Asylum & Ward'
    | 'Mortuary & Remains'
    | 'Dark Rite'
    | 'Vice & Nightlife'
    | 'Shadow Chancery'
    | 'Doctrinal Office'
    | 'Aetheric Faith'
    | 'Mädchen Vanguard'
    | 'Atlantis Jungen'
    | 'Forum Gazette'
    | 'Slave Field';
  description: string;
  imagePath: string;
  statsLine: string;
  position: [number, number, number];
  actionLabel?: string;
  actionTarget?:
    | { kind: 'theater'; theater: ActiveTheater }
    | { kind: 'gladiator' }
    | { kind: 'civic_duty'; dutyId: string }
    | { kind: 'office_practice' };
  actionDisabled?: boolean;
}

interface ImperiumWorld3DViewProps {
  campaign: CampaignState;
  onNavigateTheater: (theater: ActiveTheater) => void;
  onLaunchGladiatorGames: () => void;
  /** One nonlethal vetting show directly from the Amphitheatrum prompt. */
  onLaunchArenaTrial?: () => void;
  onPerformCivicDuty: (dutyId: string, choiceId: string) => WorldRiteOutcome;
  onAnswerVetting: (inquiryId: string, optionIndex: number) => { accepted: boolean; feedback: string };
  onLaunchVettingDuel: () => void;
  /** Advance the cycle from the role panel's post-seal "next" row. */
  onAdvanceCycle?: () => void;
  onOpenOfficePractica?: () => void;
  /** W2-H: perform the Executioner's Public Example through the existing office practice. */
  onWorldSentence?: (subjectId: string) => WorldRiteOutcome;
  /** W2-H: seed a whisper against a rival through the existing Zersetzung engine. */
  onWorldWhisper?: (rivalId: string) => WorldRiteOutcome;
  onHouseholdAction?: (
    action: 'strike_spouse' | 'strike_heir' | 'beat_slave' | 'kill_pet' | 'gift_spouse' | 'tavern_spouse',
    targetId?: string
  ) => void;
  /** Archivist instrument: open the existing Officina Scientiae research window. */
  onOpenResearchWindow?: () => void;
  /** Envoy instrument: sign one allied technology licence through exchangeTech. */
  onLicenseTech?: (nationId: string, techId: string) => { ok: boolean; message: string };
  /** Steward instrument: open one corridor through establishTradeRoute. */
  onOpenTradeRoute?: (fromNationId: string, toNationId: string) => { ok: boolean; message: string };
  /** Steward instrument: open every affordable corridor through maximizeTradeRoutes. */
  onMaximizeTradeRoutes?: () => { ok: boolean; message: string };
  /** Guided CTA: open this civic duty card and scroll it into view. */
  civicFocusRequest?: { dutyId: string; nonce: number } | null;
  /** After the world-launched arena show, frame the Amphitheatrum and its beasts once. */
  arenaReturnFocusRequest?: { landmarkId: 'gladiators'; nonce: number } | null;
  onArenaReturnFocusHandled?: () => void;
  /**
   * Wave 118 Lane B: one landed School deed, played once in the citadel the
   * player already walks. The stage travels to the site, holds, restores the
   * camera exactly and never remounts the world.
   */
  stageRequest?: StageRequest | null;
  onStageRequestHandled?: () => void;
}

function detectSoftwareWebGL(): boolean {
  let gl: WebGLRenderingContext | WebGL2RenderingContext | null = null;
  try {
    const canvas = document.createElement('canvas');
    gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const baseRenderer = String(gl.getParameter(gl.RENDERER) || '');
    if (isSoftwareWebGLRendererName(baseRenderer)) {
      return true;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (!ext) return false;
    const renderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
    return isSoftwareWebGLRendererName(renderer);
  } catch {
    return true;
  } finally {
    try {
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
    } catch {
      // Ignore context loss errors on probe cleanup
    }
  }
}

/** Live text-fit metrics for the most recent paint of a label atlas. */
type LabelTitleMetrics = {
  titleText: string;
  /** Fitted title font size in the 320×84 drawing space (before the 2× atlas scale). */
  titleSize: number;
  subText: string;
  subSize: number;
};

// District-plate LOD. Near (≤16 m) and mid (16–26 m) tiers keep their original
// 1× / 1.8× sprite scales. At the far / overview tier (>26 m) the plate is
// scaled not just to the old 2.8× baseline but to the size at which its
// FITTED title actually renders at DISTRICT_TITLE_TARGET_EM_PX CSS pixels:
// the per-title fit() shrinks long titles (live at the overview camera:
// NOCTURNE fits at 15 px and THE MARBLE at 20 px against the 21 px design
// size), so one far multiplier left those plates under the 11 px title gate.
const DISTRICT_FAR_BASE_SCALE = 2.8;
const DISTRICT_TITLE_TARGET_EM_PX = 12; // gate is ≥11 px; 1 px render/AA margin
const DISTRICT_FAR_MAX_SCALE = 6.5;
const DISTRICT_SPRITE_HEIGHT = 0.62;
const DISTRICT_ATLAS_DRAW_HEIGHT = 84;

/**
 * Far-tier (>26 m) district scale: the original 2.8× baseline or, if larger,
 * the scale at which the fitted title's em height reaches `targetEmPx` CSS px
 * for the current camera depth / viewport height. The live depth comes from
 * the camera each frame, so this is measured against the actual overview
 * camera rather than a hard-coded distance.
 *
 * title em px = 0.62 × scale × (viewportHeight / (2 × depth × tan(fov/2))) × titleFontPx / 84
 */
function districtFarScale(
  depth: number,
  tanHalfFov: number,
  viewportHeight: number,
  titleFontPx: number,
  targetEmPx: number = DISTRICT_TITLE_TARGET_EM_PX,
): number {
  const safeDepth = Math.max(0.001, depth);
  const safeHeight = Math.max(1, viewportHeight);
  const safeFont = Math.max(1, titleFontPx);
  const pxPerWorld = safeHeight / (2 * safeDepth * tanHalfFov);
  const neededScale =
    targetEmPx * DISTRICT_ATLAS_DRAW_HEIGHT / (DISTRICT_SPRITE_HEIGHT * pxPerWorld * safeFont);
  return Math.min(DISTRICT_FAR_MAX_SCALE, Math.max(DISTRICT_FAR_BASE_SCALE, neededScale));
}

function createLabelSprite(
  title: string,
  badgeColorHex: string,
  subLabel?: string,
): {
  sprite: THREE.Sprite;
  texture: THREE.CanvasTexture;
  material: THREE.SpriteMaterial;
  titleMetrics: LabelTitleMetrics;
  /** Repaint only the sub-label, in place, on the existing canvas texture. */
  setSubLabel: (nextSubLabel: string) => void;
} {
  // 2× atlas: labels are drawn ~1.5–1.7× wider than the old 320×84 texture and
  // used to turn blurry in the close-up shots. All drawing stays in 320×84 units.
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 168;
  const ctx = canvas.getContext('2d');
  let currentSubLabel = subLabel;
  const titleMetrics: LabelTitleMetrics = {
    titleText: title,
    titleSize: 21,
    subText: currentSubLabel ?? '',
    subSize: currentSubLabel ? 15 : 0,
  };
  const drawLabel = () => {
    if (!ctx) return;
    ctx.save();
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.clearRect(0, 0, 320, 84);
    ctx.fillStyle = 'rgba(12, 11, 17, 0.86)';
    ctx.strokeStyle = badgeColorHex;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(6, 8, 308, 68, 10);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    const fit = (
      text: string,
      maxWidth: number,
      startSize: number,
      minSize: number,
      family: string,
      weight = '',
    ): { text: string; size: number } => {
      let size = startSize;
      ctx.font = `${weight} ${size}px ${family}`;
      while (size > minSize && ctx.measureText(text).width > maxWidth) {
        size -= 1;
        ctx.font = `${weight} ${size}px ${family}`;
      }
      if (ctx.measureText(text).width <= maxWidth) return { text, size };
      let fitted = text;
      while (fitted.length > 1 && ctx.measureText(`${fitted}…`).width > maxWidth) {
        fitted = fitted.slice(0, -1);
      }
      return { text: `${fitted.trimEnd()}…`, size };
    };

    const titleFit = fit(title, 296, 21, 15, 'Cinzel, Georgia, serif', 'bold');
    ctx.fillStyle = '#F5DBA0';
    ctx.font = `bold ${titleFit.size}px Cinzel, Georgia, serif`;
    ctx.fillText(titleFit.text, 160, 38);
    titleMetrics.titleText = titleFit.text;
    titleMetrics.titleSize = titleFit.size;

    if (currentSubLabel) {
      const subFit = fit(currentSubLabel, 296, 15, 11, 'JetBrains Mono, monospace');
      ctx.fillStyle = badgeColorHex;
      ctx.font = `${subFit.size}px JetBrains Mono, monospace`;
      ctx.fillText(subFit.text, 160, 62);
      titleMetrics.subText = subFit.text;
      titleMetrics.subSize = subFit.size;
    } else {
      titleMetrics.subText = '';
      titleMetrics.subSize = 0;
    }
    ctx.restore();
  };
  drawLabel();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  // Web fonts arrive after the first canvas paint: re-fit the text once they do.
  if (typeof document !== 'undefined' && document.fonts && document.fonts.ready) {
    document.fonts.ready
      .then(() => {
        drawLabel();
        texture.needsUpdate = true;
      })
      .catch(() => {});
  }

  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
  });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(2.35, 0.62, 1);
  sprite.renderOrder = 10;
  const setSubLabel = (nextSubLabel: string) => {
    if (nextSubLabel === currentSubLabel) return;
    currentSubLabel = nextSubLabel;
    drawLabel();
    texture.needsUpdate = true;
  };
  return { sprite, texture, material, titleMetrics, setSubLabel };
}

const LANDMARK_CAMERAS: Record<
  WorldLandmarkId,
  { label: string; pos: [number, number, number]; target: [number, number, number] }
> = {
  overview: { label: 'Imperium Overview', pos: [2.5, 26, 36], target: [2.4, 1.0, -4.2] },
  palace: { label: 'Imperial Palace & Holograms', pos: [2.75, 3.55, 3.6], target: [0.15, 2.75, -3.95] },
  councils: { label: 'Councils & AI Senate', pos: [-4.2, 4.8, 1.6], target: [-10.2, 1.5, -3.5] },
  domus: { label: 'Domus: Spouse & Children', pos: [-9.2, 2.2, 15.0], target: [-8.0, 1.05, 10.5] },
  houses: { label: 'Houses & Citizens', pos: [-13.8, 5.2, 13.0], target: [-8.5, 1.0, 8.2] },
  gladiators: { label: 'Gladiator Arena Fight', pos: [10.2, 6.5, 18.0], target: [10.2, 2.25, 6.2] },
  rivals: { label: 'Rival Leaders Pavilion', pos: [4.5, 4.6, 0.8], target: [10.0, 1.4, -4.5] },
  forum: { label: 'Civic Quarter & Forum', pos: [9.7, 8.4, -3.4], target: [0, 1.5, -16.2] },
  vetting: { label: 'Trial of Spirit · Examinator', pos: [1.4, 3.39, 4.42], target: [-0.85, 1.4, 0.5] },
  asylum: { label: 'Asylum Isle · Medicus Animi', pos: [13.2, 7.0, 6.4], target: [22.0, 2.0, 1.8] },
  marble: { label: 'The Marble · Libitinarius', pos: [1.5, 4.7, 18.2], target: [4.0, 1.7, 11.7] },
  nocturne: {
    label: 'The Nocturne · Tavern & Vice Domus',
    pos: [-8.0, 5.4, 18.4],
    target: [-5.7, 1.85, 12.0],
  },
  chancery: {
    label: 'Chancery of the Veil · Cursus Honorum',
    pos: [-7.0, 4.2, -5.0],
    target: [-6.0, 1.5, -9.7],
  },
  offices: { label: 'Doctrinal Offices', pos: [0, 7.2, 13.5], target: [0, 0.4, 2.6] },
  aether: {
    label: AETHER_LANDMARK_LABEL,
    pos: [-0.2, 5.9, 6.1],
    target: [-0.8, 2.25, 13.15],
  },
  madchen: {
    label: MADCHEN_YARD_LABEL,
    pos: [7.9, 5.35, 20.2],
    target: [8.15, 1.75, 11.9],
  },
};

/** Examinator-III stands at the Gate of Initiation in the main plaza. */
const VETTING_AGENT_POS: [number, number] = [-2.75, 0.95];
const VETTING_AGENT_INTERACT_RADIUS = 4.4;
const ASYLUM_ISLE_POS: [number, number] = [21.5, 2.0];
const MARBLE_POS: [number, number] = [4.0, 11.8];
const LIBITINARIUS_POS: [number, number] = [5.2, 12.45];
const MARBLE_INTERACT_RADIUS = 4.4;

/**
 * Wave 113 — the Junge Umbra's shadow post. The Concilium Umbrae has no
 * separate hall in the world yet; its first visible agent holds the shore
 * lane at the east flank of the Atlantis Mädchen yard, where the shadow
 * watches the drill. The 0.84 x 0.7 m dais seats at x 9.36–10.20, z
 * 11.45–12.15: 0.21 m clear of the yard plinth (x ≤ 9.15) and 0.15 m clear
 * of the pell arms (x ≤ 9.21), 0.33 m outside the Amphitheatre wall (4.92 m
 * around 10.2, 6.2), and every corner inside the r = 15.2 island walk mask
 * around (0, 1) (worst corner r = 15.11).
 */
const JUNGEN_UMBRA_SITE = { x: 9.78, z: 11.8 } as const;
const JUNGEN_UMBRA_MODEL_URL = '/models/jungen_umbra.glb';
const JUNGEN_UMBRA_NAME = 'Junge Umbra';
const JUNGEN_UMBRA_SUBTITLE = 'Concilium Umbrae · Shadow-Council Aspirant';
/** Wave 116: the Junge label's badge and subtitle wear the doctrine thread-teal. */
const JUNGEN_UMBRA_LABEL_COLOR = '#22ccb8';

/** District/venue labels stay visible at any distance; actor labels are close-up only. */
function isDistrictLabel(title: string): boolean {
  // `^NOCTURNE` matches only the hall's district plate; the Tapster's own
  // "THE NOCTURNE · Tapster" actor label stays close-up via the default LOD.
  // `^CHANCERY` matches only the veil's district plate; Markus's and The
  // Margin's actor labels stay close-up via the default LOD.
  // The Aetherium's "SANCTUARIUM AETHERIS" plate is deliberately NOT listed
  // here: the Wave 7 label gate pins exactly six overview district plates, so
  // the Aetherium plate uses the close-up tier (default LOD, visible ≤ 9.5 m —
  // its landmark camera sits 7.2 m from it). Its Flamen label is close-up too.
  return /Basilica|ASYLUM|PANEM|THE MARBLE|^NOCTURNE\b|^CHANCERY\b/i.test(title);
}

/** Office/venue labels stay readable at the offices landmark but not in overview. */
function isVenueLabel(title: string): boolean {
  return /^(Eugenicist|Chemist|Psychiatrist|Executioner|Libitinarius|Officina Generis|THE BROKER'S SCALE|ACTA DIURNA)$/i.test(title);
}

/**
 * Three walkable civic posts stand on the citizen promenade.  Their labels are
 * intentionally static ("Civic Post I/II/III"); the current role's duty text
 * and the actual button live in the role panel and each post's dossier.
 */
const CIVIC_POSTS: Array<{
  x: number;
  z: number;
  color: number;
  colorHex: string;
  roman: string;
}> = [
  { x: -1.9, z: 7.1, color: 0x3ee8d2, colorHex: '#3EE8D2', roman: 'I' },
  { x: 0, z: 7.9, color: 0xe0b04e, colorHex: '#E0B04E', roman: 'II' },
  { x: 1.9, z: 7.1, color: 0xc792e8, colorHex: '#C792E8', roman: 'III' },
];

type OfficeGlyph = 'octahedron' | 'icosahedron' | 'sphere' | 'cone' | 'cube';

/**
 * The five playable Doctrinal Offices are physical places in the 3D Imperium:
 * a row of labelled pavilions in the open plaza before the palace.
 */
const OFFICE_WORLD_META: Record<
  OfficePracticeId,
  {
    name: string;
    latin: string;
    x: number;
    z: number;
    color: string;
    colorNum: number;
    imagePath: string;
    glyph: OfficeGlyph;
  }
> = {
  eugenicist: {
    name: 'Eugenicist',
    latin: 'Magister Generis',
    x: -5.4,
    z: 2.7,
    color: '#7CE0C9',
    colorNum: 0x7ce0c9,
    imagePath: ASSET_PATHS.officeEugenicistArt,
    glyph: 'octahedron',
  },
  chemist: {
    name: 'Chemist',
    latin: 'Magister Chemiae',
    x: -2.8,
    z: 4.0,
    color: '#E6C7F5',
    colorNum: 0xe6c7f5,
    imagePath: ASSET_PATHS.officeChemistArt,
    glyph: 'icosahedron',
  },
  psychiatrist: {
    name: 'Psychiatrist',
    latin: 'Medicus Mentis',
    x: 0,
    z: 4.4,
    color: '#8FB7FF',
    colorNum: 0x8fb7ff,
    imagePath: ASSET_PATHS.officePsychiatristArt,
    glyph: 'sphere',
  },
  executioner: {
    name: 'Executioner',
    latin: 'Carnifex Imperii',
    x: 2.8,
    z: 4.0,
    color: '#F08E8E',
    colorNum: 0xf08e8e,
    imagePath: ASSET_PATHS.officeExecutionerArt,
    glyph: 'cone',
  },
  libitinarius: {
    name: 'Libitinarius',
    latin: 'Undertaker of the Marble',
    x: 5.4,
    z: 2.7,
    color: '#D8B06A',
    colorNum: 0xd8b06a,
    imagePath: ASSET_PATHS.officeLibitinariusArt,
    glyph: 'cube',
  },
};

/**
 * The four non-Eugenicist Doctrinal Office keepers arrive as Blender GLBs
 * (Wave 8-D). The Eugenecist uses the refreshed `eugenicist_magister_generis.glb`
 * in its own loader below. Offsets are local to the pavilion centre; all GLBs
 * face +Z in glTF and stand with the feet at Y=0, so a small inward yaw is enough.
 */
const OFFICE_CAST_GLB: Partial<
  Record<
    OfficePracticeId,
    { url: string; sceneName: string; attr: string; dx: number; dz: number }
  >
> = {
  chemist: {
    url: '/models/chemist_magister_chemiae.glb',
    sceneName: 'chemist_magister_chemiae_glb',
    attr: 'data-chemist-loaded',
    dx: 0.48,
    dz: 0.36,
  },
  psychiatrist: {
    url: '/models/psychiatrist_medicus_mentis.glb',
    sceneName: 'psychiatrist_medicus_mentis_glb',
    attr: 'data-psychiatrist-loaded',
    dx: 0.48,
    dz: 0.36,
  },
  executioner: {
    url: '/models/executioner_carnifex_imperii.glb',
    sceneName: 'executioner_carnifex_imperii_glb',
    attr: 'data-executioner-loaded',
    dx: 0.54,
    dz: 0.36,
  },
  libitinarius: {
    url: '/models/libitinarius_undertaker.glb',
    sceneName: 'libitinarius_undertaker_glb',
    attr: 'data-libitinarius-office-loaded',
    dx: 0.48,
    dz: 0.36,
  },
};

/** Local XZ offset of the Bloodline Ledger lectern inside the Eugenecist pavilion. */
const OFFICINA_LEDGER_OFFSET: [number, number] = [0.64, 0.52];

// The Illustrated Atlas is driven by the canonical plate catalogue in
// src/game/artworkCatalog.ts — all 100 plates of the documented archive.

/** Built family members the 3D household can seat at once (five-child houses use a staggered fan). */
const RENDERED_HEIRS_LIMIT = 8;

interface DynamicActorSlot {
  rig: ArticulatedActorRig;
  ctrl: ActorAnimController;
  isMartial?: boolean;
  wasAttacking?: boolean;
  /** Campaign id for active ally / slave / pet matching. */
  memberId?: string;
  /** Wave 197 — a temporary stage-only actor for a victim the cast does not seat. */
  stageFixture?: boolean;
  /** The archetype or kind a stage fixture was built from (QA attribute). */
  stageArchetype?: string;
}

interface LivingRetinueSlot {
  member: RetinueMember;
  slot: DynamicActorSlot;
  x: number;
  z: number;
  yaw: number;
}

interface DynamicSceneState {
  rigs: ArticulatedActorRig[];
  allControllers: ActorAnimController[];
  textures: THREE.Texture[];
  spriteMats: THREE.SpriteMaterial[];
  extraGeos: THREE.BufferGeometry[];
  extraMats: THREE.Material[];
  pickables: THREE.Object3D[];
  sovereignGroup: THREE.Group;
  sovereignRig: ArticulatedActorRig;
  sovereignCtrl: ActorAnimController;
  aiDrone: THREE.Mesh;
  praetorianCtrls: ActorAnimController[];
  citizenSlots: DynamicActorSlot[];
  spouseSlot: DynamicActorSlot;
  heirSlots: DynamicActorSlot[];
  heirMartialFlags: boolean[];
  houndSlot: DynamicActorSlot;
  slaveSlots: DynamicActorSlot[];
  retinueSlots: LivingRetinueSlot[];
  /** Rival-hologram labels that repaint influence without a structural rebuild. */
  rivalLabels: Array<{
    id: string;
    influence: number;
    setSubLabel: (nextSubLabel: string) => void;
  }>;
}

interface SceneRuntimeState {
  scene: THREE.Scene;
  isSoftwareGl: boolean;
  vfxManager: CombatVfxManager;
  dynamicRoot: THREE.Group;
  staticPickables: THREE.Object3D[];
  pickableObjects: THREE.Object3D[];
  actorRigById: Map<string, ArticulatedActorRig>;
  dynamic: DynamicSceneState | null;
  builtKey: string;
  arenaDuelSim: ArenaDuelSimulator;
  sovereignDefeatTimer: number;
  marbleShrouds: THREE.Mesh[];
}

/**
 * Wave 118 Lane B — one in-flight citadel stage. Owned by the world view's
 * animate loop: the camera it saved, the actors it borrowed, the light it
 * dimmed, and the mission-audio cursor riding the same sim clock.
 */
interface CitadelStageRuntime {
  plan: StagePlan;
  request: StageRequest;
  /** The live lighting values read at stage open (seat-06's snapshot). */
  savedLighting: CitadelStageLightingSnapshot;
  /** The school's dimmed target derived from that snapshot. */
  dimLighting: CitadelStageLightingSnapshot;
  /** simElapsed (seconds) when the stage opened — the one stage clock. */
  startedSim: number;
  phase: StagePhase;
  cueIndex: number;
  impactFired: boolean;
  settleFired: boolean;
  attacker: DynamicActorSlot | null;
  victim: DynamicActorSlot | null;
  attackerHome: { x: number; y: number; z: number; yaw: number } | null;
  /** Ground point the site anchors the tableau on. */
  targetPos: CitadelStageVec3;
  /** 0.4 through a held rung's slow beat, else 1. */
  timeScale: number;
  /** Wave 197 — the stage-built victim actor removed on restore (or null). */
  victimFixture: DynamicActorSlot | null;
}

function resolveDossierCharacterStageProps(
  entityId: string,
  campaign: CampaignState,
  resolveAgentArchetype: (role: string) => HumanoidArchetype,
): Omit<CharacterStage3DProps, 'width' | 'height' | 'fallbackImageSrc' | 'className'> | null {
  if (entityId === 'entity_palace_holo') {
    return {
      characterId: 'world3d-dossier-imperator',
      archetype: 'imperator',
      gender: 'male',
      label: 'Imperator Aurelian Prime 3D',
    };
  }
  if (entityId === 'entity_sovereign') {
    return {
      characterId: 'world3d-dossier-sovereign',
      archetype: 'sovereign',
      gender: campaign.profile.gender,
      visualTheme: campaign.visualTheme ?? 'imperial_gold',
      hasHoloHalo: true,
      weaponKind: 'sword',
    };
  }
  if (entityId === 'entity_markus') {
    return {
      characterId: 'world3d-dossier-markus',
      archetype: 'markus',
    };
  }
  if (entityId === 'entity_chancery_markus') {
    return {
      characterId: 'world3d-dossier-chancery-markus',
      archetype: 'markus',
    };
  }
  if (entityId === 'entity_spouse') {
    const spouseAgent = campaign.dynasty.spouseAgentId
      ? campaign.autonomousAgents.find((a) => a.id === campaign.dynasty.spouseAgentId)
      : undefined;
    const spouseGender = spouseAgent?.gender ?? 'female';
    return {
      characterId: 'world3d-dossier-spouse',
      archetype: 'spouse',
      gender: spouseGender,
      mood: campaign.spouseState?.mood,
      hasHoloHalo: Boolean(campaign.dynasty.spouseName),
    };
  }
  if (entityId.startsWith('entity_heir_')) {
    const heirId = entityId.slice('entity_heir_'.length);
    const heir = campaign.dynasty.heirs.find((h) => h.id === heirId);
    return {
      characterId: `world3d-dossier-heir-${heirId}`,
      archetype: 'heir',
      gender: heir?.gender ?? 'male',
      doctrineFocus: heir?.doctrineFocus,
      madchenEnrolled: Boolean(heir?.madchen?.enrolled),
    };
  }
  if (entityId === 'entity_ward_demo') {
    return {
      characterId: 'world3d-dossier-ward-demo',
      archetype: 'heir',
      gender: 'male',
      doctrineFocus: 'Jurisprudence',
    };
  }
  if (entityId.startsWith('entity_agent_')) {
    const agentId = entityId.slice('entity_agent_'.length);
    const agent = campaign.autonomousAgents.find((a) => a.id === agentId);
    return {
      characterId: `world3d-dossier-agent-${agentId}`,
      archetype: agent ? resolveAgentArchetype(agent.role) : 'citizen',
      gender: agent?.gender,
    };
  }
  const authoritySeat = imperiumAuthorities().find((seat) => seat.entityId === entityId);
  if (authoritySeat) {
    return {
      characterId: `world3d-dossier-authority-${authoritySeat.authorityId}`,
      archetype: authoritySeat.rigArchetype,
      gender: authoritySeat.gender,
      label: authoritySeat.rigArchetype === 'imperator' ? `${authoritySeat.name} 3D` : undefined,
    };
  }
  if (entityId.startsWith('entity_slave_')) {
    const slaveId = entityId.slice('entity_slave_'.length);
    const slave = campaign.slaves.find((entry) => entry.id === slaveId);
    return {
      characterId: `world3d-dossier-slave-${slaveId}`,
      archetype: 'citizen',
      gender: slave?.gender,
      label: slave ? `${slave.name} 3D` : undefined,
    };
  }
  if (entityId.startsWith('entity_rival_')) {
    const rivalId = entityId.slice('entity_rival_'.length);
    const rival = campaign.rivalFactions.find((r) => r.id === rivalId);
    return {
      characterId: `world3d-dossier-rival-${rivalId}`,
      archetype: 'rival_hologram',
      isHologram: true,
      cloakColor: rival?.disenfranchised ? 0xc9424e : 0x8b68f0,
      armorColor: 0x8b68f0,
    };
  }
  return null;
}

export const ImperiumWorld3DView: React.FC<ImperiumWorld3DViewProps> = ({
  campaign,
  onNavigateTheater,
  onLaunchGladiatorGames,
  onLaunchArenaTrial,
  onPerformCivicDuty,
  onAnswerVetting,
  onLaunchVettingDuel,
  onAdvanceCycle,
  onOpenOfficePractica,
  onWorldSentence,
  onWorldWhisper,
  onHouseholdAction,
  onOpenResearchWindow,
  onLicenseTech,
  onOpenTradeRoute,
  onMaximizeTradeRoutes,
  civicFocusRequest,
  arenaReturnFocusRequest,
  onArenaReturnFocusHandled,
  stageRequest,
  onStageRequestHandled,
}) => {
  const initialLandmark: WorldLandmarkId = campaign.vetting.completed ? 'overview' : 'vetting';
  const containerRef = useRef<HTMLDivElement | null>(null);
  // W2-PALACE-01 QA readout: world-space bounds of the Imperator rig, filled
  // when the dynamic cast is rebuilt and projected on palace-camera entry.
  const palaceStageRef = useRef<{ bottom: number; top: number; x: number; z: number } | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [immersive, setImmersive] = useState(false);
  const [worldLabelsHidden, setWorldLabelsHidden] = useState(false);
  const worldLabelsHiddenRef = useRef(worldLabelsHidden);
  worldLabelsHiddenRef.current = worldLabelsHidden;
  // Choosing the Domus portrait frames the household; hide the overlapping
  // nameplates until the visitor leaves, then restore the previous preference.
  const labelsBeforeDomusRef = useRef<boolean | null>(null);
  const [activeLandmark, setActiveLandmark] = useState<WorldLandmarkId>(initialLandmark);
  const [followSovereign, setFollowSovereign] = useState<boolean>(false);
  const [galleryFilter, setGalleryFilter] = useState<'all' | ArtworkCategoryId>('all');
  const [lightboxPlate, setLightboxPlate] = useState<ArtworkPlate | null>(null);
  const [atlasExpanded, setAtlasExpanded] = useState(false);
  const [sovereignHudState, setSovereignHudState] = useState<ActorAnimState>('idle');
  const [civicFocus, setCivicFocus] = useState<{ dutyId: string; nonce: number } | null>(null);
  // A guide CTA can request a duty by id; the role panel's existing focus
  // effect expands it and the key bump remounts the panel for a clean focus.
  useEffect(() => {
    if (!civicFocusRequest) return;
    setCivicFocus({ dutyId: civicFocusRequest.dutyId, nonce: civicFocusRequest.nonce });
  }, [civicFocusRequest]);
  const [nearExaminator, setNearExaminator] = useState(false);
  const nearExaminatorRef = useRef(false);
  const [nearLibitinarius, setNearLibitinarius] = useState(false);
  const nearLibitinariusRef = useRef(false);
  const [nearNocturne, setNearNocturne] = useState(false);
  const nearNocturneRef = useRef(false);
  const [nearFlamen, setNearFlamen] = useState(false);
  const nearFlamenRef = useRef(false);
  const [nearMadchenYard, setNearMadchenYard] = useState(false);
  const nearMadchenYardRef = useRef(false);

  const companionDef =
    AI_COMPANIONS.find((c) => c.id === campaign.profile.companionId) ?? AI_COMPANIONS[0];
  const officeDef = getOfficeDef(campaign.currentOfficeId);
  const heroPortrait = getCharacterPortrait('player', { gender: campaign.profile.gender });
  const civicRole = currentCivicRole(campaign);
  const civicProgress = civicRoleProgress(campaign);
  const civicDuties = civicRoleDuties(campaign);

  const structuralSceneKey = useMemo(
    () => computeStructuralSceneKey(campaign, officeDef.title),
    [campaign, officeDef.title],
  );
  // Read by the stage's own restore path to flush a rebuild it deferred.
  const structuralKeyRef = useRef(structuralSceneKey);
  structuralKeyRef.current = structuralSceneKey;

  const battleBound = useMemo(() => resolveLivingRetinue(campaign), [campaign]);

  // Build rich WorldEntityMetadata directory dynamically from live CampaignState
  const worldEntities = useMemo<WorldEntityMetadata[]>(() => {
    const list: WorldEntityMetadata[] = [];
    const vettingInquiries = resolveVettingInquiries(campaign);
    const vettingPassedCount = vettingInquiries.filter((inquiry) =>
      campaign.vetting.passedInquiryIds.includes(inquiry.id),
    ).length;
    const pendingVettingInquiry = vettingInquiries.find(
      (inquiry) => !campaign.vetting.passedInquiryIds.includes(inquiry.id),
    );
    const marbleBoard = marbleRemainsBoard(campaign);
    const warFooting = cityWarFooting(campaign);
    const shortHouse = houseShortName(campaign.dynasty.houseName);

    // 1) Sovereign Player Avatar
    list.push({
      id: 'entity_sovereign',
      name: campaign.profile.name,
      subtitle: `${officeDef.title} · House ${shortHouse}`,
      category: 'Sovereign',
      description: `Walk the city freely with WASD / Arrow Keys or click the ground. Your office decides your civic role — ${civicRole.name} — and each role has its own three duties at the civic posts. Cross the north bridge to the Civic Quarter, visit the Amphitheatrum, or inspect any neighbour, Doctrinal Office pavilion or landmark.`,
      imagePath: heroPortrait,
      statsLine: `Dom ${campaign.dominance}% · ${campaign.dinarii} DA · Ethics ${campaign.ethicalScore}`,
      position: [0, 0.02, 1.8],
      actionLabel: 'Open Polity & Profile',
      actionTarget: { kind: 'theater', theater: 'polity' },
    });

    // 1b) Examinator-III — the visible Vetting Agent who speaks in the world
    list.push({
      id: 'entity_examinator',
      name: campaign.vetting.vettingAgentName || 'Examinator-III',
      subtitle: campaign.vetting.completed
        ? 'Vetting Agent · Trial of Spirit sealed'
        : `Vetting Agent · Trial of Spirit ${vettingPassedCount}/${vettingInquiries.length}`,
      category: 'Vetting Agent',
      description: campaign.vetting.completed
        ? 'His mask keeps its counsel. The four inquiries are sealed; the Gate of Initiation remembers your answers.'
        : pendingVettingInquiry
          ? `He stands at the Gate of Initiation in the plaza and listens in real time. Next inquiry: ${pendingVettingInquiry.pillar} — ${pendingVettingInquiry.question}`
          : 'All four inquiries are recorded. Only the Regula Octava duel remains before your citizenship is sealed.',
      imagePath: getCharacterPortrait('examinator'),
      statsLine: `Trial of Spirit ${vettingPassedCount}/${vettingInquiries.length} inquiries · ${campaign.vetting.duelWon ? 'Regula Octava won' : 'duel pending'}`,
      position: [VETTING_AGENT_POS[0], 0, VETTING_AGENT_POS[1]],
    });

    // 1c) Veteran Citizen — the Blender-crafted neighbour from the hero portrait
    list.push({
      id: 'entity_veteran_citizen',
      name: 'Veteran Citizen',
      subtitle: 'Civic Quarter · Neighbour',
      category: 'Houses & Citizens',
      description: actaDiurnaVeteranBlurb(campaign),
      imagePath: ASSET_PATHS.heroPortrait,
      statsLine: `Civic Quarter neighbour · crier of the Acta Diurna · Hostile War: ${actaDiurnaBoard(campaign).warCount}`,
      position: [4.05, 0, 5.72],
    });

    // 1d) Asylum Isle & the Medicus Animi
    list.push({
      id: 'entity_asylum',
      name: 'Insane Asylum · Speculum Mentis',
      subtitle: 'Asylum Isle · Panopticon Ward',
      category: 'Asylum & Ward',
      description:
        'Across the east bridge stands the Panopticon: a ring of gothic columns and cyan watching eyes around the brass Speculum Mentis. The Medicus Animi reads the mind-mirror while orderlies keep the ward, and the inmates under observation are never alone.',
      imagePath: ASSET_PATHS.loreStateControl,
      // Wave 82 — the dossier reads the live ward: count plus each non-zero
      // psychiatric state the Medicus left behind (see psychWardTally).
      statsLine: psychWardTally(campaign).asylumStatsLine,
      position: [ASYLUM_ISLE_POS[0], 0, ASYLUM_ISLE_POS[1]],
      actionLabel: 'Open Polity · Asylum',
      actionTarget: { kind: 'theater', theater: 'polity' },
    });
    list.push({
      id: 'entity_medicus_animi',
      name: 'Medicus Animi',
      subtitle: 'Psychiatrist · Keeper of the Panopticon',
      category: 'Asylum & Ward',
      description:
        'The doctor with the brow-mirror and the brass Speculum Mentis. Catharsis, aversion or conditioning: he can unwind a mind with care or bend it toward the sand. The state he leaves in an inmate is read again by the arena.',
      imagePath: ASSET_PATHS.officePsychiatristArt,
      statsLine: psychWardTally(campaign).medicusStatsLine,
      position: [ASYLUM_ISLE_POS[0] - 1.4, 0, ASYLUM_ISLE_POS[1] + 1.2],
      actionLabel: 'Open Polity · Doctrinal Offices',
      actionTarget: { kind: 'theater', theater: 'polity' },
    });

    // 1e) The Marble — Domus Libitinae and its Libitinarius
    list.push({
      id: 'entity_marble',
      name: 'The Marble · Domus Libitinae',
      subtitle: 'Undertaker’s Court · South Lane',
      category: 'Mortuary & Remains',
      description:
        `An open-vaulted columbarium on the south lane: three biers, a wall of urns, a brass balance and one brazier. ` +
        (marbleBoard.count === 0
          ? 'The biers are bare and the marble is clean. No remains await the rites.'
          : `${marbleBoard.count} ${marbleBoard.count === 1 ? 'body waits' : 'bodies wait'} on the marble; ${marbleBoard.bierCount} of the three biers are shrouded. The Libitinarius judges nothing — the city asks only: burn, or bury?`),
      imagePath: ASSET_PATHS.officeLibitinariusArt,
      statsLine: `Remains awaiting the rites: ${marbleBoard.count} · ${marbleBoard.bierCount}/3 biers shrouded · Burn or Bury`,
      position: [MARBLE_POS[0], 0, MARBLE_POS[1]],
      actionLabel: 'Open the Office of Burial',
      actionTarget: { kind: 'theater', theater: 'polity' },
    });
    list.push({
      id: 'entity_libitinarius',
      name: 'Libitinarius',
      subtitle: 'Undertaker of the Marble',
      category: 'Mortuary & Remains',
      description:
        `${libitinariusLine(marbleBoard.count)} He keeps the south-lane court, the weighing table and the reading lattice; the dead come to him from the sand, the cells and the household, and he asks them only one question.`,
      imagePath: ASSET_PATHS.officeLibitinariusArt,
      statsLine: `Office of Burial · Remains awaiting the rites: ${marbleBoard.count} · ${marbleBoard.bierCount}/3 biers shrouded · no judgment, only burn or bury`,
      position: [LIBITINARIUS_POS[0], 0, LIBITINARIUS_POS[1]],
      actionLabel: 'Open the Office of Burial',
      actionTarget: { kind: 'theater', theater: 'polity' },
    });

    // 1f) The Broker's Scale — the Gutter's Cut (W2-H)
    list.push({
      id: 'entity_brokers_scale',
      name: BROKERS_SCALE_NAME,
      subtitle: 'Dark Rite · The Gutter’s Cut',
      category: 'Dark Rite',
      description: BROKERS_SCALE_COPY,
      imagePath: ASSET_PATHS.loreForum,
      statsLine: 'Dark Rite · one cut per civic duty · the pan tilts, the ledger remembers',
      position: [-3.0, 0, 7.6],
    });

    // 1g) The Nocturne — Tavern & Vice Domus (W3). Both dossiers read the real
    // tavernState / viceState / household dependence through nocturneStory.ts;
    // the same ledger drives the five-line block in the dossier below.
    const nocturne = nocturneLedger(campaign);
    list.push({
      id: 'entity_nocturne',
      name: NOCTURNE_NAME,
      subtitle: `The Nocturne · South-west Lane · ${nocturne.tavernOpen ? 'Tap-room licensed' : 'Cellar unlicensed'}`,
      category: 'Vice & Nightlife',
      description: nocturneBlurb(campaign),
      imagePath: ASSET_PATHS.loreTavernViceDomus,
      statsLine: nocturneStatsLine(campaign),
      position: [NOCTURNE_SITE.x, 0, NOCTURNE_SITE.z],
      actionLabel: 'Open Tavern & Vice',
      actionTarget: { kind: 'theater', theater: 'polity' },
    });
    list.push({
      id: 'entity_nocturne_tapster',
      name: NOCTURNE_TAPSTER_NAME,
      subtitle: 'The Nocturne · Keeper of the Tap-room',
      category: 'Vice & Nightlife',
      description: nocturneTapsterBlurb(campaign),
      imagePath: ASSET_PATHS.loreTavernViceDomus,
      statsLine: nocturneTapsterStatsLine(campaign),
      position: [
        NOCTURNE_SITE.x + NOCTURNE_TAPSTER_OFFSET.x,
        0,
        NOCTURNE_SITE.z + NOCTURNE_TAPSTER_OFFSET.z,
      ],
      actionLabel: 'Open Tavern & Vice',
      actionTarget: { kind: 'theater', theater: 'polity' },
    });

    // 1h) The Chancery of the Veil — Markus Vellus's shadow chancery (W4).
    // The three dossiers read the live Cursus Honorum seat, the Lacuna /
    // Witness Chain records and the desk's current markusBriefing through
    // chanceryStory.ts; the same snapshot lights the wall in the 3D court.
    list.push({
      id: 'entity_chancery',
      name: CHANCERY_NAME,
      subtitle: 'Markus Vellus · Cursus Honorum',
      category: 'Shadow Chancery',
      description: chanceryBlurb(campaign),
      imagePath: ASSET_PATHS.officeMarkusAuditArt,
      statsLine: chanceryStatsLine(campaign),
      position: [CHANCERY_SITE.x, 0, CHANCERY_SITE.z],
      actionLabel: 'Open the Civic Dossier',
      actionTarget: { kind: 'theater', theater: 'polity' },
    });
    list.push({
      id: 'entity_chancery_markus',
      name: CHANCERY_MARKUS_NAME,
      subtitle: 'The Veil’s Hand · Shadow Chancellor',
      category: 'Shadow Chancery',
      description: chanceryMarkusBlurb(campaign),
      imagePath: getCharacterPortrait('markus'),
      statsLine: chanceryMarkusStatsLine(campaign),
      position: [
        CHANCERY_SITE.x + CHANCERY_MARKUS_OFFSET.x,
        0,
        CHANCERY_SITE.z + CHANCERY_MARKUS_OFFSET.z,
      ],
      actionLabel: 'Open the Civic Dossier',
      actionTarget: { kind: 'theater', theater: 'polity' },
    });
    list.push({
      id: 'entity_chancery_scribe',
      name: CHANCERY_SCRIBE_NAME,
      subtitle: 'Scribe of the Lacuna',
      category: 'Shadow Chancery',
      description: chanceryScribeBlurb(campaign),
      imagePath: ASSET_PATHS.loreInfiltration,
      statsLine: chanceryScribeStatsLine(campaign),
      position: [
        CHANCERY_SITE.x + CHANCERY_SCRIBE_OFFSET.x,
        0,
        CHANCERY_SITE.z + CHANCERY_SCRIBE_OFFSET.z,
      ],
      actionLabel: 'Open the Civic Dossier',
      actionTarget: { kind: 'theater', theater: 'polity' },
    });

    // 1i) Sanctuarium Aetheris — the Aetherium and Flamen Aetheris (W8).
    // The chapel reads the live faith/dominance/Aether-grid snapshot through
    // aetherSanctuaryStory.ts (five rows + the Flamen's line), flavour only.
    list.push({
      id: 'entity_sanctuary_aetheris',
      name: AETHER_SANCTUARY_NAME,
      subtitle: AETHER_SUBTITLE,
      category: AETHER_CATEGORY,
      description: aetherSanctuaryBlurb(campaign),
      imagePath: ASSET_PATHS.loreSanctuary,
      statsLine: aetherSanctuaryStatsLine(campaign),
      position: [AETHER_SITE.x, 0, AETHER_SITE.z],
      actionLabel: AETHER_ACTION_LABEL,
      actionTarget: { kind: 'theater', theater: 'polity' },
    });
    list.push({
      id: 'entity_flamen_aetheris',
      name: AETHER_FLAMEN_NAME,
      subtitle: AETHER_FLAMEN_SUBTITLE,
      category: AETHER_CATEGORY,
      description: flamenAetherisBlurb(campaign),
      imagePath: ASSET_PATHS.loreSanctuary,
      statsLine: flamenAetherisStatsLine(campaign),
      position: [AETHER_FLAMEN_WORLD.x, 0, AETHER_FLAMEN_WORLD.z],
      actionLabel: AETHER_ACTION_LABEL,
      actionTarget: { kind: 'theater', theater: 'polity' },
    });

    // 1j) The Mädchen Yard — drill court and elite Vanguard (W14).
    // The roll reads the live `dynasty.heirs[].madchen` record through
    // madchenYardStory.ts; the yard never invents a status of its own.
    list.push({
      id: 'entity_madchen_yard',
      name: MADCHEN_YARD_NAME,
      subtitle: MADCHEN_YARD_ENTITY_SUBTITLE,
      category: MADCHEN_YARD_CATEGORY,
      description: madchenYardBlurb(campaign),
      imagePath: ASSET_PATHS.loreAtlantisMadchenVanguard,
      statsLine: madchenYardStatsLine(campaign),
      position: [MADCHEN_YARD_SITE.x, 0, MADCHEN_YARD_SITE.z],
      actionLabel: MADCHEN_YARD_ACTION_LABEL,
      actionTarget: { kind: 'theater', theater: 'polity' },
    });
    list.push({
      id: 'entity_madchen_vanguard',
      name: MADCHEN_VANGUARD_NAME,
      subtitle: MADCHEN_VANGUARD_SUBTITLE,
      category: MADCHEN_YARD_CATEGORY,
      description: madchenVanguardLine(campaign),
      imagePath: ASSET_PATHS.loreAtlantisMadchenVanguard,
      statsLine: madchenYardStatsLine(campaign),
      position: [MADCHEN_VANGUARD_WORLD.x, 0, MADCHEN_VANGUARD_WORLD.z],
      actionLabel: MADCHEN_YARD_ACTION_LABEL,
      actionTarget: { kind: 'theater', theater: 'polity' },
    });
    list.push({
      id: 'entity_drillmaster_vibia',
      name: MADCHEN_DRILLMASTER_NAME,
      subtitle: MADCHEN_DRILLMASTER_SUBTITLE,
      category: MADCHEN_YARD_CATEGORY,
      description: madchenYardTrainerLine(campaign),
      imagePath: ASSET_PATHS.loreAtlantisMadchenVanguard,
      statsLine: madchenYardStatsLine(campaign),
      position: [MADCHEN_DRILLMASTER_WORLD.x, 0, MADCHEN_DRILLMASTER_WORLD.z],
      actionLabel: MADCHEN_YARD_ACTION_LABEL,
      actionTarget: { kind: 'theater', theater: 'polity' },
    });
    // 1j2) The Atlantis Jungen — the Concilium Umbrae's shadow post (W113).
    // The Junge Umbra watches the Atlantis Mädchen yard from the shore lane at its
    // east flank; the Blender-built jungen_umbra.glb swaps into the named
    // slot below. Presence only — no new save field, no new mechanic.
    list.push({
      id: 'entity_jungen_umbra',
      name: JUNGEN_UMBRA_NAME,
      subtitle: JUNGEN_UMBRA_SUBTITLE,
      category: 'Atlantis Jungen',
      description: jungenUmbraBlurb(campaign),
      imagePath: ASSET_PATHS.loreAtlantisJungenElite,
      statsLine: jungenUmbraStatsLine(campaign),
      position: [JUNGEN_UMBRA_SITE.x, 0, JUNGEN_UMBRA_SITE.z],
      actionLabel: 'Open Civic Dossier',
      actionTarget: { kind: 'theater', theater: 'polity' },
    });

    // 2) Imperial Palace & Civic Hologram
    list.push({
      id: 'entity_palace_holo',
      name: 'Palatium Imperatoris & Civic Hologram',
      subtitle: 'Imperator Aurelian Prime · §0.1 Sovereign Throne',
      category: 'Palace & Holograms',
      description: `The obsidian-and-brass Throne Citadel projects a live cyan civic telemetry hologram: the city’s wards, its water rota and the sealed laws of Lex Atlantis. ${warFooting.line}`,
      imagePath: ASSET_PATHS.palaceHolograms,
      statsLine: `Imperator Seat · Cycle ${campaign.cycle} · ${campaign.enactedLawIds.length} Laws Sealed · Hostile War: ${warFooting.count}`,
      position: [0, 1.1, -5.5],
      actionLabel: 'Petition Imperator in Audience Hall',
      actionTarget: { kind: 'theater', theater: 'council' },
    });

    list.push({
      id: 'entity_markus',
      name: 'Chancellor Markus Vellus',
      subtitle: 'Manus Velium Spymaster · Palace Steps',
      category: 'Palace & Holograms',
      description: campaign.markusBriefing,
      imagePath: getCharacterPortrait('markus'),
      statsLine: `Schemes Executed: ${campaign.stats.schemesExecuted} · Scandals: ${campaign.stats.scandalsUncovered}`,
      position: [2.2, 0, -2.0],
      actionLabel: 'Open Civic Dossier',
      actionTarget: { kind: 'theater', theater: 'polity' },
    });

    // 3) Imperial Councils & Autonomous AI Citizens — every living agent gets a seat on the ring.
    const citizenCount = campaign.autonomousAgents.length;
    campaign.autonomousAgents.forEach((agent, idx) => {
      const seat = computeCitizenPatrolPose({ index: idx, elapsed: 0, count: citizenCount });
      const cx = seat.x;
      const cz = seat.z;
      list.push({
        id: `entity_agent_${agent.id}`,
        name: agent.name,
        subtitle: `${agent.officeTitle} · ${agent.clauseRef}`,
        category: 'Council & AI',
        description: `${agent.currentActivity} Active Mission: "${agent.activeMission.title}" (${agent.activeMission.progress}%).`,
        imagePath: getCharacterPortrait('citizen', { role: agent.role, gender: agent.gender }),
        statsLine: `Loyalty ${agent.loyalty}% · Affinity ${agent.relationship.affinity} (${agent.relationship.bondStatus})`,
        position: [cx, 0, cz],
        actionLabel: 'Command in Polity / Swarm Board',
        actionTarget: { kind: 'theater', theater: 'polity' },
      });
    });

    // 3b) The seated authorities — Imperator + the three Curia voices. Each
    // authority is its own pickable entity; names come from AUDIENCE_AUTHORITIES.
    imperiumAuthorities().forEach((authority) => {
      const isThrone = authority.rigArchetype === 'imperator';
      const portraitRole =
        authority.authorityId === 'council_law'
          ? 'consiliarius_legalis'
          : authority.authorityId === 'council_ethics'
            ? 'consiliarius_ethicorum'
            : authority.authorityId === 'council_integrity'
              ? 'consiliarius_integritatis'
              : '';
      list.push({
        id: authority.entityId,
        name: authority.name,
        subtitle: isThrone
          ? '§0.1 Sovereign Mandate · Palatine Throne Dais'
          : `${authority.latinTitle} · ${authority.clauseRef}`,
        category: 'Council & AI',
        description: isThrone
          ? `The Imperator stands upon the Palatine throne dais as the visible Sovereign Mantle. ${warFooting.line}`
          : `${authority.name} holds the Curia seat of ${authority.latinTitle} (${authority.clauseRef}).`,
        imagePath: isThrone
          ? getCharacterPortrait('imperator')
          : getCharacterPortrait('citizen', { role: portraitRole, gender: authority.gender }),
        statsLine: isThrone
          ? `Sovereign Mandate · Cycle ${campaign.cycle}`
          : `${authority.clauseRef} · Curia Seat · Cycle ${campaign.cycle}`,
        position: [authority.position[0], authority.position[1], authority.position[2]],
        actionLabel: 'Petition in Audience Hall',
        actionTarget: { kind: 'theater', theater: 'council' },
      });
    });

    // 3c) The slave field — every living slave is a person with a pickable
    // dossier, not scenery bundled into the Domus.
    const fieldSlaves = livingImperiumSlaves(campaign);
    fieldSlaves.forEach((slave, idx) => {
      const pose = slaveFieldPose(idx, fieldSlaves.length);
      const bound = slave.id === campaign.activeSlaveId;
      list.push({
        id: slaveEntityId(slave.id),
        name: slave.name,
        subtitle: bound ? 'Enlisted Slave · Battle-bound · Slave Field' : 'Slave · Slave Field',
        category: 'Slave Field',
        description: `Taken from ${slave.origin} in Cycle ${slave.capturedCycle}. Health ${slave.health}%, work rate ${slave.workRate}%. ${bound ? 'Enlisted to follow the Sovereign in battle.' : 'Stands on the Slave Field west of the Basilica.'}`,
        imagePath: getCharacterPortrait('slave', { gender: slave.gender }),
        statsLine: `Health ${slave.health}% · Work Rate ${slave.workRate}% · ${slave.working ? 'Working' : 'Idle'}`,
        position: [pose.x, pose.y + 0.02, pose.z],
        actionLabel: 'Visit House & Lineage',
        actionTarget: { kind: 'theater', theater: 'polity' },
      });
    });

    // 4) Domus Patriciorum: Sovereign Villa, Spouse, Children & Houses
    list.push({
      id: 'entity_domus_villa',
      name: `Domus ${shortHouse} & Patrician Houses`,
      subtitle: `Generation ${campaign.dynasty.generation} Ancestral Villa`,
      category: 'Houses & Citizens',
      description:
        'Terraced Neo-Roman patrician houses with warm hearth windows, peristyle courtyards, marble fountains, strolling citizens, and tamed household beasts.',
      imagePath: ASSET_PATHS.citizensHouses,
      statsLine: `Heirs: ${campaign.dynasty.heirs.length} · Tamed Beasts: ${campaign.pets.filter((p) => p.tamed).length}`,
      position: [-9.2, 0, 7.2],
      actionLabel: 'Visit House & Lineage',
      actionTarget: { kind: 'theater', theater: 'polity' },
    });

    const spouseAgent = campaign.dynasty.spouseAgentId
      ? campaign.autonomousAgents.find((a) => a.id === campaign.dynasty.spouseAgentId)
      : undefined;
    const spouseGender = spouseAgent?.gender ?? 'female';
    const spouseName = campaign.dynasty.spouseName || 'Lady Valeria (Patrician Confidant)';
    list.push({
      id: 'entity_spouse',
      name: spouseName,
      subtitle: campaign.dynasty.spouseName
        ? `Sworn Spouse of House ${shortHouse}`
        : 'Unwed Patrician Courtier · Eligible for Matrimonium (45+ Affinity)',
      category: 'Spouse & Children',
      description: campaign.dynasty.spouseName
        ? `Presides over Domus ${shortHouse} since Cycle ${campaign.dynasty.marriedCycle ?? 1}, advising on household politics and ready to deploy as a free-will battlefield ally.`
        : 'Build 45+ Affinity with any citizen in the Polity to celebrate a Roman-Cyberpunk marriage and establish your dynastic line.',
      imagePath: getCharacterPortrait('spouse', { gender: spouseGender }),
      statsLine: campaign.dynasty.spouseName ? 'Bond: Sworn Partner · Free-Will Ally' : 'Status: Courtship Open',
      position: [-7.6, 0, 10.55],
      actionLabel: 'Manage Marriage & Family',
      actionTarget: { kind: 'theater', theater: 'polity' },
    });

    if (campaign.dynasty.heirs.length > 0) {
      const householdCount = Math.min(RENDERED_HEIRS_LIMIT, campaign.dynasty.heirs.length);
      campaign.dynasty.heirs.slice(0, RENDERED_HEIRS_LIMIT).forEach((heir, idx) => {
        list.push({
          id: `entity_heir_${heir.id}`,
          name: heir.name,
          subtitle: `${heir.isDesignatedHeir ? 'Designated Heir' : 'Dynastic Child'} · Focus: ${heir.doctrineFocus}`,
          category: 'Spouse & Children',
          description: `Generation ${heir.generation} scion (Age ${heir.ageCycles} cycles, Mood: ${heir.autonomyMood}, Stance: ${heir.politicalStance}). Practicing ${heir.doctrineFocus} drills in the villa courtyard.`,
          imagePath: getCharacterPortrait('heir', {
            gender: heir.gender,
            doctrineFocus: heir.doctrineFocus,
            madchen: heir.madchen?.enrolled,
          }),
          statsLine: `Tutoring Lv.${heir.tutoringLevel}/3 · Affinity ${heir.affinity}`,
          position: (() => {
            const rest = computeHeirCourtyardPose(idx, 0, false, undefined, householdCount);
            return [rest.x, 0, rest.z] as [number, number, number];
          })(),
          actionLabel: 'Tutor or Designate Heir',
          actionTarget: { kind: 'theater', theater: 'polity' },
        });
      });
    } else {
      list.push({
        id: 'entity_ward_demo',
        name: 'Patrician Academy Youths',
        subtitle: 'Prospective Scions of Domus Quarter',
        category: 'Spouse & Children',
        description:
          'Young patrician scholars training with holographic scrolls in the villa garden. Marry and welcome heirs in House & Lineage to raise your own children here!',
        imagePath: getCharacterPortrait('heir', {
          gender: 'male',
          doctrineFocus: 'Jurisprudence',
        }),
        statsLine: 'Dynasty Generation 1 · Welcome Heirs in Polity',
        position: [-8.9, 0, 10.6],
        actionLabel: 'Welcome Heirs in Polity',
        actionTarget: { kind: 'theater', theater: 'polity' },
      });
    }

    // 5) Amphitheatrum Gladiator Fight & Caspian Lion
    list.push({
      id: 'entity_gladiator_arena',
      name: 'Amphitheatrum Gladiator Duel & Arena Lion',
      subtitle: `Murmillo vs Retiarius · ${campaign.gladiatorWins} Arena Triumphs`,
      category: 'Gladiator Arena',
      description:
        'Live cyber-Roman gladiator spectacle, auto-resolved in real time! Watch the armored Murmillo clash Promethium steel against the Retiarius’s voltaic trident — intervene, bet on the next fall and read the crowd while a Caspian Arena Lion prowls the blood-sand.',
      imagePath: ASSET_PATHS.gladiatorDuel,
      statsLine: `Your Arena Wins: ${campaign.gladiatorWins} · Purse: +230+ DA & +5% Dom`,
      position: [10.2, 0, 6.2],
      actionLabel: 'Enter the Real-Time Show',
      actionTarget: { kind: 'gladiator' },
    });

    // 5b) The five playable Doctrinal Offices — physical pavilions in the forum.
    OFFICE_PRACTICE_IDS.forEach((officeId) => {
      const world = OFFICE_WORLD_META[officeId];
      const view = officePracticeView(campaign, officeId);
      const held =
        campaign.currentOfficeId === officeId || campaign.currentOfficeId === 'imperator';
      const practiceState = view.usedThisCycle
        ? 'Practised this cycle'
        : !held
          ? 'Office required'
          : !view.protocols[0]?.available
            ? 'Not ready'
            : 'Practice ready';
      const subjectLine =
        view.subjects.length === 0
          ? `No eligible ${view.targetLabel.toLowerCase()} right now.`
          : `${view.subjects.length} eligible ${view.subjects.length === 1 ? 'subject' : 'subjects'} — ${view.subjects
              .slice(0, 2)
              .map((subject) => subject.name)
              .join(', ')}${view.subjects.length > 2 ? '…' : ''}.`;
      list.push({
        id: `entity_office_${officeId}`,
        name: `Office of the ${view.name}`,
        subtitle: `${view.latin} · ${held ? 'Your Office' : 'Not currently held'}`,
        category: 'Doctrinal Office',
        description: `${view.blurb} ${
          officeId === 'eugenicist'
            ? 'The Officina Generis at this pavilion holds the trait standard, the phrenology table with its holo skull, and the brass-capped gene-vats; the Bloodline Ledger at the lectern records the living roll. '
            : ''
        }${
          held
            ? 'You may enter this office’s practica from the Arena tab.'
            : `This office’s practica require holding the office of ${view.name} — or the Imperium.`
        } ${subjectLine}`,
        imagePath: world.imagePath,
        statsLine: `${held ? 'Held by you' : 'Not held'} · ${practiceState} · ${view.subjects.length} eligible`,
        position: [world.x, 0, world.z],
        actionLabel: 'Open Office Practica',
        actionTarget: { kind: 'office_practice' },
      });
    });

    // 5c) The Bloodline Ledger — the Officina Generis lectern. Read-only, live
    // from the trait standard, heirs, stock and eugenics-caused remains.
    const bloodlineRegistry = buildBloodlineRegistry(campaign);
    list.push({
      id: 'entity_bloodline_ledger',
      name: 'The Bloodline Ledger',
      subtitle: 'Officina Generis · Bloodline Registry',
      category: 'Doctrinal Office',
      description: bloodlineLedgerBlurb(bloodlineRegistry),
      imagePath: ASSET_PATHS.officeEugenicistArt,
      statsLine: bloodlineLedgerStatsLine(bloodlineRegistry),
      position: [
        OFFICE_WORLD_META.eugenicist.x + OFFICINA_LEDGER_OFFSET[0],
        0,
        OFFICE_WORLD_META.eugenicist.z + OFFICINA_LEDGER_OFFSET[1],
      ],
      actionLabel: 'Open Office Practica',
      actionTarget: { kind: 'office_practice' },
    });

    // 5d) Acta Diurna — the Forum's bronze notice board (W2-LORE-01). The board
    // reads only state that already exists, through actaDiurna.ts: the city's
    // temper, the war footing, the newest chronicle act and the newest pending
    // dispatch's title and actor — never its body or outcome. The same four
    // lines are printed in the dossier block below and read aloud on the
    // Veteran Citizen. Read-only: no save field, no engine state.
    list.push({
      id: ACTA_DIURNA_ENTITY_ID,
      name: ACTA_DIURNA_NAME,
      subtitle: ACTA_DIURNA_SUBTITLE,
      category: ACTA_DIURNA_CATEGORY,
      description: actaDiurnaBlurb(),
      imagePath: ASSET_PATHS.loreForum,
      statsLine: actaDiurnaBoard(campaign).statsLine,
      position: [ACTA_DIURNA_SITE.x, 0, ACTA_DIURNA_SITE.z],
    });

    // 6) Rival Leaders Legation
    campaign.rivalFactions.forEach((rival, idx) => {
      const rx = 8.4 + (idx % 2) * 2.6;
      const rz = -5.6 + Math.floor(idx / 2) * 2.4;
      list.push({
        id: `entity_rival_${rival.id}`,
        name: `${rival.leaderName}${rival.stigmatizedSuffix}`,
        subtitle: `${rival.leaderTitle} · ${rival.name}`,
        category: 'Rival Leader',
        description: `Ideology: ${rival.ideology}. ${
          rival.scandal.discovered
            ? `Exposed Scandal: "${rival.scandal.title}" (${rival.scandal.lexViolation}).`
            : rivalLegationLine(rival, campaign)
        }`,
        imagePath: getCharacterPortrait('rivalLeader', { id: rival.id }),
        statsLine: `Influence ${rival.influence}%${rival.disenfranchised ? ' · DISENFRANCHISED' : ''}`,
        position: [rx, 0, rz],
        actionLabel: 'Target Rival in Council',
        actionTarget: { kind: 'theater', theater: 'council' },
      });
    });

    // 7) Three Civic Posts — the current role's authored field duties
    const rankGlyph = ['I', 'II', 'III', 'IV', 'V'][civicProgress.rank - 1] ?? 'I';
    if (campaign.vetting.completed) {
      civicDuties.forEach((entry) => {
        const post = CIVIC_POSTS[entry.index];
        const stateLabel = entry.completedThisCycle
          ? 'Sealed this cycle'
          : entry.locked
            ? entry.reason || `Requires civic rank ${entry.duty.minRank}`
            : 'Ready for duty';
        list.push({
          id: `entity_civic_post_${entry.index}`,
          name: entry.duty.title,
          subtitle: `${civicRole.name} · ${entry.duty.verb} · Civic Post ${post.roman}`,
          category: 'Civic Duty',
          description: `${entry.duty.description} ${entry.duty.scene}`,
          imagePath: ASSET_PATHS.citizensHouses,
          statsLine: `Civic trust ${civicProgress.trust}/100 · Rank ${rankGlyph} · ${stateLabel}`,
          position: [post.x, 0, post.z],
          actionLabel: entry.completedThisCycle
            ? 'Duty sealed this cycle'
            : entry.locked
              ? `Locked — rank ${entry.duty.minRank} required`
              : `Open Duty: ${entry.duty.verb}`,
          actionTarget: { kind: 'civic_duty', dutyId: entry.duty.id },
          actionDisabled: entry.completedThisCycle || entry.locked,
        });
      });
    }

    return list;
  }, [campaign, companionDef.codeName, heroPortrait, officeDef.title, civicRole, civicProgress, civicDuties]);

  const [selectedEntityId, setSelectedEntityId] = useState<string>(
    campaign.vetting.completed ? 'entity_palace_holo' : 'entity_examinator',
  );
  // Wave 201 — a click on the palace-steps Markus hologram is refused: the
  // dossier never opens, and the world says why for a short beat.
  const [worldRefusal, setWorldRefusal] = useState<string | null>(null);
  useEffect(() => {
    if (!worldRefusal) return;
    const timer = window.setTimeout(() => setWorldRefusal(null), 4500);
    return () => window.clearTimeout(timer);
  }, [worldRefusal]);
  const selectedEntity =
    worldEntities.find((e) => e.id === selectedEntityId) ?? worldEntities[0];

  // Mutable refs decoupling WebGL lifecycle from volatile CampaignState ticks
  const campaignRef = useRef<CampaignState>(campaign);
  campaignRef.current = campaign;
  const officeTitleRef = useRef<string>(officeDef.title);
  officeTitleRef.current = officeDef.title;

  const heroPosRef = useRef<{
    x: number;
    z: number;
    yaw: number;
    targetX: number | null;
    targetZ: number | null;
    /** Remaining bridge waypoints for the current click-to-walk route. */
    path: Array<{ x: number; z: number }>;
  }>({
    x: 0,
    z: 1.8,
    yaw: 0,
    targetX: null,
    targetZ: null,
    path: [],
  });
  const pressedKeysRef = useRef<Set<string>>(new Set());
  const followRef = useRef<boolean>(followSovereign);
  followRef.current = followSovereign;
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const renderOnceRef = useRef<(() => void) | null>(null);
  const stageShellRef = useRef<HTMLDivElement | null>(null);
  const selectEntityCallbackRef = useRef<(id: string) => void>(setSelectedEntityId);
  selectEntityCallbackRef.current = setSelectedEntityId;

  // Wave 133 — the Concilium murmur at the Umbra post: the room is heard only
  // while the player has the post selected, so it never stacks on the
  // darkness drone that belongs to the Polity Jungen panel.
  useEffect(() => {
    audioEngine.setJungenMurmur(selectedEntityId === 'entity_jungen_umbra');
    return () => audioEngine.setJungenMurmur(false);
  }, [selectedEntityId]);

  // Wave 118 Lane B — the citadel stage. One-shot request prop, consumed once
  // by the animate loop through refs (never a second renderer, never a remount).
  const [stageUi, setStageUi] = useState<{ phase: StagePhase; request: StageRequest; beats: string } | null>(null);
  // The school's palette and mark for the in-viewport pill (seat-07's
  // strikePresentation: crimson blade for the Mädchen, shadow thread-glyph
  // for the Jungen). Pure, derived from the request, never from a survivor.
  const stagePresentation = stageUi
    ? strikePresentation({
        school: stageUi.request.school,
        severity: stageUi.request.severity,
        victimKind: stageUi.request.victimKind,
        species: stageUi.request.species,
        reducedMotion: stageUi.request.reducedMotion,
        softwareGl: stageUi.request.softwareGl,
      })
    : null;
  const stageRequestRef = useRef<StageRequest | null>(stageRequest ?? null);
  stageRequestRef.current = stageRequest ?? null;
  const onStageRequestHandledRef = useRef<(() => void) | undefined>(onStageRequestHandled);
  onStageRequestHandledRef.current = onStageRequestHandled;
  /** True while the stage owns the cast — a structural rebuild waits for it. */
  const stageActiveRef = useRef(false);
  /** Skip hook, set while a stage runs; jumps the clock to the restored beat. */
  const stageSkipRef = useRef<(() => void) | null>(null);

  // Immersive theater mode is a CSS fallback first and asks the browser for
  // real fullscreen second. That keeps the mode usable where fullscreen is
  // unavailable (embedded previews, software GL tests) without losing native
  // fullscreen + Esc handling on a normal browser.
  const enterImmersive = useCallback(() => {
    setImmersive(true);
    audioEngine.playClick();
    renderOnceRef.current?.();
    const target = stageShellRef.current;
    if (target?.requestFullscreen) {
      void target.requestFullscreen().catch(() => undefined);
    }
  }, []);

  const exitImmersive = useCallback(() => {
    setImmersive(false);
    const fullscreenEl = document.fullscreenElement;
    if (fullscreenEl && stageShellRef.current?.contains(fullscreenEl)) {
      void document.exitFullscreen().catch(() => undefined);
    }
    renderOnceRef.current?.();
  }, []);

  useEffect(() => {
    const onFullscreenChange = () => {
      if (!document.fullscreenElement && immersive) setImmersive(false);
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, [immersive]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
      ) {
        return;
      }
      if (event.key === 'Escape' && immersive) {
        // Claim the key before App's global Escape handler can suspend the
        // campaign: leaving the theater should not also open the pause menu.
        event.preventDefault();
        event.stopImmediatePropagation();
        exitImmersive();
      } else if (event.key.toLowerCase() === 'f' && !event.repeat) {
        event.preventDefault();
        event.stopImmediatePropagation();
        if (immersive) exitImmersive();
        else enterImmersive();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [immersive, enterImmersive, exitImmersive]);

  useEffect(() => {
    if (!immersive) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [immersive]);

  useEffect(
    () => () => {
      const fullscreenEl = document.fullscreenElement;
      if (fullscreenEl && stageShellRef.current?.contains(fullscreenEl)) {
        void document.exitFullscreen().catch(() => undefined);
      }
    },
    [],
  );

  const runtimeRef = useRef<SceneRuntimeState | null>(null);
  const rebuildDynamicRef = useRef<((camp: CampaignState, officeTitle: string) => void) | null>(null);
  const refreshRivalInfluenceRef = useRef<((camp: CampaignState) => void) | null>(null);

  // Mount WebGLRenderer, Scene, static city, civic quarter GLB, arena actors & animation loop ONCE
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Monotonic dynamic-cast rebuild counter (E2E: an Advance Cycle must not bump it).
    let dynamicRebuildCount = 0;
    container.setAttribute('data-world-dynamic-rebuilds', '0');

    const isSoftwareGl = detectSoftwareWebGL();
    const castShadow = !isSoftwareGl;
    const receiveShadow = !isSoftwareGl;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglError('WebGL is unavailable in this browser environment.');
      return;
    }

    const width = Math.max(320, container.clientWidth || 800);
    const height = Math.max(380, container.clientHeight || 520);

    renderer.setPixelRatio(isSoftwareGl ? 0.75 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.toneMapping = isSoftwareGl ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b1220);
    if (!isSoftwareGl) {
      scene.fog = new THREE.FogExp2(0x0b1220, 0.012);
    }

    let pmrem: THREE.PMREMGenerator | null = null;
    let envTarget: THREE.WebGLRenderTarget | null = null;
    if (!isSoftwareGl) {
      pmrem = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      envTarget = pmrem.fromScene(roomEnv, 0.04);
      scene.environment = envTarget.texture;
      scene.environmentIntensity = 0.5;
      roomEnv.dispose();
    }

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.2, 120);
    camera.position.set(...LANDMARK_CAMERAS[initialLandmark].pos);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...LANDMARK_CAMERAS[initialLandmark].target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.minDistance = 3.2;
    controls.maxDistance = 58;
    controls.maxPolarAngle = Math.PI * 0.475;
    controls.update();
    controlsRef.current = controls;

    // Atmospheric Neo-Roman Cyberpunk Lighting
    // Named since Wave 118: the citadel stage dims the village sky itself and
    // writes the saved intensity back on the restore beat.
    const hemiLight = new THREE.HemisphereLight(0x7fb5d9, 0x241912, isSoftwareGl ? 1.65 : 1.15);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xffdfb0, isSoftwareGl ? 2.75 : 2.35);
    sunLight.position.set(14, 22, 14);
    if (!isSoftwareGl) {
      sunLight.castShadow = true;
      sunLight.shadow.mapSize.set(2048, 2048);
      sunLight.shadow.camera.near = 2;
      sunLight.shadow.camera.far = 65;
      sunLight.shadow.camera.left = -22;
      sunLight.shadow.camera.right = 22;
      sunLight.shadow.camera.top = 22;
      sunLight.shadow.camera.bottom = -22;
    }
    scene.add(sunLight);
    const sunBaseIntensity = sunLight.intensity;
    const ambientPulseLights: Array<{ light: THREE.PointLight; base: number; phase: number; amount: number; speed: number }> = [];

    // Hoisted out of the block so the stage's lighting snapshot can reach the
    // holo lamp (citadelStageSpec.ts:275-296, index 0 of the point-light list).
    let holoPoint: THREE.PointLight | null = null;

    if (!isSoftwareGl) {
      const holo = new THREE.PointLight(0x3ee8d2, 2.8, 18, 1.5);
      holoPoint = holo;
      holo.position.set(0, 4.4, -5.5);
      scene.add(holo);

      const arenaFireLight = new THREE.PointLight(0xff7b32, 2.2, 14, 1.6);
      arenaFireLight.position.set(10.2, 2.6, 6.2);
      scene.add(arenaFireLight);
      ambientPulseLights.push({ light: arenaFireLight, base: 2.2, phase: 0.2, amount: 0.16, speed: 5.2 });

      const civicForumGlow = new THREE.PointLight(0x3ee8d2, 2.6, 20, 1.5);
      civicForumGlow.position.set(0, 5.0, -16.2);
      scene.add(civicForumGlow);
      ambientPulseLights.push({ light: civicForumGlow, base: 2.6, phase: 1.5, amount: 0.045, speed: 0.6 });
      const civicBridgeWarmth = new THREE.PointLight(0xffb45e, 2.2, 15, 1.6);
      civicBridgeWarmth.position.set(0, 2.6, -12.4);
      scene.add(civicBridgeWarmth);
      ambientPulseLights.push({ light: civicBridgeWarmth, base: 2.2, phase: 2.7, amount: 0.06, speed: 0.8 });
    }

    // Static Architectural Materials (lightweight Lambert on large static surfaces under software WebGL)
    const createSurfaceMat = (color: number, roughness: number, metalness = 0.1): THREE.Material =>
      isSoftwareGl
        ? new THREE.MeshLambertMaterial({ color })
        : new THREE.MeshStandardMaterial({ color, roughness, metalness });

    const basaltMat = createSurfaceMat(0x2a2936, 0.82, 0.14);
    const marbleMat = createSurfaceMat(0x454154, 0.56, 0.18);
    const brassMat = createSurfaceMat(0xd4a44a, 0.32, 0.86);
    const roofTileMat = createSurfaceMat(0x7c3626, 0.72, 0.1);
    const sandMat = createSurfaceMat(0x6b5539, 0.9, 0.05);
    const holoCyanMat: THREE.Material = isSoftwareGl
      ? new THREE.MeshBasicMaterial({
          color: 0x3ee8d2,
          wireframe: true,
          transparent: true,
          opacity: 0.86,
        })
      : new THREE.MeshStandardMaterial({
          color: 0x3ee8d2,
          emissive: 0x22ccb8,
          emissiveIntensity: 1.5,
          wireframe: true,
          transparent: true,
          opacity: 0.86,
        });
    const holoBeamMat = new THREE.MeshBasicMaterial({
      color: 0x3ee8d2,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const windowGlowMat: THREE.Material = isSoftwareGl
      ? new THREE.MeshBasicMaterial({ color: 0xffcf78 })
      : new THREE.MeshStandardMaterial({
          color: 0xffcf78,
          emissive: 0xe69c32,
          emissiveIntensity: 1.3,
        });

    // ==================== Wave 6 — world texture expansion ====================
    // Lazy, non-blocking albedo sheets laid over the static scene: the
    // Nocturne back-bar mural + bronze bar front, the Amphitheatre sand, the
    // palace apron, the Basilica/Nocturne damask banners and the columbarium
    // ashlar. Each surface keeps its flat-colour fallback until its sheet has
    // decoded; a failed load records a *-fallback marker instead of *-loaded.
    let wave6Disposed = false;
    const wave6Textures: THREE.Texture[] = [];
    const wave6DamaskBanners: THREE.Mesh[] = [];

    const loadWorldTexture = (
      key: WorldTextureKey | Wave18TextureKey | Wave87TextureKey,
      onReady: (texture: THREE.Texture) => void,
    ): void => {
      const spec =
        key in WORLD_TEXTURES
          ? WORLD_TEXTURES[key as WorldTextureKey]
          : key in WAVE18_TEXTURES
            ? WAVE18_TEXTURES[key as Wave18TextureKey]
            : WAVE87_TEXTURES[key as Wave87TextureKey];
      new THREE.TextureLoader().load(
        spec.url,
        (texture) => {
          if (wave6Disposed) {
            texture.dispose();
            return;
          }
          texture.colorSpace = THREE.SRGBColorSpace;
          texture.anisotropy = Math.min(spec.anisotropy, renderer.capabilities.getMaxAnisotropy());
          texture.wrapS = THREE.RepeatWrapping;
          texture.wrapT = THREE.RepeatWrapping;
          texture.repeat.set(spec.repeat[0], spec.repeat[1]);
          wave6Textures.push(texture);
          onReady(texture);
          containerRef.current?.setAttribute(spec.attr, '1');
          renderOnceRef.current?.();
        },
        undefined,
        () => {
          if (wave6Disposed) return;
          containerRef.current?.setAttribute(spec.fallbackAttr, '1');
          console.warn(
            `World texture "${spec.id}" (${spec.url}) could not be loaded; the flat fallback surface remains.`,
          );
        },
      );
    };

    const staticTextures: THREE.Texture[] = [];
    const labelSprites: Array<{
      sprite: THREE.Sprite;
      kind: 'district' | 'venue' | 'other';
      title: string;
      titleMetrics: LabelTitleMetrics;
      dynamic?: boolean;
    }> = [];
    const staticSpriteMats: THREE.SpriteMaterial[] = [];
    const staticPickables: THREE.Object3D[] = [];
    const staticRigs: ArticulatedActorRig[] = [];
    const actorRigById = new Map<string, ArticulatedActorRig>();

    // High-resolution living cast: the established Blender GLBs are loaded once,
    // merged by material and cloned onto the animated rigs. A missing asset
    // leaves the working procedural actor visible. No gameplay state is replaced.
    let refreshLivingCast: () => void = () => {};
    let highResCastDisposed = false;
    const highResCast = new HighResCastLibrary(() => {
      if (highResCastDisposed) return;
      container.setAttribute('data-highres-cast-loaded', highResCast.loadedIds().join(','));
      container.setAttribute('data-highres-cast-failed', highResCast.failedIds().join(','));
      refreshLivingCast();
      renderOnceRef.current?.();
    });
    highResCast.preload();
    const worldDust = addDustMotes(scene, {
      count: isSoftwareGl ? 90 : 300,
      color: 0xffd3a0,
      spread: 44,
      height: 14,
      size: 0.055,
      opacity: isSoftwareGl ? 0.24 : 0.34,
    });

    const attachPickableTo = (list: THREE.Object3D[], obj: THREE.Object3D, entityId: string) => {
      obj.userData.entityId = entityId;
      obj.traverse((child) => {
        child.userData.entityId = entityId;
      });
      list.push(obj);
    };

    const addStaticLabel = (
      parent: THREE.Object3D,
      title: string,
      colorHex: string,
      yOffset: number,
      sub?: string,
      scale = 1,
    ) => {
      const { sprite, texture, material, titleMetrics } = createLabelSprite(title, colorHex, sub);
      sprite.position.set(0, yOffset, 0);
      if (scale !== 1) sprite.scale.set(2.35 * scale, 0.62 * scale, 1);
      parent.add(sprite);
      labelSprites.push({
        sprite,
        kind: isDistrictLabel(title) ? 'district' : isVenueLabel(title) ? 'venue' : 'other',
        title,
        titleMetrics,
      });
      staticTextures.push(texture);
      staticSpriteMats.push(material);
      return sprite;
    };

    // Crisp ink-woodcut contour lines instead of a softening screen wash.
    // The shared Ink Stage Kit helper is the same pass the rite theatres use;
    // one material serves every contour in this scene.
    const inkOutlineMaterial = new THREE.LineBasicMaterial({
      color: 0x05060b,
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
    });
    const addInkOutline = (root: THREE.Object3D, angle = 26) => {
      addSharedInkOutline(root, { angle, isSoftwareGl, material: inkOutlineMaterial });
    };

    // ==================== 1. OCEAN & ISLAND LANDSCAPE ====================
    const ocean = new THREE.Mesh(
      new THREE.CylinderGeometry(34, 34, 0.3, isSoftwareGl ? 20 : 48),
      createSurfaceMat(0x0b1924, 0.25, 0.55),
    );
    ocean.position.y = -0.45;
    scene.add(ocean);

    // Living artwork: GIMP-polished eclipse sky, tidal caustics, an imperial
    // eagle hologram and depth-layer motes. Each asset degrades independently.
    const livingAtmosphere = createLivingAtmosphere(scene, {
      ocean,
      container,
      isSoftwareGl,
      maxAnisotropy: Math.min(4, renderer.capabilities.getMaxAnisotropy()),
      onChange: () => renderOnceRef.current?.(),
    });
    container.setAttribute('data-living-world-motion', 'ocean+citizens+lamps+wind');

    const mainIsland = new THREE.Mesh(new THREE.CylinderGeometry(15.2, 16.5, 0.7, 12), basaltMat);
    mainIsland.position.set(0, -0.35, 1.0);
    mainIsland.receiveShadow = receiveShadow;
    mainIsland.name = 'walkable_ground';
    scene.add(mainIsland);

    const civicIsland = new THREE.Mesh(
      new THREE.CylinderGeometry(7.2, 8.4, 0.7, 9),
      createSurfaceMat(0x241d1c, 0.92, 0.05),
    );
    civicIsland.position.set(0, -0.35, -16.2);
    civicIsland.name = 'walkable_ground';
    scene.add(civicIsland);

    const stoneBridge = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.35, 6.2), marbleMat);
    stoneBridge.position.set(0, -0.1, -11.2);
    stoneBridge.name = 'walkable_ground';
    scene.add(stoneBridge);

    const asylumIsland = new THREE.Mesh(
      new THREE.CylinderGeometry(4.8, 5.4, 0.7, isSoftwareGl ? 8 : 12),
      createSurfaceMat(0x1e1b26, 0.95, 0.06),
    );
    asylumIsland.position.set(ASYLUM_ISLE_POS[0], -0.35, ASYLUM_ISLE_POS[1]);
    asylumIsland.name = 'walkable_ground';
    scene.add(asylumIsland);

    const asylumBridge = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.35, 2.2), marbleMat);
    asylumBridge.position.set(16.4, -0.1, ASYLUM_ISLE_POS[1]);
    asylumBridge.name = 'walkable_ground';
    scene.add(asylumBridge);

    // Glowing Cyan Aether Ley-Line Roads across Atlantis
    const roadMat = createSurfaceMat(0x292836, 0.65, 0.2);
    const leyMat: THREE.Material = isSoftwareGl
      ? new THREE.MeshBasicMaterial({ color: 0x3ee8d2 })
      : new THREE.MeshStandardMaterial({
          color: 0x3ee8d2,
          emissive: 0x1ea896,
          emissiveIntensity: 1.1,
        });
    [
      { x: 0, z: -2.0, w: 2.2, d: 16, rot: 0 },
      { x: -5.2, z: -3.5, w: 9.5, d: 1.8, rot: 0 },
      { x: 5.0, z: -4.2, w: 9.5, d: 1.8, rot: 0 },
      { x: -5.0, z: 4.5, w: 10.5, d: 1.8, rot: -0.58 },
      { x: 5.2, z: 3.8, w: 10.5, d: 1.8, rot: 0.52 },
    ].forEach((rd) => {
      const road = new THREE.Mesh(new THREE.BoxGeometry(rd.w, 0.05, rd.d), roadMat);
      road.position.set(rd.x, 0.02, rd.z);
      road.rotation.y = rd.rot;
      scene.add(road);

      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(rd.w > rd.d ? rd.w : 0.14, 0.06, rd.w > rd.d ? 0.14 : rd.d),
        leyMat,
      );
      strip.position.set(rd.x, 0.03, rd.z);
      strip.rotation.y = rd.rot;
      scene.add(strip);
    });

    // ==================== 2. PALATIUM IMPERATORIS & HOLOGRAMS ====================
    const palaceGroup = new THREE.Group();
    palaceGroup.position.set(0, 0, -5.5);

    const acropolisPlinth = new THREE.Mesh<
      THREE.BoxGeometry,
      THREE.Material | THREE.Material[]
    >(new THREE.BoxGeometry(7.6, 1.1, 6.2), marbleMat);
    acropolisPlinth.position.y = 0.55;
    acropolisPlinth.receiveShadow = receiveShadow;
    palaceGroup.add(acropolisPlinth);

    const palacePlinthTopMat = createSurfaceMat(0x282631, 0.84, 0.1);
    palacePlinthTopMat.name = 'acropolis_plinth_basalt_top';
    acropolisPlinth.material = [
      marbleMat,
      marbleMat,
      palacePlinthTopMat,
      marbleMat,
      marbleMat,
      marbleMat,
    ];

    // W2-PALACE-01: the plinth carries a bordered imperial porphyry inlay
    // instead of a full-pile pattern, so only two eagle tiles read in frame.
    const palaceInlay = new THREE.Mesh(
      new THREE.PlaneGeometry(4.4, 2.0),
      createSurfaceMat(0x35242c, 0.62, 0.16),
    );
    palaceInlay.rotation.x = -Math.PI / 2;
    palaceInlay.position.set(0, 1.112, 2.05);
    palaceInlay.receiveShadow = receiveShadow;
    palaceGroup.add(palaceInlay);
    const palaceInlayEdge = (w: number, d: number, x: number, z: number) => {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(w, 0.026, d), brassMat);
      bar.position.set(x, 1.13, z);
      palaceGroup.add(bar);
    };
    palaceInlayEdge(4.56, 0.07, 0, 3.08);
    palaceInlayEdge(4.56, 0.07, 0, 1.02);
    palaceInlayEdge(0.07, 2.0, -2.24, 2.05);
    palaceInlayEdge(0.07, 2.0, 2.24, 2.05);

    const palaceSteps = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.55, 1.8), marbleMat);
    palaceSteps.position.set(0, 0.28, 3.4);
    palaceGroup.add(palaceSteps);
    const palaceStepNosing = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.06, 0.12), brassMat);
    palaceStepNosing.position.set(0, 0.56, 4.3);
    palaceGroup.add(palaceStepNosing);

    // Cased columns with a base, shaft, capital and brass collar. The front
    // row leaves the central bay open so the throne is never behind a shaft.
    const addPalaceColumn = (px: number, pz: number) => {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.16, 0.62), marbleMat);
      base.position.set(px, 1.18, pz);
      base.castShadow = castShadow;
      palaceGroup.add(base);
      const collar = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.045, 0.66), brassMat);
      collar.position.set(px, 1.285, pz);
      palaceGroup.add(collar);
      const shaft = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.225, 2.15, isSoftwareGl ? 6 : 12),
        marbleMat,
      );
      shaft.position.set(px, 2.38, pz);
      shaft.castShadow = castShadow;
      palaceGroup.add(shaft);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.16, 0.64), marbleMat);
      cap.position.set(px, 3.54, pz);
      palaceGroup.add(cap);
      const abacus = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.05, 0.7), brassMat);
      abacus.position.set(px, 3.64, pz);
      palaceGroup.add(abacus);
    };
    [-3.35, -2.3, 2.3, 3.35].forEach((px) => addPalaceColumn(px, 2.4));
    for (let px = -3.0; px <= 3.0; px += 1.5) addPalaceColumn(px, -2.2);

    const palaceHallFaceMat = new THREE.MeshStandardMaterial({
      color: 0x2a2936,
      roughness: 0.86,
      metalness: 0.12,
    });
    palaceHallFaceMat.name = 'palace_hall_face_untextured';
    const sanctumHall = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.4, 3.6), [
      basaltMat,
      basaltMat,
      basaltMat,
      basaltMat,
      palaceHallFaceMat,
      basaltMat,
    ]);
    sanctumHall.position.set(0, 2.3, -0.3);
    palaceGroup.add(sanctumHall);

    // The hall face is dressed with a pointed-arch portal, marble pilasters
    // with brass bases/capitals, two lancet glows, and a brass cornice.
    const makePalaceArch = (halfW: number, straightH: number, pointH: number) => {
      const shape = new THREE.Shape();
      shape.moveTo(-halfW, 0);
      shape.lineTo(-halfW, straightH);
      shape.quadraticCurveTo(-halfW * 0.52, straightH + pointH * 0.8, 0, straightH + pointH);
      shape.quadraticCurveTo(halfW * 0.52, straightH + pointH * 0.8, halfW, straightH);
      shape.lineTo(halfW, 0);
      shape.closePath();
      return shape;
    };
    const portalFill = new THREE.Mesh(
      new THREE.ShapeGeometry(makePalaceArch(0.68, 1.42, 0.58), isSoftwareGl ? 10 : 24),
      new THREE.MeshBasicMaterial({ color: 0x06070e }),
    );
    portalFill.position.set(0, 1.12, 1.515);
    palaceGroup.add(portalFill);
    const archOuter = makePalaceArch(0.86, 1.5, 0.64);
    archOuter.holes.push(makePalaceArch(0.68, 1.42, 0.58));
    const portalFrame = new THREE.Mesh(
      new THREE.ShapeGeometry(archOuter, isSoftwareGl ? 10 : 24),
      brassMat,
    );
    portalFrame.position.set(0, 1.12, 1.54);
    palaceGroup.add(portalFrame);

    [-2.42, -1.28, 1.28, 2.42].forEach((px) => {
      const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.24, 0.14), marbleMat);
      pilaster.position.set(px, 2.3, 1.56);
      palaceGroup.add(pilaster);
      const pBase = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.22), brassMat);
      pBase.position.set(px, 1.2, 1.58);
      palaceGroup.add(pBase);
      const pCap = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.1, 0.22), marbleMat);
      pCap.position.set(px, 3.46, 1.58);
      palaceGroup.add(pCap);
      const pCapBrass = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 0.24), brassMat);
      pCapBrass.position.set(px, 3.535, 1.58);
      palaceGroup.add(pCapBrass);
    });
    [-1.85, 1.85].forEach((wx) => {
      const lancet = new THREE.Mesh(
        new THREE.ShapeGeometry(makePalaceArch(0.2, 0.58, 0.32), isSoftwareGl ? 8 : 16),
        windowGlowMat,
      );
      lancet.position.set(wx, 2.42, 1.532);
      palaceGroup.add(lancet);
      const sill = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.07, 0.12), brassMat);
      sill.position.set(wx, 2.38, 1.57);
      palaceGroup.add(sill);
    });
    const hallCornice = new THREE.Mesh(new THREE.BoxGeometry(5.9, 0.12, 0.26), marbleMat);
    hallCornice.position.set(0, 3.54, 1.56);
    palaceGroup.add(hallCornice);
    const hallCorniceBrass = new THREE.Mesh(new THREE.BoxGeometry(5.86, 0.04, 0.28), brassMat);
    hallCorniceBrass.position.set(0, 3.46, 1.56);
    palaceGroup.add(hallCorniceBrass);

    // A real throne dais in front of the hall: the Imperator and his guards
    // stand here, not behind the old front column row.
    const throneDais = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.2, 1.7), marbleMat);
    throneDais.position.set(0, 1.2, 2.2);
    throneDais.castShadow = castShadow;
    throneDais.receiveShadow = receiveShadow;
    palaceGroup.add(throneDais);
    const throneDaisEdge = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.055, 0.06), brassMat);
    throneDaisEdge.position.set(0, 1.245, 3.07);
    palaceGroup.add(throneDaisEdge);
    const throneStep = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.1, 0.3), basaltMat);
    throneStep.position.set(0, 1.11, 3.22);
    palaceGroup.add(throneStep);
    const throneGroup = new THREE.Group();
    const throneCushionMat = new THREE.MeshStandardMaterial({
      color: 0x761b2e,
      roughness: 0.62,
      metalness: 0.08,
      emissive: new THREE.Color(0x260910),
      emissiveIntensity: 0.35,
    });
    throneCushionMat.name = 'throne_oxblood_cushion';
    const throneSeatBase = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.42, 0.72), basaltMat);
    throneSeatBase.position.set(0, 1.51, 1.95);
    throneSeatBase.castShadow = castShadow;
    throneGroup.add(throneSeatBase);
    const throneSeat = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.12, 0.66), throneCushionMat);
    throneSeat.position.set(0, 1.78, 1.95);
    throneGroup.add(throneSeat);
    const throneBack = new THREE.Mesh(new THREE.BoxGeometry(1.08, 1.65, 0.16), marbleMat);
    throneBack.position.set(0, 2.49, 1.5);
    throneBack.castShadow = castShadow;
    throneGroup.add(throneBack);
    const throneBackPanel = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.12, 0.06), throneCushionMat);
    throneBackPanel.position.set(0, 2.5, 1.595);
    throneGroup.add(throneBackPanel);
    [-0.44, 0.44].forEach((fx) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.055, 1.28, 0.08), brassMat);
      rail.position.set(fx, 2.5, 1.6);
      throneGroup.add(rail);
      const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), brassMat);
      finial.position.set(fx, 3.45, 1.5);
      throneGroup.add(finial);
    });
    const throneCrest = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.09, 0.2), brassMat);
    throneCrest.position.set(0, 3.36, 1.5);
    throneGroup.add(throneCrest);
    const throneCrestGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), brassMat);
    throneCrestGem.position.set(0, 3.5, 1.5);
    throneGroup.add(throneCrestGem);
    [-0.52, 0.52].forEach((ax) => {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.17, 0.8), marbleMat);
      arm.position.set(ax, 1.98, 1.97);
      throneGroup.add(arm);
      const armCap = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.05, 0.8), brassMat);
      armCap.position.set(ax, 2.09, 1.97);
      throneGroup.add(armCap);
      const armPost = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.34, 0.12), basaltMat);
      armPost.position.set(ax, 1.8, 2.3);
      throneGroup.add(armPost);
    });
    palaceGroup.add(throneGroup);

    // Controlled brass dome: darker metal and a restrained emissive keep the
    // dome crop below the luma gate (W2-PALACE-01) without moving the camera.
    const palaceDomeMat = new THREE.MeshStandardMaterial({
      color: 0x51412d,
      roughness: 0.62,
      metalness: 0.55,
      emissive: new THREE.Color(0x4a3014),
      emissiveIntensity: 0.22,
    });
    palaceDomeMat.name = 'palace_dome_controlled_brass';
    const palaceDome = new THREE.Mesh(
      new THREE.SphereGeometry(
        1.9,
        isSoftwareGl ? 10 : 16,
        isSoftwareGl ? 8 : 12,
        0,
        Math.PI * 2,
        0,
        Math.PI / 2,
      ),
      palaceDomeMat,
    );
    palaceDome.position.set(0, 3.5, -0.3);
    palaceGroup.add(palaceDome);

    const holoGlobeGroup = new THREE.Group();
    holoGlobeGroup.position.set(0, 4.9, 1.2);
    const holoSphere = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.15, isSoftwareGl ? 1 : 2),
      holoCyanMat,
    );
    const holoRing1 = new THREE.Mesh(
      new THREE.TorusGeometry(1.65, 0.035, isSoftwareGl ? 5 : 8, isSoftwareGl ? 20 : 48),
      brassMat,
    );
    holoRing1.rotation.x = Math.PI * 0.35;
    const holoRing2 = new THREE.Mesh(
      new THREE.TorusGeometry(1.95, 0.028, isSoftwareGl ? 5 : 8, isSoftwareGl ? 20 : 48),
      isSoftwareGl
        ? new THREE.MeshBasicMaterial({ color: 0x3ee8d2 })
        : new THREE.MeshStandardMaterial({ color: 0x3ee8d2, emissive: 0x22ccb8, emissiveIntensity: 1.6 }),
    );
    holoRing2.rotation.y = Math.PI * 0.28;
    holoRing2.rotation.x = -Math.PI * 0.3;
    const holoCone = new THREE.Mesh(
      new THREE.ConeGeometry(1.5, 3.4, isSoftwareGl ? 12 : 24, 1, true),
      holoBeamMat,
    );
    holoCone.position.y = -1.7;
    holoCone.rotation.x = Math.PI;
    holoGlobeGroup.add(holoSphere, holoRing1, holoRing2, holoCone);
    palaceGroup.add(holoGlobeGroup);

    [-3.4, 3.4].forEach((ox) => {
      const holoPillar = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), holoCyanMat);
      holoPillar.position.set(ox, 2.2, 2.6);
      palaceGroup.add(holoPillar);
    });

    // Gothic ink-cathedral silhouette behind the throne hall: lancet-lit spires
    // that echo the 2D artwork's crow-stepped basilica and eclipsed sky.
    [
      { ox: -2.92, oz: -2.85, h: 3.85, spire: 2.7, r: 0.43 },
      { ox: 2.92, oz: -2.85, h: 3.85, spire: 2.7, r: 0.43 },
      { ox: -1.72, oz: -3.18, h: 2.92, spire: 2.1, r: 0.34 },
      { ox: 1.72, oz: -3.18, h: 2.92, spire: 2.1, r: 0.34 },
    ].forEach((spire, idx) => {
      const wing = new THREE.Mesh(
        new THREE.BoxGeometry(spire.r * 2.2, spire.h, spire.r * 2.2),
        basaltMat,
      );
      wing.position.set(spire.ox, 1.1 + spire.h / 2, spire.oz);
      palaceGroup.add(wing);
      const pinnacle = new THREE.Mesh(
        new THREE.ConeGeometry(spire.r * 1.42, spire.spire, 4),
        roofTileMat,
      );
      pinnacle.rotation.y = Math.PI / 4;
      pinnacle.position.set(spire.ox, 1.1 + spire.h + spire.spire / 2, spire.oz);
      palaceGroup.add(pinnacle);
      const finial = new THREE.Mesh(
        new THREE.CylinderGeometry(0.016, 0.035, 0.42, 6),
        brassMat,
      );
      finial.position.set(spire.ox, 1.1 + spire.h + spire.spire + 0.2, spire.oz);
      palaceGroup.add(finial);
      const lancet = new THREE.Mesh(
        new THREE.BoxGeometry(0.13, spire.h * 0.58, 0.035),
        idx % 2 === 0 ? holoCyanMat : windowGlowMat,
      );
      lancet.position.set(spire.ox, 1.1 + spire.h * 0.56, spire.oz + spire.r * 1.12);
      palaceGroup.add(lancet);
    });

    addInkOutline(palaceGroup);
    attachPickableTo(staticPickables, palaceGroup, 'entity_palace_holo');
    scene.add(palaceGroup);

    // Distant gothic skyline — ink-black cathedral silhouettes with candle-lit
    // lancets. They sit beyond the walkable bounds and give the bay its depth.
    // Typed as the standard surface material so the Wave-87 facade loader can
    // set map/emissiveMap directly; on the software path createSurfaceMat
    // returns a MeshLambertMaterial which exposes the same properties.
    const skylineMat = createSurfaceMat(0x10121d, 0.95, 0.08) as THREE.MeshStandardMaterial;
    const skylineBannerMat = createSurfaceMat(0x641c24, 0.88, 0.05);
    [
      { x: -24, z: -11, w: 4.3, d: 4.1, h: 10.5, spire: 5.8, accent: windowGlowMat },
      { x: 28, z: -17, w: 4.8, d: 4.2, h: 13.5, spire: 6.8, accent: holoCyanMat },
      { x: -25, z: 8, w: 3.8, d: 3.9, h: 9.2, spire: 5.2, accent: holoCyanMat },
      { x: 29, z: 12, w: 4.2, d: 4.0, h: 11.2, spire: 6.0, accent: windowGlowMat },
      { x: -11, z: -31, w: 4.0, d: 3.8, h: 9.5, spire: 5.4, accent: windowGlowMat },
      { x: 12, z: -32, w: 4.8, d: 4.4, h: 12.0, spire: 6.4, accent: holoCyanMat },
      { x: -19, z: -22, w: 3.5, d: 3.5, h: 7.4, spire: 4.4, accent: windowGlowMat },
      { x: 19, z: -24, w: 3.9, d: 3.7, h: 8.6, spire: 4.9, accent: windowGlowMat },
    ].forEach((tower, idx) => {
      const group = new THREE.Group();
      group.position.set(tower.x, -0.45, tower.z);
      group.rotation.y = Math.atan2(-tower.x, -tower.z);
      const shell = new THREE.Mesh(
        new THREE.BoxGeometry(tower.w, tower.h, tower.d),
        skylineMat,
      );
      shell.position.y = tower.h / 2;
      group.add(shell);
      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(Math.max(tower.w, tower.d) * 0.61, tower.spire, 4),
        roofTileMat,
      );
      roof.rotation.y = Math.PI / 4;
      roof.position.y = tower.h + tower.spire / 2;
      group.add(roof);
      const needle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.025, 0.06, tower.spire * 0.55, 6),
        brassMat,
      );
      needle.position.y = tower.h + tower.spire + tower.spire * 0.22;
      group.add(needle);
      for (let row = 0; row < 3; row += 1) {
        for (let col = -1; col <= 1; col += 2) {
          const lancet = new THREE.Mesh(
            new THREE.BoxGeometry(0.22, 0.64, 0.045),
            row === 1 && col === 1 && idx % 3 === 0 ? holoCyanMat : tower.accent,
          );
          lancet.position.set(
            col * tower.w * 0.22,
            tower.h * 0.3 + row * tower.h * 0.22,
            tower.d / 2 + 0.03,
          );
          group.add(lancet);
        }
      }
      const banner = new THREE.Mesh(
        new THREE.BoxGeometry(0.47, Math.min(2.1, tower.h * 0.3), 0.04),
        skylineBannerMat,
      );
      banner.position.set(0, tower.h * 0.67, tower.d / 2 + 0.06);
      group.add(banner);
      addInkOutline(group);
      scene.add(group);
    });

    // W2-SKYLINE-01 — one generated gothic facade sheet on the shared skyline
    // material covers every face of all 8 towers (32 faces). The same sheet is
    // its own emissive map: the stone is near-black so the lit glass reads at
    // distance without a light, geometry or pickable change.
    loadWorldTexture('skylineGothicFacade', (texture) => {
      skylineMat.map = texture;
      skylineMat.color.setHex(0xffffff);
      skylineMat.emissiveMap = texture;
      skylineMat.emissive.setHex(0xffffff);
      skylineMat.emissiveIntensity = 0.5;
      skylineMat.needsUpdate = true;
    });

    // Wave 88 — Eclipse Cathedral in the empty skyline gap (W2-ECLIPSE-CATHEDRAL-01).
    // One 8.4 x 9.2 m GLB, two materials (front plate + 2 m tiling wall plate),
    // authored front +Z by Blender's export_yup. Both maps are tracked so the
    // remount cleanup disposes them with the rest of the scene.
    let eclipseCathedralDisposed = false;
    const eclipseCathedralTextures: THREE.Texture[] = [];
    new GLTFLoader().load(
      '/models/eclipse_cathedral.glb',
      (gltf) => {
        if (eclipseCathedralDisposed) {
          // RT88-05: the unmount cleanup ran before this late parse finished.
          // Dispose what the loader just created so the glTF textures/geometries do not leak.
          gltf.scene.traverse((child) => {
            const mesh = child as THREE.Mesh;
            if (!mesh.isMesh) return;
            const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
            for (const mat of mats) {
              const standard = mat as THREE.MeshStandardMaterial;
              if (!standard) continue;
              standard.map?.dispose();
              standard.emissiveMap?.dispose();
              standard.dispose();
            }
            mesh.geometry?.dispose();
          });
          return;
        }
        const root = gltf.scene;
        root.name = 'eclipse_cathedral_glb';
        root.position.set(0, -0.45, -32.0);
        root.traverse((child) => {
          const mesh = child as THREE.Mesh;
          if (!mesh.isMesh) return;
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          for (const mat of mats) {
            const standard = mat as THREE.MeshStandardMaterial;
            if (!standard) continue;
            if ('envMapIntensity' in standard) standard.envMapIntensity = 0.85;
            // The 72 m FogExp2 wash (transmittance 0.42) buried the lit glass; keep the landmark's
            // emission readable like the eclipse shells (which are fog-exempt too).
            standard.fog = false;
            if (standard.name && standard.name.includes('Eclipse')) {
              standard.emissiveIntensity = 2.0;
            }
            if (standard.map) eclipseCathedralTextures.push(standard.map);
            if (standard.emissiveMap) eclipseCathedralTextures.push(standard.emissiveMap);
          }
        });
        addInkOutline(root);
        scene.add(root);
        containerRef.current?.setAttribute('data-eclipse-cathedral-loaded', '1');
        renderOnceRef.current?.();
      },
      undefined,
      () => {
        containerRef.current?.setAttribute('data-eclipse-cathedral-fallback', '1');
        console.warn('Eclipse Cathedral GLB missing; the existing skyline holds.');
      },
    );

    // The blood-red annular eclipse from the plate archive, hanging low over
    // the bay. Geometry is unlit and ignores the fog so the wound stays vivid.
    const eclipse = new THREE.Group();
    eclipse.position.set(0, 8, -44);
    const eclipseDisc = new THREE.Mesh(
      new THREE.CircleGeometry(3.1, 48),
      new THREE.MeshBasicMaterial({ color: 0x04050a, fog: false, side: THREE.DoubleSide }),
    );
    const eclipseRim = new THREE.Mesh(
      new THREE.RingGeometry(3.1, 3.42, 48),
      new THREE.MeshBasicMaterial({
        color: 0xff5c3c,
        fog: false,
        transparent: true,
        opacity: 0.88,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    eclipseRim.position.z = 0.02;
    const eclipseHalo = new THREE.Mesh(
      new THREE.RingGeometry(3.42, 4.9, 48),
      new THREE.MeshBasicMaterial({
        color: 0xc3372c,
        fog: false,
        transparent: true,
        opacity: 0.2,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    eclipseHalo.position.z = 0.03;
    eclipse.add(eclipseDisc, eclipseRim, eclipseHalo);
    scene.add(eclipse);

    // ==================== 3. BASILICA OF PRECEDENT & CONCILIUM ====================
    const councilCenter = new THREE.Group();
    councilCenter.position.set(-10.2, 0, -3.5);

    // Nave platform.
    const councilFloor = new THREE.Mesh(
      new THREE.CylinderGeometry(4.6, 5.0, 0.28, isSoftwareGl ? 14 : 24),
      marbleMat,
    );
    councilFloor.position.y = 0.14;
    councilFloor.receiveShadow = receiveShadow;
    councilCenter.add(councilFloor);

    // BFT dais at the head of the nave.
    const councilDais = new THREE.Mesh(
      new THREE.CylinderGeometry(1.15, 1.32, 0.34, isSoftwareGl ? 10 : 16),
      basaltMat,
    );
    councilDais.position.set(0, 0.4, -1.15);
    councilCenter.add(councilDais);

    // Colonnade — two rows of gothic columns with brass capitals.
    for (let side = -1; side <= 1; side += 2) {
      for (let i = -2; i <= 2; i += 1) {
        const col = new THREE.Mesh(
          new THREE.CylinderGeometry(0.16, 0.2, 2.7, isSoftwareGl ? 6 : 10),
          marbleMat,
        );
        col.position.set(side * 2.6, 1.55, i * 0.92);
        col.castShadow = castShadow;
        councilCenter.add(col);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.42), brassMat);
        cap.position.set(side * 2.6, 2.96, i * 0.92);
        councilCenter.add(cap);
      }
    }

    // Ribbed vault beams arcing over the nave.
    for (let i = -2; i <= 2; i += 1) {
      const rib = new THREE.Mesh(
        new THREE.TorusGeometry(2.55, 0.05, isSoftwareGl ? 3 : 5, isSoftwareGl ? 10 : 18, Math.PI),
        brassMat,
      );
      // TorusGeometry already gives the upper XY semicircle: transverse arches
      // spring from the column capitals and crown above the nave.
      rib.position.set(0, 2.96, i * 0.92);
      councilCenter.add(rib);
    }

    // Rose window — the frozen law burning at the far wall.
    const apseWall = new THREE.Mesh(new THREE.BoxGeometry(4.6, 4.3, 0.3), basaltMat);
    apseWall.position.set(0, 2.3, -3.5);
    apseWall.receiveShadow = receiveShadow;
    councilCenter.add(apseWall);
    const apseCornice = new THREE.Mesh(new THREE.BoxGeometry(4.9, 0.14, 0.4), marbleMat);
    apseCornice.position.set(0, 4.52, -3.5);
    councilCenter.add(apseCornice);
    const roseGroup = new THREE.Group();
    roseGroup.position.set(0, 2.75, -3.2);
    const roseRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.15, 0.08, isSoftwareGl ? 6 : 10, isSoftwareGl ? 16 : 28),
      brassMat,
    );
    roseGroup.add(roseRing);
    const roseGlow = new THREE.Mesh(
      new THREE.CircleGeometry(1.02, isSoftwareGl ? 12 : 28),
      new THREE.MeshBasicMaterial({
        color: 0x3ee8d2,
        transparent: true,
        opacity: 0.26,
        depthWrite: false,
      }),
    );
    roseGroup.add(roseGlow);
    for (let i = 0; i < 12; i += 1) {
      const angle = (i / 12) * Math.PI * 2;
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.035, 1.04, 0.03), brassMat);
      spoke.position.set(Math.cos(angle) * 0.5, Math.sin(angle) * 0.5, 0.01);
      spoke.rotation.z = angle;
      roseGroup.add(spoke);
    }
    councilCenter.add(roseGroup);

    // Wave 5 — first texture pass. The stained-glass roundel is cropped from
    // the Basilica plate (`scripts/blender/textures/basilica_rose.jpg`), UV-
    // mapped and embedded in a GLB decal; the apse backdrop uses a generated
    // seamless marble sheet (`public/textures/atlantean_marble.jpg`). Both
    // load asynchronously and degrade to the old cyan rose glow / flat wall.
    let basilicaTextureDisposed = false;
    const basilicaLoadedTextures: THREE.Texture[] = [];
    const roseDecalLoader = new GLTFLoader();
    roseDecalLoader.load(
      '/models/basilica_rose_window.glb',
      (gltf) => {
        if (basilicaTextureDisposed) return;
        const decal = gltf.scene;
        decal.name = 'basilica_rose_texture_decal';
        // The GLB is authored facing +Z at origin; sit it just behind the
        // existing brass spokes/ring (world z -6.69..-6.62) and in front of
        // the apse wall (front face -6.85). Do not rotate.
        decal.position.set(-10.2, 2.75, -6.72);
        decal.traverse((child) => {
          const mesh = child as THREE.Mesh;
          if (!mesh.isMesh) return;
          mesh.renderOrder = 2;
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          for (const mat of mats) {
            const standard = mat as THREE.MeshStandardMaterial;
            if (standard && 'emissiveIntensity' in standard) standard.emissiveIntensity = 0.9;
            if (standard && standard.map) basilicaLoadedTextures.push(standard.map);
            if (standard && standard.emissiveMap) basilicaLoadedTextures.push(standard.emissiveMap);
          }
        });
        scene.add(decal);
        roseGlow.visible = false;
        containerRef.current?.setAttribute('data-rose-texture-loaded', '1');
        renderOnceRef.current?.();
      },
      undefined,
      () => {
        containerRef.current?.setAttribute('data-rose-texture-fallback', '1');
        console.warn(
          'Basilica rose-window texture could not be loaded; the cyan rose glow remains.',
        );
      },
    );
    new THREE.TextureLoader().load(
      '/textures/atlantean_marble.jpg',
      (texture) => {
        if (basilicaTextureDisposed) {
          texture.dispose();
          return;
        }
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
        basilicaLoadedTextures.push(texture);
        const backdrop = new THREE.Mesh(
          new THREE.PlaneGeometry(4.46, 4.16),
          new THREE.MeshStandardMaterial({
            map: texture,
            roughness: 0.72,
            metalness: 0.16,
            color: 0xffffff,
          }),
        );
        backdrop.name = 'basilica_apse_textured_backdrop';
        backdrop.position.set(-10.2, 2.3, -6.84);
        scene.add(backdrop);
        containerRef.current?.setAttribute('data-marble-texture-loaded', '1');
        renderOnceRef.current?.();
      },
      undefined,
      () => {
        containerRef.current?.setAttribute('data-marble-texture-fallback', '1');
        console.warn('Basilica marble backdrop texture could not be loaded; the flat apse wall remains.');
      },
    );

    // Twin Aquila guardians at the south entrance.
    [-2.3, 2.3].forEach((gx) => {
      const pedestal = new THREE.Mesh(
        new THREE.CylinderGeometry(0.3, 0.42, 0.92, isSoftwareGl ? 6 : 10),
        basaltMat,
      );
      pedestal.position.set(gx, 0.46, 2.45);
      councilCenter.add(pedestal);
      const eagleBody = new THREE.Mesh(
        new THREE.SphereGeometry(0.19, isSoftwareGl ? 6 : 10, isSoftwareGl ? 4 : 8),
        brassMat,
      );
      eagleBody.position.set(gx, 1.06, 2.45);
      councilCenter.add(eagleBody);
      [-1, 1].forEach((dir) => {
        const wing = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.055, 0.16), brassMat);
        wing.position.set(gx + dir * 0.29, 1.07, 2.45);
        wing.rotation.z = dir * -0.42;
        councilCenter.add(wing);
      });
    });

    // Crimson standard banners along the nave.
    [-3.5, 3.5].forEach((bx) => {
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.03, 0.045, 2.1, isSoftwareGl ? 5 : 8),
        brassMat,
      );
      pole.position.set(bx, 1.19, 1.6);
      councilCenter.add(pole);
      const banner = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.35, 0.05), skylineBannerMat);
      banner.position.set(bx, 1.55, 1.6);
      councilCenter.add(banner);
      wave6DamaskBanners.push(banner);
    });

    const bftCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), holoCyanMat);
    bftCore.position.set(0, 1.85, -1.15);
    councilCenter.add(bftCore);
    const bftBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.5, 0.5, 2.4, isSoftwareGl ? 6 : 12, 1, true),
      holoBeamMat,
    );
    bftBeam.position.set(0, 0.95, -1.15);
    councilCenter.add(bftBeam);

    addStaticLabel(
      councilCenter,
      'Basilica of Precedent',
      '#3EE8D2',
      3.5,
      'Concilium · BFT Holo & Frozen Law',
    );
    addInkOutline(councilCenter);
    scene.add(councilCenter);

    // ==================== 4. DOMUS PATRICIORUM ARCHITECTURE ====================
    const domusConfigs = [
      { x: -9.4, z: 6.8, w: 2.9, d: 2.4, h: 1.55, isSovereignVilla: true },
      { x: -12.4, z: 5.4, w: 2.1, d: 1.8, h: 1.2, isSovereignVilla: false },
      { x: -12.2, z: 8.8, w: 2.2, d: 1.9, h: 1.25, isSovereignVilla: false },
      { x: -6.2, z: 8.9, w: 2.1, d: 1.8, h: 1.18, isSovereignVilla: false },
      { x: -5.8, z: 5.6, w: 2.0, d: 1.7, h: 1.15, isSovereignVilla: false },
    ];

    domusConfigs.forEach((hc) => {
      const house = new THREE.Group();
      house.position.set(hc.x, 0, hc.z);

      const walls = new THREE.Mesh(
        new THREE.BoxGeometry(hc.w, hc.h, hc.d),
        hc.isSovereignVilla ? marbleMat : basaltMat,
      );
      walls.position.y = hc.h / 2;
      walls.castShadow = castShadow;
      house.add(walls);

      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(Math.max(hc.w, hc.d) * 0.78, 0.85, 4),
        roofTileMat,
      );
      roof.rotation.y = Math.PI / 4;
      roof.position.y = hc.h + 0.42;
      house.add(roof);

      const win = new THREE.Mesh(new THREE.BoxGeometry(hc.w * 0.55, 0.28, hc.d + 0.06), windowGlowMat);
      win.position.y = hc.h * 0.58;
      house.add(win);

      addInkOutline(house);
      attachPickableTo(staticPickables, house, 'entity_domus_villa');
      scene.add(house);
    });

    const fountain = new THREE.Mesh(
      new THREE.CylinderGeometry(0.75, 0.85, 0.35, isSoftwareGl ? 10 : 16),
      marbleMat,
    );
    fountain.position.set(-8.2, 0.18, 7.6);
    scene.add(fountain);

    const arenaCrowdBobbers: Array<{ mesh: THREE.Object3D; phase: number; baseY: number }> = [];
    const arenaMobAnchors: Array<{ anchor: THREE.Group; modelId: HighResModelId; desiredHeight: number }> = [];
    const arenaMobSigns: Array<{ sign: THREE.Object3D; phase: number }> = [];

    // ==================== 5. AMPHITHEATRUM ATLANTIDIS (ARTICULATED DUEL + VFX) ====================
    const arenaGroup = new THREE.Group();
    arenaGroup.position.set(ARENA_CENTER_WORLD[0], 0, ARENA_CENTER_WORLD[2]);

    const outerWallMat = marbleMat.clone();
    outerWallMat.side = THREE.DoubleSide;
    const outerWall = new THREE.Mesh(
      new THREE.CylinderGeometry(4.6, 4.9, 2.2, isSoftwareGl ? 16 : 28, 1, true),
      outerWallMat,
    );
    outerWall.position.y = 1.1;
    arenaGroup.add(outerWall);

    const upperRim = new THREE.Mesh(
      new THREE.TorusGeometry(4.62, 0.16, isSoftwareGl ? 5 : 8, isSoftwareGl ? 18 : 36),
      brassMat,
    );
    upperRim.rotation.x = Math.PI / 2;
    upperRim.position.y = 2.2;
    arenaGroup.add(upperRim);

    const arenaHoloRing = new THREE.Mesh(
      new THREE.TorusGeometry(3.4, 0.045, isSoftwareGl ? 5 : 8, isSoftwareGl ? 20 : 48),
      isSoftwareGl
        ? new THREE.MeshBasicMaterial({ color: 0x3ee8d2 })
        : new THREE.MeshStandardMaterial({ color: 0x3ee8d2, emissive: 0x22ccb8, emissiveIntensity: 1.6 }),
    );
    arenaHoloRing.rotation.x = Math.PI / 2;
    arenaHoloRing.position.y = 3.1;
    arenaGroup.add(arenaHoloRing);

    const sandFloor = new THREE.Mesh(
      new THREE.CylinderGeometry(3.9, 3.9, 0.16, isSoftwareGl ? 16 : 28),
      sandMat,
    );
    sandFloor.position.y = 0.08;
    arenaGroup.add(sandFloor);

    // Ink-woodcut blood rites: dark blood pools, crimson pennants, a bobbing
    // mob of silhouettes and a hostile spectator hologram over the sand.
    const bloodMat = new THREE.MeshBasicMaterial({
      color: 0x65101b,
      transparent: true,
      opacity: 0.74,
      depthWrite: false,
    });
    [
      [-1.35, 1.25, 1.05],
      [1.2, -0.78, 0.86],
      [0.45, 1.65, 0.62],
      [-0.55, -1.58, 0.76],
    ].forEach(([bx, bz, br], idx) => {
      const bloodPool = new THREE.Mesh(new THREE.CircleGeometry(br, isSoftwareGl ? 10 : 20), bloodMat);
      bloodPool.rotation.x = -Math.PI / 2;
      bloodPool.rotation.z = idx * 0.72;
      bloodPool.position.set(bx, 0.173, bz);
      arenaGroup.add(bloodPool);
    });
    for (let i = 0; i < 8; i += 1) {
      const angle = (i / 8) * Math.PI * 2 + 0.2;
      const pennant = new THREE.Mesh(
        new THREE.BoxGeometry(0.54, isSoftwareGl ? 0.9 : 1.22, 0.045),
        skylineBannerMat,
      );
      pennant.position.set(Math.cos(angle) * 4.87, 1.55, Math.sin(angle) * 4.87);
      pennant.rotation.y = Math.PI / 2 - angle;
      arenaGroup.add(pennant);
    }
    // Wave 31 — The mob is no longer anonymous cones. A thinner ring of
    // Blender-authored high-resolution spectators stands on the new gallery
    // around the sand. Each has a readable placard, varied silhouette, and
    // the humiliating arena props from the real armory (rubber chicken,
    // pacifier scepter, shame crown, shock collar, gilded manacles).
    const arenaMobBaseY = 2.24;
    const arenaMobWalkway = new THREE.Mesh(
      new THREE.RingGeometry(4.72, 6.22, isSoftwareGl ? 24 : 72, 1),
      outerWallMat,
    );
    arenaMobWalkway.rotation.x = -Math.PI / 2;
    arenaMobWalkway.position.y = arenaMobBaseY;
    arenaMobWalkway.receiveShadow = receiveShadow;
    arenaGroup.add(arenaMobWalkway);
    const arenaMobRail = new THREE.Mesh(
      new THREE.TorusGeometry(6.18, 0.075, isSoftwareGl ? 5 : 8, isSoftwareGl ? 24 : 64),
      brassMat,
    );
    arenaMobRail.rotation.x = Math.PI / 2;
    arenaMobRail.position.y = arenaMobBaseY - 0.01;
    arenaGroup.add(arenaMobRail);

    const createMobSign = (headline: string, subline: string, accent: string, boardScale = 1): THREE.Group => {
      const cw = 512;
      const ch = 232;
      const canvas = document.createElement('canvas');
      canvas.width = cw;
      canvas.height = ch;
      const ctx = canvas.getContext('2d');
      const sign = new THREE.Group();
      sign.userData.arenaMobSign = true;
      if (ctx) {
        ctx.fillStyle = '#20080c';
        ctx.fillRect(0, 0, cw, ch);
        ctx.strokeStyle = '#d2a04a';
        ctx.lineWidth = 12;
        ctx.strokeRect(7, 7, cw - 14, ch - 14);
        ctx.strokeStyle = accent;
        ctx.lineWidth = 3;
        ctx.strokeRect(23, 23, cw - 46, ch - 46);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        let size = 76;
        ctx.font = '700 ' + size + 'px Georgia, serif';
        while (size > 34 && ctx.measureText(headline).width > cw - 58) {
          size -= 3;
          ctx.font = '700 ' + size + 'px Georgia, serif';
        }
        ctx.fillStyle = '#fff0c8';
        ctx.fillText(headline, cw / 2, ch * 0.43);
        ctx.font = 'italic 600 30px Georgia, serif';
        ctx.fillStyle = accent;
        ctx.fillText(subline, cw / 2, ch * 0.76);
        const texture = new THREE.CanvasTexture(canvas);
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
        staticTextures.push(texture);
        const boardMat = new THREE.MeshBasicMaterial({
          map: texture,
          side: THREE.DoubleSide,
          toneMapped: false,
        });
        const board = new THREE.Mesh(new THREE.PlaneGeometry(1.28, 0.58), boardMat);
        board.position.set(0, 2.03 * boardScale, 0.02);
        board.scale.set(boardScale, boardScale, 1);
        const stick = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.55 * boardScale, 0.06), brassMat);
        stick.position.set(0, 1.31 * boardScale, 0);
        sign.add(board, stick);
        sign.traverse((item) => {
          item.userData.arenaMobCostume = true;
        });
      }
      return sign;
    };

    const arenaMobSpecs: Array<{
      theta: number;
      modelId: HighResModelId;
      height: number;
      gear?: ArenaWeaponId;
      gearScale?: number;
      gearAt?: [number, number, number];
      gearRot?: [number, number, number];
      sign: [string, string];
      accent: string;
    }> = [
      { theta: 3.05, modelId: 'guenevera', height: 1.6769, gear: 'rubber_chicken', gearScale: 1.55, gearAt: [0.324, 0.92, 0.199], gearRot: [0, 0.05, -0.18], sign: ['THUMBS DOWN', 'POLLICE VERSO'], accent: '#ea6652' },
      { theta: 3.34, modelId: 'speculatrix_shade', height: 1.7511, gear: 'pacifier_scepter', gearScale: 1.2, gearAt: [0.35, 0.70, 0.146], sign: ['NO MERCY', 'LAUGH WHILE HE BLEEDS'], accent: '#e6b24a' },
      { theta: 3.66, modelId: 'ancilla_oliva', height: 1.6738, gear: 'cap_and_bells', gearScale: 1.05, gearAt: [0, 1.506, 0], sign: ['BREAD & BLOOD', 'THE MOB WANTS MORE'], accent: '#e6b24a' },
      { theta: 3.96, modelId: 'murmillo_bulwark', height: 1.94, gear: 'thorn_crown', gearScale: 1.05, gearAt: [0, 1.79, 0], sign: ['TEAR HIM APART', 'SIC SEMPER LUSOR'], accent: '#ea6652' },
      { theta: 4.26, modelId: 'praetoria_sentinel', height: 1.9805, gear: 'gilded_manacles', gearScale: 1.25, gearAt: [0.337, 1.447, 0.174], sign: ['MAKE HIM DANCE', 'ANOTHER ROUND'], accent: '#e6b24a' },
      { theta: 5.12, modelId: 'ancilla_umbra', height: 1.7257, gear: 'shock_collar', gearScale: 1.15, gearAt: [0, 1.466, 0], sign: ['SHAME! SHAME!', 'THE LEDGER REMEMBERS'], accent: '#ea6652' },
      { theta: 5.42, modelId: 'matrona_consort', height: 1.7208, gear: 'rubber_chicken', gearScale: 1.65, gearAt: [0.337, 0.935, 0.206], gearRot: [0, 0.05, -0.18], sign: ['THUMBS DOWN', 'POLLICE VERSO'], accent: '#ea6652' },
      { theta: 5.74, modelId: 'barbarian_warlord', height: 2.02, gear: 'wooden_rudis', gearScale: 1.05, gearAt: [0.351, 0.851, 0.17], sign: ['CRUSH THE CHAMPION', 'DEATH IS A SPECTACLE'], accent: '#e6b24a' },
      { theta: 6.02, modelId: 'retiarius_netcaster', height: 1.8, gear: 'rubber_chicken', gearScale: 1.7, gearAt: [0.331, 0.937, 0.202], gearRot: [0, 0.05, -0.18], sign: ['LAUGH AT THE FALLEN', 'MORS VEL GLORIA'], accent: '#ea6652' },
      { theta: 6.21, modelId: 'ancilla_bronze', height: 1.7521, gear: 'pacifier_scepter', gearScale: 1.2, gearAt: [0.339, 0.678, 0.141], sign: ['BREAD & BLOOD', 'THE MOB WANTS MORE'], accent: '#e6b24a' },
    ];
    const arenaMobGearIds = new Set<string>();
    for (let i = 0; i < arenaMobSpecs.length; i += 1) {
      if (isSoftwareGl && i % 3 === 1) continue;
      const spec = arenaMobSpecs[i];
      const anchor = new THREE.Group();
      anchor.name = 'arena_highres_mob_' + i;
      anchor.position.set(Math.cos(spec.theta) * 5.5, arenaMobBaseY, Math.sin(spec.theta) * 5.5);
      anchor.rotation.y = Math.atan2(-anchor.position.x, -anchor.position.z);
      arenaGroup.add(anchor);
      anchor.userData.arenaCrowdGesture = 'idle';
      anchor.userData.actorAnimController = {
        getState: () => (anchor.userData.arenaCrowdGesture as ActorAnimState | undefined) ?? 'idle',
      };
      arenaMobAnchors.push({ anchor, modelId: spec.modelId, desiredHeight: spec.height });
      const sign = createMobSign(spec.sign[0], spec.sign[1], spec.accent);
      anchor.add(sign);
      arenaMobSigns.push({ sign, phase: i * 0.83 });
      if (spec.gear) {
        const prop = createArenaGearProp(spec.gear, spec.gearScale ?? 1);
        if (prop) {
          const at = spec.gearAt ?? [0.34, 1.02, 0.2];
          prop.position.set(at[0], at[1], at[2]);
          if (spec.gearRot) prop.rotation.set(spec.gearRot[0], spec.gearRot[1], spec.gearRot[2]);
          prop.traverse((item) => {
            item.userData.arenaMobCostume = true;
          });
          anchor.add(prop);
          arenaMobGearIds.add(spec.gear);
        }
      }
      arenaCrowdBobbers.push({ mesh: anchor, phase: i * 0.83, baseY: arenaMobBaseY });
    }
    container.setAttribute('data-arena-vicious-atmosphere', 'imperator-pulvinar+vicious-mob+humiliation-gear');
    container.setAttribute('data-arena-humiliation-gear', [...arenaMobGearIds].join(','));
    container.setAttribute('data-arena-highres-mob', '0');

    // A proper royal pulvinar gives the wicked Imperator a face, a crown and
    // a throne above the mob. The old centre spire was removed so he reads
    // clearly from the arena camera, rather than hiding behind its shaft.
    const arenaRoyalBox = new THREE.Group();
    arenaRoyalBox.name = 'arena_imperators_pulvinar';
    arenaGroup.add(arenaRoyalBox);
    const royalDais = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.98, 1.27), marbleMat);
    royalDais.position.set(0, 2.73, -5.66);
    royalDais.castShadow = castShadow;
    royalDais.receiveShadow = receiveShadow;
    arenaRoyalBox.add(royalDais);
    const royalStep = new THREE.Mesh(new THREE.BoxGeometry(3.34, 0.27, 0.54), marbleMat);
    royalStep.position.set(0, 2.375, -4.98);
    arenaRoyalBox.add(royalStep);
    const royalCarpet = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.025, 1.2), skylineBannerMat);
    royalCarpet.position.set(0, 3.228, -5.66);
    arenaRoyalBox.add(royalCarpet);
    for (const px of [-1.3, 1.3]) {
      const canopyPost = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.35, 0.12), basaltMat);
      canopyPost.position.set(px, 4.395, -5.62);
      arenaRoyalBox.add(canopyPost);
      const postCap = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, 0.2), brassMat);
      postCap.position.set(px, 5.56, -5.62);
      arenaRoyalBox.add(postCap);
      const brazierBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.1, 0.16, 10), brassMat);
      brazierBowl.position.set(px * 0.86, 3.42, -4.92);
      arenaRoyalBox.add(brazierBowl);
      const brazierFlame = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), windowGlowMat);
      brazierFlame.position.set(px * 0.86, 3.6, -4.92);
      brazierFlame.scale.y = 1.26;
      arenaRoyalBox.add(brazierFlame);
    }
    const royalCanopy = new THREE.Mesh(new THREE.BoxGeometry(3.04, 0.2, 1.38), roofTileMat);
    royalCanopy.position.set(0, 5.68, -5.66);
    royalCanopy.castShadow = castShadow;
    arenaRoyalBox.add(royalCanopy);
    const royalTrim = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.06, 1.54), brassMat);
    royalTrim.position.set(0, 5.56, -5.66);
    arenaRoyalBox.add(royalTrim);
    const royalValance = new THREE.Mesh(new THREE.BoxGeometry(2.86, 0.3, 0.07), skylineBannerMat);
    royalValance.position.set(0, 5.39, -4.95);
    arenaRoyalBox.add(royalValance);
    const royalBackdrop = new THREE.Mesh(new THREE.BoxGeometry(2.64, 1.1, 0.06), skylineBannerMat);
    royalBackdrop.position.set(0, 4.72, -6.27);
    arenaRoyalBox.add(royalBackdrop);
    const royalFinial = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.6, 4), brassMat);
    royalFinial.rotation.y = Math.PI / 4;
    royalFinial.position.set(0, 6.08, -5.66);
    arenaRoyalBox.add(royalFinial);

    const arenaRoyalAnchor = new THREE.Group();
    arenaRoyalAnchor.name = 'arena_highres_imperator';
    arenaRoyalAnchor.position.set(0, 3.23, -5.66);
    arenaGroup.add(arenaRoyalAnchor);
    arenaRoyalAnchor.userData.arenaCrowdGesture = 'idle';
    arenaRoyalAnchor.userData.actorAnimController = {
      getState: () => (arenaRoyalAnchor.userData.arenaCrowdGesture as ActorAnimState | undefined) ?? 'idle',
    };
    arenaMobAnchors.push({ anchor: arenaRoyalAnchor, modelId: 'executioner', desiredHeight: 2.22 });
    const imperialLaurel = createArenaGearProp('laurel_dominator', 1.2);
    if (imperialLaurel) {
      imperialLaurel.position.set(0, 1.99, 0.03);
      imperialLaurel.traverse((item) => {
        item.userData.arenaMobCostume = true;
      });
      arenaRoyalAnchor.add(imperialLaurel);
    }
    const imperialNameSign = createMobSign('IMPERATOR AURELIAN', 'CAESAR · THUMBS DOWN', '#ffd369', 0.95);
    imperialNameSign.position.set(0, 0.01, 0.72);
    imperialNameSign.children[1].visible = false;
    arenaRoyalAnchor.add(imperialNameSign);

    addStaticLabel(
      arenaGroup,
      'PANEM ET CIRCENSES',
      '#F08E8E',
      6.72,
      'MORS VEL GLORIA · IMPERATOR AURELIAN · THE MOB IS WATCHING',
    );

    const combatPivot = new THREE.Group();
    combatPivot.position.y = ARENA_CENTER_WORLD[1];

    const murmilloRig = buildArticulatedHumanoid({
      archetype: 'murmillo',
      castShadow,
      receiveShadow,
    });
    murmilloRig.root.userData.highResModel = 'murmillo_bulwark';
    const murmilloCtrl = createActorAnimController(murmilloRig, { phaseOffset: 0.15 });
    staticRigs.push(murmilloRig);
    actorRigById.set('murmillo', murmilloRig);

    const retiariusRig = buildArticulatedHumanoid({
      archetype: 'retiarius',
      castShadow,
      receiveShadow,
    });
    retiariusRig.root.userData.highResModel = 'retiarius_netcaster';
    const retiariusCtrl = createActorAnimController(retiariusRig, { phaseOffset: 0.55 });
    staticRigs.push(retiariusRig);
    actorRigById.set('retiarius', retiariusRig);

    const arenaLionRig = buildArticulatedBeast({
      archetype: 'arena_lion',
      castShadow,
      receiveShadow,
    });
    arenaLionRig.root.userData.highResModel = 'lion';
    const arenaLionCtrl = createActorAnimController(arenaLionRig, { phaseOffset: 0.95 });
    staticRigs.push(arenaLionRig);
    actorRigById.set('arenaLion', arenaLionRig);

    combatPivot.add(murmilloRig.root, retiariusRig.root, arenaLionRig.root);
    arenaGroup.add(combatPivot);
    addInkOutline(arenaGroup);
    attachPickableTo(staticPickables, arenaGroup, 'entity_gladiator_arena');
    scene.add(arenaGroup);

    // ==================== 5b. DOCTRINAL OFFICES — THE FIVE PLAYABLE PAVILIONS ====================
    const officeAnimations: Array<{
      pivot: THREE.Group;
      ring: THREE.Mesh;
      phase: number;
      spin: number;
      direction: number;
      /** Resting pivot height; the generic five sit at 1.62, the vat sigil above the vat. */
      baseY?: number;
    }> = [];

    // ------------------------------------------------------------------
    // The Officina Generis — bespoke Eugenecist atelier, built inside the
    // same pavilion loop at the same site and pickable. One brass-capped
    // glass gene-vat (horned beast silhouette only), a phrenology table
    // with its holo skull, the Bloodline Ledger lectern and a Registrar.
    // No new lights or image textures; all motion rides holoRate.
    // ------------------------------------------------------------------
    interface OfficinaAnimations {
      vatGlassMat: THREE.Material;
      holoPivot: THREE.Group;
      holoRing: THREE.Mesh;
      pedigreePivot: THREE.Group;
    }
    let officinaAnimations: OfficinaAnimations | null = null;
    let ledgerPickable: THREE.Object3D | null = null;
    const officinaControllers: ActorAnimController[] = [];
    let magisterDisposed = false;
    let officeCastDisposed = false;
    let officeCastLoaded = 0;

    /** Heated: cyan emissive breathing 0.65–0.95 (opacity on software GL). Cold: dark cylinder. */
    const applyVatGlow = (mat: THREE.Material, heated: boolean, breath: number) => {
      if (mat instanceof THREE.MeshStandardMaterial) {
        mat.color.setHex(heated ? 0x7ce0c9 : 0x1b3034);
        mat.emissive.setHex(heated ? 0x22ccb8 : 0x000000);
        mat.emissiveIntensity = heated ? breath : 0;
        mat.opacity = heated ? 0.34 : 0.24;
      } else if (mat instanceof THREE.MeshBasicMaterial) {
        mat.color.setHex(heated ? 0x7ce0c9 : 0x1b3034);
        mat.opacity = heated ? breath : 0.22;
      }
    };

    const buildOfficinaGeneris = (
      parent: THREE.Group,
    ): { animations: OfficinaAnimations; ledger: THREE.Group; controller: ActorAnimController | null } => {
      const boneMat = createSurfaceMat(0xd9cfbb, 0.9, 0.02);
      const vatDarkMat = new THREE.MeshBasicMaterial({ color: 0x050c11 });
      const officinaHoloMat = new THREE.MeshBasicMaterial({
        color: 0x7ce0c9,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      });
      const startHeated = campaignRef.current.eugenicsPolicy?.active === true;
      const vatGlassMat: THREE.Material = isSoftwareGl
        ? new THREE.MeshBasicMaterial({
            color: 0x7ce0c9,
            transparent: true,
            opacity: 0.34,
            depthWrite: false,
            side: THREE.DoubleSide,
          })
        : new THREE.MeshStandardMaterial({
            color: 0x7ce0c9,
            emissive: 0x22ccb8,
            emissiveIntensity: 0.8,
            roughness: 0.2,
            metalness: 0.06,
            transparent: true,
            opacity: 0.34,
            depthWrite: false,
            side: THREE.DoubleSide,
          });
      applyVatGlow(vatGlassMat, startHeated, isSoftwareGl ? 0.34 : 0.8);

      // (i) One glass gene-vat on a low basalt plinth, back-left of the dais.
      // The silhouette inside is a horned beast — never a human body.
      const vatX = -0.62;
      const vatZ = -0.26;
      const vatPlinth = new THREE.Mesh(
        new THREE.CylinderGeometry(0.3, 0.4, 0.46, isSoftwareGl ? 8 : 12),
        basaltMat,
      );
      vatPlinth.position.set(vatX, 0.16 + 0.23, vatZ);
      vatPlinth.castShadow = castShadow;
      parent.add(vatPlinth);

      const vatGlass = new THREE.Mesh(
        new THREE.CylinderGeometry(0.29, 0.33, 1.68, isSoftwareGl ? 8 : 16, 1, true),
        vatGlassMat,
      );
      vatGlass.position.set(vatX, 0.62 + 0.84, vatZ); // top rim at y 2.30
      vatGlass.renderOrder = 3;
      parent.add(vatGlass);

      const vatCap = new THREE.Mesh(
        new THREE.TorusGeometry(0.3, 0.045, isSoftwareGl ? 4 : 6, isSoftwareGl ? 10 : 22),
        brassMat,
      );
      vatCap.rotation.x = Math.PI / 2;
      vatCap.position.set(vatX, 2.3, vatZ);
      parent.add(vatCap);

      const vatLid = new THREE.Mesh(
        new THREE.CylinderGeometry(0.25, 0.3, 0.09, isSoftwareGl ? 8 : 14),
        brassMat,
      );
      vatLid.position.set(vatX, 2.345, vatZ);
      parent.add(vatLid);

      const vatPipeGeo = new THREE.BoxGeometry(0.05, 2.14, 0.05);
      const vatPipeLeft = new THREE.Mesh(vatPipeGeo, brassMat);
      vatPipeLeft.position.set(vatX - 0.345, 1.23, vatZ - 0.02);
      parent.add(vatPipeLeft);
      const vatPipeRight = new THREE.Mesh(vatPipeGeo, brassMat);
      vatPipeRight.position.set(vatX + 0.345, 1.23, vatZ - 0.02);
      parent.add(vatPipeRight);

      const beast = new THREE.Group();
      beast.position.set(vatX, 1.2, vatZ);
      const beastBody = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, isSoftwareGl ? 6 : 10, isSoftwareGl ? 5 : 8),
        vatDarkMat,
      );
      beastBody.scale.set(0.9, 1.2, 0.82);
      beastBody.position.y = 0.05;
      beast.add(beastBody);
      const beastHead = new THREE.Mesh(
        new THREE.SphereGeometry(0.1, isSoftwareGl ? 6 : 10, isSoftwareGl ? 5 : 8),
        vatDarkMat,
      );
      beastHead.position.set(0, 0.35, 0.03);
      beast.add(beastHead);
      const hornGeo = new THREE.ConeGeometry(0.032, 0.17, 4);
      const hornLeft = new THREE.Mesh(hornGeo, vatDarkMat);
      hornLeft.position.set(-0.075, 0.49, 0.02);
      hornLeft.rotation.z = 0.42;
      beast.add(hornLeft);
      const hornRight = new THREE.Mesh(hornGeo, vatDarkMat);
      hornRight.position.set(0.075, 0.49, 0.02);
      hornRight.rotation.z = -0.42;
      beast.add(hornRight);
      parent.add(beast);

      // (ii) Phrenology table: marble lectern, cranium + jaw, two brass
      // caliper arms, and the cyan holo skull reading above them.
      const tableGroup = new THREE.Group();
      tableGroup.position.set(-0.36, 0.16, 0.66);
      tableGroup.rotation.y = 0.18;
      parent.add(tableGroup);
      const tableTop = 0.68;
      const tableLectern = new THREE.Mesh(new THREE.BoxGeometry(0.46, tableTop, 0.32), marbleMat);
      tableLectern.position.y = tableTop / 2;
      tableLectern.castShadow = castShadow;
      tableGroup.add(tableLectern);

      const cranium = new THREE.Mesh(
        new THREE.SphereGeometry(0.13, isSoftwareGl ? 7 : 12, isSoftwareGl ? 5 : 8),
        boneMat,
      );
      cranium.position.set(0, tableTop + 0.12, 0.01);
      cranium.scale.set(1, 0.95, 1.05);
      tableGroup.add(cranium);
      const craniumJaw = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.075, 0.11), boneMat);
      craniumJaw.position.set(0, tableTop + 0.005, 0.055);
      tableGroup.add(craniumJaw);

      const caliperGeo = new THREE.BoxGeometry(0.018, 0.34, 0.018);
      const caliperLeft = new THREE.Mesh(caliperGeo, brassMat);
      caliperLeft.position.set(-0.15, tableTop + 0.14, 0.07);
      caliperLeft.rotation.z = 0.3;
      tableGroup.add(caliperLeft);
      const caliperRight = new THREE.Mesh(caliperGeo, brassMat);
      caliperRight.position.set(0.15, tableTop + 0.14, 0.07);
      caliperRight.rotation.z = -0.3;
      tableGroup.add(caliperRight);

      const holoPivot = new THREE.Group();
      holoPivot.position.set(0, 1.3, 0.02);
      tableGroup.add(holoPivot);
      const holoSkull = new THREE.Mesh(
        new THREE.SphereGeometry(0.105, isSoftwareGl ? 6 : 10, isSoftwareGl ? 4 : 8),
        holoCyanMat,
      );
      holoSkull.position.y = 0.08;
      holoSkull.scale.set(0.92, 1, 1.05);
      holoPivot.add(holoSkull);
      const holoJaw = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.055, 0.09), holoCyanMat);
      holoJaw.position.set(0, -0.02, 0.02);
      holoPivot.add(holoJaw);
      const holoRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.185, 0.011, isSoftwareGl ? 3 : 5, isSoftwareGl ? 12 : 24),
        officinaHoloMat,
      );
      holoRing.rotation.x = Math.PI / 2;
      holoRing.position.y = -0.02;
      holoPivot.add(holoRing);

      // (iii) The Bloodline Ledger — brass eagle stand, open book, five-node
      // holo pedigree. The only new pickable: entity_bloodline_ledger.
      const ledger = new THREE.Group();
      ledger.position.set(OFFICINA_LEDGER_OFFSET[0], 0.16, OFFICINA_LEDGER_OFFSET[1]);
      parent.add(ledger);

      const ledgerPedestal = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.84, 0.22), marbleMat);
      ledgerPedestal.position.y = 0.42;
      ledgerPedestal.castShadow = castShadow;
      ledger.add(ledgerPedestal);
      const ledgerTrim = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.05, 0.26), brassMat);
      ledgerTrim.position.y = 0.86;
      ledger.add(ledgerTrim);

      const eagleBody = new THREE.Mesh(new THREE.SphereGeometry(0.052, 6, 4), brassMat);
      eagleBody.position.set(0, 0.99, -0.07);
      ledger.add(eagleBody);
      const wingGeo = new THREE.ConeGeometry(0.055, 0.22, 4);
      const eagleWingLeft = new THREE.Mesh(wingGeo, brassMat);
      eagleWingLeft.position.set(-0.12, 1.06, -0.07);
      eagleWingLeft.rotation.z = 0.95;
      ledger.add(eagleWingLeft);
      const eagleWingRight = new THREE.Mesh(wingGeo, brassMat);
      eagleWingRight.position.set(0.12, 1.06, -0.07);
      eagleWingRight.rotation.z = -0.95;
      ledger.add(eagleWingRight);

      const pageGeo = new THREE.BoxGeometry(0.18, 0.022, 0.25);
      const pageLeft = new THREE.Mesh(pageGeo, boneMat);
      pageLeft.position.set(-0.085, 0.915, 0.035);
      pageLeft.rotation.z = 0.16;
      ledger.add(pageLeft);
      const pageRight = new THREE.Mesh(pageGeo, boneMat);
      pageRight.position.set(0.085, 0.915, 0.035);
      pageRight.rotation.z = -0.16;
      ledger.add(pageRight);

      const pedigreePivot = new THREE.Group();
      pedigreePivot.position.set(0, 1.32, -0.02);
      ledger.add(pedigreePivot);
      const nodeGeo = new THREE.OctahedronGeometry(0.032, 0);
      const pedigreeNodes: Array<[number, number]> = [
        [0, 0.13],
        [-0.12, 0.02],
        [0.12, 0.02],
        [-0.065, -0.13],
        [0.065, -0.13],
      ];
      for (const [nodeX, nodeY] of pedigreeNodes) {
        const node = new THREE.Mesh(nodeGeo, officinaHoloMat);
        node.position.set(nodeX, nodeY, 0);
        pedigreePivot.add(node);
      }
      const pedigreeEdgeGeo = new THREE.BufferGeometry();
      pedigreeEdgeGeo.setAttribute(
        'position',
        new THREE.Float32BufferAttribute(
          [
            0, 0.13, 0, -0.12, 0.02, 0,
            0, 0.13, 0, 0.12, 0.02, 0,
            -0.12, 0.02, 0, -0.065, -0.13, 0,
            0.12, 0.02, 0, 0.065, -0.13, 0,
          ],
          3,
        ),
      );
      pedigreePivot.add(
        new THREE.LineSegments(
          pedigreeEdgeGeo,
          new THREE.LineBasicMaterial({
            color: 0x7ce0c9,
            transparent: true,
            opacity: 0.42,
            depthWrite: false,
          }),
        ),
      );

      // The Magister Generis now comes from the Blender GLB (loaded next to the
      // pavilion below); the old procedural Registrar was retired here.

      // Label: Officina Generis · Magister Generis at y ≈ 2.4.
      addStaticLabel(parent, 'Officina Generis', '#7CE0C9', 2.4, 'Magister Generis');

      return {
        animations: { vatGlassMat, holoPivot, holoRing, pedigreePivot },
        ledger,
        controller: null,
      };
    };

    OFFICE_PRACTICE_IDS.forEach((officeId) => {
      const meta = OFFICE_WORLD_META[officeId];
      const officeGroup = new THREE.Group();
      officeGroup.position.set(meta.x, 0, meta.z);

      const dais = new THREE.Mesh(
        new THREE.CylinderGeometry(0.78, 0.92, 0.16, isSoftwareGl ? 8 : 14),
        marbleMat,
      );
      dais.position.y = 0.08;
      officeGroup.add(dais);

      if (officeId === 'eugenicist') {
        const built = buildOfficinaGeneris(officeGroup);
        officinaAnimations = built.animations;
        ledgerPickable = built.ledger;
        if (built.controller) officinaControllers.push(built.controller);
        // The fifth sigil: a cyan octahedron and ring hovering above the gene-vat,
        // so the Officina still carries the shared five-pavilion crest rhythm.
        const eugenicistGlyphPivot = new THREE.Group();
        eugenicistGlyphPivot.position.set(-0.62, 2.95, -0.26);
        eugenicistGlyphPivot.add(
          new THREE.Mesh(
            new THREE.OctahedronGeometry(0.2, 0),
            new THREE.MeshBasicMaterial({ color: OFFICE_WORLD_META.eugenicist.colorNum }),
          ),
        );
        officeGroup.add(eugenicistGlyphPivot);
        const eugenicistSigilRing = new THREE.Mesh(
          new THREE.TorusGeometry(0.52, 0.022, isSoftwareGl ? 3 : 6, isSoftwareGl ? 12 : 28),
          new THREE.MeshBasicMaterial({
            color: OFFICE_WORLD_META.eugenicist.colorNum,
            transparent: true,
            opacity: 0.64,
            depthWrite: false,
          }),
        );
        eugenicistSigilRing.rotation.x = Math.PI / 2;
        eugenicistSigilRing.position.set(-0.62, 2.72, -0.26);
        officeGroup.add(eugenicistSigilRing);
        officeAnimations.push({
          pivot: eugenicistGlyphPivot,
          ring: eugenicistSigilRing,
          phase: officeAnimations.length * 1.2566,
          spin: 0.55,
          direction: 1,
          baseY: 2.95,
        });
        addInkOutline(officeGroup);
        attachPickableTo(staticPickables, officeGroup, `entity_office_${officeId}`);
        attachPickableTo(staticPickables, ledgerPickable, 'entity_bloodline_ledger');
        scene.add(officeGroup);

        // Swap the procedural Registrar for the Blender-crafted Magister Generis
        // (static display GLB) beside the ledger lectern.
        const magisterLoader = new GLTFLoader();
        magisterLoader.load(
          '/models/eugenicist_magister_generis.glb',
          (gltf) => {
            if (magisterDisposed) return;
            const magister = gltf.scene;
            magister.name = 'eugenicist_magister_generis_glb';
            magister.position.set(meta.x + 0.32, 0.16, meta.z + 0.28);
            magister.rotation.y = -0.28;
            magister.traverse((child) => {
              if ((child as THREE.Mesh).isMesh) {
                const mesh = child as THREE.Mesh;
                mesh.castShadow = castShadow;
                mesh.receiveShadow = receiveShadow;
                const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
                for (const mat of mats) {
                  const standard = mat as THREE.MeshStandardMaterial;
                  if (standard && 'envMapIntensity' in standard) standard.envMapIntensity = 0.9;
                }
              }
            });
            addInkOutline(magister);
            magister.traverse((child) => {
              child.userData.entityId = 'entity_office_eugenicist';
            });
            staticPickables.push(magister);
            if (runtimeRef.current) {
              runtimeRef.current.pickableObjects = [
                ...runtimeRef.current.staticPickables,
                ...(runtimeRef.current.dynamic?.pickables ?? []),
              ];
            }
            scene.add(magister);
            containerRef.current?.setAttribute('data-magister-loaded', '1');
            containerRef.current?.setAttribute('data-eugenicist-loaded', '1');
            officeCastLoaded += 1;
            containerRef.current?.setAttribute('data-office-cast-loaded', String(officeCastLoaded));
            renderOnceRef.current?.();
          },
          undefined,
          () => console.warn('Eugenicist Magister Generis GLB could not be loaded; the Officina still works.'),
        );
        return;
      }

      const pedestal = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.95, 0.5), basaltMat);
      pedestal.position.y = 0.63;
      pedestal.castShadow = castShadow;
      officeGroup.add(pedestal);

      const band = new THREE.Mesh(
        new THREE.TorusGeometry(0.32, 0.035, isSoftwareGl ? 4 : 6, isSoftwareGl ? 10 : 16),
        brassMat,
      );
      band.rotation.x = Math.PI / 2;
      band.position.y = 1.14;
      officeGroup.add(band);

      let glyphGeometry: THREE.BufferGeometry;
      if (meta.glyph === 'octahedron') glyphGeometry = new THREE.OctahedronGeometry(0.3, 0);
      else if (meta.glyph === 'icosahedron') glyphGeometry = new THREE.IcosahedronGeometry(0.3, 0);
      else if (meta.glyph === 'sphere') glyphGeometry = new THREE.SphereGeometry(0.27, isSoftwareGl ? 8 : 14, isSoftwareGl ? 6 : 10);
      else if (meta.glyph === 'cone') glyphGeometry = new THREE.ConeGeometry(0.28, 0.52, 4);
      else glyphGeometry = new THREE.BoxGeometry(0.4, 0.4, 0.4);
      const glyph = new THREE.Mesh(glyphGeometry, new THREE.MeshBasicMaterial({ color: meta.colorNum }));
      if (meta.glyph === 'cone') glyph.rotation.y = Math.PI / 4;
      if (meta.glyph === 'cube') glyph.rotation.set(0.55, 0.6, 0);
      const glyphPivot = new THREE.Group();
      glyphPivot.position.y = 1.62;
      glyphPivot.add(glyph);
      officeGroup.add(glyphPivot);

      const sigilRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.56, 0.022, isSoftwareGl ? 3 : 6, isSoftwareGl ? 12 : 28),
        new THREE.MeshBasicMaterial({
          color: meta.colorNum,
          transparent: true,
          opacity: 0.72,
          depthWrite: false,
        }),
      );
      sigilRing.rotation.x = Math.PI / 2;
      sigilRing.position.y = 1.22;
      officeGroup.add(sigilRing);
      const officeIndex = officeAnimations.length;
      officeAnimations.push({
        pivot: glyphPivot,
        ring: sigilRing,
        phase: officeIndex * 1.2566,
        spin: 0.55 + officeIndex * 0.05,
        direction: officeIndex % 2 === 0 ? 1 : -1,
      });

      // Wave 8-D keepers are 1.9–2.1 m tall (Executioner 2.13 m with axe); lift
      // the pavilion plate above their heads so it no longer covers them.
      addStaticLabel(officeGroup, meta.name, meta.color, 2.85, meta.latin);
      addInkOutline(officeGroup);
      attachPickableTo(staticPickables, officeGroup, `entity_office_${officeId}`);
      scene.add(officeGroup);

      // Wave 8-D: the Chemist, Psychiatrist, Executioner and Libitinarius keepers
      // step out of their pavilions as Blender GLBs, facing the plaza. The
      // procedural pavilion, sigil, label and pedestal remain the fallback.
      const cast = OFFICE_CAST_GLB[officeId];
      if (cast) {
        const castLoader = new GLTFLoader();
        castLoader.load(
          cast.url,
          (gltf) => {
            if (officeCastDisposed) return;
            const keeper = gltf.scene;
            keeper.name = cast.sceneName;
            keeper.position.set(meta.x + cast.dx, 0.16, meta.z + cast.dz);
            keeper.rotation.y = -meta.x * 0.1;
            keeper.traverse((child) => {
              if ((child as THREE.Mesh).isMesh) {
                const mesh = child as THREE.Mesh;
                mesh.castShadow = castShadow;
                mesh.receiveShadow = receiveShadow;
                const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
                for (const mat of mats) {
                  const standard = mat as THREE.MeshStandardMaterial;
                  if (standard && 'envMapIntensity' in standard) standard.envMapIntensity = 0.9;
                }
              }
            });
            addInkOutline(keeper);
            keeper.traverse((child) => {
              child.userData.entityId = `entity_office_${officeId}`;
            });
            staticPickables.push(keeper);
            if (runtimeRef.current) {
              runtimeRef.current.pickableObjects = [
                ...runtimeRef.current.staticPickables,
                ...(runtimeRef.current.dynamic?.pickables ?? []),
              ];
            }
            scene.add(keeper);
            officeCastLoaded += 1;
            containerRef.current?.setAttribute(cast.attr, '1');
            containerRef.current?.setAttribute('data-office-cast-loaded', String(officeCastLoaded));
            renderOnceRef.current?.();
          },
          undefined,
          () =>
            console.warn(
              `${meta.latin} GLB could not be loaded; the ${meta.name} pavilion still works.`,
            ),
        );
      }
    });

    // ==================== 6. LEGATIO RIVALIUM PAVILION ====================
    const rivalPavilion = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 3.8, 0.24, 8), basaltMat);
    rivalPavilion.position.set(9.7, 0.12, -4.4);
    scene.add(rivalPavilion);

    // ==================== 7. THREE CIVIC POSTS (ROLE DUTIES) ====================
    const civicPostAnimations: Array<{ ring: THREE.Mesh; crystal: THREE.Mesh; phase: number }> = [];
    CIVIC_POSTS.forEach((post, idx) => {
      const postGroup = new THREE.Group();
      postGroup.position.set(post.x, 0, post.z);
      const dais = new THREE.Mesh(
        new THREE.CylinderGeometry(0.44, 0.56, 0.14, isSoftwareGl ? 8 : 18),
        marbleMat,
      );
      dais.position.y = 0.07;
      postGroup.add(dais);
      const pedestal = new THREE.Mesh(
        new THREE.BoxGeometry(0.34, 0.88, 0.34),
        basaltMat,
      );
      pedestal.position.y = 0.58;
      pedestal.castShadow = castShadow;
      postGroup.add(pedestal);
      const postRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.32, 0.025, isSoftwareGl ? 4 : 6, isSoftwareGl ? 12 : 24),
        new THREE.MeshBasicMaterial({
          color: post.color,
          transparent: true,
          opacity: 0.86,
          depthWrite: false,
        }),
      );
      postRing.rotation.x = Math.PI / 2;
      postRing.position.y = 1.16;
      postGroup.add(postRing);
      const postCrystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.21, 0),
        new THREE.MeshBasicMaterial({ color: post.color }),
      );
      postCrystal.position.y = 1.57;
      postGroup.add(postCrystal);
      addStaticLabel(postGroup, `Civic Post ${post.roman}`, post.colorHex, 2.12, 'Role Duty');
      addInkOutline(postGroup);
      attachPickableTo(staticPickables, postGroup, `entity_civic_post_${idx}`);
      scene.add(postGroup);
      civicPostAnimations.push({ ring: postRing, crystal: postCrystal, phase: idx * 1.15 });
    });

    // ==================== 7a. ASYLUM ISLE — MEDICUS ANIMI ====================
    // The Panopticon ward of the Insane Asylum: a ring of watching holo-eyes,
    // gothic columns and the brass Speculum Mentis projecting a cyan mind-web
    // over the patient. The Medicus Animi and his orderlies stand by.
    const asylumActorControllers: ActorAnimController[] = [];
    const asylumGroup = new THREE.Group();
    asylumGroup.position.set(ASYLUM_ISLE_POS[0], 0, ASYLUM_ISLE_POS[1]);

    const asylumCourt = new THREE.Mesh<
      THREE.CylinderGeometry,
      THREE.Material | THREE.Material[]
    >(
      new THREE.CylinderGeometry(3.55, 3.85, 0.2, isSoftwareGl ? 12 : 22),
      createSurfaceMat(0x24212f, 0.93, 0.06),
    );
    asylumCourt.position.y = 0.1;
    asylumCourt.receiveShadow = receiveShadow;
    asylumGroup.add(asylumCourt);
    const asylumCourtRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.3, 0.05, isSoftwareGl ? 4 : 6, isSoftwareGl ? 16 : 32),
      brassMat,
    );
    asylumCourtRing.rotation.x = Math.PI / 2;
    asylumCourtRing.position.y = 0.22;
    asylumGroup.add(asylumCourtRing);

    // Panopticon arcade — eight columns, brass capitals and cyan watching eyes.
    for (let i = 0; i < 8; i += 1) {
      const angle = (i / 8) * Math.PI * 2;
      const column = new THREE.Mesh(
        new THREE.CylinderGeometry(0.13, 0.18, 2.6, isSoftwareGl ? 5 : 9),
        basaltMat,
      );
      column.position.set(Math.cos(angle) * 3.1, 1.5, Math.sin(angle) * 3.1);
      column.castShadow = castShadow;
      asylumGroup.add(column);
      const capital = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.38), brassMat);
      capital.position.set(Math.cos(angle) * 3.1, 2.86, Math.sin(angle) * 3.1);
      asylumGroup.add(capital);
      const watcher = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), holoCyanMat);
      watcher.position.set(Math.cos(angle) * 2.75, 3.14, Math.sin(angle) * 2.75);
      watcher.rotation.y = angle;
      asylumGroup.add(watcher);
    }
    const panopticonRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.75, 0.045, isSoftwareGl ? 4 : 6, isSoftwareGl ? 18 : 36),
      brassMat,
    );
    panopticonRing.rotation.x = Math.PI / 2;
    panopticonRing.position.y = 3.14;
    asylumGroup.add(panopticonRing);

    // Speculum Mentis — pedestal, brass frame and glowing mind-mirror.
    const speculumPedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.56, 0.82, 0.62, isSoftwareGl ? 8 : 14),
      basaltMat,
    );
    speculumPedestal.position.y = 0.43;
    speculumPedestal.castShadow = castShadow;
    asylumGroup.add(speculumPedestal);
    const speculumStem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.17, 1.28, isSoftwareGl ? 6 : 10),
      brassMat,
    );
    speculumStem.position.y = 1.28;
    asylumGroup.add(speculumStem);

    const speculumGroup = new THREE.Group();
    speculumGroup.position.set(0, 2.42, 0);
    speculumGroup.rotation.y = -Math.PI / 2 + 0.42;
    const speculumFrame = new THREE.Mesh(
      new THREE.TorusGeometry(0.82, 0.075, isSoftwareGl ? 6 : 10, isSoftwareGl ? 20 : 36),
      brassMat,
    );
    speculumGroup.add(speculumFrame);
    const speculumGlow = new THREE.Mesh(
      new THREE.CircleGeometry(0.73, isSoftwareGl ? 16 : 30),
      new THREE.MeshBasicMaterial({
        color: 0x6fb7ff,
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
      }),
    );
    speculumGlow.position.z = 0.015;
    speculumGroup.add(speculumGlow);
    const speculumInner = new THREE.Mesh(
      new THREE.TorusGeometry(0.5, 0.03, isSoftwareGl ? 4 : 6, isSoftwareGl ? 16 : 26),
      holoCyanMat,
    );
    speculumInner.position.z = 0.035;
    speculumGroup.add(speculumInner);
    asylumGroup.add(speculumGroup);

    // Cyan mind-web: small orbital rings connected to the mirror.
    for (let i = 0; i < 6; i += 1) {
      const angle = (i / 6) * Math.PI * 2 + 0.3;
      const node = new THREE.Mesh(
        new THREE.TorusGeometry(0.19, 0.027, isSoftwareGl ? 3 : 5, isSoftwareGl ? 10 : 18),
        holoCyanMat,
      );
      node.position.set(Math.cos(angle) * 1.45, 2.35 + (i % 2) * 0.44, Math.sin(angle) * 1.45);
      node.rotation.y = angle;
      asylumGroup.add(node);
      const thread = new THREE.Mesh(
        new THREE.BoxGeometry(1.42, 0.025, 0.025),
        holoCyanMat,
      );
      thread.position.set(Math.cos(angle) * 0.72, 2.35 + (i % 2) * 0.44, Math.sin(angle) * 0.72);
      thread.rotation.y = -angle;
      asylumGroup.add(thread);
    }
    if (!isSoftwareGl) {
      const asylumGlow = new THREE.PointLight(0x6fb7ff, 2.0, 13, 1.7);
      asylumGlow.position.set(0, 2.8, 0.9);
      asylumGroup.add(asylumGlow);
    }

    // Gothic east wing: the asylum hall with barred lancets and twin spires.
    const asylumHall = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 3.9, 3.6),
      marbleMat,
    );
    asylumHall.position.set(3.82, 2.05, 0);
    asylumHall.castShadow = castShadow;
    asylumGroup.add(asylumHall);
    [-1.62, 1.62].forEach((hz) => {
      const tower = new THREE.Mesh(
        new THREE.BoxGeometry(1.15, 4.9, 1.15),
        marbleMat,
      );
      tower.position.set(3.62, 2.55, hz);
      tower.castShadow = castShadow;
      asylumGroup.add(tower);
      const spire = new THREE.Mesh(
        new THREE.ConeGeometry(0.86, 1.8, 4),
        roofTileMat,
      );
      spire.rotation.y = Math.PI / 4;
      spire.position.set(3.62, 5.9, hz);
      asylumGroup.add(spire);
      const slit = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.7, 0.26), holoCyanMat);
      slit.position.set(3.08, 3.0, hz);
      asylumGroup.add(slit);
    });
    // Barred lancet windows on the west face.
    for (let row = 0; row < 2; row += 1) {
      for (let col = 0; col < 4; col += 1) {
        const wz = -1.05 + col * 0.7;
        const wy = 1.5 + row * 1.35;
        const glow = new THREE.Mesh(
          new THREE.BoxGeometry(0.06, 0.62, 0.3),
          (row + col) % 3 === 0 ? holoCyanMat : windowGlowMat,
        );
        glow.position.set(3.33, wy, wz);
        asylumGroup.add(glow);
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.62, 0.045), basaltMat);
        bar.position.set(3.29, wy, wz);
        asylumGroup.add(bar);
      }
    }
    // Archway over the bridge approach.
    [-1.15, 1.15].forEach((gz) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.5, 2.8, 0.5), basaltMat);
      post.position.set(-2.95, 1.6, gz);
      asylumGroup.add(post);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.12, 0.62), brassMat);
      cap.position.set(-2.95, 2.72, gz);
      asylumGroup.add(cap);
      const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), holoCyanMat);
      lantern.position.set(-2.95, 3.46, gz);
      asylumGroup.add(lantern);
    });
    const gateLintel = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.42, 2.9), basaltMat);
    gateLintel.position.set(-2.95, 3.0, 0);
    asylumGroup.add(gateLintel);
    [-1.55, 1.55].forEach((gz) => {
      const banner = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.1, 0.55), skylineBannerMat);
      banner.position.set(3.24, 1.35, gz);
      asylumGroup.add(banner);
    });
    // The watching eye over the hall door.
    const asylumEyeRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.055, isSoftwareGl ? 4 : 6, isSoftwareGl ? 14 : 24),
      brassMat,
    );
    asylumEyeRing.rotation.y = -Math.PI / 2;
    asylumEyeRing.position.set(3.34, 3.14, 0);
    asylumGroup.add(asylumEyeRing);
    const asylumEyeGlow = new THREE.Mesh(
      new THREE.CircleGeometry(0.32, isSoftwareGl ? 12 : 22),
      holoCyanMat,
    );
    asylumEyeGlow.rotation.y = -Math.PI / 2;
    asylumEyeGlow.position.set(3.3, 3.14, 0);
    asylumGroup.add(asylumEyeGlow);
    const asylumPupil = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.4, 0.07), basaltMat);
    asylumPupil.position.set(3.25, 3.14, 0);
    asylumGroup.add(asylumPupil);

    addStaticLabel(
      asylumGroup,
      'ASYLUM · MEDICUS ANIMI',
      '#9BB8FF',
      5.15,
      'Speculum Mentis · Panopticon Ward',
    );

    // Characters: the Medicus Animi, two orderlies and three inmates.
    const medicusRig = buildArticulatedHumanoid({
      archetype: 'councillor',
      cloakColor: 0x5b1e2c,
      armorColor: 0xd4a44a,
      visualTheme: 'cyber_cyan',
      castShadow,
      receiveShadow,
    });
    medicusRig.root.position.set(-1.4, 0.2, 1.2);
    medicusRig.root.rotation.y = Math.atan2(0 - -1.4, 0.3 - 1.2);
    medicusRig.root.userData.highResModel = 'psychiatrist';
    const medicusCtrl = createActorAnimController(medicusRig, { phaseOffset: 0.4 });
    asylumActorControllers.push(medicusCtrl);
    staticRigs.push(medicusRig);
    asylumGroup.add(medicusRig.root);

    [-1.15, 1.25].forEach((oz, idx) => {
      const orderly = buildArticulatedHumanoid({
        archetype: 'praetorian',
        cloakColor: 0x2d303b,
        armorColor: 0x8e93a6,
        castShadow,
        receiveShadow,
      });
      orderly.root.position.set(1.9, 0.2, oz);
      orderly.root.rotation.y = Math.atan2(-1.9, 0 - oz);
      orderly.root.userData.highResModel = 'executioner';
      asylumActorControllers.push(createActorAnimController(orderly, { phaseOffset: 0.8 + idx * 0.6 }));
      staticRigs.push(orderly);
      asylumGroup.add(orderly.root);
    });
    [
      { x: -1.95, z: -1.25, yaw: 1.1 },
      { x: 0.75, z: -2.05, yaw: 0.2 },
      { x: 1.55, z: 0.2, yaw: -1.5 },
    ].forEach((patient, idx) => {
      const inmate = buildArticulatedHumanoid({
        archetype: 'citizen',
        cloakColor: 0xcfc4b2,
        armorColor: 0x8f8a82,
        castShadow,
        receiveShadow,
      });
      inmate.root.position.set(patient.x, 0.2, patient.z);
      inmate.root.rotation.y = patient.yaw;
      inmate.root.userData.highResModel = 'scribe';
      asylumActorControllers.push(createActorAnimController(inmate, { phaseOffset: 1.2 + idx * 0.7 }));
      staticRigs.push(inmate);
      asylumGroup.add(inmate.root);
    });

    addInkOutline(asylumGroup);
    attachPickableTo(staticPickables, asylumGroup, 'entity_asylum');
    attachPickableTo(staticPickables, medicusRig.root, 'entity_medicus_animi');
    scene.add(asylumGroup);

    // ==================== 7a2. THE MARBLE — DOMUS LIBITINAE ====================
    // The Libitinarius's mortuary on the south lane: an open-vaulted columbarium
    // court, three shrouded biers (0–3 follow the live remains count), a weigh-
    // ing table, a cyan reading lattice and the one warm brazier in Atlantis.
    const marbleGroup = new THREE.Group();
    marbleGroup.position.set(MARBLE_POS[0], 0, MARBLE_POS[1]);
    const marbleShrouds: THREE.Mesh[] = [];
    const marbleBoneMat = new THREE.MeshStandardMaterial({ color: 0xcfc6ae, roughness: 0.95, metalness: 0.02 });
    const marbleWaxMat = new THREE.MeshStandardMaterial({ color: 0x7a1f24, roughness: 0.55, metalness: 0.08 });
    const marbleAshlarMat = createSurfaceMat(0x34343d, 0.92, 0.04);

    const marbleCourt = new THREE.Mesh(
      new THREE.BoxGeometry(5.2, 0.18, 3.4),
      createSurfaceMat(0x26242e, 0.92, 0.04),
    );
    marbleCourt.position.y = 0.09;
    marbleCourt.receiveShadow = receiveShadow;
    marbleGroup.add(marbleCourt);

    // Side walls: leave the sky and the eclipse open above the court.
    [-2.48, 2.48].forEach((wallX) => {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.95, 3.3), basaltMat);
      wall.position.set(wallX, 0.66, 0);
      marbleGroup.add(wall);
    });

    // Columbarium: a 2.85 m ashlar wall with 3 × 7 niches.
    const columbariumWall = new THREE.Mesh(new THREE.BoxGeometry(4.8, 2.85, 0.34), marbleAshlarMat);
    columbariumWall.position.set(0, 1.6, -1.53);
    columbariumWall.receiveShadow = receiveShadow;
    marbleGroup.add(columbariumWall);
    for (let row = 0; row < 3; row += 1) {
      for (let col = 0; col < 7; col += 1) {
        const niche = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.34, 0.08), basaltMat);
        niche.position.set(-2.1 + col * 0.7, 0.84 + row * 0.66, -1.32);
        marbleGroup.add(niche);
        if ((row + col) % 4 === 0) {
          const urn = new THREE.Mesh(
            new THREE.CylinderGeometry(0.09, 0.12, 0.2, isSoftwareGl ? 5 : 8),
            marbleBoneMat,
          );
          urn.position.set(-2.1 + col * 0.7, 0.82 + row * 0.66, -1.27);
          marbleGroup.add(urn);
        }
      }
    }
    [-1.75, 0, 1.75].forEach((cx) => {
      const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.24, 6), marbleWaxMat);
      candle.position.set(cx, 2.45, -1.25);
      marbleGroup.add(candle);
      const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.07, 0), windowGlowMat);
      flame.position.set(cx, 2.61, -1.25);
      marbleGroup.add(flame);
    });

    // South gate: two basalt piers, a pointed stone arch and red wax seals.
    [-1.05, 1.05].forEach((gx) => {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(0.38, 2.6, 0.38), basaltMat);
      pier.position.set(gx, 1.48, 1.62);
      pier.castShadow = castShadow;
      marbleGroup.add(pier);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.12, 0.48), brassMat);
      cap.position.set(gx, 2.84, 1.62);
      marbleGroup.add(cap);
      const seal = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.05, isSoftwareGl ? 8 : 14), marbleWaxMat);
      seal.rotation.x = Math.PI / 2;
      seal.position.set(gx, 1.96, 1.84);
      marbleGroup.add(seal);
      const lightWick = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.035, 0.2, 6), marbleWaxMat);
      lightWick.position.set(gx, 2.98, 1.62);
      marbleGroup.add(lightWick);
      const lightFlame = new THREE.Mesh(new THREE.OctahedronGeometry(0.06, 0), windowGlowMat);
      lightFlame.position.set(gx, 3.12, 1.62);
      marbleGroup.add(lightFlame);
    });
    const gateArch = new THREE.Mesh(
      new THREE.TorusGeometry(1.05, 0.07, isSoftwareGl ? 4 : 6, isSoftwareGl ? 10 : 18, Math.PI),
      marbleAshlarMat,
    );
    gateArch.position.set(0, 2.8, 1.62);
    marbleGroup.add(gateArch);

    // Three biers; the shrouds are toggled by the live remains count.
    [-1.35, -0.35, 0.65].forEach((bx) => {
      const slab = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.44, 2.0), marbleMat);
      slab.position.set(bx, 0.4, 0.25);
      slab.castShadow = castShadow;
      marbleGroup.add(slab);
      const shroud = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.16, 1.78), marbleBoneMat);
      shroud.position.set(bx, 0.72, 0.25);
      shroud.visible = false;
      shroud.castShadow = castShadow;
      marbleGroup.add(shroud);
      const tag = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.02, 0.26), marbleWaxMat);
      tag.position.set(0.2, 0.09, 0.56);
      shroud.add(tag);
      marbleShrouds.push(shroud);
    });

    // The Weighing Table: marble block, brass balance beam and two pans.
    const weighingTable = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.68, 0.58), marbleMat);
    weighingTable.position.set(1.85, 0.52, -0.62);
    weighingTable.castShadow = castShadow;
    marbleGroup.add(weighingTable);
    const balancePost = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.62, 6), brassMat);
    balancePost.position.set(1.85, 1.16, -0.62);
    marbleGroup.add(balancePost);
    const balanceBeam = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.05, 0.06), brassMat);
    balanceBeam.position.set(1.85, 1.43, -0.62);
    marbleGroup.add(balanceBeam);
    [-0.35, 0.35].forEach((dx) => {
      const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.1, 0.05, isSoftwareGl ? 6 : 10), brassMat);
      pan.position.set(1.85 + dx, 1.37, -0.62);
      marbleGroup.add(pan);
    });

    // The only cyan in the district: a reading lattice hovering over the last bier.
    const marbleLattice = new THREE.GridHelper(1.25, 5, 0x3ee8d2, 0x3ee8d2);
    const marbleLatticeMat = marbleLattice.material as THREE.LineBasicMaterial;
    marbleLatticeMat.transparent = true;
    marbleLatticeMat.opacity = 0.55;
    marbleLatticeMat.depthWrite = false;
    marbleLattice.position.set(0.65, 1.4, 0.25);
    marbleGroup.add(marbleLattice);

    // Brazier: the one warm point in Atlantis (hardware-only, as with Asylum).
    const brazierStem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 1.0, 6), basaltMat);
    brazierStem.position.set(-1.85, 0.66, 1.12);
    marbleGroup.add(brazierStem);
    const brazierBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.2, 0.2, isSoftwareGl ? 6 : 10), brassMat);
    brazierBowl.position.set(-1.85, 1.1, 1.12);
    marbleGroup.add(brazierBowl);
    const marbleFlameOuter = new THREE.Mesh(
      new THREE.ConeGeometry(0.2, 0.5, 6),
      new THREE.MeshBasicMaterial({ color: 0xffb45e, transparent: true, opacity: 0.7 }),
    );
    marbleFlameOuter.position.set(-1.85, 1.42, 1.12);
    marbleGroup.add(marbleFlameOuter);
    const marbleFlameInner = new THREE.Mesh(
      new THREE.ConeGeometry(0.1, 0.3, 5),
      new THREE.MeshBasicMaterial({ color: 0xffe0a8 }),
    );
    marbleFlameInner.position.set(-1.85, 1.34, 1.12);
    marbleGroup.add(marbleFlameInner);
    if (!isSoftwareGl) {
      const brazierLight = new THREE.PointLight(0xff9a4a, 2.4, 9, 1.6);
      brazierLight.position.set(-1.85, 1.55, 1.12);
      marbleGroup.add(brazierLight);
      ambientPulseLights.push({ light: brazierLight, base: 2.4, phase: 1.3, amount: 0.22, speed: 5.0 });
    }

    // The Libitinarius, a grey lictor, and the live remains count on the slab.
    const libitinariusRig = buildArticulatedHumanoid({
      archetype: 'councillor',
      cloakColor: 0x24242c,
      armorColor: 0xb08a46,
      visualTheme: 'cyber_cyan',
      castShadow,
      receiveShadow,
    });
    libitinariusRig.root.position.set(1.25, 0.18, 0.72);
    libitinariusRig.root.rotation.y = Math.atan2(0 - 1.25, 0.2 - 0.72);
    const libitinariusLabel = addStaticLabel(
      libitinariusRig.root,
      'LIBITINARIUS',
      '#D8B06A',
      2.16,
      'Undertaker of the Marble',
    );
    asylumActorControllers.push(createActorAnimController(libitinariusRig, { phaseOffset: 0.3 }));
    staticRigs.push(libitinariusRig);
    marbleGroup.add(libitinariusRig.root);

    const ashLictor = buildArticulatedHumanoid({
      archetype: 'citizen',
      cloakColor: 0x4d4b48,
      armorColor: 0x8c8a84,
      castShadow,
      receiveShadow,
    });
    ashLictor.root.position.set(-2.05, 0.18, 0.45);
    ashLictor.root.rotation.y = Math.atan2(0 - -2.05, 0.25 - 0.45);
    asylumActorControllers.push(createActorAnimController(ashLictor, { phaseOffset: 1.1 }));
    staticRigs.push(ashLictor);
    marbleGroup.add(ashLictor.root);

    addStaticLabel(marbleGroup, 'THE MARBLE · LIBITINARIUS', '#D8B06A', 3.95, 'DOMUS LIBITINAE · Burn or Bury');
    addInkOutline(marbleGroup);
    attachPickableTo(staticPickables, marbleGroup, 'entity_marble');
    attachPickableTo(staticPickables, libitinariusRig.root, 'entity_libitinarius');
    scene.add(marbleGroup);

    // Wave 8-D: the Undertaker of the Marble arrives as the Blender Libitinarius
    // GLB (same model as at the Doctrinal Offices). The procedural lictor stays
    // in the scene as the fallback; on load it is hidden and its label replaced.
    let libitinariusGlbDisposed = false;
    const libitinariusGlbLoader = new GLTFLoader();
    libitinariusGlbLoader.load(
      '/models/libitinarius_undertaker.glb',
      (gltf) => {
        if (libitinariusGlbDisposed) return;
        const undertaker = gltf.scene;
        undertaker.name = 'libitinarius_marble_glb';
        undertaker.position.set(1.25, 0.18, 0.72);
        undertaker.rotation.y = Math.atan2(0 - 1.25, 0.2 - 0.72);
        undertaker.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            const mesh = child as THREE.Mesh;
            mesh.castShadow = castShadow;
            mesh.receiveShadow = receiveShadow;
            const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
            for (const mat of mats) {
              const standard = mat as THREE.MeshStandardMaterial;
              if (standard && 'envMapIntensity' in standard) standard.envMapIntensity = 0.9;
            }
          }
        });
        addInkOutline(undertaker);
        addStaticLabel(undertaker, 'LIBITINARIUS', '#D8B06A', 2.16, 'Undertaker of the Marble');
        undertaker.traverse((child) => {
          child.userData.entityId = 'entity_libitinarius';
        });
        libitinariusRig.root.visible = false;
        const labelIndex = labelSprites.findIndex(
          (entry) => entry.sprite === libitinariusLabel,
        );
        if (labelIndex >= 0) labelSprites.splice(labelIndex, 1);
        libitinariusLabel.removeFromParent();
        staticPickables.push(undertaker);
        if (runtimeRef.current) {
          runtimeRef.current.pickableObjects = [
            ...runtimeRef.current.staticPickables,
            ...(runtimeRef.current.dynamic?.pickables ?? []),
          ];
        }
        marbleGroup.add(undertaker);
        containerRef.current?.setAttribute('data-libitinarius-loaded', '1');
        containerRef.current?.setAttribute('data-libitinarius-marble-loaded', '1');
        renderOnceRef.current?.();
      },
      undefined,
      () =>
        console.warn(
          'Libitinarius GLB could not be loaded; the procedural Undertaker keeps the Marble.',
        ),
    );

    // ==================== 7a3. THE BROKER'S SCALE — W2-H DARK RITE ====================
    // A small brass scale at the edge of the forum: the pickable doorway to the
    // Gutter's Cut. The WorldRitesPanel renders in the dossier when selected.
    const brokerGroup = new THREE.Group();
    brokerGroup.position.set(-3.0, 0, 7.6);
    const brokerPlinth = new THREE.Mesh(
      new THREE.CylinderGeometry(0.6, 0.72, 0.3, isSoftwareGl ? 6 : 10),
      basaltMat,
    );
    brokerPlinth.position.y = 0.15;
    brokerGroup.add(brokerPlinth);
    const brokerPost = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.1, 1.5, isSoftwareGl ? 5 : 8),
      brassMat,
    );
    brokerPost.position.y = 1.02;
    brokerGroup.add(brokerPost);
    const brokerBeam = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.07, 0.09), brassMat);
    brokerBeam.position.y = 1.78;
    brokerBeam.rotation.z = 0.08;
    brokerGroup.add(brokerBeam);
    [-0.72, 0.72].forEach((dx) => {
      const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.34, 4), brassMat);
      chain.position.set(dx, 1.58, 0);
      brokerGroup.add(chain);
      const pan = new THREE.Mesh(
        new THREE.CylinderGeometry(0.26, 0.19, 0.08, isSoftwareGl ? 6 : 12),
        brassMat,
      );
      pan.position.set(dx, 1.38, 0);
      brokerGroup.add(pan);
    });
    const brokerBook = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.06, 0.5), marbleWaxMat);
    brokerBook.position.set(0.36, 0.33, 0.3);
    brokerBook.rotation.y = 0.3;
    brokerGroup.add(brokerBook);
    addStaticLabel(brokerGroup, "THE BROKER'S SCALE", '#E0B04E', 2.6, "The Gutter's Cut · Dark Rite");
    addInkOutline(brokerGroup);
    attachPickableTo(staticPickables, brokerGroup, 'entity_brokers_scale');
    scene.add(brokerGroup);

    // ==================== 7a3b. ACTA DIURNA — THE FORUM'S BRONZE NOTICE BOARD (W2-LORE-01 / W2-LORE-91-01) ====================
    // A 2.2 × 0.5 m bronze slab at (2.9, 8.95) in the open band between the
    // civic-post arc and the Marble court. Its reading face looks north (−z)
    // into the Forum: the Marble court's columbarium wall stands ~1.1 m to the
    // south, so a south-facing face could never be read or framed. The site
    // and footprint are pinned by actaDiurna.test.ts against the walk mask,
    // the three posts, the Chancery, the Aetherium, the Marble court and the
    // arena bowl; the slab is bisected by both plan axes, so turning it leaves
    // every pinned clearance unchanged. Low-segment primitives on the shared
    // brass material; no GLB, no audio, no state.
    //
    // W2-LORE-91-01: the three cut lines on the face are a live CanvasTexture
    // painted from the pure actaDiurnaInscription(campaign): the cycle + the
    // newest chronicle act, the war footing, and the pending dispatch. When
    // the inscription key changes the bronze is re-etched — a wet-brass sweep
    // reveals the new cut with a brief warm lift on the emissive (skipped
    // under reduced motion). The canvas texture lives in staticTextures and is
    // disposed with the rest of the scene.
    const actaDiurnaGroup = new THREE.Group();
    actaDiurnaGroup.position.set(ACTA_DIURNA_SITE.x, 0, ACTA_DIURNA_SITE.z);
    // Built facing +z; turned to face the Forum (north) where its reader stands.
    actaDiurnaGroup.rotation.y = Math.PI;
    const actaBronzeMat = createSurfaceMat(0x8a6a34, 0.4, 0.82);
    const actaVerdigrisMat = createSurfaceMat(0x2f4a44, 0.78, 0.25);

    // Two stepped bronze feet and uprights inside the slab's own footprint.
    for (const sx of [-0.86, 0.86]) {
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.1, 0.48), actaBronzeMat);
      foot.position.set(sx, 0.05, 0);
      actaDiurnaGroup.add(foot);
      const upright = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.62, 0.14), actaBronzeMat);
      upright.position.set(sx, 0.4, -0.06);
      actaDiurnaGroup.add(upright);
    }
    const actaPlinth = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.12, 0.4), actaBronzeMat);
    actaPlinth.position.set(0, 0.56, 0);
    actaDiurnaGroup.add(actaPlinth);

    // The bronze slab: 2.2 wide, 1.4 tall, 0.16 thick, its bottom lip 0.62 up.
    const actaSlab = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.4, 0.16), actaBronzeMat);
    actaSlab.position.set(0, 1.32, 0);
    actaDiurnaGroup.add(actaSlab);

    // Verdigris cornice and side rails framing the slab, with brass finials.
    const actaCornice = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.12, 0.3), actaVerdigrisMat);
    actaCornice.position.set(0, 2.06, 0.02);
    actaDiurnaGroup.add(actaCornice);
    for (const sx of [-1.06, 1.06]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.42, 0.26), actaVerdigrisMat);
      rail.position.set(sx, 1.32, 0.02);
      actaDiurnaGroup.add(rail);
    }
    for (const sx of [-1.0, 1.0]) {
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.08, 6), brassMat);
      collar.position.set(sx, 2.16, 0.02);
      actaDiurnaGroup.add(collar);
      const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), brassMat);
      finial.position.set(sx, 2.26, 0.02);
      actaDiurnaGroup.add(finial);
    }

    // W2-LORE-91-01 — the inscription face. A 640 × 360 canvas mapped onto the
    // proud face plate: warm-gold cut lettering on an ink-bronze ground, three
    // lines that follow the city (actaDiurnaInscription), plus a masthead and
    // crier's mark. When the key changes the plate is re-etched below.
    const ACTA_FACE_W = 640;
    const ACTA_FACE_H = 360;
    const ACTA_FACE_FONT = '"Cinzel", "Trajan Pro", Georgia, "Times New Roman", serif';
    const ACTA_FACE_BASE_GLOW = 0.5;
    const ACTA_ETCH_SECONDS = 0.9;
    const actaFaceCanvas = document.createElement('canvas');
    actaFaceCanvas.width = ACTA_FACE_W;
    actaFaceCanvas.height = ACTA_FACE_H;
    const actaFaceCtx = actaFaceCanvas.getContext('2d');
    const actaNextCanvas = document.createElement('canvas');
    actaNextCanvas.width = ACTA_FACE_W;
    actaNextCanvas.height = ACTA_FACE_H;
    const actaNextCtx = actaNextCanvas.getContext('2d');
    const actaPrevCanvas = document.createElement('canvas');
    actaPrevCanvas.width = ACTA_FACE_W;
    actaPrevCanvas.height = ACTA_FACE_H;
    const actaPrevCtx = actaPrevCanvas.getContext('2d');
    const actaFaceTexture = new THREE.CanvasTexture(actaFaceCanvas);
    actaFaceTexture.colorSpace = THREE.SRGBColorSpace;
    actaFaceTexture.minFilter = THREE.LinearFilter;
    actaFaceTexture.magFilter = THREE.LinearFilter;
    actaFaceTexture.generateMipmaps = false;
    staticTextures.push(actaFaceTexture);
    const actaFaceMat = (isSoftwareGl
      ? new THREE.MeshLambertMaterial({ color: 0xffffff })
      : new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82, metalness: 0.16 })) as THREE.MeshStandardMaterial;
    actaFaceMat.map = actaFaceTexture;
    actaFaceMat.emissive = new THREE.Color(0xffe2a8);
    actaFaceMat.emissiveMap = actaFaceTexture;
    actaFaceMat.emissiveIntensity = ACTA_FACE_BASE_GLOW;
    const actaFace = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.08, 0.04), actaFaceMat);
    actaFace.position.set(0, 1.32, 0.095);
    actaDiurnaGroup.add(actaFace);

    // Centre-tracked lettering (canvas letterSpacing is not portable across
    // the browser engines we test), used for the masthead and war line.
    const drawActaSpacedText = (
      ctx: CanvasRenderingContext2D,
      text: string,
      centerX: number,
      centerY: number,
      spacing: number,
    ) => {
      const chars = Array.from(text);
      const widths = chars.map((ch) => ctx.measureText(ch).width);
      let total = spacing * Math.max(0, chars.length - 1);
      for (const cw of widths) total += cw;
      let x = centerX - total / 2;
      const previousAlign = ctx.textAlign;
      ctx.textAlign = 'left';
      for (let i = 0; i < chars.length; i += 1) {
        ctx.fillText(chars[i], x, centerY);
        x += widths[i] + spacing;
      }
      ctx.textAlign = previousAlign;
    };

    const paintActaFace = (ctx: CanvasRenderingContext2D, lines: readonly string[]) => {
      const w = ACTA_FACE_W;
      const h = ACTA_FACE_H;
      const [line1 = '', line2 = '', line3 = '', line4 = ''] = lines;
      // Wave 138 — a fourth line (the heaviest shareholder of the shadow's
      // bill) switches to a compact four-line layout so the footer still fits.
      const four = lines.length > 3;
      const maxWidth = w - 64;
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.clearRect(0, 0, w, h);
      // Ink-bronze ground: hearth-warm centre, cold patina pooling in the corners.
      const ground = ctx.createRadialGradient(w * 0.5, h * 0.46, 40, w * 0.5, h * 0.5, w * 0.72);
      ground.addColorStop(0, '#3b2c18');
      ground.addColorStop(0.58, '#261c12');
      ground.addColorStop(1, '#120e0a');
      ctx.fillStyle = ground;
      ctx.fillRect(0, 0, w, h);
      const patina = ctx.createLinearGradient(0, 0, w, h);
      patina.addColorStop(0, 'rgba(70, 118, 102, 0.24)');
      patina.addColorStop(0.34, 'rgba(70, 118, 102, 0)');
      patina.addColorStop(0.7, 'rgba(70, 118, 102, 0)');
      patina.addColorStop(1, 'rgba(70, 118, 102, 0.22)');
      ctx.fillStyle = patina;
      ctx.fillRect(0, 0, w, h);
      // Brushed-brass striations.
      ctx.strokeStyle = 'rgba(255, 226, 168, 0.035)';
      ctx.lineWidth = 1;
      for (let y = 24; y < h - 12; y += 7) {
        ctx.beginPath();
        ctx.moveTo(22, y + ((y * 7) % 3));
        ctx.lineTo(w - 22, y + ((y * 5) % 3));
        ctx.stroke();
      }
      // Engraved double frame with corner rivets.
      ctx.strokeStyle = 'rgba(224, 176, 78, 0.9)';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(12, 12, w - 24, h - 24);
      ctx.strokeStyle = 'rgba(224, 176, 78, 0.4)';
      ctx.lineWidth = 1;
      ctx.strokeRect(20, 20, w - 40, h - 40);
      ctx.fillStyle = 'rgba(240, 198, 112, 0.9)';
      for (const [rx, ry] of [[28, 28], [w - 28, 28], [28, h - 28], [w - 28, h - 28]]) {
        ctx.beginPath();
        ctx.arc(rx, ry, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      // Masthead: ACTA DIURNA, flanked by a rule and a brass lozenge.
      ctx.fillStyle = '#D9AE5C';
      ctx.font = `700 16px ${ACTA_FACE_FONT}`;
      drawActaSpacedText(ctx, 'ACTA DIURNA', w / 2, 48, 5);
      ctx.strokeStyle = 'rgba(224, 176, 78, 0.7)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(44, 68);
      ctx.lineTo(w / 2 - 20, 68);
      ctx.moveTo(w / 2 + 20, 68);
      ctx.lineTo(w - 44, 68);
      ctx.stroke();
      ctx.fillStyle = '#E0B04E';
      ctx.beginPath();
      ctx.moveTo(w / 2, 61);
      ctx.lineTo(w / 2 + 7, 68);
      ctx.lineTo(w / 2, 75);
      ctx.lineTo(w / 2 - 7, 68);
      ctx.closePath();
      ctx.fill();
      // Line 1 — the cycle and the newest chronicle act (largest, shrunk to fit).
      let size1 = four ? 30 : 34;
      ctx.font = `700 ${size1}px ${ACTA_FACE_FONT}`;
      while (size1 > 17 && ctx.measureText(line1).width > maxWidth) {
        size1 -= 1;
        ctx.font = `700 ${size1}px ${ACTA_FACE_FONT}`;
      }
      ctx.fillStyle = '#F8E2B0';
      ctx.fillText(line1, w / 2, four ? 106 : 118);
      // Line 2 — the war footing, or PAX (tracked small caps feel).
      const track2 = 2.4;
      let size2 = four ? 22 : 25;
      ctx.font = `600 ${size2}px ${ACTA_FACE_FONT}`;
      while (size2 > 13 && ctx.measureText(line2).width + track2 * Math.max(0, line2.length - 1) > maxWidth) {
        size2 -= 1;
        ctx.font = `600 ${size2}px ${ACTA_FACE_FONT}`;
      }
      ctx.fillStyle = '#E9C47E';
      drawActaSpacedText(ctx, line2, w / 2, four ? 152 : 178, track2);
      // Line 3 — the unanswered dispatch (title + actor only), or the calm fallback.
      let size3 = four ? 20 : 24;
      ctx.font = `500 ${size3}px ${ACTA_FACE_FONT}`;
      while (size3 > 13 && ctx.measureText(line3).width > maxWidth) {
        size3 -= 1;
        ctx.font = `500 ${size3}px ${ACTA_FACE_FONT}`;
      }
      ctx.fillStyle = '#F0DEB4';
      ctx.fillText(line3, w / 2, four ? 196 : 226);
      // Line 4 (Wave 138) — the heaviest shareholder of the shadow's bill.
      if (four) {
        let size4 = 20;
        ctx.font = `600 ${size4}px ${ACTA_FACE_FONT}`;
        while (size4 > 11 && ctx.measureText(line4).width > maxWidth) {
          size4 -= 1;
          ctx.font = `600 ${size4}px ${ACTA_FACE_FONT}`;
        }
        ctx.fillStyle = '#E0C08A';
        ctx.fillText(line4, w / 2, 240);
      }
      // Footer rule and the crier's mark.
      ctx.strokeStyle = 'rgba(224, 176, 78, 0.45)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(56, 276);
      ctx.lineTo(w / 2 - 20, 276);
      ctx.moveTo(w / 2 + 20, 276);
      ctx.lineTo(w - 56, 276);
      ctx.stroke();
      ctx.fillStyle = '#B9945A';
      ctx.font = `600 11.5px ${ACTA_FACE_FONT}`;
      drawActaSpacedText(ctx, 'BY ORDER OF THE STATE CRIERS', w / 2, 300, 3.2);
      ctx.restore();
    };

    // Live face state: key last etched, the face lines, and whether the
    // wet-brass wipe is running (startedAt in simElapsed seconds).
    const actaEtch: { key: string; lines: readonly string[]; etching: boolean; startedAt: number } = {
      key: '',
      lines: [],
      etching: false,
      startedAt: 0,
    };
    const commitActaFace = (lines: readonly string[]) => {
      if (!actaFaceCtx) return;
      paintActaFace(actaFaceCtx, lines);
      actaFaceTexture.needsUpdate = true;
    };
    const initialActa = actaDiurnaInscription(campaignRef.current);
    commitActaFace(initialActa.lines);
    actaEtch.key = initialActa.key;
    actaEtch.lines = initialActa.lines;
    // E2E assertion hooks: what the bronze was last cut with (same strings as
    // the pure actaDiurnaInscription key/lines, never derived from the state).
    container.setAttribute('data-acta-face-key', initialActa.key);
    container.setAttribute('data-acta-face-lines', JSON.stringify(initialActa.lines));
    let actaFaceCampaign: CampaignState = campaignRef.current;
    // A brass header plate and a small bronze eagle over the cornice.
    const actaHeaderPlate = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.12, 0.05), brassMat);
    actaHeaderPlate.position.set(0, 1.9, 0.1);
    actaDiurnaGroup.add(actaHeaderPlate);
    for (const dir of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.05, 0.16), brassMat);
      wing.position.set(dir * 0.3, 2.2, 0.02);
      wing.rotation.z = dir * 0.32;
      actaDiurnaGroup.add(wing);
    }
    const actaEagleBody = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.2, 0.12), brassMat);
    actaEagleBody.position.set(0, 2.21, 0.02);
    actaDiurnaGroup.add(actaEagleBody);

    addStaticLabel(actaDiurnaGroup, 'ACTA DIURNA', '#E0B04E', 2.95, 'Forum · Posted Acts of the City');
    addInkOutline(actaDiurnaGroup);
    attachPickableTo(staticPickables, actaDiurnaGroup, 'entity_acta_diurna');
    scene.add(actaDiurnaGroup);

    // ==================== 7a4. THE NOCTURNE — TAVERN & VICE DOMUS (W3) ====================
    // A compact gothic vaulted hall on the south-west lane. Its site
    // (NOCTURNE_SITE: -5.7, 12.0; court 3.8 × 2.8; open front facing south) is
    // pinned by nocturneStory.test.ts inside the walk mask and clear of the
    // domus roofs, fountain, Broker's Scale, Marble and arena. Six columns with
    // brass capitals, three ribbed vaults, a copper still with coils, shelves
    // of Soma / Nectar / Dust flasks, crimson banners, two chandeliers, three
    // hooded seated patrons and a cyan dice-lattice over the tables. All
    // low-segment primitives; no new textures.
    const nocturneGroup = new THREE.Group();
    nocturneGroup.position.set(NOCTURNE_SITE.x, 0, NOCTURNE_SITE.z);
    const NOCTURNE_FLOOR = 0.16;

    // Dark stone + oxblood wood + copper; the three controlled compounds glow
    // cyan (Soma), amber (Nectar) and violet (Dust) from the same shelf.
    const nocturneFloorMat = createSurfaceMat(0x262531, 0.82, 0.12);
    const nocturneWallMat = createSurfaceMat(0x302d3a, 0.9, 0.06);
    const nocturneWoodMat = createSurfaceMat(0x4a2a20, 0.78, 0.1);
    const nocturneOxbloodMat = createSurfaceMat(0x6a1b24, 0.72, 0.08);
    const nocturneCopperMat = createSurfaceMat(0xb8733f, 0.3, 0.82);
    const nocturneHoodMat = createSurfaceMat(0x1b1921, 0.95, 0.02);
    const nocturneSomaMat = new THREE.MeshBasicMaterial({ color: 0x5ff2e0 });
    const nocturneNectarMat = new THREE.MeshBasicMaterial({ color: 0xffb45e });
    const nocturneDustMat = new THREE.MeshBasicMaterial({ color: 0xc08cff });
    const nocturneHoloSoftMat = new THREE.MeshBasicMaterial({
      color: 0x3ee8d2,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const nocturneWetMat = new THREE.MeshBasicMaterial({
      color: 0x3ee8d2,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
    });

    // --- Shared little builders -------------------------------------------------
    const nocturneCandleFlames: THREE.Mesh[] = [];
    const nocturneCandle = (x: number, y: number, z: number, h = 0.13, r = 0.026) => {
      const wax = new THREE.Mesh(
        new THREE.CylinderGeometry(r * 0.78, r, h, 4),
        marbleWaxMat,
      );
      wax.position.set(x, y + h / 2, z);
      nocturneGroup.add(wax);
      const flame = new THREE.Mesh(new THREE.OctahedronGeometry(r * 1.9, 0), windowGlowMat);
      flame.position.set(x, y + h + r * 1.6, z);
      nocturneGroup.add(flame);
      nocturneCandleFlames.push(flame);
    };

    const nocturneBannerSpecs = [
      // Two tall oxblood standards on the back wall, two small ones at the entry.
      { x: -1.12, y: 2.48, z: -1.215, w: 0.34, h: 0.94 },
      { x: -0.42, y: 2.48, z: -1.215, w: 0.34, h: 0.94 },
      { x: -1.23, y: 2.42, z: 1.21, w: 0.2, h: 0.62 },
      { x: 1.23, y: 2.42, z: 1.21, w: 0.2, h: 0.62 },
    ];
    nocturneBannerSpecs.forEach((b) => {
      const cloth = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, 0.035), skylineBannerMat);
      cloth.position.set(b.x, b.y, b.z);
      nocturneGroup.add(cloth);
      wave6DamaskBanners.push(cloth);
      const rod = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.1, 0.03, 0.04), brassMat);
      rod.position.set(b.x, b.y + b.h / 2 + 0.02, b.z);
      nocturneGroup.add(rod);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.02, 0.045, 0.045), brassMat);
      trim.position.set(b.x, b.y - b.h / 2 - 0.02, b.z + 0.004);
      nocturneGroup.add(trim);
      const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.052, 0), brassMat);
      crest.position.set(b.x, b.y + b.h * 0.16, b.z + 0.04);
      crest.scale.set(1, 1.3, 0.4);
      nocturneGroup.add(crest);
    });

    const nocturneAddColumn = (x: number, z: number) => {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 0.34), basaltMat);
      base.position.set(x, NOCTURNE_FLOOR + 0.08, z);
      base.castShadow = castShadow;
      nocturneGroup.add(base);
      const shaft = new THREE.Mesh(
        new THREE.CylinderGeometry(0.1, 0.135, 1.72, isSoftwareGl ? 5 : 6, 1, true),
        basaltMat,
      );
      shaft.position.set(x, NOCTURNE_FLOOR + 0.16 + 0.86, z);
      shaft.castShadow = castShadow;
      nocturneGroup.add(shaft);
      const capital = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.16, 0.4), brassMat);
      capital.position.set(x, 2.12, z);
      nocturneGroup.add(capital);
    };

    const nocturneChandelier = (
      cx: number,
      cy: number,
      cz: number,
      radius: number,
      candleCount: number,
    ) => {
      const chain = new THREE.Mesh(
        new THREE.CylinderGeometry(0.012, 0.012, 3.64 - cy, 4, 1, true),
        basaltMat,
      );
      chain.position.set(cx, (3.64 + cy) / 2, cz);
      nocturneGroup.add(chain);
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(
          radius,
          radius * 0.085,
          3,
          isSoftwareGl ? 8 : 10,
        ),
        brassMat,
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.set(cx, cy, cz);
      nocturneGroup.add(ring);
      for (let i = 0; i < candleCount; i += 1) {
        const angle = (i / candleCount) * Math.PI * 2 + 0.4;
        nocturneCandle(
          cx + Math.cos(angle) * radius,
          cy + 0.02,
          cz + Math.sin(angle) * radius,
          0.12,
          0.024,
        );
      }
    };

    const nocturneTable = (x: number, z: number, w: number, d: number) => {
      const top = new THREE.Mesh(new THREE.BoxGeometry(w, 0.07, d), nocturneWoodMat);
      top.position.set(x, 0.845, z);
      top.castShadow = castShadow;
      nocturneGroup.add(top);
      const rim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.028, d + 0.04), brassMat);
      rim.position.set(x, 0.8, z);
      nocturneGroup.add(rim);
      const pedestal = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.09, 0.58, isSoftwareGl ? 5 : 6),
        nocturneWoodMat,
      );
      pedestal.position.set(x, 0.5, z);
      nocturneGroup.add(pedestal);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.07, 0.28), nocturneWoodMat);
      foot.position.set(x, 0.195, z);
      nocturneGroup.add(foot);
    };

    const nocturneBench = (x: number, z: number, w: number) => {
      const seat = new THREE.Mesh(new THREE.BoxGeometry(w, 0.07, 0.22), nocturneWoodMat);
      seat.position.set(x, 0.465, z);
      seat.castShadow = castShadow;
      nocturneGroup.add(seat);
      [-w * 0.5 + 0.1, w * 0.5 - 0.1].forEach((dx) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.27, 0.18), nocturneWoodMat);
        leg.position.set(x + dx, 0.295, z);
        nocturneGroup.add(leg);
      });
    };

    const nocturneBarrel = (x: number, z: number) => {
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.46, 7), nocturneWoodMat);
      body.position.set(x, NOCTURNE_FLOOR + 0.23, z);
      body.castShadow = castShadow;
      nocturneGroup.add(body);
      [0.13, 0.33].forEach((h) => {
        const band = new THREE.Mesh(
          new THREE.CylinderGeometry(0.191, 0.201, 0.05, 7, 1, true),
          brassMat,
        );
        band.position.set(x, NOCTURNE_FLOOR + h, z);
        nocturneGroup.add(band);
      });
    };

    // --- Court, back wall, gable, rose window and ribbed vault ----------------
    const nocturneCourt = new THREE.Mesh(
      new THREE.BoxGeometry(NOCTURNE_SITE.width, NOCTURNE_FLOOR, NOCTURNE_SITE.depth),
      nocturneFloorMat,
    );
    nocturneCourt.position.y = NOCTURNE_FLOOR / 2;
    nocturneCourt.receiveShadow = receiveShadow;
    nocturneGroup.add(nocturneCourt);

    const nocturneStep = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.08, 0.3), nocturneWallMat);
    nocturneStep.position.set(0, NOCTURNE_FLOOR + 0.04, 1.24);
    nocturneStep.receiveShadow = receiveShadow;
    nocturneGroup.add(nocturneStep);

    const nocturneBackWall = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.86, 0.16), nocturneWallMat);
    nocturneBackWall.position.set(0, NOCTURNE_FLOOR + 1.43, -1.31);
    nocturneBackWall.castShadow = castShadow;
    nocturneBackWall.receiveShadow = receiveShadow;
    nocturneGroup.add(nocturneBackWall);
    const nocturneCornice = new THREE.Mesh(new THREE.BoxGeometry(3.86, 0.14, 0.28), basaltMat);
    nocturneCornice.position.set(0, 3.02, -1.29);
    nocturneGroup.add(nocturneCornice);
    const nocturneGableShape = new THREE.Shape();
    nocturneGableShape.moveTo(-1.9, 0);
    nocturneGableShape.lineTo(1.9, 0);
    nocturneGableShape.lineTo(0, 0.74);
    nocturneGableShape.closePath();
    const nocturneGable = new THREE.Mesh(
      new THREE.ShapeGeometry(nocturneGableShape),
      nocturneWallMat,
    );
    nocturneGable.position.set(0, 3.08, -1.22);
    nocturneGroup.add(nocturneGable);
    const nocturneFinial = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), brassMat);
    nocturneFinial.position.set(0, 3.9, -1.22);
    nocturneGroup.add(nocturneFinial);
    const nocturneRoseRing = new THREE.Mesh(
      new THREE.RingGeometry(0.21, 0.265, isSoftwareGl ? 10 : 14),
      brassMat,
    );
    nocturneRoseRing.position.set(0, 3.46, -1.2);
    nocturneGroup.add(nocturneRoseRing);
    const nocturneRose = new THREE.Mesh(
      new THREE.CircleGeometry(0.235, isSoftwareGl ? 8 : 12),
      windowGlowMat,
    );
    nocturneRose.position.set(0, 3.46, -1.21);
    nocturneGroup.add(nocturneRose);

    [-1.55, 1.55].forEach((cx) => {
      [-1.05, 0.12, 1.2].forEach((cz) => nocturneAddColumn(cx, cz));
    });
    const nocturneRibGeo = new THREE.TorusGeometry(
      1.55,
      0.055,
      3,
      isSoftwareGl ? 8 : 10,
      Math.PI,
    );
    [-1.05, 0.12, 1.2].forEach((rz) => {
      const rib = new THREE.Mesh(nocturneRibGeo, basaltMat);
      rib.position.set(0, 2.12, rz);
      rib.castShadow = castShadow;
      nocturneGroup.add(rib);
      const boss = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), brassMat);
      boss.position.set(0, 3.7, rz);
      nocturneGroup.add(boss);
    });
    const nocturneRidge = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.055, 2.78), basaltMat);
    nocturneRidge.position.set(0, 3.64, 0);
    nocturneGroup.add(nocturneRidge);

    // --- The bar: counter, back plinth, shelves, copper still, flasks ----------
    const nocturneCounter = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.82, 0.34), nocturneWoodMat);
    nocturneCounter.position.set(0.78, NOCTURNE_FLOOR + 0.41, -0.36);
    nocturneCounter.castShadow = castShadow;
    nocturneGroup.add(nocturneCounter);
    const nocturneBarFront = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.46, 0.04), nocturneOxbloodMat);
    nocturneBarFront.position.set(0.78, NOCTURNE_FLOOR + 0.47, -0.17);
    nocturneGroup.add(nocturneBarFront);
    const nocturneBarTop = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.07, 0.44), brassMat);
    nocturneBarTop.position.set(0.78, NOCTURNE_FLOOR + 0.855, -0.36);
    nocturneBarTop.castShadow = castShadow;
    nocturneGroup.add(nocturneBarTop);
    const nocturneFootrail = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.02, 1.0, 5, 1, true),
      brassMat,
    );
    nocturneFootrail.rotation.z = Math.PI / 2;
    nocturneFootrail.position.set(0.78, NOCTURNE_FLOOR + 0.28, -0.13);
    nocturneGroup.add(nocturneFootrail);
    const nocturneBackBar = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.7, 0.22), nocturneWoodMat);
    nocturneBackBar.position.set(0.78, NOCTURNE_FLOOR + 0.35, -1.07);
    nocturneGroup.add(nocturneBackBar);
    const nocturneBackBarTop = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.05, 0.26), brassMat);
    nocturneBackBarTop.position.set(0.78, NOCTURNE_FLOOR + 0.725, -1.07);
    nocturneGroup.add(nocturneBackBarTop);
    // Two shelf boards on the back wall, each with three glowing bottles.
    [1.45, 1.89].forEach((shelfY) => {
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.05, 0.16), nocturneWoodMat);
      shelf.position.set(1.06, shelfY, -1.15);
      nocturneGroup.add(shelf);
    });
    const nocturneBottles: THREE.Mesh[] = [];
    const nocturneBottleSpecs: Array<{ x: number; y: number; mat: THREE.Material }> = [
      { x: 0.93, y: 1.475, mat: nocturneNectarMat },
      { x: 1.07, y: 1.475, mat: nocturneSomaMat },
      { x: 1.21, y: 1.475, mat: nocturneDustMat },
      { x: 0.93, y: 1.915, mat: nocturneSomaMat },
      { x: 1.07, y: 1.915, mat: nocturneDustMat },
      { x: 1.21, y: 1.915, mat: nocturneNectarMat },
    ];
    const nocturneBottleGeo = new THREE.CylinderGeometry(0.03, 0.045, 0.22, 4);
    nocturneBottleSpecs.forEach((b) => {
      const bottle = new THREE.Mesh(nocturneBottleGeo, b.mat);
      bottle.position.set(b.x, b.y + 0.11, -1.15);
      nocturneBottles.push(bottle);
      nocturneGroup.add(bottle);
    });
    // The copper still — pot, neck, onion head, two coils, pipe and a glowing
    // Soma condenser — stands on the back-bar beside the shelves.
    const nocturneStillBase = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.05, 0.28),
      nocturneCopperMat,
    );
    nocturneStillBase.position.set(0.42, 0.915, -1.07);
    nocturneGroup.add(nocturneStillBase);
    const nocturneStillPot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.2, 0.34, isSoftwareGl ? 6 : 8),
      nocturneCopperMat,
    );
    nocturneStillPot.position.set(0.42, 1.11, -1.07);
    nocturneStillPot.castShadow = castShadow;
    nocturneGroup.add(nocturneStillPot);
    const nocturneStillNeck = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.1, 0.36, isSoftwareGl ? 4 : 6, 1, true),
      nocturneCopperMat,
    );
    nocturneStillNeck.position.set(0.42, 1.46, -1.07);
    nocturneGroup.add(nocturneStillNeck);
    const nocturneStillOnion = new THREE.Mesh(
      new THREE.SphereGeometry(0.115, isSoftwareGl ? 5 : 6, 4),
      nocturneCopperMat,
    );
    nocturneStillOnion.position.set(0.42, 1.7, -1.07);
    nocturneGroup.add(nocturneStillOnion);
    for (let i = 0; i < 2; i += 1) {
      const nocturneCoil = new THREE.Mesh(
        new THREE.TorusGeometry(0.105, 0.018, 3, isSoftwareGl ? 5 : 6),
        nocturneCopperMat,
      );
      nocturneCoil.rotation.x = Math.PI / 2;
      nocturneCoil.position.set(0.42, 1.34 + i * 0.11, -1.07);
      nocturneGroup.add(nocturneCoil);
    }
    const nocturneStillPipe = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.03, 0.03),
      nocturneCopperMat,
    );
    nocturneStillPipe.position.set(0.6, 1.79, -1.07);
    nocturneGroup.add(nocturneStillPipe);
    const nocturneStillNeckdown = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.03, 0.1, 4, 1, true),
      nocturneCopperMat,
    );
    nocturneStillNeckdown.position.set(0.79, 1.78, -1.07);
    nocturneGroup.add(nocturneStillNeckdown);
    const nocturneStillFlask = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, isSoftwareGl ? 5 : 6, 4),
      nocturneSomaMat,
    );
    nocturneStillFlask.position.set(0.79, 1.66, -1.07);
    nocturneGroup.add(nocturneStillFlask);
    // Three round glowing flasks on the bar top, one per compound.
    const nocturneBarFlask = (x: number, mat: THREE.Material) => {
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.085, 5, 4), mat);
      body.position.set(x, 1.14, -0.36);
      nocturneGroup.add(body);
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.028, 0.09, 4), nocturneCopperMat);
      neck.position.set(x, 1.25, -0.36);
      nocturneGroup.add(neck);
    };
    nocturneBarFlask(0.42, nocturneSomaMat);
    nocturneBarFlask(0.6, nocturneNectarMat);
    nocturneBarFlask(0.78, nocturneDustMat);
    [1.12, 1.22].forEach((gx) => {
      const goblet = new THREE.Mesh(new THREE.CylinderGeometry(0.031, 0.022, 0.09, 5), brassMat);
      goblet.position.set(gx, 1.095, -0.36);
      nocturneGroup.add(goblet);
    });
    [0.55, 1.05].forEach((sx) => {
      const seat = new THREE.Mesh(
        new THREE.CylinderGeometry(0.115, 0.13, 0.06, isSoftwareGl ? 5 : 6),
        nocturneOxbloodMat,
      );
      seat.position.set(sx, 0.66, 0.02);
      nocturneGroup.add(seat);
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.028, 0.04, 0.46, 4, 1, true),
        brassMat,
      );
      post.position.set(sx, 0.41, 0.02);
      nocturneGroup.add(post);
    });

    // --- Tables, benches, barrels and the wet-floor ley veins -----------------
    nocturneTable(-0.89, 0.5, 0.82, 0.5);
    nocturneTable(0.94, 0.66, 0.78, 0.46);
    nocturneBench(-0.89, 0.97, 0.86);
    nocturneBench(0.94, 1.1, 0.8);
    nocturneBarrel(-1.66, 0.62);
    nocturneBarrel(-1.66, -0.55);

    const nocturneLeyStrips: Array<{ x: number; z: number; w: number; d: number; rot?: number }> = [
      { x: -0.3, z: 0.18, w: 1.7, d: 0.045 },
      { x: 0.45, z: 0.57, w: 0.045, d: 0.76 },
      { x: -0.3, z: 0.5, w: 0.045, d: 0.6, rot: 0.55 },
      { x: 0, z: 1.02, w: 0.9, d: 0.04 },
      { x: 1.55, z: 0.68, w: 0.04, d: 0.62 },
    ];
    nocturneLeyStrips.forEach((strip) => {
      const vein = new THREE.Mesh(new THREE.BoxGeometry(strip.w, 0.014, strip.d), leyMat);
      vein.position.set(strip.x, NOCTURNE_FLOOR + 0.009, strip.z);
      if (strip.rot) vein.rotation.y = strip.rot;
      nocturneGroup.add(vein);
    });
    [
      { x: 0.18, z: 0.48, r: 0.2 },
      { x: 0.36, z: 0.92, r: 0.15 },
    ].forEach((puddle) => {
      const wet = new THREE.Mesh(new THREE.CircleGeometry(puddle.r, 8), nocturneWetMat);
      wet.rotation.x = -Math.PI / 2;
      wet.position.set(puddle.x, NOCTURNE_FLOOR + 0.012, puddle.z);
      nocturneGroup.add(wet);
    });

    // --- Chandeliers and table candle clusters ---------------------------------
    nocturneChandelier(0, 2.64, 0.58, 0.34, 5);
    nocturneChandelier(0, 2.48, -0.58, 0.24, 3);
    [
      { x: -0.62, y: 0.88, z: 0.4 },
      { x: -0.68, y: 0.88, z: 0.56 },
      { x: 1.19, y: 0.88, z: 0.77 },
      { x: 1.12, y: 0.88, z: 0.72 },
    ].forEach((c) => nocturneCandle(c.x, c.y, c.z, 0.1, 0.022));

    if (!isSoftwareGl) {
      const nocturneBarLight = new THREE.PointLight(0xff9a4a, 2.2, 8.5, 1.6);
      nocturneBarLight.position.set(0.78, 2.15, -0.45);
      nocturneGroup.add(nocturneBarLight);
      ambientPulseLights.push({ light: nocturneBarLight, base: 2.2, phase: 0.6, amount: 0.17, speed: 4.6 });
      const nocturneHearthLight = new THREE.PointLight(0xffb45e, 1.8, 8, 1.6);
      nocturneHearthLight.position.set(-0.65, 2.2, 0.62);
      nocturneGroup.add(nocturneHearthLight);
      ambientPulseLights.push({ light: nocturneHearthLight, base: 1.8, phase: 2.1, amount: 0.2, speed: 5.8 });
    }

    // --- Characters: the Tapster behind the bar, three seated hooded patrons ---
    const nocturneHood = (rig: ArticulatedActorRig, s: number) => {
      const hood = new THREE.Mesh(
        new THREE.ConeGeometry(0.19 * s, 0.39 * s, 6, 1, true),
        nocturneHoodMat,
      );
      hood.position.set(0, 0.17 * s, -0.035 * s);
      hood.rotation.x = -0.2;
      hood.castShadow = castShadow;
      rig.parts.head.add(hood);
    };

    // The Tapster slot is a named group at floor 0.16 so the procedural rig
    // can sit there as fallback while the Blender `nocturne_tapster.glb`
    // (loaded below) swaps in; the pickable entity and position never move.
    const nocturneTapsterSlot = new THREE.Group();
    nocturneTapsterSlot.name = 'nocturne_tapster_slot';
    nocturneTapsterSlot.position.set(
      NOCTURNE_TAPSTER_OFFSET.x,
      NOCTURNE_FLOOR,
      NOCTURNE_TAPSTER_OFFSET.z,
    );
    nocturneTapsterSlot.rotation.y = -0.42;
    nocturneGroup.add(nocturneTapsterSlot);
    const nocturneTapsterRig = buildArticulatedHumanoid({
      archetype: 'councillor',
      cloakColor: 0x26232c,
      armorColor: 0xc9a35a,
      weaponKind: 'none',
      crestStyle: 'none',
      hasHoloHalo: false,
      scale: 0.98,
      gender: 'male',
      castShadow,
      receiveShadow,
    });
    nocturneHood(nocturneTapsterRig, 0.98);
    nocturneTapsterSlot.add(nocturneTapsterRig.root);
    const nocturneTapsterLabel = addStaticLabel(
      nocturneTapsterSlot,
      'THE NOCTURNE · Tapster',
      '#E0B04E',
      2.02,
      'Keeper of the Tap-room',
    );
    asylumActorControllers.push(
      createActorAnimController(nocturneTapsterRig, { phaseOffset: 0.3 }),
    );
    staticRigs.push(nocturneTapsterRig);

    const nocturnePatronSpecs: Array<{
      x: number;
      z: number;
      cloak: number;
      scale: number;
      phase: number;
      gender: 'male' | 'female';
    }> = [
      { x: -1.16, z: 0.97, cloak: 0x3a1c24, scale: 0.9, phase: 0.4, gender: 'male' },
      { x: -0.62, z: 0.97, cloak: 0x24222c, scale: 0.87, phase: 1.3, gender: 'female' },
      { x: 0.94, z: 1.1, cloak: 0x2e2528, scale: 0.9, phase: 2.1, gender: 'male' },
    ];
    nocturnePatronSpecs.forEach((spec) => {
      const rig = buildArticulatedHumanoid({
        archetype: 'citizen',
        gender: spec.gender,
        cloakColor: spec.cloak,
        armorColor: 0x8b6f3e,
        weaponKind: 'none',
        crestStyle: 'none',
        hasHoloHalo: false,
        scale: spec.scale,
        castShadow,
        receiveShadow,
      });
      // Seated rest pose: hip on the bench, legs tucked under the table, arms
      // forward. The controller snapshots this as its rest pose after creation.
      rig.parts.pelvis.position.y = 0.34;
      rig.parts.leftLeg.rotation.x = -1.28;
      rig.parts.rightLeg.rotation.x = -1.2;
      rig.parts.leftArm.rotation.x = -0.85;
      rig.parts.rightArm.rotation.x = -0.85;
      rig.parts.torso.rotation.x = 0.08;
      nocturneHood(rig, spec.scale);
      rig.root.position.set(spec.x, NOCTURNE_FLOOR, spec.z);
      rig.root.rotation.y = Math.PI;
      const ctrl = createActorAnimController(rig, { phaseOffset: spec.phase });
      ctrl.update(0, 0, true);
      asylumActorControllers.push(ctrl);
      staticRigs.push(rig);
      nocturneGroup.add(rig.root);
    });

    addStaticLabel(
      nocturneGroup,
      'NOCTURNE · TAVERN & VICE DOMUS',
      '#E0B04E',
      4.18,
      'Soma · Nectar · Dust — the south lane',
    );

    // Ink outlines first, so the cyan holo wireframes added below stay luminous.
    addInkOutline(nocturneGroup);

    // --- The cyan holo dice + lattice over the tables (animated below) --------
    const nocturneHoloPivot = new THREE.Group();
    nocturneHoloPivot.position.set(-0.89, 1.05, 0.5);
    const nocturneHoloRing = new THREE.Mesh(
      new THREE.RingGeometry(0.24, 0.3, 12),
      nocturneHoloSoftMat,
    );
    nocturneHoloRing.rotation.x = -Math.PI / 2;
    nocturneHoloRing.position.y = -0.04;
    nocturneHoloPivot.add(nocturneHoloRing);
    const nocturneHoloGrid = new THREE.GridHelper(0.46, 4, 0x3ee8d2, 0x3ee8d2);
    const nocturneHoloGridMat = nocturneHoloGrid.material as THREE.LineBasicMaterial;
    nocturneHoloGridMat.transparent = true;
    nocturneHoloGridMat.opacity = 0.5;
    nocturneHoloGridMat.depthWrite = false;
    nocturneHoloGrid.position.y = -0.02;
    nocturneHoloPivot.add(nocturneHoloGrid);
    const nocturneHoloDie = new THREE.Mesh(new THREE.IcosahedronGeometry(0.09, 0), holoCyanMat);
    nocturneHoloDie.position.set(0, 0.13, 0);
    nocturneHoloPivot.add(nocturneHoloDie);
    [-0.12, 0.13].forEach((dx, i) => {
      const pip = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.075, 0.075), holoCyanMat);
      pip.position.set(dx, 0.07 + i * 0.03, i === 0 ? 0.09 : -0.09);
      pip.rotation.set(0.4, (i === 0 ? -1 : 1) * 0.7, 0.3);
      nocturneHoloPivot.add(pip);
    });
    const nocturneHoloBeam = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.58), holoBeamMat);
    nocturneHoloBeam.rotation.x = -Math.PI / 2;
    nocturneHoloBeam.position.y = -0.055;
    nocturneHoloPivot.add(nocturneHoloBeam);
    nocturneGroup.add(nocturneHoloPivot);

    const nocturneHoloMini = new THREE.Group();
    nocturneHoloMini.position.set(0.94, 1.02, 0.66);
    const nocturneHoloMiniRing = new THREE.Mesh(
      new THREE.RingGeometry(0.17, 0.215, 10),
      nocturneHoloSoftMat,
    );
    nocturneHoloMiniRing.rotation.x = -Math.PI / 2;
    nocturneHoloMiniRing.position.y = -0.02;
    nocturneHoloMini.add(nocturneHoloMiniRing);
    const nocturneHoloMiniDie = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.07, 0),
      holoCyanMat,
    );
    nocturneHoloMiniDie.position.set(0, 0.12, 0);
    nocturneHoloMini.add(nocturneHoloMiniDie);
    const nocturneHoloMiniPip = new THREE.Mesh(
      new THREE.BoxGeometry(0.065, 0.065, 0.065),
      holoCyanMat,
    );
    nocturneHoloMiniPip.position.set(0.12, 0.07, 0.04);
    nocturneHoloMiniPip.rotation.set(0.3, 0.6, 0.2);
    nocturneHoloMini.add(nocturneHoloMiniPip);
    const nocturneHoloMiniBeam = new THREE.Mesh(
      new THREE.PlaneGeometry(0.4, 0.4),
      holoBeamMat,
    );
    nocturneHoloMiniBeam.rotation.x = -Math.PI / 2;
    nocturneHoloMiniBeam.position.y = -0.035;
    nocturneHoloMini.add(nocturneHoloMiniBeam);
    nocturneGroup.add(nocturneHoloMini);

    attachPickableTo(staticPickables, nocturneGroup, 'entity_nocturne');
    attachPickableTo(staticPickables, nocturneTapsterSlot, 'entity_nocturne_tapster');
    scene.add(nocturneGroup);

    // The Blender-crafted Tapster (task-24, public/models/nocturne_tapster.glb)
    // swaps into the same named slot: the placeholder rig and its label are
    // removed on load, the GLB gets the label and the pickable, and every
    // failure keeps the procedural keeper standing at the bar.
    let nocturneTapsterDisposed = false;
    const nocturneTapsterLoader = new GLTFLoader();
    nocturneTapsterLoader.load(
      '/models/nocturne_tapster.glb',
      (gltf) => {
        if (nocturneTapsterDisposed) return;
        const tapsterModel = gltf.scene;
        tapsterModel.name = 'nocturne_tapster_glb';
        tapsterModel.position.set(0, 0, 0);
        tapsterModel.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            const mesh = child as THREE.Mesh;
            mesh.castShadow = castShadow;
            mesh.receiveShadow = receiveShadow;
            const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
            for (const mat of mats) {
              const standard = mat as THREE.MeshStandardMaterial;
              if (standard && 'envMapIntensity' in standard) standard.envMapIntensity = 0.9;
            }
          }
        });
        addInkOutline(tapsterModel);
        addStaticLabel(
          tapsterModel,
          'THE NOCTURNE · Tapster',
          '#E0B04E',
          2.02,
          'Keeper of the Tap-room',
        );
        tapsterModel.traverse((child) => {
          child.userData.entityId = 'entity_nocturne_tapster';
        });
        // The GLB replaces the procedural placeholder and its label; the slot
        // (position, rotation, pickable) is shared by both paths.
        nocturneTapsterRig.root.visible = false;
        const labelIndex = labelSprites.findIndex(
          (entry) => entry.sprite === nocturneTapsterLabel,
        );
        if (labelIndex >= 0) labelSprites.splice(labelIndex, 1);
        nocturneTapsterLabel.removeFromParent();
        staticPickables.push(tapsterModel);
        if (runtimeRef.current) {
          runtimeRef.current.pickableObjects = [
            ...runtimeRef.current.staticPickables,
            ...(runtimeRef.current.dynamic?.pickables ?? []),
          ];
        }
        nocturneTapsterSlot.add(tapsterModel);
        containerRef.current?.setAttribute('data-tapster-loaded', '1');
        renderOnceRef.current?.();
      },
      undefined,
      () =>
        console.warn(
          'Nocturne Tapster GLB could not be loaded; the procedural Tapster keeps the bar.',
        ),
    );

    // ==================== 7a5. THE CHANCERY OF THE VEIL — MARKUS'S SHADOW CHANCERY (W4) ====================
    // A low black-basalt door with no handle, set behind the palace's west
    // stair. The lore's (-4.8, -3.0) is blocked: the palace acropolis plinth is
    // x[-3.8, 3.8] × z[-8.6, -2.4] and the Basilica nave floor is an r=5.0
    // disc at (-10.2, -3.5), leaving only ~1.4 m between them there. The court
    // therefore sits unrotated at the palace's rear-west corner
    // (CHANCERY_SITE: -6.0, -9.9; x[-7.7, -4.3] × z[-11.1, -8.7]): 0.5 m clear
    // of the acropolis, 0.77 m clear of the Basilica floor, 2.9 m clear of the
    // north bridge and ≥ 0.86 m inside the walk mask. It is half-hidden from
    // the overview behind the acropolis; the landmark camera looks in from the
    // south-south-west over the colonnade's east edge. All low-segment
    // primitives, no new textures: 22 brass Cursus Honorum plaques (the held
    // office lit), 12 chiselled/blank Lacuna plaques under a cyan witness
    // strip, a desk with an open ledger and a glowing map, one warm lantern
    // and two desk candles. Only the two point lights are hardware-only.
    const chanceryGroup = new THREE.Group();
    chanceryGroup.position.set(CHANCERY_SITE.x, 0, CHANCERY_SITE.z);
    const CHANCERY_FLOOR = 0.14;
    const chanceryStart = chanceryLedger(campaignRef.current);
    const chancerySeatsNow = cursusHonorumSeats(chanceryStart.officeId);
    let chanceryLitOfficeId = chanceryStart.officeId;
    let chanceryLacunaChiselled = chanceryStart.lacuna.chiselled;

    const chanceryWallMat = createSurfaceMat(0x211e28, 0.9, 0.08);
    const chanceryFloorMat = createSurfaceMat(0x1b1922, 0.86, 0.14);
    const chanceryBasaltMat = createSurfaceMat(0x14131b, 0.76, 0.22);
    const chanceryBrassMat = createSurfaceMat(0xc89b54, 0.34, 0.82);
    const chanceryBrassDimMat = createSurfaceMat(0x6f5329, 0.55, 0.72);
    const chanceryPaperMat = createSurfaceMat(0xd9cfbb, 0.92, 0.02);
    const chanceryLeatherMat = createSurfaceMat(0x4a1c22, 0.82, 0.06);
    const chanceryChiselledMat = createSurfaceMat(0x0c0b11, 0.96, 0.04);
    const chanceryHoodMat = createSurfaceMat(0x17151d, 0.95, 0.02);
    const chanceryInkMat = new THREE.MeshBasicMaterial({ color: 0x2a2620 });
    const chanceryWitnessMat = new THREE.MeshBasicMaterial({
      color: chanceryStart.lacuna.hasWitness ? 0x3ee8d2 : 0x2b7a76,
      transparent: true,
      opacity: chanceryStart.lacuna.hasWitness ? 0.86 : 0.38,
      depthWrite: false,
    });
    const chanceryMapMat = new THREE.MeshBasicMaterial({
      color: 0x2ee6d2,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const chanceryLitMat: THREE.Material = isSoftwareGl
      ? new THREE.MeshBasicMaterial({ color: 0xffe2a0 })
      : new THREE.MeshStandardMaterial({
          color: 0xffe2a0,
          emissive: 0xf2b95e,
          emissiveIntensity: 1.35,
          roughness: 0.32,
          metalness: 0.5,
        });

    // --- Court slab, ink-basalt back wall, cornice and two side returns --------
    const chanceryCourt = new THREE.Mesh(
      new THREE.BoxGeometry(CHANCERY_SITE.width, CHANCERY_FLOOR, CHANCERY_SITE.depth),
      chanceryFloorMat,
    );
    chanceryCourt.position.y = CHANCERY_FLOOR / 2;
    chanceryCourt.receiveShadow = receiveShadow;
    chanceryGroup.add(chanceryCourt);

    const chanceryBackWall = new THREE.Mesh(
      new THREE.BoxGeometry(CHANCERY_SITE.width, 2.5, 0.2),
      chanceryWallMat,
    );
    chanceryBackWall.position.set(0, CHANCERY_FLOOR + 1.25, -CHANCERY_SITE.depth / 2 + 0.1);
    chanceryBackWall.castShadow = castShadow;
    chanceryBackWall.receiveShadow = receiveShadow;
    chanceryGroup.add(chanceryBackWall);

    const chanceryCornice = new THREE.Mesh(
      new THREE.BoxGeometry(CHANCERY_SITE.width + 0.12, 0.14, 0.3),
      chanceryBasaltMat,
    );
    chanceryCornice.position.set(0, 2.71, -1.07);
    chanceryGroup.add(chanceryCornice);
    const chanceryCorniceBrass = new THREE.Mesh(
      new THREE.BoxGeometry(CHANCERY_SITE.width + 0.14, 0.035, 0.05),
      chanceryBrassMat,
    );
    chanceryCorniceBrass.position.set(0, 2.775, -0.935);
    chanceryGroup.add(chanceryCorniceBrass);

    const chanceryWestWall = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 2.35, 0.9),
      chanceryWallMat,
    );
    chanceryWestWall.position.set(-1.62, CHANCERY_FLOOR + 1.175, -0.65);
    chanceryWestWall.castShadow = castShadow;
    chanceryGroup.add(chanceryWestWall);
    const chanceryWestCap = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.05, 0.96),
      chanceryBrassMat,
    );
    chanceryWestCap.position.set(-1.62, 2.52, -0.65);
    chanceryGroup.add(chanceryWestCap);

    const chanceryEastWall = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 2.35, 1.5),
      chanceryWallMat,
    );
    chanceryEastWall.position.set(1.62, CHANCERY_FLOOR + 1.175, -0.45);
    chanceryEastWall.castShadow = castShadow;
    chanceryGroup.add(chanceryEastWall);
    const chanceryEastCap = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.05, 1.56),
      chanceryBrassMat,
    );
    chanceryEastCap.position.set(1.62, 2.52, -0.45);
    chanceryGroup.add(chanceryEastCap);

    // A dim brass inlay leads from the open front to the threshold of the door.
    const chanceryThresholdInlay = new THREE.Mesh(
      new THREE.BoxGeometry(0.04, 0.014, 1.5),
      chanceryBrassDimMat,
    );
    chanceryThresholdInlay.position.set(-1.0, CHANCERY_FLOOR + 0.008, 0.15);
    chanceryGroup.add(chanceryThresholdInlay);

    // --- The door with no handle: two low steps, basalt slab, brass jambs,
    //     lintel, hinges, and a brass ledger-knocker ring (never a handle) -----
    const chanceryStepLower = new THREE.Mesh(
      new THREE.BoxGeometry(1.2, 0.12, 0.42),
      chanceryWallMat,
    );
    chanceryStepLower.position.set(-1.0, CHANCERY_FLOOR + 0.06, -0.42);
    chanceryStepLower.receiveShadow = receiveShadow;
    chanceryGroup.add(chanceryStepLower);
    const chanceryStepUpper = new THREE.Mesh(
      new THREE.BoxGeometry(1.02, 0.24, 0.3),
      chanceryWallMat,
    );
    chanceryStepUpper.position.set(-1.0, CHANCERY_FLOOR + 0.12, -0.72);
    chanceryStepUpper.receiveShadow = receiveShadow;
    chanceryGroup.add(chanceryStepUpper);

    const chanceryDoorSlab = new THREE.Mesh(
      new THREE.BoxGeometry(0.72, 1.38, 0.07),
      chanceryBasaltMat,
    );
    chanceryDoorSlab.position.set(-1.0, 0.38 + 0.69, -0.955);
    chanceryDoorSlab.castShadow = castShadow;
    chanceryGroup.add(chanceryDoorSlab);
    [-1.43, -0.57].forEach((jx) => {
      const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.54, 0.12), chanceryBasaltMat);
      jamb.position.set(jx, 1.08, -0.955);
      chanceryGroup.add(jamb);
      const jambBrass = new THREE.Mesh(
        new THREE.BoxGeometry(0.04, 1.44, 0.06),
        chanceryBrassMat,
      );
      jambBrass.position.set(jx > -1 ? -0.635 : -1.365, 1.08, -0.91);
      chanceryGroup.add(jambBrass);
    });
    const chanceryLintel = new THREE.Mesh(
      new THREE.BoxGeometry(1.06, 0.12, 0.16),
      chanceryBasaltMat,
    );
    chanceryLintel.position.set(-1.0, 1.88, -0.955);
    chanceryGroup.add(chanceryLintel);
    const chanceryLintelBrass = new THREE.Mesh(
      new THREE.BoxGeometry(0.84, 0.05, 0.08),
      chanceryBrassMat,
    );
    chanceryLintelBrass.position.set(-1.0, 1.8, -0.9);
    chanceryGroup.add(chanceryLintelBrass);
    const chanceryDoorSill = new THREE.Mesh(
      new THREE.BoxGeometry(0.84, 0.04, 0.1),
      chanceryBrassMat,
    );
    chanceryDoorSill.position.set(-1.0, 0.4, -0.89);
    chanceryGroup.add(chanceryDoorSill);
    [0.72, 1.44].forEach((hy) => {
      const hinge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.03), chanceryBrassMat);
      hinge.position.set(-1.33, hy, -0.905);
      chanceryGroup.add(hinge);
    });
    // The ledger-knocker: a small brass 'ledger page' with three ruled lines
    // and one hanging ring where a handle would be. No handle, by design.
    const chanceryKnockerPlate = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.24, 0.035),
      chanceryBrassMat,
    );
    chanceryKnockerPlate.position.set(-0.79, 1.27, -0.895);
    chanceryGroup.add(chanceryKnockerPlate);
    [1.335, 1.29, 1.245].forEach((ly, i) => {
      const rule = new THREE.Mesh(
        new THREE.BoxGeometry(i === 2 ? 0.1 : 0.14, 0.014, 0.01),
        chanceryInkMat,
      );
      rule.position.set(-0.79 - (i === 2 ? 0.02 : 0), ly, -0.873);
      chanceryGroup.add(rule);
    });
    const chanceryKnockerRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.085, 0.017, 4, isSoftwareGl ? 10 : 14),
      chanceryBrassMat,
    );
    chanceryKnockerRing.position.set(-0.79, 1.08, -0.88);
    chanceryGroup.add(chanceryKnockerRing);
    const chanceryKnockerBoss = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.045, 0.05, 6),
      chanceryBrassMat,
    );
    chanceryKnockerBoss.rotation.x = Math.PI / 2;
    chanceryKnockerBoss.position.set(-0.79, 1.17, -0.885);
    chanceryGroup.add(chanceryKnockerBoss);

    // Warm lantern on a brass bracket above the door.
    const chanceryLanternArm = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 0.05, 0.34),
      chanceryBrassMat,
    );
    chanceryLanternArm.position.set(-1.0, 2.42, -0.83);
    chanceryGroup.add(chanceryLanternArm);
    const chanceryLanternChain = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.012, 0.18, 4),
      chanceryBrassMat,
    );
    chanceryLanternChain.position.set(-1.0, 2.33, -0.68);
    chanceryGroup.add(chanceryLanternChain);
    const chanceryLanternBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.07, 0.2, 6),
      windowGlowMat,
    );
    chanceryLanternBody.position.set(-1.0, 2.14, -0.68);
    chanceryGroup.add(chanceryLanternBody);
    const chanceryLanternCap = new THREE.Mesh(
      new THREE.ConeGeometry(0.11, 0.11, 4),
      chanceryBrassMat,
    );
    chanceryLanternCap.position.set(-1.0, 2.295, -0.68);
    chanceryGroup.add(chanceryLanternCap);
    const chanceryLanternBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085, 0.06, 0.05, 6),
      chanceryBrassMat,
    );
    chanceryLanternBase.position.set(-1.0, 2.025, -0.68);
    chanceryGroup.add(chanceryLanternBase);

    // --- The Cursus Honorum wall: 22 brass slots in a 4 × 6 grid; the seat
    //     of the held office is lit. Plaque index === Cursus ladder rank. ----
    const chanceryCursusPanel = new THREE.Mesh(
      new THREE.BoxGeometry(0.96, 1.3, 0.04),
      chanceryBasaltMat,
    );
    chanceryCursusPanel.position.set(1.05, 1.58, -0.985);
    chanceryGroup.add(chanceryCursusPanel);
    const chancerySlots: THREE.Mesh[] = [];
    for (let seat = 0; seat < CHANCERY_SEAT_COUNT; seat += 1) {
      const col = seat % 4;
      const row = Math.floor(seat / 4);
      const lit = chancerySeatsNow[seat]?.lit === true;
      const plaque = new THREE.Mesh(
        new THREE.BoxGeometry(0.17, 0.16, 0.03),
        lit ? chanceryLitMat : chanceryBrassDimMat,
      );
      plaque.position.set(0.7275 + col * 0.215, 2.0925 - row * 0.205, -0.945);
      if (lit) plaque.scale.setScalar(1.12);
      chanceryGroup.add(plaque);
      chancerySlots.push(plaque);
    }
    [0.94, 2.22].forEach((ry) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.035, 0.05), chanceryBrassMat);
      rail.position.set(1.05, ry, -0.94);
      chanceryGroup.add(rail);
    });
    [0.585, 1.515].forEach((rx) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.025, 1.3, 0.05), chanceryBrassMat);
      rail.position.set(rx, 1.58, -0.94);
      chanceryGroup.add(rail);
    });

    // --- The Lacuna wall on the east return: twelve plaques (chiselled by the
    //     Witness Chain, otherwise blank) and one segmented cyan witness strip.
    const chanceryLacunaPanel = new THREE.Mesh(
      new THREE.BoxGeometry(0.035, 1.08, 1.2),
      chanceryBasaltMat,
    );
    chanceryLacunaPanel.position.set(1.5225, 1.56, -0.45);
    chanceryGroup.add(chanceryLacunaPanel);
    const chanceryLacunaSlots: THREE.Mesh[] = [];
    for (let i = 0; i < 12; i += 1) {
      const col = i % 6;
      const row = Math.floor(i / 6);
      const plaque = new THREE.Mesh(
        new THREE.BoxGeometry(0.03, 0.16, 0.115),
        i < chanceryStart.lacuna.chiselled ? chanceryChiselledMat : chanceryBrassDimMat,
      );
      plaque.position.set(1.4925, 1.62 - row * 0.27, -0.9 + col * 0.17);
      chanceryGroup.add(plaque);
      chanceryLacunaSlots.push(plaque);
    }
    [1.18, 1.77, 2.0].forEach((ly) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.03, 1.14), chanceryBrassMat);
      rail.position.set(1.49, ly, -0.45);
      chanceryGroup.add(rail);
    });

    // --- The desk: basalt slab, open ledger on the left, cyan map table on
    //     the right, two wax candles. ---------------------------------------
    const chanceryDeskTop = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.08, 0.58),
      chanceryBasaltMat,
    );
    chanceryDeskTop.position.set(0.09, 0.84, 0.34);
    chanceryDeskTop.castShadow = castShadow;
    chanceryDeskTop.receiveShadow = receiveShadow;
    chanceryGroup.add(chanceryDeskTop);
    [-0.51, 0.69].forEach((px) => {
      const pedestal = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.72, 0.46), chanceryWallMat);
      pedestal.position.set(px, 0.5, 0.34);
      pedestal.castShadow = castShadow;
      chanceryGroup.add(pedestal);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.5), chanceryBrassMat);
      foot.position.set(px, 0.165, 0.34);
      chanceryGroup.add(foot);
    });
    const chanceryDeskPanel = new THREE.Mesh(
      new THREE.BoxGeometry(1.08, 0.4, 0.05),
      chanceryWallMat,
    );
    chanceryDeskPanel.position.set(0.09, 0.5, 0.615);
    chanceryGroup.add(chanceryDeskPanel);
    const chanceryDeskSeal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.075, 0),
      chanceryBrassMat,
    );
    chanceryDeskSeal.position.set(0.09, 0.55, 0.65);
    chanceryDeskSeal.scale.set(1, 1.25, 0.35);
    chanceryGroup.add(chanceryDeskSeal);
    const chanceryDeskBrass = new THREE.Mesh(
      new THREE.BoxGeometry(1.42, 0.03, 0.045),
      chanceryBrassMat,
    );
    chanceryDeskBrass.position.set(0.09, 0.875, 0.618);
    chanceryGroup.add(chanceryDeskBrass);

    // Open ledger — leather cover, two pale pages, ruled ink lines, wax seal.
    const chanceryLedgerBook = new THREE.Mesh(
      new THREE.BoxGeometry(0.54, 0.035, 0.4),
      chanceryLeatherMat,
    );
    chanceryLedgerBook.position.set(-0.26, 0.9, 0.33);
    chanceryGroup.add(chanceryLedgerBook);
    [-0.39, -0.13].forEach((px, i) => {
      const page = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.022, 0.34), chanceryPaperMat);
      page.position.set(px, 0.928, 0.33);
      page.rotation.z = i === 0 ? -0.045 : 0.045;
      chanceryGroup.add(page);
    });
    const chanceryLedgerSpine = new THREE.Mesh(
      new THREE.BoxGeometry(0.025, 0.034, 0.35),
      chanceryLeatherMat,
    );
    chanceryLedgerSpine.position.set(-0.26, 0.918, 0.33);
    chanceryGroup.add(chanceryLedgerSpine);
    [0.24, 0.3, 0.36, 0.42].forEach((lz) => {
      [-0.39, -0.13].forEach((lx) => {
        const line = new THREE.Mesh(
          new THREE.BoxGeometry(lx < -0.26 ? 0.14 : 0.12, 0.006, 0.012),
          chanceryInkMat,
        );
        line.position.set(lx, 0.942, lz);
        chanceryGroup.add(line);
      });
    });
    const chanceryWaxSeal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.032, 0.012, 6),
      marbleWaxMat,
    );
    chanceryWaxSeal.position.set(-0.06, 0.931, 0.47);
    chanceryGroup.add(chanceryWaxSeal);

    // Cyan map table, set into a brass rim on the right half of the desk.
    const chanceryMapGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(0.46, 0.32),
      chanceryMapMat,
    );
    chanceryMapGlow.rotation.x = -Math.PI / 2;
    chanceryMapGlow.position.set(0.44, 0.905, 0.33);
    chanceryGroup.add(chanceryMapGlow);
    const chanceryMapPinMat = new THREE.MeshBasicMaterial({ color: 0xa9fff4 });
    [
      [0.33, 0.26],
      [0.48, 0.4],
      [0.57, 0.27],
    ].forEach(([mx, mz]) => {
      const pin = new THREE.Mesh(new THREE.OctahedronGeometry(0.028, 0), chanceryMapPinMat);
      pin.position.set(mx, 0.945, mz);
      chanceryGroup.add(pin);
    });
    [0.16, 0.5].forEach((zr) => {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.035, 0.03), chanceryBrassMat);
      bar.position.set(0.44, 0.9, zr);
      chanceryGroup.add(bar);
    });
    [0.19, 0.69].forEach((xr) => {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.035, 0.38), chanceryBrassMat);
      bar.position.set(xr, 0.9, 0.33);
      chanceryGroup.add(bar);
    });
    [-0.13, 0, 0.13].forEach((dx) => {
      const line = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.004, 0.3), chanceryInkMat);
      line.position.set(0.44 + dx, 0.909, 0.33);
      chanceryGroup.add(line);
    });
    [-0.09, 0.09].forEach((dz) => {
      const line = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.004, 0.006), chanceryInkMat);
      line.position.set(0.44, 0.91, 0.33 + dz);
      chanceryGroup.add(line);
    });

    // Two wax candles on brass dishes, left edge of the desk.
    const chanceryCandleFlames: THREE.Mesh[] = [];
    const chanceryCandle = (cx: number, cz: number, h = 0.14, r = 0.02) => {
      const dish = new THREE.Mesh(
        new THREE.CylinderGeometry(0.048, 0.056, 0.02, 6),
        chanceryBrassMat,
      );
      dish.position.set(cx, 0.89, cz);
      chanceryGroup.add(dish);
      const wax = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.8, r, h, 4), marbleWaxMat);
      wax.position.set(cx, 0.9 + h / 2, cz);
      chanceryGroup.add(wax);
      const flame = new THREE.Mesh(new THREE.OctahedronGeometry(r * 1.9, 0), windowGlowMat);
      flame.position.set(cx, 0.9 + h + r * 1.5, cz);
      chanceryGroup.add(flame);
      chanceryCandleFlames.push(flame);
    };
    chanceryCandle(-0.565, 0.19);
    chanceryCandle(-0.565, 0.51, 0.11, 0.018);

    // --- The high-backed chair behind the desk ---------------------------------
    const chanceryChairSeat = new THREE.Mesh(
      new THREE.BoxGeometry(0.64, 0.08, 0.5),
      chanceryBasaltMat,
    );
    chanceryChairSeat.position.set(CHANCERY_MARKUS_OFFSET.x, 0.52, -0.58);
    chanceryGroup.add(chanceryChairSeat);
    const chanceryChairBack = new THREE.Mesh(
      new THREE.BoxGeometry(0.72, 1.46, 0.1),
      chanceryWallMat,
    );
    chanceryChairBack.position.set(CHANCERY_MARKUS_OFFSET.x, 1.2, -0.84);
    chanceryChairBack.castShadow = castShadow;
    chanceryGroup.add(chanceryChairBack);
    [-0.36, 0.36].forEach((fx) => {
      const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), chanceryBrassMat);
      finial.position.set(CHANCERY_MARKUS_OFFSET.x + fx, 1.97, -0.84);
      finial.scale.set(1, 1.4, 0.7);
      chanceryGroup.add(finial);
    });
    [-1, 1].forEach((side) => {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.07, 0.46), chanceryBasaltMat);
      arm.position.set(CHANCERY_MARKUS_OFFSET.x + side * 0.36, 0.84, -0.62);
      chanceryGroup.add(arm);
      const armPost = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.3, 0.06), chanceryBrassMat);
      armPost.position.set(CHANCERY_MARKUS_OFFSET.x + side * 0.36, 0.66, -0.42);
      chanceryGroup.add(armPost);
    });
    [
      [-0.27, -0.76],
      [0.27, -0.76],
      [-0.27, -0.4],
      [0.27, -0.4],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.34, 0.06), chanceryBasaltMat);
      leg.position.set(CHANCERY_MARKUS_OFFSET.x + lx, 0.31, lz);
      chanceryGroup.add(leg);
    });

    const chanceryHood = (rig: ArticulatedActorRig, s: number) => {
      const hood = new THREE.Mesh(
        new THREE.ConeGeometry(0.19 * s, 0.39 * s, 6, 1, true),
        chanceryHoodMat,
      );
      hood.position.set(0, 0.17 * s, -0.035 * s);
      hood.rotation.x = -0.2;
      hood.castShadow = castShadow;
      rig.parts.head.add(hood);
    };

    // --- Markus Vellus: named desk slot. The procedural seated councillor is
    //     the fallback until the second markus_vellus.glb load swaps in. ------
    const chanceryMarkusSlot = new THREE.Group();
    chanceryMarkusSlot.name = 'chancery_markus_slot';
    chanceryMarkusSlot.position.set(
      CHANCERY_MARKUS_OFFSET.x,
      CHANCERY_FLOOR,
      CHANCERY_MARKUS_OFFSET.z,
    );
    chanceryMarkusSlot.rotation.y = -0.12;
    chanceryGroup.add(chanceryMarkusSlot);
    const chanceryMarkusFallback = buildArticulatedHumanoid({
      archetype: 'councillor',
      cloakColor: 0x1b1a22,
      armorColor: 0xc9a35a,
      weaponKind: 'none',
      crestStyle: 'none',
      hasHoloHalo: false,
      scale: 0.95,
      gender: 'male',
      castShadow,
      receiveShadow,
    });
    chanceryMarkusFallback.parts.pelvis.position.y = 0.34;
    chanceryMarkusFallback.parts.leftLeg.rotation.x = -1.28;
    chanceryMarkusFallback.parts.rightLeg.rotation.x = -1.2;
    chanceryMarkusFallback.parts.leftArm.rotation.x = -0.85;
    chanceryMarkusFallback.parts.rightArm.rotation.x = -0.85;
    chanceryMarkusFallback.parts.torso.rotation.x = 0.08;
    chanceryHood(chanceryMarkusFallback, 0.95);
    chanceryMarkusSlot.add(chanceryMarkusFallback.root);
    const chanceryMarkusLabel = addStaticLabel(
      chanceryMarkusSlot,
      'MARKUS VELLUS',
      '#C89B54',
      2.08,
      'The Veil’s Hand · Shadow Chancellor',
      0.62,
    );
    const chanceryMarkusCtrl = createActorAnimController(chanceryMarkusFallback, {
      phaseOffset: 0.2,
    });
    chanceryMarkusCtrl.update(0, 0, true);
    asylumActorControllers.push(chanceryMarkusCtrl);
    staticRigs.push(chanceryMarkusFallback);

    // --- The Margin: named scribe slot beside the Lacuna wall. The procedural
    //     hooded clerk + wax tablet holds the place until chancery_scribe.glb
    //     lands; on load the fallback and its label are removed. ------------
    const chanceryScribeSlot = new THREE.Group();
    chanceryScribeSlot.name = 'chancery_scribe_slot';
    chanceryScribeSlot.position.set(
      CHANCERY_SCRIBE_OFFSET.x,
      CHANCERY_FLOOR,
      CHANCERY_SCRIBE_OFFSET.z,
    );
    chanceryScribeSlot.rotation.y = 0.06;
    chanceryGroup.add(chanceryScribeSlot);
    const chanceryScribeFallback = buildArticulatedHumanoid({
      archetype: 'councillor',
      cloakColor: 0x1c1a23,
      armorColor: 0x8a6a3a,
      weaponKind: 'none',
      crestStyle: 'none',
      hasHoloHalo: false,
      scale: 0.96,
      gender: 'female',
      castShadow,
      receiveShadow,
    });
    chanceryHood(chanceryScribeFallback, 0.96);
    chanceryScribeSlot.add(chanceryScribeFallback.root);
    const chanceryScribeTablet = new THREE.Group();
    chanceryScribeTablet.position.set(0, 1.02, 0.3);
    chanceryScribeTablet.rotation.x = -0.5;
    const chanceryScribeTabletBoard = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.34, 0.035),
      chanceryBasaltMat,
    );
    chanceryScribeTablet.add(chanceryScribeTabletBoard);
    const chanceryScribeTabletHash = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.035, 0.012),
      chanceryWitnessMat,
    );
    chanceryScribeTabletHash.position.set(0, 0.08, 0.024);
    chanceryScribeTablet.add(chanceryScribeTabletHash);
    [-0.04, -0.09].forEach((ty, i) => {
      const scratch = new THREE.Mesh(
        new THREE.BoxGeometry(i === 0 ? 0.15 : 0.1, 0.012, 0.008),
        chanceryInkMat,
      );
      scratch.position.set(i === 0 ? 0 : -0.025, ty, 0.024);
      chanceryScribeTablet.add(scratch);
    });
    chanceryScribeFallback.root.add(chanceryScribeTablet);
    const chanceryScribeLabel = addStaticLabel(
      chanceryScribeSlot,
      'THE MARGIN',
      '#D8B06A',
      2.02,
      'Scribe of the Lacuna',
      0.62,
    );
    const chanceryScribeCtrl = createActorAnimController(chanceryScribeFallback, {
      phaseOffset: 0.5,
    });
    chanceryScribeCtrl.update(0, 0, true);
    asylumActorControllers.push(chanceryScribeCtrl);
    staticRigs.push(chanceryScribeFallback);

    // District plate (district LOD tier via ^CHANCERY): "the door has no handle".
    addStaticLabel(
      chanceryGroup,
      'CHANCERY OF THE VEIL',
      '#E0B04E',
      3.06,
      'The door has no handle · Cursus Honorum',
    );

    // Ink outlines first, so the cyan witness strip, map glow and pins stay luminous.
    addInkOutline(chanceryGroup);

    // The segmented witness-hash strip above the Lacuna plaques (9 bars) and
    // a tiny brass compass ring on the map — the only cyan in the court.
    for (let i = 0; i < 9; i += 1) {
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(0.018, 0.055, 0.07),
        chanceryWitnessMat,
      );
      bar.position.set(1.49, 1.88, -0.91 + i * 0.115);
      chanceryGroup.add(bar);
    }
    const chanceryMapCompass = new THREE.Mesh(
      new THREE.RingGeometry(0.045, 0.06, 12),
      chanceryBrassMat,
    );
    chanceryMapCompass.rotation.x = -Math.PI / 2;
    chanceryMapCompass.position.set(0.3, 0.912, 0.46);
    chanceryGroup.add(chanceryMapCompass);

    if (!isSoftwareGl) {
      const chanceryWarmLight = new THREE.PointLight(0xffb45e, 1.9, 5.8, 1.6);
      chanceryWarmLight.position.set(-1.0, 2.1, -0.35);
      chanceryGroup.add(chanceryWarmLight);
      ambientPulseLights.push({ light: chanceryWarmLight, base: 1.9, phase: 3.2, amount: 0.12, speed: 4.1 });
      const chanceryMapLight = new THREE.PointLight(0x3ee8d2, 1.5, 4.6, 1.7);
      chanceryMapLight.position.set(0.44, 1.28, 0.3);
      chanceryGroup.add(chanceryMapLight);
      ambientPulseLights.push({ light: chanceryMapLight, base: 1.5, phase: 4.4, amount: 0.05, speed: 1.3 });
    }

    // Pickables: the hall group first, then the two character slots override
    // their own subtrees so a click on Markus or The Margin opens their dossier.
    attachPickableTo(staticPickables, chanceryGroup, 'entity_chancery');
    attachPickableTo(staticPickables, chanceryMarkusSlot, 'entity_chancery_markus');
    attachPickableTo(staticPickables, chanceryScribeSlot, 'entity_chancery_scribe');
    scene.add(chanceryGroup);

    // Markus Vellus takes the desk: a second GLTFLoader instance loads the
    // same static markus_vellus.glb used on the palace steps into the named
    // chancery slot. The procedural seated councillor and its close-up label
    // are removed on success; on failure they stay behind the desk.
    let chanceryMarkusDisposed = false;
    const chanceryMarkusLoader = new GLTFLoader();
    chanceryMarkusLoader.load(
      '/models/markus_vellus.glb',
      (gltf) => {
        if (chanceryMarkusDisposed) return;
        const markusModel = gltf.scene;
        markusModel.name = 'chancery_markus_glb';
        // The static GLB is a standing figure: sink him 0.5 m behind the
        // high-backed chair so the desk (top 0.88) hides the legs and the
        // torso reads as seated at the ledger, exactly like the fallback rig.
        markusModel.position.set(0, -0.5, 0);
        markusModel.rotation.y = 0.05;
        markusModel.scale.setScalar(0.84);
        markusModel.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            const mesh = child as THREE.Mesh;
            mesh.castShadow = castShadow;
            mesh.receiveShadow = receiveShadow;
            const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
            for (const mat of mats) {
              const standard = mat as THREE.MeshStandardMaterial;
              if (standard && 'envMapIntensity' in standard) standard.envMapIntensity = 0.9;
            }
          }
        });
        addInkOutline(markusModel);
        markusModel.traverse((child) => {
          child.userData.entityId = 'entity_chancery_markus';
        });
        chanceryMarkusFallback.root.visible = false;
        const labelIndex = labelSprites.findIndex(
          (entry) => entry.sprite === chanceryMarkusLabel,
        );
        if (labelIndex >= 0) labelSprites.splice(labelIndex, 1);
        chanceryMarkusLabel.removeFromParent();
        staticPickables.push(markusModel);
        if (runtimeRef.current) {
          runtimeRef.current.pickableObjects = [
            ...runtimeRef.current.staticPickables,
            ...(runtimeRef.current.dynamic?.pickables ?? []),
          ];
        }
        chanceryMarkusSlot.add(markusModel);
        // The label rides the unscaled slot (the GLB itself is scaled 0.84 and
        // sunk 0.5 m behind the desk), so it stays the standard close-up size.
        addStaticLabel(
          chanceryMarkusSlot,
          'MARKUS VELLUS',
          '#C89B54',
          2.08,
          'The Veil’s Hand · Shadow Chancellor',
          0.62,
        );
        renderOnceRef.current?.();
      },
      undefined,
      () =>
        console.warn(
          'Chancery Markus GLB could not be loaded; the procedural seated councillor keeps the desk.',
        ),
    );

    // The Margin: the Blender `chancery_scribe.glb` (task-28) swaps into the
    // named scribe slot when it lands. Until then — or if it fails — the
    // procedural hooded fallback and its close-up label hold the lacuna wall.
    // `data-scribe-loaded="1"` is set on the container only on a successful load.
    let chanceryScribeDisposed = false;
    const chanceryScribeLoader = new GLTFLoader();
    chanceryScribeLoader.load(
      '/models/chancery_scribe.glb',
      (gltf) => {
        if (chanceryScribeDisposed) return;
        const scribeModel = gltf.scene;
        scribeModel.name = 'chancery_scribe_glb';
        scribeModel.position.set(0, 0, 0);
        scribeModel.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            const mesh = child as THREE.Mesh;
            mesh.castShadow = castShadow;
            mesh.receiveShadow = receiveShadow;
            const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
            for (const mat of mats) {
              const standard = mat as THREE.MeshStandardMaterial;
              if (standard && 'envMapIntensity' in standard) standard.envMapIntensity = 0.9;
            }
          }
        });
        addInkOutline(scribeModel);
        scribeModel.traverse((child) => {
          child.userData.entityId = 'entity_chancery_scribe';
        });
        chanceryScribeFallback.root.visible = false;
        const labelIndex = labelSprites.findIndex(
          (entry) => entry.sprite === chanceryScribeLabel,
        );
        if (labelIndex >= 0) labelSprites.splice(labelIndex, 1);
        chanceryScribeLabel.removeFromParent();
        staticPickables.push(scribeModel);
        if (runtimeRef.current) {
          runtimeRef.current.pickableObjects = [
            ...runtimeRef.current.staticPickables,
            ...(runtimeRef.current.dynamic?.pickables ?? []),
          ];
        }
        chanceryScribeSlot.add(scribeModel);
        // The close-up label rides the unscaled slot, never the GLB's own transform.
        addStaticLabel(chanceryScribeSlot, 'THE MARGIN', '#D8B06A', 2.02, 'Scribe of the Lacuna', 0.62);
        containerRef.current?.setAttribute('data-scribe-loaded', '1');
        renderOnceRef.current?.();
      },
      undefined,
      () =>
        console.warn(
          'Chancery scribe GLB could not be loaded; the procedural Margin keeps the lacuna.',
        ),
    );

    // ==================== 7b. CIVIC QUARTER (BLENDER GLB) ====================
    // The former northern war frontier is now the walkable Civic Quarter: the
    // Blender-authored GLB adds the forum hall, insulae, gate, lanterns and the
    // aquila above the north bridge. Decorative only; the three posts above
    // remain the role-duty interaction points.
    let civicQuarterDisposed = false;
    let examinatorModel: THREE.Object3D | null = null;
    let markusModelLoaded = false;
    // Wave 8-C ink-outline budget. Declared before the async GLB loaders so the
    // Examinator-III callback can register its late, animated outlines; the
    // budget itself is built after the synchronous scene is complete (below).
    let inkBudget: InkOutlineBudget | null = null;
    let inkOutlineLod: InkOutlineLodController | null = null;
    const inkDynamicRoots: Array<THREE.Object3D | null | undefined> = [];
    const quarterLoader = new GLTFLoader();
    quarterLoader.load(
      '/models/civic_quarter.glb',
      (gltf) => {
        if (civicQuarterDisposed) return;
        const quarter = gltf.scene;
        quarter.name = 'civic_quarter_glb';
        quarter.position.set(0, 0.0, -16.2);
        quarter.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            const mesh = child as THREE.Mesh;
            mesh.castShadow = castShadow;
            mesh.receiveShadow = receiveShadow;
            const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
            for (const mat of mats) {
              const standard = mat as THREE.MeshStandardMaterial;
              if (standard && 'envMapIntensity' in standard) {
                standard.envMapIntensity = 0.85;
                // The Blender emission strengths (4.5–6.0) clip every lit
                // window to white under ACES; clamp to honey-gold / cyan.
                const name = standard.name || '';
                if (name.includes('WindowWarm')) standard.emissiveIntensity = Math.min(standard.emissiveIntensity, 2.0);
                if (name.includes('HoloCyan')) standard.emissiveIntensity = Math.min(standard.emissiveIntensity, 2.2);
                if (name.includes('LanternAmber')) standard.emissiveIntensity = Math.min(standard.emissiveIntensity, 2.2);
                if (name.includes('HoloViolet')) standard.emissiveIntensity = Math.min(standard.emissiveIntensity, 2.4);
              }
            }
          }
        });
        addInkOutline(quarter);
        scene.add(quarter);
        renderOnceRef.current?.();
      },
      undefined,
      () => {
        // The procedural city remains fully usable if the optional GLB is absent.
        console.warn('Civic Quarter GLB could not be loaded; procedural landmarks remain.');
      },
    );

    // ==================== 7a6. SANCTUARIUM AETHERIS — THE AETHERIUM (W8) ====================
    // The Aetheric creed's gothic chapel on the southern rim of the main island
    // (AETHER_SITE: -0.8, 13.1; footprint x[-2.2, 0.6] × z[11.9, 14.3]), yawed
    // 180° so the open nave faces north across the civic plaza with the ocean at
    // its back. It clears the Marble court by 0.8 m, the Nocturne by 1.6 m, the
    // civic-post plaza by 3.7 m, the fountain by 6.5 m, and every footprint
    // corner stays ≥ 1.7 m inside the walk mask.
    //
    // Built to the plate lore_sanctuary_aether_1796066304415.jpg with low-segment
    // primitives and no new textures: a dark stepped plinth, six brass "lamp-rib"
    // pillars with cyan slits, three ribbed pointed arches overhead, a ring pool
    // with a glowing cyan disc, a faceted Aether core inside three brass
    // gyroscope rings with a beam, three lecterns with holo panels, two brass
    // reliquary cabinets, two oxblood banners, candles and steam. One hardware-
    // only cyan point light; software GL adds none.
    const aetherSanctuaryGroup = new THREE.Group();
    aetherSanctuaryGroup.name = 'sanctuary_aetheris';
    aetherSanctuaryGroup.position.set(AETHER_SITE.x, 0, AETHER_SITE.z);
    aetherSanctuaryGroup.rotation.y = AETHER_SANCTUARY_YAW;
    const AETHER_FLOOR = 0.27;

    const aetherStoneMat = createSurfaceMat(0x1b2030, 0.9, 0.08);
    const aetherStoneDarkMat = createSurfaceMat(0x0f131c, 0.86, 0.14);
    const aetherFloorMat = createSurfaceMat(0x22283a, 0.8, 0.16);
    const aetherBrassMat = createSurfaceMat(0xc8a14f, 0.32, 0.84);
    const aetherBrassDimMat = createSurfaceMat(0x7c6434, 0.52, 0.72);
    const aetherOxbloodMat = createSurfaceMat(0x5b1a22, 0.92, 0.04);
    const aetherHoodMat = createSurfaceMat(0x131722, 0.95, 0.03);
    const aetherWaxMat = createSurfaceMat(0xe9dfc4, 0.9, 0.02);
    const aetherFlameMat = new THREE.MeshBasicMaterial({ color: 0xffd27a });
    const aetherCyanMat = new THREE.MeshBasicMaterial({
      color: 0x4fe9df,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
    });
    const aetherCyanSoftMat = new THREE.MeshBasicMaterial({
      color: 0x3ee8d2,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const aetherCoreMat: THREE.Material = isSoftwareGl
      ? new THREE.MeshBasicMaterial({ color: 0x7ff2e9 })
      : new THREE.MeshStandardMaterial({
          color: 0x6fe9df,
          emissive: 0x28d8c8,
          emissiveIntensity: 1.15,
          roughness: 0.22,
          metalness: 0.18,
        });
    const aetherBeamMat = new THREE.MeshBasicMaterial({
      color: 0x69f2e7,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const aetherPoolMat = new THREE.MeshBasicMaterial({
      color: 0x5cf1e6,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const aetherHoloMat = new THREE.MeshBasicMaterial({
      color: 0x62e6ff,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const aetherSteamMat = new THREE.MeshBasicMaterial({
      color: 0xcddbe8,
      transparent: true,
      opacity: 0.075,
      depthWrite: false,
    });

    const aetherBox = (
      w: number,
      h: number,
      d: number,
      mat: THREE.Material,
      x: number,
      y: number,
      z: number,
      parent: THREE.Object3D = aetherSanctuaryGroup,
    ): THREE.Mesh => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      mesh.position.set(x, y, z);
      mesh.castShadow = castShadow;
      mesh.receiveShadow = receiveShadow;
      parent.add(mesh);
      return mesh;
    };

    // --- Stepped dark plinth: the back 1.92 m is the platform, two shallow
    //     steps fall away to the south; a brass threshold rims the floor. ------
    aetherBox(AETHER_SITE.width, 0.22, 1.92, aetherStoneDarkMat, 0, 0.11, -0.24);
    aetherBox(AETHER_SITE.width, 0.15, 0.26, aetherStoneMat, 0, 0.075, 0.85);
    aetherBox(AETHER_SITE.width, 0.08, 0.22, aetherStoneMat, 0, 0.04, 1.09);
    aetherBox(2.56, 0.05, 1.74, aetherFloorMat, 0, 0.245, -0.25);
    aetherBox(2.44, 0.012, 0.022, aetherBrassMat, 0, 0.276, 0.615);

    // --- Back wall: dark ashlar with a brass cornice, three cyan lancets under
    //     pointed caps, and two oxblood banners with a cyan diamond sigil. -----
    aetherBox(2.68, 2.62, 0.14, aetherStoneMat, 0, AETHER_FLOOR + 1.31, -1.13);
    aetherBox(2.7, 0.06, 0.18, aetherBrassDimMat, 0, AETHER_FLOOR + 2.64, -1.125);
    for (const lx of [-0.95, 0, 0.95]) {
      aetherBox(0.11, 0.62, 0.02, aetherCyanSoftMat, lx, AETHER_FLOOR + 2.13, -1.052);
      const lancetTip = new THREE.Mesh(
        new THREE.ConeGeometry(0.078, 0.16, 4),
        aetherCyanSoftMat,
      );
      lancetTip.position.set(lx, AETHER_FLOOR + 2.52, -1.052);
      lancetTip.rotation.y = Math.PI / 4;
      aetherSanctuaryGroup.add(lancetTip);
    }
    for (const bx of [-0.5, 0.5]) {
      aetherBox(0.24, 0.92, 0.025, aetherOxbloodMat, bx, AETHER_FLOOR + 1.48, -1.03);
      aetherBox(0.27, 0.045, 0.04, aetherBrassMat, bx, AETHER_FLOOR + 1.96, -1.03);
      const sigil = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), aetherCyanMat);
      sigil.position.set(bx, AETHER_FLOOR + 1.52, -1.012);
      sigil.scale.set(1, 1.35, 0.35);
      aetherSanctuaryGroup.add(sigil);
    }

    // --- Reliquary cabinets: brass casings, pointed gables, a cyan slit and a
    //     faceted host behind a dark door recess. ------------------------------
    for (const side of [-1, 1] as const) {
      const cab = new THREE.Group();
      cab.position.set(side * 0.82, AETHER_FLOOR, -0.985);
      aetherSanctuaryGroup.add(cab);
      aetherBox(0.5, 1.48, 0.22, aetherBrassDimMat, 0, 0.79, 0, cab);
      aetherBox(0.04, 1.3, 0.26, aetherBrassMat, -0.23, 0.79, 0, cab);
      aetherBox(0.04, 1.3, 0.26, aetherBrassMat, 0.23, 0.79, 0, cab);
      aetherBox(0.56, 0.09, 0.28, aetherBrassDimMat, 0, 0.045, 0, cab);
      aetherBox(0.36, 1.0, 0.02, aetherStoneDarkMat, 0, 0.8, 0.115, cab);
      const gable = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.28, 4), aetherBrassMat);
      gable.rotation.y = Math.PI / 4;
      gable.position.set(0, 1.67, 0);
      gable.castShadow = castShadow;
      cab.add(gable);
      const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.045, 0), aetherBrassMat);
      finial.position.set(0, 1.87, 0);
      cab.add(finial);
      aetherBox(0.028, 0.64, 0.016, aetherCyanMat, 0, 0.82, 0.13, cab);
      aetherBox(0.17, 0.028, 0.016, aetherBrassMat, 0, 1.15, 0.13, cab);
      aetherBox(0.08, 0.028, 0.016, aetherBrassMat, -0.06, 1.24, 0.13, cab);
      aetherBox(0.08, 0.028, 0.016, aetherBrassMat, 0.06, 1.24, 0.13, cab);
      const host = new THREE.Mesh(new THREE.OctahedronGeometry(0.035, 0), aetherCyanMat);
      host.position.set(0, 1.28, 0.125);
      cab.add(host);
    }

    // --- Six brass "lamp-rib" pillars (two rows of three) with a cyan slit on
    //     the forward face, a dark base and a brass collar + finial. ----------
    for (const side of [-1, 1] as const) {
      for (const pz of [0.46, -0.3, -1.0]) {
        aetherBox(0.2, 0.14, 0.2, aetherStoneDarkMat, side * 1.18, AETHER_FLOOR + 0.07, pz);
        aetherBox(0.205, 0.04, 0.205, aetherBrassDimMat, side * 1.18, AETHER_FLOOR + 0.16, pz);
        const shaft = new THREE.Mesh(
          new THREE.CylinderGeometry(0.055, 0.07, 1.86, 6),
          aetherBrassMat,
        );
        shaft.position.set(side * 1.18, AETHER_FLOOR + 0.18 + 0.93, pz);
        shaft.castShadow = castShadow;
        aetherSanctuaryGroup.add(shaft);
        aetherBox(0.16, 0.07, 0.16, aetherBrassMat, side * 1.18, AETHER_FLOOR + 2.08, pz);
        const fin = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.14, 4), aetherBrassDimMat);
        fin.position.set(side * 1.18, AETHER_FLOOR + 2.2, pz);
        fin.rotation.y = Math.PI / 4;
        aetherSanctuaryGroup.add(fin);
        aetherBox(0.026, 0.95, 0.022, aetherCyanMat, side * 1.18, AETHER_FLOOR + 1.0, pz + 0.072);
      }
    }

    // --- Ribbed pointed arches: one transverse brass arch per bay (two
    //     straight segments meeting at a boss) and longitudinal ridge ribs. --
    const aetherSpring = AETHER_FLOOR + 2.08;
    const aetherApex = aetherSpring + 1.07;
    const aetherArchSegment = (
      x1: number,
      y1: number,
      x2: number,
      y2: number,
      z: number,
      mat: THREE.Material = aetherBrassMat,
    ) => {
      const len = Math.hypot(x2 - x1, y2 - y1);
      const seg = new THREE.Mesh(new THREE.BoxGeometry(len, 0.055, 0.075), mat);
      seg.position.set((x1 + x2) / 2, (y1 + y2) / 2, z);
      seg.rotation.z = Math.atan2(y2 - y1, x2 - x1);
      seg.castShadow = castShadow;
      aetherSanctuaryGroup.add(seg);
    };
    for (const az of [0.46, -0.3, -1.0]) {
      for (const side of [-1, 1] as const) {
        aetherArchSegment(side * 1.18, aetherSpring, side * 0.5, aetherApex - 0.45, az);
        aetherArchSegment(side * 0.5, aetherApex - 0.45, 0, aetherApex, az);
      }
      const boss = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 4), aetherBrassMat);
      boss.position.set(0, aetherApex, az);
      aetherSanctuaryGroup.add(boss);
    }
    aetherBox(0.05, 0.05, 1.52, aetherBrassMat, 0, aetherApex + 0.03, -0.27);
    for (const side of [-1, 1] as const) {
      aetherBox(0.045, 0.045, 1.52, aetherBrassMat, side * 1.18, aetherSpring + 0.03, -0.27);
      aetherBox(0.04, 0.04, 1.52, aetherBrassDimMat, side * 0.5, aetherApex - 0.42, -0.27);
    }

    // --- Low brass gothic screens between the forward and middle pillars. -----
    for (const side of [-1, 1] as const) {
      for (const bz of [-0.02, 0.06, 0.14, 0.22]) {
        aetherBox(0.035, 0.78, 0.03, aetherBrassDimMat, side * 1.18, AETHER_FLOOR + 0.45, bz);
      }
      aetherBox(0.045, 0.04, 0.3, aetherBrassMat, side * 1.18, AETHER_FLOOR + 0.84, 0.1);
    }

    // --- The ring pool: a round stone rim, a brass torus lip and a glowing
    //     cyan disc at floor level. ------------------------------------------
    const aetherPoolZ = -0.32;
    const aetherPoolStep = new THREE.Mesh(
      new THREE.CylinderGeometry(0.8, 0.84, 0.06, 20),
      aetherStoneMat,
    );
    aetherPoolStep.position.set(0, AETHER_FLOOR + 0.03, aetherPoolZ);
    aetherPoolStep.receiveShadow = receiveShadow;
    aetherSanctuaryGroup.add(aetherPoolStep);
    const aetherBasin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.6, 0.67, 0.2, 20),
      aetherStoneDarkMat,
    );
    aetherBasin.position.set(0, AETHER_FLOOR + 0.165, aetherPoolZ);
    aetherBasin.castShadow = castShadow;
    aetherBasin.receiveShadow = receiveShadow;
    aetherSanctuaryGroup.add(aetherBasin);
    const aetherPoolDisc = new THREE.Mesh(new THREE.CircleGeometry(0.52, 24), aetherPoolMat);
    aetherPoolDisc.rotation.x = -Math.PI / 2;
    aetherPoolDisc.position.set(0, AETHER_FLOOR + 0.268, aetherPoolZ);
    aetherSanctuaryGroup.add(aetherPoolDisc);
    const aetherPoolRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.6, 0.055, 6, 22),
      aetherBrassMat,
    );
    aetherPoolRim.rotation.x = Math.PI / 2;
    aetherPoolRim.position.set(0, AETHER_FLOOR + 0.268, aetherPoolZ);
    aetherSanctuaryGroup.add(aetherPoolRim);

    // --- Lecterns: three stone stands with a brass desk, a cyan inlay and a
    //     floating holo panel above. Three tiny readout bars ride each panel. --
    const aetherLectern = (x: number, z: number) => {
      const g = new THREE.Group();
      g.position.set(x, AETHER_FLOOR, z);
      aetherSanctuaryGroup.add(g);
      aetherBox(0.46, 0.1, 0.32, aetherStoneDarkMat, 0, 0.05, 0, g);
      aetherBox(0.34, 0.72, 0.22, aetherStoneMat, 0, 0.46, 0, g);
      const desk = aetherBox(0.44, 0.06, 0.3, aetherBrassMat, 0, 0.86, 0, g);
      desk.rotation.x = -0.32;
      aetherBox(0.22, 0.46, 0.02, aetherBrassDimMat, 0, 0.46, 0.115, g);
      aetherBox(0.03, 0.36, 0.015, aetherCyanMat, 0, 0.46, 0.128, g);
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.3), aetherHoloMat);
      pane.position.set(0, 1.24, 0.03);
      pane.rotation.x = -0.26;
      g.add(pane);
      aetherBox(0.3, 0.02, 0.012, aetherCyanMat, -0.02, 1.29, 0.06, g);
      aetherBox(0.36, 0.018, 0.012, aetherCyanMat, 0, 1.22, 0.055, g);
    };
    aetherLectern(-0.88, 0.57);
    aetherLectern(0.88, 0.54);
    aetherLectern(1.0, -0.6);

    // --- The Aether core: a faceted cyan octahedron, a wire lattice, and three
    //     brass gyroscope rings, floating over the pool with a two-part beam. --
    const aetherCoreBaseY = AETHER_FLOOR + AETHER_CORE_HEIGHT;
    const aetherCore = new THREE.Group();
    aetherCore.position.set(0, aetherCoreBaseY, aetherPoolZ);
    aetherCore.scale.setScalar(1.14);
    aetherSanctuaryGroup.add(aetherCore);
    const aetherCoreMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), aetherCoreMat);
    aetherCoreMesh.scale.set(1, 1.28, 1);
    aetherCoreMesh.castShadow = castShadow;
    aetherCore.add(aetherCoreMesh);
    const aetherCoreLattice = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.59, 0),
      new THREE.MeshBasicMaterial({
        color: 0x7ff6ee,
        wireframe: true,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
      }),
    );
    aetherCoreLattice.scale.set(1, 0.8, 0.8);
    aetherCoreMesh.add(aetherCoreLattice);
    const aetherRingTilt: Array<[number, number, number]> = [
      [0.32, 0.2, 0],
      [1.25, 0.5, 0.4],
      [-1.05, 0.9, 0.15],
    ];
    const aetherGyroRings: THREE.Mesh[] = [];
    for (let i = 0; i < 3; i += 1) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.6 - i * 0.055, 0.034, 5, 22),
        aetherBrassMat,
      );
      ring.rotation.set(aetherRingTilt[i][0], aetherRingTilt[i][1], aetherRingTilt[i][2]);
      ring.castShadow = castShadow;
      aetherCore.add(ring);
      aetherGyroRings.push(ring);
    }
    const aetherBeamLower = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.22, 1.62, 8, 1, true),
      aetherBeamMat,
    );
    aetherBeamLower.position.set(0, AETHER_FLOOR + 0.27 + 0.81, aetherPoolZ);
    aetherSanctuaryGroup.add(aetherBeamLower);
    const aetherBeamUpper = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.07, 0.55, 6, 1, true),
      aetherBeamMat,
    );
    aetherBeamUpper.position.set(0, aetherApex - 0.275, aetherPoolZ);
    aetherSanctuaryGroup.add(aetherBeamUpper);

    // --- Candles on small brass stems, and four pale steam puffs around the
    //     pool. The flames gutter on the animate loop's reduced-motion clock. --
    const aetherCandleFlames: THREE.Mesh[] = [];
    const aetherCandle = (cx: number, cz: number) => {
      const g = new THREE.Group();
      g.position.set(cx, AETHER_FLOOR, cz);
      aetherSanctuaryGroup.add(g);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.05, 0.17, 6), aetherBrassDimMat);
      stem.position.y = 0.085;
      g.add(stem);
      const wax = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.026, 0.13, 6), aetherWaxMat);
      wax.position.y = 0.23;
      g.add(wax);
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.075, 5), aetherFlameMat);
      flame.position.y = 0.335;
      g.add(flame);
      aetherCandleFlames.push(flame);
    };
    aetherCandle(-0.42, 0.5);
    aetherCandle(0.42, 0.5);
    aetherCandle(-0.73, 0.16);
    aetherCandle(0.73, 0.16);
    for (const [sx, sy, sz, ss] of [
      [0.28, 0.85, 0.05, 0.2],
      [-0.34, 1.05, -0.12, 0.22],
      [0.06, 1.55, -0.2, 0.18],
      [-0.18, 0.72, 0.22, 0.16],
    ] as Array<[number, number, number, number]>) {
      const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(ss, 1), aetherSteamMat);
      puff.position.set(sx, sy, sz);
      puff.scale.y = 0.6;
      aetherSanctuaryGroup.add(puff);
    }

    // --- Flamen Aetheris: KEEPER SWAP POINT. The articulated councillor below
    //     holds the office — dark robes, gold trim, a deep hood — until the
    //     Blender-built aether_flamen.glb lands and is loaded into the named
    //     `aether_flamen_slot` exactly as chanceryScribeLoader / nocturneTapsterLoader
    //     do (remove fallback + label, push the model into staticPickables).
    const aetherFlamenSlot = new THREE.Group();
    aetherFlamenSlot.name = 'aether_flamen_slot';
    aetherFlamenSlot.position.set(AETHER_FLAMEN_OFFSET.x, AETHER_FLOOR, AETHER_FLAMEN_OFFSET.z);
    aetherFlamenSlot.rotation.y = 0.06;
    aetherSanctuaryGroup.add(aetherFlamenSlot);
    const aetherFlamenFallback = buildArticulatedHumanoid({
      archetype: 'councillor',
      cloakColor: 0x141824,
      armorColor: 0xc8a14f,
      weaponKind: 'none',
      crestStyle: 'none',
      hasHoloHalo: false,
      scale: 0.98,
      gender: 'male',
      castShadow,
      receiveShadow,
    });
    const aetherFlamenHood = new THREE.Mesh(
      new THREE.ConeGeometry(0.19 * 0.98, 0.39 * 0.98, 6, 1, true),
      aetherHoodMat,
    );
    aetherFlamenHood.position.set(0, 0.17 * 0.98, -0.035 * 0.98);
    aetherFlamenHood.rotation.x = -0.2;
    aetherFlamenHood.castShadow = castShadow;
    aetherFlamenFallback.parts.head.add(aetherFlamenHood);
    aetherFlamenSlot.add(aetherFlamenFallback.root);
    const aetherFlamenLabel = addStaticLabel(aetherFlamenSlot, 'FLAMEN AETHERIS', '#3EE8D2', 2.08, AETHER_FLAMEN_SUBTITLE, 0.62);
    const aetherFlamenCtrl = createActorAnimController(aetherFlamenFallback, {
      phaseOffset: 0.4,
    });
    aetherFlamenCtrl.update(0, 0, true);
    asylumActorControllers.push(aetherFlamenCtrl);
    staticRigs.push(aetherFlamenFallback);

    // District plate "SANCTUARIUM AETHERIS" + "The Aetherium · Faith & the Grid".
    addStaticLabel(aetherSanctuaryGroup, 'SANCTUARIUM AETHERIS', '#3EE8D2', 4.22, AETHER_SUBTITLE);

    addInkOutline(aetherSanctuaryGroup);

    // A single hardware-only cyan point light: software GL adds no light here.
    if (!isSoftwareGl) {
      const aetherLight = new THREE.PointLight(0x3ee8d2, 2.4, 6.4, 1.6);
      aetherLight.position.set(0, 2.1, -0.1);
      aetherSanctuaryGroup.add(aetherLight);
      ambientPulseLights.push({ light: aetherLight, base: 2.4, phase: 5.1, amount: 0.08, speed: 1.6 });
    }

    attachPickableTo(staticPickables, aetherSanctuaryGroup, 'entity_sanctuary_aetheris');
    attachPickableTo(staticPickables, aetherFlamenSlot, 'entity_flamen_aetheris');
    scene.add(aetherSanctuaryGroup);

    // The Blender-built Flamen Aetheris (W8-B, public/models/aether_flamen.glb)
    // swaps into the named slot once loaded: the procedural councillor and its
    // label are removed, the 222-mesh keeper takes the same pick target, and
    // `data-aether-flamen-loaded="1"` is only set on success (mirrors scribe).
    let aetherFlamenDisposed = false;
    const aetherFlamenLoader = new GLTFLoader();
    aetherFlamenLoader.load(
      '/models/aether_flamen.glb',
      (gltf) => {
        if (aetherFlamenDisposed) return;
        const flamenModel = gltf.scene;
        flamenModel.name = 'aether_flamen_glb';
        flamenModel.position.set(0, 0, 0);
        flamenModel.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            const mesh = child as THREE.Mesh;
            mesh.castShadow = castShadow;
            mesh.receiveShadow = receiveShadow;
            const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
            for (const mat of mats) {
              const standard = mat as THREE.MeshStandardMaterial;
              if (standard && 'envMapIntensity' in standard) standard.envMapIntensity = 0.9;
            }
          }
        });
        addInkOutline(flamenModel);
        flamenModel.traverse((child) => {
          child.userData.entityId = 'entity_flamen_aetheris';
        });
        aetherFlamenFallback.root.visible = false;
        const labelIndex = labelSprites.findIndex(
          (entry) => entry.sprite === aetherFlamenLabel,
        );
        if (labelIndex >= 0) labelSprites.splice(labelIndex, 1);
        aetherFlamenLabel.removeFromParent();
        staticPickables.push(flamenModel);
        if (runtimeRef.current) {
          runtimeRef.current.pickableObjects = [
            ...runtimeRef.current.staticPickables,
            ...(runtimeRef.current.dynamic?.pickables ?? []),
          ];
        }
        aetherFlamenSlot.add(flamenModel);
        // The close-up label rides the unscaled slot, never the GLB's own transform.
        addStaticLabel(aetherFlamenSlot, 'FLAMEN AETHERIS', '#3EE8D2', 2.14, AETHER_FLAMEN_SUBTITLE, 0.62);
        containerRef.current?.setAttribute('data-aether-flamen-loaded', '1');
        renderOnceRef.current?.();
      },
      undefined,
      () =>
        console.warn(
          'Flamen Aetheris GLB could not be loaded; the procedural keeper holds the lectern.',
        ),
    );

    // ==================== 7a7. THE MÄDCHEN YARD — VANGUARD & TRAINING YARD (W14) ====================
    // The yard sits in the south-east wedge between the Marble's court, the
    // arena wall and the eastern shore. It holds the house's elite: a
    // Blender-built Vanguard (madchen_vanguard.glb) and her drillmaster. The
    // story module reads the live dynasty.heirs[].madchen record — the yard
    // never invents a rank of its own.
    const madchenYardGroup = new THREE.Group();
    madchenYardGroup.name = 'madchen_yard';
    madchenYardGroup.position.set(MADCHEN_YARD_SITE.x, 0, MADCHEN_YARD_SITE.z);

    const madchenYardStoneMat = createSurfaceMat(0x37333f, 0.82, 0.12);
    const madchenYardMarbleMat = createSurfaceMat(0xc6bca8, 0.6, 0.18);
    const madchenYardCrimsonMat = createSurfaceMat(0x7c1f2c, 0.84, 0.08);
    const madchenYardGoldMat = createSurfaceMat(0xdab35e, 0.34, 0.82);
    const madchenYardSteelMat = createSurfaceMat(0xcfd5d8, 0.3, 0.8);
    const madchenYardWoodMat = createSurfaceMat(0x4a3526, 0.86, 0.06);
    const madchenYardHoloMat = new THREE.MeshBasicMaterial({
      color: 0x3ee8d2,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
    });

    const madchenYardBox = (
      w: number,
      h: number,
      d: number,
      mat: THREE.Material,
      x: number,
      y: number,
      z: number,
      parent: THREE.Object3D = madchenYardGroup,
    ) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      mesh.position.set(x, y, z);
      mesh.castShadow = castShadow;
      mesh.receiveShadow = receiveShadow;
      parent.add(mesh);
      return mesh;
    };

    const MADSCHEN_FLOOR_Y = 0.185;

    // Stepped basalt plinth, a pale marble drill floor and brass edges.
    madchenYardBox(2.0, 0.16, 1.5, madchenYardStoneMat, 0, 0.08, 0);
    const madchenYardFloor = madchenYardBox(1.84, 0.022, 1.34, madchenYardMarbleMat, 0, 0.171, 0);
    madchenYardBox(1.86, 0.02, 0.035, madchenYardGoldMat, 0, 0.186, 0.65);
    madchenYardBox(0.05, 0.022, 1.2, madchenYardGoldMat, -0.84, 0.185, -0.02);
    madchenYardBox(0.05, 0.022, 1.2, madchenYardGoldMat, 0.84, 0.185, -0.02);

    // Low rear basalt wall with brass cornice, twin crimson banners and sigils.
    madchenYardBox(1.88, 1.02, 0.08, madchenYardStoneMat, 0, 0.67, -0.63);
    madchenYardBox(1.94, 0.05, 0.12, madchenYardGoldMat, 0, 1.2, -0.63);
    madchenYardBox(1.9, 0.03, 0.1, madchenYardStoneMat, 0, 0.2, -0.63);
    for (const side of [-1, 1] as const) {
      madchenYardBox(0.08, 1.16, 0.1, madchenYardStoneMat, side * 0.93, 0.74, -0.61);
      madchenYardBox(0.11, 0.05, 0.13, madchenYardGoldMat, side * 0.93, 1.36, -0.61);
      madchenYardBox(0.2, 0.58, 0.025, madchenYardCrimsonMat, side * 0.55, 0.86, -0.575);
      madchenYardBox(0.22, 0.03, 0.035, madchenYardGoldMat, side * 0.55, 1.16, -0.575);
      madchenYardBox(0.035, 0.56, 0.03, madchenYardGoldMat, side * 0.55, 0.86, -0.556);
      const sigil = new THREE.Mesh(new THREE.OctahedronGeometry(0.05, 0), madchenYardHoloMat);
      sigil.position.set(side * 0.55, 0.86, -0.545);
      sigil.scale.set(1, 1.4, 0.35);
      madchenYardGroup.add(sigil);
    }

    // Floating cyan holo rings — the yard-mistress's roll made visible.
    const madchenHoloRings: THREE.Mesh[] = [];
    const madchenOuterRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.66, 0.026, 6, 36),
      madchenYardHoloMat,
    );
    madchenOuterRing.position.set(0, 2.22, -0.42);
    madchenYardGroup.add(madchenOuterRing);
    madchenHoloRings.push(madchenOuterRing);
    const madchenInnerRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.46, 0.012, 5, 28),
      madchenYardHoloMat,
    );
    madchenInnerRing.position.set(0, 2.22, -0.4);
    madchenYardGroup.add(madchenInnerRing);
    madchenHoloRings.push(madchenInnerRing);
    const madchenHoloCore = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.09, 0),
      madchenYardHoloMat,
    );
    madchenHoloCore.position.set(0, 2.22, -0.38);
    madchenYardGroup.add(madchenHoloCore);

    // Weapon rack against the back wall — three practice blades.
    for (const bx of [-0.23, 0.23] as const) {
      madchenYardBox(0.05, 0.98, 0.05, madchenYardWoodMat, 0.62 + bx, 0.49, -0.5);
    }
    for (const by of [0.34, 0.88] as const) {
      madchenYardBox(0.56, 0.05, 0.06, madchenYardWoodMat, 0.62, by, -0.5);
    }
    for (const sx of [-0.17, 0, 0.17] as const) {
      madchenYardBox(0.038, 0.6, 0.022, madchenYardSteelMat, 0.62 + sx, 0.61, -0.45);
      madchenYardBox(0.14, 0.032, 0.04, madchenYardGoldMat, 0.62 + sx, 0.93, -0.45);
      madchenYardBox(0.035, 0.1, 0.035, madchenYardWoodMat, 0.62 + sx, 1.0, -0.45);
      const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 5), madchenYardGoldMat);
      pommel.position.set(0.62 + sx, 1.08, -0.45);
      pommel.castShadow = castShadow;
      madchenYardGroup.add(pommel);
    }

    // Twin training pells — cloth torsos, steel helms, brass bucklers.
    for (const side of [-1, 1] as const) {
      const pell = new THREE.Group();
      pell.position.set(side * 0.8, 0.185, 0.37);
      madchenYardGroup.add(pell);
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.035, 0.05, 0.96, 8),
        madchenYardWoodMat,
      );
      post.position.y = 0.48;
      post.castShadow = castShadow;
      pell.add(post);
      madchenYardBox(0.52, 0.055, 0.055, madchenYardWoodMat, 0, 0.94, 0, pell);
      const torso = new THREE.Mesh(
        new THREE.CylinderGeometry(0.115, 0.165, 0.46, 9),
        madchenYardCrimsonMat,
      );
      torso.position.y = 0.79;
      torso.castShadow = castShadow;
      pell.add(torso);
      const helm = new THREE.Mesh(new THREE.SphereGeometry(0.125, 9, 7), madchenYardSteelMat);
      helm.position.y = 1.15;
      helm.scale.y = 1.08;
      helm.castShadow = castShadow;
      pell.add(helm);
      madchenYardBox(0.28, 0.035, 0.045, madchenYardGoldMat, 0, 1.14, 0.115, pell);
      const buckler = new THREE.Mesh(
        new THREE.CylinderGeometry(0.17, 0.17, 0.035, 14),
        madchenYardGoldMat,
      );
      buckler.rotation.x = Math.PI / 2;
      buckler.position.set(0, 0.79, 0.175);
      buckler.castShadow = castShadow;
      pell.add(buckler);
    }

    // Two crimson banner poles flank the drill floor.
    for (const side of [-1, 1] as const) {
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.022, 0.03, 2.2, 7),
        madchenYardWoodMat,
      );
      pole.position.set(side * 0.94, 1.24, -0.18);
      pole.castShadow = castShadow;
      madchenYardGroup.add(pole);
      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), madchenYardGoldMat);
      finial.position.set(side * 0.94, 2.37, -0.18);
      finial.castShadow = castShadow;
      madchenYardGroup.add(finial);
      madchenYardBox(0.2, 0.72, 0.025, madchenYardCrimsonMat, side * 0.82, 1.84, -0.15);
      madchenYardBox(0.22, 0.035, 0.035, madchenYardGoldMat, side * 0.82, 2.23, -0.15);
      madchenYardBox(0.035, 0.7, 0.03, madchenYardGoldMat, side * 0.82, 1.84, -0.132);
    }

    // District plate — close-up LOD only, never one of the six overview plates.
    addStaticLabel(
      madchenYardGroup,
      'THE MÄDCHEN · TRAINING YARD',
      '#F2C45A',
      4.24,
      'Ludus Mädchen · Vanguard of the House',
      0.76,
    );

    // The Vanguard: Blender-built madchen_vanguard.glb swaps into this slot.
    const madchenVanguardSlot = new THREE.Group();
    madchenVanguardSlot.name = 'madchen_vanguard_slot';
    madchenVanguardSlot.position.set(
      MADCHEN_VANGUARD_OFFSET.x,
      MADSCHEN_FLOOR_Y,
      MADCHEN_VANGUARD_OFFSET.z,
    );
    madchenVanguardSlot.rotation.y = -0.14;
    madchenYardGroup.add(madchenVanguardSlot);
    const madchenVanguardFallback = buildArticulatedHumanoid({
      archetype: 'heir',
      madchenEnrolled: true,
      gender: 'female',
      doctrineFocus: 'Martial',
      scale: 1.44,
      castShadow,
      receiveShadow,
    });
    madchenVanguardSlot.add(madchenVanguardFallback.root);
    const madchenVanguardLabel = addStaticLabel(
      madchenVanguardSlot,
      'MÄDCHEN VANGUARD',
      '#F2C45A',
      2.24,
      MADCHEN_VANGUARD_SUBTITLE,
      0.52,
    );
    const madchenVanguardCtrl = createActorAnimController(madchenVanguardFallback, {
      phaseOffset: 0.55,
    });
    madchenVanguardCtrl.update(0, 0, true);
    asylumActorControllers.push(madchenVanguardCtrl);
    staticRigs.push(madchenVanguardFallback);
    // This is a Mädchen: never let the generic high-res fallback turn her into
    // the male citizen model when the skinned Vanguard is chosen.
    madchenVanguardFallback.root.userData.highResModel = 'heir_female';
    madchenVanguardFallback.root.userData.heirWardrobeIndex = 6;

    // The drillmaster — a stock dynamic-style rig, grounded on the plinth.
    const madchenTrainerGroup = new THREE.Group();
    madchenTrainerGroup.name = 'madchen_drillmaster';
    madchenTrainerGroup.position.set(
      MADCHEN_DRILLMASTER_OFFSET.x,
      MADSCHEN_FLOOR_Y,
      MADCHEN_DRILLMASTER_OFFSET.z,
    );
    madchenTrainerGroup.rotation.y = 0.24;
    madchenYardGroup.add(madchenTrainerGroup);
    const madchenTrainerFallback = buildArticulatedHumanoid({
      archetype: 'councillor',
      gender: 'female',
      cloakColor: 0x1c1e28,
      armorColor: 0xd0a85a,
      weaponKind: 'halberd',
      crestStyle: 'none',
      hasHoloHalo: false,
      scale: 1.42,
      castShadow,
      receiveShadow,
    });
    madchenTrainerGroup.add(madchenTrainerFallback.root);
    addStaticLabel(
      madchenTrainerGroup,
      'DRILLMASTER VIBIA FEROX',
      '#3EE8D2',
      3.24,
      MADCHEN_DRILLMASTER_SUBTITLE,
      0.5,
    );
    const madchenTrainerCtrl = createActorAnimController(madchenTrainerFallback, {
      phaseOffset: 1.9,
    });
    madchenTrainerCtrl.update(0, 0, true);
    asylumActorControllers.push(madchenTrainerCtrl);
    staticRigs.push(madchenTrainerFallback);
    madchenTrainerFallback.root.userData.highResModel = 'heir_female';
    madchenTrainerFallback.root.userData.heirWardrobeIndex = 7;

    addInkOutline(madchenYardGroup);
    attachPickableTo(staticPickables, madchenYardGroup, 'entity_madchen_yard');
    attachPickableTo(staticPickables, madchenVanguardSlot, 'entity_madchen_vanguard');
    attachPickableTo(staticPickables, madchenTrainerGroup, 'entity_drillmaster_vibia');
    scene.add(madchenYardGroup);

    // The Mädchen Vanguard now uses the bespoke skinned heir_female high-res
    // cast through refreshLivingCast. Its loaded marker is set only after the
    // clone binds (data-madchen-vanguard-loaded), so the yard keeps its
    // procedural fallback until the Blender-authored daughter is ready.
    // The former static /models/madchen_vanguard.glb hand-off is superseded;
    // the file is retained as archival source, not loaded twice at run time.

    // ==================== 7a8. THE ATLANTIS JUNGEN — JUNGE UMBRA (W113) ====================
    // The Concilium Umbrae keeps no hall in the city yet; its first visible
    // agent holds a shadow post on the shore lane at the east flank of the
    // Atlantis Mädchen yard, watching the blade. The Blender-built jungen_umbra.glb
    // (public/models/jungen_umbra.glb, 1.72 m as exported, static/unrigged)
    // swaps into the named slot and replaces the procedural watcher.
    const jungenPostGroup = new THREE.Group();
    jungenPostGroup.name = 'jungen_umbra_post';
    jungenPostGroup.position.set(JUNGEN_UMBRA_SITE.x, 0, JUNGEN_UMBRA_SITE.z);

    const jungenBasaltMat = createSurfaceMat(0x10121d, 0.9, 0.06);
    const jungenThreadMat = new THREE.MeshBasicMaterial({ color: 0x5c3a72 });
    const jungenThreadDarkMat = createSurfaceMat(0x4a2c5e, 0.82, 0.08);

    // Low basalt watch-post dais (0.84 × 0.7 m clears the 0.751 × 0.652 m
    // figure footprint): a shadow-violet thread inlay and a wound spool.
    const jungenDais = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.1, 0.7), jungenBasaltMat);
    jungenDais.position.y = 0.05;
    jungenDais.castShadow = castShadow;
    jungenDais.receiveShadow = receiveShadow;
    jungenPostGroup.add(jungenDais);
    const jungenThreadInlay = new THREE.Mesh(
      new THREE.BoxGeometry(0.58, 0.014, 0.026),
      jungenThreadMat,
    );
    jungenThreadInlay.position.set(0, 0.106, 0.26);
    jungenPostGroup.add(jungenThreadInlay);
    const jungenSpoolCore = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024, 0.024, 0.1, 8),
      jungenThreadDarkMat,
    );
    jungenSpoolCore.position.set(-0.3, 0.152, -0.24);
    jungenSpoolCore.castShadow = castShadow;
    jungenPostGroup.add(jungenSpoolCore);
    for (const flangeY of [0.104, 0.2] as const) {
      const flange = new THREE.Mesh(
        new THREE.CylinderGeometry(0.052, 0.052, 0.012, 10),
        jungenThreadMat,
      );
      flange.position.set(-0.3, flangeY, -0.24);
      jungenPostGroup.add(flange);
    }
    // Wave 116 — the thread seal replaces the old octahedron sigil: the same
    // closed eye / needle / knot glyph as the panel and the Zersetzung overlay,
    // painted onto a canvas with drawThreadGlyph (thread-violet, cyan knot) and
    // hung above the dais corner facing the camera. No new geometry.
    const jungenSigilCanvas = document.createElement('canvas');
    jungenSigilCanvas.width = 384;
    jungenSigilCanvas.height = 160;
    const jungenSigilCtx = jungenSigilCanvas.getContext('2d');
    if (jungenSigilCtx) {
      drawThreadGlyph(jungenSigilCtx, 384, 160, { thread: '#5c3a72', knot: '#22ccb8' });
    }
    const jungenSigilTexture = new THREE.CanvasTexture(jungenSigilCanvas);
    jungenSigilTexture.colorSpace = THREE.SRGBColorSpace;
    jungenSigilTexture.minFilter = THREE.LinearFilter;
    const jungenSigilMaterial = new THREE.SpriteMaterial({
      map: jungenSigilTexture,
      transparent: true,
      depthWrite: false,
    });
    const jungenSigil = new THREE.Sprite(jungenSigilMaterial);
    jungenSigil.name = 'jungen_thread_sigil';
    jungenSigil.position.set(0.32, 0.36, -0.26);
    jungenSigil.scale.set(0.24, 0.1, 1);
    jungenPostGroup.add(jungenSigil);
    staticTextures.push(jungenSigilTexture);
    staticSpriteMats.push(jungenSigilMaterial);

    // The Junge: the Blender-built jungen_umbra.glb swaps into this slot.
    const jungenUmbraSlot = new THREE.Group();
    jungenUmbraSlot.name = 'jungen_umbra_slot';
    jungenUmbraSlot.position.set(0, 0.1, 0);
    jungenUmbraSlot.rotation.y = -1.18;
    jungenPostGroup.add(jungenUmbraSlot);
    const jungenUmbraFallback = buildArticulatedHumanoid({
      archetype: 'councillor',
      gender: 'male',
      cloakColor: 0x14131c,
      armorColor: 0x5c3a72,
      weaponKind: 'none',
      crestStyle: 'none',
      hasHoloHalo: false,
      scale: 1.34,
      castShadow,
      receiveShadow,
    });
    jungenUmbraSlot.add(jungenUmbraFallback.root);
    const jungenUmbraLabel = addStaticLabel(
      jungenUmbraSlot,
      'JUNGE UMBRA',
      JUNGEN_UMBRA_LABEL_COLOR,
      2.14,
      JUNGEN_UMBRA_SUBTITLE,
      0.5,
    );
    const jungenUmbraCtrl = createActorAnimController(jungenUmbraFallback, {
      phaseOffset: 2.35,
    });
    jungenUmbraCtrl.update(0, 0, true);
    asylumActorControllers.push(jungenUmbraCtrl);
    staticRigs.push(jungenUmbraFallback);

    addInkOutline(jungenPostGroup);
    attachPickableTo(staticPickables, jungenPostGroup, 'entity_jungen_umbra');
    scene.add(jungenPostGroup);

    // The Blender-built Junge Umbra (W111/W113, public/models/jungen_umbra.glb)
    // swaps into the named slot once loaded: the procedural watcher and its
    // label are removed, the 196-mesh Junge takes the same pick target, the
    // close-up label is re-added on the unscaled slot (as Flamen does), and
    // `data-jungen-umbra-loaded="1"` is only set on success (mirrors Flamen).
    let jungenUmbraDisposed = false;
    const jungenUmbraLoader = new GLTFLoader();
    jungenUmbraLoader.load(
      JUNGEN_UMBRA_MODEL_URL,
      (gltf) => {
        if (jungenUmbraDisposed) return;
        const jungeModel = gltf.scene;
        jungeModel.name = 'jungen_umbra_glb';
        jungeModel.position.set(0, 0, 0);
        jungeModel.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            const mesh = child as THREE.Mesh;
            mesh.castShadow = castShadow;
            mesh.receiveShadow = receiveShadow;
            const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
            for (const mat of mats) {
              const standard = mat as THREE.MeshStandardMaterial;
              if (standard && 'envMapIntensity' in standard) standard.envMapIntensity = 0.9;
            }
          }
        });
        addInkOutline(jungeModel);
        jungeModel.traverse((child) => {
          child.userData.entityId = 'entity_jungen_umbra';
        });
        jungenUmbraFallback.root.visible = false;
        const labelIndex = labelSprites.findIndex(
          (entry) => entry.sprite === jungenUmbraLabel,
        );
        if (labelIndex >= 0) labelSprites.splice(labelIndex, 1);
        jungenUmbraLabel.removeFromParent();
        jungenUmbraSlot.add(jungeModel);
        // The close-up label rides the unscaled slot, never the GLB's own transform.
        addStaticLabel(jungenUmbraSlot, 'JUNGE UMBRA', JUNGEN_UMBRA_LABEL_COLOR, 2.14, JUNGEN_UMBRA_SUBTITLE, 0.5);
        staticPickables.push(jungeModel);
        if (runtimeRef.current) {
          runtimeRef.current.pickableObjects = [
            ...runtimeRef.current.staticPickables,
            ...(runtimeRef.current.dynamic?.pickables ?? []),
          ];
        }
        container.setAttribute('data-jungen-umbra-loaded', '1');
        renderOnceRef.current?.();
      },
      undefined,
      () =>
        console.warn(
          'Junge Umbra GLB could not be loaded; the procedural watcher holds the post.',
        ),
    );

    // ==================== 8. COMBAT VFX MANAGER & DYNAMIC ACTORS LAYER ====================
    const vfxManager = new CombatVfxManager(scene, { maxActive: 64 });
    const dynamicRoot = new THREE.Group();
    dynamicRoot.name = 'dynamic_actors_layer';
    scene.add(dynamicRoot);

    const arenaDuelSim = new ArenaDuelSimulator();
    const npcCrowd = new NpcCrowdController(7, RENDERED_HEIRS_LIMIT);

    const runtime: SceneRuntimeState = {
      scene,
      isSoftwareGl,
      vfxManager,
      dynamicRoot,
      staticPickables,
      pickableObjects: [...staticPickables],
      actorRigById,
      dynamic: null,
      builtKey: '',
      arenaDuelSim,
      sovereignDefeatTimer: 0,
      marbleShrouds,
    };
    runtimeRef.current = runtime;

    // ==================== 8b. EXAMINATOR-III (BLENDER CHARACTER GLB) ====================
    const examinatorLoader = new GLTFLoader();
    examinatorLoader.load(
      '/models/examinator_iii.glb',
      (gltf) => {
        if (civicQuarterDisposed) return;
        const examiner = gltf.scene;
        examiner.name = 'examinator_iii_glb';
        examiner.position.set(VETTING_AGENT_POS[0], 0.02, VETTING_AGENT_POS[1]);
        examiner.rotation.y = Math.atan2(
          0 - VETTING_AGENT_POS[0],
          1.8 - VETTING_AGENT_POS[1],
        );
        examiner.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            const mesh = child as THREE.Mesh;
            mesh.castShadow = castShadow;
            mesh.receiveShadow = receiveShadow;
            const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
            for (const mat of mats) {
              const standard = mat as THREE.MeshStandardMaterial;
              if (standard && 'envMapIntensity' in standard) {
                standard.envMapIntensity = 0.9;
              }
            }
          }
        });
        addInkOutline(examiner);
        const audienceHalo = new THREE.Mesh(
          new THREE.TorusGeometry(0.62, 0.024, isSoftwareGl ? 4 : 6, isSoftwareGl ? 16 : 40),
          new THREE.MeshBasicMaterial({
            color: 0x3ee8d2,
            transparent: true,
            opacity: 0.8,
            depthWrite: false,
          }),
        );
        audienceHalo.rotation.x = Math.PI / 2;
        audienceHalo.position.y = 0.035;
        examiner.add(audienceHalo);
        addStaticLabel(
          examiner,
          campaignRef.current.vetting.vettingAgentName || 'Examinator-III',
          '#3EE8D2',
          2.62,
          'Vetting Agent · Trial of Spirit',
        );
        attachPickableTo(staticPickables, examiner, 'entity_examinator');
        if (runtimeRef.current) {
          runtimeRef.current.pickableObjects = [
            ...staticPickables,
            ...(runtimeRef.current.dynamic?.pickables ?? []),
          ];
        }
        scene.add(examiner);
        examinatorModel = examiner;
        inkDynamicRoots.push(examiner);
        if (inkOutlineLod) {
          inkOutlineLod.addLines(
            collectInkOutlineLines(examiner, { skipInvisible: false }).lines,
          );
        }
        renderOnceRef.current?.();
      },
      undefined,
      () => {
        console.warn('Examinator-III GLB could not be loaded; the trial bubble still works.');
      },
    );

    const loadStaticCharacterGlb = (
      url: string,
      name: string,
      pos: [number, number],
      entityId: string,
      labelTitle: string,
      labelSub: string,
      colorHex: string,
      rotationY: number,
      labelY: number,
      onLoaded?: () => void,
      hologram = false,
    ) => {
      const loader = new GLTFLoader();
      loader.load(
        url,
        (gltf) => {
          if (civicQuarterDisposed) return;
          const model = gltf.scene;
          model.name = name;
          model.position.set(pos[0], 0.02, pos[1]);
          model.rotation.y = rotationY;
          model.traverse((child) => {
            if ((child as THREE.Mesh).isMesh) {
              const mesh = child as THREE.Mesh;
              mesh.castShadow = castShadow;
              mesh.receiveShadow = receiveShadow;
              const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
              for (const mat of mats) {
                const standard = mat as THREE.MeshStandardMaterial;
                if (standard && 'envMapIntensity' in standard) standard.envMapIntensity = 0.9;
              }
            }
          });
          if (hologram) {
            // A civic projection: no weight, no shadow, a translucent teal ghost.
            model.userData.highResHologram = true;
            model.traverse((child) => {
              if (!(child as THREE.Mesh).isMesh) return;
              const mesh = child as THREE.Mesh;
              mesh.castShadow = false;
              mesh.receiveShadow = false;
              const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
              for (const mat of mats) {
                const lit = mat as THREE.MeshStandardMaterial;
                if (lit && 'emissive' in lit) {
                  lit.transparent = true;
                  lit.opacity = 0.58;
                  lit.depthWrite = false;
                  lit.emissive = new THREE.Color('#2BB8C4');
                  lit.emissiveIntensity = 0.55;
                  lit.needsUpdate = true;
                }
              }
            });
          }
          addInkOutline(model);
          addStaticLabel(model, labelTitle, colorHex, labelY, labelSub);
          attachPickableTo(staticPickables, model, entityId);
          if (runtimeRef.current) {
            runtimeRef.current.pickableObjects = [
              ...staticPickables,
              ...(runtimeRef.current.dynamic?.pickables ?? []),
            ];
          }
          scene.add(model);
          onLoaded?.();
          renderOnceRef.current?.();
        },
        undefined,
        () => console.warn(`${name} GLB could not be loaded; keeping the procedural cast.`),
      );
    };

    // Swap in the Blender Markus once loaded; his articulated placeholder
    // already holds the spot, so the city never goes empty if this is blocked.
    loadStaticCharacterGlb(
      '/models/markus_vellus.glb',
      'markus_vellus_glb',
      [2.2, -2.0],
      'entity_markus',
      'Chancellor Markus Vellus',
      'Shadow Chancellor · Hologram · Untouchable',
      '#C89B54',
      -0.5,
      2.46,
      () => {
        markusModelLoaded = true;
        rebuildDynamicRef.current?.(campaignRef.current, officeTitleRef.current);
      },
      true,
    );
    loadStaticCharacterGlb(
      '/models/civic_citizen.glb',
      'civic_citizen_glb',
      [4.05, 5.72],
      'entity_veteran_citizen',
      'Veteran Citizen',
      'Civic Quarter · Neighbour',
      '#D4A44A',
      -2.34,
      2.22,
    );

    // Pre-allocated scratch vector (zero per-frame allocations)
    const scratchFollowTarget = new THREE.Vector3();
    const labelScratch = new THREE.Vector3();
    let simElapsed = 0;

    // ---------------------------------------------------------------------
    // Wave 118 Lane B — the citadel stage. One landed deed, played once in
    // the world the player already walks: the camera travels to the site,
    // the actors take their places, the beat lands, the camera is restored
    // exactly. The clock is the sim clock (seconds); seat-09's mission audio
    // rides the same 2670 ms window. No remount, no second canvas, no cut.
    // ---------------------------------------------------------------------
    let stageRuntime: CitadelStageRuntime | null = null;
    let lastStageNonce = 0;
    let stageLastQa: StageQaState | null = null;
    let stagePhaseEmit: StagePhase | null = null;
    const stageTmpColor = new THREE.Color();
    const readWorldStageQa = () => stageLastQa;
    const STAGE_QA_WINDOW = window as unknown as { __lexWorldStageQa?: () => unknown };
    STAGE_QA_WINDOW.__lexWorldStageQa = readWorldStageQa;

    const emitStage = (phase: StagePhase, request: StageRequest, beats: string) => {
      container.setAttribute('data-world-stage-phase', phase);
      container.setAttribute('data-world-stage-school', request.school);
      container.setAttribute('data-world-stage-method', request.method);
      container.setAttribute('data-world-stage-target', request.targetId);
      container.setAttribute('data-world-stage-target-name', request.targetName);
      container.setAttribute('data-world-stage-victim-kind', request.victimKind);
      if (request.species) container.setAttribute('data-world-stage-victim-species', request.species);
      else container.removeAttribute('data-world-stage-victim-species');
      container.setAttribute('data-mission-audio-beats', beats);
      setStageUi({ phase, request, beats });
    };

    // Snapshot every light the stage touches — read live, never a constant
    // (citadelStageSpec.ts:275-296: holoPoint first, then ambientPulseLights).
    const captureStageLighting = (): CitadelStageLightingSnapshot => ({
      exposure: renderer.toneMappingExposure,
      sunIntensity: sunLight.intensity,
      hemisphereIntensity: hemiLight.intensity,
      fogDensity: scene.fog instanceof THREE.FogExp2 ? scene.fog.density : 0.012,
      fogColorHex: scene.fog instanceof THREE.FogExp2 ? '#' + scene.fog.color.getHexString() : '#0b1220',
      backgroundColorHex: scene.background instanceof THREE.Color ? '#' + scene.background.getHexString() : '#0b1220',
      environmentIntensity: scene.environmentIntensity ?? 0.5,
      pointLightIntensities: [holoPoint ? holoPoint.intensity : 0, ...ambientPulseLights.map((p) => p.light.intensity)],
    });

    // k is the dim mix (0 = the saved world, 1 = the school's held light).
    const writeStageLighting = (saved: CitadelStageLightingSnapshot, dim: CitadelStageLightingSnapshot, k: number) => {
      const mix = (a: number, b: number) => a + (b - a) * k;
      renderer.toneMappingExposure = mix(saved.exposure, dim.exposure);
      sunLight.intensity = mix(saved.sunIntensity, dim.sunIntensity);
      hemiLight.intensity = mix(saved.hemisphereIntensity, dim.hemisphereIntensity);
      scene.environmentIntensity = mix(saved.environmentIntensity, dim.environmentIntensity);
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.density = mix(saved.fogDensity, dim.fogDensity);
        scene.fog.color.set(saved.fogColorHex).lerp(stageTmpColor.set(dim.fogColorHex), k);
      }
      if (scene.background instanceof THREE.Color) {
        scene.background.set(saved.backgroundColorHex).lerp(stageTmpColor.set(dim.backgroundColorHex), k);
      }
      const lights: Array<THREE.PointLight | null> = [holoPoint, ...ambientPulseLights.map((p) => p.light)];
      for (let i = 0; i < lights.length; i += 1) {
        const light = lights[i];
        if (!light) continue;
        const a = saved.pointLightIntensities[i] ?? light.intensity;
        const b = dim.pointLightIntensities[i] ?? a;
        light.intensity = mix(a, b);
      }
    };

    // The victim actor: citizen / heir / spouse / slave by campaign id. A pet
    // or beast, or a slave the yard does not seat, gets a stage-built actor in
    // buildStageVictimFixture (Wave 197). A target the cast does not render
    // (the psychiatrist) is still framed by the camera alone.
    const resolveStageSlot = (dyn: DynamicSceneState, request: StageRequest): DynamicActorSlot | null => {
      if (request.victimKind === 'pet' || request.victimKind === 'beast') return null;
      const id = request.targetId;
      if (id === 'spouse' || id === campaignRef.current.dynasty.spouseAgentId) return dyn.spouseSlot;
      return (
        dyn.heirSlots.find((slot) => slot.memberId === id) ??
        dyn.citizenSlots.find((slot) => slot.memberId === id) ??
        dyn.slaveSlots.find((slot) => slot.memberId === id) ??
        null
      );
    };

    // Wave 197 — a victim the standing cast does not seat gets a temporary
    // actor for this one stage: a beast of its own species (the silhouette,
    // the 0.55 m framing), the household hound for a pet, or a slave/prisoner
    // in a citizen's body at the slave's scale and sex. Removed on restore.
    const buildStageVictimFixture = (request: StageRequest): DynamicActorSlot | null => {
      if (request.victimKind === 'pet' || request.victimKind === 'beast') {
        const archetype = request.victimKind === 'pet' ? 'household_hound' : beastArchetypeForSpecies(request.species);
        const rig = buildArticulatedBeast({ archetype, castShadow: true, receiveShadow: true });
        const ctrl = createActorAnimController(rig, { phaseOffset: 0.35 });
        dynamicRoot.add(rig.root);
        return { rig, ctrl, memberId: request.targetId, stageFixture: true, stageArchetype: archetype };
      }
      if (request.victimKind === 'slave') {
        const slave = campaignRef.current.slaves.find((s) => s.id === request.targetId);
        const rig = buildArticulatedHumanoid({
          archetype: 'citizen',
          gender: slave?.gender ?? 'male',
          scale: 0.94,
          castShadow: true,
          receiveShadow: true,
        });
        const ctrl = createActorAnimController(rig, { phaseOffset: 0.35 });
        dynamicRoot.add(rig.root);
        return { rig, ctrl, memberId: request.targetId, stageFixture: true, stageArchetype: 'slave' };
      }
      return null;
    };

    const finishCitadelStage = () => {
      const stage = stageRuntime;
      if (!stage) return;
      const from = stage.plan.from;
      camera.position.set(from.position[0], from.position[1], from.position[2]);
      controls.target.set(from.target[0], from.target[1], from.target[2]);
      camera.fov = from.fovDeg;
      camera.updateProjectionMatrix();
      controls.enabled = true;
      controls.update();
      writeStageLighting(stage.savedLighting, stage.dimLighting, 0);
      if (stage.attacker && stage.attackerHome) {
        stage.attacker.rig.root.position.set(stage.attackerHome.x, stage.attackerHome.y, stage.attackerHome.z);
        stage.attacker.rig.root.rotation.y = stage.attackerHome.yaw;
        stage.attacker.wasAttacking = false;
        stage.attacker.ctrl.setState('idle');
      }
      if (stage.victim) {
        stage.victim.wasAttacking = false;
        // A lethal rung leaves the victim's own controller in defeat until the
        // resumed crowd takes them back; lighter deeds simply stand down.
        if (stage.request.depth >= 3) stage.victim.ctrl.setState('defeat', { duration: 1 });
        else stage.victim.ctrl.setState('idle');
      }
      // Wave 197 — the stage-built victim actor is not cast: take it out of
      // the dynamic arrays and dispose it before the stage restores.
      if (stage.victimFixture) {
        const liveDyn = runtimeRef.current?.dynamic;
        if (liveDyn && liveDyn.rigs.includes(stage.victimFixture.rig)) {
          const rigIndex = liveDyn.rigs.indexOf(stage.victimFixture.rig);
          if (rigIndex >= 0) liveDyn.rigs.splice(rigIndex, 1);
          const ctrlIndex = liveDyn.allControllers.indexOf(stage.victimFixture.ctrl);
          if (ctrlIndex >= 0) liveDyn.allControllers.splice(ctrlIndex, 1);
          dynamicRoot.remove(stage.victimFixture.rig.root);
          stage.victimFixture.rig.dispose();
        }
      }
      container.removeAttribute('data-world-stage-victim-actor');
      stageRuntime = null;
      stageActiveRef.current = false;
      stageSkipRef.current = null;
      container.setAttribute('data-world-stage-phase', 'restored');
      setStageUi({ phase: 'restored', request: stage.request, beats: stage.plan.beatNames });
      // Flush a structural rebuild that landed while the stage owned the cast.
      const runtimeNow = runtimeRef.current;
      if (runtimeNow && runtimeNow.builtKey !== structuralKeyRef.current) {
        rebuildDynamicRef.current?.(campaignRef.current, officeTitleRef.current);
        renderOnceRef.current?.();
      }
    };

    const advanceCitadelStage = () => {
      const stage = stageRuntime;
      if (!stage) return;
      const elapsedMs = (simElapsed - stage.startedSim) * 1000;
      const frame = stageFrameFor(stage.request, stage.plan.framing, stage.plan.from, elapsedMs);
      stage.phase = frame.phase;
      stage.timeScale = frame.timeScale;
      // The stage owns the camera while it runs (OrbitControls is paused).
      camera.position.set(frame.position[0], frame.position[1], frame.position[2]);
      controls.target.set(frame.target[0], frame.target[1], frame.target[2]);
      if (camera.fov !== frame.fovDeg) {
        camera.fov = frame.fovDeg;
        camera.updateProjectionMatrix();
      }
      const k = frame.phase === 'travel' ? frame.phaseProgress : frame.phase === 'restore' ? 1 - frame.phaseProgress : 1;
      writeStageLighting(stage.savedLighting, stage.dimLighting, k);
      // Mission audio on the same beat clock: each cue fires the frame the
      // sim clock reaches it, with atMs 0 — never the beat time twice.
      const cues = stage.plan.audio;
      while (stage.cueIndex < cues.length && cues[stage.cueIndex].atMs <= elapsedMs) {
        const cue = cues[stage.cueIndex];
        stage.cueIndex += 1;
        try {
          playMissionCue(cue.cue, { volume: cue.volume, atMs: 0 });
        } catch {
          // Audio never stalls the stage.
        }
      }
      // The contact beat: the attacker swings, the victim takes it.
      if (frame.impactFired && !stage.impactFired) {
        stage.impactFired = true;
        if (stage.request.success) {
          if (stage.attacker) {
            stage.attacker.ctrl.setState('attack', {
              variant: stage.request.depth >= 3 ? 'cleave' : 'slash',
              duration: 0.9,
              forceRestart: true,
            });
          }
          if (stage.victim) {
            stage.victim.ctrl.setState('hit', { forceRestart: true, duration: 0.55 });
          }
        }
      }
      // A lethal rung settles into the controller's own defeat pose mid-hold.
      if (!stage.settleFired && elapsedMs >= STAGE_IMPACT_MS + 320 && stage.request.depth >= 3 && stage.victim) {
        stage.settleFired = true;
        stage.victim.ctrl.setState('defeat', { duration: 1 });
      }
      if (frame.phase !== stagePhaseEmit) {
        stagePhaseEmit = frame.phase;
        container.setAttribute('data-world-stage-phase', frame.phase);
        setStageUi({ phase: frame.phase, request: stage.request, beats: stage.plan.beatNames });
      }
      stageLastQa = stageQaState(frame, stage.targetPos);
      if (frame.phase === 'restored') finishCitadelStage();
    };

    const skipCitadelStage = () => {
      const stage = stageRuntime;
      if (!stage) return;
      stage.impactFired = true;
      stage.settleFired = true;
      stage.cueIndex = stage.plan.audio.length;
      stage.startedSim = simElapsed - (STAGE_CLOCK_MS + 16) / 1000;
      advanceCitadelStage();
    };

    const beginCitadelStage = (dyn: DynamicSceneState, request: StageRequest) => {
      const from: StageSavedCamera = {
        position: [camera.position.x, camera.position.y, camera.position.z],
        target: [controls.target.x, controls.target.y, controls.target.z],
        fovDeg: camera.fov,
      };
      const plan = stageBeats(request, { from });
      const savedLighting = captureStageLighting();
      const dimLighting = stageLightingAt(savedLighting, request.school, true);
      const anchor = plan.framing.establish.target;
      const targetPos: CitadelStageVec3 = [anchor[0], 0, anchor[2]];
      // The attacker stands beyond the victim from the establishing camera,
      // facing back at them, so the push-in keeps both in the frame.
      const camPos = plan.framing.establish.position;
      let ax = targetPos[0] - camPos[0];
      let az = targetPos[2] - camPos[2];
      const span = Math.hypot(ax, az) || 1;
      ax /= span;
      az /= span;
      const attackerX = targetPos[0] + ax * 1.25;
      const attackerZ = targetPos[2] + az * 1.25;
      const attackerYaw = Math.atan2(targetPos[0] - attackerX, targetPos[2] - attackerZ);
      const victimYaw = Math.atan2(attackerX - targetPos[0], attackerZ - targetPos[2]);
      const attacker = dyn.heirSlots.find((slot) => slot.memberId === request.actorId) ?? null;
      const foundVictim = resolveStageSlot(dyn, request);
      let victim = foundVictim && foundVictim !== attacker ? foundVictim : null;
      // Wave 197 — no seated actor for this victim: build the stage-only one.
      let victimFixture: DynamicActorSlot | null = null;
      if (!victim) {
        victimFixture = buildStageVictimFixture(request);
        if (victimFixture) {
          victim = victimFixture;
          dyn.rigs.push(victimFixture.rig);
          dyn.allControllers.push(victimFixture.ctrl);
        }
      }
      container.setAttribute(
        'data-world-stage-victim-actor',
        victim ? (victim.stageFixture ? victim.stageArchetype ?? 'fixture' : 'cast') : 'none',
      );
      const attackerY = attacker ? attacker.rig.root.position.y : 0;
      const attackerHome = attacker
        ? {
            x: attacker.rig.root.position.x,
            y: attacker.rig.root.position.y,
            z: attacker.rig.root.position.z,
            yaw: attacker.rig.root.rotation.y,
          }
        : null;
      if (attacker) {
        attacker.wasAttacking = false;
        attacker.rig.root.position.set(attackerX, attackerY, attackerZ);
        attacker.rig.root.rotation.y = attackerYaw;
        attacker.ctrl.setState('idle', { forceRestart: true });
      }
      if (victim) {
        victim.wasAttacking = false;
        victim.rig.root.position.set(targetPos[0], victim.rig.root.position.y, targetPos[2]);
        victim.rig.root.rotation.y = victimYaw;
        victim.ctrl.setState('idle', { forceRestart: true });
      }
      // The player stands still for the tableau: keys, route and target clear.
      pressedKeysRef.current.clear();
      heroPosRef.current.targetX = null;
      heroPosRef.current.targetZ = null;
      heroPosRef.current.path = [];
      controls.enabled = false;
      stageRuntime = {
        plan,
        request,
        savedLighting,
        dimLighting,
        startedSim: simElapsed,
        phase: 'travel',
        cueIndex: 0,
        impactFired: false,
        settleFired: false,
        attacker,
        victim,
        attackerHome,
        targetPos,
        timeScale: 1,
        victimFixture,
      };
      stageActiveRef.current = true;
      stageLastQa = null;
      stagePhaseEmit = 'travel';
      stageSkipRef.current = skipCitadelStage;
      emitStage('travel', request, plan.beatNames);
      onStageRequestHandledRef.current?.();
    };

    // Label-legibility QA: an on-demand, read-only probe (never called from the
    // render loop) that projects the live district sprites through the current
    // camera and reports per-label pixel geometry plus pairwise card overlaps.
    // The E2E test tests/e2e/world-label-legibility.mjs consumes it via
    // window.__lexWorldLabelQa().
    const LABEL_SAFE_AREA_X = 0.93;
    const LABEL_SAFE_AREA_Y = 0.88;
    type WorldLabelQaDistrict = {
      title: string;
      titleText: string;
      titleFontPx: number;
      subText: string;
      subFontPx: number;
      visible: boolean;
      inSafeArea: boolean;
      distance: number;
      lodScale: number;
      spriteWorld: { width: number; height: number };
      world: { x: number; y: number; z: number };
      ndc: { x: number; y: number };
      centerPx: { x: number; y: number };
      sizePx: { width: number; height: number };
      rectPx: { left: number; right: number; top: number; bottom: number };
      titleEmPx: number;
      cardHeightPx: number;
    };
    const collectWorldLabelQa = () => {
      camera.updateMatrixWorld();
      const canvas = renderer.domElement;
      const cw = canvas.clientWidth || width;
      const ch = canvas.clientHeight || height;
      const rect = canvas.getBoundingClientRect();
      const tanHalfFov = Math.tan((camera.fov * Math.PI) / 360);
      const qaWorld = new THREE.Vector3();
      const qaView = new THREE.Vector3();
      const districts: WorldLabelQaDistrict[] = [];
      // W2-LORE-91-01: venue plates get the same projected card rect as the six
      // district plates so a close-up can prove they do not stack on each other
      // (the animate loop keeps the nearest venue card and withdraws a venue
      // card that would collide with a kept card; 'other' cards are withdrawn
      // when they collide with any kept card).
      const venueLabels: Array<{
        title: string;
        visible: boolean;
        onScreen: boolean;
        distance: number;
        centerPx: { x: number; y: number };
        sizePx: { width: number; height: number };
        rectPx: { left: number; right: number; top: number; bottom: number };
      }> = [];
      // W2-LORE-91-01: 'other' cards get a rect too, so a close-up can prove
      // no character plate sits on the Acta's bronze reading face.
      const otherLabels: Array<{
        title: string;
        visible: boolean;
        onScreen: boolean;
        rectPx: { left: number; right: number; top: number; bottom: number };
      }> = [];
      let venueCount = 0;
      let otherCount = 0;
      let visibleVenueCount = 0;
      let visibleOtherCount = 0;
      for (const label of labelSprites) {
        const sprite = label.sprite;
        if (!sprite.parent) continue;
        if (label.kind === 'venue') {
          venueCount += 1;
          if (sprite.visible) visibleVenueCount += 1;
          sprite.getWorldPosition(qaWorld);
          const venueDistance = camera.position.distanceTo(qaWorld);
          qaView.copy(qaWorld).applyMatrix4(camera.matrixWorldInverse);
          const venueViewZ = -qaView.z; // negative = behind the camera
          const venueDepth = Math.max(0.001, venueViewZ);
          const venuePxPerWorld = ch / (2 * tanHalfFov * venueDepth);
          qaWorld.project(camera);
          const venueCenterX = (qaWorld.x * 0.5 + 0.5) * cw;
          const venueCenterY = (1 - (qaWorld.y * 0.5 + 0.5)) * ch;
          const venueWidthPx = sprite.scale.x * venuePxPerWorld;
          const venueHeightPx = sprite.scale.y * venuePxPerWorld;
          const venueRect = {
            left: venueCenterX - venueWidthPx / 2,
            right: venueCenterX + venueWidthPx / 2,
            top: venueCenterY - venueHeightPx / 2,
            bottom: venueCenterY + venueHeightPx / 2,
          };
          // `onScreen` = really drawn in this frame: in front of the camera and
          // its card rect intersects the canvas (a sprite behind the camera
          // still projects to a giant phantom rect).
          const venueOnScreen =
            venueViewZ > 0 &&
            venueRect.right > 0 &&
            venueRect.left < cw &&
            venueRect.bottom > 0 &&
            venueRect.top < ch;
          venueLabels.push({
            title: label.title,
            visible: sprite.visible,
            onScreen: venueOnScreen,
            distance: venueDistance,
            centerPx: { x: venueCenterX, y: venueCenterY },
            sizePx: { width: venueWidthPx, height: venueHeightPx },
            rectPx: venueRect,
          });
          continue;
        }
        if (label.kind === 'other') {
          otherCount += 1;
          if (sprite.visible) {
            visibleOtherCount += 1;
            sprite.getWorldPosition(qaWorld);
            qaView.copy(qaWorld).applyMatrix4(camera.matrixWorldInverse);
            const otherViewZ = -qaView.z;
            const otherPxPerWorld = ch / (2 * tanHalfFov * Math.max(0.001, otherViewZ));
            qaWorld.project(camera);
            const otherCenterX = (qaWorld.x * 0.5 + 0.5) * cw;
            const otherCenterY = (1 - (qaWorld.y * 0.5 + 0.5)) * ch;
            const otherWidthPx = sprite.scale.x * otherPxPerWorld;
            const otherHeightPx = sprite.scale.y * otherPxPerWorld;
            const otherRect = {
              left: otherCenterX - otherWidthPx / 2,
              right: otherCenterX + otherWidthPx / 2,
              top: otherCenterY - otherHeightPx / 2,
              bottom: otherCenterY + otherHeightPx / 2,
            };
            otherLabels.push({
              title: label.title,
              visible: true,
              onScreen:
                otherViewZ > 0 &&
                otherRect.right > 0 &&
                otherRect.left < cw &&
                otherRect.bottom > 0 &&
                otherRect.top < ch,
              rectPx: otherRect,
            });
          }
          continue;
        }
        sprite.getWorldPosition(qaWorld);
        const worldX = qaWorld.x;
        const worldY = qaWorld.y;
        const worldZ = qaWorld.z;
        const distance = camera.position.distanceTo(qaWorld);
        qaView.copy(qaWorld).applyMatrix4(camera.matrixWorldInverse);
        const depth = Math.max(0.001, -qaView.z);
        const pxPerWorld = ch / (2 * tanHalfFov * depth);
        qaWorld.project(camera);
        const ndcX = qaWorld.x;
        const ndcY = qaWorld.y;
        const centerX = (ndcX * 0.5 + 0.5) * cw;
        const centerY = (1 - (ndcY * 0.5 + 0.5)) * ch;
        const widthPx = sprite.scale.x * pxPerWorld;
        const heightPx = sprite.scale.y * pxPerWorld;
        const titleFontPx = label.titleMetrics.titleSize;
        districts.push({
          title: label.title,
          titleText: label.titleMetrics.titleText,
          titleFontPx,
          subText: label.titleMetrics.subText,
          subFontPx: label.titleMetrics.subSize,
          visible: sprite.visible,
          inSafeArea: Math.abs(ndcX) <= LABEL_SAFE_AREA_X && Math.abs(ndcY) <= LABEL_SAFE_AREA_Y,
          distance,
          lodScale: sprite.scale.x / 2.35,
          spriteWorld: { width: sprite.scale.x, height: sprite.scale.y },
          world: { x: worldX, y: worldY, z: worldZ },
          ndc: { x: ndcX, y: ndcY },
          centerPx: { x: centerX, y: centerY },
          sizePx: { width: widthPx, height: heightPx },
          rectPx: {
            left: centerX - widthPx / 2,
            right: centerX + widthPx / 2,
            top: centerY - heightPx / 2,
            bottom: centerY + heightPx / 2,
          },
          titleEmPx: (titleFontPx / 84) * heightPx,
          cardHeightPx: (68 / 84) * heightPx,
        });
      }
      const overlaps: Array<{ a: string; b: string; widthPx: number; heightPx: number }> = [];
      for (let i = 0; i < districts.length; i += 1) {
        for (let j = i + 1; j < districts.length; j += 1) {
          const a = districts[i];
          const b = districts[j];
          if (!a.visible || !b.visible) continue;
          const overlapW = Math.min(a.rectPx.right, b.rectPx.right) - Math.max(a.rectPx.left, b.rectPx.left);
          const overlapH = Math.min(a.rectPx.bottom, b.rectPx.bottom) - Math.max(a.rectPx.top, b.rectPx.top);
          if (overlapW > 0 && overlapH > 0) {
            overlaps.push({ a: a.title, b: b.title, widthPx: overlapW, heightPx: overlapH });
          }
        }
      }
      // Same overlap metric as the district gate (positive-area intersection),
      // applied to the venue cards that are actually on screen.
      const venueOverlaps: Array<{ a: string; b: string; widthPx: number; heightPx: number }> = [];
      const drawnVenues = venueLabels.filter((label) => label.visible && label.onScreen);
      for (let i = 0; i < drawnVenues.length; i += 1) {
        for (let j = i + 1; j < drawnVenues.length; j += 1) {
          const a = drawnVenues[i];
          const b = drawnVenues[j];
          const overlapW = Math.min(a.rectPx.right, b.rectPx.right) - Math.max(a.rectPx.left, b.rectPx.left);
          const overlapH = Math.min(a.rectPx.bottom, b.rectPx.bottom) - Math.max(a.rectPx.top, b.rectPx.top);
          if (overlapW > 0 && overlapH > 0) {
            venueOverlaps.push({ a: a.title, b: b.title, widthPx: overlapW, heightPx: overlapH });
          }
        }
      }
      // W2-LORE-91-01: projected rect of the Acta Diurna reading face. The
      // 1.9 × 1.08 m face plane sits at local z = 0.095 (the group is turned
      // 180° about Y so it looks north across the Forum).
      const actaFaceCorners = [
        new THREE.Vector3(-0.95, 1.32 - 0.54, 0.095),
        new THREE.Vector3(0.95, 1.32 - 0.54, 0.095),
        new THREE.Vector3(0.95, 1.32 + 0.54, 0.095),
        new THREE.Vector3(-0.95, 1.32 + 0.54, 0.095),
      ].map((corner) => corner.applyMatrix4(actaDiurnaGroup.matrixWorld).project(camera));
      const actaFaceRect = {
        left: (Math.min(...actaFaceCorners.map((corner) => corner.x)) * 0.5 + 0.5) * cw,
        right: (Math.max(...actaFaceCorners.map((corner) => corner.x)) * 0.5 + 0.5) * cw,
        top: (1 - (Math.max(...actaFaceCorners.map((corner) => corner.y)) * 0.5 + 0.5)) * ch,
        bottom: (1 - (Math.min(...actaFaceCorners.map((corner) => corner.y)) * 0.5 + 0.5)) * ch,
      };
      return {
        canvas: {
          width: cw,
          height: ch,
          left: rect.left,
          top: rect.top,
          dpr: renderer.getPixelRatio(),
        },
        camera: {
          fov: camera.fov,
          aspect: camera.aspect,
          position: [camera.position.x, camera.position.y, camera.position.z],
          target: [controls.target.x, controls.target.y, controls.target.z],
        },
        safeArea: { x: LABEL_SAFE_AREA_X, y: LABEL_SAFE_AREA_Y },
        labels: {
          district: districts.length,
          venue: venueCount,
          other: otherCount,
          visibleVenue: visibleVenueCount,
          visibleOther: visibleOtherCount,
        },
        districts,
        overlaps,
        venueLabels,
        venueOverlaps,
        otherLabels,
        actaFaceRect,
      };
    };
    const qaWindow = window as unknown as { __lexWorldLabelQa?: () => unknown };
    qaWindow.__lexWorldLabelQa = collectWorldLabelQa;
    // Read-only QA projection for the heir identity E2E. It exposes the current
    // camera projection of each high-res heir clone without changing the world.
    const qaHeirWindow = window as unknown as {
      __lexWorldCastList?: () => Array<{
        id: string; name: string; parent: string; entityId: string;
        x: number; y: number; z: number; sx: number; sy: number;
        wardrobe: string; weapon: string;
      }>;
    };
    qaHeirWindow.__lexWorldCastList = () => {
      const out: Array<{
        id: string; name: string; parent: string; entityId: string;
        x: number; y: number; z: number; sx: number; sy: number;
        wardrobe: string; weapon: string;
      }> = [];
      const p = new THREE.Vector3();
      const canvasRect = container.getBoundingClientRect();
      camera.updateMatrixWorld();
      scene.traverse((obj) => {
        const id = obj.userData?.highResApplied;
        if (typeof id !== 'string' || !id.startsWith('heir_')) return;
        obj.getWorldPosition(p);
        const styledClone = obj.getObjectByName('hires_cast_override');
        const q = p.clone().project(camera);
        let entityId = '';
        for (let eo: THREE.Object3D | null = obj; eo && !entityId; eo = eo.parent) {
          if (typeof eo.userData?.entityId === 'string') entityId = eo.userData.entityId;
        }
        out.push({ id, name: obj.name, parent: obj.parent?.name ?? '', entityId, wardrobe: typeof styledClone?.userData?.heirWardrobeApplied === 'string' ? styledClone.userData.heirWardrobeApplied : '', weapon: typeof styledClone?.userData?.heirWeaponName === 'string' ? styledClone.userData.heirWeaponName : '', x: Number(p.x.toFixed(2)), y: Number(p.y.toFixed(2)), z: Number(p.z.toFixed(2)), sx: Math.round(canvasRect.left + (q.x * 0.5 + 0.5) * canvasRect.width), sy: Math.round(canvasRect.top + (-q.y * 0.5 + 0.5) * canvasRect.height) });
      });
      return out;
    };

    const applyNpcCrowdPoses = (dyn: DynamicSceneState) => {
      // Wave 118: the two staged actors stand at the site on the stage's own
      // blocking — the crowd walker must not overwrite them mid-tableau.
      const stagedNow = stageRuntime;
      const isStaged = (slot: DynamicActorSlot) =>
        stagedNow !== null && (slot === stagedNow.attacker || slot === stagedNow.victim);
      for (let i = 0; i < dyn.citizenSlots.length; i++) {
        const slot = dyn.citizenSlots[i];
        if (isStaged(slot)) continue;
        const pose = npcCrowd.citizenPoses[i];
        slot.rig.root.position.set(pose.x, pose.y, pose.z);
        slot.rig.root.rotation.y = pose.yaw;
        slot.ctrl.setState(pose.state);
      }

      const spPose = npcCrowd.spousePose;
      if (!isStaged(dyn.spouseSlot)) {
        dyn.spouseSlot.rig.root.position.set(spPose.x, spPose.y, spPose.z);
        dyn.spouseSlot.rig.root.rotation.y = spPose.yaw;
        dyn.spouseSlot.ctrl.setState(spPose.state);
      }

      for (let i = 0; i < dyn.heirSlots.length; i++) {
        const slot = dyn.heirSlots[i];
        if (isStaged(slot)) continue;
        const pose = npcCrowd.heirPoses[i];
        slot.rig.root.position.set(pose.x, pose.y, pose.z);
        slot.rig.root.rotation.y = pose.yaw;
        if (pose.state === 'attack') {
          if (!slot.wasAttacking) {
            slot.ctrl.setState('attack', {
              variant: pose.attackVariant ?? 'slash',
              duration: HEIR_ATTACK_DURATION,
            });
            slot.wasAttacking = true;
          }
        } else {
          slot.wasAttacking = false;
          if (slot.ctrl.getState() !== 'attack') {
            slot.ctrl.setState(pose.state);
          }
        }
      }

      const hdPose = npcCrowd.houndPose;
      if (!isStaged(dyn.houndSlot)) {
        dyn.houndSlot.rig.root.position.set(hdPose.x, hdPose.y, hdPose.z);
        dyn.houndSlot.rig.root.rotation.y = hdPose.yaw;
        dyn.houndSlot.ctrl.setState(hdPose.state);
      }
    };

    const disposeDynamicState = (dyn: DynamicSceneState | null) => {
      if (!dyn) return;
      actorRigById.delete('sovereign');
      for (const rig of dyn.rigs) {
        rig.dispose();
      }
      for (const mat of dyn.spriteMats) mat.dispose();
      for (const tex of dyn.textures) tex.dispose();
      for (const mat of dyn.extraMats) mat.dispose();
      for (const geo of dyn.extraGeos) geo.dispose();
      dynamicRoot.clear();
    };

    const rebuildDynamicActors = (camp: CampaignState, officeTitle: string) => {
      disposeDynamicState(runtime.dynamic);
      for (let i = labelSprites.length - 1; i >= 0; i -= 1) {
        if (labelSprites[i].dynamic) labelSprites.splice(i, 1);
      }
      const shroudedBiers = bierCountFor((camp.remains ?? []).length);
      runtime.marbleShrouds.forEach((shroud, index) => {
        shroud.visible = index < shroudedBiers;
      });

      const rigs: ArticulatedActorRig[] = [];
      const allControllers: ActorAnimController[] = [];
      const textures: THREE.Texture[] = [];
      const spriteMats: THREE.SpriteMaterial[] = [];
      const extraGeos: THREE.BufferGeometry[] = [];
      const extraMats: THREE.Material[] = [];
      const pickables: THREE.Object3D[] = [];
      const rivalLabels: DynamicSceneState['rivalLabels'] = [];

      const addDynLabel = (
        parent: THREE.Object3D,
        title: string,
        colorHex: string,
        yOffset: number,
        sub?: string,
      ): ((nextSubLabel: string) => void) | undefined => {
        // The Trial of Spirit is framed as a close-up conversation; suppress
        // the big name sprites at this stage so Examinator-III and his speech
        // balloon stay legible. Full labels return when citizenship is sealed.
        if (!camp.vetting.completed) return undefined;
        const { sprite, texture, material, titleMetrics, setSubLabel } = createLabelSprite(title, colorHex, sub);
        sprite.position.set(0, yOffset, 0);
        parent.add(sprite);
        labelSprites.push({
          sprite,
          kind: isDistrictLabel(title) ? 'district' : isVenueLabel(title) ? 'venue' : 'other',
          title,
          titleMetrics,
          dynamic: true,
        });
        textures.push(texture);
        spriteMats.push(material);
        return setSubLabel;
      };

      const theme = camp.visualTheme ?? 'imperial_gold';
      const themePalette = THEME_RIG_PALETTES[theme];

      // Imperator Aurelian + Praetorians (on Palace Acropolis y = 1.1)
      const imperatorRig = buildArticulatedHumanoid({
        archetype: 'imperator',
        visualTheme: theme,
        castShadow,
        receiveShadow,
      });
      // W2-PALACE-01: the Imperator now stands on the front throne dais at
      // world z −3.14, in front of the hall face; the guards flank him there.
      imperatorRig.root.position.set(0, 1.3, -3.14);
      imperatorRig.root.userData.highResModel = 'imperator';
      {
        const stageBox = new THREE.Box3().setFromObject(imperatorRig.root);
        palaceStageRef.current = {
          bottom: stageBox.min.y,
          top: stageBox.max.y,
          x: 0,
          z: -3.14,
        };
      }
      addDynLabel(imperatorRig.root, 'Imperator Aurelian', '#E0B04E', 2.6, '§0.1 Palace Throne');
      const imperatorCtrl = createActorAnimController(imperatorRig, { phaseOffset: 0.2 });
      rigs.push(imperatorRig);
      allControllers.push(imperatorCtrl);
      const imperatorSeat = imperiumAuthorities().find((seat) => seat.authorityId === 'imperator');
      attachPickableTo(pickables, imperatorRig.root, imperatorSeat?.entityId ?? 'entity_authority_imperator');
      dynamicRoot.add(imperatorRig.root);

      const praetorianCtrls: ActorAnimController[] = [];
      [-1.24, 1.24].forEach((gx, gIdx) => {
        const guardRig = buildArticulatedHumanoid({
          archetype: 'praetorian',
          castShadow,
          receiveShadow,
        });
        guardRig.root.position.set(gx, 1.3, -2.86);
        guardRig.root.userData.highResModel = 'citizen';
        const guardCtrl = createActorAnimController(guardRig, {
          phaseOffset: 0.7 + gIdx * 1.2,
        });
        rigs.push(guardRig);
        allControllers.push(guardCtrl);
        praetorianCtrls.push(guardCtrl);
        attachPickableTo(pickables, guardRig.root, 'entity_palace_holo');
        dynamicRoot.add(guardRig.root);
      });

      // The three seated Curia authorities (law, ethics, integrity) stand at
      // their own places around the BFT dais; the Imperator is the fourth.
      for (const seat of imperiumAuthorities()) {
        if (seat.rigArchetype !== 'councillor') continue;
        const authorityRig = buildArticulatedHumanoid({
          archetype: 'councillor',
          gender: seat.gender,
          castShadow,
          receiveShadow,
        });
        authorityRig.root.position.set(seat.position[0], seat.position[1], seat.position[2]);
        authorityRig.root.rotation.y = seat.yaw;
        authorityRig.root.userData.highResModel = seat.gender === 'female' ? 'vanguard' : 'citizen';
        addDynLabel(authorityRig.root, seat.name, '#E0B04E', 1.95, seat.clauseRef);
        const authorityCtrl = createActorAnimController(authorityRig, { phaseOffset: 1.7 });
        rigs.push(authorityRig);
        allControllers.push(authorityCtrl);
        attachPickableTo(pickables, authorityRig.root, seat.entityId);
        dynamicRoot.add(authorityRig.root);
      }

      // Markus Vellus — use the Blender character once it has loaded; the
      // articulated placeholder keeps the spot occupied until then.
      if (!markusModelLoaded) {
        const markusRig = buildArticulatedHumanoid({
          archetype: 'markus',
          isHologram: true,
          castShadow,
          receiveShadow,
        });
        markusRig.root.position.set(2.2, 0, -2.0);
        markusRig.root.userData.highResHologram = true;
        addDynLabel(markusRig.root, 'Markus Vellus', '#C89B54', 1.75, 'Shadow Chancellor · Hologram');
        const markusCtrl = createActorAnimController(markusRig, { phaseOffset: 1.1, isHologram: true });
        rigs.push(markusRig);
        allControllers.push(markusCtrl);
        attachPickableTo(pickables, markusRig.root, 'entity_markus');
        dynamicRoot.add(markusRig.root);
      }

      // Autonomous Citizens — every living agent gets a rig, a slot and a pickable id.
      const citizenSlots: DynamicActorSlot[] = [];
      camp.autonomousAgents.forEach((agent, idx) => {
        const arch = resolveCitizenArchetype(agent.role);
        const rig = buildArticulatedHumanoid({
          archetype: arch,
          gender: agent.gender,
          castShadow,
          receiveShadow,
        });
        const ctrl = createActorAnimController(rig, { phaseOffset: idx * 0.63 });
        rig.root.userData.highResModel = agent.gender === 'female' ? 'vanguard' : 'citizen';
        addDynLabel(rig.root, agent.name, '#3EE8D2', 1.7, agent.officeTitle);
        rigs.push(rig);
        allControllers.push(ctrl);
        citizenSlots.push({ rig, ctrl, memberId: agent.id });
        attachPickableTo(pickables, rig.root, `entity_agent_${agent.id}`);
        dynamicRoot.add(rig.root);
      });

      // Domus Villa Label + Arena Wins Label (anchor groups)
      const domusLabelAnchor = new THREE.Group();
      domusLabelAnchor.position.set(-9.4, 1.55 + 1.45, 6.8);
      addDynLabel(
        domusLabelAnchor,
        `Domus ${houseShortName(camp.dynasty.houseName)}`,
        '#F5DBA0',
        0,
        `Gen ${camp.dynasty.generation} Sovereign Villa`,
      );
      dynamicRoot.add(domusLabelAnchor);

      const arenaLabelAnchor = new THREE.Group();
      arenaLabelAnchor.position.set(ARENA_CENTER_WORLD[0], 3.85, ARENA_CENTER_WORLD[2]);
      addDynLabel(
        arenaLabelAnchor,
        'Amphitheatrum Show',
        '#F08E8E',
        0,
        `Real-Time Show · ${camp.gladiatorWins} Wins`,
      );
      dynamicRoot.add(arenaLabelAnchor);

      // Spouse
      const spouseAgent = camp.dynasty.spouseAgentId
        ? camp.autonomousAgents.find((a) => a.id === camp.dynasty.spouseAgentId)
        : undefined;
      const spouseGender = spouseAgent?.gender ?? 'female';
      const spouseRig = buildArticulatedHumanoid({
        archetype: 'spouse',
        gender: spouseGender,
        mood: camp.spouseState?.mood,
        hasHoloHalo: Boolean(camp.dynasty.spouseName),
        castShadow,
        receiveShadow,
      });
      addDynLabel(
        spouseRig.root,
        camp.dynasty.spouseName || 'Lady Valeria',
        '#F5DBA0',
        1.7,
        camp.dynasty.spouseName ? 'Sworn Spouse' : 'Patrician Courtier',
      );
      spouseRig.root.userData.highResModel = spouseGender === 'female' ? 'vanguard' : 'citizen';
      const spouseCtrl = createActorAnimController(spouseRig, { phaseOffset: 0.45 });
      rigs.push(spouseRig);
      allControllers.push(spouseCtrl);
      attachPickableTo(pickables, spouseRig.root, 'entity_spouse');
      dynamicRoot.add(spouseRig.root);
      // 'spouse' is the Mädchen target id; the Junge list uses the consort's
      // agent id — the resolver accepts both (worldStageDirector target ids).
      const spouseSlot: DynamicActorSlot = { rig: spouseRig, ctrl: spouseCtrl, memberId: 'spouse' };

      // Heirs / Academy Wards
      const heirSlots: DynamicActorSlot[] = [];
      if (camp.dynasty.heirs.length > 0) {
        camp.dynasty.heirs.slice(0, RENDERED_HEIRS_LIMIT).forEach((heir, idx) => {
          const isMartial = heir.doctrineFocus === 'Martial';
          const rig = buildArticulatedHumanoid({
            archetype: 'heir',
            scale: heir.madchen?.enrolled ? 0.86 : 0.68,
            gender: heir.gender,
            doctrineFocus: heir.doctrineFocus,
            madchenEnrolled: Boolean(heir.madchen?.enrolled),
            castShadow,
            receiveShadow,
          });
          const heirGender = heir.gender === 'female' || heir.madchen?.enrolled ? 'female' : 'male';
          rig.root.userData.highResModel = heirGender === 'female' ? 'heir_female' : 'heir_male';
          rig.root.userData.heirWardrobeIndex = idx;
          addDynLabel(rig.root, heir.name, '#7CE0C9', 1.28, heirOverlayLabel(heir));
          const ctrl = createActorAnimController(rig, { phaseOffset: 0.3 + idx * 0.5 });
          rigs.push(rig);
          allControllers.push(ctrl);
          heirSlots.push({ rig, ctrl, isMartial, memberId: heir.id });
          attachPickableTo(pickables, rig.root, `entity_heir_${heir.id}`);
          dynamicRoot.add(rig.root);
        });
      } else {
        [0, 1].forEach((idx) => {
          const isMartial = idx === 0;
          const rig = buildArticulatedHumanoid({
            archetype: 'heir',
            scale: 0.66,
            gender: idx === 0 ? 'male' : 'female',
            doctrineFocus: idx === 0 ? 'Martial' : 'Jurisprudence',
            castShadow,
            receiveShadow,
          });
          rig.root.userData.highResModel = idx === 0 ? 'heir_male' : 'heir_female';
          rig.root.userData.heirWardrobeIndex = 4 + idx;
          if (idx === 0) {
            addDynLabel(rig.root, 'Villa Youths', '#7CE0C9', 1.28, 'Academy Wards');
          }
          const ctrl = createActorAnimController(rig, { phaseOffset: 0.4 + idx * 0.7 });
          rigs.push(rig);
          allControllers.push(ctrl);
          heirSlots.push({ rig, ctrl, isMartial });
          attachPickableTo(pickables, rig.root, 'entity_ward_demo');
          dynamicRoot.add(rig.root);
        });
      }

      // Household Hound
      const houndRig = buildArticulatedBeast({
        archetype: 'household_hound',
        castShadow,
        receiveShadow,
      });
      houndRig.root.userData.highResModel = 'hound';
      houndRig.root.userData.retinuePetSlot = true;
      const houndCtrl = createActorAnimController(houndRig, { phaseOffset: 0.8 });
      rigs.push(houndRig);
      allControllers.push(houndCtrl);
      attachPickableTo(pickables, houndRig.root, 'entity_domus_villa');
      dynamicRoot.add(houndRig.root);
      const houndSlot: DynamicActorSlot = { rig: houndRig, ctrl: houndCtrl, memberId: camp.activePetId ?? undefined };

      // Slaves are real people, not scenery: every living soul stands on the
      // Slave Field west of the Basilica with their own pickable dossier. The
      // one enlisted for battle still follows the Sovereign.
      const slaveSlots: DynamicActorSlot[] = [];
      const livingSlaves = livingImperiumSlaves(camp);
      livingSlaves.forEach((slave, idx) => {
        const rig = buildArticulatedHumanoid({
          archetype: 'citizen',
          gender: slave.gender,
          scale: 0.94,
          castShadow,
          receiveShadow,
        });
        rig.root.userData.highResModel = slave.gender === 'female' ? ancillaModelForSlaveUnit('slave_' + slave.id) : 'citizen';
        const fieldPose = slaveFieldPose(idx, livingSlaves.length);
        rig.root.position.set(fieldPose.x, fieldPose.y, fieldPose.z);
        rig.root.rotation.y = fieldPose.yaw;
        const bound = slave.id === camp.activeSlaveId;
        addDynLabel(
          rig.root,
          slave.name,
          '#E0B04E',
          1.68,
          bound ? 'Enlisted Slave · Battle-bound · Slave Field' : 'Household Slave · Slave Field',
        );
        const ctrl = createActorAnimController(rig, { phaseOffset: 0.9 + idx * 0.55 });
        rigs.push(rig);
        allControllers.push(ctrl);
        slaveSlots.push({ rig, ctrl, memberId: slave.id });
        attachPickableTo(pickables, rig.root, slaveEntityId(slave.id));
        dynamicRoot.add(rig.root);
      });

      const slaveFieldLabelAnchor = new THREE.Group();
      slaveFieldLabelAnchor.position.set(SLAVE_FIELD_SITE.x, 2.35, SLAVE_FIELD_SITE.z);
      addDynLabel(slaveFieldLabelAnchor, SLAVE_FIELD_LABEL, '#E0B04E', 0, SLAVE_FIELD_SUBLABEL);
      dynamicRoot.add(slaveFieldLabelAnchor);

      // The Polity enlist buttons (activeAllySupport / activeSlaveId /
      // activePetId) already decide who fights. The same choices now put those
      // actors in a battle-bound formation behind the Sovereign.
      const retinueSlots: Array<{ member: RetinueMember; slot: DynamicActorSlot; x: number; z: number; yaw: number }> = [];
      const resolvedRetinue = resolveLivingRetinue(camp);
      for (let mi = 0; mi < resolvedRetinue.length; mi += 1) {
        const member = resolvedRetinue[mi];
        let slot: DynamicActorSlot | undefined;
        if (member.kind === 'ally') {
          if (camp.dynasty.spouseAgentId === member.id) slot = spouseSlot;
          else {
            const hi = camp.dynasty.heirs.slice(0, RENDERED_HEIRS_LIMIT).findIndex((heir) => heir.id === member.id);
            if (hi >= 0) slot = heirSlots[hi];
            else {
              const ci = camp.autonomousAgents.findIndex((agent) => agent.id === member.id);
              if (ci >= 0) slot = citizenSlots[ci];
            }
          }
        } else if (member.kind === 'slave') {
          slot = slaveSlots.find((candidate) => candidate.memberId === member.id);
        } else {
          slot = houndSlot;
        }
        if (!slot) continue;
        slot.rig.root.userData.highResModel = member.modelId;
        slot.rig.root.userData.retinueBound = member.kind;
        const unitKey = member.kind === 'pet' ? 'pet_' + member.id : member.kind === 'slave' ? 'slave_' + member.id : 'ally_' + member.id;
        const gear = arenaWeaponForUnit(camp, unitKey);
        if (gear) attachArenaGear(slot.rig, gear);
        const fp = retinueFormationPoint(heroPosRef.current.x, heroPosRef.current.z, heroPosRef.current.yaw, retinueSlots.length);
        retinueSlots.push({ member, slot, x: fp.x, z: fp.z, yaw: heroPosRef.current.yaw });
      }

      container.setAttribute('data-living-retinue', String(retinueSlots.length));
      container.setAttribute('data-living-retinue-names', retinueSlots.map((bound) => bound.member.name).join(','));
      container.setAttribute('data-living-retinue-gear', retinueSlots.map((bound) => bound.member.gearName ?? '').filter(Boolean).join(','));

      // Rival Holograms
      camp.rivalFactions.forEach((rival, idx) => {
        const rx = 8.4 + (idx % 2) * 2.6;
        const rz = -5.6 + Math.floor(idx / 2) * 2.4;

        const padGeo = new THREE.CylinderGeometry(0.52, 0.6, 0.14, 6);
        const padMat: THREE.Material = isSoftwareGl
          ? new THREE.MeshLambertMaterial({
              color: rival.disenfranchised ? 0x5c2228 : 0x3b2854,
              emissive: rival.disenfranchised ? 0x8a1c24 : 0x6c3ec9,
            })
          : new THREE.MeshStandardMaterial({
              color: rival.disenfranchised ? 0x5c2228 : 0x3b2854,
              emissive: rival.disenfranchised ? 0x8a1c24 : 0x6c3ec9,
              emissiveIntensity: 1.1,
            });
        extraGeos.push(padGeo);
        extraMats.push(padMat);
        const emitterPad = new THREE.Mesh(padGeo, padMat);
        emitterPad.position.set(rx, 0.28, rz);
        dynamicRoot.add(emitterPad);

        const rivalRig = buildArticulatedHumanoid({
          archetype: 'rival_hologram',
          cloakColor: rival.disenfranchised ? 0xc9424e : 0x8b68f0,
          armorColor: 0x8b68f0,
          isHologram: true,
        });
        rivalRig.root.position.set(rx, 0.35, rz);
        const setRivalSubLabel = addDynLabel(
          rivalRig.root,
          `${rival.leaderName}${rival.stigmatizedSuffix}`,
          '#C792E8',
          1.78,
          `Rival · Inf ${rival.influence}%`,
        );
        if (setRivalSubLabel) {
          rivalLabels.push({
            id: rival.id,
            influence: rival.influence,
            setSubLabel: setRivalSubLabel,
          });
        }
        rivalRig.root.userData.highResModel = idx % 2 === 0 ? 'citizen' : 'vanguard';
        rivalRig.root.userData.highResHologram = true;
        const rivalCtrl = createActorAnimController(rivalRig, {
          isHologram: true,
          phaseOffset: idx * 0.9,
        });
        rigs.push(rivalRig);
        allControllers.push(rivalCtrl);
        attachPickableTo(pickables, rivalRig.root, `entity_rival_${rival.id}`);
        dynamicRoot.add(rivalRig.root);
      });

      // Playable Sovereign Avatar & Orbiting AI Drone
      const sovereignGroup = new THREE.Group();
      const sovereignRig = buildArticulatedHumanoid(
        resolveSovereignRigOptions(camp, castShadow, receiveShadow),
      );
      sovereignRig.root.rotation.y = heroPosRef.current.yaw;
      sovereignRig.root.userData.highResModel = camp.profile.gender === 'female' ? 'sovereign_female' : 'sovereign_male';
      const sovereignCtrl = createActorAnimController(sovereignRig, { phaseOffset: 0 });
      rigs.push(sovereignRig);
      allControllers.push(sovereignCtrl);
      actorRigById.set('sovereign', sovereignRig);
      sovereignGroup.add(sovereignRig.root);

      const haloGeo = new THREE.TorusGeometry(
        0.48,
        0.03,
        isSoftwareGl ? 5 : 8,
        isSoftwareGl ? 16 : 32,
      );
      const haloMat: THREE.Material = isSoftwareGl
        ? new THREE.MeshBasicMaterial({ color: 0xf5dba0 })
        : new THREE.MeshStandardMaterial({
            color: 0xf5dba0,
            emissive: themePalette.armor,
            emissiveIntensity: 1.3,
          });
      extraGeos.push(haloGeo);
      extraMats.push(haloMat);
      const selectionHalo = new THREE.Mesh(haloGeo, haloMat);
      selectionHalo.rotation.x = Math.PI / 2;
      selectionHalo.position.y = 0.05;
      sovereignGroup.add(selectionHalo);

      const droneGeo = new THREE.OctahedronGeometry(0.18, 0);
      const droneMat: THREE.Material = isSoftwareGl
        ? new THREE.MeshBasicMaterial({ color: themePalette.halo })
        : new THREE.MeshStandardMaterial({
            color: themePalette.halo,
            emissive: themePalette.halo,
            emissiveIntensity: 1.8,
          });
      extraGeos.push(droneGeo);
      extraMats.push(droneMat);
      const aiDrone = new THREE.Mesh(droneGeo, droneMat);
      aiDrone.position.set(0.72, 1.45, 0);
      sovereignGroup.add(aiDrone);

      addDynLabel(sovereignGroup, camp.profile.name, '#F5DBA0', 1.9, officeTitle);
      const sovY = isOnPalaceAcropolis(heroPosRef.current.x, heroPosRef.current.z) ? 1.1 : 0.02;
      sovereignGroup.position.set(heroPosRef.current.x, sovY, heroPosRef.current.z);
      attachPickableTo(pickables, sovereignGroup, 'entity_sovereign');
      dynamicRoot.add(sovereignGroup);

      runtime.dynamic = {
        rigs,
        allControllers,
        textures,
        spriteMats,
        extraGeos,
        extraMats,
        pickables,
        sovereignGroup,
        sovereignRig,
        sovereignCtrl,
        aiDrone,
        praetorianCtrls,
        citizenSlots,
        spouseSlot,
        heirSlots,
        heirMartialFlags: heirSlots.map((h) => Boolean(h.isMartial)),
        houndSlot,
        slaveSlots,
        retinueSlots,
        rivalLabels,
      };
      // Seed initial patrol positions, facing yaws, and anim states before frame 0 render
      npcCrowd.ensureCitizens(citizenSlots.length);
      npcCrowd.update(
        simElapsed,
        citizenSlots.length,
        runtime.dynamic.heirMartialFlags,
      );
      applyNpcCrowdPoses(runtime.dynamic);
      runtime.pickableObjects = [...runtime.staticPickables, ...pickables];
      runtime.builtKey = computeStructuralSceneKey(camp, officeTitle);
      refreshLivingCast();
      dynamicRebuildCount += 1;
      container.setAttribute('data-world-dynamic-rebuilds', String(dynamicRebuildCount));
      const populationCounts = imperiumPopulationCounts(camp);
      container.setAttribute('data-world-population-citizens', String(populationCounts.citizens));
      container.setAttribute('data-world-population-authorities', String(populationCounts.authorities));
      container.setAttribute('data-world-population-slaves', String(populationCounts.slaves));
      container.setAttribute('data-world-population-holograms', String(populationCounts.holograms));
      container.setAttribute('data-world-population-total', String(populationCounts.total));
      container.setAttribute('data-world-population-entities', imperiumPopulationEntityIds(camp).join(';'));
      container.setAttribute('data-world-slave-field', `${SLAVE_FIELD_SITE.x},${SLAVE_FIELD_SITE.z},${SLAVE_FIELD_SITE.w},${SLAVE_FIELD_SITE.d}`);
      container.setAttribute('data-world-rig-citizens', String(citizenSlots.length));
      container.setAttribute('data-world-rig-slaves', String(slaveSlots.length));
    };

    refreshLivingCast = () => {
      const dyn = runtime.dynamic;
      const candidates: ArticulatedActorRig[] = [...staticRigs, ...(dyn?.rigs ?? [])];
      const seen = new Set<THREE.Object3D>();
      let applied = 0;
      let heirFemaleApplied = 0;
      let heirMaleApplied = 0;
      let heirWeapons = 0;
      const heirWardrobes: string[] = [];
      for (const rig of candidates) {
        if (!rig.root.visible || seen.has(rig.root)) continue;
        seen.add(rig.root);
        const modelId = (rig.root.userData.highResModel as HighResModelId | undefined) ?? (rig.kind === 'beast' ? 'hound' : 'citizen');
        const desiredHeight = highResCastHeight(modelId, rig.scale);
        const heirBoutique = modelId === 'heir_female' || modelId === 'heir_male';
        if (attachHighResClone(rig.root, highResCast, modelId, {
          desiredHeight,
          hologram: Boolean(rig.root.userData.highResHologram),
          heirWardrobeIndex: heirBoutique && typeof rig.root.userData.heirWardrobeIndex === 'number'
            ? rig.root.userData.heirWardrobeIndex
            : undefined,
        })) {
          applied += 1;
          if (modelId === 'heir_female') heirFemaleApplied += 1;
          if (modelId === 'heir_male') heirMaleApplied += 1;
          if (heirBoutique) {
            const wardrobe = rig.root.getObjectByName('hires_cast_override')?.userData.heirWardrobeApplied;
            if (typeof wardrobe === 'string') heirWardrobes.push(wardrobe);
            rig.root.traverse((item) => { if (item.userData.heirWeapon === true) heirWeapons += 1; });
          }
          if (rig.root === madchenVanguardFallback.root) container.setAttribute('data-madchen-vanguard-loaded', '1');
          liftArenaGearToHighRes(rig.root, desiredHeight, rig.scale);
        }
      }
      // The amphitheatre gallery now has its own high-resolution cast. Its
      // placards and arena-gear props are deliberately excluded from the
      // placeholder hide pass: they are the joke, not scaffolding.
      let mobApplied = 0;
      for (const mob of arenaMobAnchors) {
        if (attachHighResClone(mob.anchor, highResCast, mob.modelId, {
          desiredHeight: mob.desiredHeight,
        })) mobApplied += 1;
        mob.anchor.traverse((item) => {
          if (!item.userData.arenaMobCostume) return;
          const mesh = item as THREE.Mesh;
          const line = item as THREE.LineSegments;
          if (mesh.isMesh || line.isLine || line.isLineSegments) item.visible = true;
        });
      }
      container.setAttribute('data-highres-cast-applied', String(applied));
      container.setAttribute('data-highres-cast-eligible', String(seen.size));
      container.setAttribute('data-highres-heir-female', String(heirFemaleApplied));
      container.setAttribute('data-highres-heir-male', String(heirMaleApplied));
      container.setAttribute('data-highres-heir-wardrobes', heirWardrobes.join(','));
      container.setAttribute('data-highres-heir-weapons', String(heirWeapons));
      let liftedRetinueGear = 0;
      for (const appliedRoot of seen) appliedRoot.traverse((item) => { if (item.userData.highResGearLift) liftedRetinueGear += 1; });
      container.setAttribute('data-highres-retinue-gear', String(liftedRetinueGear));
      container.setAttribute('data-arena-highres-mob', String(mobApplied));
      container.setAttribute('data-arena-highres-eligible', String(arenaMobAnchors.length));
      let arenaSkinnedMeshes = 0;
      arenaGroup.traverse((item) => {
        if ((item as THREE.SkinnedMesh).isSkinnedMesh) arenaSkinnedMeshes += 1;
      });
      container.setAttribute('data-arena-skeletal-meshes', String(arenaSkinnedMeshes));
      const activeCastRoots = new Set<THREE.Object3D>();
      for (const candidate of candidates) activeCastRoots.add(candidate.root);
      for (const mob of arenaMobAnchors) activeCastRoots.add(mob.anchor);
      highResCast.pruneAnimators(activeCastRoots);
      const skeletal = highResCast.updateAnimations(0, false);
      container.setAttribute('data-highres-skeletal-animators', String(skeletal.animatorCount));
      container.setAttribute('data-highres-skeletal-bones', String(skeletal.animatedBones));
      container.setAttribute('data-highres-skeletal-motion', skeletal.maxBoneStep.toFixed(5));
      container.setAttribute('data-highres-skeletal-states', JSON.stringify(skeletal.states));
    };

    // Rival influence is excluded from the structural key (a cycle must not
    // rebuild the cast), but its label shows the live number: repaint only
    // that sprite's canvas texture in place.
    const refreshRivalInfluenceLabels = (camp: CampaignState) => {
      const dyn = runtime.dynamic;
      if (!dyn) return;
      let repainted = false;
      for (const handle of dyn.rivalLabels) {
        const rival = camp.rivalFactions.find((r) => r.id === handle.id);
        if (!rival || rival.influence === handle.influence) continue;
        handle.influence = rival.influence;
        handle.setSubLabel(`Rival · Inf ${rival.influence}%`);
        repainted = true;
      }
      if (repainted) renderOnceRef.current?.();
    };
    refreshRivalInfluenceRef.current = refreshRivalInfluenceLabels;

    rebuildDynamicRef.current = rebuildDynamicActors;
    rebuildDynamicActors(campaignRef.current, officeTitleRef.current);
    refreshLivingCast();

    let lastHudSovState: ActorAnimState = 'idle';
    let lastRetinueDiagnosticAt = -1;
    let lastSkeletalDiagnosticAt = -1;
    let lastArenaStateSignature = '';
    let footstepClock = 0;
    let lastWorldZone: WorldZoneId | null = worldZoneFor(
      heroPosRef.current.x,
      heroPosRef.current.z,
    );
    let examinatorArmed = nearExaminatorRef.current;

    const syncSimulatorPosesAndStates = () => {
      const m = arenaDuelSim.murmillo;
      murmilloRig.root.position.set(m.x, m.y, m.z);
      murmilloRig.root.rotation.y = m.yaw;

      const ret = arenaDuelSim.retiarius;
      retiariusRig.root.position.set(ret.x, ret.y, ret.z);
      retiariusRig.root.rotation.y = ret.yaw;

      const lion = arenaDuelSim.arenaLion;
      arenaLionRig.root.position.set(lion.x, lion.y, lion.z);
      arenaLionRig.root.rotation.y = lion.yaw;

      // The simulator revises stateRevision whenever a new phase (including a
      // repeated hit) begins. Only then restart the controller one-shot; the
      // controller otherwise auto-returns its pose to idle while the sim state
      // is unchanged. Durations match the real arena phase clock so the last
      // frame of a strike is not cut off mid-swing.
      const signature = [m.state, m.stateRevision, ret.state, ret.stateRevision, lion.state, lion.stateRevision].join('|');
      if (signature !== lastArenaStateSignature) {
        lastArenaStateSignature = signature;
        const applyArenaState = (ctrl: ActorAnimController, pose: typeof m) => {
          if (pose.state === 'attack') {
            ctrl.setState('attack', {
              variant: pose.attackVariant ?? 'slash',
              duration: 0.65,
              forceRestart: true,
            });
          } else if (pose.state === 'hit') {
            ctrl.setState('hit', { duration: 0.65, forceRestart: true });
          } else if (pose.state === 'defeat') {
            ctrl.setState('defeat', { duration: 1.35, forceRestart: true });
          } else {
            ctrl.setState(pose.state, { forceRestart: true });
          }
        };
        applyArenaState(murmilloCtrl, m);
        applyArenaState(retiariusCtrl, ret);
        applyArenaState(arenaLionCtrl, lion);
      }

      // A crowd needs faces, not a wall of static cones. Each spectator gets a
      // deterministic, staggered skeletal reaction to the bout: they surge
      // forward for the killing phase, swing arms during exchanges and settle
      // between actions. Royal gestures stay deliberate; reduced motion keeps
      // the gallery calm while the skinned gladiators still duel at low speed.
      const arenaPhase = arenaDuelSim.getPhase();
      for (let i = 0; i < arenaMobAnchors.length; i += 1) {
        const anchor = arenaMobAnchors[i].anchor;
        const isRoyal = i === arenaMobAnchors.length - 1;
        let gesture: ActorAnimState = 'idle';
        if (!reducedMotion) {
          if (isRoyal) {
            if (arenaPhase === 'finisher_defeat') gesture = 'attack';
            else if (arenaPhase === 'murmillo_slash' || arenaPhase === 'retiarius_thrust') gesture = 'block';
          } else if (arenaPhase === 'finisher_defeat') {
            gesture = i % 3 === 0 ? 'block' : 'attack';
          } else if (arenaPhase === 'lion_pounce') {
            gesture = i % 2 === 0 ? 'attack' : 'idle';
          } else if (arenaPhase === 'murmillo_slash' || arenaPhase === 'retiarius_thrust') {
            const tick = (simElapsed * 1.18 + i * 0.37) % 2.2;
            if (tick < 0.52) gesture = i % 2 === 0 ? 'attack' : 'block';
          } else if (arenaPhase === 'idle_stance') {
            const tick = (simElapsed * 0.8 + i * 0.43) % 3.4;
            if (tick < 0.45 && (i === 2 || i === 6 || i === 8)) gesture = 'attack';
          }
        }
        anchor.userData.arenaCrowdGesture = gesture;
      }
    };

    // ==================== RAYCASTING & DRAG-VS-CLICK GUARD (< 5px) ====================
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownX = 0;
    let pointerDownY = 0;
    let pointerDownButton = -1;

    const getNormalizedPointer = (ev: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (ev: PointerEvent) => {
      if (ev.button === 0) {
        pointerDownX = ev.clientX;
        pointerDownY = ev.clientY;
        pointerDownButton = 0;
      } else {
        pointerDownButton = -1;
      }
    };

    /** Set a click-to-walk target, routing across bridges when the line crosses water. */
    const walkToCanvasPoint = (pt: THREE.Vector3) => {
      const waypoints = routeWalkTarget(heroPosRef.current.x, heroPosRef.current.z, pt.x, pt.z);
      if (waypoints.length === 0) {
        heroPosRef.current.targetX = null;
        heroPosRef.current.targetZ = null;
        heroPosRef.current.path = [];
        return;
      }
      const [first, ...rest] = waypoints;
      heroPosRef.current.targetX = first.x;
      heroPosRef.current.targetZ = first.z;
      heroPosRef.current.path = rest;
    };

    const onCanvasClick = (ev: MouseEvent) => {
      if (pointerDownButton === 0) {
        const dragDist = Math.hypot(ev.clientX - pointerDownX, ev.clientY - pointerDownY);
        if (dragDist >= 5) return;
      }
      getNormalizedPointer(ev);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(runtime.pickableObjects, true);
      if (hits.length > 0) {
        const entityId = hits[0].object.userData.entityId as string | undefined;
        if (entityId) {
          // A hologram has no body to reach: the hand passes through it.
          if (isHologramEntityId(entityId)) {
            setWorldRefusal(CIVIC_HOLOGRAM_REFUSAL);
            return;
          }
          // The duty posts are not part of the pre-vetting world; let clicks
          // fall through to walking rather than showing a Sovereign fallback.
          if (!(entityId.startsWith('entity_civic_post_') && !campaignRef.current.vetting.completed)) {
            selectEntityCallbackRef.current(entityId);
          }
          return;
        }
      }
      // Single click on open ground walks there; double-click still works too.
      const groundHits = raycaster.intersectObjects([mainIsland, civicIsland, stoneBridge, asylumIsland, asylumBridge], false);
      if (groundHits.length > 0) {
        walkToCanvasPoint(groundHits[0].point);
        audioEngine.playWorldCue('ground_click', { pan: pointer.x });
      }
    };

    const onCanvasDblClick = (ev: MouseEvent) => {
      if (pointerDownButton === 0) {
        const dragDist = Math.hypot(ev.clientX - pointerDownX, ev.clientY - pointerDownY);
        if (dragDist >= 5) return;
      }
      getNormalizedPointer(ev);
      raycaster.setFromCamera(pointer, camera);
      const pickHits = raycaster.intersectObjects(runtime.pickableObjects, true);
      if (pickHits.length > 0) {
        const entityId = pickHits[0].object.userData.entityId as string | undefined;
        if (entityId) {
          if (isHologramEntityId(entityId)) {
            setWorldRefusal(CIVIC_HOLOGRAM_REFUSAL);
            return;
          }
          if (!(entityId.startsWith('entity_civic_post_') && !campaignRef.current.vetting.completed)) {
            selectEntityCallbackRef.current(entityId);
          }
          // Double-clicking a character/building must never walk under it.
          return;
        }
      }
      const groundHits = raycaster.intersectObjects([mainIsland, civicIsland, stoneBridge, asylumIsland, asylumBridge], false);
      if (groundHits.length > 0) {
        walkToCanvasPoint(groundHits[0].point);
        audioEngine.playWorldCue('ground_click', { pan: pointer.x });
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('click', onCanvasClick);
    renderer.domElement.addEventListener('dblclick', onCanvasDblClick);

    // Safe Keyboard Bindings (never intercepting App.tsx m/p/Escape/F5 or modal inputs)
    // The non-modal Examinator bubbles carry data-world-overlay="true" and must
    // not freeze WASD (the old role="dialog" guard locked movement at spawn).
    const isWorldInputBlocked = () => {
      if (typeof document === 'undefined') return false;
      if (document.body.dataset.state && document.body.dataset.state !== 'playing') return true;
      return Boolean(document.querySelector('[role="dialog"]:not([data-world-overlay="true"])'));
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (isWorldInputBlocked()) {
        pressedKeysRef.current.clear();
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const targetEl = e.target as HTMLElement | null;
      const tag = targetEl?.tagName;
      if (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        targetEl?.isContentEditable
      ) {
        return;
      }

      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
        if (k.startsWith('arrow')) e.preventDefault();
        pressedKeysRef.current.add(k);
        heroPosRef.current.targetX = null;
        heroPosRef.current.targetZ = null;
        heroPosRef.current.path = [];
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      pressedKeysRef.current.delete(e.key.toLowerCase());
    };

    const onWindowBlur = () => {
      pressedKeysRef.current.clear();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onWindowBlur);

    // Reduced-Motion tracking
    let reducedMotion = prefersReducedMotion();
    const motionQuery =
      typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    const onMotionChange = (ev: MediaQueryListEvent) => {
      reducedMotion = ev.matches;
    };
    if (motionQuery) {
      if (typeof motionQuery.addEventListener === 'function') {
        motionQuery.addEventListener('change', onMotionChange);
      } else if (typeof motionQuery.addListener === 'function') {
        motionQuery.addListener(onMotionChange);
      }
    }

    // ==================== Wave 6 — build & load textured surfaces ====================
    // 1) Nocturne back-bar mural. A framed vertical plane on the free right bay
    //    of the back wall (x 0.07..1.40, y 1.03..2.85 local, 7 mm proud of the
    //    wall face at z −1.23): behind the shelves, still, bottles and Tapster,
    //    never in front of them or of the billboard labels. The brass surround
    //    and dark backing are static; only the plane's material gets the map.
    const nocturneMural = new THREE.Group();
    nocturneMural.name = 'nocturne_back_bar_mural';
    const muralW = 1.33;
    const muralH = 1.82;
    const muralX = 0.735;
    const muralY = 1.94;
    const muralZ = -1.214;
    const muralBacking = new THREE.Mesh(
      new THREE.BoxGeometry(muralW + 0.12, muralH + 0.12, 0.02),
      new THREE.MeshStandardMaterial({ color: 0x1c1318, roughness: 0.9, metalness: 0.04 }),
    );
    muralBacking.position.set(muralX, muralY, muralZ - 0.016);
    nocturneMural.add(muralBacking);
    const muralMaterial = new THREE.MeshStandardMaterial({
      color: 0x2b2026,
      roughness: 0.84,
      metalness: 0.02,
    });
    const muralPlane = new THREE.Mesh(new THREE.PlaneGeometry(muralW, muralH), muralMaterial);
    muralPlane.name = 'nocturne_back_bar_mural_plane';
    muralPlane.position.set(muralX, muralY, muralZ);
    nocturneMural.add(muralPlane);
    const muralFrameZ = muralZ + 0.014;
    const muralFrameT = 0.05;
    const muralFrameD = 0.05;
    const muralTopBar = new THREE.Mesh(
      new THREE.BoxGeometry(muralW + muralFrameT * 2, muralFrameT, muralFrameD),
      brassMat,
    );
    muralTopBar.position.set(muralX, muralY + muralH / 2 + muralFrameT / 2, muralFrameZ);
    const muralBottomBar = new THREE.Mesh(
      new THREE.BoxGeometry(muralW + muralFrameT * 2, muralFrameT, muralFrameD),
      brassMat,
    );
    muralBottomBar.position.set(muralX, muralY - muralH / 2 - muralFrameT / 2, muralFrameZ);
    const muralLeftBar = new THREE.Mesh(
      new THREE.BoxGeometry(muralFrameT, muralH, muralFrameD),
      brassMat,
    );
    muralLeftBar.position.set(muralX - muralW / 2 - muralFrameT / 2, muralY, muralFrameZ);
    const muralRightBar = new THREE.Mesh(
      new THREE.BoxGeometry(muralFrameT, muralH, muralFrameD),
      brassMat,
    );
    muralRightBar.position.set(muralX + muralW / 2 + muralFrameT / 2, muralY, muralFrameZ);
    nocturneMural.add(muralTopBar, muralBottomBar, muralLeftBar, muralRightBar);
    nocturneGroup.add(nocturneMural);
    loadWorldTexture('nocturneBarMural', (texture) => {
      muralMaterial.map = texture;
      muralMaterial.emissiveMap = texture;
      muralMaterial.emissive.setHex(0xfff1dc);
      muralMaterial.emissiveIntensity = 0.34;
      muralMaterial.color.setHex(0xffffff);
      muralMaterial.needsUpdate = true;
    });

    // 2) Nocturne gilded bronze on the existing bar front (a back-to-front
    //    material swap; the red oxblood fallback is shown until it loads).
    loadWorldTexture('nocturneBarBronze', (texture) => {
      const bronzeMat = new THREE.MeshStandardMaterial({
        map: texture,
        color: 0xffffff,
        roughness: 0.46,
        metalness: 0.32,
        emissive: new THREE.Color(0xfff0d8),
        emissiveMap: texture,
        emissiveIntensity: 0.2,
      });
      bronzeMat.name = 'nocturne_bar_front_bronze';
      nocturneBarFront.material = bronzeMat;
    });

    // 3) Arena sand: swap the existing sandFloor material so the sheet sits on
    //    the real floor cylinder (no flush overlay, no z-fighting; blood pools
    //    at y 0.173, pennants and spectators keep their coordinates).
    loadWorldTexture('arenaSand', (texture) => {
      const texturedSand = new THREE.MeshStandardMaterial({
        map: texture,
        color: 0xffffff,
        roughness: 0.96,
        metalness: 0.0,
      });
      texturedSand.name = 'arena_sand_textured_floor';
      sandFloor.material = texturedSand;
    });

    // 4) Palace / civic plaza paving: a clean dedicated apron slab at the foot
    //    of the palace steps, 4.4 × 2.2 m, top at y 0.07 above the ley road
    //    (top 0.045/0.06), z −1.15..1.05 — short of the nearest pavilion
    //    (chemist/executioner z 4.0) and clear of the Examinator at (−2.75, 0.95).
    //    It is not named 'walkable_ground', so click-to-walk still hits the
    //    island beneath it.
    const palacePlazaApron = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 0.06, 2.2),
      marbleMat,
    );
    palacePlazaApron.name = 'palace_plaza_marble_apron';
    palacePlazaApron.position.set(0, 0.04, -0.05);
    palacePlazaApron.receiveShadow = receiveShadow;
    scene.add(palacePlazaApron);
    loadWorldTexture('marblePaving', (texture) => {
      // The opus sectile sheet is ivory-bright; tone it down a touch so the
      // plaza glows without outshining the Examinator and the palace holo.
      const pavingMat = new THREE.MeshStandardMaterial({
        map: texture,
        color: 0xd9d2c1,
        roughness: 0.7,
        metalness: 0.1,
      });
      pavingMat.name = 'palace_plaza_marble_apron_textured';
      palacePlazaApron.material = pavingMat;
    });

    // 5) Oxblood damask on the existing crimson standards: the two Basilica
    //    nave banners and the four Nocturne banners (wall + entry cloths).
    loadWorldTexture('oxbloodDamask', (texture) => {
      const damaskMat = new THREE.MeshStandardMaterial({
        map: texture,
        color: 0xffffff,
        roughness: 0.86,
        metalness: 0.06,
        emissive: new THREE.Color(0xfff0e0),
        emissiveMap: texture,
        emissiveIntensity: 0.26,
      });
      damaskMat.name = 'oxblood_damask_banner_cloth';
      for (const banner of wave6DamaskBanners) banner.material = damaskMat;
    });

    // 6) Basalt ashlar on the Marble columbarium back wall behind the niche grid.
    loadWorldTexture('basaltAshlar', (texture) => {
      const ashlarMat = new THREE.MeshStandardMaterial({
        map: texture,
        color: 0xffffff,
        roughness: 0.9,
        metalness: 0.06,
      });
      ashlarMat.name = 'columbarium_basalt_ashlar_textured';
      columbariumWall.material = ashlarMat;
      // W2-PALACE-01: the Palatium hall face shares the same chiselled ashlar
      // texture (no new asset) so the throne sits in front of cut basalt.
      palaceHallFaceMat.map = texture;
      palaceHallFaceMat.color.setHex(0xffffff);
      palaceHallFaceMat.needsUpdate = true;
      palaceHallFaceMat.name = 'palace_hall_basalt_ashlar_textured';
      containerRef.current?.setAttribute('data-palace-hall-ashlar', '1');
    });

    // ==================== Wave 18 — four more surfaces ====================
    // 7) Asylum Isle: black-violet eye-mandala opus sectile over the court disc.
    loadWorldTexture('asylumMindwebMosaic', (texture) => {
      const mosaicMat = new THREE.MeshStandardMaterial({
        map: texture,
        color: 0xffffff,
        roughness: 0.86,
        metalness: 0.12,
        emissive: new THREE.Color(0x1f6f74),
        emissiveMap: texture,
        emissiveIntensity: 0.18,
      });
      mosaicMat.name = 'asylum_court_mindweb_mosaic';
      // The cylinder's 0.2 m side would stretch the 1024² sheet ≈111:1 — give
      // the rim its own patinated-bronze material and keep the mosaic for the cap.
      const rim = createSurfaceMat(0x22343a, 0.88, 0.12);
      asylumCourt.material = [rim, mosaicMat, rim]; // three: side, top cap, bottom cap
    });

    // 8) Chancery of the Veil: violet velvet with gold star-and-eye thread.
    loadWorldTexture('chanceryVeilVelvet', (texture) => {
      const velvetMat = new THREE.MeshStandardMaterial({
        map: texture,
        color: 0xffffff,
        roughness: 0.9,
        metalness: 0.05,
        emissive: new THREE.Color(0xd8ccff),
        emissiveMap: texture,
        emissiveIntensity: 2.0,
      });
      velvetMat.name = 'chancery_veil_velvet_wall';
      chanceryBackWall.material = velvetMat;
    });

    // 9) Mädchen yard: ivory/charcoal/crimson drill-floor inlay.
    loadWorldTexture('madchenDrillFloor', (texture) => {
      const drillMat = new THREE.MeshStandardMaterial({
        map: texture,
        color: 0xe8e0d2,
        roughness: 0.58,
        metalness: 0.14,
      });
      drillMat.name = 'madchen_drill_floor_inlay';
      madchenYardFloor.material = drillMat;
    });

    // 10) Palatium steps: imperial porphyry with eagle-and-laurel inlay.
    loadWorldTexture('palacePorphyry', (texture) => {
      const porphyryMat = new THREE.MeshStandardMaterial({
        map: texture,
        color: 0xffffff,
        roughness: 0.58,
        metalness: 0.18,
        emissive: new THREE.Color(0x2a0c10),
        emissiveMap: texture,
        emissiveIntensity: 0.14,
      });
      porphyryMat.name = 'palace_steps_imperial_porphyry';
      palaceSteps.material = porphyryMat;
      // W2-PALACE-01: the plinth keeps its basalt top; porphyry is a bordered
      // inlay (4.4 × 2.0 m, one eagle panel across) instead of a full pile.
      const inlayTex = texture.clone();
      inlayTex.repeat.set(1, 0.46);
      inlayTex.needsUpdate = true;
      wave6Textures.push(inlayTex);
      const porphyryInlayMat = new THREE.MeshStandardMaterial({
        map: inlayTex,
        color: 0xffffff,
        roughness: 0.58,
        metalness: 0.18,
        emissive: new THREE.Color(0x2a0c10),
        emissiveMap: inlayTex,
        emissiveIntensity: 0.14,
      });
      porphyryInlayMat.name = 'acropolis_plinth_imperial_porphyry_inlay';
      palaceInlay.material = porphyryInlayMat;
    });

    // Animation & Render Loop (ALWAYS scheduled, post-render adaptive cooldown under software WebGL)
    let rafId = 0;
    let cooldownTimerId = 0;
    let disposed = false;
    let lastRenderEnd = 0;
    let lastRenderDuration = 0;
    // Renderer telemetry (perf budget): sampled after render at most once per
    // ~1s, never every frame, and published on the world container for E2E.
    let lastPerfPublishAt = 0;
    const WORLD_PERF_ATTRS = [
      'data-world-draw-calls',
      'data-world-triangles',
      'data-world-lines',
      'data-world-points',
      'data-world-geometries',
      'data-world-textures',
      'data-world-perf-at',
    ] as const;
    const publishWorldPerfTelemetry = (nowMs: number) => {
      const el = containerRef.current;
      if (!el) return;
      const info = renderer.info;
      el.setAttribute('data-world-draw-calls', String(info.render.calls));
      el.setAttribute('data-world-triangles', String(info.render.triangles));
      el.setAttribute('data-world-lines', String(info.render.lines));
      el.setAttribute('data-world-points', String(info.render.points));
      el.setAttribute('data-world-geometries', String(info.memory.geometries));
      el.setAttribute('data-world-textures', String(info.memory.textures));
      el.setAttribute('data-world-perf-at', String(Math.round(nowMs)));
    };

    const renderFrame = () => {
      if (disposed) return;
      const renderStart = performance.now();
      renderer.render(scene, camera);
      const renderEnd = performance.now();
      lastRenderEnd = renderEnd;
      lastRenderDuration = Math.max(0, renderEnd - renderStart);
    };
    renderOnceRef.current = renderFrame;

    // Seed initial peaceful poses cleanly for frame 0
    syncSimulatorPosesAndStates();

    // ── Wave 8C ink-outline budget ──────────────────────────────────────────
    // Static outlines merge into one scene-space LineSegments bucket; animated
    // or visibility-toggled outlines stay per-mesh and hide at overview range
    // (hysteretic 32/26 m LOD). Async GLBs are merged by the renderOnce wrapper.
    inkDynamicRoots.push(
      ...staticRigs.map((rig) => rig.root),
      ...arenaCrowdBobbers.map((bobber) => bobber.mesh),
      arenaHoloRing,
      holoSphere,
      holoRing1,
      holoRing2,
      bftCore,
      ...officeAnimations.flatMap((sigil) => [sigil.pivot, sigil.ring]),
      ...(officinaAnimations
        ? [
            (officinaAnimations as OfficinaAnimations).holoPivot,
            (officinaAnimations as OfficinaAnimations).pedigreePivot,
          ]
        : []),
      ...civicPostAnimations.flatMap((post) => [post.ring, post.crystal]),
      ...marbleShrouds,
      marbleFlameOuter,
      marbleFlameInner,
      ...chancerySlots,
      ...chanceryCandleFlames,
      ...nocturneCandleFlames,
      roseGlow,
      aetherCore,
      ...aetherGyroRings,
      ...aetherCandleFlames,
    );
    inkBudget = new InkOutlineBudget({ target: scene, dynamicRoots: inkDynamicRoots });
    inkBudget.ingest(scene);
    inkOutlineLod = new InkOutlineLodController(
      collectInkOutlineLines(inkDynamicRoots, { skipInvisible: false }).lines,
    );
    renderOnceRef.current = () => {
      if (disposed) return;
      inkBudget?.ingest(scene);
      renderFrame();
    };
    renderFrame();

    let lastSimNow = lastRenderEnd || performance.now();

    const scheduleNextTick = (delayMs?: number) => {
      if (disposed) return;
      if (cooldownTimerId) {
        window.clearTimeout(cooldownTimerId);
        cooldownTimerId = 0;
      }
      if (!isSoftwareGl) {
        rafId = window.requestAnimationFrame(animate);
        return;
      }
      const waitMs = Math.max(
        16,
        Math.round(delayMs ?? computeSoftwareGlCooldownMs(lastRenderDuration)),
      );
      cooldownTimerId = window.setTimeout(() => {
        cooldownTimerId = 0;
        if (!disposed) {
          rafId = window.requestAnimationFrame(animate);
        }
      }, waitMs);
    };

    const animate = (now: number) => {
      if (disposed) return;

      if (shouldThrottleSoftwareFrame(now, lastRenderEnd, lastRenderDuration, isSoftwareGl)) {
        const remainingMs = computeSoftwareGlCooldownMs(lastRenderDuration) - (now - lastRenderEnd);
        scheduleNextTick(remainingMs);
        return;
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - lastSimNow) / 1000));
      lastSimNow = now;
      simElapsed += dt;

      // Wave 118 Lane B: open a requested citadel stage (once per nonce) and
      // advance the one in flight before anything else reads the cast.
      const requestedStage = stageRequestRef.current;
      if (requestedStage && requestedStage.nonce !== lastStageNonce && !stageRuntime) {
        const dynNow = runtime.dynamic;
        if (dynNow) {
          lastStageNonce = requestedStage.nonce;
          beginCitadelStage(dynNow, requestedStage);
        }
      }
      if (stageRuntime) advanceCitadelStage();

      // 0a) Acta Diurna — re-etch the bronze face when its lines change.
      // The inscription is pure; equal keys mean equal lines, so the face is
      // only repainted on a real record change (cycle, chronicle, war,
      // dispatch). The wipe runs left→right over ACTA_ETCH_SECONDS: the old
      // bronze to the right of the line, the new cut to the left, a molten
      // wet-brass edge in between. Reduced motion commits at once, no lift.
      if (actaFaceCampaign !== campaignRef.current) {
        actaFaceCampaign = campaignRef.current;
        const nextActa = actaDiurnaInscription(actaFaceCampaign);
        if (nextActa.key !== actaEtch.key) {
          actaEtch.key = nextActa.key;
          actaEtch.lines = nextActa.lines;
          container.setAttribute('data-acta-face-key', nextActa.key);
          container.setAttribute('data-acta-face-lines', JSON.stringify(nextActa.lines));
          if (actaFaceCtx && actaNextCtx && actaPrevCtx && !reducedMotion) {
            actaPrevCtx.drawImage(actaFaceCanvas, 0, 0);
            paintActaFace(actaNextCtx, nextActa.lines);
            actaEtch.etching = true;
            actaEtch.startedAt = simElapsed;
          } else {
            commitActaFace(nextActa.lines);
            actaEtch.etching = false;
            actaFaceMat.emissiveIntensity = ACTA_FACE_BASE_GLOW;
          }
        }
      }
      if (actaEtch.etching && actaFaceCtx) {
        const etchT = Math.min(1, Math.max(0, (simElapsed - actaEtch.startedAt) / ACTA_ETCH_SECONDS));
        if (etchT >= 1 || reducedMotion) {
          commitActaFace(actaEtch.lines);
          actaEtch.etching = false;
          actaFaceMat.emissiveIntensity = ACTA_FACE_BASE_GLOW;
        } else {
          const eased = etchT * etchT * (3 - 2 * etchT);
          const sweepX = -30 + eased * (ACTA_FACE_W + 60);
          actaFaceCtx.drawImage(actaPrevCanvas, 0, 0);
          actaFaceCtx.save();
          actaFaceCtx.beginPath();
          actaFaceCtx.rect(0, 0, Math.max(0, sweepX), ACTA_FACE_H);
          actaFaceCtx.clip();
          actaFaceCtx.drawImage(actaNextCanvas, 0, 0);
          actaFaceCtx.restore();
          const edge = actaFaceCtx.createLinearGradient(sweepX - 26, 0, sweepX + 26, 0);
          edge.addColorStop(0, 'rgba(255, 214, 140, 0)');
          edge.addColorStop(0.5, 'rgba(255, 228, 170, 0.85)');
          edge.addColorStop(1, 'rgba(255, 214, 140, 0)');
          actaFaceCtx.fillStyle = edge;
          actaFaceCtx.fillRect(sweepX - 26, 0, 52, ACTA_FACE_H);
          actaFaceTexture.needsUpdate = true;
          actaFaceMat.emissiveIntensity = ACTA_FACE_BASE_GLOW + 0.55 * (1 - etchT);
        }
      }

      // 0) Advance the live Amphitheatrum duel on the same reduced-motion-aware
      // clock. Its cues feed the existing pooled VFX manager and its pose state
      // is copied to the rigs every frame before their skeletal mixers update.
      const arenaVfxCues = arenaDuelSim.step(reducedMotion ? dt * 0.25 : dt);
      for (const cue of arenaVfxCues) {
        if (cue.kind === 'slashArc') {
          vfxManager.spawnSlashArc({ origin: cue.origin, directionYaw: cue.directionYaw, element: cue.element, scale: cue.scale, duration: cue.duration });
        } else if (cue.kind === 'projectile') {
          vfxManager.spawnProjectile({ from: cue.from, to: cue.to, element: cue.element, speed: cue.speed, arcHeight: cue.arcHeight });
        } else if (cue.kind === 'hitBurst') {
          vfxManager.spawnHitBurst({ position: cue.position, element: cue.element, count: cue.count, speed: cue.speed });
        } else if (cue.kind === 'shockwaveRing') {
          vfxManager.spawnShockwaveRing({ position: cue.position, element: cue.element, maxRadius: cue.maxRadius });
        } else if (cue.kind === 'callout') {
          vfxManager.spawnFloatingCallout({ position: cue.position, text: cue.text, color: cue.color, duration: cue.duration });
        }
      }
      syncSimulatorPosesAndStates();

      // 1) Animate Palace Planetary Hologram & Council BFT Core
      const holoRate = reducedMotion ? 0.25 : 1.0;
      holoSphere.rotation.y += dt * 0.45 * holoRate;
      holoRing1.rotation.z += dt * 0.35 * holoRate;
      holoRing2.rotation.x -= dt * 0.28 * holoRate;
      bftCore.rotation.y -= dt * 0.9 * holoRate;
      bftCore.position.y = 1.85 + Math.sin(simElapsed * 2.2) * 0.1 * holoRate;
      arenaHoloRing.rotation.z += dt * 0.4 * holoRate;
      // 1b) The five office sigils: slow orbit, bob and a breathing holo ring.
      for (const sigil of officeAnimations) {
        sigil.pivot.rotation.y = simElapsed * sigil.spin * holoRate + sigil.phase;
        const sigilBob = 1.62 + Math.sin(simElapsed * 1.6 + sigil.phase) * 0.07 * (reducedMotion ? 0.2 : 1);
        sigil.pivot.position.y = sigilBob + ((sigil.baseY ?? 1.62) - 1.62);
        sigil.ring.rotation.z = simElapsed * 0.45 * sigil.direction * holoRate;
        sigil.ring.scale.setScalar(
          1 + Math.sin(simElapsed * 2.0 + sigil.phase) * 0.07 * (reducedMotion ? 0.2 : 1)
        );
      }
      for (const post of civicPostAnimations) {
        post.ring.rotation.z = simElapsed * 0.7 * holoRate;
        post.ring.scale.setScalar(
          1 + Math.sin(simElapsed * 2.1 + post.phase) * 0.06 * (reducedMotion ? 0.2 : 1),
        );
        post.crystal.rotation.y = simElapsed * 0.8 * holoRate + post.phase;
        post.crystal.position.y =
          1.57 + Math.sin(simElapsed * 1.8 + post.phase) * 0.07 * (reducedMotion ? 0.2 : 1);
      }
      // 1c) Officina Generis — the gene-vat breathes only while the trait
      // standard is in force (2.4 s sine, emissive 0.65–0.95; opacity on
      // software GL). A cold standard is a dark cylinder. The holo skull and
      // five-node pedigree drift on holoRate; reduced motion damps them.
      if (officinaAnimations) {
        const heated = campaignRef.current.eugenicsPolicy?.active === true;
        const vatPulse = 0.5 + 0.5 * Math.sin((simElapsed * Math.PI * 2) / 2.4);
        applyVatGlow(
          officinaAnimations.vatGlassMat,
          heated,
          reducedMotion
            ? isSoftwareGl
              ? 0.34
              : 0.8
            : isSoftwareGl
              ? 0.26 + vatPulse * 0.14
              : 0.65 + vatPulse * 0.3,
        );
        officinaAnimations.holoPivot.position.y =
          1.3 + Math.sin(simElapsed * 1.7) * 0.035 * (reducedMotion ? 0.2 : 1);
        officinaAnimations.holoPivot.rotation.y = Math.sin(simElapsed * 0.6) * 0.4 * holoRate;
        officinaAnimations.holoRing.rotation.z = simElapsed * 0.55 * holoRate;
        officinaAnimations.pedigreePivot.rotation.y = simElapsed * 0.8 * holoRate;
        officinaAnimations.pedigreePivot.position.y =
          1.32 + Math.sin(simElapsed * 1.9 + 0.6) * 0.025 * (reducedMotion ? 0.2 : 1);
        for (const ctrl of officinaControllers) ctrl.update(dt, simElapsed, reducedMotion);
      }

      // 1d) The Chancery of the Veil — live walls: the lit Cursus Honorum seat
      // follows currentOfficeId; the chiselled lacuna plaques, witness strip and
      // witness tablet follow campaign.damnatio (material swaps only, no rebuild).
      if (chancerySlots.length > 0) {
        const chanceryOfficeNow = chanceryOfficeId(campaignRef.current);
        if (chanceryOfficeNow !== chanceryLitOfficeId) {
          chanceryLitOfficeId = chanceryOfficeNow;
          const litSeatNow = Math.max(
            0,
            cursusHonorumSeats(chanceryOfficeNow).findIndex((seat) => seat.lit),
          );
          for (let i = 0; i < chancerySlots.length; i += 1) {
            const plaque = chancerySlots[i];
            plaque.material = i === litSeatNow ? chanceryLitMat : chanceryBrassDimMat;
            plaque.scale.setScalar(i === litSeatNow ? 1.12 : 1);
          }
        }
        const lacunaNow = chanceryLacuna(campaignRef.current);
        if (lacunaNow.chiselled !== chanceryLacunaChiselled) {
          chanceryLacunaChiselled = lacunaNow.chiselled;
          for (let i = 0; i < chanceryLacunaSlots.length; i += 1) {
            chanceryLacunaSlots[i].material =
              i < lacunaNow.chiselled ? chanceryChiselledMat : chanceryBrassDimMat;
          }
        }
        chanceryWitnessMat.opacity =
          (chanceryLacunaChiselled > 0 ? 0.86 : 0.38) +
          Math.sin(simElapsed * 2.2) * 0.06 * (reducedMotion ? 0.2 : 1);
        chanceryWitnessMat.color.setHex(chanceryLacunaChiselled > 0 ? 0x3ee8d2 : 0x2b7a76);
        chanceryMapMat.opacity =
          0.7 + Math.sin(simElapsed * 1.9) * 0.09 * (reducedMotion ? 0.25 : 1);
        if (chanceryLitMat instanceof THREE.MeshStandardMaterial) {
          chanceryLitMat.emissiveIntensity =
            1.35 + Math.sin(simElapsed * 2.2) * 0.25 * (reducedMotion ? 0.25 : 1);
        }
        for (let i = 0; i < chanceryCandleFlames.length; i += 1) {
          chanceryCandleFlames[i].scale.y =
            1 + Math.sin(simElapsed * 6.2 + i * 1.7) * 0.14;
        }
      }

      // 2) Living amphitheatre: skeletal duel, crowd gestures and rings
      marbleLattice.rotation.y = simElapsed * 0.16 * holoRate;
      marbleLattice.position.y = 1.4 + Math.sin(simElapsed * 1.3) * 0.03;
      marbleFlameOuter.scale.y = 1 + Math.sin(simElapsed * 5.4) * 0.12;
      marbleFlameOuter.rotation.y = simElapsed * 0.7 * holoRate;
      marbleFlameInner.scale.y = 1 + Math.sin(simElapsed * 6.6 + 0.6) * 0.16;
      murmilloCtrl.update(dt, simElapsed, reducedMotion);
      retiariusCtrl.update(dt, simElapsed, reducedMotion);
      arenaLionCtrl.update(dt, simElapsed, reducedMotion);
      for (const bobber of arenaCrowdBobbers) {
        bobber.mesh.position.y =
          bobber.baseY + Math.sin(simElapsed * 2.1 + bobber.phase) * 0.055 * holoRate;
      }
      for (const mobSign of arenaMobSigns) {
        mobSign.sign.rotation.x =
          Math.sin(simElapsed * 2.3 + mobSign.phase) * 0.035 * holoRate;
        mobSign.sign.rotation.z =
          Math.sin(simElapsed * 1.4 + mobSign.phase * 0.7) * 0.046 * holoRate;
      }
      for (const asylumCtrl of asylumActorControllers) {
        asylumCtrl.update(dt, simElapsed, reducedMotion);
      }
      // 2b) The Nocturne: the holo dice breathe and spin; chandelier/table
      // candle flames flicker on the same reduced-motion-aware clock.
      nocturneHoloPivot.rotation.y = simElapsed * 0.55 * holoRate;
      nocturneHoloPivot.position.y =
        1.05 + Math.sin(simElapsed * 1.8) * 0.035 * (reducedMotion ? 0.2 : 1);
      nocturneHoloMini.rotation.y = -simElapsed * 0.7 * holoRate;
      nocturneHoloMini.position.y =
        1.02 + Math.sin(simElapsed * 2.1 + 1.2) * 0.03 * (reducedMotion ? 0.2 : 1);
      for (const flame of nocturneCandleFlames) {
        flame.scale.y = 1 + Math.sin(simElapsed * 5.2 + flame.position.x * 9) * 0.16;
      }
      // 2c) The Aetherium: the faceted core spins and bobs above the ring
      // pool, the three brass gyroscope rings counter-rotate, and the
      // candles gutter. All on the same reduced-motion-aware clock.
      aetherCore.rotation.y = simElapsed * 0.22 * holoRate;
      aetherCoreMesh.rotation.y = simElapsed * 0.5 * holoRate;
      aetherCoreMesh.rotation.x = Math.sin(simElapsed * 0.6) * 0.18 * (reducedMotion ? 0.25 : 1);
      aetherCore.position.y =
        aetherCoreBaseY + Math.sin(simElapsed * 1.2) * 0.07 * (reducedMotion ? 0.2 : 1);
      for (let i = 0; i < aetherGyroRings.length; i += 1) {
        aetherGyroRings[i].rotation.x =
          aetherRingTilt[i][0] + simElapsed * (0.36 + i * 0.13) * holoRate;
        aetherGyroRings[i].rotation.y =
          aetherRingTilt[i][1] + simElapsed * (0.21 + i * 0.09) * holoRate;
      }
      for (const flame of aetherCandleFlames) {
        flame.scale.y = 1 + Math.sin(simElapsed * 5.6 + flame.position.x * 11) * 0.16;
      }
      // 2d) The Mädchen Yard: the Vanguard's holo ring drifts and tilts on the
      // same reduced-motion-aware clock.
      if (madchenHoloRings.length === 2) {
        madchenHoloRings[0].rotation.y = Math.sin(simElapsed * 0.55) * 0.34 * holoRate;
        madchenHoloRings[0].rotation.x = Math.sin(simElapsed * 0.4 + 0.7) * 0.14 * holoRate;
        madchenHoloRings[0].position.y =
          2.22 + Math.sin(simElapsed * 1.1) * 0.05 * (reducedMotion ? 0.2 : 1);
        madchenHoloRings[1].rotation.y = -Math.sin(simElapsed * 0.7 + 0.4) * 0.26 * holoRate;
        madchenHoloRings[1].position.y =
          2.22 + Math.sin(simElapsed * 1.35 + 1.2) * 0.06 * (reducedMotion ? 0.2 : 1);
        madchenHoloCore.rotation.y = simElapsed * 0.9 * holoRate;
        madchenHoloCore.position.y =
          2.22 + Math.sin(simElapsed * 1.5 + 0.6) * 0.08 * (reducedMotion ? 0.2 : 1);
      }

      // 3) Sovereign WASD / Double-click Locomotion + Dynamic NPC Crowd & Hound
      const dyn = runtime.dynamic;
      if (dyn) {
        if (isWorldInputBlocked() || stageRuntime) pressedKeysRef.current.clear();
        const step = computeSovereignStep({
          x: heroPosRef.current.x,
          z: heroPosRef.current.z,
          targetX: heroPosRef.current.targetX,
          targetZ: heroPosRef.current.targetZ,
          yaw: heroPosRef.current.yaw,
          pressedKeys: pressedKeysRef.current,
          dt,
        });
        heroPosRef.current.x = step.x;
        heroPosRef.current.z = step.z;
        heroPosRef.current.yaw = step.yaw;
        heroPosRef.current.targetX = step.targetX;
        heroPosRef.current.targetZ = step.targetZ;
        // A bridge-routed click advances to its next waypoint on arrival.
        if (step.targetX === null && step.targetZ === null && heroPosRef.current.path.length > 0) {
          const nextWaypoint = heroPosRef.current.path.shift()!;
          heroPosRef.current.targetX = nextWaypoint.x;
          heroPosRef.current.targetZ = nextWaypoint.z;
        }

        dyn.sovereignGroup.position.set(step.x, step.y, step.z);
        dyn.sovereignRig.root.rotation.y = step.yaw;
        if (step.moving) {
          footstepClock += dt;
          if (footstepClock >= 0.4) {
            footstepClock = 0;
            audioEngine.playWorldCue('footstep');
          }
        } else {
          footstepClock = 0;
        }
        const currentZone = worldZoneFor(step.x, step.z);
        const zoneCue = nextZoneCue(lastWorldZone, currentZone);
        if (zoneCue) audioEngine.playWorldCue('zone', { zone: zoneCue });
        lastWorldZone = currentZone;

        // The Vetting Agent watches the sovereign in real time; proximity wakes
        // the speech-bubble interrogation (the overlay reads nearExaminator).
        const toExaminatorX = step.x - VETTING_AGENT_POS[0];
        const toExaminatorZ = step.z - VETTING_AGENT_POS[1];
        if (examinatorModel) {
          examinatorModel.rotation.y = Math.atan2(toExaminatorX, toExaminatorZ);
          examinatorModel.position.y =
            0.02 + Math.sin(simElapsed * 1.4) * 0.022 * (reducedMotion ? 0.2 : 1);
        }
        const nextNearExaminator =
          Math.hypot(toExaminatorX, toExaminatorZ) <= VETTING_AGENT_INTERACT_RADIUS;
        const sting = examinatorSting(Math.hypot(toExaminatorX, toExaminatorZ), examinatorArmed);
        examinatorArmed = sting.armed;
        if (sting.sting) audioEngine.playWorldCue('examinator');
        if (nextNearExaminator !== nearExaminatorRef.current) {
          nearExaminatorRef.current = nextNearExaminator;
          setNearExaminator(nextNearExaminator);
        }
        const nextNearLibitinarius =
          Math.hypot(step.x - LIBITINARIUS_POS[0], step.z - LIBITINARIUS_POS[1]) <=
          MARBLE_INTERACT_RADIUS;
        if (nextNearLibitinarius !== nearLibitinariusRef.current) {
          nearLibitinariusRef.current = nextNearLibitinarius;
          setNearLibitinarius(nextNearLibitinarius);
        }
        // The Nocturne's tapster cue wakes on the same walk loop. Its radius
        // overlaps neither the Marble's nor the Examinator's (sites ~9.7 m apart).
        const nextNearNocturne =
          Math.hypot(step.x - NOCTURNE_SITE.x, step.z - NOCTURNE_SITE.z) <=
          NOCTURNE_INTERACT_RADIUS;
        if (nextNearNocturne !== nearNocturneRef.current) {
          nearNocturneRef.current = nextNearNocturne;
          setNearNocturne(nextNearNocturne);
        }
        // Flamen Aetheris wakes on the same walk loop, measured against the
        // keeper's own world position beside the lectern (not the chapel).
        const nextNearFlamen =
          Math.hypot(
            step.x - AETHER_FLAMEN_WORLD.x,
            step.z - AETHER_FLAMEN_WORLD.z,
          ) <= AETHER_INTERACT_RADIUS;
        if (nextNearFlamen !== nearFlamenRef.current) {
          nearFlamenRef.current = nextNearFlamen;
          setNearFlamen(nextNearFlamen);
        }
        // The Mädchen Yard lies just east of the Marble, so its prompt wins
        // in the overlap; the Marble bubble yields to it below.
        const nextNearMadchenYard =
          Math.hypot(
            step.x - MADCHEN_YARD_SITE.x,
            step.z - MADCHEN_YARD_SITE.z,
          ) <= MADCHEN_YARD_INTERACT_RADIUS;
        if (nextNearMadchenYard !== nearMadchenYardRef.current) {
          nearMadchenYardRef.current = nextNearMadchenYard;
          setNearMadchenYard(nextNearMadchenYard);
        }

        // AI Drone smooth orbit around Sovereign
        const droneAngle = simElapsed * 1.45 * (reducedMotion ? 0.25 : 1.0);
        dyn.aiDrone.position.set(
          Math.cos(droneAngle) * 0.72,
          1.45 + Math.sin(simElapsed * 3.2) * 0.1 * (reducedMotion ? 0.2 : 1.0),
          Math.sin(droneAngle) * 0.72,
        );
        dyn.aiDrone.rotation.y += dt * 1.8 * (reducedMotion ? 0.25 : 1.0);

        const curSovState = dyn.sovereignCtrl.getState();
        if (curSovState === 'defeat') {
          runtime.sovereignDefeatTimer -= dt;
          if (runtime.sovereignDefeatTimer <= 0) {
            dyn.sovereignCtrl.setState(step.moving ? 'move' : 'idle');
            runtime.sovereignDefeatTimer = 0;
          }
        } else if (curSovState !== 'attack' && curSovState !== 'hit') {
          dyn.sovereignCtrl.setState(step.moving ? 'move' : 'idle');
        }

        // Patrol Citizens, Spouse, Heirs/Wards, Household Hound (zero allocations)
        npcCrowd.update(simElapsed, dyn.citizenSlots.length, dyn.heirMartialFlags);
        applyNpcCrowdPoses(dyn);

        // Battle-bound retinue: the ally, slave and pet already enlisted in
        // Polity fall in behind the Sovereign in a staggered wedge. The old
        // patrol pose was applied above; override it here before the controllers
        // sample their move/idle state. A light smoothing lag sells the walk.
        if (dyn.retinueSlots.length > 0) {
          const followBlend = 1 - Math.exp(-dt * (reducedMotion ? 3.4 : 6.5));
          const stagedForRetinue = stageRuntime;
          for (let i = 0; i < dyn.retinueSlots.length; i += 1) {
            const bound = dyn.retinueSlots[i];
            // A staged actor stands at the site, not in the wedge behind the hero.
            if (
              stagedForRetinue &&
              (bound.slot === stagedForRetinue.attacker || bound.slot === stagedForRetinue.victim)
            ) {
              continue;
            }
            const target = retinueFormationPoint(step.x, step.z, step.yaw, i);
            const beforeX = bound.x;
            const beforeZ = bound.z;
            bound.x += (target.x - beforeX) * followBlend;
            bound.z += (target.z - beforeZ) * followBlend;
            const moving = Math.hypot(bound.x - beforeX, bound.z - beforeZ) > dt * 0.085;
            bound.slot.rig.root.position.set(bound.x, step.y, bound.z);
            bound.slot.rig.root.rotation.y = step.yaw;
            if (bound.slot.ctrl.getState() !== 'attack') {
              bound.slot.ctrl.setState(moving ? 'move' : 'idle');
            }
          }
          // Read-only proof hook for browser tests: after smoothing, every
          // battle-bound follower should remain within the wedge behind the hero.
          if (!stagedForRetinue && simElapsed - lastRetinueDiagnosticAt >= 0.15) {
            lastRetinueDiagnosticAt = simElapsed;
            let maxDistance = 0;
            for (let i = 0; i < dyn.retinueSlots.length; i += 1) {
              const bound = dyn.retinueSlots[i];
              const distance = Math.hypot(bound.x - step.x, bound.z - step.z);
              if (distance > maxDistance) maxDistance = distance;
            }
            container.setAttribute('data-living-retinue-max-distance', maxDistance.toFixed(2));
          }
        }

        for (let i = 0; i < dyn.allControllers.length; i++) {
          const ctrl = dyn.allControllers[i];
          // Wave 118: the staged pair ticks below on the stage's own 0.4×
          // slow clock during a held rung, not on the world's dt.
          if (stageRuntime && (ctrl === stageRuntime.attacker?.ctrl || ctrl === stageRuntime.victim?.ctrl)) continue;
          ctrl.update(dt, simElapsed, reducedMotion);
        }
        if (stageRuntime) {
          const stageDt = dt * stageRuntime.timeScale;
          stageRuntime.attacker?.ctrl.update(stageDt, simElapsed, reducedMotion);
          stageRuntime.victim?.ctrl.update(stageDt, simElapsed, reducedMotion);
        }

        const postSovState = dyn.sovereignCtrl.getState();
        if (postSovState !== lastHudSovState) {
          lastHudSovState = postSovState;
          setSovereignHudState(postSovState);
        }

        if (followRef.current && !stageRuntime) {
          scratchFollowTarget.set(
            dyn.sovereignGroup.position.x,
            dyn.sovereignGroup.position.y + 1.1,
            dyn.sovereignGroup.position.z,
          );
          controls.target.lerp(scratchFollowTarget, 0.12);
        }
      }

      // 4) Advance every high-resolution skeleton after controllers choose
      // idle/move/attack/etc. The mixer animates real bones, not the rig root.
      const skeletal = highResCast.updateAnimations(dt, reducedMotion);
      if (simElapsed - lastSkeletalDiagnosticAt >= 0.2) {
        lastSkeletalDiagnosticAt = simElapsed;
        container.setAttribute('data-highres-skeletal-animators', String(skeletal.animatorCount));
        container.setAttribute('data-highres-skeletal-bones', String(skeletal.animatedBones));
        container.setAttribute('data-highres-skeletal-moving', String(skeletal.movingCount));
        container.setAttribute('data-highres-skeletal-motion', skeletal.maxBoneStep.toFixed(5));
        container.setAttribute('data-highres-skeletal-states', JSON.stringify(skeletal.states));
        container.setAttribute('data-arena-skeletal-state', JSON.stringify({
          phase: arenaDuelSim.getPhase(),
          bout: arenaDuelSim.getBoutCount(),
          murmillo: arenaDuelSim.murmillo.state,
          retiarius: arenaDuelSim.retiarius.state,
          lion: arenaDuelSim.arenaLion.state,
        }));
      }

      // 5) Update Pooled 3D VFX
      vfxManager.update(dt, reducedMotion);
      worldDust.update(dt, simElapsed);
      // Living-world layer: a slow cloud-shadow breath over the key light, a
      // phase-offset shimmer in the braziers and lanterns, and the six damask
      // standards breathing in the salt wind. All absolute and reduced-motion-
      // aware, so they always return to the same sculpted base while paused.
      const livingMood = reducedMotion ? 0.2 : 1;
      // Wave 118: while a citadel stage runs, the stage's dimmed light rig owns
      // these lights (writeStageLighting) — the living-world breath pauses.
      if (!stageRuntime) {
      sunLight.intensity = sunBaseIntensity * (
        1 + (Math.sin(simElapsed * 0.31) * 0.028 + Math.sin(simElapsed * 0.73 + 1.2) * 0.012) * livingMood
      );
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.density = 0.012 * (1 + Math.sin(simElapsed * 0.11 + 0.4) * 0.04 * livingMood);
      }
      for (const pulse of ambientPulseLights) {
        const shimmer =
          Math.sin(simElapsed * pulse.speed + pulse.phase) * 0.62 +
          Math.sin(simElapsed * pulse.speed * 2.37 + pulse.phase * 1.7) * 0.28 +
          Math.sin(simElapsed * pulse.speed * 0.37 + pulse.phase * 0.4) * 0.1;
        pulse.light.intensity = pulse.base * (1 + pulse.amount * shimmer * livingMood);
      }
      for (let i = 0; i < wave6DamaskBanners.length; i++) {
        const banner = wave6DamaskBanners[i];
        const windPhase = i * 1.31;
        banner.rotation.x = (
          Math.sin(simElapsed * 1.35 + windPhase) * 0.05 +
          Math.sin(simElapsed * 0.63 + windPhase * 0.7) * 0.022
        ) * livingMood;
        banner.rotation.z = Math.sin(simElapsed * 0.87 + windPhase * 1.6) * 0.022 * livingMood;
      }
      }
      livingAtmosphere.update(dt, camera, reducedMotion);

      // OrbitControls is paused for the stage: the stage director owns the camera.
      if (!stageRuntime) controls.update();
      // Label LOD: three tiers — district signs persist at any distance (and
      // grow for the overview), office/venue plates appear within 14 m, every
      // other plate within 9.5 m. A label whose centre leaves the canvas safe
      // area is hidden instead of clipping at an edge.
      camera.updateMatrixWorld();
      const labelTanHalfFov = Math.tan((camera.fov * Math.PI) / 360);
      const labelViewportHeight = renderer.domElement.clientHeight || height;
      const labelViewportWidth = renderer.domElement.clientWidth || width;
      const labelViewMatrix = camera.matrixWorldInverse.elements;
      const labelScreenRects: Array<{ label: (typeof labelSprites)[number]; left: number; right: number; top: number; bottom: number; distance: number; viewDepth: number }> = [];
      for (const label of labelSprites) {
        const sprite = label.sprite;
        if (!sprite.parent) continue;
        sprite.getWorldPosition(labelScratch);
        const distance = camera.position.distanceTo(labelScratch);
        // View-space depth (−z) drives the perspective divide. Read it from the
        // camera's inverse world matrix before labelScratch is projected to NDC.
        const viewDepth = -(
          labelViewMatrix[2] * labelScratch.x +
          labelViewMatrix[6] * labelScratch.y +
          labelViewMatrix[10] * labelScratch.z +
          labelViewMatrix[14]
        );
        labelScratch.project(camera);
        const inSafeArea = Math.abs(labelScratch.x) <= 0.93 && Math.abs(labelScratch.y) <= 0.88;
        if (label.kind === 'district') {
          // viewDepth > 0: a sign behind the camera must not count as visible
          // (its projected card rect is a screen-sized phantom that would
          // otherwise collide with — and withdraw — a real venue card).
          sprite.visible = inSafeArea && viewDepth > 0;
          // Far / overview tier (>26 m): original 2.8× baseline raised per
          // label by the legibility floor (fitted-title target em). Near/mid
          // tiers stay at the original 1× / 1.8× scales.
          const scale =
            distance > 26
              ? districtFarScale(viewDepth, labelTanHalfFov, labelViewportHeight, label.titleMetrics.titleSize)
              : distance > 16
                ? 1.8
                : 1;
          sprite.scale.set(2.35 * scale, 0.62 * scale, 1);
        } else if (label.kind === 'venue') {
          // A venue card behind the camera must not stay "visible": its card
          // rect projects to a phantom screen-sized box.
          sprite.visible = inSafeArea && distance <= 14 && viewDepth > 0;
        } else {
          sprite.visible = inSafeArea && distance <= 9.5 && viewDepth > 0;
        }
        if (
          container.getAttribute('data-world-arena-focus') === '1' &&
          label.title !== 'PANEM ET CIRCENSES' &&
          label.title !== 'Amphitheatrum Show'
        ) {
          sprite.visible = false;
        }
        if (worldLabelsHiddenRef.current) sprite.visible = false;
        if (sprite.visible) {
          // Keep the screenshot-clear identity cards from piling on top of one
          // another. Priority stays with district and venue plates; a later
          // character plate is withdrawn when its rectangle would collide.
          const centerPxX = (labelScratch.x * 0.5 + 0.5) * labelViewportWidth;
          const centerPxY = (1 - (labelScratch.y * 0.5 + 0.5)) * labelViewportHeight;
          const pxPerWorldAtLabel = labelViewportHeight / (2 * labelTanHalfFov * Math.max(0.01, viewDepth));
          const halfWidth = sprite.scale.x * pxPerWorldAtLabel * 0.5;
          const halfHeight = sprite.scale.y * pxPerWorldAtLabel * 0.5;
          labelScreenRects.push({
            label,
            left: centerPxX - halfWidth,
            right: centerPxX + halfWidth,
            top: centerPxY - halfHeight,
            bottom: centerPxY + halfHeight,
            distance,
            viewDepth,
          });
        }
      }
      // Collision priority: district signs always stay; venue plates (office /
      // board / shop signs) are kept nearest-first, and a venue card that would
      // stack on an already-kept card is withdrawn (two venue plates can share
      // a spot — e.g. an autonomous citizen named after an office standing by
      // that office's sign); every other plate is withdrawn when it would sit
      // on any kept card.
      const labelRectCollides = (rect: (typeof labelScreenRects)[number], kept: typeof labelScreenRects): boolean =>
        kept.some(
          (other) =>
            Math.min(rect.right, other.right) - Math.max(rect.left, other.left) > 4 &&
            Math.min(rect.bottom, other.bottom) - Math.max(rect.top, other.top) > 2
        );
      const labelScreenKept: typeof labelScreenRects = [];
      for (const rect of labelScreenRects) {
        if (rect.label.kind === 'district') labelScreenKept.push(rect);
      }
      const venueLabelRects = labelScreenRects
        .filter(
          (rect) =>
            rect.label.kind === 'venue' &&
            rect.viewDepth > 0 &&
            rect.right > 0 &&
            rect.left < labelViewportWidth &&
            rect.bottom > 0 &&
            rect.top < labelViewportHeight
        )
        .sort((a, b) => a.distance - b.distance);
      for (const rect of venueLabelRects) {
        if (labelRectCollides(rect, labelScreenKept)) {
          rect.label.sprite.visible = false;
          continue;
        }
        labelScreenKept.push(rect);
      }
      for (const rect of labelScreenRects) {
        if (rect.label.kind !== 'other') continue;
        if (labelRectCollides(rect, labelScreenKept)) {
          rect.label.sprite.visible = false;
          continue;
        }
        labelScreenKept.push(rect);
      }
      inkOutlineLod?.update(camera);
      renderFrame();
      if (lastRenderEnd - lastPerfPublishAt >= 1000) {
        lastPerfPublishAt = lastRenderEnd;
        publishWorldPerfTelemetry(lastRenderEnd);
      }

      scheduleNextTick();
    };

    scheduleNextTick();

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry || disposed) return;
      const nw = Math.max(300, Math.floor(entry.contentRect.width));
      const nh = Math.max(360, Math.floor(entry.contentRect.height));
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh, false);
      renderFrame();
    });
    resizeObserver.observe(container);

    return () => {
      disposed = true;
      for (const attr of WORLD_PERF_ATTRS) container.removeAttribute(attr);
      container.removeAttribute('data-living-world-motion');
      for (const attr of [
        'data-highres-cast-loaded',
        'data-highres-cast-failed',
        'data-highres-cast-applied',
        'data-highres-cast-eligible',
        'data-highres-heir-female',
        'data-highres-heir-male',
        'data-highres-heir-wardrobes',
        'data-highres-heir-weapons',
        'data-highres-skeletal-animators',
        'data-highres-skeletal-bones',
        'data-highres-skeletal-moving',
        'data-highres-skeletal-motion',
        'data-highres-skeletal-states',
        'data-arena-skeletal-meshes',
        'data-arena-skeletal-state',
        'data-highres-retinue-gear',
        'data-arena-highres-eligible',
        'data-living-retinue',
        'data-living-retinue-names',
        'data-living-retinue-gear',
        'data-living-retinue-max-distance',
        'data-arena-vicious-atmosphere',
        'data-arena-humiliation-gear',
        'data-arena-highres-mob',
      ]) container.removeAttribute(attr);
      container.removeAttribute('data-world-labels-hidden');
      container.removeAttribute('data-acta-face-key');
      container.removeAttribute('data-acta-face-lines');
      highResCastDisposed = true;
      if (qaWindow.__lexWorldLabelQa === collectWorldLabelQa) delete qaWindow.__lexWorldLabelQa;
      if (STAGE_QA_WINDOW.__lexWorldStageQa === readWorldStageQa) delete STAGE_QA_WINDOW.__lexWorldStageQa;
      delete qaHeirWindow.__lexWorldCastList;
      civicQuarterDisposed = true;
      basilicaTextureDisposed = true;
      eclipseCathedralDisposed = true;
      wave6Disposed = true;
      magisterDisposed = true;
      nocturneTapsterDisposed = true;
      chanceryMarkusDisposed = true;
      chanceryScribeDisposed = true;
      aetherFlamenDisposed = true;
      jungenUmbraDisposed = true;
      officeCastDisposed = true;
      libitinariusGlbDisposed = true;
      runtimeRef.current = null;
      rebuildDynamicRef.current = null;
      refreshRivalInfluenceRef.current = null;
      if (cooldownTimerId) window.clearTimeout(cooldownTimerId);
      if (rafId) window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('click', onCanvasClick);
      renderer.domElement.removeEventListener('dblclick', onCanvasDblClick);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onWindowBlur);
      if (motionQuery) {
        if (typeof motionQuery.removeEventListener === 'function') {
          motionQuery.removeEventListener('change', onMotionChange);
        } else if (typeof motionQuery.removeListener === 'function') {
          motionQuery.removeListener(onMotionChange);
        }
      }
      controls.dispose();

      disposeDynamicState(runtime.dynamic);
      runtime.dynamic = null;
      for (const rig of staticRigs) {
        rig.dispose();
      }
      vfxManager.dispose();
      worldDust.dispose();
      livingAtmosphere.dispose();
      highResCast.dispose();
      inkBudget?.dispose();

      const disposedGeos = new Set<THREE.BufferGeometry>();
      const disposedMats = new Set<THREE.Material>();
      scene.traverse((obj) => {
        if (
          obj instanceof THREE.Mesh ||
          obj instanceof THREE.Points ||
          obj instanceof THREE.Line
        ) {
          if (obj.geometry && !disposedGeos.has(obj.geometry)) {
            disposedGeos.add(obj.geometry);
            obj.geometry.dispose();
          }
          const m = obj.material;
          if (Array.isArray(m)) {
            m.forEach((mat) => {
              if (mat && !disposedMats.has(mat)) {
                disposedMats.add(mat);
                mat.dispose();
              }
            });
          } else if (m && !disposedMats.has(m)) {
            disposedMats.add(m);
            m.dispose();
          }
        }
      });

      staticSpriteMats.forEach((m) => m.dispose());
      staticTextures.forEach((t) => t.dispose());
      for (const texture of basilicaLoadedTextures) {
        texture.dispose();
      }
      for (const texture of eclipseCathedralTextures) {
        texture.dispose();
      }
      eclipseCathedralTextures.length = 0;
      for (const texture of wave6Textures) {
        texture.dispose();
      }
      wave6Textures.length = 0;
      // Drop the texture markers with the scene so a remount (or a later test)
      // can never mistake a stale attribute for a live textured surface.
      for (const key of WORLD_TEXTURE_KEYS) {
        container.removeAttribute(WORLD_TEXTURES[key].attr);
        container.removeAttribute(WORLD_TEXTURES[key].fallbackAttr);
      }
      for (const key of WAVE18_TEXTURE_KEYS) {
        container.removeAttribute(WAVE18_TEXTURES[key].attr);
        container.removeAttribute(WAVE18_TEXTURES[key].fallbackAttr);
      }
      for (const key of WAVE87_TEXTURE_KEYS) {
        container.removeAttribute(WAVE87_TEXTURES[key].attr);
        container.removeAttribute(WAVE87_TEXTURES[key].fallbackAttr);
      }
      for (const attr of [
        'data-rose-texture-loaded',
        'data-rose-texture-fallback',
        'data-marble-texture-loaded',
        'data-marble-texture-fallback',
        'data-eclipse-cathedral-loaded',
        'data-eclipse-cathedral-fallback',
      ]) {
        container.removeAttribute(attr);
      }
      envTarget?.dispose();
      pmrem?.dispose();
      renderer.dispose();
      container.innerHTML = '';
    };
  }, []);

  // Targeted dynamic actor sync ONLY when structural scene inputs change
  useEffect(() => {
    const runtime = runtimeRef.current;
    if (!runtime) return;
    // The stage owns the cast until its restore beat: a deed that removes a
    // target changes the structural key, and rebuilding mid-stage would
    // dispose the very rigs on camera. The stage's finish path flushes this.
    if (stageActiveRef.current) return;
    if (runtime.builtKey === structuralSceneKey) return;
    rebuildDynamicRef.current?.(campaignRef.current, officeTitleRef.current);
    renderOnceRef.current?.();
  }, [structuralSceneKey]);

  // Rival influence is volatile (excluded from the structural key) yet the
  // «Rival · Inf N%» sub-label is player-facing: repaint that one texture in
  // place when the number moves — no dynamic-cast rebuild.
  const rivalInfluenceSignature = campaign.rivalFactions
    .map((r) => `${r.id}:${r.influence}`)
    .join('|');
  useEffect(() => {
    refreshRivalInfluenceRef.current?.(campaignRef.current);
  }, [rivalInfluenceSignature]);

  // W2-FIRST-FRAME-01: the travel disclosure is native <details>; a landmark pick
  // collapses it so the city owns the frame again without a re-render.
  const travelDetailsRef = useRef<HTMLDetailsElement | null>(null);
  const jumpToLandmark = (id: WorldLandmarkId) => {
    if (id === 'domus' && labelsBeforeDomusRef.current === null) {
      labelsBeforeDomusRef.current = worldLabelsHidden;
      setWorldLabelsHidden(true);
    } else if (id !== 'domus' && labelsBeforeDomusRef.current !== null) {
      setWorldLabelsHidden(labelsBeforeDomusRef.current);
      labelsBeforeDomusRef.current = null;
    }
    audioEngine.playWorldCue('landmark');
    if (id === 'madchen') audioEngine.playWorldCue('madchen_yard');
    setActiveLandmark(id);
    travelDetailsRef.current?.removeAttribute('open');
    if (containerRef.current) {
      if (id === 'gladiators') containerRef.current.setAttribute('data-world-arena-focus', '1');
      else containerRef.current.removeAttribute('data-world-arena-focus');
    }
    setFollowSovereign(false);
    // Five or more children get the wider Domus group portrait. The old close
    // framing hides the outer rows behind the terrace colonnade.
    const preset = id === 'domus' && campaign.dynasty.heirs.length >= 5
      ? {
          label: 'Domus: the whole household',
          pos: [-13.5, 4.2, 14.0] as [number, number, number],
          target: [-7.6, 1.0, 10.3] as [number, number, number],
        }
      : LANDMARK_CAMERAS[id];
    if (cameraRef.current && controlsRef.current) {
      cameraRef.current.position.set(...preset.pos);
      controlsRef.current.target.set(...preset.target);
      controlsRef.current.update();
      renderOnceRef.current?.();
    }
    if (id === 'palace') {
      const cam = cameraRef.current;
      const el = containerRef.current;
      const stage = palaceStageRef.current;
      if (cam && el && stage) {
        cam.updateMatrixWorld();
        const feet = new THREE.Vector3(stage.x, stage.bottom, stage.z).project(cam);
        const crown = new THREE.Vector3(stage.x, stage.top, stage.z).project(cam);
        el.dataset.palaceSubjectHeight = String(
          Math.round(Math.abs(crown.y - feet.y) * 0.5 * el.clientHeight),
        );
      }
    }
    const heldPlayableOffice = OFFICE_PRACTICE_IDS.find(
      (officeId) => officeId === campaign.currentOfficeId
    );
    const landmarkEntityMap: Partial<Record<WorldLandmarkId, string>> = {
      palace: 'entity_palace_holo',
      councils: `entity_agent_${campaign.autonomousAgents[0]?.id ?? 'agent_aurelia'}`,
      domus: 'entity_spouse',
      houses: 'entity_domus_villa',
      gladiators: 'entity_gladiator_arena',
      rivals: `entity_rival_${campaign.rivalFactions[0]?.id ?? ''}`,
      forum: civicDuties[0] ? `entity_civic_post_${civicDuties[0].index}` : 'entity_palace_holo',
      vetting: 'entity_examinator',
      asylum: 'entity_asylum',
      marble: 'entity_libitinarius',
      nocturne: 'entity_nocturne',
      chancery: 'entity_chancery',
      aether: 'entity_flamen_aetheris',
      madchen: 'entity_madchen_yard',
      offices: heldPlayableOffice
        ? `entity_office_${heldPlayableOffice}`
        : 'entity_office_eugenicist',
    };
    const targetEnt = landmarkEntityMap[id];
    if (targetEnt && worldEntities.some((e) => e.id === targetEnt)) {
      setSelectedEntityId(targetEnt);
    }
  };

  const handledArenaReturnFocusRef = useRef(0);
  useEffect(() => {
    if (!arenaReturnFocusRequest) return;
    if (handledArenaReturnFocusRef.current === arenaReturnFocusRequest.nonce) return;
    handledArenaReturnFocusRef.current = arenaReturnFocusRequest.nonce;
    // This effect is declared after the scene setup effect and jumpToLandmark,
    // so the freshly mounted camera is ready when the one-shot request lands.
    jumpToLandmark(arenaReturnFocusRequest.landmarkId);
    onArenaReturnFocusHandled?.();
  }, [arenaReturnFocusRequest, onArenaReturnFocusHandled]);

  /** Walk up to Examinator-III and frame him without leaving the city. */
  const approachExaminator = () => {
    heroPosRef.current.x = -1.75;
    heroPosRef.current.z = 2.15;
    heroPosRef.current.targetX = null;
    heroPosRef.current.targetZ = null;
    heroPosRef.current.path = [];
    heroPosRef.current.yaw = Math.atan2(
      VETTING_AGENT_POS[0] + 1.75,
      VETTING_AGENT_POS[1] - 2.15,
    );
    nearExaminatorRef.current = true;
    setNearExaminator(true);
    jumpToLandmark('vetting');
  };

  const galleryCategory =
    galleryFilter === 'all' ? null : ARTWORK_CATEGORIES.find((c) => c.id === galleryFilter) ?? null;
  const visiblePlates =
    galleryFilter === 'all'
      ? ARTWORK_PLATES
      : ARTWORK_PLATES.filter((p) => p.category === galleryFilter);

  return (
    <div
      data-testid="world3d-view"
      data-palace-subject-visible={activeLandmark === 'palace' ? '1' : undefined}
      data-immersive={immersive ? 'true' : undefined}
      className="world-view-root space-y-5"
    >
      {/* Top Landmark Fast-Travel Bar — one title line keeps the first frame on the
          city; the 16 landmarks and 5 office chips live behind the Travel disclosure. */}
      <div className="gothic-panel rounded-lg px-3.5 py-2">
        <details ref={travelDetailsRef} data-testid="world3d-travel-toggle">
          <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-2 [&::-webkit-details-marker]:hidden">
            <span className="flex min-w-0 items-center gap-2">
              <h2 className="font-display text-sm font-bold text-[#F5DBA0]">
                {campaign.vetting.completed
                  ? '3D Atlantis · Civic Quarter & Living City'
                  : 'The Trial of Spirit · Examinator-III in the Living City'}
              </h2>
              <span
                data-testid="world3d-help-hint"
                title="Walk your city with WASD / Arrow keys or click the ground. Cross the north bridge to the Civic Quarter, take a role duty at a civic post, meet a neighbour, or watch the Amphitheatrum show. The city keeps the peace the War Table spends — its campaigns are argued from the magistrate's chair."
                aria-label="World controls help"
                tabIndex={0}
                onClick={(e) => e.preventDefault()}
                className="cursor-help rounded-full border border-[#3B322B] px-1.5 font-mono-num text-[10px] leading-4 text-[#A39887] hover:border-[#3EE8D2] hover:text-[#8CF5E7]"
              >
                ?
              </span>
            </span>
            <span className="font-mono-num text-[10px] uppercase tracking-wider text-[#C8B998]">
              Travel <span aria-hidden="true">▾</span>
            </span>
          </summary>

          <div className="mt-2.5 space-y-2.5 border-t border-[#2E3244] pt-2.5">
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(LANDMARK_CAMERAS) as WorldLandmarkId[]).map((lmId) => (
                <button
                  key={lmId}
                  type="button"
                  data-testid={`world3d-landmark-${lmId}`}
                  onClick={() => jumpToLandmark(lmId)}
                  className={`px-3 py-1.5 rounded text-[11px] font-display uppercase tracking-wider border transition-colors ${
                    activeLandmark === lmId
                      ? 'bg-[#261E16] border-[#E0B04E] text-[#F5DBA0]'
                      : 'bg-[#13141E] border-[#2E3244] text-[#A4AEBF] hover:border-[#3EE8D2] hover:text-[#EAE1D0]'
                  }`}
                >
                  {LANDMARK_CAMERAS[lmId].label}
                </button>
              ))}
            </div>

            {/* The offices are physical places too — jump straight to a pavilion or its dossier. */}
            <div
              data-testid="world3d-offices"
              className="flex flex-wrap items-center gap-1.5 border-t border-[#2E3244] pt-2"
            >
              <span className="font-mono-num text-[9px] uppercase tracking-wider text-[#C89B54]">
                Doctrinal Offices in the Forum
              </span>
              {OFFICE_PRACTICE_IDS.map((officeId) => {
                const meta = OFFICE_WORLD_META[officeId];
                const held =
                  campaign.currentOfficeId === officeId || campaign.currentOfficeId === 'imperator';
                const selected = selectedEntityId === `entity_office_${officeId}`;
                return (
                  <button
                    key={officeId}
                    type="button"
                    data-testid={`world3d-office-chip-${officeId}`}
                    aria-pressed={selected}
                    title={`${meta.name} — ${meta.latin}`}
                    onClick={() => {
                      jumpToLandmark('offices');
                      setSelectedEntityId(`entity_office_${officeId}`);
                    }}
                    className={`px-2 py-1 rounded border text-[10px] font-mono-num uppercase tracking-wider transition-colors ${
                      selected
                        ? 'border-[#E0B04E] bg-[#261E16]'
                        : 'border-[#2E3244] bg-[#13141E] hover:border-[#3EE8D2]'
                    }`}
                  >
                    <span style={{ color: meta.color }}>{meta.name}</span>
                    {held ? <span className="ml-1 text-[#7CE0C9]">· Your office</span> : null}
                  </button>
                );
              })}
            </div>
          </div>
        </details>
      </div>

      {/* Full-width 3D viewport; the dossier and roster move below it so the city is the hero */}
      <div
        ref={stageShellRef}
        data-world-stage
        data-testid="world3d-stage"
        className="grid grid-cols-1 gap-4"
      >
        <div className="gothic-panel rounded-lg overflow-hidden relative min-h-[560px] flex flex-col">
          {webglError ? (
            <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-3">
              <img
                src={ASSET_PATHS.palaceHolograms}
                alt="Atlantis Imperium Palace"
                className="w-full max-h-[340px] object-cover rounded border border-[#3B322B]"
              />
              <p className="text-xs text-[#C6BAA6]">{webglError}</p>
            </div>
          ) : (
            <div
              ref={containerRef}
              data-world-canvas
              data-world-active-landmark={activeLandmark}
              data-world-labels-hidden={worldLabelsHidden ? 'true' : 'false'}
              className="w-full h-[80vh] min-h-[600px] max-h-[980px] cursor-grab active:cursor-grabbing"
            />
          )}

          {/* Wave 118 Lane B — the citadel stage, inside the same viewport and
              the same canvas. Phases run travel → impact → hold → restore →
              restored; 'restored' stays readable (opacity 0) until the next
              stage opens. The skip control jumps the clock to the restore. */}
          {stageUi && stagePresentation ? (
            <div
              data-testid="world-stage"
              data-stage-phase={stageUi.phase}
              data-world-stage-phase={stageUi.phase}
              data-stage-school={stageUi.request.school}
              data-stage-method={stageUi.request.method}
              data-stage-target={stageUi.request.targetId}
              data-stage-target-name={stageUi.request.targetName}
              data-stage-victim-kind={stageUi.request.victimKind}
              data-stage-victim-species={stageUi.request.species ?? undefined}
              data-stage-technique={stageUi.request.techniqueName}
              data-stage-gang={stageUi.request.gangBrotherName}
              data-stage-ghost={stageUi.request.ghost ? 'true' : undefined}
              data-mission-audio-beats={stageUi.beats}
              data-stage-mark={stagePresentation.mark}
              data-stage-palette={stagePresentation.palette.name}
              className={`pointer-events-none absolute inset-x-0 top-3 z-30 flex justify-center transition-opacity duration-300 ${
                stageUi.phase === 'restored' ? 'opacity-0' : 'opacity-100'
              }`}
            >
              <div
                className="flex items-center gap-3 rounded-full border bg-[#050810]/90 px-4 py-1.5 shadow-lg"
                style={{ borderColor: stagePresentation.palette.accent }}
              >
                {stagePresentation.threadGlyph ? (
                  <ThreadGlyph
                    height={27}
                    className="shrink-0"
                    threadColor={stagePresentation.palette.keyLight}
                    knotColor={stagePresentation.palette.accent}
                    title="The thread: closed eye, needle and knot"
                  />
                ) : (
                  <svg
                    aria-hidden="true"
                    width="10"
                    height="27"
                    viewBox="0 0 10 27"
                    className="shrink-0"
                    data-stage-blade="true"
                  >
                    <path d="M2 25 L8 2" stroke={stagePresentation.palette.accent} strokeWidth="1.8" strokeLinecap="round" fill="none" />
                  </svg>
                )}
                <span
                  className="font-mono-num text-[10px] uppercase tracking-[0.18em]"
                  style={{ color: stagePresentation.palette.accent }}
                >
                  {stageUi.request.school === 'madchen' ? 'Mädchen' : 'Jungen'}
                </span>
                <span className="font-display text-[12px] uppercase tracking-wider text-[#EAE1D0]">
                  {stageUi.request.method.replace(/_/g, ' ')} · {stageUi.request.targetName}
                </span>
                {/* Wave 120 — only the Zersetzung duel names its technique and the
                    brother who stood with him; every other stage renders nothing here. */}
                {stageUi.request.techniqueName ? (
                  <span
                    data-testid="world-stage-technique"
                    data-stage-technique={stageUi.request.techniqueName}
                    className="font-mono-num text-[10px] uppercase tracking-[0.14em] text-[#8CF5E7]"
                  >
                    {stageUi.request.techniqueName} · {stageUi.request.targetName}
                  </span>
                ) : null}
                {stageUi.request.gangBrotherName ? (
                  <span
                    data-testid="world-stage-gang"
                    data-stage-gang={stageUi.request.gangBrotherName}
                    className="font-mono-num text-[10px] uppercase tracking-[0.14em] text-[#A4AEBF]"
                  >
                    {stageUi.request.gangBrotherName} stands with him
                  </span>
                ) : null}
                {/* Wave 121 — a landed Zersetzung that left a walking ghost says so;
                    every other stage renders nothing here. */}
                {stageUi.request.ghost ? (
                  <span
                    data-testid="world-stage-ghost"
                    data-stage-ghost="true"
                    className="font-mono-num text-[10px] uppercase tracking-[0.14em] text-[#C6BAA6]"
                  >
                    {stageGhostLine(stageUi.request)}
                  </span>
                ) : null}
                {stageUi.phase !== 'restored' ? (
                  <button
                    type="button"
                    data-testid="world-stage-skip"
                    onClick={() => stageSkipRef.current?.()}
                    className="pointer-events-auto rounded border border-[#2E3244] px-2 py-0.5 font-mono-num text-[10px] uppercase tracking-wider text-[#A4AEBF] hover:border-[#3EE8D2] hover:text-[#EAE1D0]"
                  >
                    Skip
                  </button>
                ) : null}
              </div>
            </div>
          ) : null}

          <div
            data-testid="world3d-immersive-controls"
            className="absolute bottom-16 right-3 z-40 flex items-center gap-2"
          >
            {immersive && (
              <span className="pointer-events-none hidden rounded bg-[#050810]/85 px-2 py-1 font-mono-num text-[9px] uppercase tracking-wider text-[#A39887] sm:inline">
                F or Esc to leave
              </span>
            )}
            <button
              type="button"
              data-testid="world3d-camera-toggle"
              aria-pressed={followSovereign}
              onClick={() => setFollowSovereign((f) => !f)}
              title={
                followSovereign
                  ? 'Camera follows the sovereign — click for free orbit'
                  : 'Camera orbits freely — click to follow the sovereign'
              }
              className="inline-flex items-center gap-1.5 rounded-md border border-[#D4A44A]/50 bg-[#080C14]/90 px-2.5 py-1.5 font-mono-num text-[10px] uppercase tracking-wider text-[#C8B998] shadow-[0_6px_18px_rgba(0,0,0,0.5)] backdrop-blur transition-colors hover:border-[#3EE8D2] hover:text-[#8CF5E7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3EE8D2]"
            >
              <span aria-hidden="true">⌖</span>
              <span>{followSovereign ? 'Camera: Following Sovereign' : 'Camera: Free Orbit'}</span>
            </button>
            <button
              type="button"
              data-testid="world3d-labels-toggle"
              aria-pressed={worldLabelsHidden}
              aria-label={worldLabelsHidden ? 'Show world labels' : 'Hide world labels'}
              onClick={() => {
                labelsBeforeDomusRef.current = null;
                setWorldLabelsHidden((v) => !v);
              }}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#D4A44A]/50 bg-[#080C14]/90 px-2.5 py-1.5 font-mono-num text-[10px] uppercase tracking-wider text-[#C8B998] shadow-[0_6px_18px_rgba(0,0,0,0.5)] backdrop-blur transition-colors hover:border-[#3EE8D2] hover:text-[#8CF5E7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3EE8D2]"
            >
              <span aria-hidden="true">{worldLabelsHidden ? '◉' : '◎'}</span>
              <span>{worldLabelsHidden ? 'Show Labels' : 'Hide Labels'}</span>
            </button>
            <button
              type="button"
              data-testid={immersive ? 'world3d-immersive-exit' : 'world3d-immersive-enter'}
              aria-pressed={immersive}
              aria-label={immersive ? 'Exit immersive full screen world' : 'Enter immersive full screen world'}
              title={immersive ? 'Exit immersive world (F or Esc)' : 'Enter immersive full screen world (F)'}
              onClick={() => {
                if (immersive) exitImmersive();
                else enterImmersive();
              }}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#D4A44A]/70 bg-[#080C14]/90 px-2.5 py-1.5 font-mono-num text-[10px] uppercase tracking-wider text-[#F5DBA0] shadow-[0_6px_18px_rgba(0,0,0,0.5)] backdrop-blur transition-colors hover:border-[#3EE8D2] hover:text-[#8CF5E7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3EE8D2]"
            >
              <span aria-hidden="true">⛶</span>
              <span>{immersive ? 'Exit Immersive' : 'Immersive Mode'}</span>
            </button>
          </div>

          {!campaign.vetting.completed && (
            <div className="pointer-events-none absolute right-0 top-0 z-30 w-full sm:w-[min(42%,560px)]">
              <VettingSpeechOverlay
                campaign={campaign}
                nearAgent={nearExaminator}
                onAnswerVetting={onAnswerVetting}
                onLaunchVettingDuel={onLaunchVettingDuel}
                onFocusAgent={approachExaminator}
              />
            </div>
          )}

          {nearMadchenYard && !nearExaminator && (
            <div
              data-testid="madchen-bubble"
              role="status"
              className="pointer-events-none absolute left-3 top-3 z-20 max-w-md rounded-xl border border-[#F2C45A]/60 bg-[#0E0C12]/95 px-3.5 py-2.5 shadow-[0_12px_30px_rgba(0,0,0,0.55)]"
            >
              <div className="font-mono-num text-[9px] uppercase tracking-[0.2em] text-[#F2C45A]">
                THE MÄDCHEN <span aria-hidden="true">·</span> {MADCHEN_DRILLMASTER_NAME}
              </div>
              <p data-testid="madchen-bubble-text" className="mt-1 font-serif text-[13px] leading-snug text-[#F5EAD6]">
                {madchenYardTrainerLine(campaign)}
              </p>
              <p className="mt-1 font-mono-num text-[9px] uppercase tracking-wider text-[#A39887]">
                The Mädchen Yard · South-East Court · click the yard or the Vanguard for the Roll
              </p>
            </div>
          )}

          {nearLibitinarius && !nearExaminator && !nearMadchenYard && (
            <div
              data-testid="marble-bubble"
              role="status"
              className="pointer-events-none absolute left-3 top-3 z-20 max-w-md rounded-xl border border-[#D8B06A]/60 bg-[#0E0C12]/95 px-3.5 py-2.5 shadow-[0_12px_30px_rgba(0,0,0,0.55)]"
            >
              <div className="font-mono-num text-[9px] uppercase tracking-[0.2em] text-[#D8B06A]">
                LIBITINARIUS <span aria-hidden="true">·</span> Undertaker of the Marble
              </div>
              <p data-testid="marble-bubble-text" className="mt-1 font-serif text-[13px] leading-snug text-[#F5EAD6]">
                {libitinariusLine(marbleRemainsBoard(campaign).count)}
              </p>
              <p className="mt-1 font-mono-num text-[9px] uppercase tracking-wider text-[#A39887]">
                The Marble · South Lane · click the Undertaker for the Remains board
              </p>
            </div>
          )}

          {nearNocturne &&
            !nearExaminator &&
            !nearLibitinarius &&
            selectedEntity?.id !== 'entity_gladiator_arena' && (
              <div
                data-testid="nocturne-bubble"
                role="status"
                className="pointer-events-none absolute left-3 top-3 z-20 max-w-md rounded-xl border border-[#E0B04E]/60 bg-[#0E0C12]/95 px-3.5 py-2.5 shadow-[0_12px_30px_rgba(0,0,0,0.55)]"
              >
                <div className="font-mono-num text-[9px] uppercase tracking-[0.2em] text-[#E0B04E]">
                  THE NOCTURNE <span aria-hidden="true">·</span> Tapster
                </div>
                <p data-testid="nocturne-bubble-text" className="mt-1 font-serif text-[13px] leading-snug text-[#F5EAD6]">
                  {tapsterLine(campaign)}
                </p>
                <p className="mt-1 font-mono-num text-[9px] uppercase tracking-wider text-[#A39887]">
                  The Nocturne · South-West Lane · click the hall or Tapster for the vice ledger
                </p>
              </div>
            )}

          {nearFlamen && !nearExaminator && !nearLibitinarius && !nearNocturne && (
              <div
                data-testid="aether-bubble"
                role="status"
                className="pointer-events-none absolute left-3 top-3 z-20 max-w-md rounded-xl border border-[#3EE8D2]/60 bg-[#0E0C12]/95 px-3.5 py-2.5 shadow-[0_12px_30px_rgba(0,0,0,0.55)]"
              >
                <div className="font-mono-num text-[9px] uppercase tracking-[0.2em] text-[#3EE8D2]">
                  FLAMEN AETHERIS <span aria-hidden="true">·</span> Keeper of the Coil
                </div>
                <p data-testid="aether-bubble-text" className="mt-1 font-serif text-[13px] leading-snug text-[#F5EAD6]">
                  {flamenAetherisLine(campaign)}
                </p>
                <p className="mt-1 font-mono-num text-[9px] uppercase tracking-wider text-[#A39887]">
                  The Aetherium · North-East Shore · click the chapel or Flamen for the Aetherium board
                </p>
              </div>
          )}

          {worldRefusal && (
            <div
              data-testid="world-hologram-refusal"
              data-world-refusal="hologram"
              role="status"
              aria-live="polite"
              className="pointer-events-none absolute bottom-3 left-1/2 z-40 max-w-md -translate-x-1/2 rounded-xl border border-[#3EE8D2]/70 bg-[#0E0C12]/95 px-4 py-2.5 text-center shadow-[0_12px_30px_rgba(0,0,0,0.55)]"
            >
              <p className="font-mono-num text-[9px] uppercase tracking-[0.2em] text-[#3EE8D2]">
                A HOLOGRAM · UNTOUCHABLE
              </p>
              <p className="mt-1 font-serif text-[13px] leading-snug text-[#F5EAD6]">{worldRefusal}</p>
            </div>
          )}

          {/* Guided prompt when the Amphitheatrum is selected */}
          {selectedEntity?.id === 'entity_gladiator_arena' && (
            <div
              data-testid="world3d-ap-combat-prompt"
              className="absolute top-3 left-3 right-3 sm:right-auto sm:max-w-md z-10 rounded-md border border-[#D4A44A] bg-[#100E15]/94 p-3 shadow-xl flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <div className="font-display text-xs font-bold uppercase tracking-wider text-[#F5DBA0]">
                  Amphitheatrum · Real-Time Show Ready
                </div>
                <p className="text-[11px] text-[#C6BAA6] mt-0.5">
                  Watch the sand auto-resolve in real time — intervene, place live-book bets and read the fall.
                  Step onto the sand?
                </p>
              </div>
              <div className="flex flex-col items-stretch gap-1.5 shrink-0">
                {arenaTrialPending(campaign) && onLaunchArenaTrial && (
                  <button
                    type="button"
                    data-testid="world3d-launch-arena-trial"
                    onClick={() => onLaunchArenaTrial()}
                    title="A once-per-campaign nonlethal real-time show before the Examinator-III inquiries."
                    className="px-3 py-1.5 rounded bg-[#D4A44A] hover:bg-[#E4B860] text-[#0D0B0E] font-display font-bold text-[11px] uppercase tracking-wider"
                  >
                    Enter the Trial of the Thumb
                  </button>
                )}
                <button
                  type="button"
                  data-testid="world3d-launch-ap-combat"
                  onClick={() => onLaunchGladiatorGames()}
                  className="px-3 py-1.5 rounded border border-[#D4A44A]/70 bg-[#251E18] hover:bg-[#342A20] text-[#F5DBA0] font-display font-bold text-[11px] uppercase tracking-wider"
                >
                  Enter the Real-Time Show
                </button>
              </div>
            </div>
          )}

          {/* Peaceful Exploration & Guided Combat Bar */}
          <div className="px-3.5 py-2 bg-[#13141E]/95 border-t border-[#2E3244] flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                data-testid="world3d-sovereign-state"
                className="px-2 py-1 rounded bg-[#0E1820] border border-[#2E4652] text-[10px] font-mono-num uppercase text-[#7CE0C9]"
              >
                Sovereign: {sovereignHudState.toUpperCase()}
              </span>
              <span
                data-testid="world3d-city-mood"
                className="text-[11px] text-[#C6BAA6]"
              >
                {cityMoodLine(campaign)}
              </span>
              <span className="text-[11px] text-[#A39887]">
                Civic exploration · Role duties at the three posts · Arena is a real-time show
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                data-testid="world3d-open-gladiator-ap"
                onClick={() => onLaunchGladiatorGames()}
                className="px-2.5 py-1 rounded bg-[#251E18] hover:bg-[#342A20] border border-[#D4A44A]/70 text-[11px] font-display text-[#F5DBA0] transition-colors"
              >
                Arena Real-Time Show
              </button>
              <button
                type="button"
                data-testid="world3d-open-polity"
                onClick={() => onNavigateTheater('polity')}
                className="px-2.5 py-1 rounded bg-[#102427] hover:bg-[#17363B] border border-[#3EE8D2]/70 text-[11px] font-display text-[#8CF5E7] transition-colors"
              >
                Polity Ledger
              </button>
            </div>
          </div>

          <div
            data-testid="world3d-retinue"
            data-count={battleBound.length}
            data-members={battleBound.map((member) => member.name).join(",")}
            data-gears={battleBound.map((member) => member.gearName ?? "").filter(Boolean).join(",")}
            role="status"
            aria-live="polite"
            className="px-3.5 py-2 bg-[#121621]/95 border-t border-[#2E3244] flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[10px] font-mono-num text-[#9EA8BA]"
          >
            <span className="uppercase tracking-[0.16em] text-[#E0B04E]">Battle-bound retinue</span>
            {battleBound.length === 0 ? (
              <span>None yet · enlist in Polity to bring allies, slaves or beasts into your wake.</span>
            ) : (
              <div className="flex min-w-0 max-w-full flex-wrap items-center gap-1.5">
                {battleBound.map((member) => (
                  <span
                    key={member.kind + ":" + member.id}
                    data-testid={"world3d-retinue-" + member.kind}
                    data-following="true"
                    className="inline-flex max-w-full flex-wrap items-center gap-1.5 rounded-[12px] border border-[#3E8B85]/80 bg-[#102427] px-2.5 py-1 text-[#D9F8F2]"
                  >
                    <strong className="font-display text-[11px] tracking-wide text-[#FFF3D2]">{member.name}</strong>
                    <span>{member.roleTag.replace(" · Battle-bound", "")}</span>
                    {member.gearName ? (
                      <span data-testid={"world3d-retinue-gear-" + member.kind} className={member.humiliation ? "text-[#F3A7A0]" : "text-[#E0B04E]"}>
                        {member.humiliation ? "Humiliation · " : "Equipped · "}{member.gearName}
                      </span>
                    ) : null}
                    <span className="uppercase tracking-[0.12em] text-[#3EE8D2]">Following</span>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="px-3.5 py-2 bg-[#10111A]/95 border-t border-[#2E3244] flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-num text-[#9EA8BA]">
            <span>Click the ground to walk · click a character/building to inspect · WASD / arrows</span>
            <span className="text-[#3EE8D2]">
              {worldEntities.length} Interactive 3D Characters & Landmarks Active
            </span>
          </div>
        </div>

        {/* Right 4 Columns: Illustrated Selected Entity Dossier + Quick Directory */}
        <aside
          data-testid="world3d-dossier"
          data-entity-id={selectedEntity?.id ?? ''}
          className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 items-start"
        >
          {selectedEntity && (() => {
            const dossierStageProps = resolveDossierCharacterStageProps(
              selectedEntity.id,
              campaign,
              resolveCitizenArchetype,
            );
            return (
            <div className="gothic-panel rounded-lg overflow-hidden flex flex-col">
              <div className="relative h-48 bg-[#0D0B10] overflow-hidden border-b border-[#3B322B]">
                <img
                  src={selectedEntity.imagePath}
                  alt={selectedEntity.name}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0D0B10] via-transparent to-transparent" />
                <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-[#102427]/90 border border-[#3EE8D2]/70 text-[10px] font-mono-num uppercase text-[#8CF5E7]">
                  {selectedEntity.category}
                </span>
                {selectedEntity.id.startsWith('entity_office_') &&
                  (() => {
                    const officeId = selectedEntity.id.slice('entity_office_'.length) as OfficePracticeId;
                    const crest = OFFICE_CRESTS[officeId];
                    return crest ? (
                      <img
                        src={crest}
                        alt=""
                        aria-hidden="true"
                        data-testid="world3d-office-dossier-crest"
                        loading="lazy"
                        decoding="async"
                        className="absolute bottom-2.5 left-2.5 h-20 w-20 rounded-full object-cover ring-1 ring-[#C89B54]/80 shadow-[0_6px_16px_rgba(0,0,0,0.55)]"
                      />
                    ) : null;
                  })()}
                {dossierStageProps && (
                  <div className="absolute bottom-2.5 right-2.5 z-10 shadow-xl">
                    <CharacterStage3D
                      label={`${selectedEntity.name} 3D`}
                      {...dossierStageProps}
                      width={76}
                      height={94}
                      fallbackImageSrc={selectedEntity.imagePath}
                      className="border-[#D4A44A]/80 bg-[#0b090e]/95"
                    />
                  </div>
                )}
              </div>

              <div className="p-4 space-y-2.5">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display text-base font-bold text-[#F5DBA0]">
                      {selectedEntity.name}
                    </h3>
                  </div>
                  <div className="text-xs text-[#7CE0C9] font-mono-num">{selectedEntity.subtitle}</div>
                </div>

                <p className="text-xs text-[#D5CCB9] leading-relaxed">
                  {selectedEntity.description}
                </p>

                <div className="px-2.5 py-1.5 rounded bg-[#141118] border border-[#2F2933] text-[11px] font-mono-num text-[#E0B04E]">
                  {selectedEntity.statsLine}
                </div>

                {selectedEntity.id === 'entity_office_eugenicist' && (
                  <button
                    type="button"
                    data-testid="world3d-open-bloodline-ledger"
                    onClick={() => setSelectedEntityId('entity_bloodline_ledger')}
                    className="w-full py-1.5 rounded border border-[#3B6E66] bg-[#102427] hover:border-[#7CE0C9] text-[10px] font-mono-num uppercase tracking-wider text-[#8CF5E7]"
                  >
                    Read the Bloodline Ledger
                  </button>
                )}

                {/* Acta Diurna — the Forum's bronze notice board (W2-LORE-01). Four
                    posted lines read only existing state through actaDiurnaBoard():
                    the city's temper, the war footing, the newest chronicle act and
                    the newest pending dispatch (title + actor only; never its body
                    or outcome). Read-only: this block writes nothing. */}
                {selectedEntity.id === 'entity_acta_diurna' && (() => {
                  const acta = actaDiurnaBoard(campaign);
                  // F-04: the header names the cycle of the act it actually
                  // prints (the newest usable chronicle entry), never "this
                  // cycle" over an older entry.
                  const actaCycleLabel = acta.chronicle
                    ? acta.chronicle.cycle === null
                      ? 'Acta Diurna · Undated act'
                      : `Acta Diurna · Cycle ${acta.chronicle.cycle}`
                    : 'Acta Diurna · No act posted';
                  return (
                    <div
                      data-testid="world3d-acta-diurna"
                      className="rounded border border-[#5A4B3A] bg-[#111018] px-2.5 py-2 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2 font-mono-num text-[9px] uppercase tracking-[0.16em] text-[#E0B04E]">
                        <span>{actaCycleLabel}</span>
                        <span>{acta.warCount > 0 ? `${acta.warCount} at war` : 'No war declared'}</span>
                      </div>
                      <ul className="space-y-1">
                        {acta.lines.map((line, index) => (
                          <li
                            key={index}
                            data-testid={`acta-diurna-line-${index}`}
                            className={`text-[11px] font-mono-num leading-snug ${
                              index === 0
                                ? 'text-[#C6BAA6]'
                                : index === 1
                                  ? acta.warCount > 0
                                    ? 'text-[#F0A8A8]'
                                    : 'text-[#9EA8BA]'
                                  : index === 2
                                    ? 'text-[#F5DBA0]'
                                    : 'text-[#9EE0D2]'
                            }`}
                          >
                            {line}
                          </li>
                        ))}
                      </ul>
                      <p className="text-[10px] leading-snug text-[#A39887]">
                        By order of the state criers — the city’s temper, its war, its newest act and the dispatch that
                        still waits are cut into this bronze at dawn.
                      </p>
                    </div>
                  );
                })()}

                {/* Bloodline Ledger — at most five live lines from bloodlineLedgerLines():
                    "Trait Standard — ACTIVE/ABOLISHED" + approved/rejected or neutral copy,
                    "… · FIT" / "… · UNFIT — struck through", "Stock — <name> · <strain> · Tier n/3 · <psych> · <grade>",
                    and the vats / struck-from-the-roll line. Read-only: no save field. */}
                {selectedEntity.id === 'entity_bloodline_ledger' && (() => {
                  const registry = buildBloodlineRegistry(campaign);
                  const lines = bloodlineLedgerLines(registry);
                  return (
                    <div
                      data-testid="bloodline-ledger-lines"
                      className="rounded border border-[#5A4B3A] bg-[#111018] px-2.5 py-2 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2 font-mono-num text-[9px] uppercase tracking-[0.16em] text-[#7CE0C9]">
                        <span>Bloodline Ledger · Officina Generis</span>
                        <span>{registry.heated ? 'Vats heated' : 'Vats cold'}</span>
                      </div>
                      <p className="text-[10px] font-mono-num text-[#A39887]">
                        {registry.house} · Gen {registry.generation} · {registry.struckCount} struck from the roll
                      </p>
                      <ul className="space-y-1">
                        {lines.map((line) => (
                          <li
                            key={line.id}
                            data-testid={`bloodline-ledger-line-${line.id}`}
                            data-kind={line.kind}
                            className={`text-[11px] font-mono-num leading-snug ${
                              line.kind === 'standard'
                                ? 'text-[#F5DBA0]'
                                : line.kind === 'vats'
                                  ? 'text-[#9EA8BA]'
                                  : line.kind === 'empty'
                                    ? 'text-[#A39887]'
                                    : line.struck
                                      ? 'text-[#F0C9C0]'
                                      : 'text-[#D5CCB9]'
                            }`}
                          >
                            {line.struck && line.struckPrefix ? (
                              <>
                                <span
                                  style={{
                                    textDecorationLine: 'line-through',
                                    textDecorationColor: '#C85555',
                                    textDecorationThickness: '2px',
                                  }}
                                >
                                  {line.struckPrefix}
                                </span>
                                {line.text.slice(line.struckPrefix.length)}
                              </>
                            ) : (
                              line.text
                            )}
                          </li>
                        ))}
                      </ul>
                      <p className="text-[10px] leading-snug text-[#A39887]">
                        Every lineage recorded; every failure struck through in crimson. The roll reads the living
                        state — this lectern writes nothing.
                      </p>
                    </div>
                  );
                })()}

                {(selectedEntity.id === 'entity_asylum' || selectedEntity.id === 'entity_medicus_animi') && (() => {
                  // Wave 82 — the ward is no longer a count string: every inmate,
                  // psyche and twin-aware condition, exactly as the Polity card reads.
                  const board = asylumWardBoard(campaign);
                  return (
                    <div
                      data-testid="asylum-ward-board"
                      className="rounded border border-[#4E3E5E] bg-[#111018] px-2.5 py-2 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2 font-mono-num text-[9px] uppercase tracking-[0.16em] text-[#C9A8E8]">
                        <span>Asylum Isle · Ward roll</span>
                        <span>{board.count} held</span>
                      </div>
                      {board.lines.length === 0 ? (
                        <p data-testid="asylum-ward-empty" className="text-[11px] text-[#A39887]">
                          {board.emptyLine}
                        </p>
                      ) : (
                        <ul className="space-y-1">
                          {board.lines.map((line, index) => (
                            <li key={line.id} data-testid={`asylum-ward-${index}`}>
                              <div className="font-display text-[11px] text-[#F5DBA0]">{line.name}</div>
                              <div className="text-[10px] font-mono-num text-[#C9A8E8]">{line.detail}</div>
                              {line.disorder && (
                                <div className="text-[10px] text-[#F08E8E]">{line.disorder}</div>
                              )}
                            </li>
                          ))}
                        </ul>
                      )}
                      <p className="text-[10px] leading-snug text-[#A39887]">
                        The Medicus reads every mind he holds — catharsis, aversion and conditioning are still
                        chosen in the Polity ward. This roll writes nothing.
                      </p>
                    </div>
                  );
                })()}

                {(selectedEntity.id === 'entity_marble' || selectedEntity.id === 'entity_libitinarius') && (() => {
                  const board = marbleRemainsBoard(campaign);
                  return (
                    <div
                      data-testid="marble-remains-board"
                      className="rounded border border-[#5A4B3A] bg-[#111018] px-2.5 py-2 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2 font-mono-num text-[9px] uppercase tracking-[0.16em] text-[#D8B06A]">
                        <span>The Marble · Remains board</span>
                        <span>{board.count} awaiting</span>
                      </div>
                      {board.lines.length === 0 ? (
                        <p data-testid="marble-remains-empty" className="text-[11px] text-[#A39887]">
                          {board.emptyLine}
                        </p>
                      ) : (
                        <ul className="space-y-1">
                          {board.lines.map((line, index) => (
                            <li key={line.id} data-testid={`marble-remains-${index}`}>
                              <div className="font-display text-[11px] text-[#F5DBA0]">{line.name}</div>
                              <div className="text-[10px] font-mono-num text-[#9BB8FF]">{line.detail}</div>
                            </li>
                          ))}
                        </ul>
                      )}
                      <p className="text-[10px] leading-snug text-[#A39887]">
                        Every body is asked one question — burn, or bury. The Libitinarius judges nothing; the choice is the whole rite.
                      </p>
                    </div>
                  );
                })()}

                {(selectedEntity.id === 'entity_nocturne' || selectedEntity.id === 'entity_nocturne_tapster') && (() => {
                  const nocturne = nocturneLedger(campaign);
                  const lines = nocturneLedgerLines(campaign);
                  return (
                    <div
                      data-testid="nocturne-ledger-lines"
                      className="rounded border border-[#5A4B3A] bg-[#111018] px-2.5 py-2 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2 font-mono-num text-[9px] uppercase tracking-[0.16em] text-[#E0B04E]">
                        <span>The Nocturne · Vice ledger</span>
                        <span>
                          {nocturne.dealers} dealers · heat {nocturne.heat} · comfort{' '}
                          district {nocturne.comfortDistrict ? 'open' : 'closed'}
                        </span>
                      </div>
                      <p
                        data-testid="nocturne-tapster-quip"
                        className="font-serif text-[12px] leading-snug text-[#F5EAD6]"
                      >
                        “{tapsterLine(campaign)}”
                      </p>
                      <ul className="space-y-1">
                        {lines.map((line) => (
                          <li
                            key={line.id}
                            data-testid={`nocturne-ledger-line-${line.id}`}
                            data-kind={line.kind}
                            className="text-[11px] font-mono-num leading-snug text-[#D5CCB9]"
                          >
                            {line.text}
                          </li>
                        ))}
                      </ul>
                      <p className="text-[10px] leading-snug text-[#A39887]">
                        Read live from the household tavern and vice ledgers — the tap-room, the still and the
                        lane’s dealers move with the campaign. This board writes nothing.
                      </p>
                    </div>
                  );
                })()}

                {(selectedEntity.id === 'entity_chancery' ||
                  selectedEntity.id === 'entity_chancery_markus' ||
                  selectedEntity.id === 'entity_chancery_scribe') && (() => {
                  const chancery = chanceryLedger(campaign);
                  const lines = chanceryDossierLines(campaign);
                  return (
                    <div
                      data-testid="chancery-lines"
                      className="rounded border border-[#5A4B3A] bg-[#111018] px-2.5 py-2 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2 font-mono-num text-[9px] uppercase tracking-[0.16em] text-[#E0B04E]">
                        <span>Chancery of the Veil · Cursus Honorum</span>
                        <span>
                          {chancery.seat}/{chancery.seats} lit · {chancery.lacuna.chiselled}/
                          {chancery.lacuna.plaqueCount} chiselled
                        </span>
                      </div>
                      <ul className="space-y-1">
                        {lines.map((line) => (
                          <li
                            key={line.id}
                            data-testid={`chancery-line-${line.id}`}
                            data-kind={line.kind}
                            className={`text-[11px] font-mono-num leading-snug ${
                              line.kind === 'cursus'
                                ? 'text-[#F5DBA0]'
                                : line.kind === 'lacuna'
                                  ? 'text-[#8CF5E7]'
                                  : line.kind === 'markus'
                                    ? 'font-serif text-[12px] text-[#F5EAD6]'
                                    : line.kind === 'door'
                                      ? 'text-[#A39887]'
                                      : 'text-[#D5CCB9]'
                            }`}
                          >
                            {line.id === 'markus' ? (
                              <span data-testid="chancery-markus-line">{line.text}</span>
                            ) : line.id === 'lacuna' ? (
                              <span data-testid="chancery-lacuna-line">{line.text}</span>
                            ) : (
                              line.text
                            )}
                          </li>
                        ))}
                      </ul>
                      <p className="text-[10px] leading-snug text-[#A39887]">
                        Read live from the Cursus Honorum, the Witness Chain and the desk ledger — the
                        Chancery writes nothing here.
                      </p>
                    </div>
                  );
                })()}

                {/* Sanctuarium Aetheris — the Aetherium board (W8). Reads the
                    live faith, dominance and Aether-grid snapshot through
                    aetherSanctuaryStory.ts: flavour only, no new mechanics. */}
                {selectedEntity && (selectedEntity.id === 'entity_sanctuary_aetheris' || selectedEntity.id === 'entity_flamen_aetheris') && (
                    <div
                      data-testid="aether-grid-board"
                      className="rounded border border-[#3EE8D2]/35 bg-[#0F131C] px-3 py-2.5 space-y-2"
                    >
                      {(() => {
                        const board = aetherSanctuaryBoard(campaign);
                        return (
                          <>
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono-num text-[9px] uppercase tracking-[0.18em] text-[#3EE8D2]">
                                {board.title}
                              </span>
                              <span className="font-mono-num text-[8px] uppercase tracking-wider text-[#7E8A99]">
                                {board.caption}
                              </span>
                            </div>
                            <ul className="space-y-1">
                              {board.rows.map((row) => (
                                <li
                                  key={row.id}
                                  data-testid={`aether-grid-row-${row.id}`}
                                  data-tone={row.tone}
                                  className="flex items-baseline justify-between gap-3 text-[11px] font-mono-num leading-snug"
                                >
                                  <span className="uppercase tracking-wider text-[#A39887]">
                                    {row.label}
                                  </span>
                                  <span
                                    className={
                                      row.tone === 'gold'
                                        ? 'text-[#F5DBA0]'
                                        : row.tone === 'cyan'
                                          ? 'text-[#8CF5E7]'
                                          : 'text-[#D5CCB9]'
                                    }
                                  >
                                    {row.value}
                                  </span>
                                </li>
                              ))}
                            </ul>
                            <p
                              data-testid="aether-flamen-line"
                              className="border-t border-[#263041] pt-1.5 font-serif text-[12px] italic leading-snug text-[#F5EAD6]"
                            >
                              “{flamenAetherisLine(campaign)}”
                            </p>
                            <p className="text-[10px] leading-snug text-[#A39887]">
                              {board.closing}
                            </p>
                          </>
                        );
                      })()}
                    </div>
                  )}

                {selectedEntity &&
                  (selectedEntity.id === 'entity_madchen_yard' ||
                    selectedEntity.id === 'entity_madchen_vanguard' ||
                    selectedEntity.id === 'entity_drillmaster_vibia') &&
                  (() => {
                    const board = madchenYardBoard(campaign);
                    return (
                      <div
                        data-testid="madchen-yard-board"
                        className="mt-2 rounded-lg border border-[#F2C45A]/35 bg-[#17141C] p-3 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="font-mono-num text-[9px] uppercase tracking-[0.2em] text-[#F2C45A]">
                              {board.title} <span aria-hidden="true">·</span> {board.caption}
                            </div>
                            <div className="mt-0.5 font-display text-sm font-bold text-[#F5EAD6]">
                              {MADCHEN_YARD_NAME}
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-1">
                            <span
                              data-testid="madchen-yard-count"
                              className="rounded border border-[#F2C45A]/40 bg-[#241A12] px-1.5 py-0.5 font-mono-num text-[9px] uppercase text-[#F2C45A]"
                            >
                              On the roll {board.enrolled}
                            </span>
                            <span
                              data-testid="madchen-elite-count"
                              className="rounded border border-[#3EE8D2]/35 bg-[#0E2422] px-1.5 py-0.5 font-mono-num text-[9px] uppercase text-[#7CE0C9]"
                            >
                              Elite {board.graduated}
                            </span>
                          </div>
                        </div>
                        {board.rows.length > 0 ? (
                          <ul className="space-y-1.5">
                            {board.rows.map((row, idx) => (
                              <li
                                key={row.id}
                                data-testid={`madchen-yard-row-${idx}`}
                                className="rounded border border-[#3B322B] bg-[#0F0D13] px-2 py-1.5"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-display text-[12px] text-[#F5EAD6]">{row.name}</span>
                                  <span
                                    className={`font-mono-num text-[9px] uppercase tracking-wider ${
                                      row.graduated ? 'text-[#F2C45A]' : 'text-[#7CE0C9]'
                                    }`}
                                  >
                                    {row.label}
                                  </span>
                                </div>
                                <div className="mt-0.5 text-[10px] leading-snug text-[#A39887]">{row.detail}</div>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p data-testid="madchen-yard-empty" className="text-[11px] text-[#A39887]">
                            {board.emptyLine}
                          </p>
                        )}
                        {board.candidateLine && (
                          <p
                            data-testid="madchen-yard-candidates"
                            className="border-t border-[#263041] pt-1.5 text-[11px] leading-snug text-[#E3C98A]"
                          >
                            {board.candidateLine}
                          </p>
                        )}
                        <p
                          data-testid="madchen-yard-closing"
                          className="text-[10px] leading-snug text-[#A39887]"
                        >
                          {board.closing}
                        </p>
                      </div>
                    );
                  })()}

                {selectedEntity && (
                  <WorldRitesPanel
                    campaign={campaign}
                    selectedEntityId={selectedEntity.id}
                    onPerformCivicDuty={onPerformCivicDuty}
                    onWorldSentence={onWorldSentence}
                    onWorldWhisper={onWorldWhisper}
                  />
                )}

                {selectedEntity.actionTarget && (
                  <button
                    type="button"
                    data-testid="world3d-entity-action"
                    disabled={selectedEntity.actionDisabled}
                    onClick={() => {
                      const act = selectedEntity.actionTarget!;
                      if (act.kind === 'office_practice') {
                        if (onOpenOfficePractica) onOpenOfficePractica();
                        else onNavigateTheater('polity');
                      } else if (act.kind === 'gladiator') {
                        onLaunchGladiatorGames();
                      } else if (act.kind === 'civic_duty') {
                        setCivicFocus((prev) => ({
                          dutyId: act.dutyId,
                          nonce: (prev?.nonce ?? 0) + 1,
                        }));
                        window.setTimeout(() => {
                          document
                            .querySelector('[data-testid="civic-role-panel"]')
                            ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }, 0);
                      } else {
                        onNavigateTheater(act.theater);
                      }
                    }}
                    className="w-full py-2 rounded bg-[#D4A44A] hover:bg-[#E5B85C] text-[#0D0B0E] font-display font-bold text-xs uppercase tracking-wider transition-colors disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    {selectedEntity.actionLabel}
                  </button>
                )}
                {onHouseholdAction && selectedEntity.category === 'Spouse & Children' && (
                  <div className="border-t border-[#3B322B] pt-2 space-y-1.5">
                    <div className="font-mono-num text-[9px] uppercase tracking-wider text-[#F08E8E]">Citadel Actions</div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {selectedEntity.id === 'entity_spouse' && campaign.dynasty.spouseName && (
                        <>
                          <button type="button" onClick={() => onHouseholdAction('gift_spouse')} className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#3DA68F] bg-[#132622] text-[#7CE0C9]">Give Gift</button>
                          <button type="button" onClick={() => onHouseholdAction('tavern_spouse')} className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#D4A44A] bg-[#2D2415] text-[#F5DBA0]">Share a Drink</button>
                          <button type="button" onClick={() => onHouseholdAction('strike_spouse')} className="col-span-2 px-2 py-1 rounded text-[10px] font-display uppercase border border-[#8C3B3B] bg-[#1F1215] text-[#F08E8E]">Strike Spouse</button>
                        </>
                      )}
                      {selectedEntity.id.startsWith('entity_heir_') && (
                        <>
                          <button type="button" onClick={() => onHouseholdAction('strike_heir', selectedEntity.id.replace('entity_heir_', ''))} className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#8C3B3B] bg-[#1F1215] text-[#F08E8E]">Strike Heir</button>
                          <button type="button" onClick={() => onNavigateTheater('polity')} className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#4A3E33] bg-[#1A1620] text-[#EAE1D0]">Tutor in Polity</button>
                        </>
                      )}
                    </div>
                  </div>
                )}
                {onHouseholdAction && selectedEntity.id === 'entity_domus_villa' && (
                  <div className="border-t border-[#3B322B] pt-2 space-y-1.5">
                    <div className="font-mono-num text-[9px] uppercase tracking-wider text-[#F08E8E]">Citadel Actions</div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button type="button" disabled={campaign.slaves.length === 0} onClick={() => onHouseholdAction('beat_slave', campaign.slaves[0]?.id)} className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#8C3B3B] bg-[#1F1215] text-[#F08E8E] disabled:opacity-40">Beat a Slave</button>
                      <button type="button" disabled={!campaign.pets.some((p) => p.tamed)} onClick={() => onHouseholdAction('kill_pet', campaign.pets.find((p) => p.tamed)?.id)} className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#8C3B3B] bg-[#1F1215] text-[#F08E8E] disabled:opacity-40">Kill a Pet</button>
                    </div>
                  </div>
                )}
              </div>
            </div>
            );
          })()}

          {/* Quick Interactive Character & Landmark Roster */}
          <div className="gothic-panel rounded-lg p-3.5 space-y-2 max-h-[235px] overflow-y-auto">
            <div className="text-[11px] font-display uppercase tracking-wider text-[#C89B54]">
              3D World Characters & Landmarks ({worldEntities.length})
            </div>
            <div className="space-y-1">
              {worldEntities.map((ent) => (
                <button
                  key={ent.id}
                  type="button"
                  data-testid={`world3d-roster-${ent.id}`}
                  onClick={() => {
                    setSelectedEntityId(ent.id);
                    // The Chancery hides behind the acropolis: the generic
                    // south-east roster camera would look through the palace.
                    // Use its own south-west landmark framing for all three
                    // Chancery roster rows.
                    if (ent.id.startsWith('entity_chancery')) {
                      jumpToLandmark('chancery');
                      setSelectedEntityId(ent.id);
                      return;
                    }
                    // The Aetherium sits on the north-east shoulder: frame it
                    // with its own camera instead of the south-east default.
                    if (
                      ent.id === 'entity_sanctuary_aetheris' ||
                      ent.id === 'entity_flamen_aetheris'
                    ) {
                      jumpToLandmark('aether');
                      setSelectedEntityId(ent.id);
                      return;
                    }
                    // W2-LORE-91-01: the Acta Diurna's reading face looks north
                    // into the Forum. Frame the bronze head-on, close enough to
                    // read its three cut lines, instead of the generic
                    // south-east roster camera that would stare at the Marble's
                    // columbarium wall behind it.
                    if (ent.id === 'entity_acta_diurna' && cameraRef.current && controlsRef.current) {
                      // Rise just above the heads of the Veteran and the Forum
                      // crowd so the whole bronze face fills the frame:
                      // distance ~3.15 m (controls.minDistance is 3.2), level
                      // with the face at 2.2 m, looking down onto the slab.
                      controlsRef.current.target.set(ACTA_DIURNA_SITE.x, 1.42, ACTA_DIURNA_SITE.z);
                      cameraRef.current.position.set(ACTA_DIURNA_SITE.x, 2.2, ACTA_DIURNA_SITE.z - 3.05);
                      controlsRef.current.update();
                      renderOnceRef.current?.();
                      return;
                    }
                    if (cameraRef.current && controlsRef.current) {
                      let [ex, ey, ez] = ent.position;
                      if (ent.id === 'entity_sovereign') {
                        ex = heroPosRef.current.x;
                        ez = heroPosRef.current.z;
                        ey = isOnPalaceAcropolis(ex, ez) ? 1.1 : 0.02;
                      }
                      controlsRef.current.target.set(ex, ey + 1.0, ez);
                      cameraRef.current.position.set(ex + 3.6, ey + 3.8, ez + 4.8);
                      controlsRef.current.update();
                      renderOnceRef.current?.();
                    }
                  }}
                  className={`w-full text-left px-2.5 py-1.5 rounded border text-xs flex items-center justify-between gap-2 ${
                    selectedEntity.id === ent.id
                      ? 'bg-[#241D15] border-[#D4A44A] text-[#F5DBA0]'
                      : 'bg-[#131118] border-[#2C2630] text-[#C6BAA6] hover:border-[#6B573C]'
                  }`}
                >
                  <span className="truncate font-medium">{ent.name}</span>
                  <span className="text-[10px] font-mono-num text-[#7CE0C9] shrink-0">
                    {ent.category}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </aside>
      </div>

      {campaign.vetting.completed && (
        <>
          <CivicRolePanel
            key={civicFocus?.nonce ?? 0}
            campaign={campaign}
            focusDutyId={civicFocus?.dutyId ?? null}
            onPerformDuty={onPerformCivicDuty}
            onAdvanceCycle={onAdvanceCycle}
          />
          <CivicInstrumentsPanel
            campaign={campaign}
            onOpenResearchWindow={onOpenResearchWindow}
            onLicenseTech={onLicenseTech}
            onOpenTradeRoute={onOpenTradeRoute}
            onMaximizeTradeRoutes={onMaximizeTradeRoutes}
          />
        </>
      )}

      {/* Illustrated Atlas of Neo-Roma Atlantis — the complete Imperial Plate Archive */}
      {!atlasExpanded && (
        <button
          type="button"
          data-testid="artwork-atlas-open"
          onClick={() => setAtlasExpanded(true)}
          className="gothic-panel rounded-lg px-3.5 py-2 w-full flex items-center justify-between gap-3 border border-[#2F2A36] hover:border-[#D4A44A] transition-colors text-left"
        >
          <span className="flex items-center gap-2 min-w-0">
            <span aria-hidden="true" className="text-[#D4A44A]">▦</span>
            <span className="font-display text-[11px] font-bold uppercase tracking-wider text-[#F5DBA0]">
              Imperial Plate Archive
            </span>
          </span>
          <span className="font-mono-num text-[10px] uppercase tracking-wider text-[#7CE0C9] shrink-0">
            {ARTWORK_PLATES.length} plates · open
          </span>
        </button>
      )}
      {atlasExpanded && (
      <section data-testid="artwork-atlas" className="gothic-panel rounded-lg p-4 space-y-3.5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h3 className="font-display text-base font-bold text-[#F5DBA0]">
              Illustrated Atlas of Neo-Roma Atlantis ({ARTWORK_PLATES.length} Art Plates)
            </h3>
            <p className="text-xs text-[#A39887] max-w-2xl">
              {galleryCategory
                ? galleryCategory.blurb
                : 'The complete Imperial Plate Archive of src/assets/images: civic ledgers, arena blood, shadow rule, the Legio, the Atlantis Mädchen and the sovereign roster. Click any plate to inspect it full-screen.'}
            </p>
            <p className="text-[10px] font-mono-num uppercase tracking-wider text-[#7CE0C9]">
              Showing {visiblePlates.length} of {ARTWORK_PLATES.length} plates
              {galleryCategory ? ` · ${galleryCategory.label}` : ' · All volumes'}
            </p>
            {atlasExpanded ? (
              <button
                type="button"
                onClick={() => setAtlasExpanded(false)}
                className="px-3 py-1.5 rounded border border-[#3B322B] bg-[#17141C] text-[#C6BAA6] hover:text-[#EAE1D0] hover:border-[#6B573C] text-[11px] font-mono-num uppercase tracking-wider"
              >
                Collapse atlas
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setAtlasExpanded(true)}
                className="px-3.5 py-2 rounded bg-[#D4A44A] hover:bg-[#E4B860] text-[#0D0B0E] font-display font-bold text-[11px] uppercase tracking-wider"
              >
                Browse the {ARTWORK_PLATES.length}-plate archive
              </button>
            )}
          </div>
          <div className={atlasExpanded ? 'flex flex-wrap gap-1 max-w-3xl justify-end' : 'hidden'}>
            <button
              type="button"
              data-testid="atlas-filter-all"
              onClick={() => setGalleryFilter('all')}
              className={`px-2.5 py-1 rounded text-[10px] font-mono-num uppercase border ${
                galleryFilter === 'all'
                  ? 'bg-[#102427] border-[#3EE8D2] text-[#8CF5E7]'
                  : 'bg-[#141118] border-[#2E2934] text-[#A39887] hover:text-[#EAE1D0]'
              }`}
            >
              All ({ARTWORK_PLATES.length})
            </button>
            {ARTWORK_CATEGORIES.map((cat) => {
              const count = ARTWORK_PLATES.filter((plate) => plate.category === cat.id).length;
              return (
                <button
                  key={cat.id}
                  type="button"
                  data-testid={`atlas-filter-${cat.id}`}
                  onClick={() => setGalleryFilter(cat.id)}
                  className={`px-2.5 py-1 rounded text-[10px] font-mono-num uppercase border ${
                    galleryFilter === cat.id
                      ? 'bg-[#102427] border-[#3EE8D2] text-[#8CF5E7]'
                      : 'bg-[#141118] border-[#2E2934] text-[#A39887] hover:text-[#EAE1D0]'
                  }`}
                >
                  {cat.label} ({count})
                </button>
              );
            })}
          </div>
        </div>

        {/* Collapsed preview: compact 4-plate strip — does not duplicate the full archive grid */}
        {!atlasExpanded && (
          <div className="grid grid-cols-4 gap-3">
            {ARTWORK_PLATES.slice(0, 4).map((plate) => (
              <button
                key={plate.id}
                type="button"
                onClick={() => setLightboxPlate(plate)}
                className="group gothic-surface rounded-lg overflow-hidden text-left border border-[#2F2A36] hover:border-[#D4A44A] transition-colors flex flex-col"
              >
                <div className="relative h-24 bg-[#0B0A0E] overflow-hidden w-full">
                  <img
                    src={plate.thumb}
                    alt={plate.title}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
                <div className="p-2 space-y-0.5">
                  <div className="font-display text-[11px] font-bold text-[#F5DBA0] line-clamp-1">
                    {plate.title}
                  </div>
                  <div className="text-[9px] font-mono-num uppercase tracking-wider text-[#7CE0C9]">
                    Plate {plate.plate}
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}

        <div className={atlasExpanded ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3' : 'hidden'}>
          {visiblePlates.map((plate) => (
            <button
              key={plate.id}
              type="button"
              data-testid={`atlas-plate-${plate.id}`}
              onClick={() => setLightboxPlate(plate)}
              className="group gothic-surface rounded-lg overflow-hidden text-left border border-[#2F2A36] hover:border-[#D4A44A] transition-colors flex flex-col"
            >
              <div className="relative h-36 bg-[#0B0A0E] overflow-hidden w-full">
                <img
                  src={plate.thumb}
                  alt={plate.title}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-[#0D0B10]/85 border border-[#6B573C]/70 text-[9px] font-mono-num text-[#C6BAA6]">
                  Plate {plate.plate}
                </span>
                {plate.clause && (
                  <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-[#0D0B10]/85 border border-[#D4A44A]/50 text-[9px] font-mono-num text-[#F5DBA0]">
                    {plate.clause}
                  </span>
                )}
              </div>
              <div className="p-2.5 space-y-1">
                <div className="font-display text-xs font-bold text-[#F5DBA0] line-clamp-1">
                  {plate.title}
                </div>
                <p className="text-[11px] text-[#B8AE9C] line-clamp-2 leading-snug">
                  {plate.caption}
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>
      )}

      {/* Fullscreen Art Lightbox Modal */}
      {lightboxPlate && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxPlate(null)}
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="gothic-panel rounded-lg max-w-4xl w-full overflow-hidden border border-[#D4A44A]"
          >
            <img
              src={lightboxPlate.image}
              alt={lightboxPlate.title}
              className="w-full max-h-[72vh] object-contain bg-[#09080C]"
            />
            <div className="p-4 flex items-center justify-between gap-4">
              <div>
                <div className="text-[10px] font-mono-num uppercase text-[#3EE8D2]">
                  Plate {lightboxPlate.plate} ·{' '}
                  {ARTWORK_CATEGORIES.find((c) => c.id === lightboxPlate.category)?.label ??
                    lightboxPlate.category}
                  {lightboxPlate.clause ? ` · ${lightboxPlate.clause}` : ''}
                </div>
                <h4 className="font-display text-base font-bold text-[#F5DBA0]">
                  {lightboxPlate.title}
                </h4>
                <p className="text-xs text-[#D2C8B6] mt-0.5">{lightboxPlate.caption}</p>
              </div>
              <button
                type="button"
                onClick={() => setLightboxPlate(null)}
                className="px-4 py-2 rounded bg-[#D4A44A] text-[#0D0B0E] font-display font-bold text-xs uppercase shrink-0"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
