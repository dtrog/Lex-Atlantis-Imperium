# Wave 87 — Eugenicist Review

## Verdict

**Needs revision — the doctrine is written down and the numbers are honest, but the 3D lab and the lineage loop do not yet carry it.**

The deterministic core is faithful. `isHeirFit` implements the six-trait standard as the codex writes it; the gene-vat cost, roll, tier and health math match the documented numbers; the Office Practica previews the applied tier and stat deltas before a splice; and the 3D Officina Generis — Magister Generis GLB, a vat that breathes only while the standard is in force, holo skull, five-node pedigree, read-only Bloodline Ledger — is the strongest expression of the office in the game. The theatre also respects the ledger: applied costs, clamped ethics and tyranny, the named fallen, IN MEMORIAM and the Libitinarius remain all hold from Wave 20.

Playability is where it breaks. The 3D "Eugenicist's Frankenstein" theatre opens only from beast cross-breed and beast×sentient hybrid, never from the Eugenist's own verbs. The 80 DA genetic experiment announces a successful outcome to nobody, and its result (tier, strain) has no slave-card readout. Most importantly the Trait Standard never reaches a birth: `welcomeHeir` hard-codes the parent-trait pair and never reads `eugenicsPolicy`, the heir card does not show FIT/UNFIT, and an UNFIT heir can still be designated and ascend. Selection exists only as a post-hoc kill list.

**Seat answer: partially staged, not yet playable as a heredity doctrine.** Fix the three P1s below and the Eugenist's office becomes the machine the codex describes.

### Doctrine scorecard

| Facet | What stands | What does not |
| :--- | :--- | :--- |
| Selection | `isHeirFit` is faithful; unfit list, terminate, enslave, purge, orphanage all work. | The standard never shapes a birth; the heir card carries no FIT/UNFIT; an UNFIT heir can be designated and ascend. |
| Traits | Six ids and labels match the codex; three-state toggles; `isHeirFit` handles corrupt arrays. | Every sibling inherits the same parent-trait pair regardless of policy. |
| Cost | 80 DA + 20 energy per gene-vat; 60 DA + 15 energy per splice; 3 Aether/cycle while active; abolition +12 Ethical. | Gene-vat button and Eugenics tab show no cost; upkeep is visible only in the world ledger. |
| Consequence | Heavy, recorded: infanticide/familicide deeds, atrocity debt, −15/−30 ethics, slaves, power plants, named remains. | A gene-vat death leaves no remain and no struck-name count. |
| Legibility | Applied deltas printed in theatre and splice preview; ledger shows Tier n/3, strain, psych state. | Successful gene-vat message is dropped; the slave card never shows tier or strain. |
| Office and 3D keeper | Real Magister Generis GLB, heated vat tied to `eugenicsPolicy.active`, phrenology skull, pedigree, ledger lectern, fallback rig. | The keeper's office has no path into the actual lab verbs; the theatre operator is only ever a beast plot. |
| 3D theatre | Four beats, named victim, past-tense memorial, accessible dialog, applied numbers. | Opens only after a beast action; 7.6 s with no Escape or skip. |

## Evidence inspected

### Documents

- [eugenics-doctrine.md](../../eugenics-doctrine.md):13–30 — selection definition at :17, the office and its prerequisites at :25–30.
- [eugenics-doctrine.md](../../eugenics-doctrine.md):45–59 — phrenology grades, foreign-stock definition.
- [eugenics-doctrine.md](../../eugenics-doctrine.md):67–71 — gene-vat cost, roll, tier cap, deed weight.
- [eugenics-doctrine.md](../../eugenics-doctrine.md):73–79 — Wave 22 lock, autonomous exemption, splice protocols.
- [civic-life-and-quarter.md](../../civic-life-and-quarter.md):240–244 — Officina Generis, Bloodline Ledger, Magister GLB.
- [civic-life-and-quarter.md](../../civic-life-and-quarter.md):298–306 — office cast metrics, ink pass, audio.
- [civic-life-and-quarter.md](../../civic-life-and-quarter.md):343 — the theatre reads applied ledger values.
- [civic-art-direction.md](../../civic-art-direction.md):126–136 — vat/ledger art contract; :282 keeper metrics; :324 theatre staging.
- [pets-and-beasts.md](../../pets-and-beasts.md):120–121 — sentient-hybrid contract, theatre beats, cost and remains.
- [heir-identity-and-rigged-heirs.md](../../heir-identity-and-rigged-heirs.md) — heir rigs (19 bones; 19,528/12,376 tris).

