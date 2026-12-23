# Wave 87 — Audio Engineer Review

## Verdict

**Conditional pass — the city is scored and the arena is the best-heard room in the game, but its two climaxes are sonically empty: the 26 s Aether Eclipse overture plays five visual beats with no sound of its own, and the FATALITY / HUMILIATION contact lands on a crowd cheer with no blow.**

- **Heard today (source-level):** nine mood-adaptive procedural scores (`musicEngine.ts:40–115`; world3d "Vigil of Ash", 62 bpm Phrygian, ambience 0.34), six world-cue kinds (`audio.ts:5`, `playWorldCue` 246–320) plus six zone identities, 37 arena cue recipes with a master compressor and an intensity-driven crowd bed (`arenaAudio.ts:94–132`, 1055–1084, 1307–1433), 8 Web-Speech castings with priority, de-dupe and mute (`voiceEngine.ts:87–185`, 869–935, 1361), and per-beat score ducking for the Domus, eugenics and Deed theatres (`audio.ts:17–31`, 327–415).
- **Not heard today:** the finisher blow (A-01), the overture stinger (A-02), a voiced praeco (A-03), district-specific ambience (A-04), stereo (A-05), a shared SFX limiter (A-06), a mood crossfade (A-07), a master volume below "mute" (A-08).
- **The single sound improvement that matters most:** fire a contact stack on the finisher's existing `strikeDelay` (`arenaFinisher.ts:82–84`) — the arena's most re-watched frame finally gets a body. Pure helper + one cue call; no timing changes. This is the Wave-2 task below.
- **No P0.** No file in the audio path is dead, distorted in source or unreachable by design; the remaining gaps are timing/composition gaps at the two headline moments.

## Evidence inspected

- **Docs:** `CLAUDE.md`; `docs/gamedev-team/README.md:54` (Wave 87 row); `docs/gamedev-team/LEARNINGS.md` last ~80 lines; [`docs/civic-art-direction.md`](../../civic-art-direction.md) §VI audio 617–648, verification 690, cue table 714–720; [`docs/arena-realtime-theatre-and-fatality.md`](../../arena-realtime-theatre-and-fatality.md) (59 lines); `docs/skeletal-cast-animation.md` (53); [`docs/aether-eclipse-overture.md`](../../aether-eclipse-overture.md):44 ("No new audio was added — the title's existing sound cues remain."); [`docs/gamedev-team/wave-2/audio-tts.md`](../wave-2/audio-tts.md):119; [`docs/gamedev-team/wave-19/09-audio-engineer.md`](../wave-19/09-audio-engineer.md) (154 lines).
- **Engines read whole:** [`src/game/audio.ts`](../../../src/game/audio.ts) (508 lines), `src/game/musicEngine.ts` (480), `src/game/arenaAudio.ts` (1,805), `src/game/voiceEngine.ts` (1,368), `src/game/worldAudio.ts` (59), `src/game/worldAudio.test.ts`; `src/game/aetherOverture.ts` (86), `src/game/arenaFinisher.ts` (110).
- **Call sites read:** `src/components/CombatArena3D.tsx` — fatality effect 3552–4030 (gasp 3748, `beat(strikeDelay, …)` 3880–3958, laugh 3917, cheer 3955, post-strike beats 3972–4000), barker feed 1532 and Barker's Box 6326–6355, live audio 1670–1711, 1750–1751, 3037, 3433, 3516; `src/components/ImperiumWorld3DView.tsx` 7124–7135, 7262, 7287, 7926–7949, 8382–8383, 8901–8916; `src/App.tsx` 646–670, 667, 2128–2138, 2842, 4205; `src/components/VettingSpeechOverlay.tsx` 193–206; `src/components/TitleScreen.tsx:149`; `src/components/AetherEclipseOverture.tsx` (491 lines; imports 1–8, no audio import).
- **Counts measured with grep/wc (not audio):** 37 `ARENA_SFX_CUES` entries in `arenaAudio.ts:94–132`; `voiceEngine.speak` = 5 sites (App 2, VettingSpeechOverlay 2, ImperiumWorld3DView 1); `voiceSpeakerForBarkerSpeaker` outside `voiceEngine.ts` only at `voiceEngine.test.ts:182–185`; `createDynamicsCompressor` in `audio.ts` = 0; audio tokens in `AetherEclipseOverture.tsx` = 0; audio words in `tests/e2e/*.mjs` = one incidental (`aether-sanctuary.mjs:107`) — **no E2E asserts sound**.
- **Context creation:** `new AudioContext` only in `audio.ts:131`; `musicEngine.ts:197` creates its **own** context via `window.AudioContext`; `arenaAudio` borrows `audioEngine.getAudioContext()` (1495, 1558, 1663); `voiceEngine` uses `window.speechSynthesis` (558). So the score is muted through `setMuted` rather than through the shared context.
- **Tests (read only, never run):** 65 cases — audioEngine 9, arenaAudio 26, musicEngine 8, voiceEngine 20, worldAudio 2. `arenaAudio.test.ts` uses a mock `AudioContext` (oscillator/buffer sources, gain ramps; helpers around 700–830).
- **Commands actually run are read-only:** `wc -l`, `grep -c`, `sed -n`, `git log --oneline -20` (newest `ba28d8e feat: add asylum systems, madchen operations, and expand combat arena features`; no audio file touched in it). Wave-19's P1 (silent Deed cinema) and runner-up (Mädchen yard) both landed in Wave 21 — re-verified in source.

