# Wave 87 — Crime Economics Review

**Seat 12 of 18 · Wave 87 · review-only.**

**Question:** *does crime / vice pay?* Illicit sources and sinks — vice, Zersetzung, poisons, gambling, corruption, slave trade.
**Scope guard:** not macro treasury/trade (seat 16), not substance pharmacology (seat 13), not propaganda (seat 15), not Zersetzung operations (seat 14).

## Verdict

**NO — not closed. Crime still pays too well, and Wave 87 added two fresh ways to make it pay. One new ladder is a dead end.**

- **Corruption is the best-paying trade.** A 200 DA bribe cuts heat 25 and pays a +80 Ethical Score bonus through the tithe path
  ([viceEngine.ts:689-704](../../../src/game/viceEngine.ts#L689-L704), [titheEngine.ts:20](../../../src/game/titheEngine.ts#L20)).
  Embezzling any sum costs a flat −4 ethics and any 1 DA investment gives +1 Dominance
  ([financeEngine.ts:254-295](../../../src/game/financeEngine.ts#L254-L295)).
- **Annuities beat one-off crimes.** The Spy Handler (280 DA) pays 34–76 DA every cycle forever, mean 55, ~5-cycle payback
  ([operativeEngine.ts:251-262](../../../src/game/operativeEngine.ts#L251-L262), [:359-372](../../../src/game/operativeEngine.ts#L359-L372)).
  A workRate-100 slave yields 7 DA/cycle, and the `all_reduced` ration policy costs 1 with no health effect.
- **Gambling still gives a price the track does not believe.** Race win odds read only `speed − avgSpeed`, are floored at 1.3×,
  and `race.bets` is append-only with no aggregate cap ([raceEngine.ts:1173-1189](../../../src/game/raceEngine.ts#L1173-L1189)).
- **New — Mädchen heat only goes up.** Two complete cells (sabotage 4 + bombing 10 + assassination 25 = 39 each) leave heat 78.
  The next successful sabotage (+4) reaches 82, and the ≥80 lock refuses every later operation for the rest of the campaign.
  Nothing in `src/game` or `src/components` decrements Mädchen heat, though the refusal copy says "until the Vigiles forget"
  ([madchenOperations.ts:18](../../../src/game/madchenOperations.ts#L18), [:176](../../../src/game/madchenOperations.ts#L176),
  [:220-222](../../../src/game/madchenOperations.ts#L220-L222)).
- **New — census fraud pays twice.** From clean heat the 60 % "low" filing produces heat 40, below the 50 audit threshold,
  so the first under-declaration is never examined. When an audit finally fires the fine is capped at 200 while the 5 % levy is
  uncapped: at assessed 100,000 the low filing saves 2,000, the audit costs 200 and the class drop 5→4 still clears every office
  minimum ([censusEngine.ts:211-222](../../../src/game/censusEngine.ts#L211-L222), [:343-350](../../../src/game/censusEngine.ts#L343-L350),
  [financeEngine.ts:34](../../../src/game/financeEngine.ts#L34)).
- **What is genuinely closed:** the vice buy/sell round trip is priced and slippage-aware; the Stewards' Inquiry refunds the whole
  side book after any intervention; the auction resale cap stops slave flipping; a census audit resets heat, strikes a class and can
  vacate the seat. These hold — see *What is already strong*.

**In one sentence:** the rational criminal buys a Spy Handler, a workRate-100 slave, a racing ticket, a bribe — and never touches a lab, because the lab carries heat and the bribe refunds it.

### The crime ledger at a glance

| Loop | Wave 87 state | Where |
|---|---|---|
| Bribe the vice regulators | Open — +80 ethics AND −25 heat | CE87-01 |
| Embezzle / invest | Open — flat fees, scale-free arbitrage | CE87-02 |
| Mädchen operations | New — heat lock after two kills, no way down | CE87-03 |
| Census low filing | New — heat 40 < audit threshold 50 | CE87-04 |
| Census audit | New — 200 DA fine cap vs uncapped levy | CE87-05 |
| Spy Handler | Open — 280 DA → ~55 DA/cycle forever | CE87-06 |
| Slave annuity | Open — 7 DA/cycle, free reduced rations | CE87-07 |
| Race tote | Open — speed-only odds, no stake cap | CE87-08 |
| Vice raid | P2 — −12 heat, +3 suspicion, nothing else | CE87-09 |
| Comfort district | P2 — 20–45 DA/cycle for −1 ethics | CE87-10 |

### Wave-19 queue → Wave 87 status

| Wave-19 item | Status now |
|---|---|
| CE-01 bribery ethics inversion | **Open** → CE87-01 (doctrine ruling still pending) |
| CE-02 flat embezzlement ethics | **Open** → CE87-02 |
| CE-03 Spy Handler annuity | **Open** → CE87-06 |
| CE-04 race tote mispricing | **Open** → CE87-08 |
| CE-05 slave annuity | **Open** → CE87-07 |
| CE-06/07 Zersetzung / sleepers bulk pricing | Not re-audited this wave (seat 14's ground) |
| CE-08 arena live-book edge | Not re-audited this wave (seat 13's ground) |
| CE-09 comfort district passive take | **Open** → CE87-10 |
| CE-10 `gambling_addict` brand from any debt | **Open** → CE87-11 |
| Wave 19's Wave-2 task | Never implemented; LEARNINGS still lists crime economy in the open queue |

## Evidence inspected

- Docs: `CLAUDE.md`; `docs/gamedev-team/README.md`; `docs/gamedev-team/LEARNINGS.md` (crime entries + tail);
  `docs/arena-breeding-gambling.md` §I–§IV and §VII (60 DA entry, 10–1000 opening wager, Stewards' Inquiry);
  `docs/finance-engine.md` §8.10 (the −4 Ethical / +3 Shadow / +1 Ethical Debt row); `docs/servitude-and-the-slaver.md`;
  `docs/zersetzung-and-propaganda.md`; `docs/office-practica.md` (grep: no bribery/laundering mechanic);
  `docs/gamedev-team/wave-19/12-crime-economics.md` (prior CE-01…CE-10, 169 lines);
  `docs/gamedev-team/wave-87/15-propagandist.md` (format only).
- Source read: `src/game/viceEngine.ts` (all 704 lines, with `titheEngine.ts` for the tithe maths);
  `financeEngine.ts:248-336` plus its census-tributum block; `censusEngine.ts:44-62, 163-224, 338-430`;
  `madchenOperations.ts` (all 263 lines); `chanceryVeil.ts` (veil constants + exposure);
  `operativeEngine.ts:30-80, 207-263, 359-372`; `raceEngine.ts:1120-1201, 1500-1620`;
  `slaveEconomyEngine.ts:40-80, 132-210, 342-380`; `polityEngine.ts:2285-2324`; `deedsEngine.ts:69-77`;
  `types.ts:61-83` (`DeedKind`); `App.tsx:3281-3291`.
- Tests read only: `financeEngine.test.ts:68-85, 121-123`; `censusEngine.test.ts:356-361` (T13);
  `deedLaundering.test.ts` (head).
- Greps: `vice|corruption|wager|launder|bribe|slave|heat` over `src/game` and `src/components`;
  `imperialSuspicion` consumers; `DeedKind` / `computeNotorietyFromDeeds`.
- Commands actually run: `git log --oneline -20`, `git show --stat ba28d8e`, `grep -n`, `sed -n`, `wc -l`, `ls`.
- Deliberately **not** run: `npm test`, `npm run lint`, `npm run build`, any E2E or browser. No app/tests/git writes.

## Findings

| ID | Sev | Evidence (`file:line` or exact copy) | Impact / repro | Recommended fix |
|---|---|---|---|---|
| CE87-01 | P1 | [viceEngine.ts:689-704](../../../src/game/viceEngine.ts#L689-L704): 200 DA through `pragmaticTithe`; [titheEngine.ts:20-25](../../../src/game/titheEngine.ts#L20-L25) rate 0.4 → `titheEthicalGain(200)=80`; line 698 heat −25. | A bribe is a tithe that also cuts heat 25: 200 DA → +80 Ethical Score and −25 heat. A vice player at heat 60 is at 35 for one click and richer in virtue. Stacks to the +100 clamp (3 bribes = 600 DA). | Give bribery its own ethics sign (0 or negative) or price the heat cut at the avoided penalty; needs the lead's doctrine ruling recorded as outstanding in LEARNINGS.md. |
| CE87-02 | P1 | [financeEngine.ts:268-270](../../../src/game/financeEngine.ts#L268-L270) `ethicalScore −4`, shadow +3, ethicalDebt +1 for any amount; [:290](../../../src/game/financeEngine.ts#L290) dominance +1 for any amount. | One `transferToPersonal(c, 100000)` moves the whole fiscus for −4 ethics. Then 100 × `transferToImperial(c, 1)` = +100 Dominance for 100 DA. Flat fees make scale-free arbitrage the optimal play. | Scale the ethics charge and the dominance reward with the amount (rounded, clamped); keep the existing positive/insufficient guards. |
| CE87-03 | P1 | [madchenOperations.ts:176](../../../src/game/madchenOperations.ts#L176) `madchenHeat(heir) >= MADCHEN_OPERATION_HEAT_LOCK`; [:220-222](../../../src/game/madchenOperations.ts#L220-L222) heat +25/+10/+4 success, +14 fail; [:18](../../../src/game/madchenOperations.ts#L18) lock 80. Grep: no decrement. | Two full cells = 78 heat; a third sabotage +4 → 82 → every later operation refused with "Heat is too high. Let her lie low in the arena until the Vigiles forget." There is no lie-low path: the ladder dies for good after two kills and the message is a lie. | Add a heat decay (per quiet cycle, or a paid lay-low action that forfeits an arena bout) so a locked cell can come back under 80. |
| CE87-04 | P1 | [censusEngine.ts:211-222](../../../src/game/censusEngine.ts#L211-L222): `lowHeat = min(60, round(100*(assessed−declared)/assessed))` → 40 for LOW; base 0; [:56](../../../src/game/censusEngine.ts#L56) threshold 50; [:420](../../../src/game/censusEngine.ts#L420) audit only at heat ≥ 50. | Assessed 100,000 → declared 60,000 → pays 3,000 instead of 5,000, heatAfter 40, and the next cycle does not audit. Class stays 5 (60,000 ≥ 8,000 top threshold). First fraud is free: +2,000 DA. | Audit any deliberate LOW filing: add ≥50 heat for choosing low (e.g. `Math.max(50, lowHeat)`), or treat any declaration under 90 % as flagged. |
| CE87-05 | P1 | [censusEngine.ts:343-350](../../../src/game/censusEngine.ts#L343-L350): `fine = clamp(round(0.5*shortfall), 0, 200)`; class −1; seatLost only if `struckClass < minClass`; [financeEngine.ts:34](../../../src/game/financeEngine.ts#L34) rate 0.05 uncapped. | A second low (heat 30+40=70) is audited next cycle: fine 200 on a 40,000 shortfall, class 5→4 — still every `CENSUS_OFFICE_MIN_CLASS` (rank 7 needs 4). Over two filings: save 4,000, pay 200 → +3,800; at 1,000,000 wealth the saving is 400,000 and the fine still 200. | Make the fine proportional to the levy avoided (uncapped or a much higher cap) and/or make one audit strike two classes; a 200 cap is not a deterrent at any class above the first. |
| CE87-06 | P1 | [operativeEngine.ts:34](../../../src/game/operativeEngine.ts#L34) cost 280; [:74](../../../src/game/operativeEngine.ts#L74) effectiveness 4 + cycle%7; [:251-262](../../../src/game/operativeEngine.ts#L251-L262) intel `round(10 + eff*6 + cycle%7)` paid into dinarii; [:359-372](../../../src/game/operativeEngine.ts#L359-L372) runs every cycle. | 280 DA then 34, 41, 48, 55, 62, 69, 76 … mean 55/cycle for the rest of the campaign — payback in ~5 cycles. No upkeep, exit, failure roll or nation loss. It is an annuity, not an operation. | Charge a per-cycle upkeep or a success roll, or make it one-shot; at minimum cap the mission count. |
| CE87-07 | P1 | [slaveEconomyEngine.ts:59-69](../../../src/game/slaveEconomyEngine.ts#L59-L69) income 2+floor(workRate/20), reduced food 1; [:167-210](../../../src/game/slaveEconomyEngine.ts#L167-L210) policy sets rations with no health change; [:149](../../../src/game/slaveEconomyEngine.ts#L149) only the `eat_less` discipline charges −4 health. | A workRate-100 slave yields 7 DA/cycle; `setSlaveRationPolicy('all_reduced')` drops its food to 1 with no health cost → net 6 DA/cycle forever. The ration-policy button is strictly better than the discipline command, and the annuity never ends. | Give reduced rations a recurring health drift (or the same −4) so the cheaper ration is a real trade; cap the workRate→income slope. |
| CE87-08 | P1 | [raceEngine.ts:1173-1177](../../../src/game/raceEngine.ts#L1173-L1177): `baseOdds = 2.2 − (speed−avgSpeed)/60`, win `max(1.3, baseOdds)`; [:1181-1189](../../../src/game/raceEngine.ts#L1181-L1189) appends every ticket, no count/total cap; stake clamp 10–500. | The price sees only speed; a heavy favourite is floored at 1.3× though the sim is beaten only by noise (0–8 per segment). Tickets are append-only, so a sure favourite can be backed repeatedly. Wave-19 replay: 96.5 % favourite at 1.89×, EV 1.83× (not re-run this wave). | Price win odds from the simulated win share (Monte Carlo over the same loop) and cap aggregate open stake or tickets per race. |
| CE87-09 | P2 | [viceEngine.ts:256-263](../../../src/game/viceEngine.ts#L256-L263): at heat ≥ 70 → suspicion +3, heat −12, briefing "The vice economy is drawing heat. A regulator raid is becoming likely." | The "raid" is a −12 heat rebate and +3 suspicion — no fine, lab seizure, dealer loss or stock loss. A lab adds +3 heat/cycle, so the same raid recurs. Enforcement has no teeth beyond a shared suspicion meter. | Make the raid a real event: a fine, a closed lab, seized stock or lost dealers; print the receipt. |
| CE87-10 | P2 | [viceEngine.ts:144-147](../../../src/game/viceEngine.ts#L144-L147) comfort district 20 + round(crowdFervor/4) DA/cycle; [:253](../../../src/game/viceEngine.ts#L253) ethics −1/cycle; [:146](../../../src/game/viceEngine.ts#L146) playerAddiction +1. | 20–45 DA/cycle for 1 ethics: 200 DA of bribery (CE87-01) buys 25 cycles of moral cover. The district is a passive money printer with a token stain. | Price it by the heat it adds (see CE87-09) or scale the ethics cost with the take. |
| CE87-11 | P2 | [financeEngine.ts:322-333](../../../src/game/financeEngine.ts#L322-L333): `debtCrisis` at personalDebt > 400 for 2 cycles → recordDeed `gambling_addict`, "Amassed ruinous personal debt from gambling." | The gambler's brand is written for any personal debt (borrowing for a census high filing, ordinary borrowing) — the label lies about the cause, and a real gambler's debt gets the same brand at no extra stage. | Record the brand only when gambling wagers caused the debt, or rename the deed to a cause-neutral `debtor`. |
| CE87-12 | P2 | [polityEngine.ts:2292-2324](../../../src/game/polityEngine.ts#L2292-L2324) `NEW_IDENTITY_COST` 300, clears only `torture`, `execution`, `harsh_punishment`; [types.ts:61-83](../../../src/game/types.ts#L61-L83) `DeedKind` has 22 kinds. | The only laundering mechanic wipes 3 of 22 brands; `assassination`, `zersetzung`, `gambling_addict`, vice heat and imperial suspicion all survive the 300 DA identity. It is a Torturer's amnesty, not a criminal's fresh start. | Document it as a Torturer amnesty, or add a costed general «new identity» that clears one chosen brand and heat while adding suspicion risk. |
| CE87-13 | P2 | [viceEngine.ts:50-54](../../../src/game/viceEngine.ts#L50-L54), [:179-182](../../../src/game/viceEngine.ts#L179-L182), [:196-197](../../../src/game/viceEngine.ts#L196-L197), [:424-434](../../../src/game/viceEngine.ts#L424-L434): player consumption −2 ethics, +8 addiction; addiction never falls; only withdrawal energy at dealers 0; treatment 150 DA for −35. | The sovereign's own habit has no upside and no decay; the only cost is an energy drain that fires only when dealers fall to 0. The player-as-addict is an economic pure loss — not a playstyle. | Leave to seat 13's pharmacology review: either give the habit a buff or delete the temptation; in economics terms it is a closed, non-paying loop. |

**What is already strong — keep this.**

- The vice round trip is priced with slippage: `buySubstance` charges the average of pre/post `streetPrice`,
  `sellSubstance` uses the 0.72 spread plus per-unit ethics ([viceEngine.ts:281-378](../../../src/game/viceEngine.ts#L281-L378));
  the 0.6–2× band is clamped.
- The Stewards' Inquiry is the best closure in the dark economy: any dose, sabotage or bought hazard voids the side book
  and refunds every ticket ([raceEngine.ts:1516-1518](../../../src/game/raceEngine.ts#L1516-L1518), [:1991](../../../src/game/raceEngine.ts#L1991)).
- The slave auction resale cap (59 DA, [slaveEconomyEngine.ts:43-55](../../../src/game/slaveEconomyEngine.ts#L43-L55))
  deliberately stops buy-60/sell-59 flip money; that is the right kind of guardrail.
- The census audit is legible: heat resets, a class is struck, a seat can be vacated, and the docket states the tier
  ([censusEngine.ts:341-370](../../../src/game/censusEngine.ts#L341-L370)).
- Every vice transition is clamped and NaN-repaired; invalid amounts and insufficient funds are refused before charging
  ([financeEngine.ts:260-262](../../../src/game/financeEngine.ts#L260-L262), [viceEngine.ts:281-326](../../../src/game/viceEngine.ts#L281-L326)).
- The new Identity now recomputes Notoriety from the surviving deeds instead of leaving a stale number
  ([deedsEngine.ts:69-77](../../../src/game/deedsEngine.ts#L69-L77), [polityEngine.ts:2318](../../../src/game/polityEngine.ts#L2318)).

### Design constraints for the Wave-2 implementer

- Do not delete the crime: a low-end embezzlement must still sting only a little; scale the *penalty*, not the option.
  Keep `positiveAmount` and the insufficient-fiscus refusal (test `financeEngine.test.ts:121-123` pins that).
- `censusEngine.test.ts:356-361` (T13) asserts that 500 embezzled shows up in `assessCensusWealth`; keep that path intact.
- `financeEngine.test.ts:82` only asserts `ethicalScore < ethicsBefore`; the scaled number will still satisfy it.
  Update the "+1 % Dominance" message when the reward scales.

### Probe arithmetic (read-only derivation from the cited lines, not a test run)

| Loop | Input | Arithmetic | Result |
|---|---|---|---|
| Bribe | 200 DA | 200 × 0.4 | +80 ethics, −25 heat |
| Embezzle | 100,000 DA | flat | −4 ethics, +100,000 purse |
| Invest | 100 × 1 DA | +1 each | +100 Dominance for 100 DA |
| Spy Handler | 280 DA | mean of 34…76 | 55 DA/cycle, ~5.1-cycle payback |
| Slave (workRate 100) | one cycle | 2 + 100/20 | 7 income, —1 reduced food = 6 net |
| Census LOW | assessed 100,000 | 5 % of 60,000 vs 5 % of 100,000 | 3,000 vs 5,000 → save 2,000; heat 40 |
| Census audit | 40,000 shortfall | round(0.5 × 40,000) clamped 200 | fine 200, class 5→4 |
| Mädchen | 2 cells + sabotage | 39 + 39 + 4 | heat 82 → locked (≥80) forever |

## Wave-2 task

**W2-CRIME-ECON-87 — Price the fiscus bridge by the denarius.**

- **Goal:** remove the two flat fees that turn corruption into a scale-free print.
  `transferToPersonal(c, anyAmount)` must charge ethics in proportion to the amount taken, and
  `transferToImperial(c, anyAmount)` must award dominance in proportion to the amount given
  (100 × 1 DA may no longer be 100 dominance).
  Exact curve is the implementer's: e.g. ethics `clamp(round(2 + sqrt(amt)/4), 4, 100)`,
  dominance `max(1, floor(amt/500))`, both clamped. Update the message so it names the real gain.
- **Files:** `src/game/financeEngine.ts:254-295` only (the two functions); `src/game/financeEngine.test.ts` (add a scaling test);
  `docs/finance-engine.md` §8.10 row and the embezzle line in `docs/gameplay-complete-guide.md`;
  `src/game/censusEngine.test.ts:356-361` only if a constant is read there.
- **Acceptance:**
  1. `./node_modules/.bin/tsx --test src/game/financeEngine.test.ts src/game/censusEngine.test.ts` passes.
  2. New pure test: from one valid campaign, `transferToPersonal(c, 5000).state.ethicalScore` is at least 4 deeper than the
     500-DA call's, and 100 × `transferToImperial(c, 1)` yields the same dominance as one `transferToImperial(c, 100)`
     (today it is +100 vs +1).
  3. Refusals still pin: amount ≤ 0, non-finite, amount > fiscus / purse → `ok:false` and state untouched
     (`financeEngine.test.ts:121-123`).
  4. `grep -n "Dominance" src/game/financeEngine.ts` has no remaining hard-coded "+1 % Dominance" message after a scaled amount.
- **Out of scope:** CE87-01 bribe ethics (doctrine ruling still needed), CE87-04/05 census heat and fine (separate one-file pass),
  CE87-03 Mädchen heat decay, CE87-06/07/08 annuities and the tote, any new screen or dashboard, and any new save field.
- **Runner-up:** **W2-CRIME-ECON-88 — the Vigiles forget.** Add a heat decrement for Mädchen operations
  (a `stepMadchen...` call from the cycle, −4 heat per quiet cycle; or an explicit lay-low action that forfeits an arena bout),
  so that after the two-cell 78 → sabotage 82 lock the cell can return under 80. Test in `src/game/madchenOperations.test.ts`:
  heat 82, N quiet cycles → heat < 80 and a sabotage is readied again;
  `./node_modules/.bin/tsx --test src/game/madchenOperations.test.ts` passes.

## Confidence

**high** on the line-level arithmetic and the code paths read here (every number above is derived straight from the cited lines);
**medium** on whether the lead intends the Wave-19 crime economy to stay open (LEARNINGS.md still lists it in the open queue);
**low** on player-facing reachability and copy for the census/madchen surfaces — I read the engine and docket, not a browser.

**Unverified:**

- The Wave-19 race-tote replay (96.5 % favourite at 1.89×, EV 1.83×) was not re-run this wave; the odds lines are unchanged from that read.
- Downstream effects of the +3 `imperialSuspicion` from a vice raid beyond `viceEngine` were not traced through every consumer.
- Whether some UI, event or step outside the greps resets Mädchen heat (grep over `src/game` and `src/components` found none).
- Zersetzung/propaganda bulk pricing (seats 14/15) and substance pharmacology (seat 13) were not re-audited;
  the census and Mädchen paths are the only new-wave additions I checked.
- I did not run the Wave-87 full gate (`npm run wave:check`), any test, lint, build, E2E or browser.

Only file written is this report. No app/tests/git changes.
