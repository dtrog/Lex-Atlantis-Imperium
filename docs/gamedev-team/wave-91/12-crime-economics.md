# Wave 91 — Crime Economics Review

**Seat 12 of 16 · Wave 91 · review-only.** HEAD `38179203d3f20be6d6b57b0c241f13b90b62723a`, bytes read 2026-12-24T00:00–01:02Z.

**Question:** after the fiscus bridge (`02583c5`) and Mädchen heat decay (`1bf9ab5`), does crime still pay — and where is the cheapest money?
**Scope guard:** not macro treasury/trade, not substance pharmacology, not Zersetzung/propaganda operations.

## Verdict

**NO — not closed. The fiscus bridge is now priced correctly, but the shadow economy's biggest faucet is not in the vice engine: it is two "Coerce & Crime" buttons that pay cash with no source, no roll, no cooldown and no stage gate.**

- **Ruthless Extortion adds +115 DA per click, forever.** `lifeSimEngine.ts:606-614` does `nextDinarii += 115` and then only subtracts affinity (−30), ethics (−24) and debt (+2); all three clamp/floors, and none reads whether the victim has a single denarius. Probe: **100 extorts on one citizen → 680 → 12,180 DA (+11,500)**; ethics hit −100 on call 2, affinity −100 on call 4, debt 30 by call 15. From then on the +115 DA is free.
- **Pickpocket adds +80 DA per click and ratchets itself to certainty.** The check is `cunning*5 + stealthThievery*7 + agility*3 >= 52` (`lifeSimEngine.ts:583-591`) and every attempt grants `+1 stealthThievery` (+7 power), even a failure. 300 seeded default rolls: power 38–…; 70/300 start under 52, and **two clicks lift the worst roll over the line**. Probe: 100 attempts → 100 wins, +8,000 DA, stealth 11 → 109.
- **The fiscus bridge is real, and fully launderable.** `embezzleEthicsPenalty` now scales (1k → 10, 100k → 81, 1M → 100); 100,000 DA embezzled → −81 ethics, **8 donations at 35 DA (280 DA) restore −100 → +12 → net 99,720 DA kept (99.7 %)**. The repair price is a flat **2.5 DA per ethics point** (donate 35 → +14; bribe 200 → +80). So a penalty that is *priced* is still *optional*.
- **Mädchen operations are paid only in strategy.** The full ladder costs 285 DA + 80 bloodlust and yields −55 stability, +13 infiltration, −8 garrison, a dead Regulator and one assassination credit — **no DA, no dominance**. That is defensible (it opens `overthrowGovernment` and office `missionsWon`, see CE91-04), but the "empty chair" has no follow-up.
- **The drug lab is a small, stable annuity with costless heir labour:** 600 DA capex → 11 soma/cycle at the 10.8 floor → ≈86 DA/cycle forever; the four heirs only accumulate `drugAddiction` (+3/cycle) with no health, output or income penalty found. Dwarfed by extortion.

| Loop | Wave-91 measured | Where | Call |
|---|---|---|---|
| Ruthless Extortion | +115 DA/call, unbounded; 100 calls = +11,500 | `lifeSimEngine.ts:606-614` | **CE91-01 · P0** |
| Pickpocket Purse | +80 DA/call; power +7/attempt → certain in ≤2 clicks | `lifeSimEngine.ts:583-602` | **CE91-02 · P1** |
| Fiscus-bridge laundering | 100k embezzle → 81 ethics → 280 DA of donations → net 99,720 | `financeEngine.ts:258`; `lifeSimEngine.ts:507-520` | **CE91-03 · P1** |
| Mädchen ladder | 285 DA + 80 bloodlust → −55 stab, Regulator dead, 0 DA / 0 dominance | `madchenOperations.ts` | CE91-04 · P2 |
| Drug lab annuity | 600 DA → ≈86 DA/cycle; heir addiction has no price | `viceEngine.ts` | CE91-05 · P2 |
| Vice regulator bribe | 200 DA → +80 ethics AND −25 heat | `viceEngine.ts:763-780` | CE87-01 still open |
| Embezzle/invest scaling | 1k → 10, 100k → 81, 1M → 100 ethics; `floor(amt/500)` dominance | `financeEngine.ts:258-268` | **fixed** (02583c5) |
| Vice buy → sell | buy 10 soma −195 DA, sell 10 back +140 DA (loss 55) | `viceEngine.ts` | **holds** |
| Mädchen heat decay | 8/cycle, lock cleared | `madchenOperations.ts` | **fixed** (1bf9ab5) |

