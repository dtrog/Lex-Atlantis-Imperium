# Review Round 1 — SYSTEMS (S1, S2, S3)

**Reviewer:** independent QA (also authored `07-verification-report.md`; did not implement any sprint code)
**Contract:** `06-improvement-backlog.md` §3 S1–S3, §4.1, §6
**Inputs:** the contract, `impl-systems.md`, `07-verification-report.md` (+ addendum), and the actual diff for `audienceEngine.ts`, `beastLabEngine.ts`, `markusLedger.ts`, `missionPlannerEngine.ts`, `strategyEngine.ts`, `saveSystem.ts`, `types.ts`, `demoWalkthrough.ts` and their tests.
**Tree:** HEAD `4145777` + pre-existing aether work + sprint changes; read-only review, no commits/resets.
**Commands:** `npm test` → 911/911 pass; `tsx --test src/game/redTeamOverhaul.test.ts` → 17/17; docs/parity → 30/30.

## Verdict: **PASS** — no blocking findings

The three SYSTEMS items meet every acceptance criterion they claim, the tests pin the changed behaviour rather than the implementation, both new fields are save-compatible, the intentional Markus lock is untouched, and the systems diff stays inside its surface. Two residual risks (D4, D5) are accepted with justification in §6. The addendum duty is complete (§7).

---

## 1. Per-item acceptance (evidence per criterion)

### S1 — One Imperial Audience per cycle

| Acceptance criterion | Result | Evidence |
| :-- | :-- | :-- |
| Second application in the same cycle is a no-op except `markusBriefing`; Denarii, Dominance, Ethics unchanged | **Met** | Guard before any arithmetic: `src/game/audienceEngine.ts:326-335`; no Culturae entry on refusal (guard returns before `appendCulturaeEvent`). Test: `src/game/audienceEngine.test.ts:65` asserts Denarii/Dominance/Ethics/Culturae equality, briefing match, and unchanged stamp. Independent repro: 12 applications in cycle 1 paid once (+85 DA/+5 Dom, one Culturae entry). |
| `lastAudienceCycle === cycle` after a successful seal | **Met** | `src/game/audienceEngine.ts:365`; test `audienceEngine.test.ts:74`; independent repro stamp `1`, then `2` in the next cycle. |
| Old saves default to 0 and are not blocked in their current cycle unless an audience is applied | **Met** | Optional field `src/game/types.ts:2049`; normalizer `src/game/saveSystem.ts:1103`; repair test `src/game/saveSystem.test.ts:1362` (missing/non-finite/clamped). Independent import repro: v3 payload with the field deleted → `lastAudienceCycle 0`, first audience paid, second refused. |
| `npm run lint` 0; tests green except documented hand-offs | **Met** | lint exit 0; 911/911; no doc/parity hand-off failure was blocked (`impl-systems.md`). |

The `demoWalkthrough.ts` deviation (three audiences in one cycle → one sealed + cadence refusal asserted) is in `src/game/`, directly caused by S1, and is preferable to a silent triple no-op. **Accepted deviation**, not scope creep.

### S2 — Cloned war-stock cannot be resold for profit

| Acceptance criterion | Result | Evidence |
| :-- | :-- | :-- |
| Any beast with `cloneOf`: `sellBeast` price ≤ 200 DA; `tradeBeast` refused | **Met** | Cap `src/game/beastLabEngine.ts:567,582`; refusal `:607`; provenance stamp `:661`. Test `src/game/beastLabEngine.test.ts:120` asserts `cloneOf`, gain ≤ 200, trade refusal, and clone-of-clone provenance. Independent repro: proceeds exactly 200 (was 664 pre-fix), trade message "Foreign courts will not take vat-stock." |
| Non-clone unchanged | **Met** | Independent repro: clean Colchian Drake sold for 628 = `round(450×0.8 + 134×2)`, the unchanged formula; the existing sell/trade tests stay green. |
| Existing clones without `cloneOf` grandfathered, documented in the log | **Met (documented)** | `impl-systems.md` S2 "Save compatibility" records it. No shipped path can create a clone without `cloneOf`; only pre-fix saves carry such beasts. |
| lint 0; tests green | **Met** | lint 0; 911/911. |

### S3 — The Chancery's Due

