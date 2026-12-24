# Wave 98 — Player Kinds Review

*Seat 11 (Player Kinds) · Wave 98 · review only · HEAD `e14e93d9` · read 2026-12-24 06:39–06:45 CET · 24 paths dirty at first read (peer work, untouched).*

One question: after Wave 94–98, does each player kind — sadist, vice-addict, tyrant, Machiavellian, eugenicist, ascetic, role-player, builder/strategist — have a verb loop it can reach, and a name the game gives back?

## Verdict

**Conditional pass — the ascetic's door is finally open; the city still forgets the first thumb.**

- **Fixed, settled by source read.** The ascetic block now renders at Domus in the always-present Hub body, guarded only by `stageUnlocked = canKeepAsceticObservance(campaign)` (`HouseholdHubPanel.tsx:84,486`; `asceticEngine.ts:147–149`; `asceticEngine.test.ts:283–308`). No office is needed. The stipend now needs a coin vow in the 3-cycle chain (`asceticEngine.ts:249–257`): three Empty Cups name you Ascetic and pay 0; the Codex record survives a lapse (`CodexView.tsx:1114–1133`). Wave-91's P1s PK-11-01/02 are closed in fact; PK-11-03 is mitigated.
- **Top finding PK-98-01 (P1).** The Trial of the Thumb's ledger — `spared | humiliated | skipped`, the only persistent record of a campaign's first moral act — is written, normalised and tested, and read by no one. `arenaTrialLedger` is called to answer "completed?" only (`strategyEngine.ts:3895–3904`), and no TSX reads the verdict. After the rite the guided step moves straight to the Examinator's inquiries (`progressionGuide.ts:403–430`). The first thumb has no afterlife.
- **Ascetic ceiling is a wallet (PK-98-02, P2).** Auctoritas is consumed only by display and `asceticStipend` (grep: the engine, `HouseholdHubPanel.tsx:490–493`, `CodexView.tsx:1123–1130`). It converts into the stipend at 1 DA per 5 Au (cap 50), and the Vow of Alms (30 DA → 8 Au) is dominated by the Vigil (10 DA → 3 Au): a probe of the real engine shows a 3-cycle chain of Empty Cup×2+Vigil nets **+17 DA**; 3× Alms nets **−61 DA**. The most charitable vow is the worst buy.
- **Builder guide misnames the owner (PK-98-04, P2).** `progressionGuide.ts:872` says "An Aether Coil is the Steward's charge"; the engine makes the first tier civilian (free to all) and every tier above it a Scientist work (`diplomacyEngine.ts:287–290`; `actionGating.ts:71`). The Steward's instrument is the Port Ledger.
- **Carried, still open (PK-98-05, P2).** The displayed title is still one-axis ethics (`CodexView.tsx:136` → `getMoralAlignmentInfo(ethicalScore)`; `lifeSimEngine.ts:402–423`). No playerKind, oath, ambition, brand echo or dark-arts objective exists in `src` (greps → 0).
- **Dark-triad breadth intact, still late.** Torture (10 techniques, one graded act per cycle, `tortureEngine.ts:323–329`), eugenics, vice, Zersetzung and shadow ops are unchanged and all open at **Hegemon, stage 5 of 5** (`progressionGuide.ts:310–315`). Early crime verbs do exist (manipulate / pickpocket / extort, `lifeSimEngine.ts:548–650`), so the Machiavellian and the vice-addict are not verbless before Hegemon — only their signature arts are.
- **Best-served kinds:** builder/strategist (research lanes, 5-tier power ladder, 200 DA trade corridors, War Table) and role-player (7 civic roles, 21 duties/42 choices, 8 arena callings, 5 audiences). Worst-served as *kinds*: vice-addict and eugenicist (their names arrive at Hegemon); ascetic by *incentive*.

Severity: **P1** = the kind's felt loop is missing or misleading at the moment it should land · **P2** = real but recoverable — legibility, shape or reward-skew debt. `KEEP` rows are strengths to protect.

| Question | Answer | Where |
| :--- | :--- | :--- |
| Can each of the eight kinds reach a verb loop? | Yes — all eight have at least one reachable verb; all dark-triad *signature* arts wait for Hegemon | eight-kinds table; PK-98-06 |
| Does the game name the kind back? | Partly — creation traits and the civic/office title do; the moral title is ethics-only and the first thumb is never named again | PK-98-01, PK-98-05 |
| Is the ascetic's renewal real? | Yes — Domus gate, coin-vow toll, lasting record — but its reward is skewed toward the cheapest coin vow | PK-98-02, probe table |
| Is any kind's guide wrong about its own verbs? | Yes — the builder is told the Steward owns the Aether Coil | PK-98-04 |
| Is one kind served better than another? | Yes — builder and role-player from the citizen stage; vice-addict and eugenicist only at stage 5 | breadth table |

