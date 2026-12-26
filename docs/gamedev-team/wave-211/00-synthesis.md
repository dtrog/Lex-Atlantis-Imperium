# Wave 211 — Synthesis: the shadow and the office share one twice-a-cycle cap

*Lead-solo implementation wave. No seats were dispatched; read with `lead-report.md`.*

## Verdict

**PASS** — W2-ZER-206-01 closed. The Zersetzung strike cap is now one shared budget: `zersetzungAttemptsThisCycle` (`src/game/zersetzungResolver.ts`) counts every landed strike in `campaign.zersetzungRecords` (office `applyZersetzung` and Junge `resolveZersetzung` alike) plus the slipped Junge attempts, so a target closes to both paths at two strikes instead of four.

## What landed

- `zersetzungAttemptsThisCycle` now reads the shared ledger + slipped attempts (the office already counted the shared ledger; the Junge did not).
- `jungenZersetzung119.test.ts` fixture moved its three prior humiliation records to the prior cycle so the walking-ghost case no longer trips the cap.
- New `zersetzungSymmetricCap211.test.ts` (6 cases) pins office→Junge, Junge→office, mixed, per-cycle reset, and slipped-attempt accounting.

## Limits

- Engine-level proof only; the office-then-Junge flow has not been browser-proven (the office 2/2 UI was proven through Wave 181, but not the combined close).

## Evidence inspected

- `npm test` 318/318; `tsc --noEmit` 0; new test 6/6 pass.

## Unverified

- None of substance at the engine level; the browser proof of the combined close is deferred to the next wave.

## Wave-2 task

**W2-ZER-211-01 — browser-prove the symmetric cap: two office Simple Sabotages close a citizen to the Junge, and the next cycle reopens her.**

## Confidence

High.