# Wave 98 — Crime Economics Review

**Seat 12 of 16 · Wave 98 · review-only.** Baseline HEAD `e14e93d985c545f7b36413e2498ce67b5a6373d0`, read 2026-12-24 06:40–06:55 CET; dirty
worktree (peer edits under `docs/gamedev-team/wave-98/`, arena/audio files, `scripts/test-parity-manifest.json`; none reverted, none
attributed to this seat). Wave-91 baseline `3817920`. Since Wave 91 only one commit touched `src/game/lifeSimEngine.ts`: `501e822`
("per-cycle coercion limits for citizens").

**Question:** after W2-CRIME-ECON-91 made `extort` and `pickpocket` draw from the victim's purse, once per citizen per cycle, does
crime pay — and through which door?

## Verdict

**NO — closed for the two buttons that were fixed, open everywhere beside them. The cheapest money in the build is now
`Manipulate (§13.9)`, not `Ruthless Extortion`.**

- **Manipulate is an unbounded faucet sitting in the same tab.** `src/game/lifeSimEngine.ts:545-561`: `power = charisma*4 + persuasion*6 + cunning*3` vs `threshold = 44 + round(agent.ethicalScore*0.25)` (max 69 in the starting roster). Success adds `nextDinarii += 55`, `nextFavors += 1`, `nextAffinity -= 6`, and `nextSkills.persuasion += 1` **unconditionally** (so every click, won or lost, buys +6 power). There is no `lastCoercedCycle` check, no `agent.dinarii` debit, no stage gate. Probe 1: fresh Arbitrator (`silver_tongued` + `ascetic_jurist`) power 112 → 21/21 wins; 10 clicks on one agent = **+550 DA, ethics 36→−74, persuasion 8→18, agent purse still 410**. Probe 8: six no-trait seed-1 roles all power 114–120, 21/21; 4 × 10 clicks with 31 × 35-DA donations = **net +1,115 DA**, ethics back to 30, agent purse untouched. The caption (`PolityView.tsx:3154-3156`) reads "CHA+PRS · +Favor & 55 DA · -11 Ethics" and, unlike its two neighbours, does not claim a per-cycle limit.
- **The fiscus bridge still launders at 0.2–2.5 %.** Probe 2: at ethics 0 the largest single `transferToPersonal` is **52,899 DA for 59 ethics** (53,824 is refused, a 60-point penalty would cross the −60 floor). Six `donate` clicks (210 DA, +14 ethics each) return ethics to 25, after which **108,899 DA for 84 ethics** fits again; six more donations reset. Five rounds on a 1,000,000-DA treasury: **took 488,495, donated 1,050, kept 487,445 (cost 0.215 %)**, final ethics 25. The floor only batches the take; it does not price it.
- **The only criminal consequence is for sale at 420 DA.** `evaluateEnding` (`strategyEngine.ts:228-229`) returns `codex_infamiae_exile` at `alignment.ethicalDebt >= 24 && dominance < 85`. Probe 9: 12 extorts → ethics −100, debt 24, next cycle `endingReached = codex_infamiae_exile`. Same 12 extorts plus 12 donations (420 DA) → ethics 68, debt 0, `evaluateEnding` null, next cycle `endingReached` null. `donate` pays debt down 2 per click (`lifeSimEngine.ts:520`) as well as +14 ethics.
- **One coercion limit leaks through the living world.** `applyAgentEffect` rebuilds `relationship` without `lastCoercedCycle` (`src/game/livingWorld/model.ts:1182-1195`). Probe 6: at `citizen` stage, cycle 2, one pending `favor_called` targeting Veturia Cassia (purse 217). `extort` → +115 DA, stamp 2; `respondToWorldDispatch(…, 'honour')` → ok, stamp erased, cycle still 2; `extort` again → +115 DA. Also reproduced directly with `applyWorldEffects({ agent: { agentId, affinity: -12 } })` (probe 5). Wave-94 flagged this as an out-of-scope residual; it is still open.
- **The two fixed buttons now behave, with a new trap.** Extort: 21/21 distinct takes of 115 DA in one sweep = +2,415, victim purses 8,372→5,957 (probe 1); purses refill ≈+400/cycle, so a second full sweep only lands once enough cycles pass (+2,415 at cycle 7, probe 7) — amortised ≈400 DA/cycle against base income 575–661/cycle. Pickpocket: cunning-scaled difficulty works — no-trait seed-1 non-magnate roles average **−141 DA per sweep** (4.0/21 wins over seeds 1–10) while the magnate averages **+611 DA** (11.6/21) (probe 3). The caption still hides both the chance and the 45-DA failure fine.

