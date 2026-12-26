# Wave 210 — Synthesis: the stranger-only fallback, played in the browser

*Lead-solo implementation wave. No seats were dispatched; read with `lead-report.md`.*

## Verdict

**PASS** — W2-PSY-209-01 closed. With no invested bond in reach, the shadow seizure still falls on the nearest citizen: `pickJungenSeizureVictim` skips the consort/invested branches (`src/game/jungenEngine.ts:1173-1174`) and takes the first named citizen (`:1176`), and `commitSeizureVictim` breaks her and takes her from the roll (`:1243-1245`). Browser-proven.

## What landed

- New focused proof `tests/e2e/jungen-seizure-stranger-fallback-proof.mjs` (284 lines) — stranger-only seed (affinity 10, no consort), advance → fallback removes the citizen, chronicle names her, no marriage severed.

## Limits

- One target, one technique; the multi-citizen "which stranger is nearest" ordering is pinned to the first named citizen (deterministic), not exercised across several strangers.

## Evidence inspected

- Proof EXIT 0 ~16 s; `npm test` 317/317; `tsc --noEmit` 0; fleet 3/3.

## Unverified

- None material.

## Wave-2 task

**W2-ZER-206-01 — make the Zersetzung strike cap symmetric (Junge branch reads the shared `zersetzungRecords` ledger) + a reverse regression test.**

## Confidence

High.