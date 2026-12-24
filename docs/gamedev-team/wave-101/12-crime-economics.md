# Wave 101 — Crime Economics Review

**Seat 12 · Crime Economics · Wave 101 · base commit `67a6d28cddd40d360c726e5f4d0a8b1340ef41fc`**
Read-only review. Question: does crime pay — are the illicit sources, sinks and consequences closed, legible and tested after the W2-CRIME-ECON-98A fix (manipulate pays `min(55, purse)` once per citizen per cycle)?

## Verdict

**NOT CLOSED — the Wave-99 coercion fix holds, the economy around it does not.**

- **The fix is real and intact at HEAD.** `manipulate` is bounded by the victim's purse, any citizen can be coerced only once per cycle, and the shared stamp survives `applyWorldEffects` and save normalisation. All three Wave-99 unit tests pass, as do the purses/power probes below (`src/game/lifeSimEngine.ts:545-582`, `src/game/livingWorld/model.ts:1182-1199`, `src/game/saveSystem.ts:726-728`).
- **Crime now pays more than honest work and the best-paying crime has no consequence.** One full `manipulate` sweep pays **1,155 DA in one cycle for −11 Ethics** and adds **no `ethicalDebt` and no `imperialSuspicion`**. Over six cycles the probe banked **+7,777 DA** (460 → 8,237, ≈ +1,296/cycle) against a no-crime baseline of **+1,303 DA** (460 → 1,763, ≈ +217/cycle net after the 300 DA/cycle household upkeep), with `endingReached === null`.
- **The only crime ending is purchasable for pocket change.** 12 extorts → `ethicalDebt 24` → `codex_infamiae_exile`; 12 donations (420 DA) → debt 0, Ethics 68, `endingReached === null`.
- **The fiscus laundering loop is untouched.** 488,495 DA embezzled over five cycles for 1,050 DA of tithes — **0.215 % cost, 487,445 DA kept** — because a 35 DA tithe repairs 14 Ethics regardless of how deep the hole is.
- Legibility gaps that survived Wave 99: the 200 DA regulator bribe's **+80 Ethics** is in neither the caption nor the message, and the pickpocket caption still hides both its success odds and its 45 DA fine.
- Test/verification caveats are in **Confidence**: targeted suites and test-file parity were run; lint, build, full `npm test`, browser/E2E and the 3D surface were not.

Does crime pay? **Yes — and after this wave the safest way to be paid is to be charming.** Full-grade `manipulate` sits outside the debt/ending system entirely; only the blunt `extort` reaches `codex_infamiae_exile`, and a tithe erases even that.

| Question asked of the loop | Answer at HEAD |
|---|---|
| Is the `manipulate` faucet bounded per victim? | **Yes** — `min(55, purse)`, once per citizen per cycle, dry-purse refusal leaves state byte-identical. |
| Can failure still raise Persuasion? | **No** — failure costs 11 Ethics and 16 affinity, adds no Persuasion and no stamp. |
| Does the fix survive world effects and save normalisation? | **Yes** — stamp survives `applyWorldEffects`; `saveSystem.ts:726-728` keeps the field. |
| Does sustained coercion have a consequence? | **No** — no `ethicalDebt`, no `imperialSuspicion`, `endingReached === null` after six full sweeps. |
| Can the consequence be bought off? | **Yes** — 420 DA erases the infamia ending; 1,050 DA launders 488,495 DA of embezzlement. |
| Is the crime copy honest about its price? | **Partly** — Manipulate's caption is accurate; the regulator bribe hides +80 Ethics, pickpocket hides odds and fine. |

## Evidence inspected

