# Programmer Review

Wave 216 · Programmer (seat 08) · review only · HEAD `5c90f73`

## Verdict

**Conditional pass — grade B−.** The engine layer is still sound — `tsc --noEmit` exits 0 (1.23 s), the full unit fleet is 318/318 in 34.76 s, and the engines stay pure, immutable and bounded — and Waves 207–215 added no new structural debt. But Wave 211's “shared” Zersetzung cap is still two counters: a slipped Junge attempt is counted by the school gate (`zersetzungResolver.ts:372-402`) and not by the office's count line or refusal (`propagandaEngine.ts:172-180`), so after a slip the panel still reads `Strikes this cycle: 0/2 — 2 left this cycle.` while two office strikes can still land — three attempts on one target in one cycle (P1). The Wave 206 lifecycle debt (`ImperiumWorld3DView.tsx`, 11,381 lines, unchanged) stays open, and the only renderer budget proof asserts non-zero telemetry rather than a threshold.

- **Green:** typecheck exit 0, full fleet 318/318, focused cap + digest tests 9/9, and the 207–215 diff touches nine `src/` files (three source, six test) with no change to the 3D view.
- **P1 to fix first:** F-01 — the slipped Junge attempt is missing from the office count and refusal, so the shared cap can be exceeded.
- **Carried:** F-03/F-04 are unchanged since Wave 206; F-05 is the test-truth note on the renderer budget proof.

## Evidence inspected

Tree: HEAD `5c90f730aeb5cfaa68e80d2c32d59b7930fe696b` (parent `49499a9`), reviewed from the repo root. `git status --short` is not clean, but every change is a lead edit outside `src/`: `.agents/skills/lex-gamedev-team/SKILL.md`, `docs/gamedev-team/ELICITATION-CADENCE.md`, `docs/gamedev-team/REPORT_TEMPLATE.md`, the new `.agents/skills/lex-gamedev-team/seats/`, and the untracked `docs/gamedev-team/wave-216/`. Nothing under `src/` is modified. All measurements below were re-run in this session.

### Commands and measured results

- `./node_modules/.bin/tsc --noEmit` → EXIT 0 (1.23 s).
- `./node_modules/.bin/tsx --test src/game/zersetzungSymmetricCap211.test.ts src/game/jungenDigest208.test.ts` → 2 files, 9 cases (6 + 3), 0 fail, 194 ms.
- `./node_modules/.bin/tsx --test src/game/*.test.ts` → tests 318, pass 318, fail 0, 34.76 s.
- `git diff 49499a9..HEAD --stat -- src/` → 9 files changed, +407/−65: `CycleLedgerDigest.tsx`, `jungenEngine.ts`, `zersetzungResolver.ts` plus six `*.test.ts` files. `src/components/ImperiumWorld3DView.tsx` is not among them.
- `git diff 49499a9..HEAD --name-only -- src/` → those nine paths, no others; no other `src/` change is committed.
- `wc -l`: `ImperiumWorld3DView.tsx` 11,381 · `App.tsx` 5,812 · `server.ts` 2,867 · `saveSystem.ts` 2,532 · `jungenEngine.ts` 1,440 · `zersetzungResolver.ts` 816 · `propagandaEngine.ts` 731 · `imperatorCull.ts` 484 · `imperatorReplenish.ts` 375 · `imperiumPopulation.ts` 247.
- `grep -cE 'pickableObjects\s*=|pickableObjects\.push' src/components/ImperiumWorld3DView.tsx` → 11; `grep -rn 'dispose()' src/components/ | wc -l` → 228; `addEventListener` 10 vs `removeEventListener` 10; `useEffect(` 11.
- Fleet: 318 `src/game/*.test.ts` files, 118 `tests/e2e/*.mjs`; `package.json` scripts `lint` = `tsc --noEmit`, `test` = `tsx --test src/game/*.test.ts`; no `test:parity` script and no `scripts/*parity*` file.
- Two throwaway probes outside the repo (no repo writes) were re-run with `./node_modules/.bin/tsx`: `/tmp/prog216_probe2.ts` and `/tmp/prog216_probe.ts`; their exact output is quoted under Findings.

