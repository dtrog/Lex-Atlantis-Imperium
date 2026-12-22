/**
 * Wave 6 — world texture expansion manifest (pure data, no three.js import).
 *
 * Shared by the 3D world loader (`ImperiumWorld3DView.tsx`), the asset unit
 * tests (`src/game/worldTextures.test.ts`) and the live E2E
 * (`tests/e2e/texture-expansion.mjs`). Every texture is loaded lazily with
 * `THREE.TextureLoader` after the static scene is built:
 *   - success → `containerRef.setAttribute(spec.attr, '1')`;
 *   - error   → `containerRef.setAttribute(spec.fallbackAttr, '1')` and the
 *               original flat-colour / untextured surface stays visible.
 * The generated sheets are AI-made seamless *attempts*, used as single or
 * gently repeated surfaces rather than as perfectly tileable materials.
 */

export interface WorldTextureSpec {
  /** Stable id used in warnings, manifests and tests. */
  id: string;
  /** Root-relative URL served from `public/textures/`. */
  url: string;
  /** Container data attribute set to `"1"` only after a successful load. */
  attr: string;
  /** Container data attribute set to `"1"` when the load fails (graceful fallback). */
  fallbackAttr: string;
  /** sRGB colour space is always requested for these albedo textures. */
  srgb: true;
  /** Hard cap for anisotropy (anisotropy ≤ 4). */
  anisotropy: 4;
  /** `repeat` enables RepeatWrapping on both axes so the repeat can tile. */
  wrap: 'repeat';
  /** Texture repeat applied on all surfaces that use this sheet. */
  repeat: readonly [number, number];
  /** Short description of what the sheet shows. */
  purpose: string;
}

export const WORLD_TEXTURES = {
  nocturneBarMural: {
    id: 'nocturne-bar-mural',
    url: '/textures/nocturne_bar_still.jpg',
    attr: 'data-nocturne-bar-texture-loaded',
    fallbackAttr: 'data-nocturne-bar-texture-fallback',
    srgb: true,
    anisotropy: 4,
    wrap: 'repeat',
    repeat: [1, 1],
    purpose:
      'Cropped Nocturne plate: copper stills, cyan bottles and brass tapsters — the back-bar mural behind the Tapster.',
  },
  nocturneBarBronze: {
    id: 'nocturne-bar-bronze',
    url: '/textures/gilded_bronze.jpg',
    attr: 'data-bar-bronze-texture-loaded',
    fallbackAttr: 'data-bar-bronze-texture-fallback',
    srgb: true,
    anisotropy: 4,
    wrap: 'repeat',
    repeat: [2, 1],
    purpose: 'Gilded embossed bronze for the front face of the Nocturne bar counter.',
  },
  arenaSand: {
    id: 'arena-sand',
    url: '/textures/arena_sand.jpg',
    attr: 'data-arena-sand-texture-loaded',
    fallbackAttr: 'data-arena-sand-texture-fallback',
    srgb: true,
    anisotropy: 4,
    wrap: 'repeat',
    repeat: [2, 2],
    purpose: 'Raked golden arena sand mapped on the existing Amphitheatre sand floor top cap.',
  },
  marblePaving: {
    id: 'marble-paving',
    url: '/textures/marble_opus.jpg',
    attr: 'data-marble-floor-texture-loaded',
    fallbackAttr: 'data-marble-floor-texture-fallback',
    srgb: true,
    anisotropy: 4,
    wrap: 'repeat',
    repeat: [2, 1],
    purpose:
      'Opus sectile ivory / green porphyry / brass paving on the palace apron at the foot of the steps.',
  },
  oxbloodDamask: {
    id: 'oxblood-damask',
    url: '/textures/oxblood_damask.jpg',
    attr: 'data-damask-texture-loaded',
    fallbackAttr: 'data-damask-texture-fallback',
    srgb: true,
    anisotropy: 4,
    wrap: 'repeat',
    repeat: [1, 2.8],
    purpose:
      'Oxblood and gold eagle-wreath damask re-texturing the six cloth banners of the Basilica nave and the Nocturne.',
  },
  basaltAshlar: {
    id: 'basalt-ashlar',
    url: '/textures/basalt_ashlar.jpg',
    attr: 'data-basalt-texture-loaded',
    fallbackAttr: 'data-basalt-texture-fallback',
    srgb: true,
    anisotropy: 4,
    wrap: 'repeat',
    repeat: [2, 1],
    purpose: 'Chiselled basalt ashlar blocks for the Marble columbarium back wall around the niches.',
  },
} as const satisfies Record<string, WorldTextureSpec>;

