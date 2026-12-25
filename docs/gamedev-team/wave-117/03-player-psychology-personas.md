# Wave 117 — Seat 03: Player psychology — the hunger is farmed, the darkness is unearned, and no one is watching

Angle: is the loop engaging — agency, pacing, the meaning of darkness and bloodlust, the fantasy, the ethics and the satire? Evidence is a read of the doctrine, the engines, the panels and the 3D stage. No app was opened and no test was run by this seat; claims about live rendering are Unverified by execution.

## Verdict

Not yet — and the failure is psychological before it is technical: both roads to Elite can be travelled without playing a single mission.

- **Agency has leaked into two dice buttons.** The Mädchen's bloodlust die is free and repeatable (`src/components/MadchenOperationsPanel.tsx:80-94`, `src/game/madchenOperations.ts:289-316`); five to twelve clicks (about eight on average) take a First-Blood girl to 90, and the next cycle's rampage graduates her (`src/game/madchenRampage.ts:157-178`). The Jungen's four mind rites are four proof-free clicks at no cost (`src/App.tsx:3929-3944`, `src/game/jungenEngine.ts:291-369`), and his darkness die is repeatable without a price (`src/game/jungeTargetOps.ts:201-244`).
- **The bloodlust ledger contradicts the doctrine and its own panel copy.** Every win after the first *lowers* bloodlust by 8 (`src/game/madchenOperations.ts:214-218`) where `doctrine/atlantis-maedchen.md:32-33` says every later win adds eight; bloodlust then rises on its own every cycle (`src/game/madchenOperations.ts:318-341`). The game pays the player for idling and taxes them for fighting.
- **The doctrine's 3D shadow school does not exist in play.** Rites have no target, technique, audience or vice (`src/components/JungenOperationsPanel.tsx:371-384`); the mission board is dropdowns plus one click that resolves every target at once (`src/components/JungenMissionBoardPanel.tsx:105-192`, `src/game/jungenMissionBoard.ts:881-1091`); no authored dialogue, street combat or humiliation gauge is wired.
- **The only staged strike is an unwitnessed void.** `src/components/MadchenStrikeCinematic3D.tsx:95-181` builds its own scene, static camera and two generic citizen rigs for three seconds; nothing outside actions `App.tsx:3836-3884` triggers it, and no Junge action does (`src/App.tsx:3885-4006`).
- **The satiric voice is strong, the satiric experience is missing.** The copy ('chosen and then to be feared', `doctrine/atlantis-maedchen.md:3`; 'they are witnesses', `doctrine/jungen-manual.md:60-62`) promises an audience; no code path ever shows one.

The biggest finding in one line: **the fantasy is to become someone who is feared and seen, but the mechanics let the player become Elite by clicking a die, alone, in a black room.**

## Evidence inspected

