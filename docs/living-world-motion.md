# Living World Motion

**Animated sea, citizen idles, and lamplight for the 3D Imperium.** The Living Atmosphere pass gave the city a sky, an Aquila broadcast and a tidal material. This pass gives them movement: the water becomes a rolling swell, its shorelines breathe in foam, the people shift their weight and look around, and the lanterns, braziers and standards answer the wind.

![The Living Imperium overview with rolling cyan swell, shore foam, animated citizens and a warm lantern glow](screenshots/living-world-motion-a.png)

The frame above is the unmodified 1440×900 Chrome view. `screenshots/living-world-motion-b.png` is the same camera 1.3 s later; the visual acceptance metrics below are computed from those two frames.

## What moves

| Layer | Motion | Implementation | Reduced motion |
| :--- | :--- | :--- | :--- |
| Sea | Three crossing swells travel across a 72×72 vertex grid; the surface is re-normaled every frame so caustics catch the light. | `livingOceanHeight` + `createLivingAtmosphere` in [livingAtmosphere.ts](../src/components/world3d/livingAtmosphere.ts) | Sea time freezes at `t = 0`. |
| Shore | Three additive foam annuli scroll, breathe opacity and scale around the main island, Civic island and Asylum isle. | `buildShoreFoamGeometry`, foam clone and ribbon updates in [livingAtmosphere.ts](../src/components/world3d/livingAtmosphere.ts) | Texture offsets, opacity and growth freeze with sea time. |
| Citizens | Slow weight shifts, looking around, flexible shoulders, hand/weapon/cloak responses; the arena lion scans and swishes its tail. Existing walk, attack, block, hit and defeat verbs are unchanged. | `applyHumanoidTargets` and `applyBeastTargets` idle branch in [actorAnimator.ts](../src/components/scene3d/actorAnimator.ts) | Controller `motionAmp` = 0.2 keeps a restrained idle. |
| Environment | Nine brazier/lantern/holo point lights shimmer at different phases; the key sun takes a slow cloud-shadow breath; fog density breathes 4%; six oxblood damask standards sway in the salt wind. | `ambientPulseLights` loop, `livingMood`, `wave6DamaskBanners` loop in [ImperiumWorld3DView.tsx](../src/components/ImperiumWorld3DView.tsx) | All terms multiply by `livingMood = 0.2`. |

### Sea and shore

`livingOceanHeight(x, z, t)` is a pure sum of three low-frequency sine fields:

```text
0.036 sin(0.31x + 0.13z + 0.55t)
+ 0.024 sin(0.17x − 0.37z + 0.42t + 1.7)
+ 0.010 sin(0.66x + 0.58z + 0.92t + 0.5)
```

The peak crest is **0.070 m** (`OCEAN_MAX_WAVE`), and the water sits at `OCEAN_WAVE_LEVEL = −0.30 m`. The previous cylinder cap (292 vertices) was too coarse to ripple, so it is retained for disposal and swapped for `PlaneGeometry(72, 72, 72, 72)` (5,329 vertices) on hardware WebGL; the software path uses `36×36` segments. Every `update` reassigns each vertex height and calls `computeVertexNormals()`, so the tide carries moving highlights rather than just sliding a texture. On disposal the original geometry, height and material are restored.

Three annular shore ribbons sit at `OCEAN_WAVE_LEVEL + OCEAN_MAX_WAVE + 0.004` (above every crest) around the **main island** (inner 15.64, outer 16.1 m), **Civic island** (7.66–8.05 m) and **Asylum isle** (5.0–5.3 m). Each uses radial UVs (`tiles` 6, 7 and 8) and 128 segments on hardware (64 in software), with an additive cyan clone of the tidal caustic texture; its offset, opacity, billow scale and angular travel are animated. The browser markers are `data-atmosphere-sea-motion="1"` and `data-atmosphere-foam-ribbons="3"` on `[data-world-canvas]`.

### Citizens and beasts

Idle poses were previously a simple breathing sine. They now combine `weightShift = sin(0.59t + 0.4)` and `lookSweep = sin(0.37t + 0.7) + 0.32 sin(0.19t + 1.2)` to produce a pelvic weight transfer (±0.016 m scaled), a shoulder counter-rotation (`torsoRy 0.035`), a travelling head glance, slow arm drift, a restrained weapon roll and breathing cloak cloth. The arena lion gets a flank breath, a tracking head on two frequencies and a tail that mixes a 4.2 rad/s flick with a slow swish. These values are absolute per frame (`rest + cur`), never accumulated, so repeated updates cannot drift; the existing state machine, attack variants, one-shot auto-return and hit flash continue to run unchanged.

