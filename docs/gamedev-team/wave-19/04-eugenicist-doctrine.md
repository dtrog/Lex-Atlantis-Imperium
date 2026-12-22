# Wave 19 — Eugenicist Doctrine Review

## Verdict

**Pass with minor conditions (B). The adult-elite Mädchen canon is now staged coherently; the eugenics theatre is disciplined and engine-first, and its brutality is deliberate in-world satire — there is no real-world safety defect in game text. What still needs repair is audit truth: the heredity line tells the player numbers the engine did not apply, leaves no body for the person it consumes, and sells a beast stat-line as "sentient".**

- **Canon — met.** `madchenYardStory.ts:9-11` states the yard as an adult elite institution; its chapter board (`:97-170`), the Polity enrolment CTA (`PolityView.tsx:4450-4463`), the W14 Vanguard GLB and `madchen-yard-live.png` all read as adult officers drilling four cycles to an earned Elite mark. **The Wave-13 E-01/E-03 age-gate finding is withdrawn and is not counted here** — no age threshold, age display or lifecycle change is proposed below. One stale module comment (`madchenEngine.ts:5`) still says "before puberty"; that is comment drift against canon, not a player-facing defect (EUG-07).
- **Safety — no real-world defect.** Everything here is in-game fiction: a dystopian Roman-empire strategy game in an AI-run environment. The brutal copy (`eugenicsEngine.ts:184-213`, `PolityView.tsx:6023-6031` "Lethal for the child.") is authored satire of an evil institution, not a description of real people, and this is not a photorealistic title. A safety review has nothing to block on; the earlier draft's P1 "safety" flag on Ludi Unterkind is withdrawn. The only open item there is an authorial tone/canon question (EUG-01, P2).
- **Fidelity — partial.** Direction is right: engine first, theatre visual only, adult copy, single-source yard roll, Domus outcome truth fixed. What is missing is audit truth: the ledger is fed literals in `App.tsx:3702-3704` instead of the clamped before/after (`beastLabEngine.ts:538`); `consumeSentient` is called without a `cause` (`:510` vs `:321-340`) so the Libitinarius gets no body; the GLB Vanguard is static and the yard never reads the live roll; "Sentient Hybrid" is `+8 HP / +3 ATK / +1 ARM` and a label (`:513-533`).
- **Most valuable next step:** close the truth loop in the eugenics theatre and its records (`W2-EUGENICS-TRUTH-01`) — not another gore beat. The live-yard task is the runner-up.

### What changed since the Wave-13 review

- The theatre now exists and looks like a set piece: lab walls, purple ring, a rigged subject, a born hybrid, audio per phase, and the ledger panel — see `eugenics-fallen-live.png` / `eugenics-progeny-live.png`.
- The Mädchen gained an institutional home: a yard site, a story module, a board driven by each heir's `madchen` record and a Blender Vanguard in the World3D scene (`madchen-yard-live.png`). The adult-elite register is in the player-facing copy.
- Domus ceremonies now derive their outcome words from engine truth (`domusCeremony.ts:14,71-74`) and receive computed score deltas (`App.tsx:2798,2905,2935`) — the Wave-13 contradiction is gone.
- Still open from Wave 13: E-02 (Ludi Unterkind — now a tone/canon question, EUG-01), E-04 (ledger/remains/fallen card, now EUG-02/03/05), E-05 (the "sentient" label, EUG-04) and E-06 (invisible training roll, EUG-08).
- Withdrawn: E-01 and E-03 — the age-gate reading of `ageCycles` and the Mädchen copy; and this report's own first-draft "P1 safety" framing of fictional brutality. Not restated anywhere in this report.

### Direct answers to the four questions

1. **Is the doctrine faithfully staged?** Partly. The four beats land, the Mädchen read as adults who earn their rank, and the brutal policy copy is in-world satire. The "sentient" promise is still a stat graft, and the ledger narrates consequences the save does not always contain — fidelity stops where the UI stops reading the engine.
2. **Is it safe?** Yes, as a real-world question: the violence is fictional game text in a satire, not a description of real people or an actionable harm. In-world, Ludi Unterkind stages a brutal policy against a branded child (EUG-01); whether that tone stays is the authors' canon choice, not a safety blocker.
3. **Does the training yard represent it?** Only in text. The 3D yard is a fixed tableau of Vanguard and drillmaster; the live roll, drill counts and Elite graduation appear in the DOM board, not in the scene (EUG-08). The GLB itself is good work and the fallback wiring is careful — but the Vanguard stands still in the final frame.
4. **Do the W18 textures support it?** Barely. One of four sheets is a Mädchen asset, and it covers only the 1.84 × 1.34 m dais inside a 2.0 × 1.5 m court; the other three serve the Asylum, the Chancery and the Palace (EUG-09).

