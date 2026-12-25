# Wave 117 — Economist: the yardstick, the purse and the bill

## Verdict

**Playing the mission is worth it on one Jungen board petition and nowhere else — and the numbers the board prints are not the numbers it pays.**

- The yardstick is `HOUSEHOLD_UPKEEP_PER_CYCLE = 300` DA (`src/game/financeEngine.ts:108`) against an opening purse of 420–680 DA (`src/game/data.ts:169,178,187,196`); every school rung should be read as a share of one cycle's bill (`src/game/financeEngine.ts:117-135`).
- The one coin faucet in either school is the Junge mission board: 20–150 DA a band (`src/game/jungenMissionBoard.ts:356-381`), paid pro-rata by targets broken (`src/game/jungenMissionBoard.ts:918-928`). Everything else — Mädchen quiet works, both strikes, the Jungen strikes — only debits (`src/game/madchenOperations.ts:437`, `src/game/jungeTargetOps.ts:94-119`).
- With the only dominant method (`destroy_character`, 0 DA, 0.66 chance, erosion 36 ≥ the 34 ceiling: `src/game/jungenMissionBoard.ts:187-200`, `src/game/jungenMissionBoard.ts:63-64`), a two-target petition expects 0.66 × the band: 46–86 DA on an authority_official draw, 13–33 on a private one. Mean band midpoint 75 DA × 0.66 ≈ 49.5 DA a cycle, 16.5% of the bill.
- The Mädchen quiet chain costs 45 + 90 + 150 = 285 DA face (`src/game/madchenOperations.ts:51-108`), returns 0 DA, and at the printed 0.62/0.52/0.42 odds costs 45/.62 + 90/.52 + 150/.42 ≈ 603 DA to land. That is two cycles of upkeep for one dead regulator; the expected heat lands on the 80 lock (`src/game/madchenOperations.ts:379`).
- Heat and the board's extras are only half real: Mädchen heat locks and cools 8 a cycle (`src/game/madchenOperations.ts:254-269`); Junge heat has no reader that gates or cools (written `src/game/jungenMissionBoard.ts:1015-1016`, displayed `src/game/jungenBoardUi.ts:307`). Silence, perks and the fallback favour ledger are printed and priced in the bid but buy nothing.
- The board's queue ranks phantom value at real weights — favour 25, silence 10, perk 40 (`src/game/jungenMissionBoard.ts:72-77`) — which is why an authority_private petition of 20–50 DA can outrank the 80–150 rival petition (`src/game/jungenMissionBoard.ts:363-374`, `src/game/jungenMissionBoard.ts:489-497`).

## Evidence inspected

