# Wave 117 — Brief: The Blade and the Shadow, played in the citadel

**A full sixteen-seat review wave. Reports only — no seat edits app code, tests or doctrine.**

## The question

Do the Mädchen and Jungen paths to Elite actually *play* the way the doctrine describes — and how do we make the missions happen **in the 3D world citadel, in the same viewport the player already walks** — before any implementation wave starts?

Two user directions set the scope:

1. **m00932** — "the maedchen and jungen gameplay … should be more engaging and based on what is explained in the doctrine .md files. That is the gameplay description that needs to be implemented, the missions to become elite should be played as it is described."
2. **m01041** — "the missions and assassinations should happen in the 3d world citadel where either the maedchen executes the citizen/beast/pet/slave or humiliates them (if the bloodlust tolerates it) and show it in the 3d citadel world by jumping to the opponent and performing the execution or humiliation there like it is done in the arena. The jungen performs his missions also in the 3d world citadel also with the same viewport, performs zersetzung there and torture as well. Reuse what is already there."

So the review covers the whole loop: **the ladder** (Mädchen: four bloods; Jungen: four mind rites), **the quiet works** (sabotage, bombing, assassination, the mission board), **the 3D staging** (the world viewport jumping to the target and playing the deed, reusing the arena's finisher/humiliation choreography and the existing Mädchen strike cinematic and Zersetzung 3D stages), and **the engagement** (pacing, agency, consequence, reward, legibility).

## The spec (read these first)

- `doctrine/atlantis-maedchen.md` — 73 lines. I. The Four Bloods (First Blood vs a male Unterkind; Second Blood two Unterkind, thumb down for both; Third Blood a beast + three Unterkind; Fourth Blood the rampage at bloodlust 90, automatic Elite). II. Bloodlust tiers Cold 0 / Hungry 25 / Thirsting 50 / Ravenous 75 / Berserk 95; +22 first win, +8 later; humiliation shock. III. The quiet ladder — Sabotage 45 DA / 15 bloodlust; Bombing 90 / 25; Assassination 150 / 40; heat 80 locks, cools 8 a cycle. IV. The Dossier — Bloods N/4 · Drills N/4. V. The Strike — the 3D kill stage: miss / blood / wound / dismember / decapitate at 30 / 60 / 85.
- `doctrine/atlantis-maedchen.md` + `doctrine/madchen-manual.md` (the Vellus manual), `doctrine/atlantis-jungen.md` (501 lines) + `doctrine/jungen-manual.md`.
- Jungen doctrine: Selection (intellect + cunning ≥ 16), Darkness 0–100 (seizure at 85; tiers Shadowless / Cunning 25 / Dark 50 / Umbrae 75 / Seized 85), the auto-satiate ceiling, the Psychiatrist, **the four mind rites** (Zersetzung, torture, interrogation, splicing), the gang (four), **the mission board** (talk / extort / intimidate / hire_actors / destroy_character, patrons, bids, perks), vice as a weapon, **Zersetzung street battles with words**, the humiliation factor, street combat (turn-based), torture, interrogation, genetic splicing, milestone graduation, art direction (shadow palette, the thread glyph, the Zersetzung ink-smudge, the splicing Officina Generis).

## What Wave 116 already landed (the floor you stand on)

- `src/game/jungenEngine.ts` — `JUNGEN_RITE_ORDER` (zersetzung → torture → interrogation → splicing), `performJungenRite`, `sealedJungenRites`, `jungenRitesComplete`, `jungenGraduationReady` = 4 drills **and** 4 rites; psychiatrist needs `familyPsychiatrist.hired` and one session per cycle; seizure commits its victim; `addJungenGangBrother` (max 4).
- `src/game/jungeTargetOps.ts` — torture kills (removed true), zersetzung 40 trauma → Asylum, consort grievance +15 / +6, per-target-cycle strike gate (`lastStrikeCycle`), `firstDemolitionCycle`, landed strike auto-seals the next rite with the real target (`jungeTargetOps.ts:555`). The darkness die is now repeatable within a cycle (user m01064): `darknessRollCycle` / `darknessRollCount` feed the seed, no per-cycle roll gate.
- `src/game/saveSystem.ts` — mission board round-trips, new Jungen fields normalised, forged graduates refused.
- UI: `src/components/JungenOperationsPanel.tsx` (four ordered rites, next-rite button, graduation hint, gang, dose tray, board), `src/components/JungenMissionBoardPanel.tsx`, `src/game/jungenBoardUi.ts`, `src/components/SchoolStrikePanel.tsx`, `src/game/progressionGuide.ts` (three Stage-4 steps). `App.tsx` handlers at ~:3900 and the 3D stage mounts at :5315 / :5318.
- Story: `src/game/jungenStory.ts`, `actaDiurna.ts` whisper, `ImperiumWorld3DView.tsx` `entity_jungen_umbra` dossier.
- Look: `src/game/jungenPalette.ts`, `src/components/ThreadGlyph.tsx`, `Zersetzung3D.tsx`, dais thread sprite.
- Tests: `npm test` 283 files / 2962 cases green; parity OK; `tests/e2e/jungen-shadow-proof.mjs` (lane E) is the first Jungen browser proof.

## Known openings the seats must judge (not an exhaustive list)

- **The rites are clickable.** `App.tsx:3932` calls `performJungenRite(campaign, heirId, kind)` with no proof; `performJungenRite` (`jungenEngine.ts:291`) accepts an empty `JungenRiteProof` and falls back to the boy-as-mirror. Four clicks seal four rites at no cost. A landed `jungeStrike` does pass a real target. Is a rite a deed or a button?
- **The Mädchen ladder** — is the four-blood ladder actually playable in the arena, are First Blood's male Unterkind, Second Blood's two, Third Blood's beast+three, the Fourth Blood rampage all reachable; is the quiet ladder (sabotage / bombing / assassination) reachable from the UI; is bloodlust spent as the doctrine says?
- **3D staging today** — `src/components/MadchenStrikeCinematic3D.tsx` (378 lines, Wave 108, a standalone renderer overlay), `src/components/Zersetzung3D.tsx` (401 lines), `src/game/madchenStrikeCine.ts` — these are separate scenes, not the world viewport. The arena's own choreography lives in `src/components/CombatArena3D.tsx` (8964 lines; `finisherContactCues`, `finisherImpactDelay`, `resolveFinisherStyle`, `finisherSoundTimeline` from `src/game/arenaFinisher.ts`; `humiliationProp` from `src/game/arenaHumiliation.ts`; finisher camera push-in ~:1674; `FINISHER_HOLD_MS` 1200 ~:577; `FINISHER_SLOWMO` 0.4 ~:580). How much of that can be lifted into `ImperiumWorld3DView.tsx` (entity positions, camera, `LANDMARK_CAMERAS`, `entity_jungen_umbra` at :1192–1198, `jungenPostGroup` :6617–6765)?
- **Same viewport** — is there a camera/focus API in `ImperiumWorld3DView.tsx` that can travel to an actor and back? Are citizens/pets/beasts/slaves actors on the world map with positions, or only data?
- **Engagement** — pacing of the ladder, per-cycle limits, rewards, heat, the place of the mission board, the voice of the city (Acta). What makes a player *want* to play the mission rather than click the button?

## What the wave asks of every seat

1. **Review the shipped state against the doctrine** — for your seat's angle. Cite file:line evidence for every claim. Measure where you can.
2. **Say what would make the mission loop engaging and what the next implementation wave should build first** — sized for a real lane.
3. **File exactly one Wave-2 task** — a unique title, ≥ 80 characters of description, no overlap with another seat's task.

## Report contract (the gate enforces it)

- File: `docs/gamedev-team/wave-117/<seat file>` — e.g. `01-redteam-and-testing.md` … `16-economist.md`.
- Required headings, second level: `## Verdict`, `## Evidence inspected`, `## Findings`, `## Wave-2 task`, `## Confidence`.
- 150–250 lines is the target (the gate warns outside it; it does not fail).
- Every finding cites a file with a line anchor, e.g. `src/components/SchoolStrikePanel.tsx:229`. A file:line regex must match somewhere in the report.
- No uppercase TODO / TBD / FIXME, no unfilled placeholder prose.
- A footer line: `Only file written is this report. No app/tests/git changes.`
- No broken markdown links (links are checked).
- The report may mention `unverified` items explicitly.
- **Do not edit app code, tests, doctrine or anyone else's report.** Reports only. No git commit.
- When finished, reply to the lead with: verdict, the Wave-2 task title, and one line on the biggest finding.

## The sixteen seats (file → role → the angle)

| Seat file | Role | The angle on Wave 117 |
| :--- | :--- | :--- |
| `01-redteam-and-testing.md` | Red-team & testing | What breaks, what is unproven: the ladder's edge cases, save/reload, the click-through rite, missing coverage for both schools, the cost of the 3D stage. Reproductions and risk. |
| `02-gameplay-and-onboarding.md` | Gameplay & onboarding | Can a player find the schools, understand the ladder, know what to do next? Guide steps, Dossier copy, the first-blood moment, the first rite. |
| `03-player-psychology-personas.md` | Player psychology (+ dark-triad gamers, psychiatrist) | Is the loop engaging? Agency, pacing, the meaning of darkness / bloodlust, the fantasy, the ethics and the satire. |
| `04-eugenicist-doctrine.md` | Eugenicist doctrine | The doctrine's own eugenic frame: Unterkind, blood, the male first blood, heredity, trait standard, the splicing rite. |
| `05-storyteller-lore.md` | Storyteller & lore | Does the city tell the story of what the player did? Vellus's voice, the Acta, the whisper, the dossier. |
| `06-art-director.md` | Art director (+ asset forge) | The look of a mission in the world: staging in the citadel, the camera jump, the arena's visual grammar reused; palette. |
| `07-art-refiner.md` | Art refiner | The detail: silhouettes, blood, light, the thread glyph, animation beats, readability at the camera. |
| `08-programmer.md` | Programmer | The architecture: what is reusable from the arena and the world view, camera travel, actor lookup, state machine, cost. |
| `09-audio-engineer.md` | Audio engineer | The sound of the played mission: arena cues that already exist, what is missing, the cues the stage should play. |
| `10-deepseek-harness.md` | DeepSeek Harness | Testability and proof: E2E paths, data-testids, the harness limits, what a browser proof for the 3D stage must do. |
| `11-player-kinds.md` | Player kinds | Who this is for and whether every kind has a path; the Mädchen vs Jungen capability split; where the two schools differ in play. |
| `12-crime-economics.md` | Crime economics | Rungs, purses, bloodlust cost, heat, the fencing of a deed; the mission board's economy. |
| `13-chemist.md` | Chemist | Vice dosing, the splicing rite and the beast lab, substances in the loop, the chemist's role. |
| `14-zersetzung-officer.md` | Zersetzung officer | The Zersetzung pipeline(s), the 3D word-battle, techniques, targets, records, the doctrine's street war. |
| `15-propagandist.md` | Propagandist | Belief, the Acta, the city's whisper, the propaganda effect of a deed; witness and silence. |
| `16-economist.md` | Economist | The full economics of the two schools: rewards, upkeep, heat, opportunity cost — is playing the mission worth it? |

## After the reports

The lead reads all sixteen, writes `docs/gamedev-team/wave-117/00-synthesis.md` (verdict, the gap, the ranked Wave-2 list) and only then opens the implementation wave. Nothing is built on a seat's opinion alone.
