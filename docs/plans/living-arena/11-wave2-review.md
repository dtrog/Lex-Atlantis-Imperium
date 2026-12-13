# 11 · Independent Review — Wave 2: The Purse and More Voices

> **Reviewer:** `wave2-reviewer` (independent verification; **no source or test edits were made**)
> **Reviewed:** the uncommitted Wave 2 working tree at HEAD `c19f385` + the full diff (19 modified files + 5 new files, `+1749 / −55`), against `docs/plans/living-arena/08-wave2-spec.md` and `docs/plans/living-arena/09-wave2-integration-report.md`, plus `CLAUDE.md` and the Wave 1 `06-review-report.md` findings that Wave 2 was meant to close.
> **Date:** 2026-12-13
> **Re-reviewed:** 2026-12-13, after the four release fixes (§6). Source now **1097/1097**, lint/build green.
> **Verdict:** **PASS** — all four release conditions from the first review are verified closed; only the two explicitly accepted LOW residuals and two INFO nits remain (§6).

---

## 1. Verification runs

| Command | Result |
| :--- | :--- |
| `npm run lint` (`tsc --noEmit`) | **exit 0**, no diagnostics |
| `npm test` (`tsx --test src/game/*.test.ts`) | **exit 0** — tests 1097 / pass 1097 / fail 0 (~3.6 s) |
| `npm run build` (`vite build`) | **exit 0** — 172 modules; only the pre-existing >500 kB chunk advisory |
| E2E | **not run / not added.** No `tests/e2e/*` file references `arena-wager`, `alliance_offer` or `npc_scandal` (grep, 0 hits). The wager dock is unit-reachable only through component inspection; see T-3. |

Runtime reproductions were written as out-of-tree `/tmp` scripts (not committed, nothing in the repo was modified). They cover: a real gladiator wager lifecycle through `applyCombatOutcome`; the F1-R backed-lane refresh through `refreshTradeRoutes`; a real `advanceGlobalCycle` counter→tribute chain; and a concurrent-war backing probe. Outputs are quoted in the findings.

**Re-review runs:** `npm run lint` exit 0, `npm test` **1097/1097 pass**, `npm run build` exit 0. The concurrent-war probe now plans **no** second war while the first is live (`war2 planned at cycle 6 while war1 pending: undefined`), and the backed-lane probe is unchanged (`r_aggressor:true r_defender:false r_both:false r_other:true`).

The diff was inspected in full: `src/App.tsx`, `src/components/CombatArena3D.tsx`, `src/game/arenaWager.ts` (+test), `src/game/types.ts`, `src/game/strategyEngine.ts` (+test), all touched `src/game/livingWorld/**`, `src/game/livingWorldWave2.test.ts`, the two living-world test files, the docs, `DOCUMENTATION.md` and `src/game/docParityRegistry.ts` (+test).

---

## 2. Acceptance — Wave 2 §6 and the seven review areas

Legend: **PASS** = code + executed test demonstrate the item; **PARTIAL** = code present and tested at a weaker level than the item, or a reachable edge contradicts it; **FAIL** = reproducible violation or missing implementation.

### 2.1 §1 Arena wagers — "The Purse and the Odds"

