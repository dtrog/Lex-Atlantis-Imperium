# Wave 118 — Brief: The earned deed, played in the citadel

**An implementation wave: the sixteen seats of the Wave 91 roster, each taking its own Wave 117 finding; lead integration, then the browser proof. Reports in `docs/gamedev-team/wave-118/`.**

## Where this comes from

Wave 117 was a sixteen-seat review of the two schools. Its synthesis, `docs/gamedev-team/wave-117/00-synthesis.md`, reads **NOT READY — the floor is real, the loop is not on it**:

- the ladder is a clicker — `performJungenRite(campaign, heirId, kind)` with no proof seals a rite on the boy himself (`src/App.tsx` handler, `src/game/jungenEngine.ts` `performJungenRite`), and the strike→rite bridge cannot fire because `jungeStrike` needs a graduate while `performJungenRite` refuses graduates;
- the deed has no scene — both school stages are full-screen siblings with their own renderer and locked camera, never the walked citadel; the arena's finisher grammar is pure and reusable;
- the city does not answer — the Acta clips the whisper, Mädchen belief is `{0,0,0}`, mission-board deeds never earn a whisper;
- the ledger contradicts the doctrine — a later Mädchen win *subtracts* bloodlust, chance *falls* with bloodlust, the Elite gate is not four drills + four bloods, the quiet chain pays nothing, `destroy_character` is free and dominant, Junge heat is inert;
- the player is not led — one Mädchen-first Stage-4 guide slot, CTAs scroll to collapsed details, an ineligible daughter sees no reason, a daughter-only house never hears of the Jungen;
- the proof is not proof — the E2E pins the boy-as-mirror fallback and never opens a 3D stage.

Read your lane's section of the synthesis and the seat reports it cites before you touch code. Every file:line in the synthesis was true at the end of Wave 117; line numbers may have drifted after the Wave 116 edits — locate the symbol, not the number.

## Lead rulings — binding, do not re-litigate

1. **Splicing** follows `doctrine/atlantis-jungen.md:343-359`: beast donor (wolf, lion, chimera, bear or hyena) + human subject (prisoner, slave or captured enemy) + mutagen dose → the Officina Generis consumes the subject into a hybrid with the beast's stats and the subject's name. The boy does not lie on the table. `doctrine/jungen-manual.md:40` is Vellus's recruitment promise, in-world propaganda — quote it as the lie, never implement it.
2. **The shadow seizure** follows `doctrine/atlantis-jungen.md:74-85`: above 85 the Junge acts — one dark rite on the nearest present target (gang brother, citizen, guard, psychiatrist), darkness −25–50, the victim to the Asylum a husk or dead. `doctrine/jungen-manual.md:50-52` is the school's bedside lie.
3. **The Mädchen ledger** follows doctrine: Elite = four drill cycles **and** four sealed bloods; a first-blood win +22, every later win **+8**; chance rises with bloodlust and cools with heat; First Blood's Unterkind is raised to twice her attack and a margin more.
4. **The darkness die stays repeatable** (user m01064). Do not re-gate it. Any price is a design answer, not a gate.
5. **Do not "fix" the capability split**: Mädchen assassinate + humiliate; Jungen torture + zersetzung. Quiet ladder Elite-only. A landed Junge strike auto-seals the next rite — repair the rank check, not the auto-seal.

## File ownership — one owner per file, no exceptions

| Lane | Owns (edit only these) |
| :--- | :--- |
| **A — earned deed engine** | `src/game/jungenEngine.ts`, `src/game/jungeTargetOps.ts`, `src/game/jungenOperations.ts`, `src/game/beastLabEngine.ts`, `src/game/types.ts`, `src/game/saveSystem.ts`; tests `jungenEngine.test.ts`, `jungeFairGame.test.ts`, `jungenCareer.test.ts`, `jungenOperations.test.ts`, `beastLabEngine.test.ts`, plus any new `src/game/jungen*.test.ts` you add |
| **B — citadel stage** | `src/components/ImperiumWorld3DView.tsx`, `src/App.tsx`; new `src/game/worldStageDirector.ts` + test, new `src/game/missionAudio.ts` + test, any **new** `src/components/*.tsx` stage file |
| **C — the ledger** | `src/game/madchenOperations.ts`, `madchenTraining.ts`, `madchenRampage.ts`, `madchenBloodRites.ts`, `madchenExecutions.ts`, `combatEngine.ts`, `jungenMissionBoard.ts`, `jungenBoardUi.ts`, `strategyEngine.ts`, `financeEngine.ts`, `src/components/JungenMissionBoardPanel.tsx`, and their tests |
| **D — the guide leads** | `src/game/progressionGuide.ts`, `newPlayerPath.ts`, `src/components/JungenOperationsPanel.tsx`, `MadchenOperationsPanel.tsx`, `SchoolStrikePanel.tsx`, `PolityView.tsx`, their tests |
| **E — the city answers** | `src/game/actaDiurna.ts`, `src/game/jungenStory.ts`, `src/game/jungenPalette.ts`; new `src/game/schoolReceipts.ts` if you need one (+ test); `actaDiurna.test.ts`, `jungenStory.test.ts` |

