# Wave 101 — Audio Engineer Review

Seat 09 · Audio Engineer · shared `task-89` · baseline `HEAD 67a6d28cddd40d360c726e5f4d0a8b1340ef41fc` read 2026-12-24 16:45–16:57 +01:00 (15:45–15:57Z) · worktree dirty (100 porcelain entries at close) · read-only seat.

One commit separates this HEAD from Wave 98's `e14e93d`: `67a6d28`, which carries the arena inputs (`src/game/arenaAudio.ts` 145 lines, `src/components/CombatArena3D.tsx` 215, `src/game/audio.ts` 21, `src/game/musicEngine.ts` 331). Since then the worktree carries a new uncommitted peer stream, older than this review (file mtimes 16:13–16:28, review opened 16:45): pre-rendered actor voices — 21 new cues in `arenaAudio.ts`, a new `src/game/arenaActorAudio.ts` (349 lines) with a 9-case test, `scripts/audio/` render harness, `public/audio/arena/` (21 m4a + `manifest.json`, 172,994 B) — plus an uncommitted removal of every TTS call site (`git diff --stat HEAD`: `src/App.tsx` −14, `src/components/VettingSpeechOverlay.tsx` −34, `src/components/ImperiumWorld3DView.tsx` −36, two guard tests flipped). Everything below is the worktree bytes at read time; nothing was reverted.

## Verdict

**NEEDS_WORK — the arena is heard and W2-AUDIO-16 still holds, but the cast is mute in this worktree while the in-game guide still says "Wired", and a hero combo in an arena show now fires both actor leitmotifs at once.**

| Question | Grade | Basis in one line |
| :--- | :--- | :--- |
| Is the finisher wind-up scored on the shared contact clock (W2-AUDIO-16)? | PASS | live probe of all six styles returns the Wave-96 timelines at s = 722 / 626 / 710 / 710 / 710 / 650 ms; `arenaFinisher.ts` and its scheduling call sites are unchanged since HEAD. |
| Is the SFX palette complete and bounded? | PASS with findings | `ARENA_SFX_CUES` 70 ↔ `ARENA_SFX_RECIPES` 70, no missing, extra or duplicate id; the 21 new actor cues respect the old bounds (max 12 layers, max layer gain 0.26, 2.80 s end); the hero-combo double motif is new (A-101-01). |
| Score, crowd, city ambience? | PASS with caveat | score and arena crowd bed unchanged since Wave 98 (the two files differ only in `67a6d28`); the walkable city still has one `world3d` bed for six districts and no pan (A-101-03). |
| Can the cast speak (TTS)? | FAIL | `docs/civic-art-direction.md:671` says **Wired**; the worktree has zero non-test `voiceEngine` references — only `src/game/voiceEngine.ts` itself. |

- **Arena voice fleet (measured, not read off a test).** `tsx -e` over the live module: 70 cues / 70 recipes, 0 duplicates, 0 missing, 0 extra. Limits unchanged: `maxActiveVoices 40`, `maxConcurrentCues 10`, `priorityCueHeadroom 4`, `defaultMinGapMs 70`, `masterGain 0.85`, `layerScale 0.75`. Extremes now: 12 layers `hero_motif`, 2.80 s recipe end / 2,800 ms advertised `imperator_motif`, layer gain 0.26 `combo_boom`. The 21 actor cues add 4 voices × (attack, hit, block, last breath) + `lion_roar`, `hound_snarl`, `hound_bite`, `hero_motif`, `imperator_motif`; every one is inside the old per-layer bounds (gain ≤ 0.24, layer dur ≤ 2.1 s, ≤ 12 layers).

- **W2-AUDIO-16 holds on the current bytes.** `finisherSoundTimeline` probe (every timeline opens with a pre-strike `gasp@0`, listed first below): imperial s = 722 → riser@362, contact@722/740/758, apex@762, hush@962, fall@1182, clatter@1202, sting@1342; vanguard 626; maedchen/carnifex/gladiator 710; beast 650 with **no clatter** (riser@290, contact@650/668, apex@690, hush@890, fall@1110, sting@1270); humiliation imperial s = 722 → riser@402, prop@722, laugh@782, razz@942, fall@1182, no apex/hush/sting. Same as the Wave-96 contract and Wave 98's measurements. The component still filters `sound` per beat and schedules through `arenaAudio.playArenaCue`; the 248-line diff adds orchestration, not new timing.

