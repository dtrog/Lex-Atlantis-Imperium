# Wave 116 — Lane D: the thread (W2-UMBRA-THREAD-115-06)

Date: 2026-12-25. Lane owner: lane-d-thread. Scope: the Jungen visual identity — palette, thread glyph, meters, shadow palette, Zersetzung overlay, world dais seal.

## Verdict

PASS at the source and unit-test gate. The Jungen surfaces now read from one shadow-violet palette (`src/game/jungenPalette.ts`), the closed eye + needle + knot glyph (`src/components/ThreadGlyph.tsx`) is rendered in the Concilium panel header, on the darkness meter threshold marker, on the mission-board header and in the Zersetzung overlay corner, and the world dais octahedron is replaced by a canvas-painted thread sprite in the same ink/teal. The banned lilac, holo-violet and amber tokens are gone from every Jungen branch; the Mädchen branch of `SchoolStrikePanel.tsx` is unchanged. `npx tsc --noEmit` exits 0 and the full `npm test` is green at 283/283. The only open acceptance item is live-browser pixel proof, left as the Wave-2 task below and listed under Confidence as unverified.

## What shipped

### Palette module and banned-colour guard — `src/game/jungenPalette.ts`

- `JUNGEN_PALETTE` (:14) exposes the doctrine tokens: shadowViolet `#4a2c5e`, threadViolet `#5c3a72`, threadTeal `#22ccb8`, basalt `#10121d`, ink `#1e1d26`, plus soot `#04060b`, speaker `#ffcf78`, psychiatristCyan `#3ee8d2`, brassAlly `#d4a44a`. `JUNGEN_CORE_TOKENS` (:38) is the five-token gate list.
- `JUNGEN_HOLO_VIOLET = '#c792e8'` (:47) and `JUNGEN_BANNED_COLOURS` (:54) hold 13 banned hexes: the holo violet and nearby lilacs (`#b58ad9`, `#b778d6`, `#7b4fa6`, `#6e487d`), the old panel lilacs (`#e6c7f5`, `#5c3148`, `#6c4262`, `#241627`, `#261e23`) and the amber/coral meter colours (`#f08e8e`, `#c9a85a`, `#e6b58c`).
- `isJungenBannedColour` (:112) normalises `#rrggbb`, `0xrrggbb`, `#rgb`, `rgb()`/`rgba()` before matching; `assertJungenColour` (:122) throws naming the label and value; `findBannedJungenColours(source)` (:134) extracts every colour literal from a source slice and returns the unique banned `#rrggbb` values in document order.
- Tier → colour comes from `JUNGEN_SHADOW_TIERS` in `src/game/jungenStory.ts` (imported, never edited): `JUNGEN_SHADOW_TIER_COLOURS` (:161) / `jungenTierColour` (:168) / `jungenDarknessColour` (:173). Dye map: Shadowless → `#5c3a72`, Cunning → `#4a2c5e`, Dark → `#1e1d26`, Umbrae → `#10121d`, Seized → `#22ccb8`. `JUNGEN_DARKNESS_GRADIENT` (:178) is the exact CSS `linear-gradient(90deg,#4a2c5e,#10121d)`.
- The 85 seizure threshold is imported from `src/game/jungenEngine.ts:43` (`JUNGEN_SHADOW_SEIZURE_THRESHOLD`), not exported by `jungenStory.ts`; the test imports it from the engine module. Neither `jungenStory.ts` nor `actaDiurna.ts` was written by this lane.

### ThreadGlyph — `src/components/ThreadGlyph.tsx`