- `docs/gamedev-team/wave-117/00-brief.md` — the wave question, the Wave-116 landings and the known openings.
- `doctrine/atlantis-maedchen.md:9-20`, `:24-35`, `:37-59`, `:61-67`, `:3`, `:69` — Four Bloods, bloodlust, quiet ladder, the Strike, Vellus framing.
- `doctrine/madchen-manual.md:57`, `:77` — 'the heat tells the hand when it is time…' and the promise of the fire.
- `doctrine/atlantis-jungen.md:24-35`, `:91-103`, `:118-150`, `:152-241`, `:249-299`, `:301-376` — darkness and seizure, psychiatrist, rites, gang, mission board, vice, the 3D dialogue promise, torture, interrogation, splicing, graduation.
- `doctrine/jungen-manual.md:50-54`, `:60-62`, `:72-88` — 'darkness is not sin. It is fuel', witnesses, 'each mission is a gift'.
- `src/game/madchenOperations.ts` (bloodlust, operations, strike methods), `src/game/madchenExecutions.ts`, `src/game/madchenBloodRites.ts`, `src/game/madchenRampage.ts`.
- `src/game/jungenEngine.ts`, `src/game/jungeTargetOps.ts`, `src/game/jungenMissionBoard.ts`, `src/game/madchenStrikeCine.ts`.
- `src/components/MadchenOperationsPanel.tsx`, `src/components/JungenOperationsPanel.tsx`, `src/components/JungenMissionBoardPanel.tsx`, `src/components/SchoolStrikePanel.tsx`.
- `src/components/MadchenStrikeCinematic3D.tsx`, `src/components/Zersetzung3D.tsx`, `src/components/ImperiumWorld3DView.tsx` (landmark cameras, dynamic slots, Jungen post), `src/App.tsx` handlers and mounts.
- `src/game/arenaFinisher.ts`, `src/game/arenaHumiliation.ts`, `src/components/CombatArena3D.tsx` finisher references — the reusable arena beat grammar.
- `src/game/progressionGuide.ts:627-760` — the player-facing school guidance.
- Test files read: `src/game/jungenCareer.test.ts:146-172` (pins the proof-free rite sequence), `src/game/jungenEngine.test.ts:167-208`, `:349-369`. Other `madchen*` and `jungen*` test files were only listed by name.
- Unverified: runtime feel, audio, performance, and the actual look of any browser session — this seat read code only.
- `src/game/jungenBoardUi.ts` and `src/game/jungenStory.ts` were seen only through imports and tests, not read in full; `src/game/arenaVerdictCamera.ts` (the arena verdict camera planner the art seats cite) was not read by this seat.
- `src/game/madchenEngine.ts:22` (MADCHEN_TRAINING_CYCLES = 4) and `src/game/strategyEngine.ts:4016-4029`, `:4066`, `:4073` — the arena-settlement lines that feed the blood-rite record and the elite briefing.

## Findings

### 1. The signature escalator of each school is a free, repeatable clicker

- `MadchenOperationsPanel.tsx:80-94` renders '🎲 Bloodlust roll · +6–12' for every enrolled girl after First Blood, with the title 'Roll the same 6–12 bloodlust die as a cycle advance. Does not advance training — Elite still needs four cycles.' `src/App.tsx:3825-3835` calls `rollMadchenBloodlust`, and `src/game/madchenOperations.ts:289-316` gives +6–12 per call with no per-cycle cap, no coin, no heat and no victim.
- At 22 bloodlust from First Blood (`src/game/madchenOperations.ts:216-217`), seven to eight clicks put her at or over the 90 trigger (`src/game/madchenRampage.ts:30`). The next cycle then runs the seeded rampage and sets `graduated: true` (`src/game/madchenRampage.ts:176-178`).
- For the Jungen, `src/App.tsx:3929-3944` calls `performJungenRite(campaign, heirId, kind)` with no proof argument, while `src/game/jungenEngine.ts:291-369` accepts an empty proof and falls back to the boy's own id for every target field; `src/components/JungenOperationsPanel.tsx:371-384` is a single button per step. `src/game/jungenCareer.test.ts:153-158` seals all four in a loop and asserts success.
- The darkness die (`src/game/jungeTargetOps.ts:201-244`, `SchoolStrikePanel.tsx:214-224`) rolls 6–12 per click, repeatable in the cycle per that file's own comment at `jungeTargetOps.ts:198`. With ritual rises of 18/12/15/20 (`src/game/jungenEngine.ts:50-55`) the die is the fastest route to the 85 seizure threshold (`src/game/jungenEngine.ts:43`).
- **Psychology:** a variable-ratio button is cheap dopamine. It removes the need to risk a mission, pick a person, or want anything from the world. The player is not 'giving in to the shadow'; they are pressing a button until the number bar fills.

### 2. The bloodlust ledger inverts the doctrine and rewards idling

