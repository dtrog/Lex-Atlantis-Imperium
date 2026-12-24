# Wave 91 — Art Director Review

**Seat 06 · Art Director** (absorbs the merged seat 19, Asset Forge) · Wave 91 · 2026-12-24.
**HEAD read:** `3817920` at 2026-12-24 01:00:21 CET — the wave baseline, not moved. `git status` shows only concurrent wave bookkeeping (`.agents/skills/lex-gamedev-team/SKILL.md`, `docs/gamedev-team/README.md`, `scripts/gamedev-wave.mjs`, `src/game/gamedevWaveGate.test.ts`, untracked `docs/gamedev-team/wave-91/`). No code under review changed during this pass.
**Method:** read the current bytes at that HEAD and looked at the ten 1440×900 arena proof frames with `read_image`. Read-only seat: I ran no tests, builds or git writes; the 2,544-pass baseline in the wave plan is context, not my measurement.
**Scope:** fatality and humiliation staging as cinema — performance, beat timing, camera, silhouette, type, colour, crowd, gore — and the one asset the next wave should forge to unlock it.

## Verdict

**Conditional — B−. It works as a title card; it does not yet work as cinema.**

The verdict machinery is real and well-built: HUD cleared to full-bleed canvas (`CombatArena3D.tsx:4993-5047`), collision-checked verdict camera (`arenaVerdictCamera.ts:88-100`), distinct cheer and laugh choreography in the crowd (`arenaEnvironment.ts:131-142`), audio cue stacks, reduced-motion handling. The writing is sharp — *"The throne answers"*, *"The crowd roars — return to the arena"*, *"No blood is spilled. Spectacle rises."*

But the user is right: **the bodies do not act.** The condemned are corpses before the verdict is read (`CombatArena3D.tsx:3957-3965`, `3998-4003`), so the blow changes nothing on them; the 190 px / 156 px word takes the frame and covers the attacker's head or the wind-up silhouettes; the humiliation treatment breaks the project's own ink-first rule with a pink-violet gradient and a full-frame vignette. The scene is a caption on a still, not a performance.

Direction of travel: one authored human performance, one word placed off the subject, one reaction shot of the house. Nothing here needs a new engine, a new renderer or a softening overlay.

## Evidence inspected

- **Current bytes, HEAD `3817920`** (01:00:21 CET). `CombatArena3D.tsx` 7,437 lines: finisher effect `3581-4129`, strike beat `3945-4085`, title CSS `4993-5047`, overlay JSX `5048-5107`, slow-mo gate `2317-2325`, `FINISHER_HOLD_MS 1200` / `FINISHER_SLOWMO 0.4` `303-306`, `strikeDelay` / `resolveDelay` `3636-3637`.
- **`src/game/arenaFinisher.ts`** — 6 styles (`imperial`, `vanguard`, `maedchen`, `carnifex`, `gladiator`, `beast`); `FATALITY_ATTACK_DURATION = 1.2`, `FATALITY_ATTACK_START = 0.05`; contact fractions overhead `.56`, cleave `.55`, thrust `.48`, bite `.50`; per-style wind-up line, slash scale, burst count, cue stack.
- **`src/game/arenaVerdictCamera.ts`** 372 lines — two shots only: establish `{fov 44, rise .5, baseDistance 5.6}` and strike `{fov 36, rise .3, baseDistance 3.9}` (`:99-100`), radius cap 8.6 m, top-frustum clearance ≥14° / ≥4° (`:88-90`).
- **`src/components/scene3d/arenaEnvironment.ts`** 2,820 lines — crowd wave 2.6 s, band 0.16, lift 0.36 cheer / 0.29 laugh, flash bulbs 24, Imperator reaction 1.6 s, 140 laurel petals, 64 sand motes, instanced raised arms; `triggerCrowdWave('cheer'|'laugh')`.
- **`src/components/scene3d/arenaGearProps.ts`** 370 lines, primitive-built props (`addDiaper`, `addChicken`, `addPram`, `addPacifierScepter`, …) parented to rig bones.
- **`docs/civic-art-direction.md:27-30`** — rule 1 "Ink first … no screen wash, vignette or crosshatch blurs the render"; rule 2 gold; rule 4 cyan/violet only on holograms.
- **Tests:** `tests/e2e/arena-fatality.mjs`, `arena-humiliation.mjs` (both 166 lines): pass conditions are geometry and presence (word box ≥500×80, opacity ≥0.8, 3 props distinct, wave lift ranges, receipt copy) — no assertion about overlap, silhouette or palette.
- **Proof frames viewed (10, all 1440×900):** `arena-show-clean-live.png`, `arena-fatality-{windup,strike,strike-settled,restored}-live.png`, `arena-humiliation-{windup,strike,strike-settled,restored}-live.png`, `arena-trial-humiliation-live.png`.
- **Prior art:** `wave-87/06-art-director.md` (same palette objection; still unfixed in bytes at this HEAD), wave plan `00-wave-plan.md` (2,544 tests baseline, user report).