| Wave-91 item | Status at HEAD |
|---|---|
| CE91-01 extort faucet | **Fixed in isolation** (`501e822`); boundary bypass CE98-02, residual dead payout CE98-05 |
| CE91-02 pickpocket certainty | **Fixed** for the purse button; the same failure-ratchet survives in the market heist (CE98-08) |
| CE91-03 fiscus laundering | **Open**, re-measured (CE98-03) |
| CE87-01 bribe ethics inversion | **Open**; caption and toast still hide the +80 ethics (CE98-07) |
| CE91-04 Mädchen ladder, CE91-05 drug lab | Not re-probed this wave; no claim |

## Evidence inspected

- **Repository state:** `git rev-parse HEAD` → `e14e93d985c545f7b36413e2498ce67b5a6373d0`; `git status --porcelain` shows other seats'
  Wave-98 reports and arena/audio work, untouched. `git log -- src/game/lifeSimEngine.ts` since Wave 91 → only `501e822`.
  `git show --stat 501e822` read. Wave-94 report `docs/gamedev-team/wave-94/02-crime.md` and the LEARNINGS tail read.
- **Core reads:** `src/game/lifeSimEngine.ts` 467–735 — `interactWithCitizen`; donate 511–522, manipulate 545–561, brawl 563–585,
  pickpocket 586–624, extort 625–648, shadow/tyranny 693–699, agent write-back 705–722, culturae 724–734; `getStealSuccessScore` and
  `stealMarketItem` 864–931. `src/game/financeEngine.ts` 40, 290–302 (`EMBEZZLE_REFUSAL_ETHICS`, `embezzleEthicsPenalty`,
  `transferToPersonal`). `src/game/titheEngine.ts` (0.4 rate; 35 → +14). `src/game/viceEngine.ts` 763–780 (`bribeViceRegulators`),
  116–160 (`stepVice` head). `src/game/strategyEngine.ts` 201, 219–240 (`evaluateEnding`), 256–270 (`applyEndingState`), 4588
  (`advanceGlobalCycle`), 4695–4750 (`stepLivingWorld` with `deriveProgressionStage`). `src/game/livingWorld/model.ts` 1182–1197
  (`applyAgentEffect` rebuild), 1387–1496 (`respondToWorldDispatch` → `applyWorldEffects` at 1442).
  `src/game/livingWorld/characterAgency.ts` 206–208 (dispatches only at stage ≥ citizen). `src/game/progressionGuide.ts` 170–195.
  `src/game/saveSystem.ts` 725–727 (stamp normalisation). `src/game/types.ts` 339 (`lastCoercedCycle?`).
- **UI reads:** `src/components/PolityView.tsx` 3143–3215 — Coerce & Crime tab: Manipulate 3154–3156, Alley Brawl (3D AP) 3157–3166,
  Pickpocket caption 3176, Extort caption 3187. All `onInteractCitizen` actions in this file are `aid_mission`, `converse`, `donate`,
  `extort`, `manipulate`, `pickpocket`, `swear_bond` — never `brawl`. `src/App.tsx` 1739–1757 (`resolveDispatch` →
  `respondToWorldDispatch`), 2980 (sole `interactWithCitizen` call). `src/components/HouseholdHubPanel.tsx` 748 (`Bribe Regulators (200 DA)`).
- **Tests read:** `src/game/lifeSimEngine.test.ts` 610–845 coercion block (purse caps, same-cycle `deepEqual` refusal, dry-purse no-op,
  seed-4 power 38); wrapper 844 "40 cases". `src/game/livingWorldModel.test.ts` existence checked; no coercion round-trip there.
- **Commands run:** `./node_modules/.bin/tsx --test src/game/lifeSimEngine.test.ts src/game/financeEngine.test.ts` → 2 wrappers pass,
  0 fail (40 + 15 cases). Probes `/tmp/w98crime/probe1.ts` … `probe10b.ts`, read-only through `./node_modules/.bin/tsx`; no app/test/git
  file was written.
