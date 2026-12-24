# Wave 102 — Lane E report

**Date:** 2026-12-24 (Europe/Brussels) · **Lane:** E audio voice (`w102-audio`, shared task `task-102`) · **Item:** E1 W2-AUDIO-101-01 · **Wave input:** `docs/gamedev-team/wave-101/00-synthesis.md` §"Lane E — audio voice" and `docs/gamedev-team/wave-101/09-audio-engineer.md` (A-101-01 / A-101-02)

## Verdict

**PASS — E1 W2-AUDIO-101-01 shipped on the honest (retraction) branch, plus the one-leitmotif arena fix.** The worktree's `voiceEngine` is fully implemented and unit-tested but has **zero non-test call sites**, so the cast is mute; instead of restoring four removed call sites and un-pinning two guard tests, the civic art-direction guide now says so (`docs/civic-art-direction.md:667` retitled "Voices — the TTS engine, not wired", `:671` rewritten as an explicit retraction). Three sibling voice claims in the same guide (`:120`, `:171`, `:185`) were retracted with it. In `CombatArena3D.tsx`: a hero-owned arena combo now plays only `hero_motif`; the Imperator's visual `'awe'` reaction still fires, and only non-hero combos play `imperator_motif`. One lead-authorized pin-track edit updates the literal regex at `src/game/arenaPlayability.test.ts:777` to the new combo block; no other assertion, case name or count in that file was touched by this lane.

**Measured gates:** `npm run lint` exit 0. The 58-case SFX set from the Wave-101 report is green: `arenaAudio` 28 + `arenaFinisher` 17 + `arenaActorAudio` 9 + `arenaHumiliation` 4 = **58 cases, 4 files pass**. The wider audio set is also green: those four files plus `voiceEngine` 20, `musicEngine` 8, `audioEngine` 9, `voiceProse` 6 and `worldAudio` 2 = **9 files / 103 cases pass** (99 in the eight non-humiliation files + 4). `arenaPlayability.test.ts` is back to **25/25** after the pin update. Not run (per brief): full `npm test`, `npm run build`, parity, E2E.

## Evidence inspected

### 1. The worktree has no live `voiceEngine` call site

Command (non-test sources):

```
grep -rn "voiceEngine" src --include=*.ts --include=*.tsx | grep -v "\.test\.ts"
```

returns only `src/game/voiceEngine.ts` itself: the header API comment at `:10–13`, the optional server-adapter comment at `:459`, the singleton at `:1315` (`export const voiceEngine = new VoiceDirector()`), diagnostics wrappers at `:1320`/`:1351`, the mute listener call at `:1362` and the default export at `:1368`. No component or `App.tsx` imports it.

`git diff HEAD` for the three formerly wired files shows only deletions (no peer edits are mine):

| File | Removed at HEAD (before) | Worktree state (after) |
| :--- | :--- | :--- |
| `src/App.tsx` | import `:23`; first-gesture `voiceEngine.unlock()` in `startMusic`; verdict `voiceEngine.speak(...)` in both `onAnswerVetting` callbacks (HEAD `:2894`, `:4258`) | no `voiceEngine` token; `audioEngine.playVettingVerdict(...)` remains |
| `src/components/VettingSpeechOverlay.tsx` | import and three effects (question/duel speech, near-agent stop, unmount stop) | no `voiceEngine` token; the duel call `All four inquiries are recorded. Only the sand remains.` stays as on-screen text |
| `src/components/ImperiumWorld3DView.tsx` | `voiceSpeakerForEntity` helper and the `data-testid="world3d-voice-dossier"` **♪ Speak** button | neither exists in the world view |

### 2. Guard tests already pin the mute state