| # | Item | Status | Evidence |
| :-- | :-- | :-- | :--- |
| W-1 | Stakes: integer DA, `25 ≤ amount ≤ 500`, `amount ≤ floor(dinarii × 0.25)` | **PASS** | `arenaWager.ts:40` (`WAGER_LIMITS`), integer gate `:196-204`, min `:205-213`, max `:214-222`, share cap `:114-118,223-234`. Tests `arenaWager.test.ts:245-288` (incl. `floor` edge 24/25/250/251). |
| W-2 | One wager per bout, durable on `CombatState`, before any action; mission/phase/turn gates | **PASS** | `arenaWager.ts:140-186`; `CombatState.arenaWager` `types.ts:1912-1919`; gates tested `arenaWager.test.ts:196-243`. |
| W-3 | Odds formulas + clamps, NaN-safe and finite | **PASS** | win `clamp(0.80 + 0.70 × ratio, 1.40, 3.50)` `arenaWager.ts:88-106`; spectacle `clamp(1.60 + 0.15 × (livingEnemies − 1) + 0.45 × elite, 1.60, 2.40)` `:95-103`; `finite()` shields `:55-57`. Tests `arenaWager.test.ts:103-194` (both clamps, dead units, empty/NaN/Infinity). |
| W-4 | Spectacle market pays only on a graded `spectacle >= 65` | **PASS** | floor `arenaWager.ts:47`, settle branch `:298-305`; test `arenaWager.test.ts:328-343` (65 pays, 64 and ungraded do not). |
| W-5 | Payout `round(amount × odds)` exactly once; losing stake stays lost; `settled` guard | **PASS** | deduction only on placement `arenaWager.ts:240-256`; payout `:307-316`; guard `:288-296`; tests `:310-326,345-362,389-407`. Probe: stake 100 at 1.4 → payout 140; second settle → 0, treasury unchanged, `settled: true`. |
| W-6 | Mid-bout save is safe | **PASS** | `arenaWager` is plain data on `CombatState`; save deep-clones the whole combat (`saveSystem.ts:1383,1505`) and `isValidCombatState` accepts it (`livingWorldWave2.test.ts:358-383`, JSON round-trip `arenaWager.test.ts:389-407`). *Caveat under F-6 (no field sanitisation on load).* |
| W-7 | App wiring: handler, prop, settlement before summary, toast | **PASS** | handler `App.tsx:1169-1183`; prop `:3208`; settlement after `applyCombatOutcome`/`settleArenaChallenge` and before the summary diff `:1206-1221`; `dinariiEarned` at `:1233` includes the payout; toast `:1243`. Probe ordering: fixed purse +85 and purse payout +140 both land in the summary delta. |
| W-8 | Dock: two markets, live odds, stake buttons, disabled over share, placed state, test ids | **PASS** | `CombatArena3D.tsx:988-1006` gates, `:2587-2714` dock; stakes `25/50/100/250` `:144`; ids `arena-wager` `:2589`, `arena-wager-win` `:2644`, `arena-wager-spectacle` `:2657`, `arena-wager-amount-<n>` `:2687`, `arena-wager-placed` `:2611`; over-share disable `:2676-2683`; inert without the prop `:2677-2679`. |
| W-9 | Placement is rejected without mutation | **PASS** | every rejection returns the same references/messages (`arenaWager.ts:140-234`); test `arenaWager.test.ts:202-203,228,240`. |
| W-10 | Spec's "three stake buttons (`25/50/100/250`)" | **PASS (spec typo)** | four values, four buttons — the values, ids and `max 500` all match the table; the spec undersells its own list. No code change needed; fix the spec wording. |

### 2.2 §2 Nation dispatch — `alliance_offer`

| # | Item | Status | Evidence |
| :-- | :-- | :-- | :--- |
| N-1 | Neutral-only eligibility (never hostile / subjugated / allied), `standing >= 20`, not at war with the Imperium | **PASS** | `nationAgency.ts:389-415`; threshold `:121`; filters `:395-400`; tests `livingWorldNations.test.ts:262-351` (stage, hostile/allied/subjugated, +19, at-war, pending). |
| N-2 | `magistrate+` gate; planner sits after tribute, before raid | **PASS** | `planNationDispatch` gate `nationAgency.ts:138-145`, ladder `:145-153` (favours: chain → tribute → alliance → raid → war). |
| N-3 | No duplicate/pending offer | **PASS** | pending-only guard `nationAgency.ts:399,1041-1052`; docs states the same rule (`living-world-dispatches.md:28`); test `:343-350`. A repeat after a lapse is possible by design (lapse also costs −5 standing), matching the docs. |
| N-4 | accept: 200 DA, stance `allied`, standing +15, Opposition −3 | **PASS** | `nationAgency.ts:431-444`; test `livingWorldNations.test.ts:371-384`. |
| N-5 | decline: standing −8, court stability −2, no stance change, free | **PASS** | `nationAgency.ts:445-455`; test `:386-396`. |
| N-6 | counter: 120 DA, standing +8, stance neutral, chains a tribute next cycle via `chainId` | **PASS** | `nationAgency.ts:456-466`; chain planner `:326-363`, dedupe `:365-372`; test `:429-476`; real `advanceGlobalCycle` probe: counter at cycle 5 → `tribute_demand` `wd_6_3_tribute_demand` with `chainId = wd_5_2_alliance_offer` at cycle 6, exactly one record. |
| N-7 | Exactly-once application | **PASS** | single resolver `model.ts:1320-1435` removes the dispatch from the live list; test `:386-393` (`deepEqual` state on the second answer). |
| N-8 | Lapse costs no dinarii and no stance change | **PASS** | `NATION_DISPATCH_LOGIC.alliance_offer` relation −5 only `nationAgency.ts:969-974`; binding `step.ts:208-218`; test `livingWorldNations.test.ts:478-502` (purse 900 untouched, stance neutral, −5 once). |

