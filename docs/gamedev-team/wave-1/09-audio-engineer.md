# Wave 1 — Audio Engineer Review

> **Seat:** Audio Engineer / Composer · **Wave:** 1, review only · **Date:** 2026-12-21
> **Question:** does the procedural audio deliver the brief — a hostile gothic / neo-Roman cyberpunk city, ink woodcut and iron, loud crowds, bloodlust and humiliation — and is it wired to the 3D world the player actually touches?

## Verdict

**Conditional pass — keep the arena engine, rebuild the mix and the world wiring.** `arenaAudio.ts` is the high-water mark and should be the template: 37 cues from pure recipe data, hard voice and cue caps, a compressor, crowd intensity from `stadiumFervor`, guarded no-ops, and 22 tests with a fake Web Audio graph. The two new moods are correctly selected and documented, and the battle call / verdict are wired at both `onAnswerVetting` entry points.

The hostile *city* the docs describe is not yet audible, though. `Vigil of Ash` and `Cruor` exist as config, but the director's gain staging puts the whole score roughly **−42 to −72 dBFS at source** — about 15 dB under one UI click and 24 dB under one arena cheer — with every pitched layer that clears −60 dBFS in the 69–208 Hz range, no Phrygian ♭2 in any chord and the same minor triad repeating all bar, all screen. `ImperiumWorld3DView` imports `audioEngine` and never calls it: click-to-walk, landmark jumps, district crossing and Examinator proximity are silent. The loudness, bloodlust and humiliation live almost entirely in the arena — and even there `crowd_boo`, `crowd_laugh` and `crowd_murmur` are unwired, and the Ludi Cursus (the humiliation lane) has no audio at all.

**One-line priority:** P0 = one shared bus + a real level; compose the modes (♭2, 4-bar progression, a motif); give the world its interaction cues. P1 = scheduler durability, crowd/humiliation coverage, arena hand-off. P2 = stereo/space, docs and synthesis tests.

## Evidence inspected

- `src/game/musicEngine.ts` (356 lines) — `MUSIC_MOODS` (9 moods), chord/choir/harp/drum synthesis, `crowdSwell`, `ironClank`, scheduler, `setMood`, gain staging.
- `src/game/audio.ts` (184 lines) — `playTone` chain, `playBattleCall`, `playVettingVerdict`, mute/context handling.
- `src/game/arenaAudio.ts` (1,733 lines) — cue catalog and recipes, `ARENA_AUDIO_LIMITS`, compressor/bus, ambience graph, cue player, facade, diagnostics.
- Wiring: `src/App.tsx` (music start/mute/mood 508–531; battle call 607–619; verdicts 2565–2568 and 3731–3735; arena unlock 1060), `src/components/CombatArena3D.tsx` (audio effects 1500–1569, 1572–1592; cue calls 2662 and 3050), `src/components/ImperiumWorld3DView.tsx` (unused import line 6; click 2641–2663; proximity 2855–2869; landmark 3015–3046; approach 3049–3061), `src/components/VettingSpeechOverlay.tsx` (186–208, no audio of its own), `src/components/BattleTransition.tsx` (visual only), `src/components/RaceTrack3D.tsx` (198–220, reaction text only, no audio import).
- Docs: `docs/civic-art-direction.md` §VI (218–240, audio coverage 260), `docs/arena-breeding-gambling.md` (sound cues & ambience 75; surge beat 148), `docs/artwork-gallery.md` §IX (346–375; `world3d` row at 365). Also `docs/gamedev-team/README.md`.
- Tests run: `musicEngine.test.ts` + `civicAtmosphere.test.ts` → **7/7 pass**; `arenaAudio.test.ts` → **22/22 pass**. No listening, no audio capture, no browser E2E.

## Current score map

