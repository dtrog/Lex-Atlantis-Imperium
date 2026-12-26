# Wave 152 — Synthesis: the cap holds and the cycle forgives

*Lead-solo implementation wave. No seats were dispatched; read with `lead-report.md`.*

## Verdict

**PASS — W2-ZERSETZUNG-151-01 closed.** A new AppDriver proof, `tests/e2e/zersetzung-cap-reset-proof.mjs` (433 lines), reads the heir and slave Zersetzung captions at 2/2 in the real Polity Domus. Both say `Strikes this cycle: 2/2 — the next strike is refused until the next cycle.` (the heir also shows the Speculator edge; the slave does not). A third Simple Sabotage click is refused with a toast naming the target and leaves every number unchanged. After one HUD Advance Cycle → digest → Seal the Ledger, cycle 2 reads `Strikes this cycle: 0/2 — 2 left this cycle.` for both. 313/313 tests, parity OK, tsc 0, fleet 3/3; no engine change.

## What landed

### The cap at 2/2 (cycle 1)

- Seed: office speculator and its closure, dinarii 1000, four `zersetzungRecords` in cycle 1 — two `simple_sabotage` strikes on heir `heir_152` Octavius Vex (psyche 80, affinity 0, Rebellious) and two on slave `slave_152` Aelia the Bound (workRate 70, health 64).
- House & Heirs → heir summary: `zersetzung-count-heir_152` = `Strikes this cycle: 2/2 — the next strike is refused until the next cycle.`; `zersetzung-edge-heir_152` = `Speculator's Commission: +2 psyche on this strike.` — screenshot `docs/screenshots/wave-152-heir-count-two.png` (519,435 B).
- A third Simple Sabotage click raises the refusal toast `Octavius Vex has already been worked 2 times this cycle — the shadow leaves the target in peace until the next cycle.` (`propagandaEngine.ts:525`), and the save is untouched: dinarii 1000, total records 4, 2 for this target, psyche 80, count still 2/2 — screenshot `wave-152-heir-refused.png` (515,818 B).
- Servitude → slave summary: `zersetzung-count-slave_152` = the same 2/2 caption, no edge line (`zersetzung-edge-slave_152` absent). A third click raises `Aelia the Bound has already been worked 2 times this cycle — the shadow leaves the target in peace until the next cycle.`; dinarii 1000, total 4, workRate 70, health 64 — screenshots `wave-152-slave-count-two.png` (282,326 B), `wave-152-slave-refused.png` (294,387 B).

### The cycle forgives: 0/2 in cycle 2

- One HUD `hud-advance-cycle-btn` press → no preflight → digest dialog → Accept the Assignment → 3D deed cinematic skipped (`deed-cinematic-skip`) → Return to the Imperium → the digest is the top element at its headline point → `Seal the Ledger` → cycle 2.
- After the seal: cycle 2, dinarii 1044 (the advance pays income), total records still 4, `thisCycle: 0`, heir psyche 80, slave workRate 70, health 64 — the reset is a cycle-boundary count, not a data wipe.
- House & Heirs reads `Strikes this cycle: 0/2 — 2 left this cycle.` with the Speculator edge intact — `wave-152-heir-reset.png` (512,304 B); Servitude reads the same 0/2 with no edge — `wave-152-slave-reset.png` (280,305 B).

### The browser proof (`tests/e2e/zersetzung-cap-reset-proof.mjs`, 433 lines)

- Run: `CIVIC_E2E_BUILD=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/zersetzung-cap-reset-proof.mjs` → EXIT 0, prints `WAVE152_ZERSETZUNG_CAP_RESET_PROOF_OK` at 15.1 s (boot 9.3 s). Log: `/tmp/wave152-proof3.log`.
- Phases: boot → seed → lineage → heir-capped → heir-refused → slave-capped → slave-refused → advance → heir-reset → slave-reset. Text is asserted from the real Polity tab DOM and every screenshot is hit-tested before capture (all `clear`).
- Fix 1: the first run compared dinarii before/after strictly and failed (1044 !== 1000) — the cycle pays income; the assertion now only requires `post.dinarii >= pre.dinarii` (the refused strikes cost nothing, the advance may pay). Fix 2: toasts last 4200 ms (`App.tsx:808–813`) and bled into later screenshots; `dismissToast()` clicks `button[aria-label="Dismiss notification"]` after each refusal screenshot.
- Fleet: `tests/e2e/fleet-manifest.json` adds `{ file: 'zersetzung-cap-reset-proof.mjs', kind: 'focused', group: 'civic-domus-dark-verbs' }` → total 83, focused 67; `tests/e2e/README.md` inventory, heading and group list follow; `node --test tests/e2e/fleet-manifest.test.mjs` 3/3.
- No `src/` file changed in this wave.

## Limits

- The 2/2 state is seeded, not reached through two clicks in this same run (Wave 151 proved 0/2 → 1/2 in the browser; unit tests prove the third strike is refused). No single run goes 0 → 1 → 2 → reset.
- After the reset the proof reads 0/2 but does not land another strike; the re-strike is the next task.
- Only Simple Sabotage is exercised; the other ten techniques are untouched by this proof. No pixel diff; the six screenshots are the human witness. 3D-stage chips (W2-HARNESS-123-01) unchanged.

## Evidence inspected

- `/tmp/wave152-proof3.log`: EXIT 0; heir two 10.6 s, heir refused 11.0, slave two 11.5, slave refused 11.9, preflight 12.8, digest open 12.8, deed 13.4, return 13.7, top clear 14.1, after cycle 14.4, heir reset 14.4, slave reset 14.8, OK 15.1.
- `npm test` 313/313 pass (`/tmp/wave152-unit.log`); `npm run lint` (tsc --noEmit) 0; `node scripts/test-parity.mjs` files=313 raw=32191 lexical=32191 nameChecks=3338 problems=0; fleet manifest 3/3.
- Anchors: `src/game/propagandaEngine.ts:166` (`ZERSETZUNG_TARGET_CYCLE_CAP = 2`), `:204` `zersetzungStrikeCountLine`, `:221` `zersetzungSpeculatorEdgeLine`, `:481` `applyZersetzung`, `:514–527` cap refusal, `:525` refusal text; `src/components/PolityView.tsx:5186,5190,5625,5629`; `App.tsx:808–813` toast lifetime.
- Screenshot sizes from `ls -la` (1440×900): 519,435 / 515,818 / 512,304 / 282,326 / 294,387 / 280,305 B.

## Unverified

- A landed strike after the reset (cycle 2 0/2 → 1/2), and a full 0 → 1 → 2 → reset → 1 single-run walk.
- The count line for the other ten techniques; screenshot-diff assertions; the 3D-stage chips (W2-HARNESS-123-01).

## Wave-2 task

**W2-ZERSETZUNG-152-01 — Browser-prove the reset reopens the strike: after cycle 2 reads 0/2, one landed Simple Sabotage takes the heir to 1/2 and psyche 80 → 70.**

## Confidence

**High** that the heir and slave captions at 2/2 are refused and that the cycle boundary returns 0/2 (six screenshots, untouched seed numbers after refusal); **Medium** that the reopened count can be spent again until a browser proof lands the post-reset strike.
