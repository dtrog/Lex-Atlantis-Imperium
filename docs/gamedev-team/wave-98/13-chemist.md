# Wave 98 — Chemist Review

Seat 13 · Chemist · task-65 · baseline `HEAD e14e93d985c5` read 06:40–06:45 CET (05:40–05:45Z) 2026-12-24 · worktree already dirty (63 porcelain entries; peer Wave-97/98 work in flight; nothing reverted) · read-only probes in `/tmp/chem98`.

## Verdict

**Fail — the Wave-94 arena dose ladder holds, but the Empty Cup still opens after the dose, and the habit ledger is inert on the default path.**

The spectacle ladder was reworked in Wave 94 and it survives inspection: a fighter may take one compound three times per bout, the positive stat gain halves each rung (×1, ×0.5, ×0.25), every prior dose adds +8 overdose risk, the fourth dose is refused before stock or habit is touched, and the overdose hit stays full. The five chemistry-bearing unit suites pass (102 cases, zero failures). Chemist office reachability also checks out: a sculpted Scientist campaign is `eligible: true` for the Chemist seat through `checkOfficeEligibility`.

What does not survive is the loop the wave-91 report asked to close. The Vow of the Empty Cup is guarded only at the moment it is kept: keep it first, take the dose afterwards, and the +5 Auctoritas, the streak and the stipend all stand (CHEM-98-01). And the sovereign's withdrawal is keyed to `dealers > 0` alone; the default neutral ruler holds 2 dealers forever and never loses a single point of withdrawal, whatever the habit (CHEM-98-02). A player who doses every cycle pays nothing but a few points of ethics.

