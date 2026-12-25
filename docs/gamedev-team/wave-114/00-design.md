# Wave 114 — Everyone Is Fair Game

Imperator's instruction (verbatim): "Have a dice rolle for darkness for the junge just like the Maedchen has. Rework the UI/UX and simplify drastically. Also have the citizens, beasts, pets be selected and performed Maedchen and Junge missions upon (assassination, zersetzung methods, torture methods, humiliation, everybody is fair game including the psychiatrist, family, pets)"

## The names — hard rule
The two schools are written exactly **Atlantis Mädchen** (umlaut ä) and **Atlantis Jungen** — never translated, never substituted, in code, comments, tests, docs, UI strings and alt text.

## Scope — three lanes (run in parallel, disjoint write scopes)

### Lane A — the Atlantis Jungen: darkness dice roll + direct targets (`01-junge-fair-game.md`)
Owner files: `src/game/jungenEngine.ts` (or a NEW `src/game/jungeTargetOps.ts` imported from it), plus its own test file.
- **Darkness roll:** `rollJungeDarkness(campaign, heirId, opts?)` — exactly like the Mädchen bloodlust roll: a seeded 6–12 rise (`hashUnit` seeded, deterministic), added through `addJungenDarkness`, refuses before graduation, message in-world. Test: the same shape as the bloodlust roll test.
- **Direct targeting:** a graduate Junge (Junge · Elite) may pick ANY target and one method:
  - targets: any citizen (`autonomousAgents`), any beast (`beasts`), any pet (`pets`), any family member (`dynasty.heirs` other than the executor, the consort/`spouseState`), and the hired family psychiatrist (if `familyPsychiatrist.hired`).
  - methods: `assassinate` | `zersetzung` | `torture` | `humiliate` — one table of cost/chance/darkness/heat/deed per method (use existing ledger helpers only: `addJungenDarkness`, `jungen.heat`, `recordDeed`, `notoriety`, `consumeSentient`, relationship ledgers; never a parallel counter).
  - exports for the UI: `jungeTargetList(campaign, heirId)` and `jungeStrike(campaign, heirId, targetId, method)` returning `{ state, ok, message }`.
- Pure TS, no React. Test file in CASES format (marker `// @consolidated-by scripts/consolidate-tests.mjs`; single runner iterating `CASES`). Do NOT edit `scripts/test-parity-manifest.json`.

### Lane B — the Atlantis Mädchen: everyone is fair game too (`02-madchen-fair-game.md`)
Owner files: `src/game/madchenOperations.ts` + `src/game/madchenExecutions.ts`, plus its own test file.
- Extend the existing Mädchen engines so ANY target can be chosen: citizens, beasts, pets, family (heirs, consort), the family psychiatrist — the current citizen/pet/family execution ladder widens to the full roster, and the method palette grows to `assassinate | zersetzung | torture | humiliate` (costs, bloodlust/heat/notoriety/ethics/deed effects through existing ledgers; keep the hunger gates: bloodlust tiers still gate).
- Exports for the UI: `madchenTargetList(campaign, heirId)` and `madchenStrike(campaign, heirId, targetId, method)` returning `{ state, ok, message }`.
- Do NOT touch `jungenEngine.ts` / `jungeTargetOps.ts` / components. Test in CASES format. No manifest edits.

### Lane C — drastically simplified UI/UX (`03-simplified-ui.md`)
Owner files: `src/components/MadchenOperationsPanel.tsx` (+ the Jungen panel component if one exists, or a new `src/components/SchoolStrikePanel.tsx`), `PolityView.tsx` wiring only if unavoidable.
- **Simplify drastically:** one compact panel per school instead of the long ladders — a single target dropdown/roster (from `jungeTargetList` / `madchenTargetList`), four method buttons (assassinate / zersetzung / torture / humiliate), one dice-roll button each (`rollJungeDarkness` / the existing Mädchen `rollMadchenBloodlust`), one plain result line. Collapse the current multi-block Mädchen panel; keep the exact testids the E2E fleet depends on (`madchen-bloodlust-roll-*`, `madchen-bloodlust-value-*`, `madchen-op-reason-*` for the locked rung, `madchen-executions-*`) or update the E2E expectations in the SAME change and say so.
- Wire the new handlers through `PolityView`/`App` exactly like the existing `onRollMadchenBloodlust`/`onExecuteMadchenExecution` pattern.
- Read the Lane A/B exports as they land; if an export is missing, code against the names in this brief and note it in your report.

## Gate discipline
- Both lanes: `npm run lint` exit 0; focused tests pass; report in `docs/gamedev-team/wave-114/<file>` with sections `## Verdict`, `## Wave-2 task` (≥ 80 chars, e.g. "W2-DARKNESS-ROLL-114-01"), `## Confidence`.
- Only the Lead edits the parity manifest. Save compatibility: additive optional fields + normalizers in `saveSystem.ts` (Lane A/B may add the normalizer entry in `src/game/saveSystem.ts`; coordinate: Lane A owns the `jungen` block, Lane B the `madchen` block).
- Existing behaviours stay: Mädchen hunger gates, Jungen four-cycle graduation, keeper, mission board, deed/notoriety ledgers.

## Verdict
PASS (lead revision). The three lanes landed: jungeFairGame (A), madchenFairGame (B), simplified strike UI (C). Lead integration: SchoolStrikePanel bridge re-pointed to src/game/madchenExecutions.ts (madchenTargetList/madchenStrike) and src/game/jungeTargetOps.ts (jungeTargetList/jungeStrike/rollJungeDarkness) since Lanes A/B landed their exports there, not in madchenOperations/jungenEngine.

## Wave-2 task
Follow-up W2-SCHOOL-UI-114-01: the stale E2E "Feed the ledger" click (madchen-op-feed-ledger-heir_e2e_lyra) must be replaced by the new hunger/bloodlust ledger testid once the school panels ship. Deferred until the E2E fleet stabilises.

## Confidence
Medium-high. Engines are unit-tested (28 new cases across madchenFairGame/jungeFairGame), the UI compiles with a runtime fallback roster, but the new panels have no E2E coverage yet.
