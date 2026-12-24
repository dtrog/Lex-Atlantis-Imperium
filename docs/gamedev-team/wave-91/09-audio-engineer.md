# Wave 91 — Audio Director Review

**Seat 09 · Audio Director** · task-9 · workspace `/Users/damientrog/antigravity/Lex-Atlantis-Imperium`
**HEAD read** `38179203d3f20be6d6b57b0c241f13b90b62723a` at 2026-12-23T23:57Z (00:57 CET); tree dirty only `docs/gamedev-team/README.md` (M) and `docs/gamedev-team/wave-91/` (untracked).
**Method:** read-only review of code, tests and docs, plus one `./node_modules/.bin/tsx -e` measurement of `ARENA_SFX_RECIPES` / `finisherImpactDelay`. No application run, no test executed, no code or git writes.

## Verdict

**NEEDS_WORK — the kill has a contact stack, not a score.** Wave 88 made the contact itself honest (`FINISHER_CONTACT_CUES`, `src/game/arenaFinisher.ts:94–110`; six distinct stacks; `wave-88/00-report.md:55–62`), so this is not a "no audio" finding. But the finisher is still **one burst fired at one render-clock beat**: nothing rises into the blow, nothing sounds in the 1.2 s between the 260 ms clang and `resolveDelay`, the arena never actually goes quiet (the 950 ms `crowd_gasp`, the 1.65 s `crowd_cheer` and the ambience bed all ring through the slow-motion), and humiliation has no prop sound at all — its joke is `cast_chime` + `crowd_laugh`. Separately, the victory fanfare fires at `phase === 'victory'` before any verdict exists (`src/components/CombatArena3D.tsx:1710–1723`, deps omit the verdict), so the 2.1 s fanfare can be over before the player's thumb, or ring under the cut while its 10 layers eat the voice budget. The moment is loud; it is not *written*.

## Evidence inspected

