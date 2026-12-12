# Consolidated EGM Review Report

**Target:** `/Users/damientrog/antigravity/Lex-Atlantis-Imperium/docs/feature-overview-good-and-evil.md`  
**Scope:** Lines 1–265 (entire document)  
**Mode:** REVIEW  
**Document type:** Authoritative as-built Codex gameplay manual, not an implementation proposal  
**Stage 9:** N/A. Implementation-readiness review of a proposal would not apply to this manual.

## Verdict and severity

**Pass with Major revisions: 0 Blockers, 7 Major findings, 4 consolidated Nit groups.**

The document’s purpose and level of detail are appropriate: `DOCUMENTATION.md:51` explicitly classifies it as the **Complete Moral-Spectrum Index**. The required edits correct implementation drift and misleading system boundaries; they do not require stripping numeric mechanics, adding proposal-template sections, or removing the in-universe presentation. [V]

The three comprehension Blockers were re-triaged rather than counted mechanically. Their actionable moral-model concerns survive in M1–M4; broad requests to define every resource, Latin name, and historical abbreviation inline were rejected as redundant for a cross-referenced Codex index.

## Evidence labels

- **[V]** Verified by the synthesizer through direct code/document inspection at the cited `file:line`.
- **[R]** Verified by a named reviewer and retained as reviewer-verified evidence.
- **[U]** Unverified; not accepted as an established factual claim.

No tests were executed. Reviewers and the synthesizer performed static source inspection and read existing test assertions.

## Reviewer and failure ledger

| Stage | Reviewer lens | Status | Result / limitation |
| --- | --- | --- | --- |
| 5A | `egm-zoom-out` | Completed | Existing report preserved. Its heir-fitness allegation was later falsified by derived-fitness code and a regression test. |
| 5B | `egm-inventive-catalyst` | Completed | **No false compromise detected.** Selected moral, upkeep, deed, and doctrine engines checked. |
| 6 | `egm-comprehension` | Completed | Existing target-only naive-reader report. Broad Blocker ratings were re-triaged during consolidation. |
| 7 | `egm-design` | Completed | 5 Major + 2 Nit raw findings; static source/test inspection, no tests executed. |
| 7 | `egm-structural` | Completed | One metadata Nit; headings/tables passed and all local image/Markdown links resolved. |
| 7 | `egm-style` | Completed | 6 Major + 6 Nit raw findings; no code fact-check, so code-dependent suspicions were not accepted without later evidence. |
| 8 | `egm-zoom-out` | Completed | Deduplicated to 7 Major + 4 Nit groups; identified the false heir-fitness positive and rejected proposal/style overreach. |
| 9 | Implementation readiness | N/A | Target is an as-built manual, not an implementation proposal. |

**Failed reviewers:** none. **Retries required:** none. Raw reviewer severities are not additive; the prioritized findings below are deduplicated and re-triaged.

## Prioritized findings

### Blockers

None. The remaining defects are localized and correctable without replacing the document or changing game code.

### Major findings

#### M1. Symbiosis storage and the Principled Sovereign predicate are incomplete

- **Target:** Line 23, §I.
- **Reviewer lenses:** Initial zoom-out #6; design #1–2; comprehension #2; style #4; Stage 8 #1.
- **Category:** Documentation defect. A universal storage cap, if desired, would be a separate game-design decision.
- **Discrepancy:** `0–100` is not a universal stored bound. Emancipation, democratization, humanitarian aid, officer tribunals, and religion declaration add Symbiosis without an upper clamp, while at least one consumer clamps its local reading. “Compared against tyranny” also omits the Ethical Score requirement and ruthless-classification precedence for Principled Sovereign. [V]
- **Evidence:** Unclamped writes at `src/game/benevolenceEngine.ts:32`, `:57`, `:84`, `:167` and `src/game/religionEngine.ts:83`; clamped consumer at `src/game/npcSentiment.ts:29-38`; evil-first predicate and Principled branch at `src/game/companionLore.ts:265-295`; distinct ±30 public labels at `src/game/morality.ts:23-27`, `:40-45`. [V]
- **Concrete fix:** Replace the latter half of line 23 with a compact explanation that:
  1. stored Symbiosis is not universally clamped, although individual consumers may clamp readings;
  2. the separate companion-motivation classification **Principled Sovereign** requires `ethicalScore ≥ 25`, `symbiosis ≥ tyranny`, and `shadow < symbiosis + 6`;
  3. it is neither a fourth `moralStanceLabel` nor a Markus Tutor competence tier.

