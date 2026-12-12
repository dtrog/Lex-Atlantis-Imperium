# Stage 7: Critic Report

Target: /Users/damientrog/antigravity/Lex-Atlantis-Imperium/docs/feature-overview-good-and-evil.md
FeatureRange = 1..End. Mode = REVIEW.

Review basis: this is an authoritative as-built Codex gameplay manual, not a preimplementation feature proposal. Missing Problem/Goals/Alternatives/Risks sections are not findings. In-universe voice is intentional.

## Design Critic (egm-design)

Audit complete: **no Blockers; 5 Major findings and 2 Nits**. All findings below are **documentation defects against the current as-built behavior**, not implementation proposals. Proposal-only sections such as Problem, Goals, Alternatives, and Risks were not treated as requirements for this manual.

### Findings

1. **Major — Symbiosis is documented as universally bounded, but several reviewed writers do not clamp it.**
   - **Target:** `docs/feature-overview-good-and-evil.md:23` (§I, “Symbiosis (`0–100`)”).
   - **Discrepancy:** Emancipation, democratization, humanitarian aid, officer tribunals, and religion declaration add to the stored value without an upper clamp. Repeated actions can therefore produce Symbiosis above 100. Some consumers independently clamp their local reading to 100, making the stored value and its effects inconsistent with the manual’s simple range.
   - **Concrete fix:** Describe the as-built behavior precisely: Symbiosis is a persistent axis without a universal storage cap, while individual consumers may clamp their readings. If `0–100` is the intended design instead, that requires a separate game-design/code decision to normalize every writer.
   - **Category:** Documentation defect for the current build; whether to impose a universal cap is a game-design owner decision.
   - **Evidence:** `src/game/benevolenceEngine.ts:32`, `:57`, `:84`, `:167`; `src/game/religionEngine.ts:83`; clamped consumer at `src/game/npcSentiment.ts:37`.

2. **Major — The Principled Sovereign rule is incomplete and is not the same threshold as Righteous.**
   - **Target:** `docs/feature-overview-good-and-evil.md:23` (§I, Symbiosis “is compared against tyranny for the Principled Sovereign stance”).
   - **Discrepancy:** Symbiosis ≥ Tyranny is only one condition. Principled Sovereign also requires `ethicalScore ≥ 25`, and the earlier ruthless classification takes precedence when `shadow ≥ symbiosis + 6`. This is separate from the Righteous label’s `ethicalScore ≥ 30` threshold, so an Unaligned-by-label character can be Principled Sovereign, while a Righteous character with sufficient Shadow can still be classified Ruthless & Manipulative.
   - **Concrete fix:** Add the full predicate and precedence: `ethicalScore ≥ 25`, `symbiosis ≥ tyranny`, and `shadow < symbiosis + 6`; explicitly distinguish this companion-motivation stance from `moralStanceLabel` and from Markus Tutor’s competence tiers.
   - **Category:** Documentation defect.
   - **Evidence:** `src/game/companionLore.ts:265-295`; separate ±30 label thresholds at `src/game/morality.ts:23-27` and `:40-45`.

3. **Major — The upkeep section omits the paying ledger and the actual insolvency consequences.**
   - **Target:** `docs/feature-overview-good-and-evil.md:187-204` (§III.2–3, especially “permanent per-cycle” upkeep and “bankrupt the house”).
   - **Discrepancy:** Upfront action costs use personal `dinarii`, but recurring maintenance is charged to `imperialTreasury`. The manual does not explain that a funded cycle resets the missed counter; the first missed cycle has no Opposition penalty; from the second consecutive miss onward, each obligation adds `5 + missedCycles` Opposition every cycle. Obligations remain in the ledger rather than being cancelled. The preamble also overgeneralizes: only emancipation, democratization, and humanitarian aid add maintenance among the nine listed functions; healing, rehabilitation, tribunals, pardons, and alliances do not all raise both Ethical Score and Symbiosis or create upkeep.
   - **Concrete fix:** Label upfront costs as personal-purse DA and recurring charges as state-fiscus DA/cycle. Add the missed-cycle formula and persistence rule. Change the blanket preamble to identify exactly which three actions create standing obligations.
   - **Category:** Documentation defect.
   - **Evidence:** Dual-ledger distinction at `src/game/financeEngine.ts:1-5` and `:198-215`; recurring charge/failure logic at `src/game/maintenance.ts:43-73`; cycle wiring at `src/game/strategyEngine.ts:3761-3765`; obligation creation only at `src/game/benevolenceEngine.ts:37-42`, `:62-67`, and `:97-102`.