### Audio surface map (module → lines → role)

- `audio.ts` — `WorldCueKind` 5, `DomusCueKind` 6, `EugenicsBeat` 7, `DeedCueBeat` 8; mute state + listeners 45–79; `duckMusic` 100–112 (level .05–1, hold 40–6000 ms, release 40–4000); `getContext` 122–147 (lazy `new AudioContext`, resume on suspend, null when muted); `playTone` 149–174, `playFilteredTone` 177–206, `playNoise` 209–238; `playWorldCue` 246–320 (min gap footstep .32 s, ground_click .06 s, rest .28 s; zone recipes 291–319); Domus 327–352, eugenics 359–379, Deed 386–415; classic SFX 417–508.
- `musicEngine.ts` — nine `MUSIC_MOODS` 40–115; world3d "Vigil of Ash" 90–98 (root 37, PHRYGIAN, 62 bpm, layers .58/.55/.12/.42/.35, pattern [1,0,1,1,0,1,1,0], ambience .34); combat "Cruor" 92 bpm .28; chord progressions 123–136; `start` 190–230 (own context, master .55, padBus 1.0, feedback delay .32/.28/.4); scheduler 330–347 (90 ms tick, .35 s lookahead); `setMuted` 246–251; `duck` 260–277; `releaseDuck` 284–295; `setMood` 320–327; `scheduleStep` 348–399; `crowdSwell` 402–431; `ironClank` 434–438; `tone` 440–454; `drum` 456–471; `onMusicDuck` hookup 478–480.
- `arenaAudio.ts` — 37 `ARENA_SFX_CUES` 94–132 in 9 families; `ARENA_AUDIO_LIMITS` 135–152; `ARENA_SFX_RECIPES` 188–611; priority list 618–633; per-cue min gap 635–650; `CUE_MUSIC_DUCK` 657–666; `cueForArenaVisualEvent` 765; horn/crowd/intervention/bet mapping 851–955; `getArenaAudioDiagnostics` 1636; facade 1658–1803 (`unlock`, `startArenaAmbience`, `setArenaAmbience`, `playArenaCue`, `playArenaVisualEvent`, `playArenaHorn`, `playArenaCrowd`, `playArenaIntervention`, `playArenaBet`, `stopArenaAudio`).
- `arenaAudio.ts` runtime — `ensureMaster` 1055–1084; voice accounting 1123–1153; `scheduleToneLayer` 1155, `scheduleNoiseLayer` 1214; ambience 1307–1433; `playCueInternal` ~1550; mute listener 1601–1618; volume scale 0–1 × cue gain × layer .75.
- `voiceEngine.ts` — speakers union 31–40 (examinator, markus, medicus, imperator, praeco, libitinarius, veteran, narrator), priorities 1/5/8/10, `VOICE_CASTINGS` 87–185, `VOICE_LIMITS` 187, defaults 202–203; normalizers 214–241; `pickVoice` 274; `sanitizeVoiceText` 322; `splitVoiceText` 353; `estimateSpeechMs` 397; `VoiceDirector` 678; diagnostics 771; `setServerAdapter` 812; `unlock` 841; `speak` 869–935; `stop` 936; singleton 1315; `getVoiceDiagnostics` 1318; `getInstalledVoices` 1349; mute sync 738–740 and 1361.
- `worldAudio.ts` — `nextZoneCue` 35–37 (zone boundary → one-shot zone cue, nothing sustained); `aetherOverture.ts` — five beat durations 21/30/39/48/58 = 4500, 5000, 5000, 5500, 6000 ms (26 s total), `clampAetherBeat`, no audio; `arenaFinisher.ts` — `FATALITY_ATTACK_DURATION` 25, `FATALITY_ATTACK_START` 26, `finisherImpactDelay` 82–84 (0.05 + 1.2 × impact), six `FatalityStyleId` styles.

