# Wave 125 — Synthesis: the Jungen find their voice

*Lead-solo implementation wave, 2026-12-25 (goal round 8). No seats were dispatched: the standing instruction is that team waves are review-only and named by role. One owner of every file here: the lead.*

## Verdict

**PASS — the Jungen now have a sound, and it is theirs alone.** `src/game/jungenAudio.ts` is the pure contract (the five-tier darkness drone table, the ten-recipe budget, the ledge-crossing and fresh-seizure seams, the mission-board cue map); `audioEngine.playJungenCue` in `src/game/audio.ts` synthesises the eight one-shots (dry, wordless, no brass, no crowd); and `src/App.tsx` calls the seams: the roll tick, the 85-ledge tick, the landed/slipped strike, and the 2.45 s seizure sting played once by the cycle, never by the strike.

This closes backlog item **W2-JUNGEN-AUDIO-115-01** from the Wave 115 review (seat 09: *zero Jungen cues in the app*).

## What landed

### The pure contract — new `src/game/jungenAudio.ts` (244 lines)

- **:24 — `JungenCue`** — the eight one-shots: `jungen_post`, `jungen_ledge`, `jungen_seizure`, `jungen_strike`, `jungen_roll`, `jungen_board_open`, `jungen_petition_select`, `jungen_petition_seal`. **:35 — `JungenLoopCue`** — `jungen_murmur`, `jungen_darkness` (a loop is never a cue).
- **:62 — `JUNGEN_CUE_RECIPES`** — the ten-recipe budget: loops 4 layers, `jungen_post` 1900 ms/3, `jungen_ledge` 240/2 (duck .8/300/250), `jungen_seizure` 2450/5 (duck .22/2400/1400), `jungen_strike` 300/2 (duck .78/420/350), `jungen_roll` 420/3, `jungen_board_open` 450/2, `jungen_petition_select` 220/2, `jungen_petition_seal` 360/2.
- **:103 — `JUNGEN_AUDIO_LIMITS`** `{ maxOneshotMs: 2450, maxOneshotLayers: 5, maxLoopLayers: 4, continuousGraphs: 2, rampMs: 250 }`; **:90 / :101** the one-shot and loop cue lists (8 + 2).
- **:133 — `JUNGEN_DRONE_TIERS`** — Shadowless 110.0 Hz / no companion / gain .014 / tremolo .35 / lowpass 1200 → Cunning 103.83/155.56/.018/.5/1100 → Dark 98/146.83/.022/.7/900 → Umbrae 92.5/138.59/.028/1.0/760 → Seized 82.41/87.31/.036/1.4/620 + `subHz: 41.2`. **:151 — `darknessDroneFor(darkness)`** clamps 0–100, non-finite reads 0, thresholds 25/50/75/85 (same as `jungenShadowTier`).
- **:176 — `jungenLedgeCrossed(before, after)`** — true only when an enrolled-in-both Junge's darkness was below 85 and is now at or above it (no re-fire at 85, no drop). **:199 — `jungenSeizureCuesIn(before, after)`** — one `{heirId, heirName}` per new `kind:'seizure'` operation (key `heirId|opId`); seen ids, other kinds and missing ledgers are ignored.
- **:234 — `JUNGEN_MISSION_CUES` / :242 `jungenMissionCueFor`** — open→board_open, select→petition_select, whisper→playWhisper, seal→petition_seal, backfire→petition_select (contract only, see limits).

### The voice — `src/game/audio.ts` (604 lines)

- **:3 — `import type { JungenCue } from './jungenAudio'`** (type-only, so no runtime cycle). **:42 — `private lastJungenCueAt = new Map<string, number>()`.**
- **:532 — `public playJungenCue(cue: JungenCue, opts: { slip?: boolean } = {}): void`** — mute-safe, `getContext()` null-safe, per-cue 50 ms throttle (`:537`), then the eight branches built only from the existing `playTone` / `playFilteredTone` / `playNoise` / `duckMusic` primitives: post = 1.6 s exhale (noise 420 + sine 110→92 + air 2300); ledge = two 1760 Hz triangle ticks (0 and 90 ms) + duck; seizure = sub 55/lp 180, noise 1800 Q8, saw 196→73.42, two sines 146.83 + 155.56 at .95 s, duck; strike = triangle 196→146.83 + noise 1400 Q6 at .12 s + duck; slip = low sine 98→84 + soft noise, no duck; roll = noise 900 + triangle 174.61→164 and 131→123; board_open / petition_select / petition_seal (default branch).
- Three cues duck the score (ledge, seizure, landed strike); the slip never does. The Mädchen `playSealStamp()` is no longer called from the Jungen strike branch.

### The wiring — `src/App.tsx`

- **:299** — `import { jungenLedgeCrossed, jungenSeizureCuesIn } from './game/jungenAudio';`
- **:1049–1050 — `performAdvance`** — after `setCycleDigest`: `if (jungenSeizureCuesIn(campaign, next).length > 0) { audioEngine.playJungenCue('jungen_seizure'); }` — the seizure is written by the cycle, so its sting is played once there and never by a strike.
- **:3987–3988 — `onRollJungeDarkness`** — on `res.ok`: `playJungenCue('jungen_roll')`, then `if (jungenLedgeCrossed(campaign, res.state)) playJungenCue('jungen_ledge')`.
- **:4022–4023 — `onJungeStrike`** — `playJungenCue('jungen_strike', { slip: res.outcome?.success === false })`, then the same ledge check on `res.state`. The branch still hands the outcome to the citadel stage (`const outcome = res.outcome;` follows).

