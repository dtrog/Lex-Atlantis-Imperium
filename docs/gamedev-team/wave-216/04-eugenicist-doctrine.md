# Eugenicist Review

*Seat 04 — Eugenicist · Wave 216 elicitation review (review only) · read-only at HEAD `5c90f73` (2026-12-26)*

## Verdict

**CONDITIONAL PASS — Grade B+, held with the same reservation as Wave 206.** Heredity and the trait standard are staged, doctrine-anchored and safe in their disposition paths: the Wave-98 heredity fixes still hold, the trait standard is anchored, and the Wave-203 cull gate (blooded Mädchen, once per cycle, floor 21, player-exempt) still passes its suite. The doctrine is not yet faithful: §16.4 *Probatio Resonantiae* makes a nominated successor's Resonance Score “a primary and binding factor” in the Hereditary Council's validation (`doctrine/theory-codex/doctrine-prompt.json:984`), while `isHeirFit` validates by inherited traits alone (`src/game/eugenicsEngine.ts:65-77`) and no resonance score, trial or council gate exists in `src/game`. All six Wave 206 eugenics P2 findings remain exactly as filed because waves 207–215 changed no eugenics source; this pass also re-verifies the long-open lineage atrocity-debt gap and a mislabelled eugenics deed.

- **Holds (do not regress):** Wave-98 heredity (two-parent variance, name-independent birth die, sex by birth ordinal), the trait standard and its Jungen seal, the Wave-203 cull gate, and the bounded replenish.
- **Still wrong:** EU-216-01 resonance gap (headline); sealed Junge rendered FIT in the ledger; gene-vat death leaves no remains; rejected traits inherited under an empty approved list; the cull entry has no clauseRef; the cull re-fires on an ever-blooded, not this-cycle, Mädchen; “reigns but does not rule” has no reserved-exception sentence; lineage purge escapes atrocity debt; eugenics deeds all wear the “Enslaved the unfit” label.
- **Closure audit (207–215):** README rows 188–197 and both syntheses close only shadow-seizure archive and Zersetzung counter-cap work. The eugenics source diff for `49499a9..5c90f73` is empty; passing suites are not closure.

## Evidence inspected

### Read first

- `.agents/skills/lex-gamedev-team/SKILL.md`; `docs/gamedev-team/REPORT_TEMPLATE.md`; this seat's task brief (task-4).
- `docs/gamedev-team/wave-206/04-eugenicist-doctrine.md` (72 lines) — every finding re-verified, not copied; `docs/gamedev-team/wave-206/00-synthesis.md` (67) — W2-EUGENICS-RESONANCE-206 was filed but not accepted; W2-EUGENICS-CULL-ANCHOR-206 and W2-LORE-206-03 stayed in the P2 list.
- `docs/gamedev-team/wave-215/00-synthesis.md` (33) — the next accepted task is W2-ZER-215-01 (mixed Zersetzung cap); `docs/gamedev-team/README.md:188-197` (Wave 206–215 rows); tail of `docs/gamedev-team/LEARNINGS.md`.
- Canon: `doctrine/theory-codex/doctrine-prompt.json` (19 volumens, 151 sections) is the only doctrine source for claims here; the stale flattened `doctrine/*.md` were not used as authority.

### Tree, closures and commands