- `docs/gamedev-team/wave-117/00-brief.md:46-57` — the report contract followed here; `:34-38` the openings; `:78` the economist angle.
- `doctrine/atlantis-maedchen.md:7-24` — four bloods to Elite; `:30` bloodlust tiers; `:35` the first-blood gain; `:37-51` the quiet ladder.
- `doctrine/atlantis-jungen.md:39-42` — selection; `:65-68` darkness; `:76-82` seizure; `:118-129` rites; `:139-150` gang; `:152-174` mission board; `:189-193` patronage; `:228-240` vice; `:341-359` splicing; `:363-365` graduation.
- `src/game/financeEngine.ts:108` — `HOUSEHOLD_UPKEEP_PER_CYCLE = 300`.
- `src/game/financeEngine.ts:117-119` — `personalUpkeep` reads the flat constant; `src/game/financeEngine.ts:128-135` — the charge, floored at zero.
- `src/game/data.ts:169,178,187,196` — starting purses 460 / 420 / 680 / 440 DA; placed by `src/game/strategyEngine.ts:414`.
- `src/game/madchenOperations.ts:29-37` — bloodlust and heat constants; `:51-108` the operation price and chance table; `:114-124` nation deltas; `:129-137` success heat; `:426` failure heat.
- `src/game/madchenOperations.ts:207-243` — arena victory and satiation; `:254-269` heat decay; `:324-341` the hunger die; `:357-390` readiness and chance; `:403-481` perform; `:488-551` strike table.
- `src/game/madchenExecutions.ts:43-71` — strike classes; `:190,242,402,424` — cost debits; `:370-455` the strike.
- `src/game/madchenEngine.ts:25-28,104-140` — the 30 DA graduation purse; `src/game/jungenEngine.ts:34-55,199-226` the Jungen one.
- `src/game/madchenBloodRites.ts:23,56-61,92-136,293-301` — no dinarii in the four bloods; only +2 crowd favour at `:293-301`.
- `src/game/warProfessionEngine.ts:19-24` — GLADIATOR_PAY 70, MERCENARY_PAY 90, elite +30; `:57-102` legend pay and heat decay; `:308-360` a contract needs a resolved AP outcome.
- `src/game/jungenEngine.ts:291-369` — the free rite with a self-target default at `:325-337`; `:563-639` the darkness seizure; `:582-583` the 25–50 drop.
- `src/game/jungeTargetOps.ts:94-119` — strike prices 60 / 90; `:455-589` reveal and resolution; `:555-562` the rite auto-sealed on a hit.
- `src/game/jungenMissionBoard.ts:57-89` — weights and constants; `:131-201` the five-method table; `:210-226` perks; `:356-381` reward bands; `:489-497` bid score.
- `src/game/jungenMissionBoard.ts:539-571` — generation and resolve 12–34; `:595-616` the queue; `:684-730` locks and the one-petition rule; `:752-805` resolve outcome; `:815-856` outbid; `:881-1091` settlement.
- `src/game/jungenMissionBoard.ts:918-928` — pro-rata payout and the all-broken perk condition; `:933` silence to heat; `:1003,1010` favour ledgers; `:1038,1066` perk storage.
- `src/game/jungenOperations.ts:27` — vice constants; `:52-56` the +6/+4/+8 darkness; `:97-99` once per cycle; `:111` the dose price formula; `:80-182` the dose path.
- `src/game/viceEngine.ts:24-26` — nectar price 35 DA; `:103-105` the vice ladder read.
- `src/game/jungenBoardUi.ts:283,307` — the panel prints perks and heat without gating on either.
- `src/game/arenaWager.ts:42` — arena stake bounds 25–500 DA, the only other coin scale read.

## Findings

### 1. The yardstick: 300 DA a cycle, a 420–680 DA purse

`HOUSEHOLD_UPKEEP_PER_CYCLE = 300` is a flat bill regardless of rank, charged from dinarii and floored at zero (`src/game/financeEngine.ts:108`, `src/game/financeEngine.ts:117-135`). A campaign opens on 460 / 420 / 680 / 440 DA depending on role (`src/game/data.ts:169,178,187,196` via `src/game/strategyEngine.ts:414`) — between 1.4 and 2.3 cycles of keeping the house with no other spending. Both schools' graduation purses are 30 DA and 5 crowd favour (`src/game/madchenEngine.ts:25-28`, `src/game/madchenEngine.ts:104-140`, `src/game/jungenEngine.ts:34-55`, `src/game/jungenEngine.ts:199-226`): exactly a tenth of one bill. Any reward table below has to be read against that.

### 2. The Junge board is the only school loop with coin coming back

One board carries four petitions, one per patron class (`src/game/jungenMissionBoard.ts:57-61`, `src/game/jungenMissionBoard.ts:595-605`). A petition names 2–4 targets whose resolve is an integer uniform on 12–34 (`src/game/jungenMissionBoard.ts:63-64`, `src/game/jungenMissionBoard.ts:539-561`). Five methods each roll once; a landed roll erodes resolve by the method's erosion, and the target breaks only when resolve reaches zero (`src/game/jungenMissionBoard.ts:752-805`, `src/game/jungenMissionBoard.ts:776-778`). Reward is paid by `broken/total`; perks need every target broken (`src/game/jungenMissionBoard.ts:918-928`). All from the table at `src/game/jungenMissionBoard.ts:131-201`.

