# Wave 101 — Art Director Review

## Verdict

**Direction holds, ship state does not: the arena reads better than in Wave 98, but the asset forge is red at this reading — 2 provenance mismatches and 1 verdict-clip contract failing while the peer's immersive-cast rebuild is still writing files.** Art-direction verdict: **PASS with P2s**. Asset Forge (merged seat 19): **WITHHELD — in-flight red, not a shippable tree yet.** No P0/P1 in art direction; the two P1s below are Asset Forge and both disappear the moment the rebuild is frozen and re-derived.

What holds and must not regress:

- **The Last Breath cape is no longer a plank.** Wave 99's world-space gravity hang is quoted at 108.0° → 11.1° world tilt (live 10.6°); the new [arena-lastbreath-rise-live.png](../../screenshots/arena-lastbreath-rise-live.png) (16:16) reads cleanly: the murmillo props on one arm behind an oxblood curved shield, cream shin wraps lit, executioner set left, "THE THRONE ANSWERS". The three-beat grammar is still legible from a still.
- **MORS is still the house style at its best.** [arena-fatality-strike-settled-live.png](../../screenshots/arena-fatality-strike-settled-live.png) keeps the gold → orange → blood word, warm ivory eyebrow and duel line, full arena staging; no actor collision.
- **The new cast is now actually on the sand.** [arena-show-clean-live.png](../../screenshots/arena-show-clean-live.png) (16:28) shows an 8-unit House Card: murmillo (red crest, grille helm), retiarius, praetoria sentinel and barbarian warlord alongside the sentinel, hound and lion. Earlier art review had only murmillo + retiarius in the default show — 4 of 6 immersive-cast adults are now in it.
- **Wave-2 materials are a real step up.** [character_heir_female_preview.png](../../visuals/character_heir_female_preview.png) (16:46) shows teal court silk with rosette medallions, ivory brocade with a fine diagonal texture and gold pin/trim — textile relief rather than flat colour. The 23-texture manifest has generator pins verified (11/11).
- **The verdict receipt still reads as one ledger** ([arena-humiliation-restored-live.png](../../screenshots/arena-humiliation-restored-live.png), 16:22: THE VERDICT / BONA, the five prop attributions, the return button).

What does not (detail in Findings):

| # | Defect | Measured / proven | Cost to fix |
| :---: | :--- | :--- | :--- |
| 1 | "strike-live" humiliation still is a wind-up frame | word-band bright fraction 0.0435 vs 0.1745 settled; mean RGB diff 5.7 vs wind-up, 27.8 vs settled | picker condition + one capture |
| 2 | A near-camera prop occludes the right edge of every recaptured humiliation frame | dark-green faceted mass with orange rim, x ≈ 1240–1440, y ≈ 140–900 (≥ 8 % of frame); absent in HEAD's settled frame | camera/brazier cull + recapture |
| 3 | HUMILIATION typography is still magenta → violet | `CombatArena3D.tsx:6012`, `:6017`, `:6027–6028`; third wave carried | one block, one capture set |
| 4 | Five pink-bordered damage chips overlap the 8-unit show | chips −3, −3, −3, −3, −6 across the cluster in `arena-show-clean-live.png` | chip anchoring/consolidation |
| 5 | Provenance gate red (in flight) | `asset:check`: 17 manifests · 162 artifacts · **2 mismatches** | re-derive manifests after freeze |
| 6 | `verdictClips.test.ts` red (in flight) | "1 of 10 case(s) failed … heir_female last_breath cape.quaternion: first sample 0.0892 rad from defeat end" | regenerate 11-rig clip family after freeze |

**Flagship idea in one line — "Freeze, re-derive, prove":** an art pass only counts once the rigs stop moving, the manifests and verdict clips are re-derived from that frozen rig, and the recaptured still actually shows the beat its filename names.

**Answer in one line:** **W2-ART-FREEZE-PROOF-101** — after the peer's cast freeze, regenerate the verdict-clip family and both stale provenance entries, make the humiliation still-picker require the painted HUMILIATION beat, fix the foreground occlusion, and recapture the humiliation proof set.

