# Wave 101 — Player Kinds Review

*Seat 11 (Player Kinds) · Wave 101 · review only · HEAD `67a6d28cddd40d360c726e5f4d0a8b1340ef41fc` · read 2026-12-24 15:45–16:02 UTC · 106 paths dirty at last read (peer work, untouched).*

One question: after Wave 99–101, does each player kind — sadist, vice-addict, tyrant, Machiavellian, eugenicist, ascetic, role-player, builder/strategist — have a verb loop it can reach and a name the game gives back?

## Verdict

**Conditional pass — the first thumb now echoes on the Acta, but the vice gate leaks at the first rite and the ascetic gate is still UI-only.**

- **New top finding PK-101-01 (P1). The vice gate does not hold at the first rite.** A fresh vetting campaign's Trial of the Thumb is an `arenaShow` (`spectacle: true`, `phase: 'player'` — `arenaShow.ts:811`; probe) and its theatre renders `Dose Aurelia Vex: alcohol · soma · nectar · dust` whenever `combat.spectacle && combat.phase === 'player'` (`CombatArena3D.tsx:7600–7625`, test id `spectacle-dose-${substance}` at `:7613`; `App.tsx:2071–2085` forwards without another check). `spectacleDose` (`spectacleInterventions.ts:193–208`) refuses only "no bout and no arenaShow" or a settled sand, and never calls `blockedViceAction` (`viceEngine.ts:18–21`), the check that refuses the home dose with `Complete the Trial of Spirit (Vetting) before exercising imperial authority.` (`actionGating.ts:131`). Probe at vetting: `spectacleDose(c, trialCombat, 'soma')` → `ok:true`, `"Aurelia Vex is dosed with soma. The crowd smells the fix."`, stock 12→11, habit 0→10, `lastPlayerDoseCycle` 1; three somas → habit 30, stock 9; nectar → habit 8, stock 6→5; alcohol → −25 DA. The sovereign's first dose lands on the screen that grants no XP, loot or career (`strategyEngine.ts:3893–3903`), two stages before `vice_economy` opens at Hegemon (`progressionGuide.ts:317–322`; the tab enforces it at `HouseholdHubPanel.tsx:96`). The guide documents arena-show dosing (`gameplay-complete-guide.md:361`), so the fix is a stage gate on `spectacleDose` plus hiding the tray, not a rewrite of the arena dose.
- **The first thumb is no longer write-only (PK-101-02, P2, down from P1).** Wave 99's Acta verdict face now prints the trial choice while it is the newest chronicle entry (`actaDiurna.ts:262,317,465–477`, board at `ImperiumWorld3DView.tsx:4099,4150,4330–4335`), the veteran blurb carries a belief line (`actaDiurna.ts:533–540`), and a humiliate writes an `arena_humiliation` deed (`spectacleInterventions.ts:903–975`, deed read-back `PolityView.tsx:2044–2078`). Probe: after spare → Acta line `CYCLE 1 — “The sands spare Murmill — the thumbs turn up”`; after humiliate → `CYCLE 1 — “The sands mock Murmillo — the crowd howls”` and one deed. What stays open: `arenaTrial.verdict` is still read by no one outside `arenaTrial.ts`/tests (grep `.verdict` non-test → record write only at `arenaTrial.ts:31`), the Acta line is transient (newest-entry selector), the guided detail stays generic (`Answer Examinator-III (0/4 Inquiries)`), a spare writes `deeds []`, and there is no `codex-trial-record`.
- **Ascetic engine gate still missing (PK-98-03, P2, re-probed).** On the same vetting campaign, `keepObservance(c, 'vow-of-the-empty-cup')` → `ok:true`, `"You keep the Vow of the Empty Cup. +5 Auctoritas."`, `emptyCupKeep` stamped, Au 5, streak 1 — while `consumeSubstance(c, 'soma', 'player')` is refused by the vetting gate. `keepObservance` (`asceticEngine.ts:309–370`) and `canKeepObservance` (`:270–302`) still never call `canKeepAsceticObservance` (`:187–189`); only the Hub guard does (`HouseholdHubPanel.tsx:84`).
- **Ascetic wallet debt unchanged (PK-98-02, P2, re-probed).** Re-running the Wave 98 probe at HEAD reproduces the same table: Empty Cup ×2 + Vigil nets **+17 DA**; Empty Cup ×2 + Alms **−2 DA**; Alms ×3 **−61 DA**. Auctoritas still converts only through `asceticStipend` (display consumers only: `HouseholdHubPanel.tsx:490–493`, `CodexView.tsx:1123–1130`), and the 300 DA/cycle household upkeep (`financeEngine.ts:108,117–135`, charged at `strategyEngine.ts:4764–4778`) now dwarfs a 25–50 DA stipend paid every three cycles.
- **Carried, still open (P2).** Builder guide still says "An Aether Coil is the Steward's charge" (`progressionGuide.ts:872`, file untouched since the Wave 98 baseline) — PK-98-04. Displayed title is still ethics-only: `CodexView.tsx:136` → `getMoralAlignmentInfo(campaign.ethicalScore)` (`lifeSimEngine.ts:402–407`); grep `reignStyle|declaredAmbition|playerOath|playerKind` in `src` → none — PK-98-05. Still 12 objectives, none for the dark arts (`progressionGuide.ts:788–930`) — PK-98-06.
- **Machiavellian legibility improved by read.** Wave 99 wires the patron's ask to the thumb and the victory sheet via `stagedPatronAsk` (`arenaPatronage.ts:423–443`; imported `CombatArena3D.tsx:110`, memo `:5161–5164`, test ids `arena-theatre-patron-ask` `:6069` and `spectacle-verdict-patron` `:7842`). Not played; helper + call sites only.
- **Best-served kinds** unchanged: builder/strategist and role-player. **Worst-served as kinds:** vice-addict (loop now starts at Vetting through an unguarded side door), eugenicist (name at Hegemon), ascetic by incentive and engine gate.

