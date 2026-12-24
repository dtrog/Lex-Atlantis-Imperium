# Wave 94 — 06 arena animation: the beat is written, the hit is not locked to it

**Seat:** animation-director · **Task:** task-40 · **Tree:** HEAD `a53b784` + dirty Wave-94 edits, read at 03:06–03:25 (current bytes) · **Writes:** this report only.

## Verdict

**CONDITIONAL PASS — the arena has real, authored choreography, but two clocks are driving it and the signature verdict contact lands in the wrong place.** The direction layer is genuinely present: six finisher styles with per-style clip and contact cue stacks, a two-beat verdict set-piece (wind-up, 1.2 s attack, 0.4× slow-motion for 1.7 s, the 1.60 s `last_breath` / 1.70 s `shame_writhe` companion clip starting 0.45 s before contact, resolve at +1.95 s), a clearance-aware verdict camera planner, laurel and ola crowd reactions, a 680 ms finisher hold with a wide tableau, and a saluting winner. That is not a placeholder; it reads as designed.

The weakness is where the user's brief points — *livelier, visible, higher fidelity*. The live show delivers its hit 220 ms after the swing begins (`src/game/arenaShow.ts:1555`) while the authored contact keys sit at 0.250–0.322 s of the 0.52 s clip, the hit reaction lasts only 0.36 s against a 0.44 s clip, every humanoid power strike is forced to `slam`, the 2× speed button does not scale the animation clock, and the verdict's slash, burst, sparks and blood are emitted 1.25 m above the fallen actor's root — in front of a body that is lying on the sand. The test and gate story belongs to `07-animation-qa.md`; this report stays on direction and choreography. **No blocker for the existing overlay; one Wave-2 task is warranted before calling this "high fidelity".**

## Evidence inspected

