import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { audioEngine } from '../game/audio';
import { AI_COMPANIONS, ASSET_PATHS } from '../game/data';
import {
  ARTWORK_CATEGORIES,
  ARTWORK_PLATES,
  type ArtworkCategoryId,
  type ArtworkPlate,
} from '../game/artworkCatalog';
import { getCharacterPortrait } from '../game/characterPortraits';
import { getOfficeDef, resolveVettingInquiries } from '../game/polityEngine';
import { OFFICE_PRACTICE_IDS, officePracticeView } from '../game/officePractices';
import { OFFICE_CRESTS } from '../game/officeCrests';
import {
  civicRoleDuties,
  civicRoleProgress,
  currentCivicRole,
} from '../game/civicRoleEngine';
import { ActiveTheater, CampaignState, OfficePracticeId } from '../game/types';
import { CharacterStage3D, type CharacterStage3DProps } from './CharacterStage3D';
import { CivicRolePanel } from './CivicRolePanel';
import { VettingSpeechOverlay } from './VettingSpeechOverlay';
import {
  ActorAnimController,
  ActorAnimState,
  ArticulatedActorRig,
  CombatVfxManager,
  type HumanoidArchetype,
  THEME_RIG_PALETTES,
  addDustMotes,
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
  computeSoftwareGlCooldownMs,
  computeSovereignStep,
  computeStructuralSceneKey,
  isOnPalaceAcropolis,
  isSoftwareWebGLRendererName,
  resolveCitizenArchetype,
  resolveSovereignRigOptions,
  shouldThrottleSoftwareFrame,
} from './world3d';

export type WorldLandmarkId =
  | 'overview'
  | 'palace'
  | 'councils'
  | 'domus'
  | 'houses'
  | 'gladiators'
  | 'rivals'
  | 'forum'
  | 'vetting'
  | 'offices';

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
    | 'Doctrinal Office';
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
  onPerformCivicDuty: (dutyId: string, choiceId: string) => void;
  onAnswerVetting: (inquiryId: string, optionIndex: number) => { accepted: boolean; feedback: string };
  onLaunchVettingDuel: () => void;
  onOpenOfficePractica?: () => void;
  onHouseholdAction?: (
    action: 'strike_spouse' | 'strike_heir' | 'beat_slave' | 'kill_pet' | 'gift_spouse' | 'tavern_spouse',
    targetId?: string
  ) => void;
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

function createLabelSprite(
  title: string,
  badgeColorHex: string,
  subLabel?: string,
): { sprite: THREE.Sprite; texture: THREE.CanvasTexture; material: THREE.SpriteMaterial } {
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 84;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = 'rgba(12, 11, 17, 0.86)';
    ctx.strokeStyle = badgeColorHex;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(6, 8, 308, 68, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#F5DBA0';
    ctx.font = 'bold 21px Cinzel, Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(title.slice(0, 24), 160, 38);

    if (subLabel) {
      ctx.fillStyle = badgeColorHex;
      ctx.font = '15px JetBrains Mono, monospace';
      ctx.fillText(subLabel.slice(0, 30), 160, 62);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
  });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(2.35, 0.62, 1);
  sprite.renderOrder = 10;
  return { sprite, texture, material };
}

const LANDMARK_CAMERAS: Record<
  WorldLandmarkId,
  { label: string; pos: [number, number, number]; target: [number, number, number] }
> = {
  overview: { label: 'Imperium Overview', pos: [0, 22, 30], target: [0, 1.3, -4.6] },
  palace: { label: 'Imperial Palace & Holograms', pos: [0, 5.6, 2.8], target: [0, 2.5, -5.5] },
  councils: { label: 'Councils & AI Senate', pos: [-4.2, 4.8, 1.6], target: [-10.2, 1.5, -3.5] },
  domus: { label: 'Domus: Spouse & Children', pos: [-4.5, 4.2, 12.2], target: [-9.2, 1.2, 7.2] },
  houses: { label: 'Houses & Citizens', pos: [-13.8, 5.2, 13.0], target: [-8.5, 1.0, 8.2] },
  gladiators: { label: 'Gladiator Arena Fight', pos: [10.2, 6.2, 13.4], target: [10.2, 1.2, 6.2] },
  rivals: { label: 'Rival Leaders Pavilion', pos: [4.5, 4.6, 0.8], target: [10.0, 1.4, -4.5] },
  forum: { label: 'Civic Quarter & Forum', pos: [9.7, 8.4, -3.4], target: [0, 1.5, -16.2] },
  vetting: { label: 'Trial of Spirit · Examinator', pos: [0.9, 2.95, 3.55], target: [-0.85, 1.4, 0.5] },
  offices: { label: 'Doctrinal Offices', pos: [0, 7.2, 13.5], target: [0, 0.4, 2.6] },
};

/** Examinator-III stands at the Gate of Initiation in the main plaza. */
const VETTING_AGENT_POS: [number, number] = [-2.75, 0.95];
const VETTING_AGENT_INTERACT_RADIUS = 4.4;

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