What the frames actually show: wind-up is a wide, level two-shot with a small eyebrow and one large serif decree — readable, quiet, the best moment of the sequence. At strike the gold/white *FATALITY* word and the diagonal white slash bar cover the attacker; the victim is supine and unchanged. In *HUMILIATION* five rows of text (eyebrow, word, prop list, duel line, glitch-displaced crowd quote) fill the top ~43 % of the frame and sit across the brazier and the props. Restored is the dashboard again: six fighter cards, 6 toolbar buttons, *THE VERDICT* panel, ~60 px figures on the sand.

## Findings

**AD-01 · P0 — The condemned are corpses before the verdict is read.**
At wind-up and at strike the fallen are in the same completed `defeat` pose they held at the end of the fight (fatality wind-up, humiliation wind-up vs. restored frames). `CombatArena3D.tsx:3957-3965` says it plainly — *"Do not play the upright hit clip here — even a flinch would stand a defeated actor back up"* — and `:3998-4003` skips the hit for any victim already in `defeat`. In humiliation `:3964` re-sets `defeat` on every target at strike. So the verdict has **zero physical effect on any body**: the death/decree is label plus VFX, and the one clip (`skinnedCastAnimation.ts:308-325`) is a single generic backward tip-over (root −1.20 rad, 1.25 s) shared by every humanoid. This is the root cause of "needs more animation work".

**AD-02 · P0 — The title block owns the frame, and covers the subject.**
`FATALITY` is `clamp(58px, 13vw, 190px)` at 1440 px and spans y≈120–270 over the standing attacker's helmet and shoulder (strike frame); the duel line sits on the white slash bar. `HUMILIATION` (`clamp(48px, 9.6vw, 156px)`) plus eyebrow, prop label, duel line and italic crowd line fill y≈85–390, covering the brazier flame and the top of the stage; the glitch blocks cut through the crowd sentence specifically ("The crowd roars with laughter — …") so the funniest line is the least legible. All blocks are `absolute top-[7vh]` / `top-[8vh]` (`:5058`, `:5067`), independent of where the actors project; no safe area exists.

**AD-03 · P1 — Humiliation breaks the written ink-first rule.**
`linear-gradient(180deg,#FFF6E6 0%,#FFE29A 30%,#FF9BD1 68%,#B44BD6 100%)` + `drop-shadow(0 0 32px rgba(255,130,210,0.8))` (`:5077`, `:5082`) plus a full-frame radial vignette to `rgba(34,8,34,0.5)` (`:5055`). `docs/civic-art-direction.md:27` forbids a screen wash/vignette; `:30` reserves violet/cyan for holograms. Pink-on-violet is the one palette in the game that reads as "birthday banner", not Rome; the fatality's gold→rust gradient is closer but still a glossy five-stop.

**AD-04 · P1 — No anticipation, no follow-through, no executioner performance.**
The wind-up window is `strikeDelay = 0.05 + 1.2 × impact` = **0.722 s** for overhead (0.626 s thrust, ≈0.71 s cleave): the attacker goes from `idle` (`:3695`) straight into the ordinary `overhead` attack variant stretched to 1.2 s (`:3933-3941`). In the wind-up screenshot the attacker's weapon is still low and the silhouette is neutral; the only apex is a 0.72 s blur. After contact there is no hold, no follow-through, no look at the victim — just a 1.95 s title settle (`:5013-5041`, keyframes `lex-fatality-slam` / `lex-humiliation-slam`) and a cut.

