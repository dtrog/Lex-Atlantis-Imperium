# Wave 167 — Synthesis: Hiring Actors completes the eleven-technique ledger at 100 → 72 → 44

*Lead-solo implementation wave. No seats were dispatched; read with `lead-report.md`.*

## Verdict

**PASS — W2-ZERSETZUNG-166-01 closed.** A new AppDriver proof `tests/e2e/zersetzung-hiring-actors-proof.mjs` (359 lines) takes the last office technique, 95 DA **Hiring Actors**, through the live Polity → Domus & Lineage → House & Heirs flow: two clicks read 1/2 → 2/2, psyche 100 → 72 → 44, and at 44 (≤60) the disorder turns `Paranoia` and both the summary and the Overview ledger name it. All eleven Zersetzung office techniques are now browser-proved on the heir target. 313/313 tests, tsc 0, parity OK, fleet 3/3 (93 files / 77 focused); no source change.

## What landed

- New proof `tests/e2e/zersetzung-hiring-actors-proof.mjs` (359 lines), cloned from the Pebble Counters proof: 95 DA per click, 26 base + 2 Speculator = 28 psyche per click, heir_167.
- After one click: count `1/2 — 1 left this cycle.`, record `hiring_actors` / `Hiring Actors`, summary `Hiring Actors against your kin Octavius Vex (psyche 100→72). The Speculator's Commission adds +2 psyche.`, psyche 72, disorder null, affinity 20, mood Rebellious, dinarii 905, shadow 13.
- After two: `2/2 — the next strike is refused until the next cycle.`, records 2, summary `Hiring Actors against your kin Octavius Vex (psyche 72→44, Paranoia). The Speculator's Commission adds +2 psyche.`, psyche 44, **disorder `Paranoia`**, affinity 0, dinarii 810, shadow 16.
- Overview ledger: `2 records`, both rows `Hiring Actors — Octavius Vex (heir) · cycle 1`, both summaries; `assert.ok(ledger.text.includes('Paranoia'))` (hasParanoia true).
- Screenshots 1440×900: `docs/screenshots/wave-167-heir-hiring-actors-zero.png` (514,642 B), `…-one.png` (514,397 B), `…-two.png` (515,057 B), `docs/screenshots/wave-167-zersetzung-ledger-hiring-actors.png` (402,852 B).
- Run: EXIT 0 at 19.9 s (boot 14.4 s), `/tmp/wave167-proof2.log` → `WAVE167_ZERSETZUNG_HIRING_ACTORS_LEDGER_PROOF_OK`. A first pass had EXIT 0 too, but the wave number survived the name replacement (wave-166 screenshot and marker names); renumbered to 167, reran, deleted the four stray wave-166-hiring-actors screenshots.
- Registration: fleet manifest gains `{file: zersetzung-hiring-actors-proof.mjs, kind: focused, group: civic-domus-dark-verbs}`; counts 92 → 93 total, 76 → 77 focused; `tests/e2e/README.md` counts, heading, group count and list updated; fleet manifest test 3/3.
- No `src/` change; no unit-test file changed.

## Limits

- All eleven office techniques are now browser-proved on the heir target: Simple Sabotage, Intimidation, Time Is a Circle, Character Assassination, Social Isolation, Rumor Seeding, Relationship Sabotage, Discrediting, The Dead Bird, Pebble Counters, Hiring Actors.
- Not per technique: slave/agent/rival targets (only Simple Sabotage on a slave in Wave 151), the third-click refusal toast for most techniques, the exact 60 boundary, ledger overflow past 8 records.
- This run booted at 14.4 s and finished at 19.9 s; boot still varies widely (12.2–29.3 s in recent runs).

## Evidence inspected

- `/tmp/wave167-proof2.log`: booted 14.4; seeded 15.5; lineage 16.0; zero 16.1; shot 16.5; 1/2 16.5; after one 17.3; deed 17.6; shot 18.0; 2/2 18.0; after two 18.7; deed 19.0; shot 19.4; ledger 19.5 (`hasParanoia: true`); ledger shot 19.9; marker 19.9.
- `npm test` 313/313; `npm run lint` 0; parity files=313 raw=32191; fleet manifest 3/3 (93 files / 77 focused); `wc -l` proof 359.
- Anchors: `propagandaEngine.ts:129` Hiring Actors cost 95, `:138` psyche hit 26, `:187–197` +2 Speculator, `:325–330` `psycheDisorder` (Paranoia ≤60), `:602` heir summary; `PolityView.tsx:5195–5205` technique buttons, `:2286` ledger.

## Unverified

- The Overview ledger's 8-record slice (`slice(0, 8)`); third-click refusal toasts for most techniques; the exact ≤60 boundary; 3D-stage chips (W2-HARNESS-123-01).

## Wave-2 task

**W2-ZERSETZUNG-167-01 — Browser-prove the Overview ledger's 8-record slice: seed nine Zersetzung records so the ledger still reads 9 records while only the newest 8 rows render.**

## Confidence

**High** for Hiring Actors' count, cost, psyche and the Paranoia disorder in summary and ledger (real clicks, autosaved records, four screenshots); **High** that all eleven office techniques now have an heir-target browser proof.