- Doctrine: 'A win at first blood adds twenty-two to her bloodlust; every later win adds eight' (`doctrine/atlantis-maedchen.md:32-33`). Engine: first victory +22, every later victory −8, with the comment 'every ordinary win after it *sates* the hunger (lowers bloodlust)' and the briefing 'bloodlust eases to N' (`src/game/madchenOperations.ts:214-240`).
- At the same time `src/game/madchenOperations.ts:318-341` adds 6–12 to every post-First-Blood girl each cycle, and the panel repeats the consequence: 'Her hunger rises with each cycle — the arena only eases it' (`MadchenOperationsPanel.tsx:288`). `progressionGuide.ts:686` says the same.
- So the 90 trigger for the dramatic Fourth Blood rampage (`doctrine/atlantis-maedchen.md:18-20`) is reached by *not* playing the arena; winning is the one thing that slows it. A player who follows the fantasy of the bloodthirsty girl is punished by the numbers; a player who opens the panel and idles is rewarded.
- The quiet ladder is also inverted against doctrine: the doctrine says 'Chance rises with bloodlust' (`doctrine/atlantis-maedchen.md:44`), but `src/game/madchenOperations.ts:383-388` subtracts 0.004 per point of bloodlust above the rung's cost ('blood-drunkennes'). At 100 bloodlust, sabotage's chance is 0.62 − 85×0.004 = 0.28 before heat and any bonus is applied.
- This could be a deliberate, interesting statement ('too much hunger spoils the hand') but it is nowhere voiced; the panel instead quotes only 'X% chance' (`src/game/madchenOperations.ts:389`). The player is left with a number that falls when they do what the lore says to do.

### 3. The Four Bloods copy and the four-drill gate both leak

- `doctrine/atlantis-maedchen.md:55-58` and `MadchenOperationsPanel.tsx:127` promise 'Bloods N/4 · Drills N/4'. The panel's own description at `MadchenOperationsPanel.tsx:109-114` says each blood demands 'higher bloodlust with one more slay and one more humiliation', but the definitions at `src/game/madchenBloodRites.ts:56-61` give rites 1–3 no bloodlust requirement at all, and rite 4 is bloodlust 90 only.
- `src/game/madchenRampage.ts:157-159` checks only `completed >= 3` and `bloodlust >= 90`; `:176-178` then sets `graduated: true`. It never reads `trainingCycles`. A girl with zero drills can go First Blood bout → Second Blood bout → Third Blood bout → dice → next cycle → 'Mädchen · Elite'.
- `MadchenOperationsPanel.tsx:165-167` still tells her 'Finish the remaining N drill(s) to become Elite' and `src/game/strategyEngine.ts:4066` prints 'four drills, four bloods, one blade' even when the drills were skipped.
- The Jungen gate is the honest one — graduation is `drills >= 4 && all rites` (`src/game/jungenEngine.ts:146-151`), pinned at `src/game/jungenEngine.test.ts:167-171`. The asymmetry reads as favouritism: her blood is worth more than his rites.

### 4. Three Mädchen doors to violence, three different locks, and copy that lies

- `MadchenOperationsPanel.tsx:50-58` tells the player 'four methods answer: assassinate, Zersetzung, torture, humiliate'. Her two blades are only humiliate and assassinate (`src/game/madchenOperations.ts:520-551`; `SchoolStrikePanel.tsx:268-274`); Zersetzung and torture are the Jungen methods (`jungenTargetOps.ts:94-119`). The same panel's ladder caption says 'sabotage, bombing, assassination' (`MadchenOperationsPanel.tsx:184`).
- The executions list says 'Anyone is fair game — bloodlust decides… No Elite rank needed — only her hunger' with thresholds 30/45/60 (`MadchenOperationsPanel.tsx:312-316`), while `SchoolStrikePanel.tsx:269-274` says 'Only a Mädchen · Elite may strike'. `src/game/madchenExecutions.ts:370-455` never checks `graduated`; the elite-only promise is a disabled button, not an engine rule. (The Junge gate is real: `src/game/jungeTargetOps.ts:466`.)
- The ladder the panel renders is seven operations (sabotage, bombing, assassination, kidnapping, arson, garrison_turn, spectacle_execution at `src/game/madchenOperations.ts:51-108`) though the doctrine describes three (`doctrine/atlantis-maedchen.md:37-51`). The extra buttons dilute the intended three-rung narrative and the reason given for each rung.
- **Agency cost:** when the same act sits behind three differently-gated buttons and three contradictory sentences, the player learns the interface is not a contract. They stop reading and click whatever is green.

