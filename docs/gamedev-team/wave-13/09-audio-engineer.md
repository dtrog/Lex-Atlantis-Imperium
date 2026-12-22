# Wave 13 — Audio Engineer Review

> **Seat:** Audio Engineer / Composer · **Wave:** 13, review only · **Date:** 2026-12-22
> **Question:** can the new war table, Civic Instruments, eugenics theatre, Domus ceremonies and Domus pets be heard — score, SFX, TTS — and what is the single highest-value audio fix?

## Verdict

**Pass with one loud gap — the score and the button layer reach the new screens; the two new full-screen 3D rites are silent films, and the Domus pets are mute.**

- **War table — heard.** The restored tab sits behind `theater === 'wartable'` (`src/App.tsx:2172–2174`, `2426`, `4002`), and the single mood selector `musicEngine.setMood(screen === 'title' ? 'title' : theater)` (`src/App.tsx:564–566`) therefore plays **Bellum** (`rootMidi 38`, DORIAN, 66 BPM, drums 0.55, bell 0.1 — `src/game/musicEngine.ts` `MUSIC_MOODS.wartable`). Twenty-two of the twenty-three `on*` props wired at `src/App.tsx:4002–4120` call `audioEngine` (`playSealStamp`, `playAttack(true)`, `playClick`) before they mutate state; the exception is `onOpenTechTree` (`4006`), which opens the tree in silence. No TTS, no dedicated return sting.
- **Civic Instruments — half heard.** The panel itself has no audio import and is purely presentational (`src/components/CivicInstrumentsPanel.tsx`, 330 lines); everything comes from its `App.tsx:3915–3965` handlers. Research opens with `playClick`; a successful licence seals with `playSealStamp`; a successful trade or maximise pays with `playCoins`. Every failure branch (insufficient DA, no new corridor, failed exchange) returns `ok: false` with only a toast/`role="status"` line — no sound at all. Score behind the panel is the world mood, **Vigil of Ash**. No TTS.
- **Eugenics theatre — silent film.** `onCrossBreedBeasts` fires `playSealStamp` before `setEugenicsCinematic` (`src/App.tsx:3529`); `onHybridBreedSentient` fires `playAttack(true)` before it (`src/App.tsx:3595`). After that `EugenicsExperiment3D.tsx` (1,142 lines) contains zero audio, voice or music references. The four-beat play (`PHASE_AT = { charge: 2.4, fallen: 5.0, born: 7.6 }`, line 49) is 7.6 s of THE CHARGE / THE FALLEN / THE PROGENY with no beat sound, no narrator, and no score duck — only whatever Concilium/Vigil bed was already running behind the overlay.
- **Domus ceremonies — silent film.** Each of the four rites is preceded by one generic cue (`playSealStamp` for office, `playClick` for spouse discipline, adultery and slave discipline — `src/App.tsx:2683–2708`, `2796–2812`, `2826–2841`, `2982–2994`), then `DomusCeremony3D.tsx` (514 lines, new) runs a staged clock `AT = { one: 0, two: 2.4, three: 4.8 }` and `DONE_AT = 6.6` (lines 22–23, timers 71–89) with **no audio calls whatsoever**. The dose rite and the three household brawls reach `announceDomusCeremony` through `HouseholdHubPanel.tsx` (`139–190`) with no trigger sound either. The written phase lines exist (`domusCeremonyCopy` in `src/game/domusCeremony.ts`) and the `narrator` casting exists — nothing performs them.
- **Domus pets — mute.** `Serve Alcohol` and the three dose buttons (`data-testid="domus-pet-serve-…"`, `domus-pet-dose-…`, `HouseholdHubPanel.tsx:419–475`) call `apply(servePetAlcohol(...))` / `apply(dosePet(...))`, and `apply` is only `onUpdate(res.state); setNotice(res.message)` (`124–127`). No SFX, not even a button click, no `announceDomusCeremony` entry for pets, no TTS. The only sound while a pet is dosed or served is the Polity bed.

| Surface | Score | SFX | TTS | Audible verdict |
| :--- | :--- | :--- | :--- | :--- |
| War table | **Bellum**, automatic via `theater` | 22/23 handlers wired | none | Heard; no dedicated return sting |
| Civic Instruments | Vigil of Ash (world3d bed behind panel) | success only | none | Heard on success, mute on refusal |
| Eugenics theatre | theatre bed only, **not ducked** | one pre-curtain `playAttack(true)` / `playSealStamp` | none | **Silent 7.6 s from curtain to born** |
| Domus ceremonies (all 4 kinds) | theatre bed only, **not ducked** | one generic click/seal at trigger | none | **Silent 6.6 s, three phases** |
| Domus pets (serve + 3 doses) | Polity bed only | none | none | **Mute** |

