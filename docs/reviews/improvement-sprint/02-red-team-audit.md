# Red-Team Audit — Lex Atlantis: Imperium

**Sprint:** Expert-panel improvement sprint · **Lens:** adversarial systems analysis (player and attacker)
**Audit window:** commit `4145777` plus the uncommitted working tree present at audit start (12 pre-existing modified files; later concurrent edits by other sprint members appeared during the audit — see Caveats).
**Baseline:** `tsc --noEmit` clean; `npm test` 891/891 pass (4.9 s).
**Artifacts:** scratch repros in `/tmp/rt_probe.ts`, `/tmp/rt_repro.ts`, `/tmp/rt_race.ts`, `/tmp/rt_save2.ts`, `/tmp/rt_gaps.mjs` — **nothing was committed, no product source was modified.**

Repro legend: **[R]** reproduced by execution, **[C]** computed from code, **[L]** reproduced against a live dev server on `:3919`.

---

## Executive summary

The game is unusually well hardened at the *state-repair* layer (migration chain, NaN/Infinity repair, LLM-output clamping, key redaction, stage-gating in most engines) and very poorly hardened at the *cadence* layer: several repeatable actions were given no per-cycle ledger, and each of them converts directly into the two currencies that gate the campaign (Denarii and Dominance).

Three independent faucets exist, all reachable through normal UI at their unlocked stage:

1. **A formal Imperial Audience can be held unlimited times per cycle** — +55–85 DA and +2–5 Dominance per click, no cost, no cooldown. Six clicks in cycle 1 took a Citizen to Hegemon. **[R][L]**
2. **Cloning a beast and selling the copy is a pure profit loop** — 200 DA + 60 energy in, 664 DA out (Colchian Drake), +464 DA per iteration while energy lasts. **[R]**
3. **Ludi Cursus side bets are risk-free** — the race simulation is deterministic, odds lock at placement, there is no cap on the number of bets and no per-cycle race limit. Previewing the winner, staking 5×500 at 1.95 and resolving returned **+2,434 DA while losing the race**. **[R]**

On top of that, the Express server binds `0.0.0.0` with no authentication, no rate limiting and no CORS gate, and every expensive `/api/*` LLM route answers anyone who can reach the port; ten rapid audience calls all returned 200 and each spent a live provider call. **[L]**

Ranking: **1 × P0, 3 × P1, 4 × P2.**