Severity: P0 crash/data loss · P1 blocks the gates / primary loop · P2 real but recoverable art or provenance defect · P3 polish. No P0 in this seat's scope.

## Evidence inspected

**Provenance**

- Read window **2026-12-24 16:44–16:52 CET**; `git rev-parse --short HEAD` = **67a6d28** ("feat: add immersive cast 3D models, textures, and team waves 97-99 documentation"). Worktree dirty as handed over; the peer's immersive-cast rewrite is still active.
- Peer files were observed changing **during** this reading: `public/models/rigged/heir_female_rigged.glb` 1,156,892 B / `a637fb66e12d…` at 16:44 → 1,143,684 B / `0d570cfa9c70…` at 16:50:21; `public/models/arena_lion_highres.glb` 796,312 B / `2411443c…` at 16:46:47. Read-only seat: no git write, no app/test change, no browser, no Blender/GIMP run.
- Uncommitted peer state relevant here: `src/components/world3d/livingCast.ts` (six new `verdictUrl`s), `src/game/verdictClips.test.ts`, `src/components/CombatArena3D.tsx` (+248 lines), `scripts/blender/arena_lastbreath_clips.py` (5 → 11 rigs), `docs/blender/arena_lastbreath_manifest.json` (rigCount 11, 624,256 B), plus untracked `docs/blender/immersive_cast_wave2_manifest.json`, `docs/art/immersive-cast/review.json` (08:21, needs_revision), `docs/art/immersive-cast/motion-repair-metrics.json` (15:59) and `docs/visuals/immersive-cast-motion-sheet.png` (15:58).
- `docs/gamedev-team/wave-101/` was empty at 16:43 and still held no peer note at 16:50, so this report speaks only from the worktree, not from Wave-101 peers.

**Commands actually run (read-only)**

- `node scripts/asset-provenance.mjs` at 16:47 and again at 16:51:29 → "17 manifests · 162 artifacts · 2 mismatches · generator pins 11/11 verified · 14 missing provenance (warn) · 4 advisories (non-fatal)". Mismatches: `docs/blender/arena_lastbreath_manifest.json` files[3].sourceRig `public/models/rigged/heir_female_rigged.glb`; `docs/blender/living_cast_manifest.json` assets[1].glb `public/models/arena_lion_highres.glb`.
- `./node_modules/.bin/tsx --test src/game/verdictClips.test.ts` → file-level fail: "1 of 10 case(s) failed … heir_female last_breath cape.quaternion: first sample 0.0892 rad from defeat end" (`src/game/verdictClips.test.ts:451:9` → `:193:16`).
- PIL comparisons on the 16:22 humiliation stills (1440×900 RGB): mean abs diff strike-live vs wind-up **[5.69, 4.26, 2.72]**, vs shame-writhe [5.18, 3.83, 2.48], vs settled **[27.78, 22.60, 16.67]**; bright (>140) fraction of the word band (300–1140 × 35–175) 0.0435 / 0.0436 / 0.0435 vs **0.1745** settled (mean luma 24.1 / 24.3 / 24.3 / 64.9).
- `shasum -a 256` + `stat` on the two mismatched GLBs at 16:51:14; `file` checks on four preview PNGs (all true PNG, 1860×1760); `grep` of `docs/blender/*.json` for `sovereign_male|sovereign_female` → no manifest mentions the two new 16:32/16:42 sheets.

**Source read (current worktree)**

- `src/components/CombatArena3D.tsx:5978`, `:5997`, `:6012`, `:6017`, `:6027–6028` (humiliation palette and glow); `src/components/world3d/livingCast.ts:43-45`, `:61-64` (verdictUrl map).
- `tests/e2e/arena-humiliation.mjs:282-288` (recorder spec), `:437-439` (beat list assertion), `:494-498` (strike still pick), `:504-507` (settled pick); `tests/e2e/arena-cinematic-wait.mjs:109` (`beatsDone` latch).
- `docs/blender/arena_lastbreath_manifest.json:9`, `:12`, `:147-148`; `docs/blender/living_cast_manifest.json:56-58`; `scripts/blender/arena_lastbreath_clips.py:53`, `:760`; `docs/blender/immersive_cast_female_manifest.json:19-21`.
- `docs/civic-art-direction.md:706-779` (§VII provenance, §VIII source map); `docs/gamedev-team/wave-98/06-art-director.md`; `docs/gamedev-team/wave-100/03-verification.md:66`, `:79`, `:87`; `docs/gamedev-team/wave-100/04-review.md:15`, `:64`, `:98`.