### What is heard, surface by surface

| Surface | Heard today | Code |
| :--- | :--- | :--- |
| Title + Exordium | 44 bpm title mood; 9 moods scored | `musicEngine.ts:40–115` |
| Aether Eclipse overture (26 s) | **nothing of its own** — title loop continues | `AetherEclipseOverture.tsx:1–8`; A-02 |
| World3d walk / zone change | Vigil of Ash score; boundary one-shot zone cue; footsteps | `musicEngine.ts:90–98`; `audio.ts:246–320` |
| Arena bout | 37 cues, intensity crowd ambience, compressor/duck | `arenaAudio.ts:94–132`, 1055–1084, 1307–1433 |
| Fatality / Humiliation | gasp, laugh, cheer — no contact blow | `CombatArena3D.tsx:3748, 3917, 3955`; A-01 |
| Domus rites | per-beat `playDomusCue` (4 roots) + re-armed duck | `audio.ts:17–23, 327–352` |
| Eugenics rite | `playEugenicsBeat` (charge / fallen / born) + duck | `audio.ts:24, 359–379` |
| Deed / Censor's Ledger | `playDeedCue` + early `releaseDuck` | `audio.ts:31, 386–415` |
| Vetting Trial speech | Examinator / council voices via Web Speech | `VettingSpeechOverlay.tsx:193–206` |
| Dossier ♪ Speak | speaker line via `voiceEngine.speak` | `ImperiumWorld3DView.tsx:8901–8916` |
| Barker's Box | **text only**; praeco / imperator castings unused | `CombatArena3D.tsx:1532, 6326–6355`; A-03 |
| Battle call / seal / verdict | `playBattleCall` 445, `playVettingVerdict` 454, `playWhisper` 470, `playSealStamp` 482 | `audio.ts` |

### Measured constants

- **Arena limits** — 40 active voices, 10 concurrent + 4 priority headroom, default min gap 70 ms, ambience gain .05–.3, master .85, layer scale .75, 2 s noise buffers (`arenaAudio.ts:135–152`).
- **Arena master chain** — compressor threshold −18 dB, knee 18, ratio 6, attack 4 ms, release 200 ms; master .85, muted .0001 (`arenaAudio.ts:1055–1084`).
- **Music** — master .55, padBus 1.0, delay .32 s / feedback .28 / wet .4 (`musicEngine.ts:199–222`); duck hold clamp 40–6000 ms (`audio.ts:100–112`); `ARENA_SFX_CUES` 37 in 9 families.
- **Voice** — eight castings (volume .84–1.0, rate .76–1.16, pitch .42–1.14 — e.g. examinator .88/.70/.92, praeco 1.16/1.14), priority 1/5/8/10, `en-GB` default (`voiceEngine.ts:87–203`).
- **Tests** — 65 cases in 5 suites (9 / 26 / 8 / 20 / 2); `arenaAudio.test.ts` asserts oscillator and buffer-source counts and gain ramps against a mock context.

