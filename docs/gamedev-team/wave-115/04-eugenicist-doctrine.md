# Wave 115 — Eugenicist Review: Can the House Actually Breed a Junge?

Seat 04 · task-158 · eugenicist review of `doctrine/atlantis-jungen.md` against the shipped heir machinery · 2026-12-25 · `HEAD e02c749` (worktree dirty, pre-wave) · read-only.

## Verdict

**Grade: conditional pass.** The blueprint's "sixteen marks of the mind" gate is implemented literally and the heredity substrate underneath it is sound, but the eugenics doctrine is not wired to it: the Trait Standard never reaches the Concilium gate, inherited traits never reach an heir's mind, the Fourth Rite has no writer, and the gene-vat that rite needs is not under the Eugenicist office. Nothing here contradicts the blueprint; the blueprint's eugenics claims simply outrun the code.

- The blueprint's eligibility rule is implemented literally. `hasJungenPotential` refuses a non-male, a boy already enrolled, and any boy whose **intellect + cunning < 16**; at 16 it says "Mind n — send him to the Concilium Umbrae at once." (`src/game/jungenEngine.ts:31`, `:95–110`). Enrolment writes the full Jungen record and costs nothing (`src/game/jungenEngine.ts:131–165`).
- "Sons bred for cunning" is mechanically supported at the margin: the Intrigue focus gives **+3 cunning and +2 intellect**, and a child takes **one-sixth of each parent's stat** plus a ±2 birth variance (`src/game/lifeSimEngine.ts:1286–1291`, `:1299–1310`). But the gate is a **sum**, not a cunning floor; parents contribute 1/6 each; and three tutelage tiers (+1 cunning each, 75 DA per tier) can carry a borderline boy over the line (`src/game/lifeSimEngine.ts:1395–1435`). It is a breeding mechanism with a training lever, not a breeding programme yet.
- The two systems never reference each other. Grep over `src/game/jungenEngine.ts`, `jungeTargetOps.ts`, `jungenOperations.ts`, `jungenMissionBoard.ts` and `JungenOperationsPanel.tsx` finds no `eugenicsPolicy`, `isHeirFit`, `inheritedTraitIds` or `TraitId`; grep over `eugenicsEngine.ts` and `eugenicsGeneticsEngine.ts` finds no `Jungen`. The Trait Standard marks heirs FIT/UNFIT and the Concilium marks them Candidate/Not of the Jungen on the same lineage card, with no shared rule.
- The blueprint's eugenics centrepiece — the Fourth Rite, Genetic Splicing in the Officina Generis — has **no writer**: `mindRites.splicing` exists in the type and survives save normalisation, but no production code ever seals it, and graduation reads only `trainingCycles >= 4` (`src/game/jungenEngine.ts:124–129`, `:226–231`). The eugenics laboratory it needs is also only half-gated: `experimentGenetics` requires the Eugenicist/Imperator office, but the existing human gene-vat `hybridBreedSentient` does not (`src/game/eugenicsGeneticsEngine.ts:51–52`; `src/game/beastLabEngine.ts:487–499`, `:304`).
- Five focused suites (47 cases) are green on this tree; none covers an unfit Junge, a rite writer, or a Junge consumed by the gene-vat. The gaps are untested, not contradicted by tests.

**Buildable:** the heredity substrate, trait filtering at birth, the `JungenMindRiteRecord` shape and save normaliser, the darkness ledger, the Psychiatrist and the seizure threshold all exist. **Not yet true:** the "eugenics" half of the Jungen promise. The Wave-2 task below is the smallest slice that makes it real.

## Evidence inspected