- **Verdict orchestration (current bytes):** `src/components/CombatArena3D.tsx:3644–3758` gate (only `phase === 'victory'` + `slay`/`humiliate`), `:3744–3804` clean-diagonal re-stage (attacker 1.6 m behind victim, victims 1.55 m apart), `:3816–3821` camera midpoint and `hitPoint`, `:3829–3875` camera plan + `setFatalityCine('wind-up')`, `:3894–3998` cinematic weapon and worn humiliation props, `:3999–4007` `beat(delay, run)` queue, `:4009–4028` Beat I attack start, `:4030–4069` last-breath clip start, `:4071–4174` contact beat, `:4178–4236` diagnostics, settle and teardown, `:4237–4277` attribute cleanup and unmount guard.
- **Finisher vocabulary:** `src/game/arenaFinisher.ts:27–59` six styles (`FATALITY_ATTACK_DURATION 1.2`, start `0.05`), `:72–81` `resolveFinisherStyle`, `:84–85` `finisherImpactDelay` (0.626/0.650/0.650/0.710/0.650 s by style), `:94–109` contact cue stacks and the humiliation stack (no flesh impact).
- **Verdict camera geometry:** `src/game/arenaVerdictCamera.ts:84–103` constants (`maxHorizontalRadius 8.6`, `minEstablishClearanceDeg 14`, establish fov 44, strike fov 36, distance 5.6 → 3.9), `:305–348` `planVerdictCamera`, `:364–372` stage description; `src/game/arenaVerdictCamera.test.ts` pins the bowl-in-frame clearance.
- **Clip and controller clocks:** `src/components/world3d/skinnedCastAnimation.ts:17–24` (`idle 4.0`, `move 0.9`, `attack 0.64`, `block 0.9`, `hit 0.44`, `defeat 1.25`), `:35–38` (`last_breath 1.6`, `shame_writhe 1.7`), `:44–71` skeletal attack lead, `:329–331` humanoid defeat root pitch `-1.20 × fall`, `:638–642` `verdictState`, `:655–691` `playVerdictClip`/`releaseVerdictClip`, `:693–709` `transition` (`fadeIn(0.16)`, `action.reset()`), `:714–769` `update`.
- **Procedural controller:** `src/components/scene3d/actorAnimator.ts:1219–1236` defaults (attack **0.52**, hit **0.36**, defeat **0.65**), `:1433–1439` `getDefaultDuration`, `:1474–1511` `setState`, `:1846–1885` `update` (`clampedDt ≤ 0.05`, auto-return for attack/hit/block, reduced-motion pose snap), `:368–430` slash keys (contact `t: 0.50`, trail `0.22–0.72`), `:431–484` overhead (contact `t: 0.56`).
- **Live show loop and event playback:** `src/components/CombatArena3D.tsx:1693–1712` rAF ticker (`acc += elapsed * speed`), `:2359–2378` render `dt ≤ 0.05`, `finisherSlow`/`fatalitySlow` and `animDt = dt * 0.4`, `:2378–2398` camera lerp alpha, `:2400–2455` per-actor lerp/pose update/weapon trail/footstep dust/removal at `680 ms` when not a spectacle, `:3110–3153` per-batch `lastSeqRef` gate and `playEvent`, `:3156–3301` attack, `:3303–3393` hit, `:3394–3474` heal/shield/combo/buff, `:3524–3614` defeat, `:3618–3642` 250 ms step stagger.
- **Attack variant resolver:** `src/components/CombatArena3D.tsx:720–767` (beast branch first, then `hasCombo`, support, **`isAoE → slam` at `:744`**, ability ids, weapon loadout); `src/components/CombatArena3D.tsx:3184–3192` call site; `src/game/types.ts:2620` `attackStyle?: string` on `CombatVisualEvent`.
- **Arena show engine:** `src/game/arenaShow.ts:473–528` `buildArenaShowFighterState` (profiles 950–1450 ms intervals, range 0.95–2.15, speeds 1.2–2.1, special every 3 / 4), `:381–405` humanoid profile table, `:1554–1561` label and cooldown, `dueAtMs = now + (isRanged ? 360 : 220) + (special ? 70 : 0)`, cooldown `×1.35` on special, `:1579–1594` `attack` event (no ability id; carries `attackStyle`, `isAoE: special`), `:1684–1712` 50 ms substeps and per-event `stepIndex`.
- **Crowd and stadium:** `src/components/scene3d/arenaEnvironment.ts:126–140` budgets, `CROWD_WAVE_DURATION 2.6`, lift 0.36 / laugh 0.29, `:150–172` `crowdWaveStrength`, `:2357–2363` pulse decay and wave timer, `:2429–2494` seat bob/lift/arms, `:2709` victory pulse, `:2741–2760` wave and laurel triggers; `src/components/CombatArena3D.tsx:1795–1816` surge reaction set, `:2779–2842` victory/defeat tableau and winner salute, `:4120` laugh wave, `:4168` cheer wave.
- **Thumbs rules:** `src/game/spectacleInterventions.ts:889–1010` — `spectacleVerdict` refuses anything but `phase === 'victory'`; `spare` returns before any cinematic state; a house defeat can therefore never reach the verdict shot.
- **Existing proof, read not re-run:** `docs/gamedev-team/wave-94/07-animation-qa.md` (its live unit run: animation family 10 files / 62 tests / 0 fail; focused E2E scripts exist but are not in the default gates); `tests/e2e/arena-fatality.mjs` (290 L) and `arena-humiliation.mjs` (288 L) read the `data-arena-verdict-*` / `data-arena-crowd-wave` attributes and assert the head rise ≥ 0.25 m, strike ≥ 600 ms, lifted seats > 0 and attribute cleanup.
- **Committed stills:** `docs/screenshots/arena-lastbreath-rise-live.png` and `arena-shame-writhe-live.png` (mtime 02:25 / 02:29, i.e. before the 02:58 edit to `CombatArena3D.tsx`); viewed in sibling reports, not re-captured here.
- **Measured for this report (throwaway `/tmp` tsx scripts against current source; no repo file written):**
  - 2v2 default card (hero 1050 ms / ally 1200 ms intervals, both 90 HP, attack 12–16): **34.4 s of show time, 162 events** (80 `attack`, 79 `hit`, 3 `defeat`), first hit at 850 ms, first fall at 13.3 s, up to 2 events in one 50 ms advance step; hero's swing gaps repeat **1050, 1050, 1050, 1450 ms** (the 1450 is the ×1.35 special cooldown).
  - Hero vs lion: **19.45 s, 71 events** (35 attack / 35 hit / 1 defeat).
  - In the same model, the visual attack→matching-hit gap is **220–270 ms** (engine 220 ms plus 0–50 ms tick quantization), the median gap between an attack event and the next hit event of any fighter is ~200 ms, and **72 of 80** attack→next-hit gaps are shorter than 260 ms (the slash contact key). This is a code-path simulation, not an instrumented browser measurement.
  - If every event were staggered at the coded 250 ms, 162 events need **40.5 s** of display for a 34.4 s bout; only the same-batch events get staggered, so in practice the extra delay lands unevenly on the second event of a burst.

### Unverified

