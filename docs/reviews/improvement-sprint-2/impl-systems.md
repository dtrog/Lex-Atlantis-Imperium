# Impl log — SYSTEMS: the Census and *Damnatio Memoriae* (t3)

> **Task:** t3 (implementation) · **Owner:** systems-engineer · **Date:** 2026-12-13
> **Contract:** `docs/reviews/improvement-sprint-2/00-sprint-contracts.md` §1–§2, §5.3; design input `01-census-spec.md`.
> **Tree:** `git log -1` still `d6a205c`. Baseline before this task: `npm run lint` exit 0, `npm test` **911/911**.
> **After this task:** `npm run lint` exit 0, `npm test` **944/944 pass, 0 fail** (+33 tests).
> **Scope respected:** only `src/game/**` and this log. `server.ts`, `src/game/httpRateLimit*`, `docParityRegistry*`, `docs.test.ts`, `src/components/**`, `src/App.tsx`, `docs/**` (except this log), `DOCUMENTATION.md`, `tests/e2e/**` untouched. Nothing committed, reset or stashed; the pre-existing uncommitted team state and `docs/reviews/improvement-sprint-2/` are preserved.

---

## 0. Item status at a glance

| # | Contract item | Status |
| :-- | :--- | :--- |
| A1 | `CensusRecord` + optional top-level `census` | implemented |
| A2 | `normalizeCensus` in the exhaustive registry, default + repair | implemented |
| A3 | Five-cycle lustrum, first at cycle 5, silent honest close | implemented |
| A4 | Deterministic assessment (purse + slaves + beasts + plants + routes − debt) | implemented |
| A5 | Doubling class ladder + Latin labels | implemented |
| A6 | Three declarations, uncapped 5 % tributum, 15 DA *capitis*, heat | implemented |
| A7 | Delayed deterministic audit (fine ≤ 200, +8 suspicion, class −1, seat vacated, unlocks frozen) | implemented |
| A8 | Rank office gates + mandatory `lastCensusCycle === 0` grandfather, both polity call sites | implemented |
| A9 | Cycle tail `syncApotheosisStage(stepCensus(stepDamnatio(stepMarkusLedger(cycled))))` | implemented |
| A10 | T1–T14 test coverage | implemented (`censusEngine.test.ts` 15 tests, +1 polity ×2, +1 save, +2 finance) |
| B1 | `DamnatioRecord` + optional top-level `damnatio` | implemented |
| B2 | `normalizeDamnatio` (absent → `[]`, cap 12, clamp) | implemented |
| B3 | Eligibility (ending, 3 offices, one/cycle, target, 150 DA) | implemented |
| B4 | Strike effects (influence −25, opposition −6, ethics −8, shadow +3, ethical debt +1) | implemented |
| B5 | No deed at the strike | implemented |
| B6 | Lacuna + erase up to 3 naming entries newest-first; Witness Chain record | implemented |
| B7 | Deterministic exposure at cycle + 4, State Control ≥ 70 shield, +12 suspicion, −4 dominance, `zersetzung` brand | implemented |
| B8 | Idempotent `stepDamnatio`, ending guards | implemented |
| B9 | D1–D12 test coverage | implemented (`damnatioEngine.test.ts` 13 tests + save-repair test) |
| – | No new screen / office / currency / union member / schema bump | honoured |
| – | No amendment right, no predecessor *damnatio*, no objectives-panel cadence | deferred by contract (§8.3; see §5) |

---

## 1. Census — item → behaviour → files → tests

### 1.1 State and save compatibility (A1, A2)