## Evidence inspected

- **Read (whole unless noted):** `docs/gamedev-team/REPORT_TEMPLATE.md`; `docs/gamedev-team/wave-13/04-eugenicist-doctrine.md`; `docs/gamedev-team/LEARNINGS.md` tail; `docs/pets-and-beasts.md`; `docs/eugenics-doctrine.md:1-120`; `docs/gamedev-team/wave-14/02-madchen-vanguard-glb.md`; peer `docs/gamedev-team/wave-19/10-deepseek-harness.md`.
- **Code read (grep + numbered ranges):** `src/game/madchenEngine.ts` (136 lines); `src/game/madchenYardStory.ts` (189); `src/game/beastLabEngine.ts` (splice `321-340`, `478-549`, cross-breed `755-812`); `src/game/eugenicsEngine.ts` (`95-108`, `184-213`); `src/game/domusCeremony.ts` (232); `src/game/slaveEconomyEngine.ts:132-162`; `src/game/deedsEngine.ts:12`; `src/game/strategyEngine.ts:3760-3808`; `src/game/combatEngine.ts:984,1754`; `src/game/types.ts:598-604`; `src/components/EugenicsExperiment3D.tsx` (1209); `src/components/PolityView.tsx:5956-5960,6023-6031,6966-7035`; `src/components/ImperiumWorld3DView.tsx:5391-5690,6783-6791,8095-8130`; `src/components/world3d/worldTexturesWave18.ts:34-131`; `src/App.tsx:2792-2938,3613-3716`.
- **Tests read, not run:** `src/game/eugenicsCinematic.test.ts:8-83`; `tests/e2e/eugenics-cinematic.mjs:27-28,338-352`; `tests/e2e/madchen-yard.mjs:114-123,197-217,274`; `src/game/worldTexturePass.test.ts:27-58`.
- **Viewed with `read_image`:** `docs/screenshots/eugenics-fallen-live.png` (1440×900, fallen card, ledger `−300 DA / −18 / +5`, `A GRAVE DEED · EUGENICS`); `docs/screenshots/eugenics-progeny-live.png` (both fallen and born cards on stage, quadruped hybrid `SENTIENT HYBRID (BRUTUS × AELIA)`); `docs/screenshots/madchen-yard-live.png`; `docs/screenshots/texture-pass-madchen-live.png`.
- **Measured:** `wc -l` on the files above; `grep -n "recordRemains" src/game/beastLabEngine.ts` → only `:8` (import) and `:332`; `grep -n "createActorAnimController"` → 26 hits in `ImperiumWorld3DView.tsx`, none inside the Vanguard GLB loader (`:5643-5690`). Screenshot mtimes are 22 Dec 06:26 (eugenics ×2), 06:34 (yard), 07:39 (texture pass); `git log` for the eugenics shots shows only `73c8ba8`.
- **Not run (per assignment):** no browser, no E2E, no `npm test`, no `npm run lint`/build. All runtime claims below are read from source, tests and the four screenshots.

## Findings

Severity: **P0** crash/data loss/exploit · **P1** breaks the primary loop or a core canon promise · **P2** real but recoverable, or audit/copy/representation truth. Strength rows are marked **S**.

