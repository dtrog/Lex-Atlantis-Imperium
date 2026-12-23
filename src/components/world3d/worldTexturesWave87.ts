/**
 * Wave 87 — one generated gothic-cyber-Roman facade sheet for the eight
 * distant skyline towers (W2-SKYLINE-01).
 *
 * Kept separate from the frozen Wave-6 `WORLD_TEXTURES` and Wave-18 manifests
 * so their contracts stay intact. The world view loads this sheet through the
 * same `loadWorldTexture` marker pipeline and disposes it in `wave6Textures`.
 *
 * The single sheet is used as BOTH `skylineMat.map` and
 * `skylineMat.emissiveMap` on the one material shared by all eight skyline
 * shells (32 faces); there is no separate emissive companion. It is a flat
 * full-bleed facade: 3 bays x 4 storeys, 12 lancets (amber + 2 cyan), brass
 * ribs and edge buttresses — no tiling dependence, repeat [1, 1] per face.
 */

export interface Wave87TextureSpec {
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

export const WAVE87_TEXTURES = {
  skylineGothicFacade: {
    id: 'skyline-gothic-facade',
    url: '/textures/skyline_gothic_facade.jpg',
    attr: 'data-skyline-facade-texture-loaded',
    fallbackAttr: 'data-skyline-facade-texture-fallback',
    srgb: true,
    anisotropy: 4,
    wrap: 'repeat',
    repeat: [1, 1],
    purpose:
      'Gothic-cyber-Roman basalt tower facade: 3 bays x 4 storeys, 12 lancets (amber + 2 cyan), brass ribs, edge buttresses; one sheet across all 4 faces of the 8 skyline shells.',
  },
} as const satisfies Record<string, Wave87TextureSpec>;

export type Wave87TextureKey = keyof typeof WAVE87_TEXTURES;
export const WAVE87_TEXTURE_KEYS = Object.keys(WAVE87_TEXTURES) as Wave87TextureKey[];
