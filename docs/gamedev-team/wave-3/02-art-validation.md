# Wave 3 — Art Validation of the Integrated Wave-2 Captures

> **Seat:** Art Director / validation · **Wave:** 3 · **Date:** 2026-12-22 · **Mode:** read-only
> **Question:** did the Wave-2/3 pass make the city read better, and what visual defects remain?

**Snapshot.** Captures: the six named in the brief plus `civic-quarter-world-live.png` and
`civic-role-panel-live.png` (written 00:14–00:15). Source: `ImperiumWorld3DView.tsx` at
**00:35 CET** (5,518 lines; last edit 00:35:14). The Nocturne seat wrote that file throughout
this review (00:25–00:35; 4,708 → 5,518 lines); its new district is in **none** of the captures and its
`^NOCTURNE` district rule (line 306) will add a **fifth** district plate — out of scope here.
Line numbers are the 00:35 snapshot, re-anchored after the Nocturne insertions; every one is
paired with a searchable symbol / string because the file may move again.

## Verdict

**Conditional pass — the clutter is gone and the hero framing mostly holds, but labels are
still the weakest system.** The wave delivers its headline: the overview goes from 30+ plates
to **four**; the 640×168 atlas and width-aware fit end the hard-cropped subtitles; the vetting
nameplate finally fits; the overview includes Asylum Isle; The Marble, the Officina kit, the
Magister GLB and the Broker's Scale all exist and are pickable; the Basilica vault is repaired;
and all three close-up frames now sit inside the Wave-1 value band. It is not a pass: the four
surviving district plates are only **66–93 px wide** at 1440 (title 4.3–6.1 px, subtitle
3.1–4.4 px) because sprite size is fixed in world units with a single 1.55× bump; two landmark
cameras still slice plates at the canvas edge; the offices frame cuts the new Broker's Scale's
post off and carries 10 plates; overview + Asylum still fail the value gate.
Same 10-row rubric: **33 → 47 / 100**. Ship gate stays ≥72, no row <3.

### Top 3 quick wins for the lead (one file + re-shoot each)

1. **Label safe-area + screen-size floor.** In the per-frame label LOD block (≈4545–4562):
   project each visible sprite centre to NDC and hide when `|ndc.x| > 0.93 || |ndc.y| > 0.88`;
   change the district multipliers `1.55 → 4.0` (>26 m) and `1.18 → 2.0` (16–26 m); drop
   `texture.minFilter = THREE.LinearFilter` (line 236) so the 640×168 atlas mipmaps instead of
   aliasing. At the same anchor positions that makes the four overview plates ≈170–250 px wide
   (title ≈11–16 px) and removes both clipped plates.
2. **Re-frame the Broker's Scale.** The only committed view of the new W2-H world object cuts
   its post at the canvas bottom (y 1167) while its plate is the largest thing in the lower-left
   (284×74 px, 3 px from the canvas edge). Move `brokerGroup.position` from `(-3.2, 0, 9.0)` to
   ≈`(-4.5, 0, 7.9)` and its plate from y 2.48 → 2.72 (`:2768`, `:2800`); alternatively pull the
   offices camera to `[0, 7.9, 15.6] → [0, 0.5, 2.9]` (`:278`). Re-shoot `officina-generis-live.png`.
3. **Lift the two dark frames with the Wave-1 value edits that were never applied.**
   `basaltMat 0x1e1d26 → 0x2a2936`, `marbleMat 0x35313d → 0x454154` (`:1141–1142`),
   background/fog `0x090b12 → 0x0b1220` (`:1071–1073`), and raise the existing key (sun
   2.1→2.35, hemisphere 0.9→1.15; `:1102–1104`) — no new lights. Targets: overview mean L
   30.5→≥45, deep ink 57.8%→≤40%, bright 0.7%→≥3%; Asylum 42.1→≥45, 45.8%→≤40%, 1.9%→≥3%.

## Evidence inspected