### The eight kinds at HEAD (the breadth question)

| Kind | Live verb loop at HEAD | Earliest gate | Call |
| :--- | :--- | :--- | :--- |
| Sadist | Arena slay/humiliate verdicts; 10 torture techniques (one graded act/cycle); eugenics experiments; Mädchen blood operations. The trial's nonlethal humiliate is stat-only (PK-98-01). | Arena: Magistrate · torture/eugenics: Hegemon · trial: Vetting | **Supported late**; first beat unremembered |
| Vice-addict | Dose once per cycle: soma +4 / nectar +8 / dust +14 Aether, −2 ethics, +8 habit, withdrawal next cycle (`viceEngine.ts:64–68,483–498`); early crime verbs cover the pre-drug stretch. | `vice_economy`: Hegemon | **Partly** — an honest trade, but at stage 5 |
| Tyrant | Imperial dictates, dominance/tyranny engines, terror doctrine at tyranny ≥25 (`doctrineStance.ts:17`), 0.25 fear read. The name comes only from ethics (PK-98-05). | Office/dictate stage | **Partly** — mechanics without recognition |
| Machiavellian | Patron's Thumb ask (Wave 97), manipulation/extort from the citizen stage; propaganda, Zersetzung, shadow ops later. Ask invisible at the thumb (PSY-98-02). | Citizen · Zersetzung/shadow: Hegemon | **Partly** |
| Eugenicist | Trait standard, design, terminate/enslave, experiments, office practices; detail in seat 04. | `eugenics`: Hegemon | **Supported late** |
| Ascetic | 3 vows at Domus, any office; a coin vow unlocks the 3-cycle stipend (+25 DA base) and +2 ethics; title live, record persists; Alms dominated (PK-98-02). | Domus (stage 4/5) | **Supported, skewed** |
| Role-player | Civic role + duties (7 roles / 21 duties / 42 choices), audiences, house name, creation traits shown (`CodexView.tsx:1096–1110`). No oath/ambition; title ethics-only; trial verdict unread. | Citizen onward | **Best content; memory debt** |
| Builder / Strategist | Research (Archivist office), power plants (tier 1 free, tier 2+ Scientist), trade corridors (Steward), War Table; objectives `first_research`, `power_plant`, `council`. Guide misnames the owner (PK-98-04). | Magistrate / office | **Supported; guide debt** |

### Wave-91 items at HEAD

| Wave-91 item | Then | Now (e14e93d9) |
| :--- | :--- | :--- |
| PK-11-01 P1 — ascetic verb behind the Hegemon door | Observances inside the Vice tab; blocked before Hegemon | **Closed.** `canKeepAsceticObservance` = `canAccessStageFeature(campaign,'domus_household')` (`asceticEngine.ts:147–149`); block at `HouseholdHubPanel.tsx:486` is before the vice guard; tested at `asceticEngine.test.ts:283–308`. |
| PK-11-02 P1 — Auctoritas dead; free Empty Cup dominates | Stipend on any streak, cheapest vow paid most | **Mostly closed.** Stipend pays at `streak % 3 === 0` only when `coinVowsInChain > 0` (`:249–257`); the free chain pays 0 DA and 0 ethics (probe). Auctoritas still buys only denarii → PK-98-02. |
| PK-11-03 P2 — label revocable and invisible | No record once the streak lapses | **Mitigated.** `codex-ascetic-record` shows whenever `asceticVow.total > 0` (`CodexView.tsx:1114–1133`), including "(lapsed — the record remains)". The title itself still needs a live streak (as designed). |
| PK-11-04 P2 — PK-03/04/05/06 identity debts | Ethics-only title, no dark-arts objective, no brand echo, no oath | **Still open** → PK-98-05 (title/brand/oath) and PK-98-06 (objective); none is closed by Wave 94–98. |
| KEEP-11-04 — eight arena callings | identity lane at Magistrate | Not re-audited this wave; unchanged in the diffs read. |
| W2-PK-91-01 | as filed | Landed in `501e822` (Wave 94); probe + source + tests confirm the parts above. |