- `doctrine/atlantis-jungen.md` (497 lines) — Selection (:35–56), four rites (:118–127), Genetic Splicing (:339–357), graduation (:359–374), vice cost (:219–239).
- `doctrine/eugenics-doctrine.md` (169 lines) — Trait Standard (:15–21), laboratory gate (:32), `experimentGenetics` (:70–75), phrenology grades (:51–61).
- `src/game/jungenEngine.ts` (416) — constants (`JUNGEN_POTENTIAL = 16` :31, `JUNGEN_TRAINING_CYCLES = 4` :33, `JUNGEN_SHADOW_SEIZURE_THRESHOLD = 85` :40, rise table :47–52), gate :95–110, enrolment :131–165, graduation :124–129 / :176 / :211–223, comment :226–231, darkness :243, treat :262–300, seizure :323–380.
- `src/components/JungenOperationsPanel.tsx` (303) — candidates :45–89, rite chips :159–177, darkness + treat :138–201, header copy :246–250, roster :232–235.
- `src/components/PolityView.tsx` — enrolment condition :4785, unfit panel :5341–5351, human gene-vat buttons :7564–7574.
- `src/game/jungeTargetOps.ts` (453) — `JUNGE_STRIKE_METHODS` :84–87, method table :89–113, `jungeStrike` :341–361.
- `src/game/jungenOperations.ts` (191) — vice dosing table :52–56, dose cost divisor :27; no eugenics reference.
- `src/game/jungenMissionBoard.ts` (1092) — graduate-only board :590–597, lock :684–691.
- `src/game/eugenicsEngine.ts` (215) — `isHeirFit` :56–66, `listUnfitHeirs` :75–78, `terminateUnfitHeir` :81–87.
- `src/game/eugenicsGeneticsEngine.ts` — `experimentGenetics` :46–104, office gate :51–52, cost / cap / cycle lock :70–85.
- `src/game/lifeSimEngine.ts` — trait `statBonuses` applied only to the player :237–247; `welcomeHeir` :1253–1393 (traits :1280–1284, focus stats :1286–1291, seed + roll :1299–1311, heir stats :1309–1343); `tutorHeir` :1395–1435; `clampStat` 3–12 :259.
- `src/game/beastLabEngine.ts` — `SentientTargetKind` :304, `hybridBreedSentient` :487–520 (gates :493–499, roll / hybrid :505–559); `GENETIC_SPLICING_TECH` :72.
- `src/game/types.ts` — `JungenMindRiteKind` :552, `JungenMindRiteRecord` :559–566, `mutagenId` :563, `JungenRecord.mindRites` :621, `prisoners: Prisoner[]` :3900.
- `src/game/saveSystem.ts:1456–1512` — rite kinds and splicing normalisation (`mutagenId` required).
- `src/game/strategyEngine.ts:4833` — `advanceGlobalCycle` calls `checkJungenShadowSeizure(stepJungenTraining(...))`; :2495–2498 — the only stat-like use of an heir trait (`childMisbehavior` score).
- `src/components/CodexView.tsx:1100` — `characterTraitsFor` is display-only.
- Prior context: `docs/gamedev-team/wave-109/04-eugenicist-doctrine.md` (old path, old `hybrids[]` claim — superseded); `README.md` Wave-114 capability-split note.
- Sibling reports `01-redteam-and-testing.md` (RT-03), `08-programmer.md` (F2, F9): where we touch the same defect (rite-less graduation, stale "four methods" copy) I cite them rather than re-score them.
- Command run: `./node_modules/.bin/tsx --test src/game/jungenEngine.test.ts src/game/eugenicsEngine.test.ts src/game/jungeFairGame.test.ts src/game/jungenOperations.test.ts src/game/jungenStage.test.ts` → **5 files, 47 cases, 0 fail** (eugenicsEngine 6, jungeFairGame 14, jungenEngine 11, jungenOperations 12, jungenStage 4). No browser, lint or build run.

**Read-only greps executed on this tree (2026-12-25)**

| Probe | Result |
|---|---|
| `eugenicsPolicy`, `isHeirFit`, `inheritedTraitIds`, `TraitId` over the four Jungen engines + `JungenOperationsPanel.tsx` | 0 matches |
| `Jungen` / `jungen` over `eugenicsEngine.ts` + `eugenicsGeneticsEngine.ts` | 0 matches |
| `mutagen` over non-test `src` | only `types.ts:563`, `saveSystem.ts:1505`, `saveSystem.ts:1511` |
| `currentOfficeId` in `src/game/beastLabEngine.ts` | no match (only `eugenicsGeneticsEngine.ts` has it) |
| `mindRites` in non-test `src` | `types.ts`, `saveSystem.ts`, `jungenEngine.ts:155` (initialises `{}`), `JungenOperationsPanel.tsx:102` (reads) — no writer |

## Findings

