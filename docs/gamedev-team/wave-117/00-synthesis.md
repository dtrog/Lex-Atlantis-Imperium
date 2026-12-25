# Wave 117 — Synthesis: the blade and the shadow are not yet played in the citadel

*Lead synthesis, 2026-12-25. Sixteen seat reports against `docs/gamedev-team/wave-117/00-brief.md`. Reports only — no app code, tests or doctrine were changed by this wave.*

## Verdict

**NOT READY — the floor is real, the loop is not on it.** Wave 116 made the Junge's four rites a persisted, visible ledger and put the Jungen on the board; both schools exist, with authored looks, a score and a 3D set-piece. But no seat found either school *played* as the doctrine describes: the ladder is a clicker, the deed is a state mutation with no scene, the city does not answer, and the numbers that should make the mission worth playing point the wrong way. The line that carries this wave is the user's (`m01041`): the deed must be **played in the world viewport the player already walks**. Today the citadel is never on screen for a strike.

| Seat | Verdict in one line |
| :--- | :--- |
| 01 Red-team & testing | Fail — the ladder is not yet earned, and it is not yet in the citadel |
| 02 Gameplay & onboarding | Not fit as an onboarding loop yet — the guide knows one school at a time |
| 03 Player psychology | Not yet — both roads to Elite can be finished without playing a mission |
| 04 Eugenicist doctrine | Not ready — the frame is real, the eugenic act is not |
| 05 Storyteller & lore | Not yet — the city is a bulletin board, not a witness |
| 06 Art director | Not yet — the look of the deed exists, but it is not in the world |
| 07 Art refiner | The Strike is a camera event; what shipped is a locked-off tableau in a private room |
| 08 Programmer | Not wired — the missing pieces are architectural |
| 09 Audio engineer | FAIL as shipped, conditional pass on the design — the arena's score can be reused |
| 10 DeepSeek Harness | NOT PROVEN — a green gate is not a browser proof for the in-citadel stage |
| 11 Player kinds | Fail — only the Mädchen is a signposted player path |
| 12 Crime economics | A price list with no settlement |
| 13 Chemist | FAIL — the Chemist's ingredients exist as surfaces, but no mission consumes them |
| 14 Zersetzung officer | NOT READY — four writers share the name, none of them is the doctrine's duel |
| 15 Propagandist | Not yet — the blade is silent and the shadow only half speaks |
| 16 Economist | Worth playing on one Junge board petition and nowhere else |

## The gap — six failures, each with its evidence