### Engines

- `src/game/eugenicsEngine.ts`:22–38 — `TRAIT_LABELS` and `ALL_TRAITS` (six).
- `src/game/eugenicsEngine.ts`:41–53 — `chooseEugenicsTraits` (no validation of overlapping lists; UI cannot produce it).
- `src/game/eugenicsEngine.ts`:56–66 — `isHeirFit` (rejected any → false; approved empty → true; else one approved).
- `src/game/eugenicsEngine.ts`:75–78 — `listUnfitHeirs`.
- `src/game/eugenicsEngine.ts`:81–109 — `terminateUnfitHeir`; :107 the "terminated for failing the trait standard" remain.
- `src/game/eugenicsEngine.ts`:112–157 — `enslaveUnfitHeir` (Eternal Enslavement, organic power plant).
- `src/game/eugenicsEngine.ts`:160–182 — `terminateUnfitLineage`; :179 the "purged" remain.
- `src/game/eugenicsEngine.ts`:189–215 — `sentenceUnfitToOrphanage` (Unterkind brand).
- `src/game/eugenicsGeneticsEngine.ts`:16–33 — `phrenologyGrade`, `NON_FOREIGN_ORIGINS`, `isForeignSlave`.
- `src/game/eugenicsGeneticsEngine.ts`:36–41 — `computeGeneticPurity`.
- `src/game/eugenicsGeneticsEngine.ts`:46–68 — office gate, dead-subject gate, tier-3 refusal, cycle lock.
- `src/game/eugenicsGeneticsEngine.ts`:70–78 — `Already practised this cycle.` and the 80 DA / 20 energy gates.
- `src/game/eugenicsGeneticsEngine.ts`:80–94 — foreign bonus, roll, mutation, stat step, health, perished, tier.
- `src/game/eugenicsGeneticsEngine.ts`:96–128 — state write, message, `recordDeed('eugenics')`, no remain.
- `src/game/lineageLaws.ts`:46, 56, 66 — sterilization gates births; triple judgment and abolition are doctrinal only.
- `src/game/bloodlineRegistry.ts`:176–229 — defensive `eugenicsPolicy` copy and `isHeirFit` verdict.
- `src/game/bloodlineRegistry.ts`:294–298 — struck count from remain causes.
- `src/game/bloodlineRegistry.ts`:393, 404–444 — vats line and the ≤5 ledger lines.
- `src/game/lifeSimEngine.ts`:1127–1131 — `inheritedTraitIds` hard-coded to the parent-trait pair.
- `src/game/lifeSimEngine.ts`:1143–1159 — Wave 43 birth dice and parental luck.
- `src/game/lifeSimEngine.ts`:1288–1300, 1313–1320 — designation and the designation-only ascension gate.
- `src/game/beastLabEngine.ts`:443–565 — beast inbreeding, `hybridBreedSentient` cost, remains, ethics, tyranny.
- `src/game/officePractices.ts`:885–960 — `previewEugenicistOutcome` and the splice writes.
- `src/game/financeEngine.ts`:120–146 — `AETHER_UPKEEP_GENE_VATS = 3`, `eugenicsPolicy.active` hook.

### 3D, UI and wiring

