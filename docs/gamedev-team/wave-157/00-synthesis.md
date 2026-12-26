# Wave 157 — Synthesis: a second blade — Intimidation

*Lead-solo implementation wave. No seats were dispatched; read with `lead-report.md`.*

## Verdict

**PASS — W2-ZERSETZUNG-156-01 closed.** A new, lean AppDriver proof `tests/e2e/zersetzung-intimidation-proof.mjs` (303 lines) clicks a second office technique in the real Polity Domus: with the heir at 0/2, one Intimidation reads 1/2, psyche 100 → 88, dinarii 1000 → 950; a second reads 2/2, psyche 88 → 76, dinarii 900. The record names `Intimidation`, cost 50 DA, the +2 Speculator commission and the summary. 313/313 tests, parity OK, tsc 0, fleet 3/3 (fleet now 84 files / 68 focused); no engine change.

## What landed

### A new lean proof — `tests/e2e/zersetzung-intimidation-proof.mjs` (303 lines)

- Seeds a fresh Speculator (`unlockedOfficeIds` civis → legifer → speculator, `vetting.completed`), one heir Octavius Vex (psyche 100, affinity 40, mood Harmonious) and an empty `zersetzungRecords` ledger; dinarii 1000.
- Polity → Domus & Lineage → House & Heirs → the heir Zersetzung summary → count line `Strikes this cycle: 0/2 — 2 left this cycle.` + the Speculator edge line. (The load toast is dismissed before the screenshot; no toast in the three shots.)
- One click on the **Intimidation** button (not Simple Sabotage): count `1/2 — 1 left this cycle.`; autosaved records 1; summary `Intimidation against your kin Octavius Vex (psyche 100→88). The Speculator's Commission adds +2 psyche.`; psyche 88 (base 10 + 2), disorder null, affinity 20, mood Rebellious, dinarii 950, alignment.shadow 10 → 13. Deed cinematic skipped.
- Second click: count `2/2 — the next strike is refused until the next cycle.`; records 2; summary `… (psyche 88→76) …`; psyche 76, disorder null, affinity 0, dinarii 900, shadow 16.
- Screenshots (1440×900): `docs/screenshots/wave-157-heir-intimidation-zero.png` (514,771 B), `…-one.png` (514,625 B), `…-two.png` (515,308 B).
- Run: `CIVIC_E2E_BUILD=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/zersetzung-intimidation-proof.mjs` → EXIT 0 at 18.3 s (boot 13.3 s), `/tmp/wave157-proof2.log`; prints `WAVE157_ZERSETZUNG_INTIMIDATION_PROOF_OK`. A first run had passed at 19.9 s (boot 14.9 s) but kept the load toast in the screenshots; `dismissToast()` was added before the zero shot and the proof rerun.
- Registration: `tests/e2e/fleet-manifest.json` gains `{file: zersetzung-intimidation-proof.mjs, kind: focused, group: civic-domus-dark-verbs}`; counts total 83 → 84, focused 67 → 68; `tests/e2e/README.md` inventory, heading and group count + list updated; fleet manifest test 3/3.
- No `src/` change; no unit-test file changed.

## Limits

- Only two of eleven office techniques are now browser-proved (Simple Sabotage, Intimidation); nine remain.
- The Intimidation path only swaps the technique id; the other techniques' distinct hits and costs are unit-tested, not browser-proved.
- No pixel diff; the screenshot and asserted text are the witness.
- The seed still starts at 0/2; a single-run 0 → 1 → 2 → refused → reset walk is not done from a clean seed.
- 3D-stage chips (W2-HARNESS-123-01) unchanged.

## Evidence inspected

- `/tmp/wave157-proof2.log`: EXIT 0; boot 13.3; seeded 14.3 (dinarii 1000, records 0, psyche 100, affinity 40, mood Harmonious, shadow 10); zero count 15.0; screenshot 15.4; 1/2 15.4; after one 16.1 (psyche 88, dinarii 950, affinity 20, shadow 13); screenshot 16.8; 2/2 16.8; after two 17.6 (psyche 76, dinarii 900, affinity 0, shadow 16); screenshot 18.3; marker 18.3.
- `npm test` 313/313; `npm run lint` 0; parity files=313 raw=32191 lexical=32191, PARITY OK; fleet manifest 3/3.
- Anchors: `src/game/propagandaEngine.ts:143` Intimidation psyche hit 10, `:124` Intimidation cost 50 DA, `:187–197` `zersetzungOfficePsycheHit` +2 for heir, `:325–330` `psycheDisorder` (88 and 76 → null), `:602` heir summary; `PolityView.tsx:5195–5205` renders the technique buttons from `ZERSETZUNG_TECHNIQUES`.
- Screenshot sizes via `ls -l`: 514,771 / 514,625 / 515,308 B, 1440×900.

## Unverified

- The remaining nine techniques; a heavy technique crossing a disorder band in the UI; the clean fresh walk; 3D-stage chips (W2-HARNESS-123-01).

## Wave-2 task

**W2-ZERSETZUNG-157-01 — Browser-prove a heavy technique crosses the disorder band: two Time Is a Circle clicks (85 DA each) read 2/2 and drop the heir's psyche 100 → 68 → 36 with the Paranoid delusions summary.**

## Confidence

**High** for Intimidation's count, cost, psyche and summary (real clicks, autosaved records, exact numbers, three screenshots); **Medium** for the other nine techniques.
