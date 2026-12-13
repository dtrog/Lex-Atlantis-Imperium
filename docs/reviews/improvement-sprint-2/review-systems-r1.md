# Review round 1 (SYSTEMS) — Census and *Damnatio Memoriae*: contract and save conformance

> **Task:** t8 (review round 1) · **Reviewer:** reviewer · **Reviewed task:** t3 (systems-engineer)
> **Date:** 2026-12-13 · **Tree:** `git log -1` = `d6a205c`; product code read-only; this report is the only file written by this review.
> **Verdict: PASS** — the census and *damnatio* engines conform to the binding contract (`00-sprint-contracts.md` §1–§2), the save layer is additive and repaired, the fraud has a real delayed cost and the Witness Chain retains what the Chronicle erases. Two low-severity observations and one contract erratum are recorded in §10; none blocks integration.
> **Independence:** I did not write t3. The evidence is the contract, the historian's spec, the t3 item log, the verifier's report, the actual diff, the covering tests, and an independent mechanics probe with a fixture that is not a replay of the test suite (`/tmp/s2-reviewer-probe.ts`, exit 0).

---

## 1. Bottom line

| Question | Answer |
| :--- | :--- |
| Does the engine match the binding contract? | **Yes.** Every §1/§2 constant, formula, message, state write and cycle helper checked; the deviations are the self-recorded, intent-preserving corrections in `impl-systems.md` §3 (seven items), which I re-verified against the code and the normative examples. |
| Is the census fraud a real cost, not a label? | **Yes.** A doubtful filing is audited one cycle later: fine up to 200 DA, +8 suspicion, one class struck, and a rank-6/7 seat vacated while the ascent stays frozen (§3). |
| Does *damnatio* erase from the record while the Witness Chain retains the erasure? | **Yes.** Up to three naming Chronicle entries are removed, no deed is recorded at the strike, and the record keeps the name, title, cycle, erased ids, influence delta and the deterministic seal; exposure at +4 restores the standing and brands the sovereign (§4). |
| Save compatibility? | **Yes.** Two optional top-level fields, purpose-built normalizers, old saves load with `lastCensusCycle: 0` (grandfathered), `progressionStage` remains derived, `SAVE_SCHEMA_VERSION` is still 3, `MIGRATIONS` untouched, no persisted id renamed (§7). |
| Non-goals? | **Yes.** No dependency, no schema bump, no new union member, no screen/economy, no `progressionGuide`/`stepImperialFinance` edit, no server/UI/docs edit by t3, nothing committed or stashed (§8). |
| Blocking findings? | **None.** Two low findings and one contract erratum (§10). |

---

## 2. What was reviewed

