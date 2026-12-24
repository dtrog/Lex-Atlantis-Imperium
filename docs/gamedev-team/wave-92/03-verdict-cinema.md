# Wave 92 — 03 verdict-cinema (W2-VERDICT-CONTACT-01: verdict contact cinema)

**Owner handle:** verdict-cinema · **Shared task:** task-22 · **Baseline HEAD:** 3817920 · **Date:** 2026-12-24

## Verdict

**PASS** for W2-VERDICT-CONTACT-01. The verdict FX now read as contact cinema rather than a
white title card: (a) the slash arc is `TorusGeometry(0.62, 0.022, 10, 48, Math.PI * 0.72)` with a
per-vertex sine taper and a warm translucent `baseOpacity = 0.42` fade; (b) the shockwave ring is a
thin `RingGeometry(0.46, 0.52, 40)` (0.12 → 0.06 width, mean radius ratio ≈ 0.885); (c) hit bursts,
victory bursts and the arena embers share the soft radial sprite map; (d) every fallen actor gets an
additive contact twitch at the strike beat (humanoid and beast controllers, plus the skinned
animator's additive bone pitch) that never restarts the held `defeat` state, reported through
`data-arena-verdict-flinch`. **W2-TYPE-PLAQUE-01 was not attempted** (runner-up, and its two-row
stack conflicts with the existing humiliation E2E assertions — see `## Wave-2 task`). No staging,
camera, lighting, prop or timing constant changed. No audio, Blender asset or animation-clip file
was touched; the later last-breath loader work (`verdictUrl`, `playVerdictClip`,
`releaseVerdictClip`) is not present in these edits — see the last-bullet note in `## Findings`.

Files changed (no commit):

- `src/components/scene3d/combatVfx3d.ts` — slash geometry/taper/fade, ring thinness, hit-burst + shockwave soft sprite.
- `src/components/scene3d/arenaEnvironment.ts` — soft sprite on embers and victory burst (shared `flashTexture`).
- `src/components/scene3d/actorAnimator.ts` — additive `triggerFlinch` / `flinchPeak` pulse on the held defeat pose (humanoid + beast).
- `src/components/world3d/skinnedCastAnimation.ts` — additive bone-pulse pass after the mixer (spine/chest/head/upper arms) + read-through `flinchPeak`.
- `src/components/CombatArena3D.tsx` — `triggerFlinch` at the strike beat in both verdict branches, `data-arena-verdict-flinch` readout written/cleared (verdict FX callbacks only).
- `src/game/scene3dAnimation.test.ts` — 3 new behavioural tests (+283 lines).
- `src/game/arenaFinisher.test.ts` — 1 new source-contract test for the verdict wiring.
- `docs/screenshots/arena-{fatality,humiliation}-{windup,strike,strike-settled,restored}-live.png` and `arena-show-clean-live.png` — re-captured by the two requested real-Chrome E2E runs (script output; not hand-edited).
- `docs/gamedev-team/wave-92/03-verdict-cinema.md` — this report.

## Evidence inspected

- Spec: `docs/gamedev-team/wave-91/07-art-refiner.md` (W2-VERDICT-CONTACT-01: slash params, ring ratio, soft sprites, flinch readout, ≤0.6 % pure-white strike / ≤0.05 % settled, ≤40 px white run, flinch attribute formula `Math.round(flinch*180/π*0.16*10)/10`, ≥4.0 within 120 ms, 0 at strike-camera diagnostic, removed at restore) and `docs/gamedev-team/wave-91/06-art-director.md:101` (W2-TYPE-PLAQUE-01 runner-up).
- Code read before editing: `src/components/scene3d/combatVfx3d.ts` (slash/ring geometry construction, `spawnSlashArc`, `spawnHitBurst`, `spawnShockwave`, `update`), `src/components/scene3d/arenaEnvironment.ts` (`drawFlashTexture`, embers, crowd flashes, sand motes, victory burst), `src/components/scene3d/actorAnimator.ts` (`ActorAnimSnapshot`, `ActorAnimController.update`, humanoid `defeat` pose, beast `defeat` pose), `src/components/world3d/skinnedCastAnimation.ts` (`SkeletalController`, `SkinnedCastAnimator.update`, mixer/action setup), `src/components/CombatArena3D.tsx:3700–3720` (`reportFallenPose`), `:3955–4040` (humiliation/fatality strike branches), `:4055–4115` (restore), `:2308–2372` (render loop: `animDt = dt * FINISHER_SLOWMO` when slow), `:306` (`FINISHER_SLOWMO = 0.4`), `:2321–2325` (slow-mo windows).
- Tests read before editing: `src/game/scene3dAnimation.test.ts` (existing VFX and skinned-animator tests), `src/game/arenaFinisher.test.ts` (existing call-order regexes), `tests/e2e/arena-fatality.mjs`, `tests/e2e/arena-humiliation.mjs`.
- Baseline screenshot metrics computed from `git show HEAD:docs/screenshots/<frame>.png` with the same script as the post-run frames.
- Lead message on task-23 coordination: lastbreath clip GLBs landed by another owner; loader half still unassigned and will be dispatched after this task to avoid colliding on `skinnedCastAnimation.ts` / `CombatArena3D.tsx`.

## Findings

1. **Slash arc (`src/components/scene3d/combatVfx3d.ts`).** `TorusGeometry(0.62, 0.022, 10, 48, Math.PI * 0.72)` at `:577` (was a wide flat arc), with a per-vertex taper over the shared geometry — each vertex's colour scaled by `Math.pow(Math.sin(Math.PI * u), 0.65)` so both tips thin out and the leading edge stays warm — and the material switched to `vertexColors: true`. `spawnSlashArc` now reads `baseOpacity = 0.42` (`:734`) and the `update` path fades with `baseOpacity * Math.pow(1 - p, 1.6)` while scaling up modestly (`0.85 + 0.22 * p`) and ending in a 0.32 opacity tail. The arc is now a translucent warm streak, not a solid white blade.
2. **Shockwave ring.** `RingGeometry(0.46, 0.52, 40)` (`:589`) replaces the thicker ring: radial width 0.12 → 0.06, ratio `0.46 / 0.52 = 0.885`. Its opacity peaks at 0.6 (`:925`) and eases out with `0.6 * Math.pow(1 - p, 1.8)`.
3. **Soft sprite sprites.** `src/components/scene3d/combatVfx3d.ts` hit burst now uses `size: 0.10, map: this.softPuffTexture` (`:885–886`) — the same soft puff map the other FX already used. In `src/components/scene3d/arenaEnvironment.ts` the shared `const flashTexture = texture(32, 32, drawFlashTexture)` was hoisted above the ember material (`:1953`) and wired into the embers (`size: 0.07, map: flashTexture`, `:1956–1957`), the already-mapped crowd flashes (`:2008`), the sand motes (`:2056–2057`) and the victory burst material (`map: flashTexture`, `:2287`, size 0.14). No new textures or draw calls: one 32×32 canvas sprite.
4. **Additive flinch, no state restart.** `ActorAnimController` gains `flinchPeak` (snapshot field `:80`, getter `:1446`), `triggerFlinch()` (sets the 0..1 pulse to 1, `:1451`), decay `Math.max(0, flinch - clampedDt / 0.32)` and `reset()` to 0. While the actor is held in `defeat`, the pulse is added on top of the held pose and scaled by `motionAmp` (reduced motion keeps it small): humanoid `torsoRx -= 0.16 * pulse` (`:1760`), `headRx -= 0.22 * pulse`, arms ±0.30/0.24; beast twitch uses `Math.sin(t * 36 + 0.8) * pulse` on four legs (±0.10–0.12) and tail +0.14 (`:1832–1833`). The `defeat` state itself is never re-entered or restarted. In `SkinnedCastAnimation.ts` the same pulse drives an additive post-mixer pass: `flinchBones` snapshots each affected bone's rest quaternion, restores it before `mixer.update`, then after the mixer applies `setFromAxisAngle(axis, amount * flinch)` for spine −0.16 X, chest −0.14 X, head −0.22 X, upperArmL −0.30 Z, upperArmR +0.24 Z (`:588–599`, `:646–662`; humanoids only). **three.js lesson:** `PropertyMixer.apply` skips `binding.setValue` when its aggregate buffers match, so an externally mutated bone quaternion is not rewritten by the mixer (notably a clamped `LoopOnce` pose) — the base cache must be refreshed after each mixer update. The animation tests caught this as a leftover arm rotation after a pulse and now lock the "returns to zero" behaviour (`< 1e-3 rad` tolerance; the settled residual measured 0.000354 rad, one frame of pose settling).
5. **Verdict wiring (`src/components/CombatArena3D.tsx`).** `reportFallenPose` now also writes `data-arena-verdict-flinch`, the max pulse across `cineVictims` converted to torso degrees — `String(Math.round(((peak * 180) / Math.PI) * 0.16 * 10) / 10)` (`:3714`, 9.2 at trigger). Humiliation calls `target.actor.ctrl.triggerFlinch()` per victim inside its existing defeat loop (`:3976`); the fatality branch calls `for (const fallen of cineVictims) fallen.ctrl.triggerFlinch()` and immediately `reportFallenPose()` (`:4018`). The final restore removes the attribute (`:4108`). Nothing else in the branch changed (strike camera, `finisher` timings, lights, props, state attributes untouched). Timing: the actor loop updates every actor during the cinematic (`:2371`), `animDt` is `dt * 0.4` while the 1.7 s slow-mo window is active (`:2325`), so the 0.32 animator-second pulse returns to 0 at ≈0.8 s wall clock, just before `reportFallenPose()` runs again at the strike diagnostic (`beat(strikeDelay + 0.85)`).
6. **Call-order and VFX tests.**
   - `src/game/scene3dAnimation.test.ts`: (i) VFX contract against a minimal `document` stub — new torus/ring arguments and ratio, slash/ring opacity, taper minimum, hit-burst material has the soft sprite map, updates fade out and the FX expire; (ii) `triggerFlinch` on humanoid, beast and reduced-motion controllers — pulse decays to 0, state stays `defeat`, reduced motion keeps the smaller amplitude; (iii) a synthetic 19-bone skinned animator playing a `defeat`-like one-shot clip: pulse adds the torso/arm rotation, clears back to base after the pulse, and never changes state.
   - `src/game/arenaFinisher.test.ts`: source test asserting `data-arena-verdict-flinch` is set and removed, humiliation targets each get `triggerFlinch()`, the fatality branch pulses all `cineVictims`, both paths `reportFallenPose()` right after triggering, the humiliation block still forces `setState('defeat')` and never sends a fallen rival to `setState('hit')`. The pre-existing call-order regex tests in this file remain untouched and green.
7. **Checks actually run.**
   - Focused: `./node_modules/.bin/tsx --test src/game/scene3dAnimation.test.ts src/game/arenaFinisher.test.ts` → **tests 21, pass 21, fail 0** (re-run on the final tree).
   - `skinnedCastAnimation.test.ts` → **6 pass, 0 fail**. Broader batch (`arenaAtmosphere`, `arenaCrowdReaction`, `arenaImperator`, `arenaPlayability`, `arenaSkeletalAction`, `arenaVerdictCamera`, `arenaVerdictFallen`, `arenaFinisher`, `scene3dAnimation`, `skinnedCastAnimation`, `arenaDocParity`) → **tests 110, pass 110, fail 0**.
   - Full `npm test` → **tests 2731, pass 2731, fail 0**, exit 0 (~24 s, final tree).
   - `npm run build` → **success** (`✓ built`, 2.01 s; `dist/assets/index-CATnxCy2.js` 3,794.71 kB / 1,078.80 kB gzip; only the pre-existing chunk-size warning).
   - `npm run lint` → **exit 1**, and **zero errors in any file touched by this task**. The only errors are peer-owned, concurrent doc-parity split work: `src/game/docParityWorld.test.ts(2271,33)` and `(2933,43)`: `error TS2304: Cannot find name 'PureCheck'`. (An earlier lint run showed `src/game/actaDiurna.test.ts(590,5): error TS2322` from another peer; that was fixed by its owner before the final tree was checked.) Filtered `tsc --noEmit` over my seven files → clean.
8. **Real-Chrome E2E (run one at a time, no flake, no timeout).**
   - `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/arena-fatality.mjs` → **exit 0, `ok:true`**. Skinned show: eligible 9, applied 9, meshes 151, animators 9, bones 20. Wind-up camera `radius 5.65, clearanceDeg 16.9, fov 44`; strike camera `radius 4.22, clearanceDeg 13.62, fov 36.1`; `strikeAt 777`; style `imperial`, move `Imperial Judgment`, attacker Valerius Corvus, victim Murmillo Arena Champion. `FALLEN POSE SETTLED {windup:"defeat", strike:"defeat", settled:"defeat"}`. Restored: phase `victory`, overlay `verdict`, slay visible, stage 1416×756, ritual 0.08, no root scroll. Crowd `cheer:5:426:457:0.058`.
   - `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/arena-humiliation.mjs` → **exit 0, `ok:true`**. Wind-up camera `7.16 / 17.91° / 44`; strike `5.64 / 14.73° / 36.1`. Fallen `defeat,defeat,defeat` at wind-up, strike and settled. Title `HUMILIATION`, wordBox x174 y82 w1092 h205 (bottom 287 px = 31.9 % of 900), props `pram_of_the_fallen,cap_and_bells,diaper_of_shame`, grade 56 → 68, crowd `laugh:5:308:344:0.060`, receipt keeps "No blood is spilled. Spectacle rises.", restored ritual 0.08.
   - Screenshot metrics (PIL, 1440×900; pure white = every channel ≥245 sampled every 2nd px in x and y; run = longest horizontal stretch of RGB ≥235 in rows 250–700):

     | Frame | pure white old → new | longest run old → new |
     | :--- | :--- | :--- |
     | `arena-fatality-strike-live.png` | 3.7096 % → **0.0645 %** | 177 → **35 px** |
     | `arena-fatality-strike-settled-live.png` | 0.0 % → **0.0 %** | 0 → **0 px** |
     | `arena-humiliation-strike-live.png` | 0.0065 % → **0.0000 %** | 18 → **30 px** |
     | `arena-humiliation-strike-settled-live.png` | 0.0 % → **0.0000 %** | 10 → **26 px** |

     Targets for the fatality frame: ≤0.6 % pure white and ≤40 px run at strike, ≤0.05 % settled — all met. The old fatality frame reproduced the quoted 3.71 % baseline exactly.
9. **Not verified / notes for the lead.**
   - The two existing E2E scripts do not sample `data-arena-verdict-flinch` (they read only `data-arena-verdict-fallen`, which still reads `defeat` throughout). The flinch attribute is therefore proven by unit tests and the source-contract test (trigger → report → 0 at diagnostic → removed), **not** by a live-browser sample; adding that sample to the E2E is proposed as a Wave-2 follow-up.
   - W2-TYPE-PLAQUE-01 was deliberately skipped: the `arena-humiliation.mjs` assertions (`:112–121`) require the strike overlay to expose the duel line (`arena-humiliation-duel`, `/ humbles /i`), the crowd line (`arena-humiliation-crowd`, "roars with laughter") and a ≥500×80 px word box — moving duel/crowd into the receipt would break a test file outside this task's write scope, and a partial plaque (vignette/fill only) would not meet the acceptance in `06-art-director.md:101`.
   - No clip-loading hook exists in my diff; the additive flinch pass in `skinnedCastAnimation.ts` and the verdict callbacks in `CombatArena3D.tsx` are the regions the last-breath loader work will need to rebase onto.

## Wave-2 task

**W2-TYPE-PLAQUE-01 — humiliation plaque restyle + position (owner: an implementer with `CombatArena3D.tsx` overlay region and `tests/e2e/arena-humiliation.mjs` in scope).** Remove the full-frame radial vignette (`06-art-director.md:101`, overlay around `:5055`), replace the pink-violet gradient and magenta drop-shadow with a flat bone/gold fill, reduce the strike stack to two rows (word + prop label) and move the duel/crowd sentences into the verdict receipt, place the block from the victims' projected heads. Acceptance from the W9x report: title block bottom ≤34 % of viewport at 1440×900, no title box intersects attacker/victim head boxes, title sample has no hue 280–330° above 0.5 saturation, recapture the four `arena-{fatality,humiliation}-*-live.png` frames, and update `arena-humiliation.mjs` so the duel/crowd assertions read the receipt instead of the strike overlay (the reason this task skipped it). Do not restart camera/prop/staging code.

**W2-VERDICT-FLINCH-E2E — sample the contact pulse live.** Add `data-arena-verdict-flinch` reads to `tests/e2e/arena-fatality.mjs` and `arena-humiliation.mjs`: expect `0` after 200 ms of wind-up, ≥4.0 within 120 ms after the strike word appears, `0` when the strike camera diagnostic settles, and the attribute absent after restore. No production change expected if the timing analysis in `## Findings` holds.

## Confidence

**High** that W2-VERDICT-CONTACT-01 is implemented as specified: the slash/ring/sprites/flinch diffs are small and read line by line; 21 focused and 110 broader tests pass, full `npm test` is 2731/2731 green, the build succeeds, and both real-Chrome E2Es ended `ok:true` with fallen states unchanged and the fatality strike frame measured at 0.0645 % pure white (baseline 3.71 %). **Medium** on the live-browser visibility of the additive twitch: the attribute's trigger/report/decay/clear path is unit- and source-tested and the timing math fits the slow-mo window, but no E2E script samples `data-arena-verdict-flinch` yet. **Not attempted:** W2-TYPE-PLAQUE-01 (above). **Lint:** red only on the peer-owned `src/game/docParityWorld.test.ts` `PureCheck` errors in this concurrent workspace; my files typecheck clean.