### 1. The ladder is a clicker, not a trial — seats 01, 03, 04, 11, 13, 14
- **Junge · Elite is four zero-cost clicks aimed at the boy himself.** `src/App.tsx:3929-3944` calls `performJungenRite(campaign, heirId, kind)` with no proof; `src/game/jungenEngine.ts:324-337` falls back to `heirId` as the target; `src/components/JungenOperationsPanel.tsx:371-384` shows no target, cost or confirmation. A read-only probe sealed 4/4 rites, darkness 0 → 65, `targetId: 'heir_j'`.
- **The bridge that would let a real deed count cannot fire.** `jungeStrike` requires a graduate (`src/game/jungeTargetOps.ts:466-472`) while `performJungenRite` refuses graduates (`src/game/jungenEngine.ts:303-305`).
- **The seizure seals no rite**, a guard victim is a state no-op, and it only fires at cycle advance (`src/game/jungenEngine.ts:563-639`; `src/game/strategyEngine.ts:4833`).
- **The dice are free clickers.** The Mädchen bloodlust die is free and repeatable (`src/game/madchenOperations.ts:289-316`; `src/components/MadchenOperationsPanel.tsx:80-94`) — about 8 clicks to 90, next cycle's rampage graduates her (`src/game/madchenRampage.ts:157-178`). The Junge darkness die is repeatable by the user's instruction (m01064) and costs nothing (`src/game/jungeTargetOps.ts:201-244`).
- **The Mädchen Elite gate is not the doctrine's**: one discipline level 4 + four bloods (`src/game/madchenTraining.ts:104-112`) where the doctrine says four drill cycles and four sealed bloods (`doctrine/atlantis-maedchen.md:9`, `:57`); and `stepMadchenTraining` is called with no focus (`src/game/strategyEngine.ts:4785`), so every daughter drills gladius only (seat 11).
- **The target pool is not the doctrine's**: no prisoner/slave (`src/game/jungeTargetOps.ts:60-69`, `:247-289`), and the splicing rite writes `beastId` / `subjectId` / `mutagenId` = the Junge himself (`src/game/jungenEngine.ts:331-337`) — no subject, no mutagen, no hybrid. The hybrid the doctrine describes already has code in the beast lab (`src/game/beastLabEngine.ts:482-565`; `src/components/EugenicsExperiment3D.tsx:438-452`).
- **The vice the Chemist sells is inert**: a dose's +6/+4/+8 darkness books at purchase (`src/game/jungenOperations.ts:168-169`), never waits for its named rite, and no engine sets `consumedCycle` (seat 13). The tray is not gated to the Chemist office.
- **Four writers share the name Zersetzung** (seat 14): `applyZersetzung` (propaganda), the Junge strike, the 3D room, the board. One flat −40 psyche for all eleven techniques (`src/game/jungeTargetOps.ts:455-589`); `applyZersetzung` has no per-target cycle cap.

### 2. The deed has no scene — the citadel is never on screen — seats 01, 03, 06, 07, 08, 09, 10
- Both "3D" stages are full-screen siblings of the world, each with its own scene, its own renderer and a locked camera: `src/components/MadchenStrikeCinematic3D.tsx:24-31`, `:95-100`, `:323`; `src/components/Zersetzung3D.tsx:49-59`, `:344`; mounted at `src/App.tsx:5315`, `:5318`.
- The Strike Palette's four buttons never open a stage at all (`src/App.tsx:3885-3903`, `:3911-3944`); `Zersetzung3D` is reachable only from Polity propaganda (`src/components/PolityView.tsx:3291` → `src/App.tsx:3484-3487`). The only Mädchen stage trigger is a legacy execution button.
- The world has no camera travel (`src/components/ImperiumWorld3DView.tsx:9251-9256` — `jumpToLandmark` is a hard cut to fixed landmarks), no id→rig index (`actorRigById` has four static keys: `:2997`, `:3007`, `:3017`, `:7677`), and its crowd controller rewrites every dynamic actor's pose each frame (`:8802-8803` → `:7247-7286`). The visible Junge Umbra is a static unrigged GLB (`:6621`).
- **The arena grammar is pure and reusable**: `planVerdictCamera` / `VERDICT_CAMERA` (`src/game/arenaVerdictCamera.ts:150-167`), `FINISHER_HOLD_MS` 1200 and `FINISHER_SLOWMO` 0.4 (`src/components/CombatArena3D.tsx:577-580`), the 4.4 m / 38° push-in (`:2324-2351`), the `'maedchen'` finisher style (`src/game/arenaFinisher.ts:207-369`), five humiliation props (`src/game/arenaHumiliation.ts:23-43`), the finisher score (`src/game/arenaFinisher.ts:331-369`; `src/game/arenaAudio.ts:130-203`).
- **Nothing is heard**: both school stages import no audio (`MadchenStrikeCinematic3D.tsx:1-15`, `Zersetzung3D.tsx:1-17`); the four Strike Palette handlers end in `playSealStamp` / `playClick` (`src/App.tsx:3898`, `:3923`, `:3940`, `:4002`). The arena's score is timed to a 710 ms impact while the Mädchen stage spills blood at 1020 ms (`src/components/MadchenStrikeCinematic3D.tsx:248`), and `playArenaCue` clamps `delayMs` at 500 ms (`src/game/arenaAudio.ts:2284`).
- **The look has drifted**: all four victim kinds are one citizen rig; severity is a droplet counter on a fixed clock (seat 07 F3, F4); the thread glyph is six broken strokes at sub-pixel sizes (seat 07 F8); the Zersetzung light/gold break the Jungen palette (seat 07 F9).

