# Wave 117 — DeepSeek Harness: a green gate is not a browser proof for the in-citadel stage

Seat 10 · testability and proof · snapshot HEAD `8a29e18` (2026-12-25 09:44 CET), 30 dirty paths at 10:11 CET; at that moment `docs/gamedev-team/wave-117/` held only `00-brief.md`.

## Verdict

**The doctrine can be read, unit-tested and toasted; it is not proven to play in a browser, and no gate in this repo would catch it if the in-citadel stage never appeared.** Six facts carry that verdict:

1. The only Jungen browser proof pins the fallback this wave is reviewing — `tests/e2e/jungen-shadow-proof.mjs:473` asserts the Zersetzung target is the Junge himself and `:474` asserts `beliefErosion === 0`. The clicked path is `src/App.tsx:3932` → `performJungenRite(campaign, heirId, kind)` with no proof.
2. That proof never opens a 3D stage. It visits the world only after a reload (`tests/e2e/jungen-shadow-proof.mjs:606` → `:656`), reads Acta Diurna lines `:664–672` and checks no camera, pixel or beat.
3. The only Mädchen stage proof uses the legacy execution button, not the shared strike palette (`tests/e2e/madchen-strike-cinematic.mjs:103–120`), accepts either outcome (`:141–143`) and never touches canvas, camera or pixels.
4. The stage is a full-screen sibling overlay outside the world view (`src/App.tsx:5315`; `src/components/MadchenStrikeCinematic3D.tsx:323` `fixed inset-0 … bg-[#050407]/96`, own `THREE.WebGLRenderer` at `:24–31`) — it covers the citadel rather than staging in it.
5. The world viewport exposes no readable camera, beat or animation state for a new stage; the only camera readout is the label-QA probe (`src/components/ImperiumWorld3DView.tsx:7197–7213`), while the arena already has the full pattern to copy (`src/components/CombatArena3D.tsx:2804`, `:4549`).
6. Wave 116's browser-proof report is absent from disk although five other documents and the proof itself cite it (`docs/gamedev-team/wave-116/00-synthesis.md:45–47`; `tests/e2e/jungen-shadow-proof.mjs:587–588`; `docs/gamedev-team/README.md:99`).

The review question, route by route, as a browser tester can answer it today:

| Route to Elite | What a browser proof does today | What is missing |
|---|---|---|
| Mädchen First → Fourth Blood | `tests/e2e/madchen-blood-rites.mjs:37–47` drives the real CTA and real settlement through four bouts | pins the non-doctrine −8 arithmetic (`:15–16` vs `doctrine/atlantis-maedchen.md:35`); no gate runs it |
| Mädchen quiet ladder | header of `tests/e2e/madchen-arena-gameplay.mjs` claims the whole ledger run | focused only, not run this seat, not registered in `run-e2e` |
| Mädchen strike stage | DOM attributes plus autosave on the legacy CTA | no canvas or camera assertion; accepts success or failure; shared palette never clicked |
| Jungen four rites | `tests/e2e/jungen-shadow-proof.mjs:463–479` clicks the pupil's rite CTA | pins the boy-as-mirror fallback; no graduation, seizure, board, gang or dosing proof |
| Jungen strike or Zersetzung in 3D | nothing | zero test ids on `Zersetzung3D`, zero E2E callers |
| Camera staging in the citadel | nothing anywhere | no camera observable in the world view |

**What does hold.** The report contract is enforced and self-tested; `tests/e2e/fleet-manifest.test.mjs` is green; Wave 116 did add a real Jungen proof, and the shared `SchoolStrikePanel` is wired for both schools (`src/App.tsx:3885–3928`). The gap is not missing code — it is missing evidence that the code plays.

**What that means for the wave's question.** "Do the paths to Elite play as doctrine describes?" is answerable from unit tests for the Jungen engine only; in a browser neither the graduation, nor the Fourth Blood, nor any in-citadel staging is currently observed against doctrine. The proof work, not more copy, is the next honest step.

## Evidence inspected

What this seat actually ran (10:09–10:14 CET on the snapshot above):