- `src/game/arenaAudio.ts` (1,805 lines): family union 72–83, catalog 94–132 (37 cues), limits 135–152 (`maxActiveVoices 40`, `maxConcurrentCues 10`, `priorityCueHeadroom 4`), `PRIORITY_CUES` 618–633, `CUE_MIN_GAP_MS` 635–650, `CUE_MUSIC_DUCK` 657–666.
- `playCueInternal` 1550–1596: cue budget 1566–1568, per-cue min gap 1570–1573, `activeVoices.size >= maxActiveVoices` checked once at 1575, `activeCueEnds.push(now + durationMs/1000)` 1578, `startAt = now + 0.005 + clamp(delaySeconds, 0, 0.5)` 1582, music duck 1590–1591.
- Facade 1658–1805: `startArenaAmbience` 1679, `setArenaAmbience` 1694, `stopArenaAmbience` 1709 (0.2 s fade), `playArenaCue(cue)` 1722–1729 (no volume/delay exposed), `playArenaVisualEvent` 1735–1747 (hard-coded `i * 0.045` stagger), `playArenaHorn` 1750, `playArenaCrowd` 1760.
- `getArenaAudioDiagnostics` 1636–1651 returns only `activeVoices / ambienceRunning / ambienceWanted / ambienceIntensity / contextState`; grep: no reader in `src/`, no `data-arena-audio*` attribute, no window hook. **No audio is observable from tests.**
- Recipe measurement (layers = tones + noises): `knockout_drum` 5 / 900 ms, `blade_clash` 5 / 260, `cast_chime` 7 / 640, `trident_thrust` 5 / 340, `impact_flesh` 3 / 220, `poleaxe_cleave` 4 / 480, `brazier_swell` 8 / 1050, `swing_heavy` 4 / 420, `beast_bite` 5 / 280, `crowd_laugh` 11 / 900, `crowd_cheer` 7 / 1650, `crowd_gasp` 5 / 950, `war_horn` 6 / 1550, `victory_fanfare` 10 / 2100.
- Contact-stack voice cost at the strike: imperial 17, vanguard 8, maedchen 14, carnifex 15, gladiator 12, beast 8; humiliation (`cast_chime` + `crowd_laugh`) 18.
- `src/game/arenaFinisher.ts`: `FATALITY_ATTACK_DURATION = 1.2` (27), `FATALITY_ATTACK_START = 0.05` (28), `finisherImpactDelay = START + DURATION * style.impact` (84–85), impacts `.56/.48/.55/.55/.55/.50` (33–58) → contact **s = 722 / 626 / 710 / 710 / 710 / 650 ms**; `FINISHER_CONTACT_CUES` 94; `finisherContactCues` 107–110 (humiliation → `['cast_chime','crowd_laugh']`).
- Contact stacks as shipped (`FINISHER_CONTACT_CUES`, 94–105), order preserved by W2: imperial `knockout_drum, blade_clash, cast_chime` (17 voices) · vanguard `trident_thrust, impact_flesh` (8) · maedchen `poleaxe_cleave, impact_flesh, cast_chime` (14) · carnifex `poleaxe_cleave, impact_flesh, brazier_swell` (15) · gladiator `swing_heavy, impact_flesh, blade_clash` (12) · beast `beast_bite, impact_flesh` (8).
- Slow-motion state used by the write-up: `fatalitySlowUntilRef` set to `performance.now() + 1700` (3957), read on every frame as `fatalitySlow`, scaled by `FINISHER_SLOWMO = 0.4` (306) into `animDt` (2325) → the visible slow-motion window in the world clock is the full 1.7 s, then hold 1.2 s; the audio design may only feed the `beat()` offsets, never those clocks.
- Per-beat audio census of the pre-wave finisher (grep `playArenaCue|playArenaCrowd|playArenaHorn` in 3600–4140): 3789 gasp, 3948 contact loop, 3993 humiliation laugh, 4037 fatality cheer — four sound calls, all at the top of the cut, none after `s`.
- `CombatArena3D.tsx:3945–4041` `beat(strikeDelay, …)`: 3948 contact loop calls `arenaAudio.playArenaCue(cue)` with no volume/delay; 3952–3956 stage `'strike'`; 3957 `fatalitySlowUntilRef = performance.now() + 1700`; humiliation branch 3958–3997 (`triggerCrowdWave?.('laugh')` 3991, `playArenaCrowd('laugh')` 3993); fatality branch 4002–4041 (`triggerCrowdWave?.('cheer')` 4035, `playArenaCrowd('cheer')` 4037).
- The other finisher beats carry visual work only: `strikeDelay + 0.85` 4045–4052 (camera), `+0.24` 4055–4062 (defeat pose), `+0.46` 4063–4085 (ground dust / shockwave, radius 1.15), `resolveDelay` 4088–4126 (restore). **None plays a sound.**
- Render clock: `dt = min(0.05, …)` 2310, `clock.elapsed += dt` 2312–2313, software-GL throttle 2303–2308 (early return, up to 180 ms), `animDt` × `FINISHER_SLOWMO` 2325 (constant 0.4 at 306) feeding mixer and `vfx.update` 2457, `pendingFx` drain 2425–2432. `FINISHER_HOLD_MS = 1200` (304).
- Terminal effect 1710–1723: `stopArenaAmbience()` 1717, `playArenaHorn('victory' → victory_fanfare)` 1718, `playArenaCrowd('cheer' → crowd_cheer)` 1719, deps `[arenaShow, combat.phase]` 1723. Ambience call sites in the whole component: 1679, 1704, 1717 only (grep).
- Verdict ordering: `spectacleVerdict(campaign, combat, choice)` refuses unless `combat.phase === 'victory'` (`src/game/spectacleInterventions.ts:800–802`) and unset (803–805); slay 875, humiliate 842 → the verdict is structurally always *after* the terminal effect.
- Humiliation data: `src/game/arenaHumiliation.ts:22–42` — `HUMILIATION_PROP_DEFS` holds label, moveName, windup, crowdLine and **no sound field**; props `pacifier_scepter`, `rubber_chicken`, `pram_of_the_fallen`, `cap_and_bells`, `diaper_of_shame`.
- Tests: `src/game/arenaAudio.test.ts` (1,115 lines, 26 tests; recipe-shape asserts 82–123; mock 606–799; `MockSourceNode.start(_when = 0, _offset)` discards `when`, 715–723); `src/game/arenaFinisher.test.ts` (124 lines, 7 tests; source regexes 118–124 pin the literals `playArenaCrowd('cheer')` / `playArenaCrowd('laugh')` and `finisherContactCues(` within 900 chars of `beat(strikeDelay`; literal comments 88–99). E2E `tests/e2e/arena-fatality.mjs` and `arena-humiliation.mjs` assert DOM/visual state only — **zero audio assertions**; `data-arena-*` attributes 4824–4835 contain no audio entry.
- Docs: `docs/arena-breeding-gambling.md:75–76`; `docs/civic-art-direction.md:719` still claims no unit test asserts synthesis; cue table 743–749. Wave-91 plan `docs/gamedev-team/wave-91/00-wave-plan.md`: task-9 focus "Finisher/humiliation sound, crowd, sync with animation beats", baseline `3817920`, baseline `npm test` 2,544 pass.

