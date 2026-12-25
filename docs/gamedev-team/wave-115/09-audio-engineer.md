# Wave 115 — Audio Engineer Review

## Verdict

The Jungen are still silent, and the honest answer to "what should they sound like" is not a bigger arena. Every audio family was counted: `WorldCueKind` has 6 kinds (`src/game/audio.ts:5`) and none is a Junge cue; `arenaAudio` holds 70 cues against 70 recipes but is the Amphitheatre's brass-and-crowd language; the nine score moods name screens, not scenes; the eight voice castings belong to other people and the TTS engine is unwired. The Wave-109 proposal (`playJungenCue`, `playShadowSeizure`, `playViceDose`, `darknessTier`, `combatAudioMode`, `refreshWorldLayers`) returns **0 hits** across `src/` — it was written against a 418-line `docs/atlantis-jungen.md` that no longer exists, for scenes that still have no UI. What ships today is: a text toast, the shared wax-seal stamp, and a click.

The sound the Jungen should have is the opposite of the Mädchen's: close, dry, wordless — breath, paper, thread, and a sub tone felt before it is heard. One looping murmur for the Concilium Umbrae at the post; one parametric drone that makes the darkness meter audible and tracks its 0–100 value across the doctrine's five tiers; two seizure cues because the seizure is deferred from the strike to the cycle advance and the crossing moment must not be silent either; three paper-and-wax whispers for a mission board that does not yet have a UI. All procedural, 0 asset bytes, 10 recipes (2 continuous, 8 one-shot) of which 7 are wired in Wave 2, ~360 lines of new module plus tests.

**Grade: FAIL as shipped audio; conditional pass as a design brief.** The visual/palette direction is already doctrine (`doctrine/atlantis-jungen.md:376–413`, `:68–70`, `:458–465`); no sonic counterpart exists. W2-JUNGEN-AUDIO-115-01 below supersedes the stale Wave-109 plan, is deliberately 10 cues rather than 26, and names the one seam that must be heard first: the silent seizure.

## Evidence inspected

Doctrine and precedent (primary sources):
- `doctrine/atlantis-jungen.md` — 497 lines read in full. There is **no audio section**; the sound has to be derived from the visual brief: "Shadow before the word" (`:1–16`), darkness 0–100 and the >85 seizure (`:22–29`, `:40`), the 3-parts-per-thousand belief erosion per point above ten (`:60–66`), the meter image (`:68–70`, `:458–465`), auto-satiate at 85 with a 25–50 reset and the "shadow took him" chronicle (`:72–83`), mission board of wax-sealed petitions (`:150–176`, image `:174`), Zersetzung ink-smudge whisper overlay (`:241–266`, image `:243–245`, `:254–256`), the rites (`:299–357`), and the palette rule "They whisper; they never glow" — shadow-violet `#4a2c5e/#5c3a72` only, never holo-violet `#c792e8` (`:376–413`, `:410–413`).
- `docs/gamedev-team/wave-109/09-audio-engineer.md` — 209-line prior audio report. Proposed `W2-JUNGEN-AUDIO-01`: 5 kinds × 26 beats across Zersetzung / torture / interrogation / splicing / street combat, plus `darknessTier` multipliers, engine world layers, and a `combatAudioMode`. Never executed (grep below).
- `docs/gamedev-team/wave-111/00-synthesis.md` and `08-lead-closeout.md` — Wave 111 was the art forge (3 plates, `jungen_umbra.glb`, mission-board doctrine). No audio notes exist in that directory; the parity manifest is refreshed by the lead only.