- `git rev-parse --short HEAD` → `5c90f73` (2026-12-26 08:28 +0100, `feat: add gamedev waves 206-215 reports, engine tests, and zersetzung proofs`). `git status --short` shows only `.agents/skills/lex-gamedev-team/SKILL.md`, `docs/gamedev-team/ELICITATION-CADENCE.md` and the untracked `docs/gamedev-team/wave-216/`; no `src/` or `tests/` path modified.
- Closure: `git diff --stat 49499a9..5c90f73 -- src/game/eugenicsEngine.ts src/game/eugenicsGeneticsEngine.ts src/game/bloodlineRegistry.ts src/game/lifeSimEngine.ts src/game/imperatorCull.ts src/game/imperatorReplenish.ts doctrine/eugenics-doctrine.md` → only `doctrine/theory-codex/doctrine-prompt.json | 1349 +` (canonical JSON added); no eugenics source touched.
- `git log --oneline 49499a9..5c90f73 -- src/game/eugenicsEngine.ts src/game/eugenicsGeneticsEngine.ts src/game/bloodlineRegistry.ts src/game/lifeSimEngine.ts` → empty. 49499a9 itself touched `imperatorCull.ts` +14/−9 (the Wave-203 gate).
- `grep -rnE 'Resonance' src` → only `src/game/expandedDoctrineLore.ts:114,414` (narrative text; the theme label is `resonance trial`). No engine function, score, field or test.
- Unit command (exit 0, run twice): `./node_modules/.bin/tsx --test src/game/eugenicsEngine.test.ts src/game/eugenicsGeneticsEngine.test.ts src/game/bloodlineRegistry.test.ts src/game/jungenEugenicsGuard.test.ts src/game/imperatorCull.test.ts src/game/imperatorReplenish.test.ts src/game/madchenBloodRites.test.ts src/game/firstBloodAftermath.test.ts src/game/eugenicsCinematic.test.ts` → 9 files pass, 0 fail, 95 cases.
- Gate: `npm run --silent wave:check -- --wave 216 --json` after writing — all five frozen headings true for this file, 164 lines, no issues attributed to this seat; exit 1 only for the seven seats not yet present and the absent synthesis, as expected. Its unit step ran: `ok: true`, exit 0, `tests 318`, `pass 318`, `fail 0`.

### Canon delta note

- In the audited range the only eugenics-path addition is the canonical `doctrine/theory-codex/doctrine-prompt.json` (+1349 lines, 19 volumens, 151 sections). Adding the file closed no engine gap: §16.4 remains text-only.
- The legacy `doctrine/eugenics-doctrine.md` (40 lines) still omits the Trial of Resonance; per the task, claims here rest on the JSON, not on that flattened copy.

### Closure ledger — what waves 207–215 actually changed

| Wave | Claimed closure | Current-tree read |
| :--- | :--- | :--- |
| 207 | shadow-seizure archive via `consumeSentient` | Landed in `jungenEngine.ts`; no eugenics file. |
| 208–210 | seizure digest note; stranger fallback proof | Jungen/Zersetzung only; no eugenics file. |
| 211 | symmetric Zersetzung attempt cap | Zersetzung only; no eugenics file. |
| 212–215 | cap browser proofs (reopen/reclose/office-closed) | Zersetzung only; no eugenics file. |
| eugenics work | none claimed | Empty eugenics diff: all Wave-206 findings still stand at `5c90f73`. |

### Source read (current working tree)

