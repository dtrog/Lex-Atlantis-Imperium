# Gameplay Optimizer — Balance & Pacing Fixes

## Verdict

The council's three headline claims all reproduced on the pre-tuning tree, and all three are now closed by **constant/data tuning only** — no new meters, no new subsystems, no `types.ts` changes:

1. **Dominance saturated from idling.** Twelve empty cycles took `dominance` 18 → **86**; the milestone (`dominance ≥ 100`) fired by **cycle 16**. All idle gain came from `stepAutonomousPolity` (+5–9/cycle). Now twelve empty cycles reach **41**, and idle drift **stalls permanently at 75** (`IDLE_DOMINANCE_FEAT_ONLY_THRESHOLD`) — past that line only player deeds move the meter. 100 is still reachable through action (dictates, sieges, sleeper strikes, news counters).
2. **Money was free.** A maxed 45-corridor AMS network printed **6,019 DA/cycle** at a **0.82-cycle payback** (122 % ROI) against the dearest sink in the game (Singularity Spire, 1,400 DA). Corridors now pay **50 % upkeep**, **saturate 10 % per extra lane**, and cost **200 DA** to open: the first lane nets 62 DA/cycle (3.2-cycle payback), the 45th nets 12 DA/cycle (16.7-cycle payback), and the whole maxed network clears **~540–599 DA/cycle** (−91 %). The imperial fiscus also pays a per-cycle **standing upkeep** (`financeEngine.imperialUpkeep`): 12-cycle growth fell from **+567 DA** to **+177 DA**, and 40-cycle growth from **+5,038 DA** to **+1,970 DA**.
3. **Both infinite free loops are closed.** Dictate → repeal → re-dictate now **claws back the Dominance** and costs **150 DA per repeal**: 10 free loops used to reach dominance **48** (+3/click forever); now they peak at **21** and cost **1,500 DA**, ending where they started. Sleeper cells now cost **40 DA to wake**, **burn 25 loyalty per operation**, and are **unusable below 30 loyalty**: one cell yields exactly **2 operations / +10 Dominance**, then must be replaced with a **120 DA** plant. No more +5 Dominance per click.

Residual leaks the tuning did **not** address are ranked in *Remaining recommendations* — chiefly autonomous-polity purse income (still ~+500 DA/cycle for idling) and the `dominance < 85` clause that switches off the only evil loss condition.

---

## Income & cost table (real constants, file refs)

### Faucets (per cycle unless one-shot)

| Source | Constant / formula | File ref | Amount |
|---|---|---|---|
| AMS corridor, fleet 1 | gross 138 − 5 % tax 7 − 50 % upkeep 69 | `strategyEngine.ts:2248-2283` | **net 62 DA**, one-shot cost 200 DA |
| AMS corridor, fleet 8 | saturation 1/(1+7·0.10) | same | net 36 DA/lane, total 288 |
| AMS corridor, fleet 20 | saturation 1/(1+19·0.10) | same | net 22 DA/lane, total 440 |
| AMS corridor, fleet 45 | saturation 1/(1+44·0.10) | same | net 12 DA/lane, total **540** |
| AMS Semantic Tax | 5 % of each corridor's saturated gross → `amsTreasury` | `strategyEngine.ts:3135` | 1–7 DA/corridor |
| Imperial fiscus tax | `round(amsTreasury·0.1) + round(dominance/10)` | `financeEngine.ts:172` | 14 DA at start |
| Autonomous polity, purse | 45 % of agent mission net + 20 DA convoys | `polityEngine.ts:1690-1810` | **~+300–520 DA/cycle, idle** |
| Autonomous polity, treasury | mission tax (5 % of reward) | `polityEngine.ts:1712` | ~+15–60 DA/cycle |
| Dominance, autonomous | +1 per completed destabilize/recon/law-draft/audit | `polityEngine.ts:1727-1760` | **up to +6/cycle idle** |
| Dominance, dictates | +1 … +8 per Volumen | `imperialDictates.ts:49-293` | one-shot per law |
| Dominance, sleeper ops | +5 sabotage / +8 terrorize | `strategyEngine.ts:753-760` | finite: 2 ops/cell |
| Dominance, `transferToImperial` | +1 per investment | `financeEngine.ts:156` | unbounded by cash |

### Sinks (what the numbers actually consume)

| Sink | Constant / formula | File ref | Amount |
|---|---|---|---|
| Imperial standing upkeep | `0.5·receipts + 0.2·dominance + 25·occupations + 1·corridor` | `financeEngine.ts:20-45` | 12 DA at start; 69 DA at dominance 90, receipts 100 |
| Corridor upkeep (player side) | 50 % of saturated gross | `strategyEngine.ts:2258` | 69 DA on lane 1, 13 DA on lane 45 |
| Corridor buy-in | `TRADE_ROUTE_COST = 200` | `strategyEngine.ts:2254` | one-shot |
| Dictate repeal | `DICTATE_REPEAL_COST = 150` + Dominance clawback | `strategyEngine.ts:1222-1253` | per repeal |
| Sleeper plant / wake | 120 DA / 40 DA | `strategyEngine.ts:607`, `:588` | per cell / per op |
| Dearest catalogue sink | Singularity Spire, 1,400 DA | `diplomacyEngine.ts:213` | reference cost |
| Dominance win | ≥ 100 → `sovereign_leviathan` epilogue | `strategyEngine.ts:172` | — |