#### M2. Upkeep uses the wrong implied purse and omits the actual insolvency rules

- **Target:** Lines 178, 187–205, §III.2–3.
- **Reviewer lenses:** Design #3; style #1 (clemency portion); comprehension #9–10; Stage 8 #2.
- **Category:** Documentation defect.
- **Discrepancy:** The preamble implies every clemency action raises both moral meters and creates upkeep. Only emancipation, democratization, and humanitarian aid add standing obligations. Upfront costs use personal `dinarii`; recurring maintenance is charged to `imperialTreasury`. “Bankrupt the house” obscures that distinction, and the missed-cycle rules are absent. [V]
- **Evidence:** The three `addMaintenance` call sites and personal deductions at `src/game/benevolenceEngine.ts:37-42`, `:48-67`, `:78-102`; non-uniform action effects in the same file at `:107-149`, `:156-227`; treasury charging, counter reset, and Opposition formula at `src/game/maintenance.ts:43-73`; personal-to-imperial transfer distinction at `src/game/financeEngine.ts:198-215`; cycle wiring at `src/game/strategyEngine.ts:3761-3765`. [V]
- **Concrete fix:**
  - Change “virtue carries” to “some virtues carry” at line 178 and rename the table column **Ongoing Upkeep / Other Consequences**.
  - Replace the blanket preamble with “Clemency has no single cost model; only emancipation, democratization, and humanitarian aid add recurring upkeep.”
  - Add a post-table note: upfront costs are personal-purse DA; recurring charges are state-fiscus DA/cycle; a funded cycle resets `missedCycles`; miss one adds no Opposition; from miss two onward each obligation adds `5 + missedCycles` Opposition per cycle; obligations remain in the ledger.
  - At line 204, advise funding the **imperial treasury**, not vaguely avoiding household bankruptcy.

#### M3. Deeds, Notoriety, and Global Opposition are not one direct ledger

- **Target:** Lines 9, 15, and 168.
- **Reviewer lenses:** Design #5; style #2; comprehension #2 and #6; Stage 8 #3.
- **Category:** Documentation defect.
- **Discrepancy:** “Every major act” is false: abolishing eugenics, healing a psyche, and proposing an alliance do not call `recordDeed`. Notoriety sums only negative ethical weights, so positive deeds neither increase nor erase it. Deed weight is only one input to derived Opposition, not a direct Global Opposition total. The opening’s “one ledger” wording obscures the otherwise correct separation. [V]
- **Evidence:** Deed recording without direct score mutation at `src/game/deedsEngine.ts:36-58`; negative-only Notoriety at `:61-71`; non-deed counterexamples at `src/game/benevolenceEngine.ts:14-21`, `:107-131`, `:206-227`; Opposition derivation at `src/game/strategyEngine.ts:161-166` and persistent easing at `:3751-3759`. [V]
- **Concrete fix:**
  - Preserve Markus’s voice at line 9 but replace “one ledger” with **one moral record**, explicitly separating Ethical Score effects from deed-driven Notoriety.
  - At line 168, replace “Every major act” with “Actions that explicitly call `recordDeed`”; state that only unethical deed weights increase Notoriety and benevolent deeds do not reduce it.
  - At line 15 or 168, explain that the derived target is zero with no rival factions; otherwise it is average rival-faction influence plus `round(notoriety / 4)`, clamped to `0–100`. Persistent `oppositionPower` then eases 25% toward that target before State Control suppression. Recording a deed does not itself directly change Ethical Score or Tyranny.

#### M4. The office-veto arithmetic lacks its trigger and re-assumption behavior

