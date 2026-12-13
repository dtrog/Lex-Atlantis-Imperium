# 07 — Verification Report: Expert-Panel Improvement Sprint

**Verifier:** independent QA · **Role:** judge, not implementer · **Product code:** read-only (report + `/tmp` scripts only)
**Contract:** `06-improvement-backlog.md` §3 (8 accepted items), §4.4 verification protocol
**Tree:** HEAD `4145777` + pre-existing aether work + sprint changes. Nothing committed or reverted.
**Live LLM calls:** none. No `/api/llm*` endpoint was called. Server/E2E spawn only.
**Scripts:** `/tmp/verify_core.ts` (S1/S2/S3), `/tmp/verify_extra.ts` (levy precision + U3 digest). Not committed.

---

## 1. Gate results

| # | Command | Result | Evidence |
| :-- | :-- | :-- | :-- |
| 1 | `npm run lint` | **PASS** | exit 0, no diagnostics |
| 2 | `npm test` | **PASS** | `tests 911`, `pass 911`, `fail 0`, `cancelled 0` |
| 3 | `npm run build` | **PASS** | exit 0; `dist/assets/index-DHyH3N_W.js` 2,407.26 kB (gzip 673.46 kB); only the pre-existing >500 kB chunk warning |
| 4 | `node tests/e2e/run-e2e.mjs --tier=1 --swiftshader` | **FAIL — environment block, not a regression** | exit 1, twice; see §1.1 |
| 5 | Focused: `tsx --test src/game/docs.test.ts src/game/docParityRegistry.test.ts` | PASS | 30/30 |
| 6 | Focused: `tsx --test src/game/{audienceEngine,beastLabEngine,markusLedger,missionPlannerEngine}.test.ts` | PASS | 41/41 |

### 1.1 E2E failure is environmental

Two attempts (full tier 1, then `--filter=T1-F01`) both die identically:

```
[E2E] Fatal runner error: Error: CDP WebSocket closed while waiting for Runtime.enable (#1)
    at tests/e2e/cdp-client.mjs:175
```

In the filtered run **0 tests were selected and none ran**, and `Runtime.enable` is the first protocol call after the socket opens (`cdp-client.mjs:266`) — no page script or app code executes before it, so this cannot be a UI regression. The cause is visible independently: Chrome 159 launches, but

```
[ERROR:chrome_main.cc:210] Failed to create a unique user data directory for headless.
```

so headless Chrome cannot produce the browser context the runner needs. **E2E is therefore NOT VERIFIED**, and all UI claims rest on code review + build-artifact strings, not on an observed browser session.

---

## 2. Independent numeric reproductions (not the new unit tests)

All scripts import the shipped modules directly; no engine formula was copied.