## Findings

| ID | Sev | Finding |
|----|-----|---------|
| F-A01 | high | **Score arrives before the decision.** The terminal effect plays `stopArenaAmbience()` + `victory_fanfare` (10 layers, 2.1 s) + `crowd_cheer` (7 layers) at `phase === 'victory'` (`CombatArena3D.tsx:1710–1723`), while the verdict is only legal after victory (`spectacleInterventions.ts:800–805`). Take the thumb late and the slay/humiliate is scored by silence (fanfare already spent); take it fast and 17 fanfare/cheer voices predate the strike, so the 40-voice cap drops the tail of the new score. F-A01 must be fixed *with* W2 or the new cues will be eaten. |
| F-A02 | high | **One instant is the whole score.** All contact cues fire at `s` (3948); the beats at `s+0.24`, `s+0.46`, `s+0.85` and `resolveDelay` (`s+1.95`) schedule visual work only (4055–4126). For imperial that is 722 ms of dark before the hit and 1.23 s of nothing after a 260 ms clang. No riser, no arrival of the body, no cadence over the slow-motion. |
| F-A03 | high | **Humiliation is scored as a pale kill.** `finisherContactCues(style,'humiliation')` gives `cast_chime` + `crowd_laugh` (109) — a magic chime for a rubber chicken, and no gag timing. The duplicate `playArenaCrowd('laugh')` (3993) is dropped by the per-cue min-gap (1570–1573), so it costs a call, not a double. No prop sound exists anywhere (arenaHumiliation.ts:22–42). |
| F-A04 | medium | **No hush is producible with today's calls.** `crowd_gasp` is 950 ms, `crowd_cheer` 1650 ms, `crowd_laugh` 900 ms; ambience runs at 0.05–0.35 gain and there is no bed-duck API — only `stopArenaAmbience()` (0.2 s fade) and `setArenaAmbience(min 0.05)` (1694–1719). The "held breath" beat of the slow-motion cannot be expressed. |
| F-A05 | medium | **The playback API cannot express dynamics.** `playArenaCue(cue)` exposes no volume and no delay (1722–1729) although `playCueInternal(cue, volume?, delaySeconds)` already accepts both with a 0.5 s clamp (1582); only the private visual-event helper staggers, at a fixed 45 ms (1747). Per-beat gain (body 1.0 / weapon 0.85 / ornament 0.45) and audio-clock sub-beat scheduling are unreachable without a new options arg. |
| F-A06 | medium | **Nothing measurable exists.** `getArenaAudioDiagnostics()` (1636–1651) has no consumer; no `data-arena-audio*` attribute, no assertion on any finisher cue in unit or E2E tests. The AudioContext mock's `start(_when)` throws the scheduled time away (arenaAudio.test.ts:715–723), so an audio-clock offset test is impossible until the mock records `when`. |
| F-A07 | medium | **Voice-cap arithmetic is fragile.** `activeVoices.size >= maxActiveVoices` is checked once before the layer loop (1575) and `activeCueEnds.push(now + durationMs/1000)` ignores the delay (1578) — a delayed cue is counted as active from call time. At the strike, imperial currently needs `gasp 5 + contact 17 + eventual cheer 7 = 29`; the new score has to be budgeted explicitly (see W2 table, which stays ≤ 40 even with the gasp ringing, and ≤ 34 at the sting beat). |
| F-A08 | low | **Pinned source-regex tests will go red in the same change** (`arenaFinisher.test.ts:118–124`): the `playArenaCrowd('cheer')` / `('laugh')` literals and the `finisherContactCues(`-within-900-chars-of-`beat(strikeDelay` regex must be migrated to the new wiring by the implementer, not deleted silently. The behavioural assertions (six distinct stacks, `imperial` is not `beast`, the `kill`/`joke` split at 101–116) must stay. |
| F-A09 | low | **Docs drift.** `docs/civic-art-direction.md:719` still says no test asserts synthesis; its cue table (743–749) and `docs/arena-breeding-gambling.md:75–76` describe the contact beat but not the new score. Update in W2. |