4. **Major — The office-veto description gives quorum arithmetic but omits the veto’s trigger and re-assumption behavior.**
   - **Target:** `docs/feature-overview-good-and-evil.md:28` (§I, “Reputational Teeth”).
   - **Discrepancy:** A player cannot determine when the Ethics veto applies from this manual. Justiciar-Prime vetoes only when `ethicalDebt > that office’s maxEthicalDebt`; the cap varies by office. Ordinary investiture needs 3/5 approvals and the Throne 4/5, as the manual says, but the missing per-office trigger prevents useful Purgatio planning. Also, resuming an already-unlocked office costs 50 DA and bypasses a new Council vote, while the alignment requirement is still checked.
   - **Concrete fix:** State the per-office `maxEthicalDebt` comparison, point readers to the office dossier for each cap, and distinguish first investiture from 50-DA re-assumption without a re-vote. Preserve the existing accurate 3/5 versus 4/5 explanation.
   - **Category:** Documentation defect / missing operational facts.
   - **Evidence:** `src/game/polityEngine.ts:1509-1526`, `:1582-1584`; re-assumption at `:1450-1482`; example differing caps at `:360-367` and `:603-610`.

5. **Major — “Every major act” and its Notoriety wording obscure which deeds actually affect the ledger.**
   - **Target:** `docs/feature-overview-good-and-evil.md:168` (§II.11, “Deeds & Brands”); related broad wording at `:15`.
   - **Discrepancy:** Not every major act calls `recordDeed`: within this same manual, abolishing eugenics, healing a psyche, proposing an alliance, and performing Purgatio do not inscribe a deed. Moreover, Notoriety sums only negative ethical weights; positive deeds neither increase nor reduce it. Global Opposition is also not simply deed weight: the derived index combines rival-faction influence with `round(notoriety / 4)`, then the persistent `oppositionPower` eases toward that target during cycle advancement.
   - **Concrete fix:** Replace “Every major act” with “Actions that explicitly call `recordDeed`.” State that only unethical deed weights increase Notoriety, benevolent deeds do not erase it, and deed recording itself does not directly change Ethical Score or Tyranny.
   - **Category:** Documentation defect affecting the score/deed/opposition separation.
   - **Evidence:** Negative-only Notoriety at `src/game/deedsEngine.ts:61-71`; deed recording without direct score mutation at `:36-58`; opposition derivation at `src/game/strategyEngine.ts:161-166` and easing at `:3751-3759`; counterexamples at `src/game/benevolenceEngine.ts:14-21`, `:107-131`, `:206-227`, and `src/game/lifeSimEngine.ts:700-717`.

6. **Nit — The apotheosis sentence obscures when the Imperator office is actually required.**
   - **Target:** `docs/feature-overview-good-and-evil.md:165` (§II.11, “three-gate ascent … that requires the Imperator office”).
   - **Discrepancy:** Declaring the religion checks only prior declaration, Dominance ≥85, and 500 DA; it does not check the office. The Imperator office is mandatory for `Imperator Deus` and `Divus`. The sentence can incorrectly discourage an eligible non-Imperator from establishing the creed early.
   - **Concrete fix:** Split the prerequisites by rite: “Religion: no office requirement; Imperator Deus and Divus: Imperator required.” All listed numeric gates and costs are otherwise correct.
   - **Category:** Documentation defect / ambiguous gate timing.
   - **Evidence:** `src/game/religionEngine.ts:64-76`, compared with `:99-119` and `:198-225`. The linked sibling table states this distinction accurately at `docs/eugenics-doctrine.md:103-110`.

