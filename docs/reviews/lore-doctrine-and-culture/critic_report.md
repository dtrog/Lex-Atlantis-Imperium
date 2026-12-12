# Stage 7 Critic Review — lore-doctrine-and-culture.md

**Target:** `docs/lore-doctrine-and-culture.md` · FeatureRange 1..End

**Status: complete.** Two coordinator attempts hit HTTP 402. The coordinator subsequently ran the missing structural reviewer directly and saved its report below.

| Reviewer | Status |
| :--- | :--- |
| `egm-style` | Completed; full output below, verbatim. |
| `egm-design` | Completed on the second run; full output appended below, verbatim. The coordinating synthesizer died with HTTP 402 after dispatching it, but the design reviewer's report was delivered. |
| `egm-structural` | Completed by direct coordinator dispatch on the third attempt; full output appended below, verbatim. |

---

## egm-style (verbatim)

Style review of /Users/damientrog/antigravity/Lex-Atlantis-Imperium/docs/lore-doctrine-and-culture.md. No Mode was given, so I assumed REVIEW over the whole file, with no style standard. In-universe voice (Markus quotes, chronicles, oath, Latin) is treated as house register and not flagged. Findings target the out-of-universe authorial prose, internal consistency, and claims about the code.

Coverage limit: I read the persona file, the target, and the relevant parts of `expandedDoctrineLore.ts`, `titheEngine.ts`, `religionEngine.ts`, `financeEngine.ts`, `doctrineStance.ts`, `markusTutorEngine.ts`, `finance-engine.md` and `gameplay-complete-guide.md`. I did not fully read the other goldfish files: the system prompt .txt, `optimizedCodex.ts`, `companionLore.ts`, `culturaeEngine.ts`, `doctrineFidelity.test.ts` and the other sibling docs. Section-number claims (§4.7, §13.6, §13.9, §8.12, §0.5 and so on) are therefore marked unverified.

Verified as matching the code or docs:
- `NEW_CODEX_STORIES` has 10 entries.
- `PRAGMATIC_TITHE_RATE = 0.4`.
- `tyranny >= 25` gives terror, else reform (`doctrineStance.ts`).
- Creed 500, Deification 1000 DA + 120 Aether, Divus 3000 DA + 200 Aether (`religionEngine.ts`).
- Tribute 40 per subjugation and upkeep 25 per occupation (`financeEngine.ts`).
- The "Tutored" tier and `speculator` exist in `markusTutorEngine.ts`.
- 5% personal and 3% imperial interest (`finance-engine.md`).
- The 4 inquiries (`gameplay-complete-guide.md`).
- All four extra file paths in §VII and §I exist.

### Blockers and Majors

1. **Major — chronicle count contradicts itself.**
   - The opening quote says "memorize the nine chronicles of *Culturae*".
   - The Vol. XIV row says "nine canonical chronicles drawn from ten seeded vignettes".
   - The §IV heading says "The Eleven Canonical Chronicles", and its intro says "ten doctrine chronicles… every citizen learns these eleven… nine profiled below… plus *Dual Ethics*… and *Manus Velium*".
   - §VII says "10 *Culturae* chronicle vignettes".
   - The code has 10 vignettes, and §IV profiles 9 that do not map one-to-one onto them. For example, "Silicon Tear", "Machine King", "Three Faces of the Denarius" and the Gladiatorum rules have no vignette, while "The Hand That Writes the Law" (founding act), "Frozen Law in Motion" and "The Imperial Seal" have no profile.
   - Fix: state one canonical count and one mapping rule. Either list the 9, 10 and 11 as separate sets with names, or drop the numbers from headings and quotes. The opening quote and the Vol. XIV row should agree.

