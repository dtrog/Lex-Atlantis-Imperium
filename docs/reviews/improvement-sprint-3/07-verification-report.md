# 07 — Iteration 3 Verification Report (independent)

Task: **t8 — Verification: gates, SV-F1/SV-F2 probes, accepted finding, docs, tree audit**
Member: `verifier` · Attempt: `9a1af66e-7024-4c62-b931-3ac38bfbe90f`
Run window: **2026-12-15T20:03:45Z – 20:09Z** (all timestamps UTC; local time is UTC+1).
Scope: read-only verification. The only file written by this task is this report. All probe scripts live under `/tmp/t8/` (outside the repo); none were added to the tree.
No live LLM/provider call was made. Every HTTP probe used GET or an empty `{}` JSON body that the chat handler rejects with `400 {"error":"Message text is required."}` before any provider configuration check.

## 1. Verdict

**PASS** — SV-F1 and SV-F2 are correctly implemented and independently reproduced against the real server and the real limiter; both full gate runs are green (`lint` 0, `npm test` 1891/1891 pass 0 fail, `build` 0); no accepted audit finding existed and the SYSTEMS/UI documented no-ops are consistent with the tree; the narrowed docs match shipped behaviour; the arena lane was not touched by Iteration 3. **No blocking defect.**

The E2E attempt is **environment-blocked, not a pass**: the runner started and executed the first 3 of 122 tier-1 tests; all 3 failed with the same CDP error, so the attempt was stopped after ~3.7 minutes rather than left to run for ~2 hours at ~62 s/test. Details in §6.

| # | Acceptance criterion | Verdict | One-line evidence |
| :-: | :--- | :---: | :--- |
| C1 | Full gate on combined tree; recorded HEAD/exit codes/final count | **PASS** | Two green runs: HEAD `0f540ff` at 20:04Z with external dirt, and HEAD `3717e92` at 20:08Z; lint 0, tests 1891/1891 (0 fail, 0 skipped/cancelled/todo), build exit 0. |
| C2 | SV-F1 verified against app/function: aliases charged LLM tier, normal `/api/chat` LLM, general route general, X-Forwarded-For cannot bypass | **PASS** | Pure classifier probe + real-server probe: `/API/CHAT`, `/api/chat/`, `/api/chat?x=1`, `/API/CHAT?x=1`, `/api/chat/?x=1`, `/Api/Audience/`, `/api/geopolitics-news/AUTO/` all `RateLimit-Limit: 12`; `/api//chat` is 404 and classified 12 defensively; general routes 60; bucket exhausted to 429 with rotated `X-Forwarded-For`. |
| C3 | SV-F2 verified: hard cap under many peers; sweep correct; H1–H9 pass | **PASS** | Independent probe: 5,000 distinct keys at frozen clock → max size 512, never above; LRU-not-oldest, idle-sweep-first, strict `>` boundary, existing key never evicted all reproduced; H1–H15 + clientAddress 16/16 in targeted run and in full suite. |
| C4 | Accepted finding implemented or no-op verified with file:line, covering test, probe; save round-trip for new fields | **PASS (N/A by contract)** | Contract C/D accept **no** finding; RF-1…RF-7 deferred (contract lines 443–477); t5/t6 each wrote only their log; no product/test/save field added by this iteration, so no save round-trip applies. |
| C5 | Docs match shipped security + finding behaviour; README/annex sampled against code; untouched docs/parity not claimed as newly verified | **PASS** | 10 sampled claims match code and live probes; stale "18 exact routes"/"forced above 512" gone; parity `http-admission-limits` pins 60/12/18 and passes; docs/parity files untouched by Iteration 3; extension deferred. One low-severity wording nuance noted in §9. |
| C6 | E2E attempted honestly or environment-blocked with exact error; arena lane untouched by this iteration | **PASS (attempted; blocked, no pass claimed for E2E)** | Runner launched once at 20:04:31Z; 3/122 tests executed, each failed `CDP WebSocket closed while waiting for Input.dispatchMouseEvent (#46)`; stopped and reported. Arena lane untouched by t4–t7 (only external commits touch it). |
| C7 | Tree audit: external paths recorded, not attributed to t4–t7; no team commits; all iteration paths listed; no scratch; no new deps | **PASS** | Attribution table in §8; `package.json`/`package-lock.json` identical to baseline; `git stash list` empty; untracked paths are only external plans/test + our four logs; t4 edits were swept into an external commit (`dc026f3`), docs edits remain uncommitted. |
| C8 | Report written with PASS/FAIL per criterion, residual risks, what could not be verified; read-only on product code | **PASS** | This file; only report written. |

## 2. Snapshot and attribution chain

