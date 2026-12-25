# Wave 115 — Chemist: The Substance Layer Behind the Shadow Blueprint

Seat: Chemist (review only), Wave 115 "The Shadow Blueprint". Question: is the substance layer
(multi-lab production, doses, overdose, the market) faithful to the doctrine and economically sane
— what is missing and what should be built next?

## Verdict

**FAIL for the Chemist's doctrine lane; conditional pass for the vice engine.** Grade: **D+**.

The vice economy is a well-built, deterministic engine with 33 passing cases — and the player-facing
substance loop it powers is a one-way ratchet: a Dust laboratory with one slave returns its 600 DA
build cost in about 4 cycles, and dosing your own household is a net buff. On top of that, the
doctrine's whole "Vice as a weapon and a tool" lane is engine code nobody can reach.

- **Works:** `viceEngine.ts` — three substances, unlimited labs, three labour classes, pure,
  deterministic reducers, heat/regulator/treatment, a correct "first high of the cycle only" guard. The
  `JUNGEN_DOSE_TABLE` matches the doctrine numbers exactly, and the cost formula is the doctrine's.
- **Broken:** the Chemist's dosing tray does not exist in any component; `doseJungeVice` has no
  production caller. The dose it would sell is booked as darkness **immediately**, not "for the next
  rite", and nothing ever reads the dose ledger or sets `consumedCycle`.
- **Unbalanced:** household dosing has no overdose, no dose cap and no health cost (the slave
  branch is +4 health, +3 workRate); the market has no demand depth and no price recovery, so the
  Dust lab dominates Soma 3.9× at the floor. Measured below.
- **Overlap to merge, not duplicate:** `08-programmer.md` F5 already flags the immediate dose;
  `01-redteam-and-testing.md` and `02-gameplay-and-onboarding.md` already record the zero-caller
  tray. This seat adds the measured consequences and the money.

## Evidence inspected

- `doctrine/atlantis-jungen.md:217-239` (Vice as a weapon and a tool; dose table :224-228; no fourth
  substance and cost :230-233; converse deployment :235-239), `:292` (mid-fight dose), `:310-313`
  (darkness raises torture yield), `:325` (dose before interrogation).
- `src/game/jungenOperations.ts:1-191` (table :52-56, gate :96-106, cost :111, ledger :125-133,
  immediate darkness :169, message :172-180). `src/game/jungenOperations.test.ts:96-325` (12 cases).
- `src/game/viceEngine.ts:1-799` — meta and price band :23-39, high-once guard :479-514, spouse
  :516-530, heir :532-545, slave :547-556, withdrawal drift :216-246, dealer gate :329, price moves
  :384-388, lab production :190-215, build :560-611, step tail :295-302.
- `src/game/types.ts:584-600` (JungenViceDose, `consumedCycle?`), `src/game/saveSystem.ts:1533-1570`
  (normalizer), `src/game/jungenEngine.ts:158,243-259,347-416`, `src/game/jungeTargetOps.ts:185-217,341-450`.
- `src/App.tsx:289,3783-3800`; `src/components/JungenOperationsPanel.tsx:1-303`;
  `src/components/HouseholdHubPanel.tsx:129-166,310-384,750-914`; `src/game/nocturneStory.ts:193-194`.
- `src/game/officePractices.ts:195-203,274-299,753-757,874-905,1015-1025`; `src/game/civicRolesEngine.ts:62-66,376`;
  `src/game/financeEngine.ts:171,191-201`; `src/game/aetherCycle.ts:35`; `src/game/progressionGuide.ts:305-325`.
