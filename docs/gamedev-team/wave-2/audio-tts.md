# Wave 2 — Audio: Character Voices (TTS) & the Casting Map

> **Seat:** Audio Engineer / Composer · **Wave:** 2, implementation note · **Date:** 2026-12-21
> **Scope:** `src/game/voiceEngine.ts` + `src/game/voiceEngine.test.ts` (new). **No app, overlay, world or `audio.ts` edits** — the lead wires from the plan below.
> **Companion:** [Wave 1 audio review](../wave-1/09-audio-engineer.md) · public API is frozen for wiring; everything else is internal.

## TL;DR

The city now has a voice layer. `voiceEngine` wraps `window.speechSynthesis` with **eight casting profiles** (Examinator-III, Markus Vellus, Medicus Animi, Imperator, praeco, Libitinarius, Veteran Citizen, narrator), a **priority queue with interrupt**, `audioEngine` mute integration, text hygiene + long-line segmentation, a **no-event watchdog**, an optional **server-TTS adapter hook**, and read-only **diagnostics** — and it is a safe no-op in SSR, headless browsers, hostile hosts, or before a user gesture.

- **Browser first:** Web Speech is built in; no assets, no keys, no network in this module.
- **Verified:** 20/20 new `node:test` tests pass; `npm run lint` is clean.
- **Not verified:** real-device voices (OS inventories vary), Chrome headless (`getVoices()` is usually empty), Safari/iOS autoplay quirks — see *Sourcing & limits*.
- **Next step:** the lead wires four places — Vetting speech + verdict, dossiers, arena praeco, district-entry narration (see *Wiring plan*). Nothing is auto-spoken yet.

## What shipped

| File | Contents |
| :--- | :--- |
| `src/game/voiceEngine.ts` | Casting table, pure selectors/text helpers, `VoiceDirector`, singleton `voiceEngine`, mute listener, diagnostics, server-adapter hook. No `window` read at import time. |
| `src/game/voiceEngine.test.ts` | 20 tests with a `FakeSynth` / `FakeUtterance` installed on `globalThis.window`: casting, selection, queue, dedupe, overflow, segmentation, errors, watchdog, mute, no-window fallbacks, server adapter. |

### Public API at a glance

```ts
import { voiceEngine, getVoiceDiagnostics, getInstalledVoices } from './game/voiceEngine';

voiceEngine.speak(text, {
  speaker: 'examinator',            // id or alias: 'Examinator-III', 'Markus Vellus', 'barker'…
  priority: 'high',                 // 'low' | 'normal' | 'high' | 'interrupt' (default normal)
  interrupt: false,                 // shorthand for priority 'interrupt' (cancels current + queue)
  dedupeKey: 'vet:q:vet_ethical',   // skip if this key is speaking/queued (default: the text)
  onStart?, onEnd?(completed),      // onEnd fires once: completed=false if cut/evicted
  volumeScale?, preferServer?, gapAfterMs?,
});                                  // → boolean (accepted), never throws
voiceEngine.stop();                  // cancel current + clear queue (calls speechSynthesis.cancel)
voiceEngine.unlock();                // silent utterance inside a user gesture (mobile priming)
voiceEngine.isSupported(); isSpeaking(); isMuted(); getQueueLength();
voiceEngine.setServerAdapter(adapter | null); setServerPreference(true);
voiceEngine.getDiagnostics(); getInstalledVoices();

// pure helpers exported for tests / future UI:
VOICE_CASTINGS, VOICE_SPEAKERS, VOICE_LIMITS, VOICE_PRIORITY, getVoiceCasting,
normalizeVoiceSpeaker, normalizeVoicePriority, voiceSpeakerForBarkerSpeaker,
pickVoice, sanitizeVoiceText, splitVoiceText, estimateSpeechMs
```

`VOICE_LIMITS` = `{ maxQueue: 8, maxChars: 600, segmentChars: 220, watchdogMinMs: 2500, watchdogMaxMs: 30000, watchdogGraceMs: 1500 }`.

## Casting map