- **SFX suite green.** `./node_modules/.bin/tsx --test src/game/arenaAudio.test.ts src/game/arenaFinisher.test.ts src/game/arenaActorAudio.test.ts src/game/arenaHumiliation.test.ts` → 4 files / 58 cases pass (28 + 17 + 9 + 4). `voiceEngine` 20, `musicEngine` 8, `worldAudio` 2, `audioEngine` 9 also pass; `tsc --noEmit` prints nothing. The full `npm test` fleet ran 262 files with 260 pass and 2 fail (`assetProvenance.test.ts`, `verdictClips.test.ts`) — neither is audio.

- **TTS is the failure.** The worktree removed `voiceEngine` from `App.tsx` (import, first-gesture `unlock`, both verdict `speak` calls), from `VettingSpeechOverlay` (question + duel lines) and from the world view's ♪ Speak dossier button; the two guard tests were inverted to assert that silence. The docs were not touched: `docs/civic-art-direction.md:671` still says **Wired** and describes the first gesture, the Examinator's question/verdict, and `data-testid="world3d-voice-dossier"`.

- **Hero combo double motif (new, P1).** In `CombatArena3D.tsx` the same `playEvent('combo')` triggers `arenaAudio.playArenaMotif('hero')` at `:3538-3539` and then the existing `case 'combo'` block calls `arenaAudio.playArenaMotif('imperator')` at `:3923`. Both cues are distinct ids, so the per-cue gap map does not block the second; both are priority cues, 12 and 11 layers, both 2.8 s, and both duck the score (`:1194-1195`).

- **W2-AUDIO-98-01 was never accepted and is still absent.** `docs/gamedev-team/wave-98/00-synthesis.md:28` lists it under "Not accepted now (… world ambience zones; next)"; it appears in neither the Wave-99 nor Wave-100 documents; the live grep for `setAmbienceOverride`, `worldAmbienceFor`, `WORLD_ZONE_AMBIENCE`, `createStereoPanner` returns nothing and `src/game/audio.ts:260` is still `void opts.pan;`.

- **Dirty-tree caveat.** The actor-voice pack is uncommitted; its docs still describe the 49-cue world ("no asset files or network", `docs/arena-breeding-gambling.md:75`). `67a6d28` did not include it. The TTS removal is also uncommitted and no wave-101 report mentions it. Only the files and line ranges named here were audited.

## Evidence inspected

- **Docs and prior verdicts**
  - `docs/gamedev-team/wave-98/09-audio-engineer.md` (158 lines, the format model and the Wave 96 contract baseline — cue counts, per-style timelines and peaks, A-98-01…A-98-05, W2-AUDIO-98-01).
  - `docs/gamedev-team/wave-98/00-synthesis.md:28` (W2-AUDIO-98-01: "world ambience zones; next" — not accepted); grep over `docs/gamedev-team/wave-99/` and `wave-100/` returns no `W2-AUDIO-98-01`.
  - `docs/civic-art-direction.md:665–690` — the "Voices — the cast speaks" section (`:669` profiles, `:671` **Wired:** unlock / question / verdict / ♪ Speak dossier), and the "Wave 96 — the finisher score" paragraph at `:687` ("`ARENA_SFX_CUES` grew **37 → 49**").
  - `docs/arena-breeding-gambling.md:75` — "all arena sound is procedural Web Audio — no asset files or network".
  - `docs/gamedev-team/wave-101/04-eugenicist-doctrine.md` (peer seat report present at read time; used only for format).

