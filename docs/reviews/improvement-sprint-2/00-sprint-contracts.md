# 00 — Sprint 2 Contracts: Census, *Damnatio Memoriae*, HTTP Hardening (+ UI / Docs / Verification)

> **Task:** t2 (requirements) · **Author:** design-architect · **Date:** 2026-12-13
> **Sprint:** improvement sprint 2 · **Items:** O2 census, O6 *damnatio memoriae*, RT-4 HTTP hardening (`06-improvement-backlog.md:456-458`, `:468-472`; red-team `02-red-team-audit.md:139-168`)
> **Inputs:** `01-census-spec.md` (t1 historian), `06-improvement-backlog.md`, `02-red-team-audit.md`, `00-recon-map.md`, `docs/finance-engine.md`, `docs/gameplay-complete-guide.md`, `docs/lore-doctrine-and-culture.md`.
> **Baseline re-measured for this contract (HEAD `d6a205c`, tree clean apart from team state):** `npm run lint` exit **0**; `npm test` **911/911 pass**, exit 0, ~3.4 s.
> **Anchors:** re-read at HEAD `d6a205c` on 2026-12-13. If the tree has moved, **the code wins** and the implementer records the correction in the item log — never silently re-scopes.
> **Status:** the implementers work from this file alone. Every number, name, path and message string here is normative.

---

## 0. Read this first

### 0.1 Captain rulings encoded here (do not reopen)

| # | Ruling | Effect in this contract |
| :-- | :--- | :--- |
| 1 | **Tributum is uncapped 5 %** of the *declared* valuation. `CENSUS_TRIBUTUM_CAP = 350` is **rejected**. | §1.5. The floor-at-zero, the 15 DA *capitis* poll and the pre-choice docket all stay. Tuning the rate later is a separate change, pinned by the docs. |
| 2 | **The audit may vacate a rank-6/7 seat, with a hard guard.** | §1.6. `currentOfficeId` may fall to `civis`; `unlockedOfficeIds`, `progressionStage` and every derived stage are frozen. A test proves `deriveProgressionStage` is identical before/after (§1.9 T8). |
| 3 | **No 40 DA amendment.** The declaration is the declaration. | §1.5/§1.10. `CENSUS_AMEND_FEE` and `amendCensusDeclaration` are **removed** from t1's design; recorded as a deferred/post-playtest idea (§8.3). |
| 4 | **Legibility before commitment; the audit is a visible future threat.** | §1.8, §4.1: the docket shows the assessed sum, the bill and the class for all three declarations *before* the choice; the choice is confirmed through the existing Rite of Consequence; the standing is shown as a word, never a number. |
| 5 | **The audit must name what happened.** | §1.6: `markusBriefing` + one `polityChronicle` entry + one *Culturae* `Exemplum Infamiae` entry, every audit. |

### 0.2 Non-goals (apply to every contract)

- **No new npm dependencies.** No new network calls, no crypto library (the witness "hash" is a deterministic digest string, §2.3).
- **No commits, resets, stashes, or branch changes.** `git log -1` must still read `d6a205c` at the end.
- **No save-breaking change.** Every new field is optional, defaulted by the exhaustive normalizer (`saveSystem.ts:372`), and covered by a repair test. `SAVE_SCHEMA_VERSION` (`saveSystem.ts:48`) is **not** bumped and `MIGRATIONS` is untouched: additive optional fields are repaired by the registry, not by a migration.
- **No new screen, theater, route or sub-tab.** Census lives in the existing Polity → Offices panel; *damnatio* lives in the existing Polity → Chronicle panel. If an item would need a new screen or subsystem, it is cut (§8).
- **Satire preserved.** The Imperium is the warning, not the ideal. No real-world harm instructions. The satire stays in the shell and the Codex, not as repeated disclaimers inside `docs/` (`docs.test.ts:112`).
- **Engine truth over prose.** Where this contract and the code disagree, the code wins and the implementer reports it.

### 0.3 Five corrections to `01-census-spec.md` that this contract makes binding

| # | t1 says | This contract says | Why |
| :-- | :--- | :--- | :--- |
| C1 | `CENSUS_TRIBUTUM_CAP = 350` | **No cap** | Captain ruling 1. |
| C2 | `CENSUS_AMEND_FEE = 40`, `amendCensusDeclaration` | **Removed** | Captain ruling 3. The docket + Rite confirmation replace the eraser (§1.8). |
| C3 | fine = `min(200, round(0.5 × (assessed − declared)))` | fine = `clamp(round(0.5 × abs(assessed − declared)), 0, 200)` | The signed formula yields a **negative** fine (a credit) on an over-declaration audit; `heat` from a high filing is capped at 40 so it cannot normally reach 50 alone, but a mixed record can. `abs` makes both directions punishable and can never pay the player. |
| C4 | heat for a high filing = `round(50 × over / max(400, assessed))` | heat = `round(50 × (declared − assessed) / declared)`, cap 40 | t1's *worked example* (+17 on 2,964 → 4,446) only reconciles with the **declared** denominator; the written formula gives 25. §1.5 pins the formula that reproduces the example. The low filing keeps the **assessed** denominator (it is what makes one lie survivable and two fatal: 40, then 70). |
| C5 | `stepCensus` nested inside `stepMarkusLedger`, per §2.9 | `syncApotheosisStage(stepCensus(stepDamnatio(stepMarkusLedger(cycled))))` | Ruling 5 requires the audit briefing to survive the cycle. Helpers run ledger → damnatio → census, and a later helper's `markusBriefing` wins; every helper also writes its own Chronicle row, so no event is lost. |

### 0.4 Acceptance map (t2 → this file)

| t2 acceptance criterion | Where it is answered |
| :--- | :--- |
| one contract per item + UI/docs/test/verification obligations + explicit out-of-scope list | §1, §2, §3, §4, §5, §6, §8 |
| every contract names files, functions, fields + defaults, formulas/triggers, UI surface, save compatibility, tests, verify commands | §1.1–§1.9, §2.3–§2.6 (+ §3.5), §4, §5, §6 |
| census consistent with t1, what is deliberately not modelled, no second economy, no new screen | §0.3, §1.10, §8.1 |
| *damnatio* reuses chronicle/deeds/witness chain; cost, exposure risk, exact player-visible effect; irreversible use through the existing Rite | §2.2–§2.4, §2.7 |
| hardening: loopback bind + env override, deterministic per-IP token bucket on `/api/*`, loopback-only `/api/llm-config`, 429/403 shapes, testable limiter module, dev server + E2E intact | §3.1–§3.5, §6 G5–G8 |
| disjoint, complete file ownership | §7 |
| no new deps, no commits, no save break, doc hand-off + failing-without-it test per mechanic | §0.2, §5.3, §1.9, §2.6, §3.5, §8.2 |
| load-bearing citations spot-checked against the code | every anchor above; corrections recorded in §0.3 and §1.9 |

Two further clarifications, not corrections:

- **`census` is always defined after normalization.** `saveSystem.test.ts:395-398` asserts every `CampaignState` key is non-`undefined` after `normalizeCampaign`. A normalizer may only return `undefined` when a cross-field repair fills it (see `customImperialLaws`, `saveSystem.ts:1104` and the repair at `:1130-1132`). Therefore `normalizeCensus(absent)` returns the **default record** `{ lastCensusCycle: 0, censusClass: 0, peakClass: 0, declaredWealth: 0, assessedWealth: 0, heat: 0 }`, exactly as t1 §2.1 specifies. `createInitialCampaign` still does not seed it, so a fresh campaign has no census until its first save round-trip or its first lustrum — both read as "never censused" through `?? 0` and the grandfather clause.
- **`appendCulturaeEvent` stamps `Date.now()` into the entry id** (`culturaeEngine.ts:189-196`). t1's "no `Date.now` inside `stepCensus`" is enforced as *no clock or RNG may influence any decision or persisted number*; the display id is exempt and is not asserted by the determinism test.

---

## 1. Contract A — The Census (O2)

**Player-visible effect (one sentence):** every fifth cycle the Chancery reads your household's worth off its own ledgers and asks you to declare it under oath; you may declare honestly, under-declare to pay less, or over-declare to buy a higher class — and a doubtful declaration is audited one cycle later, costing you a class and possibly the seat you bought it for.

**Cut line:** one new engine file, one new top-level save field, one panel inside the existing Offices sub-tab, one paragraph in each of three guides (gameplay, finance, lore — §5.1). No new screen, no new office, no new currency, no second economy.

### 1.1 State

`src/game/types.ts` (beside `CampaignState`, `:2043`):

```ts
export interface CensusRecord {
  /** Cycle the last census closed; 0 = no census has yet been taken. */
  lastCensusCycle: number;
  /** Recorded class: 0 = capite census; 1 (lowest property class) … 5 (first class, richest). */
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
```

In `CampaignState`, one optional top-level field (top-level on purpose: the exhaustive registry then forces a repair path — recon RW6):

```ts
/** The last lustrum: declaration, class and the censor's suspicion. */
census?: CensusRecord;
```

**Defaults / repair** — `src/game/saveSystem.ts`:

- `CAMPAIGN_FIELD_NORMALIZERS` (`:372`) gains exactly one row: `census: (value) => normalizeCensus(value),`
- New function `normalizeCensus` beside `markusAttention` (`:1057`), modelled on it — **never a spread**:

```ts
function normalizeCensus(value: unknown): CensusRecord {
  const raw = isRawRecord(value) ? value : {};
  const censusClass = clampNumber(raw.censusClass, 0, 5, 0);
  return {
    lastCensusCycle: finiteNumber(raw.lastCensusCycle, 0),
    censusClass,
    peakClass: clampNumber(raw.peakClass, 0, 5, censusClass),
    declaredWealth: Math.max(0, finiteNumber(raw.declaredWealth, 0)),
    assessedWealth: Math.max(0, finiteNumber(raw.assessedWealth, 0)),
    heat: clampNumber(raw.heat, 0, 100, 0),
  };
}
```

**Save compatibility:** old saves (v1–v3) load with `lastCensusCycle: 0`; `censusOfficeShortfall` returns `null` whenever `lastCensusCycle === 0` (§1.6), so **no existing campaign and no existing test fixture is retroactively office-gated**, and `deriveProgressionStage` is untouched (`progressionGuide.ts:132`).

### 1.2 Cadence and lifecycle

Constants (in `src/game/censusEngine.ts`): `CENSUS_INTERVAL_CYCLES = 5`.

