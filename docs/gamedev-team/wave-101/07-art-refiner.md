# Wave 101 — Art Refiner Review

## Verdict

**Conditional pass — the 11-rig verdict set now exports as one consistent skeleton-only family, but the headline world-space cape only moves skinned geometry on six of eleven rigs, the unit proof samples one of the zero-cape rigs, and the tree is red on one heir_female pose seam while the peer rewrites the rigs.**

**The cheapest real visual gain is still the label, not another geometry pass.** The humiliation plaque keeps its magenta house in the 16:22 live capture — 38.7 % of its bright glyph pixels sit in hue 275–350° where the MORS control scores 0.0 % — and its five-prop line now spans 97 % of the 1440 px frame. That is one JSX block, one duplicated colour string in a unit test, and a recapture. Every geometry route is either inert where it is claimed (cape), has no small version (civic quarter), or is a multi-session texture job (legacy cast).

Recorded HEAD: `67a6d28cddd40d360c726e5f4d0a8b1340ef41fc`, working tree dirty (100 entries at 16:54 CET). Peer cast rewrites were live during this read; every GLB number below is a byte measurement at the stated minute.

### Options weighed — detail bought per unit of risk

| Option | What is actually on screen today | Cost / risk | Call |
| :--- | :--- | :--- | :--- |
| **Verdict word / plaque** | Every humiliation strike. Live frame: 38.7 % of 16,870 glyph pixels in hue 275–350°; word box 814 × 94 px; five-prop line 1,396 px wide. | One poster block (`CombatArena3D.tsx:5967-6038`) + one class string (`arenaVerdictCamera.test.ts:356`). E2E reads copy, not colour; copies stay. | **Chosen — W2-TYPE-PLAQUE-01.** |
| World-space last-breath cape | Real cloth on 3 rigs (carnifex, praetoria_sentinel, speculatrix), palla tail on matrona, fur on barbarian; ponytail on heir_female; zero cape-weighted vertices on 5 rigs. | Any visible extension needs new weights/geometry and a re-bake; the pose seam (AR101-02) already forces a re-bake, so bundle it next. | Runner-up — W2-CAPE-BIND-01. |
| Skinned cast (materials) | After the 16:56 heir rewrite, eight rigs (six immersive + heir_female 5 textures + heir_male 4) carry baseColor + normal; civic_citizen and madchen_vanguard have zero textures, executioner one. | Three legacy rigs × texture sets via GIMP, provenance rows, manifest updates. Multi-session, high regression surface. | Next art pass, not Wave 2. |
| Civic quarter | 22,112 tris / 43,118 verts / 413 meshes / 11 materials / 0 textures / 4 emissive. | District-wide texture bake; no surgical version exists. | Not this wave. |

## Evidence inspected

### Repo and contracts

- `CLAUDE.md`, `docs/civic-art-direction.md`, `docs/gamedev-team/README.md` (Wave 101 row), `docs/gamedev-team/REPORT_TEMPLATE.md`.
- `docs/gamedev-team/LEARNINGS.md:391` — W2-LASTBREATH-CAPE-01: 5 GLBs rebuilt, cape tilt 108.0°→11.1°, crimson rise 4,431→245 px.
- `docs/gamedev-team/wave-98/06-art-director.md:110` — AD-98-01 / W2-TYPE-PLAQUE-01: flat bone/gold fill, no magenta glow, no violet vignette, word box measurements.

### Clip generator and runtime

