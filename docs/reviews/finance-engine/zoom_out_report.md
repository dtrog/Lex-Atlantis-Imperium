# Stage 5: Initial Zoom Out Report

Target: /Users/damientrog/antigravity/Lex-Atlantis-Imperium/docs/finance-engine.md
FeatureRange = 1..End, DetailedRange = N/A.
Note: `egm-zoom-out` runs read-only, so the coordinator saved its output here verbatim.

## Part A: Zoom Out reviewer (egm-zoom-out)

**Verdict: Major revisions required.** Context is sufficient, and the broad strategic-economy scope is coherent for an as-built gameplay manual. The numeric mechanic tables are appropriate at this altitude; no proposal-template sections are needed. The principal problems are missing fiscal mechanics and verified gameplay/UI drift.

### Findings

1. **Major — Section I.2, lines 42–66: per-cycle fiscus coverage omits standing maintenance.**
   - The formula correctly describes `stepImperialFinance` in isolation, but not the full global-cycle treasury settlement. `advanceGlobalCycle` subsequently calls `applyMaintenance` (`src/game/strategyEngine.ts:3761-3774`).
   - Funded obligations deduct their individual costs from `imperialTreasury`; after two missed cycles, each adds `5 + missedCycles` Opposition (`src/game/maintenance.ts:43-74`). These obligations are created by emancipation, democratization, and humanitarian aid (`src/game/benevolenceEngine.ts:37-42,62-67,97-102`).
   - Add a short post-settlement maintenance step and its consequence rule; also add `maintenance.ts` to Section VIII. Tests checked: `src/game/maintenance.test.ts:32-79`.

2. **Major — Section I scope and Section VIII: the §A.2 Pragmatic Tithe is absent.**
   - This monetary manual introduces §A.2 but never documents the live shared tithe rate: `0.4` Ethical Score per DA, with purse debit and reputation clamped to `[-100,100]` (`src/game/titheEngine.ts:20-46`).
   - Verified consumers include spouse and vice-regulator bribes (`src/game/spouseDynamics.ts:429-433`; `src/game/viceEngine.ts:646-650`) and the 35 DA civic donation using the same rate (`src/game/lifeSimEngine.ts:494-506`). Tests checked: `src/game/titheEngine.test.ts:18-81`.
   - Add one concise mechanic paragraph and a link to the existing tithe table in `docs/gameplay-complete-guide.md`, rather than duplicating that whole table. Add `titheEngine.ts` to Section VIII.

3. **Major — Section II, line 95: Five-Year Plan investment is not limited to one purchase per cycle.**
   - The manual says "each cycle you may invest 1–10" units. `investInFiveYearPlan` clamps each call to 1–10 but stores no last-investment cycle and imposes no per-cycle lock (`src/game/strategyEngine.ts:1033-1054`). The War Table exposes repeatable +1/+5 buttons with only stock/completion disabling them (`src/components/WarTableView.tsx:764-792`).
   - `src/game/characterProgression.test.ts:269-286` explicitly makes two consecutive investments in each plan without advancing a cycle. Document repeatable stock-limited investments; only passive progress is once per cycle.

4. **Major — Section IV, lines 141 and 150–151: Peststurm's effect and the arena-purse claim drift from code.**
   - Peststurm has `arenaFervor: 6` (`src/game/psychwarEngine.ts:98-117`), but its "Exact Strategic Impact" row omits that value and the following note excuses the omission. Deployment applies the value directly to `crowdFervor` (`psychwarEngine.ts:324-328`). Add **+6 Arena Fervor** to the row.
   - Crowd Fervor does **not** amplify Amphitheatrum purses. Circuit purse bonuses derive from rank, and rank derives from `tournamentsWon`, not `crowdFervor` (`src/game/arenaCircuitEngine.ts:53-108`). Fervor instead increases tavern sales/revenue (`src/game/tavernEngine.ts:44-60`) and comfort-district income (`src/game/viceEngine.ts:123-129,212-215`). Replace the purse claim with those actual couplings.