### What each kind's loop still lacks (one line each)

- **Sadist** — an earliest beat that is *seen again*: the trial humiliate is the only pre-Magistrate sadist act and the ledger is unread (PK-98-01).
- **Vice-addict** — a named habit loop before Hegemon; today the first dose is at stage 5 and the prelude is generic extortion.
- **Tyrant** — a title that can say "tyrant" without requiring ethicalScore ≤ −65 (PK-98-05).
- **Machiavellian** — the patron's ask visible at the thumb it constrains (PSY-98-02) and priced honestly on a lost bout (P-98-02).
- **Eugenicist** — the same Hegemon-late shape; the trait and experiment verbs themselves are intact (seat 04).
- **Ascetic** — a non-wallet meaning for Auctoritas and a Vow of Alms that is not dominated (PK-98-02); an engine-side gate (PK-98-03).
- **Role-player** — a read-back of the first thumb (PK-98-01); an oath/ambition the world can hold you to (PK-98-05).
- **Builder / Strategist** — a guide that names the right owner for the power ladder (PK-98-04); the loop itself is the best-served of the eight.

## Evidence inspected

- **Repo state.** `HEAD = e14e93d985c545f7b36413e2498ce67b5a6373d0` (2026-12-24T05:38:57+01:00). First read 06:39:49 CET. `git diff --stat`: 24 dirty paths (docs/screenshots, `CombatArena3D.tsx`, `world3d/skinnedCastAnimation.ts`, arena audio/music, two tests) — none under this seat's subject and none written to. The probe ran against this worktree (dirty files do not touch `asceticEngine.ts`).
- **Engine sources read:** `arenaTrial.ts` (whole, :1–48); `asceticEngine.ts` (:120–262); `verdictMemory.ts`; `arenaPatronage.ts`; `spectacleInterventions.ts:950–1140`; `viceEngine.ts:1–45,60–72`; `tortureEngine.ts:312–334`; `lifeSimEngine.ts:402–423,455–500,540–650`; `diplomacyEngine.ts:275–324`; `actionGating.ts:95–175`; `progressionGuide.ts:285–330,398–430,856–930`; `civicInstruments.ts` (header + :84–130); `strategyEngine.ts:3895–3904`; `saveSystem.ts:662–674`.
- **Components read:** `HouseholdHubPanel.tsx:84,486–520`; `CodexView.tsx:130–185,1096–1145`; greps in `CombatArena3D.tsx`, `ArenaSeasonBoard.tsx`, `CampaignObjectivesPanel.tsx`, `ImperiumWorld3DView.tsx` (not read around; PSY-98 cites those).
- **Tests read:** `asceticEngine.test.ts:1–60,260–312`; `arenaTrial.test.ts:70–107`; cited tests `verdictMemory.test.ts:598,614`; `arenaTrial.test.ts` is a real file and runs under `npm test`'s glob.
- **Docs / prior seats read:** `wave-97/08-lead-closeout.md` (261/261 tests, lint 0, parity 25,280 — quoted, not run); `wave-91/11-player-kinds.md`; `wave-98/03-player-psychology-personas.md` (verdict + findings table); `wave-98/08-programmer.md` (P-98-01/02); task brief for task-63; `CLAUDE.md` guide.
- **Probe.** `./node_modules/.bin/tsx /tmp/w98-pk-probe.ts` — pure `keepObservance` / `asceticStipend` on a Domus campaign from `createInitialCampaign` (vetting complete, `aspirans`, cycle 2, dominance 30, 500 DA, `asceticVow {0,0,-1}`, `auctoritas 0`): `deriveProgressionStage` → `domus`. Results below. This is the only execution evidence; no test-runner, server or browser was started.
- **Greps (enumerated):** `arenaTrial` in `src` non-test → `App.tsx:99,939,944–945,1266,2029`, `arenaTrial.ts`, `progressionGuide.ts:38,109,129,403,414`, `saveSystem.ts:11,662–674`, `strategyEngine.ts:83,3900`, `types.ts:2109`, `spectacleInterventions.ts:31`, `actionGating.ts:17,178`, `ImperiumWorld3DView.tsx:7,9426`, `CampaignObjectivesPanel.tsx:64` — no `verdict` read. `asceticBenediction|asceticAuctoritas` outside engine/tests → only `HouseholdHubPanel.tsx:490–493` and `CodexView.tsx:1123–1130`. `.auctoritas` outside engine → display only. `reignStyle|declaredAmbition|playerOath|playerKind` in `src` → none. `brand` in `aiContext.ts` / `audienceEngine.ts` → 0.
- **Not run:** `npm test`, `npm run lint`, `npm run test:parity`, the E2E suite, any dev server, any concurrent browser.