- `scripts/blender/arena_lastbreath_clips.py` — 19-bone armature; `cape_local_quats` at `:409` (wanted_world = slerp(identity, torso delta, 0.12) × held cape world); `verify_export` at `:466`; caps: `CAPE_MAX_WORLD_TILT` 0.55 rad, `MAX_BYTES_PER_FILE` 120 × 1024, 30 fps, 49/52 keys.
- `src/components/world3d/skinnedCastAnimation.ts` — `VERDICT_CLIP_DURATIONS` 1.6 s / 1.7 s; verdict actions at `:1013-1016`; `playVerdictClip` at `:1098`; `releaseVerdictClip` at `:1120`.
- `src/components/world3d/livingCast.ts:98-147` — `prepareVerdictClips`: keeps quaternion tracks only, requires both clips, ≥16 tracks, every defeat-end bone covered, and first/last key within 0.02 rad of the held defeat pose (`:140-145`). `:51-69` HIGH_RES_CAST_MODELS — `verdictUrl` on all eleven humanoids at this HEAD. `:313-315` warn-and-fallback; `:423` verdictClipsReady.
- `src/components/CombatArena3D.tsx:5974` violet vignette branch; `:5978` eyebrow; `:5997` flare; `:5998` move colour; `:6010` word caps (`min(9.6vw, 11vh, 156px)` / `min(22vw, 19vh, 280px)`); `:6012` word gradient `#FFF6E6 → #FFE29A → #FF9BD1 → #B44BD6`; `:6017` glow `rgba(255,130,210,0.8)`; `:6024` prop label; `:6027` duel `text-[#FF9BD1]`; `:6028` crowd `text-[#FFB3D6]`; `:6022-6031` the four-row humiliation block.
- Contract anchors: `src/game/arenaVerdictCamera.test.ts:349-350` (font caps), `:356` (humiliation duel class), `:357`; `tests/e2e/arena-humiliation.mjs:81-83` (readouts), `:450` (duel text), `:454` (props text), `:455` (crowd text).

### Current verdict GLBs (bytes, re-read at 16:46 and 16:54)

- All 11 `public/models/verdict/*.glb`: mtimes 16:14:22–25, 56,420–57,048 bytes, SHA-256 equal to `docs/blender/arena_lastbreath_manifest.json` for all 11 (manifest totals: 11 files, 624,256 bytes, 0 tris, 0 textures).
- Each JSON: 20 nodes, no meshes/skins/images/materials; `verdict_last_breath` = 49 keys and `verdict_shame_writhe` = 52 keys at 30 fps; 19 rotation tracks plus 38 constant 2-key translation/scale channels (57 channels per clip).
- Independent Python replay of root→pelvis→spine→chest→cape from the rotation keys, all 11 files: peak **0.1933 rad / 11.1°** (last_breath) and **0.1723 rad / 9.9°** (shame_writhe), at t = 0.43 s. No file drifted from the others.

### Skinned weights (own JOINTS_0 / WEIGHTS_0 parse of `public/models/rigged/*_rigged.glb`, 16:54, heirs re-read 16:56:51)

| Rig | Cape-weighted verts / total | Materials those verts use | Reads as |
| :--- | :---: | :--- | :--- |
| executioner_carnifex_imperii | 971 / 15,766 | OxbloodCloth 814, brass 157 | cloak |
| speculatrix_shade | 746 / 15,144 | CloakWool 336, CrimsonLining 290, InkRecess 120 | cloak |
| praetoria_sentinel | 633 / 17,488 | OxbloodCloak 360, InkRecess 273 | cloak |
| heir_female | 1,016 / 15,790 | Hair 593, CrimsonSash 267, gold 130, gem 26 | ponytail (`heir_models.py:189`, `:209`) |
| matrona_consort | 318 / 16,112 | BasaltPalla 174, filigree 144 | palla tail (`immersive_cast_female.py:804`) |
| barbarian_warlord | 290 / 18,136 | BearFur 158, InkRecess 132 | fur back (`immersive_cast_male.py:440`) |
| civic_citizen | **0** / 16,364 | — | nothing |
| madchen_vanguard | **0** / 13,658 | — | nothing |
| heir_male | **0** / 15,500 | — | nothing (was 1,044 before the 16:53–16:56 rig rewrites) |
| murmillo_bulwark | **0** / 17,078 | — | nothing |
| retiarius_netcaster | **0** / 16,596 | — | nothing |