### 5. The Jungen 'ritual' is a form with four buttons and a dropdown

- Doctrine's centrepiece is 'a 3D interactive dialogue scene in the Civic Quarter streets… an authored tree (20–40 lines) branching on player choice, with real belief and psyche deltas' (`doctrine/atlantis-jungen.md:249-268`), plus street combat (`:283-299`), a humiliation gauge (`:270-277`), torture with technique/subject/audience/vice (`:301-315`), interrogation (`:321-339`) and splicing (`:341-359`).
- In code the four rites take no parameters except the kind: `performJungenRite(campaign, heirId, kind, proof = {})` (`src/game/jungenEngine.ts:291`) with the target defaults at `:331-337`; the panel has no picker (`JungenOperationsPanel.tsx:371-384`). There is no dialogue tree, no belief or psyche consequence beyond `propagandaBelief` from the mission board (`src/game/jungenMissionBoard.ts:969-971`), no street encounter, no humiliation score, no torture audience and no splice output.
- The mission board is the only concrete play: five methods whose differences are numbers only — talk erosion 18, extort 12, intimidate 16, hire_actors 24, destroy_character 36 (`src/game/jungenMissionBoard.ts:131-201`) — selected in `<select>` per target (`JungenMissionBoardPanel.tsx:116-133`) and resolved by one click (`:178-192`). `resolveJungenMission` consumes the entire methods map at once (`src/game/jungenMissionBoard.ts:881-1091`), so targets cannot be worked in sequence and the doctrine's order logic ('breaking the spouse before the authority's letter lands doubles the ruin', `doctrine/atlantis-jungen.md:152-217`) does not exist.
- The result is a toast with 'x/3 broken… +DA, +favour… Darkness A → B' (`src/game/jungenMissionBoard.ts:1039-1043`). The 'legend' the manual promises a Junge who breaks a marriage (`doctrine/jungen-manual.md:72-80`) is a summary string; nobody in the world reacts.
- **Psychology:** the dark-triad player wants complicity and cleverness — the pleasure of having found the exact lever. A dropdown whose options differ only in erosion percentage offers neither; it offers an ethics-free spreadsheet.

### 6. The staged strike is a three-second void with two generic bodies