### Wave-87 queue → Wave-91 status

| Wave-87 item | Status at HEAD |
|---|---|
| CE87-01 bribe ethics inversion | **Open** — probe at Hegemon: 200 DA = +80 ethics + −25 heat |
| CE87-02 flat embezzlement ethics | **Fixed** by `02583c5` (scaled, verified) |
| CE87-03 Mädchen heat lock | **Fixed** by `1bf9ab5` (`MADCHEN_HEAT_DECAY_PER_CYCLE = 8`) |
| CE87-04/05 census, CE87-06 Spy Handler, CE87-07 slave annuity, CE87-08 race tote | **Not re-audited this wave**; no claim |
| CE87-09/10 vice raid / comfort district | Unchanged in what I read; not re-priced |

## Evidence inspected

- **Repository state:** `git rev-parse HEAD` → `38179203d3f20be6d6b57b0c241f13b90b62723a`; `git status --porcelain` shows other seats' work (`M .agents/skills/lex-gamedev-team/SKILL.md`, `M docs/gamedev-team/README.md`, `M scripts/gamedev-wave.mjs`, `M src/game/gamedevWaveGate.test.ts`, `?? docs/gamedev-team/wave-91/`) — none of it touched. `date -u` → `2026-12-24T00:00:28Z`.
- **Core reads:** `src/game/lifeSimEngine.ts` 467–690 (interactWithCitizen; donate 507–520, manipulate 542–560, pickpocket 583–602, extort 606–614, chronicle update 624–690); `src/game/financeEngine.ts` 254–330 (`embezzleEthicsPenalty` 258–259, `investmentDominanceGain` 266–268, both transfers); `src/game/titheEngine.ts` 20–46 (0.4 rate, reputation clamp); `src/game/viceEngine.ts` 175–260 (stepVice drift), 763–780 (bribe); `src/game/madchenOperations.ts` 1–270; `src/game/progressionGuide.ts` 124–160, 163–203, 270–320 (`vice_economy` = Hegemon only); `src/game/actionGating.ts` 124–150.
- **Consequence reads:** `src/game/diplomacyEngine.ts` 425–540 (`corruptDataCenters` 130 DA → −14 stability; `overthrowGovernment` 260 DA, stability ≤ 32 → subjugated, +8 dominance); `src/game/polityEngine.ts` 1374–1378 (missionsWon counts `regulatorsAssassinated`), 1558–1568 (Vespera vote); `src/game/strategyEngine.ts` 318, 1365 (`§1.1` charge); `src/components/WarTableView.tsx` 1017, 1550; `src/game/imperatorTemperament.ts:50`; `src/game/lifeSimEngine.ts:449` (`Nemesis` label only).
- **UI reads:** `src/components/PolityView.tsx` 590–607 (tab state), 2950–2964 (tab buttons), 3135–3215 (Coerce & Crime; only Alley Brawl is stage-gated at 3148; Pickpocket 3155–3164; Extortion 3171–3179); `src/components/HouseholdHubPanel.tsx` 92–94 (vice tab gate).
- **Save/types:** `src/game/types.ts` 333–338 (`CitizenRelationship`), 2313–2331 (`AutonomousAgent.dinarii`); `src/game/saveSystem.ts` 710–724 (relationship normalisation), where a new optional cycle field would be defaulted.
- **Docs read:** `docs/gamedev-team/wave-87/12-crime-economics.md`; `docs/gamedev-team/wave-91/00-wave-plan.md`; `docs/gamedev-team/wave-89/00-report.md` (fiscus-bridge acceptance).
- **Probes (all `/tmp`, read-only, `./node_modules/.bin/tsx`):**
  - `/tmp/crimeProbe1.ts` — extort ×5, pickpocket ×3, donate ×3, embezzle 100,000 + donations on the `Nero Vex` magnate profile (`createInitialCampaign`): 680 DA start, ethics −54.
  - `/tmp/crimeProbe2.ts` — initial vice state (heat 25, dealers 2), lab build/assign/step/sell, comfort-district steps.
  - `/tmp/crimeProbe3.ts` — bribe refusal at `citizen` stage; 4-heir lab over 12 cycles; `imperatorWickedness: 80` comfort district.
  - `/tmp/crimeProbe4.ts` — full Mädchen ladder (sabotage → bombing → assassination) against `europa`, bloodlust 100, `{ roll: 0 }`.
  - `/tmp/crimeProbe5.ts` — extort ×100, pickpocket ×100, and starting stealth power across the six offices.
  - `/tmp/crimeProbe6.ts` — bribe at Hegemon (vetting complete, `dominance: 45`, 1,000 DA); soma buy 10 → sell 10.
  - `/tmp/crimeProbe8.ts`, `/tmp/crimeProbe9.ts` — pickpocket power for no-trait profiles: seed-1 roles 83–97; 300 rolls (6 offices × 50 seeds) min 38, 70/300 below 52.
  - `/tmp/crimeProbe7.ts` — agent purses: 245–610 DA each, 8,372 total; sum 8,372 → 8,549 → 9,083 → 9,426 over three cycles.
