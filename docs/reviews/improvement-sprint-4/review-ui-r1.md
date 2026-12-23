# Iteration 4 — Review round 1 (UI): t4 is a justified documented no-op

- **Reviewer:** `verifier` (t8, attempt `16d0904b-2a87-4135-b5c1-b32a2320be71`), independent of t4.
- **Reviewed task:** t4 — Implementation (UI): Iteration 4 finding surfaces (if contracted), attempt
  `fb348a0a-72f6-4c76-9b89-35de795b0ccc`; author `ui-engineer`.
- **Date / tree:** 2026-12-23 22:33–22:36 CET, HEAD `ba28d8e2d8a83f7765f87ee1c0d882ef7810f59b`, shared working
  tree (95 status entries). Read-only on product code: the only file written by this review is this report.
- **Read:** `02-iteration-contracts.md` §3 (UI obligations) and §5 (ownership), `impl-ui.md` (= `04-ui.md`,
  byte-identical), `impl-systems.md`, `07-verification-report.md`, the working-tree UI diff
  (`git diff -- src/components src/App.tsx`), and the cited `src/components/PolityView.tsx` /
  `src/App.tsx` anchors on the current tree.

## Verdict: **pass** — the UI no-op is contract-sanctioned and verified justified

No UI change was required by Iteration 4, none was made by t4, and the existing components follow the corrected
engine state through pure reads. No findings require revision. Observations O-1..O-4 are informational only.

## 1. What the contract obliges

`02-iteration-contracts.md` §3 ("UI obligations — none; t4 is a documented no-op"):

- All three accepted findings are engine-state corrections; none needs a new screen, subsystem, save field or UI
  change. **"t4 must not edit `src/components/**` or `src/App.tsx`."** Write scope: **only**
  `docs/reviews/improvement-sprint-4/04-ui.md`.
- Required of t4: (1) read the post-SYSTEMS Training Yard block and confirm trainees / `trainedThisCycle` /
  disabled state come from `arenaTrainingOptions(campaign)` with no local copy, counter or re-implemented cap;
  confirm Roll of Honour / Wall / Roll-Call render from `arenaLegendBoard`, `arenaFallenKeySet`, `arenaLedger`;
  (2) confirm no test id, label, gating rule, shortcut or stage gate is affected and no new surface is needed;
  (3) record the anchors and the sentence **"No UI change required — engine reads suffice"** in the log.
- UI obligations by finding: RF-1 no, RF-2 no, RF-3 no. RF-5/RF-6 (deferred, UI-flagged) carry no Iteration 4
  obligation.

`04-ui.md` / `impl-ui.md` contains the required sentence (grep: 2 matches across the header/§1) and the anchor
tables; the two files are byte-identical (`cmp` clean). Each obligation item is addressed in its §1–§3.

## 2. Is the no-op justified? — anchors re-verified on the current tree

| Contract anchor | Current `src/components/PolityView.tsx` | What I observed |
|---|---|---|
| Training Yard trainees | `:6925` | `const trainees = arenaTrainingOptions(campaign);` — pure engine read |
| per-fighter trained / disabled / reason | `:6936-6941` | `const shortPurse = campaign.dinarii < option.cost;` `const disabled = option.trainedThisCycle \|\| shortPurse;` `const reason = option.trainedThisCycle ? 'Already trained this cycle' : …` |
| train button | `:6953-6968` | native `<button type="button" data-testid={\`arena-train-${option.fighterKey}\`} disabled={disabled} title={reason} …>`; label `option.trainedThisCycle ? 'Trained this cycle' : \`Train · ${option.cost} DA (+${option.xpGain} XP)\`` — text, not colour-only, no local cost/XP table |
| Roll-Call | `:6595`, `:6648`, `:6771` | `const ledger = arenaLedger(campaign);`; `{entry.trainedThisCycle && (… '· trained this cycle')}`; living list from the same engine |
| Roll of Honour | `:6821-6824` | `arenaLegendBoard(campaign)`, `arenaFallenKeySet(campaign)`, fallen byname map from `campaign.arenaFallen` |
| Wall of Names | `:6983` | `const fallen = campaign.arenaFallen ?? [];` |
| Ludi Cursus entrants | `:794` | `const raceEntrants = listRaceEntrants(campaign);` — recomputed each render |
| Cursus selection fallbacks | `:875-886` | `championEligible = cursusActive && raceEntrants.some(e => e.key === championKey)`; `selectableRaceEntrants` (champion-only in an active series) / `selectedRaceEntrant` falls back to the first living option / `cursusSuccessors` = remaining entrants / `selectedSuccessorKey` falls back to the first successor |
| entrant select + launch | `:5863`, `:5872-5876`, `:5947-5950` | empty state when `selectableRaceEntrants.length === 0`; `<select>` maps `selectableRaceEntrants`; launch `disabled={!selectedRaceEntrant \|\| campaign.dinarii < 60 + raceWager \|\| (cursusActive && !championEligible)}` and calls `onStartRace(selectedRaceEntrant.key, …)` — only an engine-returned (living) key can be submitted |

