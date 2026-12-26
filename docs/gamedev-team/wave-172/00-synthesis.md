# Wave 172 — Synthesis: the flipped ledger survives a reload

*Lead-solo implementation wave. No seats were dispatched; read with `lead-report.md`.*

## Verdict

**PASS — W2-ZERSETZUNG-171-01 closed.** After the eight→nine flip, a fresh page load and **Quick Resume** reopen the autosave with **9 records** (`zers_1_8` first, `zers_170_7` last, psyche 90) and the Overview ledger still reads exactly **`Zersetzung Ledger9 records · showing newest 8`**, 8 rows, Simple Sabotage row 0, probes 0–6 behind it, probe 7 still out. 314/314 tests, tsc 0, parity OK, fleet 3/3 (95 files / 79 focused).

## What landed

- Extended `tests/e2e/zersetzung-ledger-boundary-proof.mjs` (365 → 450 lines) after the WAVE171 marker with the **flip-reload** phase.
- Reload path: `driver.resetAndBoot('', { clearStorage: false })` → TitleScreen → click `/^Quick Resume$/i` → wait for `nav[aria-label="Campaign Theaters"]`. Reload took 0.2 s in-session.
- Reloaded autosave state: cycle 1, **9 records**, firstId `zers_1_8` (Simple Sabotage summary intact), lastId `zers_170_7`, psyche 90, dinarii 955.
- Polity → Overview → ledger after reload: summary exactly **`Zersetzung Ledger9 records · showing newest 8`**; **8 rows**; row 0 includes the Simple Sabotage summary; rows 1–7 are probes 0–6; `Ledger boundary probe 7` absent, probe 6 present; row cycles exactly `['1','8','7','6','5','4','3','2']`.
- Screenshot: `docs/screenshots/wave-172-ledger-flip-after-reload.png` (433,490 B, 1440×900) — 955 DA, `9 records · showing newest 8`, Simple Sabotage first.
- Run: EXIT 0 at **20.8 s** (boot 15.8 s; reloaded 20.2 s; reloaded ledger 20.4 s; screenshot 20.8 s), `/tmp/wave172-proof1.log` → `WAVE172_ZERSETZUNG_LEDGER_RELOAD_PROOF_OK`; the boundary, flip and 170/171 phases all re-passed in the same run.
- No `src/` change; fleet entry unchanged (same proof file; 95 total / 79 focused); fleet manifest test 3/3.

## Limits

- Reload is exercised only through Quick Resume from the title screen (not a manual Save dialog load or a full browser restart).
- The reloaded ledger is re-derived from the same nine records; no new record is written after the reload.
- Ledgers above nine records, other techniques/targets and cycle advance after reload remain unproved.
- 3D-stage chips (W2-HARNESS-123-01) remain unverified.

## Evidence inspected

- `/tmp/wave172-proof1.log`: booted 15.8 s; seeded 17.0; boundary 17.6; flip line 18.2; flip state 19.3; flip ledger 19.5; flip screenshot 20.0; reloaded 20.2; reloaded state 20.2 (records 9, first zers_1_8, last zers_170_7, psyche 90); reloaded ledger 20.4; after-reload screenshot 20.8; marker 20.8; EXIT 0.
- `npm test` 314/314; `npm run lint` 0; parity OK; fleet manifest 3/3; `wc -l` proof 450.
- Screenshot `wave-172-ledger-flip-after-reload.png` viewed: `9 records · showing newest 8` header, Simple Sabotage row first, probe 0 (cycle 8) below.
- Anchors: `propagandaEngine.ts:658` record id, `:669` prepend + slice, `:235–245` count label; `PolityView.tsx:2292,2296`.

## Unverified

- Whether the 2/2 count line and a refusal toast survive the same reload; ledgers above nine; cycle advance after reload; 3D-stage chips (W2-HARNESS-123-01).

## Wave-2 task

**W2-ZERSETZUNG-172-01 — Browser-prove the cap survives the reload: after Quick Resume, House & Heirs still reads 2/2, and a further Simple Sabotage click is refused with the two-strikes toast.**

## Confidence

**High** for reload persistence of the truncated ledger (exact summary equality, row-by-row assertions, autosave state re-read); **Medium** for broader coverage.
