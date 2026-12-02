import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { CampaignState, NationStance } from '../game/types';
import {
  ActorAnimController,
  ActorAnimState,
  ArticulatedActorRig,
  buildArticulatedHumanoid,
  CombatVfxManager,
  prefersReducedMotion,
} from './scene3d';
import { CinematicOverlay } from './CinematicOverlay';
import {
  applyActorDamage,
  CitadelSimulationState,
  CitadelSimActor,
  companionToColorHex,
  createCitadelSimulation,
  isRaycastClick,
  resetCitadelSimulation,
  stepCitadelSimulation,
  syncCitadelSimulationWithCampaign,
  toggleSkirmish,
  triggerSovereignStrike,
} from './citadel3d/citadelSimulation';

interface CitadelScene3DProps {
  campaign: CampaignState;
}

interface ActorRuntime {
  actorId: string;
  rig: ArticulatedActorRig;
  controller: ActorAnimController;
  lastAnimState: ActorAnimState;
  lastAnimRevision: number;
}

interface HudDisplayState {
  selectedId: string;
  name: string;
  role: string;
  metricText: string;
  stateBadge: string;
  faction: 'player' | 'allied' | 'hostile' | 'pylon';
  skirmishActive: boolean;
}

interface CitadelSceneRuntime {
  disposed: boolean;
  isSoftwareGl: boolean;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  controls: OrbitControls;
  renderer: THREE.WebGLRenderer;
  sim: CitadelSimulationState;
  vfxManager: CombatVfxManager;
  vfxGeneration: number;
  actorsGroup: THREE.Group;
  beaconsGroup: THREE.Group;
  actorRuntimes: Map<string, ActorRuntime>;
  pickableObjects: THREE.Object3D[];
  selectionRing: THREE.Mesh;
  aetherPoint: THREE.PointLight;
  aetherMat: THREE.MeshStandardMaterial;
  basaltMat: THREE.MeshStandardMaterial;
  darkBronzeMat: THREE.MeshStandardMaterial;
  droneCoreMat: THREE.MeshStandardMaterial;
  droneRingMat: THREE.MeshBasicMaterial;
  pylonGeometries: THREE.BufferGeometry[];
  pylonMaterials: THREE.Material[];
  lastNationKey: string;
  lastVisualTheme: string;
  lastGender: string;
  lastCompanionId: string;
  renderFrame: () => void;
  refreshHud: (force?: boolean) => void;
  syncSelectionRingNow: () => void;
  flushNow: () => void;
}

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const baseRenderer = String(gl.getParameter(gl.RENDERER) || '');
    if (
      /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(baseRenderer)
    ) {
      return true;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (!ext) return false;
    const renderer = String(
      gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '',
    );
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(
      renderer,
    );
  } catch {
    return true;
  }
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      4,
      size / 2,
      size / 2,
      size / 2,
    );
    grad.addColorStop(0, 'rgba(6, 5, 8, 0.72)');
    grad.addColorStop(0.55, 'rgba(6, 5, 8, 0.28)');
    grad.addColorStop(1, 'rgba(6, 5, 8, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createStonePlinthTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#1b1820';
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = 'rgba(212, 164, 74, 0.24)';
    ctx.lineWidth = 2;
    const cx = size / 2;
    const cy = size / 2;
    [36, 68, 96, 118].forEach((r) => {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    });
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 36, cy + Math.sin(a) * 36);
      ctx.lineTo(cx + Math.cos(a) * 118, cy + Math.sin(a) * 118);
      ctx.stroke();
    }
    for (let i = 0; i < 420; i++) {
      const gx = (i * 53) % size;
      const gy = (i * 97) % size;
      ctx.fillStyle =
        i % 2 === 0 ? 'rgba(255,235,200,0.04)' : 'rgba(0,0,0,0.16)';
      ctx.fillRect(gx, gy, 2, 2);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function stanceToColor(stance: NationStance): number {
  switch (stance) {
    case 'subjugated':
      return 0xd4a44a;
    case 'allied':
      return 0x45c4a8;
    case 'hostile':
      return 0xc93b3b;
    default:
      return 0x7b7585;
  }
}

function createActorRuntime(
  actor: CitadelSimActor,
  sim: CitadelSimulationState,
  isSoftwareGl: boolean,
): ActorRuntime {
  const rig = buildArticulatedHumanoid({
    archetype: actor.archetype,
    scale: actor.scale,
    isHologram: actor.isHologram,
    gender: actor.id === 'citadel_sovereign' ? sim.gender : undefined,
    visualTheme: actor.id === 'citadel_sovereign' ? sim.visualTheme : undefined,
    castShadow: !isSoftwareGl,
    receiveShadow: !isSoftwareGl,
  });
  rig.root.position.set(actor.x, actor.y, actor.z);
  rig.root.rotation.y = actor.facingYaw;
  rig.root.userData.citadelEntityId = actor.id;

  const controller = new ActorAnimController(rig, {
    initialState: actor.animState,
    isHologram: actor.isHologram,
    phaseOffset: actor.phaseOffset,
  });

  return {
    actorId: actor.id,
    rig,
    controller,
    lastAnimState: actor.animState,
    lastAnimRevision: actor.animRevision,
  };
}

function rebuildPylonMeshes(
  runtime: CitadelSceneRuntime,
  campaign: CampaignState,
): void {
  for (let i = 0; i < runtime.pylonGeometries.length; i++) {
    runtime.pylonGeometries[i].dispose();
  }
  for (let i = 0; i < runtime.pylonMaterials.length; i++) {
    runtime.pylonMaterials[i].dispose();
  }
  runtime.pylonGeometries.length = 0;
  runtime.pylonMaterials.length = 0;
  runtime.beaconsGroup.clear();

  const orbitRadius = 4.65;
  const count = Math.max(1, campaign.nations.length);
  campaign.nations.forEach((nation, idx) => {
    const angle = (idx / count) * Math.PI * 2;
    const pylon = new THREE.Group();
    pylon.userData.citadelEntityId = `pylon_${nation.id}`;

    const pedGeo = new THREE.CylinderGeometry(0.36, 0.46, 0.28, 6);
    const ped = new THREE.Mesh(pedGeo, runtime.basaltMat);
    ped.position.y = 0.14;
    pylon.add(ped);
    runtime.pylonGeometries.push(pedGeo);

    const heightScale = 0.7 + (100 - nation.regulatoryGrip) / 140;
    const shaftGeo = new THREE.CylinderGeometry(0.14, 0.24, heightScale, 6);
    const shaft = new THREE.Mesh(shaftGeo, runtime.darkBronzeMat);
    shaft.position.y = 0.28 + heightScale / 2;
    shaft.castShadow = !runtime.isSoftwareGl;
    pylon.add(shaft);
    runtime.pylonGeometries.push(shaftGeo);

    const beaconColor = stanceToColor(nation.stance);
    const gemMat = new THREE.MeshStandardMaterial({
      color: beaconColor,
      emissive: beaconColor,
      emissiveIntensity: nation.stance === 'subjugated' ? 1.35 : 0.85,
      roughness: 0.2,
      metalness: 0.3,
    });
    const gemGeo = new THREE.OctahedronGeometry(0.22, 0);
    const gem = new THREE.Mesh(gemGeo, gemMat);
    gem.position.y = 0.28 + heightScale + 0.28;
    pylon.add(gem);
    runtime.pylonGeometries.push(gemGeo);
    runtime.pylonMaterials.push(gemMat);

    pylon.position.set(
      Math.cos(angle) * orbitRadius,
      0,
      Math.sin(angle) * orbitRadius,
    );
    runtime.beaconsGroup.add(pylon);
  });
}

function rebuildPickableList(
  runtime: CitadelSceneRuntime,
  droneGroup: THREE.Group,
): void {
  runtime.pickableObjects.length = 0;
  runtime.actorRuntimes.forEach((entry) => {
    runtime.pickableObjects.push(entry.rig.root);
  });
  runtime.pickableObjects.push(droneGroup);
  for (let i = 0; i < runtime.beaconsGroup.children.length; i++) {
    runtime.pickableObjects.push(runtime.beaconsGroup.children[i]);
  }
}

export const CitadelScene3D: React.FC<CitadelScene3DProps> = ({
  campaign,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const campaignRef = useRef<CampaignState>(campaign);
  campaignRef.current = campaign;

  const [webglError, setWebglError] = useState<string | null>(null);
  const [cameraPreset, setCameraPreset] = useState<
    'overview' | 'spire' | 'sanctuary'
  >('overview');
  const [hud, setHud] = useState<HudDisplayState>(() => ({
    selectedId: 'citadel_sovereign',
    name: campaign.profile.name || 'Sovereign',
    role: 'Player Sovereign',
    metricText: '150/150 HP',
    stateBadge: 'IDLE',
    faction: 'player',
    skirmishActive: true,
  }));

  const runtimeRef = useRef<CitadelSceneRuntime | null>(null);
  const droneGroupRef = useRef<THREE.Group | null>(null);

  const nationKey = campaign.nations
    .map((n) => `${n.id}:${n.stance}:${n.regulatoryGrip}`)
    .join('|');
  const dominance = campaign.dominance;
  const aetherCharge = Math.min(
    100,
    (campaign.resources.aetherCores + campaign.resources.promethium) * 12,
  );
  const visualTheme = campaign.visualTheme ?? 'imperial_gold';
  const gender = campaign.profile.gender ?? 'male';
  const companionId = campaign.profile.companionId;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const initialCampaign = campaignRef.current;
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

    const width = Math.max(320, container.clientWidth || 640);
    const height = Math.max(260, container.clientHeight || 360);

    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
    );
    renderer.setSize(width, height, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const bgHex = 0x0d0b11;
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.FogExp2(bgHex, 0.042);

    let pmrem: THREE.PMREMGenerator | null = null;
    let envTarget: THREE.WebGLRenderTarget | null = null;
    if (!isSoftwareGl) {
      pmrem = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      envTarget = pmrem.fromScene(roomEnv, 0.04);
      roomEnv.dispose();
      scene.environment = envTarget.texture;
      scene.environmentIntensity = 0.55;
    }

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 80);
    camera.position.set(7.4, 5.4, 8.2);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 1.8, 0);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.autoRotate = !isSoftwareGl;
    controls.autoRotateSpeed = 0.45;
    controls.minDistance = 4.5;
    controls.maxDistance = 16;
    controls.maxPolarAngle = Math.PI * 0.47;
    controls.update();

    const hemi = new THREE.HemisphereLight(
      0x88b4c9,
      0x261d17,
      isSoftwareGl ? 1.35 : 0.85,
    );
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(
      0xffe1b0,
      isSoftwareGl ? 2.45 : 2.2,
    );
    keyLight.position.set(6, 11, 7);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 30;
      keyLight.shadow.camera.left = -7;
      keyLight.shadow.camera.right = 7;
      keyLight.shadow.camera.top = 7;
      keyLight.shadow.camera.bottom = -7;
      keyLight.shadow.bias = -0.0006;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x45c4a8, 1.15);
    rimLight.position.set(-7, 5, -6);
    scene.add(rimLight);

    const initAetherCharge = Math.min(
      100,
      (initialCampaign.resources.aetherCores +
        initialCampaign.resources.promethium) *
        12,
    );
    const aetherPoint = new THREE.PointLight(
      0x52e0c4,
      1.8 + (initAetherCharge / 100) * 1.4,
      10,
      1.8,
    );
    aetherPoint.position.set(0, 2.4, 0);
    scene.add(aetherPoint);

    const stoneTex = createStonePlinthTexture();
    const shadowTex = createContactShadowTexture();

    const basaltMat = new THREE.MeshStandardMaterial({
      color: 0x23202a,
      roughness: 0.78,
      metalness: 0.14,
    });
    const carvedFloorMat = new THREE.MeshStandardMaterial({
      map: stoneTex,
      roughness: 0.72,
      metalness: 0.18,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xd4a44a,
      roughness: 0.34,
      metalness: 0.86,
    });
    const darkBronzeMat = new THREE.MeshStandardMaterial({
      color: 0x4b3d2b,
      roughness: 0.48,
      metalness: 0.74,
    });
    const aetherMat = new THREE.MeshStandardMaterial({
      color: 0x62e6cb,
      emissive: 0x25a88d,
      emissiveIntensity: 0.95 + (initialCampaign.dominance / 100) * 0.75,
      roughness: 0.18,
      metalness: 0.2,
    });

    const floorMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(8.8, 9.4, 0.24, 32),
      basaltMat,
    );
    floorMesh.position.y = -0.12;
    floorMesh.receiveShadow = !isSoftwareGl;
    scene.add(floorMesh);

    const contactPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(8.2, 8.2),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
      }),
    );
    contactPlane.rotation.x = -Math.PI / 2;
    contactPlane.position.y = 0.01;
    scene.add(contactPlane);

    const citadel = new THREE.Group();

    const lowerPlinth = new THREE.Mesh(
      new THREE.CylinderGeometry(3.2, 3.6, 0.36, 8),
      carvedFloorMat,
    );
    lowerPlinth.position.y = 0.18;
    lowerPlinth.castShadow = !isSoftwareGl;
    lowerPlinth.receiveShadow = !isSoftwareGl;
    citadel.add(lowerPlinth);

    const brassTrimLower = new THREE.Mesh(
      new THREE.TorusGeometry(3.26, 0.055, 8, 8),
      brassMat,
    );
    brassTrimLower.rotation.x = Math.PI / 2;
    brassTrimLower.rotation.z = Math.PI / 8;
    brassTrimLower.position.y = 0.36;
    citadel.add(brassTrimLower);

    const upperPlinth = new THREE.Mesh(
      new THREE.CylinderGeometry(2.1, 2.45, 0.45, 8),
      basaltMat,
    );
    upperPlinth.position.y = 0.58;
    upperPlinth.castShadow = !isSoftwareGl;
    upperPlinth.receiveShadow = !isSoftwareGl;
    citadel.add(upperPlinth);

    const keepBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.92, 1.18, 1.95, 8),
      basaltMat,
    );
    keepBody.position.y = 1.78;
    keepBody.castShadow = !isSoftwareGl;
    citadel.add(keepBody);

    const spireCrown = new THREE.Mesh(
      new THREE.ConeGeometry(1.02, 1.45, 8),
      darkBronzeMat,
    );
    spireCrown.position.y = 3.48;
    spireCrown.castShadow = !isSoftwareGl;
    citadel.add(spireCrown);

    const finialRod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.08, 0.85, 8),
      brassMat,
    );
    finialRod.position.y = 4.42;
    citadel.add(finialRod);

    for (let i = 0; i < 4; i++) {
      const angle = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const buttress = new THREE.Group();
      const pillar = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 1.85, 0.32),
        basaltMat,
      );
      pillar.position.set(1.62, 1.25, 0);
      pillar.castShadow = !isSoftwareGl;
      buttress.add(pillar);

      const cap = new THREE.Mesh(
        new THREE.ConeGeometry(0.26, 0.52, 4),
        brassMat,
      );
      cap.position.set(1.62, 2.42, 0);
      cap.rotation.y = Math.PI / 4;
      buttress.add(cap);

      const archBeam = new THREE.Mesh(
        new THREE.BoxGeometry(0.85, 0.16, 0.18),
        darkBronzeMat,
      );
      archBeam.position.set(1.24, 1.95, 0);
      archBeam.rotation.z = -0.45;
      buttress.add(archBeam);

      buttress.rotation.y = angle;
      citadel.add(buttress);
    }

    const aetherCrystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.42, 0),
      aetherMat,
    );
    aetherCrystal.position.y = 2.65;
    citadel.add(aetherCrystal);

    const astrolabe = new THREE.Group();
    astrolabe.position.y = 2.65;

    const ringOuter = new THREE.Mesh(
      new THREE.TorusGeometry(
        2.35,
        0.045,
        isSoftwareGl ? 6 : 10,
        isSoftwareGl ? 28 : 48,
      ),
      brassMat,
    );
    ringOuter.rotation.x = Math.PI * 0.34;
    astrolabe.add(ringOuter);

    const ringMid = new THREE.Mesh(
      new THREE.TorusGeometry(
        1.92,
        0.038,
        isSoftwareGl ? 6 : 10,
        isSoftwareGl ? 24 : 40,
      ),
      darkBronzeMat,
    );
    ringMid.rotation.y = Math.PI * 0.25;
    ringMid.rotation.x = -Math.PI * 0.28;
    astrolabe.add(ringMid);

    const ringInner = new THREE.Mesh(
      new THREE.TorusGeometry(
        1.48,
        0.03,
        isSoftwareGl ? 6 : 8,
        isSoftwareGl ? 20 : 32,
      ),
      brassMat,
    );
    ringInner.rotation.z = Math.PI * 0.42;
    astrolabe.add(ringInner);

    const holoCyberRing = new THREE.Mesh(
      new THREE.TorusGeometry(
        2.85,
        0.022,
        isSoftwareGl ? 6 : 8,
        isSoftwareGl ? 32 : 64,
      ),
      new THREE.MeshStandardMaterial({
        color: 0x3ee8d2,
        emissive: 0x22ccb8,
        emissiveIntensity: 1.5,
        roughness: 0.15,
        metalness: 0.2,
      }),
    );
    holoCyberRing.rotation.x = Math.PI / 2;
    holoCyberRing.position.y = -1.65;
    astrolabe.add(holoCyberRing);

    citadel.add(astrolabe);
    scene.add(citadel);

    const beaconsGroup = new THREE.Group();
    scene.add(beaconsGroup);

    const outerCompass = new THREE.Mesh(
      new THREE.TorusGeometry(
        4.65,
        0.032,
        isSoftwareGl ? 6 : 8,
        isSoftwareGl ? 32 : 64,
      ),
      darkBronzeMat,
    );
    outerCompass.rotation.x = Math.PI / 2;
    outerCompass.position.y = 0.06;
    scene.add(outerCompass);

    // Actors, AI Companion Drone, Selection Ring & Combat VFX
    const actorsGroup = new THREE.Group();
    scene.add(actorsGroup);

    const droneColor = companionToColorHex(initialCampaign.profile.companionId);
    const droneGroup = new THREE.Group();
    droneGroup.userData.citadelEntityId = 'citadel_sovereign';

    const droneCoreMat = new THREE.MeshStandardMaterial({
      color: droneColor,
      emissive: droneColor,
      emissiveIntensity: 1.25,
      roughness: 0.2,
      metalness: 0.35,
    });
    const droneCore = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.14, 0),
      droneCoreMat,
    );
    droneGroup.add(droneCore);

    const droneRingMat = new THREE.MeshBasicMaterial({
      color: droneColor,
      transparent: true,
      opacity: 0.78,
    });
    const droneRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.018, 6, 20),
      droneRingMat,
    );
    droneRing.rotation.x = Math.PI * 0.4;
    droneGroup.add(droneRing);
    scene.add(droneGroup);
    droneGroupRef.current = droneGroup;

    const selectionRingMat = new THREE.MeshBasicMaterial({
      color: 0xf5dba0,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    const selectionRing = new THREE.Mesh(
      new THREE.RingGeometry(0.46, 0.58, 32),
      selectionRingMat,
    );
    selectionRing.rotation.x = -Math.PI / 2;
    selectionRing.position.y = 0.03;
    scene.add(selectionRing);

    const sim = createCitadelSimulation(initialCampaign, true);
    const vfxManager = new CombatVfxManager(scene, { maxActive: 48 });
    const actorRuntimes = new Map<string, ActorRuntime>();

    for (let i = 0; i < sim.actors.length; i++) {
      const actor = sim.actors[i];
      const rt = createActorRuntime(actor, sim, isSoftwareGl);
      actorRuntimes.set(actor.id, rt);
      actorsGroup.add(rt.rig.root);
    }

    let lastHudSig = '';
    const refreshHud = (force = false) => {
      const selId = sim.selectedEntityId;
      let actorMatch: CitadelSimActor | null = null;
      for (let i = 0; i < sim.actors.length; i++) {
        if (sim.actors[i].id === selId) {
          actorMatch = sim.actors[i];
          break;
        }
      }

      let nextHud: HudDisplayState;
      if (actorMatch) {
        nextHud = {
          selectedId: actorMatch.id,
          name: actorMatch.name,
          role: actorMatch.roleLabel,
          metricText: `${actorMatch.hp}/${actorMatch.maxHp} HP`,
          stateBadge: actorMatch.animState.toUpperCase(),
          faction: actorMatch.faction,
          skirmishActive: sim.skirmishActive,
        };
      } else {
        const pylonMatch = sim.pylons.find((p) => p.id === selId);
        if (pylonMatch) {
          nextHud = {
            selectedId: pylonMatch.id,
            name: pylonMatch.name,
            role: 'Orbital Nation Pylon',
            metricText: `Grip ${pylonMatch.regulatoryGrip}%`,
            stateBadge: pylonMatch.stance.toUpperCase(),
            faction: 'pylon',
            skirmishActive: sim.skirmishActive,
          };
        } else {
          nextHud = {
            selectedId: 'citadel_sovereign',
            name: initialCampaign.profile.name || 'Sovereign',
            role: 'Player Sovereign',
            metricText: '150/150 HP',
            stateBadge: 'IDLE',
            faction: 'player',
            skirmishActive: sim.skirmishActive,
          };
        }
      }

      const sig = `${nextHud.selectedId}|${nextHud.name}|${nextHud.metricText}|${nextHud.stateBadge}|${nextHud.skirmishActive}`;
      if (force || sig !== lastHudSig) {
        lastHudSig = sig;
        setHud(nextHud);
      }
    };

    const runtime: CitadelSceneRuntime = {
      disposed: false,
      isSoftwareGl,
      scene,
      camera,
      controls,
      renderer,
      sim,
      vfxManager,
      vfxGeneration: 0,
      actorsGroup,
      beaconsGroup,
      actorRuntimes,
      pickableObjects: [],
      selectionRing,
      aetherPoint,
      aetherMat,
      basaltMat,
      darkBronzeMat,
      droneCoreMat,
      droneRingMat,
      pylonGeometries: [],
      pylonMaterials: [],
      lastNationKey: initialCampaign.nations
        .map((n) => `${n.id}:${n.stance}:${n.regulatoryGrip}`)
        .join('|'),
      lastVisualTheme: initialCampaign.visualTheme ?? 'imperial_gold',
      lastGender: initialCampaign.profile.gender ?? 'male',
      lastCompanionId: initialCampaign.profile.companionId,
      renderFrame: () => {},
      refreshHud,
      syncSelectionRingNow: () => {},
      flushNow: () => {},
    };
    runtimeRef.current = runtime;

    rebuildPylonMeshes(runtime, initialCampaign);
    rebuildPickableList(runtime, droneGroup);
    refreshHud(true);

    // Pre-allocated scratch vectors & raycaster (zero per-frame allocations)
    const scratchVecA = new THREE.Vector3();
    const scratchVecB = new THREE.Vector3();
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    const pointerDownPos = { x: 0, y: 0, active: false };

    const syncSelectionRing = (elapsed: number, reducedMotion: boolean) => {
      const selId = sim.selectedEntityId;
      let targetX = 0;
      let targetY = 0.03;
      let targetZ = 0;
      let found = false;
      let colorHex = 0xf5dba0;

      for (let i = 0; i < sim.actors.length; i++) {
        const a = sim.actors[i];
        if (a.id === selId) {
          targetX = a.x;
          targetY = a.y + 0.03;
          targetZ = a.z;
          found = true;
          colorHex =
            a.faction === 'hostile'
              ? 0xff5a4a
              : a.faction === 'player'
                ? 0xf5dba0
                : 0x45c4a8;
          break;
        }
      }

      if (!found) {
        for (let i = 0; i < sim.pylons.length; i++) {
          const p = sim.pylons[i];
          if (p.id === selId) {
            targetX = p.x;
            targetY = 0.03;
            targetZ = p.z;
            found = true;
            colorHex = stanceToColor(p.stance);
            break;
          }
        }
      }

      selectionRing.visible = found;
      if (found) {
        selectionRing.position.set(targetX, targetY, targetZ);
        const pulse = reducedMotion ? 1 : 1 + Math.sin(elapsed * 4.2) * 0.06;
        selectionRing.scale.set(pulse, pulse, 1);
        selectionRingMat.color.setHex(colorHex);
      }
    };
    runtime.syncSelectionRingNow = () => {
      syncSelectionRing(elapsed, prefersReducedMotion());
    };

    const flushSimulationVfx = () => {
      if (sim.pendingVfx.length === 0) return;
      for (let i = 0; i < sim.pendingVfx.length; i++) {
        const ev = sim.pendingVfx[i];
        if (ev.kind === 'slash') {
          scratchVecA.set(ev.x, ev.y, ev.z);
          vfxManager.spawnSlashArc({
            origin: scratchVecA,
            directionYaw: ev.directionYaw,
            element: ev.element,
            scale: ev.scale,
            duration: ev.duration,
          });
        } else if (ev.kind === 'projectile') {
          scratchVecA.set(ev.fromX, ev.fromY, ev.fromZ);
          scratchVecB.set(ev.toX, ev.toY, ev.toZ);
          const attackerId = ev.attackerId ?? 'citadel_sentinel_ward';
          const targetId = ev.targetActorId;
          const damage = ev.damage;
          const element = ev.element;
          const calloutText = ev.calloutText;
          const spawnGeneration = runtime.vfxGeneration;
          vfxManager.spawnProjectile({
            from: scratchVecA,
            to: scratchVecB,
            element,
            arcHeight: ev.arcHeight,
            duration: ev.duration,
            spawnHitBurstOnImpact: ev.spawnHitBurstOnImpact,
            onImpact:
              targetId && damage
                ? () => {
                    if (
                      runtime.disposed ||
                      runtime.vfxGeneration !== spawnGeneration
                    ) {
                      return;
                    }
                    applyActorDamage(
                      sim,
                      attackerId,
                      targetId,
                      damage,
                      element,
                      calloutText,
                    );
                  }
                : undefined,
          });
        } else if (ev.kind === 'hitBurst') {
          scratchVecA.set(ev.x, ev.y, ev.z);
          vfxManager.spawnHitBurst({
            position: scratchVecA,
            element: ev.element,
            count: ev.count,
            speed: ev.speed,
            duration: ev.duration,
          });
        } else if (ev.kind === 'shockwave') {
          scratchVecA.set(ev.x, ev.y, ev.z);
          vfxManager.spawnShockwaveRing({
            position: scratchVecA,
            element: ev.element,
            maxRadius: ev.maxRadius,
            duration: ev.duration,
          });
        } else if (ev.kind === 'callout') {
          scratchVecA.set(ev.x, ev.y, ev.z);
          vfxManager.spawnFloatingCallout({
            position: scratchVecA,
            text: ev.text,
            color: ev.color,
            duration: ev.duration,
            riseDistance: ev.riseDistance,
            scale: ev.scale,
          });
        }
      }
      sim.pendingVfx.length = 0;
    };

    let rafId = 0;
    let lastTime = performance.now();
    let lastRenderEnd = 0;
    let lastRenderDuration = 0;
    let elapsed = 0;

    const renderFrame = () => {
      if (runtime.disposed) return;
      const t0 = performance.now();
      renderer.render(scene, camera);
      const t1 = performance.now();
      lastRenderEnd = t1;
      lastRenderDuration = t1 - t0;
    };
    runtime.renderFrame = renderFrame;

    const syncActorsAndDrone = (stepDt: number, reducedMotion: boolean) => {
      const motionMult = reducedMotion ? 0.25 : 1;
      for (let i = 0; i < sim.actors.length; i++) {
        const actor = sim.actors[i];
        const rt = actorRuntimes.get(actor.id);
        if (!rt) continue;

        rt.rig.root.position.set(actor.x, actor.y, actor.z);
        rt.rig.root.rotation.y = actor.facingYaw;

        if (
          actor.animState !== rt.lastAnimState ||
          actor.animRevision !== rt.lastAnimRevision
        ) {
          rt.lastAnimState = actor.animState;
          rt.lastAnimRevision = actor.animRevision;
          rt.controller.setState(actor.animState, {
            variant: actor.attackVariant,
            duration: actor.stateDuration,
            hitColor: actor.hitFlashColor,
            returnTo: actor.behavior === 'pylon_patrol' ? 'move' : 'idle',
            forceRestart: true,
          });
        }
        rt.controller.update(stepDt, elapsed, reducedMotion);

        if (actor.id === 'citadel_sovereign') {
          const orbitSpeed = reducedMotion ? 0.45 : 1.9;
          const bobAmp = reducedMotion ? 0.02 : 0.08;
          droneGroup.position.set(
            actor.x + Math.cos(elapsed * orbitSpeed) * 0.68,
            actor.y + 1.24 + Math.sin(elapsed * 3.2) * bobAmp,
            actor.z + Math.sin(elapsed * orbitSpeed) * 0.68,
          );
          droneCore.rotation.y += stepDt * 1.8 * motionMult;
          droneRing.rotation.z += stepDt * 1.1 * motionMult;
        }
      }
    };

    runtime.flushNow = () => {
      if (runtime.disposed) return;
      const reducedMotion = prefersReducedMotion();
      flushSimulationVfx();
      syncActorsAndDrone(0.016, reducedMotion);
      vfxManager.update(0.016, reducedMotion);
      syncSelectionRing(elapsed, reducedMotion);
      refreshHud(true);
      renderFrame();
    };

    const handleControlChange = () => {
      if (isSoftwareGl && !runtime.disposed) {
        renderFrame();
      }
    };
    controls.addEventListener('change', handleControlChange);

    const handlePointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      pointerDownPos.x = e.clientX;
      pointerDownPos.y = e.clientY;
      pointerDownPos.active = true;
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (e.button !== 0 || !pointerDownPos.active || runtime.disposed) return;
      pointerDownPos.active = false;
      const dx = e.clientX - pointerDownPos.x;
      const dy = e.clientY - pointerDownPos.y;
      if (!isRaycastClick(dx, dy, 5)) return;

      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);

      const hits = raycaster.intersectObjects(runtime.pickableObjects, true);
      if (hits.length === 0) return;

      let obj: THREE.Object3D | null = hits[0].object;
      let pickedId: string | null = null;
      while (obj) {
        if (typeof obj.userData?.citadelEntityId === 'string') {
          pickedId = obj.userData.citadelEntityId;
          break;
        }
        obj = obj.parent;
      }

      if (pickedId) {
        sim.selectedEntityId = pickedId;
        syncSelectionRing(elapsed, prefersReducedMotion());
        refreshHud(true);
        renderFrame();
      }
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);

    const animate = (now: number) => {
      if (runtime.disposed) return;
      rafId = window.requestAnimationFrame(animate);
      if (
        isSoftwareGl &&
        now - lastRenderEnd < Math.max(36, lastRenderDuration * 1.15)
      ) {
        return;
      }

      const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += dt;

      const reducedMotion = prefersReducedMotion();
      const motionMult = reducedMotion ? 0.25 : 1;

      astrolabe.rotation.y += dt * 0.28 * motionMult;
      ringMid.rotation.z -= dt * 0.2 * motionMult;
      aetherCrystal.rotation.y += dt * 0.85 * motionMult;
      aetherCrystal.position.y =
        2.65 + Math.sin(elapsed * 2.0) * (reducedMotion ? 0.02 : 0.09);

      stepCitadelSimulation(sim, dt, elapsed);
      flushSimulationVfx();
      syncActorsAndDrone(dt, reducedMotion);

      vfxManager.update(dt, reducedMotion);
      syncSelectionRing(elapsed, reducedMotion);
      refreshHud(false);

      controls.update();
      renderFrame();
    };

    // Render crisp initial frame synchronously and start throttled/live rAF loop
    syncSelectionRing(0, prefersReducedMotion());
    renderFrame();
    rafId = window.requestAnimationFrame(animate);

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry || runtime.disposed) return;
      const nw = Math.max(280, Math.floor(entry.contentRect.width));
      const nh = Math.max(240, Math.floor(entry.contentRect.height));
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh, false);
      renderFrame();
    });
    resizeObserver.observe(container);

    return () => {
      runtime.disposed = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      controls.removeEventListener('change', handleControlChange);
      controls.dispose();

      actorRuntimes.forEach((rt) => {
        rt.rig.dispose();
      });
      actorRuntimes.clear();

      vfxManager.dispose();

      for (let i = 0; i < runtime.pylonGeometries.length; i++) {
        runtime.pylonGeometries[i].dispose();
      }
      for (let i = 0; i < runtime.pylonMaterials.length; i++) {
        runtime.pylonMaterials[i].dispose();
      }

      const disposedGeos = new Set<THREE.BufferGeometry>();
      const disposedMats = new Set<THREE.Material>();
      const disposedTex = new Set<THREE.Texture>();

      scene.traverse((obj) => {
        if (
          obj instanceof THREE.Mesh ||
          obj instanceof THREE.Points ||
          obj instanceof THREE.Line ||
          obj instanceof THREE.Sprite
        ) {
          if (obj.geometry) disposedGeos.add(obj.geometry);
          const mat = obj.material;
          if (Array.isArray(mat)) {
            mat.forEach((m) => disposedMats.add(m));
          } else if (mat) {
            disposedMats.add(mat);
          }
        }
      });

      disposedMats.forEach((mat) => {
        const anyMat = mat as THREE.MeshStandardMaterial;
        if (anyMat.map) disposedTex.add(anyMat.map);
        if (anyMat.emissiveMap) disposedTex.add(anyMat.emissiveMap);
        if (anyMat.alphaMap) disposedTex.add(anyMat.alphaMap);
        mat.dispose();
      });
      disposedTex.forEach((tex) => tex.dispose());
      disposedGeos.forEach((geo) => geo.dispose());

      stoneTex.dispose();
      shadowTex.dispose();
      envTarget?.dispose();
      pmrem?.dispose();
      renderer.dispose();
      container.innerHTML = '';

      runtimeRef.current = null;
      droneGroupRef.current = null;
    };
  }, []);

  // Targeted sync effect: updates campaign-driven visuals & hostile roster without rebuilding WebGLRenderer
  useEffect(() => {
    const runtime = runtimeRef.current;
    const droneGroup = droneGroupRef.current;
    if (!runtime || runtime.disposed || !droneGroup) return;

    const latestCampaign = campaignRef.current;
    runtime.aetherPoint.intensity = 1.8 + (aetherCharge / 100) * 1.4;
    runtime.aetherMat.emissiveIntensity = 0.95 + (dominance / 100) * 0.75;

    let pickablesNeedRebuild = false;

    if (runtime.lastNationKey !== nationKey) {
      runtime.lastNationKey = nationKey;
      rebuildPylonMeshes(runtime, latestCampaign);
      pickablesNeedRebuild = true;
    }

    if (runtime.lastCompanionId !== companionId) {
      runtime.lastCompanionId = companionId;
      const droneHex = companionToColorHex(companionId);
      runtime.droneCoreMat.color.setHex(droneHex);
      runtime.droneCoreMat.emissive.setHex(droneHex);
      runtime.droneRingMat.color.setHex(droneHex);
    }

    const hostilesChanged = syncCitadelSimulationWithCampaign(
      runtime.sim,
      latestCampaign,
    );

    if (
      runtime.lastVisualTheme !== visualTheme ||
      runtime.lastGender !== gender
    ) {
      runtime.lastVisualTheme = visualTheme;
      runtime.lastGender = gender;
      const sovActor = runtime.sim.actors.find(
        (a) => a.id === 'citadel_sovereign',
      );
      const oldSovRt = runtime.actorRuntimes.get('citadel_sovereign');
      if (oldSovRt) {
        runtime.actorsGroup.remove(oldSovRt.rig.root);
        oldSovRt.rig.dispose();
        runtime.actorRuntimes.delete('citadel_sovereign');
      }
      if (sovActor) {
        const nextRt = createActorRuntime(
          sovActor,
          runtime.sim,
          runtime.isSoftwareGl,
        );
        runtime.actorRuntimes.set(sovActor.id, nextRt);
        runtime.actorsGroup.add(nextRt.rig.root);
        pickablesNeedRebuild = true;
      }
    }

    if (hostilesChanged) {
      const simActorIds = new Set(runtime.sim.actors.map((a) => a.id));
      runtime.actorRuntimes.forEach((rt, id) => {
        if (!simActorIds.has(id)) {
          runtime.actorsGroup.remove(rt.rig.root);
          rt.rig.dispose();
          runtime.actorRuntimes.delete(id);
        }
      });
      for (let i = 0; i < runtime.sim.actors.length; i++) {
        const actor = runtime.sim.actors[i];
        if (!runtime.actorRuntimes.has(actor.id)) {
          const nextRt = createActorRuntime(
            actor,
            runtime.sim,
            runtime.isSoftwareGl,
          );
          runtime.actorRuntimes.set(actor.id, nextRt);
          runtime.actorsGroup.add(nextRt.rig.root);
        }
      }
      pickablesNeedRebuild = true;
    }

    if (pickablesNeedRebuild) {
      rebuildPickableList(runtime, droneGroup);
    }

    runtime.refreshHud(true);
    runtime.renderFrame();
  }, [nationKey, dominance, aetherCharge, visualTheme, gender, companionId]);

  const applyCameraPreset = (preset: 'overview' | 'spire' | 'sanctuary') => {
    setCameraPreset(preset);
    const runtime = runtimeRef.current;
    if (!runtime || runtime.disposed) return;
    const { camera, controls } = runtime;
    if (preset === 'overview') {
      camera.position.set(7.4, 5.4, 8.2);
      controls.target.set(0, 1.8, 0);
    } else if (preset === 'spire') {
      camera.position.set(4.4, 4.2, 4.8);
      controls.target.set(0, 2.7, 0);
    } else {
      camera.position.set(0.2, 10.6, 5.4);
      controls.target.set(0, 0.8, 0);
    }
    controls.update();
    runtime.renderFrame();
  };

  const handleSovereignStrike = () => {
    const runtime = runtimeRef.current;
    if (!runtime || runtime.disposed) return;
    triggerSovereignStrike(runtime.sim);
    runtime.flushNow();
  };

  const handleToggleSkirmish = () => {
    const runtime = runtimeRef.current;
    if (!runtime || runtime.disposed) return;
    toggleSkirmish(runtime.sim);
    runtime.refreshHud(true);
  };

  const handleReset = () => {
    const runtime = runtimeRef.current;
    if (!runtime || runtime.disposed) return;
    resetCitadelSimulation(runtime.sim);
    runtime.vfxGeneration += 1;
    let drainSteps = 0;
    while (runtime.vfxManager.getActiveCount() > 0 && drainSteps < 640) {
      runtime.vfxManager.update(0.05, true);
      drainSteps += 1;
    }
    for (let i = 0; i < runtime.sim.actors.length; i++) {
      const actor = runtime.sim.actors[i];
      const rt = runtime.actorRuntimes.get(actor.id);
      if (!rt) continue;
      rt.rig.root.position.set(actor.x, actor.y, actor.z);
      rt.rig.root.rotation.y = actor.facingYaw;
      rt.controller.reset();
      if (actor.animState !== 'idle') {
        rt.controller.setState(actor.animState);
      }
      rt.lastAnimState = actor.animState;
      rt.lastAnimRevision = actor.animRevision;
    }
    runtime.syncSelectionRingNow();
    runtime.refreshHud(true);
    runtime.renderFrame();
  };

  const handleSelectActor = (actorId: string) => {
    const runtime = runtimeRef.current;
    if (!runtime || runtime.disposed) return;
    runtime.sim.selectedEntityId = actorId;
    runtime.syncSelectionRingNow();
    runtime.refreshHud(true);
    runtime.renderFrame();
  };

  if (webglError) {
    return (
      <div className="gothic-surface rounded p-5 text-xs text-[#C6BAA6]">
        {webglError}
      </div>
    );
  }

  return (
    <div className="gothic-panel rounded-md overflow-hidden">
      <div className="px-4 py-3 border-b border-[#3B322B] flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-sm uppercase tracking-wider text-[#F5DBA0]">
            3D Atlantis Citadel & Autonomous Data-Sanctuary Astrolabe
          </h3>
          <p className="text-xs text-[#A39887]">
            Drag to orbit, scroll to zoom, click any Sovereign, Sentinel, Archivist, Infiltrator, or Pylon to inspect.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              ['overview', 'Imperial Overview'],
              ['spire', 'Aether Spire'],
              ['sanctuary', 'Planetary Ring'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              data-testid={`citadel-preset-${id}`}
              onClick={() => applyCameraPreset(id)}
              className={`px-2.5 py-1 rounded text-[11px] font-display uppercase tracking-wider border transition-colors ${
                cameraPreset === id
                  ? 'bg-[#2A2218] border-[#D4A44A] text-[#F5DBA0]'
                  : 'bg-[#15131A] border-[#342C26] text-[#A39887] hover:border-[#6B573C]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="relative w-full h-[320px] md:h-[360px] bg-[#0D0B11]">
        <div
          ref={containerRef}
          data-testid="citadel-canvas-container"
          aria-label="Interactive 3D Atlantis Imperium Citadel Diorama"
          className="w-full h-full"
        />
        <CinematicOverlay intensity={0.5} />

        <div
          data-testid="citadel-selected-hud"
          className="pointer-events-none absolute top-2.5 left-2.5 max-w-[240px] rounded border border-[#4A3E33]/85 bg-[#0F0D14]/85 px-2.5 py-1.5 backdrop-blur-sm shadow-lg"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="truncate font-display text-[11px] font-bold tracking-wide text-[#F5DBA0]">
              {hud.name}
            </span>
            <span
              className={`shrink-0 rounded px-1.5 py-0.5 font-mono-num text-[9px] font-bold uppercase tracking-wider ${
                hud.stateBadge === 'ATTACK'
                  ? 'bg-[#D4A44A]/25 text-[#F5DBA0] border border-[#D4A44A]/60'
                  : hud.stateBadge === 'HIT'
                    ? 'bg-[#C93B3B]/30 text-[#FF9080] border border-[#C93B3B]/60'
                    : hud.stateBadge === 'DEFEAT'
                      ? 'bg-[#47454F]/40 text-[#C6BAA6] border border-[#7B7585]/50'
                      : hud.stateBadge === 'MOVE'
                        ? 'bg-[#45C4A8]/20 text-[#7CE0C9] border border-[#45C4A8]/50'
                        : 'bg-[#1D1A24] text-[#C6BAA6] border border-[#3B322B]'
              }`}
            >
              {hud.stateBadge}
            </span>
          </div>
          <div className="mt-0.5 flex items-center justify-between gap-2 text-[10px] font-mono-num text-[#A39887]">
            <span className="truncate">{hud.role}</span>
            <span className="shrink-0 text-[#EAE1D0]">{hud.metricText}</span>
          </div>
        </div>
      </div>

      <div className="px-4 py-2 bg-[#14111A] border-t border-[#3B322B] flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            data-testid="citadel-action-strike"
            onClick={handleSovereignStrike}
            className="px-2.5 py-1 rounded text-[11px] font-display uppercase tracking-wider border border-[#D4A44A] bg-[#2D2216] text-[#F5DBA0] hover:bg-[#3B2C1B] transition-colors"
          >
            Sovereign Strike
          </button>
          <button
            type="button"
            data-testid="citadel-action-skirmish"
            onClick={handleToggleSkirmish}
            className={`px-2.5 py-1 rounded text-[11px] font-display uppercase tracking-wider border transition-colors ${
              hud.skirmishActive
                ? 'border-[#45C4A8] bg-[#142926] text-[#7CE0C9] hover:bg-[#193531]'
                : 'border-[#4A3E33] bg-[#18151F] text-[#A39887] hover:border-[#6B573C]'
            }`}
          >
            Defense Skirmish: {hud.skirmishActive ? 'On' : 'Paused'}
          </button>
          <button
            type="button"
            data-testid="citadel-action-reset"
            onClick={handleReset}
            className="px-2 py-1 rounded text-[11px] font-display uppercase tracking-wider border border-[#3B322B] bg-[#15131A] text-[#A39887] hover:border-[#6B573C] hover:text-[#EAE1D0] transition-colors"
          >
            Reset
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1">
          {(
            [
              ['sovereign', 'citadel_sovereign', 'Sovereign'],
              ['sentinel', 'citadel_sentinel_vanguard', 'Sentinel'],
              ['archivist', 'citadel_archivist', 'Archivist'],
              ['infiltrator', 'citadel_infiltrator_0', 'Infiltrator'],
            ] as const
          ).map(([key, actorId, label]) => (
            <button
              key={key}
              type="button"
              data-testid={`citadel-select-${key}`}
              onClick={() => handleSelectActor(actorId)}
              className={`px-2 py-0.5 rounded text-[10px] font-mono-num uppercase tracking-wider border transition-colors ${
                hud.selectedId === actorId
                  ? 'border-[#D4A44A] bg-[#261E16] text-[#F5DBA0]'
                  : 'border-[#2E2722] bg-[#121016] text-[#8E8476] hover:border-[#574838] hover:text-[#C6BAA6]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="px-4 py-2.5 bg-[#121016] border-t border-[#3B322B] flex flex-wrap items-center justify-between gap-3 text-[11px] font-mono-num text-[#A39887]">
        <div className="flex items-center gap-4">
          <span>
            <span className="inline-block w-2 h-2 rounded-full bg-[#D4A44A] mr-1.5" />
            Imperial Domain (
            {campaign.nations.filter((n) => n.stance === 'subjugated').length})
          </span>
          <span>
            <span className="inline-block w-2 h-2 rounded-full bg-[#45C4A8] mr-1.5" />
            Allied ({campaign.nations.filter((n) => n.stance === 'allied').length})
          </span>
          <span>
            <span className="inline-block w-2 h-2 rounded-full bg-[#C93B3B] mr-1.5" />
            Hostile (
            {campaign.nations.filter((n) => n.stance === 'hostile').length})
          </span>
        </div>
        <span className="text-[#66CCB5]">
          Sanctuary Aether Charge: {aetherCharge}% (
          {campaign.resources.aetherCores} Cores ·{' '}
          {campaign.resources.promethium} Promethium)
        </span>
      </div>
    </div>
  );
};
