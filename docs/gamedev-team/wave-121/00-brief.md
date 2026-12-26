# Wave 121 — Brief: the whisper lands, the floor holds

**A three-seat implementation wave after Wave 120 — seat-10 (browser harness), seat-14 (engine floor), seat-08 (walking-ghost stage), then seat-01 (independent verification). Reports in `docs/gamedev-team/wave-121/`. The lead owns integration, the parity manifest, README/LEARNINGS and synthesis.**

## Where this comes from

Wave 120 closed **CONDITIONAL PASS** (`docs/gamedev-team/wave-120/00-synthesis.md`). The eleven-technique duel is clickable, the gang share is split correctly, the stage shows the technique and gang labels by source assertion — and the real browser proof has not printed `JUNGEN_SHADOW_PROOF_OK` yet. Four seats left these seams:

1. **The reordered Acta hand-off has never been run.** `tests/e2e/jungen-shadow-proof.mjs:834-837` now waits for the Acta roster row, clicks it, waits for the dossier, then the board. The previous run died at `clickNavTab(3D Imperium)` with CDP 1006 before this reorder was tested. Whether the whisper line renders in a real browser is **Unverified**.
2. **The duel chips are unproven in a rendered stage.** `[data-testid="world-stage-technique"]` and `[data-testid="world-stage-gang"]` exist at `src/components/ImperiumWorld3DView.tsx:9912`, `:9921`; `tests/e2e/world-stage-proof.mjs` has zero references to them and has not run end to end.
3. **The 100-darkness floor pays a phantom share.** `src/game/zersetzungResolver.ts:508-509` does `Math.max(1, Math.round((afterStrikeDark - beforeDark) * ZERSETZUNG_GANG_DARKNESS_SHARE))`. At darkness 100 the strike awards 0 yet a gang brother receives 1 (probe: striker 100 → delta 0, brother +1). No test pins the cap case. **W2-RT-120-01 / F4.**
4. **The walking-ghost ending stops at the engine.** `ZersetzungRoundOutcome` has `ghost`, `removed`, `humiliationAfter`, `psycheAfter` (`src/game/zersetzungResolver.ts:347-420`) but `StageRequest` carries only `techniqueName` and `gangBrotherName` (`src/game/worldStageDirector.ts:156-235`). A landed strike that leaves a walking ghost looks like every other landing in the citadel. **W2-ZERSETZUNG-120-01.**
5. **F8, the low finding.** A named-target Zersetzung rite from the panel seals `beliefErosion: 0` because `JungenOperationsPanel.tsx:239` sends only `{ targetId, targetName }` and `jungenEngine.ts:535` writes `Math.max(0, proof.beliefErosion ?? 0)`. Nothing reads the field. Seat-01 asked for a ruling; the wave-2 list says to rule on it. **W2-RT-120-01.**

Also on the ledger: the strike handler's `openWorldStage` works in the 3D theater, but `onPerformJungenRite` (Polity) queues a stage request that is consumed only when the 3D view next mounts (`App.tsx:4063-4072`, `:4597-4598`). Seat-08 decides whether that is a bug to fix or a design to document; do not let it eat the wave.

## Binding contract — harness (seat-10, owns `tests/e2e/*`)

1. Run the reordered proof with a fresh build: `CIVIC_E2E_BUILD=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/jungen-shadow-proof.mjs`. If CDP 1006 returns, report the exact phase and log path — a failed run is a finding, not a pass. Do not weaken an assertion to make it green. On success the output must contain `JUNGEN_SHADOW_PROOF_OK` and the Acta whisper line read from `[data-testid^="acta-diurna-line-"]` (5 lines, the fifth is the whisper). Save the log path in your report.
2. Extend the proof (either inside `jungen-shadow-proof.mjs` or in `world-stage-proof.mjs`) so that a landed, non-default technique (e.g. `character_assassination`) with a gang brother actually reads the rendered stage: assert `[data-testid="world-stage"]`, visible `world-stage-technique` text containing the technique name + target name, and visible `world-stage-gang` text containing the brother's name and `stands with him`. Do not use `[data-stage-technique]` for selection: it matches two nodes (`ImperiumWorld3DView.tsx:9866` and `:9913`). Try to run it; if the browser drops, say which phase.
3. After seat-08 lands the ghost chip, add one assertion for it: while the stage is in `impact` or `hold`, `[data-testid="world-stage-ghost"]` is visible and says the victim is a walking ghost. If seat-08's text or hooks differ, read its report and follow it; do not invent an assertion that never ran.
4. Make `CIVIC_E2E_BUILD=1` the documented default in `tests/e2e/README.md` (the app driver only rebuilds on that flag, `app-driver.mjs:311-323`; otherwise a proof reads a stale `dist/`). Keep `fleet-manifest.json` counts honest (`node --test tests/e2e/fleet-manifest.test.mjs`).

## Binding contract — engine (seat-14, owns `src/game/zersetzungResolver.ts`, its tests)