| ID | Check | Result | Observed |
| :-- | :-- | :-- | :-- |
| S1-a | 12 audience applications in cycle 1 → exactly one payout | **PASS** | total Denarii delta `85` = first payout `85`; Dominance delta `5` = first `5`; Culturae entries added `1`; `lastAudienceCycle=1`, cycle still `1`; stage stayed `citizen`, dominance 25 |
| S1-b | Next cycle admits the next petition | **PASS** | DA `725 → 810`, stamp `2` |
| S1-c | Old v3 save without `lastAudienceCycle` imports and defaults to 0 | **PASS** | `ok=true`, value `0` |
| S1-d | That old save admits exactly one audience in its current cycle | **PASS** | DA `640 → 725 → 725`; stamp `1/1`; second application a briefing-only no-op |
| S2-a | Clone provenance stamped | **PASS** | `cloneOf === 'beast_colchian_drake'` |
| S2-b | Clone sale proceeds ≤ 200 DA | **PASS** | proceeds `200` (`"Sold Colchis Clone for 200 DA."`) — was 664 before the sprint |
| S2-c | `tradeBeast` refuses vat-stock | **PASS** | `ok=false`, `"Foreign courts will not take vat-stock."` |
| S2-d | Non-clone still sells at the old formula | **PASS** | proceeds `628` = `round(450×0.8 + 134×2)` exactly |
| S2-e | Clone-of-a-clone keeps founding id | **PASS** | `cloneOf === 'beast_colchian_drake'` |
| S3-a | Takeover fixture, no missions, 25 × `advanceGlobalCycle` | **PASS** | rent `+3`/cycle; **one** levy, collected when the meter reached `60` (20th advance); final meter `55`; no agent removed; `endingReached` stayed `null` at every cycle |
| S3-b | No purge reachable by rent alone | **PASS** | peak written meter `57` (raised to 60 then levied to 40); `purges=0` |
| S3-c | `companion_exile` unreachable | **PASS** | `endingReached === null` throughout and at end |
| S3-d | Levy precision | **PASS** | `57 → 60`: DA `5000 → 4960` (−40), suspicion `10 → 15` (+5), meter `40`; `56 → 59`: no levy, no charge |
| S3-e | Push >100: one purge, −5 Dominance exactly once, no ending | **PASS** | displeasure `99 →` purge: agents `21 → 20`, Dominance `49 → 44`, meter `60`, `endingReached null`; immediate re-step performs no second purge (`63`) |
| U3 | Digest output | **PASS** | suspicion only as `"The court's suspicion turns from quiet to watchful."` with no digits; Markus only as tier prose (`"A debt to the Chancery is accruing."`); purge note only at 100; `Denarii +100 DA` row present |

**S3 design observation (spec-conformant, not a defect):** a purge settles the meter to `60`, which is exactly the levy threshold, so the very next cycle's `+3` rent necessarily collects a levy. That follows the contract's `settle to 60` + `levy at >=60` rules; the owner should treat it as intended (it is noted in `impl-systems.md` under S3).

---

## 3. Conformance against the 8 accepted items

| Item | Status | Implementation evidence | Covering test / independent check |
| :-- | :-- | :-- | :-- |
| **S1** One audience per cycle | **Implemented** | `src/game/types.ts:2049`; `src/game/saveSystem.ts:1103`; guard `src/game/audienceEngine.ts:326-335`; stamp `:365` | `audienceEngine.test.ts:65` "one petition per cycle…", `:97` "the next cycle admits…"; `saveSystem.test.ts:1362`; S1-a/b/c/d |
| **S2** Cloned stock cannot be resold for profit | **Implemented** | `types.ts:527`; cap `src/game/beastLabEngine.ts:567,582`; trade refusal `:607`; provenance `:661` | `beastLabEngine.test.ts:120` "cloned war-stock cannot be resold for profit"; S2-a/b/c/d/e |
| **S3** Markus's judgement as a ledger | **Implemented** | `src/game/markusLedger.ts:22-51,79-97`; `types.ts:2100`; `saveSystem.ts:1077`; cycle tail `strategyEngine.ts:3813`; verdict wiring `missionPlannerEngine.ts:519-530` | `markusLedger.test.ts:40,46,51,60,84,92,98,113,120,132,145,150,162`; `missionPlannerEngine.test.ts:127`; `saveSystem.test.ts:1362`; S3-a…e |
| **U1** Shell truth + in-world voice | **Implemented, one verify-command discrepancy** | title `TitleScreen.tsx:59,120`; meta `index.html:7,9`; Codex `CodexView.tsx:898`; audience disable `CouncilView.tsx:194,762-766`; in-world error `PolityView.tsx:706` | No unit test; E2E blocked. Build contains `"A WORK OF DYSTOPIAN SATIRE"` and `"The Court Has Heard You"`. `grep -rn "Gemini" src/components` **fails** (see D1) |
| **U2** Rite of Consequence | **Implemented** | `src/components/RiteOfConsequence.tsx` (armed 500 ms, `firedRef`, focus trap, Esc/backdrop); wiring `App.tsx:1741,1774,1980,2009,3049-3060`; dose `HouseholdHubPanel.tsx:114,496` | No unit test; E2E blocked. Code-read: preview calls the same engine function; confirm is one-shot |
| **U3** Cycle ledger | **Implemented** | snapshot+digest `App.tsx:585-591`; pre-flight `:597-612`; overlays `:3063,3065-3077`; `CycleLedgerDigest.tsx:50-120,160-260` | No unit test; U3 digest smoke PASS; E2E blocked. `setCycleDigest` occurs only in `performAdvance` |
| **N1** Codex truth | **Implemented** | `docs/gameplay-complete-guide.md:161,166-173`; `docs/pets-and-beasts.md:88`; `docs/family-relationships.md:154`; `docs/servitude-and-the-slaver.md:160`; `docs/lore-doctrine-and-culture.md` (new Cursus/Curia/doctrine-only section); `docs/feature-overview-good-and-evil.md` narrowed claim; `DOCUMENTATION.md:57,96,119` | docs + parity suites 30/30; full suite includes them |
| **N2** Guide voice | **Implemented** | `docs/gameplay-complete-guide.md` Marginalia block; `docs/artwork-gallery.md` in-world instruction; no `Dinarii` remains in `docs/*.md` | docs suite PASS; `grep -rn "Dinarii" docs/*.md` → no matches |

