# Wave 20 — W2-EUGENICS-TRUTH-01: the theatre shows the numbers the engine applied

## Verdict

Pass. The eugenics theatre now consumes the applied cost / ethics / tyranny from `beastLabEngine` instead of hardcoded literals, the sentient splice leaves the Libitinarius one named remain, and the fallen card becomes a past-tense IN MEMORIAM at birth.

## Evidence inspected

- `src/game/beastLabEngine.ts` — `SentientHybridResult` / `CrossBreedResult` carry applied `cost`, `ethicsDelta`, `tyrannyDelta`; `consumeSentient` gets the cause `gene-vat splice on the slab`; `crossBreedBeasts` returns its applied cost and leaves no remains.
- `src/App.tsx` — both handlers pass `res.cost` and the sentient deltas to `eugenicsCinematic`.
- `src/components/EugenicsExperiment3D.tsx` — optional ledger deltas for the sentient branch; `eugenics-fallen-kicker` / `eugenics-fallen-line`; THE FALLEN at beat III, IN MEMORIAM at beat IV.
- `src/game/beastLabEngine.test.ts`, `src/game/eugenicsCinematic.test.ts`, `tests/e2e/eugenics-cinematic.mjs` — applied-value, remains, clamp and tense assertions.
- `docs/pets-and-beasts.md` — records applied deltas and causes.

## Findings

| ID | Sev | Evidence | Impact | Fix |
| :--- | :---: | :--- | :--- | :--- |
| EU-01 | P1 (fixed) | `EugenicsExperiment3D` ledger showed literal `-300 DA`, `-18 ETHICS`, `+5 TYRANNY` even when the engine clamped the effect or a beast cross-breed cost `350` | Players could be told a value different from the save | The engine returns the applied numbers; the stage renders `cost`, `ethicsDelta`, `tyrannyDelta` |
| EU-02 | P1 (fixed) | the sentient victim was consumed without a `remains` entry; only arena death queued bodies | A eugenicist's kill left the mortuary with nothing to bury | `consumeSentient` receives a cause; one remains entry with the victim's kind/name appears; cross-breed adds none |
| EU-03 | P2 (fixed) | at beat IV the memorial still read "The fallen" in present tense | The dead victim was narrated as if still falling | `IN MEMORIAM` and "took what remained" at beat IV; present tense remains at THE FALLEN |

## Wave-2 task

### W2-EUGENICS-TRUTH-01 — make the operating theatre account for what the engine applied

- **Goal:** the sentient/beast eugenics stage shows applied cost and clamped ethics/tyranny, a consumed sentient leaves one Libitinarius remain, and the memorial uses past tense after the birth.
- **Files:** `src/game/beastLabEngine.ts`, `src/components/EugenicsExperiment3D.tsx`, `src/App.tsx`, `src/game/beastLabEngine.test.ts`, `src/game/eugenicsCinematic.test.ts`, `tests/e2e/eugenics-cinematic.mjs`, `docs/pets-and-beasts.md`.
- **Acceptance:** focused beastLabEngine + eugenicsCinematic tests pass; lint clean; `tests/e2e/eugenics-cinematic.mjs` passes with fresh fallen/progeny captures.
- **Status:** complete in this wave.

## Confidence

High. The applied values are checked against saved state, including the −95 → −5 and −100 → 0 clamps; the E2E was run after the lead's final copy fix.