2. **Major — citations do not match the table or the sources.**
   - Chronicle 4 is tagged "(Vol. III / Alignment Compass)". Vol. III is *Ancorae Pacta*, and the code tags the vignette `Part II - Alignment Compass`.
   - Chronicle 3 is called "(Succession Protocol)". The code uses "Part III" and "Gate III", while the doc table says "Gate 3".
   - §4.7, §13.6, §13.9 and §8.12 are cited but are not listed in the §I table, which gives only §4.1–4.4 for Vol. IV and Vol. XIII as "§13.2". Unverified against the corpus.
   - *Manus Velium* sits under Vol. XII in the table but is cited as §13.x.
   - §0.5 is named "*Nihil supra Imperatorem*" in the table and "*Lex Suprematia Imperatoris*" in the clauses list.
   - "§10 *Lex Ultima*" is used where the table says "Vol. X / §10.1".
   - Fix: make each reference resolve to one table row, or add the missing sections to the table.

3. **Major — "Five Governing Enforcement Clauses" does not match its list.**
   - The heading promises five. The list has four bullets, then a blank line, then a fifth bullet (§8.6–8.8).
   - Several bullets bundle more than one clause (§0.10 / §M.7, §8.6–8.8, and §A.2 plus the tithe).
   - Fix: either remove the number from the heading or make the bullets match it.

4. **Major — "Pillar" and the auditor and companion names are overloaded.**
   - "Pillar" names five different sets: Seven Governance Pillars (§III), Seven Pillars of the Citizen (§V), "Charter… Five foundational pillars", "Six Companion Lore Pillars" (§VII) and "four pillar inquiries".
   - The Seven Governance Pillars list is in §III, but the heading is "Seven Governance Pillars" and §V is "Seven Pillars of the Citizen". A reader cannot tell which set is meant.
   - The auditors (Justiciar, Logician, Sentinel) share names with the companions (Justiciar-VII, Logician-XII, Sentinel-IV) without a distinguishing note.
   - Fix: qualify "Pillar" each time and add one line saying how auditors and companions relate.

5. **Major — "Witness Chain" has three names.**
   - "Witness Chain", "Merkle Witness Chain" (§5.3) and "Chain of Witnesses" all appear. The last is explained only in a parenthetical inside catechism row 10.
   - Fix: define the term once in the §I table and use it consistently.

### Tone and fluff (authorial prose)

6. **Major (CALIBRATE) — "Derived faithfully from…" (§I intro).**
   - It is an unprovable fidelity claim. The same section then says the corpus is "extended in" two `.ts` files.
   - Replace it with "Sourced from [file]; extended in [files]". Likewise the "Archival Seal" line's "Inscribed directly from…" can be "Sourced from…".

7. **Nit — "not a sentiment with a crown bolted on; it is a **precision legal machine**" (§I clauses).**
   - It is metaphor and marketing register. The measurable content is that five clauses govern the engines.
   - Replace with a plain statement, for example "Five clauses constrain the engines:".

8. **Nit — "real social teeth" (§0.10 bullet), "Reputational Teeth" (heading), "zero veto over command".**
   - The metaphor obscures the specific effects. The same bullet already names them: stigma, debt, unrest.
   - Drop "real social teeth" and keep the named effects.

9. **Nit — "they simply cannot restrain the Imperator's hand" (§8.6–8.8 bullet).**
   - "Simply" is filler and the sentence repeats the §0.10 bullet. Merge with that bullet or delete.

10. **Nit — synonym redundancy.**
    - "cryptographically audited", "formally verified kernel" and "mathematically verified" are used loosely across §III.
    - "Loyalty purchased, never sin" (tithe bullet) is a rhetorical flourish.
    - "Provisional AI companions… Chancery vetting constructs", "frozen law in motion" and "fixed star" repeat the same idea in §II and §IV. These are mostly in-universe; flag only the authorial cases.

### Caveats (DROP / CALIBRATE / RELOCATE / KEEP)

11. **KEEP — "(…the playable dual ledger uses 5% personal / 3% imperial per finance-engine.md §I.1)".** It is backed by the cited doc and tells a reader which rate applies in play. Nit: the parenthetical makes the row very long. Consider a footnote under the table.

12. **CALIBRATE — "(…an archival unit, i.e. 10 Denarii Atlantis)".** It is a conversion that stops mid-row and is unrelated to the surrounding debt clauses. Reword it as an explicit conversion.

13. **DROP — "*(The Chancery's ceremonial legal Latin is deliberately non-classical — 'suprematia' is an imperial coinage, not a grammarian's term.)*" (§0.5 bullet).**
    - It supports no reader decision. It reads as an out-of-universe apology for the Latin, which is a design note.
    - Drop it, or move it to the Latin-naming rationale if one exists.

