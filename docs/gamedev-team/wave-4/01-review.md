# Wave 4 — Fresh Review of Wave 3 (The Nocturne, Tapster GLB, Wave-3 fixes)

**Seat:** fresh redteam + art cross-check. **Anchored snapshot:** `src/components/ImperiumWorld3DView.tsx`
sha1 `8e99427c96…` / mtime 00:46; docs as of 00:51; tests/E2Es as of 00:47. While this review ran,
the Wave-4 rites seat rewrote `worldRites.ts` / `WorldRitesPanel.tsx` / `worldRites.test.ts`
(00:58–01:00) and the chancery seat began editing the world view at 01:04. **Every code line number
below is for the Wave-3 snapshot, before those edits**; the in-flight work is not reviewed here.

## Verdict

**Conditional pass — the Nocturne and the Wave-3 code fixes hold; several claims around them do not yet.**
No P0 and no P1 found: the Nocturne is a real, tested district with a live ledger, the Tapster GLB's
hash/audit/payload check out, the pre-Trial Gutter gate and the stage-true AI card are genuinely fixed,
the fifth sigil is visibly back, the arena cue is 1.15 s, and `npm run lint` + full `npm test`
(**2106 pass / 0 fail**) reproduce clean. What stops a clean pass is truthfulness and verification:
the Nocturne capture caption says "dry stocks, an unlicensed tap-room" when a fresh campaign is
licensed with 12 Soma / 6 Nectar, and the W3-ART-01 label/offices gate is only half-closed
(3/5 overview plates still under 160 px; the Broker's Scale plinth is still cut; 9 plates > 8).
The P2s below are Wave-5 follow-ups; none re-opens the already-fixed P1.

## Evidence inspected

- **Commands (Wave-3 tree, before 00:58):** `npm run lint` → exit 0; `npm test` → **2106 pass / 0 fail**
  (31.3 s). Focused `tsx --test`: worldRites **23**, nocturneStory **7**, nocturneTapsterAsset **1**,
  bloodlineRegistry **12**, aiContext **5**, aiRouteContracts **6**, arenaAudio **26**, audioEngine **4**,
  musicEngine **7**, world3dOfficesUi **3**, magisterAsset **1** — all match the docs (22→23, 7, 12, 11).
  `node scripts/gamedev-wave.mjs --wave 1|2|3` → PASS; `--wave 2 --require-synthesis` and
  `--wave 3 --require-synthesis` → PASS.
- **Asset checks:** `shasum -a 256` on `public/models/nocturne_tapster.glb` → `959102a9…c55e` (510,780 B),
  preview → `96a09e8f…` (1,458,960 B), generator → `28543e9c…`, `.blend` → `dcf94007…`, source plate →
  `43d78862…` — all equal the manifest, and the preview is a real 1200² PNG. Independent Node GLB parse:
  glTF 2, **291 nodes / 291 meshes / 291 primitives / 15,628 tris / 16 materials**, 0 animations, 0 skins,
  0 cameras, 0 images, 0 textures, only `KHR_materials_emissive_strength` — matches the manifest.
- **Pixel measurements (PIL):** longest-border-run label boxes and luma on the recaptured
  `civic-role-quarter-live.png`, `officina-generis-live.png`, `asylum-isle-live.png`;
  three.js pinhole projection (fov 44, 1158×720) of the Broker's Scale and every static label at all
  13 `LANDMARK_CAMERAS` poses.
- **Images (read_image):** `nocturne-live.png`, `officina-generis-live.png`,
  `civic-role-quarter-live.png`, `vetting-in-world-live.png`, `marble-live.png`, `asylum-isle-live.png`,
  `civic-quarter-world-live.png`, `dark-verb-sentence-live.png`, `dark-verb-whisper-live.png`,
  `dark-rites-live.png`, `docs/visuals/character_nocturne_tapster_preview.png`.
- **Source/tests (Wave-3 snapshot):** `nocturneStory.ts` 1–302 + `nocturneStory.test.ts`;
  `ImperiumWorld3DView.tsx` @8e99427 — label LOD 302–312, 4578–4598; Nocturne build 2837–3499;
  entities 704–735; dossier ledger 5182–5225; bubble 4894–4922; proximity 4521–4529; sigil 2170–2200;
  Tapster loader/markers 3443–3499; Magister loader 2206–2246; `worldRites.ts` (519-line snapshot)
  214–230; `aiContext.ts` 52–99; `CombatArena3D.tsx` 279–280, 1531–1562; `civicAtmosphere.test.ts` 103–105;
  `world3dOfficesUi.test.ts` 75–107; `nocturneTapsterAsset.test.ts`; `magisterAsset.test.ts`;
  both Nocturne/dark-verb/officina/civic E2Es; `App.tsx:3828–3835`; `scripts/gamedev-wave.mjs`.
- **Docs:** `docs/civic-art-direction.md` 118, 134, 147, 151, 155, 159, 166–173, 238;
  `docs/civic-life-and-quarter.md` 229, 238, 244–247; `DOCUMENTATION.md` Wave 52 (34);
  `docs/gamedev-team/{README,LEARNINGS}.md`; `wave-2/README.md`; `wave-2/00-synthesis.md`;
  `wave-3/{00-synthesis,01-wave2-validation,02-art-validation}.md`.
- **Throwaway probes in `/tmp/wave4review/` only:** fresh AI card; fresh Nocturne ledger (direct,
  `normalizeCampaign` round-trip, AppDriver's citizen tweaks); spouse-without-`spouseState` ledger;
  fresh bloodline ledger; label/LOD projections.

## What is strong (keep)

- **The Nocturne is a real, tested district.** `nocturneStory.test.ts:84–128` samples the whole 3.8×2.8
  slab against `isWalkableWorldPoint` (computed min margin 0.657 m; nearest domus roof 0.542 m; no
  overlap with the Broker's Scale, Marble, arena, fountain or patrol envelopes) and pins the site.
  Five ledger lines read the real `tavernState`, `viceState` and spouse/heir/slave records; the
  missing/corrupt test (301–397) covers NaN/Infinity/strings/negative/null-substance input and every
  line stays free of `NaN|undefined|null|Infinity`. 7 tests; the E2E asserts 5 lines, the quip, the
  entity ids and no NaN (`nocturne-district.mjs:53–78`); the shot reads as a vaulted tavern with
  copper still, holo dice, hooded patrons and the Tapster.
- **Tapster GLB is verified end-to-end.** Hash/bytes/preview/generator all match the manifest; the
  independent parse confirms the counts; both audits pass/pass; 1.80 m, grounded, static, no textures.
  The loader swaps into the named `nocturne_tapster_slot`, keeps the procedural fallback, removes the
  placeholder label from `labelSprites`, sets `data-tapster-loaded="1"` only in the success callback
  *after* the model is in the scene (`:3490–3492`), and is disposed on cleanup. The E2E waits for that
  marker (not just the network entry) and asserts a >100 kB payload.
- **The P1 + AI-card fixes are real.** `gutterCutOffer` calls `canUseStageGatedFeature` as its first
  gate (`worldRites.ts` snapshot 224–230); the new test verifies pre-Trial `null`/`unavailable` with no
  mutation and the old post-Trial offer back. I read a fresh `buildAiContextCard` directly:
  `Civic role: unrevealed until the Trial of Spirit is sealed.`, `Active duty: none before the Trial of
  Spirit.`, `Civic Quarter & Palatium` (no "Palladium"); `aiContext.test.ts:38–44` asserts all three.
- **Fifth sigil + arena cue landed.** `officina-generis-live.png` shows the teal octahedron + ring over
  the vat; the bespoke `officeAnimations` entry carries `baseY: 2.95`, honoured in the loop (`:4382`).
  `CombatArena3D.tsx:279–280, 1552–1555` uses 1150 ms / 280 ms reduced motion, cancels on unmount, and
  lands behind the 1.08 s / 240 ms transition.
- **Safe-area culling does its job.** All five district plates are visible and unclipped in the
  overview and nothing else is; the two plates the art audit named are gone ("…A OF PRECEDENT" in the
  offices shot, the cut Markus nameplate at vetting). My projection sweep over all 13 landmark cameras
  shows no required district plate is culled by the safe area: Basilica is culled only at `offices`
  (intended), and PANEM's anchor at `gladiators` was already above the frame (NDC y 1.28) before this pass.
- **E2E coverage got meaningfully stronger.** `dark-verbs-full.mjs` seeds through the real Save/Load
  flow, drives both confirm paths, waits for the autosaved campaign and asserts the applied deltas
  (prisoner→0, remains +1, +4/+2/−4/−3/−2; influence −9 clamped, Shadow +3, DA −60). `officina-rites.mjs`
  now waits for `data-magister-loaded="1"` instead of only a resource entry; `vetting-in-world.mjs` adds
  the clean-landing and WASD-with-bubble regression.
- **Docs are mostly accurate after the fixes.** The three-tier LOD, five district names, `(-3.4, 8.5)`,
  `1158×720`, 557,428 B, 1.15 s, the 7/12/23/26/11 test counts and the Wave-2/3 synthesis + headings
  all check out; the Wave-3 rows in README/LEARNINGS are consistent with the artefacts I checked
  (5 focused E2Es listed, 36 entities in the captures).
  The exceptions are V-01, V-04 and V-12.

## Findings

| ID | Sev | Evidence (`file:line` / measured) | Impact / repro | Recommended fix |
| :--- | :---: | :--- | :--- | :--- |
| V-01 | P2 | `docs/civic-art-direction.md:173`; `nocturneStory.test.ts:130–201`; probe | Caption says a fresh Citizen campaign's ledger "reads dry stocks, an unlicensed tap-room and zero household dependence." Actual fresh campaign (direct, after `normalizeCampaign`, and after AppDriver's citizen tweaks): `Tap-room — licensed · 35 regulars · cellar 120 drinks · 8 DA a cup · till 0 DA`, `Soma — 12 doses · 18 DA · quality 55`, `Nectar — 6 doses …`, `Dust — dry …`. Only the household clause is true. The E2E (70–77) only asserts names/no-NaN, so it passes against the false caption. | Rewrite the caption from the real lines; assert the five exact strings (and the licensed state) in `nocturne-district.mjs` so it cannot drift. |
| V-02 | P2 | `ImperiumWorld3DView.tsx:4588–4592` (2.8×/1.8×), `:236` (`LinearFilter`); overview measured; art gate `02-art-validation.md:152–153` | W3-ART-01 acceptance 1 unmet. PIL label boxes in `civic-role-quarter-live.png` (longest border runs): Basilica **122×29**, PANEM **152×36**, Asylum **138×32**, Nocturne **172×41**, Marble **172×41** px → implied title ≈**9.0 / 11.1 / 9.9 / 12.7 / 12.7 px** (box height × 84/68 × 21/84). 3/5 boxes still <160 px; Basilica and Asylum clearly <11 px; the atlas still does not mipmap. | Use the gate's 4.0 (>26 m) / 2.0 (16–26 m) or a px-space clamp; mipmap the atlas + anisotropy; re-measure and record the numbers. |
| V-03 | P2 | `ImperiumWorld3DView.tsx:2800`, `:278`; projection; `officina-generis-live.png` | F-03 still open. Projecting the real geometry at the offices camera (fov 44, 1158×720) puts the plinth bottom at **NDC y −1.06 (py 743 > 720)**: the post/plinth is still cut by the canvas bottom. Its plate is **274×69 px at x 261** (3 px from the canvas left edge), above the ≤~220 px gate; the shot carries **9 plates** (5 venue + 3 Civic Post + Broker) vs ≤8. Only the label's left-edge clip is fixed. | Pull `offices` back/up (e.g. `[0, 7.9, 15.6] → [0, 0.5, 2.9]`) or move the Broker to ≈`(-4.5, 0, 7.9)`; suppress the Civic Post plates while offices is active; assert lowest mesh ≥16 px above the canvas bottom. |
| V-04 | P2 | `docs/gamedev-team/LEARNINGS.md:103`; `DOCUMENTATION.md:34` "(33→47/100; quick wins applied)"; luma measured | Overstates the art quick wins. Of #1 only safe-area landed (scale/mipmaps did not, V-02); #2 is not achieved (V-03); #3 was not applied — now overview mean L **30.9** (was 30.5), deep **59.0%** (57.8), bright **1.2%** (0.7); Asylum **42.4 / 45.8% / 1.9%** (was 42.1/45.8/1.9) — both still fail the band. The synthesis does list the value gate as open, but calls it "(art F-01/F-07)" (`wave-3/00-synthesis.md:9`); the art report's value gate is **F-04**. | Change to "partially applied (safe-area culling; Broker re-frame attempt)", list F-01/F-03/F-04 open with these numbers, or finish them in W5-01. |
| V-05 | P2 | `world3dOfficesUi.test.ts:75–107`; `ImperiumWorld3DView.tsx:2170–2200`; redteam R-04 | The fifth sigil is real and visible, but its parity test is still a bag of `world.includes()` tokens: nothing asserts `officeAnimations.length === 5`. An early return in the eugenicist branch before the generic push — the exact cause of the loss — leaves every asserted token in the file and the test green. | Export a pure sigil-descriptor list (or count) and assert 5 entries, one with `baseY: 2.95`; make the test fail if the eugenicist push leaves the path. |
| V-06 | P2 | manifest `objects: 291`; `ImperiumWorld3DView.tsx:3464` (`addInkOutline(tapsterModel)`), `:2229`; my GLB parse; `wave-3/00-synthesis.md:9` | Tapster adds **291 mesh draws + 291 `LineSegments` outline draws** on hardware GL (≈582) beside the Magister's 330+330; nothing is merged or measured (`renderer.info.render.calls` unknown). The Wave-3 "measure draw calls" P2 just doubled; the only budget evidence is structural. | Measure `renderer.info.render.calls` at overview/offices/nocturne with both GLBs loaded; merge static shells per material + one merged outline (or document a budget); add a guard. |
| V-07 | P2 | `ImperiumWorld3DView.tsx:4521–4529`, `:4894–4922`; `nocturneStory.test.ts:546–553` (tokens only); `nocturne-district.mjs` | Docs (`civic-life-and-quarter.md:246`, `civic-art-direction.md:168`) say a `nocturne-bubble` proximity quip shows within 4.2 m; **no test shows the bubble appears**, or that it yields to Examinator / Libitinarius / arena bubbles on the shared walk loop. A radius/precedence regression would pass all 2106 tests. | Export `isNearNocturne(x,z)` (or one shared proximity helper) with a boundary unit test; add a focused E2E step inside/outside 4.2 m asserting `nocturne-bubble-text` equals `tapsterLine(campaign)` and the precedence. |
| V-08 | P2 | `nocturneTapsterAsset.test.ts:21–56`; `magisterAsset.test.ts`; my parse | Both asset tests verify manifest self-consistency (hash, bytes, audit string, preview) but never parse the GLB: nodes/meshes/tris/materials/animations/textures are not compared to the manifest (redteam R-06 asked for this). Today they match (291/291/15,628 tris/16 mats/0 anims/textures), but a manifest edit with a stale GLB stays green. | Add a tiny GLB JSON-chunk parser to the tests: glTF 2 magic, nodes 291, meshes 291, tri sum 15,628, materials 16, animations/skins/images/textures 0 (Magister 330/15,448 too), equal to the manifest. |
| V-09 | P2 | `tests/e2e/officina-rites.mjs:5` ("proximity"), `:131–143` (roster button); `tests/e2e/dark-verbs-full.mjs:310` ("at hegemon") | The header still claims a proximity proof it does not perform; **no focused E2E 3D-clicks a pickable** (all selection is via the dossier roster). The whisper assertion message says "at hegemon" although the campaign is booted at `citizen` with `currentOfficeId: 'imperator'`. Also the whisper influence assertion is clamp-tolerant and neither seeds ≥9 nor asserts the "78→69" the docs quote. | Rename the header or add one canvas raycast/pick proof; fix the message; seed rivalry influence ≥9 and assert the exact 78→69 pair. |
| V-10 | P3 | `worldRites.test.ts` snapshot 152–169; `worldRites.ts` snapshot 214–230; `App.tsx:3828–3835`; `civicRoleEngine.ts:1251–1267` | The test is titled "…and refuses to seal a pre-Trial duty" but never calls `performCivicRoleDuty`; it only checks the offer is null and the campaign unchanged. The engine and App's `onPerformCivicDuty` still have no vetting check, so the UI is safe only because every offer goes through the gated builders. | Rename the test (offer gate only) or add a stage guard in the App handler + the assertion; keep the P1 fix as-is. |
| V-11 | P3 | `nocturneStory.test.ts:72`; `nocturneStory.ts:151–153`; probe | (a) `KEEP_CLEAR` still models the pre-move Broker's Scale (−4.1..−2.15 × 8.65..9.35); the real group is at (−3.4, 8.5) with extents ≈x[−4.38,−2.42] × z[7.78,9.22], so the asserted ≥0.5 m gap is not measured against the real object (actual z gap ≈1.38 m — no risk today). (b) `hasSpouse` is true with `spouseState: null` + `dynasty.spouseName` set, while `householdSize` is 0 → the ledger prints "Household — no spouse, heirs or living slaves…". | Derive the clearance box from a shared constant; make `dependenceLine` and `hasSpouse` share one presence rule and add that case to the missing/corrupt test. |
| V-12 | P3 | `wave-2/README.md:45,47` vs `:60`; `LEARNINGS.md:103`; `wave-3/00-synthesis.md:9` (F-01/F-07 vs F-04) | R-07's stale count is still there: the same file says `npm test 2096 PASS` / "worldRites (22 tests)" and "2106 unit tests"; actual 2106 / 23. LEARNINGS says "five tier labels" (means district). | Mark the sprint-result numbers "at the Wave-2 freeze", or update them; fix the typos/citation. |
| V-13 | P3 | `scripts/gamedev-wave.mjs:63–69`, `:29–33, 82–88` | For waves 2+ the gate derives `expected` from the files that happen to exist, so it cannot notice a missing seat report, and it counts `README.md` as a seat report (which lacks Evidence/Findings — only 3 headings are enforced). The five gate invocations I ran all PASS; the gate is just weaker than the wording suggests. | Give waves 2+ an explicit expected-file list (or minimum count), require Evidence/Findings, stop counting README. |

**No P0 / P1 re-report:** the pre-Trial Gutter P1 stays fixed in the Wave-3 snapshot
(`gutterCutOffer` → `canUseStageGatedFeature`); the AI card no longer leaks the role or a ready duty;
the eugenicist sigil is present and animating; no saved data is written by any new Nocturne helper.

## Missing tests

- **Nocturne ledger values in the E2E** (V-01): assert the fresh-campaign `Soma 12 / Nectar 6 / Dust
  dry / licensed 35 regulars, cellar 120` lines, not just five names and no NaN.
- **Label gate**: no test counts rendered plates, measures box/title size, checks clipping or luma.
  The art report's runner-up W3-ART-02 (luma + label-box gate per canonical frame) is still absent.
- **Nocturne proximity bubble** (V-07); **landmark label visibility** (the 5 district labels are only
  source-token tested).
- **Five-sigil structure** (V-05); **GLB structural parse** for both characters (V-08).
- **Pre-Trial guard at the App/engine layer** (V-10) — or just rename the test.
- **Real 3D pickable click**: no focused E2E raycasts the canvas; all picks are roster/dossier buttons
  (redteam R-06 open).
- **Arena cue behaviour**: only source-token assertions (`civicAtmosphere.test.ts:103–105`); no
  fake-timer test of the 1150/280 ms schedule, cancellation on unmount, or double-fire guard.
- **Tapster fallback path**: the loader `onError` only `console.warn`s; nothing asserts the
  procedural rig stays visible and the marker is *not* set when the GLB 404s / is corrupt.
- **A pure `labelKindFor()` helper** (redteam R-05): LOD kind is still derived from title regexes,
  so the next district/label can drift; `isDistrictLabel`/`isVenueLabel` are module-private.
- **Ledger legacy-save case** (`spouseState: null` with `dynasty.spouseName`, V-11).

## Wave-2 task

*The report contract freezes this heading as `Wave-2 task`; for Wave 4 it is the **Wave-5 queue**.*

### W5-01 (Wave-5 task) — Truth the Nocturne caption + finish the label/offices art gate (V-01…V-04)

- **Goal:** every Wave-3 capture caption/claim is true and the W3-ART-01 label + offices acceptance
  is met (or explicitly re-scoped), with the numbers measured in the report.
- **Files:** `docs/civic-art-direction.md`, `docs/civic-life-and-quarter.md`,
  `docs/gamedev-team/LEARNINGS.md`, `DOCUMENTATION.md`, `src/components/ImperiumWorld3DView.tsx`
  (LOD/atlas, `offices` camera or Broker placement, plate budget), `tests/e2e/nocturne-district.mjs`,
  `tests/e2e/officina-rites.mjs`, `tests/e2e/civic-role-open-world.mjs`.
- **Acceptance:** (1) the caption quotes a fresh campaign's real lines and `nocturne-district.mjs`
  asserts those five exact strings (`Tap-room — licensed · 35 regulars · cellar 120 drinks · 8 DA a cup
  · till 0 DA`, `Soma — 12 doses …`, `Nectar — 6 doses …`, `Dust — dry …`, household line);
  (2) district scale meets the gate (4.0 / 2.0 or px-space clamp), atlas mipmapped, and at 1440 every
  overview plate box ≥160 px wide with title ≥11 px; (3) offices shot: Broker's lowest mesh ≥16 px
  above the canvas bottom, plate ≤~220 px, visible plates ≤8; captures re-shot and measured in the
  report; (4) docs say the quick wins were *partially* applied, or the value-gate numbers are done
  (overview mean L ≥45 / deep ≤40% / bright ≥3%; Asylum likewise); (5) the two focused E2Es pass.
- **Out of scope:** new districts/systems, new lights, Nocturne content changes beyond the caption.
- **Runner-up:** land the caption + exact ledger assertions alone (tiny, zero art risk).

### W5-02 (Wave-5 task) — Structural tests for the invariants Wave 3 fixed (V-05, V-07, V-08, V-10)

- **Goal:** the suite can no longer go green if the fifth sigil, the proximity bubble, the GLB payload
  or the pre-Trial gate regress.
- **Files:** `src/game/world3dOfficesUi.test.ts`, `src/game/nocturneStory.test.ts`/`nocturneStory.ts`
  (add `labelKindFor` + `isNearNocturne`), `nocturneTapsterAsset.test.ts`, `magisterAsset.test.ts`,
  `worldRites.test.ts`, `tests/e2e/nocturne-district.mjs`; world view only to call the pure helpers.
- **Acceptance:** (1) a pure `labelKindFor()` replaces the two title regexes, tested for the five
  district, six venue and actor→other labels; (2) `officeAnimations.length === 5` is asserted from a
  pure/exported descriptor list (removing the eugenicist push fails it); (3) a Node GLB parse asserts
  291/291/15,628/16/0 animations/textures for Tapster and the Magister equivalents, equal to the
  manifest; (4) `isNearNocturne` boundary test + one E2E step that is inside 4.2 m (sees
  `nocturne-bubble-text` = `tapsterLine(campaign)`) and outside (absent); (5) the pre-Trial test
  either exercises the App handler or is renamed, and the App handler gains the Trial guard.
- **Out of scope:** sigil artwork, new assets, performance merging.
- **Runner-up:** GLB parse + `labelKindFor()` only.

### W5-03 (Wave-5 task) — Measure and cut the GLB draw-call bill before the next character (V-06)

- **Goal:** know and bound the frame cost of Magister (330 meshes) + Tapster (291 meshes + 291 outline
  draws, 16 materials) before Wave 5 adds another character/GLB.
- **Files:** `scripts/blender/nocturne_tapster.py` and/or `magister_generis.py` (or a merge step at
  load), `src/components/ImperiumWorld3DView.tsx`, a small perf probe/E2E, both manifests,
  `docs/civic-art-direction.md`.
- **Acceptance:** `renderer.info.render.calls` measured at overview / offices / nocturne with both
  GLBs loaded; if over a stated budget, static meshes merged per material (or via `BatchedMesh`) and
  outlines merged, look unchanged (16-material palette kept); `data-magister-loaded` /
  `data-tapster-loaded` still asserted; focused E2E passes; before/after numbers recorded in the guide.
- **Out of scope:** changing the Tapster art, adding LODs, touching non-civic scenes.
- **Runner-up:** measure and record the number only; defer the merge.

**Cleanup runner-up:** fix V-12/V-13 (stale Wave-2 counts, "five tier labels", and make `wave:check`
enumerate expected reports for waves 2+).

## Confidence

- **High:** lint + full unit run (2106/0, reproduced), focused test counts, wave gates PASS, asset
  hashes, the independent GLB structural parse, the site walk-mask/clearance math, the pre-Trial offer
  gate and fresh AI card (read from the real modules), the caption mismatch (checked direct,
  normalised, and after AppDriver's tweaks), and the quoted doc lines.
- **Medium:** the label title-pixel figures are derived from the measured border-box height
  (≈±1 px); the Broker projection depends on the art report's canvas origin (y 446, 1158×720), which
  matched the observed label/pan positions; the "reads as a vaulted tavern" judgement is visual.
- **Unverified:** I did **not** run `npm run build`, any E2E, or Blender (per the brief: the world view
  was being edited); no browser click of the pre-Trial Broker roster; no real-GPU draw-call or frame
  measurement (V-06 is a structural estimate); no screen-reader/a11y pass; no re-run of tests after
  the in-flight Wave-4 edits started (00:58 rites; 01:04 chancery world view moved to a 6,493-line
  file, hash `c48aca7c…` — outside this snapshot).
- **Read-only footer:** the only file written is this report
  (`docs/gamedev-team/wave-4/01-review.md`). No app, test, guide or git edits; throwaway probes went
  to `/tmp/wave4review/`.
