# 01 — The Census: Roman Practice → Game Mechanic (design spec)

> **Task:** t1 (requirements) · **Author:** historian (Roman historian) · **Date:** 2026-12-13
> **Sprint:** improvement sprint 2 · **Item:** O2 census (`06-improvement-backlog.md:456`, `01-historical-audit.md:147-161`)
> **Scope of this report:** design only. No product code is written here; the implementer owns `src/game/**` and the UI owner owns the panel.
> **Anchors:** current working tree, re-read before editing. Baseline from `00-recon-map.md:27` (lint 0, 891/891).

Read for this spec: `docs/reviews/improvement-sprint/{00-recon-map,01-historical-audit,06-improvement-backlog}.md`; `docs/finance-engine.md`; `docs/gameplay-complete-guide.md` §II; `docs/lore-doctrine-and-culture.md` (*Cursus Honorum* section); `DOCUMENTATION.md` §IV; and the code: `financeEngine.ts` (`stepImperialFinance:287`, `imperialUpkeep:49`, `transferToPersonal:231`, `transferToImperial:253`), `polityEngine.ts` (`DOCTRINAL_OFFICES:255`, `checkOfficeEligibility:1331`, `applyForDoctrinalOffice:1421`), `progressionGuide.ts` (`deriveProgressionStage:132`), `saveSystem.ts` (`CAMPAIGN_FIELD_NORMALIZERS:372`, `markusAttention:1057`, `normalizeCampaign:1113`), `types.ts` (`CampaignState:2043`, `PolityChronicleEntry:1360`, `CulturaeEntry:2366`), `strategyEngine.ts` (`advanceGlobalCycle:3655`, pipeline `:3740`, tail `:3813`), `markusLedger.ts`, `slaveEconomyEngine.ts` (`slaveValue:28`), `culturaeEngine.ts` (`appendCulturaeEvent:189`).

---

## 0. Verdict in one paragraph

The census is the cheapest possible "status versus honesty" machine, because the game already pays a tax every cycle and already gates office by rank: the census only needs to make *the number the player declares* the hinge between them. Ship it as **one optional top-level `census` object**, a **five-cycle lustrum** (cycle 5, 10, 15 …), **three declared values** (honest / low × 0.6 / high × 1.5) against an **assessment the Chancery reads off the player's own assets**, a **once-per-lustrum tributum** owned by `financeEngine`, a **class requirement on offices of rank ≥ 4**, and a **delayed, deterministic audit** whose primary penalty is *status* (the class, and the seat), not gold. No new screen, no new currency, no new office, no new persisted union.

---

## 1. Roman practice (short, and honest about what is uncertain)

**The census and the lustrum.** The census was the citizen assessment taken by the **censors**, two magistrates elected every five years, though from the fourth century BC their term was capped at about eighteen months and the office was frequently left unfilled — the late Republic went long stretches with no census at all. The assessment was closed by the **lustrum**, a purification sacrifice (the *suovetaurilia*: bull, ram and boar) after which the citizen body was "purified". *Lustrum* therefore names the closing rite and, by extension, the five-year period; it is **not** the assessment itself. The idiom for the closing is *lustrum condere*.

**Who was assessed, and what they declared.** Adult male citizens *sui iuris* declared in person, by tribe, under oath: name, age, tribe, patron, and the household's property — land, slaves, livestock, money, and the debts owing to and by the household (*nomina* and *aes alienum*). The householder declared for the whole *familia*: dependants were recorded within it, and **slaves were property, not assessed persons**. The censors' books (*tabulae censoriae* — attested, but treat my spelling with medium confidence) were the state's register of who owned what and therefore who owed what.

**The property classes.** The Servian ordering divided the *assidui* — those above the threshold — into **five property classes**, with the **capite censi** below them (the "head-counted", those assessed by their persons alone) and the **equites** above the first class. The numbering is the trap: **the first class was the richest**; class number rises as wealth falls. Under the Principate the two summit qualifications were sums of money — the **equestrian census of 400,000 sesterces** and the **senatorial census of 1,000,000 sesterces** — and men are on record borrowing to clear them.

**The *lectio senatus*.** One of the censors' standing tasks was the revision of the Senate roll: reviewing the membership, and removing men (or refusing to re-enrol them) for misconduct or for falling below the qualification. The same power in lesser form was the **nota censoria**, a mark entered against a citizen's name that could downgrade a knight, relegate a man to a lower class, or move him to the *aerarii*. The censors' competence in *regimen morum* — judging conduct, not only wealth — is the historical reason a census is a *status* system rather than a ledger.