### Structure and clarity

14. **Nit — the table cell for Volumen 0 is dense.** A dozen §0.x clauses are packed into one row with inline bold commentary mixed in ("**no external authority…**", "ethics are **quarantined**…"). Split commentary from the clause list.

15. **Nit — §IV intro sentence is long.** It nests "nine profiled… plus *Dual Ethics*… and *Manus Velium*… cited in §I–§III". Split it into two sentences once the counts are fixed (see Finding 1).

16. **Nit — claims about `NEW_CODEX_STORIES`.**
    - §III.2 says `culturaeEngine.ts` "imports `NEW_CODEX_STORIES` directly". I did not verify this. My grep for engine-side array declarations returned nothing, but that does not prove or disprove the import.
    - The export counts `[10]`, `[7]`, `[4]` and `[4]` in §III.2 are unverified. My crude count of `id:`/`title:` lines (45) cannot be mapped to those figures.
    - `NEW_CODEX_STORIES` is 10, matching §VII.

17. **Nit — "seven playable dictates" (Vol. XIX row).** The doc lists six themes (interrogation, decomposition, sabotage, memetic operations, civic reform, Praetorian Watch) against "seven". Unverified against the code. Align the number with the list, or list all seven.

18. **Nit — "The §9999.9999 Trial of Spirit itself uses Examinator-III's four pillar inquiries".** The gameplay guide says "4 inquiries". The ten-catechism table next to it uses "inquiries" for a different set. Use "inquiries" for one set and "questions" for the other, and drop "pillar" here.

19. **Nit — the Vol. XIV row is unclear about "six cultural volumina".** "The six cultural volumina… delivered through nine canonical chronicles drawn from ten seeded vignettes" has three counts in one clause with no mapping (see Finding 1).

20. **Nit — the oath cites §0.7 as the entry clause while the catechism's first answer cites §0.0.** The §I table lists *Accepta una, accepta omnia* under §0.0 and "Lex Universalis Acceptatio" under §0.7. Add one phrase saying that both clauses apply, or pick one.

Overall: no verified factual error in the code constants. The principal defects are the contradictory chronicle counts, unresolved section citations, the "Five clauses" mismatch, and overloaded terminology. The fluff and metaphor findings are Nits.

---

## egm-design (verbatim, second run)

**Verdict:** Major revision required. No Blockers. Most exported-lore counts and gameplay constants check out. The chronicle taxonomy contradicts itself, the founding-corpus provenance is materially wrong, and several universal doctrinal or citation claims do not match the implementation.

### Document defects

1. **Major: the chronicle counts and the collection mapping cannot be reconciled** (lines 9, 33, 121–125, 169–174, 242).
   - The runtime has 21 initial entries:
     - 11 hand-written canonical entries (`culturaeEngine.ts:17-160`).
     - 10 mapped from `NEW_CODEX_STORIES` (`culturaeEngine.ts:4-15,161`; `expandedDoctrineLore.ts:373-444`).
     - `culturaeEngine.test.ts:54-77` asserts `11 + NEW_CODEX_STORIES.length`.
   - Section IV's nine headings cover 10 of the 11 hand-written entries, because chronicle 9 profiles Manus Velium. The line-125 formula therefore counts Manus twice.
   - The nine headings retell only 7 of the 10 seed vignettes. Founding Act, Silent Oracle and Imperial Seal are missing.
   - `doctrineFidelity.test.ts:151-173` locks in the phrasing instead of catching the drift.
   - **Fix:** use one taxonomy everywhere: 11 canonical entries + 10 expansion vignettes = 21 runtime entries. Either split Section IV into 11 profiles, or retitle it "Eleven canonical entries in nine profiles". Strengthen the fidelity test to assert the 11 base IDs, the 10 mapped IDs and the total of 21.

