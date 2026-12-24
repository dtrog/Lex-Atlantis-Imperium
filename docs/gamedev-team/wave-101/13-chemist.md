# Wave 101 — Chemist Review

Seat 13 · Chemist · task-93 · baseline `HEAD 67a6d28cddd40d360c726e5f4d0a8b1340ef41fc` read 16:45–16:53 CET (15:45–15:53Z) 2026-12-24 · worktree already dirty (95 porcelain entries; peer Wave-101 work in flight; nothing reverted) · read-only probes in `/tmp/chem101`.

## Verdict

**Fail (narrowed) — W2-CHEM-EMPTY-CUP-98 is fixed and holds in both orders; the last P1 (the sovereign's supply is still a dealer count) is untouched, and the new void's clawback can be dodged by spending the stipend before the dose.**

The committed fix does what Wave 98 asked. Keeping the Empty Cup and then taking a dose now voids that cycle's vow through one helper: the +5 Auctoritas goes back, the streak step and lifetime count step back, the coin-vow carry is restored, the snapshot is consumed, and the dose's own effect (habit, withdrawal reset, ethics −2, stock, `lastPlayerDoseCycle`) survives. Keeping the vow after a dose is still refused with the exact message. The chain arithmetic also checks out: a dosed Empty Cup cannot advance or pay, and an unshielded void leaves the player exactly where the legal third vow would leave them. The seven new `W2-CHEM-EMPTY-CUP-98` cases pass, and the five chemistry suites are 109 cases, zero failures.

What does not hold is the promise that the stipend is undone in every order. The void is a clamped subtraction from the current purse (`viceEngine`/`asceticEngine.ts:251`): a player who keeps the cup on a stipend step, spends the stipend (plus their own purse) on goods before dosing, then enters the void, ends at 0 DA with the goods still owned — the stub is converted to value the clawback cannot reach (CHEM-101-01). It is once per eligible block and costs a dose (−2 ethics, +8 habit), so P2 rather than P1, but the doc's "any stipend it drew are undone" is false as written. Separately the Wave-98 P1 is unchanged: neutral rulers hold 2 dealers forever and never lose a point of withdrawal at any habit (CHEM-98-02).

- **Seat scorecard (read at HEAD, not taken from the lead's summary)**

| Question | Grade | Basis in one line |
| :--- | :--- | :--- |
| Did W2-CHEM-EMPTY-CUP-98 land? | pass | Void helper at `asceticEngine.ts:232-258`, late-settle at `:315`, two dose call sites (`viceEngine.ts:504`, `spectacleInterventions.ts:346-351`); probe P1 shows the full round trip. |
| Do both orders hold? | pass | Dose-then-vow refused with the exact text; vow-then-dose voids (probe P1/P2); next-cycle dose does not void a prior cup (P5). |
| Is the void complete? | partial | Clamped `Math.max(0, dinarii − delta)` lets a spending player shield up to the whole stipend (CHEM-101-01, probe4 B). |
| Did the Wave-94 dose ladder survive? | pass | Cap 3 per fighter per substance, ×1/×0.5/×0.25, +8 risk per prior dose, 4th refused; 41 spectacle cases green. |
| Does addiction cost the sovereign anything on the default path? | fail | `dealers > 0` supplies the habit forever for a neutral ruler (CHEM-98-02, probe P9/P10). |
| Is the dose consequence legible? | mixed | Buttons still show `Dose n/3` only (CHEM-98-03); alcohol is shown as `Dose n/3` but does not count as a dose for the vow (CHEM-101-02). |
| Does the Chemist office carry Chemist fiction? | weak | `civicRoleForOffice('chemist')` is still `archivist` (CHEM-98-07). |

**Bottom line for the lead:** the P1 I sold last wave is paid. Schedule the small escrow follow-up (W2-CHEM-CUP-101, below) to close the last bolt-hole in the same rule, then W2-CHEM-SUPPLY-101 as the runner-up; that one is still a P1 and a design sentence in the docs, so it needs the vice owner's sign-off.

## Evidence inspected

- `git rev-parse HEAD` → `67a6d28cddd40d360c726e5f4d0a8b1340ef41fc`; `git status --porcelain` → 95 entries (pre-wave dirt only); `date -u` → 15:50Z on 2026-12-24; wave-101 folder listed (04, 08 present; 13 written by this task).
- `docs/gamedev-team/wave-98/13-chemist.md` (all 167 lines; prior FAIL and its nine findings), `docs/gamedev-team/wave-99/00-synthesis.md` and `08-lead-closeout.md` (where W2-CHEM-EMPTY-CUP-98 was recorded as shipped), `docs/gamedev-team/wave-99/01-systems-exploits.md` (the "Wave 99 — the Empty Cup voids on a dose" line).
- `src/game/asceticEngine.ts:200-260` (`tookDoseThisCycle`, `emptyCupBrokenThisCycle`, `voidEmptyCupOnDose`), `:262-330` (`canKeepObservance`, `keepObservance` header and late settle at `:315`), `:338-385` (stipend block and the `emptyCupKeep` snapshot), `:124-156` (`normalizeAsceticVow` snapshot guard), `:393-407` (`reconcileAsceticVow`).
- `src/game/viceEngine.ts:14` (import), `:419-520` (`consumeSubstance` player branch; `:487-507` dose high/Aether, `+8` habit, `lastPlayerDoseCycle`, the `voidEmptyCupOnDose` call at `:504`), `:65` (`PLAYER_DOSE_HIGH_ENERGY`), `:77-92` (`CHEMIST_DOSE_DEPENDENCE`, `doseDependence`), `:95-110` (`initialViceState`), `:117-305` (`stepVice`: dealers drift `:163`, comfort-district +1 habit `:185`, `stepAddiction` on `dealers > 0` `:225-236`), `:320-365` (`buySubstance`), `:720-767` (`treatDrugAddiction`).
- `src/game/spectacleInterventions.ts:35` (import), `:74-95` (`doseCombatEffect`, cap 3, `+8` risk per prior dose, multipliers), `:193-392` (`spectacleDose`; late `lastPlayerDoseCycle` only when `substance !== 'alcohol'` at `:334`; the player void at `:346-351`), `:395-460` (`spectacleSabotage`).
- `src/game/asceticEngine.test.ts:532-660` (the four new W2-CHEM-EMPTY-CUP-98 cases), `src/game/viceEngine.test.ts` and `src/game/spectacleInterventions.test.ts` (the companion void cases), `src/game/asceticEngine.test.ts:40-70` (fixture).
- `src/components/CombatArena3D.tsx:5634-5640` and `:7618-7623` (dose buttons, labels, tooltips: `Dose {used}/{cap}`, no risk percentage), `src/game/domusPets.ts:70-112` (`DOSE_EFFECTS`, `dosePet`), `src/game/officePractices.ts:564-585` and `:1105-1121` (Chemist subject list and prisoner branch), `src/game/civicRoleEngine.ts:898-902` (`chemist: 'archivist'`), `src/game/saveSystem.ts:844` and `:1361` (`lastPlayerDoseCycle`, `asceticVow` normalizers).
- `src/game/lifeSimEngine.ts` — named as a read-first by the brief; `grep -n -i "poison\|dose\|drug\|addict"` returns zero hits, so it holds no dosing or poison path at HEAD. The chemistry surfaces are `viceEngine.ts` (home dose, labs' worker poisoning at `:188-212`, comfort-district +1 habit at `:185`), `spectacleInterventions.ts` (arena dose/sabotage), `officePractices.ts` (Chemist doses) and `domusPets.ts` (pet dose); "poison" elsewhere is narrative copy, not an engine.
- `docs/gameplay-complete-guide.md:478` (the Wave-99 Empty Cup paragraph and the "any stipend it drew are undone" clause), `docs/civic-life-and-quarter.md:380` and `docs/family-relationships.md:205` (withdrawal numbers keyed to dealers), `docs/arena-breeding-gambling.md:214` and `:262` (dose cap / `Dose n/3` / "a fighter may take the same compound at most 3 times per bout").
- Focused run, read-only: `./node_modules/.bin/tsx --test src/game/asceticEngine.test.ts src/game/viceEngine.test.ts src/game/spectacleInterventions.test.ts src/game/officePractices.test.ts src/game/domusPets.test.ts` → 5 files, 109 cases (18 + 31 + 41 + 13 + 6), pass 5, fail 0, exit 0.
- Runtime probes, Tsx, no server, no browser, no repo writes: `/tmp/chem101/probe.ts` (P1–P10), `/tmp/chem101/probe3.ts` (normaliser round-trip), `/tmp/chem101/probe4.ts` (stipend shield A–D). Fixture: `createInitialCampaign(PROFILE)` + 500 DA, vow `{0,0,-1}`, Auctoritas 0/20, cycle 3, dominance 60, vetting completed.
- Probe files run from the repo root with `./node_modules/.bin/tsx /tmp/chem101/probe.ts`; they only print to stdout.
  - `probe.ts` — P1 round trip, P2 dose-first refusal, P3 normaliser, P4 second dose, P5 next-cycle vow, P6 clamped Auctoritas, P9/P10 six `stepVice` cycles.
  - `probe3.ts` — JSON save/load round trip of a kept Empty Cup; the synthetic fixture stops at the Vetting authority gate before the dose, but the normalised vow still carries `emptyCupKeep`.
  - `probe4.ts` — A three-Alms baseline, B spend-first shield, C unshielded void then Alms, D next cycle after a shielded void.

**Probe output (verbatim excerpts, trimmed to the lines that carry the result).**

```text
# /tmp/chem101/probe.ts — P1 keep Empty Cup (auc 20) then home soma
 keep true {"cyc":3,"auc":25,"din":500,"eth":36,"vow":{"streak":1,"total":1,"lastCycle":3,"emptyCupKeep":{"cycle":3,"streak":0,"total":0,"lastCycle":-1,"coinVows":0,"auctoritasDelta":5,"dinariiDelta":0,"ethicalDelta":0}},"streak":1,"title":""}
 dose true {"cyc":3,"auc":20,"din":500,"eth":34,"vow":{"streak":0,"total":0,"lastCycle":-1},"streak":0,"title":"","habit":8,"last":3,"stock":11}
 msg You take the Soma. ... (+4 Aether). The Vow of the Empty Cup is broken: this cycle’s vow is void — its Auctoritas, its streak step and any stipend it drew are undone.
 keep2 refused: The Empty Cup asks you to forgo a dose this cycle — you have already taken one.
# P2 dose first -> cup refused, state === input ref.   P4 second dose: auc stays 20, ethics 34 -> 32, habit 16, stock 10 (no double clawback).
# P5 next-cycle alms: ok, streak 2, auc 33, din 470, coinVows 1.   P6 auc 98 -> keep 100 (delta 2) -> dose -> 98.
# P9 neutral dealers 2, habit 40, 6 stepVice cycles -> energy 100, withdrawal 0, dealers 2, stock 12.
# P10 dealers 0, habit 40 -> energy 88, withdrawal 18, stock 12.
```

```text
# /tmp/chem101/probe4.ts — stipend shield (100 DA, auc 20: alms c3, alms c4, cycle 5)
A c5 alms (stipend)   {"cyc":5,"auc":44,"din":43,"eth":38,"streak":3,"title":"Ascetic","vow":{"streak":3,"total":3,"lastCycle":5}}
B c5 cup (stipend)    {"cyc":5,"auc":41,"din":73,"eth":38,"streak":3,"title":"Ascetic","vow":{"streak":3,"total":3,"lastCycle":5,"emptyCupKeep":{"cycle":5,"streak":2,"total":2,"lastCycle":4,"coinVows":2,"auctoritasDelta":5,"dinariiDelta":33,"ethicalDelta":2}}}
B after buy 3 soma    {"cyc":5,"auc":41,"din":18,"eth":38,"streak":3,...,"stock":15}
B after dose (void)   {"cyc":5,"auc":36,"din":0,"eth":34,"streak":2,"title":"","vow":{"streak":2,"total":2,"lastCycle":4,"coinVows":2},"stock":14,"habit":8}
B try c5 alms after void: alms ok: false Vow of Alms costs 30 DA; you hold 0 DA.
C after dose (void, unspent) {"din":40,"auc":36,"streak":2,...}   c5 alms after void {"auc":44,"din":43,"streak":3}
D c6 cup: {"cyc":6,"auc":41,"din":0,"streak":1,"total":3,"vow":{...,"emptyCupKeep":{"streak":2,"total":2,"lastCycle":4,"coinVows":2,"auctoritasDelta":5,"dinariiDelta":0}}}
```

### What the fix does, line by line

1. `keepObservance` now starts from `const base = emptyCupBrokenThisCycle(campaign) ? voidEmptyCupOnDose(campaign).state : campaign` (`asceticEngine.ts:315`), then stamps as before. The Empty Cup's snapshot records the exact pre-keep vow (`streak`, `total`, `lastCycle`, `coinVows`) and the three deltas (`:356-369`).
2. `voidEmptyCupOnDose` (`:232-258`) fires only when the snapshot belongs to the current cycle and `viceState.lastPlayerDoseCycle === campaign.cycle`. It restores the pre-keep vow and subtracts the three deltas; a no-op returns the same reference.
3. Both dose sites call it after the dose is applied: `consumeSubstance` player branch (`viceEngine.ts:504`) and `spectacleDose` when `fighter.kind === 'player'` and the substance is not alcohol (`spectacleInterventions.ts:334, 346-351`). Non-player dosing and alcohol never touch the vow.
4. Probe P1 reproduces the whole round trip; P4 shows a second dose cannot double-subtract; P5/P6 show the snapshot is scoped to its cycle and the clamped auctoritas delta restores exactly (98 → 100 → 98). P3's synthetic fixture failed the vetting-legitimacy gate before the dose, but the printed normalised `asceticVow` still carried `emptyCupKeep`, so `normalizeAsceticVow` keeps the snapshot across a JSON save/load.

### The leak that remains

- Start at the pre-keep state of probe4: cycle 5, 100 DA spent down to 40 on two Alms, Auctoritas 36, streak 2, coinVows 2. Keep the Empty Cup: 73 DA, Auctoritas 41, streak 3, `emptyCupKeep.dinariiDelta = 33`.
- Spend before dosing: `buySubstance(cup, 'soma', 3)` → 18 DA left, stock 12 → 15. Then `consumeSubstance(..., 'soma', 'player')` → ok, the vow is voided, `auctoritas 36`, `streak 2`, `lastCycle 4`, `coinVows 2` all restored — and `dinarii` goes 18 → 0, i.e. only 18 of the 33-DA clawback is collected. The three purchased soma remain (one is consumed; stock 14).
- Because `Math.max(0, dinariiNow - keep.dinariiDelta)` floors at zero (`asceticEngine.ts:251`), any part of the stipend already converted into goods escapes the clawback. With a face-value DA sink this is up to the full 33 DA (50 DA at the cap) gained per eligible block for a dose's −2 ethics and +8 habit. The unshielded path is exactly neutral (probe4 C ends on the same 43 DA / 44 Auctoritas as three Alms), so the shield is the only profitable order.
- After a shielded void there is no double-dip: the purse is 0, so a same-cycle Alms is refused for lack of 30 DA (probe4 B), and a next-cycle cup restarts at streak 1 (probe4 D). The leak is bounded to one stipend per block.

### Doctrine versus code at HEAD

| Doc line | What it promises | What HEAD actually does |
| :--- | :--- | :--- |
| `gameplay-complete-guide.md:478` | a dose after the Empty Cup undoes "its +5 Auctoritas, its streak step and any stipend it drew" | All three undone unless the stipend was spent first; the dinarii clawback is clamped at 0 (CHEM-101-01). |
| `gameplay-complete-guide.md:478` | the dose's message names the broken vow | Matches; probe P1 message quotes the clause verbatim. |
| `arena-breeding-gambling.md:214, 262` | a fighter may take the same compound at most 3 times per bout; the dose buttons show `Dose n/3` | Implemented per `(fighterId, substance)`, so 3 of each of 4 compounds (CHEM-98-08); buttons still show no risk % (CHEM-98-03). |
| `civic-life-and-quarter.md:380`, `family-relationships.md:205` | withdrawal +3 per dry cycle, −1 while a dealer supplies; a dealer supply keeps withdrawal at bay | Implemented exactly, but a neutral ruler always has dealers 2, so the clause is dead on the default path (CHEM-98-02). |
| `arena-breeding-gambling.md:214` (dose list: "alcohol or a vice substance") | alcohol is one of the four dose buttons | `lastPlayerDoseCycle` is not set for alcohol (`spectacleInterventions.ts:334`), so three alcohol "doses" do not break the Empty Cup (CHEM-101-02). |

## Findings

| ID | Sev | Evidence | Impact/repro | Recommended fix |
| :--- | :--- | :--- | :--- | :--- |
| CHEM-101-01 | P2 | `voidEmptyCupOnDose` subtracts with `Math.max(0, dinariiNow - keep.dinariiDelta)` (`asceticEngine.ts:251`), after the player has been free to spend since the keep. Probe4 B (quoted above). | Cycle 5 at the third-stipend step: cup pays 33 DA (din 40 → 73); `buySubstance(...,'soma',3)` → din 18; home soma dose voids the vow but `dinarii` only falls to 0, and the bought soma stay. Only 18 of 33 is clawed back; the rest is shielded by the zero floor. Once per block, for −2 ethics/+8 habit. Doc says the stipend is undone. | Defer the Empty Cup's stipend to the clean close: do not credit its dinarii/ethics at `keepObservance` time; pay it in `reconcileAsceticVow` (next cycle) only if the cup is still unbroken. The same-cycle message may promise it. This removes the same-cycle spend window and the clamp question entirely. |
| CHEM-101-02 | P3 | Arena buttons label alcohol `Dose {used}/{cap}` and count it to the cap (`CombatArena3D.tsx:5638-5640`), but `spectacleDose` sets `lastPlayerDoseCycle` only when `substance !== 'alcohol'` (`spectacleInterventions.ts:334`), so `tookDoseThisCycle` stays false. Code read only. | A player holding the Empty Cup can take up to three alcohol "doses" on the sand in that cycle and the vow is untouched — the button names it a dose, the vow does not. Either is defensible (alcohol charges no habit in `doseCombatEffect`), but the same word cannot mean two things on the same screen. | Pick one: either state in the Empty Cup copy that only vice substances count as a dose (and label alcohol differently in the dose row), or have alcohol also stamp the dose ledger and void the cup. |
| CHEM-98-02 | P1 | Player supply is `dealers > 0` after the dealer update (`viceEngine.ts:163, 227, 236`); neutral `initialViceState` starts at 2 dealers and stock 12/6/0; own stock is never supply. Docs codify the rule. Probe P9/P10. | Dealers 0, habit 40, stock 12: six cycles → withdrawal 3→18, energy 100→88. Neutral dealers 2, habit 40: six cycles → withdrawal 0, energy 100. Default ruler never feels withdrawal at any habit. Unchanged since Wave 98. | Redefine the sovereign's supply as "a dose was taken this cycle" (`lastPlayerDoseCycle === cycle`); keep dealers for the household; update `civic-life-and-quarter.md:380` and `family-relationships.md:205`. |
| CHEM-98-03 | P2 | Dose buttons show `{substance} · Dose {used}/{SPECTACLE_DOSE_CAP} · {cost}` and a tooltip with `Dose {used+1} of 3`; no risk % (`CombatArena3D.tsx:5635-5640`, `:7618-7623`). Risk = base (Dust 30 / Soma 18 / Nectar 12 / Alcohol 6) + habit×0.1 + prior doses×8 (`spectacleInterventions.ts:92-94, 157`). | At habit 40 the three soma rungs are 22%, 30%, 38% and the three dust rungs 34%, 42%, 50%; nothing on the button warns the third press is better than one-in-three. The roll is deterministic, so it could be previewed. | Export a pure `spectacleDoseRisk(campaign, combat, substance)` and print `risk N%` in the button title and cap text. No new save field. |
| CHEM-98-04 | P2 | Chemist prisoner branch writes `drugAddiction` via `addDrugDependence` (+12) and prints "The captive will carry it onto the sand. Addiction +12 (0→12)." (`officePractices.ts:1105-1121`). Grep finds no gameplay reader: only the writer, the save normalizer (`saveSystem.ts:911-915`) and the Chemist subject list (`officePractices.ts:582`). `treatDrugAddiction` accepts only player/spouse/heir/slave (`viceEngine.ts:720-767`). | The number grows every practice (0→12→24, no cap on this branch) and changes no bout, no withdrawal and no arena roll; no treatment can clear it. | Either consume it (withdrawal on the sand for prisoners ≥25 and a treatment option) or stop writing and echoing the number and drop the "carry it onto the sand" clause. |
| CHEM-98-05 | P2 | `dosePet` (`domusPets.ts:70-112`) takes one stock for soma loyalty +5, nectar +7, dust −3 loyalty / +1 attack, records `pet.dosed` (last 8), checks neither habit nor `blockedViceAction`; no per-cycle limit. | One stock becomes +5/+7 loyalty with no addiction, no withdrawal and no risk; `dosePet`'s only gate is that the stock exists. | Route it through `blockedViceAction` (or the vice stage gate) and give the pet a habit line or a once-per-cycle cap; dust's attack +1 should cost health. |
| CHEM-98-06 | P2 | Home dose: `playerAddiction + 8` flat, `PLAYER_DOSE_HIGH_ENERGY` soma 4 / nectar 8 / dust 14 up to grid room (`viceEngine.ts:65, 487-495`). Arena player dose: `doseDependence(..., baseEffect.addiction)` = soma 10 / nectar 8 / dust 14, no Aether (`spectacleInterventions.ts:74-79, 330`). | The same drug has two prices: arena builds habit faster than the home dose, the home dose is the only one that pays Aether, and both reset `playerWithdrawal` to 0. Probe P1: home soma turns 60 energy into 64 (+4 Aether). | One shared per-substance table (`habit`, `aetherHigh`, stat effect) consumed by `consumeSubstance`, `spectacleDose` and the previews. |
| CHEM-98-07 | P2 | `civicRoleForOffice('chemist')` → `archivist` (`civicRoleEngine.ts:900`); the Archivist duties are record/tax-roll tasks and touch no substance. Chemist identity lives only in the Office Practica card and the drug lab. | A Chemist begins a civic career answering archive duties and learns no chemistry from the role. | Design work: give the Archivist one Chemist-flavoured duty variant, or state in the role guide that the five science offices share the Archivist role by design. |
| CHEM-98-08 | P3 | Cap key is `(fighterId, substance)` (`spectacleDoseCount`, `spectacleInterventions.ts:224-226`), four compounds exist. Code read only. | One fighter can take 3 soma + 3 nectar + 3 dust + 3 alcohol = 12 doses per bout; the button "Dose n/3" reads like a per-fighter cap. | Decide intent: count all substances per fighter, or say "per compound" in the tooltip and the arena guide. |
| CHEM-98-09 | P3 | `asceticBenediction` read only by `CodexView.tsx:1130` and `HouseholdHubPanel.tsx:493` (labels); no engine consumer. | The 40-Auctoritas "Benediction tier" names the abstinence but grants nothing. Probe P6 prints the tier name at Auctoritas 44 on keep. | Give the tier a concrete effect or reword the copy to "title only". |

**Closed this wave.** CHEM-98-01 (the Empty Cup opened after the dose) is fixed at `67a6d28` and re-verified: probe P1/P2/P4/P5/P6 above, plus the new cases at `asceticEngine.test.ts:532-660`, `viceEngine.test.ts` and `spectacleInterventions.test.ts`; 109 cases green. No regression found in the fix's helper, the late settle or either dose call site.

**Held from Wave 91 (re-verified by read this wave).** `W2-CHEM-ARENA-TOLERANCE-91`: `SPECTACLE_DOSE_CAP = 3`, `SPECTACLE_DOSE_GAIN_MULTIPLIERS = [1, 0.5, 0.25]`, `SPECTACLE_DOSE_RISK_PER_PRIOR_DOSE = 8`, fourth dose refused before stock or habit, overdose still −6 attack / −12 HP (`spectacleInterventions.ts:88-91, 157, 226-231`; 41 spectacle cases green). `doseCombatEffect` unchanged: alcohol +1/−2/−1/0, soma +3/+4/−3/10, nectar +2/+2/−2/8, dust +5/−6/−4/14. Wave-91 CHEM-15 (household rows read the pre-update `vice.dealers` at `:239, :244, :259` while the player reads the post-update count at `:236`) was not re-probed; still open, unchanged.

## Wave-2 task

### W2-CHEM-CUP-101 — the Empty Cup's stipend is paid after a clean close, not before the dose

**Goal.** Make "any stipend it drew are undone" true even for a player who spends first. When the Empty Cup is kept on a stipend step (streak multiple of 3 with a coin vow in the chain), the +5 Auctoritas, the streak step and the `Ascetic` title still land at keep time, but the dinarii/ethics stipend must not be credited into the spendable purse yet: record it on the `emptyCupKeep` snapshot and pay it once at the next `reconcileAsceticVow` (or the cycle-advance that calls it) only if the cup was not voided in its cycle. A same-cycle dose then has nothing spendable to shield and the existing snapshot restore stays exact. Update the keep message to say the chest pays when the cycle closes.

**Files.**

- `src/game/asceticEngine.ts` — defer the stipend in the `keepObservance` stipend block (`:340-352`) for `EMPTY_CUP_OBSERVANCE_ID` only; add the pending amount to `EmptyCupKeep` (`:81-90`); pay it in `reconcileAsceticVow` (`:393-407`) when the live streak still includes a clean cup; keep `voidEmptyCupOnDose` (`:232-258`) as the restore path.
- `src/game/asceticEngine.test.ts` — update the W2-CHEM-EMPTY-CUP-98 chain expectations (`:532-660`) to "paid on close"; add the spend-first case below.
- `src/game/viceEngine.test.ts` — the same-cycle spend-then-dose case through `buySubstance` + `consumeSubstance`.
- `docs/gameplay-complete-guide.md:478` — one sentence: the Empty Cup's stipend is credited when its cycle closes clean.

**Acceptance.**

1. Repro from probe4 B: 100 DA, Auctoritas 20, cycle 3 alms, cycle 4 alms, cycle 5 Empty Cup. At keep time `dinarii` must still be 40 (not 73), Auctoritas 41, streak 3. Then `buySubstance(cup, 'soma', 3)` is refused for lack of funds (or buys only from the 40); after `consumeSubstance(...,'soma','player')` the state is restored to Auctoritas 36, streak 2, lastCycle 4, coinVows 2, and `dinarii` equals the pre-keep purse minus the dose's own cost only — no part of the 33-DA stipend is spendable before the dose.
2. Unshielded: keep, no spend, no dose; at the next `reconcileAsceticVow` the stipend is paid exactly once (probe4 A path: after alms, alms, cup and a clean close, din 40 + 33 = 73 and ethics 38 before any later vow).
3. A cup voided in its cycle never pays the deferred stipend (current probe P1 equality plus `dinarii` unchanged from pre-keep).
4. `normalizeAsceticVow` keeps the new pending field alongside the snapshot; a legacy snapshot without it pays 0 and does not crash.
5. Command: `./node_modules/.bin/tsx --test src/game/asceticEngine.test.ts src/game/viceEngine.test.ts src/game/spectacleInterventions.test.ts` — all pass, including the new spend-first case.

**Out of scope.** CHEM-98-02 (supply/withdrawal predicate and its doc lines), the habit-rate unification, pet dosing, the prisoner addiction field, the alcohol label, any new save field beyond an optional pending amount on the existing snapshot, any UI redesign, and every file another seat has in flight.

**Runner-up.** `W2-CHEM-SUPPLY-101` (CHEM-98-02, still P1): count "a dose was taken this cycle" as the sovereign's supply, keep dealers for the household, and update `civic-life-and-quarter.md:380` / `family-relationships.md:205`. Bigger blast radius, needs the vice owner's sign-off, but it is the only P1 left in the chemist seat.

## Confidence

- **High.** The fix's behaviour is reproduced by executed probes (`/tmp/chem101/probe.ts` P1–P6, `/tmp/chem101/probe4.ts` A–D) and by the 109-case focused run at HEAD; every number quoted for the round trip, the second dose, the clamp and the neutral/dry withdrawal is printed output.
- **Medium.** CHEM-101-01 is an executed probe (probe4 B), but the "gain" assumes a face-value DA sink; I did not test which in-game purchase converts best. The open CHEM-98-03, -04, -05, -06, -07, -08, -09 are code reads with exact line references and quoted constants; -03's and -06's arithmetic was hand-checked against the exported formulas, not against a running roll.
- **Low.** CHEM-101-02 is a code read only (the alcohol path was not executed in a combat fixture); it may be intended, and is rated P3 for that reason.

**Unverified.**

- No browser and no E2E; no live campaign was played. The Empty Cup → dose cases were executed through the exported engine functions, not through the Domus Hub, Vice & Labs or arena overlay.
- Did not build a combat fixture for the arena path myself; it rests on the 41-case spectacle suite (including the new W2-CHEM-EMPTY-CUP-98 cases) and on reading `spectacleDose`.
- Reload-then-dose after a real save/load was not executed: my synthetic `normalizeCampaign` fixture failed the vetting-legitimacy gate before the dose. The printed normalised vow did carry `emptyCupKeep`, which is all I verified.
- Did not run the full `npm test` or `npm run lint`; only the five chemistry suites above (109 cases).
- Did not re-probe the Wave-91 CHEM-15 household-versus-player dealer ordering, old-save migrations beyond `normalizeAsceticVow`, or the drug lab's profitability.
- Did not check any non-English copy for the stipend clause, or any UI text beyond the dose buttons quoted above.

Only file written is this report. No app/tests/git changes.