**Images viewed with `read_image`**

- `docs/screenshots/arena-fatality-strike-settled-live.png`, `arena-lastbreath-rise-live.png`, `arena-humiliation-windup-live.png`, `arena-humiliation-strike-live.png`, `arena-humiliation-strike-settled-live.png`, `arena-shame-writhe-live.png`, `arena-humiliation-restored-live.png`, `arena-show-clean-live.png`, `arena-highres-mob-live.png`, `immersive-cast-arena-show-live.png`.
- `docs/visuals/character_heir_female_preview.png`, `docs/visuals/immersive-cast-motion-sheet.png` (1850×3200; 8 rigs × walk + attack, 16 rows, readable).
- Historical: HEAD's committed `docs/screenshots/arena-humiliation-strike-settled-live.png` (extracted read-only to `/tmp/head_hum_settled.png`) — clean right edge, three fallen bodies, old framing.
- Crop `/tmp/blob_crop.png` (x 1180–1440, y 100–900 of the settled frame) to read the foreground mass.

### Recapture timeline (file mtimes, read from disk)

| Shot | mtime (CET) | Bytes | What the frame actually shows |
| :--- | :--- | ---: | :--- |
| `arena-fatality-windup-live.png` | 16:16:18 | 1,638,760 | wind-up copy "THE THUMBS TURN DOWN / THE THRONE ANSWERS", sword raised |
| `arena-lastbreath-rise-live.png` | 16:16:18 | 1,638,263 | same banner, murmillo rising behind shield |
| `arena-fatality-strike-live.png` | 16:16:20 | 1,603,222 | MORS word at the strike, slash arc and blade; byte-identical twin of `arena-lastbreath-strike-live.png` (sha256 `806ae83c…`) |
| `arena-fatality-strike-settled-live.png` | 16:16:21 | 1,586,604 | settled MORS card, clean, victim down |
| `arena-fatality-restored-live.png` | 16:16:21 | 1,101,161 | THE VERDICT sheet, "THE MOB REMEMBERS · MORS" |
| `arena-shame-writhe-live.png` | 16:22:14 | 1,683,831 | wind-up copy + writhe; right-edge mass |
| `arena-humiliation-windup-live.png` | 16:22:17 | 1,687,020 | wind-up copy; right-edge mass |
| `arena-humiliation-strike-live.png` | 16:22:17 | 1,676,919 | **wind-up copy again** — no HUMILIATION word |
| `arena-humiliation-strike-settled-live.png` | 16:22:17 | 1,749,201 | HUMILIATION word, 5-prop list, right-edge mass |
| `arena-humiliation-restored-live.png` | 16:22:17 | 1,084,777 | restored THE VERDICT sheet, clean |
| `arena-show-clean-live.png` | 16:28:49 | 1,156,545 | 8-unit House Card, 5 pink chips |
| `immersive-cast-arena-show-live.png` | 15:39 | 1,177,684 | 8-unit show, no chips, new cast visible |
| `arena-highres-mob-live.png` | 15:45 | 1,081,733 | world overview arena, new cast around/inside the ring |
| `character_heir_female_preview.png` | 16:46 | 3,330,833 | teal rosette silk + ivory brocade, gold; 6 views + 2 bend poses |
| `character_sovereign_{male,female}_preview.png` | 16:32 / 16:42 | 3.10 / 3.09 MB | not viewed, not in any manifest |
| `character_matrona_consort_preview.png` | 16:12 | 3,601,175 | not viewed this pass |
| `immersive-cast-motion-sheet.png` | 15:58 | 1,492,492 | 8 rigs × walk + attack motion sheet |