No rig has JOINTS_1; the `cape` joint exists in every skin. Builder intent: `scripts/blender/immersive_cast_female.py:284` / `:448` / `:804` (cloak / OxbloodCloak / pallatail), `scripts/blender/immersive_cast_male.py:440` ("furback"), `heir_models.py:189-227` (ponytail, ribbon, hairclasp all parented to `cape`).

### Other art assets weighed (GLB JSON parse, public/models)

| Asset | Tris | Materials | Textures | BaseColor / Normal / Emissive maps | Note |
| :--- | ---: | ---: | ---: | :---: | :--- |
| barbarian_warlord | 17,501 | 13 | 9 | 5 / 4 / 0 | immersive cast, textured |
| murmillo_bulwark | 17,275 | 12 | 8 | 5 / 3 / 1 | immersive cast, textured |
| retiarius_netcaster | 17,491 | 13 | 8 | 5 / 3 / 1 | immersive cast, textured |
| speculatrix_shade | 16,443 | 13 | 8 | 5 / 3 / 2 | immersive cast, textured |
| praetoria_sentinel | 17,861 | 13 | 7 | 5 / 2 / 2 | immersive cast, textured |
| matrona_consort | 17,890 | 15 | 7 | 5 / 2 / 2 | immersive cast, textured |
| heir_female | 17,836 | 13 | 5 | 3 / 2 / 1 | rewritten 16:56, textured |
| executioner_carnifex_imperii | 21,468 | 17 | 1 | 1 / 0 / 0 | legacy, near-flat (237 meshes) |
| civic_citizen | 15,708 | 14 | 0 | 0 / 0 / 0 | legacy, flat colour (227 meshes) |
| madchen_vanguard | 23,716 | 23 | 0 | 0 / 0 / 0 | legacy, flat colour (387 meshes) |
| heir_male | 17,566 | 13 | 4 | 3 / 1 / 1 | rewritten 16:56, textured |
| civic_quarter.glb | 22,112 (43,118 verts) | 11 | 0 | 0 / 0 / 4 emissive | 413 meshes, 1.33 MB |

### Commands actually run

- `./node_modules/.bin/tsx --test src/game/verdictClips.test.ts src/game/arenaVerdictCamera.test.ts` at 16:52 → `pass 1 / fail 1` (arenaVerdictCamera file passed; verdictClips reported 1 of 10 cases failed).
- `./node_modules/.bin/tsx --test src/game/verdictClips.test.ts` at 16:54:36 → same single case: `every verdict clip starts and ends on its rig's procedural defeat end pose and rises ≥0.25 rad during 0.15–0.80 s: heir_female last_breath cape.quaternion: first sample 0.0892 rad from defeat end` (assertion at `src/game/verdictClips.test.ts:193`).
- Rig mtimes observed during the run: heir_female_rigged 16:50:21 then 16:56:26, heir_male_rigged 16:53:22 then 16:56:14; both verdict GLBs 16:14:23. Re-run at 16:56:53 after the second rewrite: identical single failure (heir_female cape 0.0892 rad). Weights re-measured 16:56:51: heir_female 1,016/15,790 (same Hair/CrimsonSash ponytail), heir_male 0/15,500.
- `npm run wave:check -- --wave 101` after this report → `ok 07-art-refiner.md`; the remaining missing reports are other seats'.

### Screenshots viewed with `read_image` (current working-tree bytes)