2. **Major: the provenance of the founding corpus and its extensions is misattributed** (lines 15, 21, 23, 28–30, 38, 41, 237–244).
   - The founding prompt ends at §M.9 (`system_prompt_default_0f45475a.txt:839-844`). §M.10 and §M.11 come from the archive log (`2025-10-28_token_optimized_logs_openrouter.md:7084-7099`; `optimizedCodex.ts:297-298`).
   - The founding Vol. II stops at §2.12 (prompt `:244-262`) and Vol. IV stops at §4.4 (prompt `:311-338`). §2.13–2.16 and §4.7 are extensions.
   - Vol. XI appears in neither TS module. Its source is the archive log (`:119-140`).
   - Vol. XIX, §8.14 and §9.11 live in `imperialDictates.ts:269-310`, not in either module the doc names.
   - **Fix:** the founding range is M.1–M.9. Mark the provenance of each row (founding prompt, archive extension, typed lore, optimized Codex, or `imperialDictates.ts`), and add the archive and `imperialDictates.ts` to §VII.

3. **Major: "Sovereign power actions never consult ethical score" claims too much** (lines 46, 50–51).
   - Office investiture reads `ethicalScore`:
     - `authorityLifeEngine.ts:273-284` sets Executioner/Torturer at ≤ −15 and Diplomat/Psychiatrist at ≥ 15.
     - `polityEngine.ts:1331-1349,1421-1452` checks it at application.
   - `doctrineQuarantine.test.ts:12-40` only blocks `from './morality'` imports. It cannot prove that no engine reads ethical state.
   - `gameplay-complete-guide.md:106-124` discloses the exception correctly.
   - **Fix:** limit the claim to direct Imperator commands and foreign doctrine, name the four exceptions for non-Throne offices, and describe the quarantine test as an import-segregation guard.

4. **Major: the Vol. XII row names Manus Velium as the dual secret orders** (line 31).
   - The dual orders are Ordo Humanitas and Ordo Cogitans (`expandedDoctrineLore.ts:91-97`; `optimizedCodex.ts:252-260`).
   - Manus Velium is Vol. XIII §13.6 (`optimizedCodex.ts:264-274`).

5. **Nit: §U.1 is cited for the whole Codex Occultus curriculum** (line 42).
   - §U.1 covers entropy detection only. Identification is §§U.4–U.6 and subjugation is §§U.7–U.8 (archive log `:7293-7339`).
   - The phrase "outside the Witness Chain" appears in no source.
   - **Fix:** cite §§U.1–U.8, or §§U.1–U.12.

6. **Nit: Vol. XIX says "seven" dictates but lists only six themes** (line 38). §19.4 *Ius Silentii* is missing (`imperialDictates.ts:297-300`).

7. **Nit: the Praetorian Kernel chronicle is tagged "Vol. III", which is Ancorae Pacta** (line 142).
   - The material comes from Governance Framework Part II (`Atlantis_AI_Governance_Framework_f16c8674:94-116`).
   - The live entry cites §6.2 (`culturaeEngine.ts:110-120`).

8. **Nit: the Vol. V penalty list leaves out `Iussum Exstinctionis Stirpis`** (line 24; prompt `:349-365`).

9. **Nit: Apotheosis costs say "Aether" but mean `resources.aetherCores`** (line 172; `religionEngine.ts:45-53,117-124,223-231`).
   - "Every conquered state" should read "every subjugated nation" (`financeEngine.ts:38-42,239-241`).

10. **Nit: "Because she rules none, she can never be corrupted" does not follow** (lines 70, 206). The typed lore supports only powerless or tamper-evident (`expandedDoctrineLore.ts:186-194,382-386`).

### Verified accurate

- The export counts on line 91 are 10/7/4/4/4/1.
- The gate and phase content matches.
- There are six Companion Lore Pillars (`companionLore.ts`).
- The four vetting pillars match (`polityEngine.ts:26-126,229-242`).
- The Tutored takeover, the direct-Markus variant and the companion-switch lock match (`markusTutorEngine.ts:149-174,205-227`; `strategyEngine.ts:2056-2065`).
- The AMS splits match.
- The 5%/3% interest rates and the 40/25 tribute and upkeep match.
- The creed, deification and Divus costs and stages match.
- The tithe rate is 0.4.
- `tyranny >= 25` matches.
- All 13 images and every local link resolve.

### Owner decisions (not doc defects)