1. F4 floor: when the strike awards no darkness (striker already at 100), the called brother must receive **0**, not 1. Express the share from the darkness the strike actually awarded (after `addJungenDarkness`, before the auto-rite), e.g. drop the `Math.max(1, …)` floor or guard on the actual award. Do not change the 10 → 3 happy path, the 28 → 3 legacy path, the striker's `darknessDelta`, cost, erosion or turns.
2. Add a consolidated case that pins: striker at darkness 100 → `darknessDelta` 0, brother's `gangDarkness` 0 and brother darkness unchanged; a striker near the cap (e.g. 95) → brother takes the rounded quarter of the award actually given; a full reward still pays 3. Record the rule in the resolver's doc comment. Check any existing test that encoded the old floor; do not weaken assertions, re-derive them.
3. F8 ruling: write the answer in your report and, where it is a comment or contract, in the code. State whether `beliefErosion: 0` on a proof-only named-target rite is intended (nothing reads it; no technique ran) or whether the rite must carry a value. If it is intended, make the comment at `jungenEngine.ts:535` and the `JungenRiteProof` doc say so; if it is wrong, fix it at the writer with a defined source — no invented numbers. Do not change the resolver's genuine beliefErosion path (auto-seal with technique).
4. Keep `npx tsc --noEmit` at 0. Focused tests: `jungenZersetzung120.test.ts`, `jungenZersetzung119.test.ts`, `zersetzungResolver.test.ts`, `jungenEngine.test.ts`, `jungenCareer.test.ts` plus your new case.

## Binding contract — stage: the ghost walks (seat-08, owns `src/game/worldStageDirector.ts`, `src/App.tsx`, `src/components/ImperiumWorld3DView.tsx`, UI tests)

1. Carry the ending from the outcome to the stage: add an optional `ghost?: boolean` to `StageRequestInput` and `StageRequest`, preserved by `stageRequest` (trim/default to absent; no change to site, camera, palette, clock or existing field meanings on any other path). In `App.tsx` `onJungeStrike`, pass `ghost: duel?.ghost === true` (only the Zersetzung outcome has it). Torture and every Mädchen path unchanged.
2. Render it in the world-stage banner during the stage: when `stageUi.request.ghost`, show a visible chip with `data-testid="world-stage-ghost"` and `data-stage-ghost="true"` whose text says the target is a walking ghost — e.g. `walking ghost · humiliation 100`. Use the existing stage type scale; no new palette token; the stage's existing palette and ThreadGlyph stay. When absent, render nothing: everyday stages look unchanged. (Optionally carry `humiliationAfter` if it makes the line honest; keep the field optional and display-only.)
3. Decide the Polity rite stage request: after `onPerformJungenRite` queues `openWorldStage` (App.tsx:4063-4072) the request survives until the 3D view mounts (`:4597-4598`), firing a stage for a deed worked on another screen. Either clear it when leaving the 3D theater is not enough — say what you chose — or document the one-shot deferral as intended in the briefing and your report. Do not silently change the strike path's stage behaviour.
4. Tests: extend `src/game/worldStageDirector.test.ts` (ghost defaults to undefined; preserved for a ghost strike; not carried for others) and a source/render assertion for the chip (reuse `jungenUi.test.ts` conventions; SSR markup is acceptable as the unit proof but must say browser is Unverified). `npx tsc --noEmit` must stay 0. Do not touch `zersetzungResolver.ts`, the E2E folder, the E2E manifest or reports of other seats.

## Independent verification (seat-01, read-only, after the lead's GO)

After the lead's GO: read the landed diffs, run `npx tsc --noEmit`, focused tests, `npm test` and `node --test tests/e2e/fleet-manifest.test.mjs`. Adversarially re-probe: darkness 100 strike with a gang brother → brother 0, striker 0 delta; darkness 95 → the quarter of the actual award; sealed Elite happy path still 10 → 3; the ghost chip flows from `ZersetzungRoundOutcome.ghost` to `StageRequest` to the rendered hook and only on that path; the harness log shows `JUNGEN_SHADOW_PROOF_OK` and the Acta whisper line. Confirm no assertion was weakened to get green. Report findings with file:line and the exact log path; do not edit app/test files. Report: `docs/gamedev-team/wave-121/01-redteam-and-testing.md`.

## Ownership — one owner per file

| Seat | Owns | Report |
| :--- | :--- | :--- |
| seat-10 Harness | `tests/e2e/jungen-shadow-proof.mjs`, `tests/e2e/world-stage-proof.mjs`, `tests/e2e/fleet-manifest.json`, `tests/e2e/README.md` | `10-harness.md` |
| seat-14 Zersetzunger | `src/game/zersetzungResolver.ts`, its tests (new cases) | `14-zersetzung-officer.md` |
| seat-08 Programmer | `src/game/worldStageDirector.ts`, `worldStageDirector.test.ts`, `src/App.tsx`, `src/components/ImperiumWorld3DView.tsx`, UI test | `08-programmer.md` |
| seat-01 Redteam | read-only | `01-redteam-and-testing.md` |
| lead | brief, synthesis, README (wave table), LEARNINGS, `scripts/test-parity-manifest.json`, gate | `00-brief.md`, `00-synthesis.md` |

Each report: H1 `# Wave 121 — <seat title>`; frozen headings `## Verdict`, `## Evidence inspected`, `## Findings`, `## Wave-2 task`, `## Confidence`; at least one `file:line` anchor; the word `Unverified`; a read-only footer naming every file you changed; no uppercase TODO/TBD/FIXME; one concrete Wave-2 task with a unique title (≥80 chars). Aim for 80–150 lines.

## Checks before you reply

- seat-10: `node --check` on every E2E script you edit; `node --test tests/e2e/fleet-manifest.test.mjs`; the actual run line (PASS or the exact failing phase + log path).
- seat-14: focused Zersetzung/Jungen suites; `npx tsc --noEmit`; the cap arithmetic shown as numbers.
- seat-08: `worldStageDirector.test.ts`, `jungenUi.test.ts`; `npx tsc --noEmit`; no engine or E2E edits.
- Do not run git commit; do not edit README/LEARNINGS/synthesis/manifest outside your ownership.
- Reply with: verdict, files, test command results, blockers, and any wiring note for the lead.