- `src/game/raceEngine.ts:1215-1259`; `src/game/spectacleInterventions.ts:116-202` (the only overdose code).
- `src/game/imperatorTemperament.ts:26-31,40-65`; `src/game/viceEngine.test.ts:1-120` (fixture copied).
- Commands run and actual results:
  - `grep -rn doseJungeVice` over `src/` (excluding docs and node_modules): only `jungenOperations.test.ts`.
    `grep -c -i "vice|dose|substance" src/components/JungenOperationsPanel.tsx` → 0 of 303 lines.
    `grep -i junge src/components/HouseholdHubPanel.tsx` → 0. `src/App.tsx:289` imports only
    `enrollInJungen, treatJungeDarkness`.
  - `grep -rn viceDoses src/`: writers `jungenOperations.ts:161`, seed `jungenEngine.ts:158`,
    normalizer `saveSystem.ts:1533,1570`, type `types.ts:625`; zero rite readers.
  - `./node_modules/.bin/tsx --test src/game/viceEngine.test.ts` → 33 cases pass (1 file);
    `src/game/jungenOperations.test.ts` → 12 cases pass; `src/game/jungeFairGame.test.ts` → 14 pass.
  - Executed probes (`/tmp/w115-chemist-probe.ts`, `/tmp/w115-chemist-probe2.ts`, not committed):
    fixture is `createInitialCampaign` (magnate/logician/eclipse, ruthless_machiavellian +
    shadow_fingered), then `vetting.completed=true, duelWon=true`, `currentOfficeId='chemist'`,
    dinarii 5000, promethium/aetherCores 30, one slave (Dren: health 90, workRate 40),
    `viceState = initialViceState`. Built one lab (600 DA → 4400), assigned Dren, then cycles 2–31:
    `stepVice` and sell 5 units/cycle.
  - **Measured market, 30 cycles, 5 units/cycle, 1 slave:** Soma 150 units → 1232 DA (39 DA/cycle
    at the terminal rate, floor price 10.8); Nectar → 2513 DA (76/cycle, floor 21); Dust → 5477 DA
    (151/cycle, floor 42). Capex payback at the terminal rate: Soma ~15.4 cycles, Nectar ~7.9,
    Dust ~4.0. All three end at heat 73, quality 85, slave health 30, addiction 90.
  - **Measured household dosing (same fixture, no lab), 3 Dust on the player in one cycle:** all ok;
    habit 8 → 16 → 24; ethicalScore −56 → −58 → −60; Aether 74 after the first (+14), unchanged by
    doses 2 and 3. Then 2 Dust on Dren: health 90 → 94 → 98, workRate 40 → 43 → 46, addiction
    14 → 28.
  - **Measured Junge dose:** heir_j at darkness 80, `doseJungeVice(…,'dust')` → ok, message
    "darkness 80 → 88, psyche 100 → 92, 280 DA", ledger entry
    `{"substance":"dust","mission":"torture","bonus":8,"cycle":5,"psycheDelta":-8}` (no
    `consumedCycle`). `checkJungenShadowSeizure` then fired: darkness 88 → 60, operation
    `seizure:Aurelia-VII`.
  - Read-only: no app, test, or git file was modified; the probes live in `/tmp`.

## Doctrine → code ledger

| Doctrine | Code | State |
| :--- | :--- | :--- |
| Chemist's dosing tray, pay the substance cost (:219-222) | `doseJungeVice` | Engine only, no UI caller |
| Temporary bonus to the **next** matching rite, 1 mission (:224-228) | `jungenOperations.ts:169` | Broken: instant, unconditional, never consumed |
| Cost = substance price × Junge darkness / 20 (:232-233) | `jungenOperations.ts:111` | Matches the formula |
| Three vices only, no fourth, splicing takes no dose (:230) | `JUNGEN_DOSE_TABLE` :52-56 | Matches |
| Converse: Junge deploys a vice on a target (:235-239) | none | Absent |
| Dose the Junge mid-fight for a 1-turn spike (:292) | none | Absent |
| Dosing before a torture / interrogation session (:310-313, :325) | none | No session resolver exists |
| Household vice economy (not in this doctrine) | `viceEngine.ts` | Works, but economically inverted |

## What is strong (keep)

- **Doctrine numbers are exact.** `JUNGEN_DOSE_TABLE` (`jungenOperations.ts:52-56`) reproduces the
  table at `doctrine/atlantis-jungen.md:226-228` — Nectar +6 darkness / −4 psyche / +12 dependence,
  Soma +4 / −2, Dust +8 / −8 psyche / −10 ethical debt. The one-dose-per-Junge-per-cycle gate (:97),
  stock gate (:101-106), purse gate (:112-114) and bound clamps are all tested.
- **The vice engine is a clean reducer.** `stepVice` is idempotent per cycle via `lastStepCycle`,
  `viceEngine.ts:484-487` pays the Aether high only once per cycle, price is clamped to a legal
  band (:34-39), and the 33 cases in `viceEngine.test.ts` are green.