### 2.3 §3 Character dispatch — `npc_scandal`

| # | Item | Status | Evidence |
| :-- | :-- | :-- | :--- |
| S-1 | `citizen+` gate | **PASS** | `characterAgency.ts:202-220` (stage gate `:208`, C3 after C1); test `livingWorldCharacters.test.ts:382-386`. |
| S-2 | Two distinct agents; actant chosen for ambition/cruelty | **PASS** | pair loop `characterAgency.ts:431-455` (`target.id === actor.id` skipped), actor filter `:531-538`, target vulnerability `:540-546`; test `:421-452` (loops 80 worlds, asserts distinct + disposition ≥ 60). |
| S-3 | Severity `20–60`, deterministic | **PASS** | `characterAgency.ts:458` (`20 + (seed % 41)`); test `:421-452` asserts range and integer; normalizer clamps 0..100 `model.ts:611-621`. |
| S-4 | expose / blackmail / suppress deltas exactly as specified | **PASS** | `characterAgency.ts:470-507`; tests `:454-537` (Opposition +4/ethics +2/target −12/bond −10; +80 DA/+4 Shadow/+3 Suspicion/−8 loyalty; +10 loyalty/+8 bond/−2 ethics/+2 Opposition), second answer rejected. |
| S-5 | Missing-participant resolve/lapse safety | **PASS** | generic `missingTarget` note + partial apply (`model.ts:1376-1379`); test `:539-598` (vanished target answers "found nothing to act on", lapse without the target does not throw). |
| S-6 | One live story + three-cycle pair cooldown | **PASS (code) / untested (cooldown)** | `pendingScandal` `characterAgency.ts:548-553`; `scandalPairBlocked` `:555-571`; the one-live guard is exercised indirectly by the `blockScandals` fixture used by the W-9 tests (`:114-151,615,667`). **The pair cooldown has no direct assertion** — see T-3. |
| S-7 | Spec: ignore = TTL lapse (now the shipped −2 loyalty) | **PASS** | Spec amended to match the shipped consequence: "**ignore** is the TTL lapse: both named agents lose `2` loyalty; no coin moves" (`08-wave2-spec.md:81`), matching `characterAgency.ts:859-866`, `step.ts:237-257`, docs `living-world-dispatches.md:66,121` and test `livingWorldCharacters.test.ts:578-598,800-804`. No dinarii moves. First review's PARTIAL closed (F-4). |

### 2.4 §4.1 Backed-side lanes (F1-R)

