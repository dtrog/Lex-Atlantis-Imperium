# Wave 158 — Lead-solo implementation report

*Read with `00-synthesis.md` in this directory. No seats were dispatched; lead solo only.*

## Verdict

**PASS — W2-ZERSETZUNG-157-01 closed.** New AppDriver proof `tests/e2e/zersetzung-time-circle-proof.mjs` (305 lines) proves the heavy technique: two Time Is a Circle clicks (85 DA each) read 1/2 → 2/2, take psyche 100 → 68 → 36 and write `Paranoid delusions` into the second summary. 313/313 tests; tsc 0; parity OK; fleet 3/3 (fleet 85 files / 69 focused); no source change.

## What landed

- `tests/e2e/zersetzung-time-circle-proof.mjs` (305 lines, new): fresh Speculator seed → Polity → Domus & Lineage → House & Heirs → heir Zersetzung details → 0/2 + edge → Time Is a Circle click → 1/2, record `time_is_a_circle` / `Time Is a Circle`, summary `… (psyche 100→68) …`, psyche 68, disorder null, affinity 20, dinarii 915, shadow 13 → deed skipped → screenshot → second click → 2/2, summary `… (psyche 68→36, Paranoid delusions) …`, psyche 36, disorder 'Paranoid delusions', affinity 0, dinarii 830, shadow 16, records 2 → screenshot → `WAVE158_ZERSETZUNG_TIME_IS_A_CIRCLE_PROOF_OK`.
- `docs/screenshots/wave-158-heir-time-circle-zero.png` (514,804 B), `…-one.png` (514,434 B), `…-two.png` (515,326 B) — 1440×900, toast-free.
- `tests/e2e/fleet-manifest.json` + `tests/e2e/README.md`: focused entry in group `civic-domus-dark-verbs`; counts 85 files / 69 focused; fleet manifest test 3/3.
- Run: EXIT 0 at 21.2 s (boot 15.6 s), `/tmp/wave158-proof1.log`.

## Evidence inspected

- `/tmp/wave158-proof1.log`: zero count 17.9, screenshot 18.3, 1/2 18.3, after one 19.1, screenshot 19.8, 2/2 19.8, after two 20.5, screenshot 21.2, marker 21.2.
- `npm test` 313/313; `npm run lint` 0; parity files=313 raw=32191; fleet manifest 3/3.
- Anchors: `propagandaEngine.ts:137` Time Is a Circle psyche hit 30, `:128` cost 85 DA, `:187–197` +2 Speculator, `:325–330` `psycheDisorder`, `:602` heir summary; `PolityView.tsx:5195–5205` technique buttons.

## Unverified

- The remaining eight techniques; the disorder text on a Polity screen / Overview Zersetzung Ledger; the refusal toast for this technique; the 3D-stage chips (W2-HARNESS-123-01).

## Wave-2 task

**W2-ZERSETZUNG-158-01 — Browser-prove the Paranoid delusions summary reaches the Overview Zersetzung Ledger: after the second Time Is a Circle, the ledger shows both records and the disorder text.**

## Confidence

**High** on Time Is a Circle (real clicks, autosave, exact numbers, three screenshots); **Medium** for the other eight techniques.