| Acceptance criterion | Result | Evidence |
| :-- | :-- | :-- |
| Post-takeover rent `+3`/cycle | **Met** | `src/game/markusLedger.ts:22,79-87`; test `markusLedger.test.ts:46`; independent 25-cycle run. |
| Levy at `>=60`: −40 DA, +5 Suspicion, meter → 40 | **Met** | `markusLedger.ts:24,27-30,90-104`; test `:51`; independent check `57→60` collected exactly 40/5 and settled 40, while `56→59` charged nothing. |
| Purge at `>=100`: agent removed (or documented fallback), +10 Suspicion, −5 Dominance, meter → 60, no ending | **Met** | `markusLedger.ts:26,31-34,106-133`; tests `:60` (agent, swarm cleanup, dominance 45, no ending) and `:84` (no-agent fallback). Independent check: agents 21→20, Dominance 49→44, `endingReached` null, no second purge. |
| Clamp before thresholds; at most one ledger event per cycle; purge precedence | **Met** | Clamp `:82`, then purge branch before levy branch (`:85-86`); test `:92` with an out-of-range 500 purges rather than skipping. |
| Without takeover the meter is untouched | **Met** | `:79` early return; test `:40` asserts reference identity. |
| `companion_exile` remains unreachable; pinned regression stays green | **Met** | No `endingReached` write in `markusLedger.ts`; the only `companion_exile` string is the *ended-campaign* fixture in `markusLedger.test.ts:146` (asserting rent is not charged). `redTeamOverhaul.test.ts:742` (and `:462`) pass: 17/17. |
| `markusApproval` now changes at least one persisted number | **Met** | `src/game/missionPlannerEngine.ts:519-530`; test `missionPlannerEngine.test.ts:127` asserts undefined before takeover and `clamp(delta)` after. |
| Old saves load with displeasure 0 | **Met** | Optional `types.ts:2100`; normalizer `saveSystem.ts:1077`; repair test `saveSystem.test.ts:1362`. |
| Do not touch `endCompanionship`/`chooseCompanion` or the discontent cap | **Met** | No references in `markusLedger.ts`; the `strategyEngine.ts` diff is the import + tail call (2 lines + comment) only; `redTeamOverhaul` 17/17. |

---

## 2. Are the tests real?

**Yes.** They assert the changed behaviour, not call-through:

- **S1**: the refusal test would fail on the pre-fix engine, which added the full outcome on every application (independently measured pre-fix: 12 audiences → +1,020 DA, Dominance 20→80; the test requires exact equality after the second call). The cadence stamp and Culture-entry count are asserted separately.
- **S2**: the pre-fix clone sold for 664 DA; the test requires `gain <= 200`, so it fails on the old formula. Trade refusal and provenance laundering are separately asserted.
- **S3**: `markusLedger.ts` is a new module, so every S3 test fails without the implementation (and without the normalizer entry the exhaustive `Record<keyof CampaignState, …>` does not compile). The pipeline test (`:150`) and the 25-cycle test (`:162`) exercise the real `advanceGlobalCycle`, not a mock.
- **Save repair**: `saveSystem.test.ts:1362` covers non-finite, out-of-range, negative and *missing* values for **both** fields, which is the save-compatibility acceptance criterion.
- **Determinism**: no `Math.random`/`Date.now` in any of the five touched test files; fixtures are deterministic, ties are broken by id (`markusLedger.test.ts:98`), and the 25-cycle test asserts finiteness/bounds each iteration.
- **Location**: all five files match `src/game/*.test.ts`, the glob `npm test` runs.

Test-suite delta is consistent: 891 baseline → 911 (+18 systems, +2 narrative parity), not the stale 909 in `impl-ui.md`.

---

## 3. Save compatibility

- Both fields are **optional**: `lastAudienceCycle?: number` (`types.ts:2049`), `markusDispleasure?: number` (`types.ts:2100`).
- Both are defaulted by the **exhaustive** normalizer registry (`CAMPAIGN_FIELD_NORMALIZERS` is typed `Record<keyof CampaignState, CampaignFieldNormalizer>`, `saveSystem.ts:372`): `lastAudienceCycle: finiteNumber(value, 0)` at `:1103`, `markusDispleasure: clampNumber(value, 0, 100, 0)` at `:1077`.
- Repair test deletes both fields from a pre-feature campaign and asserts `0`, not `undefined` (`saveSystem.test.ts:1362`).
- No persisted id was renamed: `git diff -U0` over all systems files reports **no removed `id:` lines**.
- No migration step is needed (unknown optional fields are tolerated by the v1–v3 chain).

---

## 4. Markus lock

The intentional lock is preserved, not relaxed:

- `redTeamOverhaul.test.ts` 17/17, including the takeover lock that blocks `endCompanionship` and `companion_exile` (`:742`) and the companion-selection lock (`:462`).
- `markusLedger.ts` contains no reference to `companion_exile`, `endCompanionship`, `chooseCompanion`, or the discontent cap; the S3 tax is rent/levy/purge only, and a purge sets no ending (asserted in `markusLedger.test.ts:60` and `:150`).

## 5. Non-goals

