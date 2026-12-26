# Wave 162 — Synthesis: Rumor Seeding reads 2/2 at 100 → 86 → 72

*Lead-solo implementation wave. No seats were dispatched; read with `lead-report.md`.*

## Verdict

**PASS — W2-ZERSETZUNG-161-01 closed.** A new AppDriver proof `tests/e2e/zersetzung-rumor-seeding-proof.mjs` (359 lines) takes the 60 DA **Rumor Seeding** technique through the live Polity → Domus & Lineage → House & Heirs flow: two clicks read 1/2 → 2/2, psyche 100 → 86 → 72, still above the ≤60 Paranoia band, so the disorder stays null and the summary carries no disorder text. The Wave 159 Overview ledger check is kept. 313/313 tests, tsc 0, parity OK, fleet 3/3 (88 files / 72 focused); no source change.

## What landed

- New proof `tests/e2e/zersetzung-rumor-seeding-proof.mjs` (359 lines), cloned from the Social Isolation proof: 60 DA per click, 12 base + 2 Speculator = 14 psyche per click, heir_162.
- After one click: count `1/2 — 1 left this cycle.`, record `rumor_seeding` / `Rumor Seeding`, summary `… (psyche 100→86). …`, psyche 86, disorder null, affinity 20, mood Rebellious, dinarii 940, shadow 13.
- After two: `2/2 — the next strike is refused until the next cycle.`, records 2, summary `… (psyche 86→72). …`, psyche 72, **disorder null**, affinity 0, dinarii 880, shadow 16.
- Overview ledger: `2 records`, both rows `Rumor Seeding — Octavius Vex (heir) · cycle 1`, both summaries; assert the ledger text contains no `Paranoia`.
- Screenshots 1440×900: `docs/screenshots/wave-162-heir-rumor-seeding-zero.png` (514,867 B), `…-one.png` (514,560 B), `…-two.png` (515,294 B), `docs/screenshots/wave-162-zersetzung-ledger-rumor-seeding.png` (403,508 B).
- Run: EXIT 0 at 20.6 s (boot 15.0 s), `/tmp/wave162-proof1.log` → `WAVE162_ZERSETZUNG_RUMOR_SEEDING_LEDGER_PROOF_OK`.
- Registration: fleet manifest gains `{file: zersetzung-rumor-seeding-proof.mjs, kind: focused, group: civic-domus-dark-verbs}`; counts 87 → 88 total, 71 → 72 focused; `tests/e2e/README.md` counts, heading, group count and list updated; fleet manifest test 3/3.
- No `src/` change; no unit-test file changed.

## Limits

- Six of eleven office techniques are now browser-proved (Simple Sabotage, Intimidation, Time Is a Circle, Character Assassination, Social Isolation, Rumor Seeding); five remain (Relationship Sabotage, Discrediting, The Dead Bird, Pebble Counters, Hiring Actors).
- This run booted at 15.0 s and finished at 20.6 s — inside the ~30 s window, but boot varies.
- The ledger caps at 8 records (`slice(0, 8)`) and overflow is not exercised.
- The disorder stays null at both steps (72 is above the ≤60 band), so this proof fixes the above-band side only.

## Evidence inspected

- `/tmp/wave162-proof1.log`: booted 15.0; seeded 16.1; lineage 16.7; zero 16.8; screenshot 17.2; 1/2 17.2; after one 18.0; deed 18.3; screenshot 18.7; 2/2 18.7; after two 19.4; deed 19.7; screenshot 20.1; ledger 20.2; screenshot 20.6; marker 20.6.
- `npm test` 313/313; `npm run lint` 0; parity files=313 raw=32191; fleet manifest 3/3 (88 files / 72 focused).
- Anchors: `propagandaEngine.ts:122` rumor seeding cost 60, `:141` psyche hit 12, `:187–197` +2 Speculator, `:325–330` `psycheDisorder` (Paranoia ≤60), `:602` heir summary; `PolityView.tsx:5195–5205` technique buttons, `:2286` ledger.

## Unverified

- The remaining five techniques; the refusal toast for Rumor Seeding at 2/2; ledger overflow past 8 records; 3D-stage chips (W2-HARNESS-123-01).

## Wave-2 task

**W2-ZERSETZUNG-162-01 — Browser-prove Relationship Sabotage: two clicks (80 DA each) read 2/2, take the heir's psyche 100 → 78 → 56, and write the Paranoia disorder into the summary.**

## Confidence

**High** for Rumor Seeding's count, cost, psyche and the above-band null disorder (real clicks, autosaved records, four screenshots); **Medium** for the remaining five techniques.