Severity: **P1** = the kind's felt loop is missing or misleading at the moment it should land · **P2** = real but recoverable — legibility, shape or reward-skew debt. `KEEP` rows are strengths to protect.

| Question | Answer | Where |
| :--- | :--- | :--- |
| Can each of the eight kinds reach a verb loop? | Yes — and the vice loop now starts at Vetting through the trial tray; all dark-triad *signature* arts still wait for Hegemon | breadth table; PK-101-01; PK-98-06 |
| Does the game name the kind back? | Partly — creation traits, office titles, the Acta verdict line and the humiliate deed; the moral title is ethics-only and the trial ledger is still never read | PK-101-02, PK-98-05 |
| Is any stage gate honest at the first stages? | No — the arena dose bypasses `vice_economy` at Vetting; the ascetic gate is UI-only | PK-101-01, PK-98-03 |
| Is the ascetic's renewal real? | Yes in the Hub (Domus, coin-vow toll, lasting record, Empty Cup now voids on a same-cycle dose); engine gate absent; reward still skewed to the cheapest coin vow | PK-98-02, PK-98-03, probe table |
| Is any kind's guide wrong about its own verbs? | Yes — the builder is told the Steward owns the Aether Coil | PK-98-04 |

### The eight kinds at HEAD (the breadth question)

| Kind | Live verb loop at HEAD | Earliest gate | Call |
| :--- | :--- | :--- | :--- |
| Sadist | Arena slay/humiliate verdicts; torture; eugenics; Mädchen blood operations. Trial humiliate now leaves an `arena_humiliation` deed + an Acta line; spare leaves no deed and only a transient Acta line (PK-101-02). | Arena: Magistrate · torture/eugenics: Hegemon · trial: Vetting | **Supported late**; first beat visible, not permanent |
| Vice-addict | Dose once per cycle; home dose is Hegemon/Chemist-gated, but the trial's dose tray works at Vetting (probe: soma → habit 10, stock 12→11). | **Vetting via the trial tray (leak)**; Vice & Labs: Hegemon or Chemist | **Now starts early — through a side door** (PK-101-01) |
| Tyrant | Imperial dictates, dominance/tyranny engines, terror doctrine at tyranny ≥25 (`doctrineStance.ts:17`), 0.25 fear read. Named only by ethics (PK-98-05). | Office/dictate stage | **Partly** — mechanics without recognition |
| Machiavellian | Patron's Thumb ask now rendered at the bout HUD and victory sheet (`stagedPatronAsk`); manipulation/extort from the citizen stage; propaganda, Zersetzung, shadow ops later. | Citizen · Zersetzung/shadow: Hegemon | **Partly** — ask legibility wired |
| Eugenicist | Trait standard, design, terminate/enslave, experiments, office practices; detail in seat 04. | `eugenics`: Hegemon | **Supported late** |
| Ascetic | 3 vows at Domus in the Hub (any office); coin vow unlocks the 3-cycle stipend; Empty Cup now voids on a same-cycle dose (`asceticEngine.ts:232–260`); title live, record persists; Alms dominated; engine gate absent. | Domus (stage 4/5) | **Supported, skewed; gate is UI-only** |
| Role-player | Civic role + duties (7 roles / 21 duties / 42 choices), audiences, house name, creation traits shown (`CodexView.tsx:1096–1110`). No oath/ambition; title ethics-only; first thumb echoed transiently. | Citizen onward | **Best content; memory debt reduced** |
| Builder / Strategist | Research (Archivist office), power plants (tier 1 free, tier 2+ Scientist), trade corridors (Steward), War Table; objectives `first_research`, `power_plant`, `council`. Guide misnames the owner (PK-98-04). | Magistrate / office | **Supported; guide debt** |

### Wave-98 → Wave-101 status