- `src/game/worldFirstOnboarding.test.ts:115–123` — case "TTS wiring voices the Trial, the dossier Speak button and the first gesture": asserts `app.includes('voiceEngine') === false`, no `speaker: 'examinator'` in App, `overlay.includes('voiceEngine') === false`, the duel call stays unvoiced, no `data-testid="world3d-voice-dossier"`, no `voiceSpeakerForEntity(selectedEntity.id)`.
- `src/game/chanceryStory.test.ts:635` — `assert.equal(world.includes('world3d-voice-dossier'), false, 'dossier Speak button removed')`.
- `src/game/arenaAudio.test.ts:203` — `arenaActorVoiceForUnit('hero') === 'hero'`; `:204–207` pin the other actor voices; `:276–279` pin `playArenaMotif` returning `null` for non-hero/non-imperator voices.
- `src/game/voiceEngine.test.ts` — 20 cases green, including the mute listener and queue semantics; the module compiles and runs, it is simply unused.

This is why restoration would have been the larger, riskier change (re-add the four call sites and flip two guard suites), while retraction makes every user-visible claim true without touching the live voice path. The task explicitly allows either branch.

### 3. Doc lines before the retraction

- `docs/civic-art-direction.md:667` — heading `### Voices — the cast speaks`.
- `docs/civic-art-direction.md:671` — began `**Wired:** voiceEngine.unlock() runs inside the existing first-gesture music start; the Examinator reads the current question and the duel call once per inquiry (VettingSpeechOverlay effect), and every verdict is spoken by the App.tsx answer callbacks... Each dossier has one explicit ♪ Speak button (world3d-voice-dossier)...`.
- `docs/civic-art-direction.md:120` — "the dossier **♪ Speak** button casts him with the `libitinarius` TTS profile".
- `docs/civic-art-direction.md:171` — "The Tapster and hall are mapped to the `narrator` voice."
- `docs/civic-art-direction.md:185` — "Voice: Markus → `markus`, hall/scribe → `narrator`."
- `src/game/voiceEngine.ts:1–20` — public API and the note that mute follows `audioEngine`; `:1315–1368` singleton/diagnostics.

### 4. The dual-leitmotif call sites (before)

`src/components/CombatArena3D.tsx` (HEAD/worktree before this lane):

- `:3533` — `const voiceActor = arenaActorVoiceForUnit(unitById.get(ev.unitId));`
- `:3538–3539` (now `:3540–3542`) —
  `if (ev.kind === 'combo' && voiceActor === 'hero' && arenaShow && !hasDefeatEvent) { arenaAudio.playArenaMotif('hero'); }`
- `:3921–3924` (now `:3925–3928`) —
  `if (arenaShow && !hasDefeatEvent) { sceneRef.current?.stadium.triggerImperatorReaction?.('awe'); arenaAudio.playArenaMotif('imperator'); }`

Both run inside the same `playEvent` closure for the same `combo` event, so a hero-owned combo in an arena show with no defeat in the batch fired `hero_motif` **and** `imperator_motif`. `arenaAudio.playArenaMotif` maps `'hero' → 'hero_motif'` and `'imperator' → 'imperator_motif'` (`src/game/arenaAudio.ts:2488–2497`). `arenaPlayability.test.ts:777` regex-pinned the old block verbatim.

### 5. Other calls that touch the same motif (unchanged, for clarity)

- `src/components/CombatArena3D.tsx:2030` — victory/defeat horn path plays `'hero'` or `'imperator'` by phase.
- `:2072` — the Wave 10 surge beat plays `'imperator'`; `arenaPlayability.test.ts:921` pins that it stays in the surge path, untouched.
- `src/components/CombatArena3D.tsx:2072` and the two combo sites are counted by `arenaPlayability.test.ts` (`triggerImperatorReaction?.(` × 4: approve, rage, combo awe, surge awe) — count still 4.

## Findings