## Wave-2 task

### W2-AUDIO-16 — Score the finisher wind-up to verdict: riser → contact stack → hush → fall → cadence, 12 new procedural cues, prop voice

**Goal.** Replace the single strike burst with a beat-driven score computed from `finisherImpactDelay` (no magic numbers in the component): `s = Math.round(finisherImpactDelay(style) * 1000)` ms. The score starts at the wind-up (`beat(attackStart)`), fires the contact stack with per-cue gain and 18 ms stagger, schedules the whole 0–480 ms subtree from the strike beat on the **audio clock** via `delayMs`, then hands over to one cadence (fatality: `brass_sting`) or one gag button (humiliation: `humiliation_razz`). The ambience bed is stopped at the strike (real silence under the slow-motion) and restored at `resolveDelay`. The terminal effect stops grabbing the horn while a spectacle verdict is pending.

**Files (inScope)**
`src/game/arenaAudio.ts` · `src/game/arenaAudio.test.ts` · `src/game/arenaFinisher.ts` · `src/game/arenaFinisher.test.ts` · `src/game/arenaHumiliation.ts` · `src/game/arenaHumiliation.test.ts` · `src/components/CombatArena3D.tsx` · `tests/e2e/arena-fatality.mjs` · `tests/e2e/arena-humiliation.mjs` · `docs/arena-breeding-gambling.md` · `docs/civic-art-direction.md`

**Ownership.** One implementer owns the eleven files above for the run; `CombatArena3D.tsx` is the shared hot file, so the lead should serialise W2-AUDIO-16 against any other wave-91 task that edits the arena component or its E2E scripts (check at the checkpoint before starting).

**A. Pure timeline — `src/game/arenaFinisher.ts`**
`export function finisherSoundTimeline(style: FatalityStyleId, kind: FinisherKind, propId?: HumiliationPropId): FinisherSoundCue[]` where `FinisherSoundCue = { beat: FinisherSoundBeat; atMs: number; cue: ArenaSfxCue; volume: number }`, `atMs` relative to cut start, sorted ascending. `FinisherSoundBeat = 'gasp' | 'riser' | 'contact' | 'apex' | 'hush' | 'fall' | 'clatter' | 'sting' | 'prop' | 'laugh' | 'razz'`. Contact gains: index 0 → 1.0, 1 → 0.85, 2 → 0.45 (so the body leads and the ornament answers). `s`: imperial 722, vanguard 626, maedchen 710, carnifex 710, gladiator 710, beast 650.

| beat | fatality atMs | cue (vol) | humiliation atMs | cue (vol) |
|---|---|---|---|---|
| gasp | 0 | `crowd_gasp` .85 | 0 | `crowd_gasp` .80 |
| riser | `max(50, s − 360)` | `swing_riser` .55 | `max(50, s − 320)` | `swing_riser` .40 |
| contact | `s + 18·i` | `finisherContactCues(style,'fatality')[i]` (1.0/.85/.45) | `s` | `humiliationPropSound(propId)` .80 |
| laugh | — | — | `s + 60` | `crowd_laugh` .85 |
| razz | — | — | `s + 220` | `humiliation_razz` .80 |
| apex | `s + 40` | `crowd_apex` .95 | — | — |
| hush | `s + 240` | `crowd_hush` .50 | — | — |
| fall | `s + 460` | `body_fall` .95 | `s + 460` | `body_fall` .45 |
| clatter | `s + 480` (skip `beast`) | `armor_clatter` .70 | — | — |
| sting | `s + 620` | `brass_sting` .80 | — | — |

Every cue is on or before `resolveMs = s + 1950`; `brass_sting` ends at `s + 1920` (30 ms before resolve); `humiliation_razz` ends at `s + 1470`. Fatality without hush is not an option — the hush is the diegetic silence; `crowd_apex` must be silent by ~1.06 s so the sting enters into the gap. Humiliation drops `cast_chime` from its stack (the joke must not be magic): `finisherContactCues(style,'humiliation')` returns `['crowd_laugh']` … keep it non-empty and distinct from every fatality stack; the timeline adds the chime-free prop/laugh/razz beats.

Imperial fatality beat map, for the implementer to check the component against (s = 722, resolve = 2672 ms):

