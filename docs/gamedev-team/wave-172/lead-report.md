# Wave 172 — Lead-solo implementation report

*Read with `00-synthesis.md` in this directory. No seats were dispatched; lead solo only.*

## Verdict

**PASS — W2-ZERSETZUNG-171-01 closed.** After the eight→nine flip, reload → Quick Resume reopens the autosave: 9 records (`zers_1_8` first, `zers_170_7` last), psyche 90, ledger summary still exactly `Zersetzung Ledger9 records · showing newest 8`, 8 rows, Simple Sabotage row 0, probes 0–6, probe 7 out. 314/314, tsc 0, parity OK, fleet 3/3.

## What landed

- `tests/e2e/zersetzung-ledger-boundary-proof.mjs` 365 → 450 lines; new **flip-reload** phase after the WAVE171 marker: `driver.resetAndBoot('', { clearStorage: false })` → `/^Quick Resume$/i` → `nav[aria-label="Campaign Theaters"]`.
- Reloaded state: cycle 1, 9 records, firstId zers_1_8, lastId zers_170_7, psyche 90, dinarii 955.
- Reloaded ledger: exact summary `Zersetzung Ledger9 records · showing newest 8`; rows 8; row 0 includes the Simple Sabotage summary; rows 1–7 = probes 0–6; probe 7 absent, probe 6 present; cycles `['1','8','7','6','5','4','3','2']`.
- Screenshot `docs/screenshots/wave-172-ledger-flip-after-reload.png` (433,490 B); EXIT 0 at 20.8 s (boot 15.8 s) → `WAVE172_ZERSETZUNG_LEDGER_RELOAD_PROOF_OK`, `/tmp/wave172-proof1.log`.
- No `src/` change; fleet unchanged (95 total / 79 focused); fleet manifest test 3/3.

## Evidence inspected

- `/tmp/wave172-proof1.log`: boundary 17.6 s; flip state 19.3 s; flip ledger 19.5 s; screenshot 20.0 s; reloaded 20.2 s; reloaded state 20.2 s; reloaded ledger 20.4 s; after-reload screenshot 20.8 s; marker 20.8 s.
- `npm test` 314/314; `npm run lint` 0; parity OK; fleet 3/3; `wc -l` 450. Anchors: `propagandaEngine.ts:658,669,235–245`; `PolityView.tsx:2292,2296`.

## Unverified

- Whether the 2/2 count line and a refusal toast survive the same reload; ledgers above nine; cycle advance after reload; 3D-stage chips (W2-HARNESS-123-01).

## Wave-2 task

**W2-ZERSETZUNG-172-01 — Browser-prove the cap survives the reload: after Quick Resume, House & Heirs still reads 2/2, and a further Simple Sabotage click is refused with the two-strikes toast.**

## Confidence

**High** for reload persistence; **Medium** for broader coverage.
