# Wave 118 — Synthesis: the earned deed, played in the citadel

*Lead synthesis, 2026-12-25. An implementation wave after `docs/gamedev-team/wave-117/00-synthesis.md` (NOT READY). Reports live in `docs/gamedev-team/wave-118/`. Fourteen seat reports and `00-brief.md` are on disk; seat-02's and seat-10's reports are not. Seat-10 later sent only a 598-line draft `tests/e2e/world-stage-proof.mjs` (created 11:40) — no report.*

## Verdict

**CONDITIONAL PASS — the earned deed is real, the citadel now stages it, but nothing has watched it happen and four seams are still pure.**

The Wave 117 P0 is closed in the engine: a Junge's mind rite now needs a live proof object naming a real target, the four-click self-mirror Elite is gone, a landed strike or seizure seals the next rite, the splice is a real Officina hybrid, and the dose waits for its rite. Lane B's stage is built and the lead wired it into the five App handlers so the World 3D view, not a private room, stages the deed with camera travel, timing, palette and cue timeline. The Mädchen ledger is back on doctrine and the Junge board has prices, heat and a net figure.

The honest ledger at close: **no browser proof has passed** (seat-10 delivered only an unrun draft, `tests/e2e/world-stage-proof.mjs`; the lead ran it twice and both runs died on Chrome CDP 1006 before the first assertion), the seat-02 report is missing though part of its guide code is on disk, and four delivered seams have zero production callers: the Zersetzung resolver, the witness beat, the school receipt writer, and the Vellus/dossier lines. `resolveZersetzung` is not in `jungeStrike`, so the Zersetzung path is still the flat −40 of Wave 116.

| Seat | Close state |
| :--- | :--- |
| 01 Red-team | PASS — Lane A gate holds; picker + App proof wiring landed after its report |
| 02 Onboarding | No report; two guide slots are on disk, CTA/details, rite brief and new-player arc are not |
| 03 Player psychology | Pure witness beat landed; no caller |
| 04 Eugenicist | Splicing is a real hybrid; picker + stage wiring added by lead |
| 05 Storyteller | Short Acta face, mission whisper, Mädchen line landed; view lines not wired |
| 06 Art director | `citadelStageSpec` landed; consumed by the director and the world view |
| 07 Art refiner | `strikePresentation` landed; consumed by the director |
| 08 Programmer | `worldStageDirector` + world stage landed; App stage call wired by lead |
| 09 Audio engineer | `missionAudio` landed and called by director/world view; still no heard proof |
| 11 Player kinds | Birth preview, ineligible reason, discipline picker landed; focus read by strategyEngine |
| 12 Crime economics | Mädchen ledger landed; `strategyEngine` focus map also landed |
| 13 Chemist | Dose is pending, office-gated, consumed at its rite |
| 14 Zersetzung | `zersetzungResolver` landed, 17 cases, no caller — NOT wired to `jungeStrike` |
| 15 Propagandist | `schoolReceipts` landed, no deed calls it |
| 16 Economist | expectedNet, re-pricing, heat and perks landed; bid queue gap open |
| 10 DSH | No report; only an unrun `tests/e2e/world-stage-proof.mjs` draft (no passing run) — the wave's missing evidence |

## What landed

### Lane A — the earned deed
- `performJungenRite(campaign, heirId, kind, proof)` refuses without live proof (`src/game/jungenEngine.ts:660`, proof check `:508`), refuses the heir as his own target (`:515`), and validates the proof against the live target pool. `JungenRiteProof` gained `subjectKind`; the four rites seal in order, with darkness `18/12/15/20`.
- A landed `jungeStrike` seals the next unsealed rite with its real target; `checkJungenShadowSeizure` seals zersetzung and torture and commits a victim effect for citizen, gang brother, guard and psychiatrist. The target pool now includes `prisoner` and `slave` and the guard.
- `spliceJungenSubject` (`src/game/beastLabEngine.ts:746`) consumes a prisoner/slave subject plus a tamed donor beast and a priced mutagen into a real menagerie hybrid wearing the subject's name and the donor's stats. The boy is never the subject.
- `doseJungeVice` books no darkness at purchase; the new `consumeJungenViceDose` books it when `performJungenRite` spends the named rite. The dose is gated to the Chemist (or Imperator) office. `jungeDoseRefusal`, `pendingJungeDose` feed the panel.
- The lead added the `JungenRiteProofPicker` in `src/components/JungenOperationsPanel.tsx:273` (target / donor / subject / mutagen select testids `jungen-rite-target-<id>` etc; seal button `jungen-rite-next-<id>` disabled until a proof exists) and widened the prop through PolityView to the existing App handler. `jungenUi.test.ts` 9 cases green after the proof-bearing fixture repair.

