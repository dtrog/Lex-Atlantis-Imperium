# Mathematician — Quantitative Audit

**Scope:** `src/game/*.ts` (pure TS engines, no React). **Method:** every number below was produced
by importing the *real* engine modules with `./node_modules/.bin/tsx` from `/tmp/math/*.ts`
(no repo files were modified, no re-implementations except where explicitly said). Campaign fixture
used throughout: `createInitialCampaign({name:'Valerius Corvus', roleId:'arbitrator', companionId:'sentinel', sigilId:'aquila', traitIds:['silver_tongued','ascetic_jurist']})`.

## Verdict

**There is no random number generator in this game.** There is a deterministic hash/dial of the
cycle counter. Only 12 `Math.random()` calls exist in all of `src/`, and **none of them touch a
contested roll** — they are audio jitter (`src/game/audio.ts:62,67`), a UI-chosen default seed
(`src/game/lifeSimEngine.ts:266`), an object id (`src/game/worldArchitect.ts:55`),
`src/game/demoWalkthrough.ts:161`, and 3-D atmosphere. Every contested outcome is a hash of
`campaign.cycle`, entity **string lengths**, and — in four cases — a quantity **the player types
into a box**.

Consequences, all measured:

1. **The marginals are honest.** `roll01` is uniform to 6 decimal places, the d16 stat roll passes
   χ², the arena bout roll is 0.5088 over 3,013 bouts, and `applyInbreeding`'s "30%" is exactly
   30.00% over 10,000 cycles. There is no clipping-to-1, no off-by-one on `d20`/`d100`, and no
   double-counted luck.
2. **The decisions are not.** Three wager stakes and one textarea length are inside the seed
   arithmetic, so the player can *compute* the winning input. A brute force over `stake ∈ [10,500]`
   found a winning wager in **300/300 cycles** (mean best stake 491, gain **+491 DA per bout** vs
   **+16 DA** for honest play). Padding a mission plan with trailing spaces rerolls the outcome for
   free: **64.2%** of 81 paddings won against a displayed 68%, and a winning padding always existed.
3. **The economy is solved, not runaway.** Capital grows ×2.3/cycle for 4 cycles, then locks at
   **+6,052 DA/cycle forever** with no decay, no maintenance and no scaling sink. Dominance caps at
   100 on **cycle 16**; the Imperial treasury caps at 1,000,000 DA on **cycle 630**. No hard wall
   exists — the most expensive sink in the game (1,400 DA) costs 0.23 cycles of saturated income.
   Separately, `borrowPersonal` accepts any amount: **1e9 spendable DA from one call**, and the
   only consequence is a cosmetic badge (`src/game/financeEngine.ts:152`).
4. **Combat contains no randomness at all.** 1,000 identical calls to `computeAttackPreview`
   returned 1 distinct damage value (29). Damage variance (sd 6.2–17.7) comes entirely from terrain
   and combos, not from dice.

Severity ordering: (a) player-controlled seeds → guaranteed win, (b) uncapped borrowing,
(c) trade-route income saturating in 4 cycles while costs stay priced for cycle 1.

---

## RNG & probability inventory

### The three generator primitives

| Primitive | Where | Verified property |
|---|---|---|
| `hashInt` + `roll01(seed)` — triple-xorshift multiply, `% 10000 / 10000` | `src/game/arenaCircuitEngine.ts:25-35`, `arenaTournamentEngine.ts:44-54`, `authorityLifeEngine.ts:19-20`, `familyLifeEngine.ts:25-26`, `missionPlannerEngine.ts:30-31` | Uniform: P(roll < 0.5) = **0.500087** over seeds 1..10⁷ (se = 1.58e-4); P(roll < 0.2) = **0.200088**. Decile χ² = **14.93** (df 9, p≈0.09). Lag-1 autocorr **−0.0015**, lag-37 **−0.0020** on the real usage stride `seed = base + 37i`. Modulo bias = 2³² mod 10⁴ = 7296 → **1.7 ppb**. Granularity 1e-4 (10,000 values). |
| `mulberry32` | `src/game/lifeSimEngine.ts:232-245`, `characterGeneration.ts:10-19` | A genuine 32-bit PRNG. Only used for character generation and spouse dynamics. |
| Linear "rolls": `(cycle*k + Σ lengths*c + stake*c) % 100` | `src/game/beastArenaEngine.ts:120,174`, `beastLabEngine.ts:207,258,375,420,534,536`, `eugenicsGeneticsEngine.ts:58`, `strategyEngine.ts:2017`, `imperatorTemperament.ts:30-34` | **Not a generator.** A closed-form function of the cycle counter and string lengths. Period ≤ 100 or 10,000; fully invertible by the player. |