Existing audio code:
- `src/game/audio.ts` — 519 lines. `WorldCueKind` `:5` (6 kinds); DOMUS/EUGENICS/DEED beat-duck tables `:17–31`; `playTone` / `playFilteredTone` / `playNoise` primitives `:149–241`; `duckMusic` clamps level 0.05–1, hold 40–6000 ms, release 40–4000 ms `:100–112`; `playWorldCue` `:249–326` (per-key rate limit `:256–259`, `void opts.pan` `:260`, `madchen_yard` bright triad `:288–296`); `playWhisper` two descending filtered tones, 0.16 s limiter, duck 0.55/520/480 `:481–491`; `playSealStamp` wax-seal bell `:493`; `onMuteChange` `:63–69`. No active-voice cap.
- `src/game/arenaAudio.ts` — 2570 lines; measured by tsx: **70 cues / 70 recipes, 0 duplicates, max 12 layers per recipe**; `ARENA_AUDIO_LIMITS` `:206–223` (`maxActiveVoices 40`, `ambienceMaxGain 0.3`); crowd-murmur bed and `playArenaCrowd` `:2510–2517`; no Jungen cue.
- `src/game/arenaFinisher.ts` — the Mädchen motif: style `maedchen` `:221–225`, contact stack `['poleaxe_cleave','impact_flesh','cast_chime']` `:274–281`, sound timeline `:331–369`.
- `src/game/musicEngine.ts:83–89` — `council: { name: 'Concilium', rootMidi: 41, AEOLIAN, 58 BPM, choir 0.55, … }` is the **Polity screen's** score mood. Only hit for "Concilium" in the audio layer.
- `src/game/voiceEngine.ts` — `VoiceSpeaker` has 8 names and no Jungen `:31–50`; `VOICE_LIMITS` `:187–200`; `voiceEngine` has **0 non-test references** in `src/`.
- `src/game/worldAudio.ts` — 59 lines, 6 zones, `worldZoneFor` `:24–32`, `examinatorSting` `:45–58`; no Jungen zone.
- `public/audio/arena/` — 21 `.m4a` + `manifest.json`, **224 KiB** (`du -sh`), the only audio sample budget that exists.

Jungen code and seams:
- `src/game/jungenEngine.ts` — `JUNGEN_DARKNESS_MAX 100`, `JUNGEN_SHADOW_SEIZURE_THRESHOLD 85` `:40`; `addJungenDarkness` `:243`; `checkJungenShadowSeizure` `:347–416` writes the `seizure` operation record, the "shadow took him" chronicle and a `markusBriefing` notice. Imports no audio.
- `src/game/strategyEngine.ts:4833` — `checkJungenShadowSeizure(stepJungenTraining(withKeeper))` inside `advanceGlobalCycle`. The only seizure trigger.
- `src/game/jungeTargetOps.ts:341–453` — `jungeStrike` adds darkness on success `:388`; never calls the seizure check; returns `ok: true` for a valid attempt even when `outcome.success === false` `:436–439`. `rollJungeDarkness` `:185`.
- `src/game/jungenMissionBoard.ts:881` (`resolveJungenMission`), `:595`, `:646`, `:815` and `src/game/jungenOperations.ts:80` (`doseJungeVice`) — engine only; zero non-test callers.
- `src/components/JungenOperationsPanel.tsx:138–154` — `role="meter"`, `aria-valuenow`, threshold marker at 85; tier text `:156–157`. No audio import.
- `src/components/SchoolStrikePanel.tsx:48–52` — `SCHOOL_METHODS`: Mädchen = assassinate/humiliate, Jungen = torture/zersetzung; bridges `jungeStrikeFn` `:65`, `jungeDarknessRollFn` `:69`.
- `src/App.tsx` — `performAdvance` calls `advanceGlobalCycle` and sets the digest with **no audio call** `:1015–1023`; `onEnrollJungen` → `playSealStamp()` `:3788`; `onTreatJungen` → `playClick()` `:3798`; `onRollJungeDarkness` → **no audio** `:3887–3899`; `onJungeStrike` → `playSealStamp()` on any `res.ok` `:3913`; `onSpawnOperative` → `playSealStamp()` `:3920`.
- `src/components/CycleLedgerDigest.tsx:79–120` — `buildCycleDigest` rows: Denarii, fiscus, Shadow treasury, Aether, Dominance, Opposition, Faith, plus court notes. No darkness or seizure row.
- `src/components/ImperiumWorld3DView.tsx` — `entity_jungen_umbra` `:1189`, `jungenPostGroup` + `attachPickableTo(...,'entity_jungen_umbra')` `:6621–6697`; the only landmark cue is `if (id === 'madchen') playWorldCue('madchen_yard')` `:9210`. No Junge-world cue.

