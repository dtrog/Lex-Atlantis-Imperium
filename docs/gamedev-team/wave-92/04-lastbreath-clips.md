# Wave 92 — 04 lastbreath-clips (W2-LAST-BREATH-01, asset half)

**Owner handle:** lastbreath-clips · **Shared task:** task-23 · **Baseline HEAD:** 3817920 (not moved; no commit) · **Date:** 2026-12-24
**Scope:** W2-LAST-BREATH-01 asset half only — generator, five armature-only clip GLBs, provenance manifest. No app source, test, docs-parity or E2E edits (the loader/runtime half belongs to another seat).

## Verdict

**PASS — asset half.** Blender 5.3.1 authored and exported five armature-only GLBs with two clips each (`verdict_last_breath` 1.60 s, `verdict_shame_writhe` 1.70 s, 30 fps), 19 quaternion tracks per clip on all 19 rig bones, no meshes/materials/textures/skins, and start/end frames that land on each rig's own procedural `defeat` end pose.

- Files written (only these, no commit): `scripts/blender/arena_lastbreath_clips.py` (new, 723 lines) · five GLBs in `public/models/verdict/` (new) · `docs/blender/arena_lastbreath_manifest.json` (new) · this report.
- Totals measured on disk: **5 files, 284,488 B** (citizen 56,836 · vanguard 56,892 · carnifex 56,808 · heir_female 56,904 · heir_male 57,048). Budget: each ≤120 KB, five ≤600 KB.
- `npm run asset:check` → **exit 0**, `13 manifests · 77 artifacts · 0 mismatches`, `generator pins 9/9 verified · 12 missing provenance (warn) · 4 advisories (non-fatal)`. Our manifest's JSON entry: `artifacts: 10, mismatches: 0, advisories: 0, missing: 0`; its `generatorSha256` pin is `ok: true`. The 12 warnings and 4 advisories are pre-existing (other manifests, none ours).
- The loader/runtime/E2E/picture half of W2-LAST-BREATH-01 is **not implemented or verified here**; see Wave-2 task.

## Evidence inspected

- Spec: `docs/gamedev-team/wave-91/06-art-director.md:79–101` (W2-LAST-BREATH-01, acceptance `:93–95`), Merged seat 19 (`:103–141`) — generator, pose convention, budget `:120`, manifest `:122`, asset acceptance `:135`; `docs/gamedev-team/wave-92/00-synthesis.md:22` (my row: “5 armature-only GLBs + manifest (no loader)”).
- Pose contract: `src/components/world3d/skinnedCastAnimation.ts:308–325` (`humanPose('defeat', 1)` end angles) and `:457–468` (`makeQuaternion` / rest-world X-Y-Z meaning); helper shape from `src/game/skinnedCastAnimation.test.ts:18–32`.
- Rigs read **read-only** via Blender import and via `GLTFLoader.parse`: `public/models/rigged/{civic_citizen,madchen_vanguard,executioner_carnifex_imperii,heir_female,heir_male}_rigged.glb` — each 19 bones + 1 armature root + 1 skin, 0 animations; source sha256 recorded per file in the manifest.
- New artifacts re-read after the final run: five GLBs (`shasum -a 256`, byte sizes), `docs/blender/arena_lastbreath_manifest.json` (bytes, sha256, clips, sourceRig), generator sha256 recomputed.
- Independent three.js `GLTFLoader.parse` harness (node, same loader as the test helper, dynamic import; shims `self` + `createImageBitmap` for image-less rig GLBs) on all five files + the matching rig: bones, animation durations/samples/track targets, per-bone angle vs `DEFEAT_END`, peak excursions in 0.15–0.80 s, and a forward-kinematics head world-Y sample.
- Runs: `Blender -b --factory-startup -noaudio -P scripts/blender/arena_lastbreath_clips.py` (3 successful runs; 2 after the final curve edit → identical SHA-256 for all five files), `npm run asset:check` (exit 0), manifest/disk hash comparison.
- Prior art: `docs/gamedev-team/wave-91/06-art-director.md`, `scripts/asset-provenance.mjs`.

## Findings

### Measured file facts (final run)