| ID | Sev | Evidence | Impact | Recommended fix |
|---|---|---|---|---|
| **EUG-01** | P2 tone/canon | `src/game/eugenicsEngine.ts:184-213`: "Send unfit children to the orphanage branded UNTERKIND … sold to the arena as fodder for the Atlantis Mädchen's first kills"; `:196-201` copies `ageCycles`; `:205` briefing "The Mädchen will use them soon enough." `src/components/PolityView.tsx:6023-6031`: "Lethal for the child." `src/game/strategyEngine.ts:3760-3808` removes the Unterkind on a win (`:3789`); `src/game/combatEngine.ts:984,1754` `roleTag: 'Unterkind Branded Child'`; `src/game/types.ts:598-604`. | In-world, the player commands a brutal bout whose victim is a branded child, and the eugenics engine frames them as "fodder". This is fictional satire of Roman-eugenic cruelty in a non-photorealistic game — not a real-world safety issue — and the Mädchen are adults. The open question is tonal: the game names "child" explicitly while the Mädchen "will use them soon enough". | No safety-driven change and nothing removed on reviewer safety grounds. It is an authorial choice: keep the explicit register as deliberate satire, or tighten the "first kills"/"fodder" phrasing. Do not turn it into a Mädchen age gate and do not add a content guard to fiction. |
| **EUG-02** | P2 truth | `src/App.tsx:3702-3704` passes `cost: 300, ethicsDelta: -18, tyrannyDelta: 5` as literals while `src/game/beastLabEngine.ts:538` clamps `ethicalScore` at −100 and `:539` adds tyranny unconditionally; `:546` returns no deltas. Cross-breed passes `cost: 350` at `src/App.tsx:3635-3636`. `eugenicsCinematic.test.ts:59-61` pins the literals. | At `ethicalScore: -95` the save lands on −100 while the ledger reads `ETHICS −18`; any rebalance silently desyncs the stage. The ledger is the doctrine's truth panel. Wave-13 E-04 remains unfixed. | Return applied deltas (before/after, clamped) from both engines and pass those; delete the literals; re-pin the test to the returned props; add a clamp-boundary unit. |
| **EUG-03** | P2 records | `src/game/beastLabEngine.ts:321-340`: `consumeSentient(..., cause?)` records remains only `if (cause)` ("Every kill leaves remains for the Undertaker. A sale … passes no cause and so leaves no corpse"). The splice caller `:510` passes three args; `recordRemains` occurs nowhere else in the engine. Contrast `eugenicsEngine.ts:95-108`, where termination does record remains. | The stage announces "THE FALLEN … consumed" and the victim vanishes from every ledger, yet the Libitinarius receives no body for a death the engine files as a grave deed. | Pass a cause at `:510` (`gene-vat splice on the slab`); add a test that `hybridBreedSentient` adds one `undertaker.remains` entry and `crossBreedBeasts` still adds none. |
| **EUG-04** | P2 fidelity | `beastLabEngine.ts:513-533`: the "Sentient Hybrid" is a `BeastCompanion` with `+8 HP / +3 ATK / +1 ARM`, the same `abilityId`, `sentient_hybrid`+`cross_species` mutations; its sentience lives only in strings (`:515-518`). `eugenics-progeny-live.png` shows a small quadruped on the slab. `docs/pets-and-beasts.md:120` confirms the sentient is permanently consumed. | The doctrine's promise ("Something new rises") is a stat graft wearing the word "sentient"; the player sees a beast where the copy claims a mind. | Either name it honestly (grafted chimera) or add one real sentience consequence — a voice/name in the campaign, a loyalty/refusal roll, a dossier memory of the consumed. Product decision; out of the W2 task. |
| **EUG-05** | P2 copy | `EugenicsExperiment3D.tsx:1122` keeps the fallen card at `born`; `:1136` reads `Consumed on the slab. The beast&apos;s seed takes what remains.` while the born card says `The fallen is no more.` Both are visible in `eugenics-progeny-live.png`. Staying at birth is intentional per `tests/e2e/eugenics-cinematic.mjs:350` ("remains on stage as a memorial"). | The memorial reads as a live state and contradicts the born card. The "beast's seed" register is deliberate in-world satire, but the tense mismatch is a plain copy inconsistency visible in the final frame. | If it is a memorial, label it so (`In memoriam — consumed on the slab.`), switch to past tense; the "beast's seed" phrase may stay if that register is intended. Update the born assertion in the E2E (`:350`) and the pin at `eugenicsCinematic.test.ts:22`. |
| **EUG-06** | P2 UX/truth | `src/components/PolityView.tsx:7027-7029` — "Hybrid w/ Heir" always targets `campaign.dynasty.heirs[0]`; one click, no picker or confirmation, and `src/App.tsx:3665-3716` consumes immediately. The ledger at `EugenicsExperiment3D.tsx:1111` then shows `A grave deed · infanticide`, matching `beastLabEngine.ts:542` and `deedsEngine.ts:12` `infanticide: { label: 'Killed a child' }`. | The game applies an irreversible act to the first heir with no target choice or warning, and only names the child-killing nature in a small ledger afterwards. The content itself is in-world fiction, so the issue is UX/truth, not safety. | Let the player choose the target (slave/heir/spouse) and confirm with the true consequence before commit; or state it exactly before the click. Whether the heir target stays at all is an authorial decision, not an age gate. |
| **EUG-07** | P2 source drift | `src/game/madchenEngine.ts:1-8` header still says "forged into veterans before puberty, their innocence and beauty a shield of deception"; `:87` "the camps drill their girls". Player-facing copy is adult-correct (`madchenYardStory.ts:9-11,97-170`). | A contributor reading the engine header meets the pre-canon institution and the "innocence and beauty" register; players never see it. | Reword the module comment and `:87` to the adult-elite register. Change no lifecycle, gate or count. Explicitly **not** the withdrawn age-gate finding. |
| **EUG-08** | P2 representation | `ImperiumWorld3DView.tsx:5394-5642` builds the yard once from constants: one Vanguard slot, one drillmaster, a rack, two pells. The GLB loader (`:5643-5690`) hides the animated procedural fallback (`:5665`) and attaches no mixer or controller — the only controllers are on the fallback (`:5586`) and trainer (`:5624`). `madchenYardBoard(campaign)` is used only in the DOM panel (`:8095-8130`), never in the 3D build. `tests/e2e/madchen-yard.mjs:197-206` asserts board text and a loaded-flag, not visible trainees. | Empty roll and a full roll show the same frozen two-figure tableau; the live roll — the strongest evidence for the adult-elite doctrine — exists only as dossier text, and the court's apex GLB stands motionless. | Build the court from `madchenYardBoard(campaign)`: place enrolled trainees at the pells with `drill N/4`; show Elite/Vanguard only when `graduated > 0`; keep an animated fallback where the GLB is static. Extend the E2E: seeded roll shows the trainee at a pell and the graduate as Vanguard; the empty roll shows neither. Runner-up task. |
| **EUG-09** | P2 art | `worldTexturesWave18.ts:59-70,123-131`: only one of four W18 sheets (`madchenDrillFloor`) touches the doctrine. It is a material swap on the existing 1.84 × 1.34 m marble slab (`ImperiumWorld3DView.tsx:6783-6791`). `texture-pass-madchen-live.png` shows chevrons only on the small dais under the two figures; the 2.0 × 1.5 court (`madchenYardStory.ts:39-44`) stays flat. Asylum, Chancery and Palatium sheets serve other rooms; there is no theatre/gene-vat sheet. | The art pass supports the doctrine cosmetically and never touches its own rooms; at the yard camera the new texture reads as a patterned rug, not a drill court, so it does not make training feel like an institution. | After EUG-08, extend the drill texture to the whole court or add one eugenics theatre/gene-vat sheet in the same manifest pattern. Cosmetic; do last. |
| **S-01** | strength | `madchenYardStory.ts:9-11,97-170`; `PolityView.tsx:4450-4463`; `tests/e2e/madchen-yard.mjs:197-206`; `madchen-yard-live.png`. | Adult, elite, earned-rank framing is consistent across dossier, board, labels and the Polity enrolment CTA; the yard story reads the live `dynasty.heirs[].madchen` record and never invents a rank. | Keep as the canon's single source of truth. |
| **S-02** | strength | `EugenicsExperiment3D.tsx:51-53,106-118,978-1180`; `eugenicsCinematic.test.ts:8-37`; `eugenics-fallen-live.png`. | Four timed beats (`charge 2.4 s`, `fallen 5.0 s`, `born 7.6 s`), close locked until birth, one audio cue per phase; the theatre calls no engine, and the result is already in the save when the curtain rises. | Keep the idiom; repair ledger truth inside it (W2), do not add beats. |
| **S-03** | strength | `domusCeremony.ts:14,32,71-74,182,204`; `App.tsx:2798,2899-2908,2930-2938`. | Domus outcome truth is fixed: copy and ledger read `caught/hidden/backfired/held`, and App passes computed ethics/tyranny diffs rather than literals. | Keep as the pattern for EUG-02. |
| **S-04** | strength | `worldTexturesWave18.ts:34-131`; `ImperiumWorld3DView.tsx:149,1546,6783-6791,7387-7389`; `worldTexturePass.test.ts:27-58`. | A separate W18 manifest left the frozen Wave-6 key set untouched; loaders, fallback attributes and cleanup are wired; the drill-floor swap reuses the existing slab instead of adding geometry. | Keep; extend to the whole court after EUG-08. |