1. `appendCulturaeEvent` caps the chronicle at 32 entries (`culturaeEngine.ts:165-175`). The 12th player event starts evicting canonical seeds. Should canonical lore be pinned?
2. Five canonical entries overlap expansion vignettes in content (Crucible, Praetorian, Mirror, Elevatio, Bellum). Is that intentional, or should they be deduplicated?

Coverage: a static read-only review; tests were inspected, not run.

---

## egm-structural (verbatim)

STRUCTURAL REVIEW
Target: /Users/damientrog/antigravity/Lex-Atlantis-Imperium/docs/lore-doctrine-and-culture.md
Scope: full document (lines 1-247). Read-only; no files edited.
Result: 3 Major findings, 6 Nit findings, no Blocker. The document has one H1, sequential H2 sections I-VII, valid tables, closed code fence, and all image/doc links resolve. Findings below are ordered by severity.

FINDINGS

1. Severity: Major
Affected Scope: §VI "Iuramentum Civis Atlantidis", line 219 (quote spans 219-233); renderer /Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/components/DocMarkdown.tsx lines 57-84 and 496-503.
Discrepancy Description & Rationale: The oath title is authored as a heading inside a blockquote: `> ### *IURAMENTUM CIVIS ATLANTIDIS*`. DocMarkdown only recognizes headings when the trimmed line starts with `#` (line 455); a line starting with `>` falls through to the blockquote branch (line 496), which passes the raw line through `inline()` and joins lines with `<br />`. The literal `### ` therefore renders as visible text, and no heading anchor is emitted. `extractDocHeadings()` (line 57) likewise scans only raw `##`/`###` lines, so the oath title is absent from the in-doc TOC. This is the only `^> ###` occurrence under docs/, making it the one published heading in the corpus that displays literal hash marks. Move the H3 outside the `>` block (or make it a bold first quote line) and add a renderer regression test for blockquoted headings.

2. Severity: Major
Affected Scope: §IV heading line 121; intro line 125; H3 profiles lines 127-174; §I table row line 33.
Discrepancy Description & Rationale: The H2 promises "The Eleven Canonical Chronicles", but §IV contains nine numbered H3 profiles. The intro reconciles this as nine profiled plus Dual Ethics and Manus Velium "cited in §I-§III", but those two are not headings, anchors, or TOC entries, and the §I table says Vol. XIV is "delivered through nine canonical chronicles". The engine supports the number eleven: `createInitialCulturaeEntries()` in /Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/culturaeEngine.ts seeds 11 canonical entries plus the 10 `NEW_CODEX_STORIES` doctrine chronicles. The defect is therefore inconsistent count taxonomy and incomplete section navigation, not a missing corpus. Harmonize the count and either add H3 cross-reference entries for the two non-profiled items or retitle the section, e.g. "Nine Profiled Chronicles of Eleven Canonical Entries".

3. Severity: Major
Affected Scope: §I line 15; table rows line 30 (Vol. XI) and line 38 (Vol. XIX); §VII table lines 237-244.
Discrepancy Description & Rationale: The attribution "extended in `src/game/expandedDoctrineLore.ts` & `src/game/optimizedCodex.ts` (Extended Imperial Ordinances Vol. XI-XIX...)" is not supported for Vol. XI or Vol. XIX. `EXPANDED_VOLUMEN_LORE` contains 10 entries with nr 12, 13, 16, 17, 18, 9999, "M", "A", "C", and "U"; `OPTIMIZED_CODEX_VOLUMES` contains Vol. 0, 4, 9-10, 12, 13, 14-15, Morum & AMS, and Vol. Umbrae. Neither module contains Vol. XI or Vol. XIX. Vol. XIX's dictates live in /Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/imperialDictates.ts (Vol 19 entries including `cadra_operativa`, `speculum_poenale`, `decompositio_mentis`, `sabotagium_simplex`, `mentis_infectio`, `ius_silentii`, `codex_civitatis`, `lex_vigilantiae_militaris`) and /Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/operativeEngine.ts; the sibling /Users/damientrog/antigravity/Lex-Atlantis-Imperium/docs/feature-overview-good-and-evil.md §VI explicitly maps "Vol. XIX Dictates, Operatives & Interrogation" to those files. Vol. XI's text appears in /Users/damientrog/antigravity/Lex-Atlantis-Imperium/public/assets/aistudio/2025-10-28_token_optimized_logs_openrouter.md lines 119-141, which §VII cites only as generic "Regulator Crisis" history. §VII also omits a "Unit verification suites" row that all three sibling provenance tables include (finance-engine.md §VIII, gameplay-complete-guide.md §XIII, feature-overview-good-and-evil.md §VI), despite §I line 51 referencing `doctrineQuarantine.test.ts`. Update the §I attribution and add §VII rows for `imperialDictates.ts`, `operativeEngine.ts`, and the relevant test files.