| Surface | Engine → trigger | What actually sounds | State |
| :--- | :--- | :--- | :--- |
| Title — *Exordium* | `musicEngine`; `screen==='title'` (App 528) | A1 Phrygian, 44 BPM; same 4-note pad triad, one choir note, rare bell, 1 soft drum per bar | Acceptable bed; same harmony/mix limits |
| Polity, Council, Codex, Armory, Skills | `musicEngine`; `theater` | Same synth recipe; only root/tempo/layer weights differ | OK beds; 7 moods share one chord shape |
| **world3d — *Vigil of Ash*** | `musicEngine` (App 527–529); starts on first pointerdown/keydown (508–521) | C#2 Phrygian 62 BPM; sine triad 69–139 Hz, triangle "choir" 208 Hz, 5 sine drums/bar, band-passed noise 210→470→290 Hz + 3-tone clank | **Config right, inaudible; zero SFX; no space** |
| **combat — *Cruor*** | `musicEngine` + `playBattleCall` on theater change (App 607–619) | E2 Phrygian 92 BPM; same triad; 6 sine drums/bar; ambience 0.28 | Inaudible under its own mix; masked in shows; no duck |
| Arena show | `arenaAudio` in CombatArena3D 1500–1569, 2662, 3050 | 37-cue catalogue; 4-noise-bed crowd + 55 Hz drone; start/victory/defeat horn; cheer/gasp/cheer | **Loud, capped, compressed — best in class**; 3 crowd cues dead; mono; double sting |
| Ludi Cursus race | `RaceTrack3D` — no audio import | Global theatre mood only; `cursusCrowdReaction` (198–220) writes text only | **Silent** — the humiliation lane has no crowd |
| Trial of Spirit | App 2565–2568 (Polity) and 3731–3735 (overlay prop) | `playClick` + `playVettingVerdict(accepted)`; no approach, voice or room | Wired at both entries; dry and small |
| UI / tactical SFX | `audio.ts`; ~260 `play*` call lines | click 340→190 Hz, step, attack, combo (0.11+0.09+0.07+0.06), seal, coins, victory, defeat | Audible; no master, compressor or voice cap |
| Global mute | `audioEngine.toggleMute` → App `setMuted` → `musicEngine.setMuted`; arena listener | — | Works (M key + header button); mute not persisted; no volume |

## Findings

**F1 — [P0] The score is mixed 15–25 dB under its own sound effects, and its audible layers live only in the bass octaves.**
`musicEngine` gives the whole director one chain: `layer peak × padBus 0.5 × master 0.14` (169, 173). For world3d that is pad 0.0020 per note (−54 dBFS; four ≈ 0.008, −42), choir 0.0013 (−57), drums 0.0018 (−55), crowd swell 0.0020 (−54), bell 0.0007 (−63), harp 0.00025 (−72), clank 0.00026 (−72). Contrast `audio.ts`: `playClick` peak 0.05 (−26 dBFS) straight to `destination` (107); arena `crowd_cheer` peak 0.2 × 0.9 × 0.75 × 0.85 ≈ 0.115 (−19 dBFS) before its compressor. One click is ~6× a whole Vigil chord, a cheer ~14×. Every pitched layer that clears −60 dBFS sits in 69–208 Hz (root 69.3, pad top 138.6, choir 207.7), with drums 42–120 Hz and the crowd noise band at 210–470 Hz; phone speakers roll off below ~300 Hz, so the city score is effectively silent on mobile. In an arena show the crowd bed (ambience gain 0.11–0.30 × 0.85 master = 0.10–0.26; 0.175 at the 0.625 opening fervour) buries *Cruor* completely.

**F2 — [P0] "Phrygian" never sounds: the same minor triad repeats every bar, in every mood.**
The pad is `[root, root+scale[2], root+scale[4], root+12]` (245); in AEOLIAN, DORIAN and PHRYGIAN those degrees are always 0/3/7. The choir (253–254) is `scale[4]`, the fifth. The mode-defining **♭2 (`scale[1]`) never enters a chord**; only random harp/bell picks touch it, at −72 / −63 dBFS. There is no progression, no cadence and no motif: one chord for the whole screen; RNG is reseeded per step from `floor(time*1000)` (241), so random notes never repeat; `buildPattern` is exported but unused by the director. The "hostile" part is currently a label on a slow minor drone with a fixed 5-of-8 sine thump.