| Wave-98 item | Status at HEAD 67a6d28c | Evidence |
| :--- | :--- | :--- |
| PK-98-01 P1 — first thumb write-only | **Downgraded to P2, partly closed.** Verdict Acta face + veteran belief line + humiliating deed now echo it; ledger still unread, line transient, spare leaves no deed, guided detail generic → PK-101-02 | probe 2; `actaDiurna.ts:262,317,465–477,533–540`; grep `.verdict` → record write only |
| PK-98-02 P2 — Auctoritas wallet; Alms dominated | **Open, unchanged.** Probe rerun identical; 300 DA/cycle upkeep now dwarfs the 25–50 DA/3-cycle stipend | probe 3; `financeEngine.ts:108,117–135` |
| PK-98-03 P2 — ascetic gate UI-only | **Open, re-probed.** `keepObservance` succeeds at vetting | probe 4; `asceticEngine.ts:187–189,309–370` |
| PK-98-04 P2 — builder guide names the wrong office | **Open, unchanged.** `progressionGuide.ts:872` text intact; file not in the baseline..HEAD diff | `progressionGuide.ts:872` |
| PK-98-05 P2 — ethics-only title, no oath/ambition | **Open.** `CodexView.tsx:136` → `lifeSimEngine.ts:402–407`; greps in `src` → none | `CodexView.tsx:136`; `lifeSimEngine.ts:402–407` |
| PK-98-06 P2 — dark-triad arts at Hegemon; no dark-arts objective | **Open.** Same 12 objective ids, none dark-arts; `vice_economy` still Hegemon | `progressionGuide.ts:317–322,788–930` |
| W2-PK-98-01 — Codex trial-record read-back | **Not shipped.** No `codex-trial-record`, no record selector, no `.verdict` reader | greps → 0 |
| PSY-98-02 — patron ask invisible at the thumb | **Wired by read.** `stagedPatronAsk` helper + HUD/sheet test ids | `arenaPatronage.ts:423–443`; `CombatArena3D.tsx:110,5161–5164,6069,7842` |
| KEEP-11-04 — eight arena callings | Not re-audited; unchanged in the diffs read | — |

### What each kind's loop still lacks (one line each)

- **Sadist** — permanence for the first thumb: a spare leaves no deed and the Acta line lasts only while it is newest (PK-101-02).
- **Vice-addict** — a designed, named pre-Hegemon on-ramp; today the first dose arrives at the trial through an unguarded tray (PK-101-01).
- **Tyrant** — a title that can say "tyrant" without requiring ethicalScore ≤ −65 (PK-98-05).
- **Machiavellian** — nothing new from this seat at its gate: the ask is now shown; defeat pricing stays with seat 03.
- **Eugenicist** — unchanged Hegemon-late shape (seat 04).
- **Ascetic** — an engine gate and a non-wallet meaning for Auctoritas; Alms still dominated (PK-98-02, PK-98-03).
- **Role-player** — a permanent read-back of the first thumb; an oath/ambition the world can hold you to (PK-101-02, PK-98-05).
- **Builder / Strategist** — a guide that names the right office for the power ladder (PK-98-04).

## Evidence inspected

