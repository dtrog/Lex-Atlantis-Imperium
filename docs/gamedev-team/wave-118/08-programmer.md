# Wave 118 — The earned deed plays where the player stands

**Seat 08 · Programmer · Lane B owner.** `src/game/worldStageDirector.ts` (+ test), the stage runtime in `src/components/ImperiumWorld3DView.tsx`, and the five request doors in `src/App.tsx`.

## Verdict

**Landed for the stage: PASS on the pure director, the typecheck and the unit proof; the browser proof is seat-10's and has not been run by me.**

One `StageRequest` now turns the walking viewport into the stage: the world's own camera, canvas and cast play the deed on the world's own `simElapsed` clock, then hand back the exact pre-stage camera. Travel → impact → hold → restore → restored is one pure 2670 ms plan (`src/game/worldStageDirector.ts:62-72`, `:355-459`), consumed once per nonce in the animate loop (`src/components/ImperiumWorld3DView.tsx:8812-8822`). All five handlers that can land a School deed open it (`src/App.tsx:3855`, `:3908`, `:3934`, `:3978`, `:4011`), and no Mädchen strike sets the old overlay any more (`src/App.tsx:3862`, `:3915`).

**The biggest finding.** The arena's own camera planner could not be reused as-is: its `horizontalRadius` is measured from the world origin and its shots rotate inward to the arena centre (`src/game/arenaVerdictCamera.ts:58-75`, `:199`, `:548`), which is meaningless at citadel sites 8–21 m out. What was reusable was the lens grammar — 44°/5.6 m establish → 38°/4.4 m strike, 1.2 s hold at 0.4× (`src/game/citadelStageSpec.ts:32-44`, `src/components/CombatArena3D.tsx:578-580`, `:2340-2347`) — the `ActorAnimController` states, the save/restore of OrbitControls and the sim clock. The citadel got its own bounded framing from seat-06 (`src/game/citadelStageSpec.ts:54`, `:106`, `:241-260`), driven by the azimuth the player actually walked in at.

## What landed

### 1. `src/game/worldStageDirector.ts` — the pure stage director (553 lines, new)

- One clock, seat-09's: `STAGE_TRAVEL_MS 600`, `STAGE_IMPACT_MS 1020` (contact), `STAGE_HOLD_MS 2220`, `STAGE_RESTORE_MS = STAGE_CLOCK_MS = 2670`, `STAGE_SLOWMO 0.4` (`src/game/worldStageDirector.ts:62-72`), matching `src/game/missionAudio.ts:32-40`. `stagePhaseAt` `:99` and `stagePhaseProgressAt` `:108` walk `travel | impact | hold | restore | restored` (`:74-90`).
- `stageRequest(input)` `:214` normalises one deed: school, method, actor/target id and name, `victimKind` folded through `strikeVictimKind` (`src/game/strikePresentation.ts:304-310`), severity from `strikePresentation` (`:524-552`: Mädchen from the bloodlust ladder, a landed Junge act at the wound rung, a failure a miss). `stageAudioRequest` `:247` is the plain `missionSoundTimeline` request.
- `stageSiteFor` `:151` routes Mädchen (all methods) to `madchen_yard`, Junge Zersetzung / interrogation / splicing to `jungen_umbra`, torture to `asylum_cell`. `stageFraming` `:291` calls `citadelStageFraming` (`src/game/citadelStageSpec.ts:241`) with the walked azimuth (`:227`) and a target midpoint of 0.95 m for a person or 0.55 m for a beast/pet (`src/game/worldStageDirector.ts:296-300`). If the walked lens would sit inside the Amphitheatre keep-out the site's default azimuth is used (`src/game/citadelStageSpec.ts:256`).
- `stageFrameAt` `:355` is the whole shot: smoothstep travel from `from` to establish; impact pushes in only when `beats.pushIn`; hold holds the strike pose with `timeScale = beats.holdTimeScale`; restore eases back and `restored` returns `from` exactly. `stageFrameFor` `:447` clamps a non-finite clock. `stageBeats` `:477` is the plan: framing, `StrikePresentation`, `StrikeBeats`, ordered `MissionSoundCue[]`, `beatNames`; `stageAudioCues` `:503` sorts a copy.
- `stageLightingAt` `:512` is a pure snapshot→dim or snapshot→restore through seat-06's `dimCitadelLighting` / `restoreCitadelLighting` (`src/game/citadelStageSpec.ts:377`); `stageLightRig` `:522`; `stageQaState` `:539` returns plain `{phase,pos,target,fov,targetPos}` numbers for the browser proof.
- The test `src/game/worldStageDirector.test.ts` (459 lines, consolidated `CASES`, `:77`) covers 26 cases: window edges, severity ladder, victim kinds, site routing, walked azimuth and wall fallback, `.95`/`.55` heights, `stageFrameAt(0)` equals the saved camera, no cut (every 10 ms sample moves < 0.5 m and fov < 2°), exact restore, non-finite clock clamp, audio/Jungen/Mädchen shapes and lighting restore.