- **Target:** Heading at line 13 and lines 26–28, §I.
- **Reviewer lenses:** Design #4; style #3; comprehension #4–5; initial zoom-out #7; Stage 8 #4.
- **Category:** Documentation defect.
- **Discrepancy:** The manual supplies 3/5 and 4/5 quorum arithmetic but not the Ethics veto’s trigger. Re-assuming an unlocked office costs 50 DA, bypasses a new vote, and still checks alignment. “Sole alignment check” is also broader than the surrounding score-dependent reactions support. [V]
- **Evidence:** Alignment check and unlocked-office branch at `src/game/polityEngine.ts:1450-1482`; the 50-DA constant at `:1417-1419`; per-office `maxEthicalDebt` veto at `:1509-1526`; vote thresholds at `:1582-1584`. [V]
- **Concrete fix:**
  - Retitle §I **Advisory Reputation; Limited Office-Eligibility Gates** and replace “sole alignment check” with “alignment-based office-investiture eligibility requirement.”
  - State that Justiciar-Prime vetoes when `ethicalDebt > office.maxEthicalDebt`; caps vary by office.
  - Preserve ordinary 3/5 versus Throne 4/5, then add that unlocked-office re-assumption costs 50 DA, does not re-vote, and still checks alignment.
  - Link the existing office dossier/BFT section at `docs/gameplay-complete-guide.md:106-125` rather than duplicating all 22 caps.

#### M5. Atrocity Debt is additional, immediate penalties remain, and its scope/severity need precision

- **Target:** Line 187’s “bills later in Ethical Debt” phrase and lines 208–209, §III.4.
- **Reviewer lenses:** Style #1 (cruelty portion); comprehension #2 and #10; Stage 8 #5; synthesizer supplemental verification.
- **Category:** Documentation defect. Whether beast-assisted interrogation *should* use the same debt path is a separate game-design owner decision.
- **Discrepancy:** “Instead of an immediate penalty” is false: the wired acts retain immediate Ethical Score/Tyranny/Shadow effects and also queue debt. `beastInterrogation` has immediate effects but does not deposit debt. Capitalized **Ethical Debt** (`alignment.ethicalDebt`) and queued **Atrocity Debt** (`campaign.atrocityDebts`) are separate fields. The formulas also use an undefined `severity` and omit settlement rounding. [V]
- **Evidence:** Immediate effects plus coercive debt at `src/game/tortureEngine.ts:91-114`; beast path without a deposit at `:161-196`; slave killing at `src/game/slaveEconomyEngine.ts:99-114`; heir termination/enslavement at `src/game/eugenicsEngine.ts:91-105`, `:140-155`; distinct state fields at `src/game/types.ts:1813-1818`, `:2181-2185`; severity bounds/due cycle and rounded settlement at `src/game/atrocityDebt.ts:27-45`, `:66-108`; fixed eugenics/slavery severities at `src/game/atrocityDebt.test.ts:61-80`. [V]
- **Concrete fix:**
  - At line 187, call the deferred cruelty ledger **Atrocity Debt**, not Ethical Debt.
  - At lines 208–209, say that coercive-flagged techniques in `interrogatePrisoner`, unfit-heir termination/enslavement, and `killSlave` deposit debt **in addition to** immediate effects; explicitly exclude `beastInterrogation` from this debt path.
  - Add a compact severity key: severity clamps to `0–100`; coercive interrogation uses prisoner `infoValue`; heir termination/enslavement use `60`/`70`; slave killing uses `35`; settlement deltas are rounded.
  - Keep the verified one-to-three-cycle formula and the existing Advance Cycle warning.

#### M6. The Trial of Spirit row omits rejected answers and the citizenship duel