Commands executed and measured:
- `./node_modules/.bin/tsx --test src/game/audioEngine.test.ts src/game/arenaAudio.test.ts src/game/musicEngine.test.ts src/game/voiceEngine.test.ts src/game/worldAudio.test.ts src/game/arenaActorAudio.test.ts` → **6 files, 6 pass, 0 fail, 76 cases** (9 / 28 / 8 / 20 / 2 / 9), 649 ms.
- grep for `playJungenCue|playShadowSeizure|playViceDose|playJungenGraduation|darknessTier|combatAudioMode|refreshWorldLayers|jungen` across the audio layer → 0 hits in `audio.ts`, `arenaAudio.ts`, `worldAudio.ts`, `voiceEngine.ts`; 1 hit for "Concilium" is the council mood above.
- grep for Jungen-engine exports across `src/` excluding tests → `resolveJungenMission`, `outbidJungenMission`, `generateJungenMissionBoard`, `jungenMissionQueue`, `ensureJungenMissionBoard`, `doseJungeVice` appear only in their own engine files.
- `git log --oneline -1` → `e02c749`; worktree is dirty from pre-wave moves (docs moved to `docs/dev/`).
- Full `npm test` / `npm run lint` / browser / E2E were **not** run (read-only seat). No audio was heard.

```text
$ ./node_modules/.bin/tsx --test src/game/audioEngine.test.ts src/game/arenaAudio.test.ts \
    src/game/musicEngine.test.ts src/game/voiceEngine.test.ts src/game/worldAudio.test.ts \
    src/game/arenaActorAudio.test.ts
✔ arenaActorAudio.test.ts — 9 cases
✔ arenaAudio.test.ts — 28 cases
✔ audioEngine.test.ts — 9 cases
✔ musicEngine.test.ts — 8 cases
✔ voiceEngine.test.ts — 20 cases
✔ worldAudio.test.ts — 2 cases
ℹ tests 6   ℹ pass 6   ℹ fail 0   duration_ms 649.438833

$ grep -rn "playJungenCue\|playShadowSeizure\|playViceDose\|playJungenGraduation\|darknessTier\|combatAudioMode\|refreshWorldLayers" src/
(no output — every Wave-109 audio symbol is absent)
```

## Findings

