# Wave 100 — Arena E2E stability: the verdict judge samples the page, not the PNG

Lane B (`w100-harness-flash`, task-78), 2026-12-24. Scope: `tests/e2e/arena-fatality.mjs`, `tests/e2e/arena-humiliation.mjs`, new helper `tests/e2e/arena-cinematic-wait.mjs`, the screenshots the runs rewrite, this report. No product logic, no assertion weakening, no manifest edit, no `src/` edit, no commit.

## Verdict

**The stability fix is implemented and its product assertions pass whenever Chrome survives; the acceptance bar "3 consecutive greens per script on a loaded host" was NOT met for either script.**

- FATALITY on the final code (sha256 prefix `7379d93829ff`, 431 lines): 12 counted attempts, 15:52:21–16:00:18, serial, `E2E_CHROME_NO_SANDBOX=1 CIVIC_E2E_BUILD=1` (fresh dist each run). **4 green (attempts 1, 2, 4, 11), longest consecutive streak 2 (attempts 1–2), final streak 0.** Eight fails: 6× CDP WebSocket 1006 and 1× `chrome exited (code=0, signal=null)` inside `Runtime.evaluate` — phases `fatality restore` (3), `fatality wind-up` (6, 8), `fatality audio beat list` (7), `fatality strike` (9, 10, 12); plus 1× pre-existing borderline pixel assertion `settled crimson 296 px > 200` (5).
- HUMILIATION on the final code (sha256 prefix `3c181b57de32`, 787 lines): **0 completed attempts — NOT re-run on the final code.** Two launches were stopped before producing a result (the runner was reaped at ~16:01, 0-byte log; the second reached `LIVE FORECAST` and was halted 16:02:40 at the lead's wrap-up order). Pre-fix code: **0/3** at 15:36–15:37 (one rise-window frame assertion, two CDP 1006) and **0/3** earlier at 08:23–08:25 (two `chrome exited code=0` at `bout 1 humiliate → conclude` / `bout 3 slay → conclude`, one CDP 1006 at `humiliation restore`).
- Negative proof (deliberately deferred strike: `/tmp/w100b-negative/fatality-negative.mjs`, generated from the final script plus an `Element.prototype.getAttribute` map turning `data-arena-fatality` `strike` into `wind-up`): **exit 1**, `FAILED AT PHASE: fatality strike`, `Error: fatality strike never started (after 6500ms)`. The sampler's `strikeStage` flag (derived from recorded transitions) stays false and the wait refuses to fall back to the rise still.
- **No 3-in-a-row is claimed.** It was blocked by host Chrome liveness in this shared tree (host load 6–14 at sampled points during the final-code batch and up to ~70 earlier, peer lanes' Chrome and Blender jobs, plus an external DSH session — ppid 74450, not in this tree — relaunching `arena-fatality.mjs` from outside the tree at 15:50), not by product assertions: every green run reproduced the same product numbers (below), and the single non-liveness failure is a pixel threshold that already existed at HEAD.

## Evidence inspected

- Brief: `docs/gamedev-team/wave-100/00-synthesis.md` (lane B, W2-E2E-STABILITY-99) and `docs/gamedev-team/wave-99/06-verification.md` (V99-01..V99-07).
- Scripts at HEAD `67a6d28` vs final: `tests/e2e/arena-fatality.mjs` (diff +256 lines, final 431 lines), `tests/e2e/arena-humiliation.mjs` (final 787 lines), new `tests/e2e/arena-cinematic-wait.mjs` (207 lines). Final sha256 prefixes `7379d93829ff`, `3c181b57de32`, `c9d427062642`, checked before and after the batch and unchanged.
- Run logs: `/tmp/w100b-accept2-results.txt` + `w100b-accept2-fatality-1..12.log`; `/tmp/w100b-accept-results.txt` + `w100b-accept-fatality-1..12.log` (batch 1, pre-safety-net code); `/tmp/w100b-results.txt` + `w100b-arena-humiliation-1..3.log` (15:33–15:38); `/tmp/w100-humiliation-1..3.log` (08:23–08:25); `/tmp/w100b-negative/neg-run.log`; `/tmp/w100b-lint.log`; `/tmp/w100b-npmtest.log`.
- Green-run output: `FATALITY STAGE TRANSITIONS`, `RISE FRAME`, `LAST BREATH CRIMSON RISE/SETTLED`, and the final `{"ok":true,...}` JSON (verdictClip, crimson, camera, fallen, skinned, fatality, crowd, transitions).
- Screenshots: `docs/screenshots/arena-fatality-windup-live.png` and `docs/screenshots/arena-fatality-strike-settled-live.png` (1440×900 PNG), restored from the green attempt-11 backup; siblings listed in Findings §6.

## Findings

### 1. Continuous in-page sampling replaces the Node-side poll (V99-02)
`installCinematicRecorder` (`tests/e2e/arena-cinematic-wait.mjs:41`) installs a rAF tick in the page that reads the product's own `data-arena-*` attributes and records `{stage, wall}` transitions plus snapshots: wind (ritual level 0), rise (clip playing, victim head y), contact, strike (word opacity ≥ 0.8 plus crowd reaction/wave `cheer:…`), fall, beats (`data-arena-audio-beats` equals the clip's full beat list), settled (camera stage `strike`, all fallen `defeat`), restored (stage left `none` and returned). `waitCinematic` (`tests/e2e/arena-cinematic-wait.mjs:152`) only waits on that in-page flag. Fatality asserts on the record at `tests/e2e/arena-fatality.mjs:236`, `:303`, `:327`, `:335`, `:354`, `:370`; humiliation at `tests/e2e/arena-humiliation.mjs:404`, `:437`, `:465`, `:488`. A wind-up → strike → none sequence that completes during PNG work can no longer be reported as "strike never started": logs show complete transition lists (`137:wind-up 865:strike 2803:none`) even in runs Chrome killed later.

### 2. Rise is judged against the recorded baseline (V99-01)
The wind snapshot reads `data-arena-verdict-head-baseline` (`tests/e2e/arena-fatality.mjs:95`, `tests/e2e/arena-humiliation.mjs:79`) and asserts it is positive (`arena-fatality.mjs:231`). The rise asserts `riseInfo.y - riseInfo.baseline >= 0.25` (`tests/e2e/arena-fatality.mjs:261`) **and** `|riseInfo.baseline − wind.headBaseline| <= 0.02` (`arena-fatality.mjs:262`; humiliation `tests/e2e/arena-humiliation.mjs:358`). HEAD compared the rise against a possibly already-lifted `wind.headY`. Observed in all four green runs: baselineY 0.85, windHeadY 0.85, riseY 1.119 (+0.269 m), crop diff ratio 0.232–0.370 (threshold 0.02).

### 3. Rise still: in-window screencast frame preferred, one capture-at-rise fallback (V99-02)
`waitRiseFrame` (`tests/e2e/arena-cinematic-wait.mjs:187`): a frame whose `ts` lies inside [riseWall, riseWindowEnd] wins (`inWindow:true, offsetMs:0`); otherwise the nearest frame within ±450 ms after up to 3000 ms; if none exists, a single `Page.captureScreenshot` fired at the rise tick is used and `RISE FRAME` logs `source:"capture-at-rise"`. All four green runs used `source:"screencast"`, `inWindow:true`, `offsetMs:0`, `castStalled:false`; rise at 743/789/822/1232 ms, contact recorded at 838/824/819/865 ms.

### 4. Settled crimson is borderline at HEAD; one honest fail
`tests/e2e/arena-fatality.mjs:425`: `settledCrimson.pixels <= 200` (box x880 y380 420×200). Green runs: 156, 155, 154, 163 px (longestRow 25–31). Attempt 5: 296 px / longestRow 20 → `AssertionError ... got 296`. The threshold is unchanged from HEAD. HEAD took the settled frame with a fresh `Page.captureScreenshot` immediately on the settled condition; the rewrite judges the first screencast frame at/after `settled.wall` (60–121 ms later). Not weakened; flagged as a pixel-margin follow-up and the only non-liveness fatality failure on the final code.

### 5. Chrome liveness is the limiting factor, not assertions
On the final code, every fatality failure except attempt 5 was Chrome's process or CDP socket dying mid-`Runtime.evaluate` (`LivenessError: liveness: CDP WebSocket closed unexpectedly (code=1006)` or `chrome exited (code=0, signal=null)`) at `restore`, `wind-up`, `audio beat list` or `strike` phases, after the cinematic had already played (logs contain the full transitions and strike snapshot). Same signature as V99-03 and as lane A's combined `arena-verdict-auto.mjs` run (lane A `w100-a11y-flash`: `--only=house` green, `--only=patron` green on attempt 4, combined 0/4 attempts, all Chrome liveness, zero product assertion failures). Attempt durations were 34–39 s; host load was 6–14 (1-min average) at the sampled points of the final-code batch and up to ~70 in the earlier batch.

### 6. Screenshots
Green run 11 (15:59:38, exit 0) rewrote, and its backed-up copies were restored into `docs/screenshots/`: `arena-show-clean-live.png`, `arena-fatality-windup-live.png`, `arena-lastbreath-rise-live.png`, `arena-lastbreath-strike-live.png`, `arena-fatality-strike-live.png`, `arena-fatality-strike-settled-live.png`, `arena-fatality-restored-live.png`. The two named stale files now come from that green run (1440×900; sha256 prefixes `fa840b17a84a…` and `ea65fb41a496…`). Failing runs overwrite shots before dying, hence backup and restore; earlier greens' shots had been overwritten. Humiliation screenshots were NOT regenerated from a green run on the final code: `arena-shame-writhe-live.png` mtime 15:37 from a failed pre-fix run, the other four 08:23. Other modified screenshots in the worktree (`immersive-cast-*`, `highres-*`, `arena-skeletal-duel-live.png`, `battle-skeletal-attack-live.png`, `arena-highres-mob-live.png`, …) belong to other lanes' runs, not this lane.

### 7. Checks at close (16:02–16:03)
- `node --check` on the three changed `.mjs`: all OK.
- `npm run lint` (`tsc --noEmit`): exit 0, about 1 s.
- `npm test`: exit 1 — 261 tests, 260 pass, 1 fail: `src/game/assetProvenance.test.ts:325` ("gate should pass on the current tree"): `docs/blender/arena_lastbreath_manifest.json` `files[10].sourceRig.path` → `public/models/rigged/matrona_consort_rigged.glb` sha256 expected `a0f017d56a47…`, actual `140586863b78…` (1332292 bytes); also `docs/blender/immersive_cast_female_manifest.json` `characters[2].rigged`. Both files are modified in the worktree (mtime 16:02) by another stream — peer asset work outside lane B, noted, not fixed.
- Recorded but not verified: humiliation on the final code; the `capture-at-rise` fallback branch in a real run (no post-fix run took that branch); any cure for the Chrome liveness flake; product logic is untouched by this lane.

### 8. Final-code fatality attempt ledger (sha 7379d93829ff; 15:52–16:00)

| # | exit | s | phase / result | class |
|---|---|---|---|---|
| 1 | 0 | 34 | green — rise 1.119 m vs baseline 0.85, screencast in window | pass |
| 2 | 0 | 37 | green — streak 2 | pass |
| 3 | 1 | 36 | `fatality restore` — transition list already complete | CDP 1006 in `Runtime.evaluate` |
| 4 | 0 | 37 | green | pass |
| 5 | 1 | 35 | `fatality restore` — settled crimson ≤200, got 296 | AssertionError, pixel threshold |
| 6 | 1 | 37 | `fatality wind-up` | CDP 1006 in `Runtime.evaluate` |
| 7 | 1 | 39 | `fatality audio beat list` — beats had been logged | CDP 1006 in `Runtime.evaluate` |
| 8 | 1 | 39 | `fatality wind-up` | CDP 1006 in `Runtime.evaluate` |
| 9 | 1 | 39 | `fatality strike` | CDP 1006 in `Runtime.evaluate` |
| 10 | 1 | 36 | `fatality strike` | CDP 1006 in `Runtime.evaluate` |
| 11 | 0 | 38 | green — its screenshots are the ones kept in `docs/screenshots/` | pass |
| 12 | 1 | 37 | `fatality strike` | `chrome exited (code=0, signal=null)` |

Totals: 4 green / 12 counted; longest run of consecutive greens 2 (attempts 1–2); no 3-in-a-row. Batch 1 (pre-safety-net code, 15:41–15:50) for comparison: 12 counted attempts, 2 green (5, 12), longest streak 1; 9 Chrome-liveness fails (`verdict → slay`, `fatality restore`, `fatality strike`, one `last breath verdict clip`); 1 rise-window assertion at `last breath verdict clip` — exactly the gap the capture-at-rise fallback was added for. An earlier killed run (SIGTERM, exit 143, 28 s) was not counted.

### 9. Negative-proof transcript (final script, strike transition mapped to `wind-up`; long JSON lines abridged with …)

    FATALITY STAGE TRANSITIONS 82:wind-up
    LAST BREATH MONITOR {"rise":{"clip":"last_breath","state":"playing","y":1.119,"baseline":0.85,"stage":"wind-up",...},"contact":null,"samples":35,"riseMs":440,...}
    RISE FRAME {"source":"screencast","at":590,"ts":485,"safetyAt":716,"castStalled":false,"contactAt":null,"riseWall":440,"inWindow":true,"offsetMs":0}
    FAILED AT PHASE: fatality strike
    Error: fatality strike never started (after 6500ms)   (exit 1)

The rise was recorded and its still accepted, but `strikeStage` (built only from recorded transitions, `tests/e2e/arena-cinematic-wait.mjs:116`) stayed false, so the deferred strike failed at 6500 ms instead of passing on the rise evidence. A 3-in-a-row claim was therefore never made on evidence that a reroll could produce; the failure is the assertion the task required.

## Wave-2 task

Re-run `tests/e2e/arena-humiliation.mjs` on the final code (`3c181b57de32`) in a quiet single-Chrome window to obtain at least three green runs, exercise the `capture-at-rise` fallback branch for real, and decide the settled-crimson margin at `tests/e2e/arena-fatality.mjs:425` (296 px observed against a ≤200 cap that HEAD already carried) on its own evidence rather than by loosening it inside a stability patch.

## Confidence

**High** that the harness now judges the product: the recorder, recorded-baseline assertion, rise-frame tolerance and negative proof are deterministic, log-evidenced, and reproduced across four green runs with identical numbers (0.85 → 1.119 m; transitions complete in every run that reached them). **Medium** that the settled-crimson 296 px failure is pre-existing noise rather than a timing regression — the threshold is unchanged and HEAD sampled a different (fresher) frame, but only one such failure was observed and no bisect was run. **Unverified:** a 3-in-a-row pass for either script (fatality reached streak 2 only; humiliation was not run on the final code; the `capture-at-rise` fallback path was never exercised by a real run); the Chrome liveness flake's cause; the peer `assetProvenance` failure.

Read-only footer: only file written is this report, plus the screenshots the repo's E2E runs themselves regenerated in `docs/screenshots/`; no app/tests/git state was changed by hand (no `src/`, manifest, `arena-verdict-auto.mjs` or commit edit).