- **Not run:** `npm test`, `npm run lint`, `npm run build`, E2E, Chrome, live LLM. Baseline 2,544 pass is quoted from the brief. Every claim below is from the bytes above.

## Findings

### CE91-01 · P0 · Ruthless Extortion is an unconditional, unbounded DA faucet
`src/game/lifeSimEngine.ts:606-614`:

```ts
} else if (action === 'extort') {
  nextDinarii += 115;
  nextAffinity = clampAff(nextAffinity - 30);
  nextEthical = clampEthics(nextEthical - 24);
  nextDebt = Math.min(30, nextDebt + 2);
```

No `if (agent.dinarii)`, no roll, no `campaign.cycle` check, no stage gate. The button is rendered only when a citizen is selected in PolityView (`PolityView.tsx:3171-3179`) and its only sibling gate is Alley Brawl's (`:3148`); the handler is `setCampaign(res.state)` (App.tsx around 2955–2961) so holding the button is legal.

- **Probe (same citizen, 100 calls):** dinarii 680 → 12,180; ethics −54 → −100 by call 2; affinity 12 → −100 by call 4; debt 30 from call 15. `alignment.tyranny` and `alignment.shadow` each read 610 afterwards — not a brake.
- **After the floors, the marginal cost is zero.** `Nemesis` is only a derived label (`lifeSimEngine.ts:449`); grep for `Nemesis` outside the evaluator finds no retaliation. `ethicalDebt` caps at 30.
- **Ceiling:** 21 autonomous agents at campaign start; 21 × 115 = **2,415 DA per cycle** if one click per citizen were allowed — before any cycle limit exists. That dwarfs every intended vice annuity measured here (lab ≈86/cycle, slave 7, spy 55 per the Wave-87 read).
- **Scope note:** `manipulate` at least has a stat threshold (`lifeSimEngine.ts:542-547`); extort has none at all.

### CE91-02 · P1 · Pickpocket Purse clears its own check forever
`src/game/lifeSimEngine.ts:583-602`: power is `cunning*5 + stealthThievery*7 + agility*3`, difficulty is a constant **52** (72 for `custos_umbrae`), and `nextSkills.stealthThievery += 1` happens **before** the branch, so both outcomes add +7 power.

