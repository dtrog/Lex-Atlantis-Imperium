# Iteration 4 — Implementation log (UI): no contract UI obligations

> **Filename note:** the t4 assignment names this log `impl-ui.md`; the contract (`02-iteration-contracts.md` §3/§5) and its definition of done name the UI log `04-ui.md`. Both files in `docs/reviews/improvement-sprint-4/` hold identical content, so either reference resolves (same convention as SYSTEMS' `03-systems.md` / `impl-systems.md`).

- **Task:** `t4` — Implementation (UI): Iteration 4 finding surfaces (if contracted)
- **Author:** ui-engineer (team `lex-iteration-4`), attempt `fb348a0a-72f6-4c76-9b89-35de795b0ccc`
- **Contract:** `docs/reviews/improvement-sprint-4/02-iteration-contracts.md` §3 ("UI obligations — none; t4 is a documented no-op") + §5 ownership map
- **Accepted findings this iteration:** RF-3, RF-1, RF-2 (all P1). RF-4, RF-5, RF-6, RF-7 are deferred and therefore carry no obligation.
- **Verdict:** **Documented no-op.** `No UI change required — engine reads suffice`
- **Product UI files changed by this task:** **none**. `src/components/**` and `src/App.tsx` were not edited, not formatted and not reordered. The only files written are this log and its identical `impl-ui.md` copy.
- **Workspace:** `HEAD = ba28d8e2d8a83f7765f87ee1c0d882ef7810f59b` unchanged; shared working tree remains dirty from other streams (pre-existing `src/App.tsx`, `src/components/PolityView.tsx` etc. modifications belong to those streams, not to this task). No commit, add, stash, checkout or reset was run.

## 1. Contract check — anchors re-read post-SYSTEMS

All line numbers below were re-read on the post-SYSTEMS working tree (contract-time numbers in brackets where they differ).

### 1.1 Training Yard — derived entirely from `arenaTrainingOptions(campaign)`

| Anchor | Source | What it proves |
|---|---|---|
| `src/components/PolityView.tsx:103` | `import { arenaTrainingOptions } from '../game/arenaTraining';` | The panel imports the engine helper; no local cost/XP/cap table. |
| `src/components/PolityView.tsx:6925` [contract: 6925] | `const trainees = arenaTrainingOptions(campaign);` | Trainee list is a pure read; no local counter, no hard cap, no eviction. |
| `src/components/PolityView.tsx:6936-6941` | `const shortPurse = campaign.dinarii < option.cost;` / `const disabled = option.trainedThisCycle \|\| shortPurse;` / `const reason = option.trainedThisCycle ? 'Already trained this cycle' : shortPurse ? 'Not enough DA' : \`Train for ${option.cost} DA\`;` | `trainedThisCycle` and disabled state come from the option the engine built; invalid actions stay disabled with a reason tooltip. |
| `src/components/PolityView.tsx:6953-6968` | `<button type="button" data-testid={\`arena-train-${option.fighterKey}\`} disabled={disabled} title={reason} …>` (`:6955` testid, `:6956` disabled, `:6957` title) | Native button: keyboard reachable, labelled, reason in `title`. |
| `src/components/PolityView.tsx:6965-6967` | `{option.trainedThisCycle ? 'Trained this cycle' : \`Train · ${option.cost} DA (+${option.xpGain} XP)\`}` | Label is text (not colour-only) and driven by the engine flag. |
| `src/game/arenaTraining.ts:127-146` (POST-SYSTEMS) | `export function arenaTrainingOptions(campaign: CampaignState)` … `trainedThisCycle: last[fighterKey] === campaign.cycle` (`:144`) | Engine iterates `trainingCandidates(campaign)` (`:84`) over the living roster with **no 64 cap** and keeps the per-fighter `last[key] === cycle` read. So at a 65+/66-fighter roster the trained fighter's option is still returned with `trainedThisCycle: true` and the button stays `Trained this cycle`. |

Grep over `src/components/` and `src/App.tsx` for `ARENA_TRAINING_LIMIT`, `slice(0, 64)` and `.slice(0,64)` returns **no matches** — no component copies the 64 cap or the eviction rule.

### 1.2 Roll of Honour / Wall of Names / Roll-Call — pure engine reads, no local roster cache

| Anchor | Source | What it proves |
|---|---|---|
| `src/components/PolityView.tsx:100` | `arenaLegendBoard,` import from the arena honours engine | Board is engine-computed. |
| `src/components/PolityView.tsx:6821-6822` | `const board = arenaLegendBoard(campaign);` / `const fallenKeys = arenaFallenKeySet(campaign);` | Roll of Honour (Wave 33) derives both the career list and the fallen predicate per render. |
| `src/components/PolityView.tsx:6823-6825` | `const fallenByKey = new Map((campaign.arenaFallen ?? []).map((entry) => [entry.fighterKey, entry]));` | Fallen byname snapshot is read from the wall; no cached list. |
| `src/components/PolityView.tsx:6836-6842` | `const fallen = fallenKeys.has(career.fighterKey);` … | Fallen styling/`†`/`· fallen` vs live boon uses the engine set; text + glyph, not colour-only. |
| `src/components/PolityView.tsx:6983-6984` | `const fallen = campaign.arenaFallen ?? [];` / `const legacyFervor = arenaFallenFervor(campaign);` (`:6987` `data-testid="arena-fallen"`) | Wall of Names (Wave 38) renders directly from the saved wall. |
| `src/components/PolityView.tsx:6595` | `const ledger = arenaLedger(campaign);` | The Ludus Roll-Call (Wave 39) is a pure read of `arenaLedger` (`src/game/arenaLedger.ts:56`). |
| `src/components/PolityView.tsx:6648-6650` | `{entry.trainedThisCycle && (<span …>· trained this cycle</span>)}` | Roll-Call's trained marker is the engine entry field, text-labelled. |

Consequence after SYSTEMS: RF-1 removes a fallen house fighter from the roster (`removeFallenHouseFighter`, `src/game/strategyEngine.ts:3754`), so `arenaLedger` / `arenaTrainingOptions` / `listRaceEntrants` stop offering them and these panels follow automatically; RF-2 leaves every living fighter's marker in `campaign.arenaTraining`, so the Roll-Call marker and the Training Yard button remain truthful at 65+ roster. No component change is needed for either.

### 1.3 Ludi Cursus racing panel — entrants are a pure engine read

| Anchor | Source | What it proves |
|---|---|---|
| `src/components/PolityView.tsx:794` | `const raceEntrants = listRaceEntrants(campaign);` | Every render recomputes the entrants from `listRaceEntrants` (`src/game/raceEngine.ts:310`). |
| `src/components/PolityView.tsx:875-886` | `championEligible` / `selectableRaceEntrants` / `selectedRaceEntrant` (fallback `?? selectableRaceEntrants[0] ?? null`) / `cursusSuccessors` / `selectedSuccessorKey` (fallback to first successor) | If the previously selected racer was removed by a hazard (`removeRacerEntity` in `resolveRace`), the selection falls back to a living entrant; a removed champion makes `championEligible` false and the successor list comes from the remaining entrants. |
| `src/components/PolityView.tsx:5863, 5872-5876, 5882-5891` | `selectableRaceEntrants.length === 0` empty state; `<select value={selectedRaceEntrant?.key ?? ''}>` over `selectableRaceEntrants`; stats read from `selectedRaceEntrant` | The racing panel offers only living, eligible entrants returned by the engine; no local entrant cache. |
| `src/components/PolityView.tsx:5947-5950` | `disabled={!selectedRaceEntrant \|\| campaign.dinarii < 60 + raceWager \|\| (cursusActive && !championEligible)}` / `onStartRace(selectedRaceEntrant.key, …)` | Invalid race launch stays disabled; the existing disabled-state / tooltip behaviour is untouched. |

Consequence after SYSTEMS: RF-3 calls `removeRacerEntity(..., 'killed by a hazard at the Ludi Cursus')` for each hazard death in `resolveRace`, so the hazard-killed racer disappears from `listRaceEntrants` and therefore from the racing panel's select and successor lists, and the Cursus successor flow becomes reachable. No component change is needed.

## 2. Item-by-item record

| Item | UI obligation in contract | UI behaviour before | UI behaviour after (no UI edit) | Files | In-game route to see it |
|---|---|---|---|---|---|
| RF-3 Ludi Cursus hazard deaths | **No** | A racer killed by a hazard stayed in `listRaceEntrants`, so the racing panel kept offering the dead racer (and a dead champion blocked the next Cursus round). | `resolveRace` removes the hazard dead; `raceEntrants` (`PolityView.tsx:794`) no longer includes them, so the select/successor lists (`:5863`, `:5872-5876`, `:5688`) and `championEligible` (`:875`) simply stop offering them. | none (reads `src/game/raceEngine.ts`) | Polity → Arena card ("3D Arena & Stock" → Open Arena, `PolityView.tsx:1869-1875`) → Arena sections tab **Ludi Cursus** (or **All details**) → Ludi Cursus panel (`:5570`) → entrant select / successor select. |
| RF-1 Dead retinue fighters still active on regular cards | **No** | A fallen retinue fighter stayed on the roster after a regular `gladiator_games` card, so Training Yard, Roll-Call and the Roll of Honour boon kept treating them as live. | `applyArenaOutcomePost` removes the fallen fighter (`removeFallenHouseFighter`); the Training Yard list (`:6925`), Roll-Call (`:6595`) and Roll of Honour boon (`:6836-6872`) stop listing them; the Wall (`:6983`) gains its snapshot entry as before. | none (reads `src/game/strategyEngine.ts`, `arenaTraining.ts`, `arenaLedger.ts`, `arenaFallen.ts`, `arenaHonour.ts`) | Polity → Arena → **Fight Card** / **All details** → Training Yard (`data-testid="arena-training"`), Ludus Roll-Call (`arena-roll-call`), Roll of Honour (`arena-roll-of-honour`), Wall of Names (`arena-fallen`). |
| RF-2 64-key training double charge | **No** | At 65+ living fighters the oldest same-cycle marker was evicted, so a fighter already trained this cycle had `trainedThisCycle: false` and an enabled `Train · …` button again. | `trainArenaFighter` never evicts a living marker and `normalizeArenaTraining(value, campaign)` is roster-aware; `arenaTrainingOptions(campaign)` returns every living fighter with the truthful `trainedThisCycle`, so at 66 fighters a trained fighter's button stays `Trained this cycle` (disabled, title `Already trained this cycle`). | none (reads `src/game/arenaTraining.ts:127-146`) | Polity → Arena → **Fight Card** / **All details** → Training Yard → train a fighter once, then confirm that fighter's button reads `Trained this cycle` and is disabled even with 66 living trainees. |
| RF-4, RF-5, RF-6, RF-7 | Deferred (not in this iteration's UI contract) | — | — | — | — |

### Manual verification steps (UI surface, no code change to exercise)

1. `npm run dev`, open the printed URL, start or load a campaign at the stage that unlocks the arena (`canAccessStageFeature(campaign, 'polity_arena')`; Ludi Cursus additionally `ludi_cursus`).
2. Open **Polity** → **3D Arena & Stock** card (**Open Arena**) → the Arena sections tablist (`role="tablist"`, `aria-label="Arena sections"`).
3. **RF-1:** choose **Fight Card** or **All details**; note a pet/slave/consort/heir in the Training Yard and Roll-Call; run a regular Gladiator Games card in which that fighter falls; after settlement confirm the fighter no longer appears in Training Yard / Roll-Call, appears on the Wall of Names (`data-testid="arena-fallen"`) with the expected snapshot, and is not offered by the training buttons or race select.
4. **RF-2:** with more than 64 trainable living fighters (65 slaves + active tamed pet = 66), open Training Yard and train every fighter once; confirm every button reads `Trained this cycle`, is disabled, and its `title` is `Already trained this cycle`; reload the page (autosave) and confirm the same state and that dinarii were charged once per fighter.
5. **RF-3:** choose **Ludi Cursus** (or **All details**); enter a racer, enable hazards, run the race until a racer is killed by a hazard; confirm the dead racer is no longer in the entrant select nor the successor select; in an active Cursus with a fallen champion confirm the successor select appears and `Proclaim` / `Start race` remain reachable for a living successor.
6. Confirm the existing global shortcuts still work throughout: F5 quick-save, M mute, P / Esc pause, 1–4 / Space in tactical combat (`src/App.tsx:2159, 2165, 2187, 2224, 2234-2262`). These handlers were not touched.

## 3. Gating, labels and shortcuts — unchanged

No component was edited, so by construction no test id, label, `disabled` rule, stage gate or global shortcut changed. Re-read anchors confirm the gates still wrap the panels:

- `src/components/PolityView.tsx:1476` and `:1869` — arena entry gated by `canAccessStageFeature(campaign, 'polity_arena')`.
- `src/components/PolityView.tsx:5361` — the `Ludi Cursus` Arena tab is only added when `canAccessStageFeature(campaign, 'ludi_cursus')`.
- `src/components/PolityView.tsx:5435, 5474, 5570` — Cursus hub card and panel both gated by `canAccessStageFeature(campaign, 'ludi_cursus')` (stage-locked surfaces are omitted, not shown disabled).
- `src/App.tsx:2144-2263` — global keyboard bindings (M `:2159`, F5 `:2165`, Esc `:2187`, P `:2224`, 1–4/Space in tactical combat `:2234-2262`) untouched.
- No irreversible action was introduced, so no Rite of Consequence wiring was needed or changed.

No genuine contradiction with `02-iteration-contracts.md` §3 was found: the engines' corrected roster/training state is read directly by the existing components, so the panels follow without UI work.

## 4. Verification commands (run by t4 on the shared tree)

| Command | Exit | Observed result |
|---|---|---|
| `npm run lint` (`tsc --noEmit`) | 0 | Clean, no diagnostics. |
| `npm run build` | 0 | `✓ built in 3.33s` (Vite production client build). |
| `npm test` | 1 | `ℹ tests 2428 / ℹ pass 2424 / ℹ fail 4`. The 4 failures are **only** the pre-existing DOCS-owned doc-parity source pins in `src/game/docParityRegistry.test.ts`, inherited from the SYSTEMS stage and assigned to DOCS by `02-iteration-contracts.md` §4/§5: `doc parity: arena-diplomacy-impressions`, `doc parity: arena-wounds-sand-remembers` (two assertions, `docParityRegistry.test.ts:7097` etc.), `doc parity: arena-training-yard`. They assert the old source text that SYSTEMS intentionally changed and that DOCS must re-pin (plus the Wave 86 doc bullet). **No logic, engine or UI test fails.** |

Note on sequencing: the contract order is SYSTEMS → UI (no-op) → DOCS → verification. At the moment t4 runs, DOCS has not yet edited the parity pins, so the full suite cannot be green yet; t3 recorded the same 2428/2424/4 state and the contract assigns those four pins to DOCS (t5), with the verifier (t6) proving `npm test` exit 0 afterwards. t4's own scope (no product change, no UI test) contributes zero failures and fixes nothing out of scope.

## 5. Tree audit for t4

- Files written by t4: `docs/reviews/improvement-sprint-4/04-ui.md` and the identical `docs/reviews/improvement-sprint-4/impl-ui.md` (the contract log and the assignment-named copy; see filename note at top).
- `src/components/**`: not modified by t4. `src/App.tsx`: not modified by t4. `src/game/**`: not modified by t4. `server.ts`, `DOCUMENTATION.md`, `tests/e2e/**`, `package.json`, `package-lock.json`: not modified by t4.
- No new dependencies. No commit, add, stash, checkout, reset or branch operation. `HEAD` still `ba28d8e2d8a83f7765f87ee1c0d882ef7810f59b`.
- Contract §3 requirement 3 satisfied: checked anchors recorded above and the sentence **"No UI change required — engine reads suffice"** recorded.
