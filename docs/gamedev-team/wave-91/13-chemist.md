# Wave 91 — Chemist Review

*Seat 13 · in-world chemistry, pharmacology, consumables. Read at HEAD `3817920` on 2026-12-24T00:00Z (01:00 Europe/Brussels). Working tree at read: `M docs/gamedev-team/README.md` plus untracked `docs/gamedev-team/wave-91/` files of other seats. Evidence is the bytes at that HEAD plus read-only `tsx -e` probes against the real engines; no file but this report was written.*

## Verdict

**YELLOW — the chemistry is real and wired end to end; the two things meant to price it are not.**

- **What holds (Wave 87–90).** The Chemist's draught now charges dependence in the same write that charges stats (`CHEMIST_DOSE_DEPENDENCE = 12`), its card previews that delta, the house show's player dose writes `playerAddiction` and `lastPlayerDoseCycle`, and the new Empty Cup vow reads that one field (`tookDoseThisCycle`). Home dose and arena dose land on the same ledger. Wave 87 CHEM-01/03/04 stay closed.
- **CHEM-11 (P1) — the arena Dose is not a gamble.** The overdose seed contains no dose counter and there is no per-bout cap. Probe: **eight same-turn soma clicks on the hero all passed one roll** — attack 30 → 54, HP 110 → 142, habit 0 → 80, turn still `1`, phase still `'player'`. Dosing is strictly dominant over not dosing.
- **CHEM-12 (P1) — withdrawal almost never comes.** Withdrawal is gated on `vice.dealers > 0` alone: own stock is not supply, and `dealers` only moves with the Imperator's world-driven temperament. Probe: 30 soma in hand with `dealers 0` → `withdrawal 3`, energy 50 → 49; `dealers 2` with 0 stock → nothing. On the default profile (wickedness 18, `dealers 2`) a habit of 8 ran five unsupplied cycles with **no withdrawal and no energy cost**. Only a benevolent Imperator (≈16% of seeds by arithmetic) ever meets the crash W2-PK-02 promises.
- **CHEM-13 (P2).** Pet dosing has no dependence, tolerance or overdose at all; its persisted `dosed` ledger is read only by the last-dosed display. Probe: 10 soma on the hound → loyalty 88 → 100, player habit 0, stock 20 → 10.
- **CHEM-14 (P2).** The same soma costs `+8` habit at home and `+10` on the sand (nectar `+8`, dust `+14`), and the sand dose pays no Aether high. Two numbers for one dependence ledger.
- **CHEM-15 (P2).** The household's supply check reads the previous cycle's `dealers` while the sovereign's reads the updated one — in the same tick wife and husband can disagree about whether the city is dry.
- Confidence **medium-high**: every P1 rests on a `tsx` probe at this HEAD plus the source lines. No suite, build, browser or Blender ran.

## Evidence inspected

