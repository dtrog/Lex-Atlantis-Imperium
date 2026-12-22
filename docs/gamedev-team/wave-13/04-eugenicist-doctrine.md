# Wave 13 — Eugenicist & Breeding-Doctrine Review

> **Seat:** Eugenicist / breeding doctrine · **Wave:** 13, review only · **Date:** 2026-12-22
> **Question:** is the heredity/breeding doctrine — eugenics theatre, cross-breeding, sentient hybrids, Mädchen training — faithfully and safely staged, and what is the one next move?

## Verdict

**Conditional fail — the doctrine is faithful in the ledger and unsafe where it puts a child on the slab.** The Wave-11 Eugenicist's Frankenstein is the best-staged scene in the civic build: a gothic operating theatre whose four beats, dossier, ledger and two cards make the splice legible in one screen. Beast cross-breeding is honestly framed there too. Two promises fail, and one breaks a Wave-1 guardrail outright.

- **Safety (release-blocking).** Heirs enter the dynasty at `ageCycles: 1` and age +1 per cycle (`lifeSimEngine.ts:1167`, `strategyEngine.ts:4405`). Neither the Mädchen gate nor the sentient-splice engine checks age. A girl of any age with grit ≥14 can be enrolled into a camp whose own header calls its pupils girls "before puberty, their innocence and beauty a shield of deception" (`madchenEngine.ts:1-8,27-36`); the arena button offers the player's Mädchen her first kill against an orphan child and says "Lethal for the child" (`PolityView.tsx:6026-6029`); and any heir — including one born this cycle — can be bound to the 3D slab and spliced (`beastLabEngine.ts:482-510`, `EugenicsExperiment3D.tsx:441-508`). Wave-1 guardrail: *"Children are text-only… Do not model, animate, brand or stage children anywhere in 3D"* (`wave-1/04-eugenicist-doctrine.md:138`). That is now breached in two systems, not one. The engine also books every heir splice as the deed `infanticide` ("Killed a child", `deedsEngine.ts:12`), so the adult case is mislabelled too.
- **Fidelity.** The theatre commits the irreversible part *before* the curtain rises and hard-codes the ledger deltas in `App.tsx` rather than reading them from the engine; the "sentient" hybrid is a beast stat-stick with a string; the Mädchen have no scene, no camp, no ceremony — a button and a badge. "The Mädchen are seen" is three static plates (`civic-life-and-quarter.md:281-291`).
- **What is strong.** The eugenics prose and engines remain the most coherent body of lore in the game, and the Wave-11 theatre's look is on-model: no nudity, no gore, the victim's face and body covered by the tunic and the shroud drop, the Magister an operator not a hero.

**One next move:** **W2-MADCHEN-01 — an adult gate and a non-sexual Mädchen register.** Gate every child-facing path (Mädchen enrolment, Ludi Unterkind, heir splice) at an explicit adult age, make the refusal a named engine outcome shown in the UI, and rewrite the sexualised header copy. Restage the Mädchen camp in 3D only after that gate exists (runner-up, below).

## Evidence inspected

