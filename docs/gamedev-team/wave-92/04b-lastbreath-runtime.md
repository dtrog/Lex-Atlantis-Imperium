# Wave 92 — 04b lastbreath-runtime (W2-LAST-BREATH-01: verdict reaction clips — loader, runtime, proof, docs)

**Owner handle:** lastbreath-clips · **Shared tasks:** task-23 (asset half, closed earlier) → **task-29** (this loader/runtime/proof/docs half) · **Baseline HEAD:** 3817920 (not moved; no commit) · **Date:** 2026-12-24

## Verdict

**PASS — the loader/runtime/docs half of W2-LAST-BREATH-01.** The five armature-only verdict GLBs are now loaded alongside their rigs, validated against the rig bones and the procedural `defeat` end pose, played as a verdict-reaction overlay in the arena's fatality / humiliation cinematics, exposed as diagnostics, and proven in real Chrome. Everything else keeps the existing six-clip vocabulary and the procedural `defeat` fallback.

Changes (no commit):

- `src/components/world3d/skinnedCastAnimation.ts` — `VerdictClipName` (`last_breath` | `shame_writhe`), `VERDICT_CLIP_NAMES`, `VERDICT_CLIP_SOURCES` (`verdict_last_breath` / `verdict_shame_writhe`), `VERDICT_CLIP_DURATIONS` (1.6 / 1.7 s), `VerdictClipState`; `SkinnedCastClips.verdictClips`; `SkinnedCastAnimator.playVerdictClip` / `releaseVerdictClip` / `verdictState` / `verdictClipName` / `hasVerdictClips` / `sampleBoneWorldY`; `update(dt, reducedMotion, verdictDt = dt)` steps the overlay in show time (the clip is not slowed by the finisher slow-motion or reduced motion).
- `src/components/world3d/livingCast.ts` — `HighResCastModelMeta.verdictUrl` on the five humanoid `HIGH_RES_CAST_MODELS` entries (`civic_citizen`, `madchen_vanguard`, `executioner_carnifex_imperii`, `heir_female`, `heir_male`); `prepareVerdictClips` strips translation/scale tracks, keeps the 19 `.quaternion` tracks (all 19 rig bones), checks clip duration and that the first/last pose is within 0.02 rad of the rig's `defeat` end pose; `preload` loads both files and logs `[living-cast] verdict clips failed; procedural defeat remains` on failure (arena reports `data-arena-verdict-clip="fallback"`); `updateAnimations(dt, reducedMotion, verdictDt = dt)` returns `verdictClip` / `verdictClipState` / `verdictClipCount`; `playVerdictClip`, `releaseVerdictClip`, `verdictClipsReady`, `sampleBoneWorldY`.
- `src/components/CombatArena3D.tsx` — play beat at `Math.max(0, strikeDelay − 0.45)` before the strike (picks the first actor with a working clip; `data-arena-verdict-clip="fallback"` otherwise), release + attribute clear on the resolve beat; per-frame `data-arena-verdict-clip-state`, `data-arena-verdict-head-y`, `data-arena-verdict-victim-rect`; wind-up `data-arena-verdict-head-baseline`; module-scope `verdictFigureScreenRect(camera, root, view)` projects the victim's body bones (head, neck, chest, spine, pelvis, hands, feet) to a padded screen box.
- `src/game/verdictClips.test.ts` (new, 6 tests) — file/manifest facts, GLTFLoader parse of every clip (names, durations, ≥16 quaternion tracks on real bones), start/end = defeat end pose + ≥0.25 rad excursion in 0.15–0.80 s, `prepareVerdictClips` accepts the shipped assets and rejects wrong duration/pose, live-mixer head rise ≥0.25 m around 0.45 s and return, source-contract test for the arena wiring/fallback.
- `tests/e2e/arena-fatality.mjs`, `tests/e2e/arena-humiliation.mjs` — the rise assertions: an in-page rAF monitor (attributes + measured Y), a CDP screencast frame picked by capture timestamp for the rise proof, a fire-and-forget `Page.captureScreenshot` requested at wind-up as the baseline frame (awaited only after the show restored), `cropDiff` (new PNG decoder/diff helper in `png-diff.mjs`) on the victim screen box, third proof PNGs.
- `docs/skeletal-cast-animation.md` — new `## 5 · Verdict reaction clips` section (paths, clips, five humanoid ids, fallback log line, rebuild script, measurements).
- `docs/screenshots/arena-lastbreath-rise-live.png`, `arena-lastbreath-strike-live.png`, `arena-shame-writhe-live.png` (new); `arena-{fatality,humiliation}-*` refreshed by the two real-Chrome runs.
- `docs/gamedev-team/wave-92/04b-lastbreath-runtime.md` — this report.

