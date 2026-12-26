# Wave 120 — Brief: the duel you can click

**A three-seat implementation wave after Wave 119 — seat-14 (resolver), seat-08 (stage UI), seat-10 (browser harness), then seat-01 (independent verification). Reports in `docs/gamedev-team/wave-120/`. The lead owns integration, the parity manifest, README/LEARNINGS and synthesis.**

## Where this comes from

Wave 119 closed **CONDITIONAL PASS** (`docs/gamedev-team/wave-119/00-synthesis.md`). The eleven-technique Zersetzung duel is live in `jungeStrike('zersetzung') → resolveZersetzung`, and `SchoolStrikePanel` has the technique picker and gang call. Four things are open and they are this wave:

1. **F8 — gang darkness share is computed after the auto-rite.** `src/game/zersetzungResolver.ts:604,643`: `darknessDelta` is read after `performJungenRite` has added the rite's own +18, so a legacy graduate with an empty rite ledger who calls a gang brother produces `darknessDelta 28` and `gangDarkness 7`; a sealed Elite produces 10 → 3. The brother should take a quarter of the **deed's** darkness reward, not of the rite's bookkeeping.
2. **F9 — `resolveZersetzung` has no graduation guard.** It guards heir + enrolment (`src/game/zersetzungResolver.ts:420-424`) but not `isGraduatedJunge`; only its production caller `jungeStrike` gates (`src/game/jungeTargetOps.ts:444-450`). A direct call from a probe lands on an enrolled non-graduate.
3. **No browser proof after Wave 119.** `tests/e2e/jungen-shadow-proof.mjs` (696 lines, Wave 116) is now **stale**: its `STRIKE` table still says zersetzung 60 DA / 0.55 / 10 darkness / 8 heat and its candidate picker still hashes `…|method|junge_strike` (`:36-39`, `:510-515`). After Wave 119 the default 4-arg Zersetzung is `simple_sabotage`: **45 DA, 0.74, darkness 10, heat 8, psyche −8, humiliation +6, beliefErosion 8**, and its seed is `${cycle}|${heirId}|${targetId}|zersetzung|${techniqueId}|${attemptsBefore}` (`src/game/zersetzungResolver.ts:470`). The proof must be re-derived, not weakened.
4. **Fleet manifest drift.** `tests/e2e/world-stage-proof.mjs` (597 lines, the Wave 118 draft) exists on disk but is **not** in `tests/e2e/fleet-manifest.json`, so `node --test tests/e2e/fleet-manifest.test.mjs` currently fails: `on disk but missing from fleet-manifest.json: world-stage-proof.mjs`. Wave 116's honesty guard is doing its job.

Also wanted by seat-01's W2-RT-119-01: a **committed** cross-heir cap case (today the two-attempt cap is tested only for one heir; seat-01 proved the school-wide count with a `/tmp` probe).

## Binding contract — engine (seat-14, `src/game/zersetzungResolver.ts`, tests)

1. Add the graduation guard next to the enrolment guard: an enrolled heir who is not `isGraduatedJunge(heir)` gets a refusal (state by reference, no outcome), message in the same voice as `jungeStrike` (`… has not yet earned the Junge · Elite rank — the direct strike is a graduate's work.`). Import `isGraduatedJunge` from `./jungenEngine`; check for import cycles. Keep the documented list in the resolver's doc comment true (`:396-412`).
2. F8: the brother's `gangDarkness` share must be a quarter of the darkness **the strike** awarded (e.g. `ZERSETZUNG_DARKNESS_REWARD`, clamped by the 100 cap) — read it after `addJungenDarkness` and **before** `performJungenRite`. With a sealed Elite: darknessDelta 10 → gangDarkness 3 (unchanged). With a legacy graduate whose zersetzung rite is unsealed: darknessDelta 28 → gangDarkness 3, not 7. Do not change the striker's `darknessDelta` (it remains the full round change incl. the rite) and do not change erosion/turns/cost.
3. Tests to add (new `src/game/jungenZersetzung120.test.ts`, or the 119 suite — your call; do not weaken existing assertions): (a) direct `resolveZersetzung` on an enrolled non-graduate returns `ok:false`, state by reference, no outcome, and a message containing `Elite`; (b) legacy-graduate + gang brother: `darknessDelta 28`, `gangDarkness 3`, brother `+3`, striker `+28`; (c) sealed-Elite + gang still 10 → 3; (d) **cross-heir** cap: heir A uses both attempts on one target, heir B (also graduated) is refused with `2 times this cycle`, state by reference, while a fresh target works; (e) the refusal cases above cost no coin.

## Binding contract — the citadel stage shows the duel (seat-08)