### 3. The city does not answer — seats 05, 15
- The bronze Acta clips its three lines to 56 characters (`src/game/actaDiurna.ts:516`, `:538-593`), so the Jungen whisper's 32-char prefix eats the charge: `CYCLE 12 — "A whisper in the Civic Quarter: Marcus…"` (`src/game/jungenStory.ts:270`, `:300-306`; `src/game/actaDiurna.ts:547-551`).
- Mädchen belief is dead code: both Strike Palette methods carry `belief {0,0,0}` (`src/game/madchenOperations.ts:533`, `:548`), so the one `addPropagandaBelief` call on that side (`src/game/madchenExecutions.ts:439`) can never fire; no covert work writes the Acta. The Junge board moves up to −8 trust / +4 fear / +12 resentment, but its `kind: 'mission'` ops never earn the whisper (`src/game/jungenStory.ts:309-313`). The city's only carrier of belief is an unattributed mood tally.
- Vellus's world voice is the last global `markusBriefing` string (`src/components/ImperiumWorld3DView.tsx:1223`); the 3D heir dossier cannot tell the schools apart; the Acta dossier shows five lines and describes four.

### 4. The ledger contradicts the doctrine, and the player is paid to do nothing — seats 03, 04, 12, 16
- Every Mädchen win after the first **lowers** bloodlust by 8 (`src/game/madchenOperations.ts:214-218`) where doctrine says every later win *adds* eight (`doctrine/atlantis-maedchen.md:35`) — and the cycle adds 6–12 by itself (`src/game/madchenOperations.ts:318-341`).
- Chance **falls** 0.4% per point above the rung's blood cost (`src/game/madchenOperations.ts:383-388`) where doctrine says it rises with bloodlust and cools with heat (`doctrine/atlantis-maedchen.md:47`).
- First Blood enforces a male opponent (`src/game/madchenBloodRites.ts:63-71`; `src/game/combatEngine.ts:1148`) but not "twice her attack and a margin more": his attack is flat 10, armour 0 (`src/game/combatEngine.ts:1156-1157`), only HP scales (`:1068`).
- Mädchen quiet chain: sticker 45 + 90 + 150 = 285 DA, expected spend ≈ 603 DA, returns 0 DA, lands ≈ 80 heat on the 80 lock (~10 cycles to cool) (`src/game/madchenOperations.ts:51-108`, `:379`).
- The only school faucet is one Junge petition: ≈ 49.5 DA a cycle expected (16.5% of the 300 DA household bill, `src/game/financeEngine.ts:108`), and its five-method choice is solved — free `destroy_character` (0 DA, .66, erosion 36 ≥ the 34 ceiling) dominates (`src/game/jungenMissionBoard.ts:187-200`, `:63-64`). `hire_actors` is a −6 DA loss at the 100 DA midpoint. Silence, perks and the fallback favour are printed and priced but buy nothing. Junge heat has no reader that gates or cools it (`src/game/jungenMissionBoard.ts:1015-1016`; `src/game/jungenBoardUi.ts:307`); Mädchen heat does lock at 80 and cool 8 a cycle (`src/game/madchenOperations.ts:254-269`).
- The 30 DA graduation purse is a tenth of the bill; the only Mädchen income is a 100–180 DA war contract that is itself a 3D AP contract (`src/game/warProfessionEngine.ts:308-360`).

