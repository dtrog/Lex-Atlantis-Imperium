import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { AI_COMPANIONS, ASSET_PATHS } from '../game/data';
import { getOfficeDef } from '../game/polityEngine';
import { ActiveTheater, CampaignState, MissionType } from '../game/types';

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
}

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (!ext) return false;
    const renderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(renderer);
  } catch {
    return true;
  }
}

function createLabelSprite(
  title: string,
  badgeColorHex: string,
  subLabel?: string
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

function buildHumanoidFigure(opts: {
  cloakColor: number;
  armorColor: number;
  skinColor?: number;
  scale?: number;
  hasHoloHalo?: boolean;
  isHologram?: boolean;
  weaponKind?: 'sword' | 'trident' | 'halberd' | 'axe' | 'scroll' | 'none';
  hasShield?: boolean;
}): THREE.Group {
  const group = new THREE.Group();
  const s = opts.scale ?? 1;

  const bodyMat = opts.isHologram
    ? new THREE.MeshStandardMaterial({
        color: opts.cloakColor,
        emissive: opts.cloakColor,
        emissiveIntensity: 1.15,
        transparent: true,
        opacity: 0.72,
        roughness: 0.2,
      })
    : new THREE.MeshStandardMaterial({
        color: opts.cloakColor,
        roughness: 0.62,
        metalness: 0.22,
      });

  const armorMat = opts.isHologram
    ? bodyMat
    : new THREE.MeshStandardMaterial({
        color: opts.armorColor,
        roughness: 0.34,
        metalness: 0.82,
      });

  const skinMat = opts.isHologram
    ? bodyMat
    : new THREE.MeshStandardMaterial({
        color: opts.skinColor ?? 0xd8b89a,
        roughness: 0.65,
        metalness: 0.08,
      });

  // Tunic / Cloak Lower Cone
  const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * s, 0.28 * s, 0.62 * s, 8), bodyMat);
  lower.position.y = 0.31 * s;
  group.add(lower);

  // Armored Torso
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.21 * s, 0.17 * s, 0.44 * s, 8), armorMat);
  torso.position.y = 0.76 * s;
  group.add(torso);

  // Brass Pauldrons
  const pauldronGeo = new THREE.SphereGeometry(0.11 * s, 8, 6);
  const leftP = new THREE.Mesh(pauldronGeo, armorMat);
  leftP.position.set(-0.23 * s, 0.92 * s, 0);
  const rightP = new THREE.Mesh(pauldronGeo, armorMat);
  rightP.position.set(0.23 * s, 0.92 * s, 0);
  group.add(leftP, rightP);

  // Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.145 * s, 10, 10), skinMat);
  head.position.y = 1.14 * s;
  group.add(head);

  // Crest / Circlet
  const crest = new THREE.Mesh(new THREE.TorusGeometry(0.14 * s, 0.022 * s, 6, 16), armorMat);
  crest.rotation.x = Math.PI / 2;
  crest.position.y = 1.21 * s;
  group.add(crest);

  if (opts.hasHoloHalo) {
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.24 * s, 0.016 * s, 6, 24),
      new THREE.MeshStandardMaterial({
        color: 0x3ee8d2,
        emissive: 0x22ccb8,
        emissiveIntensity: 1.5,
      })
    );
    halo.position.set(0, 1.24 * s, -0.05 * s);
    group.add(halo);
  }

  if (opts.hasShield) {
    const shield = new THREE.Mesh(new THREE.BoxGeometry(0.06 * s, 0.52 * s, 0.34 * s), armorMat);
    shield.position.set(-0.28 * s, 0.68 * s, 0.12 * s);
    group.add(shield);
  }

  if (opts.weaponKind && opts.weaponKind !== 'none') {
    const weapGroup = new THREE.Group();
    weapGroup.name = 'weapon_arm';
    weapGroup.position.set(0.26 * s, 0.78 * s, 0.12 * s);

    if (opts.weaponKind === 'sword') {
      const blade = new THREE.Mesh(
        new THREE.BoxGeometry(0.04 * s, 0.56 * s, 0.07 * s),
        new THREE.MeshStandardMaterial({
          color: 0xff9442,
          emissive: 0xe8531e,
          emissiveIntensity: 1.3,
        })
      );
      blade.position.y = 0.25 * s;
      blade.rotation.x = 0.45;
      weapGroup.add(blade);
    } else if (opts.weaponKind === 'trident') {
      const shaft = new THREE.Mesh(
        new THREE.CylinderGeometry(0.02 * s, 0.02 * s, 0.95 * s, 6),
        new THREE.MeshStandardMaterial({
          color: 0x3ee8d2,
          emissive: 0x22ccb8,
          emissiveIntensity: 1.4,
        })
      );
      shaft.rotation.x = 0.55;
      shaft.position.y = 0.22 * s;
      weapGroup.add(shaft);
    } else if (opts.weaponKind === 'halberd' || opts.weaponKind === 'axe') {
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.022 * s, 0.025 * s, 1.15 * s, 6),
        armorMat
      );
      pole.position.y = 0.28 * s;
      const headBlade = new THREE.Mesh(
        new THREE.BoxGeometry(0.04 * s, 0.24 * s, 0.22 * s),
        new THREE.MeshStandardMaterial({
          color: opts.weaponKind === 'axe' ? 0xf0643b : 0xd4a44a,
          emissive: opts.weaponKind === 'axe' ? 0xb82e14 : 0x3a2a10,
          emissiveIntensity: opts.weaponKind === 'axe' ? 0.95 : 0.25,
        })
      );
      headBlade.position.set(0, 0.76 * s, 0.08 * s);
      weapGroup.add(pole, headBlade);
    } else if (opts.weaponKind === 'scroll') {
      const scroll = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05 * s, 0.05 * s, 0.28 * s, 8),
        new THREE.MeshStandardMaterial({
          color: 0x7ce0c9,
          emissive: 0x2aa892,
          emissiveIntensity: 1.0,
        })
      );
      scroll.rotation.z = Math.PI / 2;
      weapGroup.add(scroll);
    }
    group.add(weapGroup);
  }

  return group;
}