- **Probe index:** p1 coercion sweep + manipulate ×10; p2 embezzle ladder and 5-round laundering; p3 pickpocket by role (seeds 1–10);
  p5 direct `applyWorldEffects` stamp wipe; p6 real `favor_called` dispatch at citizen stage; p7 purse refill over 6 cycles; p8
  manipulate+donate loop by role; p9 ethical-debt exile and its 420-DA erasure; p10 market heist 6/6 on strong profiles, p10b
  weakest-profile failure ratchet.
- **Docs read:** `docs/gamedev-team/wave-91/12-crime-economics.md`, `docs/gamedev-team/wave-94/02-crime.md`,
  `docs/gamedev-team/LEARNINGS.md` tail, `docs/gameplay-complete-guide.md:81` (names Manipulate/Extort/Pickpocket/Brawl, no payouts).
  No lint/build/E2E was run.

## Findings

| ID | Sev | Evidence | Impact/repro | Recommended fix |
|---|---|---|---|---|
| CE98-01 | **P0** | `lifeSimEngine.ts:545-561`: `power = charisma*4 + persuasion*6 + cunning*3`, `threshold = 44 + round(agent.ethicalScore*0.25)`; success `nextDinarii += 55`, `nextFavors += 1`, `nextSkills.persuasion += 1` unconditionally, `nextAffinity -= 6`, `nextEthics -= 11`. No `lastCoercedCycle` check, no victim-purse debit. Caption `PolityView.tsx:3154-3156` omits any per-cycle limit. | Unbounded, all roles, from click 1. Probe 1: fresh Arbitrator power 112 vs max threshold 69 → 21/21; 10 clicks on one agent = +550 DA, ethics 36→−74, persuasion 8→18, agent purse still 410. Probe 8: 6 no-trait seed-1 roles power 114–120, 21/21; 40 clicks + 31 donations = net +1,115 DA, agent purse untouched. | Bring `manipulate` into the coercion regime: same-cycle and dry-purse guards before any change, pay `min(55, agent.dinarii)` debited from the victim, stamp `lastCoercedCycle`, grant `+1 persuasion` only on success; caption "up to 55 DA, once per cycle". (W2-CRIME-ECON-98A) |
| CE98-02 | **P1** | `livingWorld/model.ts:1182-1195` rebuilds `relationship` with only affinity / bondStatus / owedFavors / lastInteraction. `respondToWorldDispatch` calls `applyWorldEffects` at `:1442`. Pending `favor_called` exists at `citizen` stage (`characterAgency.ts:206-208`; probe 6). | Probe 6: cycle 2, extort Veturia Cassia → +115 DA, stamp 2; respond `honour` → ok, stamp `undefined`, cycle still 2; extort again → +115 DA. Probe 5: same with `{agent:{agentId, affinity:-12}}`. Any living-world agent effect (petition, favour, arena) re-enables coercion, so "once per cycle" is not an invariant. | Spread `...agent.relationship` into the rebuild (precedent: marriage rebuild `lifeSimEngine.ts:1019-1030`) so `lastCoercedCycle` survives; add `extort → applyWorldEffects → extort` same-cycle regression test. |
| CE98-03 | **P1** | `financeEngine.ts:290-302`: penalty `round(2 + sqrt(amount)/4)`; refusal only if `ethicalScore − penalty <= −60`. `lifeSimEngine.ts:511-522`: donate 35 DA → `+14` ethics, `−2` debt, uncapped. Probe 2. | Ethics 0 → max take 52,899 (penalty 59); 6 donations (210 DA) → ethics 25; take 108,899 (penalty 84) → ethics −59; 6 donations → 25; repeat. 5 rounds on 1,000,000 treasury: took 488,495, donated 1,050, kept 487,445 (0.215 %). Untouched by the coercion fix. | Make the tithe a debt payment first: while `alignment.ethicalDebt > 0`, `donate` / `bribe` reduce debt and add no `ethicalScore`; or scale the repair price with the penalty. |
| CE98-04 | **P1** | `strategyEngine.ts:228-229` `ethicalDebt >= 24 && dominance < 85` → `codex_infamiae_exile`; debt is +2 per extort and `−2` per donate (`lifeSimEngine.ts:520`). Probe 9. | 12 extorts → debt 24, ethics −100 → after `advanceGlobalCycle` `endingReached = codex_infamiae_exile`. Same 12 extorts + 12 donations (420 DA) → debt 0, ethics 68, ending null. The sole crime consequence is a 2.5-DA-per-drain paper tiger; waiving it costs less than a third of the 1,380-DA take. | Donations must not erase Infamia debt (or only once `ethicalDebt === 0`); add test: after 12 extorts, any number of donations leaves `ethicalDebt` at 24 and `evaluateEnding` returns `codex_infamiae_exile`. |
| CE98-05 | **P2** | `lifeSimEngine.ts:563-585` `brawl`: `power = might*5 + brawling*7 + resilience*3` vs 48 (68 gladiator); win +65 DA, `brawling += 1` always, ethics −12; no purse debit, no stamp. No UI caller passes `'brawl'`: `PolityView.tsx:3157-3166` "Alley Brawl (3D AP)" launches the 3D combat via `onLaunchAlleyBrawl`; `App.tsx:2980` is the only `interactWithCitizen` call. | UI-unreachable dead branch today. If wired to the button as-is it reopens an unlimited faucet: probe 1, power 72, 21/21 wins → +1,365 DA first sweep, and `brawling +1` per attempt ratchets. | Delete the branch, or route it through the same once-per-cycle stamp, purse-sourced `min(65, purse)`, and grant `+1 brawling` only on a win; until then assert the `onInteractCitizen` union excludes it. |
| CE98-06 | **P2** | `lifeSimEngine.ts:586-624`: difficulty `60 + (agent.stats?.cunning ?? 5)*6`, power `cunning*5 + stealthThievery*7 + agility*3`, success-only Stealth +1, fail fine `min(dinarii, 45)`, affinity −26, debt +2. Caption `PolityView.tsx:3176` "CUN+THF · up to 80 DA, once per cycle · -16 Ethics". | Probe 3, no-trait seed 1: arbitrator / gladiator / scientist / diplomat / tribune power 83 → 7/21 wins, avg −141 DA/sweep (4.0 wins over seeds 1–10); magnate power 97 → 19/21, avg +611 DA (11.6/21). A non-magnate clicking will lose money and burn each victim for the cycle; nothing on the caption says so. | Legibility only: show the odds or a warning when `power < 60 + cunning*6` (e.g. "too alert — Cunning 7") and name the caught-fine in the caption/title. |
| CE98-07 | **P2** | `viceEngine.ts:763-780`: spend 200 via Pragmatic Tithe (→ +80 ethics) and −25 heat; message "Regulators bribed (−25 heat)." only. `HouseholdHubPanel.tsx:748`: label `Bribe Regulators (200 DA)`. Hegemon-gated (`vice_economy`). | Same rate as donate (2.5 DA per ethics point) but strictly better (−25 heat), and neither button nor toast tells the player it is +80 ethics. CE87-01 doctrine inversion persists. | Caption "Bribe Regulators (200 DA) — −25 heat, +80 Ethical Score"; message names both effects. |
| CE98-08 | **P3** | `lifeSimEngine.ts:864-931` `stealMarketItem`: power `cunning*5 + thief*7 + agility*3` vs listings 42–64; `nextSkills.stealthThievery += 1` built before the branch (`:874-877`) so failure teaches too; success stock −1, ethics −18, shadow +8, debt +1. No per-cycle stamp. Listings: 6, stock 1 each, buy prices 135–245 (sum 1,150); "Under-Vault Black Market" is only a district label. | Probe 10: seed-1 arbitrator (power 83) and magnate (97) steal 6/6, ethics 16→−92, stealth +6, stock sum → 0. Probe 10b: weakest profile (arbitrator seed 4, power 38) fails 3 times (power → 59) then steals the rest; costs 150 DA + 42 ethics, debt +6. One-time 1,150-DA item haul, no fence/sell path found; bounded flavour, not an economy. | Move Stealth +1 behind success (same fix as pickpocket) and state in §14.2 that the heist is one-shot per listing; a fence sink for stolen goods is nice-to-have, not needed to close a faucet. |