- **Files:** `src/game/types.ts` (`CensusRecord`, `CampaignState.census?: CensusRecord`), `src/game/saveSystem.ts` (imports `CensusRecord`, registry row `census: (value) => normalizeCensus(value)`, function `normalizeCensus`).
- **Behaviour:** one top-level optional record `{ lastCensusCycle, censusClass, peakClass, declaredWealth, assessedWealth, heat }`. Absent/null/string/garbage normalizes to the "never censused" default `{0,0,0,0,0,0}`; class and heat clamp 0–5 / 0–100; `peakClass` falls back to the repaired class; declared/assessed floor at 0. `SAVE_SCHEMA_VERSION` untouched; `MIGRATIONS` untouched; no persisted id renamed. `createInitialCampaign` still does **not** seed it.
- **Tests:** `saveSystem.test.ts` → `"census and damnatio are top-level optional fields repaired by the normalizer (T10/D11)"`; the pre-existing exhaustive test `"malformed nested collections…"` still asserts every normalized key is defined.
- **Verify:** `./node_modules/.bin/tsx --test src/game/saveSystem.test.ts`.

### 1.2 Cadence and lifecycle (A3)

- **File:** `src/game/censusEngine.ts` — `CENSUS_INTERVAL_CYCLES = 5`, `nextCensusCycle`, `censusDue`, `stepCensus`.
- **Behaviour:** `nextCensusCycle = (census?.lastCensusCycle ?? 0) + 5` (0 → 5). `censusDue = vetting.completed && cycle >= next`. A declaration stamps `lastCensusCycle = campaign.cycle`. `stepCensus` (which runs after the cycle increment) audits first, then, when `cycle > nextCensusCycle`, closes the ignored docket honestly and stamps the **scheduled** cycle (5, 10, 15 …), so the rhythm survives. `stepCensus` returns the campaign unchanged for `!campaign`, `endingReached`, or incomplete vetting. No clock reads, no RNG, no `try/catch`.
- **Tests:** `censusEngine.test.ts` T1 (`"T1 cadence…"`), plus the ending guard in `"an unopened or ending lustrum cannot be declared in"`.

### 1.3 Assessment (A4)

- **File:** `src/game/censusEngine.ts` — `assessCensusWealth`.
- **Behaviour:** `max(0, dinarii + Σ slaveValue(slave) + pets×200 + powerPlants×300 + activeTradeRoutes×200 − personalDebt)`. Reuses `slaveEconomyEngine.slaveValue`; active routes only (`active !== false`); `imperialTreasury` and `dominance` excluded; every term finite-guarded; a negative net worth reads as 0. Worked example fixture assesses **2,964 DA**.
- **Tests:** T2; T13 (embezzle/invest movement).

### 1.4 Classes (A5)

- **File:** `src/game/censusEngine.ts` — `CENSUS_CLASS_THRESHOLDS = [400, 1000, 2000, 4000, 8000]`, `censusClassFor`, `censusClassLabel`, `censusTierWord`.
- **Behaviour:** class = number of thresholds ≤ the declared sum. Labels: `capite census` / `classis quinta` / `classis quarta` / `classis tertia` / `classis secunda` / `classis prima` with glosses. The stored integer is never part of a player-facing string the engine writes (the docket exposes it only as a field the UI must not render). Tier word: `<25 quiet`, `<50 noted`, `<75 watched`, `>=75 marked`.
- **Tests:** `"the class ladder renders as Latin ordinals…"`, T6.

### 1.5 Declarations, tributum, heat, dignity (A6)