| Ref | Bytes at HEAD `3817920` | Checked how |
| --- | --- | --- |
| E1 | `src/game/viceEngine.ts` — `PLAYER_DOSE_HIGH_ENERGY` :64; `consumeSubstance` :418–552 (player branch :478–509); `stepVice` :116–304; `stepAddiction` :217–220; supply gate :224–245 and :258; `treatDrugAddiction` :715–761 | full read + three probes |
| E2 | `src/game/spectacleInterventions.ts` — `doseCombatEffect` :68; `spectacleDose` :119; risk `:183–191`; player branch `:236–251`; availability `:541–610` | full read + probe (8 doses) |
| E3 | `src/game/domusPets.ts` — `servePetAlcohol` :50, `dosePet` :77, `.slice(-8)` :88, `lastPetDose` :113 | read + probe (10 doses) |
| E4 | `src/game/arenaShow.ts` :268 (`ARENA_SHOW_MAX_ADVANCE_MS = 2000`), `handledDeaths` / `settleUnhandledDeaths` :1122–1162, turn clock `max(turn, 1 + floor(elapsedMs / 8000))` | read |
| E5 | `src/components/CombatArena3D.tsx` :6619–6626 (dose menu, shown on `combat.spectacle && phase === 'player'`, never disabled), overlay :4763 (no phase check); `src/App.tsx` :2052–2073 `handleSpectacleDose`; :4587 wiring | read |
| E6 | `src/game/officePractices.ts` :842–875 `previewChemistOutcome` (addiction fields), Chemist slave write, prisoner branch `:1105–1120`, `CHEMIST_DOSE_DEPENDENCE = 12` | read + probe |
| E7 | `src/game/asceticEngine.ts` :121 `tookDoseThisCycle`, :143 refusal, :10–12 "Auctoritas is not fed into any economy"; `strategyEngine.ts` :4597 `stepVice`, :4635 `reconcileAsceticVow` | read |
| E8 | Docs: `docs/office-practica.md` §III (Draughts, dose cap, Wave 88/91 dependence), `docs/arena-breeding-gambling.md` :214, :262, :671, :679 (Dose described "with an overdose risk"), Wave 87 report `docs/gamedev-team/wave-87/13-chemist.md` | grep + read |
| P1 | Probe: Chemist preview + perform on slave "Dren" (80 health, Fury) → preview `strain 'Fury Tincture'`, addiction 0→12, `might 5→7`, healthDelta −6; dose 1 → might 7, health 74, `psychState feral`, `chemistDoses 1`, `drugAddiction 12`, message ends `…Addiction +12 (0→12). Chancery audit — FLAGGED (advisory)…`; dose 2 → refused `Already practised this cycle.` | `tsx -e` |
| P2 | Probe: `createInitialCampaign('Valerius Corvus'|'Nero Vex')`, `vetting.completed`, `currentOfficeId 'chemist'` → first `consumeSubstance('soma','player')` OK: habit 8, energy 60 → 64, `lastPlayerDoseCycle 1`; five `stepVice` cycles → habit 8, withdrawal 0, energy 64, dealers 2 | `tsx -e` |
| P3 | Probe: `startArenaShow(createCombatEncounter(...,'gladiator_games',...))`; 8× `spectacleDose(campaign, combat, 'soma')` with **no** turn advance → all 8 `ok`; attack 30→33→36→39→42→45→48→51→54; hp 110→114→…→142; habit 0→10→…→80; `turn` 1; phase player | `tsx -e` |
| P4 | Probe: `dosePet(hound,'soma')` ten times → all OK, loyalty 88 → 100, `dosed` holds 8 entries, `playerAddiction 0`, stock 20 → 10 | `tsx -e` |
| P5 | Probe: cycle 3, energy 50, `dealers 0`, habit 8, soma stock 30 → `stepVice` → withdrawal 3, energy 49, stock 30; `dealers 2`, stock 0 → withdrawal 0, energy 50. Benevolent seed (wickedness −45, dealers 0, habit 40) → withdrawal 3, energy 50 → 48 | `tsx -e` |

Not run: `npm test`, `npm run lint`, `npm run build`, any E2E / browser / Blender step. `git status` shows only the pre-existing modified README and other seats' untracked files.

### Reproduce (read-only `./node_modules/.bin/tsx -e`, nothing written)

1. **CHEM-11** — campaign from `createInitialCampaign`, then `startArenaShow(createCombatEncounter(c.nations[0], 'gladiator_games', c), c)`; call `spectacleDose(state, state.combat, 'soma')` eight times with no `advanceArenaShow`/time step, taking `r.state` each time. All eight returned `ok`; the hero went attack 30 → 54, HP 110 → 142, `playerAddiction` 0 → 80, `turn` stayed 1.
2. **CHEM-12** — seed `dealers: 0`, `playerAddiction: 8`, `playerWithdrawal: 0`, `energyStockpile: 50`, `soma.stock: 30`, then `stepVice({ ...c, cycle: c.cycle + 1 })`: `playerWithdrawal` 3, energy 49, stock still 30. Flip `dealers: 2` and `soma.stock: 0`: withdrawal 0, energy 50. Default profile: one `consumeSubstance('soma', 'player')` then five `stepVice` cycles with no dose → withdrawal 0, energy stays 64.
3. **CHEM-13** — `dosePet(c, 'beast_molossian_hound', 'soma')` ten times (taking `r.state`): loyalty 88 → 100, `playerAddiction` 0, stock 20 → 10.
4. **CHEM-14** — compare the `playerAddiction` delta of `consumeSubstance('soma', 'player')` (+8) with the delta of `spectacleDose(..., 'soma')` (+10); `spectacleDose` never reads `PLAYER_DOSE_HIGH_ENERGY`.
5. **Chemist hold** — `previewChemistOutcome(slave, 'fury')` → `addictionDelta 12`, `statChanges [{ might: 5→7 }]`, `healthDelta −6`; `performOfficePractice(c, 'chemist', 'fury', slave.id)` → `drugAddiction 12`, health 74, `chemistDoses 1`, message contains `Addiction +12 (0→12)`; the immediate second call is refused `Already practised this cycle.`

