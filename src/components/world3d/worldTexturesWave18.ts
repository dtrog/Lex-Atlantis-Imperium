/**
 * Wave 18 — four more generated surface textures for the walkable city.
 *
 * Kept separate from the frozen Wave-6 `WORLD_TEXTURES` manifest so the
 * original six-surface contract (and its unit/E2E pins) stays intact. The
 * world view loads these through the same marker-setting loader and cleans
 * their markers/attributes the same way.
 *
 * Every sheet is an AI-generated seamless *attempt*: use it as a single
 * panel or a gentle repeat, never rely on perfect tiling at seams.
 */

export interface Wave18TextureSpec {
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

export const WAVE18_TEXTURES = {
  asylumMindwebMosaic: {
    id: 'asylum-mindweb-mosaic',
    url: '/textures/asylum_mindweb_mosaic.jpg',
    attr: 'data-asylum-mindweb-texture-loaded',
    fallbackAttr: 'data-asylum-mindweb-texture-fallback',
    srgb: true,
    anisotropy: 4,
    wrap: 'repeat',
    repeat: [1, 1],
    purpose:
      'Black-violet and deep-teal eye-mandala opus sectile for the Asylum Isle court floor, with cyan neural-filament lines and brass inlay.',
  },
  chanceryVeilVelvet: {
    id: 'chancery-veil-velvet',
    url: '/textures/chancery_veil_velvet.jpg',
    attr: 'data-chancery-veil-texture-loaded',
    fallbackAttr: 'data-chancery-veil-texture-fallback',
    srgb: true,
    anisotropy: 4,
    wrap: 'repeat',
    repeat: [1.6, 1],
    purpose:
      'Near-black violet velvet drapery with gold thread stars and closed-eye sigils for the Chancery of the Veil back wall.',
  },
  madchenDrillFloor: {
    id: 'madchen-drill-floor',
    url: '/textures/madchen_drill_floor.jpg',
    attr: 'data-madchen-floor-texture-loaded',
    fallbackAttr: 'data-madchen-floor-texture-fallback',
    srgb: true,
    anisotropy: 4,
    wrap: 'repeat',
    repeat: [1, 1],
    purpose:
      'Ivory-grey marble and charcoal basalt inlays with crimson chevrons and brass rivets for the Mädchen training-yard drill floor.',
  },
  palacePorphyry: {
    id: 'palace-porphyry',
    url: '/textures/palace_porphyry.jpg',
    attr: 'data-palace-porphyry-texture-loaded',
    fallbackAttr: 'data-palace-porphyry-texture-fallback',
    srgb: true,
    anisotropy: 4,
    wrap: 'repeat',
    repeat: [1, 1],
    purpose:
      'Imperial purple-red porphyry with eagle-and-laurel gold inlay for the Palatium steps and the bordered acropolis inlay.',
  },
} as const satisfies Record<string, Wave18TextureSpec>;

export type Wave18TextureKey = keyof typeof WAVE18_TEXTURES;
export const WAVE18_TEXTURE_KEYS = Object.keys(WAVE18_TEXTURES) as Wave18TextureKey[];

export interface Wave18TexturePlacement {
  texture: Wave18TextureKey;
  /** Mesh / material actually touched in the world. */
  surface: string;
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
 * Documented placements. Asylum and Mädchen coords are group-local; palace
 * steps are palace-local (the palace group sits at z −5.5).
 */
export const WAVE18_TEXTURE_PLACEMENTS: readonly Wave18TexturePlacement[] = [
  {
    texture: 'asylumMindwebMosaic',
    surface: 'asylumCourt (existing CylinderGeometry r=3.55 top / 3.85 bottom, y 0.1; material-swap on success)',
    center: [0, 0.2, 0],
    face: [7.1, 7.1],
    method: 'material-swap',
    fallback: 'The flat 0x24212f asylum court surface remains.',
  },
  {
    texture: 'chanceryVeilVelvet',
    surface: 'chanceryBackWall (existing BoxGeometry, local z −CHANCERY_SITE.depth / 2 + 0.1)',
    center: [0, 1.25, 0],
    // Wall is 3.4 × 2.5 m (chanceryStory.ts CHANCERY_SITE.width = 3.4).
    // At repeat [1.6, 1] the tile is 2.125 × 2.5 m = 482 × 410 px/m (1.18:1).
    face: [3.4, 2.5],
    method: 'material-swap',
    fallback: 'The flat 0x211e28 chancery wall remains.',
  },
  {
    texture: 'madchenDrillFloor',
    surface:
      'madchenYardFloor (existing 1.84 × 0.022 × 1.34 marble drill-floor slab at local y 0.171)',
    center: [0, 0.185, 0],
    face: [1.84, 1.34],
    method: 'material-swap',
    fallback: 'The flat pale madchenYardMarbleMat drill floor remains.',
  },
  {
    texture: 'palacePorphyry',
    surface:
      'palaceSteps 3.6×1.8 + palaceInlay 4.4×2.0 (one eagle panel across); acropolisPlinth top is basalt_ashlar-adjacent dark basalt',
    center: [0, 1.112, 2.05],
    face: [4.4, 2.0],
    method: 'material-swap',
    fallback: 'The flat marble steps and basalt plinth top remain.',
  },
];