`StageRequestInput` (`src/game/worldStageDirector.ts:156-204`) and `StageRequest` gain optional display fields for the duel — e.g. `techniqueName?: string` and `gangBrotherName?: string` — preserved by `stageRequest` (defaults empty/undefined). Do not change site, camera, palette, timing or any existing field's meaning.
`src/App.tsx` `onJungeStrike` (`:3982-4030`) passes them on the Zersetzung path: `techniqueName` from `outcome.zersetzung?.techniqueName` and the gang brother's name resolved from `campaign.dynasty.heirs` via `outcome.zersetzung?.gangBrotherId`. Torture and all Mädchen paths unchanged.
`src/components/ImperiumWorld3DView.tsx` world-stage banner (`:9857-9918`): when present, show the technique name and a gang line (e.g. `Dead bird · Marcus` and `Gaius stands with him`) — visible text is enough; keep the existing school/method/target heading. Add stable hooks for the browser proof: `data-testid="world-stage-technique"` and `data-testid="world-stage-gang"` (and optionally data attrs `data-stage-technique`, `data-stage-gang`). When absent, render nothing; everyday stages must look unchanged. No palette token changes.
Tests: extend `src/game/worldStageDirector.test.ts` (defaults/preserve) and the existing Jungen UI/source tests only where yours. `npx tsc --noEmit` must stay 0. Do not touch `src/game/zersetzungResolver.ts` or the E2E folder.

## Binding contract — browser harness (seat-10)

1. Re-derive `tests/e2e/jungen-shadow-proof.mjs` for the Wave 119 duel: replace the stale flat 60 DA / 0.55 table and the old `junge_strike` seed with `ZERSETZUNG_ROUND_TABLE` values and the resolver seed; default 4-arg zersetzung must be treated as `simple_sabotage` 45 DA; assert the debit, darkness, heat and psyche/humiliation from the resolver outcome. Keep its real click path and assertions honest; you may add a technique selection + gang call step if it is deterministic. If you cannot run it to completion, say so with exact evidence.
2. Register `tests/e2e/world-stage-proof.mjs` in `tests/e2e/fleet-manifest.json` (focused entry in the matching group) and in `tests/e2e/README.md` so `node --test tests/e2e/fleet-manifest.test.mjs` passes; counts and headings must match exactly. Update the README count sentence if the total becomes 78 and focused 62.
3. Attempt one real browser run after the code is in (`E2E_CHROME_NO_SANDBOX=1 [SWIFTSHADER=1] node tests/e2e/jungen-shadow-proof.mjs`, and if time allows `world-stage-proof.mjs`). Prior attempts this session died with CDP 1006. Report exactly what happened; a failed run is a finding, not a pass. No claim of a browser pass without observed output.
4. Report `docs/gamedev-team/wave-120/10-harness.md` with the frozen headings; include the exact command and its result.

## Independent verification (seat-01, read-only)

After the lead's GO: read the landed diffs; run `npx tsc --noEmit`, the focused Zersetzung/Jungen tests, `npm test`, and `node --test tests/e2e/fleet-manifest.test.mjs`. Adversarially re-probe F8 (legacy graduate + gang, sealed elite + gang, capped 100 darkness), F9 (enrolled non-graduate direct call), cross-heir cap, the stage fields from App to DOM (SSR/source or browser if available), and the manifest/README honesty. Confirm the old flat 60/0.55 zersetzung assertions are gone from the E2E proof and that the new seed matches the resolver. Report findings with file:line; do not edit app/test files. Report: `docs/gamedev-team/wave-120/01-redteam-and-testing.md`.

## Ownership — one owner per file

| Seat | Owns | Report |
| :--- | :--- | :--- |
| seat-14 Zersetzunger | `src/game/zersetzungResolver.ts`, new `src/game/jungenZersetzung120.test.ts` (or its 119 suite) | `14-zersetzung-officer.md` |
| seat-08 Programmer | `src/game/worldStageDirector.ts`, `src/game/worldStageDirector.test.ts`, `src/App.tsx`, `src/components/ImperiumWorld3DView.tsx`, any Jungen UI test it needs | `08-programmer.md` |
| seat-10 Harness | `tests/e2e/jungen-shadow-proof.mjs`, `tests/e2e/fleet-manifest.json`, `tests/e2e/README.md` | `10-harness.md` |
| seat-01 Redteam | read-only | `01-redteam-and-testing.md` |
| lead | brief, synthesis, README (wave table), LEARNINGS, `scripts/test-parity-manifest.json`, gate | `00-brief.md`, `00-synthesis.md` |

Each report: H1 `# Wave 120 — <seat title>`; frozen headings `## Verdict`, `## Evidence inspected`, `## Findings`, `## Wave-2 task`, `## Confidence`; at least one `file:line` anchor; the word `Unverified`; a read-only footer naming every file you changed; no uppercase TODO/TBD/FIXME; one concrete Wave-2 task with a unique title (≥80 chars). Aim for 80–150 lines.

## Checks before you reply

- seat-14: focused `jungenZersetzung119.test.ts` + new suite; `npx tsc --noEmit` (say if another seat is mid-edit).
- seat-08: `worldStageDirector.test.ts` + `jungenUi.test.ts`; `npx tsc --noEmit`; no engine edits.
- seat-10: `node --test tests/e2e/fleet-manifest.test.mjs`; `node --check` on the E2E scripts; the actual run result.
- Do not run git commit; do not edit README/LEARNINGS/synthesis/manifest outside your ownership.
- Reply with: verdict, files, test command results, blockers, and any wiring note for the lead.