### Numeric sanity checks

- 62 bpm eighth = 60 / 62 / 2 = 0.484 s; an 8-eighth bar = 3.87 s, so world3d's `crowdSwell` once per bar (step 0) is a 3.5 s swell every 3.87 s; combat 92 bpm → eighth 0.326 s, bar 2.61 s.
- Title 44 bpm → eighth 0.68 s; the Aether overture's 26,000 ms spans ~13.7 title bars, so only a new cue would break the loop (A-02). No skip/dismiss handler exists in the component (grep `skip|bypass|dismiss` = 0).
- Overture beats: 4.5 + 5 + 5 + 5.5 + 6 = 26.0 s; the first headline change lands at 4.5 s.
- Contact: 0.05 + 1.2 × impact = 0.626 s (vanguard, .48) … 0.722 s (imperial, .56); the 1700 ms slow-mo window (3886) starts at contact, so a cue on the same `beat` clock lands inside it.
- Deed duck: per-beat 2.6 s re-arm × 3 plus 2.5 s closing stays under the 6 s clamp on any single re-arm — matches the comment at `audio.ts:13–16` and the constants.
- `lastCueStartedAt` is a `Map<ArenaSfxCue, number>` (`arenaAudio.ts:956`, read 1571, write 1577) → the 70 ms min gap is per cue, so a 2–3-cue contact stack is not blocked by it.

### Doc cross-checks

- `docs/civic-art-direction.md:145` — "Audio: `audioEngine.playWhisper()` (two low filtered tones) on the whisper confirm" is true, but via a dynamic cast at `WorldRitesPanel.tsx:252–255, 523` (`(audioEngine as unknown as { playWhisper?: () => void })`), so a plain grep for a direct call looks empty. If that cast is ever removed the cue silently disappears.
- `docs/civic-art-direction.md:161` claims arenaAudio tests 22 → 26 and audioEngine.test.ts 4 — arena is 26 (counted) but audioEngine is now 9, so the line has aged.
- `docs/civic-art-direction.md:690` (audio coverage caveat) is stale — see A-09.
- `docs/aether-eclipse-overture.md:44` "No new audio was added" matches source (A-02); `docs/arena-realtime-theatre-and-fatality.md` never mentions audio at all (59 lines), so the fatality contract is documented without a sound column.

## Findings