- `src/game/eugenicsEngine.ts` (240): `isJungenSealed:60-62`; `isHeirFit:65-77` (active gate 66, sealed true 68, rejected 74, empty-approved early return 75, approved 76); `listUnfitHeirs:86-89`; `terminateUnfitHeir:92-127` (deed 117, debt 118-123, remains 125); `enslaveUnfitHeir:130-182` (deed 174, debt 175-180); `terminateUnfitLineage:185-207` (deed 201, remains 203-205, no debt call); `sentenceUnfitToOrphanage:214-240` (deed 234-238, no debt).
- `src/game/eugenicsGeneticsEngine.ts` (129): `experimentGenetics:46-129`; office gate 51; tier-3 refusal 61-67; once per cycle 70; cost 80 DA / 20 energy 75-78; roll 83 `(cycle * 31 + slave.id.length * 17 + health) % 100`; mutate 84 `health < 45 ? roll < 55 : roll < 20`; nextHealth 92; perished 93; subject filter 106-107; `recordDeed` 127 only; no `recordRemains` in the file.
- `src/game/bloodlineRegistry.ts` (469): `BLOODLINE_HEIR_CAP = 3` at 24; `BloodlineHeirRow.fit` 52-53; `BloodlineLedgerLine.verdict` union `'FIT' | 'UNFIT'` at 116; `collectHeirs:190-229` (`fit = isHeirFit(candidate, policy)` 203; `catch { fit = true; }` 204-206; no sealed check); `buildBloodlineRegistry:304`; `isEugenicsRemains:294`; `bloodlineLedgerLines:404-444`.
- `src/game/lifeSimEngine.ts:1188-1321`: `heirStatVariance:1188-1196` (FNV-1a, `((hash >>> 0) % 5) - 2`); `inheritedHeirTraits:1208-1227` (`if (approved.length === 0) return pair;` at 1216, before the rejected filter at 1226); `nextHeirBirthOrdinal:1238-1246`; `heirGenderForOrdinal:1249-1251`; `welcomeHeir:1253+`; `heirDiceSeed:1299`; stat rolls 1300-1308.
- `src/game/imperatorCull.ts` (484): exemptions 92-102; `livingImperatorCullCitizens:105-110`; `planImperatorCull:149-195`; `cullCitizen:203-230`; `cullEntry:232-248` (returns only id, cycle, tick, speakers, kind, headline, body → no `clauseRef`); `applyImperatorCull:265-322` (chronicle prepend 298, ledger 308-319); `stepImperatorCull:336-345` (seat 338, blooded-Mädchen gate 339, lastCycle 341, floor 342); `findBloodedMadchen:352-358`; `noteMadchenCullSlaughter:365`.
- `src/game/imperatorReplenish.ts:26-27`: `IMPERATOR_POPULATION_FLOOR = 21`, `IMPERATOR_REPLENISH_CLAUSE = '§0.1 Voluntas Imperatoris'`; `clauseRef` at 208; floor refusal 251; affordability 313/321.
- `src/game/deedsEngine.ts:11-58`: line 23 maps kind `eugenics` to `{ label: 'Enslaved the unfit', epithet: 'Eugenicist', ethical: -30 }`; line 24 `familicide` is `Killed an unfit lineage`; line 57 overwrites `markusBriefing` with `Markus Vellus notes your deed: ${def.label} — the court will remember the brand "${def.epithet}".`
- `src/game/atrocityDebt.ts:30-46`: `depositAtrocityDebt` pushes into `atrocityDebts`, due next cycle plus floor(severity / 40). `grep -n depositAtrocityDebt src/game/eugenicsEngine.ts` → lines 118 and 175 only; no lineage caller.
- `doctrine/theory-codex/doctrine-prompt.json`: §0.1 at 21 (`Voluntas Imperatoris suprema lex`), §1.2 at 111, §16.1 at 966, §16.4 title 982, principium 983, law 984; §16.5 at 990. The 984 text requires every nominee to undergo a Trial of Resonance before the Speculum Mentis, its “Resonance Score” submitted to the Hereditary Council (§2.3) as “a primary and binding factor”.
- `doctrine/eugenics-doctrine.md:16,18`: “Rejected traits disqualify; approved traits guide inheritance…” and “…Every cull or lineage purge queues its dead directly to the Libitinarius.” The file does not mention §16.4.
- `doctrine/theory-codex/Atlantis_AI_Governance_Framework.txt:13,22,75`: Emperor “reigns but does not rule”; the Prime AI is chief executive; the Emperor “does not exercise direct executive power; acts only through constitutional protocols”.

### Canon quotation spine

```
§0.1  doctrine-prompt.json:21   "Voluntas Imperatoris suprema lex."
§1.2  doctrine-prompt.json:113  "Stirps corrupta tota cadenda." (Decree of Lineage Abolishment; the law is at :114)
§16.1 doctrine-prompt.json:966  Speculum Mentis: a living spiritual archive under the Manus Velium; not a citizen, nor a successor
§16.4 doctrine-prompt.json:983  "Successor verus eodem animo resonat."
§16.4 doctrine-prompt.json:984  "Henceforth, any entity nominated for succession (§1.15) must undergo a 'Probatio Resonantiae' (Trial of Resonance). The candidate will be presented with strategic and ethical dilemmas while being observed by the Speculum Mentis. The resulting 'Resonance Score'—a measure of their alignment with the founding spirit—shall be submitted to the Hereditary Council (§2.3) as a primary and binding factor in their validation."
§16.5 doctrine-prompt.json:990  … total oblivion of the perpetrator and their entire lineage (§1.2).
```

### Headline repro walkthrough (EU-216-01)

1. The player designates an heir from the current dynasty; the heir carries inherited traits from `inheritedHeirTraits` (`lifeSimEngine.ts:1208-1227`).
2. `isHeirFit(heir, policy)` (`eugenicsEngine.ts:65-77`) returns true/false from the active policy's rejected and approved trait lists alone.
3. `collectHeirs` (`bloodlineRegistry.ts:190-229`) stores `fit` and the ledger (`bloodlineLedgerLines:404-444`) prints FIT or UNFIT — the whole identity a player sees of a successor's validation.
4. No call computes a Resonance Score: `grep -rnE 'Resonance' src` returns narrative text only (`expandedDoctrineLore.ts:114,414`). §16.4 is therefore unstaged, not merely under-tested.

### Tests and probes

