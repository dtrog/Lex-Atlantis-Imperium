# Wave 98 — Art Refiner Review

## Verdict

**Conditional pass (P2): the Wave-92–97 contact work holds in the fresh captures, but the headline new verdict pose — the "Last Breath" rise — is broken by a rigid cape.**

In [arena-lastbreath-rise-live.png](../../screenshots/arena-lastbreath-rise-live.png) the fallen champion's cape leaves his back as a flat crimson board:

- **297×160 px** bounding box, **4,431 crimson pixels** in the victim crop (117 in the settled frame), longest crimson row **268 px** at y=470.
- **112.9°** of world-space rotation away from the held defeat orientation at t = 0.45 s (FK, below); **104.2°** at t = 0.38 s.
- Cause is arithmetic, not taste: `cape` is a child of `chest` in every verdict GLB; the torso chain pitches forward (`root 0.62 + pelvis 0.24 + spine 0.34 + chest 0.42 = 1.62 rad` at rise=1, `arena_lastbreath_clips.py:208-211`), then `:228` adds **+0.38 rad** in the same direction to `cape` (`0.38*rise + 0.20*whip`).

**What is fixed and must stay fixed**

- the slash no longer whites out the frame: pure white **0.04 %** at strike vs 3.71 % in Wave 91; longest pure-white run **27 px** vs 111;
- the shockwave is a thin ring (`combatVfx3d.ts:577-592`: `TorusGeometry(0.62, 0.022, 10, 48, Math.PI * 0.72)`, base opacity 0.42);
- hit bursts / embers use the soft sprite; all effect materials carry a `map` (`combatVfx3d.ts:728-764`);
- the flinch stays additive at the two call sites (`CombatArena3D.tsx:4540`, `:4577`);
- the MORS poster (`min(22vw, 19vh, 280px)`, `CombatArena3D.tsx:5817`) measures a warm-glyph box **528×140 px** at x 455–982, y 20–159, eyebrow y 7–49, subtitle y 209–228 — clear of every actor in the reviewed frames;
- verdict plumbing is healthy: fade in 0.12 s, hold, fade out 0.18 s; 57 KB GLBs, 19 bones, 49/52 samples, first/last pose equality enforced.

**Still open from Wave 91, unchanged**

- the crowd wave has no material or light response — `triggerCrowdWave` only sets a timer, and both crowd materials keep constant emissive;
- the humiliation props still ship at scales 1.85 / 1.32 / 1.45 / 1.28 / 1.38, with the "diaper" reading as a 96-px ball resting on the sand.

**Answer in one line:** W2-LASTBREATH-CAPE-01 — counter-pitch the cape channel in `scripts/blender/arena_lastbreath_clips.py`, regenerate the five verdict GLBs, and gate both the model (world-space cape tilt) and the capture (crimson pixel count) so the board cannot come back.

| Rank | Defect (current 1440×900 captures) | Measured | Cost |
| :---: | :--- | :--- | :--- |
| 1 | Last Breath cape becomes a horizontal crimson slab | comp. world swing **112.9°** @0.45 s, **104.2°** @0.38 s; **4,431** crimson px vs **117** settled | 2 authored lines + regenerate + 2 gates |
| 2 | Crowd wave still geometry-only | `crowdBodyMat` 0.55 / `crowdHeadMat` 0.45 emissive fixed; cavea-left luma 22.2 wind-up → 17.9 strike | 1 material ramp + 1 gate |
| 3 | Humiliation mock props still oversized / ground-seated | white "diaper" ball 96 px wide at x 541–636, y≈625–737; scales unchanged | same block as Wave-91 AR91-05 |
| 4 | `arena-lastbreath-strike-live.png` is a byte-identical copy | identical SHA-1 `340dfad9…` | 2 lines of e2e |

Severity: P0 crash/data loss · P1 breaks the primary loop · P2 real but recoverable art. No P0/P1 in this seat's scope. Every P2 is scoped so that it does not block the wave.

## Evidence inspected

**Provenance**

