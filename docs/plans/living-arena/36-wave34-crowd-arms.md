# 36 · Wave 34 — Crowd Arms, the Roar Made Visible

A display-only stadium pass: the instanced crowd now has arms, raised when the
crowd surges or roars.

## Engine / visuals

- `src/components/scene3d/arenaEnvironment.ts` — a third instanced crowd layer,
  `arena_crowd_arms` (`THREE.InstancedMesh`, one tapered cloth-tinted arm
  cylinder per seat: `0.03`/`0.048` radius, `0.46` tall, pivoting at the
  shoulder, zero-scaled at rest). Material reused from the crowd body.
- Each frame the seat loop derives `waveStrength` (the existing ola band² ×
  envelope) and `roar = pulse > 0.2 ? min(1, (pulse - 0.2) / 0.6) : 0`
  (fully up from pulse `0.8`, fading out by `0.2`), then
  `armStrength = max(waveStrength, roar)`.
- When `armStrength > 0.01` the arm is raised at the seat's shoulder, offset
  `0.17 * scale` to the side so it clears the head, tilted outward
  (`rotation.z = -0.32`), reaching `0.7 + 0.4 * armStrength` of full height;
  otherwise zero-scaled.
- The existing `triggerVictoryPulse()` (pulse `1`, decay `0.42/s`) now throws up
  the whole cavea's arms for roughly `1.9 s`; the ola raises arms only in its
  travelling band. Skipped entirely under `reducedMotion`; `dispose()` covers
  the new InstancedMesh through the existing root traversal.

## Docs, parity, tests

- `docs/arena-breeding-gambling.md` — **Crowd arms — the roar made visible.**
  paragraph (with the values above).
- `DOCUMENTATION.md` — the arena guide's summary line now names the crowd arms.
- `docs/gameplay-complete-guide.md` — Wave 34 bullet.
- `docParityRegistry.ts` / `docParityRegistry.test.ts` — `arena-crowd-arms` row
  + engine check (layer name, roar formula, tilt, side offset).
- `src/game/arenaAtmosphere.test.ts` — asserts the `arena_crowd_arms`
  `InstancedMesh` exists and is detached on dispose.
- `tests/e2e/capture-arena-laurel.mjs` — wider Cinematic framing so the arms and
  the laurel shower are in frame; fresh screenshots.

## Verification

- `npm run lint` — clean.
- `npm test` — green.
