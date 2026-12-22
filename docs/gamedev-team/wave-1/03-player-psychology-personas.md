# Wave 1 — Psychologist & Player-Personas Review

> **Seat:** Psychologist + Player Personas · **Wave:** 1, review only · **Date:** 2026-12-21
> **Question:** do the 3D city and its systems let a player *feel* predatory, blood-drunk and Machiavellian — with agency, consequence and theatrical reward — or do those desires live only in 2D menus?

## Verdict

**The sets are built; most of the rites are not.** The Amphitheatrum is the one genuinely complete dark-fantasy loop: a 3D crowd with a live fervor/boredom/bloodlust meter, interventions you can buy (Unleash Beast 180–300 DA, Buy the Mob, the thumbs), a verdict card and ceremony, procedural sound, humiliating gear, wounds, bynames and a Wall of Names. It works, and it already serves all three personas.

**What is missing is the city.** Outside `CombatArena3D` the only consequential moral acts reachable from the world are:

- one Moral Character question at the Trial of Spirit — ethicalShift `+12 / +2 / −14` (variant `+14 / +3 / −16`); all three answers are accepted and the accepted inquiry pays `+25 DA` either way (`polityEngine.ts:102–136, 1307–1311`); and
- the B-choice of a civic duty — an ethical cost of up to `−3`, plus `+5–10 DA` (or `+2` dominance for a Warden).

The dark landmarks exist but do not *do* anything:

- **Asylum Isle** — six hard-coded actors; three anonymous patients who ignore the roster and psych states;
- **five Doctrinal Office pavilions** — signposts to a 2D accordion;
- **rival leaders** — pickable holograms whose "Target Rival in Council" opens no rival;
- **Markus Vellus** — a mute billboard for one string;
- **the open-world amphitheatre** — a frozen diorama (`ArenaDuelSimulator` is constructed and posed, never stepped — `ImperiumWorld3DView.tsx:2039, 2601–2616, 2754`).

**The proof is in the code.** The in-world **Domus Discipline** buttons — Strike Spouse, Strike Heir, Beat a Slave, Kill a Pet — are already written and styled in the world view (`ImperiumWorld3DView.tsx:3354–3382`), but `App.tsx:3704–3740` never passes `onHouseholdAction`, so the block never mounts. The one brand a showman would earn — **Showman of Shame** — is declared in the Deeds Ledger (`deedsEngine.ts:33`) with no call site anywhere in `src`. Two dark fantasies are literally dead code.

**The psychological read.** The player can *read* their alignment (ETH in the HUD, tyranny in Council, the axes in Codex, the Deeds Ledger collapsed in Polity) but cannot *meet* it. Consequence is numeric, two tabs away, and static; the city never looks back. The game's doctrine — ethics are "a reputation the plebs inspect, never a fence" (§0.5, §M.7) — is the right psychology for satire. The missing piece is that a reputation has to be **worn in public**, not stored.