- Pure inline SVG (no defs, ids, filters or external assets, so multiple glyphs can coexist): `THREAD_GLYPH_VIEWBOX = '0 0 96 40'` (:10), `THREAD_GLYPH_PATHS` (:16) holds six paths — closed eye, three lashes, thread curve, needle triangle, needle eye, overhand cyan knot. Strokes: thread 1.8, needle 1.5, knot 2.2 (:26); `THREAD_GLYPH_KNOT_COLOR = '#22ccb8'` (:29).
- `ThreadGlyph` (:43) defaults to height 20 (width = height × 96/40), `data-thread-glyph="thread"` (:60), `threadColor` default `currentColor` and `knotColor` default cyan. With `title` it gets `role="img"` + `aria-label` + `<title>`; otherwise `aria-hidden="true"`. Props: `{ height?, title?, className?, threadColor?, knotColor? }` (:31).
- `drawThreadGlyph(ctx, width, height, ink?)` (:103) is the canvas twin used by the world dais: saves/clears/scales, strokes the same `Path2D` paths with round caps, thread default `#5c3a72` and knot default cyan, restores.
- Visual check: rendered by headless Chrome from standalone preview HTML at 960/480/120/72/54 px widths; the eye, cyan knot and needle-with-eye read clearly down to ~18–22 px height. Preview artefacts were in `/tmp` only and are not deliverables.

### JungenOperationsPanel — `src/components/JungenOperationsPanel.tsx` (palette pass on top of Lane B)

- Removed local `darknessColour` (amber/coral). `JungenCard` now derives `tier = jungenShadowTier(darkness)` and `tierColour = jungenTierColour(tier.id)` (:251) and shows a tier chip `jungen-darkness-tier-${id}` with swatch and label (:287).
- Meter (`jungen-darkness-bar-${id}`, role meter, :308) is `bg-[#1e1d26]` with existing aria values plus `aria-valuetext` carrying the tier label; fill `jungen-darkness-fill-${id}` (:318–320) is `JUNGEN_DARKNESS_GRADIENT` at width %; a 1 px cyan sliver `jungen-darkness-sliver-${id}` (:324, `bg-[#22ccb8]`, `left: calc(percent% - 1px)`, only when darkness > 0) leads the edge; the threshold marker `jungen-darkness-threshold-${id}` (:332–337) is a `ThreadGlyph height={16}` at `left: 85%` in thread violet with cyan knot.
- The panel header renders `ThreadGlyph height={18}` beside the existing h3 (:489, :497). Whole panel re-coloured to `#10121d`/`#1e1d26` cards, `#5c3a72` borders, `#EAE1D0` headings/body accent, `#22ccb8` teal accents, `#ffcf78` speaker-only warning text, and brass `#d4a44a` only on the ally "add brother" action. All Lane B data-testids and copy are intact.

### SchoolStrikePanel — `src/components/SchoolStrikePanel.tsx` (palette pass + school-key fix)

- All Jungen branches use ternaries on `school === 'jungen'` (Jungen tokens at :147, :156, :163, :172, :202, :262, :270, :296, :314–315; title "The Shadow Palette · Atlantis Jungen" at :273). The eight Mädchen literal class strings were removed byte-for-byte in the palette test and the remainder contains zero banned literals, so the Mädchen branch is unchanged.
- Fixed a real reachability bug found while sweeping: `SCHOOL_METHODS` tags torture/zersetzung with `schools: 'junge'` while the panel prop is `school === 'jungen'`, so the filter `m.schools === school` rendered no Jungen strike buttons. `const methodSchool = school === 'jungen' ? 'junge' : 'madchen';` (:143) now feeds the filter (:186). Lane B's `jungenUi.test.ts` confirms the Jungen strike buttons render (8/8 green).

### Zersetzung3D — `src/components/Zersetzung3D.tsx`

