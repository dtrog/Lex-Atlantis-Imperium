# Wave 143 — Synthesis: the psychiatrist fee on the ledger

Lead-solo witness wave, 2026-12-25 (goal round 25). No seats were dispatched. It closes W2-ECON-142-01: the registered ledger proof now buys one paid psychiatrist session in cycle 2, reloads, advances to cycle 3, and asserts the fee line survives the digest and the ledger panel.

## Verdict

**PASS** — one Chrome launch, exit 0, ends `WAVE143_PSYCHIATRIST_FEE_PROOF_OK` after the Wave 142/141/140 lines. A darkness-40 Junge and a hired quality-2 family psychiatrist are seeded; the treat button is clicked; the debounced autosave is awaited; `{dinarii:538, darkness:32, sessions:1, treatCycle:2, ledger.cycle:3}` is read; after a Quick Resume reload the proof advances to cycle 3 and reads the 25 DA fee in the Cycle Ledger Digest and in the Jungen ledger panel (`psychiatrist 1 session, 25 DA` on the son's line). Proof 308 → 448 lines. No production source change: `npm test` 310/310, parity 310 files / 3315 cases / 32018 raw=lexical, tsc 0, fleet manifest 3/3.

## What landed

### The paid session in cycle 2 (`tests/e2e/jungen-ledger-digest-proof.mjs:267–312`)

- Seed (`:65–66`): heir A `jungen.darkness = 40` and `familyPsychiatrist = {hired:true, quality:2, cycles:0, treated:[]}`. The hired psychiatrist costs 14 DA/cycle, so the seeded purse reads 563 (not 577).
- `phase = 'treat'`: reads `beforeTreat {dinarii:563, darkness:40, sessions:0, ledgerCycle:2}`, clicks `[data-testid="jungen-treat-heir_140_a"]`, then waits for the autosave to show `psychiatristSessions === 1` (a fixed 500 ms sleep saw the old save — see Learned).
- The panel notice: `The psychiatrist wrestles Octavius Vex's shadow: the die shows 5, darkness falls 40 → 32. Fee 25 DA paid.`
- `afterTreat {dinarii:538, darkness:32, sessions:1, treatCycle:2}` and the ledger is filed for the closing cycle: `jungenCycleLedger.cycle = 3`, `psychiatrist {sessions:1, paid:25}`, son A `psychiatrist {sessions:1, paid:25}`. `WAVE143_TREAT_OK`.

### Reload and the fee lines (`:314–372`, `:375–440`)

- `phase = 'fee-reload'`: `resetAndBoot('', {clearStorage:false})` → `quickResumeFromTitle()` → `afterFeeReload {cycle:2, darkness:32, sessions:1, ledger.cycle:3, psychiatrist {sessions:1, paid:25}}`.
- After the second advance, `DIGEST2_TEXT` (Cycle 3 Settled) carries `The shadow sends its bill: 50 DA of 50 DA heat; the street cools 20.` then `The family psychiatrist's fee: 25 DA for 1 session.` then the son lines `Octavius Vex: heat 50 DA billed, 50 DA charged, cooled 10; psychiatrist 1 session, 25 DA.` and `Quintus Vex: heat 0 DA billed, 0 DA charged, cooled 10.` and the share line 50 DA charged of 50 DA billed; no old 70 DA text.
- `afterCycle2` includes `ledger.psychiatrist {sessions:1, paid:25}` and heir A's son ledger `psychiatrist {sessions:1, paid:25}`.
- `phase = 'fee-seal'` → Seal the Ledger → overlays cleared → `phase = 'fee-panel'` reads the open `<details data-testid="jungen-ledger">`:
  - total `The shadow sends its bill: 50 DA of 50 DA heat; the street cools 20. The family psychiatrist's fee: 25 DA for 1 session.`
  - share `The heaviest share of the shadow's bill: Octavius Vex — 50 DA charged of 50 DA billed.`
  - son A `Octavius Vex: heat 50 DA billed, 50 DA charged, cooled 10; psychiatrist 1 session, 25 DA.`
  - son B `Quintus Vex: heat 0 DA billed, 0 DA charged, cooled 10.`
- `WAVE143_PSYCHIATRIST_FEE_PROOF_OK`; exit 0; `/tmp/wave143-proof5.log`; last timed line 15.6 s.

### Timing and bookkeeping

- `quickResumeFromTitle()` (helper `:41`) replaced the Wave 142 reload sleeps: `resetAndBoot` → wait Quick Resume → wait `nav[aria-label="Campaign Theaters"]`. `reloaded` at 12.2 s (was 22.3 s in Wave 142).
- The green run used the existing dist without `CIVIC_E2E_BUILD` (`E2E_CHROME_NO_SANDBOX=1 node tests/e2e/jungen-ledger-digest-proof.mjs`), boot 6.1 s, digest-open 7.5 s, panel screenshot 12.0 s, reload 12.2 s, treat 13.8 s, second digest 14.6 s, fee panel after 15.6 s.
- No new screenshot: the wireframe screenshots `wave-140-live-digest-share.png` and `wave-141-ledger-panel.png` were rewritten again by this run (235,733 B and 308,199 B).
- No production source change; no new unit file; parity manifest unchanged.
- Removed two timing traps: `quickResumeFromTitle` makes the reload wait deterministic, and the autosave wait replaces the 500 ms sleep (`:289`).
- A temporary `TREAT_NOTICE` diagnostic remains in the proof (reads the panel notice after the treat).

## Limits

- One Chrome launch, ~16 s — inside the BTM window, but the wall (W2-HARNESS-123-01) is still open for the 3D stage.
- The die roll (5) is deterministic from the seed (`heir_140_a | cycle 2 | sessions 0 | jungen_psychiatrist` hash); the proof pins darkness 40 → 32 but does not re-derive the roll.
- No screenshot of the fee digest or fee panel is stored (text assertions only); no assertion on the `Denarii +276 DA` row.
- The proof does not test the one-session-per-cycle refusal (a second click) or the 4-session cap; no third cycle; no cold load.
- The hire was seeded, not bought in the UI.

## Evidence inspected

- `tests/e2e/jungen-ledger-digest-proof.mjs` 448 lines: `:41` helper, `:65–66` seed, `:235–237` reload, `:267–312` treat, `:314–372` fee reload and second settle, `:375–440` fee seal and fee panel.
- `/tmp/wave143-proof5.log`: `beforeTreat`, `afterTreat`, `afterFeeReload`, `DIGEST2_TEXT`, `afterCycle2`, `FEE_LEDGER_PANEL_TEXT`, all four OK lines.
- `npx tsc --noEmit` 0; `npm test` 310 pass / 0 fail; `node scripts/test-parity.mjs` → PARITY OK 310 files / 3315 cases / 32018 raw=lexical; `node --test tests/e2e/fleet-manifest.test.mjs` 3 pass.
- Earlier failed runs: `/tmp/wave143-proof1.log` … `-proof4.log` (reload wait, darkness seed, autosave debounce).

## Unverified

- The fee line in a stored screenshot; the one-session-per-cycle refusal; the 4-session cap; a cold load of the saved campaign.
- The 3D-stage chips (W2-HARNESS-123-01) and the audio proofs.

## Wave-2 task

**W2-ECON-143-01 — Screenshot the fee digest and the fee panel, then click the treat button again to prove the one-session-per-cycle refusal and the four-session cap in the same short AppDriver run.**

## Confidence

**High** — the real app is driven end to end (treat click → autosave → reload → advance → digest → panel) in one launch. **Medium** on repeatability inside the BTM window (15.6 s this run).