**AD-05 · P1 — The camera is coverage, not grammar.**
Two planner shots only: establish then a 0.72 s lerp to strike (fov 44→36, base 5.6→3.9, `arenaVerdictCamera.ts:99-100`). Both are slightly raised, level-ish two-shots of two same-scale figures against the gate wall; the victim is not isolated, the weapon is not crossed through frame, there is no low-angle hero view, no over-the-shoulder, no reaction shot. Safety constraints (radius 8.6, clearance 14°/4°) explain the caution but not the absence of a third shot.

**AD-06 · P1 — The house answers, but the cut never shows it.**
The crowd has the richest choreography in the game — per-seat wave travel, a 4-bounce out-and-back laugh with per-seat shake `sin(elapsed*31+phase)*0.052`, raised arms, 24 flash bulbs, an Imperator reaction (`arenaEnvironment.ts:125-172`). It fires at contact (`CombatArena3D.tsx:3991`, `:4035`) but the camera stays on the sand for the entire 2.67 s; in the frames it is only edge shimmer and, after restore, confetti. The second actor in the scene is never given a close-up.

**AD-07 · P1 — The shame props are primitives and lose the silhouette.**
The largest object in the humiliation frame is a plain white sphere for the diaper (~110 px between two torsos); the rubber-chicken heap reads as a beige lump fused with the body and sand; the gold sceptre is a stick with a cyan disc; the pram is a small wooden box mostly hidden behind a body in wind-up. All are built from `THREE` primitives in `arenaGearProps.ts:69-235`; none has authored form, texture, heraldry or a readable outline. At this camera distance "diaper" and "chicken" are not recognisable without the caption.

**AD-08 · P2 — Everything lands on the same beat.**
At `strikeDelay` one `beat()` fires the title slam (1.95 s, blur→slam) + flare, the slash arc (0.58 s), hit burst (30–34 particles), clash sparks, blood mist, a 2.6-strength shake, a 0.4× slow-mo to +1.7 s, a camera lerp, the crowd wave/laugh and the audio stack (`:3957-4083`); a shockwave ring follows at +0.46 s, a second at 0.46+ (`:4066`, `:4076`). Nothing is held back, so nothing reads as the accent.

**AD-09 · P2 — Restore is a different film.**
After 2.67 s the full dashboard slams back (`restored` frames): 9 buttons and a 6-card rail with truncated names (`VALERIUS …`, `RETIARIUS …`), *THE VERDICT* panel repeating the receipt in 15 px, three thumb buttons, and the arena from ~60 px-tall figures with confetti still falling. Spectacle 61/100 (fatality) vs 68/100 (humiliation) barely differentiates two very different shows; no closing image is held.

**AD-10 · P2 — The tests certify geometry, not direction.**
The E2E suites check that a word exists and is big, that a wave lifted, that three props exist. They passed while AD-01/02/03 are visible in their own captures. Add a head-position assertion and a title-box / subject-box intersection check to the same harness (see Wave-2 task) so the next regression is caught by a number, not by a human.

### Five visual directions, ranked

1. **FLAGSHIP — "The Last Breath": give the condemned a performance, then let the word land.**
   The fallen stirs during the wind-up (pushes onto a forearm, lifts the head — the arena holds its breath), the blow slams the body flat at contact with overshoot and one failing hand; during *humiliation* the same body flinches, turns its face away and shields itself as the props arrive. The title appears after the contact and sits off the body; +1.0 s the camera cuts to the house (direction 3). This is the only direction that answers the user's sentence directly, and it needs one authored asset (Merged seat 19) plus timing, not an engine.
2. **"One word, one line": type as plaque, not wash.**
   Delete the full-frame vignette; replace the five-stop gradient and magenta glow with one flat bone/gold fill; cut the humility stack from five rows to two (word + prop label); move the duel line into the receipt; let the crowd quote be spoken, not printed. Position the block from the subject's projected head so it never overlaps it. One file (`CombatArena3D.tsx:5048-5107`), immediate effect, removes AD-02 and AD-03 at once. Ship even if the flagship is delayed.
3. **"The house answers": make the crowd the second lead.**
   Add a third verdict shot (a 0.6–0.8 s low reverse angle into the tiers) and steer the existing cheer/laugh wave and flash bulbs to peak in it; give the instanced crowd a gesture vocabulary (cheer → fists up, laugh → pointing, thumbs-down / thumbs-up for the verdict), and cut to the Imperator's 1.6 s reaction on lethal verdicts. The choreography and the Imperator assets already exist — this is framing and one instanced arm variant.