| Probe | 3-cycle chain result |
| :--- | :--- |
| Empty Cup ×3 (0 DA) | 0 DA, 15 Au, 0 ethics, title Ascetic, 0 stipend paid |
| Empty Cup ×2 + Vigil (10 DA) | **+17 DA** net, 13 Au, +2 ethics, stipend 27 |
| Empty Cup ×2 + Alms (30 DA) | **−2 DA** net, 18 Au, +2 ethics, stipend 28 |
| Vigil ×3 | −4 DA, 9 Au, +2 ethics |
| Alms ×3 | **−61 DA**, 24 Au, +2 ethics |
| `asceticStipend` curve | 0→25, 13→27, 24→29, 40→33, 60→37, 100→45 |

### Commands that back the read-back claim

- `grep -rn "arenaTrial" src --include="*.ts" --include="*.tsx" | grep -v "\.test\."` → the list above; no `.verdict` accessor, only `.completed`.
- `grep -rn "asceticBenediction\|asceticAuctoritas" src --include="*.ts" --include="*.tsx" | grep -v "\.test\."` → `HouseholdHubPanel.tsx:490–493` and `CodexView.tsx:1123–1130` only.
- `grep -rn "reignStyle\|declaredAmbition\|playerOath\|playerKind" src` → none.
- `grep -rni "brand" src/game/aiContext.ts src/game/audienceEngine.ts` → none.
- `grep -rn "Trial of the Thumb" src --include="*.tsx"` → launcher, arena card and guided copy only; no record block.
- `./node_modules/.bin/tsx /tmp/w98-pk-probe.ts` → the probe table above.

## Findings