**Summary**

| ID | Severity | Finding | Evidence | Recommended fix |
|----|----------|---------|----------|-----------------|
| F1 | P1 | The Trait Standard is never consulted at the Concilium gate — FIT/UNFIT and Candidate are orthogonal labels on one heir | `src/game/jungenEngine.ts:95–110`; `src/game/eugenicsEngine.ts:56–66`; `src/components/PolityView.tsx:4785` | Rule on precedence (Jungen above the Trait Standard vs. explicit exception), write it into the Jungen Selection section, pin with a test |
| F2 | P1 | An enrolled Junge can be terminated or enslaved as unfit; neither engine checks the other institution's record | `src/game/eugenicsEngine.ts:75–87`; `src/components/PolityView.tsx:5341–5351` | Exclude enrolled Jungen in `listUnfitHeirs` and refuse terminate/enslave/purge by that predicate |
| F3 | P2 | Inherited trait `statBonuses` apply only to the player; approved `shadow_fingered` gives a son 0 cunning toward the 16 gate | `src/game/lifeSimEngine.ts:237–247`, `:1300–1310`; `src/game/strategyEngine.ts:2495–2498` | State "trait standard is a cull, not a boost", or add a capped, tested heredity effect for traits |
| F4 | P1 | Fourth Rite has no writer and graduation ignores `mindRites`; `hybridBreedSentient` lacks the Eugenicist-office gate that `experimentGenetics` enforces | `src/game/jungenEngine.ts:124–129`, `:226–231`; `src/game/eugenicsGeneticsEngine.ts:51–52`; `src/game/beastLabEngine.ts:493–499` | W2-EUG-115-01 below: seal Splicing through one shared lab gate; graduation requires all four sealed rites |
| F5 | P2 | "Bred for cunning" is a thin steer: 1/6 of each parent, ±2 variance, sum gate, +3 from tutelage; the guardianship potential bonus does not enter the gate | `src/game/lifeSimEngine.ts:1286–1310`, `:1395–1435`; `src/game/jungenEngine.ts:102–106` | Keep the flavour honest; do not sell trait selection or pedigree as a breeding lever that exists |
| F6 | P1 | The live "Hybrid w/ Heir" gene-vat consumes `heirs[0]` — possibly an enrolled Junge — with no office, no rite record and no Concilium knowledge | `src/components/PolityView.tsx:7569`; `src/game/beastLabEngine.ts:487–499`, `:515`; `src/App.tsx:4037–4050` | Route the Fourth Rite through this path only after gating it by office + adding prisoner/captured-enemy subject kinds |

**Claim check against the blueprint**

| Doctrine claim | Code status | Anchor |
|---|---|---|
| Male heir, not already enrolled, intellect + cunning ≥ 16 | Implemented literally, no other condition | `src/game/jungenEngine.ts:31`, `:95–110` |
| "Sons bred for cunning" | Real but marginal: Intrigue focus +3 cunning / +2 intellect; 1/6 of each parent + ±2 variance; tutelage +1 actual stat ×3; traits add nothing | `src/game/lifeSimEngine.ts:1286–1310`, `:1395–1435` |
| Trait Standard governs heirs and reaches birth through `inheritedTraitIds` | True at birth (rejected traits filtered); never read by the Concilium | `src/game/lifeSimEngine.ts:1280–1284`; `src/game/eugenicsEngine.ts:56–66`; `src/game/jungenEngine.ts:95–110` |
| Four sequential rites, each unlocks a repeatable verb, then graduation | Four kinds exist in type/normaliser; no writer; Zersetzung and Torture exist but only as graduate-only strikes; Interrogation and Splicing lanes absent | `src/game/types.ts:552–566`; `src/game/jungenEngine.ts:226–231`; `src/game/jungeTargetOps.ts:341–361` |
| Fourth Rite is Genetic Splicing in the Officina Generis; Eugenicist/Imperator unlocks the lab | No Jungen splice writer; `experimentGenetics` enforces the office, `hybridBreedSentient` does not | `src/game/eugenicsGeneticsEngine.ts:51–52`; `src/game/beastLabEngine.ts:487–499` |
| Darkness rises per rite, 85 seizes, psychiatrist d6+3 capped at 4 sessions | Implemented and called every cycle; no rite feeds darkness yet because no rite writer exists | `src/game/jungenEngine.ts:243–380`; `src/game/strategyEngine.ts:4833` |