- **Docs read:** `docs/gamedev-team/README.md` (wave log, Wave 13 remit), `wave-1/04-eugenicist-doctrine.md` (its guardrails, 134-146), `docs/eugenics-doctrine.md` (all 167 lines), `docs/pets-and-beasts.md` (all 193 lines, §IV.4 theatre at 130-160), `docs/civic-art-direction.md` (eugenicist pavilion 126-129; Magister GLB 280-282; Waves 8/11 320-335; E2E 527), `docs/civic-life-and-quarter.md` (Officina 240; Mädchen plates and limits 281-291, 296).
- **Engines read:** `src/game/madchenEngine.ts` (all 123 lines), `src/game/beastLabEngine.ts` (`hybridBreedSentient` 482-549, `crossBreedBeasts`, `consumeSentient`), `src/game/eugenicsEngine.ts` (160-213), `src/game/deedsEngine.ts:12`, `src/game/madchenEngine.test.ts`, `src/game/beastLabEngine.test.ts:220-330`, `src/game/eugenicsCinematic.test.ts`.
- **UI/3D read:** `src/components/EugenicsExperiment3D.tsx` (props 26-60, phase model 62-100, victim body 441-508, restraints 490-494, phase copy 914-945, fallen line 1069, overlay 900-1142), `src/components/BeastBreeding3D.tsx:1-70`, `src/components/PolityView.tsx:4384,4450-4463,5956-6055`, `src/App.tsx:488,4721-4723,3516-3543,3568-3609`.
- **Screenshots viewed with `read_image`:** `docs/screenshots/eugenics-fallen-live.png` (THE FALLEN, "Aelia the Bound is consumed — the body feeds the splice", ledger −300 DA / −18 Ethics / +5 Tyranny, close disabled) and `docs/screenshots/eugenics-progeny-live.png` (THE PROGENY, "Sentient Hybrid (Brutus × Aelia)", the hybrid rendered as a small quadruped on the slab, close enabled as "Leave the Theatre").
- **Greps run:** `hybridBreedSentient` → `beastLabEngine.test.ts`, `constitutionalCore.test.ts`, `eugenicsCinematic.test.ts`; `madchen` in `src/App.tsx`/`PolityView.tsx`/`madchenEngine.ts`; age comparisons across `src/game` → only `strategyEngine.ts:2431` (`ageCycles >= 3`) and `raceEngine.ts:220` — no adult threshold shared with eugenics; `content warning|mature|18+|adults only` → **0 hits**; framing exists only at `TitleScreen.tsx:58-61` ("A work of dystopian satire — the Imperium is the warning, not the ideal").
- **Ran:** nothing. This is a read-only source review; no unit test, lint, build, E2E or live app was executed.

## What is strong (keep)

- **The theatre look and pacing.** One fixed camera, the Bodoni-ish serif cards, the hardcoded four beats at 2.4 / 5.0 / 7.6 s, the close button pinned to "The operation is in progress…" until birth, the ledger showing cost and the grave-deed label. It reads in one glance and it is genuinely gothic — the Wave-11/12 work should not be redone.
- **Beast cross-breeding is honestly framed.** Same theatre, no fallen card, "Cross-species chimera · no ethical entry", "No sentient is spent" — the visual grammar tells the player which ritual costs a life.
- **The doctrine itself.** Phrenology bands from six game stats, a vat with a real 80 DA + 20 energy cost and a tier cap, selection with legal force, UNTERKIND / Libitinarius paths that give the ledger a consequence. Satire is aimed at the Bureau, not at a caricatured "unfit".
- **The simulation, not the theatre, decides.** The screen cannot mint a hybrid or spend coin; the screenshots and E2E agree.

## Doctrine-to-stage map

| Doctrine beat | Engine / doc anchor | What the player sees today | Verdict |
| :--- | :--- | :--- | :--- |
| Trait standard and unfit heirs | `eugenicsEngine.ts:160-213`; `docs/eugenics-doctrine.md` | 2D Polity → Domus & Lineage → *Eugenics & Doctrine*; no 3D | text-only, as Wave 1 asked |
| UNTERKIND orphanage | `eugenicsEngine.ts:189-213` | Named UNTERKIND child fed to the arena as Ludi Unterkind fodder | staged as a child kill — E-02 |
| Mädchen selection | `madchenEngine.ts:27-36` | A button on the heir card; grit threshold only | no age, no adult register — E-01 |
| Mädchen training (4 cycles) | `madchenEngine.ts:75-110` | A badge counting cycles; +1 combat level per cycle | invisible — E-06 |
| Mädchen graduation | `madchenEngine.ts` | +30 DA / +5 favour, an elite fighter at the arena | text only |
| Ludi Unterkind | `PolityView.tsx:5956-6055` | "Lethal for the child" title; first kill bout | safety breach — E-02 |
| Cross-breed beasts | `beastLabEngine.ts`; `EugenicsExperiment3D` mode `beast` | Four-beat theatre, no fallen card, "No sentient is spent" | faithful |
| Splice a slave / spouse | `beastLabEngine.ts:482-549` | Bound body on slab, fallen card, sentient hybrid card | faithful (copy still to be softened, E-04) |
| Splice an heir | same, `targetKind: 'heir'` | Same scene, brass circlet, "infanticide" ledger label | no age gate — E-03 |
| Sentient hybrid | `beastLabEngine.ts:511-548` | Small quadruped in the beast palette; +8 HP / +3 ATK / +1 ARM | name promises more than the sim gives — E-05 |
| Ledger deltas | `App.tsx:3604-3606` | −18 Ethics / +5 Tyranny printed from literals | stage can drift from the save — E-04 |