- **The multi-lab frame is right.** `buildDrugLab(campaign, produces)` supports three outputs,
  named labs (`Vivarium Annex N — <label>`), three labour classes, per-lab purity and per-cycle
  production (:189-215); `assignLabWorker` moves a worker between labs rather than cloning one.
- **The overdose pattern already exists elsewhere** — `raceEngine.ts:1223-1259` and
  `spectacleInterventions.ts:116-202` carry a deterministic overdose-risk table seeded by cycle.
  The household engine can reuse that design instead of inventing one.

## Findings

| ID | Sev | Evidence (`file:line` / measured) | Impact / repro | Recommended fix |
| :--- | :---: | :--- | :--- | :--- |
| CH-01 | P1 | No production caller of `doseJungeVice`: repo-wide grep hits only `src/game/jungenOperations.test.ts`; `src/App.tsx:289` imports only `enrollInJungen, treatJungeDarkness`; `src/components/JungenOperationsPanel.tsx` has 0 matches for vice/dose/substance in 303 lines; `HouseholdHubPanel.tsx` has no Junge reference. | The doctrine's only "vice as a weapon" verb (`doctrine/atlantis-jungen.md:219-233`) cannot be performed: no tray, no target selector, no `onDoseJunge` prop. All 12 passing dose tests are test-only. | Add a Dose row per substance to `JungenOperationsPanel.tsx` (`jungen-dose-<substance>-<heirId>`, disabled when no stock, already dosed, or refused), an `onDoseJunge` handler in `App.tsx`, and a component test. |
| CH-02 | P1 | `jungenOperations.ts:169` calls `addJungenDarkness(withDose, heirId, spec.darkness)` inside the dose. `consumedCycle` is written nowhere (type `types.ts:596`; normalizer `saveSystem.ts:1542-1543`; test `jungenOperations.test.ts:132` asserts it stays undefined). No rite reads `viceDoses`. Measured: darkness 80 → 88 on the dose call, then `checkJungenShadowSeizure` fired (88 → 60, `seizure:Aurelia-VII`). | The bonus is immediate and unconditional — it is not tied to Zersetzung, interrogation or torture. A 80-darkness Junge can be pushed over the 85 seizure ledge for 280 DA with no rite at all; `jungenOperations.test.ts:132-133` asserts both "pending" and "rises now", so a green suite hides it. | Keep the bonus pending on the ledger; apply it at the resolution of the matching rite (consume on the torture / Zersetzung verbs that exist today, and refuse Soma until an interrogation resolver exists); set `consumedCycle` there; change the contradictory assertion. |
| CH-03 | P1 | `consumeSubstance`: player branch `viceEngine.ts:479-514` (habit +8, ethics −2 every call; only the first dose of a cycle pays Aether :484-487), spouse :516-530 (grievance −4), heir :532-545 (affinity +2), slave :547-556 (health +4, workRate +3, ethics −3). Zero hits for overdose in `viceEngine.ts`; only `raceEngine.ts:1223-1259` and `spectacleInterventions.ts:116-202` have any. Withdrawal only rises when `dealers === 0` (:229-236) — the same condition that refuses every buy (:329) — and `imperatorWickedness` drifts toward a target no lower than −15 (`imperatorTemperament.ts:40-65`), so a dealer-bearing player never reaches benevolent dealers 0. | Vice is a free buff, not a trade. Measured: 3 Dust on the player in one cycle → habit 24, ethics −6, Aether only +14 once; 2 Dust on a slave → health 90 → 98, workRate 40 → 46, addiction 28. The withdrawal Aether cost at `viceEngine.ts:236` is unreachable in normal play. | Add per-target per-cycle dose counters plus a seeded overdose risk (reuse the spectacle bases: Dust 30 / Soma 18 / Nectar 12, +8 per prior dose, hash on cycle/target/substance), make repeat doses and slave dosing cost health/grievance, and set the withdrawal drift so a habit can actually bite without requiring zero dealers. |
| CH-04 | P1 | `viceEngine.ts:384-388` sells at the average of pre/post price × 0.72 with post = clamp(price − qty × 0.3) in the 0.6× base band (:34-39); `stepVice` never moves price. Measured 30-cycle, 5 units/cycle: Soma 1232 DA (39/cycle), Nectar 2513 DA (76/cycle), Dust 5477 DA (151/cycle); capex 600 DA → payback ~15.4 / ~7.9 / ~4.0 cycles. `buildDrugLab` has no cap on number of labs (:560-611); one slave per lab yields 5 units/cycle (`Math.max(1, Math.round(capacity / 8 + workers * 2))`, :201). | Dust-lab spam is strictly dominant: 3.9× the Soma rate for the same 600 DA and 2 Aether/cycle (`financeEngine.ts:171`). Demand is unbounded (any quantity in one call), the price stays at the floor forever (Soma hits it by cycle 7), and there is no saturation or mean reversion. | Add per-cycle demand (cap units sold as a function of price vs base), mean-revert price toward base × quality in `stepVice`, and price the floor so the three labs pay back in one 6–12 cycle band. |
| CH-05 | P2 | `quality` is written in `viceEngine.ts:103-105,210` and read only for display: `HouseholdHubPanel.tsx:317` (`q{item.quality}`) and `nocturneStory.ts:193-194`. `sellSubstance` (:388) ignores it; the dose and overdose tables never use it. Measured: lab purity 55 → 85 over 30 cycles; slave health 90 → 30. | The quality / purity column is a number with no consequence: no reason to run a cleaner lab, care about worker count, or value one substance's quality over another. | Fold quality into the effective street price (e.g. base × 0.75–1.0 by quality) and into overdose risk or dose potency, so purity buys something. |
| CH-06 | P2 | `lab.sabotaged` is read at `viceEngine.ts:190` but never set for a drug lab (only `powerPlants` are sabotaged, `infrastructureThreats.ts:49`); `level: 1, capacity: 20` set once (:594-595) and never changed; no upgrade API; the only recurring cost is `AETHER_UPKEEP_PER_DRUG_LAB = 2` (`financeEngine.ts:171`, charged via `aetherCycle.ts:35`) — no dinarii upkeep. Measured heat 73 after 30 cycles (trigger: `viceEngine.ts:295-302`, suspicion +3, heat −12). | Labs are build-once-forever with no growth and no risk besides heat; two fields and an upkeep line exist with no corresponding loop. | Either implement lab sabotage/upgrades or delete the dead fields; surface the 2 Aether/cycle line in the lab card. |
| CH-07 | P2 | Three unlinked Chemist systems: `officePractices.ts:195-203` Chemist / Magister Chemiae (0 DA, 15 energy, three draughts :274-299, cap two per subject at :880-904) consumes no `viceState` stock; the civic role `chemist` (Nocturne Distiller, `civicRolesEngine.ts:62-66`) only gives +5 energy/cycle and a −8 heat service (:376); the vice lab requires `currentOfficeId === 'chemist' || 'imperator'` (`viceEngine.ts:576-580`) but the office practice never needs a lab. | Being the Chemist never couples to Soma/Nectar/Dust: draughts draw no stock, labs supply no draughts, the civic service touches no stock. A player can run a vice empire or a Chemist practice with zero overlap. | Make office draughts draw from the same substance stock (or a lab-linked reagent), let lab purity raise draught potency, and give the civic service a stock-linked option. |
| CH-08 | P2 | Dose cost is `Math.max(0, Math.round((price * darknessBefore) / 20))` on the **current street** price (`jungenOperations.ts:111`); `sellSubstance` can push Dust to its 42 floor from 70 (probe: floor reached in 30 cycles of 5-unit sales; first probe: Soma floor by cycle 7). | Flooding the market discounts the Junge dose by 40% (Dust at darkness 80: 280 DA at base → 168 DA at the floor); at darkness 2 Soma costs ~2 DA. The formula is doctrine, the input price is not. | Price the dose from the base price (or a fixed per-substance reagent cost) so market manipulation does not discount the tray. |
| CH-09 | P2 | Zero references to vice/dose/substance in `src/game/jungeTargetOps.ts` or `src/game/jungenMissionBoard.ts` (grep). No −15 psyche roll, no −30% resistance, no halved DA cost, no half dependence. | Doctrine (:235-239) "a Junge can deploy a vice against a target", the mid-fight dose (:292) and the pre-session dose (:325) remain text only. | After CH-02, a `jungeDeployVice(campaign, heirId, rite, target)` charging half the dose cost and adding half the dependence, reusing the same ledger. |
| CH-10 | P2 | The dose gate is per-cycle, not per-rite: `jungenOperations.ts:96-99` refuses a second dose in the same cycle (test :145-161); the ledger entry is never cleared or pruned. Doctrine has no cycle cap — only duration "1 mission" (:224-228). | Because the bonus is instant (CH-02), "one per cycle" is the only limit; entries accumulate forever. Once CH-02 is fixed, a cycle gate would double-gate the tray. | Replace the per-cycle refusal with "one pending dose per Junge": refuse while `consumedCycle` is unset, allow a new dose after the matching rite has spent it. |