- `src/App.tsx`:1536–1548 — office practice handler (toasts success and failure; no cinematic).
- `src/App.tsx`:3269–3277 — `onExperimentGenetics`; :3273 drops the success message.
- `src/App.tsx`:3749, 3813 — the only two `setEugenicsCinematic` calls (beast cross-breed, sentient hybrid).
- `src/App.tsx`:4966–4968 — `<EugenicsExperiment3D ...>` mount.
- `src/components/EugenicsExperiment3D.tsx`:690–741 — operator GLB and fallback.
- `src/components/EugenicsExperiment3D.tsx`:1000–1143 — beats, ledger, fallen, progeny.
- `src/components/EugenicsExperiment3D.tsx`:1050–1058 — close disabled until born.
- `src/components/ImperiumWorld3DView.tsx`:2916–3258 — Officina Generis build, vat, phrenology table, ledger lectern, Magister GLB.
- `src/components/ImperiumWorld3DView.tsx`:7765–7788 — live heated vat pulse from `eugenicsPolicy.active`.
- `src/components/ImperiumWorld3DView.tsx`:1333–1351 — `entity_bloodline_ledger` dossier.
- `src/components/ImperiumWorld3DView.tsx`:8945–9003 — ledger panel; :1165–1176 Markus dossier description (`markusBriefing`).
- `src/components/PolityView.tsx`:4998–5042 — slave card (phrenology only) and the Genetic Experiment button.
- `src/components/PolityView.tsx`:5131–5194 — Trait Standard tab.
- `src/components/PolityView.tsx`:7251–7265 — the three hybrid buttons and their fixed targets.
- `src/components/PolityView.tsx`:4560–4689 — heir card (no FIT/UNFIT line).
- `src/game/eugenicsCinematic.test.ts` — beats, verdicts, applied ledger assertions (read, not run).
- `src/game/eugenicsGeneticsEngine.test.ts`, `src/game/bloodlineRegistry.test.ts`, `src/game/eugenicsEngine.test.ts` — gates and ledger proofs (read, not run).
- `tests/e2e/eugenics-cinematic.mjs` — both theatre branches, close lock, state deltas (read, not run).
- `scripts/gamedev-wave.mjs`:1–208 — report gate rules; `git log --oneline -20` and `git status --short` read only. No test/build/lint/E2E was run.

## Findings