5. **Major — Sections I.1 and I opening, lines 25 and 38: two UI claims are inaccurate.**
   - The canonical 40/30/20/10 allocation is not rendered in the War Table. `WarTableView.tsx` imports and maps only `AMS_REVISED_ALLOCATION` (`src/components/WarTableView.tsx:16,462-469`). Repository-wide reference search found `AMS_CANONICAL_ALLOCATION` only in its definition, tests, and this manual—not a UI component (`src/game/optimizedCodex.ts:44-57`). Say the revised allocation is displayed and the canonical split is doctrine only.
   - `personalNetWorth` and `imperialNetWorth` are not called by any UI. Their only references are their definitions and unit tests (`src/game/financeEngine.ts:86-94`; `financeEngine.test.ts:37-58`). The Polity finance panel displays raw purse, treasury, and debt fields, not computed net worth (`src/components/PolityView.tsx:1429-1447`). Remove the HUD claim or describe the raw fields accurately.

6. **Nit — Section V, lines 161–166: the operation table omits two player-relevant mechanics.**
   - `spreadDoctrine` costs **110 DA**, checked at `src/game/diplomacyEngine.ts:500-528`.
   - `corruptDataCenters` also grants **+6 Shadow**, checked at `diplomacyEngine.ts:431-460`.
   - Add both so the table is comparable across operations without adding implementation detail.

7. **Nit — Section VII, lines 233–239: unnecessary repetition increases drift risk.**
   - The counsel repeats the interest rates, tribute arithmetic, purse threshold, embezzlement penalty, research chain, and weapon doctrine values already specified in Sections I–V. These repetitions add no new system context and create additional update points.
   - Keep the strategic advice, but remove repeated constants or reference the governing sections. Do not compress the authoritative mechanic tables themselves.

### Code checked

Static inspection only; no tests were executed. Core checks covered `financeEngine.ts` (+test), `maintenance.ts` (+test), `titheEngine.ts` (+test), `diplomacyEngine.ts` (+test), `psychwarEngine.ts` (+test), `strategyEngine.ts`, `characterProgression.test.ts`, `infrastructureThreats.ts`, `energyInfrastructure.test.ts`, `imperialMissionEngine.ts` (+test), `missionPlannerEngine.ts` (+test), `arenaCircuitEngine.ts`, `tavernEngine.ts`, `viceEngine.ts`, `lifeSimEngine.ts`, `benevolenceEngine.ts`, `atrocityDebt.ts` (+test), `balanceTuning.test.ts`, `optimizedCodex.ts`, `actionGating.ts`, plus `src/components/WarTableView.tsx` and `PolityView.tsx`. Targeted repository searches checked all references to the two net-worth functions, canonical allocation, maintenance creation, and tithe consumers.

## Part B: Inventive Catalyst (egm-inventive-catalyst, Mode: REVIEW)

False compromises detected: six advisory findings (four Major, two Nit). The engine's core invariants are coherent; the issues are in how the manual frames ledger and path distinctions.

**1. Severity:** Major
**Affected Scope:** §VII *Strategic Counsel of the Shadow Chancellor*, bullet 1 ("Borrow Imperial at 3%, Never Personal at 5%")
**False Compromise:** The counsel treats personal and imperial credit as one market with two rates. The engine separates them: `borrowPersonal` credits `dinarii`/`personalDebt`; `borrowImperial` credits `imperialTreasury`/`imperialDebt`. The largest player costs debit `dinarii` — `researchTech`, `expandPowerPlant`, `developWonderWeapon`, `establishTradeRoute`, covert operations, clemency, arena/beast purchases — and the Threat Score's `<200 DA` check also reads `dinarii`. The claimed `+15 DA/cycle` tribute offset is an `imperialTreasury` inflow; it does not offset personal interest. The only bridge is `transferToPersonal` (embezzlement), which the document itself prices at `−4` Ethical Score, `+1` Ethical Debt, `+3` Shadow. The document's own §I legal wall and the sibling guide's "upfront costs are paid from the sovereign's personal purse" contradict the blanket "never personal" rule.
**Proposed Resolution:** Segmentation — split the counsel by ledger and name the bridge costs. IFR: "Borrow imperial for state costs, personal for purse costs; repay personal debt before the 400 DA / two-cycle crisis; embezzle only if you accept its ethical price."
**Secondary Liabilities:** A two-ledger counsel is longer and exposes that personal credit funds nearly every player action; the 400 DA guardrail becomes mandatory, and the embezzlement bridge adds Notoriety risk.

