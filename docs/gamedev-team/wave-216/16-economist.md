# Economist (+ crime economics) Review

**Seat 16 · Wave 216 elicitation review · read-only at HEAD `5c90f73` (2026-12-26).**
**Question:** Do treasury, trade, licences, fees and rations close as a sane economy — and does crime pay, with
illicit sources, sinks and consequences closed, legible and tested?

## Verdict

**Conditional pass (C): the books close — except one street brawl that mints 65 DA a click and is still
untested.**

The trade corridor, the 70 % allied-only tech licence, the census *tributum*, the slave-ration 2× divisor and
the psychiatrist fee all still close (anchors in the closure ledger below). The Zersetzung heat bill is still a
*soft* sink, and the AMS treasury still never decreases. Waves 207–215 closed no economy item: `git log 49499a9..HEAD --`
the eight economy engines returns zero commits; that window is the jungenEngine seizure archive/digest and the
zersetzungResolver cap. Every Wave 206 economy finding therefore stands.

The Wave 206 P1 street-brawl faucet is unchanged and still untested (E-02): a read-only repro paid twice in one
cycle (1000 → 1065 → 1130 DA) while the victim's 410 DA purse did not move (E-01), and all four starting roles
clear its threshold with no investment. Fresh this wave: the War Table prints the canon §A.5 50/25/15/10 split
as a “Shadow Reallocation” (§A.10 clauses in the data), while a 40/30/20/10 “canonical” split lives in
`optimizedCodex.ts` with two tests locking it in (E-06); the after-cycle digest calls the accountable
amsTreasury “Shadow treasury” (E-07); and `doctrine/finance-engine.md:14` repeats the stale allocation frame.

**Grade: C / conditional pass.** What lifts it to B: close W2-ECON-216-01 (the brawl) with its test, then align
the allocation names with canon.

### Closure ledger

| System | Closes? | Anchor |
|:--|:--:|:--|
| Imperial fiscus | yes | `src/game/financeEngine.ts:444-487` (tax/tribute in, upkeep/interest out, 1M clamp) |
| AMS treasury | no | `src/game/financeEngine.ts:449,470` — read, written back unchanged; no subtraction |
| Trade corridor | yes | `src/game/strategyEngine.ts:2690-2724` (tax, upkeep, saturation, net ≥ 0) |
| Tech licence | yes | `src/game/diplomacyEngine.ts:217-222,365-378` (70 %, allied-only) |
| Fees (office/census) | yes | `src/game/polityEngine.ts:1386-1629`; `src/game/censusEngine.ts:299-300` |
| Rations | yes | `src/game/slaveEconomyEngine.ts:69-81` (2× divisor) |
| Psychiatrist fee | yes | `src/game/jungenEngine.ts:60-62,890-913` (hard refusal) |
| Zersetzung heat bill | soft | `src/game/jungenEngine.ts:978,1076,1108` |
| Crime: coercion | yes | `src/game/lifeSimEngine.ts:580,642,681,774` (purse debit, once/cycle) |
| Crime: brawl | no | `src/game/lifeSimEngine.ts:627-628` — 65 DA mint, no guard, no debit |
| Crime: shadow seizure | yes | `src/game/jungenEngine.ts:1237-1245` — bond archived, victim to the Asylum |


### Wave 207–215 closure check

- `git log 49499a9..HEAD --` the eight economy engines → zero commits (re-run this wave).
- Wave 207 changed the seizure ending: a consort bond is severed and the husk is committed `Shadow-broken`
  (`src/game/jungenEngine.ts:1237-1245`); waves 208–210 added the digest notes (`:1380-1390`).
- Waves 211–215 change the Zersetzung symmetric cap in `zersetzungResolver.ts` and its tests — not an economy
  change.
- No commit in the window touches `lifeSimEngine.ts`, `financeEngine.ts`, `strategyEngine.ts`,
  `diplomacyEngine.ts`, `censusEngine.ts`, `slaveEconomyEngine.ts`, `polityEngine.ts` or
  `imperatorReplenish.ts`.
- Conclusion: no carried economy finding can be called closed by the 207–215 window.

### Wave 206 to 216 continuity

| Wave 206 finding | State at `5c90f73` |
|:--|:--|
| F1 street brawl (P1) | unchanged → E-01 |
| F2 soft heat bill | unchanged → E-03 |
| F3 replenish seed | unchanged → E-04 |
| F4 amsTreasury one-way | unchanged → E-05 |
| F5 state science funds | unchanged → E-08 |
| F6 finance-engine.md:14 | unchanged; enlarged to E-06 (in-game codex, War Table, two tests) |
| W2-ECON-206-01 | never actioned |