| ID | Sev | Evidence `file:line` or exact copy | Impact / repro | Recommended fix |
| :--- | :---: | :--- | :--- | :--- |
| A-01 | P1 | `CombatArena3D.tsx:3880–3958` — the `strike` beat calls only `arenaAudio.playArenaCrowd('cheer')` at 3955 (+ gasp 3748, laugh 3917); grep `arenaAudio` across the fatality effect 3552–4030 returns exactly those three calls. Contact is `finisherImpactDelay()` = 0.05 + 1.2 × impact = **0.626–0.722 s** (`arenaFinisher.ts:82–84`). | After the thumbs-down the 0.6–0.7 s wind-up is carried by the gasp alone; at contact the screen does slash arc + hit burst + clash sparks + blood mist + camera shake 2.6 (3919–3945) and a shockwave at +0.46 (3972–4000) while the mix offers one crowd cheer; the 1.7 s slow-mo (`fatalitySlowUntilRef`, 3886) is visibly bigger than it sounds. E2E `arena-fatality.mjs` / `arena-humiliation.mjs` reach the cut but assert no sound. | Inside `beat(strikeDelay, …)`, pick a contact stack by style element: fire the matching `arenaAudio.playArenaCue(...)` (`impact_flesh` for flesh, `blade_clash` for steel, `combo_boom` for element) plus an element accent, keep the existing `playArenaCrowd('cheer')` / `('laugh')`. Add pure `finisherContactCues(style, kind)` next to `finisherImpactDelay` for the test. |
| A-02 | P1 | `AetherEclipseOverture.tsx:1–8` imports only React, the portal, the two `aetherOverture` helpers and fullscreen — no audio import; beat durations 4500/5000/5000/5500/6000 ms (`aetherOverture.ts:21,30,39,48,58` = 26,000 ms); `docs/aether-eclipse-overture.md:44` "No new audio was added". `App.tsx:667` sets only the `title` mood (Exordium, ~44 bpm). | The title's five-beat full-screen cold open (plates + headline change at ~4.5–6 s) has no stinger, swell or bass drop; the same title loop plays for 26 s. This is the first thing a new player sees. | Add a small cue tied to `clampAetherBeat` (per-beat 60–90 ms sub swell + high bell, or a five-note motif), fired from the existing beat clock via `audioEngine` so the header mute still kills it. No assets/network. |
| A-03 | P1 | `voiceEngine.ts:241` `voiceSpeakerForBarkerSpeaker` exists but its only caller is `voiceEngine.test.ts:182–185`; `CombatArena3D.tsx:75` imports `barkerLines`, 1532 builds `barkerFeed`, 6326–6355 renders Barker's Box — no `voiceEngine` import anywhere in the file; total `voiceEngine.speak` sites = 5 (App 2842, 4205; VettingSpeechOverlay 194, 200; ImperiumWorld3DView 8904). | The Barker's Box (praeco + imperator, plus `crowd` which should stay silent) is the arena's narrative voice and is text-only; the praeco casting (rate 1.16 / pitch 1.14) and imperator casting exist and never speak. 8 profiles are cast but only 5 call sites exist. | Add one effect in `CombatArena3D` keyed on the newest barker beat id: `const sp = voiceSpeakerForBarkerSpeaker(beat.speaker); if (sp) voiceEngine.speak(beat.text, { speaker: sp, priority: 'normal', dedupeKey: 'barker:' + beat.id })`. One line per new beat; skip crowd. |
| A-04 | P2 | `musicEngine.ts:393–397` — one `cfg.ambience` (0.34 for world3d, 97) drives `crowdSwell` once per bar (step 0) and `ironClank` at steps 5/2 with the same probabilities everywhere; `audio.ts:291–319` zone identity is a one-shot 1.1–1.3 s cue fired only on boundary crossing (`worldAudio.ts:35–37`). | The forum, civic quarter, asylum isle, amphitheatrum, palace and gate share exactly the same bed; a zone change is one short chord then identical air. "Asylum" has no choir/low bed, "gate" no iron. | Add a zone-keyed ambience layer: a `worldAmbience.setZone(zone)` 2–4 s crossfade reusing the `crowdSwell`/`ironClank` primitives with different filters/levels. No new audio files. |
| A-05 | P2 | `audio.ts:257` literal `void opts.pan;` in `playWorldCue`; callers pass it at `ImperiumWorld3DView.tsx:7262` and `7287` (`playWorldCue('ground_click', { pan: pointer.x })`); no `createStereoPanner` in `audio.ts` (grep = 0). | Every world cue is dual-mono dead-centre; the pointer's x coordinate is computed, passed, then discarded. Left-edge and right-edge clicks sound identical. | Thread a clamped `pan` through `playTone`/`playNoise` via one `StereoPannerNode` inserted before `ctx.destination` (default 0); assert `panner.pan.setValueAtTime(x)` in the existing mock test; clamp to ±1. |
| A-06 | P2 | `audio.ts:171, 203, 235` — every SFX gain connects straight to `ctx.destination`; no master gain and no compressor (`createDynamicsCompressor` count = 0). Contrast arena master 0.85 + compressor (−18 dB, knee 18, ratio 6, 4 ms attack, 200 ms release) at `arenaAudio.ts:1058–1084`. | Stacked one-shots (seal stamp + battle call + zone cue + footstep + TTS) sum at the device with no shared headroom; peaks can clip, and the city UI has no house stage. | One lazily created `masterGain` (e.g. 0.8) → `DynamicsCompressor` → destination in `getContext`; all `playTone`/`playNoise` connect to it (mirror the arena topology); test with the existing mock. |
| A-07 | P2 | `musicEngine.ts:320–327` `setMood` only resets step/bar/seed — no gain ramp or crossfade; the scheduler (330–347) keeps the same `nextStepTime` and master. `App.tsx:667` calls it on every screen change. | Switching screens (title → world3d, world3d → arena, council) hard-swaps tempo, root and layer set at the next 8th note; a 62 bpm Phrygian pad can cut mid-chord to a 92 bpm combat mood. Repro: start a run from the title and listen at the boundary. | Fade master to 0 over ~250 ms at a bar boundary, switch, fade back over ~400 ms (reuse the duck ramp), or crossfade two buses. Add a unit test spying on `gain.linearRampToValueAtTime` around `setMood`. |
| A-08 | P2 | Only a boolean mute exists: `audioEngine.toggleMute()` at `App.tsx:2160` and `2789`; `volume` does not occur in `audio.ts` or `musicEngine.ts` (grep 0). Voice castings carry fixed volumes up to 1.0 (`voiceEngine.ts:87–185`). | A player cannot balance score, SFX and TTS except on/off; with master .55 the score is always at full relative level and TTS speaks at full scale — a volume slider is the missing control for long sessions. | Add a persisted master volume (0–1) applied to `audio.ts` destination gain, `musicEngine` master target and voice volume scaling; expose next to the mute button. |
| A-09 | P2 | `docs/civic-art-direction.md:690` still says "no unit test asserts their synthesis (the music/audio tests were not changed in this pass)"; actual: 65 cases across audioEngine 9, arenaAudio 26 (mock AudioContext: oscillator/buffer/gain asserts), musicEngine 8, voiceEngine 20, worldAudio 2 (counted, not run). | Readers of the guide believe the audio has no test cover and skip it; a Wave-2 reviewer will not trust the existing suites. | Rewrite the sentence to list the five suites and counts; keep "not asserted: audible loudness / real Web Audio output". |
| KEEP-01 | — | `arenaAudio.ts:94–132` 37 cues in 9 families; `ARENA_AUDIO_LIMITS` 135–152 (40 voices, 10 concurrent + 4 priority, min gap, master .85, layer .75); recipe matrix 188–611; `cueForArenaVisualEvent` 765 maps combat visual events; ambience 1307–1433; priorities/duck 618–666. | The strongest sound system in the game — keep intact; it is why the arena is the best-heard room. | None. |
| KEEP-02 | — | `musicEngine.ts:40–115` nine moods; world3d "Vigil of Ash" 62 bpm Phrygian with a ♭2 chord cycle 123–136; `crowdSwell` 402–431, `ironClank` 434–438; duck 260–318 with `releaseDuck` 284–295; `audioEngine.onMusicDuck` 478–480. | The score is mood-adaptive, layered and asset-free, and ducks per rite; master .55, pad bus 1.0 after the Wave-19 gain fix. | None. |
| KEEP-03 | — | `voiceEngine.ts` 8 castings 87–185, priority 55, de-dupe, segmentation 353, watchdog, headless no-op, audioEngine mute 738–740/1361; `VettingSpeechOverlay.tsx:193–206`; dossier ♪ Speak `ImperiumWorld3DView.tsx:8901–8916`. | TTS is additive, mute-consistent and needs no keys or network; the Examinator reading the Trial is the best voiced moment. | None (see A-03). |
| KEEP-04 | — | `audio.ts:31` DEED_CUE_DUCK, 386–415 `playDeedCue`; Domus `playDomusCue` 327–352; eugenics 359–379; `musicEngine.releaseDuck` 284–295; world zone cues 275–320, `madchen_yard` 282–290. | Wave-19's P1 and runner-up are closed: all three rite theatres and the Mädchen yard have cue + duck + early release; no regression seen. | None. |

