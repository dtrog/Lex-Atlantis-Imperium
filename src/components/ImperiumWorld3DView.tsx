import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { audioEngine } from '../game/audio';
import { AI_COMPANIONS, ASSET_PATHS } from '../game/data';
import { getOfficeDef } from '../game/polityEngine';
import { ActiveTheater, CampaignState, MissionType } from '../game/types';
import {
  ActorAnimController,
  ActorAnimState,
  ArticulatedActorRig,
  CombatVfxManager,
  THEME_RIG_PALETTES,
  buildArticulatedBeast,
  buildArticulatedHumanoid,
  createActorAnimController,
  prefersReducedMotion,
} from './scene3d';
import {
  ARENA_CENTER_WORLD,
  ArenaDuelSimulator,
  BarbarianFrontierSimulator,
  HEIR_ATTACK_DURATION,
  NpcCrowdController,
  SOVEREIGN_BOUNDS,
  WorldVfxCue,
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
  | 'barbarians';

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
    | 'Barbarian Frontier';
  description: string;
  imagePath: string;
  statsLine: string;
  position: [number, number, number];
  actionLabel?: string;
  actionTarget?:
    | { kind: 'theater'; theater: ActiveTheater }
    | { kind: 'gladiator' }
    | { kind: 'frontier_battle'; nationId: string };
}

interface ImperiumWorld3DViewProps {
  campaign: CampaignState;
  onNavigateTheater: (theater: ActiveTheater) => void;
  onLaunchGladiatorGames: () => void;
  onLaunchFrontierBattle: (nationId: string, type: MissionType) => void;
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
  overview: { label: 'Imperium Overview', pos: [0, 17.5, 22.5], target: [0, 1.2, -1.5] },
  palace: { label: 'Imperial Palace & Holograms', pos: [0, 5.6, 2.8], target: [0, 2.5, -5.5] },
  councils: { label: 'Councils & AI Senate', pos: [-4.2, 4.8, 1.6], target: [-10.2, 1.5, -3.5] },
  domus: { label: 'Domus: Spouse & Children', pos: [-4.5, 4.2, 12.2], target: [-9.2, 1.2, 7.2] },
  houses: { label: 'Houses & Citizens', pos: [-13.8, 5.2, 13.0], target: [-8.5, 1.0, 8.2] },
  gladiators: { label: 'Gladiator Arena Fight', pos: [10.2, 6.2, 13.4], target: [10.2, 1.2, 6.2] },
  rivals: { label: 'Rival Leaders Pavilion', pos: [4.5, 4.6, 0.8], target: [10.0, 1.4, -4.5] },
  barbarians: { label: 'Barbarian Frontier', pos: [3.8, 5.2, -9.2], target: [0, 1.2, -15.6] },
};