- Imported `ThreadGlyph` (:15). One of the four shadow observers is now a Junge: `isJunge = i === 3` (:140) builds `buildArticulatedHumanoid({ archetype: 'councillor', cloakColor: 0x14131c, armorColor: 0x5c3a72, scale: 0.96, ... })` instead of a `shadow_agent`, and `rig.root.userData.observer` marks `jungen` vs `shadow_agent` (:156). No new model or GLB.
- 3D colour: ring material `0x5c3a72` with emissive `0x4a2c5e` (:196); hit burst and target hit colour `0x5c3a72` (:268, :277) — the old `0xb778d6` burst is gone.
- Overlay: ink `bg-[#10121d]/95` root (:344) with `ThreadGlyph height={22}` in the header (:347); speaker/target label `#ffcf78` (:354, :379), teal whisper-tail `border-l-2 border-l-[#22ccb8]` (:369), broken card `border-2 border-[#1e1d26]` plus a 1 px soot shadow and ink glow (:375), close button violet `#4a2c5e`/hover `#5c3a72`.

### World dais — `src/components/ImperiumWorld3DView.tsx`

- Imported `drawThreadGlyph` (:109). `JUNGEN_UMBRA_LABEL_COLOR` is now `'#22ccb8'` (:525) for the badge and subtitle; the pinned `addStaticLabel(jungenUmbraSlot, 'JUNGE UMBRA', JUNGEN_UMBRA_LABEL_COLOR, 2.14, JUNGEN_UMBRA_SUBTITLE, 0.5);` call is untouched.
- Dais materials: basalt `createSurfaceMat(0x10121d, 0.9, 0.06)` (:6627); thread `MeshBasicMaterial({ color: 0x5c3a72 })` (:6628); inlay dark `createSurfaceMat(0x4a2c5e, 0.82, 0.08)` (:6629).
- Replaced the octahedron (`OctahedronGeometry(0.03, 0)` and the `0x7b4fa6` lilac) with a 384×160 canvas painted by `drawThreadGlyph(ctx, 384, 160, { thread: '#5c3a72', knot: '#22ccb8' })` (:6663–6668), a `CanvasTexture` (SRGB, LinearFilter, :6670–6672), a transparent `SpriteMaterial` with `depthWrite: false` (:6673) and a `Sprite` named `jungen_thread_sigil` at (0.32, 0.36, −0.26) scaled (0.24, 0.10, 1) (:6678–6682), registered in `staticTextures` / `staticSpriteMats` for disposal (:6683–6684). No geometry rewrite, footprint unchanged (0.84 × 0.7).

### Mission board — `src/components/JungenMissionBoardPanel.tsx`

- Lane B's new Mission Board panel rendered inside the Jungen section still carried `#5C3148`, `#E6B58C` and gold/sage accents; swept palette-only, with the owner's explicit agreement: violet borders, ink cards, `#22ccb8` teal labels, `#ffcf78` warning text, violet primary buttons. Header now shows `ThreadGlyph height={18}` (:329, import :27). All data-testids and copy unchanged.

## Verified

- `npx tsc --noEmit` → exit 0, final tree (no output).
- `./node_modules/.bin/tsx --test src/game/jungenPalette.test.ts` → `✔ jungenPalette.test.ts — 13 cases`, 1 file pass, 0 fail.
- Focused Jungen/adjacent run (12 test files): jungenBoardUi 16, jungenCareer 10, jungenEngine 11, jungenMissionBoard 15, jungenOperations 12, jungenPalette 13, jungenStage 4, jungenStory 11, jungenUi 8, progressionGuide 10, propagandaEngine 24, propagandaFeedback 2 → 12 pass, 0 fail, exit 0. `jungenStage.test.ts` (world dais pins) and `propagandaEngine.test.ts` (Zersetzung pins) pass after the edits.
- `npm test` → `ℹ tests 283`, `ℹ pass 283`, `ℹ fail 0`, exit 0, ~15.0 s. 283 = baseline 280 + three Lane B/D test files (`jungenPalette.test.ts`, `jungenBoardUi.test.ts`, `jungenUi.test.ts`).
- Earlier full run showed 281/283 with only two unrelated asset-manifest failures (`assetProvenance.test.ts`, `livingAtmosphere.test.ts`; a `dsh-image-gen/image-9f973c45.jpg` pointer vs `.dsh-image-gen` on disk). Another lane updated `docs/art/living-atmosphere-manifest.json` (~09:50) and the rerun is fully green. Lane D did not touch those files.
- `npm run --silent test:parity` → PARITY FAILED, expected until the lead refreshes the lead-owned `scripts/test-parity-manifest.json`: `files=280 … extraFiles=3 problems=1`; unregistered files `src/game/jungenBoardUi.test.ts`, `src/game/jungenPalette.test.ts`, `src/game/jungenUi.test.ts`; `src/game/progressionGuide.test.ts` assertions 155 vs baseline 133 and CASES 10 vs 9. I did not edit the manifest.
- Glyph preview: standalone HTML rendered with headless Chrome (960–54 px widths); no app screenshot, see Confidence.
- `npm run --silent wave:check -- --wave 116 --implementation` → `lane-d-thread.md (109 lines)` is `ok`; `unit: PASS · files=283 tests=283 plan=283 pass=283 fail=0`; wave overall still FAIL only on the lead-owned parity manifest and the not-yet-merged `00-synthesis.md`.