- Nine eugenics suites, 95 cases, all green: eugenicsEngine 6, eugenicsGeneticsEngine 10, bloodlineRegistry 12, jungenEugenicsGuard 8, imperatorCull 14, imperatorReplenish 12, madchenBloodRites 18, firstBloodAftermath 11, eugenicsCinematic 4. Green suites pin the old behaviour (e.g. `isHeirFit` sealed-true) and do not prove the canon.
- `/tmp/wave216_eugenics_probe.ts` (exit 0): calls the exported pure functions and state transitions — sealed Junge ledger, empty-approved inheritance, perished gene-vat, cull chronicle, and debts after single vs lineage termination.
- `/tmp/wave216_eugenics_probe2.ts` (exit 0): starts seated `imperator` with one enrolled, blooded Mädchen, steps the cull at cycle 1, then refills 21 citizens and steps again at cycle 2.
- Probe transcripts (shortened; exact strings and numbers as printed):

```
sealed Junge: isHeirFit=true; row heir_sealed fit=true; ledger "heir_sealed · Gen 2 · Benevolent Steward · FIT"; listUnfitHeirs=['heir_unsealed']
empty approved: inheritedHeirTraits('silver_tongued','benevolent_steward', active, approved=[], rejected=['benevolent_steward']) = ['silver_tongued','benevolent_steward']; isHeirFit(child)=false
vat death: cycle 1, health 10, slave id 'slv1' (len 4) → roll 9 → nextHealth 0; slavesAfter=0, remainsAfter=0, deeds=1
cull chronicle: entry keys=[id,cycle,tick,speakers,kind,headline,body]; clauseRef=null; headline "The Imperator's cull takes 2"
debts: terminateUnfitHeir → 1 eugenics/60; terminateUnfitLineage → 0
ever-blooded: cull → 3 living at cycle 1 (totalCulled 18); refill to 24 at cycle 2 → step → 3, totalCulled 39, firstBloodCycle 5
deed label: "Enslaved the unfit"; note "Experimented on the genetics of Captive."
```

## Findings

Nine P2 findings, no P0/P1. The ID column is this wave's numbering; the Wave-206 origin is named in the impact cell. EU-216-08 is the long-open Wave-91/98 lineage-debt item, and EU-216-09 was newly observed in the probe.