**Single highest-value audio fix:** give the two new 3D rites a sound spine — a score duck at mount plus one distinct procedural cue per phase/beat, fired from `DomusCeremony3D.tsx` (0 / 2.4 / 4.8 / 6.6 s) and `EugenicsExperiment3D.tsx` (charge 2.4 / fallen 5.0 / born 7.6 s). It is one shared change in `audio.ts`, touches the two files where the silence actually is, and turns the two hero set-pieces of Waves 11–12 from silent animated text into theatre. Full scope under **Wave-2 task** (`W2-AUDIO-08`).

**What the player hears, moment to moment (by source inspection).**

- *Domus, any kind:* t=0 handler `playClick`/`playSealStamp` → mount → phase `one` 0–2.4 s (bed only) → phase `two` 2.4–4.8 s (bed only) → phase `three` 4.8–6.6 s (bed only) → close enabled 6.6 s; the Close click itself is silent (`onClose` is only `setDomusCeremony(null)`, `App.tsx:4725–4727`). Dose/brawl variants: every step is silent because the hub's announce path has no cue at all.
- *Eugenics, hybrid w/ slave, hybrid w/ heir or cross-breed:* t=0 handler `playAttack(true)` or `playSealStamp` → mount → `prep` → `charge` 2.4 s → `fallen` 5.0 s (THE FALLEN card) → `born` 7.6 s (THE PROGENY card) → Close (its click is silent too, `App.tsx:4722–4724`). One sound at t=0, nothing for 7.6 s.
- *War table:* nav click `playClick` → Bellum bed → each handler cue (`playSealStamp`, `playAttack(true)`, or `playClick`) → state change. No sound marks arriving on the tab beyond the bed.
- *Civic Instruments:* click → `playClick` for research; `playSealStamp` on licensed tech; `playCoins` on opened corridor. Refusals: click on the button? No — the panel's submit buttons call the parent handler; the parent's failure branch returns without any audio call, so a refused licence or short treasury is completely silent.
- *Domus pets:* click → silent `apply` → notice text changes. No cue, no ceremony.

Severity key: no **P0** (nothing crashes, blocks or corrupts). **P1** = a hero surface of this wave is inaudible where the player expects sound. **P2** = polish, coverage or test gap.

## Evidence inspected

