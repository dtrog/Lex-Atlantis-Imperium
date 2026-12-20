# Review — SECURITY round 1 (t9): SV-F1 route tiering + SV-F2 key ceiling

> **Task:** t9 (review, round 1) · **Reviewer:** reviewer · **Attempt:** a04ace21-7c42-4ccf-8d43-8ba38055d907 · **Date:** 2026-12-15 evening CET
> **Reviewed task:** t4 (Implementation SECURITY, attempt from `impl-security.md`).
> **Inputs read:** `02-iteration-contracts.md` §1 (Contract A) / §2 (Contract B), `impl-security.md`, `07-verification-report.md`, `docs/reviews/improvement-sprint-2/review-server-r1.md` (§6.3 F1 / F2 detail), the code and tests, and the range diff `git diff 668326c..HEAD` for `server.ts`, `src/game/httpRateLimit.ts`, `src/game/httpRateLimit.test.ts`, `src/game/httpRateLimit.server.test.ts`.
> **Tree state during review:** HEAD `3717e92`; `server.ts` and the three limiter files are clean against HEAD (not modified in the worktree). The security code is byte-identical to the t4 result (landed by the integrator in `dc026f3`; the commit stat for it is exactly the five t4 files). I changed no product code; the only file written is this report.
> **Verdict: NEEDS REVISION (fail).** SV-F2 is sound and SV-F1 is correct for every normal-form spelling, but **SV-F1 is still bypassable by a request-target spelling Express routes to the LLM handler**: an absolute-form request target (`POST http://host/api/chat HTTP/1.1`). It reaches the chat handler with `RateLimit-Limit: 60` (general bucket) instead of `12` (LLM bucket), violating Contract A no-bypass rule **N2** and the review acceptance criterion "cannot be bypassed by another router-accepted spelling".

---

## 1. Findings

### F-1 — **high** (blocking) — absolute-form request target reaches an LLM handler on the general bucket

| | |
| :--- | :--- |
| **File:line** | `src/game/httpRateLimit.ts:104-114` (`canonicalRoutePath`), used at `src/game/httpRateLimit.ts:123-126` (`isLlmRoute`) and `server.ts:763` (`isLlmRoute(req.originalUrl || req.url || '')`); contract rule `docs/reviews/improvement-sprint-3/02-iteration-contracts.md:176` (N2) |
| **Severity** | **high** — a bypass of the accepted SV-F1 fix, same defect class and same 5× relaxation (60/min general instead of 12/min LLM) that SV-F1 was accepted to close |
| **Status** | confirmed against the **real server** (raw socket) and against a standalone **Express 4.22.3** app built with the repo's `express` |