- No browser opened, no Chrome screenshots, no WebGL frame timings; every timing above is derived from source plus the headless engine simulation. FPS, actual dropped frames, device pixel ratio and software-GL behaviour were not observed.
- The visual pose at contact was not photographed at 60 fps; the claim that the hit state begins before the clip's contact key is arithmetic from the constants and the simulation, not a frame-by-frame capture.
- The head/torso world position of a clamped, rotated defeat pose was reasoned from the authored root pitch (`-1.20 rad`) and the rig root, not sampled from a live bone in the browser. Exact anchor error is therefore an estimate (~1.2–1.5 m), not a measured value.
- I read about the last recorded green runs; I did not re-run `npm test`, lint, build or any E2E for this review (read-only seat; other seats were running Chrome and tsx servers at the time).
- Whether the committed stills show the current dirty `CombatArena3D.tsx` is unknown; the QA seat reports they predate the 02:58 edit.
- The sibling reports 05/08 were not present at 03:10 when I listed the directory; I did not read them.

## Findings

**Priority summary** — the P0 rows are the "feels simulated" defects; P1 rows are the craft gaps; P2 rows are polish.

| Priority | Finding | Beat | Evidence | Size |
|---|---|---|---|---|
| **P0** | P0-1 two clocks: hit/FX precede the contact key | live attack → hit | `arenaShow.ts:1555`; `CombatArena3D.tsx:3206–3230`; `:3230` | M |
| **P0** | P0-2 2× speed and slow frames drift the clips | all live motion | `CombatArena3D.tsx:1704`, `:2370–2374` | S–M |
| **P0** | P0-3 verdict VFX anchored to a standing spot over a prone body | verdict contact | `CombatArena3D.tsx:3820–3821`, `:4140–4158`; `skinnedCastAnimation.ts:329–331` | M |
| **P1** | P1-1 `attackStyle` ignored, every humanoid special = `slam` | attack variety | `CombatArena3D.tsx:744`, `:3184–3192`; `arenaShow.ts:1593` | S |
| **P1** | P1-2 one hit flavour, 0.36 s reaction inside a 0.44 s clip | hit reactions | `CombatArena3D.tsx:3303–3310`; `actorAnimator.ts:1227–1231` | M |
| **P1** | P1-3 ~half the bout is idle, one variant repeats | cadence | simulation 1050/1050/1050/1450 ms vs 0.52 s clip | M |
| **P1** | P1-4 strike camera lands 0.3–0.5 s after contact | verdict camera | `CombatArena3D.tsx:4160–4164`, `:2385–2396` | S |
| **P1** | P1-5 four rig families have no verdict companion clip | last breath | `livingCast.ts:43–53`; `CombatArena3D.tsx:4050–4051` | L (asset) |
| **P1** | P1-6 Mädchen Blood Rites have no on-sand beat | rite | `madchenBloodRites.ts:31–36`; `strategyEngine.ts:3919` | S–M |
| **P2** | P2-1 crowd answers only big beats, cheer and laugh both 2.6 s | crowd | `arenaEnvironment.ts:131`, `:150–172` | S |
| **P2** | P2-2 non-spectacle death removed at 680 ms of a 1.25 s fall | tactical / vetting | `CombatArena3D.tsx:2445` | S |

### Choreography map — what fires, how long, who owns the camera, what cancels it