| Anchor | What was checked | Result |
|---|---|---|
| `src/game/lifeSimEngine.ts:545-582` | `interactWithCitizen` `manipulate` branch: stamp guard (`:549`), purse clamp `min(55, max(0, dinarii))` (`:556`), `−11` Ethics before the roll (`:566`), success pays the clamped purse + `+1 Favor` + `+1 Persuasion` + `lastCoercedCycle` (`:568-576`), failure `affinity −16` with no Persuasion and no stamp (`:577-582`) | present at HEAD |
| `src/game/lifeSimEngine.ts:725-742` | write-back: stamp set (`:737`), purse debit `max(0, a.dinarii − coercedTake)` (`:739`); `shadow +6` for manipulate/pickpocket/extort (`:712-716`) | present |
| `src/game/livingWorld/model.ts:1182-1199` | relationship rebuild spreads the existing record so the stamp survives `applyWorldEffects` | fix present |
| `src/game/saveSystem.ts:726-728`, `src/game/types.ts:339` | `lastCoercedCycle?: number` save normalisation | present |
| `src/components/PolityView.tsx:3157` | Manipulate caption reads `CHA+PRS · +Favor & up to 55 DA, once per cycle · -11 Ethics` | caption updated |
| `src/components/PolityView.tsx:3178`, `:3189` | Pickpocket caption `CUN+THF · up to 80 DA, once per cycle · -16 Ethics`; Extort `Pure Evil · up to 115 DA, once per cycle · -24 Ethics` | odds/fine absent |
| `src/game/lifeSimEngine.ts:556-582` probe (`probeA`) | 10 clicks on one 410-purse agent: only click 1 succeeds (dinarii 460→515, purse 355, Ethics 25, Persuasion 9); clicks 2–10 refused state-identical; thin purse 40→+40, rich 300→+55; manipulate→extort and extort→manipulate both refused; dry purse refuses with state identical; zero-power profile fails with no Persuasion, Ethics 36→25→14, no stamp; retry next cycle allowed only for the richer victim; `applyWorldEffects` affinity −12 leaves `lastCoercedCycle === 1` and blocks the second attempt; one roster pass: **21/21, +1,155 DA, Ethics 36→−100, a second pass in the same cycle yields 0 successes** | all assertions pass |
| `src/game/lifeSimEngine.ts:510-522` | `donate`: 35 DA, `+14` Ethics, `affinity +15`, `ethicalDebt −2` | flat price |
| `src/game/financeEngine.ts:326-328`, `:340-390` | `embezzleEthicsPenalty = clamp(round(2 + sqrt(amount)/4), 4, 100)`; floor `EMBEZZLE_REFUSAL_ETHICS = −60`; `ethicalDebt +1` at `:384` | present |
| `src/game/strategyEngine.ts:228-229` | `evaluateEnding`: `ethicalDebt >= 24 && dominance < 85 → 'codex_infamiae_exile'` | present |
| `probeB` — laundering loop | treasury 1,000,000, Ethics 0, 0 dinarii: round 1 takes 52,899 (penalty 59) + 6 tithes (210 DA) → Ethics 25; rounds 2–5 take 108,899 each (penalty 84) + 6 tithes (210 DA) → Ethics 25. **Taken 488,495 · donated 1,050 · kept 487,445 (0.215 %) · treasury 511,505** | loop open |
| `probeB` — exile erasure | 12 extorts → dinarii 1,840, Ethics −100, debt 24, shadow 82, suspicion 0, `evaluateEnding = codex_infamiae_exile`, `advanceGlobalCycle` → `endingReached = codex_infamiae_exile`; then 12 donations (spent 420) → dinarii 1,420, **Ethics 68, debt 0, `evaluateEnding` null, advance → `endingReached = null`** | erase open |
| `src/game/viceEngine.ts:768-782`, `:748` HouseholdHubPanel | `bribeViceRegulators` costs 200 via `pragmaticTithe` (`:772`), heat −25, message `Regulators bribed (−25 heat).` (`:781`); `src/game/titheEngine.ts:42-47` `pragmaticTithe` = `applyTitheReputation(dinarii − amount)`; probe: Ethics 0 → +80 for 200 DA, 35 → +14; button caption `Bribe Regulators (200 DA)` | +80 Ethics hidden |
| `src/game/lifeSimEngine.ts:606-644` + `probeC` | pickpocket: difficulty `60 + cunning*6` (`:626`), power `cunning*5 + stealthThievery*7 + agility*3` (`:622-625`), loot `min(80, purse)`, failure fine `min(dinarii, 45)` (`:638`), `debt +2`, stamp always (`:628`). Seeds 1–10 no-trait: five of six seed-1 roles average 4/21 wins and **−141 DA net** (arbitrator seed1: power 83, 7/21); magnate power 97, 19/21, +611 | odds invisible |
| `src/game/lifeSimEngine.ts:864-931` + `probeC` | `stealMarketItem`: `nextSkills.stealthThievery += 1` is built before `willSucceed` (`:873-877`), so a caught thief also grows; arbitrator seed 4: caught ×3 (stealth 2→5) then stolen ×3 (→8), Ethics 4→−78, debt 2→9, all six stock-1 listings taken | ratchet open |
| `src/game/lifeSimEngine.ts:583-605` | `brawl` branch: win +65 DA, `brawling +1` unconditionally, Ethics −12, no stamp; `grep interactWithCitizen` finds only `App.tsx:2971` (and donate-only demo), no caller passes `brawl` | dead branch |
| `src/game/strategyEngine.ts:1378-1516` | suspicion: 3-cycle grace (`:1378`), trigger only at `imperialSuspicion >= 100` (`:1388-1403`), interrogation (`:1423-1438`), confess/resist outcomes (`:1440-1516`) — no street-crime action calls `accrueImperialSuspicion` | unused by crime |
| `probeE` — 6 cycles, fresh Arbitrator, `vetting.completed` | **no crime:** dinarii 460→528→889→1167→1534→1481→1763 (+1,303), Ethics 36, suspicion 2,4,8,13,21,26. **manipulate every victim every cycle:** 21 wins cycles 1–4 (+1,155 each), 20 wins cycle 5 (+1,078), 20 wins cycle 6 (+1,081); dinarii **460→1,683→3,199→4,630→6,139→6,877→8,237 (+7,777)**; Ethics −100; **debt 0; suspicion trace identical 2,4,8,13,21,26; shadow 136,262,388 before settlement then 100; `endingReached === null`**; victim purse sum 8,372→3,853 (~400–500 refilled per cycle). **extort every victim cycle 1:** +2,415, debt 30 → `endingReached = codex_infamiae_exile`. **pickpocket every victim:** 0 wins, −460, debt 30 → exile | consequence-free sweep |
| `src/game/lifeSimEngine.test.ts:733-797`, `src/game/livingWorldModel.test.ts:568-592` | three Wave-99 manipulate cases (purse clamp, once-per-cycle shared with extort, dry purse/no Persuasion on failure) and the stamp-survives-`applyWorldEffects` case | pass |
| command | `./node_modules/.bin/tsx --test src/game/lifeSimEngine.test.ts src/game/financeEngine.test.ts src/game/livingWorldModel.test.ts src/game/suspicionEscalation.test.ts` | 4 files, 0 fail (43 + 20 + 17 + 6 cases) |
| command | `npm run --silent test:parity` | exit 0 — `files=262 raw=25804/25804 lexical=25804/25804 nameChecks=2696 missingFiles=0 extraFiles=0 problems=0 PARITY OK` |