- **Arena source**
  - `src/game/arenaAudio.ts` — catalogue ids/durations `:136–169` and Wave-2 additions `:170–230`; `ARENA_SFX_LIMITS`; `PRIORITY_CUES`; `CUE_MIN_GAP_MS` (`:1126–1127` hero_motif 1200 / imperator_motif 1400); `CUE_MUSIC_DUCK` (`:1194–1195` hero `[0.42, 2500, 1000]`, imperator `[0.38, 2600, 1100]`); `playCueInternal` `:2247–2311` (per-cue gap `:2268–2270`, 40-voice guard `:2272`, ledger `:2275`, sample branch `:2293–2297`, procedural scheduling `:2299–2306`); `tryPlayArenaActorSample` import `:23`; `playArenaMotif` `:2488–2498`; `activeVoices` `:1623`; `activeVoices.add` `:1811`; diagnostics `:2368`.
  - `src/game/arenaActorAudio.ts` (349 lines, new) — `ARENA_ACTOR_SAMPLE_DEFS` 21 entries; markers `data-arena-actor-audio-loaded` / `-state`; `attachArenaActorAudio` `:191–234`; `tryPlayArenaActorSample` `:247–292` (buys a `createBufferSource` + `createGain`, `gain.value = clamp(volume, 0, 2)`, `when = currentTime + 0.005 + clamp(delay, 0, .5)`, direct `ctx.destination`); `disposeArenaActorAudio` `:295–321`; mute subscription `:220–225`.
  - `src/components/CombatArena3D.tsx` — attach/detach effect `:1993–2008`; terminal audio `:2030`; surge `:2072`; hero motif `:3538–3539`; `case 'combo'` imperator motif `:3921–3924`; beat literal `:4573–4576`; after-sting literal `:4702–4706`; `arenaShow` `:1717–1719`; `stopArenaAudio` cleanup `:2088`.
  - `src/game/arenaShow.ts:1297` — the `kind: 'combo'` visual event carries `unitId: strike.attackerId` (hero-owned combos are generated).
  - `src/game/arenaFinisher.ts` — `finisherSoundTimeline` (unchanged; probed live for six styles + humiliation); `finisherImpactDelay` `:264`.

- **TTS source and its removal**
  - `src/game/voiceEngine.ts:1315` (`export const voiceEngine = new VoiceDirector()`) — 20-case suite passes; module still exists, still unused.
  - Worktree `grep -rn "voiceEngine" src --include=*.ts --include=*.tsx | grep -v ".test."` → only `src/game/voiceEngine.ts` itself.
  - `git show HEAD:src/App.tsx | grep -n voiceEngine` → `:23` import, `:658` `voiceEngine.unlock()`, `:2894` and `:4258` `voiceEngine.speak(...)`; `HEAD:src/components/VettingSpeechOverlay.tsx` → `:5`, `:194`, `:200`, `:208`; those lines are deleted in the worktree (`git diff HEAD`).
  - `src/game/worldFirstOnboarding.test.ts:115–123` now asserts `app.includes('voiceEngine') === false`, `overlay.includes('voiceEngine') === false`, and no `data-testid="world3d-voice-dossier"`; `src/game/vettingSpeechOverlayUi.test.ts` import allow-list no longer includes `voiceEngine`.
  - mtimes `stat -f "%Sm %N"`: `src/App.tsx` 16:27:59, `VettingSpeechOverlay.tsx` 16:28:02, `ImperiumWorld3DView.tsx` 16:28:05, both tests 16:28:13.

- **City audio source (unchanged this wave)**
  - `src/game/audio.ts:249–262` — `playWorldCue` option `pan?: number`, `:260` `void opts.pan;`; two `pan: pointer.x` callers remain in `ImperiumWorld3DView.tsx`.
  - `src/game/musicEngine.ts:98–105` — the single `world3d` mood with `ambience: 0.34`; master gain `:224`, duck `:312`.
  - `src/components/ImperiumWorld3DView.tsx:8521` — `if (zoneCue) audioEngine.playWorldCue('zone', { zone: zoneCue });`; nothing calls `musicEngine` there.
  - `src/game/worldAudio.ts`, `src/game/musicEngine.ts`, `src/game/audio.ts`, `src/game/arenaFinisher.ts` have no worktree diff against HEAD (`git diff --stat HEAD` audio lines: arenaAudio 497, CombatArena3D 248, App −14, ImperiumWorld3DView −36, VettingSpeechOverlay −34, two tests 8/12).