4. **"Craft the shame kit": replace the primitives with authored objects.**
   A Blender/GIMP prop family for the three most-used humiliations — a carved "RIDICULUS" placard, a stitched ivory diaper/yoke with brass pins, a gilded pacifier-sceptre with a laurel collar, a lion-crested wooden pram — one 1–2K atlas graded in GIMP. Mid-cost; big for the comedy legibility; alternate asset if the clip export stalls.
5. **"Blood as punctuation, light as judgment."**
   One breath of darkness before the blow (torches dip 0.25 s), then a single warm key on the victim against a cold cyan rim, one directional arterial arc, one pool, no red glow; keep shake ≤1.0 and slow-mo at the settle only. Uses existing lighting and pool caps (16) — low cost, makes the frame filmic rather than arcade.

## Wave-2 task

### W2-LAST-BREATH-01 — authored verdict-reaction clips for the five humanoid rigs

**Goal.** Give the condemned a body performance on the strike beat without owning a new engine. Ship a small, Blender-authored, data-only clip set (`verdict_last_breath` for the fatal verdict, `verdict_shame_writhe` for humiliation) that plays on the *existing* skinned humanoids: the fallen pushes up during the wind-up, is knocked flat at contact (or flinches and hides during humiliation), then settles back to the same held `defeat` pose. No new meshes, textures, materials or draw calls; the procedural `defeat` stays as fallback.

**Files (write scope).**
- `scripts/blender/arena_lastbreath_clips.py` — new generator (spec in Merged seat 19).
- `public/models/verdict/arena_lastbreath_{citizen,vanguard,carnifex,heir_female,heir_male}.glb` — new, five files, two clips each.
- `docs/blender/arena_lastbreath_manifest.json` — new provenance manifest.
- `src/components/world3d/skinnedCastAnimation.ts` — clip typing, `playVerdictClip` / `releaseVerdictClip`.
- `src/components/world3d/livingCast.ts` — companion clip load, track normalisation/validation, failure fallback, library passthrough.
- `src/components/CombatArena3D.tsx` — schedule the clip before contact, release at resolve, expose `data-arena-verdict-clip` / `-state`.
- `src/game/arenaVerdictClips.test.ts` (new; or the matching block in `skinnedCastAnimation.test.ts`), `tests/e2e/arena-fatality.mjs`, `tests/e2e/arena-humiliation.mjs`, `docs/skeletal-cast-animation.md`.
- New proof frames: `docs/screenshots/arena-lastbreath-rise-live.png`, `arena-lastbreath-strike-live.png`, `arena-shame-writhe-live.png`.

**Acceptance (measurable).**
1. **Asset / GLB.** A node test parses all five GLBs with `GLTFLoader.parse` (same helper as `skinnedCastAnimation.test.ts:18-32`): 0 meshes, 0 materials, 0 textures, 19 bone nodes; exactly two animations named `verdict_last_breath` (1.60 s ±0.02) and `verdict_shame_writhe` (1.70 s ±0.02); ≥16 `.quaternion` tracks per clip, every target a bone that exists on the matching rig; first and last sample within **0.02 rad** of that rig's procedural `defeat` end pose (per-bone quaternion angle); peak excursion on `chest` / `head` / `upperArmR` **≥0.25 rad** during 0.15–0.80 s, and ≤0.02 rad at both ends. `npm run asset:check` reports 0 mismatches; manifest records actual bytes and sha256; **each file ≤120 KB, five files ≤600 KB**.
2. **Runtime.** The existing "no baked animations" assertion for the nine rigged GLBs (`skinnedCastAnimation.test.ts:41-58`) stays green, unedited in intent. Clips attach only to the five humanoid ids; quads and low-res procedural rigs keep their `defeat`. Clip fetch or validation failure logs `[living-cast] verdict clips failed; procedural defeat remains`, sets `data-arena-verdict-clip="fallback"`, and the arena plays exactly as today. `HighResCastLibrary.dispose()` stops/uncaches the verdict actions; no new geometry to dispose.
3. **E2E / visual.** Both existing suites pass plus: ~0.20 s before contact the container reports `data-arena-verdict-clip="last_breath"` (or `"shame_writhe"`) and the condemned **head bone sits ≥0.25 m (world Y) above its wind-up baseline**; at contact +0.35 s it is below the baseline. The fixed 1440×900 crop around the victim bbox shows **≥2 % of pixels changed by >24/255** between the baseline and rise frames. Operator reads the three new PNGs: the body is visibly raised from the sand in the rise frame, flat in the strike frame, and no clip is visible. *(The 0.25 m / 2 % numbers are the acceptance contract; if a small victim rig clears <0.25 m, tune the constant once in the contract, not per run.)*
4. **Gates.** `npm run lint`; `npm run asset:check`; focused `npm test`; `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/run-e2e.mjs --filter="arena-fatality|arena-humiliation|skeletal-arena"`.

