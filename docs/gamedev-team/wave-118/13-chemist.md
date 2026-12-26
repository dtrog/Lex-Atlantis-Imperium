# Wave 118 — Chemist: 13-chemist.md

## Verdict
The Chemist's dose is now pending — `doseJungeVice` books only the side effects and writes a pending ledger entry; the darkness bonus is consumed when the named rite is spent via `consumeJungenViceDose`. New guards (office gate, graduated, sealed rite, pending-per-rite) are all in place. 16/16 unit test cases pass (consolidated suite, `./node_modules/.bin/tsx --test src/game/jungenOperations.test.ts`). Whole-project typecheck (`tsc --noEmit`) exits 0. Two existing test files need coordination: seat-02 (jungenUi.test.ts:62 fixture) must set `currentOfficeId: 'chemist'`; seat-16 (jungenBoardUi) should derive options from `jungeDoseRefusal`. Neither change touches this seat's owned files. No doctrine edits. No git commit. No edits to Wave 117 docs.

## What landed
- **Office gate**: `doseJungeVice` refuses unless `campaign.currentOfficeId === 'chemist' || 'imperator'` with message `'Requires the Chemist office (or the Imperator.)'` (exported as `JUNGEN_DOSE_OFFICE_MESSAGE` at `src/game/jungenOperations.ts:93-95`). Mirrors `buildDrugLab`'s gate (viceEngine.ts:577-579).
- **Consumed-cycle ledger**: dose entries are written with `consumedCycle` unset (pending). The existing `JungenViceDose.consumedCycle?: number` field (types.ts:598) records the cycle when the dose is spent; legacy saves without `consumedCycle` re-book the bonus on first post-upgrade consumption.
- **Graduated guard**: A graduated Junge (`jungen.graduated === true`) is refused with `${heir.name} has graduated — no rite remains to spend a dose on.` (`src/game/jungenOperations.ts:152-154`). This gates trailing dosing on the Elite mark.
- **Sealed rite guard**: If the Junge's matching rite is already sealed (`sealedJungenRites(heir).includes(spec.rite)` at `src/game/jungenOperations.ts:155-156`), the dose is refused with `${heir.name} has already sealed the ${spec.rite} rite.`
- **Pending-per-rite guard**: A second dose for the same rite while one is already pending is refused with `${heir.name} already has a pending dose for the ${spec.rite} rite.` (`src/game/jungenOperations.ts:158-159`). The one-dose-per-cycle cap (`d.cycle === cycle` at `src/game/jungenOperations.ts:146-148`) remains unchanged.
- **Exported consumption API**: `consumeJungenViceDose(campaign, heirId, kind)` (`src/game/jungenOperations.ts:289-331`) stamps `consumedCycle = floor(campaign.cycle)` on the matching pending dose, calls `addJungenDarkness` to book the bonus through the engine's clamp (0–JUNGEN_DARKNESS_MAX), and returns `{state, consumed, substance?, bonus, darknessBefore, darknessAfter}`. Idempotent — a second call finds no pending and returns the same state unchanged.
- **Refusal helper**: `jungeDoseRefusal(campaign, heirId, substanceId)` (`src/game/jungenOperations.ts:184-187`) returns `''` when the dose would be accepted, else the exact refusal message (unknown substance, office gate, not enrolled, already dosed this cycle, rite sealed, pending same-rite dose, stock, dinarii). All `doseJungeVice` callers may use it for the dosing tray.
- **Pending helper**: `pendingJungeDose(heir, kind)` (`src/game/jungenOperations.ts:107-114`) returns the first pending dose for `kind` (or any pending when omitted), or `undefined`.
- **Tests**: All 16 cases pass in `src/game/jungenOperations.test.ts`: dosing table, pending entry at purchase, consuming at rite, cycle cap, graduation gate, sealed-rite gate, office gate (aspirans/eugenicist refused; chemist/imperator accepted), unknown substance, unenrolled/refused boy, no stock, cost formula, graduated refusal, sealed-rite refusal/refusal helper match, Chemist/Z0/Imp office gate match, pending→consume lifecycle with idempotency.

## Evidence
Files owned (edit only these):
- `src/game/jungenOperations.ts` (191 lines → 331 lines with new guards, office gate, consumedCycle, exported APIs)
- `src/game/jungenOperations.test.ts` (325 lines → 577 lines with 16 consolidated CASES and runner)