- **Tests, probes, commands (repo root, snapshot above)**
  - `./node_modules/.bin/tsx -e` catalogue probe: cues 70, recipes 70, dupes 0, missing 0, extra 0; limits JSON; extremes (above). Second probe: recipe end vs `durationMs` for all 70 and layer counts for the 21 actor cues.
  - `./node_modules/.bin/tsx --test src/game/arenaAudio.test.ts src/game/arenaFinisher.test.ts src/game/arenaActorAudio.test.ts src/game/arenaHumiliation.test.ts` → 4 files, 45 + 13 cases pass (28 + 17 + 9 + 4), 0 fail, ~0.87 s.
  - `./node_modules/.bin/tsx --test src/game/voiceEngine.test.ts src/game/musicEngine.test.ts src/game/worldAudio.test.ts src/game/audioEngine.test.ts` → 4 files pass (20 + 8 + 2 + 9).
  - `./node_modules/.bin/tsx --test src/game/worldFirstOnboarding.test.ts src/game/vettingSpeechOverlayUi.test.ts` → 2 files pass (the inverted TTS guards).
  - `npm test` → 262 files, 260 pass, 2 fail (`assetProvenance.test.ts`, `verdictClips.test.ts`; not audio). `./node_modules/.bin/tsc --noEmit` → no diagnostics.
  - `tsx -e` finisher probe: `finisherSoundTimeline` for imperial, vanguard, maedchen, carnifex, gladiator, beast (fatality) and imperial humiliation — onset lists quoted in Verdict.
  - `tsx -e` combo peak probe: `combo_boom + hero_motif` = 19 layers, peak 11 concurrent; `combo_boom + hero_motif + imperator_motif` = 30 layers, peak 13 concurrent at 0.05 s; `hero_motif + imperator_motif` = 23 layers, peak 9 concurrent.
  - `git diff --stat HEAD`, `git status --short | wc -l` (100), per-file `stat` mtimes, `git show HEAD:` greps as quoted above.

## Findings