| Method | Upfront | Chance | Erosion | Break given a hit | Expected break per target | Expected on a 100 DA, 2-target petition |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: |
| talk (darkness 0) | 0 | .62 | 18 | 7/23 = .30 | .19 | ≈19 DA |
| extort | 0 | .70 | 12 | 1/23 = .04 | .03 | ≈3 DA |
| intimidate | 0 | .74 | 16 | 5/23 = .22 | .16 | ≈16 DA |
| hire_actors | 25 | .78 | 24 | 13/23 = .57 | .44 | ≈44 − 50 = −6 DA |
| destroy_character | 0 | .66 | 36 | 23/23 = 1.00 | .66 | ≈66 DA |

The table is arithmetic from those constants, not a simulation: `P(broken) = chance × P(erosion ≥ resolve)`, and because the payout share is linear in targets broken, expected share equals the mean `P(broken)`. `destroy_character` costs nothing, has the highest chance and breaks every possible resolve (`src/game/jungenMissionBoard.ts:187-200`); the only priced method, `hire_actors`, loses 6 DA at the 100 DA midpoint and loses more on three or four targets (25 DA each). The five-method "choice" is solved: pick `destroy_character`. `talk` only catches up with darkness: at 65, scale = 1 + 55 × .003 = 1.165 → erosion round(21.0) → break 10/23 = .43, × .62 = .27, still far below .66 (`src/game/jungenMissionBoard.ts:774-776`, `src/game/jungenMissionBoard.ts:82`).

**One petition a cycle, not four.** A resolved petition is refused (`src/game/jungenMissionBoard.ts:697-701`, `src/game/jungenMissionBoard.ts:718-720`) but stays in the sorted queue (`src/game/jungenMissionBoard.ts:614-616`), so the next offer is refused against that dead leader (`src/game/jungenMissionBoard.ts:721-728`). To answer a second petition in the same cycle the house must sweeten it by `leader bid − offer bid + 1` DA (`src/game/jungenMissionBoard.ts:830-842`) — a pure transfer with no return. Default throughput: one petition a cycle. At .66 expected share that is 46–86 DA for authority_official (70–130), 53–99 for council_rival (80–150), 13–33 for authority_private (20–50), 20–46 for neighbour_dispute (30–70) (`src/game/jungenMissionBoard.ts:356-381`). Average of the four band midpoints, 75 DA, × .66 ≈ 49.5 DA a cycle — about 16.5% of the 300 DA bill, not enough to keep the house on its own.

### 3. The board's advertised extras are largely phantom

- **Silence** reduces heat only: `netHeat = max(0, grossHeat − paid.silence)` (`src/game/jungenMissionBoard.ts:933`). No reader gates on Junge heat (`src/game/jungenMissionBoard.ts:679-681` is clamp only; writes at `src/game/jungenMissionBoard.ts:1015-1016` and `src/game/jungenMissionBoard.ts:1076`; the sole reader is the display `src/game/jungenBoardUi.ts:307`). No decay exists. Silence is worth 0 DA today.
- **Perks** (`blind_eye`, `keep_post`, `indulgence`, `src/game/jungenMissionBoard.ts:210-226`) are stored on the board (`src/game/jungenMissionBoard.ts:1038`, `src/game/jungenMissionBoard.ts:1066`) and shown (`src/game/jungenBoardUi.ts:283`); no other code reads them, so all three are 0 DA.
- **Favour** credits a patron agent's `owedFavors` (`src/game/jungenMissionBoard.ts:1003`) or the board's `patronFavours` map (`src/game/jungenMissionBoard.ts:1010`); the fallback map has no consumer. Only the agent-favour half has a downstream market.
- Yet the queue prices all three: favour 25, silence 10, perk 40 (`src/game/jungenMissionBoard.ts:72-77`, `src/game/jungenMissionBoard.ts:489-497`). authority_private bids 20–50 dinarii + 50–75 favour + 20–30 silence + 40 perk = 130–195 (`src/game/jungenMissionBoard.ts:363-368`), so the lowest cash band is permanently in the queue's top. **The queue ranks bids in currency that does not settle.**

