# Wave 118 — 06 Art Director: Citadel stage look spec

## Verdict

**Landed — pure citadel stage look spec and 23/23 consolidated unit tests in place; runtime wiring awaits seat-08 (Lane B).**

`src/game/citadelStageSpec.ts` (427 lines) and `src/game/citadelStageSpec.test.ts` (384 lines) deliver the Wave 117 Art Director finding (`docs/gamedev-team/wave-117/06-art-director.md:11`) as pure data and arithmetic with zero React, DOM or `three` imports. The module defines the three walkable citadel stage sites (`madchen_yard`, `jungen_umbra`, `asylum_cell`), the arena finisher camera grammar re-aimed and bounded to the citadel (`CITADEL_STAGE_CAMERA`, `CITADEL_STAGE_CAMERA_BOUNDS`, `CITADEL_AMPHITHEATRE_KEEPOUT`, `citadelStageFraming`), the live world-lighting snapshot and pure dim/restore transforms (`dimCitadelLighting`, `restoreCitadelLighting`), and the two school stage palettes (`CITADEL_STAGE_PALETTE`, with Jungen sourced strictly from `src/game/jungenPalette.ts:14-33`).

**What did not land (honest scope boundaries):**
- **Runtime wiring in `worldStageDirector.ts`, `ImperiumWorld3DView.tsx` and `App.tsx`**: owned by seat-08 (Lane B OWNER, `docs/gamedev-team/wave-118/00-brief.md:31`, `:102`). `src/game/worldStageDirector.ts` was not yet on disk when this report closed; exact imports, types and integration steps are documented under `## Wiring notes (lead)` below.
- **Visual browser / screenshot proof**: unverified in a live WebGL canvas here (owned by seat-10 Lane F after Lane B lands, `docs/gamedev-team/wave-118/00-brief.md:113`).
- **Underground cell interior mesh**: `doctrine/atlantis-jungen.md:301-319` describes an underground cell, which does not exist as a mesh in `ImperiumWorld3DView.tsx`; `asylum_cell` therefore stages on the walkable Panopticon court floor of Asylum Isle (`ImperiumWorld3DView.tsx:3572-3614`), where the school's broken husks are committed (`doctrine/atlantis-jungen.md:34`, `:82`, `:110`).
- **Software-GL fog & tone-mapping parity**: on `isSoftwareGl`, `ImperiumWorld3DView.tsx:1627` uses `NoToneMapping` and `:1640` omits `scene.fog`; the snapshot baseline `CITADEL_WORLD_LIGHTING_BASE` records the desktop-GL numbers, while runtime code snapshots live values and guards `if (scene.fog)`.

## What landed

- **Three citadel stage sites (`CITADEL_STAGE_SITE_IDS`, `CITADEL_STAGE_SITES`)** at `src/game/citadelStageSpec.ts:72-137`:
  - `madchen_yard` (`school: 'madchen'`, `act: 'madchen_strike'`, `x: 8.15`, `z: 11.9`, `anchorEntityId: 'entity_madchen_yard'`, `defaultAzimuthRad: -0.35`) — matches `MADCHEN_YARD_SITE` and `MADCHEN_YARD_LABEL` (`src/game/madchenYardStory.ts:23`, `:39-44`) and world entity `:1152`.
  - `jungen_umbra` (`school: 'jungen'`, `act: 'jungen_zersetzung'`, `x: 9.78`, `z: 11.8`, `anchorEntityId: 'entity_jungen_umbra'`, `defaultAzimuthRad: 0.9`) — matches `JUNGEN_UMBRA_SITE` (`src/components/ImperiumWorld3DView.tsx:520`, entity `:1192`).
  - `asylum_cell` (`school: 'jungen'`, `act: 'jungen_torture'`, `x: 20.761`, `z: 3.531`, `anchorEntityId: 'entity_asylum'`, `defaultAzimuthRad: -0.45`) — placed 1.7 m south-west of `ASYLUM_ISLE_POS` (`[21.5, 2.0]`, `ImperiumWorld3DView.tsx:505`, entity `:967`), outside the 0.82 m Speculum pedestal base (`:3625`) and inside the 2.3 m brass watch ring (`:3590`) and 3.55 m court cylinder (`:3583`).