7. **Nit — The supposedly complete benevolent-action catalogue excludes the playable Purgatio action described immediately above it.**
   - **Target:** `docs/feature-overview-good-and-evil.md:182-200` (§III.1–2, “All Nine Benevolent Actions”).
   - **Discrepancy:** The table is exhaustive only for functions located in `benevolenceEngine.ts`, not for the manual’s complete clemency catalogue. `performPurgatioRitual` is a separate playable action in `lifeSimEngine.ts`, so its absence makes “All Nine” misleading in the wider “Complete Moral Ledger” context.
   - **Concrete fix:** Either add a tenth, clearly cross-engine Purgatio row with its 60-DA cost and effects, or retitle the table “The nine functions in `benevolenceEngine.ts`” and explicitly cross-reference Purgatio in §III.1.
   - **Category:** Documentation completeness defect.
   - **Evidence:** `src/game/lifeSimEngine.ts:700-717`; UI invocation at `src/App.tsx:1444-1448`.

### Claims verified accurate in the reviewed scope

- **Ethical Score and stance labels:** `-100…+100`, Ruthless ≤−30, Unaligned −29…+29, Righteous ≥30, and character-creation inputs from traits, rolled stats, sigil, and companion all match `src/game/morality.ts` and `src/game/moralCompass.ts`.
- **Alignment-gated offices:** Executioner/Torturer use ≤−15; Diplomat/Psychiatrist use ≥15; the other reviewed offices, including Imperator, are `any`. The warning is enforced on application and office re-assumption. See `src/game/authorityLifeEngine.ts:272-285` and `src/game/polityEngine.ts:1348-1349`, `:1450-1453`.
- **Doctrine and reform infiltration:** Tyranny ≥25 selects Terror, otherwise Reform; Reform law rewriting gives +4 Stability, public sway gives +5, and reaching 100 Doctrine Spread through sway flips the nation to allied. See `src/game/doctrineStance.ts:15-18` and `src/game/infiltrationEngine.ts:61-85`, `:98-129`.
- **Benevolent-row values:** Apart from the specifically excluded known heir-fitness issue, the listed costs and immediate numerical effects for emancipation, democratization, aid, psyche healing, inmate rehabilitation, officer tribunals, pardons, and alliances match `src/game/benevolenceEngine.ts`. The stated standing-charge amounts and their permanence also match the reviewed maintenance implementation.
- **Divus numbers and terminal result:** Religion 85 Dominance/500 DA; deification 50 Faith/1,000 DA/120 Aether; Divus 80 Faith, every known nation allied or subjugated, 3,000 DA/200 Aether, and `apotheosis_divus` are correct. Spread Faith supports Faith and conversion but is not itself a Divus gate.
- **Alliance/subjugation economics:** Alliance costs 150 personal DA without an Ethical Score discount and rejects already allied/subjugated nations. Each subjugated nation contributes 40 DA to the state fiscus and adds 25 DA occupation upkeep, for +15 DA/cycle before other imperial finance terms. See `src/game/benevolenceEngine.ts:206-227` and `src/game/financeEngine.ts:41-58`, `:232-257`.
- **Purgatio and exile:** Purgatio costs 60 DA, grants up to +22 Ethical Score, removes up to 5 Ethical Debt, and has no monetary-debt prerequisite. `ethicalDebt ≥24 && dominance <85` produces `codex_infamiae_exile`. See `src/game/lifeSimEngine.ts:700-717` and `src/game/strategyEngine.ts:175-190`.
- **Markus, Tithe, and atrocity debt:** Markus Tutor uses competence thresholds 0/26/52/84/120 and takes over at Tutored/52 without reading Ethical Score; the Pragmatic Tithe rounds `0.4 × DA`, matching all three examples; atrocity debts use the documented one-to-three-cycle delay and typed reprisals, with settlement amounts rounded and final Opposition/Suspicion clamped. The Advance Cycle pre-warning also exists at `src/App.tsx:569-575`.

### Not checked

- Historical bibliography accuracy, external-source quotations, image existence, and lore/citation provenance.
- Non-partition gameplay claims in the arena, slavery, eugenics beyond the excluded known issue, beast, propaganda, torture-technique, and operative tables, except where a supplied source or targeted cross-reference was needed above.
- Sibling documents were consulted only for relevant cross-references; they were not audited wholesale.
- No tests were executed; this was a read-only source-and-test inspection. The specifically excluded known heir-fitness finding was not duplicated.