### 4. The Mädchen quiet ladder: 603 DA expected, zero back, then a ten-cycle lock

The price list is printed honestly: sabotage 45 DA, bombing 90, assassination 150; readiness requires an Elite graduate, a successful sabotage before bombing and a bombing before assassination on the same nation (`src/game/madchenOperations.ts:51-108`, `src/game/madchenOperations.ts:357-390`, gate wording at `src/game/madchenOperations.ts:367`). The only dinarii write in the whole operation result is a debit (`src/game/madchenOperations.ts:437`); success changes nation counters only — stability −10 / −20 / −25, infiltration +5 / +8, garrison power −8 (`src/game/madchenOperations.ts:114-124`, applied `src/game/madchenOperations.ts:442-449`).

At zero excess and zero heat the three odds are .62, .52, .42 (`src/game/madchenOperations.ts:51-108`). Working the chain as a sequence of independent attempts: 45/.62 + 90/.52 + 150/.42 = 72.6 + 173.1 + 357.1 ≈ **603 DA** expected for one landed assassination; chance all three land first try is .62 × .52 × .42 ≈ 13.5%. The sticker 150 DA for the assassination is not the cost of the deed — the chain averages four times the sticker.

The heat arithmetic closes the door behind it. Each failure adds 14 (`src/game/madchenOperations.ts:426`); expected failures before each success are .61, .92, 1.38 → 40.9 heat; the three successes add 4 + 10 + 25 = 39 (`src/game/madchenOperations.ts:129-137`); total ≈ 79.9 — the lock is 80 (`src/game/madchenOperations.ts:379`). So a Mädchen who runs the chain to the expected number of failures finishes at the lock, then waits about ten cycles at the base 8-per-cycle decay (`src/game/madchenOperations.ts:254-269`). Even the last rung's own chance is already below its printed number: heat 14 after the two prerequisites makes it .42 − .028 = .392, and every extra excess bloodlust point costs .4% (`src/game/madchenOperations.ts:383-388`). The chain also burns bloodlust (15 / 25 / 40) that returns only 6–12 a cycle (`src/game/madchenOperations.ts:324-341`), so it takes several cycles of waiting between rungs as well.

### 5. Where the Mädchen money actually is: the war contract, and a legend trap

The only paying Mädchen lane found is the war-profession contract: gladiator 70 DA, mercenary 90 DA, plus a 30 DA elite bonus when she is a graduate, multiplied by her legend pay multiplier 1 → 1.5 (`src/game/warProfessionEngine.ts:19-24`, `src/game/warProfessionEngine.ts:339-343`). That is ≈100–180 DA a contract, but it settles only on a resolved 3D AP outcome (`src/game/warProfessionEngine.ts:308-360`), not from the quiet ladder or the four bloods. The four bloods have no dinarii effect at all; their only addition is +2 crowd favour on a beast or pet slay (`src/game/madchenBloodRites.ts:23`, `src/game/madchenBloodRites.ts:293-301`).

The legend ladder prices rising pay against rising heat — and the resistance runs the wrong way for a working assassin: each rank raises the pay multiplier but also the `heatDecayResistance` from 0 to .1 / .25 / .4 (`src/game/warProfessionEngine.ts:57-102`), which is subtracted from the 8-a-cycle decay (`src/game/madchenOperations.ts:264`). The best-paid Mädchen is the one locked longest after a hit. There is no rank at which grinding legend improves the quiet ladder's throughput; it only improves contract pay.

### 6. Shadow prices: a free rite, a paid strike, a priced dose