---

## Pacing problems fixed (before / after numbers)

Measured by driving the real exported cycle (`advanceGlobalCycle`) with zero input from `createInitialCampaign` (`magnate`/`justiciar`/`trident`). Scripts were run from `/tmp` with `./node_modules/.bin/tsx`; engines are pure TS.

| Scenario | Before | After |
|---|---|---|
| Idle 12 cycles — dominance | **86** | **41** |
| Idle 12 cycles — `imperialTreasury` | **+567** (T ≈ 2000+12t+2.51t²) | **+177** (2177) |
| Idle 16 cycles — dominance | **100** (milestone fires) | **49** |
| Idle 40 cycles — dominance | 100 | **74** (stalls at 75 at ~cycle 41) |
| Idle 40 cycles — `imperialTreasury` | **+5,038** (7,038) | **+1,970** (3,970) |
| Idle 100 cycles — `imperialTreasury` | runaway toward 1e6 clamp | 14,375 (+112/cycle at the tail) |
| Maxed network (45 lanes) — route net/cycle | **6,019** | **540** (599 measured in-cycle with law/office multipliers) |
| Maxed network — purse gain/cycle | **+5,914** first cycle, **+6,125** avg | **+821** first cycle, **+1,032** avg (rest is autonomous polity) |
| Route 1 payback / ROI | **0.82 cycles / 122 %** | **3.2 cycles / 31 %** |
| Route 45 marginal payback | 0.82 cycles | **16.7 cycles** |
| Dictate→repeal loop ×10 | dominance **18 → 48**, free, keeps climbing | peak **21**, ends **18**, **−1,500 DA** |
| Sleeper loop | unlimited `+5` dominance, no cost, loyalty floored at 30 | **2 ops/cell**, +10 max, 40 DA/op, burned below 30 |
| Fiscus at 45 corridors | +54/cycle | **−48/cycle** (a monopolist's purse is subsidised by a bleeding fiscus — deliberate tension) |

### Pacing truth table (post-fix, per-route economics)

| Fleet size | Gross | Semantic tax | Upkeep | Net/lane | Total net | Marginal payback |
|---|---|---|---|---|---|---|
| 1 | 138 | 7 | 69 | **62** | 62 | 3.2 cycles |
| 2 | 125 | 6 | 63 | 56 | 112 | 3.6 |
| 8 | 81 | 4 | 41 | 36 | 288 | 5.6 |
| 20 | 48 | 2 | 24 | 22 | 440 | 9.1 |
| 45 | 26 | 1 | 13 | 12 | **540** | 16.7 |

---

## Implemented changes

| File | Before | After | Rationale | Test |
|---|---|---|---|---|
| `strategyEngine.ts:2248-2283` (`TRADE_ROUTE_*`, `computeRouteEconomics`) + `:2285-2335` (`establishTradeRoute`) + `:3128-3144` (`advanceGlobalCycle`) | gross − 5 % tax = net, per lane, forever; buy-in 110 DA | gross → **saturation** `1/(1+(n−1)·0.10)` → **50 % convoy upkeep** → 5 % tax; buy-in **200 DA**; per-lane net is diminishing and floored at 0 | Kills the 122 %-ROI money printer without deleting the trade strategy; the monopolist's last lanes are now an investment, not a faucet | `balanceTuning.test.ts` › *trade corridors saturate and pay upkeep…* |
| `strategyEngine.ts:3103-3120` (`IDLE_DOMINANCE_*`, `idleDominanceAllowance`) + `:3205-3216` (cap applied to `stepAutonomousPolity` output) | idle engines +5–9 dominance/cycle, 18 → 100 by cycle 16 | idle allowance **2/cycle < 50**, **1/cycle 50–74**, **0 at ≥ 75**; player actions bypass the cap | The calendar must not win the game; the top of the meter becomes a feat ledger. Reaching 100 now needs ~20–30 player deeds | › *idle time cannot carry Dominance to apotheosis…* and › *player deeds still cross the idle line…* |
| `strategyEngine.ts:1222-1253` (`DICTATE_REPEAL_COST`, `dictatedDominanceValue`, `repealImperialDictate`) | repeal free, no effect reversal → dictate→repeal→re-dictate = **+3 dominance/click forever** | repeal costs **150 DA**, **claws back the dictate's Dominance**, refuses when broke or when the law was never dictated; other effects stay one-way | Closes the click loop while keeping "the deed stands" lore; a rich player gains nothing by looping | › *dictate → repeal cannot mint Dominance…* |
| `strategyEngine.ts:584-590`, `:640-666`, `:753-762` (sleeper lifecycle; plant cost at `:607`) | wake free (0 cost), loyalty floored at 30, unlimited **+5/+8 dominance** per activate+instruct | wake costs **40 DA**, requires **loyalty ≥ 30**, each op burns **25 loyalty** (floor 0); burned cells refuse recall with a briefing | Turns `loyalty` (previously never read) into the finite-use counter; a dominance farm now costs ~100 DA per point and needs re-planting (120 DA) | › *sleeper cells are finite assets…* |
| `financeEngine.ts:20-45` (`IMPERIAL_UPKEEP_*`, `imperialUpkeep`) + `:172-186` (`stepImperialFinance`) | fiscus collects tax, spends nothing → double-integrator to the 1e6 clamp | per-cycle bill `0.5·receipts + 0.2·dominance + 25·occupation + 1·corridor` subtracted before banking | Makes power cost money: legions/offices scale with dominance, occupations bill per nation, corridors bill per lane. Still a small surplus at low power (+2/cycle initial) so the early game is not a death spiral | › *the imperial fiscus no longer compounds out of control…* |
| **NEW** `src/game/balanceTuning.test.ts` | — | **6 tests** locking the new pacing (idle dominance, deed bypass, fiscus growth, route saturation, dictate loop, sleeper finiteness) | Quantitative regression locks so a future tuning pass cannot silently re-open a faucet | `npm test` |

Reviewability: every change is a named exported constant plus a small pure helper; revert = restore four constant blocks and their two call sites. No `types.ts` field, no save-schema change, no new dependency, no new subsystem.

---

## Remaining recommendations (ranked, exact numbers to try)

1. **Autonomous polity still pays the purse ~+500 DA/cycle for idling** (`polityEngine.ts:1690-1810`; out of my edit scope). Idle 100 cycles → 53,186 DA while the dearest sink is 1,400 DA. Try: agent mission purse share `netReward * 0.45 → 0.2` (`polityEngine.ts:1697`) and/or a per-cycle polity purse cap of **250 DA**. This is now the largest remaining faucet in the game.
2. **Evil's only loss condition is disabled above dominance 85** (`strategyEngine.ts:161`: `ethicalDebt >= 24 && dominance < 85`). With idle saturation gone the guard is less exploitable, but it still means high dominance is literal immunity. Try `ethicalDebt >= 24 + Math.floor(dominance / 10)` (so the shelter costs 2–10 extra debt and still caps out at 30) — `endings.test.ts` remains green because it only tests debt 4 at dominance 100 and debt 24 at dominance 40.
3. **Dictate clawback asymmetry near 100.** A dictate at dominance 98 is clamped to +2 but repeal subtracts its full nominal value (e.g. −8), so dictating near the ceiling then repealing is a net loss. If that feels unfair, cap the clawback at the current dominance (`Math.min(granted, dominance)`): no save-field needed.
4. **Fiscus still grows ~+112/cycle at cycle 100** (14,375 DA) because `amsTreasury` keeps growing from polity/swarm mission taxes. If you want the fiscus flat, raise `IMPERIAL_UPKEEP_REVENUE_SHARE` 0.50 → 0.60 (initial surplus stays +1, finance test still green) or add an AMS-bureaucracy term `round(amsTreasury * 0.04)` — the latter needs the finance test's initial surplus re-checked.
5. **Trade is still a strong late-game strategy** (540–599 DA/cycle at 45 lanes). If still too rich: `TRADE_ROUTE_SATURATION` 0.10 → 0.15 (45-lane total 540 → **315**) or `TRADE_ROUTE_UPKEEP_RATE` 0.50 → 0.60 (lane-1 net 62 → **48**, payback 3.2 → **4.2 cycles**).
6. **UI affordance for burned sleepers.** `WarTableView.tsx:1156-1163` still shows *Activate Cell* for a cell below 30 loyalty; the engine refuses with a `markusBriefing` explaining why. Add a `BURNED` label / disabled state (component scope, not mine).
7. **`transferToImperial` gives +1 dominance per investment** (`financeEngine.ts:156`) — one call, +1 Dominance, no cooldown, at any amount. It is the only remaining "money → dominance" faucet. Cap it at **+1 Dominance per cycle** (a cheap existing-field trick or a `types.ts` field; recommended for the next balance pass).

---

## Final tree state (lint + test counts)

- **Lint: `npm run lint` (tsc --noEmit) → clean, 0 errors** (verified after all edits).
- **Tests: `npm test` → 348/348 passing, 0 failing** at the final run. Breakdown: 329 original (all still green, none edited) + **6 new `balanceTuning.test.ts`** + 13 added concurrently by other agents on this shared tree (the count grew from 329 to 348 during the session). The 6 balance locks alone: `./node_modules/.bin/tsx --test src/game/balanceTuning.test.ts` → 6/6 passing.
- Engines are pure TS, so before/after numbers above were produced by `/tmp` scripts run with `./node_modules/.bin/tsx` against the real exported functions (`createInitialCampaign`, `advanceGlobalCycle`, `establishTradeRoute`, `applyImperialDictate`, `repealImperialDictate`, `activateSleeperCell`, `instructSleeperCell`, `stepImperialFinance`).
- No git write commands, no deletes, no new dependencies, no `types.ts`/`App.tsx`/`components/**` edits. `src/game/balanceTuning.test.ts` is the only new file. The prior `clamp()` NaN containment in `strategyEngine.ts` is untouched.