- `MadchenStrikeCinematic3D.tsx:95-146` builds a new `THREE.Scene`, a fixed `PerspectiveCamera(42…)` at (0.4, 3.1, 8.6) (`:98-100`), its own lights and a bare colonnade floor and pillars (`:138-146`). It is a full-screen overlay (`:323`), not the citadel.
- Both actors are `buildArticulatedHumanoid({ archetype: 'citizen' … })` (`:151-178`). The victim's kind only scales the body (pet 0.72, beast 0.85) and tint (`:148-150`). No character GLB, no heir, no spouse, no named agent is ever the one on the floor.
- Timeline: skippable at 700 ms (`:59`), strike at 800 ms, aftermath at 1350 ms, done at 3000 ms (`:60-72`). No camera movement at all — only actor transforms and blood spheres (`:183-198`, `:248-278`). Nothing mutates the campaign here: 'the engine already wrote the outcome' (`src/game/madchenStrikeCine.ts:13`).
- Wiring is narrow: `src/App.tsx:3836-3846` (executions) and `:3874-3884` (covert operations) call `setStrikeCine`. `onMadchenStrike` — the humiliate/assassinate palette — does not (`:3885-3903`). No Junge handler does: `:3911-3928`, `:3929-3944`, `:3965-4006`.
- `Zersetzung3D` is reachable only from the PolityView propaganda button 'Watch {tech} performed in 3D' (`src/components/PolityView.tsx:3291` → `src/App.tsx:3484-3486`). `src/components/Zersetzung3D.tsx:113-117` also builds one anonymous citizen target; its 'dialogue' is `technique.description` text (`:321-323`, `:370-376`). So the only 3D Zersetzung belongs to a different system and is not a Junge's work.
- **The stage is blind to the method.** Severity is a function of bloodlust alone (`src/game/madchenStrikeCine.ts:47-54`) and the same kill play runs for every covert success (`:113-135`). At the sabotage gate of 15 bloodlust, a successful sabotage plays severity 'blood' — 'a clean cut' (`:37-41`) — with blood and a collapsing victim. The `humiliation` method at its 25-bloodlust gate would play the same. A forum mockery is staged as a murder.
- The scene is read with the pre-strike campaign (`src/App.tsx:3842`, `:3880`), so the number driving the 'severity' is the old bloodlust; an assassination, whose gate is 95, will always show 'decapitate' (`:50-53`).

### 7. What the citadel already has: the sets, the people and the camera

- The world view already has landmark cameras for every site these missions need: `madchen` yard (7.9, 5.35, 20.2 → 8.15, 1.75, 11.9), `forum` (Civic Quarter), `domus`, `nocturne` (Tavern & Vice Domus), `asylum`, `gladiators`, `palace`, plus fourteen others (`src/components/ImperiumWorld3DView.tsx:464-516`). The view starts on `LANDMARK_CAMERAS[initialLandmark]` (`:1656-1660`) and already exposes landmark buttons that reposition the camera (`:9368-9380`).
- The actual household and citizens are in the scene: `DynamicSceneState` carries `citizenSlots`, `spouseSlot`, `heirSlots`, `houndSlot`, `slaveSlots`, `retinueSlots` (`src/components/ImperiumWorld3DView.tsx:712-728`), each a `DynamicActorSlot { x, z, yaw }` (`:698`). `heroPosRef` (`:1493-1509`) gives the walking position to restore, updated by the walk loop (`:8692-8709`, `:9316`).
- The Junge Umbra exists in the world as a static GLB post at (9.78, 11.8) (`src/components/ImperiumWorld3DView.tsx:6617-6765`, `:1192-1198`), with the comment that the Concilium 'has no separate hall in the world yet' and holds the shore lane beside the Mädchen yard.
- The arena beat grammar is already pure and school-aware: `resolveFinisherStyle` (`src/game/arenaFinisher.ts:252`), `finisherImpactDelay` (`:264`), `finisherContactCues` (`:287`), `finisherSoundTimeline` (`:331`), contact gains (`:327`); `humiliationProp` and `HUMILIATION_PROP_DEFS` (`src/game/arenaHumiliation.ts:23-43`); and CombatArena3D's finisher camera push-in (`src/components/CombatArena3D.tsx:1674`), `FINISHER_HOLD_MS` 1200 (`:577`) and `FINISHER_SLOWMO` 0.4 (`:580`), with a rite-aware caption at `:5307-5308`.
- **So the staging ask is buildable without a new renderer**, and two sibling seats have drafted the camera work. The missing psychological half is the payload the stage is handed: the named target, the witness, the method's semantic outcome, and an aftermath.

### 8. Darkness and bloodlust as meaning: fuel and hunger that nobody feels

