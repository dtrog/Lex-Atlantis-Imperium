# Wave 19 — Redteam + Testing Review

**Seat:** Redteam + Testing · **Task:** task-59 · **Date:** 2026-12-22 · **Scope:** post-Wave-18 build, review only
**Question:** how can we break the current build, and which missing test or P1 bug should the lead fix next?

## Verdict

**Do not call this build green.** The Wave-18 additions are additive and well pinned at the unit level — the four textures
have real provenance, real bytes and source-pin coverage — but redteaming the *wiring* around the Domus found one
deterministic P1 story-truth regression that every existing test passes straight through, and the known P1
(W2-DOMUS-GPU-01) still has a committed relaunch workaround in its only E2E. The four new textures were never seam-audited;
two of the used-axis seams classify as **marginal** under the team's own Wave-7 rules.

- **Fix next: RT-01 (P1, cheap, deterministic).** The Household Hub `Strike Spouse` / `Strike Heir` / `Beat Slave`
  buttons announce through `ceremonyForDiscipline`, whose `/backfired/i` test is false for the brawl engine's messages,
  so the Domus chamber says **"kneels … every ear is listening … HELD"** after the engine recorded a *beating*
  (`spouse_beater`, grievance +14, `abuseHousehold: true`). No unit or E2E test calls the real strike engine into the chamber.
- **Runner-up: RT-02 / W2-DOMUS-GPU-01 (P1, open).** `/tmp/lex-domus-restore.log` (07:32) fails at the 3rd chamber
  (line 407) on beat III; the committed script still relies on `driver.relaunchBrowser()` at line 441 between chamber 3
  and 4, so the Wave-13 "five rites in one Chrome session" acceptance is unmet. Root cause is not yet proven.
- **Also real but P2:** Wave-18 seams (RT-03), a stale "canvas 2D / 17th focused E2E" paragraph (RT-04), and
  load-marker-vs-surface test truth plus a material swap leak (RT-05). RT-06 is a related no-op-announcement gap.
- What is strong: the Wave-18 provenance/sha test, disposal unit tests, the outcome-builder tests for the *real*
  `disciplineSpouse` / `attemptAdultery` messages, and the E2E's persisted-state assertions. See "What is strong".

## Evidence inspected

| source | what was read / measured |
|---|---|
| `docs/gamedev-team/REPORT_TEMPLATE.md`, `wave-13/00-synthesis.md`, `LEARNINGS.md:156,169-195`, `README.md:41` | headings, W2-DOMUS-GPU-01 history, Wave 18 row (2,215 tests / 23 focused E2Es), seam-loop guard rails |
| `docs/gamedev-team/wave-7/03-texture-depth.md:66-100` | the team's seam metric definitions and pass/marginal/visible classes |
| `tests/e2e/domus-ceremonies.mjs` (561 lines) | five chambers, assertions, `waitForCondition` failure at :168-172, browser relaunch at :417-441 and re-seed |
| `tests/e2e/texture-pass.mjs` (146 lines) | marker poll :100, `transferSize > 50_000` :119, non-blank screenshot check, no seam/visibility check |
| `tests/e2e/onboarding-codex-handoff.mjs` (317 lines) | Domus anchor in-view checks, Milestones-menu test that only asserts the Tech Tree modal does not open |
| `src/components/DomusCeremony3D.tsx` (580 lines) | shared module renderer :41-48, cleanup :454-465 keeps it alive, beat clock `{one:0,two:2.4,three:4.8}`, `DONE_AT = 6.6` |
| `src/components/HouseholdHubPanel.tsx:118-200,406-412` | `brawl()` → `ceremonyForDiscipline` wiring, "Strike Spouse" / "Strike Heir" / "Beat Slave" buttons |
| `src/App.tsx:2788-2800,2894-2940,3082-3093` | office / adultery / spouse-discipline real handlers, `onDisciplineSlave` announcement |
| `src/game/domusCeremony.ts` (full), `src/game/domusCeremony.test.ts` (9 tests), `domusCeremonyWiring.test.ts` | outcome regex :187/:209, held copy :146-163, test inputs :104-163, wiring pins :8-28 |
| `src/game/familyLifeEngine.ts:587-656`, `src/game/spouseDynamics.ts:276-309,361-421`, `src/game/slaveEconomyEngine.ts:132-165` | real messages / outcomes behind the chambers |
| `src/components/world3d/worldTexturesWave18.ts`, `src/game/worldTexturePass.test.ts`, `src/components/ImperiumWorld3DView.tsx:1539-1565,6752-6810`, `docs/blender/generated_textures_manifest.json` | repeats :55/:67/:79, loader/callback order, material swaps, provenance |
| `src/components/scene3d/atmosphere.ts:60-74`, `disposeSceneResources.ts`, `threeDisposal.test.ts` | lost-context retire helper, shadow target disposal, renderer ownership |
| `/tmp/lex-domus-restore.log` (711 B, 07:32), `/tmp/lex-domus-mem.log` (1,242 B, 07:46) | failure trace; `EXIT=0`, `"ok": true` quiet-run summary (office / dose / adultery / discipline) |