- **The free rite.** `performJungenRite` has no cost, accepts an empty proof and defaults the target to the boy himself (`src/game/jungenEngine.ts:291-369`, `src/game/jungenEngine.ts:325-337`); the four rites add darkness 18 + 12 + 15 + 20 = 65 (`src/game/jungenEngine.ts:34-55`).
- **What darkness buys.** Only `talk` scales with it (`src/game/jungenMissionBoard.ts:774-776`): at 65, erosion 18 → 21, break .30 → .43, a 100 DA petition's expected return 19 → 27 DA. The whole 65 darkness is worth about +8 DA on one talk-based petition — and it buys that while her rising darkness carries her toward the seizure at 85 (`src/game/jungenEngine.ts:563-639`, drop 25–50 at `src/game/jungenEngine.ts:582-583`, victim committed at `src/game/jungenEngine.ts:525-553`). The rite costs no coin; its price is that exposure.
- **The paid strike is dominated.** Zersetzung costs 60 DA, torture 90 DA, for .55 / .50 chance and 0 DA reward (`src/game/jungeTargetOps.ts:94-119`, `src/game/jungeTargetOps.ts:455-589`). The rite it auto-seals after a hit (`src/game/jungeTargetOps.ts:555-562`) is the same rite the free click seals. Paying 60–90 DA for a rite is strictly worse than the button at `src/game/jungenEngine.ts:291`; the only remaining reason to strike is the target effect, not the money.
- **Vice is a negative-EV purchase.** A dose costs `round(price × darkness / 20)` (`src/game/jungenOperations.ts:111`), once per heir per cycle (`src/game/jungenOperations.ts:97-99`), and adds only +6 / +4 / +8 darkness (`src/game/jungenOperations.ts:52-56`). At darkness 65, nectar costs round(35 × 65 / 20) = 114 DA (`src/game/viceEngine.ts:24-26`) for 6 darkness → +0.33 erosion → +0.014 break → × .62 chance → ≈0.9 DA expected on a 100 DA petition. Per darkness point the return is ≈0.15 DA (18 × .003 = .054 erosion, /23 resolve values, × .62, × 100 DA) against a 1.75 DA-per-point price at nectar's 35 DA. The cost rises with darkness while the benefit per point stays flat: buy darkness never pays.

### 7. So is playing the mission worth it?

As an income: no for the Mädchen (0 DA returned, ≈603 DA expected and a ≈10-cycle lock for one assassination) and conditionally yes for one graduated Junge — take the queue leader, pick `destroy_character` on every target, and the board is a ≈49.5 DA-a-cycle annuity, 16.5% of the 300 DA bill. As a spend for effect: the Mädchen quiet ladder is a war weapon sold at roughly four times its sticker once the retries are priced, so its only return is the nation counter it moves (`src/game/madchenOperations.ts:442-449`). Nothing in this ledger makes the mission itself pay; only the board's dinarii does, and the board's own pricing says otherwise. That is the economics the 3D staging wave inherits: if a mission is to be played for its own sake, a purse has to open somewhere other than the one queue.

### 8. All six routes on one page

| Route | Sticker | Expected coin back | Expected drag | Net at one cycle |
| :--- | ---: | ---: | :--- | ---: |
| Junge petition, authority_official, destroy_character on both targets | 0 DA (`src/game/jungenMissionBoard.ts:187-200`) | .66 × 70–130 = 46–86 DA (`src/game/jungenMissionBoard.ts:356-381`, `src/game/jungenMissionBoard.ts:918-928`) | one petition a cycle; +12 darkness per landed target; heat 12 (inert) | ≈46–86 DA |
| Junge zersetzung strike | 60 DA (`src/game/jungeTargetOps.ts:94-119`) | 0 DA | .55, one target per cycle; auto-seals one rite (`src/game/jungeTargetOps.ts:555-562`) | −60 DA, dominated by the free rite |
| Mädchen quiet chain, one nation | 285 DA face (`src/game/madchenOperations.ts:51-108`) | 0 DA | ≈603 DA expected; ≈80 heat → 80 lock; ~10 cycles cool (`src/game/madchenOperations.ts:379`) | −603 DA |
| Mädchen war contract, elite | 0 DA | 100–180 DA (`src/game/warProfessionEngine.ts:339-343`) | resolved 3D AP contract; legend raises heat resistance (`src/game/warProfessionEngine.ts:57-102`) | +100–180 DA |
| Graduation purse, either school | 0 DA | 30 DA + 5 crowd favour (`src/game/madchenEngine.ts:104-140`, `src/game/jungenEngine.ts:199-226`) | four drills + four bloods or four rites | +30 DA once |
| Nectar dose at darkness 65 | 114 DA (`src/game/jungenOperations.ts:111`, `src/game/viceEngine.ts:24-26`) | ≈0.9 DA (`src/game/jungenMissionBoard.ts:774-776`) | +6 darkness, once per cycle (`src/game/jungenOperations.ts:52-56`) | ≈ −113 DA |