**Out of scope.** The nine rigged GLBs and their export flags; title layout, gradient, vignette and copy (the runner-up below); a third camera/crowd reaction shot; quadruped clips; combat rules, AP, spectacle scoring, crowd choreography, audio; new textures or image-gen plates.

**Runner-up — W2-TYPE-PLAQUE-01 (cheap, ship first if slots are tight).** In `CombatArena3D.tsx:5048-5107`: remove the full-frame radial vignette (`:5055`); replace the pink-violet gradient and magenta drop-shadow with a flat bone/gold fill; reduce the humiliation stack to two rows (word + prop label), moving duel/crowd lines into the receipt; place the block from the victims' projected heads. Acceptance: title block bottom ≤34 % of viewport height at 1440×900 (now ≈43 %); no title box intersects the attacker/victim head boxes; title pixel sample has no hue 280–330° above 0.5 saturation; re-capture the four `arena-{fatality,humiliation}-*-live.png` frames.

## Merged seat 19 — Asset Forge

**Asset: "The Last Breath" verdict clip family** — five armature-only GLBs, two hand-keyed skinned clips each, for the five humanoid high-res rigs (`citizen`, `vanguard`, `carnifex`, `heir_female`, `heir_male`). One operator, Blender 5.3.1 only; **no GIMP or image-gen input** (nothing to texture). This is the only asset that turns AD-01 from a sentence into motion for zero triangles and zero draw calls; a prop kit (direction 4) is the fallback if the export path stalls.

**Why clips live next to the rigs.** All nine rigged GLBs pin `animations.length === 0` and one skin/one mesh (`skinnedCastAnimation.test.ts:41-58`); `export_animations=False` everywhere in `scripts/blender/`. We keep those files untouched and ship **separate, mesh-free clip GLBs** under `public/models/verdict/`. Authoring is per rig because the glTF channels carry absolute local rest-relative rotations and the five humanoids have different rest limb directions; never share one clip across rigs.

### Generator and bill of materials

- **Generator:** `scripts/blender/arena_lastbreath_clips.py` (new, ~250–350 lines). Run headless: `blender_run kind=headless script_file=scripts/blender/arena_lastbreath_clips.py` (or `blender -b -P …`). It imports each `public/models/rigged/<source>_rigged.glb` **read-only**, takes the 19-bone armature, authors two Actions from a shared pose table (`root, pelvis, spine, chest, neck, head, cape, upperArmL/R, foreArmL/R, handL/R, thighL/R, shinL/R, footL/R`), and exports one armature-only GLB per rig with `use_selection=True, export_animations=True, export_skins=False`. Read the exporter's enum identifiers at runtime rather than hard-coding (`bpy.ops.export_scene.gltf.get_rna_type().properties`); assign the Action to the armature's `animation_data.action` before each export and check the resulting GLB JSON has the expected two animation names. The script prints `LASTBREATH_OK <file> clips=2 tracks=… bytes=…` per file and writes `/tmp/arena_lastbreath_report.json`; it fails loud on a missing bone, a wrong duration, or a clip whose first frame differs from the defeat end pose.
- **Pose convention.** Reproduce `makeQuaternion` (`skinnedCastAnimation.ts:457-465`) and its "rest-world X/Y/Z mean pitch/twist/roll" convention (`:467-468`): the numbers are deltas on top of each bone's rest orientation. The clip's first and last keys equal the procedural held `defeat` end pose (`humanPose('defeat', 1)` — `:308-325`: root −1.20 rad, pelvis .15, spine (.20,.08,.06), chest (.16,.10,.06), neck .18, head (.20,.12,.12), upperArmL/R, foreArmL/R, thighL/R, shinL/R, cape). Because `defeat` is already clamped when the clip starts/finishes, frame 0 and the last frame are pixel-equivalent to the held pose — no pop on entry or release.
- **Durations are fixed to the existing beat, not the reverse.** `strikeDelay = 0.05 + 1.2×impact` is 0.626–0.722 s across styles; start the clip at **`strikeDelay − 0.45 s`** (≥0.17 s after the verdict is chosen) so its **contact beat at 0.45 s** lands on the real blow. Clip end = contact +1.15 s (last breath) or +1.25 s (shame), inside the existing 1.95 s post-strike hold (`resolveDelay = strikeDelay + 1.95`). No finisher timing constant changes.