| ID | Severity | Evidence | Impact / repro | Recommended fix |
|---|---|---|---|---|
| F-01 | P1 | `src/game/audio.ts:5` (6 world kinds), `arenaAudio.ts:29–101` (70 cues, measured), `musicEngine.ts:46` (9 moods), `voiceEngine.ts:31–50` (8 castings); Jungen audio grep = 0 | Any Jungen action — enrol, dose, roll, strike, seizure — is text-only. A player who mutes the screen hears nothing of the school. | Build `jungenAudio.ts` (W2-JUNGEN-AUDIO-115-01). |
| F-02 | P1 | `strategyEngine.ts:4833`; `App.tsx:1015–1023` (no audio on advance); `CycleLedgerDigest.tsx:79–120` (no darkness/seizure row); `jungeTargetOps.ts:388` (darkness added at strike, seizure only next advance) | An heir can cross 85 on a strike and be seized at the next End Cycle with no sound and no digest line; only a chronicle headline and a toast exist. The most consequential Jungen event is silent twice. | Play `jungen_ledge` at the upward 85 crossing in `onJungeStrike`; play `jungen_seizure` once per cycle in `performAdvance` when new `kind:'seizure'` operations appear; add a digest note. |
| F-03 | P2 | `App.tsx:3913` (`playSealStamp` on any `res.ok`, incl. slipped attempts — `jungeTargetOps.ts:436–439`); same stamp at `:3788` (enrol) and `:3920` (spawn); `:3798` `playClick` for treatment; `:3887–3899` darkness die silent | The darkest act in the school sounds identical to enrolling a boy and to spawning an operative; the one roll that decides darkness has no sound at all. The Mädchen path additionally runs a strike cinematic and her finisher contact stack (`arenaFinisher.ts:274–281`). | New `jungen_strike` (landed timbre; a slack tick for a slip) replaces the seal stamp on this path; new `jungen_roll` on the die. |
| F-04 | P2 | `musicEngine.ts:83–89` — mood `council` is literally named `Concilium` (Polity screen, 58 BPM AEOLIAN choir); used when `theater === 'council'` (`App.tsx:3021`, `:4817`) | A grep for "Concilium" lands on a screen score and reads as "already covered". Naming the Jungen bed `concilium` would collide. | Name the bed `concilium_umbrae_murmur` / `jungen_murmur`; do not touch the council mood. |
| F-05 | P2 | `jungenMissionBoard.ts:881` and `jungenOperations.ts:80` have zero non-test callers; no component imports either | "Mission-board whispers" have no UI to attach to. A task claiming to wire the board would be a no-op. | Define + unit-test the cue contract now (`jungenMissionCueFor('open'|'select'|'whisper'|'seal')`); wire call sites only when the board UI ships. |
| F-06 | P2 | `voiceEngine.ts:31–50` (8 speakers, no Jungen); `voiceEngine` 0 non-test refs; TTS removed per `docs/dev/civic-art-direction.md` and the tests asserting the Speak button is gone (`chanceryStory.test.ts:635`, `worldFirstOnboarding.test.ts:124`) | Any "the Concilium speaks" design is unimplementable today. Spoken whispers would need a new casting entry and a re-wired engine. | Budget **0 TTS characters**. Whispers are wordless synthesis; the words stay on screen. |
| F-07 | P2 | `audio.ts:33–39` (only rate-limit maps, no active-voice ceiling); `arenaAudio.ts:206–223` (proven cap: 40 voices / 10 concurrent); `audio.ts:63–69` `onMuteChange` exists; `audio.ts:260` `void opts.pan` | A naive looping murmur or drone can leak nodes across panel toggles, keep sounding when muted, or stack under the score; `playWorldCue` cannot pan it. | Exactly 2 continuous graphs; explicit `start/stop` API; subscribe to `onMuteChange`; `stopJungenAudio()` on panel close/unmount; cap one-shots at 5 layers. |
| F-08 | P2 | grep 0 hits for every Wave-109 symbol; the doc it targets (`docs/atlantis-jungen.md`, 418 lines) no longer exists; `doctrine/atlantis-jungen.md` is 497 lines and has no audio section | A worker following the Wave-109 plan would build 26 beats for five scenes that have no UI, and miss the two live seams (panel, End Cycle). | Supersede it with W2-JUNGEN-AUDIO-115-01 (below). |
| S-01 | Strength | `audio.ts:149–241` (3 primitives), `:100–112` (duck clamp), `:11–23` (per-beat duck re-arm avoids the 6 s clamp) | The toolset already reproduces anything proposed here: breath = band-pass noise, thread = short filtered sweep, sub = sine. Nothing new is needed to start. | Reuse; no new dependencies, no sample files. |
| S-02 | Strength | `audio.ts:288–296` + `ImperiumWorld3DView.tsx:9210` | The Mädchen already have a place-cue precedent to copy for the Umbra post. | `jungen_post` fired on selecting `entity_jungen_umbra`. |
| S-03 | Strength | `JungenOperationsPanel.tsx:138–154` (`aria-valuenow`, threshold marker); `jungenEngine.ts:40` | The number a drone would track is already on screen and in the DOM, so the meter→audio mapping is pure and testable (`darknessDroneFor(n)`). | Ship the pure function first. |
| S-04 | Strength | doctrine `:410–413` ("They whisper; they never glow") | Gives an enforceable sonic rule: no bright triangle arpeggio, no holo shimmer, no brass fanfare, no crowd. | The rule is written into the recipes below. |

