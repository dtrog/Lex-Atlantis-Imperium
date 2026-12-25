# Wave 117 — Player kinds: the Mädchen are a path, the Jungen are a lottery

Seat 11, Player kinds. Review question: who the school system is for, whether every kind has a path, the Mädchen vs Jungen capability split, and where the two schools differ in play — including where the missions are staged. All line numbers are as read in this checkout.

## Verdict

**Fail — two Elite schools exist, but the game only signs the player up for one of them.** The Mädchen road is the road the game advertises: it is the last step of the five-step new-player arc (`src/game/newPlayerPath.ts:54-60`), the first domestic branch of the guided next step (`src/game/progressionGuide.ts:627-772`), and the only school a house with just its first child can see. The Jungen road is real and cheap to enter — no dinarii, no stage gate — but it is reached through a birth-order and stat lottery the player cannot see when choosing a child's Focus (`src/components/PolityView.tsx:4590-4600`).

- **A daughter is always a Mädchen candidate; a son usually is not a Jungen one.** The firstborn is always a daughter (`src/game/lifeSimEngine.ts:1248-1251`), and at neutral parents every daughter clears `MADCHEN_POTENTIAL` 14 (`src/game/madchenEngine.ts:17`, `:40`). A son reaches mind 16 (`src/game/jungenEngine.ts:34`) only 24% (Martial), 60% (Commerce) or 76% (Jurisprudence, Intrigue) of the roll, and tutoring can only lift his Focus stat (`src/game/lifeSimEngine.ts:1409-1431`), so a low-mind Martial son can never be corrected.
- **A daughter-only house is never told a second school exists.** The Jungen panel returns `null` without a male heir (`src/components/JungenOperationsPanel.tsx:478-481`), the new-player arc has no Jungen step (`src/game/newPlayerPath.ts:54-60`), and the guide reaches its Junge branches only after three Mädchen branches have returned (`src/game/progressionGuide.ts:627-772`).
- **The Mädchen build tree is a fiction; the Jungen has no build tree.** The four disciplines (`src/game/madchenTraining.ts:19-60`) are never offered as a choice; the one production call passes no focus (`src/game/strategyEngine.ts:4785`), so every daughter drills gladius (`src/game/madchenEngine.ts:145-148`, `:158`).
- **In play the schools are asymmetric, not mirrored.** The Mädchen run an arena blood ladder (`src/game/madchenBloodRites.ts:218-338`), then a seven-rung covert chain of sabotage → bombing → assassination plus executions (`src/game/madchenOperations.ts:51-108`, `:357-390`; `src/game/madchenExecutions.ts:170-194`). The Jungen run a household grievance machine — rites, gang, dosage, psychiatrist, seizure (`src/game/jungenEngine.ts:291-369`, `:405-464`, `:563-639`) — and then a text-only petition board (`src/game/jungenMissionBoard.ts:684-695`, `:881-1010`).
- **Both schools begin and end in the 2D polity panel.** The four world school landmarks only route to the polity theater (`src/components/ImperiumWorld3DView.tsx:1151-1186`, `:1191-1202`); the yard board is a read-only roll (`src/game/madchenYardStory.ts:102-141`); both strike-palette handlers open no scene (`src/App.tsx:3885-3903`, `:3911-3928`). The one existing 3D Zersetzung is wired from a propaganda button, not the school (`src/components/PolityView.tsx:3291` → `src/App.tsx:3484-3487`).
- **There is no third kind of Elite.** The only Elite marks are the two school ranks (`src/game/madchenEngine.ts:57-63`; `src/game/jungenEngine.ts:124-127`); a player who wants a clean, civic or scholarly Elite has no ladder.

## Evidence inspected

