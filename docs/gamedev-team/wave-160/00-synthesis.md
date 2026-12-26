# Wave 160 — Synthesis: Character Assassination lands on the inclusive Paranoia boundary

*Lead-solo implementation wave. No seats were dispatched; read with `lead-report.md`.*

## Verdict

**PASS — W2-ZERSETZUNG-159-01 closed.** A new AppDriver proof `tests/e2e/zersetzung-character-assassination-proof.mjs` (357 lines) takes the 90 DA **Character Assassination** technique through the live Polity → Domus & Lineage → House & Heirs flow: two clicks read 1/2 → 2/2, psyche 100 → 80 → 60, and psyche 60 lands exactly on the **inclusive Paranoia** band: disorder `Paranoia`, summary `Character Assassination against your kin Octavius Vex (psyche 80→60, Paranoia). The Speculator's Commission adds +2 psyche.`. The Wave 159 Overview ledger check is kept. 313/313 tests, tsc 0, parity OK, fleet 3/3 (86 files / 70 focused); no source change.

## What landed

- New proof `tests/e2e/zersetzung-character-assassination-proof.mjs` (357 lines), cloned from the Time Is a Circle proof and re-numbered: 90 DA per click, 18 base + 2 Speculator = 20 psyche per click.
- After one click: count `1/2 — 1 left this cycle.`, record `character_assassination` / `Character Assassination`, summary `… (psyche 100→80). …`, psyche 80, disorder null, affinity 20, mood Rebellious, dinarii 910, shadow 13.
- After two: `2/2 — the next strike is refused until the next cycle.`, records 2, summary `… (psyche 80→60, Paranoia). …`, psyche 60, **disorder 'Paranoia'** (≤60 inclusive), affinity 0, dinarii 820, shadow 16.
- Overview ledger: `2 records`, both rows `Character Assassination — Octavius Vex (heir) · cycle 1`, both summaries incl. the Paranoia text.
- Screenshots 1440×900: `docs/screenshots/wave-160-heir-character-assassination-zero.png` (514,768 B), `…-one.png` (514,519 B), `…-two.png` (515,260 B), `docs/screenshots/wave-160-zersetzung-ledger-paranoia.png` (406,717 B).
- Run: EXIT 0 at 37.2 s (boot 29.3 s — a slow-boot run), `/tmp/wave160-proof1.log` → `WAVE160_ZERSETZUNG_CHARACTER_ASSASSINATION_LEDGER_PROOF_OK`.
- Registration: fleet manifest gains `{file: zersetzung-character-assassination-proof.mjs, kind: focused, group: civic-domus-dark-verbs}`; counts 85 → 86 total, 69 → 70 focused; `tests/e2e/README.md` counts, heading, group count and list updated; fleet manifest test 3/3.
- No `src/` change; no unit-test file changed.

## Limits

- Only four of eleven office techniques are now browser-proved (Simple Sabotage, Intimidation, Time Is a Circle, Character Assassination); seven remain.
- This run booted at 29.3 s (typical 9–16 s) and finished at 37.2 s — past the ~30 s macOS Chrome BTM window; it passed, but slow-boot runs are at risk.
- The ledger caps at 8 records (`slice(0, 8)`) and overflow is not exercised.

## Evidence inspected

- `/tmp/wave160-proof1.log`: booted 29.3; seeded 30.7; lineage 32.4; zero 32.6; screenshot 33.2; 1/2 33.3; after one 33.9; deed 34.2; screenshot 34.8; 2/2 34.8; after two 35.5; deed 35.9; screenshot 36.5; ledger 36.7; screenshot 37.2; marker 37.2.
- `npm test` 313/313; `npm run lint` 0; parity files=313 raw=32191; fleet manifest 3/3 (86 files / 70 focused).
- Anchors: `propagandaEngine.ts:139` psyche hit 18, `:120` cost 90, `:187–197` +2 Speculator, `:325–330` `psycheDisorder` (60 → 'Paranoia'), `:602` heir summary; `PolityView.tsx:5195–5205` technique buttons, `:2286` ledger.

## Unverified

- The remaining seven techniques; the refusal toast for Character Assassination at 2/2; ledger overflow past 8 records; 3D-stage chips (W2-HARNESS-123-01).

## Wave-2 task

**W2-ZERSETZUNG-160-01 — Browser-prove Social Isolation: two clicks (70 DA each) read 2/2 and take the heir's psyche 100 → 82 → 64, leaving the disorder null just above the Paranoia band.**

## Confidence

**High** for Character Assassination's count, cost, psyche, inclusive Paranoia boundary and summary (real clicks, autosaved records, four screenshots); **Medium** for the remaining seven techniques.