### 2. `src/components/ImperiumWorld3DView.tsx` — the stage runs in the walked viewport

- Props `stageRequest?: StageRequest | null` / `onStageRequestHandled?: () => void` (`:299-300`). One `stageUi` state (`:1574`) drives the overlay; `stagePresentation` (`:1578-1587`) is pure `strikePresentation` from it.
- `beginCitadelStage` (`:7232`) runs once per nonce in the animate loop (`:8814-8822`), never from a React effect. It saves `{position, target, fovDeg}` (`:7233-7237`), builds `stageBeats(request, { from })` (`:7238`), snapshots the live lights (`:7239`, `:7077-7088`), stands the attacker 1.25 m beyond the victim on the camera line and faces it back at the target (`:7243-7254`), finds the heir slot by `memberId === actorId` (`:7255`), the victim through `resolveStageSlot` (`:7115-7124`: hound, spouse, heir, citizen, slave), places both, records the attacker's home, clears the keys and route, disables OrbitControls (`:7280-7284`) and replaces any in-flight stage (`:7285-7300`).
- `advanceCitadelStage` (`:7164`) reads `elapsedMs = (simElapsed - startedSim) * 1000` (`:7167`), applies `stageFrameFor` to camera position, controls target and fov (`:7168-7177`), mixes the lighting during travel/restore (`:7178-7179`), fires each due cue with `playMissionCue(cue, { volume, atMs: 0 })` and advances the index (`:7182-7191`). The contact beat is the frame `impactFired` turns true: attacker `attack` (`cleave` at depth ≥ 3 else `slash`) and victim `hit` (`:7193-7207`); a lethal rung settles to `defeat` at contact + 320 ms (`:7209-7212`); phase changes emit to the DOM (`:7213-7217`).
- `finishCitadelStage` (`:7127`) restores position, target, fov and `controls.update()` (`:7130-7136`), writes the saved lighting at k = 0 (`:7137`), puts the attacker back at home facing and idle (`:7138-7143`), leaves a lethal victim in `defeat` / lighter ones idle (`:7144-7150`), clears the runtime, sets `data-world-stage-phase="restored"` (`:7154-7155`) and flushes a structural rebuild that landed mid-stage (`:7156-7161`). The structural-scene effect returns while `stageActiveRef` is set (`:9607`) — no mid-stage rebuild can remount the world or replace the staged cast; `builtKey` is recorded at `:8112`.
- The crowd cannot overwrite the staged pair: `applyNpcCrowdPoses` skips either staged slot in the citizen, spouse, heir and hound loops (`:7596-7645`); the retinue loop skips them (`:9185-9194`); the general controller loop skips them and ticks just those two at `dt * timeScale` (`:9221-9232`); the follow-camera lerp is off (`:9240`); key input clears while staging (`:9060`). The living-world breath of sun, fog, pulse lights and banners is wrapped in `if (!stageRuntime)` (`:9276-9302`) and `controls.update()` only runs when no stage owns the camera (`:9306`).
- `skipCitadelStage` (`:7222`) fast-forwards `startedSim` past the clock without firing the remaining cues or impact and lands through the normal restore; the in-viewport skip button is `data-testid="world-stage-skip"` (`:9909-9910`).
- QA hooks for seat-10: the overlay root is `data-testid="world-stage"` (`:9859`) with `data-stage-phase`, `data-world-stage-phase`, `data-stage-school`, `data-stage-method`, `data-stage-target`, `data-stage-target-name`, `data-mission-audio-beats`, `data-stage-mark`, `data-stage-palette` (`:9859-9868`). The container mirrors `data-world-stage-*` (`:7066-7070`, `:7215`, `:7154`). `window.__lexWorldStageQa()` (`:7062-7063`) returns `stageQaState` and stays readable after restore (`:7218`, `:7219`); cleanup deletes it on unmount only (`:9483`). The canvas still carries `data-world-active-landmark` (`:9847`); the stage never calls `jumpToLandmark`; a `restored` overlay stays mounted at opacity 0 until the next stage (`:9857-9870`).
- Cost of the stage: no new renderer, canvas, effect or ticker. The work rides the existing animate loop — one `stageFrameFor` call, at most three camera writes, at most a few cue dispatches per frame (`:7167-7191`) — and React state is set only when the phase changes (`:7213-7217`). Disposal is the normal `finishCitadelStage` path (`:7127-7162`).
- Mark and palette: the pill is drawn with the school palette — crimson border for Mädchen, an inline blade (`data-stage-blade`, `:9892-9894`) for Mädchen, and a 27 px `ThreadGlyph` for Jungen (`:9877-9885`, floor `src/game/strikePresentation.ts:141`).

