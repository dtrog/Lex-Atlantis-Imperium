# Wave 20 — W2-DOMUS-STRIKE-TRUTH-01: strikes narrate the rolled outcome

## Verdict

Pass. The Household Hub's three brawl buttons and the slave-order path now take their copy from the engine result instead of regexing the message. A brawl says "The Blow Is Struck"; a no-op care order announces nothing; only `disciplineSpouse` can still produce HELD / BACKFIRED.

## Evidence inspected

- `src/game/domusCeremony.ts` — `DomusCeremonyOutcome` gains `'struck'` and `'ordered'`; `ceremonyForStrike()` and `ceremonyForSlaveOrder()`; the existing `ceremonyForDiscipline` held/backfired path is unchanged.
- `src/components/HouseholdHubPanel.tsx` — the three brawl buttons call `ceremonyForStrike` with the deed label and epithet the engine recorded; no `message:` regex and no `ceremonyForDiscipline`.
- `src/App.tsx` — `onDisciplineSlave` calls `ceremonyForSlaveOrder` with the before/after campaign and announces only a non-null scene.
- `src/game/domusCeremony.test.ts` — 3 new tests against the real engines (`brawlHouseholdMember`, `disciplineSpouse`, `disciplineSlave` no-op and order paths).
- `src/game/domusCeremonyWiring.test.ts` — pins hub and App call sites.

## Findings

| ID | Sev | Evidence | Impact | Fix |
| :--- | :---: | :--- | :--- | :--- |
| ST-01 | P1 (fixed) | `HouseholdHubPanel.tsx` previously mapped brawl messages through `ceremonyForDiscipline` | A real brawl that backfired the relationship was staged as "HELD" and "Every ear is listening" — the deed on the ledger was not what the theatre said | `ceremonyForStrike` reads the applied deed/brand; the old held copy is reachable only from the spouse-discipline roll |
| ST-02 | P1 (fixed) | `onDisciplineSlave` announced a held/lesson ceremony for `work_less`, dead/unknown slaves and unchanged workRate/rations | No-op orders and care orders pretended to punish | `ceremonyForSlaveOrder` returns `null` for those cases; real work_harder/eat_less orders read "The Order Is Carried Out" with `THE ORDER: CARRIED OUT` |
| ST-03 | P2 | no-op detection needs the before/after campaign | Regexing the message made the outcome depend on UI string wording | The App passes `{ before: campaign, after: next }`; the builder compares the real fields |

## Wave-2 task

### W2-DOMUS-STRIKE-TRUTH-01 — make every Domus punishment say what actually happened

- **Goal:** Every Household Hub punishment path (brawl, spouse discipline, slave order) announces the outcome the engine applied, with its real deed and brand; no-op or care paths announce nothing.
- **Files:** `src/game/domusCeremony.ts`, `src/components/HouseholdHubPanel.tsx`, `src/App.tsx`, `src/game/domusCeremony.test.ts`, `src/game/domusCeremonyWiring.test.ts`.
- **Acceptance:** focused tests for domusCeremony, domusCeremonyWiring and familyLifeEngine pass; `npm run lint` clean; E2E `domus-ceremonies.mjs` passes with the new "The order was carried out" assertion.
- **Status:** complete in this wave; evidence above.

## Confidence

High. Real engine calls, not fixture messages, drive the new copy; focused tests and the browser E2E pass after rebuilding.