The 16:22:14–17 cluster is one run; the 16:16 cluster another. Two different runs produced the two verdict proof sets, three minutes apart, and only the fatality one ends on a still whose content matches its name.

### Palette conformance against `docs/civic-art-direction.md` §I

| Token in the art direction | Where it reads now | Verdict |
| :--- | :--- | :---: |
| Brass/gold `#d4a44a`, `#ffcf78`, `#e69c32` — "civic warmth" | MORS word, brazier flames, trims, receipt | conforms |
| Crimson `#641c24`, `#65101b`, `#7c3626` — arena and rites | banners, blood decals, oxblood shield/kilt | conforms |
| Holo cyan `#3ee8d2` / violet `#c792e8` — "the ghost in the machine" | holo ring, visor bars, sparks, verdict panel accents | conforms, as accent |
| Ink/basalt `#1e1d26`, `#10121d`, `#35313d` | stands, walls, sky | conforms |
| **Not in the palette:** `#FF9BD1` → `#B44BD6` + `rgba(255,130,210,0.8)` | HUMILIATION word, eyebrow, flare, duel and crowd lines | **breaks** |
| **Not in the palette:** `#D77AA8` / `#FFB3D6` chip borders and text | damage chips over the arena | **breaks** |

### Reading the findings

- **AD-101-01 is the most consequential for review, not for play.** No player sees a wrong frame on disk, but every reviewer and every Codex reader does: the file that the doc set calls the strike still has the wind-up sentence on it. The underlying picker is a few lines, and the recorder already computes the right condition (`rec.strike`, `arena-cinematic-wait.mjs:93-97`); the screenshot path just uses the earlier, looser latch.
- **AD-101-02 is a camera composition defect.** The staging itself (five fallen, five props, rubber chicken mid-air, the tiny cyan-and-gold sceptre right of the bodies) is charming and legible. The right-hand mass is what makes the frame read unfinished; it is not a lighting or palette issue.
- **AD-101-03 is inherited, not introduced.** I note it again because Wave 100's recapture is the first time the magenta word appears in a same-run, correctly-timed proof set — the divergence from MORS is now staring out of the settled still, not hidden in a stale one.
- **AD-101-04 grew rather than regressed.** It was a P3 on a three-chip frame; on the 8-unit show the five chips collide with the enlarged melee and each other, so it is now P2.
- **AF-101-01 / AF-101-02 are one cause, two symptoms.** The rig rebuild moves forward (heir_female 16:43 → 16:50, lion 16:46) while its two dependants — the manifest digests and the 11-rig clip family — still hold pre-freeze values. They must be regenerated in that order, after the freeze; hand-fixing either digest or clip would hide the drift.
- **What I would keep unchanged:** the MORS card, the Last Breath shield/rise pose, the verdict receipt, the ink-woodcut skyline seen in the mob shot, and the wave-2 silk/brocade family. Nothing in the findings asks for a new asset.

## Findings

