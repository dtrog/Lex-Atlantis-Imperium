# Wave 20 — W2-ECON-01: close the licensing research bypass

## Verdict

Pass. War Table tech licensing now obeys the same research ladder as the Officina: tier-1 roots are research-only, a license requires a research prerequisite, and the Envoy's instrument list mirrors the War Table's select.

## Evidence inspected

- `src/game/diplomacyEngine.ts` — `exchangeTech` applies the stage gate and rejects techs with no prerequisites; existing ally, prereq and 70% price rules remain; +3 `doctrineSpread`.
- `src/game/civicInstruments.ts` — `techLicenseOptions` skips no-prereq roots; the empty-state copy says tier-1 roots are research-only.
- `src/components/WarTableView.tsx` — the licence select derives from `techLicenseOptions`, so no dead-end options.
- `src/game/diplomacyEngine.test.ts`, `src/game/civicInstruments.test.ts`, `src/game/strategyEngine.test.ts` — 56 tests including the new gate cases (56 pass at agent handoff).
- `docs/finance-engine.md`, `docs/gameplay-complete-guide.md` — licence wording updated.

## Findings

| ID | Sev | Evidence | Impact | Fix |
| :--- | :---: | :--- | :--- | :--- |
| EC-01 | P1 (fixed) | `exchangeTech` allowed tier-1 roots with no research at 70% price (11 techs for 3,122 DA / 0 energy in the review's cost model) | The whole research ladder and Officina could be skipped by an envoy | Roots are research-only; a license needs an already-researched prerequisite; options filter them out |
| EC-02 | P1 (fixed) | War Table select could still show a root after the engine started refusing it | Dead-end button | Select now mirrors `techLicenseOptions` |
| EC-03 | P2 | docs described the old licence rule | Player expectations wrong | Finance + gameplay guide wording updated |

## Wave-2 task

### W2-ECON-01 — close the Envoy licensing bypass of the research ladder

- **Goal:** a licensed technology can never be a root; licensing requires prior research and still respects alliance, prerequisite, price and vetting.
- **Files:** `src/game/diplomacyEngine.ts`, `src/game/civicInstruments.ts`, `src/components/WarTableView.tsx`, the three engine tests and the two guides.
- **Acceptance:** tier-1 root license rejected with no state change; after researching `aether_condenser` the tier-2 `promethium_bloom` licenses at 154 DA with energy unchanged; tier-3 stays blocked; pre-vetting is refused; War Table select matches; 56 focused tests pass; lint clean.
- **Status:** complete in this wave.

## Confidence

High. Engine-level tests cover the bypass with real state snapshots; the browser run exercised an allowed licensing flow (Civic Instruments) and passed.