### Source and docs read

- `jungenEngine.ts:1130-1440` (victim pick, commit, seizure headline, digest notes).
- `zersetzungResolver.ts:372-402,493-760` (attempts helper, gate, operation record shape).
- `propagandaEngine.ts:164-220,525-545,669` (office count helper, count line, refusal, ledger bound).
- `ImperiumWorld3DView.tsx:1795-1830,8550-8660,8960-8995,9040-9060,9685-9700,9760-9865` (renderer setup, input, telemetry, loop, teardown).
- `src/game/zersetzungSymmetricCap211.test.ts`, `src/game/jungenDigest208.test.ts`, `tests/e2e/world-perf-budget.mjs:100-170`, `CycleLedgerDigest.tsx:133-137`.
- `docs/gamedev-team/REPORT_TEMPLATE.md`, `wave-206/08-programmer.md`, `wave-206/00-synthesis.md`, `wave-215/00-synthesis.md`, the README rows for waves 206–215, the LEARNINGS tail (waves 206–215), `docs/gamedev-team/wave-7/02-perf-budget.md`.
- The polities' count-line consumers: `PolityView.tsx:3519` (agent), `:5266` (heir), `:5706` (slave), all calling `zersetzungStrikeCountLine`.

## What closed since Wave 206 (checked; not re-reported)

- **Wave 207 · W2-RT-206-01, mirror archive.** `commitSeizureVictim` now calls `consumeSentient(state, victim.id, 'spouse', cause)` and records the asylum only for a spouse (`state.dynasty?.spouseAgentId === victim.id`, `jungenEngine.ts:1237`). Every other citizen — sworn, 50+, stranger — goes through `recordRemains`, removal from `autonomousAgents` and the asylum record (`:1243-1245`). The old bond-affinity penalty and its `computeBondStatus` import are gone; `isInvestedCitizen` (`:1152`) is still used by victim selection (`:1130`).
- **Wave 208 · the digest note** (`jungenSeizureDigestNotes`, `jungenEngine.ts:1380-1390`) is appended to `buildCycleDigest` through `CycleLedgerDigest.tsx:135-137`.
- **Waves 209–210 · browser proofs** of the digest note and the stranger fallback.
- **Wave 211 · symmetric cap helper:** `zersetzungAttemptsThisCycle` counts ledger records plus slipped Junge ops; `src/game/zersetzungSymmetricCap211.test.ts` adds 6 cases.
- **Waves 212–215 · browser proofs** of the shared cap; the latest is `tests/e2e/zersetzung-office-closed-by-junge-proof.mjs`, which proves a 2/2 read, a refusal and a reopen from two landed ledger records.
- **Unchanged debt:** none of these waves touched `src/components/ImperiumWorld3DView.tsx` (the diff lists `CycleLedgerDigest.tsx`, `jungenEngine.ts`, `zersetzungResolver.ts` and six test files), so W2-PROG-206-01 is still open.

## What is strong (keep)

- Engines remain plain TypeScript returning new state by spread; no timers, DOM listeners or WebGL handles in the engine layer. `resolveZersetzung` rolls from a seeded hash (`zersetzungResolver.ts:558-560`), so the same save resolves the same way.
- One raycaster (`ImperiumWorld3DView.tsx:8556`), one pointer listener set (`:8654-8656` added, `:9769-9771` removed), balanced listener adds/removes across the file (10/10) and a cancelled rAF (`:9767`).
- Both click paths share the ≥5 px drag guard (`:8596`, `:8628`) before raycasting, so a camera drag cannot select a pickable by accident.
- Renderer telemetry is published at most ~1/s (`:8972-8983`, called from `:9691-9695`), never per frame; the software-GL path caps `setPixelRatio` at 0.75 (`:1818`), disables antialias (`:1806`), tone mapping (`:1820`) and shadows (`:1823`), and schedules the next frame through a measured cooldown (`:9043-9065`).
- Zersetzung ledgers stay bounded: `ZERSETZUNG_LOG_LIMIT = 40` (`propagandaEngine.ts:26`), `ZERSETZUNG_LEDGER_VISIBLE = 8` (`:235`); the cap constant stays `ZERSETZUNG_TARGET_CYCLE_CAP = 2` (`:166`).
- Full typecheck and fleet are green after the 207–215 diff (commands above); the diff is small and has no 3D component in it.