- `docs/screenshots/arena-lastbreath-rise-live.png`, `arena-lastbreath-strike-live.png` (16:16) — victim "MURMILLO ARENA CHAMPION", attacker "VALERIUS CORVUS"; zoom crops in `/tmp/ar_arena-lastbreath-*.png` at 2× show the scutum rim, boss and strap.
- `docs/screenshots/arena-humiliation-strike-live.png`, `arena-humiliation-strike-settled-live.png` (16:22) — four-row plaque, giant teal object at right; crops `/tmp/ar_right_arena-humiliation-*.png`.
- PIL, `arena-humiliation-strike-settled-live.png` (1440×900, 16:22:17), HSV mask v > 0.55, s > 0.18: word box x 315–1129, y 52–145 (814 px wide, 10.3 vh); 16,870 bright glyph pixels, **38.7 % in hue 275–350°**, 55.4 % below 75°. Control `arena-fatality-strike-live.png`, box x 400–1040, y 40–190: 26,586 pixels, **0.0 % in 275–350°**, 100 % warm.
- PIL same frame: prop line y 145–160 spans x 20–1416 (**97.0 % of 1440 px**, 20 px left / 24 px right margin); duel line x 306–1128; crowd line x 384–1061; lowest bright row y 219 = **24.3 % of viewport** (Wave-98 gate: ≤34 %).

## What is strong (keep)

- **One deterministic verdict family.** All 11 verdict GLBs carry the same 19 bones, the same two clip names, the same 49/52-key timing and the same peak tilt to three decimals; all SHA-256 values match the manifest. The armature-only budget (≤ 57 KB each) costs nothing at load and lets one clip serve eleven rigs.
- **The MORS poster is the house standard.** Its warm ramp and glyph box read cleanly in the 16:16 strike frame; the duel line and receipt below it share the bone/gold palette. This is the surface to copy, not to redesign.
- **The rise pose still reads on screen.** `arena-lastbreath-rise-live.png` keeps the propped-on-one-arm, half-turned silhouette; the blood ring under the victim anchors the composition. The six immersive-cast models are visibly on the sand with the executioner.
- **The arena already ships the text contract for the plaque.** `arena-humiliation.mjs:450-455` reads duel, prop and crowd text from the overlay; leaving those nodes and copies untouched is what keeps the colour change cheap.

## Findings

