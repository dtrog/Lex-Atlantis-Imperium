# Wave 140 — Synthesis: the bronze face in a real canvas, the live digest by AppDriver

Lead-solo implementation wave, 2026-12-25 (goal round 22). No seats were dispatched. It closes both halves of W2-ECON-139-01: the four-line bronze Acta face is painted by the real `paintActaFace` inside a headless Chrome canvas, and the Cycle Ledger Digest's heaviest-share note is driven through the live app's HUD advance-cycle button by a registered AppDriver proof.

## Verdict

**PASS** — the four-line face is a real `<canvas>` render of the extracted `paintActaFace` with the real `actaDiurnaInscription` lines ([docs/screenshots/wave-140-acta-face-four-lines.png](../../screenshots/wave-140-acta-face-four-lines.png)); the digest share note now has an AppDriver proof, `tests/e2e/jungen-ledger-digest-proof.mjs`, that ends `WAVE140_DIGEST_ADVANCE_PROOF_OK` in 13.6 s and saves [docs/screenshots/wave-140-live-digest-share.png](../../screenshots/wave-140-live-digest-share.png). No production source changed. `npm test` 310/310, parity 310 files / 3315 cases / 32018 raw=lexical, tsc 0, fleet manifest 3/3.

## What landed

### The bronze face in a real canvas (`docs/screenshots/wave-140-acta-face-four-lines.png`, 377,965 bytes, 1280×900)

A temporary generator (scripts/__wave140_face_witness.ts, 32 lines, removed at close) read `src/components/ImperiumWorld3DView.tsx`, sliced out the `ACTA_FACE_W`…`ACTA_FACE_FONT` const block (`:4287–4289`), `drawActaSpacedText` (`:4323–4342`) and `paintActaFace` (`:4344–4464`), compiled them with `esbuild.transformSync` and wrote a page with a 640×360 `<canvas>` shown at 1280×720. The lines came from the real `actaDiurnaInscription(state).lines` after a probe fixture enrolled two sons (heat 100 / 50) and called `settleJungenHeat`:

- `CYCLE 1 — “Trial of Spirit Summons Issued (§9999.9999)”`
- `HOSTILE WAR · 3 POWERS`
- `No dispatch waits upon the city's answer.`
- `HEAVIEST SHARE — Octavius heir_a: 60 DA charged of 60 DA`

Chrome 159 CLI (`--headless=new --disable-gpu --no-sandbox --window-size=1280,900 --screenshot=…`) rendered it in ~1.7 s. The image shows the ACTA DIURNA masthead, the three usual lines, the smaller line 4, the rule and `BY ORDER OF THE STATE CRIERS`. This is the first time the optional fourth line has been painted by the real painter, not only pinned in source.

### The live-app digest proof (`tests/e2e/jungen-ledger-digest-proof.mjs`, registered focused proof)

`CIVIC_E2E_BUILD=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/jungen-ledger-digest-proof.mjs` → exit 0, log `/tmp/wave140-live3.log` (timed):

- boot 8.9 s → Save dialog → seed two enrolled sons (Octavius Vex heat 100, Quintus Vex heat 50; cycle 1, dinarii 600) → Load Autosave 9.9 s
- click `[data-testid="hud-advance-cycle-btn"]`; no preflight → the digest dialog at 10.5 s
- asserts the exact notes: bill `70 DA of 70 DA heat; the street cools 20.`, Octavius `60 DA billed, 60 DA charged, cooled 10.`, Quintus `10 DA billed, 10 DA charged, cooled 10.`, and `The heaviest share of the shadow's bill: Octavius Vex — 60 DA charged of 60 DA billed.` after the per-son lines
- the auto-opened Imperial Briefing sits above the digest: click `Accept the Assignment` → the deed cinematic → wait `data-deed-skip="true"` → click its own `Skip the brand ›` button (`DeedCinematic3D.tsx:406–413`) → `Return to the Imperium` → `document.elementFromPoint` at the digest centre says the digest is on top (12.5 s)
- screenshot at 13.5 s → `afterCycle` from the autosave: cycle 2, ledger cycle 2, heat `{billed 70, charged 70, cooled 20}`, sons `[{heir_140_a: 60/60/10}, {heir_140_b: 10/10/10}]` → `WAVE140_DIGEST_ADVANCE_PROOF_OK` at 13.6 s

