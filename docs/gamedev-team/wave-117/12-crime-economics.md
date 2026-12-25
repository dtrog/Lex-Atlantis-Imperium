# Wave 117 — Crime Economics: the ladder is priced, the purse does not open

## Verdict

**The crime economy is a price list with no settlement.** The Mädchen quiet ladder charges exactly what the doctrine prints and pays nothing back — every rung only debits `dinarii`; the one graduation purse (30 DA) is the only coin ever paid to the school, and the rampage road skips even that. Bloodlust, the ladder's real currency, is fed by the calendar and a free die roll, not by the sand: a later arena win *subtracts* eight. The printed odds run backwards — bloodlust above the rung's price and heat below the lock both lower the success chance. Heat binds only the Mädchen: the Junge heat ledger is written and displayed, never read and never cooled. The Junge mission board is the only positive-sum loop, its queue makes a second answered petition cost a sweetener, and two of its reward components never settle. The Junge's two strikes are loss leaders paid in coin for darkness and a rite seal. The only thing a sealed deed finally buys is notoriety and a line in the ledger.

- **Price without purse** — `src/game/madchenOperations.ts:437` is the only dinarii write in an operation result; success changes nation counters only (`src/game/madchenOperations.ts:442-449`).
- **Bloodlust is not fed by victories** — later arena wins subtract 8 (`src/game/madchenOperations.ts:217`) while each cycle adds 6–12 for free (`src/game/madchenOperations.ts:324-341`).
- **Odds run the wrong way** — every point above the rung's blood cost costs 0.4% (`src/game/madchenOperations.ts:383-388`); the printed 'rises with her bloodlust' is reversed.
- **Heat is one-school** — Mädchen lock at 80 and cool 8 a cycle (`src/game/madchenOperations.ts:379`, `:254-269`); the Junge heat ceiling is written at `src/game/jungeTargetOps.ts:519` and `src/game/jungenMissionBoard.ts:1015-1017` with no reader that gates or cools it.
- **Only the board pays** — 20–150 DA pro-rata (`src/game/jungenMissionBoard.ts:356-381`, reward scaled by broken/total), while the two strikes cost 60 and 90 DA with no coin reward (`src/game/jungeTargetOps.ts:94-119`).
- **Fencing** — `recordDeed` books notoriety and a briefing only (`src/game/deedsEngine.ts:52-57`); failed attempts stay in the operations list but never reach the deed ledger.
- **One lane to fix it** — the Wave-2 task at the end: settle the purse at the sealed deed, charge the Junge rite, and make heat and bloodlust bind.

## Evidence inspected