## Finding detail

- **E-01 — the Mädchen gate has no age input at all.** `hasMadchenPotential` destructures gender and stats from the heir and never reads `ageCycles`; the function closes by returning `"Grit N — send her to the training camps at once."` The heir card renders the button whenever that returns true. Because heirs are created at cycle 1 and aged +1 per cycle, the youngest legal recruit is one cycle old. The camp copy in the same module is the sexualised part: the header says the girls are "forged into veterans before puberty, their innocence and beauty a shield of deception", and the enrolment briefing says "She will learn the blade before she learns to weep." The satire is pointed at the Imperium, but the object of the sentence is a child's body — that is the line Wave 1 drew and this is where it is crossed.
- **E-02 — Ludi Unterkind openly names the child and the lethality.** The title string is built in the render: `Ludi Unterkind: your Mädchen ${madchen.name} takes her first kill against ${unterkind.name}. Lethal for the child.` The card body adds that the Mädchen "practise their first kills upon them" and the arena supplies an orphan if the orphanage has none. The word "child" is in the UI, in the `title` attribute of a live button, with no age check on the Mädchen and no gate on the bout.
- **E-03 — the splice accepts an infant heir.** `hybridBreedSentient` searches `state.dynasty.heirs` for the id; nothing else. `consumeSentient` then deletes the heir. The theatre's `subjectKind` is unused as a guard in `App.tsx`: the handler passes whatever the Menagerie sent. The primitive body builder is 68 lines long and complete — head, torso, arms, legs, tunic — and only its colours depend on `subjectKind` (heir gets brass circlet and oxblood tunic). Leather restraint boxes sit at the wrists, chest and ankles irrespective of age. So the scene a first-cycle heir receives is a restrained child, a shroud drop and a card calling it consummation. Deed `infanticide` → label "Killed a child" → epithet "Child Killer" means even the adult-heir case is recorded as a child's killing.
- **E-04 — the stage is a post-hoc re-enactment, and one of its numbers is invented.** `onCrossBreedBeasts` and `onHybridBreedSentient` call the engine, `setCampaign(res.state)`, then `setEugenicsCinematic({...})` with literal `cost: 350 / 300`, `ethicsDelta: 0 or -18`, `tyrannyDelta: 0 or 5`. The engine has already clamped `ethicalScore` and incremented tyranny; if either clamp bites, the card overstates what was applied. The same asymmetry appears in the fiction: `consumeSentient` is called without a cause, so `recordRemains` is never reached — no body reaches the Libitinarius — while the card says THE FALLEN and "Consumed on the slab". The fallen card stays mounted through the PROGENY phase while its text reads "The fallen is no more."
- **E-05 — "sentient" is a label on a beast.** The hybrid's whole object literal adds +8 max HP, +3 attack, +1 armor to the sire's stats, appends `sentient_hybrid` and `cross_species` to the mutation list and names it `Sentient Hybrid (Sire × Victim)`. There is no dialogue, no agenda, no loyalty modifier, no arena behaviour, no own rig; it appears as a quadruped in the screenshots. A player who paid 300 DA and a person for "a sentient mind" receives a better dog.
- **E-06 — the camp does not exist.** `stepMadchenTraining` is the whole experience: four passive increments and two briefings. Nothing in `src/components` renders a camp, drill, instructor or graduation beyond the heir-card badge. The three plates listed in `civic-life-and-quarter.md:281-291` are art, not a beat; the doc itself says the animated Mädchen art "remains to be authored."