| ID | Sev | Evidence | Impact / repro | Recommended fix |
| :--- | :---: | :--- | :--- | :--- |
| EU-01 | P1 | Only `setEugenicsCinematic` calls are `App.tsx:3749` (beast cross-breed) and `App.tsx:3813` (sentient hybrid); `App.tsx:3269-3277` and `1536-1548` just toast; `PolityView.tsx:5038-5042` "Genetic Experiment". | The 3D "Eugenicist's Frankenstein" theatre only ever stages beast breeding or a beast×sentient hybrid. All three Eugenist verbs — 80 DA gene-vat, 60 DA splice, trait-standard dispositions — are text only. A Eugenicist holding the office cannot reach the theatre from the Eugenics tab; the only walkable lab lacks the lab's actual work. | Wire `experimentGenetics` and the eugenicist splice to the theatre (a gene-vat/splice mode with the applied stats, tier and message) or add an "Enter the Operating Theatre" path on the Eugenics tab; leave the beast paths alone. |
| EU-02 | P1 | `App.tsx:3273` — `if (!res.ok) showToast(res.message);`. Sibling handlers `App.tsx:3264-3265` and `1543-1545` toast either way. | A successful `experimentGenetics` is announced to nobody. After 80 DA + 20 energy the player sees no message; the message that names the refined stat, workRate and tier (`eugenicsGeneticsEngine.ts:123-125`) is dropped. It survives only in `campaign.markusBriefing`, readable via the world's Markus dossier (`ImperiumWorld3DView.tsx:1170`), not on the Eugenics screen. | Call `showToast(res.message)` on success too (or pass it to the theatre ledger); add a unit/UI assertion for the success branch. |
| EU-03 | P1 | `lifeSimEngine.ts:1127-1131` fixes `inheritedTraitIds` to the parent-trait pair; `eugenicsPolicy` has zero references in `lifeSimEngine.ts`; no FIT/UNFIT in `PolityView.tsx`; `designateHeir` accepts any heir (`lifeSimEngine.ts:1288-1300`); `ascendAsHeir` checks only designation (`1313-1320`). | The Trait Standard never shapes a birth and never guards succession: every sibling inherits the identical trait pair, an heir marked UNFIT can be named Heres Designatus and ascend, and the heir card gives no verdict. Selection is a kill list applied after the fact, not heredity. | Make the standard bite: at birth, drop a rejected parent trait and substitute the first approved trait; show `isHeirFit` on the heir card; warn or block designating UNFIT (explicit confirm). If culling-only is intended, say so in the codex. |
| EU-04 | P1 | `PolityView.tsx:7252`, `7257`, `7262` pass `campaign.slaves[0].id`, `campaign.dynasty.heirs[0].id` and the spouse id; no picker or confirmation in that block. | "Hybrid w/ Slave" always spends whichever slave is first in the array, "Hybrid w/ Heir" always the first heir — often the designated one. A click immediately commits the irreversible kill; the theatre opens after the state has changed (`App.tsx:3786-3827`). Operators cannot choose the victim. | Add a target picker (name, role, tier, health) then a confirm that names the victim and shows applied deltas before `onHybridBreedSentient`. |
| EU-05 | P2 | `PolityView.tsx:4999-5000` shows only `phrenologyGrade` and `foreign stock`; grep finds `geneticTier`/`experimentalStrain` nowhere else in PolityView's slave card (only arena :6195, :6320 and OfficePracticesPanel :77, :325). | After a gene-vat you cannot see `geneticTier` or strain, so the cap, the "eligible for Ludi Monstrorum" line and the shared cycle lock are invisible. This is the readout that makes the 80 DA decision legible. | Add one slave-card line: `Splice Tier n/3 · strain · psychState` (and show the tier in the experiment result). |
| EU-06 | P2 | `eugenicsGeneticsEngine.ts:106-107` filters a perished slave out of `slaves` and never calls `recordRemains`; eugenics remains causes are only `eugenicsEngine.ts:107` and `:179`; the struck count is `bloodlineRegistry.ts:294-298`. | A subject who dies at the vat vanishes: no Libitinarius body, and the Bloodline Ledger's "N struck from the roll" does not count them. The deed is written (:127) but there is no corpse and no ledger memory. | Call `recordRemains` with a named cause (e.g. `perished in the gene-vat`) before filtering; extend `isEugenicsRemains` or add a separate vat-death count. |
| EU-07 | P2 | `EugenicsExperiment3D.tsx:1050-1058` keeps `eugenics-close` disabled until `phase === 'born'`; the file has no keydown/Escape handler (grep). | Every entry forces the full 7.6 s beat (2.4 → 5.0 → 7.6) with no skip. Replaying Hybrid for a second beast blocks the same way; this repeats the earlier unskippable-ceremony class. | Let Escape, or a "Skip to the Progeny" button after the first beat, jump to the already-resolved born state; keep the lock only briefly. |
| EU-08 | P2 | `financeEngine.ts:142-146` charges 3 Aether/cycle while `eugenicsPolicy.active`; the Eugenics tab (`PolityView.tsx:5131-5194`) never mentions upkeep; only `bloodlineRegistry.ts:393` prints "Vats heated · −3 Aether/cycle". | The player petitions the standard without being told it opens a recurring Aether drain, or that Abolish yields +12 Ethical; the cost is legible only after opening the world's ledger. | Put the −3 Aether/cycle upkeep and the abolish outcome in the Trait Standard copy and button titles. |

### Repro anchors

