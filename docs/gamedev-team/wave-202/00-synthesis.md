# Wave 202 — Synthesis: the doc-parity baseline is restored

*Lead-solo implementation wave. No seats were dispatched; read with `lead-report.md`. Closes the top P1 from the Wave 201 playbook.*

## Verdict

PASS — W2-PROG-201-01 closed. The six deleted doc-parity test suites and the six pruned test files are restored from `c6f037b` and the parity manifest is re-baselined to the real tree (320 files / 3391 cases / 32686 assertions). The gate can again trust its own number.

## What landed

- Restored the six deleted doc-parity files from `c6f037b`: `src/game/arenaDocParity.test.ts`, `docParityArena.test.ts`, `docParityCivic.test.ts`, `docParityRegistry.ts`, `docParityWorld.test.ts`, `docs.test.ts` (13,856 lines that commit `2a048de` removed).
- Restored the six pruned test files (the `2a048de` assertion removals): `doctrineFidelity.test.ts`, `eugenicsEngine.test.ts`, `propagandaEngine.test.ts`, `rivalSchemes.test.ts`, `wave44QuickLoad.test.ts`, `zersetzungOffice149.test.ts`.
- Re-baselined `scripts/test-parity-manifest.json` to `files: 320 / registeredCases: 3391 / assertCallsRaw: 32686 / assertCallsLexical: 32686` via `scripts/refresh-parity` (the Wave-200 close-out numbers, plus one legitimate assertion from the Markus Vellus gate-test change).

## Limits

- Pure restoration + re-baseline; no new mechanics, UI or engine code. The 32686 raw count is 32685 + 1: the one extra assertion is `assert.ok(parsed.missing.includes('12-crime-economics.md'))` added to `src/game/gamedevWaveGate.test.ts` for the 2026-12-26 roster fold, not a leak.
- The `2a048de` commit also pruned doctrine docs; `cc20efb` had already restored those to `c6f037b` byte-for-byte (verified: `git diff c6f037b HEAD -- doctrine/` is empty), so no doctrine action was needed.

## Evidence inspected

- `git diff --stat c6f037b HEAD -- doctrine/` → empty (doctrine already identical).
- `git diff --stat c6f037b HEAD -- src/game/` → 12 files, 5 insertions / 13,923 deletions (all the `2a048de` prune).
- `npm test` → 320/320 pass, 0 fail.
- `node scripts/test-parity.mjs` → files=320 raw=32686/32686 lexical=32686/32686 cases=3391 problems=0 PARITY OK.
- `npm run lint` → tsc exit 0.

## Unverified

- The restore was verified by unit fleet, parity and tsc only; no browser/E2E proof was run (none is needed — this wave changes no runtime path).

## Wave-2 task

**W2-RT-201-01 — Gate the Imperator cull on a blooded Mädchen kill and cap vetting at the population floor: `stepImperatorCull` (`src/game/imperatorCull.ts:332-340`) fires every cycle at the Imperator office with no Mädchen precondition (a run probes 21 → 3 citizens), and `vetImperatorCandidate` (`src/game/imperatorReplenish.ts:238-286`) is uncapped (30 vets → 51 citizens). Add the blooded-kill precondition and cap vetting at `IMPERATOR_POPULATION_FLOOR` (21), then prove both in unit tests.**

## Confidence

High. The restoration is mechanically verifiable (files + manifest + three green suites) and the one delta is explained.