| ID | Sev | Evidence | Impact / repro | Recommended fix |
|---|---|---|---|---|
| A-101-01 | P1 | `src/components/CombatArena3D.tsx:3538-3539` calls `arenaAudio.playArenaMotif('hero')` for a hero-owned combo in an arena show (no defeat in the batch); the same `playEvent`'s `case 'combo'` at `:3921-3924` still calls `arenaAudio.playArenaMotif('imperator')`. Per-cue gap is keyed by cue id (`src/game/arenaAudio.ts:2268-2270`), so neither call blocks the other; both are priority cues (`:1020`, `:1039`; 12 and 11 layers, both 2.8 s) and both duck (`:1194-1195`). Reachability: `src/game/arenaShow.ts:1297` emits `kind: 'combo'` with `unitId: strike.attackerId`. | Every hero combo in a live show plays the Sovereign's Rise **and** Iron Decree over the same 2.8 s: probe = 30 scheduled layers, 13 concurrent at 0.05 s; the second `duckMusic` (0.38 / 2600 / 1100) overwrites the first (0.42 / 2500 / 1000), so the score ends under the Imperator's duck. The hero's signature moment is muddied and the "Imperator's awe" reaction fires on the hero's own blow. | Gate the Imperator block on `voiceActor !== 'hero'` (or pick one motif via a pure selector in `arenaAudio.ts`), keep `combo_boom`; add a unit pin that a hero combo schedules `hero_motif` only and a non-hero combo `imperator_motif`. |
| A-101-02 | P1 | `docs/civic-art-direction.md:671` still says **Wired:** `voiceEngine.unlock()` in the first gesture, Examinator question + verdict `speak`, `data-testid="world3d-voice-dossier"`. Worktree grep for `voiceEngine` outside tests returns only `src/game/voiceEngine.ts:1315`; the uncommitted diff deletes `src/App.tsx` TTS hunks (HEAD `:23`, `:658`, `:2894`, `:4258`), `VettingSpeechOverlay.tsx` (HEAD `:5`, `:194`, `:200`, `:208`) and the world view Speak button; `src/game/worldFirstOnboarding.test.ts:115–123` was flipped to assert the removal. mtimes 16:27:59–16:28:13, no report or commit explains it. | The cast is silent in this worktree: no first-gesture unlock, no voiced questions, no verdicts, no ♪ Speak button — and the guide the game renders as Codex documentation says the opposite. The engine itself survives with 20 green cases. Contradition is a one-command repro: grep `voiceEngine` in `src` loses all call sites; open `docs/civic-art-direction.md` §Voices. | Decide and make the tree say one thing. Preferred: restore HEAD's four TTS wiring hunks and the two guard tests (the guide already documents them; the engine is intact). If silence is intended, delete the **Wired** paragraph at `:671` (and the ♪ Speak line), record the decision in the wave docs, and keep the flipped guards. |
| A-101-03 | P2 | `src/game/audio.ts:260` still `void opts.pan;`; `src/components/ImperiumWorld3DView.tsx:8521` zone tick calls only `playWorldCue('zone', …)`; grep finds no `setAmbienceOverride`, `WORLD_ZONE_AMBIENCE`, `worldAmbienceFor`, `createStereoPanner` in `audio.ts` / `worldAudio.ts` / `musicEngine.ts` / the view; `src/game/musicEngine.ts:105` is the single `world3d` `ambience: 0.34`. | Wave-98 A-98-02 + A-98-05 unchanged: palace, asylum and amphitheatrum share one continuous bed (crowdSwell peak 0.085 × 0.34 = 0.0289); left/right ground clicks are centred. W2-AUDIO-98-01 was never accepted and nothing implements it. | Land W2-AUDIO-98-01 as written in `docs/gamedev-team/wave-98/09-audio-engineer.md`: `WORLD_ZONE_AMBIENCE` + `worldAmbienceFor` (amphitheatrum .58, forum .30, civic_quarter .24, gate .24, asylum_isle .20, palace .12), `setAmbienceOverride` in `musicEngine`, `StereoPannerNode` in `playWorldCue`, call it on the `zoneCue` tick, reset on unmount/setMood. |
| A-101-04 | P2 | `src/components/CombatArena3D.tsx:4573-4576` sets `data-arena-audio-beats` to the literal `'riser,contact,apex,hush,fall,clatter'` for a fatality; `:4702-4706` appends `,sting` unconditionally. The beast timeline probed now has no `armor_clatter`: gasp@0, riser@290, contact@650/668, apex@690, hush@890, fall@1110, sting@1270 (8 cues, beat slots 7). E2E pins only the hero and humiliation strings. | Telemetry claims a clatter the beast never schedules (8 beats where 7 play); a beast E2E mirroring the hero assertion would fail on the truthful timeline. Wave-98 A-98-01 remains open. | Derive the attribute from `sound`: unique `beat` values with `s ≤ atMs < s + 620` at the strike beat, append `,sting` only when an entry sits at `s + 620`; pin the beast strike `'riser,contact,apex,hush,fall'` and after-sting `'riser,contact,apex,hush,fall,sting'`. |
| A-101-05 | P2 | Recipe end vs advertised ms: `shield_block` 320 → 324 (`src/game/arenaAudio.ts:136`), `impact_flesh` 220 → 230 (`:137`), `coin_win` 650 → 810 (`:152`), `move_step` 140 → 160 (`:162`), `buff_chime` 650 → 770 (`:164`), `crowd_apex` 900 → 1,020 (`:169`). The ledger uses `durationMs / 1000` (`:2275`); the bound test allows +0.6 s. | Wave-98 A-98-03 grew from three cues to six: cue slots are freed 10–160 ms before the audible tail (worst `coin_win` +160); duration-based liveness tests under-count those tails. New actor cues are clean (only these six fail). | Set `durationMs` to recipe max-end + 0.04 for the six and assert `durationMs ≥ recipeEnd − 0.04` across all 70. |
| A-101-06 | P2 | `docs/civic-art-direction.md:687` still says "`ARENA_SFX_CUES` grew **37 → 49**; the twelve new cues"; live catalogue is 70/70 after the 21 actor cues. `docs/arena-breeding-gambling.md:75` still says "all arena sound is procedural Web Audio — no asset files or network", while `src/game/arenaActorAudio.ts:167` fetches `/audio/arena/<file>.m4a` (21 files; `manifest.json` count 21, 172,994 B; `manifest.bytes` match on-disk, 0 clipped samples). | Both docs are gameplay docs the Codex renders: a reader believes the arena has 49 cues and no audio assets. Sample-first/fallback behaviour (`tryPlayArenaActorSample` false ⇒ procedural recipe) is undocumented. | Update the Wave-96 cue count to the live 70 and add the actor-voice table (4 actors × 4 cues, roar/snarl/bite, 2 motifs) + "samples are optional, fetch `/audio/arena/`, fallback procedural"; correct the "no asset files" sentence. |
| A-101-07 | P2 | Sample branch `src/game/arenaAudio.ts:2293-2297` returns after `tryPlayArenaActorSample` succeeds; `activeVoices` is populated only in the procedural schedulers (`:1811`), the 40-voice guard is `activeVoices.size >= 40` (`:2272`), and diagnostics report `activeVoices.size` (`:2368`). Sample sources live in `arenaActorAudio`'s own `state.active` set (`arenaActorAudio.ts:287`). | While a sample-backed actor cue plays, `getArenaAudioDiagnostics().activeVoices` reports 0 for it; the 40-voice ceiling is only enforced for procedural layers. Bound is still ≤ 1 source per sampled cue (cue ledger 10 + 4 priority), so overflow is unlikely — but the diagnostic is false and a future cap-reading consumer would under-count. | Count each scheduled sample source in the same arena voice ledger (or add `sampleVoices` to `ArenaAudioDiagnostics` and include it in the guard), remove on ended/dispose. |