### Tests — new `src/game/jungenAudio.test.ts` (303 lines, 26 cases, consolidated runner)

- Tier boundaries 0/24/25/49/50/74/75/84/85/100; doctrine labels; the drone labels equal `JUNGEN_SHADOW_TIERS` at their own `min`; clamp and garbage; only Seized has `subHz 41.2` and only Shadowless has a null companion; the meter is monotonic (root falls, gain and tremolo rise, lowpass closes).
- Ten recipes keyed by every sound; one-shot budget ≤2450 ms/≤5 layers with seizure the longest; two loops ≤4 layers = two continuous graphs; only ledge/seizure/strike duck, all inside the safe ranges; the limits object is pinned exactly.
- `jungenLedgeCrossed`: 84→85, 84.4→85 (rounds to 84) fire, 84.9→85 does not (rounds to 85 already on the ledge), already-85, 80→84, drops, non-enrolled, one-of-many heirs, malformed states.
- `jungenSeizureCuesIn`: fresh seizure, already seen, other kinds, several heirs in heir order with a duplicate id reported once, missing ledgers safe.
- Mission map for all five events plus the unknown fallback; `audioEngine.playJungenCue` exists and is a silent no-op headless; audio.ts source: mute/context guards, the 50 ms throttle, all eight branches, the slip branch, exactly three ducks, the field and the type import.
- App.tsx source: the import, the roll call, the strike call with the slip flag, the ledge check twice (roll + strike), the cycle seizure block; and the strike branch has no `playSealStamp()` in the 600 chars before or the 900 after the new call.

### Limits

- **The two loops and the three board cues are contract only.** No board UI calls `jungenMissionCueFor` yet, and no graph runs `darknessDroneFor` — the drone table is a pure lookup this wave. The one-shots are what App plays.
- **No ear test and no browser audio run.** The synthesis is asserted at source level (the cue constants, the guards, the three ducks) plus a headless no-op smoke call; whether the sound reads right in a real AudioContext is not verified.
- **Import-order hazard, pre-existing.** `jungenEngine → jungenOperations → viceEngine → actionGating → progressionGuide → civicInstruments → strategyEngine → actaDiurna → jungenStory → jungenEngine`; `jungenStory.ts:79` reads `JUNGEN_SHADOW_SEIZURE_THRESHOLD` at module top level, so a file that imports `jungenEngine` first throws a ReferenceError. `jungenAudio.test.ts` imports `JUNGEN_SHADOW_TIERS` from `jungenStory` before `./audio` to seed the graph safely (comment at the top of the test). App.tsx's import order predates this wave and the production build passes.
- **No new e2e proof.** The browser path handed the earlier waves a macOS BTM / CDP 1006 wall (W2-HARNESS-123-01); this wave adds no browser assertions and no test ids.
- No commit.

## Evidence inspected

- `./node_modules/.bin/tsx --test src/game/jungenAudio.test.ts` → `✔ jungenAudio.test.ts — 26 cases`, 1 test, 1 pass, 0 fail.
- `npx tsc --noEmit` → exit 0.
- `/tmp/refresh-parity.mjs` → `NEW FILE: src/game/jungenAudio.test.ts cases 26 raw 103 lexical 103`, `WROTE 296 files; cases 3194 raw 31214 lexical 31214`; `node scripts/test-parity.mjs` → `files=296 raw=31214/31214 lexical=31214/31214 nameChecks=3194 caseRows=3194 boundRows=3194 runnableRows=3194 runners=296 missingFiles=0 extraFiles=0 problems=0` → **PARITY OK**.
- `npm test` → **296 files, 296 tests, 296 pass, 0 fail**, 63.5 s.
- `node --test tests/e2e/fleet-manifest.test.mjs` → 3 pass (no e2e file touched).
- `npm run build` → exit 0 (chunk-size warning only).
- `git status --short` → 85 entries; this wave's files: new `src/game/jungenAudio.ts` and `src/game/jungenAudio.test.ts`, edited `src/game/audio.ts` and `src/App.tsx`, plus the refreshed `scripts/test-parity-manifest.json` and the wave-125 docs.

## Unverified

- The actual sound (timbre, loudness, the duck feel) has not been heard in a browser; only the recipe data and the code path are asserted.
- The continuous darkness drone and the mission-board cues are not called by any runtime path — a Wave-2 seam.
- The one-shot cues are called in App handlers; no rendered page test clicks a roll or a strike to observe a Web Audio call.

## Wave-2 task

**W2-JUNGEN-AUDIO-125-01 — Play the Jungen's voice for real: wire the continuous darkness drone and the mission-board cues into the rendered world, then prove the seizure stinger fires once after a cycle advance in a browser.** Build the `darknessDroneFor` graph (stop at Shadowless), route `jungenMissionCueFor` through the board UI, and add the browser assertion while the CDP wall (W2-HARNESS-123-01) is addressed.

## Confidence

**High** on the pure contract (26 direct cases, the tier/label cross-check against `jungenStory`, manifest pinned). **High** on the App wiring at source level (tsc, full suite, build all green). **Medium** on the sound itself: no ear test. **Low** on the untriggered seams (loops, board cues, in-browser audio call).