- **Seat scorecard (read at HEAD, not taken from the lead's summary)**

| Question | Grade | Basis in one line |
| :--- | :--- | :--- |
| Did the Wave-94 dose cap hold? | pass | Cap 3 per fighter per substance, ladder ×1/×0.5/×0.25, +8 risk per prior dose, 4th refused; 39 spectacle cases green. |
| Is the ascetic vow interaction sound? | fail | `canKeepObservance` checks the dose only before the vow; a dose after the vow leaves the vow and the streak intact (CHEM-98-01). |
| Does addiction cost the sovereign anything on the default path? | fail | `dealers` is 2 for a neutral ruler and never falls; withdrawal stays 0 even at habit 40–100 (CHEM-98-02). |
| Is the dose consequence legible? | mixed | Buttons show `Dose n/3` and a cap tooltip, but never the overdose percentage (CHEM-98-03); prisoner addiction is written and never read (CHEM-98-04). |
| Is the Chemist office reachable and playable? | pass | Eligible from a Scientist state (probe: eligible, no unmet reasons); listed in Polity with the `All` filter; practice and lab call sites exist. |
| Does the Chemist office carry Chemist-themed fiction? | weak | `civicRoleForOffice('chemist')` is `archivist`; the three civic duties are record duties and touch no substance (CHEM-98-07). |
| Are habits and effects consistent across screens? | fail | Home dose +8 habit and Aether high; arena soma +10 habit and no Aether (CHEM-98-06). Pet dosing has no habit at all (CHEM-98-05). |

**Bottom line for the lead:** schedule W2-CHEM-EMPTY-CUP-98 before any further ascetic or vice tuning — it is one small void rule in `asceticEngine` plus its two dose call sites, and without it every Auctoritas number in the wave-94 record is up for sale. CHEM-98-02 should be the next chemist wave after it, because it is a design sentence in the docs, not a stray line of code, and the fix needs the owner of the vice economy to agree that a dose (not a dealer) is what supplies a habit.

## Evidence inspected

- `git rev-parse HEAD`, `git status --porcelain` (63 entries), `date -u` (05:44Z) on 2026-12-24; wave-98 folder listed (01–08 and 10 present; no 13 at the time of reading).
- `docs/gamedev-team/wave-91/13-chemist.md` (all 152 lines), `docs/gamedev-team/wave-91/synthesis.md` (the chemist line), `docs/gamedev-team/LEARNINGS.md` (tail, including CHEM-12/13/14/15 notes).
- `src/game/asceticEngine.ts:168-310` (all of `tookDoseThisCycle`, `canKeepObservance`, `keepObservance`, `reconcileAsceticVow`), `src/game/asceticEngine.test.ts:40-110` (base fixture), `:476-505` (the only Empty Cup/dose test: dose first, then vow refused).
- `src/game/viceEngine.ts:94-116` (`initialViceState`), `:116-305` (`stepVice`: dealers at `:163`, player drift at `:218-236`, household rows at `:238-258`), `:418-512` (`consumeSubstance` player branch), `:715-730` (`treatDrugAddiction` targets).
- `src/game/spectacleInterventions.ts:73-95` (`doseCombatEffect`, `SPECTACLE_DOSE_CAP`, `SPECTACLE_DOSE_GAIN_MULTIPLIERS`, `overdoseRisk`), `:100-118` (`fighterAddiction`), `:145-165` (`spectacleDoseRoll`), `:192-360` (`spectacleDose`), `:700-710` (`spectacleInterventionAvailable` dose branch, stock only).
- `src/game/spectacleInterventions.test.ts:986-1030`, `:1063-1205` (ladder, refusal, tolerance, overdose), `src/game/spectacleInterventions.test.ts:1270` (Wave-94 task comment).
- `src/game/officePractices.ts:1105-1122` (Chemist prisoner branch and message), `src/game/officePractices.ts:849-995` (slave two-dose cap), `src/game/saveSystem.ts:911-915` (prisoner `drugAddiction` normalizer).
- `src/game/domusPets.ts:70-112` (`DOSE_EFFECTS`, `dosePet`), `src/game/polityEngine.ts:274-280` (Chemist requirements), `:1515-1560` (Ethics-seat vote), `src/components/PolityView.tsx:3304-3330` (office list and `All` filter), `src/App.tsx:2916-2920` (`onApplyOffice` wiring).
- `src/components/CombatArena3D.tsx:5428-5453` and `:7362-7375` (dose buttons, labels, titles), `src/components/CodexView.tsx:1114-1131` and `src/components/HouseholdHubPanel.tsx:493-500` (Benediction/Ascetic labels).
- `docs/gameplay-complete-guide.md:420-426`, `:447-449`, `:475` (Chemist practice, previews, and the Ascetic Observances contract); `docs/arena-breeding-gambling.md:262`, `:792` (dose cap and doping); `docs/civic-life-and-quarter.md:380` and `docs/family-relationships.md:205` (habit and withdrawal numbers).
- Focused run, read-only: `./node_modules/.bin/tsx --test src/game/viceEngine.test.ts src/game/asceticEngine.test.ts src/game/spectacleInterventions.test.ts src/game/officePractices.test.ts src/game/domusPets.test.ts` → 5 files, 102 cases (29 + 15 + 39 + 13 + 6), pass 5, fail 0, exit 0.
- Runtime probes (Tsx, `/tmp/chem98/probe.ts`, `probeA.ts`, `probeB.ts`; no server, no browser, no repo writes): Empty Cup before/after soma; three Empty Cups each followed by a dose; mixed Alms-and-Empty-Cup chain with a dose after each Empty Cup; six `stepVice` cycles at dealers 0 with habit 40 and own stock 12 versus neutral dealers 2; `checkOfficeEligibility` on fresh, sculpted-Scientist, debt-40 and intellect-2 states.

**Probe output (verbatim excerpts, trimmed to the lines that carry the result).**

```text
# /tmp/chem98/probeA.ts — Hegemon campaign, cycle 2 (dominance 60, dinarii 500, auctoritas 0)
stage= hegemon viceState= present
1 dose-first ok= true ... tookDose= true
1 vow-after-dose ok= false msg= The Empty Cup asks you to forgo a dose this cycle — you have already taken one.
2 vow-first ok= true msg= You keep the Vow of the Empty Cup. +5 Auctoritas. auctoritas= 5
2 dose-after-vow ok= true msg= You take the Soma. ... (+4 Aether). tookDose= true playerAddiction= 8 energy= 64
2 retained: streak= 1 auctoritas= 5 vow= {"streak":1,"total":1,"lastCycle":2}
2 next-cycle streak after reconcile= 1
```

```text
# /tmp/chem98/probeB.ts — Empty Cup then dose, every cycle (3 cycles), then the mixed Alms chain
3.0 vow=true dose=true streak=1 title= auctoritas=5 dinarii=500 addiction=8 dosedNow=true
3.1 vow=true dose=true streak=2 title= auctoritas=10 dinarii=500 addiction=16 dosedNow=true
3.2 vow=true dose=true streak=3 title=Ascetic auctoritas=15 dinarii=500 addiction=24 dosedNow=true
4.0 vow-of-alms keep=true dinarii=470 auctoritas=8 ethics=36 streak=1
4.1 vow-of-the-empty-cup keep=true dose=true dinarii=470 auctoritas=13 ethics=34 streak=2
4.2 vow-of-the-empty-cup keep=true dose=true dinarii=498 auctoritas=18 ethics=34 streak=3 msg=... the city names you Ascetic. The civic chest pays 28 DA and your name gains +2 ethics.
4.5 vow-of-the-empty-cup keep=true dose=true dinarii=500 auctoritas=36 ethics=32 streak=6 msg=... pays 32 DA and your name gains +2 ethics.
```

```text
# /tmp/chem98/probe.ts — part B (six stepVice cycles) and part C (Chemist eligibility)
B0 start dealers=0 stock soma=12 cost=0
B1 cycle=3 dealers=0 withdrawal=3 addiction=40 energy=98 somaStock=12
...
B6 cycle=8 dealers=0 withdrawal=18 addiction=40 energy=88 somaStock=12
B2 after 6 cycles dealers= 2 withdrawal= 0 energy= 100
C0 fresh campaign eligibility chemist: {"eligible":false,"unmetReasons":["Must first earn Civis Atlantis citizenship via Mission 1 Vetting.","Requires prior office: Scientist.","Requires 35% Dominance (current: 18%).","Requires 1 Laws Drafted (current: 0).","Requires 1 Sieges/Assassinations/Schemes (current: 0)."]}
C1 scientist w/ 2 missions, laws=1, dom=36: {"eligible":true,"unmetReasons":[]}
C2 same with ethicalDebt 40: {"eligible":true,"unmetReasons":[]}
C3 same with intellect 2: {"eligible":false,"unmetReasons":["Requires Intellect 5 for this seat (current: 2)."]}
```

### Walk-through of the two P1 findings

**CHEM-98-01 — the Empty Cup opens after the dose.**

1. Build a Hegemon campaign: `createInitialCampaign(PROFILE)` with `dominance: 60`, `vetting.completed: true`, `cycle: 2`, `dinarii: 500`, `auctoritas: 0`, `asceticVow: { streak: 0, total: 0, lastCycle: -1 }`.
2. `keepObservance(c, 'vow-of-the-empty-cup')` → `ok: true`; `auctoritas` is 5, `asceticVow` is `{streak:1,total:1,lastCycle:2}`; dinarii unchanged (the vow is free).
3. `consumeSubstance(state, 'soma', 'player')` → `ok: true`; energy 60 → 64; `playerAddiction` 0 → 8; `lastPlayerDoseCycle` 2; `tookDoseThisCycle(state)` is `true`. The vow is still `{streak:1,total:1,lastCycle:2}`, `auctoritas` still 5.
4. `reconcileAsceticVow({ ...dosed.state, cycle: 3 })` leaves `asceticStreak` at 1; keeping the Empty Cup again on cycle 3 returns `ok: true`, streak 2, `auctoritas` 10. Repeat once more: streak 3, title `Ascetic`, `auctoritas` 15, habit 24 — dosed in every one of the three cycles.
5. The root cause is the direction of the check: `tookDoseThisCycle` is read only in `canKeepObservance` (`asceticEngine.ts:190`), and `keepObservance` has already written the bonus by the time the dose runs (`:220-278`). No later code path re-reads the vow.

**CHEM-98-02 — a dealer, not a dose, supplies the sovereign.**

1. Take `initialViceState` (neutral Wickedness: dealers 2, soma 12, nectar 6, dust 0) and override `dealers: 0`, `playerAddiction: 40`, `playerWithdrawal: 0`, `lastStepCycle: 0`; `energyStockpile: 100`; `cycle: 2`.
2. For six iterations set `cycle = cycle + 1` and call `stepVice`: `playerWithdrawal` 3, 6, 9, 12, 15, 18; `energyStockpile` 100, 98, 96, 94, 92, 90, 88; `soma.stock` stays 12 — the player's own stock never counts as supply and is never consumed by the cycle.
3. Same campaign with the neutral `dealers: 2` left in place: after six cycles withdrawal 0 and energy 100, with habit 40 the whole way. At habit 100 the same is true — the habit has no operational cost while the dealer count is nonzero.
4. The cause is two lines: `stepAddiction(..., dealers > 0)` (`viceEngine.ts:224-228`) and `withdrawalCost = dealers > 0 ? 0 : playerWithdrawalEnergyCost(...)` (`:234-235`), with `dealers` neutral-stable at 2 (`:163`). The docs state the same rule on purpose, so this is a doctrine change, not a typo fix.

### Doctrine versus code at HEAD

| Doc line | What it promises | What HEAD actually does |
| :--- | :--- | :--- |
| `gameplay-complete-guide.md:475` | Empty Cup “forgoes a dose for that cycle (refused if you have already taken one)” | Refuses only a vow kept after the dose; a dose after the vow is ignored (CHEM-98-01). |
| `civic-life-and-quarter.md:380`, `family-relationships.md:205` | withdrawal +3 per dry cycle (no dealers), −1 while a dealer supplies; a dealer supply keeps withdrawal at bay | Implemented exactly as written, but a neutral ruler always has dealers 2, so the clause is dead on the default path (CHEM-98-02). |
| `arena-breeding-gambling.md:262` | same compound at most 3 times per bout; each prior dose +8 risk; gains ×1, ×0.5, ×0.25; fourth refused | Implemented; the per-compound key also permits 3 of each of four compounds (CHEM-98-08). |
| `gameplay-complete-guide.md:420-425` | Chemist first two doses per slave add stats; prisoners take condition only; 15 energy, 0 DA | Slave cap implemented (`officePractices.ts:849-995`); the prisoner branch additionally writes `drugAddiction`, which nothing reads (CHEM-98-04). |

## Findings

| ID | Sev | Evidence | Impact/repro | Recommended fix |
| :--- | :--- | :--- | :--- | :--- |
| CHEM-98-01 | P1 | `canKeepObservance` checks the dose only at vow time (`asceticEngine.ts:181-197`, check at `:190`); nothing in `consumeSubstance` (`viceEngine.ts:483-499`) or `spectacleDose` (`spectacleInterventions.ts:329-333`) revokes a kept vow. Probe `probeA.ts` / `probeB.ts`. | Keep Empty Cup at cycle 2 (+5 Auctoritas, streak 1), then `consumeSubstance(c,'soma','player')` → ok, `lastPlayerDoseCycle` 2, habit 8; vow stays `{streak:1,total:1,lastCycle:2}`, streak stays 1 at cycle 3. Three cycles of Empty Cup → dose: streak 3, title `Ascetic`, Auctoritas 15, habit 24, dosed every cycle. Mixed chain (Alms, Empty Cup→soma, Empty Cup→soma) prints the 3-cycle stipend message: 28 DA + 2 ethics at cycle 3, 32 DA at cycle 6. | A later same-cycle dose must void that cycle's Empty Cup: drop the streak bonus, the +5 Auctoritas and the `coinVows` carry (or defer the vow's verdict to `reconcileAsceticVow`). Call the same void helper from both player dose sites. |
| CHEM-98-02 | P1 | Player supply is `dealers > 0` after the dealer update (`viceEngine.ts:163, 227, 234-235`); neutral `initialViceState` starts at 2 dealers and stock 12/6/0; own stock is never read as supply. Docs codify the rule (`civic-life-and-quarter.md:380`, `family-relationships.md:205`). Probe `probe.ts` part B. | Dealers 0, habit 40, stock 12: six cycles → withdrawal 0→3→6→…→18, energy 100→88, stock still 12. Neutral dealers 2, habit 40: six cycles → withdrawal 0, energy 100. So the default ruler never feels withdrawal at any habit, and only the benevolent profile ever pays the Aether drain. | Redefine the sovereign's supply as “a dose was taken this cycle” (`lastPlayerDoseCycle === cycle`) rather than a nonzero dealer count; keep dealers for the household or add an explicit shortage roll. Update the two doc lines and both drift tests. |
| CHEM-98-03 | P2 | Dose buttons show `{substance} · Dose {used}/{SPECTACLE_DOSE_CAP} · {cost}` and a tooltip with `Dose {used+1} of 3`, cap text only (`CombatArena3D.tsx:5438-5452`, `:7362-7375`). Risk formula: base (Dust 30 / Soma 18 / Nectar 12 / Alcohol 6) + habit × 0.1 + prior doses × 8 (`spectacleInterventions.ts:92-94, 145-152`). | At habit 40 the three soma rungs are 22%, 30%, 38% and the three dust rungs 34%, 42%, 50%; nothing on the button warns that the third press is a better-than-one-in-three collapse chance. The roll is deterministic from cycle, fighter id, substance, turn and prior doses, so it could be previewed. | Export a pure `spectacleDoseRisk(campaign, combat, substance)` and print `risk N%` in the button title (and the cap-reached text). No new save field, no change to the roll. |
| CHEM-98-04 | P2 | Chemist prisoner branch writes `drugAddiction` via `addDrugDependence` and prints “The captive will carry it onto the sand. Addiction +12 (0→12).” (`officePractices.ts:1105-1121`). Grep finds no reader of `prisoner.drugAddiction` beyond the writer and the save normalizer (`saveSystem.ts:911-915`). `treatDrugAddiction` accepts only `player`/`spouse`/`heir`/`slave` (`viceEngine.ts:715-720`). | The number grows every Chemist practice (0→12→24…) and changes no bout, no withdrawal and no arena roll; no treatment can clear it. The toast promises a consequence that never arrives. | Either consume it — e.g. a prisoner with `drugAddiction ≥ 25` enters the sand with withdrawal (lower max HP per the existing psych-state helper) and a treatment option — or stop writing and echoing the number and drop the “carry it onto the sand” clause. |
| CHEM-98-05 | P2 | `dosePet` (`domusPets.ts:76-112`) takes one stock for soma loyalty +5, nectar +7, dust −3 loyalty / +1 attack, records `pet.dosed` (last 8), and checks neither habit nor `blockedViceAction`; no per-cycle limit. | One stock becomes +5/+7 loyalty with no addiction, no withdrawal and no risk; at Domus stage (before the vice tab opens at Hegemon) a player whose `viceState` is seeded by `stepVice` can still pour the stock. `dosePet`'s only gate is that the stock exists. | Route it through `blockedViceAction` (or the vice stage gate), and give the pet its own habit line or a once-per-cycle cap; dust's attack +1 should cost health. |
| CHEM-98-06 | P2 | Home dose: `playerAddiction + 8` flat, `PLAYER_DOSE_HIGH_ENERGY` (soma 4 / nectar 8 / dust 14) up to grid room (`viceEngine.ts:483-499`). Arena player dose: `doseDependence(..., baseEffect.addiction)` = soma 10 / nectar 8 / dust 14, no Aether (`spectacleInterventions.ts:73-78, 329`). Probe `probeA.ts` A2 and `probeB.ts`: home soma turns 60 energy into 64; arena doses add no energy. | The same drug has two prices: arena builds habit faster than the home dose, the home dose is the only one that pays Aether, and both reset `playerWithdrawal` to 0. Player-facing tables cannot state one number. | One shared per-substance table (`habit`, `aetherHigh`, stat effect) consumed by `consumeSubstance`, `spectacleDose` and the previews. |
| CHEM-98-07 | P2 | `civicRoleForOffice('chemist')` → `archivist`, shared with scientist, psychiatrist, eugenicist and libitinarius; the Archivist's three duties are record/tax-roll tasks and touch no substance. Chemist identity lives only in the Office Practica card and the drug lab. | The seat's civic fiction is “Archivist”, so a Chemist begins a civic career answering archive duties and the player learns no chemistry from the role. The two Chemist verbs (energy-funded draughts, lab) are not part of the civic-duty loop. | Design work, not a patch: give the Archivist one Chemist-flavoured duty variant (e.g. a stock inventory choice with a real cost) or state in the role guide that the five science offices share the Archivist role by design. |
| CHEM-98-08 | P3 | Cap key is `(fighterId, substance)` (`spectacleDoseCount(combat, fighterId, substance)`, `spectacleInterventions.ts:224`), and four compounds exist. Code read only; not executed. | One fighter can take 3 soma + 3 nectar + 3 dust + 3 alcohol = 12 doses in one bout if stock allows; the doc's “at most 3 times per bout” is true per compound, but the button text “Dose n/3” reads like a per-fighter cap. | Decide intent: if a total cap is wanted, count all substances for the fighter; if per-substance is intended, say so in the tooltip and the arena guide. |
| CHEM-98-09 | P3 | `asceticBenediction` is read only by `CodexView.tsx:1119-1131` and `HouseholdHubPanel.tsx:493` (labels); no engine consumer. | The 40-Auctoritas “Benediction tier” names the abstinence but grants nothing, and with CHEM-98-01 it can be bought on a cycle the player doses. | Either give the tier a small concrete effect or reword the copy to “title only”; re-test after the CHEM-98-01 void rule lands. |