## Evidence inspected

- Read the seat brief `.agents/skills/lex-gamedev-team/seats/economist.md`, `SKILL.md`,
  `docs/gamedev-team/REPORT_TEMPLATE.md`, `wave-206/16-economist.md`, `wave-206/00-synthesis.md`,
  `wave-215/00-synthesis.md`, README rows 206–215 and the tail of `LEARNINGS.md`.
- `git rev-parse --short HEAD` → `5c90f73`. `git log 49499a9..HEAD -- src/game/lifeSimEngine.ts src/game/imperatorReplenish.ts src/game/financeEngine.ts src/game/diplomacyEngine.ts src/game/slaveEconomyEngine.ts src/game/strategyEngine.ts src/game/polityEngine.ts src/game/censusEngine.ts`
  → empty. The 207–215 window is the seizure archive/digest (`jungenEngine.ts:1222-1261,1380-1390`) and the
  Zersetzung cap.
- Executed `./node_modules/.bin/tsx --test src/game/lifeSimEngine.test.ts src/game/jungenHeatBill.test.ts src/game/financeEngine.test.ts src/game/financeEngineFaucet.test.ts src/game/corridorLedger.test.ts src/game/slaveEconomyEngine.test.ts src/game/censusEngine.test.ts src/game/diplomacyEngine.test.ts`
  → `tests 8, pass 8, fail 0`, exit 0; 151 cases (lifeSim 47, jungenHeat 12, finance 20, faucet 5, corridor 17,
  slave 15, census 15, diplomacy 20).
- Executed repro (`tsx -e`, read-only): start `dinarii: 1000`, `characterStats.might: 50`,
  `civicSkills.brawling: 10`, victim `autonomousAgents[0]` with `dinarii: 410`. `interactWithCitizen('brawl')`
  twice in cycle 1 → 1065 then 1130; both `success: true`; victim 410 → 410; `lastCoercedCycle` stays null.
  First summary: `You floored Aurelia-VII in a rough Forum brawl, claiming 65 DA (+1 Brawling, -18 Affinity, -12 Ethical Score).`
- Baseline power from `computeInitialStatsAndSkills` role blocks (`src/game/lifeSimEngine.ts:209-230`):
  arbitrator 69, tactician 106, magnate 54, inquisitor 73 against the enemyMight thresholds 48 / 68 (`:622-623`)
  — all four roles clear a non-gladiator brawl with zero investment.
- Coverage grep: `grep -c brawl` over `interactWithCitizen` matches in `src/game/*.test.ts` → 0;
  `src/game/lifeSimEngine.test.ts:40` holds only `brawling: 5`; `grep -rn interactWithCitizen tests/` filtered
  for brawl → 0 matches.
- `grep -rn amsTreasury src --include='*.ts' --include='*.tsx' | grep -v .test.` → 32 hits; no subtraction
  exists; `src/game/financeEngine.ts:449,470` reads it and writes it back unchanged; credit ceiling `:265-266` =
  10 × amsTreasury.