- **Repo state.** `HEAD = 67a6d28cddd40d360c726e5f4d0a8b1340ef41fc` (2026-12-24T08:04:55+01:00, "feat: add immersive cast 3D models, textures, and team waves 97-99 documentation"). First read 15:45 UTC, last 16:01 UTC; 106 dirty paths at last read — peer work, never written to. Baseline diff `git diff --stat e14e93d..HEAD -- src/game src/components src/App.tsx`: 40 files changed; player-kind-relevant: `CombatArena3D.tsx` 215, `actaDiurna.ts` 159, `arenaPatronage.ts` 34, `asceticEngine.ts` 141, `lifeSimEngine.ts` 26, `viceEngine.ts` 15, `spectacleInterventions.ts` 18, `strategyEngine.ts` 11, `saveSystem.ts` 1, `types.ts` 2. `progressionGuide.ts`, `arenaTrial.ts`, `HouseholdHubPanel.tsx`, `CodexView.tsx` are not in that diff.
- **Engine sources read:** `spectacleInterventions.ts:193–230,903–975,986–1160`; `arenaShow.ts:811`; `arenaTrial.ts:12–34,36–48`; `asceticEngine.ts:31–53,55–72,81–91,119–124,165–204,208–222,232–260,270–302,309–370,393–407`; `viceEngine.ts:14–36,419–470,504`; `actaDiurna.ts:216–230,262–350,443,465–477,533–540`; `verdictMemory.ts:175–238`; `strategyEngine.ts:3893–3903,4764–4778`; `financeEngine.ts:108–135`; `lifeSimEngine.ts:402–407`; `progressionGuide.ts:158–164,290–322,403–430,872,788–930`; `actionGating.ts:131`.
- **Components read (grep + windows):** `CombatArena3D.tsx:110,5160–5166,6069,7600–7625,7842`; `App.tsx:1218–1266,2071–2085`; `HouseholdHubPanel.tsx:3,84–96,486–493`; `CodexView.tsx:12–15,136,1096–1133`; `ImperiumWorld3DView.tsx:938,4099,4150,4330–4335`; `PolityView.tsx:2044–2078`; `arenaPatronage.ts:423–443`.
- **Docs / prior seats read:** `wave-98/11-player-kinds.md` (whole); `wave-101/04-eugenicist-doctrine.md` layout; `wave-101/03-player-psychology-personas.md`, `05-storyteller-lore.md`, `15-propagandist.md` (trial mentions only, overlap guard); `wave-101/13-chemist.md` findings list (overlap guard, no trial-access finding); `docs/gameplay-complete-guide.md:360–362,478`; `docs/civic-life-and-quarter.md:380`; `docs/civic-art-direction.md:479–485`.
- **Probes (tsx scripts under /tmp, never committed):** `/tmp/w101-pk-probe.ts` (trial in vetting + dose), `/tmp/w101-pk-probe2.ts` (verdict → Acta/deed/guide), `/tmp/w101-pk-probe4.ts` (ascetic keep + home dose at vetting), `/tmp/w98-pk-probe.ts` (chain arithmetic, rerun at HEAD). Commands: `./node_modules/.bin/tsx /tmp/<probe>.ts`.
- **Greps:** `canAccessStageFeature|vice_economy|blockedViceAction|canUseOffice|isArenaTrial` in `spectacleInterventions.ts` → only `arena_trial` literals at `:1000,1072,1148`; no stage gate. `arenaTrial` non-test lines with `verdict` → only the record write `arenaTrial.ts:31`. `codex-trial-record|trialRecord|arenaTrialRecord` → none. `reignStyle|declaredAmbition|playerOath|playerKind` in `src` → none. `asceticBenediction|asceticAuctoritas` non-test → engine + `HouseholdHubPanel.tsx:490–493` + `CodexView.tsx:1123–1130` only. `stagedPatronAsk` → helper + `CombatArena3D.tsx:110,5161–5164`.
- **Not run:** `npm test`, `npm run lint`, `npm run test:parity`, E2E, any dev server or browser.

### Probe 1 — the trial offers the vice-addict's first dose at Vetting (`/tmp/w101-pk-probe.ts`)

| Step | Output |
| :--- | :--- |
| `createInitialCampaign(PROFILE)` | `stage vetting`, `vetting.completed false`, `canAccessStageFeature(vice_economy)` false; `viceState.stock` soma 12 / nectar 6 / dust 0; dealers 2; addiction 0; DA 460 |
| trial launch | `allowed:true`; combat `{spectacle:true, arenaShow:true, phase:'player'}`; hero Aurelia Vex 113 hp, Sentinel-IV 80, Brutus (Molossian War Hound) 46; 3 enemies |
| `spectacleDose('soma')` | `ok:true` — "Aurelia Vex is dosed with soma. The crowd smells the fix."; stock 12→11; habit 0→10; `lastPlayerDoseCycle` 1; DA 460 |
| `spectacleDose('nectar')` | `ok:true`; stock 6→5; habit 0→8; `lastPlayerDoseCycle` 1 |
| `spectacleDose('alcohol')` | `ok:true`; habit 0 (unchanged); DA 460→435 |
| soma ×3 | habits 10, 20, 30; stock 12→11→10→9; `lastPlayerDoseCycle` 1; withdrawal 0; DA 460 |

### Probe 2 — what the first thumb now leaves behind (`/tmp/w101-pk-probe2.ts`, forced victory over the 3 trial enemies)

| Verdict | Ledger | chronicle[0] id / headline | Acta line 1 | deeds | guided next |
| :--- | :--- | :--- | :--- | :--- | :--- |
| spare | `{completed:true, verdict:'spared', cycle:1}` | `arena_verdict_1_3_spare` — "The sands spare Murmillo Arena Champion — the thumbs turn up" | `CYCLE 1 — “The sands spare Murmill — the thumbs turn up”` | `[]` | title `Answer Examinator-III (0/4 Inquiries)`, generic detail |
| humiliate | `{completed:true, verdict:'humiliated', cycle:1}` | `arena_verdict_1_3_humiliate` — "The sands mock Murmillo Arena Champion as Diaper of Shame (+2 more) — the crowd howls" | `CYCLE 1 — “The sands mock Murmillo — the crowd howls”` | `[{kind:'arena_humiliation', note:'Humiliated Murmillo Arena Champion — Diaper of Shame · Retiarius Trident-Master — Pacifier Sceptre · Caspian Arena Lion — Pram of the Fallen before the tiers at the verdict.'}]` | same generic detail |

