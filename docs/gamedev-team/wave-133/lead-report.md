# Wave 133 — Lead-solo implementation report

*Read with `00-synthesis.md` in this directory. No seats were dispatched; the lead owns every file changed in this wave.*

## Verdict

**PASS — the Concilium murmurs at the Umbra post.** The last contract-only Jungen sound now has a caller: `audioEngine.setJungenMurmur(true)` builds the three-layer murmur while the Umbra post is the selected entity in the world view, and stops it on any other selection or on unmount. The Polity darkness drone and the murmur never share a screen.

## What landed

- **New leaf `src/game/jungenMurmur.ts` (58 lines, no imports)**: the Wave 115 recipe — `JUNGEN_MURMUR_BREATH` :21, `JUNGEN_MURMUR_HELD_BREATH` :30, `JUNGEN_MURMUR_SYLLABLES` :39, `JUNGEN_MURMUR_SILENCE` :45, `JUNGEN_MURMUR_PEAK_GAIN` :48, `jungenMurmurSyllable` :50, `jungenMurmurGapMs` :55. `jungenAudio.ts:265–279` re-exports them unchanged.
- **`src/game/audio.ts`** — `setJungenMurmur` :306, `syncJungenMurmur` :312, `buildJungenMurmur` :321, `scheduleJungenMurmurSyllable` :388, `playJungenMurmurSyllable` :399, `stopJungenMurmur` :432; mute :70 / :77, getContext :180–183, `stopJungenAudio` :207. Breath 420 Hz Q .9 + LFO depth 0.0054; held 58 / 61.7 Hz; syllables 300 → 520 → 760 Hz every 4–9 s; 1.8 s in, 1.2 s out; never unlocks audio.
- **`src/components/ImperiumWorld3DView.tsx:1573–1580`** — the post effect: `setJungenMurmur(selectedEntityId === 'entity_jungen_umbra')`, cleanup `setJungenMurmur(false)`, dependency `[selectedEntityId]`. PolityView never calls it (source-asserted).
- **New `src/game/jungenAudio133.test.ts` — 8 cases**: recipe/peak, rotation/gap, lazy context, full graph, syllable timer via mock timers, mute/stop lifecycle, post gate source assertion, engine source structure. `jungenAudio132.test.ts` getContext needle re-derived.
- **Cycle fix**: adding a value import of `jungenAudio` to `audio.ts` made `audioEngine.test.ts` throw `ReferenceError: Cannot access 'JUNGEN_SHADOW_SEIZURE_THRESHOLD' before initialization` (jungenEngine → … → actaDiurna → jungenStory → jungenEngine). Moved the recipe into the import-free leaf and pointed `audio.ts` at it; all five audio suites pass again.

## Evidence inspected

- `src/game/jungenMurmur.ts:15–58`; `src/game/audio.ts:306`, `:312`, `:321`, `:388`, `:399`, `:432`; `src/game/jungenAudio.ts:265–279`; `src/components/ImperiumWorld3DView.tsx:1573–1580`.
- `npx tsc --noEmit` → 0; audioEngine 9, jungenAudio 26, jungenAudio132 10, jungenAudio133 8, jungenUi 13; parity 304 files / 3262 cases / 31735 raw=lexical → `PARITY OK`; `npm test` → 304 files / 304 pass / 0 fail (53.7 s); fleet-manifest 3 pass; build exit 0; gate exit 0.

## Unverified

- No browser or ear proof: the graph is proven on the fake AudioContext, the post gate by source assertion (CDP 1006 wall, W2-HARNESS-123-01).

## Wave-2 task

**W2-JUNGEN-AUDIO-133-01 — Prove the Concilium murmur's post gate in a rendered browser page: selecting the Umbra post starts it, leaving the post stops it, and the Polity darkness drone never sounds at the same time.**

## Confidence

**High** on the graph, lifecycle and post gate. **Medium** on the audible character. A real browser has not run it.