Gates (run after the final edits, on the final tree):

- `npm run lint` → **exit 0**.
- `npm test` → **2,574 tests, 2,574 pass, 0 fail** (0 skipped; `EXIT:0`).
- `npm run asset:check` → **exit 0**, `13 manifests · 77 artifacts · 0 mismatches`, `generator pins 9/9 verified · 12 missing provenance (warn) · 4 advisories (non-fatal)`.
- Real Chrome E2E with the final scripts: `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/arena-fatality.mjs` → **EXIT 0** (run 13); `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/arena-humiliation.mjs` → **EXIT 0** (run 9). Logs: `/tmp/arena-fatality-run13.log`, `/tmp/arena-humiliation-run9.log`. After removing the leftover unused E2E helpers the two scripts were run again: fatality → **EXIT 0** (`/tmp/arena-fatality-final.log`; WIND SHOT 444 ms, rise ts 536, crop ratio 0.4827, low head Y 0.491); humiliation → the first rerun printed `{"ok":true,…}` after every assertion but its node process stayed alive during teardown and was terminated (EXIT 143, `/tmp/arena-humiliation-final.log`), and an immediate rerun → **EXIT 0** (`/tmp/arena-humiliation-final2.log`; WIND SHOT 418 ms, rise ts 536, crop ratio 0.3789, low head Y 0.516).
- `node tests/e2e/run-e2e.mjs --filter="arena-fatality|arena-humiliation|skeletal-arena"` selects **0 tests** here: the runner registry (`registerTier1..4`, `registerOverhaulPlaythrough`, `registerLivingArena`) does not register these standalone scripts, so the acceptance evidence is the two direct script runs above.

## Evidence inspected

- Spec `docs/gamedev-team/wave-91/06-art-director.md:79–155` (W2-LAST-BREATH-01 goal, files, acceptance, clips table, budgets); asset-half report `docs/gamedev-team/wave-92/04-lastbreath-clips.md` (GLB facts, sha256, FK numbers).
- Source read before editing (then re-read after each edit): `src/components/world3d/skinnedCastAnimation.ts` (681 lines), `src/components/world3d/livingCast.ts` (471 lines), `src/components/CombatArena3D.tsx` (verdict-cinema effect, render loop, cleanup, JSX attributes), `src/game/arenaFinisher.ts` (`FATALITY_ATTACK_DURATION = 1.2`, `FATALITY_ATTACK_START = 0.05`, `finisherImpactDelay`), `src/game/skinnedCastAnimation.test.ts` (existing six tests kept green), `tests/e2e/arena-fatality.mjs`, `tests/e2e/arena-humiliation.mjs`, `tests/e2e/png-diff.mjs`, `tests/e2e/cdp-client.mjs`, `docs/skeletal-cast-animation.md`.
- On-disk assets re-checked: `public/models/verdict/arena_lastbreath_{citizen,vanguard,carnifex,heir_female,heir_male}.glb` (56,808–57,048 B each, 284,488 B total), `docs/blender/arena_lastbreath_manifest.json`, `scripts/blender/arena_lastbreath_clips.py`.
- GLB structure (raw JSON chunk + three.js parse): 20 nodes (19 bones + armature node), 0 meshes/materials/textures/skins; 2 animations `verdict_last_breath` 1.60 s and `verdict_shame_writhe` 1.70 s; 57 channels each (19 bones × translation/rotation/scale), 19 quaternion tracks named `<bone>.quaternion`. Loading `executioner_carnifex_imperii_rigged.glb` in Node needs its images/textures stripped (GLTFLoader hits `ReferenceError: self is not defined`); the test helper does that for that one rig only.
- Screenshot review (read_image): `arena-fatality-windup-live.png` (victim collapsed, title fading in), `arena-lastbreath-rise-live.png` (condemned up on one knee, head/torso raised), `arena-lastbreath-strike-live.png` (FATALITY title, victim flat in the sand), `arena-humiliation-windup-live.png` (mocked bodies collapsed, pram fallen), `arena-shame-writhe-live.png` (both mocked knights lifted, capes flying).
- Wave-92 sibling report `03-verdict-cinema.md` (timing constants and accepted contact-cinema numbers) and `06-verb-smoke.md` (known host-contention CDP timeout note).
- Task board: task-23 (asset half, completed earlier) → task-29 (in_progress, owner lastbreath-clips, revision 5 when claimed).

