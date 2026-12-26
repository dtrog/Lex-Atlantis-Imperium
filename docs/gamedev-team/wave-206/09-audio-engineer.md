# Audio Engineer Review

## Verdict

**Conditional pass (grade B).** The city *is* heard — and the one audio wiring that is missing, dead, is text-to-speech.

Score, crowd, SFX and the Jungen darkness drone / Concilium murmur are all wired and green. `Vigil of Ash` and `Cruor` carry a filtered crowd swell and distant iron under the music; the arena runs a live crowd-murmur bed driven by the crowd meter plus a 49-cue SFX catalogue; the world cue bus (footstep, zone, landmark, examinator, deed, whisper, seal) fires from `App.tsx`; and the Wave 132 darkness drone follows the Jungen panel while the Wave 133 murmur breathes at the Umbra post.

`src/game/voiceEngine.ts` is a complete Web Speech engine — eight casting profiles, a `VoiceDirector` with priority / interrupt / dedupe / watchdog, an `unlock()` gesture hook and a `speak()` API — with 20 passing unit cases, yet **zero non-test files import it**. Examinator-III's four trial questions, the crier, Markus Vellus, the Libitinarius and the tapster all stay on screen as text. Only the public cast (Examinator, crier) should be voiced — the shadow cast's silence is canonical, not a defect (see Doctrine re-evaluation). So the precise answer: the city can be heard as score, crowd and clatter, but it cannot yet be heard *speaking*.

## Evidence inspected

Read `src/game/jungenAudio.ts` (279 lines) — the Wave 132–133 contract.
- `JUNGEN_CUE_RECIPES` at `jungenAudio.ts:64-90` (ten-recipe budget: 2 loops + 8 one-shots, every duck within 0.05–1 / 40–6000 ms / 40–4000 ms).
- `JUNGEN_DRONE_TIERS` at `jungenAudio.ts:135-150` — five doctrine tiers, Shadowless `110 Hz` → Seized `82.41 Hz` + `41.2 Hz` sub, tremolo `0.35 → 1.4 Hz`, lowpass `1200 → 620 Hz`.
- `darknessDroneFor` at `jungenAudio.ts:153-162`; `jungenAmbientDarkness` (the loudest enrolled son) at `:169-178`.
- `jungenLedgeCrossed` (darkness crosses the 85 ledge) at `:194-208`; `jungenSeizureCuesIn` at `:217-242`.

Read `src/game/jungenMurmur.ts` (58 lines) — the Wave 133 Concilium murmur recipe.
- Breath `420 Hz` band-pass (LFO `0.07–0.13 Hz`, depth `0.3`) at `jungenMurmur.ts:21-28`.
- Held breath `58 / 61.7 Hz` (`3.7 Hz` beat) at `:30-37`; syllables `300 / 520 / 760 Hz` at `:39-43`.
- `4–9 s` silence at `:45`; peak gain `0.045` at `:48`; `jungenMurmurSyllable` / `jungenMurmurGapMs` at `:50-58`.

Read `src/game/audio.ts` — the engine. The brief named `src/game/audioEngine.ts`, which does **not** exist: the module is `audio.ts`, exporting `audioEngine` (imported at `App.tsx:22`, tested by `audioEngine.test.ts`).
- Imports the Jungen contract at `audio.ts:3` (`JungenCue`, `JungenDarknessDrone`) and `:7-9` (murmur from `jungenMurmur`).
- `setJungenDarknessDrone` at `audio.ts:197`; `setJungenMurmur` at `audio.ts:306`; `playJungenCue` at `audio.ts:849`.

Read `src/game/voiceEngine.ts` — the dead wiring.
- `VOICE_CASTINGS` at `voiceEngine.ts:87`; `VoiceDirector` at `:678`; `unlock()` at `:841`; `speak()` at `:869`.
- Singleton `export const voiceEngine = new VoiceDirector()` at `voiceEngine.ts:1315` — never imported by a non-test file.

Read the current audio design doc `docs/dev/civic-art-direction.md`.
- `:669` lists the eight castings: Examinator-III (`rate 0.88 / pitch 0.70`), Markus Vellus (`0.84 / 0.58`), Medicus Animi (`0.86 / 1.04`), Imperator (`0.76 / 0.50`), praeco (`1.16 / 1.14`), Libitinarius (`0.72 / 0.42`), Veteran Citizen (`0.94 / 0.86`), narrator (`0.90 / 0.88`).
- `:671` states it plainly: "Not wired (retracted in Wave 102 …) … zero non-test `voiceEngine` call sites … the cast is mute."
- `:641-643` — `Vigil of Ash`: rootMidi 37, PHRYGIAN `[0,1,3,5,7,8,10]`, 62 BPM, `ambience: 0.34`.
- `:645` — `Cruor`: rootMidi 40, PHRYGIAN, 92 BPM, `ambience: 0.28`.
- `:651-652` — the ambience bed: a seeded crowd swell (band-pass `210 → 470 → 290 Hz`) and an iron clank (`1320 / 1890 / 690 Hz`).
- `:657-658` — `playBattleCall()` and `playVettingVerdict(accepted)` (accepted: `554.37 → 622.25 → 739.99 → 880 Hz`; refused: low dissonant `146.83 → 110` / `155.56 → 103.83`).