**Held from Wave 91 (re-verified this wave)**

- `W2-CHEM-ARENA-TOLERANCE-91` holds: `SPECTACLE_DOSE_CAP = 3`, `SPECTACLE_DOSE_GAIN_MULTIPLIERS = [1, 0.5, 0.25]`, `SPECTACLE_DOSE_RISK_PER_PRIOR_DOSE = 8`, fourth dose refused without spending stock or habit, overdose hit still −6 attack / −12 HP; covered by `spectacleInterventions.test.ts:986`, `:1063`, `:1117` and the 39-case file run.
- `W2-CHEM-MESSAGE-91` holds: the home dose only says “(+N Aether)” when `doseHigh > 0` (`viceEngine.ts:503-508`); probe turned 60 into 64 and printed “+4 Aether”.
- Wave-91 CHEM-13 (pet faucet), CHEM-14 (two habit rates) and CHEM-15 (household rows use the pre-update dealers while the player uses the post-update count) remain open; CHEM-13 and CHEM-14 are restated above as CHEM-98-05 and CHEM-98-06 (the pet path was re-read, the household ordering was not re-probed this wave).
- `doseCombatEffect` numbers are unchanged: alcohol +1/−2/−1/0, soma +3/+4/−3/10, nectar +2/+2/−2/8, dust +5/−6/−4/14 (attack / maxHp / ethics / addiction). Three soma rungs on one fighter therefore total +6 attack, +7 max HP, +30 habit and −9 ethics.

