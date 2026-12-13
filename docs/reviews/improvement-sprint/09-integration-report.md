# 09 — Integration Report: Expert-Panel Improvement Sprint

**Integrator:** design architect (author of `06-improvement-backlog.md`; implemented and reviewed none of the shipped code)
**Status:** **PASS on code, coherence and tree integrity.** **UI browser verification remains NOT VERIFIED** — the only E2E tier is environment-blocked (see §4). The sprint is shippable on the gates below with the residual risks in §7; it is not a blanket claim that a human has seen the UI in a browser.
**Tree:** HEAD `4145777` unchanged · 44 tracked modifications + 9 untracked entries · nothing committed, stashed or reset.

---

## 1. What the sprint delivered, item by item

### S1 — One Imperial Audience per cycle (RT-1, P0)
**Before:** every audience request paid out again; 12 zero-cost clicks in cycle 1 took a citizen to `hegemon` (reproduced live by the red team).
**After:** the court hears one petition per cycle. A second seal is a briefing-only no-op; the seal stamps the cycle.
**Anchors:** `src/game/types.ts:2049` (`lastAudienceCycle`), `src/game/saveSystem.ts:1103` (exhaustive normalizer entry), `src/game/audienceEngine.ts:326-335` (guard before arithmetic), `:365` (stamp), `src/game/audienceEngine.test.ts:65,97`, `src/game/demoWalkthrough.ts` (tour now demonstrates the rule instead of silently tripling).
**Did not shrink.** The engine guard, the save default, the demo fix and the guide hand-off all shipped. The UI disable is U1.

### S2 — Cloned war-stock cannot be resold for profit (RT-2, P1)
**Before:** `cloneBeast` (200 DA + 60 energy) then `sellBeast` paid 664 DA for a Colchian Drake — +464 DA per iteration.
**After:** clones carry provenance; resale is capped at 200 DA; foreign courts refuse vat-stock; clone-of-a-clone keeps the founding id.
**Anchors:** `src/game/types.ts:527` (`cloneOf`), `src/game/beastLabEngine.ts:567,582` (cap), `:607` (trade refusal), `:661` (provenance), `src/game/beastLabEngine.test.ts:120`.
**Residual:** beasts cloned before the change lack `cloneOf` and are grandfathered (documented in `impl-systems.md`; not in the guide).

### S3 — The Chancery's Due (04-F1 + 04-F2, P0)
**Before:** the takeover was a free upgrade that removed the only ordinary loss condition; Markus's graded verdict was computed and discarded; his reaction was printed as text.
**After:** a 0–100 displeasure ledger: `+3`/cycle while he holds the seat, `−6/+2/+8` for approved/neutral/disapproved plans, levy at 60 (`40 DA`, `+5` suspicion, settles 40), purge at 100 (lowest-loyalty agent removed, `+10` suspicion, `−5` dominance, settles 60), one event per cycle, no new ending. The intended companion-seat lock is untouched.
**Anchors:** `src/game/markusLedger.ts:22-51,79-97`, `src/game/types.ts:2100`, `src/game/saveSystem.ts:1077`, `src/game/strategyEngine.ts:3813` (after ending evaluation), `src/game/missionPlannerEngine.ts:519-530`, `src/game/markusLedger.test.ts` (12 cases), integration test `src/game/redTeamOverhaul.test.ts` stays green.
**Did not shrink.** Purge roster cleanup (swarms, accusations, spouse state) was added beyond the contract's literal wording and is the right call.

### U1 — The shell tells the truth and speaks in-world (05-N1 + 03-F2, 05-N2, P0)
**Before:** the title screen sold the setting as a straight power fantasy; satire lived only inside the opt-in Codex; provider product names spoke in the fiction; the audience form could be re-submitted after the engine began refusing it.
**After:** title epigraph (`TitleScreen.tsx:51`) plus the plain line *"A work of dystopian satire — the Imperium is the warning, not the ideal"* (`:59`) and the footer declaration; `index.html:7,9` meta/og descriptions say dystopian-satire; no rendered vendor name outside Settings; “Dinarii” gone from player copy; the audience control disables as “The Court Has Heard You” with a reason (`CouncilView.tsx:194,762-766`); provider detail lives only in `EnvoyDrawer.tsx:463`.
**Anchors:** as listed; `CodexView.tsx:898`; `PolityView.tsx:706`.
**Process note:** the original verify command (`grep -rn "Gemini" src/components`) still matches identifiers, props, handlers and comments. The criterion was amended to *rendered text*, and I independently confirmed the only rendered occurrence is the Settings panel. The impl log's first claim that the grep returned only EnvoyDrawer was inaccurate and was corrected.