Lead owns integration (App.tsx call sites after the lanes, `scripts/test-parity-manifest.json`, README, LEARNINGS, synthesis). If you need a change in a file you do not own, write it under **Wiring notes (lead)** in your report with the exact symbol and the suggested diff in prose — do not edit it.

## Lanes — what to build

### Lane A — the earned deed (engine, P0)
1. **No heir fallback.** `performJungenRite(campaign, heirId, kind, proof)` must refuse unless the proof names a real target for that rite: zersetzung — `targetId` (a citizen / gang Junge / psychiatrist); torture — `victimId` or `targetId`; interrogation — `prisonerId` (a real `campaign.prisoners` entry) + a positive `infoYield`; splicing — `beastId` + `subjectId` + `mutagenId`. Never `|| heirId`. A proof that is only the heir is refused with a clear message.
2. **Strike → rite bridge.** A landed `jungeStrike` must be able to seal the next rite for a graduate (the rank check currently deadlocks). A landed strike seals the next unsealed rite with the real target and its own darkness; keep the order and the one-per-kind rule.
3. **Seizure acts a real rite.** `checkJungenShadowSeizure` seals the next unsealed rite through the same path and gives every victim kind a real effect (citizen, gang brother, guard, psychiatrist). Keep the Wave 116 victim commit (Asylum record / death / unhiring).
4. **Target pool** gains prisoner and slave as kinds for the Junge strike / rite proof.
5. **Splicing is a real Officina Generis hybrid** through `src/game/beastLabEngine.ts`: donor beast + human subject (prisoner/slave) + mutagen → a hybrid record with the beast's stats and the subject's name; the subject is consumed. The boy is never the subject.
6. **The Chemist's dose is pending.** `doseJungeVice` books the darkness only when the named rite/seam is spent — not at purchase; write `consumedCycle`; the tray is gated to the Chemist office (engine check where the office lives).
7. **One Zersetzung resolver** — if time allows: the Junge zersetzung should stop being a flat −40 for eleven techniques; pull it through the one technique table with a per-target cycle cap. If it does not fit the time box, say so in the report and file the Wave-2 task.

### Lane B — the citadel stage (the user's m01041 made literal)
1. A pure reducer — new `src/game/worldStageDirector.ts` — `stageRequest` / `stageBeats(request)` for a one-shot stage in the world view: camera position/look-at/travel, actor id, the impact beat, the hold, the exit, and a `restore` beat. Sim time from one clock. Unit-tested. Model the camera on `src/game/arenaVerdictCamera.ts` `planVerdictCamera` / `VERDICT_CAMERA` (allow a citadel bound).
2. `src/components/ImperiumWorld3DView.tsx`: accept a one-shot stage request (an id like `arenaReturnFocusRequest`; the world already has a return-focus pattern), resolve the target to a world actor (the entity `entity_jungen_umbra` is at `:1192-1198`; citizens/pets are dynamic slots), travel the camera (no hard cut), dim the world's lights/fog, run the beats (hold at 0.4× slow, 1.2 s hold, push-in 4.4 m / 38° borrowed from `CombatArena3D.tsx:577-580`, `:2324-2351`), then restore the saved camera exactly. The crowd controller must not overwrite the actor you are staging (`:8802-8803` → `:7247-7286`).
3. Severity ladder from `src/game/madchenStrikeCine.ts:37-54` drives blood/time; four victim kinds read as themselves (citizen, beast, pet, slave); the Jungen acts use the shadow palette and the thread glyph; the Mädchen use the crimson strike palette.
4. **Audio on one beat clock** — new `src/game/missionAudio.ts` (`missionSoundTimeline`) returning cue ids + times for the stage; reuse arena finisher cues (`arenaFinisher.ts:331-369`, `arenaAudio.ts:130-203`) without `playArenaCue`'s 500 ms clamp (write a `playMissionCue` that honours the beat time).
5. **Every School Strike Palette method opens the stage** — the Mädchen four (execute / humiliate etc. — the palette handlers around `App.tsx:3825-3903`) and every Junge act (the `jungeStrike` landed path, the four rites where a 3D beat exists). The legacy button is no longer the only door; never open TWO stages for one deed.
6. You may leave the 116/117 private-room components in place as fallback but the triggered path must be the world one. Keep `npm run lint` (tsc) at 0.