| ID | Sev | Evidence `file:line` | Impact / repro | Recommended fix |
| :--- | :---: | :--- | :--- | :--- |
| PK-98-01 | **P1** | `src/game/arenaTrial.ts:12–19,21–34`; `strategyEngine.ts:3895–3904`; `spectacleInterventions.ts:1058–1060,1134–1136`; `progressionGuide.ts:403–430`; `App.tsx:2029`; grep of `arenaTrial` non-test | **The first thumb is write-only.** `recordArenaTrialVerdict` stores `{completed, verdict, cycle}`; `arenaTrialLedger` is called only for `.completed` and no TSX ever reads the verdict. Repro: spare (or humiliate) the fallen in the Trial → the ledger says `spared` / `humiliated`; the guided card immediately becomes `Answer Examinator-III (0/4 Inquiries)` (`progressionGuide.ts:403–430`; asserted at `arenaTrial.test.ts:105`), and no Codex, step or NPC ever names the choice again. Stats do move (+4 ethics/−2 dominance/−4 suspicion for spare; −2/+2/+1 for humiliate), so this is an aftermath/identity gap, not a missing effect. | Add a pure read-back (e.g. `arenaTrialRecord(campaign) → {label, line}` or null) and render it in the Codex character sheet and the post-trial guided step; wording distinct for `spared`, `humiliated`, `skipped`, nothing for pending/corrupt. No new save field. |
| PK-98-02 | P2 | `asceticEngine.ts:31–53,138–141,241–258`; consumer greps above; probe table | **Auctoritas is a denarii meter and Alms is the dominated vow.** Stipend = 25 + floor(Au/5), cap 50; +Au from Alms vs Vigil is worth 1 DA per 5 Au, while Alms costs 20 DA more. Probe: EC×2+Vigil **+17 DA** vs EC×2+Alms **−2 DA** (same +2 ethics, same Ascetic title); 3×Alms **−61 DA**. No other consumer of Au or of Benediction (40+) exists, so the kind's "sanctity" is only a wallet and the most ascetic vow is the worst buy. | Give Auctoritas one non-wallet consumer (e.g. civic/NPC/audience recognition at the Benediction tier) or price Alms so it is at least on the Vigil's line; show the next-stipend preview on the vow row. |
| PK-98-03 | P2 | `asceticEngine.ts:147–149,181–207,220–232`; `HouseholdHubPanel.tsx:84,486`; `asceticEngine.test.ts:283–308` | **The ascetic stage gate is UI-only.** `keepObservance` never calls `canKeepAsceticObservance`; only the Hub guard and the test do. A script/agent/save-driving caller can keep a vow at vetting/Citizen; there is no engine refusal or test for pre-Domus. | Call `canKeepAsceticObservance` at the top of `keepObservance` (same reference-return refusal shape); add one test that `keepObservance` refuses at vetting. |
| PK-98-04 | P2 | `progressionGuide.ts:872`; `diplomacyEngine.ts:287–290`; `actionGating.ts:71,95–120` | **Builder is told the wrong office owns the power ladder.** Guide: "An Aether Coil is the Steward's charge". Code: tier 1 is allowed to anyone (civilian infrastructure), tier 2+ needs the **scientist** office, or Imperator/a live grant; Steward carries the Port Ledger. Repro: a Steward-role builder with 180 DA builds the Coil, then the next tier refuses "Requires the scientist office". | Reword the guide to "the first Coil is civilian work; the higher tiers are the Scientist's" or point the Steward line at the Port Ledger; keep the engine. |
| PK-98-05 | P2 | `CodexView.tsx:136,163–181`; `lifeSimEngine.ts:402–423`; `doctrineStance.ts:17`; greps `reignStyle/declaredAmbition/playerOath/brand` → 0 | **Carried PK-03/05/06: the tyrant is named by ethics only.** A high-tyranny, non-negative-ethics ruler is "Pragmatic Citizen"/good tiers; "Pure Evil Tyrant" needs ethicalScore ≤ −65. "Sadistic Tyrant" is the Imperator's mood toward you, not a player style. The selection is already displayed as creation traits (`CodexView.tsx:1096–1110`) but nothing is chosen as oath/ambition; brand does not reach `aiContext`/`audienceEngine`. | One derived reign-style title from ethics + tyranny + shadow + dominance in the Codex (no new save field); one "declared ambition" pick at creation if the wave wants the identity debt closed. |
| PK-98-06 | P2 | `progressionGuide.ts:310–315,788–930`; `viceEngine.ts:17–20`; `lifeSimEngine.ts:548–650` | **Dark-triad signature arts all open at Hegemon (5/5).** The pre-Hegemon vocabulary is shared crime (manipulate/pickpocket/extort) and the arena; torture, eugenics, vice, Zersetzung and shadow ops arrive after four stages in which the kind existed only as a creation card. PK-04's dark-arts objective is still absent from the 12 objectives. | Carried: add one dark-arts objective at Hegemon and/or surface the earliest office-unlocked art one stage earlier; do not reopen the Hegemon gate for the economy. |

### Finding detail (repro, one line each)