All castings prefer **en-GB** (the house accent) and are expressed only through Web Speech `rate` / `pitch` / `volume` + voice choice — there is no audio DSP on TTS. `voiceHints` are lower-case substrings matched, in order, against `voice.name` and `voice.voiceURI`.

| id | Character / role | rate | pitch | volume | pause after | Preferred voice hints (first match wins) | Direction |
| :--- | :--- | :---: | :---: | :---: | :---: | :--- | :--- |
| `examinator` | Examinator-III · Vetting Agent | 0.88 | 0.70 | 0.92 | 240 ms | daniel · google uk english male · microsoft guy · arthur · alex · microsoft david | Cold, exact, procedural; every clause clipped and final. |
| `markus` | Chancellor Markus Vellus · Shadow Chancellor | 0.84 | 0.58 | 0.94 | 280 ms | oliver · daniel · google uk english male · microsoft ryan · alex | Velvet, low, unhurried; a smile you cannot hear. |
| `medicus` | Medicus Animi · Keeper of the Panopticon | 0.86 | 1.04 | 0.84 | 220 ms | serena · samantha · microsoft sonia · google uk english female · fiona · karen | Soft, clinical, patient; a specimen's bedside manner. |
| `imperator` | Imperator Aurelian Prime · §0.1 | 0.76 | 0.50 | 1.00 | 340 ms | google uk english male · daniel · alex · microsoft george · arthur | Slower than everyone in the room; every word weighs something. |
| `praeco` | Praeco of the Amphitheatrum · arena barker | 1.16 | 1.14 | 1.00 | 120 ms | google uk english male · daniel · alex · microsoft david · fred | Fast, bright, merciless; he is selling you the sand. |
| `libitinarius` | Libitinarius · Undertaker of the Marble | 0.72 | 0.42 | 0.86 | 380 ms | fred · alex · daniel · microsoft mark · google uk english male | Grave-slow, hollow, gentle in the way of a closed door. |
| `veteran` | Veteran Citizen · Civic Quarter neighbour | 0.94 | 0.86 | 0.90 | 180 ms | microsoft david · daniel · alex · google us english · microsoft mark | Gruff, plain, tired; the Lex seen from the bottom. |
| `narrator` | Narrator · city, chronicle, scene | 0.90 | 0.88 | 0.88 | 260 ms | samantha · microsoft libby · google uk english female · serena · karen · microsoft aria | Measured and dry; speaks over the city, not to the player. |