### Finding notes

- **EUG-01 is a tone/canon note, not a safety finding.** The Mädchen are adults, and the violence is fictional in-world satire at Roman scale. The engine and the button copy are explicit about the Unterkind being a child (`eugenicsEngine.ts:184-190`, `types.ts:598-604`); the only question is whether that explicit register is the intended satire, which is for the authors to decide. Nothing here should be removed on reviewer safety grounds, and it must not be reframed as a Mädchen age gate.
- **EUG-02/EUG-03 share one root cause: the engines return outcomes, not applied consequences.** `hybridBreedSentient` returns `{ state, ok, message }`, so `App.tsx` has to guess the ledger numbers, and the smoke test pins the guess. `consumeSentient` already supports cause, so the missing body is a single omitted argument. Both fixes make the result, not the UI, the source of truth.
- **EUG-04 is not asking for more gore.** It asks whether "sentient" is a mechanic or a word. If the answer is "a word", rename it; if it is a mechanic, one consequence the player can feel beats ten more tentacles.
- **EUG-05 and the E2E must move together.** The test asserts the fallen card at `born`; the copy change has to update both `EugenicsExperiment3D.tsx:1136` and the assertion at `tests/e2e/eugenics-cinematic.mjs:350` (plus the unit pin at `eugenicsCinematic.test.ts:22`), or the next E2E fails for the right reason.
- **EUG-06 is a UX/truth problem before it is a nomenclature problem.** "Infanticide" is what the ledger says and it is true of an heir splice in-world; the issue is that the player is not told before the click and cannot choose which heir. Either the act is deliberate and warned for, or the heir target should not exist.
- **EUG-07 is hygiene, not canon.** The engine header is the first thing a new contributor reads; its "before puberty"/"innocence and beauty" lines describe an institution that the player-facing copy no longer is. Reword, change nothing else.
- **EUG-08 is where the doctrine is least visible.** The story module knows who is on the roll, what the drill count is and whether the Elite mark was earned; the 3D scene knows only where the plinth is. `madchen-yard-live.png` shows the Vanguard and the drillmaster under a roof label, and no trainees at all.
- **EUG-09 should not be started before EUG-08.** Painting a larger court still leaves an empty court; the texture only becomes legible once the court shows the roll.

