# Gamedev Team — Learnings Ledger

Append-only memory for the Atlantis gamedev waves. Reports are long; this is the short
version to read before launching the next wave.

## Wave 1 — the ten-seat review (2026-12-21)

**Reports:** `wave-1/01-redteam-and-testing.md` … `10-deepseek-harness.md` +
`wave-1/00-synthesis.md`. **Gate:** `npm run wave:check -- --wave 1 --require-synthesis`
→ PASS (10/10 reports, no broken local links, no placeholders).

### What held
- **World-first is the right direction**: the team independently confirmed the
  3D city has the strongest assets (Examinator speech trial, arena, Basilica,
  Asylum Isle, eclipse, crowd, *Vigil of Ash*) but is buried by landing/routing,
  input bugs, labels and a silent mix.
- **Evidence-backed reviews work**: the WASD-at-spawn bug was reproduced three
  ways (redteam, gameplay, programmer); the ocean-walk and vacuous Asylum test
  were both caught. Ten read-only seats + a lead synthesis took one focused wave.
- **Write-scope + shared tasks** kept the ten reports disjoint; `wave:check`
  turns self-attested completion into an exit code.

### What failed / had to be fixed
- **No gate or template existed** for the first wave: reports varied 117–214
  lines and one said "nine seats" after a tenth was added. Fixed by
  `REPORT_TEMPLATE.md`, `lex-gamedev-team` skill and `npm run wave:check`.
- **The screenshots were software-WebGL only** (`SWIFTSHADER=1` disables ink
  outlines, shadows, ACES, PMREM, fog and point lights, and lowers DPR): the art
  director's 33/100 score is largely a measurement of the fallback tier. Add a
  real-GPU capture path before trusting the next art score.
- **SwiftShader E2E flake**: the vetted transition-removal timeout is a test race
  around the 1.08 s transition, not a product bug; wait for real state and raise
  the removal budget.
- **Don't park unrelated work on one seat**: TTS went to the audio engineer, while
  the Wave Kit and AI-context tasks need the lead / their own owners (user
  correction, round 4).
- **The 2D trial and first-session landing contradicted the world-first docs**;
  W2-B is retiring the interactive 2D trial and routing a clean start to the
  world (with `?autostart=1` kept in sync via the initial theater state).

### Accepted (Wave-2 queue, in order)