| # | Item | Status | Evidence |
| :-- | :-- | :-- | :--- |
| F-1 | Unbacked war blocks every belligerent lane (pair included) | **PASS** | `nationAgency.ts:854-876`; `strategyEngine.ts:2407`; test `livingWorldNations.test.ts:789-816` (edited F1 test asserts `r_aggressor`/`r_both`/`r_defender` all severed and sums net/tax/resource against them). Probe: `r_both:false r_aggressor:false r_defender:false r_other:true`. |
| F-2 | Backing one side opens only that side's lanes; pair always blocked | **PASS** | Single war: `r_aggressor:true r_defender:false r_both:false r_other:true` (probe through `refreshTradeRoutes`); test `:850-943`. Multi-war closed: `interNationWarCoolingDown` now scans live `dispatches` as well as `history` (`nationAgency.ts:776-785`), the regression test `livingWorldNations.test.ts:733-764` proves a live unanswered war blocks a second declaration for four cycles, and the re-run probe plans no second war. First review's PARTIAL closed (F-1). |
| F-3 | Peace reopens everything | **PASS** | test `:930-936` (mediate + next `advanceGlobalCycle`); `atWarWith` is the sole gate `nationAgency.ts:854-870`. |
| F-4 | `strategyEngine` is a thin caller; order cannot be bypassed | **PASS** | predicate import `strategyEngine.ts:16-17`, single check `:2404-2410`, refresh `:2433`, cycle `:3744`; `establishTradeRoute` also reprices through the same predicate (`:2489`, next refresh). |
| F-5 | F1-R test is behavioural across `advanceGlobalCycle` | **PASS** | `livingWorldNations.test.ts:850-943` answers the real dispatch, walks `advanceGlobalCycle` and asserts the helper on the stepped state; the durable F1 test also asserts `refreshTradeRoutes` totals. |

### 2.5 Residual fixes (spec §4) and regression safety

| # | Item | Status | Evidence |
| :-- | :-- | :-- | :--- |
| R-1 | F5 telemetry reset in `startNewCampaign` | **PASS** | `App.tsx:724-732` clears `boutEvents`, `spectacleLedger`, `worldInboxOpen`; load path already clears the two streams `:614-615`. |
| R-2 | W-13 same-cycle ending fixture | **PASS** | `strategyEngine.test.ts:291-358` — behavioural through `advanceGlobalCycle`; asserts `evaluateEnding(state) === null`, world stepped (`lastStepCycle === 2`), dispatch `lapsed`, `endingReached === null`, dominance crossed below 85, and the next cycle exiles. Order in production is `applyEndingState` → `stepLivingWorld` (`strategyEngine.ts:3856-3885`). |
| R-3 | F6 drawer backdrop (§4.4) | **PASS** | `WorldDispatchInbox.tsx:116` is now `aria-modal="true"`; the one-click backdrop close is unchanged (`:108-113`). First review's FAIL closed (F-2). |
| R-4 | Existing arena fixed-purse/grade behaviour unchanged | **PASS** | `combatEngine.ts` untouched; probe: fixed purse +85 and wager +140 both land, `dinariiEarned` 225; no double payout. Existing `arenaDocParity.test.ts`/`spectacleGrade.test.ts` green. |
| R-5 | Living-world exactly-once, caps and lapse discipline | **PASS** | `step.ts:99-119` caps, single resolver, `expireDispatches` `:131-170`; all Wave 1 + Wave 2 tests green. |
| R-6 | Demo walkthrough untouched | **PASS** | demo gladiator step resolves through the demo engine (`demoWalkthrough.ts:1000-1058`), never `handleConcludeCombat`; `demoWalkthrough.test.ts` green; the arena dock is inert without `onPlaceWager` in demo contexts, and actions already set `lastActionSeq` before any demo frame. |
| R-7 | Stage gating / autosave / load | **PASS** | new kinds are generated only at magistrate+ / citizen+ (`nationAgency.ts:142`, `characterAgency.ts:208`); autosave includes `combat` (`App.tsx:571-575`) and the save payload deep-clones it (`saveSystem.ts:1505`); unit round-trip green. No new App gate was needed. |
| R-8 | No double settlement / deduction; no NaN path in the engines | **PASS** | `settled` guard `arenaWager.ts:288-296`; stake deduction only in the success branch `:240-256`; all numeric reads pass through `finite()` `:55-57,115-118,307-309`; tests `arenaWager.test.ts:169-194,364-387`; settlement is the only money path and `App.tsx:1213-1221` runs it once before nulling `combat`. **Caveat F-6** for the dock's render of a hand-edited save. |

### 2.6 Test quality

