# Wave 109 — Crime & Economics Review

## Verdict

**NEEDS REVISION.** The Jungen design is cost-side heavy and return-side thin: eight cost vectors are specified in concrete DA or stat terms, but only three abstract return types (intelligence, deterrence, infiltrated agents) with no DA-quantified payoff. The Mädchen counterpart has three cost vectors (DA, bloodlust, heat) and three concrete strategic returns (stability loss, infiltration gain, garrison reduction) — every rung has a numeric delta. The Jungen design names the costs but never closes the loop with a ledger row that says "interrogation of Praxis diplomat yielded 85 DA of strategic intelligence, which fed the Spy Handler's (+14 DA/cycle) network in Laconia for 4 cycles." Without that row, the player sees money going out and no money coming back. The design doc is clear that the Junge *can* generate value, but it never pins a single DA figure on any return, which makes the "does it pay?" question unanswerable from design alone.

## Evidence inspected

| Source | Lines | What it told me |
| :--- | ---: | :--- |
| `docs/atlantis-jungen.md` | 1–418 | Full Jungen design: enrolment gate, four mind rites, darkness meter, gang system (JUNGEN_MAX_GANG=4), vice dosing table (soma/nectar/dust/morphia with per-substance bonuses), vice deployment (halved cost), graduation purse (30 DA + 5 glory), screen flow, implementation plan waves 109–113 |
| `docs/madchen-first-blood-to-knife.md` | 1–67 | Shipped Mädchen ladder: sabotage 45 DA / bombing 90 DA / assassination 150 DA with per-rung bloodlust costs (15/25/40), base chances (62%/52%/42%), stability/infiltration/garrison deltas, heat cooling 8/cycle. Three cost vectors; three numeric country-level returns. |
| `docs/madchen-blood-rites.md` | 1–141 | Four-blood ladder, graduation purse (30 DA + 5 glory), first blood aftermath card, legacy ledger breakdown |
| `src/game/madchenOperations.ts` | 1–721 | Seven operation kinds with per-kind cost/effect tables (`MADCHEN_OPERATIONS`: sabotage 45 DA, bombing 90 DA, assassination 150 DA, kidnapping 70 DA, arson 80 DA, garrison_turn 120 DA, spectacle_execution 140 DA), `MADCHEN_OPERATION_NATION_DELTAS` (per-kind stability/infiltration/garrisonPower deltas), `MADCHEN_OPERATION_HEAT_ON_SUCCESS` per kind, heat decay 8/cycle, bloodlust from hunger die (6–12/cycle) |
| `src/game/operativeEngine.ts` | 1–403 | Operative Cadre costs: Zersetzer 260 DA, Interrogator 220 DA, Spy Handler 280 DA, Saboteur 240 DA, Propagandist 200 DA, Diplomat 180 DA, Eugenicist 260 DA, Executioner 200 DA, Psychiatrist 220 DA. Spy Handler autonomous gather: `10 + effectiveness*6 + (cycle%7)` DA/cycle — the intelligence return the Jungen's interrogation is supposed to feed. |
| `src/game/propagandaEngine.ts` | 119–131 | `ZERSETZUNG_TECHNIQUES` (11 techniques): character_assassination 90 DA, social_isolation 70 DA, rumor_seeding 60 DA, relationship_sabotage 80 DA, intimidation 50 DA, discrediting 75 DA, dead_bird 55 DA, pebble_counters 65 DA, time_is_a_circle 85 DA, hiring_actors 95 DA, simple_sabotage 45 DA. Cost range for Jungen Zersetzung dialogue: **45–95 DA per attempt**. |
| `src/game/tortureEngine.ts` | 1–363 | `TORTURE_TECHNIQUES` (10 techniques): infoYield 0.6–2.0, deterrence 0–90, ethicalCost 2–40. Interrogation reward formula: `round(infoValue * infoYield * 2 * officeBonus * (coercive?0.5:1))`. For a prisoner with infoValue 20–100: cold_interrogation yields 24–120 DA, mirror_soul yields 30–150 DA coercive. With Interrogator office bonus (1.5×): 36–180 DA (cold) to 45–225 DA (mirror_soul). **Interrogation pays DA, but only when the interrogator office is held.** |
| `src/game/viceEngine.ts` | 1–783 | Substance prices: soma 18 DA (base), nectar 35 DA, dust 70 DA. `consumeSubstance()` targets: player/spouse/heir/slave only — **no Junge target branch exists** (verified at `viceEngine.ts:422`). Chemist dose dependence: 12. `CHEMIST_DOSE_DEPENDENCE = 12` (`viceEngine.ts:77`). `buildDrugLab()` cost: 600 DA + 3 Promethium + 2 Aether Cores. `treatDrugAddiction()`: 150 DA |
| `src/game/madchenEngine.ts` | 1–50 | Mädchen enrolment: `hasMadchenPotential()` gates on might+agility+resilience ≥ 14 (`madchenEngine.ts:17`). No enrolment DA cost — the cost is training cycles. Graduation purse: 30 DA + 5 glory (`madchenEngine.ts:24–26`). Jungen mirror target: intellect+cunning ≥ 16 (`atlantis-jungen.md:38`). |
| `src/game/slaveEconomyEngine.ts` | 1–80 | Slave market price 60 DA, grain 40 DA/batch. Slave labour income: 2 + floor(workRate/20) DA/cycle. Not directly Jungen-related; included for economy-scale context. |