**Tributum.** The direct levy on citizens was assessed **on the census valuation**, not on income and not as a flat fee; the rate was set by need, which is why it could be doubled in an emergency. After the Macedonian victory of 167 BC the proceeds were enough that **Roman citizens in Italy ceased paying it**; the provinces continued to pay *tributum soli* (land) and *tributum capitis* (poll). So the classical citizen's experience of the census was: declare, be ranked, and — in most of the Republic's good years — **not be taxed by it at all**.

**False declaration.** The declaration was sworn, and the sanction was **censorial and personal**: the *nota*, loss of rank, removal from the roll, the auction of a man's property or his reduction to the *aerarii*. I will not assert a specific statutory penalty schedule or a fixed fine, because I cannot source one with the confidence this report requires. What is certain is the shape: **a false declaration was punished in status by the man's own judges, immediately, in his presence** — not by a later audit.

**Modelled:** cadence (lustrum), declaration under assessment, the five classes with the capite censi below, *aes alienum* netted out, a levy on the declared valuation, the poll tax for the poorest, a class qualification for high office, a censorial mark, and the *lectio* as a review of office rather than of a chamber.
**Deliberately not modelled:** a Senate (the game has none — `senate` has no field in `types.ts`), the equestrian grade, land registers, per-slave declarations, conscription (*assidui* military obligation), and any fine schedule presented as Roman.

---

## 2. Translation to this game

### 2.1 The one new state: `census` (top-level, optional)

`CampaignState` (`types.ts:2043`) gains **one** field. Nothing is nested inside an existing hand-built normalizer (recon RW6, `saveSystem.ts:935-950`, `:544-552`): a top-level field is forced through the exhaustive registry, which is the whole point.

```ts
export interface CensusRecord {
  /** Cycle the last census closed; 0 = no census has yet been taken. */
  lastCensusCycle: number;
  /** Recorded class: 0 = capite census, 1 (lowest property class) … 5 (first class, richest). */
  censusClass: number;
  /** Highest class ever recorded — gates the one-time dignity award, so it cannot be farmed. */
  peakClass: number;
  /** What the household declared at the last census (DA). */
  declaredWealth: number;
  /** What the Chancery could read off its own ledgers at that census (DA). */
  assessedWealth: number;
  /** The censor's suspicion of that declaration, 0–100. Never displayed as a number. */
  heat: number;
}

// in CampaignState
/** The last lustrum: declaration, class and the censor's suspicion. */
census?: CensusRecord;
```

**Default and repair path.** `saveSystem.ts` adds `census: (value) => normalizeCensus(value)` to `CAMPAIGN_FIELD_NORMALIZERS:372`, with a purpose-built normalizer modelled on `markusAttention` (`:1057`) — never a spread:

```
normalizeCensus(value):
  raw = isRawRecord(value) ? value : {}
  lastCensusCycle = finiteNumber(raw.lastCensusCycle, 0)
  censusClass     = clamp(finiteNumber(raw.censusClass, 0), 0, 5)
  peakClass       = clamp(finiteNumber(raw.peakClass, censusClass), 0, 5)
  declaredWealth  = max(0, finiteNumber(raw.declaredWealth, 0))
  assessedWealth  = max(0, finiteNumber(raw.assessedWealth, 0))
  heat            = clamp(finiteNumber(raw.heat, 0), 0, 100)
```

Old saves load as `{ lastCensusCycle: 0, … , heat: 0 }`. **A campaign with `lastCensusCycle === 0` is never subject to the office gate** (see §2.6), so no old save is retrospectively blocked and no existing test fixture changes. `census` is **not** seeded in `createInitialCampaign`: a new campaign has no census until the first lustrum closes, which makes the gate a thing the player *watched arrive*.

### 2.2 Cadence: the lustrum, every five cycles

- `CENSUS_INTERVAL_CYCLES = 5`; the first census is due at **cycle 5** (open from cycle 5 until it is closed), then at 10, 15, 20 …
- `censusDue(c) = c.vetting.completed && c.cycle - (c.census?.lastCensusCycle ?? 0) >= 5`
- The docket is open for the player's **whole cycle**: they may declare at any point in cycle 5 before advancing. On the advance, `stepCensus` **closes an unopened census honestly** — the assessment is filed as declared, the tributum is charged. This is deliberate: **silence is an honest declaration, and honesty is the default**. The fraud must be an act.
- Not gated on stage: Polity → Offices unlocks at `citizen` (`progressionGuide.ts:220-233`), and cycle 5 always lands at or after `magistrate` (`deriveProgressionStage:163`).

### 2.3 What the assessor reads (deterministic, no RNG)