### 9. Three places the arithmetic is fragile

- **Resolve is uniform, not normal.** The break probabilities divide by 23 because 12..34 is 23 integer values (`src/game/jungenMissionBoard.ts:63-64`, `src/game/jungenMissionBoard.ts:429-432`); any skew in generation would move every method's column together.
- **The seeded roll is one-shot.** The hash is `offer.id|target.id|method` (`src/game/jungenMissionBoard.ts:761`) and a resolved offer cannot be re-answered (`src/game/jungenMissionBoard.ts:697-701`). A given board is a single outcome; the expected values are averages over boards, not odds the player can farm.
- **Queue-jumping can still pay.** The shortfall `leader − offer + 1` (`src/game/jungenMissionBoard.ts:830`) is real money, but a 130 DA rival offer behind a 100 DA leader costs ~31 DA to front and expects .66 × 130 = 86 DA — positive. One petition a cycle is the default, not a hard ceiling.
- **The perk cliff is all-or-nothing.** Perks need every target broken (`src/game/jungenMissionBoard.ts:926`): two targets at destroy_character → P(all broken) = .66² = .44; four targets → .19. Since perks are worth 0 DA today (§3), the cliff only bites if a consumer is added.

### 10. What would make the mission worth playing (the economist's answer)

- **Publish the net, not the sticker.** The panels print chance, cost and reward separately (`src/game/jungenBoardUi.ts:283`, `src/game/jungenBoardUi.ts:307`) and never multiply them; the player is left to discover that `hire_actors` is a loss and `talk` is a fifth of `destroy_character`.
- **Make the method choice a trade.** Zero-cost `destroy_character` dominates (`src/game/jungenMissionBoard.ts:187-200`); no staging, card copy or voice can make a solved choice engaging. A price or a lower erosion on it is the cheapest way to restore a decision.
- **Give the Mädchen ladder a purse.** The only coin the school returns comes after graduation from a 3D war contract (`src/game/warProfessionEngine.ts:308-360`); everything before it is debit (`src/game/madchenOperations.ts:437`). An expected 603 DA chain with no payout cannot compete with a board that pays ~50 DA a cycle.
- **Stop pricing what does not settle.** The bid weights (`src/game/jungenMissionBoard.ts:72-77`) rank the queue in phantom value; either give silence, perks and the fallback favour a consumer or rank only what pays.
- **Read every rung against 300.** A 30 DA graduation is a tenth of a bill; one Junge petition is about a sixth. Those are the two numbers a player who is paying upkeep can feel (`src/game/financeEngine.ts:108`).

### 11. Open questions this seat could not settle from source

- **What a nation's stability is worth in dinarii.** None of `src/game/madchenOperations.ts:114-124` is priced in DA, so the Mädchen's real return is an unpriced strategic argument, not a number.
- **Whether every graduated Junge can reach the board.** The panel exists (`src/game/jungenBoardUi.ts:283`), but no browser run was made to confirm the queue is visible and answerable on a live save.
- **What a patron's `owedFavors` buys.** Only the write at `src/game/jungenMissionBoard.ts:1003` was traced; the read side has no price in this report.
- **Whether the private petition really leads most boards.** Its bid range 130–195 is computed from the printed weights (`src/game/jungenMissionBoard.ts:363-368`, `src/game/jungenMissionBoard.ts:489-497`), but the leader depends on the other three draws for that cycle.
- **The rest of the vice list.** Only nectar at 35 DA (`src/game/viceEngine.ts:24-26`) was priced; the other definitions at `src/game/viceEngine.ts:103-105` were not costed.
- **The arena's own coin scale.** Stakes run 25–500 DA (`src/game/arenaWager.ts:42`), larger than any school reward; it was not costed here and deserves its own ledger.