| beat | atMs | cue | called from |
|---|---|---|---|
| gasp | 0 | `crowd_gasp` | finisher effect top (existing, 3789) |
| riser | 362 | `swing_riser` .55 | `beat(attackStart)` with `delayMs = 362 − 50 = 312` |
| contact | 722 / 740 / 758 | `knockout_drum` 1.0 · `blade_clash` .85 · `cast_chime` .45 | `beat(strikeDelay)`, `delayMs = 0 / 18 / 36` |
| apex | 762 | `crowd_apex` .95 | same beat, `delayMs 40` |
| hush | 962 | `crowd_hush` .50 | same beat, `delayMs 240` (+`stopArenaAmbience()`) |
| fall | 1182 | `body_fall` .95 | same beat, `delayMs 460` |
| clatter | 1202 | `armor_clatter` .70 | same beat, `delayMs 480` (not for `beast`) |
| sting | 1342 | `brass_sting` .80 | `beat(strikeDelay + 0.62)`, `delayMs 0` |
| resolve | 2672 | — | `beat(resolveDelay)` → `startArenaAmbience(crowdIntensityRef.current)` |

Humiliation differs only where the table above says: no apex/hush/clatter/sting, no `cast_chime`; `crowd_laugh` enters at 782 via `delayMs 60`, `humiliation_razz` at 942 via `delayMs 220`, `body_fall` at 1182 at volume .45; the bed is not stopped for humiliation (the laugh carries the room) and `startArenaAmbience` is not called at resolve.

Contract consequences the implementer must land with the code: `finisherContactCues('x','humiliation')` now has length 1 (`['crowd_laugh']`) so the existing `joke.length >= 2` assertion at `arenaFinisher.test.ts:101–116` must be rewritten as "humiliation stack is exactly `['crowd_laugh']` and contains no impact cue"; the `joke.includes('crowd_laugh')` assertion still holds. `FINISHER_CONTACT_CUES` stays untouched for the six fatality styles.

**B. Prop voice — `src/game/arenaHumiliation.ts`**
`export function humiliationPropSound(propId: string): ArenaSfxCue` — `rubber_chicken → chicken_honk`, `pacifier_scepter → pacifier_squeak`, `pram_of_the_fallen → pram_creak`, `cap_and_bells → jester_bells`, `diaper_of_shame → raspberry_rasp`, unknown id → `pacifier_squeak`. No audio state on `HUMILIATION_PROP_DEFS` (pure map, keeps the defs data-only). `HumiliationPropId` type export if present.

**C. 12 new cues — `src/game/arenaAudio.ts` catalog + `ARENA_SFX_RECIPES`** (family, durationMs, gain; every layer ≤ 0.4 gain, recipe max-end + 0.04 ≤ duration + 0.6 per test at 82–123; all distinct; 37 → 49 cues)