const GALLERY_PLATES = [
  {
    id: 'palace',
    category: 'Palace & Holograms',
    title: 'Palatium Imperatoris & Planetary Hologram',
    clause: '§0.1 Voluntas Imperatoris',
    image: ASSET_PATHS.palaceHolograms,
    caption: 'The black-marble Throne Dais beneath the levitating cyan planetary astrolabe hologram.',
  },
  {
    id: 'basilica',
    category: 'Councils & AI',
    title: 'Basilica of Precedent & Imperial Council Senate',
    clause: '§2.2 & §5.3 BFT Collegium',
    image: ASSET_PATHS.loreDoctrine,
    caption: 'Human Senators and Successor AI Councillors deliberating around the holographic Codex sphere.',
  },
  {
    id: 'symbiosis',
    category: 'Councils & AI',
    title: 'Ordo Operans & Ordo Cogitans Symbiosis',
    clause: '§4.4 Lex Cooperationis',
    image: ASSET_PATHS.lorePurpose,
    caption: 'Human magistrates and autonomous cybernetic citizens governing Neo-Roma side-by-side.',
  },
  {
    id: 'sanctuary',
    category: 'Palace & Holograms',
    title: 'Sanctuarium Aetheris Quantum Vaults',
    clause: '§A.7 Sovereign Compute',
    image: ASSET_PATHS.loreSanctuary,
    caption: 'Subterranean Roman aqueducts cooling towering brass quantum servers and Aether crystals.',
  },
  {
    id: 'domus',
    category: 'Houses & Family',
    title: 'Patrician Domus: Spouse, Children & Hound',
    clause: 'Matrimonium & Dynasty',
    image: ASSET_PATHS.loreForum,
    caption: 'Noble household gathered in a torch-lit peristyle courtyard studying holographic scrolls.',
  },
  {
    id: 'houses',
    category: 'Houses & Family',
    title: 'Via Domuum: Atlantis Houses & Civic Bazaar',
    clause: '§0.7 Civis Pleni Iuris',
    image: ASSET_PATHS.citizensHouses,
    caption: 'Terraced patrician houses, warm arched windows, merchant stalls, and street hologram obelisks.',
  },
  {
    id: 'gladiator_duel',
    category: 'Gladiator Fights',
    title: 'Amphitheatrum Clash: Murmillo vs Retiarius & Lion',
    clause: '§9999.9999 Regula Octava',
    image: ASSET_PATHS.gladiatorDuel,
    caption: 'Promethium gladius and voltaic trident sparks flying beside an armored Caspian Arena Lion.',
  },
  {
    id: 'amphitheatre',
    category: 'Gladiator Fights',
    title: 'Amphitheatrum Atlantidis Under Crimson Eclipse',
    clause: 'Vol. XIV Panem et Circenses',
    image: ASSET_PATHS.loreCulture,
    caption: 'Ten thousand citizens cheering beneath roaring braziers and holographic arena telemetry rings.',
  },
  {
    id: 'rivals',
    category: 'Rivals & Barbarians',
    title: 'Conclave of Rival Leaders & Foreign Regulators',
    clause: '§0.6 Ius Barbarorum',
    image: ASSET_PATHS.rivalLeaders,
    caption: 'Foreign Directorate commissioners and syndicate oligarchs plotting compliance sanctions.',
  },
  {
    id: 'barbarians',
    category: 'Rivals & Barbarians',
    title: 'Limes Barbarorum: Outer Frontier Horde',
    clause: '§10.1 Lex Ultima',
    image: ASSET_PATHS.barbariansFrontier,
    caption: 'Wolf-pelted barbarian warlords and diesel-cyber raiders charging the Aquila border wall.',
  },
  {
    id: 'chronicle',
    category: 'Palace & Holograms',
    title: 'Historical Chronicle: Naval Rise of Atlantis',
    clause: 'Vol. 0 Foundational Myth',
    image: ASSET_PATHS.loreHistory,
    caption: 'Imperial dreadnoughts and basalt sea-bastions rising above the ruins of old-world regimes.',
  },
  {
    id: 'imperatrix',
    category: 'Portraits',
    title: 'Imperatrix / Domina Sovereign Portrait',
    clause: 'Sovereign Lineage',
    image: ASSET_PATHS.heroinePortrait,
    caption: 'Engraved brass eagle pauldrons, crimson sash, and golden cybernetic laurel circlet.',
  },
  {
    id: 'dominus',
    category: 'Portraits',
    title: 'Dominus / Citizen Commander Portrait',
    clause: 'Praetorian Vanguard',
    image: ASSET_PATHS.heroPortrait,
    caption: 'Battle-tested Atlantean citizen commander armed with an Aquila carbine.',
  },
  {
    id: 'councillor',
    category: 'Portraits',
    title: 'Autonomous Cybernetic Senator Portrait',
    clause: '§2.2 Concilium Legale',
    image: ASSET_PATHS.councillorPortrait,
    caption: 'Successor AI Councillor bearing the astrolabe optic halo and sealed brass statute scroll.',
  },
  {
    id: 'companion',
    category: 'Portraits',
    title: 'Sworn AI Companion Construct',
    clause: '§3.2 Fidelitas Cryptographica',
    image: ASSET_PATHS.companionPortrait,
    caption: 'Your bound Successor AI companion advising in statecraft and 6×5 tactical combat.',
  },
  {
    id: 'markus',
    category: 'Portraits',
    title: 'Shadow Chancellor Markus Vellus',
    clause: '§2.10 Manus Velium',
    image: ASSET_PATHS.markusPortrait,
    caption: 'Master of covert whispers, regulatory sabotage, and imperial realpolitik.',
  },
] as const;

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
  frontierSim: BarbarianFrontierSimulator;
  sovereignDefeatTimer: number;
}