### What changed since Wave 98 (one screen)

| Surface | Wave 98 baseline | Wave 101 worktree | Movement |
|---|---|---|---|
| Arena SFX catalogue | 49 cues / 49 recipes | 70 / 70 after 21 actor cues | extended, bounds held |
| Finisher timelines | 6 styles + humiliation, beast no clatter | re-probed identical | none |
| TTS / cast | **Wired** in guide, call sites in `App.tsx` / `VettingSpeechOverlay.tsx` | call sites removed, guide still says Wired | regression (A-101-02) |
| Hero combo | `imperator_motif` only via `case 'combo'` | `hero_motif` at `:3538-3539` plus `imperator_motif` at `:3921-3924` | new dual motif (A-101-01) |
| City ambience / pan | one `world3d` bed .34, `void opts.pan` | unchanged | still open (A-101-03) |

### How to reproduce the two P1s (read-only commands)

- Double motif — both calls sit in the same `playEvent` handler, `src/components/CombatArena3D.tsx:3538-3539` and `:3921-3924`: `grep -n "playArenaMotif" src/components/CombatArena3D.tsx`. The event that reaches them is emitted at `src/game/arenaShow.ts:1297` (`kind: 'combo'`, `unitId: strike.attackerId`). Neither cue's per-cue gap suppresses the other because the gap map is keyed by cue id (`src/game/arenaAudio.ts:2268-2270`) and the two ids differ (`hero_motif`, `imperator_motif`).

- TTS — `git grep -n "voiceEngine" -- src | grep -v test` prints only `src/game/voiceEngine.ts:1315` in the worktree, while `git show HEAD:src/App.tsx | grep -n voiceEngine` prints four call-site lines and `sed -n '667,672p' docs/civic-art-direction.md` still says **Wired**. `git diff HEAD -- src/App.tsx src/components/VettingSpeechOverlay.tsx src/game/worldFirstOnboarding.test.ts` shows the deletions and the flipped assertions.

- Timeline — `./node_modules/.bin/tsx -e "import { finisherSoundTimeline } from './src/game/arenaFinisher'; console.log(finisherSoundTimeline('beast','fatality').map(e => e.beat + '@' + e.atMs).join(' '))"` prints `gasp@0 riser@290 contact@650 contact@668 apex@690 hush@890 fall@1110 sting@1270` (the two contact taps are the main blow and the off-hand; no `armor_clatter`).