Severity: P0 crash/data loss/exploit · P1 breaks the primary loop · P2 real but recoverable or
a11y/test-truth. CH-01 and CH-02 are "doctrine promised, code does something else"; CH-03 and
CH-04 are the economy verdict.

## Wave-2 task

### W2-CHEM-115-01 — Make the substance market a market: demand depth, price recovery, quality that prices

- **Goal:** A single slave's Dust lab stops being a one-button money printer. Selling into the
  street meets finite per-cycle demand, prices mean-revert toward a quality-adjusted base when no
  one is selling, and lab purity moves the deal. No new UI, no Jungen files.
- **Files:** `src/game/viceEngine.ts`; `src/game/viceEngine.test.ts`; if a new per-cycle counter is
  persisted, `src/game/types.ts` and the `viceState` branch of `src/game/saveSystem.ts` only.
- **Acceptance (deterministic probe, same fixture as this report: 30 cycles, 5 units/cycle, 1 slave):**
  - terminal revenue/cycle for Soma, Nectar, Dust lands in the same 6–12 cycle payback band for the
    600 DA capex — today 39 / 76 / 151 DA per cycle (payback ~15.4 / ~7.9 / ~4.0). Concretely:
    Soma ≥ 50, Nectar ≥ 70, Dust ≤ 100 DA/cycle at the floor — i.e. every lab's 600 DA capex pays
    back in 6–12 cycles at its terminal rate (Dust ≤ 100 gives a payback of 6 cycles or more).
  - after sales stop for 3 cycles, street price recovers to ≥ 0.85 × base (today it never moves).
  - a purity-85 lab out-earns a purity-55 lab over the same sales schedule (quality enters price);
    call the rule out in one comment line above `sellSubstance`.
  - `npm run lint` exit 0; `./node_modules/.bin/tsx --test src/game/viceEngine.test.ts` green with
    at least 3 new cases (demand cap reached, price recovery, quality premium); no Jungen test or
    UI file touched.
