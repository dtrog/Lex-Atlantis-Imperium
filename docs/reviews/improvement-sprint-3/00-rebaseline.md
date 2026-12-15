# 00 — Iteration 3 Re-baseline (after Waves 33–39)

> **Task:** t1 (re-baseline) · **Author:** architect · **Attempt:** 43476952-2d00-4679-90b5-c4c22f9f41f1 · **Date:** 2026-12-15 (evening CET)
> **Baseline commit:** **`668326c`** — "test: add wave 39 QA source sha256 checksums" (2026-12-15 20:17:44 +0100).
> **Scope:** this file only. No product code, test, guide or parity row was edited by this task.
> **Read for this report:** `git log --oneline -30`, `git status --short`; `docs/reviews/improvement-sprint-2/09-integration-report.md` and `00-sprint-contracts.md`; `docs/plans/living-arena/41-next-iteration-brief.md`, `41-arena-refresh.md`, `41-verification-closeout.md`, `42-wave39-clean-sand.md`, `42-wave39-ludus-roll-call.md`, `43-ludi-cursus-championship.md`, `43a-cursus-cruelty-brief.md`, `43b-cursus-art-brief.md`; `CLAUDE.md`; the code named below at `668326c` (exported snapshot) and the live worktree.
> **Anchor convention:** every `file:line` is read from **`668326c`** unless explicitly marked *live worktree*. The working tree is **moving** (see §1.2): re-read before editing.

---

## 0. Verdict at a glance

| Question | Answer |
| :--- | :--- |
| Gates at the pinned commit `668326c` | **Green**: `npm run lint` exit 0 · `npm test` **1794 / 1794 pass, 0 fail** · `npm run build` exit 0 — re-run on an exported `git archive HEAD` snapshot (§1.1). |
| Working tree | **Dirty and moving.** HEAD is still `668326c`; two concurrent teams are landing uncommitted edits (Wave 39 post-QA follow-up + a "Lex Intercessionis" feature). Gates on the moving tree are not stable — §1.2 records what was observed. |
| Sprint 1–2 survivors | **All present and wired**, none reverted: `censusEngine`, `damnatioEngine`, `markusLedger`, `httpRateLimit`; strategyEngine cycle tail; saveSystem normalizers; server limiter/bind/registry guard; polity census gates; parity rows. §2. |
| SV-F1 | **CONFIRMED still open** by code reading, a pure-function probe, an Express 4.22.3 routing probe and a live limiter-header probe against the product server. §3.1. |
| SV-F2 | **CONFIRMED still open** by code reading and a pure probe (600 tracked active keys at one instant). §3.2. |
| Old next-sprint list | Two items shipped (RT-4, O2, O6 → Sprint 2); one is **obsolete as written** (03-F3 — arena is no longer AP cards); one is **moved into the active racing lane** (RT-3 race seed/one race per cycle); the rest remain valid but mostly out of scope. §4. |
| Collision lanes | Racing/championship (`43-ludi-cursus-championship.md` + 43a/43b briefs) and the two live uncommitted edit streams. **Do not touch** `raceEngine`, future `cursusChampionship`, `arenaShow`, `arena*`, `PolityView`, `App`, `types`, `saveSystem`, `strategyEngine`, `actionGating`, `docParityRegistry`, living-arena E2E and the shared docs. §5. |
| Proposed scope | **Mandatory:** SV-F1 + SV-F2 in `src/game/httpRateLimit.ts` / `server.ts` (+ tests). **Plus at most 2 red-team-owned findings**; candidate menu with impact/effort in §6. |

---

## 1. Gates, HEAD and tree state

### 1.1 Pinned baseline — `668326c` (authoritative)

Because the live worktree changed while the first gate run was in flight, the authoritative gate run was made on a pristine export of the commit, outside the repo:

```
rm -rf /tmp/arch-head && mkdir -p /tmp/arch-head
git archive HEAD | tar -x -C /tmp/arch-head
ln -s "$PWD/node_modules" /tmp/arch-head/node_modules
cd /tmp/arch-head && npm run lint && npm test && npm run build
```

Run at **19:27:14Z–19:28:23Z**, snapshot sha `668326cc01c62ea629f7a32c80d0a931f33c9ab6`:

| Gate | Command | Exit | Result |
| :--- | :--- | :---: | :--- |
| Typecheck | `npm run lint` (`tsc --noEmit`) | **0** | no diagnostics |
| Unit suite | `npm test` (`tsx --test src/game/*.test.ts`) | **0** | `ℹ tests 1794` · `pass 1794` · `fail 0` · `cancelled 0` · `skipped 0` · `todo 0` · `duration_ms 52057.75` (159 `src/game/*.test.ts` files) |
| Production build | `npm run build` (`vite build`) | **0** | `✓ 197 modules transformed`; `dist/index.html 1.41 kB`; `dist/assets/index-Bo9XQUH_.css 133.98 kB`; `dist/assets/index-BV6_n3Bx.js 2,951.07 kB` (gzip 830.57 kB); `✓ built in 4.10s`; only the pre-existing >500 kB chunk-size advisory |

The JS bundle name/size (`index-BV6_n3Bx.js`, 2,951.07 kB) matches the production bundle hash recorded by the Wave 39 QA report (`tests/e2e/wave39-qa-summary.md:18-20`), which is a useful cross-check that the pinned commit is the tree QA tested.

**HEAD:** `668326c` · **tree at HEAD:** the commit's own content is clean; the *working tree* is not (§1.2).
No commit, stash, reset or worktree operation was made in the repo by this task; the export went to `/tmp/arch-head`, logs to `/tmp/arch-probe/`.

### 1.2 The live worktree is dirty and moving (important for Iteration 3 planning)

`git log -1` stayed `668326c` throughout, but the working tree carried **two concurrent uncommitted edit streams** during the re-baseline:

1. **Wave 39 post-QA follow-up (arena)** — `src/game/arenaFallen.ts`, `arenaGear.ts`, `arenaLedger.ts`, `arenaTraining.ts` (+ their tests), `src/components/PolityView.tsx`, `src/App.tsx`, `src/game/docParityRegistry.ts` (+test), `DOCUMENTATION.md`, `docs/arena-breeding-gambling.md`, `docs/gameplay-complete-guide.md`. Example diff: `unEquipArenaWeapon` now strips the `beast:`/`hybrid:` twin; the roll-call boon uses `arenaEpithetBoonForKey`; a zero-bout career reads as `null`; `trainArenaFighter` tie-break is insertion order.
2. **"Lex Intercessionis — the Tribunus Plebis may veto one gated action per cycle"** (the ludi-cursus sprint's implementation work, not described in any plan doc yet) — `src/game/actionGating.ts` (+test), `src/game/data.ts`, `src/game/saveSystem.ts`, `src/game/strategyEngine.ts`, `src/game/types.ts`, `src/components/CouncilView.tsx`, `src/components/WarTableView.tsx`. The new gated action `emergency_statute` and `IntercessioRecord` appear in `git diff`.

What the gate runs themselves showed:

| Run (UTC) | Tree | lint | test | build |
| :--- | :--- | :---: | :--- | :---: |
| 19:21:30–19:22:23 | Live worktree, stream 1 already landing | exit 0 | **1794 / 1794 pass, 0 fail** (`duration_ms 29475.8`) | exit 0; 197 modules; `index-BxnXha5r.js 2,951.32 kB`; built in 6.41s |
| 19:25:48–19:26:32 | Live worktree, stream 2 mid-landing | exit 0 | **1797 tests, 1796 pass, 1 fail** — `every gated action maps to an office` (`src/game/actionGating.test.ts:57`, `17 !== 16`) | exit 0; 197 modules; `index-BKPO0esT.js 2,955.12 kB`; built in 5.26s |
| 19:27:14–19:28:23 | Pristine `git archive HEAD` (`668326c`) | **exit 0** | **1794 / 1794 pass, 0 fail** | **exit 0** |
| 19:28:46 | Live worktree, isolated re-run | — | `tsx --test src/game/actionGating.test.ts` → **22 / 22 pass** | — |

During the 19:25 run, sha256 of `src/game/strategyEngine.ts` and `docs/plans/living-arena/43a-cursus-cruelty-brief.md` changed between pre-run and post-run hashes, and the working tree's modified-path count went from 27 to 30 while the run was in flight (new: `actionGating.test.ts`, `actionGating.ts`, `data.ts`, `saveSystem.ts`, `types.ts`, `strategyEngine.ts`, `CouncilView.tsx`, `WarTableView.tsx`). The 1 failure was a **mid-edit window** in the concurrent feature (an action was added before its count test was updated; the test file was corrected at 20:26 local and the isolated re-run is 22/22). It says nothing about the committed baseline.

**Consequence for Iteration 3:** do not treat the dirty tree as a pass/fail gate and do not take line numbers from it. Contracts and implementation should be cut from a **frozen commit** (or a dedicated worktree at a pinned SHA) once the two concurrent streams land; re-run the three gates and re-pin anchors then. The staging-time expectation (**1794 passing**) matches run 1 and the pinned `668326c` run.

Also dirty at the snapshot, but not product: `.agent-teams/**` (runtime), two `docs/screenshots/office-*wave3*.png` (binary diffs), `?? tests/e2e/wave39-la-gpu.json`, `wave39-qa-summary.md`, `wave39-qa-targeted-gpu.json`, `wave39-qa-arena-show.png` (QA artifacts), `?? docs/plans/living-arena/42-wave39-ludus-roll-call.md`, `43a-cursus-cruelty-brief.md`, `43b-cursus-art-brief.md` (new plan docs).

### 1.3 Browser evidence (recorded, not re-run by this task)

I did not launch the E2E suite (long GPU run, not a re-baseline deliverable). The recorded evidence at/near the pinned commit, read and validated by me:

| Artifact | Timestamp (UTC) | Result |
| :--- | :--- | :--- |
| `tests/e2e/wave39-la-gpu.json` | 2026-12-15T19:20:16.815Z | `total 42 · passed 42 · failed 0 · totalDurationMs 291296 · swiftshader false`; every `results[]` entry `status: "passed"`, `error: null` |
| `tests/e2e/wave39-qa-targeted-gpu.json` | 2026-12-15T19:20:06.635Z | `total 6 · passed 6 · failed 0 · totalDurationMs 61561 · swiftshader false`; all `status: "passed"`, `error: null` |
| `tests/e2e/wave39-qa-summary.md:12-30` | — | reports lint 0 / `tests 1794, pass 1794, fail 0` / build 0 at HEAD `21a2a07`→`668326c`, targeted 6/6 (LA-33/37/39/40/41/42), external full LA 42/42 |

These runs predate the in-flight follow-up edits in §1.2 and were made on the combined Wave 39 tree; Iteration 3 should re-run its own E2E only if it changes something browser-visible (SV-F1/F2 is server-side and has no UI surface).

---

## 2. What survived from Sprints 1–2

**Method:** `git log --oneline -- <file>` / `git diff ddb8e8c..HEAD -- <file>` on the pinned snapshot and the live worktree; read the wiring sites; the 1794-test green suite at `668326c` includes these modules' test files.

| Survivor | Present / unchanged since Sprint 2? | Wiring verified at `668326c` |
| :--- | :--- | :--- |
| `src/game/censusEngine.ts` | **Present**; last touched `ddb8e8c` (Sprint 2); unchanged in `ddb8e8c..HEAD`. `censusEngine.test.ts` present. | `import { stepCensus }` `strategyEngine.ts:64`; cycle tail `strategyEngine.ts:4044`; `census: (value) => normalizeCensus(value)` `saveSystem.ts:1162` (fn `:1171`); `censusOfficeShortfall` `censusEngine.ts:439`, used `polityEngine.ts:1388` (eligibility) and `:1472` (application). |
| `src/game/damnatioEngine.ts` | **Present**; last touched `ddb8e8c`; unchanged. `damnatioEngine.test.ts` present. | import `strategyEngine.ts:65`; tail `:4044`; `damnatio: (value) => normalizeDamnatio(value)` `saveSystem.ts:1163` (fn `:1189`). |
| `src/game/markusLedger.ts` | **Present**; last touched `ddb8e8c`; unchanged. `markusLedger.test.ts` present. | import `strategyEngine.ts:63`; tail `:4044`; parity row `markus-chancery-due` includes in `docParityRegistry.ts:158-159`. |
| `src/game/httpRateLimit.ts` (+ `.test.ts`) | **Present**; last touched `ddb8e8c`; unchanged. | imported `server.ts:26-32`; `createTokenBucket(GENERAL_LIMIT)` / `createTokenBucket(LLM_LIMIT)` `server.ts:753-754`; `app.use('/api', …)` limiter `server.ts:755-773`, mounted **before** `express.json` `:775`; `isLlmRoute` used `server.ts:760`; `requireLocalLlmConfig` `:839-846` mounted on `POST /api/llm-config` `:848`; `isLoopbackAddress(HOST)` warning `:2638-2641`. |
| Cycle tail order | intact | `advanceGlobalCycle` `strategyEngine.ts:3885`; `cycled` = `stepLivingWorld(stepMarkusTutor(…))`; tail `strategyEngine.ts:4044`: `return syncApotheosisStage(stepCensus(stepDamnatio(stepMarkusLedger(cycled))));` — ledger → *damnatio* → census, after the ending is evaluated. |
| Save normalizers | intact | `CAMPAIGN_FIELD_NORMALIZERS` `saveSystem.ts:1162-1163`; `normalizeCensus` `:1171`; `normalizeDamnatio` `:1189`; `DAMNATIO_MAX_RECORDS` imported `saveSystem.ts:16`. |
| Polity census gates | intact | `polityEngine.ts:2` imports `censusOfficeShortfall`; gate at `:1388`; application refusal at `:1472`. `polityEngine.ts` itself is unchanged since `ddb8e8c`. |
| Parity rows | intact | `census-tributum-and-classes` `docParityRegistry.ts:162`; `census-office-class-gates` `:173`; `damnatio-cost-and-exposure` `:188`; `http-admission-limits` `:195` (owner `src/game/httpRateLimit.ts` `:203`). All four are inside the green 1794 suite. |

**Did any Wave 33–39 change revert or contradict them?** No.

- `git diff ddb8e8c..HEAD` (excluding `tests/e2e/*`, screenshots and `.agent-teams/*`) contains **no deleted line** touching census / *damnatio* / markusLedger / httpRateLimit / the limiter symbols, except one reworded `DOCUMENTATION.md` directory sentence (`... the census tributum and class gates, the damnatio cost and exposure, and the HTTP admission limits ...`) that still names all three — a docs rewording, not a removal.
- `src/game/saveSystem.ts` and `src/game/strategyEngine.ts` **did** change since `ddb8e8c`, but only additively around the survivors: saveSystem gained arena/living-world normalizers (`normalizeArenaWeaponLoadouts`, arena wounds/careers/rivals/training/fallen, season, livingWorld, callings, office practices, raceCareers, slave-id dedupe) and still lists `census`/`damnatio` in the same map; strategyEngine gained arena-season/arena-demand/living-world steps in `cycled`, and its final line still calls the same `stepCensus(stepDamnatio(stepMarkusLedger(…)))`. The grep of `git diff ddb8e8c..HEAD -- src/game/strategyEngine.ts` for added/removed lines containing `stepCensus|stepDamnatio|stepMarkusLedger|census|damnatio` returns **nothing** — the tail was not edited.
- `src/game/censusEngine.ts`, `damnatioEngine.ts`, `markusLedger.ts`, `httpRateLimit.ts`, `polityEngine.ts` are byte-identical to `ddb8e8c` (empty `git diff --stat ddb8e8c..HEAD -- <files>`).
- The only Wave-era change to `server.ts` (`git diff ddb8e8c..HEAD -- server.ts`, in `ccd60da`) is the **port search + single-HTTP-server/HMR refactor**: `REQUESTED_PORT`/`searchSpan` and `listenOnAvailablePort` replacing `app.listen(PORT, HOST, …)`; `const httpServer = http.createServer(app)` shared with Vite's HMR socket. The limiter middleware, `express.json` placement, loopback `HOST` default (`server.ts:48`), `requireLocalLlmConfig` and the `[security]` banner (`server.ts:2638-2641`) are untouched. The registry guard and limiter still stand.
- `CLAUDE.md` now states the arena is a real-time auto-resolved show (`src/game/arenaShow.ts`; no player AP/turns) and that 3D turn-based AP combat is only for non-arena missions. That does not touch the census/*damnatio*/HTTP/census-gate survivors above.

**Caveat (unchanged by Waves 33–39):** the sprint-2 residuals below are still open (§3), and the census leftovers R1-1/R1-2/R1-3 (§4.3) are still present.

---

## 3. Residual confirmation against the current code

### 3.1 SV-F1 — tier bypass via Express path aliases: **CONFIRMED (still open, medium)**

**Code at `668326c`.**

- `src/game/httpRateLimit.ts:67-86` — `LLM_ROUTES` is a `ReadonlySet<string>` of **18** lower-case exact paths.
- `src/game/httpRateLimit.ts:89-93` —
  ```ts
  export function isLlmRoute(path: string): boolean {
    if (typeof path !== 'string' || path.length === 0) return false;
    const pathOnly = path.split('?')[0].split('#')[0];
    return LLM_ROUTES.has(pathOnly);
  }
  ```
  Exact `Set.has` on the raw string: no lower-casing, no trailing-slash normalisation, no `//` collapsing.
- `server.ts:755-761` — the mount is `app.use('/api', …)`; it computes `const pathOnly = (req.originalUrl || req.url || '').split('?')[0];` and picks `isLlmRoute(pathOnly) ? llmApiBucket : generalApiBucket`. `req.originalUrl` is the **raw** request path (the comment at `:757-758` says the mount strips `req.path`, so the original URL is used).
- `server.ts` sets **no** `app.set('case sensitive routing', …)` / `app.set('strict routing', …)` and passes no routing flags; the repo's installed Express is **4.22.3**, whose defaults are case-insensitive and non-strict routing.

**Probes run on 2026-12-15 (all outside the repo; no product file edited).**

1. Pure classifier (`/tmp/arch-probe/probe-limit.ts`, imports `src/game/httpRateLimit.ts`):
   `LLM_ROUTES.size = 18`; `isLlmRoute('/api/chat') = true`; `isLlmRoute('/API/CHAT') = false`; `isLlmRoute('/api/chat/') = false`; `isLlmRoute('/Api/Audience/') = false`; `isLlmRoute('/api/architect-propose/') = false`; `isLlmRoute('/api/geopolitics-news/auto') = true`; `isLlmRoute('/API/GEOPOLITICS-NEWS/AUTO') = false`.
2. Express routing (`/tmp/arch-probe/probe-routing.mjs`, repo's `express@4.22.3`, one `app.post('/api/chat', …)`): `POST /api/chat → 200 {"reachedChatHandler":true}`; `POST /API/CHAT → 200 …`; `POST /api/chat/ → 200 …`; `POST /Api/Chat/ → 200 …`. So every alias reaches the same handler.
3. Live product server (`PORT=3077 HOST=127.0.0.1 DISABLE_HMR=true ./node_modules/.bin/tsx server.ts`, **GET only** so no provider handler is invoked; server stopped and port verified free afterwards). `curl -D -` header `RateLimit-Limit`:
   | request (GET) | status | `RateLimit-Limit` |
   | :--- | :---: | :---: |
   | `/api/docs` | 200 | **60** (general) |
   | `/api/chat` | 404 (POST-only route) | **12** (LLM tier) |
   | `/API/CHAT` | 404 | **60** |
   | `/api/chat/` | 404 | **60** |
   | `/Api/Audience/` | 404 | **60** |

   The limiter classifies `POST /api/chat` correctly, but `POST /API/CHAT`, `POST /api/chat/` and other aliases reach the provider-spending handler (per probe 2) while being charged to the **general** 60/min bucket instead of the **LLM** 12/min bucket — a **5× relaxation** of the strict tier for an admitted caller.

**Reachability / severity:** only an admitted caller on a non-loopback bind (`HOST=0.0.0.0` or a LAN address prints the `[security]` banner, `server.ts:2638-2641`); the default is `127.0.0.1` (`server.ts:48`). It is not a bypass of the general limit and not reachable on the default loopback bind. Unchanged from the sprint-2 assessment (`09-integration-report.md:136`).

**Test gap:** `src/game/httpRateLimit.test.ts` has 10 tests; the classifier block (`:102-110`) checks query stripping and the non-prefix `/api/chat/extra` (`:108`), but has **no** case/trailing-slash alias assertion and there is **no server-level alias test** anywhere (`grep -rn isLlmRoute src/ server.ts` → only the module and `server.ts:29,760`).

### 3.2 SV-F2 — `MAX_TRACKED_KEYS` is a sweep trigger, not a hard cap: **CONFIRMED (still open, low)**

- `src/game/httpRateLimit.ts:56-60` — `SWEEP_INTERVAL_MS = 60_000`; `const MAX_TRACKED_KEYS = 512;` with the comment "Hard ceiling on tracked keys; crossing it forces a sweep regardless of the interval."
- `src/game/httpRateLimit.ts:163-169` — `take()` always inserts a new key: `state = { tokens: capacity, lastRefillMs: nowMs }; buckets.set(key, state);` — no size check, no eviction, no refusal when the map is full.
- `src/game/httpRateLimit.ts:200-206` — `if (nowMs - lastSweepMs >= SWEEP_INTERVAL_MS || buckets.size > MAX_TRACKED_KEYS) { … for (…) { if (nowMs - bucketState.lastRefillMs > RATE_LIMIT_IDLE_MS) buckets.delete(bucketKey); } }` — the sweep only removes keys idle for `RATE_LIMIT_IDLE_MS = 10 * 60 * 1000` (`:54`) and skips the current key. Once `size > 512`, every subsequent `take()` re-enters the sweep, but **no active key is deleted**, so the map keeps growing with each new active address.
- **Probe:** `/tmp/arch-probe/probe-limit.ts` — a `createTokenBucket(LLM_LIMIT, () => 1_000_000)` with a frozen clock and 600 distinct keys: `size() = 600` after the 600th `take` (MAX_TRACKED_KEYS = 512). Sweeping is not capping.
- Severity: low, as in sprint 2 — loopback has one or two keys; a distinct-address flood only exists once the server is exposed beyond loopback. Fix alongside SV-F1 (a hard bound on `buckets.size`, with a deterministic eviction rule and a test).

### 3.3 What these two are not

Neither residual is a regression from Waves 33–39; both were recorded as open, non-blocking findings in the Sprint 2 integration report (`09-integration-report.md:136-137`, risks `:215-216`, recommendation `:226`) and are unchanged at `668326c`. The Wave-era `server.ts` port/HMR refactor did not touch the limiter path except that the server now listens through `listenOnAvailablePort(httpServer, REQUESTED_PORT, HOST)` (`server.ts:2631`) — classification is still by `req.originalUrl` at `:759-760`.

---

## 4. The old next-sprint lists vs the post-Wave-39 state

### 4.1 Sprint 2's own "Next-sprint recommendations" (`09-integration-report.md:224-230`)

| # | Recommendation (sprint-2 §10) | State at `668326c` | Verdict |
| :-: | :--- | :--- | :--- |
| 1 | Close **SV-F1 + SV-F2** before any LAN advertising | Confirmed open (§3.1–3.2) | **Valid — Iteration 3 mandatory item.** |
| 2 | Fix contract errata + census `currentClass = null` when `lastCensusCycle === 0` + break the `censusEngine ↔ polityEngine` import cycle | Still present: `censusEngine.ts:236` returns `hasCensus ? clamp(…) : null` where `hasCensus = Boolean(campaign?.census)` and the save normalizer always materialises the record; circular import `censusEngine.ts:28` (`import { getOfficeDef } from './polityEngine'`) ↔ `polityEngine.ts:2` (`import { censusOfficeShortfall } from './censusEngine'`); errata still in `00-sprint-contracts.md` (e.g. `:406` vs the prose note; `09-integration-report.md:140` R1-3) | **Valid, low, small.** Optional candidate. |
| 3 | Pin the new player-facing copy (census audit sentence, *damnatio* preview lines, interpolated cap) with a lightweight test / parity mechanism | No pin found: `grep -rn "The Chancery reads\|up to 200 DA\|projected audit\|The Archive's Sanction" src/game/*.test.ts src/game/docParityRegistry.ts` → nothing; parity rows pin numbers only (`docParityRegistry.ts:162-193`) | **Valid, low, small.** Optional candidate. |
| 4 | Census play-feel pass on real campaigns (tributum/heat/audit tuning, objectives-panel surfacing) | `censusEngine.ts` unchanged since Sprint 2; the objectives-panel item was deferred in §8 (`09-integration-report.md:205`) and no census UI changes appear in the Wave diff | **Valid, needs play data — not a code residual.** Out of scope. |
| 5 | Stabilise the E2E gate (per-machine baseline or retry policy); optionally `/api` 429/403 case | `tests/e2e/run-e2e.mjs:153-168` has a **retry-once** on transient mount/timeout errors (a partial answer); no maintained per-machine baseline; Wave 39 recorded clean GPU runs (42/42, 6/6) | **Partly addressed; valid but low-leverage.** Out of scope for Iteration 3. |

### 4.2 The older backlog (Sprint 1 top-5 + the deferred ledger)

Source: `docs/reviews/improvement-sprint/06-improvement-backlog.md:446-480`, `09-integration-report.md` (Sprint 1) `:138-150`, sprint-2 `09-integration-report.md:200-209`.

| Item | Old status | State at `668326c` (evidence) | Iteration 3 verdict |
| :--- | :--- | :--- | :--- |
| **RT-4** loopback + LLM token bucket + registry lock | Deferred → **shipped Sprint 2** | Wired (`server.ts:48,753-773,839-848`); SV-F1/F2 residuals open | Shipped; residual fix is Iteration 3 item 1. |
| **O2** census | Shipped Sprint 2 | Present & wired (§2) | Shipped. |
| **O6** *damnatio memoriae* | Shipped Sprint 2 | Present & wired (§2) | Shipped. |
| **RT-3** deterministic race seed + one race per cycle | ACCEPT-LATER "next-sprint top-5" | **Still open in code, but in the active racing lane.** `raceEngine.ts` has no per-race seed (`RaceEvent` carries `cycle`, not `seed`); `startRace` at `raceEngine.ts:532-546` blocks only a `lastRace.status === 'running'` race (`:541-542`) and clamps the wager to 10–1000 (`:545`); the only `roll01(seed)` uses are cycle-derived drug/segment noise (`:887`, `:1117`). The racing economy is the subject of the **Wave 40 `43-ludi-cursus-championship.md`** spec (it rewrites `raceEngine.ts`) | **Do not touch — racing lane owns `raceEngine.ts`.** Re-raise only after Wave 40. |
| **O1** annona / urban plebs | ACCEPT-LATER (M) | **Not shipped.** `grep -rln "annona\|Annona" src/game src/components` → only `src/game/companionLore.ts` (the *Cura Annonae* parallel); no grain/plebs mechanic in the cycle | Valid but unstarted, M effort, new state + UI. Not a residual; out of scope. |
| **O5** *proscriptio* | DEFER | **Not shipped.** `grep -rln "proscriptio\|Proscriptio" src docs` (excluding the sprint-1 review docs) → zero. The closest shipped mechanic is Sprint 2′s *damnatio memoriae* (single-rival erasure, 150 DA) — an overlapping theme, not a proscription | Valid but unstarted, M effort. Out of scope. |
| **04-F4** favors at the Ethics veto | ACCEPT-LATER, "ships next sprint" (never landed) | **Not shipped.** `polityEngine.ts:1522-1534`: `hasFavor = (owedFavors ?? 0) > 0 || (affinity ?? 0) >= 55` is computed, but `ok` is `campaign.alignment.ethicalDebt <= def.requirements.maxEthicalDebt` (`:1526`) and `vote: ok ? 'APPROVE' : 'VETO'` (`:1528`); `hasFavor` only selects a **rationale string** when already `ok` (`:1532-1535`). A favor still cannot swing a VETO | **Valid, small, collision-free file (`polityEngine.ts` untouched since Sprint 2).** Candidate. Note: needs a parity row in `docParityRegistry.ts` (hot) and a docs line. |
| **RT-5 / RT-6** save import & alignment clamps | ACCEPT-LATER | **Not done.** `saveSystem.ts:548-560` alignment normalizer repairs finiteness only (`finiteNumber(alignment.shadow, 0)`, no range clamp); `financeEngine.ts:255-277` `transferToPersonal` writes `shadow: c.alignment.shadow + 3` with no clamp/guard | Valid, medium impact; touches **hot** `saveSystem.ts` → defer until the lane lands or choose a narrower engine-only target. |
| **RT-7** untested exports | ACCEPT-LATER | Not re-measured | Out of scope. |
| **03-F3** arena lethal-card exact-cost note | ACCEPT-LATER "ships next sprint" | **Obsolete as written.** The arena is now a real-time, auto-resolved show (`CLAUDE.md`; `docs/arena-breeding-gambling.md:9,190-201`: no AP HUD / no card turns); there are no turn-based "lethal arena cards" carrying the hidden −2 DOM / −8 ETH / +4 TYR deltas. Any cost-transparency idea for the real-time bout buttons is a new design item | **Retire** the old ticket. |
| **03-F9** tour restores pre-tour snapshot | DEFER | No tour-snapshot code found (`grep -rln "pre-tour\|tourSnapshot\|tour.*snapshot" src/ --include=*.ts --include=*.tsx` → nothing) | Valid but unrelated; out of scope. |

### 4.3 Arena follow-ups from the living-arena briefs

- `41-next-iteration-brief.md:18-33` listed five top gaps (fallen fighters haunting the ledgers; no single roster view; no unequip / corrupt fitting crash; save normalizers evicting valid entries and repeat training; Armory actions rarely clicked). **All five were addressed by Wave 39's *The Ludus Roll-Call*** — `42-wave39-ludus-roll-call.md:49-135`: `src/game/arenaLedger.ts` (`arenaLedger`, `arenaLedgerEntry`), `pruneFallenFighterState`/`arenaFallenKeySet` (`arenaFallen.ts`), `unequipArenaWeapon` + `normalizeArenaWeaponLoadouts` (`arenaGear.ts`), validate-then-cap normalizers and the capped training write (`arenaTraining.ts`), 64-cap loadout normalizer wired into saveSystem, Armory Roll-Call/Strip/fallen chips, and E2E LA-42 (42/42 full LA run, `tests/e2e/wave39-la-gpu.json`). `docs/plans/living-arena/43-candidate-ludus-roll-call.md` is the superseded candidate — **do not pick it up again**.
- `41-arena-refresh.md` findings H1/H2 were fixed by **Wave 39 The Clean Sand** (`42-wave39-clean-sand.md`; `02`/`42` plan docs; `arenaCleanSand.test.ts`; `startArenaShow` calls `applyArenaRivalBoons`, `buildCombatOutcome` gates with `isLudusFighterKey`).
- **Still open, recorded as explicit non-goals:** M1–M5 and L1–L2 (`42-wave39-clean-sand.md:97-101`) — rival identity by canonical key; non-champions in Rivals' Dossier; `recordArenaRivals` growing past 64 with the normalizer keeping the oldest; duplicate-name collapse order dependence; corrupt `boutEvents`/`spectacleLedger` elements crashing the arena render; untamed active pet offered by the Training Yard; `arena-rival-` testid prefix overlap. These are real candidates, but they touch the **hot arena lane** and the red-team audit owns the findings — list only, no commitment here.

---

## 5. Collision lanes — what Iteration 3 must not touch

### 5.1 Planned lane: Wave 40 *Ludi Cursus Championship* — `docs/plans/living-arena/43-ludi-cursus-championship.md`

The spec is implementation-ready and states its own baseline read (`:4`), scope (`:9-16`) and **ownership** (`:562-565`). Its companion briefs `43a-cursus-cruelty-brief.md` (cruelty/vice/mercy, t2) and `43b-cursus-art-brief.md` (3D/HUD art, t3) are untracked in-progress docs. Files the racing/championship lane owns or shares — **do not collide**:

| Lane | Files |
| :--- | :--- |
| **Owned racing/championship code** | `src/game/raceEngine.ts`, `src/game/raceEngine.test.ts`, future **`src/game/cursusChampionship.ts`** + `src/game/cursusChampionship.test.ts` (does **not** exist at `668326c`), `src/components/RaceTrack3D.tsx`, `src/components/raceStage.ts` |
| **Declared non-goals of the spec — treat as owned by the arena lane (do not touch)** | `src/game/arenaShow.ts`, `arenaSeason.ts`, `arenaGear.ts`, `arenaCallings`/`arenaLedger`/`arenaWounds`/`arenaTraining`/`arenaHonour`/`arenaFoes`/`arenaFallen` and the other `arena*.ts` engines (the byname-boon rules live in `arenaHonour.ts`; there is no `arenaBoon.ts` engine, only `arenaBoon.test.ts`); `src/components/CombatArena3D.tsx`; `arenaDiplomacy.ts`; `crowdMoodEngine.ts`; `spectacleGrade.ts`; `championCourt.ts`; `arenaRivals.ts` (`43-ludi-cursus-championship.md:16`, and the Wave 39 Clean Sand non-goal list) |
| **Shared files the spec explicitly edits** | `src/game/types.ts` (`RaceEvent`, `RaceCareer`, `CampaignState` additions); `src/game/saveSystem.ts` (`lastRace` / race normalizers); `src/game/App.tsx` (race handlers `onProclaimCursus` / `onNominateCursusChampion` / `onAbandonCursus`, ceremony prop — `:466-470`); `src/components/PolityView.tsx` racing panel (`~4530–4689`, Cursus block — `:472-496`); `src/game/docParityRegistry.ts` (+ `.test.ts`) new `arena-cursus-championship` row and existing `arena-race-careers` includes (`:562-564`); `tests/e2e/living-arena.e2e.mjs` (new LA test); `docs/arena-breeding-gambling.md` §VII.4, `docs/gameplay-complete-guide.md`, `docs/feature-overview-good-and-evil.md`, `DOCUMENTATION.md` |
| **Spec docs** | `docs/plans/living-arena/**` (43, 43a, 43b and the new plans) |

### 5.2 Live uncommitted lanes observed during this re-baseline (§1.2)

- **Wave 39 post-QA follow-up:** `src/game/arena{Fallen,Gear,Ledger,Training}.ts` + tests, `src/components/PolityView.tsx`, `src/App.tsx`, `src/game/docParityRegistry.ts` (+test), `DOCUMENTATION.md`, `docs/arena-breeding-gambling.md`, `docs/gameplay-complete-guide.md`.
- **Lex Intercessionis (`actionGating` / tribunician veto):** `src/game/actionGating.ts` (+ `.test.ts`), `src/game/data.ts`, `src/game/saveSystem.ts`, `src/game/strategyEngine.ts`, `src/game/types.ts`, `src/components/CouncilView.tsx`, `src/components/WarTableView.tsx`.

Treat every file in §5.1 and §5.2 as **hot** until the owning team commits. `src/game/polityEngine.ts`, `src/game/censusEngine.ts`, `src/game/damnatioEngine.ts`, `src/game/markusLedger.ts` are untouched since Sprint 2 — but the first three are the subject of optional candidates in §6.2, not a free-for-all.

### 5.3 The collision-free lane Iteration 3 should own

Verified clean at `668326c` and absent from every concurrent/planned lane list above:

- `server.ts` (only the limiter/bind section and its imports — no other server edits needed)
- `src/game/httpRateLimit.ts` and `src/game/httpRateLimit.test.ts`
- a new colocated test if a server-level alias test is added (e.g. `src/game/httpRateLimitServer.test.ts` — naming is the contract's call)
- `docs/reviews/improvement-sprint-3/**` (this report; later contracts/reviews)

`server.ts` is the single file that the racing spec lists as a **non-goal** (`43-ludi-cursus-championship.md:16`: "server endpoints") and the Wave 39 follow-up does not touch. The SV-F1/F2 fix is therefore collision-free.

---

## 6. Proposed Iteration 3 scope

### 6.1 Mandatory — close the HTTP residuals (SV-F1 + SV-F2)

**Why:** the only open findings from Sprint 2 that are security/operator-facing, small, and in a collision-free lane; SV-F1 is the difference between the LLM tier being 12/min and an admitted caller reaching the same provider-spending handler at 60/min.

**Files:** `src/game/httpRateLimit.ts`, `src/game/httpRateLimit.test.ts`, `server.ts` (+ a new server-level alias test, location per contract). Docs only if wording changes (`README.md` / `docs/ai-architecture-multi-llm-and-testing.md` / parity row `http-admission-limits`, `docParityRegistry.ts:195-204` — note that file is hot; touch only the single row and only after the lane lands).

**Acceptance sketch (the formal contract is the next task, not this report):**
- *SV-F1:* the classifier and Express routing must agree on every alias that Express accepts for the 18 paid routes — at minimum an upper/mixed-case path and a trailing-slash form (e.g. `/API/CHAT`, `/Api/Audience/`, `/api/chat/`, `/api/geopolitics-news/AUTO/`). Either normalise the path before the exact match (lower-case, strip trailing slash(es), collapse duplicate slashes) or make routing strict/case-sensitive; whichever is chosen, add a **server-level** test proving the alias lands on the LLM tier (header/decision) and a pure classifier test for aliases. Keep non-paid routes (`/api/docs`, `/api/llm-config`) on the general tier.
- *SV-F2:* enforce a real bound on the tracked-key map (`size() ≤ MAX_TRACKED_KEYS` after any sequence of distinct active keys), with a deterministic eviction rule (e.g. evict least-recently-seen / oldest first) and a pure test (flood 600+ distinct active keys at a frozen clock → `size() ≤ 512`; existing idle-prune tests still pass).
- Gates: `npm run lint`, `npm test` (≥1794 + new), `npm run build`; re-run on the frozen commit.
- **Effort S, impact medium-high.** No UI, no client bundle change.

### 6.2 Audit-derived findings — at most 2, the red-team audit owns the findings

Iteration 3 takes **the SV-F1/F2 fix + at most two findings accepted from the red-team audit** (§6.1 of the team goal). The red-team's ranked report is authoritative; the table below is my preliminary menu from the documents and code I read, with rough impact/effort and lane risk, so the captain can judge the audit's proposals against it. It is **not** a finding list of its own.

| Candidate (source) | Where | Impact | Effort | Lane risk |
| :--- | :--- | :---: | :---: | :--- |
| **04-F4** Ethics-veto favor actually swings one voter (Sprint 1 decision, never shipped) | `polityEngine.ts:1522-1534`; parity row + docs | Low–med (a locked political rule becomes real) | S | Low files; needs `docParityRegistry.ts` (hot) + a guide line |
| **Census leftovers** R1-1 `currentClass = null` for a loaded never-censused save + R1-2 break the import cycle | `censusEngine.ts:236`, `:28`; `polityEngine.ts:2` | Low | S | `censusEngine`/`polityEngine` cold; docs errata in `00-sprint-contracts.md` (historical record — do not edit history) |
| **Copy pins** for the census audit sentence / *damnatio* preview / cap | tests + `docParityRegistry.ts` | Low (drift guard) | S | registry test file hot |
| **Arena M1–M5 / L1–L2** (rival identity canonical key; non-champions in dossier; 64-cap keeps oldest; duplicate-name collapse; corrupt `boutEvents` crash; untamed pet; testid overlap) | `42-wave39-clean-sand.md:97-101`; `41-arena-refresh.md:46-80` | Med (M5 crash) / low | S–M | **High** — arena files + Armory + registry are being edited right now |
| **RT-5 / RT-6** save import & alignment clamp pass | `saveSystem.ts:548-560`, `financeEngine.ts:255-277` | Med | M | **High** — `saveSystem.ts` is hot (two lanes) |
| **E2E baseline / retry policy** | `tests/e2e/run-e2e.mjs:153-168` | Low | M | runner file cold-ish; test files hot |
| Anything new from the red-team on the arena/save surfaces | red-team report | ? | ? | check `git status` + §5 before contracting |

**Recommendation:** pick the two audit findings only after (a) the red-team report is in and (b) the tree is frozen. If the audit's top two land in arena/save hot files, prefer deferring them over colliding; the SV-F1/F2 item is enough to make Iteration 3 a real security iteration. A collision-free second item with a locked rule is **04-F4** (small, player-facing); census R1-1/R1-2 is the lowest-risk cleanup if the audit supports it.

### 6.3 Explicitly out of scope for Iteration 3

- Every racing/championship file (§5.1) and the in-flight arena / intercession edits (§5.2).
- `RT-3` race seed / one-race-per-cycle — racing lane (`raceEngine.ts`), re-raise after Wave 40.
- `O1` annona, `O5` proscriptio, `03-F9` tour — valid but unstarted design work (M/L).
- `03-F3` — retire (obsolete; arena is a real-time show).
- New arena features, new screens, server auth/CORS/TLS/spend logging (still deferred from Sprint 2 §8), the E2E baseline project.
- Any doc/guide edit purely for this re-baseline.

---

## 7. Open items for the captain

1. **Freeze a commit for Iteration 3.** The live tree changed under both gate runs (two concurrent streams, §1.2). Either wait for the Wave 39 follow-up and the Lex Intercessionis work to land and commit, or create a dedicated worktree pinned at the chosen SHA for Iteration 3's edits and evidence. Re-run lint/test/build and re-pin every anchor in the contracts after that. Staging expectation (`1794 passing`) is the `668326c` baseline.
2. **Decide the SV-F1 fix shape:** normalise in `isLlmRoute` (pure, testable) vs set Express strict/case-sensitive routing (global behavioural change; higher blast radius). The contract should require both a pure alias test and a **server-level** alias test.
3. **Choose at most two audit-derived findings** after the red-team report; check each against §5 before contracting, and keep `docParityRegistry.ts` / shared docs out of Iteration 3 unless the owning lane has landed.
4. **Note for the red-team:** the re-baseline was taken while the tree was moving; findings on `arenaFallen`/`arenaGear`/`arenaLedger`/`arenaTraining`, `actionGating`/`strategyEngine`/`saveSystem`/`types` that cite the live worktree may describe mid-edit bytes. Re-check against the frozen commit.

---

## Appendix A — Commands and raw evidence (this task)

All commands run from `/Users/damientrog/antigravity/Lex-Atlantis-Imperium` unless noted. No product file was modified; the only repo write is this file.

| Purpose | Command (abridged) | Result |
| :--- | :--- | :--- |
| History / state | `git log --oneline -30`, `git status --short`, `git rev-parse HEAD` | HEAD `668326cc01c62ea629f7a32c80d0a931f33c9ab6`; tree dirty (§1.2) |
| Survivor history | `git log --oneline -- src/game/{httpRateLimit,censusEngine,damnatioEngine,markusLedger}.ts`; `git diff --stat ddb8e8c..HEAD -- <same + saveSystem, polityEngine, strategyEngine>` | all last touched `ddb8e8c`; only saveSystem/strategyEngine changed since (`+69` / `+331` lines at the read moment), survivors' wiring intact |
| Server diff | `git diff ddb8e8c..HEAD -- server.ts` | only port-search + HTTP-server/HMR refactor (`ccd60da`); limiter/bind/guard untouched |
| Pinned gates | `git archive HEAD \| tar -x -C /tmp/arch-head`, `ln -s $PWD/node_modules`, then `npm run lint`; `npm test`; `npm run build` in `/tmp/arch-head` (19:27:14Z–19:28:23Z) | lint exit 0; **1794/1794 pass, 0 fail**; build exit 0 (`197 modules`, `index-BV6_n3Bx.js 2,951.07 kB`, 4.10 s) |
| Live-worktree gates (informational) | `npm run lint`, `npm test`, `npm run build` at 19:21–19:22Z and again 19:25:48–19:26:32Z | run 1: 1794/1794 pass; run 2: 1797 tests / 1796 pass / 1 fail (`actionGating.test.ts:57`, mid-edit); lint/build 0 both; hashes changed mid-run |
| Isolated re-check | `tsx --test src/game/actionGating.test.ts` at 19:28:46Z | 22/22 pass (concurrent test file had been updated) |
| Classifier + bucket probe | `./node_modules/.bin/tsx /tmp/arch-probe/probe-limit.ts` | alias `isLlmRoute` false; 600 active keys → `size() = 600` |
| Express probe | `node /tmp/arch-probe/probe-routing.mjs` (repo `express@4.22.3`) | `/api/chat`, `/API/CHAT`, `/api/chat/`, `/Api/Chat/` all hit the single `app.post('/api/chat')` handler (200) |
| Live limiter probe | `PORT=3077 HOST=127.0.0.1 DISABLE_HMR=true tsx server.ts` + `curl -sD -` on `GET /api/docs`, `/api/chat`, `/API/CHAT`, `/api/chat/`, `/Api/Audience/`; server killed, port free | `RateLimit-Limit` = 60, **12**, **60**, **60**, **60** respectively (§3.1) |
| E2E evidence read | `node -e` parse of `tests/e2e/wave39-la-gpu.json` and `wave39-qa-targeted-gpu.json`; read `wave39-qa-summary.md` | 42/42 (`total 42, passed 42, failed 0, 291296 ms`, `swiftshader false`, all `error: null`); 6/6 (`61561 ms`) |

*End of report. Only file written: `docs/reviews/improvement-sprint-3/00-rebaseline.md`.*
