# Stage 6: Comprehension Report

Target: /Users/damientrog/antigravity/Lex-Atlantis-Imperium/docs/feature-overview-good-and-evil.md (FeatureRange 1..End; reviewer read the target only, no standard, no Goldfish context).

**What this proposes**
The document is a player-facing and designer-facing catalogue of the game's moral system, "Lex Atlantis: Imperium". It argues that every game action, whether merciful ("Clemency Register") or cruel ("Iron Register"), feeds one reputation number (Ethical Score, -100 to +100) and a separate Notoriety figure. These figures only change how the world reacts. They never block what the player can do, apart from a few office appointments. It lists each feature with its clemency and iron versions, gives exact numbers for the nine "benevolent actions", describes a deferred "atrocity debt" mechanic for cruelty, and lists the real-world intelligence manuals the design draws on. It also points to the source files that implement each part.

**How the existing system works, per this document**
The player is a sovereign (Imperator) in a game world. A mentor or shadow figure, Markus Vellus, comments and eventually takes over as adviser. Ethical Score changes only through explicit action effects, set at character creation from traits, stats, lineage and an AI companion. Deeds build Notoriety and "Global Opposition" separately. Stance labels (Ruthless, Unaligned, Righteous) come from the score using thresholds of +-30. Conduct, measured by a "tyranny" value, drives foreign doctrine, alliance costs and the Imperator's temperament. The score does not drive them. Clemency actions pay an immediate benefit and then a recurring upkeep per cycle. Cruel actions create deferred "debts" that land as Opposition or Suspicion a few cycles later. Only some offices (Executioner, Torturer, Diplomat, Psychiatrist) have an alignment requirement.

## Findings

1. **Blocker.** Document opening and Section I. Terms used with exact numbers but never defined or linked: "Imperator", "Imperium", "cycle", "Dominance", "Opposition", "Tyranny", "Imperial Suspicion", "Notoriety", "Global Opposition", "State Control", "Stability", "Doctrine Spread", "Regulatory Grip", "Psyche", "Criminal Record", "Faith", "Aether", "DA". "DA" is never expanded though "Denarius Atlantis" appears in A.2. How "Dominance" differs from "Opposition" is unstated; no glossary or link.

2. **Blocker.** Lines 15 and 23-25 (Ethical Score, Ethical Debt, Symbiosis, Notoriety). Score said to change "only by explicit engine effects" and to be set at creation from "traits + rolled stats + house lineage (sigil) + AI companion". "Ethical Debt" is used (Purgatio removes 5; exile trigger `ethicalDebt >= 24`) but never defined or related to Ethical Score. The statement that deeds do not change the score sits uneasily with "Deeds & Brands" and "Reputational Teeth". How Symbiosis is "compared against tyranny" for the "Principled Sovereign stance" is unexplained; that fourth stance is never defined.

3. **Blocker.** Section II intro and keys table (lines 42-57). "Clemency Register (Codex Morum)" and "Iron Register (Lex Ultima)" are never defined, nor why they are tied to those legal codes. The "Key / Foreign Intelligence Precedent" table is a legend of abbreviations (KUBARK, STASI, ...) cited later, but the text does not say so.

4. **Major.** Line 26 "Office investiture" and the BFT veto in line 28. "BFT", "Ethics seat", "five voters", "3 approvals / 4/5" unexplained. `wicked`/`benevolent`/`any` seat categories appear only here. "Never gated" conflicts with the office gates.

5. **Major.** Section I clause table and clause citations (0.5, 0.10, A.2, 2.10, 10, M.7, 8.5-8.7; "Vol. XIX", "Vol. I", "Volumen VIII"). Never says where these are defined or whether in-game legal text, design spec or lore. The "Engine Enforcement" column's first row, "Power actions never consult ethicalScore", contradicts the office gating in line 26.

