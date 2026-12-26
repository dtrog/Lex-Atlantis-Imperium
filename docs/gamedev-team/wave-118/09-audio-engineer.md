# Wave 118 — Audio Engineer: one beat clock for the citadel stage

## Verdict

**LANDED at module level; NOT YET AUDIBLE in the played game.** Lane B item 4 (`docs/gamedev-team/wave-118/00-brief.md:53`) is written, typed and asserted: `src/game/missionAudio.ts` (404 lines) emits the whole mission score as cue beats on the stage clock, and `src/game/missionAudio.test.ts` (464 lines, 22 cases) passes. Every beat lands at or before the hold end (2220 ms), so nothing rings into the restore phase.

What is **not** landed, honestly:

- **No caller exists.** `src/App.tsx` still plays only `audioEngine.playSealStamp()` in the four palette handlers (`src/App.tsx:3879`, `src/App.tsx:3898`, `src/App.tsx:3923`, `src/App.tsx:3940`); `grep -n missionAudio src/App.tsx` returns nothing. The app is exactly as mute as Wave 117 measured.
- **The stage that would drive the clock is a stub right now.** When this run began `src/game/worldStageDirector.ts` (brief item 1, `docs/gamedev-team/wave-118/00-brief.md:50`) did not exist; as I finish, seat-08 has created it with one line of content (`// Wave 118 Lane B — citadel stage implementation (seat-08)`), and no file in `src` outside the module imports `missionAudio` yet (`grep -rln missionAudio src --include=*.tsx --include=*.ts`). Neither `src/App.tsx` nor `src/components/ImperiumWorld3DView.tsx` is wired to it. Seat-08 owns that wiring; my module is the half they asked for (their request is quoted in Evidence).
- **`tsc --noEmit` is green as I finish, after being red on other lanes' files.** My last whole-project run is exit 0. While the other lanes were writing, three earlier runs were red on three different files, none mine: `src/game/playerKinds118.test.ts(120,79): error TS1002: Unterminated string literal.`, `src/game/jungenEngine.ts(336,47): error TS2304: Cannot find name 'MutagenDose'.`, and `src/game/jungenMissionBoard.ts(1018,41): error TS2448: Block-scoped variable 'boardNow' used before its declaration.` Zero diagnostics mention `missionAudio` in any run.
- **The audience field is not passed by the caller I agreed with.** Seat-08's request shape has no `audience`, so a public torture will play the private (crowd-free) score until someone passes it. The module supports it; the wiring note below says where it comes from.

## What landed

Files I own and wrote, and nothing else:

| File | Lines | Role |
| --- | --- | --- |
| `src/game/missionAudio.ts` | 404 | pure timeline + clamped-beat player |
| `src/game/missionAudio.test.ts` | 464 | 22 consolidated cases, one runner |

### The public API (all quotes are the shipped signatures)

- `export function missionSoundTimeline(request?: MissionSoundRequest | null): MissionSoundCue[]` — `src/game/missionAudio.ts:266`. Total function: null/non-object → `[]`, unknown school → `[]`, wrapped in `try/catch` (`src/game/missionAudio.ts:267-278`).
- `export function missionBeatNames(beats: readonly MissionSoundCue[]): string` — `src/game/missionAudio.ts:282`. Unique beat names in time order, comma-joined, for `data-mission-audio-beats`.
- `export function missionCuePlan(atMs: number): MissionCuePlan` — `src/game/missionAudio.ts:298`. Splits a beat into `{ timerMs, arenaDelayMs }` around the arena's 500 ms delay ceiling; the two parts always sum to the requested time.
- `export function playMissionCue(cue: MissionCueId, opts?: PlayMissionCueOptions): void` — `src/game/missionAudio.ts:327`. Fires one beat; never throws into a render loop (every branch is guarded).
- `export function playMissionScore(beats: readonly MissionSoundCue[]): MissionScoreHandle` — `src/game/missionAudio.ts:377`, with `stop()` on the handle (`src/game/missionAudio.ts:366`). Fallback for a caller that has no frame clock.
- Types: `MissionSchool` (`src/game/missionAudio.ts:51`), `MissionMethod` (`src/game/missionAudio.ts:52`), `MissionAudience` (`src/game/missionAudio.ts:54`), `MissionCueId = ArenaSfxCue | 'whisper'` (`src/game/missionAudio.ts:56`), `MissionSoundCue { beat; atMs; cue; volume }` (`src/game/missionAudio.ts:58`), `MissionSoundRequest` (`src/game/missionAudio.ts:68`).