- Read window **2026-12-24 06:33–06:40 CET (05:33–05:40 UTC)**; `git rev-parse --short HEAD` = **e14e93d**; worktree dirty as handed over.
- Dirty as handed over: peer edits in `CombatArena3D.tsx`, `skinnedCastAnimation.ts`, `arenaAudio.ts`, `audio.ts`, `musicEngine.ts` + tests; regenerated `docs/screenshots/arena-*.png`; wave-97 reports and immersive-cast assets untracked; `docs/gamedev-team/wave-98/` was empty when read.
- Captures post-date the peer edits (local mtimes, 2026-12-24): `skinnedCastAnimation.ts` 05:52:32, `CombatArena3D.tsx` 05:48:27, `arenaEnvironment.ts` 01:12:28, `arena_lastbreath_clips.py` 01:13:52, verdict GLBs 01:14:06, fatality captures 06:06:27, humiliation captures 06:13:09. So the shots reviewed include the uncommitted root-motion rewrite.
- Report-only seat: nothing was written outside this file, no git command beyond `status`/`log`/`show`/`diff`, no browser or E2E run.

**Source read**

- `src/components/CombatArena3D.tsx`
  - `:4284-4400` cinematic weapon attach and `buildHumiliationProps`;
  - `:4400-4615` attack lead, verdict clip beat, strike, crowd wave triggers;
  - `:5810-5822` MORS sizing.
- `src/game/arenaFinisher.ts` `:198-275` (freeze, strike delay, verdict mapping).
- `src/components/world3d/skinnedCastAnimation.ts` `:33-41`, `:85-100`, `:1032`; `src/components/world3d/livingCast.ts` `:56-111`.
- `src/components/scene3d/arenaEnvironment.ts` `:1024-1052`, `:1824-1865`, `:2350-2496`, `:2700-2746`; `src/components/scene3d/combatVfx3d.ts` `:577-592`, `:728-764`.
- `scripts/blender/arena_lastbreath_clips.py` `:1-115`, `:175-300`, `:400-473`; `src/game/verdictClips.test.ts` `:1-23`, `:169-258`.
- `tests/e2e/arena-fatality.mjs` `:140-260`, `:280-290`; `tests/e2e/arena-humiliation.mjs` `:264-330`.
- `docs/gamedev-team/wave-91/07-art-refiner.md` (format + the AR91-05 prop finding), `docs/gamedev-team/wave-97/08-lead-closeout.md`.

**Images viewed with `read_image`**

- [arena-fatality-windup-live.png](../../screenshots/arena-fatality-windup-live.png), [arena-fatality-strike-live.png](../../screenshots/arena-fatality-strike-live.png), [arena-fatality-strike-settled-live.png](../../screenshots/arena-fatality-strike-settled-live.png)
- [arena-lastbreath-rise-live.png](../../screenshots/arena-lastbreath-rise-live.png), [arena-lastbreath-strike-live.png](../../screenshots/arena-lastbreath-strike-live.png)
- [arena-humiliation-strike-live.png](../../screenshots/arena-humiliation-strike-live.png), [arena-shame-writhe-live.png](../../screenshots/arena-shame-writhe-live.png)
- Seven crops in `/tmp/w98ar/`: attacker settled / strike, victim settled, rise-victim, hum-props, crowd-left wind-up / strike.

**Measurements actually run (read-only)**

- PIL pixel ledger below on the checked-in PNGs at native 1440×900, no resampling.
- GLB JSON parse + quaternion forward-kinematics of the `cape` / `chest` world rotations in `public/models/verdict/arena_lastbreath_citizen.glb`.
- `shasum`, `stat`, `git show`/`git diff --stat` on the peer stream.
- **Not run:** `npm test`, `npm run lint`, `npm run build`, any E2E, Blender, GIMP, browser, generation. Every acceptance figure below is a target read off code and captures.

**Pixel ledger** (1440×900 PNGs).

| Quantity | Wind-up | Rise | Strike | Settled |
| :--- | :---: | :---: | :---: | :---: |
| whole-frame mean luma — fatality | 37.9 | 37.4 | 37.4 | 37.0 |
| pure white (min RGB ≥ 245, every 2nd px) — fatality | 0.03 % | 0.05 % | 0.04 % | 0.02 % |
| longest horizontal run min RGB ≥ 235 (rows 250–699) | 27 px | 30 px | 27 px | 21 px |
| cavea-left box (10,30)–(330,400) mean luma — fatality | 22.2 | 21.7 | 17.9 | 15.9 |
| **cape crimson px** in x 880–1300, y 380–580 | not measured | **4,431** | not measured | **117** |
| crimson bbox / max row run | — | 297×160 (x 947–1244, y 419–579), 268 px at y=470 | — | — |