- **PK-98-01 write path.** `spectacleVerdict` calls `recordArenaTrialVerdict(campaign, 'humiliated')` for the humiliate thumb (`spectacleInterventions.ts:1058–1060`) and `'spared'` for the spare (`:1134–1136`); cancelling the trial writes `'skipped'` (`App.tsx:2029`); `applyCombatOutcomeBase` writes `'skipped'` if the ledger is empty after an `arena_trial` result (`strategyEngine.ts:3895–3904`).
- **PK-98-01 read path.** `arenaTrialPending` only checks `!vetting.completed && !arenaTrial.completed` (`arenaTrial.ts:17–19`); `arenaTrialLedger` appears once outside its module in a `.completed` test; `saveSystem.ts:662–674` normalises the ledger (keeps the verdict), and nothing else imports it. The `verdict` field is read only by `arenaTrial.test.ts` and `verdictMemory.test.ts`.
- **PK-98-01 consequence in the guide.** With the trial done, `getGuidedNextStep` falls into the `passed < totalInq` branch and returns "Answer Examinator-III (0/4 Inquiries)" (`progressionGuide.ts:422–430`). The trial's detail text exists only while it is pending (`:403–416`).
- **PK-98-02 arithmetic.** `asceticStipend(a) = min(50, 25 + floor(a/5))` (`asceticEngine.ts:138–141`); `ASCETIC_REWARD_DINARII = 25`, interval 3, reward ethics +2 (`:66–69`, `:249–255`). Every 3-cycle stipend pays +2 ethics whether the chain had 1 coin vow or 3; the only thing extra Au buys is +1 DA per 5.
- **PK-98-02 stake.** Alms (30 DA) gives 8 Au → +1.6 DA/cycle of stipend; Vigil (10 DA) gives 3 Au → +0.6 DA. Even at 100 Au the cap is 50; the extra 20 DA spent on Alms over Vigil needs 40 more Au (five Alms) to earn back 2 DA. There is no route where Alms is the rational vow.
- **PK-98-03 reproduction.** `keepObservance(createInitialCampaign(PROFILE), 'vow-of-alms')` passes `canKeepObservance` (`:181–207`: only one-vow-per-cycle and no-vow-same-cycle checks) and deducts 30 DA at vetting; only `HouseholdHubPanel.tsx:84,486` hides the buttons. No test asserts the engine refuses.
- **PK-98-04 reproduction.** `expandPowerPlant` reads `gate = canPerformAction(campaign,'power_plant')` before computing the tier; `if (tier > 1 && !gate.allowed)` blocks (`diplomacyEngine.ts:283–290`). Tier 1 is explicitly called "civilian infrastructure" in the comment at `:287–289`. The guide sentence is the only place that calls the Coil the Steward's.
- **PK-98-05 reproduction.** A player who takes dictatorship-era tyranny acts but keeps ethics above −25 is still titled "Pragmatic Citizen"; the only "Tyrant" string from the player sheet is at ethics ≤ −65. `alignment.tyranny` is read for doctrine (`doctrineStance.ts:17`) and NPC mood (`npcSentiment.ts:36`), never for a title.
- **PK-98-06 reproduction.** `getCampaignObjectives` ids: vetting, civic_duty, first_arena, imperator_demand, dynasty, brokers_scale, first_research, power_plant, monstrum, first_wunderwaffe, skills, council (`progressionGuide.ts:788–930`). No torture / eugenics / vice / Zersetzung objective exists.
- **Carried not re-filed:** PSY-98-01 (chant forecast), PSY-98-02 (patron ask invisible — now also the Machiavellian's stake), PSY-98-04 (flat mercy), PSY-98-05 (unseen verdict ledger; distinct from PK-98-01), PSY-98-07 (alternation resets the ladder), P-98-02 (defeat on a verdict card priced as refusal), RT-97-02.
- **KEEP (protect).** Ascetic engine purity and Domus gate (above); `arenaTrial.ts` ledger isolation — trial wins move no XP, loot, gladWins or remains (`strategyEngine.ts:3895–3904`; `arenaTrial.test.ts:72–104`); verdict ladder/satiety arithmetic (`verdictMemory.ts:52–56,175–238`); early crime verbs (`lifeSimEngine.ts:548–650`); civic instrument mapping research→archivist, licensing→envoy, trade→steward (`civicInstruments.ts:84–88`).

### Negative evidence (what would have changed the verdict)

- A consumer of `arenaTrial.verdict` outside `arenaTrial.ts` and tests — none; the grep list is above.
- A second consumer of `auctoritas` / `asceticBenediction` other than the two displays — none.
- An engine-side stage check in `keepObservance` — absent.
- A `playerKind` / `reignStyle` / `declaredAmbition` / `playerOath` field in `src` — none.
- A `brand` read in `aiContext.ts` or `audienceEngine.ts` — none.
- A dark-arts objective in `getCampaignObjectives` — none (12 ids listed).
- A pre-Hegemon vice dose (checked `blockedViceAction`, `viceEngine.ts:17–20`) — none.
- A guide sentence correcting "Steward's charge" — none at `progressionGuide.ts:872`.

### Overlap guard

- **PK-98-01 is not PSY-98-05.** PSY-98-05 is the per-bout `arenaVerdictHistory` ("mob remembers") not being rendered; PK-98-01 is the permanent `vetting.arenaTrial` ledger never being *read* at all, after the trial is over. Either can be fixed alone.
- **PSY-98-02 is the Machiavellian stake in the thumb**, not re-filed: I only note that the new patron ask is the one Wave-97 lever a schemer-kind can use, and it is invisible at the choice point.
- **P-98-02** (a lost patron bout with a verdict card is priced/narrated as a refusal) is a programmer finding; the player-kinds consequence is that the schemer's only new thumb stake is also mis-priced on defeat — same fix, one owner.
- **Seat 04 owns the eugenicist detail**; my eugenicist row only places its gate and loop among the other kinds.
- **Seat 05 owns lore voice**; PK-98-01 asks for a read-back of an existing field, not new fiction.

## Wave-2 task

### W2-PK-98-01 — Let the first thumb be remembered (read back the Trial ledger)

- **Goal:** Make the already-persisted `vetting.arenaTrial.verdict` a named, permanent civic record: one pure selector in `arenaTrial.ts` turns `spared | humiliated | skipped` into a short `{label, line}` recollection; the Codex character sheet and the post-trial vetting guided step display it. Spare, humiliate and skip each become a remembered choice, not only a stat delta. No new save field — the ledger and its normaliser exist (`types.ts:2109`; `saveSystem.ts:662–674`; `arenaTrial.ts:36–48`).
- **Files:** `src/game/arenaTrial.ts`; `src/game/arenaTrial.test.ts`; `src/components/CodexView.tsx`; `src/game/progressionGuide.ts`; `docs/gameplay-complete-guide.md` (one line). No new screen, route or save field.
- **Acceptance:**
  - New pure record returns `null` with no ledger or a corrupt/pre-migration one (use `normalizeArenaTrialLedger`), and three distinct non-empty lines for `spared`, `humiliated`, `skipped`; a second `recordArenaTrialVerdict` cannot overwrite the first (`arenaTrial.test.ts:70` stays true).
  - `CodexView` renders the line whenever the ledger exists (including after `vetting.completed`), inside a `data-testid="codex-trial-record"`; `getGuidedNextStep(campaign)` while still vetting with a completed trial names the chosen verdict in its `detail` (title remains `Answer Examinator-III (n/4 …)`, CTA unchanged), also for `skipped` (App.tsx:2029).
  - Command: `./node_modules/.bin/tsx --test src/game/arenaTrial.test.ts` passes with new cases covering: all three verdicts round-trip from `spectacleVerdict` → `normalizeArenaTrialLedger` → the record; null for pending/legacy; `renderToStaticMarkup(CodexView …)` contains `codex-trial-record` after the trial and nothing before it. Then `npm run lint` and `npm test` stay green.
- **Out of scope:** no change to trial/verdict payouts, crowd, satiety, chant, patron asks, XP/loot, vetting gating or the `arenaTrial` save shape; no new NPC or LLM dialogue; no edits to torture, eugenics, vice, Zersetzung, ascetic vow numbers (runner-up), the arena UI or its camera.
- **Runner-up:** **W2-PK-98-02** — rebalance the ascetic vows so the Vow of Alms is not dominated (give Auctoritas a second, non-denarii consumer at the Benediction tier, or price Alms on the Vigil's line; show the next-stipend preview). Small, pure engine + Hub copy + tests; it would close PK-98-02, not PK-98-01.

## Confidence

**High** for PK-98-01, PK-98-02 and PK-98-04: the ledger readers, consumer greps and vow arithmetic are direct source + probe evidence. **Medium** for severity labels (a judgement, not a measurement) and for the "kind" mapping itself (no kind field exists, so kinds are my grouping of signposts and verb sets).

- **Unverified — not executed:** no `npm test`, `npm run lint`, `npm run test:parity`, E2E, server or browser. Wave-97's 261/261, lint 0 and parity 25,280 are quoted from its close-out, not rerun.
- **Unverified — the trial in play:** I did not play the Trial of the Thumb, run the Playwright path or the 3D arena; whether the omission is actually felt, and whether the 2D `BattleSummary` happens to echo the verdict somewhere my `arenaTrial`/`verdict` greps missed, is inferred, not observed. The "no reader" claim is a static grep over `src` non-test hits; there may be a dynamic or property-spread read I did not find.
- **Unverified — counts quoted, not recounted:** "21 duties / 42 choices", "5 audiences", "8 callings", "7 roles" come from `CLAUDE.md` / prior seats; the "10 torture techniques" comes from counting `TORTURE_TECHNIQUES` entries — I did not exercise their loop.
- **Unverified — other seats' ground:** eugenics trait/design effects, the Zersetzung/operative tree, the vice withdrawal numbers and the patron's-thumb tests were read at a glance or cited from seats 03/04/08, not independently audited.
- **Unverified — stage names:** "earliest gate" is read from `canAccessStageFeature` (`progressionGuide.ts:285–320`) and `canKeepAsceticObservance`; the office-bypass/grant paths and the guide's own stage copy for every screen were not all checked.
- Probe scope: one constructed Domus campaign (`aspirans`, 500 DA, cycle 2); the probe is a /tmp script, not committed, and numbers assume a fresh chain with no previous `auctoritas`.

Only file written is this report. No app/tests/git changes.
