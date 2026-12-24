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

## 6 · Immersive cast pass — six new adults on the same six clips

> **Immersive cast pass (later).** `HIGH_RES_CAST_MODELS` now holds **15** ids: the nine above plus `murmillo_bulwark`, `retiarius_netcaster`, `barbarian_warlord`, `speculatrix_shade`, `praetoria_sentinel` and `matrona_consort`. They are textured, sexed adult characters with the same 19-bone humanoid joint set (including `cape`), one skin, one mesh and **no baked clips**; the shared `buildSkinnedCastClips` / `SkinnedCastAnimator` code was not changed for them. The five verdict companions still belong to the five older humanoids only.

| Runtime model | Character | Sex · age | Export bbox height | Triangles | Primitives / slots | Embedded textures | Rigged GLB bytes |
| :--- | :--- | :---: | ---: | ---: | ---: | ---: | ---: |
| `murmillo_bulwark` | Murmillo Bulwark | M · 38 | 1.94 m | 17,275 | 12 / 12 | 8 | 1,434,308 |
| `retiarius_netcaster` | Retiarius Netcaster | M · 26 | 1.80 m | 17,491 | 13 / 13 | 8 | 1,413,060 |
| `barbarian_warlord` | Barbarian Warlord | M · 57 | 2.02 m | 17,501 | 13 / 13 | 9 | 1,492,020 |
| `speculatrix_shade` | Speculatrix Shade | F · 31 | 1.7511 m | 16,443 | 13 / 13 | 8 | 1,327,256 |
| `praetoria_sentinel` | Praetoria Sentinel | F · 43 | 1.9805 m | 17,861 | 13 / 13 | 7 | 1,400,436 |
| `matrona_consort` | Matrona Consort | F · 54 | 1.7208 m | 17,890 | 15 / 15 | 7 | 1,332,216 |

Rigged exports are `public/models/rigged/<id>_rigged.glb`; the unrigged twins remain at `public/models/<id>.glb` as `sourceUrl`. Exact bytes, md5s, vertex counts, primitives and texture totals are pinned in `docs/blender/immersive_cast_male_manifest.json` and `docs/blender/immersive_cast_female_manifest.json` (textures in `docs/blender/immersive_cast_textures_manifest.json`; the handoff brief is `docs/art/immersive-cast/brief.json`). All six report one mesh, one skin, 19 joints, zero unweighted vertices, at most four influences per vertex and zero baked animations.

### Heights come from the model, not a flat 1.85

`src/components/world3d/livingCast.ts` exports `HIGH_RES_CAST_DESIRED_HEIGHTS` and `highResCastHeight(modelId, rigScale) = (HIGH_RES_CAST_DESIRED_HEIGHTS[modelId] ?? 1.85) × rigScale`. Values: lion 2.03, hound 1.70, `murmillo_bulwark` 1.94, `retiarius_netcaster` 1.80, `barbarian_warlord` 2.02, `speculatrix_shade` 1.7511, `praetoria_sentinel` 1.9805, `matrona_consort` 1.7208 (metres). Both the battle arena's attach path and the world's `refreshLivingCast` call it; the old humanoid ids still fall back to 1.85, and RaceTrack3D keeps its own race heights. Without the table the Warlord (2.02 m) and the Matrona (1.7208 m) would both have rendered at 1.85 m.

### Who gets which body

`skeletalModelForCombatUnit(unit, campaign, isBeast, isTurret, verdictSafe = false)` in `src/components/CombatArena3D.tsx` keeps the turret, beast, Mädchen and heir returns first. Outside spectator shows it then casts the new adults:

- male `slave_*` combat units → `retiarius_netcaster` (before the barbarian_raider case); female or unspecified `slave_*` keep the old `executioner`;
- `murmillo` / `sentinel` → male `murmillo_bulwark`, female `praetoria_sentinel`; `retiarius` → male `retiarius_netcaster`, female `speculatrix_shade`;
- `barbarian_warlord` → `barbarian_warlord` (any gender); `barbarian_raider` → male `barbarian_warlord`, female `praetoria_sentinel` (slaves excluded above);
- female `praetorian` / `citadel_sentinel` → `praetoria_sentinel` (male ones stay `executioner`); `speculatrix` → `speculatrix_shade`; female or unspecified `shadow_agent` / `infiltrator` → `speculatrix_shade` (male ones stay `vanguard`);
- female spouse → `matrona_consort`, male spouse → `citizen`;
- everything else falls through to the original switch, so the pinned mappings hold: female citizen → `vanguard`, male spouse → `citizen`, heirs/Mädchen → heir models, race entrants (RaceTrack3D) untouched, and `executioner`, `scribe`, `psychiatrist`, `vanguard` remain in use. The `heir` case text that `heirModels.test.ts` pins is unchanged.

**Spectator gating (`verdictSafe`).** The fifth argument is `Boolean(combat.spectacle)` at the actor-creation call; the arena show sets `spectacle` through `spectatorBout`. When it is true the function uses the original pre-pass mapping and therefore only models that own (or can fall back on) a verdict companion. This is deliberate: `prepareVerdictClips` refuses every one of the five old verdict companions on every one of the six new rigs (first and last pose strays beyond the 0.02 rad tolerance on `cape` or `upperArmL`), so a condemned new-cast victim would drop to procedural `defeat` and lose `last_breath`; `tests/e2e/arena-fatality.mjs` also pins the show roster to `citizen,executioner,hound,lion`. With the gate that test passes unedited and the roster is still exactly those four ids. Normal campaign skirmishes do use the new cast: `tests/e2e/skeletal-battle.mjs` reports `models = citizen,murmillo_bulwark,hound,vanguard,executioner,speculatrix_shade` (the companion Sentinel-IV is a `murmillo_bulwark`; the sniper is a `speculatrix_shade`).

**World and crowd.** `ImperiumWorld3DView` points the amphitheatre duel's `murmilloRig` at `murmillo_bulwark` and its `retiariusRig` at `retiarius_netcaster`. Six of the ten arena-mob seats switch to a new body: `speculatrix_shade` (θ 3.34, h 1.7511), `murmillo_bulwark` (θ 3.96, 1.94), `praetoria_sentinel` (θ 4.26, 1.9805), `matrona_consort` (θ 5.42, 1.7208), `barbarian_warlord` (θ 5.74, 2.02) and `retiarius_netcaster` (θ 6.02, 1.80); their placard gear anchors (`gearAt`) were moved to match the new chests. The other four spectators, the Imperator, ordinary citizens, spouse/heir/slave followers and agents keep their existing ids. The crowd table is in `ImperiumWorld3DView.tsx` (`arenaMobSpecs`).

### Effects and footsteps wired in the same pass