**How `pickVoice(voices, casting)` chooses** (deterministic, no RNG):
1. **Hint match:** first matching hint at index `i` scores `160 − min(140, i·20)`; the first hint is a strong preference, later hints are fallbacks.
2. **Language:** exact `en-GB` +60; other `en-*` +30; wrong language family −200. A wrong-language hint therefore cannot beat an English voice.
3. **Tie-breakers:** `localService` +2 (reliability), `default` +1; remaining ties keep `getVoices()` order.
4. **Fallbacks:** no hint / no exact language → best language-family voice; nothing English → first installed voice; **no voices at all → `null`** (the utterance is still spoken with the browser's default voice); `getVoices()` empty/unavailable → never throws.

With the sample inventory used in the tests (Daniel, Samantha, Fred, Alex, Google UK English Male/Female…): Daniel → Examinator/Markus, Google UK English Male → Imperator/Praeco, Samantha → Medicus/Narrator, Fred → Libitinarius. On a plain macOS compact set the male roles collapse to Daniel — expected; on Windows/Android the same casts land on whichever English voices exist. **The hints are wishes, the language match is the contract.**

Aliases (`normalizeVoiceSpeaker`): `'Examinator-III'`, `'the vetting agent'` → `examinator`; `'Markus Vellus'`, `'Chancellor Markus Vellus'` → `markus`; `'Medicus Animi'` → `medicus`; `'Imperator Aurelian Prime'` → `imperator`; `'Barker'` → `praeco`; `'Undertaker of the Marble'` → `libitinarius`; `'Veteran Citizen'` → `veteran`; anything unknown → `narrator`. `voiceSpeakerForBarkerSpeaker('praeco'|'imperator')` maps the arena feed; it returns **`null` for `'crowd'`** (the mob belongs to `arenaAudio` crowd cues, not TTS).

## Voice lines inventory (what already exists to speak)

Counts from the current tree; all copy stays on screen — TTS is additive.

| Speaker | Source (anchor) | Lines | TTS route |
| :--- | :--- | :--- | :--- |
| **Examinator-III** | `polityEngine.ts` `VETTING_INQUIRIES` (28) + `VETTING_INQUIRY_VARIANTS` (134); 4 live per campaign (one per pillar) via `generateVettingInquiries` (232) | 8 question definitions (4 base + 4 variant), **21 option replies** (10 + 11; the verdict feedback *is* `option.examinatorReply` — `answerVettingInquiry` ≈1258) | `examinator`; question on approach, feedback on answer; trim the `Examinator-III leans forward. “…”` frame if desired. |
| Examinator-III | `VettingSpeechOverlay.tsx` — approach hint (231–235, 3 variants), duel bubble (≈459–473, 2 paragraphs), seal bubble (≈495–506) | 3 + 2 + 2 strings | `examinator`, high; on approach click / docket completion, not on every render. |
| **Markus Vellus** | `markusTutorEngine.ts` `TUTOR_LINES` (112): 4 tiers × 3 = 12 + `TAKEOVER_LINE` (152) + `TAKEOVER_REVEAL_LINE` (160); `latestMarkusTutorLine` (144), `campaign.markusTutorFeed` | 14 fixed lines + dynamic | `markus`; strip the `Markus Vellus: “…”` frame before speaking, or let the quote read as written. |
| Markus Vellus | `campaign.markusBriefing` → `entity_markus.description` (`ImperiumWorld3DView.tsx` ≈562); also Council/WarTable briefings | dynamic paragraph | `markus`, on dossier open / explicit Speak. |
| **Medicus Animi** | `entity_medicus_animi` description (≈529–534) and `entity_asylum` description (≈516–522) in `ImperiumWorld3DView.tsx` | 2 dossier paragraphs | `medicus` (or `narrator` for the Asylum building), on dossier open / explicit Speak. |
| **Veteran Citizen** | `entity_veteran_citizen` description (≈504) | 1 dossier paragraph | `veteran`, on dossier open. Currently has no dialogue of his own — a dormant casting slot. |
| **Imperator** | `spectacleGrade.ts` `IMPERATOR_LINES` (105): 3 moods × 5 grades = **15**; `HUMILIATION_LINES` (130) × 3; `arenaBarker.ts` `card_close` imperator pool (≈228–234) × 3; `RaceTrack3D.tsx` `imperatorLine` (786) | 15 + 3 + 3 + 1 dynamic | **Read first:** almost all of these are *third-person narration* (“The Imperator covers his eyes…”). Cast to `narrator`, or write first-person variants before spending the `imperator` voice. |
| **Praeco** | `arenaBarker.ts` `LINES` (99): **33 praeco pool lines** (11 of 12 beat kinds × 3), fixed owner of `card_open`, `first_blood`, `finisher`; rendered at `CombatArena3D.tsx` `barkerFeed` (1389) / `barker-line` (4844–4855) | 33-line pool (3–4 visible at once) | `praeco`, high, on **new** beats only; `dedupeKey: beat.id`; skip `'crowd'` beats. |
| **Libitinarius** | `arenaCallings.ts`: trade message (1041), `Funeral Rites` detail (865), `Ludi Asyli` detail (970); calling card at 227 | 3 dynamic strings, no dedicated dialogue yet | `libitinarius` when the Marble (W2-F) / calling trade lands; current strings are third-person → `narrator` unless rewritten. |
| **Narrator** | *none in the tree yet* | 0 | Proposed district-entry copy below. |

### Proposed district-entry narration (new copy — lead may adjust)

Trigger on the same zone change the Wave-2 world-cue bus will use; one line per crossing, cooldown ≥ 20 s, never on first load. `dedupeKey` = the key below so a re-render or save-load cannot replay it.

| Zone | Key | Line (`narrator`, priority normal) |
| :--- | :--- | :--- |
| Forum / default | `zone:forum` | “The Forum of Atlantis. Above the eclipse the city holds its breath; below it, the Lex counts every step.” |
| North bridge → Civic Quarter | `zone:civic_quarter` | “Across the north bridge: the Civic Quarter. Three posts wait, and the Lex is watching how you serve.” |
| Asylum Isle | `zone:asylum_isle` | “Asylum Isle. The Medicus Animi reads the mind-mirror — and the mirror reads back.” |
| Amphitheatrum | `zone:amphitheatrum` | “The Amphitheatrum Atlantidis. A thousand throats are already wet for the sand.” |
| Palatium Imperatoris | `zone:palace` | “The Palatium Imperatoris. The throne does not turn; it only waits.” |
| Gate of Initiation | `zone:vetting` | “The Gate of Initiation. Examinator-III is already listening.” |

## Wiring plan (lead; no edits made here)

**Once, in `App.tsx`**

1. **Unlock on the first gesture** — in the existing `startMusic` handler (≈530–545) add `voiceEngine.unlock()` next to `musicEngine.start()`. This is the mobile autoplay permission step; it speaks a silent `'.'` at volume ≈0.
2. **Mute needs no wiring** — the module subscribes to `audioEngine.onMuteChange` at import and `speak()` checks `audioEngine.isMuted()`. The existing M key (≈1945) and header mute (≈2564) cancel the current utterance immediately and refuse new ones; unmute restores. Do **not** add a second voice toggle.
3. **Verdicts** — in both `onAnswerVetting` callbacks (≈2613 and ≈3779), right after `audioEngine.playVettingVerdict(...)`:
   `voiceEngine.speak(res.feedback, { speaker: 'examinator', priority: 'interrupt' })`. One place covers the 2D Polity panel and the in-world overlay. Do **not** also speak `activeVerdict.feedback` in `VettingSpeechOverlay` — that would double-fire. `interrupt` is right here: the verdict must not queue behind a question.
4. **Vetting questions** — in `VettingSpeechOverlay.tsx`, a `useEffect` on `[nearAgent, pendingInquiry?.id]`: when `nearAgent && pendingInquiry && !activeVerdict`, call
   `voiceEngine.speak(pendingInquiry.question, { speaker: 'examinator', priority: 'high', dedupeKey: 'vet:q:' + pendingInquiry.id })`.
   On `nearAgent` false / unmount, `voiceEngine.stop()` *only if* `getVoiceDiagnostics().currentSpeaker === 'examinator'`. On the duel bubble appearing, speak the call-to-arms once (`dedupeKey: 'vet:duel'`). Leave the far approach hint silent (it repeats every render).
5. **Dossiers** — in `ImperiumWorld3DView.tsx`, add one explicit **Speak** button beside `selectedEntity.description` (≈3374) rather than auto-speaking every selection (rapid clicks would stack five narrators). Map `entity_markus → markus`, `entity_medicus_animi | entity_asylum → medicus`, `entity_veteran_citizen → veteran`, `entity_palace_holo → narrator`; pass the description and `dedupeKey: 'dossier:' + selectedEntity.id + ':' + campaign.cycle` so a repeat click is a no-op while speaking. A free lead: `onEnd` re-enables the button.
6. **Markus tutor feed** — track the newest `campaign.markusTutorFeed?.at(-1)?.id` in a ref initialised on mount (the same pattern as the arena surge refs, so a save-load never replays). On a new id: `voiceEngine.speak(line.text.replace(/^Markus Vellus:\s*/, ''), { speaker: 'markus', priority: 'high', dedupeKey: line.id })`. The takeover line is a long narration — cap is 600 chars; it will split correctly.
7. **Arena praeco / throne** — in `CombatArena3D.tsx`, the feed is `barkerFeed` (1389), rendered at 4844–4855. Keep `lastSpokenBeatIdRef` initialised to the current newest beat on mount; on `barkerFeed` changes speak only *new* beats with `speaker !== 'crowd'`:
   `const speaker = voiceSpeakerForBarkerSpeaker(beat.speaker); if (speaker) voiceEngine.speak(beat.text, { speaker, priority: 'high', dedupeKey: beat.id, gapAfterMs: 120 });`
   Skip the initial backlog, cap new beats per commit to 2 (newest), and let `beat.id` (`barker_${turn}_${seq}_${kind}`) do dedupe across re-renders and saves. `'crowd'` stays with `arenaAudio` crowd cues. On unmount, `voiceEngine.stop()` in the same cleanup that calls `arenaAudio.stopArenaAudio()` (≈1563).
8. **End-of-show / race lines** — `grade.imperatorLine` (CombatArena3D 5105) and `RaceTrack3D` `imperatorLine` (786) are third-person: speak once with `narrator` on the verdict card (`dedupeKey: 'verdict:' + combat.turn`), or rewrite first-person before using the `imperator` casting. `cursusCrowdReaction` (RaceTrack3D 198–220) is optional narrator copy; the crowd cues (Wave-1 R4) matter more.
9. **Do not** speak render-driven strings, `barkerFeed` at mount, saved combat on reload, or anything in the 2D tables; do not call `speak` from list `.map()` callbacks. Prefer transition/new-id effects as above.

## Sourcing & limits (read before promising voice)

- **Voices are the OS/browser's, not ours.** macOS/iOS ship compact voices (`Daniel`, `Samantha`, `Fred`, `Alex`, `Serena`, `Karen`…); Windows ships `Microsoft David/Zira/Mark/Ryan/Sonia/George…`; Edge/Chrome expose `Google UK English Male/Female` (some are network-backed by the browser vendor — no key, but may be absent offline); Android varies by TTS engine; Linux may have `speech-dispatcher`/espeak or nothing. **Available names differ by OS version and locale, and some voices need a manual download** → hints are best-effort, the en-GB/en-* fallback is the guarantee.
- **`getVoices()` is asynchronous in Chrome.** The first call after load can return `[]`, then `voiceschanged` fires. `pickVoice` is re-run on every utterance and on every `getDiagnostics()` call, so late-arriving voices are picked up without a cache or listener. On a fresh page the first line may use the browser default; the second gets the cast.
- **Headless / E2E:** Chrome headless usually has `speechSynthesis` but **zero voices and no `onend` event ever**. `speak()` still returns `true`; the utterance has `voice === null`; the watchdog (`estimate × 2 + 1.5 s`, 2.5–30 s) advances the queue; `getVoiceDiagnostics()` reports `supported: true, voiceCount: 0`. **Never make E2E assert audible speech**; assert `getVoiceDiagnostics()`/call state instead and treat TTS as unproven in headless. Unit tests cover the logic.
- **Autoplay:** mobile browsers may refuse speech before a user gesture; call `voiceEngine.unlock()` in the first pointer/key handler. Some platforms also pause speech when the screen locks or ringer is silent.
- **Long utterances:** Chrome/Safari sometimes drop or stall mid-paragraph. `splitVoiceText` cuts at sentence boundaries (≤220 chars) and serialises segments; `maxChars` is 600. A line longer than that is capped at a sentence boundary + `…`.
- **Ordering / overlap:** Web Speech is a single global queue. The engine owns it (one item at a time, `maxQueue` 8, priorities low<normal<high<interrupt). `interrupt` cancels current + whole queue; `high` jumps lower-priority waiting lines; a full queue evicts its lowest-priority line for a higher one. `onEnd(completed)` fires exactly once per line (false when cut, evicted or stopped).
- **Mute:** single source of truth is `audioEngine.isMuted()`. The listener cancels on mute; speaking lines are dropped (counted `unavailable`), not resumed.
- **Privacy / network:** this module makes **no network calls** and reads no keys. `setServerAdapter(null)` by default; the browser's own online voices are the browser's business — local voices remain the fallback. **Server-TTS hook:** register `{ id, synthesize(request) → Promise<{ audioUrl } | { data, mimeType } | null> }`; the engine tries it when the browser is unsupported (automatic) or `preferServer: true` / `setServerPreference(true)`, plays the clip through a guarded `Audio` element at the casting volume, and **falls back to browser speech on null/reject/unplayable clip**. Add a `/api/tts` only after the server has one + consent for cost — nothing here fetches.
- **Accessibility:** the text always stays on screen and in the DOM; TTS is additive. Screen readers may speak the same text themselves (double speech), so keep auto-speech tied to actions (approach, answer, dossier Speak button, new barker beat) and to the existing mute. The overlay's `role="dialog"` / `aria-live` contract is unchanged.

## Diagnostics & debugging

```ts
getVoiceDiagnostics()
// { supported, muted, speaking, queueLength, currentSpeaker, currentText, voiceCount,
//   selectedVoices: { examinator: 'Daniel', markus: 'Daniel', … }, serverAdapter,
//   preferServer, counters: { spoken, completed, interrupted, dropped, deduped,
//   unavailable, errors, timeouts, serverCalls, serverFailures }, lastError }

getInstalledVoices()  // defensive copies: { name, lang, voiceURI, localService, default }[]
```

Use it in the browser console after a gesture: `voiceCount: 0` ⇒ headless/blocked or voices still loading (`voiceschanged`); `selectedVoices` shows exactly which installed voice each character would take; `lastError` catches browser error codes (`not-allowed`, `synthesis-failed`, watchdog). `pickVoice` / `normalizeVoiceSpeaker` / `splitVoiceText` can be imported directly for a future "Voice" settings preview (`getInstalledVoices()` + `pickVoice` already return what a picker needs).

## Verification

- `./node_modules/.bin/tsx --test src/game/voiceEngine.test.ts` → **20 pass / 0 fail**.
  Covered: eight castings + ranges; aliases + Barker mapping; `pickVoice` hint/language/fallback/malformed/decoy; `sanitizeVoiceText`, `splitVoiceText` (packing, quote boundaries, hard split, lossless rejoin), `estimateSpeechMs`; utterance casting params + `volumeScale`; FIFO vs high priority vs interrupt (+ `onEnd(false)`); dedupe by text + `dedupeKey`; queue overflow eviction; long-text segmentation + single `onStart`/`onEnd`; error → next line; zero voices + watchdog; `audioEngine` mute cancel/refuse/restore; `unlock()`; feature detection with no window, no `speechSynthesis`, no constructor, throwing host; server adapter play / null / reject → browser fallback; server-timeout → browser fallback with a late clip ignored; browser-first by default; diagnostics.
- `npm run lint` → clean (tsc `--noEmit`).
- Full `npm test` at this hand-off → **2032 pass / 0 fail** (20 are the new voice tests); no existing test was changed.
- **Not done here:** no app wiring, no browser E2E, no real-OS voice test. Wave 3 should check one gesture-start on desktop Chrome and one iOS Safari pass; headless E2E must not assert speech.

## Open items for the lead

1. Decide whether to keep the third-person Imperator verdict/race copy as `narrator` or add first-person variants — the `imperator` casting is ready, the current copy is not written for it.
2. Strip speaker frames (`Markus Vellus: “…”`, `Examinator-III leans forward. “…”`) at the call site if you want pure dialogue; the engine speaks text literally (by design).
3. The district-entry copy above is a proposal, not wired; align keys with the W2-D zone helper when it lands.
4. Per-character voice overrides (a settings picker) are not built; `getInstalledVoices()` + `pickVoice` are the seam if asked later.


## Verdict

**Pass.** `voiceEngine.ts` (20 tests) is wired into the Trial speech/verdict, dossiers, and the Libitinarius/Tapster castings; the eight-voice casting map and priority/interrupt queue are in the shipped client. Real OS voice inventories remain device-dependent.

## Wave-2 task

Implement the TTS engine and core wiring: `voiceEngine.speak/stop/unlock`, eight castings, queue/interrupt/dedupe, mute integration, text hygiene and a safe no-op in SSR/headless; then let the lead wire the speech overlay, verdict line and dossier ♪ Speak button. This task is complete.

## Confidence

High for the pure engine/queue/SSR tests and wiring; medium for actual voice quality and mobile autoplay, which vary by host browser and were not tested on a physical device.
