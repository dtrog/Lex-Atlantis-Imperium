# Wave 19 — Zersetzunger Review

## Verdict
**Conditional pass (C+).**
A Zersetzung officer has a real, multi-surface loop: the operative Cadre's Zersetzer runs every cycle,
the Council and Polity menus offer all eleven techniques against rivals and persons,
and the city's Whisper applies `rumor_seeding` to a rival legation.
The headline gate question is answered **yes**: a rival-faction strike increments `schemesExecuted` and opens the
Legifer Operations gate, with tests and legacy-save recovery already in place
(`src/game/propagandaEngine.ts:399-412`, `src/game/polityEngine.ts:1373-1377`, `src/game/rivalSchemes.test.ts:48-67`).
The loop is not yet honest or legible: the autonomous Zersetzer keeps charging 65 DA per cycle against a rival
that is already disenfranchised while its readiness badge reports "All factions disenfranchised"
(`src/game/operativeEngine.ts:115-116`, `157-166`; `src/game/civicRolesEngine.ts:566-572`),
PolityView gives no success feedback and never renders the durable `zersetungRecords` ledger,
and nine of eleven rival-target techniques are strictly dominated in price for an identical effect
(`src/game/propagandaEngine.ts:57-69`, `288`).

- **Strong:** a rival scheme does count toward Legifer; the Whisper's delta preview is measured, clamp-true and confirm-gated.
- **Weak:** the operative's per-cycle spend and target choice are invisible and unsafe at the end state; manual Zersetzung is click-blind.
- **Single most important fix:** make the Zersetzer operative's strike guard and card truthful (Wave-2 task below).

### Direct answers to the seat brief
- **Does a Zersetzung officer have a real loop?** Yes, but it is split three ways — an autonomous Cadre operative, a manual rival menu in CouncilView, and a manual person menu in PolityView; the city adds a fourth single-verb surface (Whisper). No one surface shows the whole loop.
- **Is the loop reachable?** Only at `hegemon` per the UIs (`PolityView.tsx:779`, `CouncilView.tsx:1065`, `worldRites.ts:740`) and only while holding Custos Umbrae / Speculator / Imperator (`actionGating.ts:65,90`); the operative spawn button is additionally hidden before `hegemon` (`PolityView.tsx:2340`).
- **Adequate feedback?** Mixed. The Whisper and CouncilView report results; PolityView does not report success or cost, and the durable ledger is invisible.
- **Adequate outcomes?** Yes for persons (affinity, loyalty, psyche, asylum, workRate/health); weak for rivals, where all non-assassination techniques yield the same −9.
- **Legible?** Not yet: no cost/effect on the Polity buttons, no effect column in the Council select, no per-cycle cost on the Cadre card, and a "Missions" counter that counts refusals.
- **Balanced?** The DA price is the only real limiter; Simple Sabotage dominates nine rival techniques, the Whisper overpays, the autonomous operative overpays, and there is no per-cycle cap.
- **Does a rival scheme count toward Legifer?** Yes for rival-faction Zersetzung: `schemesExecuted + 1`, tested at `rivalSchemes.test.ts:48-67`, with save backfill at `saveSystem.ts:574-596`. Not for rival propaganda or leveraged scandals (Z-08).
- **World/civic ways to run it?** The rival-legation Whisper is the only world verb; no civic-role duty uses Zersetzung (`civicRolesEngine.ts` mentions it only in operative readiness, `:566-572`).

### The loop as it exists today (four surfaces, one engine)
- **Operative Cadre — `Zersetzer` (autonomous):** `runOperative` calls `applyZersetzung(assumed,'rival_faction','pebble_counters')` every cycle (`operativeEngine.ts:157-166`); the only UI is the Polity Cadre card with `lastResult` (`PolityView.tsx:2384-2418`).
- **CouncilView — rival Zersetzung (manual):** faction select, eleven-technique select with cost, Apply, inline notice (`CouncilView.tsx:1062-1125`); gated by `canPerformStageGatedAction` and `canPerformAction`.
- **PolityView — person Zersetzung (manual):** eleven buttons each for a selected citizen, heir, or slave (`PolityView.tsx:2974-2990`, `4487-4500`, `4864-4876`); same gate; no cost/effect on the button.
- **World Whisper (the Third Dark Verb):** one rival legation, one technique `rumor_seeding`, measured before→after preview, two-step confirm (`worldRites.ts:731-822`; `WorldRitesPanel.tsx:332-439`).
- **Adjacent engines:** `spreadPropaganda` and `infiltrationEngine` run without office/stage gates and do not count toward Operations (`propagandaEngine.ts:164-256`; `infiltrationEngine.ts:22-131`).