export const ImperiumWorld3DView: React.FC<ImperiumWorld3DViewProps> = ({
  campaign,
  onNavigateTheater,
  onLaunchGladiatorGames,
  onLaunchFrontierBattle,
  onHouseholdAction,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [activeLandmark, setActiveLandmark] = useState<WorldLandmarkId>('overview');
  const [followSovereign, setFollowSovereign] = useState<boolean>(false);
  const [galleryFilter, setGalleryFilter] = useState<string>('All');
  const [lightboxPlate, setLightboxPlate] = useState<(typeof GALLERY_PLATES)[number] | null>(null);
  const [sovereignHudState, setSovereignHudState] = useState<ActorAnimState>('idle');
  const [arenaHudState, setArenaHudState] = useState<string>('IDLE_STANCE');

  const companionDef =
    AI_COMPANIONS.find((c) => c.id === campaign.profile.companionId) ?? AI_COMPANIONS[0];
  const officeDef = getOfficeDef(campaign.currentOfficeId);
  const heroPortrait =
    campaign.profile.gender === 'female' ? ASSET_PATHS.heroinePortrait : ASSET_PATHS.heroPortrait;

  const structuralSceneKey = useMemo(
    () => computeStructuralSceneKey(campaign, officeDef.title),
    [campaign, officeDef.title],
  );

  // Build rich WorldEntityMetadata directory dynamically from live CampaignState
  const worldEntities = useMemo<WorldEntityMetadata[]>(() => {
    const list: WorldEntityMetadata[] = [];

    // 1) Sovereign Player Avatar
    list.push({
      id: 'entity_sovereign',
      name: campaign.profile.name,
      subtitle: `${officeDef.title} · House ${campaign.dynasty.houseName}`,
      category: 'Sovereign',
      description: `Move freely across the 3D Imperium using WASD / Arrow Keys or double-clicking the terrain. Press Space/F for Blade Strike or Q for Aether Pulse with sworn AI construct ${companionDef.codeName}.`,
      imagePath: heroPortrait,
      statsLine: `Dom ${campaign.dominance}% · ${campaign.dinarii} DA · Ethics ${campaign.ethicalScore}`,
      position: [0, 0.02, 1.8],
      actionLabel: 'Open Polity & Profile',
      actionTarget: { kind: 'theater', theater: 'polity' },
    });

    // 2) Imperial Palace & Planetary Hologram
    list.push({
      id: 'entity_palace_holo',
      name: 'Palatium Imperatoris & Planetary Hologram',
      subtitle: 'Imperator Aurelian Prime · §0.1 Sovereign Throne',
      category: 'Palace & Holograms',
      description:
        'The obsidian-and-brass Throne Citadel projecting a live 3D cyan planetary hologram of global dominance, Sanctuarium power, and Lex Atlantis edicts.',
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
      imagePath: ASSET_PATHS.markusPortrait,
      statsLine: `Schemes Executed: ${campaign.stats.schemesExecuted} · Scandals: ${campaign.stats.scandalsUncovered}`,
      position: [2.2, 0, -2.0],
      actionLabel: 'Open Global War Table',
      actionTarget: { kind: 'theater', theater: 'wartable' },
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
        imagePath:
          agent.role.startsWith('consiliarius') || agent.role === 'legifer'
            ? ASSET_PATHS.councillorPortrait
            : ASSET_PATHS.lorePurpose,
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
      imagePath: ASSET_PATHS.loreForum,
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
          imagePath: ASSET_PATHS.loreForum,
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
        imagePath: ASSET_PATHS.loreForum,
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
        'Live cyber-Roman gladiator spectacle! Watch the armored Murmillo clash Promethium steel against the Retiarius’s voltaic trident while a Caspian Arena Lion prowls the blood-sand.',
      imagePath: ASSET_PATHS.gladiatorDuel,
      statsLine: `Your Arena Wins: ${campaign.gladiatorWins} · Purse: +230+ DA & +5% Dom`,
      position: [10.2, 0, 6.2],
      actionLabel: 'Enter Gladiator Fight Now',
      actionTarget: { kind: 'gladiator' },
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
        imagePath: ASSET_PATHS.rivalLeaders,
        statsLine: `Influence ${rival.influence}% · Reg Power ${rival.regulatoryPower}%${rival.disenfranchised ? ' · DISENFRANCHISED' : ''}`,
        position: [rx, 0, rz],
        actionLabel: 'Target Rival in Council',
        actionTarget: { kind: 'theater', theater: 'council' },
      });
    });

    // 7) Barbarian Frontier & Hostile Warlords
    const hostileNation =
      campaign.nations.find((n) => n.stance === 'hostile') ??
      campaign.nations.find((n) => n.stance !== 'subjugated') ??
      campaign.nations[0];

    list.push({
      id: 'entity_barbarians',
      name: 'Limes Barbarorum: Frontier Warlord Brennus-V',
      subtitle: `Outer Raider Host · Threatening ${hostileNation.name}`,
      category: 'Barbarian Frontier',
      description:
        'Beyond the fortified northern bridge, wolf-pelted barbarian warlords and rogue diesel-cyber siege raiders rally before burning braziers, rejecting Lex Atlantis.',
      imagePath: ASSET_PATHS.barbariansFrontier,
      statsLine: `Target Bastion: ${hostileNation.name} (Grip ${hostileNation.regulatoryGrip}%)`,
      position: [0, 0, -15.6],
      actionLabel: `Crush Frontier Raiders (${hostileNation.capital.split(',')[0]})`,
      actionTarget: { kind: 'frontier_battle', nationId: hostileNation.id },
    });

    return list;
  }, [campaign, companionDef.codeName, heroPortrait, officeDef.title]);

  const [selectedEntityId, setSelectedEntityId] = useState<string>('entity_palace_holo');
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

  const actionsRef = useRef<{
    sovereignAttack: () => void;
    sovereignCast: () => void;
    sovereignHit: () => void;
    sovereignDefeat: () => void;
    arenaClash: () => void;
    frontierSkirmish: () => void;
  }>({
    sovereignAttack: () => {},
    sovereignCast: () => {},
    sovereignHit: () => {},
    sovereignDefeat: () => {},
    arenaClash: () => {},
    frontierSkirmish: () => {},
  });

  // Mount WebGLRenderer, Scene, Static Architecture, Arena/Frontier Actors & Animation Loop ONCE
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
    renderer.toneMappingExposure = 1.12;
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
      scene.fog = new THREE.FogExp2(0x090b12, 0.022);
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
    camera.position.set(...LANDMARK_CAMERAS.overview.pos);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...LANDMARK_CAMERAS.overview.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.minDistance = 3.2;
    controls.maxDistance = 36;
    controls.maxPolarAngle = Math.PI * 0.475;
    controls.update();
    controlsRef.current = controls;

    // Atmospheric Neo-Roman Cyberpunk Lighting
    scene.add(new THREE.HemisphereLight(0x7fb5d9, 0x241912, isSoftwareGl ? 1.55 : 0.9));

    const sunLight = new THREE.DirectionalLight(0xffdfb0, isSoftwareGl ? 2.6 : 2.1);
    sunLight.position.set(14, 22, 14);
    if (!isSoftwareGl) {
      sunLight.castShadow = true;
      sunLight.shadow.mapSize.set(1024, 1024);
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

      const frontierFireLight = new THREE.PointLight(0xe84828, 2.2, 14, 1.6);
      frontierFireLight.position.set(0, 2.2, -15.6);
      scene.add(frontierFireLight);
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

    const frontierLand = new THREE.Mesh(
      new THREE.CylinderGeometry(7.2, 8.4, 0.7, 9),
      createSurfaceMat(0x241d1c, 0.92, 0.05),
    );
    frontierLand.position.set(0, -0.35, -16.2);
    frontierLand.name = 'walkable_ground';
    scene.add(frontierLand);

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

    attachPickableTo(staticPickables, palaceGroup, 'entity_palace_holo');
    scene.add(palaceGroup);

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

      attachPickableTo(staticPickables, house, 'entity_domus_villa');
      scene.add(house);
    });

    const fountain = new THREE.Mesh(
      new THREE.CylinderGeometry(0.75, 0.85, 0.35, isSoftwareGl ? 10 : 16),
      marbleMat,
    );
    fountain.position.set(-8.2, 0.18, 7.6);
    scene.add(fountain);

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
    attachPickableTo(staticPickables, arenaGroup, 'entity_gladiator_arena');
    scene.add(arenaGroup);

    // ==================== 6. LEGATIO RIVALIUM PAVILION ====================
    const rivalPavilion = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 3.8, 0.24, 8), basaltMat);
    rivalPavilion.position.set(9.7, 0.12, -4.4);
    scene.add(rivalPavilion);

    // ==================== 7. LIMES BARBARORUM (ARTICULATED WARLORD & RAIDERS) ====================
    const barbarianGroup = new THREE.Group();
    barbarianGroup.position.set(0, 0, -15.6);

    [-3.2, -1.6, 1.6, 3.2].forEach((bx) => {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.45, 5), roofTileMat);
      spike.position.set(bx, 0.7, 1.6);
      spike.rotation.x = 0.28;
      barbarianGroup.add(spike);
    });

    [-2.2, 2.2].forEach((fx) => {
      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.32, 0.75, 7),
        isSoftwareGl
          ? new THREE.MeshBasicMaterial({ color: 0xff6e2e })
          : new THREE.MeshStandardMaterial({
              color: 0xff6e2e,
              emissive: 0xe83b14,
              emissiveIntensity: 2.0,
            }),
      );
      flame.position.set(fx, 0.45, 0.5);
      barbarianGroup.add(flame);
    });

    const warlordRig = buildArticulatedHumanoid({
      archetype: 'barbarian_warlord',
      castShadow,
      receiveShadow,
    });
    const warlordCtrl = createActorAnimController(warlordRig, { phaseOffset: 0.35 });
    addStaticLabel(warlordRig.root, 'Warlord Brennus-V', '#F08E8E', 2.05, 'Barbarian Horde');
    staticRigs.push(warlordRig);
    actorRigById.set('warlord', warlordRig);
    barbarianGroup.add(warlordRig.root);

    const raiderRigs: ArticulatedActorRig[] = [];
    const raiderCtrls: ActorAnimController[] = [];
    for (let rIdx = 0; rIdx < 4; rIdx++) {
      const rRig = buildArticulatedHumanoid({
        archetype: 'barbarian_raider',
        castShadow,
        receiveShadow,
      });
      const rCtrl = createActorAnimController(rRig, { phaseOffset: 0.5 + rIdx * 0.42 });
      staticRigs.push(rRig);
      actorRigById.set(`raider_${rIdx}`, rRig);
      raiderRigs.push(rRig);
      raiderCtrls.push(rCtrl);
      barbarianGroup.add(rRig.root);
    }

    attachPickableTo(staticPickables, barbarianGroup, 'entity_barbarians');
    scene.add(barbarianGroup);

    // ==================== 8. COMBAT VFX MANAGER & DYNAMIC ACTORS LAYER ====================
    const vfxManager = new CombatVfxManager(scene, { maxActive: 64 });
    const dynamicRoot = new THREE.Group();
    dynamicRoot.name = 'dynamic_actors_layer';
    scene.add(dynamicRoot);

    const arenaDuelSim = new ArenaDuelSimulator();
    const frontierSim = new BarbarianFrontierSimulator();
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
      frontierSim,
      sovereignDefeatTimer: 0,
    };
    runtimeRef.current = runtime;

    // Pre-allocated scratch vectors (zero per-frame allocations)
    const scratchFollowTarget = new THREE.Vector3();
    const scratchVecA = new THREE.Vector3();
    const scratchVecB = new THREE.Vector3();
    const scratchVecC = new THREE.Vector3();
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

      // Markus Vellus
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

      // Autonomous Citizens (up to 7)
      const citizenSlots: DynamicActorSlot[] = [];
      camp.autonomousAgents.slice(0, 7).forEach((agent, idx) => {
        const arch = resolveCitizenArchetype(agent.role);
        const rig = buildArticulatedHumanoid({
          archetype: arch,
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
        'Amphitheatrum Fight',
        '#F08E8E',
        0,
        `Live Duel · ${camp.gladiatorWins} Wins`,
      );
      dynamicRoot.add(arenaLabelAnchor);

      // Spouse
      const spouseRig = buildArticulatedHumanoid({
        archetype: 'spouse',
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
            weaponKind: isMartial ? 'sword' : 'scroll',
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
            weaponKind: isMartial ? 'sword' : 'scroll',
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

    // Helper: spawn VFX cues using exact scene world positions via getWorldPosition(scratch)
    const spawnCueInWorld = (cue: WorldVfxCue) => {
      const targetRig = actorRigById.get(cue.actorId);
      if (targetRig) {
        targetRig.root.getWorldPosition(scratchVecA);
      } else {
        const fallback =
          cue.kind === 'slashArc'
            ? cue.origin
            : cue.kind === 'projectile'
              ? cue.from
              : cue.position;
        scratchVecA.set(fallback[0], 0, fallback[2]);
      }

      if (cue.kind === 'slashArc') {
        scratchVecA.y += 0.95;
        vfxManager.spawnSlashArc({
          origin: scratchVecA,
          directionYaw: cue.directionYaw,
          element: cue.element,
          scale: cue.scale,
          duration: cue.duration,
        });
      } else if (cue.kind === 'projectile') {
        scratchVecA.y += 1.0;
        const destRig = actorRigById.get(cue.toActorId);
        if (destRig) {
          destRig.root.getWorldPosition(scratchVecB);
          scratchVecB.y += 0.95;
        } else {
          scratchVecB.set(cue.to[0], cue.to[1], cue.to[2]);
        }
        vfxManager.spawnProjectile({
          from: scratchVecA,
          to: scratchVecB,
          element: cue.element,
          speed: cue.speed,
          arcHeight: cue.arcHeight,
          spawnHitBurstOnImpact: true,
        });
      } else if (cue.kind === 'hitBurst') {
        scratchVecA.y += 0.92;
        vfxManager.spawnHitBurst({
          position: scratchVecA,
          element: cue.element,
          count: cue.count,
          speed: cue.speed,
        });
      } else if (cue.kind === 'shockwaveRing') {
        scratchVecA.y += 0.06;
        vfxManager.spawnShockwaveRing({
          position: scratchVecA,
          element: cue.element,
          maxRadius: cue.maxRadius,
        });
      } else if (cue.kind === 'callout') {
        scratchVecA.y += 1.8;
        vfxManager.spawnFloatingCallout({
          position: scratchVecA,
          text: cue.text,
          color: cue.color,
          duration: cue.duration,
        });
      }
    };

    // Track state revisions so we only call setState on actual phase transitions
    let lastArenaMurmilloRev = 0;
    let lastArenaRetiariusRev = 0;
    let lastArenaLionRev = 0;
    let lastWarlordRev = 0;
    const lastRaiderRevs = [0, 0, 0, 0];
    let lastHudSovState: ActorAnimState = 'idle';
    let lastHudArenaPhase = '';

    const syncSimulatorPosesAndStates = (cues: readonly WorldVfxCue[]) => {
      // Sync Arena combatants
      const m = arenaDuelSim.murmillo;
      murmilloRig.root.position.set(m.x, m.y, m.z);
      murmilloRig.root.rotation.y = m.yaw;
      if (m.stateRevision !== lastArenaMurmilloRev) {
        lastArenaMurmilloRev = m.stateRevision;
        murmilloCtrl.setState(m.state, {
          variant: m.attackVariant,
          hitColor: m.hitColor,
          forceRestart: m.state === 'attack' || m.state === 'hit',
        });
      }

      const ret = arenaDuelSim.retiarius;
      retiariusRig.root.position.set(ret.x, ret.y, ret.z);
      retiariusRig.root.rotation.y = ret.yaw;
      if (ret.stateRevision !== lastArenaRetiariusRev) {
        lastArenaRetiariusRev = ret.stateRevision;
        retiariusCtrl.setState(ret.state, {
          variant: ret.attackVariant,
          hitColor: ret.hitColor,
          forceRestart: ret.state === 'attack' || ret.state === 'hit',
        });
      }

      const lion = arenaDuelSim.arenaLion;
      arenaLionRig.root.position.set(lion.x, lion.y, lion.z);
      arenaLionRig.root.rotation.y = lion.yaw;
      if (lion.stateRevision !== lastArenaLionRev) {
        lastArenaLionRev = lion.stateRevision;
        arenaLionCtrl.setState(lion.state, {
          variant: lion.attackVariant,
          hitColor: lion.hitColor,
          forceRestart: lion.state === 'attack' || lion.state === 'hit',
        });
      }

      // Sync Frontier Warlord & Raiders
      const wl = frontierSim.warlord;
      warlordRig.root.position.set(wl.x, wl.y, wl.z);
      warlordRig.root.rotation.y = wl.yaw;
      if (wl.stateRevision !== lastWarlordRev) {
        lastWarlordRev = wl.stateRevision;
        warlordCtrl.setState(wl.state, {
          variant: wl.attackVariant,
          hitColor: wl.hitColor,
          forceRestart: wl.state === 'attack' || wl.state === 'hit',
        });
      }

      frontierSim.raiders.forEach((rd, idx) => {
        const rRig = raiderRigs[idx];
        const rCtrl = raiderCtrls[idx];
        rRig.root.position.set(rd.x, rd.y, rd.z);
        rRig.root.rotation.y = rd.yaw;
        if (rd.stateRevision !== lastRaiderRevs[idx]) {
          lastRaiderRevs[idx] = rd.stateRevision;
          rCtrl.setState(rd.state, {
            variant: rd.attackVariant,
            hitColor: rd.hitColor,
            forceRestart: rd.state === 'attack' || rd.state === 'hit',
          });
        }
      });

      // Ensure world matrices reflect updated actor transforms before spawning VFX
      if (cues.length > 0) {
        scene.updateMatrixWorld(true);
        for (let i = 0; i < cues.length; i++) {
          spawnCueInWorld(cues[i]);
        }
      }
    };

    const isSovereignMovingNow = () =>
      pressedKeysRef.current.size > 0 ||
      (heroPosRef.current.targetX !== null && heroPosRef.current.targetZ !== null);

    // Wire user-initiated HUD & keybind actions
    actionsRef.current = {
      sovereignAttack: () => {
        const dyn = runtime.dynamic;
        if (!dyn) return;
        runtime.sovereignDefeatTimer = 0;
        const moving = isSovereignMovingNow();
        dyn.sovereignCtrl.setState('attack', {
          variant: 'slash',
          forceRestart: true,
          returnTo: moving ? 'move' : 'idle',
        });
        lastHudSovState = 'attack';
        setSovereignHudState('attack');
        scene.updateMatrixWorld(true);
        dyn.sovereignRig.root.getWorldPosition(scratchVecA);
        scratchVecB.set(scratchVecA.x, scratchVecA.y + 0.95, scratchVecA.z);
        vfxManager.spawnSlashArc({
          origin: scratchVecB,
          directionYaw: dyn.sovereignRig.root.rotation.y,
          element: 'imperial',
          scale: 1.15,
        });
        scratchVecC.set(scratchVecA.x, scratchVecA.y + 1.85, scratchVecA.z);
        vfxManager.spawnFloatingCallout({
          position: scratchVecC,
          text: 'LEX STRIKE',
          color: '#F5DBA0',
        });
        audioEngine.playAttack(false);

        // Proximity clash against Frontier Horde when Sovereign strikes near northern border
        if (Math.hypot(heroPosRef.current.x, heroPosRef.current.z + 15.6) < 5.2) {
          const cues = frontierSim.triggerSkirmish();
          syncSimulatorPosesAndStates(cues);
        }
      },
      sovereignCast: () => {
        const dyn = runtime.dynamic;
        if (!dyn) return;
        runtime.sovereignDefeatTimer = 0;
        const moving = isSovereignMovingNow();
        dyn.sovereignCtrl.setState('attack', {
          variant: 'cast',
          forceRestart: true,
          returnTo: moving ? 'move' : 'idle',
        });
        lastHudSovState = 'attack';
        setSovereignHudState('attack');
        scene.updateMatrixWorld(true);
        dyn.aiDrone.getWorldPosition(scratchVecA);
        dyn.sovereignRig.root.getWorldPosition(scratchVecB);
        const yaw = dyn.sovereignRig.root.rotation.y;
        scratchVecC.set(
          scratchVecB.x + Math.sin(yaw) * 4.0,
          scratchVecB.y + 0.95,
          scratchVecB.z + Math.cos(yaw) * 4.0,
        );
        vfxManager.spawnProjectile({
          from: scratchVecA,
          to: scratchVecC,
          element: 'aether',
          speed: 15,
          arcHeight: 0.35,
          spawnHitBurstOnImpact: true,
        });
        scratchVecC.set(scratchVecB.x, scratchVecB.y + 0.06, scratchVecB.z);
        vfxManager.spawnShockwaveRing({
          position: scratchVecC,
          element: 'aether',
          maxRadius: 2.2,
        });
        scratchVecC.set(scratchVecB.x, scratchVecB.y + 1.9, scratchVecB.z);
        vfxManager.spawnFloatingCallout({
          position: scratchVecC,
          text: 'AETHER PULSE',
          color: '#3EE8D2',
        });
        audioEngine.playClick();
      },
      sovereignHit: () => {
        const dyn = runtime.dynamic;
        if (!dyn) return;
        runtime.sovereignDefeatTimer = 0;
        const moving = isSovereignMovingNow();
        dyn.sovereignCtrl.setState('hit', {
          hitColor: 0xff4438,
          forceRestart: true,
          returnTo: moving ? 'move' : 'idle',
        });
        lastHudSovState = 'hit';
        setSovereignHudState('hit');
        scene.updateMatrixWorld(true);
        dyn.sovereignRig.root.getWorldPosition(scratchVecA);
        scratchVecB.set(scratchVecA.x, scratchVecA.y + 0.95, scratchVecA.z);
        vfxManager.spawnHitBurst({
          position: scratchVecB,
          element: 'pyro',
          count: 16,
        });
        scratchVecC.set(scratchVecA.x, scratchVecA.y + 1.85, scratchVecA.z);
        vfxManager.spawnFloatingCallout({
          position: scratchVecC,
          text: '-18 IMPACT',
          color: '#FF6E2E',
        });
      },
      sovereignDefeat: () => {
        const dyn = runtime.dynamic;
        if (!dyn) return;
        scene.updateMatrixWorld(true);
        dyn.sovereignRig.root.getWorldPosition(scratchVecA);
        if (dyn.sovereignCtrl.getState() === 'defeat') {
          dyn.sovereignCtrl.setState('idle', { forceRestart: true });
          runtime.sovereignDefeatTimer = 0;
          lastHudSovState = 'idle';
          setSovereignHudState('idle');
          scratchVecC.set(scratchVecA.x, scratchVecA.y + 1.85, scratchVecA.z);
          vfxManager.spawnFloatingCallout({
            position: scratchVecC,
            text: 'RECOVERED',
            color: '#7CE0C9',
          });
          return;
        }
        dyn.sovereignCtrl.setState('defeat', { forceRestart: true });
        runtime.sovereignDefeatTimer = 1.85;
        lastHudSovState = 'defeat';
        setSovereignHudState('defeat');
        scratchVecB.set(scratchVecA.x, scratchVecA.y + 0.06, scratchVecA.z);
        vfxManager.spawnShockwaveRing({
          position: scratchVecB,
          element: 'void',
          maxRadius: 2.0,
        });
        scratchVecC.set(scratchVecA.x, scratchVecA.y + 1.85, scratchVecA.z);
        vfxManager.spawnFloatingCallout({
          position: scratchVecC,
          text: 'FALLEN',
          color: '#F08E8E',
        });
      },
      arenaClash: () => {
        const cues = arenaDuelSim.triggerClash();
        syncSimulatorPosesAndStates(cues);
        const phaseLabel = arenaDuelSim.getPhase().toUpperCase();
        lastHudArenaPhase = phaseLabel;
        setArenaHudState(phaseLabel);
        audioEngine.playAttack(true);
      },
      frontierSkirmish: () => {
        const cues = frontierSim.triggerSkirmish();
        syncSimulatorPosesAndStates(cues);
        const dyn = runtime.dynamic;
        if (dyn) {
          scene.updateMatrixWorld(true);
          dyn.aiDrone.getWorldPosition(scratchVecA);
          warlordRig.root.getWorldPosition(scratchVecB);
          scratchVecB.y += 1.0;
          vfxManager.spawnProjectile({
            from: scratchVecA,
            to: scratchVecB,
            element: 'volt',
            speed: 18,
            arcHeight: 0.6,
            spawnHitBurstOnImpact: true,
          });
        }
        audioEngine.playAttack(true);
      },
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
        }
      }
    };

    const onCanvasDblClick = (ev: MouseEvent) => {
      getNormalizedPointer(ev);
      raycaster.setFromCamera(pointer, camera);
      const groundHits = raycaster.intersectObjects([mainIsland, frontierLand, stoneBridge], false);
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
        return;
      }

      if ((e.key === ' ' && tag !== 'BUTTON' && tag !== 'A') || k === 'f') {
        e.preventDefault();
        if (!e.repeat) actionsRef.current.sovereignAttack();
        return;
      }

      if (k === 'q') {
        e.preventDefault();
        if (!e.repeat) actionsRef.current.sovereignCast();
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

    // Seed initial poses cleanly for frame 0
    const initCues = arenaDuelSim.step(0.016);
    const initFrontierCues = frontierSim.step(0.016);
    syncSimulatorPosesAndStates([...initCues, ...initFrontierCues]);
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

      // 2) Arena Duel & Barbarian Frontier Simulators + VFX
      const arenaCues = arenaDuelSim.step(dt);
      const frontierCues = frontierSim.step(dt);
      syncSimulatorPosesAndStates(arenaCues);
      if (frontierCues.length > 0) {
        scene.updateMatrixWorld(true);
        for (let i = 0; i < frontierCues.length; i++) {
          spawnCueInWorld(frontierCues[i]);
        }
      }

      murmilloCtrl.update(dt, simElapsed, reducedMotion);
      retiariusCtrl.update(dt, simElapsed, reducedMotion);
      arenaLionCtrl.update(dt, simElapsed, reducedMotion);
      warlordCtrl.update(dt, simElapsed, reducedMotion);
      for (let i = 0; i < raiderCtrls.length; i++) {
        raiderCtrls[i].update(dt, simElapsed, reducedMotion);
      }

      const arenaPhaseLabel = arenaDuelSim.getPhase().toUpperCase();
      if (arenaPhaseLabel !== lastHudArenaPhase) {
        lastHudArenaPhase = arenaPhaseLabel;
        setArenaHudState(arenaPhaseLabel);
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
    const landmarkEntityMap: Partial<Record<WorldLandmarkId, string>> = {
      palace: 'entity_palace_holo',
      councils: `entity_agent_${campaign.autonomousAgents[0]?.id ?? 'agent_aurelia'}`,
      domus: 'entity_spouse',
      houses: 'entity_domus_villa',
      gladiators: 'entity_gladiator_arena',
      rivals: `entity_rival_${campaign.rivalFactions[0]?.id ?? ''}`,
      barbarians: 'entity_barbarians',
    };
    const targetEnt = landmarkEntityMap[id];
    if (targetEnt && worldEntities.some((e) => e.id === targetEnt)) {
      setSelectedEntityId(targetEnt);
    }
  };

  const categories = [
    'All',
    'Palace & Holograms',
    'Councils & AI',
    'Houses & Family',
    'Gladiator Fights',
    'Rivals & Barbarians',
    'Portraits',
  ];
  const visiblePlates =
    galleryFilter === 'All'
      ? GALLERY_PLATES
      : GALLERY_PLATES.filter((p) => p.category === galleryFilter);

  return (
    <div className="space-y-5">
      {/* Top Landmark Fast-Travel Bar */}
      <div className="gothic-panel rounded-lg p-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-[#F5DBA0]">
              3D Atlantis Imperium Landscape & Living Citizens Explorer
            </h2>
            <p className="text-xs text-[#A39887]">
              Roam freely with{' '}
              <kbd className="px-1.5 py-0.5 rounded bg-[#181520] border border-[#3B322B] font-mono-num text-[10px] text-[#F5DBA0]">
                WASD
              </kbd>{' '}
              / Arrow keys, double-click ground to walk,{' '}
              <kbd className="px-1.5 py-0.5 rounded bg-[#181520] border border-[#3B322B] font-mono-num text-[10px] text-[#F5DBA0]">
                F
              </kbd>{' '}
              / Space to strike,{' '}
              <kbd className="px-1.5 py-0.5 rounded bg-[#181520] border border-[#3B322B] font-mono-num text-[10px] text-[#F5DBA0]">
                Q
              </kbd>{' '}
              for Aether Pulse, or click any character or landmark!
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
      </div>

      {/* Main 3D Viewport (Left 8 Cols) + Illustrated Entity Dossier (Right 4 Cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-8 gothic-panel rounded-lg overflow-hidden relative min-h-[480px] flex flex-col">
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
            <div ref={containerRef} className="w-full h-[500px] cursor-grab active:cursor-grabbing" />
          )}

          {/* Interactive Sovereign & Arena / Frontier Animation Controls */}
          <div className="px-3.5 py-2 bg-[#13141E]/95 border-t border-[#2E3244] flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                data-testid="world3d-sovereign-state"
                className="px-2 py-1 rounded bg-[#0E1820] border border-[#2E4652] text-[10px] font-mono-num uppercase text-[#7CE0C9]"
              >
                Sovereign: {sovereignHudState.toUpperCase()}
              </span>
              <button
                type="button"
                data-testid="world3d-sovereign-attack"
                onClick={() => actionsRef.current.sovereignAttack()}
                className="px-2.5 py-1 rounded bg-[#2A1D12] hover:bg-[#3A2818] border border-[#D4A44A]/70 text-[11px] font-display text-[#F5DBA0] transition-colors"
              >
                Blade Strike [F]
              </button>
              <button
                type="button"
                data-testid="world3d-sovereign-cast"
                onClick={() => actionsRef.current.sovereignCast()}
                className="px-2.5 py-1 rounded bg-[#102427] hover:bg-[#17363B] border border-[#3EE8D2]/70 text-[11px] font-display text-[#8CF5E7] transition-colors"
              >
                Aether Pulse [Q]
              </button>
              <button
                type="button"
                data-testid="world3d-sovereign-hit"
                onClick={() => actionsRef.current.sovereignHit()}
                className="px-2.5 py-1 rounded bg-[#281519] hover:bg-[#3A1E24] border border-[#B84A3E]/70 text-[11px] font-mono-num text-[#F0A89E] transition-colors"
              >
                Brace Hit
              </button>
              <button
                type="button"
                data-testid="world3d-sovereign-defeat"
                onClick={() => actionsRef.current.sovereignDefeat()}
                className="px-2.5 py-1 rounded bg-[#1F1624] hover:bg-[#2E2036] border border-[#8B68F0]/60 text-[11px] font-mono-num text-[#D2B8F8] transition-colors"
              >
                {sovereignHudState === 'defeat' ? 'Recover' : 'Simulate Fall'}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span
                data-testid="world3d-arena-state"
                className="px-2 py-1 rounded bg-[#1B1316] border border-[#4D2E30] text-[10px] font-mono-num uppercase text-[#F08E8E]"
              >
                Arena: {arenaHudState}
              </span>
              <button
                type="button"
                data-testid="world3d-arena-clash"
                onClick={() => actionsRef.current.arenaClash()}
                className="px-2.5 py-1 rounded bg-[#2B1818] hover:bg-[#3D2222] border border-[#E07050]/70 text-[11px] font-display text-[#F5C2A0] transition-colors"
              >
                Trigger Arena Clash
              </button>
              <button
                type="button"
                data-testid="world3d-frontier-skirmish"
                onClick={() => actionsRef.current.frontierSkirmish()}
                className="px-2.5 py-1 rounded bg-[#26161C] hover:bg-[#382029] border border-[#C9424E]/70 text-[11px] font-display text-[#F08E8E] transition-colors"
              >
                Frontier Skirmish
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
        <aside className="xl:col-span-4 flex flex-col gap-3.5">
          {selectedEntity && (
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
                    onClick={() => {
                      const act = selectedEntity.actionTarget!;
                      if (act.kind === 'gladiator') {
                        onLaunchGladiatorGames();
                      } else if (act.kind === 'frontier_battle') {
                        onLaunchFrontierBattle(act.nationId, 'siege');
                      } else {
                        onNavigateTheater(act.theater);
                      }
                    }}
                    className="w-full py-2 rounded bg-[#D4A44A] hover:bg-[#E5B85C] text-[#0D0B0E] font-display font-bold text-xs uppercase tracking-wider transition-colors"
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
          )}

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

      {/* Illustrated Atlas of the Atlantis Imperium (16 Bespoke Plates!) */}
      <section className="gothic-panel rounded-lg p-4 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-bold text-[#F5DBA0]">
              Illustrated Atlas of Neo-Roma Atlantis ({GALLERY_PLATES.length} Art Plates)
            </h3>
            <p className="text-xs text-[#A39887]">
              Click any illustration to inspect full-screen: Imperial Palace, Holograms, Councils, Houses, Spouse & Children, Gladiator Fights, Rival Leaders & Barbarians.
            </p>
          </div>
          <div className="flex flex-wrap gap-1">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setGalleryFilter(cat)}
                className={`px-2.5 py-1 rounded text-[10px] font-mono-num uppercase border ${
                  galleryFilter === cat
                    ? 'bg-[#102427] border-[#3EE8D2] text-[#8CF5E7]'
                    : 'bg-[#141118] border-[#2E2934] text-[#A39887] hover:text-[#EAE1D0]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {visiblePlates.map((plate) => (
            <button
              key={plate.id}
              type="button"
              onClick={() => setLightboxPlate(plate)}
              className="group gothic-surface rounded-lg overflow-hidden text-left border border-[#2F2A36] hover:border-[#D4A44A] transition-colors flex flex-col"
            >
              <div className="relative h-36 bg-[#0B0A0E] overflow-hidden w-full">
                <img
                  src={plate.image}
                  alt={plate.title}
                  loading="lazy"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-[#0D0B10]/85 border border-[#D4A44A]/50 text-[9px] font-mono-num text-[#F5DBA0]">
                  {plate.clause}
                </span>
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
                  {lightboxPlate.category} · {lightboxPlate.clause}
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