- **Files:** `src/game/financeEngine.ts` (`CENSUS_TRIBUTUM_RATE = 0.05`, `CENSUS_CAPITIS = 15`, `censusTributum`), `src/game/censusEngine.ts` (`CENSUS_LOW_FACTOR 0.6`, `CENSUS_HIGH_FACTOR 1.5`, `CENSUS_HEAT_DECAY 10`, `CENSUS_UNDER_TOLERANCE 0.1`, caps 60/40, `CENSUS_DIGNITY_DOMINANCE 2`, `declarationMath`, `closeCensus`).
- **Behaviour:**
  - declared = assessed (`honest`) / `round(0.6 × assessed)` (`low`) / `round(1.5 × assessed)` (`high`); class from the **declared** value.
  - tributum = `15` at class 0, else `round(0.05 × declared)` — **uncapped**.
  - `paid = min(max(0,dinarii), tributum)`; `dinarii -= paid`; `imperialTreasury = clamp(+paid, 0, 1e6)`; only `high` adds the unpaid remainder to `personalDebt`.
  - heat: `base = max(0, heat − 10)`; `lowHeat = min(60, round(100×(assessed−declared)/assessed))` when declared < 90 % of assessed; `highHeat = min(40, round(50×(declared−assessed)/declared))` when declared > 110 % of assessed; sum clamped 0–100.
  - `peakClass = max(old, cls)`; `dominance += 2` once per **new** peak, never subtracted on a fall.
  - close writes one `polityChronicle` row (`civic_life`, id `chron_census_<cycle>_<class>`) and a `markusBriefing` line; it returns a toast message naming the declared sum, the Latin class, the tributum and the tier word.
  - Refusals: `!vetting.completed || !censusDue` → state unchanged, `'The lustrum is not open. The Chancery takes the census every fifth cycle.'`.
- **Worked example verified by tests:** assessed 2,964 → honest 148 / class 3 / heat 0; low 1,778 / 89 / class 2 / heat 40; high 4,446 / 222 / class 4 / heat 17; class 0: 300 → 180 still class 0 → 15; 450 → class 1 → 23; `censusTributum(10_000, 5) = 500`.
- **Tests:** T3, T4, T5, T6, T12; `financeEngine.test.ts` `"T6/T11 censusTributum…"`.

### 1.6 The audit (A7)

- **File:** `src/game/censusEngine.ts` — `applyAudit`, inside `stepCensus`.
- **Behaviour (deterministic, no dice):** when `heat >= 50` **and** `cycle > lastCensusCycle` (strict — never in the declaration cycle, never twice because heat is zeroed):
  1. `fine = clamp(round(0.5 × |assessed − declared|), 0, 200)`, `dinarii = max(0, dinarii − fine)`;
  2. `imperialSuspicion = clamp(+8, 0, 100)` written **directly** (no `accrueImperialSuspicion`, so the briefing survives);
  3. `censusClass = max(0, class − 1)`; `peakClass` untouched; `heat = 0`;
  4. if `CENSUS_OFFICE_MIN_CLASS[rank(currentOfficeId)]` is now above the struck class → `currentOfficeId = 'civis'`. `unlockedOfficeIds`, `progressionStage`, `officeApplications`, `activeAuthorityGrant` are never written;
  5. `markusBriefing` names the nota, the fine, the class struck and the vacated seat;
  6. one `polityChronicle` row, `kind: 'civic_life'`, headline `Audit of the Lustrum: <name> struck`;
  7. one `appendCulturaeEvent` entry in the existing `Exemplum Infamiae` category (`Censura Perpetua · Nota Censoria`).
- **Tests:** T7 (heat 40 → 70, no audit in the declaration cycle, audit at cycle+1, fine 200, +8, class 2→1, heat 0, exactly one audit), T8 (rank-6 `custos_umbrae` → `civis`, unlocks byte-identical, `deriveProgressionStage` identical before/after **and after a save round-trip**), T14 (determinism), plus `"an unopened…"` ending guard.

### 1.7 Office class gate (A8)

- **Files:** `src/game/censusEngine.ts` (`CENSUS_OFFICE_MIN_CLASS = {4:2,5:2,6:3,7:4}`, `censusOfficeShortfall`), `src/game/polityEngine.ts` (two wires: appended reason in `checkOfficeEligibility` beside the filing-fee check; refusal in the re-assumption branch of `applyForDoctrinalOffice` **before** `OFFICE_SWITCH_FEE`).
- **Behaviour:** `null` when `lastCensusCycle === 0` (grandfather), rank 0–3, or class ≥ minimum. Otherwise one sentence built from the labels, e.g. `The Chancery requires a fourth-class valuation (your last declaration stood at fifth class) — declare at the next lustrum.` Rank 6 requires third class, rank 7 second class.
- **Tests:** `polityEngine.test.ts` `"T9 census office gate…"`, `"T9 a seat vacated by the audit cannot be re-assumed…"` (refusal costs no fee; class 3 re-assumes for the ordinary 50 DA).
- **Not touched:** `DOCTRINAL_OFFICES` (22-row parity pin), `progressionGuide.ts`, `stepImperialFinance`, `actionGating.ts`, `culturaeEngine.ts`, `slaveEconomyEngine.ts`.