- Canon re-read from `doctrine/theory-codex/doctrine-prompt.json`: §A.5 (:1191, 50/25/15/10), §A.8 (:1209,
  Citizen's Oracle oversight), §A.10 (:1221, unaccountable, no bucket list), §18.3 (:1047), §18.5 (:1059), §17.4
  (:1021).
- Contradiction anchors read: `src/game/optimizedCodex.ts:44-57,299-300`;
  `src/components/WarTableView.tsx:500,513-518`; `src/game/doctrineFidelity.test.ts:128-143`;
  `src/game/overhaulAcceptance.test.ts:607-629`; `src/components/CycleLedgerDigest.tsx:89-91`;
  `doctrine/finance-engine.md:14`.
- Source read at the cited lines: `lifeSimEngine.ts:507,580-650,681-704,774`;
  `jungenEngine.ts:60-64,890-913,978-988,1069-1108,1222-1261`; `financeEngine.ts:263-266,444-487`;
  `imperatorReplenish.ts:25-26,164,173,251`; `strategyEngine.ts:2690-2724,4723,4846,4852`;
  `diplomacyEngine.ts:217-222,365-378`; `censusEngine.ts:43-61,299-300`; `slaveEconomyEngine.ts:69-81`;
  `zersetzungResolver.ts:554-568`.

### What is strong (keep)

- The psychiatrist fee is a clean sink: 25 DA, once per cycle, four-session cap, and a hard refusal when the
  purse cannot pay (`src/game/jungenEngine.ts:60-62,890-913`).
- Coercion verbs are honest debits: manipulate, pickpocket and extort each carry a once-per-citizen-per-cycle
  guard and a capped take (`src/game/lifeSimEngine.ts:580,642,681,774`).
- The Zersetzung heat bill is legible and tested: 40-point allowance, cool 10/cycle, bill = max(0, heat − 40)
  (`src/game/jungenEngine.ts:978`; `jungenHeatBill.test.ts`).
- The shadow-seizure consequence held and sharpened in 207: the bond is archived, the consort is consumed and
  the husk is committed `Shadow-broken` (`src/game/jungenEngine.ts:1237-1245`).
- Trade, licences, fees and rations still close exactly as the Wave 206 closure ledger recorded.

## Findings

| ID | Sev | Evidence (`file:line` or command output) | Impact / repro | Recommended fix |
|:--|:--:|:--|:--|:--|
| E-01 | P1 | `src/game/lifeSimEngine.ts:627-628` — `const winnings = 65; nextDinarii += winnings;`; the branch `:618-640` has no `lastCoercedCycle` guard; `coercedTake` stays 0 so the write-back `:774` debits the victim 0. | Executed repro: dinarii 1000, might 50, brawling 10, victim 410 → brawl 1: 1065; brawl 2 same cycle: 1130; victim 410 → 410; success true twice; `lastCoercedCycle` null. All four baseline roles clear the 48 threshold (`:623`) with no investment (69/106/54/73, `:209-230`); ethics and affinity floor at −100, so the 65 DA faucet is unbounded per click. | `coercedTake = Math.min(65, agent.dinarii)`, apply the once-per-citizen-per-cycle guard shared with manipulate (`:580`), and refuse a 0 DA victim before any ethics/affinity write. |
| E-02 | P2 | `grep -c brawl` over `interactWithCitizen` calls in `src/game/*.test.ts` → 0; `src/game/lifeSimEngine.test.ts:40` is only `brawling: 5`; `grep -rn interactWithCitizen tests/` filtered for brawl → 0 matches. | The one P1 faucet in the economy has no unit or E2E test, which is why it has survived the 201→216 reviews. | Add the brawl cases in the same patch as E-01: victim-purse debit, 0 DA refusal, same-cycle re-brawl refusal, cross-verb guard, cycle reset. |
| E-03 | P2 | `src/game/jungenEngine.ts:978` → bill is `max(0, h − 40)`; `:1076` → `const charged = Math.min(purse, billed)`; `:1108` debits `purse − charged`. | Soft sink still: emptying the purse before settle pays nothing and the heat still cools 10. Asymmetric with the psychiatrist's hard refusal (`:908-913`). | Carry the shortfall to `imperialDebt`, or hold the heat cool while a bill stands unpaid. |
| E-04 | P2 | `src/game/imperatorReplenish.ts:25` → cost 75; `:164` → seeds `dinarii: 150`; `:173` → `rewardDinarii: 85`; floor `:26` = 21 citizens. | Pay 75 DA to vet, extort the 150 DA seed for up to 115 back same cycle → net +40, then +85 reward. Floor-capped, so soft, not a break. | Seed the vetted citizen's purse at most the donative, or debit the donative from the seeded purse. |
| E-05 | P2 | `grep -rn amsTreasury src` → 32 non-test hits, no subtraction; `src/game/financeEngine.ts:449,470` reads it and writes it back unchanged; `:265-266` → imperial credit is 10 × amsTreasury. | The AMS treasury never spends, so the imperial credit ceiling scales without bound while the fiscus and purse close. The §A.8 accountable treasury behaves like the §A.10 unaccountable one. | Implement the canon §A.5 Divisio Aerarii (50/25/15/10, `doctrine-prompt.json:1191`) as the per-cycle AMS expenditure with §A.8 oversight (`:1209`). |
| E-06 | P2 | `src/game/optimizedCodex.ts:44-49` defines `AMS_CANONICAL_ALLOCATION` as 40/30/20/10 under §A.5; `:52-57` defines the 50/25/15/10 split with clauses §A.10, §14.3, §13.6, §A.6 and labels such as “Strategic & Covert Operations (Shadow Reallocation)”; `src/components/WarTableView.tsx:513-518` renders that list beside the AMS `DA Vault` (`:500`); `src/game/doctrineFidelity.test.ts:128-143` and `src/game/overhaulAcceptance.test.ts:607-629` pin both arrays. Canon: §A.5 is 50/25/15/10 (`doctrine-prompt.json:1191`); §A.10 is an unaccountable treasury with no bucket list (`:1221`). `doctrine/finance-engine.md:14` repeats the same stale frame. | Every War Table visit shows the §A.5 bucket numbers wearing §A.10 shadow labels, while a test-enforced 40/30/20/10 “canonical” split matches no canon. Three accounts of one law. | Re-point `AMS_CANONICAL_ALLOCATION` to the canon §A.5 50/25/15/10, drop or reword the §A.10 labels in `WarTableView.tsx:513`, update the two tests and the `finance-engine.md:14` line. |
| E-07 | P2 | `src/components/CycleLedgerDigest.tsx:91` → `push('Shadow treasury', snapshot.amsTreasury, ...)`; `src/components/WarTableView.tsx:500` calls the same number the AMS `DA Vault`; canon §A.10 is a distinct unaccountable treasury (`doctrine-prompt.json:1221`). | The after-action ledger every player sees names the accountable amsTreasury the Shadow Treasury, contradicting the War Table and canon. | Rename the digest row to “AMS treasury” (or “AMS vault”) unless a real §A.10 balance is added. |
| E-08 | P2 | Canon: §A.10 (`doctrine-prompt.json:1221`), §18.3 Petitiones Velatae (`:1047`), §18.5 Petitio Atra (`:1059`), §17.4 (`:1021`) fund covert ops, sealed R&D and energy sovereignty from the state; no engine fund field exists for them, and every such cost still debits the household purse (e.g. `src/game/zersetzungResolver.ts:568`). | Canon's state-funded science/requisition economy is absent; legibility/fidelity gap, not an economic break. | Model at minimum an Aerarium Umbrarum balance and a Concilium Scientiae fund, or state in lore that these bill the household purse. |

Severity rationale: E-01 is P1 because it is a deterministic, unbounded DA mint with no source and no cooldown.
E-02 is P2 test-truth. E-03–E-08 are P2 because the personal purse and the fiscus still close and each loop is
soft, capped, or a naming/fidelity gap.

## Wave-2 task

### W2-ECON-216-01 — Close the brawl faucet: take the winnings from the victim's purse and guard it once per citizen per cycle

- **Goal:** A street brawl stops minting DA: the 65 DA winnings are debited from the victim's own purse (capped
  at their balance) and the once-per-citizen-per-cycle guard shared by manipulate, pickpocket and extort
  applies, so a broke or already-robbed citizen cannot be farmed.
