# Wave 13 — Player Psychology & Personas Review

> **Question:** do criminal, sadistic and Machiavellian players feel agency and consequence in the new 3D rites — and
> where does feedback feel mute, forced or hollow?
> **Lenses:** the Sadist ("I want to see it land"), the Machiavellian ("I want the odds and the receipt"), the
> Criminal/transgressor ("I want the taboo to cost something"), with the Eugenicist as the adjacent persona the new
> theatre was built for.

## Verdict

**Fail on consequence honesty; pass on atmosphere.** The 3D rites have a real ritual voice — title cards, act beats, a
ledger — but in the two rites aimed straight at these personas the chamber reports an outcome the engine did not
produce: an adultery that was discovered still ends `No one saw.` (`src/game/domusCeremony.ts:120`), and a backfired
discipline still ends with the spouse kneeling and "the lesson … entered in the ledger of the house"
(`src/game/domusCeremony.ts:139`). A Machiavellian cannot learn from the chamber, and a sadist is promised
"Every ear is listening" (`src/game/domusCeremony.ts:135`) in an empty room. The repair is narrow and lives mostly in
the pure copy layer, not in new rendering.

**Grade:** Atmosphere B+ · Consequence honesty D · Agency C− · Pull to repeat D.

**What is strong (keep):**

- The rites as *form*: four distinct kind-specific palettes, three titled acts, a two-card dossier/ledger layout, and a
  footer that signs the house (`src/components/DomusCeremony3D.tsx:409-495`). The investiture and dose cards read as
  authored, not generated.
- The copy voice at its best is genuinely chilling: `The household learns a new silence.` (`domusCeremony.ts:101`),
  `The rod answers. The room does not.` (`:138`), `A promise is undone without a sound.` (`:119`).
- `src/components/WorldRitesPanel.tsx` is the honesty gold standard in the same build: measured applied deltas, clamped
  notes, an authored-detail tag, and a two-step confirm that shows what the engine will actually apply. Copy that
  contract into the chamber.
- The engines already produce real, legible stakes: a hidden bastard heir, a brand, a grievance swing, and a 35 %
  chance the spouse poisons the sovereign. The theatre is sitting on good material; it is just not being told.

### Needs by persona

| Persona | Needs from a rite | What the chamber gives today |
| :--- | :--- | :--- |
| Sadist | a reaction; a witness; the victim feels it | stock female rig, empty silent hall, the same kneeling tableau every time |
| Machiavellian | odds before the act; a receipt after it | a die number with no threshold, `ETHICS 0  TYRANNY 0`, outcome-blind III |
| Criminal / transgressor | a taboo that is chosen, priced and escalated | one click in a 2D list; no choice inside; 6.6 s unskippable; truth in a banner |
| Eugenicist (adjacent) | a new being that changes the world; an honest price | best cards in the build; literal −18 at the ethics floor; the victim's card persists |

## Evidence inspected

### Source read

- `src/game/domusCeremony.ts` (164 lines, read in full): scene interface `:13-28` (no `outcome` field), ledger builder
  `:55-65` (only `cost`, `ethicsDelta`, `tyrannyDelta`, `roll`), dose copy `:86-104`, adultery copy `:107-121`,
  discipline copy `:123-141`.
- `src/components/DomusCeremony3D.tsx` (514 lines, read in full): clock `AT` / `DONE_AT` `:22-23`, "Visual only — the
  engine already wrote the state" `:56-61`, `const copy = domusCeremonyCopy(props)` `:64` (the component renders copy
  rows, it does not judge outcomes), Escape gated on `done` `:93`, cast rigs `:263-264`, `:293-294`, `:309-310`, close
  disabled `:441-444`, test ids `:409-490`; no `audioEngine` import anywhere.
- `src/game/spouseDynamics.ts:276-310` (`disciplineSpouse`): `backfireChance = s.grievance >= 70 ? 0.5 : 0.2` `:282`,
  `backfires = roll < backfireChance` `:285`, grievance `+18` vs `−30`, third backfire brands `Spouse-Beater`
  `:308-310`. `:352-422` (`attemptAdultery`): `caught = roll < 0.5` `:370`, hidden bastard heir `:372`, grievance +40
  and brand `:414`, 35 % `murderedBySpouse` `:419`, message `'Your adultery has been discovered.'` `:421`.