| ID | Sev | Finding | Evidence (file:line / measurement) | Fix |
| :--- | :---: | :--- | :--- | :--- |
| AD-101-01 | P2 | **`arena-humiliation-strike-live.png` is a wind-up frame, not a strike frame.** The file written at 16:22:17 shows "THE THUMBS TURN TO MOCKERY / THE CROWD WANTS A JEST — AND THE SAND PROVIDES." and no HUMILIATION word. | Mean RGB diff vs wind-up 5.7 (visually the same moment), vs settled 27.8; word-band bright fraction 0.0435 vs 0.1745. Picker: `tests/e2e/arena-humiliation.mjs:495` = first screencast frame after `settleRec.beatsDone.wall`; `arena-cinematic-wait.mjs:109` latches `beatsDone` on any frame whose beat string equals the spec, with no `stage === 'strike'` / word-opacity condition. | Gate the latch on `stage === 'strike'` **and** the word's computed opacity ≥ 0.8 (the `rec.strike` sample already requires this at `:93-97`), or pick the frame recorded at `rec.strike.wall`; add an assertion that the saved bytes contain the word. |
| AD-101-02 | P2 | **A near-camera prop occludes the right edge of every recaptured humiliation frame** (wind-up, strike-live, shame-writhe, settled). A dark-green faceted mass with an orange rim and a brazier bowl above it fills roughly x 1240–1440, y 140–900 (≥ 8 % of the frame, ≥ 11 % in the wider wind-up framing) and overlaps the right-hand fighters and sand. | [arena-humiliation-strike-settled-live.png](../../screenshots/arena-humiliation-strike-settled-live.png) and `/tmp/blob_crop.png`; same mass in `arena-humiliation-windup-live.png`. Not in HEAD's settled frame (`/tmp/head_hum_settled.png`, mean diff [31.17, 24.59, 16.11]). Teal-ish pixel share in the right 240 columns 1.17 % (wind-up) vs 0.46 % (settled, different lens). Likely the pushed-in strike camera placing an arena brazier between lens and sand — identity not confirmed in the scene graph. | Cull / fade the near-camera brazier for the verdict cinematic or bound the strike push-in against the prop ring; recapture the four frames and visually check the right 200 px. |
| AD-101-03 | P2 | **The HUMILIATION poster is still another house's palette** — ivory → pale yellow → hot pink → violet gradient, magenta glow, violet vignette, pink props/duel/crowd lines — beside the gold → blood MORS card. Third report in a row (W98 AD-98-01). | `CombatArena3D.tsx:6012` `linear-gradient(180deg, #FFF6E6 0%, #FFE29A 30%, #FF9BD1 68%, #B44BD6 100%)`; `:6017` `drop-shadow(0 0 32px rgba(255,130,210,0.8))`; `:6027` duel `#FF9BD1`; `:6028` crowd `#FFB3D6`; `:5978` eyebrow `#FFB3D6`; `:5997` flare. Now baked into the recaptured settled still (bright word band 0.1745). | Reuse the MORS candle-gold → blood family with a bone/ash or bruise intermediate for the mockery variant; keep holo cyan/violet as accent light, never the word body. |
| AD-101-04 | P2 | **Five pink-bordered damage chips still float over the arena and now overlap more.** In the 8-unit show they read −3, −3, −3, −3, −6 above the cluster, covering heads and each other. | [arena-show-clean-live.png](../../screenshots/arena-show-clean-live.png) (16:28) chips at y ≈ 360–440 over bodies at y ≈ 420–520. AD-98-03 still open; roster grew 3 → 5 chips. | One chip per wounded unit anchored above its own head (or a single aggregated per-side plate); bone/gold on ink, not UI-pink. |
| AD-101-05 | P3 | **Default real-time-show coverage improved, not complete:** murmillo, retiarius, praetoria sentinel, barbarian warlord now in the default House Card; speculatrix shade and matrona consort are still absent from it. | `arena-show-clean-live.png` HUD line-up (8 cards); `immersive-cast-arena-show-live.png` (15:39). Earlier art review: only 2 of 6 were in the show. | Swap one of the two in or record an explicit "crowd seats only" deferral in the plan. |
| AD-101-06 | P3 | **Two new preview sheets are referenced by no manifest yet** (`character_sovereign_male_preview.png` 16:32, `character_sovereign_female_preview.png` 16:42, both 1860×1760 true PNG), so provenance cannot see them. | `grep` over `docs/blender/*.json` for `sovereign_male|sovereign_female` → no hits; `file` confirms PNG. In-flight. | Add them to the owning manifest's preview entries once the peer names them. |

### Asset Forge — merged seat 19