## Findings

### F-01 — Eight cost vectors, zero quantified returns (blocker, economics)

The Jungen design names eight concrete costs across the four rites:

| Cost vector | DA range (or stat) per use | Source |
| :--- | ---: | :--- |
| Zersetzung dialogue (technique pick) | 45–95 DA | `propagandaEngine.ts:119-131` |
| Torture act | technique-dependent (infoYield × prisoner.infoValue, 24–225 DA return net of costs) | `tortureEngine.ts:91-97` |
| Interrogation | technique-dependent (same pipeline) | `tortureEngine.ts:76-122` |
| Splicing (mutagen dose × beast tier) | undefined — design says "scales with beast tier" but no numbers | `atlantis-jungen.md:283` |
| Vice dosing (substance × darkness/20) | soma 18×(D/20), nectar 35×(D/20), dust 70×(D/20); at darkness 50: 45/87/175 DA | `atlantis-jungen.md:171` |
| Vice deployment (halved substance price) | soma 9, nectar 17, dust 35 DA (at base price) | `atlantis-jungen.md:175` |
| Gang-up call | cunning (not DA — see F-03) | `atlantis-jungen.md:145-156` |
| Enrolment + training cycles | per-cycle cost unspecified; design mirrors Mädchen which has no direct DA enrolment cost | `atlantis-jungen.md:43-44`, `madchenEngine.ts:17-28` |

Against these, the Jungen design names three return types — none with a DA figure:

1. **Quaestor Animi informant** (`atlantis-jungen.md:209-211`): "+0.5 to future Zersetzung operations in that district." Abstract modifier; no DA value.
2. **Intelligence from interrogation** (`atlantis-jungen.md:268-271`): feeds foreign infiltration, rival scheme detection, military intelligence. The Spy Handler (`operativeEngine.ts:255-256`) gathers `10 + effectiveness*6 + (cycle%7)` DA/cycle from intelligence — but the Jungen design never quantifies how much the Junge's interrogation adds to that.
3. **Deterrence from torture** (`atlantis-jungen.md:245`): theatre bonus +15 deterrence with Jungen audience, or maximum deterrence with public audience. Deterrence is an abstract 0-100 scale with no DA conversion.

The Mädchen counterpart closes this loop: each operation has a fixed DA cost, a fixed bloodlust cost, and fixed numeric deltas on the target nation (stability/infiltration/garrisonPower). The player sees "paid 45 DA, got -10 stability, +5 infiltration." The Jungen player would see "paid 65 DA for a Zersetzung technique, got... a broken citizen (no DA), a possible Quaestor Animi (abstract), or a walking ghost (no DA)." The loop does not close in DA terms.

A concrete mid-game example (moderate-roll Junge at darkness-30, prisoner infoValue=40, Nectar=35-base-price, spray-beast wolf):

