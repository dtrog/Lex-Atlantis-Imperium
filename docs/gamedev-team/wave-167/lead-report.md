# Wave 167 — Lead-solo implementation report

*Read with `00-synthesis.md` in this directory. No seats were dispatched; lead solo only.*

## Verdict

**PASS — W2-ZERSETZUNG-166-01 closed.** New `tests/e2e/zersetzung-hiring-actors-proof.mjs` (359 lines): two Hiring Actors clicks (95 DA each, 26 + 2 psyche) read 1/2 → 2/2 and take psyche 100 → 72 → 44; at 44 the disorder turns `Paranoia` and the summary and the Overview ledger both name it. All eleven office techniques are now browser-proved on the heir target.

## What landed

- Clone of the Pebble Counters proof: `Hiring Actors` / `hiring_actors` / heir_167, 95 DA, 26 + 2 psyche → 100 → 72 → 44; disorder null then `Paranoia`; dinarii 1000 → 905 → 810; affinity 40 → 20 → 0; shadow 10 → 13 → 16.
- Keeps Wave 159's `overview-ledger` and `ledger-shot` phases: 2 ledger rows, both Hiring Actors + Octavius Vex (heir) · cycle 1, both summaries; `assert.ok(ledger.text.includes('Paranoia'))` true.
- Screenshots: `wave-167-heir-hiring-actors-{zero,one,two}.png` (514,642 / 514,397 / 515,057 B) and `wave-167-zersetzung-ledger-hiring-actors.png` (402,852 B), all 1440×900.
- Run: EXIT 0 at 19.9 s (boot 14.4 s), `/tmp/wave167-proof2.log` → `WAVE167_ZERSETZUNG_HIRING_ACTORS_LEDGER_PROOF_OK`. The first pass had EXIT 0 but kept wave-166 screenshot/marker names (the wave number survives the name replacement); renumbered, reran, deleted the four stray wave-166 files.
- Fleet: `tests/e2e/fleet-manifest.json` gains `{file: zersetzung-hiring-actors-proof.mjs, kind: focused, group: civic-domus-dark-verbs}`; counts 93 / 77 focused; `tests/e2e/README.md` updated; test 3/3.

## Evidence inspected

- `/tmp/wave167-proof2.log`: after one 17.3 (psyche 72, disorder null, dinarii 905, shadow 13); after two 18.7 (psyche 44, disorder Paranoia, dinarii 810, shadow 16); ledger 19.5 (hasParanoia true); marker 19.9.
- `npm test` 313/313; `npm run lint` 0; parity files=313 raw=32191; fleet manifest 3/3.
- Anchors: `propagandaEngine.ts:129` cost 95, `:138` psyche hit 26, `:187–197` +2 Speculator, `:325–330` psycheDisorder ≤60; `PolityView.tsx:5195–5205`.

## Unverified

- The Overview ledger's 8-record slice; third-click refusal toasts for most techniques; the exact ≤60 boundary; 3D-stage chips (W2-HARNESS-123-01).

## Wave-2 task

**W2-ZERSETZUNG-167-01 — Browser-prove the Overview ledger's 8-record slice: seed nine Zersetzung records so the ledger still reads 9 records while only the newest 8 rows render.**

## Confidence

**High** on Hiring Actors and the Paranoia disorder in summary and ledger; **High** that all eleven office techniques now have an heir-target browser proof.
