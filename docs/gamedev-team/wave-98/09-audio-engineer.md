# Wave 98 — Audio Engineer Review

Seat 09 · Audio Engineer. Snapshot read 2026-12-24 06:38–06:47 +01:00 at HEAD `e14e93d985c545f7b36413e2498ce67b5a6373d0` (committed 2026-12-24 05:38:57 +01:00). The worktree is dirty and the audio bytes reviewed include an uncommitted peer stream — `src/game/musicEngine.ts` (+331/−62), `src/game/arenaAudio.ts` (145 changed lines), `src/game/audio.ts` (21 changed lines), `src/components/CombatArena3D.tsx` (7 changed lines) — measured with `git diff` at read time; nothing was reverted. Everything below is the bytes present 06:38–06:47 +01:00.

## Verdict

**PASS on W2-AUDIO-16 — the finisher is scored honestly and stays inside its budget. PASS WITH FINDINGS on the walkable city — it is audible, but every district shares one continuous bed and the stereo option is accepted then thrown away.**

- **Arena cue fleet.** `ARENA_SFX_CUES` 49 ↔ `ARENA_SFX_RECIPES` 49, no missing, extra or duplicate id. Measured extremes: 11 layers (`crowd_laugh`), longest recipe 2.00 s / 2,250 ms advertised (`defeat_drone`), largest layer gain 0.26 (`combo_boom`). `ARENA_AUDIO_LIMITS` unchanged: `maxActiveVoices 40`, `maxConcurrentCues 10`, `priorityCueHeadroom 4`, `defaultMinGapMs 70`, `masterGain 0.85`, `layerScale 0.75`.
- **Finisher timeline matches the scheduler.** For all six styles and for humiliation, `finisherSoundTimeline` equals what `CombatArena3D` plays. Imperial (s = 722): gasp@0, riser@362, contact@722/740/758, apex@762, hush@962, fall@1182, clatter@1202, sting@1342 = 722 + 620 (`src/game/arenaFinisher.ts:355–370`). `beast` has no clatter; the sting is beat `strikeDelay + 0.62`; `attackStart` resolves to 0.05 s for every style (skinned lead = s − 0.05), so the riser lands at s − 360 and its delay after the attack-start beat is 240–312 ms (imperial 312 ms). Every delay handed to `playArenaCue` is 480 ms or less, under the 500 ms clamp.
- **Voice budget measured, not assumed.** Recomputing live voices from the scheduled timelines: worst case 30/40, and the adversarial style is carnifex because `brazier_swell` contributes 8 layers at the strike. The per-source counters (`src/game/arenaAudio.ts:1380`, `:1440`, `:1806`) — not the advertised durations — enforce the 40 cap.
- **Measured fatality peaks** (onset lists from the module probe; "riser" is the timeline entry at s − 360, scheduled at the attack beat):

| style | strike s (ms) | riser at (ms) | riser delay after attack beat (ms) | peak voices | peak at (ms) |
|---|---|---|---|---|---|
| imperial | 722 | 362 | 312 | 28 | 1,202 |
| vanguard | 626 | 266 | 216 | 22 | 1,246 |
| maedchen | 710 | 350 | 300 | 23 | 950 |
| carnifex | 710 | 350 | 300 | 30 | 1,330 |
| gladiator | 710 | 350 | 300 | 22 | 950 |
| beast | 650 | 290 | 240 | 18 | 1,270 |

