# Wave 94 — 05 animation arts: the verdict frame, read as a poster

**Seat:** animation-art (art director) · **Task:** task-39 · **Tree:** HEAD `a53b784` + uncommitted Wave-94 edits, read 03:06–03:40 CET from current bytes · **Writes:** this file only.

## Verdict

**CONDITIONAL PASS — the choreography is real and the world is on-palette; the one frame the player remembers, the 1.95 s verdict hold, is still composed like a debug overlay instead of a poster.**

The brief — more lively, more visible, more choreographed, higher fidelity — has landed in the *motion*. The verdict is a real three-act beat: a wide wind-up shot for 0.63–0.72 s (`finisherImpactDelay` = 0.05 + 1.2 × impact, `src/game/arenaFinisher.ts:84–86`, impacts :32–58), a push-in strike whose title holds for 1.95 s (`resolveDelay = strikeDelay + 1.95`, `src/components/CombatArena3D.tsx:3704`; `lex-fatality-slam 1.95s`, :5203), and — the best acting in the arena — the condemned pushing up off the sand 0.45 s before contact and falling back into the held defeat pose (`last_breath` / `shame_writhe`, :4034–4035). `arena-lastbreath-rise-live.png` is the frame to judge the wave by.

What does **not** pass is the still. Three composition failures are measurable in the live stills, each structural rather than polish:

1. **The type is laid out against the viewport, not the picture.** `top-[7vh]` plus fixed `clamp()` sizes (:5240, :5249) put the word at x=254–1204 (66.0% of 1440) directly over the attacker's raised arm, blade and orange wind-up wedge, with `VALERIUS CORVUS EXECUTES…` crossing his torso. The lettering ends at y=334 (37.1%) fatality and y=371 (41.2%) humiliation against wave-91's ≤306 px (34%) ceiling.
2. **The strike shot crops the condemned.** In `arena-fatality-strike-live.png` the victim's right shoulder, spear shaft and trailing cape run off the right edge (x=1440, y≈440–830; confirmed at 2×). The camera fit never sees it (`worstActorFrameFraction` samples only ±0.45 m lateral torso corners, `src/game/arenaVerdictCamera.ts:243`); the E2E rect is clamped to the viewport *before* it measures (`CombatArena3D.tsx:165–168`).
3. **The killing stroke does not touch the body.** `hitPoint = victimSpot.clone(); hitPoint.y = 1.25` (:3820–3822) anchors every verdict VFX 1.25 m above the already-fallen victim's ground spot; the cream ribbon is a flat 40 px band, ~690 px long, that crosses the chest instead of landing on it. (06's `W2-ARENA-CONTACT-01` owns the *when*; this report owns the *where*.)

A softer fourth note: the HUMILIATION word's magenta gradient and pink halo measure max saturation 0.46 — under the letter of wave-91's >0.5 rule, but ~50° off the sanctioned holo violet; it reads as a different franchise's palette.

