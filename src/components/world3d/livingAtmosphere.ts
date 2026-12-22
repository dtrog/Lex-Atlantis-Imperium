/**
 * Living Atmosphere — the GIMP-polished artwork layer for the walkable city.
 *
 * Three original images (eclipse sky, tidal caustics, Aquila broadcast) are
 * loaded lazily. Until one arrives the original world renders unchanged; if
 * a request fails its prefixed fallback marker is set and no exception escapes.
 */
import * as THREE from 'three';

export const LIVING_ATMOSPHERE_TEXTURES = {
  sky: {
    url: '/textures/living-atmosphere/aether-eclipse-sky.jpg',
    attr: 'data-atmosphere-sky-loaded',
    fallbackAttr: 'data-atmosphere-sky-fallback',
  },
  water: {
    url: '/textures/living-atmosphere/tidal-caustics.jpg',
    attr: 'data-atmosphere-water-loaded',
    fallbackAttr: 'data-atmosphere-water-fallback',
  },
  aquila: {
    url: '/textures/living-atmosphere/aquila-hologram.png',
    attr: 'data-atmosphere-aquila-loaded',
    fallbackAttr: 'data-atmosphere-aquila-fallback',
  },
} as const;

type AtmosphereAsset = keyof typeof LIVING_ATMOSPHERE_TEXTURES;

interface LivingAtmosphereOptions {
  ocean: THREE.Mesh;
  container: HTMLElement;
  isSoftwareGl: boolean;
  maxAnisotropy?: number;
  /** Invoked after an async texture arrives so manual renderers can repaint. */
  onChange?: () => void;
}

export interface LivingAtmosphereHandle {
  update: (dt: number, camera: THREE.Camera, reducedMotion: boolean) => void;
  dispose: () => void;
}

const HOLOGRAM_POSITION: [number, number, number] = [2.05, 4.7, -4.05];
const ARENA_CENTER: [number, number] = [10.2, 6.2];

/** World-space top of the original ocean cylinder; waves replace its flat cap. */
export const OCEAN_WAVE_LEVEL = -0.3;
export const OCEAN_MAX_WAVE = 0.07;

/**
 * Low, long Atlantic swell plus a faster cross-chop. Pure so tests can pin
 * the envelope. Peak displacement is 0.07 m; city-scale silhouettes stay put.
 */
export function livingOceanHeight(x: number, z: number, t: number): number {
  return (
    Math.sin(x * 0.31 + z * 0.13 + t * 0.55) * 0.036 +
    Math.sin(x * 0.17 - z * 0.37 + t * 0.42 + 1.7) * 0.024 +
    Math.sin(x * 0.66 + z * 0.58 + t * 0.92 + 0.5) * 0.010
  );
}

/**
 * Annulus with radial UVs. A normal THREE.RingGeometry maps UVs in XY, so a
 * texture cannot travel around the shoreline; this strip makes u run around
 * the circumference and v across a narrow foam band.
 */