- The Jungen manual's thesis is 'darkness is not sin. It is fuel' and at 85 'the school's own shadow seizure takes you… maintenance, the way you oil a blade' (`doctrine/jungen-manual.md:50-54`). In code, seizure is a deterministic victim pick at cycle tick: first a gang brother, then the first autonomous agent, then the hired psychiatrist, else a guard (`src/game/jungenEngine.ts:472-486`), committing Asylum or death (`:525-553`), surfaced only as a chronicle line (`:563-639`). `strategyEngine.ts:4833` is the only caller — so the die can be pressed to 85 with no immediate consequence and the victim is not the player's choice.
- The psychiatrist is the sharpest mechanic in the school: a paid service (−(d6+3), once per cycle, four sessions: `src/game/jungenEngine.ts:405-464`) who is also a legal strike target (`src/game/jungeTargetOps.ts:247-290`; `src/game/madchenExecutions.ts:301-332`) and the seizure's third pick (`:479-481`). That is good satire, and good ethics: care is a line in a ledger.
- For the Mädchen, 'bloodlust is a girl's hunger, not her fuel. It climbs on its own every cycle once she has tasted blood' (`src/game/madchenOperations.ts:4-7`) is coherent with the engine — and is precisely why the doctrine's 'every later win adds eight' is the odd line out. As it stands the player's mental model becomes: do nothing, the hunger comes.
- The ethics counters exist — humiliate −6 and assassinate −25 ethical score (`src/game/madchenOperations.ts:520-551`), −6 ethical score and +3 tyranny per Mädchen arena win (`src/game/strategyEngine.ts:4073-4074`) — but no person, crowd or letter answers them back. Ethics as a number is not yet an ethical feeling.

### 9. Pacing: the loop has no held breath

- The doctrine's Strike is 'a short stage in the citadel's night before the verdict read aloud' (`doctrine/atlantis-maedchen.md:61-67`). The code writes the outcome first and the stage after, from the old state (`src/game/madchenStrikeCine.ts:13`, `src/App.tsx:3836-3846`): the player reads the result in a toast, then watches a fixed three seconds they can skip at 700 ms (`MadchenStrikeCinematic3D.tsx:59-72`). There is no decision inside the stage, no pause the player controls, no moment where the outcome could still change.
- The two-paced month (cycle tick: hunger +6–12, training +1, seizure check — `src/game/strategyEngine.ts:4829-4833`) against a 3-second cinematic leaves no building tension; the fastest loop is panel → die → panel.
- The audience the satire depends on is never staged. `doctrine/jungen-manual.md:60-62` says of the gang: 'They are not friends. They are better than friends: they are witnesses.' Not one witness appears in any of the three stages: `src/components/MadchenStrikeCinematic3D.tsx:95-181` builds two rigs and no crowd, and `src/components/Zersetzung3D.tsx:113-117` builds a single unnamed target.

### 10. What the dark-triad player is actually here for — and what would give it to them

- The fantasy under both schools is not cruelty as a number; it is **authorship and being seen**: 'She learns to be chosen — and then to be feared' (`doctrine/atlantis-maedchen.md:3`), 'a name the crowd roars… a place at the fire' (`doctrine/madchen-manual.md:77`), 'the room stood up' (`doctrine/jungen-manual.md:84-88`).
- The dark-triad pull is complicity: choosing who, when, in front of whom; watching the city react to a thing you did; being the only one who knows. The current loop gives the opposite — an anonymous number, a generic citizen, a toast.
- Four psychological requirements for the 3D wave: (a) **a named face** — the actual heir, agent, spouse or pet from the world's own slots; (b) **a witness** — the gang brother, the yard crowd, the psychiatrist she was just hired from, so humiliation is visibly witnessed; (c) **a method-true outcome** — mockery and a burnt stall are not a beheading; (d) **an aftermath** — the Asylum entry, the empty chair, the next cycle's cold stare, read from the state the ledger wrote.
- With those four, the same 3-second beat becomes a moral event; without them, a richer camera only frames an empty room.
- **The design brief's question, answered:** the Mädchen path plays as a clicking game wearing a blood-rite costume, and the Jungen path plays as a form wearing a shadow-school costume — see the doctrine-to-code ledger (§12) for the ten places they part company.