| Clip | Verdict | Length (30 fps) | Contact beat | Beats (seconds) |
|---|---|---|---|---|
| `verdict_last_breath` | `slay` / fatality | **1.60 s** (48 f) | **0.45 s** | 0–.45: stirs, pushes onto left forearm, lifts head (max at .42–.45); .45–.55: slammed flat — root back past the defeat end rotation, head/arm overshoot; .55–1.15: right arm falls, one heel drags; 1.15–1.60: settle to the defeat end frame. |
| `verdict_shame_writhe` | `humiliate` | **1.70 s** (51 f) | **0.45 s** | 0–.45: pushes to elbows, looks at what is coming; .45–.75: props land — flinch, roll ~0.25 rad away, forearm over the face, one leg kicks; .75–1.25: peeks at the cavea, mortified head drop, arm falls; 1.25–1.70: settle to the defeat end frame. |

- **Budget (hard):** per GLB — nodes 19 bones (+ armature root), meshes **0**, triangles **0**, materials **0**, textures **0**, animations 2, quaternion tracks **≥16 per clip** (target 19 = all bones), 49 / 52 samples at 30 fps, **≤120 KB** (expected 40–80 KB); five files **≤600 KB** total; draw calls/new geometries **0**; runtime cost one `AnimationMixer` action per active humanoid (already exists). Any file over budget fails the asset test.

### Manifest, provenance and docs

- New `docs/blender/arena_lastbreath_manifest.json`, schema `lex-atlantis.arena-lastbreath-clips.v1`, `generator: "scripts/blender/arena_lastbreath_clips.py"`, `generatorSha256` (so `scripts/asset-provenance.mjs` sees no `missing` entry), `blender: "5.3.1"`, and per file: `path`, `bytes`, `sha256`, `sourceRig {path, sha256}` (the sha of the read-only rigged GLB it was authored from), `clips [{name, seconds, frames, fps: 30, tracks, contactSeconds: 0.45}]`, `tris: 0`, `textures: []`.
- Rebuild recipe: rerun the generator → `node scripts/asset-provenance.mjs` (0 mismatches) → focused test. `docs/blender/living_cast_manifest.json` is not touched. Add a short "Verdict reaction clips" subsection to `docs/skeletal-cast-animation.md` (paths, clip names, fallback, rebuild); keep its doc-parity tests green. Screenshots live under `docs/screenshots/` as review evidence only.

### Loading, playback, disposal, fallback