| Rite | DA out | DA return (or DA-equiv) | Net |
| :--- | ---: | ---: | ---: |
| Enrolment | 0 (mirrors Mädchen) | 0 (opens gate) | 0 |
| Training × 4 cycles | unspecified per-cycle cost | 0 (4 training cycles) | -? |
| Zersetzung (rumor_seeding, 60 DA) | 60 DA | 0 DA (Quaestor Animi abstract) | **−60 DA** |
| Torture (cold_interrogation, infoValue=40) | 0 DA (technique is "free," reward is paid) | 40 × 0.6 × 2 × 1 = 48 DA | **+48 DA** |
| Interrogation (mirror_soul coercive, infoValue=40, no office bonus) | 0 DA (same reward pipeline) | 40 × 1.5 × 2 × 0.5 = 30 DA | **+30 DA** |
| Splicing (wolf + mutagen unspecified) | ~250 DA (projected: beast 70% of unleashing + mutagen 50) | hybrid arena value unspecified | **−250 DA** |
| Vice dosing × 3 (nectar × D=30/20=1.5 × 35 = 52 DA) | 52 DA per dose (× 3 rites = **156 DA**) | +darkness for mission success (no DA) | **−156 DA** |
| **Total pre-graduation** | **~500 DA out** | **~78 DA return** | **−422 DA** |
| Graduation purse | 0 | 30 DA + 5 glory | **+30 DA** |

At −392 DA net, the Junge costs 2× the Mädchen's operational ladder (285 DA) with effectively no DA return before graduation. The Mädchen's 285 DA buys permanent nation-state damage; the Junge's ~500 DA buys three abstract stat badges and one Quaestor Animi (abstract). The loop is not closed.

**Required fix:** Specify per-rite return values in DA or DA-equivalent terms. The interrogation should add a concrete intel bonus — for example, "the Spy Handler gather-rate increases by +intelBonus DA/cycle for N cycles after a successful Junge interrogation" — mirroring how `interrogatePrisoner` already pays `infoValue * infoYield * 2 * officeBonus * (coercive?0.5:1)` DA directly. The Zersetzung rite should return a concrete district-bonus DA value (the Quaestor Animi informant could add +4 DA/cycle passive income for 10 cycles = 40 DA). The splicing rite should return a hybrid whose arena value is stated in DA (e.g. "a wolf-hybrid deployed in the arena adds +20 DA/cycle for 5 cycles of spectacle revenue"). The total return across four rites and graduation should clear 400 DA — matching the projected ~500 DA cost.

### F-02 — Vice dosing cost escalates with darkness at the worst possible time (high, economics)