## Wave-2 task

### W2-ECON-117-01 — Print the expected net on every school action and re-price destroy_character out of its zero-cost dominance

Economics-only lane over `src/game/jungenMissionBoard.ts`, `src/game/madchenOperations.ts`, `src/game/jungenBoardUi.ts`, `src/game/jungenMissionBoard.ts` panels and one new pure helper module. Scope:

1. Add a pure `expectedNet` helper (own file next to the board) that computes, from the printed constants only, the expected dinarii of a Jungen petition for each method: `chance × P(erosion ≥ resolve)` over the 12–34 resolve range, times the pro-rata band, minus the method cost; and for each Mädchen quiet rung the expected spend `cost / chance` plus the heat it adds in lock-cycles at 8 per cycle. Unit-test the arithmetic that this report states (talk .19, hire .44 at 100 DA midpoint, destroy .66; 45/.62 + 90/.52 + 150/.42 ≈ 603).
2. Show the number where the choice is made: on each method row in the Junge board panel, print "expected ≈ N DA" beside the chance; on the Mädchen panel print the expected cost of the next rung and the upkeep share (N / 300) next to the sticker.
3. Re-price `destroy_character` at `src/game/jungenMissionBoard.ts:187-200` so it is not simultaneously the only free option and the highest chance and highest erosion: give it a cost, or drop its erosion below the 34 ceiling; make `hire_actors` (25 DA, .78, 24) earn that fee at two targets. Acceptance: every method's expected net lands within 10% of its neighbour, tested.
4. Stop the queue ranking phantom value: until silence and perks have a consumer, `jungenMissionBidScore` at `src/game/jungenMissionBoard.ts:489-497` should count only dinarii and favour (or the panel must value silence/perks at 0 DA and explain why). Keep the existing band reward values and all save shapes.
5. Acceptance: `npx tsx --test src/game/schoolLedger.test.ts` green; new unit tests for the five methods' expected values and the three Mädchen expected costs; no change to the other seats' lanes (purse settlement, heat rules, rite gating); the wave gate passes.

## Confidence

- **High** on the printed constants: every number was read at the cited line and the arithmetic is reproduced above from them.
- **High** on the queue blocking and on the phantom rewards: the queue sort, the resolved check and the bid score were read end to end (`src/game/jungenMissionBoard.ts:614-730`, `src/game/jungenMissionBoard.ts:489-497`), and a whole-`src` search found no consumer for Junge heat, perks or fallback `patronFavours`.
- **Medium** on expected values as "odds": the roll is a fixed hash of offer, target and method (`src/game/jungenMissionBoard.ts:761`), so a given offer is a one-shot outcome, not a repeatable gamble; the numbers are expectations over possible boards, not a probability for any board.
- **Unverified** by this seat: no browser, save/reload or unit run was performed (reports only), and no exhaustive trace was made of `owedFavors` consumers or of UI visibility of these figures; the vice arithmetic trusts the constants at `src/game/jungenOperations.ts:52-56` and `src/game/viceEngine.ts:24-26` read in source.
- **Medium** on whether the board is the only paying lane: it rests on the lanes read (board, quiet ladder, both strikes, war contract, bloods); no exhaustive search for other dinarii writers was made.
- **Low** on "private leads most boards": the leader is a draw-dependent comparison, so only the 130–195 bid range is proven, not the frequency.
- **High** on the 80-lock result: heat values and chance penalties come straight from `src/game/madchenOperations.ts:129-137`, `src/game/madchenOperations.ts:383-388` and `src/game/madchenOperations.ts:426`.
- **Unverified** on UI display: the only panel lines read are `src/game/jungenBoardUi.ts:283` and `src/game/jungenBoardUi.ts:307`; no rendered screen was inspected.

Only file written is this report. No app/tests/git changes.
