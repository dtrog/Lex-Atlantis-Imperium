# Wave 144 — Synthesis: the fee under the finger

Lead-solo witness wave, 2026-12-25 (goal round 26). No seats were dispatched. It closes W2-ECON-143-01: the ledger proof now clicks the treat button again after the fee reload and reads the one-session refusal, stores a screenshot of the fee digest and the fee ledger panel, and a second short proof pins the four-session cap.

## Verdict

**PASS** — the registered `tests/e2e/jungen-ledger-digest-proof.mjs` grew 448 → 526 lines and one Chrome launch ends exit 0 at 17.4 s with `WAVE144_REFUSAL_OK` then the Wave 143/142/141/140 lines. A new 117-line `tests/e2e/jungen-treat-cap-proof.mjs` runs in its own Chrome launch and ends exit 0 at 9.0 s with `WAVE144_CAP_PROOF_OK`. Two screenshots are stored: `docs/screenshots/wave-144-fee-digest.png` (185,628 B, 1440×900) and `docs/screenshots/wave-144-fee-ledger-panel.png` (336,601 B, 1440×900). No production source change: tsc 0; npm test 310/310; parity 310 files / 3315 cases / 32018 raw=lexical; fleet manifest 80 files / 64 focused (3/3).

## What landed

### The one-session-per-cycle refusal after the fee reload (`tests/e2e/jungen-ledger-digest-proof.mjs:335–364`)

- `phase = 'refuse-cycle'` runs immediately after the `afterFeeReload` assertions: it opens Polity → lineage if the panel is not mounted, then DOM-clicks `[data-testid="jungen-treat-heir_140_a"]` (not disabled at one session).
- The panel notice reads exactly: `The psychiatrist has already sat with Octavius Vex this cycle — one session per cycle.`
- The save is untouched: `{dinarii:538, darkness:32, sessions:1, treatCycle:2, ledgerCycle:3, paid:25, ledgerSessions:1}`; the refusal costs no DA and adds no session. `WAVE144_REFUSAL_OK`.

### The fee screenshots (`:394–434`, `:514–517`)

- After the DIGEST2 lines the proof clears the cycle-3 briefing/deed with the existing overlay loop (Accept the Assignment / Return to the Imperium / the deed's own Skip button — never Escape, which belongs to the digest), asserts the digest is the top hit by `elementFromPoint`, then stores `SHOT_FEE_DIGEST`: Cycle 3 Settled, Denarii +276 DA, Shadow treasury +56 DA, Aether stores −20, Dominance −1%, the 50 DA heat bill, `The family psychiatrist's fee: 25 DA for 1 session.`, the two son lines (A with `psychiatrist 1 session, 25 DA`) and the 50 DA heaviest share.
- After the fee-panel text assertions, `elementFromPoint` on `[data-testid="jungen-ledger-share"]` is clear; the proof stores `SHOT_FEE_PANEL`: the same panel mid-scroll with the refusal notice above, SHADOW LEDGER · CYCLE 3 and the four strings.
- The run rewrote the Wave 140/141 screenshots (235,543 B / 308,199 B).

### The four-session cap, own Chrome launch (`tests/e2e/jungen-treat-cap-proof.mjs`, 117 lines)

- Seeds one heir `heir_140_a` Octavius Vex: darkness 30, `psychiatristSessions: 3`, no `treatCycle`, `familyPsychiatrist {hired:true, quality:2}`; opens Polity → lineage through the same conditional nav.
- `beforeCap {darkness:30, sessions:3, disabled:false, text:"Psychiatrist sessions 3/4"}` → click → wait for the autosave to show `psychiatristSessions === 4` → `afterCap {darkness:24, sessions:4, disabled:true, title:"The psychiatrist has spent 4 sessions on Octavius Vex — the root cannot be reached.", text:"Psychiatrist sessions 4/4"}`.
- Asserts the die range (`d6+3` → 4..9, darkness 30 → 21..26; this run 24) and `WAVE144_CAP_PROOF_OK`. Timings: booted 6.1 s → jungen-panel 8.1 → fourth session saved 9.0 s.
- Fleet registration: `fleet-manifest.json` entry `jungen-treat-cap-proof.mjs` in `civic-domus-dark-verbs` after the ledger proof; counts total 79→80, focused 63→64; `tests/e2e/README.md` inventory 80, heading (64), group (34) and the name added. `node --test tests/e2e/fleet-manifest.test.mjs` 3 pass.

## Limits

- The refusal is the same-cycle gate only (after reload); the cap is a separate seed (3 sessions). No fifth-session refusal text is read: a disabled button cannot be clicked (the title and 4/4 counter are the proof).
- No new unit test and no production source change; this proof is the only new coverage.
- Seed fixtures: one-son `heir_140_a` cap, two-son ledger; no fresh playthrough, no cold load, no third cycle.
- One Chrome launch each: 17.4 s (ledger proof, was 15.6 s) and 9.0 s (cap proof) — inside the BTM window; the 3D-stage chip proof (W2-HARNESS-123-01) remains open.

## Evidence inspected

- `tests/e2e/jungen-ledger-digest-proof.mjs` 526 lines: `:25–26` screenshot paths, `:335–364` refusal, `:394–434` fee digest screenshot, `:514–517` fee panel screenshot.
- `tests/e2e/jungen-treat-cap-proof.mjs` 117 lines: `:67–77` beforeCap, `:79–94` click + autosave wait, `:96–109` afterCap.
- `/tmp/wave144-proof1.log`: `WAVE144_REFUSAL_OK` at 14.9 s, `WAVE143_PSYCHIATRIST_FEE_PROOF_OK` after the 17.4 s screenshot; `/tmp/wave144-cap1.log`, `/tmp/wave144-cap2.log`.
- `npx tsc --noEmit` 0; `npm test` 310 pass / 0 fail; `node scripts/test-parity.mjs` PARITY OK (310 files / 3315 cases / 32018 raw=lexical); fleet manifest 3/3.

## Unverified

- A cold load (only Quick Resume reload is driven); a fifth session's refusal message (button disabled); the 3D-stage chips; the audio proofs.

## Wave-2 task

**W2-ECON-144-01 — Cold-load the saved campaign from the title screen without Quick Resume and assert the fee digest, the ledger panel and the capped treat button all read the same after a full page reload.**

## Confidence

**High** — the real app is driven end to end (treat → autosave → reload → refusal → second settle → screenshots → panel) in one launch. **Medium** on repeatability inside the BTM window at 17.4 s.