- **Arena finisher camera grammar & citadel bounds** at `src/game/citadelStageSpec.ts:32-67`, `:139-273`:
  - `CITADEL_STAGE_CAMERA` (`:32-46`): `establish: { distance: 5.6, rise: 0.5, fovDeg: 44 }` (`src/game/arenaVerdictCamera.ts:150-167` + world 44° FOV at `ImperiumWorld3DView.tsx:1655` so frame 0 has no FOV pop); `strike: { distance: 4.4, rise: 1.45, fovDeg: 38 }`, `targetHeight: 0.95`, `beastTargetHeight: 0.55`, `holdMs: 1200`, `slowmo: 0.4` (`src/components/CombatArena3D.tsx:578-580`, `:2334-2349`); `floorClearance: 0.6`, `ceiling: 26` (`ImperiumWorld3DView.tsx:468`).
  - `CITADEL_STAGE_CAMERA_BOUNDS` (`:54-61`): `SOVEREIGN_BOUNDS` (`src/components/world3d/worldSimulators.ts:226-233`) padded by one 4.4 m strike standoff (`x: -18.4..31.9`, `z: -28.4..18.4`, `y: 0.6..26`), letting a camera south of the Training Yard (`z = 16.3`) stand over the shore without escaping the scene.
  - `CITADEL_AMPHITHEATRE_KEEPOUT` (`:67`): `{ x: 10.2, z: 6.2, radius: 4.92 }` from `ImperiumWorld3DView.tsx:516-517`.
  - Pure helpers: `clampCitadelStageCamera` (`:194-203`), `isCitadelStageCameraInBounds` (`:205-214`), `isCitadelStageCameraClear` (`:217-221`), `citadelStageAzimuth` (`:227-232`), and `citadelStageFraming` (`:241-273`) which preserves the player's walked azimuth as a smooth dolly unless either establish or strike pose lands inside the Amphitheatre wall, in which case it falls back to `site.defaultAzimuthRad` and sets `usedDefaultAzimuth: true`.
- **School stage palettes (`CITADEL_STAGE_PALETTE`)** at `src/game/citadelStageSpec.ts:314-354`:
  - `madchen` (`:338-345`): `accentHex: '#e05b4e'`, `secondaryHex: '#b93b46'`, `groundHex: '#0c0a11'`, `hazeHex: '#2a1230'`, `goldHex: '#f5dba0'`, `shadowHex: '#130f16'` — lifted directly from `MadchenStrikeCinematic3D.tsx:128`, `:140`, `:154`, `:311`, `:330` and `SchoolStrikePanel.tsx:147`.
  - `jungen` (`:346-353`): `accentHex: JUNGEN_PALETTE.threadTeal` (`#22ccb8`), `secondaryHex: JUNGEN_PALETTE.threadViolet` (`#5c3a72`), `groundHex: JUNGEN_PALETTE.basalt` (`#10121d`), `hazeHex: JUNGEN_PALETTE.ink` (`#1e1d26`), `goldHex: JUNGEN_PALETTE.speaker` (`#ffcf78`), `shadowHex: JUNGEN_PALETTE.soot` (`#04060b`). Excludes `psychiatristCyan` and `brassAlly` (`jungenPalette.ts:29-32`) and passes `findBannedJungenColours` with zero hits.
- **World lighting snapshot, rigs & pure dim/restore** at `src/game/citadelStageSpec.ts:287-312`, `:356-427`:
  - `CitadelStageLightingSnapshot` (`:287-296`) & `CITADEL_WORLD_LIGHTING_BASE` (`:303-312`) matching `ImperiumWorld3DView.tsx:1628-1705` (`exposure: 1.18`, `sunIntensity: 2.35`, `hemisphereIntensity: 1.15`, `fogDensity: 0.012`, `#0b1220` fog/bg, `environmentIntensity: 0.5`, and the 10 point lights `[2.8, 2.2, 2.6, 2.2, 2.4, 2.2, 1.8, 1.9, 1.5, 2.4]`).
  - `CITADEL_STAGE_LIGHTING` (`:377-398`): raises `exposure` to the arena's `1.44` (`CombatArena3D.tsx:2449`), scales down sun (`0.28×` Mädchen / `0.20×` Jungen), hemisphere (`0.45×` / `0.38×`), environment (`0.40×` / `0.30×`) and point lights (`0.42×` / `0.32×`), thickens fog (`1.75×` / `2.0×`), and shifts background/fog hexes to each school's `groundHex`/`hazeHex`.
  - `dimCitadelLighting(saved, school)` (`:405-420`) and `restoreCitadelLighting(saved)` (`:423-427`) — pure, non-mutating, returning fresh `pointLightIntensities` arrays so repeated dims never compound and restore recovers the exact pre-stage snapshot.
- **Consolidated unit test suite** at `src/game/citadelStageSpec.test.ts:1-384`: 23 `CASES` under `// @consolidated-by scripts/consolidate-tests.mjs` pinning site walkability (`isWalkableWorldPoint`), world entity anchors, Asylum court radii, arena finisher constants, bounds clamping, Amphitheatre wall keep-out fallback, OrbitControls envelope compatibility, light baseline/dim/restore immutability, `JUNGEN_PALETTE` membership + banned-colour guard, Mädchen stage source literals, and the per-frame living-world writers in `ImperiumWorld3DView.tsx`.

## Evidence