## Technical truth at a glance

- **Input.** One `THREE.Raycaster` (`ImperiumWorld3DView.tsx:8556`) and one shared `pointer`; `pointerdown`, `click`, `dblclick` sit on `renderer.domElement` (`:8654-8656`) and are removed in the same order (`:9769-9771`). Both click paths reject a drag of ≥5 px (`:8596`, `:8628`) before a recursive `intersectObjects(runtime.pickableObjects, true)` (`:8600`, `:8632`), then fall back to a non-recursive ground raycast (`:8618`, `:8647`). Key listeners on `window` are paired (`:9772-9774`); 11 `useEffect` hooks exist in the component.
- **Perf.** No fresh frame-time, draw-call or memory sample this review (see Unverified). Code truth: `publishWorldPerfTelemetry` (`:8972-8983`) reads `renderer.info` and writes the seven `data-world-*` attributes at most once per 1000 ms from the animate loop (`:9691-9695`), never per frame. Telemetry is a sensor with no ceiling (F-05); the last recorded baseline is Wave 7's 7,508 draw calls / 214,841 triangles at overview (`docs/gamedev-team/wave-7/02-perf-budget.md:10`).
- **Architecture.** The engine layer stays pure and deterministic; ledgers are bounded; the one monolith is still `ImperiumWorld3DView.tsx` (11,381 lines) owning input, raycast, rAF, pickable list and teardown (F-03/F-04); `server.ts` remains the one-file Express server (2,867 lines). No new lifecycle or disposal debt arrived in 207–215.

## Findings