**Cheap commands actually run (read-only):**

1. `./node_modules/.bin/tsx --test src/game/worldTexturePass.test.ts` → **3 pass / 0 fail** (all three Wave-18 tests).
2. `./node_modules/.bin/tsx --test src/game/threeDisposal.test.ts src/game/progressionGuideLayers.test.ts` → **10 pass / 0 fail** (670 ms).
3. `/tmp/w19repro.ts` via `tsx` — real `createInitialCampaign` + `brawlHouseholdMember` + `ceremonyForDiscipline` + `domusCeremonyCopy`; see RT-01.
4. Seam measurement: `sips` converted the four `public/textures/*.jpg` to 24-bit 1024² BMP in `/tmp/w19seam/`; a pure-Python
   luma/RGB audit implemented the Wave-7 definitions (wrap line pair, interior adjacent-line mean and p95, luma step/p95).
5. Static greps: 23 standalone focused E2E scripts under `tests/e2e/`; `grep -c` gives **2,142 `test(` occurrences in 209
   `src/game/*.test.ts`** (a static count, not a run — not a substitute for the claimed 2,215).
6. `git status --short` (96 changed/untracked entries before this report) and file listings only; no repo-mutating git command.

**Unit tests seen green in this session (13/13, `--test-reporter=spec`):**

- Wave 18 — `Wave 18 declares four more distinct world texture sheets with safe marker pairs`;
  `each Wave 18 texture is a real JPEG matching its provenance entry`;
  `the world view loads and cleans all four Wave-18 surfaces through the shared loader`.
- Disposal — `disposeSceneResources releases scene geometries, materials and textures exactly once`;
  `disposeSceneResources walks nested groups and material arrays`; `disposeSceneResources releases the shadow target of a shadow-casting light`;
  `retireLostCinematicRenderer disposes a lost context and keeps a live one`.
- Progression guide — `first_research opens the tech tree only for an Archivist office holder`;
  `first_research keeps its done state but never auto-opens the tech tree for a Citizen`;
  `a Domus with an eligible daughter invites her to the Atlantis Mädchen`; `an enrolled daughter between drills shows the Mädchen drilling step`;
  `a graduate is not sent back to the camps; the Domus Hub takes the next step`; `the no-heir Domus step is unchanged and has no anchor`.

**Seam audit detail (Wave-7 definitions; 1024² sheets; 0–255; wrap ΔRGB vs interior adjacent-line mean/p95):**