### Wiring map — what exists and what carries it

**Compounds (the only three, `viceEngine.ts:22–26`)**

- `soma` — base 18 DA, morality −1, opening quality 55; High **+4** Aether; arena dose +3 attack / +4 max HP / −3 ethics; habit **+10** on the sand, **+8** at home.
- `nectar` — base 35 DA, morality −2, quality 65; High **+8**; arena +2 attack / +2 max HP / −2 ethics; habit **+8** both places.
- `dust` — base 70 DA, morality −4, quality 75; High **+14**; arena +5 attack / **−6** max HP / −4 ethics; habit **+14** on the sand, **+8** at home.
- `alcohol` — tavern only; arena dose 25 DA (and one tavern stock), +1 attack / −2 max HP / −1 ethics, habit +0.
- Opening stock by temperament (`viceEngine.ts:102–104`): neutral soma 12, nectar 6, dust 0; wicked 30/18/8; benevolent 0/0/0. `soma` is the only compound a neutral Imperator can hold at start; dust can only be bought or lab-made.

**Wired systems (all read in this review)**

- Market — `buySubstance` :319 / `sellSubstance` :366 with slippage and a legal street band 0.6×–2× base; every trade moves price.
- Lab — `buildDrugLab` :554 costs 600 DA + 3 promethium + 2 aether cores, Chemist or Imperator only; staffed by slaves/heirs/spouse; workers take +3 habit and −2 health a cycle (:265–268) while purity climbs (:210–214) and output fills stock.
- Consumption — `consumeSubstance` (player/spouse/heir/slave, ids validated), `spectacleDose` (arena), `dosePet` / `servePetAlcohol` (pets), `treatDrugAddiction` 150 DA (:715–761), `bribeViceRegulators` 200 DA (:763).
- Withdrawal — `stepVice` (cycle call `strategyEngine.ts:4597`): player energy drain `playerWithdrawalEnergyCost`; a slave at withdrawal ≥ 60 loses 2 health more (:268); health never goes below 0.
- Ascetic — `asceticEngine.ts`: three observances, one per cycle, Empty Cup refused by `tookDoseThisCycle` (:143), three-streak title, Auctoritas display-only (:10–12).
- Chemist office — three tinctures (Fury/Serenity/Clarity), 15 energy, 2-dose cap, `+12` dependence previewed and applied (`officePractices.ts:842–875` and the real branch).
- Existing UI — `HouseholdHubPanel.tsx` vice card (:111–119 habit clamp, :684–686 withdrawal line, :711 treatment button, dose selectors), `CombatArena3D` dose menu and overlay, `RiteOfConsequence.tsx:107` ledger delta on `playerWithdrawal`.
- Not chemistry: civ-role clinic text, `psychwarEngine` miasma, arena Callings "Tincture Batch" (35 DA, 20 energy, +8 standing, no substance touched) — narrative only, no state hook.

## Findings

### CHEM-11 — P1 — The arena Dose reuses one roll per (fighter, substance, turn) and has no cap

- **Evidence.** `spectacleInterventions.ts:183–191` computes
  `risk = overdoseRisk(substance) + fighterAddiction * 0.1` and
  `seed = campaign.cycle * 733 + hashString(fighterId) * 31 + hashString(substance) * 7 + combat.turn * 17`
  — no dose counter. `overdoseRisk` is dust 30, soma 18, nectar 12, alcohol 6. `spectacleDose` only checks stock/cost (`spectacleInterventionAvailable` :541–610). The dose menu buttons (`CombatArena3D.tsx:6619–6626`) have no `disabled` and the overlay (`:4763`) has no phase check.
- **Probe (P3).** Eight soma clicks in one player turn: every one succeeded (`"Valerius Corvus is dosed with soma. The crowd smells the fix."`), attack grew +3 each, HP +4 each, habit +10 each; turn never advanced, so every call saw the same seed. On a seed where the first soma roll overdoses, all eight would overdose (−6 attack, −12 HP each).
- **Impact.** The central risk choice of the arena becomes a sure thing: a player who can click fast buys a permanent stat swing at no risk (unless already rolled to fail). `docs/arena-breeding-gambling.md:214,262` still says "with an overdose risk" — true per turn, not per dose.
- **Fix.** Planned as the Wave-2 task. The seed must mix a per-bout dose count (new optional combat field, sanitised like `handledDeaths`), risk must rise per dose, gains must fall, and the last dose is refused with the count shown on the button.