- `src/game/slaveEconomyEngine.ts:132-160`: `disciplineSlave` `work_harder` / `eat_less` returns the same slave when
  `workRate >= 100` (`:144`) or `rations === 'reduced'` (`:148`); no ethics, tyranny, roll or backfire in this engine.
- `src/game/deedsEngine.ts:37-80`: `recordDeed` appends the deed and recomputes notoriety; it does not touch
  `ethicalScore`. `adultery` (ethics −12), `spouse_beater` (−20), `eugenics` (−30) are brands only.
- `src/game/beastLabEngine.ts:482-560`: `hybridBreedSentient` cost 300 `:493`, `clamp(nextState.ethicalScore - 18, -100,
  100)` `:538`, tyranny +5 `:539`. `:755-770`: `crossBreedBeasts` cost 350.
- `src/game/domusPets.ts` (96 lines): `servePetAlcohol` / `dosePet` change loyalty, attack, a `lastPetDose` ledger
  string; no ethics, tyranny, brand or ceremony for pets.

### Wiring read

- `src/App.tsx:2796-2813` (`onDisciplineSpouse`): announces `kind: 'discipline'` with `roll: res.roll` but not the
  backfire flag. `:2825-2847` (`onAdultery`): announces with `roll` but not caught or murdered.
- `src/App.tsx:2983-2999` (`onDisciplineSlave`): announces `work_harder` / `eat_less` with no roll, ethics or tyranny.
  `:2694` office investiture passes the computed fee and stat deltas. `:498-499` set/listen to the announcer; `:4726`
  overlay mount; `:801-808` switches `screen` to `gameover` when `endingReached` is set.
- `src/App.tsx:3605-3607`: eugenics passes authored `cost: 300, ethicsDelta: -18, tyrannyDelta: 5`; `:3538-3539`:
  beast cross-breed passes `cost: 350, ethicsDelta: 0, tyrannyDelta: 0`.
- `src/game/familyLifeEngine.ts:587-680` (`brawlHouseholdMember`): deterministic strike messages and real ethics deltas
  (−10 spouse, −8 heir, −5 slave) — so the brawl ledger is honest; the III line still says the target "kneels".
- `src/components/HouseholdHubPanel.tsx:124-190`: dose and brawl call `announceDomusCeremony`, pets do not; no audio
  calls in the file. `:406-412`: `Strike Spouse`, `Strike Heir`, `Beat Slave`.
- `src/components/PolityView.tsx:1439-1450`: the engine `res.message` outcome notice renders as a dismissible banner at
  the top of the long Polity page. `:4774-4785`: Work Harder / Eat Less are disabled at their engine no-op thresholds.

### Tests read (not run)

- `src/game/domusCeremony.test.ts` (146 lines): five copy/announcer tests; none passes an outcome to the copy.
- `src/game/domusCeremonyWiring.test.ts` and `src/game/spouseDynamics.test.ts` exist.
- `tests/e2e/domus-ceremonies.mjs:160` asserts `closeDisabled === true`; `:402-403` asserts the adultery III line and
  the `/LUCK CHECK \d+ \/ 100/` row; `:474` asserts the spouse-discipline luck row.

### Screenshots viewed with `read_image` (what is visible)

- `docs/screenshots/domus-adultery-live.png`: `DOMUS CORVUS · THE CURTAINED ROOM / THE UNLAWFUL BED`, `THE VOW /
  Broken in the dark`, `THE WITNESS / No one — yet`, ledger `ETHICS 0  TYRANNY 0  LUCK CHECK 99 / 100`, phase
  `III · THE SIN — Aelia the Bound slips out before the lamps are lit. No one saw.`, two small mannequin rigs before a
  red bed in a black hall, button `THE RITE IS IN PROGRESS…`.
- `docs/screenshots/domus-discipline-live.png`: `HOUSEHOLD DISCIPLINE`, `THE ROD / The Rod`, `THE HOUSE / Every ear is
  listening`, subtitle `Livia Corvus · the spouse`, ledger `ETHICS 0  TYRANNY 0  LUCK CHECK 46 / 100`, phase
  `III · THE LESSON — Livia Corvus kneels. The lesson is entered in the ledger of the house.`, target kneeling on a
  red bench, empty room.
- `docs/screenshots/domus-dose-live.png`: `THE TINCTURE / The Dosed Cup`, `THE CUP / Soma`, `THE TARGET / Aelia the
  Bound`, ledger `ETHICS −3  TYRANNY 0`, phase `III · THE DOSE — Aelia the Bound drinks. The household learns a new
  silence.`, three figures around a marble table.