**F3 — [P0] The walkable city has zero interaction sound.**
`ImperiumWorld3DView.tsx:6` imports `audioEngine` and it is the only occurrence in the file. Ground click-to-walk (2641–2663) moves in silence; `jumpToLandmark` (3015–3046) snaps the camera in silence; there is no district/zone state; Examinator proximity (2854–2869) only flips `nearExaminator`; `approachExaminator` (3049–3061) is silent; the speech overlay has no sound. The primary play surface sounds identical in the forum, on the north bridge, at the Asylum or beside the Examinator — only the global mood. This is the largest gap against "sound wired to actual 3D interactions".

**F4 — [P1] Scheduler, visibility, resume and mood hand-off are fragile.**
`setInterval(90 ms)` with 0.35 s lookahead (192–194, 226–233): after a stall longer than 0.35 s (Chrome clamps background timers to ≥1 s) the `while` loop backfills every missed step with a past `when` — oscillators start immediately, a chord burst on return. There is no `visibilitychange` and no `ctx.resume()` in `musicEngine` (unlike `audio.ts` 74–80), so a suspended or interrupted context (iOS, OS audio, background) never restarts. `setMood` (215–221) cuts hard mid-bar, leaves `nextStepTime` on the old tempo for one step, and 5.0–6.4 s choir/pad tails ring across the seam. No ducking hook exists.

**F5 — [P1] Loud crowds, bloodlust and humiliation are under-wired.**
`crowd_boo`, `crowd_laugh` and `crowd_murmur` exist in the catalogue and recipes but have **no non-test call site**; `playArenaCrowd` is only called for victory/defeat (1530), surge cheer (1550) and a fallen unit's cheer/gasp (3050). So humiliation gear, farce, a bored mob and a boo-able mercy never answer vocally, and `crowd_gasp` is only death. `RaceTrack3D` — the lane scored by Hilarity, Comedy and Humiliation — imports no audio: `cursusCrowdReaction` (198–220) returns boo/gasp/cheer/laugh/silence and only sets text; the track has no ambience or horn.

**F6 — [P1] Arena entry plays two war calls, and no layer ducks for another.**
Every non-combat → combat makes App call `playBattleCall()` (607–619). For an arena show, `CombatArena3D` also calls `playArenaHorn('start')` on its first live frame (1506) while the 1.08 s `BattleTransition` is on screen — so call, horn, crowd bed and *Cruor* all land in the same second. There is no hand-off between `audioEngine`, `musicEngine` and `arenaAudio`, no shared context or duck, so the stinger fight is guaranteed.

**F7 — [P1] `audio.ts` has no master, limiter or voice cap; ~260 call sites are unmanaged.**
`playTone` wires each gain directly to `ctx.destination` (107); `playComboDetonation` sums ≈ 0.33 peak across four overlapping voices, `playBattleCall` ≈ 0.24. Rapid clicks or a battle call over a seal can clip; per-call levels are absolute. `musicEngine` opens a **second AudioContext** (162–167) alongside `audioEngine`'s, so no single bus can mute, duck or limit — the shared mute only works because both happen to be toggled from App.

**F8 — [P2] No spatial staging anywhere.**
No `StereoPannerNode`, `PannerNode` or `ConvolverNode` anywhere in `musicEngine.ts`, `audio.ts` or `arenaAudio.ts`; all four arena crowd beds feed one mono sum (1300–1345), so the thousand-strong mob is a centred wall whichever camera preset is chosen. The only "room" is a 0.32 s feedback delay (177–189). Nothing in the world pans by click position, landmark, camera or distance.

