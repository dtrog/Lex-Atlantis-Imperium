export type AetherOverturePlate = 'sky' | 'caustics' | 'aquila' | 'hero';

export interface AetherOvertureBeat {
  id: 'signal' | 'ledger' | 'watcher' | 'city' | 'invitation';
  durationMs: number;
  eyebrow: string;
  headline: string;
  body: string;
  image: AetherOverturePlate;
  imageAlt: string;
}

/**
 * Storyboard contract for the title-screen Aether Eclipse overture.
 * The copy and timing are duplicated from docs/art/aether-eclipse-overture-brief.json
 * and locked by src/game/aetherOverture.test.ts.
 */
export const AETHER_OVERTURE_BEATS: readonly AetherOvertureBeat[] = [
  {
    id: 'signal',
    durationMs: 4500,
    eyebrow: 'I · THE BLACK SUN',
    headline: 'Night falls a second time.',
    body: 'Above the Civic Quarter, a black sun opens its crown of gold.',
    image: 'sky',
    imageAlt: 'A black eclipse crowned with gold above a dark sky with cyan aurora clouds.',
  },
  {
    id: 'ledger',
    durationMs: 5000,
    eyebrow: 'II · THE TIDAL LEDGER',
    headline: "The sea keeps the city's accounts in light.",
    body: 'Every caustic ripple is a line in cyan and gold.',
    image: 'caustics',
    imageAlt: 'Luminous cyan caustic ripples over dark water flecked with gold.',
  },
  {
    id: 'watcher',
    durationMs: 5000,
    eyebrow: 'III · THE WATCHER',
    headline: 'The Aquila keeps its post.',
    body: 'No eyelids. No doubts. Only the teal fire of the vow.',
    image: 'aquila',
    imageAlt: 'A gold and cyan wireframe Aquila eagle with a laurel and orb.',
  },
  {
    id: 'city',
    durationMs: 5500,
    eyebrow: 'IV · THE MORTAL CITY',
    headline: 'The heavens are silent. The lamps are not.',
    body: 'Marble, bronze, and mortals who keep the windows burning.',
    image: 'hero',
    imageAlt:
      'The civic quarter of Atlantis at night, ringed by teal light, with a causeway, warm windows and the eclipse overhead.',
  },
  {
    id: 'invitation',
    durationMs: 6000,
    eyebrow: 'V · THE LEDGER',
    headline: 'The ledger is open.',
    body: 'Take up the purple. The city is waiting for its sovereign.',
    image: 'hero',
    imageAlt: 'The Atlantis Aether Eclipse establishing shot with the civic quarter, causeway and hologram.',
  },
] as const;

export const AETHER_OVERTURE_TOTAL_MS = AETHER_OVERTURE_BEATS.reduce(
  (total, beat) => total + beat.durationMs,
  0,
);

/** The three GIMP-polished plates are served from public/textures/living-atmosphere. */
export const AETHER_OVERTURE_PLATE_URLS: Readonly<Record<Exclude<AetherOverturePlate, 'hero'>, string>> = {
  sky: '/textures/living-atmosphere/aether-eclipse-sky.jpg',
  caustics: '/textures/living-atmosphere/tidal-caustics.jpg',
  aquila: '/textures/living-atmosphere/aquila-hologram.png',
};

export function clampAetherBeat(index: number): number {
  return Math.max(0, Math.min(AETHER_OVERTURE_BEATS.length - 1, Math.trunc(index)));
}

export function stepAetherBeat(index: number, direction: -1 | 1): number {
  return clampAetherBeat(index + direction);
}
