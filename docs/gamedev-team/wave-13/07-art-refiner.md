# Wave 13 — Art Refiner Review

**Scope.** Read-only refinement pass over the two ceremonial overlays (`DomusCeremony3D`, `EugenicsExperiment3D`) and the Mädchen as she is actually drawn. Question from the lead: *what exact geometry / material / lighting / labelling fix buys the most visible detail?* All screenshots were inspected and measured with PIL; nothing in the app, tests, other docs or git was touched.

## Verdict

**Stop adding light and stop adding staging. Give the cast real bodies.** The most visible detail in every ceremonial frame comes from one arithmetic bug in the humanoid rig convention: `buildArticulatedHumanoid` is **1.28 × scale metres feet-to-crown** (pelvis 0.5 s → torso +0.06 s → head +0.44 s → cranium sphere +0.28 s; `rigFactory.ts:1565,1678–1688`). Domus never passes a scale (`DomusCeremony3D.tsx:194–211`), so it inherits `citizen 0.96 → 1.23 m`, `sovereign 1.08 → 1.38 m`, `councillor 0.98 → 1.25 m`. The Mädchen heir is `scale 0.68 → 0.87 m` (`rigFactory.ts` heir preset, `ImperiumWorld3DView.tsx:5856–5864`) next to 1.85–2.13 m keeper GLBs. At the Domus camera (`(0,4.8,12.4)`, FOV 45, `DomusCeremony3D.tsx:107–109`) a 900 px frame resolves **≈87 px/m**, which is exactly why the people measure 72–117 px tall and why a head is a 26–28 px ball with no pixels left for lamp, silhouette or rank.

Worse, four of the ten actor placements are **below the floor**: office rigs stand at `y = 0` on a dais whose brass cap ends at **0.34** (`221–222`), and the dose/discipline phase loop writes `root.position.y = −eased × 0.32` and `−eased × 0.48` (`350`, `356`). The discipline target is also placed *inside* the stool footprint (`310` vs `300–301`), and the rod's tip stops at x ≈ −0.30, 1.55 m short of her. That is not a lighting problem: the actors' skin already measures **130–191 luma** and the marble/lectern **202–226**, against a wall at **9–10**. More key light clips the props before it reveals the room; the wall must be lifted through albedo (Art Director A-03), not exposure.

For the Mädchen the same scale bug wears an identity problem. In-world she is a 0.87 m figure in a **0xa8202c red cloak with orange halo** (`rigFactory.ts:1385–1394`) under the label **"Heir · Martial"** — while the only three Mädchen artefacts (2720×1530 vanguard, arena, mercenaries plates) show an **ink-black high-collar uniform with gold epaulettes, crimson sash, braid and cyan holo rings**. Her 2D card already says "Atlantis Mädchen · elite" (`PolityView.tsx:4459–4463`); the 3D heir never does. Labelling her costs one string; dressing her costs four material values plus two small primitive groups, and no new asset.

**Ranked levers** (measured today vs. calculated after change; the "after" column is camera arithmetic, not a render):