- Veteran blurb tail — spare: "The city breathes easier; trust rises in the Forum."; humiliate: "The city laughs, and mutters behind their hand; resentment rises in the Forum." (`actaDiurna.ts:533–540`). Stats moved: spare ethics 40 / dominance 16; humiliate ethics 34 / dominance 20.
- With an empty fallen-name list a forced spare produced `CYCLE 1 — “The sands spare the — the thumbs turn up”`: the generic lead "the fallen opponent" is clipped at the 7-char victim budget (`actaDiurna.ts:216–230,443`). Edge case only; the normal card is 47 chars (`05-storyteller-lore.md`).

### Probe 3 — Wave-98 chain arithmetic re-run at HEAD (`/tmp/w98-pk-probe.ts`, constructed Domus campaign, 500 DA, cycle 2, Au 0)

| 3-cycle chain | Net DA | Au | Ethics | `asceticStipend(Au)` |
| :--- | ---: | ---: | ---: | ---: |
| Empty Cup ×3 | 0 | 15 | 0 | 28 (nothing paid — no coin vow) |
| Empty Cup ×2 + Vigil | **+17** | 13 | +2 | 27 |
| Empty Cup ×2 + Alms | **−2** | 18 | +2 | 28 |
| Vigil ×3 | −4 | 9 | +2 | 26 |
| Alms ×3 | **−61** | 24 | +2 | 29 |

`asceticStipend` curve: 0→25, 3→25, 13→27, 24→29, 40→33, 60→37, 100→45.

### Probe 4 — ascetic gate at Vetting (`/tmp/w101-pk-probe4.ts`, same fresh vetting campaign, cycle 1)