### 3.1 U1 detail (the literal check fails)

- `grep -rn "Gemini" src/components` returns **12 hits across 3 files**: `PolityView.tsx:13,140,311,517,672,700,1623,1648` (type/import/prop/handler/comment), `CouncilView.tsx:209,1236,1332` (comments), `EnvoyDrawer.tsx:463` (Settings → Secrets, explicitly allowed).
- I found **no rendered vendor string** outside the Settings panel: every non-Envoy hit is an identifier, type name, or source comment; the visible headings are "Live Multi-Agent Collaboration (§4.4)" and "AI Doctrine & Mission Expander".
- The implementation log states the grep returns only EnvoyDrawer; that is inaccurate. The contract's *player-facing* acceptance is met; the contract's *verify command* is not. See D1.

### 3.2 U2 detail

- Preview path: `killSlave(campaign, id)`, `sellFamilyMember(campaign, kind, id)`, `terminateUnfitHeir(...)`, `terminateUnfitLineage(...)`, `consumeSubstance(...)` — the same function and arguments the confirm path uses.
- Confirm path: `RiteOfConsequence` refuses until `armed` (500 ms) and sets `firedRef.current = true` before `onConfirm()`, so a double click/Enter before re-render cannot fire twice; `App.tsx:3056-3059` clears the prompt then executes the stored callback.
- Cancel/Esc/backdrop only clear the prompt. No engine edits were needed (all functions already pure).
- Caveat D3: two confirm callbacks close over the captured `campaign` rather than a functional `prev`.

### 3.3 U3 detail

- Digest fires only from `performAdvance` (`App.tsx:591`); the three Advance Cycle entry points all route through `advanceCycle` (`:1453,:2421,:2673`), and pre-flight confirm calls `performAdvance` (`:3067-3069`). `setCycleDigest` is not used elsewhere.
- Suspicion is qualitative **inside the digest** (band words) and Markus standing uses `markusStandingTier` + `markusPurgeImminent` only (`CycleLedgerDigest.tsx:4-5,57-58,107-111`); no raw displeasure is rendered.
- Conflict D2: other pre-existing panels still print the raw suspicion number (see Defects).

---

## 4. Docs and parity