- Cape crimson rule: `70 < R < 200 ∧ R > 1.9·G ∧ R > 1.6·B` — isolates the wine-red cloth from pale sand and the white slash.
- Humiliation whole-frame mean 41.6 wind-up / 36.9 strike / 38.0 settled; its cavea-left luma 23.5 / 17.2 / 17.7; writhe capture 41.1; `show-clean` 48.6; `arena-humiliation-strike-settled` carries the props.
- The 22.2 → 17.9 cavea drop is **not** by itself a regression (the strike camera pushes in and reframes that box); the proof of AR98-02 is in the code, not the luma.

**Quaternion / FK ledger** (`arena_lastbreath_citizen.glb`: 19 bones, 49 samples `verdict_last_breath`, 52 `verdict_shame_writhe`; `cape` parent = `chest`).

- Local rotation from the frame-0 held pose: `cape` peaks **43.5°** at t=0.40 s (0.760 rad); `chest` 34.9°, `upperArmR` 47.7°, `root` 76.5°. `verdict_shame_writhe`: `cape` **42.5°** @0.43 s.
- Composed world rotation of `cape` vs its held defeat orientation in `verdict_last_breath`:

| t (s) | 0 | 0.20 | 0.30 | 0.38 | 0.45 | 0.50 | 0.60 | 0.80 | 1.20 | 1.60 |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| cape world swing (°) | 0 | 58.4 | 85.0 | **104.2** | **112.9** | 74.7 | 9.3 | 5.8 | 0.8 | 0 |

- The naive sum of ancestor X deltas at rise=1 is `root 0.62 + pelvis 0.24 + spine 0.34 + chest 0.42 = 1.62 rad` (`arena_lastbreath_clips.py:208-211`), plus the cape's own `0.38·rise` (`:228`), i.e. 2.00 rad = 114.6° — within 1.7° of the measured 112.9°. The pose is linear enough that a counter-pitch of −1.62·rise on the cape channel will cancel it almost exactly.
- `verdict_shame_writhe` ancestor sum = 0.50 + 0.20 + 0.32 + 0.40 = 1.42 rad (`:254-258`) and its own cape X is `0.36·rise + 0.16·flinch + 0.10·roll` (`:278`); the same correction applies (no FK was run on this clip).
- All five verdict GLBs expose the same 19 bones and clip names, with 57 channels (19 T/R/S) each.

**Timing ledger**

- `strikeDelay = 0.05 + 1.2·impact = 0.722 s` for imperial (`arenaFinisher.ts:207-208`, `:264-266`).
- The verdict clip starts at `strikeDelay − 0.45 = 0.272 s` (`CombatArena3D.tsx:4439-4478`).
- The e2e screencast saves the first frame whose monitored head Y is ≥ 0.25 m above baseline (`arena-fatality.mjs:158-160`, `:204-225`) — from the FK curve that frame lands at t ≈ 0.30–0.45 s, exactly where the cape is 85–113° off hang.
- Crowd cheer is fired on the strike beat (`CombatArena3D.tsx:4609`); the laugh for humiliation (`:4566`).

**Cross-checks that deliberately produced no finding**

- MORS glyph box 528×140 px is smaller than Wave-97's 571×155 but still reads at `min(22vw, 19vh, 280px)`; the ceiling is the intended clamp, not a shrink.
- `show-clean` (no overlays) mean 48.6 is brighter than the struck scenes; the strike frames being darker is the camera's closer push, not a lighting regression.
- `shame_writhe` reads acceptably at its wide camera because the lens looks along the cape rather than across it; it is still gated by the same new cape-tilt assertion.
- The attacker's weapon glow crossing the robe outline in the strike frame follows the rig's own hand bone; it was not claimed as a defect without a cleaner repro.

## Findings