## Findings

### Measured in real Chrome (headless 1440×900, `E2E_CHROME_NO_SANDBOX=1`)

| Run | clip | baseline head Y → rise head Y (m) | head at contact+0.35 s / monitor low Y | victim rect (x,y,w,h) | crop diff (>24/255) | rise frame ts (ms after click) |
| :--- | :--- | :--- | :--- | :--- | :--- | ---: |
| `arena-fatality.mjs` run 13 | `last_breath`, state `playing` at rise | 0.84 → 1.099 (+0.259) | 0.661 → monitor low 0.491 (−0.349) | 853,382,274,353 | 47,287 / 96,722 px = **0.4889** | 536 |
| `arena-humiliation.mjs` run 9 | `shame_writhe`, state `playing` at rise | 0.84 → 1.114 (+0.274) | monitor low 0.516 (−0.324) | 571,381,230,308 | 36,915 / 70,840 px = **0.5211** | 727 |

- Monitor: rise wall (ms after click) 424 (fatality) / 448 (humiliation); samples 38 / 38; observed peak 0.416 / 0.395 m (fatality/humiliation). Rise frame is the first screencast frame whose `metadata.timestamp` falls in `[rise.wall, contact.wall]`; baseline frame is the deferred `Page.captureScreenshot` requested at the wind-up snapshot (fatality `WIND SHOT 431 ms, 1,196,282 B`; humiliation `WIND SHOT 560 ms, 1,240,054 B`).
- Restore assertions passed in both suites: `data-arena-verdict-clip`, `-clip-state`, `-head-y`, `-victim-rect` are `null` after restore; verdict overlay returns; `arena-humiliation` grade 55 → 68 this run, receipt includes "No blood is spilled" and "Spectacle rises".
- Remaining fatality assertions all passed in run 13: strike at ≥600 ms, FATALITY word visible + opacity, crowd cheer wave, wind-up camera 5.49 m / 16.9° / 44°, strike camera 4.07 m / 13.62° / 36.1°, fallen poses `defeat,defeat,defeat`, restored. Humiliation run 9: HUMILIATION word + props, laugh wave, wind-up camera 7.28 m / 17.91° / 44°, strike 5.76 m / 14.73° / 36.1°, fallen `defeat` held through strike and settle.

### Frame-capture lesson for the E2E suite (cost several failed runs)

`Page.screencastFrame` delivery is asynchronous and sparse (~10 fps) and **late**: `metadata.timestamp` is the capture time in epoch seconds, while Node receipt (`at` = `Date.now()`) lags 100–400 ms. Selecting frames by receipt time pairs a "rise" label with a verdict-overlay image (observed, crop still "passed" on the wrong pair). The suite now matches by `timestamp`. There is often **no** screencast frame inside the ~300 ms pre-contact window, so the baseline cannot come from the screencast. `Page.captureScreenshot` at wind-up returns the correct wind-up surface, but its round-trip can outlast the whole show on this box (run 8: 1,653 ms; run 5 stalled the rAF clock) and awaiting it in-line misses the strike state (`Humiliation strike never started (after 6500ms)`). The final pattern requests it at wind-up without awaiting, drives the rise from the in-page rAF monitor, and awaits the baseline PNG only after the restored screenshot (run 9 and run 13: 431–560 ms, content verified visually). Under host contention `Runtime.evaluate` can still time out after the 45 s wrapper (one run died at the strike-camera settle wait); a rerun passes.

### Loader / validation details

