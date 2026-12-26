# Wave 165 — Lead-solo implementation report

*Read with `00-synthesis.md` in this directory. No seats were dispatched; lead solo only.*

## Verdict

**PASS — W2-ZERSETZUNG-164-01 closed.** New `tests/e2e/zersetzung-dead-bird-proof.mjs` (357 lines): two The Dead Bird clicks (55 DA each) read 1/2 → 2/2, take psyche 100 → 82 → 64 and leave disorder null — 64 is above the ≤60 Paranoia band; no disorder text in the summary or ledger.

## What landed

- Clone of the Discrediting proof: `The Dead Bird` / `dead_bird` / heir_165, 55 DA, 16 + 2 psyche → 100 → 82 → 64; disorder null throughout; dinarii 945 → 890; affinity 20 → 0; shadow 13 → 16.
- Keeps Wave 159's `overview-ledger` and `ledger-shot` phases: 2 ledger rows, both The Dead Bird + Octavius Vex (heir) · cycle 1, both summaries; `assert.ok(!ledger.text.includes('Paranoia'))`.
- Screenshots: `wave-165-heir-dead-bird-{zero,one,two}.png` (514,768 / 514,565 / 515,242 B) and `wave-165-zersetzung-ledger-dead-bird.png` (402,375 B), all 1440×900.
- Run: EXIT 0 at 23.1 s (boot 17.3 s), `/tmp/wave165-proof2.log` → `WAVE165_ZERSETZUNG_DEAD_BIRD_LEDGER_PROOF_OK`; the first attempt failed at 82 !== 84 on three leftover numeric literals.
- Fleet: `tests/e2e/fleet-manifest.json` gains `{file: zersetzung-dead-bird-proof.mjs, kind: focused, group: civic-domus-dark-verbs}`; counts 91 / 75 focused; `tests/e2e/README.md` updated; test 3/3.

## Evidence inspected

- `/tmp/wave165-proof2.log`: after one 20.4 (psyche 82, disorder null, dinarii 945, shadow 13); after two 22.0 (psyche 64, disorder null, dinarii 890, shadow 16); ledger 22.7 (hasParanoia false); marker 23.1.
- `npm test` 313/313; `npm run lint` 0; parity files=313 raw=32191; fleet manifest 3/3.
- Anchors: `propagandaEngine.ts:126` cost 55, `:135` psyche hit 16, `:187–197` +2 Speculator, `:325–330` psycheDisorder ≤60; `PolityView.tsx:5195–5205`.

## Unverified

- The remaining two techniques; the refusal toast for The Dead Bird; ledger overflow past 8 records; 3D-stage chips (W2-HARNESS-123-01).

## Wave-2 task

**W2-ZERSETZUNG-165-01 — Browser-prove Pebble Counters: two clicks (65 DA each) read 2/2 and take the heir's psyche 100 → 76 → 52 into the Paranoia band.**

## Confidence

**High** on The Dead Bird and the above-band null disorder; **Medium** for the remaining two techniques.