**One-line priority:** P0 = wire the dead Domus actions, stop the lying click-targets, and give the sovereign dossier a "City's Reading" line; P1 = three one-click in-world dark verbs at three existing landmarks (the Gutter's Cut, the Sentence, the Whisper) plus an arena echo; P2 = the city as a living witness (ward roll, public mirror, criers, statue). No core rule changes; every verb calls an existing engine.

## Evidence inspected

- **Guides** (working tree, including the uncommitted Asylum Isle pass):
  - `docs/gameplay-complete-guide.md` (593 lines) — arena waves 8–38: interventions, humiliation gear, crowd demands, bynames, fallen wall, title ladder, demand brackets; the moral-ledger summary.
  - `docs/feature-overview-good-and-evil.md` (301 lines) — `ethicalScore −100…+100`, Notoriety, "Power Is Never Gated by Ethics", the alignment-based office eligibility (`wicked` seats need `≤ −15`), The Pragmatic Tithe, Atrocity Debt, the arena ledger.
  - `docs/arena-breeding-gambling.md` (887 lines) — crowd mood and thresholds (§II), interventions (§II.1–II.2), humiliation §III, Live Book §IV, season §IV; stagecraft and audio coverage.
  - `docs/civic-life-and-quarter.md` (381 lines) — seven roles, 21 duties, two choices each; "civic trust … is not a gate on any duty" (line 60); world layout, posts, Trial (§III), Civic Quarter (§IV), walkable bounds.
  - `docs/civic-art-direction.md` (286 lines) — ink-woodcut/cyberpunk frame, Asylum Isle (§94–106), *Vigil of Ash* / *Cruor* audio (§VI), field cues.
  - `docs/office-practica.md` — Psychiatrist (Catharsis / Aversion / Conditioning), Executioner (Public Example / Rooster Farce / Quiet Mercy), Eugenicist, Chemist, Libitinarius protocols, costs, deeds and remains; `docs/gamedev-team/README.md`.
- **State and engines:**
  - `src/game/types.ts` — `DeedKind`/`DeedEntry` (61–92), `ArenaRecord`/`ArenaBoutRecord` (1113–1154), `BoutCrowd`/`SpectacleInterventionKind` (1456–1509), alignment axes (2841), Asylum/Prisoner/Remains, `deeds`/`notoriety`/`alignment` (3201–3300).
  - Moral: `morality.ts` (23–43), `deedsEngine.ts` (10–70), `titheEngine.ts` (0.4 ETH per DA; "corruption is a virtue, not a sin"), `polityEngine.ts` (Trial 102–136; investiture alignment), `markusTutorEngine.ts`, `lifeSimEngine.ts` (`manipulate` 531–545).
  - Arena: `crowdMoodEngine.ts` (seeding; verdicts 82–94; bloodlust 189–194), `spectacleInterventions.ts` (costs 313–319; thumbs 728–800), `arenaGear.ts`, `arenaHonour.ts`, `arenaFallen.ts`.
  - Civic / household / office: `civicRoleEngine.ts` (1187–1250), `familyLifeEngine.ts` (`brawlHouseholdMember` 587–656), `officePractices.ts` (`performOfficePractice` 880+).
  - Schemer: `propagandaEngine.ts` (`applyZersetzung` 259+), `actionGating.ts` (zersetzung `custos_umbrae` / `speculator`), `strategyEngine.ts` (shadow schemes, sleeper cells).
- **World and wiring:**
  - `src/components/ImperiumWorld3DView.tsx` — worldEntities (455–765), Asylum Isle (1031–1041, 1736–1990), arena (1458–1608), pavilions (1674–1683), rival rigs (2469–2511), actions (3324–3352), household block (3354–3382), arena sim (2039, 2601–2616, 2754).
  - `src/App.tsx` — HUD (2248–2272), world wiring (3703–3740), office-practice handler (1349–1360), zersetzung handler (4193–4199), "narrowed eye" preflight (848).
  - `src/components/PolityView.tsx` — sub-tabs (562–606), Deeds Ledger (1942), Asylum block (2531–2603), Office Practica placement (7115–7122); `HouseholdHubPanel.tsx` (355–370); `CodexView.tsx` (143–153, 1068); `CouncilView.tsx`.
- **Tests, captures, method:**
  - `tests/e2e/civic-role-open-world.mjs` (368 lines; crafts `currentOfficeId` in the autosave to switch role), `vetting-in-world.mjs`; `docs/screenshots/asylum-isle-live.png` (three pale inmates read as specks at the landmark camera), `civic-role-quarter-live.png`.
  - Read-only check: `tsx --test src/game/civicRoleEngine.test.ts src/game/deedsEngine.test.ts` → **25/25 pass**. No code changed; no browser or playtest session was run.

## Persona model

Three **lenses, not player types**; one campaign can move between them. Each is a transgressive identity the satire invites the player to try on. All three need the same three things:

| Need | The question the player asks | What answers it | Where the build stands |
| :--- | :--- | :--- | :--- |
| **Permission** | "Does the game let me?" | A clear fiction frame with no moral fence; §0.5/§M.7; the Trial accepting all three answers | **Strong** |
| **Witness** | "Does anyone see — and flinch?" | A crowd, a rival, a neighbour, a dossier that changes | **Weak** — real only inside the arena |
| **Trace** | "Does it outlive the click?" | A brand, a body, a changed meter, a name on a wall | **Weak** — numbers two tabs away |

The design already gets **permission** right. `ethicalScore` is "a reputation the plebs inspect"; a bribe and a donation buy the same `+0.4` ETH per DA (`titheEngine.ts:20–44`); the Trial accepts the merciful, pragmatic and cruel answer; and only *office investiture* has an alignment gate (Executioner/Torturer need `ethicalScore ≤ −15`). That is correct satire: judgment without prohibition. What is under-built is the **witness** and the **trace**.

| Persona (appetite) | What the player is buying | Today's proof of agency | The reward that lands | Where it dies |
| :--- | :--- | :--- | :--- | :--- |
| **Criminal / predatory — "the Cut"** | "I take what I want and the ledger never quite catches me." Competence, private gain, a mark who does not see it coming. | 18 of the 21 civic B-choices pay `+5–10 DA` for `−3…−8` trust (`civic-life-and-quarter.md` §II); `manipulate` an agent: `+55 DA`, `−11` ETH on success (`lifeSimEngine.ts:531–545`); vice, the Live Book, slave trade, blackmail, false accusation, theft. | Coins; the mark's loss; a brand nobody can pin on you. | The city holds no loot and no mark. `trust` is not a gate (civic guide:60), the brand sits in a collapsed Deeds Ledger (`PolityView.tsx:1942`), and nothing in 3D changes when you take. |
| **Sadistic / bloodlust — "the Roar"** | "I want to see it, hear the crowd approve, and be the one who said yes." Permission, dominance, the crowd as co-author. | The real-time arena: fervor/boredom/bloodlust (`crowdMoodEngine.ts`), Unleash Beast 180–300 DA, Buy the Mob, thumbs down (`−6` ETH, `+3` tyranny, a body for the Libitinarius), humiliation gear, wounds, bynames, the Wall of Names; Executioner/Psychiatrist protocols; `brawlHouseholdMember`. | The verdict card; the fall; the roar; an epithet ("the Shamed", "Showman of Shame"). | The roar stops at the arena gate: the open-world amphitheatre is frozen, the Asylum has three anonymous patients, the Domus buttons never mount, and "Showman of Shame" is unobtainable. |
| **Machiavellian / schemer — "the Whisper"** | "I want to move the board without leaving fingerprints, and be seen as the one who saw it first." Control, foresight, a managed reputation. | `alignment.shadow`; Zersetzung (11 techniques, `−9/−15` rival influence, `+3` shadow), sleeper cells, propaganda, accusations, scandals, `manipulate`; Markus's attention/tutor tiers; the "Shadow Syndicate" era label (`CodexView.tsx:143–153`). | The rival's fall without your name on it; the moment the plan lands. | Shadow is a number in a 2D Codex (`CodexView.tsx:1068`), the rival hologram never reacts, "Target Rival in Council" targets no rival, and there is no in-world board — only one briefing paragraph spoken by a statue. |

**The axis gap.** The game models *hurting* (`tyranny`) and *scheming* (`shadow`) as axes, plus `symbiosis` and `ethicalDebt` — but no *greed* axis. Predation survives only as residue: `ethicalScore`, `notoriety`, `deeds`, and the counters `theftsPulled` / `manipulationsPulled` (`types.ts:3225–3237`). That is why the predator is the least served persona: no meter to watch and no ritual to perform.

**Scorecard — what is actually missing, at a glance:**

| Persona | Agency in the 3D world | Consequence | Theatrical reward |
| :--- | :--- | :--- | :--- |
| Criminal / predatory | **Weak** — no in-world predatory act; Domus buttons dead | **Weak** — a HUD number and a collapsed ledger | **Weak** — coins only in 2D menus |
| Sadistic / bloodlust | **Strong** in the show; **weak** in the city | **Partial** — arena records persist, the street never shows them | **Strong** in the show; none in the city |
| Machiavellian / schemer | **Weak** — no in-world scheme; rival target unhooked | **Weak** — `shadow` is a Codex number | **Weak** — one briefing string |

## Affordance gaps

| Persona | Current in-world affordance (evidence) | Gap | In-world ritual / hook |
| :--- | :--- | :--- | :--- |
| **Criminal** | Three Civic Posts are clickable; `Open Duty` expands the right decision below (`ImperiumWorld3DView.tsx:734–761, 3335–3344`); 18/21 B-choices pay `+5–10 DA`. | The only in-world *temptation* is a neutral duty screen. No marked mark, no coin, no heat; the ETH change is a HUD tick; trust is not a gate — the cut is abstract arithmetic. | **The Gutter's Cut** — the Broker's Scale beside the posts; offers only the role's predatory choice, with the engine's real numbers; **Take the cut** calls the existing `onPerformCivicDuty`; coin cue, tipping pan, red seal, "The ledger looks away." |
| **Criminal** | Asylum Isle is walkable and pickable (`:509–535, 1736–1990`); the 2D Asylum block has Enslave / Rehabilitate / Rehabilitate by Torture / Experiment (`PolityView.tsx:2571–2597`); the Domus dossier has the red **Citadel Actions** block (`:3354–3382`) with `brawlHouseholdMember` ready (`familyLifeEngine.ts:587–656`). | Asylum/Medicus buttons call `onNavigateTheater('polity')` with **no sub-tab** (`:521, :534`; `App.tsx:3715–3720`); the Asylum lives under **Citizens** (`PolityView.tsx:1992, 2531`) and Office Practica under **Arena** (`:5129, 7122`). Asylum actors are six hard-coded rigs with three anonymous patients ignoring the roster/psych states (`:1935–1986`). `onHouseholdAction` is never passed → the Domus block never mounts; `kill_pet` has no engine function. | **Ward Roll** — bind the three patients and the dossier to `asylumInmates[0..2]` (name, disorder, `psychState` → pose/tint; "The ward is empty" at 0). Wire the Domus: strike → `brawlHouseholdMember`, gift → `giveSpouseGift`, drink → `serveDrink`; drop `kill_pet`; show real costs. |
| **Sadistic** | Full arena show: crowd meter and verdicts (`crowdMoodEngine.ts`), Unleash Beast 180/220/300 DA, Buy the Mob 150/250 DA, the thumbs (`spectacleInterventions.ts:728–800`), humiliation gear, bynames, the Wall of Names. | It exists only inside `CombatArena3D`. Outside, nothing remembers it: `arenaDuelSim` never steps (`:2039, 2601–2616, 2754`), 22 spectators bob to a constant sine (`:2826–2830`), four blood pools are fixed, the holo banner never changes (`:1568–1571`), and the dossier advertises a live clash (`:666`). | **The Sand Echo** — on return the world shows `arenaRecord.lastBouts[0]` (card, grade, victory), crowd bob/embers scaled by `crowdFervor`, blood pools grown by `humiliations`, a name-stele for `arenaFallen`. The arena's dossier reads the real record. |
| **Sadistic** | Executioner pavilion is physical (`:674–710`), `officePracticeView` exposes **Public Example**: dominance `+4`, tyranny `+2`, ethics `−4`, suspicion `−3`, execution deed, a body for the Libitinarius; the Libitinarius pavilion sits next door at `(5.4, 2.7)`; the office is a wicked seat (ETH `≤ −15`). | The pavilion says only "Practice ready" and routes to the Arena tab. The one moment of civic terror — a sentence, a body — is performed in a 2D accordion. `arena_humiliation` is declared (`deedsEngine.ts:33`) with no call site. | **The Sentence at the Carnifex's Dais** — a rite block on the Executioner dossier, naming the captive and the exact cost; two-step seal; calls `performOfficePractice`; horn + seal cue; the Libitinarius dossier now holds a body; `execution` deed and Markus line follow. |
| **Schemer** | Markus Vellus at the palace steps; his dossier description *is* `campaign.markusBriefing` (`:552–563`), which `recordDeed` rewrites to "Markus Vellus notes your deed: …" (`deedsEngine.ts:37–58`); rival holo-rigs (`:713–732, 2469–2511`) show ideology, exposed scandal, influence; BFT basilica and Council tools exist. | Markus is a one-string billboard; no whisper, no conversation. "Target Rival in Council" calls `onNavigateTheater('council')` with no rival (`:3346`; `App.tsx:3715–3720`); `CouncilView` has no target prop. `shadow`, `schemesExecuted`, attention tier and rivals' scandals live only in 2D. | **The Whisper against the Legation** — a rumour button on the rival's dossier: `Rumor Seeding — 60 DA · influence −9 · Shadow +3`, via existing `applyZersetzung`, gated like the Council's `canPerformStageGatedAction(c,'zersetzung','zersetzung')` (Custos Umbrae / Speculator / Imperium, plus the stage gate). The holo shivers; influence ticks down; at `≤ 20` the existing crimson `DISENFRANCHISED` state fires. |
| **All** | HUD shows DOM, DA, ETH (`App.tsx:2259–2272`); sovereign dossier: `Dom N% · DA · Ethics N` (`:473`); Deeds Ledger collapsed in Polity Overview (`PolityView.tsx:1942`); Trial moral fork. | Reputation is a number, not an experience: no brand, no notoriety, no axis and no "last deed" anywhere in the 3D world except one stats line. The Trial answer moves ETH and a chronicle entry; the city does not change. `notoriety` sits in a collapsed ledger; the `tyranny ≥ 25` "narrowed eye" only surfaces at cycle-advance (`App.tsx:848`). | **The City's Reading (Echo)** — one dossier line from existing state: `Ruthless · Notoriety 38 · Showman of Shame · Last: …`; plus **Markus as witness** (his dossier already is the deed note). |

## Recommendations

### P0 — close the broken promises (cheap, no rule changes)

1. **Wire the Domus Discipline.** In `App.tsx` (world props, 3704–3740) pass `onHouseholdAction`:
   - `strike_spouse → brawlHouseholdMember(c,'spouse')`; `strike_heir → brawlHouseholdMember(c,'heir',id)`; `beat_slave → brawlHouseholdMember(c,'slave',id)`; `gift_spouse → giveSpouseGift(c)`; `tavern_spouse → serveDrink(c,'spouse')`; **drop `kill_pet`** (no engine exists; do not add gore for its own sake).
   - Print the real cost before the click: `−10 ETH, +3 suspicion, affinity −16, Spouse-Beater`; `−8 ETH, affinity −18, psyche −8`; `−5 ETH, health −15, workRate −5`.
   - Add an inline confirm, play `audioEngine.playAttack(true)` on a strike, and let the `spouse_beater` / `harsh_punishment` deed note surface on Markus's dossier (it already does).
2. **Stop the lying buttons; land them where they point.** Give the world an `onOpenPolityTab(tab)` one-shot like `onOpenOfficePractica` (`App.tsx:3706–3714`): Asylum → `citizens`; Medicus / pavilion → `arena` (or open Office Practica directly); rival → Council with the rival focused. Until then, relabel to what the click actually does. Also fix the open-world arena dossier: it promises a live duel (`:666`) that is not running.
3. **The City's Reading.** Add to the sovereign dossier (and the roster header) a line built from existing state only: `moralStanceLabel(moralAlignment(c))` · `notoriety` · `computeBrands(c)` · the latest deed / civic `lastResult` / `arenaRecord.lastBouts[0]` (e.g. `Ruthless · Notoriety 38 · Spouse-Beater · Last: Struck Lady Valeria in the Domus — "The household heard the blow."`). No new save field. This gives every ritual below a landing place.
4. **`arena_humiliation`.** Record it once per settled card that fielded humiliation gear (at the point that already increments `arenaRecord.humiliations`), or delete the dead brand. Today the showman's signature epithet is unobtainable.
5. **Cheap state-binding for the scenery.** Asylum actors ← `asylumInmates` (count/names/`psychState`); arena crowd bob & blood pools ← `crowdFervor` / `humiliations`; arena holo sub-label ← `lastBouts[0]`; rival holo ← `scandal.discovered` / `influence` (already colour-coded at `:2476–2497`).

### P1 — three signature rituals (one per persona; the Wave-2 slice)

All three reuse existing engines and callbacks, add no save fields, show the same numbers the engine will apply, and teach a locked state rather than hiding it. Full spec in **Wave-2 task**.

**Criminal — *The Gutter's Cut* (the Broker's Scale).**
- *Place & object:* a brass scale with a false bottom beside the Civic Posts (`entity_brokers_scale`); label `THE BROKER'S SCALE · The Gutter's Cut`.
- *Copy:* *"A brass scale with a false bottom, kept by the broker who buys what the rota forgets. It weighs the honest answer against the one that pays."*
- *Verb:* the dossier offers the current role's ready predatory choice — the first affordable `dinarii > 0` choice, or the Warden's `dominance +2` one — with real deltas (`The Water Rota — Sell your turn to a water broker: +6 DA · trust −5 · +10 XP`). CTA **Take the cut** → `onPerformCivicDuty` (already wired).
- *Feedback & gates:* the pans tip, a coin glints, `audioEngine.playCoins()` then the existing seal stamp; the post's trust meter dips; empty state *"The scale is clean this cycle."* No new light; low-fidelity safe.