**2. Severity:** Major
**Affected Scope:** §VII, bullet 5 ("Reserve Subjugating *Wunderwaffen* for Holdouts"), target-selection half
**False Compromise:** "Save *Chronos-Anker* and *Koloss von Atlantis* for high-grip superpowers" assumes subjugation is contested by target grip. In `deployWonderWeapon`, any weapon with `subjugates: true` sets `stance: 'subjugated'` on any non-subjugated nation before applying stability/grip/doctrine deltas; there is no check of regulatory grip, stability, or garrison. Target grip is not an input. The real choice is dominance-per-DA, tech gate, and collateral. The document accepts a target-difficulty contest the engine does not implement.
**Proposed Resolution:** Segmentation — separate weapon selection from target selection. IFR: "Pick the subjugating weapon by dominance-per-DA and available tech; pick the target by political value, not grip."
**Secondary Liabilities:** This reveals that subjugation is unconditional and weakens the "holdout superpower" fantasy; adding a resistance check would be a design change outside this as-built manual.

**3. Severity:** Major
**Affected Scope:** §VII, bullet 5, conversion half
**False Compromise:** "Chain *Traumchor* (`+50` doctrine) + *Schattenlegion* (`+40` doctrine) to convert stubborn rivals peacefully" presents a two-weapon conversion path. `deployWonderWeapon` only adds `doctrineSpread`; it never changes `stance`. Conversion is a separate action: `spreadDoctrine` requires a non-subjugated nation, `infiltration >= 30`, and `110 DA`, then adds `round(18 × bonus)` (18 base; 34 with both techs) and flips to `allied` at 100. The two weapons bring a target to 90 doctrine, so a final `spreadDoctrine` is the converter. "Peacefully" also omits the `−30`/`−25` stability/grip damage and the tyranny/shadow cost; the §IV table itself labels *Schattenlegion* "Destabilizes." The implementation supports a clean three-stage distinction: barrage → infiltration → conversion.
**Proposed Resolution:** Intermediary — insert the conversion action and its prerequisites between weapon deployment and stance change. IFR: "The weapons soften the target; `spreadDoctrine` (or sustained infiltration) is the act that converts."
**Secondary Liabilities:** The counsel becomes a three-step recipe with an infiltration/office cost; players may still prefer the unconditional subjugation flip once they see the full price.

**4. Severity:** Major
**Affected Scope:** §I *The Denarius Atlantis & the Dual Fiscus*, AMS allocation paragraph
**False Compromise:** The paragraph reconciles canonical §A.5 allocation with actual accounting by declaring both allocations "displayed rather than applied" and collapsing settlement into "one `amsTreasury` ledger that `stepImperialFinance` settles without bucket splits." The implementation supports a cleaner three-layer distinction: (a) `AMS_CANONICAL_ALLOCATION` is Codex doctrine — the array is consumed only by tests, and the canonical percentages are codified as §A.5 text in `optimizedCodex.ts`; (b) `AMS_REVISED_ALLOCATION` is the War Table lens — `WarTableView.tsx` imports only the revised constant, so the claim that the §A.5 split is rendered in the War Table is false; (c) applied flows are separate — `advanceGlobalCycle` adds the semantic tax to `amsTreasury`, while `stepImperialFinance` uses `amsTreasury` as a revenue base (`10%`) plus `dominance/10` and writes `imperialTreasury`. It does not settle `amsTreasury` at all.
**Proposed Resolution:** Extraction — separate doctrine text, UI lens, and applied ledger flow in the prose. IFR: "Doctrine is text; the War Table shows the §A.10 lens over `amsTreasury`; `imperialTreasury` is the fiscus that receives the 10% tax base."
**Secondary Liabilities:** More prose and the loss of the "one ledger" simplification; the reader must track two state ledgers, which the lore deliberately blurs.

