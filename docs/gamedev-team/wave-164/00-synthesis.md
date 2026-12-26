# Wave 164 — Synthesis: Discrediting reads 2/2 at 100 → 84 → 68

*Lead-solo implementation wave. No seats were dispatched; read with `lead-report.md`.*

## Verdict

**PASS — W2-ZERSETZUNG-163-01 closed.** A new AppDriver proof `tests/e2e/zersetzung-discrediting-proof.mjs` (357 lines) takes the 75 DA **Discrediting** technique through the live Polity → Domus & Lineage → House & Heirs flow: two clicks read 1/2 → 2/2, psyche 100 → 84 → 68, still above the ≤60 Paranoia band, so the disorder stays null and the summary carries no disorder text. The Wave 159 Overview ledger check is kept. 313/313 tests, tsc 0, parity OK, fleet 3/3 (90 files / 74 focused); no source change.

## What landed

- New proof `tests/e2e/zersetzung-discrediting-proof.mjs` (357 lines), cloned from the Relationship Sabotage proof: 75 DA per click, 14 base + 2 Speculator = 16 psyche per click, heir_164.
- After one click: count `1/2 — 1 left this cycle.`, record `discrediting` / `Discrediting`, summary `… (psyche 100→84). …`, psyche 84, disorder null, affinity 20, mood Rebellious, dinarii 925, shadow 13.
- After two: `2/2 — the next strike is refused until the next cycle.`, records 2, summary `Discrediting against your kin Octavius Vex (psyche 84→68). The Speculator's Commission adds +2 psyche.`, psyche 68, **disorder null**, affinity 0, dinarii 850, shadow 16.
- Overview ledger: `2 records`, both rows `Discrediting — Octavius Vex (heir) · cycle 1`, both summaries; `assert.ok(!ledger.text.includes('Paranoia'))`.
- Screenshots 1440×900: `docs/screenshots/wave-164-heir-discrediting-zero.png` (514,206 B), `…-one.png` (513,922 B), `…-two.png` (514,636 B), `docs/screenshots/wave-164-zersetzung-ledger-discrediting.png` (402,777 B).
- Run: EXIT 0 at 21.8 s (boot 16.0 s), `/tmp/wave164-proof1.log` → `WAVE164_ZERSETZUNG_DISCREDITING_LEDGER_PROOF_OK`.
- Registration: fleet manifest gains `{file: zersetzung-discrediting-proof.mjs, kind: focused, group: civic-domus-dark-verbs}`; counts 89 → 90 total, 73 → 74 focused; `tests/e2e/README.md` counts, heading, group count and list updated; fleet manifest test 3/3.
- No `src/` change; no unit-test file changed.

## Limits

- Eight of eleven office techniques are now browser-proved (Simple Sabotage, Intimidation, Time Is a Circle, Character Assassination, Social Isolation, Rumor Seeding, Relationship Sabotage, Discrediting); three remain (The Dead Bird, Pebble Counters, Hiring Actors).
- This run booted at 16.0 s and finished at 21.8 s — inside the ~30 s window, but boot varies (15.0–29.3 s in recent runs).
- The ledger caps at 8 records (`slice(0, 8)`) and overflow is not exercised.
- The disorder stays null at both steps (68 is above the ≤60 band), so this proof covers only the above-band side; deeper bands are proved elsewhere.

## Evidence inspected

- `/tmp/wave164-proof1.log`: booted 16.0; seeded 17.2; lineage 17.8; zero 17.9; shot 18.3; 1/2 18.3; after one 19.1; deed 19.4; shot 19.8; 2/2 19.8; after two 20.6; deed 20.9; shot 21.3; ledger 21.4 (`hasParanoia: false`); shot 21.8; marker 21.8.
- `npm test` 313/313; `npm run lint` 0; parity files=313 raw=32191; fleet manifest 3/3 (90 files / 74 focused); `wc -l` proof 357.
- Anchors: `propagandaEngine.ts:125` Discrediting cost 75, `:144` psyche hit 14, `:187–197` +2 Speculator, `:325–330` `psycheDisorder` (Paranoia ≤60), `:602` heir summary; `PolityView.tsx:5195–5205` technique buttons, `:2286` ledger.

## Unverified

- The remaining three techniques; the refusal toast for Discrediting at 2/2; ledger overflow past 8 records; 3D-stage chips (W2-HARNESS-123-01).

## Wave-2 task

**W2-ZERSETZUNG-164-01 — Browser-prove The Dead Bird: two clicks (55 DA each) read 2/2 and take the heir's psyche 100 → 82 → 64, leaving the disorder null just above the Paranoia band.**

## Confidence

**High** for Discrediting's count, cost, psyche and the above-band null disorder (real clicks, autosaved records, four screenshots); **Medium** for the remaining three techniques.