Probe sources were throwaway scripts under `/tmp/w101crime/` (`probeA.ts` coins, `probeB.ts` fiscus/exile, `probeC.ts` pickpocket/heist, `probeE.ts` six-cycle sweep); none were added to the repo.

### Probe method and reproducibility

- Every probe imported the exported game entry points directly (no test harness doubles, no mocked RNG): fresh `Arbitrator` profile, starting purse 460 DA, Ethics 36, cycle 1, 21 autonomous citizens with 8,372 DA between them, then repeated `interactWithCitizen(campaign, agentId, action)` and/or `advanceGlobalCycle`.
- `probeA` runs one assertion block per bullet above and prints the counters (`dinarii`, `ethicalScore`, `persuasion`, `lastCoercedCycle`, victim purse) before and after each click; it passed at HEAD.
- `probeB` drives `transferToPersonal` and `interactWithCitizen(..., 'donate' | 'extort')`, calling `evaluateEnding` and `advanceGlobalCycle` to read `endingReached`; both branches were run from a fresh campaign.
- `probeC` walks the six market listings and 21 citizens over ten seeds (1–10) per role with no traits so the odds are the raw formula, not a buffed build.
- `probeE` contrasts three arms from the same fresh profile over six cycles: no crime, one full `manipulate` sweep per cycle, and cycle-1-only full `extort` / full `pickpocket`.
- The targeted suites and the parity run are the only automated gates this seat executed; they are listed with their exact output in the table above.

### Selected probe transcripts