- `00-sprint-contracts.md` §0.1–§0.3 (captain rulings and the five corrections to t1), §1 (census, all subsections), §2 (*damnatio*, all subsections), §7 (ownership), §8 (non-goals), §9 (definition of done).
- `01-census-spec.md` (the historian's design) for cadence, assessment, classes, fraud physics, audit intent, office interaction, naming and the "deliberately left out" list.
- `impl-systems.md` (item log, corrections §3, doc hand-offs, verify log).
- `07-verification-report.md` §4–§5 and §10 (independent probes and defects D1–D6).
- The actual diff: `git diff` of `src/game/{types,saveSystem,financeEngine,polityEngine,strategyEngine}.ts` and their tests, plus the new `src/game/{censusEngine,damnatioEngine}.ts` and tests. I read the two engines in full (454 + 325 lines).
- The save round-trip and stage derivation path (`saveSystem.normalizeCampaign`, `progressionGuide.deriveProgressionStage`) and the two polity gate call sites.

Commands and results are quoted in §3–§4 and §7–§8.

---

## 3. Spot-check A — the census fraud has a real, delayed price

### 3.1 Code path

| Step | Anchor | What the code does |
| :--- | :--- | :--- |
| Cadence | `censusEngine.ts:43`, `:145-154` | `CENSUS_INTERVAL_CYCLES = 5`; `nextCensusCycle = (last ?? 0) + 5` (0 → 5); `censusDue = vetting.completed && cycle >= next` |
| Assessment | `censusEngine.ts:99-121` | `dinarii + Σ slaveValue + pets×200 + plants×300 + activeRoutes×200 − personalDebt`, finite-guarded, `max(0, …)`; `imperialTreasury`/`dominance` are absent |
| Declaration | `censusEngine.ts:190-225`, `:257-310` | honest = assessed, low = `round(0.6×)`, high = `round(1.5×)`; heat `base = max(0, heat − 10)` then low `min(60, round(100×shortfall/assessed))` / high `min(40, round(50×over/declared))`; tributum from `financeEngine.censusTributum`; purse → fiscus transfer; only a high filing's unpaid remainder becomes `personalDebt` |
| Fraud price | `censusEngine.ts:340-408` | Audit when `heat >= 50 && cycle > lastCensusCycle`; fine `clamp(round(0.5×|assessed−declared|), 0, 200)`; `+8` suspicion written directly; class `−1`; rank-6/7 seat → `civis`; heat `0`; Chronicle `civic_life` row + *Culturae* `Exemplum Infamiae`; briefing |
| Frozen ascent | `censusEngine.ts:340-408`, asserted `censusEngine.test.ts:301-328` | `unlockedOfficeIds`, `progressionStage`, `officeApplications`, `activeAuthorityGrant` are never written |
| Office gate | `censusEngine.ts:439-454`; `polityEngine.ts:1388-1389`, `:1472-1475` | rank 4–5 → class 2, 6 → 3, 7 → 4; `lastCensusCycle === 0` grandfathers every old save/fixture; both the eligibility reason and the re-assumption refusal are wired |
| Cycle tail | `strategyEngine.ts:3819` | `syncApotheosisStage(stepCensus(stepDamnatio(stepMarkusLedger(cycled))))` |

### 3.2 Commands and quoted output

```bash
cd /Users/damientrog/antigravity/Lex-Atlantis-Imperium
./node_modules/.bin/tsx --test src/game/censusEngine.test.ts
# ✔ T1 cadence: the docket opens at cycle 5, closes on declaration, and reopens at 10
# ✔ T2 assessment: the Chancery reads the household, not the state
# ✔ T3 honest close: one bill on the worked example, paid into the fiscus
# ✔ T4 low close: a smaller bill, a lower class, and the censor notices
# ✔ T5 high close: buys class and dignity, bills the larger sum, and never caps
# ✔ T6 class 0 poll: the poorest cannot lie their way to a discount
# ✔ T7 audit, one cycle later: two lies are fatal, never immediate and never twice
# ✔ T8 the audit vacates the seat, never the stage
# ✔ T12 conservation: the tributum is a transfer, and only pride creates debt
# ✔ T13 emergence: the assessor sees embezzlement and patriotic investment
# ✔ T14 determinism: two identical campaigns produce identical censuses and audits
# ℹ tests 15 · pass 15 · fail 0 · duration_ms 140.44
```

The critical rows are not vacuous:

- **T7** asserts `heat 40 → 70`, *no* audit in the declaration cycle, audit on the next advance, fine `200`, suspicion `+8`, class `2 → 1`, heat `0`, and exactly one audit entry — `censusEngine.test.ts:261-299`.
- **T8** asserts a rank-6 `custos_umbrae` seat falls to `civis`, `unlockedOfficeIds` is unchanged, `deriveProgressionStage` is identical before/after, and the same after `normalizeCampaign` — `censusEngine.test.ts:301-328`.
- **T12** asserts the levy is a transfer and only an over-declaration creates debt — `censusEngine.test.ts:330-354`.

### 3.3 Independent probe (different fixture, not a test replay)

`/tmp/s2-reviewer-probe.ts` uses an assessed household of 1,100 DA (800 purse + one 300 DA plant) and two low filings:

```text
=== CENSUS FRAUD EXPOSURE (assessment 1,100; two low filings) ===
assessed 1100 due true
first low: declared 660 class 1 tributum paid via purse 33 heat 40
cycle 6 advance: heat 40 no audit (below 50): class 1
second low at cycle 10: declared 640 class 1 heat 70
cycle 11 advance AUDIT: heat 0 class 0 fine (purse delta) 200 suspicion 0 -> 8
audit chronicle entry: Audit of the Lustrum: Reviewer Probe struck | culturae: Censura Perpetua · Nota Censoria
```

With a rank-6 seat and a prior class-3/heat-70 record:

```text
=== AUDIT: SEAT VACATED, ASCENT FROZEN (rank-6 custos_umbrae, class 3, heat 70) ===
class 3 -> 2 | seat custos_umbrae -> civis
unlocks byte-identical: true
deriveProgressionStage before/after/reload: hegemon / hegemon / hegemon
```

### 3.4 Verdict

**Pass.** The consequence is delayed (never in the filing cycle), deterministic (no dice/clock), material (fine, suspicion, class, seat), legible (Chronicle, briefing, *Culturae*) and status-first (the seat is the punishment, the ascent is not regressed). The office-gate wiring closes the obvious loophole: a struck rank-6/7 seat cannot be re-assumed while the class is unmet (`polityEngine.test.ts:600-635`), and the grandfather clause protects every pre-census save (`censusEngine.test.ts:425-441`, `polityEngine.test.ts:543-597`).

---

## 4. Spot-check B — *damnatio* erases the record; the Witness Chain retains the erasure

### 4.1 Code path

| Step | Anchor | What the code does |
| :--- | :--- | :--- |
| Eligibility | `damnatioEngine.ts:72-94` | ending → office (`archivist`, `custos_umbrae`, `imperator`) → one per cycle → target exists/not disenfranchised/influence > 0 → 150 DA, in the contract's order; `activeAuthorityGrant` does not unlock it |
| Strike | `damnatioEngine.ts:143-233` | `dinarii −150` → `imperialTreasury +150`; ethics `−8`, shadow `+3`, ethical debt `+1`; target influence `−25`; `oppositionPower −6`; **no deed, no notoriety** |
| Erasure | `damnatioEngine.ts:159-165`, `:188-200` | up to three `polityChronicle` entries naming the target (full name or last token ≥ 4 chars) are removed newest-first; a lacuna `civic_life` entry is prepended with `§5.3 · §14.2` and `speakers: ['Markus Vellus']` |
| Witness Chain | `damnatioEngine.ts:175-186`, `types.ts:2071-2090` | the record keeps `targetFactionId`, `targetName`, `targetTitle`, `cycle`, `influenceDelta`, `erasedEntryIds`, `exposesOnCycle`, `exposed` and `witnessHash` |
| Exposure | `damnatioEngine.ts:236-311` | at `cycle + 4` (unless State Control ≥ 70 at the strike): influence restored by the actual delta, Opposition `+6`, suspicion `+12`, dominance `−4`, one `zersetzung` deed, one Chronicle row, briefing; idempotent, ending-guarded |

### 4.2 Commands and quoted output

```bash
./node_modules/.bin/tsx --test src/game/damnatioEngine.test.ts
# ✔ D1 office gate: only the Archivist, Custos Umbrae or Imperator may strike
# ✔ D2 one strike per cycle, and the next cycle allows another
# ✔ D3 cost and conservation: 150 DA moves from the purse to the fiscus
# ✔ D4 strike effects: standing, Opposition, ethics, shadow and debt
# ✔ D5 not public yet: the strike records no deed and moves no notoriety
# ✔ D6 the lacuna: up to three entries naming the target are erased, newest first
# ✔ D7 the Witness Chain record is complete and deterministic
# ✔ D8 exposure: four cycles later the chain restores the name and brands the sovereign
# ✔ D9 the shield: under State Control ≥ 70 the chain stays silent for ever
# ✔ D10 idempotence: an exposed record is never processed twice
# ✔ D12 ending and target guards: no strike after the reign, no unknown name
# ℹ tests 13 · pass 13 · fail 0 · duration_ms 123.22
```

D6 is the erasure/retention pair: `erasedEntryIds` is `['c1','c2','c3']`, the survivors are `['chron_damnatio_5_geneva_coalition','c4','c5']`, and the lacuna is first (`damnatioEngine.test.ts:143-169`). D7 pins the deterministic seal and every retained field (`:171-192`). D8 pins the restoration and the single `zersetzung` brand (`:194-220`).

### 4.3 Independent probe

```text
=== DAMNATIO: ERASURE vs WITNESS CHAIN ===
ok true | purse 850 | fiscus +150: 2150
influence 90 -> 65 | deeds at strike: 0 (was 0)
chronicle after strike: chron_damnatio_5_geneva_coalition,x3 | erasedEntryIds: x1,x2
witnessHash: witness:5:geneva_coalition:x1,x2 | exposesOnCycle: 9 | name retained: High Commissioner Astrid Lindholm
cycle 9 exposure: exposed true | influence restored 90 | zersetzung deeds: 1 | suspicion 0 -> 12
```

### 4.4 Verdict

**Pass.** The public record loses the name and the entries that carried it; the chain keeps the name, the erased ids and a deterministic seal (`witness:<cycle>:<faction>:<ids>`), and the benefit is reversible while the sin is not (the `zersetzung` brand lands only on exposure). The strike writes no deed, so the temptation is real (`D5`), and the shield is legible in advance (`D9`).

---

## 5. Contract conformance — census (A1–A10)

| # | Contract item | Result | Anchor / test |
| :-- | :--- | :---: | :--- |
| A1 | `CensusRecord` + optional top-level `census` | **Pass** | `types.ts:2049`, `:2307`; exact fields/defaults |
| A2 | `normalizeCensus` in the exhaustive registry, never a spread | **Pass** | `saveSystem.ts:1109`, `:1118-1129`; matches §1.1 line-for-line; `saveSystem.test.ts:1396-1437` |
| A3 | Five-cycle lustrum, first at 5, silent honest close with the **scheduled** stamp | **Pass** | `censusEngine.ts:43`, `:145-154`, `:415-431`; `censusEngine.test.ts:147-169` |
| A4 | Deterministic assessment, fiscus and Dominance excluded, finite-guarded | **Pass** | `censusEngine.ts:99-121`; `censusEngine.test.ts:171-192` (its fixture sets `imperialTreasury: 999_999` and `dominance: 100` and still assesses 2,964); the independent probe assesses 1,100 with no fiscus input |
| A5 | Doubling ladder, Latin labels only, inverted numbering | **Pass** | `censusEngine.ts:69-80`, `:124-133`; `censusEngine.test.ts:409-423` |
| A6 | Three declarations, uncapped 5 %, 15 DA *capitis*, heat, dignity, debt only on a proud over-declaration | **Pass** | `censusEngine.ts:190-225`, `:257-310`; `financeEngine.ts:34-48`; `censusEngine.test.ts:194-259`, `:330-354`; `financeEngine.test.ts:305-316`; probe |
| A7 | Delayed deterministic audit (fine ≤ 200, +8, class −1, seat vacated, heat 0, Chronicle + *Culturae*) | **Pass** | `censusEngine.ts:340-408`; `censusEngine.test.ts:261-299`; probe |
| A8 | Rank gate 4–5→2, 6→3, 7→4, both polity call sites, grandfather | **Pass** | `censusEngine.ts:71`, `:439-454`; `polityEngine.ts:1388-1389`, `:1472-1475`; `polityEngine.test.ts:543-635`; `censusEngine.test.ts:425-441` |
| A9 | Exact cycle-tail composition | **Pass** | `strategyEngine.ts:3819` |
| A10 | T1–T14 coverage (with T9/T10/T11 in the named files) | **Pass** | 15 census + 2 polity + 1 save + 2 finance tests; full suite 958/958 (§7) |

No cap constant and no amendment right exist (`grep -rn "CENSUS_TRIBUTUM_CAP\|amendCensusDeclaration\|CENSUS_AMEND_FEE" src/game/` → none), as captain rulings 1 and 3 require.

---

## 6. Contract conformance — *damnatio* (B1–B9)

| # | Contract item | Result | Anchor / test |
| :-- | :--- | :---: | :--- |
| B1 | `DamnatioRecord` + optional top-level `damnatio` | **Pass** | `types.ts:2071`, `:2309`; exact fields |
| B2 | `normalizeDamnatio` (absent → `[]`, cap 12, clamps, unknown fields dropped) | **Pass** | `saveSystem.ts:1110`, `:1136-1152`; `saveSystem.test.ts:1439-1459` |
| B3 | Eligibility order and exact refusal sentences | **Pass** | `damnatioEngine.ts:72-94`; `damnatioEngine.test.ts:66-120`, `:250-273` |
| B4 | Cost, conservation, ethics/shadow/debt, influence −25, Opposition −6 | **Pass** | `damnatioEngine.ts:143-233`; `damnatioEngine.test.ts:103-134`; probe |
| B5 | No deed and no notoriety at the strike | **Pass** | `damnatioEngine.ts:143-233` (no `recordDeed` call); `damnatioEngine.test.ts:136-141`; probe `deeds at strike: 0` |
| B6 | Lacuna + up to 3 naming entries erased newest-first; complete Witness record | **Pass** | `damnatioEngine.ts:116-200`; `damnatioEngine.test.ts:143-192`; probe |
| B7 | Exposure at +4, shield ≥ 70, +12 suspicion, −4 dominance, `zersetzung`, restoration | **Pass** | `damnatioEngine.ts:236-311`; `damnatioEngine.test.ts:194-235`; probe |
| B8 | Idempotence, ending guard, per-cycle cap, record cap 12 | **Pass** | `damnatioEngine.ts:224`, `:287-311`; `damnatioEngine.test.ts:237-248`, `:275-294` |
| B9 | No new deed kind/union member; reused `recordDeed`/`zersetzung`; `deedsEngine`/`culturaeEngine`/`actionGating` untouched | **Pass** | `git status` shows those files unmodified; `types.ts` diff adds no persisted union member |

The one intentional deviation from the contract's illustrative `witnessHash` literal is the comma separator between erased ids (`witness:5:geneva_coalition:x1,x2`); it is deterministic, pinned by D7 and recorded in `impl-systems.md` §3.5. The contract's `<ids>` placeholder does not specify a separator, so this is compatible.

---

## 7. Save compatibility

| Check | Result | Evidence |
| :--- | :---: | :--- |
| New fields optional | **Pass** | `census?: CensusRecord` (`types.ts:2307`), `damnatio?: DamnatioRecord[]` (`:2309`) |
| Defaulted after normalization | **Pass** | `normalizeCensus` returns the full "never censused" record; `normalizeDamnatio` returns `[]`; registry rows at `saveSystem.ts:1109-1110`; the exhaustive-key test still passes |
| Garbage/out-of-range repaired | **Pass** | `normalizeCensus` clamps class 0–5, heat 0–100, floors money at 0, `peakClass` falls back to class; `normalizeDamnatio` drops records without string target id/name, clamps numbers, slices ids to 3, caps 12 — `saveSystem.test.ts:1396-1459` |
| Old save loads, gate grandfathered | **Pass** | The v1–v3 old-save case (`saveSystem.test.ts:1461-1474`) keeps `currentOfficeId: 'legifer'`, gets `census.lastCensusCycle: 0` and `damnatio: []`; `censusOfficeShortfall` returns `null` at 0 (`censusEngine.ts:441`) |
| `progressionStage` still derived, never moved | **Pass** | `progressionGuide.ts` untouched (`git diff --stat` empty); T8 asserts identical stage before/after an audit and after `normalizeCampaign`; probe `hegemon / hegemon / hegemon` |
| No persisted id renamed; no schema bump; no migration | **Pass** | `types.ts` diff is additive only; `SAVE_SCHEMA_VERSION = 3` (`saveSystem.ts:51`) unchanged; `MIGRATIONS` untouched; no id renames |
| Round-trip retains both mechanics | **Pass** | T8 save round-trip; probe: `census deep-equal: true`, `damnatio record survives: true`, `erasedEntryIds: x1,x2` |

Full-suite evidence:

```bash
npm run lint                     # exit 0, no diagnostics
npm test                         # tests 958 · pass 958 · fail 0 · duration_ms 3398
./node_modules/.bin/tsx --test \
  src/game/censusEngine.test.ts src/game/damnatioEngine.test.ts \
  src/game/saveSystem.test.ts src/game/polityEngine.test.ts src/game/financeEngine.test.ts
# tests 96 · pass 96 · fail 0
```

The 958 total includes the 911 baseline plus the sprint's additions; no regression in the pre-existing suite.

---

## 8. Non-goals, ownership and "fails without the change"

### 8.1 Non-goals verified

| Non-goal | Result | Evidence |
| :--- | :---: | :--- |
| No new npm dependency | **Pass** | `git diff --stat -- package.json package-lock.json` → empty; `git status` lists neither |
| No unrelated refactor | **Pass** | The t3 product diff is limited to `types.ts` (+53), `saveSystem.ts` (+46/−1), `financeEngine.ts` (+24), `polityEngine.ts` (+12/−1), `strategyEngine.ts` (+8/−1) and the two new engines/tests. `progressionGuide.ts`, `actionGating.ts`, `deedsEngine.ts`, `culturaeEngine.ts`, `slaveEconomyEngine.ts` are untouched |
| No new screen/office/currency/union member | **Pass** | No React/DOM/browser reference in either engine (`grep`); `types.ts` adds interfaces and two optional fields only; no `DeedKind`/`EndingId`/`DoctrinalOfficeId`/`PolityChronicleEntry.kind`/`CulturaeEntry.category` addition; no `censor` office |
| No server/UI/docs edits by t3 | **Pass** | t3 files mtime 02:28–02:33 (log 02:33); `server.ts` 02:35 (t4), `App.tsx` 02:35 / `PolityView.tsx` 02:42 (t5), docs 03:08–03:09 (t6). `server.ts` contains no census/*damnatio* reference; the UI imports the engines (t5) and the guides describe them (t6). The t3 log itself records only `src/game/**` |
| Nothing committed/reset/stashed | **Pass** | `git log -1` still `d6a205c`; `git stash list` empty; no branch operation; the only untracked files are the sprint's six new source files, the sprint docs and `.agent-teams/**` |
| No `stepImperialFinance` or `progressionGuide` edit | **Pass** | Diff stat empty for both; T11 (`financeEngine.test.ts:318-336`) deep-compares `stepImperialFinance` with/without a census record |
| Deterministic / no RNG or clock | **Pass** | `grep -n "Math.random\|Date.now\|setTimeout\|setInterval\|try {"` in both engines → none; T14 and D7 read the source and assert it; the only clock in the new code is the display id inside `appendCulturaeEvent`, explicitly exempted by §0.4 |

### 8.2 "Fails without the change"

The new tests are not passing on inert code:

- At `HEAD`, `src/game/censusEngine.ts` and `src/game/damnatioEngine.ts` **do not exist**: `git cat-file -e HEAD:src/game/censusEngine.ts` → `fatal: path … exists on disk, but not in 'HEAD'` (same for *damnatio*). All 28 new engine tests import these modules, so they cannot resolve or run without the change.
- `polityEngine.test.ts:543` and `:600` assert a census reason string and a re-assumption refusal; `HEAD`'s `checkOfficeEligibility`/`applyForDoctrinalOffice` have neither.
- `saveSystem.test.ts:1396` asserts the repaired `census`/`damnatio` fields; `HEAD`'s registry has neither row.
- `financeEngine.test.ts:305` imports `censusTributum`, which `HEAD` does not export.

No test was weakened or skipped; the suite total rose from 911 to 958 with 0 failures.

---

## 9. The historian's spec: honoured, or deviations justified

| t1 spec item | Implementation | Judgement |
| :--- | :--- | :--- |
| Lustrum every 5, first at cycle 5, silence is honest | `CENSUS_INTERVAL_CYCLES`, self-close on the advance that leaves the due cycle | **Honoured** |
| Assessment excludes the fiscus and Dominance, includes slaves/beasts/plants/routes − debt | `assessCensusWealth` | **Honoured** |
| Classes from the **declared** value, Latin labels, inverted numbering | `censusClassFor` / `censusClassLabel` | **Honoured** |
| Low/high fraud physics, class 0 poll, dignity once per peak | `declarationMath`, `closeCensus` | **Honoured** (with the binding contract's corrected heat denominators) |
| Audit one cycle later, no dice, status-first, fine/nota/Culturae | `applyAudit` | **Honoured** |
| Amend right / tributum cap | Deliberately **absent** | **Correct**: captain rulings 1 and 3 removed them; `impl-systems.md` §5 records the deferral |
| No new screen/office/economy, no `progressionGuide` edit | None exists; gates are two polity edits | **Honoured** |
| Historical labels ("the audit is ours") | Code comments and engine-written strings label the audit/ladder as a Chancery device; the docs hand-off repeats it | **Honoured** at the engine boundary (the actual guide prose is t6's scope) |
| t1's heat `max(400, …)` denominator and `CENSUS_TRIBUTUM_CAP` | Overridden by contract corrections C1/C4 | **Correct**: contract is binding; t3 recorded the correction |

t3's own recorded corrections were checked against the code and are intent-preserving:

1. **Heat base** (`impl-systems.md` §3.1): the contract prose `max(0, heat) − 10` yields 30 on a clean record, contradicting the contract's own worked table (`+40`) and T4's clean-record `+40`; T3 states the intended `max(0, heat − 10)` form. (T7's `40 → 70` happens to hold under either formula, because the base is already ≥ 10 there.) `censusEngine.ts:210` implements `max(0, heat − 10)`, which reproduces the worked examples and the T7 path. This is a **contract erratum**, not an implementation defect (finding R1-3).
2. Combined refusal message for `!vetting`/`!due` — allowed by §1.9's single message; state unchanged.
3. `censusDue` not ending-guarded — §1.9's formula is literal; `stepCensus` is inert after `endingReached` (`censusEngine.ts:416`), and the UI is vetting-gated.
4. Close-side Chronicle/briefing rows — additive to §1.6's audit wording; §1.8 says close entries appear automatically; no formula change.
5. `witnessHash` comma separator — compatible with the contract's `<ids>` placeholder; pinned by D7.
6. `normalizeDamnatio` sources the cap from `DAMNATIO_MAX_RECORDS` — no behavioural difference; prevents literal drift.

One **contract inconsistency** was resolved correctly: §2.5 (`00-sprint-contracts.md:607`) lists `polityEngine.ts` as "never edited", while §1.7 (`:278-298`) and the ownership map (`:967`) mandate the two census gate edits. The implementation follows §1.7 and touches only those two sites; the §2.5 list should be read as "*damnatio* does not edit polityEngine". This is an editorial fix for the next contract revision, not a code finding.

---

## 10. Findings (non-blocking)

| ID | Severity | File:line | Problem | Required fix |
| :-- | :---: | :--- | :--- | :--- |
| R1-1 | low | `src/game/censusEngine.ts:230-236` | `censusDocket.currentClass` is derived from `Boolean(campaign.census)`, not from `lastCensusCycle`. A loaded never-censused save is repaired with a default `census` record, so the field returns `0` where contract §1.9 (`00-sprint-contracts.md:363`) says `null = never censused`. No player-visible error: `PolityView.tsx:2501` and `:2536` key the standing line on `lastCensusCycle === 0` and use `currentClass ?? 0`. | Return `null` when `(campaign.census?.lastCensusCycle ?? 0) === 0`, **or** re-word the contract field as "last recorded class (0 when never censused)". No change required before integration. |
| R1-2 | low | `src/game/censusEngine.ts:28` ↔ `src/game/polityEngine.ts:2` | Circular module import: `censusEngine` imports `getOfficeDef` from `polityEngine`, which imports `censusOfficeShortfall` from `censusEngine`. ESM function-declaration hoisting makes it safe today (lint, 958 tests, build and the verifier's E2E all pass), but it is a fragile load-order dependency and the audit's seat lookup now depends on it. | Optional hardening: move the rank→minimum-class lookup (or a small `getOfficeRank` helper) into a neutral module, or inject the rank into `censusOfficeShortfall`/`applyAudit`. Not required before integration. |
| R1-3 | low | `src/game/censusEngine.ts:210` vs `00-sprint-contracts.md:198-207` | The contract's heat prose `base = max(0, heat) − CENSUS_HEAT_DECAY` is inconsistent with its own worked table (+40 on a clean record) and T4's clean-record `+40`; T3 states `max(0, heat − 10)`. (T7's `40 → 70` holds either way because the base is ≥ 10 there.) The implementation uses `max(0, heat − 10)`, which reproduces the normative examples, and recorded the correction in `impl-systems.md` §3.1. The code is right; the contract text is wrong. | Contract erratum only: change §1.5 to `base = max(0, heat − CENSUS_HEAT_DECAY)` in the next contract revision. No product change. |

No medium, high or blocker findings. The verifier's D1 is the same issue as R1-1 (I independently reproduced the read of the code and confirm the UI compensation); D3 is R1-2; D2 is R1-3.

---

## 11. Residual risks and notes (not findings)

1. **Self-close assessment timing (low).** On the advance that leaves the due cycle, `stepCensus` assesses after the cycle's income has settled, so an ignored docket can bill a slightly higher valuation than the docket previewed (`censusEngine.ts:426-429`). This is exactly where the contract places the close (§1.2); the guides do not promise the previewed sum. Worth a line in a later play-feel pass, not a defect.
2. **A single lie is survivable by design.** Heat 40 is below the 50 threshold; the audit needs a second doubtful filing (T7). This is the contract's intended pressure curve, not an audit gap.
3. **The audit's class strike is reversible by the next honest lustrum.** The class gate blocks office applications until then; the fine and suspicion are permanent. Contract-consistent.
4. **`censusDue` is not ending-guarded** (it mirrors §1.9's formula), but `stepCensus` is inert after `endingReached` and the UI is vetting-gated. No reachable post-ending declaration path was found; a direct engine caller could still call `applyCensusDeclaration` on an ended campaign, which the contract does not forbid.
5. **No live-play observation of a "watched/marked" census docket** was needed for this engine review; the UI review (t10) and the verifier's browser probe cover the presentation.

---

## 12. Verdict

**PASS — no blocking findings; proceed to integration.**

The census and *damnatio* engines implement the binding contract's mechanics, constants, messages, guards and save contract; the two mechanics I sampled independently (census fraud exposure and *damnatio* erasure vs witness retention) behave as specified with a fixture that does not replay the test suite; the full unit suite is green (958/958) and `npm run lint` is clean; the save layer is additive and repaired; and no non-goal was violated. R1-1/R1-2 are low-severity semantic/fragility notes and R1-3 is a contract erratum; none requires product code to change before integration.
