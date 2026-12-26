# Wave 204 — Lead-solo implementation report

*Read with `00-synthesis.md` in this directory. No seats were dispatched; lead solo only.*

## Verdict

**PASS** — W2-PSY-201-01 closed.

## What landed

- `src/game/jungenEngine.ts`: `JUNGEN_SEIZURE_BOND_AFFINITY_PENALTY = 40`, `pickInvestedCitizen` / `isInvestedCitizen`, the gang-brother → invested-citizen → nearest-citizen → psychiatrist → guard victim order, and the bond-break branch in `commitSeizureVictim`.
- `src/game/jungenEngine.test.ts`: 2 new cases (11 → 13).
- `src/game/jungenProof118.test.ts`: the ceiling case re-asserted for the bond break.
- `doctrine/atlantis-jungen.md` + `doctrine/gameplay-complete-guide.md`: the invested-bond priority documented.

## Evidence inspected

- `npm test` 320/320; `tsc --noEmit` 0; `node scripts/test-parity.mjs` PARITY OK (320 / 3394 / 32711).

## Unverified

- No browser E2E of the break; the kept citizen’s asylum flag is not surfaced in the UI.

## Wave-2 task

**W2-PSY-204-01 — Browser-prove the shadow-seizure bond break: with a sworn / 50+ citizen in reach, a seizure at 85 darkness breaks that bond (affinity −40, bondStatus downgraded, victim named in the chronicle) while a stranger-only roll still removes the nearest citizen.**

## Confidence

High.