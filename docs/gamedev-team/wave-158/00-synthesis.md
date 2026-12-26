# Wave 158 — Synthesis: the heavy blade — Time Is a Circle crosses the disorder band

*Lead-solo implementation wave. No seats were dispatched; read with `lead-report.md`.*

## Verdict

**PASS — W2-ZERSETZUNG-157-01 closed.** A new AppDriver proof `tests/e2e/zersetzung-time-circle-proof.mjs` (305 lines) spends the heavy technique in the real Polity Domus: two Time Is a Circle clicks (85 DA each) read 1/2 → 2/2, drive the heir's psyche 100 → 68 → 36 and write the disorder **Paranoid delusions** into the second record's summary. 313/313 tests, parity OK, tsc 0, fleet 3/3 (fleet 85 files / 69 focused); no engine change.

## What landed

### The proof — `tests/e2e/zersetzung-time-circle-proof.mjs` (305 lines, new)

- Same fresh-Speculator seed as Wave 157 (heir Octavius Vex, psyche 100, affinity 40, mood Harmonious, empty `zersetzungRecords`, dinarii 1000, shadow 10) at cycle 1.
- Polity → Domus & Lineage → House & Heirs → heir Zersetzung summary → `Strikes this cycle: 0/2 — 2 left this cycle.` + the Speculator edge line.
- **One Time Is a Circle click** (85 DA): count `1/2 — 1 left this cycle.`, record `time_is_a_circle` / `Time Is a Circle`, summary `Time Is a Circle against your kin Octavius Vex (psyche 100→68). The Speculator's Commission adds +2 psyche.`; psyche 68 (30 base + 2), disorder **null** (still above the Paranoia band at ≤60), affinity 40 → 20, mood Rebellious, dinarii 1000 → 915, shadow 10 → 13. Deed cinematic skipped.
- **Second click**: count `2/2 — the next strike is refused until the next cycle.`, records 2, summary `Time Is a Circle against your kin Octavius Vex (psyche 68→36, Paranoid delusions). The Speculator's Commission adds +2 psyche.`, psyche 36, **disorder 'Paranoid delusions'**, affinity 0, dinarii 830, shadow 16.
- Screenshots (1440×900): `docs/screenshots/wave-158-heir-time-circle-zero.png` (514,804 B), `…-one.png` (514,434 B), `…-two.png` (515,326 B) — load toast dismissed before the zero shot.
- Run: EXIT 0 at 21.2 s (boot 15.6 s), `/tmp/wave158-proof1.log` → `WAVE158_ZERSETZUNG_TIME_IS_A_CIRCLE_PROOF_OK`.
- Registration: `tests/e2e/fleet-manifest.json` gains `{file: zersetzung-time-circle-proof.mjs, kind: focused, group: civic-domus-dark-verbs}`; counts total 84 → 85, focused 68 → 69; `tests/e2e/README.md` inventory, heading, group count + list updated; fleet manifest test 3/3.
- No `src/` change; no unit-test file changed.

## Limits

- Only three of eleven office techniques are now browser-proved (Simple Sabotage, Intimidation, Time Is a Circle); eight remain.
- The proof asserts the disorder in the autosaved heir object and the record summary; it does not check whether a Polity screen renders the disorder text (only Asylum and the 3D stage do), nor the Zersetzung Ledger.
- The proof starts at 0/2 with psyche 100 and stops at 2/2; it does not click once more to read the refusal toast here (that is proven on Simple Sabotage in Wave 152).
- No pixel diff; the screenshot and asserted text are the witness.
- 3D-stage chips (W2-HARNESS-123-01) unchanged.

## Evidence inspected

- `/tmp/wave158-proof1.log`: boot 15.6; seeded 16.6 (dinarii 1000, shadow 10); zero count 17.9; screenshot 18.3; 1/2 18.3; after one 19.1 (psyche 68, disorder null, affinity 20, dinarii 915, shadow 13); screenshot 19.8; 2/2 19.8; after two 20.5 (psyche 36, disorder 'Paranoid delusions', affinity 0, dinarii 830, shadow 16); screenshot 21.2; marker 21.2.
- `npm test` 313/313; `npm run lint` 0; parity files=313 raw=32191 lexical=32191, PARITY OK; fleet manifest 3/3.
- Anchors: `src/game/propagandaEngine.ts:128` Time Is a Circle 85 DA, `:137` psyche hit 30, `:187–197` +2 Speculator, `:325–330` `psycheDisorder` (68 → null, 36 → Paranoid delusions), `:602` heir summary; `PolityView.tsx:5195–5205` technique buttons.

## Unverified

- The remaining eight techniques; the Paranoid delusions text on a Polity screen / the Overview Zersetzung Ledger; the refusal toast for this technique; 3D-stage chips (W2-HARNESS-123-01).

## Wave-2 task

**W2-ZERSETZUNG-158-01 — Browser-prove the Paranoid delusions summary reaches the Overview Zersetzung Ledger: after the second Time Is a Circle, the ledger shows both records and the disorder text.**

## Confidence

**High** for Time Is a Circle's count, cost, psyche, disorder and summary (real clicks, autosaved record, exact numbers, three screenshots); **Medium** for the other eight techniques.
