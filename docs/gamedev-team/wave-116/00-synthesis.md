# Wave 116 — Synthesis: The Shadow Made Playable

## Verdict

**PASS at the gates — the wave closes every Block A fault of Wave 115 that one wave can close: the ladder is gated, saved, reachable and consequential, and the Jungen look like the doctrine's shadow instead of gold lilac.** `npx tsc --noEmit` exits 0; `npm test` is 283 files / 2962 cases, 0 fail; test parity is OK (283 files, raw = lexical 28653, nameChecks 2962, problems 0); the wave gate passes on five lane reports plus this synthesis. The one thing the gates cannot prove is the live browser look: the thread palette is still source-gated only, and that is the standing Wave-2 task W2-UMBRA-LOOK-116-01.

The wave ran five lanes: **A** engine gates (lead, after the lane-a subagent hit an account quota), **B** reach the player, **C** the city's story, **D** the thread, **E** the Jungen browser proof — plus a doc-pin repair that turned the six red documentation suites green.

| Lane | Report | Result |
| :--- | :--- | :--- |
| A — engine gates | this synthesis | PASS (lead) |
| B — reach the player | `lane-b-ui.md` | PASS |
| C — the city's story | `lane-c-story.md` | PASS |
| D — the thread | `lane-d-thread.md` | PASS at the source gate; no live pixel proof |
| E — browser proof | `lane-e-harness.md` | see Lane E below |
| doc pins | `doc-pin-repair.md` | PASS |

## What shipped

### Lane A — the engine gates (lead)
- **Graduation is four rites, not a timer.** `JUNGEN_RITE_ORDER` is zersetzung → torture → interrogation → splicing; `performJungenRite(campaign, heirId, kind, proof)` seals a rite only in order, books its darkness (`JUNGEN_DARKNESS_RISE` 18 / 12 / 15 / 20) and appends an operation ledger row; `jungenGraduationReady` now requires `trainingCycles >= 4` **and** `jungenRitesComplete` (new exports `sealedJungenRites`, `jungenRitesComplete`, `performJungenRite`). A legacy 4-drill graduate keeps his Elite latch; a forged `graduated: true, trainingCycles: 0` save is refused by the normaliser.
- **The psychiatrist is a paid resident twice over.** `treatJungeDarkness` refuses unless `campaign.familyPsychiatrist?.hired` ('No family psychiatrist is hired — the Medicus Mentis must attend the house to sit with him.') and refuses a second session in the same cycle via `treatCycle`; the roll, lifetime cap of four and darkness drop are unchanged.
- **The seizure now commits a victim.** `checkJungenShadowSeizure` takes the pick from `pickJungenSeizureVictim` and writes the consequence into state: a citizen leaves the agents and gets a `recordRemains` entry; a Junge gets `recordRemains` 'heir' + `consumeSentient` + an Asylum record; a hired psychiatrist is unhired; an Asylum inmate is opened for the victim and the chronicle line stays as written.
- **The gang of four exists.** `addJungenGangBrother(campaign, heirId, brotherId)` + `JungenGangResult`: only enrolled brothers, never self, never a fifth (`JUNGEN_MAX_GANG` = 4), with a refusal message; `normalizeCampaign` filters the gang to enrolled heirs.
- **The blade bites.** `jungeStrike` torture kills (heir / spouse → `consumeSentient`, citizen → `recordRemains` + removed agent, pet, psychiatrist unhired) and sets `removed: true`; zersetzung deals 40 trauma (`ZERSETZUNG_TRAUMA`) and commits the target to the Asylum at psyche 0; the consort grievance is no longer inverted — `SPOUSE_GRIEVANCE_DELTA` is +15 torture, +6 zersetzung (`SpouseState`).
- **One deed per cycle.** `rollJungeDarkness` sets `darknessRollCycle`, `jungeStrike` sets `lastStrikeCycle` per target; a landed strike writes `firstDemolitionCycle`, tags the operation with its `method`, and auto-seals the next rite with the real target as proof (`jungeTargetOps.ts:555`).
- **Save round-trip restored.** `normalizeJungenRecord` + new exported `normalizeJungenMissionBoard` no longer drop `missionBoard`; `treatCycle`, `darknessRollCycle`, `lastStrikeCycle` survive reload. Tests: new `src/game/jungenCareer.test.ts` (10 cases); `jungenEngine.test.ts`, `jungeFairGame.test.ts`, `jungenStory.test.ts`, `arenaDocParity.test.ts`, `eugenicsEngine.test.ts` re-anchored to the restored doctrine headings.