| sheet | repeat | axis | wrap ΔRGB | interior mean | interior p95 | ratio | luma step / p95 | class |
|---|---|---:|---:|---:|---:|---:|---:|---|
| asylum_mindweb_mosaic | 1 × 1 | x | 15.9 | 16.2 | 20.9 | 0.98 | 0.43 / 4.39 | pass |
| asylum_mindweb_mosaic | 1 × 1 | y | 41.8 | 16.7 | 22.7 | 2.51 | 7.64 / 5.18 | visible (y unused) |
| chancery_veil_velvet | 1.6 × 1 | x | 12.7 | 8.1 | 11.7 | 1.56 | 5.71 / 2.76 | **marginal (used)** |
| chancery_veil_velvet | 1.6 × 1 | y | 13.9 | 7.3 | 9.0 | 1.92 | 0.41 / 1.14 | visible (y unused) |
| madchen_drill_floor | 1.3 × 1 | x | 26.7 | 18.5 | 27.7 | 1.44 | 17.56 / 13.78 | **marginal (used)** |
| madchen_drill_floor | 1.3 × 1 | y | 49.4 | 18.2 | 26.9 | 2.71 | 36.11 / 15.27 | visible (y unused) |
| palace_porphyry | 2 × 1 | x | 14.5 | 17.7 | 26.0 | 0.82 | 3.21 / 13.02 | pass |
| palace_porphyry | 2 × 1 | y | 16.7 | 17.0 | 24.9 | 0.98 | 0.92 / 10.41 | pass |

Class rule copied from `docs/gamedev-team/wave-7/03-texture-depth.md:79-80`: pass = wrap ≤ p95 and ratio ≤ 1.10;
marginal = wrap ≤ 1.5 × p95; visible = wrap > 1.5 × p95. "used" = the wrap falls inside the mesh at the shipped repeat.

**Not run (by instruction):** Chrome, any E2E, full `npm test`, `npm run lint`, `npm run build`. No number below is presented
as a fresh full-suite or E2E result.

## Findings