- `docs/gamedev-team/wave-117/00-brief.md` — full 82 lines; contract at :46-57, seat angle at :74.
- `doctrine/atlantis-maedchen.md` (73 lines): four bloods :13-16, rampage :20, bloodlust :28-35, quiet ladder :39-45, failure cost :47, heat lock :49, ledger :51, Dossier remedy :55, Elite latch :57, severity :65.
- `doctrine/madchen-manual.md`: the purse promise :49, :77.
- `doctrine/atlantis-jungen.md` (501 lines): darkness :62-68, seizure :74-85, rites :127-129, mission board :152-217, patronage :189-193, vice :219-241, Zersetzung :249, torture audience :301-315, graduation :361-365.
- `doctrine/jungen-manual.md`: the 30 denarii :86.
- `src/game/madchenOperations.ts` (803 lines) read end to end — constants :29-37, table :51-108, victory/satiation :207-243, heat decay :254-269, bloodlust :289-341, readiness :357-390, perform :403-481, strike table :488-551, familicide :568-639.
- `src/game/madchenExecutions.ts`: classes :43-71, readiness :170-194, effects :210-214, perform :221-280, strike :370-455.
- `src/game/madchenEngine.ts`: graduation reward :24-28, award :104-140. `src/game/madchenTraining.ts`: gate :108-111, silence bonus :141-145.
- `src/game/madchenRampage.ts`: :149-189. `src/game/madchenBloodRites.ts`: :30, :56-61, :278-338.
- `src/game/jungeTargetOps.ts` (589 lines): table :94-119, `jungeStrike` :455-589.
- `src/game/jungenEngine.ts`: reward :37, graduation :146-151, award :199-226, `performJungenRite` :291-369, psychiatrist :405-464.
- `src/game/jungenMissionBoard.ts` (1092 lines): constants :57-89, methods :131-201, perks :210-226, reward bands :356-381, bid weights :488-497, queue :609-638, board :646-676, lock :684-695, canServe :708-730, outcome roll :752-805, outbid :815-856, settlement :881-1091.
- `src/game/strategyEngine.ts`: graduation :4029; cycle order :4829-4835. `src/game/deedsEngine.ts`: `recordDeed` :37-59.
- `src/App.tsx`: strikeCine :589, zersetzung3D :571; handlers :3836-4006; mounts :5315-5318.
- `src/components/MadchenStrikeCinematic3D.tsx`: own scene/camera :95-100, timers :59-72. `src/components/SchoolStrikePanel.tsx`: :48-53, :189, :247-248. `src/components/MadchenOperationsPanel.tsx`: :113, :226-280, :282-291, :315.
- Grep checks: no reader of `heirJungenHeat` outside the board, the UI display and `jungeTargetOps`; no consumer of `blind_eye` / `keep_post` / `indulgence` outside the board and the type; no reader of `patronFavours` other than the board and the save normaliser.
- `docs/gamedev-team/wave-117/00-brief.md:36` names the arena choreography (`CombatArena3D`, `arenaFinisher.ts`, `arenaHumiliation.ts`) that a staged deed could reuse; this seat did not read those 8964 lines; the staging finding rests on the App wiring and the overlay, not on the arena's internals.
- Out of this seat's angle: full opportunity cost of the two schools (seat 16, `docs/gamedev-team/wave-117/00-brief.md:78`), and 3D architecture and choreography (seats 06 and 08). This report touches staging only where the deed is settled.
- `unverified`: no browser session and no save/reload run were made from this seat; every player-facing claim is a code reading. The downstream worth of `owedFavors` beyond the board (consumed in `src/game/livingWorld/characterAgency.ts:369-399`, `src/game/civicRolesEngine.ts:285,490`) was not traced to a price.

## Findings

### 1. The quiet ladder has a price list but no purse — coin only ever leaves the Mädchen

- The table matches doctrine: sabotage 45 DA / 15 bloodlust (`src/game/madchenOperations.ts:51-108`; `doctrine/atlantis-maedchen.md:41-45`), bombing 90 / 25, assassination 150 / 40.
- Four further rungs are defined there (kidnapping 70, arson 80, garrison_turn 120, spectacle_execution 140) and all seven are rendered (`src/components/MadchenOperationsPanel.tsx:226-280`); the doctrine prints three. Only three are chained (`src/game/madchenOperations.ts:376-378`); the other four open on Elite alone.
- On success the result changes nation stability, infiltration, garrison and (for assassination) the Regulator's survival only (`src/game/madchenOperations.ts:442-449`, `:463-466`). The single dinarii write is `campaign.dinarii - def.cost` (`src/game/madchenOperations.ts:437`) — there is no payout line anywhere in `performMadchenOperation`.
- The only inflow is the graduation purse: 30 DA and 5 crowd favour (`src/game/madchenEngine.ts:26-28`, paid in `src/game/madchenEngine.ts:104-140`). Doctrine promises 'the purse and the glory are yours' at Elite (`doctrine/madchen-manual.md:49`) and 'a purse that never runs empty' (`doctrine/madchen-manual.md:77`). Forty-five denarii for the first sabotage is more than that purse. After graduation the purse empties, not never.
- Chain arithmetic: sabotage 45 + bombing 90 + assassination 150 = 285 DA, roughly nine and a half graduation purses; the last rung alone is five. Nothing on the ladder funds the next rung.

| Rung | DA | Bloodlust | Purse paid on success |
| --- | ---: | ---: | ---: |
| Sabotage | 45 | 15 | 0 |
| Bombing | 90 | 25 | 0 |
| Assassination | 150 | 40 | 0 |
| Kidnapping / arson / garrison_turn / spectacle_execution | 70 / 80 / 120 / 140 | 20 / 22 / 30 / 45 | 0 |