- Catalogue and bounds — `./node_modules/.bin/tsx -e "import { ARENA_SFX_CUES, ARENA_SFX_RECIPES } from './src/game/arenaAudio'; console.log(ARENA_SFX_CUES.length, ARENA_SFX_RECIPES.length)"` prints `70 70`; the focused suite listed above (4 files, 58 cases) re-runs in under one second.

### What held, in W2-AUDIO-16's own terms

1. `ARENA_SFX_CUES` 70 ↔ `ARENA_SFX_RECIPES` 70; all 49 Wave-96 cues and recipes are still present; the 21 actor additions are distinct; every layer ≤ 0.26 gain and ≤ 2.1 s, ≤ 12 layers; only the six legacy cues in A-101-05 end past their advertised duration.

2. `finisherSoundTimeline` reproduces every beat for all six styles; beast has no clatter; humiliation omits apex/hush/clatter/sting; every cue id exists in the catalogue (probe above).

3. The strike beat still schedules `sound.filter(entry => entry.atMs >= s && entry.atMs < s + 620)` through `playArenaCue`, and the sting beat `playArenaCue('brass_sting', { volume: stingCue.volume })`; every delay stays ≤ 500 ms (`playCueInternal` clamps `:2284`), so the riser at s − 360 is never cut.

4. The 500 ms delay clamp, `recentCues` ring (16), per-cue gap table, priority headroom, duck table and mute checks are all in the current bytes (`:2247–2311`, `:2315–2333`); `playArenaMotif` returns null on mute/throttle and never throws (`:2488–2498`).

5. The actor-voice pack is a genuine fallback path: `tryPlayArenaActorSample` returns false when unattached, undecoded, muted, or the context is gone; the procedural recipe then runs. Mute stops active samples (`arenaActorAudio.ts:220–225`), unmount disposes them (`:295–321`), and `arenaVoiceForUnit` resolves hero, imperator, lion, hound only.

6. The arena crowd bed and score were not touched by this wave's diff (`musicEngine.ts`, `audio.ts`, `arenaFinisher.ts` identical to HEAD); Wave 98's PASS on their mechanics therefore carries forward unchanged.

## Wave-2 task

### W2-AUDIO-101-01 — Make the spoken cast true again (restore the TTS wiring or retract the Wired claim)

- **Goal.** Resolve A-101-02 in one small, documented change: the worktree currently ships a working `src/game/voiceEngine.ts` (20 green cases, eight casting profiles) with zero call sites, while `docs/civic-art-direction.md:671` still advertises a wired cast. Preferred outcome: restore the uncommitted TTS removal so the guide's **Wired** paragraph is true again — `voiceEngine.unlock()` inside the first-gesture `startMusic` in `src/App.tsx`, the two verdict `speak(res.feedback, { speaker: 'examinator', priority: 'interrupt', dedupeKey: … })` calls in the answer callbacks, the once-per-inquiry question and duel-call effects in `src/components/VettingSpeechOverlay.tsx`, and the single ♪ Speak dossier button (`data-testid="world3d-voice-dossier"`) in `src/components/ImperiumWorld3DView.tsx`, with `src/game/worldFirstOnboarding.test.ts` and `src/game/vettingSpeechOverlayUi.test.ts` restored to assert that contract. If the lead instead decides silence is the intended design, the task is the same size: delete the **Wired** paragraph at `docs/civic-art-direction.md:669–671`, state "the cast is silent; the TTS engine is dormant" there, keep the flipped guards and record the decision in the wave report. Either way the wave closes with code, docs and guards saying the same thing.

- **Files.** `src/App.tsx`, `src/components/VettingSpeechOverlay.tsx`, `src/components/ImperiumWorld3DView.tsx`, `src/game/worldFirstOnboarding.test.ts`, `src/game/vettingSpeechOverlayUi.test.ts`; `docs/civic-art-direction.md` (§Voices, `:665–672`). Add `docs/gamedev-team/wave-102/` report line. No `voiceEngine.ts` logic change, no audio cue/recipe change.

