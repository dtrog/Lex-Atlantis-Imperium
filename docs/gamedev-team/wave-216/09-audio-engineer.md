# Audio Engineer Review

Wave 216 · seat-09 · review only · HEAD `5c90f73`

**Question:** Can the city be heard — score, crowd, SFX, TTS?

## Verdict

**Conditional pass (grade B).** Score, crowd and SFX: yes. TTS: no.

The procedural city is audible and wired. `musicEngine` carries nine moods (Exordium, Civitas, Bellum, Cruor, Concilium, Arcana, Vigil of Ash, Ferraria, Discipulus); the world gets a 0.34 ambience bed (`src/game/musicEngine.ts:105`); the arena has 70 `ARENA_SFX_CUES`; the world cue bus covers ground_click, footstep, landmark, zone, examinator and madchen_yard; the Jungen darkness drone and Concilium murmur are mounted; and the seizure sting still fires from `src/App.tsx:1062-1063` after the Wave 207–215 Zersetzung work. The audio fleet is green: 9 files, 134 cases, 0 failures.

The city cannot speak. `src/game/voiceEngine.ts` (1,368 lines, 8 casting profiles, queue, dedupe, watchdog, mute bridge) is complete and passes 20 cases, but has zero non-test call sites. That is the unchanged Wave 206 A-01, itself carried from Wave 201. Waves 207–215 changed no audio file: the 110-file diff since `58bfaa8` touches none of the audio sources, so nothing there needs re-triage.

New this wave: **A-04 (P2)** — the mute state is not persisted. Muting with M or the ♪ button lasts until reload, then sound returns on the first gesture.

Scoreboard: score 9/10, crowd and ambience 8/10, SFX 8/10, TTS 0/10. Conditional pass, because the missing piece is a whole channel the art-direction spec names (Examinator-III at the Trial of Spirit, `docs/dev/civic-art-direction.md:667-671`), not a regression.

## Evidence inspected

- **Contract docs:** `.agents/skills/lex-gamedev-team/SKILL.md`, `docs/gamedev-team/REPORT_TEMPLATE.md`, `docs/gamedev-team/wave-206/09-audio-engineer.md`, `docs/gamedev-team/wave-206/00-synthesis.md`, `docs/gamedev-team/wave-215/00-synthesis.md`, README rows 206–215, the tail of `LEARNINGS.md`, `docs/gamedev-team/backlog-ledger.md:14,31`, `docs/dev/civic-art-direction.md:524-525,663-671`.
- **Current source at HEAD 5c90f73:** `src/game/voiceEngine.ts`, `src/game/audio.ts`, `src/game/worldAudio.ts`, `src/game/musicEngine.ts`, `src/game/jungenAudio.ts`, `src/game/jungenMurmur.ts`, `src/game/arenaAudio.ts`, `src/game/arenaActorAudio.ts`, `src/game/missionAudio.ts`, `src/components/VettingSpeechOverlay.tsx`, `src/components/ImperiumWorld3DView.tsx`, `src/components/PolityView.tsx`, `src/App.tsx` (audio slices), and the pinning tests named below.
- **Waves 207–215 closed:** all Zersetzung/seizure work (mirror-archive bond break, digest note, stranger fallback, symmetric attempt cap). Backlog still lists `W2-AUDIO-201-01 | P1 | 201 | open` (line 14) and `W2-AUDIO-201-02 | P2 | 201 | open` (line 31).
- **Wave-2 title uniqueness:** peer titles checked (W2-RT-216-01, W2-ONB-216-01, W2-LORE-216-01, W2-PROG-216-01); this seat adds W2-AUDIO-216-01.

### Verified source anchors

- `src/game/voiceEngine.ts` is 1,368 lines: the `voiceEngine` singleton at :1315, `speak()` :869, `unlock()` :841, `isMuted()` :738-739, the mute bridge :1361-1363, `getVoiceDiagnostics()` :1318, 8 casting profiles via `VOICE_CASTINGS` :87, the `VoiceServerAdapter` seam :463.
- `src/game/audio.ts` is 921 lines: muted default :43, `isMuted` :61, `setMuted` :65-72, `toggleMute` :74-80, `onMuteChange` :87-93, `getContext` :146-185, `WorldCueKind` :13, `playWorldCue` :567, `setJungenDarknessDrone` :197, `setJungenMurmur` :306, `playJungenCue` :849.
- `src/game/worldAudio.ts` is 59 lines: `worldZoneFor` :24-32 (six zones), `nextZoneCue` :35-38, `examinatorSting` :45-58.
- `src/game/musicEngine.ts`: `MUSIC_MOODS` :46 (nine moods), world3d is Vigil of Ash with ambience 0.34 at :98-106, Cruor at :73-80, the ambience scheduler at :492-496, `setMuted` :309.
- `src/game/arenaAudio.ts` is 2,570 lines and exports 70 `ARENA_SFX_CUES` (array at :130); `src/game/arenaActorAudio.ts` is 349 lines with 21 pre-rendered actor cues; `src/game/missionAudio.ts` is 404 lines.
- `src/components/VettingSpeechOverlay.tsx` is 518 lines (props at :6); `src/App.tsx` is 5,812 lines with 292 `audioEngine.` call sites. Other callers: `ImperiumWorld3DView.tsx` 10, `WorldRitesPanel.tsx` 5, `PolityView.tsx` 2, and one each in `DeedCinematic3D.tsx`, `DomusCeremony3D.tsx`, `EugenicsExperiment3D.tsx`.