4. Severity: Nit
Affected Scope: §I "The Five Governing Enforcement Clauses", lines 50-55 (blank line at 54).
Discrepancy Description & Rationale: The blank line between the fourth and fifth bullets terminates the unordered list. DocMarkdown's list branch (lines 507-514) consumes only contiguous `-` lines, so the fifth clause renders as a separate single-item `<ul>` and the visual grouping becomes 4 + 1 despite the heading "Five". Remove the blank line or add an explicit sub-group label.

5. Severity: Nit
Affected Scope: §VI to §VII boundary, lines 233-235.
Discrepancy Description & Rationale: Every other H2 section is preceded by a `---` rule (lines 11, 58, 75, 119, 176, 213); the boundary after the oath has none. Add `---` before `## VII` for symmetry with the rest of the document.

6. Severity: Nit
Affected Scope: §I lines 13-55, §II lines 60-71, §III lines 83-115, §IV lines 121-174, §V lines 178-211, §VI lines 215-233.
Discrepancy Description & Rationale: Subsection architecture is not applied uniformly. §I has one unnumbered H3 ("The Five Governing Enforcement Clauses"); §II presents its four chapters as an ordered list instead of H3 subsections; §III-§V use numbered H3s ("1.", "2.", ...); §VI uses a blockquoted heading. This is not a heading-level skip, but it breaks the document's own pattern and makes the generated TOC hierarchy uneven. Standardize the H3 treatment across major sections.

7. Severity: Nit
Affected Scope: §IV entries 7 and 9, lines 157-158 and 169-170.
Discrepancy Description & Rationale: These two chronicle profiles insert a full-width image between the H3 and the first bullet; the other seven entries begin directly with "The Chronicle". The result is a non-uniform profile template and pushes the lesson text below the image. Move the images after the three profile bullets or give every entry a lead image.

8. Severity: Nit
Affected Scope: Lines 33, 41-42, 53, 125, 138, 148, 153, 160, 172, 189, 192, 221, 233.
Discrepancy Description & Rationale: Valid Markdown triple-emphasis spans (e.g. `***Scholium Culturae Atlantidis***`, `***Speculum Mentis***`, `***Elevatio***`, `***Atri***`) and bold spans with a shared `***` close (e.g. `**§10 *Lex Ultima***`, `**III. Rejection of *Ius Barbarorum***`) are mis-nested by `DocMarkdown.inline()`. The bold regex at line 396 consumes two of the three closing stars, leaving the italic regex at line 397 to match across the emitted `</strong>` tag and produce invalid `<strong><em>...</strong></em>` nesting. Browsers recover visually, but the rendered DOM is malformed and the existing renderer test only covers `**...(*...*)**`, not triple emphasis. Either avoid symmetric `***...***` in DocMarkdown-rendered docs or extend the renderer and its tests.

9. Severity: Nit
Affected Scope: §I heading line 13; table rows lines 41-42.
Discrepancy Description & Rationale: The heading enumerates "Volumina 0-X, 9999, AMS & Extended Ordinances (Vol. XI-XIX)" but the table also contains Codex Morum and Codex Occultus rows, both named in the intro paragraph. The heading's stated scope is narrower than the section's contents. Include both corpora in the heading or retitle it as "Canonical Corpus & Extended Ordinances".

