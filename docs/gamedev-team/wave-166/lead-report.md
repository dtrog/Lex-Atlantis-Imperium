# Wave 166 — Lead-solo implementation report

*Read with `00-synthesis.md` in this directory. No seats were dispatched; lead solo only.*

## Verdict

**PASS — W2-ZERSETZUNG-165-01 closed.** New `tests/e2e/zersetzung-pebble-counters-proof.mjs` (359 lines): two Pebble Counters clicks (65 DA each, 22 + 2 psyche) read 1/2 → 2/2 and take psyche 100 → 76 → 52; at 52 the disorder turns `Paranoia` and the summary and the Overview ledger both name it.

## What landed

- Clone of The Dead Bird proof: `Pebble Counters` / `pebble_counters` / heir_166, 65 DA, 22 + 2 psyche → 100 → 76 → 52; disorder null then `Paranoia`; dinarii 1000 → 935 → 870; affinity 40 → 20 → 0; shadow 10 → 13 → 16.
- Keeps Wave 159's `overview-ledger` and `ledger-shot` phases: 2 ledger rows, both Pebble Counters + Octavius Vex (heir) · cycle 1, both summaries; `assert.ok(ledger.text.includes('Paranoia'))` true.
- Screenshots: `wave-166-heir-pebble-counters-{zero,one,two}.png` (514,835 / 514,544 / 515,321 B) and `wave-166-zersetzung-ledger-pebble-counters.png` (404,336 B), all 1440×900.
- Run: EXIT 0 at 17.7 s (boot 12.2 s), `/tmp/wave166-proof1.log` → `WAVE166_ZERSETZUNG_PEBBLE_COUNTERS_LEDGER_PROOF_OK`.
- Fleet: `tests/e2e/fleet-manifest.json` gains `{file: zersetzung-pebble-counters-proof.mjs, kind: focused, group: civic-domus-dark-verbs}`; counts 92 / 76 focused; `tests/e2e/README.md` updated; test 3/3.
- Before the first run the cloned proof was cleaned: the header regex missed the shebang line, wave-165 screenshot/marker names remained, and `afterTwo.disorder` was still asserted `null` (the message had changed, the value had not). All fixed with a node script; syntax and a stale-value grep passed.

## Evidence inspected

- `/tmp/wave166-proof1.log`: after one 15.0 (psyche 76, disorder null, dinarii 935, shadow 13); after two 16.5 (psyche 52, disorder Paranoia, dinarii 870, shadow 16); ledger 17.3 (hasParanoia true); marker 17.7.
- `npm test` 313/313; `npm run lint` 0; parity files=313 raw=32191; fleet manifest 3/3.
- Anchors: `propagandaEngine.ts:127` cost 65, `:136` psyche hit 22, `:187–197` +2 Speculator, `:325–330` psycheDisorder ≤60; `PolityView.tsx:5195–5205`.

## Unverified

- The last technique, Hiring Actors; the refusal toast for Pebble Counters at 2/2; ledger overflow past 8 records; 3D-stage chips (W2-HARNESS-123-01).

## Wave-2 task

**W2-ZERSETZUNG-166-01 — Browser-prove the last office technique, Hiring Actors: two clicks (95 DA each) read 2/2, take the heir's psyche 100 → 72 → 44, and write the Paranoia disorder into the summary and the Overview ledger.**

## Confidence

**High** on Pebble Counters and the Paranoia disorder in summary and ledger; **Medium** for the last technique.