- **Files:** `src/game/lifeSimEngine.ts` (brawl branch `618-640`, write-back `774` only),
  `src/game/lifeSimEngine.test.ts`, `docs/gameplay-complete-guide.md` (any sentence stating a flat 65 DA win).
  Seat 04 also lists `lifeSimEngine.ts` for the designation path; the regions are disjoint.
- **Acceptance:** (1) a 300 DA victim pays 65 and keeps 235; a 40 DA victim pays 40 and lands at 0. (2) A second
  same-cycle brawl on the same citizen returns `success: false` with state unchanged; the next cycle re-allows
  it; brawl→extort and extort→brawl both refuse. (3) A 0 DA victim refuses before any ethics or affinity write.
  (4) `./node_modules/.bin/tsx --test src/game/lifeSimEngine.test.ts` exits 0 with the new cases; `npm run lint`
  exits 0; `grep 'nextDinarii += winnings' src/game/lifeSimEngine.ts` returns no match.
- **Out of scope:** the soft heat bill (E-03), the replenish seed (E-04), the amsTreasury allocation (E-05), the
  §A.5/§A.10 naming (E-06), arena combat and purses.
- **Runner-up:** W2-ECON-216-02 — align the in-game allocation with canon: point `AMS_CANONICAL_ALLOCATION` at
  the §A.5 50/25/15/10 split, drop the §A.10 bucket labels from `WarTableView.tsx:513`, and update
  `doctrineFidelity.test.ts:128-143`, `overhaulAcceptance.test.ts:607-629` and `doctrine/finance-engine.md:14`
  (`src/game/optimizedCodex.ts`, `src/components/WarTableView.tsx`, these tests and that doctrine line).

## Confidence

- **High** — the brawl repro, the 151-case focused run and the empty `git log` were executed or read this wave;
  the closure anchors were re-read.
- **Medium** — E-06 and E-07 rest on source and test reads; I did not open the War Table in a browser.
- **Medium** — E-03, E-04, E-05 and E-08 are carried from Wave 206 and only spot-re-verified (unchanged per `git log`).
- **Unverified:** the full `npm test` (318 files) and `npm run lint` were not run, only the eight economy files
  above; I did not play a campaign, so baseline power is arithmetic from the role blocks; the replenish→extort
  sequence (E-04) is arithmetic, not replayed; I did not re-derive every carried trade/licence/fee/ration
  constant, only read its anchor.
- **Read-only footer.** Only file written is this report; no app/tests/git changes.