### The stage clock, as constants seat-08 can read

| Constant | Value | Line |
| --- | --- | --- |
| `MISSION_STAGE_TRAVEL_END_MS` | 600 | `src/game/missionAudio.ts:32` |
| `MISSION_STAGE_IMPACT_START_MS` | 600 | `src/game/missionAudio.ts:34` |
| `MISSION_STAGE_CONTACT_MS` | 1020 | `src/game/missionAudio.ts:36` |
| `MISSION_STAGE_HOLD_END_MS` | 2220 | `src/game/missionAudio.ts:38` |
| `MISSION_STAGE_TOTAL_MS` | 2670 | `src/game/missionAudio.ts:40` |
| `ARENA_MAEDCHEN_IMPACT_MS` | 710 | `src/game/missionAudio.ts:43` |
| `MISSION_STAGE_OFFSET_MS` | 310 | `src/game/missionAudio.ts:45` |
| `ARENA_PLAY_DELAY_CEILING_MS` | 500 | `src/game/missionAudio.ts:47` |
| `ZERSETZUNG_BREAK_MS` | 2140 | `src/game/missionAudio.ts:178` |
| `TORTURE_BREAK_MS` | 2140 | `src/game/missionAudio.ts:195` |

### Mädchen: the arena finisher score, re-anchored (no new audio bytes)

`maedchenTimeline` (`src/game/missionAudio.ts:138`) takes `finisherSoundTimeline('maedchen', kind, propId)` (`src/game/arenaFinisher.ts:331-369`) and shifts **every** kept beat by `MISSION_STAGE_OFFSET_MS`. The offset is derived, not invented: the arena's Mädchen impact is `FATALITY_ATTACK_START + FATALITY_ATTACK_DURATION * style.impact` = 0.05 + 1.2 × 0.55 = 0.71 s (`src/game/arenaFinisher.ts:207-208`, `src/game/arenaFinisher.ts:264-266`, rounded to ms at `src/game/arenaFinisher.ts:338`), and the citadel stage's contact is 1020 ms. 1020 − 710 = 310. That single number closes the Wave 117 finding that the arena score was 310 ms early for this stage.

- Contact lands on 1020 ms for the weapon voice, with the arena's own 18 ms layer spacing preserved (1020 / 1038 / 1056), gains 1 / 0.85 / 0.45 from `FINISHER_CONTACT_GAINS` (`src/game/arenaFinisher.ts:327`).
- Severity comes from the same ladder the stage uses (`src/game/madchenStrikeCine.ts:37`, `src/game/madchenStrikeCine.ts:47-54`); `normalizeSeverity` (`src/game/missionAudio.ts:116-129`) accepts the string names **and** seat-08's numeric 0..4, with 0 read as the weakest wound on a success (`src/game/missionAudio.ts:126`).
- **A miss is the riser only** (`src/game/missionAudio.ts:149-152`): no contact, no fall, no clatter, no sting, no crowd. `success: false` forces `'miss'` first (`src/game/missionAudio.ts:118`) — that ordering was a real bug I found and fixed, see Evidence.
- A clean `blood` cut drops the armour clatter; `wound` and above keep it (`src/game/missionAudio.ts:158`). A body in one piece does not clatter.
- Humiliation swaps the fatality cue set for the prop voice at contact (0.8 gain, `src/game/arenaFinisher.ts:329`) and the soft 0.45 fall. All five props map to real catalogue voices: `rubber_chicken → chicken_honk`, `pacifier_scepter → pacifier_squeak`, `pram_of_the_fallen → pram_creak`, `cap_and_bells → jester_bells`, `diaper_of_shame → raspberry_rasp`; an unknown prop falls back to `pacifier_squeak` instead of silence.
- **Crowd voices are gated on a real audience** (`src/game/missionAudio.ts:132`, `src/game/missionAudio.ts:156`): default `'none'` strips every `crowd_*` cue and `humiliation_razz`. A private night in the citadel is private.