**What already holds (do not regress).** Extortion is once-per-citizen-per-cycle with purse-sourced `min(115, dinarii)` and
dry-purse refusal before ethics/affinity/debt; the second-click `deepEqual` tests pin it. Purses are finite: 8,372 at start, 5,957
after a full sweep, refilled ≈+400/cycle (probe 7). Pickpocket's difficulty scales with victim cunning and Stealth is success-only.
`lastCoercedCycle` is an optional field kept by `saveSystem.ts:725-727`. The heist's stock cap bounds CE98-08. Targeted tests pass.

**What is not a finding.** Agent purse refill (≈+400/cycle) is roughly 60 % of base cycle income; extortion after the fix is a
bounded, legible supplement, not a dominant strategy. The 3D Alley Brawl mission (not `interactWithCitizen('brawl')`) is out of this
seat's econ scope. Mädchen and drug-lab economics were not re-probed.

### CE98-01 — the arithmetic, at the line

`src/game/lifeSimEngine.ts:545-561`:

```ts
} else if (action === 'manipulate') {
  const power = campaign.characterStats.charisma * 4 + campaign.civicSkills.persuasion * 6 + campaign.characterStats.cunning * 3;
  const threshold = 44 + Math.round(agent.ethicalScore * 0.25);
  nextEthical = clampEthics(nextEthical - 11);
  nextSkills.persuasion += 1;
  if (power >= threshold) {
    nextFavors += 1;
    nextDinarii += 55;
    nextAffinity = clampAff(nextAffinity - 6);
```

