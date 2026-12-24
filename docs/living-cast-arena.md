# The High-Resolution Cast, the Watching Mob & Visible Luck Checks

The 3D Imperium now presents one high-resolution cast from palace to sand: the sovereign, consort, heirs, slaves, battle allies, war hound, arena lion, guards, office keepers and amphitheatre spectators all use Blender-authored GLB meshes. The old low-poly placeholders are hidden when a replacement is attached, and every eligible actor root reports full coverage at runtime.

> **Later pass:** the cast now uses skinned rigs and six bone clips in the world, Amphitheatrum, skirmish and race. The current skeleton guide is [skeletal cast animation](skeletal-cast-animation.md); the geometry, cast, gear and dice details below remain the foundation.
>
> **Immersive cast pass (later again):** six new textured adults join the roster — see §5 below for where they are cast, the new crowd seats, sprites, preload budget and re-verification.

![High-resolution sovereign, spouse/heir slots and retainers in the Civic Quarter](screenshots/highres-cast-overview-live.png)

## 1 · The cast and the battle-bound retinue

`src/components/world3d/livingCast.ts` loads the seven material-merged GLB sources once and shares their geometry across clones. **Later pass:** all seven are now skinned rigs with a 19-bone humanoid or 20-bone beast skeleton and six bone clips; the runtime URLs point at `public/models/rigged/*_rigged.glb` while the original paths below are preserved as `sourceUrl`. See [skeletal cast animation](skeletal-cast-animation.md) for the current motion and integration proof. The existing controllers still drive root movement, facing, action state and the follow order; the GLB is attached as `hires_cast_override` and its old meshes are hidden. The seven assets are real Blender exports, not billboards:

| Role source | Blender GLB | Triangles |
| :--- | :--- | ---: |
| Sovereign, male spouse/heir/slave, citizens | `public/models/civic_citizen.glb` | 15,708 |
| Female sovereign/spouse/heir/slave, vanguard | `public/models/madchen_vanguard.glb` | 23,716 |
| Arena executioner / Imperator source | `public/models/executioner_carnifex_imperii.glb` | 21,468 |
| Chancery scribe | `public/models/chancery_scribe.glb` | 16,200 |
| Medicus mentis | `public/models/psychiatrist_medicus_mentis.glb` | 17,844 |
| **New** Molossian war hound | `public/models/sovereign_hound_highres.glb` | 16,852 |
| **New** arena lion | `public/models/arena_lion_highres.glb` | 14,772 |

The hound and lion were built in Blender 5.3.1 by `scripts/blender/living_cast_beasts.py` with the same primitive-part, palette, bevel/Subsurf and studio-preview workflow used by the previous character cast. Their exact bytes, triangle counts and preview hashes are pinned in `docs/blender/living_cast_manifest.json`; previews are `docs/visuals/living_cast_hound_preview.png` and `docs/visuals/living_cast_lion_preview.png`. The five human sources reuse the established high-resolution office-cast GLBs by role and gender; the new work on them is the world integration, material-merged instancing and equipment path. The source table paths were the pre-skeleton assets; the same seven shapes are now exported as rigged copies and the older files remain untouched.

### Who follows you

The world already has an explicit enlist model in Polity (`activeAllySupport`, `activeSlaveId`, `activePetId`). The 3D world now mirrors exactly those choices — it does not invent a second combat roster:

- an active ally follows as **Consort**, **Heir** or **Ally · Battle-bound**;
- an active living slave follows as **Enlisted Slave · Battle-bound**;
- a tamed active beast follows as **Battle Beast · Battle-bound** (hound or lion mesh by species).
- The accessible `world3d-retinue` strip names every follower, its role, any fitted arena gear and **FOLLOWING**. The default Brutus hound is one following member.
- `retinueFormationPoint` seeds a staggered wedge behind the sovereign: 1.45 m back, ±0.92 m lateral for the first pair, then a second row +0.95 m back and wider. Followers ease to their moving slot each frame; reduced motion keeps the same target with a lower amplitude.

The real-browser proof clicks open ground, waits for `Sovereign · MOVE`, samples the diagnostic max follower distance while walking and after stopping: **2.80 m before → 3.45 m max during walk → 2.80 m after**, across 10 samples. That is a live-follow measurement, not just a DOM label.

