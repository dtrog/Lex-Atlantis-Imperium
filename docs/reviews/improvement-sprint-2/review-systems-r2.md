# Review round 2 (SYSTEMS) — Census and *Damnatio Memoriae*: verdict re-bound to the repaired tree

> **Task:** t18 (review round 2) · **Reviewer:** design-architect · **Reviewed task:** t3 (systems-engineer)
> **Date:** 2026-12-13 · **Tree:** `git log -1` = `d6a205c` + the sprint's uncommitted product set; every byte cited below was read in this session (timestamps in §2). This report is the only file this review writes.
> **Verdict: PASS** — no blocking findings, no new findings. The census and *damnatio* engines still conform to `00-sprint-contracts.md` §1–§2 on the current bytes, the save layer is additive and repaired, the audit freezes the ascent and the Witness Chain retains what the Chronicle erases.
> **Supersession:** this report **supersedes the round-1 SYSTEMS review** (`review-systems-r1.md`, t8) **as the binding SYSTEMS verdict for the current revision**, and §2 states exactly why. r1's verdict is not overturned on its merits: the engine bytes are unchanged (§2.2), so every r1 finding still describes the current code. It could not *bind* the current revision because it was written while the tree was still being repaired.
> **Independence:** I did not write t3. I did author the binding contract (t2); the historian wrote the census spec (t1). This review tests the implementation against the contract, not against code I wrote. The independent probe in §4–§5 uses a fixture that is not a replay of the test suite.

---

## 1. Bottom line

