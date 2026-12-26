# Wave 210 — Lead-solo implementation report

*Read with `00-synthesis.md` in this directory. No seats were dispatched; lead solo only.*

## Verdict

**PASS** — W2-PSY-209-01 closed (the stranger-only seizure fallback is browser-proven).

## What landed

- New focused proof `tests/e2e/jungen-seizure-stranger-fallback-proof.mjs` (284 lines, fleet 114/98). Seeds one enrolled Junge heir at the darkness ledge (85, zersetzung + torture sealed) and a single citizen `Livia Silva` at affinity 10 / Acquaintance — **no consort, no sworn partner, no 50+ citizen in reach**. One cycle advance fires the seizure and the fallback takes the first named citizen: she is removed from the roll (recordRemains), committed to the Insane Asylum (psyche 0, Shadow-broken), the chronicle names her ("The shadow took him: Octavius Vex breaks Livia Silva"), and no marriage is severed (spouseAgentId stayed null).

## Evidence inspected

- `CIVIC_E2E_BUILD=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/jungen-seizure-stranger-fallback-proof.mjs` EXIT 0 ~16 s; marker `WAVE210_JUNGEN_SEIZURE_STRANGER_FALLBACK_PROOF_OK`. Darkness 85→57; citizens 1→0; asylum 1.
- `npm test` 317/317; `tsc --noEmit` 0; `node --test tests/e2e/fleet-manifest.test.mjs` 3/3.

## Unverified

- None of substance: the fallback is deterministic (the first named citizen in `autonomousAgents`), and both the invested (Wave 205/207) and stranger (this wave) branches are now browser-proven.

## Wave-2 task

**W2-ZER-206-01 — make the Zersetzung strike cap symmetric: the Junge-school Zersetzung currently counts only `h.jungen.operations` (`src/game/zersetzungResolver.ts:370-393,521-527`) while the office reads the shared `zersetzungRecords` ledger (`src/game/propagandaEngine.ts:173-181,536-544`), so a target can be struck four times in one cycle instead of the office cap of two. Read the shared ledger in the Junge branch and add a reverse regression test.**

## Confidence

High.