- Baseline commit: **`668326c`** ("test: add wave 39 QA source sha256 checksums"), t1 re-baseline gates on a pristine `git archive` export: lint 0, **1794/1794** pass, build exit 0.
- Actual commit chain observed (all committed by external streams / captain, author `Damien`; none created by t4–t7 tasks):
  `668326c` → `041a2d2` (external arena: Wave 39 Clean Sand H1/H2 + Ludus Roll-Call, 19:45:01Z) → `8d54eff` → `dc026f3` ("chore: land concurrent work…", 19:50:59Z; this external sweep **also committed t4's security code/tests and the sprint 00–02 + impl-security logs**) → `b6e6991` → `17ba2f7` → `9468dfb` → **`0f540ff`** (19:58:21Z) → **`3717e92`** (20:07:46Z, external "docs(cursus): integrate Wave 40 docs and red-team regressions", landed during verification).
- **HEAD at gate run 1: `0f540ff22c96bcdb747a58c42e70bd52c748d3dc`** (20:04:07–20:04:28Z).
  Working tree at that time was dirty with **external** edits: `src/game/raceEngine.ts`, `src/game/raceEngine.test.ts`, `src/game/cursusRedTeam.test.ts`, `.agent-teams/**`, `.gitignore`, plus our uncommitted docs (`README.md`, `docs/ai-architecture-multi-llm-and-testing.md`, `impl-security.md` modified; `impl-docs/impl-systems/impl-ui.md` untracked). None of those external files breaks a gate.
- **HEAD at gate run 2: `3717e928c7a7d0da2d77abfa70edb79081edd2f1`** (20:08:35–20:08:59Z), after the external commit absorbed the external dirty files. Current tree then held only: external `.agent-teams` state, our uncommitted `README.md`, `docs/ai-architecture-multi-llm-and-testing.md`, `impl-security.md`, untracked `impl-docs/impl-systems/impl-ui.md`, and external untracked plans `41-43`. `src/components` and `src/App.tsx` clean.
- Baseline hashes confirmed: `git show 668326c:server.ts` = `a589af4b…`, `git show 668326c:src/game/httpRateLimit.ts` = `8b0a7264…` (match impl-security §1 pre-change hashes).
- Task prompt's simplified chain ("668326c → 041a2d2 → our uncommitted security/docs edits") is directionally right but not literal: the security edits and sprint docs were committed in external `dc026f3`, and the README/annex docs edits remain uncommitted. This report judges the bytes, not the commit label.

SHA-256 of Iteration-3 files after the run (all stable across both gate runs; mtimes confirm README/annex changed at 20:02Z, before gate run 1):

| File | SHA-256 |
| :--- | :--- |
| `server.ts` | `223febbe979250c620920f04fb55b8dd7ae5939b567df1e1060791da8306eb7b` |
| `src/game/httpRateLimit.ts` | `a936c644cca8851d9740b9b2907dd40c56fac767023cc30481c812a2084a404a` |
| `src/game/httpRateLimit.test.ts` | `39eb5040c754c67a398dd39ae05cdc01204971911d9773418c3af6c480ffdddf` |
| `src/game/httpRateLimit.server.test.ts` | `fdec5bab5d1503516d7d87a063e62ecd87d90a813ce861741982705d6edcfb90` |
| `README.md` | `9e3043c347529d6e55dd5bdf32c040ece118a505e97a902054169885efbd51ad` |
| `docs/ai-architecture-multi-llm-and-testing.md` | `e35f964598cd6907c9767d76120f18c0154a58a79692d9cb6e4e1e83a843aa8b` |
| `docs/reviews/improvement-sprint-3/impl-security.md` | `11b3ea1a3ed75ac67d29856cd41bd79242da8617a1314e78baf41cf4c311209a` |
| `docs/reviews/improvement-sprint-3/impl-systems.md` | `4c5bce93de0dab5f0055736004b24c07e37979c737ff41e2a21215be7d56b68b` |
| `docs/reviews/improvement-sprint-3/impl-ui.md` | `525f720df85e42102b6d04fd253254528837c328663669889dcb5bf1d3448c59` |
| `docs/reviews/improvement-sprint-3/impl-docs.md` | `e829b4b4d3b6590aa8dcdff8831a9111a54d42071475f6543996ec00b8bb82b9` |
| `00-rebaseline.md` / `01-red-team-audit.md` / `02-iteration-contracts.md` | `712ec257…` / `e652b7f7…` / `5d8716cb…` |

The four t4 hashes equal exactly the post-change hashes recorded in `impl-security.md` §1; the docs hashes equal the bytes reviewed in §7.

## 3. Gates (C1)

| Run | Command | When (UTC) | Exit | Observed raw result |
| :--: | :--- | :--- | :--: | :--- |
| 1 | `npm run lint` | 20:04:07–20:04:09Z, HEAD `0f540ff` | **0** | `tsc --noEmit`, no diagnostics |
| 1 | `npm test` | 20:04:09–20:04:25Z | **0** | `tests 1891 · pass 1891 · fail 0 · cancelled 0 · skipped 0 · todo 0 · duration_ms 16260.94` |
| 1 | `npm run build` | 20:04:25–20:04:28Z | **0** | `✓ 202 modules transformed`; `dist/assets/index-0-73upiG.css 136.45 kB`; `dist/assets/index-fc5fF3bp.js 3,048.25 kB (gzip 860.36 kB)`; `✓ built in 1.38s`; only pre-existing >500 kB chunk advisory |
| 2 | `npm run lint` | 20:08:35–20:08:38Z, HEAD `3717e92` | **0** | `tsc --noEmit`, no diagnostics |
| 2 | `npm test` | 20:08:38–20:08:56Z | **0** | `tests 1891 · pass 1891 · fail 0 · cancelled 0 · skipped 0 · todo 0 · duration_ms 17976.72` |
| 2 | `npm run build` | 20:08:56–20:08:59Z | **0** | `✓ 202 modules transformed`; same asset names/sizes; `✓ built in 1.70s`; only >500 kB advisory |
| — | `./node_modules/.bin/tsx --test src/game/httpRateLimit.test.ts src/game/httpRateLimit.server.test.ts` | 20:06:02–20:06:08Z | **0** | `tests 16 · pass 16 · fail 0 · cancelled 0 · skipped 0 · todo 0 · duration_ms 5810.37` |
| — | `./node_modules/.bin/tsx --test src/game/docs.test.ts src/game/docParityRegistry.test.ts` (read-only observation) | 20:06:08–20:06:09Z | **0** | `tests 170 · pass 170 · fail 0 · cancelled 0 · skipped 0 · todo 0 · duration_ms 1632.25` |

Test count reconciliation: baseline 1794; t4 adds exactly 6 test blocks (H10, H11, H13, H14, H15 in `httpRateLimit.test.ts` + H12 in `httpRateLimit.server.test.ts`); the remaining +91 (1794 + 6 = 1800 → 1891) come from external arena/racing/governance streams committed in `dc026f3`, `17ba2f7`, `9468dfb`, `3717e92`. 164 `src/game/*.test.ts` files at run time. No test was skipped, cancelled or todo in either full run.

Both gate runs are green on the **combined tree**; no external in-flight failure had to be isolated at gate time. Earlier mid-task red gates reported in `impl-security.md`/`impl-ui.md` (external racing/save streams) were already fixed before this verification began and are not repeated here as current failures. Targeted limiter run list: H12 (real server; 2.9 s) and H1–H11, H13–H15, `the bucket key is the peer socket address and never a forwarding header` all `✔`; full-suite log likewise shows every H1–H15 `✔`.

## 4. SV-F1 — canonical route tiering (C2)

**Scope of change confirmed** (`git diff 668326c..HEAD`): `server.ts` +9/−? lines only in the admission block; `src/game/httpRateLimit.ts` adds `canonicalRoutePath`, `MAX_TRACKED_KEYS` export and the cap logic; `httpRateLimit.test.ts` adds imports + H10/H11/H13/H14/H15 only (H1–H9 and `clientAddress` test bytes untouched); new `httpRateLimit.server.test.ts`. No `app.set(...)` in `server.ts` (`grep` → none); `trust proxy` appears only in the comment at `server.ts:750`; `express.json` remains at `server.ts:778` immediately after the single limiter at `:755`.

Code as verified:

- `src/game/httpRateLimit.ts:104-114` — `canonicalRoutePath`: cuts at first `?`, then first `#`; `.toLowerCase()`; collapses `/{2,}` to `/`; strips trailing `/` keeping `'/'`; no percent-decode, no dot-segment resolution.
- `src/game/httpRateLimit.ts:123-126` — `isLlmRoute` = non-empty && `LLM_ROUTES.has(canonicalRoutePath(path))`.
- `src/game/httpRateLimit.ts:74-93` — `LLM_ROUTES` unchanged 18 lower-case strings.
- `server.ts:763` — `const bucket = isLlmRoute(req.originalUrl || req.url || '') ? llmApiBucket : generalApiBucket;`; headers/429 body at `:765-773` unchanged; `clientAddress` import/use unchanged; `LLM_CONFIG_LOOPBACK_ONLY` guard at `server.ts:838-849` unchanged.

**Unit-level probe** (`/tmp/t8/probe-unit.ts`, run with repo `tsx`, exit 0): `LLM_ROUTES.size 18`, **bad classification 0**. `true` for `/API/CHAT`, `/api/chat/`, `/api/chat?x=1`, `/API/CHAT?x=1`, `/api/chat/?x=1`, `/api/chat#frag`, `/api/chat?x=1#frag`, `/api//chat`, `/api/chat//`, `/Api/Audience/`, `/api/geopolitics-news/AUTO/`, `/api/geopolitics-news/auto`. `false` for `/api/docs`, `/API/DOCS`, `/api/docs/`, `/api/llm-config`, `/API/LLM-CONFIG/`, `/api/chat/extra`, `/api/chat/extra/`, `/api/chat%2F`, `/api/%63hat`, `/api//docs`, `/api`, `''`, `/apichat`. `clientAddress` returned the socket address (`192.168.178.40`) despite `ip: 203.0.113.9` and header `x-forwarded-for: 127.0.0.1`.

**Real-server probe** (`/tmp/t8/probe-http.mjs`, spawned `node --import tsx server.ts` with `PORT=0 HOST=127.0.0.1 DISABLE_HMR=true`, port 49346, exit 0, **0 fails**). Every request rotated a spoofed `X-Forwarded-For`; remaining counts still decremented on one socket-keyed bucket:

| Request | Status | `RateLimit-Limit` | `RateLimit-Remaining` / note |
| :--- | :--: | :--: | :--- |
| `POST /API/CHAT` body `{}` | **400** `{"error":"Message text is required."}` | **12** | 11 — alias reaches the real chat handler, charged LLM |
| `POST /api/chat/` body `{}` | **400** `{"error":"Message text is required."}` | **12** | 10 — alias reaches the real chat handler, charged LLM |
| `GET /api/docs` | 200 | **60** | 59 |
| `GET /API/DOCS` | 200 | **60** | 58 |
| `GET /api/llm-config` | 200 | **60** | 57 |
| `GET /api/chat/extra` | 404 | **60** | 56 (unknown non-LLM path stays general) |
| `GET /api/chat` (XFF rotated) | 404 | **12** | 9 |
| `GET /API/CHAT?x=1` | 404 | **12** | 8 |
| `GET /api/chat/?x=1` | 404 | **12** | 7 |
| `GET /api//chat` | **404 (not Express-routed)** | **12** | 6 — defensive LLM classification |
| `GET /Api/Audience/` | 404 | **12** | 5 |
| `GET /api/geopolitics-news/AUTO/` | 404 | **12** | 4 |
| `GET /API/CHAT` | 404 | **12** | 3 |
| `GET /api/chat/` | 404 | **12** | 2 |
| `GET /api/chat` ×2 drain | 404 ×2 | 12 | 1, 0 |
| `GET /API/CHAT` with a **new** XFF each time, bucket exhausted | **429** | **12** | `Retry-After: 5`; body `{"error":"Too many requests.","retryAfterSeconds":5}`; second identical probe also 429 → XFF cannot mint a fresh LLM bucket |
| `GET /api/docs` with a new XFF each request | 200 until exhausted | **60** | after 5 earlier general takes: 56 further 200s then **429**, `limit 60`, `Retry-After: 1`, same JSON body |

**Edge-form probe** (`/tmp/t8/probe-http-edge.mjs`, raw `node:http` requests so fetch does not normalise the path; fresh server; exit 0). Only forms that actually reach the chat handler matter for bypass:

| `POST` path (body `{}`) | Status | Limit | Interpretation |
| :--- | :--: | :--: | :--- |
| `/API/CHAT`, `/api/chat/`, `/api/chat` | **400** handler reached | **12** | routed aliases charged LLM |
| `/api/%63hat`, `/api/chat%2F`, `/api/chat%2f`, `/api/chat%3F`, `/api/chat%23`, `/api/chat/..`, `/api/chat/.`, `/api/chat/extra/../chat`, `/api/chat;foo` | 404 `API route not found.` (not routed) | 60 | no handler reached → no bypass; percent-encoded/dot/semicolon forms stay general as documented |
| `/api//chat`, `/api///chat`, `/api/chat//` | 404 (not routed) | **12** | defensive LLM classification, stricter than routing |

**Old tests / invariants:** H1–H9 and the `clientAddress` test are unmodified and pass in the targeted 16/16 run and full suite; H10, H11, H15, H12 pass. H15 source-pin confirms 19 `app.post('/api/…')` routes = 18 `LLM_ROUTES` + `/api/llm-config` (grep count 19 matches). Contract A acceptance checklist: all items satisfied. No Express upgrade / no new deps (`package.json`/lock identical to baseline).

## 5. SV-F2 — hard tracked-key ceiling (C3)

Code as verified:

- `src/game/httpRateLimit.ts:67` — `export const MAX_TRACKED_KEYS = 512;`.
- `:196-201` `sweepIdle(nowMs)`: sets `lastSweepMs = nowMs`; deletes entries with `nowMs - lastRefillMs > RATE_LIMIT_IDLE_MS` (strict `>`).
- `:209-224` `evictLeastRecentlySeen()`: minimum `lastRefillMs`; ties by ascending lexicographic `bucketKey`; deletes; `false` only if empty.
- `:231-244` new-key branch only: if `size >= 512` → `sweepIdle(nowMs)` → while `size >= 512` evict LRU → insert fresh `{tokens: capacity, lastRefillMs: nowMs}`. Existing-key branch (`:240-244`) only refills/consumes and never evicts.
- `:272` periodic housekeeping `if (nowMs - lastSweepMs >= SWEEP_INTERVAL_MS) sweepIdle(nowMs)`; old `buckets.size > MAX_TRACKED_KEYS` forced-sweep trigger removed. Constants `RATE_LIMIT_IDLE_MS` (`:54`, 600000) and `SWEEP_INTERVAL_MS` (`:57`, 60000) unchanged.

**Independent probe** (`/tmp/t8/probe-unit.ts`, frozen/advancing injected clock, capacity small, refill 0; exit 0):

- `MAX_TRACKED_KEYS 512`; **5,000** distinct peers at a frozen clock: `max size 512 final 512 takes over cap 0` — never exceeded after any `take`.
- Evicted smallest key restarts fresh with a full bucket.
- LRU-not-oldest: 512 keys added at t=0..511, `k-000` refreshed at t=512, new key `k-new` at t=513 → size 512; `k-000` still present (denied, remaining 0, proving it survived), `k-001` was evicted and restarts fresh (`allowed true, remaining 1` for capacity 2).
- Strict idle boundary: at exactly `RATE_LIMIT_IDLE_MS` after all 512 takes → size stays **512** (no idle sweep because not strictly `>`); one ms later a new key yields size **2** (511 idle entries swept, `new-exact` with age 1 ms survives, `new-after` inserted).
- Existing key taken 50 times at the cap → size stays 512.
- Periodic sweep: 3 keys, advance > idle, take a 4th → size 1 (H5 semantics preserved).

`H13` and `H14` pass; H5/H9 pass unchanged. Contract B acceptance checklist: all items satisfied.

## 6. E2E attempt (C6)

Command actually run (once):

```
E2E_CHROME_NO_SANDBOX=1 node tests/e2e/run-e2e.mjs --tier=1 --swiftshader --json=/tmp/t8-e2e.json
```

(`--json` only records results; `E2E_CHROME_NO_SANDBOX=1` is the documented CLI.md opt-in for agent/CI sandboxes; the runner's own invocation printed `tiers=1, swiftshader=true, build=false, tests=122`.) Started 20:04:31Z at HEAD `0f540ff`.

Results before stopping (verbatim first line of each failure):

```
[1/122] FAIL T1-F1-01 [T1|F1|baseline_interaction] (62986ms) — Skirmish renders player units and distinct enemy archetypes in CombatArena3D (6x5 radar)
    ↳ CDP WebSocket closed while waiting for Input.dispatchMouseEvent (#46)
[2/122] FAIL T1-F1-02 [T1|F1|r1_tactical_anim] (62217ms) — Hero and AI Companion exhibit active 3D idle animations & loaded 2D portraits inside CombatArena3D
    ↳ CDP WebSocket closed while waiting for Input.dispatchMouseEvent (#46)
[3/122] FAIL T1-F1-03 [T1|F1|r1_tactical_anim] (60788ms) — Enemy Regulator, Enforcer, and Marksman render telegraphs and active 3D idle animation
    ↳ CDP WebSocket closed while waiting for Input.dispatchMouseEvent (#46)
```

Each entry is the runner's own retry-once result (initial attempt + relaunched-browser retry both failed); the ~60–63 s duration is dominated by the CDP wait/relaunch. **0 passes observed; 3 failures observed; 119 not reached.** At ~62 s/test the full tier would take ~2 hours. A separate, already-running concurrent E2E invocation (`node tests/e2e/run-e2e.mjs --tier=1 --swiftshader --build`, PID 21055, elapsed 1 h 19 min at abort time) was active on the same machine, so Chrome/SwiftShader contention is the plausible cause. I killed our background job at ~20:08Z; it reported `[status: killed, signal: SIGTERM]`, the runner wrote no JSON summary, and its process is gone. **E2E is environment-blocked (CDP), not a product pass or fail.** This matches the task's alternative "report honestly if Chrome/CDP is environment-blocked". The unit/integration proof of the admission change is the real-server probes in §4–§5, which did run.

## 7. Accepted audit finding / SYSTEMS and UI no-ops (C4)

- Contract C (`02-iteration-contracts.md:443-467`): **no t2 finding accepted**; RF-1 … RF-7 all DEFERRED. Contract D (`:471-476`): **no UI obligations**; t6 is a documented no-op. No other acceptance exists.
- `impl-systems.md` (sha256 `4c5bce93…`) records the deferral table with own porcelain/hashes and states only that log was written. `impl-ui.md` (sha256 `525f720d…`) likewise records only its own log; at run time `git status --porcelain -- src/components src/App.tsx` and `git diff --name-only -- src/components src/App.tsx` are **empty**, and `git log 668326c..HEAD -- src/components src/App.tsx` lists only external commits (`041a2d2`, `dc026f3`, `17ba2f7`).
- No test was added for a finding and none is expected: no accepted finding → covering test is **not applicable**; existing full suite is green (1891/1891).
- **Save round-trip: not applicable.** Iteration 3 introduces no `CampaignState` field and edits neither `src/game/types.ts` nor `src/game/saveSystem.ts`. Both differ from `668326c` only via external commits `dc026f3` and `17ba2f7` (concurrent Wave 39/Lex Intercessionis/governance streams); the t5/t6 logs confirm zero edits. No iteration-attributable save field exists to round-trip.
- Independent consistency check of the no-op: the uncommitted external `src/game/raceEngine.ts` diff at run time was inspected — it adds `Number.isFinite` guard hardening and an empty-entrant/no-player check in `resolveRace`; it does **not** remove eulogized racers from the roster (RF-3 remains unimplemented) and is external (later committed in `3717e92`, not by t5). This supports, rather than contradicts, "RF-1…RF-7 deferred; no partial fix by SYSTEMS".

## 8. Docs truth (C5)

**Edits in scope, confirmed by working diff:** `README.md:82` (one bullet extended), `docs/ai-architecture-multi-llm-and-testing.md:25` (one paragraph, line 25 only), plus `impl-docs.md`. `git diff --stat` for those two docs shows `2 +-` each (one line changed each). Stale phrases "18 exact routes" and "forced above 512" appear in neither file (`grep` empty). No guide, `DOCUMENTATION.md`, `docParityRegistry*` or `docs.test.ts` was edited by DOCS (those files are clean of DOCS edits; at gate time the only changes to `DOCUMENTATION.md` etc. were external and later committed in `3717e92`).

Sample of claims checked against shipped code (all **match**):

| # | Doc claim (README:82 / annex:25 / annex:196) | Code / test evidence | Independent observation |
| :-: | :--- | :--- | :--- |
| 1 | General tier `60` requests/min, burst 60, refill 1/s | `src/game/httpRateLimit.ts:42` `GENERAL_LIMIT = { capacity: 60, refillPerSecond: 1 }` | live `/api/docs` `RateLimit-Limit: 60`; 61st general take → 429; H1/H2/H8 pass |
| 2 | LLM tier `12` requests/min, burst 12, refill 0.2/s (one per 5 s) | `src/game/httpRateLimit.ts:51` `LLM_LIMIT = { capacity: 12, refillPerSecond: 0.2 }` | live 12 LLM takes then 429 `Retry-After: 5`; H12 pass |
| 3 | "18 routes that spend a provider call" | `LLM_ROUTES` at `httpRateLimit.ts:74-93` (18 entries, count pinned by H11/H15) | pure probe size 18; H15: 19 POST `/api` routes = 18 + `/api/llm-config` |
| 4 | Tier matching is canonical: case-insensitive, optional trailing slash, query/fragment ignored, duplicate slashes collapsed and trailing slashes removed as defence in depth | `canonicalRoutePath` `httpRateLimit.ts:104-114`; `isLlmRoute` `:123-126`; `server.ts:763` uses it | live `/API/CHAT`, `/api/chat/`, `/API/CHAT?x=1`, `/api/chat/?x=1` → limit 12; `/api//chat` → 12 (404); H10/H11 pass |
| 5 | Every spelling Express routes to a paid handler is charged LLM tier, never general | same as #4; Express default routing probe | `POST /API/CHAT` and `POST /api/chat/` reach handler (400 empty-message) with `RateLimit-Limit: 12`; H12 pass |
| 6 | Every other `/api/*` path (`/api/docs`, `/api/llm-config`, unknown) stays on the general tier | `server.ts:763` ternary; only canonical LLM hit picks `llmApiBucket` | live `/api/docs`, `/API/DOCS`, `/api/llm-config`, `/api/chat/extra` → 60; edge probe encoded/dot forms → 60 (not routed) |
| 7 | Map hard-capped at `512` tracked addresses; at cap idle entries swept first; if still full least-recently-seen evicted, ties lexicographic; count never exceeds 512; new address enters fresh bucket; existing address never evicted by its own request | `MAX_TRACKED_KEYS = 512` `:67`; `sweepIdle` `:196-201`; `evictLeastRecentlySeen` `:209-224`; new-key branch `:231-244` | pure probe: 5,000 keys max 512; LRU-not-oldest; fresh restart; existing key survives; size stays 512; H13/H14 pass |
| 8 | Housekeeping sweep at most once a minute and drops keys idle beyond ten minutes | `RATE_LIMIT_IDLE_MS = 10*60*1000` `:54`; `SWEEP_INTERVAL_MS = 60*1000` `:57`; periodic `:272`; strict `>` `:199` | pure probe boundary: exactly 10 min → not swept; +1 ms → swept; periodic sweep size 3→1 after idle; H5/H14 pass |
| 9 | Headers `RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset`; refusal `429` + `Retry-After` + `{"error":"Too many requests.","retryAfterSeconds":N}` | `server.ts:765-773` | live 429s show `Retry-After` and the exact JSON body; headers observed on all responses |
| 10 | Default bind `127.0.0.1`; `HOST=0.0.0.0` logs `[security]` warning; `POST /api/llm-config` loopback-only `403` `LLM_CONFIG_LOOPBACK_ONLY`; `GET /api/llm-config` open; `trust proxy` never enabled | `server.ts:48`, `:2641-2644`, `:838-849`; only comment `trust proxy` at `:750`; no `app.set(` | grep confirmed; `GET /api/llm-config` → 200 limit 60; static review; parity row pinned strings present |

**Parity:** `src/game/docParityRegistry.ts:195-205` (`http-admission-limits`) still pins `` `60` requests per minute ``, `` `12` requests per minute ``, `RateLimit-Remaining`, `LLM_CONFIG_LOOPBACK_ONLY` in the annex; `src/game/docParityRegistry.test.ts:607-621` asserts engine constants `GENERAL_LIMIT.capacity === 60`, `GENERAL_LIMIT.refillPerSecond === 1`, `LLM_LIMIT.capacity === 12`, `LLM_LIMIT.refillPerSecond === 0.2`, `LLM_ROUTES.has('/api/swarm-deliberate')`, `LLM_ROUTES.size === 18`. The read-only run of `docs.test.ts` + `docParityRegistry.test.ts` gave 170/170 pass. **These suites were not modified by Iteration 3 and are not claimed as newly verified coverage**; the observation only confirms the existing pinned strings still hold. Extending the parity row/engine assertions for the canonical-tier rule and `MAX_TRACKED_KEYS` was explicitly deferred (contract §5.3; `impl-docs.md` §4) — recorded as a residual gap, not a false claim. `docs/ai-architecture-multi-llm-and-testing.md:196` ("18 provider-spending routes admit `12` requests per minute") remains true.

## 9. Defects, observations, residual risks

### Defects

**None blocking.** No functional, security, test, build or attribution defect was found in the Iteration-3 changes.

### Low-severity observation

- **V-1 (low, documentation precision, non-blocking) — `README.md:82`, `docs/ai-architecture-multi-llm-and-testing.md:25`.** Both say "every other `/api/*` path … stays on the general tier", while duplicate-slash spellings of paid routes (e.g. `/api//chat`, 404 not routed by Express) are deliberately classified **LLM** (limit 12) by `canonicalRoutePath` (`httpRateLimit.ts:104-114`) and `server.ts:763`. The same sentences already say duplicate slashes are collapsed as defence in depth and that only spellings Express routes to a paid handler are LLM, so a careful reader can derive the correct behaviour and the live edge probe confirmed the stricter classification; the absolute "every other" wording is nonetheless slightly stronger than the code. Suggested non-urgent wording: "every other routed `/api/*` path … (duplicate-slash spellings of paid routes are classified LLM defensively even though Express 404s them)". Not a security issue (over-classification is stricter) and not a criterion failure.
- Process note (not a product defect): contract §6.6 names the report `03-verification-report.md`; the task assignment for t8 names `07-verification-report.md`. This report follows the task assignment (`07`).

### Residual risks

- **E2E coverage of the admission change is unverified in a browser.** The tier classification was proven against the real `server.ts` process with real HTTP requests (`RateLimit-Limit` + 429 + 400 handler reach), so the security claim does not depend on E2E; only browser-level regressions in unrelated UI flows remain unobserved. Re-run `node tests/e2e/run-e2e.mjs --tier=1 --swiftshader` (ideally with no concurrent E2E run) when the Chrome/CDP environment is healthy.
- **Parity/`DOCUMENTATION.md` do not yet pin the new canonical/512 facts** (deferred by contract §5.3). A future code change to `MAX_TRACKED_KEYS` or canonicalisation would not be caught by the parity row (H10–H15 do catch the current contract). Recorded, intended.
- **Duplicate-slash/encoded/dot/semicolon paths**: duplicate-slash paid-path forms are classified LLM while Express 404s them (intended, stricter); encoded/dot/semicolon forms stay general but were probed 404 (not routed), so no tier bypass. The classifier is deliberately not a generic path normaliser (no percent-decode or dot-segment resolution).
- **Concurrent external streams**: the tree moved during verification (`0f540ff` → `3717e92`, external commit at 20:07:46Z). Both gate runs were green, but later external commits could change the tree again; this report is pinned to the two recorded HEADs and the file hashes in §2.
- **H12 is a child-process test** (~3–7 s, 90 s timeout, kill in `finally`) — a flake risk if the environment is heavily loaded; it passed in both full runs and the targeted run.

### What could not be verified

- Full 122-test tier-1 E2E run: only 3/122 observed, all failing with the environment CDP error (see §6). No E2E pass is claimed.
- Renderer-level/UI behaviour of any change: none exists for this iteration (no UI files changed); not applicable.
- `npm test` run on the pristine baseline commit: taken from t1's recorded baseline (`668326c`, 1794/1794); not re-executed here.
- Whether an external agent will later modify files attributed to the iteration: out of scope; the hashes in §2 are the verified bytes.

## 10. Tree audit (C7)

**Iteration-3 attributable paths (complete list):**

| Task | Path | State at end of run |
| :--- | :--- | :--- |
| t4 SECURITY | `server.ts` | M in external `dc026f3`, hash `223febbe…` |
| t4 SECURITY | `src/game/httpRateLimit.ts` | M in `dc026f3`, hash `a936c644…` |
| t4 SECURITY | `src/game/httpRateLimit.test.ts` | M in `dc026f3`, hash `39eb5040…` |
| t4 SECURITY | `src/game/httpRateLimit.server.test.ts` (new) | A in `dc026f3`, hash `fdec5bab…` |
| t4 SECURITY | `docs/reviews/improvement-sprint-3/impl-security.md` | A in `dc026f3`, then locally M for the final §4 status update (uncommitted), hash `11b3ea1a…` |
| t5 SYSTEMS | `docs/reviews/improvement-sprint-3/impl-systems.md` (new) | untracked, hash `4c5bce93…` |
| t6 UI | `docs/reviews/improvement-sprint-3/impl-ui.md` (new) | untracked, hash `525f720d…` |
| t7 DOCS | `README.md` | locally M (uncommitted), hash `9e3043c3…` |
| t7 DOCS | `docs/ai-architecture-multi-llm-and-testing.md` | locally M (uncommitted), hash `e35f9645…` |
| t7 DOCS | `docs/reviews/improvement-sprint-3/impl-docs.md` (new) | untracked, hash `e829b4b4…` |
| t1–t3 | `docs/reviews/improvement-sprint-3/00-rebaseline.md`, `01-red-team-audit.md`, `02-iteration-contracts.md` | A in `dc026f3` (external sweep) |
| t8 (this) | `docs/reviews/improvement-sprint-3/07-verification-report.md` | new, this file |

No other path was modified by t4–t7. In particular `src/components/**`, `src/App.tsx`, `src/game/types.ts`, `src/game/saveSystem.ts`, `src/game/strategyEngine.ts`, `src/game/raceEngine*`, `src/game/docParityRegistry*`, `src/game/docs.test.ts`, `DOCUMENTATION.md`, `docs/plans/**`, `tests/**`, `package.json`, `package-lock.json`, `vite.config.ts` were **not** written by t4–t7; their diffs are external (see below).

**External commits since baseline (not Iteration 3 work):** `041a2d2` (arena Wave 39 Clean Sand + Ludus Roll-Call; 27 files incl. `src/App.tsx`, `PolityView.tsx`, arena engines/tests, parity rows, living-arena E2E), `8d54eff` and `b6e6991` (`.gitignore` churn), `dc026f3` (external sweep of concurrent Wave 39/Lex Intercessionis/Cursus/governance/race-art/rate-limit/docs/team-archive work; it *contains* our t4 code/tests and sprint 00–02/impl-security files as part of landing concurrent work), `17ba2f7` (external governance fixes: `DOCUMENTATION.md`, `src/App.tsx`, `PolityView.tsx`, `beastLabEngine.ts`, `markusLedger.ts`, `saveSystem.ts`, `strategyEngine.ts`, tests), `9468dfb` (external parity row `arena-cursus-championship`), `0f540ff` (external Wave 40 implementation, `.gitignore`), `3717e92` (external Wave 40 docs + red-team regressions: `DOCUMENTATION.md`, `docs/arena-breeding-gambling.md`, `docs/gameplay-complete-guide.md`, `docs/plans/living-arena/44-…`, `cursusRedTeam.test.ts`, `raceEngine.ts`, `raceEngine.test.ts`).

**External uncommitted paths at run time (not attributed to t4–t7):** during gate run 1 the tree also carried external dirty `src/game/raceEngine.ts` (+39/−? NaN/empty-entrant hardening), `src/game/raceEngine.test.ts` (+8/−? deterministic raceId comparison), untracked `src/game/cursusRedTeam.test.ts`, external `DOCUMENTATION.md` / `docs/arena-breeding-gambling.md` / `docs/gameplay-complete-guide.md` edits (later committed in `3717e92`), external untracked `docs/plans/living-arena/41-arena-refresh.md`, `42-wave39-clean-sand.md`, `43-candidate-ludus-roll-call.md`, modified `.agent-teams/**` state and (briefly, before `0f540ff`) `.gitignore`. At the final snapshot only external `.agent-teams` state and the three untracked arena plans remained alongside our docs.

**No team commits:** no commit/stash/reset/checkout was created by t4–t7 or t8; `git stash list` is empty; the commits on HEAD are the external/captain commits above. Our t4 edits were swept into external `dc026f3` — recorded so they are not misattributed to the arena team, and conversely the arena/governance commits are not credited to Iteration 3.

**No scratch files:** untracked non-ignored files at the end are only the external `docs/plans/living-arena/41-43` and our `impl-docs.md`, `impl-systems.md`, `impl-ui.md` (plus this report). No probe script was written inside the repo; all live under `/tmp/t8/` (`probe-unit.ts`, `probe-http.mjs`, `probe-http-edge.mjs`) and gate logs under `/tmp/t8-*.log`.

**No new dependencies:** `git diff --stat 668326c..HEAD -- package.json package-lock.json` is empty and `git diff --stat -- package.json package-lock.json` (working tree) is empty.

**Pre-existing work intact:** t1's survivors are not reverted by Iteration 3. `src/game/censusEngine.ts` and `src/game/damnatioEngine.ts` have no diff `668326c..HEAD`; `httpRateLimit`'s pre-existing limits/sweep/clientAddress tests H1–H9 still pass; `server.ts` admission block is byte-identical apart from the single tier-expression line and its comment (diff +9 lines total in the file); `requireLocalLlmConfig` / `LLM_CONFIG_LOOPBACK_ONLY` still present (`server.ts:838-849`); `trust proxy` still unset; `docParityRegistry`'s `http-admission-limits` row intact. External commits did modify `src/game/markusLedger.ts`, `saveSystem.ts`, `strategyEngine.ts`, `docParityRegistry.ts` for their own features (not reverts); those are external-stream changes, evidenced by the commit log above.

## 11. Commands run (summary; exact outcomes in sections above)

| Command | Exit |
| :--- | :--: |
| `git rev-parse HEAD` / `git status --porcelain` / `git diff --stat` (multiple snapshots) | 0 |
| `npm run lint` (HEAD `0f540ff`, 20:04:07Z) | 0 |
| `npm test` (HEAD `0f540ff`, 20:04:09Z) | 0 — 1891/1891, 0 fail |
| `npm run build` (HEAD `0f540ff`, 20:04:25Z) | 0 |
| `npm run lint` (HEAD `3717e92`, 20:08:35Z) | 0 |
| `npm test` (HEAD `3717e92`, 20:08:38Z) | 0 — 1891/1891, 0 fail |
| `npm run build` (HEAD `3717e92`, 20:08:56Z) | 0 |
| `./node_modules/.bin/tsx --test src/game/httpRateLimit.test.ts src/game/httpRateLimit.server.test.ts` | 0 — 16/16 |
| `./node_modules/.bin/tsx --test src/game/docs.test.ts src/game/docParityRegistry.test.ts` | 0 — 170/170 (read-only observation) |
| `./node_modules/.bin/tsx /tmp/t8/probe-unit.ts` | 0 — all checks as reported |
| `node /tmp/t8/probe-http.mjs` | 0 — `TOTAL FAILS 0` |
| `node /tmp/t8/probe-http-edge.mjs` | 0 — results as tabled |
| `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/run-e2e.mjs --tier=1 --swiftshader --json=/tmp/t8-e2e.json` | started 20:04:31Z; 3/122 tests observed all FAIL (CDP WebSocket closed); stopped via background-job SIGTERM ~20:08Z; no JSON written |
| `git diff 668326c..HEAD -- package.json package-lock.json` | 0 — empty |
| `git stash list` | 0 — empty |

## 12. Final verdict

**Iteration 3 PASSES independent verification** on every contracted criterion: the two HTTP residuals are closed and independently reproduced against the live app, the full gates are green on the combined tree at both recorded HEADs (1891/1891 tests), the no-op disposition is truthful, the narrowed docs are accurate (one low-severity wording nuance), and the tree audit cleanly separates external arena/governance work from Iteration 3. **No blocker.** The only criterion not demonstrated is the full browser E2E tier, which is environment-blocked by repeated CDP WebSocket closure and is reported as an attempted, unobserved run — not claimed as a pass.