- `src/game/audio.ts` (378 lines) — lazy `AudioContext`, `playTone` / `playFilteredTone` / `playNoise`, `playClick` (287), `playAttack` (297), `playBattleCall` (315, ducks 0.35/1000/700), `playVettingVerdict` (324, ducks 0.5/550/500), `playWhisper` (340, rate-limited 0.16 s, ducks 0.55/520/480), `playSealStamp` (352), `playCoins` (358), `playVictory` / `playDefeat` (363/370); public `duckMusic(level, holdMs, releaseMs)` (74, clamps 0.05–1 / 40–6000 / 40–4000, no-op while muted), `onMusicDuck` (60), mute listener. **No ceremony, eugenics or pet cue exists** (no `playDomus*`, no `playEugenics*`, no `playCube*`).
- `src/game/musicEngine.ts` (462 lines) — `MUSIC_MOODS` (title, polity, wartable **Bellum**, combat **Cruor**, council **Concilium**, codex, world3d **Vigil of Ash** with `ambience 0.34`, armory, skills); no domus/eugenics/rite mood; `duck` (260), `setMood` (302, no-op when unchanged), `setMuted` (246), `start` (190, master 0.55); the duck listener is installed at 460–462. `duckMusic` is the only way a cue can lower the score.
- `src/game/voiceEngine.ts` (1,368 lines) — `VoiceSpeaker` union `examinator | markus | medicus | imperator | praeco | libitinarius | veteran | narrator` (31–40), `VOICE_CASTINGS` (87–185; `narrator` rate 0.90 / pitch 0.88, direction "Measured and dry. Speaks over the city, not to the player."), `VOICE_LIMITS` (187: maxQueue 8, maxChars 600, segmentChars 220), `VoiceSpeakOptions` (`speaker`, `priority`, `dedupeKey`, `interrupt`, `volumeScale` — 597–611), `voiceEngine.speak` (869, returns false on muted/unsupported/duplicate) and its mute-stop listener (~1358–1366). No caller in any of the five new surfaces.
- `src/game/worldAudio.ts` (59 lines) — `worldZoneFor`, zone cues, `examinatorSting`; irrelevant to the five surfaces but confirms the world cue table is zone-based.
- `src/components/DomusCeremony3D.tsx` (514 lines, new/untracked) — `Phase`, `PHASE_ORDER`, `AT` (22), `DONE_AT = 6.6` (23); timers at 71–89; "Visual only — the engine already wrote the state" (56–61); root `data-testid="domus-cinematic"` with `data-kind` / `data-phase` (408–415); `domus-phase-label` / `domus-phase-line` (485–490); close `domus-ceremony-close` gated on `done`. Zero occurrences of audio / voice / sound / music.
- `src/game/domusCeremony.ts` (157 lines) — pub/sub (`subscribeDomusCeremony`, `announceDomusCeremony`), `DOMUS_CEREMONY_KINDS = ['office','dose','adultery','discipline']`, and the full copy for all three phases of each kind (`domusCeremonyCopy`, each `phases[i]` has `label` + `line`). This is the text a narrator would read.
- `src/components/EugenicsExperiment3D.tsx` (1,142 lines, modified vs HEAD) — `PHASE_AT` (49), `PHASE_ORDER` (51), `PHASE_STEP` labels I–IV (60–65), `PHASE_PROGRESS` 18/44/74/100 (67–72), "visual only: the deterministic engine has already consumed the subject and added the hybrid before the curtain goes up" (73–83); stage computed inside the render loop (733–750, `if (nextStage !== stage)` at 746) and pushed into React state (~752); `eugenics-cinematic` `data-phase`, `eugenics-close` disabled until `born` (983–988), `eugenics-fallen-card` / `eugenics-progeny-card` (1055–1080). Zero audio / voice / sound / music references.
- `src/components/CivicInstrumentsPanel.tsx` (330 lines) — no audio import; `civic-instrument-research-open` → `onOpenResearchWindow`; `civic-license-submit` → `onLicenseTech`; `civic-trade-open-best` → `onOpenTradeRoute`; `civic-trade-maximize` → `onMaximizeTradeRoutes`; inline `civic-instrument-message` with `role="status"` / `aria-live="polite"`. Mounted at `src/components/ImperiumWorld3DView.tsx:7749–7755` inside the post-vetting branch.
- `src/components/HouseholdHubPanel.tsx` (pets block 419–475; `apply` 124–127; `brawl` 139–148; `requestDose` 157–190; imports at 31–32) — `apply` plays nothing; `brawl` and the dose execute call `announceDomusCeremony` without any cue; pet buttons only call `apply`. Mounted from `src/components/PolityView.tsx:3853` as `<HouseholdHubPanel campaign={campaign} onUpdate={onReplaceCampaign} />` — no audio callback is passed in, so fixing pets needs the hook added there or at the hub boundary.
- `src/App.tsx` — music life-cycle 544–548 (first gesture `musicEngine.start()`, `setMuted`, `voiceEngine.unlock()`), mute 560–562, mood 564–566, unmount stop 568; battle call 653; Domus triggers 2683–2708 (office, `playSealStamp`), 2796–2812 (spouse discipline, `playClick`), 2826–2841 (adultery, `playClick`), 2982–2994 (slave discipline, `playClick`); eugenics triggers 3529 (`playSealStamp`) and 3595 (`playAttack(true)`); instrument handlers 3915–3965; war table handlers 4002–4120; `DomusCeremony3D` / `EugenicsExperiment3D` mounts 4722–4727; domus pub/sub state 498–499; War Table nav 2172–2174 / 2426 and stage gate 633–636, backed by `src/game/progressionGuide.ts:183–198` (magistrate+ includes `wartable`; its comment at 185–187 still claims App hides it — stale comment, not an audio bug).
- Tests: `src/game/audioEngine.test.ts` — fake Web Audio graph, `duckMusic` broadcast/clamp/mute, `playWhisper` two filtered low tones + rate limit, "battle call and both verdict branches request a score duck", no-throw without Web Audio. **Run: `./node_modules/.bin/tsx --test src/game/audioEngine.test.ts` → 4 tests, 4 pass, 0 fail (2026-12-22).** `src/game/domusCeremonyWiring.test.ts` reads sources with `readFileSync` and asserts `AT`, `DONE_AT`, test ids and `announceDomusCeremony` calls — it asserts no sound. `tests/e2e/domus-ceremonies.mjs` and `tests/e2e/eugenics-cinematic.mjs` (494 lines) contain no audio/sound/voice/speak assertion (grep, zero hits).
- Docs: `docs/civic-art-direction.md` §VI 469–497 (Vigil of Ash, Cruor, hostile bed, field cues, voices), Wave 12 paragraph 339, E2E list and **audio coverage line 534** ("no unit test asserts their synthesis … documented from the source and not claimed as test-proven"); `docs/gamedev-team/REPORT_TEMPLATE.md`; `docs/gamedev-team/wave-13/04-eugenicist-doctrine.md` (peer conventions).
- Git: `HEAD 73c8ba8` ("feat: add eugenics experiments, domus ceremonies, and arena calling boons"); the working tree was already dirty before this review (modified `App.tsx`, `HouseholdHubPanel.tsx`, `EugenicsExperiment3D.tsx`, `BeastBreeding3D.tsx`, `domusCeremony.ts`, docs; untracked `DomusCeremony3D.tsx`, `domusCeremony.test.ts`, `domusCeremonyWiring.test.ts`, `tests/e2e/domus-ceremonies.mjs`, four `docs/screenshots/domus-*-live.png`). I made no changes beyond this file.