### Lane C — the ledger
1. **Mädchen bloodlust**: a later win adds +8 (stop losing 8); the cycle's own +6–12 stays; chance rises with bloodlust and cools with heat (read `madchenOperations.ts` chance formula and make the sign match `doctrine/atlantis-maedchen.md:47`).
2. **Elite gate** = four drill cycles **and** four sealed bloods (`madchenTraining.ts:104-112`); keep the existing blood gate.
3. **First Blood** opponent is twice her attack and a margin more — `combatEngine.ts:1156-1157` (attack flat 10, armour 0 today).
4. **`expectedNet`** — export from `jungenMissionBoard.ts` from the printed constants, show it on the method rows in `JungenMissionBoardPanel.tsx`, and re-price `destroy_character` out of its zero-cost dominance (it is 0 DA, .66, 36 erosion against a 34 ceiling — `jungenMissionBoard.ts:187-200`, `:63-64`). `hire_actors` loses money at the midpoint.
5. **Settle the purse**: pay the Mädchen rung on its sealed deed (the quiet chain currently returns 0), charge the Junge rite, make heat bind and cool (Junge heat has no reader), pay or drop the queue's phantom perks/silence/favour (weights 25/10/40, `jungenMissionBoard.ts:72-77`).
6. **The witness beat** — a small pure helper if it fits (pre-commitment text, a named face, a method-true outcome line, an aftermath line). Do not build a new screen.
7. Belief fields in `madchenOperations.ts` are `{0,0,0}` (`:533`, `:548`) — a Mädchen landed method must move belief to the printed receipt (Lane E reads it).

### Lane D — the guide leads
1. Two independent Stage-4 guide slots — Mädchen and Jungen — so a mixed house sees both (`progressionGuide.ts:627-772` currently returns at `:711` before the Junge branch; a daughter-only house never hears of the Jungen).
2. `scrollGuideAnchor` (or the App CTA it serves) opens the target `<details>` and its ancestors before scrolling (`App.tsx:512-525` is lead-owned — write the wiring note).
3. **A rite brief** the player can read before the first seal, and the first Junge rite is no longer an undescribed free button (`JungenOperationsPanel.tsx` `:371-384`). The rite button must supply a real target from the new Lane A proof API — if that API is not yet on disk when you code, write the wiring note with the intended call.
4. **A reason for every ineligible daughter** (`PolityView.tsx:4795-4803`), not a missing button; the son's live intellect+cunning >= 16 on the birth form; a Junge step in the new-player arc (`newPlayerPath.ts:54-60`).
5. **The four Mädchen disciplines exposed** as a per-heir choice passed as the training focus (`strategyEngine.ts:4785` calls `stepMadchenTraining` without one — wiring note; `madchenTraining.ts` owns the focus API).
6. Copy stales: `MadchenOperationsPanel.tsx:53-57` four-method dossier, `SchoolStrikePanel.tsx:7-18` one-shot die comment, `SchoolStrikePanel.tsx:167,192` Elite-only darkness roll (the roll is any enrolled Junge now).

### Lane E — the city answers
1. **A short Acta face form** so the charge survives 56 chars: `actaDiurna.ts:516`, `:538-593` and the whisper's 32-char prefix (`jungenStory.ts:270`, `:300-306`). Today the Acta renders only the first few characters of the charge.
2. **A school record for every loud deed** — `kind: 'mission'` board ops earn the whisper (`jungenStory.ts:309-313`); a landed Mädchen deed leaves a line too.
3. **Vellus speaks with an authored school line**; the world heir dossier tells the schools apart. Prop functions in `jungenStory.ts` (e.g. `jungenVellusLine(campaign)`), `ImperiumWorld3DView.tsx:1223` is Lane B's file — wiring note.
4. **One printed receipt per landed deed** — a new pure `schoolReceipts.ts` that both schools' landed deeds can call (`jungenStory.ts`), includes the belief delta.

## Out of scope for Wave 118 (filed for 119)
The full eleven-technique Zersetzung duel dialogue; rebuilding the 3D Zersetzung room; war-contract economics; the legend heat trap; long aftermath arcs. Do not start them.