```
assessedWealth = max(0,
    dinarii
  + Σ slaveValue(s)   for s in slaves            // slaveEconomyEngine.slaveValue:28
  + pets.length          × CENSUS_BEAST_VALUE   (200)
  + powerPlants.length   × CENSUS_PLANT_VALUE   (300)
  + activeTradeRoutes    × CENSUS_ROUTE_VALUE   (200)
  − personalDebt                                 // aes alienum, netted out
)
```

- **`imperialTreasury` is deliberately excluded.** The census assessed the household, not the state; the fiscus is not the sovereign's property. The *player* is free to conflate them — that is the satire, and §2.8 shows the ledger noticing.
- **`dominance` is not wealth.** Status is not added to the valuation; instead it feeds *heat* through the status-inconsistency rule (§2.5).
- Every term uses existing fields; the only reuse of a formula is `slaveValue`, imported, never re-derived.
- All terms are finite-guarded. A NaN in a slave record must not poison the assessment (the module imports the same `num`/`clamp` idiom as `financeEngine.ts:10-20`).

### 2.4 The classes: a doubling ladder (design invention, declared as such)

Class is assigned from the **declared** value, not the assessed one — that is the fraud's whole physics.

| Class | Declared valuation (DA) | Name in play | Roman echo |
| :---: | :--- | :--- | :--- |
| `0` | `< 400` | *capite census* — counted by the head | capite censi / *proletarii* |
| `1` | `400 – 999` | fifth class | *classis quinta* |
| `2` | `1,000 – 1,999` | fourth class | *classis quarta* |
| `3` | `2,000 – 3,999` | third class | *classis tertia* |
| `4` | `4,000 – 7,999` | second class | *classis secunda* |
| `5` | `≥ 8,000` | **first class** | *classis prima* |