## Findings table

| ID | Sev | Finding | Evidence (file:line) | Fix direction |
| :--- | :--- | :--- | :--- | :--- |
| A-01 | **P1** | Domus ceremonies are silent for the whole 6.6 s, all four kinds, after a single generic click/seal; close click is silent too | `DomusCeremony3D.tsx` no audio import, timer 71–89; `App.tsx:2683–2708`, `2796–2812`, `2826–2841`, `2982–2994`; `HouseholdHubPanel.tsx:139–190` | Phase cues at `one`/`two`/`three`/`done` + duck; see W2-AUDIO-08 |
| A-02 | **P1** | Eugenics theatre: one pre-curtain cue, then 7.6 s silent across four beats; THE FALLEN and THE PROGENY arrive with no sound | `EugenicsExperiment3D.tsx:49`, `733–752` (no audio); `App.tsx:3529`, `3595` | Cue at `charge`, `fallen`, `born` stage transitions + duck |
| A-03 | **P1** | Domus pets are mute: Serve Alcohol and all three doses produce neither SFX nor ceremony sound — not even a click | `HouseholdHubPanel.tsx:124–127`, `419–475`; `PolityView.tsx:3853` passes no audio hook | Small `playClick`-class cue in `apply` when `res.ok` (e.g. coins/clink for alcohol, soft tone for dose), or lift a callback into the hub |
| A-04 | **P2** | Neither 3D rite ducks or changes the score; Concilium/Vigil keeps playing at full level under a dark rite | `audio.ts:74` (`duckMusic` exists, used only at 316/325/349); no call in either component; `musicEngine.ts:260` | Re-arm `duckMusic` at each beat cue (level ≤ 0.5, hold sized to reach the next beat; the clamp is 6000 ms — see W2-AUDIO-08); no new mood required |
| A-05 | **P2** | Civic Instruments failure branches are silent (licence refused, short treasury, no free lane) while successes are scored | `App.tsx:3926–3965` returns before `playSealStamp` / `playCoins` | One low "denied" click/tone on `ok: false`, or at least `playClick` |
| A-06 | **P2** | No TTS anywhere in the five surfaces; `narrator` casting and Domus phase copy both exist, unused | `voiceEngine.ts:87–185`, `597–611`, `869`; `domusCeremony.ts` `domusCeremonyCopy`; grep zero `voiceEngine` hits in the components | Narrator reads each Domus phase `line` with `priority:'high'`, `dedupeKey:` `domus:${kind}:${phase}`; eugenics labels optional |
| A-07 | **P2** | Zero regression guard on new sound: `audioEngine.test.ts` covers old cues only; wiring tests assert text/test ids, E2E asserts no audio; doc admits source-only | `audioEngine.test.ts` (4 tests); `domusCeremonyWiring.test.ts`; `civic-art-direction.md:534` | Extend fake-WebAudio unit tests + source-wiring asserts in the same task |
| A-08 | **P2** | War Table `onOpenTechTree` is the one silent handler; the restored table otherwise has no transition cue of its own | `App.tsx:4006` vs `4009–4120` | One `playClick` at 4006; optional brief brass ribbon on nav — not the priority |