### Contested rolls

| Roll | Where (file:line) | Formula | Fair? | Issue |
|---|---|---|---|---|
| Character stats (7 × d16) | `lifeSimEngine.ts:271-277` | `roll = 3 + floor(rng()*16)`; `delta = round((roll−10)/8*7)`; `clampStat(base+delta)` | Marginal **yes** — d16 faces χ² = **12.25** (df 15, p≈0.66) | Clamp to 3..12 truncates *after* the offset, producing a bimodal stat. N=200,000: **P(agility=3) = 0.3745**, **P(charisma=12) = 0.4378**, **P(charisma≤4) = 0.0000**. Mean 6.19–9.45, sd 2.78–3.38. 31–44% of every roll is pinned to an endpoint. |
| Tournament bout | `arenaTournamentEngine.ts:680-683` | `aWinChance = clamp(a.power/(a.power+b.power), 0.08, 0.92)`; `aWon = favourRoll(roll01(seed), luckBias, playerIsA) < aWinChance` | **Yes, and correctly one-sided** | `favourLow = playerIsA` is right for both sides; luck is applied **once**. Measured bout rate 0.5088/3,013 (z = 0.97, p = 0.33). But `seed = cycle*1009 + id.length*131 + round*57 + a.key.length*17 + b.key.length*11` — **string lengths only**. See the degeneracy proof below. |
| Tournament odds display | `arenaTournamentEngine.ts:1089-1096, 1146` | `winChancePct = round((power/(power+meanFieldPower))^rounds * 100)` | **No** | Omits `luckBias`. Displayed **25%** at luck 1/6/12; realised **16.40% / 25.50% / 36.63%**. Ratio error **1.51× / 0.97× / 0.68×**. Also sets `imperatorPresent = Boolean(demand) \|\| false`, dropping the 35% roll used by `startTournament`. |
| Arena demand issued? | `arenaCircuitEngine.ts:249-255` | `roll = roll01(cycle*733 + wickedness*31 + tournamentsHeld*17)`; `null` iff benevolent & roll>0.45, pragmatic & roll>0.72 | Deterministic | After cycle 16 `wickedness` saturates at 100 → seed is a pure function of `cycle`. **Sadistic never returns null** → a new obligation every cycle → `suspicionOnFail` (4–7) accrues every cycle. |
| Arena demand template | `arenaCircuitEngine.ts:237-241` | cumulative thresholds 0.34 / 0.62 / 0.82 / else | Marginally 34/28/20/18% | Reuses the **same** `roll` that decided whether to issue the demand. Any demand issued at roll<0.34 is guaranteed to be the blood card → the branches are perfectly correlated. |
| Beast arena competition | `beastArenaEngine.ts:119-122` | `((cycle*37 + power*13 + **stake**) % 100)/100 < clamp(power/110, 0.1, 0.92)` | **No** | **`stake` is a player input inside the roll.** Brute force 491 stakes → a winning stake exists in **300/300** cycles. Even honestly, `winChance = power/110` gives positive EV for any beast with power > 55. |
| Sentient sent to the arena | `beastArenaEngine.ts:174-175` | `(cycle*29 + **stake**\*7 + name.length) % 100 < 30` | **No** | Same exploit, inverted: the player *wants* failure (`dinarii += stake*2`, `:196`). `gcd(7,100)=1` so every survival roll is reachable. |
| Beast pit bout | `beastLabEngine.ts:534-537` | `((cycle*61 + power*17 + **stake**) % 100)/100 < clamp(p/(p+e), 0.1, 0.9)` | **No** | Measured EV with stake optimisation: **+1,012.87 DA per bout**, positive in 500/500 cycles. `imperatorPresent` uses the same stake again (`:536`). |
| Inbreeding monstrous litter | `beastLabEngine.ts:207-208` | `(cycle*53 + progeny.name.length*7) % 100 < 30` | Long-run **exactly** 30.00% | Period-100. Because `gcd(53,100)=1` the rate is exactly 0.30 for every name length 6..30 (measured 10,000 cycles → **0.3000**), but the outcome at *this* cycle is knowable in advance. |
| Cross-breed bonus / exposure / hybrid | `beastLabEngine.ts:420`, `:375`, `:258` | `(cycle*k + a.id.length + b.id.length) % 100` | Deterministic | Only id **lengths**. `beast_molossian_hound` and `beast_caspian_panther` are both 21 chars → identical outcomes forever. |
| Genetic experiment mutation | `eugenicsGeneticsEngine.ts:58-59` | `(cycle*31 + id.length*17 + **slave.health**) % 100 < (health<45 ? 55 : 20)` | **No** | `health` is both an input to the roll and the output of it → a closed deterministic feedback loop, not a probability. |
| Mission plan outcome | `missionPlannerEngine.ts:379-388` | `rollValue*100 < successChance`, seed includes `**planText.length** * 7` | Marginal over seeds only | Player pads the plan with spaces (browser textareas preserve them, `words` is computed on `.trim()`) → identical `successChance`, new roll. Free infinite reroll. |
| Spouse discipline backfire | `spouseDynamics.ts:278-282` | `favourRoll(mulberry32(cycle*6173+grievance*31)(), luckBias, false) < (grievance≥70 ? 0.5 : 0.2)` | **Yes** | Luck applied once, in the right direction. Seed depends on `grievance`, which the action mutates → consecutive attempts do differ. |
| Adultery caught | `spouseDynamics.ts:362-364` | `favourRoll(mulberry32(cycle*4051 + **slaveId.length**\*23 + spouse.length*11)(), luckBias, false) < 0.5` | Marginal fine | id length only → every slave whose id has the same length produces the identical roll the same cycle. |
| Imperator starting mood | `imperatorTemperament.ts:30-34` | `seed = Σ(profile id lengths · c)`, `roll = seed % 100`, `clamp(roll − 55, −45, 45)` | **No** | Exact enumeration of all 100 residues: **benevolent 16%, pragmatic 79%, sadistic 5%**. Mean **−4.95**, min **−45** (mass 11%), max **+44** — `+45` is unreachable because `roll ≤ 99` and `clamp` only bites on the low side. Asymmetric by 3.2×. |
| Heir misbehaviour | `strategyEngine.ts:2017` | `(cycle*31 + hashHeirId(id)) % 100 < score`, `score ∈ [2,92]` | Marginal acceptable | `hashHeirId` hashes the **id string**, and heir ids embed `Date.now()` (`lifeSimEngine.ts:1104`) → the only genuinely unpredictable seed in the game, accidentally. |
| d20 / d100 face | `diceRoll.ts:7-10` | `floor(clamp(result, 0, 0.999999) * sides) + 1`, then `min(n, sides)` | **Yes** | No off-by-one: 0 → face 1, 0.999999 → face `sides`; boundaries are exclusive, consistent with `<` thresholds. Correct. |
| Combat damage | `combatEngine.ts:290-306` | `raw = baseDamage + round(attack*0.45)` × terrain multipliers; `max(4, raw − armor)` | **No roll exists** | 1,000 identical calls → 1 distinct value. No hit chance, no crit, no variance. |