- **Captures** read at native size and as 2–5× crops (PIL; crops kept in `/tmp/artval`, not
  committed): `civic-role-quarter-live.png` 1440×1120, `officina-generis-live.png` 1440×1260,
  `dark-rites-live.png` 1440×900, `marble-live.png` 1147×720, `asylum-isle-live.png` 1147×720,
  `vetting-in-world-live.png` 1440×900, plus `civic-quarter-world-live.png` 1158×720 and
  `civic-role-panel-live.png` 1440×900. Pre-state: `git show HEAD:docs/screenshots/…` for
  the four changed captures; the art pre-state is `civic-role-quarter-live.png` and
  `vetting-in-world-live.png`.
- **Source** (`src/components/ImperiumWorld3DView.tsx`, 00:35 snapshot): `createLabelSprite`
  174–255; `LANDMARK_CAMERAS` 258–279 (overview 262, vetting 270, asylum 271, marble 272,
  offices 278); `isDistrictLabel` / `isVenueLabel` 303–313; label LOD loop 4545–4562;
  renderer/lights 1060–1104; `basaltMat`/`marbleMat` 1141–1142; `labelSprites` 1177;
  `addStaticLabel` 1199–1217; Basilica ribs/apse 1567–1584 and plate 1658–1665; Officina
  1906–2231; office plates 2266, posts 2313; Asylum 2325–2523; Marble 2583–2764; Broker's
  Scale 2767–2802; Markus/Veteran GLB plates 3658–3685; canvas class 4824.
- **Docs:** `docs/civic-art-direction.md` (118, 130–134, 145–147, 250),
  `docs/civic-life-and-quarter.md` (229, 237–238), `docs/gamedev-team/wave-1/06-art-director.md`
  (rubric, 33/100 pre-score), `docs/gamedev-team/LEARNINGS.md`.
- **Measurements (mine, read-only):** PIL luma stats (mean L, deep L<28, bright L>150,
  near-bg ±6 RGB of `#090b12`); label-box extents from long bright border runs; pinhole
  projection of label anchors at the `LANDMARK_CAMERAS` poses (fov 44, 1158×665/720 canvas)
  used only to size/identify plates and checked against the border runs to ±10–20 px.
- **Not run:** no browser, E2E, lint, tests, build or Blender; no app, doc, screenshot or git
  edits. Neither the E2E nor the capture records `isSoftwareGl` (only the `SWIFTSHADER` env
  flag at `tests/e2e/civic-role-open-world.mjs:33` does), so the captured tier is assumed,
  not proven.

## Scorecard (same 10-row Wave-1 rubric and weights)

| # | Criterion (weight) | W1 | Now | Basis |
| :--- | :--- | ---: | ---: | :--- |
| 1 | Ink grammar — contour, crease, hatching [×2] | 1.5 | **2.0** | still one device-pixel `EdgesGeometry` hairline (26°, opacity .68); no hatch; new GLBs outlined; captured tier unrecorded |
| 2 | Value & light — midtone, key/fill, contact [×2] | 1.5 | **2.0** | three close-ups now pass the band; overview + Asylum still fail; top third emptier (near-bg 55.6→63.4%) |
| 3 | Silhouette & skyline [×1.5] | 2.0 | **2.5** | Asylum / Marble / Officina / Broker silhouettes added; skyline still the repeated cone-roof row |
| 4 | Palette & material truth [×1.5] | 2.0 | **2.5** | basalt/brass/crimson/cyan coherent; Marble ash/bone/oxblood the best material pass; flat gold dome still takes the quarter's left edge |
| 5 | Composition & camera [×2] | 1.5 | **2.5** | overview includes Asylum; vetting nameplate fits; Marble/Asylum/Officina hold; offices cuts the scale + clips the Basilica plate; plate scale spans 66→402 px |
| 6 | Scale & density [×1.5] | 1.5 | **2.0** | Marble court, Officina kit, Broker's Scale added; plaza and quarter still have large bare ground; actors are small |
| 7 | Character recognisability [×1.5] | 2.5 | **3.0** | Magister GLB reads at 1440 as a red-robed clerk with a book; Examinator strong; other cast still generic rigs |
| 8 | Label & HUD discipline [×2] | 1.0 | **2.5** | 30+→4 on the overview and complete strings; but the 4 are 4–6 px type, offices has 10 plates, two plates clip, Libitinarius is said twice |
| 9 | Plate motif completeness [×1] | 2.0 | **3.0** | Marble (niches, 3 biers, brazier, lattice, scale, gate) + Officina (vat, phrenology, ledger) + Basilica repair; checklist not signed |
| 10 | Cyber-Roman synthesis [×1.5] | 1.5 | **2.0** | reading lattice, pedigree nodes, mind-web, holo eyes; holo still mostly wireframe |