### 5. The player is not led — seats 02, 11
- The single Stage-4 guide slot is Mädchen-first: `src/game/progressionGuide.ts:627-711` returns before any Junge branch (`:713-772`); a mixed household is never told about its son. The new-player arc has no Junge step (`src/game/newPlayerPath.ts:54-60`); `JungenOperationsPanel` returns null without a son (`src/components/JungenOperationsPanel.tsx:478-481`).
- Every school CTA scrolls to a collapsed `<details>` without opening it (`src/App.tsx:512-525`; anchors `src/components/MadchenOperationsPanel.tsx:102`, `:175`, `src/components/JungenOperationsPanel.tsx:519`).
- A daughter below the grit threshold is shown no button and no reason (`src/components/PolityView.tsx:4795-4803`). A son clears mind 16 with 24% / 76% / 76% / 60% odds by focus, and tutoring cannot raise a Martial son's mind (seat 11).
- The first Junge rite is an undescribed free button (`src/components/JungenOperationsPanel.tsx:371-384`); the four Mädchen disciplines exist (`MADCHEN_DISCIPLINES`) but no picker passes one (`src/game/strategyEngine.ts:4785`).

### 6. The proof is not proof — seats 10, 01
- `tests/e2e/jungen-shadow-proof.mjs:473-474` asserts the Zersetzung target is the Junge himself and `beliefErosion === 0` — it pins the fallback this wave condemns. It never opens a 3D stage (the world is visited only after a reload, `:606` → `:656`; Acta `:664-672`).
- `tests/e2e/madchen-strike-cinematic.mjs:103-120` uses the legacy execution button, accepts either outcome (`:141-143`), and checks no canvas, camera or pixel.
- Wave 116's own Lane E report proved stages 1–5 (die, cycle, rite, landed strike, screenshot) but the post-reload Acta whisper stays **Unverified** (`docs/gamedev-team/wave-116/lane-e-harness.md`).
- 22 mission-board test ids have zero browser coverage; `jungen-shadow-proof` uses 12 of the 32 Jungen id patterns. A unit gate greened while a browser stage is absent is not evidence that the stage exists.

## Lead rulings — binding on Wave 118

The doctrine contradicts itself in three places (seat 04 F5 and the ledger reads). The lead rules; no seat re-litigates these in code.

1. **Splicing.** `doctrine/atlantis-jungen.md:343-359` governs: the Junge brings a beast donor (wolf, lion, chimera, bear or hyena), a human subject (prisoner, slave or captured enemy) and a mutagen dose; the Officina Generis consumes the subject into a hybrid with the beast's stats and the subject's name. The boy does not lie on the table. `doctrine/jungen-manual.md:40` ("you step under the needle and borrow one") is Markus Vellus's recruitment promise — in-world propaganda; quote it as the lie it is, never implement it as the rule.
2. **The shadow seizure.** `doctrine/atlantis-jungen.md:74-85` governs: above 85 the Junge *acts* — one dark rite against the nearest present target (a gang brother, a citizen, a guard, the psychiatrist), darkness −25–50, the victim to the Asylum a husk or dead. `doctrine/jungen-manual.md:50-52` ("the medics sit you down and you rise clean") is the school's bedside lie.
3. **The Mädchen ledger.** Doctrine wins over the shipped code: Elite needs four drill cycles **and** four sealed bloods (`doctrine/atlantis-maedchen.md:9`, `:57`); a first-blood win adds 22 and every later win **adds** 8 (`:35`); chance rises with bloodlust and cools with heat (`:47`); the First Blood Unterkind is raised to twice her attack and a margin more (`:24`).
4. **The darkness die is repeatable (user m01064) and stays so.** It is not re-gated. Any price put on it is a Wave 118 design answer to the "free clicker" finding.
5. **Do not "fix" what is not a contradiction.** The capability split stands (Mädchen: assassinate + humiliate; Jungen: torture + zersetzung — `src/components/SchoolStrikePanel.tsx` SCHOOL_METHODS); the quiet ladder is Elite-only by doctrine (`doctrine/atlantis-maedchen.md:39`); a landed Jungen strike auto-seals the next rite (Wave 116) — repair the rank check, not the auto-seal.

## The ranked Wave-2 list — what Wave 118 builds

