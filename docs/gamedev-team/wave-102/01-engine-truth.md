# Wave 102 — Lane A report

Lane A · w102-engine · task-98
W2-ONBOARD-101-01 / W2-CRIME-ECON-101A / W2-EUGENICS-HEREDITY-101-01 / W2-PK-101-01
2026-12-24 · HEAD eba98ea + lane-A working tree
Shared worktree: lanes B and E also held `src/game/lifeSimEngine.ts` / `src/components/CombatArena3D.tsx`.

## Verdict

**PASS for all four engine-truth items.** The spare-path seal floor (A1), the manipulation → Ethical Debt lien with deficit-scaled repair (A2), the two-parent name-independent birth (A3) and the shared arena dose gate (A4) are implemented, covered by new unit cases, and pass every focused suite this lane ran; `npm run lint` exits 0. No full `npm test`, build, parity run or E2E was run, per the brief.

| Item | One-line verdict |
| --- | --- |
| A1 | A fresh citizen who spares at the Trial of the Thumb lands at **20 Dominance** (was 18), `checkOfficeEligibility(sealed, 'civis').eligible === true`; humiliate and skip are untouched. |
| A2 | A successful manipulation now adds **+1 Ethical Debt**; while debt stands the 35 DA donation restores **0 Ethical Score** (still +15 Affinity, −2 debt); at zero debt the same 35 DA buys fewer Ethics the deeper the deficit; **24 unpaid manipulations** reach `evaluateEnding === 'codex_infamiae_exile'`. |
| A3 | A spouse with six `1`s vs six `20`s now produces a strictly weaker/stronger child on every main stat; the same parent state + same name gives the same dice with **no name in the seed**; sex comes from a stamped `birthOrdinal` (odd female, even male), not roster parity; legacy two-heir saves still behave. |
| A4 | `canDoseHere(campaign)` (Hegemon stage **or** Chemist office) gates `spectacleDose`, the two dose ledger kinds, and **both** dose trays; a vetting trial's Trial of the Thumb refuses all four substances with campaign/combat/viceState byte-identical, no stock/habit/tolerance/counter/dinarii movement. The Hegemon fixture and Chemist override still dose. |

## Evidence inspected

- `src/game/polityEngine.ts:1208–1350` — `finalizeCitizenshipIfReady`, `completeVettingDuel`, `checkOfficeEligibility`.
- `src/game/spectacleInterventions.ts:1107–1170` — `spectacleVerdict` spare/humiliate, settlement helpers.
- `src/game/arenaTrial.test.ts:54–148`; `src/game/worldFirstOnboarding.test.ts:1–160` (CASES + runner).
- `src/game/lifeSimEngine.ts:460–690` — `interactWithCitizen` donate/extort/manipulate/pickpocket, `ethicsRepairGain`.
- `src/game/lifeSimEngine.ts:1194–1395` — `welcomeHeir`, ordinal helpers, birth seed.
- `src/game/titheEngine.ts:1–50`, `src/game/financeEngine.ts` — `embezzleEthicsPenalty`, `transferToPersonal`.
- `src/game/strategyEngine.ts:210–270` — `evaluateEnding`, `endingReached`.
- `src/game/lifeSimEngine.test.ts:733–960` — Wave-99 coercion cases, heredity fixtures, runner.
- `src/game/familyRelationships.ts:40–80`; `src/game/wave43StrainsAndHumiliations.test.ts:265–312`.
- `src/game/arenaShow.ts:780–830` — trial → `startArenaShow` with `spectacle:true`.
- `src/game/actionGating.ts:120–145`; `src/game/progressionGuide.ts:165–280`; `src/game/access.ts:1–25`.
- `src/components/HouseholdHubPanel.tsx:90–100, 740–750`; `src/game/viceEngine.ts:18–25, 760–785`.
- `src/components/CombatArena3D.tsx:85–100, 5085–5105, 5590–5660, 7595–7645`.
- `src/App.tsx:400–405, 2065–2090`.
- `docs/gamedev-team/wave-101/00-synthesis.md`, `04-eugenics-and-heredity.md`, `11-player-kinds-reconciliation.md`, `12-crime-economics.md`.
- `docs/gamedev-team/wave-102/03-process-gate.md` and `05-audio-voice.md` for report format only.
- `CLAUDE.md`; skill `lex-gamedev-team`.
- `scripts/test-parity-manifest.json` read for the `worldFirstOnboarding` row only — **not edited**; parity not executed.