- **Humiliation.** Same probe, every style: peak 21 voices, e.g. imperial s = 722 → gasp@0, riser@402, prop@722, laugh@782, razz@942, fall@1,182; no apex, hush, clatter or sting.
- **Mute and the ledger.** `arenaAudio` checks `audioEngine.isMuted()` at its entry points and subscribes to `onMuteChange`; the `recentCues` ring keeps 16 entries and recorded entries were observed in the mock; the 500 ms clamp and the 240 ms `crowd_hush` → `startedAt 10.245` pin pass. `PRIORITY_CUES` and `CUE_MUSIC_DUCK` (brass_sting 0.4 / 1000 / 500, crowd_apex 0.55 / 600 / 400, humiliation_razz 0.5 / 700 / 400) were re-checked in the current bytes, as were the arena ambience stop at the strike (`:4493`) and restart at resolve (`:4764`).
- **City.** The walkable world already calls `playWorldCue('footstep')` every 0.4 s while moving, `'zone'` on a zone change, `'landmark'`, `'examinator'` with hysteresis, `'madchen_yard'`, and `'ground_click'`; the score plays `world3d` ("Vigil of Ash", 62 BPM, 8th-note step 0.484 s, bar 3.871 s) with ambience 0.34 → `crowdSwell` every bar (3.5 s envelope, 0.085 × 0.34 = 0.0289 peak, then 0.06 × 0.34 = 0.0204 at 2.0 s) plus `ironClank` at step 5 (62%) and step 2 (30%).
- **So the city is audible** — footsteps, the zone chime, landmark / examinator / madchen_yard triggers and a continuous crowd/iron bed under "Vigil of Ash". But palace, asylum and amphitheatrum receive the identical continuous bed, and `pan` is discarded (A-98-02). That is the gap the Wave-2 task closes.
- **Findings.** Three, none above Medium: A-98-01 beast beat telemetry overstates the schedule, A-98-02 `pan` is dead, A-98-03 three `durationMs` values under-report their recipe tails. A-98-04 records what held; A-98-05 is the district-bed gap.
- **Dirty-tree caveat.** The uncommitted `musicEngine` rewrite is peer work in flight; the ambience trigger block, mood table, `setMood`, master gain and `duck` paths were read, the rest of that diff was not audited line by line. The committed docs still describe the committed audio only.

## Evidence inspected

- **Docs**
  - `docs/gamedev-team/wave-91/09-audio-engineer.md` (158 lines, NEEDS_WORK, the W2-AUDIO-16 spec — used as the yardstick for every "matches" claim).
  - `docs/gamedev-team/wave-97/08-lead-closeout.md`; `docs/gamedev-team/LEARNINGS.md` tail; `docs/gamedev-team/wave-98/*` (01–08, 10 present; 08-programmer read as the format model).
  - `docs/civic-art-direction.md` score section (~637–765 incl. the "Wave 96 — the finisher score" cue table and the ambience row); `docs/arena-breeding-gambling.md` audio lines ~75–76 and the surge beat at 149.
- **Arena source**
  - `src/game/arenaAudio.ts` — catalog (ids at :100–155), recipes, `ARENA_AUDIO_LIMITS`, `playArenaCue`, `playCueInternal` (mute check :1788, budget :1806, ledger :1809, `recentCues`), `scheduleToneLayer` (:1372–1450), `scheduleNoiseLayer`, `getArenaAudioDiagnostics`, facade `playArenaCrowd` → `arenaCueForCrowd` (:2017–2024), mute subscription :1840.
  - `src/game/arenaFinisher.ts` — `finisherSoundTimeline` :355–370 (apex at :362 `s + 40`, volume 0.95), `finisherImpactDelay`, `finisherSoundStyle`, `contactFraction`-based leads 92–98.
  - `src/components/CombatArena3D.tsx` — finisher effect 4026–4092 (`token = ++fatalityTokenRef.current` :4090), `attackStart`/`beat` 4399–4419, strike block 4479–4500, sting block 4616–4629, resolve block 4704–4768, cleanup :4770–4774, `arenaShowLive` :1675, `showSpeed` :2622, terminal-effect verdict guard :1949–1962.
  - `src/components/world3d/skinnedCastAnimation.ts` :91–97 (`skeletalAttackLeadSeconds`), :1140–1150 (timeScale / reduced-motion hold).
