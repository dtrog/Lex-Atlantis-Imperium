import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { CampaignState, NationStance } from '../game/types';

interface CitadelScene3DProps {
  campaign: CampaignState;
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

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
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
    // Engraved gothic concentric rings & radial lines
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
    // Subtle dark granite grain
    for (let i = 0; i < 420; i++) {
      const gx = (i * 53) % size;
      const gy = (i * 97) % size;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,235,200,0.04)' : 'rgba(0,0,0,0.16)';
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
      return 0xd4a44a; // Imperial Brass Gold
    case 'allied':
      return 0x45c4a8; // Aether Teal
    case 'hostile':
      return 0xc93b3b; // War Crimson
    default:
      return 0x7b7585; // Unaligned Slate
  }
}

export const CitadelScene3D: React.FC<CitadelScene3DProps> = ({ campaign }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [cameraPreset, setCameraPreset] = useState<'overview' | 'spire' | 'sanctuary'>('overview');

  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const renderOnceRef = useRef<(() => void) | null>(null);

  // Extract lightweight primitives so we only rebuild when stances/dominance/sanctuary power change
  const nationKey = campaign.nations.map((n) => `${n.id}:${n.stance}:${n.regulatoryGrip}`).join('|');
  const dominance = campaign.dominance;
  const aetherCharge = Math.min(100, (campaign.resources.aetherCores + campaign.resources.promethium) * 12);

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

    const width = Math.max(320, container.clientWidth || 640);
    const height = Math.max(260, container.clientHeight || 360);

    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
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

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.55;

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 80);
    camera.position.set(7.4, 5.4, 8.2);
    cameraRef.current = camera;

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
    controlsRef.current = controls;

    // Three-point dark gothic architectural lighting
    const hemi = new THREE.HemisphereLight(0x88b4c9, 0x261d17, 0.85);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffe1b0, 2.2);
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

    const aetherPoint = new THREE.PointLight(0x52e0c4, 1.8 + (aetherCharge / 100) * 1.4, 10, 1.8);
    aetherPoint.position.set(0, 2.4, 0);
    scene.add(aetherPoint);

    // Shared PBR materials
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
      emissiveIntensity: 0.95 + (dominance / 100) * 0.75,
      roughness: 0.18,
      metalness: 0.2,
    });

    // Ground floor + soft contact shadow
    const floorMesh = new THREE.Mesh(new THREE.CylinderGeometry(8.8, 9.4, 0.24, 32), basaltMat);
    floorMesh.position.y = -0.12;
    floorMesh.receiveShadow = !isSoftwareGl;
    scene.add(floorMesh);

    const contactPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(8.2, 8.2),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
    );
    contactPlane.rotation.x = -Math.PI / 2;
    contactPlane.position.y = 0.01;
    scene.add(contactPlane);

    // Composite Group 1: Atlantis Imperium Citadel (10+ composed architectural parts, grounded at y=0)
    const citadel = new THREE.Group();

    const lowerPlinth = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.6, 0.36, 8), carvedFloorMat);
    lowerPlinth.position.y = 0.18;
    lowerPlinth.castShadow = !isSoftwareGl;
    lowerPlinth.receiveShadow = !isSoftwareGl;
    citadel.add(lowerPlinth);

    const brassTrimLower = new THREE.Mesh(new THREE.TorusGeometry(3.26, 0.055, 8, 8), brassMat);
    brassTrimLower.rotation.x = Math.PI / 2;
    brassTrimLower.rotation.z = Math.PI / 8;
    brassTrimLower.position.y = 0.36;
    citadel.add(brassTrimLower);

    const upperPlinth = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.45, 0.45, 8), basaltMat);
    upperPlinth.position.y = 0.58;
    upperPlinth.castShadow = !isSoftwareGl;
    upperPlinth.receiveShadow = !isSoftwareGl;
    citadel.add(upperPlinth);

    // Central Gothic Keep & Data-Sanctuary Spire
    const keepBody = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 1.18, 1.95, 8), basaltMat);
    keepBody.position.y = 1.78;
    keepBody.castShadow = !isSoftwareGl;
    citadel.add(keepBody);

    const spireCrown = new THREE.Mesh(new THREE.ConeGeometry(1.02, 1.45, 8), darkBronzeMat);
    spireCrown.position.y = 3.48;
    spireCrown.castShadow = !isSoftwareGl;
    citadel.add(spireCrown);

    const finialRod = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.08, 0.85, 8), brassMat);
    finialRod.position.y = 4.42;
    citadel.add(finialRod);

    // 4 Gothic Flying Buttresses around the Keep
    for (let i = 0; i < 4; i++) {
      const angle = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const buttress = new THREE.Group();
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.85, 0.32), basaltMat);
      pillar.position.set(1.62, 1.25, 0);
      pillar.castShadow = !isSoftwareGl;
      buttress.add(pillar);

      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.52, 4), brassMat);
      cap.position.set(1.62, 2.42, 0);
      cap.rotation.y = Math.PI / 4;
      buttress.add(cap);

      const archBeam = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.16, 0.18), darkBronzeMat);
      archBeam.position.set(1.24, 1.95, 0);
      archBeam.rotation.z = -0.45;
      buttress.add(archBeam);

      buttress.rotation.y = angle;
      citadel.add(buttress);
    }

    // Autonomous Data-Sanctuary Aether Core Crystal (glowing heart inside the astrolabe)
    const aetherCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), aetherMat);
    aetherCrystal.position.y = 2.65;
    citadel.add(aetherCrystal);

    // Composite Group 2: Gilded Rotating Astrolabe Rings + Cyberpunk Holographic Data-Ring
    const astrolabe = new THREE.Group();
    astrolabe.position.y = 2.65;

    const ringOuter = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.045, 10, 48), brassMat);
    ringOuter.rotation.x = Math.PI * 0.34;
    astrolabe.add(ringOuter);

    const ringMid = new THREE.Mesh(new THREE.TorusGeometry(1.92, 0.038, 10, 40), darkBronzeMat);
    ringMid.rotation.y = Math.PI * 0.25;
    ringMid.rotation.x = -Math.PI * 0.28;
    astrolabe.add(ringMid);

    const ringInner = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.03, 8, 32), brassMat);
    ringInner.rotation.z = Math.PI * 0.42;
    astrolabe.add(ringInner);

    const holoCyberRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.85, 0.022, 8, 64),
      new THREE.MeshStandardMaterial({
        color: 0x3ee8d2,
        emissive: 0x22ccb8,
        emissiveIntensity: 1.5,
        roughness: 0.15,
        metalness: 0.2,
      })
    );
    holoCyberRing.rotation.x = Math.PI / 2;
    holoCyberRing.position.y = -1.65;
    astrolabe.add(holoCyberRing);

    citadel.add(astrolabe);
    scene.add(citadel);

    // Composite Group 3: 6 Orbital Nation Obelisk Beacons representing live World War Table stances
    const beaconsGroup = new THREE.Group();
    const orbitRadius = 4.65;
    campaign.nations.forEach((nation, idx) => {
      const angle = (idx / Math.max(1, campaign.nations.length)) * Math.PI * 2;
      const pylon = new THREE.Group();

      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.46, 0.28, 6), basaltMat);
      ped.position.y = 0.14;
      pylon.add(ped);

      const heightScale = 0.7 + (100 - nation.regulatoryGrip) / 140;
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, heightScale, 6), darkBronzeMat);
      shaft.position.y = 0.28 + heightScale / 2;
      shaft.castShadow = !isSoftwareGl;
      pylon.add(shaft);

      const beaconColor = stanceToColor(nation.stance);
      const gemMat = new THREE.MeshStandardMaterial({
        color: beaconColor,
        emissive: beaconColor,
        emissiveIntensity: nation.stance === 'subjugated' ? 1.35 : 0.85,
        roughness: 0.2,
        metalness: 0.3,
      });
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), gemMat);
      gem.position.y = 0.28 + heightScale + 0.28;
      pylon.add(gem);

      pylon.position.set(Math.cos(angle) * orbitRadius, 0, Math.sin(angle) * orbitRadius);
      beaconsGroup.add(pylon);
    });
    scene.add(beaconsGroup);

    // Subtle brass compass ring around the nation beacons
    const outerCompass = new THREE.Mesh(new THREE.TorusGeometry(orbitRadius, 0.032, 8, 64), darkBronzeMat);
    outerCompass.rotation.x = Math.PI / 2;
    outerCompass.position.y = 0.06;
    scene.add(outerCompass);

    // On-demand rendering for software WebGL, smooth capped rAF for hardware GPUs
    let rafId = 0;
    let disposed = false;

    const renderFrame = () => {
      if (disposed) return;
      renderer.render(scene, camera);
    };
    renderOnceRef.current = renderFrame;

    const handleControlChange = () => {
      if (isSoftwareGl) {
        renderFrame();
      }
    };
    controls.addEventListener('change', handleControlChange);

    if (isSoftwareGl) {
      // Static crisp initial frame + render on orbit/preset changes so software WebGL never stalls
      renderFrame();
    } else {
      let lastTime = performance.now();
      const animate = (now: number) => {
        if (disposed) return;
        rafId = window.requestAnimationFrame(animate);
        const dt = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;
        astrolabe.rotation.y += dt * 0.28;
        ringMid.rotation.z -= dt * 0.2;
        aetherCrystal.rotation.y += dt * 0.85;
        aetherCrystal.position.y = 2.65 + Math.sin(now * 0.002) * 0.09;
        controls.update();
        renderer.render(scene, camera);
      };
      rafId = window.requestAnimationFrame(animate);
    }

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry || disposed) return;
      const nw = Math.max(280, Math.floor(entry.contentRect.width));
      const nh = Math.max(240, Math.floor(entry.contentRect.height));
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
      controls.removeEventListener('change', handleControlChange);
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
      stoneTex.dispose();
      shadowTex.dispose();
      envTarget.dispose();
      pmrem.dispose();
      renderer.dispose();
      controlsRef.current = null;
      cameraRef.current = null;
      renderOnceRef.current = null;
    };
  }, [nationKey, dominance, aetherCharge, campaign.nations]);

  const applyCameraPreset = (preset: 'overview' | 'spire' | 'sanctuary') => {
    setCameraPreset(preset);
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    if (preset === 'overview') {
      cam.position.set(7.4, 5.4, 8.2);
      ctrl.target.set(0, 1.8, 0);
    } else if (preset === 'spire') {
      cam.position.set(4.4, 4.2, 4.8);
      ctrl.target.set(0, 2.7, 0);
    } else {
      cam.position.set(0.2, 10.6, 5.4);
      ctrl.target.set(0, 0.8, 0);
    }
    ctrl.update();
    renderOnceRef.current?.();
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
            Drag to orbit, scroll to zoom. Six orbital pylons mirror live diplomatic stances across the War Table.
          </p>
        </div>
        <div className="flex items-center gap-1.5">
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

      <div
        ref={containerRef}
        aria-label="Interactive 3D Atlantis Imperium Citadel Diorama"
        className="w-full h-[320px] md:h-[360px] bg-[#0D0B11] relative"
      />

      <div className="px-4 py-2.5 bg-[#121016] border-t border-[#3B322B] flex flex-wrap items-center justify-between gap-3 text-[11px] font-mono-num text-[#A39887]">
        <div className="flex items-center gap-4">
          <span>
            <span className="inline-block w-2 h-2 rounded-full bg-[#D4A44A] mr-1.5" />
            Imperial Domain ({campaign.nations.filter((n) => n.stance === 'subjugated').length})
          </span>
          <span>
            <span className="inline-block w-2 h-2 rounded-full bg-[#45C4A8] mr-1.5" />
            Allied ({campaign.nations.filter((n) => n.stance === 'allied').length})
          </span>
          <span>
            <span className="inline-block w-2 h-2 rounded-full bg-[#C93B3B] mr-1.5" />
            Hostile ({campaign.nations.filter((n) => n.stance === 'hostile').length})
          </span>
        </div>
        <span className="text-[#66CCB5]">
          Sanctuary Aether Charge: {aetherCharge}% ({campaign.resources.aetherCores} Cores · {campaign.resources.promethium} Promethium)
        </span>
      </div>
    </div>
  );
};