| Check | Result | Evidence |
| :-- | :-- | :-- |
| Audience cadence documented | **PASS** | `docs/gameplay-complete-guide.md:161` ("One petition per cycle… no ruling, no Denarii and no Dominance"); `DOCUMENTATION.md:57,96` |
| Clone cap + trade refusal documented | **PASS** | `docs/pets-and-beasts.md:88` ("resells for at most **`200 DA`**… no foreign court will trade for it; a clone of a clone keeps the founding beast's identity") |
| Markus rent/levy/purge documented | **PASS** | `docs/gameplay-complete-guide.md:166-173` (rent +3, levy 60/40 DA/+5, purge 100/+10/−5/settle 60, no ending; tiers and bands) |
| Rite documented | **PASS** | `docs/family-relationships.md:154`; `docs/servitude-and-the-slaver.md:160` |
| Denarii policy | **PASS** | no `Dinarii` in `docs/*.md`; first use is *Denarius Atlantis (DA)* (`gameplay-complete-guide.md:179`); UI strings use Denarii/DA |
| Two new parity rows are real | **PASS** | `src/game/docParityRegistry.ts:127` (`cloned-beast-resale-cap`), `:134` (`markus-chancery-due`); `docParityRegistry.test.ts:108` regex-pins `CLONED_BEAST_RESALE_CAP = 200` and `cloneOf`; `:113` asserts every `markusLedger` constant (3/60/40/5/100/10/5); docs suite 30/30 |
| Guide claims match shipped code | **PASS** (spot-checked) | 8 claims re-read against code: rental, levy write-down, purge fallback, clone cap, trade refusal, audience cadence, tier bands, suspicion bands |

One low-severity vocabulary mismatch: the docs call the after-action report the **Chancery's Ledger**, while the overlay kicker reads *"Chancery of Markus Vellus · Ledger"* and the heading *"Cycle N Settled"* (`CycleLedgerDigest.tsx:165,172`). See D6.

---

## 5. Tree audit

**Before verification:** 42 modified paths + 8 untracked entries.
**After verification:** same 42 modified + 8 untracked + this report only. `dist/` is ignored (build left no status entries). No scratch file in the repo (scripts stayed in `/tmp`).

| Check | Result | Evidence |
| :-- | :-- | :-- |
| No commit made | **PASS** | `git log --oneline -1` → `4145777 feat: add artwork gallery…` (unchanged) |
| Pre-existing 16 modified files intact | **PASS** (presence + feature anchors) | all 16 still `M`; aether feature intact: `WarTableView.tsx:5 import { projectAetherCycle }`, `src/game/aetherCycle.ts` + test present, `financeEngine.ts` diff still carries the aether work (`grep ether` → 14 lines), `docs/finance-engine.md` retains aether text (24 hits) |
| Sprint paths attributable | **PASS** | systems: `audienceEngine(.test)`, `beastLabEngine(.test)`, `demoWalkthrough`, `missionPlannerEngine(.test)`, `saveSystem(.test)`, `types`, `strategyEngine` (2 lines), `markusLedger(.test)`; UI: `App`, `TitleScreen`, `CodexView`, `CouncilView`, `PolityView`, `HouseholdHubPanel`, `SwarmCommandPanel`, `index.html`, two new components; narrative: 8 guides + `DOCUMENTATION.md` + `docParityRegistry(.test)`; plus the 16 pre-existing files |
| No unexpected path | **PASS** | no `server.ts`, no `docs.test.ts`, no `package*.json`, no `tests/e2e/*` added by the sprint (tier2/3 are pre-existing modifications) |
| No new dependencies | **PASS** | `git diff package.json package-lock.json bun.lock` empty |
| No scratch files | **PASS** | untracked list is only `.agent-teams/`, the sprint report directory, `aetherCycle(.test)`, `markusLedger(.test)`, `CycleLedgerDigest.tsx`, `RiteOfConsequence.tsx` |

Byte-level preservation of the pre-existing 16 cannot be proven without a pre-sprint snapshot; no revert/delete signal was found and the aether consumers/anchors are intact.

---

## 6. Defects