| ID | Sev | Finding | Evidence | Fix |
| :--- | :---: | :--- | :--- | :--- |
| AF-101-01 | **P1 (in flight)** | **Provenance gate red — 2 mismatches caused by the peer rebuild outrunning the manifests.** `node scripts/asset-provenance.mjs` at 16:51:29: 17 manifests · 162 artifacts · **2 mismatches**, generator pins 11/11 verified, 14 missing provenance (warn), 4 advisories. (a) `docs/blender/arena_lastbreath_manifest.json:147-148` pins `public/models/rigged/heir_female_rigged.glb` at `c1e604be748c…`; disk at 16:51:14: 1,143,684 B `0d570cfa9c70…` mtime 16:50:21 (was 1,156,892 B `a637fb66…` at 16:44 — rewritten twice during the read). (b) `docs/blender/living_cast_manifest.json:56-58` pins `public/models/arena_lion_highres.glb` at 276,944 B `0dbfc3b0…`; disk 796,312 B `2411443c…` mtime 16:46:47. | Same command run twice, same two ids. Sizes in manifests: 276,944 B is the pre-highres lion. | After the file freeze: re-run the owning generator for the lion, regenerate the clip family, then `node scripts/asset-provenance.mjs` to 0 mismatches and commit only that state. Never hand-edit a digest. |
| AF-101-02 | **P1 (in flight)** | **Verdict-clip contract red: the 11-rig family was authored before the rigs settled.** `tsx --test src/game/verdictClips.test.ts` → "1 of 10 case(s) failed … heir_female last_breath cape.quaternion: first sample 0.0892 rad from defeat end" (`src/game/verdictClips.test.ts:451:9` → `:193:16`). Clip GLBs are 16:14; the heir rig was rebuilt at 16:43 and again at 16:50. | 11 clip GLBs exist (56.4–56.8 KB each, 16:14); manifest rigCount 11, totals 624,256 B, tris 0, textures 0 (`arena_lastbreath_manifest.json:9`, `:12`); worktree `livingCast.ts:61-64`+ now sets `verdictUrl` on all six new adults; `scripts/blender/arena_lastbreath_clips.py:53` total cap 11 × 120 KB. Direction is right; validity is not. | Freeze rigs, then re-run `scripts/blender/arena_lastbreath_clips.py` to rebuild all 11 clip GLBs + manifest; re-run the test file; require 10/10 and 0 mismatches in one pass. |
| AF-101-03 | P2 | **14 missing-provenance warnings and 4 advisories persist unchanged from Wave 98** (generator / rebuild-recipe fields on living-atmosphere, civic_quarter, generated_textures, immersive_cast_{male,female}, living_cast asset[0], texture seams/sources; screenshot drift on three living-atmosphere shots; superseded `arena_sand.jpg`). | 16:51:29 summary line; Wave-98 AD-98-04. | Either fill the generator / rebuild-recipe fields or record an accepted-warning list in the manifest; fix the three drifted screenshot digests. |
| AF-101-04 | P2 | **Provenance can only see what is manifested.** `docs/blender/immersive_cast_wave2_manifest.json` (23 textures: 11 baseColor 1024², 11 normal 512², 1 emissive 512²; generator `scripts/gimp/immersive_cast_wave2.py`, 52,461 B, pin verified) is a good addition, but wiring of those maps into the show is asserted only by the manifest's own `actors`/`materialSlot` fields — not checked by the gate. | Manifest entries e.g. `public/textures/immersive-cast/wave2/icw2_maedchen_teal_silk_1024.jpg` → `heir_female_rigged.glb` slot `MAT-HFE-TealCourtSilk`; preview shows the teal silk present. | One gallery/contact-sheet capture after freeze showing the wave-2 maps on the live models (the heir preview is one; the six cast in-show are the rest). |

What the Asset Forge run *did* get right: 11/11 generator pins verified; the 6 new humanoid verdict clips + their manifest entries exist and the 5 → 11 rigs accounting is internally consistent (11 × ≤120 KB total cap); the GIMP wave-2 manifest is procedural/fixed-seed with no provider credits; the untracked motion sheet documents 8 rigs with before/after gait metrics (motion-repair-metrics.json: knee at heel strike ≤ 9° over 12 rigs, hound hind-leg peak 100.9° → 73.5°, fangs weighted to head). Those are inputs, not a pass — nothing here was re-run.

## Wave-2 task

**W2-ART-FREEZE-PROOF-101 — freeze the cast, re-derive the forge, then make the humiliation proof tell the truth.**