| ID | Sev | Evidence (`file:line` or measured) | Impact / repro | Recommended fix |
| :--- | :---: | :--- | :--- | :--- |
| AR101-01 | P2 | Cape-weighted vertices = 0 on civic_citizen, madchen_vanguard, heir_male, murmillo_bulwark, retiarius_netcaster (JOINTS_0 parse, 16:54); heir_female's 1,016 "cape" vertices are Hair/CrimsonSash ponytail (`scripts/blender/heir_models.py:189`); `src/game/verdictClips.test.ts:342-368` proves the tilt only on `citizen`. | The 108°→11.1° world-space fix is a no-op on 5/11 rigs and is a ponytail on a sixth; it drives an actual cloak on only 3 rigs. The 16:16 fatality victim is the Murmillo (strike caption) and the maroon slab on his back is the scutum shield, so no live fatality frame this wave exercises the cape channel. | Do not claim 11/11; either bind existing cloth to the cape bone in the five zero rigs' builders, or skip the 19th track when weights are zero. Move the cape proof off `citizen` (runner-up). |
| AR101-02 | P2 | `./node_modules/.bin/tsx --test src/game/verdictClips.test.ts` at 16:54:36 → 9 of 10 cases pass, 1 fails: `heir_female last_breath cape.quaternion: first sample 0.0892 rad from defeat end` (`verdictClips.test.ts:193`, 4.5× the 0.02 rad limit at `livingCast.ts:140-145`). heir_female_rigged written 16:50:21 vs verdict GLB 16:14:23. | `prepareVerdictClips` throws for heir_female, `livingCast.ts:315` logs once and the heir silently drops to the procedural flop — the authored Last Breath / Shame Writhe are lost for that rig. Likely transient while the peer rewrites the rigs; it is real in the tree at 16:54. | Re-bake `arena_lastbreath_heir_female.glb` from the new rest pose (or restore the rest bone), rerun the case, and recapture heir_female. Gate the wave close on this test being green. |
| AR101-03 | P2 | Live 16:22:17 frame: 38.7 % of 16,870 bright HUMILIATION glyph pixels are hue 275–350°, 55.4 % warm; MORS control 0.0 % / 100 % warm. Source: `CombatArena3D.tsx:6012` gradient, `:6017` magenta glow, `:5974` violet vignette `rgba(34,8,34,0.5)`, `:5997` pink flare, `:5998` pink move line, `:6027-6028` pink duel and crowd. AD-98-01 (`wave-98/06-art-director.md:110`) still unshipped after ten waves. | Same mechanic, two incompatible houses: MORS reads Imperial, HUMILIATION still reads candy burlesque. Repro: put `arena-humiliation-strike-settled-live.png` beside `arena-fatality-strike-live.png`. | Carry **W2-TYPE-PLAQUE-01** as scoped below: one bone/gold/ember ramp for both words, no magenta glow/violet vignette; keep testids and copies. |
| AR101-04 | P3 | Prop line spans x 20–1416 of 1440 px (97.0 %), y 145–160, one row at 22.5 px font. `CombatArena3D.tsx:6022-6026` has no max-width and no cap on rows; Wave 100 widened the fallen roster to five props. | The line already brushes both frame edges and will wrap into the word / grow the 26.6 vh band on a 4:3 or narrower frame; at 1440 it leaves only 20 px. | Cap the label (`max-width: min(90vw, 1180px)`, `text-wrap: balance`, allow two rows, `min(2vw, 2.2vh, 26px)`); keep one row at 1440 if ≥96 px margins survive. |
| AR101-05 | P3 | 16:22 humiliation frames: a huge dark-teal faceted object fills x ≈ 1220–1440, y ≈ 300–890 at strike and x ≈ 1240–1440, y ≈ 460–890 when settled, hiding a white-haired standing gladiator behind it. | A hard-edged foreground prop (suspected handle/orb of a humiliation prop near the camera; not identified) covers about 8–15 % of the hero verdict tableau at its right edge. Unverified whether it is a prop, floor piece or camera clip-through. | Identify on the next humiliation capture; keep its screen-space footprint outside the poster band and the right 8 % edge. |
| AR101-06 | P3 | GLB parse 16:56: three legacy rigs carry no texture pipeline — civic_citizen (15,708 tris, 14 mats, 0 textures), madchen_vanguard (23,716 tris, 23 mats, 0 textures), executioner_carnifex_imperii (21,468 tris, 17 mats, 1 baseColor); the six immersive rigs carry 7–9 textures and the rewritten heirs 5 and 4. | The cast still reads as two generations on the camera-facing bipeds — cloth/leather/normal detail on eight rigs, flat-colour on the two every-arena regulars. Not chosen for Wave 2: authoring texture maps for three rigs is a multi-session GIMP/provenance job. | Next art pass: baseColor + normal maps through the `gimpi-modeling` pipeline with manifest rows; one rig first (vanguard is the most visible). |
| AR101-07 | P3 | `src/game/verdictClips.test.ts:120` case name still reads "five armature-only verdict GLBs"; the body loops all 11 HUMANOIDS and asserts manifest totals 11 (`:121-156`). | A reader / future maintainer undercounts the set from the test title alone; the assertion itself is correct. | Rename the case to "eleven armature-only verdict GLBs". Cosmetic, fold into whoever touches the file. |

Severity legend: P1 breaks the primary loop · P2 real but recoverable or test-truth · P3 polish. No P0 found.

### Finding notes (why the ranking holds)