- Starting power by office (seed 1, no trait): magnate **99**, arbitrator/gladiator/scientist/diplomat/tribune **83–97** — all ≥ 52. With the `shadow_fingered` trait: 118–132. With no seed: magnate 81, gladiator 69.
- The failure branch exists but is nearly dead: across **300** no-trait rolls only 70/300 start below 52 (worst 38), and each failed attempt is +7, so the worst roll crosses 52 on its second or third try. Probe: 100/100 wins → 680 → 8,680 DA (+8,000), thievery 11 → 109.
- No cap on `theftsPulled`; the only cost is −16 ethics, which is already at −100 after two extorts.

### CE91-03 · P1 · The fiscus bridge's scaled ethics penalty is undone at 2.5 DA per point
`src/game/financeEngine.ts:258-268` (verified): `embezzleEthicsPenalty(1000) = 10`, `(100000) = 81`, `(1e6) = 100`; `investmentDominanceGain(100) = 0`, `(500) = 1`.

- Probe: from ethics −54, `transferToPersonal(c, 100000)` on a 500,000 treasury → “…will not forget (−42 Ethical Score).” (81 would take −54 past the −100 floor, so 42 was charged); dinarii 680 → 101,390. Then **8 × donate (8 × 35 = 280 DA)** → ethics −100 → +12. **Net +99,720 DA, 99.7 % kept.** From ethics 0 the same take costs 81 → 6 donations (210 DA) → +3, i.e. **+99,790**.
- The repair price is flat across both doors: `donate` 35 DA → `titheEthicalGain(35) = 14` (`titheEngine.ts:23-25`, `lifeSimEngine.ts:517-518`) = 2.5 DA/pt; `bribeViceRegulators` spends 200 through the same tithe (`viceEngine.ts:766-768`) → **+80 ethics and −25 heat** (probe at Hegemon: −54 → +26 → +100 and heat 25 → 0 with 600 DA). This is CE87-01, still open; now that `embezzleEthicsPenalty` scales, it is the arbitrage that makes the bridge optional.
- Donations have no per-cycle cap and no dependence on the debt: 3 per second, repeatable while `campaign.dinarii >= 35`.

### CE91-04 · P2 · Mädchen operations pay only in strategy — and the ladder is fairly priced
Probe on `europa` (stability 75, garrison 3, Regulator Astrid Lindholm, bloodlust 100, 1,000 DA, `{ roll: 0 }`):

| Step | Cost | bloodlust | Result | After: DA · heat · stability · infiltration · garrison |
|---|---|---|---|---|
| sabotage (92 %) | 45 DA | −15 | −10 stability, +5 infiltration | 955 · 4 · 65 · 5 · 3 |
| bombing (77 %) | 90 DA | −25 | −20 stability, −8 garrison | 865 · 14 · 45 · 13 · 0 |
| assassination (57 %) | 150 DA | −40 | Regulator dead, +1 `regulatorsAssassinated` | 715 · 39 · 20 · 13 · 0 |

- Totals: **285 DA + 80 bloodlust** (first blood 22 + 8 per arena win → ~8 wins) → −55 stability, +13 infiltration, −8 garrison, dead Regulator, 3 deeds, heat 39 (then decays 8/cycle). **dinarii, dominance (18) and shadow (10) did not move.**
- This is not out of line with the alternative: `corruptDataCenters` costs 130 DA for −14 stability, −8 regulatoryGrip, +6 doctrineSpread (`diplomacyEngine.ts:449-478`) — the ladder gives ~3.9× the stability for 2.2× the DA plus arena-earned bloodlust.
- The real payoffs are downstream and do fire: stability 20 ≤ 32 unlocks `overthrowGovernment` (260 DA → subjugated, +8 dominance, +6 shadow, `diplomacyEngine.ts:480-520`); `regulatorsAssassinated` counts toward office `missionsWon` (`polityEngine.ts:1374-1378`) and unlocks Vespera's approving vote (`polityEngine.ts:1558-1568`).
- **The gap:** the assassination copy says “the Regulator's chair is empty”, but nothing replaces the chair; the War-Table 3D assassination button simply disappears (`WarTableView.tsx:1550`) and the only state change is `regulatorAlive: false`. No follow-up event, no new Regulator, no immediate reward beyond the mission count. P2 narrative dead end, not an economy bug.

