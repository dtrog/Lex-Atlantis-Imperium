# Wave 164 — Lead-solo implementation report

*Read with `00-synthesis.md` in this directory. No seats were dispatched; lead solo only.*

## Verdict

**PASS — W2-ZERSETZUNG-163-01 closed.** New `tests/e2e/zersetzung-discrediting-proof.mjs` (357 lines): two Discrediting clicks (75 DA each) read 1/2 → 2/2, take psyche 100 → 84 → 68 and leave disorder null — 68 is above the ≤60 Paranoia band; no disorder text in the summary or ledger.

## What landed

- Clone of the Relationship Sabotage proof: `Discrediting` / `discrediting` / heir_164, 75 DA, 14 + 2 psyche → 100 → 84 → 68; disorder null throughout; dinarii 925 → 850; affinity 20 → 0; shadow 13 → 16.
- Keeps Wave 159's `overview-ledger` and `ledger-shot` phases: 2 ledger rows, both Discrediting + Octavius Vex (heir) · cycle 1, both summaries; `assert.ok(!ledger.text.includes('Paranoia'))`.
- Screenshots: `wave-164-heir-discrediting-{zero,one,two}.png` (514,206 / 513,922 / 514,636 B) and `wave-164-zersetzung-ledger-discrediting.png` (402,777 B), all 1440×900.
- Run: EXIT 0 at 21.8 s (boot 16.0 s), `/tmp/wave164-proof1.log` → `WAVE164_ZERSETZUNG_DISCREDITING_LEDGER_PROOF_OK`.
- Fleet: `tests/e2e/fleet-manifest.json` gains `{file: zersetzung-discrediting-proof.mjs, kind: focused, group: civic-domus-dark-verbs}`; counts 90 / 74 focused; `tests/e2e/README.md` updated; test 3/3.

## Evidence inspected

- `/tmp/wave164-proof1.log`: after one 19.1 (psyche 84, disorder null, dinarii 925, shadow 13); after two 20.6 (psyche 68, disorder null, dinarii 850, shadow 16); ledger 21.4 (hasParanoia false); marker 21.8.
- `npm test` 313/313; `npm run lint` 0; parity files=313 raw=32191; fleet manifest 3/3.
- Anchors: `propagandaEngine.ts:125` cost 75, `:144` psyche hit 14, `:187–197` +2 Speculator, `:325–330` psycheDisorder ≤60; `PolityView.tsx:5195–5205`.

## Unverified

- The remaining three techniques; the refusal toast for Discrediting; ledger overflow past 8 records; 3D-stage chips (W2-HARNESS-123-01).

## Wave-2 task

**W2-ZERSETZUNG-164-01 — Browser-prove The Dead Bird: two clicks (55 DA each) read 2/2 and take the heir's psyche 100 → 82 → 64, leaving the disorder null just above the Paranoia band.**

## Confidence

**High** on Discrediting and the above-band null disorder; **Medium** for the remaining three techniques.