Ranked by dependency: a stage on a ladder nobody earned stages nothing; a ladder with no stage is the state we have. Five lanes, in this order, plus the proof.

| Rank | Lane | Seats | The lane's one job |
| ---: | :--- | :--- | :--- |
| 1 | A — The earned deed | 01, 04, 13, 14 | A rite costs a real target: delete the heir fallback, require proof, bridge a landed strike to its rite, make seizure act, add prisoner/slave, build the splicing hybrid and one Zersetzung resolver |
| 2 | B — The citadel stage | 06, 07, 08, 09 | `worldStageDirector` + a one-shot `stageRequest` inside `ImperiumWorld3DView`: world camera push-in and restore, the arena's finisher grammar and score, all four School Strike methods and every Junge act |
| 3 | C — The city answers | 05, 15 | Acta face form, a school record for every loud deed, the Vellus line, a school-aware dossier, Mädchen belief and the mission whisper wired |
| 4 | D — The guide leads | 02, 11 | Parallel Stage-4 slots, CTAs that open their `<details>`, a rite brief, the ineligible reason, the Jungen visible at birth, the four Mädchen disciplines as a focus |
| 5 | E — The ledger | 03, 12, 16 | Bloodlust sign and chance, the Elite gate, expected net per action, the destroy_character price, purse and heat settlement, the witness beat |
| — | F — Proof | 10 | After B: in-citadel stage browser proof — camera, beat, pixel, autosave |

### Lane A — The earned deed (the P0 that un-gates everything)
`W2-RT-117-01` (engine half), `W2-EUGENICIST-117-01`, `W2-ZERESETZUNG-117-01`, the Chemist dose (seat 13).
- Proof-bearing rites: no `heirId` fallback anywhere; a rite is sealed by a deed that names a real world target (citizen, gang Junge, psychiatrist, prisoner, beast + subject + mutagen); `App.tsx:3932` must stop calling with no proof.
- `jungeStrike` → rite: the rank check must allow a graduate (or the rite must precede graduation without the deadlock); a landed strike seals its named rite.
- Seizure executes the real rite, gives every victim kind an effect, and is checked after every darkness change.
- The target pool includes prisoner and slave; splicing is a real Officina Generis hybrid through the beast-lab code; the Chemist's dose is pending until its named rite and gated to the Chemist office.
- One Zersetzung resolver: eleven techniques, humiliation, gang, belief — staged on the same camera as Lane B.

### Lane B — The citadel stage (the user's m01041 made literal)
`06 Art Director` (Citadel Stage-Master), `W2-ART-117-07`, `08 Programmer` (World-native StageDirector), `W2-MISSION-SOUND-117-01`.
- A pure reducer (camera / actor / vfx / audio beats, elapsed sim on one clock) plus a one-shot stage request in the world view; a saved camera snapshot restored at exit; an id→rig actor index the crowd controller does not overwrite.
- The arena's grammar lifted, not called: `planVerdictCamera` with a citadel bound, the 1.2 s hold at 0.4×, the 4.4 m / 38° push-in, the `'maedchen'` finisher and the five humiliation props, the severity ladder driving blood and time.
- Severity- and kind-true silhouettes; the world's own lights and fog dimmed and restored; the Jungen palette holds (no holo-violet); audio on one beat clock (`missionSoundTimeline`), never `playArenaCue`'s 500 ms clamp.
- Every School Strike Palette method and every Junge act opens the stage (the legacy execution button is no longer the only door).

### Lane C — The city answers
`W2-LORE-117-01`, the Propagandist's `The City Answers`.
- A short Acta face form so the charge survives 56 characters; a school record for every loud deed; Vellus speaks with an authored school line; the world heir dossier tells the schools apart.
- Mädchen belief moved off `{0,0,0}`; `kind: 'mission'` board ops earn the whisper; one printed receipt per landed deed.