| Beat | Motion that actually plays | Length | Camera | Cancels / overrides |
|---|---|---|---|---|
| Live attack | `setState('attack', { variant })`, variant from the resolver | **0.52 s** for every humanoid variant, one-shot auto-return (`actorAnimator.ts:1221–1226`, `:1437`) | follow lerp α = dt·3.4 inside the show, preset otherwise; no per-attack framing | any newer `forceRestart` state (buff → cast, defeat, verdict restage), unmount, reduced-motion snap |
| Power strike | same clip; humanoids forced to `slam`; `isAoE`, cooldown ×1.35, damage ×1.5 | 0.52 s | same | as above |
| Impact FX | slash arc spawned at event time on the target's goal tile; burst/dust at `attackDuration·0.4` = **208 ms**; trail off at 520 ms | instant | – | reduced motion drops several; never waits for the contact key |
| Hit reaction | `setState('hit', { hitColor })`; procedural hit 0.36 s, skinned hit 0.44 s entered over a 0.16 s fade | 0.36 s | shake 0.12 s only | a fully shielded hit becomes block; a later state wins |
| Block | `setState('block')`, 0.5 s on a full shield absorb, 0.6 s on shield/heal-style block | 0.5–0.6 s | – | next state |
| Defeat | `setState('defeat')` (0.65 s controller, never auto-returns); skinned 1.25 s clip clamps at its pose; full fall at 0.775 s | holds | none of its own; tableau later | actor removed at 680 ms when `!spectacle`; verdict restage repositions it |
| Verdict wind-up | camera establish; attacker idles then starts 1.2 s attack at `strikeDelay − lead`; victims held in defeat; all other actors hidden; cinematic weapon/worn props attached; `last_breath`/`shame_writhe` queued | contact at **0.626–0.710 s** after the click | planned establish shot; instant cut when reduced, else α = dt·5.5; `data-arena-verdict-camera` = wind-up | no mid-cine interrupt path found inside `CombatArena3D`; unmount cleanup `:4273–4277` |
| Last breath | `playVerdictClip('last_breath')` **1.60 s** / `'shame_writhe'` **1.70 s**, starts `max(0, strikeDelay − 0.45)` | 1.6 / 1.7 s | same shot | no clip on scribe/medicus/hound/lion → `fallback` + `idle`; released at resolve with a 0.18 s fade |
| Contact | contact cue stack, laugh or cheer wave, `FINISHER_SLOWMO 0.4` for 1.7 s, camera to strike, ring/burst at +0.46 s, blood at +0.24 s restart / +0.46 s puff | slow-motion window 1.7 s | push to strike fov 36 starts **at** contact, α = dt·5.5 | resolve at `strikeDelay + 1.95` restores actors, camera and attributes |
| Tableau | surviving winners play the `salute` attack variant for 2400 ms; `data-arena-verdict-*` cleared | 2.4 s | `(cx, 6.4, cz + 11.2)` fov 52, only when director-follow owns the camera (`:2801–2841`) | runs for the winning side on both outcomes; a thumbs verdict restages the pair to idle within that window |
| Crowd | cheer or laugh ola, seats bobbing with fervor; pulse decays 0.42/s, fervor 0.45/s | wave **2.6 s** | – | `reducedMotion` disables waves; ordinary hits only move fervor |

### P0-1 — Two clocks, one hit: the target reacts 40–100 ms before the attacker reaches the authored contact key

- Engine: `dueAtMs = now + (isRanged ? 360 : 220) + (special ? 70 : 0)` (`src/game/arenaShow.ts:1555`).
- Presentation: attack state starts the moment the `attack` event plays (`src/components/CombatArena3D.tsx:3206–3209`); its clip is always the controller's default 0.52 s (`actorAnimator.ts:1221–1226`, `:1437`), and the contact keys are slash `t 0.50` (260 ms), overhead `0.56` (291 ms), cleave ~`0.55`, slam/cast `0.62` (322 ms), combo `0.34` (177 ms), thrust ~`0.48`.
- The hit event is delivered ~220 ms after the attack event, so by the time the target enters `hit` the attacker is still in wind-up for all of slash, overhead, cleave, slam and cast. Measured gap in the 2v2 model: **220–270 ms**, 72/80 under 260 ms.
- The shared impact FX is hard-coded at `attackDuration * 0.4` = **208 ms for every variant** (`CombatArena3D.tsx:3230`), the melee slash arc is spawned at the event time t=0 at the target's goal tile (`:3283–3292`), and the ranged projectile is launched at t=0 (`:3286–3292`) even though the cast pose peaks at 0.62 of the clip. The dust rule only looks at `variant === 'thrust' || 'combo'` (`:3271`), not at where the contact actually is.
- Result: the audience sees the target stagger, the particle burst and the floating number before the weapon or hand reaches its contact pose; the swing then completes into a reaction already underway. This is the single clearest reason the live show reads as "simulated" rather than "choreographed".
- Direction: make one contact clock the source of truth for both. Either choose the variant before the engine schedules the strike and set `dueAtMs` from its contact key (plus the 0.05 s lead), or start the attack pose at `dueAt − contactKey` (the verdict already does exactly this for the finisher via `skeletalAttackLeadSeconds`, `CombatArena3D.tsx:4009–4016`). Then derive impact FX, trail-off and hit delivery from the same table. A pure `contactMs(variant)` next to `resolveAttackVariant` would make this unit-testable and reusable by the verdict.

### P0-2 — 2× speed and slow frames desynchronise the animation from the simulation by design

- The rAF ticker multiplies elapsed time by `speed` (`CombatArena3D.tsx:1704`, toggle `:5466–5471`), but the render loop's `animDt` is real frame time (`:2359–2374`) and is never scaled by `speed`. At 2× the engine's 220 ms melee strike lands **110 ms** after the swing starts while the contact key is still 250–322 ms of clip time; the `hit` state arrives at roughly a third of the swing.
- `dt` is clamped to 0.05 s per frame at `:2359`, and the controller independently clamps to 0.05 s (`actorAnimator.ts:1846–1847`) and clamps the state timer to its duration; at under 20 fps the engine (which advances by real elapsed time, `:1702–1708`) runs ahead of every clip, the opposite drift of 2×.
- The 1200 ms finisher hold (`:1943–1996`) and verdict `fatalitySlowUntilRef` (`:347–350`, `:4078–4085`) intentionally use `FINISHER_SLOWMO = 0.4`; that is the only place `animDt` is deliberately shaped. Speed is a display preference and should shape the same clock, or be disabled during one-shots.
- Direction: pass `speed` into `animDt` (and into the controller/mixer), or better, make the show's substep advance the render clock and the animation clock together so hit, contact and reaction always share a timestamp. Add a 2× test assertion that `attack→hit` in clip time still equals the contact key.

