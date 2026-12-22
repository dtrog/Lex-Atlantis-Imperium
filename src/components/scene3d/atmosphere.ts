/**
 * Cinematic atmosphere helpers shared by the 3D set pieces. These add the
 * "reality" cues that make a Three.js scene feel immersive: physically-styled
 * tone mapping, soft contact shadows, drifting dust motes, and a shared PBR
 * material palette.
 */
import * as THREE from 'three';

export interface CinematicRendererOptions {
  exposure?: number;
  pixelRatioCap?: number;
  /** Enable PCF soft shadow maps (default true). Disable on software rasterizers. */
  shadows?: boolean;
}

const SOFTWARE_WEBGL_RE = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i;

let softwareGlCache: boolean | null = null;

/** Probe the real WebGL renderer string once and cache the result. */
export function detectSoftwareWebGL(): boolean {
  if (softwareGlCache !== null) return softwareGlCache;
  let result = false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) {
      result = true;
    } else {
      const baseRenderer = String(gl.getParameter(gl.RENDERER) || '');
      if (SOFTWARE_WEBGL_RE.test(baseRenderer)) {
        result = true;
      } else {
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const renderer = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '') : '';
        result = SOFTWARE_WEBGL_RE.test(renderer);
      }
    }
  } catch {
    result = true;
  }
  softwareGlCache = result;
  return result;
}

/** Configure a WebGL renderer for a cinematic, shadowed look. */
export function configureCinematicRenderer(
  renderer: THREE.WebGLRenderer,
  opts: CinematicRendererOptions = {}
): void {
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, opts.pixelRatioCap ?? 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = opts.exposure ?? 1.12;
  renderer.shadowMap.enabled = opts.shadows ?? true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
}

/**
 * Return the shared stage renderer only if it is still usable. A lost WebGL
 * context must be released before a replacement is created: dropping the JS
 * reference alone leaves the dead context and its GPU objects alive for the
 * rest of the page, which is how back-to-back rite chambers used to wedge the
 * GPU process. Returns `null` when the caller must create a fresh renderer.
 */
export function retireLostCinematicRenderer(
  renderer: THREE.WebGLRenderer | null
): THREE.WebGLRenderer | null {
  if (!renderer) return null;
  if (!renderer.getContext().isContextLost()) return renderer;
  renderer.dispose();
  renderer.forceContextLoss();
  return null;
}

/** Make a directional/spot light cast soft shadows with sane bounds. */
export function shadowizeLight(
  light: THREE.DirectionalLight | THREE.SpotLight,
  opts: { size?: number; bias?: number } = {}
): void {
  light.castShadow = true;
  const mapSize = opts.size ?? 1024;
  light.shadow.mapSize.set(mapSize, mapSize);
  light.shadow.bias = opts.bias ?? -0.0004;
  light.shadow.normalBias = 0.022;
  if ((light as THREE.DirectionalLight).shadow.camera) {
    const cam = light.shadow.camera as THREE.OrthographicCamera;
    const extent = (opts.size ?? 1024) / 64;
    if ('left' in cam) {
      cam.left = -extent;
      cam.right = extent;
      cam.top = extent;
      cam.bottom = -extent;
      cam.near = 0.5;
      cam.far = 60;
      cam.updateProjectionMatrix();
    }
  }
}

/** Flag every mesh under a rig root to cast and receive contact shadows. */
export function enableRigShadows(rigRoot: THREE.Object3D): void {
  rigRoot.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if ((mesh as unknown as { isMesh?: boolean }).isMesh) {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    }
  });
}

/** Make a ground/floor mesh receive shadows. */
export function enableFloorShadows(mesh: THREE.Mesh): void {
  mesh.receiveShadow = true;
}

export interface DustMotesOptions {
  count?: number;
  color?: number;
  spread?: number;
  height?: number;
  size?: number;
  opacity?: number;
}

export interface DustMotesHandle {
  update: (dt: number, elapsed: number) => void;
  dispose: () => void;
}

/** Add slow-drifting dust motes for depth and atmosphere. */
export function addDustMotes(scene: THREE.Object3D, opts: DustMotesOptions = {}): DustMotesHandle {
  const count = opts.count ?? 420;
  const spread = opts.spread ?? 18;
  const height = opts.height ?? 7;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) {
    positions[i * 3] = (Math.random() - 0.5) * spread;
    positions[i * 3 + 1] = Math.random() * height;
    positions[i * 3 + 2] = (Math.random() - 0.5) * spread;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({
    color: opts.color ?? 0xd8c8a0,
    size: opts.size ?? 0.05,
    transparent: true,
    opacity: opts.opacity ?? 0.45,
    sizeAttenuation: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(geometry, material);
  scene.add(points);

  return {
    update(dt: number, elapsed: number) {
      const arr = geometry.attributes.position.array as Float32Array;
      for (let i = 0; i < count; i += 1) {
        arr[i * 3 + 1] += dt * (0.04 + (i % 7) * 0.008);
        arr[i * 3] += Math.sin(elapsed * 0.25 + i * 0.7) * dt * 0.03;
        if (arr[i * 3 + 1] > height) arr[i * 3 + 1] = 0;
      }
      geometry.attributes.position.needsUpdate = true;
    },
    dispose() {
      scene.remove(points);
      geometry.dispose();
      material.dispose();
    },
  };
}

/** Shared PBR material builders for the set pieces. */
export const ATMOSPHERE_MATERIALS = {
  stone: (color = 0x241f27) => new THREE.MeshStandardMaterial({ color, roughness: 0.94, metalness: 0.03 }),
  wood: (color = 0x3a2a1c) => new THREE.MeshStandardMaterial({ color, roughness: 0.82, metalness: 0.02 }),
  iron: (color = 0x4a4450) => new THREE.MeshStandardMaterial({ color, roughness: 0.38, metalness: 0.88 }),
  ground: (color = 0x1b1720) => new THREE.MeshStandardMaterial({ color, roughness: 1, metalness: 0 }),
} as const;