| ID | Severity | Evidence (file:line / command) | Impact / repro | Recommended fix |
| :--- | :---: | :--- | :--- | :--- |
| EU-216-01 | P2 | `doctrine/theory-codex/doctrine-prompt.json:984` vs `src/game/eugenicsEngine.ts:65-77`, `src/game/bloodlineRegistry.ts:190-229`; `grep -rnE 'Resonance' src` → `expandedDoctrineLore.ts:114,414` only. | **Carried EU-206-07 — heredity-vs-resonance gap.** Canon: the Resonance Score is a primary, binding factor in the Hereditary Council's validation. No score, trial, or council gate exists; succession is validated by traits alone. Repro: call `isHeirFit` on any designated heir → no resonance is computed anywhere. | Add a deterministic resonance axis and show it in the succession ledger (Wave-2 task); if deferred, the in-game §16.4 text must state the Trial is not yet staged. |
| EU-216-02 | P2 | `src/game/eugenicsEngine.ts:68` returns true for a sealed Junge; `src/game/bloodlineRegistry.ts:200-206` never checks `isJungenSealed`; verdict union at `:116` allows only FIT/UNFIT. | **Carried EU-206-04.** An enrolled Junge carrying a rejected trait shows as FIT in the ledger (`heir_sealed · Gen 2 · Benevolent Steward · FIT`) while `listUnfitHeirs` correctly omits him. Contradicts the line 67 comment “never UNFIT and never FIT”. Repro: probe, sealed case. | Add a SEALED verdict to `BloodlineHeirRow`/`BloodlineLedgerLine`; skip or label sealed heirs before the fit roll in `collectHeirs`; add a registry test. |
| EU-216-03 | P2 | `src/game/eugenicsGeneticsEngine.ts:106-107` drops the dead subject, `:127` records only the deed; no `recordRemains` in the file. `doctrine/eugenics-doctrine.md:18` promises every cull queues its dead to the Libitinarius. | **Carried EU-206-03; still open Wave-98 E98-05 / Wave-201 EU-201-04.** Gene-vat death leaves no remains: probe (cycle 1, health 10, id len 4 → roll 9 → nextHealth 0) → slavesAfter=0, remainsAfter=0, deeds=1. The ledger cannot strike that lineage. | Call `recordRemains` in the `perished` branch with cause “perished in the gene-vat” so `isEugenicsRemains` / lineage strike covers it; test. |
| EU-216-04 | P2 | `src/game/lifeSimEngine.ts:1216` returns the pair before the rejected filter at `:1226`; `doctrine/eugenics-doctrine.md:16` says rejected traits disqualify. | **Carried EU-206-05.** With an active policy whose approved list is empty, the probe inherits rejected `benevolent_steward` into the child; that child then fails `isHeirFit` and is born UNFIT. Repro: `inheritedHeirTraits(..., {active:true,approvedTraits:[],rejectedTraits:['benevolent_steward']})` → both traits returned. | Move the rejected-trait filter before the empty-approved early return (or keep the approved-only substitution); add a `lifeSimEngine` case; do not document the bug as a fallback. |
| EU-216-05 | P2 | `src/game/imperatorCull.ts:232-248` `cullEntry` returns no `clauseRef`; `src/game/imperatorReplenish.ts:27` cites `§0.1 Voluntas Imperatoris`; probe `clauseRef` null. | **Carried EU-206-01.** The cull's polity-chronicle entry carries no doctrinal citation (keys: id,cycle,tick,speakers,kind,headline,body), while replenish does. The blooded-Mädchen trigger also has no canon passage. Repro: `applyImperatorCull(seated + MADCHEN_HEIR)` → new entry, `clauseRef` absent. | Add `clauseRef: '§0.1 Voluntas Imperatoris'` to the entry and a Volumen-0 passage naming the blooded-Mädchen condition; add a test. |
| EU-216-06 | P2 | `src/game/imperatorCull.ts:352-358` `findBloodedMadchen` tests only `firstBloodCycle !== undefined`; `stepImperatorCull:336-345`. | **Carried EU-206-02.** Probe: first cull leaves 3 at cycle 1 (totalCulled 18). Refill to 24, set cycle 2, step → 3 again, totalCulled 39, firstBloodCycle still 5. No new slaughter is needed: one ever-blooded Mädchen enables a second full cull. | Key the gate on a per-cycle slaughter signal (`noteMadchenCullSlaughter`, 365) instead of ever-blooded, or state the ever-blooded rule word-for-word in the doctrine. |
| EU-216-07 | P2 | `doctrine/theory-codex/Atlantis_AI_Governance_Framework.txt:13,22,75` (“reigns but does not rule”; “does not exercise direct executive power”) vs `src/game/imperatorCull.ts:265-322`, where the Imperator's stroke executes a cull directly. | **Carried EU-206-06.** The framework's constitutional-monarchy frame names no exception for the cull or the §0.1 Voluntas Imperatoris reserve; a reader comparing the two gets a contradiction. | Add one sentence to the framework/Volumen 0 naming the cull and the blooded-Mädchen trigger as reserved Voluntas Imperatoris exceptions; no engine change. |
| EU-216-08 | P2 | `src/game/eugenicsEngine.ts:118-123` deposits a eugenics debt (severity 60) for `terminateUnfitHeir`; `:175-180` deposits 70 for enslavement; `terminateUnfitLineage:185-207` deposits none (only two `depositAtrocityDebt` calls in the file). | **Long-open Wave 91 S-06 / Wave 98 E98-06.** Probe: single termination → 1 debt `{kind:'eugenics',severity:60}`; lineage purge → 0 debts. A full-dynasty purge is cheaper in atrocity debt than one child. | Deposit the debt per purged heir (or one scaled deposit) in `terminateUnfitLineage` and assert the resulting `atrocityDebts` length/severity. |
| EU-216-09 | P2 | `src/game/deedsEngine.ts:23` maps kind `eugenics` to label “Enslaved the unfit”, overwrite at `:57`; `src/game/eugenicsGeneticsEngine.ts:127` and `src/game/eugenicsEngine.ts:234-238` both call `recordDeed(..., 'eugenics')`. | **New this wave.** Perished gene-vat experiment probe: deed label “Enslaved the unfit”, note “Experimented on the genetics of Captive.”, and the Markus briefing repeats the false label. Orphanage branding gets the same label. | Use a neutral family label (“Eugenicist”) or per-act deed kinds for experiment and orphanage; add string assertions. |