## Wave-2 task

### W2-CHEM-EMPTY-CUP-98 — a dose taken after the vow voids the Empty Cup

**Goal.** Make “the Empty Cup forgoes a dose this cycle” true in both orders. Keeping the vow and then taking a dose in the same cycle must void that cycle's Empty Cup — the Auctoritas it granted is removed, the streak step it bought is not kept, and the chain it sits in cannot use it to reach the 3-cycle stipend. Keeping the vow *after* a dose must still be refused with the existing message.

**Files.**

- `src/game/asceticEngine.ts` — add the void helper; apply it inside `keepObservance`'s stamping rule via a single source of truth that both orders read.
- `src/game/viceEngine.ts` — call the void helper in `consumeSubstance`'s player branch (`:478-512`).
- `src/game/spectacleInterventions.ts` — call the same helper in `spectacleDose` when `fighter.kind === 'player'` (`:329-333`).
- `src/game/asceticEngine.test.ts`, `src/game/viceEngine.test.ts`, `src/game/spectacleInterventions.test.ts` — new cases.
- `docs/gameplay-complete-guide.md:475` — one sentence: a dose taken after the Empty Cup voids that cycle's vow.

**Acceptance.**

1. `keepObservance(c, 'vow-of-the-empty-cup')` then `consumeSubstance(..., 'soma', 'player')` in the same cycle: the dose still applies (stock, habit, Aether, `lastPlayerDoseCycle` unchanged), and the campaign no longer counts that cycle's vow — Auctoritas back to its pre-vow value, `asceticVow.streak` not grown by it, no `coinVows` carry, and the next cycle's `asceticStreak` does not include it. The dose message names the broken vow.
2. A fresh dose followed by `keepObservance(..., EMPTY_CUP_OBSERVANCE_ID)` stays refused with exactly “The Empty Cup asks you to forgo a dose this cycle — you have already taken one.” and the campaign untouched.
3. The arena path (`spectacleDose` with `fighter.kind === 'player'`) voids a kept Empty Cup the same way and leaves non-player fighters' dosing untouched.
4. A chain of three Empty Cups with a dose after each pays 0 DA, 0 ethics, and does not reach the `Ascetic` title at streak 3; a chain with one coin vow plus a dosed Empty Cup cannot draw the stipend through that Empty Cup.
5. Command: `./node_modules/.bin/tsx --test src/game/asceticEngine.test.ts src/game/viceEngine.test.ts src/game/spectacleInterventions.test.ts` — all pass, including the new cases in both orders.