| cue | family / ms / gain | layers (tone: wave freq→toFreq dur gain delay attack filterHz; noise: filter freq→toFreq q dur gain delay attack) |
|---|---|---|
| `swing_riser` | weapon / 380 / .60 | sine 180→420 .30 .03 att .18 · bandpass 260→2400 q1.1 .34 .16 att .24 · highpass 1400 .26 .05 d.08 att .16 |
| `crowd_apex` | crowd / 900 / 1.0 | bandpass 800→1700 q1 .42 .17 att .12 · bandpass 520→900 q.8 .34 .12 d.04 att .10 · highpass 2100 .50 .05 d.18 att .10 · lowpass 180 .80 .08 d.22 att .05 · triangle 220→330 .30 .03 att .06 |
| `crowd_hush` | crowd / 700 / .5 | sine 58→41 .55 .05 att .20 d.04 · bandpass 520→110 q.9 .60 .07 att .22 d.02 · lowpass 240→90 .50 .05 att .16 |
| `body_fall` | body / 560 / .95 | sine 76→36 .32 .20 att .006 · triangle 128→62 .22 .09 d.012 att .004 · lowpass 420→130 q.7 .28 .26 att .006 · bandpass 1500 q1.8 .18 .055 d.05 att .02 (sand hiss) |
| `armor_clatter` | impact / 400 / .75 | triangle 760→520 .07 .045 d.02 · bandpass 2100 q2.6 .07 .08 d.03 · bandpass 1600 q2.2 .06 .06 d.11 · bandpass 2700 q3 .05 .04 d.19 |
| `brass_sting` | fanfare / 1300 / .85 | saw 73.42 1.25 .11 att .06 f520 (D2) · saw 146.83 1.18 .07 d.04 att .05 f900 (D3) · saw 220 1.05 .06 d.10 att .06 f1400 (A3) · saw 293.66 .85 .045 d.18 att .08 f1800 (D4) · triangle 36.71 1.2 .07 att .08 (D1 sub) · lowpass 280→150 q.6 1.1 .06 d.04 att .10. Open D, no third; ends 1.29 s; scheduled at s+620 → ends s+1920 |
| `humiliation_razz` | fanfare / 1300 / .85 | saw 311.13→277.18 .16 .09 f800 · saw 277.18→233.08 .18 .09 d.20 f800 · saw 233.08→155.56 .62 .10 d.40 f700 · triangle 155.56→130.81 .55 .07 d.44 · sine 880→1760 .18 .04 · lowpass 600→200 .50 .05 d.42. Three descending "wah"s onto a long last one; ends 1.06 s |
| `chicken_honk` | body / 360 / .80 | saw 330→190 .14 .10 f900 · saw 190→360 .12 .08 d.14 · bandpass 900 q2 .10 .06 d.26 |
| `pacifier_squeak` | body / 280 / .80 | sine 1250→1680 .10 .06 · sine 1680→980 .12 .05 d.10 |
| `pram_creak` | body / 460 / .80 | triangle 420→470 .12 .05 · triangle 440→500 .12 .045 d.15 · triangle 400→450 .16 .04 d.30 |
| `jester_bells` | body / 560 / .80 | sine 1318.51 .22 .05 · sine 1567.98 .20 .045 d.10 · sine 2093 .24 .035 d.20 · highpass 5200 .10 .03 d.02 |
| `raspberry_rasp` | body / 400 / .80 | bandpass 240→150 q2.4 .12 .16 · lowpass 380 .10 .12 d.13 · bandpass 180 q2 .14 .13 d.24 |

**D. Playback and budget — `src/game/arenaAudio.ts`**
- `playArenaCue(cue, opts?: { volume?: number; delayMs?: number })` → `playCueInternal(cue, opts?.volume, (opts?.delayMs ?? 0) / 1000)`. One-arg callers unchanged. Do not raise the 0.5 s clamp: the design keeps every delayed call ≤ 480 ms; the sting starts from its own beat (`strikeDelay + 0.62`).
- Add to `PRIORITY_CUES`: the 7 new non-prop cues plus the fatality contact cues (`impact_flesh`, `blade_clash`, `poleaxe_cleave`, `trident_thrust`, `swing_heavy`, `beast_bite`, `knockout_drum`, `cast_chime`, `brazier_swell`) and `crowd_laugh`, so the finisher can use the 4-slot priority headroom and cannot be budget-dropped by a loud run-in.
- Add to `CUE_MUSIC_DUCK`: `brass_sting → [0.4, 1000, 500]`, `crowd_apex → [0.55, 600, 400]`, `humiliation_razz → [0.5, 700, 400]`.
- Voice arithmetic to stay ≤ 40: at strike, imperial `gasp 5 + contact 17 + apex 5 + hush 3 + fall 4 + clatter 4 = 38`; carnifex 36, gladiator 33, maedchen 31, vanguard 25, beast 25 (no clatter); humiliation ≤ 30 (`gasp 5 + prop ≤ 4 + laugh 11 + razz 6 + fall 4`). At the sting beat: 28 live + 6 = 34. Do not add layers to these recipes without re-doing this sum.
- Diagnostics: add `recentCues: { cue: string; atMs: number; volume: number }[]` (bounded ring, last 16, `atMs = nowMs()`-domain scheduled start) to `getArenaAudioDiagnostics()` (1636–1651). Keep the existing five fields.