### Lane D — The guide leads
`W2-ONBOARDING-117-02`, `W2-PLAYERKINDS-117-01`.
- Two independent Stage-4 slots (Mädchen and Jungen) so a mixed household sees both; `scrollGuideAnchor` opens the target `<details>` and its ancestors; a rite brief before the first seal; a reason for every ineligible daughter.
- The son's live intellect+cunning against 16 on the birth form; a Junge step in the new-player arc; the four Mädchen disciplines exposed as a per-heir choice passed as the training focus.

### Lane E — The ledger
`W2-ECON-117-01`, the Crime economics task ("Settle the purse at the fence"), `W2-PSYCH-117-03`.
- `expectedNet` from the printed constants and shown on the method rows; re-price `destroy_character` out of its zero-cost dominance; stop the queue ranking phantom value or pay the phantom (silence, perks, favour).
- Bloodlust: later wins +8, the cycle's own +6–12 kept; chance rises with bloodlust and cools with heat; the Elite gate = four drills + four bloods.
- Settle the purse: pay the Mädchen rung on its sealed deed, charge the Junge rite, make heat and bloodlust bind; the witness beat (pre-commitment, named face, method-true outcome, aftermath).

### Lane F — Proof
`W2-HARNESS-117-01` — after B: one browser proof that opens the stage from a School Strike method, reads the camera, the beat, a pixel and the autosave round-trip; replaces the assertions that pin the boy-as-mirror fallback.

## Deferred to Wave 119 (filed, not built now)
- Seat 14's full street-war dialogue (eleven techniques with distinct effects), the 3D Zersetzung room rebuilt as a duel; seat 13's tray gating beyond the pending dose; seat 03's longer aftermath beats; the war-contract economics; the legend heat trap; the Dossier copy stales the seats found.
- Wave 116 leftovers: `W2-JUNGEN-E2E-HONEST-GREEN-116-01` (an idle-machine exit-0 proof), `saveSystem.ts:1595` drops `JungenOperationRecord.method`, mission-board browser coverage.

## What holds — do not rebuild it
- The Junge `performJungenRite` order / `sealedJungenRites` / `jungenGraduationReady` ledger, the per-cycle psychiatrist gate, the gang of four, the seizure victim commit (Wave 116).
- `jungenStory.ts` (tiers, blurb, stats line, whisper), the Acta whisper line, the dossier read.
- `jungenPalette.ts`, `ThreadGlyph.tsx`, the thread sprite on the dais, the Jungen observer in `Zersetzung3D`.
- The arena's finisher tables, verdict camera planner, humiliation props and audio cues — pure, tested, and the reusable heart of Lane B.
- The Mädchen severity ladder labels (`madchenStrikeCine.ts:37-54`) and the male First Blood enforcement — keep them, fix the numbers around them.
- The Jungen Elite gate as Wave 116 left it (4 drills + 4 rites); the capability split.

## Confidence
- **High** on the code facts: several seats independently cite the same lines (the heir fallback at `jungenEngine.ts:324-337`, the private-room stages at `MadchenStrikeCinematic3D.tsx:95-100` / `Zersetzung3D.tsx:49-59`, the belief `{0,0,0}` at `madchenOperations.ts:533,:548`, the −8 bloodlust at `:214-218`).
- **High** on the two doctrine contradictions and the rulings: read against `doctrine/atlantis-jungen.md:74-85,:343-359` and `doctrine/jungen-manual.md:40,:50-52`; the main doctrine is the operational spec, the manual is Vellus's indoctrination.
- **Medium** on the economic readings: the economist's own seat puts the one-shot hash and the UI visibility at Medium/Unverified; no browser run was made.
- **Not proven by anyone**: whether a world-camera strike is visually readable at 4.4 m — that is Lane B's to build and Lane F's to prove.
- **No unit or parity change in this wave** — the reports only. `npm test` 283/283 and parity PASS at the gate; the arenaAudio/voiceEngine flake under parallel gate load was seen twice and passed in isolation each time.
