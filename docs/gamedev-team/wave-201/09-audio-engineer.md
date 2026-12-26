# Wave 201 — Audio Engineer Review

## Verdict

**Conditional pass (grade B).** The city *is* heard.

A nine-mood procedural Web Audio score — including `Vigil of Ash` for the walkable world and `Cruor` for combat — is wired and playing.
The arena crowd is a live, procedural mob with cheer / gasp / boo / murmur / laugh verbs plus a 49-cue SFX catalog.
And the world-interaction bus (footsteps, district zone breaths, landmark chimes, the Examinator sting, Jungen darkness drones and the Concilium murmur) is present, pure and green under test.

The one gap is the voice.
`src/game/voiceEngine.ts` is a complete, heavily-tested text-to-speech engine — browser `speechSynthesis` plus an optional server-TTS adapter, FIFO queue with priority / interrupt / dedupe / watchdog, mute integration, and a `VOICE_CASTINGS` table that already names `examinator` — and **no component imports it**.
The Examinator-III's four trial questions, the crier, and the dossier therefore speak aloud nowhere.

So the answer to the seat question is precise: the city can be heard as score, crowd and clatter, but it cannot yet be heard *speaking*.
Pass is conditional on wiring the already-built TTS engine to the trial speech bubble, or recording a deliberate, documented decision that speech stays text-only.

## Evidence inspected

Read `src/game/audio.ts` (921 lines) — the core procedural SFX engine.
- `GothicAudioEngine` class at `src/game/audio.ts:41` (gothic brass, ink clicks, weapon strikes).
- The `playWorldCue(kind, opts)` interaction bus at `src/game/audio.ts:567-644` carries `ground_click`, `footstep`, `landmark`, `examinator` and `madchen_yard`.
- Six zone chords switch at `:615-642` — `civic_quarter`, `asylum_isle`, `amphitheatrum`, `palace`, `gate`, `forum` default.
- Per-cue rate limits at `:575` (footstep 0.32 s, ground_click 0.06 s, else 0.28 s).

Read `src/game/musicEngine.ts` (697 lines) — the adaptive procedural score.
- Nine moods in `MUSIC_MOODS`: `Exordium` (title), `Civitas` (polity), `Bellum` (wartable), `Cruor` (combat, `musicEngine.ts:73`), `Concilium`, `Arcana`, `Vigil of Ash` (world3d, `:99`), `Ferraria`, `Discipulus`.
- `world3d` carries `ambience: 0.34` (the hostile crowd / iron bed) at `:105`; combat ambience is `0.28` at `:80`.
- The score-duck bus (`DEED_CUE_DUCK`, `DOMUS_CUE_DUCK`, `EUGENICS_CUE_DUCK`) sits at `src/game/audio.ts:25-39`.

Read `src/game/worldAudio.ts` (59 lines) — pure zone routing.
- `worldZoneFor(x, z)` at `:24-32` (six zones); `nextZoneCue` at `:35-38`; `examinatorSting` hysteresis at `:45-58`.
- Note: there is **no** continuous per-zone crowd loop here — zones fire one-shot chords only.

Read `src/game/arenaAudio.ts` (procedural arena synth) and `src/game/arenaActorAudio.ts` (349 lines).
- `ARENA_ACTOR_SAMPLE_DEFS` lists 21 pre-rendered cues at `src/game/arenaActorAudio.ts:36-58`.
- Cues: hero / imperator / lion / hound × attack / hit / block / last-breath, plus `lion_roar`, `hound_snarl`, `hound_bite`, `hero_motif`, `imperator_motif`, served from `/audio/arena/`.

Read `public/audio/arena/manifest.json`.
- `count: 21`, `totalBytes: 172994`, AAC 44.1 kHz mono VBR, every entry `clippedSamples: 0`, per-file md5 / peak / RMS.
- Example: `lion-roar.m4a` peak −11.84 dBFS at `:192`.

Read the in-game doctrine `doctrine/arena-breeding-gambling.md:73` (the Codex — authoritative for the arena sound contract).
- All arena sound is procedural Web Audio with no asset files.
- A looping, filtered crowd-murmur bed is driven by the live crowd meter (`stadiumFervor(crowd)`, `0..1`); a war horn opens the show.
- Visual events map through `cueForArenaVisualEvent` into `ARENA_SFX_CUES` (37 → 49).
- The twelve newest finisher voices (`swing_riser`, `crowd_apex`, `crowd_hush`, `body_fall`, `armor_clatter`, `brass_sting`, `humiliation_razz`, `chicken_honk`, `pacifier_squeak`, `pram_creak`, `jester_bells`, `raspberry_rasp`) were added by W2-AUDIO-16.