- Owned files created (only files touched besides this report):
  - `src/game/citadelStageSpec.ts:1-427`
  - `src/game/citadelStageSpec.test.ts:1-384`
- Upstream sources verified and pinned by source-reading assertions in `src/game/citadelStageSpec.test.ts:40-363`:
  - `src/components/ImperiumWorld3DView.tsx:468` (overview ceiling `y = 26`), `:505` (`ASYLUM_ISLE_POS`), `:515-520` (`JUNGEN_UMBRA_SITE` & 4.92 m Amphitheatre wall around `10.2, 6.2`), `:967` / `:1152` / `:1192` (anchor entity ids), `:1628-1705` (exposure, fog, hemisphere, sun, `holoPoint` + 9 `ambientPulseLights` at `:1696`, `:1701`, `:1705`, `:3984`, `:4822`, `:4826`, `:5692`, `:5696`, `:6293`), `:3583-3625` (Asylum court 3.55 m, watch ring 2.3 m, Speculum pedestal 0.82 m), `:3684` (`asylumGlow` static lamp left untouched), `:8885-8898` (per-frame `sunLight.intensity`, `scene.fog.density`, and `ambientPulseLights` writers).
  - `src/components/CombatArena3D.tsx:578-580` (`FINISHER_HOLD_MS = 1200`, `FINISHER_SLOWMO = 0.4`), `:2334-2349` (target height `0.55`/`0.95`, azimuth keep, `4.4` m push-in, `+1.45` m eye rise, `38°` FOV), `:2449` (`toneMappingExposure = 1.44`).
  - `src/game/arenaVerdictCamera.ts:150-167` (`VERDICT_CAMERA.establish` `44° / 5.6 m / 0.5 m`).
  - `src/components/world3d/worldSimulators.ts:226-233` (`SOVEREIGN_BOUNDS`), `:266-282` (`isWalkableWorldPoint`).
  - `src/game/jungenPalette.ts:14-33`, `:134` (`JUNGEN_PALETTE`, `findBannedJungenColours`).
  - `src/game/madchenYardStory.ts:23`, `:39-44` (`MADCHEN_YARD_LABEL`, `MADCHEN_YARD_SITE`).
  - `src/components/MadchenStrikeCinematic3D.tsx:128`, `:140`, `:154`, `:311`, `:330` & `src/components/SchoolStrikePanel.tsx:147`.
- Executed test & typecheck runs:
  - `./node_modules/.bin/tsx --test src/game/citadelStageSpec.test.ts` → **PASS** (`1 test, 23/23 cases, 0 fail, ~14 ms`).
  - `./node_modules/.bin/tsc --noEmit` → zero diagnostics in `src/game/citadelStageSpec.ts` and `src/game/citadelStageSpec.test.ts` (any transient non-zero exit during parallel wave execution came solely from in-flight sibling edits in `src/game/jungenEngine.ts`; re-verified before closing).

## Wiring notes (lead)

**Consumer: seat-08 (Lane B OWNER — `src/game/worldStageDirector.ts` + `src/components/ImperiumWorld3DView.tsx`) and lead integration (`scripts/test-parity-manifest.json`).**

1. **Exact import block for `src/game/worldStageDirector.ts` (and `ImperiumWorld3DView.tsx`):**
   ```ts
   import {
     CITADEL_STAGE_CAMERA,
     CITADEL_STAGE_CAMERA_BOUNDS,
     CITADEL_STAGE_LIGHTING,
     CITADEL_STAGE_PALETTE,
     CITADEL_STAGE_SITES,
     type CitadelStageFraming,
     type CitadelStageLightingSnapshot,
     type CitadelStagePalette,
     type CitadelStagePose,
     type CitadelStageSchool,
     type CitadelStageSiteId,
     type CitadelStageVec3,
     citadelStageAzimuth,
     citadelStageFraming,
     clampCitadelStageCamera,
     dimCitadelLighting,
     isCitadelStageCameraClear,
     restoreCitadelLighting,
   } from './citadelStageSpec';
   ```
2. **Act-to-site mapping & target mark:**
   - Mädchen strike (`assassinate` / `humiliate` / execution) → `'madchen_yard'`; Junge Zersetzung / strike → `'jungen_umbra'`; Junge torture rite → `'asylum_cell'` (or resolve dynamically around a live citizen/pet/slave actor when present, falling back to `CITADEL_STAGE_SITES[siteId]`).
   - For `asylum_cell`, aim at `(site.x, targetHeight, site.z)` (`20.761, _, 3.531`), **not** `entity_asylum.position` (`21.5, 0, 2.0`), which sits inside the Speculum Mentis pedestal (`ImperiumWorld3DView.tsx:977`, `:3625`).