**Reading the P1s.** The trigger-time sounds are real but they happen *before* the curtain: after the click the player gets a full-screen 3D scene whose entire language is ritual (a seal, a rod, a slab, a coil). The player's own mental model says a cinematic has audio; the 6.6 s / 7.6 s gap is where the "this is a silent prototype" feeling comes from. Note also that the engine state is already committed before either overlay opens (both file comments say so), so the sound is purely ceremonial presentation — which is exactly what is missing; there is no state-ordering risk in adding it.

**Keep (already right, do not break).** War Table inherits Bellum automatically from the existing `theater → mood` map, no new wiring needed. `duckMusic`'s clamp/mute/no-throw contract and the fake-WebAudio test harness already exist — reuse them. `playSealStamp`/`playCoins` on Civic Instruments success and the pre-curtain `playAttack(true)` on hybrid birth are the correct gestures at the right moment. `voiceEngine.speak` is already muted-safe and dedupe-aware. All of this is procedural Web Audio with no asset files or network — keep it that way.

**Reuse inventory — the primitives already in the engine (all procedural, no assets).**

| API | Where | What it gives the missing rites |
| :--- | :--- | :--- |
| `playClick()` | `audio.ts:287` | dry two-part click; cheap beat punctuation |
| `playAttack(heavy)` | `audio.ts:297` | short thud / slash; basis for rod crack |
| `playSealStamp()` | `audio.ts:352` | wax-seal two-tone (185→92 triangle, 370→366 sine); office "two" |
| `playCoins()` | `audio.ts:358` | bright pair; pet-serve / trade feedback |
| `playWhisper()` | `audio.ts:340` | rate-limited (0.16 s) filtered pair, ducks 0.55 for 520 ms; adultery "two" |
| `playNoise(duration, gain, freq, q, delay)` | `audio.ts:183` | band-passed noise burst; pour hiss, rod crack, crowd-like swell |
| `duckMusic(level, holdMs, releaseMs)` | `audio.ts:74` | clamps hold to **6000 ms** (line 78); no-op while muted |
| `musicEngine.duck` | `musicEngine.ts:260` | overlapping calls keep the deepest level and extend the hold (262–274) |
| `voiceEngine.speak(text, opts)` | `voiceEngine.ts:869` | muted-safe, dedupe-aware, returns false without Web Speech |
| `VOICE_CASTINGS.narrator` | `voiceEngine.ts:87–185` | rate 0.90 / pitch 0.88; the cast voice for `domusCeremonyCopy` lines |

**Method notes.**

- `grep -c 'audioEngine\|voiceEngine\|musicEngine\|playTone\|playNoise'` over `HouseholdHubPanel.tsx`, `DomusCeremony3D.tsx`, `EugenicsExperiment3D.tsx`, `CivicInstrumentsPanel.tsx`, `WarTableView.tsx` → **0** in each; `PolityView.tsx` also has **0** audio-engine references, so the hub is not wired from above either.
- `grep -c 'audio\|sound\|voice\|speak'` over `tests/e2e/domus-ceremonies.mjs`, `tests/e2e/eugenics-cinematic.mjs`, `src/game/domusCeremonyWiring.test.ts` → **0** in each.
- Read `src/App.tsx` handler blocks in full and matched every `on*` prop of `WarTableView` against an `audioEngine.*` call (22 of 23).
- Ran the audio unit test file only; did not start the server, a browser or an E2E (see Confidence).

**Tone direction for the missing cues (suggested, tunable — the implementer owns the exact recipe).**