**E. Wiring — `src/components/CombatArena3D.tsx`**
- Compute `sound = finisherSoundTimeline(finisher.id, cineKind, primaryHumiliationProp?.id)` once at the top of the finisher effect (the primary prop is the one already chosen for `humiliationProps`, line 3968); replace the 3948 loop with `sound.filter(c => c.beat === 'contact')` → `playArenaCue(c.cue, { volume: c.volume, delayMs: c.atMs - s })`.
- `beat(attackStart, …)`: keep the existing visual block, add `playArenaCue('swing_riser', { volume: riserCue.volume, delayMs: Math.max(0, riserCue.atMs - Math.round(attackStart * 1000)) })` (imperial 312 ms; all styles ≤ 500).
- `beat(strikeDelay, …)`, fatality: contact loop, `crowd_apex` at 40, `arenaAudio.stopArenaAmbience()` (the bed fades in 0.2 s into the hush), `crowd_hush` at 240, `body_fall` at 460, `armor_clatter` at 480 unless beast; remove `playArenaCrowd('cheer')` at 4037 but keep the visual `triggerCrowdWave?.('cheer')` at 4035.
- `beat(strikeDelay, …)`, humiliation: `playArenaCue(propCue,{volume:.8})`, `crowd_laugh` at 60, `humiliation_razz` at 220, `body_fall` at 460 (.45); remove `playArenaCrowd('laugh')` at 3993 but keep `triggerCrowdWave?.('laugh')` at 3991; do not call `stopArenaAmbience` here. All `delayMs` values come from `cue.atMs - s` — no literal milliseconds in the component.
- New `beat(strikeDelay + 0.62, …)`: fatality → `playArenaCue('brass_sting', { volume: cue.volume })`; humiliation → nothing (razz is already on the clock from the strike beat).
- `beat(resolveDelay, …)`: add `arenaAudio.startArenaAmbience(crowdIntensityRef.current)` after the visuals (fatality only; the humiliation run never stopped the bed).
- Terminal effect 1710–1723: add `combat.spectacleVerdict` to the deps. On `victory` with `combat.spectacle && !combat.spectacleVerdict` → return **before** setting `arenaTerminalRef`/`key` (the verdict card owns the sound; the bed keeps running). On `victory` + verdict `'spare'` → as today (`stopArenaAmbience`, `victory_fanfare`, crowd `'cheer'`). On `'slay'` / `'humiliate'` → set the key, play nothing, do not stop the bed (resolve restores it). On `'defeat'` and on non-spectacle victories → unchanged. If a spectacle verdict never arrives the horn is withheld: intended trade-off, the verdict card is the only place the choice can be made.
- There are only three ambience call sites (1679, 1704, 1717); none of the other two runs on verdict change, so no further guard is needed — but re-grep after editing.
- DOM diagnostics (same family as 4824–4835): reset `data-arena-audio-beats=""` when the finisher effect starts; at `beat(strikeDelay)` set `"riser,contact,apex,hush,fall,clatter"` (fatality) or `"riser,prop,laugh,razz,fall"` (humiliation); append `",sting"` in the `+0.62` beat.

**Acceptance (must all pass)**
1. `ARENA_SFX_CUES` = 49 ids ↔ `ARENA_SFX_RECIPES` keys exact; the 12 new recipes are pairwise distinct and distinct from all old ones; every layer passes the ≤ 0.4 gain / ≤ 2.1 s / ≤ 12-layer bounds; `maxEnd + 0.04 ≤ durationMs/1000 + 0.6`.
2. `finisherSoundTimeline('imperial','fatality').map(c => [c.beat, c.atMs])` equals `gasp 0, riser 362, contact 722, contact 740, contact 758, apex 762, hush 962, fall 1182, clatter 1202, sting 1342`; every style: last `atMs` is `sting = s + 620`, `s + 620 + 1300 ≤ s + 1950`, `riser ≥ 50`, `atMs` strictly ascending per beat; `beast` has no `clatter`; every cue id exists in the catalog. Humiliation (any style/prop): `gasp 0, riser max(50,s−320), prop s, laugh s+60, razz s+220, fall s+460`, no `apex`/`hush`/`clatter`/`sting`/`cast_chime`.
3. Voice budget: sum of recipe layers for cues live at the strike (gasp when `950 > s`, contact stack, apex, hush, fall, clatter) ≤ 40 for all six styles; same ≤ 40 at `s + 620` including the sting; add the assertion over all styles so future layers fail loudly. Hush is audible logic, not just data: `crowd_apex` recipe max-end ≤ 1.06 s.
4. AudioContext mock: extend `MockSourceNode.start(when)` to record `startedAt` (test lines 715–723); at `ctx.currentTime = 10`, `arenaAudio.playArenaCue('crowd_hush', { volume: .5, delayMs: 240 })` → the first scheduled oscillator's `startedAt` is `10.245 ± .001`; `playArenaCue('brass_sting')` after advance leaves `getArenaAudioDiagnostics().recentCues` with the cue name. `playArenaCue('x')` with no opts behaves exactly as before (26 existing tests stay green).
5. E2E `arena-fatality.mjs`: after the existing strike/`data-arena-verdict-reaction` assertions, the host's `data-arena-audio-beats` equals `riser,contact,apex,hush,fall,clatter,sting`. `arena-humiliation.mjs`: equals `riser,prop,laugh,razz,fall`. Neither run may have the terminal fanfare in the list. `FINISHER_HOLD_MS`/strikeAt thresholds must stay as they are (the gate saw strikeAt 778 ms for imperial in Wave 88).
6. Terminal-effect unit coverage (new, pure-source or behavioural): the literal `playArenaHorn(combat.phase === 'victory' ? 'victory' : 'defeat')` may remain, but the victory branch must be guarded by the verdict predicate; the regexes at `arenaFinisher.test.ts:118–124` are migrated to `finisherSoundTimeline(` + `beat(strikeDelay + 0.62` and the six-stack behavioural test stays. `npm run lint` clean.
7. Docs: cue table in `docs/civic-art-direction.md` gains the 12 cues (family, ms, gain); `:719` sentence replaced by the now-true test statement; `docs/arena-breeding-gambling.md:75–76` describes riser → contact → hush → fall → sting and the withheld victory fanfare.