- **Target:** Line 64, §II.1.
- **Reviewer lenses:** Initial zoom-out #8; comprehension #7; Stage 8 #6; synthesizer supplemental verification.
- **Category:** Documentation defect affecting onboarding/progression.
- **Discrepancy:** “Both pass; only the ledger shifts” applies only to the accepted merciful/ruthless choices in the Moral Character inquiry. Other doctrinal answers can be rejected, and citizenship requires every active inquiry plus a Regula Octava duel victory. The current row implies answers alone confer citizenship. [V]
- **Evidence:** Three accepted moral alternatives at `src/game/polityEngine.ts:100-124`; rejected doctrinal examples at `:40-52`, `:61-74`; enforcement of `isAligned` at `:1255-1277`; final all-inquiries-plus-duel requirement at `:1203-1209`; independent moral-answer test at `src/game/morality.test.ts:50-70`. [V]
- **Concrete fix:** Retitle the row **Moral Character inquiry within the Trial of Spirit** and remove “enter citizenship” from its answer-only cells. Add a shared note: merciful, balanced, and ruthless moral rulings pass with different Ethical Score shifts; doctrinally misaligned answers elsewhere fail; Civis Atlantis additionally requires all active inquiries and the Regula Octava duel victory.

#### M7. Imperial Dictates and autonomous operatives are separate systems

- **Target:** Line 215, §IV introduction.
- **Reviewer lenses:** Comprehension #8; Stage 8 #7; synthesizer supplemental verification.
- **Category:** Documentation defect.
- **Discrepancy:** The compressed sentence implies Vol. XIX Dictates are executed by the autonomous cadre. Dictates are Imperator-only law applications; operatives are separately recruited for DA and each recruited operative performs its role during cycle advancement. Choosing a dictate neither spawns the cadre nor supplies its per-cycle execution mechanism. [V]
- **Evidence:** Independent operative spawning at `src/game/operativeEngine.ts:56-87`; per-role cycle execution at `:265-275`; separate Imperator-only dictate application at `src/game/strategyEngine.ts:1229-1250`. [V]
- **Concrete fix:** Split line 215 into two sentences: one for **Imperator-applied Vol. XIX Dictates**, and one for the **independently recruited nine-role Operative Cadre**, stating that each recruited operative acts once per cycle.

### Nit groups

#### N1. Apotheosis office timing and gate readability

- **Target:** Line 165, §II.11.
- **Reviewer lenses:** Design #6; style #6; comprehension #11; Stage 8 Nit #1.
- **Evidence:** Religion declaration checks Dominance and cost but not office at `src/game/religionEngine.ts:64-76`; deification checks Imperator at `:99-119`; Divus checks it at `:198-225`; numeric constants at `:44-53`. The linked sibling table already distinguishes these gates at `docs/eugenics-doctrine.md:103-110`. [V]
- **Concrete fix:** Split Religion, Imperator Deus, and Divus into three bullets. State that Religion has no office requirement, while the latter two require Imperator. Preserve the verified numeric gates, terminal result, and Spread the Faith’s supportive/non-gating role.

#### N2. Numeric terminology, units, and rate notation

- **Target:** Lines 34, 141, 157, 167, 192, 197–199, and 205–206.
- **Reviewer lenses:** Style #5, #8–9, #12; comprehension #15; Stage 8 Nit #2; tithe precision added by synthesizer verification.
- **Evidence:** Dominance/Opposition changes are additive meter-point arithmetic at `src/game/benevolenceEngine.ts:33`, `:161-167`, `:190-192`, `:220`; Reform law rewriting is `+4 Stability` and public sway `+5` at `src/game/infiltrationEngine.ts:61-84`, `:98-124`; subjugation tribute/upkeep at `src/game/financeEngine.ts:33-58`, `:232-250`; tithe gain is `Math.round(amount × 0.4)` at `src/game/titheEngine.ts:20-33`. [V]
- **Concrete fix:** Use additive points (`−12 Dominance`, `+14 Opposition`, etc.) or “percentage points,” not ambiguous relative `%` deltas; say `40 DA/cycle` tribute and `25 DA/cycle` occupation upkeep; label the `+4`/`+5` infiltration cases; change `+12 Ethics` to `+12 Ethical Score`; express tithe as `round(0.4 × DA)` with the score cap, rather than implying fractional per-DA accumulation.

#### N3. Aether Coil’s shared citation is incomplete

