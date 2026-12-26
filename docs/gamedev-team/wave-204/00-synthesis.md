# Wave 204 — Synthesis: the shadow breaks the bond you chose, not the nearest stranger

*Lead-solo implementation wave. No seats were dispatched; read with `lead-report.md`.*

## Verdict

**PASS** — W2-PSY-201-01 closed. The shadow seizure no longer self-resolves on an interchangeable "nearest" target: when a gang brother, the consort, or a sworn / 50+ friend is in reach, the Junge breaks *that* relationship (affinity −40, `bondStatus` downgraded, the victim named in the chronicle). It falls back to the nearest citizen only when no invested bond is in reach.

## What landed

- `src/game/jungenEngine.ts`: `JUNGEN_SEIZURE_BOND_AFFINITY_PENALTY = 40`; `pickInvestedCitizen` (consort first, else the highest-affinity sworn / 50+ citizen) and `isInvestedCitizen`; `pickJungenSeizureVictim` now orders gang brother → invested citizen → nearest citizen → psychiatrist → guard; `commitSeizureVictim` breaks an invested bond (affinity −40, `computeBondStatus` downgrade, psyche 0, disorder `Shadow-broken`, the citizen kept on the roll, committed to the Asylum) instead of removing it.
- `src/game/jungenEngine.test.ts`: two new cases (bond break + no-invested fallback); title 11 → 13 cases.
- `src/game/jungenProof118.test.ts`: the "two sons at the ceiling" assertion now expects the bond break — the invested citizen survives on the roll with affinity −40, a downgraded bond, and psyche 0.
- `doctrine/atlantis-jungen.md`: the shadow-seizure paragraph now names the invested-bond priority.
- `doctrine/gameplay-complete-guide.md`: "The Atlantis Jungen & the shadow seizure" paragraph in VIII House & Lineage.

## Limits

- Deterministic only — the fixture seeds a known invested citizen (`agent_varied_7` at affinity 62); no `Math.random`.
- Unit-level only; no browser E2E of the break. The consort path is unit-tested via `spouseAgentId`.
- The 25–50 darkness drop range, the 85 threshold, the Psychiatrist loop, the Mädchen bloodlust, and the UI/audio/GLB surface are unchanged (out of scope).

## Evidence inspected

- `npm test` 320/320; `tsc --noEmit` 0.
- `node scripts/test-parity.mjs` PARITY OK (320 files / 3394 cases / 32711 raw, re-baselined via `node /tmp/refresh-parity.mjs`).

## Unverified

- No browser E2E of the bond break; the committed-to-asylum flag on the kept citizen is not surfaced in the UI.

## Wave-2 task

**W2-PSY-204-01 — Browser-prove the shadow-seizure bond break: with a sworn / 50+ citizen in reach, a seizure at 85 darkness breaks that bond (affinity −40, bondStatus downgraded, victim named in the chronicle) while a stranger-only roll still removes the nearest citizen.**

## Confidence

High — the change is deterministic and the three acceptance criteria are asserted in unit tests.