**Sadistic — *The Sentence at the Carnifex's Dais*.**
- *Place & object:* the existing Executioner pavilion (`entity_office_executioner`, 2.8, 4.0); add a low marble block and axe prop.
- *Copy:* *"A war captive stands upon the marble. The axe has waited since dawn."* Preview from `officePracticeView`: `Public Example on <name> — removed · Dominance +4 · Tyranny +2 · Ethics −4 · Suspicion −3 · a body for the Libitinarius.`
- *Verb:* **Pronounce the sentence** → confirm **Let the axe fall** → new `onPerformOfficePractice('executioner','public_example',subject.id)` (the App handler already exists at `App.tsx:1349–1360`).
- *Gates:* *"The axe sleeps. Hold the office of the Executioner — or the Imperium — to sentence here."* / *"The sentence is sealed this cycle."* / *"No war captive stands upon the marble."*
- *Feedback:* the pavilion's red glyph flares, `arenaAudio.playArenaHorn('start')` + `playSealStamp()`; the Libitinarius pavilion next door now reports the new remains. The arena is the show; the Sentence is bloodlust with a street address.

**Machiavellian — *The Whisper against the Legation*.**
- *Place & object:* each `entity_rival_*` dossier gains **The Whisper**.
- *Copy:* *"A whisper is cheaper than an army. The court will never trace whose mouth it left."*
- *Verb:* `Rumor Seeding — 60 DA · influence −9 · Shadow +3` (the rival branch of `applyZersetzung`). **Whisper it** → confirm **Seal the whisper** → new `onApplyZersetzung(rival.id,'rival_faction','rumor_seeding')` (handler at `App.tsx:4193–4199`).
- *Gates:* `canPerformStageGatedAction(c,'zersetzung','zersetzung')` → *"Only the Custos Umbrae, the Speculator, or the Imperium can whisper against a legation."* Then *"Requires 60 DA."*
- *Feedback:* the hologram shivers for 1.2 s, its influence label ticks down; at `≤ 20` it turns crimson and `DISENFRANCHISED` (`:2476–2497`). Cue: new `audioEngine.playWhisper()` (two low filtered tones) or a reused click; `Character Assassination` at 90 DA / −15 can come later.