## Findings

| ID | Severity | Finding | Evidence |
| --- | --- | --- | --- |
| F1 | fixed | Jungen strike buttons never rendered: `SCHOOL_METHODS` says `junge`, the panel prop says `jungen`, filter `m.schools === school` matched nothing. | `src/components/SchoolStrikePanel.tsx:143,186`; `jungenUi.test.ts` 8/8 green (lane-b-ui confirmed). |
| F2 | fixed | Banned lilac/holo/amber tokens and the octahedron lilac were spread across 5 Jungen surfaces; now zero banned literals remain on them. | `jungenPalette.test.ts` cases 9–13: `findBannedJungenColours` empty for JOP, mission board, Zersetzung; empty for SchoolStrike after stripping the 8 preserved Mädchen literals; dais slice clean. |
| F3 | residual | No live-browser pixel proof: `tests/e2e/jungen-umbra-look.mjs` was scoped from the art-director acceptance but time-boxed out, so the 0-px-holo-violet sampling and the ≥95% violet-hue bar measurement have not run. | `tests/e2e/README.md`; wave-115 art-director acceptance item 5; see Wave-2 task. |
| F4 | info | `JUNGEN_SHADOW_SEIZURE_THRESHOLD` is exported by `jungenEngine.ts`, not `jungenStory.ts`; no constant was duplicated. | `src/game/jungenEngine.ts:43`; `jungenPalette.test.ts` import. |
| F5 | info | The world dais thread sprite is a canvas texture on a plane sprite (light-touch replacement), not mesh geometry; its on-screen size is 0.24 × 0.10 world units. Legibility at the label distance is unproven in the running view. | `src/components/ImperiumWorld3DView.tsx:6663–6684`. |

## Files changed

New:
- `src/game/jungenPalette.ts` (178 lines) — palette constants, banned guard, tier dye helper, gradient.
- `src/game/jungenPalette.test.ts` (355 lines, 13 consolidated CASES) — palette/guard/tier tests, ThreadGlyph SSR + canvas-painter tests (stubbed `Path2D`), and source-palette gates on JOP, mission board, SchoolStrike, Zersetzung and the world dais.
- `src/components/ThreadGlyph.tsx` (128 lines) — SVG glyph component and canvas painter.

Modified (palette-only where shared with Lane B):
- `src/components/JungenOperationsPanel.tsx` (574 lines) — tier chip, gradient meter, cyan sliver, thread marker, header glyph, palette sweep.
- `src/components/SchoolStrikePanel.tsx` (321 lines) — Jungen palette ternaries plus the `methodSchool` key fix (`SCHOOL_METHODS` untouched).
- `src/components/Zersetzung3D.tsx` (401 lines) — ring/burst/hit colours, overlay palette, glyph, one of four observers is a Junge.
- `src/components/ImperiumWorld3DView.tsx` — label colour, dais materials, octahedron → thread canvas Sprite.
- `src/components/JungenMissionBoardPanel.tsx` (367 lines) — palette sweep + header glyph (file authored by Lane B, sweep agreed with lane-b-ui).
- `docs/gamedev-team/wave-116/lane-d-thread.md` — this report.