### Commands run (read-only)

```text
$ git rev-parse --short HEAD
5c90f73
$ git diff --name-only 58bfaa8..HEAD | wc -l
110
$ git diff --stat 58bfaa8..HEAD -- src/game/audio.ts src/game/voiceEngine.ts src/game/worldAudio.ts \
    src/game/musicEngine.ts src/game/jungenAudio.ts src/game/jungenMurmur.ts src/game/arenaAudio.ts \
    src/game/arenaActorAudio.ts src/game/missionAudio.ts src/components/VettingSpeechOverlay.tsx
(no output — no audio change since Wave 206)
$ ./node_modules/.bin/tsx --test src/game/audioEngine.test.ts src/game/jungenAudio.test.ts \
    src/game/jungenAudio132.test.ts src/game/jungenAudio133.test.ts src/game/arenaAudio.test.ts \
    src/game/arenaActorAudio.test.ts src/game/worldAudio.test.ts src/game/voiceEngine.test.ts \
    src/game/missionAudio.test.ts
✔ 9 files, 134 cases; tests 9 · pass 9 · fail 0 · cancelled 0 · skipped 0 (about 720 ms)
  arenaActorAudio 9, arenaAudio 28, audioEngine 9, jungenAudio 26, jungenAudio132 10,
  jungenAudio133 8, missionAudio 22, voiceEngine 20, worldAudio 2
$ grep -rn voiceEngine src --include='*.ts' --include='*.tsx' | cut -d: -f1 | sort | uniq -c
  1 src/game/chanceryStory.test.ts
 13 src/game/voiceEngine.test.ts
 10 src/game/voiceEngine.ts
  2 src/game/worldFirstOnboarding.test.ts
$ ... | grep -v src/game/voiceEngine.ts | grep -v '.test.' | wc -l
0
$ grep -rn localStorage src/App.tsx | grep -i 'mut\|volum\|audio'
(no lines)
$ grep -c volume src/App.tsx
0
```

- Not run: browser/E2E, a listening test, `musicEngine.test.ts`, `voiceProse.test.ts`. The numbers above are unit-test results and source readings only.
- The current art-direction path is `docs/dev/civic-art-direction.md`; `docs/civic-art-direction.md` does not exist (a Wave 206 misfile not to repeat).

### Still wired after Waves 207–215

- `src/App.tsx:1062-1063` — the seizure sting still fires from `jungenSeizureCuesIn(campaign, next)`, after the ledger moves.
- `src/components/ImperiumWorld3DView.tsx:1680-1681` — `setJungenMurmur(selectedEntityId === 'entity_jungen_umbra')`, with cleanup.
- `src/components/PolityView.tsx:797-799` — `setJungenDarknessDrone(...)` and unmount cleanup.

## What closed since Wave 206 (checked; not re-reported)

- Waves 207–215 closed only the Junge seizure / Zersetzung track: mirror-archive bond break, cycle digest note, stranger fallback, symmetric attempt cap. README rows 206–215 and `docs/gamedev-team/wave-215/00-synthesis.md` carry no audio item.
- Verify: the 110-path diff `58bfaa8..HEAD` contains no audio source or audio test; `git diff --stat` over the audio paths returned nothing. `src/game/audio.ts`, `voiceEngine.ts`, `worldAudio.ts`, `musicEngine.ts`, `jungenAudio.ts`, `jungenMurmur.ts`, `arenaAudio.ts`, `arenaActorAudio.ts`, `missionAudio.ts` and `VettingSpeechOverlay.tsx` are untouched.
- So nothing from Wave 206's A-01/A-02/A-03 is filed as new: all three are re-checked below against the current tree and all three still hold.
- The only audio-adjacent line in the 207–215 track is the still-live seizure cue at `src/App.tsx:1062-1063`; it reads the same `jungenSeizureCuesIn(campaign, next)` predicate and plays `jungen_seizure` after the ledger moves.

## What is strong (keep)