**What already holds (do not rebuild)**

- The 16 gate is exact and its refusal copy states the shortfall; enrolment refuses a non-male and a second enrolment (`src/game/jungenEngine.ts:95–110`, `:131–140`).
- Two-parent heredity is real and name-independent: the seed is stamped on birth ordinal and focus (`src/game/lifeSimEngine.ts:1299`), so renaming a child cannot re-roll its mind.
- Rejected-trait filtering at birth already works through `inheritedHeirTraits` + `eugenicsPolicy` (`src/game/lifeSimEngine.ts:1280–1284`).
- `JungenMindRiteRecord` already has the splicing payload, and `saveSystem.ts:1506–1512` round-trips it only when `beastId`, `subjectId` and `mutagenId` are all non-empty.
- `stepJungenTraining` → graduation purse → `checkJungenShadowSeizure` has one natural per-cycle call site (`src/game/strategyEngine.ts:4833`), and the purse latch is idempotent (`src/game/jungenEngine.ts:176–206`).
- 47 focused cases cover the existing gate, darkness, psychiatrist, seizure and enrolment paths and are green.

### F1 (P1) — The Trait Standard is never consulted at the Concilium gate

`hasJungenPotential` reads gender, enrolment, and `intellect + cunning` only (`src/game/jungenEngine.ts:95–110`); `enrollInJungen` checks only that verdict (`:137–138`). The lineage card's button condition is the same predicate plus "not enrolled" (`src/components/PolityView.tsx:4785`), and the panel makes every male heir a candidate (`src/components/JungenOperationsPanel.tsx:232–235`). `isHeirFit` reads only `inheritedTraitIds` against the active policy (`src/game/eugenicsEngine.ts:56–66`).

Result: **FIT/UNFIT and Candidate/Not of the Jungen are orthogonal labels on one card.** A son carrying a rejected trait who reaches mind 16 is enrolled with no notice; a fit son at 15 is refused with "His mind (15) is beneath the Jungen standard of 16." The two doctrines already share the heir (`welcomeHeir` filters rejected traits at birth through `inheritedHeirTraits`, `src/game/lifeSimEngine.ts:1280–1284`; `strategyEngine.ts:2495–2498` reads the same trait list), yet they never meet.

This needs a **ruling, not a patch**: is the Concilium above the Trait Standard? If yes, say so in `doctrine/atlantis-jungen.md` Selection and pin it with a test (fit son at 15 refused, rejected-trait son at 16 admitted). If no, add the §1.2-style explicit exception the eugenics panel already uses elsewhere. Either way the silence is the defect.

### F2 (P1) — An enrolled Junge can still be executed or enslaved by the Trait Standard panel

`listUnfitHeirs` filters only `!isHeirFit` (`src/game/eugenicsEngine.ts:75–78`); `terminateUnfitHeir` checks only fitness and never looks at `heir.jungen?.enrolled` (`:81–87`); `PolityView` renders Terminate and Enslave for every unfit heir (`src/components/PolityView.tsx:5344–5350`). Because the gate ignores fitness, this is reachable whenever a policy is activated or tightened after a boy is enrolled.

The boy carries a live Concilium record with darkness, psychiatrist sessions and ops; one button removes him from `dynasty.heirs` entirely as "failed the standard". Two institutions claim the same child and neither knows it. Minimum guard: exclude `heir.jungen?.enrolled` from `listUnfitHeirs` and refuse terminate / enslave / lineage-purge / orphanage paths for such a boy (the same predicate the runner-up task below scopes). The UI hiding alone is not enough — the engine functions are exported.

### F3 (P2) — Inherited traits never reach an heir's mind, so trait-led eugenics does not move the gate

Trait `statBonuses` are applied only while building the **player's** starting stats (`src/game/lifeSimEngine.ts:237–247`); `characterTraitsFor` is displayed only in the Codex (`src/components/CodexView.tsx:1100`). Heir stats come solely from `focusStats + (player + spouse) / 6 + variance` (`src/game/lifeSimEngine.ts:1300–1310`); `inheritedTraitIds` is consumed by `isHeirFit`, the `childMisbehavior` score (`src/game/strategyEngine.ts:2495–2498`) and the bloodline display — not by any stat.