### 11. Satire and ethics: the joke is told, not staged

- The schools satirise the elite finishing school that manufactures cruelty as polish, and the psychiatrist as the institution's maintenance man (`doctrine/jungen-manual.md:50-54`). The copy is genuinely sharp; the psychiatrist as a strikeable target (`src/game/jungeTargetOps.ts:247-290`, `src/game/madchenExecutions.ts:301-332`) is a fine running gag about therapeutic care inside a regime.
- Satire needs a straight face to bounce off: a victim with a name, a bystander who sees, an institution that records. `src/game/madchenExecutions.ts:301-332` bulks the target list with four rotating fictional citizens (`MADCHEN_CITIZEN_NAMES`) who exist nowhere else; `src/game/jungenMissionBoard.ts:131-201` turns the victim's ruin into an erosion integer. The joke lands as a label, not as a scene.
- The 'ethics' the sheet prints (`src/game/madchenOperations.ts:520-551`) is an accounting entry; the deed ledger (`src/game/madchenOperations.ts:465`) is a log. No character in the world ever confronts the player. The satire is safe because nothing can be said back.
- And when the game does threaten a real person with real weight — the hired psychiatrist seized at 85 (`src/game/jungenEngine.ts:479-481`) — the event is a chronicle string at cycle tick, never shown to the player who engineered it. The best beat in the school is left in a text column.

### 12. Doctrine-to-code ledger: what the player is told versus what happens

| Doctrine says | Code does | What the player lives through |
| --- | --- | --- |
| 'every later win adds eight' (`doctrine/atlantis-maedchen.md:32-33`) | `recordMadchenArenaVictory` applies −8 after the first (`src/game/madchenOperations.ts:214-218`) | wins cool her; idling heats her (`src/game/madchenOperations.ts:318-341`) |
| 'Chance rises with bloodlust' (`doctrine/atlantis-maedchen.md:44`) | 0.004 deducted per point above the rung (`src/game/madchenOperations.ts:383-388`) | higher hunger makes quiet work worse, with no explanation |
| four drills and four bloods for Elite (`doctrine/atlantis-maedchen.md:55-59`) | rampage sets `graduated: true` with no drill check (`src/game/madchenRampage.ts:157-178`) | Elite after zero drills |
| each blood demands higher bloodlust (`MadchenOperationsPanel.tsx:109-114`) | rites 1–3 have no bloodlust field (`src/game/madchenBloodRites.ts:56-61`) | requirement chips show only a tick |
| 'Only a Mädchen · Elite may strike' (`SchoolStrikePanel.tsx:269-274`) | `madchenStrike` never checks graduation (`src/game/madchenExecutions.ts:370-455`); panel says 'No Elite rank needed' (`:312-316`) | anyone enrolled can kill |
| three quiet rungs: sabotage, bombing, assassination (`doctrine/atlantis-maedchen.md:37-51`) | seven operations rendered (`src/game/madchenOperations.ts:51-108`) | a seven-button ladder with diluted narrative |
| four mind rites with dialogue, audience, subject, mutagen (`doctrine/atlantis-jungen.md:118-150`) | four one-click buttons with no parameters (`JungenOperationsPanel.tsx:371-384`, `jungenEngine.ts:291-369`) | a checklist |
| 3D authored dialogue tree, 20–40 lines (`doctrine/atlantis-jungen.md:249-268`) | `<select>` per target, one 'Answer' click (`JungenMissionBoardPanel.tsx:116-192`) | a spreadsheet that toasts a summary |
| strike staged in the citadel's night *before* the verdict (`doctrine/atlantis-maedchen.md:61-67`) | ledger first, stage built from the old state (`App.tsx:3836-3846`, `madchenStrikeCine.ts:13`) | toast, then three fixed seconds |
| severity by bloodlust for the execution (`doctrine/atlantis-maedchen.md:64-67`) | same severity for every covert success (`madchenStrikeCine.ts:47-54`, `:113-135`) | a forum mockery staged as a killing |
## Wave-2 task