## Structural Critic (egm-structural)

### Finding

- **Nit — lines 3–5, opening archival-metadata blockquote.** Line 3 lacks a Markdown hard line break, while line 4 ends with two spaces. Consequently, **Codex Classification** and **Principium** render on the same wrapped line in a standard Markdown renderer, but **Archival Seal** starts on a new line. This makes the intended three-entry title metadata visually inconsistent.
  - **Concrete fix:** Add two trailing spaces after `Complete Moral Ledger` on line 3, matching line 4, or place each metadata entry in its own blockquote paragraph.

### Checks passed

- Heading hierarchy is coherent: one H1; sequential H2 sections **I–VI**; H3 subsections **II.1–II.11** and **III.1–III.4**; no skipped heading levels or numbering breaks.
- Section ordering is logical for an as-built manual: moral model, feature ledger, benevolence mechanics, operative doctrine, archive, then provenance/cross-references.
- Tables have consistent delimiters and column counts; lists and image syntax are well formed.
- All **10 local image references** resolve to existing files under `src/assets/images/`.
- All **8 Markdown link instances** (6 unique documents) resolve to existing files under `docs/`; the referenced `gameplay-complete-guide.md` §IX also exists at line 311.
- Internal references to §I and §V are consistent, and the descriptive headings make the document navigable as an in-game manual. No Blocker or Major structural findings.

## Style Critic (egm-style)

Reviewed target lines 1–265 against the supplied persona, feature-spec standard, and repository guidance. No proposal-template omissions were treated as defects. No code fact-check was performed; code-dependent interpretations below are unverified.

No Blocker findings.

1. **Major — §III.2 and §III.4, lines 178, 187–199, 209: the clemency/upkeep generalization contradicts the action table.** **CALIBRATE.** Lines 187 and 209 say clemency raises Ethical Score and Symbiosis and adds permanent recurring upkeep, while cruelty pays later. However, Heal Psyche changes neither moral meter; Rehabilitation, *Iudicium Militum*, Amnestia, and Alliance list no recurring upkeep; several actions lack one or both moral gains; and arena/eugenics entries elsewhere describe immediate cruel penalties. This misleads budgeting.
   - Replace line 187 with: “Clemency has no single cost model. Emancipation, democratization, and humanitarian aid add per-cycle upkeep; other actions have immediate political costs or only affect their targets.”
   - Replace line 209’s opening with: “Some clemency actions incur recurring upkeep. The three cruel acts below instead defer the listed Opposition or Suspicion settlement; other cruel acts may impose immediate penalties.”
   - Change “virtue carries” to “some virtues carry” in line 178, and rename the last table column **Ongoing Upkeep / Other Consequences** so its benefit entries fit.

2. **Major — Markus introduction versus §I, lines 9, 15, 25: “one ledger” conflicts with the separate Ethical Score and deed records.** **CALIBRATE.** The quotation says every instrument writes to one `-100`…`+100` ledger, but the next section says deed recording does not itself change Ethical Score and instead feeds Notoriety/Global Opposition. Preserve the voice but distinguish the mechanisms: “These instruments do not write to a single ledger: explicit effects move the `-100` to `+100` Ethical Score, while deed weights separately build Notoriety and Global Opposition.” This also avoids implying that actions such as Heal Psyche necessarily produce either moral delta.

3. **Major — §I heading and “Power Is Never Gated by Ethics,” lines 13, 26–28: the absolute power-gate claim needs an explicit office exception and narrower “sole check” wording.** **CALIBRATE.** Office investiture is itself access to powerful roles, so “Never a Power Gate” sits awkwardly beside ethical thresholds for Executioner, Torturer, Diplomat, and Psychiatrist. “Sole alignment check” also invites confusion with the score-dependent NPC and Ethics-veto rules in line 28.
   - Retitle the section **Advisory Reputation; Limited Office-Eligibility Gates**.
   - Write: “No sovereign power act is locked behind an alignment floor. Ethical Score thresholds apply to office investiture only: …”
   - Replace “sole alignment check” with **sole office-investiture eligibility gate**.