- **City source**
  - `src/game/worldAudio.ts` 1–59 — six zones, `worldZoneFor` coordinates, `nextZoneCue`, `examinatorSting` (4.4 / 5.4 hysteresis).
  - `src/game/audio.ts` — `playWorldCue` 249–338: `void opts.pan` :260, per-key gaps 0.32 / 0.06 / 0.28 s :255–258, cue bodies :265–336; `playTone` :149, `playFilteredTone` :178, `playNoise` :211 (gain ramps ~160–240); `playStep`/`playAttack` 428–448 (uncommitted richer layers); `onMusicDuck` consumer in `musicEngine.ts` tail.
  - `src/game/musicEngine.ts` — `MUSIC_MOODS.world3d` :98–107, public API `start` :214, `stop` :263, `setMuted` :309, `duck` :323, `releaseDuck` :347, `setMood` :383; `stepDur = 60 / tempoBpm / 2` :408/:420; ambience block :492–496; `crowdSwell` :518–540; `ironClank` :544–549; cached `noise(ctx)` buffer ~:507.
  - `src/components/ImperiumWorld3DView.tsx` — `lastWorldZone` :7676, ground click :7814 and :7839, loop :8528–8558 (footstep :8531, zone :8538, examinator :8554), landmark / mädchen :9049–9050.
  - `src/App.tsx` — autostart ~:593, first-gesture start 650–658, `setMood` :675, stop on unmount ~:678, mute toggles :2212 and :2841.
- **Tests and gates read**
  - `src/game/arenaAudio.test.ts` — layer bounds :105–122, W2 mock around 816–895, delay clamp, `recentCues` ring, `MockSourceNode.startedAt` ~:1103.
  - `src/game/arenaFinisher.test.ts` — beast beat list :155–157, no-clatter :173, `recipeEnd` :224–231, apex 1.06 s bound :265–268, sting liveness sum :273.
  - `src/game/worldAudio.test.ts` (2 cases), `src/game/musicEngine.test.ts` (`DuckContext` ~:238, 8 cases), `src/game/audioEngine.test.ts` (`FakeAudioContext` ~:93, 9 cases), `src/game/civicAtmosphere.test.ts` (5 cases).
  - E2E assertions: `tests/e2e/arena-fatality.mjs:264–267` (hero after-sting string), `tests/e2e/arena-humiliation.mjs:349–352` (humiliation string). No beast string exists in either.
- **Probes and commands (repo root, snapshot above)**
  - `/tmp/w98_audio_probe.ts` over the live module: 49 cues / 49 recipes, no bound flag, per-style onset lists and concurrent peaks (table above), per-cue layer sums.
  - `/tmp/w98_probe3.ts`: extremes (11 layers `crowd_laugh`, 2.00 s end / 2,250 ms `defeat_drone`, gain 0.26 `combo_boom`) and `ARENA_AUDIO_LIMITS`; catalog durations vs recipe tails for `coin_win`, `buff_chime`, `crowd_apex`.
  - `./node_modules/.bin/tsx --test src/game/arenaAudio.test.ts src/game/arenaFinisher.test.ts` → 2 files, 45 cases pass (28 + 17), ~579 ms.
  - `./node_modules/.bin/tsx --test src/game/worldAudio.test.ts src/game/musicEngine.test.ts` → 2 files, 10 cases pass (2 + 8).
  - `./node_modules/.bin/tsx --test src/game/audioEngine.test.ts` → 1 test, 9 cases pass; `src/game/civicAtmosphere.test.ts` → 1 test, 5 cases pass.
  - `./node_modules/.bin/tsc --noEmit` → exit 0, no output. `git rev-parse HEAD`, `git status --short`, `git diff --stat` for the audio files at read time.

## Findings