| ID | Severity | Defect | Evidence | Required action |
| :-- | :-- | :-- | :-- | :-- |
| **D1** | Low (verification-protocol fail) | U1's verify command does not pass: 12 `Gemini` hits remain in 3 component files, and `impl-ui.md` claims only EnvoyDrawer. Player-facing copy is clean. | `src/components/PolityView.tsx:13,140,311,517,672,700,1623,1648`; `CouncilView.tsx:209,1236,1332`; allowed `EnvoyDrawer.tsx:463` | Either amend the criterion to "no **rendered** vendor name" and record the identifier exceptions, or scrub the identifiers/comments. Correct the impl-log claim. |
| **D2** | Medium (contract inconsistency) | The raw `imperialSuspicion` number is still rendered in two pre-existing panels, contradicting backlog §2.1 ("the exact number stays hidden… No HUD number") and captain decision 9. The U3 digest itself is qualitative. | `src/components/ImperatorDispositionPanel.tsx:118`; `PolityView.tsx:1318,1393` | Either scrub/replace with the same qualitative bands (preferred, consistent with U3) or record an explicit exception in the backlog before sign-off. |
| **D3** | Low | Two rite confirm callbacks apply against the captured `campaign`, not a functional `prev`; overlays block known mutation paths today, but the guarantee is not structural. | `src/App.tsx:1786` (`sellFamilyMember(campaign, …)`); `src/components/HouseholdHubPanel.tsx:130` (`consumeSubstance(campaign, …)`) | Convert to `setCampaign(prev => …)` like the kill/terminate handlers. |
| **D4** | Low | A corrupt save with finite `cycle: 0` keeps 0 (`finiteNumber(value, 1)` returns 0), and the S1 guard then blocks the first audience until the cycle advances. | `src/game/saveSystem.ts:378`; `src/game/audienceEngine.ts:326-330` | Clamp `cycle` to `>= 1` in the normalizer (defence in depth). |
| **D5** | Info | Purge settles to 60, the levy threshold, so the next cycle always levies. Spec-conformant; flagged so it is a decision, not an accident. | `src/game/markusLedger.ts:51,84-86` | Document as intended; no change required. |
| **D6** | Low | Vocabulary mismatch: docs say "Chancery's Ledger"; the digest kicker says "Chancery of Markus Vellus · Ledger" and "Cycle N Settled". | `docs/gameplay-complete-guide.md:173` vs `CycleLedgerDigest.tsx:165,172` | Align the UI label to the documented term (or vice versa) in the next copy pass. |
| **D7** | Low (test debt) | No automated test covers U1/U2/U3 component behaviour; `diffConsequences` and `buildCycleDigest` are pure and testable, and E2E is unavailable. | no `src/game/*.test.ts` for these; E2E blocked | Add one pure-function test for `buildCycleDigest` and one for `diffConsequences` next sprint. |

No defect was found in S1, S2 or S3. All four independent numeric reproductions pass, and the systems tests target the exact acceptance criteria.

---

## 7. Not verified

- **Browser/UI behaviour** (title layout, rite focus trap, digest overlay, audience-disabled state, global shortcuts) — code-reviewed only; E2E blocked by the environment (see §1.1). No screenshot pass was possible.
- **Live LLM routes** — deliberately not called; not needed for these items.
- **Full 25-cycle mission-verdict interplay** — I verified the wiring and the 25-cycle ledger run, but random news-mission grading across 25 cycles was not exercised end-to-end (no mission fixture).
- **Byte-level preservation** of the pre-existing 16 files — only feature-anchor and absence-of-revert checks were possible.

## 8. Verdict

**Gates:** lint PASS, 911/911 tests PASS, build PASS. E2E FAIL for environment reasons only (confirmed twice, before any page evaluation; Chrome cannot create its headless user-data dir).

**Conformance:** all 8 accepted items are implemented and wired; S1/S2/S3 and N1/N2 meet their contracts with passing tests and independent numeric proofs. U1 and U3 meet their player-facing intent but carry the two discrepancies below.

