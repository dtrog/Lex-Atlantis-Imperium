# Wave 211 — Lead-solo implementation report

*Read with `00-synthesis.md` in this directory. No seats were dispatched; lead solo only.*

## Verdict

**PASS** — W2-ZER-206-01 closed (the Zersetzung strike cap is now symmetric across the office and the Junge school).

## What landed

- Rewrote `zersetzungAttemptsThisCycle` in `src/game/zersetzungResolver.ts` to read the shared `campaign.zersetzungRecords` ledger (every landed strike, office and Junge) plus the slipped Junge attempts that never reach the ledger (`jungen.operations` entries with `success === false`). The office `applyZersetzung` already counted the shared ledger, so this closes the only one-way gap: a target can no longer be struck four times in one cycle (2 office + 2 Junge).
- Fixed the `src/game/jungenZersetzung119.test.ts` walking-ghost fixture: its `hum()` helper seeded three prior humiliation records at `cycle: base.cycle`, which now (correctly) trips the cap — moved them to `cycle: base.cycle - 1`.
- New reverse regression test `src/game/zersetzungSymmetricCap211.test.ts` (6 cases): two office strikes refuse the Junge; two school strikes refuse the office; one-and-one closes both; the next cycle reopens both paths; and a slipped school attempt spends one of the two strikes without ever reaching the ledger.

## Evidence inspected

- `npm test` 318/318 (317 prior + the new file), `tsc --noEmit` 0. No fleet/parity change (unit-test-only wave; doc-parity retired).
- `./node_modules/.bin/tsx --test src/game/zersetzungSymmetricCap211.test.ts` 6/6 pass.

## Unverified

- The symmetry is proven at the engine level; the office-side UI (the `2/2` count line and the refusal toast) was already browser-proven through Wave 181, but the combined office-then-Junge flow has not yet been played end-to-end in a headless Chrome proof.

## Wave-2 task

**W2-ZER-211-01 — browser-prove the symmetric cap: with the Speculator office, two office Simple Sabotages on a citizen close her to the Junge (the Coerce & Crime panel reads 2/2 and a Junge strike is refused), and the next cycle reopens her.**

## Confidence

High.