## Findings

### A1 — the Trial seal has a Dominance floor (W2-ONBOARD-101-01)

- **Defect:** a fresh Aurelia Vex starts at 18 Dominance; the spare verdict deducts 2 on the sand (`spectacleVerdict`, ledger `spared`), then `finalizeCitizenshipIfReady` added a flat +2 → **18 again**.
  - The old grant "landed at 20%" only because the start was 20; the spare-made Civis sealed at 18.
- **Fix** — `src/game/polityEngine.ts:1235–1237` (inside `finalizeCitizenshipIfReady`, the only caller of the seal):
  - `dominance: Math.max(20, Math.min(100, campaign.dominance + 2)),`
  - The spare settlement in `spectacleInterventions.ts` is unchanged, so the ledger/receipt still records the −2; only the seal's arithmetic is floored.
- **Test** — new CASES row `src/game/worldFirstOnboarding.test.ts:127–153`, "Wave 102 — a spared Trial of the Thumb still seals Civis Atlantis at 20 Dominance":
  - answers the aligned inquiries, runs the real `arena_trial` show through `advanceArenaShow`, calls `spectacleVerdict(campaign, combat, 'spare')`;
  - asserts `dominance === 16` before the seal, then `completeVettingDuel` → `dominance === 20`, office `civis`, `unlockedOfficeIds` includes `civis`;
  - asserts `checkOfficeEligibility(..., 'civis').eligible === true`, seal pays +120 DA.
  - Runner title `:159` now `5 cases`.
- **Humiliate/skip unchanged** — only the seal line changed; the existing `arenaTrial.test.ts` spare/humiliate cases still pass.

### A2 — coercion reaches the debt door (W2-CRIME-ECON-101A)

- **Defect:** a manipulation success took up to 55 DA, granted a favour and Persuasion, but added **no** `ethicalDebt`.
  - The 35 DA donation added a flat +14 Ethics and paid −2 debt, so 24 manipulations never reached the existing `codex_infamiae_exile` rule (`strategyEngine.ts:219`, `ethicalDebt >= 24 && dominance < 85`).
  - A deep deficit could be repaired at the same 0.4/DA price.
- **Fix (1), debt:** `src/game/lifeSimEngine.ts:609` (manipulate success only) `nextDebt = Math.min(30, nextDebt + 1);`
  - success summary `:611` now names `+1 Ethical Debt`; failed rolls add none (existing failure branch untouched).
- **Fix (2), lien:** `src/game/lifeSimEngine.ts:536–542` in the `donate` branch — when `nextDebt > 0` before the gift:
  - the donation takes `debt −2` (floor 0), keeps +15 Affinity and −35 DA, adds **zero** Ethics;
  - the summary says so: `Ethical Debt a→b; the tithe restores no Ethical Score while the debt stands`.
- **Fix (3), deficit pricing:** new exported helper `ethicsRepairGain(amount, ethicalScore)` at `src/game/lifeSimEngine.ts:468–482`:
  - `base = titheEthicalGain(amount)`; at `deficit = max(0, −score)`, gain = `max(1, round(base * 10 / (10 + deficit)))`; non-finite score → 0.
  - The clear-lien path calls it at `:546`; its summary at `:551` names `+N Ethical Score at a −D deficit`; the no-deficit wording at `:552` is unchanged in substance.
  - Measured with 35 DA: **+14** at ≥0, **+7** at −10, **+2** at −50, **+1** at −100 (per-point price 2.5 → 5 → 17.5 → 35 DA).
  - `titheEthicalGain` itself (0.4/DA) is not edited.