### Lane B — reach the player (`lane-b-ui.md`)
- New `src/components/JungenMissionBoardPanel.tsx` and pure helper `src/game/jungenBoardUi.ts` (325 lines): `jungenBoardView`, `jungenRiteSteps`, `nextJungenRite`, `jungenGraduationHint`, `jungenDoseOptions`, `jungenGangView`, `strikeTargetKindLabel`, `strikeTargetDetail`, `defaultJungenMissionMethods`.
- `JungenOperationsPanel` now shows the four ordered rites with sealed state and rise, a next-rite `performJungenRite` button, `jungenGraduationHint`; gang block (count of four, eligible brother select, add); dosing tray (Nectar / Soma / Dust with stock, cost and reason); the mission board; stale four-method copy rewritten.
- `SchoolStrikePanel`: target detail comes from `target.kind` (fixes the trailing `·`), darkness roll is open to any enrolled Junge (once per cycle), strike stays Junge · Elite; **fixed the school-key bug** (`SCHOOL_METHODS.schools === 'junge'` vs prop `'jungen'`) that had hidden all Jungen method buttons.
- `App.tsx` handlers `onPerformJungenRite` (+ `graduateJungenIfReady`), `onAddJungenGangBrother`, `onDoseJungeVice`, `onEnsureJungenMissionBoard`, `onOutbidJungenMission`, `onResolveJungenMission`, threaded through `PolityView`. `progressionGuide.ts`: three Stage-4 Domus steps + `GUIDE_ANCHORS` `jungen-panel`, `jungen-mission-board`.
- Tests: `jungenBoardUi.test.ts` 16 cases, `jungenUi.test.ts` 8 SSR cases, progressionGuide 10 cases. Wave-2 task: W2-JUNGEN-BOARD-SEED-116-01.

### Lane C — the city's story (`lane-c-story.md`)
- New `src/game/jungenStory.ts` (+ 11-case test): `JUNGEN_SHADOW_TIERS`, `jungenShadowTier`, `jungenShadowTierLabel`, `jungenUmbraBlurb`, `jungenUmbraStatsLine`, `newestJungenStrike`, `jungenActaWhisper`, `jungenActaWhisperFor`, `JUNGEN_UMBRA_FALLBACK_*`.
- `actaDiurna.ts`: `board.jungenWhisper` appended as a wall line for the newest seeded strike (19 → 23 cases); `ImperiumWorld3DView.tsx` dossier for `entity_jungen_umbra` reads `jungenUmbraBlurb` and `jungenUmbraStatsLine` instead of the literal paragraph. Wave-2 task: W2-JUNGEN-WHISPER-STORY-116-01.

### Lane D — the thread (`lane-d-thread.md`)
- New `src/game/jungenPalette.ts`: `JUNGEN_PALETTE` (shadow violet `#4a2c5e`, thread violet `#5c3a72`, thread teal `#22ccb8`, basalt `#10121d`, ink `#1e1d26`, plus soot/speaker/psychiatrist cyan/brass ally), 13 `JUNGEN_BANNED_COLOURS` (holo-violet `#c792e8` and its lilac family, the amber meter tokens), `assertJungenColour`, `findBannedJungenColours`, `jungenTierColour`, `jungenDarknessColour`, `JUNGEN_DARKNESS_GRADIENT`. New `src/components/ThreadGlyph.tsx`: inline SVG closed eye + needle + knot (`currentColor`), plus `drawThreadGlyph` canvas painter.
- `JungenOperationsPanel` tier chip + `#4a2c5e → #10121d` gradient fill, basalt bar, cyan leading sliver, `ThreadGlyph` at the 85 threshold marker and header. `JungenMissionBoardPanel` palette sweep + header glyph. `SchoolStrikePanel` Jungen-only ternaries (the Mädchen literals untouched). `Zersetzung3D.tsx`: ring / emissive / burst `0x5c3a72`, ink overlay, a Junge observer (`observer='jungen'`) in the shadow_agent seat. `ImperiumWorld3DView.tsx`: the dais octahedron is replaced by a canvas thread sprite `jungen_thread_sigil`, label `#22ccb8`, basalt `0x10121d`.
- `jungenPalette.test.ts` 13 cases incl. source palette gates over every Jungen surface. Wave-2 task: W2-UMBRA-LOOK-116-01 (live-browser pixel proof, no screenshot yet).