- Consequence: the quiet ladder is a nation-weakening sink bought with arena money and other treasury income. Nothing on the ladder itself funds the next rung; an assassination needs 150 DA from outside the school. The 'purse' is a price the house charges, not a wage it pays, and the manual's promise reads as broken.

### 2. Bloodlust is fed by the calendar and the die, not by the sand

- Doctrine: it 'rises when she wins ... a little less each time after' and 'every later win adds eight' (`doctrine/atlantis-maedchen.md:28`, `:35`); the Dossier's remedy when a rung is short only on bloodlust is 'further victories on the sand, each one worth eight' (`doctrine/atlantis-maedchen.md:55`).
- Code: `const delta = firstBlood ? MADCHEN_FIRST_BLOOD_GAIN : -MADCHEN_VICTORY_SATIATION;` (`src/game/madchenOperations.ts:217`) — first blood +22 (leaving 7 after a 15-bloodlust sabotage, which matches doctrine :47), every later arena win **−8**, with a comment explaining that later wins 'sate the hunger' (`src/game/madchenOperations.ts:214-215`).
- What actually feeds the ladder: `stepMadchenHunger` adds 6–12 per cycle once first blood is drawn (`src/game/madchenOperations.ts:324-341`), called every cycle from `src/game/strategyEngine.ts:4829`; and `rollMadchenBloodlust` adds 6–12 on a free die roll (`src/game/madchenOperations.ts:289-316`) with no per-cycle gate.
- The panel tells the player so: 'Her hunger rises with each cycle — the arena only eases it' (`src/components/MadchenOperationsPanel.tsx:288`). That is the code's rule, not the doctrine's.
- Consequence: the arena is not the ladder's engine — it is the ladder's brake. A player who keeps winning on the sand drifts away from the 90 needed for the rampage; a player who waits four or five cycles, or clicks the die a few times, arrives without fighting. The 'win a victory to top up' remedy is inert at best and negative at worst.

### 3. The odds run backwards: the exact blood price is the best chance, extra bloodlust and heat are penalties

- Doctrine: 'The chance of success rises with her bloodlust and cools with her heat' (`doctrine/atlantis-maedchen.md:47`).
- Code: `excess = Math.max(0, madchenBloodlust(heir) - def.bloodCost)` and `def.baseChance - excess * 0.004 - madchenHeat(heir) * 0.002` plus the veil and silence bonuses (`src/game/madchenOperations.ts:383-388`), clamped 0.15–0.95. The same penalty shape is used for the strike palette (`src/game/madchenExecutions.ts:403-408`) and the execution classes (`src/game/madchenExecutions.ts:191-192`).
- Measured from the printed constants:

| Rung | Base chance | At exact blood cost | At higher bloodlust | At heat 79, exact cost |
| --- | ---: | ---: | ---: | ---: |
| Sabotage (15) | 0.62 | 0.62 | 0.48 at 50; 0.28 at 100 | 0.462 |
| Bombing (25) | 0.52 | 0.52 | 0.42 at 50 | 0.362 |
| Assassination (40) | 0.42 | 0.42 | 0.34 at 60; 0.22 at 90 | 0.262 |

- Derivation: chance = base − (bloodlust − cost) × 0.004 − heat × 0.002 (`src/game/madchenOperations.ts:383-388`). Only the silence drill bonus (`src/game/madchenTraining.ts:141-145`) and the Chancery veil offset it; the 0.15–0.95 clamp almost never binds because the highest base is 0.62.
- Consequence: the rational play is to spend down to the rung's exact cost before every attempt; banking toward Ravenous or Berserk makes every rung worse. That collides with the two tier-gated strikes, which need bloodlust ≥25 to humiliate and ≥95 to assassinate (`src/game/madchenOperations.ts:488-551`) — there bloodlust is a threshold, while for the quiet ladder it is a surcharge.

### 4. Heat binds the Mädchen at 80; the Junge heat ledger is written, shown, never read and never cools