**Out of scope.** CHEM-98-02 (supply/withdrawal predicate and its doc lines), the habit-rate unification (CHEM-98-06), pet dosing (CHEM-98-05), the prisoner addiction field (CHEM-98-04), any new save field, any UI redesign, and every file another seat has in flight.

**Runner-up.** `W2-CHEM-SUPPLY-98` (CHEM-98-02): count “a dose was taken this cycle” as the sovereign's supply, keep dealers for the household, and update `civic-life-and-quarter.md:380` / `family-relationships.md:205`. Bigger blast radius, needs the vice owner's sign-off.

## Confidence

- **High.** CHEM-98-01 and CHEM-98-02 are reproduced by executed probes (`/tmp/chem98/probeA.ts`, `probeB.ts`, `probe.ts`) with printed numbers; the Chemist eligibility result is from the exported `checkOfficeEligibility`; the 102-case focused run passed at HEAD.
- **Medium.** CHEM-98-03, -04, -05, -06, -07, -09 are code reads with exact line references and quoted constants; the arithmetic in -03 and -06 was hand-checked against the exported formulas, not against a running roll.
- **Low.** CHEM-98-08 is a code read only — no mixed-substance bout was executed.

**Unverified.**

- No browser and no E2E: the Empty Cup → dose exploit was not driven through the real UI (Domus Hub buttons, Vice & Labs, arena overlay). The arena route is inferred from `spectacleDose` reading stock directly; no combat fixture was built to execute it.
- Did not run the full `npm test` (261 cases) or `npm run lint`; only the five chemistry suites above (102 cases).
- Did not play through to Magistrate/Domus/Hegemon in a live campaign, so the “reachable before the vice tab” claim for the arena dose rests on the stage tables in `progressionGuide` and the code path, not on a played run.
- Did not verify the drug lab's profitability or the Chemist Practica's 15-energy cost in a running campaign; only the exported cost constants and the office-eligibility gate were read.
- Did not inspect old saves migrated from before Wave 94 beyond reading `normalizeAsceticVow` (the `coinVows` counter is only kept when a legacy vow carries it).
- The Wave-91 CHEM-15 household-versus-player dealer ordering (household rows read the pre-update `vice.dealers`, the player reads the post-update one) was not re-probed this wave; treated as still open.

Only file written is this report. No app/tests/git changes.