No `agent.dinarii` term, no `lastCoercedCycle` term, no `campaign.cycle` term anywhere in the branch. The agent write-back at
`:705-722` debits a purse only when `coercedTake` was computed by pickpocket/extort; `manipulate` never sets it. Probe 1, same agent:

| Click | Player dinarii | Ethics | Persuasion | Favors | Agent purse |
|---|---|---|---|---|---|
| start | 460 | 36 | 8 | 0 | 410 |
| 1 | 515 | 25 | 9 | 1 | 410 |
| 5 | 735 | −19 | 13 | 5 | 410 |
| 10 | 1,010 | −74 | 18 | 10 | 410 |

### CE98-02 — the stamp, erased mid-cycle

```
cycle 2, pending favor_called → agent_varied_2 (Veturia Cassia), purse 217
  extort                   → ok, dinarii 828 → 943, lastCoercedCycle = 2
  respondToWorldDispatch   → ok ("honour": favors −1, affinity +15, loyalty +8)
  agent after dispatch     → lastCoercedCycle = undefined, cycle still 2
  extort again             → ok, dinarii 847 → 949
```

`livingWorld/model.ts:1182-1195` writes `{ affinity, bondStatus, owedFavors, lastInteraction }` and nothing else. The marriage
rebuild was fixed in Wave 94 (`lifeSimEngine.ts:1019-1030` spreads `...a.relationship`); the living-world rebuild was not.

### CE98-03 — the −60 floor is a batching rule, not a brake

| Round | Ethics before | Max take | Penalty | Donations | Ethics after | Kept |
|---|---|---|---|---|---|---|
| 1 | 0 | 52,899 | 59 | 6 × 35 = 210 | 25 | 52,689 |
| 2 | 25 | 108,899 | 84 | 6 × 35 = 210 | 25 | 108,689 |
| 3 | 25 | 108,899 | 84 | 210 | 25 | 108,689 |
| 4 | 25 | 108,899 | 84 | 210 | 25 | 108,689 |
| 5 | 25 | 108,899 | 84 | 210 | 25 | 108,689 |

Treasury 1,000,000 → 511,505; dinarii 0 → 487,445; ethics 25 throughout. `transferToPersonal` refuses `53824` at ethics 0 only
because `0 − 60 <= −60`; at ethics 25 it accepts `108899` because `25 − 84 = −59`. Donations have no per-cycle cap.

### CE98-04 — the exile door has a coin slot

```
12 × extort, no repair     : dinarii 460 → 1,840, ethics −100, debt 24
  evaluateEnding           : codex_infamiae_exile
  advanceGlobalCycle       : endingReached = codex_infamiae_exile

12 × extort + 12 × donate  : dinarii 460 → 1,420 (−420), ethics 68, debt 0
  evaluateEnding           : null
  advanceGlobalCycle       : endingReached = null
```

### CE98-08 — the heist's failure ratchet, weakest default roll

`arbitrator`, `statSeed: 4`, no traits → power 38; listings in the order the market lists them:

| Listing | DC | Result | Power after | dinarii | Ethics | Debt |
|---|---|---|---|---|---|---|
| Obsidian Gladius | 42 | caught | 45 | 410 | 4 | 2 |
| Umbra-Edged Stiletto | 48 | caught | 52 | 360 | −10 | 4 |
| Voltaic Halberd | 64 | caught | 59 | 310 | −24 | 6 |
| Senatorial Cuirass | 52 | stolen | 66 | 310 | −42 | 7 |
| Signet of Echoes | 58 | stolen | 73 | 310 | −60 | 8 |
| Aegis Core | 62 | stolen | 80 | 310 | −78 | 9 |

The three failed listings still hold stock 1 and are now trivially stealable at power 59; the total haul is bounded at the six
listings (1,150 DA at buy prices) with no restock and no found sale path. Seed-1 arbitrator and magnate take all 6 with no failure.

## Wave-2 task

### W2-CRIME-ECON-98A — Bring Manipulate into the coercion regime and make the once-per-cycle stamp un-wipeable

**Goal.** Close CE98-01 and CE98-02 without a new screen. After a successful `manipulate`, that citizen is spent for the cycle: the
same `lastCoercedCycle === campaign.cycle` guard extort and pickpocket use fires first, refuses with no state change, and its stamp
also blocks a same-cycle extort or pickpocket on that citizen. The 55 DA is paid out of the citizen's own purse
(`min(55, agent.dinarii)`), debited in the existing agent write-back, and a dry purse refuses before ethics, favour or persuasion
move. `+1 persuasion` moves inside the success branch (today it is unconditional at `:550`, so each loss still buys +6 power). On
the living-world side, `applyAgentEffect` spreads `...agent.relationship` into its rebuild so no dispatch, petition or arena effect
can erase the stamp. The Manipulate caption says "up to 55 DA, once per cycle".

**Files.**
- `src/game/lifeSimEngine.ts` — manipulate branch 545–561; agent write-back 705–722; reuse the guard text of 586–600 / 625–640.
- `src/game/livingWorld/model.ts` — relationship rebuild 1182–1195.
- `src/components/PolityView.tsx` — caption 3154–3156.
- `src/game/lifeSimEngine.test.ts`, `src/game/livingWorldModel.test.ts` — new pure cases; no new test file, so the parity manifest
  is refreshed only for the touched files.
- `docs/gameplay-complete-guide.md` — §13.9 line only if a guide states the flat 55 payout.

**Acceptance.**
1. With an agent at `dinarii = 40`, one `manipulate` changes player `dinarii` by exactly **+40** and that agent's `dinarii` to **0**;
   with `dinarii = 300`, the payout is **+55** and the agent keeps **245**.
2. A second `manipulate` on the same agent in the same `cycle` returns `success:false` and `assert.deepEqual(second.state, first.state)`;
   `cycle += 1` allows it again. `manipulate` then `extort` on that agent in the same cycle is refused (and the reverse order too),
   each with the existing "already been preyed on this cycle" summary.
3. An agent at `dinarii = 0` leaves `ethicalScore`, `civicSkills.persuasion`, `owedFavors`, `stats.manipulationsPulled` and player
   `dinarii` identical to the input after a `manipulate` call.