| ID | Severity | Evidence | Resolution |
| :--- | :--- | :--- | :--- |
| E-01 | P1 | `docs/civic-art-direction.md:671` said **Wired** while a non-test grep found only `src/game/voiceEngine.ts`; removal visible in `git diff HEAD` for `App.tsx`, `VettingSpeechOverlay.tsx`, `ImperiumWorld3DView.tsx` | **Fixed (retraction).** `:667` heading now "Voices — the TTS engine, not wired"; `:671` begins "**Not wired (retracted in Wave 102 — the earlier "Wired" claim was false):**" and lists the four removed call sites, the two guard tests, and that restoring speech was not attempted |
| E-02 | P2 | Same false claim leaked into `docs/civic-art-direction.md:120`, `:171`, `:185` (dossier ♪ Speak, entity→speaker mappings) | **Fixed.** `:120` says there is no ♪ Speak button and no TTS call site; `:171`/`:185` say no TTS voice is wired and point at the retracted section |
| E-03 | P1 | Hero combo fired both `playArenaMotif('hero')` (`CombatArena3D.tsx:3540–3542`) and `playArenaMotif('imperator')` (`:3927`) in the same `playEvent` | **Fixed.** `:3927` is now `if (voiceActor !== 'hero') arenaAudio.playArenaMotif('imperator');`; `triggerImperatorReaction?.('awe')` at `:3926` still runs for hero combos. Non-hero combos still play `imperator_motif`; hero combos play only `hero_motif`; a defeat in the batch still suppresses both; `hasDefeatEvent` gate untouched |
| E-04 | P2 | `src/game/arenaPlayability.test.ts:777` pinned the old exact combo block with a regex, so E-03 broke a 25-case non-audio suite | **Fixed under explicit lead authorization (pin-track edit).** Only the literal regex at `:777` changed; before/after below. Case name, `assert.match` count and all other lines were already peer-modified in the dirty worktree and were not touched by this lane. Suite green 25/25 |
| E-05 | P2 / open | `docs/civic-life-and-quarter.md:234` still says the dossier **♪ Speak** button casts the `libitinarius` TTS profile | **Reported only — out of Lane E write scope.** Lead or a follow-up lane should retract it the same way |
| E-06 | info | `docs/gamedev-team/LEARNINGS.md:51` records the historical "engine + core wiring done" state and `docs/gamedev-team/wave-2/audio-tts.md` is the historical delivery report | Not edited (append-only/ historical docs are outside this report's truthful-claim sweep). The engine itself remains strong: `voiceEngine.ts:1315` singleton, 8 profiles, 20-case suite green, mute listener intact at `:1362`; it is dormant, not deleted |
| E-07 | info | `arenaAudio.playArenaMotif('hero')` remains throttled inside the engine (`arenaAudio.ts` `CUE_MIN_GAP_MS` 1200 ms for hero, 1400 ms for imperator, per Wave-101 report) | Kept — no throttle, mix or duck change |

### Exact before → after (this lane's edits only)

**A. `src/components/CombatArena3D.tsx` — hero-combo comment and the one-linear guard (net +4 comment lines, 1 conditional).**

Before (`:3921–3924`):

```ts
if (arenaShow && !hasDefeatEvent) {
  sceneRef.current?.stadium.triggerImperatorReaction?.('awe');
  arenaAudio.playArenaMotif('imperator');
}
```

After (`:3925–3928`, comment at `:3921–3924`):

```ts
if (arenaShow && !hasDefeatEvent) {
  sceneRef.current?.stadium.triggerImperatorReaction?.('awe');
  if (voiceActor !== 'hero') arenaAudio.playArenaMotif('imperator');
}
```

The hero side (`:3540–3542`) kept its condition `ev.kind === 'combo' && voiceActor === 'hero' && arenaShow && !hasDefeatEvent`; only its comment block was expanded to say the Imperator's motif below is skipped for the hero. No other part of `CombatArena3D.tsx` was touched by this lane (the file also carries peer work from earlier waves in the shared worktree).

**B. `docs/civic-art-direction.md` — retraction, same line count (in-line replacements).**

| Line | Before (literal quote) | After (literal quote) |
| :--- | :--- | :--- |
| `:667` | `### Voices — the cast speaks` | `### Voices — the TTS engine, not wired` |
| `:671` | `**Wired:** voiceEngine.unlock() runs inside the existing first-gesture music start; ...` | `**Not wired (retracted in Wave 102 — the earlier "Wired" claim was false):** the engine is present and unit-tested, but there are **zero non-test voiceEngine call sites** in the app, so the cast is mute. ...` |
| `:120` | `... and the dossier **♪ Speak** button casts him with the libitinarius TTS profile.` | `... There is **no** dossier **♪ Speak** button and **no** TTS call site — voiceEngine is unwired and the cast is mute (see *Voices — the TTS engine, not wired* below).` |
| `:171` | `The Tapster and hall are mapped to the narrator voice.` | `No TTS voice is wired for the Tapster or hall (the former dossier Speak mapping was removed; see *Voices — the TTS engine, not wired*).` |
| `:185` | `Voice: Markus → markus, hall/scribe → narrator.` | `TTS: no voice is wired for Markus, the hall or the scribe (see *Voices — the TTS engine, not wired*).` |

The replacement `:671` paragraph states what was removed (`App.tsx` first-gesture `unlock` + both verdict `speak` calls, the overlay's question/duel speech, the world view's dossier Speak button and `voiceSpeakerForEntity`), that `src/game/worldFirstOnboarding.test.ts` pins the removal, that the engine's mute listener is dormant without a caller, and that restoring speech means re-adding the four call sites — not attempted in this wave.

**C. `src/game/arenaPlayability.test.ts:777` — the single authorized regex pin.**

Before (literal):

```js
/if \(arenaShow && !hasDefeatEvent\) \{\s*sceneRef\.current\?\.stadium\.triggerImperatorReaction\?\.\('awe'\);\s*arenaAudio\.playArenaMotif\('imperator'\);\s*\}/
```

After (literal):

```js
/if \(arenaShow && !hasDefeatEvent\) \{\s*sceneRef\.current\?\.stadium\.triggerImperatorReaction\?\.\('awe'\);\s*if \(voiceActor !== 'hero'\) arenaAudio\.playArenaMotif\('imperator'\);\s*\}/
```

No other literal or assertion in `arenaPlayability.test.ts` was changed by this lane; the file's other 4-hunk diff against HEAD is pre-existing peer pin work. Parity counts for the file are unchanged (still one `assert.match` call with the same case name).

## Verification (executed, 2026-12-24)

| Command | Result |
| :--- | :--- |
| `npm run lint` | exit 0 (`tsc --noEmit`, no output) |
| `./node_modules/.bin/tsx --test src/game/arenaAudio.test.ts src/game/arenaFinisher.test.ts src/game/arenaActorAudio.test.ts src/game/arenaHumiliation.test.ts` | 4 files pass — 28 + 17 + 9 + 4 = **58 cases** |
| `./node_modules/.bin/tsx --test src/game/arenaAudio.test.ts src/game/arenaFinisher.test.ts src/game/voiceEngine.test.ts src/game/musicEngine.test.ts` | 4 files pass — 28 + 17 + 20 + 8 = 73 cases |
| `./node_modules/.bin/tsx --test src/game/audioEngine.test.ts src/game/voiceProse.test.ts src/game/worldAudio.test.ts src/game/arenaActorAudio.test.ts` | 4 files pass — 9 + 6 + 2 + 9 = 26 cases |
| `./node_modules/.bin/tsx --test src/game/arenaPlayability.test.ts src/game/worldFirstOnboarding.test.ts` | 25 + 4 cases pass after the pin update and retraction |
| `grep -rn "voiceEngine" src --include=*.ts --include=*.tsx \| grep -v "\.test\.ts"` | only `src/game/voiceEngine.ts` (dormant engine) |

Note: `src/game/audio.test.ts` named in the task's file-scope list does not exist; the older engine's suite is `src/game/audioEngine.test.ts` (9 cases, green). The "58 cases" from the Wave-101 brief is the four SFX files above, not the whole audio set.

## Wave-2 task

**W2-AUDIO-102-01 — Restore the spoken cast, or document the permanent silence (owner: next landscape audio seat).** Goal: decide the product question the retraction only made honest. Preferred branch: re-add the four removed `voiceEngine` call sites — `voiceEngine.unlock()` in `App.tsx`'s existing first-gesture `startMusic`, question + duel speech in `VettingSpeechOverlay.tsx`, verdict `speak(..., { speaker: 'examinator', priority: 'interrupt' })` in both `onAnswerVetting` callbacks, and the dossier **♪ Speak** button + `voiceSpeakerForEntity` in `ImperiumWorld3DView.tsx` — and flip the guard assertions in `src/game/worldFirstOnboarding.test.ts:115–123` and `src/game/chanceryStory.test.ts:635` accordingly. If product prefers silence, instead delete the dead `voiceEngine` mention from `LEARNINGS.md` history notes in a new appendix and retract `docs/civic-life-and-quarter.md:234` (left open as E-05). **Files:** `src/App.tsx`, `src/components/VettingSpeechOverlay.tsx`, `src/components/ImperiumWorld3DView.tsx`, `src/game/worldFirstOnboarding.test.ts`, `src/game/chanceryStory.test.ts`, `docs/civic-art-direction.md`, `docs/civic-life-and-quarter.md`; lead refreshes `scripts/test-parity-manifest.json` after the guard-test edits. **Acceptance:** non-test `grep -rn voiceEngine src` lists the call sites (or the guide has no remaining "wired" claim anywhere); focused audio suites + `worldFirstOnboarding.test.ts` + `chanceryStory.test.ts` green; `npm run lint` exit 0; no audible-speech assertion in E2E. **Out of scope:** new voices, zone ambience (W2-AUDIO-98-01), engine profile changes. **Runner-up:** W2-AUDIO-102-02 — extract the combo choice into a tiny pure helper (e.g. `comboMotifForActor(voiceActor): 'hero' | 'imperator'`) with a unit case pinning `'hero' → only hero` and `non-hero → only imperator`, so the one-leitmotif contract is guarded by behaviour rather than only a source regex.

## Confidence

**High** on the retraction: the non-test grep, the `git diff HEAD` deletions, and the two guard tests independently agree that no `voiceEngine` call site remains; the rewritten `:667/:671` text and the three sibling retractions were applied in-line and read back at the same line numbers.

**High** on the leitmotif change: `voiceActor` is the same per-event value used by the hero branch (`CombatArena3D.tsx:3533`), so the `!== 'hero'` guard at `:3927` removes only the duplicate `imperator_motif` while leaving the visual `'awe'` reaction, the defeat-batch suppression, the surge beat (`:2072`), and all non-hero combos intact; `arenaPlayability.test.ts` 25/25 and lint 0 confirm compilation and the updated pin.

**Unverified:** full `npm test` (not run per brief), `npm run build`, parity script, any E2E (arena fatality/humiliation/verdict), browser-observed audio output, and a runtime instrumentation of the one-motif behaviour (the guard is source-level plus unit/typecheck; no headless Web Audio probe was run by this lane). Also unverified: whether other docs outside my file scope carry stale "voice wired" claims — only `docs/civic-life-and-quarter.md:234` was spotted by grep.

**Footer:** only doc files written by this lane are this report and the retraction edits in `docs/civic-art-direction.md` at lines `120`, `171`, `185`, `667`, `671`; the only code files touched are `src/components/CombatArena3D.tsx` (the two leitmotif blocks at `:3536–3542` and `:3921–3928`) and `src/game/arenaPlayability.test.ts:777` (one regex literal, lead-authorized in message `m00116`). No git operations, no `scripts/test-parity-manifest.json` edit, no other file, no peer work reverted.