```
probeA — same victim, 10 clicks:
  click 1: success   dinarii 460 -> 515  ethics 36 -> 25  persuasion 8 -> 9  stamp -> 1  victim purse 410 -> 355
  click 2..10: refused (`already been preyed on this cycle`) — state identical, no purse change
  thin purse 40 -> +40 (victim 0); rich 300 -> +55 (victim 245)
  applyWorldEffects { agent affinity -12 }: lastCoercedCycle stays 1, second attempt refused
  one roster pass: 21/21 wins, +1,155 DA, ethics 36 -> -100, persuasion 8 -> 29, purseSum 8,372 -> 7,217
  second roster pass in the same cycle: 0 wins
```

```
probeB — fiscus laundering (treasury 1,000,000; ethics 0; dinarii 0):
  round 1: take 52,899  (penalty 59) + 6 tithes (210 DA) -> ethics 25
  rounds 2-5: take 108,899 each (penalty 84) + 6 tithes (210 DA) -> ethics 25
  taken 488,495 | donated 1,050 | kept 487,445 (0.215 %) | treasury 511,505 | debt 0
probeB — exile erase:
  12 extorts: dinarii 1,840  ethics -100  debt 24  shadow 82  suspicion 0  evaluateEnding -> codex_infamiae_exile
  advance: endingReached = codex_infamiae_exile  (dinarii 1,840 -> 1,908 after settlement)
  + 12 donations (420 DA): dinarii 1,420  ethics 68  debt 0  evaluateEnding -> null
  advance: endingReached = null
```

```
probeE — six cycles (fresh Arbitrator, vetting.completed):
  none:       dinarii 460 -> 528 -> 889 -> 1167 -> 1534 -> 1481 -> 1763   (+1,303)
              suspicion 2,4,8,13,21,26   debt 0   ethics 36   endingReached null
  manipulate: wins 21,21,21,21,20,20  (+1,155, +1,155, +1,155, +1,155, +1,078, +1,081)
              dinarii 460 -> 1,683 -> 3,199 -> 4,630 -> 6,139 -> 6,877 -> 8,237  (+7,777)
              ethics -100  debt 0  suspicion 2,4,8,13,21,26 (identical)  endingReached null
              shadow 136, 262, 388 before settlement -> 100; victim purse sum 8,372 -> 3,853
  extort (cycle 1 only): +2,415  debt 30  shadow 136 -> endingReached codex_infamiae_exile
  pickpocket (all): 0 wins, -460 DA, ethics -100, debt 30 -> codex_infamiae_exile
```

## Findings