### CHEM-12 — P1 — Withdrawal is priced on `dealers > 0`, ignores own stock, and is unreachable for most campaigns

- **Evidence.** `viceEngine.ts:224–235`: the sovereign's drift uses `dealers > 0`; the energy cost is `dealers > 0 ? 0 : playerWithdrawalEnergyCost(...)`. Household rows (`:238`, `:243`, `:258`) use the *pre-update* `vice.dealers > 0`. `playerWithdrawal` has exactly one gameplay consumer (that energy cost), confirmed by grep across `src/`. `dealers` changes only on the temperament branch (benevolent −2, wicked +1, otherwise 0) and starts from `clamp(seed % 100 − 55, −45, 45)` (`imperatorTemperament.ts`) — so a pragmatic seed (the default "Valerius Corvus", wickedness 18) stays at 2 dealers forever.
- **Probes (P2, P5).** Default profile, habit 8: five cycles without a dose → withdrawal 0, energy untouched. 30 soma in hand with `dealers 0` → still withdrawal 3 and −1 energy. `dealers 2` with 0 stock → withdrawal 0.
- **Impact.** The "trade, not a gift" promise of W2-PK-02 holds only for benevolent Imperators (~16%). Everyone else pays the +10 habit (+8 at home) and the −2/−3/−4 ethics for a stat that never bites back; the sovereign can watch own shelves full of soma while "withdrawing". The household rows are also a tick behind: in the same `stepVice`, husband reads post-update dealers and wife/heirs/slaves read pre-update dealers.
- **Fix.** Runner-up task below.

### CHEM-13 — P2 — Pet dosing is free loyalty and its `dosed` ledger is display-only

- **Evidence.** `domusPets.ts:77–110` `dosePet`: soma loyalty `+5`, nectar `+7`, dust `+1 attack / −3 loyalty`; no `drugAddiction`, no tolerance, no overdose roll, no per-cycle gate. `dosed` is written (`.slice(-8)`, :88) and read only by `lastPetDose` (:113–116), which the UI uses for the "last dosed" line.
- **Probe (P4).** 10 soma → loyalty 88 → 100, 8 entries kept, `playerAddiction 0`, stock 20 → 10, no health or behaviour cost.
- **Impact.** A pet is a loyalty sink of 18 DA per 5 points with none of the dependences the household pays. If pets can be arena fighters (`pet_<id>` unit ids), this becomes farmable HP-free loyalty before every show.
- **Fix.** At minimum write `drugAddiction` to the pet and route `dosePet` through the same dependence helper; at best, the same per-bout tolerance ladder as CHEM-11.

### CHEM-14 — P2 — One ledger, two habit numbers; the sand dose skips the Aether high

- **Evidence.** Home `consumeSubstance` player branch: `playerAddiction: clamp(habitBefore + 8, 0, 100)` (`viceEngine.ts:494`, flat for all three compounds) and pays `min(PLAYER_DOSE_HIGH_ENERGY[id], aetherRoom)` (:486). Arena `spectacleDose` player branch (`spectacleInterventions.ts:236–251`) adds `baseEffect.addiction` — soma 10, nectar 8, dust 14 — and `PLAYER_DOSE_HIGH_ENERGY` is never read there (no energy write).
- **Probe (P3 + P2).** Eight sand doses → habit 80 (+10 each); one home dose → habit 8 (+8).
- **Impact.** "One shared dependence ledger" (Wave 88) is true for the field, not the arithmetic. A player cannot predict from the Dose button what the same substance costs at home, and the arena — the place where a high would matter — is where the high is absent.
- **Fix.** Use one `HABIT_PER_DOSE: Record<SubstanceId, number>` table for both call sites and let the sand dose pay the same Aether high through `PLAYER_DOSE_HIGH_ENERGY` (it already respects `lastPlayerDoseCycle`).

### CHEM-15 — P2 — `stepVice` reads `dealers` before and after the update in the same tick

