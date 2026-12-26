# Wave 130 — Synthesis: the archive catches up with the redrawn Jungen plates

*Lead-solo maintenance wave, 2026-12-25. No seats were dispatched: the lead owns every file changed in this wave. It closes the three red doc/art suites left by the user's in-flight manual edits at the end of Wave 129 — plates re-saved as PNG while the registry, catalogue, gallery, manual link and thumbnails still named `.jpg` — and then the second redraw that landed at 16:23: six `.jpg` plates replaced by much smaller files.*

## Verdict

**PASS — the archive names the redrawn plates and the doc/art suites are green again.** `npm test` → 301 files / 301 pass / 0 fail; parity OK; `npx tsc --noEmit` exit 0; gate exit 0.

## What landed

### The PNG re-point — registry, catalogue, gallery, manual

- `src/game/data.ts:99–100` — `ASSET_PATHS.loreAtlantisJungenConcilium` and `ASSET_PATHS.loreAtlantisJungenDarknessMeter` now point at `lore_atlantis_jungen_concilium.png` / `lore_atlantis_jungen_darkness_meter.png` (the user's `.png` files replaced the deleted `.jpg` twins).
- `src/game/artworkCatalog.ts:491,502` — the two plate `thumb` paths now name the `.png` thumbnails.
- `docs/dev/artwork-gallery.md:158–162` — both plate image links and the `filename` in their captions are `.png`; the descriptive text is unchanged.
- `doctrine/jungen-manual.md:7` — the Concilium image link is `.png`; this was the last missing reference in `docs.test`.
- New `src/assets/images/thumbs/lore_atlantis_jungen_concilium.png` (560×312, 371,577 B) and `..._darkness_meter.png` (320×178, 86,214 B) made with PIL; the two old `.jpg` thumbnails removed. Images 113, thumbs 113.

### Thumbnails and the two traps in the generator — `scripts/generate-artwork-thumbnails.sh`

- The loop walked `*.jpg` only (PNG plates skipped). It now walks `*.jpg *.jpeg *.png *.webp`, keeps PNG as PNG.
- At 16:23 the user replaced six plates with smaller files — four portraits at 269×360 (`acta_poster` 43,548 B, `cell` 35,735 B, `mission_board` 44,572 B, `street_whisper` 36,256 B) and two at 645×360 (`umbra_dais` 66,764 B, `zersetzung` 94,080 B) — and rewrote `doctrine/atlantis-jungen.md` (9,906 B, six image refs). `docs.test` stayed green; `artworkCatalog.test` failed: `thumbnail for loreAtlantisJungenMissionBoard should be lighter than the full plate` — the old thumbs were heavier than the new, smaller fulls.
- Running the generator exposed the second trap: `sips -Z 560` **upscales** a plate smaller than 560 (269×360 → 418×560; 320×178 → 560×311) and the thumbnail becomes heavier than its plate. The script now reads `pixelWidth` / `pixelHeight` with `sips -g`; only plates above 560 get `sips -Z 560`; small jpgs are recompressed at `formatOptions 62`; small PNGs go through PIL `optimize=True` (320×178 → 86,214 B).
- After the fix every one of the 113 thumbnails is lighter than its full plate and above 2,000 B. Examples: acta_poster 37,077; cell 30,552; mission_board 38,083; street_whisper 31,204 (269×360); umbra_dais 31,543; zersetzung 47,556 (560×312).

### Tests — extension-aware, not loosened

- `src/game/artworkCatalog.test.ts:36` case name → `every catalogued plate maps to a real non-empty image in src/assets/images`; :37 and :103 count `/\\.(jpe?g|png|webp)$/i` instead of `.jpg`, still 113. Parity manifest re-bound to the new case name.
- No assertion was weakened: still exactly 113 plates and 113 thumbnails, one per plate, non-empty, thumbnail lighter than the full file.

## Limits

- The new plates are small: the darkness meter is 320×178 (98,473 B), four portraits are 269×360, two are 645×360, against the 1376×768 standard. Their thumbnails are near the full size by necessity. Art resolution not fixed here.
- The picture content of the redrawn plates was not reviewed aesthetically this wave — only its archive wiring.
- No browser or visual re-check; no engine/UI code changed.
- The user's text was left as written (`doctrine/atlantis-jungen.md:13` alt text reads `image alt ><` before the 16:23 rewrite).

## Evidence inspected

- Before: `docs.test.ts` 16, `artwork.test.ts` 3, `artworkCatalog.test.ts` 7 red (298/301 files). After the PNG re-point: all three pass; `npx tsc --noEmit` exit 0; `npm test` 301/301.
- After the 16:23 redraw the full gate went exit 1 — unit 300/301, failing `artworkCatalog.test.ts — 7 cases` (`thumbnail for loreAtlantisJungenMissionBoard should be lighter than the full plate`), parity OK.
- After the generator fix: the three suites pass (artwork 3, artworkCatalog 7, docs 16); all 113 thumbnails satisfy 2,000 < thumb < full; `npm test` → 301 files / 301 pass / 0 fail; `npx tsc --noEmit` → exit 0.
- `/tmp/refresh-parity.mjs` → `CHANGED NAMES/RANGE: src/game/artworkCatalog.test.ts old 7 new 7 idx 1`; `WROTE 301 files; cases 3236 raw 31492 lexical 31492`; `node scripts/test-parity.mjs` → files=301 raw=31492/31492 lexical=31492/31492 nameChecks=3236 caseRows=3236 boundRows=3236 runnableRows=3236 runners=301 missingFiles=0 extraFiles=0 problems=0 → PARITY OK.
- Gate: `node scripts/gamedev-wave.mjs --wave 130 --implementation --require-synthesis --json` → **exit 0**, reports [lead-report.md 35], issues [], warnings [], unit files 301 / pass 301 / fail 0, parity true.

## Unverified

- No browser run and no visual check of the new plates in the gallery: the evidence is the archive tests plus the file sizes. The CDP 1006 wall (W2-HARNESS-123-01) still stands.

## Wave-2 task

**W2-ART-130-01 — Blow the 320×178 darkness-meter plate up to the 1376×768 gallery size and re-render the redrawn concilium, asylum, psychiatrist and two-schools plates onto the same ink palette and 560 px thumbnail contract.**

## Confidence

**High** on the archive wiring and the green suites (the three failing suites pass, the 113/113 counts hold, parity re-bound to one renamed case). **High** that no assertion was loosened. **Medium** on the visual quality of the redrawn plates — not reviewed this wave.