- Mädchen: readiness refuses at heat ≥80 with the reason 'each cycle cools 8 heat' (`src/game/madchenOperations.ts:379`); `decayMadchenHeat` removes 8 per cycle (`src/game/madchenOperations.ts:254-269`), called in the cycle chain at `src/game/strategyEngine.ts:4835`. A failed attempt adds 14 heat (`src/game/madchenOperations.ts:426-428`), as doctrine says (:47).
- Junge inputs: heat is added at `src/game/jungeTargetOps.ts:519` (success: method heat; failure: failHeat 6 or 10) and at `src/game/jungenMissionBoard.ts:1015-1017` (clamped 0–100, after the silence discount at `src/game/jungenMissionBoard.ts:933`). `heirJungenHeat` is only read to compute the next heat and for display (`src/game/jungenBoardUi.ts:307`).
- Junge gates that exist: the board lock is enrolled + Elite only (`src/game/jungenMissionBoard.ts:684-695`); `jungenMissionCanServe` never looks at heat (`src/game/jungenMissionBoard.ts:708-730`); `resolveJungenMission` never checks it (`src/game/jungenMissionBoard.ts:881-1091`); `jungeStrike` never checks it (`src/game/jungeTargetOps.ts:455-589`).
- Junge cooling that exists: none. The cycle hook calls only `stepJungenTraining` and `checkJungenShadowSeizure` (`src/game/strategyEngine.ts:4833`); a grep for any subtraction from `jungen.heat` found no writer.
- Consequence: a Junge at heat 100 is exactly as free to work as one at 0, forever. The heat line the board prints (`src/game/jungenBoardUi.ts:307`) is noise; the ceiling of 100 (`src/game/jungeTargetOps.ts:45`) is a clamp with no consequence. The symmetry the constants' comment claims ('the same ceiling the Mädchen heat ledger uses', `src/game/jungenMissionBoard.ts:65`) is only a ceiling, not a lock.

### 5. The mission board is the only positive-sum loop — and the queue makes the second petition cost money

- Payouts: authority_official 70–130 DA + favour + silence + perks; authority_private 20–50; council_rival 80–150; neighbour_dispute 30–70 (`src/game/jungenMissionBoard.ts:356-381`).
- Settlement pays pro-rata by broken/total for dinarii, favour and silence, perks only on a full clear (`src/game/jungenMissionBoard.ts:921-927`); `dinariiAfter = dinarii + paid.dinarii - hireCost` (`src/game/jungenMissionBoard.ts:1083`). `hire_actors` costs 25 DA per target and targets number 2–4 (`src/game/jungenMissionBoard.ts:172-181`, `:539-543`).
- 'Silence' is a second currency: it is both a bid field and the heat discount `netHeat = max(0, grossHeat - paid.silence)` (`src/game/jungenMissionBoard.ts:933`), the only brake on the dead-end heat above.
- Queue economics: the bid score is dinarii + favour×25 + silence×10 + perks×40 (`src/game/jungenMissionBoard.ts:488-497`). Only the leading offer can be served (`src/game/jungenMissionBoard.ts:721-728`).
- Resolution does **not** remove the offer from the board (`offers: boardNow.offers`, `src/game/jungenMissionBoard.ts:1064`), and the sort never filters resolved offers (`src/game/jungenMissionBoard.ts:614-616`). So after the leader is answered it stays at `queue[0]`, and every other petition is still refused until the player pays the shortfall to jump it (`src/game/jungenMissionBoard.ts:830-842`).
- The sweetener is booked permanently into the offer's bid (`src/game/jungenMissionBoard.ts:838`) and is pure cost to the player: it buys a place in the queue, not a higher payout. Answering two petitions in one cycle therefore costs the jump price for the second; the board flows less like 'first come, first served' than 'pay to be served at all'.
- Two reward components do not settle. Perks are appended to the board record (`src/game/jungenMissionBoard.ts:1038`) and only ever read back for the card label (`src/game/jungenMissionBoard.ts:737-739`); no system consumes `blind_eye`, `keep_post` or `indulgence` outside the board and the type (`src/game/types.ts:659`).
- Patron favour is booked to a living patron's `relationship.owedFavors` (`src/game/jungenMissionBoard.ts:1003`) — a real credit elsewhere — but when the patron is a seeded fallback it goes to `patronFavours` (`src/game/jungenMissionBoard.ts:1010`), which only round-trips through the board and the save (`src/game/jungenMissionBoard.ts:990`, `:1067`).
- Both still carry 40 and 25 weight in the bid, i.e. they raise the price of jumping the queue without paying that price back in full.