### Jungen: compressed onto the same 2670 ms stage

Seat-08 asked for the six-second Zersetzung room compressed into the hold. I did not time-scale the old room (that would put whispers 90 ms apart and trip the engine's own rate limit); I re-authored a dry clock:

- Zersetzung: `expose_sting` at contact, then five whispers at 1150 / 1370 / 1590 / 1810 / 2030 ms (`ZERSETZUNG_FIRST_WHISPER_MS`, `ZERSETZUNG_PULSE_EVERY_MS`, `ZERSETZUNG_WHISPER_COUNT`, `src/game/missionAudio.ts:174-176`), a `stun_ring` flinch after the 2nd and 4th (`src/game/missionAudio.ts:179`), and `body_fall` at the break, 2140 ms.
- The whisper spacing is 220 ms **because `audioEngine.playWhisper()` silently drops any call inside 160 ms of the last one** (`src/game/audio.ts:485-486`: `if (since >= 0 && since < 0.16) return;`). Case 12 asserts the gap.
- Torture: four blows at 1020 / 1300 / 1580 / 1860 ms (`src/game/missionAudio.ts:190-192`) each led by a 160 ms `swing_light` (`src/game/missionAudio.ts:193`), a `stun_ring` stagger at 1990 (`src/game/missionAudio.ts:194`), the break at 2140. Blow gains taper 0.95 → 0.85 → 0.85 → 0.8 (`src/game/missionAudio.ts:197`) so the fourth blow is weaker, not louder.
- A failed Jungen rite is **one** deflated beat at 1020 ms and never the break, and never a crowd (`src/game/missionAudio.ts:219-225`).
- Audience, when passed: other Jungen get `crowd_murmur` 0.35 at contact and `crowd_laugh` 0.5 at the break; the public gets `crowd_gasp` 0.5 and `crowd_cheer` 0.55 (`jungenAudienceCues`, `src/game/missionAudio.ts:199`). That mirrors the three-way audience choice in `doctrine/atlantis-jungen.md:301-315` (none / other Jungen / public).
- Any Jungen method outside `torture` (the rites: interrogation, splicing, and anything later) uses the Zersetzung shadow set, exactly as seat-08 requested.

### The scheduling fix that Wave 117 asked for

`arenaAudio.playArenaCue`'s own delay is hard-clamped: `Math.min(0.5, Math.max(0, safeNumber(delaySeconds, 0)))` (`src/game/arenaAudio.ts:2284`). Wave 117's finding was that a 1020 ms offset passed as `delayMs` becomes 500 ms and the score plays early. `missionCuePlan` (`src/game/missionAudio.ts:298`) waits out everything beyond 500 ms on a timer and hands the arena only the remainder, and `playMissionCue` (`src/game/missionAudio.ts:327`) is the only place that does the waiting. Volume is passed through to the arena's own clamp (`src/game/arenaAudio.ts:2377-2380`, 0..2) — no re-normalisation here.

## Evidence

### Commands run (my files only, per the working rules at `docs/gamedev-team/wave-118/00-brief.md:86-88`)

```
./node_modules/.bin/tsx --test src/game/missionAudio.test.ts
  → exit 0 · tests 1 · pass 1 · fail 0 · duration_ms 174.3 (22 cases inside the one runner; re-run after the report)
./node_modules/.bin/tsc --noEmit          (four runs while the other lanes were writing)
  run 1 → exit 2 · src/game/playerKinds118.test.ts(120,79): error TS1002: Unterminated string literal. (+6 more in that file)
  run 2 → exit 2 · src/game/jungenEngine.ts(336,47): error TS2304: Cannot find name 'MutagenDose'.
  run 3 → exit 2 · src/game/jungenMissionBoard.ts(1018,41): error TS2448: Block-scoped variable 'boardNow' used before its declaration.
                  src/game/jungenMissionBoard.ts(1018,41): error TS2454: Variable 'boardNow' is used before being assigned.
                  src/game/jungenMissionBoard.ts(1018,60): error TS2448: Block-scoped variable 'boardNow' used before its declaration.
  run 4 → exit 0 · no diagnostics (other lanes' fixes landed; 0 mention missionAudio in any run)
```

Test shape follows the consolidated contract: `// @consolidated-by scripts/consolidate-tests.mjs` header, `const CASES` at `src/game/missionAudio.test.ts:52`, one runner `test('missionAudio.test.ts — 22 cases', …)` at `src/game/missionAudio.test.ts:446`. I did not touch `scripts/test-parity-manifest.json`.

**Bug found by my own tests, then fixed:** the first `normalizeSeverity` returned a string severity unchanged when `success: false`, so a failed strike at `'wound'` still played contact, fall and clatter — 3 of 22 cases failed. Fixed by testing failure first (`src/game/missionAudio.ts:118`, `if (!success) return 'miss';`). Re-run: 22/22.

### Runtime dump (executed, not reasoned — `tsx` against the shipped module)

| Request | Beats | Last | Count | `missionBeatNames` |
| --- | --- | --- | --- | --- |
| Mädchen assassinate, wound | riser 660 → contact 1020/1038/1056 → fall 1480 → clatter 1500 → sting 1640 | 1640 | 7 | `riser,contact,fall,clatter,sting` |
| Mädchen assassinate, severity 1 | same minus clatter | 1640 | 6 | `riser,contact,fall,sting` |
| Mädchen, `success: false`, severity 4 | riser 660 only | 660 | 1 | `riser` |
| Mädchen humiliate, pacifier_scepter | riser 700 → prop 1020 → fall 1480 | 1480 | 3 | `riser,prop,fall` |
| Mädchen assassinate wound, audience public | + gasp 310, apex 1060, hush 1260 | 1640 | 10 | `gasp,riser,contact,apex,hush,fall,clatter,sting` |
| Jungen zersetzung | contact 1020 → whisper 1150/1370/1590/1810/2030 → flinch 1370/1810 → break 2140 | 2140 | 9 | `contact,whisper,flinch,break` |
| Jungen torture | swing 860/1140/1420/1700 → blows 1020/1300/1580/1860 → stagger 1990 → break 2140 | 2140 | 10 | `swing,contact,blow,stagger,break` |
| Jungen torture, audience public | + witness 1020 (`crowd_gasp` 0.5), applause 2140 (`crowd_cheer` 0.55) | 2140 | 12 | `swing,contact,witness,blow,stagger,break,applause` |
| Jungen zersetzung, other_jungen | + witness 1020 (`crowd_murmur` 0.35), applause 2140 (`crowd_laugh` 0.5) | 2140 | 11 | `contact,witness,whisper,flinch,break,applause` |
| Jungen torture, failed, public | contact 1020 (`stun_ring` 0.6) only | 1020 | 1 | `contact` |
| Jungen `splicing` (rite fallback) | identical to zersetzung | 2140 | 9 | `contact,whisper,flinch,break` |
| unknown school `athens` | none | — | 0 | `` (empty) |

Mädchen contact gains from the dump: `poleaxe_cleave@1`, `impact_flesh@0.85`, `cast_chime@0.45`; fall `body_fall@0.95`; clatter `armor_clatter@0.7`; sting `brass_sting@0.8`. Torture blow gains 0.95 / 0.85 / 0.85 / 0.8. `school: 'madchen'` (seat-08's spelling) and `'mädchen'` are both accepted by `normalizeSchool` (`src/game/missionAudio.ts:94`).

`missionCuePlan` from the same run: `0⇒{0,0}`, `500⇒{0,500}`, `501⇒{1,500}`, `1020⇒{520,500}`, `1640⇒{1140,500}`, `2140⇒{1640,500}`, `2670⇒{2170,500}`. Case 17 asserts the split exhaustively for 0..3000 ms (`timerMs + arenaDelayMs === t`, `arenaDelayMs ≤ 500`); negative and `NaN` inputs clamp to `{0,0}`.

Every cue id emitted is either `'whisper'` or a member of the 70-entry `ARENA_SFX_CUES` catalogue (case 18 checks membership plus a legal volume and `atMs ≤ 2220`), so this score needs **zero new audio assets** — the point of reusing `src/game/arenaFinisher.ts:331-369`.

### Seat-08's contract, verbatim (their message, this wave)

> "my stage is pure sim-time, t=0 at open: travel 0.00–0.60 s, impact 0.60–1.02 s (contact at 1.02 s), hold 1.02–2.22 s (1.2 s, actor anim at 0.4×), restore 2.22–2.67 s … compress Jungen (zersetzung + torture) cues into 0–2670 ms with the last cue ≤ 2220 ms … expose the constants you want me to read (e.g. ZERSETZUNG_BREAK_MS) … Also export something like missionBeatNames"

All four asks are met and pinned by case 16 (clock constants) and case 14 (Jungen last beat ≤ 2220 ms). I sent seat-08 the on-disk API and the frame-loop snippet below.

### What remains unverified

- **Browser audibility is unverified.** No headless audio capture was taken; there is no assertion anywhere in the repo that a `AudioContext` actually produced sound for this module. Everything above proves *scheduling and data*, not loudness.
- **Sim-clock alignment is unverified** until seat-08's frame loop exists: a stalled tab or a paused sim can drift the beats from the pictures, and my module has no way to detect that (it is pure).
- The mix against the world ambience (footsteps at `src/components/ImperiumWorld3DView.tsx:8714`, zone beds via `src/game/worldAudio.ts:24-32`, whose only import in that view is `src/components/ImperiumWorld3DView.tsx:8`) is unverified — `playWhisper` ducks music internally (`src/game/audio.ts:491`) but arena cues do not duck the world bed.
- `src/game/audio.ts:260` still discards pan (`void opts.pan;`), so the score is mono-centred regardless of where the victim stands. Unchanged by me, still unverified as a design intent.

## Wiring notes (lead)

I own no app files, so this is the wiring for whoever integrates Lane B (seat-08 first, lead at integration per `docs/gamedev-team/wave-118/00-brief.md:36`).

```ts
import { missionSoundTimeline, missionBeatNames, playMissionCue } from '@/src/game/missionAudio';
import { arenaAudio } from '@/src/game/arenaAudio';
```

1. **Unlock inside the click, not inside the frame loop.** `arenaAudio.unlock()` (`src/game/arenaAudio.ts:2384-2400`) must run in the gesture that opens the stage; the app already does this at `src/App.tsx:1267`, `src/App.tsx:1313`, `src/App.tsx:1475`. Precedent for arena cues outside the arena: `src/components/RaceTrack3D.tsx:235-253`.
2. **Build the request at stage open, once.** Mädchen palette (`src/App.tsx:3885-3903`): `{ school: 'maedchen', method, severity: madchenStrikeSeverity(heir.madchen?.bloodlust ?? 0, res.success), success: res.success, propId, targetKind }` — the severity helper is `src/game/madchenStrikeCine.ts:47-54`, and `res.success` is the `MadchenStrikeResult` from `src/game/madchenExecutions.ts`. Mädchen operation (`src/App.tsx:3874-3884`) already builds a scene at `src/App.tsx:3880`, so `cine.severity` can be passed straight through. Jungen strike (`src/App.tsx:3911-3928`): `{ school: 'jungen', method, success: res.success }`. Jungen rite (`src/App.tsx:3929-3944`): `{ school: 'jungen', method: kind, success: true }`. Darkness roll (`src/App.tsx:3904-3910`) is not a stage — leave it silent or give it a rite-shaped score, but do not open a stage for it.
3. **Fire from the sim clock, do not re-delay.** With the beat list sorted (it already is):
   ```ts
   while (i < beats.length && beats[i].atMs <= simElapsedMs) {
     playMissionCue(beats[i].cue, { volume: beats[i].volume, atMs: 0 });
     i++;
   }
   ```
   `atMs: 0` matters: the frame loop already waited, and passing the beat time again would double it. If a caller has no frame clock, use `playMissionScore(beats)` once and keep the handle to `stop()` on unmount (`src/game/missionAudio.ts:377`).
4. **Attribute for the E2E lane:** `data-mission-audio-beats={missionBeatNames(beats)}` — it mirrors the arena's `data-arena-audio-beats` (`src/components/CombatArena3D.tsx:4788-4791`), so a test can assert the score without listening.
5. **Pass `audience` when there is one.** Only the torture flow has a real audience choice (`doctrine/atlantis-jungen.md:301-315`); map it to `'none' | 'jungen' | 'public'`. If nothing passes it, the default is a private, crowd-free score — which is correct for a night in the citadel and wrong for a public torture. This is the one field seat-08's current request shape lacks.
6. **Never call `arenaAudio.stopArenaAudio()` to end a stage** (`src/game/arenaAudio.ts:2555-2567`): it tears down the whole arena ambience and throttle map. Stop the beat timer instead.
7. **One stage per deed.** The four handlers currently stamp a seal (`src/App.tsx:3879`, `src/App.tsx:3898`, `src/App.tsx:3923`, `src/App.tsx:3940`). When the world stage opens, that stamp should either move into the stage's contact beat or stay as the UI click — but the private-room mounts (`src/App.tsx:5314-5316`, `src/App.tsx:5318`) must not also open, or the player gets two performances of one murder. Those rooms stay as the muted fallback the brief allows (`docs/gamedev-team/wave-118/00-brief.md:55`); I did not add audio to them.

## Wave-2 task

### W2-MISSION-AUDIO-118-01 — Make the citadel stage audible and prove it in a browser

Take `missionSoundTimeline` from a proven module to a heard score, and close the two gaps this wave leaves open: no caller passes `audience`, and nothing anywhere asserts that sound came out.

**Build:** add the audience argument to the torture stage request (read the choice where the rite is resolved, not from a new UI), and add a one-line stage-audio guard so a deed can never schedule two scores (the world stage and a private room) in the same frame.

**Wire:** the four palette handlers in `src/App.tsx:3874-3944` through seat-08's stage open, using the request builders above; the frame loop fires `playMissionCue(cue, { volume, atMs: 0 })`; `arenaAudio.unlock()` stays in the click.

**Tests:** extend `src/game/missionAudio.test.ts` with the audience-from-state mapping and the double-score guard; add one E2E case in the living-arena style that opens a Mädchen strike and a Jungen torture, reads `data-mission-audio-beats`, and samples the audio graph (an `AudioContext` destination tap or a `ScriptProcessor`/worklet RMS probe) to assert non-silence at contact and at the break. Report the measured RMS, not just "a cue was scheduled".

**Acceptance:** contact audible within ±60 ms of the stage's 1020 ms contact frame; no beat after 2220 ms; a public torture carries `crowd_gasp` + `crowd_cheer` while a private one carries neither; a failed strike produces exactly one beat; whole-project `tsc --noEmit` exits 0; `npm test` green.

**Files:** `src/game/missionAudio.ts`, `src/game/missionAudio.test.ts`, the Lane B stage driver and its E2E case. Out of scope: new audio assets, a world ambience bed, stereo pan (`src/game/audio.ts:260` is a separate decision), voice casting, doctrine edits.

**Sequencing:** blocked until the Lane B stage exists and fires beats; do not start by re-tuning the timeline, which is already asserted on the agreed clock.

## Confidence

- **High** on the pure timeline: 22 asserted cases, an executed dump of twelve request shapes, catalogue-membership checks, and an exhaustive 0..3000 ms scheduling split. The numbers in this report are copied from a run, not estimated.
- **High** on the two engine facts the design rests on, both read at source: the arena's 500 ms delay clamp (`src/game/arenaAudio.ts:2284`) and the 160 ms whisper rate limit (`src/game/audio.ts:485-486`).
- **Medium** on the stage fit: the clock matches seat-08's written contract exactly, but their driver is a one-line stub at the moment I finish and no frame loop calls the score yet, so the alignment is contractual rather than observed.
- **Low / unverified** on what the player hears: no browser capture, no mix measurement against the world bed, no proof that the volumes read well outside the arena.
- **Not mine to fix, and no longer red:** the whole-project typecheck was red on a different foreign file in each of three runs while other lanes were editing (`src/game/playerKinds118.test.ts:120`, `src/game/jungenEngine.ts:336`, `src/game/jungenMissionBoard.ts:1018`); after those fixes landed my last run exits 0. My two files contribute no diagnostics in any run.

Only files written are this report and the two missionAudio files; no app wiring, no doctrine edits, no commit.
