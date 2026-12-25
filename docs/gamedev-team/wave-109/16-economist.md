# Wave 109 — Economist Review

## Verdict

**needs_revision — the Jungen economy does not close.** Five costs are unpriced, the two largest cash outlays (vice dosing and deployment) scale with darkness without ceiling, and the design proposes no Jungen-specific revenue path while inheriting interrogation payouts from an engine never written with Jungen in mind. The Mädchen is at least honest about being a prestige sink (zero revenue, fixed-cost ladder at 45/90/150 DA). The Jungen, at current specification, is a prestige sink that pretends to pay for itself — and will drain the purse far faster than the Mädchen ever could.

## Evidence inspected

- `docs/atlantis-jungen.md:1–418` — the full Wave 109 design specification
- `docs/madchen-first-blood-to-knife.md:1–67` — Mädchen cost ladder (45/90/150 DA, zero revenue)
- `docs/madchen-blood-rites.md:1–141` — four-blood progression, Rampage mechanic, no revenue path
- `src/game/propagandaEngine.ts:119–131` — ZERSETZUNG_TECHNIQUES cost table (45–95 DA per technique)
- `src/game/viceEngine.ts:23–27` — SUBSTANCE_META: Soma 18 DA, Nectar 35 DA, Dust 70 DA
- `src/game/viceEngine.ts:164–177` — Junge dosing spec: substance price × darkness/20
- `src/game/operativeEngine.ts:30–40` — operative spawn costs (180–280 DA)
- `src/game/madchenOperations.ts:49–106` — Mädchen operations cost ladder for comparison
- `src/game/tortureEngine.ts:35–46` — TORTURE_TECHNIQUES (revenue-positive interrogation)
- `src/game/tortureEngine.ts:77–122` — `interrogatePrisoner` pays `intel × 2 × officeBonus` DA per session
- `src/game/tortureEngine.ts:311–363` — `applyTortureAct` pays 150–500 DA per graded act
- `src/game/financeEngine.ts:107–135` — household upkeep: 300 DA/cycle flat drain
- `src/game/financeEngine.ts:100–195` — Aether grid upkeep, hoarding decay, no Junge line items
- `src/game/madchenEngine.ts:17–25` — Mädchen graduation: 30 DA purse, 5 glory
- `src/game/madchenOperations.ts:48–106` — Mädchen operations: full cost ladder with zero direct revenue

## Findings

### F-ECON-01 · Five costs are unpriced (blocker)

The Jungen cost chain in `docs/atlantis-jungen.md` names seven cost events. Only two have numbers from existing engines; the other five are unspecified:

| Event | Priced? | Source |
| :--- | :--- | :--- |
| Enrolment | ❌ | No cost stated in the doc. Mädchen enrolment is free (`madchenEngine.ts:71–96`). |
| 4 training cycles | ❌ | "Costs 1 cycle per click, max 4" (`atlantis-jungen.md:339`) says nothing about DA. Mädchen training is also free (`madchenEngine.ts:156–182`). |
| Zersetzung dialogue | ⚠️ Partial | `ZERSETZUNG_TECHNIQUES` cost 45–95 DA (`propagandaEngine.ts:119–131`). The existing `applyZersetzung` charges the cost on execution. But the doc says the conversation scene is bespoke (`jungenZersetzung.ts`), not the existing `applyZersetzung` path — so the costing doesn't propagate automatically. |
| Torture act | ⚠️ Revenue, not cost | `applyTortureAct` in `tortureEngine.ts:311–363` *pays* 150–500 DA per act. The Junge is *paid* for his second rite unless the design overrides this. |
| Interrogation | ⚠️ Revenue, not cost | `interrogatePrisoner` in `tortureEngine.ts:77–122` *pays* DA per session (`intel × 2 × officeBonus`, typically 120–300 DA). Again, the Junge is paid. |
| Genetic splicing | ❌ | "mutagen dosage (cost in DA, scaling with the beast's tier)" (`atlantis-jungen.md:283`). No tier-to-DA table exists. `SPECTACLE_BEASTS` in `madchen-first-blood-to-knife.md:28` prices beasts at 210–260 DA for unleashing, but mutagen cost is a new, undefined variable. |