| ID | Sev | Evidence (`file:line` or measured) | Impact / repro | Recommended fix |
| :--- | :---: | :--- | :--- | :--- |
| AR98-01 | P2 (headline) | `arena_lastbreath_clips.py:228` cape X delta `0.38*rise + 0.20*whip`; ancestors `:208-211` sum 1.62 rad; FK: cape world swing 104.2° @0.38 s, 112.9° @0.45 s; [arena-lastbreath-rise-live.png](../../screenshots/arena-lastbreath-rise-live.png) shows a 297×160 px crimson slab from the shoulders to the right edge of the victim; **4,431** cape-crimson px vs 117 settled | The one frame the e2e saves as "the condemned rises" shows a man on all fours with a rigid red board for a cape and two loose clasps floating on it. It reads as a mesh/skin error, not a death throe, and it is the most-reproduced verdict still | In `last_breath_offsets` author `cape` X as `−(0.62+0.24+0.34+0.42)·rise + 0.12·whip` (≈ −1.62·rise + lag) instead of `+0.38·rise + 0.20·whip`; in `shame_writhe_offsets` use `−1.42·rise + 0.12·flinch + 0.10·roll`; regenerate the five GLBs with the documented Blender command. Add a cape world-tilt ≤ 30° assertion (`verdictClips.test.ts:227-258` is the model) and a crimson-px gate (acceptance below) |
| AR98-02 | P2 | `arenaEnvironment.ts:1030-1042`: `crowdBodyMat.emissiveIntensity 0.55`, `crowdHeadMat 0.45` are constants; `triggerCrowdWave` `:2741-2746` sets only `waveKind`/`waveTimer`; per-seat `setColorAt` runs once at `:1838-1843` and never inside `update()` `:2354-2496`; cavea-left luma 22.2 wind-up → 17.9 strike, 23.5 → 17.2 → 17.7 humiliation | The e2e proves `liftedSeats > 0` and `raisedArms > 0` (`arena-fatality.mjs:252-256`), but the tiers still do not visibly answer the thumb: no seat, cloth or torch changes brightness or colour in the strike frame, so the wave is a few dark bumps among dark bumps | While `waveActive`, compute `waveFlash = sin(π · min(1, waveProgress·1.15))`; set `crowdBodyMat.emissiveIntensity = 0.55 + 0.75·waveFlash`, `crowdHeadMat.emissiveIntensity = 0.45 + 0.55·waveFlash`, and lerp the emissive colour toward torch gold (`0x0d1418 → 0x3a2a14`, head `0x120e0c → 0x3a2a1c`) with the same factor; restore to the constants when the wave ends. No new light (six-light budget). Gate: expose the current factor as `data-arena-crowd-flash` and assert peak ≥ 1.15 and ≤ 0 after `CROWD_WAVE_DURATION` |
| AR98-03 | P2 | `CombatArena3D.tsx:4362-4384`: rubber_chicken 1.85, pacifier_scepter 1.32, pram 1.45, cap 1.28 (beast 1.5), diaper 1.38; chicken/scepter parent `rig.parts.rightArm` at `(0, −0.36·s, 0.06·s)`, diaper parent `rig.parts.torso` at `(0,0,0)`; measured in [arena-humiliation-strike-live.png](../../screenshots/arena-humiliation-strike-live.png): pale ball 96 px wide at y=680 (x 541–636), y≈625–737, sitting on the sand left of victim 1's hip | Same defect as Wave-91 AR91-05, untouched: the mock props are bigger than the victim's torso and none is visibly held; the yellow chicken is a sliver between the two bodies, the "diaper" reads as a dropped football | Scale 0.60 / 0.95 / 1.0 / 0.85 / 0.85; parent chicken/scepter to the high-res `handR` bone; ease prop scale from 0 to full over 0.18 s at the strike beat. Gate: diaper ≤ 55 px wide, no prop taller than 55 % of the standing attacker |
| AR98-04 | P2 (cosmetic) | `tests/e2e/arena-fatality.mjs:283-284` writes the same `strikePng` to both `arena-fatality-strike-live.png` and `arena-lastbreath-strike-live.png`; `shasum` = `340dfad9c086dd020e9e22ed64b7580ccbce3438` for both | Two differently named checked-in stills are one frame; the post-rise fall-back (0.45–1.60 s) has no deliverable picture, and a reader may cite one as evidence for the other | Keep one still only, or capture the second at `strike` + 220 ms (after the slam) so the two names mean two moments; do not rename the files the report already publishes unless the closeout renames them too |
| AR98-05 | P2 (test gap) | `arena-fatality.mjs:227-240` only requires `cropDiff(wind, rise, victimRect, 24) ≥ 0.02`; `verdictClips.test.ts:227-258` asserts only head Y rise ≥ 0.25 m, peak time and held-end Y; `livingCast.ts:85-107` copies tracks verbatim and checks only first/last; `arena_lastbreath_clips.py:446-449` asserts only *lower* bounds of chest/head/upperArmR local peaks and nothing about `cape` | The green gate explicitly rewards a change of ≥ 2 % of the victim crop — a 4,431-px slab satisfies it many times over. Nothing in the suite looks at the cape, so the clip can be re-keyed into any rigid shape and stay green | Add the two gates in W2-LASTBREATH-CAPE-01 acceptance (a world-space cape tilt bound in `verdictClips.test.ts`, a crimson ceiling on the rise PNG in the e2e). Do not weaken the existing assertions |