| ID | Sev | Evidence | Impact | Fix |
|---|---|---|---|---|
| CE101-01 | **P1** | `probeE`: 21-agent `manipulate` sweep = +1,155 DA for −11 Ethics, `debt 0`, suspicion trace identical to baseline, `endingReached null`; six cycles +7,777 DA vs +1,303 baseline (≈ 6× net income). `lifeSimEngine.ts:568-576` adds no `ethicalDebt`; no suspicion path calls it; `strategyEngine.ts:228` needs debt ≥ 24. | The fixed coercion is now the dominant, consequence-free source: it pays about as well per click as extort (55 vs 115, both per-victim per-cycle) without the debt that ends the campaign. Ethics bottoms at −100 and gates nothing else once the interrogation path is never triggered. | Add `ethicalDebt +1` on every successful `manipulate` (same as a failed pickpocket / heist success) so sustained coercion reaches 24 and the Infamia ending like the other crimes; add a test that 24 successful manipulations across cycles make `evaluateEnding` return `codex_infamiae_exile`. |
| CE101-02 | **P1** | `probeB`: 488,495 DA taken, 1,050 DA tithed, 487,445 kept = **0.215 %** cost, treasury 1,000,000→511,505, final Ethics 25, debt 0. `financeEngine.ts:326-328` penalty cap 100, `:384` debt +1; `lifeSimEngine.ts:510-522` flat 35 DA → +14 Ethics, −2 debt. | Embezzling the fiscus is effectively free: ethics repair is linear while the take is unbounded. Debt is also paid down by the same tithe without limit. | Price the ethics repair by the depth of the deficit (e.g. tithe cost or ethics-gain scales with `|min(0, ethicalScore)|`) and make a tithe while `ethicalDebt > 0` pay debt **without** restoring Ethics. Acceptance: after a 100,000 DA embezzle from Ethics 25 total tithe spend to return to ≥25 is ≥ 25,000 DA. |
| CE101-03 | **P1** | `probeB`: 12 extorts → debt 24, `evaluateEnding = codex_infamiae_exile`, advance → `endingReached = codex_infamiae_exile`; + 12 donations (420 DA) → debt 0, Ethics −100→68, `evaluateEnding` null, advance → `endingReached null`. `strategyEngine.ts:228-229`, `lifeSimEngine.ts:520`. | The only crime-caused ending is erased for 420 DA from a profitable run; a player can extort all 21 citizens, launder the record with pocket change and keep the 2,415 DA. | While `ethicalDebt > 0`, `donate` reduces debt by 2 but grants no Ethics; the same gate on `bribeViceRegulators`. Acceptance: 12 extorts then 12 donations leave debt at 24 (or at most 0 with Ethics unchanged) and advance still sets `endingReached = codex_infamiae_exile`. |
| CE101-04 | P2 | `viceEngine.ts:768-782`: `pragmaticTithe(campaign, 200)` gives **+80 Ethics** and `applyTitheReputation`; message says only `Regulators bribed (−25 heat).` (`:781`); `HouseholdHubPanel.tsx:748` caption `Bribe Regulators (200 DA)`. Probe: Ethics 0→80, dinarii 1000→800. Hegemon-gated (`vice_economy`). | The biggest single Ethics purchase is sold as a heat-only bribe; the player cannot see that 200 DA also repairs most of an ethical deficit. | Name both effects in the caption and message (`−200 DA · −25 heat · +80 Ethics`, or the post-fix behaviour) or move the Ethics gain out of the bribe. |
| CE101-05 | P2 | `PolityView.tsx:3178`: `up to 80 DA, once per cycle · -16 Ethics` — no success chance, no fine. `lifeSimEngine.ts:638` fine 45 DA, `:606-644` odds from power vs difficulty. `probeC`: 5 of 6 seed-1 roles win 4/21 (avg −141 DA); magnate 19/21 (+611). | Pickpocket is the worst expected-value button for a fresh non-magnate, but reads like a coin flip for up to 80 DA; the 45 DA fine is invisible. | Caption: `CUN+THF · odds shown · up to 80 DA or −45 DA, once per cycle · −16 Ethics`, or add the computed success chance and fine to the Coerce tab. |
| CE101-06 | P2 | `lifeSimEngine.ts:873-877`: stealth `+1` is written before the success roll; `probeC` seed 4: caught ×3 raises stealth 2→5, then stolen ×3 → 8; six stock-1 listings all taken; debt 2→9; Ethics 4→−78. | Failure makes the next heist easier (only crime with a failure ratchet), and the listing stock is 1 per listing with no restock, so six clicks drain a season. | Move the `stealthThievery +1` gain into the success branch only; add a caught-then-caught test asserting stealth is unchanged. |
| CE101-07 | P2 | `lifeSimEngine.ts:583-605` `brawl`: +65 DA, `brawling +1` even on a loss, Ethics −12, no stamp/purse cap; no UI path sends `brawl` (`App.tsx:2971` dispatches the Coerce tab only). | Dead code, but if wired it is an uncapped +65/click faucet with a free skill ratchet. The honest path (`launchCombatMission('brawl')`) is a different, fine system. | Delete the branch or route it to the combat mission; if kept, gate by stamp and only grant `brawling` on a win, with a unit test. |
| CE101-08 | P3 | `lifeSimEngine.ts:712-716` adds `shadow +6` per coercion unclamped; `probeE`: shadow 36→136→262→388 in-cycle, then clamp 0..100 at settlement (`strategyEngine.ts:1235`). | Silent overshoot of the stated 0..100 shadow scale; only cosmetic today, but any mid-cycle `shadow >= N` check sees 388. | Clamp shadow to 0..100 in the same write (or use the existing clamp helper). |

**Not a defect, for the record:** household upkeep 300 DA/cycle (Wave 100) is charged after settlement; the no-crime baseline still nets about +217/cycle locally and finishes the six-cycle probe at 1,763 DA, so the economy has not gone negative for an idle player.

### Severity rationale