### The sound: shadow before the word

**Design rule.** The Mädchen sound is public: a bright triad (`audio.ts:288–296`), a poleaxe cleave, a crowd (`arenaFinisher.ts:274–281`). The Jungen sound is private: **no brass, no crowd, no rhythm, no chord that resolves.** Every layer is one of four materials — *breath* (band-pass noise 300–800 Hz), *paper* (short noise around 350 Hz and 2.6 kHz for 60–70 ms), *thread* (a dry tick near 1.8 kHz, 90 ms), *sub* (sines 41–220 Hz, mostly under 0.04 gain). No cue goes longer than 2.45 s, brighter than a 2.6 kHz paper hiss, or louder per layer than 0.05. Reuse the existing whisper only: `playWhisper` (`audio.ts:481–491`) is already the game's ink-smudge voice and its 0.16 s limiter makes it safe for a dialogue line.

**1 — The Concilium murmur (`jungen_murmur`, loop).** *A room of men not quite speaking.* Three layers: (a) room breath — band-passed noise 420 Hz, Q 0.9, gain 0.018, amplitude drifting ±30 % on a 0.07–0.13 Hz LFO; (b) held breath — sine 58 Hz + sine 61.7 Hz (a 3.7 Hz beat), gain 0.014, fade in 1.8 s, fade out 1.2 s; (c) a voice that never forms — three staggered band-pass "syllables" at 300 / 520 / 760 Hz, 0.18–0.26 s each, gain 0.008–0.012, scheduled irregularly every 4–9 s, never two at once. ≤ 4 nodes, summed peak ≤ 0.045. Starts when the Jungen panel is focused or the player stands at the Umbra post; stops with `stopJungenAudio()`. Do not call it `Concilium` (F-04).

**2 — The darkness meter drone (`jungen_darkness`, continuous, parametric).** A pure `darknessDroneFor(darkness: number)` returning `{ tier, label, rootHz, companionHz, gain, tremoloHz, lowpassHz }`, tracking the doctrine's five labels (`doctrine/atlantis-jungen.md:458–465`) and the engine threshold 85 (`jungenEngine.ts:40`):

| Tier (range) | Label | root Hz | companion Hz | gain | tremolo Hz | lowpass Hz |
|---|---|---|---|---|---|---|
| 0–24 | Shadowless | 110.00 | — | 0.014 | 0.35 | 1200 |
| 25–49 | Cunning | 103.83 | 155.56 (fifth) | 0.018 | 0.50 | 1100 |
| 50–74 | Dark | 98.00 | 146.83 (fifth) | 0.022 | 0.70 | 900 |
| 75–84 | Umbrae | 92.50 | 138.59 (fifth) | 0.028 | 1.00 | 760 |
| 85–100 | Seized | 82.41 | 87.31 (minor second) + 41.2 sub | 0.036 | 1.40 | 620 |

The root falls five semitones from Shadowless to Seized, the tremolo speeds up, the filter closes and a minor second appears only at Seized — you can hear the meter without looking. 250 ms parameter ramps; only while the Jungen panel is open (never a second permanent ambience under the nine score moods); one continuous graph replacing, not layering on, anything else. Thresholds and monotonicity are unit-testable.

**3 — Seizure stingers (`jungen_ledge`, `jungen_seizure`).** Because the seizure is deferred (`jungeTargetOps.ts:388` → `strategyEngine.ts:4833` → `App.tsx:1015–1023`), two cues are needed. `jungen_ledge` (upward crossing of 85 only, never re-fired while already ≥ 85): two triangle ticks 1760 Hz, 12 ms, gain 0.03, at t=0 and 0.09 s — a thread pulled taut; `duckMusic(0.8, 300, 250)`. `jungen_seizure` (once per cycle advance that contains a new `kind:'seizure'` operation, not once per heir): `duckMusic(0.22, 2400, 1400)` at t=0 — deliberately the deepest duck in the game; sub swell sine 55 Hz 0.9 s gain 0→0.05 through lowpass 180; thread snap — band-pass noise 1800 Hz Q 8, 0.09 s, gain 0.03; at t=0.28 the fall — sawtooth 196→73.42 Hz over 0.85 s, lowpass 900→220, gain 0.045; at t=0.95 two sines 146.83 + 155.56 Hz (an ~8.7 Hz minor-second beat), 1.5 s, gain 0.022 each, decaying to 0.0001 by t=2.45. Five layers, ≤ 3 simultaneous, 2.45 s, unresolved. No brass, no crowd, no resolution chord — something is taken, not announced.