| Rite / beat | Character | Existing primitive basis |
| :--- | :--- | :--- |
| Domus `office` one / two / three / done | bronze bell → wax-seal press and low thud → rising fourth → soft bell decay | `playFilteredTone` low triangle; `playNoise` short band-pass burst + `playTone` 185→92; two sines |
| Domus `dose` | glass clink → pour hiss → swallow thump → tiny bell | sine 1.4–2 kHz; band-passed noise; low triangle |
| Domus `adultery` | muted pluck → whisper-like filtered pair → two-note fall (minor third) → quiet air noise | `playFilteredTone` pair; `playNoise` short fade |
| Domus `discipline` | rod crack → low thud → second crack, lower → dry low tone | short `playNoise` ~1.5 kHz + `playTone` 120→60 saw |
| Eugenics `charge` (2.4 s) | rising saw sweep 60→240 Hz over ~1.2 s, low gain | `playTone` with `endFreq`, sawtooth |
| Eugenics `fallen` (5.0 s) | falling filtered pair plus low noise swell | `playFilteredTone` pair, `playNoise` |
| Eugenics `born` (7.6 s) | minor chord swell, 2–3 s, peaking at the card | 2–3 `playTone` sines with `delay` |

## Wave-2 task

### W2-AUDIO-08 — Give the two new 3D rites a sound spine (duck + phase cues)

**Goal.** After the curtain opens, `DomusCeremony3D` (all four `kind`s) and `EugenicsExperiment3D` are scored at every phase transition: one distinct procedural cue per beat, the ongoing score ducked under the rite, mute-safe and no-op in headless Chrome. No narrator and no new music mood in this task.

**Files in scope (expected ~5, disjoint from other seats).**
- `src/game/audio.ts` — add procedural recipes, e.g. `playDomusCue(kind, beat: 'one'|'two'|'three'|'done')` and `playEugenicsBeat(beat: 'charge'|'fallen'|'born')`; built from existing `playTone` / `playFilteredTone` / `playNoise`. **Ducking:** `duckMusic` clamps every hold to 6000 ms (`audio.ts:78`, repeated in `musicEngine.ts:262`), so one call cannot cover 6.6 s or 7.6 s. Have **each beat cue re-arm the duck** for the gap to the next beat plus margin: Domus `one` 2500 ms, `two` 2500 ms, `three` 2000 ms, `done` 700 ms; eugenics `charge` 2700 ms, `fallen` 2700 ms, `born` 2600 ms — levels 0.45 (Domus) / 0.4 (eugenics), release 600 ms. Overlapping calls keep the deepest level and extend the hold (`musicEngine.ts:269–274`), so the bed stays down to the close and returns by itself. A missed beat shortens the duck but never leaves it stuck. Keep a small table of recipes; no per-call allocation beyond what existing cues do.
- `src/components/DomusCeremony3D.tsx` — fire the cues from the existing phase clock (timer effect 71–89): `one` when the overlay mounts, `two` at `AT.two * 1000`, `three` at `AT.three * 1000`, `done` at `DONE_AT * 1000`; exactly one call per phase per mount, none after close.
- `src/components/EugenicsExperiment3D.tsx` — fire `charge`, `fallen`, `born` exactly once when the stage crosses those thresholds (drive from the `stage` state set at ~752 or a `useRef` guard on the render-loop detection at ~746–750 — **not** once per frame). `prep` is silent. The `born` cue lands no later than 7.6 s after mount.
- `src/game/audioEngine.test.ts` — add tests with the existing fake graph (extend the fake if `playNoise` needs `createBuffer`): every `kind × beat` and every eugenics beat schedules at least one source; each beat requests a score duck with in-range arguments; muted engine schedules nothing and never throws; no `AudioContext` never throws.
- Optional wiring guard: extend `src/game/domusCeremonyWiring.test.ts` (source reads) with the cue names in `DomusCeremony3D.tsx`, and add one equivalent source assertion for `EugenicsExperiment3D.tsx` if no eugenics wiring test exists.

**Acceptance criteria.**
1. `./node_modules/.bin/tsx --test src/game/audioEngine.test.ts src/game/domusCeremonyWiring.test.ts src/game/voiceEngine.test.ts src/game/musicEngine.test.ts` → all pass; the audio test count grows from 4.
2. Static proof: the two overlay files each reference the new cue(s) and each beat appears once in source; timer constants stay `AT = { one: 0, two: 2.4, three: 4.8 }` and `DONE_AT = 6.6`.
3. `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/domus-ceremonies.mjs` and `node tests/e2e/eugenics-cinematic.mjs` stay green with no new console errors; in headless (`voiceCount 0`, no usable AudioContext) the cues are silent no-ops and no test waits on sound.
4. With the app open in a normal browser: each Domus rite has a cue at open, 2.4 s, 4.8 s and close-enable; a eugenics run has cues at 2.4 s / 5.0 s / 7.6 s and the music audibly drops for the rite then returns; mute (button or M) silences everything mid-rite; close before `done` leaves no stray cue or ducked score.
5. No new asset files, no network, no change to existing cue recipes or their gain values.

