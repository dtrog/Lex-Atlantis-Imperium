# Wave 99 — Lane E: Last Breath cape hangs with gravity (W2-LASTBREATH-CAPE-01)

Implementer: w99-visual (task-73), delegated by lead. Snapshot: HEAD e14e93d worktree (dirty, peers editing `CombatArena3D.tsx`, `skinnedCastAnimation.ts`, E2E scripts concurrently). Workspace `/Users/damientrog/antigravity/Lex-Atlantis-Imperium`. Read window 2026-12-24 06:53–07:20 CET.

## Verdict

**PARTIAL — the model, unit and lint gates are green; the full fatality E2E exit 0 is not.** The cape channel is re-authored as a world-space gravity hang (not an additive Euler offset), all five verdict GLBs were rebuilt in one Blender run, the generator, `npm run lint` and `src/game/verdictClips.test.ts` are green, and the live crimson counter on the rise frame reads **164–245 px (longest row 13–20 px)** against the 4,431 px baseline. The new rise still visually shows the cape hanging from the shoulders to the sand.

**Capture gate partially verified.** `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/arena-fatality.mjs` never reached exit 0 in this window: every run that got past the kill setup died with a Chrome CDP failure (1006 WebSocket close / client closed, `chrome exited (code=0)`) before the settled-frame and restore phases. In the runs that reached the rise frame, the new crimson assertions printed and passed. The settled-frame assertion (`≤ 200 px`) was not re-exercised by a green run here; the existing settled PNG still measures 117 px. Honest status: **code + model + unit green; full fatality E2E exit 0 unverified in this environment.**

Lead-approved integration adaptation: `tests/e2e/arena-fatality.mjs` now clicks `[data-testid="arena-theatre-verdict-open"]` only when `[data-testid="combat-arena-3d"]`'s `data-arena-overlay !== 'verdict'`, because lane B's W2-ONB-99-01 auto-opens the verdict sheet at terminal and the chip is a toggle. This is a test-only adaptation (lead message, 07:07 CET); no fatality assertion was weakened.

## Evidence inspected