- `docs/screenshots/domus-office-live.png`: `THE INVESTITURE`, `THE OFFICE / Legifer`, ledger `APPLICATION FEE −110 DA
  · ETHICS 0 · TYRANNY 0`, phase `III · THE OFFICE — Valerius Corvus rises as Legifer. The toga settles on different
  shoulders.` A clean, honest first-use rite.
- `docs/screenshots/eugenics-fallen-live.png`: `OFFICINA GENERIS · OPERATING THEATRE`, subject `AELIA THE BOUND / a
  slave of the house`, sire `BRUTUS (MOLOSSIAN WAR HOUND)`, ledger `COST −300 DA · ETHICS −18 · TYRANNY +5`, tag
  `A GRAVE DEED · EUGENICS`, left `THE FALLEN / AELIA THE BOUND / Consumed on the slab. The beast's seed takes what
  remains.`, phase line `Aelia the Bound is consumed — the body feeds the splice.`
- `docs/screenshots/eugenics-progeny-live.png`: chip `BORN · THE PROGENY`, button `LEAVE THE THEATRE`, right card
  `THE PROGENY / SENTIENT HYBRID (BRUTUS × AELIA) / The fallen is no more. Something new rises from the slab.`; the
  left `THE FALLEN / AELIA THE BOUND` card is still on screen; a small quadruped sits on the slab; phase line repeats
  the right-card sentence.

### Docs and commands

- Read/cited: `docs/gamedev-team/README.md`, `docs/gamedev-team/REPORT_TEMPLATE.md`, `docs/civic-life-and-quarter.md`
  (Wave 12 Domus account, War Table return, W2-G / W2-H), `docs/family-relationships.md`, `docs/eugenics-doctrine.md`,
  `docs/pets-and-beasts.md`, `scripts/gamedev-wave.mjs`, and peer wave-13 reports 04, 06, 08, 09 for task-title and
  scope conflicts.
- Commands: `grep -n`, `sed -n`, `ls`, `awk`, `wc -l`, `cat` against the files above only. **No** unit test, E2E, lint,
  build or `wave:check` was run; no app or browser was launched. Only this report was written.

## Findings