- **P1 (CE101-01/02/03)** — each is a dominant strategy or a total bypass, reachable from the current UI with no exploit tooling: CE101-01 is the best-paying safe action in the economy after the fix; CE101-02 mints money at about 0.2 % agency fee against a treasury that starts at 1,000,000; CE101-03 deletes the only crime ending for 420 DA. All three are observable in the economy, not only in a corner case.
- **P2 (CE101-04/05/06/07)** — real but smaller: hidden price (04), dishonest odds copy (05), a failure ratchet on the only market heist (06), and an unreachable branch (07) that would be a mint if wired. None blocks the core loop today.
- **P3 (CE101-08)** — a counter overshoot that is clamped at settlement; recorded as a consistency nit.

### What already holds — do not re-fix

- The Wave-99 `manipulate` change is correct, complete for its stated acceptance, and covered by tests at `src/game/lifeSimEngine.test.ts:733-797` and `src/game/livingWorldModel.test.ts:568-592`. The caption at `PolityView.tsx:3157` matches the code. Re-running the Wave-98 faucet probe no longer reproduces +550 per victim — a same-cycle second pass returns 0 wins.
- The extort / pickpocket debt and suspicion plumbing (`strategyEngine.ts:1378-1516`) works; the problem is that street crime never feeds it (CE101-01). If Wave 2 adds debt to `manipulate`, it should reuse `evaluateEnding`'s existing threshold (`strategyEngine.ts:228-229`) rather than inventing a parallel ledger.
- The save normaliser preserves the new stamp (`saveSystem.ts:726-728`) and needs no migration for the proposed debt change (the field is already in `types.ts:339` and already persisted).

## Wave-2 task

**W2-CRIME-ECON-101A — Make coercion reach the debt door and make the tithe unable to erase it.** One task, one theme: a coercion consequence that money cannot buy back at pocket-change prices.