**Acceptance command.**
`./node_modules/.bin/tsx --test src/game/arenaAudio.test.ts src/game/arenaFinisher.test.ts src/game/arenaHumiliation.test.ts && npm run lint`
then `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/run-e2e.mjs --filter="arena-(fatality|humiliation)" --swiftshader`
(add `--build` if `dist/` is stale). All three must exit 0 with the existing 26 `arenaAudio` + 7 `arenaFinisher` tests plus the new ones; attach the exit codes and the two `data-arena-audio-beats` values to the implementation report.

**Out of scope.** Re-timing `finisherImpactDelay` or the 1.95 s resolve; changing `FINISHER_SLOWMO`; new audio files, samples or generated music (everything stays procedural WebAudio); stereo panning or per-cue buses; the `0.5 s` delay clamp; ambient loop synthesis; any other wave's files; E2E screenshot baselines.

**Runner-up (if scope must be cut).** Drop the five prop cues (the last four recipes in table C and the `humiliationPropSound` map); play `humiliation_razz` alone at the humiliate strike beat and skip the `prop` beat. Keep the timeline, the hush, the sting, the terminal-effect fix and acceptance items 1, 2, 4, 6, 7 — the kill is scored correctly and the joke still has a button, at the cost of the props' individual voice. (A second variant, scheduling the sting from the strike beat by raising the 0.5 s clamp to 2 s, is rejected: a 1.3 s lead time is counted `activeVoices` at schedule time, 1575, and complicates the cap; the extra `beat(strikeDelay + 0.62)` reuses the existing beat machinery.)

**Size estimate.** ~230 lines in `arenaAudio.ts` (12 recipes + opacity + duck + priority + diagnostics), ~70 in `arenaFinisher.ts`, ~15 in `arenaHumiliation.ts`, ~80 lines changed in `CombatArena3D.tsx`, ~12 tests across three test files and two E2E scripts. All procedural, zero new assets.

## Confidence

- **High:** line anchors and call topology in `arenaAudio.ts` / `CombatArena3D.tsx` / `arenaFinisher.ts` (read at HEAD above); rule of the voice budget, 0.5 s clamp, min-gap and terminal-effect ordering; layer counts and durations measured by command; absence of audio assertions in unit/E2E tests (grep). The arithmetic in the W2 budget table follows from those measurements.
- **Medium:** perceptual claims (that a 0.12 s attack crowd noise + hush + brass open-D reads as "the arena holds its breath"; that 45 ms stagger should be 18 ms for body/ornament order) are design judgement, not measured.
- **Unverified:** I did not run the app, the E2E suite or any test; I did not listen to any cue; `musicEngine` activity during the arena (so the CUE_MUSIC_DUCK effect) is unmeasured; the exact E2E command/flags. Confidence on the *implementation* is bounded by the mock's inability to observe real scheduling until acceptance item 4 lands.
- **Footnote:** Ready for the lead's synthesis; the implementation wave must re-read current bytes before editing (HEAD may have moved since 23:57Z, and the wave changed `.agents/skills/lex-gamedev-team/SKILL.md`, `scripts/gamedev-wave.mjs`, `src/game/gamedevWaveGate.test.ts` while this review was being written).

Only file written is this report. No app/tests/git changes.