### 1.8 Cycle tail (A9)

- **File:** `src/game/strategyEngine.ts`.
- **Behaviour:** the tail is exactly `return syncApotheosisStage(stepCensus(stepDamnatio(stepMarkusLedger(cycled))));` — after `applyEndingState`, outside the composed inner expression. Ledger → damnatio → census, so the census briefing wins when all three fire in one advance; every helper also writes its own Chronicle row, so no event is lost.
- **Tests:** the whole suite exercises the tail; existing 911 tests unchanged.

---

## 2. *Damnatio Memoriae* — item → behaviour → files → tests

### 2.1 State and save compatibility (B1, B2)

- **Files:** `src/game/types.ts` (`DamnatioRecord`, `CampaignState.damnatio?: DamnatioRecord[]`), `src/game/saveSystem.ts` (`normalizeDamnatio`, registry row `damnatio: (value) => normalizeDamnatio(value)`, cap sourced from `DAMNATIO_MAX_RECORDS`).
- **Behaviour:** absent/garbage → `[]` (defined). Records without string `targetFactionId`/`targetName` dropped; newest-first slice to 12; every number repaired/clamped; ids rebuilt as `damnatio_<cycle>_<factionId>`; `erasedEntryIds` sliced to 3.
- **Tests:** the combined save-repair test; `damnatioEngine.test.ts` D11 equivalent lives there (contract placed D11 in `saveSystem.test.ts`).

### 2.2 The act (B3–B6)

- **File:** `src/game/damnatioEngine.ts` — constants, `damnatioEligibility`, `damnatioTargets`, `applyDamnatio`, `stepDamnatio`, `damnatioStrikes`.
- **Behaviour:**
  - Preconditions in order: ending (`The reign is over; the archive has closed.`), office ∈ `['archivist','custos_umbrae','imperator']`, one strike per cycle (`The Chancery will not strike twice in one cycle.`), target exists / not disenfranchised / influence > 0 (`No such name stands in the record.`), `dinarii >= 150` (`The archive demands 150 DA; your purse holds N.`). `activeAuthorityGrant` does **not** unlock it; `actionGating` is untouched.
  - Effects: `dinarii −150`, `imperialTreasury +150` (transfer), `ethicalScore −8` (−100..100), `shadow +3`, `ethicalDebt +1` (0..30), target `influence −25` (0..100), `oppositionPower −6` (0..100). **No deed, no notoriety.**
  - Erasure: existing Chronicle entries whose `speakers`/`headline`/`body` contain the full leader name or its last token when ≥ 4 chars are removed, first 3 (newest-first because `polityChronicle` is newest-first). A lacuna entry (`kind: 'civic_life'`, headline `Damnatio Memoriae: a name struck from the record`, body naming the lacuna and `§5.3 · §14.2`, `speakers: ['Markus Vellus']`) is prepended either way.
  - Witness Chain: `{ id, targetFactionId, targetName, targetTitle, cycle, witnessHash, influenceDelta, exposesOnCycle, exposed, erasedEntryIds }`, newest-first capped 12. `witnessHash = witness:<cycle>:<factionId>:<erased ids joined by ','>`. `influenceDelta` is the influence actually removed (0 if clamped). `exposesOnCycle = stateControl >= 70 ? 0 : cycle + 4` computed at the strike.
  - Message: `The name of <leader> is struck from the record (150 DA). The Witness Chain will surface the lacuna in cycle N unless the state holds it silent.` / sealed variant under control.
  - `damnatioTargets` exposes each rival leader with influence, eligibility and the first refusal reason; `damnatioStrikes` exposes `{record, status: sealed|shielded|exposed, cyclesRemaining}`.