### CE91-05 · P2 · Drug lab: 600 DA → ≈86 DA/cycle, and the heirs pay nothing
- 4 heirs, no slaves, `buildDrugLab`: 3,000 → 2,400 DA (600 DA + 3 promethium + 2 aether cores). `stepVice` produces 11 soma/cycle; every cycle sells at the floor 10.8 (0.6 × 18) with the 0.72 spread → **≈86 DA/cycle**; bank 2,400 → 3,588 over 12 cycles (+1,188, first cycle includes the starting stock of 12). With 1 slave + 2 heirs: 9/cycle.
- Price falls 18 → 15.6 → 13.2 → 10.8 and then pins at the floor; it never recovers unless the player buys stock back (buy 10 for 195 DA → sell 10 for 140 DA: **−55 DA**, so no round-trip arb). Heat pins at 100 because each sale adds +2; `stepVice`'s ≥70 response is +3 `imperialSuspicion` and heat −12.
- **Heir cost is nominal.** Heirs gain `drugAddiction` +3/cycle in the lab probe (3 → 36 over 12 cycles); grep finds `stepAddiction` setting only `withdrawal` for heirs (`viceEngine.ts:240-246`) and no health, output, income or death penalty. Slaves, by contrast, lose 2 health/cycle (90 → 84 over 3). A 4-heir lab is therefore a fixed-cost annuity with no labour cost; it still yields ~28× less than one cycle of 21 extorts.
- `imperialSuspicion`'s only conditional consumer found in `src/game` is `imperatorTemperament.ts:50` (+5 target at ≥ 40) — a soft brake, not a punishment.

### What already holds (do not regress)
- `embezzleEthicsPenalty` and `investmentDominanceGain` are scaled and clamped; 100 × 1-DA invests give 0 dominance (`floor(1/500)`).
- The vice buy/sell spread and price impact produce no round-trip profit (measured −55 DA on 10 soma).
- `vice_economy` is Hegemon-only (`progressionGuide.ts:310`); `bribeViceRegulators` checks `blockedViceAction` first (probe at `citizen`: refused, vetoed before stage).
- Mädchen heat decays 8/cycle, the ≥80 lock clears, and the stage ladder checks prerequisites before charging (probe readiness `ok: true` with costs 45/90/150).

## Wave-2 task

**W2-CRIME-ECON-91 — Coercion draws from the victim's purse, once per citizen per cycle.**

- **Goal:** stop `extort` and `pickpocket` printing DA from nowhere.
  1. Add `lastCoercedCycle?: number` to `CitizenRelationship` (`src/game/types.ts:333-338`) and default it in `saveSystem.ts:710-724` so old saves load unchanged.
  2. In both branches of `interactWithCitizen` (`src/game/lifeSimEngine.ts:583-614`): if `agent.relationship.lastCoercedCycle === campaign.cycle`, return `{ state: campaign, success: false, summary: '…already been preyed on this cycle…' }` with no state change; otherwise stamp `campaign.cycle`.
  3. The payout is `min(115, agent.dinarii)` for extort and `min(80, agent.dinarii)` for pickpocket, and the same amount is subtracted from that agent's `dinarii` in the returned `autonomousAgents` (`AutonomousAgent.dinarii`, `types.ts:2315`). A purse of 0 returns `success:false` **before** charging ethics, affinity or debt.
  4. Pickpocket's threshold (`:588`) must stop being a formality: set `difficulty = 60 + (agent.stats?.cunning ?? 5) * 6` and move `nextSkills.stealthThievery += 1` behind the success only, so a failed attempt no longer buys +7 power. Refresh the two button captions (`PolityView.tsx:3155-3179`) to say “up to 80 / up to 115 DA, once per cycle”.
