# Skeletal Cast Animation: Bone Motion from the Palace to the Sand, Skirmish and Track

> **Later pass:** two further skinned heirs (`heir_female` and `heir_male`, 19 bones each) now join the cast, with sexed Mädchen/Unterkind routing and a new Domus portrait. See [heir identity and rigged heirs](heir-identity-and-rigged-heirs.md).

The high-resolution cast now moves with real skeletons. All seven character and beast exports were re-exported with a skinned mesh and a joint hierarchy, and the living city, the Amphitheatrum, the turn-based battle arena and the Ludi Cursus all drive those skeletons from the same six-clip vocabulary. This is a later pass over the cast described in [the high-resolution cast guide](living-cast-arena.md).

## 1 · Seven rigs and six reusable clips

The runtime URLs now point at `public/models/rigged/*_rigged.glb`; the earlier unrigged files remain at their original paths as the source assets. Each rigged file contains skinned primitive geometry, `JOINTS_0` and `WEIGHTS_0` vertex attributes, one skin, and no baked animation clips. Humanoids have 19 bones; the hound and lion have 20.

| Runtime model | Rigged export | Skeleton |
| :--- | :--- | ---: |
| Citizen | `civic_citizen_rigged.glb` | 19 bones |
| Vanguard / Mädchen | `madchen_vanguard_rigged.glb` | 19 bones |
| Executioner / Imperator source | `executioner_carnifex_imperii_rigged.glb` | 19 bones |
| Chancery scribe | `chancery_scribe_rigged.glb` | 19 bones |
| Medicus mentis | `psychiatrist_medicus_mentis_rigged.glb` | 19 bones |
| Molossian war hound | `sovereign_hound_highres_rigged.glb` | 20 bones |
| Arena lion | `arena_lion_highres_rigged.glb` | 20 bones |

`src/components/world3d/skinnedCastAnimation.ts` builds six clips named **idle, move, attack, block, hit** and **defeat** from real bone names rather than the mesh root. `buildSkinnedCastClips(root, kind)` writes quaternion tracks targeting the humanoid or quadruped joints (for example head, forearms, thighs, tail and jaw). Durations are 4.0, 0.9, 0.64, 0.9, 0.44 and 1.25 seconds respectively. Idle, move and block loop; attack, hit and defeat are one-shot clamp-when-finished clips.

`SkinnedCastAnimator` owns an `AnimationMixer` and follows an existing controller's `getState()` result. A state change cross-fades into that clip; an unchanged state is not restarted every frame. Its `update(dt, reducedMotion)` returns the sample-bone angle delta so the runtime can prove movement numerically. Reduced motion lowers the sampled motion (covered by the hound/mixer test) instead of freezing the skeleton outright.

`HighResCastLibrary` loads the rigged GLBs once, clones them with `SkeletonUtils` so each clone gets its own skeleton, and keeps a registry of live animators. `registerAnimator`, `pruneAnimators` and `updateAnimations` return `animatorCount`, `animatedBones`, `movingCount`, `maxBoneStep` and a `states` histogram. `src/components/scene3d/actorAnimator.ts` exposes the controller on the rig root so the shared animator can read it; existing rig movement, facing, attacks and state machines remain the source of truth.

## 2 · Where the bones are driven

- **Living city and Amphitheatrum (ImperiumWorld3DView).** Every high-res actor clone gets a skinned animator. The arena duel simulator now steps every frame and maps its seven phases (idle stance, approach, Mummillo slash, Retiarius thrust, lion pounce, finisher, respawn) into controller states. Spectators and the crowned Imperator also react with gestures; the existing combat VFX manager receives slash arcs, hit bursts, rings and callouts.
- **Turn-based battle arena (CombatArena3D).** The skinned high-resolution cast replaces the procedural actors for the nine eligible actors in the default Covert Regulator Strike skirmish. `skeletalModelForCombatUnit` picks citizen, vanguard, executioner or hound/lion; `canonicalRoleGender` (see [arena clarity and full-screen battles](arena-clarity-and-fullscreen.md)) picks the correct Mädchen/vanguard body. Existing move, attack, hit, block and defeat state calls now drive the same mixer.
- **Ludi Cursus (RaceTrack3D).** Race entrants, Imperator, hound and the hidden hazards receive the same skinned cast. `skeletalModelForRaceEntrant` maps a horned, oversized or hybrid beast to the lion, otherwise the hound; slaves use the executioner, spouse/hybrid humans the vanguard, and the rest the citizen. Heights (metres × rig scale) are lion 2.03, hound 1.70 and humanoid 1.85.