| Signal | Anchor | State at 5c90f73 |
| --- | --- | --- |
| Score | `src/game/musicEngine.ts:46` | 9 moods, procedural, mood-adaptive (Vigil of Ash for world3d) |
| Crowd / ambience | `src/game/musicEngine.ts:492-496` | ambience bed; crowdSwell step 0, ironClank 62% / 30% later |
| Arena SFX | `src/game/arenaAudio.ts:130` | 70 cue definitions, 28 passing cases |
| World cue bus | `src/game/audio.ts:567` | ground_click, footstep, landmark, zone, examinator, madchen_yard; driven from `ImperiumWorld3DView.tsx:8621`, :9354, :9361, :9377 |
| Jungen sound | `ImperiumWorld3DView.tsx:1680`; `PolityView.tsx:797` | murmur and darkness drone wired, both with cleanup |
| Mute bridge | `src/game/voiceEngine.ts:1361-1363` | `audioEngine` mute stops an in-flight voice; `speak()` refuses while muted (`src/game/voiceEngine.ts:869-876`) |
| Coverage | audio fleet | 9 files, 134 cases, 0 failures in about 720 ms |

## Findings

| ID | Severity | Evidence file:line or command output | Impact / repro | Recommended fix |
| --- | --- | --- | --- | --- |
| A-01 | P1 | `src/game/voiceEngine.ts:1315`; grep → 0 non-test `voiceEngine` refs; pins at `src/game/worldFirstOnboarding.test.ts:120-122`; `docs/dev/civic-art-direction.md:671` | Answer the four Gate inquiries: the question and duel call stay text only; `speechSynthesis` is never invoked. 8 castings and 20 passing cases idle. | Wire `voiceEngine.speak(text, { speaker: 'examinator' })` for the Trial question and verdict; `voiceEngine.unlock()` on the first gesture; invert the absence pins. Scope: Examinator-III only. |
| A-02 | P2 | `src/game/worldAudio.ts:35-38`; `src/game/musicEngine.ts:105` (0.34 world3d bed) | `nextZoneCue` returns only the changed zone id; one chord per zone change, no zone-specific bed — all six zones share the single world3d ambience. | Add a per-zone ambience loop keyed by `worldZoneFor` (`src/game/worldAudio.ts:24-32`), crossfaded by `nextZoneCue`, obeying mute and ducking under speech. |
| A-03 | P2 | `src/game/arenaActorAudio.ts:35` (21 pre-rendered actor cues); the only speak/voice matches are comments | Arena actors have 21 AAC samples but no spoken word; the hero's voice is a synth motif. | Defer: only a doctrine-safe speaker (Examinator-III) could go through `voiceEngine`; keep the silent-cast rule. |
| A-04 | P2 | `src/App.tsx:687` (`useState(false)`); `src/App.tsx:2982`; `src/game/audio.ts:43`; no localStorage hit; `grep -c volume src/App.tsx` → 0 | Press M (`src/App.tsx:2353-2354`) or the ♪ button to mute, reload: audio returns on the first gesture because state resets to false. No volume slider exists as a fallback. | Persist a boolean (e.g. `localStorage['lex-audio-muted']`) on toggle; read it before the first-gesture effect at `src/App.tsx:698-711`; restore `audioEngine` and `musicEngine` mute state. |

### A-01 detail — the tested engine nobody calls

- `src/game/voiceEngine.ts:1315` exports the `voiceEngine` singleton; `speak()` is at :869, `unlock()` at :841, the mute bridge at :1361-1363, `isMuted()` at :738-739. The file is 1,368 lines and its test file passes 20 cases.
- The app side is explicitly pinned off. `src/game/worldFirstOnboarding.test.ts:120` asserts `app.includes('voiceEngine') === false` (the first gesture no longer primes speech); :121 asserts no `speaker: 'examinator'`; :122 asserts no voiceEngine in the overlay. `src/game/chanceryStory.test.ts:636` asserts `world.includes('voiceEngine') === false`; the same test asserts no `world3d-voice-dossier` Speak button.
- Docs are honest: `docs/dev/civic-art-direction.md:667` heads the section "Voices — the TTS engine, not wired"; :671 says "Not wired (retracted in Wave 102 ...)" and "zero non-test voiceEngine call sites in the app, so the cast is mute"; :120 records that the dossier has no ♪ Speak button. No doc claims a wiring the tree lacks.
- Repro: open the Gate with a vetting campaign, reach the Trial of Spirit, answer one inquiry. The question bubble appears as text only, `speechSynthesis` is never called, and `voiceEngine.getVoiceDiagnostics()` counters stay at zero.
- There is no server TTS endpoint; the VoiceServerAdapter seam (`src/game/voiceEngine.ts:463`) is inert. Nothing is claimed about it.

### A-04 detail — mute does not survive a reload