- **Severity key:** P0 = no sound at all; P1 = a headline moment is silent or mis-wired; P2 = clarity / polish. No P0 exists. KEEP rows are strengths to preserve, not tasks.
- **A-01 repro, one line:** win a spectacle bout → verdict card → choose Slay → count: a gasp at t=0, nothing during the wind-up, and at ~0.7 s (contact: slash arc, hit burst, shake 2.6) only `crowd_cheer`; no `playArenaCue` call exists in the effect body (grep `arenaAudio` in 3552–4030 → 3748, 3917, 3955 only).

## Wave-2 task

### W2-AUDIO-15 — Give the finisher its contact sound

**Goal.** At the exact contact frame of the FATALITY / HUMILIATION cinematic the player hears the blow being shown: a heavy impact plus a weapon/element layer synchronized to the existing `strikeDelay`, keeping the crowd cheer and leaving the score/duck logic untouched (the arena master already covers it).

**Files.**
- `src/game/arenaFinisher.ts` — add a pure `finisherContactCues(style, kind): ArenaSfxCue[]` (no Web Audio import) over the six styles: `imperial` → `knockout_drum`, `blade_clash`, `cast_chime`; `vanguard` → `trident_thrust`, `impact_flesh`; `maedchen` → `poleaxe_cleave`, `impact_flesh`, `cast_chime`; `carnifex` → `poleaxe_cleave`, `impact_flesh`, `brazier_swell`; `gladiator` → `swing_heavy`, `impact_flesh`, `blade_clash`; `beast` → `beast_bite`, `impact_flesh`. For `kind === 'humiliation'` return a soft stack (`cast_chime`, `crowd_laugh`, no `impact_flesh`) so the joke does not sound like a kill. Optionally include a pre-swing read at `Math.max(0, strikeDelay − 0.12)`.
- `src/game/arenaFinisher.test.ts` — contract test: every `FatalityStyleId` returns ≥2 ids, all present in `ARENA_SFX_CUES`; the humiliation stack contains `crowd_laugh` and no `impact_flesh`; kill stack ≠ mockery stack.
- `src/components/CombatArena3D.tsx` — inside the existing `beat(strikeDelay, …)` block (start, before the VFX), call the helper's ids through `arenaAudio.playArenaCue(...)` in the same try/catch style already used there; leave `playArenaCrowd('cheer')` at 3955 and `('laugh')` at 3917 untouched. Do not change `strikeDelay`, `FATALITY_ATTACK_*`, camera, VFX or slow-mo.
- `src/game/arenaAudio.test.ts` — optional: a 2-cue stack still fits the `maxConcurrentCues` 10 budget.
- `docs/arena-breeding-gambling.md` (one audio line) and the audio cue table in `docs/civic-art-direction.md` if it lists fatality cues.