| file (`public/models/verdict/`) | bytes | sha256 |
|---|---|---|
| `arena_lastbreath_citizen.glb` | 56,836 | `e354fa979be02e0fc46d61c178cbc71329b96ebe6c5e7144f1f46efc0989090a` |
| `arena_lastbreath_vanguard.glb` | 56,892 | `80b3977cce4a8979cc81d9c7eb9f18f73ba055b8bf3bc408d7c5f5e52e91c8c0` |
| `arena_lastbreath_carnifex.glb` | 56,808 | `3694cb3fd7451c2e1c95699b148969a3f2c9045bb6ca846314b5cc373e07fb9b` |
| `arena_lastbreath_heir_female.glb` | 56,904 | `26f6fde19c2ddc02fbda6f00cc7acfc14f23de7b02c32e80a16796d8a38fea4b` |
| `arena_lastbreath_heir_male.glb` | 57,048 | `9268d42aa07bd7db3d45cd02cfcfbbc51aafd143aa2f168044d3c29cf81d12f8` |

Generator sha256 `c7ec5b6e6107efb4d6e2ea70d38a4fd9de66a460a37c024679c75c62fb11c211` (manifest `generatorSha256` matches the file). Manifest: schema `lex-atlantis.arena-lastbreath-clips.v1`, `blender: "5.3.1"`, `fps: 30`, `contactSeconds: 0.45`, `rigCount: 5`, `totals {files: 5, bytes: 284488, tris: 0, textures: 0, meshes: 0, materials: 0}`; `rebuild`: `Blender -b --factory-startup -noaudio -P scripts/blender/arena_lastbreath_clips.py && node scripts/asset-provenance.mjs`.

Every GLB passes this asset gate (three.js `GLTFLoader.parse` of the clip file + matching rig):

| slug | nodes / meshes / materials / textures / skins | clips (s, samples, quaternion tracks) | angle at first/last vs defeat end (rad) | peak excursion chest / head / upperArmR (rad) |
|---|---|---|---|---|
| citizen | 20 / 0 / 0 / 0 / 0 | last_breath 1.60, 49, 19 · shame_writhe 1.70, 52, 19 | 0.00038 | .453 · .649 · .868  /  .494 · .605 · .818 |
| vanguard | 20 / 0 / 0 / 0 / 0 | same | 0.00065 | same |
| carnifex | 20 / 0 / 0 / 0 / 0 | same | 0.00052 | same |
| heir_female | 20 / 0 / 0 / 0 / 0 | same | 0.00038 | same |
| heir_male | 20 / 0 / 0 / 0 / 0 | same | 0.00038 | same |

- 20 nodes = 19 bones + armature root; no mesh nodes, no mesh / material / texture entries, no skins, `tris: 0`, `textures: []`.
- 57 total animation channels per clip (19 bones × translation/rotation/scale); the 19 `.quaternion` tracks cover every one of the 19 bones, none missing on the matching rig. Constant channels are collapsed by the exporter (force sampling on); quaternion tracks keep 49 / 52 samples at 30 fps.
- Angles at both ends are ≤0.00065 rad (contract ≤0.02) — float32 quantisation only; mid-clip peak excursions on `chest` / `head` / `upperArmR` are 0.45–0.87 rad (contract ≥0.25) within 0.15–0.80 s.
- Extra sanity (my node harness, clip + rig only — **not** a live-mixer measurement): forward kinematics head world Y rises **0.406–0.426 m** from baseline at t=0.45 s and sits **0.12–0.14 m below baseline at t=0.80 s** (`last_breath`) and 0.25–0.34 m below (`shame_writhe`). Baselines 0.8079–0.9230 m; at 0.45: 1.2212–1.3477 m. e.g. citizen `last_breath`: 0.8266 → 1.2463 (+0.420) → 0.6998 at 0.80. The overshoot is deliberately held past the defeat root angle from 0.57–1.08 s (`last_breath`) / 0.62–0.95 s (`shame`) so contact+0.35 s is below baseline; both clips settle to 0 delta by 1.32 s / 1.22 s and stay there to the last frame.

### Generator design (723 lines)