**5. Severity:** Nit
**Affected Scope:** §IV *The Ten Wunderwaffen*, "Bio-Arena Coupling"
**False Compromise:** The parenthetical "Peststurm grants no flat Fervor figure in its row; the other two do" accepts a presentation asymmetry as inherent, but `WUNDERWAFFEN_CATALOG` gives Peststurm `arenaFervor: 6` (Fleischgarten 18, Koloss 12); the row can list `+6`. The bullet also compresses two economies: `arenaFervor` raises `crowdFervor`, which feeds tavern revenue (`tavernEngine.ts`: `0.45 + crowd / 250`) and the vice comfort district (`viceEngine.ts`: `20 + fervor / 4`), while the arena circuit purse bonus is driven by `tournamentsWon` rank (`circuitPurseBonus`), not crowd fervor. The implementation supports a clean distinction between the circuit and the crowd/tavern/vice economy.
**Proposed Resolution:** Segmentation — add `+6` to the Peststurm row and split the sentence into "raises Crowd Fervor, feeding the tavern/comfort-district economy" versus "circuit rank amplifies arena purses."
**Secondary Liabilities:** A slightly longer bullet and a less punchy lore coupling; the reader has to hold two arena-adjacent economies.

**6. Severity:** Nit
**Affected Scope:** §III, trade-corridor sentence
**False Compromise:** The sentence presents corridor economics as a two-way tension between a `50%` upkeep rate and `10%` saturation, but `computeRouteEconomics` applies three deductions: saturation, a `5%` §A.7 semantic tax (`TRADE_ROUTE_TAX_RATE`), and `50%` upkeep, with net floored at `0`. The semantic tax is the stream §I sends to `amsTreasury`; omitting it understates expansion cost and hides the three-part split. The implementation supports a clean decomposition of saturation, semantic tax, and upkeep.
**Proposed Resolution:** Segmentation — state the three deductions and route the tax to `amsTreasury`; keep the net-floor invariant.
**Secondary Liabilities:** A longer sentence; the "50% upkeep" headline loses its simplicity.

**Paths read:**
- `/Users/damientrog/antigravity/Lex-Atlantis-Imperium/docs/finance-engine.md`
- `/Users/damientrog/.claude/plugins/cache/egm/egm/0.2.0/agents/inventive_catalyst.md`
- `/Users/damientrog/.claude/plugins/cache/egm/egm/0.2.0/skills/egm-review/SKILL.md`
- `/Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/financeEngine.ts`
- `/Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/diplomacyEngine.ts`
- `/Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/strategyEngine.ts`
- `/Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/maintenance.ts`
- `/Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/titheEngine.ts`
- `/Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/psychwarEngine.ts`
- `/Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/imperialMissionEngine.ts`
- `/Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/missionPlannerEngine.ts`
- `/Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/strategicCounselEngine.ts`
- `/Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/infrastructureThreats.ts`
- `/Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/optimizedCodex.ts`
- `/Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/actionGating.ts`
- `/Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/progressionGuide.ts`
- `/Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/familySale.ts`
- `/Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/deedsEngine.ts`
- `/Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/arenaCircuitEngine.ts`
- `/Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/tavernEngine.ts`
- `/Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/viceEngine.ts`
- `/Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/lifeSimEngine.ts`
- `/Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/components/WarTableView.tsx`
- `/Users/damientrog/antigravity/Lex-Atlantis-Imperium/docs/gameplay-complete-guide.md`
- `/Users/damientrog/antigravity/Lex-Atlantis-Imperium/docs/feature-overview-good-and-evil.md`