**Implementation sketch (order of work).**

1. Write the Domus cue recipes and the eugenics beat recipes in `audio.ts`; call `duckMusic` from inside each recipe so a cue and its duck can never drift apart.
2. Hook `DomusCeremony3D.tsx`: fire the opening cue from a mount effect guarded by a `played` ref, and the other three from the existing `setTimeout` chain at `AT.two * 1000`, `AT.three * 1000`, `DONE_AT * 1000`; the cleanup already clears those timers.
3. Hook `EugenicsExperiment3D.tsx`: add a `useEffect` on the `stage` state (`charge` | `fallen` | `born`), or a `lastStagedRef` checked where `nextStage !== stage` is detected at ~746 — never inside the draw body unguarded.
4. Extend `audioEngine.test.ts` with a table-driven test over beats: source-count > 0, the `duckMusic` spy got `(level ∈ 0.05..1, hold ∈ 40..6000)`, and a muted run records nothing.
5. Add source-wiring asserts (cue function names appear in each overlay), run unit tests, then the two focused E2Es, then manual listen.

**Risks / gotchas.**

- The eugenics stage is computed in the rAF loop, and React state lands a frame later — cue on the state/`useRef` transition, not on every recompute, or `charge` will retrigger dozens of times per second.
- React 19 StrictMode replays mount effects in dev: the Domus `one` cue can double-fire unless the opening effect is ref-guarded; the fake-WebAudio test should not assume exactly one call for `one` if it mounts under StrictMode.
- `playNoise` needs `AudioContext.createBuffer`; the existing fake graph in `audioEngine.test.ts` may not implement it — extend the fake rather than avoiding noise, since hiss/crack cues need it.
- `DONE_AT` is 6.6 s and `duckMusic`'s max hold is 6.0 s — do not "fix" the clamp; re-arm per beat as specified.
- Do not let the `done` cue run after `onClose` unmounts the component; the timer cleanup covers this if the cue is fired inside the same timer callback.

**Out of scope (runner-ups, in order).**
- **W2-AUDIO-09 — Narrator for the Domus rites (TTS).** On each phase, `voiceEngine.speak(phaseCopy.line, { speaker: 'narrator', priority: 'high', dedupeKey: \`domus:${kind}:${phase}\` })`; stop the queue on close; keep the 600-char cap. Headless must remain a no-op.
- **W2-AUDIO-10 — Domus pets & failure feedback.** Pet serve/dose cue only when `res.ok`; Civic Instruments "denied" tone on `ok: false`; War Table `playClick` on `onOpenTechTree`.
- **W2-AUDIO-11 — A ritual mood / cross-fade.** Only if a duck proves too thin after listening.

## Confidence

- **High** for the absences: grep over both overlay files and the instruments panel returns zero audio/voice references, and the App call sites were read in full (triggers 2683–2708, 2796–2812, 2826–2841, 2982–2994, 3529, 3595; instruments 3915–3965; war table 4002–4120). A missing import cannot be a false negative.
- **High** for "War Table score = Bellum": `setMood(theater)` at `App.tsx:564–566` with `MUSIC_MOODS.wartable` present and the nav item rendered at Magistrate+ (`visibleTheaters = allowedTheaters`, `progressionGuide.ts:183–198`); note the stale comment at `progressionGuide.ts:185–187` that still says App hides War Table — code wins.
- **High** for "audioEngine tests pass": actually executed, 4/4.
- **Medium** for the severity of A-03/A-05/A-06: these are product judgement calls; the facts are certain.
- **Unverified (not run, not heard):** no browser session, no live Web Audio listening, no E2E run in this review — the claim "silent film" is a source-level audit plus the code's own comments ("Visual only …") and the doc's "documented from the source and not claimed as test-proven"; actual loudness of Bellum, Vigil of Ash and Concilium in this build, and whether the score masking makes any cue inaudible, were not measured here. TTS was not exercised (`voiceCount` is 0 in headless). The eugenics phase computation lives in the render loop and was read, not observed; the implementer must confirm cue timing when `nextStage` changes inside the rAF loop. Wave-12 `DomusCeremony3D.tsx` is untracked and was read from the working tree.

Read-only footer: Only file written is this report. No app, tests or git changes were made by the Audio Engineer review; the dirty working tree predates it.
