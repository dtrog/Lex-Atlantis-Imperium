# Wave 109 — Audio Review

## Verdict

The Jungen content is **silent**. The design doc (`docs/atlantis-jungen.md`, 418 lines) describes five audio-sensitive scenes — a Zersetzung dialogue, a graded torture act, a high-stakes interrogation, a genetic splicing theatre, and street combat — and not one of them has a corresponding cue in the existing audio engine (`src/game/audio.ts`, 519 lines).

The arena combat audio that street combat inherits from `CombatArena3D` is the wrong sound for a back-alley brawl: crowd roars and war horns do not belong in a dark street with fleeing bystanders. The four rites as progressive Civic Quarter audio layers is the single strongest creative idea in the brief, but it has no implementation path in the current `playWorldCue` bus — the city's zone breath plays the same four-bar Phrygian chord whether a Junge has sealed zero rites or all four.

The Jungen need their own dedicated cue family. The existing families — `playDomusCue` (Domus ceremonies), `playDeedCue` (Censor's Ledger), `playEugenicsBeat` (Eugenecist theatre) — are each bound to a different theatre and none captures the dark, psychological, mind-breaking palette the Jungen demand. The `playWhisper` cue is rate-limited to one per 0.16 s and was designed for the Three Dark Verbs, not dialogue. The `playWorldCue` bus handles clicks, footsteps and zone breath but has no scene-score vocabulary.

**Fail** — the design is silent where it most needs a sonic identity. Ten findings across three severity levels identify every gap with an exact file:line anchor and a concrete fix built from the existing procedural primitives. One Wave-2 task bundles all ten into a single cohesive audio pass that follows the proven Domus/Eugenics silence-to-spine pattern from Wave 14.

## Evidence inspected

The Jungen design doc (primary source):
- `docs/atlantis-jungen.md` — full 418-line design doc. §"The four mind rites" at lines 124–133 defines the sequential Zersetzung → Torture → Interrogation → Splicing ladder. §"Zersetzung — street battles with words" at lines 179–220 describes a 20–40 line authored conversation tree with live target confidence meter (0–100), gang-up calls (+25% belief-erosion multiplier), and a humiliation gauge driving psyche erosion. §"Torture — the graded act with an audience" at lines 240–253 describes technique/tool/audience selectors with per-technique info yield, vice dosing of the subject, and audience bonuses. §"Interrogation — breaking the high-value target" at lines 255–273 describes the `interrogatePrisoner` pipeline with bad-cop ally, vice dosing, and technique selection (coercive vs rapport-based). §"Genetic splicing — the beast within" at lines 276–295 describes beast donor selection (wolf/lion/chimera/bear/hyena), human subject selection, mutagen dosage, and hybrid creation in the Officina Generis. §"Street combat — 3D turn-based AP outside the arena" at lines 222–238 describes `CombatArena3D` reuse with a Civic Quarter backdrop (stalls, pillars, fleeing bystanders). §"Darkness — the shadow of the mind" at lines 83–122 describes the 0–100 darkness meter with auto-satiate at 85 and per-point bonuses to Zersetzung belief erosion (+0.3% above 10) and interrogation info yield (+0.15% above 10).

The existing audio engine (what exists today):
- `src/game/audio.ts` — 519-line procedural audio engine. Types at lines 5–9: `WorldCueKind` (ground_click, footstep, landmark, zone, examinator, madchen_yard), `DomusCueKind` (office, dose, adultery, discipline), `DomusCueBeat` / `EugenicsBeat` / `DeedCueBeat`. Zone cues at lines 249–326: `playWorldCue` with six zone recipes (civic_quarter: three-note Phrygian chord at 277/329/415 Hz, gain 0.03; forum, asylum_isle, amphitheatrum, palace, gate). Domus cues at lines 333–358: `playDomusCue` with per-rite root frequencies (office: 196, dose: 174.61, adultery: 155.56, discipline: 130.81 Hz) and four beats (one/two/three/done) with per-beat duck holds (2500/2500/2000/700 ms). Eugenics beats at lines 365–385: `playEugenicsBeat` with charge (sawtooth rise 110→330 Hz), fallen (sawtooth plunge 220→55 Hz), born (bright triad 329/440/554 Hz). Deed cues at lines 392–421: `playDeedCue` with virtue (root 261.63 Hz) vs vice (root 146.83 Hz) × four beats. Standalone cues: `playBattleCall` at lines 456–462 (brass plunge 92→44 Hz), `playVettingVerdict` at lines 465–474 (accepted: bright two-note seal; refused: low dissonant pair), `playWhisper` at lines 481–491 (rate-limited 0.16 s, two filtered tones at 196→146.83 Hz and 155.56→110 Hz), `playClick`, `playStep`, `playAttack` (heavy/light), `playComboDetonation`, `playSealStamp`, `playCoins`, `playVictory`, `playDefeat`. Duck bus at lines 94–112: `duckMusic(level, holdMs, releaseMs)` clamps hold to 6000 ms, level to 0.05–1. Primitives: `playTone` (lines 149–175), `playFilteredTone` (lines 178–208), `playNoise` (lines 211–241). Zero references to Junge, Zersetzung, torture, interrogation, splicing, or street combat in the entire file.

The score engine (what plays behind every scene):
- `src/game/musicEngine.ts` — 697-line procedural score engine. Nine moods at lines 46–130: `title` (Exordium, 44 BPM PHRYGIAN), `polity` (Civitas, 54 BPM AEOLIAN), `wartable` (Bellum, 66 BPM DORIAN), `combat` (Cruor, 92 BPM PHRYGIAN, `ambience: 0.28`), `council` (Concilium, 58 BPM AEOLIAN), `codex` (Arcana, 50 BPM DORIAN), `world3d` (Vigil of Ash, 62 BPM PHRYGIAN, `ambience: 0.34`), `armory`, `skills`. The hostile bed: crowd-swell noise buffer at 210→470→290 Hz sweep and iron clank at 1320/1890/690 Hz. The duck bus at lines 260–275: overlapping calls keep the deepest level and extend the hold. Mood selection follows `theater` in `App.tsx:564–566`, so `world3d` plays Vigil of Ash during all Civic Quarter scenes.
- `docs/civic-art-direction.md` — §VI "The hostile score" at lines 637–659. Confirms Vigil of Ash (Phrygian, 62 BPM, choir 0.55, pad 0.58, ambience 0.34) plays under all world scenes; Cruor (Phrygian, 92 BPM, drums 0.9, ambience 0.28) plays under combat. Field cues: `playBattleCall` on non-combat → combat transition, `playVettingVerdict` on Trial answers. Arena audio at lines 686–704: 49-cue `ARENA_SFX_CUES` catalogue, crowd-murmur bed driven by live crowd meter, war horn, finisher score with 12 Wave-96 cues. Relation note at line 659: the arena's audio system is separate from the global score and does not replace it.

The existing engines the Jungen will call (what must remain unchanged):
- `src/game/tortureEngine.ts` — 363 lines. `TORTURE_TECHNIQUES` at lines 35–46 (lash, rack, brand, water, vise — five graded acts, no audio mapping). `interrogatePrisoner` at lines 77–122 (office gate at line 87, question loop, deterministic resolution — no audio call sites). `applyTortureAct` at lines 311–362 (one-per-cycle cooldown at lines 323–329, office gate at lines 316–318 — no audio call sites).
- `src/game/viceEngine.ts` — 783 lines. `SUBSTANCE_META` at lines 23–27: soma, nectar, dust only (no morphia — flagged as RT-02 P0 by the redteam review). `consumeSubstance` at lines 419–557: accepts `player|spouse|heir|slave` target only, no Junge branch. `CHEMIST_DOSE_DEPENDENCE = 12` at line 77.

Precedent for the fix pattern (what worked before):
- `docs/gamedev-team/wave-13/09-audio-engineer.md` — the Wave-13 audio audit found the Domus and Eugenics theatres completely silent (0 audio references in `DomusCeremony3D.tsx`, `EugenicsExperiment3D.tsx`, or their App call sites). Wave 14 resolved it with `playDomusCue(kind, beat)` and `playEugenicsBeat(beat)` — one cue per phase beat, per-beat duck re-arming, fired from the existing phase clocks. The Jungen pattern is identical: read the rite engine's phase/event, fire a procedural cue at that beat, re-arm the duck for the gap.
- `docs/madchen-first-blood-to-knife.md` — the Mädchen's audio is wired through `arenaAudio.ts` (the arena's own cue system), not `audio.ts`. The Mädchen's bloodlust meter has five audible tiers (Cold/Hungry/Thirsting/Ravenous/Berserk). The Strike cinematic (`src/game/madchenStrikeCine.ts`) has a severity ladder (miss/blood/wound/dismember/decapitate) mapped to droplet count.
- `docs/madchen-blood-rites.md` — the four blood rites are each cued through the arena bout settlement path (`recordMadchenArenaVictory` → `recordMadchenBloodRiteBout`). The First Blood aftermath card (`src/game/strategyEngine.ts:firstBloodAftermath`) carries its own verdict sound path.
- `docs/gamedev-team/wave-109/01-redteam-and-testing.md` — peer conventions (findings table with severity/evidence/impact/fix, Wave-2 task with concrete scope, gates, and test extensions).