- **Diff footprint:** 7 modified files + 2 new (`markusLedger.ts`, `markusLedger.test.ts`), `+81/−12`; systems hunks are confined to `src/game/` engine/test files. No `server.ts`, no `docs/`, no `DOCUMENTATION.md`, no `docParityRegistry*`, no `src/components/`, no `src/App.tsx`, no `tests/e2e/`, no root config.
- **No new dependencies:** `git diff package.json package-lock.json bun.lock` is empty.
- **No unrelated refactor:** the only non-spec edit is the justified `demoWalkthrough.ts` cadence rewrite (accepted above); `strategyEngine.ts` is a two-line integration.
- The docs/parity edits visible in the sprint tree are NARRATIVE-owned hand-offs (N1/N2), not systems edits; the systems hand-offs are recorded in `impl-systems.md` and were consumed by N1.

## 6. Residual risks D4 / D5 — decisions

**D4 (`cycle: 0` corrupted save) — accepted risk, Low.** `saveSystem.ts:378` uses `finiteNumber(value, 1)`, which repairs non-finite cycles but preserves a finite `0`; with `lastAudienceCycle` defaulting to 0 the S1 guard reads `0 === 0` and refuses audiences until the cycle advances. No shipped UI path produces `cycle: 0`, the consequence is a delayed conversation (no state loss or exploit), and the normalizer already repairs the realistic corruption (NaN/Infinity). Not a finding; fold the one-line `>= 1` clamp into the already-deferred RT-5/RT-6 clamp pass rather than reopening this item. Recorded as **R1 (accepted, Low)**.

**D5 (purge settles at 60, so the next cycle levies) — accepted risk, Info.** This follows directly from the contract's own rules: purge writes the ledger to `60` (`markusLedger.ts:34`) and the levy threshold is `>= 60` (`:24`), with rent `+3` each cycle. It is deterministic, test-covered (`markusLedger.test.ts:60` asserts the settle, `:92` the clamp), and documented in `impl-systems.md`. Not a defect; a player-facing sentence in the Chancery's Due section (levy follows a purge) would be a nice future clarification, not a blocker. Recorded as **R2 (accepted, Info)**.

## 7. Addendum duty — complete

Appended to `07-verification-report.md` (original verdict preserved), with all four checks passing:

- **(a)** the three raw suspicion sites now call one helper `src/components/suspicionBand.ts` and render words only (`ImperatorDispositionPanel.tsx:119`, `PolityView.tsx:1319,1395`; digest `CycleLedgerDigest.tsx:96-97`). No numeric interpolation remains.
- **(b)** `npm test` 911/911; both parity rows present (`docParityRegistry.ts:127,134`) and the docs/parity suite is 30/30.
- **(c)** rendered vendor text outside `EnvoyDrawer` is gone; remaining `Gemini` hits are identifiers/comments (permitted) and the one Settings sentence (`EnvoyDrawer.tsx:463`).
- **(d)** noted that `impl-ui.md`'s 909/909 was stale (pre-N1); current suite is 911.

## 8. Non-blocking observations

1. **Mission verdict timing.** A graded mission can clamp the meter to 100, but the purge fires on the next cycle's `stepMarkusLedger`, consistent with "at most one ledger event per cycle". No action; worth a one-line Codex note if the owner wants the boundary explicit.
2. **S2 grandfathering.** Pre-fix cloned beasts without `cloneOf` keep the old resale formula; retro-stamping would need a heuristic and risks false positives. Accepting the log note is the safer call for this sprint.
3. **Demo walkthrough deviation.** Accepted (above); its new assertion `One Petition Per Cycle — Further Audiences Deferred` actively guards the S1 rule.
4. **D1/D2 resolved outside SYSTEMS.** They were UI/global concerns; the addendum closes them for round 1. D3–D7 from `07` remain open as recorded there and are outside this review's scope.

## 9. Blocking findings

**None.** No repair task is required for S1–S3.

## 10. Evidence commands

```
npm test                                                          # tests 911, pass 911, fail 0 (~3.1 s)
./node_modules/.bin/tsx --test src/game/redTeamOverhaul.test.ts    # 17/17
./node_modules/.bin/tsx --test src/game/docs.test.ts src/game/docParityRegistry.test.ts  # 30/30
git diff --stat -- src/game/{audienceEngine,beastLabEngine,saveSystem,types,missionPlannerEngine,strategyEngine,demoWalkthrough}.ts
# 7 files, +81/-12; new markusLedger.ts + test
git diff -U0 -- <systems files> | grep -E '^-[^-].*id:'         # no removed id lines
git diff --stat package.json package-lock.json bun.lock         # empty
grep -rn "suspicionBand" src/                                   # helper used at the three former numeric sites + digest
grep -rn "Gemini" src/components                                # identifiers/comments + allowed EnvoyDrawer settings only
git log --oneline -1                                            # 4145777 (unchanged)
```