- **AR101-01 is art truth, not an art failure.** The rebuilt clips are correct; the claim built on them is wider than the skinned geometry. Five rigs have no cloth on the cape bone at all, so "world-space cape for all eleven" cannot be true on screen for them, and the only unit proof picks `citizen`, one of the zero rigs. The 16:16 capture happens to be a Murmillo victim — the best-looking new model — so the cape is not visible in the wave's own headline still.
- **AR101-02 is what a Wave-2 review can catch that a release note cannot.** heir_female_rigged was rewritten 36 minutes after its verdict GLB. The loader is strict (0.02 rad) and fails closed to the procedural flop with one console warning. Re-bake is mandatory even if the next change is only the plaque.
- **AR101-03 is the highest visible return for the least bytes.** The word sits at the climax of every humiliation; the same frame already shows the warm house working for MORS. The colour is three CSS declarations plus three tailwind classes; nothing about layout, camera or copy has to move.
- **AR101-04 came with Wave 100.** Widening `gladiator_games` from three props to five stretched the single-line label from comfortable to 97 % of the frame. The same task can cap it without touching the count.
- **AR101-05 and 06 are parked on purpose.** The teal occluder is unidentified and may be a deliberate foreground prop; the legacy texture gap is real but has no one-sitting version, and the immersive-cast five already show what the target look is. Neither competes with the plaque for Wave 2.
- **What would have changed the ranking.** A one-file cape rewear on a rig that already has cloak vertices would beat the label — but that is a re-bake plus geometry, and the rig rewrite in flight makes any weight edit a moving target. Revisit after AR101-02 is green.
- **What is explicitly not claimed.** No frame was rendered by this seat; every visual statement is about the existing PNG bytes or the GLB/JSON bytes. Wave-2 acceptance turns the PIL and E2E readouts into gates the next seat must execute.

## Wave-2 task

### W2-TYPE-PLAQUE-01 — Finish the single-house verdict plaque: kill the magenta, cap the five-prop line

- **Goal:** both verdict posters read as one Imperial type house. On the 1440×900 humiliation strike frame, 0.0 % of the bright word pixels fall in hue 275–350° (currently 38.7 %), and the five-prop line either keeps a ≥96 px margin each side on one row or breaks deliberately into two rows without pushing the title block past 34 % of the viewport.
- **Files:** `src/components/CombatArena3D.tsx` (poster block only, `:5967-6038`); `src/game/arenaVerdictCamera.test.ts` (one colour class at `:356`); recapture `docs/screenshots/arena-humiliation-strike-settled-live.png` (and the other three humiliation frames if their text changes).
- **Owner / effort / risk:** one implementer, one sitting, one file plus one test string. No asset, manifest or animation touch. The only contract change is a colour class; all E2E text readouts stay identical.
- **Exact changes:**
  1. `:6012` — use the warm MORS ramp for both words (`#FFF4CF → #F0C35C → #D06232 → #8E2022`, or a flat bone→gold→ember ramp whose stops all sit below hue 60°). No violet stop survives.
  2. `:6017` — one warm glow (`drop-shadow(0 0 32px rgba(255,113,46,0.8)) drop-shadow(0 6px 0 rgba(40,8,6,0.95))`); `:5974` — one vignette `rgba(20,4,4,0.56)` for both kinds; `:5997` flare `via-[#F1C36A] shadow-[0_0_28px_rgba(255,183,73,0.9)]`; `:5998` both move lines `text-[#F3C36B]`; `:5978` both eyebrows `text-[#E0B04E]`; `:6027` duel `text-[#E9875B]`; `:6028` crowd `text-[#E0B04E]`; `:6024` props stay `text-[#FFE6A8]` (gold, fine).
  3. **Do not change** `:6010` font-size strings, any `data-testid`, `data-band-share`, or any copy. Keep the duel + crowd sentences on the overlay: `tests/e2e/arena-humiliation.mjs:450,454,455` and `arenaVerdictCamera.test.ts:349-350` assert them. Moving them to the receipt is the deferred half of the old task and would widen the E2E contract — out of scope here.
  4. `:6024` prop label: `max-width: min(90vw, 1180px)`, `text-wrap: balance`, allow two rows, `fontSize: min(2vw, 2.2vh, 26px)`; keep the 22.5 px single row at 1440×900 only if the 96 px margins measure true.
  5. `arenaVerdictCamera.test.ts:356` — change the expected class to the new duel colour (`text-[#E9875B]`).