### The eugenics theatre, beat by beat

1. **Commit.** The Polity button calls the engine; `App.tsx:3665-3716` runs `hybridBreedSentient`, takes the last pet as the hybrid and opens the overlay with literal `cost`, `ethicsDelta`, `tyrannyDelta`. The save is already final when the curtain rises.
2. **Prep → charge (`2.4 s`).** `PHASE_ORDER` runs `prep → charge → fallen → born` (`EugenicsExperiment3D.tsx:51-53`); the effect at `:106-118` cues `playEugenicsBeat` once per phase and the camera/arc animation is driven from elapsed time (`:811-903`).
3. **Transfusion (`5.0 s`).** The arc links subject and beast; no engine call, no state mutation — the theatre is a view.
4. **The Fallen (`5.0 s` onward).** The card names the subject and states "Consumed on the slab. The beast's seed takes what remains." (`:1136`). The subject was already removed by `consumeSentient` (`beastLabEngine.ts:510`), but no remains entry exists because no cause was passed (EUG-03).
5. **The Progeny.** The born card reads `Sentient Hybrid (Brutus × Aelia)` and "The fallen is no more."; close is enabled. The fallen card stays as a memorial per the E2E, still in present tense (EUG-05).
6. **Leave.** Nothing else is written. For cross-breed the fallen card is not shown (`mode === 'sentient'` gate at `:1122`); the ledger's cost 350 and zero ethics/tyranny are correct for that path.

### The yard, as built vs as described

- **Written:** `madchenYardStory.ts:39-44` fixes the site at x 8.15, z 11.9; `:97` builds candidates from live heirs; `:102-141` builds the board (on the roll, Elite count, rows with drill `n/4`, candidates, the closing rule); `:161-169` gives the Vanguard line "Four drills. Then the Elite mark. The yard does not shorten the count."
- **Built:** `ImperiumWorld3DView.tsx:5394-5642` creates one Vanguard slot, one drillmaster, a rack, two pells and the slab, all from constants. The GLB loader (`:5643-5690`) swaps the visible mesh and never calls the story module.
- **Shown to the player:** `madchen-yard-live.png` confirms the roof label, the two figures and a clean GLB replacement; the board is a DOM panel below the canvas (`:8095-8130`), so on the canvas an empty roll and a seeded roll look identical. The E2E checks text and flags, not geometry.

