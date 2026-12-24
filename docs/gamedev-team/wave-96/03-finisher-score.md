# Wave 96 — 03 finisher-score: the wind-up keeps its own score (W2-AUDIO-16)

Seat: finisher-score · task-51 · W2-AUDIO-16 · 2026-12-24 · no commit.

## Verdict

**PASS — W2-AUDIO-16 delivered.** The finisher wind-up now has one beat timeline on the shared contact clock, the arena has twelve new procedural voices (catalogue **37 → 49**), the six humiliation props each have their own sound, and the terminal fanfare is withheld until the player's thumb has actually been pressed.

- **Beat timeline.** `finisherSoundTimeline(style, kind, propId?)` (`src/game/arenaFinisher.ts:331`) derives every beat from `s = round(finisherImpactDelay(style) × 1000)`. Fatality: `gasp` 0, `riser` `max(0, s−360)` `swing_riser` .55, `contact` at `s / s+18 / s+36` = `finisherContactCues(style, 'fatality')`, `apex` `s+40` `crowd_apex` .95, `hush` `s+240` `crowd_hush` .5, `fall` `s+460` `body_fall` .95, `clatter` `s+480` `armor_clatter` .7 (skipped for `beast`), `sting` `s+620` `brass_sting` .8 — every beat ≤ `s+1950`. Humiliation: `gasp` 0, `riser` `max(50, s−320)` .4, `prop` at `s` via `humiliationPropSound(propId)` .8, `laugh` `s+60` `crowd_laugh` .85, `razz` `s+220` `humiliation_razz` .8, `fall` `s+460` .45 — no apex, hush, clatter, sting or kill voice. `finisherContactCues(style, 'humiliation')` is now exactly `['crowd_laugh']`; the old `joke.length >= 2` assertion was rewritten to "exactly crowd_laugh, no impact cue".
- **Props.** `humiliationPropSound` (`src/game/arenaHumiliation.ts`) maps the six rigs: rubber chicken → `chicken_honk`, pacifier → `pacifier_squeak`, pram → `pram_creak`, cap-and-bells → `jester_bells`, raspberry → `raspberry_rasp`, unknown → `pacifier_squeak`.
- **Audio engine.** `src/game/arenaAudio.ts`: `ARENA_SFX_CUES` 37 → 49 with the twelve reported recipes (distinct signatures, layers ≤ 12 / gain ≤ .4 / duration ≤ 2.1 s); `playArenaCue(cue, { volume?, delayMs? })` schedules on the audio clock (`ctx.currentTime + max(5, delayMs)/1000`), clamps `delayMs`, bounds `volume`; `PRIORITY_CUES` regains the finisher palette, fatality contact voices and `crowd_laugh` so the 4-slot `priorityCueHeadroom` covers them; `brass_sting` / `crowd_apex` / `humiliation_razz` ask `audioEngine` for a music duck; `getArenaAudioDiagnostics().recentCues` is a 16-entry ring of scheduled cues only.
- **Wiring.** `src/components/CombatArena3D.tsx`: the finisher effect schedules the riser at `beat(attackStart)`, the strike beat plays every non-sting cue with `delayMs = atMs − s`, stops the ambience and sets `data-arena-audio-beats` to `riser,contact,apex,hush,fall,clatter` (fatality) or `riser,prop,laugh,razz,fall` (humiliation); `beat(strikeDelay + 0.62)` plays `brass_sting` and appends `,sting`; `beat(resolveDelay)` restarts the ambience for a fatality only. The per-strike `playArenaCrowd('laugh')` / `playArenaCrowd('cheer')` calls are gone (visual crowd waves kept). The terminal effect now returns before touching `arenaTerminalRef` when a spectacle victory has no `spectacleVerdict`, and after setting the key returns silently for `verdict !== 'spare'`; `spare` still plays the horn + cheer, `defeat` and non-spectacle unchanged. `combat.spectacleVerdict` is in the deps.
- **Docs.** `docs/arena-breeding-gambling.md:75–76` — the catalogue sentence names the twelve new voices and the old "Finisher contact stack" bullet is replaced by the finisher-score bullet (timeline, gains, delays, withheld fanfare, `data-arena-audio-beats`). `docs/civic-art-direction.md` — the "Audio coverage" bullet now states what is test-proven (and no longer says no unit test asserts synthesis), and a new "### Wave 96 — the finisher score" subsection carries the 12-row cue table (cue · family · ms · gain).

**Checks on the final tree (2026-12-24 05:22):**

