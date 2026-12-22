# Wave 20 — W2-TEXFIT-01: one sheet, one face

## Verdict

Pass. The Wave 18 surface-fit pass fixes the asylum rim, the Palatium plinth, the Chancery velvet, the Mädchen repeat and the manifest. Four regenerated screenshots were checked.

## Evidence inspected

- `src/components/ImperiumWorld3DView.tsx` — asylum cylinder material array `[rim, mosaicMat, rim]`; plinth clone (`repeat 2 × 1.63`, six-material box array) while steps keep porphyry; velvet emissive `0xd8ccff` at intensity `2.0`.
- `src/components/world3d/worldTexturesWave18.ts` — Mädchen repeat `[1, 1]`; Chancery face size corrected to `[3.4, 2.5]`; palace note that the throne camera sees the plinth, not the steps below frame.
- `src/game/worldTexturePass.test.ts` — new Wave 20 fit pin; Wave 6 manifest tests still frozen.
- `tests/e2e/texture-pass.mjs` and the four `docs/screenshots/texture-pass-*-live.png` captures.

## Findings

| ID | Sev | Evidence | Impact | Fix |
| :--- | :---: | :--- | :--- | :--- |
| TF-01 | P1 (fixed) | the eye-mandala texture wrapped the asylum cylinder's rim and side | The strongest floor read smeared into a striped band | A flat rim material is used for the side and bottom; mosaic only on the cap |
| TF-02 | P1 (fixed) | the Palatium plinth and steps reused a single stretched repeat | The eagle/laurel inlay read as a vertical smear | Plinth gets a cloned repeat `(2, 1.63)` and a dedicated material; steps stay porphyry |
| TF-03 | P2 (fixed) | Chancery velvet mean luma 26.8, median 29.2 | The curtain detail was nearly black | Emissive lift to `0xd8ccff` × 2.0; measured range in the art notes |
| TF-04 | P2 (fixed) | Mädchen floor repeat `[1, 1]` was not set; the seam sat at u 0.769 | Visible seam across the yard | Repeat set to 1 × 1 and the motif centred; manifest chancery face corrected |

## Wave-2 task

### W2-TEXFIT-01 — fit the four Wave 18 sheets to their real surfaces

- **Goal:** every Wave 18 surface maps one sheet to its intended face with correct repeat, rim handling, plinth material and readable velvet; manifest matches the world code.
- **Files:** `src/components/ImperiumWorld3DView.tsx`, `src/components/world3d/worldTexturesWave18.ts`, `src/game/worldTexturePass.test.ts`, `tests/e2e/texture-pass.mjs`.
- **Acceptance:** world texture tests pass; lint clean; `texture-pass.mjs` shows four `-texture-loaded="1"` markers and regenerated screenshots.
- **Status:** complete in this wave.

## Confidence

High. Verified by unit/source pins and a real four-landmark browser run; the palace plinth is the only inlay the throne camera sees.
