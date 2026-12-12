# Stage 8: Intermediate Zoom Out Report

Target: /Users/damientrog/antigravity/Lex-Atlantis-Imperium/docs/feature-overview-good-and-evil.md
FeatureRange = 1..End. Reviewer = egm-zoom-out. Mode = REVIEW.

## Verdict

**Pass with Major revisions. No Blockers.** The manual’s purpose and altitude are appropriate for an authoritative, complete moral-spectrum index. The review should converge on **7 consolidated Major documentation defects and 4 low-priority Nit groups**, not the much larger stacked count produced by repeating the same concerns across lenses.

Unless explicitly described as report-only, code evidence below was personally read by the reviewer. No tests were run.

## Prioritized consolidated edit set

### 1. KEEP/MERGE — Major: Symbiosis storage and the companion Principled Sovereign predicate

**Merge:** initial zoom-out #6; design critic #1–2; comprehension #2 (actionable portion); style critic #4.

**Target:** line 23, §I.

**Problem:** `0–100` is not a universal stored bound, and “compared against tyranny” omits both the Ethical Score requirement and ruthless-classification precedence. Principled Sovereign is a companion-motivation classification, not a fourth `moralStanceLabel` or a Markus tier.

**Minimal fix:** Replace the latter half of line 23 with one compact explanation:
- stored Symbiosis is not universally clamped to `0–100`; some consumers clamp their local reading;
- Principled Sovereign requires `ethicalScore ≥ 25`, `symbiosis ≥ tyranny`, and `shadow < symbiosis + 6`;
- it is separate from the ±30 public stance label and Markus’s competence tiers.

The missing predicate justifies Major severity; the cap alone should not remain a second Major.

**Evidence:** unclamped writes at `src/game/benevolenceEngine.ts:32`, `:57`, `:84`, `:167` and `src/game/religionEngine.ts:83`; clamped consumer at `src/game/npcSentiment.ts:29-38`; full predicate and evil-first branch at `src/game/companionLore.ts:257-269`, `:279-295`; separate public label at `src/game/morality.ts:23-27`, `:40-45`.

### 2. KEEP/MERGE — Major: upkeep ledger, missed-cycle rules, and clemency generalization

**Merge:** design critic #3; style critic #1’s clemency portion; comprehension #9–10 where relevant.

**Target:** lines 178, 187–205, §III.2–3.

**Problem:** The preamble implies every clemency action raises both meters and creates upkeep. Only emancipation, democratization, and humanitarian aid add standing obligations. Upfront DA costs use personal `dinarii`; maintenance is paid from `imperialTreasury`. “Bankrupt the house” obscures that distinction, and the actual underfunding rules are absent.

**Minimal fix:**
1. Replace line 187’s blanket statement with: clemency has no single cost model; only those three actions add recurring upkeep.
2. Change “virtue carries” at line 178 to “some virtues carry,” and rename the table’s last column **Ongoing Upkeep / Other Consequences**.
3. Add one note after the table: upfront costs are personal-purse DA; recurring charges are state-fiscus DA/cycle; a funded cycle resets `missedCycles`; the first consecutive miss adds no Opposition; from miss two onward each obligation adds `5 + missedCycles` Opposition per cycle; obligations remain in the ledger.
4. In line 204, direct the player to fund the **imperial treasury**, not vaguely avoid bankrupting “the house.”

**Evidence:** personal upfront deductions and the only three `addMaintenance` calls at `src/game/benevolenceEngine.ts:37-42`, `:48-67`, `:78-102`; non-uniform effects in the same file at `:107-149`, `:156-227`; purse/fiscus distinction at `src/game/financeEngine.ts:1-5`, `:198-215`; exact maintenance behavior at `src/game/maintenance.ts:43-73`; cycle invocation at `src/game/strategyEngine.ts:3761-3765`.

### 3. KEEP/MERGE — Major: deeds, Notoriety, and Global Opposition are not one ledger

**Merge:** design critic #5; style critic #2; comprehension #2 and #6 (actionable portions).

**Target:** lines 9, 15, and 168.

**Problem:** “Every major act” is false, and the current wording does not explain that positive deeds neither raise nor reduce Notoriety. Global Opposition is not a direct deed-weight total. The opening’s poetic “one ledger” intensifies the contradiction with the technically correct separation introduced immediately afterward.

**Minimal fix:**
- At line 9, preserve the voice but say instruments enter the **moral record**, with explicit effects moving Ethical Score and deed weights separately building Notoriety.
- At line 168, replace “Every major act” with “Actions that explicitly call `recordDeed`”; state that only negative ethical weights increase Notoriety and benevolent deeds do not erase it.
- At line 15 or 168, add one sentence: when rival factions exist, their average influence plus `round(notoriety / 4)` forms the derived Opposition target; persistent `oppositionPower` then eases toward that target. Recording a deed does not itself directly change Ethical Score or Tyranny.