export type WorldTextureKey = keyof typeof WORLD_TEXTURES;
export const WORLD_TEXTURE_KEYS = Object.keys(WORLD_TEXTURES) as WorldTextureKey[];

export type WorldTextureSpace = 'world' | 'nocturne-local' | 'arena-local' | 'marble-local' | 'council-local';

export interface WorldTexturePlacement {
  texture: WorldTextureKey;
  /** Mesh / material actually touched in the world. */
  surface: string;
  /** Coordinate space the `center` is expressed in. */
  space: WorldTextureSpace;
  /** Centre of the textured area (or the mesh anchor for swapped materials). */
  center: readonly [number, number, number];
  /** Width × height (metres) of the textured face where meaningful. */
  face?: readonly [number, number];
  /** How the texture is applied. */
  method: 'new-plane' | 'new-box' | 'material-swap';
  /** Fallback that remains visible before load / after a load error. */
  fallback: string;
}

/**
 * Documented placements. Coordinates are for the shipped scene; the E2E
 * asserts the data attributes and the live screenshots show the result.
 */
export const WORLD_TEXTURE_PLACEMENTS: readonly WorldTexturePlacement[] = [
  {
    texture: 'nocturneBarMural',
    surface: 'nocturne_back_bar_mural (framed plane + brass surround, facing +Z)',
    space: 'nocturne-local',
    center: [0.735, 1.94, -1.214],
    face: [1.33, 1.82],
    method: 'new-plane',
    fallback: 'Framed dark-wood blank panel + brass surround stay on the back wall.',
  },
  {
    texture: 'nocturneBarBronze',
    surface: 'nocturneBarFront (existing BoxGeometry 0.86 × 0.46 × 0.04)',
    space: 'nocturne-local',
    center: [0.78, 0.63, -0.17],
    face: [0.86, 0.46],
    method: 'material-swap',
    fallback: 'The flat oxblood-red bar front (nocturneOxbloodMat) remains.',
  },
  {
    texture: 'arenaSand',
    surface: 'sandFloor (existing CylinderGeometry r=3.9 h=0.16, top cap at y=0.16)',
    space: 'arena-local',
    center: [0, 0.08, 0],
    face: [7.8, 7.8],
    method: 'material-swap',
    fallback: 'The flat 0x6b5539 sandMat floor remains.',
  },
  {
    texture: 'marblePaving',
    surface: 'palacePlazaApron (new BoxGeometry 4.4 × 0.06 × 2.2, top at y=0.07)',
    space: 'world',
    center: [0, 0.04, -0.05],
    face: [4.4, 2.2],
    method: 'new-box',
    fallback: 'The plain marbleMat apron slab remains.',
  },
  {
    texture: 'oxbloodDamask',
    surface:
      'skylineBannerMat-clothed banners: Basilica nave (councilCenter local x ±3.5, y 1.55, z 1.6; 0.55 × 1.35) + Nocturne wall/entry (4 cloths, 0.34 × 0.94 and 0.2 × 0.62)',
    space: 'council-local',
    center: [0, 1.55, 1.6],
    face: [0.55, 1.35],
    method: 'material-swap',
    fallback: 'The flat 0x641c24 crimson skylineBannerMat cloth remains on all six banners.',
  },
  {
    texture: 'basaltAshlar',
    surface: 'columbariumWall (existing BoxGeometry 4.8 × 2.85 × 0.34, front face local z −1.36)',
    space: 'marble-local',
    center: [0, 1.6, -1.53],
    face: [4.8, 2.85],
    method: 'material-swap',
    fallback: 'The flat 0x34343d marbleAshlarMat wall remains.',
  },
];
