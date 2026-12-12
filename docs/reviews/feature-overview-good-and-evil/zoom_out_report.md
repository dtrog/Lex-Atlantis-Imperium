# Stage 5: Initial Zoom Out Report

Target: /Users/damientrog/antigravity/Lex-Atlantis-Imperium/docs/feature-overview-good-and-evil.md
FeatureRange = 1..End, DetailedRange = N/A.

## Part A: Zoom Out reviewer (egm-zoom-out)

Verdict: Pass with Major revisions. The document has a clear objective: one reference mapping every clemency and iron instrument to the single ethical ledger, with the claim that ethics never gates power. It is not over-engineered, because it is documentation. Its main problems are altitude (too much duplicated detail) and a few claims that drift from the code. Files read by the reviewer: the target, morality.ts, benevolenceEngine.ts, titheEngine.ts, doctrineStance.ts, markusTutorEngine.ts, atrocityDebt.ts, and the sourceRef lines of tortureEngine.ts. It did not read the other listed goldfish files, did not check operativeEngine.ts or imperialDictates.ts, and ran only a quick grep of src/ for office alignment gating.

Context sufficiency: passes. The opening quote, section I and the section II intro state the what and the why.

### Findings

1. **Major. Section III.2 table, "Abolish Eugenics" row.**
   - The doc says it "marks **all heirs `fit`**".
   - `abolishEugenics` in benevolenceEngine.ts only resets `eugenicsPolicy` to inactive and adds +12 ethicalScore. It never touches heirs.
   - Either the claim is wrong, or the heir change lives elsewhere and should be cited.

2. **Major. Stance label and file attribution (section I, lines 17-25).**
   - The doc cites `moralAlignment` and `moralStanceLabel` in morality.ts, and `computeMoralCompass` there too.
   - morality.ts only re-exports the compass from `moralCompass.ts`. Its header says power engines must import from `moralCompass`, never from morality.ts (guarded by doctrineQuarantine.test.ts).
   - Point readers to moralCompass.ts for the compass, as section VI already does.
   - The code uses internal stance values good/neutral/evil, which map to Righteous/Unaligned/Ruthless. Say so once.

3. **Major. Altitude and duplication.**
   - The overview restates exact numbers that live in code and sibling docs: all nine benevolent action deltas (III.2), tithe figures, Markus thresholds, the Divus gates, the atrocity-debt formulas (III.4) and the spectacle lethality penalties.
   - Each is a drift risk; finding 1 is already an example.
   - Recommendation: keep the clemency-versus-iron framing and the "ethics never gates power" thesis. Replace numeric tables with links to the source file or canonical doc, or add a "verified against code at commit X" note.

4. **Major. Section V Restricted Foreign Intelligence Archive (18-row file list).**
   - Provenance trivia with raw PDF filenames, duplicating the section II key table.
   - Entries such as KR CommentCode (#13) are not tied to any feature in the doc.
   - Collapse to a pointer or move to a bibliography.
   - Row 7 describes COURAGE as an "EU" handbook while the section II key table gives no origin. Cite consistently or drop it.

5. **Nit. Aether Coil precedent (section II.5).** The doc lists Aether Coil, Iron Chair and The Wheel together under KUBARK IX-H Pain. The code gives Aether Coil "IX-G Debility / IX-H Pain". Align the wording.

6. **Nit. Symbiosis range (section I).** The doc says Symbiosis is `0-100`. In benevolenceEngine.ts the symbiosis adds are not clamped. Cite where the range is enforced or drop the claim.

7. **Nit. Office alignment gate (section I, line 26).** The doc says investiture is the only alignment check (wicked at <= -15, benevolent at >= 15). The reviewer confirmed a gate exists (PolityView.tsx, authorityLifeEngine.test.ts `officeAlignmentWarning`) but not the +-15 values or the "sole check" claim. Section I says Executioner and Torturer are `wicked` while section II.2 groups "Interrogator / Executioner / Torturer" as one clemency-capable row. Confirm the Interrogator seat is `any`.

8. **Nit. Unverified claims.**
   - "Conduct-driven doctrine ... at `100` Doctrine Spread" (III.3) and "+4 / +5 stability" were not found in doctrineStance.ts, which only returns reform or terror.
   - The Trial of Spirit (9999.9999) and "both pass; only the ledger shifts" were not checked.
   - The 150 DA alliance cost is confirmed; the +40 DA tribute and -25 DA upkeep live in a different engine and were not confirmed.

9. **Nit. Cosmetic.** Em-dash-heavy epigraph and 10 inline images in a reference doc. House style; the images add no information.

### Verified accurate (per reviewer)
- Tithe rate 0.4 and examples (35 DA gives +14, 200 DA gives +80).
- Markus tiers and the Tutored threshold of 52, with competence ignoring ethicalScore.
- doctrineStance uses `tyranny >= 25`, not ethics.
- Atrocity-debt due-cycle and severity divisors, and the three live depositors.
- Benevolence deltas for emancipate, democratize, aid, rehabilitate, tryOwnOfficers, pardon, alliance (except the heir claim in finding 1).

## Part B: Inventive Catalyst (egm-inventive-catalyst, Mode: REVIEW)

**No false compromise detected.** No advisory Major or Nit findings.

Verification against the supplied implementation:

- **Sovereign power versus moral consequences:** The manual expressly separates freedom to act from reputational and political consequences rather than presenting unrestricted power as consequence-free (`docs/feature-overview-good-and-evil.md:15-28`). Office eligibility is explicitly identified as the exception (`:26`). This is an intentional game-design boundary, not a documentation defect.
- **Clemency upkeep versus cruelty's deferred debt:** The two models are distinct and mechanically supported. Emancipation, democratization, and humanitarian aid add standing obligations (`src/game/benevolenceEngine.ts:37-42`, `:62-67`, `:97-102`), which `applyMaintenance` funds each cycle and penalizes after sustained underfunding (`src/game/maintenance.ts:43-73`). Atrocity debt is separately queued and settled on its due cycle (`src/game/atrocityDebt.ts:30-45`, `:53-110`). The manual presents these as asymmetric path-level trade-offs, not an unavoidable either/or compromise (`docs/feature-overview-good-and-evil.md:185-209`).
- **Separate score, deeds, and conduct ledgers:** Deed recording updates deeds and Notoriety without directly changing Ethical Score (`src/game/deedsEngine.ts:36-58`), while foreign doctrine reads Tyranny rather than Ethical Score (`src/game/doctrineStance.ts:13-18`). The manual explains those boundaries directly (`docs/feature-overview-good-and-evil.md:15-27`). This separation prevents double-counting and preserves independent consequences; it is not false coupling or fragmentation.
- **Detail versus maintainability:** The exhaustive feature ledger is supported by a compact provenance table and links to system-specific guides (`docs/feature-overview-good-and-evil.md:254-264`). That already supplies a documentation-oriented navigation pattern without sacrificing the Codex's exhaustive player reference.
