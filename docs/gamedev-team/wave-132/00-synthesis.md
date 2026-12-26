# Wave 132 — Synthesis: the darkness you can hear

Lead-solo implementation wave, 2026-12-25 (goal round 14). No seats were dispatched. The source is W2-JUNGEN-AUDIO-125-01: Wave 125 wrote the jungenAudio contract and eight one-shots and wired them in App, but the three mission-board cues and both continuous graphs stayed contract-only. This wave wires the continuous darkness drone and the three board cues.

## Verdict

**PASS** — the darkness drone now follows the darkest enrolled son while the Jungen panel is on screen, and the mission board raises its select / open / whisper / seal / backfire cues through one App cue player. Contracts in `jungenAudio.ts` are unchanged in formula: the drone graph reads `JUNGEN_DRONE_TIERS`, the cue map reads `jungenMissionCueFor`. New `jungenAudio132.test.ts` (10 cases); 303/303 test files, parity 303 files / 3254 cases, tsc 0, gate exit 0.

## What landed

### The darkness drone (`audioEngine`)

- `src/game/audio.ts:172` `setJungenDarknessDrone(drone | null)` stores the target and syncs; `:178` `stopJungenAudio()` clears it. Neither creates an AudioContext — the drone is built into the context the next gesture unlocks.
- `:184` `syncJungenDarknessDrone()` — stops when muted, contextless or targetless; if the same tier is already sounding it does nothing (no rebuild on every render); otherwise stop then `:194` `buildJungenDarknessDrone`.
- `:194` the graph: lowpass at `drone.lowpassHz` (Q .7) → gain bus → destination; sine layers at `rootHz`, `companionHz`, `subHz` (only timbre values > 0); an LFO at `tremoloHz` drives ±30 % of the tier gain; gain ramps 0.0001 → `drone.gain` over 250 ms (`rampEnd = now + 0.25`, `:198`); the LFO is counted with the oscillators.
- `:247` `stopJungenDarknessDrone()` ramps down 250 ms, stops every voice 50 ms later, resets tier state. `:56` / `:62` mute toggles re-sync; `:158` `getContext()` re-syncs a pending target (and `:135` clears graph fields when a closed context is discarded).

### The ambient reading

- `src/game/jungenAudio.ts:168` new `jungenAmbientDarkness(campaign)` → the highest `heirJungenDarkness` among enrolled sons, `null` when no son is enrolled. One reading, so the loudest darkness wins.
- `src/components/PolityView.tsx:773–780` effect: while `subTab === 'lineage' && domusTab === 'family'` it calls `setJungenDarknessDrone(darknessDroneFor(read))`, else `null`; `:781` unmount cleanup sets `null`. Leaving the panel, tab or screen and muting all stop it.

### The three mission-board cues

- `src/App.tsx:534` module helper `playJungenMissionCue(event)` — `jungenMissionCueFor(event)`, `playWhisper()` for the outbid whisper, else `audioEngine.playJungenCue(cue)`. Handlers now call it: `:4129` `'open'` (was `playSealStamp`), `:4146` `'whisper'` (was `playClick`), `:4161` `'seal'` / `'backfire'` by outcome (was `playSealStamp`). `:4166` passes it down as `onMissionCue`.
- Prop chain: `PolityView.tsx:479` `onMissionCue?` → `:696` destructured → `:5226`; `JungenOperationsPanel.tsx:752` type (:720 destructure) → `:848`; `JungenMissionBoardPanel.tsx:46` root → `:385` → `:240` `BoardJungeCard` → `:311` → `:73` `OfferCard`.
- `JungenMissionBoardPanel.tsx:131` the method `<select>` change and `:160` the escalate checkbox both call `onMissionCue?.('select')` — exactly two call sites, so a picker change is one tick, not a chorus.

### Tests

- **New `src/game/jungenAudio132.test.ts` — 10 cases** (377 lines, consolidated runner, fake Web Audio): ambient max/null; the drone table tracks the five meter thresholds; a target waits for a context; the Dark tier graph (oscillator frequencies, filter, ramp, depth); tier change rebuilds / same tier does not / null stops; Shadowless is 2 oscillators and Seized adds the 41.2 Hz sub; mute → silent target → unmute rebuilds in the same context; App mapper + handler source pins; board select count 2 and prop threading; PolityView gating, getContext sync and same-tier guard.
- Two stale import pins in `src/game/jungenAudio.test.ts` re-derived: the audio import now also names `JungenDarknessDrone`, the App import names `jungenMissionCueFor` and `JungenMissionEvent`.

## Limits

- `jungen_murmur` is now the only contract-only sound in `jungenAudio.ts`; nothing starts it while a Junge sits on the board. The darkness loop is the wired one.
- No ear test: the graph is asserted through the fake AudioContext the audio engine tests already use. The audible quality of five tiers is not judged.
- The drone reads the audience only while the lineage/family panel is on screen and only once an AudioContext exists (normally after the first gesture). A target set while there is no context is kept and built by the next `getContext`.
- The drone follows the darkest enrolled son, not the heir the player selected.
- Cue coverage is limited to the handlers wired this wave: ensure (`open`), outbid (`whisper`), resolve (`seal` / `backfire`), board select and escalate. No browser proof (the CDP 1006 wall, W2-HARNESS-123-01, still stands).

## Evidence inspected

- `src/game/audio.ts:43–44`, `:56`, `:62`, `:135`, `:158`, `:172`, `:178`, `:184`, `:194–245`, `:247–267`, comment `:648`; `src/game/jungenAudio.ts:168`, `:244`, `:259`.
- `src/components/PolityView.tsx:106`, `:773–781`, `:479`, `:696`, `:5226`; `JungenOperationsPanel.tsx:720`, `:752`, `:848`; `JungenMissionBoardPanel.tsx:46`, `:60`, `:131`, `:160`, `:240`, `:311`, `:385`; `src/App.tsx:299`, `:534`, `:4129`, `:4146`, `:4161`, `:4166`.
- `npx tsc --noEmit` → 0; focused suites: audioEngine 9, jungenAudio 26, jungenAudio132 10, jungenUi 13; `/tmp/refresh-parity.mjs` → NEW FILE 10 cases / 85 raw, WROTE 303 files, cases 3254, raw=lexical 31631 → `PARITY OK`; `npm test` → 303 files / 303 pass / 0 fail (71.7 s).
- `node scripts/gamedev-wave.mjs --wave 132 --implementation --require-synthesis --json` → exit 0 (lead-report.md 32 lines, synthesis 60 lines, no issues or warnings).

## Unverified

- No rendered-browser or ear proof of the drone or the board cues (CDP 1006 wall, W2-HARNESS-123-01).
- No real playthrough: the graph is proven by the fake context, the wiring by source-level assertions.

## Wave-2 task

**W2-JUNGEN-AUDIO-132-01 — Start the jungen_murmur loop while a Junge sits on the mission board, and prove the darkness drone, the board cues and the loop in a rendered browser page.**

## Confidence

**High** on the tier table, the graph construction and the cue wiring (all read the Wave 125 contracts unchanged). **Medium** on the audible character of the five tiers: fake-context parameters only.