- `npm run lint` (`tsc --noEmit`) → exit 0.
- `npm test` → **260 tests, 260 pass, 0 fail**, 0 cancelled / 0 skipped, `duration_ms` 20540.9 (includes `arenaAudio.test.ts` 28, `arenaFinisher.test.ts` 17, `arenaHumiliation.test.ts` 4, and `docs.test.ts` after the doc edits).
- Focused `./node_modules/.bin/tsx --test src/game/arenaFinisher.test.ts src/game/arenaHumiliation.test.ts src/game/arenaAudio.test.ts` → 28 / 17 / 4 cases pass.
- Fatality E2E — `CIVIC_E2E_BUILD=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/arena-fatality.mjs` → after one rebuild, **exit 0**: `FATALITY AUDIO BEATS {"beats":"riser,contact,apex,hush,fall,clatter,sting"}` at `strikeAt 914` (imperial, "Imperial Judgment"); WebAudio spy saw 410 `createOscillator` calls, 4 of them under `playArenaHorn`, all from **one** call site (`FATALITY HORN SITES` length 1 → only the start horn sounded; no terminal fanfare).
- Humiliation E2E — `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/arena-humiliation.mjs` → **exit 0, `ok:true`**, 5 bouts and 5 screenshots; `HUMILIATION AUDIO BEATS {"beats":"riser,prop,laugh,razz,fall"}` on "The Diaper of Shame" (props `diaper_of_shame,pacifier_scepter,cap_and_bells`); spy 398 `createOscillator` calls, 4 under `playArenaHorn`, **one** call site; the verdict-memory assertions (chant, receipt, 4 extra bouts) all still pass.
- `git diff --check` on the eleven edited files → exit 0. `scripts/test-parity-manifest.json` deliberately untouched (lead/engineer refreshes it; parity stays red only for missing new test files).

## Wave-2 task

- **W2-AUDIO-16-FOLLOW-1 — spare/defeat terminal proof.** The gating of the terminal effect for `spare` (fanfare + cheer still play; ambience stops) and `defeat` is covered by regex-level unit assertions only; no E2E in this wave presses `spare` and counts a horn. Add a one-bout spare run with the same `playArenaHorn` spy expecting two call sites (start + spare).
- **W2-AUDIO-16-FOLLOW-2 — audible/perceptual check.** Nothing here verifies what a speaker emits: unit tests run against a fake AudioContext and the E2E spy only counts created oscillators. A manual listen (or an OfflineAudioContext render captured and RMS-checked) would be needed before claiming audible balance, duck depth or that `crowd_hush` is perceptibly quieter than `crowd_apex`.
- **W2-AUDIO-16-FOLLOW-3 — budget under real load.** The voice-budget tests (`arenaFinisher.test.ts:218`) are arithmetic over recipe layer counts (≤ 40 at the strike beat, ≤ 34 at the sting, ≤ 30–33 for a humiliation) against `ARENA_AUDIO_LIMITS.maxActiveVoices`; no browser run forces a maximal simultaneous cue load to observe the limiter at work.
- **W2-AUDIO-16-FOLLOW-4 — E2E placement.** `tests/e2e/arena-fatality.mjs` and `arena-humiliation.mjs` remain standalone scripts (not registered in `run-e2e.mjs` tiers), so this wave ran them directly without `--swiftshader`. Folding their audio-beat lines into a tiered/registered test would put the proof in the default gate.

## Confidence

**High** for the pure layer (timeline, props, catalogue, scheduling, priority, ducking, diagnostics) and for the wired source: 260/260 unit tests, lint clean, and both live E2Es exit 0 with exact `data-arena-audio-beats` and a single `playArenaHorn` call site. **Medium-high** for the wiring beyond those two paths — `spare` / `defeat` terminal behaviour and the ambience restart at resolve are asserted from the source and regex checks, not from a browser run (see FOLLOW-1). **Low** for any claim about audible quality, loudness or perceptual ducking (FOLLOW-2). The unit suite ran on a shared dirty tree (HEAD `a53b784` + peers' uncommitted Wave 94–96 work; task-52 completed 05:18 and its edits are included in that 260/260 run); the docs edits were made before that run, and no peer file outside this task's write scope was modified by this seat.

### Files (this seat)

- `src/game/arenaFinisher.ts` (+261 lines) · `src/game/arenaFinisher.test.ts` (+436) — timeline, the humiliation contact rule, budget arithmetic, terminal-gating regex checks.
- `src/game/arenaHumiliation.ts` (+21) · `src/game/arenaHumiliation.test.ts` (+63) — six-prop map and its cases (4).
- `src/game/arenaAudio.ts` (+186) · `src/game/arenaAudio.test.ts` (28 cases; new cases at ~:816 and ~:878) — 12 cues, options, priority, ducking, `recentCues`.
- `src/components/CombatArena3D.tsx` (finisher sound block, terminal gating, `data-arena-audio-beats`).
- `tests/e2e/arena-fatality.mjs`, `tests/e2e/arena-humiliation.mjs` — beat-list waits, oscillator spy with caller-site tagging.
- `docs/arena-breeding-gambling.md`, `docs/civic-art-direction.md`, this report.