function buildBeastFigure(colorHex: number, scale = 1): THREE.Group {
  const beast = new THREE.Group();
  const furMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.68,
    metalness: 0.15,
  });
  const bardingMat = new THREE.MeshStandardMaterial({
    color: 0xd4a44a,
    roughness: 0.36,
    metalness: 0.8,
  });

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.34 * scale, 0.3 * scale, 0.72 * scale), furMat);
  body.position.y = 0.34 * scale;
  beast.add(body);

  const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.37 * scale, 0.14 * scale, 0.34 * scale), bardingMat);
  saddle.position.y = 0.44 * scale;
  beast.add(saddle);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.18 * scale, 8, 8), furMat);
  head.position.set(0, 0.48 * scale, 0.42 * scale);
  beast.add(head);

  const legGeo = new THREE.CylinderGeometry(0.05 * scale, 0.04 * scale, 0.3 * scale, 6);
  [
    [-0.12, 0.15, 0.24],
    [0.12, 0.15, 0.24],
    [-0.12, 0.15, -0.24],
    [0.12, 0.15, -0.24],
  ].forEach(([lx, ly, lz]) => {
    const leg = new THREE.Mesh(legGeo, furMat);
    leg.position.set(lx * scale, ly * scale, lz * scale);
    beast.add(leg);
  });

  return beast;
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