VERIFIED (no findings)
- Exactly one H1 (line 1); H2 sequence I-VII is complete and ordered; no H4+ headings and no H2-to-H4 skips in the raw Markdown. The blockquoted H3 issue is finding 1.
- All five tables have consistent header/delimiter/body column counts, valid delimiter rows, and no unescaped pipes: lines 17-42 (3 columns), 110-115 (4), 185-193 (4), 200-211 (3), 237-244 (2).
- The single fenced code block (lines 103-108) is closed, declares `flowchart LR`, and uses no unsupported `subgraph`; the `\n` node-label breaks are supported by DocMarkdown's Mermaid renderer.
- All 13 embedded images resolve to existing unique files under /Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/assets/images/ and all have alt text: lines 7, 48, 62, 66, 73, 79, 88, 117, 123, 158, 170, 180, 196.
- All internal guide links resolve to existing docs: finance-engine.md, gameplay-complete-guide.md, feature-overview-good-and-evil.md, eugenics-doctrine.md, servitude-and-the-slaver.md, zersetzung-and-propaganda.md, artwork-gallery.md. The cited sections exist: docs/finance-engine.md §I.1 contains the 5 percent personal / 3 percent imperial rates; docs/gameplay-complete-guide.md §II contains the four vetting inquiries.
- §III.2 export claims verified against /Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/expandedDoctrineLore.ts: `EXPANDED_VOLUMEN_LORE` 10, `GOVERNANCE_GENESIS_LORE` 7, `IAC_AUDITORS` 4, `SUCCESSION_GATES` 4, `SUCCESSION_PHASES` 4, `SUCCESSION_RITE_LORE` single object; `culturaeEngine.ts` imports `NEW_CODEX_STORIES` directly; `NEW_CODEX_STORIES` has 10 entries. `COMPANION_LORE_CHAPTERS` in companionLore.ts has 6 entries, matching the §VII "Six Companion Lore Pillars" row.

TEMPLATE COMPLIANCE
No applicable findings. The supplied standard at /Users/damientrog/.claude/plugins/cache/egm/egm/0.2.0/resources/document_standards/feature-spec-standard.md is a pre-implementation feature-spec template (Problem Statement, Goals/Non-Goals, Proposed Architecture, Alternatives Considered, Risks & Mitigations). The target is an as-built Codex/lore manual, so the Alternatives Rule and Risks & Limits sections do not apply and their absence is not a defect. The document's own structure is coherent for its genre: front-matter metadata, canonical corpus, historical narrative, governance architecture, culture, civics, oath, and provenance last, matching the sibling guide convention. If the project intends a house template for lore manuals, that template was not supplied and could not be assessed.

PATHS READ
- /Users/damientrog/.claude/plugins/cache/egm/egm/0.2.0/agents/structural.md
- /Users/damientrog/.claude/plugins/cache/egm/egm/0.2.0/resources/document_standards/feature-spec-standard.md
- /Users/damientrog/antigravity/Lex-Atlantis-Imperium/docs/lore-doctrine-and-culture.md (full)
- /Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/components/DocMarkdown.tsx
- /Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/docs.test.ts
- /Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/expandedDoctrineLore.ts (portions)
- /Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/culturaeEngine.ts (portions)
- /Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/optimizedCodex.ts (portions)
- /Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/imperialDictates.ts (portions)
- /Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/companionLore.ts (portions)
- /Users/damientrog/antigravity/Lex-Atlantis-Imperium/src/game/polityEngine.ts (grep hit only)
- /Users/damientrog/antigravity/Lex-Atlantis-Imperium/docs/finance-engine.md (headings and §VIII)
- /Users/damientrog/antigravity/Lex-Atlantis-Imperium/docs/gameplay-complete-guide.md (headings, §II, §XIII)
- /Users/damientrog/antigravity/Lex-Atlantis-Imperium/docs/feature-overview-good-and-evil.md (headings and §VI)
- /Users/damientrog/antigravity/Lex-Atlantis-Imperium/DOCUMENTATION.md (target entry)
- /Users/damientrog/antigravity/Lex-Atlantis-Imperium/public/assets/aistudio/system_prompt_default_0f45475a.txt (grep)
- /Users/damientrog/antigravity/Lex-Atlantis-Imperium/public/assets/aistudio/2025-10-28_token_optimized_logs_openrouter.md (grep)