**F9 — [P2] Docs and tests: the soundtrack table is stale; tests assert config, not sound.**
`docs/artwork-gallery.md:365` still lists `world3d` as **Orbis**, Aeolian, `36` (C2), `52 BPM`, layers 0.50/0.35/0.30/0.20/0.25 — contradicting the live code and `docs/civic-art-direction.md` (Vigil of Ash, Phrygian, 37, 62 BPM, ambience 0.34); it is rendered in-game. The same section's signal-chain note still describes only the bell as reaching the delay, while 188–189 now sends the whole padBus. `musicEngine.test.ts` (47 lines, 4 tests) checks scale length, tempo bounds, pattern length, root/tempo variety and the unused `buildPattern` — never `ambience`, chord content, `setMood`, scheduling or gain. `civicAtmosphere.test.ts` (3 tests) is config plus source substrings (`private crowdSwell(`, `audioEngine.playBattleCall()`). `arenaAudio.test.ts` is the good model: 22 tests / 965 lines with a fake Web Audio graph for gain scaling, mute, caps, teardown and throwing constructors.

## Recommendations

**P0 — do these first (all are in the Wave-2 task below)**
1. **One bus, one context, a real level.** Let `audioEngine` own the only `AudioContext` plus master `DynamicsCompressorNode` (threshold −16 dB, knee 12, ratio 5, attack 0.004, release 0.25) and `music` / `sfx` sub-buses; `musicEngine.start()` takes that context. Rebalance with recipe R1/R2 gains; target world3d RMS **−24…−20 dBFS** with peaks ≤ −9, SFX peaks −12…−6, arena ~6 dB hotter. Add an `AnalyserNode` debug probe and add mid-band content (reed/brass 150–600 Hz, formant choir 600–1500 Hz, bell/clank 1–3 kHz) — loudness is not just gain on a sub.
2. **Compose the modes.** Add `chords` (4 bars), a fixed `motif` and a 16-step percussion table to `MoodConfig`; write C# Phrygian for world3d and E Phrygian for combat (R1, R2); make `scale[1]` a chord tone; replace the 120→42 Hz sine-only drum with a two/three-timbre groove (limp 3+3+2) plus fills. Keep 9 moods; add a `setTension(0..1)` scalar rather than new tracks.
3. **World cue bus.** Add `playWorldCue(kind, {pan})` and a pure `worldZoneFor(x, z)`; wire the four existing sites in `ImperiumWorld3DView` (R3, integration table).

**P1 — same wave if cheap, otherwise next**
4. **Scheduler durability, cross-fade, ducking** (R5): resync after stalls, `visibilitychange` suspend/resume, `ctx.resume()` on gesture, bar-quantised 0.6 s mood fade, `duckMusic()` used by battle call, verdict and arena horns.
5. **Crowd & humiliation coverage** (R4): wire `crowd_boo/laugh/murmur` from `crowdVerdict(crowd)` and comical/humiliation events; map `cursusCrowdReaction.kind` → `playArenaCrowd`; add race ambience + start horn + finish fanfare/drone. Upgrade the crowd bed from wind to vocal formants + syllables + stereo.
6. **Arena hand-off:** suppress `App`'s battle call when `combatRef.current?.arenaShow` is truthy; start the war horn after `BattleTransition` finishes (or +1.0 s); duck music 0.3 for 0.9 s around start/victory/defeat.
7. **Weight for the signature cues:** add noise whoosh + sub thump + formant cluster to `playBattleCall`, bell partials + gate thud to the verdict, both through the shared bus with a short duck (R5b).

**P2**
8. **Space without assets:** stereo world cue panning, two decorrelated crowd halves at ±0.55 (18–25 ms offset), one synthesized 1.6 s noise-IR `ConvolverNode` on the music send; optional `PannerNode` for the Examinator.
9. **Docs & tests:** fix `artwork-gallery.md:365` and the signal-chain note; add pure tests for chord tables, zone lookup and scheduler resync; assert `ambience` in `musicEngine.test.ts`.
10. **Persist mute and offer a 3-step volume** in `localStorage`; no new audio files, no new network, no new moods.

### Integration points (existing lines, no invented APIs)