| Probe | Result |
|---|---|
| `node --test tests/e2e/fleet-manifest.test.mjs` | 3 pass, 0 fail in 278 ms — inventory only, no proof executed |
| node scan of `data-testid` literals and templates against `tests/e2e/*` | Jungen panel 12 of 32 patterns covered; board 0 of 22; `Zersetzung3D` 0; Mädchen cinematic 3 of 4 |
| grep of tests for `madchen-strike-panel` / `-target-` / `-assassinate-` / `-humiliate-` / `-notice` | 0 hits for every palette test id |
| grep of tests for `jungen-board-` | 0 hits |
| grep of `madchen-strike-cinematic.mjs` for canvas / camera / pixel | 0 hits |
| `git rev-parse --short HEAD`, `git status --short` | `8a29e18`; 30 dirty paths (other seats' work) |
| `ls docs/gamedev-team/wave-116`, `…/wave-117` | no `lane-e-harness.md`; at measurement only `00-brief.md` in 117 |
| `node scripts/gamedev-wave.mjs --wave 117` | see Confidence; the gate is unit TAP plus parity only |

Read in full or in the ranges cited:

- `docs/gamedev-team/wave-117/00-brief.md`; `doctrine/atlantis-maedchen.md:35,47–55,65`; `doctrine/atlantis-jungen.md`; the two Vellus manuals.
- Contract: `scripts/gamedev-wave.mjs:238–309` (five H2s, anchors, Unverified, footer, 150–250-line warning, Wave-2 ≥ 80 chars, unique title); its TAP fleet run at `:337–382` and parity at `:409–438`; no browser.
- Harness: `tests/e2e/run-e2e.mjs:24–30` (default imports), `:32–35` (timeouts); `tests/e2e/README.md:8,84–92`; `tests/e2e/fleet-manifest.json:5–11`; `package.json:13–14`.
- Proofs: `tests/e2e/jungen-shadow-proof.mjs` (675 lines; anchors below), `tests/e2e/madchen-strike-cinematic.mjs` (203 lines, full), `tests/e2e/madchen-blood-rites.mjs:1–6,14–16,37–47`, `tests/e2e/arena-animation-truth.mjs:1–30`, `tests/e2e/arena-humiliation.mjs:56–84`, `tests/e2e/verb-smoke-manifest.mjs:168–483`.
- UI: `src/App.tsx:3484–3486,3836–3846,3874–3928,3932,5315–5318`; `src/components/SchoolStrikePanel.tsx:48–53,166,188,195–198,242–253,287`; `src/components/MadchenStrikeCinematic3D.tsx:24–31,59–70,315–372`; `src/components/Zersetzung3D.tsx:27,41,237–299`; `src/components/JungenOperationsPanel.tsx:60–143,203–402`; `src/components/JungenMissionBoardPanel.tsx:81–227`.
- World and arena observability: `src/components/ImperiumWorld3DView.tsx:464–520,7212–7214,9086,9235–9255,9334,9428–9446`; `src/components/CombatArena3D.tsx:2804,4549,4981,5070,3107–3108`.
- Prior record: `docs/gamedev-team/wave-116/00-synthesis.md:15,45–47,65,69`; `docs/gamedev-team/README.md:99`; `docs/gamedev-team/LEARNINGS.md:447`; `docs/gamedev-team/wave-115/10-deepseek-harness.md`.

Not run this seat: any Chrome E2E (`jungen-shadow-proof`, `madchen-strike-cinematic`, `madchen-blood-rites`, `madchen-arena-gameplay`, `arena-animation-truth`), `npm test` and verb smoke. Every E2E claim here is read from the script source, not from an observed pass today.

Harness mechanics that constrain such a proof, read from source:

- Timeouts: the default E2E test budget is 35 s, living arena 75 s, animation truth 180 s (`tests/e2e/run-e2e.mjs:32–35`); a stage proof with eight animation samples and two full frames needs the longer budget, not the default.
- Driver affordances that already exist: `tests/e2e/app-driver.mjs:1494` `waitForCanvasReady`, `:1512` `captureCanvasPng`, `:1528` `captureCanvasFrames(canvasSelector, count = 4, intervalMs = 260)`, `:1589` `navigateToWorld3D`, `:1594` `navigateToCitadel`, `:721` `waitFor`, `:708` `assertNoBrowserErrors`.
- CDP affordances: `tests/e2e/cdp-client.mjs:472` `evaluate`, `:526` `captureScreenshot`, `:565` `mouseClick`, `:663` `keyTap`, `:674` `getErrors`.
- Rule of the folder: "Do not edit this folder's scripts in a review wave; the lead owns shared harness changes" (`tests/e2e/README.md:137`). That is why this seat only writes a report and files the proof as Wave-2 work.
- Live-room evidence is discarded by the browser: the single in-session remount failure exists only as a code comment (`tests/e2e/jungen-shadow-proof.mjs:585–588`) pointing at the missing report; the GPU-channel failure exists only in a header comment (`tests/e2e/madchen-blood-rites.mjs:3–5`). Neither limit is asserted by any test or written on a doc page.

## Findings

### H-01 (blocker for the record) — Wave 116's browser-proof report is missing, yet its proof cites it
`docs/gamedev-team/wave-116/` holds five files and no `lane-e-harness.md`; the synthesis lists Lane E at `:15` and `:45–47`, calls its Wave-2 task "(lane E's task in its report)" at `:65`, and says "only the Jungen proof, see Lane E" at `:69`. `docs/gamedev-team/README.md:99` and `LEARNINGS.md:447` list it, and `tests/e2e/jungen-shadow-proof.mjs:587–588` sends the reader there for the in-session CDP failure. The harness limit that forced the proof to reload — "a second WebGL arena on this Mac's hardware GPU kills the browser's GPU channel" (`tests/e2e/madchen-blood-rites.mjs:3–4`) — therefore has no report behind it and no Wave-2 task. Fix: write the report and stop citing an absent file.

### H-02 (blocker for an in-world stage) — nothing in the world view can prove a camera jump
The world's only camera readout is `window.__lexWorldLabelQa()` (`src/components/ImperiumWorld3DView.tsx:7212–7213`), whose QA projection reports `camera {fov, aspect, position, target}` at `:7197–7204`. The wrapper attribute `data-world-active-landmark` (`:9446`) changes only through `setActiveLandmark` (`:9235`, camera and controls set at `:9252–9255`) and only takes the 16 landmark preset ids in `LANDMARK_CAMERAS` (`:464–520`). No test asserts a world camera move. The arena's proof shows what to add: `data-arena-verdict-camera` (`src/components/CombatArena3D.tsx:4549`, `:4981`, cleared `:5070`), `window.__arenaAnimProbe` (`:2804`), a per-frame `data-animation-phase` (`:3107–3108`), then `tests/e2e/arena-animation-truth.mjs:1–30`: eight probe samples over ~1.5 s with at least 60 % of animators moving, two PNGs at least 250 ms apart differing in at least 1.5 % of pixels, the camera descriptor identical through wind-up, the victim crop changing at least 2 %.

### H-03 (blocker) — the only Jungen browser proof pins the fallback and never sees a stage
`tests/e2e/jungen-shadow-proof.mjs:473–474` asserts `z.targetId === JUNGE` ("the default Zersetzung target is the Junge himself") and `beliefErosion === 0`; `src/App.tsx:3932` calls `performJungenRite(campaign, heirId, kind)` with no proof and `src/game/jungenEngine.ts:291` accepts an empty one. Fixing the rite to demand a real target will turn this test red for the right reason, so the Wave-2 change must edit the proof in the same task. The proof clicks the rite CTA (`tests/e2e/jungen-shadow-proof.mjs:463–479`) and the shared `jungen-strike-*` buttons (`:313`, `:341`, `:367`), then reaches the world only after `resetAndBoot` (`:606`) → Quick Resume (`:608–609`) → 3D Imperium (`:656–674`); it opens no strike or Zersetzung stage, has no camera check and takes no screenshot of a stage.

### H-04 (blocker) — the shared SchoolStrikePanel's strikes are stage-less, and its Mädchen half is never clicked
`src/App.tsx:3885–3903` `onMadchenStrike` only calls the ledger and toasts; it never calls `setStrikeCine`, unlike `onExecuteMadchenExecution` (`:3836–3846`) and `onExecuteMadchenOperation` (`:3874–3884`). `onJungeStrike` (`:3911–3928`) never calls `onViewZersetzung3D` (`:3484–3486`). `src/components/SchoolStrikePanel.tsx:166,188,195–198` emits `madchen-strike-target-<id>`, `madchen-strike-<method>-<id>`, `madchen-strike-panel` and `:287` `madchen-strike-notice`; grep over `tests/e2e` finds none of them — only the `jungen-*` twins, inside `jungen-shadow-proof.mjs`. The sole Mädchen stage proof enters through the legacy `madchen-exec-<target>-<heir>` button (`tests/e2e/madchen-strike-cinematic.mjs:103–120`), so a wave that only re-wires the shared palette has no browser proof at all.

### H-05 (high) — the Mädchen stage proof proves attributes and autosave, not a stage
`tests/e2e/madchen-strike-cinematic.mjs:141–143` accepts success → `decapitate` or failure → `miss`, and `:146–147` accepts both titles; both autosave branches are asserted at `:183–191`. The 203-line file contains no `canvas`, `camera` or `pixel` token; its one screenshot (`:151`) is docs output, and it never asserts `world3d-view` is mounted. The component is a full-screen overlay at `z-[70]` with a 96 % opaque ground (`src/components/MadchenStrikeCinematic3D.tsx:315–323`), mounted beside the world at `src/App.tsx:5315`, and renders with its own `THREE.WebGLRenderer` (`:24–31`) into its own container (`:357`). A proof of real staging must compare rendered pixels, read back the camera and observe the world canvas rather than a DOM dialog.

### H-06 (high) — Zersetzung3D is unaddressable and unreachable from the Jungen path
`src/components/Zersetzung3D.tsx` has zero `data-testid` and zero role or aria attributes. Its only caller is `src/App.tsx:3484–3486` (`onViewZersetzung3D`, opened from `src/components/PolityView.tsx:3291`, a Polity agent technique — not a Junge panel, rite or strike). Its timeline is a hard clock: decomposing after 0.4 s (`:237–239`), progress `(elapsed − 1) / 5.2` (`:242`), broken at 6.4 s (`:294–299`), with the close button disabled until broken and no skip. No E2E names it; only source pins exist (`src/game/jungenPalette.test.ts:37`, `src/game/propagandaEngine.test.ts:422–423`). Wave 2 should add a root id, a `data-phase`, a skip path and a queryable camera and beat before claiming this is the Junge Zersetzung stage.

### H-07 (high) — the mission board has 22 test ids and zero browser coverage
`src/components/JungenMissionBoardPanel.tsx` carries 22 distinct test ids, from `jungen-mission-board` and `jungen-board-offer-<id>` (`:81`) through `jungen-board-targets-<id>` (`:105`), `jungen-board-method-…` (`:117`), `…-resolve-` (`:181`) to `jungen-board-serve-reason-…` (`:195`). Grep over all of `tests/e2e` finds no `jungen-board-` string, and `tests/e2e/jungen-shadow-proof.mjs` never opens the board. Whatever Wave 116 proved about offers, bids, patrons and escalation, it was not proved in a browser.

### H-08 (high) — the wave gate and the default E2E runner would not run any of this
`scripts/gamedev-wave.mjs` runs the unit TAP fleet at `:337–382` and a parity script at `:409–438`; it launches no browser. `tests/e2e/run-e2e.mjs:24–30` imports only the tier 1–4 suites, overhaul, living-arena and arena-animation-truth — no focused proof. `tests/e2e/README.md:84–92` gives a separate "One focused proof" command; `tests/e2e/fleet-manifest.json:5–11` counts 77 files, 61 focused, 248 registered tests, and `tests/e2e/fleet-manifest.test.mjs` passed 3/3 while auditing inventory only. There is no `.github` directory and therefore no CI. `tests/e2e/verb-smoke-manifest.mjs:168–483` lists Mädchen verbs and `advance-cycle` but no Jungen verb (grep for jungen hits only seed heirs at `:63`, `:73`, `:81`). A green Wave-117 gate is evidence about TypeScript and unit engines — nothing more.

### H-09 (medium) — the Mädchen ladder proof certifies arithmetic that contradicts the doctrine
`doctrine/atlantis-maedchen.md:35`: "A win at first blood adds twenty-two to her bloodlust; every later win adds eight." `tests/e2e/madchen-blood-rites.mjs:15–16` pins the opposite: "the first blood grants 22; every later arena win satiates 8", expecting bloodlust `22 → 14 → 6` after three slays. `src/game/madchenOperations.test.ts:182` names the same rule ("later wins ease it by −8"). Whoever changes the engine to the doctrine must change this proof in the same commit, or it turns red; while it stays green it certifies a rule the doctrine rejects. The proof also runs one bout per fresh Chrome (`:3–6`) because a second WebGL arena in one browser kills the GPU channel — a harness limit any new in-world proof must budget for.

### H-10 (medium) — Jungen test-id coverage is 12 of 32 patterns; the untouched ones are the Wave-116 machinery
A node scan over `src/components/JungenOperationsPanel.tsx` finds 4 literal and 28 template test ids; `tests/e2e` uses 3 literal and 9 template patterns, all in `jungen-shadow-proof.mjs`. Uncovered: the whole gang block `jungen-gang-…` (`:60–106`), dosing `jungen-dose-…` (`:134–143`), enrolment `jungen-enrol-…` (`:226`), `jungen-psychiatrist-…` (`:395`), `jungen-treat-…` (`:402`), `jungen-graduation-hint-…` (`:387`) and the darkness fill, sliver and threshold (`:318–332`). The proof's one "elite" is a hand-seeded graduate with fake sealed rites (`tests/e2e/jungen-shadow-proof.mjs:278`), so a real graduation from four rites never happens in a browser.

### H-11 (medium) — proof hygiene: false-green doors and unowned helpers
`tests/e2e/madchen-strike-cinematic.mjs:122–138` waits for `outcome` but then branches on it, so the test is satisfied by either the success or the failure story. `tests/e2e/madchen-strike-cinematic.mjs:200–202` closes the driver in `finally` but logs browser errors without asserting none. `tests/e2e/jungen-shadow-proof.mjs:673–674` does assert none at the end. `tests/e2e/world-label-legibility.mjs:65,73,92,253` and `tests/e2e/acta-diurna.mjs:99` consume `__lexWorldLabelQa`, which `src/components/ImperiumWorld3DView.tsx:9086` deletes on cleanup — any stage that remounts the world in the same page must re-read that probe or be blind, and the one documented in-session remount died at the CDP socket (`tests/e2e/jungen-shadow-proof.mjs:585–588`).

### Coverage ledger: test ids vs browser use (measured)

| Surface | distinct test ids | used in `tests/e2e` | where |
|---|---|---|---|
| `src/components/JungenOperationsPanel.tsx` | 32 (4 literal, 28 template) | 12 (3 literal, 9 template) | `tests/e2e/jungen-shadow-proof.mjs` only |
| `src/components/JungenMissionBoardPanel.tsx` | 22 (2 literal, 20 template) | 0 | none |
| `src/components/MadchenStrikeCinematic3D.tsx` | 4 | 3 (`madchen-strike-skip` never used) | `tests/e2e/madchen-strike-cinematic.mjs` |
| `src/components/SchoolStrikePanel.tsx` | 5 template patterns | `jungen-*` twins only | `tests/e2e/jungen-shadow-proof.mjs` |
| `src/components/Zersetzung3D.tsx` | 0 (`data-testid`, role, aria all absent) | 0 | none |

Counts are per distinct pattern: a literal `data-testid="x"` or the prefix before `${…}` in a template literal, matched against the concatenated text of `tests/e2e/*`. The method is deliberately crude — it says a selector is named somewhere in the folder, not that a proof asserts behaviour through it.

### What a browser proof for the in-citadel stage must do (the contract in one list)

1. Start from `?autostart=1` and the `world3d-view` test id, not from a seeded route that skips the world (`tests/e2e/jungen-shadow-proof.mjs:656–658`).
2. Drive the shared palette (`madchen-strike-*`, `jungen-strike-*`) and the rite CTA, not a legacy button (`tests/e2e/madchen-strike-cinematic.mjs:103–120`), so the wiring the player uses is the wiring under test.
3. Use a deterministic seed with the engine's FNV-1a hash helper (`tests/e2e/jungen-shadow-proof.mjs:57`, chance read at `:506`) and assert one outcome, never a success-or-failure branch (`tests/e2e/madchen-strike-cinematic.mjs:141–143`).
4. Read the world camera before, during and after; assert a jump and a return (`src/components/ImperiumWorld3DView.tsx:7197–7213` gives the shape).
5. Assert the ordered beat sequence from a DOM phase written after the animation update (`src/components/CombatArena3D.tsx:3107–3108`).
6. Prove pixels changed between at least 250 ms frames on the world canvas (`tests/e2e/arena-animation-truth.mjs:1–30`).
7. Prove the ledger settled in the autosave, read back through the same loop as `tests/e2e/jungen-shadow-proof.mjs:524–528`.
8. Assert no browser errors at the end (`tests/e2e/app-driver.mjs:708`) and close the driver in `finally` (`tests/e2e/madchen-strike-cinematic.mjs:200–202`).
9. Include a negative control that passes the old DOM path and fails the new observables, so the proof cannot be satisfied by a dialog.

## Wave-2 task

### W2-HARNESS-117-01 — In-citadel strike stage browser proof: camera, beat, pixel and autosave

**Goal.** Make the new in-world staging provable before anyone calls it done: one registered browser proof that enters a Mädchen execution and a Junge strike or Zersetzung from the same live world viewport, observes a real camera move, an animation beat, a changed frame and the settled autosave, and fails if the stage falls back to a full-screen overlay with no camera change.

**Scope.** `tests/e2e/*.mjs` plus a new proof file; the observable hooks the stage needs in `src/components/ImperiumWorld3DView.tsx` and the stage component (`data-stage-phase`, camera readout, skip); registry and manifest updates. No gameplay or balance change; do not edit the doctrine.

**Required observables (design gate, all in the proof).**
- **Camera:** read the world camera before and at the target beat; assert position and target changed within N frames, and returned to the preset on close. Reuse `__lexWorldLabelQa`'s camera shape (`src/components/ImperiumWorld3DView.tsx:7197–7204`) or a dedicated read-only probe; the proof must not read React state.
- **Beat:** a DOM phase attribute per beat, written after the skeletal or animation update, mirroring `src/components/CombatArena3D.tsx:3107–3108`; assert the ordered sequence approach → strike → aftermath → restored, and a known unchanged `data-world-active-landmark` (`src/components/ImperiumWorld3DView.tsx:9446`).
- **Pixel:** two full-stage PNGs at least 250 ms apart differ in at least 1.5 % of pixels while the camera moved between them; sample the world canvas, not only the overlay. Thresholds follow `tests/e2e/arena-animation-truth.mjs:1–30`.
- **Settled state:** after close, the autosave ledger matches a deterministic seed (do not branch success or failure — force the rung or assert the hash) and records target, method and cycle.
- **Negative control:** a run with the stage disabled still passes the old DOM path and fails the new camera and pixel assertions, proving the test can go red.

**Acceptance.** (1) The proof is reachable via `node tests/e2e/run-e2e.mjs --filter=HARNESS-117` and registered so a fresh checkout can run it; (2) it fails on today's build on the right assertion and passes after the hook lands; (3) it covers both schools through the shared strike palette (`madchen-strike-*` and `jungen-strike-*`) and a real-target rite; (4) it asserts no browser errors (`tests/e2e/app-driver.mjs:708`) and leaves no second WebGL context in the same Chrome (one bout per driver); (5) it replaces, not sits beside, the outcome-agnostic branch in `tests/e2e/madchen-strike-cinematic.mjs:141–143`.

**Why it is one task.** Camera, beat and pixel assertions describe one stage contract; writing any of them alone lets a fake pass (DOM only, pixel-only bloom, or a camera that never returns). Its implementation pair is the stage wiring; this seat only files the proof contract.

**Not in this task.** The engine fixes for the target-proof fallback (H-03), the doctrine arithmetic (H-09) or the missing `lane-e-harness.md` (H-01) — those need their own owners.

## Confidence

- **High** on every "absent" claim: the greps, scans and directory listings above are reproducible from the cited paths; `tests/e2e/fleet-manifest.test.mjs` passed 3/3 on this snapshot (H-04, H-06, H-07, H-08, H-10).
- **High** on the missing Wave-116 report: directory listing plus five citations that name it (`docs/gamedev-team/wave-116/00-synthesis.md:15,45–47,65`; `docs/gamedev-team/README.md:99`; `tests/e2e/jungen-shadow-proof.mjs:587–588`).
- **Medium-high** on the E2E behaviour claims: read from script source, but the proofs were not executed here because they need headless Chrome. Unverified in this seat: whether `jungen-shadow-proof.mjs`, `madchen-strike-cinematic.mjs`, `madchen-blood-rites.mjs`, `madchen-arena-gameplay.mjs` and `arena-animation-truth.mjs` pass today on this machine; the header claim of `madchen-arena-gameplay.mjs`; and whether the CDP death at `tests/e2e/jungen-shadow-proof.mjs:585–588` reproduces.
- **Medium** on "the world camera can be read at all during a stage": the label-QA probe exists (`src/components/ImperiumWorld3DView.tsx:7197–7213`) and two proofs use it, but I did not observe it being called while a stage is open.
- **Confidence in the verdict: high.** The wave gate can be green with every finding above open; that is the core of this seat's answer.
- Gate reading (10:24 CET): `10-deepseek-harness.md` was `ok` (155 lines); unit PASS (283/283) and parity PASS; the overall wave was still FAIL only because seat 16's report was absent and seat 11 was under 150 lines. The gate output confirms this report's checks pass.
- Unit flake seen: in two of four gate runs `src/game/arenaAudio.test.ts` (28 cases) came back not ok under parallel load; the file passed alone and two other full gate runs were green. Re-run a lone red test before attributing it to a seat.

Only file written is this report. No app/tests/git changes.