4. **Major — §I, lines 17–23: “Principled Sovereign stance” overloads the established stance taxonomy.** The table defines Ruthless, Unaligned, and Righteous as Ethical Score stances, but line 23 introduces a fourth-sounding stance governed by Symbiosis versus Tyranny without explaining its category or thresholds. Explicitly identify **Principled Sovereign** as a separate assessment, ending, or counsel classification, and state that it does not alter `moralStanceLabel`; link its governing section and thresholds. If it is instead a fourth alignment stance, add it to the table and explain its different inputs. The correct classification was not checked by this lens.

5. **Major — §III.2–3, lines 192, 197–199, 205: percentage deltas are ambiguous between relative percentages and points on a 0–100 meter.** **CALIBRATE.** For example, `-12% Dominance` can mean subtract 12 points or reduce the current value by 12%, a material gameplay difference. Use one convention consistently, preferably bare meter deltas such as `+2 Dominance`, `−12 Dominance`, and `+14 Opposition`, or explicitly “percentage points.” Retain `%` only for genuine percentage thresholds such as line 165’s `≥85% Dominance`. Apply the same convention in the strategic counsel. The engine’s actual arithmetic was not checked by this lens; the reader-facing ambiguity is present regardless.

6. **Major — §II.11, line 165: the three apotheosis gates are compressed into an ambiguous slash-separated sentence.** “Religion at `≥85%` Dominance / `500 DA`” makes the reader work to separate the gate name, threshold, and cost.
   - Rewrite as a numbered list: “**Religion:** requires `≥85%` Dominance and `500 DA`; **Imperator Deus:** requires `≥50` Faith, `1,000 DA`, and `120 Aether`; **Divus:** requires `≥80` Faith, every nation allied or subjugated, `3,000 DA`, and `200 Aether`, and grants terminal `apotheosis_divus` victory.”
   - Keep the Imperator-office prerequisite and the non-gating role of Spread the Faith in separate opening sentences.

7. **Nit — §II.9, “Sentient Hybrid Breeding,” line 150: the Clemency column contains a prerequisite and warning, not a clemency application.** **RELOCATE.** Move “Accessible once Genetic Splicing is researched” into a shared prerequisite note. In the Clemency cell, state “No clemency-specific application; the procedure always records a grave deed,” or leave the cell as an em dash and put the grave-deed warning beneath the table. This prevents the column layout from presenting hybrid breeding as a merciful use.

8. **Nit — §III.3, line 206: `(+4 / +5)` has no labelled cases.** The reader cannot tell which operation or condition produces each Stability increase, and the values are easily confused with Humanitarian Aid’s `+10 Stability` in line 194. Replace the pair with two explicitly labelled mechanics, for example “[operation/condition A] grants `+4 Stability`; [operation/condition B] grants `+5 Stability`.” The identities of those cases were not checked by this lens.

9. **Nit — §II.10, line 157: subjugation tribute and upkeep do not share an explicit time unit.** “`+40 DA` cycle tribute (`-25 DA` upkeep)” can read as recurring tribute with an unspecified one-off or recurring charge. Rewrite as: “Subjugation yields `40 DA/cycle` tribute and costs `25 DA/cycle` in upkeep.” Add a net figure only if the engine actually combines just those two values; that arithmetic was not checked by this lens.

10. **Nit — §III.3, line 205: “Never convene it” overstates strategic advice without a decision condition.** **CALIBRATE.** The listed costs support caution, not an absolute prohibition. Use: “Avoid convening it at Strained or Critical Threat unless the state can absorb the immediate Dominance and Opposition losses.” This preserves the warning while allowing the player to make the tradeoff.

11. **Nit — §II.6, line 121: the arena columns repeat the same chariot-racing and retired-tournament parenthetical.** **DROP / RELOCATE.** Keep each cell focused on its contrasting use, then place one shared sentence below the table: “Both columns use `CombatArena3D`; *Ludi Cursus* remains non-combat chariot racing, and auto-resolved tournaments are retired.” This removes duplicate wording without losing mechanics.

12. **Nit — §II.8, line 141: “`+12` Ethics” is inconsistent with the defined numeric term “Ethical Score.”** Change it to **`+12 Ethical Score`**, matching line 191 and the terminology established in §I. This avoids suggesting that “Ethics” is a separate resource.
