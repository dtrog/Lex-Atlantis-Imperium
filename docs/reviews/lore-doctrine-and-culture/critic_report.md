# Stage 7 Critic Review — lore-doctrine-and-culture.md (PARTIAL)

**Target:** `docs/lore-doctrine-and-culture.md` · FeatureRange 1..End

**Status: partial.** The stage coordinator ended with HTTP 402 (credit or in-flight limit) before it assembled this report.

| Reviewer | Status |
| :--- | :--- |
| `egm-style` | Completed; full output below, verbatim. |
| `egm-design` | Not collected. The reviewer finished, but its output was never handed back to the main session. |
| `egm-structural` | Not collected. Its outcome is unknown. |

Re-run `egm-design` and `egm-structural` before you treat this stage as complete.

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