4. A failed manipulation (power below the victim's `44 + round(ethicalScore*0.25)`) grants no `+1 persuasion`.
5. `extort` → `applyWorldEffects(state, { agent: { agentId, affinity: -12 } }, deps)` → `extort` again in the same cycle: the second
   is refused, and after the effect the agent's `relationship.lastCoercedCycle` still equals the campaign cycle.
6. Commands: `./node_modules/.bin/tsx --test src/game/lifeSimEngine.test.ts src/game/livingWorldModel.test.ts` → exit 0, 0 fail;
   `npm run --silent test:parity` → exit 0; `npm run lint` → exit 0 (or list the path of every remaining error if a peer file breaks
   it). `grep -n "nextDinarii += 55" src/game/lifeSimEngine.ts` → no match; `grep -n "persuasion += 1" src/game/lifeSimEngine.ts`
   shows the manipulate gain only inside the success branch.

**Out of scope.** No tithe/donation/bribe change (CE98-03, CE98-04, CE98-07), no `financeEngine.ts` edit, no brawl or
`stealMarketItem` edit (CE98-05, CE98-08), no new save field (reuse `lastCoercedCycle`), no new screen or panel, no new test file,
no UI redesign.

**Runner-up.** **W2-CRIME-ECON-98B — make the Pragmatic Tithe unable to launder the fiscus bridge or erase Infamia.** While
`alignment.ethicalDebt > 0`, `donate` and `bribeViceRegulators` pay debt down without adding `ethicalScore` (35 DA → −2 debt;
200 DA → −5 debt, keep −25 heat), and the bribe caption/message name both effects. Tests in `financeEngine.test.ts` +
`lifeSimEngine.test.ts`: after a 100,000-DA embezzle (penalty 81, debt +1) eight donations leave `ethicalScore` unchanged; after
12 extorts (debt 24) twelve donations leave `ethicalDebt` at 24 and `evaluateEnding` returning `codex_infamiae_exile`. Acceptance:
`./node_modules/.bin/tsx --test src/game/financeEngine.test.ts src/game/lifeSimEngine.test.ts` + `npm run --silent test:parity` →
exit 0; `grep -n "Regulators bribed" src/game/viceEngine.ts` shows the message names the ethics gain. It is the larger absolute
leak, but it touches three engines and the Hegemon-gated vice screen, so it goes second.

## Confidence

- **High** on CE98-01, CE98-03, CE98-04: every number was produced by the real exported functions (`interactWithCitizen`,
  `transferToPersonal`, `advanceGlobalCycle`, `evaluateEnding`) on a fresh `createInitialCampaign` profile in `/tmp` probes, and the
  branch lines were read unmodified at HEAD.
- **High** on CE98-02: demonstrated twice — through a real pending `favor_called` dispatch and `respondToWorldDispatch`, and directly
  through `applyWorldEffects`; the state after each step was printed (stamp 2 → `undefined` → second extort succeeds, cycle still 2).
- **Medium-high** on CE98-05 and CE98-08: the branches and arithmetic are read verbatim; UI un-reachability of `brawl` is from the
  action union in `PolityView.tsx` plus the single call site at `App.tsx:2980`, not from a clicked session. Heist behaviour is from
  probe 10/10b on seed-1 and seed-4 no-trait profiles.
- **Medium** on CE98-06: averages are over seeds 1–10, no-trait profiles only; no trait or stage variation sampled. Caption
  legibility is from source text, not a rendered page.
- **Medium** on verdict-level claims about play: the economy arithmetic is verified; the "dominant strategy" claim assumes a player
  can repeat the clicks, which follows from the missing guard but was not exercised in a browser.

**Unverified**
- No browser, E2E, Chrome or Playwright: the Coerce tab, its captions and what the player actually sees are read from JSX, not a
  rendered session; no screenshots.
- Full `npm test` (brief: last green 261/261), `npm run lint` and `npm run build` were not run this wave. Only the two targeted files
  were executed (`lifeSimEngine.test.ts` 40 cases, `financeEngine.test.ts` 15 cases — both wrappers pass).
- The embezzle loop was probed with a hand-set `imperialTreasury = 1,000,000`; a fresh treasury is 2,000 and how many cycles of
  taxes/trade it takes to reach six figures was not simulated. `imperialDebt > 0` blocking `transferToPersonal` was read, not probed.
- Purses were measured on 21 agents for one profile over 6 cycle-advances (8,372 → 5,957 → … → 8,206); role and stage variance of the
  ≈+400/cycle refill was not mapped, and the 21-agent roster may differ by stage/save.
- The dispatch stamp wipe was exercised on one generated `favor_called`; other dispatch kinds and arena effects share
  `applyAgentEffect` by code read, not each by probe. Other writers of `relationship` were not exhaustively enumerated (grep for
  `lastCoercedCycle` covered lifeSimEngine and saveSystem only).
- Mädchen operations, the drug-lab annuity, comfort district, vice prices, `corruptDataCenters` / `overthrowGovernment` costs and
  spy/slave/census loops were not re-measured this wave; Wave-91 numbers are quoted as prior work, not re-verified.
- Whether `onInteractCitizen` is reachable for every citizen at every stage was not checked beyond the stage gate on Alley Brawl;
  the Manipulate button was assumed live wherever the Coerce tab is rendered (it has no per-button gate in the JSX read).
- `stealMarketItem` inventory items were not checked for a downstream sell/equip path beyond `grep` for sell functions; the "no
  fence" statement is a grep result, not a play-through.

Only file written is this report. No app/tests/git changes.