- **Evidence.** `viceEngine.ts:227,235` use the new `dealers`; `:238,243,258` use `vice.dealers`. Both are "the supply" for the same cycle.
- **Impact.** On a cycle where the temperament branch moves `dealers` from 2 to 0 (benevolent's first drop) the sovereign's withdrawal clears and the household's (or vice versa) does not — a one-cycle split ledger with no in-world explanation.
- **Fix.** Pass the same post-update `dealers > 0` (or whatever replaces it, see runner-up) to every `stepAddiction` call.

### Design notes (not findings, but they bound the fix)

- `stepAddiction` returns `addiction: value` unchanged (:218): a single home soma is a permanent habit of 8 until the 150 DA treatment. That is a ratchet, not a tolerance curve — the reason the Wave-2 ladder has to be per-bout rather than lifetime, or every campaign drifts into permanent dependence with no choice attached.
- `treatDrugAddiction` accepts only `player | spouse | heir | slave` (:715–761): **prisoners have no cure path**, yet the Chemist's dose gives them `+12` dependence each (Wave 88) and the arena Dose reads a fighter's habitual dependence into the overdose risk. A captive dosed into the show is a one-way ratchet — a real risk for the captivi card if `fighterAddiction` reads `Prisoner.drugAddiction` (not verified here).
- The Comfort District's `+1` player habit per cycle (inside `stepVice`) is the only passive habit source; everything else is a click. Any cap on doses leaves that steady drip intact — good, it keeps a "clean" campaign possible only by refusing the district too.
- The habit charged by the arena Dose does not depend on dose number, and the Wave-2 design keeps it that way: tolerance should cheapen the *benefit*, never the *bill*.
- `PLAYER_DOSE_HIGH_ENERGY` is bounded by `aetherRoom = aetherCapacity − stock` (:486): a full Aether Grid gets no high at home. The arena Dose never reads it at all (CHEM-14), so a full grid is not a clean way to dodge the arena's high simply because the arena has none.
- Trial of the Thumb is "nonlethal" by verdict rule only (`spectacleInterventions.ts:811` refuses a death sentence) — an overdose's −12 HP can still zero a house fighter; whether that fall settles as a death outside the trial is left unverified.

**Tally.** P1 ×2 (CHEM-11, CHEM-12), P2 ×3 (CHEM-13, CHEM-14, CHEM-15). No P0, no crash in this seat's focus.

### What is strong and should not regress

- Chemist preview and practice now use one arithmetic (`previewChemistOutcome` vs `previewChemistOutcome` output, probe P1), and the dependence is charged on both slave and prisoner branches — Wave 87 CHEM-01/03 closed.
- The Empty Cup vow reads the real ledger: home dose sets `lastPlayerDoseCycle` (`viceEngine.ts:498`), arena dose sets it for non-alcohol (`spectacleInterventions.ts:248`), refusal text comes from `tookDoseThisCycle` (`asceticEngine.ts:143`). An arena high breaks a streak, so the vow and the sand genuinely compete.
- The Chemist office's two-dose clamp (`officePractices.ts`, cap at 2, stat and health deltas zero beyond) is consistent between preview and apply; the prisoner `drugAddiction` field is typed optional and save-normalised, so legacy rows are safe.
- `spectacleDose` refuses when the compound stock is zero (`No … in the vice supply. Build a lab or buy stock.`) and charges one unit — so the *economy* of supply is real; only its risk is not.

## Wave-2 task

### W2-CHEM-ARENA-TOLERANCE-91 — The sand stops forgiving: per-dose seed, tolerance ladder, per-bout cap

- **Goal.** One per-bout dose ledger per (fighter, substance) so the arena Dose becomes a real risk choice: every dose rolls its own gate, later doses of the same compound are weaker and more dangerous, and the last is refused. No new economy, no new compound, no new art.
- **Files.**
  - `src/game/spectacleInterventions.ts` — add a per-bout dose count to the `spectacleDose` seed at :183–191 (e.g. `+ doseCount * 41`), widen `risk` with the count, scale the stat gain by dose number (1st full, 2nd half — rounded, overdose penalty never halved), keep the habit charge in full on every accepted dose, and refuse at the cap with an explicit message. Export `SPECTACLE_DOSE_CAP = 3` and a pure `spectacleDoseCount(combat, fighterId, substance)` helper.
  - `src/game/arenaShow.ts` — durable optional runtime field holding the counts (same sanitised pattern as `handledDeaths` :1122–1162; reset on a new show), so reload or undo cannot reset the ladder. Legacy combat without the field reads count 0.
  - `src/components/CombatArena3D.tsx` — dose menu :6619–6626 and overlay :4763 show `Dose n/3` and disable at the cap; never show the roll.
  - `src/game/spectacleInterventions.test.ts` — the ladder; `docs/arena-breeding-gambling.md` :214/:262 gain the cap sentence.
- **Acceptance.**
  1. Two calls of `spectacleDose(camp, combat, 'soma')` in the same turn without advance produce a count 0 → 1 → 2 → 3, the third accepted then a fourth refused with `ok: false`, message naming the cap, stock and habit unchanged by the refusal.
  2. The seed no longer repeats on the same turn: with fixed campaign/combat inputs, call 1 and call 2 of the same substance compute different rolls (assert the exported pure roll helper, not RNG luck).
  3. Dose 1 applies the full `doseCombatEffect` deltas, dose 2 applies half the positive stat gain and the full overdose penalty; the existing HP clamp holds; `baseEffect.addiction` is charged in full on each accepted dose.
  4. Overdose still falls only through `handledDeaths` and the live book settles as before; no other intervention's once-per-bout guard moves.
  5. Deterministic for the same campaign + combat + counts; `npm test` and `npm run lint` pass; a save/combat fixture with no count field behaves as count 0.
- **Suggested shape (implementer may adjust).** `SPECTACLE_DOSE_CAP = 3`; risk adder `+8` per prior dose of the same compound this bout; stat-gain multipliers `1`, `0.5`, `0.25` for doses 1–3 while the overdose penalty is never scaled; the habit charge stays `baseEffect.addiction`. Cap the count field at the cap in the sanitiser so a corrupt save cannot exceed 3. Diff is logic and a runtime field — no art, no new asset; expect well under a day for a seat that knows `arenaShow.ts`.
- **Out of scope.** The supply predicate / withdrawal (CHEM-12, runner-up); pet dosing (CHEM-13); `PLAYER_DOSE_HIGH_ENERGY` rebalance or sand high (CHEM-14); the Chemist office; any new art, animation or wireframe change.
- **Runner-up — W2-CHEM-SUPPLY-91.** Make withdrawal bite where the High is promised: treat the household's own stock of the habituated compound as supply and pass the same post-update supply to sovereign and household (fixes CHEM-12 and CHEM-15). Files: `viceEngine.ts:217–258` (new supply predicate), `viceEngine.test.ts:436–479` (the supply test encodes the old `dealers`-only rule), `docs/gameplay-complete-guide.md` if touched. Acceptance: habit 40, dealers 0, stock 0 → withdrawal +3 and an energy cost; same with stock of that compound ≥ 1 → no withdrawal; a benevolent seed (dealers 0) no longer gives a free high forever. Cheaper than CHEM-11 but it is a rule change, not a new risk choice.

## Confidence

- **Verified by probe at HEAD `3817920`:** CHEM-11 (P3), CHEM-12 (P2, P5), CHEM-13 (P4), CHEM-14 (P2, P3), and the positive hold of the Chemist preview/apply path (P1). Exact numbers are quoted in the tables above; each probe imported the real exported engine function via `./node_modules/.bin/tsx -e` and wrote nothing.
- **Verified by source only:** the UI button enabled state (read, not clicked), the `stepVice` caller at `strategyEngine.ts:4597`, `reconcileAsceticVow` at `:4635`, the `dealers` update in `imperatorTemperament.ts`.
- **Unverified / not run:** no `npm test`, lint, build, E2E, browser or Blender; the "~79% pragmatic" share is arithmetic from the seed formula, not a sampled count; whether a dust overdose can take a house fighter to 0 HP in the "nonlethal" Trial of the Thumb and how that death settles was not traced; `docs/arena-breeding-gambling.md` was searched and quoted, not re-read whole.
- **Same-tree risk:** other seats are writing in parallel (`M .agents/skills/lex-gamedev-team/SKILL.md`, `scripts/gamedev-wave.mjs`, `src/game/gamedevWaveGate.test.ts` in `git status` at 00:00Z); none of those bytes are read by this seat's probes. If HEAD moves, re-run the five recipes above before trusting a line number.
- **What would raise confidence:** turn recipe 1 and 2 into tests before approving the Wave-2 work; sample 1,000 seeds of the `imperatorTemperament.ts` formula to replace the arithmetic "~79% pragmatic" with a measured share; read `Prisoner.drugAddiction` in `fighterAddiction` to settle the captive-ratchet note.
- **Not re-litigated:** the Chemist protocols are tinctures, separate from the vice compounds (docs/office-practica.md §III) — Wave 87's "three compounds" note was about the vice office's cross-link, not this card.

Only file written is this report. No app/tests/git changes.