### Lane E — browser proof (`lane-e-harness.md`)
- Fleet honest: `tests/e2e/fleet-manifest.json` now lists all 77 `tests/e2e/*.mjs` (was 71) — the 4 orphans registered plus `jungen-shadow-proof.mjs`, and a new `tests/e2e/fleet-manifest.test.mjs` (3 cases) guards the list.
- New `tests/e2e/jungen-shadow-proof.mjs` (696 lines) — a seeded Elite Junge: die 12 then 9 → darkness 21 in cycle 1, cycle → 2 with drills 3, the Zersetzung rite sealed (darkness 39), a torture strike on Aurelia-VII (darkness +12, heat +15), the deed cinematic dismissed and a screenshot `docs/screenshots/jungen-shadow-proof-live.png`.
- Verdict **PARTIAL**: fleet/static gates green (tsc 0, npm test 283/283, validator 3 pass); the post-reload Acta whisper and one exit-0 run through the whole proof were never observed — every full attempt died in Chrome's CDP transport (WS 1006 / Chrome exit 0) under the wave's machine load and is recorded as Unverified.
- Finding: the save normaliser drops `JungenOperationRecord.method` (`saveSystem.ts:1595`, operations mapping `:1644–1658`) although `jungeStrike` writes it (`jungeTargetOps.ts:455`).

### Doc pins (`doc-pin-repair.md`)
- After the doctrine restoration six suites were red on implementation text that no longer exists. Pins were re-pointed to `docs/dev/` or dropped where the fact is lore-removed; two 'wave' mentions reworded (`doctrine/eugenics-doctrine.md`, `doctrine/arena-breeding-gambling.md`). Suites: docParityArena 61, docParityCivic 31, docParityWorld 71, docs.test 16, doctrineFidelity 6, wave44QuickLoad 2, arenaDocParity 22 — all green.
- Also refreshed `scripts/test-parity-manifest.json` for the three new test files and progressionGuide (283 files, 2962 cases) and repointed three `docs/art/living-atmosphere-manifest.json` sources from `dsh-image-gen/…` to `.dsh-image-gen/…` (the user's asset relocation commit had left `assetProvenance` and `livingAtmosphere` red).

### Post-wave adjustment — the darkness die is repeatable (user follow-up, m01064)
- The Lane A per-cycle gate on `rollJungeDarkness` is lifted, mirroring `rollMadchenBloodlust` (which never had one): any enrolled Junge can keep rolling the darkness die inside the same cycle.
- New `JungenRecord.darknessRollCount` (types.ts; saved through `normalizeJungenRecord`, saveSystem.ts) counts the rolls taken in `darknessRollCycle`; the seed folds that count in (`…|junge-darkness-roll|<n>`, n = 0 for the first roll), so repeats are fresh 6–12 d6s instead of the same seeded die. A legacy save that rolled but has no counter is treated as one roll taken.
- `SchoolStrikePanel`: the die button is never disabled; the "once per cycle" copy and `rollSpent` prop are gone. Comments in `App.tsx`, `PolityView.tsx`, `JungenOperationsPanel.tsx` updated.
- `jungenCareer.test.ts`: the gate case is rewritten — repeat rolls in one cycle, distinct values, both booked into darkness, counter survives a reload, next cycle still rolls, the strike-per-target gate unchanged. Parity manifest refreshed (283 files, 2962 cases, 28657 lines); tsc 0, npm test 283/283, parity OK.

## What this wave did not do — the Wave 117 seed
- **The rites are still clickable.** `performJungenRite` accepts an empty `JungenRiteProof` and falls back to the school's mirror (the boy himself), and `App.tsx:3932` calls it from the next-rite button with no proof at all. So four clicks still seal four rites at no cost and no target. A landed `jungeStrike` does pass the real target (`jungeTargetOps.ts:555`). Making the rites and the four bloods *played* as the doctrine describes is the Wave 117 subject (user brief, m00932 / m00966).
- The Mädchen side was not touched this wave: `doctrine/atlantis-maedchen.md` (73 lines) is the other half of the Wave 117 spec.
- Still open from Wave 115: the Jungen audio cues (W2-JUNGEN-AUDIO-115-01), the eugenics cross-references, one Zersetzung pipeline, the vice economy, seeded mission-board petitions (W2-JUNGEN-BOARD-SEED-116-01), the Acta whisper reacting to the board (W2-JUNGEN-WHISPER-STORY-116-01), live look proof (W2-UMBRA-LOOK-116-01), the parity hint (W2-DOCPARITY-116-01).

## Wave-2 tasks filed this wave
W2-JUNGEN-BOARD-SEED-116-01 · W2-JUNGEN-WHISPER-STORY-116-01 · W2-UMBRA-LOOK-116-01 · W2-DOCPARITY-116-01 · (lane E's task in its report)

## Confidence

High on the engine and UI gates: tsc 0, 283/283 unit files, parity OK, the wave gate PASS. Medium on the visual result: the thread palette and glyph are source-gated and unit-tested, never seen in a running browser; the dais sprite and the Zersetzung 3D observer are typecheck-only. Not re-run by the lead: the full E2E fleet (only the Jungen proof, see Lane E).