export const ImperiumWorld3DView: React.FC<ImperiumWorld3DViewProps> = ({
  campaign,
  onNavigateTheater,
  onLaunchGladiatorGames,
  onLaunchFrontierBattle,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [activeLandmark, setActiveLandmark] = useState<WorldLandmarkId>('overview');
  const [followSovereign, setFollowSovereign] = useState<boolean>(false);
  const [galleryFilter, setGalleryFilter] = useState<string>('All');
  const [lightboxPlate, setLightboxPlate] = useState<(typeof GALLERY_PLATES)[number] | null>(null);

  const companionDef =
    AI_COMPANIONS.find((c) => c.id === campaign.profile.companionId) ?? AI_COMPANIONS[0];
  const officeDef = getOfficeDef(campaign.currentOfficeId);
  const heroPortrait =
    campaign.profile.gender === 'female' ? ASSET_PATHS.heroinePortrait : ASSET_PATHS.heroPortrait;

  // Build rich WorldEntityMetadata directory dynamically from live CampaignState
  const worldEntities = useMemo<WorldEntityMetadata[]>(() => {
    const list: WorldEntityMetadata[] = [];

    // 1) Sovereign Player Avatar
    list.push({
      id: 'entity_sovereign',
      name: campaign.profile.name,
      subtitle: `${officeDef.title} · House ${campaign.dynasty.houseName}`,
      category: 'Sovereign',
      description: `Move freely across the 3D Imperium using WASD / Arrow Keys or double-clicking the terrain. Accompanied by sworn AI construct ${companionDef.codeName}.`,
      imagePath: heroPortrait,
      statsLine: `Dom ${campaign.dominance}% · ${campaign.dinarii} DA · Ethics ${campaign.ethicalScore}`,
      position: [0, 1.1, 1.5],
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
      position: [2.2, 1.1, -3.4],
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

  // Mutable refs for keyboard WASD / click-to-walk Sovereign locomotion & camera presets
  const heroPosRef = useRef<{ x: number; z: number; targetX: number | null; targetZ: number | null }>({
    x: 0,
    z: 1.8,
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
      setWebglError('WebGL is unavailable in this browser environment.');
      return;
    }

    const width = Math.max(320, container.clientWidth || 800);
    const height = Math.max(380, container.clientHeight || 520);

    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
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
    scene.fog = new THREE.FogExp2(0x090b12, 0.022);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.5;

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
    scene.add(new THREE.HemisphereLight(0x7fb5d9, 0x241912, 0.9));

    const sunLight = new THREE.DirectionalLight(0xffdfb0, 2.1);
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

    const holoPoint = new THREE.PointLight(0x3ee8d2, 2.8, 18, 1.5);
    holoPoint.position.set(0, 4.4, -5.5);
    scene.add(holoPoint);

    const arenaFireLight = new THREE.PointLight(0xff7b32, 2.2, 14, 1.6);
    arenaFireLight.position.set(10.2, 2.6, 6.2);
    scene.add(arenaFireLight);

    const frontierFireLight = new THREE.PointLight(0xe84828, 2.2, 14, 1.6);
    frontierFireLight.position.set(0, 2.2, -15.6);
    scene.add(frontierFireLight);

    // Materials
    const basaltMat = new THREE.MeshStandardMaterial({ color: 0x1e1d26, roughness: 0.82, metalness: 0.14 });
    const marbleMat = new THREE.MeshStandardMaterial({ color: 0x35313d, roughness: 0.56, metalness: 0.18 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4a44a, roughness: 0.32, metalness: 0.86 });
    const crimsonMat = new THREE.MeshStandardMaterial({ color: 0x8a222b, roughness: 0.65, metalness: 0.12 });
    const roofTileMat = new THREE.MeshStandardMaterial({ color: 0x7c3626, roughness: 0.72, metalness: 0.1 });
    const sandMat = new THREE.MeshStandardMaterial({ color: 0x6b5539, roughness: 0.9, metalness: 0.05 });
    const holoCyanMat = new THREE.MeshStandardMaterial({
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
    const windowGlowMat = new THREE.MeshStandardMaterial({
      color: 0xffcf78,
      emissive: 0xe69c32,
      emissiveIntensity: 1.3,
    });

    const disposableTextures: THREE.Texture[] = [];
    const disposableSpriteMats: THREE.SpriteMaterial[] = [];
    const pickableObjects: THREE.Object3D[] = [];

    const attachPickable = (obj: THREE.Object3D, entityId: string) => {
      obj.userData.entityId = entityId;
      obj.traverse((child) => {
        child.userData.entityId = entityId;
      });
      pickableObjects.push(obj);
    };

    const addFloatingLabel = (
      parent: THREE.Object3D,
      title: string,
      colorHex: string,
      yOffset: number,
      sub?: string
    ) => {
      const { sprite, texture, material } = createLabelSprite(title, colorHex, sub);
      sprite.position.set(0, yOffset, 0);
      parent.add(sprite);
      disposableTextures.push(texture);
      disposableSpriteMats.push(material);
    };

    // ==================== 1. OCEAN & ISLAND LANDSCAPE ====================
    const ocean = new THREE.Mesh(
      new THREE.CylinderGeometry(34, 34, 0.3, 48),
      new THREE.MeshStandardMaterial({ color: 0x0b1924, roughness: 0.25, metalness: 0.55 })
    );
    ocean.position.y = -0.45;
    scene.add(ocean);

    const mainIsland = new THREE.Mesh(new THREE.CylinderGeometry(15.2, 16.5, 0.7, 12), basaltMat);
    mainIsland.position.set(0, -0.35, 1.0);
    mainIsland.receiveShadow = !isSoftwareGl;
    mainIsland.name = 'walkable_ground';
    scene.add(mainIsland);

    // Northern Barbarian Wasteland Crag + Stone Bridge
    const frontierLand = new THREE.Mesh(
      new THREE.CylinderGeometry(7.2, 8.4, 0.7, 9),
      new THREE.MeshStandardMaterial({ color: 0x241d1c, roughness: 0.92 })
    );
    frontierLand.position.set(0, -0.35, -16.2);
    frontierLand.name = 'walkable_ground';
    scene.add(frontierLand);

    const stoneBridge = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.35, 6.2), marbleMat);
    stoneBridge.position.set(0, -0.1, -11.2);
    stoneBridge.name = 'walkable_ground';
    scene.add(stoneBridge);

    // Glowing Cyan Aether Ley-Line Roads across Atlantis
    const roadMat = new THREE.MeshStandardMaterial({
      color: 0x292836,
      roughness: 0.65,
      metalness: 0.2,
    });
    const leyMat = new THREE.MeshStandardMaterial({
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
        leyMat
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
    acropolisPlinth.receiveShadow = !isSoftwareGl;
    palaceGroup.add(acropolisPlinth);

    const palaceSteps = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.55, 1.8), brassMat);
    palaceSteps.position.set(0, 0.28, 3.4);
    palaceGroup.add(palaceSteps);

    // Colonnade Pillars
    for (let px = -3.0; px <= 3.0; px += 1.5) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 2.5, 10), marbleMat);
      col.position.set(px, 2.35, 2.4);
      col.castShadow = !isSoftwareGl;
      palaceGroup.add(col);

      const colBack = col.clone();
      colBack.position.set(px, 2.35, -2.2);
      palaceGroup.add(colBack);
    }

    const sanctumHall = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.4, 3.6), basaltMat);
    sanctumHall.position.set(0, 2.3, -0.3);
    palaceGroup.add(sanctumHall);

    const palaceDome = new THREE.Mesh(
      new THREE.SphereGeometry(1.9, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      brassMat
    );
    palaceDome.position.set(0, 3.5, -0.3);
    palaceGroup.add(palaceDome);

    // Colossal Levitating 3D Planetary & Astrolabe Hologram
    const holoGlobeGroup = new THREE.Group();
    holoGlobeGroup.position.set(0, 4.9, 1.2);
    const holoSphere = new THREE.Mesh(new THREE.IcosahedronGeometry(1.15, 2), holoCyanMat);
    const holoRing1 = new THREE.Mesh(new THREE.TorusGeometry(1.65, 0.035, 8, 48), brassMat);
    holoRing1.rotation.x = Math.PI * 0.35;
    const holoRing2 = new THREE.Mesh(
      new THREE.TorusGeometry(1.95, 0.028, 8, 48),
      new THREE.MeshStandardMaterial({ color: 0x3ee8d2, emissive: 0x22ccb8, emissiveIntensity: 1.6 })
    );
    holoRing2.rotation.y = Math.PI * 0.28;
    holoRing2.rotation.x = -Math.PI * 0.3;
    const holoCone = new THREE.Mesh(new THREE.ConeGeometry(1.5, 3.4, 24, 1, true), holoBeamMat);
    holoCone.position.y = -1.7;
    holoCone.rotation.x = Math.PI;
    holoGlobeGroup.add(holoSphere, holoRing1, holoRing2, holoCone);
    palaceGroup.add(holoGlobeGroup);

    // Floating Hologram Obelisks flanking Palace Plaza
    [-3.4, 3.4].forEach((ox) => {
      const holoPillar = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), holoCyanMat);
      holoPillar.position.set(ox, 2.2, 2.6);
      palaceGroup.add(holoPillar);
    });

    // Imperator Aurelian Prime + Praetorians + Markus Vellus
    const imperatorFig = buildHumanoidFigure({
      cloakColor: 0x9e1f28,
      armorColor: 0xe6b854,
      scale: 1.15,
      hasHoloHalo: true,
      weaponKind: 'halberd',
    });
    imperatorFig.position.set(0, 1.1, 1.85);
    addFloatingLabel(imperatorFig, 'Imperator Aurelian', '#E0B04E', 1.85, '§0.1 Palace Throne');
    palaceGroup.add(imperatorFig);

    [-1.4, 1.4].forEach((gx) => {
      const guard = buildHumanoidFigure({
        cloakColor: 0x5c1920,
        armorColor: 0xb08a42,
        scale: 1.0,
        weaponKind: 'halberd',
        hasShield: true,
      });
      guard.position.set(gx, 1.1, 2.2);
      palaceGroup.add(guard);
    });

    attachPickable(palaceGroup, 'entity_palace_holo');
    scene.add(palaceGroup);

    const markusFig = buildHumanoidFigure({
      cloakColor: 0x1a1524,
      armorColor: 0xc89b54,
      scale: 1.02,
      weaponKind: 'scroll',
    });
    markusFig.position.set(2.2, 0, -2.0);
    addFloatingLabel(markusFig, 'Markus Vellus', '#C89B54', 1.72, 'Shadow Chancellor');
    attachPickable(markusFig, 'entity_markus');
    scene.add(markusFig);

    // ==================== 3. CURIA CONSILIORUM (COUNCILS & AI NPCS) ====================
    const councilCenter = new THREE.Group();
    councilCenter.position.set(-10.2, 0, -3.5);

    const councilFloor = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.5, 0.25, 24), marbleMat);
    councilFloor.position.y = 0.12;
    councilCenter.add(councilFloor);

    const councilArch = new THREE.Mesh(
      new THREE.TorusGeometry(3.8, 0.18, 8, 24, Math.PI * 1.15),
      brassMat
    );
    councilArch.rotation.x = Math.PI / 2;
    councilArch.rotation.z = Math.PI * 0.42;
    councilArch.position.y = 2.1;
    councilCenter.add(councilArch);

    // Central BFT Hologram Crystal
    const bftCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), holoCyanMat);
    bftCore.position.y = 1.65;
    addFloatingLabel(councilCenter, 'Curia Consiliorum', '#3EE8D2', 3.1, '4 Councils & BFT Holo');
    councilCenter.add(bftCore);
    scene.add(councilCenter);

    campaign.autonomousAgents.slice(0, 7).forEach((agent, idx) => {
      const arcAngle = ((idx - 3) / 6) * Math.PI * 0.95;
      const cx = -10.2 + Math.cos(arcAngle) * 3.1;
      const cz = -3.5 + Math.sin(arcAngle) * 3.1;
      const isShadow = agent.role === 'custos_umbrae';
      const fig = buildHumanoidFigure({
        cloakColor: isShadow ? 0x3b1f4a : 0x18343a,
        armorColor: 0xd4a44a,
        scale: 0.98,
        hasHoloHalo: true,
        weaponKind: 'scroll',
      });
      fig.position.set(cx, 0.24, cz);
      fig.lookAt(-10.2, 0.24, -3.5);
      addFloatingLabel(fig, agent.name, '#3EE8D2', 1.68, agent.officeTitle);
      attachPickable(fig, `entity_agent_${agent.id}`);
      scene.add(fig);
    });

    // ==================== 4. DOMUS PATRICIORUM (HOUSES, SPOUSE, CHILDREN, PETS) ====================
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
        hc.isSovereignVilla ? marbleMat : basaltMat
      );
      walls.position.y = hc.h / 2;
      walls.castShadow = !isSoftwareGl;
      house.add(walls);

      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(Math.max(hc.w, hc.d) * 0.78, 0.85, 4),
        roofTileMat
      );
      roof.rotation.y = Math.PI / 4;
      roof.position.y = hc.h + 0.42;
      house.add(roof);

      // Warm lit windows
      const win = new THREE.Mesh(new THREE.BoxGeometry(hc.w * 0.55, 0.28, hc.d + 0.06), windowGlowMat);
      win.position.y = hc.h * 0.58;
      house.add(win);

      if (hc.isSovereignVilla) {
        addFloatingLabel(
          house,
          `Domus ${campaign.dynasty.houseName}`,
          '#F5DBA0',
          hc.h + 1.45,
          `Gen ${campaign.dynasty.generation} Sovereign Villa`
        );
      }
      attachPickable(house, 'entity_domus_villa');
      scene.add(house);
    });

    // Courtyard Fountain + Cypress Trees
    const fountain = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.85, 0.35, 16), marbleMat);
    fountain.position.set(-8.2, 0.18, 7.6);
    scene.add(fountain);

    // Spouse Figure
    const spouseFig = buildHumanoidFigure({
      cloakColor: 0x8f2938,
      armorColor: 0xf0c469,
      scale: 0.98,
      hasHoloHalo: Boolean(campaign.dynasty.spouseName),
      weaponKind: 'scroll',
    });
    spouseFig.position.set(-7.5, 0, 6.7);
    addFloatingLabel(
      spouseFig,
      campaign.dynasty.spouseName || 'Lady Valeria',
      '#F5DBA0',
      1.68,
      campaign.dynasty.spouseName ? 'Sworn Spouse' : 'Patrician Courtier'
    );
    attachPickable(spouseFig, 'entity_spouse');
    scene.add(spouseFig);

    // Children / Heirs Figures (scaled as youths)
    if (campaign.dynasty.heirs.length > 0) {
      campaign.dynasty.heirs.slice(0, 4).forEach((heir, idx) => {
        const childFig = buildHumanoidFigure({
          cloakColor: 0x244854,
          armorColor: 0xe0b04e,
          scale: 0.68,
          weaponKind: heir.doctrineFocus === 'Martial' ? 'sword' : 'scroll',
        });
        childFig.position.set(-8.8 + idx * 0.95, 0, 8.6);
        addFloatingLabel(childFig, heir.name, '#7CE0C9', 1.25, `Heir · ${heir.doctrineFocus}`);
        attachPickable(childFig, `entity_heir_${heir.id}`);
        scene.add(childFig);
      });
    } else {
      [0, 1].forEach((idx) => {
        const wardFig = buildHumanoidFigure({
          cloakColor: 0x244854,
          armorColor: 0xc89b54,
          scale: 0.66,
          weaponKind: idx === 0 ? 'sword' : 'scroll',
        });
        wardFig.position.set(-8.6 + idx * 0.95, 0, 8.6);
        if (idx === 0) {
          addFloatingLabel(wardFig, 'Villa Youths', '#7CE0C9', 1.28, 'Academy Wards');
        }
        attachPickable(wardFig, 'entity_ward_demo');
        scene.add(wardFig);
      });
    }

    // Tamed Household Beast patrolling Villa
    const houndMesh = buildBeastFigure(0x5c4636, 0.85);
    houndMesh.position.set(-7.1, 0, 7.9);
    attachPickable(houndMesh, 'entity_domus_villa');
    scene.add(houndMesh);

    // ==================== 5. AMPHITHEATRUM ATLANTIDIS (LIVE GLADIATOR FIGHT!) ====================
    const arenaGroup = new THREE.Group();
    arenaGroup.position.set(10.2, 0, 6.2);

    const outerWall = new THREE.Mesh(
      new THREE.CylinderGeometry(4.6, 4.9, 2.2, 28, 1, true),
      marbleMat
    );
    outerWall.position.y = 1.1;
    outerWall.material.side = THREE.DoubleSide;
    arenaGroup.add(outerWall);

    const upperRim = new THREE.Mesh(new THREE.TorusGeometry(4.62, 0.16, 8, 36), brassMat);
    upperRim.rotation.x = Math.PI / 2;
    upperRim.position.y = 2.2;
    arenaGroup.add(upperRim);

    const arenaHoloRing = new THREE.Mesh(
      new THREE.TorusGeometry(3.4, 0.045, 8, 48),
      new THREE.MeshStandardMaterial({ color: 0x3ee8d2, emissive: 0x22ccb8, emissiveIntensity: 1.6 })
    );
    arenaHoloRing.rotation.x = Math.PI / 2;
    arenaHoloRing.position.y = 3.1;
    arenaGroup.add(arenaHoloRing);

    const sandFloor = new THREE.Mesh(new THREE.CylinderGeometry(3.9, 3.9, 0.16, 28), sandMat);
    sandFloor.position.y = 0.08;
    arenaGroup.add(sandFloor);

    addFloatingLabel(
      arenaGroup,
      'Amphitheatrum Fight',
      '#F08E8E',
      3.85,
      `Live Duel · ${campaign.gladiatorWins} Wins`
    );

    // Animated Combatants inside the Arena!
    const combatPivot = new THREE.Group();
    combatPivot.position.y = 0.16;

    const murmillo = buildHumanoidFigure({
      cloakColor: 0x8e2525,
      armorColor: 0xd4a44a,
      scale: 1.05,
      weaponKind: 'sword',
      hasShield: true,
    });
    murmillo.position.set(-1.15, 0, 0);
    murmillo.lookAt(1.15, 0, 0);

    const retiarius = buildHumanoidFigure({
      cloakColor: 0x163840,
      armorColor: 0xc89b54,
      scale: 1.02,
      weaponKind: 'trident',
    });
    retiarius.position.set(1.15, 0, 0);
    retiarius.lookAt(-1.15, 0, 0);

    const arenaLion = buildBeastFigure(0xb8843e, 1.05);
    arenaLion.position.set(0, 0, 1.35);

    const clashSpark = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.24, 0),
      new THREE.MeshStandardMaterial({
        color: 0xffe484,
        emissive: 0xff7b24,
        emissiveIntensity: 2.4,
      })
    );
    clashSpark.position.set(0, 0.95, 0);

    combatPivot.add(murmillo, retiarius, arenaLion, clashSpark);
    arenaGroup.add(combatPivot);
    attachPickable(arenaGroup, 'entity_gladiator_arena');
    scene.add(arenaGroup);

    // ==================== 6. LEGATIO RIVALIUM (RIVAL LEADERS HOLOGRAMS) ====================
    const rivalPavilion = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 3.8, 0.24, 8), basaltMat);
    rivalPavilion.position.set(9.7, 0.12, -4.4);
    scene.add(rivalPavilion);

    campaign.rivalFactions.forEach((rival, idx) => {
      const rx = 8.4 + (idx % 2) * 2.6;
      const rz = -5.6 + Math.floor(idx / 2) * 2.4;

      const emitterPad = new THREE.Mesh(
        new THREE.CylinderGeometry(0.52, 0.6, 0.14, 6),
        new THREE.MeshStandardMaterial({
          color: rival.disenfranchised ? 0x5c2228 : 0x3b2854,
          emissive: rival.disenfranchised ? 0x8a1c24 : 0x6c3ec9,
          emissiveIntensity: 1.1,
        })
      );
      emitterPad.position.set(rx, 0.28, rz);
      scene.add(emitterPad);

      const rivalFig = buildHumanoidFigure({
        cloakColor: rival.disenfranchised ? 0xc9424e : 0x8b68f0,
        armorColor: 0x8b68f0,
        scale: 1.02,
        isHologram: true,
        weaponKind: 'scroll',
      });
      rivalFig.position.set(rx, 0.35, rz);
      addFloatingLabel(
        rivalFig,
        `${rival.leaderName}${rival.stigmatizedSuffix}`,
        '#C792E8',
        1.75,
        `Rival · Inf ${rival.influence}%`
      );
      attachPickable(rivalFig, `entity_rival_${rival.id}`);
      scene.add(rivalFig);
    });

    // ==================== 7. LIMES BARBARORUM (BARBARIAN FRONTIER) ====================
    const barbarianGroup = new THREE.Group();
    barbarianGroup.position.set(0, 0, -15.6);

    // Spiked Palisades & Burning Watchfires
    [-3.2, -1.6, 1.6, 3.2].forEach((bx) => {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.45, 5), roofTileMat);
      spike.position.set(bx, 0.7, 1.6);
      spike.rotation.x = 0.28;
      barbarianGroup.add(spike);
    });

    [-2.2, 2.2].forEach((fx) => {
      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.32, 0.75, 7),
        new THREE.MeshStandardMaterial({
          color: 0xff6e2e,
          emissive: 0xe83b14,
          emissiveIntensity: 2.0,
        })
      );
      flame.position.set(fx, 0.45, 0.5);
      barbarianGroup.add(flame);
    });

    const warlord = buildHumanoidFigure({
      cloakColor: 0x3b261d,
      armorColor: 0x8c3b2b,
      scale: 1.22,
      weaponKind: 'axe',
      hasShield: true,
    });
    warlord.position.set(0, 0, -0.2);
    addFloatingLabel(warlord, 'Warlord Brennus-V', '#F08E8E', 1.95, 'Barbarian Horde');
    barbarianGroup.add(warlord);

    [-1.8, 1.8, -0.9, 1.1].forEach((rx, rIdx) => {
      const raider = buildHumanoidFigure({
        cloakColor: 0x2e221d,
        armorColor: 0x6e473b,
        scale: 1.04,
        weaponKind: 'axe',
      });
      raider.position.set(rx, 0, -1.1 - (rIdx % 2) * 0.9);
      barbarianGroup.add(raider);
    });

    attachPickable(barbarianGroup, 'entity_barbarians');
    scene.add(barbarianGroup);

    // ==================== 8. PLAYABLE SOVEREIGN AVATAR & AI DRONE ====================
    const sovereignGroup = new THREE.Group();
    const sovereignBody = buildHumanoidFigure({
      cloakColor: 0xa8202c,
      armorColor: 0xf2c45a,
      scale: 1.08,
      hasHoloHalo: true,
      weaponKind: 'sword',
    });
    sovereignGroup.add(sovereignBody);

    const selectionHalo = new THREE.Mesh(
      new THREE.TorusGeometry(0.48, 0.03, 8, 32),
      new THREE.MeshStandardMaterial({ color: 0xf5dba0, emissive: 0xd4a44a, emissiveIntensity: 1.3 })
    );
    selectionHalo.rotation.x = Math.PI / 2;
    selectionHalo.position.y = 0.05;
    sovereignGroup.add(selectionHalo);

    const aiDrone = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.18, 0),
      new THREE.MeshStandardMaterial({ color: 0x3ee8d2, emissive: 0x22ccb8, emissiveIntensity: 1.8 })
    );
    aiDrone.position.set(0.55, 1.45, -0.25);
    sovereignGroup.add(aiDrone);

    addFloatingLabel(sovereignGroup, campaign.profile.name, '#F5DBA0', 1.82, officeDef.title);
    sovereignGroup.position.set(heroPosRef.current.x, 0.02, heroPosRef.current.z);
    attachPickable(sovereignGroup, 'entity_sovereign');
    scene.add(sovereignGroup);

    // ==================== RAYCASTING (CLICK TO INSPECT / DOUBLE-CLICK TO WALK) ====================
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    const getNormalizedPointer = (ev: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onCanvasClick = (ev: MouseEvent) => {
      getNormalizedPointer(ev);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(pickableObjects, true);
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
        heroPosRef.current.targetX = Math.max(-14, Math.min(14, pt.x));
        heroPosRef.current.targetZ = Math.max(-19, Math.min(14, pt.z));
      }
    };

    renderer.domElement.addEventListener('click', onCanvasClick);
    renderer.domElement.addEventListener('dblclick', onCanvasDblClick);

    // Keyboard WASD / Arrow movement for Sovereign exploration
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
        pressedKeysRef.current.add(k);
        heroPosRef.current.targetX = null;
        heroPosRef.current.targetZ = null;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      pressedKeysRef.current.delete(e.key.toLowerCase());
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    // Animation & Render Loop
    let rafId = 0;
    let disposed = false;

    const renderFrame = () => {
      if (disposed) return;
      renderer.render(scene, camera);
    };
    renderOnceRef.current = renderFrame;

    if (isSoftwareGl) {
      renderFrame();
      controls.addEventListener('change', renderFrame);
    } else {
      let lastTime = performance.now();
      const animate = (now: number) => {
        if (disposed) return;
        rafId = window.requestAnimationFrame(animate);
        const dt = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;
        const t = now * 0.001;

        // 1) Animate Palace Planetary Hologram & Council BFT Core
        holoSphere.rotation.y += dt * 0.45;
        holoRing1.rotation.z += dt * 0.35;
        holoRing2.rotation.x -= dt * 0.28;
        bftCore.rotation.y -= dt * 0.9;
        bftCore.position.y = 1.65 + Math.sin(t * 2.2) * 0.1;

        // 2) Animate Live Gladiator Duel & Arena Lion!
        combatPivot.rotation.y += dt * 0.75;
        const lunge = Math.sin(t * 5.2) * 0.28;
        murmillo.position.x = -0.95 + lunge;
        retiarius.position.x = 0.95 - lunge;
        arenaLion.position.x = Math.sin(t * 2.4) * 0.75;
        arenaLion.position.y = Math.abs(Math.sin(t * 4.8)) * 0.16;
        const sparkScale = Math.max(0.05, Math.sin(t * 5.2));
        clashSpark.scale.setScalar(sparkScale * 1.35);
        arenaHoloRing.rotation.z += dt * 0.4;

        // 3) Sovereign WASD / Click-to-Walk Locomotion
        const keys = pressedKeysRef.current;
        let vx = 0;
        let vz = 0;
        if (keys.has('w') || keys.has('arrowup')) vz -= 1;
        if (keys.has('s') || keys.has('arrowdown')) vz += 1;
        if (keys.has('a') || keys.has('arrowleft')) vx -= 1;
        if (keys.has('d') || keys.has('arrowright')) vx += 1;

        const speed = 5.4;
        if (vx !== 0 || vz !== 0) {
          const len = Math.hypot(vx, vz);
          heroPosRef.current.x = Math.max(-14, Math.min(14, heroPosRef.current.x + (vx / len) * speed * dt));
          heroPosRef.current.z = Math.max(-18.5, Math.min(14, heroPosRef.current.z + (vz / len) * speed * dt));
          sovereignBody.rotation.y = Math.atan2(vx, vz);
        } else if (heroPosRef.current.targetX !== null && heroPosRef.current.targetZ !== null) {
          const dx = heroPosRef.current.targetX - heroPosRef.current.x;
          const dz = heroPosRef.current.targetZ - heroPosRef.current.z;
          const dist = Math.hypot(dx, dz);
          if (dist < 0.15) {
            heroPosRef.current.targetX = null;
            heroPosRef.current.targetZ = null;
          } else {
            heroPosRef.current.x += (dx / dist) * speed * dt;
            heroPosRef.current.z += (dz / dist) * speed * dt;
            sovereignBody.rotation.y = Math.atan2(dx, dz);
          }
        }

        // Elevate Sovereign when standing on Palace Acropolis
        const onAcropolis =
          Math.abs(heroPosRef.current.x) < 3.8 &&
          heroPosRef.current.z < -2.2 &&
          heroPosRef.current.z > -8.6;
        sovereignGroup.position.set(
          heroPosRef.current.x,
          onAcropolis ? 1.1 : 0.02,
          heroPosRef.current.z
        );
        aiDrone.position.y = 1.45 + Math.sin(t * 3.2) * 0.1;
        aiDrone.rotation.y += dt * 1.6;

        if (followRef.current) {
          controls.target.lerp(
            new THREE.Vector3(sovereignGroup.position.x, sovereignGroup.position.y + 1.1, sovereignGroup.position.z),
            0.12
          );
        }

        controls.update();
        renderer.render(scene, camera);
      };
      rafId = window.requestAnimationFrame(animate);
    }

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
      if (rafId) window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('click', onCanvasClick);
      renderer.domElement.removeEventListener('dblclick', onCanvasDblClick);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      controls.dispose();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });
      disposableSpriteMats.forEach((m) => m.dispose());
      disposableTextures.forEach((t) => t.dispose());
      envTarget.dispose();
      pmrem.dispose();
      renderer.dispose();
    };
  }, [campaign, officeDef.title]);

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

  const categories = ['All', 'Palace & Holograms', 'Councils & AI', 'Houses & Family', 'Gladiator Fights', 'Rivals & Barbarians', 'Portraits'];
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
              Roam freely with <kbd className="px-1.5 py-0.5 rounded bg-[#181520] border border-[#3B322B] font-mono-num text-[10px] text-[#F5DBA0]">WASD</kbd> / Arrow keys, double-click ground to walk, drag to orbit, or click any character, house, gladiator, hologram, rival, or barbarian!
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
                      const [ex, ey, ez] = ent.position;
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