- **Goal.** One clean, reproducible state after the peer's immersive-cast rewrite stops: provenance 0 mismatches, verdict-clip contract 10/10, and a recaptured humiliation proof set whose `strike-live` frame actually shows the painted HUMILIATION beat with no foreground prop covering the sand.
- **Files.** `scripts/blender/arena_lastbreath_clips.py`; `docs/blender/arena_lastbreath_manifest.json`; `docs/blender/living_cast_manifest.json`; `docs/blender/immersive_cast_female_manifest.json`; `docs/blender/immersive_cast_male_manifest.json`; `tests/e2e/arena-humiliation.mjs`; `tests/e2e/arena-cinematic-wait.mjs`; `src/components/CombatArena3D.tsx` (humiliation palette block `:5978–6028`, near-camera cull); `docs/screenshots/arena-humiliation-*.png`, `arena-shame-writhe-live.png`.
- **Acceptance.**
  1. `node scripts/asset-provenance.mjs` → **0 mismatches** on ≥ 162 artifacts, generator pins all verified, and the lion/heir-female digests match the final freeze.
  2. `./node_modules/.bin/tsx --test src/game/verdictClips.test.ts` → **10/10**; the 11-rig family is regenerated after the last rig write (clip mtime ≥ source rig mtime).
  3. `tests/e2e/arena-humiliation.mjs` green on the 5-prop roster; the saved `arena-humiliation-strike-live.png` shows the HUMILIATION word — word-band bright fraction ≥ 0.15 (settled is 0.1745 today, strike-live is 0.0435) and its selection requires `stage === 'strike'` with word opacity ≥ 0.8.
  4. Recaptured humiliation frames have no near-camera mass over the right 200 px of the sand (or an explicitly documented, bounded margin ≤ 3 % of frame).
  5. The HUMILIATION word body is no longer the `#FF9BD1 → #B44BD6` magenta/violet gradient (code diff + settled still).
- **Out of scope.** New characters or props; the six rig body shapes; roster size; gameplay/verdict rules; the keyboard dialog (Wave 100 lane A).
- **Runner-up.** `W2-TYPE-PLAQUE-01` — recolour only the humiliation poster to the MORS gold → blood family. Smaller and useful, but leaves the red asset gate and the false strike still unaddressed; take it as the follow-up once W2-ART-FREEZE-PROOF-101 lands.

## Confidence

- **High** for the numeric claims (PIL diffs on the four 16:22 frames, word-band fractions, asset:check summary, verdictClips failure text) and for the line anchors — they were read directly from the current worktree, the commands were run here, and the hashes were computed at 16:51:14.
- **Medium** for the judgement that the right-edge mass is an arena brazier placed by the pushed-in strike camera: the crop shows a dark-green faceted body with an orange rim under a brazier bowl, but I did not trace the geometry node. The claim "new since HEAD" rests on HEAD's committed settled frame having a clean right edge and a different lens (mean diff 31.2 / 24.6 / 16.1).
- **Unverified.**
  - I ran no E2E, no `npm test`, no `npm run lint` / `build`, no `wave:check`, no Blender, no GIMP and opened no live app. Everything about runtime behaviour, transitions, beats and green runs comes from the committed screenshots, prior Wave-100 reports and the scripts' code.
  - Wave-99 cape tilt numbers (108.0° → 11.1°) are quoted from docs, not re-measured; Wave-100 keyboard dialog and the fatality run are not re-checked.
  - The peer's in-flight files changed while I read (heir_female rig three mtimes; arena lion twice); the red state is a snapshot at 16:51 and may clear when the peer finishes. I did not re-run the checks after 16:51:29.
  - I did not validate the 23 wave-2 texture files pixel-for-pixel or prove their runtime wiring beyond the manifest fields and one preview.
  - The untracked motion sheet / motion-repair metrics were read as images and JSON but not reproduced; I viewed neither `character_sovereign_male_preview.png` nor `character_sovereign_female_preview.png`, nor the six immersive-cast previews this pass (only the heir female preview).
  - Not verified: whether `speculatrix_shade` / `matrona_consort` are intended for the default show; whether the `beatsDone` early latch (AD-101-01) also affects the fatality proof set (I found the wind-up frame only on humiliation).

Only file written is this report. No app/tests/git changes.