- EU-01: from Polity → Eugenics pet the standard or press "Genetic Experiment" — outcomes arrive as text; only Arena's beast rows open a 3D stage (`PolityView.tsx:7180-7196`).
- EU-02: call `experimentGenetics` from the slave card; success leaves no toast and no message row on the page.
- EU-03: set a standard with approved `silver_tongued` + rejected `benevolent_steward`, welcome an heir, check the heir card: no verdict; press Designate Heir — it accepts; ascend.
- EU-04: with two slaves or two heirs, the hybrid buttons name and consume only index 0; there is no way to choose another.
- EU-05: run one gene-vat; the slave card still prints only "Phrenology: …".
- EU-06: drive a slave to 0 health through mutation (health < 45 and roll < 55); it is removed with no Marble remain.
- EU-07: enter either hybrid path; the close button reads "The operation is in progress…" for the full 7.6 s.
- EU-08: open the Eugenics tab while the standard is active — no line mentions Aether; the world ledger says "−3 Aether/cycle".

### Already strong

- **The standard itself is honest.** `isHeirFit` (`eugenicsEngine.ts:56-66`) implements the doc exactly: any rejected trait disqualifies, approved-empty accepts the rest, otherwise at least one approved is required; missing/corrupt arrays are tolerated. Six labels and ids match (`:22-38`), and `bloodlineRegistry.ts:175-229` judges with the same function, not a copy.
- **The gene-vat and splice numbers match the codex.** 80 DA + 20 energy, deterministic roll, target-stat rotation, health outcomes, tier cap 3, one-practice-per-cycle lock, autonomous exemption — all implemented as documented (`eugenicsGeneticsEngine.ts:51-127`, `eugenics-doctrine.md:68-75`); the splice preview shows tier, stat and health before and after (`officePractices.ts:885-916`).
- **The 3D theatre is a real, accessible stage.** Magister Generis GLB plus procedural fallback, four beats, named fallen card with role, beast-only branch with no fallen card, past-tense IN MEMORIAM, applied ledger rows (`EugenicsExperiment3D.tsx:708-741`, `1094-1143`); dialog role, aria-modal and aria-labelledby; close only after born. The Wave 20 fixes hold.
- **The walkable Officina Generis delivers.** Magister GLB at the vat (`ImperiumWorld3DView.tsx:3218-3258`), vat breathing only while `eugenicsPolicy.active` and going dark on abolition (`:7765-7778`), holo skull, five-node pedigree, bloodline lectern; the ledger is a pure defensive projection: FIT/UNFIT spelled out plus crimson strike-through, UNFIT first, "Vats heated · −3 Aether/cycle · N struck", read-only caption. No new save field.
- **Consequences are heavy and tracked.** Terminate (+80 DA, +30 energy, −15 ethics, deed `infanticide`, atrocity debt, named remain), enslave (Eternal Enslavement slave and organic power plant), purge (familicide, −30 ethics, one remain each), orphanage (Unterkind brand) all read correctly in `eugenicsEngine.ts:81-215`. Sterilization really gates births (`lineageLaws.ts:46`); abolition restores +12 Ethical and drops the vats.
- **Proof exists.** `eugenicsCinematic.test.ts` pins beats, tense and applied deltas; `eugenicsGeneticsEngine.test.ts` and `bloodlineRegistry.test.ts` cover gates and the ledger; `tests/e2e/eugenics-cinematic.mjs` covers both theatre branches (read, not executed here).

### Cleared in passing

- Tier-3 refusal and the shared cycle lock both fire before any DA or energy is charged; a refused experiment is state-neutral (`eugenicsGeneticsEngine.ts:61-78`).
- A successful player experiment stamps only `officePractices.lastCycle.eugenicist`; the autonomous operative neither checks nor writes that lock (`eugenicsGeneticsEngine.ts:69-105`).
- `isHeirFit` tolerates missing or corrupt trait arrays, and `bloodlineRegistry` passes a defensive copy of the policy (`eugenicsEngine.ts:58-65`, `bloodlineRegistry.ts:176-205`).
- The vat glow reads `campaignRef.current.eugenicsPolicy.active` every frame, so abolition cools it without a reload (`ImperiumWorld3DView.tsx:7766`).
- `hybridBreedSentient` returns applied `cost`, `ethicsDelta`, `tyrannyDelta`; the theatre prints those returned values, not literals (`beastLabEngine.ts:487-565`, `EugenicsExperiment3D.tsx:1094-1120`).
- Sterilization fully blocks `welcomeHeir` with an explicit refusal message (`lifeSimEngine.ts:1111-1117`); it does not remove existing heirs.
- `lineageLaws.ts` marks triple judgment and lineage abolition as doctrinal only; that matches the code, so it is not counted as a missing enforcement.