```
nextCensusCycle(c)  = (c.census?.lastCensusCycle ?? 0) + CENSUS_INTERVAL_CYCLES   // 0 → 5
censusDue(c)        = c.vetting.completed && c.cycle >= nextCensusCycle(c)
```

- The first census is due at **cycle 5**, then 10, 15, … (`lastCensusCycle` counts from 0).
- The docket is **open for the player's whole due cycle**. Declaring sets `lastCensusCycle = campaign.cycle` (the cycle the *professio* was filed in).
- If the player does not declare, the advance that **leaves** the due cycle closes it honestly: in `stepCensus`, when `campaign.cycle > nextCensusCycle(campaign)` (note: `stepCensus` runs after `cycle` has been incremented — `strategyEngine.ts:3709`), declare the assessment as filed, charge the tributum, and set `lastCensusCycle = nextCensusCycle(campaign)` (the scheduled cycle, so the 5/10/15 rhythm survives). **Silence is an honest declaration; the fraud must be an act.**
- `stepCensus` returns the campaign unchanged when `!campaign || campaign.endingReached || !campaign.vetting.completed` (mirrors `markusLedger.ts:80`), and is **pure, total, finite-guarded** — it runs at the tail of a composed cycle expression where a throw loses the whole cycle (recon RW1). No `try/catch`, no `Math.random`, no clock reads.

### 1.3 Assessment (deterministic, no RNG)

```
assessCensusWealth(c) = max(0,
    dinarii
  + Σ slaveValue(s) for s in c.slaves          // imported from slaveEconomyEngine.ts:28, never re-derived
  + (c.pets?.length ?? 0)          × 200
  + (c.powerPlants?.length ?? 0)   × 300
  + activeTradeRoutes              × 200        // c.tradeRoutes.filter(r => r.active !== false).length
  − personalDebt                                // aes alienum netted out
)
```

- `imperialTreasury` is **deliberately excluded** — the census assessed the household, not the state. The player may conflate the two ledgers; that is the satire.
- `dominance` is **not** wealth: it never enters the valuation; it only reaches the census through class dignity (§1.5).
- Every term is finite-guarded with the `num` idiom (`financeEngine.ts:10-20`); a `NaN` slave or a missing `pets` array cannot poison the sum.

### 1.4 Classes (a doubling ladder — design invention, flagged as such)

`CENSUS_CLASS_THRESHOLDS = [400, 1000, 2000, 4000, 8000]`, ascending wealth.

```
censusClassFor(declared) = number of thresholds <= declared      // 0 … 5
```

| Class | Declared valuation | `censusClassLabel(cls)` |
| :---: | :--- | :--- |
| 0 | `< 400` | `{ latin: 'capite census', gloss: 'counted by the head' }` |
| 1 | `400 – 999` | `{ latin: 'classis quinta', gloss: 'fifth class' }` |
| 2 | `1,000 – 1,999` | `{ latin: 'classis quarta', gloss: 'fourth class' }` |
| 3 | `2,000 – 3,999` | `{ latin: 'classis tertia', gloss: 'third class' }` |
| 4 | `4,000 – 7,999` | `{ latin: 'classis secunda', gloss: 'second class' }` |
| 5 | `≥ 8,000` | `{ latin: 'classis prima', gloss: 'first class' }` |