| # | Item | Status | Evidence |
| :-- | :-- | :-- | :--- |
| T-1 | New tests assert behaviour (not just shape) | **PASS** | `arenaWager.test.ts` (17 tests: every documented rejection, odds clamps, both markets, lose/win, settle-once, NaN, save round-trip); `livingWorldNations.test.ts` (4 N3 tests + F1-R), `livingWorldCharacters.test.ts` (4 C3 tests), `livingWorldWave2.test.ts` (6 normalizer/schema tests), `strategyEngine.test.ts` (1 W-13). Assertions compare exact deltas, purses, stances, severance lists and totals. |
| T-2 | No weakened assertions; the integrator's `livingWorldNations.test.ts` edit keeps its intent | **PASS** | The only changed block is the F1 test (`:766-816`): the old assertion that only `r_both` is inactive was replaced by an explicit `['r_aggressor','r_both','r_defender']` severance list plus net/tax/resource sums over exactly those lanes. The original intent ("a severed lane pays no net, no AMS tax and no resource") is preserved and strengthened; the pair lane remains in the assertion. The other fixture edit (`blockScandals`) adds an unrelated pending dispatch so C2/C6 stay reachable; it weakens nothing. |
| T-3 | Coverage gaps | **PARTIAL** | (a) `scandalPairBlocked` (3-cycle pair cooldown) has no direct test; (b) no E2E for the wager dock or the two new inbox kinds; (c) the backed-side branch is asserted through the helper, not through `refreshTradeRoutes`/`isTradeRouteBlocked` (this review probed it manually — it works). Not blocking, but (c) would have caught **F-1**. |

### 2.7 Docs / parity

| # | Item | Status | Evidence |
| :-- | :-- | :-- | :--- |
| D-1 | Arena wager section matches the engine | **PASS** | `docs/arena-breeding-gambling.md:168-176` states both formulas, the clamps, the 25–500/25 % limits, the `65` floor, and `round(stake × locked odds)`; pinned by registry row `docParityRegistry.ts:63-78` + checks `docParityRegistry.test.ts:87-105`. |
| D-2 | Living-world eight-kinds / alliance / scandal sections match the engine | **PASS** | `docs/living-world-dispatches.md:9` (eight kinds), `:42-52` (alliance eligibility, chance formula, three answers, chain, −5 lapse), `:56-66` (scandal dispositions, 20–60, three answers, lapse); `NATION_DISPATCH_LOGIC`/`CHARACTER_DISPATCH_LOGIC` and the planners match line-for-line; registry row `docParityRegistry.ts:232-247` + checks `:259-285`. Cross-doc summaries match (`DOCUMENTATION.md:64,74,120`; `feature-overview-good-and-evil.md:126,169,171`; `gameplay-complete-guide.md:376`; `family-relationships.md:133`). |
| D-3 | Registry rows are real | **PASS** | Both rows point at real docs and real owners; patterns/includes resolve against the current doc text; `docParityRegistry.test.ts` (part of `npm test`) green. The earlier gap (docs/registry not accounted for in the integration report) is closed: `09` §2/§4.3 now record the follow-up docs pass (F-3). |

---

## 3. Findings, ranked

Status after the re-review: **F-1 RESOLVED**, **F-2 RESOLVED**, **F-3 RESOLVED**, **F-4 RESOLVED**, **F-5 ACCEPTED (non-blocking)**, **F-6 ACCEPTED (non-blocking)**, **F-7 INFO (accepted)**, **F-8 INFO (open spec nit)**. The original analysis is kept below for the record; each heading carries its re-review status.

### F-1 — MEDIUM — RESOLVED — F1-R backing is global-latest, so a concurrent war re-severs a backed side

**Where (at the first review):** `src/game/livingWorld/nationAgency.ts:808-870` (`latestWarBacking` picks the single newest `inter_nation_war` across all dispatches/history; `isNationTradeBlockedByWar` compares a nation to that one backing), `:595-598` + `:776-782` (`planInterNationWar`/`interNationWarCoolingDown` then only looked at *history*, so a second war could be declared while the first was still pending).