| # | Lever | Today (measured) | After (calculated) | Cost |
|---|-------|------------------|--------------------|------|
| 1 | Cast scale: declare metres instead of 1.28×scale | 1.23–1.38 m; head 26–28 px; 72–137 px incl. halo | sovereign 1.894 m, others 1.79–1.82 m; head ≈57 px | S |
| 2 | Domus camera → `(0,3.2,9.5)` look `(0,1.45,0.55)` FOV 40 | 87 px/m | 137 px/m → crown 245–260 px (27–29 % of 900) | S |
| 3 | Footing: rigs on stage (`y 0.34` office), delete the `root.position.y` drops, move discipline target out of the stool | −30 px (office), −28 px (dose), −42 px (discipline) hidden underground | every rig `min.y ≥ −0.02`; kneeling kept via `rotation.x` only | S |
| 4 | Identity materials (no light): Mädchen coat/sash/halo + world label; wall/floor albedo per A-03 | red 0xa8202c coat, orange halo, "Heir · Martial", wall 9 | ink coat `0x14161f`, crimson `madchen_sash`, teal halo `0x7ce0c9`, "Mädchen · Elite" | S |
| 5 | Finish geometry: office laurel torus, dais ring, rod length | laurel bottom 1.97 vs crown 1.04 (floats 0.93 m); ring hidden by dais; rod 1.55 m short | nimbus around the head; ring on the dais; 3.0 m rod over the target | S |
| 6 | Hair/face marks for the rigs (only after #1) | featureless pale cranium; eyes exist only on beasts | 16 px eye marks on a 57 px head; Mädchen braid | M |
| 7 | More key light / higher exposure | skin 130–191 vs wall 9–10; marble 202–226 | clips props to white; wall gain ≈ nil | — |

### Lever notes

- **#1 is the root cause, not a tweak.** Every other queue item (ink outline, nameplate glyphs, sword detail, rank colour) multiplies whatever the rig already draws. At 28 px of head there is nothing to multiply; at 57 px the crest, lamp and colour block start to separate. This is why scale is first even though it is "only geometry".
- **#2 must be sold as a pair with #1.** Moving the camera alone fits the Art Director's 22–30 % target but puts the 1.38 m sovereign at 37 % of frame with a 0.93 m hole between his head and the laurel; scaling alone gives 165 px crowns at 87 px/m. Together they read as adults and still frame the lectern, Dais and ring.
- **#3 is not cosmetic.** An actor whose boots are 0.34 m below a visible brass plate reads as a miniature standing in a cut-out; the eye finds the missing feet before it finds the costume. Deleting two lines (`350`, `356`) and adding `root.position.y = 0.34` for office is the whole fix.
- **#4 is four constants and one template string.** The Mädchen deficit is not a missing model; it is a palette from the pre-Mädchen heir and a label that never knew the word.
- **#5 is the polish.** The office laurel at y 3.05 is a ring floating in the dark above a 1.04 m head; after #1 it can sit as a proper nimbus. The floor ring is the shared "heart of every rite" yet only its front arc survives the dais.
- **#6 is deliberately last.** Adding eyes before enlarging the cast is invisible; adding them after #1 is a 16 px pair of dots on a 57 px head — cheap, but subordinate to silhouette and colour.
- **#7 is the trap.** Lifting exposure/key is the natural reflex after measuring 90–96 % of pixels below 32 luma, yet the sampled heads (130–191) and marble (202–226) prove the light is already hitting the cast. Moving the wall from 9 to a visible value is an albedo job, owned by the Art Director.

### What is already strong (keep)

- The **oxblood / brass / alabaster** staging palette reads clearly wherever it is lit: the adultery bed's red canopy and petals, the office's alabaster lectern top (202 luma) and brass seal, the discipline stool's oxblood pad.
- The **additive accent ring and accentSolid materials** (`162–167`) are the right vocabulary for ritual glow — they just need to be on the same plane as the floor the actors stand on.
- The **phase choreography** (flash decay 2.3, `sealGlow` pulse, `cupLight` pulse, `laurel.rotation.z` sway, `roseMat` shimmer) is already subtle and well-timed; do not rewrite it, only preserve its y-motion-less variant.
- The **eugenics theatre's camera choreography** (`charge (0,4.15,10.9)` → `fallen (−1.15,3.55,9.9)` → `born (0,4.3,11.4)`, `~94 px/m` at the slab) and its 1.85 m Magister GLB are the proof that a mixed-scale scene reads as adults-plus-miniatures; the Domus should match this discipline.
- The **Mädchen 2D layer** (portrait `portrait_heir_daughter.jpg`, cards, "Atlantis Mädchen · elite", three lore plates) is coherent and specific; 3D only needs to agree with it.
- The **eugenics victim's heir circlet and tunic colour** (`495–499`, `446`) already encode subject kind; extend that idea, do not replace the block-mannequin approach in this wave.

This is **complementary to, not a replacement for, W2-INK-01** ("Ink Stage Kit", the Art Director's frozen task for ink outlines, line texture, albedo, vignette removal and a camera reframe). Ink makes the room; it cannot make a 1.0 m sovereign read as an adult. W2-INK-01's proposed camera `(0,3.0,7.4)` / FOV 40 gives ≈179 px/m at the actors: paired with a scaled cast that would put the crown at 38 % and the halo top at 50 % of the frame, overshooting the Art Director's own 22–30 % target. If both tasks land, take **my camera (#2), not the AD's**; if only #1+#3 land, the existing camera already gains +55 % (crown 1.89 m × 87 = 165 px).

## Evidence inspected

**Sources read (line numbers are exact):**
`docs/gamedev-team/README.md`, `docs/gamedev-team/REPORT_TEMPLATE.md`, `docs/civic-art-direction.md`, `docs/civic-life-and-quarter.md`, `docs/gamedev-team/wave-13/06-art-director.md`, `src/components/DomusCeremony3D.tsx` (full), `src/components/EugenicsExperiment3D.tsx` (camera 117–120, victim 441–508, operator/camera 511–560, loop 628–708), `src/components/scene3d/rigFactory.ts` (presets ~196–430, build 1323–1800), `src/components/CinematicOverlay.tsx`, `src/components/scene3d/actorAnimation.ts`, `src/components/ImperiumWorld3DView.tsx` (heir rigs 5840–5875, label 5864, Mädchen lines 697/1112), `src/game/characterPortraits.ts:70–80`, `src/game/madchenEngine.ts`, `src/game/scene3dAnimation.test.ts:664–691`, `tests/e2e/domus-ceremonies.mjs`, `tests/e2e/eugenics-cinematic.mjs`.

**Images inspected at native or 2× (PIL crops written to `/tmp/w13-art/` only — nothing added to the repo):**
`docs/screenshots/domus-office-live.png`, `domus-dose-live.png`, `domus-adultery-live.png`, `domus-discipline-live.png`, `eugenics-fallen-live.png`, `eugenics-progeny-live.png`, `civic-role-quarter-live.png`, `office-cast-live.png`, `src/assets/images/portrait_heir_daughter.jpg` (1024²), `src/assets/images/lore_atlantis_madchen_vanguard.jpg` (2720×1530), `src/assets/images/lore_mercenaries_atlantis_madchen.jpg`, `src/assets/images/lore_atlantis_madchen_arena.jpg`.

### How it was measured

- **Luma:** 8-bit RGB → `L = 0.299R + 0.587G + 0.114B` (Pillow 13.0, no numpy); `domus-*-live.png` and `eugenics-*-live.png` are 1440×900.
- **Stage core:** x 300–1140 (inside the HUD cards), y 85–740 Domus / y 85–715 eugenics; the full-frame numbers include the black HUD panels and the letterbox.
- **Point samples:** 5×5 mean at hand-placed pixels: actor head centres (e.g. office 528,523), wall at (1000,300), pillar at (335,250), floor at (200,650), marble top (850,510) etc.
- **Actor extents:** 2× upscaled PIL crops of each actor region (`/tmp/w13-art/office_actors.png`, `dose_actors.png`, `discipline_actors.png`, `eug_operator.png`), reading halo-top and boot-bottom rows to ±3 px.
- **Projection:** perspective-pinhole `px/m = H / (2·d·tan(FOV/2))`, `d` = distance from the camera to the actor; cross-checked against observed head width (0.28 s metres).

**Luma measurements** (luma 0–255):

| Capture | Frame mean / median / %<32 / %>96 | Core mean / median / %<32 / %>96 |
|---|---|---|
| domus-office | 14.9 / 10 / 94.0 / 1.6 | 17.8 / 12 / 90.0 / 2.8 |
| domus-dose | 13.5 / 9 / 96.6 / 1.6 | 15.9 / 11 / 95.0 / 2.9 |
| domus-adultery | 14.7 / 9 / 94.7 / 2.6 | 19.5 / 11 / 90.7 / 5.1 |
| domus-discipline | 11.2 / 8 / 96.9 / 0.6 | 12.0 / 9 / 95.9 / 0.3 |
| eugenics-fallen | 22.7 / 8 / 82.7 / 6.3 | 33.7 / 11 / 72.8 / 11.7 |
| eugenics-progeny | 20.3 / 8 / 89.6 / 5.6 | 27.3 / 9 / 85.6 / 9.2 |

**Point samples** (5×5 mean luma): office sovereign head 191, wall 9, pillar 19, dais top 44, lectern top 202, floor 12; dose target head 141, table top 226, wall 9, pillar 14, floor 51; discipline sovereign head 144, stool pad 52, wall 9, pillar 14, floor 34; eugenics-fallen victim head 130, slab 163, wall 10; progeny body 49–105, slab 179, wall 10. → *actors and props are already near-white; walls are near-black.* The overlay is not the culprit either: `CinematicOverlay.tsx:16` leaves the centre transparent to 42 %, grain (`.05`) and scanlines (`.035`) are negligible at the centre.

**Actor extents and the prediction that explains them** (2× crops; predicted = `1.496 × s × 87 px/m`, halo top → feet):

| Placement | Rig height incl. halo (m) | Observed px | Predicted px | Difference explained by |
|---|---|---|---|---|
| office sovereign | 1.496 × 1.08 = 1.62 | 104–108 | 141 | −0.34 m dais sink |
| office councillor | 1.496 × 0.98 = 1.47 | 100 | 128 | −0.34 m dais sink |
| dose councillor | 1.47 | 116 | 128 | z 0.25 (nearer) + partial sink |
| dose target (citizen) | 1.496 × 0.96 = 1.44 | 89 | 125 | −0.32 m phase-3 y drop |
| adultery sovereign | 1.62 | ~105–117 | 141 | body partly behind the bed footboard |
| adultery target | 1.44 | ~105–117 | 125 | no y drop, only framing |
| discipline sovereign | 1.62 | 137 | 141 | stands clear at y 0 ✓ |
| discipline target | 1.44 | 72 | 125 | −0.48 m phase-3 y drop |
| eugenics operator (GLB) | 1.85 | ~165 | ~175 at 9.9 m | GLB crown vs camera distance |
| eugenics victim | ~1.75 mannequin | head ≈33–36 px dia | 0.38 m × 94 = 36 | eyes 0.06 m → ≈5 px |

Measured head width 28 px vs predicted 0.28 × 1.08 × 87 = 26 px ✓. The arithmetic is consistent to a few percent — the cast is not badly lit, it is badly sized and badly planted.

## Findings table

| ID | Sev | Evidence (file:line) | Measured impact | Recommended fix |
|----|-----|----------------------|-----------------|-----------------|
| AR-01 | High | `rigFactory.ts:1346` (`s`), `1565` (torso +0.06 s), `1678–1688` (head 1.00 s, cranium +0.28 s); `DomusCeremony3D.tsx:194–211` (no scale); `ImperiumWorld3DView.tsx:5856–5863` (heir 0.68) | rig is 1.28 × scale m; Domus cast 1.23–1.38 m; heir 0.87 m vs 1.85–2.13 m keepers; head 26–28 px | Export `HUMANOID_RIG_HEIGHT = 1.28`; Domus `addRig` scale by archetype (sovereign 1.48, councillor 1.42, citizen 1.40); heir 0.86 |
| AR-02 | High | `DomusCeremony3D.tsx:204` (`root.position.set(x,0,z)`), `221–222` (dais top 0.34), `238–239` (office rigs), `300–301` (stool top 0.58), `310` (target at 1.25, 0.55), `350`/`356` (`root.position.y = −eased×0.32 / 0.48`) | office actors sink 30 px; dose target loses 28 px; discipline target loses 42 px and stands inside the stool | Office rigs `y = 0.34`, councillor x −2.5 → −2.2; delete both `root.position.y` writes (kneel/sag via `rotation.x` only); target → `(1.15, 1.15)` |
| AR-03 | High | `DomusCeremony3D.tsx:107–109` (FOV 45, z 12.4), `CinematicOverlay.tsx:16`; Art Director `06-art-director.md` A-04 | 87 px/m at actors; cast 72–137 px (< 15 % of frame); key light would clip 202–226 marble | Camera `(0,3.2,9.5)`, lookAt `(0,1.45,0.55)`, FOV 40 → 137 px/m, crown 245–260 px; **pair with AR-01**, do not stack with the AD's `(0,3.0,7.4)` |
| AR-04 | High | `rigFactory.ts:1385–1394` (Mädchen: cloak 0xa8202c, armor 0xf2c45a, halo 0xff9442, halberd, diadem); `ImperiumWorld3DView.tsx:5864` (`'Heir · ${doctrineFocus}'`); plates `lore_atlantis_madchen_*.jpg` | red "Heir" misreads against the ink-black/gold/crimson-sash Mädchen plates; the word "Mädchen" never appears in 3D | Cloak `0x14161f`, armour gold kept, halo `0x7ce0c9`; add `madchen_sash` (0xa8202c) + `madchen_braid`; label `Mädchen · Elite` / `Mädchen` / `Heir` |
| AR-05 | High | `rigFactory.ts:1683–1688` (bare cranium sphere); grep `epaulet|braid|sash` → 0 hits; only beasts carry `eyeColor` | every human close-up is a blank pale ball with a headband; detail cannot exceed the 28 px head | After AR-01/#2: two `SphereGeometry(0.016 s)` 0x1a1210 eyes at head (±0.05 s, 0.155 s, 0.128 s) → ~16 px on a 57 px head; braid on Mädchen only |
| AR-06 | Medium | `DomusCeremony3D.tsx:241–246` (laurel r 1.08 at y 3.05 → bottom 1.97); `182–190` (2.55 m ring at y 0.035) vs dais `221–222` | laurel floats 0.93 m above a crown at 1.04; ring is buried in the dais except the front arc; reads as a disconnected orange hoop | Laurel → `TorusGeometry(0.95,0.05,8,48)` at `(0.1,2.25,−0.6)`; or lift ring onto the dais (`ring.position.set(0,0.345,0.4); ring.scale.setScalar(0.57)`, inner likewise) |
| AR-07 | Medium | `DomusCeremony3D.tsx:311–313` (cyl 1.75 m, centre (−0.72,1.45,0.82), rot.z −0.5, rot.x 0.2) | rod runs from ≈(−1.14,0.68) to ≈(−0.30,2.22): tip 1.55 m short of the target at x 1.25, over empty stool | Length 3.0 at `(−0.10,1.45,0.82)`, rot.z −1.05 → butt ≈(−1.40,0.72) in the sovereign's hand, tip ≈(1.20,2.18) over her |
| AR-08 | Medium | `EugenicsExperiment3D.tsx:22,446,448` (subjectKind only; tunic colours), `App.tsx:3585–3605` (no gender / madchen flag passed); eyes `0.06×0.018×0.035` at z 0.64/0.76 | an enrolled Mädchen heir reaching the theatre is a generic hair-coloured block mannequin; eyes ≈5 px | Out of scope here; log as follow-up (pass `madchen` flag + circlet), after W2-CAST-01 |
| AR-09 | Low | `docs/civic-art-direction.md:339` ("DomusCeremony3D (canvas 2D)"); `docs/civic-life-and-quarter.md:291` | doc contradicts the WebGL renderer; already logged by Art Director A-06 | Do not duplicate; W2-INK-01 owns the doc fix |

## Wave-2 task

### W2-CAST-01 — Human-scale cast: feet on the stage, and the Mädchen in her own colours

**Goal.** Replace the implicit `1.28 × preset.scale` body size with declared metre heights for every ceremonial actor, put every rig on the visible stage, make the discipline rod physically reach its target, and make an enrolled Mädchen heir legible in 3D (ink coat, gold armour, crimson sash, braid, teal halo, "Mädchen" label). No new assets, no lighting change, no ink pass.

**Files (lead may edit).**
`src/components/scene3d/rigFactory.ts` · `src/components/DomusCeremony3D.tsx` · `src/components/ImperiumWorld3DView.tsx` (lines 5856–5864 only) · `src/game/scene3dAnimation.test.ts` (extend the existing rig test) · re-capture `docs/screenshots/domus-{office,dose,adultery,discipline}-live.png` by running `tests/e2e/domus-ceremonies.mjs` (no test-logic change expected).

**Value table (current → target).**

| Where | Now | Target |
|---|---|---|
| `rigFactory.ts` | no height constant; `s = clamp(scale, .25, 4)` | add `export const HUMANOID_RIG_HEIGHT = 1.28;` (comment: feet-to-crown per unit scale) |
| `DomusCeremony3D.tsx:194–211` `addRig` | no `scale` passed | `const CAST = { sovereign: 1.48, councillor: 1.42, citizen: 1.40 }` → pass `scale: CAST[archetype]` |
| `DomusCeremony3D.tsx:238–239` | both rigs `y = 0`; councillor x −2.5 | `root.position.y = 0.34` both; councillor x −2.2 |
| `DomusCeremony3D.tsx:350,356` | `root.position.y = −eased*0.32` / `−0.48` | delete both lines (keep `rotation.x` 0.32 / 0.34) |
| `DomusCeremony3D.tsx:310` | target `(1.25, 0.55)` inside stool | target `(1.15, 1.15)` |
| `DomusCeremony3D.tsx:311–313` | rod len 1.75 at (−0.72,1.45,0.82), rot.z −0.5 | len 3.0 at (−0.10,1.45,0.82), rot.z −1.05, rot.x 0.2 |
| `DomusCeremony3D.tsx:107–109` | FOV 45, cam `(0,4.8,12.4)`, look `(0,1.65,0.45)` | FOV 40, cam `(0,3.2,9.5)`, look `(0,1.45,0.55)` |
| `DomusCeremony3D.tsx:241–246` | laurel r 1.08, pos `(0.1,3.05,−0.25)` | r 0.95, tube 0.05, pos `(0.1,2.25,−0.6)` |
| `rigFactory.ts:1385–1394` | cloak `0xa8202c`, halo `0xff9442` | cloak `0x14161f`, halo `0x7ce0c9`, gold `0xf2c45a` kept; + `madchen_sash`, `madchen_braid` |
| `ImperiumWorld3DView.tsx:5856–5864` | scale 0.68; label `Heir · ${doctrineFocus}` | enrolled scale 0.86; label from `heirOverlayLabel(heir)` |

**Acceptance (testable).**
1. `rigFactory.ts` exports `HUMANOID_RIG_HEIGHT = 1.28`; unit test: `new THREE.Box3().setFromObject(buildArticulatedHumanoid({archetype:'citizen', scale:1}).root).max.y` = 1.28 ± 0.03.
2. Domus crown heights (Box3): sovereign 1.86–1.92 m, councillor and citizen 1.78–1.85 m; halo-included bbox ≤ 2.30 m above the rig root.
3. No rig ever has bbox `min.y < −0.02` relative to its standing surface: office sovereign and councillor both at `y = 0.34`; dose/adultery/discipline at `y = 0`; the render loop contains no `root.position.y = −…` for any rig (dose/discipline keep `rotation.x` 0.32/0.34 only).
4. Discipline target root at `(1.15, 0, 1.15)`: its bbox does not intersect the stool box (x −1.35…1.55, z −0.25…0.85) and stays clear of the sovereign at x −1.5. Rod: length 3.0, centre `(−0.10, 1.45, 0.82)`, rot.z −1.05, rot.x 0.2 → transformed endpoints within 0.25 m of `(−1.40, 0.72, 0.67)` and `(1.20, 2.18, 0.97)` (unit test by rotating the local `(0, ±1.5, 0)` vector).
5. Domus camera = `PerspectiveCamera(40, …, 0.1, 100)` at `(0, 3.2, 9.5)`, `lookAt(0, 1.45, 0.55)`; office capture: sovereign crown-to-feet 230–290 px, halo top y ≥ 300 px (below both HUD cards, whose bottoms are 247 / 186), lectern top 1.43 m remains on his chest (not above his head), all five ritual props still visible.
6. Mädchen rig (unit test, `madchenEnrolled: true`): `madchen_sash` and `madchen_braid` parts exist; cloak colour `0x14161f`; armour colour `0xf2c45a`; halo emissive `0x7ce0c9`; `weapon`/`halo` assertions still pass; world heir scale 0.86 → bbox height 1.10 ± 0.03 m.
7. World label: extract `heirOverlayLabel(heir)` and test three strings — enrolled → `Mädchen · Martial` (or `Mädchen · Elite · Martial` when graduated), ordinary → `Heir · Martial` unchanged. `ImperiumWorld3DView.tsx:5864` calls the helper.
8. Re-captured `domus-office-live.png` / `domus-dose-live.png` / `domus-discipline-live.png` (and adultery unchanged in framing): the actors read as adults, the dose target stands on the floor, the rod crosses above the kneeling target. No lighting, exposure or overlay values changed by this task (office core mean luma stays ≈17.8 ± 2).
9. `npm run lint`; `./node_modules/.bin/tsx --test src/game/scene3dAnimation.test.ts`; `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/domus-ceremonies.mjs` all pass, existing assertions untouched.

**Out of scope:** ink outlines / albedo / textures / vignette / CinematicOverlay removal / AD camera (W2-INK-01); any new GLB, uniform mesh or bespoke Mädchen model (W2-MADCHEN-01); eugenics subject wiring (AR-08, next wave); face geometry (both tasks can ship without it — it is lever #6); docs (A-06 is W2-INK-01's).

**Rollback:** single commit revert; the change touches only numbers, primitive names and one label helper — no save shape, no asset manifest, no engine logic.

**Runner-up / next:** if only a minimal patch is allowed, accept items 1–4 and 6–7 and leave the camera alone: 1.89 m actors at the current 87 px/m already give ≈165 px crowns (+55 %) and lift the underground feet; then revisit AR-05 faces in the same pass as W2-INK-01's ink outlines so the eyes do not land on an inkless mannequin.

## Confidence

- **High — the heights and the buried feet.** Two independent derivations agree: rig geometry sums to 1.28 s and pixel extents match `1.496 s × 87 px/m` minus the measured y-sinks to within a few percent; the phase-loop and dais line numbers are exact.
- **High — the luma reading and "more light is not the answer".** PIL statistics and point samples both show actors/props at 130–226 while walls sit at 9–19; the overlay's centre is transparent by construction.
- **High — the Mädchen colour/label mismatch.** Preset values (0xa8202c / 0xf2c45a / 0xff9442), label string and the three plates were read directly.
- **Medium — the projected "after" numbers.** 137 px/m and 245–260 px crowns are camera arithmetic; they assume the viewport stays 1440×900 and the rigs keep their current proportions.
- **Medium — the rod endpoints.** Computed by rotating the local axis (rot.z then rot.x); the ±0.25 m tolerance exists because the sovereign's hand position is visual, not rigged.
- **High — implementation risk is low.** Every change is a numeric literal, a primitive name or a returned string; the existing unit test (`scene3dAnimation.test.ts:664–691`) already builds both a plain and a Mädchen heir and is the natural home for the new assertions.

### What would change this verdict

- If a render after #1 + #3 at the *existing* camera shows the cast reading as adults and the coat/sash being legible, #2 (camera) becomes optional polish and should not be stacked on top of W2-INK-01's reframe.
- If the e2e pixel-diff baselines hard-code the old screenshot pixels, item 8 must be re-scoped to a baseline re-record — I did not audit those baselines.
- If `actorAnimation.ts` overwrites `root.position.y` after the phase loop, item 3 needs an additional guard; I read it only for the drop writes, not every write path.
- If the Art Director's W2-INK-01 lands first and changes the camera independently, re-derive #2 from the landed camera rather than layering two reframes.

- **Unverified:** no app, test, lint or e2e run (review only); no render was made, so the "after" pixel heights are unrendered estimates. The e2e captures' 1440×900 frame was assumed to equal the WebGL viewport (actor positions agree with that assumption to ~5 %). I did not inspect the Blender/GLB meshes, the exact `actorAnimation.ts` effect on `root.position.y`, or whether the laurel/ring change alters any e2e pixel-diff baseline. Neither `W2-CAST-01` nor the W2-INK-01 camera conflict has been confirmed with the Art Director or lead.
- Read-only footer: **Only file written is this report. No app/tests/other docs/git changes.** (PIL crops written to `/tmp/w13-art/` only, outside the repo.)