3. **Camera travel, hold & clamp:**
   - Snapshot the pre-stage world `camera.position`, `controls.target`, `camera.fov` and `followSovereign` mode.
   - Compute `const azimuthRad = citadelStageAzimuth([camera.position.x, camera.position.y, camera.position.z], site);` and `const targetHeight = isBeastOrPet ? CITADEL_STAGE_CAMERA.beastTargetHeight : CITADEL_STAGE_CAMERA.targetHeight;`.
   - Call `const framing = citadelStageFraming(siteId, { azimuthRad, targetHeight });` → dolly smoothly through `framing.establish` (`44°`) into `framing.strike` (`38°`, `4.4 m`), clamp any interpolated position with `clampCitadelStageCamera(pos)`, hold `CITADEL_STAGE_CAMERA.holdMs` (`1200` ms) at `CITADEL_STAGE_CAMERA.slowmo` (`0.4×`), then lerp back to the exact saved camera pose and FOV.
4. **Lighting snapshot, dim, per-frame suspension & restore in `ImperiumWorld3DView.tsx`:**
   - **Name the HemisphereLight**: at `ImperiumWorld3DView.tsx:1670`, change `scene.add(new THREE.HemisphereLight(...))` to `const hemiLight = new THREE.HemisphereLight(0x7fb5d9, 0x241912, isSoftwareGl ? 1.65 : 1.15); scene.add(hemiLight);` so its intensity can be read and restored.
   - **Snapshot live lights once per stage start** (never dim from `CITADEL_WORLD_LIGHTING_BASE` at runtime, and never re-snapshot while already dimmed): `exposure = renderer.toneMappingExposure`, `sunIntensity = sunLight.intensity`, `hemisphereIntensity = hemiLight.intensity`, `fogDensity = scene.fog instanceof THREE.FogExp2 ? scene.fog.density : 0.012`, `fogColorHex = '#' + (scene.fog ? scene.fog.color.getHexString() : '0b1220')`, `backgroundColorHex = '#' + (scene.background instanceof THREE.Color ? scene.background.getHexString() : '0b1220')`, `environmentIntensity = scene.environmentIntensity`, `pointLightIntensities = [holoPoint.intensity, ...ambientPulseLights.map((p) => p.light.intensity)]` (leave `asylumGlow` at `:3684` untouched).
   - **Apply `const dimmed = dimCitadelLighting(savedLighting, site.school)`** across travel/hold (lerp or step on establish) and **gate off the per-frame living-world light/fog writers at `ImperiumWorld3DView.tsx:8885-8898`** (`sunLight.intensity`, `scene.fog.density`, `ambientPulseLights` loop) while `stageActive` is true — otherwise they overwrite the dim on the very next animation frame.
   - **On the `restore` beat**, apply `const restored = restoreCitadelLighting(savedLighting)` back to `renderer.toneMappingExposure`, `sunLight`, `hemiLight`, `scene.environmentIntensity`, `scene.fog` (guarded for `isSoftwareGl`), `scene.background`, `holoPoint` and `ambientPulseLights[i].light`, then ungate `:8885-8898`.
5. **Palette hookup with seat-07 (`src/game/strikePresentation.ts`):**
   - Read `CITADEL_STAGE_PALETTE[school]` (`accentHex`, `secondaryHex`, `goldHex`, `shadowHex`) for slash/aura tint, rim light, receipt banner border and `ThreadGlyph` stroke so the world stage, `strikePresentation.ts` and `jungenPalette.ts` share one hex source.
6. **Manifest refresh (lead):**
   - Add `src/game/citadelStageSpec.test.ts` when refreshing `scripts/test-parity-manifest.json` at the integration gate.

## Wave-2 task

### Per-building citadel camera occlusion & dedicated subterranean Officina / Cell alcove

Extend `isCitadelStageCameraClear` beyond the single 4.92 m Amphitheatre circle (`src/game/citadelStageSpec.ts:67`) to test the bounding footprints of the Palace sanctum, Nocturne tavern, Chancery and Asylum Gothic east wing (`ImperiumWorld3DView.tsx:3690-3703`) when staging dynamically walked citizens in narrow streets, and carve a sunken Panopticon cell alcove on Asylum Isle so `asylum_cell` torture rites frame barred lancets rather than the open Speculum courtyard.

## Confidence

**High (9/10)** on the pure spec, geometric clearances, palette provenance and dim/restore math — every coordinate, radius, light base intensity and camera constant is cross-checked against `ImperiumWorld3DView.tsx`, `CombatArena3D.tsx`, `worldSimulators.ts` and `jungenPalette.ts` by 23 automated assertions. Runtime visual feel of the dim multipliers (`0.28×`/`0.20×` sun, `1.75×`/`2.0×` fog) remains **Unverified** on screen until seat-08 mounts `worldStageDirector` in `ImperiumWorld3DView.tsx` and seat-10 captures the browser proof.