- **Files:** `src/game/lifeSimEngine.ts` (`manipulate` success `:568-576`, `donate` `:510-522`), `src/game/viceEngine.ts` (`bribeViceRegulators` `:768-782`), `src/game/titheEngine.ts` (`pragmaticTithe` `:42-47`), colocated tests `src/game/lifeSimEngine.test.ts` / `src/game/viceEngine.test.ts`, `docs/gameplay-complete-guide.md` "Coerce & Crime" bullet (`:81`), caption in `src/components/PolityView.tsx:3157` only if wording changes.
- **Changes:** (1) a successful `manipulate` also adds `ethicalDebt +1` (capped at 30, same as extort's `:665`), so 24 successful manipulations trigger the existing `codex_infamiae_exile` rule at `strategyEngine.ts:228-229`; (2) `donate` while `ethicalDebt > 0` pays the debt down (2) and adds **no** `ethicalScore`; (3) the ethics gain per 35 DA tithe scales down with the current deficit (`Math.min(0, ethicalScore)`), or the DA price scales up, so a deep hole is no longer repairable for 210 DA; (4) the regulator bribe's hidden +80 follows the same rule and its caption/message name the Ethics effect.
- **Acceptance (objective, probe-based):**
  1. After 24 successful `manipulate` calls on distinct citizens across cycles (e.g. 21 + 3 with a fresh `lastCoercedCycle`), `evaluateEnding(campaign)` returns `codex_infamiae_exile` and `advanceGlobalCycle` sets `endingReached === 'codex_infamiae_exile'` when `dominance < 85`; with `ethicalDebt 23` the same sequence does not.
  2. 12 extorts → 12 donations (420 DA) leaves `ethicalDebt` at 24 and `ethicalScore ≤ −100`, `advanceGlobalCycle` → `endingReached === 'codex_infamiae_exile'`; once `ethicalDebt` has reached 0 by other means, a further donation grants its +14 Ethics again.
  3. After `embezzleTreasury` of 100,000 DA from Ethics 25, the total tithe DA needed to return `ethicalScore` to ≥ 25 is ≥ 25,000 DA (and the 10,000 DA case ≥ 2,500 DA); the 100,000 DA embezzle still leaves `ethicalDebt ≥ 1`.
  4. `npm run lint`, the `lifeSimEngine`/`viceEngine`/`financeEngine`/`livingWorldModel`/`suspicionEscalation` suites and `npm run --silent test:parity` are green; caption/message strings are pinned by a test; a manual `probeE`-style 6-cycle sweep shows the manipulation rate no longer reaches `endingReached === null` at zero consequence.
- **Out of scope:** pickpocket caption (CE101-05), heist ratchet (CE101-06), dead brawl branch (CE101-07), shadow clamp (CE101-08) — each is a separate small task.

**Why this task and not just the Wave-98 runner-up (98B, tithe laundering) alone.** 98B as written would gate the tithe's Ethics gain while `ethicalDebt > 0`; that is necessary but not sufficient, because after the single debt point from an embezzle is paid down by the same tithe the flat 35 DA → +14 Ethics price resumes. Acceptance 3 therefore targets the price of the repair, not only the ordering of the two effects. Acceptance 1 and 2 pull the two halves of the consequence door (debt reachable by coercion; debt not erasable by money) into the same change so a verifier can test one campaign end to end.

**Suggested probe shape for the verifier** (mirrors `probeE`, three arms, six cycles): (a) no crime; (b) 21 `manipulate` per cycle — must now set `endingReached` to `codex_infamiae_exile` once debt reaches 24, or at minimum accrue debt +1 per win; (c) 100,000 DA `embezzleTreasury` + tithe to recover — total tithe spend must meet the 25 % floor and the campaign must not return to its pre-embezzle Ethics at the old 210 DA price. Keep the existing Wave-99 tests unchanged and add cases next to them in `src/game/lifeSimEngine.test.ts` and `src/game/viceEngine.test.ts`.

## Confidence

- **High** on the code facts and numbers: every figure above comes from direct reads at HEAD `67a6d28` and assertions in the `/tmp/w101crime/probe*.ts` scripts; the Wave-99 unit tests and the targeted suites pass at HEAD.
- **High** that the four P0/P1 outcomes are reproducible: the probes started from fresh campaigns via the same exported entry points (`createNewCampaign`/`advanceGlobalCycle`/`interactWithCitizen`/`transferToPersonal`/`evaluateEnding`).
- **Unverified:**
  - `npm run lint`, `npm run build`, the full `npm test` suite and any E2E (`tests/e2e/run-e2e.mjs`) were **not** run at HEAD by this seat; only the four targeted suites and `test:parity` were. Parity checks test-file mapping only, not behaviour.
  - No browser/GUI walk of the Coerce tab or of `HouseholdHubPanel`: captions were read from source (`PolityView.tsx:3157`, `:3178`, `:3189`, `HouseholdHubPanel.tsx:748`); visual fit and click wiring were not exercised.
  - The 3D/world surface, `world3d`, the arena economy and the War Table were not inspected; the review covers the campaign-level crime loops in `lifeSimEngine.ts`/`financeEngine.ts`/`strategyEngine.ts` only.
  - Wave 99's accepted acceptance criteria were not re-derived from the Wave-99 gate output (only `00-synthesis.md:13` and the tests at HEAD); the six-cycle sweep is a synthetic single-seat profile (fresh Arbitrator, `vetting.completed`), not a long save-game run.
  - The GameState/save round-trip for the new `ethicalDebt +1` is not included in the acceptance here.
  - Constant tuning (is 25,000 DA too steep?) is a design call the implementer should confirm with the lead; the ratio is an acceptance target, not a balance claim.

Only file written is this report. No app/tests/git changes; probe scripts live only under `/tmp/w101crime/`.

### What would change the verdict

- If Wave-2 lands CE101-01..03 with the acceptance above, the loop re-opens for review as "closed for the stated probes"; CE101-04..08 remain small carve-outs.
- A hidden sink elsewhere that charges coercion (for example a per-crime tax, suspicion on a road not grepped, or an economics layer in `economyEngine` that reads `manipulationsPulled`) would revise CE101-01 downward; this seat found `manipulationsPulled` read only by the save normaliser (`saveSystem.ts:608`), not by any sink or ending check.
- Any evidence that the 21-agent sweep profile is not reachable from a real save (for example a hard cap on `autonomousAgents` or per-agent purse sizes below the profile's 8,372 DA total) would soften the magnitude but not the missing consequence.

Only file written is this report (`docs/gamedev-team/wave-101/12-crime-economics.md`). No app/tests/git changes.