### Equipment survives the swap

Fitted humiliation gear is first built on the hidden legacy rig. `liftArenaGearToHighRes` now roots each `arena_gear_*` prop on the high-resolution rig and rescales/repositions it by `desiredHeight / (1.28 × rigScale)`, then clears inherited hidden flags. Lifted props are counted in `data-highres-retinue-gear`. The seeded ally carries the **Ceremonial Rubber Chicken**, the slave the **Motley Cap & Bells**, and the hound the **Pacifier Scepter**; the runtime reports 3 lifted props for 3 equipped followers.

![Three battle-bound followers showing their equipped humiliation gear](screenshots/highres-retinue-gear-live.png)

## 2 · The amphitheatre is one gladiator blood-sport

The Gladiator Games and the arena are the same place in this world, so the redesign is one Amphitheatrum: high-resolution gladiators fight on the sand under your eyes, while **Imperator Aurelian** watches from a crimson-canopied pulvinar, crowned and larger than life. The old 22-cone mob is gone. A smaller ring of 10 high-resolution spectators stands on a new outer walkway, each in a distinct actor model, holding a placard with a jeer: **THUMBS DOWN · POLLICE VERSO**, **NO MERCY**, **BREAD & BLOOD**, **TEAR HIM APART**, **MAKE HIM DANCE**, **SHAME! SHAME!**, **CRUSH THE CHAMPION**, **LAUGH AT THE FALLEN**.

Visible props use the existing arena-gear builders as standalone meshes (so the high-resolution clone cannot hide them): rubber chicken, pacifier scepter, motley cap & bells, thorn crown, gilded manacles, shock collar and wooden rudis — all seven IDs are recorded in `data-arena-humiliation-gear`. The walkway, pulvinar, name banner, crimson carpet, braziers and finial stay in the existing arena group and its pickable/label metadata. When the gladiator landmark is active, `data-world-arena-focus="1"` limits the floating labels to PANEM ET CIRCENSES and the Amphitheatrum control so the new scene is not buried under district signs.

![The high-resolution angry mob, Imperator pulvinar and equipped humiliation props](screenshots/arena-highres-mob-live.png)

Runtime proof: **11/11** arena anchors got high-res replacements (10 spectators + Imperator), 7 distinct gear IDs, `data-arena-highres-mob="11"`, and `data-arena-vicious-atmosphere="imperator-pulvinar+vicious-mob+humiliation-gear"`. The gladiator landmark camera is now `[10.2, 6.5, 18.0] → [10.2, 2.25, 6.2]`, fitting both the crowned pulvinar and the sand pair. The existing two combatants and the lion are still the live actors on the sand; no fight result or settlement rule was changed.

## 3 · The dice roll is visible where it decides

The game was already rolling hidden percentile values in the Domus ceremonies and War Table mission reports. They are now shown by the new `LuckDie` component in the same ledger card that states the outcome:

- `DomusCeremony3D` renders a 100-sided die for any ceremony scene with a `roll` (adultery and household discipline today): tumbling emblem during the first **1.45 s**, then an octagonal gold face with **42 / 100**, threshold label and result CHIP (for example **50 TO CATCH · CAUGHT**).
- `WarTableView` renders the after-action d100 with its threshold and Success/Failure label beside the existing report.
- It is a visualisation of the already-committed engine face (`rollToFace(roll,100)`); it never changes RNG, threshold or outcome. A rolling screen reader label changes to the exact landed face. With `prefers-reduced-motion`, the face is immediate (`data-rolling="false"`) and the landscape is static.
- Test seams: root `data-testid="domus-luck-dice"` / `war-table-luck-die`, `data-rolling`, `data-face`, `data-sides`, `data-threshold`, `data-outcome`; the ledger still has its original `domus-ledger-value` text.

![The settled d100 in the Household Ledger: 42 / 100, 50 TO CATCH, CAUGHT](screenshots/domus-luck-dice-settled-live.png)

`tests/e2e/luck-dice.mjs` passes in real Chrome: mid-roll `rolling=true`, settled face **42**, outcome **CAUGHT**, ledger match, 208 px die / 264 px ledger, and the reduced-motion Discipline check lands immediately on **82 / 100 · HELD**. The five original Domus smoke screenshots were regenerated with the visible die by the existing `domus-ceremonies.mjs` suite.

