# Wave 165 — Synthesis: The Dead Bird reads 2/2 at 100 → 82 → 64

*Lead-solo implementation wave. No seats were dispatched; read with `lead-report.md`.*

## Verdict

**PASS — W2-ZERSETZUNG-164-01 closed.** A new AppDriver proof `tests/e2e/zersetzung-dead-bird-proof.mjs` (357 lines) takes the 55 DA **The Dead Bird** technique through the live Polity → Domus & Lineage → House & Heirs flow: two clicks read 1/2 → 2/2, psyche 100 → 82 → 64, still above the ≤60 Paranoia band, so the disorder stays null and the summary carries no disorder text. The Wave 159 Overview ledger check is kept. 313/313 tests, tsc 0, parity OK, fleet 3/3 (91 files / 75 focused); no source change.

## What landed

- New proof `tests/e2e/zersetzung-dead-bird-proof.mjs` (357 lines), cloned from the Discrediting proof: 55 DA per click, 16 base + 2 Speculator = 18 psyche per click, heir_165.
- After one click: count `1/2 — 1 left this cycle.`, record `dead_bird` / `The Dead Bird`, summary `… (psyche 100→82). …`, psyche 82, disorder null, affinity 20, mood Rebellious, dinarii 945, shadow 13.
- After two: `2/2 — the next strike is refused until the next cycle.`, records 2, summary `The Dead Bird against your kin Octavius Vex (psyche 82→64). The Speculator's Commission adds +2 psyche.`, psyche 64, **disorder null**, affinity 0, dinarii 890, shadow 16.
- Overview ledger: `2 records`, both rows `The Dead Bird — Octavius Vex (heir) · cycle 1`, both summaries; `assert.ok(!ledger.text.includes('Paranoia'))`.
- Screenshots 1440×900: `docs/screenshots/wave-165-heir-dead-bird-zero.png` (514,768 B), `…-one.png` (514,565 B), `…-two.png` (515,242 B), `docs/screenshots/wave-165-zersetzung-ledger-dead-bird.png` (402,375 B).
- Run: EXIT 0 at 23.1 s (boot 17.3 s), `/tmp/wave165-proof2.log` → `WAVE165_ZERSETZUNG_DEAD_BIRD_LEDGER_PROOF_OK`. A first run (`/tmp/wave165-proof1.log`) failed at 82 !== 84 because three numeric literals were left from the clone; fixed (see LEARNINGS).
- Registration: fleet manifest gains `{file: zersetzung-dead-bird-proof.mjs, kind: focused, group: civic-domus-dark-verbs}`; counts 90 → 91 total, 74 → 75 focused; `tests/e2e/README.md` counts, heading, group count and list updated; fleet manifest test 3/3.
- No `src/` change; no unit-test file changed.

## Limits

- Nine of eleven office techniques are now browser-proved (Simple Sabotage, Intimidation, Time Is a Circle, Character Assassination, Social Isolation, Rumor Seeding, Relationship Sabotage, Discrediting, The Dead Bird); two remain (Pebble Counters, Hiring Actors).
- This run booted at 17.3 s and finished at 23.1 s — inside the ~30 s window, but boot varies (15.0–29.3 s in recent runs).
- The ledger caps at 8 records (`slice(0, 8)`) and overflow is not exercised.
- The disorder stays null at both steps (64 is above the ≤60 band), so this proof covers only the above-band side.

## Evidence inspected

- `/tmp/wave165-proof2.log`: booted 17.3; seeded 18.6; lineage 19.1; zero 19.3; shot 19.7; 1/2 19.7; after one 20.4; deed 20.7; shot 21.2; 2/2 21.2; after two 22.0; deed 22.2; shot 22.6; ledger 22.7 (`hasParanoia: false`); ledger shot 23.1; marker 23.1.
- `npm test` 313/313; `npm run lint` 0; parity files=313 raw=32191; fleet manifest 3/3 (91 files / 75 focused); `wc -l` proof 357.
- Anchors: `propagandaEngine.ts:126` The Dead Bird cost 55, `:135` psyche hit 16, `:187–197` +2 Speculator, `:325–330` `psycheDisorder` (Paranoia ≤60), `:602` heir summary; `PolityView.tsx:5195–5205` technique buttons, `:2286` ledger.

## Unverified

- The remaining two techniques; the refusal toast for The Dead Bird at 2/2; ledger overflow past 8 records; 3D-stage chips (W2-HARNESS-123-01).

## Wave-2 task

**W2-ZERSETZUNG-165-01 — Browser-prove Pebble Counters: two clicks (65 DA each) read 2/2 and take the heir's psyche 100 → 76 → 52 into the Paranoia band.**

## Confidence

**High** for The Dead Bird's count, cost, psyche and the above-band null disorder (real clicks, autosaved records, four screenshots); **Medium** for the remaining two techniques.