Read `src/game/jungenAudio.ts` (279 lines) and `src/game/jungenMurmur.ts` (58 lines).
- 8 one-shots + 2 loops in `JUNGEN_CUE_RECIPES` at `jungenAudio.ts:64-90`.
- Five-tier darkness drone `JUNGEN_DRONE_TIERS` at `:135-150` (Shadowless 110 Hz → Seized 82.41 Hz + 41.2 Hz sub).
- Wave-133 Concilium murmur recipe at `jungenMurmur.ts:21-48`: `JUNGEN_MURMUR_BREATH` 420 Hz band-pass, `HELD_BREATH` 58 / 61.7 Hz, `SYLLABLES` 300 / 520 / 760 Hz, peak gain 0.045.

Read `src/game/voiceEngine.ts` — a complete TTS engine.
- `VOICE_CASTINGS` (including `examinator`), `speak()` at `:869`, queue / priority / interrupt / dedupe / watchdog, and an optional server-TTS adapter hook.
- Its test `src/game/voiceEngine.test.ts` is 750+ lines / 20 cases.

Executed commands (read-only).
- `./node_modules/.bin/tsx --test src/game/audioEngine.test.ts src/game/musicEngine.test.ts src/game/arenaAudio.test.ts src/game/arenaActorAudio.test.ts src/game/worldAudio.test.ts src/game/jungenAudio.test.ts src/game/voiceEngine.test.ts src/game/missionAudio.test.ts` → **8 files / 124 cases / 8 pass / 0 fail** (duration 2.1 s).
- `grep -rn "voiceEngine" src --include='*.ts' --include='*.tsx' | grep -v '.test.ts' | grep -v 'src/game/voiceEngine.ts'` → **empty** (no non-test file imports the TTS engine).
- `git rev-parse --short HEAD` → `cc20efb` (`fix: restore doctrine documents destroyed by rogue doc pruning and refresh parity manifest`).
- The brief cited Wave 200 HEAD `c6f037b`; the tree has advanced past Wave 200 close into Wave 201 in progress, and the worktree is dirty from peer Wave-201 streams.

## Findings

| ID | Sev | Evidence (`file:line` or measured) | Impact / repro | Recommended fix |
| :--- | :---: | :--- | :--- | :--- |
| A-01 | **P1** | `src/game/chanceryStory.test.ts:633-636` asserts "TTS is unwired: the dossier no longer casts its Speak button to any voice" and the world view no longer imports `voiceEngine`; `src/game/vettingSpeechOverlayUi.test.ts:95-100` freezes the overlay import allowlist to `data, polityEngine, types, react` ("no TTS"). Executed `grep voiceEngine` outside tests returns nothing. | The Examinator-III's four trial questions (the civic-age entry verb, FF7 speech bubble at the Gate of Initiation) and the crier are text-only — the city's loudest moment is silent. Repro: load `world3d`, walk to the Gate, trigger the trial; the bubble appears and no voice speaks. | Wire `voiceEngine.speak(line, { speaker: 'examinator' })` into `VettingSpeechOverlay.tsx` on question advance (engine + `examinator` casting already exist and are tested at `voiceEngine.test.ts`), gated by the existing mute; or record a deliberate "unvoiced city" decision in the docs. |
| A-02 | **P2** | `src/game/audio.ts:615-642` plays a *one-shot* chord on zone change (`asylum_isle` = 233.08 Hz sine + 1400 Hz noise, `:621-625`); the only continuous city crowd is the flat `ambience: 0.34` bed baked into the world3d score at `src/game/musicEngine.ts:105`. `src/game/worldAudio.ts` exposes no per-zone loop. | The amphitheatrum district and the asylum isle sound the same apart from a single chord sting; the crowd is a flat score bed, not a localised murmur. Repro: walk between zones — only the score bed plus one chord changes. | Add a modular per-zone ambience loop (reuse the `jungenMurmur.ts` recipe shape as a crowd-murmur loop keyed by `worldZoneFor`), behind the same mute/duck guard as `arenaAudio` ambience. |
| A-03 | **P2** | `public/audio/arena/manifest.json` — 21 AAC samples, 172,994 bytes total; `src/game/arenaActorAudio.ts:36-58` covers hero/imperator/lion/hound attack/hit/block/last-breath/motif, but no spoken word; the hero "voice" is a synth motif only. The doctrine catalog (`doctrine/arena-breeding-gambling.md:73`) confirms 49 SFX cues, all non-speech. | The arena's voiced cast grunts, roars and motifs but never speaks a word; a voiced hero exists only as `hero_motif.m4a`. Repro: any bout — no actor speech, by design. | Defer: drive a `voiceEngine`-backed bark for the hero / imperator, or accept the motif-only cast and note it in `docs/civic-art-direction.md`. |