export function buildShoreFoamGeometry(
  innerRadius: number,
  outerRadius: number,
  segments = 128,
  tiles = 6,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  for (let i = 0; i <= segments; i += 1) {
    const a = (i / segments) * Math.PI * 2;
    const c = Math.cos(a);
    const s = Math.sin(a);
    positions.push(c * innerRadius, 0, s * innerRadius);
    positions.push(c * outerRadius, 0, s * outerRadius);
    uvs.push((i / segments) * tiles, 0, (i / segments) * tiles, 1);
    if (i < segments) {
      const p = i * 2;
      indices.push(p, p + 1, p + 2, p + 1, p + 3, p + 2);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

/** Tiny deterministic generator keeps screenshots stable across reloads. */
function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = Math.imul(state, 1664525) + 1013904223;
    return (state >>> 0) / 4294967296;
  };
}

function makeGlowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 31);
    gradient.addColorStop(0, 'rgba(255,255,255,1)');
    gradient.addColorStop(0.16, 'rgba(255,255,255,0.96)');
    gradient.addColorStop(0.5, 'rgba(255,255,255,0.34)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 64, 64);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

interface MoteField {
  points: THREE.Points;
  base: Float32Array;
  phases: Float32Array;
  colors: Float32Array;
  colorAttribute: THREE.BufferAttribute;
  phaseColors: Float32Array;
  kind: 'aether' | 'embers';
}

function createMoteField(
  kind: 'aether' | 'embers',
  count: number,
  glowTexture: THREE.Texture,
  isSoftwareGl: boolean,
): MoteField {
  const random = seededRandom(kind === 'aether' ? 0xa17e42 : 0xe3be25);
  const base = new Float32Array(count * 3);
  const phases = new Float32Array(count);
  const colors = new Float32Array(count * 4);
  const phaseColors = new Float32Array(count);
  const cyan = new THREE.Color(0x5be9d6);
  const gold = new THREE.Color(0xf0bd67);
  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    phases[i] = random() * Math.PI * 2;
    if (kind === 'aether') {
      const angle = random() * Math.PI * 2;
      const radius = 3.2 + Math.sqrt(random()) * 13.8;
      base[i3] = Math.cos(angle) * radius;
      base[i3 + 1] = 0.75 + random() * 7.4;
      base[i3 + 2] = Math.sin(angle) * radius - 0.8;
    } else {
      const angle = random() * Math.PI * 2;
      const radius = 0.45 + Math.sqrt(random()) * 4.4;
      base[i3] = ARENA_CENTER[0] + Math.cos(angle) * radius;
      base[i3 + 1] = 0.55 + random() * 1.8;
      base[i3 + 2] = ARENA_CENTER[1] + Math.sin(angle) * radius;
    }
    const useGold = kind === 'embers' || random() < 0.23;
    const c = useGold ? gold : cyan;
    const i4 = i * 4;
    colors[i4] = c.r;
    colors[i4 + 1] = c.g;
    colors[i4 + 2] = c.b;
    colors[i4 + 3] = 0.5;
    phaseColors[i] = random() * Math.PI * 2;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(base.slice(), 3));
  const colorAttribute = new THREE.BufferAttribute(colors, 4);
  geometry.setAttribute('color', colorAttribute);
  const material = new THREE.PointsMaterial({
    size: kind === 'aether' ? (isSoftwareGl ? 0.12 : 0.19) : isSoftwareGl ? 0.085 : 0.125,
    map: glowTexture,
    color: 0xffffff,
    vertexColors: true,
    transparent: true,
    opacity: kind === 'aether' ? 0.72 : 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: true,
    sizeAttenuation: true,
    toneMapped: false,
  });
  const points = new THREE.Points(geometry, material);
  points.name = kind === 'aether' ? 'living_aether_motes' : 'living_arena_embers';
  points.frustumCulled = false;
  points.renderOrder = 2;
  return { points, base, phases, colors, colorAttribute, phaseColors, kind };
}

function updateMoteField(field: MoteField, t: number): void {
  const positions = field.points.geometry.getAttribute('position') as THREE.BufferAttribute;
  const p = positions.array as Float32Array;
  const { base, phases, colors, phaseColors, kind } = field;
  const count = phases.length;
  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    const phase = phases[i];
    if (kind === 'aether') {
      p[i3] = base[i3] + Math.sin(t * 0.085 + phase * 1.6) * 0.5;
      p[i3 + 1] = base[i3 + 1] + Math.sin(t * 0.23 + phase) * 0.42;
      p[i3 + 2] = base[i3 + 2] + Math.cos(t * 0.073 + phase * 0.8) * 0.5;
      colors[i * 4 + 3] = 0.3 + 0.58 * (0.5 + 0.5 * Math.sin(t * 1.1 + phaseColors[i]));
    } else {
      const cycle = (t * 0.115 + phase / (Math.PI * 2)) % 1;
      p[i3] = base[i3] + Math.sin(t * 0.74 + phase * 3) * 0.48 * cycle;
      p[i3 + 1] = base[i3 + 1] + cycle * 4.8;
      p[i3 + 2] = base[i3 + 2] + Math.cos(t * 0.58 + phase * 2) * 0.42 * cycle;
      colors[i * 4 + 3] = Math.sin(cycle * Math.PI) * (0.66 + 0.28 * Math.sin(t * 3 + phaseColors[i]));
    }
  }
  positions.needsUpdate = true;
  field.colorAttribute.needsUpdate = true;
}