| t (s) | Layer | Recipe | Gain |
|---|---|---|---|
| 0.00 | sub swell | sine 55 Hz, 0.9 s, lowpass 180, 0→peak→0 | 0.05 |
| 0.00 | thread snap | band-pass noise 1800 Hz, Q 8, 0.09 s | 0.03 |
| 0.28 | the fall | sawtooth 196→73.42 Hz, 0.85 s, lowpass 900→220 | 0.045 |
| 0.95 | the shadow answers | sine 146.83 Hz + sine 155.56 Hz (8.73 Hz beat), 1.5 s, decay to 0.0001 | 0.022 each |
| 2.45 | end | silence; the score restores itself | — |

**4 — Mission-board whispers (`jungen_board_open`, `jungen_petition_select`, `jungen_petition_seal`, plus reused `playWhisper`).** Petitions are wax-sealed paper on a shadow ledger (`doctrine/atlantis-jungen.md:174`): *paper, wax, and one smudged line.* `board_open`: band-pass noise 520 Hz Q 1.1, 0.35 s, gain 0.018 + a 2600 Hz paper hiss 0.07 s, gain 0.02; no duck. `petition_select`: triangle 220 Hz 0.05 s, gain 0.025 + noise 900 Hz Q 1.5 0.03 s, gain 0.012; 70 ms rate limit. `petition_seal`: triangle 146.83 Hz 0.28 s lowpass 500, gain 0.03 + wax-press noise 350 Hz 0.06 s, gain 0.022. A Zersetzung line that lands reuses `playWhisper` — zero new synthesis for the smudge. These three have **no caller yet** (F-05): ship them as recipe + pure `jungenMissionCueFor('open'|'select'|'whisper'|'seal'|'backfire')`, tested, wired when the board UI lands.

**5 — The live seams (small, necessary).** `jungen_strike` replaces `playSealStamp` on the Jungen path: a thread pulled and released — triangle 196→146.83 Hz, 0.22 s, gain 0.03 + band-pass noise 1400 Hz Q 6, 0.07 s, gain 0.018 at t=0.12 s; a slack 98 Hz tick for a slip; `duckMusic(0.78, 420, 350)`. `jungen_roll` for the silent darkness die: triangle 740 Hz, 18 ms ×2 at t=0 and 0.08 s, then 220 Hz 0.1 s, gain 0.022. `jungen_post` when `entity_jungen_umbra` is selected: a 1.9 s exhale — 58 Hz sine, gain 0.016 + 420 Hz band-pass noise 1.4 s, gain 0.014 + one 520 Hz "syllable" at 0.8 s, gain 0.01.

### The honest audio budget