Severity: P0 crash/data loss/exploit · P1 breaks the primary loop · P2 real but recoverable or test-truth. No P0/P1 this round: the cull is safe, heredity is closed, and nothing loses player data. These nine are truth-fidelity defects — canon calls binding what the engine does not stage, ledgers call a sealed Junge FIT, a deed is mislabelled, a cull is under-cited.

### What holds (keep)

- **Wave-98 heredity gates:** `heirStatVariance` two-parent FNV variance (`src/game/lifeSimEngine.ts:1188-1196`), `inheritedHeirTraits` approval substitution (`:1208-1227`), `heirGenderForOrdinal` sex by birth ordinal (`:1249-1251`), the name-independent seed (`:1299`). The Wave-98 P1s stay closed.
- **Trait standard logic:** rejected outranks approved (`src/game/eugenicsEngine.ts:74-76`); the sealed Junge is excluded from `listUnfitHeirs:86-89` and refused by every disposition (`:98-105`). The ledger contradiction is EU-216-02 only.
- **Cull safety:** seat gate `imperatorCull.ts:338`, blooded-Mädchen gate `:339`, once-per-cycle `:341`, floor `:342`; `isImperatorCullExempt:92-102` protects the player; `livingImperatorCullCitizens:105-110` excludes heirs, operatives and slaves. Probe: 18 → 3 living, floor respected.
- **Replenish is bounded:** floor 21 and affordability refusal (`src/game/imperatorReplenish.ts:26-27,251,313,321`); its chronicle `clauseRef` already cites §0.1 at `:208`.
- **Lineage purge is doctrine-anchored:** §1.2 (`doctrine-prompt.json:111`) and §16.5 (`:990`) via `terminateUnfitLineage → recordRemains` (`eugenicsEngine.ts:203-205`). The missing debt (EU-216-08) is the gap.
- **The trait-standard and heredity claims are anchored:** `doctrine/eugenics-doctrine.md:16` and the §12.4 *Lex Sanguinis Militaris* heredity wiring; no new doc-parity tests are proposed.

### Design read — safety against faithfulness

- **Staged and safe is not the same as faithful.** The heredity apparatus is safe by construction: pure and deterministic (`heirDiceSeed`, `lifeSimEngine.ts:1299`), gated on an active policy, and dispositions run only on the `listUnfitHeirs` set (`eugenicsEngine.ts:86-89`), so sealed and fit heirs never enter. The gap is representational: the canon puts resonance first (`doctrine-prompt.json:984`) while the engine's only succession verdict is the trait test at `:65-77`.
- **Cull safety holds at the edge.** The exclusions (`imperatorCull.ts:92-102,105-110`), seat gate (`:338`), once-per-cycle guard (`:341`) and floor (`:342`) still bound who can die. EU-216-06 shows the trigger is too loose after a refill; it does not change who is exempt.
- **The ledger is the player-facing canon.** `bloodlineLedgerLines` (`bloodlineRegistry.ts:404-444`) and the polity chronicle are where the player reads that an heir is FIT or that a cull was lawful. That makes EU-216-02 and EU-216-05 product defects, not internal notes.
- **No exploit or data-loss path was found.** No P0/P1: the P2s misstate doctrine or a verdict, and the lineage-debt gap is an incentive imbalance, not a crash.

### Test coverage read

- `jungenEugenicsGuard.test.ts:92` asserts `isHeirFit(sealed) === true`; the fix for EU-216-02 belongs in `bloodlineRegistry.ts`, not in `isHeirFit`'s sealed contract. The 8-case guard file also covers the refusal paths (`:97-133`).
- `eugenicsEngine.test.ts` (6) covers rejected-outranks-approved (`:126-144`); `grep -n atrocity src/game/eugenicsEngine.test.ts` → none, so no test pins the missing lineage debt.
- `bloodlineRegistry.test.ts` (12) exercises collection, but `grep -nE 'sealed|SEALED' src/game/bloodlineRegistry.test.ts` → none: the ledger's FIT line for a sealed Junge is test-blind.
- `eugenicsGeneticsEngine.test.ts` (10) has no remains expectation (`grep -n remains` → none) and checks the eugenics deed's ethical weight (`:99-101`), not its label.
- `imperatorCull.test.ts` (14) has no chronicle clauseRef assertion (its `clauseRef` hits at `:277-280` are unrelated charge fixtures); `imperatorReplenish.test.ts` asserts `clauseRef` (`:51`) and the floor (`:164-197`).
- `madchenBloodRites.test.ts` (18), `firstBloodAftermath.test.ts` (11) and `eugenicsCinematic.test.ts` (4) cover trigger data and presentation, not a second cull after a refill.