**The stored integer is never rendered.** The engine numbers classes *opposite* to Rome (Rome's first class is the richest; ours is `5`). The UI and the guides print the Latin ordinal plus its gloss from `censusClassLabel`, never `cls`. The thresholds are a Chancery doubling on a Denarius Atlantis scale and are **not** Roman figures (§5.2).

### 1.5 The three declarations, the tributum and heat

Constants:

| Constant | Value | Owner |
| :--- | :--- | :--- |
| `CENSUS_TRIBUTUM_RATE` | `0.05` | `financeEngine.ts` |
| `CENSUS_CAPITIS` | `15` | `financeEngine.ts` |
| `censusTributum(declared, cls)` | `cls === 0 ? 15 : max(0, round(0.05 × declared))` — **uncapped** | `financeEngine.ts` |
| `CENSUS_LOW_FACTOR` / `CENSUS_HIGH_FACTOR` | `0.6` / `1.5` | `censusEngine.ts` |
| `CENSUS_HEAT_DECAY` | `10` | `censusEngine.ts` |
| `CENSUS_UNDER_TOLERANCE` | `0.1` (a discrepancy under 10 % is rounding, not fraud) | `censusEngine.ts` |
| `CENSUS_HEAT_LOW_CAP` / `CENSUS_HEAT_HIGH_CAP` | `60` / `40` | `censusEngine.ts` |
| `CENSUS_DIGNITY_DOMINANCE` | `2` | `censusEngine.ts` |

**Declaration math** (`applyCensusDeclaration(c, choice)` with `choice: 'honest' | 'low' | 'high'`):

```
assessed = assessCensusWealth(c)
declared = choice === 'honest' ? assessed
         : choice === 'low'    ? round(assessed * 0.6)
         :                       round(assessed * 1.5)
cls       = censusClassFor(declared)
tributum  = censusTributum(declared, cls)
paid      = min(max(0, c.dinarii), tributum)
```

**Heat** — every declaration first applies the decade's decay, then the fraud load:

```
base       = max(0, c.census?.heat ?? 0) - CENSUS_HEAT_DECAY
lowHeat    = declared < assessed * (1 - CENSUS_UNDER_TOLERANCE)
           ? min(60, round(100 * (assessed - declared) / assessed))
           : 0
highHeat   = declared > assessed * (1 + CENSUS_UNDER_TOLERANCE) && declared > 0
           ? min(40, round(50 * (declared - assessed) / declared))
           : 0
nextHeat   = clamp(base + (lowHeat if low) + (highHeat if high), 0, 100)
```

**Payment** — a transfer, never a sink:

```
dinarii          -= paid
imperialTreasury  = clamp(imperialTreasury + paid, 0, 1_000_000)
if (choice === 'high' && tributum > paid) personalDebt += (tributum - paid)
```

Only **over-declaration** may create debt: a proud man borrowing to hold a rank. `personalDebt` already accrues 5 % and already triggers `debtCrisis` above 400 (`financeEngine.ts:287-310`). An honest or low filing that the purse cannot cover is simply waived — the levy never makes the purse negative and never creates debt on its own.

**Class and dignity** — class comes from the **declared** value (the fraud's whole physics):

```
peakClass = max(c.census?.peakClass ?? 0, cls)
if (cls > (c.census?.peakClass ?? 0)) dominance = clamp(dominance + 2, 0, 100)   // once per new peak
```

A class **fall** never subtracts dominance: the punishment for a false declaration is the class and the seat, not the game's most load-bearing number.

**Worked example (t1 §2.5, re-verified against the formulas above).** Cycle 8; purse 1,450; debt 0; slaves appraised 87 + 72 + 95 + 60 = 314; two plants = 600; one beast = 200; two active routes = 400 → `assessed = 2,964` → honest class 3, tributum `148`.

| Choice | Declared | Tributum | Class | Heat delta on a clean record | Dignity | Purse effect |
| :--- | :--- | :--- | :---: | :--- | :--- | :--- |
| honest | 2,964 | 148 | 3 | 0 (decay only) | — | −148 DA, fiscus +148 |
| low | 1,778 | 89 | 2 | **+40** | — | −89 DA, **saves 59** |
| high | 4,446 | 222 | 4 | **+17** | +2 dominance on a first class-4 | −222 DA, i.e. **74 more than honest** |

One lie is survivable (heat 40). A second lie after the −10 decay reaches **70** and is audited on the next advance (§1.9 T7).

**Class 0 cannot lie its way to a discount.** Below the lowest threshold the bill is the 15 DA *capitis* poll whatever is declared: honest 300 → class 0, tributum 15; low 180 → still class 0, still 15 (5 % would be 9); high 450 → class 1, tributum 23.

### 1.6 The audit: one cycle later, deterministic, primarily a *status* punishment

In `stepCensus`, **before** the self-close check, and only when `!endingReached`:

```
if ((c.census?.heat ?? 0) >= CENSUS_AUDIT_THRESHOLD (=50) && c.cycle > (c.census?.lastCensusCycle ?? 0)) {
  const shortfall = Math.abs((c.census.assessedWealth) - (c.census.declaredWealth));
  const fine = clamp(round(0.5 * shortfall), 0, CENSUS_FINE_CAP (=200));
  1. dinarii            = max(0, dinarii - fine)
  2. imperialSuspicion  = clamp(imperialSuspicion + CENSUS_AUDIT_SUSPICION (=8), 0, 100)   // write directly; do NOT call accrueImperialSuspicion (it would overwrite the briefing — precedent: markusLedger.ts:95-99)
  3. censusClass        = max(0, censusClass - 1)
  4. seat: if rank(currentOfficeId) needs a class the struck class no longer meets → currentOfficeId = 'civis'
  5. heat               = 0                                                // the ledger is settled
  6. markusBriefing     = one sentence naming the nota, the fine, the struck class and the seat (if any)
  7. polityChronicle    = [entry, ...polityChronicle].slice(0, 24), kind 'civic_life', headline `Audit of the Lustrum: <name> struck`
  8. culturaeEntries    = appendCulturaeEvent(c, { category: 'Exemplum Infamiae', … })     // a nota censoria is an exemplum infamiae
}
```

- **Never in the declaration cycle.** `cycle > lastCensusCycle` is strict, so a declaration can never be punished in the turn it is made, and two advances can never audit the same census twice (heat is zeroed).
- **No dice.** Two identical campaigns always produce identical classes, tributums, fines and audits (T14).
- **Frozen state (captain ruling 2):** `unlockedOfficeIds`, `progressionStage`, `officeApplications` and `activeAuthorityGrant` are **never** written by `stepCensus`. The audit may only clear `currentOfficeId` and the office-derived passive bonuses that `getActiveOfficeBonuses(currentOfficeId)` supplies (`polityEngine.ts:801-810`); offices once held stay earned (`progressionGuide.ts:139-145`). T8 proves `deriveProgressionStage` is byte-identical before and after an audit that vacates the highest held seat, and again after a save round-trip.
- The `civis` fallback always exists and needs no extra unlock (vetting is complete on any census path).

### 1.7 The office gate (and the mandatory grandfather clause)

In `src/game/censusEngine.ts`:

```ts
export const CENSUS_OFFICE_MIN_CLASS: Record<number, number> = { 4: 2, 5: 2, 6: 3, 7: 4 };

export function censusOfficeShortfall(campaign: CampaignState, rank: number): string | null;
```

- Returns `null` when `(campaign.census?.lastCensusCycle ?? 0) === 0` — **the grandfather clause**: no old save, no new campaign before its first lustrum, and no existing test fixture is ever gated.
- Returns `null` when `CENSUS_OFFICE_MIN_CLASS[rank]` is `undefined` (ranks 0–3 are never gated) or `censusClass >= minClass`.
- Otherwise returns one player-facing sentence naming the class **and the remedy**, built from `censusClassLabel` — never the integer: `The Chancery requires a fourth-class valuation (your last declaration stood at fifth class) — declare at the next lustrum.`

Wiring, exactly two places in `src/game/polityEngine.ts`:

1. `checkOfficeEligibility` (`:1331`) — append beside the filing-fee check (`:1381`):

```ts
const censusReason = censusOfficeShortfall(campaign, def.rank);
if (censusReason) reasons.push(censusReason);
```

2. `applyForDoctrinalOffice` (`:1421`) — the re-assumption branch (`:1455`, the `unlockedOfficeIds.includes(officeId)` path) must refuse the same way before charging `OFFICE_SWITCH_FEE`:

```ts
const censusReason = censusOfficeShortfall(campaign, def.rank);
if (censusReason) {
  return { state: campaign, approved: false, message: censusReason, votes: [] };
}
```

Without (2) a struck seat could be re-assumed for 50 DA on the next screen, which is the exact loophole the audit exists to close.

**Do not touch:** `DOCTRINAL_OFFICES` (the 22-row matrix is parity-pinned, `docs.test.ts:355`), `progressionGuide.ts` (a stage is derived from earned offices and must never be movable by a tax choice), `stepImperialFinance` (`:287`, the unchanged revenue formula), `actionGating.ts` (the gate is a function of `rank`, not a new gated action), `culturaeEngine.ts` / `slaveEconomyEngine.ts` (reused, not edited).

### 1.8 UI surface (existing panel, no new screen)

| Surface | File / anchor | What changes |
| :--- | :--- | :--- |
| Polity → **Offices**, panel **"The Lustrum"** | `PolityView.tsx` `subTab === 'offices'` block (`:2454`), rendered full-width **above** the office grid | Rendered when `censusDocket(campaign).due`. Shows: the assessed sum ("The Chancery reads: 2,964 DA"), the three declarations as buttons with **declared value · class label · tributum** and (for a short high filing) the `personalDebt` line, plus the standing word and the audit sentence. No formula in the component. |
| Polity → Offices, standing line | same block header | When `campaign.census` exists and no docket is open: `Census: classis tertia · the censor is quiet`. Word only. |
| Office cards / applications | `PolityView.tsx:2613` renders `unmetReasons` only when `!alreadyUnlocked`; the re-assumption refusal surfaces through the existing `applicationFeedback` (set at `:2625`, rendered at `:2662-2664`) | No new control needed. The refusal message from §1.7 must reach `applicationFeedback` (App already returns `res.message`). |
| Polity → **Chronicle** | `PolityView.tsx:5062` | The census close/audit entries appear automatically (`polityChronicle`), no code change. |
| Polity → **Overview** | existing `markusBriefing` render | The briefing sentence appears automatically. |
| Codex | canonical `docs/` guides | §5. |

**Legibility rules for the panel** (captain ruling 4):

- `censusTierWord(heat)` → `'quiet' | 'noted' | 'watched' | 'marked'`: `<25 / <50 / <75 / ≥75`. The raw `heat` and each option's projected `heatAfter` are **never rendered as numbers** — the UI prints `censusTierWord(option.heatAfter)` beside each option.
- A fixed sentence under the docket states the delayed consequence in words: *"A doubtful declaration is audited one cycle after it is filed: a fine of up to 200 DA, a mark of suspicion, and one class struck from your name."*
- The declaration is confirmed through the **existing** `RiteOfConsequence` (`src/components/RiteOfConsequence.tsx:116`; App state `ritePrompt` at `App.tsx:311`, rendered at `:3051`). The rite's `lines` come from the engine docket, never from a UI formula. Confirm executes `applyCensusDeclaration` exactly once; cancel/Esc changes nothing.

### 1.9 Engine API (exact) and files

**`src/game/censusEngine.ts` (new, pure, React-free)**

```ts
export type CensusChoiceId = 'honest' | 'low' | 'high';
export type CensusTierWord = 'quiet' | 'noted' | 'watched' | 'marked';

export const CENSUS_INTERVAL_CYCLES = 5;
export const CENSUS_LOW_FACTOR = 0.6;
export const CENSUS_HIGH_FACTOR = 1.5;
export const CENSUS_HEAT_DECAY = 10;
export const CENSUS_UNDER_TOLERANCE = 0.1;
export const CENSUS_HEAT_LOW_CAP = 60;
export const CENSUS_HEAT_HIGH_CAP = 40;
export const CENSUS_AUDIT_THRESHOLD = 50;
export const CENSUS_AUDIT_SUSPICION = 8;
export const CENSUS_FINE_RATE = 0.5;
export const CENSUS_FINE_CAP = 200;
export const CENSUS_DIGNITY_DOMINANCE = 2;
export const CENSUS_BEAST_VALUE = 200;
export const CENSUS_PLANT_VALUE = 300;
export const CENSUS_ROUTE_VALUE = 200;
export const CENSUS_CLASS_THRESHOLDS = [400, 1000, 2000, 4000, 8000];
export const CENSUS_OFFICE_MIN_CLASS: Record<number, number> = { 4: 2, 5: 2, 6: 3, 7: 4 };

export function assessCensusWealth(campaign: CampaignState): number;
export function censusClassFor(declaredWealth: number): number;
export function censusClassLabel(censusClass: number): { latin: string; gloss: string };
export function censusTierWord(heat: number): CensusTierWord;
export function nextCensusCycle(campaign: CampaignState): number;
export function censusDue(campaign: CampaignState): boolean;

export interface CensusDocketOption {
  choice: CensusChoiceId;
  declaredWealth: number;
  censusClass: number;
  tributum: number;
  personalDebt: number;   // > 0 only for 'high' when the purse cannot cover the bill
  heatAfter: number;      // projected 0–100; the UI must render censusTierWord(heatAfter), never this number
}
export interface CensusDocket {
  due: boolean;
  cycle: number;
  assessedWealth: number;
  lastCensusCycle: number;
  currentClass: number | null;   // null = never censused
  currentTierWord: CensusTierWord;
  options: CensusDocketOption[]; // all three, in order honest / low / high
}
export function censusDocket(campaign: CampaignState): CensusDocket;

export function applyCensusDeclaration(
  campaign: CampaignState,
  choice: CensusChoiceId,
): { state: CampaignState; ok: boolean; message: string };

export function stepCensus(campaign: CampaignState): CampaignState;
export function censusOfficeShortfall(campaign: CampaignState, rank: number): string | null;
```

`applyCensusDeclaration` refuses (state unchanged) when `!censusDue(campaign)` with `'The lustrum is not open. The Chancery takes the census every fifth cycle.'`, and when `!campaign.vetting.completed`. Its success `message` is one sentence naming the declared sum, the class, the tributum and the standing word — it becomes the toast/feedback text.

**`src/game/financeEngine.ts`** — add only:

```ts
export const CENSUS_TRIBUTUM_RATE = 0.05;
export const CENSUS_CAPITIS = 15;
export function censusTributum(declaredWealth: number, censusClass: number): number;
```

Money math stays with money. `stepImperialFinance` (`:287`) is **not** edited — no revenue formula change, so the revenue formula documented in `docs/finance-engine.md` §I.2, the existing `financeEngine.test.ts` assertions (`:102`, `:183`) and the `docParityRegistry` tribute/upkeep rows cannot break.

**`src/game/strategyEngine.ts`** — one line at the tail (`:3813`):

```ts
return syncApotheosisStage(stepCensus(stepDamnatio(stepMarkusLedger(cycled))));
```

after `applyEndingState` (`:3787`) so a levy, an exposure or an audit can never alter an ending already evaluated, and outside the composed inner expression (`:3740`) so a throw cannot lose the cycle.

**Tests**

`src/game/censusEngine.test.ts` (new) renders T1–T8 and T12–T14; T9 is the new `polityEngine.test.ts` case; T10 is the new `saveSystem.test.ts` case; T11 is the new `financeEngine.test.ts` case (plus the `censusTributum` unit rows). Every row names the player-visible consequence; each fails without the named change.

| # | Test | Assertion | Fails without |
| :--: | :--- | :--- | :--- |
| T1 | Cadence | `censusDue` false at cycle 4; true at 5 for a vetted campaign with `lastCensusCycle: 0`; false after a close at 5; true at 10; an unopened census self-closes honestly on the advance that leaves cycle 5 and stamps `lastCensusCycle = 5` | the cadence helpers |
| T2 | Assessment | the §1.3 sum on a fixture; NaN slave, missing `pets`, negative purse → finite and ≥ 0; `imperialTreasury` and `dominance` are **not** in it | `assessCensusWealth` |
| T3 | Honest close | tributum 148 on the worked example; `dinarii −148`; `imperialTreasury +148`; class 3; `heat = max(0, heat − 10)` | `applyCensusDeclaration('honest')` |
| T4 | Low close | declared `round(0.6 × assessed)`; tributum on the smaller sum; class from the declared value; `heat += 40` on the worked example | the low branch |
| T5 | High close | tributum on `1.5 ×`; class may rise; `+2` dominance **only** on a new `peakClass` (a second high filing at the same class grants nothing); heat `+17` on the worked example; uncapped bill (`declared 10,000` → `500 DA`, not 350) | the high branch and the cap removal |
| T6 | Class 0 poll | assessed 300 / declared 180 → class 0, tributum **15**; declared 450 → class 1, tributum 23 | `censusTributum` |
| T7 | Audit, one cycle later | two consecutive low filings: heat `40 → 70`; **no audit in the declaration cycle**; audit on the next advance; fine `min(200, round(0.5 × 1186)) = 200`; `+8` suspicion; class `2 → 1`; heat `0`; exactly one audit | the audit branch |
| T8 | Seat, not stage | an audited rank-6 holder loses `currentOfficeId` (falls to `civis`) while `unlockedOfficeIds` is unchanged; `deriveProgressionStage` returns the **same** stage before and after, and after a save round-trip | the frozen-state guard |
| T9 | Office gate + grandfather | rank-4 application with class 1 → ineligible with a census reason naming the class and the remedy; class 2 → eligible; rank 3 never gated; `lastCensusCycle === 0` → **never** gated; the re-assumption of a held rank-6 seat is refused while the gate is unmet | both `polityEngine` edits |
| T10 | Save repair | missing / `null` / string / out-of-range `census` → §1.1 defaults with class and heat clamped; a v1/v2/v3 old save keeps its seat and its `progressionStage` | `normalizeCensus` |
| T11 | No formula surgery | `stepImperialFinance` on two campaigns identical except `census` deep-equals; the documented revenue formula and the existing finance assertions still hold | leaving `stepImperialFinance` alone |
| T12 | Conservation | `dinarii + imperialTreasury + personalDebt` moves only by the §1.5 amounts; the tributum floor never makes the purse negative; an over-declaration's unpaid remainder appears in `personalDebt` | the payment branch |
| T13 | Emergence | `transferToPersonal(500)` raises the next assessment by 500; `transferToImperial(500)` lowers it by 500 | the assessment reading `dinarii`/`imperialTreasury` correctly |
| T14 | Determinism | two identical campaigns produce identical classes, tributums, fines and audits; `grep -n "Math.random" src/game/censusEngine.ts` → none | purity |

**Verify**

```bash
npm run lint
./node_modules/.bin/tsx --test src/game/censusEngine.test.ts
./node_modules/.bin/tsx --test src/game/saveSystem.test.ts src/game/polityEngine.test.ts src/game/financeEngine.test.ts
npm test
```

### 1.10 Deliberately not modelled (and why) — say this in the guides

1. **No new screen, theater, route or server endpoint.** The docket lives in Polity → Offices, which already exists at every stage that can reach cycle 5. Nothing in `server.ts` changes.
2. **No second economy.** No land register, no per-slave declaration, no census ledger, no new currency. One number (`declaredWealth`) moves between purse and fiscus; existing `personalDebt`, `imperialTreasury` and `dinarii` carry all of it.
3. **No new office — in particular no `censor`.** `DoctrinalOfficeId` ids are persisted (`types.ts:983`) and the 22-row matrix is parity-pinned. The census is the abolished censor's administrative remainder — cheaper and better satire.
4. **No new persisted union members:** no `DeedKind`, no `EndingId`, no `DoctrinalOfficeId`, no `PolityChronicleEntry.kind`. The audit uses `civic_life`; the *Culturae* entry uses the existing `Exemplum Infamiae`.
5. **No amendment right** (§0.1 ruling 3): deferred, not shipped. A paid eraser would remove the fraud's consequence.
6. **No Senate and no real *lectio senatus*:** `CampaignState` has no Senate; the *lectio* is modelled only as the review of the player's own offices.
7. **No equestrian grade, no conscription, no per-cycle wealth tax, no RNG audit.**
8. **No currency renaming:** new strings say **DA** (`Denarius Atlantis`); the *Dinarii* → *Denarii* policy stays with the docs owner.
9. **Nothing in `progressionGuide.ts`** and nothing in `stepImperialFinance` (§1.7).
10. **No Roman fine schedule.** The 200 DA cap and the 50 % rate are play-feel numbers; Rome's sanction was the *nota*, and the guides must not dress our arithmetic as Roman.
11. **The delayed audit, the doubling ladder and the class numbering inversion are ours.** The guides must say so (§5.2).

---

## 2. Contract B — *Damnatio Memoriae* (O6)

**Player-visible effect (one sentence):** as Archivist, Custos Umbrae or Imperator you may strike a rival's name out of the public Chronicle for 150 DA — their standing and the Opposition it feeds fall at once, the record that named them is replaced by a lacuna, and four cycles later (unless State Control ≥ 70) the Witness Chain surfaces the erasure: their standing returns, the act brands you, and the Chancery raises its suspicion.

**Cut line:** one new engine file, one new top-level save field, one section inside the existing Chronicle sub-tab, one confirmation through the existing Rite of Consequence. **No new screen, no new deed kind, no new union member, no `culturaeEngine`/`deedsEngine` edit.**

### 2.1 The act

Target = a **rival faction leader** (`rivalFactions[i]`), exactly as O6's "erase a rival — or a predecessor" scopes it. The player does not erase a whole faction; the Chancery strikes the *name* from the public record, and the faction's public standing collapses with it.

**Preconditions** (`damnatioEligibility(campaign, factionId)` → `{ eligible, reasons }`), evaluated in this order:

1. `!campaign || campaign.endingReached` → `'The reign is over; the archive has closed.'`
2. `DAMNATIO_OFFICES.includes(campaign.currentOfficeId)` where `DAMNATIO_OFFICES = ['archivist', 'custos_umbrae', 'imperator']` → else `'Only the Archivist, the Custos Umbrae or the Imperator may strike a name from the archive.'`
3. One strike per cycle: `(campaign.damnatio ?? []).some(r => r.cycle === campaign.cycle)` → `'The Chancery will not strike twice in one cycle.'`
4. Target exists, `!disenfranchised`, `influence > 0` → else `'No such name stands in the record.'`
5. `dinarii >= DAMNATIO_COST_DA` → else `'The archive demands 150 DA; your purse holds 47.'`

The office gate is **not** wired through `actionGating.ts`: a `GatedActionId` maps to exactly one office, and this act belongs to three. `activeAuthorityGrant` does **not** unlock it.

### 2.2 The cost and the effect

Constants in `src/game/damnatioEngine.ts`:

| Constant | Value |
| :--- | :--- |
| `DAMNATIO_COST_DA` | `150` |
| `DAMNATIO_INFLUENCE_DELTA` | `25` |
| `DAMNATIO_OPPOSITION_DELTA` | `6` |
| `DAMNATIO_ETHICAL` | `8` (subtracted from `ethicalScore`) |
| `DAMNATIO_SHADOW` | `3` (added to `alignment.shadow`) |
| `DAMNATIO_ETHICAL_DEBT` | `1` |
| `DAMNATIO_EXPOSURE_DELAY` | `4` cycles |
| `DAMNATIO_STATE_CONTROL_SHIELD` | `70` |
| `DAMNATIO_EXPOSURE_SUSPICION` | `12` |
| `DAMNATIO_EXPOSURE_DOMINANCE` | `4` |
| `DAMNATIO_MAX_RECORDS` | `12` |
| `DAMNATIO_OFFICES` | `['archivist', 'custos_umbrae', 'imperator']` |

On a successful strike (`applyDamnatio`):

```
dinarii          = dinarii - 150
imperialTreasury = clamp(imperialTreasury + 150, 0, 1_000_000)      // transfer, not a sink
ethicalScore     = clamp(ethicalScore - 8, -100, 100)
alignment        = { ...alignment, shadow: clamp(shadow + 3, 0, 100), ethicalDebt: clamp(ethicalDebt + 1, 0, 30) }
rivalFactions[i].influence     = clamp(influence - 25, 0, 100)
oppositionPower                = clamp(oppositionPower - 6, 0, 100)
damnatio         = [record, ...(damnatio ?? [])].slice(0, 12)
polityChronicle  = [lacunaEntry, ...erased survivors].slice(0, 24)
markusBriefing   = one sentence naming the struck name, the cost and the reckoning cycle
```

- **No deed is recorded at the strike.** The act is not public yet; `deeds` and `notoriety` are untouched until exposure. That is the temptation.
- **`erased survivors`** = the existing chronicle with up to **3** entries removed whose `speakers`, `headline` or `body` name the target (full `targetName`, or its last token when that token is ≥ 4 characters), newest first. If no entry names the target, the lacuna entry is still written and no entry is removed.
- **The lacuna entry** (`kind: 'civic_life'`, prepended): headline `Damnatio Memoriae: a name struck from the record`, body naming the lacuna and the clause `§5.3 · §14.2`, with `speakers: ['Markus Vellus']`. It is the visible erasure and the future evidence.
- `oppositionPower` is adjusted directly (no cross-engine import of `computeOppositionIndex`, which lives in `strategyEngine.ts` and importing it back would create a cycle). The next cycle's advance recomputes Opposition from the reduced influence anyway (`strategyEngine.ts:598`), so the direct −6 is the immediate, legible effect, not a second mechanism.

### 2.3 What is erased vs what the Witness Chain retains

`CampaignState.damnatio?: DamnatioRecord[]` (top-level, optional):

```ts
export interface DamnatioRecord {
  id: string;
  /** Rival faction struck. */
  targetFactionId: string;
  /** The name as it stood in the record before the strike. */
  targetName: string;
  targetTitle: string;
  /** Cycle the name was struck. */
  cycle: number;
  /** Deterministic witness seal — no crypto, no clock: 'witness:<cycle>:<factionId>:<ids>'. */
  witnessHash: string;
  /** Influence removed at the strike; restored on exposure. */
  influenceDelta: number;
  /** Cycle the chain surfaces the erasure; 0 = shielded (State Control >= 70 at the strike). */
  exposesOnCycle: number;
  /** True once surfaced. */
  exposed: boolean;
  /** Ids of the chronicle entries removed with the name (up to 3). */
  erasedEntryIds: string[];
}
```

| Erased from the public record | Retained by the Witness Chain |
| :--- | :--- |
| the rival's standing: `influence −25`, `oppositionPower −6` | `targetFactionId`, `targetName`, `targetTitle`, `cycle` |
| up to 3 `polityChronicle` entries that named them | their ids in `erasedEntryIds` |
| the public record of the act itself (no deed at strike time) | the act becomes a deed **only** on exposure (`zersetzung`) |
| — | `witnessHash` and `exposesOnCycle` — the scheduled reckoning is fixed at the strike and never rerolls |

### 2.4 Exposure / suspicion risk

`stepDamnatio` runs in the cycle tail (§1.9 placement) and, for every record with `!exposed && exposesOnCycle > 0 && campaign.cycle >= exposesOnCycle`:

```
record.exposed = true
rivalFactions[targetFactionId].influence = clamp(influence + record.influenceDelta, 0, 100)
oppositionPower = clamp(oppositionPower + DAMNATIO_OPPOSITION_DELTA, 0, 100)
imperialSuspicion = clamp(imperialSuspicion + DAMNATIO_EXPOSURE_SUSPICION, 0, 100)
dominance = clamp(dominance - DAMNATIO_EXPOSURE_DOMINANCE, 0, 100)
state = recordDeed(state, 'zersetzung', 'Struck a name from the archive; the Witness Chain surfaced the lacuna.')
markusBriefing = 'The Witness Chain surfaces a lacuna: <name>, struck in cycle <c> by your order. ...'
polityChronicle = [exposureEntry, ...polityChronicle].slice(0, 24)   // kind 'civic_life', `The Witness Chain Surfaces a Lacuna (§5.3)`
```

- **Deterministic.** No roll, no clock: `exposesOnCycle = stateControl >= 70 ? 0 : cycle + 4` is computed **at the strike** and stored.
- **Shielded strikes never surface:** `stateControl >= 70` at the moment of the strike sets `exposesOnCycle = 0`. The threat is legible in advance ("under total control the chain is silent"), which is the point of the mechanic.
- **The benefit is reversible; the sin is not.** Exposure restores the standing and the Opposition, and the brand (`zersetzung` → epithet *Zersetzer*, `deedsEngine.ts:22`) is permanent until an existing stigma-clearing path is used (`polityEngine.ts:2287`). No new deed kind.
- `stepDamnatio` returns the campaign unchanged when `!campaign || campaign.endingReached`, and is idempotent: an already-`exposed` record is never processed twice.
- Records are capped at `DAMNATIO_MAX_RECORDS = 12` (newest first); the cap only ever drops already-exposed records in normal play.

### 2.5 Engine API and files

**`src/game/damnatioEngine.ts` (new, pure, React-free)**

```ts
export interface DamnatioStrikeView {
  record: DamnatioRecord;
  status: 'sealed' | 'shielded' | 'exposed';
  /** Cycles until the chain surfaces it; 0 when shielded or exposed. */
  cyclesRemaining: number;
}
export function damnatioEligibility(
  campaign: CampaignState, factionId: string,
): { eligible: boolean; reasons: string[] };
export function damnatioTargets(campaign: CampaignState): Array<{
  factionId: string; factionName: string; leaderName: string; leaderTitle: string;
  influence: number; eligible: boolean; reasons: string[];
}>;
export function applyDamnatio(
  campaign: CampaignState, factionId: string,
): { state: CampaignState; ok: boolean; message: string };
export function stepDamnatio(campaign: CampaignState): CampaignState;
export function damnatioStrikes(campaign: CampaignState): DamnatioStrikeView[];
```

`applyDamnatio`'s success `message` names the target, the cost and the reckoning: `The name of High Commissioner Astrid Lindholm is struck from the record (150 DA). The Witness Chain will surface the lacuna in cycle 14 unless the state holds it silent.` On a shielded strike: `… the lacuna is sealed; under total control the chain will not speak.`

**`src/game/types.ts`** — `DamnatioRecord` + `damnatio?: DamnatioRecord[]` (top-level).
**`src/game/saveSystem.ts`** — `damnatio: (value) => normalizeDamnatio(value)` in the registry (`:372`); `normalizeDamnatio` beside `normalizeCensus`:

```ts
function normalizeDamnatio(value: unknown): DamnatioRecord[] {
  return objectArray<DamnatioRecord>(value)
    .filter((r) => typeof r.targetFactionId === 'string' && typeof r.targetName === 'string')
    .slice(0, DAMNATIO_MAX_RECORDS)
    .map((r) => ({
      id: typeof r.id === 'string' ? r.id : `damnatio_${finiteNumber(r.cycle, 0)}_${r.targetFactionId}`,
      targetFactionId: r.targetFactionId,
      targetName: r.targetName,
      targetTitle: typeof r.targetTitle === 'string' ? r.targetTitle : '',
      cycle: finiteNumber(r.cycle, 0),
      witnessHash: typeof r.witnessHash === 'string' ? r.witnessHash : '',
      influenceDelta: Math.max(0, finiteNumber(r.influenceDelta, 0)),
      exposesOnCycle: Math.max(0, finiteNumber(r.exposesOnCycle, 0)),
      exposed: booleanOr(r.exposed, false),
      erasedEntryIds: stringArray(r.erasedEntryIds).slice(0, 3),
    }));
}
```

**Never edited:** `deedsEngine.ts` (reused via `recordDeed`), `culturaeEngine.ts`, `actionGating.ts`, `polityEngine.ts`, `types.ts`'s existing unions, `server.ts`.

**Save compatibility:** absent/invalid → `[]` (defined, so `saveSystem.test.ts:395-398` holds). `SAVE_SCHEMA_VERSION` unchanged.

### 2.6 Tests (`src/game/damnatioEngine.test.ts`, plus one `saveSystem.test.ts` case)

| # | Test | Assertion | Fails without |
| :--: | :--- | :--- | :--- |
| D1 | Office gate | `currentOfficeId: 'archivist'` → eligible; `'civis'` → refused with the office sentence; `activeAuthorityGrant` does not unlock it | `damnatioEligibility` |
| D2 | One per cycle | a second strike in the same cycle is refused and mutates nothing; the next cycle allows one | the per-cycle rule |
| D3 | Cost and conservation | `dinarii −150`, `imperialTreasury +150`; a 100 DA purse refuses; the sum `dinarii + imperialTreasury` is unchanged | the cost branch |
| D4 | Strike effects | `influence −25`; `oppositionPower −6`; `ethicalScore −8`; `shadow +3`; `ethicalDebt +1` (clamped 30) | the effect block |
| D5 | Not public yet | `deeds.length` and `notoriety` are unchanged at the strike | the "no deed at strike" rule |
| D6 | The lacuna | one prepended `civic_life` lacuna; up to 3 entries naming the target removed newest-first; a target with no named entry removes none and still writes the lacuna | the erasure scan |
| D7 | Witness record | all §2.3 fields set; `witnessHash === 'witness:<cycle>:<factionId>:<ids>'`; `grep "Math.random\|Date.now" src/game/damnatioEngine.ts` → none | the record |
| D8 | Exposure | at `cycle + 4`: influence and Opposition restored; `+12` suspicion; `−4` dominance; exactly one `zersetzung` deed; `exposed = true`; one exposure chronicle entry | `stepDamnatio` |
| D9 | Shield | `stateControl: 70` at the strike → `exposesOnCycle: 0`; 20 cycles later it never surfaces and the influence stays down | the shield rule |
| D10 | Idempotence | running `stepDamnatio` twice on the same cycle applies one exposure only | the `exposed` guard |
| D11 | Save repair | missing / `null` / garbage `damnatio` → `[]`; 20 records → 12; negative/NaN numbers clamped; unknown fields ignored | `normalizeDamnatio` |
| D12 | Ending | `endingReached` set → `applyDamnatio` and `stepDamnatio` are no-ops; unknown / disenfranchised / zero-influence target refused | the guards |

**Verify**

```bash
npm run lint
./node_modules/.bin/tsx --test src/game/damnatioEngine.test.ts
./node_modules/.bin/tsx --test src/game/saveSystem.test.ts
npm test
```

### 2.7 UI placement (existing Chronicle sub-tab)

| Surface | File / anchor | What changes |
| :--- | :--- | :--- |
| Polity → **Chronicle**, section **"The Archive's Sanction"** | `PolityView.tsx:5062` block, above the entry list | Rendered when `damnatioTargets(campaign)` is non-empty **or** `campaign.damnatio` has records. Lists each rival leader with influence and a **strike** button; the button is disabled with the first `reasons[]` string when ineligible. Shows the cost (150 DA) and the exposure sentence in words ("the chain surfaces a strike four cycles later; under State Control ≥ 70 it stays silent"). |
| Same section, the ledger of strikes | same block | For each `DamnatioStrikeView`: target name, strike cycle, status (`sealed — surfaces in cycle 14`, `shielded`, `exposed — the chain remembers`). |
| Confirmation | existing `RiteOfConsequence` via `App.tsx` `ritePrompt` (`:311`, rendered `:3051`) | Title `Strike a name from the archive`; clause `§5.3 Witness Chain · §14.2 Exemplum Infamiae`; `lines = [res.message, ...diffConsequences(campaign, res.state)]`; confirm runs `applyDamnatio` once. Cancel/Esc mutates nothing. |

The erasure is legible **in the archive**: the lacuna entry appears in the Chronicle list and the struck rival's standing is visible in the same section. No other component is edited this sprint (the faction cards in `CouncilView`/`ImperiumWorld3DView` keep their names; that is the satire — the archive forgets, the world does not).

### 2.8 Hand-off to the docs

- `docs/lore-doctrine-and-culture.md` — the canon paragraph: what a *damnatio memoriae* was (Senate sanction, name chiselled off, acts annulled), that the Chancery performs its own, that §5.3's Witness Chain makes the erasure itself permanent, and that the four-cycle delay is a Chancery procedure, **not** Roman practice.
- `docs/gameplay-complete-guide.md` §II — the rules: offices, 150 DA, one per cycle, influence −25, opposition −6, exposure at +4 cycles (State Control ≥ 70 shields), exposure effects (+12 suspicion, −4 dominance, *Zersetzer* brand, standing restored).
- `docParityRegistry.ts` + `.test.ts` — the `damnatio-cost-and-exposure` row (§5.3).

---

## 3. Contract C — HTTP hardening (RT-4)

**Threat closed:** the paid LLM API is currently bound to `0.0.0.0` with no auth, no rate limit and no origin check (`server.ts:2512`; red-team `02:145-148`). Any LAN device can drain paid quota, force Architect/Swarm fan-outs, and mutate process-global `activeLlmConfig` via `POST /api/llm-config` (`server.ts:738-781`).

**Cut line:** one new pure module + one test, four additive edits in `server.ts` (limiter mount, loopback guard, bind, banner), operator docs. **No auth system, no session tokens, no CORS change, no LLM-call logging, no route contract changes.**

### 3.1 Bind: loopback by default, explicit env override

`server.ts` (near `:30`):

```ts
const PORT = Number(process.env.PORT || 3000);
const HOST = (process.env.HOST ?? '').trim() || '127.0.0.1';
```

`app.listen` (`:2512`) becomes:

```ts
app.listen(PORT, HOST, () => {
  console.log(`Lex Atlantis: Imperium server running on http://${HOST}:${PORT}`);
  if (!isLoopbackAddress(HOST)) {
    console.warn(
      `[security] HOST=${HOST} exposes /api/* to other machines; a per-IP rate limit and a loopback-only /api/llm-config are enforced.`,
    );
  }
});
```

- `HOST=0.0.0.0` (or a LAN address) is the documented opt-in for LAN play. No other env var overrides the bind.
- The dev server, `npm start`, and the E2E AppDriver are unaffected: the driver allocates a port on `127.0.0.1` and spawns `server.ts` with `PORT` only (`tests/e2e/app-driver.mjs:37-51,86-99`), so the new default is exactly what it already uses.
- Do **not** set `trust proxy` and do not read `X-Forwarded-For`. Consequence, documented: behind a reverse proxy or tunnel every request keys to the proxy's socket address and shares one bucket — degraded throughput, never a bypass.

### 3.2 Limiter: deterministic per-IP token bucket on `/api/*`

**New module `src/game/httpRateLimit.ts`** (SERVER-owned; pure TypeScript, **no express import**, no timers, no RNG):

```ts
export interface RateLimitConfig { capacity: number; refillPerSecond: number; }
export interface RateLimitDecision {
  allowed: boolean;
  limit: number;
  remaining: number;        // floor(tokens after the take)
  resetSeconds: number;     // seconds until one request would be admitted; 0 when a token is available
  retryAfterSeconds: number;// 0 when allowed; >= 1 when denied
}
export interface TokenBucket {
  take(key: string, cost?: number): RateLimitDecision;
  size(): number;           // live key count, for the prune test
}

export function createTokenBucket(config: RateLimitConfig, now: () => number = Date.now): TokenBucket;
export const GENERAL_LIMIT: RateLimitConfig = { capacity: 60, refillPerSecond: 1 };
export const LLM_LIMIT: RateLimitConfig = { capacity: 12, refillPerSecond: 0.2 };
export const RATE_LIMIT_IDLE_MS = 10 * 60 * 1000;   // key eviction after 10 idle minutes

export const LLM_ROUTES: ReadonlySet<string>;       // exact paths, see below
export function isLlmRoute(path: string): boolean;  // path only, no query string
export function isLoopbackAddress(address: string | null | undefined): boolean;
export function clientAddress(req: { ip?: string; socket?: { remoteAddress?: string } }): string;
```

**Algorithm** (must be implemented exactly; unit-testable with an injected clock):

- One bucket state per key: `{ tokens, lastRefillMs }`, created full (`tokens = capacity`).
- `take(key, cost = 1)`:
  1. `nowMs = now()`;
  2. `tokens = min(capacity, tokens + (nowMs - lastRefillMs) / 1000 * refillPerSecond)`; `lastRefillMs = nowMs`;
  3. if `tokens >= cost`: `tokens -= cost`, `allowed = true`, `remaining = floor(tokens)`, `resetSeconds = tokens >= 1 ? 0 : ceil((1 - tokens) / refillPerSecond)`, `retryAfterSeconds = 0`;
  4. else `allowed = false`, `remaining = 0`, `resetSeconds = retryAfterSeconds = max(1, ceil((cost - tokens) / refillPerSecond))`;
  5. housekeeping: when `nowMs - lastSweepMs >= 60_000` or the map exceeds 512 keys, delete keys whose `nowMs - lastRefillMs > RATE_LIMIT_IDLE_MS`.
- **Two tiers, one bucket each; every `/api/*` request is charged to exactly one:**
  - `LLM_LIMIT` (`capacity 12`, `0.2/s` ⇒ 12 per minute) for `LLM_ROUTES`;
  - `GENERAL_LIMIT` (`capacity 60`, `1/s` ⇒ 60 per minute) for every other `/api/*` path.
- `LLM_ROUTES` (exact, path-only strings): `/api/chat`, `/api/audience`, `/api/architect-propose`, `/api/swarm-deliberate`, `/api/vetting-candidates`, `/api/vetting-questions`, `/api/geopolitics-news`, `/api/geopolitics-news/auto`, `/api/expand-doctrine`, `/api/historical-search`, `/api/agent-collaborate`, `/api/explain-lore`, `/api/courtship-chat`, `/api/companion-chat`, `/api/family-chat`, `/api/companion-lore`, `/api/maps-agent`, `/api/torture-act`. (`/api/llm-config` and `/api/docs` are **not** LLM routes: neither spends a provider call.)
- **Key:** the peer socket address from `clientAddress(req)` = `req.socket?.remoteAddress ?? req.ip ?? 'unknown'`; the bucket key is the address alone (one tier per bucket instance).
- **Headers on every `/api` response**, added by the middleware: `RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset` (all decimal strings, no units).
- **429:** `Retry-After: <retryAfterSeconds>` and body

```json
{ "error": "Too many requests.", "retryAfterSeconds": 14 }
```

  (`status(429).json(...)`; `content-type: application/json`; no IP, no key, no stack.)
- Memory is bounded by the sweep; an unauthenticated flood cannot grow the map without bound.

**Mount, exactly one block in `server.ts`, inserted immediately after `const app = express()` (`:678`) and *before* `app.use(express.json({ limit: '1mb' }))` (`:679`)** so a throttled request never pays body parsing:

```ts
const generalBucket = createTokenBucket(GENERAL_LIMIT);
const llmBucket = createTokenBucket(LLM_LIMIT);
app.use('/api', (req, res, next) => {
  const ip = clientAddress(req);
  // NOTE: inside app.use('/api', …) Express strips the mount from req.url/req.path;
  // match LLM_ROUTES against the ORIGINAL path.
  const pathOnly = (req.originalUrl || req.url || '').split('?')[0];
  const bucket = isLlmRoute(pathOnly) ? llmBucket : generalBucket;
  const decision = bucket.take(ip);
  res.setHeader('RateLimit-Limit', String(decision.limit));
  res.setHeader('RateLimit-Remaining', String(decision.remaining));
  res.setHeader('RateLimit-Reset', String(decision.resetSeconds));
  if (!decision.allowed) {
    res.setHeader('Retry-After', String(decision.retryAfterSeconds));
    return res.status(429).json({
      error: 'Too many requests.',
      retryAfterSeconds: decision.retryAfterSeconds,
    });
  }
  return next();
});
```

The `req.originalUrl` detail is load-bearing: with `app.use('/api', fn)`, `req.path` inside the middleware is `/chat`, not `/api/chat`.

### 3.3 Loopback-only `POST /api/llm-config`

Add a guard beside the route and attach it to the existing handler (`server.ts:738`); the handler body is unchanged.

```ts
function requireLocalLlmConfig(req: Request, res: Response, next: NextFunction) {
  if (process.env.LLM_CONFIG_ALLOW_REMOTE === '1') return next();
  if (isLoopbackAddress(clientAddress(req))) return next();
  return res.status(403).json({
    error: 'The LLM registry may only be changed from the local machine.',
    code: 'LLM_CONFIG_LOOPBACK_ONLY',
  });
}

app.post('/api/llm-config', requireLocalLlmConfig, (req, res) => { /* unchanged */ });
```

- **403 body:** `{ "error": string, "code": "LLM_CONFIG_LOOPBACK_ONLY" }` — stable for a curl assertion; no key material, no address echoed.
- `isLoopbackAddress` accepts `127.0.0.1`, any `127.x.x.x`, `::1`, `::ffff:127.0.0.1`, with optional `[…]` brackets and `%zone`; rejects `''`, `undefined`, `10.x`, `192.168.x`, `::ffff:10.0.0.5`. It also accepts `localhost` (used only by the bind warning; a peer socket address is never a hostname).
- `GET /api/llm-config` stays open on every interface: it returns provider metadata and redacted health only, never keys (verified on the current tree).
- `LLM_CONFIG_ALLOW_REMOTE=1` is the documented escape hatch for a trusted LAN. It does not disable the rate limit.
- Order: the limiter mounts before the routes, so a flooding LAN peer is eventually answered `429` rather than `403`. Both are refusals; the 403 is the *authorization* answer for an admitted request, not a substitute for the throttle.

### 3.4 What must not break

| Surface | Why it is safe | Proof |
| :--- | :--- | :--- |
| `npm run dev` on the same machine | default bind is exactly the address a local browser uses | §6 G5 probe |
| E2E AppDriver | spawns on an allocated `127.0.0.1` port with `PORT` only; hits `/` and one `GET /api/llm-config` | `tests/e2e/run-e2e.mjs` tier 1 must pass, including `T1-F16-05` |
| The documented route contracts | the limiter is additive middleware; no handler, status code or body changes for admitted requests | `docs.test.ts:195-215` (pins server.ts literals) stays green |
| `POST /api/llm-config` locally | the browser is on loopback | manual probe + E2E boot |
| The JSON error handler | 413/400/500 shape untouched; a malformed body now hits the limiter first only when throttled | `docs.test.ts` + probe |
| In-flight aether work | no engine file is touched except the two new modules | `git status --porcelain` |

**Out of scope, deliberately:** per-call LLM spend logging (RT-4 item 3) — cross-cutting in `server.ts`, no testable acceptance, and it would touch every handler; session-token auth; CORS; TLS; `.env.example`.

### 3.5 Tests — `src/game/httpRateLimit.test.ts` (new)

| # | Test | Assertion |
| :--: | :--- | :--- |
| H1 | Capacity | 60 immediate takes on `GENERAL_LIMIT` allowed, the 61st denied with `retryAfterSeconds === 1`, `limit === 60` |
| H2 | Refill | after advancing the fake clock 1,000 ms exactly one new take is admitted |
| H3 | Ceiling | advancing an hour never yields more than `capacity` tokens |
| H4 | Key isolation | an exhausted IP does not throttle another IP |
| H5 | Prune | after `RATE_LIMIT_IDLE_MS + 1 ms` and one take, `size()` drops the idle key |
| H6 | Route tiers | `isLlmRoute('/api/swarm-deliberate')` true; `'/api/docs'`, `'/api/llm-config'`, `'/api/chat/extra'` false; `isLlmRoute` is fed a query-stripped path |
| H7 | Loopback | the accept/reject list of §3.3 |
| H8 | Decision math | `remaining` floors; `resetSeconds` 0 when a token is available; denied `retryAfterSeconds >= 1` |
| H9 | No timers / no RNG | `grep -n "setTimeout\|setInterval\|Math.random" src/game/httpRateLimit.ts` → none (asserted by reading the source in the test, like `docs.test.ts:195`) |

**Verify**

```bash
npm run lint
./node_modules/.bin/tsx --test src/game/httpRateLimit.test.ts
npm test
npm run build
node tests/e2e/run-e2e.mjs --tier=1 --swiftshader   # report honestly if Chrome is unavailable
# then §6 G5–G7 (bind, 403, 429 + headers)
```

**Save compatibility:** the hardening touches no persisted state. No `CampaignState` field, no normalizer, no schema version, no migration — nothing to repair.

### 3.6 Docs hand-off

- `README.md` — §"Install & Launch": the printed URL is `http://127.0.0.1:3000`; add the `HOST=0.0.0.0` opt-in paragraph (LAN play, the warning line, the loopback-only LLM registry, the rate limits).
- `docs/ai-architecture-multi-llm-and-testing.md` — §I (the `GET/POST /api/llm-config` sentence) and the §VI.5 wire-contract table: `POST /api/llm-config` gains `403 LLM_CONFIG_LOOPBACK_ONLY`; every route gains `429`; add the two limit rows and the header names.
- `DOCUMENTATION.md` — the README row and the AI-architecture row descriptions.
- Parity row `http-admission-limits` (§5.3) so 60/12 cannot drift from the docs.