| Line item | Budget | Measured today |
|---|---|---|
| New audio files / bytes | **0** (100 % Web Audio; no network) | `public/audio/arena` = 21 m4a + manifest, 224 KiB — the only sample budget, untouched |
| New recipes | **10**: 2 continuous (`jungen_murmur`, `jungen_darkness`) + 8 one-shot (`jungen_post`, `jungen_ledge`, `jungen_seizure`, `jungen_strike`, `jungen_roll`, `jungen_board_open`, `jungen_petition_select`, `jungen_petition_seal`); 7 wired now, 3 board cues contract-only | 0 Jungen recipes |
| New code | ~360 lines `src/game/jungenAudio.ts` + ~20-line `audio.ts` entry (`playJungenCue` or `jungenAudioEngine`) + ~25 lines wiring | — |
| Tests | 1 new file, 18–24 cases; audio suites go **6 files / 76 cases → 7 / ~98** | 6 files / 76 cases, 6 pass, 0 fail |
| TTS / speakers | **0 chars, 0 new castings** | 8 castings, engine unwired |
| Continuous graphs | ≤ 2 (murmur ≤ 4 nodes, drone ≤ 4 nodes); never both in the same surface unless the panel is over the world | arenaAudio cap 40 voices, 10 concurrent (not reused) |
| One-shots | ≤ 5 layers, ≤ 2.45 s; max 5 concurrent sources at t=0.95; no cue looped | max 12 layers per arena recipe |
| Music duck | seizure only: 0.22 / 2400 ms / 1400 ms; ledge 0.8 / 300 / 250; strike 0.78 / 420 / 350 — all inside clamps 0.05–1 / 40–6000 / 40–4000 (`audio.ts:102–104`) | — |
| Parity manifest | lead refresh: +1 test file, +~22 cases | lead-only per Wave-111 closeout |

## Wave-2 task

### W2-JUNGEN-AUDIO-115-01 — The Jungen find their voice (supersedes W2-JUNGEN-AUDIO-01)

- **Goal.** End the silence on the two seams that exist today and give the school a wordless voice: `jungenAudio.ts` with the 10 recipes and the pure mappings; `jungen_*` wired at the Umbra post, the Jungen panel, the strike and the cycle advance; the seizure heard once.
- **Owner.** Audio Engineer (design/acceptance) + one implementer seat. One task; no parallel seat in these files.
- **Files (only these).** new `src/game/jungenAudio.ts`; new `src/game/jungenAudio.test.ts`; `src/game/audio.ts` (one entry point + `WorldCueKind` if `jungen_post` goes through `playWorldCue`); `src/App.tsx` (4 hunks: strike, roll, ledge, advance); `src/components/JungenOperationsPanel.tsx` (drone start/stop/effect); `src/components/ImperiumWorld3DView.tsx` (one post cue).
- **Steps.**
  1. `jungenAudio.ts`: pure `darknessDroneFor(darkness)` (table above, 250 ms ramp constants exported), pure `jungenSeizureCuesIn(before, after)` counting new `kind:'seizure'` operation records, pure `jungenMissionCueFor(event)`, and the synthesis recipes on the `audio.ts` primitives (no new dependencies).
  2. `audio.ts`: one Jungen entry point (`playJungenCue(cue, opts)`), `startJungenDrone(darkness)` / `stopJungenAudio()`, `onMuteChange` subscription, `stopJungenAudio()` idempotent.
  3. `App.tsx`: `onJungeStrike` → `jungen_strike` (landed vs slip) instead of `playSealStamp`, and `jungen_ledge` only on an upward 85 crossing; `onRollJungeDarkness` → `jungen_roll`; `performAdvance` → after `advanceGlobalCycle`, if `jungenSeizureCuesIn(campaign, next).length > 0` play `jungen_seizure` **once**, and add the digest note with the seized names.
  4. Panel: start/stop `jungen_darkness` keyed on the displayed darkness (same number as `aria-valuenow` `JungenOperationsPanel.tsx:144`); world: `jungen_post` on selecting `entity_jungen_umbra`.
  5. Update the three existing call sites so no Jungen success still plays `playSealStamp` (`App.tsx:3788` enrol may keep it; `:3913` must change).
- **Shape (signatures, for the implementer).**
  ```ts
  export type JungenCue = 'jungen_post' | 'jungen_ledge' | 'jungen_seizure' | 'jungen_strike'
    | 'jungen_roll' | 'jungen_board_open' | 'jungen_petition_select' | 'jungen_petition_seal';
  export function darknessDroneFor(darkness: number): { tier: 0 | 1 | 2 | 3 | 4; label: string; rootHz: number; companionHz: number | null; gain: number; tremoloHz: number; lowpassHz: number };
  export function jungenSeizureCuesIn(before: CampaignState, after: CampaignState): { heirId: string; heirName: string }[];
  export function jungenMissionCueFor(event: 'open' | 'select' | 'whisper' | 'seal' | 'backfire'): 'jungen_board_open' | 'jungen_petition_select' | 'playWhisper' | 'jungen_petition_seal' | 'jungen_petition_select';
  ```