- **Tests:** D1–D7, D12, plus the newest-first cap test and the targets test.

### 2.3 Exposure (B7, B8)

- **File:** `src/game/damnatioEngine.ts` — `exposeRecord`, `stepDamnatio`.
- **Behaviour:** for each record with `!exposed && exposesOnCycle > 0 && cycle >= exposesOnCycle`: mark exposed; restore `influence + influenceDelta` (clamped) and `opposition + 6`; `imperialSuspicion + 12`; `dominance − 4`; `recordDeed(state, 'zersetzung', 'Struck a name from the archive; the Witness Chain surfaced the lacuna.')` (existing kind → brand *Zersetzer*, no union change); a `civic_life` Chronicle row `The Witness Chain Surfaces a Lacuna (§5.3)`; and a briefing naming the name, strike cycle and `witnessHash`. Shielded records (`exposesOnCycle: 0`) never surface. Already-exposed records are never processed again; `stepDamnatio` is a same-state no-op when nothing is due; inert after `endingReached`.
- **Tests:** D8 (exposure exactly at +4, restoration, +12, −4, one `zersetzung`), D9 (stateControl 70 → `exposesOnCycle 0`, never surfaces 20 cycles later, influence stays down), D10 (idempotence), D12 (ending guard).

---

## 3. Corrections to the contract recorded at implementation time

Per the contract's own instruction ("if an anchor disagrees with the code, the code wins and the implementer records the correction — never silently re-scopes"), these intent-preserving corrections were made:

1. **Heat base text vs worked examples (§1.5).** The contract writes `base = max(0, heat) − CENSUS_HEAT_DECAY`, which yields **30**, not 40, on a clean record and contradicts §1.5's worked table ("+40 on a clean record"), T3 (`heat = max(0, heat − 10)`) and T7 (`40 → 70`). Implemented the only formula that reproduces all three: `base = max(0, heat − CENSUS_HEAT_DECAY)`. No value changed; the prose was arithmetically wrong.
2. **`applyCensusDeclaration` refusals.** Both `!vetting.completed` and `!censusDue` return the contract's single message `'The lustrum is not open…'` with the state unchanged.
3. **`censusDue` ending.** The contract formula does not mention `endingReached`; `censusDue` follows the formula exactly, while `stepCensus` is inert after the ending (as required). The UI cannot reach the docket on an ended campaign in practice, but the engine guard lives in `stepCensus`.
4. **`docket.currentClass` and integer exposure.** The docket payload contains `censusClass` (an engine field required by §1.9); the contract's UI rule "never render the integer" is honoured in engine-written strings and is a UI obligation (§4.1), not an engine restriction.
5. **`witnessHash` serialization.** The contract writes `<ids>` without a separator; implemented `erasedEntryIds.join(',')` so the seal is stable and readable, and pinned it in D7.
6. **`normalizeDamnatio` cap source.** The save normalizer imports `DAMNATIO_MAX_RECORDS` from the engine instead of repeating the literal 12.
7. **Close-side Chronicle/briefing.** The contract's §1.8 table says census close entries "appear automatically" and t1's spec asks for `censu probatus`; implemented one `civic_life` close row per declaration/self-close plus a `markusBriefing` line. This is additive to the audit-only wording of §1.6 and does not touch `stepImperialFinance`. Existing suite stays green (no fixture is vetted at a cycle where a self-close fires).

---

## 4. Documentation hand-offs (precise — DOCS owns these files; I did not edit them)

> Every value below is engine truth as shipped. Latin ordinals only; never the stored integer; the class numbering is inverted relative to Rome and must be presented through the label, not the number.

### 4.1 `docs/gameplay-complete-guide.md` §II — census rules

Place after **"The 22-Office Dossier Matrix"**. Exact values to state:

- **Cadence:** a *lustrum* every **5 cycles**, first census at **cycle 5**, then 10, 15 …; the docket lives in **Polity → Offices** ("The Lustrum"); it is open for the whole due cycle; ignoring it closes it **honestly** on the advance that leaves the cycle ("silence is an honest declaration").
- **Assessment:** purse + appraised slaves + **200 DA per beast** + **300 DA per power plant** + **200 DA per active trade route** − personal debt. The **state fiscus is excluded** (the census assesses the *household*). Worked example: 1,450 purse + 314 slaves + 600 plants + 200 beast + 400 routes = **2,964 DA**.
- **Three declarations:** honest = assessed; low = **60 %** of assessed; high = **150 %**. Table with worked numbers: honest 2,964 → tributum **148**, classis tertia; low 1,778 → **89**, classis quarta; high 4,446 → **222**, classis secunda. A first new peak class grants **+2 Dominance**.
- **Class ladder:** `<400` capite census; `400–999` classis quinta; `1,000–1,999` classis quarta; `2,000–3,999` classis tertia; `4,000–7,999` classis secunda; `≥8,000` classis prima. Say the thresholds are a **Chancery doubling ladder on a Denarius Atlantis scale**, not Roman figures, and that the numbering is inverted (first class is the richest).
- **Tributum:** **5 %** of the declared valuation, **uncapped**; class 0 pays the **15 DA *capitis* poll**; the purse never goes negative; only an **over-declaration** whose bill the purse cannot cover adds the remainder to **personal debt**.
- **Office class gates:** ranks **4–5** need classis quarta; rank **6** needs classis tertia; rank **7** needs classis secunda. Ranks 0–3 are never gated. Campaigns that have **never been censused** are grandfathered (no gate until their first lustrum).
- **Audit:** a doubtful declaration (heat ≥ 50) is audited **one cycle later** — **a fine of up to 200 DA** (half the discrepancy, capped), **+8 suspicion**, **one class struck**, and a rank-6/7 seat vacated to `civis` while **every office ever held stays unlocked** (the stage never regresses). Heat bands in words: quiet / noted / watched / marked; the meter is never printed.
- **Label as ours:** the delayed audit, the doubling ladder and the inverted numbering. Rome marked a false declarant **in person and at once**; the Imperium's audit is a **Chancery procedure**.

### 4.2 `docs/gameplay-complete-guide.md` §II — *damnatio memoriae* rules

Exact values:

- **Who:** current office **Archivist**, **Custos Umbrae** or **Imperator** (a temporary authority grant does not qualify).
- **Cost/frequency:** **150 DA** from the purse to the fiscus; **one strike per cycle**.
- **Effect:** target rival faction leader `influence −25`, `oppositionPower −6`, `ethicalScore −8`, `shadow +3`, `ethicalDebt +1`; **no deed is recorded at the strike**.
- **Erasure:** up to **3** Chronicle entries naming the target are replaced by one lacuna; the **Witness Chain** keeps the name, the erased ids and the seal.
- **Exposure:** surfaces automatically **4 cycles later**; **State Control ≥ 70** at the strike seals it forever. On exposure: standing and Opposition restored, **+12 suspicion**, **−4 Dominance**, the **Zersetzer** brand (`zersetzung`) lands permanently, and a Chronicle entry names the lacuna.
- Say the **four-cycle delay is a Chancery procedure, not Roman practice**.

### 4.3 `docs/finance-engine.md` §I.2 — new sub-block "The Lustrum — *tributum* on the declaration"

Exact values:

- **5 %** of the **declared** valuation, **uncapped**; **15 DA** *capitis* poll at class 0; floor at zero; over-declaration's unpaid remainder → `personalDebt`.
- State explicitly that this is **not** the §A.7 semantic tax and **not** the 10 % revenue line; two mechanisms, two owners.
- Note the 200 DA audit fine is a fine (not a transfer) and the 150 DA *damnatio* cost is a transfer to the fiscus.

### 4.4 `docs/lore-doctrine-and-culture.md` — *Cursus Honorum* canon (after `:56-66`)