### Lane B — the citadel stage
- New pure modules: `worldStageDirector.ts` (553 lines, 26 cases; 2670 ms clock: travel 600 → impact 1020 → hold 2220 → restore 2670; 0.4× slow, 4.4 m / 38° push-in, exact camera restore), `citadelStageSpec.ts` (23 cases; three sites, bounds, dim/restore), `strikePresentation.ts` (19 cases; severity, fonts, palettes, four victim silhouettes, 27 px thread floor), `missionAudio.ts` (22 cases; one beat clock, `playMissionCue` honours the beat time).
- `ImperiumWorld3DView.tsx` consumes a `worldStageRequest` once per nonce in the animate loop, drives camera/fov/lighting on its own `simElapsed` clock, pins the crowd/retinue off the staged actor and restores. Exposes `window.__lexWorldStageQa()`, QA root `data-stage-phase`, skip button, and stage mark palette.
- Lead wiring in `src/App.tsx`: `worldStageRequest` state and `openWorldStage` (`:1254-1266`), five call sites — `onExecuteMadchenExecution`, `onExecuteMadchenOperation`, `onMadchenStrike`, `onJungeStrike`, `onPerformJungenRite` — and the prop at `:4568`. `schoolWitness` is not in this path.
- No proof it is seen or heard: seat 09's report predates the handler wiring; seat 10's Lane F produced only an untracked, unrun draft `tests/e2e/world-stage-proof.mjs` (598 lines; `node --check` passes). The lead ran it twice with `E2E_CHROME_NO_SANDBOX=1`: the first reached the skipped deed cinematic, then Chrome's CDP WebSocket died (`code=1006`); the `SWIFTSHADER=1` retry died at baseline. It is not delivered and not evidence. All stage evidence is unit-level.

### Lane C — the ledger
- Mädchen: a later win adds `+8` again (no more −8), chance now rises with bloodlust above the rung and cools with heat, Elite = four drill cycles and four sealed bloods, First Blood's Unterkind is raised; `strategyEngine.ts:4780-4793` now builds a `madchenFocus` map from `heir.madchen.trainingFocus` and passes it to `stepMadchenTraining`.
- Junge board: `expectedNet` exported and shown; `destroy_character` re-priced; heat reads (chance −0.002 per point, lock at 80, cool 8/cycle); perks have consumers; a patronless petition prints no favour. Not landed: the bid queue is still sorted by bid alone and an answered petition still blocks it (`jungenMissionBoard.ts`, W2-ECON-118-01).

### Lane D — the guide leads (partial)
- `progressionGuide.ts:449` `madchenSchoolSlot` and `:557` `jungenSchoolSlot` are now two separate Stage-4 slots (composed at `:684-685`, `:916-917`); `previewSonMind` on the birth form shows live intellect+cunning against `JUNGEN_POTENTIAL`; an ineligible daughter gets the reason; the four-discipline picker saves `heir.madchen.trainingFocus` and the next camp cycle reads it.
- Not landed: no `newPlayerPath.ts` Junge step (file unchanged), `scrollGuideAnchor` (`App.tsx:514`) still only scrolls and does not open the collapsed `<details>`, no rite brief exists in `JungenOperationsPanel`. Seat-02's report is absent and no 02-*.md can be validated.