6. **Major.** Deeds vs Ethical Score (line 15, line 168, Section II.11 "Deeds & Brands"). How deeds, Notoriety, Opposition and Imperial Suspicion relate is never stated. Several benevolent actions write a `mercy` or `reform` deed and also raise Ethical Score by a separate effect, obscuring the claimed separation.

7. **Major.** Section II tables (Citizen Forging, Trial of Spirit, Legifer, "Precedent" column). Undefined lore terms: "Trial of Spirit", "Libitinarius", "Professions of Blood", "Ludi Asyli / Captivorum / Unterkind", "Supplicium Gallinaceum", "Consort's Duel", "Manciparius-V", "UNTERKIND", "Legio Superorganico", "Gene-Vats", "Bureau of Heredity", "Vivarium Imperii", "Singularity Spires", "Aether Coil". Unclear which are playable features. Several "Clemency Application" cells are not actions ("Leave skulls unmeasured", "Unused by merciful magistrates").

8. **Major.** Section II.5 torture/interrogation table. Techniques cited (e.g. "KUBARK IX-H Pain") but not explained; no clemency column; "DDD", "sourceRef", "Mirror of the Soul", "Interrogative Suggestibility" unexplained. Section IV "Operative Cadre" ("nine-specialist") and "Imperial Dictates" said to run "autonomously every cycle" with no explanation of members or triggers.

9. **Major.** Section III.2 "All Nine Benevolent Actions". Nine rows listed, but M.1-M.11 and the Purgatio ritual (line 182) are separate; unclear if Purgatio counts. "Heal Psyche ... reverses Zersetzung" uses Zersetzung before it is defined. The "Ongoing Maintenance / Tradeoff" column mixes costs and benefits. "Threat Level: Strained / Critical" appears only in the advice (line 205), undefined.

10. **Major.** Section III.4 Debitum Cruentum. "Three wired acts" is jargon; `1 + floor(severity / 40)` uses undefined "severity" with no range; "Advance Cycle telegraph" is an undefined UI element; the opening sentence repeats III.2; "Chancery keeps no receipt" obscures whether anything is shown to the player.

11. **Major.** Section II.11 and Section I, apotheosis and Divus gates. The chain "Religion at >=85% Dominance / 500 DA -> Imperator Deus at >=50 Faith / 1,000 DA + 120 Aether -> Divus..." is hard to parse; "Religion" is undefined, Faith source unstated, "three-gate" unclear. Requiring the Imperator office sits oddly beside the Imperator's Throne being "any". The "see eugenics-doctrine.md" pointer looks like the wrong target.

12. **Major.** Section V archive table. 18 PDFs by filename including a Belgian "KR CommentCode" regime. Row 13 maps to no earlier legend key; rows 10/11 duplicate KUBARK and 12/14 duplicate OSS. Unclear whether the files exist in the repo or why a player-facing doc needs them. No links.

13. **Nit.** Header and quotes (lines 1-9), Section II.4 block quote. Opening quote uses "Zersetzung" and "Divus Atlantis" before explanation; "Magister Umbrae" and "Chancery" undefined; the OSS block quote mixes six items with "approximated as", unclear which are implemented. Stance labels appear before the table defining them.

14. **Nit.** Audience and purpose. File name "feature-overview-good-and-evil" vs title "The Moral Spectrum, Clemency & Iron Registers". Audience unclear (player, designer or developer); lore voice mixed with TypeScript names. Section VI lists `morality.ts` and `moralCompass.ts` without saying how they differ.

15. **Nit.** Alliance cost. Flat 150 DA in line 27 and the tables; Iron column "Ally at 150 DA or subjugate for +40 DA cycle tribute (-25 DA upkeep)" has a confusing sign convention; whether net is +15 per cycle is unclear; "Subjugate" not explained as an action.

Reviewer verdict: the document is not self-contained for a naive reader. The paraphrase is a best reconstruction and may be wrong on the points flagged in items 2, 4 and 11.