Weighted mean **1.66 → 2.36 / 5 (33 → 47 / 100)**, same weights/normalisation as Wave 1.

### Value band (Wave-1 gate: mean L 45–80 · deep ≤40% and ≥15% · bright ≥3%)

| Frame (canvas px) | mean L | deep L<28 | bright L>150 | Verdict |
| :--- | ---: | ---: | ---: | :--- |
| Overview, visible 1158×674 of 720 | 27.5 → **30.5** | 75.5 → **57.8%** | 1.4 → **0.7%** | **fail** |
| Overview top third (240 px) | 19.4 → 20.8 · near-bg 55.6 → **63.4%** | | | **fail** (≤45%) |
| Asylum 1147×720 | 22.4 → **42.1** | 86.4 → **45.8%** | 1.4 → **1.9%** | **fail** |
| Vetting 1158×678 incl. overlay | 40.8 → **49.3** | 57.6 → **29.5%** | 4.6 → **4.7%** | pass |
| Officina 1158×721 (new) | **54.7** | **18.4%** | **5.1%** | pass |
| Marble 1147×720 (new) | **56.7** | **17.0%** | **7.2%** | pass |

Rows compare the old HEAD overview/vetting with the new capture on the same crop; overview
numbers use the 674 px of its 720 px `80vh` canvas that the 1440×1120 clip contains (top y 446;
the clip ends at 1120, so the hero's last ≈46 px are not in the shot). The band was not applied
retroactively by the wave.

## What the wave improved (keep)

| # | Win | Evidence |
| :--- | :--- | :--- |
| G1 | **Overview label budget: 30+ → 4.** The single biggest readability win. | old capture: ~30 plates (8 in the arcade cluster alone); new: only Basilica, PANEM, Marble, Asylum (border runs x 560–626 top y 765 / 990–1072 y 864 / 837–930 y 961 / 1228–1304 y 794). `isDistrictLabel` 303–307, LOD 4545–4562. |
| G2 | **Label atlas + fitting.** 640×168 atlas, width-aware shrink/ellipsis, `document.fonts.ready` refit. | `createLabelSprite` 174–255; all previously truncated strings are complete: "Speculum Mentis · Panopticon Ward" (asylum y 86–136), "Undertaker of the Marble" (marble y 268–334), "Vetting Agent · Trial of Spirit" (vetting y 79–173). No ellipsis on any legible plate in the six captures. |
| G3 | **Vetting hero frame fixed.** Nameplate fully inside the canvas; camera pulled back; value/key lifted. | plate box 296–698 × 79–173 (402×94) vs old "…g Agent · Trial of Spirit" clipped at the top; mean L 40.8→49.3, deep 57.6→29.5%. Camera 270. |
| G4 | **Overview camera includes Asylum Isle.** | label 1228–1304 × 794–811 + full hall inside the right edge; absent from the old capture. Camera 262. |
| G5 | **Asylum no longer shoots from the spectator ring; cast grounded; plate complete.** | no spectator head; label 462–676 × 86–136; deep ink 86.4→45.8%, mean 22.4→42.1. Camera 271. Remaining framing in F-08. |
| G6 | **The Marble reads as a mortuary and is the best-framed new district.** | 3×7 columbarium, 3 shrouded biers with wax tags, cyan reading lattice, weighing table, brazier, gate, Libitinarius (2583–2764); only its own 2 plates; value band pass (56.7 / 17.0 / 7.2); "3/3 biers" from live remains. |
| G7 | **Officina kit + Magister GLB.** | vat + horned-beast silhouette (1941–2000), phrenology table/skull/calipers (2010–2063), bloodline-ledger lectern (2064+); GLB loader `magisterLoader.load` 2178–2216 and `magister.position` 2184; label 2144; reads as a stooped red-robed clerk over a book (≈86 px tall); value band pass (54.7 / 18.4 / 5.1). |
| G8 | **Broker's Scale + the Dark Verbs.** | new pickable 2767–2802 plus `THE BROKER'S SCALE / The Gutter's Cut · Dark Rite`; the dossier "Three Dark Verbs" panel in `dark-rites-live.png` is clean and readable. Its framing is F-03. |
| G9 | **Basilica vault repaired.** | transverse torus ribs at y 2.96 (1567–1575) + apse wall 4.6×4.3×0.3 with cornice (1578–1584) behind the rose; the "golden harp" is gone and the nave reads as a nave from the overview. |
| G10 | **Quarter emissives clamped.** | `civic-quarter-world-live.png`: windows are honey-gold/cyan, not white; aquila, clock, obelisk, brazier and the two conifers read cleanly. |

## Findings

Severity: P0 breaks core, P1 breaks the primary frame/loop, P2 real but recoverable. Boxes are
measured or projected on the named capture at native resolution; "≈" is a projection estimate.

| ID | Sev | Evidence (`file:line` · capture region) | Impact / repro | Exact fix |
| :--- | :---: | :--- | :--- | :--- |
| **F-01** | **P1** | `civic-role-quarter-live.png`: four district plates are **66 / 82 / 93 / 76 px wide** (Basilica x 560–626 · PANEM 990–1072 · Marble 837–930 · Asylum 1228–1304; 17–25 px tall) — a 21 px title becomes **4.3–6.1 px**, the 15 px subtitle **3.1–4.4 px**. Root: fixed `320×84` atlas → `2.35×0.62` world sprite (`createLabelSprite` 174–255), and the overview only bumps `1.55×` (>26 m) (label LOD 4555–4561) + `minFilter = LinearFilter` (236). Same sprite at Marble = 299–301 px (title ≈20 px). | The "four district signs" win is technically true but unreadable at 100% — the four labels read as gold specks; subtitles are decoration. Fails the Wave-1 ≥11 px label gate. | `label.kind === 'district'`: `const scale = distance > 26 ? 4.0 : distance > 16 ? 2.0 : 1;` (or a px-space clamp) → boxes ≈170–250 px, title ≥11 px. Remove line 236 (`LinearMipmapLinearFilter` + anisotropy 4). Optional: a title-only atlas above 26 m. |
| **F-02** | **P1** | **Two clipped plates, no viewport test.** `officina-generis-live.png`: "Basilica of Precedent" is cut at the canvas left edge (x 258) and reads "…A OF PRECEDENT / · BFT Holo & Frozen Law" in x 258–356, y 472–514; its anchor is at NDC x ≈ −1.00, y ≈ 0.89 at the offices camera (`offices` 278; label 1658–1665). `vetting-in-world-live.png`: the gold `#C89B54` plate "Chancellor Markus Vellus / Shadow Chancellor · Manus Velium" (`loadStaticCharacterGlb` 3658–3671, label 3663) is sliced by the right edge at x ≈ 1383–1418, y ≈ 104–170 behind the speech column — only "NO…"/"…OW" show; its centre projects to NDC x ≈ 1.08 at the vetting camera (270). Both persist because district and non-district tiers never check the projection (4555–4562). | Two of the six hero captures ship a visibly chopped nameplate; the clipped text reads as damage/OCR noise on the strongest frames. | In the LOD loop, after `getWorldPosition` and before the tier tests: `labelScratch.project(camera)` and `if (Math.abs(ndc.x) > 0.93 || Math.abs(ndc.y) > 0.88) { sprite.visible = false; continue; }` (reuse a scratch `Vector3`). 5 lines; hides both without moving a camera. |
| **F-03** | **P1** | **Broker's Scale cropped by the offices frame; plate dominates.** `officina-generis-live.png`: plate 261–545 × 1000–1073 (**284×74 px**, title ≈19 px) — 3 px from the canvas left edge and ~1.5× the office plates (170–194 px); the scale's post runs into the canvas bottom border at y 1167 (pans visible 1120–1160, plinth off-frame). Source: `brokerGroup.position.set(-3.2, 0, 9.0)` 2768; plate y 2.48 at 2800; offices camera 278. | The only committed view of the new W2-H world object is a crop; the player cannot read the scale as a scale and its plate pulls the eye away from the offices. | Move the rig to ≈`(-4.5, 0, 7.9)` (clear of houses at −5.15…−7.25 x, Civic Post I at −1.9, 7.1) and raise the plate to y 2.72; or pull `offices` to `[0, 7.9, 15.6] → [0, 0.5, 2.9]`. Assert the lowest projected broker vertex is ≥16 px above the canvas bottom and the plate is fully inside. Re-shoot. |
| **F-04** | **P1** | **Value key still fails on the two widest frames; the top third got emptier.** Luma table above: overview 30.5 / 57.8% / 0.7% (pre 27.5 / 75.5 / 1.4), top-third near-bg 55.6→63.4%; Asylum 42.1 / 45.8% / 1.9% (pre 22.4 / 86.4 / 1.4). Source still carries the Wave-1 palette: `basaltMat` 0x1e1d26 1141, `marbleMat` 0x35313d 1142, bg/fog 0x090b12 1071/1073, hemi 0.9 1102, sun 2.1 1104, exposure 1.18 1060. | Overview still reads as black towers on black sky; the top third is 63% pure background and the bright-pixel share actually halved (label removal + pull-back). Asylum is the weakest close-up. | Apply the never-applied Wave-1 R1: stone lift (above), bg/fog 0x0b1220, a sky dome or a `0x263246` tower rim so towers separate from sky, key +10–15% (sun 2.35, hemi 1.15). Re-measure: mean L ≥45, deep ≤40%, bright ≥3%, top-third near-bg ≤45%; keep the three close-ups in band. |
| **F-05** | **P2** | **Officina plate covers the new gene-vat; the "cyan" vat is cold at the default state.** `officina-generis-live.png`: plate 344–513 × 663–702 crosses the vat; only the lower glass + beast body show below it (≈370–440 × 704–760); the brass cap is hidden. Plate y 2.4 at 2144 (2.35×0.62 sprite ⇒ bottom 2.09) while the vat is at local `(-0.62, -0.26)` with top 2.30 (1941, 1955). A fresh campaign has `eugenicsPolicy.active === false` → `startHeated=false` (1917), `applyVatGlow` cold `0x1b3034` (1937) — the committed "cyan gene-vat" caption (`civic-art-direction.md:132`) is not what the image shows. | The wave's most distinctive new prop is a dark shape under a plate in the only capture; the caption overstates it. | Raise the Officina plate to y 2.95 (2144) or move the vat to (−0.95, −0.38); give the cold state a readable silhouette (faint teal glass rim or `addInkOutline(beast)` on 1982–2000); fix the caption. |
| **F-06** | **P2** | **Offices landmark exceeds the label budget (10 plates) and two pairs near-touch.** 1440 capture: 5 venue plates + 3 Civic Post plates + Broker + clipped Basilica = **10** (Wave-1 gate ≤8). Officina 344–513 × 663–702 vs Chemist 511–697 × 706–749: **4 px** vertical gap with 3 px x-overlap; the mirror pair Executioner 982–1168 × 706–? vs Libitinarius 1166–1335 × 663–702 is the same. Source: venue tier 4558 (≤14 m), labels 2266, posts 2313. | The two middle pairs read as one block; with the post plates and the broker plate the office row is visually noisy exactly where the player must pick a pavilion. | With F-02 the Basilica plate goes → 9; drop the three "Civic Post" plates while the offices landmark is active (duty text already lives in the role panel/dossier), or hide the Broker plate at offices; target ≤8 visible. If keeping all, move Chemist/Executioner 0.25 m further from their neighbours. |
| **F-07** | **P2** | **The Marble says LIBITINARIUS twice; the entity plate covers the weighing table; the arena ring competes behind.** `marble-live.png`: district 429–733 × 51–121 and "LIBITINARIUS / Undertaker of the Marble" 618–902 × 268–334 (289×66 px); the latter sits over the weighing table (`weighingTable` 2679–2681) and the columbarium; the gold arena ring fills the top-right third. | The label budget is 2 but the title is repeated; the eye reads the arena ring as part of the mortuary. Minor. | Title the district "THE MARBLE" (sub "DOMUS LIBITINAE · Burn or Bury") and keep the entity plate for the Libitinarius; nudge the marble camera target x 4.0→3.6 (`:272`) so the ring leaves the top-right. |
| **F-08** | **P2** | **Asylum framing: tower roofs clipped at the top; gate beam still covers the lower-left court.** `asylum-isle-live.png`: roofs touch y=0 at x≈530–630 and 742–868 (no headroom; plate top y 86); foreground gate lintel/posts cover x≈260–600, y≈370–650. Camera 271. | The district label is complete now, but the frame is top-tight and the gate hides the left third of the court the camera was moved to show. | Raise the target y 2.0→2.5 and pos y 7.0→7.4 (or pull back 0.8 m) for ~40 px headroom; shift camera x +0.8 (or accept the gate as framing and move the label up). Re-shoot. |
| **F-09** | **P2** | **Captions / guide disagree with the committed shots and code.** `civic-art-direction.md:147` says `dark-rites-live.png` shows "the Broker's Scale in the world" — the 1440×900 shot is scrolled below the canvas and contains no 3D. `:134` says the officina shot's "dossier shows the live ABOLISHED Trait Standard" — the 1440×1260 clip ends at the world panel (canvas bottom 1167 + footer); the dossier is not shown. `:118` and `civic-life-and-quarter.md:229` list "Palatium" as a district plate and say only district plates survive 9.5 m: code has a **14 m venue tier** (4558) and a `/Palatium/` regex branch (306) that no label matches (only the dossier name at 742); "four district signs" becomes five once `^NOCTURNE` lands. | Docs are gameplay/evidence; the lead cannot reproduce these claims from the committed images, and a future reviewer will chase a non-existent Palatium plate. | Correct the four sentences: say the Broker's Scale is shown (cropped) in `officina-generis-live.png` and the panel in `dark-rites-live.png`; drop the dossier claim; document the 14 m venue tier; delete Palatium from the list and say "four today, five with the Nocturne"; add one capture that shows a full Broker's Scale + the Gutter panel if possible. |
| **F-10** | **P2** | **Eugenecist lost the shared office sigil — the five-pavilion row now reads as four glyphs + one clerk.** `officina-generis-live.png`: Chemist icosahedron at ≈592,726, Psychiatrist sphere ≈810,721, Executioner cone ≈1040,718, Libitinarius cube ≈1210,715 — the Eugenecist dais has no glyph or sigil ring. Source: the eugenicist branch `return`s at 2215 before the generic pedestal/band/glyph block (2218–2258, `officeAnimations.push` 2258, office plate 2266); the peer audit reaches the same conclusion (`01-wave2-validation.md` R-04). | The bespoke kit is good, but the office row loses its shared visual grammar; at a glance the Eugenecist reads as a different kind of thing (a clerk at a table), not one of the five doctrinal pavilions. | Restore the octahedron glyph + brass ring for the Eugenecist (hoist the generic glyph/band block above the eugenicist branch, or add the same meshes inside the officina at y 1.62), or deliberately replace it with a visible pedigree-ring sigil and document the difference. |

## Wave-2 task

### W3-ART-01 — Hero-frame label safe-area + screen-size floor, then the offices re-frame

- **Goal:** every plate in the six canonical captures is legible at 1440 and none is clipped;
  the Broker's Scale is fully framed in the offices shot; the overview + Asylum value key
  reaches the Wave-1 band.
- **Files:** `src/components/ImperiumWorld3DView.tsx`; capture assertions in
  `tests/e2e/civic-role-open-world.mjs` and `tests/e2e/officina-rites.mjs`; captions in
  `docs/civic-art-direction.md` and `docs/civic-life-and-quarter.md`. Nothing else.
- **Acceptance:**
  1. LOD loop: district scale 4.0 (>26 m) / 2.0 (16–26 m); atlas mipmapped; at the captured
     1440 overview every district plate box ≥160 px wide, title ≥11 px (today 66–93 px/4–6 px).
  2. LOD loop hides a sprite whose projected centre is outside |ndc.x| ≤ 0.93 / |ndc.y| ≤ 0.88:
     `officina-generis-live.png` no longer contains "A OF PRECEDENT"; `vetting-in-world-live.png`
     has no partial plate behind the speech column. Zero clipped labels across all six shots.
  3. Offices capture: Broker's Scale's lowest mesh ≥16 px above the canvas bottom, its plate
     fully in canvas and ≤ ~220 px wide; ≤8 visible plates (post plates suppressed or similar).
  4. Re-measure luma: overview mean L ≥45, deep ≤40%, bright ≥3%, top-third near-bg ≤45%;
     Asylum mean L ≥45, deep ≤40%, bright ≥3%; the other three stay in band.
  5. `npm run lint`, the two focused E2Es, `npm run build`, `npm test`; re-shoot the affected
     captures; fix the F-09 captions.
- **Out of scope:** no new district/system/light/post-process/overlay; no W2-G/W2-H mechanic
  changes; do not touch the Nocturne seat's in-flight edits; no Pixar-ish character rework.
- **Runner-up / next:** W3-ART-02 — an E2E luma + label-box gate (mean L, deep, bright,
  projected label count/edge margin per canonical frame) so this cannot regress silently.

## Confidence

- **High:** label box dimensions / glyph sizes, label positions, the two clipped regions, the
  value numbers, the pre/post label-count difference, and the source constants cited (line
  numbers are the 00:35 snapshot; symbols/strings are quoted beside them).
- **Medium:** the NDC projections (computed from `LANDMARK_CAMERAS`; the live camera can drift
  10–20 px from the pose, verified against the border runs); composition calls (Broker's Scale,
  Marble arena ring, Asylum roofs) are art judgements from the images.
- **Low / unknown:** whether the committed captures are hardware tier at all — nothing records
  it (`SWIFTSHADER` env is the only switch, `civic-role-open-world.mjs:33`); if they are the
  software tier, row 1 (ink) is unjudged and the value numbers belong to the fallback look.
- **Unverified:** no browser, E2E, lint, test, build or Blender run. The Nocturne district
  (added 00:25–00:35) is in no capture; its `^NOCTURNE` plate will make the overview five
  signs and must be re-checked against F-01/F-02. Mobile/responsive layout not checked.
  `dark-rites-live.png` shows no world, so the Broker's Scale is judged from
  `officina-generis-live.png` only. Only file written is this report:
  `docs/gamedev-team/wave-3/02-art-validation.md`. No app, test, screenshot or git changes.
