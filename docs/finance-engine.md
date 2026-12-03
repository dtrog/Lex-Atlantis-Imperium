# The Fiscus — Personal & Imperial Finance

Two parallel treasuries with interest-bearing debt (`src/game/financeEngine.ts`).

## Mechanics

- **Personal purse** (`dinarii`) and **Imperial treasury** (`imperialTreasury`) are separate ledgers.
- **Borrow / repay** (`borrowPersonal` / `repayPersonalDebt`, `borrowImperial` / `repayImperialDebt`) — personal debt accrues **5%/cycle**, imperial debt **3%/cycle** (`accrueInterest`).
- **Transfer** (`transferToPersonal` / `transferToImperial`) moves funds between the two ledgers (with the political cost of siphoning state funds).
- **Net worth** (`personalNetWorth` / `imperialNetWorth`) reports each ledger.
- **Per-cycle step** (`stepImperialFinance`) runs inside `advanceGlobalCycle`.

## Strategy

Imperial debt is cheaper than personal debt, but transferring to personal pockets is an act of corruption that raises suspicion and ethical debt. Keep the fiscus solvent — an empty treasury is itself a threat signal that drives the Imperator to assign emergency missions.