## 3 · Real-browser measurements

![The live Amphitheatrum with the lion mid-pounce on the skinned high-resolution cast](screenshots/arena-skeletal-duel-live.png)

The dedicated `tests/e2e/skeletal-arena.mjs` run sampled the live arena for a full cycle. It saw all seven phases, 250 skinned meshes in the arena group, 50 world skeletal animators, 20 bones, and all six clip names (idle, move, attack, block, hit, defeat). Both human gladiators attacked and were hit; the lion attacked; the bout counter advanced. The screenshot above was captured while the lion was in its skinned lunge, with the pouncing beast, target reaction and callout layered together.

![The turn-based battle after Valerius moves and strikes with Imperial Carbine](screenshots/battle-skeletal-attack-live.png)

`tests/e2e/skeletal-battle.mjs` boots a normal skirmish, waits for the skinned cast (9/9 eligible/applied, 168 skinned meshes, 9 animators, 20 bones), moves Valerius from tile [0,2] to the empty Stone tile [1,2], and fires ability 1 at the Compliance Enforcer at [4,2]. It reads the bone-driven states after each action: **idle → move → attack + hit**, and samples a maximum bone step of **0.03008**. The screenshot is taken after the strike, when the Enforcer's health has dropped from 66 to 37.

![Ludi Cursus in progress with all eleven high-resolution racers and hazards on the skinned cast](screenshots/race-skeletal-live.png)

`tests/e2e/skeletal-race.mjs` launches Ludi Cursus from Polity → Arena → Ludi Cursus. It measured 11/11 eligible/applied, 154 skinned meshes, 11 animators, 20 bones, initial states **idle 6 / move 5**, all 11 animators moving with a maximum bone step of **0.16363**, and saw the event through to its official finish. Its screenshot is captured during the live race, not on the results dialog.

The shared diagnostics are DOM-visible but presentation-only: the world canvas exposes `data-highres-skeletal-animators`, `-bones`, `-moving`, `-motion` and `-states`; the arena exposes `data-arena-skeletal-meshes` and `data-arena-skeletal-state`; the battle and race hosts expose their `data-battle-skeletal-*` and `data-race-skeletal-*` counters plus eligibility and applied counts. They are updated from the evaluated bone transforms; no save schema, combat rule or movement rule was changed for this pass.

## 4 · Verification and limits

- Full suite: `npm run lint && npm test` — **2,297 tests, 2,297 pass, 0 fail**. The new `src/game/skinnedCastAnimation.test.ts` has six tests that parse all seven real GLBs, verify the skins, joint names, weights, clip tracks and durations, exercise every state through both human and quadruped animators, compare reduced motion and cover library register/prune/dispose. `src/game/livingCast.test.ts` now accepts the rigged URLs and checks the runtime markers.
- Real-Chrome scripts to rerun: `node tests/e2e/skeletal-arena.mjs`, `node tests/e2e/skeletal-battle.mjs` and `node tests/e2e/skeletal-race.mjs`. Use `CIVIC_E2E_BUILD=1` on the first run after editing source. The earlier world coverage proof, `tests/e2e/highres-cast-arena.mjs`, also asserts skeletal animators, bones, moving count and histogram consistency.
- **Limits.** Clips are generated quaternion tracks from named joints, not motion-capture footage. Vertices are rigidly skinned to anatomical joints (no soft weight blends), the skeletons have no finger bones and there are no morph targets, cloth simulation or skinned secondary cloth; the existing coat/cape piece follows the mounted body and shared materials. "Animated" here means evaluated `SkinnedMesh` bone transforms and measured bone steps, not a claim of per-vertex hand shaping. Race sampling is a real but short window; hazards may be defeated before the sampling interval, so not every clip is necessarily observed in every run. Native top-layer fullscreen is covered separately in the arena clarity guide; it remained unverified in headless Chrome.