| ID | severity | evidence | impact / repro | recommended fix |
|---|---|---|---|---|
| RT-01 | **P1** | `HouseholdHubPanel.tsx:139-154` passes `message: res.message` from `brawlHouseholdMember` into `ceremonyForDiscipline`; the hub buttons are at `:406-412`. Engine messages: `familyLifeEngine.ts:620` "You struck your spouse. The household went silent.", `:640` "You struck …", `:656` "You beat …". `domusCeremony.ts:209` maps `/backfired/i` false → `outcome: 'held'`; held copy `:150-163` is "The Lesson" / "Every ear is listening" / "… kneels. The lesson is entered in the ledger of the house." Tests never execute this: `domusCeremony.test.ts:104-163` feeds hand-written engine strings, `domusCeremonyWiring.test.ts:8-28` only pins source text. | Verified with the real engine in `/tmp/w19repro.ts` (spouse, `ok:true`): engine says "You struck your spouse. The household went silent.", records deed `spouse_beater`, grievance +14, `abuseHousehold: true` (`familyLifeEngine.ts:598,613-619`; briefing at `:617` "The household heard the blow. … will not forget it.") — the chamber then stages title "The Lesson", secondary "Every ear is listening", beat III "Livia Corvus kneels. The lesson is entered in the ledger of the house.", ledger `DISCIPLINE=HELD`. This is the always-visible Household Hub path (`PolityView.tsx:3853`), independent of office/stage; W16 story-truth regresses here. | Give strikes their own outcome/copy (e.g. `outcome: 'struck'` or `ceremonyForStrike`) that says a blow was struck, names the deed brand, and never says "kneels"/"HELD"; do not derive truth from a regex over free text — have callers pass an explicit outcome from the engine result. Add a unit test that calls the real `brawlHouseholdMember` for spouse/heir/slave → builder → copy, asserting no "kneels", no "HELD", no "Every ear is listening". |
| RT-02 | **P1 (open, known W2-DOMUS-GPU-01)** | `/tmp/lex-domus-restore.log`: `Adultery: the chamber never reached beat III (after 9000ms) [lastErr: CDP call timed out after 15000ms: Runtime.evaluate]`, stack `domus-ceremonies.mjs:168:3` ← `:407:20` (the 3rd chamber). `domus-ceremonies.mjs:168-172` waits for `data-phase="three"` 9000 ms; `:417-441` then calls `driver.relaunchBrowser()` with the comment "The fourth WebGL chamber in a single headless macOS page wedges the GPU process". `DomusCeremony3D.tsx:41-48` keeps a module-level `sharedRenderer`; cleanup `:454-465` deliberately does not dispose it; `atmosphere.ts:66-74` only retires a renderer whose context is *already* lost, checked on the *next* mount. Other cinematic owners: `DeedCinematic3D.tsx:28-34` (own shared renderer), `EugenicsExperiment3D.tsx:136` (new per mount). `/tmp/lex-domus-mem.log` (07:46) shows `"ok": true`, EXIT=0 after a quiet run. | The Domus E2E can fail mid-flow on a loaded machine at the 3rd/4th chamber; the pass log does not close the bug because the script relaunches Chrome after chamber 3 (line 441) and re-seeds via Quick Resume — five rites in one session remain unverified. A player who opens several rite chambers in one page stays on the shared renderer. | Lifecycle fix: stop sharing one long-lived renderer across mounts — one owner per mount or a single managed renderer with explicit `dispose()`/`forceContextLoss()` on unmount and a fresh renderer on the next mount; then delete the `relaunchBrowser()` block and require all five rites in one Chrome session, with per-beat frame counters written to the log. Do not mark closed on the strength of the quiet-run pass. |
| RT-03 | **P2** | Wave-7 method re-applied to the four W18 sheets (1024², 0–255; wrap ΔRGB vs interior adjacent-line mean/p95). Used axes: chancery x (repeat `[1.6, 1]`, `worldTexturesWave18.ts:55`) wrap 12.7 / mean 8.1 / p95 11.7 → ratio 1.56, luma step 5.71 vs p95 2.76 (2.07×) → **marginal**; Mädchen x (`:67`, `[1.3, 1]`) wrap 26.7 / mean 18.5 / p95 27.7 → ratio 1.44, luma 17.56 vs 13.78 → **marginal**; Palatium x (`:79`, `[2, 1]`) wrap 14.5 / mean 17.7 / p95 26.0 → **pass**; Asylum x (`:43`, `[1, 1]`) wrap 15.9 / 16.2 / 20.9 → **pass**. Sheet y-axes classify **visible** for chancery (1.54× p95) and Mädchen (1.84× p95) but `repeat[1] = 1` today. `docs/blender/texture_seams_manifest.json` has no Wave-18 entry; `worldTexturePass.test.ts:26-111` checks keys, bytes, SHA, repeat range and source pins only; `texture-pass.mjs` checks markers, transfer size and a non-blank screenshot. | Repeat > 1 puts the x wrap seam inside the visible surface (Chancery back wall, Mädchen yard floor) at shipped values; by the team's own Wave-7 classes both are marginal (arena_sand was rejected for a visible y seam). A future repeat increase on y would surface a visible band. No test would catch a regression in either. | Record Wave-18 rows in the seam manifest (or a Wave-19 audit file) with the per-axis wrap/mean/p95 numbers; add a cheap unit test over the JPEGs (edge-line diff vs interior p95 thresholds, or a committed precomputed fixture) plus a guard comment "never wrap y"; take a live screenshot of the Chancery wall at 1.6× repeat before shipping. |
| RT-04 | **P2** | `docs/civic-art-direction.md:339` still describes `DomusCeremony3D` as "(canvas 2D)", says `domus-ceremonies.mjs` "is the 17th focused E2E (2,173 unit tests)", and "The Atlantis Mädchen … dedicated animated pass is queued." The same file's later sections document the Ink Stage Kit 3D stage, and `README.md:41` says **2,215 tests / 23 focused E2Es** with the Mädchen Yard landed. | A reader of the "Documentation" Codex gets the wrong rendering stack and wrong test counts; `docs 184` count is not a truth guarantee. | Rewrite the Wave-12 paragraph as historical ("first canvas prototype; superseded by the Ink Stage Kit") or refresh its parenthetical numbers; no code change needed. |
| RT-05 | **P2** | `ImperiumWorld3DView.tsx:1539-1565`: `onReady(texture)` runs first, then `setAttribute(spec.attr, '1')` on the container — the marker fires on load success, not on a successful mesh swap. `:6778-6791` assign `chanceryBackWall.material = velvetMat` / `madchenYardFloor.material = drillMat` but never dispose the flat material they replace; `disposeSceneResources` walks the scene and cannot see the orphaned material. `texture-pass.mjs:100-121` accepts marker = 1 + `transferSize > 50_000` + non-blank canvas. | A future rename or conditional creation of one of the four target meshes would silently drop the texture while all four markers, the wire-size assertion and the non-blank check stay green. Each world mount also leaks four replaced materials. No fallback-path E2E (abort a texture request → flat surface remains) exists. | In `loadWorldTexture`, capture the previous material and `dispose()` it after the swap; expose a tiny DOM/`dataset` proof that the swap ran (material name or surface id set from inside the callback, marker only then); add a unit test that the marker is not set when `onReady` is skipped, and an E2E fallback branch (route-abort one `.jpg`, expect `fallbackAttr`, flat surface, no load marker). |
| RT-06 | **P2** | `App.tsx:3082-3093`: `onDisciplineSlave` announces `ceremonyForDiscipline({... detail: 'the lash — harder labour' …})` with **no `message` and no `roll`**; `domusCeremony.ts:204-209` defaults to `held`; `slaveEconomyEngine.ts:141-165` is a pure state map returning the same slave when `workRate >= 100` (harder) or rations already `reduced`, with no roll/backfire at all. | Clicking "work harder" on a maxed slave stages the full three-beat "The Lesson / Every ear is listening / kneels" chamber for a no-op; no LUCK CHECK row appears. Not exercised by `domusCeremonyWiring.test.ts` (only the call shape is pinned). | Announce only when the slave state actually changed; pass a truthful outcome/message (or a dedicated slave-punishment copy) instead of letting the default stand in; add a unit test for the maxed-slave no-op. |