## 4 · Coverage, verification and limits

Counters live on the world canvas: `data-highres-cast-loaded` (all seven IDs), `data-highres-cast-failed` (empty), `data-highres-cast-applied` / `data-highres-cast-eligible` (**33 / 33** at boot, **34 / 34** after seeding the ally+slave), `data-arena-highres-mob` / `data-arena-highres-eligible` (**11 / 11**), `data-highres-retinue-gear` and `data-living-retinue-max-distance`. `tests/e2e/highres-cast-arena.mjs` asserts the equality, the gear lists, the three-member retinue names and the walk-follow telemetry. `src/game/livingCast.test.ts` adds unit checks for the seven GLB triangle budgets, the beast manifest hashes, ally/slave/pet and spouse/heir mapping, formation geometry, scale-correct and idempotent gear lifting, and the UI wiring markers. The later skeleton pass updates the URL assertions and adds the separate [skeletal animation guide](skeletal-cast-animation.md).

Commands run from the workspace root: `npm run lint` (pass), `npm test` (**2,284 passed, 0 failed** at the end of this cast pass; **2,297 passed, 0 failed** after the later skeleton, gender, clarity and full-screen additions), `node tests/e2e/highres-cast-arena.mjs` (pass), `node tests/e2e/luck-dice.mjs` (pass), and `CIVIC_E2E_BUILD=1 node tests/e2e/domus-ceremonies.mjs` (pass). The skeleton pass added `node tests/e2e/skeletal-arena.mjs`, `node tests/e2e/skeletal-battle.mjs`, `node tests/e2e/skeletal-race.mjs` and `node tests/e2e/battle-fullscreen.mjs` (all pass). The production Vite build was rebuilt for these Chrome runs. The compact machine-readable evidence is `docs/art/living-cast-arena-proof.json`.

Read the stills as proof of the current interface at 1440×900: `screenshots/highres-cast-overview-live.png`, `screenshots/highres-cast-palace-live.png`, `screenshots/arena-highres-mob-live.png`, `screenshots/highres-retinue-live.png`, `screenshots/highres-retinue-gear-live.png`, `screenshots/domus-luck-dice-rolling-live.png`, `screenshots/domus-luck-dice-settled-live.png` and `screenshots/domus-luck-dice-reduced-live.png`.

### Limits

- **Superseded skeleton limit.** This first cast pass used static display meshes with no skeleton or skin. The later skeleton pass re-exported all seven GLBs with 19 humanoid / 20 beast bones, added six bone clips and connected the existing controllers in the world, Amphitheatrum, skirmish and race. See [skeletal cast animation](skeletal-cast-animation.md) for the current behaviour and measured evidence. There are still no finger bones, morph targets or cloth simulation; those limits stand.
- Reuse is deliberate: the five existing human sources are not newly sculpted bespoke portraits, and gender chooses among the available high-res roster models rather than a new character creator. The hound and lion are new Blender exports from this pass.
- Coverage means every actor root that the world's `staticRigs` and dynamic rig lists expose received a clone (applied equals eligible); non-character set dressing, labels and particles are unchanged. High-res cast still uses the shared materials and the game's normal lighting.
- The d100 is a presentation of the engine's committed roll, not a physics simulation. No rules, save schema field or combat RNG changed for the dice. The arena camera change is visual only. The world's native browser fullscreen caveat remains the CSS-fallback behaviour documented in `living-atmosphere.md`. The separate **Full Screen Battle** control and its Clean Field declutter are documented in [arena clarity and full-screen battles](arena-clarity-and-fullscreen.md); headless Chrome again verified the edge-to-edge fallback, not the native top-layer transition.

The prepass originals and earlier deliverables remain untouched: `living-atmosphere.md`, `living-world-motion.md`, `atlantis-aether-eclipse.md`, `aether-eclipse-overture.md` and `blender-mcp.md`.

## 5 · Immersive cast pass — six textured adults, new crowd seats and sprite effects