### Degeneracy proof (the decisive measurement)

`seed` uses `a.key.length` / `b.key.length`, never the identity. Taming every beast and running
**200 tournaments per beast**, the roll traces are *byte-identical* across different animals:

| Beast key | key length | wins/200 | round-1 rolls (cycles 1–3) |
|---|---|---|---|
| `beast:beast_molossian_hound` | 27 | **61** | `0.0633\|0.0111 ; 0.4506\|0.5178 ; 0.0987\|0.9863` |
| `beast:beast_caspian_panther` | 27 | **61** | `0.0633\|0.0111 ; 0.4506\|0.5178 ; 0.0987\|0.9863` |
| `beast:beast_alpine_wolf` | 26 | **57** | `0.1480\|0.9926 ; 0.2085\|0.3946 ; 0.0536\|0.4480` |
| `beast:beast_lycan_ghoul` | 26 | **57** | `0.1480\|0.9926 ; 0.2085\|0.3946 ; 0.0536\|0.4480` |
| `beast:beast_black_mamba` | 26 | **57** | `0.1480\|0.9926 ; 0.2085\|0.3946 ; 0.0536\|0.4480` |
| `beast:beast_bengal_tiger` | 25 | **53** | `0.7373 ; 0.4891\|0.9857 ; 0.7524` |
| `beast:beast_lycan_thrall` | 25 | **53** | `0.7373 ; 0.4891\|0.9857 ; 0.7524` |

Three unrelated species are locked to the same dice because their names share a character count.
Re-entering the same category in the same cycle reproduces the bracket exactly
(`simulateTournament` output byte-identical, same winner, verified at cycle 7).

---

## Simulation results

All experiments import the real engines. Scripts: `/tmp/math/{stats,arena,exploit,misc,econ,greedy2,combat3,plan3,estimate,degen,energy,hash2}.ts`.

### E1 — Character stat generation (`rollCharacterStats`, N = 200,000, seed = `i·2654435761 mod 2³²`)