### U2 — Rite of Consequence for irreversible acts (03-F1, P0)
**Before:** Kill slave, Sell heir/spouse, Terminate heir, Purge lineage and Dose ran on the first click, with autosave behind them.
**After:** a two-step rite (armed after 500 ms, focus-trapped, Esc/backdrop/unarmed confirm inert, one-shot `firedRef`) that names who departs, prices the immediate deltas by **simulating the real pure engine action on a copy**, and names any *Debitum Cruentum* it files by severity and due cycle.
**Anchors:** `src/components/RiteOfConsequence.tsx:42-90,100-109`; wiring `src/App.tsx:1741,1774,1980,2009,3049-3060`; `src/components/HouseholdHubPanel.tsx:114,496`.
**Did not shrink.** The r1 review found the debt consequence missing; the repair added it and was verified in r2 (probe table) and narrative r2.

### U3 — The cycle ledger (03-F11, 03-F6, P1)
**Before:** Advance Cycle applied a 14-stage pipeline with no preview and no report beyond a debt toast.
**After:** a pre-flight warning when `tyranny ≥ 25` or a blood-debt is due, then a “Chancery's Ledger · Imperial Cycle” digest of only changed values; suspicion is banded (`quiet/watchful/hostile`) through one shared helper, never numeric; Markus standing is tier prose plus a purge-imminent flag, never a number.
**Anchors:** `src/App.tsx:585-591,597-612,3063,3065-3077`; `src/components/CycleLedgerDigest.tsx:96-97,160-260`; `src/components/suspicionBand.ts:11-17`; the three former numeric sites now call it (`ImperatorDispositionPanel.tsx:119`, `PolityView.tsx:1319,1395`).
**Did not shrink.** r1 flagged raw suspicion elsewhere (D2) and a vocabulary mismatch (D6); both are resolved in the final tree.