### 6. The two Junge blades are loss leaders bought in coin and paid in darkness

- `jungeStrike` requires a Junge · Elite (`src/game/jungeTargetOps.ts:463-472`), permits one strike per target per cycle (`src/game/jungeTargetOps.ts:481-489`), charges before the roll (`src/game/jungeTargetOps.ts:506`) and seeds the roll per cycle (`src/game/jungeTargetOps.ts:500-502`).
- Zersetzung costs 60 DA at 55% and inflicts 40 trauma; torture costs 90 DA at 50% and kills (`src/game/jungeTargetOps.ts:94-119`). No dinarii line exists in the result other than the charge (`src/game/jungeTargetOps.ts:506`).
- What the strike buys: darkness, a deed and — on a landed strike — the automatic sealing of the next rite with the real target (`src/game/jungeTargetOps.ts:553-562`).
- So the 'paid' version of a rite costs 60–90 DA at a coin-flip, while the free version is a click (finding 7). The board pays 20–150 DA per petition; a single zersetzung strike eats most or all of the average petition's dinarii for a strike that pays none back.

### 7. Fencing the deed: success-only records, notoriety-only settlement, a free rite written into the same ledger

- `recordDeed` appends a deed and recomputes notoriety from the deed list; it touches no coin (`src/game/deedsEngine.ts:52-57`). That is the whole settlement of a sealed deed: notoriety and a briefing line, no purse.
- Deeds are booked on success only: the quiet rungs record inside the success branch (`src/game/madchenOperations.ts:462-475`); the strike records after a landed roll (`src/game/jungeTargetOps.ts:554`); the mission board records one brand deed for the petition and an extra torture deed when escalated (`src/game/jungenMissionBoard.ts:962-965`).
- Failed attempts do stay in the operations list (`src/game/madchenOperations.ts:456`, recorded before the branch) and in mission outcomes, but they never become deeds. Doctrine's ledger 'records every work' (`doctrine/atlantis-maedchen.md:51`) is true of the operations list and false of the deed ledger.
- The free rite is the sharpest case. `performJungenRite` defaults its proof to `{}` (`src/game/jungenEngine.ts:295`), fills a missing target with the boy himself (`src/game/jungenEngine.ts:325-345`) and writes an operation record with `success: true` (`src/game/jungenEngine.ts:347`) for a click that costs nothing, rolls nothing and adds only darkness (`src/game/jungenEngine.ts:339`, `:362`). App calls it with no proof at all (`src/App.tsx:3932`).
- A rite performed that way is a deed written without a victim; the ledger cannot tell it from the 60–90 DA strike that supplies a real proof. Four such clicks plus four drills are the whole Junge road to Elite — zero DA — and graduation then pays +30 DA (`src/game/jungenEngine.ts:206-214`).

### 8. The purse latch leaks: the rampage grants Elite without the drill gate and without the 30 DA

- Doctrine: the Elite mark is given only when four drills are complete and all four bloods are taken, and 'the purse is paid once, under a latch' (`doctrine/atlantis-maedchen.md:57`).
- `runMadchenRampage` graduates a girl at bloodlust ≥90 and `completed >= 3` (`src/game/madchenRampage.ts:149-189`, eligibility `:157-159`) by setting `graduated: true, completed: 4` directly (`src/game/madchenRampage.ts:167-184`).
- It does not call the training gate — one discipline at level 4 and all four bloods (`src/game/madchenTraining.ts:108-111`) — and it does not pay the 30 DA / 5 crowd favour (`src/game/madchenEngine.ts:104-140`), as its own comment concedes ('no separate graduation purse', `src/game/madchenRampage.ts:165-166`).
- Consequence: the cheaper road to Elite is the one that skips both the drill requirement and the only purse. A player who takes the rampage can never collect the 30 DA. Doctrine's latch holds for the Elite label and fails for the purse.