### 3. `src/App.tsx` — one request per landed deed, five doors, no second stage

- `worldStageRequest` state, a nonce ref and `openWorldStage` (`:1254-1266`). The click calls `arenaAudio.unlock()` (`:1259`) so seat-09's cues can sound on the beat clock; reduced-motion is read from `matchMedia` (`:1261-1264`). The request is handed to the view at `:4568-4569` and cleared by `onStageRequestHandled`.
- `onExecuteMadchenExecution` (`:3855-3880`): on `res.ok` and a resolved scene, `setStrikeCine(null)` then `openWorldStage` with `method: 'execution'`, `targetKind: cine.victimKind`, `success: res.success`, `bloodlust: cine.bloodlust` (`:3863-3876`).
- `onExecuteMadchenOperation` (`:3908-3933`): every Mädchen operation (sabotage, bombing, assassination, kidnapping, arson, garrison_turn, spectacle_execution) opens the yard stage with `method: kind` (`:3916-3929`).
- `onMadchenStrike` (`:3934-3970`): the Strike Palette's two Mädchen blades (`assassinate`, `humiliate`, `src/components/SchoolStrikePanel.tsx:48-53`) open the same stage; target name/kind come from `madchenTargetList` (`:3951-3958`), success from the resolved result (`:3963`), bloodlust from the heir (`:3964`). The trigger ids in the panel are untouched (`src/components/SchoolStrikePanel.tsx:188`).
- `onJungeStrike` (`:3978-4010`): a landed Zersetzung / torture opens with `outcome.targetId`, `outcome.targetName`, `outcome.targetKind`, `outcome.method`, `outcome.success` (`:3994-4004`) — a failed roll still opens as a miss (no wound, no push-in).
- `onPerformJungenRite` (`:4011-4046`): now accepts the optional `proof?: JungenRiteProof` (type import `:295`) and forwards it to `performJungenRite(campaign, heirId, kind, proof ?? {})` (`:4016`). On a seal, the target is read back from the operation the engine just wrote (`:4029-4032`) and the stage opens with `school: 'jungen', method: kind` (`:4034-4043`) for all four rites (Zersetzung, torture, interrogation, splicing). If the engine wrote no `targetId`, no stage opens (honest gate).
- Fallback is inert for the new path: `MadchenStrikeCinematic3D` still exists as a component (`:5416`) but nothing sets it any more. The other private-room overlays (`onViewInterrogation`, `onViewZersetzung`, `onViewTorture`, beast lab, etc.) were not touched.

### 4. What did not land (honest)

- **No stage VFX yet.** Seat-07's `strikeBeats` numbers (mist, flash, droplets, pool scale) are carried in `plan.presentation.beats` but no world `vfxManager` burst is spawned at contact. What plays is lighting, camera, the `attack`/`hit`/`defeat` animations and the DOM mark. That is the Wave-2 task below.
- **Only a rendered cast slot can be a body.** `resolveStageSlot` (`:7115-7124`) finds hound/spouse/heir/citizen/slave slots. A prisoner, the psychiatrist or an autonomous agent not among the rendered cast gets the camera and the attacker's swing, but no victim rig. The pill names the right victim; the world may not show one.
- **No browser interaction was exercised by me.** Typecheck and the pure test are green; a real click → travel → contact → restored run in Chrome belongs to seat-10 Lane F. In particular the interplay of the deferred structural rebuild (`:9607`, `:7156-7161`) with a camp mutation from the same click is reasoned from code, not watched.
- **The rite panel still passes two arguments.** `JungenOperationsPanel` does not yet thread a proof; seat-02 owns it (see Wiring notes).