**Repro (out-of-tree probe):** a magistrate campaign with two non-player pairs at −50. Cycle 5 plans `wd_5_1_inter_nation_war` (australia vs china); `applyWarDeclaration` makes it live; cycle 6 plans a **second** war `wd_6_4_inter_nation_war` (australia vs eurasia) while the first is still pending. Answering the first with `back_aggressor` then reports `latestWarBacking = war_australia_eurasia_6, backedNationId = null`, so `isNationTradeBlockedByWar(state, 'australia') === true` — the backed side's lanes stay severed. This contradicts the acceptance sentence "backing one side opens only that side's lanes" (and the docs' claim that the **four-cycle** silence between declarations is enforced, `living-world-dispatches.md:28`).

**Impact:** trade-economy-only, but it is exactly the Wave 2 guarantee; reachable whenever two pairs are below −20 at once. Not covered by the F1-R test (single war).

**Minimal fix (either):**
1. *Preferred, smallest:* make the war silence real — in `interNationWarCoolingDown`, count **live** `inter_nation_war` dispatches as well as history (`state.dispatches.some(kind && cycle > cycle-4)` **or** history). That restores one-live-war, makes the docs true, and keeps `latestWarBacking` correct.
2. *Or* derive backing **per conflict**: for the nation's `atWarWith` pair, select the `inter_nation_war` dispatch whose payload matches that pair/`warId`, then compare `chosenResponseId`. Add a two-war regression fixture either way.

**Re-review:** fixed via option 1 — `interNationWarCoolingDown` now folds `state.dispatches` and `state.history` (`nationAgency.ts:776-785`), and the new regression `livingWorldNations.test.ts:733-764` asserts a live unanswered war blocks any second declaration across the four-cycle window. Re-run probe: `war2 planned at cycle 6 while war1 pending: undefined`. Residual (accepted): `latestWarBacking` is still a global-latest helper, so only a hand-edited save with two pre-existing live wars could still mis-derive the backing; normal planning can no longer create that state.

### F-2 — LOW/MEDIUM — RESOLVED — spec §4.4 (F6 drawer) not implemented

**Where:** `src/components/WorldDispatchInbox.tsx:116` (`aria-modal="false"`), `:108-113` (backdrop one-click close, already present).

`08-wave2-spec.md:101-102` asks for `aria-modal="true"` and a first-click backdrop close "without advancing the cycle". The close already works; the ARIA attribute was not changed, and §4.4 is absent from the integration report's deviations. Note the design spec (`03-design-spec.md:887`) deliberately calls the drawer "not a modal", so `true` would be semantically wrong — **minimal fix:** either apply the one-line change the spec asks for, or amend spec §4.4 to record the deliberate non-modal choice and close the item as "accepted as-is". Do not leave the spec item silently unmet.

**Re-review:** fixed — `WorldDispatchInbox.tsx:116` is now `aria-modal="true"` and the backdrop behaviour is unchanged, so §4.4 is met as written.

### F-3 — LOW — RESOLVED — the integration report no longer describes the delivered tree

**Where:** `docs/plans/living-arena/09-wave2-integration-report.md` §2, §3, §4.3.

- §2 claimed `tests 1094` and "exactly the one new W-13 fixture"; the delivered tree ran **1096** tests at the first review (1097 after the re-review) and the diff adds **33** test cases (`arenaWager.test.ts` 17, `livingWorldWave2.test.ts` 6, `livingWorldNations.test.ts` 4, `livingWorldCharacters.test.ts` 4, `strategyEngine.test.ts` 1, plus the two dynamically-generated parity tests for the new registry rows). The count is internally consistent only as "1094 at the moment of that run + 2 registry-row tests added by the later docs pass".
- §4.3 said `docs/living-world-dispatches.md`, `DOCUMENTATION.md` and `docParityRegistry.ts` "are unmodified in the working tree and still need the Wave 2 surface documented" — all three **are** modified and complete in the delivered tree (registry rows are real and pinned by tests). The gap was closed after the report was written; the report was not updated at the time.

**Impact:** review provenance/claims, not runtime. **Minimal fix (applied):** refresh §2/§3/§4.3 of `09` with the final numbers and the docs/parity pass, or mark `09` as superseded for those sections.

