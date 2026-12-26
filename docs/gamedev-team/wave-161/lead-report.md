# Wave 161 — Lead-solo implementation report

*Read with `00-synthesis.md` in this directory. No seats were dispatched; lead solo only.*

## Verdict

**PASS — W2-ZERSETZUNG-160-01 closed.** New `tests/e2e/zersetzung-social-isolation-proof.mjs` (359 lines): two Social Isolation clicks (70 DA each) read 1/2 → 2/2, take psyche 100 → 82 → 64 and leave disorder null — 64 is still above the ≤60 Paranoia band; the summary carries no disorder. The Overview ledger repeats both records and no `Paranoia` text.

## What landed

- Clone of the Character Assassination proof: `Social Isolation` / `social_isolation` / heir_161, 70 DA, 16 + 2 psyche → 100 → 82 → 64; disorder null throughout; dinarii 930 → 860; affinity 20 → 0; shadow 13 → 16.
- Keeps Wave 159's `overview-ledger` and `ledger-shot` phases: 2 ledger rows, both Social Isolation + Octavius Vex (heir) · cycle 1, both summaries; `assert.ok(!ledger.text.includes('Paranoia'))`.
- Screenshots: `wave-161-heir-social-isolation-{zero,one,two}.png` (514,522 / 514,367 / 515,026 B) and `wave-161-zersetzung-ledger-social-isolation.png` (403,206 B), all 1440×900.
- Run: EXIT 0 at 25.9 s (boot 19.6 s), `/tmp/wave161-proof1.log` → `WAVE161_ZERSETZUNG_SOCIAL_ISOLATION_LEDGER_PROOF_OK`.
- Fleet: `tests/e2e/fleet-manifest.json` gains `{file: zersetzung-social-isolation-proof.mjs, kind: focused, group: civic-domus-dark-verbs}`; counts 87 / 71 focused; `tests/e2e/README.md` updated; test 3/3.

## Evidence inspected

- `/tmp/wave161-proof1.log`: after one 23.0 (psyche 82, disorder null, dinarii 930, shadow 13); after two 24.5 (psyche 64, disorder null, dinarii 860, shadow 16); ledger 25.4; marker 25.9.
- `npm test` 313/313; `npm run lint` 0; parity files=313 raw=32191; fleet manifest 3/3.
- Anchors: `propagandaEngine.ts:121` cost 70, `:140` psyche hit 16, `:187–197` +2 Speculator, `:325–330` psycheDisorder ≤60; `PolityView.tsx:5195–5205`.

## Unverified

- The remaining six techniques; the refusal toast for Social Isolation; ledger overflow past 8 records; 3D-stage chips (W2-HARNESS-123-01).

## Wave-2 task

**W2-ZERSETZUNG-161-01 — Browser-prove Rumor Seeding: two clicks (60 DA each) read 2/2 and take the heir's psyche 100 → 86 → 72, with both summaries in the Overview ledger.**

## Confidence

**High** on Social Isolation and the above-band null disorder; **Medium** for the remaining six techniques.