- **Target:** Line 105, §II.5.
- **Reviewer lenses:** Initial zoom-out #5; comprehension #8; Stage 8 Nit #3.
- **Evidence:** `src/game/tortureEngine.ts:38` cites **KUBARK §IX-G Debility / §IX-H Pain** for Aether Coil; the neighboring Iron Chair and Wheel entries use §IX-H at `:39-40`. [V]
- **Concrete fix:** Give Aether Coil its own **§IX-G / §IX-H** citation and leave Iron Chair/The Wheel under §IX-H.

#### N4. Opening metadata has an inconsistent Markdown hard break

- **Target:** Lines 3–5.
- **Reviewer lens:** Structural #1; Stage 8 Nit #4.
- **Evidence:** Line 3 lacks the two-space hard break used by line 4, so the first two metadata entries wrap together while Archival Seal starts separately. [R] The differing source line endings are visible at `docs/feature-overview-good-and-evil.md:3-5`. [V]
- **Concrete fix:** Add two trailing spaces after `Complete Moral Ledger` on line 3, or make each metadata entry a separate blockquote paragraph.

## Rejected, corrected, or non-actionable reviewer claims

1. **Heir-fitness drift is a false positive.** `abolishEugenics` does not mutate each heir object, but `isHeirFit` immediately returns true for an inactive policy, and the regression test asserts zero unfit heirs after abolition. The gameplay claim is correct; “makes all heirs fit” would merely be more precise than “marks.” Evidence: `src/game/benevolenceEngine.ts:13-21`, `src/game/eugenicsEngine.ts:55-77`, `src/game/benevolenceEngine.test.ts:199-205`. [V]
2. **The morality.ts attribution is not drift.** `moralAlignment` and `moralStanceLabel` are implemented there, and `computeMoralCompass` is deliberately re-exported. A direct canonical-source pointer is optional provenance cleanup, not a finding. Evidence: `src/game/morality.ts:1-27`, `:40-45`. [V]
3. **No blanket deletion of numeric mechanics or archive material.** Exact mechanics are the purpose of this Complete Moral-Spectrum Index (`DOCUMENTATION.md:51`). The archive is already an appendix within the stated provenance purpose. External bibliography accuracy and the COURAGE origin description were not independently audited. [U]
4. **No glossary bloat requirement.** A cross-referenced Codex index need not define every resource, office, Latin phrase, or historical abbreviation inline. Actionable ledger confusion is addressed in M1–M5; the constitutional clauses already have a canonical home at `docs/lore-doctrine-and-culture.md:13-55`. [V]
5. **Purgatio does not require a tenth row.** “All Nine Benevolent Actions (`src/game/benevolenceEngine.ts`)” is explicitly engine-scoped, and Purgatio is described immediately above at lines 180–183. [V]
6. **No required style changes** for images, em-dashes, in-universe voice, audience mixing, the hybrid-breeding cell, repeated arena parentheticals, or the subjective “Never convene it” advice. These are optional documentation-owner preferences, not verified as-built defects.
7. **The apotheosis cross-reference is not wrong.** `docs/eugenics-doctrine.md:83-110` owns the Faith/Apotheosis section and contains the corresponding gate table. [V]
8. **Initial unchecked concerns do not survive merely because they were unchecked.** Reform infiltration and economics were subsequently verified; see below. The initial reviewer’s limited office check was resolved by the design critic and direct follow-up.

## Game-design owner decisions, not documentation fixes

- **Symbiosis invariant:** If the intended design is a universal stored `0–100` range, normalize every writer in a separate code change. For this documentation pass, describe current uncapped storage and clamped consumers (M1).
- **Beast interrogation debt:** Whether `beastInterrogation` should also deposit Atrocity Debt is a balance/systems decision. Current documentation must describe its actual immediate-only path (M5).
- **Deed philosophy:** Whether benevolent deeds should reduce Notoriety or more actions should inscribe deeds is a design choice; the current negative-only ledger is what the manual must describe (M3).
- **Upkeep and office rules:** Treasury-funded upkeep, missed-cycle penalties, alignment requirements, per-office veto caps, re-assumption fees, and vote thresholds are existing behavior to document, not redesign proposals (M2/M4).
- **Progression and operative recruitment:** The citizenship duel and separate operative recruitment are existing design behavior (M6/M7).
- **Presentation:** Archive retention, image count, numeric detail, and in-universe voice are documentation-owner preferences, not game defects.

