# Wave 166 — Synthesis: Pebble Counters crosses the Paranoia band at 100 → 76 → 52

*Lead-solo implementation wave. No seats were dispatched; read with `lead-report.md`.*

## Verdict

**PASS — W2-ZERSETZUNG-165-01 closed.** A new AppDriver proof `tests/e2e/zersetzung-pebble-counters-proof.mjs` (359 lines) takes the 65 DA **Pebble Counters** technique through the live Polity → Domus & Lineage → House & Heirs flow: two clicks read 1/2 → 2/2, psyche 100 → 76 → 52, and at 52 (≤60) the disorder turns `Paranoia` and the summary and the Overview ledger both name it. 313/313 tests, tsc 0, parity OK, fleet 3/3 (92 files / 76 focused); no source change.

## What landed

- New proof `tests/e2e/zersetzung-pebble-counters-proof.mjs` (359 lines), cloned from The Dead Bird proof: 65 DA per click, 22 base + 2 Speculator = 24 psyche per click, heir_166.
- After one click: count `1/2 — 1 left this cycle.`, record `pebble_counters` / `Pebble Counters`, summary `Pebble Counters against your kin Octavius Vex (psyche 100→76). The Speculator's Commission adds +2 psyche.`, psyche 76, disorder null, affinity 20, mood Rebellious, dinarii 935, shadow 13.
- After two: `2/2 — the next strike is refused until the next cycle.`, records 2, summary `Pebble Counters against your kin Octavius Vex (psyche 76→52, Paranoia). The Speculator's Commission adds +2 psyche.`, psyche 52, **disorder `Paranoia`**, affinity 0, dinarii 870, shadow 16.
- Overview ledger: `2 records`, both rows `Pebble Counters — Octavius Vex (heir) · cycle 1`, both summaries; `assert.ok(ledger.text.includes('Paranoia'))` (hasParanoia true).
- Screenshots 1440×900: `docs/screenshots/wave-166-heir-pebble-counters-zero.png` (514,835 B), `…-one.png` (514,544 B), `…-two.png` (515,321 B), `docs/screenshots/wave-166-zersetzung-ledger-pebble-counters.png` (404,336 B).
- Run: EXIT 0 at 17.7 s (boot 12.2 s), `/tmp/wave166-proof1.log` → `WAVE166_ZERSETZUNG_PEBBLE_COUNTERS_LEDGER_PROOF_OK`.
- Registration: fleet manifest gains `{file: zersetzung-pebble-counters-proof.mjs, kind: focused, group: civic-domus-dark-verbs}`; counts 91 → 92 total, 75 → 76 focused; `tests/e2e/README.md` counts, heading, group count and list updated; fleet manifest test 3/3.
- No `src/` change; no unit-test file changed.

## Limits

- Ten of eleven office techniques are now browser-proved (Simple Sabotage, Intimidation, Time Is a Circle, Character Assassination, Social Isolation, Rumor Seeding, Relationship Sabotage, Discrediting, The Dead Bird, Pebble Counters); one remains (Hiring Actors).
- This run booted at 12.2 s and finished at 17.7 s; boot still varies widely (12.2–29.3 s in recent runs).
- The ledger caps at 8 records (`slice(0, 8)`) and overflow is not exercised.
- The exact ≤60 boundary is not directly tested: 52 is inside the band and 64 was outside it in Wave 165.

## Evidence inspected

- `/tmp/wave166-proof1.log`: booted 12.2; seeded 13.2; lineage 13.7; zero 13.9; shot 14.3; 1/2 14.3; after one 15.0; deed 15.3; shot 15.7; 2/2 15.7; after two 16.5; deed 16.8; shot 17.2; ledger 17.3 (`hasParanoia: true`); ledger shot 17.7; marker 17.7.
- `npm test` 313/313; `npm run lint` 0; parity files=313 raw=32191; fleet manifest 3/3 (92 files / 76 focused); `wc -l` proof 359.
- Anchors: `propagandaEngine.ts:127` Pebble Counters cost 65, `:136` psyche hit 22, `:187–197` +2 Speculator, `:325–330` `psycheDisorder` (Paranoia ≤60), `:602` heir summary; `PolityView.tsx:5195–5205` technique buttons, `:2286` ledger.

## Unverified

- The last technique, Hiring Actors; the refusal toast for Pebble Counters at 2/2; ledger overflow past 8 records; 3D-stage chips (W2-HARNESS-123-01).

## Wave-2 task

**W2-ZERSETZUNG-166-01 — Browser-prove the last office technique, Hiring Actors: two clicks (95 DA each) read 2/2, take the heir's psyche 100 → 72 → 44, and write the Paranoia disorder into the summary and the Overview ledger.**

## Confidence

**High** for Pebble Counters' count, cost, psyche and the Paranoia disorder in the summary and ledger (real clicks, autosaved records, four screenshots); **Medium** for the last technique.