- **Tests** — `src/game/lifeSimEngine.test.ts:797` "a successful manipulation accrues one Ethical Debt and a tithe cannot restore Ethics while it stands":
  - debt 0→1, summary regex, tithe: Ethics unchanged, debt 1→0, −35 DA, affinity 79 (+15), second tithe +14; a failed weak-power roll adds no debt.
  - `:824` "ethics repair is priced by the deficit and 24 unpaid manipulations reach Infamia":
    - the gain table above, monotone per-point price, −50 gift → −48 Ethics and 465 DA;
    - 21 agents → debt 21 / `evaluateEnding === null`; next cycle +3 → debt 24 / dominance 18 / `evaluateEnding === 'codex_infamiae_exile'`; debt cap 30.
  - Runner title `:1063` now `47 cases`.
- **Scope — debt is still bypassable off this path.**
  - `titheEngine.ts` (`pragmaticTithe`, `applyTitheReputation`), `viceEngine.ts:772` (`bribeViceRegulators`, 200 DA → +80 Ethics) and `spouseDynamics.ts:548` call `pragmaticTithe` directly and are **not** gated (not in task-98 write scope; `HouseholdHubPanel.tsx:96` also admits the Chemist).
  - The regulator bribe remains the cheapest Ethics purchase; tracked as the Wave-2 task below.
- **Docs:** `docs/crime-economics.md` does not exist in the repo and was not created (report-only doc boundary for this lane); the rule is recorded at `docs/gameplay-complete-guide.md:546` and here. `financeEngine.ts` needed no change — `transferToPersonal` already adds +1 debt.

### A3 — two-parent heredity, name-independent dice, stable sex (W2-EUGENICS-HEREDITY-101-01)

- **Defects before:** `welcomeHeir` rolled `4 + focus + playerStat/3 + variance`; the spouse entered only through Fortune.
  - The variance seed included the chosen `heirName` **and** `heirs.length`; sex was `heirs.length % 2` in both `welcomeHeir` and `maybeUnexpectedOffspring`.
  - So a `1`-spouse and a `20`-spouse gave malformed/identical main stats, renaming rerolled the child, and dismissing a daughter forced the next birth female.
- **Fix (1), both parents:** `src/game/lifeSimEngine.ts:1302–1312`:
  - main stat = `clampStat(Math.round(4 + focusStats[doctrineFocus][stat] + ((playerStats[stat] ?? 6) + (spouse?.stats?.[stat] ?? playerStats[stat] ?? 6)) / 6) + heirStatVariance(heirDiceSeed, stat))`.
  - Fortune stays the parental average `clampStat(Math.round(((playerStats.luck ?? 6) + (spouse?.stats?.luck ?? 6)) / 2))`.
  - The roll is a smoothed mix of both parents, not an average of the child's two would-be stats — see `docs/eugenics-doctrine.md:79` for the stated formula (moved from the retracted promise).
- **Fix (2), name-free key + ordinal stamp:**
  - `BirthStampedHeir`/`BirthCountedDynasty` intersection types at `:1234–1235`.
  - `nextHeirBirthOrdinal(campaign)` at `:1238` = `1 + max(dynasty.heirsBorn ?? 0, max heir.birthOrdinal, heirs.length)`.
  - the seed at `:1299` is `profile.name|houseName|spouseAgentId|spouseName|spouse.role|cycle|birthOrdinal|doctrineFocus`, read with `heirStatVariance` at `:1307`.
  - the child stores `birthOrdinal` (`:1335`) and the returned dynasty stores `heirsBorn: birthOrdinal` (`:1368`). The input campaign is never mutated.
  - Legacy heirs without a stamp fall back to roster length, so a save made before Wave 102 continues at its next ordinal.
  - **`types.ts` / `saveSystem.ts` are outside task-98 scope**, so fields are carried through the existing permissive `dynasty ...dynasty` spread (verified `saveSystem.ts:1098–1117`) rather than declared on `DynastyHeir`; neither file was edited.
- **Fix (3), stable sex:** `heirGenderForOrdinal(ordinal)` at `src/game/lifeSimEngine.ts:1249` (odd → `female`, even → `male`);
  - used at `:1321` in `welcomeHeir` and at `src/game/familyRelationships.ts:68` (import at `:14`) in `maybeUnexpectedOffspring`, replacing roster parity.
  - The unexpected-offspring name/focus logic is unchanged.