Explicitly untouched: `src/game/jungenStory.ts`, `src/game/actaDiurna.ts`, `src/game/jungenEngine.ts`, `SCHOOL_METHODS`, the Mädchen branch strings, `scripts/test-parity-manifest.json`. No git commit was run by Lane D.

## Wave-2 task

**W2-UMBRA-LOOK-116-01 — prove the thread in a live browser: seed one graduated Junge, capture the Concilium panel at darkness 20 and 90 plus the Zersetzung overlay into docs/screenshots/jungen-umbra-look-live.png, and pixel-sample it for zero holo-violet, violet bar hue and the cyan sliver.**

Goal: close wave-115 art-director acceptance item 5, the one requirement unit tests cannot prove — that the live rendered Jungen surfaces hold the doctrine palette. Write `tests/e2e/jungen-umbra-look.mjs` using `AppDriver` (`tests/e2e/app-driver.mjs`) and the Save-dialog localStorage seed pattern from `tests/e2e/asylum-discharge.mjs`: seed a campaign with one graduated Junge, load it, capture the Concilium panel at darkness 20 and 90 (plus the meter threshold marker) and the Zersetzung overlay open, compose to `docs/screenshots/jungen-umbra-look-live.png`, register the proof in `tests/e2e/fleet-manifest.json`, and add it to the E2E README counts. Optionally add a camera capture of the world dais thread sprite and its teal label.

Acceptance: 0 sampled pixels within ΔRGB ≤ 20 of `#c792e8`; ≥95% of bar-fill pixels have violet hue in 0.70–0.88; a cyan `#22ccb8` sliver is present at the fill edge; no forbidden Tailwind hex classes in the DOM (the existing `findBannedJungenColours` helper reuses the gate); the glyph is visible in the panel and overlay; the proof runs standalone via `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/jungen-umbra-look.mjs`. Out of scope: geometry rewrite, GLB re-material, new dialogue or rules; runner-up `W2-UMBRA-POST-115-06` (3D shadow post) stays parked.

## Confidence

High for the static gate: typecheck exit 0, 283/283 tests, source-level palette gates over every touched Jungen surface, and the Jungen strike-button regression confirmed by Lane B's UI tests. Medium for the visual read: the SVG glyph was inspected in headless-Chrome previews only and the dais sprite, Zersetzung 3D scene and meters have not been seen in the running app. Not run: parity refresh (lead-owned) and any browser pixel proof.

Unverified:
- No browser E2E (`tests/e2e/jungen-umbra-look.mjs` not authored) → no screenshot at `docs/screenshots/jungen-umbra-look-live.png` and no pixel sampling.
- No live 3D view of the world dais thread sprite: canvas `Path2D` availability, alpha blending, scale (0.24 × 0.10) and legibility at orbit distance are source/typecheck-only. The `staticTextures`/`staticSpriteMats` disposal path was not exercised in a browser.
- No live view of the Zersetzung 3D ring/burst/hit colours or the councillor-based Junge observer (it is a reuse of `buildArticulatedHumanoid`, not a new silhouette asset).
- No contrast-ratio measurement of the new text tokens (`#EAE1D0` on `#10121d`, `#22ccb8` on `#10121d`).
- `scripts/test-parity-manifest.json` is stale for the three new test files and Lane B's changed `progressionGuide.test.ts`; `npm run --silent test:parity` still fails until the lead refreshes it (outside Lane D ownership).

No app/tests/git changes were made after the final verification run other than this report; Lane D ran no git commit.