### W2-PSYCH-117-03 — Give the deed a witness: a pre-commitment beat, a named face, a method-true outcome and an aftermath for both schools

Player-psychology lane, after the stage exists; a pure `src/game/strikeWitness.ts` plus wiring in `src/App.tsx`, `src/game/madchenStrikeCine.ts`, `src/game/jungenEngine.ts` and the two school panels. It supplies the payload the world-camera stage is handed, and the beats that make the player an author. (a) Pre-commitment: before any ledger write, the strike panel names the person (name, role, household relation, what the city will read) and requires a confirm; Cancel costs nothing. (b) Payload: the scene object carries `targetId`, `targetKind`, `location` (Mädchen yard, the target's landmark, or `JUNGEN_UMBRA_SITE`), and a `witnesses` list — for a school act at least one (gang brothers present, the yard crowd, the hired psychiatrist); the staged actor is the world's slot for that id, never an anonymous stand-in. (c) Method truth: a pure outcome classifier keyed on the ledger's deed — humiliate is shown alive and publicly mocked, sabotage/bombing show a ruined place, torture/interrogation show a restrained subject — and the bloodlust severity ladder applies only to lethal deeds; fix `madchenStrikeCine.ts:47-54` reading success at 15 bloodlust as 'a clean cut'. (d) Aftermath: the verdict/Asylum/heat line is shown after the beat, not toasted before it, and names the actual receiver from state. Acceptance: unit tests prove (i) every lethal staged deed payload has a non-empty `witnesses` and a `targetId` present in the campaign or a synthesised name card; (ii) a humiliate payload never resolves to a gore severity, and sabotage/bombing never resolve to 'dismember'/'decapitate' (currently possible at `madchenStrikeCine.ts:47-54`); (iii) the App ordering is stage-then-consequence for at least the two existing `setStrikeCine` handlers (`App.tsx:3836-3846`, `:3874-3884`); (iv) existing `madchenStrikeCine.test.ts` and the whole unit fleet stay green. Files: `src/game/strikeWitness.ts` (new), `src/game/strikeWitness.test.ts` (new), `src/game/madchenStrikeCine.ts`, `src/game/mad... (line truncated to 2000 chars)

## Confidence

- **High** on what the code does: every claim above is a direct read of the cited line in the working tree during this seat; arithmetic (bloodlust 22 + 7–8 dice, sabotage 0.62 − 0.34) is shown inline.
- **High** on the doctrine divergences: the quoted sentences and the cited engine lines are both in front of the reader; no inference beyond the comparison.
- **Medium** on the psychological reading (farming, satiation, complicity): it is an interpretation of mechanics and copy, not a measurement. No players were observed, no telemetry exists in the tree.
- **Unverified by execution**: no app was opened, no test run by this seat; the 3D/static-camera claims come from reading render code; the `node scripts/gamedev-wave.mjs --wave 117` gate result quoted to the lead is the run after this file landed (other seats' reports must also be present for it to pass).
- **Unverified by design**: sibling seats' reports were not read except their Wave-2 titles, to keep this task unique; overlaps with the art and economy lanes are unavoidable and expected in the synthesis.
- **Could raise confidence**: one real browser session on Mädchen → First Blood → a run of dice clicks to 90 → cycle tick, and four Jungen rite-button presses; a trace of whether the toast or the overlay appears first; a read of `madchenRampage.test.ts` for whether zero-drill graduation is pinned as intended behaviour.
- **Limit of this seat**: read-only; no app, tests, doctrine or other seats' files were edited. All line numbers are as read in this session and may drift with sibling edits.

Only file written is this report. No app/tests/git changes.