**Blockers for review:** none in S1/S2/S3. Before declaring the sprint fully conformant:
1. **D2 (medium)** — resolve the numeric-suspicion contradiction (fix or explicitly except) because it contradicts a recorded design resolution.
2. **D1 (low)** — correct the U1 verify claim (grep) and the impl log, or amend the criterion wording.

Everything else is low-severity follow-up. Recommendation: **pass the systems/narrative work; pass U1/U2/U3 conditionally on D1+D2**, rather than a blanket sign-off.

---

## Appendix — commands and artifacts

```
npm run lint                                                        # exit 0
npm test                                                            # tests 911, pass 911, fail 0
npm run build                                                       # exit 0, chunk-size warning only
node tests/e2e/run-e2e.mjs --tier=1 --swiftshader                   # exit 1, CDP closed at Runtime.enable
node tests/e2e/run-e2e.mjs --tier=1 --filter=T1-F01 --swiftshader   # exit 1, identical, 0 tests selected
./node_modules/.bin/tsx --test src/game/docs.test.ts src/game/docParityRegistry.test.ts   # 30/30
./node_modules/.bin/tsx --test src/game/{audienceEngine,beastLabEngine,markusLedger,missionPlannerEngine}.test.ts  # 41/41
./node_modules/.bin/tsx /tmp/verify_core.ts                         # S1/S2/S3: 17 PASS, 1 wrong self-assertion (corrected by design note)
./node_modules/.bin/tsx /tmp/verify_extra.ts                        # levy precision + U3 digest: 7/7 PASS
git status --porcelain; git log --oneline -1                        # 50 entries; 4145777
grep -rn "Gemini" src/components                                    # 12 hits, 3 files (D1)
grep -rn "Dinarii" docs/*.md                                        # no matches
```

The one "failure" in the first script run was my own assertion that a post-purge step would add rent only; the engine correctly levies again (meter 60 + 3 → levy), which is spec-conformant and is recorded as D5.

---

## Addendum — post-fix re-check (review round 1, 2026-12-13)

The original verdict above is preserved. This addendum records the state of D1 and D2 after the fixes, corrects one stale peer figure, and does not reopen the rest of the report.

**(a) Suspicion legibility (D2 resolved).** The three former numeric sites now call the single helper `src/components/suspicionBand.ts` (quiet `<25`, watchful `25–59`, hostile `>=60`; words only, no digits): `ImperatorDispositionPanel.tsx:119`, `PolityView.tsx:1319` and `:1395`, plus the digest at `CycleLedgerDigest.tsx:96-97`. `grep -rn "imperialSuspicion" src/components` now shows only those helper calls and the digest snapshot capture — no numeric interpolation remains. PASS.

**(b) Suite and parity rows (unchanged).** `npm test` → `tests 911`, `pass 911`, `fail 0` (~3.1 s). Both rows remain present: `src/game/docParityRegistry.ts:127` (`cloned-beast-resale-cap`) and `:134` (`markus-chancery-due`); the focused docs/parity suite is 30/30. PASS.

**(c) Rendered vendor text (D1 resolved as written).** `grep -rn "Gemini" src/components` still matches import identifiers, prop/type names, handler names and source comments in `PolityView`/`CouncilView` (for example `onApplyGeminiCollab`, `GeminiCollabPayload`, and comments) — permitted by the amended criterion. A rendered-text and attribute scan (`>…Gemini`, `Gemini…<`, and `aria-label|title|placeholder|alt` containing `Gemini`) matches only `EnvoyDrawer.tsx:463`, the permitted Settings → Secrets sentence. No player-facing vendor name remains outside Settings. PASS.

**(d) Stale peer figure.** `impl-ui.md` reports 909/909; that figure was already stale when written (it predates N1's two parity tests). The current, post-fix suite is **911/911**, matching `impl-narrative.md` and this report.

Effect on this report's defects: **D1 and D2 are resolved** for review round 1. D3–D7 remain open exactly as recorded above and were not part of this re-check.