So approving `shadow_fingered` (cunning +3) or `ruthless_machiavellian` (cunning +3, charisma +2, might +1) and filling the house with approved-trait sons adds **zero** cunning toward the 16 gate. The Trait Standard is a cull, not a breeding boost. The blueprint should either state that plainly, or deliberately add a heredity effect for traits (a balance change with a written cap — e.g. half of the trait's cunning bonus, once, at birth — and a test that a `shadow_fingered` son out-scores an identical trait-less son). Silence lets an "eugenics" feature sell a benefit it does not deliver.

### F4 (P1) — The Fourth Rite has no writer, and the eugenics laboratory it assumes is only half-gated

The record shape is ready: `JungenMindRiteRecord.splicing = { sealed, cycle, beastId, subjectId, mutagenId }` (`src/game/types.ts:559–566`, `:621`), and `saveSystem.ts:1506–1512` round-trips a sealed splicing entry when all three ids are present. **No production file writes any `mindRites` entry** — only `jungenEngine.ts:155` initialises `{}` and the panel reads it (`JungenOperationsPanel.tsx:159–177`). `jungenGraduationReady` reads only `trainingCycles >= 4` (`jungenEngine.ts:124–129`) and `stepJungenTraining` pays the 30 DA / +5 favour purse at four cycles (`:176`, `:211–223`); the engine comment concedes the rites "will be required by the rites lane when those verbs are wired" (`:226–231`). Every chip therefore shows ◇ unsealed in normal play.

The lab the rite names disagrees with the blueprint too: `experimentGenetics` gate-keeps on `currentOfficeId !== 'eugenicist' && !== 'imperator'` (`src/game/eugenicsGeneticsEngine.ts:51–52`), but `hybridBreedSentient` checks only Genetic Splicing research, a tamed beast and 300 DA (`src/game/beastLabEngine.ts:493–499`). It takes only `slave | heir | spouse` (`:304`, no prisoner or captured enemy), has no mutagen or tier-scaled cost, and the record's required `mutagenId` has no producer or catalogue anywhere (`types.ts:563` is the only occurrence). The doctrine's "Holding eugenicist (or imperator) unlocks the genetic laboratory; without it, vat-refinement remains sealed" (`doctrine/eugenics-doctrine.md:32`) is true for one of two lab paths.

### F5 (P2) — The eugenic doctrine's "breeding for cunning" is a thin statistical steer, not the dominant lever

One worked line from the shipped formula (`lifeSimEngine.ts:1300–1310`): with both parents at 6 in the relevant stat, an Intrigue-focus son rolls cunning `4 + 3 + 12/6 = 9` and intellect `4 + 2 + 12/6 = 8`, before the ±2 per-stat variance — sum **17**, typically already through. With both parents at the cap of 12, the same son gets cunning 11 and intellect 10 (sum 21). A Martial-focus son at 6/6 parents gets might 9, intellect 7, cunning 7 (sum 14) and may need tutoring. `tutorHeir` then adds **+1 actual cunning per tier** (three tiers, 75 DA each, `lifeSimEngine.ts:1409–1435`); the extra `potentialStats` from the guardianship law does **not** enter the gate because eligibility reads `heir.stats`. The seed is stamped on birth ordinal, not name (`:1299`), so renaming cannot re-roll.

This is a reasonable, deterministic substrate. But "bred for cunning" currently means "pick Intrigue focus and hope the dice land" more than a selective-breeding loop: there is no recorded pedigree, no inherited-fitness trend, no spouse-stat visibility argument for the player in the Jungen gate, and trait approval does nothing (F3). The blueprint's flavour should not outrun this. (See confidence: the arithmetic is hand-derived, not simulated.)

### F6 (P1) — The live gene-vat already consumes heirs without the Concilium knowing

The Polity panel offers "Hybrid w/ Heir: {campaign.dynasty.heirs[0].name} (300 DA)" whenever the player has the splicing tech and a tamed beast (`src/components/PolityView.tsx:7564–7574`; handler `App.tsx:4037–4050`), and `hybridBreedSentient` then calls `consumeSentient(campaign, targetId, targetKind, ...)` (`beastLabEngine.ts:515`). The target is **whatever the first heir is** — including an enrolled Junge candidate. No office, no tier, no rite record: the Fourth Rite's act is reachable today, at the wrong price and before the rite exists. It also charges `ethicalScore −18`, `tyranny +5`, books `infanticide` when the subject is an heir and returns a `Sentient Hybrid` in `campaign.pets` carrying the donor's stats and the subject's name token.

Any Wave-2 splice task must therefore do both halves: add the eugenicist/imperator gate + prisoner/captured-enemy subject kinds to this path, and route the Junge's Fourth Rite through it, or the Rite will be a second splice that skips the rules the first one ignores.

Overlap note: F4's missing rite writers and F2 of Seat 08 / RT-03 of Seat 01 are the same defect seen from three seats; the stale "four methods: assassinate, Zersetzung, torture, humiliate" copy at `JungenOperationsPanel.tsx:246–250` is Seat 08's F9 and is not re-counted here. The eugenics-specific additions here are F1–F3 and F6.

## Wave-2 task

### W2-EUG-115-01 — Fourth Rite: seal Splicing through the Officina Generis

- **Goal.** Make the blueprint's Fourth Rite real for a Junge, reusing the existing gene-vat instead of cloning it: the eugenics handoff the doctrine promises, behind the office the eugenics doctrine reserves for the genetic laboratory. A Junge who has sealed Zersetzung, Torture and Interrogation may offer a prisoner, slave or captured enemy and a tamed donor beast to the gene-vat; the splice consumes the subject, produces the `Sentient Hybrid`, records `mindRites.splicing` and raises darkness by 20; graduation then requires all four sealed rites **and** four training cycles.
- **Files.** `src/game/jungenEngine.ts` — add `sealJungenSplicingRite(campaign, heirId, beastId, subjectId, subjectKind)` (or a new `src/game/jungenSplicing.ts` lane file if the lead prefers the lane split) and change `jungenGraduationReady` (`:124–129`) to require `mindRites.zersetzung/torture/interrogation/splicing` all `sealed`. `src/game/beastLabEngine.ts` — gate `hybridBreedSentient` on `eugenicist | imperator`, extend `SentientTargetKind` (`:304`) with `prisoner`, handle it in `consumeSentient` / `victimName` (`campaign.prisoners` already exists, `types.ts:3900`; `RemainsKind` already has `prisoner`, `types.ts:3592`), add the tier-scaled DA mutagen helper and a deterministic `mutagenId` (e.g. `mutagen:<beastId>:<cycle>`). One shared `canUseGeneticLab(campaign)` helper so the two lab paths cannot drift apart. `src/game/types.ts` — only the target-kind extension. `src/components/JungenOperationsPanel.tsx` — make the Splicing chip the action (pick tamed donor + eligible subject, show cost); leave the other chips read-only. Tests: `src/game/jungenEngine.test.ts`, `src/game/jungeFairGame.test.ts`, plus a beast-lab case in the file that already owns `hybridBreedSentient`.
- **Acceptance.**
  1. Four cycles with zero rites sealed no longer graduate and pay nothing; four cycles + all four sealed rites graduate on the next `stepJungenTraining` with 30 DA and +5 crowd favour exactly once (`jungenEngine.ts:176`).
  2. `sealJungenSplicingRite` refuses — state unchanged, nothing spent — for: non-enrolled / already-graduated heir; missing Genetic Splicing research; office not eugenicist or imperator; any of the first three rites unsealed; subject absent or not of kind prisoner/slave; donor not a tamed pet.
  3. A successful rite removes exactly the named subject (remains recorded), appends one `Sentient Hybrid` to `campaign.pets` carrying the donor's combat stats and the subject's name, sets `mindRites.splicing = { sealed: true, cycle, beastId, subjectId, mutagenId }`, raises that Junge's darkness by 20 (clamped to 100) and does **not** graduate a boy who still lacks a sealed rite or a training cycle.
  4. `experimentGenetics` and `hybridBreedSentient` both refuse without the Eugenicist or Imperator office, via the shared helper; the existing slave/heir/spouse splice tests are updated to hold the office. With the office held and all other gates met, the old splice still produces its hybrid unchanged in stats and price.
  5. `./node_modules/.bin/tsx --test src/game/jungenEngine.test.ts src/game/eugenicsEngine.test.ts src/game/jungenOperations.test.ts src/game/jungenStage.test.ts src/game/jungeFairGame.test.ts` (plus the beast-lab suite) passes; the existing 47 cases stay green; the `saveSystem.ts:1506–1512` splicing round-trip still passes.
  6. One focused E2E, `tests/e2e/jungen-splicing.mjs` driven through `tests/e2e/app-driver.mjs` from a seeded autosave: the Splicing chip becomes an action, sealing it flips the chip to sealed, the hybrid appears in `campaign.pets`, and the next cycle tick graduates the Junge with the 30 DA / +5 favour purse.
- **Out of scope.** The Mädchen; wiring Zersetzung / Torture / Interrogation rite writers (other lanes); the wolf / lion / chimera / bear / hyena donor roster and any art; adding a mutagen currency or item (the doctrine prices mutagen in DA); rebalancing `welcomeHeir` / `tutorHeir`; any trait stat change (F3 needs a ruling first); UI copy outside the Splicing chip.
- **Runner-up (smaller, do first if the lead wants a one-session eugenics pass).** W2-EUG-115-02 — "The Trait Standard does not execute a Junge": add an `enrolled` guard to `listUnfitHeirs` and to `terminateUnfitHeir` / `enslaveUnfitHeir` / the lineage-purge and orphanage functions in `src/game/eugenicsEngine.ts`, return a clear refusal message, and add cases to `src/game/eugenicsEngine.test.ts` (enrolled unfit Junge not listed, direct call refused with no state change; non-Jungen unfit path unchanged). Files: `eugenicsEngine.ts` + its test + the unfit panel's empty-state message in `PolityView.tsx`. This closes F2 and makes the two doctrines non-contradictory while the Fourth Rite is built.

## Confidence

**High on the code facts.** Every gate, line and missing writer above was read in source on 2026-12-25 at `HEAD e02c749`; the 47-case focused run is green; the "no writer / no cross-reference" claims are greps scoped to `src`, excluding tests. **Medium on F5's arithmetic** — hand-evaluated from `lifeSimEngine.ts:1300–1310`, not simulated; a probe over real generated heirs should confirm the typical Intrigue sums before balancing. **Medium on the severity labels** — F1 and F3 are rulings about intended canon, not crashes; I have marked what is a fact and what is a design call.

**Unverified**

- No browser/E2E run: the FIT/UNFIT badge, Candidate reason and the Junge's appearance in the Unfit Heirs panel were read from JSX, not clicked; no claim is made about layout or copy rendering.
- Whether the player-facing Codex or Trait Standard panel tells players that approved traits do not alter heir stats — `CodexView.tsx:1100` only shows `characterTraitsFor`; the trait-standard petition copy was read (`PolityView.tsx:5300–5374`), but not played.
- Whether `terminateUnfitLineage` and `sentenceUnfitToOrphanage` also admit an enrolled Junge — I verified `listUnfitHeirs` and `terminateUnfitHeir` only; their bodies were not read this wave. Treat lineage-purge/orphanage as unverified in F2.
- The five donor species wolf / lion / chimera / bear / hyena as *tameable pets*: per the prior Wave-109 report they exist as arena-only `SPECTACLE_BEASTS`; I did not re-open `spectacleInterventions.ts` this wave, so the Wave-2 donor roster is Unverified.
- No full `npm test`, `npm run lint` or `npm run build` run by me; only the five focused suites. `npm run wave:check -- --wave 115` was run for report shape and this report passed; the gate's unit step exited 1 on 7 suites outside this seat's scope (doc-parity, doctrineFidelity, wave44QuickLoad — not investigated, not attributed).
- Whether the lead wants canon amended for F1 (Jungen above the Trait Standard) or F3 (traits grant heirs a stat effect) — canon is silent; the report raises the ruling, not the answer.

---
*Wave 115 · Seat 04 (Eugenicist) · 2026-12-25 · Read-only review — the only file written is this report; no app, test, or git changes. Focused run: 5 suites, 47 cases, 0 fail.*