### Lanterns, sun, fog and standards

`ambientPulseLights` is declared outside the hardware-only blocks and filled by nine existing point lights: arena fire, Civic Forum glow, bridge warmth, the Marble brazier, Nocturne bar and hearth, Chancery warm and map lights, and the Aetherium cyan beacon. Each has its own `base`, `phase`, `amount` and `speed`; a three-sine shimmer at 0.62/0.28/0.10 weights multiplies the rest intensity, never exceeding roughly ±12–22% for flames and ±5–8% for the calm civic glow. All positions and colours stay untouched.

The sun key light breathes ±2.8% + ±1.2%, the `FogExp2` density breathes ±4% around `0.012`, and the six damask standards (`wave6DamaskBanners`) tilt around X by a two-harmonic gust and roll gently around Z with a per-banner phase. The single `livingMood = reducedMotion ? 0.2 : 1` factor scales the entire layer. `data-living-world-motion="ocean+citizens+lamps+wind"` on `[data-world-canvas]` confirms the layer is present and is removed in scene cleanup.

## Verification

Run from the workspace root:

```sh
npm run lint && npm test
CIVIC_E2E_BUILD=1 node tests/e2e/living-world.mjs
```

- **Type-check:** `npm run lint` — clean.
- **Unit suite:** **2,276 tests, 2,276 pass, 0 fail** (13.0 s). The new [livingWorldMotion.test.ts](../src/game/livingWorldMotion.test.ts) has four tests covering the wave envelope and time/space variation, seamless foam topology and UVs, human/beast idle amplitude plus reduced-motion scaling, and the source-level wiring contract.
- **Real-Chrome E2E:** `tests/e2e/living-world.mjs` passes in the production Vite bundle at 1440×900. It boots to the 3D Imperium, waits for the three Living Atmosphere image loads and the overview camera, asserts the sea/foam/motion markers and captures two PNGs 1.3 s apart in both motion modes.

| Metric (pixels differing above channel delta 10) | Normal motion | `prefers-reduced-motion: reduce` | Effect |
| :--- | ---: | ---: | :--- |
| Whole frame changed pixels / 1,296,000 | 147,732 · **11.40%** | 35,352 · **2.73%** | 4.18× calmer |
| Whole-frame max / mean channel delta | 185 / 2.47 | 230 / 0.50 | low-flash keeps a small residual |
| Lower-left open-sea ROI changed pixels / 21,750 | 11,251 · **51.73%** | 47 · **0.216%** | 239× calmer; sea is nearly frozen |
| Sea ROI mean channel delta | 21.21 | 0.070 | >300× lower |

The residual under reduced motion is intentional: the controller and environment keep a 20%-amplitude breath while the living-atmosphere clock stops (sea, foam, motes, Aquila and sky), so the picture does not become a blank or static poster. The E2E assertion thresholds are `normal diff > 0.015`, `normal water > 0.015`, and both reduced values below 0.7× the normal whole-frame and 0.4× the normal sea figure. `clearErrorsAndAssertClean` passes in both runs.

### Evidence and files

- Chrome frames: [living-world-motion-a.png](screenshots/living-world-motion-a.png) and [living-world-motion-b.png](screenshots/living-world-motion-b.png); exact byte counts, MD5 and SHA-256 are in [living-world-motion-proof.json](art/living-world-motion-proof.json).
- The proof manifest also records the final source hashes, E2E metrics, test command outcomes and the reduced-motion contract.
- Motion implementation: `src/components/world3d/livingAtmosphere.ts`, `src/components/scene3d/actorAnimator.ts`, `src/components/ImperiumWorld3DView.tsx`. New tests: `src/game/livingWorldMotion.test.ts`, `tests/e2e/living-world.mjs`.

## Limits

- Measurements are one 1.3 s pair at 1440×900 from headless Chrome; the whole-frame delta includes all scene motion (motes, hologram, crowd), while the open-sea rectangle isolates the tide. No per-shader GPU timing was measured.
- The motion is procedural: no new audio, generated plates, skeletal clips or save fields were added. Reduced motion deliberately preserves a small 20% idle/environment breath; the browser media query is the user-controlled escape hatch.
- Browser full-screen behavior and the prior GIMP/Blender deliverables are unchanged; their earlier proofs remain in their own guides.