- `prepareVerdictClips(animations, rigRoot, clips)` normalises by clip source name, filters `.quaternion` tracks only (drops `translation`/`scale` constant channels), strips `.quaternion` to bone names and verifies every target bone exists on the clone, ≥16 tracks, and that every track that exists in the procedural `defeat` clip is present here (the "defeated bone" check); last pose within 0.02 rad of `defeat` end. Throws a descriptive `Error` that `preload` catches.
- `preload` loads the rigged GLB and the verdict companion together (remaining counter settles the model); when the verdict file fails the rigged model still resolves and `clips.verdictClips` stays absent. Failure log: `[living-cast] verdict clips failed; procedural defeat remains`.
- `updateAnimations(dt, reducedMotion, verdictDt = dt)` returns the usual counters plus `verdictClip` (name or null), `verdictClipState` (`idle`|`playing`|`held`), `verdictClipCount`. `SkinnedCastAnimator.update` computes the verdict action's effective time scale from `verdictDt / (dt * mixer.timeScale)` so it stays in show time; `mixer.timeScale = reducedMotion && !verdictActive ? 0.24 : 1`.
- Arena attributes while a clip is active: `data-arena-verdict-clip` (`last_breath` / `shame_writhe` / `fallback`), `data-arena-verdict-clip-state`, `data-arena-verdict-head-y` (3 decimals), `data-arena-verdict-head-baseline`, `data-arena-verdict-victim-rect` (`x,y,w,h` in viewport px). All removed on restore; the `verdictClipRef` / `verdictHeadRootRef` / `verdictHeadBaselineRef` / `verdictViewRef` refs are nulled.

### Unit coverage (`src/game/verdictClips.test.ts`, 6 tests, all pass)

1. five verdict GLBs within budget, manifest bytes/sha256 match disk;
2. GLTFLoader parse: exact clip names, durations, ≥16 quaternion tracks targeting real bones;
3. start/end = procedural `defeat` end pose; ≥0.25 rad excursion in 0.15–0.80 s (chest/head/upperArmR);
4. `prepareVerdictClips` accepts shipped citizen assets, rejects wrong duration / wrong pose;
5. live mixer: head rises ≥0.25 m around 0.45 s, settles back;
6. arena source contract: three verdict gates, fallback attribute, `verdictUrl` on the five ids.

## Wave-2 task

**Closed by this pass:** the "still open" runtime half named in `04-lastbreath-clips.md` — `verdictUrl` on the five humanoid `HIGH_RES_CAST_MODELS` entries, companion preload + track normalisation/validation/fallback, `playVerdictClip` / `releaseVerdictClip` on the skinned animator and library, arena wiring for `last_breath` (slay) and `shame_writhe` (humiliate), E2E assertions + proof PNGs, `docs/skeletal-cast-animation.md` "Verdict reaction clips" subsection.

Notes for whoever reruns or extends this:

- Proof PNGs are re-captured every E2E run; `arena-fatality-windup-live.png` / `arena-humiliation-windup-live.png` come from the deferred wind-up `captureScreenshot` — if a future run's crop ratio comes out near 0, first check the two PNGs visually (this happened with stale screencast baselines).
- E2E runs are sensitive to host load (CDP evaluate timeouts); one retry is the practical remedy. Rebuild (`npm run build`) before E2E after any source edit — `AppDriver.start` only builds when `dist/index.html` is missing, and a stale `dist` silently skipped all new attributes (symptom: `clip: null` at wind-up).
- The `docs/gamedev-team/wave-92/04-lastbreath-clips.md` asset report says "docs and PNGs untouched by this seat" — that is still true for the asset seat; this report covers the later docs/PNG edits.
- No commit was made. No files outside the write list were edited. Stray probe scripts (`.tmp-inspect2.ts`, `.tmp-lastbreath-fk.ts`) were moved out of the tree to `/tmp/lastbreath-probes/`.

## Confidence

**High** for the runtime/loader acceptance: `npm run lint` exit 0, `npm test` 2,574 / 2,574 pass, `asset:check` exit 0 with 0 mismatches, both real-Chrome E2E suites exit 0 on the final scripts with measured head-Y, state, rect and crop numbers above, and the proof PNGs were visually checked (body raised on the rise frames, flat on the strike frame, no overlay in the baseline frames).

**Residual limits:** the real-Chrome runs were executed with the app's standard headless harness (`E2E_CHROME_NO_SANDBOX=1`), not on a GPU machine; the one CDP timeout seen under host contention was not root-caused, and one post-cleanup rerun of `arena-humiliation.mjs` passed every assertion (`{"ok":true}` printed) but hung in `finally → driver.close()` teardown until terminated (immediate rerun exited 0). `arena-shame-writhe-live.png` shows the caped bearer and the other mocked knight both lifted; the pram victim is not part of the verdict-clip bearer check. Clips are authored quaternion poses from the asset half, not motion capture. No commit.