- **Spouse identity:** the seed now carries `spouseAgentId`, `spouseName` and `spouse.role`; swapping in a `civis_gladiator` spouse changes the inherited trait pair to `['silver_tongued', 'iron_blooded']` (existing role→trait map, no new trait system).
- **Tests** — `src/game/lifeSimEngine.test.ts:877` "a newborn folds both parents in…":
  - weak vs strong spouse: all six main stats strictly stronger; Fortune 5 vs 9; `parentSpouseName` recorded; gladiator-spouse trait pair.
  - `:908` "birth dice are keyed by a stable birth ordinal, never by the child name or roster parity":
    - Aurelia vs Zosimus → deep-equal stats; ordinal 1/`heirsBorn` 1; next 2; second birth male, next 3;
    - an emptied-heir roster keeping `heirsBorn` still yields male; legacy roster → next ordinal 3.
  - Lead-authorized one-loop edit in `src/game/wave43StrainsAndHumiliations.test.ts:303–306` (`campaign = res.state;`) keeps its "variance across births" assertion honest; that row still passes.
- **Docs retraction:** `docs/eugenics-doctrine.md:79` rewritten (seed, ordinal, both-parent formula, ordinal sex — and the old name/seed promise explicitly called re-derived); `docs/gameplay-complete-guide.md:482` appends the Wave-102 sentence with a link to the doctrine.

### A4 — the vice gate closes on the sand (W2-PK-101-01)

- **Defect:** a vetting-stage campaign (rank `domus` at most, no Chemist) could call `spectacleDose` on the Trial of the Thumb:
  - soma cost 0 DA, stock 12→11 and `viceState.playerAddiction` 0→10; three somas → 30. The dose trays rendered in `CombatArena3D`.
- **Shared predicate** — `src/game/spectacleInterventions.ts:62–73`:
  - `canDoseHere(campaign)` = `canAccessStageFeature(campaign, 'vice_economy') || canUseOffice(campaign, 'chemist')` — the same rule `HouseholdHubPanel.tsx:96` uses for the vice section.
  - `vice_economy` needs Hegemon (`progressionGuide.ts`; `highestHeldRank >= 4`, `dominance >= 45`, or imperator/custos_umbrae/speculator); the Chemist office is the explicit bypass.
  - Message `ARENA_DOSE_GATE_MESSAGE` = "Arena dosing opens only at the Hegemon stage or to the Chemist office."
- **Engine gate:** `spectacleDose` returns the refusal at `spectacleInterventions.ts:213–215` with the *same* `campaign`/`combat` references before any cost, roll, addiction or count mutation.
  - `spectacleInterventionAvailable` refuses the `dose_alcohol` (:728) and `dose_soma`/`nectar`/`dust` (:736) ledger kinds with the same message.
  - Beast/mob/sabotage kinds are untouched.
- **Tray gate:** `CombatArena3D.tsx:90–91` imports the predicate/message, `:5102–5103` computes `const canDoseOnSand = canDoseHere(campaign)`.
  - the humiliations-overlay tray (`:5631–5657`) renders its four `arena-overlay-dose-*` buttons only when true, else a `<p data-testid="arena-overlay-dose-gate">` with the message.
  - the main theatre control tray (`:7613–7638`) renders its four `spectacle-dose-*` buttons only when true, else `<span data-testid="spectacle-dose-gate">`.
  - No other region of the component was touched by this lane.
- **Why no App.tsx change:** `App.tsx:2071–2085` already forwards to `spectacleDose`; with the engine refusing, the gate is enforced even if a stale button or direct caller remains.
- **Tests** — `src/game/spectacleInterventions.test.ts`:
  - `makeSpectacleCampaign()` (:79) now includes `'chemist'` in `unlockedOfficeIds` (a Hegemon fixture, so the other 41 cases keep dosing).
  - new row at `:1291` "arena dosing is gated to Hegemon or the Chemist office; a vetting trial refuses all four substances untouched" drives a fresh `createInitialCampaign` trial:
    - spectacle live on a player phase; each of alcohol/soma/nectar/dust returns `ok:false` with the gate message;
    - `campaign`/`combat` identical by reference, lead dose count 0, `JSON.stringify(viceState)` unchanged, dinarii unchanged;
    - both dose ledger kinds report unavailable + reason; then the Hegemon fixture and a Chemist-current campaign both dose `ok:true`.
  - Runner title `:1402` now `42 cases`.