| Question | Answer |
| :--- | :--- |
| Does the current engine still match the contract? | **Yes.** I re-read both engines in full on the current bytes (454 + 325 lines), the five modified production files' diffs, the covering tests and the two polity call sites. Every anchor r1 cited resolves to the same line today (§6). |
| Is the census audit still status-first and frozen? | **Yes.** Rank-6 seat vacated to `civis`, `unlockedOfficeIds` byte-identical, `officeApplications` untouched, `deriveProgressionStage` identical before / after / after a save round-trip — re-derived by probe (§4). |
| Does *damnatio* still erase while the chain retains? | **Yes.** Two naming entries erased, the third kept, lacuna prepended, no deed at the strike; the record keeps the name, erased ids and deterministic seal; exposure at +4 restores the standing, adds +12 suspicion / −4 dominance and exactly one `zersetzung` deed — re-derived by probe (§5). |
| Save compatibility? | **Yes.** Optional top-level `census`/`damnatio`, purpose-built normalizers, garbage/out-of-range repaired, old save keeps its seat and stage, `SAVE_SCHEMA_VERSION` still 3, `MIGRATIONS` untouched, no persisted id renamed (§7). |
| Non-goals? | **Yes.** No dependency, no schema bump, no union-member addition, no unrelated refactor, no `progressionGuide`/`stepImperialFinance` edit, nothing committed or stashed (§8). |
| Were the engine bytes altered by the UI/docs repairs? | **No.** Every census/*damnatio* engine file predates the repair round (latest 02:32:36 vs UI 03:48:08 / docs 03:48:43); the only `src/game` files written after t3 are the SERVER-owned limiter and the DOCS-owned parity registry (§2.2). |
| Blocking findings? | **None.** r1's three low observations stand unchanged; this round adds no finding (§9). |

---

## 2. The current revision, and why this review supersedes r1

### 2.1 The workspace was still being written when r1's verdict was formed

| File | mtime (2026-12-13) | Written by |
| :--- | :--- | :--- |
| `src/game/types.ts` … `strategyEngine.ts`, `censusEngine.ts`, `damnatioEngine.ts` and their tests | **02:28:29 – 02:32:36** | t3 (SYSTEMS) |
| `README.md`, `DOCUMENTATION.md`, `src/game/docParityRegistry.ts` | 03:08:08 – 03:09:49 | t6 (DOCS) |
| `src/App.tsx`, `src/components/PolityView.tsx` | **03:48:08** | t13 (UI repair) |
| served guides + `src/game/docParityRegistry.test.ts` | **03:48:43** | t15 (repair round 2) |
| `docs/reviews/improvement-sprint-2/review-systems-r1.md` | **03:49:22** | t8 (SYSTEMS review round 1) |

r1 was written **74 seconds after** the UI repair and **39 seconds after** the final docs/parity write. A PASS issued then certifies a revision that no longer exists by the time it is read. That is the defect this round fixes: not a wrong finding, but a verdict that did not bind a stable tree.

### 2.2 The engine bytes themselves did not move

`src/game` files with an mtime later than t3's last write (02:32:36):

```text
2026-12-13 02:34:53 src/game/httpRateLimit.ts          # SERVER (t4), new file
2026-12-13 02:35:09 src/game/httpRateLimit.test.ts     # SERVER (t4), new file
2026-12-13 03:09:49 src/game/docParityRegistry.ts       # DOCS (t6)
2026-12-13 03:48:43 src/game/docParityRegistry.test.ts  # DOCS (t15)
```

No census/*damnatio* production file or test appears in that list. `docParityRegistry*` is DOCS-owned per the ownership map (`00-sprint-contracts.md` §7) and has **no production consumer**:

```bash
grep -rn "docParityRegistry" --include=*.ts --include=*.tsx src server.ts \
  | grep -v "docParityRegistry.ts:" | grep -v "docParityRegistry.test.ts:"
# (no output)
```

The census/*damnatio* tracked diff is still exactly t3's set — five production files, three test files, two new engines/tests. (The only other tracked `src/game` changes are the DOCS-owned parity registry and its test, which no production module imports.)

```text
 src/game/financeEngine.ts  | 24 +++
 src/game/polityEngine.ts   | 12 ++
 src/game/saveSystem.ts     | 46 +++
 src/game/strategyEngine.ts |  8 +-
 src/game/types.ts          | 53 +++
 5 files changed, 142 insertions(+), 1 deletion(-)
```

**Conclusion:** the UI/docs repairs did not touch the engine. r1's conformance rows therefore still describe the current bytes, and no r1 finding is contradicted. This report re-derives the two load-bearing mechanics from the current bytes anyway (§4–§5), because a verdict that has to be trusted without re-reading is exactly what failed last round.

---

## 3. Gates re-run on the current bytes

```bash
npm run lint                      # exit 0, no diagnostics
./node_modules/.bin/tsx --test \
  src/game/censusEngine.test.ts src/game/damnatioEngine.test.ts \
  src/game/saveSystem.test.ts src/game/polityEngine.test.ts src/game/financeEngine.test.ts
# tests 96 · pass 96 · fail 0
npm test                          # tests 958 · pass 958 · fail 0 · duration_ms 5005
npm run build                     # exit 0 · built in 727ms (only the pre-existing chunk-size warning)
```

The 958 total is the 911 baseline plus the sprint's additions; the current count equals the count r1 quoted, which is consistent with "no engine test changed" and is independently established by the mtimes in §2.2.

---

## 4. Spot-check A — the census audit still prices status and freezes the ascent

### 4.1 Code (current bytes)

| Step | Anchor | What the bytes do |
| :--- | :--- | :--- |
| Cadence | `censusEngine.ts:43`, `:145-154` | `CENSUS_INTERVAL_CYCLES = 5`; `nextCensusCycle = last + 5`; due from cycle 5; no clock, no RNG |
| Assessment | `censusEngine.ts:99-121` | `dinarii + Σ slaveValue + pets×200 + plants×300 + activeRoutes×200 − personalDebt`, finite-guarded and floored; fiscus and Dominance absent |
| Declaration | `censusEngine.ts:190-225`, `:257-310` | honest/low/high; heat decay then fraud load; tributum via `financeEngine.censusTributum`; purse → fiscus; only a proud over-declaration can create debt |
| Audit | `censusEngine.ts:340-408` | fine `clamp(round(0.5×|assessed−declared|), 0, 200)`, `+8` suspicion written directly, class `−1`, rank-6/7 seat → `civis`, heat `0`, Chronicle + *Culturae* `Exemplum Infamiae` + briefing |
| Freeze | `censusEngine.ts:377-408` | the audit's new state is `{...campaign, dinarii, imperialSuspicion, census, currentOfficeId, polityChronicle, markusBriefing, culturaeEntries}` — `unlockedOfficeIds`, `progressionStage`, `officeApplications`, `activeAuthorityGrant` are never written |
| Gate | `censusEngine.ts:439-454`; `polityEngine.ts:1388`, `:1472` | rank 4–5→class 2, 6→3, 7→4; `lastCensusCycle === 0` grandfathers everything; both the eligibility reason and the re-assumption refusal are wired |
| Tail | `strategyEngine.ts:3819` | `syncApotheosisStage(stepCensus(stepDamnatio(stepMarkusLedger(cycled))))` |

### 4.2 Test (current bytes)

`censusEngine.test.ts:301-328` (`T8`) asserts exactly the freeze: rank-6 `custos_umbrae` → `civis`, `unlockedOfficeIds` deep-equal, `progressionStage` equal, `deriveProgressionStage` identical after the audit and again after `normalizeCampaign` over a JSON round-trip. `T7` (`:261-299`) asserts the delay (`heat 40 → 70`, no audit in the filing cycle, audit on the next advance), fine `200`, `+8`, class `2 → 1`, heat `0`, exactly one audit, and no re-audit on later advances.

### 4.3 Independent probe (current bytes, fixture not in the suite)

```text
=== AUDIT FREEZE (current bytes) ===
class 3 -> 2
seat custos_umbrae -> civis
unlocks identical: true
stage before/after/reload: hegemon hegemon hegemon
officeApplications untouched: true
gate on vacated seat (rank 6, class 2): The Chancery requires a third-class valuation
  (your last declaration stood at fourth class) — declare at the next lustrum.
```

**Pass.** The consequence is delayed, deterministic, material (fine, suspicion, class, seat), legible and status-first; the ascent is frozen and the vacated seat is not re-assumable while the class is unmet.

---

## 5. Spot-check B — *damnatio* still erases while the Witness Chain retains

### 5.1 Code (current bytes)

| Step | Anchor | What the bytes do |
| :--- | :--- | :--- |
| Eligibility | `damnatioEngine.ts:72-94` | ending → office (`archivist`/`custos_umbrae`/`imperator`) → one per cycle → target exists/not disenfranchised/influence > 0 → 150 DA, in the contract's order |
| Strike | `damnatioEngine.ts:143-233` | `dinarii −150` → `imperialTreasury +150`; ethics `−8`, shadow `+3`, debt `+1`; influence `−25` (actual delta stored); Opposition `−6`; **no `recordDeed`, no notoriety** |
| Erasure | `damnatioEngine.ts:116-131`, `:155-200` | up to three entries naming the target (full name or last token ≥ 4 chars) removed newest-first; lacuna `civic_life` prepended with `§5.3 · §14.2` |
| Witness record | `damnatioEngine.ts:175-186`; `types.ts:2071` | `targetFactionId`, `targetName`, `targetTitle`, `cycle`, `influenceDelta`, `erasedEntryIds`, `exposesOnCycle`, `exposed`, `witnessHash` |
| Exposure | `damnatioEngine.ts:236-311` | at `cycle + 4` unless shielded at strike: influence restored by the stored delta, Opposition `+6`, suspicion `+12`, dominance `−4`, exactly one `zersetzung` deed, one Chronicle row, briefing; idempotent, ending-guarded |

### 5.2 Test (current bytes)

`damnatioEngine.test.ts:143-169` (`D6`) pins the erasure/retention pair (`erasedEntryIds ['c1','c2','c3']`, survivors `[lacuna, 'c4','c5']`, lacuna first, and the no-match case still writes the lacuna); `:171-192` (`D7`) pins the complete record, the deterministic seal and the absence of `Math.random`/`Date.now` in the source; `:194-220` (`D8`) pins the early-cycle no-op, the restoration, the single brand and the strike-ledger status.

### 5.3 Independent probe (current bytes)

```text
=== DAMNATIO: ERASURE vs WITNESS CHAIN (current bytes) ===
ok true | purse 900 -> 750 | fiscus + 150
influence 78 -> 53 | deleted deeds? 0
chronicle ids: chron_damnatio_7_geneva_coalition,p3
retained: High Commissioner Astrid Lindholm | erased: p1,p2 | hash: witness:7:geneva_coalition:p1,p2 | exposes: 11
one cycle early: exposed = false | suspicion 0
at reckoning: exposed = true | influence restored = true | zersetzung deeds = 1 | suspicion + 12 | dominance - 4
idempotent (no second deed): true
```

**Pass.** The public record loses the name and the entries that carried it while the chain keeps the identity, the erased ids and a deterministic seal; the benefit is reversible and the sin is not; the strike records no deed, so the temptation is real.

---

## 6. Contract conformance on the current bytes

Because §2.2 establishes that the engine bytes are identical to the revision r1 judged, r1's full A1–A10 / B1–B9 tables still apply. I re-checked the rows that carry the verdict, by reading the current bytes, not by trusting the earlier table:

| # | Contract item | Result on current bytes | Evidence |
| :-- | :--- | :---: | :--- |
| A1/A2 | `CensusRecord`, optional top-level field, purpose-built normalizer in the exhaustive registry | **Pass** | `types.ts:2049`, `:2307`; `saveSystem.ts:1109`, `:1118-1129`; repair test `saveSystem.test.ts:1396-1459` |
| A3/A4 | Five-cycle lustrum from cycle 5; deterministic assessment excluding fiscus/Dominance | **Pass** | `censusEngine.ts:145-154`, `:99-121`; T1/T2 |
| A5/A6 | Doubling ladder, Latin labels, three declarations, uncapped 5 %, 15 DA *capitis*, heat, debt only on pride | **Pass** | `censusEngine.ts:39-71`, `:190-225`; `financeEngine.ts:44`; T4–T6, T12 |
| A7/A8 | Delayed audit (fine ≤ 200, +8, class −1, seat vacated) and the rank gate with the grandfather clause | **Pass** | `censusEngine.ts:340-408`, `:439-454`; `polityEngine.ts:1388`, `:1472`; T7, T8, `polityEngine.test.ts:543-635` |
| A9 | Exact cycle-tail composition | **Pass** | `strategyEngine.ts:3819` |
| B1/B2 | `DamnatioRecord`, optional top-level field, `normalizeDamnatio` | **Pass** | `types.ts:2071`, `:2309`; `saveSystem.ts:1110`, `:1136-1152` |
| B3–B7 | Eligibility order, cost/conservation, no deed at strike, erasure + complete witness record, deterministic exposure with shield | **Pass** | `damnatioEngine.ts:72-94`, `:143-233`, `:236-311`; D1–D9; probe §5.3 |
| B8 | Idempotence, ending guard, per-cycle cap, record cap 12 | **Pass** | `damnatioEngine.ts:224`, `:287-311`; D10, D12 |
| B9 | No new union member; reused `recordDeed('zersetzung')` | **Pass** | `git diff -U0 -- src/game/types.ts` has no removed line; `deedsEngine.ts`, `culturaeEngine.ts`, `actionGating.ts` untouched (§8) |

No cap constant and no amendment right exist on the current tree: `grep -rn "CENSUS_TRIBUTUM_CAP\|amendCensusDeclaration\|CENSUS_AMEND_FEE" src/game/` → none (captain rulings 1 and 3).

---

## 7. Save compatibility re-check

| Check | Result | Evidence |
| :--- | :---: | :--- |
| New fields optional and defaulted | **Pass** | `census?: CensusRecord` (`types.ts:2307`), `damnatio?: DamnatioRecord[]` (`:2309`); `normalizeCensus` returns the full "never censused" record, `normalizeDamnatio` returns `[]` |
| Garbage / out-of-range repaired | **Pass** | class 0–5, heat 0–100, money floored, `peakClass` falls back to class; damnatio drops recordless targets, clamps numbers, slices ids to 3, caps 12 — `saveSystem.test.ts:1396-1459` |
| Old save keeps its seat and stage, gate grandfathered | **Pass** | the v1–v3 case in the same test: `currentOfficeId: 'legifer'`, `census.lastCensusCycle: 0`, `damnatio: []`, `deriveProgressionStage` equal |
| `progressionStage` still derived, never moved | **Pass** | `progressionGuide.ts` untouched (`git diff --stat` empty); T8's round-trip; probe `hegemon / hegemon / hegemon` |
| No schema bump, no migration, no id rename | **Pass** | `SAVE_SCHEMA_VERSION = 3` (`saveSystem.ts:51`) unchanged; `SAVE_MIGRATIONS` untouched; `types.ts` diff is additive only |

---

## 8. Non-goals and "no engine bytes changed by the repairs"

| Non-goal | Result | Evidence |
| :--- | :---: | :--- |
| No new npm dependency | **Pass** | `git diff --stat -- package.json package-lock.json` → empty; neither file in `git status` |
| No unrelated refactor | **Pass** | production diff is the five t3 files (142 insertions, 1 deletion) plus two new engines; `progressionGuide.ts`, `actionGating.ts`, `deedsEngine.ts`, `culturaeEngine.ts`, `slaveEconomyEngine.ts`, `markusLedger.ts` are untouched |
| No `stepImperialFinance` / `progressionGuide` edit | **Pass** | `git diff --stat` empty for both; T11 deep-compares `stepImperialFinance` with/without a census |
| No new union member / office / currency | **Pass** | `types.ts` diff adds two interfaces and two optional fields only; no `DeedKind`/`EndingId`/`DoctrinalOfficeId`/chronicle-kind addition; no `censor` office |
| No engine bytes altered by the UI/docs repairs | **Pass** | mtime table §2.1/§2.2; the only post-t3 `src/game` writes are SERVER's limiter (02:34–02:35) and DOCS's parity registry (03:09, 03:48) — the latter has no production consumer |
| Nothing committed / reset / stashed | **Pass** | `git log -1` still `d6a205c`; `git stash list` empty; `git status --porcelain` shows only the sprint's product set, the sprint reports and `.agent-teams/**` |

---

## 9. Findings

### 9.1 Carried from r1 (open, non-blocking, current bytes unchanged)

t18 instructs me not to reopen findings already closed by t8 unless the current bytes contradict them. The bytes are identical, so these stand exactly as recorded and are carried forward to integration:

| ID | Severity | Where | Status on current bytes |
| :-- | :---: | :--- | :--- |
| R1-1 | low | `censusEngine.ts:230-236` | `censusDocket.currentClass` keys on `Boolean(campaign.census)` rather than `lastCensusCycle`, so a loaded never-censused save reports `0` where the contract's field comment says `null`. No player-visible error: the UI keys the standing line on `lastCensusCycle === 0` (`PolityView.tsx:2537`) and prints `currentClass ?? 0` (`:2539`, `:2608`) — re-read on current bytes. |
| R1-2 | low | `censusEngine.ts:28` ↔ `polityEngine.ts:2` | Circular module import, safe today under ESM function hoisting (lint, 958 tests, build all green). Fragility note only. |
| R1-3 | low | `censusEngine.ts:210` vs contract §1.5 | Contract erratum: the prose `max(0, heat) − 10` contradicts the contract's own worked table; the code implements `max(0, heat − 10)`, which reproduces the examples. The code is right; the contract text should be corrected in the next revision. |

### 9.2 New findings

**None.** This round found no contradiction between r1's recorded behaviour and the current bytes, no regression introduced by the repair rounds, and no non-goal violation.

---

## 10. Residual risks (unchanged, not findings)

1. An ignored docket is assessed after the leaving cycle's income has settled, so the silent close can bill slightly more than the docket previewed (`censusEngine.ts:426-429`). This is where the contract places the close; the guides do not promise the previewed sum.
2. A single lie is survivable by design (heat 40 < 50); the audit needs a second doubtful filing.
3. The audit's class strike is reversible at the next honest lustrum; the fine and suspicion are not.
4. `censusDue` is not ending-guarded (it mirrors the contract formula), but `stepCensus` is inert after `endingReached` and the UI is vetting-gated.

---

## 11. Verdict

**PASS — the current revision is contract-conformant, the gate suite is green, and no blocking finding exists.**

This report **supersedes `review-systems-r1.md` (t8) as the binding SYSTEMS review for the current revision.** r1's PASS was issued at 03:49:22, after the tree had already been rewritten by the UI repair (03:48:08) and the final docs/parity write (03:48:43), so it could not certify a stable revision even though its findings were correct. Round 2 re-read the current bytes, confirmed the census/*damnatio* engine files have not moved since 02:32:36, re-ran the gates on this tree (lint 0, 96/96 targeted, 958/958 full, build green) and re-derived the two load-bearing mechanics with an independent probe: the audit vacates the seat without moving the ascent, and *damnatio* erases the public record while the Witness Chain retains the erasure. The three low observations from r1 remain open and non-blocking; this round adds none.