**RT-01 — minimal repro (verified with the real engine, not a hand-written message):**

```
$ ./node_modules/.bin/tsx /tmp/w19repro.ts          # real createInitialCampaign → brawlHouseholdMember(spouse) → ceremonyForDiscipline → domusCeremonyCopy
engineMessage : "You struck your spouse. The household went silent."     (ok: true)
deed          : "spouse_beater"                                            (grievance +14, abuseHousehold: true — familyLifeEngine.ts:598,613-619)
outcome       : "held"                                                     (domusCeremony.ts:209, /backfired/i is false)
title / second: "The Lesson" / "Every ear is listening"
beat III      : "Livia Corvus kneels. The lesson is entered in the ledger of the house."
ledger        : DISCIPLINE=HELD
```

**How to tell RT-01 from a code-reading-only guess:** a second one-line `tsx -e` probe fed `disciplineSpouse`'s held
message text (`The household is brought to heel — Livia Corvus's grievance eases.`) into the same builder and got the same
`held` outcome — correctly, because that engine really did land the lesson. The defect is not the regex; it is that two
semantically opposite engines share one binary and the brawl branch has no test that runs the real engine into the chamber.

**Break attempts that held (do not "fix" these):**

- `ceremonyForAdultery` vs the real `attemptAdultery` messages: caught message `:421` "Your adultery has been discovered."
  → `caught`; hidden message → `hidden`. Both tested in `domusCeremony.test.ts:104-163`. Correct.