- **Docs:** `docs/gameplay-complete-guide.md:361` (Meddle bullet) names `canDoseHere`, the two tray gate messages, and that no DA, vice stock, habit, tolerance or dose counter moves on a refusal.

### Cross-cutting — test-fleet deltas and shared-file notes

**Test-fleet deltas for the lead's manifest refresh.** `scripts/test-parity-manifest.json` was **not edited** and parity was not run (lead-only).

| Test file | Cases before → after | Note |
| --- | --- | --- |
| `worldFirstOnboarding.test.ts` | 4 → 5 | A1 spare-path row; runner title `:159` |
| `lifeSimEngine.test.ts` | 43 → 47 | A2 +2, A3 +2; runner title `:1063` |
| `spectacleInterventions.test.ts` | 41 → 42 | A4 gate row; runner title `:1402` |
| `arenaTrial.test.ts` | 4 → 4 | spare/humiliate row now asserts propaganda belief via deep-equal; runner `:148` |
| `wave43StrainsAndHumiliations.test.ts` | 14 → 14 | one loop line changed; runner `:458` |

- Assertion counts (raw and lexical) changed in every one of those five test files accordingly — refresh all five manifest rows, not just the case counts.
- **Peer-coupled change in `arenaTrial.test.ts`:** lane B made `applyCombatOutcome` settle trial verdicts through `settleVerdictPropaganda` (`strategyEngine.ts:3608`), so the old `after === verdict.campaign` identity assertion failed.
  - With w102-verdict's agreement the spare/humiliate case (`arenaTrial.test.ts:110–128`) now asserts: `after.vetting.arenaTrial` deep-equals; `{...after, propagandaBelief: undefined}` deep-equals `{...verdict.campaign, propagandaBelief: undefined}` (no purse, XP, career, conquest or remains drift);
  - belief moves trust +2 (spare) / resentment +2 (humiliate) from the prior register; `polityChronicle` length unchanged (the thumb is not posted twice).
  - Not an A1 change; flagged so nobody mistakes it for permission to weaken the case.

**Focus runs (all PASS)** — `arenaPlayability` 25, `arenaTrial` 4, `asceticEngine` 18, `bloodlineRegistry` 12, `eugenicsEngine` 6, `eugenicsGeneticsEngine` 10, `familyRelationship` 13, `financeEngine` 20, `lifeSimEngine` 47, `spectacleInterventions` 42, `wave43StrainsAndHumiliations` 14, `worldFirstOnboarding` 5; plus callers of the touched helpers `beastLabEngine` 18, `characterProgression` 26, `livingWorldModel` 17, `overhaulAcceptance` 8, `polityEngine` 20. `npm run lint` → `tsc --noEmit`, exit 0. No test was deleted or skipped.

**Files this lane changed (working tree):**