**Evidence:** deed recording and negative-only Notoriety at `src/game/deedsEngine.ts:36-71`; counterexamples with no `recordDeed` at `src/game/benevolenceEngine.ts:14-21`, `:107-131`, `:206-227`; Opposition derivation/easing at `src/game/strategyEngine.ts:161-166`, `:3751-3759`.

### 4. KEEP/MERGE — Major: office veto trigger and re-assumption behavior

**Merge:** design critic #4; style critic #3; comprehension #4 and the relevant part of #5. Initial zoom-out #7 is otherwise resolved, not an independent finding.

**Target:** heading at line 13 and lines 26–28.

**Problem:** The manual supplies quorum arithmetic but not the Ethics veto’s actual trigger. It also omits that re-assuming an unlocked office costs 50 DA and bypasses a new vote while still enforcing alignment. “Sole alignment check” is needlessly absolute beside the other score-dependent reactions.

**Minimal fix:**
- Retitle §I to **Advisory Reputation; Limited Office-Eligibility Gates** or similarly narrow wording.
- Replace “sole alignment check” with “alignment-based office-investiture eligibility requirement.”
- Add: Justiciar-Prime vetoes when `ethicalDebt > office.maxEthicalDebt`, with caps varying by office; ordinary offices need 3/5 and the Throne 4/5; unlocked-office re-assumption costs 50 DA, does not re-vote, and still checks alignment.
- Link the existing office dossier/BFT section in `docs/gameplay-complete-guide.md:106-125` rather than reproducing all 22 caps.

**Evidence:** alignment on application and re-assumption at `src/game/polityEngine.ts:1450-1482`; Ethics trigger and vote thresholds at the same file `:1495-1526`, `:1582-1584`.

### 5. NEW/SHARPEN — Major: deferred atrocity debt coexists with immediate penalties, and beast interrogation is excluded

**Target:** lines 208–209, §III.4.

**Problem:** “Instead of an immediate penalty” is factually false. The broad phrase “coercive interrogation” also catches beast-assisted interrogation in ordinary reading, although that separate function does not deposit atrocity debt. Style critic #1 noticed the general immediate/deferred overgeneralization but did not capture the beast exception.

**Minimal fix:** Replace the opening two sentences with: some cruel acts have both immediate and deferred consequences; coercive-flagged techniques in `interrogatePrisoner`, unfit-heir termination/enslavement, and `killSlave` deposit the listed debt **in addition to** their immediate effects; `beastInterrogation` has immediate effects but does not use this debt path. Keep the existing due-cycle and settlement formulas.

**Evidence:** immediate score/Tyranny/Shadow effects plus debt at `src/game/tortureEngine.ts:91-114`; beast path with immediate effects and no debt at the same file `:161-196`; slave killing at `src/game/slaveEconomyEngine.ts:99-114`; heir termination at `src/game/eugenicsEngine.ts:91-105`; heir enslavement/debt at the same file `:140-155`.

### 6. NEW — Major: Trial of Spirit row omits failed doctrinal answers and the citizenship duel

**Target:** line 64, §II.1.

**Problem:** “Both pass; only the ledger shifts” is accurate only for the moral inquiry’s accepted merciful/ruthless choices, not as a description of the whole Trial. Other doctrinal options can be rejected, and citizenship requires every active inquiry plus a Regula Octava duel victory. This is a genuine progression blocker for a fresh reader.

**Minimal fix:** Scope the row to the **Moral Character inquiry**, and add one shared sentence below the table: merciful, balanced, and ruthless moral rulings can pass with different Ethical Score shifts; doctrinally misaligned answers fail; Civis Atlantis additionally requires all active inquiries and the duel victory.

**Evidence:** rejected `isAligned: false` answers at `src/game/polityEngine.ts:40-52`, `:61-74`, and answer enforcement at `:1255-1277`; accepted moral alternatives at `:100-124`; final citizenship requirements at `:1203-1209` and the summons text at `:1175-1178`.

### 7. NEW — Major: dictates and operative execution are separate systems

**Target:** line 215, §IV introduction.

**Problem:** The compressed sentence implies Vol. XIX Dictates are executed by the autonomous cadre. Dictates are Imperator-only law applications; operatives are separately spawned for DA and each recruited operative runs its own role during cycle advancement.

**Minimal fix:** Split line 215 into two sentences distinguishing **Imperator-applied Dictates** from the **independently recruited Operative Cadre**, and say each recruited operative acts once per cycle. Do not imply that choosing a dictate spawns the cadre or that the cadre applies those laws.

**Evidence:** operative spawning at `src/game/operativeEngine.ts:56-87`; per-cycle role execution at the same file `:265-275`; separate Imperator-only dictate application at `src/game/strategyEngine.ts:1229-1250`.

## Low-priority consolidated Nits