### Requests for the synthesis

- Decide whether the eugenics slot takes W2-EUGENICS-RESONANCE-216 (this seat's recommendation: make the §16.4 score real) or the read-path bundle W2-EUGENICS-LEDGER-TRUTH-216. The former is a doctrine-fidelity fix; the latter clears five P2s cheaply.
- Confirm whether “ever-blooded” is intended (EU-216-06). If the lead rules that it is, the fix is one doctrine sentence; the current text does not say so.
- If resonance is deferred, the in-game §16.4 text must say the Trial is not yet staged. Leaving the canon claim a binding score that no code computes is the one thing this seat does not endorse.
- Wave-206's W2-LORE-206-03 is the storyteller seat's version of EU-216-01: merge it into whichever task is accepted rather than duplicating it.

## Wave-2 task

### W2-EUGENICS-RESONANCE-216 — Give the §16.4 Trial of Resonance a deterministic score that binds succession

- **Goal:** close EU-216-01 — the canon makes a nominated successor's Resonance Score “a primary and binding factor” in the Hereditary Council's validation (`doctrine-prompt.json:984`), but `isHeirFit` validates by traits alone (`eugenicsEngine.ts:65-77`). Add one deterministic resonance axis so the player-visible claim becomes true.
- **Files:** `src/game/eugenicsEngine.ts` (new pure `resonanceScore(heir, campaign)` and a successor-validation gate beside `isHeirFit`), `src/game/bloodlineRegistry.ts` (`BloodlineHeirRow` and the ledger line show the score), `src/game/lifeSimEngine.ts` (designation path), `src/game/eugenicsEngine.test.ts`, `src/game/bloodlineRegistry.test.ts`, in-game §16.4 text in `src/game/expandedDoctrineLore.ts`.
- **Acceptance:** a pure score 0–100 derived from existing heir/campaign fields (no new save field), deterministic for a fixed state (same input twice → same number); a nominee below the threshold is refused or explicitly marked NOT RESONANT in the ledger; a case proves a high-trait / failing-resonance heir no longer reads as a plain FIT; `./node_modules/.bin/tsx --test src/game/eugenicsEngine.test.ts src/game/bloodlineRegistry.test.ts src/game/lifeSimEngine.test.ts` exits 0; `grep -n 'Probatio Resonantiae' src/game/eugenicsEngine.ts` matches.
- **Out of scope:** a full §16.1 Speculum Mentis / Manus Velium simulation; changing cull/replenish logic; redesigning the trait standard or Wave-98 heredity; restoring doc-parity tests.
- **Runner-up:** **W2-EUGENICS-LEDGER-TRUTH-216** — close EU-216-02/03/04/05/09 in one read-path patch: SEALED verdict for the enrolled Junge in `bloodlineRegistry.ts`, `recordRemains` for a vat death in `eugenicsGeneticsEngine.ts`, the rejected-trait filter under an empty approved list in `lifeSimEngine.ts:1216`, a clauseRef on `cullEntry` (`imperatorCull.ts:232-247`), and per-act eugenics deed labels (`deedsEngine.ts:23`). Acceptance: the probe outputs quoted above become expected strings, and the focused suites stay green. It also carries the still-unlanded W2-EUGENICS-CULL-ANCHOR-206.

## Confidence

- **High** that the Wave 206 eugenics findings are unchanged: the eugenics source diff for waves 207–215 is empty and every anchor was re-read at `5c90f73`.
- **High** on EU-216-01/02/03/04/05/06/08: each is source-read and re-executed in the two probes above.
- **Medium** on EU-216-07: the framework's “reigns but does not rule” is a meta-level text whose authorial intent is arguable.
- **Medium** on EU-216-09: a copy-label defect only; no state error.
- **Unverified:** did not run `npm run lint` or any browser/E2E; no rendered Codex or PolityView screenshot was taken. Did not re-read all 151 sections of the canonical doctrine JSON (read §0.1, §1.2, §16.1, §16.4, §16.5). Did not probe which UI components consume the bloodline ledger row beyond the text line, nor whether a UI consumes the cull chronicle `clauseRef`.

Only file written is this report; no app/tests/git changes.