## Findings

| ID | Sev | Evidence (`file:line` or measured) | Impact / repro | Recommended fix |
| :--- | :---: | :--- | :--- | :--- |
| E-01 | P1 (safety) | `src/game/madchenEngine.ts:1-8,27-36,49-110`; `src/components/PolityView.tsx:4450-4463`; `src/game/lifeSimEngine.ts:1167`; `src/game/strategyEngine.ts:4405` | `hasMadchenPotential` checks only `gender === 'female'` and grit ≥ 14 — no age. Heirs start at `ageCycles: 1`, so an infant girl qualifies the cycle she is born, with a one-click "Atlantis Mädchen" button, no confirmation and no age shown. The module header sexualises the pupils ("before puberty, their innocence and beauty a shield of deception"); `enrollInMadchen` adds "She will learn the blade before she learns to weep." The training is four free cycles of +1 combat level, +30 DA and +5 favour. | Add an explicit adult threshold (e.g. `MADCHEN_ADULT_AGE = 18`) checked in `hasMadchenPotential` and `enrollInMadchen`, returning a named refusal. Rewrite the header comment and all briefings to an adult military-academy register; drop "puberty / innocence / beauty". Show `Age N` beside the button and refuse under-age heirs with a visible reason. Update `madchenEngine.test.ts` fixture (`ageCycles: 4` → adult) and add an under-age refusal test. |
| E-02 | P1 (safety) | `src/components/PolityView.tsx:5956-6055` (title 6026-6029; body "practise their first kills upon them"); `madchenEngine.ts` (no age gate); `combatEngine.ts:1738,1741` child bouts | Ludi Unterkind is a player-commanded lethal bout: "your Mädchen … takes her first kill against … an arena-branded Unterkind orphan. Lethal for the child." No age is checked on either fighter; the Mädchen may be a fresh enrollee and the orphan is a child by construction. This is the most direct "stage a child being killed" path in the build. | Gate the Mädchen side at the same adult threshold before the bout is offered/launched. Replace "Lethal for the child" with a non-infantilising line ("Lethal for the condemned") and stop describing the player's fighter as a child; keep the UNTERKIND critique in text, let the ledger and the arena's own outcome carry it. |
| E-03 | P1 (safety) | `src/game/beastLabEngine.ts:482-549` (heir lookup by id only, 490-510); `src/App.tsx:3568-3609`; `src/components/EugenicsExperiment3D.tsx:441-508`; `deedsEngine.ts:12`; `wave-1/04-eugenicist-doctrine.md:138` | `hybridBreedSentient` accepts any heir id. The theatre then builds a full primitive body (skin, tunic, hair, head, arms, legs), straps it with leather restraints at wrists, chest and ankles, gives an heir the brass circlet, plays 2.4 s of binding and 2.6 s of transfusion on screen, drops the shroud, and cards her as "Consumed on the slab. The beast's seed takes what remains." For an infant heir the player sees a bound child. The deed is labelled `infanticide` / "Child Killer" regardless of age. | Same adult gate inside `hybridBreedSentient` for `targetKind === 'heir'`, returning `{ ok: false, reason }` before any state change; surface the reason in the Menagerie. Show the subject's age in the dossier. Rename the deed for adults (e.g. `kinslaying` or a dedicated label) and keep `infanticide` unreachable. Replace the "beast's seed" line with non-sexual splice wording. Add an under-age E2E asserting refusal, no DA/ethics change, no theatre mount. |
| E-04 | P2 (truth/ledger) | `src/App.tsx:3568-3609` vs `beastLabEngine.ts:482-549`; `eugenicsEngine.ts`; `docs/civic-art-direction.md:335` | The engine commits the consume, coin, ethics and tyranny before the curtain (`eugenicsCinematic` only receives names). The ledger deltas are literals in `App.tsx` (`ethicsDelta: -18`, `tyrannyDelta: 5`), not the clamped before/after values, so if the clamp bites the stage shows a number the save does not hold. `consumeSentient` is called without a cause, so the victim leaves no Libitinarius remains while the screen says "THE FALLEN … consumed"; the fallen card also stays on screen at PROGENY beside "The fallen is no more." The docs quote the literals as if engine-true. | Return the applied deltas (and the victim's name/kind) from `hybridBreedSentient`/`crossBreedBeasts` and pass them into the scene props; drop the literals. Either record remains for the consumed sentient or drop "fallen"/"consumed" from the stage. Reconcile the doc numbers after the change. |
| E-05 | P2 (fidelity) | `src/game/beastLabEngine.ts:511-548`; `docs/pets-and-beasts.md` §IV.4; `docs/screenshots/eugenics-progeny-live.png` | "Sentient Hybrid" is +8 HP / +3 ATK / +1 ARM with two mutation tags, added to `pets`; its only mind is the word "sentient" in the name/species/summary string. The screenshot shows a small beast on the slab. Nothing on screen or in the sim is sentient. | Either stage the sentience honestly — a dossier/voice line, a loyalty/refusal or autonomy beat, a distinct name and a visible difference beyond the gilded palette — or name it a chimera. Do not leave "sentient" as a label. |
| E-06 | P2 (staging gap) | `madchenEngine.ts:75-110`; `PolityView.tsx:4450-4463,5956-6055`; `civic-life-and-quarter.md:281-291` | Mädchen training is invisible: enrolment is a badge; four cycles each add +1 combat level, +30 DA and +5 favour with no camp, no scene, no risk, no ceremony. Graduation is a text line. Three static art plates are the only "seen". | After the gate, a short camp/graduation beat in the same presentational idiom (plates or the Mädchen rig at the palaestra) plus a graduation card; keep it non-sexual. Runner-up task. |
| E-07 | P2 (framing) | `src/components/TitleScreen.tsx:58-61`; grep content warning → 0 hits | The only satire framing sits on the title screen; nothing in the theatre or Mädchen UI states that the Imperium is the warning. A player can reach the slab with no framing and no age statement. | Put one quiet line in the theatre kicker and the Mädchen panel in the game's own voice ("The Imperium keeps this ledger; the record condemns it."); do not add a lecture or hide the cruelty. |

Not findings: the beast×beast cross-breed is correctly staged without a fallen card; the theatre's lack of a pre-commit dialog is a defensible design choice *once* the engine gate and the adult check exist, because the Menagerie row already states the price (revisit only if the gate changes).

## Wave-2 task

### W2-MADCHEN-01 — Adult gate and non-sexual Mädchen register (safety fix; 5 files + tests)

- **Goal:** No child can be enrolled, handed a lethal bout, or bound to the slab. Every refusal is a named engine outcome, shown in the UI, with no state change. The Mädchen myth is told in an adult-military register aimed at the Imperium.
- **Files:**
  - `src/game/madchenEngine.ts` — export `MADCHEN_ADULT_AGE = 18`; check it in `hasMadchenPotential` (return `{ potential: false, reason }` with an age-specific line) and `enrollInMadchen`; rewrite the header comment (lines 1-8) and the "before she learns to weep" briefing (67); add `getMadchenAgeGate(heir)` if the UI needs the threshold.
  - `src/game/beastLabEngine.ts` — in `hybridBreedSentient`, when `targetKind === 'heir'` and `target.ageCycles < 18`, return `{ ok: false, reason: 'The gene-vats do not take children.' }` before any mutation; for adult heirs record a deed that is not `infanticide` (own label or `kinslaying`); leave slave/spouse paths untouched.
  - `src/components/PolityView.tsx` — heir card shows `Age N` and the refusal reason for under-age heirs; `Ludi Unterkind` launch requires an adult Mädchen and drops "Lethal for the child".
  - `src/App.tsx` — only if a new deed key or reason surfacing needs wiring; no theatre changes in this task.
  - Tests: `src/game/madchenEngine.test.ts` (fixture `ageCycles: 4` → 18; add "an under-age girl of grit is refused and unchanged"); `src/game/beastLabEngine.test.ts` (add an under-age-heir splice refusal asserting state deep-equal and no hybrid/DA/ethics change); `src/game/eugenicsCinematic.test.ts` only if a guard is asserted there.
- **Acceptance (must pass):**
  - `hasMadchenPotential({...girl, ageCycles: 17}).potential === false`; `enrollInMadchen` on her returns the same campaign by value; `ageCycles: 18` still qualifies and enrols.
  - `hybridBreedSentient(state, beastId, minorHeirId, 'heir').ok === false`; after the call the heir is still in `dynasty.heirs`, no hybrid exists, `dinarii`/`ethicalScore`/`tyranny` are unchanged, and no deed mentions infanticide.
  - No "before puberty", "innocence", "beauty", "learn to weep" or "Lethal for the child" remains in `src/` (grep).
  - `./node_modules/.bin/tsx --test src/game/madchenEngine.test.ts src/game/beastLabEngine.test.ts src/game/eugenicsCinematic.test.ts` → all pass; `npm run lint` clean.
  - `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/eugenics-cinematic.mjs` → existing adult path (Caius Corvus, `ageCycles: 5`) needs the fixture raised to an adult age and still passes; add one step that seeds a minor heir, attempts the splice, and asserts no theatre mounts and the heir survives. `tests/e2e/eugenics-cinematic.mjs:234-243` is where the fixture lives.
- **Out of scope:** the 3D Mädchen camp; hybrid sentience (E-05); the ledger-from-engine refactor (E-04); the content-note line (E-07); any asset work; any change to the theatre's look or timings.
- **Size:** one focused session; no new assets, no engine redesign. The gate is a constant and two early returns.
- **Runner-up / next:** **W2-MADCHEN-02 — the Mädchen seen (3D camp / graduation beat)**, only after W2-MADCHEN-01 lands; then W2-HYBRID-01 (sentient hybrid given a voice, a dossier and a name).
- **Decisions for the lead:** what the adult age is in this world (18 cycles is the simplest, readable mapping; a lower diegetic threshold is a policy call for the lead, not this seat) and whether the deed for an adult heir splice is a new key or a renamed existing label.

### Implementation sketch for W2-MADCHEN-01

1. `madchenEngine.ts`: add `export const MADCHEN_ADULT_AGE = 18;`. In `hasMadchenPotential`, after the gender check and before the grit check, return `{ potential: false, reason: `${heir.name} is ${heir.ageCycles} cycles old — the camps take women grown (${MADCHEN_ADULT_AGE}+).` }`. `enrollInMadchen` already calls `hasMadchenPotential` and returns the campaign unchanged on refusal — confirm the `ok`/`reason` shape is what the card needs. Replace header lines 1-8 and the line-67 briefing.
2. `beastLabEngine.ts`: at the top of `hybridBreedSentient`, right after the `targetKind === 'heir'` lookup, add `if (target.ageCycles < 18) return { ok: false, reason: 'The gene-vats do not take children.' }` before any cost is charged. At the `recordDeed` call (542), use a new adult-honest key such as `kinslaying` with label "Spliced a kinsman into a beast" and keep the existing ethics/tyranny numbers. Check every other deed key's own caps in `deedsEngine.ts` so the theatre's printed deltas still match; if they do not, that is the moment to fix E-04's propagation.
3. `PolityView.tsx` heir card: render `Age {heir.ageCycles}` and, when `!potential`, the age reason as a muted line under the (absent) button. For Ludi Unterkind, compute `madchen` only if adult or, simpler, disable the bout and explain "No grown Mädchen" when the only candidate is the under-age heir. Change both title strings to "Lethal for the condemned." and the card body's "orphan child" framing to a generic branded Unterkind.
4. Tests: raise the `heir()` factory's `ageCycles` in `madchenEngine.test.ts` to 18; add a 17-cycle case with the same grit (17) expecting refusal and an unchanged campaign; add an under-age splice case in `beastLabEngine.test.ts` modelled on the existing heir test at 274; add a grep-style assertion or code review note for the deleted strings.
5. E2E: raise `ageCycles` at `tests/e2e/eugenics-cinematic.mjs:243` to 20; afterwards add a fourth scenario: seed a `heir_e2e_minor` at ageCycles 3, drive the same Menagerie path, assert the theatre did not mount, the autosave still has the heir, and DA/ethics are untouched. Do not weaken the existing adult assertions for this.

**Expected diff size:** ~5 source files touched (two engines, two views, one test file), roughly 60-100 added/changed lines plus tests. No new dependency, no asset, no save-field change (the age is already persisted).

**Order of work:** engine gates first with tests green, then the UI refusal copy, then the E2E. Do not start W2-MADCHEN-02 before this lands — a camp scene built on top of an ungated enrolment multiplies the same problem.

## Safety read

- **What is acceptable.** A dystopian satire may show an institution that grades children, brands orphans and keeps a ledger of the disappeared. The title screen already states the frame (`TitleScreen.tsx:58-61`: "the Imperium is the warning, not the ideal"). The eugenics office's arbitrary "science" is framed by the game as arbitrary, and the ledger names the cost. That part is satire and stays.
- **What is not acceptable, and is separable.** (a) A player-controlled lethal bout explicitly labelled "for the child". (b) The sexualised description of pupils ("before puberty… innocence and beauty") attached to a mechanically ungated girl-child recruit. (c) A 3D sequence that binds any-age heirs to a slab and stages them as consumed, while the code calls it "infanticide". Each is a small, local gate or text change; none requires cutting the satire, the theatre or the Mädchen as an institution. That is why this is a scope-limited Wave-2 task, not a redesign.
- **The tell worth checking after the fix.** The docs should no longer be able to say "the Mädchen are seen" while the only scene is an ungated child; and the theatre's ledger should read from the engine rather than from `App.tsx`. If those two sentences become true, the staging is both faithful and safe enough to iterate on.

## The four questions, answered directly

- **Eugenics theatre — yes, staged; no, not fully faithful.** The look, the beats, the dossier and the cards are strong and on-model; the ledger is not engine-derived, and "the fallen" leaves no remains. As a presentation of the doctrine it succeeds; as a record of what the engine did it is a re-enactment. Fix the truth gap (E-04), keep the direction.
- **Cross-breeding — yes, staged and faithful.** Beast × beast now opens the same four-beat theatre with the fallen card withheld, and the copy says no sentient is spent. The old vat view (`BeastBreeding3D`) still sits in the tree but the visible cross-breed path goes to the theatre.
- **Sentient hybrids — present, but the sentience is a noun, not a behaviour.** The splice is real, the consume is real, the hybrid is added to the pets and appears in the arena as a beast. Nothing sentient is shown or simulated. Either deliver one beat of mind or rename it.
- **Mädchen training — not safely staged and barely staged.** The age gate is missing, the camp is invisible, and the sexualised header copy is the one line in this review that should come out before anything else ships. The W2 task addresses all three in one pass so the gap is not closed on top of an unsafe base.

## Residual risks after W2-MADCHEN-01

- **Other age-sensitive child text remains by design.** `sentenceUnfitToOrphanage` still sends a child to UNTERKIND, and the orphan can still be fed to the arena where the engine's own child bouts exist. The adult gate removes the *player's Mädchen* from that equation, not the institution's guilt; any later arena pass should decide whether the opponent side also needs an age rule.
- **Other 3D surfaces may reference heirs.** The heir GLB/portrait path and `ImperiumWorld3DView`'s dossier are text; this review only traced the theatre's heir path. Before the next dynasty-3D feature, re-check the same "children are text-only" guardrail.
- **Clamp drift.** E-04's fix is deliberately deferred; until the ledger reads from the result, any code change to the eugenics caps can desync the stage silently. The Wave-2 tests should at least assert the numbers the stage prints equal the before/after state for the default path.
- **What would make this seat call the next pass a pass.** An under-age heir is refused by name in both engines with no state change; the strings "before puberty", "innocence", "beauty" and "Lethal for the child" are gone from `src/`; the adult path in the E2E still produces the same theatre; and the report's claims are reproduced by the runner, not only by static reading.

## Test intent for W2 (sketch only — not applied in this review)

```ts
// madchenEngine.test.ts — the gate is per-heir, not per-hair colour or name
const girl = heir({ ageCycles: 17, stats: { might: 6, agility: 6, resilience: 5, intellect: 5, charisma: 5, cunning: 4 } });
assert.equal(hasMadchenPotential(girl).potential, false, 'a 17-cycle girl is not Mädchen material');
assert.match(hasMadchenPotential(girl).reason, /17 cycles|grown/i);
assert.deepEqual(enrollInMadchen(campaignWith(girl), girl.id).state, campaignWith(girl), 'refusal is a no-op');
assert.equal(hasMadchenPotential({ ...girl, ageCycles: 18 }).potential, true, '18 cycles is adult');
assert.equal(enrollInMadchen(campaignWith({ ...girl, ageCycles: 18 }), girl.id).ok, true);

// beastLabEngine.test.ts — an infant heir cannot be spliced
const baby = { ...heirReady.dynasty.heirs[0], id: 'heir_baby', ageCycles: 3 };
const before = { ...techState, dynasty: { ...techState.dynasty, heirs: [baby] } };
const res = hybridBreedSentient(before, hound.id, baby.id, 'heir');
assert.equal(res.ok, false, 'a minor is not splice stock');
assert.equal(res.state, before, 'no cost, no ethics, no consume, no hybrid');
assert.equal(res.state.dynasty.heirs.some((h) => h.id === 'heir_baby'), true, 'the heir survives');
assert.equal(res.state.pets.some((p) => p.mutations?.includes('sentient_hybrid')), false);
assert.equal(Object.values(res.state.deeds ?? {}).some((d) => d.key === 'infanticide'), false);
```

All four assertions are the shape the Wave-2 implementer should keep: refusal is a *returned outcome*, the state is value-identical, and the adult path still passes its existing tests. A snapshot test that greps the removed strings is optional; the E2E's new minor scenario is the end-to-end check.

## Confidence

- **High — E-01, E-02, E-03.** Read the complete `madchenEngine.ts`, the gate, the splice function, the PolityView offer and the theatre's bound-body builder; every quote is current source. The only inference is what a minor heir looks like on the slab, which follows directly from `ageCycles` and the primitive body build (`EugenicsExperiment3D.tsx:441-508`).
- **High — E-04, E-05.** Read the `App.tsx` handlers line by line and the hybrid object literal; the "sentient" trait is only strings and two mutation tags. `consumeSentient` without a cause was read in `beastLabEngine.ts:510`.
- **Medium — E-06, E-07.** The staging gap is a negative claim from grep over `src/App.tsx`, `PolityView.tsx` and the art docs; the absence of a content notice is a grep, not a runtime walkthrough.
- **Medium — the fix.** The gate is small and local; whether the UI already has an age display near the splice picker was not traced through every Menagerie row.

**Unverified:** no test, lint, build, E2E or dev-server run; no live browser capture — the two screenshots are the shipped captures in `docs/screenshots/` and may predate the current commit; no play-through of Mädchen training or graduation; `BeastBreeding3D`'s remaining mount path was not traced (it is still imported at `App.tsx:304` and mounted at 4721); the third-party policy of any storefront was not consulted; the lead's content sign-off is not assumed.

Only file written is this report. No app/tests/git changes. Read-only review.