## 5 · Verdict reaction clips

The verdict cinematic layers a seventh and eighth clip over the held `defeat` pose for the five humanoid models that can stand condemned in the arena. Each companion GLB is armature-only (19 humanoid bones, 20 nodes, no meshes, materials, textures or skins) and carries two clips: **`verdict_last_breath`** (1.60 s — a push up from the sand and a collapse) and **`verdict_shame_writhe`** (1.70 s — a squirming plea under the crowd's mockery). Files live in `public/models/verdict/` and are listed in `docs/blender/arena_lastbreath_manifest.json`; the beasts (`sovereign_hound`, `arena_lion`) and the non-arena humanoids keep their procedural `defeat`.

| `HIGH_RES_CAST_MODELS` id | Verdict companion (56.8–57.0 KB) |
| :--- | :--- |
| `civic_citizen` | `public/models/verdict/arena_lastbreath_citizen.glb` |
| `madchen_vanguard` | `public/models/verdict/arena_lastbreath_vanguard.glb` |
| `executioner_carnifex_imperii` | `public/models/verdict/arena_lastbreath_carnifex.glb` |
| `heir_female` | `public/models/verdict/arena_lastbreath_heir_female.glb` |
| `heir_male` | `public/models/verdict/arena_lastbreath_heir_male.glb` |

`verdictUrl` on those five `HIGH_RES_CAST_MODELS` entries points at the companion; `HighResCastLibrary.preload` fetches it alongside the rigged GLB. `prepareVerdictClips` strips the exporter's translation/scale tracks, keeps the 19 `.quaternion` tracks (all 19 rig bones, clipped to the GLB duration), and refuses a file whose first/last pose strays more than 0.02 rad from the `defeat` end pose. `SkinnedCastAnimator.playVerdictClip(name)` overlays the clip as a one-shot clamp-when-finished action about 0.45 s before contact (`strikeDelay − 0.45`), stepping it in show time even through the finisher/humiliation slow-motion, and holds its last frame until `releaseVerdictClip` on restore. The clip is not slowed by reduced motion.

If a companion is missing or fails validation, the library logs **`[living-cast] verdict clips failed; procedural defeat remains`** and the arena keeps the existing six-clip `defeat`; it then reports `data-arena-verdict-clip="fallback"`. While the overlay lives, the arena exposes `data-arena-verdict-clip` (`last_breath` / `shame_writhe` / `fallback`), `data-arena-verdict-clip-state` (`idle`, `playing`, `held`), `data-arena-verdict-head-y`, `data-arena-verdict-head-baseline` and `data-arena-verdict-victim-rect` (the victim's screen box for the crop check); all are cleared on restore.

Measured in real Chrome (`tests/e2e/arena-fatality.mjs`, `tests/e2e/arena-humiliation.mjs`): the condemned head rises from a 0.84 m wind-up baseline to 1.099 m / 1.114 m (≥ 0.25 m) while `last_breath` / `shame_writhe` is `playing` in the wind-up, falls below the baseline after contact, and the fixed victim box changes 48.9 % / 52.1 % of pixels (> 24/255) between the wind-up baseline and the rise frames. Build the clips with `scripts/blender/arena_lastbreath_clips.py` (Blender headless, see [the asset report](gamedev-team/wave-92/04-lastbreath-clips.md)), then `npm run asset:check` (0 mismatches) and the focused tests. Proof frames: [arena-lastbreath-rise-live.png](screenshots/arena-lastbreath-rise-live.png), [arena-lastbreath-strike-live.png](screenshots/arena-lastbreath-strike-live.png), [arena-shame-writhe-live.png](screenshots/arena-shame-writhe-live.png).