## Working rules
- Read your lane's synthesis section + the two or three seat reports it cites. Read the code before you edit it.
- **Do not edit a file you do not own.** No doctrine edits. No git commit. No edits to `docs/gamedev-team/wave-117/`. Write only your own report under `docs/gamedev-team/wave-118/`.
- Do not run the full `npm test` (minutes, the lead runs it at the gate). Run `./node_modules/.bin/tsx --test <your test files>` and `./node_modules/.bin/tsc --noEmit` (whole project — it must exit 0 when you finish). Do **not** edit `scripts/test-parity-manifest.json`; the lead refreshes it.
- Tests are consolidated: `// @consolidated-by scripts/consolidate-tests.mjs`, a `CASES` array and one runner per file. Follow the file's existing shape. New tests go in `src/game/*.test.ts`.
- Report: `docs/gamedev-team/wave-118/<your seat file>.md` — the same file name as your Wave 117 report (≤ 300 lines). Required H2s: `## Verdict`, `## What landed`, `## Evidence`, `## Wiring notes (lead)`, `## Wave-2 task`, `## Confidence`. The Wave-2 task body must be ≥ 80 chars and name the one next thing. No uppercase placeholder markers. Cite file:line. Say honestly what did not land.
- Message the lead when finished: verdict, what landed, what is left.
- Time-box: if a sub-item balloons, land the rest, say so in the report, and move on.

## Seat roster for Wave 118 — each seat takes its own finding

Wave 118 is assigned by seat, not by lane name. One owner per file (table above); within a lane the seat named OWNER is the one who edits the shared files. Other seats build a pure module in a new file and leave a wiring note.

| Seat | Role in Wave 118 | Files |
| :--- | :--- | :--- |
| seat-01 redteam-and-testing | Lane A OWNER — proof-bearing rites, strike→rite bridge, seizure acts the rite, target pool (+prisoner, +slave) | jungenEngine.ts, jungeTargetOps.ts, types.ts, saveSystem.ts + their tests |
| seat-04 eugenicist-doctrine | Splicing is a real Officina Generis hybrid (beast donor + human subject + mutagen) | beastLabEngine.ts + its test |
| seat-13 chemist | The dose is pending until its named rite; consumedCycle; Chemist office gate | jungenOperations.ts + test |
| seat-14 zersetzung-officer | One Zersetzung resolver: eleven techniques, per-target cycle cap, humiliation, gang, belief | NEW src/game/zersetzungResolver.ts + test |
| seat-08 programmer | Lane B OWNER — worldStageDirector, the world-camera stage in ImperiumWorld3DView, App.tsx triggers | src/game/worldStageDirector.ts (+test), ImperiumWorld3DView.tsx, App.tsx |
| seat-06 art-director | Citadel stage look spec: camera bounds, lighting dim/restore, stage sites | NEW src/game/citadelStageSpec.ts + test |
| seat-07 art-refiner | Severity- and kind-true presentation: blood/time, four silhouettes, palettes | NEW src/game/strikePresentation.ts + test |
| seat-09 audio-engineer | One beat clock: missionSoundTimeline, playMissionCue honouring beat time | NEW src/game/missionAudio.ts + test |
| seat-12 crime-economics | Lane C OWNER (Mädchen) — bloodlust, chance, Elite gate, First Blood attack, settle the purse, heat | madchenOperations.ts, madchenTraining.ts, madchenBloodRites.ts, madchenExecutions.ts, combatEngine.ts, strategyEngine.ts, financeEngine.ts + tests |
| seat-16 economist | expectedNet, re-price destroy_character, settle phantom perks/silence/favour + Junge heat | jungenMissionBoard.ts, jungenBoardUi.ts, JungenMissionBoardPanel.tsx + tests |
| seat-03 player-psychology-personas | The witness beat helper | NEW src/game/schoolWitness.ts + test |
| seat-02 gameplay-and-onboarding | Lane D OWNER — two Stage-4 guide slots, rite brief, guide copy, CTA wiring note | progressionGuide.ts, newPlayerPath.ts, JungenOperationsPanel.tsx, MadchenOperationsPanel.tsx, SchoolStrikePanel.tsx + tests |
| seat-11 player-kinds | Ineligible reason, the live Jungen bar at birth, the four Mädchen disciplines | PolityView.tsx |
| seat-05 storyteller-lore | Lane E OWNER — the Acta face form, the mission whisper, the school record | actaDiurna.ts, jungenStory.ts + tests |
| seat-15 propagandist | The printed school receipt (both schools, belief delta) | NEW src/game/schoolReceipts.ts + test |
| seat-10 deepseek-harness | Lane F — in-citadel browser proof, after Lane B lands | tests/e2e + report |

Report file: `docs/gamedev-team/wave-118/<your seat file>.md` (same file name as your Wave 117 report). Same H2 contract.

The seat roster is the Wave 91 roster: these are the same agent identities (seat-01 … seat-16) that wrote the Wave 117 reports. The lane headings above are workstreams for grouping only — they are not agent names. Reuse the Wave 91 role of your seat: your seat number is your role.