```ts
// src/game/arenaFinisher.test.ts — new assertions
const ids = new Set(ARENA_SFX_CUES.map((c) => c.id));
for (const style of ['imperial', 'vanguard', 'maedchen', 'carnifex', 'gladiator', 'beast'] as const) {
  const kill = finisherContactCues(style, 'fatality');
  assert.ok(kill.length >= 2);
  for (const id of kill) assert.ok(ids.has(id), `${style} unknown cue ${id}`);
  assert.ok(kill.includes('impact_flesh') || kill.includes('blade_clash'));
  const joke = finisherContactCues(style, 'humiliation');
  assert.ok(joke.includes('crowd_laugh'));
  assert.ok(!joke.includes('impact_flesh'));
  assert.notDeepEqual(kill, joke);
}
```

**Acceptance.**
1. Run: `./node_modules/.bin/tsx --test src/game/arenaFinisher.test.ts src/game/arenaAudio.test.ts src/game/audioEngine.test.ts` → all pass; the new contract tests above; the helper never throws without `window`.
2. Source-contract assertion in `arenaFinisher.test.ts`: `CombatArena3D.tsx` matches `/beat\(strikeDelay,[\s\S]{0,2500}?playArenaCue\(/` and still contains `playArenaCrowd('cheer')`.
3. `npm run lint` → exit 0.
4. `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/arena-fatality.mjs` and `node tests/e2e/arena-humiliation.mjs` stay green at the same timings (no new timers; cues are fire-and-forget).
5. Mute safety: the call is a no-op under `audioEngine` mute via the existing `playArenaCue` guard (no AudioContext created) — covered by the existing `audioEngine.test.ts` pattern.
6. Manual listen at 60 %: contact cue ≥ crowd cheer, not louder than `combo_boom`, no clipping.

