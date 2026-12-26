# Wave 161 — Synthesis: Social Isolation leaves the heir at 64, above the Paranoia band

*Lead-solo implementation wave. No seats were dispatched; read with `lead-report.md`.*

## Verdict

**PASS — W2-ZERSETZUNG-160-01 closed.** A new AppDriver proof `tests/e2e/zersetzung-social-isolation-proof.mjs` (359 lines) takes the 70 DA **Social Isolation** technique through the live Polity → Domus & Lineage → House & Heirs flow: two clicks read 1/2 → 2/2, psyche 100 → 82 → 64, still above the ≤60 Paranoia band: the disorder stays null and the summary carries no disorder text. The Wave 159 Overview ledger check is kept. 313/313 tests, tsc 0, parity OK, fleet 3/3 (87 files / 71 focused); no source change.

## What landed

- New proof `tests/e2e/zersetzung-social-isolation-proof.mjs` (359 lines), cloned from the Character Assassination proof: 70 DA per click, 16 base + 2 Speculator = 18 psyche per click, heir_161.
- After one click: count `1/2 — 1 left this cycle.`, record `social_isolation` / `Social Isolation`, summary `… (psyche 100→82). …`, psyche 82, disorder null, affinity 20, mood Rebellious, dinarii 930, shadow 13.
- After two: `2/2 — the next strike is refused until the next cycle.`, records 2, summary `… (psyche 82→64). …` (no disorder), psyche 64, **disorder null**, affinity 0, dinarii 860, shadow 16.
- Overview ledger: `2 records`, both rows `Social Isolation — Octavius Vex (heir) · cycle 1`, both summaries; assert the ledger text contains **no** `Paranoia`.
- Screenshots 1440×900: `docs/screenshots/wave-161-heir-social-isolation-zero.png` (514,522 B), `…-one.png` (514,367 B), `…-two.png` (515,026 B), `docs/screenshots/wave-161-zersetzung-ledger-social-isolation.png` (403,206 B).
- Run: EXIT 0 at 25.9 s (boot 19.6 s), `/tmp/wave161-proof1.log` → `WAVE161_ZERSETZUNG_SOCIAL_ISOLATION_LEDGER_PROOF_OK`.
- Registration: fleet manifest gains `{file: zersetzung-social-isolation-proof.mjs, kind: focused, group: civic-domus-dark-verbs}`; counts 86 → 87 total, 70 → 71 focused; `tests/e2e/README.md` counts, heading, group count and list updated; fleet manifest test 3/3.
- No `src/` change; no unit-test file changed.

## Limits

- Five of eleven office techniques are now browser-proved (Simple Sabotage, Intimidation, Time Is a Circle, Character Assassination, Social Isolation); six remain (Rumor Seeding, Relationship Sabotage, Discrediting, The Dead Bird, Pebble Counters, Hiring Actors).
- This run booted at 19.6 s and finished at 25.9 s — inside the ~30 s window, but boot varies (the previous wave took 29.3 s to boot).
- The ledger caps at 8 records (`slice(0, 8)`) and overflow is not exercised.
- Here the psyche stops at 64, so the proof also fixes the boundary from above: at 64 there is no disorder.

## Evidence inspected

- `/tmp/wave161-proof1.log`: booted 19.6; seeded 21.0; lineage 21.7; zero 21.9; screenshot 22.3; 1/2 22.3; after one 23.0; deed 23.3; screenshot 23.8; 2/2 23.8; after two 24.5; deed 24.8; screenshot 25.3; ledger 25.4; screenshot 25.9; marker 25.9.
- `npm test` 313/313; `npm run lint` 0; parity files=313 raw=32191; fleet manifest 3/3 (87 files / 71 focused).
- Anchors: `propagandaEngine.ts:121` social isolation cost 70, `:140` psyche hit 16, `:187–197` +2 Speculator, `:325–330` `psycheDisorder` (Paranoia ≤60), `:602` heir summary; `PolityView.tsx:5195–5205` technique buttons, `:2286` ledger.

## Unverified

- The remaining six techniques; the refusal toast for Social Isolation at 2/2; ledger overflow past 8 records; 3D-stage chips (W2-HARNESS-123-01).

## Wave-2 task

**W2-ZERSETZUNG-161-01 — Browser-prove Rumor Seeding: two clicks (60 DA each) read 2/2 and take the heir's psyche 100 → 86 → 72, with both summaries in the Overview ledger.**

## Confidence

**High** for Social Isolation's count, cost, psyche and the above-band null disorder (real clicks, autosaved records, four screenshots); **Medium** for the remaining six techniques.