### Lane E — the city answers (partial)
- `actaDiurna.ts` / `jungenStory.ts`: `jungenActaFaceFor` gives a whole-sentence 43-char face (not clipped by the 56-char line), a newer school whisper suppresses an older arena verdict, `kind: 'mission'` board ops now earn a whisper, and a Mädchen line exists in the board's own voice. `jungenStory.ts` also carries `vellusSchoolLine`, `heirSchoolDossierBadge`, `heirSchoolDossierLine`.
- New `schoolReceipts.ts` (18 deed keys, belief delta, failure prints nothing, `applySchoolReceipt` prepends the Acta chronicle). Zero engine callers; `schoolDeedReceipt` has no caller either. The Vellus/dossier helpers have no production caller. Mädchen strike belief is now non-zero in `madchenOperations.ts:550,565` but the receipt ledger is not what writes it.

## What remains pure — do not mistake it for shipped play

| Landed module | Production callers at close |
| :--- | :--- |
| `src/game/zersetzungResolver.ts` (`resolveZersetzung`) | tests only — `jungeStrike` still uses flat `ZERSETZUNG_TRAUMA = 40` |
| `src/game/schoolWitness.ts` (`buildWitnessBeat`) | tests only |
| `src/game/schoolReceipts.ts` (`applySchoolReceipt`, `schoolReceiptForDeed`) | no deed calls it |
| `vellusSchoolLine` / `heirSchoolDossierLine` / `heirSchoolDossierBadge` | no production caller |

Other honest gaps: the in-world camera/aesthetic path exists only as unit evidence; the only browser-proof artifact is the untracked draft above, with no passing run; no seat-02 report; the bid queue, the 11-technique duel dialogue, the `slave` collar rig and the contact VFX are filed work, not shipped.

## Wave 2 — the shortest next wave
1. **W2-ZERSETZUNG-118-01** — wire `resolveZersetzung` into `jungeStrike` (per-target cycle cap, humiliation, gang, belief), then stage the eleven-technique duel on the citadel camera.
2. **W2-PSYCH-118-03 / W2-LORE-118-01** — put the witness beat on the glass (confirm-then-write before the engine call) and let `actaDiurnaBoard` read `recentSchoolReceiptEntries`; call `applySchoolReceipt` from the landed deed paths without double-applying belief.
3. **W2-RT-118-01** — the proof picker landed this wave; the remaining half is the browser proof: open the stage from a School Strike method, read the phase, camera, beat, pixel and autosave round-trip.
4. **W2-MISSION-AUDIO-118-01** — pass the audience into the torture stage request, add the one-score guard, assert sound in a browser.
5. **W2-EUGENICIST-118-01 / W2-ART-118-07** — the picker and stage path are in place; finish the collar silhouette and the contact clock alignment.
6. **W2-ECON-118-01 / W2-CRIME-118-01** — bid queue skips an answered petition; settle the strike/execution purse and print the net before the coin.
7. **W2-PLAYERKINDS-118-01** — the training-focus read landed via `strategyEngine`; keep the regression.
8. Carry the remaining seat-02 lane: a rite brief, the new-player Junge step, CTAs that open their `<details>`.

## Confidence
- **High** on the state: `npx tsc --noEmit` 0; `npm test` 292 files, 292 pass, 0 fail; `node scripts/test-parity.mjs` PARITY OK files=292, cases 3134, raw = lexical 30570, problems 0. The last tested edit precedes this synthesis.
- **High** on the pure/unwired list: grep of `src/` (tests excluded) finds no production caller for `resolveZersetzung`, `buildWitnessBeat`, `applySchoolReceipt`, `vellusSchoolLine`, `heirSchoolDossierLine`.
- **Medium** on the stage's visual truth: the director, spec, presentation and audio all have unit tests, but no passing browser run has watched the camera restore, the light dim, the glyph at 27 px or a heard cue. Two lead attempts on the draft died in Chrome CDP 1006.
- **Low/unverified** on the economy after the re-pricing: the tests pin the printed arithmetic only; no play-through confirms the board is worth playing rather than merely fair on paper.
- No commit was made by the lead; the working tree remains dirty alongside earlier wave work.