Without pricing these five events, no economic model can be built. The Junge may cost 0 DA (if enrolment and training are free like the Mädchen's) or hundreds of DA (if a mutagen dose costs what a beast costs). The design must close this gap before implementation.

### F-ECON-02 · Vice dosing scales without ceiling (high)

The dosing cost formula at `atlantis-jungen.md:171` is `substance price × darkness / 20`. At darkness 50: Soma costs 45 DA, Nectar 88 DA, Dust 175 DA, Morphia (not in the existing substance table) would cost `base × 2.5`. At darkness 85: Soma costs 77 DA, Nectar 149 DA, Dust 298 DA.

The Junge's darkness rises with every successful rite and with gratuitous cruelty (`atlantis-jungen.md:86`). The auto-satiate ceiling at 85 (`atlantis-jungen.md:94`) limits this somewhat, but the Psychiatrist can only treat four times (`atlantis-jungen.md:109`) — after that the Junge is permanently near-ceiling darkness and each vice dose costs 150–300 DA.

Compare to household upkeep: 300 DA/cycle is the baseline drain (`financeEngine.ts:107–118`). A single Dust dose to a darkness-85 Junge is 298 DA — nearly one full cycle of household costs. Four rites of vice-boosted operations could cost 600–1,200 DA.

The Mädchen's most expensive operation (assassination) is 150 DA. The Jungen's vice dosing alone can exceed that in a single cycle, before counting the technique cost, gang deployment, or any other expense.

### F-ECON-03 · Interrogation and torture are accidentally revenue-positive (high)

The existing `interrogatePrisoner` (`tortureEngine.ts:77–122`) and `applyTortureAct` (`tortureEngine.ts:311–363`) are net-revenue engines — they pay the player DA. The Junge rides the exact same pipelines (`atlantis-jungen.md:251–273`, `atlantis-jungen.md:240–253`). This means:

- A Junge at cunning 50 doubles the info yield of a coercive technique (`cunning × 0.02`, `atlantis-jungen.md:252`), earning the player *more* DA than a standard interrogation
- A graded torture act with an audience bonus (+15 deterrence, `atlantis-jungen.md:248`) may reach higher wickedness grades and therefore higher payouts
- The "bad cop" mechanic (`atlantis-jungen.md:151–153`) increases the existing interrogation yield further

This is unintentional asymmetry: the Mädchen spends DA on every operation with no revenue. The Jungen spends DA on vice dosing and technique costs, but *earns* DA on torture and interrogation — potentially more than he costs. A Junge who interrogates two prisoners per cycle could self-fund his entire vice habit and still show a profit.

**Recommendation:** If the Jungen is meant to be a prestige sink, add a "Jungen tithe" that deducts a share of interrogation/torture revenue to the Chemist's lab or the Officina Generis. If he is meant to be revenue-positive, state that explicitly and price the interrogation bonus against the current `interrogatePrisoner` baseline so the net income is predictable.

### F-ECON-04 · Cunning is a permanent stat, not a spendable resource (medium)

`atlantis-jungen.md:144` says "Call in another Junge mid-scene for a gang-up boost" and `atlantis-jungen.md:234` says "Call in another Junge (cost: cunning)". But cunning is a permanent character stat (range typically 1–10 in the seed, up to 50 in late-game heirs with training). Spending permanent cunning to call a gang member is:

- **If deducted from the stat:** the Junge permanently gets *worse* at his core function every time he uses a signature ability. This is unlike the Mädchen, whose bloodlust regenerates each cycle.
- **If it means the Junge must *have* a minimum cunning to call:** this is a gate, not a cost, and the doc already has a separate gate (`JUNGEN_POTENTIAL = 16` for intellect+cunning at enrolment).

`atlantis-jungen.md:145` separately says "spend darkness" for gang calls in Zersetzung dialogue — so two different resources are named for the same action. The doc needs to settle on one resource model:

1. Darkness as the spendable resource (parallel to bloodlust): rises with rites, spent on gang calls and technique boosts, has a ceiling, decays or is treated
2. Cunning as the spendable resource: a one-time pool that depletes — needs a regeneration mechanic
3. Both: needs a clear division of which action costs which

### F-ECON-05 · No Jungen-specific revenue path is specified (medium)

`atlantis-jungen.md` mentions three possible revenue sources only in the question prompt (m00003 line 13), not in the design document body:

1. **Extracted intelligence → treasury:** The existing `interrogatePrisoner` already pays DA. This is existing revenue, not new Jungen revenue.
2. **Deterrence → reduced garrison cost:** No mechanic translates Junge deterrence into DA savings. The Mädchen's operations *reduce garrisonPower* on the target nation (a numerical effect), but this doesn't flow back to the player's treasury. No analogous Jungen mechanic exists in the doc.
3. **Infiltrated agents → trade bonus:** The Quaestor Animi (`atlantis-jungen.md:209–211`) grants "+0.5 to future Zersetzung operations in that district" — an operations bonus, not a trade bonus. No DA flows from this.

The graduation purse (`JUNGEN_GRADUATE_REWARD_DA = 30 DA`, `atlantis-jungen.md:299`) is the only explicit Junge DA inflow in the entire design document. It's the same amount as the Mädchen graduation purse (`madchenEngine.ts:25`) — a ceremonial 30 DA that doesn't move the needle against 300 DA/cycle household upkeep.

### F-ECON-06 · Darkness as a "regenerating" resource parallels bloodlust but is under-specified (medium)

The Mädchen's bloodlust rises 6–12 per cycle (`stepMadchenHunger`, `madchenOperations.ts:321–339`) and is eased by arena victories (−8, `madchenOperations.ts:215`) and operations (cost 15–50 per rung, refund 5 on failure). The Junge's darkness rises with rites and with gratuitous cruelty, but:

- No per-cycle passive rise is specified (does darkness tick upward on its own like bloodlust?)
- No recovery mechanic exists outside the Psychiatrist's 4-session cap (darkness after session 4 is permanent)
- The ceiling is 100 but the auto-satiate fires at 85 and resets by 25–50 — which is both a recovery and a punishment

Without a passive rise and a repeatable sink, the Junge's economy is either static (darkness stays where it is) or one-way (darkness only rises, making vice dosing permanently more expensive with no counter).

### F-ECON-07 · The economist power curve is inverted (low)

The Mädchen cost ladder is regressive in the best way: early operations are cheap (45 DA sabotage) and late operations are expensive (150 DA assassination). An early-game player with scarce DA can still field a useful Mädchen.

The Jungen cost curve scales in the opposite direction. Vice dosing costs `substance price × darkness/20` — so a new Junge at darkness 0 costs zero to dose (or 0 × anything = 0, making the formula degenerate) while a veteran Junge at darkness 85 costs hundreds of DA per dose. The technique costs (45–95 DA) are flat, so the per-mission cost floor is reasonable. But the vice dosing multiplier means the *most experienced* Junge is also the *most expensive to deploy*, which is the opposite of what an RPG economy should do — investment in a unit should make it more efficient, not less.

### F-ECON-08 · The Chemist's Morphia does not exist in the current substance table (low)

`atlantis-jungen.md:169` references "Morphia" at +10 darkness for the splicing mission. The existing `SUBSTANCE_META` in `viceEngine.ts:23–27` has only Soma (18 DA), Nectar (35 DA), and Dust (70 DA). Morphia must be added to the substance table with a base price, or the dosing table must be re-anchored to the existing three substances.

### F-ECON-09 · Gang upkeep: free passive boost, no recurring cost (low)

A Junge's gang (up to 4 other Jungen, `atlantis-jungen.md:139`) provides combat/dialogue/interrogation boosts at the cost of darkness or cunning (whichever is settled by F-ECON-04). But the gang members themselves have no upkeep cost — they are other enrolled Jungen who exist in the roster regardless. This creates a "why not max the gang" incentive with no economic counter-pressure. The Mädchen has no gang equivalent, so there is no comparison precedent.

A suggestion: gang members could cost a small DA/cycle retainer (e.g., 15 DA/cycle per gang member), representing the Chemist's lab supplies and the Officina Generis's preparation costs. This would give the player a reason to keep the gang lean.

## Wave-2 task

**Task — Price the Jungen cost chain:** Add explicit DA costs to the five unpriced events identified in F-ECON-01 to `docs/atlantis-jungen.md` under a new `## Economy` section. For each unpriced event, state the DA cost (or "free" with rationale), the payment source (purse vs fiscus vs Chemist's lab inventory), and whether the event generates DA through the inherited interrogation/torture engines (F-ECON-03). Decide whether interrogation/torture revenue is kept by the Junge (revenue-positive), tithed to the state (neutral), or disabled for Jungen runs (pure sink), and state that decision with a one-sentence rationale. Resolve the cunning-vs-darkness resource model (F-ECON-04) by picking one spendable resource and removing the other from the gang-call mechanic. Anchor the vice dosing table to the existing three substances (Soma/Nectar/Dust) and add a base price for Morphia if it stays (F-ECON-08).

## Confidence

**Medium.** The economic analysis is grounded in the actual engine code (viceEngine, tortureEngine, madchenOperations, financeEngine) and the design specification. The five unpriced costs are unambiguous gaps. The interrogation/torture revenue finding is directly observable in `tortureEngine.ts:77–122` and `tortureEngine.ts:311–363`. The cunning-vs-darkness ambiguity is documented across two passages in the spec at `atlantis-jungen.md:144` and `atlantis-jungen.md:234`.

**Not verified:** No E2E or unit test was run — this is a design review, not a code review. The `jungenEngine.ts`, `jungenOperations.ts`, and `jungenZersetzung.ts` modules do not exist yet (Wave 110), so no implementation can be audited. The genetic splicing mutagen cost table does not exist anywhere in the current codebase, so the upper bound of splicing cost cannot be estimated. The interplay between the Junge's operations and the existing `stepOperatives` (which runs the Zersetzer operative autonomously each cycle) was not examined — a Junge performing Zersetzung on a faction already targeted by the player's autonomous Zersetzer operative could create double-billing or conflicting state. The `madchenTraining.ts` discipline system was not compared against the Jungen training path because the Jungen training mechanic (four clicks of "Train Junge") is only sketched in the doc, not specified as a discipline tree or a flat counter.

## Read-only footer

This review was written by the Economist seat (Wave 109, seat 16) for the Lex Atlantis: Imperium gamedev team. It is read-only evidence: any change to the Jungen economy must come through the design seat's revision to `docs/atlantis-jungen.md`, not through this file. The Wave-2 task above is a recommendation; the Captain decides its scope and assignee.


---
*Read-only seat report — no app/tests/git changes (only file written is this report).*


**Unverified:** no tests, builds, browser, audio or E2E run was executed for this read-only review.