| ID | Severity | Finding | Surface | Reproduced |
| :-- | :-- | :-- | :-- | :-- |
| RT-1 | **P0** | Unlimited Imperial Audience stipend (money + Dominance + stage skip) | audienceEngine / CouncilView | [R][L] |
| RT-2 | **P1** | Beast clone → sell money printer | beastLabEngine | [R] |
| RT-3 | **P1** | Deterministic race + unlimited locked-odds bets | raceEngine | [R] |
| RT-4 | **P1** | Unauthenticated, unthrottled paid LLM API on `0.0.0.0` | server.ts | [L] |
| RT-5 | **P2** | Save import accepts finite out-of-range values (1e308, negatives) | saveSystem | [R] |
| RT-6 | **P2** | Free shadow farming via repeated sub-unit embezzlement; alignment never clamped | financeEngine / saveSystem | [R] |
| RT-7 | **P2** | 77/535 exported engine functions are never named by a test | src/game | [C] |
| RT-8 | **P2** | Docs sell audiences and race betting as bounded/gambling when neither is | docs/*.md | [C] |

---

## RT-1 — P0 — The Imperial Audience can be held unlimited times per cycle

**Surface:** `src/game/audienceEngine.ts`, `src/components/CouncilView.tsx`, `src/App.tsx`

**Evidence**

- `applyAudienceOutcome` (`audienceEngine.ts:321-365`) adds `outcome.dinariiDelta` / `dominanceDelta` / `ethicalDelta` with no per-cycle ledger and no stage check. `nextDinarii = Math.max(0, baseDinarii + delta)` (`:333`), `nextDominance = clamp(..., 0, 100)` (`:334`).
- `CouncilView.handleRequestAudience` (`CouncilView.tsx:289-410`) resets `audienceApplied` to `false` on every request (`:292`) and the seal handler only blocks *re-applying the same outcome* (`:423-433`, button `disabled={audienceApplied}` at `:822`). Nothing keys the request to `campaign.cycle`.
- The fallback/LLM path both pay: deterministic `buildFallbackAudienceOutcome` grants `dinariiGrant = imperator ? 85 : 55`, `dominanceGrant = GRANTED ? 5 : 3` (`audienceEngine.ts:295-296, 313-314`), and `/api/audience` always returns a payable outcome, even with no keys configured (`server.ts:2145-2160`).
- The codebase already knows this failure mode: the torture engine refuses a second graded act per cycle because “a repeat call would otherwise mint unlimited DA” (`tortureEngine.ts:282-289`). The audience engine has no equivalent guard.
- No stage gate: privileged engines elsewhere call `canUseStageGatedFeature` (`actionGating.ts:113-130`; e.g. `slaveEconomyEngine.buySlave`), but `applyAudienceOutcome` does not, so the engine entry point itself has no Trial-of-Spirit/council-stage invariant — only the App shell gates the theater (`App.tsx:429`).

**Reproduction [R]** — engine-level, cycle never advances:

```
start:  stage citizen · cycle 1 · 640 DA · Dominance 20
click 3: 895 DA  · Dom 35 · stage domus
click 6: 1,150 DA · Dom 50 · stage hegemon
click 12: 1,660 DA · Dom 80 · stage hegemon
total: +1,020 DA and Dominance 20 -> 80 in twelve zero-cost clicks, cycle still 1
```

**Reproduction [L]** — live server on `:3919`, three sequential POSTs of the same body (`agenda: "ambitions"`, `authorityId: "imperator"`, `cycle: 1`): `200 / 200 / 200`, provider `Custom OpenAI-Compatible`, deltas `+45 DA/+2 Dom`, `+60/+2`, `+70/+2`, verdicts `CONDITIONAL`. Ten rapid POSTs: `200 200 200 200 200 200 200 200 200 200`.

**Impact.** Breaks the core progression loop: Dominance is the stage gate (25 %/28 %/45 % thresholds in `progressionGuide.ts`) and the Divus/office ladders; Denarii buys every other system. A magistrate can reach `hegemon` and five figures of DA inside the first cycle of the stage, which invalidates the 5-stage campaign and the whole economy of the mid-game. Combined with RT-4, each click also costs the operator an LLM call.

**Cheapest correct fix.** Mirror the torture-engine precedent:
1. Add an optional `lastAudienceCycle?: number` to `CampaignState` (default `0` in `saveSystem` so old saves load), and set it in `applyAudienceOutcome`.
2. No-op the second call when `campaign.lastAudienceCycle === campaign.cycle`, and gate the engine on the council theater (`canAccessStageTheater(campaign, 'council')`, already imported in `App.tsx`).
3. In `CouncilView`, disable the request button with an explicit reason when the cycle's audience is spent (and surface the reason the way invalid actions already do).
4. While there: replace the `aud_${Date.now()}` ids (`audienceEngine.ts:229, 274, 301`) with a deterministic counter so rapid repeats cannot collide.

**Effort:** S. **Verify:** new test in `src/game/audienceEngine.test.ts` asserting the second application in the same cycle is a no-op, plus an E2E pass that the button is disabled; `npm run lint && npm test`.

---

## RT-2 — P1 — Cloning a beast and selling the copy prints Denarii

**Surface:** `src/game/beastLabEngine.ts`

**Evidence**

- `cloneBeast` (`beastLabEngine.ts:618-660`) costs a flat **200 DA + 60 energy** (`:635-636`) and spreads `...beast`, so the clone inherits `costDinarii`, stats and mutations (loyalty −10 at `:644`).
- `sellBeast` (`beastLabEngine.ts:567-585`) pays `round(costDinarii * 0.8 + beastPower * 2 + mutations * 40)` (`:574`), where `beastPower = round(attack*2 + maxHp/4 + armor*2 + loyalty/5)`.
- For a Colchian Drake (`costDinarii: 450`, `attack 34`, `maxHp 150`, `armor 8`, loyalty 50 after the clone penalty): power 132 → sale **664 DA**. Net **+464 DA and −60 energy per clone**, with no per-cycle cap on `cloneBeast`/`sellBeast`.
- The slave economy already closes the analogous loop with a resale cap (`SLAVE_MARKET_RESALE_CAP = 59`, `slaveEconomyEngine.ts:20,38,201`); the beast economy has no provenance concept, so the cap was never applied.

**Reproduction [R]** — 1,000 DA / 300 energy, `genetic_splicing` researched, tamed gen-2 drake:

```
clone 1: DA 1000 -> 1464 (net +464) · energy 300 -> 240 · "Sold Colchis Clone for 664 DA."
...
clone 5: DA 2856 -> 3320 (net +464) · energy  60 ->   0
```

**Impact.** Converts the energy grid (otherwise a tech/upkeep currency) into unbounded Denarii at ~7.7 DA/energy, and clones are not unique-stock limited: once one legion-ready beast exists, the loop is permanent. It also undercuts every other DA sink (armoury, laws, wonders) because the optimum is always “clone and sell”.

**Cheapest correct fix.** Give beast stock provenance and mirror the slave cap:
1. Add `origin?: 'cloned'` (or `cloneOf?: string`) to `BeastCompanion` when `cloneBeast` creates the copy; default `undefined` for existing saves.
2. In `sellBeast`, if the beast is cloned, cap the price at the clone cost (e.g. `Math.min(price, 200)`) or at `round(costDinarii * 0.8)`; keep trade (`tradeBeast`) below that too so the loop cannot reopen via nations.
3. Optionally raise clone cost to `200 DA + 60 energy` only when the source is already cloned, or add a per-cycle clone cap; whichever the design wants, write it down.

**Effort:** S. **Verify:** new `beastLabEngine.test.ts` case: `cloneBeast` then `sellBeast` on a high-power beast yields `dinarii_after <= dinarii_before`; a second case for `tradeBeast`.

---

## RT-3 — P1 — Ludi Cursus side bets are risk-free: deterministic race, unlimited bets

**Surface:** `src/game/raceEngine.ts` (+ docs)

**Evidence**

- The race simulation has no randomness: `const noise = roll01(campaign.cycle * 313 + segment * 37 + hashString(e.key) * 11) * 8` (`raceEngine.ts:964`), so the full finish order is a pure function of the current state. `resolveRace` even documents itself as previewable: “resolveRace is deterministic and may be previewed twice” (`:934-936`).
- Bets are accepted while `race.status === 'running'` (`:676`) with a 10–500 stake (`:680`) and odds locked at placement (`:696`), and there is **no cap on the number of bets per entrant, market or race** — each call appends to `race.bets`.
- `startRace` blocks only a currently running race (`:406`), not a race held in the same cycle, so the exploit can be repeated without advancing the cycle.
- Odds floor is 1.3 for a win (`:685`), so any identified winner returns at least +30 % of everything staked.

**Reproduction [R]** — initial campaign, 20,000 DA:

```
start race (entry 60 + wager 10) -> DA 19,930
preview via resolveRace -> finish [rival:1, rival:0, rival:2, rival:3, player beast]
place 5 x 500 on rival:1 (odds 1.95, settled 975 each)
resolve -> "Race lost." · DA 22,364 (net +2,434; 4,875 paid on 2,500 staked)
```

The player did **not** win the race; the profit came entirely from knowing the deterministic finish. Repeating `startRace` in the same cycle re-creates the same rival keys and therefore the same deterministic order.

**Impact.** Ludi Cursus is the game's gambling system; making it risk-free turns the entry fee into a rounding error and gives an unbounded, compounding DA source (stake the whole bankroll each race). It also contradicts the design the docs market (RT-8).

**Cheapest correct fix.**
- Option A (recommended): store a per-race seed on `RaceEvent` (optional field, default derived from `cycle + entrant keys` for old saves) and use it in the `roll01` call, so the finish is unknowable before resolution.
- Option B: lock betting at the first `resolveRace`-visible event (or refuse bets once all entrants' stats are known), and cap one bet per market per race.
- Either way add a **one race per cycle** ledger (e.g. `lastRaceCycle`) alongside the fix, because unlimited races per cycle is independently degenerate.
- Update `docs/arena-breeding-gambling.md` §123/§219 and add a parity row if a cap becomes a pinned value.

**Effort:** M. **Verify:** new `raceEngine.test.ts` case that places the maximum number of bets on the precomputed winner and asserts `dinarii_after <= dinarii_before`, plus a same-cycle `startRace` refusal test.

---

## RT-4 — P1 — Paid LLM API exposed on all interfaces with no auth, rate limit or origin check

**Surface:** `server.ts`

**Evidence**

- `app.listen(PORT, '0.0.0.0', ...)` (`server.ts:2512`) binds every interface; the startup banner prints the same (`http://0.0.0.0:${PORT}`).
- `express.json({ limit: '1mb' })` (`:679`) is the only request guard; there is no `cors`, `rateLimit`, bearer/token or `Authorization` middleware anywhere in the file (grep for `cors|rateLimit|Authorization|bearer` finds only the outbound provider header at `:351`).
- Every expensive route is open: `/api/chat` (`:784`), `/api/audience` (`:2052`), `/api/architect-propose` (`:1867`, fans out to 1 drafter + 3 judge calls), `/api/swarm-deliberate` (`:2292`, up to 5 parallel calls), `/api/vetting-*`, `/api/geopolitics-news`, `/api/torture-act`.
- `POST /api/llm-config` (`:738-782`) mutates process-global `activeLlmConfig` and calls `llmHealthTracker.reset()` for anyone who can reach it — i.e. any LAN peer can switch the active provider/model mid-campaign and reset failover cooldowns, causing retries against unhealthy providers.
- `GET /api/llm-config` is safe: metadata and health only, no keys (verified response).

**Reproduction [L]** — server on `:3919`:

```
10 rapid POST /api/audience -> 200 200 200 ... (10/10), wall clock 22.96 s
3 sequential calls -> 45/60/70 DA and +2 Dominance each, provider "Custom OpenAI-Compatible"
```

Each of those was a live provider call; nothing throttled, nothing authenticated. (Same-origin browser drive-by is limited because JSON POSTs require a preflight and the server sends no CORS headers, so the practical attacker is a LAN device or any script/tunnel — not a random web page.)

**Impact.** With real keys configured (as in this environment) any device on the network can drain paid quota, force expensive Architect/Swarm fan-outs, and destabilise the failover state; a shared or tunnelled dev box turns a single-player game into an open proxy for its operator's API keys.

**Cheapest correct fix.**
1. Default to loopback: `const HOST = process.env.HOST?.trim() || '127.0.0.1'` and `app.listen(PORT, HOST)`; document `HOST=0.0.0.0` as an explicit opt-in.
2. Add a tiny in-memory token bucket per IP for LLM routes (e.g. 10 requests/minute; 429 + `Retry-After`).
3. Require loopback for mutating `/api/llm-config` (or a token set via env), and log one line per outbound LLM call with provider/model so spend is visible.
4. Extend the E2E driver with a rejected-foreign-origin/throttled assertion.

**Effort:** S. **Verify:** `curl` from a non-loopback interface refused; 11th rapid request returns 429; E2E covers both.

---

## RT-5 — P2 — Save import trusts finite but absurd values

**Surface:** `src/game/saveSystem.ts`

**Evidence**

- `normalizeCampaign` (`saveSystem.ts:1111`) repairs **non-finite** values (`num`/`finiteNumber`; `shadow: finiteNumber(alignment.shadow, 0)` at `:536`) but applies **no range clamp**. `parseImportedSaveJson` (`:1704-1740`) validates only the schema version and object shape before calling it.
- `createSavePayload` (`:1446`) therefore round-trips imported values unchanged, and downstream arithmetic trusts them.

**Reproduction [R]** — valid v3 payload with `dinarii: 1e308`, `imperialTreasury: -500`, `cycle: 1e308`, `alignment.shadow: 1e300`, `alignment.tyranny: -42`, plus a `__proto__` key:

```
import ok? true
repaired: { dinarii: 1e+308, treasury: -500, cycle: 1e+308, shadow: 1e+300, tyranny: -42 }
prototype polluted? undefined            <- no pollution: spread/JSON.parse is safe
after stepImperialFinance treasury 0    <- only because finance clamps to 0..1e6
after audience dinarii 1e+308, dominance 21
```

`JSON.parse` of `1e400` yields `Infinity`, which the existing guards do repair — so the gap is specifically *finite but out of range*.

**Impact.** A hand-edited export/import (or a save from a future/strumented build) can set a five-figure-plus economy or a negative purse that survives normalization; `1e308 + 1e308` becomes `Infinity`, which `JSON.stringify` then writes as `null`, so a save can silently degrade on the next round-trip. This contradicts the “corrupt state cannot poison a ledger” claim the repair code is built around.

**Cheapest correct fix.** Clamp ranges in `normalizeCampaign` (and reuse the same clamps in `createSavePayload`): `dinarii`, `imperialTreasury`, `amsTreasury` ≥ 0 and ≤ 1e9; `dominance`, `ethicalScore`, `alignment.tyranny/shadow/symbiosis` within their documented bounds; `cycle` integer ≥ 1 and ≤ 1e6; cap roster/array lengths. Keep the existing non-finite fallbacks. (Requires a captain decision on how strict to be — see below.)

**Effort:** S. **Verify:** test in `saveSystem.test.ts` importing `1e308`/`-1`/`null`/`__proto__` and asserting clamped finite values; `npm test`.

---

## RT-6 — P2 — Free Shadow via repeated sub-unit embezzlement; alignment is never bounded

**Surface:** `src/game/financeEngine.ts`, `src/game/saveSystem.ts`

**Evidence**

- `transferToPersonal` (`financeEngine.ts:231-251`) adds **+3 Shadow and +1 Ethical Debt regardless of amount** (`:245`), and never clamps `alignment.shadow` (only `ethicalScore` and `ethicalDebt` are clamped).
- `positiveAmount` floors to an integer > 0, so `amount = 1` is accepted; the UI only exposes 500-DA buttons, but the engine entry point is the real contract (and imports/saves/demo hooks route through it).
- `normalizeCampaign` stores `shadow` as whatever finite number is present (`saveSystem.ts:536`); no bound anywhere. Shadow is load-bearing: `companionLore.ts:268` flips the companion to “evil” when `shadow >= symbiosis + 6`, `strategyEngine.ts:196` returns the `shadow_syndicate` ending at `shadow >= 60`, and the `custos_umbrae` office path reads it.

**Reproduction [R]** — 10 × `transferToPersonal(c, 1)` from a 10,000-DA fiscus:

```
shadow 10 -> 40 · ethicalScore 0 -> -33 · ethicalDebt 0 -> 10 · dinarii 430 · imperialTreasury 9,990
```

The Denarii did not leave the player's control (both purses are the player's), so the entire Shadow gain is free; roughly seventeen one-DA embezzlements from a shadow of 10 reach the `shadow_syndicate` threshold of 60.

**Impact.** Shadow is the game's “hidden” progression stat and a moral-path gate; making it purchasable at 1 DA/point (engine-side) or 500 DA/point (UI) reduces the alignment system to a money faucet. Unbounded values also display as absurd percentages and can break `shadow >= symbiosis + 6` comparisons for the rest of the campaign.

**Cheapest correct fix.** Clamp `alignment.tyranny`, `.shadow`, `.symbiosis` to `0..100` (or the documented −100..100) both in `transferToPersonal` and in `normalizeCampaign`; scale the Shadow delta by amount or refuse embezzlement below a floor (e.g. 50 DA); test the clamp and a one-DA call.

**Effort:** S. **Verify:** new `financeEngine.test.ts` case asserting `shadow <= 100` after 100 one-DA embezzlements, and `saveSystem.test.ts` clamping an imported `shadow: 1e300`.

---

## RT-7 — P2 — 77/535 exported engine functions are never named by a test

**Surface:** `src/game/**`

**Method [C]** — `/tmp/rt_gaps.mjs`: for each non-test file, list `export function` names and test whether the identifier appears in any `*.test.ts`. This is name-level and understates indirect coverage, but a function never named in a test is a function whose contract is untested.

```
TOTAL exported fns 535 · never named in any test: 77

lifeSimEngine          10/31  (computeInitialStatsAndSkills, mulberry32, getMoralAlignmentInfo, computeBondStatus, performPurgatioRitual, ...)
familyRelationships     9/21  (complimentSpouseUI, giveSpouseGiftUI, ...)
polityEngine            9/19  (generateVettingInquiries, resolveVettingInquiries, getOfficeDef, getActiveOfficeBonuses, createInitialVettingState, issuePolityDirective, vetNewAutonomousCitizen, ...)
strategyEngine          7/69  (getAllSkillModifiers, getTradeMultiplier, getEffectiveLawCost, computeImperiumSurvivalScore, markusCorrectiveDirective, equipItem, ...)
combatEngine            5/17  (manhattan, getTileAt, getUnitAt, getHeroCombatBonuses, isFlankingAttack)
diplomacyEngine         4/15  (techLicensePrice, getTechDef, aetherCapacity, energyAccrualPerCycle)
saveSystem              3/15  (isValidCampaignState, buildSaveLabel, createSavePayload)
actionGating            1/6   (canUseStageGatedFeature — the master gate, only indirectly exercised)
```

**Impact.** The gating master (`canUseStageGatedFeature`), the office/skill economy (`getActiveOfficeBonuses`, `getAllSkillModifiers`, `getTradeMultiplier`, `getEffectiveLawCost`) and the polity directive path are exactly where RT-1/RT-6-class holes appear; no test would catch a regression there. `equipItem` being unexercised is the kind of gap that hides an equip/dupe bug.

**Cheapest correct fix.** Add direct, cheap tests (one case each) for the eight highest-leverage names above, starting with `canUseStageGatedFeature` (pre-vetting rejection, each stage feature) and `getEffectiveLawCost` (floor, discount caps). No production change needed.

**Effort:** S. **Verify:** `npm test` count rises; each new test names the previously unexercised function.

---

## RT-8 — P2 — The docs present audiences and race betting as bounded when neither is

**Surface:** `docs/gameplay-complete-guide.md`, `docs/arena-breeding-gambling.md`

**Evidence**

- `docs/gameplay-complete-guide.md:154` describes the Imperator audience as awarding `+85 DA & +5% Dominance` on `GRANTED` with **no cadence**, matching an engine that has none. A reader plans around a formal, occasional audience; the engine lets them press it indefinitely (RT-1).
- `docs/arena-breeding-gambling.md:123` (“Odds Lock at Placement … the sovereign who bets and then reaches onto the track is betting on their own hand”) and `:219` (“five live markets … each mid-race bet clamps to 10–500 DA”) market Ludi Cursus as a gamble with locked odds. The guide never states that the race is deterministic or that the number of bets is unlimited — the exact facts that make RT-3 a sure thing. The fate/skill framing is therefore misleading in the player's favour.
- No parity row pins an audience or race cadence, because none exists to pin.

**Impact.** Players are steered into wrong strategies (treating audience Dominance as scarce, treating side bets as variance) and the Codex reads as reliable while omitting the one constraint that matters. Synthesis should not “fix the prose” alone: the doc correction must land with RT-1/RT-3, otherwise it documents a faucet.

**Cheapest correct fix.** In the same change set as RT-1/RT-3: add the per-cycle audience limit and the race cadence/bet cap to the owning guides, and add parity rows for both new values (registry pattern already exists). If the captain chooses to keep races deterministic, say so explicitly and rename the section from gambling to “betting on your own hand”.

**Effort:** S (doc), coupled to RT-1/RT-3.

---

## Tried and found sound

These were attacked and held; listing them so synthesis does not “fix” them again.

- **Save migration & repair of non-finite state.** v1→v3 migration chain, `normalizeCampaign`, and per-field `num()`/`finiteNumber` fallbacks survive `NaN`, `Infinity`, `null`, missing arrays and huge values without throwing; `JSON.parse` with an own `__proto__` key produced no prototype pollution (repro above). Only finite out-of-range values slip (RT-5).
- **LLM-output trust is bounded where it matters.** `clampIntValue` (`server.ts:269`) bounds audience deltas to `−40..120 DA / −5..8 Dominance / −10..10 Ethics` (`:2185-2187`), torture rewards to `150–500 DA` (`:2265-2269`), news/architect/swarm values similarly; the client sanitizes Architect proposals (`worldArchitect.ts:88-89, 131-140`). No unclamped LLM→campaign effect path was found.
- **Secret handling.** Provider keys stay server-side; `GET /api/llm-config` returns metadata/health only; provider error text is passed through `redactSecrets` (`llmFailoverRouter.ts:51-60` — `sk-…`, `AIza…`, `api_key=` patterns). Live responses contained no key material.
- **One-graded-act invariants that do exist.** Torture refuses a second graded act per cycle (`tortureEngine.ts:282-289`); the slave market caps auction resale at 59 DA (`slaveEconomyEngine.ts:20,38,201`) so buy→sell is a loss; `transferToImperial` is a net loss of DA; `repay*Debt` clamps to the outstanding balance (`financeEngine.ts:170-187`); `positiveAmount` rejects zero/negative/NaN amounts.
- **Combat turn guards.** `executeAbility` rejects wrong phase, dead/absent attacker, insufficient AP, out-of-range targets and missing ally targets (`combatEngine.ts:2136-2143` and the support branch); movement/AP consumption is deterministic; no RNG seed to manipulate.
- **Determinism as a testability feature.** No `Math.random()` in the simulation engines (only in `audio.ts` and two presentation helpers); `diceRoll` is a pure map. That is why the RT-3 exploit is reproducible at all — the fix should keep determinism for tests while removing predictability from the player's copy (seed stored per race).
- **Baseline health.** `tsc --noEmit` clean, 891/891 unit tests pass at audit start; save tests are the largest suite (1,360 lines), which matches the maturity of that layer.

---

## Needs captain decision

1. **Ludi Cursus identity (RT-3).** Is the race meant to be *chance* (add a per-race seed → the finish is unknowable but tests stay deterministic) or *knowledge* (keep determinism; lock betting before the first intervention and cap one bet per market/race)? Recommendation: per-race seed **plus** one race per cycle.
2. **Audience cadence (RT-1).** One audience per cycle per authority (smallest fix), or a political-capital resource that audiences consume? Recommendation: one per cycle now; a capital resource is a later design pass.
3. **Beast economy intent (RT-2).** Is energy→DA conversion a legitimate sink? If yes, cap cloned resale (provenance cap) so the rate is bounded and documented; if no, remove profit entirely. Recommendation: cap cloned stock at clone cost.
4. **Save-clamp strictness (RT-5).** Clamp only negatives/absurdities (safe) or enforce full documented ranges (may reject hand-tuned sandbox saves)? Recommendation: clamp structural fields (`dinarii` ≥ 0, `cycle` sanity, `shadow/tyranny/symbiosis` bounds) and leave cosmetic fields alone.
5. **LAN exposure (RT-4).** Is LAN play/support intended? If yes, add a session token rather than relying on a loopback bind. Either way the rate limit is not optional once keys are configured.

---

## Appendix A — Reproduction log (nothing committed)

| # | Command / script | Result |
| :-- | :-- | :-- |
| RT-1 | `/tmp/rt_repro.ts` (`tsx`) — 12 × `buildFallbackAudienceOutcome` + `applyAudienceOutcome` | DA 640→1,660; Dom 20→80; stage citizen→hegemon; cycle 1 |
| RT-1 | live `:3919` — 3 × `curl -X POST /api/audience` | 200 each; `+45/+2`, `+60/+2`, `+70/+2`; provider `Custom OpenAI-Compatible` |
| RT-1/RT-4 | 10 rapid `curl` POSTs | 10 × 200 in 22.96 s, no 429 |
| RT-2 | `/tmp/rt_repro.ts` — 5 × `cloneBeast` + `sellBeast` | +464 DA/iteration; 1,000→3,320 DA; energy 300→0 |
| RT-3 | `/tmp/rt_race.ts` — preview, 5 × 500 bet, resolve | finish `[rival:1, …]`; DA 19,930→22,364 (+2,434) while losing |
| RT-5 | `/tmp/rt_save2.ts` — hostile v3 import | `import ok: true`; 1e308 / −500 / 1e300 / −42 survive; no pollution |
| RT-6 | `/tmp/rt_repro.ts` — 10 × `transferToPersonal(c, 1)` | shadow 10→40; ethics −33; DA +10; treasury −10 |
| RT-7 | `node /tmp/rt_gaps.mjs` | 77/535 exported functions never named by tests |

The live-server reproduction made ~13 audience requests, each of which called a configured provider once (small but real spend; disclosed here because the environment has live keys). Server was stopped afterwards.

## Appendix B — Files read (evidence base)

`server.ts` (endpoints, error middleware, listen), `src/game/{audienceEngine,raceEngine,beastLabEngine,financeEngine,saveSystem,tortureEngine,slaveEconomyEngine,worldArchitect,familyLifeEngine,imperialMissionEngine,actionGating,progressionGuide,llmFailoverRouter,combatEngine,strategyEngine}.ts`, `src/components/{CouncilView,PolityView}.tsx`, `src/App.tsx` (dispatch/gating), `docs/{gameplay-complete-guide,arena-breeding-gambling,finance-engine,servitors*,pets-and-beasts}*.md`, `src/game/*.test.ts` (names only), `package.json`.

## Appendix C — Caveats

- The working tree was **live** during the audit: other sprint members were editing `src/game/financeEngine.ts`, `strategyEngine.ts`, `App.tsx`, docs and tests, and a new `aetherCycle.ts` appeared. Line numbers above are as of this audit; function names are the stable anchor. Re-read before patching.
- Severity is judged for a single-player localStorage game. RT-4 escalates only when keys are configured (true here) and the port is reachable beyond loopback; RT-5/RT-6 require engine-level or import-level access (self-cheat) but the engine is the game's contract and is reachable through the Architect/E2E/import paths.
- The test-gap scan is name-level; functions used only indirectly are counted as gaps even if a behavioural test exercises them — treat 77 as an upper bound on uncovered exports, not a defect count.
- I did not attempt prompt-injection that requires writing a malicious save into another player's browser (no shared backend), nor did I test browser UI behaviour visually; UI claims are from reading the component code.