- `ceremonyForDiscipline` vs real `disciplineSpouse` messages (`spouseDynamics.ts:300-302`): backfire string contains
  "backfired", held string does not → `backfired` / `held`. Correct; this is the path the Domus E2E exercises.
- `disposeSceneResources` double-dispose and nested/material-array traversal: 4/4 disposal tests pass.
- `retireLostCinematicRenderer` keeps a live renderer and retires a lost one: unit-tested. Not the cause of RT-02 by itself.
- Announcer when `window` is absent: no-op guarded; subscriber cleanup tested (`domusCeremony.test.ts:213`).
- Copy default-blank guard: all four rites produce non-empty titles/subtitles/beats/ledger rows (`domusCeremony.test.ts:198-209`).
- Wave-18 provenance: byte size, JPEG magic and sha256 equal to the manifest block; 3/3 tests pass on the current tree.
- `onboarding-codex-handoff.mjs` in-view geometry assertions (heir card, hub, CTA) and clean-console assertion are real
  layout checks, not text-only. Not re-run here.

**What is strong (do not regress):**

- `src/game/worldTexturePass.test.ts` (3/3 pass): four distinct keys, non-clobbering attrs, URL/format rules, file size
  > 50,000 B, JPEG magic, sha256 equal to `generated_textures_manifest.json` Wave-18 block, provider pinned to `google-sub`,
  placement coverage and source pins. It is a real provenance gate — it simply does not test *seams* or *visible placement*.
- `threeDisposal.test.ts` + `progressionGuideLayers.test.ts` (10/10 pass): shared geometry/material/texture dispose-once,
  nested groups and material arrays, shadow render target released, lost-context renderer retired. The disposal helper is
  sound; RT-02 is about *ownership timing* of the shared renderer, not about this helper.
- `domusCeremony.test.ts` (9 tests): four rites × three beats, caught/hidden and backfired/held copy, target/instrument
  names, office ledger, no-blank defaults, announcer no-op. The regex mapping is correct for the *discipline* engine —
  `spouseDynamics.ts:300-302` literally contains `backfired` / `brought to heel`, `:421` `discovered` — which is exactly why
  RT-01 is a wiring gap rather than a copy bug.
- `domus-ceremonies.mjs` asserts persisted state, not only pixels: office `legifer`, `"−110 DA"`, Soma addiction 14,
  caught-affair cycle 2 / grievance 40 / deed `adultery`, discipline `BACKFIRED` with `LUCK CHECK 15 / 100`, grievance 18,
  `disciplineBackfires 1`, Quick Resume path. `onboarding-codex-handoff.mjs` checks real in-view geometry of the heir card,
  hub and CTA, and a clean console.
- `DomusCeremony3D.tsx` beat clock fires one cue per beat with a StrictMode re-arm guard
  (`if (cueRef.current.fired.has(beat)) return;`) — tested in `domusCeremonyWiring.test.ts:56-63`.

## Wave-2 task

**W2-DOMUS-STRIKE-TRUTH-01 — make the Household Hub strikes narrate what the engine actually did.**

- **Goal.** A click on `Strike Spouse` / `Strike Heir` / `Beat Slave` (and the App `onDisciplineSlave` path) must never
  stage a "held lesson / kneels" chamber for a strike or a no-op. Strike outcomes get their own truth-true copy (a blow
  was struck; deed brand recorded; no "Every ear is listening", no "HELD", no "kneels"); `held`/`backfired` remain reserved
  for the `disciplineSpouse` roll path; the outcome is carried explicitly from the engine result, not inferred by regex.
- **Files.** `src/game/domusCeremony.ts` (outcome type/copy/builders), `src/game/domusCeremony.test.ts`,
  `src/game/domusCeremonyWiring.test.ts`, `src/components/HouseholdHubPanel.tsx:139-154`, `src/App.tsx:3082-3093`
  (`domusCeremonyWiring.test.ts` already pins the call shape and carries the slave-path pins at `:25-27`).