- `docs/gamedev-team/wave-98/07-art-refiner.md` §W2-LASTBREATH-CAPE-01 (acceptance items 1–6) and `00-synthesis.md` item 9 + coordination rules.
- `scripts/blender/arena_lastbreath_clips.py` (pre-edit `last_breath_offsets` / `shame_writhe_offsets`, `DEFEAT_END`, `authored_quats`, `verify_export`, manifest writer); `src/game/verdictClips.test.ts`; `tests/e2e/arena-fatality.mjs`; `src/components/CombatArena3D.tsx` (peer-change read only: auto-open effect and toggle chip).
- Baseline measurements (pre-edit, seat report cross-checked): GLB world tilt `last_breath` 108.0°, `shame_writhe` 98.9° (authored FK 112.9° / 101.2°); pre-fix `docs/screenshots/arena-lastbreath-rise-live.png` = **4,431 crimson px**, longest row **130 px at y=447** (my decodePng helper; seat's row scan 268 px at y=470 on its scan rule), settled = 117 px. I viewed the pre-fix still: the cape is a horizontal crimson board with two gold rings beside it.
- New rise still (`docs/screenshots/arena-lastbreath-rise-live.png`, rewritten by the E2E run, 1,573,401 bytes, sha256 `c7248ca3…`): cape hangs from the shoulder down the back toward the sand; no board, no cap on the back, victim and head-lift/hand-plant intact. Zoom crop `/tmp/capeprobe/new_victim_crop.png`.

## Findings

### Model change — world-space cape hang

- `scripts/blender/arena_lastbreath_clips.py`: `CAPE_ANCESTORS = ("root", "pelvis", "spine", "chest")`, `CAPE_FOLLOW = 0.12`, `CAPE_MAX_WORLD_TILT = 0.55` rad.
- `cape_local_quats(rest_local, rest_world, table, frames)` (line 399) solves each frame's local quaternion so `wanted_world = slerp(identity, torso_world_delta, 0.12) * held_cape_world`; returns `parent_world^-1 * wanted_world` with quaternion sign continuity. `last_breath_offsets` and `shame_writhe_offsets` no longer author a `cape` row; the solver writes the channel post-solve.
- `verify_export(out_path, rest_local, rest_world, authored, clip_meta)` (line 456) now rebuilds `root→pelvis→spine→chest→cape` from the exported track values and fails if the max world tilt from the clip's first frame exceeds `CAPE_MAX_WORLD_TILT`; it prints `LASTBREATH_CAPE <file> <clip>=<rad>rad/<deg>deg` and writes `capeWorldTiltRadians` per clip into the manifest.
- Regenerated with `/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -noaudio -P scripts/blender/arena_lastbreath_clips.py` (Blender 5.3.1, log `/tmp/lastbreath_regen.log`, exit 0). All five: `LASTBREATH_OK … clips=2 tracks=19 bytes=…`; manifest `files=5 bytes=284488`; GLB sizes byte-identical to before (citizen 56836, vanguard 56892, carnifex 56808, heir_female 56904, heir_male 57048), contents/hashes changed.

| Channel | Pre-fix world tilt (GLB) | Post-fix generator world tilt | Live three.js probe (all 5 rigs) |
| :--- | :---: | :---: | :---: |
| `last_breath` | 108.0° (FK 112.9°) | **11.1° / 0.1933 rad** | **10.6° / 0.185 rad** @0.45 s |
| `shame_writhe` | 98.9° (FK 101.2°) | **9.9° / 0.1723 rad** | **9.6° / 0.168 rad** @0.45 s |

All-rigs probe (`/tmp/capeprobe/probe_all.mts`, loads the real GLBs with GLTFLoader after stripping executioner textures): identical peaks for citizen, vanguard, carnifex, heir_female, heir_male; clip durations 1.6 s / 1.7 s.

### Unit gate — `src/game/verdictClips.test.ts`

New case at line 337: "the Last Breath cape hangs with gravity: world tilt stays under 30 degrees through both verdict clips" — loops `VERDICT_NAMES`, builds the citizen animator as the existing live-mixer case, baseline `cape` world quaternion after 60×0.05 s warm-up, samples every 0.05 s through duration, asserts peak ≤ 30° and prints clip, peak rad/deg and time in the failure message. Comment records pre-fix 108.0° / 98.9°. `./node_modules/.bin/tsx --test src/game/verdictClips.test.ts` → exit 0, `✔ verdictClips.test.ts — 10 cases`, `fail 0`; `npm run lint` → exit 0; `node --check tests/e2e/arena-fatality.mjs` OK.

### Capture gate — `tests/e2e/arena-fatality.mjs`

- Added `import { decodePng } from './png-diff.mjs'` and `crimsonStats(buf)` (line 40): fixed box **x 880–1300, y 380–580**, rule `70 < R < 200 ∧ R > 1.9·G ∧ R > 1.6·B`, returns `{x,y,w,h,pixels,longestRow,longestRowY}`, asserts 1440×900.
- After the rise frame is written (line 255): `LAST BREATH CRIMSON RISE` log; `pixels <= 900` and `longestRow <= 150` with the measured value in the failure message.
- Settled frame (line 332): `LAST BREATH CRIMSON SETTLED` log; `settledCrimson.pixels <= 200`.
- Line 161: conditional verdict-open click (`verdictAlreadyOpen` read from `data-arena-overlay`) per lead's approval.
- All existing assertions unchanged (head rise, wind-up snapshot, stage, cropDiff, title, audio beats, restore).

Observed live runs (1440×900 screencast):

| Run | Rise crimson px | Longest row | Settled px | Outcome |
| :--- | :---: | :---: | :---: | :--- |
| Pre-fix still | 4,431 | 130 @ y=447 | 117 | baseline |
| 07:09:51 run | **245** | **20 @ y=459** | not reached | rise assertions passed; died at "fatality audio beat list", `chrome exited (code=0)` during `Runtime.evaluate` |
| 07:13:21 run | **164** | **13 @ y=492** | not reached | rise assertions passed; died at "fatality strike", CDP 1006 `Runtime.evaluate` |
| Other runs (incl. 07:18) | — | — | — | CDP 1006 / `CDP client closed` at "last breath verdict clip" or "fatality wind-up" (`Page.captureScreenshot`, `Runtime.evaluate`); four runs failed wind-up timing assertions because `waitFor`+`snap()` took 0.7–2.0 s under load (wind-up snapshot already showed the clip playing, head 0.933/1.099/1.241 m, or fatality already `strike`) |

Load context: uptime load average 10–55 throughout; 2–3 peer headless Blender jobs at 100–450 % CPU and peer E2E Chrome instances (`arena-verdict-auto.mjs`, `acta-diurna.mjs`). No Blender/GIMP/Chrome file was altered by me. The seed of the crashes (Chrome/WebSocket 1006 and clean exit 0 mid-run) is not in my changed code; prior wave logs show the same class of failure on this tree.

### Visual check (read_image)

- New rise still: crimson cape is a narrow drape from the shoulder down the victim's back to the sand (not a board); the victim is fully in frame, the head is lifting and the hand is planted. One gold ring remains visible hanging under the horizontal red shaft held in the victim's gauntleted hand (~x 1089,y 567, zoom `/tmp/capeprobe/new_ring_zoom.png`); it is attached under the shaft, not floating beside the cape. The two rings that rode the old cape board are gone with the board. Flagged for a follow-up rather than suppressing it.

### Files changed

`scripts/blender/arena_lastbreath_clips.py` (+112/−? lines), five `public/models/verdict/arena_lastbreath_*.glb` (same byte sizes, new content), `docs/blender/arena_lastbreath_manifest.json` (cape fields + hashes), `src/game/verdictClips.test.ts` (new case), `tests/e2e/arena-fatality.mjs` (crimson gate + conditional verdict-open click), `docs/screenshots/arena-lastbreath-rise-live.png` (E2E-written), this report. `docs/arena-realtime-theatre-and-fatality.md` was not edited (no cape-specific paragraph; its line 57 is a Wave-97 run log and would now be misleading, so leave that doc change to the synthesis owner).

## Wave-2 task

**W2-LASTBREATH-PROOF-01 — make the fatality capture proof load-proof and record one clean full-run witness.** Move the wind-up head-Y baseline sampling into the page's rAF monitor (or otherwise remove the `waitFor`+`snap()` CDP round-trip from the wind-up window), so a saturated host cannot push the snapshot past clip start; retry once on a CDP 1006 close instead of failing the phase; then run `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/arena-fatality.mjs` on a quiet host to exit 0 and let it rewrite `arena-fatality-windup-live.png` and `arena-fatality-strike-settled-live.png` (currently from 06:06, pre-fix wind-up / old settled). Separately, inspect the ring under the victim's shaft bind-pose bone: if it is the second cape clasp, parent it to the same cape bone the cloth follows; otherwise document it as weapon hardware so the next seat does not re-open the ring item.

## Confidence

**High** for the model change: the solver is a direct world-space formulation, the generator's independent track-chain check and the three.js live probe agree to ~0.5° (11.1° vs 10.6°, 9.9° vs 9.6°), all five rigs rebuilt in one run, and all-rigs probe identical. **High** for the crimson numbers: my `crimsonStats` reproduces the seat's 4,431 baseline with the stated rule and the two live rise frames read 245/20 and 164/13 (settled control 117). **High** for lint/unit green on the final tree (re-run after the last edit). **Medium** that the first clean full E2E run will also pass the settled/restore phases untouched: those code paths were not edited by me and the peer integrations (auto-open verdict, toggle chip) are the remaining integration risk.

**Unverified**
- Full `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/arena-fatality.mjs` exit 0 was not achieved here (13 attempts, 06:59–07:18; all died in Chrome CDP: 1006 / client closed / clean exit, or on wind-up timing assertions when `waitFor`+`snap()` were starved to 0.9–2.0 s by load 10–55). Rise-phase assertions passed in the two runs that reached them; settled (`≤ 200`) was measured only on the pre-existing settled PNG (117 px).
- `docs/screenshots/arena-fatality-windup-live.png` and `arena-fatality-strike-settled-live.png` were not rewritten (their 06:06 contents predate the fix); only the rise still is from the new build.
- Full `npm test` and `npm run build` were not run (scope: `npm run lint` + `tsx --test src/game/verdictClips.test.ts`).
- The single remaining ring under the shaft is judged attached by zoom inspection, not by a bone/attachment audit.
- Peer files (`CombatArena3D.tsx`, `skinnedCastAnimation.ts`) changed during my window and were not re-reviewed by me; the conditional verdict-open click follows the lead's 07:07 message and lane B's auto-open.

Only files written are this report, `scripts/blender/arena_lastbreath_clips.py`, the five `public/models/verdict/arena_lastbreath_*.glb`, `docs/blender/arena_lastbreath_manifest.json`, `src/game/verdictClips.test.ts`, `tests/e2e/arena-fatality.mjs` (lead-approved conditional verdict-open click + crimson ceiling), and `docs/screenshots/arena-lastbreath-rise-live.png` (rewritten by the E2E run). No commit. `scripts/test-parity-manifest.json` untouched.