### 9. The staging gap is an economics gap: the deed is charged where it can be clicked, never where it could be seen

- Two Mädchen verbs open the 3D stage: the execution handler and the quiet-operation handler both build a scene and call `setStrikeCine` (`src/App.tsx:3842-3843`, `:3880-3881`), mounted as an overlay (`src/App.tsx:5315`). That overlay builds its own scene and camera (`src/components/MadchenStrikeCinematic3D.tsx:95-100`); it is not the world viewport and does not travel to an actor.
- The other verbs are charged and settled with a toast only: the strike palette (`src/App.tsx:3885-3897`), the Junge strike (`src/App.tsx:3913-3927`), the Junge rite (`src/App.tsx:3929-3944`) and the board resolution (`src/App.tsx:3992-4006`). `Zersetzung3D` is reached from a Polity propaganda button (`src/App.tsx:3486`), not from a Junge strike.
- The economy hook: the deed is fenced to notoriety, not to a scene, and the player pays 45–150 DA (or 60–90 for a strike) before seeing anything but a toast.
- Binding the settlement to a staged, skippable deed in the world viewport would make the price legible and the fence visible — the arena's finisher and humiliation choreography already exists for it (`docs/gamedev-team/wave-117/00-brief.md:36`).

## Wave-2 task

### Settle the purse at the fence: pay the Mädchen rung on its sealed deed, charge the Junge rite, and make heat and bloodlust bind

Economy-only lane over `src/game/madchenOperations.ts`, `src/game/madchenEngine.ts`, `src/game/madchenRampage.ts`, `src/game/jungenEngine.ts`, `src/game/jungeTargetOps.ts`, `src/game/jungenMissionBoard.ts` and the two panels. Scope:

1. A quiet rung pays a purse on success, booked beside `recordDeed` at `src/game/madchenOperations.ts:462-475`, so the 30 DA graduation purse is not the ladder's last inflow.
2. `recordMadchenArenaVictory` adds +8 bloodlust for every later win (`src/game/madchenOperations.ts:217`), as `doctrine/atlantis-maedchen.md:35` and `:55` say.
3. Drop the excess-bloodlust surcharge in `src/game/madchenOperations.ts:383-388` (and the two copies at `src/game/madchenExecutions.ts:191-192`, `:403-408`) so higher bloodlust helps, and update the panel text at `src/components/MadchenOperationsPanel.tsx:282-291`.
4. Give Junge heat the Mädchen rule: lock the board and both strikes at heat 80 and cool 8 per cycle in the `src/game/strategyEngine.ts:4833` chain.
5. Charge a rite: `performJungenRite` accepts only a landed target proof plus its cost, and the rampage path settles the missed graduation purse so no road to Elite skips it.
6. Make board perks, fallback `patronFavours` and the resolved offer's queue position settle honestly — either a consumer and a queue that skips resolved offers, or removed from the bid weights (`src/game/jungenMissionBoard.ts:488-497`).

Acceptance: unit tests for each number; the panel copy restates the new odds and heat rule; no save-shape break.

## Confidence

- **High** that the code does what this report says: the cited functions were read end to end and the percentages are arithmetic from the printed constants and formulas.
- **High** on the queue and deed findings: the resolution keeps the offer list (`src/game/jungenMissionBoard.ts:1064`) and the sort keeps resolved offers (`src/game/jungenMissionBoard.ts:614-616`), so the leader remains blocking.
- **Medium** on the design prescription in the Wave-2 task: whether a rung should pay coin, and how much, is a synthesis choice; the task states the direction, not a balance table.
- **Unverified**: no browser or save/reload run from this seat; reachability of a foreign target and the panel's actual enablement were read from code (`src/components/MadchenOperationsPanel.tsx:187-198`), not observed. The worth of `owedFavors` downstream was not traced to a price. The arena choreography reuse was not audited here (seats 06 and 08 own it).

Only file written is this report. No app/tests/git changes.