- The **censorship was abolished; the census was not** — the Chancery of the *Concilium Integritatis* takes it as the abolished censor's administrative remainder.
- ***Censura Perpetua*** is **Chancery coinage**; flag it under the Declared-Coinage Doctrine exactly as *suprematia* is flagged. `censitor` and `censualis` are late/administrative Latin and must not appear as classical titles.
- Rome's censure was **immediate, personal and public** (the *nota*, the *lectio*); the Imperium's one-cycle audit is a **Chancery procedure**.
- A *lustrum* is the closing rite and the five-year period, **not** the assessment. Slaves are property, never assessed persons.
- *Damnatio memoriae* canon paragraph: the Senate sanction, the name chiselled off and the acts annulled; the Chancery performs its own; §5.3's Witness Chain makes the erasure itself permanent; the four-cycle delay is ours.

### 4.5 `DOCUMENTATION.md` rows

- `docs/gameplay-complete-guide.md` row — add “the Census Lustrum (classes, declarations, audit)” and “*Damnatio Memoriae*”.
- `docs/finance-engine.md` row — add “the Lustrum *tributum*”.
- `docs/lore-doctrine-and-culture.md` row — add “the abolished censorship, the Chancery's lacuna”.

### 4.6 `src/game/docParityRegistry.ts` + `.test.ts` — two new rows (every row needs an `ENGINE_CHECKS` entry)

1. id **`census-tributum-and-classes`**, doc `docs/finance-engine.md`, required literals: `` `5%` of the declared valuation ``, `` `15 DA` *capitis* poll ``, `` `400 / 1,000 / 2,000 / 4,000 / 8,000 DA` ``. Engine check: `assert.equal(CENSUS_TRIBUTUM_RATE, 0.05)`, `censusTributum(100, 0) === 15`, `censusTributum(8000, 5) === 400`, `censusTributum(10000, 5) === 500`, `deepEqual(CENSUS_CLASS_THRESHOLDS, [400,1000,2000,4000,8000])`.
2. id **`census-office-class-gates`**, doc `docs/gameplay-complete-guide.md`, required literals: `fourth-class valuation`, `third-class valuation`, `second-class valuation`, `one cycle later`. Engine check: `deepEqual(CENSUS_OFFICE_MIN_CLASS, {4:2,5:2,6:3,7:4})`, `CENSUS_INTERVAL_CYCLES === 5`, `CENSUS_AUDIT_THRESHOLD === 50`, `CENSUS_FINE_CAP === 200`.
3. id **`damnatio-cost-and-exposure`**, doc `docs/gameplay-complete-guide.md`, required literals: `` `150 DA` ``, `` `25` ``, `` `4` cycles ``, `` `70` State Control ``. Engine check: `DAMNATIO_COST_DA === 150`, `DAMNATIO_INFLUENCE_DELTA === 25`, `DAMNATIO_EXPOSURE_DELAY === 4`, `DAMNATIO_STATE_CONTROL_SHIELD === 70`.

(If DOCS writes different literal prose, the parity literals must match the prose exactly; the engine values above are fixed.)

### 4.7 UI hand-offs (UI owner — `src/components/**`, `src/App.tsx`; not docs, logged for coordination)

- Census panel in Polity → Offices rendered from `censusDocket(campaign)`; three options with `declaredWealth`, `censusClassLabel(option.censusClass)`, `tributum`, `personalDebt`, `censusTierWord(option.heatAfter)`. Never render `heat`, `heatAfter` or the class integer. Confirm through the existing Rite of Consequence; `applyCensusDeclaration` returns `{state, ok, message}`.
- Damnatio section in Polity → Chronicle from `damnatioTargets` / `damnatioStrikes`; disabled buttons show `reasons[0]` as visible text; confirmation through the existing Rite; `applyDamnatio` returns `{state, ok, message}`. The UI may treat its message as both preview and result.
- Refusal messages on the office re-assumption path already flow through `applyForDoctrinalOffice(...).message`, which App returns as `applicationFeedback`.