No component copies the cap or the removal rule: a grep of `src/components/` and `src/App.tsx` for
`ARENA_TRAINING_LIMIT`, `.slice(0, 64)`, `removeFallenHouseFighter`, `normalizeArenaTraining`, `Iteration 4`,
`killed by a hazard` returns **no matches**.

Why the engine fixes surface through these reads (proved independently in t6, report §2):

- **RF-1** — after settlement the fallen pet/slave is absent from `pets`/`slaves`, `arenaTrainingOptions` no
  longer offers it and `trainArenaFighter` refuses with the same state reference; `arenaLedger` (which walks the
  living roster) stops listing it, so Training Yard, Roll-Call and Roll of Honour drop it in the same render;
  `recordArenaFallen` still adds the Wall snapshot, which `campaign.arenaFallen` already renders. Player-visible
  consequence: the fallen fighter simply stops being listed/trainable and appears on the Wall. No new surface.
- **RF-2** — `arenaTrainingOptions` returns an option for each of 66 living fighters, with
  `trainedThisCycle: last[fighterKey] === campaign.cycle` true for every one after training; the existing button
  therefore stays disabled reading "Trained this cycle" with title "Already trained this cycle" instead of
  reverting to an enabled "Train · …" and charging a second time. Trained counts survive reload
  (t6 `probe-save.ts`: 64 living markers after a 67-marker fixture, deep-equal to `normalizeCampaign`). The
  Roll-Call "· trained this cycle" marker is the same engine field. No local counter exists to go stale.
- **RF-3** — `listRaceEntrants` excludes the hazard-dead, so `:794` no longer contains them; the `<select>`
  (`:5872-5876`) and the successor list (`:880-886`) are filtered from `raceEntrants`, a previously selected
  dead entrant is dropped by the `find(...) ?? selectableRaceEntrants[0] ?? null` fallback, and
  `championEligible` turns false for a dead champion while `cursusSuccessors` offers the remaining living entrants. A dead
  champion's `startRace` is refused by the engine with "… can no longer run. Nominate a successor before Round N."
  and `nominateCursusChampion` succeeds (t6 `probe-rf3.ts`). No new surface needed; the existing select is
  text-labelled and the launch button's existing disabled condition still applies.

Legibility at the moment of choice is therefore preserved: each affected choice is either removed from the list
(dead fighter no longer offered; dead racer no longer selectable) or shown disabled with a reason and a text
label ("Trained this cycle"), through existing UI, not a new modal or copy string. No irreversible action was
added, so no new Rite of Consequence flow is warranted.

## 3. Gating, shortcuts, accessibility — unchanged (no UI edit)

Re-read on the current tree:

- `PolityView.tsx:1476` and `:1869` — arena entry behind `canAccessStageFeature(campaign, 'polity_arena')`.
- `:5361` — the "Ludi Cursus" tab is added only when `canAccessStageFeature(campaign, 'ludi_cursus')`.
- `:5435`, `:5474`, `:5570` — Cursus hub card and panel gated the same way (omitted when locked, not shown
  disabled).
- `App.tsx:2159`, `:2165`, `:2187`, `:2224` — global M / F5 / Esc / P shortcuts still present in the keydown
  handler; t4's file mtime predates its window (see §4) and none of its diff hunks touch these lines.
- Accessibility: every relevant control is the pre-existing native `<button>`/`<select>` with a text label and
  `title`; nothing was added or restructured by t4, so no focus, label, contrast or keyboard regression can be
  attributed to it.

## 4. Scope audit — t4 wrote only the two identical logs

- Files attributed to t4: `docs/reviews/improvement-sprint-4/04-ui.md` (mtime 22:01:07) and
  `docs/reviews/improvement-sprint-4/impl-ui.md` (22:01:22), byte-identical. No `src/components/**`, `src/App.tsx`,
  `src/game/**`, `server.ts`, `DOCUMENTATION.md`, `tests/e2e/**`, `package.json`, `package-lock.json` edit is
  claimed by t4 or attributable to it.