### Notes that are not findings

- `chooseEugenicsTraits` accepts a trait in both approved and rejected (rejected then wins in `isHeirFit`); the three-state UI cannot construct that state, so this is only hostile-save hardening.
- `docs/civic-life-and-quarter.md:242` spells the office "Eugenecist" twice; cosmetic doc typo only.
- The eugenics theatre is only ever entered with a beast or a beast×sentient result; that absence of a Eugenicist entry is EU-01, not a separate finding.

## Wave-2 task

### W2-EUGENICS-HEREDITY-01 — let the Trait Standard reach the birth, not only the scaffold

- **Goal:** while `eugenicsPolicy.active` (and `approvedTraits.length > 0`), `welcomeHeir` derives `inheritedTraitIds` through the standard: a rejected parent trait is never inherited; if neither inherited trait is approved, the first approved trait in policy order replaces the second parent trait. With the policy inactive, or the approved list empty, the present parent-pair behaviour is unchanged. Show a FIT / UNFIT line from `isHeirFit` on the heir card and require an explicit confirm to designate an UNFIT heir. Add §I wording for the birth rule.
- **Files:** `src/game/lifeSimEngine.ts`, `src/game/bloodlineRegistry.ts`, `src/components/PolityView.tsx`, `src/game/lifeSimEngine.test.ts`, `src/game/eugenicsEngine.test.ts`, `src/game/bloodlineRegistry.test.ts`, `docs/eugenics-doctrine.md`.
- **Acceptance:** new `lifeSimEngine` cases assert: approved [silver_tongued] + rejected [benevolent_steward] with those parent traits yields a child with silver_tongued and never benevolent_steward; approved [silver_tongued] with two rejected parent traits yields silver_tongued; policy inactive yields the old pair unchanged; the heir card renders FIT/UNFIT from `isHeirFit`. Then run `./node_modules/.bin/tsx --test src/game/lifeSimEngine.test.ts src/game/eugenicsEngine.test.ts src/game/bloodlineRegistry.test.ts` (pass), and `npm run lint` (clean). No existing punishment amount, gate or lock semantics change.
- **Out of scope:** punishment amounts, gene-vat/splice math, beast hybrid rules, new save fields, GLB/art changes, theatre wiring (EU-01), hybrid target picker (EU-04).
- **Runner-up:** W2-EUGENICS-VOICE-01 — restore the success toast in `App.tsx:3273`, add `Splice Tier n/3 · strain` to the slave card, and give the gene-vat perished subject a Libitinarius remain (EU-02, EU-05, EU-06; one small UI and engine patch with tests).

## Confidence

**High** for the static code and doc claims: every finding cites lines read in the checked-out source; the doc statements match the implementations at the cited positions. No P0 is claimed: the day-to-day numbers are faithful and the 3D officina is real.

**Unverified:** (1) no `npm test`, `npm run build`, lint or E2E was run this seat (the brief forbids it and 18 seats share the machine); the quoted test/e2e assertions were read, not executed. (2) no browser/3D render was inspected; GLB visual quality, lighting and performance are not judged here (06/07 territory). (3) the 7.6 s timing and reduced-motion path were deduced from constants and code, not measured. (4) line numbers may shift under the other agents' uncommitted edits in this shared dirty tree. (5) only the eugenics paths listed in Evidence inspected were read end-to-end; the arena Ludi Monstrorum link was seen only through `PolityView.tsx:6195-6337`.

Only file written is this report. No app/tests/git changes.
