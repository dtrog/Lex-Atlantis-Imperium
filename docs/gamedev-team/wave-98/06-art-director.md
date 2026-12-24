# Wave 98 — Art Director Review

## Verdict

**Conditional pass — the ink-woodcut frame holds better than at any point since Wave 91, but the wave's largest new asset is invisible to both the gate and the game, and the humiliation verdict still paints in another house's palette.**

What is fixed and must stay fixed:

- **The north vista now has its cathedral.** The eclipse-lit spire that was hidden behind the Gate of Initiation in [living-atmosphere-overview.png](../../screenshots/living-atmosphere-overview.png) stands in the gap in [world-war-footing-live.png](../../screenshots/world-war-footing-live.png). Same centre window: mean luma **46.2 → 48.7**, warm-gold pixel share **0.95 % → 1.33 %** (PIL, boxes 640–1060 × 80–460 / 243–623). The eclipse disc now sits on the spire instead of on a roof-gap.
- **The MORS poster is sized right.** Warm glyph box **524 × 118 px** at x 458–982, y 30–148 on the 1440×900 strike frame, eyebrow at y 22–48, duel line y 205–228. Attacker's head starts near y 415, victim's near y 540 — no actor collision, and the word is readable at a glance. (The peer's 528×140 with a looser threshold agrees.)
- **The Last Breath pose reads.** In [arena-lastbreath-rise-live.png](../../screenshots/arena-lastbreath-rise-live.png) the condemned is propped on one arm and half-turned to the Emperor; at strike he is driven flat onto the blood ring. The three-beat grammar (wind-up → rise → strike) is legible from a still frame.
- **The verdict receipt is a proper ledger.** In [arena-humiliation-restored-live.png](../../screenshots/arena-humiliation-restored-live.png) "THE MOB REMEMBERS · HUMILIATION", the three thumb options as stamped chips and the "The tiers roar with laughter at Murmillo Arena Champion" paragraph read as one system and keep the crime record honest.
- **The new male cast is the best modelling of the wave** (docs/visuals previews, 06:36–06:39): the murmillo's bronze grille helm, red crest, oxblood tunic and gold-trimmed rectangular scutum; the retiarius's trident and net-arm; the white-bearded barbarian's fur mantle, round shield and axe. Same clay/hatch family as the existing cast — a clear advance on one hooded body for everyone.

What is not:

| # | Defect | Measured / proven | Cost to fix |
| :---: | :--- | :--- | :--- |
| 1 | Six new gladiator GLBs (7.6 MB) are in no manifest and no source file | 17.3–17.5k tris, 21 nodes, 0 anim; `asset:check` still "14 manifests · 115 artifacts · 0 mismatches" | 1 manifest + 2 registries + 3 verdict clip rigs |
| 2 | Humiliation verdict typography (hot pink → violet gradient, magenta glow, violet vignette) survives eight waves | `CombatArena3D.tsx:5819`, `:5822`, `:5781`; word fill hue 27° → 350° across the glyph | one block, one capture set |
| 3 | Arena champions still wear the executioner's body | `CombatArena3D.tsx:953-957` maps murmillo / retiarius / barbarian_warlord → `'executioner'` | same wiring as #1 |
| 4 | Four of nine high-res cast ids have no verdict clip (scribe, medicus, hound, lion) | `livingCast.ts:44-54`; `playVerdictClip` fails → `data-arena-verdict-clip="fallback"` | 4 rig clips or an explicit deferral |

**Flagship idea in one line — "The arena's own body":** a murmillo is not a hooded carnifex; put the forged gladiators on the sand — manifested, measured, wired, and still able to fall.

**Answer in one line:** **W2-MALE-CAST-01** — manifest the six male-cast GLBs, wire murmillo / retiarius / barbarian to their own models, author their two verdict clips each, and gate the result on the model attribute, the clip attribute and a recaptured frame diff.

Severity: P0 crash/data loss · P1 breaks the primary loop · P2 real but recoverable art or provenance defect · P3 polish. No P0/P1 in this seat's scope.

## Evidence inspected

**Provenance**

- Read window **2026-12-24 06:33–06:42 CET (05:33–05:42 UTC)**; `git rev-parse --short HEAD` = **e14e93d**; worktree dirty as handed over (62–63 status entries while reading).
- Dirty as handed over includes peer edits in `CombatArena3D.tsx`, `skinnedCastAnimation.ts`, `arenaAudio.ts`, `audio.ts`, `musicEngine.ts`; regenerated `docs/screenshots/arena-*.png`; untracked wave-97 reports, `docs/art/immersive-cast/` sources, `public/textures/immersive-{cast,vfx}/`, `scripts/blender/immersive_cast_*.py`, `scripts/gimp/immersive_cast_textures.py`, `docs/visuals/character_{murmillo_bulwark,retiarius_netcaster,barbarian_warlord}_preview.png`, and the six new GLBs below. Wave-98 peer reports appeared while I read (03, 04, 05, 07, 08, 01, 02).
- Asset files kept updating during the read: barbarian preview and GLB at 06:38, scripts at 06:26; the immutable baseline repeated at 06:40:39Z and 06:41Z was still **14 manifests · 115 artifacts · 0 mismatches**.
- Report-only seat: the only file written is this report. No git write, no app/test change, no browser or E2E, no Blender/GIMP/image generation.

**Source read (current worktree)**

- `src/components/CombatArena3D.tsx`: verdict overlay CSS `:5749-5775`; vignette `:5781`; `:5806-5850` word, gradient, filter, prop label, duel line, crowd line; `:930-961` `skeletalModelForCombatUnit`; `:4261-4396` humiliation props; `:4440-4470` verdict clip selection; `:2480-2483` `data-battle-highres-models`; `:5544-5545` `data-battle-fullscreen/clean`.
- `src/components/world3d/livingCast.ts`: `:36-56` `HighResCastModelMeta` + `HIGH_RES_CAST_MODELS`; `:60-110` `prepareVerdictClips` gates.
- `src/components/scene3d/arenaGearProps.ts`: `:49-60` palette, `:69-117` chicken / sceptre / diaper builders.
- `src/components/TitleScreen.tsx`: `:26-47` key-art `<img class="object-cover">` + scrims; `:76-113` button row.
- `scripts/blender/immersive_cast_male.py`: `:1` docstring, `:534` `BUILDERS`, `:547-553` writes only `TMP/*_audit.json`.
- `scripts/asset-provenance.mjs`: `:86-96` walks `docs` for manifests only (the reason the gate cannot see unlisted GLBs).
- `src/game/verdictClips.test.ts`, `tests/e2e/arena-fatality.mjs`, `scripts/blender/arena_lastbreath_clips.py` (existing five-rig pattern).

**Images viewed with `read_image`**

- Arena: `arena-show-clean-live.png`, `arena-fatality-windup-live.png`, `arena-fatality-strike-live.png`, `arena-fatality-strike-settled-live.png`, `arena-fatality-restored-live.png`, `arena-lastbreath-rise-live.png`, `arena-lastbreath-strike-live.png`, `arena-humiliation-windup-live.png`, `arena-humiliation-strike-live.png`, `arena-humiliation-strike-settled-live.png`, `arena-humiliation-restored-live.png`, `arena-shame-writhe-live.png`.
- City / UI: `world-war-footing-live.png`, `living-atmosphere-overview.png`, `acta-diurna-live.png`.
- Art: `docs/visuals/character_murmillo_bulwark_preview.png`, `..._retiarius_netcaster_preview.png`, `..._barbarian_warlord_preview.png`, `src/assets/images/title_bg_1796062836752.jpg`, plus the three untracked `artifacts/immersive-cast-textures/{materials,effects}_before_after.png` and `motion_sheet.png`.
- Crops (read-only, `/tmp`): label crops of the city vista, the damage-chip crop, and the word-gradient region of both strike frames.

**Commands actually run (all read-only)**

- `npm run asset:check` — twice (06:35, 06:40:39Z): "14 manifests · 115 artifacts · 0 mismatches; generator pins 10/10 verified · 12 missing provenance (warn) · 4 advisories (non-fatal)".
- GLB JSON parse (python `struct`/`json`): triangle counts, nodes, animations, image counts for all six new GLBs and the eight existing rigged cast GLBs.
- PIL: word-gradient band colours, MORS warm-glyph box, cathedral centre-window luma/warm share, label-crop inspection, chip-region luma, diaper luminance statistics.
- `git rev-parse`, `git status --short`, `ls`, `grep` — read-only.
- **Not run:** `npm test`, `npm run lint`, `npm run build`, any E2E/browser, Blender, GIMP, image generation, `git diff` writes.

**Capture freshness (local mtime, 2026-12-24)**

| Capture | mtime | What it proves |
| :--- | :---: | :--- |
| `arena-show-clean-live.png` | 06:06 | Live show, four units, damage chips, no verdict overlay |
| `arena-fatality-windup-live.png` | 06:06 | Wind-up, "THE THUMBS TURN DOWN" / "THE THRONE ANSWERS" |
| `arena-fatality-strike-live.png` | 06:06 | MORS strike, light streak on the blood ring |
| `arena-fatality-strike-settled-live.png` | 06:06 | Settled strike, MORS word box measured here |
| `arena-fatality-restored-live.png` | 06:06 | The Verdict receipt, MORS block |
| `arena-lastbreath-rise-live.png` | 06:06 | Condemned propped up before the blow |
| `arena-lastbreath-strike-live.png` | 06:06 | Same frame as fatality strike (duplicate, peer AR98-04) |
| `arena-humiliation-windup-live.png` | 06:13 | Wind-up, "INFANCY IS DECIDED BY THE THUMBS NOW." |
| `arena-humiliation-strike-live.png` | 06:13 | HUMILIATION strike; word gradient measured here |
| `arena-humiliation-strike-settled-live.png` | 06:13 | Settled props: diaper, chicken, scepter frames |
| `arena-shame-writhe-live.png` | 06:13 | Shame-writhe pose mid-beat |
| `arena-humiliation-restored-live.png` | 06:13 | Verdict receipt for HUMILIATION |
| `world-war-footing-live.png` | 01:45 | New eclipse cathedral in the vista, seven plaques |
| `living-atmosphere-overview.png` | 23:00 (23 Dec) | Earlier vista without the cathedral (before side) |
| `acta-diurna-live.png` | 05:17 | In-world board: legible in a close camera |
| `character_*_preview.png` (three) | 06:36–06:39 | New male cast turnarounds and poses |
| `docs/visuals/title_bg_1796062836752.jpg` (source key art) | — | 1376×768; no rendered title capture exists |

**Measurement ledger (recomputed in this session)**

| Quantity | Value |
| :--- | :--- |
| MORS warm-glyph box (`arena-fatality-strike-live.png`) | 524 × 118 px, x 458–982, y 30–148 |
| HUMILIATION word fill, top third / middle third (bright pixels, PIL) | (242,203,170) hue 27° / (236,165,177) hue 350° |
| MORS word fill, top third / middle third (same method) | (234,207,145) hue 42° / (229,171,86) hue 36° |
| Cathedral centre window mean luma, old vista → new vista | 46.2 → 48.7 |
| Cathedral centre window warm pixel share, old → new | 0.95 % → 1.33 % |
| Damage-chip region mean luma / max | 37.7 / 195.2 |
| `asset:check` (twice) | 14 manifests · 115 artifacts · 0 mismatches; 12 warnings · 4 advisories |
| New GLBs (unrigged + rigged) | 1.09 + 1.44, 1.08 + 1.42, 1.12 + 1.50 MB = 7.6 MB |
| New GLB triangles | 17,301 (murmillo) · 17,491 (retiarius) · 17,501 (barbarian) |
| Existing rigged triangles (band) | 12,376 (heir male) → 23,716 (vanguard); executioner 21,468 |
| New rig topology | 21 nodes, 0 animations, 8–9 embedded images each |

**Tool state at read time.** Peers were writing wave-98 reports (03, 04, 05, 07, 08 at 06:38–06:39; 01, 02 followed) and an untracked "immersive cast" pipeline was in flight: `docs/blender/immersive_cast_textures_manifest.json` (06:20), `scripts/gimp/immersive_cast_textures.py` (06:17), `scripts/blender/immersive_cast_kit.py` and `_male.py` (06:26), GLBs and previews (06:34–06:39). I read 07-art-refiner.md to avoid duplicate claims: its W2 is the cape counter-pitch, the mock props are its runner-up `W2-MOCK-PROPS-01`, the duplicate capture is its AR98-04. None of it touches the male-cast asset or its manifest, which is the gap below.

## Findings

### Art Director

| ID | Sev | Evidence | Impact / repro | Recommended fix |
| :--- | :---: | :--- | :--- | :--- |
| AD-98-01 | P2 | `CombatArena3D.tsx:5819` word gradient `#FFF6E6 0% → #FFE29A 30% → #FF9BD1 68% → #B44BD6 100%`; `:5822` `drop-shadow(0 0 32px rgba(255,130,210,.8))`; `:5781` violet vignette `rgba(34,8,34,0.5)`; props `#FFE6A8`, duel `#FF9BD1`, crowd `#FFB3D6` (`:5834-5843`). PIL on `arena-humiliation-strike-live.png`, bright glyph pixels: top third (242,203,170) hue 27°, middle third (236,165,177) hue 350°. MORS block for contrast: `#FFF4CF → #F0C35C → #D06232 → #8E2022`, `rgba(255,113,46,.8)` glow, `rgba(20,4,4,.56)` vignette. Repro: view the two humiliation strike frames beside the fatality strike. | Same mechanic, two incompatible houses: the death verdict reads as Imperial Judgment; the mock verdict reads as candy burlesque — the Roman mockery is funny enough without neon. Wave-91 **W2-TYPE-PLAQUE-01** is still unshipped after seven waves; only the camera/band half landed. | Carry W2-TYPE-PLAQUE-01 as its own task (not a secondary): flat bone/gold fill for both words, no magenta glow, no violet vignette, ≤2 rows under the word, move duel + crowd sentences to the verdict receipt. Gate: no low-sat glyph pixel in hue 280–330°, title block bottom ≤34 % of viewport, no title box intersects either head box. |
| AD-98-02 | P2 | `livingCast.ts:44-54`: `verdictUrl` present for citizen, vanguard, executioner, heir_female, heir_male; **absent** for scribe, psychiatrist, hound, lion (`:40` "five humanoid rigs only"). `CombatArena3D.tsx:4440-4462`: `playVerdictClip` false for every victim → `data-arena-verdict-clip="fallback"` and the procedural flop stays. | Every beast execution (hound, lion — both on the seeded arena card) and everything the Medicus sends to the sand never rises from the Last Breath; the headline verdict pose remains humanoid-only. | `W2-VERDICT-BEAST-01` (runner-up): author a quadruped rise/flinch clip pair for hound and lion (verdict GLB ≤120 KB each) or state the deferral in `livingCast.ts` and in the venue copy. Do not let a fallback silently pass as the feature. |
| AD-98-03 | P3 | [arena-show-clean-live.png](../../screenshots/arena-show-clean-live.png), crop x 500–940, y 335–430: four rounded HTML chips, fill rgb(5,5,8), hairline dark-rose border, pale-rose numerals, two pairs stacked; region mean luma 37.7, max 195.2; bodies overlap the units' heads and each other. | The damage forecast is the only HUD surface in the arena that does not share the amber/cyan house rules; at a glance it reads as four empty dark boxes with pink outlines. | Restyle as slate/ink cards: opaque `#120D0E`, 2 px ink border with a gold hairline, bone numeral (no pink), one chip per target or a tight stack with 4 px gap, positioned above the head with a leader tick; recapture. |
| AD-98-04 | P3 | `world-war-footing-live.png`: subtitle of the Panem et Circenses plaque cuts mid-phrase at "IMPERATOR AURELIAN · THE …"; the Chancery and Basilica plaques sit over the towers/rose window (crop verifies both). Seven plaques over eight landmarks in the vista. | The best new art in the frame (the eclipse cathedral) is only partly covered, but the plaques still occlude the landmark roofs they name, and truncated subtitles look like a bug on a hero screen. | Move the Chancery plaque above its spire, shorten or wrap the subtitle instead of ellipsing a title, and lift plaque anchors off roof ridges (or fade plaques to a dot when the camera is centred on a landmark). |
| AD-98-05 | P3 | `TitleScreen.tsx:32` `object-cover object-center` on key art 1376×768; on 1440×900 it scales ×1.1719 to 1612×900 and crops 86 px per side — the right-hand gothic tower and the parchment border are cut. Scrims `:38`, `:42` darken the left third as designed. No title capture exists in `docs/screenshots/`. | Unverified in pixels (no capture). The key art itself (cathedral, eclipse, armoured hull) is the clearest statement of the project's look anywhere; it deserves a proof frame and a crop that keeps its frame. | Capture one 1440×900 title frame into the proof set; if the tower crop is visible there, switch to `object-contain` on a dark plate or repaint at 16:10. |

**Positive but worth recording (not findings).** The duel-line type (cream small-caps serif against the arena) is the right voice for both verdicts. The eclipse cathedral, the MORS box and the return-to-arena receipt are the three best-looking surfaces in the wave. `arena-lastbreath-strike-live.png` is byte-identical to `arena-fatality-strike-live.png` (same sha256 `212a38df…`) — already claimed by peer 07 as AR98-04; not counted twice here.

### Asset Forge — merged seat 19

| ID | Sev | Evidence | Impact / repro | Recommended fix |
| :--- | :---: | :--- | :--- | :--- |
| AF-98-01 | P2 | Six new GLBs stamped 06:34–06:38 CET: `public/models/{murmillo_bulwark,retiarius_netcaster,barbarian_warlord}.glb` (1.09 / 1.08 / 1.12 MB; 17,301 / 17,491 / 17,501 tris; 1 node, 8–9 embedded images) + `public/models/rigged/*_rigged.glb` (1.44 / 1.42 / 1.50 MB; same tris; 21 nodes; 0 animations; 8–9 images). Total 7.6 MB. **No manifest**: `docs/blender/` has 13 manifests, none for the male cast (script `:547-553` writes audits to TMP only); `grep` for `murmillo_bulwark.glb` etc. in `src/` and `docs/blender/` = 0 hits. `npm run asset:check` stays green because it walks manifests only. | The green gate cannot fail for the largest asset of the wave: 115 artifacts visible, 6 GLBs invisible. Nothing in the game loads them either — `CombatArena3D.tsx:953-957` still returns `'executioner'` for murmillo, retiarius, barbarian_warlord, so the Arena Champion in every reviewed strike frame is still the hooded Carnifex. | **W2-MALE-CAST-01** below: a manifest the gate walks, the two registries, and verdict clips for the three new rigs. |
| AF-98-02 | P2 | Naive wiring would lose the Last Breath: a new id without `verdictUrl` gets an empty clip list (`livingCast.ts:44-54`, `:60-110` requires both clips, ≥16 quaternion tracks, first/last sample within 0.02 rad of the procedural defeat pose); `CombatArena3D.tsx:4440-4462` then sets `data-arena-verdict-clip="fallback"`. | The arena's most common victims (murmillo, retiarius, barbarian) would drop from the six-wave Last Breath back to the procedural flop — a silent regression that only a screenshot would show. | Ship the two clips per new rig in the same change: `public/models/verdict/arena_lastbreath_{murmillo_bulwark,retiarius_netcaster,barbarian_warlord}.glb` (armature-only, 0 tris, ≤120 KB, 19+ bones, `verdict_last_breath` 1.60 s + `verdict_shame_writhe` 1.70 s), registered in `arena_lastbreath_manifest.json` and in `verdictClips.test.ts`. |
| AF-98-03 | P2 | 25 new immersive-cast textures (21 in `public/textures/immersive-cast/`: `ic_*_1024.jpg` + `_normal_512`/`_rough_512`/`_emissive_512`; 4 in `immersive-vfx/`) are manifested in `docs/blender/immersive_cast_textures_manifest.json` (25 files, 13 sources) and gate-clean — but `grep -rln "immersive-cast|immersive-vfx|immersive_cast" src/` = 0 files. | The work is good (before/after: linen with Greek-key border, oxblood felt rosettes, riveted blackened steel, ink-brush dust / slash / blood) and currently invisible: no material consumes one byte. An unpriced staged set reads to the next wave as done when it is not. | Either wire at least the four surface families the city/cast share (linen, felt, bronze filigree, blackened steel) or record in the manifest `status: staged, consumer: none` so the gate and the next seat agree. |
| AF-98-04 | P3 | Gate output: 12 missing-provenance warnings, 4 advisories — three are screenshot drift on `docs/screenshots/living-atmosphere-{overview,immersive,palace}.png` (advertised sha ≠ disk; e.g. overview `849561076e83…` vs `9ca24c741a91…`), one superseded `public/textures/arena_sand.jpg` baseline; the living-atmosphere manifest also has no generator pin (as do several others). | "0 mismatches" sits next to three proof images that no longer match their manifest and a proof set one wave old; a reviewer cannot use the manifest hashes as evidence. | Refresh those three hashes in `docs/art/living-atmosphere-manifest.json` after the next recapture, and add the check AF-98-01 exposed: flag any `public/models/**/*.glb` not present in any manifest (coverage, not just manifest internals). |
| AF-98-05 | P3 | New rigs are 17.3–17.5k tris, inside the existing band (citizen 15,708 · psychiatrist 17,844 · executioner 21,468 · vanguard 23,716), but 1.42–1.50 MB against 0.77–1.04 MB for comparable rigs, with the same 8–9 embedded images carried twice (unrigged preview + rig), 15.2 MB before the verdict clips. | No hard budget is written down anywhere for the new set, so the next seat cannot tell intended weight from drift. | Have the manifest record `tris`, `bytes`, `embeddedImages`, `nodes`, `animations` per GLB and set the ceiling the wave accepts (suggest: rigged ≤1.6 MB, ≤18,000 tris; previews not loaded by the runtime). |

**Forge positives.** The generated set is coherent with the cast (no off-palette asset in the previews), the new `immersive_cast_textures_manifest` is the most complete of the new records (generator, generatorSha256, tool, rebuildCommand, sourceProvider, 25 files hashed), and the before/after sheets show real authored print and patina, not just upscales.

## Wave-2 task

### W2-MALE-CAST-01 — Put the three forged gladiators on the sand: manifest, wire, and let them fall

**Goal.** Make the wave's new male cast real: the six GLBs enter a manifest the provenance gate walks; murmillo, retiarius and barbarian_warlord fight as themselves instead of the Carnifex; and each new rig gets the two verdict clips so the Last Breath and the shame-writhe still play on the most common arena victims. One flagship idea, one forge task: *the arena's own body.*

**Files.**

- `docs/blender/immersive_cast_male_manifest.json` (new, modelled on `living_cast_manifest.json` / `immersive_cast_textures_manifest.json`; generator + sha256, six GLBs with bytes / sha256 / tris / nodes / animations / images, the three verdict GLBs).
- `src/components/world3d/livingCast.ts` — extend `HighResModelId` and `HIGH_RES_CAST_MODELS` (`:44-54`) with `murmillo_bulwark`, `retiarius_netcaster`, `barbarian_warlord` (url / sourceUrl / label / verdictUrl) and include them in the preload path.
- `src/components/CombatArena3D.tsx:953-957` — split the case: `murmillo → 'murmillo_bulwark'`, `retiarius → 'retiarius_netcaster'`, `barbarian_warlord | barbarian_raider → 'barbarian_warlord'`; leave `imperator | praetorian | citadel_sentinel | sentinel → 'executioner'`.
- `scripts/blender/arena_lastbreath_clips.py` + `docs/blender/arena_lastbreath_manifest.json` — three new rig entries; outputs `public/models/verdict/arena_lastbreath_{murmillo_bulwark,retiarius_netcaster,barbarian_warlord}.glb`.
- `src/game/verdictClips.test.ts` (three new cast rows), `tests/e2e/arena-fatality.mjs` (model attribute + recapture), optional `tests/e2e/arena-cast-models.mjs`.

**Acceptance.**

1. **Manifest.** `npm run asset:check` exits 0 with the new manifest counted and **0 mismatches**; all six GLB sha256 values equal disk. Expected summary: manifests 14 → 15, artifacts 115 → 121. (The gate must actually list the new files; a green run with 115 artifacts does not count.)
2. **Budgets, recorded and met.** Each unrigged GLB ≤ 1.2 MB and ≤ 18,000 tris; each rigged GLB ≤ 1.6 MB, 21 nodes, 0 animations, same tri count as its preview; each verdict GLB ≤ 120 KB, 0 tris, 19+ joints, clips `verdict_last_breath` (1.60 s) and `verdict_shame_writhe` (1.70 s), first/last samples within 0.02 rad of the procedural defeat pose.
3. **Wiring.** In the seeded bout, `container.getAttribute('data-battle-highres-models')` contains `murmillo_bulwark` and not `executioner` for a murmillo; same for retiarius → `retiarius_netcaster`; no `[living-cast] verdict clips failed` warning in the run log.
4. **No Last Breath regression.** `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/arena-fatality.mjs` passes: `data-arena-verdict-clip="last_breath"`, state `playing`, rise head delta ≥ 0.25 m, rise crop ratio ≥ 0.02.
5. **Measurable visual check.** Recapture `arena-show-clean-live.png`, `arena-fatality-strike-settled-live.png` and `arena-humiliation-strike-settled-live.png` at 1440×900. Against the Wave-98 frame, inside the murmillo unit's reported bounding box **≥ 5 % of pixels change by |Δluma| > 12**, while two 160×100 empty-sand control boxes stay **≤ 1 %** (camera and sand unchanged). In the recaptured `arena-show-clean-live.png` the murmillo's head crop (top 80 px of its box) must change ≥ 15 % from the hooded gold mask to the bronze grille helm with red crest; include the box coordinates and both percentages in the task note.
6. **Tests.** `npm run lint` exit 0; `npx tsx --test src/game/verdictClips.test.ts` green.

**Out of scope.** Verdict typography and the humiliation palette (AD-98-01), peer 07's cape channel and crowd flash, mock props (`W2-MOCK-PROPS-01`), beast clips (AD-98-02), titles, camera, the untracked texture wiring (AF-98-03), any commit or git operation.

**Runner-up.** **W2-SHAME-KIT-01** — after peer `W2-MOCK-PROPS-01` fixes scale and parenting, replace the three procedural primitive props with authored GLBs in one Blender file (`scripts/blender/arena_shame_kit.py` → `public/models/props/diaper_of_shame.glb`, `pacifier_sceptre.glb`, `rubber_chicken.glb`): cloth-folded diaper with bone pins and wax seal, ivory-and-gold sceptre, ink-painted rubber chicken; one manifest entry each; gate the recaptured humiliation strike frame for zero pure-white pixels (min RGB ≥ 245) inside the diaper region and a prop height ≤ 55 % of the standing attacker. Second runner-up if that is claimed: `W2-VERDICT-BEAST-01` (AD-98-02).

## Confidence

- **High** on the code facts: the verdict CSS, the high-res registry, the archetype switch and the gate's manifest-only walk were read verbatim in the worktree at e14e93d; the asset:check output was repeated twice.
- **High** on the measured numbers: MORS box, word-band hues, cathedral luma/warm pixel share, GLB sizes/tris/nodes were computed from the files on disk with PIL / `struct`+`json` in this session.
- **High** on "the new GLBs are in no manifest and no source file": exhaustive grep for the three file stems in `src/` and `docs/blender/` returned nothing, and the gate count did not move after they landed.
- **Medium** on the visual reading of the humiliation word gradient — the measured band hues show the rose shift begins mid-glyph, but the violet end sits in the last third of the glyph and my box threshold under-samples it; the CSS is the proof, the pixels corroborate the direction.
- **Unverified — no browser/E2E run:** that the new models actually load and animate in the arena (I only parsed the GLBs and read the wiring); that the recaptured diff thresholds in #5 are reachable (targets, not measured); that `arena-fatality.mjs` passes; that the "14 → 15 manifests / 115 → 121 artifacts" forecast is exact (derived from the gate's counting rules, not run with a manifest).
- **Unverified — no capture exists:** the title-screen crop claim (AD-98-05) is arithmetic from the source image size and `object-cover`, not an observed frame; there is no title screenshot in `docs/screenshots/` to check it against.
- **Unverified — new asset quality in engine:** the new GLBs' materials in WebGL, their scale against the existing cast on the sand, and whether their 17.3–17.5k tris / 1.4–1.5 MB hold the arena's draw-call budget; only the preview renders and the GLB JSON were inspected. The immersive-cast images and previews were still being written during the read (06:34–06:39), so their sha256 values are as of that minute.
- **Not run:** `npm test`, `npm run lint`, `npm run build`, any E2E or browser, Blender, GIMP, image generation, any git write.

Only file written is this report. No app/tests/git changes.
