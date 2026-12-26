# Wave 163 — Synthesis: Relationship Sabotage reads 2/2 at 100 → 78 → 56

*Lead-solo implementation wave. No seats were dispatched; read with `lead-report.md`.*

## Verdict

**PASS — W2-ZERSETZUNG-162-01 closed.** A new AppDriver proof `tests/e2e/zersetzung-relationship-sabotage-proof.mjs` (358 lines) takes the 80 DA **Relationship Sabotage** technique through the live Polity → Domus & Lineage → House & Heirs flow: two clicks read 1/2 → 2/2, psyche 100 → 78 → 56, and the second click crosses into the ≤60 **Paranoia** band — the summary names `Paranoia` and the Overview ledger carries it. 313/313 tests, tsc 0, parity OK, fleet 3/3 (89 files / 73 focused); no source change.

## What landed

- New proof `tests/e2e/zersetzung-relationship-sabotage-proof.mjs` (358 lines), cloned from the Rumor Seeding proof: 80 DA per click, 20 base + 2 Speculator = 22 psyche per click, heir_163.
- After one click: count `1/2 — 1 left this cycle.`, record `relationship_sabotage` / `Relationship Sabotage`, summary `… (psyche 100→78). …`, psyche 78, disorder null, affinity 20, mood Rebellious, dinarii 920, shadow 13.
- After two: `2/2 — the next strike is refused until the next cycle.`, records 2, summary `Relationship Sabotage against your kin Octavius Vex (psyche 78→56, Paranoia). The Speculator's Commission adds +2 psyche.`, psyche 56, **disorder `Paranoia`**, affinity 0, dinarii 840, shadow 16.
- Overview ledger: `2 records`, both rows `Relationship Sabotage — Octavius Vex (heir) · cycle 1`, both summaries; `assert.ok(ledger.text.includes('Paranoia'))`.
- Screenshots 1440×900: `docs/screenshots/wave-163-heir-relationship-sabotage-zero.png` (514,784 B), `…-one.png` (514,743 B), `…-two.png` (515,244 B), `docs/screenshots/wave-163-zersetzung-ledger-paranoia.png` (406,567 B).
- Run: EXIT 0 at 21.4 s (boot 15.6 s), `/tmp/wave163-proof1.log` → `WAVE163_ZERSETZUNG_RELATIONSHIP_SABOTAGE_LEDGER_PROOF_OK`.
- Registration: fleet manifest gains `{file: zersetzung-relationship-sabotage-proof.mjs, kind: focused, group: civic-domus-dark-verbs}`; counts 88 → 89 total, 72 → 73 focused; `tests/e2e/README.md` counts, heading, group count and list updated; fleet manifest test 3/3.
- No `src/` change; no unit-test file changed.

## Limits

- Seven of eleven office techniques are now browser-proved (Simple Sabotage, Intimidation, Time Is a Circle, Character Assassination, Social Isolation, Rumor Seeding, Relationship Sabotage); four remain (Discrediting, The Dead Bird, Pebble Counters, Hiring Actors).
- This run booted at 15.6 s and finished at 21.4 s — inside the ~30 s window, but boot varies (15.0–29.3 s in recent runs).
- The ledger caps at 8 records (`slice(0, 8)`) and overflow is not exercised.
- The deeper disorder bands (Paranoid delusions ≤40, Mental breakdown ≤20) and the refusal toast for this technique were not re-proved in this file.

## Evidence inspected

- `/tmp/wave163-proof1.log`: booted 15.6; seeded 16.8; lineage 17.3; zero 17.5; shot 17.9; 1/2 17.9; after one 18.6; deed 18.9; shot 19.4; 2/2 19.4; after two 20.1; deed 20.4; shot 20.9; ledger 20.9 (`hasParanoia: true`); ledger shot 21.4; marker 21.4.
- `npm test` 313/313; `npm run lint` 0; parity files=313 raw=32191; fleet manifest 3/3 (89 files / 73 focused); `wc -l` proof 358.
- Anchors: `propagandaEngine.ts:123` Relationship Sabotage cost 80, `:142` psyche hit 20, `:187–197` +2 Speculator, `:325–330` `psycheDisorder` (Paranoia ≤60), `:602` heir summary; `PolityView.tsx:5195–5205` technique buttons, `:2286` ledger.

## Unverified

- The remaining four techniques; the refusal toast for Relationship Sabotage at 2/2; ledger overflow past 8 records; deeper disorder bands; 3D-stage chips (W2-HARNESS-123-01).

## Wave-2 task

**W2-ZERSETZUNG-163-01 — Browser-prove Discrediting: two clicks (75 DA each) read 2/2 and take the heir's psyche 100 → 84 → 68, leaving the disorder null above the Paranoia band.**

## Confidence

**High** for Relationship Sabotage's count, cost, psyche and the Paranoia disorder text reaching summary and ledger (real clicks, autosaved records, four screenshots); **Medium** for the remaining four techniques.