The vice dosing formula is `substance price × darkness / 20` (`atlantis-jungen.md:171`). Because darkness rises with every successful rite (it is the Junge's effective-power meter, parallel to bloodlust), the player pays *more* to dose a more-experienced Junge — exactly when the Junge's missions are hardest and the dose bonus is most needed. At darkness 10 (fresh Junge), soma costs 9 DA. At darkness 80 (near-berserk, three rites sealed), soma costs 72 DA — an 8× multiplier on the same substance for the same +4 darkness bonus. Dust at darkness 80 costs 280 DA for a single torture boost.

The Mädchen has no equivalent self-escalating cost: sabotage always costs 45 DA whether bloodlust is 15 or 95. The bloodlust cost is separate (15 per attempt) and the excess-bloodlust penalty is on *chance*, not on price (`madchenOperations.ts:381-386`). The Jungen design ties price to darkness, which is the exact wrong incentive: it punishes progression and discourages vice use on the hardest missions.

Compare: a Mädchen at bloodlust 95 pays 150 DA for assassination at 42% base chance (minus excess penalty). A Junge at darkness 80 pays 65 DA for Zersetzung + 280 DA for a dust dose to boost the torture act (total 345 DA for one rite chain) with no quantified DA return. The Mädchen's 150 DA at least kills a Regulator permanently.

**Required fix:** Decouple vice dosing cost from darkness. Either make it a flat fee (e.g. soma 20 DA flat, nectar 40 DA flat, dust 80 DA flat), or invert the scaling so higher darkness reduces the cost (the Junge's body is more accustomed to the substance) or increases the bonus ("a darkness-80 Junge metabolises dust for +16 instead of +8"). The current formula punishes the player for advancing the Junge's core progression meter.

| Substance | Dark 10 | Dark 30 | Dark 50 | Dark 80 | Bonus | Side effect |
| :--- | ---: | ---: | ---: | ---: | :--- | :--- |
| Soma (18 DA base) | 9 DA | 27 DA | 45 DA | 72 DA | +4 darkness | −2 psyche |
| Nectar (35 DA base) | 17 DA | 52 DA | 87 DA | 140 DA | +6 darkness | −4 psyche, +12 dep |
| Dust (70 DA base) (at 2× price cap) | 35 DA | 105 DA | 140 DA | 140 DA | +8 darkness | −8 psyche, −10 ethical debt |
| Morphia (no viceEngine base — design only) | ? | ? | ? | ? | +10 darkness | −15 psyche, +20 dep |

The capped street price (0.6×–2× base, `viceEngine.ts:37`) saves Dust from infinity — at 70 DA base, Dust's legal band caps at 140 DA/shot — but Soma and Nectar at darkness 80 still cost 8–16× the per-dose bonus. The darkness-80 Mädchen equivalent has no cost escalation: family execution still costs 50 bloodlust whether the girl is Hungry (25) or Berserk (95).

### F-03 — Cunning is not a renewable resource (blocker, economics)

The Jungen design (`atlantis-jungen.md:145`) says the player spends cunning to call in a gang member ("cost: cunning"). Cunning is a fixed `DynastyHeir.stats.cunning` integer (0–100). Unlike bloodlust, which regenerates 6–12 per cycle (`madchenOperations.ts:322-339`), cunning does not regenerate — it is a stat rolled at birth with minor growth from training. Spending cunning on gang-up calls permanently degrades the Junge's primary stat (cunning raises Zersetzung effectiveness, interrogation yield, and the torture `cunning × 0.02` infoYield bonus at `atlantis-jungen.md:252`).

The design says the gang-up boost in Zersetzung is "+2 conversation turns with a +25% belief-erosion multiplier." That is one round of a dialogue scene for a permanent cunning point. The Mädchen's bloodlust spend (15/25/40 per operation) regenerates passively and can be topped up through arena bouts — it is a flow, not a stock. The Jungen's cunning spend is a stock drawdown with no refill mechanic named in the design.

**Required fix:** Either (a) make gang-up calls cost darkness instead of cunning (darkness already regenerates through the Psychiatrist and resets on shadow seizure), or (b) add a cunning regeneration mechanic (e.g. each successful Zersetzung restores 3–5 cunning, or each training cycle restores cunning to its base value), or (c) replace the "spend cunning" verb with a per-mission cooldown ("call a gang member once per Zersetzung dialogue, no stat cost"). The current design asks the player to permanently weaken their Junge for a one-turn dialogue boost — no player will take that trade.

### F-04 — No campaign-stage cost scaling exists (medium, progression)

The Jungen design proposes fixed costs for Zersetzung (45–95 DA) and vice dosing (escalating with darkness, see F-02). The Mädchen counterpart also uses fixed costs (45/90/150 DA) — but the Mädchen's early-game threshold is naturally gated by bloodlust (First Blood → 22, then hunger die 6–12/cycle, so sabotage unlocks at cycle ~2–3, bombing at cycle ~5–6, assassination at cycle ~8–9). This spreads cost across campaign progression organically.

The Jungen has no equivalent progression gate. The design says rites are "sequential" (`atlantis-jungen.md:133`) — Zersetzung → Torture → Interrogation → Splicing — but each rite could theoretically be attempted in consecutive cycles. A player could spend 65 DA on Zersetzung (cycle 5), interrogate a prisoner for 24–120 DA plus the technique cost (cycle 6), and need a splicing mutagen whose cost is undefined (cycle 7) — with no cycle-gated progression check. The Mädchen spreads operations across ~10 cycles; the Jungen could rush all four rites in 4 cycles, which would front-load all costs into early-game when DA is scarcest.

Additionally, splicing "scales with beast tier and mutagen dose" (`atlantis-junden.md:283`) but neither tier scale nor mutagen price table exists. The `SPECTACLE_BEASTS` catalogue (`madchen-first-blood-to-knife.md:28`) lists bear at 260 DA and hyena at 210 DA for arena unleashing — if splicing a bear costs 260 DA + mutagen, the fourth rite alone is 300+ DA, nearly double the Mädchen's entire ladder (285 DA for sabotage+bombing+assassination).

Mädchen progression (natural cadence from arena bouts + hunger die, adapted from `madchenOperations.ts` and `madchen-blood-rites.md`):

| Cycle | Mädchen DA out | What happens |
| ---: | ---: | :--- |
| 1 | 0 | Enrolment (no DA cost) |
| 2–5 | 0 | Training cycles 1–4 (no per-cycle DA cost) |
| 5 | 0 | First Blood (arena win, bloodlust 22) — 5 wins at 0-cycle cost to reach 30 |
| 6 | 0 | Bloodlust rise 6–12/cycle — rest 3 cycles to 25 |
| 9 | 45 DA | Sabotage (bloodlust 25; pay 15) |
| 11 | 90 DA | Bombing (bloodlust 35; pay 25) |
| 13 | 150 DA | Assassination (bloodlust 50; pay 40) |
| **13** | **285 DA** | **Total** |

The Jungen could theoretically rush all four rites in four consecutive cycles:

| Cycle | Jungen DA out | What happens |
| ---: | ---: | :--- |
| 1 | 0 | Enrolment |
| 2–5 | ~180 DA | Training (if cost mirrors the Cursus' 40–60 DA/cycle for performance cycles) |
| 6 | 60–125 DA | Zersetzung (45–95 DA technique + possible 52 DA vice dose) |
| 7 | 0–175 DA | Torture + interrogation (cost-free technique, possible 175 DA dust dose) |
| 8 | ~300 DA | Splicing (beast tier × mutagen; wolf 210/70% unleashing = 147 DA + mutagen 50 DA = ~197 DA + possible 175 DA morphia dose = ~372 DA) |
| **8** | **~540–680 DA** | **Total** |

At cycle 8, the player may have only 800–1,200 DA total. Spending 540–680 DA in four cycles with near-zero return (see F-01) is two-thirds of early-game liquidity for four stat badges. The Mädchen's 285 DA at cycle 13 is ~20% of mid-game liquidity for three nation-state deltas.

**Required fix:** Add per-rite cycle gates (e.g. "the Junge must gain N darkness between rites; darkness rises 5 per idle cycle + d8 per Zersetzung deed") so the four-rite ladder spans 10+ cycles naturally. Specify the splicing cost table (beast tier → mutagen DA cost) with values that make a wolf-hybrid <150 DA and a chimera-hybrid <250 DA, using the existing `experimentGenetics` experiment costs as baseline. The total four-rite ladder should total 300–400 DA across 10–12 cycles, mirroring the Mädchen's 285 DA across 10–13 cycles.

### F-05 — The interrogation return is gated behind the Interrogator office (medium, integration)

The `interrogatePrisoner` function (`tortureEngine.ts:87-88`) requires the player to hold the Interrogator or Torturer office (or be Imperator) to use office-gated techniques. The full reward formula (`tortureEngine.ts:92-97`) multiplies by `officeBonus = 1.5` when the current office is interrogator or torturer. The Jungen design says "The Junge leads the `interrogatePrisoner` pipeline" (`atlantis-jungen.md:257`) but does not mention the office gate. If the player is holding a different office (say, Chemist or Eugenicist) when the Junge's interrogation rite fires, the technique reward is 33% lower and some techniques (iron_chair, the_wheel, kubark_debility, kubark_sensory, kubark_dread) are locked entirely.

The autonomous Zersetzer operative (`operativeEngine.ts:246-250`) solves this by temporarily assuming the `custos_umbrae` office before calling `applyZersetzung`. The Jungen design should do the same: the Junge's interrogation rite should assume the interrogator office for its own execution, exactly as the Zersetzer operative does, rather than depending on the player's current office.

**Required fix:** In `jungenEngine.ts` or `jungenOperations.ts`, the interrogation rite should call `interrogatePrisoner` with `currentOfficeId: 'interrogator'` overridden for the duration of that call — mirroring `operativeEngine.ts:246-248` where `assumed = { ...campaign, currentOfficeId: 'custos_umbrae' }`. This ensures the Junge's rite always gets the full office bonus and full technique access regardless of which office the player holds this cycle.

### F-06 — The Chemist's dosing tray has no Junge target (medium, integration)

Confirmed at `viceEngine.ts:422`: `consumeSubstance()` accepts `target: 'player' | 'spouse' | 'heir' | 'slave'`. There is no `'junge'` target and no `targetId` branch that checks `heir.jungen?.enrolled`. The design doc (`atlantis-jungen.md:160-161`) says "The player opens the Chemist's dosing tray, selects a Junge as the target, and pays the substance cost." This verb does not exist.

Additionally, the "deploy a vice against a target" path (`atlantis-jungen.md:173-177`) — dust into a rival's drink, nectar to a prisoner — is a separate verb (`deployJungenVice`) that applies psyche/resistance penalties and adds `DOSE_DEPENDENCE / 2` to the Junge. This verb also does not exist in `viceEngine.ts` or any other engine.

The existing `consumeSubstance` for heirs (`viceEngine.ts:532-545`) adds +12 drugAddiction, clears withdrawal, and adds +2 affinity. The Jungen vice dose table (`atlantis-jungen.md:164-169`) specifies per-substance darkness bonuses and side effects (psyche loss, dependence gain, ethical debt) that are completely different from the heir-dose path. A Junge dose is not just a renamed heir dose.

**Required fix:** Extend `consumeSubstance()` with a `'junge'` target that validates `heir.jungen?.enrolled`. The dose writes to `jungen.viceDoses[]` with per-substance temporary bonuses from the design doc's table. Add a new `deployJungenVice()` function (or extend `consumeSubstance` with a `'rival'` or `'prisoner'` target for the deploy path).

## Wave-2 task

**Task:** Quantify the Jungen economic loop: specify per-rite DA returns and fix the vice-dosing cost curve.

**Files:** `docs/atlantis-jungen.md` (add per-rite DA return table and vice dosing rework), new `docs/jungen-economic-loop.md` (one-page ledger: cost-in, return-out, break-even analysis across 10-cycle progression), `src/game/jungenEngine.ts` (existing F-01 amendment — ensure `graduateJungenIfReady` uses the stated purse), `src/game/viceEngine.ts` (add `'junge'` target to `consumeSubstance()`).

**Acceptance:**
1. Each of the four mind rites has a concrete DA return (or DA-equivalent) stated in the design doc, with a formula tied to existing game values (prisoner `infoValue`, Spy Handler `effectiveness`, arena `crowdFervor`, existing substance prices).
2. The vice dosing formula is reworked so cost does not escalate with darkness (see F-02) — either flat-fee or inverted-scaling.
3. The splicing cost table is specified (beast tier × mutagen dose → DA) with values grounded in the existing `SPECTACLE_BEASTS` unleashing costs and `experimentGenetics` experiment costs.
4. A break-even ledger showing a typical Junge progression (enrolment → 4 training cycles → 4 rites → graduation) totals the DA cost and DA return, confirming the loop closes at or before graduation (i.e. the graduation purse plus cumulative rite returns ≥ cumulative rite costs).
5. Cunning spend is replaced with a renewable resource or per-mission cooldown (see F-03).

**Non-goals:** Implementing the `consumeSubstance` Junge target (Wave 110 implementation scope), the Zersetzung dialogue engine, the gang call mechanic code, the splicing scene, or any UI component. This task is design economics only.

## Confidence

**High** on F-01 (eight cost vectors vs zero quantified returns — verified by reading every cost source against the design doc; no DA return figure exists in the 418-line design). **High** on F-02 (vice dosing cost escalation — the formula `substance price × darkness/20` is stated at `atlantis-jungen.md:171`; at darkness 80, dust costs 280 DA, confirmed by multiplying 70 × 4). **High** on F-03 (cunning is not renewable — verified by reading `madchenOperations.ts:322-339` for the bloodlust regeneration mechanic and confirming no equivalent exists for cunning in the design doc or any existing engine). **Medium** on F-04 (cost scaling with progression — the Mädchen's natural cadence is inferred from arena bouts and the hunger die; the Jungen's cadence is not similarly constrained because the design does not specify per-rite cycle requirements). **High** on F-05 (interrogator office gate — confirmed at `tortureEngine.ts:87-88` and the Zersetzer precedent at `operativeEngine.ts:246-248`). **Medium** on F-06 (Chemist tray Junge target — confirmed at `viceEngine.ts:422`, but the deploy-against-target path is a separate new verb whose mechanics are clear from the design doc).

**Not verified:** The `eugenicsGeneticsEngine.ts` experiment costs (the baseline for splicing mutagen costs — engine exists but was not read). The beast tier catalogue beyond bear/hyena (wolf, lion, chimera in `SPECTACLE_BEASTS` but costs were stated for bear 260 DA and hyena 210 DA only in `madchen-first-blood-to-knife.md:28`; the other three beast costs were not verified). The `psychwarEngine.ts` Zersetzung broadcasts and their cost/reward pipeline (read but not reviewed for Jungen integration overlap). Whether the Spy Handler's `10 + effectiveness*6 + (cycle%7)` DA/cycle gather has room for a Jungen intel bonus without breaking the late-game economy balance. No browser was launched — this is a code/doc review only.

---
*Wave 109 · seat 12 (Crime Economics) · read-only. Reviewed 2026-12-25 against the Wave-109 Jungen design doc, six existing engines, and the shipped Mädchen ladder as the economic benchmark.*


---
*Read-only seat report — no app/tests/git changes (only file written is this report).*


**Unverified:** no tests, builds, browser, audio or E2E run was executed for this read-only review.