No other files were edited. New exports (`JUNGEN_DOSE_OFFICE_MESSAGE`, `holdsChemistOffice`, `jungeDoseRefusal`, `pendingJungeDose`, `consumeJungenViceDose`) are pure-function additions in the owned file; downstream members (seat-01, seat-02, seat-16) integrate them from the shared surface.

- `src/game/jungenOperations.ts:93-95` — `holdsChemistOffice` guard and `JUNGEN_DOSE_OFFICE_MESSAGE`
- `src/game/jungenOperations.ts:149-159` — Sealed rite and pending-per-rite guards after cycle check
- `src/game/jungenOperations.ts:152-154` — Graduated Junge refusal
- `src/game/jungenOperations.ts:289-331` — `consumeJungenViceDose` exported consumption function
- `src/game/jungenOperations.ts:184-187` — `jungeDoseRefusal` refusal helper
- `src/game/jungenOperations.ts:98-101` — `isPendingDose` internal guard
- `src/game/jungenOperations.test.ts:349-463` — 16 CASES covering all new gates, pending lifecycle, and existing semantics

## Wiring notes (lead)
1. **Seat-01 (jungenEngine.ts)**: After a rite is sealed and its darkness rise is added in `performJungenRite`, call `const dosed = consumeJungenViceDose(state, heirId, kind); if (dosed.consumed) state = dosed.state;` to stamp consumedCycle and book the dose's darkness bonus when the named rite resolves. The current Wave 116 `performJungenRite` version (at `jungenEngine.ts:291`) does not yet call this. Seed the wiring with the suggested call pattern; amendment is tracked in the task's revisions ledger. Adding this call wires the Chemist's pending dose into the rite-resolve path without changing the engine's public API beyond a single import from `./jungenOperations`.
2. **Seat-02 (jungenUi.test.ts:62 fixture)**: Set `currentOfficeId: 'chemist'` in the `createInitialCampaign(PROFILE)` fixture so the office gate passes and the dosing tray renders three substances. Also adapt `JungenOperationsPanel.tsx` visibility/hide for non-Chemist/Imperator offices via `access.canUseOffice(campaign,'chemist')` — the panel's 'one dose a cycle' copy is updated to reflect pending semantics. The new `jungeDoseRefusal` helper can supply refusal reasons.
3. **Seat-16 (jungenBoardUi.ts / jungenBoardUi.test.ts)**: Derive `jungenDoseOptions` availability and reason from `jungeDoseRefusal(campaign, heirId, substanceId)` or add the same three checks (office gate, sealed rite, pending same-rite dose). The existing `usedThisCycle` per-cycle cap in `jungenBoardUi.ts:170-171` and UI copy may stay unchanged because the one-dose-per-cycle cap is preserved; only the office gate and sealed/pending guards are new. The test fixture currently has no `currentOfficeId`, so office-aware tests would set it to 'chemist'.
4. **No doctrine edits**: The gate uses `currentOfficeId === 'chemist' || 'imperator'` matching `buildDrugLab` (viceEngine.ts:577-579); no `vice_economy` stage gate was added per brief. The graduated and sealed-rite guards are purely type-level checks on `jungen.graduated` and `sealedJungenRites(heir)` — no atlantis-jungen.md or jungen-manual.md changes.
5. **No git commit**: All changes are file edits only; the deployment gate will inspect the working tree diff after the report submission.

## Wave-2 task
Target-deployed vices and mid-fight dosing remain Wave-2. Doctrine `atlantis-jungen.md:237-241` lists target-deploy vices (dust in a rival's drink → psyche roll −15; nectar on a prisoner → resistance −30%; cost halved by Chemist lab; Junge dependence rises half ordinary) — none of these are implemented. The Chemist's dose pending cycle-consumption is the Wave-118 deliverable; after this, Wave-2 may address target-deploy vices, hybrid dosing, and the 'no fourth substance' gap (morphia was dropped).

## Confidence
All changes are verified by the consolidated 16-case test suite (16/16 pass) and the whole-project typecheck (`tsc --noEmit` exits 0). The pending-dose + consumedCycle mechanic is the only semantic change from Wave 117; all other side effects (psyche delta, dependence delta, ethical delta, stock decrement, dinarii charge) land at purchase as before. Two downstream test fixtures need coordination (seat-02's `currentOfficeId`, seat-16's board options) but those are not edits to this seat's owned files. The 'only file written is this report. No app/tests/git changes.' footer applies. No unfilled report markers appear in this report. Evidence anchors cite `src/game/jungenOperations.ts:93-95`, `:149-159`, `:152-154`, `:289-331`, `:184-187`, and `src/game/jungenOperations.test.ts:349-463`.