| ID | Sev | Evidence (`file:line` or measured) | Impact / repro | Recommended fix |
| :--- | :---: | :--- | :--- | :--- |
| PSY-01 | P1 | `spouseDynamics.ts:370` `caught = roll < 0.5`; `:414` grievance + brand; `:419` `murderedBySpouse = true`; `:421` `'Your adultery has been discovered.'`. `App.tsx:2832-2845` passes only `roll`. `domusCeremony.ts:116` `No one — yet`, `:120` `No one saw.`, `:121` default ledger `THE RECORD: ONLY THE TWO OF YOU`. | The adultery chamber is identical whether the affair was hidden (bastard heir added), discovered (brand `Adulterer`, grievance +40), or discovered and fatal (35 % poison → `spouse_murder` ending). Repro: any roll below 50 plays `No one saw.` while the engine's notice says the opposite; the ledger then prints `ETHICS 0  TYRANNY 0`, reading as "nothing happened". The Machiavellian cannot tell whether the scheme worked; the sadist never hears the cost. | Add `outcome: 'hidden' \| 'discovered' \| 'murdered'` to `DomusCeremonyScene` and return it from `attemptAdultery`. Branch the witness value and the III line: hidden → secret heir; discovered → `THE HOUSE KNOWS` + brand; murdered → the poison. Add an outcome row to the ledger. |
| PSY-02 | P1 | `spouseDynamics.ts:282-285` thresholds 0.5 / 0.2; `:300` grievance +18 vs −30; `:308-310` third backfire brands `Spouse-Beater`. `App.tsx:2801-2812` passes `roll` only. `domusCeremony.ts:137-139` same two beats for both outcomes; default ledger `THE HOUSE: WITNESSED`. | `LUCK CHECK 46 / 100` is shown with no threshold, and `III · THE LESSON` has the spouse kneel and the lesson "entered in the ledger" whether the roll succeeded (grievance −30, demand cleared) or backfired (grievance +18, more abuse tolerated, eventual brand). Repro: discipline a spouse with grievance ≥ 70 until roll < 50 — the chamber shows submission; only the dismissible banner (`PolityView.tsx:1439-1450`) says it backfired. | Return `backfired: boolean` from `disciplineSpouse`; add `outcome: 'heeled' \| 'backfired'`. A backfired III line must not say "kneels" or "lesson entered" — the household saw the rod fail. Witness value becomes `THE HOUSE / The rod backfired`; ledger names the result. |
| PSY-03 | P2 | `domusCeremony.ts:135` `Every ear is listening`. `DomusCeremony3D.tsx:263-264`, `:293-294`, `:309-310`: dose, adultery and discipline all cast `addRig('citizen', …, 'female', …)` for the target, no per-role or character model. `:409-495` renders no witness, crowd or reaction; no `audioEngine` import; three fixed phase lines per kind. | The Sadist read: the room promises listeners and shows none. Spouse, heir and slave are the same stock female mannequin, the hall is empty and silent, and nobody flinches, pleads, defies or watches. The act is real in the engine but emotionally mute on stage; the strongest sadistic beat is the sentence `The household learns a new silence.`, not anything seen. | Minimum: one witness rig at the edge of the light reacting at beat II/III, and a per-target-role pose or text detail ("the heir", "the slave", "the wife"). Better: the target's real portrait/GLB and a beat-III reaction line. Pair with W2-AUDIO-08 for sound; do not duplicate it here. |
| PSY-04 | P2 | `domusCeremony.ts:57-65`: the ledger accepts only `cost`, `ethicsDelta`, `tyrannyDelta`, `roll`. `App.tsx:2808-2809`, `:2838-2839` compute only ethics/tyranny. `deedsEngine.ts:37-60`: `recordDeed` changes deeds/notoriety, not `ethicalScore`. | The ledger can express money and morality but not the consequences these personas play for: grievance ±, demand cleared, abuse tolerance, notoriety/brand, hidden heir, poison. Adultery and spouse discipline therefore print `ETHICS 0  TYRANNY 0` — a numeric "no consequence" on the screen where the consequence just happened (both live-ledger screenshots). | Let the copy layer emit explicit outcome rows (label/value): `THE HOUSE: GRIEVANCE +18`, `THE RECORD: A bastard heir is hidden`, `BRAND: ADULTERER`, `THE SPOUSE: …`. Print ETHICS/TYRANNY only when the delta is non-zero; never print `0` as if it were a result. |
| PSY-05 | P2 | `domusCeremony.ts:63-65` prints `rollToFace(roll, 100) / 100` with no target. Thresholds live only in the engines: `spouseDynamics.ts:282` (0.2 / 0.5), `:370` (0.5). `App.tsx:2798-2806` shows no odds before the click. | The Machiavellian sees the die but cannot tell whether 46 was good: against 50 it is a backfire, against 20 a success, and the chamber never says which. Nor is there a pre-click odds/stakes line (unlike WorldRitesPanel's measured deltas). The rational player stops reading the number; reloading or ignoring it is the only reliable strategy. | Print the threshold and verdict beside the roll (`LUCK CHECK 46 / 100 · 50 TO BACKFIRE · BACKFIRED`) or add a `VERDICT` row; if a pre-click state exists, show the same line before committing. |
| PSY-06 | P2 | `DomusCeremony3D.tsx:22-23` `AT = {one:0, two:2.4, three:4.8}`, `DONE_AT = 6.6`; `:93` Escape only when `done`; `:441-444` close disabled until `done`; `:56-61` "the engine already wrote the state". `tests/e2e/domus-ceremonies.mjs:160` enforces the lock. `App.tsx:2798-2800`, `:2829-2831` `setCampaign(res.state)` before the overlay mounts. | The chamber is confirmation, not play: the outcome is committed before the curtain rises, nothing can be chosen inside, and the 6.6 s cannot be skipped or disabled. First viewing is good theatre; the repeat offender (discipline to farm compliance, adultery for heirs, dosing) pays the same 6.6 s for the same lines with no new information. This is the "forced" feeling: the rite becomes a tax on the players who use it most. | After the first full viewing of a kind, accept a click/Escape to skip; add a per-kind "Do not show this chamber again" preference. Keep full rites for office and first-time adultery. Coordinate with W2-DOMUS-01 (component owner) and W2-AUDIO-08. |
| PSY-07 | P2 | `App.tsx:3605-3607` passes authored `cost: 300, ethicsDelta: -18, tyrannyDelta: 5`; `beastLabEngine.ts:538-539` applies `clamp(ethicalScore - 18, -100, 100)` and tyranny +5. `eugenics-fallen-live.png` shows `ETHICS −18`. Contrast `WorldRitesPanel.tsx` (measured deltas + clamped note, documented W2-H). | At `ethicalScore < −82` the theatre overstates the loss (e.g. −90 → −100 applies −10, card says −18). The build teaches two grammars for consequence: measured numbers in the 2D dark-rites panel, authored literals in the 3D theatre. A Machiavellian who learns the first is misled by the second. | Compute eugenics deltas from `res.state` vs `campaign` at the call site (the Domus sites already do this for ethics/tyranny), pass a clamped flag/note when the floor is hit, and render it on the ledger card. |
| PSY-08 | P2 | `eugenics-progeny-live.png`: at `BORN · THE PROGENY` the right card reads `THE PROGENY / SENTIENT HYBRID (BRUTUS × AELIA)` with no traits or voice; the left `THE FALLEN / AELIA THE BOUND` card still stands; the progeny is a small quadruped on the slab; the line says `The fallen is no more. Something new rises from the slab.` | The payoff shot contradicts its own text: the victim's card remains while the supposed "sentient" child reads as a knee-high beast prop with only a cross for a name and no mechanical face. The Eugenicist gets the transaction (cost, deed tag) but not the awe or horror of a new being; the Sadist gets no sense of what was traded for what. | At the born phase retire or relabel the fallen card (e.g. `CONSUMED`), give the progeny its own name and 1–2 inherited trait chips, and stage the rise so the eye goes to the progeny. Screenshot-level inference; verify live before scoping. |

### Persona read (synthesis of the table)

- **The Sadist** gets a court, not a victim: beautiful dark rooms, the right words, and a stock mannequin in an empty
  hall. The victim never looks back, never reacts, and the lash is silent. The repeated identical tableau turns cruelty
  into a loading screen. The one scene that lands is the eugenics theatre's fallen card, because a named person
  visibly stops being there.
- **The Machiavellian** is shown a die result with no target, a ledger that reports `0 / 0`, and an after-action line
  that can flatly contradict the engine. The honest object lesson already exists in `WorldRitesPanel`, which makes the
  chamber feel like decoration rather than reconnaissance. Save-scumming, not calculation, is what this feedback
  rewards.
- **The Criminal / transgressor** clicks a 2D button; the chamber then performs one fixed outcome with no decision
  inside and no exit until 6.6 s pass. A "secret affair" is staged as a full-screen institutional ceremony whether or
  not it stayed secret. The taboo is never negotiated, and the only truthful word arrives afterwards in a dismissible
  banner at the top of a long page.
- **The Eugenicist** (adjacent) has the better theatre: name, sire, subject role, cost, deed tag, fallen card and
  progeny card. It still misprices at the ethics floor and keeps the victim's name on stage while claiming she is gone.

## Wave-2 task

### W2-DOMUS-02 — Make the chamber outcome-true: report what the engine actually did

**Goal.** No Domus ceremony can contradict the result the engine just applied. From the chamber alone a player can tell
hidden vs discovered adultery and heeled vs backfired discipline, and the ledger names the thing that actually moved.

**Files (all in the pure copy/wiring layer; no 3D, renderer or audio edits).**

- `src/game/domusCeremony.ts` — extend `DomusCeremonyScene` with `outcome` (adultery: `'hidden' | 'discovered' |
  'murdered'`; discipline: `'heeled' | 'backfired'`) and optional explicit `outcomeRows`; branch
  `domusCeremonyCopy` for the witness value, the phase-III line and the ledger. `DomusCeremony3D.tsx:64` already
  renders everything from `domusCeremonyCopy(props)`, so no component edit is needed.
- `src/game/spouseDynamics.ts` — return additive outcome fields from `attemptAdultery`
  (`'hidden' | 'discovered' | 'murdered'`) and `disciplineSpouse` (`'heeled' | 'backfired'`); no change to rolls,
  thresholds, seeds, rewards or messages.
- `src/App.tsx` — pass `outcome` at the two announce sites (`:2801-2812`, `:2832-2845`); keep the existing computed
  ethics/tyranny deltas.
- `src/game/domusCeremony.test.ts` and `src/game/spouseDynamics.test.ts` — outcome-branch tests.
- `tests/e2e/domus-ceremonies.mjs` — add outcome assertions. **Overlap note:** this file and `DomusCeremony3D.tsx` are
  also in W2-DOMUS-01's scope, so land these assertions after that task (or have its owner add them); this task does
  not touch the renderer.

**Acceptance.**

1. `attemptAdultery` returns `outcome`, `disciplineSpouse` returns `outcome`; engine rules are unchanged and
   `./node_modules/.bin/tsx --test src/game/spouseDynamics.test.ts src/game/domusCeremony.test.ts` passes.
2. Adultery: `hidden` keeps `No one — yet` and no accusation; `discovered` never shows `No one — yet` or `No one saw.`,
   names the discovery, and the ledger carries the brand/grievance outcome row; `murdered` names the spouse's poison,
   and the game-over modal still fires from `App.tsx:801`.
3. Discipline: `backfired` never renders `kneels` or `entered in the ledger of the house`; its ledger names the
   backfire; `heeled` keeps the submission beat and names the easing.
4. Ledger: unchanged ethics / tyranny are omitted or labelled "unchanged", never printed as `0`; the luck row states
   the threshold and verdict for that call (e.g. `LUCK CHECK 46 / 100 · 50 TO BACKFIRE · BACKFIRED`).
5. `node tests/e2e/run-e2e.mjs --filter=domus-ceremon` shows at least one discovered-adultery chamber and one
   backfired-discipline chamber with the matching phase-III text, and the existing locked-close assertion at `:160`
   still holds.

**Out of scope.** New rigs, witnesses, crowd or pose work (PSY-03 — separate art task); audio cues (W2-AUDIO-08);
renderer disposal (W2-DOMUS-01); skip / "do not show again" (PSY-06); eugenics literal deltas and the progeny card
(PSY-07/08); any gameplay rule, balance or threshold change; `PolityView` or `HouseholdHubPanel` layout.

**Runner-up / next: W2-RITE-02 — Truthful eugenics ledger and an honest born card.** Compute eugenics cost/ethics/
tyranny deltas from `res.state` vs `campaign` like the Domus sites (`src/App.tsx:3605-3607`), add a clamped note for
the −100 ethics floor, and on the born phase retire `THE FALLEN` card, name the progeny, and show its inherited
traits (`src/components/EugenicsExperiment3D.tsx`; screenshot-verify first).

## Confidence

- **High — PSY-01, PSY-02, PSY-04, PSY-05:** read directly from the pure copy function, both engine functions, the two
  App call sites and the two live screenshots. The contradiction is mechanical, not interpretive.
- **High — PSY-07 clamp arithmetic:** `−18` is shown while the engine clamps the applied delta at the −100 floor; the
  claim that players notice is medium.
- **Medium — PSY-03, PSY-06, PSY-08:** staging facts come from the component and the screenshots, but the strength of
  the emotional claim is persona inference, not a measured playtest. PSY-08 rests on one screenshot and must be
  verified live before scoping.
- **Low / not claimed:** whether a first-time player is bothered within one rite (probably not — the first viewing is
  atmospheric); whether the audio gap belongs to this seat (it is W2-AUDIO-08's); whether any other screen announces
  the same outcomes.
- **Checked and dropped:** a "no-op lash stages a full rite" concern from `src/App.tsx:2989` is not reachable from the
  shipped UI — `PolityView.tsx:4774-4785` disables Work Harder at `workRate >= 100` and Eat Less at
  `rations === 'reduced'`, matching `slaveEconomyEngine.ts:144`, `:148`. Recorded so a later reader does not re-raise
  it.

**Unverified.**

- Did not launch the app or a browser; did not run any unit test, E2E, `npm run lint`, `npm test`, build or
  `npm run wave:check`.
- No human playtest; all persona impact is inferred from code, engine logic and six viewed screenshots.
- Did not view the live `war-table-return-live.png`, `dark-rites-live.png` or `civic-instruments-live.png`; the War
  Table, Civic Instruments and World Rites statements rest on source and `docs/civic-life-and-quarter.md`, not on a
  fresh screenshot.
- The `discovered` / `murdered` and `backfired` chambers were never seen rendered; their current copy is deduced from
  the single unconditional branch in `domusCeremonyCopy`. The screenshot's roll `99 / 100` being the `hidden` branch
  follows from `roll < 0.5` at `spouseDynamics.ts:370`.
- The eugenics progeny's apparent size and species cannot be measured from a screenshot; `PSY-03`'s witness proposal
  is untested for scene cost alongside the existing renderer-leak work.

Read-only footer: Only file written is this report. No app/tests/git changes.