- `keepObservance(c, 'vow-of-the-empty-cup')` → `ok:true`, "You keep the Vow of the Empty Cup. +5 Auctoritas."; `emptyCupKeep` stamped, Au 5, streak 1, total 1, DA 460.
- `consumeSubstance(c, 'soma', 'player')` after it → `ok:false`, "Complete the Trial of Spirit (Vetting) before exercising imperial authority." (the home path's `blockedViceAction`, `viceEngine.ts:18–21,425`).
- `keepObservance(c, 'vow-of-vigil')` → `ok:false`, "No such observance is written in the ascetic's ledger." — the probe used an old id; `OBSERVANCES` at `:31–53` holds `vow-of-alms` and `vow-of-the-empty-cup`, and the guide names the third `ascetic-observance-vigil-of-the-cold-lamp` (`gameplay-complete-guide.md:478`). Not re-tested.

### Commands that back the gate claim

- `grep -n "canAccessStageFeature\|vice_economy\|blockedViceAction\|canUseOffice\|arena_trial\|isArenaTrial" src/game/spectacleInterventions.ts` → `:1000,1072,1148` only (all `arena_trial` verdict branches); no stage-gate call.
- `sed -n 193,215p src/game/spectacleInterventions.ts` → `spectacleDose` preconditions: `if (!bout && !combat.arenaShow)` and `phase === 'victory' || 'defeat'` only.
- `sed -n 7600,7625p src/components/CombatArena3D.tsx` → `{combat.spectacle && combat.phase === 'player' && (` … `data-testid={`spectacle-dose-${substance}`}` … `disabled={capped}`.
- `grep -n "handleSpectacleDose" -A 12 src/App.tsx` → `spectacleDose(campaign, combat, substance)` with no stage check.
- `grep -rn "arenaTrial" src --include="*.ts" --include="*.tsx" | grep -v "\.test\." | grep -E "verdict"` → `arenaTrial.ts:31` (the write) only.

## Findings

| ID | Sev | Evidence `file:line` | Impact / repro | Recommended fix |
| :--- | :---: | :--- | :--- | :--- |
| **PK-101-01** | **P1** | `spectacleInterventions.ts:193–208`; `arenaShow.ts:811`; `CombatArena3D.tsx:7600–7625`; `App.tsx:2071–2085`; `viceEngine.ts:18–21,425`; `HouseholdHubPanel.tsx:96`; `progressionGuide.ts:317–322`; probe 1 | **The vice gate leaks at the Trial of the Thumb.** On a fresh vetting campaign the trial is an `arenaShow`/`spectacle` in `phase:'player'` and shows the dose tray; `spectacleDose` accepts soma/nectar/alcohol and sets `playerAddiction` 10/8/0, stock −1, `lastPlayerDoseCycle` 1 (three somas → habit 30). The home path and the tab refuse below Hegemon/Chemist. So the vice-addict's first dose lands at Vetting — on the one screen that grants no purse, XP or career — bypassing `vice_economy` two stages early and hidden in a battle tray. | Add one shared predicate — e.g. `canDoseHere(campaign, combat)` = `canAccessStageFeature(campaign,'vice_economy') || canUseOffice(campaign,'chemist')`, or a trial exemption only for the trial — call it at the top of `spectacleDose` (same reference-return refusal shape as `blockedViceAction`, message naming Hegemon) and hide the tray on `!canDoseHere`; add engine tests that vetting and magistrate refusals leave `viceState` untouched and that the trial shows no `spectacle-dose-*`. Update `gameplay-complete-guide.md:361` one line. |
| **PK-101-02** | P2 | `actaDiurna.ts:262,317,465–477,533–540`; `ImperiumWorld3DView.tsx:938,4099,4150,4330–4335`; `spectacleInterventions.ts:903–975,1073,1149`; `arenaTrial.ts:31`; `strategyEngine.ts:3893–3903`; `progressionGuide.ts:403–430`; `PolityView.tsx:2044–2078`; probe 2 | **The first thumb now echoes but is not kept.** After Wave 99 the verdict is an Acta face line while it is the newest chronicle entry, a veteran belief line rides beside it, and humiliate writes an `arena_humiliation` deed. Still true: the durable field `arenaTrial.verdict` has no reader outside `arenaTrial.ts`/tests; the Acta line is replaced by the next chronicle entry; spare writes `deeds []`; the guided detail after the trial is generic; no `codex-trial-record`. Edge: empty fallen-name list clips the generic victim to "the". | Land the carried W2-PK-98-01 read-back in the Codex (`codex-trial-record`) and the post-trial guided detail, driven by `vetting.arenaTrial.verdict`; clamp the Acta victim fallback to a whole word. Keep the Acta face as it is. |
| PK-98-02 | P2 | `asceticEngine.ts:31–53,178,249`; `HouseholdHubPanel.tsx:490–493`; `CodexView.tsx:1123–1130`; `financeEngine.ts:108,117–135`; probe 3 | **Carried: Auctoritas is a denarii meter and Alms is the dominated vow.** Probe rerun identical at HEAD (EC×2+Vigil +17 DA; EC×2+Alms −2 DA; 3×Alms −61 DA; cap 50). No non-wallet consumer; 300 DA/cycle upkeep now makes a 25–50 DA/3-cycle stipend relatively smaller. | Carried: give Auctoritas one non-wallet consumer at the Benediction tier (or price Alms on the Vigil's line) and show the next-stipend preview. |
| PK-98-03 | P2 | `asceticEngine.ts:187–189,270–302,309–370`; `HouseholdHubPanel.tsx:84`; probe 4 | **Carried: the ascetic stage gate is UI-only.** On a fresh vetting campaign `keepObservance` succeeds (+5 Au, streak 1) while the home dose is refused by the vetting gate. Only the Hub guard and tests call `canKeepAsceticObservance`. | Call `canKeepAsceticObservance` at the top of `keepObservance` (same reference-return refusal shape); add a test that it refuses at vetting. |
| PK-98-04 | P2 | `progressionGuide.ts:872`; `diplomacyEngine.ts:287–290`; `actionGating.ts:71,95–120` | **Carried: the builder is told the wrong office owns the power ladder.** "An Aether Coil is the Steward's charge"; tier 1 is civilian, tier 2+ Scientist. File unchanged since the baseline. | Carried: reword to "the first Coil is civilian work; the higher tiers are the Scientist's"; keep the engine. |
| PK-98-05 | P2 | `CodexView.tsx:136,163–181`; `lifeSimEngine.ts:402–407`; `doctrineStance.ts:17`; greps → 0 | **Carried: the tyrant is named by ethics only.** "Pure Evil Tyrant" needs ethicalScore ≤ −65; no `reignStyle/playerKind/declaredAmbition/playerOath` in `src`; no oath pick; brand does not reach `aiContext`/`audienceEngine` (prior grep). | Carried: derived reign-style title from ethics + tyranny + shadow + dominance in the Codex; optionally one declared ambition at creation. |
| PK-98-06 | P2 | `progressionGuide.ts:317–322,788–930`; `viceEngine.ts:17–20`; `lifeSimEngine.ts:548–650` | **Carried: dark-triad signature arts all open at Hegemon; no dark-arts objective.** 12 objectives; torture, eugenics, vice (at the design level), Zersetzung and shadow ops wait for stage 5. The trial tray leak (PK-101-01) is not a designed early word — close it. | Carried: add one dark-arts objective at Hegemon and/or surface one earliest office-unlocked art a stage earlier; do not reopen the Hegemon gate for the economy. |

### Finding detail (repro, one line each)

- **PK-101-01 repro.** `createInitialCampaign(PROFILE)` → trial combat via `launchCombatMission` → `startArenaShow` sets `spectacle: true` (`arenaShow.ts:811`) → `spectacleDose(campaign, combat, 'soma')` returns `ok: true` and `playerAddiction: 10`; `blockedViceAction` is defined at `viceEngine.ts:18–21` and called at `:325,372,425,560,604` but not from `spectacleInterventions.ts`.
- **PK-101-01 vs the guide.** `gameplay-complete-guide.md:361` lists "dose (alcohol/Soma/Nectar/Dust: supply, addiction, overdose risk)" as a show "Meddle" verb with no stage caveat; `:360–362` also says a live arena show is a valid spectacle without a `spectatorBout`. So treatment is a gate or an explicit, documented trial carve-out — not a silent number change.
- **PK-101-02 repro.** Probe 2: `arenaTrial {completed:true, verdict:'spared'|'humiliated', cycle:1}`; chronicle[0] `arena_verdict_1_3_spare|humiliate`; Acta line 1 as in the table; deeds `[]` vs one `arena_humiliation`; `getGuidedNextStep` → title `Answer Examinator-III (0/4 Inquiries)`, detail the generic Examinator sentence in both cases.
- **PK-101-02 code path.** `withVerdictMemory` (`spectacleInterventions.ts:903–975`) stamps `chronicle` id `arena_verdict_${cycle}_${chronicle.length}_${choice}` at `:946`, pushes `arenaVerdictHistory` at `:957`; `recordArenaTrialVerdict` is called at `:1073` (humiliate) and `:1149` (spare); the trial's `arena_humiliation` deed note is in probe 2.
- **PK-98-02 arithmetic.** `asceticStipend = min(50, 25 + floor(Au/5))` (`asceticEngine.ts:178`); Alms 30 DA/+8 Au vs Vigil 10 DA/+3 Au; probe 3 is the same program as Wave 98 and prints the same numbers at HEAD.
- **PK-98-03 reproduction.** Probe 4: `keepObservance` at vetting `ok:true` with Au 5/streak 1; `canKeepAsceticObservance` = `canAccessStageFeature(campaign,'domus_household')` at `:187–189`; nothing below `:309` calls it.
- **PK-98-05 reproduction.** `CodexView.tsx:136` passes only `campaign.ethicalScore`; `getMoralAlignmentInfo` (`lifeSimEngine.ts:402–407`) takes only `ethicalScore`.
- **PK-98-06 reproduction.** `getCampaignObjectives` ids (12): vetting, civic_duty, first_arena, imperator_demand, dynasty, brokers_scale, first_research, power_plant, monstrum, first_wunderwaffe, skills, council (`progressionGuide.ts:788–930`); none names torture, eugenics, vice, Zersetzung or shadow ops.

### Negative evidence (what would have changed the verdict)

- A stage check inside `spectacleDose` or `handleSpectacleDose` — none (grep list in Evidence).
- A `canDoseHere` / `isArenaTrial` import in `spectacleInterventions.ts` — none (`arena_trial` only as literal at `:1000,1072,1148`).
- A consumer of `arenaTrial.verdict` outside `arenaTrial.ts`/tests — none; a `codex-trial-record` or any trial record selector — none.
- A second consumer of `auctoritas` / `asceticBenediction` other than the two displays — none.
- A `canKeepAsceticObservance` call inside `keepObservance` / `canKeepObservance` — none.
- `reignStyle` / `declaredAmbition` / `playerOath` / `playerKind` in `src` — none.
- A dark-arts objective in `getCampaignObjectives` — none (12 ids listed).
- A guide correction of "Steward's charge" at `progressionGuide.ts:872` — none.

### Overlap guard

- **Not re-filed:** CHEM-101-01/02 and CHEM-98-02 (the withdrawal-supply / dealer numbers, alcohol's missing `lastPlayerDoseCycle`) — seat 13 owns the vice arithmetic; PK-101-01 is about stage access and legibility, not numbers. Seat 15 owns trial-belief inertness (`P-101-02`); my PK-101-02 is about the trial ledger remaining unread and the Acta echo being transient. Seat 03/05 mention the trial verdict; no peer report files a trial/vetting dose-access finding.
- **PK-101-01 vs PK-98-06.** PK-98-06 asks for an earlier designed dark-triad on-ramp; PK-101-01 says the trial tray is *not* that — close the leak first.
- **PK-101-02 vs PSY-98-05.** PSY-98-05 is a per-bout `arenaVerdictHistory` not being rendered; mine is the permanent trial ledger never read. The Acta face is a third thing and is a strength.
- **Seat 04** owns the eugenicist detail; my eugenicist row only places its gate among the kinds.

### KEEP (protect)

- The Wave-99 trial echo itself: `verdictActaFace` / `actaDiurnaInscription` reading the newest verdict chronicle (`actaDiurna.ts:262,317,465–477`), the humiliate deed, the veteran belief line (`:533–540`).
- The stage gate that still holds on the home path (`blockedViceAction`, `viceEngine.ts:18–21,425`; `HouseholdHubPanel.tsx:96`) — PK-101-01 asks to extend it to the arena path, not to weaken it.
- `arenaTrial.ts` ledger isolation — the trial still grants no XP, loot, gladWins or remains (`strategyEngine.ts:3893–3903`).
- Empty Cup void-on-dose (`asceticEngine.ts:232–260`; call sites `viceEngine.ts:504`, `spectacleInterventions.ts:346`) — the vow now has teeth on both dose paths.
- `stagedPatronAsk` wiring at the thumb (`arenaPatronage.ts:423–443`; `CombatArena3D.tsx:110,5161–5164,6069,7842`).

## Wave-2 task

### W2-PK-101-01 — Close the vice gate on the sand (one shared stage predicate for `spectacleDose` and its tray)

- **Goal:** Make the stage gate that already protects `vice_economy` on the home path protect the arena path too. One shared predicate (e.g. `canDoseHere(campaign, combat)` in `spectacleInterventions.ts`, built from `canAccessStageFeature(campaign,'vice_economy') || canUseOffice(campaign,'chemist')`) is checked at the top of `spectacleDose` and exported for the tray; a refusal returns the campaign/combat references untouched with a message naming Hegemon (or the Chemist office). `CombatArena3D` hides the dose tray when the predicate is false; no numbers, habit curve, withdrawal rule or dose count changes.
- **Files:** `src/game/spectacleInterventions.ts`; `src/game/spectacleInterventions.test.ts`; `src/components/CombatArena3D.tsx`; `src/game/progressionGuide.ts` or `docs/gameplay-complete-guide.md` (one line noting the Hegemon/Chemist gate on arena dosing; `:361`).
- **Acceptance:**
  - On a fresh vetting campaign with the trial combat (`spectacle:true`, `phase:'player'`), `spectacleDose(c, combat, s)` returns `ok:false` for each of `soma`, `nectar`, `alcohol`, `dust`, with `state === c` and `state.viceState` unchanged (soma stock 12, habit 0, no `lastPlayerDoseCycle`).
  - The same call on a Hegemon campaign and on a Chemist-office campaign still returns `ok:true` and applies the dose as today; existing `spectacleInterventions.test.ts` cases stay green.
  - `CombatArena3D` renders no `[data-testid^="spectacle-dose-"]` when the predicate is false (trial at Vetting; Magistrate arena show without Chemist) and renders them when it is true; the plate names the gate instead of an enabled button.
  - Command: `./node_modules/.bin/tsx --test src/game/spectacleInterventions.test.ts src/game/asceticEngine.test.ts` passes with the new cases; then `npm run lint` and `npm test` stay green.
- **Out of scope:** no change to dose numbers, withdrawal, habit, dealer supply, chemotherapy or `vice_economy`'s Hegemon gate; no ascetic vow edits; no trial/verdict/Acta changes; no new save field; no new screen.
- **Runner-up:** **W2-PK-101-02** — land the carried W2-PK-98-01 trial read-back: pure record selector in `arenaTrial.ts`, `codex-trial-record` on `CodexView`, the verdict named in the post-trial guided detail, and the whole-word fallback for an empty fallen-name list. It closes PK-101-02; it does not close PK-101-01.

## Confidence

**High** for PK-101-01: the render condition, the missing engine guard and the probe output are direct reads plus three independent tsx runs at HEAD. **High** for PK-101-02, PK-98-02 and PK-98-03: probe output matched to source line. **Medium** for severity labels (a judgement, not a measurement) and for the kind mapping itself (no kind field exists, so kinds group signposts and verb sets).

- **Unverified — not executed:** no `npm test`, `npm run lint`, `npm run test:parity`, E2E, dev server or browser. Peer reports' numbers are quoted, not rerun.
- **Unverified — the trial in pixels:** I read `CombatArena3D.tsx:7600–7625` and called `spectacleDose` on the trial combat; I did not play the trial, screenshot the tray, or click a dose in a browser. Whether a second dose UI (the arena overlay path) also appears during the trial was not checked. "Tray visible" is a render-condition read plus an engine probe, not an observed frame.
- **Unverified — the Chemist bypass:** `canUseOffice(campaign, 'chemist')` fed the Hub gate read; I did not verify end-to-end that a Chemist office at Vetting is reachable or that dosing then works, nor whether the guidance's own stage copy names it.
- **Unverified — counts quoted, not recounted:** "7 roles / 21 duties / 42 choices", "5 audiences", "8 arena callings", "10 torture techniques" come from `CLAUDE.md` and prior seats; the 12 objectives were counted by grep.
- **Unverified — other seats' ground:** eugenics trait/design effects, Zersetzung/operative tree, torture loop and the vice numbers (seat 13) were read at a glance or cited, not audited.
- **Unverified — `stagedPatronAsk` in play:** helper, memo and test-id call sites read only; no screenshot.
- **Unverified — verdict faces for `skipped` and legacy saves:** probe 2 covers spare and humiliate only; `verdictFromActId`'s `skipped` mapping was read (`actaDiurna.ts:283`) not run.
- **Probe scope:** one constructed fresh vetting campaign from `createInitialCampaign(PROFILE)` (Aurelia Vex, arbitrator, ascetic_jurist) and one constructed Domus campaign for the chain table; the probes are `/tmp` scripts, not committed, and assume a clean `viceState`/`auctoritas` start.

Only file written is this report. No app/tests/git changes.