export function createLivingAtmosphere(
  scene: THREE.Scene,
  options: LivingAtmosphereOptions,
): LivingAtmosphereHandle {
  const { ocean, container, isSoftwareGl } = options;
  const maxAnisotropy = Math.max(1, Math.min(4, options.maxAnisotropy ?? 4));
  const disposables = new Set<{ dispose: () => void }>();
  const loader = new THREE.TextureLoader();
  let disposed = false;
  let artTime = 0;
  let holoReveal = 0;
  let holoLoaded = false;
  let waterTexture: THREE.Texture | null = null;
  let waterOverlayTexture: THREE.Texture | null = null;
  let waterMaterial: THREE.MeshStandardMaterial | null = null;
  let overlayMaterial: THREE.MeshBasicMaterial | null = null;
  let skyTexture: THREE.Texture | null = null;
  let aquilaTexture: THREE.Texture | null = null;
  let foamTexture: THREE.Texture | null = null;
  let foamMaterial: THREE.MeshBasicMaterial | null = null;
  const foamRibbons: THREE.Mesh[] = [];

  // ── A living sea surface: subdivided swell above the original flat disc ───
  // The old cylinder cap had a centre fan only (292 vertices), so it could
  // not ripple. Retain it for restore and give the water a 72×72 vertex grid
  // (36×36 in software GL). Normals are recomputed so ripples catch the lights.
  const oldOceanGeometry = ocean.geometry;
  const oldOceanY = ocean.position.y;
  const seaSegments = isSoftwareGl ? 36 : 72;
  const seaGeometry = new THREE.PlaneGeometry(72, 72, seaSegments, seaSegments);
  seaGeometry.rotateX(-Math.PI / 2);
  ocean.geometry = seaGeometry;
  ocean.position.y = OCEAN_WAVE_LEVEL;
  disposables.add(seaGeometry);
  container.setAttribute('data-atmosphere-sea-motion', '1');
  const seaPosition = seaGeometry.getAttribute('position') as THREE.BufferAttribute;
  const seaVertices = seaPosition.array as Float32Array;
  const updateSeaSurface = (t: number) => {
    for (let i = 1; i < seaVertices.length; i += 3) {
      seaVertices[i] = livingOceanHeight(seaVertices[i - 1], seaVertices[i + 1], t);
    }
    seaPosition.needsUpdate = true;
    seaGeometry.computeVertexNormals();
  };
  updateSeaSurface(0);

  const markLoaded = (asset: AtmosphereAsset) => {
    const spec = LIVING_ATMOSPHERE_TEXTURES[asset];
    container.setAttribute(spec.attr, '1');
    container.removeAttribute(spec.fallbackAttr);
  };
  const markFallback = (asset: AtmosphereAsset, cause?: unknown) => {
    const spec = LIVING_ATMOSPHERE_TEXTURES[asset];
    container.setAttribute(spec.fallbackAttr, '1');
    container.removeAttribute(spec.attr);
    console.warn(`[LivingAtmosphere] ${asset} texture unavailable; keeping base atmosphere.`, cause);
  };
  const notify = () => { if (!disposed) options.onChange?.(); };

  // ── Eclipse sky dome ────────────────────────────────────────────────────
  const skyGeometry = new THREE.SphereGeometry(
    96,
    isSoftwareGl ? 24 : 56,
    isSoftwareGl ? 12 : 28,
  );
  const skyMaterial = new THREE.MeshBasicMaterial({
    color: 0x111a2c,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  });
  const skyDome = new THREE.Mesh(skyGeometry, skyMaterial);
  skyDome.name = 'living_eclipse_sky_dome';
  skyDome.rotation.y = Math.PI * 0.5;
  skyDome.renderOrder = -100;
  skyDome.frustumCulled = false;
  scene.add(skyDome);
  disposables.add(skyGeometry);
  disposables.add(skyMaterial);

  loader.load(
    LIVING_ATMOSPHERE_TEXTURES.sky.url,
    (texture) => {
      if (disposed) { texture.dispose(); return; }
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = maxAnisotropy;
      texture.wrapS = THREE.RepeatWrapping;
      texture.wrapT = THREE.ClampToEdgeWrapping;
      skyTexture = texture;
      skyMaterial.map = texture;
      skyMaterial.color.setHex(0xc9d7e2);
      skyMaterial.needsUpdate = true;
      disposables.add(texture);
      markLoaded('sky');
      notify();
    },
    undefined,
    (error) => { if (!disposed) { markFallback('sky', error); notify(); } },
  );

  // ── Tidal caustics: retexture the original ocean and add a drifting veil ─
  const oldOceanMaterial = ocean.material as THREE.MeshStandardMaterial | THREE.MeshBasicMaterial;
  let oceanIsRetextured = false;
  let causticVeil: THREE.Mesh | null = null;

  const applyWater = (texture: THREE.Texture) => {
    waterTexture = texture;
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = maxAnisotropy;
    texture.wrapS = THREE.MirroredRepeatWrapping;
    texture.wrapT = THREE.MirroredRepeatWrapping;
    texture.repeat.set(3, 3);
    texture.offset.set(0.13, 0.07);
    disposables.add(texture);

    if (isSoftwareGl) {
      const basic = new THREE.MeshBasicMaterial({ map: texture, color: 0xa9c4cb, fog: true });
      waterMaterial = null;
      ocean.material = basic;
      disposables.add(basic);
    } else {
      const standard = new THREE.MeshStandardMaterial({
        map: texture,
        color: 0x94b1bc,
        roughness: 0.27,
        metalness: 0.42,
        emissive: 0x66c6c8,
        emissiveMap: texture,
        emissiveIntensity: 0.34,
      });
      waterMaterial = standard;
      ocean.material = standard;
      disposables.add(standard);
    }
    oceanIsRetextured = true;
    oldOceanMaterial.dispose();

    const veilTexture = texture.clone();
    veilTexture.wrapS = THREE.MirroredRepeatWrapping;
    veilTexture.wrapT = THREE.MirroredRepeatWrapping;
    veilTexture.repeat.set(5, 5);
    veilTexture.offset.set(0.31, 0.17);
    veilTexture.center.set(0.5, 0.5);
    veilTexture.rotation = 0.3;
    veilTexture.needsUpdate = true;
    waterOverlayTexture = veilTexture;
    disposables.add(veilTexture);

    const veilGeometry = new THREE.PlaneGeometry(76, 76);
    overlayMaterial = new THREE.MeshBasicMaterial({
      map: veilTexture,
      color: 0x63d9d0,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
      fog: false,
      side: THREE.DoubleSide,
    });
    causticVeil = new THREE.Mesh(veilGeometry, overlayMaterial);
    causticVeil.name = 'living_caustic_veil';
    causticVeil.rotation.x = -Math.PI / 2;
    causticVeil.position.y = OCEAN_WAVE_LEVEL + OCEAN_MAX_WAVE + 0.003;
    causticVeil.renderOrder = 1;
    scene.add(causticVeil);
    disposables.add(veilGeometry);
    disposables.add(overlayMaterial);

    // ── Bioluminescent shoreline foam: three thin pulsing ribbons ──────────
    foamTexture = texture.clone();
    foamTexture.wrapS = THREE.RepeatWrapping;
    foamTexture.wrapT = THREE.ClampToEdgeWrapping;
    foamTexture.offset.set(0.18, 0.27);
    foamTexture.needsUpdate = true;
    disposables.add(foamTexture);
    foamMaterial = new THREE.MeshBasicMaterial({
      map: foamTexture,
      color: 0x8ff3e8,
      transparent: true,
      opacity: 0.3,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: true,
      side: THREE.DoubleSide,
      toneMapped: false,
      fog: false,
    });
    disposables.add(foamMaterial);
    const foamLevel = OCEAN_WAVE_LEVEL + OCEAN_MAX_WAVE + 0.004;
    const foamSpecs = [
      { name: 'main', x: 0, z: 1, inner: 15.64, outer: 16.1 },
      { name: 'civic', x: 0, z: -16.2, inner: 7.66, outer: 8.05 },
      { name: 'asylum', x: 21.5, z: 2.0, inner: 5.0, outer: 5.3 },
    ];
    for (let i = 0; i < foamSpecs.length; i += 1) {
      const spec = foamSpecs[i];
      const ribbonGeo = buildShoreFoamGeometry(
        spec.inner,
        spec.outer,
        isSoftwareGl ? 64 : 128,
        6 + i,
      );
      const ribbon = new THREE.Mesh(ribbonGeo, foamMaterial);
      ribbon.name = `living_shore_foam_${spec.name}`;
      ribbon.position.set(spec.x, foamLevel, spec.z);
      ribbon.renderOrder = 2;
      ribbon.frustumCulled = false;
      foamRibbons.push(ribbon);
      scene.add(ribbon);
      disposables.add(ribbonGeo);
    }
    container.setAttribute('data-atmosphere-foam-ribbons', String(foamRibbons.length));
    markLoaded('water');
    notify();
  };

  loader.load(
    LIVING_ATMOSPHERE_TEXTURES.water.url,
    (texture) => { if (disposed) { texture.dispose(); return; } applyWater(texture); },
    undefined,
    (error) => { if (!disposed) { markFallback('water', error); notify(); } },
  );

  // ── Aquila civic broadcast: an additively blended billboard ──────────────
  const holoGeometry = new THREE.PlaneGeometry(2.05, 2.05);
  const holoMaterial = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    color: 0xffffff,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
    fog: false,
  });
  const holo = new THREE.Mesh(holoGeometry, holoMaterial);
  holo.name = 'living_aquila_broadcast';
  holo.position.set(...HOLOGRAM_POSITION);
  holo.renderOrder = 3;
  holo.visible = false;
  scene.add(holo);
  disposables.add(holoGeometry);
  disposables.add(holoMaterial);

  loader.load(
    LIVING_ATMOSPHERE_TEXTURES.aquila.url,
    (texture) => {
      if (disposed) { texture.dispose(); return; }
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = maxAnisotropy;
      aquilaTexture = texture;
      holoMaterial.map = texture;
      holoMaterial.needsUpdate = true;
      holo.visible = true;
      holoLoaded = true;
      disposables.add(texture);
      markLoaded('aquila');
      notify();
    },
    undefined,
    (error) => { if (!disposed) { markFallback('aquila', error); notify(); } },
  );

  // ── Luminous motes: aether thronging the city, embers above the arena ────
  const glowTexture = makeGlowTexture();
  disposables.add(glowTexture);
  const aetherCount = isSoftwareGl ? 52 : 132;
  const emberCount = isSoftwareGl ? 24 : 54;
  const aether = createMoteField('aether', aetherCount, glowTexture, isSoftwareGl);
  const embers = createMoteField('embers', emberCount, glowTexture, isSoftwareGl);
  scene.add(aether.points, embers.points);
  disposables.add(aether.points.geometry);
  disposables.add(aether.points.material as THREE.Material);
  disposables.add(embers.points.geometry);
  disposables.add(embers.points.material as THREE.Material);

  return {
    update: (dt, camera, reducedMotion) => {
      if (disposed) return;
      if (!reducedMotion) artTime += Math.min(Math.max(dt, 0), 0.1);
      const t = artTime;

      updateSeaSurface(t);
      skyDome.rotation.y = Math.PI * 0.5 + Math.sin(t * 0.035) * 0.012;
      if (skyTexture) skyTexture.offset.x = Math.sin(t * 0.012) * 0.002;
      if (foamTexture && foamMaterial) {
        foamTexture.offset.x = 0.18 + t * 0.0043;
        foamTexture.offset.y = 0.27 + Math.sin(t * 0.23) * 0.025;
        foamMaterial.opacity = 0.3 + 0.07 * Math.sin(t * 0.56) + 0.03 * Math.sin(t * 1.9 + 0.6);
        for (let i = 0; i < foamRibbons.length; i += 1) {
          foamRibbons[i].scale.setScalar(1 + 0.006 * Math.sin(t * 0.7 + i * 1.5));
        }
      }

      if (waterTexture && waterMaterial) {
        waterTexture.offset.set(0.13 + t * 0.0042, 0.07 + t * 0.0024);
        waterMaterial.emissiveIntensity = 0.3 + 0.055 * Math.sin(t * 0.75);
      } else if (waterTexture && oceanIsRetextured) {
        waterTexture.offset.set(0.13 + t * 0.0042, 0.07 + t * 0.0024);
      }
      if (waterOverlayTexture && overlayMaterial) {
        waterOverlayTexture.offset.set(0.31 - t * 0.009, 0.17 + t * 0.0045);
        waterOverlayTexture.rotation = 0.3 + Math.sin(t * 0.048) * 0.055;
        overlayMaterial.opacity = 0.21 + 0.055 * Math.sin(t * 0.63);
      }

      if (holoLoaded) {
        holoReveal = Math.min(1, holoReveal + Math.min(Math.max(dt, 0), 0.1) * 1.9);
        holo.quaternion.copy(camera.quaternion);
        holo.position.y = HOLOGRAM_POSITION[1] + Math.sin(t * 0.8) * 0.065;
        const flicker = Math.sin(t * 14.7) > 0.975 ? 0.82 : 1;
        holoMaterial.opacity = (0.7 + 0.08 * Math.sin(t * 2.2) + 0.035 * Math.sin(t * 5.1)) * holoReveal * flicker;
        holo.scale.setScalar(0.985 + 0.015 * Math.sin(t * 0.9));
      }

      updateMoteField(aether, t);
      updateMoteField(embers, t);
    },
    dispose: () => {
      if (disposed) return;
      disposed = true;
      scene.remove(skyDome, holo);
      if (causticVeil) scene.remove(causticVeil);
      scene.remove(aether.points, embers.points);
      for (const ribbon of foamRibbons) scene.remove(ribbon);
      foamRibbons.length = 0;
      if (ocean.geometry === seaGeometry) {
        ocean.geometry = oldOceanGeometry;
        ocean.position.y = oldOceanY;
      }
      if (oceanIsRetextured) {
        // Keep the ocean valid if a later owner reads it before teardown finishes.
        ocean.material = oldOceanMaterial;
      }
      for (const entry of disposables) entry.dispose();
      disposables.clear();
      skyTexture = null;
      waterTexture = null;
      waterOverlayTexture = null;
      aquilaTexture = null;
      foamTexture = null;
      foamMaterial = null;
      container.removeAttribute('data-atmosphere-sea-motion');
      container.removeAttribute('data-atmosphere-foam-ribbons');
      for (const spec of Object.values(LIVING_ATMOSPHERE_TEXTURES)) {
        container.removeAttribute(spec.attr);
        container.removeAttribute(spec.fallbackAttr);
      }
    },
  };
}
