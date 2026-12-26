# Wave 145 — Synthesis: the ledger after a cold load

Lead-solo witness wave, 2026-12-25 (goal round 27). No seats were dispatched. It closes W2-ECON-144-01: both registered AppDriver proofs now leave the game for the title screen, press Load Ledger and then Load Autosave — never Quick Resume — and read the same ledger state back.

## Verdict

**PASS** — `tests/e2e/jungen-ledger-digest-proof.mjs` 526 → 579 lines and `tests/e2e/jungen-treat-cap-proof.mjs` 117 → 162 lines both end exit 0 with `WAVE145_COLD_LOAD_LEDGER_OK` and `WAVE145_COLD_LOAD_CAP_OK`. No production source change.

## What landed

### Cold load through the title screen's Load Ledger (`tests/e2e/jungen-ledger-digest-proof.mjs:520–570`)

- After `WAVE143_PSYCHIATRIST_FEE_PROOF_OK`, `phase = 'cold-load'` reloads the page with `driver.resetAndBoot('', { clearStorage: false })`, asserts the title screen offers `Load Ledger`, clicks it, waits for the `[aria-labelledby="save-load-modal-title"]` dialog, DOM-clicks its own `Load Autosave` button and waits for the modal to close and `nav[aria-label="Campaign Theaters"]` to mount.
- `ledgerBeforeCold = afterCycle2.ledger` is deep-equal to `ledgerAfterCold.ledger` (cycle 3: heat 50/50/20, psychiatrist 1 session / 25 DA, the two sons); the cycle stays 3. The transient digest dialog is absent after the reload (`digestOpen: false`) — it is state, not persisted.
- Polity → lineage reopens the Jungen panel, opens `[data-testid="jungen-ledger"]`, and `COLD_LEDGER_PANEL_TEXT` equals the fee panel strings from before the reload: the total carries the heat bill and "The family psychiatrist's fee: 25 DA for 1 session.", the share names Octavius Vex — 50 DA charged of 50 DA billed., son A carries "psychiatrist 1 session, 25 DA.", son B reads 0 DA charged.
- Run: cold-loaded at 17.4 s, exit 0 (`/tmp/wave145-ledger1.log`).

### Cold load of the capped treat button (`tests/e2e/jungen-treat-cap-proof.mjs:115–153`)

- The same Load Ledger → Load Autosave path after `WAVE144_CAP_PROOF_OK`, then Polity → lineage and the same `afterCap` read.
- `afterColdCap` equals before: `{darkness:24, sessions:4, disabled:true, title:"The psychiatrist has spent 4 sessions on Octavius Vex — the root cannot be reached.", text:"Psychiatrist sessions 4/4"}`. Sessions and darkness asserted exactly, and the title is compared to `afterCap.title`.
- Run: cold-loaded at 9.4 s, afterColdCap 10.2 s, exit 0 (`/tmp/wave145-cap1.log`, rerun `/tmp/wave145-cap2.log`).

### What changed

- `tests/e2e/jungen-ledger-digest-proof.mjs` +53 lines (526 → 579).
- `tests/e2e/jungen-treat-cap-proof.mjs` +45 lines (117 → 162); the header notes the cold load.
- No production source, no unit suite change; the four screenshots the reruns rewrite keep their bytes.

## Limits

- The digest dialog itself is not persisted; a cold load cannot reopen it. The proof covers what the digest reads — the `jungenCycleLedger` deep-equal and the ledger panel's four strings — and asserts `digestOpen: false`.
- Only the autosave slot is cold-loaded (the saved payload's theater was polity); manual slots, a reload while the digest is open, and browser-level navigation outside `resetAndBoot` are not driven.
- The earlier reload in the ledger proof is still Quick Resume; only the final reload is the Load Ledger path.
- Both proofs remain one Chrome launch (ledger 17.4 s at the cold-load point, cap 10.2 s) inside the BTM window. Seeded fixtures only. 3D-stage chips (W2-HARNESS-123-01) untouched.

## Evidence inspected

- `tests/e2e/jungen-ledger-digest-proof.mjs:520–570` (cold-load block; `:543–550` ledger compare; `:561–569` panel compare; `:570` marker); `tests/e2e/jungen-treat-cap-proof.mjs:115–153`.
- `/tmp/wave145-ledger1.log`: `WAVE145_COLD_LOAD_LEDGER_OK`, `cold-loaded via Load Ledger` 17.4 s, `COLD_LEDGER_PANEL_TEXT`.
- `/tmp/wave145-cap1.log`: `WAVE145_COLD_LOAD_CAP_OK` 10.2 s; `/tmp/wave145-cap2.log` rerun exit 0.
- `node --check` both proofs; `npx tsc --noEmit` 0; `npm test` 310/310; `node scripts/test-parity.mjs` PARITY OK (310 files / 3315 cases / 32018 raw=lexical); fleet manifest 3/3.

## Unverified

- A manual-slot cold load; a reload while the digest dialog is still open; a real browser-level reload outside `resetAndBoot`.
- 3D-stage chips (W2-HARNESS-123-01); audio-by-ear proofs.

## Wave-2 task

**W2-ECON-145-01 — Persist the settled cycle digest note block with the campaign so a cold load can reopen the fee digest from the Jungen ledger panel, and prove that reopen in the same AppDriver run.**

## Confidence

**High** — both cold loads are driven through the title screen's own Load Ledger dialog in real Chrome with the full prior assertion set still passing. **Medium** on repeatability: the ledger proof's cold-load point is 17.4 s, inside the ~30 s BTM wall but with less margin than the 10.2 s cap proof.