Two traps fixed on the way: (1) run 1 passed its assertions but the screenshot showed the Imperial Briefing on top because the briefing auto-opens when the cycle turns (`App.tsx:670`); (2) pressing Escape closed the digest instead of the deed — `CycleLedgerDigest.tsx:157`, `:243` also listen for Escape. The proof now clicks the deed's own button and asserts the digest is the top dialog before photographing it. Run 2 (Escape) failed; run 3 is the green one.

### Fleet registration

`tests/e2e/fleet-manifest.json`: one new focused entry (`group: civic-domus-dark-verbs`), counts total 78→79, focused 62→63. `tests/e2e/README.md`: inventory 79 / 63, heading `(63)`, the Civic group `(33)`, the file name in the group list and a run line. `node --test tests/e2e/fleet-manifest.test.mjs` → 3 pass.

## Limits

- The canvas witness is a standalone page calling the extracted real painter — not the live 3D view's `animate` re-etch loop (`:8839–8858`). The page does not load the Google Cinzel webfont (`index.html:13–15`), so glyph metrics came from the Georgia fallback; it is not a pixel-identity claim.
- The generator was a one-off screenshot walk and was removed at close (fleet README rule); the screenshot is referenced here.
- The digest proof photographs the digest before `Seal the Ledger` is clicked; the seal click and the post-seal state were not exercised. Accepting the briefing and skipping the deed cinematic are part of the flow, not asserted beyond the digest text/state.
- The proof relies on finishing inside the macOS Chrome BTM (~30 s) window (13.6 s here); the 3D-stage chip proof (W2-HARNESS-123-01) is still not retired — this run never clicks the 3D nav tab.
- No production source changed; no new unit test file, so the parity manifest is unchanged (310 files, 3315 cases, 32018 raw=lexical).

## Evidence inspected

- `src/components/ImperiumWorld3DView.tsx:4287–4289`, `:4323–4342`, `:4344–4464` (`paintActaFace`, line 4 block); `src/game/actaDiurna.ts` `actaDiurnaInscription`; `src/components/CycleLedgerDigest.tsx:157`, `:243`; `src/components/DeedCinematic3D.tsx:406–413`.
- `tests/e2e/jungen-ledger-digest-proof.mjs` (registered), `tests/e2e/fleet-manifest.json`, `tests/e2e/README.md`.
- `npx tsc --noEmit` → 0; `node scripts/test-parity.mjs` → PARITY OK (310 files / 3315 cases / 32018); `npm test` → 310 pass / 0 fail; fleet manifest 3 pass; proof log `/tmp/wave140-live3.log` ends WAVE140_DIGEST_ADVANCE_PROOF_OK.

## Unverified

- The in-app 3D view painting the four-line face (the animate re-etch) in a live run; the witness calls the same painter source in a standalone page.
- The Cinzel webfont metrics; the screenshot uses a serif fallback.
- Clicking `Seal the Ledger` and any state after the seal.
- The 3D-stage technique/gang/ghost chips (CDP 1006 wall, W2-HARNESS-123-01).

## Wave-2 task

**W2-ECON-140-01 — Click Seal the Ledger in the live digest and assert the closed state, then witness the Jungen ledger panel's named heaviest share and per-son rows in a second short AppDriver run.**

## Confidence

**High** on the live digest proof (real AppDriver, real click, top-hit assertion, screenshot) and the four-line canvas render. **Medium** on how far the canvas witness stands for the in-app painter (extracted source, no webfont, no animate loop).