- `src/game/polityEngine.ts` (A1; already in HEAD together with `worldFirstOnboarding.test.ts`).
- `src/game/lifeSimEngine.ts`, `src/game/lifeSimEngine.test.ts`, `src/game/familyRelationships.ts`, `src/game/wave43StrainsAndHumiliations.test.ts`.
- `src/game/spectacleInterventions.ts`, `src/game/spectacleInterventions.test.ts`.
- `src/game/arenaTrial.test.ts` (peer-coupled assertion).
- `src/components/CombatArena3D.tsx` (A4 hunks only — the file also contains lane B's leitmotif edits, not mine).
- `docs/gameplay-complete-guide.md`, `docs/eugenics-doctrine.md`, this report.

No peer work reverted; no git operations; `src/game/titheEngine.ts`, `viceEngine.ts`, `spouseDynamics.ts`, `types.ts`, `saveSystem.ts` and the manifest untouched.

**Residual / unverified:** all four fixes are source + unit-level. Not run: full `npm test`, `npm run build`, parity script, E2E, or a live browser check that the two gate elements render (the tray predicates are typechecked and the engine refusals are tested; no DOM test exists for `CombatArena3D`). `docs/crime-economics.md` was absent and not created. The global `pragmaticTithe` bypass remains (task below). `birthOrdinal`/`heirsBorn` are intersection-typed runtime fields rather than declared `DynastyState` members.

## Wave-2 task

**W2-CRIME-LIEN-GLOBAL-102-01 — put every tithe behind the lien (P1).**

- **Objective:** the A2 rule must not be avoidable by a different `pragmaticTithe` caller; `bribeViceRegulators` must stop selling +80 Ethics for 200 DA while debt stands, and its caption/message must name the Ethics effect (or its absence).
- **Files (expected scope):**
  - `src/game/titheEngine.ts` (`pragmaticTithe` / `applyTitheReputation`, or a wrapper taking `ethicalDebt` into account);
  - `src/game/viceEngine.ts:768–782`, `src/game/spouseDynamics.ts:548`;
  - `src/components/HouseholdHubPanel.tsx:748`, `src/components/PolityView.tsx:3157`;
  - `src/game/viceEngine.test.ts`, `src/game/titheEngine.test.ts` (if present);
  - `docs/crime-economics.md` (create) and the `docs/gameplay-complete-guide.md:546` clause.
- **Contract sketch:**
  - (i) with `ethicalDebt > 0`, any tithe-like purchase debits DA, pays debt down by the existing pace (2) and grants **no** Ethics;
  - (ii) at debt 0, every caller uses the same deficit-scaled `ethicsRepairGain`;
  - (iii) regulator bribe caption and message state the exact Ethics gain / "0 while debt stands";
  - (iv) fresh-campaign probes: regulator bribe at debt 24 leaves Ethics unchanged and debt ≤ 24, and the Infamia ending survives a 12-extort + 12-donate laundering loop.
  - Keep the `arena_trial`-free path and existing vice heat −25 untouched.
- **Out of scope:** changing the 0.4/DA base rate, debt caps (30) or the Infamia threshold (24); new trait systems.
- **Secondary (P3):** declare `birthOrdinal?: number` on `DynastyHeir` and `heirsBorn?: number` on `DynastyState` in `src/game/types.ts`, default/repair them in `saveSystem.ts:1098–1117`, drop the intersection casts in `lifeSimEngine.ts`; and write the absent `docs/crime-economics.md` (with its `DOCUMENTATION.md` row) from the now-live rules.

## Confidence

**High** on A1 and A4: single arithmetic/boolean gates on live paths, verified by deterministic unit cases including the real `advanceArenaShow` trial run and reference-identity refusal asserts; the stage map and the Chemist bypass are the same ones the Household hub already uses.

**High** on A2's local rule (the exact debt/lien/deficit triple is asserted, including a 24-manipulation route to `codex_infamiae_exile`); **medium-high** on A2's completeness — other `pragmaticTithe` call sites are deliberately ungated and documented as the next task.

**High** on A3's in-scope behaviour (spouse-stat separation, name independence, ordinal sex, legacy fallback, stored fields); **medium** only where the runtime-only `birthOrdinal`/`heirsBorn` fields meet a save normalizer outside this lane's read boundary.

**Unverified:** full fleet, build, parity, E2E and live rendering as listed above; the parity manifest will be red until the lead refreshes the five rows named in this report.

**Footer:** the only docs written by this lane are this report, `docs/gameplay-complete-guide.md` (`:79`, `:361`, `:482`, `:546`) and `docs/eugenics-doctrine.md` (`:79`). Code writes are limited to the files listed under "Files this lane changed"; `src/components/CombatArena3D.tsx` and `src/game/lifeSimEngine.ts` are shared files and only the Wave-102 A4 and A2/A3 regions respectively are attributable to this lane. No git operations, no `scripts/test-parity-manifest.json` edit, no peer work reverted, no other file touched. Parity and full gates were not executed, per task-98.