**Finding detail and falsifiers**

- **AR98-01.** Reproduce: open the rise still and crop x 880–1300, y 380–580 — the crimson cloth fills the upper part of the box as one unbroken quadrangle; the settled frame has 117 crimson px there (the cape tucked behind the body). Falsifier: if a regenerated rise still keeps ≥ 1,500 crimson px in that box, or the FK world swing stays > 30°, the fix did not take. The board cannot be caused by camera perspective alone because the world-space quaternion is measured in the rig's own frame, not on pixels.
- **AR98-02.** Reproduce: read the two emissive constants and `triggerCrowdWave`; search for any `emissiveIntensity`, `setColorAt`, `PointLight`, or colour lerp inside the crowd `update()` — there is none; `waveFlash` does not exist today. Falsifier: if the proposed `data-arena-crowd-flash` never rises above 0.2 during a fatality E2E, the ramp is not wired to the same beat as the wave.
- **AR98-03.** Reproduce: view the humiliation strike crop — the ball is on the sand at the victim's left, not on his hips. Falsifier: if the diaper reports ≤ 55 px wide at 1440×900 yet still reads as a ball on the sand, the defect is parenting/placement, not scale, and the task must move to `W2-MOCK-PROPS-01`.
- **AR98-04.** Reproduce: `shasum docs/screenshots/arena-fatality-strike-live.png docs/screenshots/arena-lastbreath-strike-live.png` → one digest. Falsifier: digests differ.
- **AR98-05.** Reproduce: grep the current test files for `cape` — no assertion names it. Falsifier: a deliberately re-keyed cape back to `+0.38·rise` must fail the new unit case.

**Strengths — keep.** The Wave-92–97 repairs hold in the fresh captures: slash/ring/particles (white 0.04 %, run 27 px), the flinch call sites `CombatArena3D.tsx:4540`, `:4577` remain additive; the title block now clears the actors in all reviewed frames (attacker head top ≈ y 390, subtitle baseline 228); `shame_writhe` still reads as a writhe in [arena-shame-writhe-live.png](../../screenshots/arena-shame-writhe-live.png) because the wide camera looks along the cape rather than across it; the verdict clip plumbing itself (fade in 0.12 s, hold, fade out 0.18 s, first/last sample equality) and the GLB size/duration discipline (57 KB, 19 bones, 49/52 samples) are healthy.

**Guardrails — what the fix must not do.**

- Keep the first/last sample of every bone equal to the held defeat end pose (`livingCast.ts:104`, `verdictClips.test.ts:188-189`).
- Keep `verdict_last_breath` 1.60 s / 49 samples and `verdict_shame_writhe` 1.70 s / 52 samples (`arena_lastbreath_clips.py:112-115`).
- Keep the head rise ≥ 0.25 m in 0.15–0.80 s and the held head within 0.02 m of baseline (`verdictClips.test.ts:248-252`) — a counter-rotated cape must not be bought by shrinking the torso rise.
- Do not touch `livingCast.ts` or `skinnedCastAnimation.ts` unless the generator route cannot reach ≤ 30°.
- Do not rename the screenshots or change the `data-arena-verdict-*` / `data-arena-crowd-wave` attribute contract.

**Rejected alternatives.**

- A runtime-only patch in `prepareVerdictClips` (stripping or overriding the cape track after load) would hide the artefact but leave five mis-authored assets and the generator's verify blind — reject unless Blender is unavailable in the implementation wave.
- A new cape simulation or spring-bone constraint is out of scale for a 1.6 s clip and would add per-frame cost to every verdict.
- Deleting the Last Breath clip would give back the Wave-93 win and invalidate the Wave-97 closeout numbers.