**Grade.** Motion/choreography: A−. World palette, staging, the rise: B+. Strike-frame composition: D. **Verdict: conditional pass**, held by one Wave-2 task, **W2-VERDICT-SAFE-FRAME-01** (picture only; the clock is 06's task and is not double-billed here).

## Evidence inspected

- **Art direction / canon**: `docs/civic-art-direction.md:23–31` (five ink rules: no screen wash or vignette; gold `#d4a44a`, crimson `#641c24`/`#65101b`, holo cyan `#3ee8d2`, holo violet `#c792e8`), :33–43 palette table; `docs/arena-breeding-gambling.md:76` (finisher contact cues), :269–272 thumbs, :309–315 humiliation lore, :348–363 gear and props.
- **Runtime, current bytes**: `src/components/CombatArena3D.tsx` 137–171 (`verdictFigureScreenRect`), 3703–3704 (delay / resolve), 3820–3822 (`hitPoint`), 3829 (`planVerdictCamera`), 4034–4035 (Last Breath at −0.45 s), 4073–4082 (strike beat, `reaction: 'laugh' | 'cheer'`), 5186–5220 (keyframes), 5221–5229 (radial scrim), 5231–5238 (wind-up branch), 5240–5275 (strike stack; word styles 5249–5255; sublines 5262–5270); `src/game/arenaFinisher.ts` 27–28, 32–58, 84–86; `src/game/arenaVerdictCamera.ts` 84–102, 225–249, 251–297; `src/game/skinnedCastAnimation.ts` 32–33, 44–47, 65–71; `src/game/arenaHumiliation.ts:32–34`.
- **QA harness**: `tests/e2e/arena-fatality.mjs` 73, 137, 204–206 (`victimRect`), 279, 285 (`cropDiff(..., 24)`), 286 (ratio ≥ 0.02 only); `tests/e2e/skeletal-battle.mjs` (attack / hit clip presence only).
- **Reports already on disk**: `docs/gamedev-team/wave-94/06-arena-animation.md` (task-40; source for `arenaShow.ts:1555`, 2× speed and the 1.25 m anchor), `07-animation-qa.md`, `00-synthesis.md`, `09-test-consolidation.md`; wave-92 `03-verdict-cinema.md` (W2-TYPE-PLAQUE-01 targets), `04b-lastbreath-runtime.md` (crop ratios 0.4827 / 0.3789).
- **Stills** (all 1440×900, `docs/screenshots/`, mtimes 02:24:56–02:29:53) measured with PIL. "Lettering bottom" = bottom row of the last text band in the top 460 rows (≥12 sampled px at L>150, gaps ≤6 rows merged; scattered torch/spark bands, e.g. y356–361 on the fatality strike, excluded after checking their column spread is not a line). "Bright" = pixels L>150 in the top 420 rows (420 × 1440 = 604,800).

| still | lettering bottom px / % of 900 | bright px in top 420 rows | what it reads |
|---|---:|---:|---|
| arena-show-clean-live.png | — | 8,615 (1.42%) | clean bout, no verdict type |
| arena-fatality-windup-live.png | 339 / 37.7% | 5,363 (0.89%) | wide two-shot, "THE THRONE ANSWERS" |
| arena-lastbreath-rise-live.png | 333 / 37.0% | 9,210 (1.52%) | victim rises into the title band |
| arena-fatality-strike-live.png | 334 / 37.1% | 39,969 (6.61%) | FATALITY + 2 lines |
| arena-fatality-strike-settled-live.png | 322 / 35.8% | 37,244 (6.16%) | same, held |
| arena-humiliation-windup-live.png | 355 / 39.4% | 2,210 (0.37%) | wind-up line only |
| arena-shame-writhe-live.png | 355 / 39.4% | 9,900 (1.64%) | writhe under the wind-up text |
| arena-humiliation-strike-live.png | 371 / 41.2% | 48,631 (8.04%) | 5-line stack |
| arena-humiliation-strike-settled-live.png | 371 / 41.2% | 47,258 (7.81%) | same, held |

- **Unit tests run by me** (`./node_modules/.bin/tsx --test` on `skinnedCastAnimation`, `verdictClips`, `scene3dAnimation`, `arenaFinisher`, `arenaSkeletalAction`, `arenaVerdictCamera`): **44 pass, 0 fail, 740.65 ms**.
- **Crops inspected**: 2× crop (1180–1440 × 400–900) of the fatality strike → victim cut at the edge; crop (180–700 × 40–460) → letters across the attacker's arm and wedge; humiliation top crop → stack geometry; wind-up top crop.

## Findings

### P0 — the verdict type sits on the fighter and the blow

- Word band on `arena-fatality-strike-live.png`: **x=254–1204 (66.0% of the frame)**, bright core y=124–223, kicker `IMPERIAL JUDGMENT` y=82–100, duel line ending at y=334. The attacker stands at x≈235–600 with the raised arm and two orange wind-up wedges at x≈235–420 — the F and A are printed over them; a 2× crop of 180–700 × 40–460 shows the letters cutting the arc and the glow. The most salient object in the frame is covering the action it names.
- The type has no geometric relationship to the figures: `top-[7vh]` at :5240 and `fontSize: clamp(58px,13vw,190px)` at :5249. The camera *is* planned from the pair (`planVerdictCamera` :3829 → `arenaVerdictCamera.ts:251–297`); the overlay is not. This is wave-91's W2-TYPE-PLAQUE-01 acceptance, still open at :5240–5275.
- Height: 334 px (37.1%) / 322 px (35.8%) fatality, 371 px (41.2%) humiliation, 333–339 px on the rise and wind-up, vs the 306 px (34%) ceiling. At 1440×900 that is 16–65 px of type sitting on the horizon and the crowd band.
- Load: top-band bright pixels 39,969 (fatality) and 48,631 (humiliation) against 8,615 on the clean frame — 4.6× and 5.6× the typographic load. Humiliation's five-line stack (kicker / word / `CAP AND BELLS · RUBBER CHICKEN · PRAM OF THE FALLEN` / `VALERIUS CORVUS HUMBLES…` / the crowd line) turns the top third into a poster pasted over the render; the crowd's laugh the line describes is behind it.
- The wind-up is the opposite failure: `THE THRONE ANSWERS` in the 42 px clamp (:5233–5238) is 5,363 bright px (0.89%, 7.5× quieter than the strike) and gets lost against the gate arch — the first beat whispers where the third shouts.

### P0 — the strike camera cuts the condemned at the frame edge

- `arena-fatality-strike-live.png`: the victim's silhouette spans **x≈895→1440** (right shoulder, spear shaft, crimson cape all touch and cross the right edge), y≈440–830; a 2× crop of x=1180–1440 × y=400–900 confirms the cut. The wind-up still is fine (victim fully inside, empty sand at right); the 3.9 m / 36° strike shot (`arenaVerdictCamera.ts:100`) is what loses him.
- In the humiliation strike the same shot also clips the pram's green hood at the right edge (x≈1270–1440) — the prop the title names as evidence.
- The planner cannot see it: `worstActorFrameFraction` (:225–249) tests only two lateral torso points at ±0.45 m around the torso centre; no vertical extent, no outstretched spear, no cape. A camera passes with a clipped shoulder.
- The test cannot see it either: `verdictFigureScreenRect` reads nine joints (no weapon, no cape; :151) and then clamps to the viewport at :165–168 (`Math.max(0, …)`, `Math.min(view.left + view.width, …)`), so a clipped figure returns a smaller in-frame rect and `cropDiff` (`arena-fatality.mjs:285`) measures motion inside it (assertion: ratio ≥ 0.02, :286). The "crop" in the test is a pixel-difference ratio, not a framing check.

### P0 — the stroke misses the body it is supposed to open

- `const hitPoint = victimSpot.clone(); hitPoint.y = victim.isBeast ? 1.05 : 1.25;` (`CombatArena3D.tsx:3820–3822`). The victim's root sits on the spot he was felled at; in `defeat` (root pitch −1.20 rad) the body lies away from it, so the slash / burst / sparks / blood leave from **1.25 m above the ground** — mid-air above the fallen body, not at the chest. 06 independently measured the same anchor.
- What that looks like: a cream band **40 px wide** at y=560–640, **36 px** at y=700, **~690 px long** (from (1146,30) to (940,720), 77% of frame height), uniform RGB (239,203,125) along its length — no taper, no ink edge. It crosses in front of the victim's chest and spear and dies on the sand: a light bar, not a sword cut. The blade that made it is the one hidden by the word (first P0), so the eye cannot connect stroke, blade and wound.

### P2 — colour register of the HUMILIATION word

- Pink pixels in `arena-humiliation-strike-live.png`: **14,309 px = 1.10% of the frame**, bbox x=187–1246, y=82–329; hue 305–350° (peak 330°, 4,836 px), saturation median 0.39 / p90 0.44 / max 0.46 → **0% over 0.5**. It passes wave-91's >0.5-sat threshold only because the gradient is a pale cream-to-pink wash; the magenta `drop-shadow(0 0 32px rgba(255,130,210,0.8))` (:5255) and pink flare (:5241) still put a hue the arena uses nowhere else. Sanctioned holo violet `#c792e8` sits at ~277°; this sits at 330°.
- The fatality word (cream `#FFF4CF` → `#8E2022`) is on-palette by contrast; the only issue is its 32 px glow blending into the torch-lit sand where the word overlaps the attacker.

### What is already strong — do not lose these in Wave 2

- **The Last Breath.** `arena-lastbreath-rise-live.png`: victim up on one knee, one arm reaching, crimson cape flared behind him; the rise lands 0.45 s before contact (:4034–4035) and the fall back to the held defeat pose reads without any text. `arena-shame-writhe-live.png` is the same idea in the mockery register. This is the "choreographed" the brief asked for.
- **Staging before the push-in.** `arena-fatality-windup-live.png` is a proper wide two-shot: attacker left, victim right, gate arch centred, both torches in frame, long green-violet cast shadows on the sand, crowd band above the wall. The attacker's shadow running left-down gives the eye a line of action to the victim.
- **Palette of the world.** Warm sand, brass highlights, cyan armour rims on the fallen Murmillo's pauldrons, eclipse torches, blood pools already reading `#65101b`. The clean-bout crowd is a texture of heads, not competing characters — the scale is right.
- **Props read.** In `arena-humiliation-windup-live.png` the rubber chicken in the attacker's hand at left, the green-gold bell ring on the sand, the pram at right all read at thumbnail size — the humiliation register is clear before the word lands.
- **Timing and hold length.** `strikeDelay` 0.63–0.72 s (arenaFinisher.ts:84–86), 1.95 s hold (:3704 / :5203): the duration is right; only the content of the hold is off.

### What the eye reads first (salience order, from the stills)

1. The word — its bright core spans 66.0% of the frame width, the top band carries 4.6–5.6× the typographic load of a clean bout, and `#FFF4CF` on the dark gate is the highest-contrast object in the shot.
2. The cream slash ribbon — 690 px of unbroken brightness, the only thing crossing the vanquished.
3. The attacker's orange wind-up wedge — where it is visible at all, under the F and A.
4. The victim's silhouette — last, and cut at the right edge.

If the eye is to land on the body second, the two changes that do it are the same ones the acceptance list measures: the stack back under 34% and the stroke starting at the chest.

### Watch list (measured, not blocking)

- `arena-shame-writhe-live.png` shows the wind-up line ending at y=355 (39.4%) while the victim writhes below it: the wind-up has the strike's height problem and none of its presence.
- 06's two-clock problem (`arenaShow.ts:1555`; contact at 0.250–0.322 s of a 0.52 s clip) means the eye sees the victim's hit reaction before the blade arrives in an ordinary bout. Owned by `W2-ARENA-CONTACT-01`; flagged here only because the same eye sees it.
- The 2× speed control does not scale the animation clock (06). The stills are at 1×.

## Wave-2 task

**W2-VERDICT-SAFE-FRAME-01 — the verdict poster: type off the arm, the condemned whole in frame, the stroke on the body.**

**Why this is one task.** All three P0 defects are one thing — how the strike frame is composed from the two figures' real screen bounds — and all three are verified the same way, from the pixels of a recaptured still. It is deliberately not the clock: `W2-ARENA-CONTACT-01` (06) owns when the cue fires.

- **Goal.** For any verdict style and crop at 1440×900: (a) no verdict text intersects a box around attacker or victim; (b) both full silhouettes — cape, spear, pram included — sit inside the frame with ≥3% side margin; (c) the stroke is anchored at the victim's `chest` bone and drawn as a tapered cut.
- **Write scope.** `src/components/CombatArena3D.tsx` (place the verdict stack from the two figure rects instead of `top-[7vh]`, :5240; derive `hitPoint` from the chest bone, :3820–3822; taper the slash mesh), `src/game/arenaVerdictCamera.ts` (add vertical extent and cape/weapon/pram samples to `worstActorFrameFraction`, :225–249; the strike shot may back off or widen to pass), `tests/e2e/arena-fatality.mjs` (the framing assertions below), optionally a new `src/game/verdictFrame.ts` helper + test for the stack/figure rects.
- **Acceptance (each must be an assertion or a printed measurement).**
  1. Lettering bottom ≤ 306 px (34% of 900) on all six verdict stills at 1440×900 — fatality and humiliation × strike and strike-settled, plus the rise and the writhe. Today, in that order: 334 / 322 / 371 / 371 / 333 / 355.
  2. A pixel-mask silhouette of the victim (shoulder, cape, spear; for humiliation also the pram) has ≥30 px clearance from all four viewport edges in strike and settled. Today: 0 px on the right edge, x=1440, y≈440–830.
  3. Glyph bbox of the word and of the duel line intersects neither fighter's silhouette bbox. Today the word band x=254–1204 is drawn across the attacker at x≈235–600.
  4. Screenshot diff proves the anchor moved: the slash origin projects within 0.15 m of the `chest` bone; stroke tapers (root width ≥3× tip) and lives ≤0.5 s. Today: 40 px uniform, anchored 1.25 m above the spot.
  5. Gains stay: `finisherImpactDelay` unchanged (0.63–0.72 s), 1.95 s hold, `arena-fatality.mjs` green, the 44 animation unit tests green. Add the three new assertions to the gate and show a fail on the old stills first (334 > 306, clip at 1440, overlap).
- **Out of scope.** Contact clock / clip speed (06), clip content (Last Breath, shame writhe), audio cue stack, clean-bout HUD, crowd simulation, the pink gradient decision (P2 — if wanted, fold a flat vermilion `#c3372c` → `#FF9BD1` word gradient into the same pass, no new task).
- **Rollback.** Revert the touched hunks only — no save, protocol or data change; the task touches no persisted state.
- **Sizing.** One sitting: ~3 files + 1 E2E block + 1 optional pure helper/test. Runner-up only if the framing task is declined: `W2-VERDICT-INK-TYPE-01` — replace the gradient-and-glow display word with a flat inked single-colour serif at ≤150 px, stack capped at 34%.

## Confidence

- **High** on every pixel number: measured with PIL on the nine current 1440×900 stills; thresholds, crop boxes and row profiles are stated above.
- **High** on the code anchors: each re-grepped against the working tree at 03:06–03:40 after the last dirty edit (numbers are from current bytes, not narration).
- **High** that the six animation unit test files pass: 44/44, 740.65 ms, `tsx --test`.
- **High** on the crop and overlap observations: both re-viewed in 2× crops before being written down.
- **Unverified.**
  - *Still vintage.* The stills' mtimes (02:24:56–02:29:53) precede the `a53b784` commit (02:55:32). The strike frames reconcile with the current 7vh stack; the wind-up text at y≈277–339 does **not** reconcile with the current `top-[8vh]` + 42 px word (:5231–5238 → bottom ≈150 px), so the wind-up/rise geometry may be from an earlier layout. Re-capture before editing that branch; the strike findings are unaffected.
  - *Motion in real time.* I read stills and code, not a played clip: no frame-by-frame judgement of the rise, the flinch or the crowd's cheer/laugh amplitude; no audio.
  - *The 1.25 m claim* is read from the code and corroborated by 06; I did not compute the lying `chest` bone world Y myself.
  - *E2E not re-run by me*: the crop-check critique comes from reading `arena-fatality.mjs`; I did not launch Chrome.
  - *Pink saturation* uses my own mask (r>170, b>g+12, r>g+15), not the gate's exact formula; its 0% >0.5 result is consistent with wave-91's note.
  - *Font identity*: the word uses the `font-display` token (:5247); I did not verify which face that resolves to in the build.