| ID | Sev | Evidence | Impact / repro | Recommended fix |
|---|---|---|---|---|
| A-98-01 | Medium | `CombatArena3D.tsx:4494–4498` sets `data-arena-audio-beats` to the literal `'riser,contact,apex,hush,fall,clatter'` for a fatality, and `:4620–4629` appends `,sting` unconditionally. The scheduled `finisherSoundTimeline('beast','fatality')` has no `armor_clatter` (`arenaFinisher.test.ts:155–157`, `:173`). E2E pins only the hero string (`arena-fatality.mjs:267`) and the humiliation string (`arena-humiliation.mjs:352`). | The DOM diagnostic claims a clatter that is never scheduled for a beast kill. A future beast E2E mirroring the hero assertion would fail against a correct timeline, or pass on a false one; any telemetry consumer sees 8 beats where 7 play. Repro: the beast onset list is `riser@290, contact@650,668, apex@690, hush@890, fall@1110, sting@1270` — no clatter. | Derive the attribute from `sound`: unique `beat` values with `s ≤ atMs < s + 620` at the strike beat, then append `,sting` only if `sound` has an entry at `s + 620`. Pin beast strike `'riser,contact,apex,hush,fall'` and after-sting `'riser,contact,apex,hush,fall,sting'` in `arenaFinisher.test.ts`, hero strings unchanged. |
| A-98-02 | Low | `src/game/audio.ts:249–252` accepts `opts: { zone?: string; pan?: number }`; `:260` is `void opts.pan;`. The two `ground_click` callers pass `pan: pointer.x` (`ImperiumWorld3DView.tsx:7814`, `:7839`); footsteps at `:8531` are centred. | No stereo image in the walkable world: a click left of the hero and right of the hero sound in the same place. The option is a false promise and the call-site argument is dead weight. Grep `void opts\.pan` and the two `pan: pointer.x` lines reproduces it. | Build one `StereoPannerNode` per world cue when `pan` is finite and non-zero (clamp −1…1), chain the cue's gain → panner → destination; keep the no-pan path as today; fall back to centred if `createStereoPanner` is absent. Or delete the option and the argument — do not leave it void. |
| A-98-03 | Low | Catalog vs recipe tail: `coin_win` 650 ms → 810 ms (+160), `buff_chime` 650 → 770 (+120), `crowd_apex` 900 → 1,020 (+120); source `arenaAudio.ts:129`, `:141`, `:146` and recipes `:458`, `:610`, `:667` (apex last layer lowpass delay 0.22 + dur 0.8). The bound test (`arenaAudio.test.ts:105–122`) allows advertised + 0.6 s headroom; the ledger line `:1809` uses `definition.durationMs / 1000`. | The cue ledger frees a cue slot 120–160 ms before the audible tail; tests summing liveness by `durationMs` under-count a tail (the apex's tail runs into the sting beat). Does not affect the 40-voice cap, which counts real sources. | Add a `tailMs` or set `durationMs` to recipe max-end + 0.04 for those three, and assert `durationMs ≥ recipeEnd − 0.04` for all 49 in `arenaAudio.test.ts`. |
| A-98-04 | Info (held) | Probe + green suites above: 49/49 cues; extremes 11 layers / 0.26 gain / 2.00 s end / 2,250 ms duration; peaks in the table above; timelines, clamp, duck map, `PRIORITY_CUES`, `recentCues`, mute and the terminal-effect verdict guard are present and match the W2-AUDIO-16 contract (`CombatArena3D.tsx:4026–4092`, `:4479–4500`, `:4616–4629`, `:4704–4768`). | The wave's promise is kept: the finisher's sound is the timeline, the crowd hush is audible logic, the sting enters at s + 620 and the fanfare is withheld for the verdict card. No fix. | None. Keep these numbers as the regression baseline. |
| A-98-05 | Low | The only continuous city bed is `MUSIC_MOODS.world3d.ambience = 0.34` (`musicEngine.ts:98–107`) read at `:492–496`; no zone reaches `musicEngine`. Zone identity is a one-shot on change (`ImperiumWorld3DView.tsx:8538`) lasting 0.5–1.3 s (`audio.ts:299–336`). `crowdSwell` 0.085 × 0.34 = 0.0289; `ironClank` tones 0.011 / 0.009 / 0.008 × 0.34. | Palace, asylum and amphitheatrum all stand inside the same "thousand throats" bed at the same level; crossing a border changes the tune for one second and then the district sounds like the last one. This is the audibility gap the Wave-2 task closes. | Per-zone ambience override (table in the Wave-2 task) applied on the zone-change tick, reset by `setMood`; nothing else about the arena changes. |

### What held, in W2-AUDIO-16's own terms

1. 12 new cues are present with the specified families, durations and gains; all 49 recipes are distinct; every layer ≤ 0.4 gain, ≤ 2.1 s, ≤ 12 layers; recipe max-end + 0.04 ≤ `durationMs`/1000 + 0.6 for every cue.
2. `finisherSoundTimeline` reproduces the specified beats for every style; beast skips `armor_clatter`; humiliation omits apex/hush/clatter/sting; every cue id exists in the catalog.
3. The strike voice sum is ≤ 40 for all six styles (max 30) and the sting beat stays ≤ 40; `crowd_apex`'s recipe ends 1.02 s after its start, so the 1.06 s bound in the test is true of real layers.
4. The mock scheduling pin (first oscillator of `playArenaCue('crowd_hush', { volume: .5, delayMs: 240 })` at `ctx.currentTime + 0.245`), the delay clamp and the `recentCues` ring are all green.
5. The component calls `playArenaCue` from `finisherSoundTimeline` only (`sound.filter(...)`), has the `+0.62` sting beat, and the terminal victory fanfare is guarded by the verdict predicate.
6. Mute wins at every `arenaAudio` entry point; the arena entrance calls `arenaAudio.unlock()` then `arenaAudio.startArenaAmbience(crowdIntensity)` on the same gesture path (`CombatArena3D.tsx` ~:1907–1910).

## Wave-2 task

### W2-AUDIO-98-01 — Give the six walkable districts their own ambience level and make world cues truly stereo

- **Goal:** replace the single mood-wide `world3d` ambience (0.34) with a per-district level set on the zone-change tick and reset to the mood default on mood change, and implement the existing `pan` option with a StereoPanner. Success: standing in the forum, the palace and the amphitheatrum no longer sounds like the same crowd at the same volume, and ground clicks respect left and right. No arena cue, recipe, timeline or staging change.
- **Files:**
  - `src/game/worldAudio.ts` + `src/game/worldAudio.test.ts` — add pure `WORLD_ZONE_AMBIENCE`, `worldAmbienceFor(zone)`, and `panForPointer(pointerX)` (clamp −1…1, non-finite → 0).
  - `src/game/musicEngine.ts` + `src/game/musicEngine.test.ts` — add `setAmbienceOverride(level: number | null, rampMs = 600)`; `crowdSwell` / `ironClank` read the live amount instead of `cfg.ambience`; `setMood` / `stop` clear the override; expose `getAmbience()` for tests and diagnostics.
  - `src/game/audio.ts` + `src/game/audioEngine.test.ts` — in `playWorldCue`, when `opts.pan` is finite and non-zero, build one `StereoPannerNode` (pan clamped) and chain that cue's gain → panner → destination; keep the no-pan path unchanged (no panner created); fall back to centred if `createStereoPanner` is unavailable; remove `void opts.pan`.
  - `src/components/ImperiumWorld3DView.tsx` — inside the existing `if (zoneCue)` branch (`:8538`) call `musicEngine.setAmbienceOverride(worldAmbienceFor(zoneCue))` after `playWorldCue('zone', { zone: zoneCue })`; reset to `null` on unmount and when the screen leaves the walkable world.
  - `scripts/test-parity-manifest.json` — refresh only the counts of the test files touched; `docs/civic-art-direction.md` gains one paragraph with the table below (`docs/arena-breeding-gambling.md` only if its audio table repeats the ambience).
- **Exact contract (cue names, timings, levels):**

| zone | `worldAmbienceFor` | `crowdSwell` peak = 0.085 × level (at when+0.85 s) | existing `zone` one-shot in `audio.ts` (kept, not retimed) |
|---|---|---|---|
| `amphitheatrum` | 0.58 | 0.0493 | 72→42 Hz sine 0.5 s + 110→108 Hz saw 0.6 s (delay 0.04) |
| `forum` | 0.30 | 0.0255 | 110 Hz sine 1.1 s + 264 Hz sine 0.7 s (delay 0.02) + noise 0.6 s |
| `civic_quarter` | 0.24 | 0.0204 | 277.18 / 329.63 / 415.3 Hz triangles, 1.1 s, 0.05 s stagger |
| `gate` | 0.24 | 0.0204 | 277.18 Hz triangle 0.5 s + 73.42 Hz sine 0.5 s |
| `asylum_isle` | 0.20 | 0.0170 | 233.08 Hz sine 1.3 s + 466.16 Hz triangle 0.6 s (delay 0.08) + noise 1.0 s |
| `palace` | 0.12 | 0.0102 | 146.83 Hz sine 0.8 s + 220 Hz triangle 0.5 s (delay 0.06) |

- **Timings**
  - The override is set on the same `if (zoneCue)` tick as the zone cue; never when `zoneCue === null`. The initialised `lastWorldZone` (`:7676`) still suppresses a cue on load.
  - Level change ramp 600 ms; `setMood` resets the override to `MUSIC_MOODS[mood].ambience ?? 0` (so `world3d` → 0.34, `combat` → 0.28); `stop()` clears it.
  - `crowdSwell` still fires only at step 0 (bar 3.871 s, 3.5 s envelope, second ramp 0.06 × level at when + 2.0, ends when + 3.5); `ironClank` at step 5 (p = 0.62) and step 2 (p = 0.3) with tones 0.011 / 0.009 / 0.008 × level at 0 / 0.055 / 0.1 s.
  - Footsteps stay every 0.4 s at the current jitter, centred; `ground_click` keeps `pan: pointer.x`.
- **Acceptance (commands from repo root; numbers as of this snapshot):**
  1. `WORLD_ZONE_AMBIENCE` deep-equals the table exactly (keys = `WORLD_ZONES`); every value lies in [0.05, 0.6]; `worldAudio.test.ts` grows from 2 to at least 4 cases and `worldZoneFor` coordinates plus `examinatorSting` hysteresis stay unchanged.
  2. `musicEngine.test.ts` mock (`DuckContext` around :238 gains a recorded gain ramp): after `start`, `setAmbienceOverride(0.58)` → the next `crowdSwell` ramps to 0.085 × 0.58 = 0.0493 at `when + 0.85` and 0.06 × 0.58 = 0.0348 at `when + 2.0`, ending `when + 3.5`; level 0.12 → 0.0102 / 0.0072; `setAmbienceOverride(2)` clamps to 0.6 → 0.051; `setAmbienceOverride(null)` or `setMood('world3d')` restores 0.34; `stop()` clears. Cases 8 → at least 11.
  3. `audioEngine.test.ts` fake context (`FakeAudioContext` ~:93) gains `FakeStereoPanner` with a `FakeParam` pan and `createStereoPanner()` pushing to `panners`: `playWorldCue('ground_click', { pan: -0.6 })` → exactly one panner, `pan.value === -0.6`, an oscillator's gain connects to that panner and the panner to `destination`; `{ pan: 3 }` → 1 and `{ pan: -3 }` → −1; `playWorldCue('footstep')` and `{ pan: 0 }` → zero panners. The 0.32 / 0.06 / 0.28 s gaps and the mute early-return are unchanged. Cases 9 → at least 12.
  4. Wiring pin (source check in `civicAtmosphere.test.ts` or a pure test): `ImperiumWorld3DView.tsx` contains `playWorldCue('zone', { zone: zoneCue })` and `setAmbienceOverride(worldAmbienceFor(zoneCue))` in the same `if (zoneCue)` block; unmount / screen-exit resets the override; `void opts.pan` no longer exists.
  5. `./node_modules/.bin/tsx --test src/game/worldAudio.test.ts src/game/musicEngine.test.ts src/game/audioEngine.test.ts src/game/civicAtmosphere.test.ts src/game/arenaAudio.test.ts src/game/arenaFinisher.test.ts src/game/arenaHumiliation.test.ts && ./node_modules/.bin/tsc --noEmit` → exit 0, then `node scripts/test-parity.mjs --json` → `ok: true`, `problems: 0` after the manifest refresh. Arena guard: `ARENA_SFX_CUES.length === 49`; `arenaAudio.test.ts` 28 cases, `arenaFinisher.test.ts` 17, `arenaHumiliation.test.ts` 4 still pass with no edit to `arenaAudio.ts`, `arenaFinisher.ts`, `arenaHumiliation.ts`.
  6. `git diff --stat` lists only: `src/game/worldAudio.ts`, `src/game/worldAudio.test.ts`, `src/game/musicEngine.ts`, `src/game/musicEngine.test.ts`, `src/game/audio.ts`, `src/game/audioEngine.test.ts`, `src/components/ImperiumWorld3DView.tsx`, `scripts/test-parity-manifest.json`, `docs/civic-art-direction.md` (plus `docs/arena-breeding-gambling.md` only if it repeats the ambience, and `src/game/civicAtmosphere.test.ts` if item 4 lands there).
- **Out of scope:** any edit to `arenaAudio.ts`, `arenaFinisher.ts`, `arenaHumiliation.ts`, `CombatArena3D.tsx`; cue recipes, timelines, the 500 ms clamp, `PRIORITY_CUES`, `CUE_MUSIC_DUCK`, the voice budget, the 49-cue count; new moods (the six levels reuse `world3d`); recorded or generated audio (all procedural Web Audio); zone geometry in `worldZoneFor`; a shared AudioContext node pool, convolution reverb or buses; the A-98-01 telemetry fix and the A-98-03 duration tidy (runner-up); E2E screenshot baselines.
- **Runner-up (if this slot is taken or scope must be cut):** **W2-AUDIO-98-02 — truthful finisher beat telemetry and honest catalog tails.** In `CombatArena3D.tsx:4494–4498` and `:4620–4629` build `data-arena-audio-beats` from the `sound` array instead of literals: strike beats = unique `beat` values of entries with `s ≤ atMs < s + 620`, in timeline order; beast fatality then reads `riser,contact,apex,hush,fall` at the strike and `riser,contact,apex,hush,fall,sting` after; imperial, vanguard, maedchen, carnifex and gladiator keep today's strings; humiliation keeps `riser,prop,laugh,razz,fall`. Add a unit case in `arenaFinisher.test.ts` pinning that a beast kill schedules no clatter and that the derived list equals the scheduled cue set. Optionally set `durationMs` of `coin_win` 650 → 810, `buff_chime` 650 → 770, `crowd_apex` 900 → 1020 (or add a `tailMs`) and assert `durationMs ≥ recipeEnd − 0.04` for all 49. Acceptance: `./node_modules/.bin/tsx --test src/game/arenaAudio.test.ts src/game/arenaFinisher.test.ts src/game/arenaHumiliation.test.ts && ./node_modules/.bin/tsc --noEmit` exit 0, and when headless E2E is allowed `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/run-e2e.mjs --filter="arena-(fatality|humiliation)" --swiftshader` — hero strings unchanged, a beast run reads no `clatter`.
- **Size estimate:** ~30 lines in `musicEngine.ts`, ~25 in `audio.ts`, ~20 in `worldAudio.ts`, ~10 in `ImperiumWorld3DView.tsx`, ~55 lines of cases across three test files, one manifest refresh and one docs paragraph. All procedural, zero new assets.

### Implementation notes (byte anchors as of this snapshot)

- `playWorldCue` head `src/game/audio.ts:249–260`: keep the `muted` early-return and the rate-limit early-returns before any node is built; the panner is created inside the branches after `getContext()` returns, and `panForPointer` runs before the gap check so a suppressed click never leaves a panner.
- `crowdSwell` `musicEngine.ts:518–540` and `ironClank` `:544–549` already take `amount`; only the caller `:492–496` needs to pass the override (`const ambience = this.ambienceOverride ?? cfg.ambience ?? 0`). With 0.58 the delayed clank call passes 0.58 × 0.7 = 0.406, so its first tone is 0.011 × 0.406 = 0.00447.
- `setMood` `:383–406`: set `this.ambienceOverride = null` after the bus swap so a zone level cannot leak into `combat` or `title`; `stop()` `:263` clears it too; `start()` must not assume the world3d default.
- `ImperiumWorld3DView` unmount cleanup: call `musicEngine.setAmbienceOverride(null)` next to the existing cleanup so leaving the walkable world cannot leave the palace level on the title screen.
- `setAmbienceOverride(level, rampMs)`: clamp level to [0, 0.6], store it, and if a mood bus exists ramp its ambience send or re-read the value at the next step; a `null` restores `cfg.ambience ?? 0`. A getter `getAmbience()` returns the effective value so case 2 can assert 0.34 after `setMood`.

### Why this task, not the telemetry fix

- The arena is already correct and budgeted (A-98-04); a Wave-2 slot spent only on a DOM attribute would spend a seat on telemetry.
- The walkable city is the primary play surface by the north star; the six zones are already computed at :8528–8538 and the six zone one-shots already exist — only the continuous level is missing.
- The pan work (A-98-02) is in the same function and rides along; the telemetry fix (A-98-01) is preserved as the runner-up and does not depend on this task.
- Risk is low: no arena file is touched, the change is procedural WebAudio, and the arena guard in acceptance item 5 proves the 49-cue fleet and its 45 + 4 cases still pass.

### Baseline commands to re-run after implementation

```
./node_modules/.bin/tsx --test src/game/worldAudio.test.ts src/game/musicEngine.test.ts src/game/audioEngine.test.ts src/game/civicAtmosphere.test.ts
./node_modules/.bin/tsx --test src/game/arenaAudio.test.ts src/game/arenaFinisher.test.ts src/game/arenaHumiliation.test.ts
node scripts/test-parity.mjs --json
./node_modules/.bin/tsc --noEmit
```

## Confidence

- **High** on the arena side: 49/49 cue ↔ recipe, the measured extremes, every per-style timeline and concurrent-voice peak, and the call sites that schedule them were executed or read in this session (module probe; 45 unit cases pass; `tsc` clean).
- **High** on A-98-01 and A-98-02: both are literal source facts — the two `setAttribute` literals, and `void opts.pan` next to two live `pan: pointer.x` callers — reproduced by grep, not inferred.
- **High** on the world-audibility answer: the `playWorldCue` bodies, `worldZoneFor` coordinates, the view's triggers and the `musicEngine` ambience block were read in full; "one bed for every zone" follows from `ambience` being a single field on the `world3d` mood and no zone argument reaching `musicEngine`.
- **Medium** on loudness and masking: the level table is linear-gain arithmetic (0.085 × level; master 0.55), not dB measurement or a listening test; "amphitheatrum loudest, palace quietest" is design judgement. Whether 0.01–0.05 gain layers are clearly audible under the pad at 62 BPM was not measured on a device.
- **Medium** on the 0.4 s footstep cadence being independent of sprint speed, and on the riser never being heard early at the attack beat across real clip playback; the timing claim rests on `attackStart = 0.05` for every style.

**Unverified**

- No app was started; no browser or WebGL, no E2E, no `npm run build`; not one cue was listened to and no loudness capture was made. Real AudioContext scheduling latency and the 40-voice cap under real sources were not observed.
- `npm test` (the full 261-file fleet) and `node scripts/test-parity.mjs` were not run; only the audio-related suites were: targeted runs covered arenaAudio 28, arenaFinisher 17, worldAudio 2, musicEngine 8, audioEngine 9 and civicAtmosphere 5 cases, all passing.
- The uncommitted `musicEngine.ts` rewrite (+331/−62) was read only where this review touches it (mood table, `setMood`, ambience trigger block, `crowdSwell`, `ironClank`, `duck`, master gain); the pad/choir/drum rewrite was not audited. The shared noise buffer is cached, but the swell's overlap and CPU cost under real playback were not profiled.
- The actual value range of `pointer.x` at the two `ground_click` call sites was not checked; the pan clamp proposal assumes it is normalised to −1…1.
- The Wave-2 level numbers (0.58 … 0.12) are proposals, not a balanced mix: they were not compared against the arena's own `startArenaAmbience` bed (its limits cap ambience at 0.3) or the `combat` mood's 0.28.
- Wave-98 sibling reports were not cross-checked beyond reading 08-programmer as a format model; no coordination beyond claiming task-61.

Only file written is this report. No app/tests/git changes.