## Wave-2 task

### W2-LASTBREATH-CAPE-01 — let the cape hang: counter-pitch the verdict-clip cape channel, regenerate five GLBs, gate model and capture

- **Goal:** make the condemned man's cape hang with gravity through the "Last Breath" rise and the mockery writhe instead of pitching up as a board. Only the `cape` rotation channel is re-authored (both clips, all five rigs); every other bone, duration, sample count and end-pose contract is untouched. Player-visible result: the rise still lifts the head ≥ 0.25 m, but the body that pushes up now has cloth falling from its shoulders rather than a crimson plank, and the writhe's roll no longer throws the cape sideways.
- **Files:**
  - `scripts/blender/arena_lastbreath_clips.py` — `last_breath_offsets` `:228`: `cape` X delta → `−(0.62+0.24+0.34+0.42)·rise + 0.12·whip` (≈ −1.62·rise + 0.12·whip); Y/Z keep the small `0.08·rise + 0.10·whip` / `0.10·rise + 0.06·whip` sway but capped ≤ 0.10 rad. `shame_writhe_offsets` `:278`: `cape` X → `−1.42·rise + 0.12·flinch + 0.10·roll`, Y/Z unchanged. In `verify_export` (`:441-460`) add a composed world cape-angle bound (compute `worldQ(cape) · inverse(worldQ_hold(cape))` per sample; peak ≤ 0.55 rad ≈ 31.5°) and print it in the report; keep the ≥ 0.25 rad lower bounds on chest/head/upperArmR.
  - `public/models/verdict/arena_lastbreath_citizen.glb`, `…_vanguard.glb`, `…_carnifex.glb`, `…_heir_female.glb`, `…_heir_male.glb` — regenerated with the command in the script docstring (`/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -noaudio -P scripts/blender/arena_lastbreath_clips.py`); `docs/blender/arena_lastbreath_manifest.json` regenerated with them; expect the five `LASTBREATH_OK` lines, 19 quaternion tracks each, 49/52 samples, ≤ 120 KB per file.
  - `src/game/verdictClips.test.ts` — new case after the live-mixer case (`:227-258`): build the citizen animator as there, sample `rig.getObjectByName('cape')!.getWorldQuaternion(q)` every 0.05 s through `last_breath` (and `shame_writhe`), compare with the baseline quaternion captured before `playVerdictClip`; assert max tilt **≤ 30°**; put the current peak in the failure message so the gate shows the before/after.
  - `tests/e2e/arena-fatality.mjs` — after `risePng` is chosen (`:224`), decode it and count pixels in the victim box x 880–1300, y 380–580 with `70 < R < 200 ∧ R > 1.9·G ∧ R > 1.6·B`; assert ≤ 900 (measured 4,431 today; the settled still gives 117). Keep the existing `cropDiff ≥ 0.02`, head-rise and stage assertions untouched.
  - Regenerated `docs/screenshots/arena-lastbreath-rise-live.png` (same file name); optionally the clip paragraph of `docs/arena-realtime-theatre-and-fatality.md` (coordinate with the peer who already has that doc modified).
- **Acceptance (implementation wave; not run here).**
  1. `npm run lint` exits 0; `./node_modules/.bin/tsx --test src/game/verdictClips.test.ts` exits 0 with the new cape-tilt case printing the pre-fix peak (expected ≥ 100°, from the FK ledger) and a post-fix peak ≤ 30°; the existing head-rise ≥ 0.25 m, `peakAt ∈ [0.15, 0.80] s`, held-end within 0.02 m, duration and first/last assertions still pass unchanged.
  2. Re-running the generator prints `LASTBREATH_OK` for all five GLBs, reports the same 19 tracks, 49/52 samples, 1.60/1.70 s, ≤ 120 KB per file, and the new cape world tilt ≤ 0.55 rad for both clips on every rig; the manifest's `peakRadians` still shows chest ≥ 0.25, head ≥ 0.25, upperArmR ≥ 0.25.
  3. `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/arena-fatality.mjs` exits 0 with the new crimson ceiling: in the regenerated rise still the count is **≤ 900 px** (baseline 4,431) in the fixed box; the settled still stays ≤ 200 px; the max crimson row run in the rise still ≤ 150 px (baseline 268 px at y=470).
  4. Visual check by `read_image` on the regenerated rise still: cape hangs from the shoulders down toward the sand; no detached gold ring floats beside the body; the head-lift and the hand-plant pose are unchanged; the victim is still fully inside the frame.
  5. All five `verdict_last_breath` / `verdict_shame_writhe` GLB files are rebuilt from the same script in the same run (manifest hashes change for all five).
  6. No change to `CombatArena3D.tsx`, `livingCast.ts`, `skinnedCastAnimation.ts`, camera, title, audio, light count, props, or to any existing e2e assertion.