> **Immersive cast pass (later).** `HIGH_RES_CAST_MODELS` grew from 9 to **15** ids. Six new original, textured, sexed adult characters are wired into the battle cast and the amphitheatre; the shared skeleton, clip builder and animator are unchanged. The new rigs and clips are covered in [§6 of the skeletal animation guide](skeletal-cast-animation.md#6--immersive-cast-pass--six-new-adults-on-the-same-six-clips).

| Runtime id | Character | Sex · age | bbox height | Triangles | Rigged GLB |
| :--- | :--- | :---: | ---: | ---: | ---: |
| `murmillo_bulwark` | Murmillo Bulwark | M · 38 | 1.94 m | 17,275 | 1,434,308 B |
| `retiarius_netcaster` | Retiarius Netcaster | M · 26 | 1.80 m | 17,491 | 1,413,060 B |
| `barbarian_warlord` | Barbarian Warlord | M · 57 | 2.02 m | 17,501 | 1,492,020 B |
| `speculatrix_shade` | Speculatrix Shade | F · 31 | 1.7511 m | 16,443 | 1,327,256 B |
| `praetoria_sentinel` | Praetoria Sentinel | F · 43 | 1.9805 m | 17,861 | 1,400,436 B |
| `matrona_consort` | Matrona Consort | F · 54 | 1.7208 m | 17,890 | 1,332,216 B |

Each has one skinned mesh, one skin, 19 humanoid joints (including `cape`), no baked animations, 7–9 embedded textures and 12–15 primitives; rigged files sit at `public/models/rigged/<id>_rigged.glb`, unrigged twins at `public/models/<id>.glb`. Exact bytes, md5s and triangle counts are in `docs/blender/immersive_cast_male_manifest.json` and `docs/blender/immersive_cast_female_manifest.json`. The brief is `docs/art/immersive-cast/brief.json`.

### Cast, crowd and scaling

- **`highResCastHeight(modelId, rigScale)`** replaces the flat 1.85 m for the new bodies: 1.94, 1.80, 2.02, 1.7511, 1.9805 and 1.7208 m (lion 2.03, hound 1.70, others fall back to 1.85) × rig scale. Both the battle attach path and the world's `refreshLivingCast` use it, so the 2.02 m Warlord and 1.7208 m Matrona read at their real heights.
- **Arena casting — show and skirmish use one mapping** in `skeletalModelForCombatUnit` (`CombatArena3D.tsx`). Archetype + recorded gender route to the new cast: murmillo/sentinel → `murmillo_bulwark` / `praetoria_sentinel`; retiarius → `retiarius_netcaster` / `speculatrix_shade`; barbarian warlord → `barbarian_warlord`; non-slave barbarian raider → by gender; female praetorian/citadel sentinel → `praetoria_sentinel`; speculatrix and female/unspecified shadow_agent/infiltrator → `speculatrix_shade`; female spouse → `matrona_consort`; male `slave_*` → `retiarius_netcaster`. Pinned mappings stay: female citizen → `vanguard`, male spouse → `citizen`, heirs/Mädchen → heir models, race entrants unchanged. The earlier `verdictSafe` spectator gate has been removed: each new rig now owns an armature-only **`verdictUrl` companion** `public/models/verdict/arena_lastbreath_<id>.glb` (55.4–56.9 KB), authored by `scripts/blender/arena_lastbreath_clips.py` from that rig's own rest pose and validated by `prepareVerdictClips` (all eleven humanoids pass `verdictClips.test.ts`). The real-time show now seats seven distinct models thanks to two extra `gladiator_games`-only enemies added in `combatEngine.ts` (`enemy_praetorian` → `praetoria_sentinel`, female; `enemy_barbarian` → `barbarian_warlord`; hp 9 + wins×2, attack 0 + wins, no shield or armour, range 3). Roster: `citizen,murmillo_bulwark,hound,retiarius_netcaster,lion,praetoria_sentinel,barbarian_warlord`; the show log reads 11 eligible/applied, 163 skinned meshes, 11 animators, 20 bones and 11 moving. At 50 ms steps the house still wins at 15,750 ms with the hero on 3/113 HP, inside the Mädchen first-blood band, and `arena_trial` still has exactly three enemies. The condemned `murmillo_bulwark` plays its own `last_breath`. `tests/e2e/arena-fatality.mjs` now checks the seven-name allow-list plus the five core models (updated in the shared tree) rather than a five-name literal.
- **Amphitheatre world**: the sand duel's murmillo and retiarius now use `murmillo_bulwark` and `retiarius_netcaster`; six of the ten mob seats became `speculatrix_shade`, `murmillo_bulwark`, `praetoria_sentinel`, `matrona_consort`, `barbarian_warlord` and `retiarius_netcaster`, with placard gear anchors (`gearAt`) adjusted to the new chests. The other four mob seats, the Imperator, citizens, followers and agents keep their old ids. Changes are confined to the `arenaMobSpecs` table and two `userData.highResModel` assignments in `ImperiumWorld3DView.tsx`.

### Effects, footsteps and preload budget

- **`combatVfx3d.ts`** now tries the new woodcut sprites `/textures/immersive-vfx/vfx_dust_256.png`, `vfx_blood_mist_256.png` and `vfx_slash_512.png` with `TextureLoader`; the existing canvas puff / torus geometry is the fallback until load and if a request fails. Dust uses normal blending at 0.45 peak opacity; blood is tinted `#65101b`, normal blending, ≤ 0.6 s; the slash is a 1.44 m plane additive-tinted by the element colour (no torus wrap). Textures and the flat plane are disposed with the manager. `vfx_spark_256.png` is ready but not wired; the existing hit-burst/rune canvases are unchanged.
- **Arena footsteps**: the single `arenaAudio.playArenaVisualEvent(ev, { includeMove: true })` call now schedules `move_step` on `move` events. Offline mock-AudioContext replay of a tactical skirmish (41 events incl. 10 `move`): +10 cues and +4 rendered voices; peak active voices stayed **36 < 40**, zero cap drops, and attack/hit voicing stayed identical (23 of 28 throttled by cue min-gap, 0 by the cap). The arena show emits no `move` visual events, so its mix is unchanged.
- **Preload cost**: `preload()` still fetches every model and verdict companion at boot — now **26 files (15 rigs + 11 verdict companions), 15,351,076 B raw / 7,196,732 B gzip-6**, versus 6,612,012 B / 2,186,091 B (9 rigs + 5 companions) before this pass. The six new rigs account for 8,399,296 B raw / 4,827,700 B gzip (56 % of raw bytes); the six new verdict companions add 338,768 B raw / 182,941 B gzip (all eleven companions 624,256 B raw / 337,851 B gzip). There is no lazy loading or eviction. Chrome on the local server (20-request pass, before the six verdicts were added): all 20 began 1313–1316 ms after navigation and finished within 232 ms (new rigs 202–232 ms, old 96–175 ms; DOMContentLoaded 647 ms). The 26-request boot was exercised by the verdict E2E run, not separately timed. Cold-network/phone cost is not measured.

### Re-verified after the pass

Final rebuilt-bundle gates (`dist/assets/index-C8plTQMC.js`): `npm run lint` pass, `npm test` 261 pass / 0 fail, `npm run test:parity` PARITY OK (files=261, raw 25630/25630, lexical 25630/25630, nameChecks 2686, problems 0), `npm run build` pass, `npm run asset:check` pass (16 manifests, **139 artifacts**, 0 mismatches — the six new verdict companions are the added artifacts). `verdictClips.test.ts` now enumerates all eleven humanoids (top-level title and assertion structure unchanged) and passes. `tests/e2e/highres-cast-arena.mjs` expects all fifteen loaded ids; on the t7 bundle it passed with cast **35/35**, mob **11/11**, 7 gear ids, three retinue members / 3 lifted props and 51 skeletal animators (49 moving, motion 0.07398, 189 arena skinned meshes). `skeletal-arena.mjs` passed (50 animators, 189 meshes, 7 phases, clips idle/move/attack/hit/block/defeat); `skeletal-battle.mjs` passed with roster `citizen,murmillo_bulwark,hound,vanguard,executioner,speculatrix_shade` (9/9 skinned, 153 meshes, max bone step 0.02286 / 0.02512 on repeat). On the rebuilt bundle `arena-fatality.mjs` passed with the new roster and **the Murmillo's own `last_breath`** (see above); its log has no `BROWSER-CONSOLE` warning. All ran with `E2E_CHROME_NO_SANDBOX=1` against the production build.

After the t13 show-roster change: `npm run lint` pass; `npm run test:parity` PARITY OK (files=261, raw 25630/25630, lexical 25630/25630, nameChecks 2686, problems 0); `npm test` 260 pass / 1 fail (`assetProvenance.test.ts` — a parallel stream's in-progress `public/models/rigged/matrona_consort_rigged.glb` rebuild disagrees with the advertised hash in `arena_lastbreath_manifest.json` and `immersive_cast_female_manifest.json`; `npm run asset:check` reports the same 2 mismatches). `skeletal-arena.mjs` and `skeletal-battle.mjs` were green again on the t13 bundle; `highres-cast-arena.mjs` and a final green `arena-fatality.mjs` were not obtained because Chrome's CDP socket closed on every retry under the shared host's load (load average up to 83); the t13 `arena-fatality` attempts all printed the correct 11/11, 163-mesh roster and the fifth reached the end of the false-death choreography before the socket died.

New-name evidence stills: [immersive-cast-arena-show-live.png](screenshots/immersive-cast-arena-show-live.png) — **restaged after the roster fix**: ACTION camera at elapsed 525 ms, eight fighters upright and spread out before any damage tag; the white-haired Praetoria Sentinel shieldbearer, crested Murmillo, trident Retiarius and dark-haired axe-bearing Barbarian Warlord are all on the sand with the lion and hound, and the HUD reads `PRAETORIA SE… 9/9` and `BARBARIAN W… 9/9` (1,177,684 B, no banner overlaps the cast). Also [immersive-cast-fatality-windup-live.png](screenshots/immersive-cast-fatality-windup-live.png), [immersive-cast-fatality-rise-live.png](screenshots/immersive-cast-fatality-rise-live.png) (the condemned Murmillo's own `last_breath`) and [immersive-cast-fatality-strike-live.png](screenshots/immersive-cast-fatality-strike-live.png); plus [immersive-cast-arena-duel-live.png](screenshots/immersive-cast-arena-duel-live.png) (world duel mid-bout), [immersive-cast-battle-live.png](screenshots/immersive-cast-battle-live.png) (skirmish attack/hit), [immersive-cast-arena-crowd-live.png](screenshots/immersive-cast-arena-crowd-live.png) (new crowd seats) and [immersive-cast-retinue-live.png](screenshots/immersive-cast-retinue-live.png). Earlier e2e frames with old names were refreshed by the runs.

### Limits from this pass

- **Verdict companions for the six new bodies exist and are wired.** Each new `HIGH_RES_CAST_MODELS` entry has its own armature-only `verdictUrl` (49 frames `verdict_last_breath`, 52 frames `verdict_shame_writhe`, 19 tracks, first/last pose within 0.02 rad of that rig's `defeat` end pose, peak rotation ≥ 0.25 rad on chest/head/upperArmR, 55.4–56.9 KB each); the whole family is eleven companions / 624,256 B. The old five companions were not reusable (they failed the pose check on the new rigs) and are unchanged. `prepareVerdictClips` still falls back to procedural `defeat` if a companion ever fails validation.
- **Procedural defeat dips a foot**: on the six new rigs the shared defeat clip lets a foot reach −0.16 to −0.20 m below the floor briefly; the older citizen control reaches −0.137. Idle, move, attack, hit and block keep both feet at 0.074–0.18 m above the floor, the root returns exactly to rest after defeat, and no NaN appeared in 252 tracks × 12,659 samples per rig.
- **Walk-speed clamp is still exceeded by most movers** (t7 pace probe, temporary instrumentation removed): in the city 995 of 1,107 samples were below 0.6× and 72 above (sovereign up to 5.4 m/s = 4.10×); in the amphitheatre 84 above (new Murmillo/Retiarius up to 3.19 m/s = 2.33×/2.24×, only 8 of 57 samples in range); in the skirmish 23 above (sovereign lunge up to 18.35 m/s = 13.93×; new Murmillo/Retiarius 4 of 25 / 4 of 24 in range). Many low samples are idle drift, but the fast city/arena motion still saturates the 0.6–1.8× clamp and feet will slide there. Not introduced by this pass (old cast showed the same) and not fixed here.
- `preload()` cost is paid up front; localhost timing says nothing about a slow phone network. The sprite effects were verified by unit tests and the browser capture, not by a pixel diff of each new sprite in isolation.