### N1 — The Codex tells the truth (P0)
**Before:** the ladder was named in the UI and undefined in the Codex; §2.7/§2.8 promised unshipped vetoes; dispositions were credited with refusals/courtship/volunteers that no code path performs; the audience, clone cap and Markus ledger were undocumented; three borrowed Latin maxims were presented as Roman heritage.
**After:** one definition of *Cursus Honorum* with the abolition of the magistracies and the Curia vocabulary; §2.7/§2.8 labelled doctrine-only; the dispositions claim narrowed to the briefing line; the annexation gloss; all six hand-offs (audience cadence, clone cap, Chancery's Due, rite, digest vocabulary, Denarii) written; two real parity rows; `DOCUMENTATION.md` updated.
**Anchors:** `docs/lore-doctrine-and-culture.md` (new ladder section), `docs/gameplay-complete-guide.md:161,166-173,179`, `docs/pets-and-beasts.md:88`, `docs/family-relationships.md:154`, `docs/servitude-and-the-slaver.md:160`, `docs/feature-overview-good-and-evil.md:28`, `DOCUMENTATION.md:57,96,119`, `src/game/docParityRegistry.ts:127,134`, `src/game/docParityRegistry.test.ts:108,113`.
**Did not shrink.** r1 found eight defects (false debt claim, non-existent archetype, misplaced standing readout, purge fallback, currency gloss, historical imprecision, overstated warning, parity note overreach); all eight were repaired and re-reviewed to PASS.

### N2 — The guides speak in the archive's voice (P1)
**Before:** body prose carried `deriveProgressionStage`, DOM gating and click-paths; “Click any plate…”; “Dinarii”.
**After:** engineering truth moved into labelled `> *Marginalia (mechanical):*` blocks; the artwork instruction is in-world; no `Dinarii` remains in `docs/*.md`; first use of the currency is glossed.
**Anchors:** `docs/gameplay-complete-guide.md:44` (gloss), stage/office marginalia; `docs/artwork-gallery.md:7`.

**Shrinkage verdict:** none of the eight accepted items quietly shrank. Two were enlarged by review and repair (U2's debt line, S3's roster cleanup), and two process artefacts were corrected (U1's verify claim, U3's tier vocabulary).

---

## 2. Coherence checks

| Claim to verify | Result | Evidence |
| :--- | :--- | :--- |
| Every shipped behaviour is described truthfully in the guides | **PASS** | narrative r2 re-sampled claims; I re-checked the audience cadence, clone cap, rent/levy/purge numbers, rite debt line and suspicion bands against code |
| Rite names severity and due cycle | **PASS** | `RiteOfConsequence.tsx:100-109` reads `atrocityDebts` and prints kind/severity/due cycle; guide `servitude:160` matches |
| Envoy header/loading/failover in-world, provider detail only in Settings | **PASS** | `EnvoyDrawer.tsx:323` (`· The Envoy attends`), `:645-646` (oracle loading), `:229-230,262-263` (`a second oracle takes up the dispatch`); provider sentence only at `:463` |
| Audience suffix “· in Audience” | **PASS** | `CouncilView.tsx:780` |
| Suspicion banded everywhere, never numeric | **PASS** | `suspicionBand` used at all four render sites; no numeric interpolation remains |
| “Chancery's Ledger” naming matches the Codex | **PASS** | digest kicker `CycleLedgerDigest.tsx:165`; guide `gameplay:173` |
| No cross-surface contradiction | **PASS for the sprint's mechanisms** | r3's only residual is “Google Maps Sources”, judged external attribution; narrative r2's two notes are copy-level |

---

## 3. Deferred items stayed deferred

Verified absent from the final tree: **census** (0 hits in `src/`), **Chancery's Due ending** (`markusLedger` only reads `endingReached`; sets none), **dispositions wiring** (`npcDisposition.ts` untouched; doc narrowed), **race seed** (`raceEngine.ts` untouched), **server hardening** (`server.ts` untouched), **Latin/N9 polish** (no `latinTitle` edits in `polityEngine.ts`), **doom clock** (no such system). The pre-existing aether feature is intact: `src/game/aetherCycle.ts` + test present, `WarTableView.tsx:5` still imports `projectAetherCycle`, `financeEngine.ts` retains its aether work.

---

## 4. Final gates (run by the integrator on this tree)

| # | Command | Exit | Result |
| :-- | :--- | :--: | :--- |
| 1 | `npm run lint` | 0 | **PASS** — no diagnostics |
| 2 | `npm test` | 0 | **PASS** — `tests 911 / pass 911 / fail 0 / skipped 0`, ~2.9 s |
| 3 | `npm run build` | 0 | **PASS** — built in 439 ms; only the pre-existing >500 kB chunk warning |
| 4 | `./node_modules/.bin/tsx --test src/game/docs.test.ts src/game/docParityRegistry.test.ts` | 0 | **PASS** — 30/30 |
| 5 | `node tests/e2e/run-e2e.mjs --tier=1 --swiftshader` | **1** | **NOT VERIFIED — environment block.** `CDP WebSocket closed while waiting for Runtime.enable (#1)`; Chrome cannot create its headless user-data directory. Reproduced by the verifier and by me; no page script executes before the failure, so it is not a regression signal — and it is not a UI pass either. |

Test integrity: every sprint test diff is **additive** (178 insertions across the five sprint test files: `audienceEngine`, `beastLabEngine`, `docParityRegistry`, `missionPlannerEngine`, `saveSystem`; the sixth changed test file, `financeEngine.test.ts`, belongs to the pre-existing aether work). The one edited fixture in `audienceEngine.test.ts` adds two cycle-advance lines because the new rule makes the old single-cycle fixture illegal, and keeps all original assertions. No test deleted, skipped, weakened or made vacuous. The two new parity rows assert real engine constants: `CLONED_BEAST_RESALE_CAP = 200` + `cloneOf` by source regex, and twelve `markusLedger` constants by import (`docParityRegistry.test.ts:108,113`).

---

## 5. Tree audit

| Check | Result | Evidence |
| :--- | :--- | :--- |
| HEAD unchanged | **PASS** | `4145777` (same as sprint start) |
| No commits / stashes | **PASS** | `git stash list` empty; no commit added |
| Pre-existing aether work intact | **PASS** | `aetherCycle.ts` + test present; `WarTableView.tsx:5` import; `financeEngine.ts` aether code; `docs/finance-engine.md` aether text; no revert/delete signal |
| Every modified path attributable | **PASS** | 16 pre-existing paths still modified; sprint adds 7 components + `index.html` + 8 docs/`DOCUMENTATION.md` + 9 game files + 2 new components + `suspicionBand.ts` + `markusLedger.ts`/test |
| Scope violations | **PASS** | no `server.ts`, no `package*.json`/locks, no `docs.test.ts`, no `tests/e2e/*` edits by the sprint; `index.html` is the single recorded exception (meta only) |
| No scratch files | **PASS** | untracked list = `.agent-teams/`, the sprint report dir, aether files, and sprint-source files only; verifier/reviewer scripts stayed in `/tmp` |
| No new dependencies | **PASS** | `git diff package.json package-lock.json bun.lock` empty |
| Verification-report drift explained | **PASS (noted)** | the report counted 42 modified / 8 untracked; the final tree has 44 / 9 because the UI repair rounds after the report added `EnvoyDrawer.tsx`, `ImperatorDispositionPanel.tsx` and `suspicionBand.ts`. Those were reviewed in UI r2/r3; the gates above cover the final tree. |

Byte-level proof that the pre-existing files were not reverted is impossible without a pre-sprint snapshot; feature anchors and absence-of-revert checks are intact.

---

## 6. Review outcome

- **SYSTEMS:** PASS, no blocking findings (r1).
- **UI:** needs_revision → needs_revision → **PASS** (r1/r2/r3). Blockers were provider labels in the Envoy drawer outside Settings and a missed dynamic path; both closed.
- **NARRATIVE:** needs_revision → **PASS** (r1/r2). Eight findings, all repaired and re-sampled.

I re-ran the gates myself rather than trusting the review rounds, and spot-checked each review's load-bearing claim.

---

## 7. Residual risks and honest gaps

1. **No browser verification (medium, unavoidable here).** E2E is environment-blocked and there are zero component tests. U1/U2/U3 are code-reviewed only; overlay geometry, focus behaviour and the title layout have not been seen running. **This is the largest gap in the sprint.**
2. **D4 — cycle-0 corrupted save (low, open).** `saveSystem.ts:378` uses `finiteNumber(value, 1)`, which preserves an explicit `0`; the S1 guard then blocks the first audience until the cycle advances. A `Math.max(1, …)` is the one-line fix; not shipped.
3. **D5 — purge settles at 60, the levy threshold (info, intended).** The next cycle's rent necessarily levies. Spec-conformant; documented in `impl-systems.md`; worth a one-line Codex clarification, not a code change.
4. **D7 — test debt (low, open).** `buildCycleDigest` and `diffConsequences` are pure and untested; U2/U3 have no automated coverage.
5. **D3 — captured-state confirm (closed in the final tree, untested).** The two cited sites now read current state (`App.tsx` functional updater; `HouseholdHubPanel.tsx:137` `campaignRef.current`). No test guards the guarantee.
6. **Legacy clones (low).** Pre-change clones without `cloneOf` still sell at the old price; documented in logs, not the guide.
7. **Process weakness.** U1's original verify command was unachievable and was amended to “rendered text” after the fact. The player-facing claim holds, but the criterion moved post hoc — the lesson is to write UI acceptance around rendered output from the start.
8. **E2E environment.** Chrome cannot create its headless user-data directory on this machine; this will mask UI regressions until fixed.
9. **External attribution.** “Google Maps Sources” remains visible outside Settings, judged external attribution by UI r3; a stricter owner can rename it.
10. **Pre-existing 16 files.** Presence and anchors verified; byte-identity cannot be proven.

**Open blocking defects: none.** No review returned a blocking finding; the defects above are low/info or unverifiable-environment.

---

## 8. Next sprint, re-ranked with what this sprint learned

1. **RT-4 — loopback bind + per-IP LLM token bucket + loopback-only `/api/llm-config`** (S). Unchanged #1: with live keys configured, any LAN peer can spend the operator's quota.
2. **O2 — census** (M). The status-vs-honesty mechanic the thesis has been missing; now unblocked by the truth-telling Codex.
3. **RT-3 — per-race seed + one race per cycle** (M). The last known money printer; the deterministic-race decision can now be made against a document that no longer markets it as bounded gambling.
4. **O6 — damnatio memoriae** (S–M). Reuses deeds/chronicle/Witness Chain; the archive's hypocrisy made playable.
5. **UI verification debt — `buildCycleDigest`/`diffConsequences` unit tests + fix the headless-Chrome user-data dir** (S). Promoted from “nice to have” because this sprint shipped ~1,900 lines of UI with no automated UI coverage.

Carry-over: **O1 annona** and **04-F4 favors at the ballot** (decision already locked) are the first items of the following sprint.

---

## 9. Sign-off

**Code, coherence, documentation and tree integrity: PASS.** All eight accepted items are present and none shrank; deferred work stayed deferred; the pre-existing feature is intact; no test was weakened; the build and the 911-test suite are green.

**UI in a browser: NOT VERIFIED** (E2E environment block), so the sprint is approved for merge as code with that explicit caveat, not as a visually validated release. The next action before any public build is to run the E2E suite on a machine where headless Chrome can create its user-data directory.

*This report is the only file written by the integrator. No product code was modified.*