### P2 — make the city a witness

- **The Sand Echo, properly:** the open-world Amphitheatrum as a scoreboard — holo sub-label `LAST CARD · MAGNIFICA · THE MOB STILL ROARS`, crowd amplitude from `crowdFervor`, blood pools from `humiliations`, a stele carved with `arenaFallen`, and a body left on the sand after a thumbs-down.
- **The Panopticon that watches real people:** `asylumInmates`-driven patients, psych-state poses/tints (Serene / Feral / Devout / Lucid), a ward ledger at the gate, an empty ward when there is none. Today it watches three people who do not exist.
- **The Public Mirror:** a Janus stele at the palace — *turn the face*: public face (`moralStanceLabel`, civic trust, arena fame) against private axes (`tyranny` / `shadow` / `symbiosis` / `ethicalDebt`), plus a crier or triumph plaque that reads the latest deed. A spoken whisper overlay for Markus using the VettingSpeechOverlay pattern, driven by `markusTutorFeed` / `markusAttention`.
- **Surface the Pragmatic Tithe** at the palace/temple as the open secret it is: bribe and donation both buy `+0.4` ETH per DA (`titheEngine.ts`). It is the sharpest satire in the engine and has no 3D home.

## Risks & guardrails

- **Gratuitous vs meaningful cruelty.** Meaningful = a named victim, a printed cost, an irreversible consequence, a witness, and a once-per-cycle limit; gratuitous = repeatable, costless, unseen shock. Every dark verb must go through an existing engine so cost, deed and cooldown come for free. Name the captive. Keep the pram/diaper farce satirical (the mob's laughter as indictment), never a reward jingle.
- **The optimisation vortex.** If evil is strictly more profitable, players take it for the spreadsheet, not the fantasy. Today 18/21 B-choices pay DA and trust is not a gate, so the cut is close to dominant. Do **not** fix this with a moral fence (§0.5 is explicit); fix it by making the cost *felt and named* — echo, witness, brand, the post's trust meter — and keeping some choices genuinely two-sided. The Tithe (0.4 ETH/DA) must stay a satirical open secret, not a grindable forgiveness button.
- **Reward loops and habituation.** The arena's boredom mechanic requires escalation — excellent satire, but the loop must read as the mob's pathology, not a DPS rotation. Let the crowd boo, stay bored, and tire of you; never let reward outrun cost. One ritual per cycle per persona is enough.
- **Dehumanisation is the target, not the voice.** "Ludi Asyli", "Unterkind", "the sand already decided" is the euphemism machine the satire indicts. Keep a counter-voice in view: Markus's dry notes, the victims' names, §0.5/§M.7, the Codex. No moralising pop-up; no uncomplicated cheer either.
- **Player disengagement — the empty city.** The biggest risk is a beautiful stage that ignores your worst act; it reads as a museum. Every P0/P1 hook exists to make one act legible. Keep it sparse: the scene already carries dozens of labels; gate props by state, one new pickable per landmark, no new lights (software-WebGL budget), text/shape not colour alone, reduced-motion for shake/flicker.
- **Misclick & consent.** The Sentence and the Whisper are consequential: two-step confirm showing the victim's name and the exact deltas, and enable only when the engine's own availability says so. Never reimplement a rule in the UI.
- **Identity, not a class system.** The three personas are lenses; do not lock fun behind "be evil" or make virtue the no-fun path. The office alignment gate (Carnifex `≤ −15`; Psychiatrist `≥ +15`) is a good diegetic consequence — let the world say *why* the axe sleeps.
- **Evidence limit.** No playtest, interview or telemetry was available. The persona model is analytic, not empirical; validate in Wave 3 (e.g. after sealing a duty, can a player name what the city thinks of them? what did the last arena card change in the street?).

## Wave-2 task

**"The Three Dark Verbs" — one in-world rite per persona at three existing landmarks.**

- **New pure module** `src/components/world3d/worldRites.ts` (no React/Three, ~150 lines, deterministic):
  - `gutterCutOffer(c)` → first ready, affordable choice with `dinarii > 0` (fallback: `dominance > 0`), with `{ dutyId, choiceId, label, detail, xp, trust, dinarii, ethical }`; scans `civicRoleDuties` + `civicDutyChoicesAvailable` only.
  - `sentenceOffer(c)` → from `officePracticeView(c,'executioner')`: `subjects[0]`, `public_example` availability, exact effect text; null with the gate reason when unheld / spent / no captive.
  - `whisperOffer(c, rivalId)` → cheapest affordable rumour (`rumor_seeding`, 60 DA; influence −9, shadow +3) gated by `canPerformStageGatedAction(c,'zersetzung','zersetzung')` — the exact gate the Council uses; null + reason otherwise.
- **`src/components/ImperiumWorld3DView.tsx`:** add the pickable **Broker's Scale** near the posts (`entity_brokers_scale`, a new `Dark Rite` category member); add the three dossier blocks with testids `world3d-rite-gutter`, `-sentence`, `-whisper`; two-step confirm only for Sentence/Whisper; feedback = pans tilt + `playCoins`, red glyph flare + `arenaAudio.playArenaHorn('start')` / `playSealStamp`, rival holo shiver for 1.2 s; locked/empty copy as above.
- **`src/App.tsx`:** pass `onPerformOfficePractice` (existing `performOfficePracticeAction`, 1349–1360) and a world zersetzung callback over the existing `applyZersetzung` (4193–4199) with a toast. The Cut needs no new callback (`onPerformCivicDuty` is already wired at 3722–3729).
- **`src/game/audio.ts`:** one `playWhisper()` cue (two short low filtered tones); reuse `playCoins`, `playSealStamp`, `playAttack`, `arenaAudio.playArenaHorn('start')`.
- **Tests:** `src/game/worldRites.test.ts` — offer numbers equal engine output, gate / spent / no-subject cases, deterministic; extend `tests/e2e/civic-role-open-world.mjs` (or one new focused E2E) — craft an autosave as that E2E already does (`currentOfficeId: 'executioner'` + one prisoner; `custos_umbrae` + 60 DA): open world → Take the cut → duty sealed, DA/ETH match engine; Pronounce → prisoner removed, remains +1; Whisper → influence −9, shadow +3. One run, one screenshot.
- **Done when:** no engine rule changed and no new save field; every displayed delta equals the applied delta; all locked states explain themselves; `npm run lint` + the new unit tests + the focused E2E pass; `docs/civic-life-and-quarter.md` gains a short "World rites" subsection (testids, copy, gates) and the completeness table mentions it.
- **Out of scope:** the P0 Domus wiring and echo line (separate quick task), the arena diorama and ward-roll P2 work.

## Confidence

- **High** — the current-affordance and dead-code findings (`onHouseholdAction` never passed; `arena_humiliation` never recorded; `arenaDuelSim` never stepped; hard-coded Asylum patients; sub-tab-less links; unhooked rival targets): read line-by-line in the working tree, cross-checked against the guides; 25/25 focused engine tests pass.
- **Medium** — the persona model and the three rituals: derived from the mechanics and design literature on transgressive play, not from playtest data. The mapping of `tyranny`→sadist and `shadow`→schemer is clean; the predator has no axis, which is part of the finding.
- **Unverified** — the perceptual payoff of each ritual, the cost of the extra pickable on low-fidelity WebGL, and whether the Whisper/Sentence gates feel aspirational or frustrating. A five-player think-aloud after Wave 2 would settle them; my prediction is that the Cut lands first (available to every role), the Sentence second, the Whisper last (office-gated).