## Evidence inspected
- `src/game/operativeEngine.ts` (281 lines), archetypes `29-39`, spawn `57-88`, target pickers `111-137`.
- `src/game/operativeEngine.ts:157-166` — the Zersetzer `runOperative` branch; `:271-281` — `stepOperatives`.
- `src/game/propagandaEngine.ts` (452 lines), `PROPAGANDA_TECHNIQUES` `37-46`, `ZERSETZUNG_TECHNIQUES` `57-69`.
- `src/game/propagandaEngine.ts:72-84` — `PSYCHE_HIT`; `:93-96` — `zersetzungPsycheHit`.
- `src/game/propagandaEngine.ts:164-256` — `spreadPropaganda` (no `schemesExecuted` write).
- `src/game/propagandaEngine.ts:259-417` — `applyZersetzung`: gate `265`, purse `272-283`, rival drop `284-296`, persons `297-377`, ledger `379-398`, Operations count `399-412`.
- `src/game/infiltrationEngine.ts` (131 lines): `infiltrateGovernment` `22-49`, `rewriteForeignLaws` `52-86`, `swayPublicOpinion` `89-131`.
- `src/game/strategyEngine.ts:609-654` — `executeShadowScheme`; `:684-700` — `plantSleeperCell`; `:~740-876` — `runSleeperOperation` (schemes counter `863`).
- `src/game/strategyEngine.ts:2899-2933` — `uncoverRivalScandal`; `:2935-3024` — `leverageRivalScandal`; `:4428` — `stepOperatives` cycle wiring.
- `src/game/worldRites.ts` (822 lines): `RUMOR_SEEDING_ID` `217`, `measureWhisperApplied` `386-421`, `whisperOffer` `731-822`.
- `src/components/WorldRitesPanel.tsx` (976 lines): props/gating `64-90`, copy `91-129`, container `332-439`, confirm state `496-524`, live region `560-586`, delta legend `605-606`, whisper chips `870-899`.
- `src/components/CouncilView.tsx:1062-1125` — rival Zersetzung block (select, apply, notice).
- `src/components/PolityView.tsx:2339-2420` — Operative Cadre; `:2974-2990`, `4487-4500`, `4864-4876` — the three Zersetzung menus; `:779, 3848` — stage gate.
- `src/App.tsx:1511-1524` — `performWorldWhisper`; `:3299-3307` — Polity handler; `:4549-4558` — Council handler.
- `src/game/actionGating.ts:54-74` office map, `87-91` extra offices, `94-120` `canPerformAction`, `123-154` stage gate.
- `src/game/progressionGuide.ts:285-293` — `zersetzung` requires `hegemon`.
- `src/game/polityEngine.ts:1373-1377` — operations sum; `:1378-1381` — the unmet-reason string.
- `src/game/civicRolesEngine.ts:520-575` — `describeOperativeReadiness` (Zersetzer case `566-572`).
- `src/game/saveSystem.ts:574-596` — legacy rival-scheme recovery and counter normalisation.
- `src/game/deedsEngine.ts:22` — `zersetzung` deed, ethical −16; `src/game/data.ts:708,729,750` — initial rival influence 78/70/64.
- Tests read (not executed): `src/game/rivalSchemes.test.ts` (5 tests, `48-143`).
- `src/game/operativeEngine.test.ts:193-207` — the one Zersetzer test; `:429` — "attempted mission" assertion for another role.
- `src/game/civicRolesEngine.test.ts:148-170` — readiness test (prisoner only; no Zersetzer case).
- Docs read: `docs/zersetzung-and-propaganda.md:42-56` (target + Operations table), `:76-77` (office/stage gates), `:114-134` (infiltration).
- `docs/civic-life-and-quarter.md:241-242` — the three Dark Verbs, the Whisper contract and its E2E.
- `docs/gamedev-team/REPORT_TEMPLATE.md` — headings and evidence grammar.
- Commands run: only `grep`/`sed`/`wc` inspection and hand arithmetic; no test runner, no browser, no Blender.
- `grep -rn zersetzungRecords src` → only engines, `saveSystem`, `demoWalkthrough`, `types`; never a component.
- `node scripts/gamedev-wave.mjs --wave 19` → `ok 14-zersetzung-officer.md` (other seats missing / not mine).