| Order | Task | Owner | Status |
| :--- | :--- | :--- | :--- |
| 1 | **W2-A / W2-PROG-01 — Input truth**: non-modal overlay guard, walkable land mask, bridge-routing, double-click guard, dossier testid, W-held E2E | lead | **done** |
| 2 | **W2-E / W2-HARNESS-01 — The Wave Kit**: `lex-gamedev-team` skill, report template, `wave:check`, learnings, synthesis | lead | **done** |
| 3 | **W2-AI-01 — Every voice knows the city**: shared AI context card, grounded companion/Envoy, in-world fallback instead of raw 500s | lead | **done** |
| 4 | **W2-B / W2-GAME-01 — World-first first session & Citizen reveal**: start in 3D, retire 2D trial, role reveal, next-ready-duty guide, scroll/focus | lead | **done** |
| 5 | **W2-C / W2-ART-01 + W2-AR1 — Hero Frame + Basilica/Asylum repair**: label atlas/fitting, cameras, vault/rose, Asylum grounding, emissive clamp, spectator heads | lead | **done** (label-budget LOD + real-GPU metric gate deferred) |
| 6 | **W2-D / W2-AUDIO-01 — Make the city heard**: louder score, Phrygian chord cycles, world cue bus, scheduler resync | lead | **done core** (ducking/convolver/crowd wiring deferred) |
| 7 | **TTS track**: `voiceEngine.ts` + test + casting doc delivered by audio-engineer (`wave-2/audio-tts.md`); lead wired Trial question/verdict speech, dossier Speak, first-gesture unlock | audio-engineer + lead | **engine + core wiring done**; praeco/district narration queued |
| 8 | **W2-F — The Marble** (mortuary): court, biers/shrouds from remains, weighing table, lattice, brazier, Libitinarius, Remains board, bubble, label LOD | lead | **done** |
| 9 | **W2-G — Officina Generis + Bloodline Ledger + Magister GLB** | officina + blender-magister | **done** |
| 10 | **W2-H — Three Dark Verbs** (worldRites, WorldRitesPanel, App callbacks, Broker's Scale) | rites + lead | **done** |
| 11 | **W2-D audio remainder** (whisper, crowd/race cues, ducking) | audio-crowd | **done** |
| 12 | **W2-AI-01 follow-through** (audience/swarm context + fallback) | ai-contracts | **done** |

### Rejected / deferred
- **New plugins** (session-query, timeline, cross-model subagent) — recommended
  only; installs require explicit user approval. No installs were made.
- **Fixing `openai.defaultModel` "gemini-3.8-flash"** — needs env/base-URL intent,
  not enough evidence; verify before changing.
- **An LLM-authored vetting docket** — unsafe without persistent pillar-keyed
  ids; Examinator gets optional persisted flavour only.
- **Auto-scheduled wave reminders** — user-requested schedules only.

### Next-wave checklist
1. `npm run wave:check -- --wave 2 --require-synthesis`
2. Read this file + `wave-2/00-synthesis.md` first.
3. Run `npm run lint`, touched `tsx --test` files, `npm run build`, focused
   SwiftShader E2E, full `npm test`.
4. Keep the 3D world primary; no new 2D AI dashboard; no re-introduced overlay.


## Wave 2 — W2-C/D result notes (2026-12-21)

- **Held:** the art-refiner list was accurate and cheap; the Basilica vault was a 2-rotation bug, the label atlas was 1.7× upscaled and hard-cropped, and the asylum camera sat in the arena spectator ring. All repaired in one file. The new overview camera includes Asylum Isle; the regenerated `civic-role-quarter-live.png` and `asylum-isle-live.png` show the full label and grounded actors.
- **Held:** world audio was genuinely sub-audible; master 0.55 + pad 1.0 + ×2 peaks + four-bar Phrygian chords put it in the mix. The world cue bus uses existing audioEngine; E2E stayed green with no Web Audio errors.
- **Failed / deferred:** a first asylum camera on the bridge axis put the gate lintel across the court; replaced with an over-the-gate elevated camera (`[13.2,7.0,6.4] → [22.0,2.0,1.8]`). The full hero-frame metric gate (mean-L/edge thresholds, label budget ≤8, real-GPU capture harness) and audio ducking/convolver/crowd wiring were too large for this pass and stay in the queue. The full-duel browser E2E still hits SwiftShader CDP timeouts; role reveal is unit-rendered/source-checked.
- **Verification:** `npm run lint`, `npm test` 2041 pass, docs/parity 184 pass, `npm run wave:check -- --wave 1 --require-synthesis` PASS, both focused E2Es pass on the default GPU path; `npm run build` passed.


## Wave 3 — The Marble notes (2026-12-21)

- **Held:** the Storyteller/Art Director brief translated cleanly into primitives: columbarium niches, shrouded biers, lattice, brazier and gate read as a mortuary at a glance. Shroud visibility and the Remains board both follow the live `campaign.remains` count; no new save field.
- **Held:** label LOD (district plates only beyond 9.5 m) fixed the worst overview clutter; `civic-role-quarter-live.png` now shows four district signs instead of ~35 plates. The Marble capture shows only its own labels.
- **Failed / adjusted:** the first Marble camera clipped the district plate above the canvas (`y 4.35`); lowering it to `y 3.95` and raising the camera target to `1.7` fixed it. The E2E's seeded-remains screenshot initially caught the 4.2 s "Loaded Autosave" toast; the wait before capture now exceeds the toast. The Libitinarius stats line was aligned to carry the `Remains awaiting the rites: N` and `N/3 biers shrouded` strings so the dossier assertions can target one entity.
- **Not done:** proximity bubble is asserted by source/unit tests, not by a walk-up E2E; the TTS `libitinarius` voice is wired by casting map but unverified on a real OS voice.


## Wave 2 parallel implementation sprint (2026-12-21/22)

- **Held:** splitting implementation across five seats with disjoint scopes produced a full wave in one pass: Officina Generis (bloodlineRegistry + world kit + Magister GLB), Three Dark Verbs (worldRites + WorldRitesPanel + App callbacks), audio crowd/race/ducking, AI audience/swarm context, and the Magister character. No write conflicts; the lead integrated in ~5 file edits.
- **Lead integration:** forwarded `onWorldSentence`/`onWorldWhisper` props, added `entity_brokers_scale` world object + metadata, inserted `WorldRitesPanel` in the dossier, added the Magister GLB loader (replacing the Registrar) and a `'venue'` label tier (office labels visible at the offices camera, hidden in overview). Fixed the 9.5 m LOD hiding office labels at the offices landmark.
- **Held:** the new `tests/e2e/officina-rites.mjs` passes first try after one syntax fix: Eugenicist chip → Bloodline Ledger → Magister GLB requested (557,428 B transfer) → Broker's Scale → ready Gutter offer → Take the cut → Water Rota sealed via the broker choice and autosave dinarii 460 → 466.
- **Failed / adjusted:** initial officina screenshot caught the 4.2 s "Loaded" toast and an awkward scroll/header overlap → capture now waits 1.6 s after ledger opens and shoots from scroll 0; first rites shot was a top-of-page slice → scrolls the Gutter panel into view before capture. Magister GLB's own label overlapped the Eugenicist office label → removed the extra GLB label (one district label remains).
- **Deferred:** full sentence/whisper browser walk (unit tests pin 22 exact offer/gate contracts; only the Gutter flow is in the browser E2E); app `playBattleCall` on arena entry still plays (mitigated by delayed arena horn + duck); audio test counts now include 4 audioEngine, 26 arenaAudio, 7 musicEngine.


## Wave 3 — validation + The Nocturne (2026-12-22)

- **Held:** the validation-first loop paid off. Redteam found a real P1 (Gutter's Cut was available before the Trial) and an AI card that lied about the pre-Trial role; the lead fixed both with tests (`gutterCutOffer` now calls `canUseStageGatedFeature`; `buildAiContextCard` says "Civic role: unrevealed…" / "Active duty: none…" before `vetting.completed`, typo Palladium→Palatium). The art audit's top quick wins were applied: district label scale 1.55/1.18 → **2.8/1.8**, safe-area NDC culling, Broker's Scale moved to `(-3.0, 7.6)` (label y 2.6) to sit inside the offices frame, and the fifth Eugenecist sigil restored above the gene-vat (baseY support on `officeAnimations`).
- **Held:** The Nocturne district + Tapster GLB landed in parallel: 3.8×2.8 court at `(-5.7, 12.0)`, five live ledger lines from `nocturneStory.ts` (7 tests), GLB 291 objects/15,628 tris/1.80 m/510,780 B, audit pass/pass, graceful procedural fallback, five tier labels. `tests/e2e/nocturne-district.mjs` passes; `nocturne-live.png` shows the vaulted tavern, bar, holo dice, hooded patrons and the Tapster. 36 interactive entities now.
- **Held:** the full Dark Verbs flow is browser-proven: `tests/e2e/dark-verbs-full.mjs` seeds Imperator (with the full unlock chain: civis→vetting_agent→custos_umbrae→imperator + executioner) and asserts Sentence +4/+2/−4/−3/−2/remains+1/prisoner−1, then Whisper influence 78→69, Shadow 10→13, DA −60. E2E screenshots: `dark-verb-sentence-live.png`, `dark-verb-whisper-live.png`.
- **Adjusted:** `dark-verbs-full` first booted `unlockStage:'hegemon'` (AppDriver's War-Table nav assumption fails in the civic-era nav) → boot citizen then seed via Save/Load; setting only imperator triggered save-removal of un-prequisited offices (stuck at `civis`) → seed the full chain; `imperialSuspicion` was 0 so the −3 clamped → seed counters above their bounds. These three are good fixtures for the still-open clamp-truth P2.
- **Open (from redteam P2/P3):** offered deltas are nominal at bounds (now labelled nominal in the panel; boundary parity tests still missing); Magister 330 meshes + outlines unmeasured; confirm/disarm state machine only SSR-tested and focus is not restored on auto-disarm; the `foreign` stock field is dead; `wave-2` synthesis now added; docs corrected to 1158×720, 557,428 B, 1.15 s arena delay.
- **Next:** the Wave-3 P2s (clamp-true deltas, draw-call measurement, reducer, real 3D pickable click), then a fresh review seat for the Nocturne + Wave-3 changes and the next district/character.

### Correction from the Wave-4 review (2026-12-22)
- The Wave-3 claim that the art "top quick wins were applied" was too broad: safe-area culling and the 2.8×/1.8× district scale did land, but **3/5** overview district titles still measured under the 11 px gate, the Broker's plinth was still clipped, and the value gate (mean-L / deep-shadow / bright band) was not met. The fifth sigil, the Gutter Trial gate and the AI card fixes were real and were re-verified.


## Wave 4 — Chancery, The Margin, rites hardening + review (2026-12-22)

- **Held:** a new shadow district translated directly from the Storyteller's P1 — **Chancery of the Veil** at `(-6.0, -9.9)`: handle-less basalt door, 22 live Cursus Honorum plaques (held office lit from the real campaign), 12 Lacuna plaques + witness strip, desk map/ledger, seated Markus, sixth district plate. `chanceryStory.ts` (7 tests) gives live seat/rank/tier, chain of title, Lacuna/witness hash, the two Storyteller quotes and the clipped briefing. **The Margin** GLB: `chancery_scribe.glb` 358 objects / 16,200 tris / 21 materials / 1.80 m / 603,476 B / audit pass-pass / sha `69d3653a…`, with the procedural fallback and `data-scribe-loaded`. `chancery-district.mjs` passes; `chancery-live.png` reviewed.
- **Held:** rites hardening closed the reviewer's P2: `worldRitesMachine.ts` (9 tests) is a pure idle→armed→confirm reducer that disarms on selection/subject/campaign changes and restores focus; `worldRites.ts` (28 tests) reports clamp-true applied deltas at the bounds with parity tests and a typed `WorldRiteOutcome`.
- **Held:** the fresh Wave-4 review (`wave-4/01-review.md`) was a useful truthfulness check: conditional pass, no P0/P1, 9 P2s and 4 P3s. The lead fixed the cheap framing findings — Nocturne caption rewritten from the fresh-campaign lines, Broker moved to `(-3.0, 7.6)`, lighting lifted, Chancery plates scaled.
- **Failed / adjusted:** the long `civic-role-open-world.mjs` run started dying right after the Marble check once the world grew. Retries looked like CDP timeouts; Wave 5 traced it to macOS 27 Background Task Management killing non-foreground headless Chrome at ~30 s. The first lighting lift was incremental and did not meet the art value band; it stays an open P2.
- **Open (do not claim met):** 3/5 overview district titles still under 11 px; draw-call bill for the 300-mesh class characters unmeasured; no real canvas-raycast pickable click; five-sigil/proximity/GLB-parse structural tests; real-device TTS/audio. See `wave-4/00-synthesis.md`.
- **Verification:** `chancery-district.mjs` PASS; full `npm test` **2128 pass / 0 fail** at the Wave-4 freeze; lint and build clean.


## Wave 5 — First image-mapped surfaces + E2E split (2026-12-22)

- **Held:** the 2D plates are usable texture sources. Cropping the rose at `(856,95)–(990,229)` from `lore_doctrine_basilica_1796066279679.jpg` into 768² base + emissive maps, UV-mapping a 256-triangle disc and exporting **`public/models/basilica_rose_window.glb`** (250,148 B, 2 embedded JPEGs, base+emission, audit pass/pass) gives a readable glowing rose behind the procedural brass ring/spokes. The world loads it at `(-10.2, 2.75, -6.72)` (`data-rose-texture-loaded`), hides the old glow, and keeps the procedural fallback on failure.
- **Held:** `google-sub` / `gemini-3.1-flash-image` works for generated surface textures (the default Google key returned 402 credits depleted). `public/textures/atlantean_marble.jpg` (1,024², 1,100,804 B, sha `adcecb91…`) now textures the 4.46×4.16 m Basilica apse plane at `(-10.2, 2.3, -6.84)` (`data-marble-texture-loaded`). It is an AI *seamless attempt* used once as a backdrop — not a tiled floor yet. Three more candidate crops (`basilica_floor_ring`, `nocturne_bar_still`, `cursus_pulvinar_panel`) wait in `scripts/blender/textures/`.
- **Held:** `textureDecalAsset.test.ts` (2 tests) parses the GLB JSON/hashes; `tests/e2e/texture-decal.mjs` asserts both resource loads with real bytes and captures `basilica-rose-textured-live.png`; full `npm test` **2130 pass / 0 fail**. Docs were corrected (they previously said every surface was procedural).
- **Failed / adjusted:** headless Chrome was force-quit by macOS 27 Background Task Management ~30 s after going non-foreground (`not allowed to run non-foreground`, `sfltool dumpbtm` disposition disallowed). Not app code or CDP. Split: `tests/e2e/marble-remains.mjs` now owns zero→seeded-3 Marble (Save/Load), `civic-role-open-world.mjs` keeps role/duty/office/Asylum (400 lines). Both pass in 16–20 s; **do not run more than two Chrome instances concurrently** (3/4 killed under 4× stress). If a permanent fix is wanted: allow Chrome in Login Items & Background, or use `chrome-headless-shell` via `CHROME_BIN`.
- **Open:** label title-size gate, draw calls, 3D-pickable click, structural tests from W5-02/W5-03; only two environment surfaces are textured (all characters, Civic Quarter, Marble, Nocturne, Chancery remain procedural); generated marble not tile-tested; no GPU perf gate.
- **Verification:** full `npm test` **2130 pass**; eight focused E2Es pass (`vetting-in-world`, `civic-role-open-world`, `marble-remains`, `chancery-district`, `nocturne-district`, `dark-verbs-full`, `officina-rites`, `texture-decal`); build + lint clean.


## DSH plugins — session-search + timeline (2026-12-22)

- **Installed (user-approved, root session; no agent-side installs):** `@deepseek-ai/dsh-experimental-session-search` (five read-only tools: `session_search`, `session_event_search`, `session_trace`, `session_event_trace`, `session_event_read`) and `@deepseek-ai/dsh-timeline`. DSH restarted at 01:36 CET and both rows are live in `cordis_inspect Config.listConfigs`: `include:timeline-experimental`, `include:optional-tool-session-query`, `include:optional-session-query-sqlite`. Both resolve to the **shipped 0.3.0-rc.4** copies inside the DSH install (`packageDir` confirms), matching the running version.
- **Version trap:** the npm registry copies are stale. Plain `install_bundle` fetched `@deepseek-ai/dsh-timeline@0.2.3-alpha.1` — rejected by the plugin manager as incompatible (peers on 0.2.3-alpha.1 vs running 0.3.0-rc.4) — and `@deepseek-ai/dsh-experimental-session-search@0.2.1-alpha.2` (installed; peers on `@deepseek-ai/cordis ~4.0.5-alpha.1` / DSH 0.2.1-alpha.2). For shipped bundles use `plugin_manager set_bundle target=... enabled=true` so the bundled 0.3.0-rc.4 copy is used; do not `install_bundle` from the registry. The stale 0.2.1-alpha.2 session-search dependency remains in `~/.dsh/profiles/web/package.json` + `node_modules` (with its 0.2.1-alpha.2 tool/sqlite peers); the loader resolves the install's 0.3.0-rc.4 copy (`packageDir`), so the old copy is inert but should be pinned/removed when convenient.
- **Measured caveat:** after the restart, `session_search` (twice) and `session_event_search` (once) all time out at **30,000 ms** — the `searchTimeoutMs` default — on this workspace's corpus (305 sessions / 223 MB; the `:memory:` index opens on first search). Widen `searchTimeoutMs` for `include:optional-tool-session-query` in `cordis.patch.yml` (schema allows up to 2^31−1; e.g. 120000) or pre-warm the index; until then the five tools are registered but did not return a result here. Not re-tested with a larger limit.
- **Timeline effect:** enabling it replaces `todo_write` with the Timeline task tree (`allowTodo` defaults false); the session now shows the "Shared task planning" / Timeline-tree note. Defaults: `intervalMs` 900000 (15 min), reports + sidebar on, `maxConcurrent` 2. The web profile has no timeline dependency — it resolves from the DSH install (0.3.0-rc.4).
- **Not done / unverified:** cross-model subagents (`dsh-subagent-claude-code` / `dsh-subagent-codex`) are not in this DSH build and the plugin market indexes are empty → skipped. No other plugins installed. No successful session-search hit yet.


## Wave 6 — textures across the city + real click proof (2026-12-22)

- **Held:** the `google-sub` / `gemini-3.1-flash-image` route kept working for generated surfaces (the default Google key is still 402). Five square 1,024² sheets landed: `arena_sand.jpg` (1,382,941 B), `oxblood_damask.jpg` (1,254,683 B), `gilded_bronze.jpg` (1,257,783 B), `basalt_ashlar.jpg` (936,572 B), `marble_opus.jpg` (1,239,720 B); prompts/hashes live in `docs/blender/generated_textures_manifest.json`. The **Nocturne back-bar mural** is not generated — it is a real 562×768 crop (`nocturne_bar_still.jpg`, 138,377 B) of the tavern plate, reused as a framed mural behind the live Tapster. Whole-pass evidence: **eight** success markers at four cameras, seven blocked-URL fallbacks, four captures (`texture-expansion-{nocturne,arena,paving,marble}-live.png`, viewed); `texture-expansion.mjs` PASS.
- **Held:** one loader for all image maps — `worldTextures.ts` manifest + `loadWorldTexture(renderer, spec, marker)` (`SRGBColorSpace`, `RepeatWrapping`, anisotropy ≤4, `data-*-texture-loaded` / `data-*-texture-fallback`, dispose on unmount). Six surfaces: Nocturne back-bar mural (1.33×1.82 m, brass frame) and bronze bar front (2×1); arena sand top cap (7.8×7.8 m, 2×2, +0.02 lift); palace plaza apron 4.4×2.2×0.06 at (0, 0.04, −0.05) (2×1, tint 0xd9d2c1); six damask banners (2 Basilica + 4 Nocturne, 1×2.8); Marble columbarium wall (2×1). Missing Wave-5 marble marker closed; `worldTextures.test.ts` 3 tests; full `npm test` **2133 pass / 0 fail**; lint + build clean.
- **Held:** real click truth. `tests/e2e/world-click-pick.mjs` uses CDP mouse events on the overview canvas: click at client (1012.4, 591.7) changes dossier `entity_examinator` → **`entity_gladiator_arena`**; double-click on the pickable does not walk; ground click walks (HUD IDLE→MOVE→IDLE) and leaves the entity selected. No app bug found (`wave-6/01-pick-click-report.md` PASS).
- **Held:** fresh review caught a real P1 before docs claimed victory: `textureDecalAsset.test.ts` hard-coded `files.length === 2` and would fail on the 7-entry manifest. Fixed to name-based assertions + every-entry bytes/sha + ≥2; rose manifest placement corrected from -6.84 to −6.72 (wall −6.85, 0.13 m clearance); `03-wave5-review.md` is a conditional pass, no P0. Do not claim the review "passed clean".
- **Adjusted / limits:** generated sheets are seamless *attempts*, not tile-verified: each is used once or with gentle repeats (2×2 sand, 2×1 bronze/apron/basalt, 1×2.8 banners) and no seam measurement exists yet. No normal/roughness maps. Characters, Civic Quarter, structures and most props stay procedural. The opus apron covers a 2.2 m stretch of the central ley road (intentional; T-05). Click proof is one target. `texture-expansion.mjs` and `world-click-pick.mjs` are focused scripts, not registered in `run-e2e.mjs`.
- **Open (do not claim met):** label title-size gate (3/5 overview district titles were under 11 px at Wave-4 audit, not re-measured after Wave-6), draw-call measurement for 300-mesh class characters, structural tests, real-device TTS/audio, seam/normal/roughness texture depth. See `wave-6/00-synthesis.md`.
- **Verification:** lint + build clean; **2133 pass / 0 fail**; **ten focused E2Es** pass sequentially (`vetting-in-world`, `civic-role-open-world`, `marble-remains`, `chancery-district`, `nocturne-district`, `dark-verbs-full`, `officina-rites`, `texture-decal`, `texture-expansion`, `world-click-pick`) — 16–20 s each, default GPU path, no more than two headless Chromes at once.

## Wave 7 — label gate, draw-call baseline, seam audit (2026-12-22)

- **Held:** label legibility is now a measured gate, not an eyeball call. The Wave-4 audit had sampled five district plates and said 3/5 under 11 px; re-measuring after Chancery and Nocturne actually found six plates at 7.57–11.44 px (five of six under 11). Only the far tier changed: `districtFarScale()` reads the live fitted title metrics + view depth + viewport height + FOV and targets **12 px em** within a 2.8–6.5× clamp. After: six at 12.00 px em, **0 overlaps**, all in the safe area; close-up Nocturne stays 1× (14.96 px). Evidence includes `world-label-legibility.mjs` before/after modes (`LABEL_GATE_MODE=before`), a read-only `__lexWorldLabelQa()` probe, and `wave-7/01-label-gate.md`. Residual dips at 20–26 m for the fit-shrunk Nocturne are documented, not hidden.
- **Held:** draw calls are now measured. A throttled sensor after `renderFrame()` writes `data-world-*` counters; `world-perf-budget.mjs` reads them at six cameras. Baseline overview **7,508 calls / 214,841 tris**; offices 4,790; arena 1,357; Nocturne 6,010; Marble 3,062; Chancery 1,994. `SWIFTSHADER=1` overview is 4,041 calls, so **3,467 (46.2%)** of default-path calls are GPU-only ink outlines. This is a baseline, not an enforced budget; capture `perf-budget-overview-live.png`; report `02-perf-budget.md` carries the 3 proposals (outline LOD first). Counts only — no FPS/memory claim; Asylum unsampled.
- **Held:** seams are auditable. `seam_audit.py` matched edges on all repeated maps and wrote a 16-sheet contact set. Only `arena_sand` failed as used (y-wrap); a 1024² seam-free candidate passed both axes and was adopted as `public/textures/arena_sand.jpg` (597,801 B, sha `032a7043…`; y luma step 12.43 → 0.48). Guard rails: never wrap `gilded_bronze`/`basalt_ashlar` on y; `marble_opus` safe both axes; `oxblood_damask` stays 1×2.8. `texture_seams_manifest.json` keeps before/after; `03-texture-depth.md`; the four `texture-expansion-*` captures were re-run after adoption.
- **Adjusted / limits:** the `cursus_pulvinar_panel` crop was evaluated as a single-use 1.3–1.5 m framed fresco but is not integrated; the floor-ring crop is still unused. The seam audit does not add normal/roughness maps. Label gate measures at DPR1/default GPU 1440×900/1440×1120; mid/near tiers and the far cap under a ~490 px canvas remain open. Performance counts cover renderer calls/tris, not budgets.
- **Verification:** lint + build clean; full `npm test` **2133 pass / 0 fail**; **12 focused E2Es** pass sequentially (the Wave-6 ten plus `world-label-legibility.mjs` and `world-perf-budget.mjs`). Reports: `wave-7/{01-label-gate,02-perf-budget,03-texture-depth}.md`, `00-synthesis.md`.

## Wave 8 — Sanctuarium Aetheris, five keeper GLBs, outline budget (2026-12-22)

- **Held:** a new district can land in one wave when one seat owns only the world view, a pure story module and a test file. **Sanctuarium Aetheris** stands at `(-0.8, 13.1)` on the southern rim (yaw 180°; walkable ≥1.7 m), with the core/rings/pool/lecterns/reliquaries, `aetherSanctuaryStory.ts` (6 tests), five live board rows, the Flamen bubble, and both pickables (`entity_sanctuary_aetheris`, `entity_flamen_aetheris`, 41 entities in all). `aether-sanctuary.mjs` passes on the default GPU path.
- **Held:** five `*-glb` seats in parallel each delivered a complete character with audit + Khronos validation, embedded 512² damask crops and a report in about 15 minutes: Chemist 251 objs/16,414 tris/1.90 m/546,172 B; Psychiatrist 351/17,844/1.91 m/679,236 B; Executioner 237/21,468/2.13 m/680,584 B; Libitinarius 257/16,792/1.98 m/547,576 B; Eugenicist 332/16,802/1.85 m/697,484 B. The Eugenicist rebuilt into a new file (`eugenicist_magister_generis.glb`) so the pinned old `magister_generis.glb` stays untouched. Each write scope stayed disjoint from the world view; the lead wired all five slots in one pass.
- **Held:** the ink-outline budget is real, not theoretical. `inkOutlineBudget.ts` (628 lines, 9 tests) merges static outlines into one world-space bucket and distance-LODs dynamic outlines (`showBelow 26 m` / `hideBeyond 32 m`). Measured: overview **7,508→5,792 calls** (−22.9%), offices **4,790→4,001** (−16.5%); arena 1,255, Nocturne 5,093, Marble 3,279, Chancery 1,034. The overview is still **above the ≤4,500 target** after a district + six GLBs — call it a measured saving, not a met budget.
- **Learned the hard way:** new districts move old test pins. `world-click-pick.mjs`'s open ground point `(0, 0, 10.5)` became covered by the sanctuary and its pickables; a 3×3 grid sweep of clicks found a real walking patch at **`[1.0, 0, 9.1]`** (click client 799.6, 641.7; HUD `MOVE`→`IDLE`). Raising the generic office name label from 2.4 to 2.85 also broke three hard-coded source pins; update pins with the intended change, do not revert the layout. After adding a landmark, re-run the click/walk E2E before calling it green.
- **Adjusted / limits:** `aetherSanctuaryStory` and `inkOutlineBudget` are the only new unit suites; there is no separate Wave-8 redteam review seat (the w8-review and w8-synthesis items are lead-closed in docs, not a fresh external review). Draw calls are counts, not FPS/memory; Asylum not sampled. The outline budget still leaves the overview over target; the remaining cost is mostly character GLB geometry and existing static scene draws. Character texture coverage is 1–2 stole/panel meshes per GLB, not full UV materials.
- **Verification:** `npm run lint` clean; `npm run build` clean; full `npm test` **2,148 pass / 0 fail**; **14 focused E2Es** pass sequentially on the default GPU path (the 12 from Wave 7 plus `aether-sanctuary.mjs` and `office-cast.mjs`); reports `wave-8/04`–`09`, `00-synthesis.md`.