| stat | mean | sd | min | max | P(=3) | P(=12) |
|---|---|---|---|---|---|---|
| might | 6.8218 | 3.3803 | 3 | 12 | 0.3116 | 0.1263 |
| agility | 6.1886 | 3.1458 | 3 | 12 | **0.3745** | 0.0620 |
| intellect | 8.1959 | 3.3749 | 3 | 12 | 0.1245 | 0.3127 |
| charisma | 9.4464 | 2.7789 | **4** | 12 | 0.0000 | **0.4378** |
| cunning | 8.1888 | 3.3747 | 3 | 12 | 0.1249 | 0.3121 |
| resilience | 6.8227 | 3.3766 | 3 | 12 | 0.3115 | 0.1255 |
| luck | 6.8108 | 3.3749 | 3 | 12 | 0.3128 | 0.1247 |

Underlying d16 faces: 87,255 / 87,292 / 87,093 / … / 87,642 over 16 bins; **χ² = 12.25, df 15**
(critical 37.7 at α = 0.001) — the raw dice are perfect. **Verdict: the roll is fair; the
clamp destroys the shape.** 31–44% of outcomes are pinned to floor or ceiling, so a "mid" character
is *rarer* than an extreme one. `computePersuasionStrength` (`lifeSimEngine.ts:282`) divides by 22 and
depends on `intellect+charisma`, both of which pile up at 12 — Charisma 12 is a 44% outcome, not a
rare one.

### E2 — Arena tournament (`beast_venatio`, 2,000 cycles, then 4,000 per luck value)

| metric | value |
|---|---|
| tournament win rate (neutral luck) | **0.2600** (520/2,000) |
| per-bout win rate | **0.5088** (1,533/3,013); z = 0.97, two-sided **p = 0.33** |
| round-1 roll | mean **0.4986**, sd **0.2903** (uniform: 0.5 / 0.2887, se = 0.0046), min 0, max 0.9998 |
| distinct rolls over 2,000 cycles | **1,821** (expected for 10⁴ bins ≈ 1,810) |

Win rate vs luck (N = 4,000 each) — this is the cleanest evidence the luck tilt is honest and
single-counted:

| luck | bias | realised win rate | predicted `(0.5+bias)²` |
|---|---|---|---|
| 1 | −0.10 | **16.40%** | 16.0% |
| 6 | 0 | **25.50%** | 25.0% |
| 12 | +0.10 | **36.63%** | 36.3% |

**Verdict: fair.** Each bout gains exactly ±0.10 from the luck range, applied once, in the correct
direction for both bracket sides. The displayed `estimateTournament` figure is **25% at every luck
value** — i.e. the UI is right only at luck 6.

### E3 — Inbreeding (`applyInbreeding` over cycles 1..10,000, and separately per name length 6..30)

- Monstrous rate: **0.3000** (3,000/10,000) — exactly the documented 30%.
- For every name length 6..30: **0.30** (1,000 cycles each).
- **Verdict: the long-run rate is exactly right; the process is a period-100 clock.** With
  `gcd(53,100)=1`, `(53c + 7L) mod 100` walks all 100 residues, delivering precisely 30 monstrous
  cycles per 100 — but a player who tracks the cycle knows each litter's outcome before paying.

### E4 — Imperator temperament (exact enumeration of all 100 `seed % 100` residues)

| bucket | share |
|---|---|
| benevolent (≤ −40) | **16%** |
| pragmatic (−39..39) | **79%** |
| sadistic (≥ 40) | **5%** |