- `src/App.tsx:687` holds `const [muted, setMuted] = useState<boolean>(false);` — initial false, read from no storage. `grep -rn localStorage src/App.tsx | grep -i 'mut\|volum\|audio'` returns nothing, and the save types have no muted field.
- Both toggles mutate only React state plus `audioEngine`: the M key at `src/App.tsx:2353-2354` calls `audioEngine.toggleMute()` then `setMuted(nextMuted)`; the ♪ header button at `src/App.tsx:2982` does `setMuted(audioEngine.toggleMute())`.
- After reload the initial `muted=false` is pushed to `musicEngine.setMuted(muted)` in the first-gesture effect (`src/App.tsx:698-711`) and in the `[muted]` effect; `src/game/audio.ts:43` also defaults `private muted = false`.
- Consequence: a player who muted to stay quiet is unmuted by reload and gets audio at the first click. Fix note: reading storage in the state initializer is enough, because the one-shot gesture listener closes over the mount-time value.

## Severity reasoning and what would move the verdict

- **A-01 is P1** because the Trial of Spirit is the opening beat and Examinator-III is the one public speaker the art-direction spec names; 1,368 lines of tested TTS and 8 castings are idle. It is not P0: no crash, no data loss, and the game is fully playable on text.
- **A-02 / A-03 are P2**: the world already has a scored bed and the arena has a crowd murmur, so these are depth, not silence.
- **A-04 is P2**: a preference-reset bug. The mute works within a session; a reload flips it back. No volume slider exists as a workaround (`grep -c volume src/App.tsx` → 0).
- **What would move the verdict:** land W2-AUDIO-216-01 and the missing channel is restored → pass, grade A−. Then A-04 (cheap), then A-02. Until then the answer to the question is: score, crowd and SFX yes; TTS no.

### Open questions (not findings)

- Does the lead's real browser expose an en-GB `speechSynthesis` voice? `getInstalledVoices()` exists at `src/game/voiceEngine.ts:1349`; headless Chrome reports `voiceCount: 0`, so this needs a human browser check.
- Should the dossier ♪ Speak button return? `docs/dev/civic-art-direction.md:671` lists four call sites (unlock, question/duel, verdict, dossier Speak); this wave scopes only the Trial bubble.
- Delete or invert the absence pins? Recommend inverting to presence assertions, so a later refactor cannot silently drop speech again.

## Wave-2 task

### W2-AUDIO-216-01 — Let Examinator-III speak: wire voiceEngine to the Trial of Spirit bubble

**Goal.** Turn the tested-but-unused Web Speech TTS engine into the Gate's voice: when the Trial of Spirit question changes and when the verdict line appears in `VettingSpeechOverlay`, speak it as `examinator`; unlock speech on the first user gesture. Text stays on screen, wording does not change, and no other speaker is voiced.

**Files.**
- `src/components/VettingSpeechOverlay.tsx` — call `voiceEngine.speak(questionText, { speaker: 'examinator', priority: 'high' })` when the question is shown and for the verdict line; stop on unmount or close.
- `src/App.tsx` — call `voiceEngine.unlock()` in the existing first-gesture effect at `src/App.tsx:698-711`.
- `src/game/worldFirstOnboarding.test.ts:120-122` and `src/game/chanceryStory.test.ts:636` — invert the absence pins into presence assertions (voiceEngine in App and overlay, `speaker: 'examinator'` present).

**Acceptance.**
- `grep -n "voiceEngine.speak" src/components/VettingSpeechOverlay.tsx` and `grep -n "voiceEngine.unlock" src/App.tsx` each return a line.
- `./node_modules/.bin/tsx --test src/game/voiceEngine.test.ts src/game/worldFirstOnboarding.test.ts src/game/chanceryStory.test.ts` exits 0; `npm run lint` exits 0.
- Mute still wins: with `audioEngine` muted, `voiceEngine.speak` returns false (the existing voiceEngine test covers the bridge).
- Headless Chrome reports `voiceCount: 0`; assert the call path and diagnostics only, never audible speech.

**Out of scope.** A server TTS endpoint or the VoiceServerAdapter seam; the dossier ♪ Speak button; any other speaker (Markus, narrator, arena cast); A-02 per-zone ambience; A-03 arena speech; A-04 mute persistence; any doctrine, save, engine or wording change.

**Runner-up.** A-04 mute persistence is the smallest fix (one storage key, one initializer) but restores no missing capability; A-02 is the wider ambience work. Neither outranks the carried P1.

## Confidence

High on the tree facts and tests: read at HEAD 5c90f73, commands executed this session. **Unverified:** no browser or listening pass was run; "audible" claims rest on source plus previously recorded numeric renders, not on ears. Node speechSynthesis reports `voiceCount: 0` in headless Chrome, so TTS can only be verified by call path and diagnostics. Medium confidence that the Wave-2 wiring has no UI side effects: `VettingSpeechOverlay.tsx` is 518 lines and only its relevant slices were read. Unverified: the effect order inside the overlay (no prototype run).

Only file written is this report; no app/tests/git changes.
