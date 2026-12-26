# Wave 163 — Lead-solo implementation report

*Read with `00-synthesis.md` in this directory. No seats were dispatched; lead solo only.*

## Verdict

**PASS — W2-ZERSETZUNG-162-01 closed.** New `tests/e2e/zersetzung-relationship-sabotage-proof.mjs` (358 lines): two Relationship Sabotage clicks (80 DA each) read 1/2 → 2/2, take psyche 100 → 78 → 56, and the second click writes the `Paranoia` disorder into the summary and the Overview ledger.

## What landed

- Clone of the Rumor Seeding proof: `Relationship Sabotage` / `relationship_sabotage` / heir_163, 80 DA, 20 + 2 psyche → 100 → 78 → 56; disorder null after one, `Paranoia` after two; dinarii 920 → 840; affinity 20 → 0; shadow 13 → 16.
- Keeps Wave 159's `overview-ledger` and `ledger-shot` phases: 2 ledger rows, both Relationship Sabotage + Octavius Vex (heir) · cycle 1, both summaries; `assert.ok(ledger.text.includes('Paranoia'))`.
- Screenshots: `wave-163-heir-relationship-sabotage-{zero,one,two}.png` (514,784 / 514,743 / 515,244 B) and `wave-163-zersetzung-ledger-paranoia.png` (406,567 B), all 1440×900.
- Run: EXIT 0 at 21.4 s (boot 15.6 s), `/tmp/wave163-proof1.log` → `WAVE163_ZERSETZUNG_RELATIONSHIP_SABOTAGE_LEDGER_PROOF_OK`.
- Fleet: `tests/e2e/fleet-manifest.json` gains `{file: zersetzung-relationship-sabotage-proof.mjs, kind: focused, group: civic-domus-dark-verbs}`; counts 89 / 73 focused; `tests/e2e/README.md` updated; test 3/3.

## Evidence inspected

- `/tmp/wave163-proof1.log`: after one 18.6 (psyche 78, disorder null, dinarii 920, shadow 13); after two 20.1 (psyche 56, disorder Paranoia, dinarii 840, shadow 16); ledger 20.9 (hasParanoia true); marker 21.4.
- `npm test` 313/313; `npm run lint` 0; parity files=313 raw=32191; fleet manifest 3/3.
- Anchors: `propagandaEngine.ts:123` cost 80, `:142` psyche hit 20, `:187–197` +2 Speculator, `:325–330` psycheDisorder ≤60; `PolityView.tsx:5195–5205`.

## Unverified

- The remaining four techniques; the refusal toast for Relationship Sabotage; ledger overflow past 8 records; deeper disorder bands; 3D-stage chips (W2-HARNESS-123-01).

## Wave-2 task

**W2-ZERSETZUNG-163-01 — Browser-prove Discrediting: two clicks (75 DA each) read 2/2 and take the heir's psyche 100 → 84 → 68, leaving the disorder null above the Paranoia band.**

## Confidence

**High** on Relationship Sabotage and the Paranoia disorder text reaching the ledger; **Medium** for the remaining four techniques.