- **Load.** Add `verdictUrl` to the five humanoid entries of `HIGH_RES_CAST_MODELS` (`src/components/world3d/livingCast.ts:24-34`). `HighResCastLibrary.preload()` starts the companion GLB load beside the rigged model; when both settle, normalise every track to `<boneName>.quaternion`, keep only targets that exist on that rig, drop the clip (warn) if coverage is incomplete, and attach via `SkinnedCastClips.verdictClips?: Partial<Record<'last_breath'|'shame_writhe', AnimationClip>>`. `gltf.animations` from the rigged nine are still never read.
- **Play.** `SkinnedCastAnimator` gains `playVerdictClip(name)` (cross-fade 0.12 s, loop once, `clampWhenFinished`, hold last frame) and `releaseVerdictClip()` (fade back to controller state over 0.18 s). `HighResCastLibrary` exposes `playVerdictClip(ownerRoot, name)` / `releaseVerdictClip(ownerRoot)`. `CombatArena3D` calls it through `ctx.highResCast` on each humanoid cine victim on a `beat(Math.max(0, strikeDelay - 0.45), …)`; the resolve beat releases. Only one verdict clip may run per actor; a second call is ignored. No state changes to `ActorAnimController` — the override sits above the controller, so 'defeat' remains the truth for logic.
- **Dispose.** The animator's `dispose()` stops and uncaches verdict actions and the mixer; the library drops clip references with the model. Clip GLBs own no geometry/textures (verified by the 0-mesh assertion), so the mesh dispose path is unchanged.
- **Fallback (non-negotiable).** Clip fetch error, JSON/GLB parse error, missing bone, wrong duration or first-frame mismatch → one `console.warn('[living-cast] verdict clips failed; procedural defeat remains', id, error)`, mark that rig's verdict clips failed, `data-arena-verdict-clip="fallback"`, `playVerdictClip` returns `false`. The existing procedural six clips and the whole verdict effect run unchanged. Low-res procedural rigs and the two quadrupeds never play these clips. Reduced motion: the clip is subject performance, not camera, so it still plays; the existing slow-mo gate handles speed.
- **Observability for E2E.** Container attributes `data-arena-verdict-clip` (`last_breath` | `shame_writhe` | `fallback` | absent) and `data-arena-verdict-clip-state` (`idle` | `playing` | `held`), written next to the existing `data-arena-verdict-fallen` report.

### Asset acceptance (for the build)

1. **Parse gate:** node test via `GLTFLoader.parse` as above — header/length check (`skinnedCastAnimation.test.ts:18-22`), 0 meshes, 0 materials, 2 animations, durations, track coverage, first/last-frame ↔ procedural `defeat` match (0.02 rad), peak excursion ≥0.25 rad. Khronos `gltf-validator` is not vendored; if the operator has the CLI, run it as an extra, not as the gate.
2. **Provenance gate:** `npm run asset:check` → 0 mismatches and no new missing generator/digest entries; manifest bytes/sha match disk; each file ≤120 KB.
3. **Runtime proof:** a live mixer on a real citizen rig (loaded from the GLB) plays `last_breath` over the held `defeat`, the head bone's world Y rises ≥0.25 m around 0.45 s and returns to baseline by the end; removing the clip file reproduces today's behaviour with `fallback` logged once.
4. **Picture:** three 1440×900 PNGs as named in the W2 task; victim crop pixel diff ≥2 % (>24/255) between baseline and rise frames; operator reads them and sees a body, not a caption.

*Build risk, stated plainly:* this would be the first `export_animations=True` export in the repo and Blender 4.4+ action-slot naming is the one unknown. Timebox the export to one sitting: if it is not deterministic, land the same key tables as code on `SkinnedCastClips.verdictClips` (the playback, tests and acceptance above are unchanged) and keep the Blender GLB for the following pass. The art direction does not depend on which side of that line the data lives.

## Confidence

**High** on what the frames show and on the code paths cited (headings, line refs and constants read at HEAD `3817920`, 01:00:21 CET). **Medium-high** on the W2 plan: the clip/loader design is consistent with the existing six-clip animator and the separate-file option keeps the nine-rig test untouched; no build was run to prove it.

**Unverified.**
- I did not run the app, E2E suites or `npm test`; "2,544 pass" is the wave-plan baseline. Pixel coordinates and the "~43 % of frame height" figure are read from the 1440×900 PNGs by eye, not from `getBoundingClientRect`.
- No empirical test of a Blender armature-only animation export, its track naming after `GLTFLoader`, or the 30 fps byte size; the 40–120 KB and 0.25 rad / 2 % figures are design budgets to be confirmed by the W2 build.
- The `verdict_last_breath` / `verdict_shame_writhe` readings depend on the `defeat` end-pose values at `skinnedCastAnimation.ts:308-325` staying unchanged; if that clip is retimed, the generator's frame 0/last keys must be re-derived.
- Whether all five selected victims are always high-res (`skeletalModelId`) in live shows was not traced; low-res and beast victims will legitimately keep the fallback.
- No live-player reaction, audio balance, or performance measurement; the crowd-reaction shot and prop-kit ideas are eye-tested on stills only.

Only file written is this report. No app/tests/git changes.