- **Acceptance.** `./node_modules/.bin/tsx --test src/game/domusCeremony.test.ts src/game/domusCeremonyWiring.test.ts
  src/game/familyLifeEngine.test.ts` passes; a new test calls the real `brawlHouseholdMember` (spouse, and heir/slave
  fixtures) → builder → `domusCeremonyCopy` and asserts the copy contains no `kneels`, no `HELD`, no `Every ear is
  listening`, and that the ledger names the strike/deed; a new test asserts `ceremonyForDiscipline` still maps the real
  `disciplineSpouse` backfire message (`spouseDynamics.ts:300-302`) to `backfired`; the maxed-slave no-op does not
  announce. No Chrome run required for this task.
- **Out of scope.** Changing brawl/discipline balance numbers, stats or gating; E2E/Chrome runs; renderer/GPU work
  (RT-02 stays with W2-DOMUS-GPU-01); Wave-18 textures; any softening or age-gate overlay.
- **Why this before W2-DOMUS-GPU-01.** RT-01 is deterministic on every machine, lives on an always-visible Household Hub
  button, and its acceptance can run as pure `tsx --test` without Chrome — exactly the cheap unit work this wave allows.
  The GPU task needs quiet E2E time the lead controls and its root cause is still unproven.
- **Runner-up.** **W2-DOMUS-GPU-01** — one renderer lifecycle per chamber, delete `domus-ceremonies.mjs:417-441`
  `relaunchBrowser()` block, require five rites in one Chrome session with a per-beat frame log. Higher environmental
  risk, root cause not yet proven, needs quiet-run E2E time the lead controls.

## Confidence

**High:** RT-01 (real-engine repro in `/tmp/w19repro.ts`; code paths and test gaps read directly); RT-04 (quoted lines vs
README row); the unit-test counts I ran (3/3, 10/10); the RT-02 log/stack citations and the existence of the relaunch
workaround at `domus-ceremonies.mjs:441`.

**Unverified / caveats:**

- No Chrome, no E2E, no full `npm test`, no lint/build was run by this seat. The headline 2,215 tests / 23 focused E2Es /
  docs 184 are taken from `LEARNINGS.md`/`README.md`, and my static `grep -c` of `test(` is 2,142 occurrences across 209
  files — a different kind of count, not a contradiction.
- `/tmp/w19repro.ts` built its campaign by mirroring the `familyLifeEngine.test.ts:26-68` helper
  (`vetting_agent`, `vetting.completed`, unlocked offices). Only the spouse branch returned `ok: true`; my stub campaign
  had no heirs or slaves, so heir/slave returned `ok:false` ("No heir to strike." / "No slave to beat."). Their message
  strings (`familyLifeEngine.ts:640,656`) were read, not executed; the `ok:true` heir/slave ceremony path is inferred.
- Wave-18 seam numbers come from BMPs produced by `sips` and a pure-Python re-implementation of the Wave-7 definitions;
  the original `seam_audit.py` is not in the repo. Treat the numbers as comparable in method, not bit-identical.
- The root cause of the Domus GPU stall is not established here; `/tmp/lex-domus-mem.log` (07:46) is a passing quiet run
  and does not close it. Chrome process state at log time is unknown.
- The `transferSize > 50_000` assertion depends on the resource not being served from memory cache; cache behaviour was
  not tested. The E2E proof of texture visibility is not asserted beyond a non-blank frame.
- I did not inspect the other Wave-19 seats' reports, so cross-report contradictions are not checked.

**Footer.** The only file this seat wrote is this report:
`docs/gamedev-team/wave-19/01-redteam-and-testing.md`. No application code, test, other doc, or git state was changed.
Scratch artifacts existed only in `/tmp` (`/tmp/w19seam/*.bmp`, `/tmp/w19repro.ts`).