### P0-3 — The verdict contact is anchored to a standing spot, not to the fallen body

- `hitPoint = victimSpot.clone(); hitPoint.y = victim.isBeast ? 1.05 : 1.25;` (`CombatArena3D.tsx:3820–3821`), where `victimSpot` is the victim's root position flattened to `y = 0` (`:3750–3752`). The slash arc, hit burst, clash sparks and blood mist all use this point (`:4140–4158`), and so does the post-contact blood puff at +0.46 s (`:4216`).
- But the victims are not standing. They are in the clamped `defeat` state, whose humanoid pose pitches the root by `-1.20 rad` about the feet over the fall (`skinnedCastAnimation.ts:329–331`), i.e. the torso and head lie roughly 1.2–1.5 m behind the root; the verdict camera plan and `strikeTarget` are likewise built around the standing `victimSpot`. The blade arc therefore sweeps through the air above the sand in front of the condemned, and the blood appears where the chest used to be. This is invisible in a thumbnail and obvious in motion.
- Related transient: the verdict force-restages the pair with `position.copy(...)` and flips the victim's `rotation.y` to `victimYaw` (`:3786–3800`) after the fallen actor may already be lying on the sand; the body can snap orientation at the cut. A short 0.1 s cross-fade or a pre-cut mis-en-scène would hide it.
- Direction: sample the actual contact point from the held defeat pose at the strike beat — a bone world position on the fallen chest or shoulder (the rig already exposes `sampleBoneWorldY`; a full world-vector equivalent is the natural extension) — and blend from the axe/weapon tip rather than a fixed Y. Expose the anchor in the `data-arena-verdict-*` diagnostics so an E2E check can assert it lies inside the fallen victim's screen rect instead of above it.

### P1-1 — Attack vocabulary in the show is narrower than the authored one; every humanoid power strike is a `slam`

- The `attack` event carries `attackStyle` (`src/game/types.ts:2620`, written `arenaShow.ts:1593`) but `resolveAttackVariant` never reads it. Ordinary attacks resolve from the unit's loadout weapon (`CombatArena3D.tsx:752–766`); the show's authored `slash|thrust|cleave|cast|bolt` is discarded after `isMelee`/`isRanged`.
- `if (isAoE) return 'slam'` (`:744`) runs before the weapon branch, and in the live show **every** special is emitted with `isAoE: special` (`arenaShow.ts:1591`). So every caster's power strike (logician's every third swing, `arenaShow.ts:510–520`) and every humanoid special becomes the same leap-slam, while the projectile is still fired with the lofted arc. The 1.35× cooldown and 1.5× damage are felt, but the motion says "barbarian overhead".
- Direction: pass `ev.attackStyle` into the resolver and let it win for show events; reserve `slam` for the charge/slam labels and the explicit AoE abilities. Give casters a distinct "charged cast" variant (hold, flare, release) rather than borrowing the melee slam.

### P1-2 — A hit has one flavour, no direction, and the reaction is cut at 82 % of its clip