- **Acceptance:**
  - `./node_modules/.bin/tsx --test src/game/arenaVerdictCamera.test.ts` passes after the class-string update; no other assertion is touched.
  - `node tests/e2e/run-e2e.mjs --filter="arena-humiliation"` and `--filter="arena-fatality"` both green; the `:81-83` readouts still return duel, props and crowd text.
  - PIL on the recaptured 1440×900 settled frame, mask v > 0.55, s > 0.18: word region (x 315–1129, y 52–145) has **0.0 %** of glyph pixels in hue 275–350° (was 38.7 %); the MORS control stays 0.0 % and 100 % warm; word width stays ≥ 760 px (814 px now).
  - Prop line: either one row with ≥ 96 px margins each side or ≤ 2 rows; lowest bright row ≤ 306 px (34 % of 900; currently 219 px = 24.3 %); no prop glyph intersects the word box.
- **Out of scope:** moving duel/crowd sentences to the receipt, camera/band-share, word caps, any GLB, rig or Blender edit, AR101-01/02/05/06/07.
- **Rollback:** one commit touching only the poster block and one test string; reverting it restores the pink house but cannot break a save, a schema or an asset gate.
- **Runner-up / next: W2-CAPE-BIND-01 —** first move the cape world-tilt proof (`src/game/verdictClips.test.ts:342-368`) from `citizen` to `speculatrix_shade` and `executioner_carnifex_imperii` (the rigs that actually carry cloak vertices), then decide per zero-weight rig whether to bind an existing cloth piece to `cape` or drop its 19th track and say so in the manifest. Hold until the peer's rig rewrite closes and AR101-02 is green.

## Confidence

- **High** that the 11 verdict GLBs match the manifest and share one 19-track / 49–52-key shape with 11.1° / 9.9° peaks: parsed the current bytes twice (16:46, 16:54) and replayed the bone chain independently. The verdict GLBs did not change mtime during this read.
- **High** on the zero cape-weighted vertex counts for the five zero rigs: direct JOINTS_0/WEIGHTS_0 parse with no JOINTS_1; high on the six non-zero counts as of 16:54. **Medium** that the maroon slab in the 16:16 strike still is the Murmillo scutum rather than cloth: inferred from the zero cape weights, the shield rim boss and the "MURMILLO ARENA CHAMPION" caption.
- **High** on the 38.7 % magenta share and the 0.0 % MORS control: own PIL histogram, stated mask and boxes. The 814 px word box depends on the same mask and could move a few pixels with a different threshold.
- **High** that the verdictClips case fails now: executed twice, identical message. **Medium** that it is a transient artefact of the peer's 16:50:21 heir_female rig rewrite: the timestamps and the 0.02 rad rule agree, but the peer's window has not closed.
- **Unverified — no browser/E2E by me.** The 16:16 and 16:22 screenshots were produced by another process while the peer rewrote rigs and GLBs; I read their bytes but did not reproduce the runs, so the AR101-03 hue figures describe that capture, not a fresh playback.
- **Unverified — cape quality on a cloaked victim.** No capture shows a victim from the three cloak rigs; the 11.1° number is a quaternion replay, not a rendered cloth read.
- **Unverified — AR101-05:** the giant teal object is not identified (prop name, owner, whether intended); the occlusion share is an eyeballed crop box, not a mask. **Unverified — AR101-04:** no 4:3 or narrower frame was measured; the wrap forecast is from the missing max-width, not from a capture.
- **Unverified — AR101-06's in-engine look:** texture counts come from the GLB JSON, not from a WebGL frame; draw-call and fill-rate cost of the textured rigs was not measured. The heir rows were re-read at 16:56 during the peer's second rewrite and may move again.
- **Not run:** full `npm test`, `npm run lint`, `npm run build`, any other E2E filter, Blender, GIMP, image generation, any git write. `npm run wave:check -- --wave 101` was run only after this report and reported `ok 07-art-refiner.md`.

Only file written is this report. No app/tests/git changes.