## Evidence

| Check | Result |
| --- | --- |
| `./node_modules/.bin/tsc --noEmit` (whole project, after all edits) | exit 0 |
| `./node_modules/.bin/tsx --test src/game/worldStageDirector.test.ts` | 1 file, 26 cases, pass (exit 0) |
| Neighbour tests re-run green after their landings | `citadelStageSpec.test.ts` 23 cases, `strikePresentation.test.ts`, `missionAudio.test.ts` |
| `git diff --stat` | my edits only: `src/App.tsx`, `src/components/ImperiumWorld3DView.tsx`, plus the two new `worldStageDirector` files; no commit |

- Pure proof for the no-cut guarantee and exact restore: `src/game/worldStageDirector.test.ts:199-221`, `:312-322`, `:292-311`. The no-cut case samples `stageFrameAt` every 10 ms and asserts the lens never jumps.
- The contract that matters for the review question lives in `src/game/worldStageDirector.ts:355-459` (the shot), `src/components/ImperiumWorld3DView.tsx:7164-7219` (the application) and `:8814-8822` (the trigger).
- The lighting read is the live snapshot, never a constant: `src/components/ImperiumWorld3DView.tsx:7077-7088`; the dim and restore maths are seat-06's (`src/game/citadelStageSpec.ts:377`).
- Audio follows seat-09's prescription exactly: `arenaAudio.unlock()` on the click (`src/App.tsx:1259`), `atMs: 0` when the sim clock reaches a cue (`src/components/ImperiumWorld3DView.tsx:7183-7187`), no `stopArenaAudio` on exit.

## Wiring notes (lead)

1. **Junge rite panel proof (needed for the rite doors to show up in the browser).** `src/components/JungenOperationsPanel.tsx:192` and `:377` still call `onPerformJungenRite(heirId, kind)` with two arguments. Seat-02 should pass a real `JungenRiteProof` third argument: Zersetzung `{ targetId }`, torture `{ victimId }`, interrogation `{ prisonerId, infoYield }`, splicing `{ beastId, subjectId, subjectKind?, mutagenId }`. `src/App.tsx:4011` already accepts and forwards it (`:4016`), and the stage reads the target back from the written operation (`:4029-4043`). `src/components/PolityView.tsx:439` currently types the prop with two parameters only; widen it to `(heirId, kind, proof?: JungenRiteProof)`. With no proof the engine refuses and no stage opens, which is the Lane A gate working.
2. **Parity manifest.** `scripts/test-parity-manifest.json` (lead-owned) needs the new `src/game/worldStageDirector.test.ts`. I did not touch it.
3. **`SchoolStrikeFn` erases `success`.** `src/components/SchoolStrikePanel.tsx:25-36` types the returned result without `success`; `src/App.tsx:3963` casts for it. A one-line widening of that type would remove the cast (optional, not required for the stage).
4. **Gate.** This wave is an implementation wave; the report gate is `node scripts/gamedev-wave.mjs --wave 118 --implementation`.

## Wave-2 task

### Play the contact beat with the arena's own blood: spawn the strike VFX from the stage clock

At the world stage's contact beat (`src/components/ImperiumWorld3DView.tsx:7193-7207`, clock `src/game/worldStageDirector.ts:355-459`), call the existing `vfxManager` (`src/components/ImperiumWorld3DView.tsx:6870`, spawned the same way at `:8883-8891`) with seat-07's `plan.presentation.beats` at the severity rung: Mädchen blade-gout and mist in crimson, Jungen thread-glyph ring in teal, pool scale and droplets at the victim's feet — reduced-motion and software-WebGL paths included — then have seat-10 re-run the in-citadel browser proof with one Mädchen and one Jungen landed deed.

## Confidence

**High** on the pure director, the types and the unit proof: the shot is a closed-form function of `(request, from, elapsedMs)` with 26 cases including end-point identity and the 10 ms no-cut sweep, and the whole project typechecks. **Medium** on the runtime: no browser ran it here, the cast-lookup limits are known, and the structural-rebuild deferral is reasoned rather than observed. **Low** on nothing I claimed as landed; the VFX gap and the panel proof gap are stated above instead of being papered over.

**Files changed by this seat:** `src/game/worldStageDirector.ts` (new), `src/game/worldStageDirector.test.ts` (new), `src/components/ImperiumWorld3DView.tsx`, `src/App.tsx`. No commit; no other seat's file edited.