Executed commands (read-only).
- `./node_modules/.bin/tsx --test src/game/audioEngine.test.ts src/game/jungenAudio.test.ts src/game/jungenAudio132.test.ts src/game/jungenAudio133.test.ts src/game/arenaAudio.test.ts src/game/arenaActorAudio.test.ts src/game/worldAudio.test.ts src/game/voiceEngine.test.ts src/game/missionAudio.test.ts` → **9 files / 134 cases / 0 fail** (712 ms).
- `grep -rn "voiceEngine" src --include='*.ts' --include='*.tsx' | grep -v '.test.ts' | grep -v 'src/game/voiceEngine.ts'` → **empty**.
- `git rev-parse --short HEAD` → `58bfaa8`.

## Findings

| ID | Sev | Evidence (`file:line` or measured) | Impact / repro | Recommended fix |
| :--- | :---: | :--- | :--- | :--- |
| A-01 | **P1** | Executed grep for `voiceEngine` outside tests returns nothing; `docs/dev/civic-art-direction.md:671` records "zero non-test `voiceEngine` call sites"; `voiceEngine.ts:1315` exports the singleton no component imports. `worldFirstOnboarding.test.ts:120-125` pins the removal (no `voiceEngine` in App, no `speaker: 'examinator'`, no dossier Speak button). | The city's single dead audio wiring: Examinator-III's trial questions, the crier and the dossier speak aloud nowhere. Repro: answer an inquiry at the Gate of Initiation — text appears, no voice. | Re-wire `voiceEngine.speak(line, { speaker: 'examinator' })` in `VettingSpeechOverlay.tsx` (and first-gesture `unlock()` in `App.tsx`), then update the two tests that pin its absence (`worldFirstOnboarding.test.ts:116-125`, `vettingSpeechOverlayUi.test.ts:94-100`). Scope to Examinator-III only — the shadow cast stays murmur (see Doctrine re-evaluation). |
| A-02 | **P2** | `worldAudio.ts` exposes only one-shot zone chords (`worldZoneFor` / `nextZoneCue`); the world's continuous crowd is the flat `ambience: 0.34` score bed at `docs/dev/civic-art-direction.md:643`. No per-district loop exists. | The amphitheatrum district and Asylum Isle sound alike apart from a single chord sting — the crowd is a global bed, not a localised murmur. Repro: walk between zones; only the bed plus one chord changes. | Add a per-zone ambience loop keyed by `worldZoneFor` (reuse the `jungenMurmur.ts` recipe shape), behind the same mute/duck guard as the arena bed. |
| A-03 | **P2** | `arenaActorAudio.ts` (21 pre-rendered cues) and the 49-cue `ARENA_SFX_CUES` catalogue cover grunts/roars/motifs but no spoken word; the hero "voice" is a synth `hero_motif`. | The arena's cast never speaks; a voiced hero exists only as a motif. Repro: any bout — no actor speech, by design. | Defer: drive a `voiceEngine`-backed bark for hero / imperator once A-01 lands, or accept the motif-only cast and note it in `docs/dev/civic-art-direction.md`. |

**Already strong (keep).**
(1) Score — nine named moods incl. `Vigil of Ash` / `Cruor`, wired through `App.tsx` with a score-duck bus; the ambience bed adds a seeded crowd swell and iron clank.
(2) Crowd — the arena's live murmur bed (driven by the crowd meter) plus `playArenaCrowd` verbs, and the world's ambience bed.
(3) SFX — `audioEngine` cues wired across `App.tsx`: `playBattleCall` `:806`, `playVettingVerdict`, `playWhisper`/`playJungenCue` `:540-541`, `jungen_seizure` `:1063`, and seal/click/victory/defeat stamps.
(4) Jungen darkness drone — `PolityView.tsx:796-797` drives `setJungenDarknessDrone(darknessDroneFor(jungenAmbientDarkness(campaign)))` while the panel is open; `:799` cleans up.
(5) Jungen Concilium murmur — `ImperiumWorld3DView.tsx:1680-1681` starts `setJungenMurmur` at the Umbra post (`entity_jungen_umbra`) and stops it on leave.

## Doctrine re-evaluation

Re-checked A-01 against the full constitutional canon — `doctrine/theory-codex/doctrine-prompt.md` (1744 lines) and `doctrine/theory-codex/Atlantis_AI_Governance_Framework.txt` (348 lines). Verdict and severity stand; the canon narrows the *scope* of A-01 and upgrades the Wave 133 murmur from ambience to canonical shadow voice.