- **Out of scope:** overdose and household dosing (W2-CHEM-115-02), the Jungen dosing tray, the
  Chemist office draughts, any UI change, save fields that are not strictly needed.
- **Runner-up / next:** W2-CHEM-115-02 — "Dosing is a trade": per-cycle dose counters and a seeded
  overdose risk in `consumeSubstance` (reuse the spectacle table), then wire `doseJungeVice` into a
  tray and defer its bonus until the matching rite (CH-01/CH-02/CH-03).

## Confidence

- **High — CH-01, CH-02, CH-05, CH-06, CH-09, CH-10.** Source-level facts backed by repo-wide greps
  and two executed probe scripts, with quoted line anchors; the seizure repro was run end-to-end
  through the real engine.
- **High — CH-03, CH-04.** Measured with the real engine on a scripted fixture; the numbers are
  deterministic and reproducible from the fixture recipe above. Scope caveat: one slave, one lab,
  neutral temperament — magnitudes are indicative, not a full balance pass.
- **Medium — CH-07.** A design reading of three systems; a reviewer could reasonably call the
  separation intentional. The code facts (no shared state) are high confidence.
- **Unverified:** `npm run lint`, the full unit suite, and any browser/E2E check were not run; the
  "no dosing tray" claim rests on static import/testid greps, not a rendered UI walk-through. The
  probes in `/tmp` are not committed and will not survive the session.
- Read-only footer: Only file written is this report. No app/tests/git changes.