## Findings
Strengths are included as `S-xx` rows. Arithmetic is hand-computed from the technique table.

| ID | Sev | Evidence (`file:line`) | Impact / repro | Recommended fix |
| :--- | :---: | :--- | :--- | :--- |
| Z-01 | P1 | `operativeEngine.ts:115-116,157-166`; `propagandaEngine.ts:278-296,399-412`; `civicRolesEngine.ts:566-572` | **Silent drain after the last rival falls.** `firstRivalFaction` falls back to `rivalFactions[0]` when every faction is disenfranchised, so the Zersetzer still calls `applyZersetzung(...,'pebble_counters')` on an already-disenfranchised rival: influence clamps at 0, but each cycle costs 65 DA, +3 Shadow, +1 `schemesExecuted` and a ledger row. Simultaneously the Polity badge reports `ready:false` / "All factions disenfranchised". Repro: disenfranchise all 3 rivals, keep one Zersetzer, advance a cycle → DA −65, Shadow +3, no target change. Recoverable only by Dismiss. | In the `zersetzung` branch require a faction with `!disenfranchised`; if none, return the campaign unchanged with note `No active rival faction to decompose.`; let readiness and the run share one predicate; add the all-disenfranchised test. |
| Z-02 | P2 | `operativeEngine.ts:162-164`; `propagandaEngine.ts:57-69,288`; `data.ts:708,729,750` | **Skill and loyalty are decorative for the Zersetzer.** `effectiveness` (4–10, displayed as "Skill") and `loyalty` never enter the branch; the technique is hard-coded to `pebble_counters` (65 DA). `simple_sabotage` costs 45 DA for the identical −9 influence / +3 Shadow / +1 scheme, so the autonomous loop overpays 20 DA per strike (+44%; 18 strikes clear the three starting rivals = 1,170 DA vs 810 DA by hand). | Pick the technique from effectiveness (4–6 → `intimidation`, 7–8 → `pebble_counters`, 9–10 → `character_assassination`), or use `simple_sabotage` as the floor; if loyalty stays unused, stop displaying it as a live stat. |
| Z-03 | P2 | `App.tsx:3299-3307`; `CouncilView.tsx:1111-1121`; `saveSystem.ts:574-578`; `demoWalkthrough.ts:1362` | **Polity manual Zersetzung confirms only failure.** The handler calls `showToast` only `if (!res.ok)` and returns `void`, so a successful strike on a citizen/heir/slave silently deducts DA; the only visible change is the rendered psyche/loyalty/health number. The durable `zersetungRecords` history (cap 40) is never rendered by any component (grep). CouncilView does show `res.message`, so the two menus disagree. | `showToast(res.message)` on success too, and render the last 3–5 `zersetungRecords` (or all 40) in the existing Codex/polity dossier — no new dashboard. |
| Z-04 | P2 | `propagandaEngine.ts:57-69,284-296` | **Nine of eleven rival techniques are dominated.** For `rival_faction` the only effects are `character_assassination` → −15 influence and everything else → −9; Shadow (+3), deed (−16) and scheme count are identical. DA per influence point: Simple Sabotage 5.0 · Intimidation 5.6 · Character Assassination 6.0 · Pebble Counters 7.2 · Hiring Actors 10.6. Against a rival, `simple_sabotage` (45 DA, −9) beats every other non-assassination technique on cost with the same outcome. | Give rival strikes technique-specific consequences (e.g. −allies, scandal severity, extra Shadow) mirroring the personal-target `PSYCHE_HIT` differentiation, or price every rival technique on the same effect. |
| Z-05 | P2 | `PolityView.tsx:2980-2984,4493-4500,4870-4876`; `CouncilView.tsx:1098-1117` | **Click-blind menus.** Polity buttons render only `tech.name` (tooltip = prose `description`): no DA cost, no psyche/loyalty/health delta, no `disabled` when `dinarii < cost`. Council's `<option>` shows `{tech.name} ({tech.costDinarii} DA)` but nothing about −9 / −15 / disenfranchise at ≤20 or the Shadow stain. | Button label/adjacent chip: `{tech.name} · {cost} DA · Psyche −{hit}` (or `Influence −9/−15` for rivals); `disabled` when unaffordable; put the disenfranchise threshold in Council's helper copy. |
| Z-06 | P2 | `worldRites.ts:217,404,763`; `App.tsx:1511-1524`; `propagandaEngine.ts:57-69`; `docs/civic-life-and-quarter.md:241` | **The world Whisper is one technique and is the dominated one.** `whisperOffer` hard-codes `rumor_seeding` (60 DA, −9, +3 Shadow) on a rival legation where Council's `simple_sabotage` gives −9 for 45 DA. The world/civic layer exposes 1 of 11 techniques with a 33% price premium. The fixed rite is intentional per docs; the finding is price and legibility. | Let the Whisper choose from the eleven (or the three flavour-appropriate ones) and default to the cheapest equivalent; or state in the panel copy that the Whisper is a fixed rite and price it at 45 DA. |
| Z-07 | P2 | `operativeEngine.ts:271-281`; `civicRolesEngine.ts:566-572`; `PolityView.tsx:2405-2409` | **"Missions" counts attempts; the card hides the recurring cost.** `stepOperatives` increments `missionsRun` and overwrites `lastResult` even when `runOperative` returned the campaign untouched (e.g. `Requires 65 DA.`); the Zersetzer card shows Skill/Loyalty/Missions but never the 65 DA/cycle or `Pebble Counters` the next cycle will spend. | Count successful strikes (or rename the visible field "Attempts"); extend `describeOperativeReadiness` with `cycleCostDinarii`, `techniqueName`, `targetName` and show them on the spawn tooltip and operative card. |
| Z-08 | P2 | `propagandaEngine.ts:164-256` (no `schemesExecuted` write); `strategyEngine.ts:2899-2933,2935-3024`; `propagandaEngine.ts:399-412`; `polityEngine.ts:1373-1377` | **Gate credit is inconsistent across rival subversion.** Rival-faction Zersetzung counts; `spreadPropaganda('rival_faction')` (−12 influence for black/deepfake, +5 Shadow) and `leverageRivalScandal` (blackmail −18 influence/+180 DA, expose, imprison −40) do not increment `schemesExecuted`. A player can blackmail a rival for 180 DA and still read "Requires 1 Sieges/Assassinations/Schemes (current: 0)". | Decide one rule: count every successful covert strike against a rival faction (propaganda + leveraged scandal) as a scheme, or document explicitly that only Zersetzung/sleeper/shadow ops count. If counting, reuse one helper so save backfill stays idempotent. |
| Z-09 | P2 | `propagandaEngine.ts:265`; `actionGating.ts:123-154`; `progressionGuide.ts:285-293`; `worldRites.ts:740`; `CouncilView.tsx:1065`; `PolityView.tsx:779,3848` | **Stage gate lives only in the UI.** `applyZersetzung` checks `canPerformAction` (office) but not `canPerformStageGatedFeature('zersetzung')`; all three UIs add `canPerformStageGatedAction` themselves. The operative deliberately assumes `currentOfficeId:'custos_umbrae'` (`operativeEngine.ts:162`) and only the spawn button is stage-limited. Direct engine callers/tests can run Zersetzung at any stage; an existing operative keeps running regardless of the seat. No live UI exploit found — an invariant risk. | Add the stage/feature check inside `applyZersetzung` (or a documented `autonomous` flag for the operative path) and a test that `applyZersetzung` refuses before `hegemon` / pre-vetting. |
| Z-10 | P2 | `propagandaEngine.ts:259-283`; `CouncilView.tsx:1062-1125`; `operativeEngine.ts:271-281` | **No per-cycle limit on manual Zersetzung.** No `officePractices.lastCycle` lock or cooldown; only DA limits the menu. With enough DA one cycle can disenfranchise all three starting rivals: (78−20)/9→7, (70−20)/9→6, (64−20)/9→5 = 18 Simple Sabotage strikes = 810 DA, versus the finite-per-cycle sleeper cells and once-per-cycle office practices. A Zersetzer operative adds an uncapped automatic 18 more. | Add a per-cycle practice lock for Zersetzung (shared with the operative's own budget) or an escalating cost per strike in the same cycle; if uncapped is intentional, say so in the guide and show the projected total. |
| S-01 | **strength** | `propagandaEngine.ts:399-412`; `polityEngine.ts:1373-1377`; `rivalSchemes.test.ts:48-143`; `saveSystem.ts:574-596`; `docs/zersetzung-and-propaganda.md:56` | **Rival Zersetzung counts toward Legifer — verified.** Test: a campaign meeting every Legifer bar except Operations reports exactly `Requires 1 Sieges/Assassinations/Schemes (current: 0).`; one rival `rumor_seeding` strike makes it eligible; two strikes satisfy `consiliarius_ethicorum`'s `minMissions: 2`; non-rival/agent strikes and refused strikes do not count; legacy saves backfill once. | Keep. Mirror the counting for the other rival channels (Z-08) or document the exception. |
| S-02 | **strength** | `worldRites.ts:386-421,731-822`; `WorldRitesPanel.tsx:605-606,870-899`; `docs/civic-life-and-quarter.md:241-242` | **The Whisper is the best-fed-back surface.** Preview is computed by running the real pure engine on a copy (influence before→after, applied Shadow, applied DA); clamped fields carry a `Clamped at the standing bound` note; two-step confirm; feedback in a `role="status"` live region. This is the pattern the Council/Polity menus should copy. | Keep; reuse the measured delta-chip pattern for Z-03/Z-05. |
| S-03 | **strength** | `propagandaEngine.ts:297-377,379-398`; `deedsEngine.ts:22`; `rivalSchemes.test.ts:89-102` | **Person targets have real, durable outcomes.** Heir: affinity −20, mood Rebellious, psyche → 0 removes the heir and writes one asylum record (no duplicate); citizen: loyalty −20, collapses at 0 into the asylum; slave: +15 workRate, −8 health; every strike +3 Shadow, a −16 `Zersetzer` deed, and a capped 40-row ledger. One asylum record per person is enforced. | Keep. The same consequence grammar is what rival techniques lack (Z-04). |

### Repro details and arithmetic
- **Z-01 step-by-step:** (1) fresh campaign, `rivalFactions` influence 78/70/64; (2) set all three `disenfranchised: true`; (3) `spawnOperative(c,'zersetzung')` (260 DA); (4) `stepOperatives`; (5) `firstRivalFaction` returns `rivalFactions[0]` because `find(!disenfranchised)` misses; (6) `applyZersetzung` still charges `45/55/60/65/70/75/80/85/90/95` DA for the chosen id and applies −9 (or −15), +3 Shadow, one record, `schemesExecuted + 1`. Only the 65 DA `pebble_counters` step is asserted at `:163`.
- **Z-02 arithmetic:** Pebble Counters 65 DA per −9 = 7.22 DA per influence point; Simple Sabotage 45 DA per −9 = 5.00. Over the 18 strikes needed for 78/70/64 → ≤20, that is 1,170 vs 810 DA, a 360 DA delta on top of the 260 DA spawn fee.
- **Z-04 ranking (DA per influence point):** 5.00 Simple Sabotage · 5.56 Intimidation · 6.00 Character Assassination · 6.11 Dead Bird · 6.67 Rumor Seeding · 7.22 Pebble Counters · 7.78 Social Isolation · 8.33 Discrediting · 8.89 Relationship Sabotage · 9.44 Time Is a Circle · 10.56 Hiring Actors. Only Character Assassination differs in effect.
- **Z-10 arithmetic:** 78 → (78−20)/9 = 6.44 → 7 strikes; 70 → 5.56 → 6; 64 → 4.89 → 5; total 18 × 45 DA = 810 DA in one cycle. The manual path has no per-cycle lock; the operative path fires again on the next cycle for free.
- **Where the player can see the numbers today:** Council `<option>` shows cost only; WorldRites shows true applied deltas; the operative card shows Skill/Loyalty/Missions and a one-line `lastResult`; the Codex does not render `zersetungRecords`.

### Surface scorecard (loop / feedback / legibility / balance / gate credit)
- **Operative Cadre — Zersetzer:** loop yes (auto), feedback partial (`lastResult` only), legibility poor (no cost/technique), balance poor (overpays, no end-state guard), gate credit yes (rival target).
- **CouncilView — rival Zersetzung:** loop yes, feedback yes (`res.message` inline), legibility partial (cost shown, effect hidden), balance poor (9 dominated), gate credit yes.
- **PolityView — person Zersetzung:** loop yes, feedback poor (failures only), legibility poor (name only), balance mixed (psyche table differentiates), gate credit no by design.
- **World Whisper:** loop yes, feedback excellent (measured, clamped, confirmed), legibility good, balance weak (60 DA vs 45 DA for the same −9), gate credit yes.
- **Propaganda / Infiltration:** loop yes, separate engines; no office or stage gate; no Operations credit (`propagandaEngine.ts:164-256`; `infiltrationEngine.ts:22-131`).
- **Durable history:** `zersetungRecords` exists and is capped, but only the save normalizer and demo walkthrough read it — no player-facing surface (grep, Evidence).

## Wave-2 task
### W2-ZERSETZUNG-01 — Make the Zersetzer operative's strike safe, funded and legible
- **Goal:** an autonomous Zersetzer never spends DA on a faction it cannot decompose, and the Cadre card shows exactly what its next cycle will do and cost before the player spawns it.
- **Files:**
  - `src/game/operativeEngine.ts` — target guard in the `zersetzung` branch of `runOperative` (`115-116`, `157-166`).
  - `src/game/civicRolesEngine.ts` — `describeOperativeReadiness` Zersetzer case (`566-572`).
  - `src/components/PolityView.tsx` — operative card + spawn tooltip (`2355-2380`, `2384-2418`).
  - `src/game/operativeEngine.test.ts`, `src/game/civicRolesEngine.test.ts`.
  - Optional one-paragraph doc parity in `docs/zersetzung-and-propaganda.md`.
- **Acceptance:**
  1. New operativeEngine test: with all rivals `disenfranchised: true`, `stepOperatives` on a campaign holding one Zersetzer leaves `dinarii`, `alignment.shadow`, `stats.schemesExecuted`, `zersetungRecords` and `rivalFactions` unchanged, and `lastResult === 'No active rival faction to decompose.'`.
  2. Second operativeEngine test: with one active rival the strike still yields one ledger row, −9 influence, −65 DA and +1 `rivalSchemesExecuted`.
  3. New civicRolesEngine test: Zersetzer readiness is `ready:false` both when all factions are disenfranchised (`All factions disenfranchised`) and when `dinarii < 65` (`Needs 65 DA`), and the predicate matches what `stepOperatives` actually does.
  4. `describeOperativeReadiness` returns `cycleCostDinarii`, `techniqueName` and `targetName` for the Zersetzer; PolityView's operative card and spawn tooltip render them (e.g. `65 DA/cycle · Pebble Counters → High Commissioner Astrid Lindholm`), so the recurring burn is visible before the 260 DA spawn.
  5. No change to the other eight role branches; `rivalSchemes.test.ts` (5 tests) and the existing `operativeEngine.test.ts` Zersetzer test (`193-207`) keep passing.
  6. Commands: `./node_modules/.bin/tsx --test src/game/operativeEngine.test.ts src/game/civicRolesEngine.test.ts src/game/rivalSchemes.test.ts` → all pass; `npm run lint` → clean.
- **Test sketch:**
  - `const rich = { ...createInitialCampaign(PROFILE), dinarii: 5000, currentOfficeId: 'civis' };`
  - `const dead = { ...rich, rivalFactions: rich.rivalFactions.map(f => ({ ...f, disenfranchised: true })) };`
  - spawn one `'zersetzung'` operative → `const before = spawned.state` → `const after = stepOperatives(before)`.
  - assert `after.dinarii === before.dinarii`, `after.alignment.shadow === before.alignment.shadow`, `after.stats.schemesExecuted === before.stats.schemesExecuted`, `after.zersetungRecords.length === 0`.
  - assert `after.operatives[0].lastResult === 'No active rival faction to decompose.'`.
  - readiness: `assert.deepEqual(describeOperativeReadiness(dead, 'zersetzung').ready, false)`; `assert.match(…targetLabel, /All factions disenfranchised/)`.
  - funded/ready case: one active rival + `dinarii: 100` → `ready:true`, `cycleCostDinarii: 65`, target label names the rival leader.
- **Out of scope:**
  - Re-pricing or adding effects to the eleven techniques (Z-04/Z-05).
  - Per-cycle locks or engine stage gates (Z-09/Z-10); changing `schemesExecuted` counting for propaganda/scandals (Z-08).
  - New panels/dashboards; E2E/Chrome; 3D performance (`Zersetzung3D`).
- **Risk / rollback:** the change is confined to one engine branch, one readiness switch, and one card render; rollback is the two engine edits and the label lines. No save shape changes, no new fields persisted.
- **Non-goals guard:** do not silently change `pebble_counters`' price or the rival damage table in this task; the guard and the truthful label are the whole win.
- **Runner-up / next:** **W2-ZERSETZUNG-02 — legible, confirmed manual Zersetzung.** Show cost + effect per technique in Polity/Council (disable when unaffordable), `showToast` on successful Polity strikes, and render the `zersetungRecords` ledger in the existing Codex/polity dossier.
  - Files: `src/components/PolityView.tsx`, `src/components/CouncilView.tsx`, `src/App.tsx`, plus a focused reducer/render test if one exists.
  - Acceptance by screenshot or DOM assertion needs Chrome, which this seat did not run; the lead should attach a focused E2E.

## Confidence
- **High:** Z-01 silent drain and readiness contradiction — pure engine code, no UI needed to trace; 65 DA/cycle comes from `pebble_counters.costDinarii` (`propagandaEngine.ts:67`); the disenfranchised fallback is explicit at `operativeEngine.ts:116`.
- **High:** S-01 rival scheme → Legifer gate — code plus the existing unit tests read; the counter write and the missions sum are explicit.
- **High:** Z-03 success-only toast and never-rendered ledger — grep over `src` plus the handler body.
- **Medium:** Z-04/Z-02 dominance arithmetic — hand calculation from the table; assumes no hidden effect of technique id on rival targets (the rival branch reads only `character_assassination` plus cost at `:272`).
- **Medium:** Z-08/Z-09/Z-10 — code paths verified, but whether these are intended design decisions is a lead/owner call; docs state no per-cycle cap and do not exclude scandal/propaganda credit explicitly.
- **Medium:** Z-06 — `whisperOffer` is intentionally a fixed rite per `docs/civic-life-and-quarter.md:241`; the finding is price/legibility, not a correctness bug.
- **Unverified:** no unit test, lint, build, browser or E2E was run (per seat instructions); no screenshot of Polity/Council was viewed; line numbers beyond the quoted ranges were not exhaustively checked.
- **Unverified:** whether a normal UI path can drop the player below `hegemon` while keeping operatives (Z-09) was not traced; the cycle call site `strategyEngine.ts:4428` was read statically only.
- **Unverified:** the exact rendered Polity cadence of `stepOperatives` at the current civic stage was not exercised.
- **Unverified:** `Zersetzung3D` performance/overlay parity with `PSYCHE_HIT` was not inspected; the `lore_zersetzer.jpg` plate was not viewed.
- **Unverified:** the WorldRites E2E scripts (`dark-verbs-full.mjs`, `officina-rites.mjs`) were not run; only their documented assertions in `docs/civic-life-and-quarter.md:241-242` were read.
- **Assumption:** the rival branch reads only `technique.id === 'character_assassination'` and `costDinarii`; if a later engine hook adds per-technique rival effects, re-check Z-02/Z-04/Z-06.
- Only file written is this report. No app/tests/git changes.