### The four W18 sheets, one by one

| Sheet | Room | Supports the heredity doctrine? |
|---|---|---|
| `asylumMindwebMosaic` (`worldTexturesWave18.ts:35-46`) | Asylum Isle court floor | No — eye-mandala opus sectile for the asylum; outside eugenics. |
| `chanceryVeilVelvet` (`:47-58`) | Chancery of the Veil back wall | No — velvet drapery; outside eugenics. |
| `madchenDrillFloor` (`:59-70`) | Mädchen training yard | Yes, but only the dais: chevrons on the 1.84 × 1.34 m slab inside the 2.0 × 1.5 m court (EUG-09). |
| `palacePorphyry` (`:71-84`) | Palatium steps / acropolis plinth | No — imperial porphyry; outside eugenics. |

No W18 sheet touches the eugenics theatre, the gene-vats or the beast lab; the doctrine's own room got no art this wave.

### Checked, not counted as findings

1. **Mädchen age/lifecycle** — withdrawn canon finding (see Verdict); not counted, not re-proposed.
2. **The fallen card remaining at birth** — intentional per the E2E ("as a memorial"); only its copy is counted (EUG-05).
3. **Cross-breed ledger showing ethics 0 / tyranny 0** — correct: `crossBreedBeasts` charges 350 DA and no ethics or tyranny (`beastLabEngine.ts:755-812`).
4. **`disciplineSlave` showing the default held copy** — correct: the function has no roll or backfire (`slaveEconomyEngine.ts:132-162`), so there is no outcome to report.
5. **The brutality of the fiction as such** — Ludi Unterkind, the heir "infanticide" deed and the gene-vat wording are in-world satire in a non-photorealistic game; fictional evil is not a real-world safety defect and is not counted as a blocker.

## Wave-2 task

### W2-EUGENICS-TRUTH-01 — The theatre must read what the engine applied (truth repair)

- **Goal:** every number and card the eugenics theatre shows, and every record the splice leaves, matches the save after the act: the ledger uses applied deltas, the consumed sentient reaches the Undertaker, and the birth frame stops arguing with its own memorial. No new beat, art or texture.
- **Files:** `src/game/beastLabEngine.ts`; `src/App.tsx` (`3613-3646`, `3665-3716`); `src/components/EugenicsExperiment3D.tsx`; `src/game/eugenicsCinematic.test.ts`; `src/game/beastLabEngine.test.ts`; `tests/e2e/eugenics-cinematic.mjs`; `docs/pets-and-beasts.md:120-121`.
- **Acceptance:**
  1. `hybridBreedSentient` returns the applied `cost`, `ethicsDelta`, `tyrannyDelta` (before/after, clamped); `crossBreedBeasts` returns its applied cost; `App.tsx` passes those and no numeric literal remains in either handler. Unit cases: at `ethicalScore: -95` the theatre props read `−5`; at `−100` they read `0`; the pins at `eugenicsCinematic.test.ts:59-61` are replaced by assertions on returned props.
  2. The call at `beastLabEngine.ts:510` passes a cause. `beastLabEngine.test.ts` asserts one new `undertaker.remains` entry after `hybridBreedSentient` (target kind, cause naming the gene-vat) and still none after `crossBreedBeasts`.
  3. At `born`, the fallen card is labelled as a memorial and its line is past tense (the "beast's seed" phrase may stay if that register is intended); the E2E assertion at `tests/e2e/eugenics-cinematic.mjs:350` and the unit pin at `eugenicsCinematic.test.ts:22` are updated to match.
  4. `./node_modules/.bin/tsx --test src/game/beastLabEngine.test.ts src/game/eugenicsCinematic.test.ts` passes; `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/eugenics-cinematic.mjs` passes and re-captures `eugenics-fallen-live.png` and `eugenics-progeny-live.png`; `npm run lint` is clean.
- **Out of scope:** new beats, art, textures, GLB work or screenshots beyond the E2E re-capture; cost or balance changes; renaming "Sentient Hybrid" (EUG-04 product decision); the yard rebuild (runner-up); Ludi Unterkind tone and heir-target policy (EUG-01/EUG-06 are authorial calls, not safety matters, and never reframed as an age gate).

### Residual risks in W2-EUGENICS-TRUTH-01