- **Files:** `src/game/types.ts`, `src/game/saveSystem.ts`, `src/game/lifeSimEngine.ts`, `src/components/PolityView.tsx` (captions only); tests `src/game/lifeSimEngine.test.ts`, `src/game/saveSystem.test.ts`; docs line for §13.9/§A.2 if a guide names the flat payout.
- **Acceptance:**
  1. `./node_modules/.bin/tsx --test src/game/lifeSimEngine.test.ts src/game/saveSystem.test.ts` passes.
  2. New pure test: with `autonomousAgents[0].dinarii = 40`, one `extort` changes player `dinarii` by exactly **+40** and the agent's `dinarii` to **0**; with the agent at 0 (or 300), the payout is 0 (or 115) and the purse is debited by the same amount.
  3. On that campaign, a second `extort` **in the same `cycle`** returns `success:false` and the whole returned state `deepEqual`s the state after the first call; setting `cycle += 1` lets the same citizen be coerced again. The same two assertions for `pickpocket`.
  4. A dry purse (agent `dinarii = 0`) leaves `ethicalScore`, `ethicalDebt`, player `dinarii` and the agent's `affinity` exactly as before the call.
  5. The failure branch is reachable: for the weakest default roll (arbitrator, `statSeed: 4`, no trait → power 38), the first `pickpocket` fails and `civicSkills.stealthThievery` is unchanged on that failure.
  6. `grep -n "nextDinarii += 115" src/game/lifeSimEngine.ts` → no match.
- **Out of scope:** CE91-03 ethics laundering (donation/bribe), CE87-01 doctrine, lab prices, heir addiction, Mädchen rewards and the empty chair, any `viceEngine.ts` change, any new screen/panel/save field beyond `lastCoercedCycle`.
- **Runner-up:** **W2-CRIME-ECON-92 — make the fiscus bridge's ethics penalty un-launderable.** Have `transferToPersonal` also add ethical debt proportional to the penalty (`Math.min(30 - debt, Math.ceil(penalty / 10))`), and have `donate` pay debt down first (`-2` debt, no ethics while debt > 0) with the bribe likewise capped; test in `financeEngine.test.ts` + `lifeSimEngine.test.ts`: after a 100,000-DA embezzle, eight 35-DA donations leave `ethicalScore` unchanged and debt falling, while debt 0 still pays +14 per donation; `./node_modules/.bin/tsx --test src/game/financeEngine.test.ts src/game/lifeSimEngine.test.ts` passes.

## Confidence

**high** on the line-level arithmetic and code paths read (all numbers above come from cited lines or the /tmp probes);
**medium** on balance intent — the extortion faucet may be deliberately absurd in tone, but its *unbounded* nature is not signposted anywhere;
**low** on browser reachability/copy — I read the UI source, not a running page.

**Unverified:**

- `npm test` (2,544), lint, build, E2E and Chrome were **not** run this wave; baseline is the brief's figure.
- The 21-agent extortion ceiling is from the probe campaign's roster; agent counts may vary by stage/save.
- Agent purse refill was measured over three cycles only (8,372 → 8,549 → 9,083 → 9,426) and may differ by role or stage; the exact post-fix equilibrium depends on that refill rate.
- `imperialSuspicion` consumers were checked by grep only; a non-conditional use (ending weights, flavour) may exist and was not traced.
- Whether high heir `drugAddiction` triggers any event elsewhere (narrative or family) was grepped, not simulation-traced.
- The bribe-at-Hegemon probe set `dominance: 45` by hand rather than playing six stages into Hegemon; the `vice_economy` gate itself was confirmed by a refused citizen-stage call.
- Zersetzung/propaganda pricing and the census/race/spy/slave loops from Wave 87 were not re-audited here.

Only file written is this report. No app/tests/git changes.