- **Acceptance.**
  - `./node_modules/.bin/tsx --test src/game/jungenAudio.test.ts src/game/audioEngine.test.ts src/game/worldAudio.test.ts src/game/musicEngine.test.ts` exit 0; new suite ≥ 18 cases: tier boundaries (0, 24, 25, 49, 50, 74, 75, 84, 85, 100), root non-increasing, gain non-decreasing, 85 → Seized, `jungenSeizureCuesIn` counts only new `seizure` records and returns 1 for two heirs in one cycle, mission-event mapping, recipe layer counts ≤ 5, every duck call inside the clamps.
  - `npm run lint` exit 0; `npm test` 0 failures; the new test file and case count registered in the parity manifest (lead refresh).
  - Dev smoke: select the Umbra post → 1.9 s exhale; open the Jungen panel → drone audible and pitch drops at 25 / 50 / 75 / 85; a graduate strike plays the thread cue not the seal stamp (and a slip does not sound like a success); End Cycle after a seizure plays the 2.45 s sting exactly once and the digest names the seized heir; selecting another screen stops the drone.
  - Budget evidence: 0 files added under `public/`; no cue > 2.45 s; ≤ 2 continuous graphs; after panel close `stopJungenAudio()` leaves no running timers; mute silences everything (listener asserted).
- **Out of scope.** Mission-board UI and its three call sites (recipes + pure mapper only; F-05); the 26-beat four-rite suite; world layers; `combatAudioMode`; TTS and `voiceEngine`; `arenaAudio.ts`, `arenaFinisher.ts`, `musicEngine.ts`; asset files; doctrine edits.
- **Runner-up.** A 2-recipe slice only — `jungen_ledge` + `jungen_seizure` in `App.tsx` (`performAdvance` + `onJungeStrike`) — the smallest change that ends the silence at the most important moment. Rejected as primary because a naked sting, with no Concilium bed or meter drone, leaves the rest of the panel silent and the palette unanchored; it is the right fallback if Wave 2 is cut to one afternoon.
- **Rollback.** Delete `jungenAudio.ts` and its test; revert the `audio.ts` entry point and the four `App.tsx` hunks (all additive, no state or save shape changes).

## Confidence

- **High** for the absence and the counts (F-01, F-02, F-04, F-06, F-08): direct file reads, greps with zero hits, and six executed audio suites (76 cases pass) in this session at `e02c749`.
- **High** for the seams in F-03 and F-07: exact call sites read in `App.tsx`, `JungenOperationsPanel.tsx` and `ImperiumWorld3DView.tsx`.
- **Medium** for the design values (frequencies, gains, duck levels, durations): they are recipe proposals derived from the existing primitives and doctrine palette, not tuned by ear against `Vigil of Ash` (world3d mood, ambience 0.34) or the council score.
- **Low** for the mission-board path (F-05): no UI exists; the cue contract is proposed, the call sites are not real yet.
- **Unverified.**
  - No audio was heard and no browser/E2E was run — every frequency, gain and duck figure is reasoned from source, not listened to. `AudioContext` output and gain sums were not measured.
  - `npm test`, `npm run lint`, parity, and any SwiftShader E2E were not run for this seat; only the six audio unit suites were executed.
  - The mission-board and dose call sites are zero **as of this read**; a parallel Wave-115 seat may wire them concurrently.
  - Whether `playWhisper` remains the right smudge voice in the Jungen context was not tested (it is live via `WorldRitesPanel.tsx:523` for the Three Dark Verbs only).
  - The `musicEngine` duck behaviour at 0.22 and headroom over the council/world moods were not measured.
  - Sibling Wave-115 reports were not read (none were present when this seat read the directory).

---

*Read-only seat report — no app, test, or git changes; the only file written is this report.*