**Re-review:** fixed — `09` §2 now records "Final tree: `tests 1097 · pass 1097 · fail 0` … At the moment of this integration pass it was 1094" and accounts for the live-war regression and the two doc-parity tests (`09:126-130`); §4.3 now records that the docs/registry pass landed (`09:187-190`). Residual nit (non-blocking): §3 "Test additions" still lists only the W-13 fixture and the F1-test adjustment — the N5 live-war regression is described in §2 but not listed in §3.

### F-4 — LOW — RESOLVED — `npc_scandal` lapse contradicts its own spec sentence

**Where:** `characterAgency.ts:859-866` (−2 loyalty to actor and target), `step.ts:237-257` (binds both), `living-world-dispatches.md:66,121`, `family-relationships.md:133`, codified by `livingWorldCharacters.test.ts:800-804`. The spec then said "**ignore** is the TTL lapse (no effect beyond history)" (`08-wave2-spec.md:81`).

**Impact:** a small, consistent-with-docs design choice, but it is a straight spec violation and it is the only new lapse that changes agents on silence. **Minimal fix:** either delete the `agents` delta from `CHARACTER_DISPATCH_LOGIC.npc_scandal` and update the three docs + the two tests, or amend spec §3 to "silence stains both names −2 loyalty each" (which is what shipped). Choose one; don't leave spec and code disagreeing.

**Re-review:** fixed by amending the spec (option 2, no code change): `08-wave2-spec.md:81` now reads "**ignore** is the TTL lapse: both named agents lose `2` loyalty; no coin moves." Spec, docs, code and tests agree.

### F-5 — LOW — ACCEPTED (non-blocking) — the App discards the settled `CombatState`

**Where:** `App.tsx:1213-1221` takes only `settledWager.campaign`; `settleArenaWager` also returns `combat` carrying `settled: true` (`arenaWager.ts:316`), which is never stored before `setCombat(null)` (`App.tsx:1241`).

**Impact:** none today — settlement has one call site and the combat is unmounted immediately, so no second payout is reachable. But the engine's "durable once-only" contract is not what actually protects the App; the null does. **Minimal fix:** keep the settled combat until the arena unmounts (`setCombat(settledWager.combat)` then null on the next tick is not needed), or simply document at the call site that the once-only guard is engine-level and the null is the App-level guard. Do not rely on both silently.

**Status:** accepted as non-blocking by the release owner — settlement is finite-safe and `setCombat(null)` prevents re-entry. Documented residual; no code change requested.

### F-6 — LOW — ACCEPTED (non-blocking) — dock renders raw saved wager values; combat is not field-sanitised on load

**Where:** `CombatArena3D.tsx:2624,2626` (`odds.toFixed(2)`, `amount * odds`) on `combat.arenaWager`; `saveSystem.ts:1383` deep-clones the combat verbatim after only the shallow `isValidCombatState` check (`:114-127`).

**Impact:** a hand-edited or imported save with a non-numeric `arenaWager.odds` throws on arena render (NaN itself renders, but a string does not). Settlement is finite-safe (`arenaWager.ts:307-309`), so money cannot be corrupted. **Minimal fix:** normalise `arenaWager` in the load path (clamp `amount`/`odds` with finiteness, whitelist `kind`), or route the dock's display through the same `finite()` helpers used by the engine.

**Status:** accepted as non-blocking by the release owner — settlement cannot be corrupted by a malformed wager; the failure mode is a hand-edited-save render crash only.

### F-7 — INFO (accepted) — coverage gaps that did not fail acceptance

- Pair-cooldown guard for scandals is implemented but untested (T-3a); a 4-line test covering "same pair not raised within 3 cycles" and "second live scandal silenced" would close it.
- No E2E for the wager dock or the new inbox cards (T-3b); the report itself lists this as the verifier's manual job.
- The backed-side branch is asserted through the helper and totals, not through `refreshTradeRoutes` for the backed case (T-3c). This review probed it (`r_aggressor:true r_defender:false r_both:false r_other:true`) — it works; a cheap test would pin it.

The re-review added a fourth coverage note: the N5 cooldown now has a direct regression test (`livingWorldNations.test.ts:733-764`), which closes the war-side gap; the scandal pair-cooldown test and the E2E items remain open, accepted nits.