- `docs/gamedev-team/wave-117/00-brief.md:1-82` — question, report contract, seat table.
- `doctrine/atlantis-maedchen.md:9-67`; `doctrine/madchen-manual.md:33-40`, `:63` — the four bloods, thresholds, the four taught drills (Obedience, Blade, Silence, Blood), the second ladder.
- `doctrine/atlantis-jungen.md:39-49`, `:62-68`, `:120-129`, `:341-376`; `doctrine/jungen-manual.md:52` — the sixteen marks, darkness, rites, graduation.
- `src/game/newPlayerPath.ts:54-60`, `:260-299`; `src/game/progressionGuide.ts:173-217`, `:365-398`, `:627-772` — arc, stage derivation, guide order.
- `src/game/lifeSimEngine.ts:1188-1196`, `:1241-1251`, `:1286-1310`, `:1395-1450` — birth order, Focus stats, roll, tutoring.
- `src/game/madchenEngine.ts:16-45`, `:96-193`; `src/game/madchenTraining.ts:19-60`, `:98-133`; `src/game/madchenBloodRites.ts:56-71`, `:218-338`; `src/game/madchenOperations.ts:51-108`, `:357-390`, `:403-481`, `:520-551`; `src/game/madchenExecutions.ts:43-71`, `:170-194`, `:370-485`.
- `src/game/jungenEngine.ts:34-62`, `:101-192`, `:199-248`, `:291-369`, `:405-464`, `:563-639`; `src/game/jungeTargetOps.ts:89-119`, `:247-290`, `:351-446`, `:455-589`; `src/game/jungenMissionBoard.ts:684-695`, `:752-805`, `:881-1010`.
- `src/components/PolityView.tsx:4590-4600`, `:4795-4830`, `:4924-4948`, `:3291`; `src/components/MadchenOperationsPanel.tsx:43-57`, `:102-174`, `:304-353`; `src/components/JungenOperationsPanel.tsx:178-240`, `:371-384`, `:478-571`; `src/components/SchoolStrikePanel.tsx:48-53`, `:117-227`, `:229-312`; `src/components/JungenMissionBoardPanel.tsx:50-201`, `:313-366`.
- `src/components/ImperiumWorld3DView.tsx:1148-1202`, `:6605`, `:6721`, `:9519-9535`, `:10140-10149`; `src/game/madchenYardStory.ts:97-141`; `src/components/MadchenStrikeCinematic3D.tsx:200-378`; `src/components/Zersetzung3D.tsx:19-70`.
- `src/App.tsx:3822-3846`, `:3885-4006`, `:5314-5318`; `src/game/actionGating.ts:158-202`; `src/components/CombatArena3D.tsx:2340-2358`, `:3601-3607`.
- Copy surfaces read: `src/game/madchenYardStory.ts:139` (the yard's closing line); the stale four-method dossier copy is `src/components/MadchenOperationsPanel.tsx:53-57`.
- Tests reviewed for what they pin, not executed: `src/game/jungen*.test.ts`, `src/game/madchen*.test.ts`; `tests/e2e/jungen-shadow-proof.mjs`, `tests/e2e/madchen-yard.mjs`, `tests/e2e/madchen-strike-cinematic.mjs`, `tests/e2e/madchen-blood-rites.mjs`.

## Findings

### 0. Who this is for: three players and what each is offered

- **The sand-and-glory player.** Gets a full rail: born candidate, free enrolment, four arena bloods, an Elite mark, then a blade palette with a 3D stay for executions and operations (`src/App.tsx:3836-3846`, `:3874-3884`; `src/components/SchoolStrikePanel.tsx:48-53`). Every Mädchen is a candidate by construction (`src/game/lifeSimEngine.ts:1248-1251`; `src/game/madchenEngine.ts:36-45`), so this player never has to plan.
- **The schemer who wants the shadow school.** Gets nothing at birth: no Jungen step (`src/game/newPlayerPath.ts:54-60`), no panel without a son (`src/components/JungenOperationsPanel.tsx:478-481`), no Focus hint (`src/components/PolityView.tsx:4590-4600`). To become eligible he must father a second child and win a hidden 24–76% roll (`src/game/jungenEngine.ts:101-116`; measured, section 2), and then still sits behind every Mädchen branch in the guide (`src/game/progressionGuide.ts:627-772`).
- **The player who wants a civic, merchant or scholarly Elite.** Gets nothing: the only Elite labels are the two schools (`src/game/madchenEngine.ts:57-63`; `src/game/jungenEngine.ts:124-127`), and no panel offers a non-school elite grade.
- **The house with no son yet** — the default first cycle — sees no Jungen copy at all (`src/components/JungenOperationsPanel.tsx:478-481`), while the guide spends the slot on the Mädchen (`src/game/progressionGuide.ts:695-711`). The first school a player ever learns about is always the blade school.

### 1. Firstborn is a daughter, so the default house is a Mädchen house
`heirGenderForOrdinal` returns a daughter for odd birth ordinals and a son for even (`src/game/lifeSimEngine.ts:1248-1251`); the ordinal comes from `nextHeirBirthOrdinal` (`src/game/lifeSimEngine.ts:1241-1246`; asserted at `src/game/lifeSimEngine.test.ts:911-912`). The naming suggestion uses the same parity (`src/components/PolityView.tsx:4604`). On the neutral parent stats assumed by the roll (`src/game/lifeSimEngine.ts:1305`, fallback 6), grit — might + agility + resilience — for the four Focuses spans Martial 20–32, Jurisprudence 15–27, Intrigue 17–29, Commerce 16–28; every value is ≥ `MADCHEN_POTENTIAL` 14 (`src/game/madchenEngine.ts:17`, `:40`), so the first child is always enrolable.

### 2. A son's admission is a dice roll the Focus pick decides, silently
`hasJungenPotential` needs male plus intellect + cunning ≥ 16 (`src/game/jungenEngine.ts:34`, `:101-116`). With the same neutral parents, mind spans Martial 10–18, Jurisprudence 13–21, Intrigue 13–21, Commerce 12–20 — pass rates 24% / 76% / 76% / 60%, enumerating the five-value variance (`src/game/lifeSimEngine.ts:1188-1196`) over the per-stat roll (`src/game/lifeSimEngine.ts:1300-1308`). The Focus select shows only stat pairs (`src/components/PolityView.tsx:4590-4600`) and is fixed before the sixteen marks are ever named. Tutoring lifts only `statKeyByFocus` (`src/game/lifeSimEngine.ts:1409-1414`, `:1428-1431`), so a Martial son's mind is untouchable. At lower parent stats (4) the Jurisprudence pass rate falls to 40% and Commerce to 24% by the same enumeration, so the lottery tightens for poor houses. The standard's own refusal line names his number (`src/game/jungenEngine.ts:112`; surfaced at `src/components/JungenOperationsPanel.tsx:217-222`), but only after the son exists.

### 3. One school is taught, the other must be discovered
- The new-player arc is five steps and ends at a Mädchen (`src/game/newPlayerPath.ts:54-60`); step 5 is titled "Obtain an Atlantis Mädchen" (`:290`) and its reward promises "the camps, the four bloods, Elite" (`:292`). The arc never names the Jungen, and its no-candidate hint is Mädchen-only: "tutoring a Martial daughter (75 DA a tier) adds +1 might each tier" (`src/game/newPlayerPath.ts:283`).
- The Jungen panel exists only when a male heir exists (`src/components/JungenOperationsPanel.tsx:478-481`); a house with only its firstborn daughter therefore has no Jungen UI, no Jungen hint, and (through the arc) no Jungen mention anywhere in guidance.
- `getGuidedNextStep` is Mädchen-first and returns on its first applicable branch: drilling girl (`src/game/progressionGuide.ts:627-672`), Elite girl with an open operation (`:673-694`), eligible girl (`:695-711`); only after those come graduate Junge (`:713-730`), drilling Junge (`:731-755`) and eligible son (`:756-772`). Since a firstborn daughter is always `eligible`, branch (c) returns before any Junge branch can be reached.
- What a son's house does see: the candidate card reads "Candidate" / "Not of the Jungen" with `check.reason` (`src/components/JungenOperationsPanel.tsx:197-222`), and the heir card offers the enrol button only when `hasJungenPotential` passes (`src/components/PolityView.tsx:4811-4820`); no reason is shown on the heir card itself.

### 4. The Mädchen build tree is unreachable; the Jungen has no build tree at all
`MADCHEN_DISCIPLINES` names gladius, silence, venom and beastmastery, each with its own boon (`src/game/madchenTraining.ts:19-60`), but no component offers a choice among them (no consumer of `gladius` or `beastmastery` under `src/components`). The one production call is `stepMadchenTraining(...)` with no focus (`src/game/strategyEngine.ts:4785`), which defaults to `'gladius'` (`src/game/madchenEngine.ts:145-148`, `:158`), so silence, venom and beastmastery never level. The "Drills N/4" the player reads (`src/components/MadchenOperationsPanel.tsx:78`, `:121`, `:127`) is the legacy `trainingCycles` counter (`src/game/madchenEngine.ts:172-175`), not a discipline level. The Jungen's only sequence is the fixed order (`src/game/jungenEngine.ts:58`); its agency lies in targets, gang, dose and the board (next section).

### 5. Where the two schools differ in play (capability split)
| Axis | Mädchen | Jungen |
|---|---|---|
| Entry | female, grit ≥14 (`src/game/madchenEngine.ts:36-45`) | male, intellect + cunning ≥16 (`src/game/jungenEngine.ts:101-116`) |
| Progression | four arena bloods (`src/game/madchenBloodRites.ts:218-338`), four discipline levels (`src/game/madchenTraining.ts:108-111`), bloodlust tiers (`src/game/madchenOperations.ts:172-178`) | four cycles + four rites (`src/game/jungenEngine.ts:146-151`), darkness 0–100 and seizure ≥85 (`:43`, `:563-639`) |
| Elite-only blades | assassinate, humiliate (`src/components/SchoolStrikePanel.tsx:48-53`; table `src/game/madchenOperations.ts:520-551`) | Zersetzung, torture (`src/game/jungeTargetOps.ts:89-119`), one strike per target per cycle (`:482-489`) |
| Rank-free violence | four execution classes at bloodlust 30 / 45 / 60 (`src/game/madchenExecutions.ts:43-71`, `:170-194`) | none; board and palette both lock on Elite (`src/game/jungenMissionBoard.ts:684-695`) |
| Quiet ladder | seven covert operations, Elite-only, sabotage → bombing → assassination chain (`src/game/madchenOperations.ts:357-390`) | mission board: four petitions a cycle, two to four targets each, five methods, outbid queue, escalate (`src/game/jungenMissionBoard.ts:58-91`, `:752-805`) |
| Household machinery | heat 0–100, locked at 80, cools 8 a cycle (`src/game/madchenOperations.ts:254-269`, `:379`) | psychiatrist four sessions, gang ≤4, three vice doses, patron favour and perks (`src/game/jungenEngine.ts:45-47`; `src/game/jungenMissionBoard.ts:204-235`) |

### 6. The two loops are not equally played
- The Mädchen road is an arena career: the blood-rite CTA launches a spectator bout (`src/App.tsx:3822-3824`, `:1450-1482`), First Blood is stamped by the arena result (`src/game/strategyEngine.ts:3993`, `:4016-4021`), and the Elite blades, executions and operations each get a strike scene (`src/App.tsx:3836-3846`, `:3874-3884`, `:3885-3903`). Even that scene is a standalone overlay with its own renderer (`src/components/MadchenStrikeCinematic3D.tsx:323`, mounted `src/App.tsx:5314-5316`); it does not reuse the arena's finisher hold (`src/components/CombatArena3D.tsx:2340-2358`, `:3601-3607`).
- The Jungen road is four button seals plus four cycle ticks: `src/App.tsx:3929-3944` calls `performJungenRite(campaign, heirId, kind)` with no proof, and the engine falls back to the boy as his own target (`src/game/jungenEngine.ts:325-345`). No arena, no cost, no scene, no victim. The shadow path is cheaper to reach and emptier to play than the blade path.
- Graduation pays the same either way: +30 DA and +5 crowd favour (`src/game/madchenEngine.ts:25-28`; `src/game/jungenEngine.ts:38-39`). Only the Mädchen graduate also gains the combat bonus (`src/game/madchenEngine.ts:28`), so a profit-maximising player has no reason to chase the less visible school.
- On the board the targets are abstractions: `jungenMissionTargetOutcome` changes resolve, belief, darkness and heat only (`src/game/jungenMissionBoard.ts:752-805`), and `resolveJungenMission` books reward, favour, rival influence and a deed (`:881-1010`) without naming a world actor or opening a scene. The petition text is the whole mission (`src/components/JungenMissionBoardPanel.tsx:148-155`, `:178-192`).
- School strike buttons are also asynchronous to the world: `onJungeStrike` ends in a toast and no `setStrikeCine` (`src/App.tsx:3911-3928`), and `onMadchenStrike` likewise (`src/App.tsx:3885-3903`), so the Elite palette — the most expensive thing either school unlocks — is the one place with no 3D follow-through.

### 7. In the world the schools are signposts to the 2D panel, not stages
- The yard, Vanguard and drillmaster landmarks carry `actionTarget: { kind: 'theater', theater: 'polity' }` (`src/components/ImperiumWorld3DView.tsx:1151-1186`), as does the Junge Umbra ("Open Civic Dossier", `:1191-1202`). Selecting the yard renders a read-only roll of names and drill counts (`src/components/ImperiumWorld3DView.tsx:10140-10149`; `src/game/madchenYardStory.ts:102-141`). No world3d control enrols, drills, rolls, doses or strikes.
- The yard's proximity bubble says "click the yard or the Vanguard for the Roll" (`src/components/ImperiumWorld3DView.tsx:9532`), and the roll's closing line says "4 drills make a Mädchen" (`src/game/madchenYardStory.ts:139`), while graduation actually needs one discipline at level 4 plus the four bloods (`src/game/madchenTraining.ts:108-111`); there is no proximity bubble for the Junge Umbra at all.
- The one existing 3D Zersetzung hangs off the Polity propaganda action (`src/components/PolityView.tsx:3291` → `src/App.tsx:3484-3487`), never off the Jungen school's Zersetzung button; its target is a selected agent, not a school-chosen target (`src/components/Zersetzung3D.tsx:19-24`).
- The arena camera the brief wants to imitate is internal to `CombatArena3D` — a finisher hold of 1200 ms and 0.4 slow-motion aimed at the target (`src/components/CombatArena3D.tsx:578-580`, `:2340-2358`) — so no shared camera contract exists yet for either school.

### 8. Choice is not expressed anywhere in the UI
The heir card simply shows whichever school button the roll allows: Mädchen when `hasMadchenPotential`, Jungen when male and `hasJungenPotential` (`src/components/PolityView.tsx:4795-4830`). A player with both a daughter and an eligible son sees both sections (`src/components/PolityView.tsx:4924-4948`) but is never asked to choose, and the guide still spends its turn on the daughter (`src/game/progressionGuide.ts:695-711`). The only Elite labels are the two school ones (`src/game/madchenEngine.ts:57-63`; `src/game/jungenEngine.ts:124-127`).

### 9. The two rails, click for click

| Step | Mädchen | Jungen |
|---|---|---|
| Birth | first child is a daughter (`src/game/lifeSimEngine.ts:1248-1251`); every Focus clears grit 14 (`src/game/madchenEngine.ts:36-45`) | second child; Focus decides whether mind reaches 16 (`src/game/jungenEngine.ts:101-116`) |
| Enrol | heir-card button, free (`src/components/PolityView.tsx:4795-4803`; `src/game/madchenEngine.ts:71-96`) | `heir-jungen-enrol-${id}` or candidate-card enrol, free (`src/components/PolityView.tsx:4811-4820`; `src/components/JungenOperationsPanel.tsx:223-237`; `src/game/jungenEngine.ts:154-192`) |
| Time | one discipline point per cycle, one `trainingCycles` point, +1 combat level (`src/game/madchenEngine.ts:156-182`) | one cycle per tick, four cycles (`src/game/jungenEngine.ts:234-248`) |
| Actions | bloodlust die and arena bloods through "To the sand" (`src/components/MadchenOperationsPanel.tsx:80-95`, `:155-164`; `src/App.tsx:3822-3824`) | one "Seal the {rite} rite" button per rite, four in fixed order (`src/components/JungenOperationsPanel.tsx:371-384`; `src/game/jungenEngine.ts:58`) |
| Elite | one discipline at level 4 plus all four bloods (`src/game/madchenTraining.ts:108-111`; `src/game/madchenBloodRites.ts:218-338`) | four cycles plus four rites (`src/game/jungenEngine.ts:146-151`) |
| After | blades on any target (`src/components/SchoolStrikePanel.tsx:117-227`), executions (`src/game/madchenExecutions.ts:170-194`), seven covert rungs (`src/game/madchenOperations.ts:357-390`) | blades on any target (`src/game/jungeTargetOps.ts:455-589`), four-petition board (`src/game/jungenMissionBoard.ts:881-1010`) |
| 3D | only from executions and operations (`src/App.tsx:3836-3846`, `:3874-3884`) | none from any school action (`src/App.tsx:3911-3928`, `:3929-3944`) |

The table makes the asymmetry concrete: the Jungen rail has fewer distinct actions and no scene at any point, while the Mädchen's rank-free layer — executions — is itself work the Jungen cannot do before Elite (`src/game/jungenMissionBoard.ts:684-695`).

### 10. Where the playable game diverges from the doctrine a player reads

- Doctrine teaches four drills — Obedience, the Blade, Silence, Blood (`doctrine/madchen-manual.md:33-40`) — and gates the quiet ladder on Elite (`doctrine/madchen-manual.md:63`). In code the four disciplines are never chosen (`src/game/madchenTraining.ts:19-60`; `src/game/strategyEngine.ts:4785`), and the dossier's "Drills N/4" is the cycle counter, not a drill identity (`src/components/MadchenOperationsPanel.tsx:121`, `:127`).
- Doctrine's Jungen path is a dialogue tree with theatre and audience choices (`doctrine/atlantis-jungen.md:120-129`, `:243-268`); the playable Elite Zersetzung and torture are one deterministic `jungeStrike` behind two buttons (`src/game/jungeTargetOps.ts:89-119`, `:501-502`; `src/components/SchoolStrikePanel.tsx:48-53`). The `Zersetzung3D` room that exists is reached from a different screen (`src/components/PolityView.tsx:3291` → `src/App.tsx:3484-3487`).
- Doctrine presents the mission board as the city remembering answered names (`src/components/JungenMissionBoardPanel.tsx:340-345`); in code it moves numbers and a deed, not a named world actor (`src/game/jungenMissionBoard.ts:752-805`).
- Stale copy is part of what the player sees: the Mädchen dossier promises "four methods answer: assassinate, Zersetzung, torture, humiliate" (`src/components/MadchenOperationsPanel.tsx:53-57`) while the palette offers two (`src/components/SchoolStrikePanel.tsx:48-53`), and the SchoolStrikePanel doc comment still says the darkness die refuses after the roll (`src/components/SchoolStrikePanel.tsx:7-18`) though rolling is repeatable (`src/game/jungeTargetOps.ts:201-244`).

### 11. Open questions for the lead

- Should the Jungen stay sons-only? `hasJungenPotential` rejects daughters (`src/game/jungenEngine.ts:101-116`), and the firstborn is always a daughter (`src/game/lifeSimEngine.ts:1248-1251`); together these make the shadow school unreachable for a one-child house forever.
- Should the new-player arc name both schools before any child exists? Its steps are fixed in `NEW_PLAYER_PATH_STEP_IDS` with a Mädchen step only (`src/game/newPlayerPath.ts:54-60`), and the Jungen panel is `null` until a son exists (`src/components/JungenOperationsPanel.tsx:478-481`).
- Should the four Mädchen disciplines (`src/game/madchenTraining.ts:35-60`) become a real per-heir decision — and should the Jungen get an equivalent agency layer besides targets, gang, dose and board?
- For the 3D mission staging: should the board's per-target methods and the palette's Zersetzung/torture resolve before or during the camera play? Both are deterministic math today (`src/game/jungenMissionBoard.ts:752-805`; `src/game/jungeTargetOps.ts:501-502`), so a cinematic cannot change outcomes without a new contract.
- Should the forced firstborn daughter stay planted? It currently decides which school most players meet first (`src/game/lifeSimEngine.ts:1248-1251`; `src/game/progressionGuide.ts:695-711`).

### 12. Limits any Wave-2 wiring must respect

- Keep the Elite gate and the single engine path: the palette buttons are disabled for non-graduates (`src/components/SchoolStrikePanel.tsx:189`) and `jungeStrike` re-checks graduation itself (`src/game/jungeTargetOps.ts:466-472`); new mission entry points must call that engine rather than reimplement it.
- Respect the one-strike-per-target-per-cycle lock (`src/game/jungeTargetOps.ts:482-489`) and the heat lock at 80 (`src/game/madchenOperations.ts:379`); a rewatchable cinematic must not become a re-roll button.
- The existing Mädchen scene builders are pure: `madchenStrikeSceneForExecution` and `madchenStrikeSceneForOperation` return a scene without mutating (`src/game/madchenStrikeCine.ts:80-134`), and a Jungen counterpart should follow the same split rather than adding state to `jungeStrike`.
- The arena's finisher camera is private to `CombatArena3D` (`src/components/CombatArena3D.tsx:1674`, `:2340-2358`), and the Mädchen strike overlay owns its renderer (`src/components/MadchenStrikeCinematic3D.tsx:24-31`), so reusing the arena's grammar means extracting a shared director, not calling the arena.

### 13. What a path for every kind would need to show

| Player kind | What they meet today | What the path needs |
|---|---|---|
| Arena aspirant | Mädchen rail, open from the first daughter (`src/game/madchenEngine.ts:36-45`) | keep it; add the discipline choice (`src/game/madchenTraining.ts:19-60`) |
| Shadow schemer | Jungen rail after a son, bar hidden (`src/game/jungenEngine.ts:101-116`) | show the bar at Focus; a guide branch not gated behind the Mädchen |
| Daughter-only house | no Jungen UI and no Jungen mention (`src/components/JungenOperationsPanel.tsx:478-481`; `src/game/newPlayerPath.ts:54-60`) | name both schools in the new-player arc |
| Low-mind son | permanently ineligible; tutoring only lifts the Focus stat (`src/game/lifeSimEngine.ts:1409-1431`) | show that cap before the birth and say it in the refusal (`src/game/jungenEngine.ts:109-113`) |
| Build tinkerer | gladius only (`src/game/strategyEngine.ts:4785`; `src/game/madchenEngine.ts:158`) | expose silence, venom and beastmastery boons (`src/game/madchenTraining.ts:35-60`) |
| Elite of either school | board is text (`src/game/jungenMissionBoard.ts:752-805`); palette is toast-only (`src/App.tsx:3885-3903`, `:3911-3928`) | one shared citadel stage for both |

The common thread across the rows: none of the gaps is a missing engine. Every predicate, boon and mission already exists; what is missing is a surface that tells the player the choice exists and a stage that makes the choice feel played (`src/components/ImperiumWorld3DView.tsx:1187-1190`).

### 14. Checks for a Wave-2 acceptance harness

- A pure test that `hasJungenPotential` matches the bar at the bottom and top of the Focus range (`src/game/jungenEngine.ts:101-116`; `src/game/lifeSimEngine.ts:1300-1308`).
- A guide ordering test with an enrolled, ungraduated daughter plus an eligible son, asserting the son's branch is reachable without first enrolling him (`src/game/progressionGuide.ts:695-772`).
- An arc test that the Jungen step exists beside the Mädchen step (`src/game/newPlayerPath.ts:54-60`), since step 5 is currently the only school in the arc (`:288-299`).
- A persistence test that a non-gladius discipline survives a `saveSystem` round-trip and is what `stepMadchenTraining` reads at `src/game/strategyEngine.ts:4785`.
- A component test that the Jungen bar reads intellect + cunning against 16 before enrolment; the panel's existing reason line is the model (`src/components/JungenOperationsPanel.tsx:217-222`).
- An e2e run of the firstborn-daughter, second-son path from the new-player arc to both panels, since today's e2e files cover each school separately (`tests/e2e/madchen-yard.mjs`, `tests/e2e/jungen-shadow-proof.mjs`).
- A copy check that the four-method Mädchen blurb (`src/components/MadchenOperationsPanel.tsx:53-57`) and the one-shot-die comment (`src/components/SchoolStrikePanel.tsx:7-18`) are corrected when the panels are touched.

## Wave-2 task

### W2-PLAYERKINDS-117-01 — Make the school a chosen path: show the Jungen bar at birth, offer both schools in the guide, and expose the four Mädchen disciplines

Give the player one readable school choice instead of two hidden lotteries. (1) On the heir birth form and heir card, show the live intellect + cunning total and the 16-mark bar for every son next to the Focus select (`src/components/PolityView.tsx:4590-4600`), and warn on Focus labels that cannot reach 16 at the top of their dice; show a son's Jungen reason on the heir card too (`src/components/PolityView.tsx:4811-4820`). (2) Add a Junge branch to `getGuidedNextStep` that is not gated behind every Mädchen branch (`src/game/progressionGuide.ts:695-772`), and add a Jungen step to `NEW_PLAYER_PATH_STEP_IDS` (`src/game/newPlayerPath.ts:54-60`). (3) Expose `MADCHEN_DISCIPLINES` (`src/game/madchenTraining.ts:19`) as a per-heir choice in `MadchenOperationsPanel`, persist it on the madchen record with save normalisation, and pass it as the focus argument to `stepMadchenTraining` at `src/game/strategyEngine.ts:4785` (today omitted, defaulting to gladius at `src/game/madchenEngine.ts:158`). Acceptance: unit tests for guide ordering in a house with an enrolled daughter and an eligible son, a non-gladius discipline that advances and survives a save round-trip, and a component test that the Jungen bar reads correctly before enrolment.

## Confidence

- High for the code-read facts: eligibility predicates, the training call, guide branch order, panel render guards and the 2D-only staging are direct readings of the cited lines.
- Medium for the eligibility percentages: they come from a local enumeration of the stated roll distribution at neutral parent stats (6) and at 4, not from a recorded run.
- The two-blade table agrees with the engine and `SchoolStrikePanel`, contradicting the stale four-method copy in `src/components/MadchenOperationsPanel.tsx:53-57` and the doc comment at `src/components/SchoolStrikePanel.tsx:7-18`.
- Unverified: no browser session or live playthrough was driven for this seat, so no save was migrated and no e2e test was executed.

Only file written is this report. No app/tests/git changes.