- **Acceptance.** (a) `grep -rn "voiceEngine" src --include='*.ts' --include='*.tsx' | grep -v '\\.test\\.'` lists call sites in `src/App.tsx`, `src/components/VettingSpeechOverlay.tsx` and `src/components/ImperiumWorld3DView.tsx` (or, in the silence branch, `docs/civic-art-direction.md` no longer contains "Wired:" and contains "silent"/"dormant"). (b) `./node_modules/.bin/tsx --test src/game/worldFirstOnboarding.test.ts src/game/vettingSpeechOverlayUi.test.ts src/game/voiceEngine.test.ts` passes. (c) `./node_modules/.bin/tsc --noEmit` clean. (d) `voiceEngine.speak` is guarded by the existing shared mute (the engine already stops on `audioEngine` mute at `voiceEngine.ts:1362`). (e) No other doc claim ("Wired:", ♪ Speak, `world3d-voice-dossier`) contradicts the chosen outcome.

- **Do not.** Do not delete `src/game/voiceEngine.ts` or its 20 tests; do not reword the guide while leaving the code silent; do not touch the arena cue additions or the hero-combo fix (A-101-01 is a separate follow-up).

## Confidence

- **High** on the cue-count and bounds facts: a live module probe returned 70/70 with no missing/duplicate id, all 21 actor cues had their layer counts, layer gains and recipe ends printed, and the 45 + 13 focused cases passed in this session.

- **High** on W2-AUDIO-16 still holding: the six-style + humiliation timelines were re-derived from `finisherSoundTimeline` in this session and match the Wave-96/98 numbers; `arenaFinisher.ts` has no worktree diff and the scheduling call sites are unchanged in the diff.

- **High** on A-101-01: both `playArenaMotif` calls are literal lines in the same `playEvent`, gap lookup is per cue id, both cues exist with the quoted duck entries, and the combo event's `unitId` is `strike.attackerId` (`arenaShow.ts:1297`). The peak count (13 concurrent) is a deterministic layer-interval computation from the live recipes, not a listening test.

- **High** on A-101-02: worktree grep for `voiceEngine` outside tests returns only the engine; `git show HEAD:` shows the deleted lines; the guard tests were read in their flipped form; docs line 671 was read verbatim.

- **Medium** on audibility and masking judgements (double motif "muddied", district beds "same"): these come from gain/duck arithmetic and the probe, not from an AudioContext hearing test. No loudness capture or device playback was made.

- **Medium** on the full-suite status: the fleet ran green for all audio files but ended 260/262 with `assetProvenance.test.ts` and `verdictClips.test.ts` failing; those are outside the audio surface (cast clips / asset provenance) and may be concurrent peer edits, not investigated.

**Unverified**

- No app was started; no browser, WebGL, E2E, build or listening test. Real `decodeAudioData` of the 21 m4a files in a browser, the `loaded/21` marker transition, and fetch timing under the arena's first cues were not observed — only the manifest/disk facts and the 9-case mock suite.

- No real-context measurement of the hero-combo double motif (or of any cue) was taken; the peak numbers are computed from recipes, and the "second duck wins" statement rests on `duckMusic` fanning out each call (`src/game/audio.ts:100–111`), not on a live listener.

- The full unit fleet was run twice: 262 files, 260 pass, 2 fail (`assetProvenance.test.ts`, `verdictClips.test.ts`); the two failures were not triaged because they are outside audio. `node scripts/test-parity.mjs`, `npm run wave:check` and `npm run build` were not run by this seat (the gate is the lead's).

- `docs/gamedev-team/wave-101/` sibling reports other than `04-eugenicist-doctrine.md` were not read; the Wave-100 synthesis was not read beyond grepping for `W2-AUDIO`.

- Whether the TTS removal is a deliberate lead decision or an in-flight peer edit could not be determined from the tree: no commit, doc or wave-101 report mentions it. The report treats it as an unexplained contradiction.

- The 21 m4a files were verified by manifest byte counts / md5-existence assertions in the suite and `file`; their perceptual quality and AAC decode fidelity were not auditioned.

Only file written is this report. No app/tests/git changes.
