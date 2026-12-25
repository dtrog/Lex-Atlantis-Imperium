# The Real-Time Arena: Clean Theatre, Side-Sheet Overlays and the Slay Fatality

The real-time show is now entered as a show, not as a wall of interface. The world's **Gladiator Arena Fight → Enter the Real-Time Show** opens a full-bleed 3D Amphitheatrum whose default view contains only the compact fight header, the six-fighter rail and the skinned cast on the sand. Bets, humiliations and schemes live in slim on-demand side sheets. After the fight, the verdict returns as a side sheet over the same full-size arena. Choosing **Slay** now plays a staged, slow-motion kill with a MORS title, a closing two-shot, weapon trail, blood and impact VFX, then restores the verdict without scrolling or black bands.

## 1 · Entering the real-time theatre

`App.tsx` marks the world-triggered gladiator launch (`launchCombatMission(..., theatreOnOpen=true)`) and `CombatArena3D` receives `autoTheatre`. On that entry the component initialises `battleFullscreen` from the mode, sets `data-arena-theatre='true'` and requests native fullscreen as an enhancement. The root uses `position: fixed; inset: 0`, a `100dvh` shell with safe-area padding, locked body scroll and an Escape handler in the capture phase. Escape leaves the theatre without opening the Campaign Suspended modal. Concretely, the CSS full-viewport fallback is what the automated browser proves; native `document.fullscreenElement` can be null in headless Chrome.

At 1440×900 the entered show measures a **1416×756** stage at x=12,y=134 with root scroll **900 = client 900**. The old stacked HUD, fight-plan, wager, live-book, career and envoy cards are not visible; the three legacy toggle selectors stay out of the clean DOM. A third theatre-only stylesheet owns those rules so the older `.arena-focus-mode` rules remain intact. The header still carries camera presets, **Bets**, **Humiliations**, **Schemes**, pause/speed, **Exit Full Screen** and the live pulsing pill.

![Clean real-time show: header and fighter rail only above the skinned cast on the sand](screenshots/arena-theatre-clean-live.png)

## 2 · Overlays instead of a scrollable HUD

**Bets**, **Humiliations** and **Schemes** open a slim right-hand sheet (`data-testid='arena-overlay-panel'`) of up to **460 px** at x≥964, y≥140. The arena underneath keeps its full stage size and the root still has no scroll. Each sheet has a close control; Escape closes the sheet before it leaves the theatre. Tests open every kind, check a live control in each, capture it, close it and verify `data-arena-overlay` returns to `none`.

![The Schemes side sheet over the same full-size arena](screenshots/arena-overlay-schemes-live.png)

## 3 · Post-fight stays full screen

The result is no longer inserted into the stage flow. The opened verdict is an on-demand side sheet (`460×311` in the measured run) and the header exposes **Close Verdict / Return to Arena**. The stage is **1416×756 before and after victory**, root scroll is still 900 = 900, `finisher-letterbox` is `display:none` and the outcome block has no layout box (`0×0`). The open-result button keeps its full-screen context, and the verdict sheet returns on the same canvas after a fatality.

![Post-fight verdict as a right-hand sheet: the 3D arena does not shrink, scroll or letterbox](screenshots/arena-postfight-theatre-live.png)

## 4 · The show is using the skinned high-resolution cast

The show world counters are written by `CombatArena3D` and read from the canvas parent: **eligible 9, applied 9**, models `citizen,executioner,hound,lion`, **151 skinned meshes, 9 animators, 20 bones**, with a non-zero sampled bone motion and a live idle/attack/block/hit/defeat histogram. These are the six fighters plus the crowned Imperator and two Praetorian guards; Mädchen-role units map to the skinned `heir_female` rig and Unterkind-role units to `heir_male` before the general archetype switch.

Two presentation defects had masked that cast. The persistent holographic sand seal and four floating ring runes were drawn at full strength, and world-space nameplates/selection discs stacked over the models. `arenaEnvironment.ts` now exposes `setRitualLevel(level)` and `CombatArena3D` sets it to **0.08 in the clean theatre, 0 during a fatality, and 1 in the full HUD or tactical mode**. The chosen value is emitted as `data-arena-ritual-level`. In the clean theatre the floating sprite plates, selection discs and their small health bars are hidden (`data-arena-inworld-markers='hidden'`) while the rail above still carries every fighter's name and health; they return outside the clean theatre. The clean show screenshot above is the proof: no rune circles, no nameplates across the cast.

## 5 · Choosing Slay: the signature fatality

`spectacle-verdict-slay` remains the only trigger. When the victory verdict is slay, the effect in `CombatArena3D` cancels transient VFX and pending calls, saves the camera and every actor transform/visibility/controller state, opens a low side-on two-shot and arranges the selected attacker 1.6 m from the fallen enemy. The attacker is resolved to one of six signature finishers by the pure `resolveFinisherStyle(...)` in `src/game/arenaFinisher.ts`: the skinned model actually on the sand wins first (beast → Mädchen/heir_female → Carnifex/executioner → vanguard), then the imperial role or a gladiator fallback. Each style owns a move name, a wind-up line, the attack clip to play, its contact fraction, an accent and a VFX palette. The sequence is frame-time driven, not a fixed CSS animation:

1. **Wind-up** (`data-arena-fatality='wind-up'`) — title chrome, fighter rail, verdict and in-world markers hide. The letter-spaced caption now shows the style's line: for Valerius it reads **THE THUMBS TURN DOWN / THE THRONE ANSWERS**. `data-arena-fatality-style` and `data-arena-fatality-move` expose the resolved style and move name. The attacker starts the style's own clip (`overhead`, `thrust`, `cleave`, or `bite`) and the weapon trail lights for non-beast blows.
2. **Strike** (`data-arena-fatality='strike'`) — the killing beat is the clip's contact key, not a shared early flash: `finisherImpactDelay(style) = 0.05 + 1.2 × style.impact`. The slow-motion **1.7 s window**, camera push-in, accent-tinted slash arc, hit burst and clash sparks, blood mist, shake, and the victim's hit → defeat states follow that moment. The screen-filling serif **MORS** word (the death word the finisher banner and the praeco already speak) uses a gold-to-oxblood gradient, drop shadow and slam animation; above it the style name appears, e.g. **IMPERIAL JUDGMENT**, and beneath it the duel caption names both parties, e.g. **VALERIUS CORVUS EXECUTES MURMILLO ARENA CHAMPION**. Beasts use a 40-particle bite with no sword arc.
3. **Restore** (at contact + 1.95 s) — actors, camera, FOV, markers, trails and controller states return; the verdict sheet reopens; the ritual returns to 8%. The full-bleed stage stays **1416×890** during the kill with root scroll 900 = 900 — no shrinking, no scroll, no letterbox bands.

| Resolver path | Move name on the title card | Clip | Contact after click |
| --- | --- | --- | --- |
| Imperial (`hero`, sovereign role) | Imperial Judgment | overhead | 0.722 s |
| Vanguard (vanguard model or role) | Vanguard Ascendant | thrust | 0.626 s |
| Mädchen (`heir_female` model or Mädchen role) | Mädchen's Edict | cleave | 0.710 s |
| Carnifex (`executioner` model or role) | Carnifex Cleave | cleave | 0.710 s |
| Gladiator (fallback) | Crowd Verdict | cleave | 0.710 s |
| Beast (`isBeast`) | Savage Maul | bite | 0.650 s |

The fatality is a cinematic use of the existing skeletal attack/hit/defeat clips plus authored timing, camera and VFX, not a new motion-capture clip. Shake, slow motion and camera push-in are skipped under reduced motion; the state transitions and title still happen. `clearTransient()` in `combatVfx3d.ts` removes only active transient effects — persistent blood pools and the arena environment are handled separately. `data-arena-fatality`, `data-arena-fatality-attacker`, `data-arena-fatality-victim`, `data-arena-fatality-style` and `data-arena-fatality-move` make the phase, two names, signature style and move label observable to measurement.

![Fatality strike: the signature IMPERIAL JUDGMENT caption above the gold MORS word, attacker and victim in a close two-shot, slash, sparks and blood with the stage still full-bleed](screenshots/arena-fatality-strike-live.png)

![After the kill the verdict sheet returns over the full-size arena with no scroll or letterbox](screenshots/arena-fatality-restored-live.png)

## 6 · Evidence and limits

- **Unit gate:** `npm run lint && npm test` — **2,308 tests, 2,308 pass, 0 fail**. The four new `src/game/arenaFinisher.test.ts` tests cover all six styles and labels, visible-model precedence, exact impact delays (0.722 / 0.626 / 0.710 / 0.650 s), and source wiring. The earlier source tests cover the three-way ritual levels, clean marker hiding, fatality state attributes and post-fight overlay CSS. Existing focus-mode and camera-invariant rules were left intact.
- **Real Chrome, 1440×900:** `node tests/e2e/arena-theatre.mjs` (clean stage, each side sheet, Escape, return), `node tests/e2e/arena-postfight.mjs`, and `node tests/e2e/arena-fatality.mjs` all exit 0 (Wave-97 repair round 1 re-ran the fatality probe green). The fatality run records eligible/applied **9/9**, **151** skinned meshes, **9** animators, **20** bones, `ritual='0.08'`, `inworldMarkers='hidden'`. In this run Valerius resolves `style=imperial`, `move=Imperial Judgment`, the wind-up caption includes **The throne answers**, and the strike attribute appears **1328 ms** after the click (overhead contact is 722 ms plus screenshot polling under software WebGL; the gate is ≥600 ms). At strike the title reads **MORS** with **IMPERIAL JUDGMENT** above it, the duel caption, a **562×155** word at x=439, y=46 (right 1001, bottom 200) at opacity **1** — the short death word now takes a 19vh cap (`min(22vw, 19vh, 280px)`) instead of the 13.2vh cap that painted it 397×111 — `ritual='0'`, stage **1416×890**, scroll **900/900**; restore shows verdict, stage **1416×756**, ritual **0.08**, and header+rail visible.
- **Evidence file:** [arena-realtime-theatre-proof.json](art/arena-realtime-theatre-heir-proof.json) contains source hashes, sizes and screenshot checksums. This guide supersedes the real-time arena layout described by the earlier [arena clarity guide](arena-clarity-and-fullscreen.md) and extends [skeletal cast animation](skeletal-cast-animation.md). The new rigs and Domus staging are in [heir identity and rigged heirs](heir-identity-and-rigged-heirs.md).
- **Signature limits:** the live browser run captures the default hero → **Imperial Judgment** path in detail. The vanguard, Mädchen, Carnifex, gladiator and beast routes are checked by the pure resolver/delay tests and source-contract wiring, not by six separate end-to-end captures.
- **Limits:** the browser proof is headless software WebGL. Native browser fullscreen is requested but may be refused outside a user gesture; the fixed CSS theatre is the verified fallback. The kill is a precisely timed procedural cinematic built from existing rig clips and VFX, not authored frame-by-frame hand animation. No standalone video export is claimed.