---

## 4. Contract D — UI obligations (no engine edits)

**Owner files:** `src/components/**`, `src/App.tsx` only. The UI **must not** derive a formula, threshold or class; every number it renders comes from an engine call.

### 4.1 Census UI

- New props on `PolityView` (`PolityViewProps`, `PolityView.tsx:112`): `onDeclareCensus: (choice: CensusChoiceId) => { ok: boolean; message: string }`.
- Import `censusDocket`, `censusTierWord` (and `censusDue`/`censusClassLabel` only if the panel needs them) from `../game/censusEngine` (imports are not edits).
- The panel renders from `censusDocket(campaign)`; it never computes `declared`, `class` or `tributum`.
- Three declaration buttons (real `<button type="button">`, visible text, `aria-describedby` pointing at the audit sentence) → each opens the rite via App:

```
App.tsx onDeclareCensus: (choice) => {
  const docket = censusDocket(campaign);
  const option = docket.options.find(o => o.choice === choice);
  if (!option) return { ok: false, message: 'The lustrum is not open.' };
  setRitePrompt({
    title: 'The Lustrum — the professio',
    clause: 'Lex Atlantis · Census · §2.1',
    lines: [
      `The Chancery reads ${docket.assessedWealth} DA.`,
      `You declare ${option.declaredWealth} DA — ${censusClassLabel(option.censusClass).latin} (${censusClassLabel(option.censusClass).gloss}).`,
      `Tributum: ${option.tributum} DA.`,
      option.personalDebt > 0 ? `${option.personalDebt} DA of that bill goes to your personal debt.` : '',
      `The censor's standing after this filing: ${censusTierWord(option.heatAfter)}.`,
    ].filter(Boolean),
    confirmLabel: 'Swear the declaration',
    execute: () => setCampaign(prev => applyCensusDeclaration(prev, choice).state),
  });
  return { ok: true, message: 'The rite is prepared — seal it in the ledger.' };
}
```

- After a declaration the panel disappears (the docket is closed) and the standing line remains. A refusal from the engine is shown as a toast, never a silent no-op.
- No global shortcut is added or changed; `P`/`Esc` behaviour is unchanged; the rite already traps focus (`RiteOfConsequence.tsx:188-203`).

### 4.2 *Damnatio* UI

- New prop: `onApplyDamnatio: (factionId: string) => { ok: boolean; message: string }` on `PolityView`.
- Section in the Chronicle block (`PolityView.tsx:5062`) rendered from `damnatioTargets(campaign)` and `damnatioStrikes(campaign)`.
- App handler mirrors the existing destructive pattern (`App.tsx:1741-1763`): call `applyDamnatio(campaign, id)` **as the preview**; if `!ok` show the message and return; otherwise open the rite with `lines = [preview.message, ...diffConsequences(campaign, preview.state)]`; the confirm calls `applyDamnatio` on `prev` once.
- Disabled buttons carry the first `reasons[]` string as visible text (not only `title`). Real labels, `aria-label` on each strike button naming the target.
- No new modal, no new route, no new theater.

### 4.3 Shared UI rules

- Never render `heat`, `heatAfter`, `censusClass` (the integer), or `witnessHash`.
- Never duplicate a constant: if a number is not in the engine payload, the UI does not show it.
- Keep every existing `data-testid`, button label and form id stable (E2E asserts copy in places; if E2E asserts old copy, report it — do not edit `tests/e2e`).
- `npm run lint`, `npm test`, `npm run build` green.

---

## 5. Contract E — Docs obligations

**Owner files:** `docs/*.md`, `DOCUMENTATION.md`, `README.md`, `src/game/docParityRegistry.ts`, `src/game/docParityRegistry.test.ts`, `src/game/docs.test.ts`. Never edit `docs/reviews/**` or peer reports.

### 5.1 Which guide owns what (one owner per mechanic)

| Mechanic | Owner doc | Contents |
| :--- | :--- | :--- |
| Census cadence, classes, declarations, audit, office gates | `docs/gameplay-complete-guide.md` §II (after "The 22-Office Dossier Matrix") | the five-cycle lustrum, first at cycle 5; the docket in Polity → Offices; the three declarations with their worked numbers; the class ladder in Latin ordinals; the office class gates; the audit at heat 50 one cycle later (fine ≤ 200, +8 suspicion, one class struck, seat vacated, unlocks kept); diligence note that this is not a new screen |
| Census money | `docs/finance-engine.md` §I.2 (new sub-block "The Lustrum — *tributum* on the declaration") | 5 % of the declared valuation, uncapped; 15 DA *capitis* poll at class 0; floor at zero; over-declaration → `personalDebt`; the explicit sentence that this is **not** the §A.7 semantic tax |
| Census canon | `docs/lore-doctrine-and-culture.md` (*Cursus Honorum* section, after `:56-66`) | the censorship was abolished and the census was not; *Censura Perpetua* flagged as Chancery coinage under the Declared-Coinage Doctrine; the one-cycle audit is a Chancery procedure, **not** Roman; Rome marked a false declarant in person and at once |
| *Damnatio* canon | `docs/lore-doctrine-and-culture.md` (same section) | the Senate sanction; the Chancery's lacuna; §5.3's chain makes the erasure permanent; the four-cycle delay is ours |
| *Damnatio* rules | `docs/gameplay-complete-guide.md` §II | offices, 150 DA, one per cycle, influence/opposition effect, exposure at +4 cycles (State Control ≥ 70 shields), exposure effects and brand |
| HTTP admission | `README.md`, `docs/ai-architecture-multi-llm-and-testing.md` §I + §VI.5 | bind default and `HOST`, the two limits, headers, 429/403 shapes, loopback-only registry |

### 5.2 Doc content rules

- **Latin ordinals only** for classes; never the stored integer; never the Roman class figures (asses/sesterces).
- **A *lustrum* is the closing rite and the five-year period, not the assessment.** Never write "the lustrum assessed the household".
- **Slaves are property, not assessed persons.** Never narrate a slave declaring.
- **The household, not the state:** `imperialTreasury` is excluded, deliberately.
- **The audit, the doubling ladder, the amendment-free docket and the class numbering are ours** — label them.
- **Markus voice, one H1, no repeated satire disclaimers** (`docs.test.ts:46-64,112-141`); do not reflow the pinned tables; add rows instead.

### 5.3 Parity rows (append to `DOC_PARITY_REGISTRY`, with an `ENGINE_CHECKS` entry for each)

| id | doc | required literals/patterns | engine check |
| :--- | :--- | :--- | :--- |
| `census-tributum-and-classes` | `docs/finance-engine.md` | `` `5%` of the declared valuation ``, `` `15 DA` *capitis* poll ``, `` `400 / 1,000 / 2,000 / 4,000 / 8,000 DA` `` | `assert.equal(CENSUS_TRIBUTUM_RATE, 0.05)`, `censusTributum(100, 0) === 15`, `censusTributum(8000, 5) === 400`, `censusTributum(10000, 5) === 500` (uncapped), thresholds array equal |
| `census-office-class-gates` | `docs/gameplay-complete-guide.md` | `fourth-class valuation`, `third-class valuation`, `second-class valuation`, `one cycle later` | `CENSUS_OFFICE_MIN_CLASS` deep-equals `{4:2,5:2,6:3,7:4}`, `CENSUS_INTERVAL_CYCLES === 5`, `CENSUS_AUDIT_THRESHOLD === 50`, `CENSUS_FINE_CAP === 200` |
| `damnatio-cost-and-exposure` | `docs/gameplay-complete-guide.md` | `` `150 DA` ``, `` `25` ``, `` `4` cycles ``, `` `70` State Control `` | `DAMNATIO_COST_DA === 150`, `DAMNATIO_INFLUENCE_DELTA === 25`, `DAMNATIO_EXPOSURE_DELAY === 4`, `DAMNATIO_STATE_CONTROL_SHIELD === 70` |
| `http-admission-limits` | `docs/ai-architecture-multi-llm-and-testing.md` | `` `60` requests per minute ``, `` `12` requests per minute ``, `RateLimit-Remaining`, `LLM_CONFIG_LOOPBACK_ONLY` | `GENERAL_LIMIT.capacity === 60`, `LLM_LIMIT.capacity === 12`, `LLM_ROUTES.has('/api/swarm-deliberate')` |

`docParityRegistry.test.ts` requires an `ENGINE_CHECKS` entry for **every** registry id (it asserts the check exists), so a row without a check fails the suite — add both.

### 5.4 `DOCUMENTATION.md`

Update four directory rows (no new guide, no new directory entry):

- `docs/gameplay-complete-guide.md` row — add "the Census Lustrum (classes, declarations, audit)" and "*Damnatio Memoriae*".
- `docs/finance-engine.md` row — add "the Lustrum *tributum*".
- `docs/lore-doctrine-and-culture.md` row — add "the abolished censorship, the Chancery's lacuna".
- `README.md` row — add "loopback bind, rate limits, loopback-only LLM registry".

`docs.test.ts` asserts every `docs/*.md` appears in the master directory and every referenced path exists; no new file is added, so those tests only need the rows kept truthful.

**Verify:** `./node_modules/.bin/tsx --test src/game/docs.test.ts src/game/docParityRegistry.test.ts`, `npm test`.

---

## 6. Contract F — Verification gates and probes

The verifier runs every gate from a clean shell in the repo root and reports failures with the exact command and output. A gate that cannot run in this environment (no Chrome, no LAN interface) is reported as **not run** with the reason — never as passed.

| # | Gate | Command | Pass criterion |
| :--: | :--- | :--- | :--- |
| G1 | Typecheck | `npm run lint` | exit 0, no diagnostics |
| G2 | Unit suite | `npm test` | the 911-test baseline still passes **plus** every new test, 0 fail |
| G3 | Production build | `npm run build` | exit 0; `dist/index.html` written |
| G4 | Targeted suites | `./node_modules/.bin/tsx --test src/game/censusEngine.test.ts src/game/damnatioEngine.test.ts src/game/httpRateLimit.test.ts src/game/saveSystem.test.ts src/game/polityEngine.test.ts src/game/financeEngine.test.ts src/game/docs.test.ts src/game/docParityRegistry.test.ts` | all pass |
| G5 | Bind (loopback) | `PORT=3011 npm run dev` in a background job (kill it after the probe), then `lsof -nP -iTCP:3011 -sTCP:LISTEN` | the LISTEN address is `127.0.0.1:3011`; `curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:3011/api/llm-config` → `200` |
| G6 | Bind override + 403 | `HOST=0.0.0.0 PORT=3012 npm run dev` in a background job (kill it after the probe), then `LAN=$(ipconfig getifaddr en0)`; `curl -s -o /dev/null -w '%{http_code}\n' -X POST -H 'content-type: application/json' -d '{}' --interface "$LAN" "http://$LAN:3012/api/llm-config"` | LISTEN shows `*:3012`; the LAN POST → `403`; the same POST on `http://127.0.0.1:3012` → `200`/`503` (never 403); the 403 body contains `LLM_CONFIG_LOOPBACK_ONLY`. If the machine has no non-loopback interface, record **not run** and rely on H7 |
| G7 | 429 + headers | on the G5 server: `for i in $(seq 1 70); do curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:3011/api/llm-config; done \| sort \| uniq -c` and `curl -s -D - -o /dev/null http://127.0.0.1:3011/api/llm-config \| grep -i 'ratelimit\|retry-after'` | at least one `429`; the 429 response carries `Retry-After`; every response carries `RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset` |
| G8 | E2E | `node tests/e2e/run-e2e.mjs --tier=1 --swiftshader` | tier 1 passes including `T1-F16-05`; if Chrome is unavailable, **not run** with the reason |
| G9 | Scope audit | `git status --porcelain`; `git log -1 --oneline` | only the contract's in-scope files plus pre-existing `.agent-teams/` state are dirty; `git log -1` still `d6a205c`; no commits, no stashes, no scratch files |

Also assert the negative: `grep -rn "Gemini\|OpenAI" src/components/PolityView.tsx src/components/CouncilView.tsx` must not grow a new vendor name (existing Settings-panel exceptions stay), and `grep -n "Math.random" src/game/censusEngine.ts src/game/damnatioEngine.ts src/game/httpRateLimit.ts` → none.

---

## 7. Ownership map and sequencing

| Role | Files (exclusive write scope) | May read |
| :--- | :--- | :--- |
| **SYSTEMS** | `src/game/**` **except** `docParityRegistry.ts`, `docParityRegistry.test.ts`, `docs.test.ts`, `httpRateLimit.ts`, `httpRateLimit.test.ts` — concretely: `types.ts`, `saveSystem.ts`, `saveSystem.test.ts`, `censusEngine.ts` + test, `damnatioEngine.ts` + test, `financeEngine.ts` + test, `polityEngine.ts` + test, `strategyEngine.ts` | everything |
| **SERVER** | `server.ts`, `src/game/httpRateLimit.ts`, `src/game/httpRateLimit.test.ts` | `src/game/**` (read-only) |
| **UI** | `src/components/**`, `src/App.tsx` | engines (import only) |
| **DOCS** | `docs/*.md`, `DOCUMENTATION.md`, `README.md`, `src/game/docParityRegistry.ts`, `src/game/docParityRegistry.test.ts`, `src/game/docs.test.ts` | everything |

`tests/e2e/**`, `index.html`, `vite.config.ts`, `.env.example`, `package.json` are **out of scope for every role** (§8). `README.md` joins DOCS because the bind/limit change is operator-facing and README is the startup authority; it is the only file outside the four directories that any role may write.

**Sequencing (one SYSTEMS owner for the whole sprint; no two writers in `types.ts` / `saveSystem.ts` / `strategyEngine.ts`):**

1. SYSTEMS-A: census (types → normalizer → financeEngine → censusEngine + tests → polityEngine gate → strategyEngine tail).
2. SYSTEMS-B: *damnatio* — `damnatioEngine.ts` + test, and the literal `stepDamnatio(...)` added to the same tail expression as step 1's. Its `types.ts` interface, its one normalizer row and its one `saveSystem.test.ts` case are added by whoever owns the shared files (step 1's owner), or serialized behind it.
3. SERVER: may run in parallel with SYSTEMS (disjoint files).
4. UI: after both SYSTEMS halves land (it imports the new engine APIs).
5. DOCS: after SYSTEMS + SERVER (it pins their constants).
6. Verification, then integration, then the four reviews.

If the captain splits the two SYSTEMS halves across two members, the shared-file edits (`types.ts`, `saveSystem.ts`, the `strategyEngine.ts` tail) are made **once** by the census owner and the *damnatio* owner only appends its engine file and its own normalizer row; a second writer in those three files is a scope violation.

---

## 8. Out of scope and non-goals (explicit)

### 8.1 Cut from this sprint, with reasons

| Candidate | Why cut |
| :--- | :--- |
| A census **screen**, theater or sub-tab | New screen; the Offices panel already exists at every stage that can reach cycle 5. |
| A `censor` office or any `DoctrinalOfficeId` addition | Persisted union + parity-pinned 22-row matrix; the abolished censor's administrative remainder is cheaper and better satire. |
| An amendment right (`CENSUS_AMEND_FEE`, `amendCensusDeclaration`) | Captain ruling 3; recorded as a post-playtest idea. |
| A Senate / *lectio senatus* chamber | `CampaignState` has no Senate; O-series work of its own. |
| Equestrian grade, conscription, land register, per-cycle wealth tax | Second economy / progression ladder; cognitive-load risk. |
| RNG audit, hidden discovery rolls | Determinism story is deferred (04-F5); the census audit must not smuggle it in. |
| *Damnatio* of a faction card / leader name in `CouncilView` or `ImperiumWorld3DView` | Second UI surface; the Chronicle is the archive and carries the erasure. |
| New `DeedKind` for the strike | Persisted union; `zersetzung` already means "undermined a person". |
| `culturaeEngine` / `deedsEngine` edits | Both are reused as-is. |
| Session-token auth, CORS, TLS, per-call LLM logging, `.env.example` | Cross-cutting server work with no testable acceptance this sprint; RT-4 defers them. |
| `index.html`, `vite.config.ts`, `package.json`, `tests/e2e/**` | Not owned; E2E changes are a separate decision (report an E2E string dependency instead of editing it). |
| `progressionGuide.ts` and `stepImperialFinance` | Editing either would regress a derived stage or change the documented revenue formula (§1.7). |

### 8.2 Non-goals repeated (binding)

No new npm dependencies · no commits/resets/stashes · no save-breaking change and no `SAVE_SCHEMA_VERSION` bump · no new screen or subsystem · satire preserved · legibility before consequence · one judge, one ledger (nothing here adds a second judgement system).

### 8.3 Deferred, recorded

- Paid amendment of a *professio* (post-playtest, only if the docket proves to cause misclicks that the Rite does not catch).
- Census cadence in the objectives panel / `getGuidedNextStep` (pinned by the demo walkthrough tests).
- *Damnatio* of a **predecessor** (dead sovereign) — needs a canon decision on which predecessor is named; the rival path ships first.
- Rate-limit tuning (`60 / 12`) once real play is measured; a change must move the constants and the parity row together. If a scripted demo walkthrough ever trips the `12/min` LLM bucket, raise `LLM_LIMIT.capacity` (and the parity row) — never special-case the demo or exempt a route.

---

## 9. Definition of done

### Contract A (census)
- [ ] `census` field + `normalizeCensus` land; `npm run lint` forces the registry row and passes.
- [ ] `censusEngine.ts` exports exactly the API in §1.9; the cost maths lives in `financeEngine.censusTributum`; no cap constant exists.
- [ ] `polityEngine` gate in **both** places; `lastCensusCycle === 0` grandfathers every fixture (T9).
- [ ] The audit vacates a seat without touching `unlockedOfficeIds`/`progressionStage` (T8, including a save round-trip).
- [ ] Strategy tail: `syncApotheosisStage(stepCensus(stepDamnatio(stepMarkusLedger(cycled))))`.
- [ ] T1–T14 pass; the whole suite is green; the three guides (gameplay, finance, lore) and both parity rows are written; `DOCUMENTATION.md` rows updated.
- [ ] The panel renders only from `censusDocket`, shows the bill before the choice, confirms through the Rite, and never prints heat or the class integer.

### Contract B (*damnatio*)
- [ ] `DamnatioRecord` + `normalizeDamnatio` land; absent → `[]`.
- [ ] Offices, one-per-cycle, cost and conservation, influence/opposition, no deed at strike, lacuna + up to 3 erased entries, witness record, exposure at +4 (shield at 70), idempotence, ending guard: D1–D12 pass.
- [ ] The Chronicle section renders from `damnatioTargets`/`damnatioStrikes`; the strike is confirmed through the existing Rite; disabled reasons are visible text.
- [ ] Canon paragraph, rules paragraph and the parity row are written.

### Contract C (hardening)
- [ ] `HOST` defaults to `127.0.0.1`; `HOST=0.0.0.0` opts in and warns; the banner prints the real bind.
- [ ] `httpRateLimit.ts` is pure, deterministic, dependency-free; H1–H9 pass.
- [ ] The limiter mounts before `express.json`, matches on `originalUrl`, sets the three headers, returns the documented 429 body.
- [ ] `POST /api/llm-config` is loopback-only with the documented 403 body and the `LLM_CONFIG_ALLOW_REMOTE=1` escape hatch; `GET` unchanged.
- [ ] G5–G8 pass (or are honestly reported as not run); the E2E tier-1 suite still passes.
- [ ] README, the AI-architecture doc and the limits parity row are written.

### Sprint
- [ ] G1–G9 pass; no dependency, commit or schema change; no out-of-scope file dirty.
- [ ] Every accepted mechanic has a doc hand-off and at least one test that fails without it (the tables in §1.9, §2.6, §3.5 name them).

---

*Design contract only. No product code was written by this task; the only file created is this report. If an anchor disagrees with the code at implementation time, the code wins and the implementer records the correction in the item log — never silently re-scopes.*