**Out of scope.** Moving the strike frame, changing slow-mo (1700 ms), camera or VFX; the Aether overture (A-02); barker TTS (A-03); district ambience (A-04); pan (A-05); the master limiter (A-06); mood crossfade (A-07); a volume slider (A-08); any new audio file or network; adding a `MusicMood`; editing the arena cue recipe table (reuse existing ids).

**Runner-up.** **W2-AUDIO-16 — district ambience bed** (`musicEngine.ts` + `worldAudio.ts` + `audio.ts` + tests): `worldAmbience.setZone(zone)` with a 2–4 s crossfade per zone using the existing `crowdSwell`/`ironClank` primitives (asylum = low formant choir bed, gate = iron clank, palace = solo bell). Higher cost, wider "most alive" payoff than one cue. Also: **W2-AUDIO-17 — overture stingers** (A-02), touching a title-screen file other seats may claim.

**Why this and not the runner-up.** A-01 is one effect block plus a pure helper and reuses 37 shipped cue ids; the district bed needs six recipes and a new zone-state surface. The contact stack is also the only *silent* headline moment the player has already been trained to expect — the 0.7 s wind-up makes the missing blow that much louder.

### What would change this verdict (manual listen)

- A-01 would drop if a listen showed the existing cheer plus hit VFX already read as a blow; the source has no low-frequency contact sound in the effect body.
- A-02 would drop if the 26 s overture were skippable in practice; it is mounted by `TitleScreen.tsx:149` and the component has no skip handler.
- A-03 becomes a runner-up if the barker's lines are long or templated enough that speaking them stalls the box; dedupe by beat id limits the risk.
- A-04 is a "feel" call: if zone one-shots plus footsteps mask the single bed at normal play, it can wait a wave.

### Cost, risk and rollback

- **Cost:** roughly 40 lines in `arenaFinisher.ts` (helper + six style branches), ~15 lines of new tests, and one call block in `CombatArena3D.tsx`.
- **Risk:** the new contact cue could mask the crowd cheer; keep the cheer 80–120 ms later, or accept the overlap after listening. `minGap` does not block different cue ids.
- **Rollback:** one pure helper plus one call site — no save schema, no state, no new assets/deps/API; revert is one commit.
- **Testability:** the helper is pure (`node:test`, no browser); the source contract uses a `readFileSync` regex, like existing source tests.
- **Reviewer question:** does the contact stack read as one blow rather than a double hit? If not, drop to the one heaviest cue.

## Confidence

- **High for A-01:** the whole fatality effect (3552–4030) was read; grep of arenaAudio inside it returns exactly three calls (3748, 3917, 3955), none at contact; contact time is a pure formula; the VFX lines show what lands at that frame. No test asserts a cue there.
- **High for A-02:** zero audio tokens in `AetherEclipseOverture.tsx`; docs line 44 says so; beat durations are constants; `App.tsx:667` sets `title` only. Severity is judgement (optional cold open); absence is certain.
- **High for A-03:** `voiceSpeakerForBarkerSpeaker` has no production caller; `CombatArena3D` has no `voiceEngine` import; 5 call sites counted. **Medium** on impact — whether TTS helps or clutters the Barker feed is taste; the dedupe/skip-crowd plan makes it safe.
- **High** for A-04/A-05/A-06 mechanics (one global `ambience`, literal `void opts.pan`, no compressor in `audio.ts`); **medium** for their audible size — no loudness was measured. **High** for A-07's code path (`setMood` has no gain ramp); **medium** for how jarring it sounds. **Medium** for A-08: no volume symbol was found in the two music engines and only boolean mute call sites in the UI.
- **Medium** for the KEEP rows: source-level readings of working, unit-tested (counted, not run) systems.
- **Unverified:** no `npm test`, no `npm run lint`, no build, no E2E, no headless Chrome, no live Web Audio listening, no loudness/masking measurement. TTS was not exercised and its "headless silent" claim rests on the docs. The praeco-silent claim is source-level. Score level/threshold judgements come from gain constants. Other seat reports in `docs/gamedev-team/wave-87/` were not read. A quota interruption stopped work before any write; this is the only write.
- Only file written is this report. No app/tests/git changes.