| Site | Event | Proposed |
| :--- | :--- | :--- |
| `ImperiumWorld3DView.tsx:2641–2663` `onCanvasClick` | ground click accepted (after targets set) | `playWorldCue('ground_click', { pan: pointer.x })`, min gap 60 ms |
| same file rAF ≈2845–2850 | `step.moving` | footstep every 0.40 s; alternate pan ±0.12; gain by speed |
| `jumpToLandmark` 3015–3046 | any landmark button | `playWorldCue('landmark')` before the camera set |
| rAF after position update ≈2846 | `worldZoneFor(x,z)` changes | `playWorldCue('zone', { zone })`; forum gong / civic choir / asylum whisper |
| rAF 2855–2869 | `nextNearExaminator` false↔true | `playWorldCue('examinator_attention')`; hysteresis 4.4 in / 5.4 out; ≥1.5 s gap |
| `CombatArena3D.tsx:1500–1510` | first live show frame | horn + ambience moved after the transition; App call skipped when `arenaShow` |
| `CombatArena3D.tsx:1521–1534`, 3050 | victory / defeat / fall | keep; add `crowd_laugh` / `crowd_boo` from humour, `crowd_gasp` on heavy hits |
| `CombatArena3D.tsx:1572–1592` | ledger growth | already `playArenaIntervention`; add a laugh when the ledger line is comical |
| `RaceTrack3D.tsx:198–220` | `cursusCrowdReaction` computed | map kind → `playArenaCrowd` (silence→murmur); ambience on mount; horn at gate; fanfare/drone at finish |
| `VettingSpeechOverlay.tsx:186–208` | `handleAnswer` via `onAnswerVetting` | already covered by App click+verdict — do **not** fire a second verdict cue |

## Synthesis recipes

All values are **starting points for the shared bus** (music bus ≈ 0.55 → compressor per F1/R5); verify with an `AnalyserNode` RMS/peak probe and tune by ear. No new assets.

### R1 — *Vigil of Ash* v2 · world3d · C# Phrygian, root 37 (69.30 Hz), 62 BPM · 4-bar loop 15.48 s

```
chords (semitone offsets from root, one per bar):  [0,1,7,12]  [1,5,8,13]  [0,3,7,12]  [10,13,17,22]
                                                   i(add ♭2)   ♭II          i           ♭vii → i
motif (bar 2 & 4, 0.55 s notes):                   0, 1, 7, 8, 7, 1       (C# D G# A G# D)
16-step percussion (16th = 0.242 s):  low tom 0,3,6,8,11,14 (3+3+2 limp) · skin 4,7,12,15 · chain step 10, bars 2&4
```