### F-8 — INFO — spec/implementation signature drift (benign)

`08-wave2-spec.md:36-41` shows `settleArenaWager` returning `{ campaign, message, won, payout }`; the implementation also returns `combat` (`arenaWager.ts:266-277`) because the settled flag must live somewhere. This is the better signature and the App uses it; update the spec snippet rather than the code.

---

## 4. What the diff changed that the brief did not ask for

Nothing harmful: the extra `WAGER_STAKES` array and `data-open`/`data-cap` dock attributes, the `isNationTradeBlockedByWar`/`isTradeRouteBlockedByWar` split, the `buildTributeDemand` refactor (behaviour-preserving, `chainId` threaded), and the two commentary-heavy doc expansions are all in service of the spec and covered by tests.

---

## 5. Verdict and release conditions

**Verdict: PASS.**

The Wave 2 acceptance surface is real: the wager engine enforces every documented gate and pays exactly once; the dock is wired, discoverable and inert without a handler; alliance offers are correctly gated and their three answers apply once; a countered offer chains a real `chainId`-tagged tribute on a real `advanceGlobalCycle`; scandals pick deterministic distinct citizens and apply the documented deltas; F1-R is durable across cycles and reopens on peace; the W-13 ordering guarantee is now behavioural; F5 telemetry is reset; and lint/test/build are green (**1097/1097**, lint/build exit 0). Docs, the parity registry and the spec now match the code. All four release conditions from the first review are verified closed in §6.

**Closed in the re-review:**
1. **F-1** (MEDIUM) — `interNationWarCoolingDown` now counts live dispatches as well as history, restoring one live war per four-cycle window; the N5 regression test and the re-run concurrent-war probe confirm the second declaration is blocked.
2. **F-2** (LOW/MEDIUM) — `WorldDispatchInbox` is now `aria-modal="true"`, meeting spec §4.4 with the backdrop close unchanged.
3. **F-3** (LOW) — `09-wave2-integration-report.md` now records 1097/1097 final (1094 at the pass) and the completed docs/parity pass.
4. **F-4** (LOW) — `08-wave2-spec.md` §3 now states the shipped −2-loyalty lapse, so spec, docs, code and tests agree.

**Accepted residuals (release-owner decision, non-blocking):** F-5 (the App discards the settled combat; `setCombat(null)` prevents re-entry) and F-6 (a hand-edited save with a non-numeric `arenaWager` can break the dock render; settlement is finite-safe). F-7 (scandal pair-cooldown test, no E2E) and F-8 (spec signature snippet still lists the shorter `settleArenaWager` return) remain INFO nits.

---

## 6. Re-review of the four release fixes (2026-12-13)

| # | Fix | Verified state | Evidence |
| :-- | :-- | :-- | :--- |
| 1 | One live war / F1-R | **Verified.** `interNationWarCoolingDown` now folds `state.dispatches` into the four-cycle window alongside `state.history`, so a second war cannot open while the first is pending. New regression passes, and the re-run probe prints `war2 planned at cycle 6 while war1 pending: undefined`. | `nationAgency.ts:776-785`; `livingWorldNations.test.ts:733-764`; probe output; `npm test` 1097/1097. |
| 2 | F6 drawer | **Verified.** `aria-modal="true"` on the drawer `aside`; the backdrop's one-click close is untouched. | `WorldDispatchInbox.tsx:116` (diff), `:108-113`. |
| 3 | Integration report | **Verified.** §2 records `tests 1097 · pass 1097 · fail 0` with the 1094-at-pass note and accounts for the W-13, parity and live-war tests; §4.3 records that the follow-up docs pass landed. One nit: §3 "Test additions" does not list the new N5 regression (it is described in §2). | `09-wave2-integration-report.md:126-130,187-190`. |
| 4 | Spec §3 lapse | **Verified.** The `ignore` bullet now reads "both named agents lose `2` loyalty; no coin moves", matching the engine, docs and tests; no code change was needed. | `08-wave2-spec.md:81`. |

No source or test edits were made by this reviewer during the re-review. The only file changed by this review pass is this report.
