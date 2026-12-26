# Wave 133 — Synthesis: the Concilium murmurs

Lead-solo implementation wave, 2026-12-25 (goal round 15). No seats were dispatched. The source is W2-JUNGEN-AUDIO-132-01: Wave 125 wrote the murmur recipe as part of the jungenAudio contract, but no code ever started it. This wave makes the last contract-only Jungen sound audible. It is heard at the Umbra post in the walkable world (the Wave 115 audio report's wording: "one looping murmur for the Concilium Umbrae at the post"), not on the mission board — the darkness drone already owns the Polity lineage/family panel, so the two continuous graphs never stack.

## Verdict

**PASS** — `audioEngine.setJungenMurmur(active)` builds the three-layer Concilium murmur (420 Hz band-passed room breath with a 0.07–0.13 Hz LFO, a 58 + 61.7 Hz held breath, a band-passed syllable every 4–9 s rotating 300 → 520 → 760 Hz), and `ImperiumWorld3DView` starts it exactly while the player has the Umbra post selected. A 58-line pure recipe module keeps `audio.ts` out of the jungenEngine import cycle. New `jungenAudio133.test.ts` (8 cases); 304/304 test files, parity 304 files / 3262 cases, tsc 0, gate exit 0.

## What landed

### The recipe as a leaf (`src/game/jungenMurmur.ts`, 58 lines, no imports)

- `JungenMurmurSyllable` :15; `JUNGEN_MURMUR_BREATH` :21 (hz 420, q 0.9, gain 0.018, lfoHzMin 0.07, lfoHzMax 0.13, lfoDepth 0.3); `JUNGEN_MURMUR_HELD_BREATH` :30 (lowHz 58, highHz 61.7, beatHz 3.7, gain 0.014, fadeInMs 1800, fadeOutMs 1200); `JUNGEN_MURMUR_SYLLABLES` :39 (300/240 ms/0.011 · 520/190 ms/0.008 · 760/180 ms/0.012); `JUNGEN_MURMUR_SILENCE` :45 (4000–9000 ms); `JUNGEN_MURMUR_PEAK_GAIN` :48 (0.045).
- `jungenMurmurSyllable(index)` :50 rotates the three band-passes (abs/trunc/NaN safe); `jungenMurmurGapMs(random)` :55 → `Math.round(4000 + 5000 · clamp01(random))`.
- The pure block moved out of `jungenAudio.ts`, which now re-exports it (`jungenAudio.ts:265–279`) so the Wave 125 import surface is unchanged.

### The engine (`src/game/audio.ts`)

- `setJungenMurmur(active: boolean)` :306 sets `jungenMurmurWanted` and syncs — it never creates an AudioContext: a wanted murmur waits for the next `getContext`, which now calls `syncJungenMurmur()` beside the drone sync (:180–183). Mute (:70, :77) and `stopJungenAudio()` (:207) also tear it down / re-sync.
- `syncJungenMurmur()` :312 → stop when not wanted, muted or contextless; do nothing when a graph is already up; else `buildJungenMurmur()` :321.
- `buildJungenMurmur()` :321: master gain 0.0001 → 1 over 1.8 s → destination; the room breath is a looping 2.5 s noise buffer → band-pass 420 Hz Q .9 → gain 0.018, whose gain is driven by an LFO sine (0.07–0.13 Hz) through a depth gain of 0.018 × 0.3 = 0.0054; the held breath is two sines 58 and 61.7 → gain 0.014; then `scheduleJungenMurmurSyllable(jungenMurmurGapMs())` :381.
- `scheduleJungenMurmurSyllable(delayMs)` :388 one `setTimeout`; `playJungenMurmurSyllable(index)` :399 a noise buffer of the syllable's duration → band-pass at its hz (Q 5.5) → envelope 0.0001 → gain → 0.0001 (attack 20 ms), connected to the master, sources kept (scissored to 6); the counter rotates the three syllables. `stopJungenMurmur()` :432 clears the timer, ramps the master to 0.0001 over 1.2 s and stops every source/oscillator at +1.25 s.

### The post (`src/components/ImperiumWorld3DView.tsx:1573–1580`)

- One effect: `audioEngine.setJungenMurmur(selectedEntityId === 'entity_jungen_umbra');` with cleanup `return () => audioEngine.setJungenMurmur(false);` on `[selectedEntityId]`. The murmur is heard only while the Umbra post is the selected entity; every other selection, leaving the world view and unmounting stop it. `PolityView` never calls `setJungenMurmur` (asserted), so it never sounds with the darkness drone.

### Tests

- **New `src/game/jungenAudio133.test.ts` — 8 cases** (456 lines, consolidated runner, fake Web Audio, `mock.timers` for the syllable clock): recipe constants and summed peak ≤ 0.045; syllable rotation and gap; setJungenMurmur never unlocks audio but a context picks it up; the graph (looping breath source, 420 Q .9 filter, live oscillator frequencies 58 / 61.7 / LFO in 0.07–0.13, depth gain connected to the breath gain, held gain 0.014, 1.8 s fade in); the syllable timer (3999 ms nothing, then 300 → 520 → 760 → 300 Hz, then silence, buffer sources 1 + 4); mute tears down, unmute rebuilds, stop fades out over 1.2 s and leaves no timer; the Umbra-post source assertion + PolityView never calls it; the audio hooks source structure.
- `src/game/jungenAudio132.test.ts` one source needle re-derived: the getContext sync is now the shared block with both `syncJungenDarknessDrone()` and `syncJungenMurmur()`.

## Limits

- **No ear test and no browser proof.** The graph is proven on the fake AudioContext; the post selection wiring is a source-level assertion — no rendered page has been heard or read to confirm the murmur starts at the post (the CDP 1006 wall, W2-HARNESS-123-01, still stands).
- The murmur is set by selection alone, not by screen orientation or camera distance: selecting the post from the roster is enough.
- The murmur's LFO frequency and gaps use `Math.random()` (by contract); the syllable rotation is a monotonic counter that restarts on every rebuild.
- The murmur is not played on the mission board; the Wave 132 Wave-2 wording ("while a Junge sits on the mission board") is superseded by the Wave 115 audio report's post, which is also what keeps two continuous graphs from stacking.

## Evidence inspected

- `src/game/jungenMurmur.ts:15–58`; `src/game/audio.ts:70`, `:77`, `:180–183`, `:207`, `:306–318`, `:321`, `:381`, `:388`, `:399`, `:432`; `src/game/jungenAudio.ts:265–279`; `src/components/ImperiumWorld3DView.tsx:1573–1580`.
- `npx tsc --noEmit` → 0; focused suites audioEngine 9, jungenAudio 26, jungenAudio132 10, jungenAudio133 8, jungenUi 13; `/tmp/refresh-parity.mjs` → NEW FILE 8 cases / 104 raw, WROTE 304 files, 3262 cases, 31735 raw=lexical → `PARITY OK`; `npm test` → 304 files / 304 pass / 0 fail (53.7 s); fleet-manifest 3 pass; `npm run build` exit 0.
- `node scripts/gamedev-wave.mjs --wave 133 --implementation --require-synthesis --json` → exit 0 (lead-report.md 33 gate lines, synthesis 58 gate lines, no issues or warnings). One earlier gate run exited 1 for a one-off `voiceEngine.test.ts` failure (20 cases, passed alone and in the full-suite re-run); the re-run gate exited 0.

## Unverified

- No rendered-browser witness that selecting the Umbra post starts the murmur, that another selection stops it, or that the darkness drone is silent while the murmur sounds.
- No listening test of the room's character; the recipe numbers are the Wave 115 brief unchanged.

## Wave-2 task

**W2-JUNGEN-AUDIO-133-01 — Prove the Concilium murmur's post gate in a rendered browser page: selecting the Umbra post starts it, leaving the post stops it, and the Polity darkness drone never sounds at the same time.**

## Confidence

**High** on the graph arithmetic, the mute/context lifecycle and the post gate (fake context plus source assertions). **Medium** on the audible character: numbers only. Confidence that a real browser starts it: untested here.