`CENSUS_CLASS_THRESHOLDS = [400, 1000, 2000, 4000, 8000]`, ascending wealth. **The code numbers classes the opposite way to Rome** (Rome's first class is the richest, ours is the highest number). This is recorded in §3 as trap 1 and resolved by display: the UI prints the Latin ordinal and a gloss, never the raw integer.

The thresholds are a **doubling ladder, not a Roman figure**. Rome's classes were fixed sums in asses and the summit qualifications were sums in sesterces; none of those numbers belongs on a Denarius Atlantis scale. Do not present these as historical.

### 2.5 The three declarations, the tributum, and heat

At the docket the player sees, for each option, the declared value, the resulting class and the tributum — all computed by the engine (`censusDocket`), never in the component (recon RW3: the UI already re-types engine thresholds in three places and must not do it a fourth time).

| Choice | Declared | Tributum (DA) | Class | Heat | Dignity |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **honest** (`professio`) | `assessedWealth` | `class 0 → 15` else `round(0.05 × declared)` | from declared (true) | `−10` (already `0` floor) | `+2` dominance on a **new peak class** |
| **low** (fraud) | `round(0.6 × assessed)` | as above on the smaller sum | may fall | `+ round(100 × shortfall / max(400, assessed))`, cap `+60` | none |
| **high** (proud fraud) | `round(1.5 × assessed)` | as above on the larger sum | may rise | `+ round(50 × over / max(400, assessed))`, cap `+40` | `+2` dominance on a **new peak class** |

Constants: `CENSUS_TRIBUTUM_RATE = 0.05`, `CENSUS_CAPITIS = 15`, `CENSUS_LOW_FACTOR = 0.6`, `CENSUS_HIGH_FACTOR = 1.5`, `CENSUS_HEAT_DECAY = 10`, `CENSUS_UNDER_TOLERANCE = 0.1` (a shortfall under 10 % is rounding, not fraud: no heat), `CENSUS_TRIBUTUM_CAP = 350` (a **play-feel guard, not a Roman rule** — see §6 risk 1), `CENSUS_AMEND_FEE = 40`, `CENSUS_FINE_RATE = 0.5`, `CENSUS_FINE_CAP = 200`, `CENSUS_AUDIT_THRESHOLD = 50`, `CENSUS_AUDIT_SUSPICION = 8`, `CENSUS_DIGNITY_DOMINANCE = 2`.

**Payment.** The tributum is paid **from the purse into the fiscus** (`dinarii → imperialTreasury`), floored at zero: it never creates debt on its own. The single exception is **over-declaration**, where the unpaid remainder is added to `personalDebt` — a proud man borrowing to hold a rank is the Roman behaviour the Principate actually records. That interaction is free: `personalDebt` already accrues 5 % and already triggers `debtCrisis` above 400 (`financeEngine.ts:298-310`). No new debt field, no new interest path.

**Class 0 cannot lie its way to a discount.** Below the lowest threshold the bill is the *capitis* poll of 15 DA whatever is declared — the state counts the head, not the purse. This is the cheapest possible early-game census and it is a test case (§4 T5).

**Worked example** (cycle 8; purse 1,450; debt 0; slaves appraised 87 + 72 + 95 + 60 = 314; two plants 600; one beast 200; two active routes 400):
`assessed = 2,964` → class 3 on an honest filing, tributum `148`.

- **honest:** 148 DA, class 3, heat −10, chronicle `censu probatus`.
- **low:** declares 1,778 (class 2), pays 89 DA — **saves 59** — and takes `+40` heat. One lie is survivable; a second, after the −10 decay, reaches 70 and is audited (see §4 T7).
- **high:** declares 4,446 (class 4), pays 222 DA — **+74 more than honest** — takes `+17` heat and, on a first peak class, `+2` dominance. Buys the rank-6/7 qualification a class-3 household does not have.

### 2.6 The audit: one cycle later, deterministic, and primarily a *status* punishment

Heat is checked in `stepCensus` on every cycle advance, and fires only when `heat >= 50 && cycle > lastCensusCycle` — strictly later than the declaration cycle, so a declaration can never be punished in the same turn it is made. After the audit, `heat` is set to `0` (the ledger is settled) and re-accrues from the next declaration. **No dice.** Two identical campaigns always produce identical censuses.

On audit:

1. **Fine:** `min(200, round(0.5 × (assessedWealth − declaredWealth)))`, from `dinarii`, floored at 0.
2. **Suspicion:** `imperialSuspicion + 8` (`accrueImperialSuspicion` is not called — the census writes the clamp directly, like `markusLedger.ts:95-99`, to avoid a second briefing overwrite).
3. **Class struck down one step:** `censusClass = max(0, censusClass − 1)`.
4. **The seat:** if `currentOfficeId` has a rank whose census gate the struck class no longer meets, `currentOfficeId` falls back to `'civis'`. **`unlockedOfficeIds` is never touched** — offices once held stay earned (`progressionGuide.ts:139-145`), which is exactly why the derived stage cannot regress and why `progressionStage` is safe.
5. **The record:** one `polityChronicle` entry (`kind: 'civic_life'`, prepended, `.slice(0, 24)` like `polityEngine.ts:1618`) and one `appendCulturaeEvent` entry in the existing `'Exemplum Infamiae'` category — a *nota* is precisely an exemplum infamiae.
6. **The briefing** names the nota, the fine and the struck class in one sentence.

**The pressure valve.** Waiting up to five cycles for the next lustrum to fix a struck class would be harsh, so the docket also offers **one amendment per lustrum** (`CENSUS_AMEND_FEE = 40 DA`): re-declare once, in the same cycle. This is a **design invention** — I know of no Roman right to amend a *professio* — and the Codex must say so.

### 2.7 Office and rank interaction

- **`polityEngine.checkOfficeEligibility:1331`** gains exactly one reason, appended beside the fee check:

  ```
  const censusReason = censusOfficeShortfall(campaign, def.rank);
  if (censusReason) reasons.push(censusReason);
  ```

  | Office rank | Minimum class |
  | :---: | :---: |
  | `0 – 3` (aspirans, civis, vetting_agent, legifer and the rank-3 seats) | none |
  | `4 – 5` | `2` (fourth class, 1,000 DA) |
  | `6` | `3` (third class, 2,000 DA) |
  | `7` (imperator) | `4` (second class, 4,000 DA) |

  The reason string is player-facing and names the class *and* the remedy: *"The Chancery requires a fourth-class valuation (declared: sixth … ) — declare at the next lustrum."* Recommend the display use the ordinal, not the integer.
- **Grandfather clause (mandatory):** `censusOfficeShortfall` returns `null` whenever `lastCensusCycle === 0`. Old saves, new campaigns before cycle 5, and every existing test fixture are therefore untouched. This is the repair path the acceptance asks for.
- **`applyForDoctrinalOffice:1421`** — the re-assumption branch (`:1455-1470`) must also refuse when the census gate is unmet, otherwise a struck seat is re-assumed for 50 DA on the next screen. Three lines, same reason string. Note the UI detail: `PolityView.tsx:2613` renders `unmetReasons` only when `!alreadyUnlocked`, so the UI owner must also surface the refusal message on the re-assumption path — the engine must not silently no-op.
- **`DOCTRINAL_OFFICES` is not touched.** No new field in the 22-row matrix: that matrix is parity-pinned (`docs.test.ts:355`, registry `office-dossier-matrix`) and the gate is a function of `rank`, which the matrix already has.
- **`progressionGuide.ts` is not edited at all**, and this is a design decision, not an omission: the stage derives from `highestHeldRank` over `unlockedOfficeIds` (`:142-145`), so a class demotion that touched `unlockedOfficeIds` would silently *regress* a player's stage and drop Lineage, Household or an in-progress battle on reload. The census must never move a stage. If the captain wants the guided next step to point at a due census, that is a separate, later `getGuidedNextStep` change and not part of this item.
- **Rank interaction otherwise:** a class rise is the only place the census touches `dominance` (`+2`, once per new `peakClass`, clamped 0–100). A class fall never subtracts dominance: the punishment is the class and the seat, and dominance is already the game's most load-bearing number.

### 2.8 Where it appears (no new screen)

| Surface | What changes | Notes |
| :--- | :--- | :--- |
| Polity → **Offices** (`polity_offices`, unlocked at `citizen`) | one panel, **"The Lustrum"**, rendered only when `censusDue` or a docket is open: the assessed value, the three options with their class and tributum, and the current standing in words | new panel inside an existing sub-tab; no new theater, no route, no modal |
| Polity → **Chronicle** | `polityChronicle` entries at every close and every audit | existing array, existing `kind: 'civic_life'`, no union change |
| Polity → **Overview** | `markusBriefing` line at close and at audit | existing field, existing render |
| **Codex** → *Cursus Honorum* paragraph | the census definition, the abolished censor, the audit called what it is | NARRATIVE hand-off; the paragraph already says the censor stood outside the ladder |
| Polity → Offices (applications) | the census reason appears among `unmetReasons` | free: the banner already renders `unmetReasons` |

**The standing is shown in words only** — `quiet / noted / watched / audited` from `censusTierWord(heat)` — never the raw 0–100 number, matching captain decision 9 on suspicion (`06-improvement-backlog.md:128`).

### 2.9 Files and functions, exactly

| File | Change | Reason |
| :--- | :--- | :--- |
| `src/game/types.ts` | `census?: CensusRecord` + the `CensusRecord` interface | one top-level optional field |
| `src/game/saveSystem.ts` | `census: (value) => normalizeCensus(value)` in `CAMPAIGN_FIELD_NORMALIZERS:372`; `normalizeCensus` beside `markusAttention:1057` | the exhaustive registry forces the repair |
| `src/game/censusEngine.ts` **(new)** | constants; `assessCensusWealth`, `censusClassFor`, `censusDue`, `censusDocket`, `applyCensusDeclaration`, `amendCensusDeclaration`, `stepCensus`, `censusOfficeShortfall`, `censusTierWord` | pure, React-free, colocated `censusEngine.test.ts` |
| `src/game/financeEngine.ts` | **+** `CENSUS_TRIBUTUM_RATE`, `CENSUS_CAPITIS`, `CENSUS_TRIBUTUM_CAP`, `censusTributum(declaredWealth, censusClass)` | money math stays with money. **`stepImperialFinance:287` is not edited** — no change to the revenue formula, so `docs.test.ts:284-294` and the tribute/upkeep parity rows cannot break |
| `src/game/polityEngine.ts` | one reason in `checkOfficeEligibility:1331`; a census guard on the re-assumption branch of `applyForDoctrinalOffice:1455` | office/status interaction |
| `src/game/strategyEngine.ts` | tail `:3813` → `syncApotheosisStage(stepMarkusLedger(stepCensus(cycled)))` | cadence + audit; after `applyEndingState` (`:3787`) so a levy can never alter an ending already evaluated, and outside the composed inner expression (`:3740`) so a throw cannot lose the cycle |
| `src/game/culturaeEngine.ts` | reused only (`appendCulturaeEvent:189`) on audit | no edit |
| `src/game/slaveEconomyEngine.ts` | reused only (`slaveValue:28`) | no edit |
| `src/game/progressionGuide.ts` | **no edit** | see §2.7 |

`stepCensus` must be pure, total and finite-guarded: it runs at the tail of a composed cycle expression where a throw loses a whole cycle (recon RW1). No `try/catch`, no `Math.random`, no `Date.now` inside it.

---

## 3. Historical traps, and the naming

### 3.1 Traps that a careless implementation or a careless Codex paragraph will fall into

1. **The numbering runs backwards.** Rome's *first* class is the richest. The engine stores ascending wealth (5 = richest); the UI prints "first class" for 5. Do not print the integer anywhere a player or a guide can see it.
2. **A lustrum is not a census.** It is the purificatory sacrifice that closes one, and only by extension the five-year period. Never write "the lustrum assessed the household".
3. **"Every five years" is the interval, not a guarantee.** The censorship was elective quinquennially and often unfilled; the late Republic skipped censuses for decades. The game's clock is regular — say that the Imperium's is regular, because the Imperium abolished the office and kept the calendar.
4. **Slaves are property, not assessed persons.** `slaveValue` contributes to the *householder's* valuation. Do not narrate a slave declaring.
5. **The household, not the state.** `imperialTreasury` is not in the valuation. A Codex paragraph that treats the fiscus as the sovereign's private estate is the error the mechanic exists to satirise, not to commit.
6. **Do not import the Roman sums.** Livy's class figures (asses) and the Principate's 400,000/1,000,000 sesterces are different currencies in different centuries; our thresholds are a doubling ladder on a Denarius Atlantis scale. Mark them as design.
7. **Tributum ≠ the game's semantic tax.** The §A.7 tax (`stepImperialFinance:292`) is a trade tax on `amsTreasury`; the tributum here is a one-off levy on a self-declared valuation. Two mechanisms, two owners, two sentences. Never call the 10 % revenue line a tributum.
8. **The audit is invented.** Rome's censure was immediate, personal and public (the *nota*, the *lectio*). A delayed, deterministic, one-cycle-later audit is a **playability device**; the Codex must label it as a Chancery procedure, not a Roman one. This is the H3-class defect (`01-historical-audit.md:88-101`) waiting to happen and the single most important sentence in the NARRATIVE hand-off.
9. **The *censor* pun already ships.** "Censor content" (§7.5) and the magistrate are the same word and the game leans on it. Do not "clarify" it away.
10. **`censitor` and `censualis` are late/administrative Latin.** Neither belongs in a player-facing title presented as classical. Avoid both.
11. **The amendment right is invented** (§2.6). Flag it.

### 3.2 Naming, checked

| Term | Form | Status | Use |
| :--- | :--- | :--- | :--- |
| *census* | 4th decl., masc. | classical | the assessment; the `census` field |
| *censum agere* | idiom | classical | "the census is taken" (Chancery voice) |
| *lustrum*; *lustrum condere* | 2nd decl., neut. | classical | the closing; the five-year period (medium confidence on the idiom — verify before printing it in the Codex) |
| *professio* | 3rd decl., fem. | classical (declaration) | the player's declaration |
| *classis*; *classes* | 3rd decl., fem. | classical | the five classes; *classis prima … quinta* |
| *capite censi* | — | classical | class 0 |
| *assidui* / *proletarii* | — | classical | gloss only (conscription is not modelled) |
| *tributum* | 2nd decl., neut. | classical | the levy on the valuation |
| *tributum capitis* | — | provincial (not the citizen levy) | the class-0 poll — **say it is provincial**, imported into the capital |
| *aes alienum* | — | classical | the debt netted out of the declaration |
| *nota censoria* | — | classical | the audit's mark, and the Culturae `Exemplum Infamiae` |
| *lectio senatus* | — | classical | the office review only; there is no Senate to revise |
| *tabulae censoriae* | — | attested, **medium confidence** | the Chancery's books — if the writer cannot verify, use *tabulae* alone |
| *Censura Perpetua* | — | **Chancery coinage** | the Imperium's claim that the audit never closes — flag it in-world under the Declared-Coinage Doctrine (`lore-doctrine-and-culture.md:50`), exactly as *suprematia* is flagged |

**The in-world hook that costs nothing:** `docs/lore-doctrine-and-culture.md` already states that the **censor** stood outside the ladder as "an extraordinary audit above it" and that the Founding abolished the magistracies. So the Imperium can say, truthfully and damningly: *the censorship was abolished; the census was not.* The Chancery of the *Concilium Integritatis* — which already audits the AMS treasury and verifies Witness Chains (`polityEngine.ts:371-392`) — takes the assessment as an **administrative remainder** of an office it no longer has. That is the satire, and it is also the reason no new office is needed (§5).

---

## 4. Minimum test set, and the player-visible consequence

`src/game/censusEngine.test.ts`, plus one case each in `saveSystem.test.ts`, `polityEngine.test.ts` and `financeEngine.test.ts`. Every row names what the **player sees**, because a mechanic the player cannot read is a defect regardless of the maths.

| # | Test | Assertion | Player-visible consequence |
| :--: | :--- | :--- | :--- |
| T1 | Cadence | `censusDue` false at cycle 4, true at 5 for a vetted campaign with `lastCensusCycle: 0`; false again after a close at 5; true at 10 | The docket appears on a rhythm the player can count, and the Chronicle dates it |
| T2 | Assessment | the §2.3 sum on a fixture; NaN slave, missing `pets`, negative purse → finite and non-negative; `imperialTreasury` is **not** in it | "The Chancery reads: 2,964 DA" — a number the player could have computed from their own assets |
| T3 | Honest close | tributum `148`; `dinarii −148`; `imperialTreasury +148`; class 3; heat `max(0, heat−10)` | One bill per five cycles, paid once, visible in the purse and the fiscus |
| T4 | Low close | declared `round(0.6×assessed)`; tributum on the smaller sum; class from the declared value; `heat += 40` on the worked example | A visibly smaller bill and a clerk who "does not look up" |
| T5 | High close | tributum on `1.5×`; class may rise; `+2` dominance only on a **new `peakClass`** (a second high filing at the same class grants nothing) | A higher name in the Chronicle, a heavier bill, and a first-time dignity the player can feel |
| T6 | Class 0 poll | assessed 300, declared 180 → still class 0, tributum **15** (not 9); declared 450 → class 1, tributum 23 | The poorest cannot lie their way to a discount |
| T7 | Audit, one cycle later | two consecutive low filings: heat `40 → (40−10+40)=70`; no audit in the declaration cycle; audit on the next advance; fine `min(200, round(0.5×shortfall))`; `+8` suspicion; class `−1`; heat `0`; exactly one audit per cycle | "Audit of the Lustrum" one cycle after the second lie — never immediately, never twice |
| T8 | Seat, not stage | an audited rank-6 holder loses `currentOfficeId` (falls to `civis`) while `unlockedOfficeIds` is unchanged; `deriveProgressionStage` returns the same stage before and after, and after a save round-trip | The seat is vacant and the reason is on the Chronicle; the game does not demote the player's whole run |
| T9 | Office gate | rank-4 application with class 1 → ineligible with a census reason; class 2 → eligible; rank 3 is never gated; `lastCensusCycle === 0` → **never** gated | An application that names the class it needs and the lustrum that grants it |
| T10 | Amendment | one amendment per lustrum for 40 DA re-declares and lifts the class; a second attempt in the same lustrum is refused | A way out of a struck class that costs something |
| T11 | Save repair | missing / `null` / string / out-of-range `census` → the §2.1 defaults; class and heat clamped; a v6 old save keeps its seat and its `progressionStage` | Old campaigns load, unchanged, and gain the mechanic at their next lustrum |
| T12 | No formula surgery | `stepImperialFinance` output for a fixture with no census due is byte-identical to before the change | Existing economy, existing guides, existing tests |
| T13 | Conservation | no money is created: `dinarii + imperialTreasury + personalDebt` moves only by the amounts §2.5 names; the tributum floor never makes a purse negative | The levy is a transfer, not a sink the player cannot see |
| T14 | Emergence | `transferToPersonal(500)` raises the next assessment by 500; `transferToImperial(500)` lowers it by 500 | Embezzlement becomes visible to the assessor; patriotic investment hides wealth — both already-shipped actions, newly meaning something |
| T15 | Determinism | two identical campaigns produce identical classes, tributums and audits; `grep` the module for `Math.random` → none | A save reload cannot reroll the censor |

Commands: `npm run lint` (exit 0), `./node_modules/.bin/tsx --test src/game/censusEngine.test.ts`, `npm test` (the whole suite — T9/T11 must leave the existing 891 green), `npm run build`.

---

## 5. Deliberately left out (and why)

1. **No new screen, theater, route or server endpoint.** The docket lives in Polity → Offices, which already exists at every stage that can reach cycle 5. Nothing in `server.ts` changes.
2. **No second economy.** No land register, no per-slave declaration, no `censusLedger`, no new currency. One number (`declaredWealth`) moves between the purse and the fiscus; the existing `personalDebt`, `imperialTreasury` and `dinarii` carry all of it.
3. **No new office** — in particular **no `censor`**. `DoctrinalOfficeId` ids are persisted (`types.ts:980`) and the 22-row matrix is parity-pinned (`docs.test.ts:355`); the census is the abolished censor's *administrative remainder*, which is both cheaper and better satire.
4. **No new persisted union members:** no `DeedKind`, no `EndingId`, no `DoctrinalOfficeId`, no `PolityChronicleEntry.kind`. The audit uses `civic_life`; the Culturae entry uses the existing `Exemplum Infamiae`.
5. **No equestrian grade.** The 400,000 sesterces qualification is described in the Codex, not modelled: it would be a second progression ladder above the office ranks for one joke.
6. **No Senate and no real *lectio senatus*.** `CampaignState` has no Senate and `senate` has no field (`01-historical-audit.md:41`); modelling a chamber is O-series work of its own. The *lectio* is modelled only as the review of the player's offices.
7. **No conscription.** *Assidui* military obligation is glossed, not built: the game's military is hired and the Legio has its own hunger mechanic.
8. **No per-cycle wealth tax.** The tributum is one levy per lustrum, so it cannot compound into a treadmill and cannot compete with `imperialUpkeep`.
9. **No RNG audit.** No discovery roll, no hidden chance; heat is a meter and discovery is a threshold. The machiavellian audit's uncertainty channel (04-F5) is deferred and this must not smuggle it in.
10. **No currency renaming.** New strings say **DA** (`Denarius Atlantis`); the *Dinarii* → *Denarii* policy is N2's (`06-improvement-backlog.md:390`).
11. **Nothing in `progressionGuide.ts`.** See §2.7 — a stage is derived from earned offices and must not be movable by a tax choice.
12. **No fine schedule presented as Roman.** The 200 DA cap and the 50 % rate are play-feel numbers; Rome's sanction was the nota and I will not dress our arithmetic as theirs.

---

## 6. The three main risks

1. **Economic legibility — the levy lands on the purse every other action uses.** Research, plants, arenas, the office filing fee and the Imperator's 260 DA all debit `dinarii`; a 5 % levy on a class-5 valuation (≥ 8,000 declared → up to the 350 DA cap) arrives in the same purse at the same time. Mitigations: the tributum is floored at zero and never creates debt *except* when the player over-declared; the class-0 poll is 15 DA, so the early game is untouched; `CENSUS_TRIBUTUM_CAP = 350` bounds the worst case; and the docket shows the bill *before* the choice. **Residual risk:** the cap is progressive-in-name-only above 7,000 declared; if the reviewer finds it too blunt, tune the rate to 0.04 and drop the cap — but then it must be retuned against the Imperator fee, not in isolation.
2. **Blast radius on tests and parity.** `checkOfficeEligibility` gains a reason, which can flip fixtures in `polityEngine.test.ts`, `actionGating.test.ts`, `roleGating.test.ts` and `demoWalkthrough.test.ts`; the seat-vacating rule can flip stage expectations. Mitigations: the grandfather clause (§2.7) means every fixture without a `census` is untouched; `unlockedOfficeIds` is never edited, so `deriveProgressionStage` cannot move; `stepImperialFinance` is not edited, so the pinned revenue literals and `docs.test.ts:284-294` cannot break; `DOCTRINAL_OFFICES` is not edited, so the dossier matrix pin cannot break. The implementer must run the **whole** suite, not only the new file, and report any red as a hand-off rather than loosening a pin.
3. **Misreading the history — the delayed audit, the doubling ladder and the class numbering are ours.** Presented without marginalia they repeat the H3 defect (a real historical institution wearing an invented mechanism). Mitigations: the Codex paragraph must state (a) that the censor was abolished and the audit is the Chancery's administrative remainder, (b) that Rome marked a false declarant *in person and at once* while the Imperium waits one cycle, and (c) that the class thresholds are a Chancery doubling on a Denarius scale. The UI must print Latin ordinals, never the stored integer, and the numbering inversion must be resolved once, in the interface.

---

## 7. Hand-offs and open decisions

**NARRATIVE (after SYSTEMS lands):** one paragraph in `docs/lore-doctrine-and-culture.md`'s *Cursus Honorum* section (definition, abolition of the censorship, *Censura Perpetua* flagged as coinage, the audit labelled as a Chancery procedure); the tributum rate and cap in `docs/finance-engine.md` §I.2 with the sentence that it is a levy on the *declared* valuation and that it is **not** the §A.7 semantic tax; a `docParityRegistry` row if `0.05 / 350 / 400 / 1000 / 2000 / 4000 / 8000` is repeated in a second document; `DOCUMENTATION.md` completeness rows; the census cadence and the office classes in `docs/gameplay-complete-guide.md` §II.

**UI:** one panel, one qualitative standing line, the ordinal-plus-gloss display, and the docket driven by `censusDocket` — no formula in the component (recon RW3).

**Captain decisions I would ask for, none of which blocks the implementer:**
1. Confirm `CENSUS_TRIBUTUM_CAP = 350` (or accept an uncapped 4 % rate).
2. Confirm the audit may vacate a rank-6/7 seat (my recommendation: yes, it is the *status* penalty the historical audit recommended, and `unlockedOfficeIds` keeps the stage safe).
3. Confirm the 40 DA amendment as the pressure valve, flagged in-world as an invention.

**What this spec does not decide:** who implements it, the panel's visual design, and whether the census cadence should also be surfaced in the objectives panel (I recommend it is not, this sprint — `getGuidedNextStep` is pinned by the demo walkthrough tests).

---

*Design only. No product code was written; the only file created by this task is this report. If an anchor in §2.9 disagrees with the tree at implementation time, the code wins and this spec is corrected — not silently re-scoped.*