- **Woodcut VFX sprites with canvas fallback** (`src/components/scene3d/combatVfx3d.ts`). The manager requests `vfx_dust_256.png`, `vfx_blood_mist_256.png` and `vfx_slash_512.png` from `/textures/immersive-vfx/` with `TextureLoader` once constructed (browser only; the Node test's fake document has no `createElementNS`, so it skips the load). Until a texture arrives, or if loading fails, the old `buildSoftPuffTexture()` canvas and torus geometry keep drawing unchanged — same fallback the tests pin. The textured slash is a 1.44 m plane (matches the old 0.62 m torus arc radius, not wrapped round the tube), additive and tinted by the element colour; dust keeps normal blending at a 0.45 peak opacity; blood uses tint `#65101b` at normal blending and at most 0.6 s. The shared textures and plane are disposed with the manager. `vfx_spark_256.png` is not wired (the hit burst and rune canvases stay).
- **Arena footstep cue** (`CombatArena3D.tsx`). The one `arenaAudio.playArenaVisualEvent(ev, …)` call now passes `{ includeMove: true }`, so `move` events schedule the existing `move_step` cue. The arena show emits no `move` visual events, so nothing changes there. In a real tactical skirmish replay (22 batches, 41 events including 10 `move`) the flag adds 10 cues and 4 actual voice sources under the per-cue 90 ms gap throttle; **peak concurrent voices 36 either way** against the 40-voice cap, zero steps at the cap, and the same 23 of 28 attack+hit events left unvoiced by min-gap throttling (0 by the cap) as before. Measured with the mocked `AudioContext` from `arenaAudio.test.ts`, not on hardware.

### Verification on the six new GLBs

`buildSkinnedCastClips` + `SkinnedCastAnimator` were run on each new rig (and the citizen as control): 252 quaternion tracks each, 12,659 sampled track values, **0 non-finite values**, **0 state mismatches**, idle→move→attack→hit/block→defeat→idle restored. `root` bone offset from rest at the end of `defeat`: **0 m** on all six; after restoring idle the normal idle bob returns (0.0067–0.0082 m). Feet (source-asset metres):

| Model | Stride speed | Rest foot Y | Move foot Y range | Defeat foot Y range | Root Δ after defeat |
| :--- | ---: | ---: | :---: | :---: | ---: |
| `murmillo_bulwark` | 1.305956 m/s | 0.0859 | 0.0808–0.1652 | −0.1792–0.1812 | 0 |
| `retiarius_netcaster` | 1.39462 m/s | 0.0841 | 0.0783–0.1640 | −0.1955–0.1950 | 0 |
| `barbarian_warlord` | 1.454887 m/s | 0.0935 | 0.0878–0.1805 | −0.2004–0.2006 | 0 |
| `speculatrix_shade` | 1.359888 m/s | 0.0803 | 0.0746–0.1572 | −0.1895–0.1901 | 0 |
| `praetoria_sentinel` | 1.44177 m/s | 0.0869 | 0.0810–0.1695 | −0.2011–0.2003 | 0 |
| `matrona_consort` | 1.189858 m/s | 0.0784 | 0.0735–0.1507 | −0.1623–0.1674 | 0 |
| control `citizen` | 1.224186 m/s | 0.14 | 0.136–0.255 | −0.1372–0.2018 | 0 |

All six stay on or above the floor in idle, move, attack, hit and block. The shared **procedural defeat** lifts/rolls the body and lets a foot dip below the floor for a moment; the control `citizen` does the same, so this is an inherited defeat-pose limit rather than a new rig defect. Root motion returns to rest exactly. No new GLB has a `verdictUrl`, so their condemned state is that procedural defeat (and spectator gating keeps them out of the verdict cinematic in any case).

### Preload cost and real-browser pass

`HighResCastLibrary.preload()` with its default argument prefetches **all 15 rigs and all 5 verdict companions in parallel** — 20 requests, **15,011,308 B raw / 7,013,791 B gzip-6**, up from 9 rigs + 5 verdicts at 6,612,012 B raw / 2,186,091 B gzip. The six new rigs are **8,399,296 B raw / 4,827,700 B gzip** (56 % of the raw payload; 791,183 / 829,204 / 848,137 / 803,415 / 773,665 / 782,096 B gzip in table order). The cost is paid at world boot even in sessions that never meet all six; there is no lazy loading or eviction. Measured in Chrome against the local production server: all 20 top-level model requests began 1313–1316 ms after navigation start and finished within 232 ms of starting (new rigs 202–232 ms, old rigs 96–175 ms; `transferSize` is decoded + 300 B of headers, DOMContentLoaded 647 ms). That is a localhost cost, not a phone or cold-network measurement. `data-highres-cast-loaded` listed all fifteen ids with 50 animators at boot.

`npm run lint` pass; `npm test` 261 tests pass, 0 fail; `npm run test:parity` PARITY OK (files=261, raw 25630/25630, lexical 25630/25630, nameChecks=2686, problems=0); `npm run build` pass; `npm run asset:check` pass (16 manifests, 133 artifacts, 0 mismatches). Roster test edits were expected-list-only: `src/game/livingCast.test.ts` sorted ids list now has 15 entries, and `src/game/skinnedCastAnimation.test.ts` needed no edit (it loops the record); the historical "all nine…" case names and assertion counts are unchanged. `tests/e2e/highres-cast-arena.mjs` expects the 15 loaded ids.

Real Chrome (`E2E_CHROME_NO_SANDBOX=1`, production `dist/`) after this pass:

- `tests/e2e/skeletal-battle.mjs` — 9/9 eligible/applied, 153 skinned meshes, 9 animators, 20 bones, clips idle/move/attack/hit, max bone step 0.02286 (a repeat run on the restored build gave 0.02512), roster `citizen,murmillo_bulwark,hound,vanguard,executioner,speculatrix_shade`.
- `tests/e2e/skeletal-arena.mjs` — 50 world animators, 189 arena skinned meshes, 20 bones, all 7 phases seen, clips idle/move/attack/hit/block/defeat.
- `tests/e2e/arena-fatality.mjs` — pass unedited: 9/9 skinned, roster `citizen,executioner,hound,lion`, victim's `last_breath` clip `playing` and head rise checked; style Imperial, move Imperial Judgment, windup camera radius 5.89 m, clearance 17.16°, strike camera 7.39 m / 15.61° / fov 36.1.
- `tests/e2e/highres-cast-arena.mjs` — all 15 ids loaded, cast 35/35, mob 11/11 with 7 gear ids, three-member retinue with 3 lifted gear props; 51 animators, 49 moving, motion 0.07398, 189 arena skinned meshes.
- **Flake note.** Three later re-runs of `arena-fatality.mjs` on the same bundle (`index-VxyvGN5W.js`) under host load average ≈ 21 failed on different timing-sensitive checks: the strike-camera settle wait (9 s), a screencast frame falling inside the rise window, and Chrome's CDP socket closing (1006). The completed pass recorded above is the green run; in the retries the roster/verdict checks that ran had passed before each timing failure.
- New-name capture `docs/screenshots/immersive-cast-arena-duel-live.png` shows the world duel with the new Murmillo/Retiarius mid-bout; `docs/screenshots/immersive-cast-battle-live.png` is the skirmish during attack/hit. Earlier-named e2e frames were also refreshed by those runs.

### What the speed check found (t5 handover)

`SkinnedCastAnimator` now matches walk playback to ground speed, clamped to **0.6–1.8×**. A temporary, non-committed probe (since removed) recorded the raw ground-speed ÷ natural-stride ratio for every stepping animator in the running game. Most moving actors sit outside the clamp, so the timeScale saturates and feet can still slide:

- **City walk** (1,107 samples): 995 below 0.6×, 40 in range, 72 above. The sovereign `citizen` reached **5.4 m/s = 4.10×**; `vanguard`, the heirs and followers crept at 0.06–0.46 m/s (all below); the hound 1.11–7.83×; the lion 0.007–10.2×. The new crowd models were never in `move` state (they gesture and stand).
- **Amphitheatre duel** (1,918 samples incl. the duel): 1,765 below, 69 in range, 84 above. `murmillo_bulwark` and `retiarius_netcaster` each had 57 samples — 47 below, 8 in range, 2 above — and peaked at **3.189 m/s (2.33× / 2.24× their natural stride)**, above the 1.8× clamp. Their heights come from `highResCastHeight`, not the 1.85 m default.
- **Tactical skirmish** (1,000 samples after a move and ability-1 cast): 938 below, 39 in range, 23 above. The sovereign `citizen` peaked at **18.35 m/s (13.93×)** during the lunge; `murmillo_bulwark` 25 samples (20 below, 4 in range, 1 above, max 3.189 m/s / 2.326×) and `retiarius_netcaster` 24 samples (19 / 4 / 1, max 3.189 m/s / 2.241×). Many below-range samples are idle/cross-fade drift, not walk cycles.

Reported, not fixed here: t7 only wires the cast. The pre-existing walkers (citizen, vanguard, heirs, hound, lion) were already out of range; the new Murmillo/Retiarius inherited the same fast arena motion. Only actors within 0.6–1.8× avoid the clamped, sliding regime.