**Problem.** `canonicalRoutePath` only understands an origin-form path (`/api/chat…`). Express matches routes on `parseurl(req).pathname`, which for an absolute-form request target (`POST http://127.0.0.1:<port>/api/chat HTTP/1.1`, RFC 9112 §3.2.2 request-target form accepted by Node's HTTP server) yields `/api/chat`, so the request is routed to `app.post('/api/chat', …)` and reaches the LLM handler. But `req.originalUrl` keeps the whole absolute URI (`http://127.0.0.1:<port>/api/chat`), and `canonicalRoutePath` turns it into `http:/127.0.0.1:<port>/api/chat` (scheme+authority kept, `//` collapsed), which is not in `LLM_ROUTES`. `server.ts:763` therefore selects `generalApiBucket`. The request consumes a **general** token (limit 60) and reaches the paid handler — the request never touches `llmApiBucket`.

**Reproduction A — real server** (`/tmp/rv-probe/realserver.mjs`: spawned `node --import tsx server.ts` with `PORT=0 HOST=127.0.0.1 DISABLE_HMR=true`, body `{}`, `Content-Type: application/json`; response headers shown):

| Raw request line | Status / body | `RateLimit-Limit` | `RateLimit-Remaining` |
| :--- | :--- | :---: | :---: |
| `POST /API/CHAT` (control) | 400 `{"error":"Message text is required."}` | **12** | 11 |
| `POST http://127.0.0.1:49996/api/chat` | 400 `{"error":"Message text is required."}` | **60** | 59 |
| `POST http://127.0.0.1:49996/API/CHAT/?x=1` | 400 `{"error":"Message text is required."}` | **60** | 58 |
| `POST /api/chat` (control) | 400 `{"error":"Message text is required."}` | **12** | 10 |

The `400 Message text is required.` is produced by the real `/api/chat` handler (`server.ts:904`), i.e. the handler **was reached**; the same requests with a real `message` would proceed to the provider path. The general bucket's `RateLimit-Remaining` 59 → 58 confirms the absolute-form requests were charged to `generalApiBucket`, not `llmApiBucket`.

**Reproduction B — Express 4.22.3 isolation** (`/tmp/rv-probe/probe.mts`: `app.use('/api', …)` header middleware identical in shape to the server limiter + `express.json()` + one `app.post` per `LLM_ROUTES` member, raw TCP requests): absolute-form rows `http://127.0.0.1:<port>/api/chat`, `http://example.com/api/chat?x=1`, `HTTP://127.0.0.1:<port>/API/CHAT/` all returned **200 with the route handler hit** and tier computed **`general`** (`canonicalRoutePath` → `http:/…`). Every origin-form row that reached a handler was classified `llm` (see §2).

**Why the tests do not catch it.** H10/H11 only feed origin-form strings; H12 (`src/game/httpRateLimit.server.test.ts:88-116`) uses `fetch`, whose URL serialiser cannot send an absolute-form request target to an origin server. The verifier's edge-form probe (`07-verification-report.md:107-113`) used raw `node:http` but only origin-form `path` values, so this spelling was never exercised.

**Impact.** Any LAN peer able to open a raw TCP socket (curl `--request-target`, netcat, a custom HTTP client) can drive `/api/chat` (and every other paid route) at the final general tier of **60 requests/min instead of 12** without spending LLM-bucket tokens, and exhausting the LLM bucket through normal calls does not gate these requests. General 60/min still applies, `trust proxy` remains unset and the loopback default is unaffected — so this is a **high** finding rather than an outage, but it defeats the security fix under review and directly fails acceptance ("cannot be bypassed by another router-accepted spelling") and N2.

**Required fix.**
1. Reduce the tier-classification input to the pathname Express matches before the exact lookup — extend `canonicalRoutePath` to strip an optional absolute-form prefix before the existing query/fragment cut, e.g. `^[a-z][a-z0-9+.-]*:\/\/[^/?#]*` (case-insensitive) removed from the front of the string, then apply the existing steps (a resulting empty/`?`-leading remainder canonicalises to `''`/`'/'` and stays general; `/api/chat` after stripping gives the LLM tier). Keep the function pure (no timers/RNG/express; H9 must stay green) and keep the origin-form behaviour of H10/H11 unchanged. Equivalently, normalise to the pathname in `server.ts:763` before calling `isLlmRoute`, but the pure-classifier route is preferred because it keeps one source of truth. Do not enable `strict routing`/`case sensitive routing` as a workaround (it would change the route table's behaviour, forbidden by N6).
2. Add regression coverage that would fail before the fix: (a) pure H10/H11 cases for `http://host/api/chat`, `HTTP://host/API/CHAT/?x=1`, `http://host/api/docs` (general), and (b) a raw-socket or `node:http`-with-absolute-`path` server test (the existing `fetch`-based H12 cannot send this form) asserting `POST http://127.0.0.1:<port>/api/chat` with body `{}` returns the handler's `400 {"error":"Message text is required."}` **and** `RateLimit-Limit: 12`, while absolute-form `/api/docs` (or `/api/llm-config`) stays `60`.
3. Contract note for the architect/captain: §1.3's binding steps currently stop at origin-form; add the absolute-form stripping step to the contract text so the fix is not merely review-imposed.

No other blocking or non-blocking code defect was found. Section 3 lists the parts verified sound.

---

## 2. SV-F1 — what was verified sound (evidence)

**Diff scope.** `git diff 668326c..HEAD -- server.ts` is exactly one hunk inside the admission middleware: the old `pathOnly = (req.originalUrl || req.url || '').split('?')[0]` + `isLlmRoute(pathOnly)` is replaced by the contract comment and `const bucket = isLlmRoute(req.originalUrl || req.url || '') ? llmApiBucket : generalApiBucket;` (`server.ts:763`). `clientAddress(req)` (`:756`), `bucket.take(peer)` (`:764`), the three `RateLimit-*` headers, the 429 + `Retry-After` + JSON body and `return next()` are byte-identical. `app.use(express.json({ limit: '1mb' }))` is still at `server.ts:778`, immediately after the single limiter at `:755`; the `/api` 404 handler and error handler remain later. `git show dc026f3 --stat` for the security files lists only `server.ts`, `src/game/httpRateLimit.ts`, `src/game/httpRateLimit.test.ts`, `src/game/httpRateLimit.server.test.ts`, `docs/reviews/improvement-sprint-3/impl-security.md`.

**Normal-form matching (probe B, Express 4.22.3).** All of these reached a handler and were classified `llm`: `/api/chat`, `/API/CHAT`, `/api/chat/`, `/API/CHAT/`, `/api/Chat`, `/api/chat?x=1`, `/API/CHAT?x=1`, `/api/chat/?x=1`, `/api/chat#frag`, `/api/chat?x=1#frag`, `/api/chat?`, `/api/chat/?a=1&b=2#z`, `/api/geopolitics-news/AUTO`, `/api/geopolitics-news/auto/`, `/API/GEOPOLITICS-NEWS/AUTO/?q=1`. This matches Express's default router semantics: case-insensitive, one optional trailing slash, query/fragment outside the path. (The `#frag` case is notable: `parseurl` treats `#…` as a hash and Express still routes to the handler; `canonicalRoutePath` cuts at `#`, so it is correctly LLM.)

**Non-routed spellings.** `/api//chat`, `/api/chat//`, `/api/geopolitics-news//auto` → Express 404, tier `llm` (defensive, stricter; contract permits). `/api/./chat`, `/api/x/../chat`, `/api/chat/.`, `/api/chat/..`, `/api/%63hat`, `/api/chat%2F`, `/api/chat%2f`, `/api/chat%3Fx`, `/api/chat;x=1`, `/api/chat;`, `/api/chat%00`, `/api/chat\`, `/api/chat/extra`, `/api/chat/extra/`, `/api/chatx`, `/apichat`, `//api/chat` → 404 and tier `general`/no middleware; none reaches a handler → no bypass. These agree with the contract's "no percent-decode, no dot-segment resolution" and with the verifier's edge-form table (`07-verification-report.md:109-112`).

**Code.** `canonicalRoutePath` (`httpRateLimit.ts:104-114`) implements contract §1.3 steps 1–6 verbatim (including the `'/'` guard and `.replace(/\/+$/, '')` only when length > 1). `isLlmRoute` (`:123-126`) is `LLM_ROUTES.has(canonicalRoutePath(path))` with the non-string/empty guard. `LLM_ROUTES` (`:74-93`) is unchanged: the same 18 lower-case strings, still `ReadonlySet<string>`. `server.ts` has zero `app.set(` calls; `trust proxy` appears only in the comment at `:750`; `clientAddress` is unchanged; `requireLocalLlmConfig` (`server.ts:840-849`) is unchanged and still outside this diff; `X-Forwarded-For` is never consulted. Route table unchanged: 19 `app.post('/api/…')` = 18 `LLM_ROUTES` + `/api/llm-config`, 2 `app.get` (`/api/llm-config`, `/api/docs`), pinned by H15 (`httpRateLimit.test.ts` H15).

**Do the alias tests fail without the fix?** Yes by construction and by the t4 capture: pre-fix `isLlmRoute` (`668326c:src/game/httpRateLimit.ts`, `LLM_ROUTES.has(pathOnly)`) returns `false` for `/API/CHAT`, `/api/chat/`, `/API/CHAT?x=1`, `/api/chat/?x=1`, `/api//chat`, `/Api/Audience/`; H10/H11 fail at import (`canonicalRoutePath`/`MAX_TRACKED_KEYS` not exported) and H12 fails on the first row (`RateLimit-Limit` 60 ≠ 12), consistent with `impl-security.md:70-72`. H1–H9 and the `clientAddress` test are byte-untouched by the diff (only imports + new tests appended after H9).

**Independent test run (current tree).** `./node_modules/.bin/tsx --test src/game/httpRateLimit.test.ts src/game/httpRateLimit.server.test.ts` → **tests 16, pass 16, fail 0, cancelled 0, skipped 0, todo 0, duration_ms 6847** (H12 itself 1712 ms; real server boot on loopback, exit clean).

**General limiting still applies.** H12 rows: `/api/docs`, `/API/DOCS`, `/api/llm-config`, `/API/LLM-CONFIG/` → `RateLimit-Limit: 60` and status 200; `/api/chat` and its aliases → 12. My probe B showed the same split for origin-form requests. The 60/min general tier, 12/min LLM tier, header set and 429 body are unchanged from baseline.

**No live provider calls.** H12 sends only GETs for the tier matrix and two POSTs with body `{}` to `/API/CHAT` and `/api/chat/`; the handler at `server.ts:904` returns `400 {"error":"Message text is required."}` before `hasAnyConfiguredProvider()` (`server.ts:~925`) and before any failover/provider call. No non-empty `message` is ever sent in any limiter test.

---

## 3. SV-F2 — verified sound

**Code** (`httpRateLimit.ts:59-67, 195-224, 226-275`):
- `export const MAX_TRACKED_KEYS = 512` (`:67`), previously private.
- New-key branch (`:231-239`): when the key is absent and `buckets.size >= MAX_TRACKED_KEYS`, `sweepIdle(nowMs)` runs first (strict `nowMs - lastRefillMs > RATE_LIMIT_IDLE_MS`, `:199`), then `while (buckets.size >= MAX_TRACKED_KEYS)` evicts via `evictLeastRecentlySeen()` until there is room, then inserts the fresh bucket `{ tokens: capacity, lastRefillMs: nowMs }`. Since the insert happens only after the loop, `size()` is ≤ 512 after every `take` (at cap: size 512 → sweep/evict to ≤511 → insert → ≤512).
- `evictLeastRecentlySeen` (`:209-224`): minimum `lastRefillMs`, ties by ascending lexicographic `bucketKey` (`bucketKey < victimKey`), never Map insertion order; returns `false` only for an empty map. Deterministic.
- Existing-key branch (`:240-244`) never evicts anything; existing keys are never victims of their own `take`.
- Periodic sweep is now only `if (nowMs - lastSweepMs >= SWEEP_INTERVAL_MS) sweepIdle(nowMs)` (`:272`); the old `|| buckets.size > MAX_TRACKED_KEYS` forced trigger is gone, and the once-a-minute cadence is otherwise unchanged (H5 green). A cap-triggered `sweepIdle` also sets `lastSweepMs = nowMs`, exactly as the old forced sweep did; this is "at most once a minute" housekeeping and not a regression.
- Limits/token maths/decision fields, `clientAddress`, loopback helpers and the module's purity are untouched (H9 green: no express/node:http/timers/RNG).

**Tests.** H13 floods 600 distinct keys at a frozen clock, asserts `size() <= MAX_TRACKED_KEYS` after **every** take, final size 512, and the lexicographically smallest evicted key restarts fresh (`remaining === 1` at capacity 2). H14 proves (a) LRU-not-oldest (refreshed `peer-000` survives with its token spent, `peer-001` is evicted and restarts fresh at capacity 3) and (b) sweep-first (after `RATE_LIMIT_IDLE_MS + 1` idle, a new peer sweeps all 512 idle entries, size 1). H1–H9 unchanged and green.

**Independent probe** (`/tmp/rv-probe/svf2.mts`, exit 0):
```
MAX_TRACKED_KEYS 512 peak 512 final 512
evicted smallest restarts fresh (expect 1): 1 size 512
after LRU: size 512 p-000 remaining 0 p-001 remaining 2   (p-000 survived and was drained; p-001 evicted and fresh at capacity 3)
sweep-first size (expect 1) 1
existing at cap: size 512 remaining 3                     (capacity 5, key used once at t=0 then again at t=10: survived, not evicted)
```
Consistent with the code and with the verifier's 5,000-key probe (`07-verification-report.md:19,117+`). No cap, eviction or sweep defect found. The only accepted residual is the contract's own policy: an evicted key's next request starts with a full bucket (inherent to eviction; noted, not a finding).

---

## 4. Acceptance criteria

| Criterion | Result | Evidence |
| :--- | :---: | :--- |
| SV-F1 normalisation matches Express routing semantics | **Pass** | §2: case, single trailing slash, query, fragment, combinations route to handler and classify `llm`; non-routed spellings stay general/404. |
| **SV-F1 cannot be bypassed by another router-accepted spelling** | **FAIL (F-1)** | Absolute-form request target reaches the real `/api/chat` handler with `RateLimit-Limit: 60`; §1. |
| Each alias test fails without the fix | **Pass** | Old exact-match `isLlmRoute` returns false for `/API/CHAT`, `/api/chat/`, `/API/CHAT?x=1`, `/api/chat/?x=1`, `/api//chat`, `/Api/Audience/`; H10/H11 fail at import pre-fix; H12 first row 60≠12 (`impl-security.md:70-72`). |
| General limit still applies | **Pass** | H12: docs/llm-config (and case aliases) `RateLimit-Limit: 60`; 60/min and 12/min configs, headers, 429 bodies unchanged. |
| Trust proxy stays unset; no auth weakening | **Pass** | `trust proxy` only in comment `server.ts:750`; no `app.set(`; `clientAddress`, `requireLocalLlmConfig`, bind defaults untouched; range diff `server.ts` = admission line only. |
| SV-F2 hard cap with deterministic eviction; map never exceeds it; sweep intact | **Pass** | §3 code + H13/H14 + independent probe; peak 512 under 600 distinct keys; LRU/tie-break/sweep-first/existing-key behaviour confirmed. |
| No live LLM calls in tests | **Pass** | H12 GET matrix + POST `{}` → 400 at `server.ts:904` before provider-config check; no non-empty message sent. |
| No docs/component edits by the implementer | **Pass** | `git show dc026f3 --stat` for security files = the 4 code/test files + its own `impl-security.md`; README/annex edits are t7 (DOCS), not t4. |
| Nothing committed (by t4) | **Pass** | HEAD was `668326c` throughout t4 per its log; the fix was later swept into integration commit `dc026f3` by the integrator, not by t4. No reset/checkout. |
| Arena lane untouched | **Pass** | t4's file set contains no `src/game/arena*`, `raceEngine`, `cursus*`, `saveSystem`, `types` or component file; range diff restricted to the four security files. |

**Independent commands run in this review (read-only):**
- `git diff 668326c HEAD -- server.ts` / `-- src/game/httpRateLimit.ts` / `-- src/game/httpRateLimit.test.ts` (hunk inspection).
- `git show dc026f3 --stat -- <security files>`.
- `./node_modules/.bin/tsx --test src/game/httpRateLimit.test.ts src/game/httpRateLimit.server.test.ts` → 16/16 pass, exit 0.
- `node --import tsx /tmp/rv-probe/probe.mts` → Express 4.22.3 alias matrix (BYPASS rows for absolute-form only; all origin-form routed rows `llm`).
- `node /tmp/rv-probe/realserver.mjs` → real server raw-socket absolute-form probe (60 vs 12, handler 400 reached).
- `node --import tsx /tmp/rv-probe/svf2.mts` → SV-F2 cap/eviction probe.

---

## 5. Disposition

- **SV-F2: accepted.** No change required.
- **SV-F1: needs revision.** Fix F-1 (absolute-form request-target normalisation in the tier classifier, plus regression tests that fail before the change, pure and raw-socket server-level), then resubmit for round 2. All other SV-F1 aspects reviewed here are correct and should be preserved.
- Non-blocking note for the docs owner (no action this round): if the wording says "every spelling Express routes to a paid handler is charged the LLM tier" (`docs/ai-architecture-multi-llm-and-testing.md:25`), it is currently inaccurate for absolute-form targets until F-1 is fixed.