- **Shared-tree UI diff is peer work, not t4.** `git diff --stat -- src/components src/App.tsx` shows 11 modified
  files (448 insertions / 78 deletions) that were already dirty from concurrent peer streams (t2/t6 recorded them
  as peer; `impl-docs.md:4` notes peers were editing). Corroboration on the current tree:
  - File mtimes of all modified UI files: DomusCeremony3D 20:56:27, CodexView 21:02:06, MadchenOperationsPanel
    21:06:52, PolityView 21:08:27, CivicRolePanel 21:22:41, ImperiumWorld3DView 21:29:32, CouncilView 21:30:45,
    OfficePracticesPanel 21:31:29, App.tsx 21:31:10 — all **before** the SYSTEMS files (21:41–21:42) and t4's
    window (≈21:48–22:01:22); CombatArena3D 22:02:46 and EugenicsExperiment3D 22:21:40 are **after** t4's log was
    written. None falls inside t4's window. (Mtimes are corroboration, not proof of authorship.)
  - Diff topics are the peers' streams: `PolityView.tsx` hunks = Mädchen First Blood (`madchenBloodRites`
    import, `onEnterMadchenBloodRite`, "Ludi Unterkind" copy, `madchenFirstBloodOpponent`) — nothing about
    training, fallen retinue or hazard death; `CombatArena3D.tsx` = `arenaVerdictCamera`, eugenics heir art,
    `forceContextLoss`, `reaction: 'laugh' | 'cheer'` (peer arena-spectacle/eugenics work);
    `App.tsx` = `spendArenaDestabilisation`, `chanceryVeil`, `madchenFirstBloodOpponent`,
    `'madchen-blood-rites'` mission wiring.
  - No file under `src/components/**` or `src/App.tsx` mentions any Iteration 4 symbol/string (grep above).
- t4's claimed `npm test` 2428 / 2424 / 4-fail state is the expected mid-sequence snapshot (the four
  docParityRegistry pins DOCS later re-pinned); it is not evidence of a UI regression.
- No commit: HEAD remains `ba28d8e2d8a83f7765f87ee1c0d882ef7810f59b`; working tree still 95 status entries.

## 5. Gates re-run by this review (combined tree, 22:34–22:36 CET)

| Command | Exit | Observed |
|---|---|---|
| `npm run lint` | **0** | `tsc --noEmit`, no diagnostics (`/tmp/i4-verify/r8-lint.log`) |
| `npm test` | **0** | `ℹ tests 2431` / `ℹ pass 2431` / `ℹ fail 0` / `ℹ cancelled 0` / `ℹ skipped 0`, duration 23392 ms (`/tmp/i4-verify/r8-test.log`) |
| `npm run build` | **0** | `✓ built in 2.01s` (`/tmp/i4-verify/r8-build.log`) |

HEAD `ba28d8e2d8a83f7765f87ee1c0d882ef7810f59b` before and after. The build emitted only Vite's chunk-size
advisory (pre-existing note, non-failing). Full results match t6's final gates (2431/2431, ≤1 h earlier).

## 6. Findings and observations

**Findings requiring revision: none.** Blocking findings: none.

| ID | Severity | Observation | Action |
|---|---|---|---|
| O-1 | INFO | The shared UI diff (11 files) belongs to peer streams, not t4; attribution rests on mtimes outside t4's window, diff topics and the absence of Iteration 4 symbols in `src/components`/`App.tsx`. | None; integrator should keep attributing those files to their peer owners. |
| O-2 | INFO (pre-existing a11y) | The Training Yard's disabled reason is carried by a `title` attribute on a `disabled` native button; some browsers/keyboards do not surface tooltips on disabled controls. The visible label "Trained this cycle" still communicates the state, and the whole block is untouched by t4. | No change required this iteration; consider `aria-describedby`/visible hint if the yard is revisited (RF-4/5/6 UI work). |
| O-3 | INFO | `04-ui.md` and `impl-ui.md` duplicate the same 100-line log (same for `03-systems`/`impl-systems`, `05-docs`/`impl-docs`), resolving the contract's log-name ambiguity. | Integrator's call; harmless. |
| O-4 | INFO (residual risk) | The no-op is judged by code read of the four read paths + engine probes from t6; no browser/E2E pass exists (t6's tier-1 attempt was environment-blocked on CDP timeouts, 7/126 executed, 0 PASS). | Not a UI finding; rerun E2E in a quiet/CI environment before release. |

## 7. Acceptance checklist (t8)

- [x] Contract is a sanctioned no-op (`§3`: no UI obligation for RF-1/RF-2/RF-3; t4 forbidden to edit UI).
- [x] No-op justified: required anchors present and all reads are pure engine reads; no local cap/formula;
      consequence legible through existing lists/labels/disabled states; gating and shortcuts intact.
- [x] Scope clean: t4 wrote only `04-ui.md` and `impl-ui.md`; no engine/server/docs edit by the implementer;
      peer UI diff distinguished and unrelated.
- [x] Gates re-run green: lint 0, test 0 (2431/2431), build 0.
- [x] Report written only in `docs/reviews/improvement-sprint-4/review-ui-r1.md`.
- [x] Not verified: real-browser/E2E rendering of the affected panels (environment-blocked, O-4); live LLM
      endpoints (out of scope, not called).

**Verdict: pass** — t4 satisfies its UI contract as a documented no-op; no revision required.