- `hit` sets `hit` state with an element colour and nothing else (`CombatArena3D.tsx:3303–3310`); there is no knockback impulse, no facing-aware recoil, no distinction between a 3-damage tap, a 30-damage crit and a flank hit beyond overscaling the burst. `isHeavy` reaches the component's type but is never consumed (grep: 0 uses in the file).
- The hit state defaults to 0.36 s (`actorAnimator.ts:1227–1231`) while the skinned `hit` clip is 0.44 s (`skinnedCastAnimation.ts:17–24`) and every transition fades in over 0.16 s (`:701`). That is 0.16 s of fade inside a 0.36 s reaction, with the 0.44 s clip abandoned at 82 % — a recoil that never settles.
- Blocking only triggers when a shield absorbed the whole hit (`:3304–3308`, `.5 s`), regardless of whether the defender is armed, facing the attacker or mid-swing; partial shield absorption gets the full stagger. `expose`, `overwatch`, `stun_recover` add no pose at all (`:3487–3523`).
- Direction: drive reaction strength and length from damage share / flank / heavy flags, add a small root impulse along the attack direction (reuse the show's `fromX/fromY` direction), and let a partial shield play a shortened brace instead of a full stagger. Match `hit` duration to at least the clip length and shrink the cross-fade for reactions (0.06–0.08 s).

### P1-3 — Between swings there is 0.5 s of motion and up to 1 s of nothing; one variant repeats forever

- Measured hero cadence **1050, 1050, 1050, 1450 ms** with a 0.52 s attack clip — the fighter is in its looping idle (4.0 s clip, 1 s sway in the procedural path) for roughly half the bout. Each fighter again plays the same single variant on every swing; the only rhythm marker is every third/fourth special.
- The authored palette has seven humanoid variants plus `salute`, and six signature finisher styles; none of that variety reaches the ordinary exchange. There is no step-in/step-back, no taunt, no parry, no dodge, no alternate stance between exchanges.
- Direction for "livelier": (a) alternate two variants per weapon (slash↔overhead, thrust↔lunge), (b) add a short 0.25–0.35 s step-in drive with the swing and a recovery lean rather than returning to dead centre, (c) spend two or three `beat`s per bout on a crowd-facing taunt after a big hit (the crowd already has an `approve`/`laugh` reaction vocabulary, `arenaEnvironment.ts:150–172`, and `CombatArena3D.tsx:4120`), and (d) let the winning side's 2.4 s salute (`:2806–2811`) actually play: a thumbs click within 2.4 s currently sets the attacker to `idle` (`:3762`) and hides the other survivors (`:3801–3804`).

### P1-4 — The verdict camera arrives after the contact, so the "strike shot" is a post-contact shot

- `strikePos/strikeTarget` are assigned at the contact beat (`CombatArena3D.tsx:4160–4164`); the render loop eases position/target/fov with `alpha = min(1, dt * 5.5)` outside the Action follow (`:2385–2396`), i.e. ~0.55 s to 95 %. With a fov move 44 → 36 and a 1.7 s slow-motion window (`:4085`), the strike framing lands roughly a third of the way through the slow-mo — the audience sees contact in the wide establish shot and the "hero shot" 0.3–0.5 s later, in a different pose phase.
- The wind-up camera plan itself is sound (clearance-aware, tested); the miss is purely temporal. Choreograph the camera against the same beat clock as the attack: start the push ~0.25 s before contact and make `strike` the frame at contact, or hold the strike cut until after the `last_breath` head rise peaks.

### P1-5 — Half the cast has no verdict clip, and the signature last breath falls back silently for them

- Only five of the nine high-res rigs carry a `verdictUrl`: citizen, vanguard, executioner, heir_female, heir_male (`src/components/world3d/livingCast.ts:43–53`). `skeletalModelForCombatUnit` (`CombatArena3D.tsx:774–824`) routes examinator/genitrix to `psychiatrist`, logician/councillor/markus to `scribe`, and all beasts to `hound`/`lion` — none of which has a companion clip. When `playVerdictClip` returns false the component writes `fallback` + `idle` (`:4050–4051`) and the condemned stays in the clamped procedural defeat; no head rise, no `data-arena-verdict-head-y`.
- That covers the arena's named opponent family (Examinator as trial judge, caster logicians) and the two beasts, i.e. exactly the opponents a player meets most. The cinematic still plays its attack, camera, slow-mo and titles, so the gap reads as "the finisher looked weaker here".
- Direction: either author the two missing humanoid companion clips (scribe, medicus) and a quadruped-appropriate last breath, or make the fallback a deliberate, readable beat (a one-shot shoulder heave or paw-twitch authored procedurally) and state it in the HUD/dev diagnostics rather than leaving an empty frame.

### P1-6 — Mädchen Blood Rites are a ledger entry, never a beat on the sand

`src/game/madchenBloodRites.ts:31–36` defines four cumulative rites (bloodlust 30/45/60 with 1/2/3 slays and humiliations) and `recordMadchenBloodRiteBout` (`:166–196`) is called from `src/game/strategyEngine.ts:3919` when a bout settles; `resolveFirstBloodLaunch` (`madchenBloodRites.ts:70–90`) picks the enrolled heir and `src/App.tsx:3688` carries `onEnterMadchenBloodRite`. None of `CombatArena3D.tsx`, `arenaShow.ts`, `actorAnimator.ts` or `arenaEnvironment.ts` reads any blood-rite state (grep: zero hits). The fourth blood its own definition calls "the last blood before the Elite mark" therefore looks on screen exactly like an ordinary slay of an ordinary opponent — no stance, no title, no chant, no camera or crowd acknowledgement.

Direction: the cheapest honest beat is a short rite overlay — when the settlement flags a completed rite, the verdict card's attacker line names it and the tableau holds the heir for a 2.2 s stance (knelt, blood-marked palm raised; `heir_female` is a skinned rig that already carries verdict clips, so this is one new armature free clip or a procedural `ActorAnimController` variant) while the crowd gives its existing cheer wave once more. A cheap preview that still reads: reuse `shame_writhe`'s arm motion mirrored on the victor for the first build. This is a design decision before it is a clip — flag it for the synthesizer rather than shipping it silently.

### Additional clips worth ordering (names, durations, loops, rigs — realistic with current assets)

Existing assets are procedural rigs for 22 humanoid and 4 beast archetypes plus 9 skinned GLBs; 5 skinned rigs have companion clips (`livingCast.ts:43–53`). New armature-free Blender clips are the expensive lane; procedural variants are a one-day change.

- **`verdict_lastbreath_scribe`** / **`verdict_lastbreath_medicus`** — 1.60 s one-shots, same structure as `verdict_last_breath`, armature-only on the existing skinned casts; build with the same generator as `scripts/blender/arena_lastbreath_clips.py`. Highest-value new clips: they close P1-5 for the caster and trial-judge opponents.
- **`verdict_paw_shiver`** — 1.30 s one-shot, quadruped (hound, lion): a front-paw twitch and head drop, no rise; closes the beast half of P1-5.
- **`attack_charge_cast`** — 0.78 s one-shot, procedural on humanoid casters first (a held gather, palm flare, release) so power strikes stop borrowing `slam`; a skinned-rig clip can follow. Pairs with P1-1.
- **`hit_recoil_light`** — 0.30 s one-shot for chip damage; keep the existing 0.44 s `hit` for heavy blows and stop cutting it at 0.36 s. Procedural.
- **`taunt_crowd`** — 1.10 s one-shot looping never, procedural humanoid (weapon raised, head to the tiers), spent after a large hit so the idle gaps of P1-3 have an authored owner.
- **`fatigue_idle`** — 2.40 s seamless loop, procedural humanoid: lowered weapon, heavier breath, played in the 0.5–1.0 s cooldown gaps once a fighter's fatigue counter crosses a threshold. No fatigue system exists today (grep: 0 hits in the arena files); this is optional flavour that depends on P1-3.
- **`verdict_blood_rite`** — 2.20 s one-shot on `heir_female`: rise, kneel, marked palm. Only after the P1-6 design call.
- **Not recommended:** new crowd/camera assets; the existing `triggerCrowdWave`, `triggerLaurelShower` and the verdict planner already cover those at zero asset cost.

### P2-1 — Crowd answers the big beats only, and both wave kinds last the same 2.6 s

- Crowd waves fire on surge (`CombatArena3D.tsx:1795–1816`), victory (`:2779–2796`) and verdict contact (`:4120`, `:4168`); ordinary hits only nudge `fervorBoost`, which decays at `dt * 0.45` per second (`:2484–2487`), moving the seat-bob amplitude by `0.075 × fervor` (`arenaEnvironment.ts:2429–2430`). A 12-damage hit therefore produces no visible answer from the tiers.
- `CROWD_WAVE_DURATION = 2.6` (`arenaEnvironment.ts:131`) caps both the cheer lap and the choppier laugh sweep, which is built to fold out and back (`:150–172`) inside the same 2.6 s. The laugh wave also cuts the `triggerImperatorReaction` 1.6 s beat short if queued after it.
- Direction: add a short per-hit "lean" (local window of seats, 0.4–0.6 s) distinct from the full ola, dampen it for low damage, and give the laugh a touch longer than the cheer so mockery has its own tempo. The `data-arena-crowd-wave` diagnostic already exposes `kind:progress:liftedSeats:raisedArms:peakLift` (`:2490–2498`), so a test can assert the shorter beat without new hooks.

### P2-2 — Tactical and vetting deaths vanish at 680 ms, before the 1.25 s defeat clip finishes its fall

- Outside a spectacle `actor.defeatedAt && now - actor.defeatedAt > 680` removes the actor (`CombatArena3D.tsx:2445`). The skinned defeat clip is 1.25 s and reaches its full fall at `p = 0.62` (0.775 s) (`skinnedCastAnimation.ts:329–331`).
- Arena cards are unaffected (spectacle keeps the body), so this is a vetting-duel / tactical-only truncation: the opponent pops out mid-fall. If the 680 ms value is a tactical readability choice, say so in a comment and clip the fall to complete inside it; otherwise lift it to ≥ 0.9 s for non-arena missions.

## Wave-2 task

**Title: `W2-ARENA-CONTACT-01 — one contact clock for every arena strike, verdict and speed`**

**Goal:** every arena strike has one contact timestamp, one reaction and one spatial anchor, from the live bout through the verdict, at 1× and 2×, using only the assets on disk.

**Why:** three of the P0 findings are the same defect seen from three angles: the strike, the reaction and the verdict contact are timed/anchored independently. Fixing the clock fixes latency feel, 2× fidelity and verdict believability at once, without adding new assets.

**Files (write scope):** `src/components/CombatArena3D.tsx`, `src/game/arenaShow.ts`, `src/components/scene3d/actorAnimator.ts` (defaults only), `src/components/world3d/skinnedCastAnimation.ts` (contact/anchor helpers only), new pure helper beside `arenaFinisher.ts` if preferred, colocated `src/game/*.test.ts`, and a focused probe under `tests/e2e/`. Do not touch `arenaFinisher` style data, verdict camera numbers, crowd budgets or the property/Dose hunks in the dirty tree.

**Acceptance (all in §Findings terms):**
1. A single `contactMs(variant)` (or equivalent) is derived from the existing attack key tables and used by both the live `attack` event path and the verdict lead; in a 1× 2v2 simulation, every humanoid `hit` starts no earlier than the attacker's contact key − 1 frame (measure the attack→hit gap per variant and print it).
2. `speed` scales the animation clock so 2× preserves the same clip-time contact relation; an assertion or probe shows `attack→hit` at 2× equals the 1× clip-time value.
3. `resolveAttackVariant` reads the event's `attackStyle` first; a humanoid caster power strike with `attackStyle: 'cast'` resolves to a cast variant, not `slam`; only genuine slam/charge labels produce `slam`.
4. Verdict contact VFX are anchored to a sampled point on the fallen victim's torso/head pose, not `victimSpot.y + 1.25`; the anchor is exposed in a `data-arena-verdict-*` attribute and lies inside the victim's screen rect through the strike beat. All P0/P1 numbers above that could regress are covered by unit tests or one focused E2E probe, and that probe is registered in a default gate rather than left standalone.
5. No change to the current `phase`, verdict-gating, awarding or save behaviour; existing animation tests (10 files, 62 tests per QA) stay green.

**Rollback:** one PR; revert the `CombatArena3D.tsx` / `arenaShow.ts` / `actorAnimator.ts` hunks and keep the pure contact helper and its tests, or hide the new mapping behind the helper switch. Nothing here touches saves, awards or persistence, so rollback needs no migration. If P1-5 clips are ordered separately they land as their own asset PR and can be dropped by reverting the manifest entries.

**Runner-up (optional, after this):** `W2-ARENA-VARIETY-01` — two alternating variants per weapon, a per-hit crowd lean, and the `taunt_crowd` beat inside cooldown gaps (P1-1, P1-3, P2-1).

**Estimate:** 1.5–2 days for the clock + variant + anchor changes and unit tests; the focused probe is another half day because it has to survive CDP latency. **Not in this task:** new GLB verdict clips for scribe/medicus/beast (asset work), new crowd beat types, new camera geometry, and any UI change to the thumbs overlay.

## Confidence

- **High** that the timing relationships are as stated: the constants are small, live in the read bytes, and the 2v2 simulation reproduced the expected cadence and count. The `dueAtMs`/contact-key arithmetic is a direct comparison of two constants (`arenaShow.ts:1555` vs `actorAnimator.ts:368–484`).
- **High** that the show ignores `attackStyle` and forces `isAoE` to `slam` for humanoids: the two branches are plain source (`CombatArena3D.tsx:720–767`) and the call site passes `Boolean(ev.isAoE)` only (`:3184–3192`).
- **Medium-high** on the magnitude of the verdict anchor error. The fixed `hitPoint` is certain (`:3820–3821`); the 1.2–1.5 m figure is inferred from the `-1.20 rad` root pitch and typical humanoid rig height, not sampled in a browser. Even the lower bound is far enough that the contact is off the body.
- **Medium** on the visual severity of the 208 ms FX / 220 ms hit timing: the engine and animation clocks are certain to disagree, but how strongly it reads at normal camera distance on a 60 fps display is a judgment I could not photograph here.
- **Medium** on "half the bout is idle": the 0.52 s against 1050–1450 ms cadence is measured; whether the idle sway reads as dead air or as breathing is a taste call the user should see in motion.
- **Low** on whether the missing clips for scribe/medicus/beast are intentionally deferred; the code path is certain, the priority is a recommendation.
- I did not change code, tests, docs other than this file, or git state. Everything labelled measured comes from the headless simulation described in "Evidence inspected"; everything else is a reading of current source.