// The Illustrated Atlas is driven by the canonical plate catalogue in
// src/game/artworkCatalog.ts — all 97 plates of the documented archive.

interface DynamicActorSlot {
  rig: ArticulatedActorRig;
  ctrl: ActorAnimController;
  isMartial?: boolean;
  wasAttacking?: boolean;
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
  onPerformCivicDuty,
  onAnswerVetting,
  onLaunchVettingDuel,
  onOpenOfficePractica,
  onHouseholdAction,
}) => {
  const initialLandmark: WorldLandmarkId = campaign.vetting.completed ? 'overview' : 'vetting';
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [activeLandmark, setActiveLandmark] = useState<WorldLandmarkId>(initialLandmark);
  const [followSovereign, setFollowSovereign] = useState<boolean>(false);
  const [galleryFilter, setGalleryFilter] = useState<'all' | ArtworkCategoryId>('all');
  const [lightboxPlate, setLightboxPlate] = useState<ArtworkPlate | null>(null);
  const [atlasExpanded, setAtlasExpanded] = useState(false);
  const [sovereignHudState, setSovereignHudState] = useState<ActorAnimState>('idle');
  const [civicFocus, setCivicFocus] = useState<{ dutyId: string; nonce: number } | null>(null);
  const [nearExaminator, setNearExaminator] = useState(false);
  const nearExaminatorRef = useRef(false);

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

    // 1) Sovereign Player Avatar
    list.push({
      id: 'entity_sovereign',
      name: campaign.profile.name,
      subtitle: `${officeDef.title} · House ${campaign.dynasty.houseName}`,
      category: 'Sovereign',
      description: `Walk the city freely with WASD / Arrow Keys or double-click the ground. Your office decides your civic role — ${civicRole.name} — and each role has its own three duties at the civic posts. Cross the north bridge to the Civic Quarter, visit the Amphitheatrum, or inspect any neighbour, Doctrinal Office pavilion or landmark.`,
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
      description: 'A weathered veteran of the old campaigns, watching the Quarter from the edge of the forum. The 3D figure is modelled from the citizen-hero plate; his coat has seen more winters than most offices.',
      imagePath: ASSET_PATHS.heroPortrait,
      statsLine: 'Civic Quarter neighbour · 3D portrait from the 2D plate',
      position: [4.05, 0, 5.72],
    });

    // 2) Imperial Palace & Civic Hologram
    list.push({
      id: 'entity_palace_holo',
      name: 'Palatium Imperatoris & Civic Hologram',
      subtitle: 'Imperator Aurelian Prime · §0.1 Sovereign Throne',
      category: 'Palace & Holograms',
      description:
        'The obsidian-and-brass Throne Citadel projects a live cyan civic telemetry hologram: the city’s wards, its water rota and the sealed laws of Lex Atlantis.',
      imagePath: ASSET_PATHS.palaceHolograms,
      statsLine: `Imperator Seat · Cycle ${campaign.cycle} · ${campaign.enactedLawIds.length} Laws Sealed`,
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

    // 3) Imperial Councils & Autonomous AI Citizens
    campaign.autonomousAgents.slice(0, 7).forEach((agent, idx) => {
      const arcAngle = ((idx - 3) / 6) * Math.PI * 0.85;
      const cx = -10.2 + Math.cos(arcAngle) * 3.2;
      const cz = -3.5 + Math.sin(arcAngle) * 3.2;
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

    // 4) Domus Patriciorum: Sovereign Villa, Spouse, Children & Houses
    list.push({
      id: 'entity_domus_villa',
      name: `Domus ${campaign.dynasty.houseName} & Patrician Houses`,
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
        ? `Sworn Spouse of House ${campaign.dynasty.houseName}`
        : 'Unwed Patrician Courtier · Eligible for Matrimonium (45+ Affinity)',
      category: 'Spouse & Children',
      description: campaign.dynasty.spouseName
        ? `Presides over Domus ${campaign.dynasty.houseName} since Cycle ${campaign.dynasty.marriedCycle ?? 1}, advising on household politics and ready to deploy as a free-will battlefield ally.`
        : 'Build 45+ Affinity with any citizen in the Polity to celebrate a Roman-Cyberpunk marriage and establish your dynastic line.',
      imagePath: getCharacterPortrait('spouse', { gender: spouseGender }),
      statsLine: campaign.dynasty.spouseName ? 'Bond: Sworn Partner · Free-Will Ally' : 'Status: Courtship Open',
      position: [-7.6, 0, 6.4],
      actionLabel: 'Manage Marriage & Family',
      actionTarget: { kind: 'theater', theater: 'polity' },
    });

    if (campaign.dynasty.heirs.length > 0) {
      campaign.dynasty.heirs.slice(0, 4).forEach((heir, idx) => {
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
          position: [-8.4 + idx * 1.15, 0, 8.5],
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
        position: [-8.4, 0, 8.5],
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
            : 'Holographic foreign legation projecting regulatory sanctions against Atlantis.'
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
  }>({
    x: 0,
    z: 1.8,
    yaw: 0,
    targetX: null,
    targetZ: null,
  });
  const pressedKeysRef = useRef<Set<string>>(new Set());
  const followRef = useRef<boolean>(followSovereign);
  followRef.current = followSovereign;
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const renderOnceRef = useRef<(() => void) | null>(null);
  const selectEntityCallbackRef = useRef<(id: string) => void>(setSelectedEntityId);
  selectEntityCallbackRef.current = setSelectedEntityId;

  const runtimeRef = useRef<SceneRuntimeState | null>(null);
  const rebuildDynamicRef = useRef<((camp: CampaignState, officeTitle: string) => void) | null>(null);

  // Mount WebGLRenderer, Scene, static city, civic quarter GLB, arena actors & animation loop ONCE
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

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
    scene.background = new THREE.Color(0x090b12);
    if (!isSoftwareGl) {
      scene.fog = new THREE.FogExp2(0x090b12, 0.012);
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
    scene.add(new THREE.HemisphereLight(0x7fb5d9, 0x241912, isSoftwareGl ? 1.55 : 0.9));

    const sunLight = new THREE.DirectionalLight(0xffdfb0, isSoftwareGl ? 2.6 : 2.1);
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

    if (!isSoftwareGl) {
      const holoPoint = new THREE.PointLight(0x3ee8d2, 2.8, 18, 1.5);
      holoPoint.position.set(0, 4.4, -5.5);
      scene.add(holoPoint);

      const arenaFireLight = new THREE.PointLight(0xff7b32, 2.2, 14, 1.6);
      arenaFireLight.position.set(10.2, 2.6, 6.2);
      scene.add(arenaFireLight);

      const civicForumGlow = new THREE.PointLight(0x3ee8d2, 2.6, 20, 1.5);
      civicForumGlow.position.set(0, 5.0, -16.2);
      scene.add(civicForumGlow);
      const civicBridgeWarmth = new THREE.PointLight(0xffb45e, 2.2, 15, 1.6);
      civicBridgeWarmth.position.set(0, 2.6, -12.4);
      scene.add(civicBridgeWarmth);
    }

    // Static Architectural Materials (lightweight Lambert on large static surfaces under software WebGL)
    const createSurfaceMat = (color: number, roughness: number, metalness = 0.1): THREE.Material =>
      isSoftwareGl
        ? new THREE.MeshLambertMaterial({ color })
        : new THREE.MeshStandardMaterial({ color, roughness, metalness });

    const basaltMat = createSurfaceMat(0x1e1d26, 0.82, 0.14);
    const marbleMat = createSurfaceMat(0x35313d, 0.56, 0.18);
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

    const staticTextures: THREE.Texture[] = [];
    const staticSpriteMats: THREE.SpriteMaterial[] = [];
    const staticPickables: THREE.Object3D[] = [];
    const staticRigs: ArticulatedActorRig[] = [];
    const actorRigById = new Map<string, ArticulatedActorRig>();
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
    ) => {
      const { sprite, texture, material } = createLabelSprite(title, colorHex, sub);
      sprite.position.set(0, yOffset, 0);
      parent.add(sprite);
      staticTextures.push(texture);
      staticSpriteMats.push(material);
    };

    // Crisp ink-woodcut contour lines instead of a softening screen wash.
    // Hardware GPUs get sharp black silhouette + crease edges; software
    // WebGL skips them so the SwiftShader path keeps its frame budget.
    const inkOutlineMaterial = new THREE.LineBasicMaterial({
      color: 0x05060b,
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
    });
    const addInkOutline = (root: THREE.Object3D, angle = 26) => {
      if (isSoftwareGl) return;
      root.traverse((child) => {
        const mesh = child as THREE.Mesh;
        if (!mesh.isMesh || !mesh.geometry) return;
        const edges = new THREE.EdgesGeometry(mesh.geometry, angle);
        const line = new THREE.LineSegments(edges, inkOutlineMaterial);
        line.renderOrder = 2;
        mesh.add(line);
      });
    };

    // ==================== 1. OCEAN & ISLAND LANDSCAPE ====================
    const ocean = new THREE.Mesh(
      new THREE.CylinderGeometry(34, 34, 0.3, isSoftwareGl ? 20 : 48),
      createSurfaceMat(0x0b1924, 0.25, 0.55),
    );
    ocean.position.y = -0.45;
    scene.add(ocean);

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

    const acropolisPlinth = new THREE.Mesh(new THREE.BoxGeometry(7.6, 1.1, 6.2), marbleMat);
    acropolisPlinth.position.y = 0.55;
    acropolisPlinth.receiveShadow = receiveShadow;
    palaceGroup.add(acropolisPlinth);

    const palaceSteps = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.55, 1.8), brassMat);
    palaceSteps.position.set(0, 0.28, 3.4);
    palaceGroup.add(palaceSteps);

    for (let px = -3.0; px <= 3.0; px += 1.5) {
      const col = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.22, 2.5, isSoftwareGl ? 6 : 10),
        marbleMat,
      );
      col.position.set(px, 2.35, 2.4);
      col.castShadow = castShadow;
      palaceGroup.add(col);

      const colBack = col.clone();
      colBack.position.set(px, 2.35, -2.2);
      palaceGroup.add(colBack);
    }

    const sanctumHall = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.4, 3.6), basaltMat);
    sanctumHall.position.set(0, 2.3, -0.3);
    palaceGroup.add(sanctumHall);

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
      brassMat,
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
    const skylineMat = createSurfaceMat(0x10121d, 0.95, 0.08);
    const skylineBannerMat = createSurfaceMat(0x641c24, 0.88, 0.05);
    [
      { x: -24, z: -11, w: 4.3, d: 4.1, h: 10.5, spire: 5.8, accent: windowGlowMat },
      { x: 24, z: -14, w: 4.8, d: 4.2, h: 13.5, spire: 6.8, accent: holoCyanMat },
      { x: -25, z: 8, w: 3.8, d: 3.9, h: 9.2, spire: 5.2, accent: holoCyanMat },
      { x: 24, z: 9, w: 4.2, d: 4.0, h: 11.2, spire: 6.0, accent: windowGlowMat },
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

    // ==================== 3. CURIA CONSILIORUM (COUNCILS) ====================
    const councilCenter = new THREE.Group();
    councilCenter.position.set(-10.2, 0, -3.5);

    const councilFloor = new THREE.Mesh(
      new THREE.CylinderGeometry(4.2, 4.5, 0.25, isSoftwareGl ? 14 : 24),
      marbleMat,
    );
    councilFloor.position.y = 0.12;
    councilCenter.add(councilFloor);

    const councilArch = new THREE.Mesh(
      new THREE.TorusGeometry(
        3.8,
        0.18,
        isSoftwareGl ? 5 : 8,
        isSoftwareGl ? 14 : 24,
        Math.PI * 1.15,
      ),
      brassMat,
    );
    councilArch.rotation.x = Math.PI / 2;
    councilArch.rotation.z = Math.PI * 0.42;
    councilArch.position.y = 2.1;
    councilCenter.add(councilArch);

    const bftCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), holoCyanMat);
    bftCore.position.y = 1.65;
    addStaticLabel(councilCenter, 'Curia Consiliorum', '#3EE8D2', 3.1, '4 Councils & BFT Holo');
    councilCenter.add(bftCore);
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

    const arenaCrowdBobbers: Array<{ mesh: THREE.Object3D; phase: number }> = [];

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
    for (let i = 0; i < (isSoftwareGl ? 12 : 22); i += 1) {
      const angle = (i / (isSoftwareGl ? 12 : 22)) * Math.PI * 2;
      const spectator = new THREE.Group();
      const torso = new THREE.Mesh(
        new THREE.ConeGeometry(0.2, 0.58, 5),
        i % 4 === 0 ? marbleMat : basaltMat,
      );
      torso.position.y = 2.6;
      const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.125, 6, 5),
        i % 5 === 0 ? windowGlowMat : basaltMat,
      );
      head.position.y = 3.02;
      spectator.add(torso, head);
      spectator.position.set(Math.cos(angle) * 5.27, 0, Math.sin(angle) * 5.27);
      spectator.rotation.y = Math.PI - angle;
      arenaGroup.add(spectator);
      arenaCrowdBobbers.push({ mesh: spectator, phase: i * 0.83 });
    }
    [
      { ox: -3.55, oz: -2.65, h: 2.2, spire: 2.35 },
      { ox: 3.55, oz: -2.65, h: 2.2, spire: 2.35 },
      { ox: 0, oz: -3.75, h: 1.65, spire: 1.9 },
    ].forEach((spire) => {
      const tower = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, spire.h, 0.42),
        basaltMat,
      );
      tower.position.set(spire.ox, 2.2 + spire.h / 2, spire.oz);
      arenaGroup.add(tower);
      const cap = new THREE.Mesh(
        new THREE.ConeGeometry(0.36, spire.spire, 4),
        roofTileMat,
      );
      cap.rotation.y = Math.PI / 4;
      cap.position.set(spire.ox, 2.2 + spire.h + spire.spire / 2, spire.oz);
      arenaGroup.add(cap);
    });
    addStaticLabel(
      arenaGroup,
      'PANEM ET CIRCENSES',
      '#F08E8E',
      5.25,
      'MORS VEL GLORIA · THE MOB IS WATCHING',
    );

    const combatPivot = new THREE.Group();
    combatPivot.position.y = ARENA_CENTER_WORLD[1];

    const murmilloRig = buildArticulatedHumanoid({
      archetype: 'murmillo',
      castShadow,
      receiveShadow,
    });
    const murmilloCtrl = createActorAnimController(murmilloRig, { phaseOffset: 0.15 });
    staticRigs.push(murmilloRig);
    actorRigById.set('murmillo', murmilloRig);

    const retiariusRig = buildArticulatedHumanoid({
      archetype: 'retiarius',
      castShadow,
      receiveShadow,
    });
    const retiariusCtrl = createActorAnimController(retiariusRig, { phaseOffset: 0.55 });
    staticRigs.push(retiariusRig);
    actorRigById.set('retiarius', retiariusRig);

    const arenaLionRig = buildArticulatedBeast({
      archetype: 'arena_lion',
      castShadow,
      receiveShadow,
    });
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
    }> = [];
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

      addStaticLabel(officeGroup, meta.name, meta.color, 2.4, meta.latin);
      addInkOutline(officeGroup);
      attachPickableTo(staticPickables, officeGroup, `entity_office_${officeId}`);
      scene.add(officeGroup);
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

    // ==================== 7b. CIVIC QUARTER (BLENDER GLB) ====================
    // The former northern war frontier is now the walkable Civic Quarter: the
    // Blender-authored GLB adds the forum hall, insulae, gate, lanterns and the
    // aquila above the north bridge. Decorative only; the three posts above
    // remain the role-duty interaction points.
    let civicQuarterDisposed = false;
    let examinatorModel: THREE.Object3D | null = null;
    let markusModelLoaded = false;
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

    // ==================== 8. COMBAT VFX MANAGER & DYNAMIC ACTORS LAYER ====================
    const vfxManager = new CombatVfxManager(scene, { maxActive: 64 });
    const dynamicRoot = new THREE.Group();
    dynamicRoot.name = 'dynamic_actors_layer';
    scene.add(dynamicRoot);

    const arenaDuelSim = new ArenaDuelSimulator();
    const npcCrowd = new NpcCrowdController(7, 4);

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
      'Shadow Chancellor · Manus Velium',
      '#C89B54',
      -0.5,
      2.46,
      () => {
        markusModelLoaded = true;
        rebuildDynamicRef.current?.(campaignRef.current, officeTitleRef.current);
      },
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
    let simElapsed = 0;

    const applyNpcCrowdPoses = (dyn: DynamicSceneState) => {
      for (let i = 0; i < dyn.citizenSlots.length; i++) {
        const slot = dyn.citizenSlots[i];
        const pose = npcCrowd.citizenPoses[i];
        slot.rig.root.position.set(pose.x, pose.y, pose.z);
        slot.rig.root.rotation.y = pose.yaw;
        slot.ctrl.setState(pose.state);
      }

      const spPose = npcCrowd.spousePose;
      dyn.spouseSlot.rig.root.position.set(spPose.x, spPose.y, spPose.z);
      dyn.spouseSlot.rig.root.rotation.y = spPose.yaw;
      dyn.spouseSlot.ctrl.setState(spPose.state);

      for (let i = 0; i < dyn.heirSlots.length; i++) {
        const slot = dyn.heirSlots[i];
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
      dyn.houndSlot.rig.root.position.set(hdPose.x, hdPose.y, hdPose.z);
      dyn.houndSlot.rig.root.rotation.y = hdPose.yaw;
      dyn.houndSlot.ctrl.setState(hdPose.state);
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

      const rigs: ArticulatedActorRig[] = [];
      const allControllers: ActorAnimController[] = [];
      const textures: THREE.Texture[] = [];
      const spriteMats: THREE.SpriteMaterial[] = [];
      const extraGeos: THREE.BufferGeometry[] = [];
      const extraMats: THREE.Material[] = [];
      const pickables: THREE.Object3D[] = [];

      const addDynLabel = (
        parent: THREE.Object3D,
        title: string,
        colorHex: string,
        yOffset: number,
        sub?: string,
      ) => {
        // The Trial of Spirit is framed as a close-up conversation; suppress
        // the big name sprites at this stage so Examinator-III and his speech
        // balloon stay legible. Full labels return when citizenship is sealed.
        if (!camp.vetting.completed) return;
        const { sprite, texture, material } = createLabelSprite(title, colorHex, sub);
        sprite.position.set(0, yOffset, 0);
        parent.add(sprite);
        textures.push(texture);
        spriteMats.push(material);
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
      imperatorRig.root.position.set(0, 1.1, -3.65);
      addDynLabel(imperatorRig.root, 'Imperator Aurelian', '#E0B04E', 1.9, '§0.1 Palace Throne');
      const imperatorCtrl = createActorAnimController(imperatorRig, { phaseOffset: 0.2 });
      rigs.push(imperatorRig);
      allControllers.push(imperatorCtrl);
      attachPickableTo(pickables, imperatorRig.root, 'entity_palace_holo');
      dynamicRoot.add(imperatorRig.root);

      const praetorianCtrls: ActorAnimController[] = [];
      [-1.4, 1.4].forEach((gx, gIdx) => {
        const guardRig = buildArticulatedHumanoid({
          archetype: 'praetorian',
          castShadow,
          receiveShadow,
        });
        guardRig.root.position.set(gx, 1.1, -3.3);
        const guardCtrl = createActorAnimController(guardRig, {
          phaseOffset: 0.7 + gIdx * 1.2,
        });
        rigs.push(guardRig);
        allControllers.push(guardCtrl);
        praetorianCtrls.push(guardCtrl);
        attachPickableTo(pickables, guardRig.root, 'entity_palace_holo');
        dynamicRoot.add(guardRig.root);
      });

      // Markus Vellus — use the Blender character once it has loaded; the
      // articulated placeholder keeps the spot occupied until then.
      if (!markusModelLoaded) {
        const markusRig = buildArticulatedHumanoid({
          archetype: 'markus',
          castShadow,
          receiveShadow,
        });
        markusRig.root.position.set(2.2, 0, -2.0);
        addDynLabel(markusRig.root, 'Markus Vellus', '#C89B54', 1.75, 'Shadow Chancellor');
        const markusCtrl = createActorAnimController(markusRig, { phaseOffset: 1.1 });
        rigs.push(markusRig);
        allControllers.push(markusCtrl);
        attachPickableTo(pickables, markusRig.root, 'entity_markus');
        dynamicRoot.add(markusRig.root);
      }

      // Autonomous Citizens (up to 7)
      const citizenSlots: DynamicActorSlot[] = [];
      camp.autonomousAgents.slice(0, 7).forEach((agent, idx) => {
        const arch = resolveCitizenArchetype(agent.role);
        const rig = buildArticulatedHumanoid({
          archetype: arch,
          gender: agent.gender,
          castShadow,
          receiveShadow,
        });
        const ctrl = createActorAnimController(rig, { phaseOffset: idx * 0.63 });
        addDynLabel(rig.root, agent.name, '#3EE8D2', 1.7, agent.officeTitle);
        rigs.push(rig);
        allControllers.push(ctrl);
        citizenSlots.push({ rig, ctrl });
        attachPickableTo(pickables, rig.root, `entity_agent_${agent.id}`);
        dynamicRoot.add(rig.root);
      });

      // Domus Villa Label + Arena Wins Label (anchor groups)
      const domusLabelAnchor = new THREE.Group();
      domusLabelAnchor.position.set(-9.4, 1.55 + 1.45, 6.8);
      addDynLabel(
        domusLabelAnchor,
        `Domus ${camp.dynasty.houseName}`,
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
      const spouseCtrl = createActorAnimController(spouseRig, { phaseOffset: 0.45 });
      rigs.push(spouseRig);
      allControllers.push(spouseCtrl);
      attachPickableTo(pickables, spouseRig.root, 'entity_spouse');
      dynamicRoot.add(spouseRig.root);
      const spouseSlot: DynamicActorSlot = { rig: spouseRig, ctrl: spouseCtrl };

      // Heirs / Academy Wards
      const heirSlots: DynamicActorSlot[] = [];
      if (camp.dynasty.heirs.length > 0) {
        camp.dynasty.heirs.slice(0, 4).forEach((heir, idx) => {
          const isMartial = heir.doctrineFocus === 'Martial';
          const rig = buildArticulatedHumanoid({
            archetype: 'heir',
            scale: 0.68,
            gender: heir.gender,
            doctrineFocus: heir.doctrineFocus,
            madchenEnrolled: Boolean(heir.madchen?.enrolled),
            castShadow,
            receiveShadow,
          });
          addDynLabel(rig.root, heir.name, '#7CE0C9', 1.28, `Heir · ${heir.doctrineFocus}`);
          const ctrl = createActorAnimController(rig, { phaseOffset: 0.3 + idx * 0.5 });
          rigs.push(rig);
          allControllers.push(ctrl);
          heirSlots.push({ rig, ctrl, isMartial });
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
      const houndCtrl = createActorAnimController(houndRig, { phaseOffset: 0.8 });
      rigs.push(houndRig);
      allControllers.push(houndCtrl);
      attachPickableTo(pickables, houndRig.root, 'entity_domus_villa');
      dynamicRoot.add(houndRig.root);
      const houndSlot: DynamicActorSlot = { rig: houndRig, ctrl: houndCtrl };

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
        addDynLabel(
          rivalRig.root,
          `${rival.leaderName}${rival.stigmatizedSuffix}`,
          '#C792E8',
          1.78,
          `Rival · Inf ${rival.influence}%`,
        );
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
      };
      // Seed initial patrol positions, facing yaws, and anim states before frame 0 render
      npcCrowd.update(
        simElapsed,
        citizenSlots.length,
        runtime.dynamic.heirMartialFlags,
      );
      applyNpcCrowdPoses(runtime.dynamic);
      runtime.pickableObjects = [...runtime.staticPickables, ...pickables];
      runtime.builtKey = computeStructuralSceneKey(camp, officeTitle);
    };

    rebuildDynamicRef.current = rebuildDynamicActors;
    rebuildDynamicActors(campaignRef.current, officeTitleRef.current);

    let lastHudSovState: ActorAnimState = 'idle';

    const syncSimulatorPosesAndStates = () => {
      const m = arenaDuelSim.murmillo;
      murmilloRig.root.position.set(m.x, m.y, m.z);
      murmilloRig.root.rotation.y = m.yaw;
      murmilloCtrl.setState('idle');

      const ret = arenaDuelSim.retiarius;
      retiariusRig.root.position.set(ret.x, ret.y, ret.z);
      retiariusRig.root.rotation.y = ret.yaw;
      retiariusCtrl.setState('idle');

      const lion = arenaDuelSim.arenaLion;
      arenaLionRig.root.position.set(lion.x, lion.y, lion.z);
      arenaLionRig.root.rotation.y = lion.yaw;
      arenaLionCtrl.setState('idle');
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
          selectEntityCallbackRef.current(entityId);
          return;
        }
      }
      // Single click on open ground walks there; double-click still works too.
      const groundHits = raycaster.intersectObjects([mainIsland, civicIsland, stoneBridge], false);
      if (groundHits.length > 0) {
        const pt = groundHits[0].point;
        heroPosRef.current.targetX = Math.max(SOVEREIGN_BOUNDS.minX, Math.min(SOVEREIGN_BOUNDS.maxX, pt.x));
        heroPosRef.current.targetZ = Math.max(SOVEREIGN_BOUNDS.minZ, Math.min(SOVEREIGN_BOUNDS.maxZ, pt.z));
      }
    };

    const onCanvasDblClick = (ev: MouseEvent) => {
      getNormalizedPointer(ev);
      raycaster.setFromCamera(pointer, camera);
      const groundHits = raycaster.intersectObjects([mainIsland, civicIsland, stoneBridge], false);
      if (groundHits.length > 0) {
        const pt = groundHits[0].point;
        heroPosRef.current.targetX = Math.max(SOVEREIGN_BOUNDS.minX, Math.min(SOVEREIGN_BOUNDS.maxX, pt.x));
        heroPosRef.current.targetZ = Math.max(SOVEREIGN_BOUNDS.minZ, Math.min(SOVEREIGN_BOUNDS.maxZ, pt.z));
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('click', onCanvasClick);
    renderer.domElement.addEventListener('dblclick', onCanvasDblClick);

    // Safe Keyboard Bindings (never intercepting App.tsx m/p/Escape/F5 or modal inputs)
    const onKeyDown = (e: KeyboardEvent) => {
      if (typeof document !== 'undefined') {
        if (document.body.dataset.state && document.body.dataset.state !== 'playing') return;
        if (document.querySelector('[role="dialog"]')) return;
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

    // Animation & Render Loop (ALWAYS scheduled, post-render adaptive cooldown under software WebGL)
    let rafId = 0;
    let cooldownTimerId = 0;
    let disposed = false;
    let lastRenderEnd = 0;
    let lastRenderDuration = 0;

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

      // 1) Animate Palace Planetary Hologram & Council BFT Core
      const holoRate = reducedMotion ? 0.25 : 1.0;
      holoSphere.rotation.y += dt * 0.45 * holoRate;
      holoRing1.rotation.z += dt * 0.35 * holoRate;
      holoRing2.rotation.x -= dt * 0.28 * holoRate;
      bftCore.rotation.y -= dt * 0.9 * holoRate;
      bftCore.position.y = 1.65 + Math.sin(simElapsed * 2.2) * 0.1 * holoRate;
      arenaHoloRing.rotation.z += dt * 0.4 * holoRate;
      // 1b) The five office sigils: slow orbit, bob and a breathing holo ring.
      for (const sigil of officeAnimations) {
        sigil.pivot.rotation.y = simElapsed * sigil.spin * holoRate + sigil.phase;
        sigil.pivot.position.y =
          1.62 + Math.sin(simElapsed * 1.6 + sigil.phase) * 0.07 * (reducedMotion ? 0.2 : 1);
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

      // 2) Peaceful amphitheatre idle poses (no real-time combat)
      murmilloCtrl.update(dt, simElapsed, reducedMotion);
      retiariusCtrl.update(dt, simElapsed, reducedMotion);
      arenaLionCtrl.update(dt, simElapsed, reducedMotion);
      for (const bobber of arenaCrowdBobbers) {
        bobber.mesh.position.y =
          Math.sin(simElapsed * 2.1 + bobber.phase) * 0.055 * holoRate;
      }

      // 3) Sovereign WASD / Double-click Locomotion + Dynamic NPC Crowd & Hound
      const dyn = runtime.dynamic;
      if (dyn) {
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

        dyn.sovereignGroup.position.set(step.x, step.y, step.z);
        dyn.sovereignRig.root.rotation.y = step.yaw;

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
        if (nextNearExaminator !== nearExaminatorRef.current) {
          nearExaminatorRef.current = nextNearExaminator;
          setNearExaminator(nextNearExaminator);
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

        for (let i = 0; i < dyn.allControllers.length; i++) {
          dyn.allControllers[i].update(dt, simElapsed, reducedMotion);
        }

        const postSovState = dyn.sovereignCtrl.getState();
        if (postSovState !== lastHudSovState) {
          lastHudSovState = postSovState;
          setSovereignHudState(postSovState);
        }

        if (followRef.current) {
          scratchFollowTarget.set(
            dyn.sovereignGroup.position.x,
            dyn.sovereignGroup.position.y + 1.1,
            dyn.sovereignGroup.position.z,
          );
          controls.target.lerp(scratchFollowTarget, 0.12);
        }
      }

      // 4) Update Pooled 3D VFX
      vfxManager.update(dt, reducedMotion);
      worldDust.update(dt, simElapsed);

      controls.update();
      renderFrame();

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
      civicQuarterDisposed = true;
      runtimeRef.current = null;
      rebuildDynamicRef.current = null;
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
    if (runtime.builtKey === structuralSceneKey) return;
    rebuildDynamicRef.current?.(campaignRef.current, officeTitleRef.current);
    renderOnceRef.current?.();
  }, [structuralSceneKey]);

  const jumpToLandmark = (id: WorldLandmarkId) => {
    setActiveLandmark(id);
    setFollowSovereign(false);
    const preset = LANDMARK_CAMERAS[id];
    if (cameraRef.current && controlsRef.current) {
      cameraRef.current.position.set(...preset.pos);
      controlsRef.current.target.set(...preset.target);
      controlsRef.current.update();
      renderOnceRef.current?.();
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
      offices: heldPlayableOffice
        ? `entity_office_${heldPlayableOffice}`
        : 'entity_office_eugenicist',
    };
    const targetEnt = landmarkEntityMap[id];
    if (targetEnt && worldEntities.some((e) => e.id === targetEnt)) {
      setSelectedEntityId(targetEnt);
    }
  };

  /** Walk up to Examinator-III and frame him without leaving the city. */
  const approachExaminator = () => {
    heroPosRef.current.x = -1.75;
    heroPosRef.current.z = 2.15;
    heroPosRef.current.targetX = null;
    heroPosRef.current.targetZ = null;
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
    <div className="space-y-5">
      {/* Top Landmark Fast-Travel Bar */}
      <div className="gothic-panel rounded-lg p-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-[#F5DBA0]">
              {campaign.vetting.completed
                ? '3D Atlantis · Civic Quarter & Living City'
                : 'The Trial of Spirit · Examinator-III in the Living City'}
            </h2>
            <p className="text-xs text-[#A39887]">
              Walk your city with{' '}
              <kbd className="px-1.5 py-0.5 rounded bg-[#181520] border border-[#3B322B] font-mono-num text-[10px] text-[#F5DBA0]">
                WASD
              </kbd>{' '}
              / Arrow keys or double-click the ground. Cross the north bridge to the Civic Quarter, take a
              role duty at a civic post, meet a neighbour, or watch the Amphitheatrum show — there is no
              world map and no war abroad.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setFollowSovereign((f) => !f)}
            className={`px-3 py-1.5 rounded border text-xs font-mono-num uppercase tracking-wider ${
              followSovereign
                ? 'bg-[#102427] border-[#3EE8D2] text-[#8CF5E7]'
                : 'bg-[#17141C] border-[#3B322B] text-[#C6BAA6]'
            }`}
          >
            {followSovereign ? 'Camera: Following Sovereign' : 'Camera: Free Orbit'}
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(Object.keys(LANDMARK_CAMERAS) as WorldLandmarkId[]).map((lmId) => (
            <button
              key={lmId}
              type="button"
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

      {/* Full-width 3D viewport; the dossier and roster move below it so the city is the hero */}
      <div className="grid grid-cols-1 gap-4">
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
              className="w-full h-[80vh] min-h-[600px] max-h-[980px] cursor-grab active:cursor-grabbing"
            />
          )}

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
              <button
                type="button"
                data-testid="world3d-launch-ap-combat"
                onClick={() => onLaunchGladiatorGames()}
                className="px-3 py-1.5 rounded bg-[#D4A44A] hover:bg-[#E4B860] text-[#0D0B0E] font-display font-bold text-[11px] uppercase tracking-wider shrink-0"
              >
                Enter the Real-Time Show
              </button>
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

          <div className="px-3.5 py-2 bg-[#10111A]/95 border-t border-[#2E3244] flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-num text-[#9EA8BA]">
            <span>Click any 3D character/building to inspect · Double-click terrain or press WASD to walk</span>
            <span className="text-[#3EE8D2]">
              {worldEntities.length} Interactive 3D Characters & Landmarks Active
            </span>
          </div>
        </div>

        {/* Right 4 Columns: Illustrated Selected Entity Dossier + Quick Directory */}
        <aside className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 items-start">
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
                  <h3 className="font-display text-base font-bold text-[#F5DBA0]">
                    {selectedEntity.name}
                  </h3>
                  <div className="text-xs text-[#7CE0C9] font-mono-num">{selectedEntity.subtitle}</div>
                </div>

                <p className="text-xs text-[#D5CCB9] leading-relaxed">
                  {selectedEntity.description}
                </p>

                <div className="px-2.5 py-1.5 rounded bg-[#141118] border border-[#2F2933] text-[11px] font-mono-num text-[#E0B04E]">
                  {selectedEntity.statsLine}
                </div>

                {selectedEntity.actionTarget && (
                  <button
                    type="button"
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
                  onClick={() => {
                    setSelectedEntityId(ent.id);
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
        <CivicRolePanel
          key={civicFocus?.nonce ?? 0}
          campaign={campaign}
          focusDutyId={civicFocus?.dutyId ?? null}
          onPerformDuty={onPerformCivicDuty}
        />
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