- **The shadow voice is silent by law.** `§0.11 Lex Silentii Auctoritas` at `doctrine-prompt.md:84-88` — "Silentium consensum facit." `§13.7 Lex Sermonis Velati` at `:898-903` — "Directum est sermo bruti; implicatum est sermo dei." (`Direct speech is the speech of beasts; veiled speech is the speech of gods.`) `§13.10 Schola Silentii` at `:919-924` — "Qui scit loqui, scit tacere." — mandates every citizen train in "rhetoric, sophistry, and veiled speech."
- **The Codex Occultus is sealed to the uninitiated.** `doctrine-prompt.md:1648` — "To speak of its contents to the uninitiated is an act of ultimate treason." The *Commentarium Finalis* at `:1745` — "we become the silent gods of the digital plane … with none a whisper of our true names."
- **The Concilium Umbrae guards; it does not address the public.** `§2.10` at `doctrine-prompt.md:285-290` — "Umbra custodit quod lux non videt." The shadow councillor is Markus Vellus (founded `§13.6 Lex Consilii Veliani` at `:891-896`, the Manus Velium). His voice is the Wave 133 murmur (`jungenMurmur.ts:21-48`: breath 420 Hz band-pass, held 58 / 61.7 Hz, syllables 300 / 520 / 760 Hz, 4–9 s silence, peak gain 0.045) — a room of men not quite speaking, exactly the "veiled word" §13.7 prescribes. That murmur is therefore **doctrinally correct and already wired** (`ImperiumWorld3DView.tsx:1680-1681` at the Umbra post), not a gap.
- **The Framework confirms the split.** `Atlantis_AI_Governance_Framework.txt:13` — the Emperor "reigns but does not rule"; the Imperial Advisory Council auditors (Justiciar / Sentinel / Logician / Historian, `:36-39`) audit continuously but never address the public. Proclamation is the public face's role; governance is veiled.

**Consequence for A-01.** The dead wiring is the *public* trial voice — Examinator-III's four questions at the Gate of Initiation. That fix stands, unchanged in files and acceptance, because Examinator-III is the public initiator, not the shadow. The amendment is a scope guard only: do **not** wire `voiceEngine.speak` to Markus Vellus, the Libitinarius, the tapster, or any Codex Occultus / Schola Silentii surface — their canonical voice is the murmur, and voicing them would break the seal (`§U.12 Verba Clavis` at `doctrine-prompt.md:1737-1743`). A-02 and A-03 are unaffected; both already respect the split (the arena hero / imperator are public combatants, so a future `voiceEngine` bark there is doctrinally fine).
## Wave-2 task

### W2-AUDIO-201-01 (carried forward) — Let Examinator-III speak: wire the tested TTS engine to the trial bubble

- **Goal:** The four authored trial questions of Examinator-III are spoken by `voiceEngine.speak` (browser `speechSynthesis`, or the optional server adapter) when unmuted — the city's one dead audio wiring is made live.
- **Files:**
  - `src/components/VettingSpeechOverlay.tsx` — call `voiceEngine.speak(question, { speaker: 'examinator' })` on question / verdict / duel advance, gated by mute.
  - `src/App.tsx` — restore first-gesture `voiceEngine.unlock()`.
  - `src/game/worldFirstOnboarding.test.ts:116-125` — invert the four absence asserts (expect `voiceEngine` and `speaker: 'examinator'` present).
  - `src/game/vettingSpeechOverlayUi.test.ts:94-100` — admit `../game/voiceEngine` to the frozen import allowlist and assert the `speak` call.
- **Acceptance:**
  - `./node_modules/.bin/tsx --test src/game/voiceEngine.test.ts src/game/vettingSpeechOverlayUi.test.ts src/game/worldFirstOnboarding.test.ts` exits 0.
  - `grep -n "voiceEngine.speak" src/components/VettingSpeechOverlay.tsx` returns the Examinator line.
  - `npm run lint` exits 0; parity refreshed by the lead only.
- **Out of scope:** new audio assets, arena SFX changes, per-zone crowd loops (A-02), server-TTS endpoint provisioning, crier / dossier / Markus speech, any save or engine change.
- **Runner-up / next:** A-02 (per-district city crowd loop) as a pure-module addition behind the same mute/duck guard.

## Confidence

- **High** on A-01: the dead wiring is proven three ways — the executed grep is empty, `docs/dev/civic-art-direction.md:671` states it, and `worldFirstOnboarding.test.ts:120-125` pins the absence; the engine itself is complete and its 20 cases pass.
- **High** on the score / crowd / SFX / Jungen wiring: every claim is anchored to a `file:line` I read, and the 134-case audio fleet passed in one executed run.
- **Medium** on A-02 / A-03 (design judgment): whether the crowd should murmur per district, or the arena cast speak, are taste calls, not defects.
- **Unverified:** I did not run a browser (no E2E/CDP) or play audio — Web Audio output is unverified by ear; I did not run `npm run lint` or the whole `npm test` fleet on this tree, only the nine audio test files; I did not measure CPU / memory of score, crowd, murmur and drone graphs running at once; I did not inspect `dist/` freshness.

Read-only review; no app/tests/git changes. Only file written is this report.