## Findings

| ID | Severity | Evidence (file:line) | Impact/repro | Recommended fix |
| :--- | :--- | :--- | :--- | :--- |
| **AUD-01** | **P0** | `docs/atlantis-jungen.md:179–220` (Zersetzung dialogue: 20–40 line conversation tree, live confidence meter, gang-up +25% belief-erosion, humiliation gauge); `src/game/audio.ts` has zero dialogue cues | The highest-production-value scene in the Jungen design — a full-screen 3D conversation battle with branching choices and a live target confidence meter — plays in complete silence. The only sound is the Civic Quarter zone breath (`playWorldCue('zone', {zone:'civic_quarter'})`), a Phrygian chord at 0.03 gain designed as ambient wallpaper, not scene score. The player selects dialogue lines, watches confidence tick down, calls gang brothers, and the target's beliefs crack — all mute. | Add `playJungenCue('zersetzung', beat)` to `audio.ts`. Beat map with duck parameters: `dialogue_open` (dark filtered swell, duck 0.45/2000/600), `choice_select` (short click + tone at darkness-scaled root), `belief_erode` (thread-snap: two filtered tones descending a semitone, duck 0.5/800/500), `gang_call` (two-tone alliance sting at a bright interval), `humiliation_hit` (bell-like crack at 880→440 Hz), `target_break` (sawtooth plunge 220→55 Hz + sine shimmer, duck 0.4/1500/700). Fire from `jungenZersetzung.ts` (not yet written; add call sites when the dialogue engine is built). |
| **AUD-02** | **P0** | `docs/atlantis-jungen.md:240–253` (torture act: technique/tool/audience selectors, vice dosing of subject); `src/game/tortureEngine.ts:35–46` (`TORTURE_TECHNIQUES` table with five acts), `:311–362` (`applyTortureAct` pipeline, zero audio call sites); `src/game/audio.ts` has zero torture cues | The player selects a technique (lash/rack/brand/water/vise), doses the victim with a vice, and brings in an audience — and the entire graded act resolves in silence. The `applyTortureAct` pipeline already commits the state deterministically; the audio gap is purely a missing call site and a missing recipe. | Add `playTortureCue(techniqueId, beat)` to `audio.ts` with `TORTURE_CUE_ROOT` (lash: 233 Hz, rack: 196 Hz, brand: 277 Hz, water: 155 Hz, vise: 130 Hz). Beats: `technique_select` (filtered noise at root), `act_start` (dark swell, duck 0.4/2500/600), `act_impact` (reuse `playAttack(true)` at root × 0.5), `audience_present` (noise-based crowd swell, duck 0.35/1800/500 — only when audience selected), `vice_loosens` (two ascending filtered tones — only when subject dosed), `act_resolve` (three-tone ascending chord at root). Fire from `applyTortureAct` at line 311 (before apply) and line 355 (after resolution). |
| **AUD-03** | **P0** | `docs/atlantis-jungen.md:255–273` (interrogation: bad-cop ally, vice dosing, coercive vs rapport technique); `src/game/tortureEngine.ts:77–122` (`interrogatePrisoner` with office gate and deterministic resolution, zero audio call sites); `src/game/audio.ts` has zero interrogation cues | The Junge breaking a high-value prisoner for military intelligence — the scene that feeds foreign infiltration, rival scheme detection, and garrison intel — has no tension arc in the score. The `interrogatePrisoner` pipeline resolves deterministically but plays in total silence. | Add `playInterrogationCue(beat)` to `audio.ts`. Beats: `session_open` (low filtered drone 110 Hz, duck 0.4/3000/600), `question_ask` (rising tone 220→277 Hz, duck 0.5/1200/500), `resistance_break` (sawtooth plunge 277→69 Hz, duck 0.45/1500/700), `bad_cop_enter` (tritone sting, duck 0.5/1000/500), `intel_yield` (bright triad 329/440/554 Hz, duck 0.4/1800/700), `session_close` (soft bell decay). Fire from `interrogatePrisoner` at lines 87, 97, 107, 119. |
| **AUD-04** | **P1** | `docs/atlantis-jungen.md:276–295` (splicing theatre: beast donor from `SPECTACLE_BEASTS`, human subject, mutagen dose, hybrid creation, graduation); `src/game/audio.ts:365–385` (`playEugenicsBeat` with charge/fallen/born — designed for beast × beast / slave experiments, not a Jungen graduation rite) | The existing `playEugenicsBeat` is too clinical for the Jungen's graduation theatre. `charge` is a sawtooth rise (110→330 Hz), `fallen` is a sawtooth plunge (220→55 Hz), `born` is a bright triad — all designed for the Eugenecist's operating theatre. The Jungen splicing is a different register: a boy creates a hybrid abomination and graduates Elite. The scene needs a horror sting, not a medical beat. | Add `playSplicingCue(beat)` (or extend `playEugenicsBeat` with `rite?: 'standard' \| 'jungen'`). Beats: `subject_mount` (filtered drone 98 Hz, duck 0.35/2500/600), `beast_inject` (noise burst + tritone 220/311 Hz, duck 0.4/2000/500), `mutagen_dose` (ascending sweep 110→440 Hz), `hybrid_born` (horror sting: sawtooth plunge 440→55 Hz over 1.2 s + noise, duck 0.35/2000/700), `graduation_seal` (bright major triad 261/329/392 Hz — distinct from the Mädchen's arena horn). Fire from the splicing overlay component when built. |
| **AUD-05** | **P0** | `docs/atlantis-jungen.md:222–238` (street combat reuses `CombatArena3D` with Civic Quarter backdrop); `src/components/CombatArena3D.tsx` imports `arenaAudio` with 49-cue spectacle palette, crowd-murmur bed, war horn, finisher score (riser/apex/hush/fall/clatter/sting timeline), and spectacle fanfare | A back-alley ambush with stalls, pillars and fleeing bystanders should not sound like a gladiatorial spectacle. The crowd-murmur bed simulates 1,000+ throats, the war horn signals a colosseum bout opening, the finisher score is paced for a roaring crowd verdict, and the `PANEM ET CIRCENSES` fanfare belongs to the arena — not a dark street where a Junge and his gang corner a target. | Add `combatAudioMode: 'arena' \| 'street'` to `CombatArena3D` (or a `combat.scene` field). In `'street'` mode: suppress the crowd bed, war horn, finisher score timeline, and spectacle fanfare. Replace with filtered street ambience (low `playNoise` bandpass at 300 Hz), `playJungenCue('street_combat', 'ambush_open')` on bout start (two filtered tones + noise, duck 0.5/1200/600), per-hit `playAttack` cues only (no crowd reaction), and `street_victory` / `street_defeat` on close (low drone fade, no brass sting). `data-arena-audio-beats` reads `street_ambush,contact,fall` instead of `riser,contact,apex,hush,fall,clatter,sting`. |
| **AUD-06** | **P1** | `docs/atlantis-jungen.md:124–133` (four rites form a progression); the question asks whether each should unlock a new audio layer in the Civic Quarter; `src/game/audio.ts:249–326` (`playWorldCue('zone', {zone:'civic_quarter'})` plays the same chord regardless of Junge state) | The idea of progressive audio unlocks is the single strongest creative idea in the brief — but `playWorldCue` has no awareness of which Junge rites are sealed. A fresh Civis and a four-rite Elite Junge hear the same Civic Quarter zone breath. The player's investment in the Junge's progression has no sonic reward in the city. | Add a `worldAudioLayer` tracker deriving from `DynastyHeir.jungen.mindRites` across all enrolled heirs (read-only, no new save field). Each sealed rite adds a cumulative layer under the Civic Quarter zone cue: rite 1 → whisper thread (196 Hz filtered tone, gain 0.012), rite 2 → iron clank every 8 s (playNoise at 1320/1890 Hz, gain 0.015), rite 3 → tension drone (110 Hz sine, gain 0.018), rite 4 → horror pulse (55 Hz sawtooth every 4 s, gain 0.022). The tracker updates whenever a rite is sealed and the layers stack cumulatively under the existing four-note Phrygian chord. |
| **AUD-07** | **P1** | `docs/atlantis-jungen.md:83–122` (darkness 0–100, auto-satiate at 85, +0.3% belief erosion and +0.15% intel yield per point above 10); `src/game/audio.ts` has no darkness-aware cue modulation | The Junge's darkness is to the Jungen what bloodlust is to the Mädchen — the core psychological identity meter. The Mädchen's audio mirrors her state: five bloodlust tiers with audible names, the `madchen_yard` world cue, the Strike cinematic severity ladder mapped to droplet count. A Junge at darkness 10 and darkness 90 would hear identical cues — a flat sonic arc that ignores the system's central mechanic. | Add `darknessTier(darkness)` returning `'lucid'` (0), `'cold'` (25), `'shadowed'` (50), `'dark'` (75), `'consumed'` (90). Scale cue parameters by tier: root frequencies drop 0.92× per tier above lucid (darker = lower, heavier), gain peaks grow 1.15× per tier, noise burst durations grow 1.2× per tier. Apply in `playJungenCue` and `playTortureCue` as a multiplier on the base recipe. At `consumed` (darkness ≥ 90), layer a continuous low pulse (55 Hz sawtooth, gain 0.015) under every Junge cue — the shadow pressing in. |
| **AUD-08** | **P2** | `docs/atlantis-jungen.md:157–177` (vice dosing: soma/nectar/dust/morphia to boost darkness, dust/nectar slipped to targets); `src/game/audio.ts` has `playCoins` for trade but no vice consumption or dose sound | Dosing a Junge with soma before a Zersetzung dialogue or slipping dust into a target's drink are narrative beats with no audio punctuation. The Chemist's dosing tray fires a generic click; the Junge's card has no dose sound. The substances themselves have no sonic identity despite carrying distinct effects and side-effects. | Add `playViceDose(substance, target)` to `audio.ts`: a two-note consumption sting at substance root (soma: 349 Hz, nectar: 415 Hz, dust: 277 Hz, morphia: 220 Hz) followed by filtered noise decay (800 Hz bandpass, Q 2.5). Duck 0.35/800/500. When dosing a target (not the Junge), add a second filtered tone at root × 1.2 (the "slipped" accent). Fire from the dosing call site in `App.tsx` and the Junge card's dose CTA. |
| **AUD-09** | **P2** | `docs/atlantis-jungen.md:296–308` (graduation to Junge · Elite: 30 DA / 5 glory purse, four rites sealed, Elite latch); `src/game/audio.ts` has `playVictory` (ascending triad 220/277/329/440 Hz) and `playSealStamp` but no Junge-specific graduation stinger | The climax of the four-rite ladder — the boy who broke four minds is now Elite — lands with no dedicated sound. The Mädchen graduates Elite with a visible chip, the Strike cinematic, and the arena horn. The Jungen graduation is the most earned audio beat in the entire system and currently gets nothing. | Add `playJungenGraduation()`: a five-note ascending chord at the Junge's darkness root (each step doubled in frequency), starting low and filtered, ending bright and open — the reverse of the Zersetzung target-break plunge. Duck 0.35/2500/700. Fire from `graduateJungenIfReady` when `graduated: true` is set. |
| **AUD-10** | **P2** | `docs/atlantis-jungen.md:92–103` (shadow seizure: darkness > 85, auto-satiate, victim sent to Asylum or tortured to death, chronicle "The shadow took him"); `src/game/audio.ts` has no seizure stinger | The single most dramatic audio moment in the Jungen design — the Junge autonomously breaks a mind without the player's leave — plays in total silence. The chronicle records the event, the victim is committed, but there is no sonic punctuation for the player. The event fires from an engine check (not a direct action), so the player has no warning; the audio is the only way to signal that the shadow just acted. | Add `playShadowSeizure()`: a three-beat horror sequence. Beat 1 (0.0 s): low filtered drone at 55 Hz swelling over 0.8 s — the shadow rising. Beat 2 (0.8 s): violent noise burst + sawtooth stab at 110 Hz — the break. Beat 3 (1.2 s): slow sine decay from 220→55 Hz over 1.5 s — the aftermath. Duck 0.3/3000/800. Fire from the auto-satiate check in `jungenEngine.ts` (not yet written) immediately before the victim's state is mutated. Mark a per-seizure flag so the sound plays exactly once per event. |

## Wave-2 task

**W2-JUNGEN-AUDIO-01 — Jungen cue family in `audio.ts` + wiring into the four rite engines and street combat.**

### Scope

Add one new entry point to `src/game/audio.ts`:

```ts
playJungenCue(kind: JungenCueKind, beat: JungenCueBeat, opts?: { darkness?: number; techniqueId?: string }): void
```

The `JungenCueKind` union covers five audio-sensitive Jungen scenes:

1. **Zersetzung dialogue** (`'zersetzung'`)
   - Beats: `dialogue_open`, `choice_select`, `belief_erode`, `gang_call`, `humiliation_hit`, `target_break`
   - The `dialogue_open` beat ducks the score at 0.45 for 2000 ms; subsequent beats re-arm the duck for the gap to the next beat (following the proven `DOMUS_CUE_DUCK` pattern in `audio.ts:17–23`).
   - `belief_erode` plays two short filtered tones descending a semitone (the "thread-snap"). `gang_call` plays a bright two-tone alliance sting. `humiliation_hit` plays a bell-like crack (880→440 Hz). `target_break` plays a sawtooth plunge (220→55 Hz) with a sine shimmer.

2. **Torture act** (`'torture'`)
   - Beats: `technique_select`, `act_start`, `act_impact`, `audience_present`, `vice_loosens`, `act_resolve`
   - Per-technique root frequency from `TORTURE_CUE_ROOT`: lash 233 Hz, rack 196 Hz, brand 277 Hz, water 155 Hz, vise 130 Hz. The `techniqueId` parameter selects the root.
   - `audience_present` and `vice_loosens` are conditional — fire only when the player selected an audience or dosed the subject. The audio engine does not read game state; the caller gates the call.

3. **Interrogation** (`'interrogation'`)
   - Beats: `session_open`, `question_ask`, `resistance_break`, `bad_cop_enter`, `intel_yield`, `session_close`
   - `session_open` ducks at 0.4 for 3000 ms (the longest hold — interrogation sessions may run many questions). `bad_cop_enter` plays a tritone sting. `intel_yield` plays a bright triad at 329/440/554 Hz (the only bright cue in the Junge palette — reward for earned intel).

4. **Splicing theatre** (`'splicing'`)
   - Beats: `subject_mount`, `beast_inject`, `mutagen_dose`, `hybrid_born`, `graduation_seal`
   - `hybrid_born` is the horror sting: descending sawtooth 440→55 Hz over 1.2 s with a noise burst. `graduation_seal` plays a bright major triad at 261/329/392 Hz — the Junge's signature, distinct from the Mädchen's arena horn.

5. **Street combat** (`'street_combat'`)
   - Beats: `ambush_open`, `victory`, `defeat`
   - `ambush_open` ducks at 0.5 for 1200 ms. `victory` and `defeat` are low drone fades (no brass sting, no crowd reaction).

Plus three standalone functions that do not route through `playJungenCue`:
- **`playViceDose(substance: string, target?: 'self' | 'other')`** — two-note consumption sting at substance root (soma 349 Hz, nectar 415 Hz, dust 277 Hz, morphia 220 Hz). When `target === 'other'`, add a filtered tone at root × 1.2.
- **`playJungenGraduation()`** — five-note ascending chord at the Junge's darkness root, starting low and filtered, ending bright.
- **`playShadowSeizure()`** — three-beat horror sequence: drone swell (55 Hz, 0.8 s), noise + sawtooth stab (110 Hz), sine decay (220→55 Hz, 1.5 s).

### Darkness scaling

Every cue in `playJungenCue` reads the optional `darkness` parameter. A `darknessTier(darkness)` helper — private to `GothicAudioEngine` — returns one of five tiers:

| Tier | Darkness range | Root multiplier | Gain multiplier | Duration multiplier |
| :--- | ---: | ---: | ---: | ---: |
| `'lucid'` | 0–24 | 1.00× | 1.00× | 1.00× |
| `'cold'` | 25–49 | 0.92× | 1.15× | 1.20× |
| `'shadowed'` | 50–74 | 0.85× | 1.32× | 1.44× |
| `'dark'` | 75–89 | 0.78× | 1.52× | 1.73× |
| `'consumed'` | 90–100 | 0.72× | 1.75× | 2.07× |

At `'consumed'`, every cue additionally layers a continuous low pulse (55 Hz sawtooth, gain 0.015) scheduled at `ctx.currentTime` for the cue's duration — the shadow pressing in.

When `darkness` is omitted or `undefined`, the cue plays at `'lucid'` baseline with no additional pulse.

### Ducking

Every beat in every `kind` re-arms `duckMusic` for the gap to the next beat. Per-beat hold targets follow the `DOMUS_CUE_DUCK` precedent:

| Beat family | Shortest hold | Longest hold | Level range | Release |
| :--- | ---: | ---: | ---: | ---: |
| Zersetzung | 800 ms (`belief_erode`) | 2000 ms (`dialogue_open`) | 0.40–0.50 | 500–700 ms |
| Torture | 500 ms (`act_impact`) | 2500 ms (`act_start`) | 0.35–0.40 | 500–600 ms |
| Interrogation | 500 ms (`bad_cop_enter`) | 3000 ms (`session_open`) | 0.40–0.50 | 500–700 ms |
| Splicing | 500 ms (`beast_inject`) | 2500 ms (`subject_mount`) | 0.35–0.40 | 500–700 ms |
| Street combat | 500 ms (`victory`) | 1200 ms (`ambush_open`) | 0.50 | 600 ms |

No hold exceeds the 6000 ms clamp at `audio.ts:103`. Overlapping duck calls keep the deepest level and extend the hold (`musicEngine.ts:269–274`), so the score stays down through the entire scene and restores on its own after the last beat's hold expires.

### Street combat audio mode

Add a `combatAudioMode?: 'arena' | 'street'` field to the combat config passed to `CombatArena3D` (or a `combat.scene` field on the mission record). The component reads this field in its audio setup effect.

When `combatAudioMode === 'street'`:
- **Suppress:** the crowd-murmur bed (`arenaAudio.startArenaAmbience`), the war horn (`arenaAudio.playArenaHorn('start')`), the finisher score timeline (`finisherSoundTimeline` / `playArenaCue` stack), and the terminal fanfare (`arenaAudio.playArenaHorn('victory')`).
- **Replace with:** `playJungenCue('street_combat', 'ambush_open')` on bout mount (after the battle transition), per-hit `playAttack`-class calls only (no `playArenaVisualEvent` crowd reactions), and `playJungenCue('street_combat', 'victory' | 'defeat')` on bout close.
- The `data-arena-audio-beats` marker on the canvas host records `street_ambush,contact,fall` instead of the arena's `riser,contact,apex,hush,fall,clatter,sting`.

When `combatAudioMode` is unset or `'arena'`, the existing audio path is unchanged.

### Civic Quarter audio layers

Add a `worldAudioLayer` field to `GothicAudioEngine` (private, not exported). A `refreshWorldLayers(campaign)` method — called once when the Junge state changes — reads `DynastyHeir.jungen.mindRites` across all enrolled heirs and computes the highest sealed rite index (0–4). The method is idempotent and reads only; it writes no save field and throws no errors on missing or incomplete records.

When `playWorldCue('zone', {zone:'civic_quarter'})` fires, the existing four-note Phrygian chord plays at full gain. Underneath it, each active layer adds its voice:

| Layer | Rite | Sound | Parameters |
| :--- | :--- | :--- | :--- |
| 1 | Zersetzung sealed | Filtered whisper thread | 196 Hz sawtooth, lowpass 560 Hz, gain 0.012, looped every 2.4 s |
| 2 | Torture sealed | Distant iron clank | `playNoise` bandpass 1320/1890 Hz, gain 0.015, every 8 s |
| 3 | Interrogation sealed | Tension drone | 110 Hz sine, gain 0.018, continuous |
| 4 | Splicing sealed | Horror pulse | 55 Hz sawtooth, gain 0.022, every 4 s |

Layers stack cumulatively: a four-rite city has all four layers under the zone chord. A zero-rite city has only the chord. No other zone recipe (forum, asylum_isle, amphitheatrum, palace, gate) is affected.

### Wiring into the rite engines

Add `audioEngine.playJungenCue(...)` call sites at the following locations. If the target file does not yet exist at implementation time, leave a `// AUDIO: playJungenCue('<kind>', '<beat>')` comment at the exact call site.

| Engine file | Call site | Cue |
| :--- | :--- | :--- |
| `jungenZersetzung.ts` (not yet built) | `startJungenZersetzung` → after scene initialisation | `playJungenCue('zersetzung', 'dialogue_open')` |
| `jungenZersetzung.ts` | `stepJungenZersetzung` → on player choice | `playJungenCue('zersetzung', 'choice_select')` |
| `jungenZersetzung.ts` | `stepJungenZersetzung` → on belief erosion tick | `playJungenCue('zersetzung', 'belief_erode')` |
| `jungenZersetzung.ts` | `stepJungenZersetzung` → on gang call | `playJungenCue('zersetzung', 'gang_call')` |
| `jungenZersetzung.ts` | `stepJungenZersetzung` → on humiliation threshold hit | `playJungenCue('zersetzung', 'humiliation_hit')` |
| `jungenZersetzung.ts` | `resolveJungenZersetzung` → on target break | `playJungenCue('zersetzung', 'target_break')` |
| `tortureEngine.ts:311` | `applyTortureAct` → before the apply | `playJungenCue('torture', 'act_start', {techniqueId})` |
| `tortureEngine.ts:355` | `applyTortureAct` → after resolution | `playJungenCue('torture', 'act_resolve', {techniqueId})` |
| `tortureEngine.ts:87` | `interrogatePrisoner` → after office gate | `playJungenCue('interrogation', 'session_open')` |
| `tortureEngine.ts:97` | `interrogatePrisoner` → after each question | `playJungenCue('interrogation', 'question_ask')` |
| `tortureEngine.ts:107` | `interrogatePrisoner` → on resistance break | `playJungenCue('interrogation', 'resistance_break')` |
| `tortureEngine.ts:119` | `interrogatePrisoner` → on intel yield | `playJungenCue('interrogation', 'intel_yield')` |
| `jungenEngine.ts` (not yet built) | splicing theatre → phase transitions | `playJungenCue('splicing', beat)` per beat |
| `jungenEngine.ts` | `graduateJungenIfReady` → on latch set | `playJungenGraduation()` |
| `jungenEngine.ts` | auto-satiate check → before victim mutation | `playShadowSeizure()` |
| `CombatArena3D.tsx` | audio setup effect → street mode branch | `playJungenCue('street_combat', beat)` |
| `App.tsx` | Chemist tray dose handler → on Junge dose | `playViceDose(substance, 'self')` |
| `App.tsx` | Junge card dose CTA → on target dose | `playViceDose(substance, 'other')` |

### Tests

Extend `src/game/audioEngine.test.ts` (currently 4 tests):
- Table-driven over every `kind × beat` combination (26 beats total): assert at least one source is scheduled for every non-silent beat.
- Every beat requests `duckMusic` with `level ∈ 0.05..1`, `hold ∈ 40..6000`.
- A muted engine schedules nothing and never throws.
- Darkness tier scaling produces measurably different root frequencies and gain peaks across the five tiers.
- At `darkness ≥ 90` (`'consumed'`), an additional low-pulse source is scheduled.
- `playViceDose`, `playJungenGraduation`, and `playShadowSeizure` each schedule at least one source.

Extend `src/game/arenaAudio.test.ts` (currently 28 tests):
- When `combatAudioMode === 'street'`, the crowd bed, war horn, and finisher score are not scheduled.

No new asset files. All cues are procedural Web Audio from the existing `playTone` / `playFilteredTone` / `playNoise` primitives.

### Gate

- `npm run lint` passes.
- `npm test` passes with the extended suites (audioEngine + arenaAudio + existing 2,400+ tests).
- No musicEngine change — the existing `world3d` ↔ Vigil of Ash mood plays under all Jungen scenes; the duck bus already works.
- No new save field — `worldAudioLayer` and `darknessTier` are pure derivations from existing `DynastyHeir` fields.

## Confidence

- **High** for the absences. `grep -c 'jungen\|zersetzung\|torture\|splicing\|street' src/game/audio.ts` → 0. The audio engine has 519 lines of procedural synthesis covering world interaction, Domus ceremonies, Eugenics theatre, the Censor's Ledger, battle calls, vetting verdicts, the Three Dark Verbs' whisper, and combat — and not one line addresses the Jungen. The four existing cue families are each bound to a different theatre and none captures the psychological, mind-breaking palette the Jungen demand.
- **High** for the street-combat mismatch. `CombatArena3D` imports `arenaAudio` with a 49-cue spectacle catalogue, a crowd-murmur bed driven by the live crowd meter, a war horn on bout open, a Wave-96 finisher score timeline (riser/apex/hush/fall/clatter/sting), and a terminal fanfare gated on the spectacle verdict — all designed for the Amphitheatrum. A Civic Quarter alley brawl should not trigger any of these. The `combatAudioMode` parameter is the cleanest intervention: suppress the spectacle path and replace it with filtered street ambience and per-hit cues.
- **High** for the pattern precedent. The Domus and Eugenics theatres were completely silent in Wave 13 (documented in `docs/gamedev-team/wave-13/09-audio-engineer.md`: zero audio references in `DomusCeremony3D.tsx` or `EugenicsExperiment3D.tsx`). Wave 14 resolved it with `playDomusCue(kind, beat)` and `playEugenicsBeat(beat)` — one cue per phase beat, per-beat duck re-arming, fired from the existing phase clocks. The Jungen pattern is identical: each rite engine exposes events (dialogue step, torture act start, interrogation question, splicing phase transition) and the audio engine fires a procedural cue at each beat with a per-beat duck. The primitives (`playTone`, `playFilteredTone`, `playNoise`, `duckMusic`) are proven to handle 6.6–7.6 s rite timelines with per-beat duck re-arming.
- **High** for the progressive-unlock idea. The four rites as cumulative Civic Quarter audio layers gives the player an audible city that darkens with each sealed mind — Zersetzung adds a whisper thread, Torture layers iron, Interrogation drones, and Splicing pulses. It requires no new save field and no engine mutation: the sealed rites already live in `DynastyHeir.jungen.mindRites` and the audio engine just derives from them. This is the single strongest creative idea in the brief and costs one `refreshWorldLayers` call and a four-layer branch in the zone cue.
- **Medium** for the darkness-tier scaling values. The Mädchen's audio mirrors her bloodlust tier through the `madchen-bloodlust-meter` and the Strike cinematic severity ladder, but the Mädchen's audio lives in `arenaAudio.ts`, not `audio.ts`. The darkness-to-cue multipliers (root × 0.92, gain × 1.15, duration × 1.2 per tier) are recipe proposals — they produce a descending, heavier, longer cue palette as darkness rises, but the exact values should be tuned against the existing mix (master 0.55, Vigil of Ash Phrygian pad at 0.58, ambience at 0.34) and may need adjustment once the cues are audible.
- **Unverified.** The Arena Audio engine internals beyond what `arenaAudio.test.ts` asserts (28 tests — the crowd bed, horn, finisher score, and `playArenaCue` scheduling). The exact call sites in `CombatArena3D.tsx` for the street-combat audio-mode branch (the file is ~8,000 lines and was not fully read — only its imports and `data-arena-audio-beats` wiring were confirmed via `docs/civic-art-direction.md:704` and `docs/arena-breeding-gambling.md:75–76`). The `jungenZersetzung.ts` dialogue engine and `jungenEngine.ts` do not yet exist, so call sites are proposed from the design doc's API surface, not confirmed against live code. No browser, build, or E2E was run (read-only seat). No audio was heard — all cues are described from source recipes, not from listening. The `npm test` count at HEAD is unverified — the 2,431-test figure in `docs/madchen-blood-rites.md:108` is from a peer report, not this session.

---

*Read-only seat: no app, test, or git write beyond this file. The audio engine (`src/game/audio.ts`, 519 lines), music engine (`src/game/musicEngine.ts`, 697 lines), arena audio (`src/game/arenaAudio.ts`, referenced in `docs/civic-art-direction.md:776`), and Jungen design doc (`docs/atlantis-jungen.md`, 418 lines) were read in full. The Mädchen blood-rite doc (`docs/madchen-blood-rites.md`, 141 lines), first-blood doc (`docs/madchen-first-blood-to-knife.md`, 67 lines), prior Wave-13 audio audit (`docs/gamedev-team/wave-13/09-audio-engineer.md`), and peer Wave-109 redteam review (`docs/gamedev-team/wave-109/01-redteam-and-testing.md`) were read for precedent and conventions. The `docs/audio-design.md` file does not exist. No audio was heard — all cues are described from source recipes, not from listening.*


---
*Read-only seat report — no app/tests/git changes (only file written is this report).*