1. **KEEP/MERGE/DOWNGRADE — Apotheosis timing and readability, line 165.** Merge comprehension #11’s actionable part, design #6, and style #6. Keep this **Nit**, not an additional Major. Split Religion, Imperator Deus, and Divus into three bullets and state explicitly that Religion has no office requirement, while the latter two require the Imperator office. Preserve Spread the Faith as supportive rather than a gate. Evidence: `src/game/religionEngine.ts:64-76`, `:99-119`, `:198-225`.

2. **DOWNGRADE/MERGE — Numeric terminology and units, lines 141, 157, 192, 197–199, 205–206.** Combine style #5, #8, #9, #12 and comprehension #15 into one editorial Nit. Use additive meter points rather than ambiguous `%` for Dominance/Opposition deltas; say `40 DA/cycle` tribute and `25 DA/cycle` occupation upkeep; label Reform law rewriting as `+4 Stability` and public sway as `+5 Stability`; change `+12 Ethics` to `+12 Ethical Score`. Evidence: additive arithmetic at `src/game/benevolenceEngine.ts:33`, `:161-167`, `:190-192`, `:220`; infiltration cases at `src/game/infiltrationEngine.ts:61-84`, `:98-124`; recurring subjugation economics at `src/game/financeEngine.ts:33-58`, `:232-250`.

3. **KEEP — Aether Coil citation, line 105.** Add that Aether Coil also cites §IX-G Debility; the current shared §IX-H citation is incomplete rather than wholly wrong. Evidence: `src/game/tortureEngine.ts:35-45`.

4. **KEEP — Metadata rendering, line 3.** Add the missing Markdown hard break after “Complete Moral Ledger,” matching line 4. This is the structural critic’s valid Nit.

## Reject or take no action

- **Reject initial zoom-out #1, heir-fitness Major.** The reviewer’s inference is contradicted by derived fitness. Abolition does not mutate each heir object, but an inactive policy makes `isHeirFit` return true for every heir, and the regression test asserts no unfit heirs remain. The manual’s gameplay claim is correct. Optionally change “marks” to “makes” for precision, but do not count a defect. Evidence: `src/game/eugenicsEngine.ts:55-77`; `src/game/benevolenceEngine.test.ts:199-205`.
- **Reject initial zoom-out #2 as a Major.** `moralAlignment` and `moralStanceLabel` really are in `morality.ts`, and `computeMoralCompass` is deliberately re-exported there. A direct canonical-source pointer would be optional provenance cleanup, not reader-facing drift. Evidence: `src/game/morality.ts:1-27`, `:40-45`.
- **Reject altitude/detail Major #3 and archive Majors (initial #4; comprehension #12).** `DOCUMENTATION.md` explicitly classifies this as the **Complete Moral-Spectrum Index**, so exact mechanics are intentional. The archive is within the manual’s stated provenance purpose; raw filenames, duplicate KUBARK/OSS entries, and KR CommentCode do not create a gameplay blocker. Do not replace numeric tables with commit-stamped vagueness. External bibliography accuracy itself was not independently audited.
- **Reject all three comprehension Blockers and its remaining glossary/lore Blocker-to-Major escalations.** A Codex index with sibling cross-references need not define every resource, Latin office, or historical abbreviation inline. The actionable moral-model confusion is already captured above; the rest would encourage redundant glossary bloat.
- **Reject design critic #7 / comprehension #9 on Purgatio.** “All Nine Benevolent Actions (`benevolenceEngine.ts`)” is expressly engine-scoped, and Purgatio is described immediately above. A tenth row is not required.
- **No required action** for images, em-dashes, in-universe voice, audience mixing, hybrid-cell presentation, repeated arena parentheticals, or the subjective “Never convene it” strategic advice. These are optional taste edits, not the smallest drift-fix set. Image existence and historical provenance were report-only checks, not personally repeated.
- Initial #8’s unverified doctrine/alliance concerns should not survive as findings merely because the first reviewer did not check them. The later critic verified them; this synthesis also personally confirmed the alliance deduction and the labeled Reform infiltration cases cited above.

## Owner decisions versus documentation fixes

- **Only the desired Symbiosis normalization is an open game-design owner decision:** if `0–100` is intended as a universal stored invariant, code must be changed separately. For this documentation pass, describe the current uncapped storage and clamped consumers rather than prescribing a rebalance.
- Ethics-gated offices, veto caps, upkeep asymmetry, immediate-plus-deferred cruelty, negative-only Notoriety, citizenship duels, separate operative recruitment, and apotheosis gates are existing design behavior. The required action is documentation alignment, not redesign.
- Archive retention, image count, and in-universe presentation are documentation-owner preferences, not defects in this review.

## Proposed final severity count

**0 Blockers · 7 Majors · 4 consolidated Nit groups.** The seven Majors are the numbered edit groups above. This count removes duplicated lens findings, rejects the false heir-fitness and morality-attribution claims, downgrades apotheosis and numeric wording, and adds the missed citizenship and operative-system defects.