- **Run order for the implementer:** edit the generator → run it once and capture its printed cape tilt → add the unit case (watch it fail on the pre-fix build if the old GLB is still in place) → regenerate → add the e2e ceiling → run lint, the unit file, the fatality e2e → view the new still.
- **Out of scope:** crowd emissive ramp (AR98-02), mock-prop scale/parenting (AR98-03), the duplicate `arena-lastbreath-strike-live.png` capture (AR98-04), the peer root-motion stream in `skinnedCastAnimation.ts`, any new texture/asset, any Blender model change beyond the two authored `cape` rows, exposure or tone-mapping, title typography.
- **Runner-up:** `W2-CROWD-FLASH-01` — make the cavea answer: in `arenaEnvironment.ts` ramp `crowdBodyMat` / `crowdHeadMat` emissive + colour toward torch gold from `waveFlash = sin(π·min(1, waveProgress·1.15))` while `waveActive`, expose `data-arena-crowd-flash`, gate peak ≥ 1.15 in `arena-fatality.mjs` / `arena-humiliation.mjs` and a fixed-camera cavea crop luma ≥ 1.25× pre-wave; two files, no new light. `W2-MOCK-PROPS-01` (AR98-03) remains the third priority.

## Confidence

- **High** on the pixel numbers: PIL on the checked-in PNGs at native 1440×900, thresholds stated per row; the crimson rule was read back against row scans (96 px ball; 268 px cape run) and the settled-frame control (117 px).
- **High** that the cape board is caused by the authored cape channel: the composed world swing (112.9°) matches the authored linear sum (2.00 rad = 114.6°) within 1.7°, and `cape`'s GLB parent is `chest`.
- **High** that nothing in the current gates would catch it: `cropDiff ≥ 0.02` (e2e), head-only assertions (unit), first/last-only checks (loader), lower-bound-only peaks (generator).
- **Medium** on the exact replacement numbers: −1.62·rise / −1.42·rise + 0.12·lag is derived from the same linear model and not rendered; quaternion non-commutativity and the Y/Z sway may leave a residual, so the 30° gate (≈ 2× the 0.12 rad lag) is the real contract, not the formula.
- **Medium** that a hanging cape from the chest bone clears the ground visually during the rise (the victim is on all fours; cloth may intersect the sand) — an accepted risk for a rigid one-bone cape, not measured.
- **Unverified:**
  - no `npm test`, `npm run lint`, `npm run build`, E2E, Blender or GIMP was run; every acceptance number is a target read off existing code and captures;
  - FK was computed only on `arena_lastbreath_citizen.glb` for `verdict_last_breath`; the other four GLBs were checked only for identical structure (19 bones, 49/52 samples, same clip names) and the script authors all five from shared tables;
  - `verdict_shame_writhe` was not FK-checked (local cape peak 42.5° and ancestor sum 1.42 rad are the basis of −1.42·rise); no writhe capture at the cape-peak instant exists to measure;
  - the exact capture time of `arena-lastbreath-rise-live.png` within the clip is not logged in the image; the t ≈ 0.30–0.45 s placement is inferred from the head-Y ≥ 0.25 m rule and the FK curve;
  - the wind-up frame's cape crimson count was not measured (the `not measured` cells);
  - uncommitted peer work in `skinnedCastAnimation.ts` (879-line root-motion/locomotion rewrite) was read only as a diff; the captures post-date it, but I did not run a single frame of it;
  - crowd/attacker identity in the shots is taken from the title text and the e2e's attribute readers, not from a live DOM dump;
  - no other seat's Wave-98 report was available to cross-check when this report was written (the wave-98 folder was still empty).

Only file written is this report. No app/tests/git changes.
