# Stage 5: Initial Zoom Out Report

Target: /Users/damientrog/antigravity/Lex-Atlantis-Imperium/docs/lore-doctrine-and-culture.md
Note: the first zoom-out run was stopped; the catalyst's first run failed with HTTP 402. Both were re-run once. Reports below are from the re-runs.

## Part A: Zoom Out (egm-zoom-out)

Scope note from reviewer: the target is a lore reference, judged on fitness as a canonical reference. Reviewer spot-checked only the Tithe rate, creed costs, and vignette IDs in culturaeEngine.ts. It did not read all supplied files in full.

### ZO-1 (Major) Chronicle count contradicts itself in five places
- Scope: intro quote ("memorize the nine chronicles of *Culturae*"), Vol. XIV row ("nine canonical chronicles drawn from ten seeded vignettes"), Section IV heading ("The Eleven Canonical Chronicles"), Section IV preamble ("ten doctrine chronicles ... eleven canonical chronicles — nine profiled below"), Section VII row ("10 *Culturae* chronicle vignettes").
- Rationale: a reader cannot tell if the canonical number is 9, 10 or 11.
- Code check (reviewer): culturaeEngine.ts has 10 IDs (cult_silicon_tear to cult_bellum_totale) plus cult_dual_ethics and cult_manus_velium, which the doc says are not profiled. Reviewer did not trace which IDs come from NEW_CODEX_STORIES.
- Fix: derive one number from code; use it everywhere, or add the two missing profiles.

### ZO-2 (Major) Hard-coded game constants copied into prose
- Scope: Section I (AMS row, Pragmatic Tithe bullet), Section IV #9, Vol. VIII row. Examples: 0.4 per DA; 500/1,000/3,000 DA; 80 faith; 120/200 Aether; 40 DA tribute vs 25 DA upkeep; 12%/5%/3% rates; Apotheosis stages 1-4.
- Rationale: values live in titheEngine.ts (PRAGMATIC_TITHE_RATE) and religionEngine.ts (CREED_COST_DA, DEIFICATION_COST_DA, DIVUS_COST_DA); prose will drift.
- Fix: link to the owning doc/constant, or add a sync note.

### ZO-3 (Major) Duplicated content with several owners
- Scope: Section V (ten inquiries), Section VI oath, Seven Pillars table vs "Seven Governance Pillars" list in Section III; "Five Governing Enforcement Clauses" heading is followed by 4 bullets plus a separate §8.6-8.8 bullet after a stray blank line.
- Rationale: doc claims "Derived faithfully" / "Inscribed directly" but re-transcribes source text by hand; two lists named "Seven ..." mean different things.
- Fix: keep this doc as narrative/index layer; rename the two "Seven" lists; make the clause count match the list.

### ZO-4 (Major) Cross-references the reviewer could not confirm
- Scope: Section VII table; Pragmatic Tithe bullet; Concilium Umbrae bullet. Items: `public/assets/aistudio/Atlantis_AI_Governance_Framework_f16c8674` (no extension), `CombatArena3D`, §13.6/§13.9 (clause table lists only §13.2), §M.10-M.11 chronicle profile, §9.10, §9.11, §10.8 not checked. `doctrineQuarantine.test.ts` is cited without a path.
- Fix: verify references; use full paths.

### ZO-5 (Nit) Altitude: engine detail mixed with lore
- Scope: Section III "Sworn Companionship & Chancery Oversight" ("Tutored" threshold, `speculator`, `CombatArena3D`); parentheticals `ethicalScore`, `tyranny ≥ 25`.
- Fix: move mechanics to gameplay-complete-guide.md; keep in-world statements.

### ZO-6 (Nit) Placement and scope
- Scope: document title and "See also" list. One file covers constitution, history, succession, culture, catechism, oath, provenance; overlap with artwork-gallery.md and expandedDoctrineLore.ts. No split needed; state which doc owns what.

Reviewer overall: not clean; ZO-1 to ZO-3 are the structural problems.

## Part B: Inventive Catalyst (egm-inventive-catalyst, Mode: REVIEW)

Reviewer spot-checked and found accurate: Pragmatic Tithe 0.4/DA; Apotheosis 500/1,000/3,000 DA with 120/200 Aether; `speculator` takeover trigger and Tutored tier 2; AMS 40/30/20/10 and 50/25/15/10; tribute 40 vs upkeep 25; doctrineQuarantine.test.ts exists; 12% vs 5%/3% debt rate is reconciled in text. Read longer docs only partly; system prompt only to §0.12.

### IC-1 (Major) Two chronicle layers in code treated as additive in the doc
- Scope: Section IV, Vol. XIV row, Markus's opening quote, Section VII.
- Claim: `createInitialCulturaeEntries` ships 11 hand-written entries plus 10 mapped from `NEW_CODEX_STORIES` (21 entries). Five stories exist twice with different text/titles (Crucible's Blind Heir, Praetorian Kernel, Mirror That Watches, Elevatio, Bellum Totale). The doc never mentions the overlap; "nine drawn from ten" is inaccurate.
- Proposed resolution: single typed record per chronicle, with codex entry and vignette both derived from it; or label overlaps as "recital" vs "scholarly" versions.
- Secondary liabilities: one-time content merge may lose intentional wording differences; shared schema couples expandedDoctrineLore.ts (currently import-free) to culturae types.

### IC-2 (Major) Prose duplicates engine facts; only guard is a prose regex test
- Scope: whole document with `src/game/doctrineFidelity.test.ts`.
- Claim: the test pins counts but not numeric claims; changing `CREED_COST_DA` would pass silently while rewording could break the test.
- Proposed resolution: a reconciliation test importing the constants and asserting each appears in the doc; or `{{CONST}}` placeholders rendered at build.
- Secondary liabilities: formatting-sensitive assertions (`1,000 DA` vs `1000`); templating adds a build artifact and DocMarkdown must read rendered output; couples test to engine refactors.

### IC-3 (Nit) Catechism count test is table-wide
- Scope: Section V.2 recitation table and the test's `^\| \d+ \| \*` count. A future numbered table changes the count; ten answers not tied to a constant.
- Proposed resolution: scope the test to the slice between `### 2. Mandatory Recitation` and `## VI.`, or move the catechism into a typed constant.