## Claims verified accurate during follow-up

- **Eugenics abolition:** Derived fitness makes every heir fit when the policy is inactive; see rejected false positive above. [V]
- **Reform infiltration:** Tyranny `≥25` selects Terror, otherwise Reform; Reform law rewriting grants `+4 Stability`, public sway grants `+5`, and reaching `100` Doctrine Spread through sway makes the nation allied. `src/game/doctrineStance.ts:15-18`; `src/game/infiltrationEngine.ts:61-84`, `:98-124`. [V]
- **Alliance/subjugation economics:** Alliance costs 150 personal DA without an Ethical Score discount; each subjugated nation contributes 40 DA/cycle and adds 25 DA/cycle occupation upkeep before other imperial finance terms. `src/game/benevolenceEngine.ts:206-227`; `src/game/financeEngine.ts:33-58`, `:232-250`. [V]
- **Pragmatic Tithe examples:** `35 → +14`, `100 → +40`, and `200 → +80` match the rounded `0.4 × DA` function and tests. `src/game/titheEngine.ts:20-33`; `src/game/titheEngine.test.ts:18-41`. [V]
- **Atrocity timing/formulas:** The one-to-three-cycle delay and typed reprisals match implementation; the missing severity/rounding context is addressed in M5. `src/game/atrocityDebt.ts:27-45`, `:53-110`. [V]
- **Offices, Purgatio/exile, Markus, benevolent values, and Divus numbers:** Verified by the design reviewer at the citations preserved in `critic_report.md`; no contradicting evidence emerged in Stage 8. [R]
- **Document structure:** All 10 local image references and 8 Markdown link instances resolve; headings and tables are coherent. [R]
- **Inventive contradiction review:** No false compromise detected among sovereign freedom/consequences, upkeep/deferred debt, separate moral ledgers, or exhaustive detail/navigation. [R]

## Traceability

| Consolidated disposition | Source findings |
| --- | --- |
| M1 | Initial zoom-out #6; design #1–2; comprehension #2; style #4; Stage 8 #1 |
| M2 | Design #3; style #1 (clemency); comprehension #9–10; Stage 8 #2 |
| M3 | Design #5; style #2; comprehension #2/#6; Stage 8 #3 |
| M4 | Design #4; style #3; comprehension #4–5; initial zoom-out #7; Stage 8 #4 |
| M5 | Style #1 (cruelty); comprehension #2/#10; Stage 8 #5; synthesizer torture/eugenics/slavery/state-field checks |
| M6 | Initial zoom-out #8; comprehension #7; Stage 8 #6; synthesizer vetting checks |
| M7 | Comprehension #8; Stage 8 #7; synthesizer dictate/operative checks |
| N1 | Design #6; style #6; comprehension #11; Stage 8 Nit #1 |
| N2 | Style #5/#8/#9/#12; comprehension #15; Stage 8 Nit #2; synthesizer tithe check |
| N3 | Initial zoom-out #5; comprehension #8; Stage 8 Nit #3 |
| N4 | Structural #1; Stage 8 Nit #4 |
| Rejected, corrected, or optional | Initial zoom-out #1–4/#8–9; design #7; comprehension #1/#3/#5/#7–14 non-actionable portions; style #7/#10–11; Stage 8 rejection list |
| No contradiction finding | Stage 5B inventive-catalyst report |

## Scope limits and unverified material

- **[U]** Historical bibliography accuracy, external-source quotations, and the COURAGE “EU” origin description were not independently verified.
- **[U]** Gameplay systems outside the listed moral/core engines and supplemental spot-checks were not audited exhaustively. In particular, this review does not certify every arena, slavery, eugenics, beast, propaganda, torture, or operative row beyond the evidence cited here.
- **[U]** The broad claim that the Imperator’s temperament changes solely from world pressure was not independently rechecked and is not relied on by any finding.
- No source code, target documentation, tests, or other review directories were modified.