**Already strong (keep).**
(1) The score — nine named moods (`Vigil of Ash`, `Cruor`) wired through `src/App.tsx:700` (`musicEngine.start()`) and `:718` (`setMood(theater)`), plus a score-duck bus so cues punch through the mix.
(2) The arena crowd — `arenaAudio.playArenaCrowd('cheer'|'gasp'|'boo'|'murmur'|'laugh')` and `startArenaAmbience(crowdIntensity)`, wired at `src/components/CombatArena3D.tsx:2054` and `src/components/RaceTrack3D.tsx:236`.
(3) The world SFX bus — footstep / zone / landmark / examinator cues wired in `src/components/ImperiumWorld3DView.tsx` (footstep and zone cue call sites around `:9354`, `:9361`, `:9377`, `:9900`, `:9901`).
(4) The Jungen audio contract — five-tier darkness drone and the Concilium murmur, pure and tested.
(5) Test health — 124 audio cases green in one executed run.

## Wave-2 task

### W2-AUDIO-201-01 — Let Examinator-III speak: wire the tested TTS engine to the trial bubble

- **Goal:** The four authored trial questions of Examinator-III in the `VettingSpeechOverlay` bubble are spoken by browser `speechSynthesis` (or the optional server adapter) when unmuted, using the existing `voiceEngine` — the city's loudest moment stops being silent.
- **Files:**
  - `src/components/VettingSpeechOverlay.tsx` — add a `voiceEngine.speak(line, { speaker: 'examinator' })` call on question advance, gated by `audioEngine.isMuted()`.
  - `src/game/vettingSpeechOverlayUi.test.ts` — extend the frozen import allowlist at `:95-100` to admit `../game/voiceEngine` and assert the `speak` call is present on question advance.
  - No engine change expected in `src/game/voiceEngine.ts`.
- **Acceptance:**
  - `./node_modules/.bin/tsx --test src/game/voiceEngine.test.ts src/game/vettingSpeechOverlayUi.test.ts` exits 0.
  - `grep -n "voiceEngine.speak" src/components/VettingSpeechOverlay.tsx` returns the Examinator line.
  - `npm run lint` exits 0; parity refreshed by the lead only.
- **Out of scope:** new audio assets, arena SFX changes, per-zone crowd loops (A-02), server-TTS endpoint provisioning, crier / dossier speech, any save or engine change.
- **Runner-up / next:** A-02 (per-zone city crowd loop) as a pure-module addition behind the same mute/duck guard.

## Confidence

- **High** on A-01: the gap is proven three ways — two test files assert the silence in their own words (`chanceryStory.test.ts:633`, `vettingSpeechOverlayUi.test.ts:95`), and an executed grep finds zero non-test `voiceEngine` imports; the engine itself is complete and green.
- **High** on the score / crowd / SFX wiring: every claim is anchored to a `file:line` I read, and the 124-case audio fleet passed in one executed run.
- **Medium** on A-02 / A-03 (design judgment): "should the city crowd murmur per district" and "should the arena cast speak" are taste calls, not defects.
- **Unverified:** I did not run a browser (no E2E/CDP) or play audio — Web Audio output is unverified by ear; I did not run `npm run lint` or the whole `npm test` fleet on this tree, only the eight audio test files; I did not measure CPU / memory cost of score, crowd and murmur graphs running at once; I did not inspect `dist/` freshness.

Read-only review; no app/tests/git changes. Only file written is this report.