| ID | Severity | Evidence (file:line or command output) | Impact / repro | Recommended fix |
| :--- | :---: | :--- | :--- | :--- |
| F-01 | P1 | `zersetzungResolver.ts:372-402` counts ledger records **plus** slipped Junge ops (`op.success === false`); `propagandaEngine.ts:172-180` counts the ledger only, and the count line `:204-215` and refusal `:536-543` read that helper. `tsx /tmp/prog216_probe2.ts` → `slip outcome: false attempts 1 office ledger 0`; `office count line: Strikes this cycle: 0/2 — 2 left this cycle.`; then `strike1 true strike2 true ... school attempts now 3`. `zersetzungSymmetricCap211.test.ts:137-149` asserts both office strikes `ok` after a slip. | After one slipped Junge attempt (spends the school's attempt) the Coerce & Crime count still shows 0/2 and two office strikes both succeed → 3 attempts on one target in a cycle. Wave 211's own test name says a slip spends one of two attempts, but the office never sees it. | Count slipped Junge attempts in the office helper (same loop as `zersetzungAttemptsThisCycle`) or have the office count/refusal call `zersetzungAttemptsThisCycle`; update the `:137-149` case to expect 1/2 after the slip, one office strike allowed, the next refused, and add the reverse order. |
| F-02 | P2 | `jungenEngine.ts:1380-1390` appends `the Mirror has archived the bond.` to every `The shadow took him:` headline of the cycle; the headline is written at `:1352` for all victim kinds, and only a spouse bond is archived (`:1237`), everyone else takes the stranger path (`:1243-1245`). Probe: `tsx /tmp/prog216_probe.ts` → `The shadow took him: Octavius Vex breaks Livia Silva — the Mirror has archived the bond.` with affinity 10, `spouseAgentId` null, `citizens left: []`. `jungenDigest208.test.ts:80` pins the wording. | False story text for a stranger or any non-spouse victim; Wave 210's stranger fallback makes this a live path, so a digest claims an archived bond that never existed. | Append the bond sentence only when `state.dynasty?.spouseAgentId === victim.id` (flag on the chronicle entry, or a distinct headline prefix); otherwise use neutral wording such as “the Mirror has archived the name.”; add a stranger case. |
| F-03 | P2 | `ImperiumWorld3DView.tsx` 11,381 lines (`wc -l`); owns the raycaster `:8556`, pointer listener `:8654`, rAF `:9050`, and teardown `:9767-9861`; 11 `useEffect` hooks; 228 `dispose()` call sites across `src/components/`. Not touched by 207–215 (`git diff` stat above). | One React component owns input, the render loop, the pickable registry and disposal; no single teardown owner, so a subsystem added without its matching `dispose()` leaks silently and there is no seam for tests. Carry of Wave 206 F-01. | Carry W2-PROG-206-01: extract a plain-TS `world3d` runtime lifecycle (input register/unregister, rAF, dispose) owned by the view. |
| F-04 | P2 | `pickableObjects` fully reassigned at `:3599,3704,4267,5261,5963,6025,6552,6980,7069,7150,8358` (grep count 11); recursive `intersectObjects(runtime.pickableObjects, true)` at `:8600,8632`. | Each phase allocates a new raycast target list and the recursive intersection re-traverses it; the growing population/civic engines are exactly what changes the set. Carry of Wave 206 F-02. | An add/remove pickable registry with a stable array the raycaster reads each frame. |
| F-05 | P2 | `tests/e2e/world-perf-budget.mjs:130-149` asserts only fresh timestamps and finite/non-zero draw calls, triangles, geometries, textures; there is no threshold. The last recorded figure is Wave 7's `7,508 draw calls / 214,841 triangles` at overview (`docs/gamedev-team/wave-7/02-perf-budget.md:10`). | The “budget proof” passes even if draw calls double: perf has no regression gate, and the baseline numbers are many waves stale. | Add per-landmark ceilings with margin to the script or manifest (e.g. baseline × 1.2) and fail on exceed; run focused so SwiftShader cannot mask it. |

### F-01 in detail — the two counters

`zersetzungAttemptsThisCycle(campaign, targetId, cycle)` (`zersetzungResolver.ts:372-402`) is the school's gate. It first counts ledger records whose `finiteCycle(r.cycle)` is the round and whose `targetId` matches, then walks every heir's `jungen.operations` and adds any op with `kind === 'strike'`, `method === 'zersetzung'`, the same `targetId`, the same cycle and `success === false` (`:391-397`). `resolveZersetzung` reads it at `:530-531` and refuses when `attemptsBefore >= ZERSETZUNG_TARGET_CYCLE_CAP`.

The office's helper, `zersetzungOfficeStrikesThisCycle` (`propagandaEngine.ts:172-180`), filters `(r) => r.cycle === campaign.cycle && r.targetId === targetId && r.targetKind === targetKind` — ledger records only. `zersetzungStrikeCountLine` (`:204-215`) computes `left = cap − strikes` for the pre-click readout and `applyZersetzung` (`:536-543`) refuses from the same number. A slip never writes a ledger record (`zersetzungSymmetricCap211.test.ts:143` asserts `zersetzungRecords.length === 0`), so the office never sees it. The count line is printed in three places: `PolityView.tsx:3519` (agent), `:5266` (heir), `:5706` (slave).

Exact probe output:

```
$ ./node_modules/.bin/tsx /tmp/prog216_probe2.ts
enroll true
slip outcome: false attempts 1 office ledger 0
office count line: Strikes this cycle: 0/2 — 2 left this cycle.
office after slip -> strike1 true strike2 true records 2 school attempts now 3
```

The slip is a real path: `resolveZersetzung` with `unit: 0.99` returns `ok: true` with `outcome.success: false`, adds no ledger record and leaves `zersetzungAttemptsThisCycle` at 1 (`zersetzungSymmetricCap211.test.ts:139-146`). The Wave 211 test then calls `applyZersetzung` twice and asserts both `ok === true` (`:144-147`) — the suite encodes the hole. Any fix must read the same count on both sides. The only shape difference is `targetKind`: a slipped Junge op carries `targetId` but no `targetKind` (the record written at `zersetzungResolver.ts:721-735` has `id/targetId/targetName/cycle/success/darknessDelta/heatDelta/method/detail`), so the office helper should add the same slip loop rather than compare kinds. The reverse order has the same shape: a landed office strike then a slip leaves the office helper at 1/2 while the school has already spent 2.

### F-02 in detail — a bond that never existed

`jungenSeizureDigestNotes` (`jungenEngine.ts:1380-1390`) keeps chronicle entries whose cycle is the current one and whose headline starts with `The shadow took him:` and pushes `${entry.headline} — the Mirror has archived the bond.` The headline is written in `checkJungenShadowSeizure` at `:1352`: ``The shadow took him: ${junge.name} breaks ${victim.name}`` — used for every victim kind selected by `pickJungenSeizureVictim` (`:1166-1182`: gang brother → invested citizen → named citizen → psychiatrist → guard). After Wave 207 the word “archived” means the spouse branch only (`:1232-1241`); everyone else goes through `recordRemains` (`:1243-1245`).

Exact probe output (enrolled heir Octavius Vex, darkness at the ledge, one citizen Livia Silva at affinity 10, `spouseAgentId: null`):

```
$ ./node_modules/.bin/tsx /tmp/prog216_probe.ts
enroll true
notes after stranger seizure: [
  "The shadow took him: Octavius Vex breaks Livia Silva — the Mirror has archived the bond."
]
citizens left: []
```

`jungenDigest208.test.ts:80` pins the sentence for a generic named victim. Fix: carry whether the seizure severed a spouse bond (a field on the chronicle entry, or a distinct headline prefix for the non-spouse branch) and only append the bond sentence when true; otherwise say the Mirror archived the name. Add a stranger case to the digest test.

### F-03/F-04 in detail — carried 3D lifecycle debt

`ImperiumWorld3DView.tsx` is 11,381 lines and still holds the raycaster (`:8556`), the `pointerdown` registration (`:8654`, removal `:9769`), the rAF loop (`:9050`, cancel `:9767`), the pickable registry and the teardown (`:9767-9861`) in one component. Eleven `useEffect` hooks and 228 `dispose()` call sites across `src/components/` make the ownership hard to audit. The pickable list is rebuilt in full at the 11 sites listed in F-04, then consumed with `intersectObjects(runtime.pickableObjects, true)` (`:8600,:8632`). Nothing in 207–215 changed this file. The recommendation is unchanged from Wave 206: a plain-TS runtime module that owns input register/unregister, the render loop and disposal, plus an incremental pickable registry; no runtime leak was reproduced here.

### F-05 in detail — perf truth

No frame-time, draw-call or memory sample was taken this review. The only registered renderer proof, `tests/e2e/world-perf-budget.mjs`, asserts that `data-world-perf-at` freshens and that draw calls, triangles, geometries and textures are finite non-zero (`:130-149`) — it has no ceiling. The last recorded numbers are Wave 7's overview baseline of 7,508 draw calls / 214,841 triangles (`docs/gamedev-team/wave-7/02-perf-budget.md:10`). That makes the “budget” proof a presence check; a doubling would pass. Treat all perf claims in this report as code-derived unless a fresh run is cited.

## Severity reasoning and what would move the verdict

F-01 is P1 rather than P0 because it needs a specific sequence — a slipped Junge attempt on the same target in the same cycle, then two office strikes — to cross the cap. It does not corrupt saves, crash, or add a reward path; it under-counts a limit the design calls shared, which is why it blocks calling Wave 211 closed. F-02 is P2 (a false chronicle line, no state change). F-03/F-04/F-05 are P2 because they are structural risk and test truth, not a reproduced defect.

- **Would raise F-01 to P0:** evidence that an unbounded number of office strikes can follow the slip. They cannot — the office helper still caps itself at 2, so the ceiling is 3 (one slipped school attempt plus two office strikes) — or an automatic path that repeats the slip each cycle. Neither is in this tree.
- **Would close F-01:** the office helper returning the same `zersetzungAttemptsThisCycle` figure, plus a reverse-order case. Until then, “shared cap” in the 211 test name overstates the code.
- **Would raise F-02 to P1:** the digest becoming a decision input. It is read-only narrative rendered by `CycleLedgerDigest`, so P2 stands.
- **Would close F-03/F-04:** a single lifecycle owner module with tests, not a line-count reduction; measure before/after teardown, listener and disposal counts.
- **Would close F-05:** a recorded per-landmark ceiling with a failing path in `world-perf-budget.mjs`; the current assertion block has none.
- **Not re-reported:** anything the Wave 207–215 diff already fixed (mirror archive scope, digest note, symmetric-cap helper). This review trusts the working tree and the re-run commands, not the older report text.

## Wave-2 task

### W2-PROG-216-01 — Count the Junge's slipped Zersetzung attempt in the office count and refusal

- **Goal:** One twice-a-cycle Zersetzung cap on both paths: after a slipped Junge attempt the office count line reads 1/2, one office strike may still land, and the next attempt from either path is refused — never three attempts on one target in one cycle.
- **Files:** `src/game/propagandaEngine.ts` (`zersetzungOfficeStrikesThisCycle` :172-180, count line :204-215, refusal :536-543); optional export touch in `src/game/zersetzungResolver.ts` (:372-402); `src/game/zersetzungSymmetricCap211.test.ts:137-149`; optionally one new focused `src/game/*.test.ts`. No other files.
- **Acceptance:** After one slipped Junge attempt (`success === false`) on a target in cycle c, `zersetzungAttemptsThisCycle` → 1 and `zersetzungStrikeCountLine` → `Strikes this cycle: 1/2 — 1 left this cycle.`; the next `applyZersetzung` returns `ok: true`; the one after returns `ok: false` with `has already been worked 2 times this cycle — the shadow leaves the target in peace until the next cycle.` and adds no record and no dinarii change. The reverse order (landed office strike, then slip) also reaches 2/2 and refuses both paths. Assert attempts never exceed 2. Update the `:137-149` case that currently expects both office strikes to pass and add the reverse-order case. `./node_modules/.bin/tsx --test src/game/zersetzungSymmetricCap211.test.ts` passes; `./node_modules/.bin/tsx --test src/game/*.test.ts` → 0 fail; `./node_modules/.bin/tsc --noEmit` → EXIT 0.
- **Out of scope:** the cap value (2), whether a slip should cost an attempt (it does and stays so), the school's refusal copy, the digest wording (F-02), 3D lifecycle work (F-03/F-04), save normalisation, browser E2E.
- **Runner-up / next:** W2-PROG-206-01 — carry the Wave 206 `world3d` runtime lifecycle extraction from `ImperiumWorld3DView.tsx` (still 11,381 lines, unchanged).

### Implementation sketch (for the next seat)

- Read `zersetzungAttemptsThisCycle` (`zersetzungResolver.ts:372-402`) and reuse it, or mirror its slip loop, inside `zersetzungOfficeStrikesThisCycle`.
- A slipped Junge op has no `targetKind`; match on `targetId`, `cycle`, `success === false` and `method === 'zersetzung'` rather than on a missing field.
- Keep the public signature `zersetzungStrikeCountLine(campaign, targetId, targetKind)` — the three `PolityView.tsx` call sites (`:3519`, `:5266`, `:5706`) should not change.
- Extend the existing `211` test instead of a new harness: after the slip the count line must read 1/2 and only one further `applyZersetzung` may pass.
- Keep the refusal thresholds identical on both paths: `attemptsBefore >= ZERSETZUNG_TARGET_CYCLE_CAP`, constant value 2.
- Do not touch `jungenEngine.ts`, `ImperiumWorld3DView.tsx`, saves or the browser proofs in this task.

## Confidence

- **High** for F-01 and F-02: anchors were re-read in source and both were reproduced with throwaway probes against this tree; the focused tests pass unchanged.
- **Medium-high** for F-03 and F-04: counts and line reads only; no runtime leak or frame-time measurement.
- **Medium** for F-05: the script's assertion block was read (no threshold), but it was not executed.
- **Unverified:** no browser E2E was run this review (118-file fleet untouched); `tests/e2e/world-perf-budget.mjs` was not executed because it writes a screenshot and only asserts non-zero telemetry; no frame-time, draw-call or memory sample was taken; React re-render counts are unmeasured. All perf statements above are code-derived.
- **Confidence in the verdict:** medium — the P1 is narrow (one path) but its repro is exact; the rest is unchanged debt.

Only file written is this report; no app/tests/git changes.