- `arena_lastbreath_clips.py` reads each rig GLB with `bpy.ops.import_scene.gltf`, deletes the importer's extra `Icosphere`/`BODY_<rig>` mesh objects, keeps only the single armature, authors two Actions from one additive pose-delta table, exports one GLB per rig (`use_selection=True`, `export_animations=True`, `export_animation_mode='ACTIONS'`, `export_skins=False`, `export_force_sampling=True`, `export_materials='NONE'`, `export_reset_pose_bones=True`), then re-imports/reads the exported JSON and fails loud (`LASTBREATH_FAILED`) on a missing bone, a wrong name/duration/sample count, a mismatch between exported and authored quaternions, an end pose off the defeat end pose, or a size over 120 KB.
- Pose math: glTF local rest quaternions (read from the rig JSON) are the Blender rest-local pose-bone quaternions directly. Desired glTF local = `makeQuaternion(rest, DEFEAT_END + Δ(t))`; Blender pose basis = `restLocal⁻¹ · qLocal`. The generated `last_breath` / `shame_writhe` deltas are piecewise smoothstep key tables on top of the `humanPose('defeat', 1)` angles; the script prints `LASTBREATH_OK <file> clips=2 tracks=19 bytes=…` per file, writes `/tmp/arena_lastbreath_report.json`, and `LASTBREATH_MANIFEST …`.
- Beat shape: 0–0.45 s rise (head/chest lift, hips push, knees draw), 0.45 s slam/flinch (root overshoot past −1.20 rad, arm overshoot), 0.55–1.15 / 0.75–1.25 arm-fall, heel drag, cover/peek/mortify keys, 1.15–1.60 / 1.25–1.70 settle to `DEFEAT_END` (frame 0 and last = end pose). `last_breath` keys are `rise`, `twist`, `arm_fall`, `heel` (shinR/footR) and `whip` (root/spine/chest/head/cape); `shame_writhe` keys are `rise`, `flinch`, `roll` (~0.25 rad away), `cover` (foreArmR/upperArmR), `peek`, `mortify`.
- Determinism: a clean rerun reproduces the same five SHA-256s byte-for-byte; manifest hashes and byte counts match disk; generator pin matches.
- Traps hit and fixed during the build: (1) Blender 5.3 `export_format` is a dynamic enum that reports `choices: []` — the script only validates enums with a non-empty runtime list; (2) slotted actions have no `action.fcurves` — fcurve access falls back to layer/strip/channelbag iteration; (3) action assignment uses `arm.animation_data.action = action` + `keyframe_insert('rotation_quaternion')`; (4) the imported rig's mesh objects must be removed or exported GLBs gain geometry.

## Wave-2 task

**Still open (not mine, not verified here):** the loader/runtime half of W2-LAST-BREATH-01 in the parent workstream — `verdictUrl` on the five humanoid `HIGH_RES_CAST_MODELS` entries and companion preload / track normalisation / validation / fallback (`src/components/world3d/livingCast.ts`), `playVerdictClip` / `releaseVerdictClip` + typing (`src/components/world3d/skinnedCastAnimation.ts`), scheduling at `strikeDelay − 0.45 s` and `data-arena-verdict-clip` / `-state` (`src/components/CombatArena3D.tsx`), the node asset test, the two E2E additions, the three 1440×900 proof PNGs, and the `docs/skeletal-cast-animation.md` subsection.

Notes for that half, from the measured data:
- Tracks are named `<boneName>.quaternion` and target exactly the 19 bones that exist on the matching rig; all five files are 56.8–57.0 KB (well under 120 KB), so loading is five small fetches with zero geometry/draw calls.
- Play `verdict_last_breath` on `slay` and `verdict_shame_writhe` on `humiliate`, starting at `strikeDelay − 0.45`; their last frame equals the held `defeat` end pose, so entry/release cross-fade should not pop.
- Clip-only FK check says head rise 0.406–0.426 m at 0.45 s and below baseline at 0.80 s for all five rigs — this should be re-measured through the live mixer (it is not a substitute for the E2E proof).
- `docs/skeletal-cast-animation.md` and the proof PNGs remain untouched by this seat.

## Confidence

**High** for the asset gate: three.js `GLTFLoader.parse` + raw GLB JSON + FK harness + `npm run asset:check` (exit 0) + on-disk hashes all agree on the numbers above; the generator is deterministic and self-verifying and fails loud.

**Unverified / limits:** no live app, no `<AnimationMixer>` playback in the app, no E2E suites, no `npm test`, no `npm run lint` (read-only seat for app code; no app/test files changed). No Khronos `gltf-validator` CLI is installed, so it was not run (spec says optional). No screenshots were rendered or read; the visual read of the raised body is the runtime seat's job. The FK head-Y numbers come from my own node harness, not the live `AnimationMixer`. `blender-modeling` skill was not loaded (only `lex-blender-world-art`). I did not touch or revert any concurrent peer edits; `git status` still shows the untracked `public/models/verdict/`, `scripts/blender/arena_lastbreath_clips.py`, `docs/blender/arena_lastbreath_manifest.json`, this report and other seats' files.