---

## 5. Deferred (recorded, not dropped)

These are **contract-deferred**, not implementation gaps (`00-sprint-contracts.md` §8.1/§8.3):

1. A paid amendment of a *professio* (`CENSUS_AMEND_FEE`, `amendCensusDeclaration`) — captain ruling 3; post-playtest idea only.
2. Census cadence in the objectives panel / `getGuidedNextStep` — pinned by demo-walkthrough tests.
3. *Damnatio* of a **predecessor** (dead sovereign) — needs a canon decision on which predecessor is named; the rival path ships first.
4. Rate-limit tuning (SERVER-owned) and per-call LLM spend logging — out of this task.
5. A new census screen/sub-tab, a `censor` office, a Senate / *lectio senatus*, equestrian grade, conscription, land register, per-cycle wealth tax, RNG audit — contract cut lines, deliberately not built.

No census/damnatio contract item from §1/§2 is deferred except the above; nothing was silently dropped.

---

## 6. Commands and evidence

```bash
npm run lint
# exit 0, no diagnostics

npm test
# tests 944, pass 944, fail 0 (baseline 911 + 33 new)

./node_modules/.bin/tsx --test src/game/censusEngine.test.ts
# 15/15 pass

./node_modules/.bin/tsx --test src/game/damnatioEngine.test.ts
# 13/13 pass

./node_modules/.bin/tsx --test src/game/saveSystem.test.ts
# 35/35 pass (includes the new census/damnatio repair test)

./node_modules/.bin/tsx --test src/game/polityEngine.test.ts
# 20/20 pass (includes the two new T9 tests)

./node_modules/.bin/tsx --test src/game/financeEngine.test.ts
# 13/13 pass (includes censusTributum + T11)
```

**“Fails without the change”:** every new test imports `censusEngine`/`damnatioEngine` (modules that did not exist) or the new `censusTributum`/normalizer behaviour; the two `polityEngine` tests assert a reason string and a re-assumption refusal that cannot occur without the gate; the save test asserts fields/repairs that cannot exist without the registry rows. Removing the change fails to compile or fails the named assertions.

**Not run by this task (belong to verification):** `npm run build` (G3), E2E tier 1 (G8), bind/403/429 probes (G5–G7 — gates of the SERVER contract). No failure attributable to out-of-scope files was observed; the full unit suite is green.

---

## 7. Files changed by this task

- `src/game/types.ts` — `CensusRecord`, `DamnatioRecord`, two optional `CampaignState` fields.
- `src/game/saveSystem.ts` — two registry rows, `normalizeCensus`, `normalizeDamnatio`, imports.
- `src/game/financeEngine.ts` — `CENSUS_TRIBUTUM_RATE`, `CENSUS_CAPITIS`, `censusTributum` only (`stepImperialFinance` untouched).
- `src/game/censusEngine.ts` — **new** engine.
- `src/game/damnatioEngine.ts` — **new** engine.
- `src/game/polityEngine.ts` — census gate in `checkOfficeEligibility` and the re-assumption branch of `applyForDoctrinalOffice`.
- `src/game/strategyEngine.ts` — tail composition ledger → damnatio → census.
- `src/game/censusEngine.test.ts` — **new** (T1–T14 + docket/labels).
- `src/game/damnatioEngine.test.ts` — **new** (D1–D12 + cap/targets).
- `src/game/saveSystem.test.ts` — one repair test (T10/D11), one import.
- `src/game/polityEngine.test.ts` — two T9 tests.
- `src/game/financeEngine.test.ts` — censusTributum rows + T11.
- `docs/reviews/improvement-sprint-2/impl-systems.md` — this log.

No persisted id renamed; no `DoctrinalOfficeId`/`DeedKind`/`EndingId`/`PolityChronicleEntry.kind`/`CulturaeEntry.category` added; `SAVE_SCHEMA_VERSION` unchanged; no dependency added; no commit/reset/stash.
