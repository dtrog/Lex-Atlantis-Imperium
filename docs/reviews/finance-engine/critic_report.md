# Stage 7 Critic Review — finance-engine.md

**Target:** `docs/finance-engine.md` · FeatureRange 1..End

| Reviewer | Status |
| :--- | :--- |
| `egm-design` | Completed; full output below, verbatim. |
| `egm-structural` | Completed; full output below, verbatim. |
| `egm-style` | Completed; full output below, verbatim. |

---

## egm-structural (verbatim)

Structural Review — /Users/damientrog/antigravity/Lex-Atlantis-Imperium/docs/finance-engine.md
Mode: REVIEW. Scope: full document (lines 1–256). Standard: feature-spec-standard.md.

FINDINGS

1. Severity: Nit
Affected Scope: /Users/damientrog/antigravity/Lex-Atlantis-Imperium/docs/finance-engine.md lines 92–93 (Section II, "Five Power-Plant Tiers" table).
Discrepancy Description & Rationale: The final table row (`Singularity Spire`) is followed immediately by the `- **Output Multipliers...` bullet with no blank line. A repo-wide scan of docs/*.md found this table-then-list adjacency only in this file; every other table in this document is blank-line separated from adjacent blocks. This is an MD058-style "tables should be surrounded by blank lines" style deviation. It does not break rendering: the in-game renderer in DocMarkdown.tsx ends the table at the first non-pipe line and then parses the list, and GFM also renders it correctly. Cosmetic only.

2. Severity: Nit (cross-reference consistency; not a heading-hierarchy or layout defect)
Affected Scope: line 76 (Section II H2) and line 251 (Section VIII provenance row).
Discrepancy Description & Rationale: The H2 attributes "The Five-Tier Energy Grid & Five-Year Plans" to `diplomacyEngine.ts`, but the Five-Year Plan API is implemented in `src/game/strategyEngine.ts` — `startFiveYearPlan` (line 967), `completeFiveYearPlan` (line 990), and `investInFiveYearPlan` (line 1034). The Section VIII provenance table correctly assigns "Five-Year Plans" to `src/game/strategyEngine.ts` and `src/game/familySale.ts`, so the heading contradicts the document's own traceability table. The other functions named in the section are correctly in `diplomacyEngine.ts` (`expandPowerPlant`, `researchTech`, `accrueEnergy`, `exchangeEnergy`, `exchangeTech`). Recommend narrowing the parenthetical to the energy-grid/tech portion, or naming both files. If source-attribution accuracy is in scope for the technical reviewer, that reviewer may weight this higher.

No Blocker or Major findings.

VERIFIED PASSES

Heading hierarchy: exactly one H1 (line 1); eight H2s numbered I–VIII sequentially (lines 13, 76, 102, 131, 157, 170, 233, 243); six H3s, all nested under H2s and numbered 1–3 under Sections I and VI (lines 27, 42, 70, 177, 196, 211); no skipped levels, no H4+, no orphaned headings.

Tables: 12 tables (lines 17–21, 30–38, 60–66, 86–92, 106–111, 113–125, 137–148, 161–166, 179–189, 198–205, 214–219, 245–253), each with a header row, delimiter row, and consistent column counts; no malformed borders or stray pipes.

Code blocks: five fenced `text` blocks (lines 44–58 and 221–223), all balanced and blank-line separated.

Lists: consistent `-` markers throughout; the only boundary-spacing defect is finding 1.

Images: all 10 embedded relative paths resolve under /Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/assets/images/ (lines 7, 68, 78, 98, 133, 153, 159, 172, 194, 225); all are unique within the document and all carry alt text.

Links: the inline family-relationships link (line 71) and all five See also links (line 255) resolve to existing files under /Users/damientrog/antigravity/Lex-Atlantis-Imperium/docs/; the code-styled link-text plus relative-href pattern matches the sibling guides; no self-link.

Section ordering: I–VIII are ordered logically and the document ends with the house-standard "Archival Provenance & Cross-References" table and See also tail, matching docs/gameplay-complete-guide.md and docs/feature-overview-good-and-evil.md.

Master index: /Users/damientrog/antigravity/Lex-Atlantis-Imperium/DOCUMENTATION.md lists docs/finance-engine.md in Archive Band IV (line 72).

Structural invariants: the target statically satisfies the checks in /Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/docs.test.ts (single H1, valid doc refs, valid/unique images, no forbidden boilerplate or legacy references). Tests were not executed (read-only review).

Provenance paths: every referenced src/game and src/components file in Section VIII exists; engine-to-section attributions were spot-checked and are correct apart from finding 2.

TEMPLATE COMPLIANCE

The feature-spec-standard defines no mandatory heading template; its content requirements (Problem Statement, Goals & Non-Goals, Proposed Architecture, Alternatives Considered, Risks & Mitigations) are scoped to pre-implementation specifications. As an as-built published Codex guide, this document is not obligated to include those sections, so their absence is not a finding. It instead follows the established sibling-guide structure: single H1, Roman-numbered H2 sections, optional numbered H3 sections, final provenance table, and See also line. If the orchestrator intends literal feature-spec compliance, that is a genre mismatch rather than a structural defect.

PATHS READ

- /Users/damientrog/.claude/plugins/cache/egm/egm/0.2.0/agents/structural.md
- /Users/damientrog/.claude/plugins/cache/egm/egm/0.2.0/resources/document_standards/feature-spec-standard.md
- /Users/damientrog/antigravity/Lex-Atlantis-Imperium/docs/finance-engine.md (full)
- /Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/docs.test.ts (full)
- /Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/components/DocMarkdown.tsx (full)
- /Users/damientrog/antigravity/Lex-Atlantis-Imperium/DOCUMENTATION.md (lines 1–100)
- /Users/damientrog/antigravity/Lex-Atlantis-Imperium/docs/gameplay-complete-guide.md (headings and tail)
- /Users/damientrog/antigravity/Lex-Atlantis-Imperium/docs/feature-overview-good-and-evil.md (headings and tail)
- /Users/damientrog/antigravity/Lex-Atlantis-Imperium/docs/arena-breeding-gambling.md (headings and samples)
- /Users/damientrog/antigravity/Lex-Atlantis-Imperium/docs/artwork-gallery.md (targeted entries)
- Targeted Grep verification in /Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/financeEngine.ts, diplomacyEngine.ts, strategyEngine.ts, psychwarEngine.ts, imperialMissionEngine.ts, missionPlannerEngine.ts, infrastructureThreats.ts, optimizedCodex.ts, plus file-existence Globs for the remaining referenced sources and tests.

---

## egm-design (verbatim)

Reviewed the full target (`docs/finance-engine.md`, lines 1-256) against the persona, the Feature Specification Standard, and the live engines/UI. No files were modified.

VERDICT: No Blocker. Nine Major findings, eight Nits. The document is formula-rich and often accurate at the constant level, but as an as-built system reference it misdescribes the live Five-Year Plan loop, two Wunderwaffe effects, the AMS display surface, and the mission/purse boundary. Its ownership map and drift guards are not maintainable.

STANDARD APPLICABILITY: The Alternatives Rule (`feature-spec-standard.md:13-21`) is not meaningful for an as-built reference; I did not score its absence as a failure. The applicable core (fresh reader can confirm scope, behavior, trade-offs, limits) is not met because there is no scope/non-goals or known-limits section (finding 8).

FINDINGS

1. [Major] Five-Year Plan paragraph describes a test-only path, not the live loop.
Affected scope: `docs/finance-engine.md:95`, `:135`; `src/game/strategyEngine.ts:339-356, 462, 967-987, 990-1031, 1034-1070`; `src/components/WarTableView.tsx:739-795`; `src/App.tsx:2504-2507`.
Finding: The manual says "Starting a plan costs a 200 DA fee" and "each cycle you may invest 1-10 Promethium/Aether units", but every campaign starts with both plans already drafted for free (`createInitialCampaign`, `strategyEngine.ts:339-356, 462`), and `startFiveYearPlan` (the 200 DA fee) has no UI call site; the only references are the engine and `energyInfrastructure.test.ts:20`. Investment clamps the argument to 1-10 per call, not per cycle (`strategyEngine.ts:1034-1055`); the UI offers +1/+5 buttons that can be clicked repeatedly (`WarTableView.tsx:774-789`), and `characterProgression.test.ts:276-285` invests 10 twice in one cycle. The energy plan consumes `promethium`; the wonder plan consumes `aetherCores` (`strategyEngine.ts:1041`); the doc never states the mapping. Plans also accrue +4/cycle and auto-complete (`strategyEngine.ts:1058-1070`), so the live loop is pre-seeded -> invest -> auto-complete. Finally, the wonder plan grants the first catalog weapon whose tech gates are met (`strategyEngine.ts:1013-1030`); with no tech that is Sonnengewehr, which has no gate, not "the next tech-gated weapon"; if every weapon is already developed, it grants no weapon at all. Because this grant bypasses `developWonderWeapon`, it also bypasses the Imperator office gate stated in section IV (`psychwarEngine.ts:271-288` vs `strategyEngine.ts:1022-1030`); deployment remains gated, acquisition does not.
Recommendation: Rewrite the plan paragraph as the live loop: pre-seeded plans, per-focus resource, per-call cap, passive completion, first-eligible-weapon rule, and the plan-grant acquisition path. If the 200 DA start fee is intentional, expose it in the UI or label it as an engine-only path.

2. [Major] Peststurm's Arena Fervor is omitted and explicitly denied; the Fervor-to-purse coupling is false.
Affected scope: `docs/finance-engine.md:141`, `:151`; `src/game/psychwarEngine.ts:98-117, 324-328`; `src/components/WunderwaffenPanel.tsx:135`; `src/game/tavernEngine.ts:44-46`; `src/game/viceEngine.ts:127-128`; `src/game/combatEngine.ts:2899-2908, 2966-2972`; `src/game/arenaCircuitEngine.ts:101-109`.
Finding: Peststurm has `arenaFervor: 6` (`psychwarEngine.ts:116`), deployment adds it whenever truthy (`:324-328`), and the Wunderwaffen panel displays it (`WunderwaffenPanel.tsx:135`). The doc row omits the +6 and the note says "Peststurm grants no flat Fervor figure in its row; the other two do", which is false. Separately, Crowd Fervor does not amplify arena purses. Arena purses are fixed `BOUT_PURSES` (`combatEngine.ts:2899-2908`) or circuit-rank bonuses keyed to `tournamentsWon` (`arenaCircuitEngine.ts:101-109`); Fervor feeds tavern drink sales (`tavernEngine.ts:44-46`) and the vice comfort district's take (`viceEngine.ts:127-128`).
Recommendation: Add "+6 Arena Fervor" to the Peststurm row, delete the parenthetical, and replace "amplifying Amphitheatrum purses" with the actual sinks (tavern and vice revenue) or remove the claim.

3. [Major] Wunderwaffe table omits deployer-side Tyranny/Shadow and the suspicion coupling.
Affected scope: `docs/finance-engine.md:137-148`; `src/game/psychwarEngine.ts:304-358`; `src/game/strategyEngine.ts:3734-3736`; `src/components/WunderwaffenPanel.tsx:34`.
Finding: Every deployment adds `weapon.tyranny` and `weapon.shadow` to the player's alignment (`psychwarEngine.ts:347-351`); for example Chronos-Anker is +9 Tyranny/+12 Shadow and Koloss is +12/+6. The table's "Exact Strategic Impact on Target" reports none of this. Tyranny >= 25 triggers +10 Imperial Suspicion per cycle (`strategyEngine.ts:3734-3736`), so repeated deployments can start the interrogation path. `deployWonderWeapon` also accepts any non-subjugated nation, including allies (`psychwarEngine.ts:315-316`; target list at `WunderwaffenPanel.tsx:34`), despite the "foreign power" wording.
Recommendation: Add a "Deployer Alignment" column or note with the Tyranny/Shadow values, state the Tyranny-25 suspicion threshold, and clarify the allied-targeting rule.

4. [Major] The section A.5 AMS display claim is false; only the section A.10 revised split appears in the War Table.
Affected scope: `docs/finance-engine.md:25`; `src/game/optimizedCodex.ts:44-57, 299`; `src/components/WarTableView.tsx:16, 463-468`; `src/components/PolityView.tsx:1435-1447`.
Finding: `WarTableView.tsx` imports and maps only `AMS_REVISED_ALLOCATION`; `AMS_CANONICAL_ALLOCATION` is referenced only by its definition and tests. The canonical 40/30/20/10 text exists in the Codex law string (`optimizedCodex.ts:299`), not the War Table. The same precision problem affects the "Net Worth Audits ... Reported separately on the Polity & Fiscus HUD" row: the HUD shows raw purse/debt/fiscus (`PolityView.tsx:1435-1447`), while `personalNetWorth` and `imperialNetWorth` are test-only exports with no UI use.
Recommendation: Say the Codex holds the section A.5 split and the War Table displays the section A.10 revised split; change the net-worth row to "raw ledgers shown; net-worth helpers exist in financeEngine" or wire the helpers into the HUD.

5. [Major] Ownership/provenance is wrong or incomplete across three sections and the archival table.
Affected scope: `docs/finance-engine.md:76, 80, 95, 209, 245-253`; `src/game/diplomacyEngine.ts`; `src/game/strategyEngine.ts:232-303, 967-1070, 2342-2419`; `src/game/infrastructureThreats.ts`; `src/game/strategicCounselEngine.ts:112-190`; `src/game/actionGating.ts:47-64`; `src/game/optimizedCodex.ts:44-57`.
Finding: Section II's heading attributes the section, including Five-Year Plans, to `diplomacyEngine.ts`, but the plans are in `strategyEngine.ts`, as section VIII itself says. Section VIII also omits `infrastructureThreats.ts` (named in section II), `strategyEngine.generateStandingMissions` and `strategicCounselEngine.ts` (the section VI.2 standing/news mapping), `actionGating.ts` (all office gates), `optimizedCodex.ts` (AMS constants), and the HUD components `PolityView.tsx`/`CouncilView.tsx`. The test list omits `psychwarEngine.test.ts`, `strategyEngine.test.ts`, `infrastructureThreats.test.ts`, and `actionGating.test.ts`. Line 80's "unit-tested in `diplomacyEngine.test.ts`" also overstates that file's coverage of the section's engines.
Recommendation: Split the section II heading into the three owning files, make section VIII exhaustive for every named engine/UI/test, and remove or qualify the single-test claim.

6. [Major] Mission "treasury" objectives actually check the personal purse (`dinarii`).
Affected scope: `docs/finance-engine.md:187, 203-205`; `src/game/imperialMissionEngine.ts:76-79, 126-127, 230, 267`.
Finding: The threat source correctly says "Personal purse (`dinarii`) < 200 DA", but the Seeded Word objective says "keep treasury >= 600 DA" and Replenished Fisc says "Hold 1,200 DA"; both use the `dinarii_at_least` objective, i.e. `campaign.dinarii`. The engine's briefs themselves call `dinarii` "the treasury" (`imperialMissionEngine.ts:265`), but the manual's section I is built on the strict `dinarii`/`imperialTreasury` wall; using "treasury" for the purse is exactly the ambiguity section I exists to remove.
Recommendation: Label both objectives "personal purse (`dinarii`)" and reserve "treasury/fiscus" for `imperialTreasury`; add a note that the in-game brief uses "treasury" loosely.

7. [Major] The section VII conversion chain does not convert; the final action and its prerequisite are missing.
Affected scope: `docs/finance-engine.md:239`; `src/game/psychwarEngine.ts:330-345`; `src/game/diplomacyEngine.ts:501-543`.
Finding: `deployWonderWeapon` adds `doctrineSpread` and only changes `stance` when `weapon.subjugates` is true. Traumchor and Schattenlegion are non-subjugating; even at 100 doctrine the target remains hostile or neutral. To flip it to allied you need a subsequent `spreadDoctrine` action (110 DA, >=30% infiltration; `diplomacyEngine.ts:510-524`) or another conversion path. The counsel recommends two one-use weapons but omits the step that actually converts and its infiltration gate.
Recommendation: Add "then `spreadDoctrine` (110 DA, >=30% infiltration)" or an equivalent conversion step, and note the one-use nature and the 100% requirement.

8. [Major] No scope/non-goals or known-limits section; the standard's Risks & Limits requirement is unmet.
Affected scope: whole document; `feature-spec-standard.md:24-38`; `src/game/financeEngine.ts:219-230, 238`; `src/game/strategyEngine.ts:3763-3764`; `src/game/maintenance.ts:43-74`; `src/game/titheEngine.ts:20-46`.
Finding: The document has no statement of audience, scope, non-goals, or known limits. Concrete omissions that matter for planning: (a) imperial debt accrues interest only; there is no imperial debt crisis, debt service, or penalty (`financeEngine.ts:219-230`; no other engine consults `imperialDebt`), so the "Borrow Imperial at 3%, Never Personal at 5%" advice implies a symmetric risk that does not exist; (b) `amsTreasury` is never decremented by `stepImperialFinance` — the 10% revenue is a permanent stock-based tax base, and the AMS allocation is display-only; the manual says part of this but not the invariant; (c) the section I.2 treasury formula is not the final cycle value, because `advanceGlobalCycle` runs `applyMaintenance` after `stepImperialFinance` (`strategyEngine.ts:3763-3764`), debiting `imperialTreasury` and adding Opposition if unfunded (`maintenance.ts:51-63`); `titheEngine.ts` is another DA sink not mentioned; (d) cross-cutting systems (benevolence obligations, tithe, arena/vice) are out of scope but not declared.
Recommendation: Add a short "Scope & Non-Goals" and "Known Limits & Invariants" section; state the imperial-debt asymmetry, the AMS stock invariant, the maintenance debit after finance, and which sibling docs own maintenance/tithe/benevolence.

9. [Major] The owner doc has almost no drift guard, and the existing drift is not caught.
Affected scope: `docs/finance-engine.md`; `src/game/docs.test.ts:281-300`; `src/game/arenaDocParity.test.ts:178-199`; `src/game/psychwarEngine.test.ts:250-257`.
Finding: The only automated check on `finance-engine.md` is one regex for the `energyStockpile` decay. None of the formulas or tables (revenue, upkeep, tribute, tech costs, plant outputs, Wunderwaffe costs/effects, threat sources, deadlines, rewards) are pinned. The Peststurm, AMS-display, and treasury-terminology drifts above are exactly what a parity test would catch. The repo already has the pattern: `arenaDocParity.test.ts` asserts doc regexes and then calls the engine to verify the numbers.
Recommendation: Add a `financeDocParity.test.ts` covering the section I formulas, section II plant/plan constants, section III tech table, section IV Wunderwaffe rows/effects (including Peststurm Fervor), section V covert-op costs, and section VI threat/deadline/reward tables; also pin the "personal purse vs imperial treasury" wording.

NITS

10. [Nit] Section I line 40: "repairing non-finite debts and crisis counters to 0" is not universally true.
Affected scope: `docs/finance-engine.md:40`; `src/game/financeEngine.ts:244`.
Finding: `debtCrisisCycles` is `num(c.debtCrisisCycles) + 1` when debt > 400; a non-finite counter with high debt becomes 1, not 0. "Revenue" is also not an input field to `stepImperialFinance`; the repaired inputs are `amsTreasury`, `dominance`, `imperialTreasury`, `personalDebt`, `imperialDebt`, and the counter.
Recommendation: Say "treated as 0 before use; the crisis counter is then re-derived from the repaired debt".

11. [Nit] Section II line 93: the +50%/+30% plant multipliers are ambiguous; the code rounds sequentially.
Affected scope: `docs/finance-engine.md:93`; `src/game/diplomacyEngine.ts:301-303, 318`.
Finding: The code computes `round(round(base x 1.5) x 1.3)`, not `base x 1.8`; a Tier 1 plant with both is 39, not 36. The `aether_condenser` +25 is also clamped to 500, so at 490 it adds 10.
Recommendation: State the sequential formula and the clamp.

12. [Nit] Section V: covert-op rows omit costs/effects the engine applies.
Affected scope: `docs/finance-engine.md:163-166`; `src/game/diplomacyEngine.ts:403-543`.
Finding: Spread Doctrine costs 110 DA (`:517`) and converts to allied at 100% (`:524-531`); Corrupt Data Centers also adds +6 Shadow (`:455`); all three domestic ops reject allied targets (`:408, 436, 470`); Overthrow sets stability 25 and doctrine 100. The "Exact Strategic Effect" table should either include these or point to the function.
Recommendation: Add a cost column and a "target must be non-allied" note; add the conversion threshold.

13. [Nit] Section VI.3: scoring description misclassifies `cover` and omits the operation cost and deterministic roll.
Affected scope: `docs/finance-engine.md:214-229`; `src/game/missionPlannerEngine.ts:52-68, 218-229, 252-267, 287, 384-394`.
Finding: `cover` is in `COVER_WORDS`, not `STRATEGY_WORDS`; it affects plan quality/blowback, not `strategyHits`. The success formula applies `Math.round` before clamp. `executeMissionPlan` charges `operationalCost` (`30 + min(80, counterCost*0.3)*costFactor`), rolls a deterministic seeded value, and the Imperator's pragmatic mood only disapproves on blowback > 65 (no approval branch). The section presents the planner as cost-free and random; neither is true.
Recommendation: Add a short "cost and roll" note and a mood table; correct the keyword mapping.

14. [Nit] Section VI.2: template eligibility, objective semantics, and completion payout are missing.
Affected scope: `docs/finance-engine.md:198-209`; `src/game/imperialMissionEngine.ts:104-131, 149-275, 303-343, 407-415`; `src/game/strategyEngine.ts:328-338`.
Finding: The table omits the `when` gates (Leash requires a hostile nation `:152`; Quiet Ledger opposition > 30 `:201`; Fanged Legio >=4 pets `:239`), the doctrine objectives require `doctrineSpread >= 40` (`:114-115, 166, 229`), the sleeper-cell objective counts total cells and the initial campaign starts with three (`strategyEngine.ts:328-338`), completion pays +3 Dominance (`:407-415`), and auto-issuance requires vetting and no active mission (`:338-341`). The name "Standing Mission Templates" also collides with the separate `StandingMission` system (`strategyEngine.ts:232-303`).
Recommendation: Add a "When eligible" column; state objective thresholds and the +3 Dominance; rename one of the two mission families.

15. [Nit] Section II line 96: "threatened cycles" is undefined and the plant-tier progression rule is missing.
Affected scope: `docs/finance-engine.md:96`; `src/game/infrastructureThreats.ts:28-35`; `src/game/diplomacyEngine.ts:285-293`.
Finding: Threatened means a hostile nation or Opposition > 50, with a 40% per-cycle attack chance. The plant section also omits that a plant of a lower tier than the current max is refused (`:293`) and that each build adds a new plant, so outputs stack.
Recommendation: Add the definitions and the stacking rule.

16. [Nit] Section III line 104: the trade-corridor paragraph is an AMS mechanic misplaced in the tech-tree section and omits the semantic tax/exact saturation.
Affected scope: `docs/finance-engine.md:104`; `src/game/strategyEngine.ts:2342-2419, 3660-3680`.
Finding: Trade corridors cost 200 DA, lose 5% semantic tax (`TRADE_ROUTE_TAX_RATE = 0.05`), 50% upkeep, and saturation `1/(1+(N-1)*0.1)`; net = `max(0, saturatedGross - semanticTax - upkeep)`. The doc's "10% revenue saturation per route" is approximate and the 5% tax is absent from this paragraph (it is in section I). The source is `strategyEngine.ts`, not `diplomacyEngine.ts`.
Recommendation: Move the paragraph to the AMS/fiscus section and state the exact net formula.

17. [Nit] Section VII line 237: `transferToPersonal` also adds +3 Shadow.
Affected scope: `docs/finance-engine.md:36, 237`; `src/game/financeEngine.ts:190-192`.
Finding: Section I's table includes +3 Shadow; section VII's advice says only "-4 Ethical Score and +1 Ethical Debt". Also `borrowPersonal` is stage-gated (`:101-103`) while `borrowImperial` is not (`:135-151`), which the finance table does not distinguish.
Recommendation: Add +3 Shadow to the counsel and note the gate asymmetry.

PATHS READ
- /Users/damientrog/.claude/plugins/cache/egm/egm/0.2.0/agents/design_critic.md
- /Users/damientrog/.claude/plugins/cache/egm/egm/0.2.0/resources/document_standards/feature-spec-standard.md
- /Users/damientrog/antigravity/Lex-Atlantis-Imperium/docs/finance-engine.md
- /Users/damientrog/antigravity/Lex-Atlantis-Imperium/docs/gameplay-complete-guide.md
- /Users/damientrog/antigravity/Lex-Atlantis-Imperium/docs/feature-overview-good-and-evil.md
- /Users/damientrog/antigravity/Lex-Atlantis-Imperium/DOCUMENTATION.md
- /Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/financeEngine.ts
- /Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/diplomacyEngine.ts
- /Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/psychwarEngine.ts
- /Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/imperialMissionEngine.ts
- /Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/missionPlannerEngine.ts
- /Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/strategyEngine.ts (relevant ranges: 232-303, 339-356, 967-1070, 2342-2419, 3487-3620, 3654-3775)
- /Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/strategicCounselEngine.ts
- /Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/infrastructureThreats.ts
- /Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/actionGating.ts
- /Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/progressionGuide.ts
- /Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/optimizedCodex.ts
- /Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/maintenance.ts
- /Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/titheEngine.ts
- /Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/atrocityDebt.ts
- /Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/arenaCircuitEngine.ts
- /Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/tavernEngine.ts
- /Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/viceEngine.ts
- /Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/combatEngine.ts (purse sections)
- /Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/lifeSimEngine.ts (Purgatio)
- /Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/familySale.ts
- /Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/data.ts (RESOURCE_META, initial nation stances, starting dinarii)
- /Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/components/WarTableView.tsx
- /Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/components/WunderwaffenPanel.tsx
- /Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/components/PolityView.tsx
- /Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/App.tsx (five-year plan/action wiring)
- /Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/docs.test.ts
- /Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/arenaDocParity.test.ts
- /Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/characterProgression.test.ts
- /Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/energyInfrastructure.test.ts
- /Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/financeEngine.test.ts
- /Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/psychwarEngine.test.ts

---

## egm-style (verbatim)

Mode: REVIEW. No blockers found.

MAJOR FINDINGS

Major 1 - §I line 25: canonical AMS split display. The paragraph says the §A.5 40/30/20/10 split is rendered in the War Table. WarTableView.tsx imports and maps only AMS_REVISED_ALLOCATION (lines 16, 463-468); AMS_CANONICAL_ALLOCATION appears only in optimizedCodex.ts and tests. The War Table shows the 50/25/15/10 shadow allocation. Action: CALIBRATE to 'codified in optimizedCodex.ts and the Codex; the War Table renders the revised allocation,' or add the canonical block to the UI.

Major 2 - §II lines 83/95: Five-Year Plan mechanics. investInFiveYearPlan clamps each call to 1-10 units but has no per-cycle guard; characterProgression.test.ts:269-286 makes two consecutive 10-unit investments without advancing a cycle and completes both plans. The doc's 'each cycle you may invest 1-10' implies a per-cycle cap. Also, the Wunderwaffen plan grants the first undeveloped weapon whose tech prerequisites are already researched; it does not unblock a tech-gated weapon, and pays only +8 Dominance if none qualifies. Action: say '1-10 units per investment, repeatable until the resource stock is exhausted; only the +4 passive progress is per cycle'; name the inputs (promethium for Energy Sovereignty, aetherCores for Wunderwaffen Research); calibrate the weapon reward.

Major 3 - §IV lines 141/151: Bio-Arena Coupling. psychwarEngine.ts gives Peststurm arenaFervor: 6, and deployment adds it to crowdFervor; the table omits it, and the note explicitly says Peststurm has no flat Fervor figure. The note also says the weapons amplify Amphitheatrum purses; circuitPurseBonus derives from tournamentsWon/rank (arenaCircuitEngine.ts:53-108), not crowdFervor. Fervor feeds tavern sales (tavernEngine.ts:44-60) and vice comfort income (viceEngine.ts:123-129). Action: add +6 to Peststurm's row; replace the purse claim with those couplings.

Major 4 - §III line 104: trade-corridor economics are not reproducible. The sentence lists 200 DA cost, 50% upkeep, and 10% revenue saturation per route, but omits the 5% TRADE_ROUTE_TAX_RATE applied to saturated gross. computeRouteEconomics also uses reciprocal saturation 1/(1+0.1*(routes-1)), not a flat 10% per route. Action: add the 5% semantic tax and state the reciprocal; otherwise the listed rates do not produce the engine's net yield.

Major 5 - §V line 166: Spread Doctrine omits its 110 DA cost. spreadDoctrine charges 110 DA in addition to requiring at least 30% infiltration; the row omits the cost while the other three operations list theirs. Action: add 110 DA.

Major 6 - §VI.2 heading and §VII line 236: 'standing' names two systems, and the mandate is not automatic. The six templates in imperialMissionEngine.ts populate campaign.assignedMission; generateStandingMissions in strategyEngine.ts populates campaign.standingMissions for the Council board. The doc calls both standing. Separately, 'Falling below 200 DA adds +6 Threat Score; the standing mandate that follows' is not automatic: issueImperialMission requires total threat at least 28, vetting complete, and no offered/accepted mission. Action: rename the six to 'Imperial Mission Templates' and reserve 'Standing Mandate' for the Council board; CALIBRATE the purse claim and state the threshold.

Major 7 - §VII line 239: the Wunderwaffen conversion chain omits the conversion step. Deploying Traumchor or Schattenlegion adds doctrine spread and damages stability/grip but does not change stance. Conversion to allied happens only in spreadDoctrine when Doctrine Spread reaches 100, and that action requires at least 30% infiltration and 110 DA. 'Chain ... to convert ... peacefully' omits the conversion and overstates peacefulness. Action: CALIBRATE to 'raise Doctrine Spread by 90, then finish with spreadDoctrine'; drop or qualify 'peacefully.'

Major 8 - Style: run-on sentences at lines 25, 71, 95, 104, and 209. Each packs several independent rules, constants, file pointers, and conditional clauses into one sentence; line 104 alone covers research, tech licensing, energy exchange, and corridor economics. Action: split at each rule boundary; use a short lead sentence plus a list or table.

NIT FINDINGS

Nit 1 - §I line 38: net-worth HUD claim unsupported. personalNetWorth and imperialNetWorth are referenced only by their definitions and tests; PolityView.tsx:1429-1447 shows Personal Purse, Personal Debt, Imperial Fiscus, and Imperial Debt, not computed net worth. Action: CALIBRATE to 'computed by the functions; the Finance panel displays the raw ledgers.'

Nit 2 - §I line 72: Aether-hoarding threshold vs caps. aetherHoardingDecay uses a flat 500 threshold; without void_capacitor the accrual cap is 300, so stock between 300 and 500 is over the cap but does not decay. 'Normal accrual clamps at 300/500, so the decay only fires on stock that arrived above the cap' blurs which cap. Action: CALIBRATE: state the 500 threshold independently of the 300/500 cap.

Nit 3 - §II lines 76/80 and §VIII line 253: source and test attribution. The heading attaches diplomacyEngine.ts to Five-Year Plans, which live in strategyEngine.ts; 'Every strategic civilization engine ... unit-tested in diplomacyEngine.test.ts' is overbroad (plans: energyInfrastructure.test.ts; threats: infrastructureThreats.test.ts). The §VIII suite list omits strategyEngine.test.ts, familySale.test.ts, and infrastructureThreats.test.ts. Action: correct the pointer and cite the relevant suites.

Nit 4 - §II line 96: 'threatened cycles' is undefined. stepInfrastructureThreats treats a cycle as threatened when at least one nation is hostile or oppositionPower is above 50, and attacks occur on about 40% of those cycles. The reader cannot tell when to fortify. Action: define the trigger and probability.

Nit 5 - §VI line 192 and line 209: mission precision. 'Their harder assignments' is unsupported: deadline bonuses are +0/+1/+2 cycles and the six templates are band-independent. issueImperialMission also requires vetting complete and no active offered/accepted mission, and counselOnThreat uses garrisonPower >= 4 for the warfare branch. Action: CALIBRATE to 'longer deadlines'; state the preconditions and the garrison threshold.

Nit 6 - §VI line 202: double negative. 'Reduce Opposition by -12%' reads as an increase; the engine sets the target 12 points below the current value. Action: 'Reduce Opposition by 12 percentage points' or 'Opposition -12%.'

Nit 7 - §VI line 207: lifecycle redundancy and missing +3 Dominance. 'Until completion/failure/deadline' is redundant because failure is the deadline outcome; resolveImperialMission also grants +3 Dominance on completion, which the lifecycle omits. Action: 'until the mission resolves'; add +3 Dominance.

Nit 8 - §VI.2 lines 198-205: template eligibility omitted. The Leash requires a hostile nation, the Quiet Ledger requires Opposition above 30, and the Fanged Legio requires at least 4 pets (when predicates in imperialMissionEngine.ts); the table presents all six as always available. Action: add an eligibility column or note.

Nit 9 - §VI.3 line 222: PlanQuality undefined and the formula omits rounding. The success formula uses PlanQuality, but the table only hints at multi-step clarity; assessMissionPlan also rounds the final chance before clamping. Action: define PlanQuality (word count, step count, keyword hits, risk words) or label it an internal 0-100 score; add round(...).

Nit 10 - §III line 104: exchange effects do not name the recipient. exchangeTech raises the allied nation's doctrineSpread by 3; exchangeEnergy raises the allied nation's stability by 3. The doc says 'grants +3 doctrine' and '+3 stability' as if the Imperium gains them. Action: specify the ally and use 'Doctrine Spread.'

Nit 11 - §V line 164: Corrupt Data Centers omits +6 Shadow. corruptDataCenters adds +6 shadow; the row lists only stability/grip/doctrine, while the Sabotage row lists +5 Shadow. Action: add +6 Shadow or state that Shadow is omitted from all rows.

Nit 12 - §IV line 139 and table headers: 'starter' and 'Exact' are uncalibrated labels. Sonnengewehr is called starter but requires the Imperator office and costs 900 DA/300 energy; 'Exact Effect / Unlock' and 'Exact Strategic Impact on Target' overclaim while rows omit values (Peststurm Fervor) and rounded values are presented as exact. Action: use 'no tech prerequisite' and 'Mechanical Effect' or 'Documented Effect.'

Nit 13 - Cross-document terminology. The document uses AMS without expansion, En without definition, Reg Grip vs regulatory grip, Arena Fervor vs Arena Crowd Fervor vs engine crowdFervor, Global Dominance vs Dominance, and Aether units vs Aether Cores. Action: standardize; define AMS and En at first use.

Nit 14 - §I lines 92/93: missing blank line after the power-plant table. Every other table is followed by a blank line; without one, some renderers may absorb the following bullet into the table. Action: add the blank line.

Nit 15 - §I lines 40/71: crisis-counter repair and repayment timing. A non-finite debtCrisisCycles with debt above 400 becomes 1, not 0 (stepImperialFinance), and repayPersonalDebt does not clear debtCrisis; the flag is recomputed on the next stepImperialFinance. The doc says 'repairing ... crisis counters to 0' and 'repayment ends the monetary crisis.' Action: CALIBRATE both to the next settlement and the above-400 case.

Nit 16 - §VII line 235: 'offset' overstates the tribute and omits the two-cycle brand. Imperial interest is 3% of the whole debt per cycle (rounded); +15 DA/cycle per subjugated nation offsets only 500 DA of debt. Personal debt must exceed 400 DA for two consecutive cycles before gambling_addict is recorded. Action: CALIBRATE to 'each conquest offsets 15 DA/cycle of interest; size the debt accordingly' and restate the two-cycle condition.

Nit 17 - §VII line 238: Cycle 1 Aether Coil needs a progression caveat. The only power-plant UI is in WarTableView, which unlocks at the magistrate stage. A Cycle 1 Aether Coil requires completing the Trial of Spirit and claiming a Rank-2 office in that same cycle; otherwise the War Table opens at Cycle 3 (or Rank 2/Dominance 26). Action: RELOCATE/CALIBRATE the prerequisite.

PATHS READ
/Users/damientrog/.claude/plugins/cache/egm/egm/0.2.0/agents/style.md
/Users/damientrog/antigravity/Lex-Atlantis-Imperium/docs/finance-engine.md
/Users/damientrog/antigravity/Lex-Atlantis-Imperium/docs/feature-overview-good-and-evil.md
/Users/damientrog/antigravity/Lex-Atlantis-Imperium/docs/gameplay-complete-guide.md
/Users/damientrog/antigravity/Lex-Atlantis-Imperium/docs/family-relationships.md
/Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/financeEngine.ts
/Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/diplomacyEngine.ts
/Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/psychwarEngine.ts
/Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/imperialMissionEngine.ts
/Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/missionPlannerEngine.ts
/Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/strategyEngine.ts
/Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/actionGating.ts
/Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/infrastructureThreats.ts
/Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/familySale.ts
/Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/progressionGuide.ts
/Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/lifeSimEngine.ts
/Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/arenaCircuitEngine.ts
/Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/tavernEngine.ts
/Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/viceEngine.ts
/Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/deedsEngine.ts
/Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/optimizedCodex.ts
/Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/docs.test.ts
/Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/characterProgression.test.ts
/Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/balanceTuning.test.ts
/Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/components/WarTableView.tsx
/Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/components/PolityView.tsx