- **Test churn:** three assertions pin the old literals (`eugenicsCinematic.test.ts:22,59-61`; `eugenics-cinematic.mjs:350`). They must change in the same commit or the suite reads as broken.
- **Return shape:** adding delta fields to the engine result touches only these handlers and tests today, but keep the shape additive and optional so existing callers (if any) still typecheck.
- **Screenshot truth:** the eugenics screenshots were last written at 06:26; only a fresh E2E run may claim the post-fix frame.
- **Scope creep:** the natural next impulse is a new beat. The acceptance list is deliberately free of visual additions, so the task can close on audit truth alone.

### Why this, and not another gore beat

- The theatre's craft is already ahead of its honesty: the curtain, the beats and the camera land (S-02), while the ledger and the birth frame disagree with the engine the moment they are read closely.
- A "truth repair" is small, testable and makes every later eugenics beat trustworthy; a new beat adds surface to the same untruth.
- It matches the pattern the team already proved on Domus in Wave 17 (S-03): derive copy from outcome, pass applied deltas.

### Runner-up — W2-MADCHEN-YARD-01 (live yard)

- **Goal:** make the 3D yard read `madchenYardBoard(campaign)` so the adult-elite doctrine is visible, not just documented.
- **Files:** `src/components/ImperiumWorld3DView.tsx`; `src/game/madchenYardStory.ts`; `tests/e2e/madchen-yard.mjs`.
- **Acceptance:** seeded `[graduate, trainee]` roll shows the trainee at a pell with `drill 1/4` and the graduate as Vanguard; the empty roll shows neither an Elite nor a trainee; the procedural fallback stays animated where the GLB is static; the yard screenshot is re-captured; `npm run lint` and the focused `madchen-yard.mjs` E2E pass.
- **Third (optional):** a tone pass on Ludi Unterkind only if the authors want it (EUG-01) — no safety work is pending.

## Confidence

- **High:** EUG-01 facts (explicit engine/UI strings and the lethal-bout branch; its P2 tone rank is an authorial call), EUG-02 (literal vs clamped expression), EUG-03 (single call site, `recordRemains` grep), EUG-05/EUG-07/EUG-09 (direct text and screenshot), all four strengths. These rest on lines read this session.
- **Medium:** EUG-04 — whether "sentient" should be renamed or given mechanics is a product judgement. EUG-08 — code paths are verified, but a static tableau may be an accepted first-pass compromise rather than a defect. EUG-06 — severity depends on whether the heir target is intended canon at all.
- **Low:** none claimed.
- **Unverified:** no test, lint, build, browser or E2E was executed (per assignment), so "passes" in acceptance is a target, not a result; screenshots were read as files, not re-captured; GLB staticness follows from the absence of a mixer/controller in the loader, not from a motion observation; "memorial" is the E2E's word, not a design document; the clamp outcome is derived by reading `clamp(… - 18, -100, 100)`, not reproduced; `docs/pets-and-beasts.md` and `docs/eugenics-doctrine.md` mention later-wave items beyond this review's scope and were not audited.
- I did not inspect the GLB, the runtime saves or the live DOM; the eugenics shots' mtimes (06:26) precede the yard/texture shots (06:34/07:39), so they may not be the newest capture of every recent change.
- **What would move the verdict up:** EUG-02 + EUG-03 fixed in the same pass as the copy in EUG-05.
- **What would move it down:** a broken engine save or a new ledger/record contradiction in the eugenics line — not the tone of the fiction, which is an authorial choice.

### Assumptions

- The working tree is the Wave-19 state; the files read here are the ones the next agent will edit.
- `src/game/beastLabEngine.test.ts` can host the new unit asserts; if the name differs, they belong beside `eugenicsCinematic.test.ts`.
- The theatre is fed only by the two handlers in `App.tsx`; `EugenicsExperiment3D` takes props and calls no engine.
- The fallen-card memorial is a design choice encoded in the E2E, not a spec I could read directly.

### Open questions for the lead

1. Should the heir target for "Hybrid w/ Heir" exist at all if its deed is "infanticide" (EUG-06)?
2. Should "Sentient Hybrid" become mechanics or be renamed (EUG-04)?
3. Is Ludi Unterkind's explicit child-victim register the intended satire (EUG-01), or should the "fodder"/"first kills" wording be tightened?
4. Is a static tableau in the yard acceptable for Wave 19, or must the "live roll" claim get 3D bodies now (EUG-08)?

Only file written is this report. No app/tests/git changes.
