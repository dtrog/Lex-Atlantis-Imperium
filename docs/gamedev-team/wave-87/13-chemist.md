# Wave 87 — Chemist Review

**Seat 13 of 18 · Wave 87 · review-only.** One question: *Are substances, dosing, poison, addiction, side effects and the Chemist office faithful, legible and fun as gameplay?* Scope is chemist / substances / dosing / addiction only — crime-economy prices (seat 12), general psychiatry (seat 18) and the Eugenicist's heredity (seat 04) belong to other seats.

## Verdict

**PARTIAL (C) — a legible household-vice loop and a real Chemist verb; the Chemist's own draughts still never enter the dependence ledger.**

The Wave 22 player habit in [HouseholdHubPanel.tsx:621-660](../../../src/components/HouseholdHubPanel.tsx#L621-L660) is real and legible: `Your habit N/100`, withdrawal with its Aether-grid cost, three Take buttons, `Treat Your Own Addiction (150 DA)`, and after any action the [RiteOfConsequence.tsx:102-108](../../../src/components/RiteOfConsequence.tsx#L102-L108) ledger prints `Your dependence` / `Your withdrawal`. That is the clarity this seat asks for.

Three P1 breaks remain at the centre of the question:

1. **The Chemist office never charges the dependence ledger.** Its slave and prisoner branches write stats, health, psych state and `chemistDoses`, but not `drugAddiction` (probe: 2× Fury → might 5→7, health 80→74, `drugAddiction` undefined). Every other dose path in the game does charge it.
2. **The sovereign's house-show dose never writes `playerAddiction`.** A soma on the house card gives the hero +3 attack and leaves `viceState.playerAddiction` at 0 — while the same sovereign pays `Your dependence +8` for the same soma at home.
3. **The Chemist preview is substance-blind and quality-blind.** Fury, Serenity and Clarity all preview the same stat/health arithmetic, with no compound, price, quality or addiction line; the hub charges 18 / 35 / 70 DA and different quality for what the office treats as one thing.

The "faithful, legible and fun" test therefore fails in the same place it failed in Wave 19: the content (three compounds, quality, dependence, rehab, lab workers, Cursus overdoses) is strong, but the office that owns the fantasy is wired around the ledger. Fixing CHEM-01/02/03 next wave is a shared-helper write plus preview copy, not a redesign; after that this seat can plausibly be re-opened at PASS.

## Evidence inspected

- **Docs:** `CLAUDE.md`; `docs/gamedev-team/README.md`; `docs/gamedev-team/LEARNINGS.md` (last ~80 lines); `docs/gamedev-team/REPORT_TEMPLATE.md`; `docs/office-practica.md` (all Chemist sections); `docs/family-relationships.md:195-215`; `docs/arena-breeding-gambling.md`; `docs/civic-life-and-quarter.md:350-380`; `docs/gamedev-team/wave-19/13-chemist.md`; `docs/gamedev-team/wave-87/15-propagandist.md` (format only).
- **Engines:** `src/game/viceEngine.ts:1-704` (full); `src/game/officePractices.ts:1-140,240-300,520-720,760-960,1000-1140`; `src/game/spectacleInterventions.ts:1-330`; `src/game/raceEngine.ts:1210-1345,1950-1975`; `src/game/familyLifeEngine.ts:120-200`; `src/game/combatEngine.ts:620-650`; `src/game/imperatorTemperament.ts:50-75`; `src/game/tavernEngine.ts:284-330`.
- **UI:** `src/components/HouseholdHubPanel.tsx:60-315,590-789`; `src/components/OfficePracticesPanel.tsx:70-189,455-629`; `src/components/RiteOfConsequence.tsx:42-124`; `src/components/CombatArena3D.tsx:4260-4280,6460-6500`.
- **Tests (names + targeted bodies):** `src/game/viceEngine.test.ts` (22 tests, incl. `playerAddiction` round-trips); `src/game/officePractices.test.ts` (12 tests; Chemist block :339-451, zero addiction assertions); `src/game/spectacleInterventions.test.ts` (33 tests; house-dose cases :546, :775); `src/game/raceEngine.test.ts` (dose cases :1318, :1468).
- **Greps:** `chemist|addiction|poison|dose|soma|substance|withdraw` over `src`; `playerAddiction` readers = saveSystem.ts, viceEngine.ts, types.ts, HouseholdHubPanel.tsx, RiteOfConsequence.tsx (+ 2 tests), with no gameplay read outside viceEngine; `drugAddiction|withdrawal` in officePractices.ts = 0; `chemistDoses` occurrences (no reset path); `alcoholism` readers.
- **Commands actually run (all read-only):** `pwd`, `git log --oneline -12`, the greps above, `wc -l`, and three `./node_modules/.bin/tsx -e` probes logged below. **Not run:** `npm test`, `npm run build`, `npm run lint`, any E2E or browser — review-only rules.

### Read-only probe log

```text
// 1. Chemist: performOfficePractice(camp,'chemist','fury','s1') twice
dose 1: ok · might 5→7 · health 80→74 · chemistDoses 1 · drugAddiction undefined
dose 2: ok · chemistDoses 2 · drugAddiction undefined
message: "…Feral — +15% attack (min +2), −10% max HP." (psychStateLabel)
// 2. House arena show: startArenaShow(createCombatEncounter(nation,'gladiator_games',camp))
arenaShow true · spectatorBout false · phase player · hero "Valerius Corvus" 110 hp
spectacleDose(camp, combat, 'soma') → ok true; "Valerius Corvus is dosed with soma. The crowd smells the fix."
playerAddiction 0 → 0 · hero attack 30 → 33 · spouse/heir addiction undefined
// 3. consumeSubstance(camp, substance, 'slave'|'player') with full supply
soma  (18 DA, q55): drugAddiction 14 · health 80→84 · workRate 40→43
nectar (35 DA, q65): drugAddiction 14 · health 80→84 · workRate 40→43
dust  (70 DA, q75): drugAddiction 14 · health 80→84 · workRate 40→43
targetId 'nonexistent-id' → ok, doses slaves[0]
player take: playerAddiction 0→8 · ethics 0→−2 · stock −1
```

## Findings

Severity: **P1** = breaks a core loop, a promised consequence, or a standard the other dose paths keep; **P2** = legibility/economy defect. IDs are this seat's own continuing list (CHEM-01…CHEM-07); the Wave-19 → 87 disposition is at the end of the section.

| ID | Sev | Evidence (`file:line` or exact copy) | Impact / repro | Recommended fix |
| :--- | :---: | :--- | :--- | :--- |
| CHEM-01 | P1 | [officePractices.ts:951-962](../../../src/game/officePractices.ts#L951-L962) returns `{ ...slave, stats, health, psychState, lastDraught, chemistDoses }` — no `drugAddiction`; `:1071-1085` prisoner branch sets only `psychState`; `grep -c "drugAddiction\|withdrawal" src/game/officePractices.ts` → `0`. Probe: 2× Fury → might 5→7, health 80→74, `chemistDoses` 2, `drugAddiction` undefined. | The one office whose verb is a compound is the only dose path that never charges the ledger everything else charges ([viceEngine.ts:424-477](../../../src/game/viceEngine.ts#L424-L477); [raceEngine.ts:1298-1305](../../../src/game/raceEngine.ts#L1298-L1305); lab workers [viceEngine.ts:225-241](../../../src/game/viceEngine.ts#L225-L241)). A Chemist-dosed slave walks away chemically improved at 0 habit; the two-dose cap limits stats but the `capped` branch still shifts arena condition every visit. | Add one exported `applyDoseDependence(...)` in `viceEngine.ts`, call it from both Chemist branches with the same 10–14 band; print `Addiction +N` in `chemistOutcomeCopy` and the office subject detail; add Chemist-addiction tests. |
| CHEM-02 | P1 | [spectacleInterventions.ts:137-140](../../../src/game/spectacleInterventions.ts#L137-L140) builds `fighter = { kind: 'player', id: unit.id, name: unit.name }`, comment at `:123-125` says "does not touch any household ledger"; `fighterAddiction` `:77-83` returns `0` for `'player'`; no `playerAddiction` write exists in `spectacleDose` (grep: only :77, :176 reads). Probe: house-show soma → attack 30→33, `playerAddiction` 0→0. | The same sovereign who pays `Your dependence +8` for a soma at home ([viceEngine.ts:430](../../../src/game/viceEngine.ts#L430)) is dosed for free on the house card: +3 attack, no habit, no withdrawal. The house card is the marquee 3D arena show, so this is the most visible dose in the game. | Add `doseCombatEffect(substance).addiction` to `viceState.playerAddiction` for `kind === 'player'` (non-alcohol rule as household), reset withdrawal, make `fighterAddiction` read `playerAddiction` for `'player'`; test. |
| CHEM-03 | P1 | [officePractices.ts:816-843](../../../src/game/officePractices.ts#L816-L843) `previewChemistOutcome(slave, protocolId)` ignores `lastDraught`/quality and applies the same stat/health arithmetic to fury/serenity/clarity; [OfficePracticesPanel.tsx:136-150](../../../src/components/OfficePracticesPanel.tsx#L136-L150) copy has no substance name, price, quality or addiction line. Probe: soma/nectar/dust all yield `drugAddiction 14, health 80→84, workRate 40→43`. | Docs promise "three controlled compounds" (18/35/70 DA, q55/65/75); the Chemist preview offers three protocol names and one stat sheet. The player cannot tell what is being given or why Dust costs 70 — the one place compound choice could be a decision has zero choice. | Give `chemistOutcomeCopy` the substance from `lastDraught` and the subject's quality; differentiate at least the addiction/health tails by compound. No new content. |
| CHEM-04 | P2 | [HouseholdHubPanel.tsx:144](../../../src/components/HouseholdHubPanel.tsx#L144) `householdMember` always `heirs[0]`/`slaves[0]`; `:224-262` `requestDose(id,target)` passes no `targetId`; `:304-310` Dose button per row but no picker; [viceEngine.ts:409](../../../src/game/viceEngine.ts#L409) `?? next.slaves[0]` (and `:405` heir). Probe: `consumeSubstance(camp,'soma','slave','nonexistent-id')` → ok, doses `slaves[0]`. | With two slaves/heirs the player cannot dose the one picked, and an unknown id silently doses the first. | Pass the row's id as `targetId`; drop the `?? [0]` fallbacks (return `ok:false, 'No slave to dose.'`); test a second household member. |
| CHEM-05 | P2 | [viceEngine.ts:50-54](../../../src/game/viceEngine.ts#L50-L54) `playerWithdrawalEnergyCost` max 1–5; `:189-197` withdrawal moves on `dealers > 0` only, and dealers change only via temperament (`:125`); the only `playerAddiction` consumers are display lines and this cost. | Taking is a pure cost (−2 ethics, −1 stock, +8 habit) with no upside; its only bite (Aether energy) is off while any dealer exists, which the player's own choices cannot set. "Take Soma" is therefore a no-reason button. | Either give the habit a small, documented upside, or make supplier stock the predicate (`totalViceStock(vice) > 0`) and let the player buy supply; add tests for both branches. |
| CHEM-06 | P2 | [raceEngine.ts:1226-1236](../../../src/game/raceEngine.ts#L1226-L1236) exports `cursusOverdoseRisk(substance, nextDose, withdrawal)` (used by the preview) while `doseRacer` re-inlines the identical base/15/wd*0.1 formula at `:1250-1254`. | Preview and engine risk can drift with the next tune; the helper promised one source of truth. | Call `cursusOverdoseRisk(substance, doses, target.withdrawal ?? 0)` inside `doseRacer`; test preview == applied risk at 2+ doses. |
| CHEM-07 | P2 | [raceEngine.ts:1298-1305](../../../src/game/raceEngine.ts#L1298-L1305): spouse and heir add `alcoholism +8` for `substance === 'alcohol'`; the slave branch sets only `drugAddiction: … effect.addiction` (0 for alcohol) and health −2 — alcohol is inert on a slave. `treatAlcoholism` accepts `'slave'` ([tavernEngine.ts:284-330](../../../src/game/tavernEngine.ts#L284-L330)) but no slave button exists (`HouseholdHubPanel.tsx:600-610`: spouse and heir only). | House lore says slaves are plied with drink; Cursus alcohol does nothing to the slave and no UI path lets the player treat a slave's alcoholism. | Add the `alcoholism +8` term and a slave treatment button; reuse `treatAlcoholism('slave', id)`. |

### What is already strong (keep — do not regress)

- **Preview equals apply for the Chemist.** `previewChemistOutcome` (`officePractices.ts:816-843`) is the function both `officePracticeView` and `performOfficePractice` use, including the two-dose cap and `capped` copy; `OfficePracticesPanel.tsx:136-150,488-501` renders it. No drift found there.
- **Household dose preview comes from the engine diff**, not a hand-written sentence: `HouseholdHubPanel.tsx:224-262` runs the engine on a clone, prints the ledger, confirms, then re-runs; a failed take never fires the ceremony.
- **Every other household dose path charges dependence:** `viceEngine.ts:424-477` (+8 player / +10 spouse / +12 heir / +14 slave, health, withdrawal reset) and `raceEngine.ts:1298-1305` (+`effect.addiction`, +8 alcoholism for spouse/heir).
- **The four Cursus compounds actually differ** (`raceEngine.ts:1215-1220`): alcohol speed +8 / stamina −12; soma +12/8, ethics −3, addiction 10; nectar 6/4, ethics −2, 8; dust 16/−18, ethics −4, 14 — and an overdosed racer gets its own message rather than the normal one (`raceEngine.ts:1258-1270`).
- **Lab-worker dependence exists:** +3 `drugAddiction` per cycle (`viceEngine.ts:225-241`), −2 health, `lab.sabotaged` returns before workers are dosed (`:151`). `treatDrugAddiction` covers player/spouse/heir/slave; withdrawal clears on take (`viceEngine.ts:432,441`). `playerWithdrawalEnergyCost` is the single documented energy price.
- **Wave-19 fixes that held:** Cursus collapse now calls `removeRacerEntity` for hazard deaths (`raceEngine.ts:1963-1972`, helper `:955-982`); sabotage names the real living opponent (`CombatArena3D.tsx:4274-4282`); the house-card hero carries the campaign profile name (`combatEngine.ts:636-637`).
- **Docs are honest about the limit** (`docs/family-relationships.md:203`): addiction "does **not** erode loyalty or labor output in the current build" — do not add hidden consequences without changing that line.

### Wave 19 → Wave 87 disposition

| Wave 19 ID | Now |
| :--- | :--- |
| CHEM-01 Chemist dose skips dependence | **Open** → CHEM-01 |
| CHEM-02 Cursus collapse deletes household member | **Fixed** — `raceEngine.ts:1963-1972` |
| CHEM-03 `playerAddiction` write-only | **Half-fixed** — buttons/display/rehab exist; no upside; still dealer-gated → CHEM-05 |
| CHEM-04 Chemist is substance-blind | **Open** → CHEM-03 |
| CHEM-05 no target picker | **Open** → CHEM-04 |
| CHEM-06 supply predicate is `dealers > 0` | **Open** — `viceEngine.ts:189,197` → CHEM-05 |
| CHEM-07 sabotaged lab doses workers | **Fixed** — `viceEngine.ts:151` |
| CHEM-09 alcohol asymmetry | **Open** → CHEM-07 |
| CHEM-10 risk formula duplicated | **Open** → CHEM-06 |

### Design guardrails for the Wave-2 implementer

- Reuse the numbers the Cursus already uses (`raceEngine.ts:1215-1220`) — do not invent a second addiction table.
- Reuse `playerWithdrawalEnergyCost` (`viceEngine.ts:50-54`); never add a parallel energy price.
- Do not break the two-dose cap: `chemistOutcomeCopy` expects `capped` from `previewChemistOutcome`.
- Keep legacy saves safe: every `drugAddiction`/`withdrawal`/`playerAddiction` read must use `?? 0`.

### Player path today — where this seat's question gets answered

1. **Hub → Vice & Labs.** `Your habit N/100` and the withdrawal line exist (`HouseholdHubPanel.tsx:621-630`); Take Soma / Take Nectar / Take Dust buttons sit beside them (`:297-301`).
2. **Take.** `requestDose(...)` runs `consumeSubstance` on a clone, shows the Rite ledger, confirms, re-runs (`:224-262`). `RiteOfConsequence.tsx:102-108` prints `Your dependence +8`, stock and ethics.
3. **Withdraw.** On a dealer-less cycle `withdrawal +3` and the Aether grid loses `max(1, round(addiction / 20))` energy (`viceEngine.ts:186-197`, `:50-54`); with a dealer it drifts −1 and costs nothing.
4. **Rehab.** `Treat Your Own Addiction (150 DA)` (`HouseholdHubPanel.tsx:645-653`) clears habit and withdrawal (`viceEngine.ts:640-650`).
5. **Chemist → subject.** The office panel lists `Dose N/2` from `chemistDoses` (`officePractices.ts:552`); protocols are Fury, Serenity, Clarity.
6. **Chemist → preview → confirm.** Preview equals apply (`officePractices.ts:816-843`); confirm sets stats/health/`lastDraught`/`chemistDoses` — no dependence field changes (probe).
7. **Cursus → dose racer.** Four compounds with distinct effects and an overdose chance (`raceEngine.ts:1215-1236`, `:1248-1254`); household dependence is written at `:1298-1305`.
8. **House card → Dose.** `spectacleDose` on the house hero changes his stats (soma attack 30→33) but nobody's dependence changes (probe; CHEM-02).
9. **Lab.** Assign a worker: each cycle +3 `drugAddiction`, −2 health (`viceEngine.ts:225-241`); sabotage stops the dose (`:151`).
10. **Only two writers.** `consumeSubstance` (hub) and `doseRacer` (Cursus) write household dependence; the Chemist's action and the house card do not.

### Substance facts checked against source

| Compound | Base price (`viceEngine.ts:22-26`) | Initial quality (`:64`) | Cursus line (`raceEngine.ts:1215-1220`) | House card (`spectacleInterventions.ts:66-78`) |
| :--- | :---: | :---: | :--- | :--- |
| Soma | 18 DA | 55 | speed +12, stamina +8, ethics −3, addiction 10 | attack +3, maxHP +4, ethics −3, addiction 10 |
| Nectar | 35 DA | 65 | speed +6, stamina +4, ethics −2, addiction 8 | attack +2, maxHP +2, ethics −2, addiction 8 |
| Dust | 70 DA | 75 | speed +16, stamina −18, ethics −4, addiction 14 | attack +5, maxHP −6, ethics −4, addiction 14 |
| Alcohol | (tavern 25 DA) | — | speed +8, stamina −12, ethics −1, addiction 0 | attack +1, maxHP −2, ethics −1, addiction 0 |

The numbers say three real, different compounds exist. CHEM-01 and CHEM-03 are therefore not a content problem: the office simply never reads them.

### Score card for this seat

| Subsystem | Grade | One-line basis |
| :--- | :---: | :--- |
| Compound differentiation (Cursus / arena) | A− | Four distinct stat lines (`raceEngine.ts:1215-1220`, `spectacleInterventions.ts:66-78`). |
| Chemist office verb | C | Real preview→apply and two-dose cap, but no substance, quality or dependence (CHEM-01, CHEM-03). |
| Household dosing legibility | B | Engine-diff Rite ledger plus habit and withdrawal lines; target picker missing (CHEM-04, CHEM-05). |
| Dependence ledger | D | Two of the four screen-facing dose paths bypass it (CHEM-01, CHEM-02). |
| Addiction consequences | C− | Health on lab workers and Cursus risk; no loyalty/labour effect, no player upside (CHEM-05). |
| Rehab & treatment | B | 150 DA cure of player/spouse/heir/slave, 100 DA alcohol cure — no slave alcohol button (CHEM-07). |
| Poison / sabotage | B+ | `spectacleSabotage` and Cursus sabotage carry costs, effects, named targets and ethics. |
| Fun of the Chemist loop | C | One undifferentiated stat card per subject; the substance is not a decision. |

### What would make this seat PASS

- Every dose a player can reach writes dependence once, through one shared helper (closes CHEM-01, CHEM-02).
- The Chemist preview names the compound, its quality and its dependence delta (closes CHEM-03).
- `consumeSubstance` targets the row the player picked and rejects unknown ids (closes CHEM-04).
- The player's habit has either a small positive or a player-controlled supplier (closes CHEM-05).
- One risk formula, one alcohol rule, one treatment list (closes CHEM-06, CHEM-07).

### Boundaries for the synthesizer

- Not this seat's: substance prices and the crime economy's spread (seat 12), `psychState` labels and psychiatry (seat 18), `geneticTier`/heredity (seat 04).
- `psychState` outcomes are only referenced insofar as the Chemist sets them (`psychStateLabel` copy, not the psychiatry loop).
- No cross-seat finding is claimed; the price lines above are quoted only to show the office ignores them.

## Wave-2 task

**W2-CHEM-LEDGER-88 — one dependence write for the Chemist's draught and the sovereign's house-show dose.**

- **Goal.** Export one helper from `viceEngine.ts` and call it in both Chemist branches (`officePractices.ts:951-962` slave, `:1071-1085` prisoner) so a Chemist draught adds the same 10–14-band `drugAddiction` the Cursus dose charges; show that number in `chemistOutcomeCopy` and the office subject detail. Then make `spectacleDose` for the synthetic `player` fighter (`spectacleInterventions.ts:137-140`) write `viceState.playerAddiction` and have `fighterAddiction` read it, so the sovereign's own dose is no longer free.
- **Files.** `src/game/viceEngine.ts`, `src/game/officePractices.ts`, `src/game/spectacleInterventions.ts`, `src/components/OfficePracticesPanel.tsx`, `src/game/officePractices.test.ts`, `src/game/viceEngine.test.ts`, `src/game/spectacleInterventions.test.ts`; docs line in `docs/office-practica.md` if the numbers change.
- **Acceptance.**
  1. `./node_modules/.bin/tsx --test src/game/officePractices.test.ts src/game/viceEngine.test.ts src/game/spectacleInterventions.test.ts` — all pass.
  2. New office test: after one `performOfficePractice(base,'chemist','fury','s1')`, `slave.drugAddiction` equals the shared constant (> 0) and `withdrawal` is unchanged; the returned message/copy includes the dependence delta; the 2nd dose keeps the cap copy and still charges dependence; an undefined field starts at 0.
  3. New house-show test: after `startArenaShow(...)` and `spectacleDose(c, combat, 'soma')`, `c.viceState.playerAddiction` rises by `doseCombatEffect('soma').addiction` (10); a habit-0 vs habit-100 seed at the boundary changes the deterministic overdose result via `fighterAddiction`; spectator-bout household doses unchanged.
  4. `grep -c "drugAddiction" src/game/officePractices.ts` > 0; no new randomness, the `cycle*733 + hash*31` seed convention stays.
  5. `npm run lint` — runner must run it before merge (not run by this seat).
- **Out of scope.** CHEM-03 substance/quality differentiation, CHEM-04 target picker, CHEM-05 player upside/supply, CHEM-06 risk dedupe, CHEM-07 Cursus alcohol asymmetry, any new compound, art, or change to the `chemistDoses` cap.
- **Runner-up.** **W2-CHEM-TARGET-87 — dose the slave or heir you picked.** `HouseholdHubPanel.tsx:144,224-262,304-310` never passes a `targetId`, and `viceEngine.ts:405,409` falls back to `[0]`; an unknown id succeeds and doses `slaves[0]` (probe). Add a target select, pass the row id into `consumeSubstance`, make an unknown id return `ok:false`. Files: `HouseholdHubPanel.tsx`, `viceEngine.ts`, `viceEngine.test.ts`.

## Confidence

**High** for CHEM-01, CHEM-02, CHEM-03, CHEM-04 — each is source-read and reproduced by a read-only `tsx -e` probe in the log above. **Medium** for CHEM-05 and the "fun" judgement (a design call, not a failing test) and for CHEM-06/07 (source-only reads, no probe).

- **Unverified:** whether `npm test`, `npm run build`, `npm run lint` or E2E pass today (not run — review-only rules); the Wave 22 `2,254 pass / 0 fail` baseline is a doc claim, not re-measured; whether all four suites named in the Wave-2 acceptance are green right now; whether in-flight edits by other seats change these line numbers after this report (the tree is shared and was being edited while I read); the in-browser rendering / screenshot state of the hub and office panel (no browser run); how often `imperatorWickedness` actually falls to the dealer-less band in live play, i.e. how reachable the energy penalty is; whether `spectacleDose`'s player case is an intentional design exemption (the source comment says so, but no doc states it).
- **Scope assurance:** read-only seat. No app, tests, screenshots or git tree changed; no npm/build/E2E run; no findings outside chemist / substances / dosing / addiction belong to this report.

---
Only file written is this report. No app/tests/git changes.