mean **−4.95**, min **−45** (11% of all profiles), max **+44**. **Verdict: does not match the
documented intent** ("most Imperators begin somewhere in the cold middle; a few are saints or
monsters") — the distribution is skewed negative and the upper tail is truncated, so the
"most evil Imperator" is unreachable at creation.

### E5 — Combat damage (`createCombatEncounter(nation, 'brawl')`, all abilities × targets × 45 free tiles)

| ability | n | mean | sd | min | max | distinct values |
|---|---|---|---|---|---|---|
| `bolter_shot` | 50 | 31.62 | 4.36 | 29 | 44 | 5 |
| `promethium_igniter` | 50 | 31.98 | 6.22 | 27 | 49 | 8 |
| `cryo_sanction` | 50 | 45.60 | 17.70 | 27 | 88 | 8 |
| `void_stiletto` | 50 | 52.08 | 15.44 | 36 | 93 | 8 |

1,000 identical `computeAttackPreview` calls → **1 distinct value (29)**. Against `armor = 40` the
damage is **4** (the `Math.max(4, raw − armor)` floor binds). **Verdict: zero stochasticity.** All
observed spread is terrain (`high_ground ×1.25`, `flanking ×1.35`, `cover ×0.7`, `exposed ×1.25`,
`aether_conduit ×1.2`) and elemental combos. A tactical RPG with no to-hit roll, no crit and no
damage variance is fully solvable by search.

### E6 — Mission-plan reroll (`assessMissionPlan` + the exact seed at `missionPlannerEngine.ts:379-388`)

Fixed plan, fixed event, `approach = 'law'`, 81 paddings of trailing spaces:

- `successChance` changed **0 / 81** times (trailing spaces are trimmed before word counting).
- Roll sequence (as %): `37, 78, 70, 54, 82, 25, 75, 7, 35, 36, 82, 29, 6, 71, 92, 93, …`
- Winning paddings: **52 / 81 = 64.2%** against a displayed **68%**; a winning padding appears at
  **pad 0**, and with 81 tries the probability of never seeing a win is `0.32⁸¹ ≈ 10⁻⁴⁰`.
- **Verdict: a free, costless, unlimited reroll.** The engine's own `successChance` is the *only*
  thing that matters, and it can always be realised.

### E7 — Stake-controlled wagers (`enterArenaCompetition`, `runBeastBout`, `enterSentientInArena`)

Brute force over all 491 legal stakes, per cycle:

| action | cycles with a winning stake | best-stake gain | honest fixed stake 100 |
|---|---|---|---|
| `enterArenaCompetition` | **300 / 300** | mean **+490.97 DA** (min stake 458, max 500) | **+16.00 DA** |
| `runBeastBout` | **500 / 500** | mean **+1,012.87 DA** | — |

Compounding the optimal wager (25-cycle snapshots): `425,276 → 450,640 → 475,922 → 501,374 →
526,682 → 552,046 → 577,312 → 602,748` DA — a constant +25,300 DA per 25 cycles on top of any
starting pile, from a **single repeatable action with no cooldown inside one cycle** (verified: 1,000
identical calls at fixed cycle and stake return the identical result).

---

## Economy dynamics

### State map and eigenvalues

Linearising the per-cycle map for the three accumulating stocks, with `totalNet` (trade) and
`totalTax`/`treasuryGain` (polity) independent of the stock levels:

```
D' = D + totalNet                                    →  ∂D'/∂D = 1
A' = A + totalTax + treasuryGain                     →  ∂A'/∂A = 1
T' = T + round(0.1·A) + round(dominance/10)          →  ∂T'/∂T = 1,  ∂T'/∂A = 0.1
```

The Jacobian is block-triangular with a **2×2 Jordan block at λ = 1** coupling `T` to `A`.
**The dominant eigenvalue is exactly 1 — a marginal integrator, no exponential runaway, no decay.**
The Jordan structure is what makes `T` quadratic rather than linear; the dominant *term* is
`0.1·A(t)`, i.e. the AMS semantic tax on the trade treasury.

Measured fits over 1,200 passive cycles (`/tmp/math/econ.ts`):

| stock | law | evidence |
|---|---|---|
| player purse `D` | `D(t) ≈ 903 + 572·t` | cycle 100: 58,114; 500: 287,654; 1,200: 689,796 — increments flat at 490–660 |
| AMS treasury `A` | `A(t) ≈ 120 + 50.3·t` | cycle 100: 5,153; 600: 29,723; 1,200: 59,140 |
| Imperial treasury `T` | `T(t) ≈ 2,000 + 12·t + **2.51·t²**` | cycle 100: 29,495 (fit 27,300); 400: 409,709 (fit 405,600); 600: 908,662 (fit 909,200) — **quadratic, R² > 0.999** |

### Fixed points and saturation

| quantity | attractor | when | mechanism |
|---|---|---|---|
| `dominance` | **100** | **cycle 16** | `Math.min(100, dominance + gain)` at `polityEngine.ts:1804` |
| `imperatorWickedness` | **+100** | **cycle 16** | drift ≥ +5/cycle, monotonically non-decreasing; crosses 40 (sadistic) at **cycle 6** |
| `energyStockpile` | **60** (no plant) / **300** / **500** | immediate | `source: diplomacyEngine.ts:515-520`; with no plant `output = 0` → frozen forever |
| `imperialTreasury` | **1,000,000** (clamp) | **cycle 630** | `financeEngine.ts:148` |
| `oppositionPower` | 97–100 | cycle ~40 | mean faction influence + notoriety/4 |

`energy` deserves a note: it is the *only* hard wall in the game. Without a plant the stock is frozen
at its seed of 60 (`strategyEngine.ts:431`) because `accrueEnergy` early-returns on `output ≤ 0`.
The cheapest research costs 20 and the dearest 360, so 4 techs are permanently unbuyable until the
player spends 180 DA on an Aether Coil (+4 energy/cycle). No circular deadlock exists
(`void_capacitor` costs 120 and lifts the cap 300 → 500, unlocking `apotheosis_engine` at 360).

### Runaway / wall: the regime flip is cycle 4

Greedy reinvestment of all income into trade routes (`establishTradeRoute`, 110 DA each, 45 possible
pairs among 10 nations, `/tmp/math/greedy2.ts`):

| cycle | dinarii after | routes | income that cycle | regime |
|---|---|---|---|---|
| 1 | 858 | 5 | +838 | **exponential** (route payback 0.82 cycles → capital ×2.3/cycle) |
| 2 | 1,952 | 12 | +1,864 | exponential |
| 3 | 4,020 | 29 | +3,938 | exponential |
| **4** | **8,473** | **45 (all)** | **+6,213** | **linear, saturated** |
| 8 | 32,908 | 45 | +5,853 | linear |
| 20 | 105,491 | 45 | +6,017 | linear |

- Total route income at saturation: **6,001 DA/cycle** for **4,950 DA** of capital — **payback 0.82
  cycles, ROI 122%/cycle**, and no upkeep, no price feedback (yields are a fixed function of
  `tradeValue`; `aetherCores` price rises to 234 with 45 routes, but yields do not read prices).
- **No hard wall.** The most expensive sink in the catalogue is the Singularity Spire at 1,400 DA
  (`diplomacyEngine.ts:213`), which is 0.23 cycles of saturated income. Nothing in the game gates
  on wealth.
- **No exponential runaway either** — precisely because routes are capped at C(10,2) = 45 and the
  trade multiplier is a bounded sum of law/office bonuses.

**Statement of the pathology in one line:** the economy is an exponential for 4 cycles and then a
permanent linear treadmill; a competent player has solved it (all income-maximising purchases made,
all multipliers maxed) by **cycle 4–8**, while the price list remains calibrated for a player holding
~500 DA. From cycle 8 onward money is a scoreboard, not a resource.

The literal exception — unlimited money *within a cycle* — has three independent routes, none of
which need the economy at all: `borrowPersonal` (any amount, no limit, no enforcement), the
stake-seeded arena, and the plan-padding reroll (which converts missions into free income).

---

## Numeric hazards

Ranked by reachability. Each was reproduced, not inferred.

1. **`borrowPersonal` has no credit limit and debt is never enforced.**
   `financeEngine.ts:27-38` accepts `amount` unchanged (`Math.max(0, Math.floor(amount))`) with no
   cap, no credit check, no dominance gate. One call with `1e9` yields
   `dinarii = 1,000,000,460`, `personalDebt = 1,000,000,000`. The only consequence of debt is
   `debtCrisis = true` (`financeEngine.ts:144-145`), which records the `gambling_addict` deed
   (`:152-154`) and renders a warning in `src/components/PolityView.tsx:1187`. **Nothing seizes the
   purse, blocks an action, or ends the game.** `personalNetWorth` stays at 460, proving the debt is
   tracked — it is simply never collected.
2. **Divide-by-zero → silent side-B bias in the tournament.** `clamp(0/(0+0), 0.08, 0.92)` returns
   **`NaN`** (verified), and `boutRoll < NaN` is always `false`, so such a bout is awarded to side B
   with probability 1. `arenaTournamentEngine.ts:680`. Unreachable today because
   `cpuPower = Math.max(8, …)` and `characterPower` is floored, but it is one balance tweak away.
3. **Float precision ceiling on money.** `dinarii` is never clamped (contrast
   `imperialTreasury` at `financeEngine.ts:148`, clamp `[0, 1e6]`). The arena path adds raw
   `stake` (`beastArenaEngine.ts:131`, `:195`), so repeated wagering can push the purse past
   `Number.MAX_SAFE_INTEGER = 9.007e15`, where the ulp is 2 and odd DA amounts are silently rounded.
   Verified: `2⁵³ + 10×490` is exact (even), `2⁵³ + 491` is not.
4. **Interest rounding freezes small debts.** `accrueInterest` (`financeEngine.ts:132-137`) uses
   `Math.round(debt × 1.05)`. Verified: debt **1 → 1**, **2 → 2**, **4 → 4** (`1.05→1`, `2.1→2`,
   `4.2→4`). Debts under 5 DA are permanently interest-free, and the early-return at `:135` makes the
   engine report "no change" rather than "no interest".
5. **`Date.now()` inside "pure" engines.** `lifeSimEngine.ts:1104` (`heir_${Date.now()}_…`) and
   `strategyEngine.ts:2224` (`route_…_${Date.now()}`) break determinism and can collide if two are
   created in the same millisecond. Ironically this is the game's only true entropy.
6. **No `Number.isFinite` guard on the money path.** `worldArchitect.ts:446,707` defensively repairs
   `!Number.isFinite(dinarii) || dinarii < 0` — which is good evidence NaN has been observed in
   practice — but `advanceGlobalCycle` and `financeEngine` apply no such check. Verified non-issues:
   `computeOppositionIndex` (empty factions → 0, guarded at `strategyEngine.ts:140`),
   `computeImperiumSurvivalScore` (empty nations → 65, guarded by `Math.max(1, length)` at `:133`),
   `computeGeneticPurity` (empty → 0), `computeEnergyOutput` (empty → 0). Verified real crash:
   `advanceGlobalCycle` on a state with `nations: []` throws `TypeError: Cannot read properties of
   undefined (reading 'name')` rather than degrading.
7. **Negative-currency surface.** Most mutations are `Math.max(0, …)`-guarded, but
   `strategyEngine.ts:740` (`dinarii: campaign.dinarii + dinariiDelta`) and `:2975`
   (`counterDinariiCost` path) are not. A negative `dinarii` is renderable, and every purchase gate
   (`if (campaign.dinarii < cost)`) then silently permits everything, because `-50 < 180`.
8. **Energy income is unbounded in principle, capped in practice.** `expandPowerPlant`
   (`diplomacyEngine.ts:272-280`) rejects *downgrades* (`tier < maxTier`) but not *rebuilds of the
   same tier*, so N Aether Coils can be bought (180 DA each) giving `20N` output via the uncapped
   `reduce` in `computeEnergyOutput` (`:507-512`). Harmless today only because `energyStockpile` is
   clamped to 300/500.

---

## 6 proposed assertions

Each is a unit test the repo should carry, with the measured current value beside it.

1. **`rng.roll01.isUniform`** — over `seed = 1..1_000_000`, `P(roll01(seed) < 0.5)` shall be
   `0.500 ± 0.002`, and the decile χ²(9) shall be `< 27.9`. *Currently **passes** (0.500087 over 10⁷;
   χ² = 14.93). Why: this is the one primitive every other roll rests on, and `% 10000` is exactly
   the kind of place a modulo bias (theoretical 1.7 ppb here) could be introduced by an edit.*

2. **`arena.tournament.boutRoll.isUnbiased`** — with neutral luck, over ≥ 3,000 resolved bouts the
   player's per-bout win rate shall lie in `0.50 ± 0.01`; and with `luck = 12` / `luck = 1` the
   tournament win rate shall lie in `(0.5 ± bias)² ± 0.02`. *Currently **passes**
   (0.5088 / 36.63% vs 36.3% / 16.40% vs 16.0%). Why: it pins the `favourLow = playerIsA`
   orientation and the single-application rule, which is the easiest thing to invert in a refactor.*

3. **`arena.estimate.matchesSimulation`** — for `luck ∈ {1, 6, 12}`,
   `|estimateTournament(...).winChancePct/100 − empiricalWinRate| ≤ 0.03`. *Currently **FAILS**:
   displayed 25% at all three, realised 16.40% / 25.50% / 36.63% (errors 8.6 / 0.5 / 11.6 points).
   Why: the estimator omits `luckBias`, so the number the player is shown to make a 1,000 DA wager is
   wrong by up to 1.5×.*

4. **`beast.arena.stakeCannotBuyTheRoll`** — for any cycle and any beast, the set of stakes in
   `[10, 500]` whose expected value is positive shall be at most `winChance` of all stakes, i.e.
   `|{s : EV(s) > 0}| / 491 ≤ winChance + 0.02`; equivalently, the outcome must not be a function of
   `stake` alone. *Currently **FAILS** outright: a positive-EV stake exists in **300/300** cycles
   (mean +490.97 DA, vs +16 DA honest), and `runBeastBout` is positive in 500/500 (mean +1,012.87).
   Why: this is the single largest money exploit in the codebase and it is silent — the UI advertises
   a wager, not a choose-your-own-outcome.*

5. **`economy.noRunawayNoWall`** — from a fresh campaign, greedily reinvesting income for 30 cycles,
   (a) `dinarii` growth shall be non-negative every cycle, and (b) the ratio
   `income / mostExpensiveAffordableSink` shall not exceed 10 at cycle 30. *Currently **FAILS (b)**:
   income is 6,013 DA/cycle while the dearest sink is 1,400 DA (ratio 4.3 at cycle 4 decaying to
   ~0.23 "sinks per cycle of income" forever). Companion assertion for the other direction:
   `energyStockpile` shall not be identically constant for 100 consecutive cycles once a plant exists
   — it is frozen at 60 for players who never build one. Why: it converts "the economy is solved by
   cycle 4" from a review opinion into a regression test.*

6. **`finance.borrowing.isBounded`** — `borrowPersonal` shall reject any amount above a
   dominance/purse-derived limit, and within 2 cycles of `debtCrisis` either `dinarii` shall be
   reduced by the debt or the campaign shall enter a loss state; and for all reachable states,
   `Number.isFinite(dinarii) && dinarii >= 0 && Number.isFinite(personalDebt)`. *Currently **FAILS**:
   `borrowPersonal(c, 1e9)` succeeds and returns `dinarii = 1,000,000,460` with a badge as the only
   cost; `advanceGlobalCycle` throws on an empty `nations` array. Why: debt is the one system whose
   entire purpose is to impose a cost, and it imposes none.*

*(Runner-up, if a 7th is wanted: `inbreeding.rateIsNotAClock` — the monstrous rate shall be
`0.30 ± 0.01` over 10,000 independent seeds **and** shall not be a function of `cycle mod 100`;
it currently passes the first half exactly — 0.3000 — and fails the second by construction.)*

---

## Top 3 changes

**1. Re-seed every contested roll from state the player cannot type, and add a per-cycle nonce.**
Hash `(campaignSeed, cycle, entity.id, actionCounter)`, never `cycle`, never any `.length`, never
`stake`, never `planText.length`. Concretely, in priority order:
`beastArenaEngine.ts:120,174`, `beastLabEngine.ts:534,536`, `missionPlannerEngine.ts:379-388`,
`arenaTournamentEngine.ts:681`, `eugenicsGeneticsEngine.ts:58`, `imperatorTemperament.ts:30`.
Measured impact: removes a guaranteed-positive wager in 300/300 cycles (mean +491 DA), a
guaranteed-positive bout in 500/500 (+1,013 DA), a 100% mission reroll at 64.2% per attempt, and a
set of beast outcomes where three species share one die. Incrementing `actionCounter` on every
attempt also removes the "same cycle retry is identical" bug, which is the root cause of the two
other exploits (the player can currently scan 491 stakes with zero risk because the scan itself
costs nothing and reveals the answer before the real bet).

**2. Make debt real: a credit limit, interest that does not round to zero, and enforcement.**
`financeEngine.ts:27-38` needs `maxLoan = clamp(personalNetWorth·k, 0, dominance·C)`; `:132-137`
needs `Math.ceil` (or cents) so debts below 5 DA still accrue; and `:152` must seize assets / impose
a loss state instead of recording a deed. Measured impact: closes a one-call 1e9 DA injection and the
`dinarii ≥ 2⁵³` precision hazard. This is the cheapest fix with the largest effect, because unlike
the arena it needs no balance tuning — only a precondition that was obviously intended
(`DEBT_CRISIS_THRESHOLD` already exists and is unused for anything punitive).

**3. Give the saturated economy something that scales with it — or cap the route income.**
At cycle 4 the player holds 45 routes worth 6,001 DA/cycle against a 1,400 DA price ceiling; the
whole catalogue is then free. Either (a) add per-route upkeep proportional to `dominance` so the
fixed point moves with progress, (b) make `gross` read `marketPrices` (which already inflate —
aetherCores 234 at 45 routes — but are ignored by `advanceGlobalCycle`), or (c) re-price the top tier
of sinks (Spire 1,400 → ~60,000) and add sinks that consume a *fraction* of income. Measured target:
`income / dearest sink` should stay in `[1, 3]` at cycles 4, 20 and 100, instead of 4.3 → 4.3 → 4.3
today. Note the linear (not exponential) character of the current curve — the dominant eigenvalue is
exactly 1 — so this is a *pricing* problem, not a *stability* problem; no new cap is needed, only a
sink that grows.

---

### Appendix — reproduction

```
/tmp/math/stats.ts     E1  200k stat rolls, χ² on d16 faces
/tmp/math/arena.ts     E2  2,000 tournaments, bout roll moments, same-cycle determinism
/tmp/math/estimate.ts  E2b realised vs displayed odds at luck 1/6/12
/tmp/math/degen.ts     E2c roll-trace identity across equal-length beast keys
/tmp/math/misc.ts      E3/E4  inbreeding 10k cycles, temperament enumeration, heir recurrence
/tmp/math/combat3.ts   E5  combat damage distribution and determinism
/tmp/math/plan3.ts     E6  plan-padding reroll (81 paddings)
/tmp/math/exploit.ts   E7  stake brute force, 300/300 and 500/500
/tmp/math/econ.ts      1,200-cycle economy trace, saturation cycles
/tmp/math/greedy2.ts   cycle-4 regime flip, 45-route saturation
/tmp/math/hash.js|hash2.js  roll01 uniformity at 1e7, autocorrelation
/tmp/math/hazards.ts   NaN, divide-by-zero, debt rounding, 2^53
/tmp/math/energy.ts    energy caps and tech reachability
```
No background processes were left running. No repository file other than this report was created or
modified.
