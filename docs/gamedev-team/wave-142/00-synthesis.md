# Wave 142 — Synthesis: the ledger after the reload

Lead-solo witness wave, 2026-12-25 (goal round 24). No seats were dispatched. It closes W2-ECON-141-01: the same registered digest proof now reloads the sealed save by Quick Resume, reads the Jungen ledger panel again, then settles a second cycle and asserts the ledger is replaced, not accumulated.

## Verdict

**PASS** — one Chrome launch, 24.3 s, exit 0, ends `WAVE142_LEDGER_RELOAD_PROOF_OK` (then the two Wave 141/140 lines had already printed). After the Wave 141 panel screenshot the proof clears and reloads the page without clearing storage, resumes the campaign by Quick Resume (22.3 s), re-reads the same four ledger strings and confirms they are deep-equal, then advances the cycle again: Cycle 3 Settled shows one bill note, 50 DA of 50 DA heat, and the ledger is replaced (two sons, not four) with heir A 50/50/10 and heir B 0/0/10. No production source change. `npm test` 310/310, parity 310 files / 3315 cases / 32018 raw=lexical, tsc 0, fleet manifest 3/3.

## What landed

### Reload and the same lines (`tests/e2e/jungen-ledger-digest-proof.mjs:225–261`)

- `phase = 'reload'`: `await driver.resetAndBoot('', { clearStorage: false })`, wait for the Quick Resume button (8 s), `driver.clickButton(/^Quick Resume$/i)`, sleep 1600, wait for `nav[aria-label="Campaign Theaters"]` (10 s), sleep 400 → `reloaded` at 22.3 s.
- `reloadedSave` from the autosave: `{cycle:2, ledgerCycle:2, aHeat:90, bHeat:40}` — the first settle was persisted and both heats cooled from 100/50 by 10.
- Polity → lineage → `[data-testid="jungen-panel"]` is found or reached again (click `nav-tab-polity` / `polity-subtab-lineage` if needed); `<details data-testid="jungen-ledger">` is set open and the four children are read back.
- `LEDGER_AFTER_RELOAD` is `assert.deepEqual` to `ledgerDom` from Wave 141: total, share, `jungen-ledger-son-heir_140_a`, `…_b` are the same strings — `The heaviest share of the shadow's bill: Octavius Vex — 60 DA charged of 60 DA billed.` survives the reload.

### The second settle replaces the ledger (`tests/e2e/jungen-ledger-digest-proof.mjs:263–300`)

- `phase = 'second-settle'`: clicks `[data-testid="hud-advance-cycle-btn"]` (no preflight either time: `second preflight false` at 23.5 s), waits for the digest dialog, reads `DIGEST2_TEXT`.
- `DIGEST2_TEXT` is `Cycle 3 Settled`: exactly one `The shadow sends its bill` note — `The shadow sends its bill: 50 DA of 50 DA heat; the street cools 20.` — no leftover `70 DA of 70 DA heat`; son lines `Octavius Vex: heat 50 DA billed, 50 DA charged, cooled 10.` and `Quintus Vex: heat 0 DA billed, 0 DA charged, cooled 10.`; share `… 50 DA charged of 50 DA billed.`.
- `afterCycle2` at 24.3 s: `cycle 3`, `ledger.cycle 3`, `ledger.sons.length 2` (not 4), son A `{billed:50, charged:50, cooled:10}`, son B `{billed:0, charged:0, cooled:10}`, `aHeat 80`, `bHeat 30`; ledger heat totals `{billed:50, charged:50, cooled:20}`. A Junge under the allowance is still listed with a zero bill.
- `WAVE142_LEDGER_RELOAD_PROOF_OK` printed; exit 0; log `/tmp/wave142-proof1.log`.

### Bookkeeping

- The proof grew 228 → 308 lines; its header names the Wave 142 stages and the runtime comment says ~24 s.
- No new unit test file, no production source change, parity manifest unchanged. The Wave 141/140 screenshot files were rewritten by this run (wave-140-live-digest-share.png 235,235 B; wave-141-ledger-panel.png 304,612 B). No new screenshot this wave: the reload and cycle-3 states are asserted from text.

## Limits

- One Chrome launch: 24.3 s from `t0` to the final line, and this run booted at 11.7 s (Wave 141's run booted at 9.0 s) — so the whole proof is now close to the macOS Chrome BTM window (~30 s). A slower machine or retry may exceed it; the proof never mounts the 3D view again.
- The reload path is Quick Resume from the autosave, not a cold page load of the title screen; `clearStorage: false` keeps the seeded archive.
- `LEDGER_AFTER_RELOAD` is a text equality check with the Wave 141 strings; there is no new screenshot and no `elementFromPoint` check after the reload.
- The second settle is asserted from the digest text and the autosave; no Seal click is made on the cycle 3 digest, and a third cycle is not run.
- The 3D-stage chip proof (W2-HARNESS-123-01) stays open; no audio, drone or murmur browser proof.

## Evidence inspected

- `tests/e2e/jungen-ledger-digest-proof.mjs:225–261` (reload block), `:263–300` (second settle block), 308 lines; `/tmp/wave142-proof1.log` — reloaded 22.3 s, ledger after reload 23.1 s, second preflight false 23.5 s, afterCycle2 24.3 s, `WAVE142_LEDGER_RELOAD_PROOF_OK`.
- `src/game/jungenEngine.ts:1065–1135` (`settleJungenHeat`: cools 10, bills heat − 40, ledger cycle and sons rebuilt), `:975–977` (`jungeHeatBill`), `:1006` (`jungenLedgerSonLine`).
- `docs/screenshots/wave-140-live-digest-share.png` (235,235 B), `docs/screenshots/wave-141-ledger-panel.png` (304,612 B) — both rewritten by this proof run, viewed in Wave 141/140.
- `npx tsc --noEmit` → 0; `npm test` → 310 pass / 0 fail (13.8 s); `node scripts/test-parity.mjs` → PARITY OK 310 files / 3315 cases / 32018 raw=lexical; `node --test tests/e2e/fleet-manifest.test.mjs` → 3 pass; `node --check` exit 0.

## Unverified

- A third cycle, a reload after the cycle 3 digest, or a second Quick Resume; the psychiatrist fee line surviving the reload; the Escape path.
- A screenshot of the reloaded panel or the cycle 3 digest (no new image this wave).
- The 3D-stage chips (W2-HARNESS-123-01).

## Wave-2 task

**W2-ECON-142-01 — Add a paid psychiatrist session to the same proof: treat in cycle 2, reload, advance to cycle 3, and assert the fee line survives the digest and the ledger panel after the second settle.**

## Confidence

**High** — the reload and the second settle are performed by the real app in one launch with the autosave read either side. **Medium** on repeatability inside the BTM window (24.3 s this run).