- **Pad** (peak 0.035/note, 4 notes): 2 saws/note detuned ±5 c → shared lowpass Q 0.8, cutoff 420→820 Hz over 1.1 s → 520 Hz; attack 0.5 s, hold 2.2 s, release 0.9 s. The ♭2 (D = 73.42 Hz) is in bar 1 as a permanent rub; the Neapolitan bar is the gothic lift.
- **Reed / low brass** (optional extra layer, 0.045): saw + square an octave up → lowpass 620 Hz; doubles the motif at the octave. Drop it if pad + choir already carry the phrase.
- **Choir** (0.055): 2 triangles detuned ±7 c, 5 Hz vibrato (±6 c), parallel bandpass 620 Hz Q 2.0 + 1250 Hz Q 3.0 (−10 dB), on scale[1] and scale[4] (D, G#); attack 1.3 s, 4.0 s decay. This is what turns a triangle blip into a throat.
- **Harp / bell:** harp = fixed plucked triangle (0.5 s, peak 0.035) playing the motif — no per-step RNG. Bell once per 4 bars: partials 277 Hz × [1, 2.01, 2.76, 5.4] decaying 4 s, peak 0.045.
- **Drums:** low tom 72→44 Hz sine, 0.28 s, accent 0.12 / normal 0.07; skin tick = bandpass noise 500–900 Hz Q 1.1, 25 ms, 0.045; chain = see R4, 0.05.
- **Crowd breath (2-bar, not every bar):** pink noise → bandpass Q 1.2, 190→480→260 Hz over 4.8 s, parallel band 900–1500 Hz Q 2.5 at −8 dB; 4.5 Hz tremolo depth 0.25; 0.0001→0.10 over 1.3 s → 0.055 → 0.0001 at 5.6 s; two decorrelated copies panned ±0.45.
- **Bus:** worst-case layer sum ≈ 0.5 → musicBus 0.55 → shared compressor. Target RMS −24 ± 2 dBFS, peaks ≤ −9 dBFS.

### R2 — *Cruor* v2 · combat · E Phrygian, root 40 (82.41 Hz), 92 BPM · bar 2.61 s, 16th 0.163 s

- **Chords/bar:** `[0,3,7] → [1,5,8] → [10,13,17] → [0,3,7]` (i–♭II–♭vii–i); add a **F3+B3 tritone stab** (saw, 120 ms, lowpass 1500 Hz, 0.06) on the last beat of bars 2 and 4. Shorten pad release to 2.8 s so the 6.4 s tail no longer bleeds 17% into the next bar.
- **16th ostinato:** saw at E2, gated `[1,0,1,1,0,1,0,1,1,0,1,1,0,1,0,0]`, accents 1.0 / 0.55, per-note lowpass 900→280 Hz, peak 0.05. This is the "relentless" engine; the old `[1,0,1,1,1,0,1,1]` 8-grid leaves no room for ghosts or fills.
- **Drums:** kick 72→42 Hz, 0.14 on `0,3,6,8,11,14`; snare/anvil (bandpass 2.3 kHz Q 1.5 + square 1.6 kHz, 80 ms) 0.08 on `4,12`; ghost 0.045 on `2,7,10,15`; 16th fill on 13–15 every 4th bar (crescendo 0.04→0.09).
- **Choir / crowd:** F–B semitone cluster 0.4 s stabs on downbeats through the R1 formant filter, 0.06; crowd roar band 0.05 with 3 Hz tremolo; ambience 0.28 (keep).
- **`setTension(t)` 0..1:** t ≥ 0.7 adds the tritone to every bar and doubles kick density; no new mood. Use for low HP / 2× arena speed / surge.

### R3 — World3D field cues (`audio.ts`; peaks at the sfx bus; all optionally panned by pointer/NDC)

| Cue | Recipe (starting values) |
| :--- | :--- |
| `ground_click` | bandpass 1.2 kHz Q 1.6 noise 40 ms 0.05 + sine 180→90 Hz 60 ms 0.04; pan = pointer.x; gap ≥ 60 ms |
| `footstep` | sine 95→60 Hz 60 ms 0.035 + lowpass 480→240 Hz noise 50 ms 0.05; 0.40 s cadence, pan ±0.12 alternating |
| `landmark` | saw 180→60 Hz 0.4 s, lowpass 700→180 Hz, 0.06; BP noise 300→1600→500 Hz 0.45 s, 0.06; bell 277 Hz + 3 partials, 0.6 s, 0.045 |
| `zone: forum` | gong: sine 110 Hz, partials ×2.4 / ×3.1, 1.2 s, 0.05 |
| `zone: civic_quarter` | choir cluster C#4/E4/G#4 → bandpass 700 Hz Q 2, attack 0.25 s, 1.2 s, 0.045 |
| `zone: asylum_isle` | pink noise BP 1400 Hz Q 6, 0.4 Hz tremolo, 1.4 s, 0.035 + detuned sine 233 Hz |
| `examinator_attention` | saw D2 (73.4) + D#2 (77.8) semitone 0.5 s LP 500 Hz, 0.05 + bell 554 Hz 0.5 s 0.04; hysteresis 4.4/5.4; ≥1.5 s gap; not the verdict |

Boundaries for the pure `worldZoneFor(x,z)`: civic island centre `z=-16.2`; bridge `z≈-14…-8`; asylum centre `(21.5, 2.0)`; main island radius ≈15 around `(0,1)`; default `forum` (scale from `ImperiumWorld3DView` ground geometry 1012–1041). Unknown points fall back to `forum`, never throw.

### R4 — Crowd + iron (shared by arena and world; upgrade `buildAmbience`)

- Keep the 4 beds (1278–1282) but split into two stereo halves: L = offsets as now, R = offset +0.37 and a 23 ms delay; pan −0.55 / +0.55.
- **Voice formants:** pink noise → parallel BP 620 Hz Q 4 and 1320 Hz Q 5 (−6 dB), 0.11; slow 0.13 Hz LFO 0.08; 4–6 Hz "syllable" bumps (scheduled 70 ms ramps or a 4.5 Hz LFO at 0.3 depth) to turn wind into throats.
- **Bloodlust curve:** `ambienceGain = 0.05 + 0.25 × intensity^1.6` (calm is quieter; caps at the existing 0.30); add a *baying* layer, BP 850 Hz Q 1.4 on white noise, gain 0.16 × intensity² with a 0.5 Hz swell; keep the 55 Hz drone at 0.045. Surge: ramp +0.10 for 0.25 s, decay 4 s.
- **Iron clank:** 3 inharmonic partials 1320 / 1890 / 2650 Hz (BP Q 6, 0.28 s exp decay) + highpass 3500 Hz noise burst 30 ms; 0.05–0.08, pan ±0.65, random every 3–8 s; lower in the bowl (gate tunnels), regular near the bridge.
- **Humiliation wiring (no new recipes):** `crowdVerdict` Bored/Restless → `crowd_murmur`/`crowd_boo` (≥6 s gap); comical/humiliation event or `cursusCrowdReaction.kind === 'laugh'` → `crowd_laugh`; casualty or house fall → `crowd_gasp`; Cursus `boo`→`crowd_boo`, `cheer`→`crowd_cheer`, `silence`→`crowd_murmur`; Cursus start → `war_horn` + ambience, finish → `victory_fanfare`/`defeat_drone` + cheer/gasp.

### R5 — Scheduler, transitions, ducking, space

- **One context:** `musicEngine.start()` calls `audioEngine.getAudioContext()` instead of `new AudioCtx` (162–167); `audioEngine` owns master compressor + `music`/`sfx` sub-buses.
- **Scheduler:** 25 ms interval, 0.12 s lookahead; before the loop: `if (nextStepTime < ctx.currentTime - 0.05) { nextStepTime = ctx.currentTime + 0.06; stepIndex = 0; }` — never schedule in the past. `visibilitychange`: hidden → fade + `ctx.suspend()`; visible → `ctx.resume()` + resync; `start()` and a one-shot pointerdown/keydown call `ctx.resume()` when suspended.
- **Mood hand-off:** set `pendingMood`; swap on the next `stepIndex === 0`; fade music bus with `setTargetAtTime(0, now, 0.08)` for 0.25 s, apply, ramp to target over 0.7 s (a per-mood bus would allow a true 0.8 s crossfade).
- **Ducking:** `duckMusic(level, holdMs, releaseMs)` on the music bus — 0.3 for 0.9 s on battle call / arena horn, 0.5 for 0.45 s on verdict, 0.5 for 0.5 s on landmark; `setTargetAtTime`.
- **Space:** one `ConvolverNode` with a synthesized 1.6 s stereo decaying-noise IR (independent L/R noise, exp decay, lowpass 2.5 kHz): send 0.22 from music, 0.12 from sfx; keeps/replaces the 0.32 s feedback delay (177–189). `StereoPanner` on world cues; two stereo crowd halves. Total cost: ~1.6 s × 2 ch buffer, 2 panners, ~8 LFOs — no samples, no network.
- **Signature cues:** `playBattleCall` + bandpass noise 400→3600 Hz 0.45 s (0.08), sub sine 55→30 Hz 0.25 s (0.14), semitone choir cluster; `playVettingVerdict` accepted adds bell partials (587.33 / 880 Hz) + 73.4 Hz seal thud, refused keeps 146.83/155.56 and adds a lowpass-300 Hz gate slam. Both duck the score for 0.4–0.9 s.

## Wave-2 task

### W2-AUDIO-01 — "Make the city heard": audible *Vigil of Ash* + world3d interaction bus (P0)

**Goal:** after this task, walking, clicking, jumping the landmarks, crossing a district and approaching the Examinator are all audible, and *Vigil of Ash* / *Cruor* are measurable, mode-defining scores rather than a −50 dBFS sine drone. No new assets, no new contexts.

**Files (≈250–350 LOC + tests):**
1. `src/game/audio.ts` — single AudioContext + master compressor + `music`/`sfx` buses; `duckMusic()`; `playWorldCue(kind, {pan})` (R3); rebalance battle call/verdict (R5b).
2. `src/game/musicEngine.ts` — take the shared context; new gain staging; `chords`/`motif`/16-step percussion for world3d and combat (R1/R2); scheduler resync + visibility + resume (R5); quantised mood fade.
3. `src/game/worldAudio.ts` (new, pure) — `worldZoneFor(x,z)`, `nextZoneCue(prev, next)`, `examinatorSting(near, prev, hysteresis)`; no Web Audio imports.
4. `src/components/ImperiumWorld3DView.tsx` — use the unused `audioEngine` import at the existing sites: ground click, footstep cadence, `jumpToLandmark`, zone change, Examinator proximity; remove the dead import only if it is replaced.
5. Tests: `src/game/worldAudio.test.ts` (new) + extend `musicEngine.test.ts` (chords contain ♭2, 4-bar length, motif/pattern bounds) — keep `civicAtmosphere.test.ts` tokens alive (`private crowdSwell(`, `private ironClank(`, `audioEngine.playBattleCall()`, `audioEngine.playVettingVerdict(result.accepted)`, `VETTING_AGENT_INTERACT_RADIUS = 4.4`, `nearExaminatorRef.current = nextNearExaminator`) or update it in the same change.

**Acceptance:**
- Through an `AnalyserNode` (or `OfflineAudioContext` probe), a world3d bar has RMS ≥ −28 dBFS and peak ≤ −9 dBFS; at least one pad voice per 4-bar phrase is `scale[1]` (♭2); the 16-step pattern is 3+3+2 and bar 4 has a fill.
- A simulated 3 s scheduler stall schedules **nothing in the past**; after `visibilitychange` hidden→visible the next step is ≥ `currentTime + 0.05`; a suspended context resumes on the next gesture.
- Interaction: every ground click / landmark jump / zone crossing / first Examinator entry is audible, ≤ 4 cues/s; standing inside the 4.4 radius does not retrigger; outside 5.4 re-arms; leaving the city and returning retriggers the zone.
- Exactly **one** AudioContext exists for music + SFX; the `M` / header mute silences both; arena cues and their 22 tests are unchanged; `npm run lint` clean; `musicEngine`, `civicAtmosphere`, `arenaAudio`, `worldAudio` tests green.
- Manual: desktop Chrome + iOS Safari (or mobile emulation) — first tap starts music, background/foreground does not burst, phone speaker still carries the melody/choir.

**Out of scope for this task (next wave, listed P1):** crowd cue wiring / Cursus audio / stereo crowd bed (R4), arena entry hand-off, convolver reverb. **Runner-up if a second audio slot opens:** wire `cursusCrowdReaction` → `playArenaCrowd` and add race ambience/horn in `RaceTrack3D.tsx` + `arenaAudio` (one file + one call site, immediately closes the humiliation gap).

## Confidence

- **High** — wiring gaps (F3, F5, F6), gain arithmetic (F1), doc drift (F9), test counts and pass status: read directly from source and reran both focused suites (7/7 and 22/22).
- **Medium** — perceptual calls: "inaudible", "static", "bass-only", "stadium wall" are inferred from gain staging and frequency content, not from listening or an AnalyserNode capture; exact timbres and gains in R1–R5 are starting points to tune by ear.
- **Unverified** — real-device autoplay/interruption behaviour (iOS Safari, Android Chrome, background/foreground), actual post-device dBFS, and whether the proposed progressions feel right in play; no listening test, audio capture or E2E was run.
- **Read-only:** I changed no app code, tests, other docs or git; the only file written is this report (`docs/gamedev-team/wave-1/09-audio-engineer.md`); task-15 is completed.
