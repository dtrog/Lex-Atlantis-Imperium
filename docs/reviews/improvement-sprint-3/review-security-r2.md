# Review — SECURITY round 2 (t15): SV-F1 absolute-form repair + SV-F2 regression check

> **Task:** t15 (review, round 2) · **Reviewer:** reviewer · **Attempt:** 334d5db4-6ad4-4325-a7b6-ff5faabc22d4 · **Date:** 2026-12-15 evening CET
> **Reviewed task:** t14 (repair round 2, closing `review-security-r1.md` F-1).
> **Inputs read:** `docs/reviews/improvement-sprint-3/review-security-r1.md` (my round-1 finding F-1), `02-iteration-contracts.md` §1/§2 (now with the absolute-form amendment), `impl-security.md` §7, the uncommitted diff of `src/game/httpRateLimit.ts`, `src/game/httpRateLimit.test.ts`, `src/game/httpRateLimit.server.test.ts`, and the code/tests at HEAD.
> **Tree state during review:** HEAD `3717e92`; t14's diff is **uncommitted**: `src/game/httpRateLimit.ts` (+9/−1: 7 comment lines + the one-line prefix strip), `src/game/httpRateLimit.test.ts` (+19), `src/game/httpRateLimit.server.test.ts` (+89), `docs/reviews/improvement-sprint-3/impl-security.md` (§7 appended). `server.ts` unchanged (`223febbe…`, hash verified). While I reviewed, the architect/captain amended `02-iteration-contracts.md` §1.3 rule 2 and the reference implementation to include the absolute-form prefix strip (working-tree edit, not t14's). I changed no product code; the only file written is this report.
> **Verdict: PASS** — F-1 is closed. The absolute-form request target is now classified into the LLM tier and reaches the handler with the LLM limit, origin-form behaviour is unchanged, the new tests fail before the fix and pass after, SV-F2 and all other invariants are intact, and no new router-accepted spelling bypass was found. No findings.

---

## 1. F-1 closure — code

`src/game/httpRateLimit.ts:111-121` (before the fix line 113 was `let out = path;`):

```ts
export function canonicalRoutePath(path: string): string {
  if (typeof path !== 'string' || path.length === 0) return '';
  let out = path.replace(/^[a-z][a-z0-9+.-]*:\/\/[^/?#]*/i, '');
  const q = out.indexOf('?');
  ...
```

Review of the regex `^[a-z][a-z0-9+.-]*:\/\/[^/?#]*` (`i`):

- **Anchored** at the start (`^`), case-insensitive scheme → `HTTP://…`, `Https://…` covered; RFC 3986 scheme characters (`[a-z][a-z0-9+.-]*`) covered.
- **Authority** `[^/?#]*` consumes userinfo, host, port, IPv6 brackets, until the first `/`, `?` or `#` — exactly where Express/`parseurl`'s pathname begins. Examples in the tests and probes: `http://host/api/chat`, `https://user:pass@host:8443/api/chat?x=1#frag`, `http://127.0.0.1:<port>/api/chat`, `HTTP://127.0.0.1:<port>/API/CHAT/?x=1`, `http://host?x=1` → `''`.
- **Before** the existing `?`/`#` cut, so `http://host/api/chat?x=1` strips to `/api/chat?x=1` then to `/api/chat`; a remainder that is empty or starts with `?`/`#` yields `''` and stays general (`http://host`, `http://host?x=1` → `''`; Express's pathname `/` is not a paid route).
- **Origin-form untouched:** an origin-form target starts with `/`, so the anchored regex cannot fire; all H10/H11 origin rows and `isLlmRoute` results are unchanged (targeted run + probe). No new false positives (e.g. `/api/chat/extra` stays `/api/chat/extra` → general).
- **Purity:** no timers/RNG/express added (H9 green); `isLlmRoute` (`:130-133`) unchanged; `LLM_ROUTES` still 18.
- `server.ts` was **not** changed by t14: still `isLlmRoute(req.originalUrl || req.url || '')` at `:763`; no `app.set(...)`; `trust proxy` only in the comment at `:750`; `express.json` still at `:778` after the single limiter at `:755`.

---

## 2. F-1 closure — independent behavioural evidence

**Real server, raw TCP sockets** (`/tmp/rv-probe/r2.mjs`: spawned `node --import tsx server.ts` with `PORT=0 HOST=127.0.0.1 DISABLE_HMR=true`; body `{}` for POST; fresh process; output verbatim):

| Method + request target (raw request line) | Status | `RateLimit-Limit` | Body |
| :--- | :---: | :---: | :--- |
| `POST http://127.0.0.1:<port>/api/chat` | **400** | **12** | `{"error":"Message text is required."}` |
| `POST HTTP://127.0.0.1:<port>/API/CHAT/?x=1` | **400** | **12** | `{"error":"Message text is required."}` |
| `POST https://127.0.0.1:<port>/api/chat` | **400** | **12** | `{"error":"Message text is required."}` |
| `POST http://127.0.0.1:<port>/api//chat` | 404 (not routed) | 12 | `{"error":"API route not found."}` (defensive LLM) |
| `POST http://127.0.0.1:<port>/api/chat/extra` | 404 | 60 | general (not a paid handler) |
| `GET http://127.0.0.1:<port>/api/docs` | 200 | 60 | docs JSON |
| `GET http://127.0.0.1:<port>/API/DOCS/` | 200 | 60 | docs JSON |
| `GET http://127.0.0.1:<port>/api/llm-config` | 200 | 60 | registry metadata |
| `POST /API/CHAT` (control) | **400** | **12** | `{"error":"Message text is required."}` |
| `GET /api/docs` (control) | 200 | 60 | docs JSON |

The 400 is the real `/api/chat` handler (`server.ts:905-906`) rejecting the empty body before any provider check — i.e. the absolute-form target now **reaches the handler on the LLM bucket** (the round-1 repro returned the same 400 with `RateLimit-Limit: 60`). `https://` absolute-form behaves the same (the regex is scheme-agnostic). Absolute-form general routes remain general (60), and origin-form controls are unchanged.

**Standalone Express 4.22.3 matrix** (`/tmp/rv-probe/probe.mts`, `app.use('/api', …)` tier middleware + one `app.post` per route, raw TCP): the three rows that were tier `general` with handler hit before the fix — `http://127.0.0.1:<port>/api/chat`, `http://example.com/api/chat?x=1`, `HTTP://127.0.0.1:<port>/API/CHAT/` — now print **tier `llm`, handler hit**. All origin-form rows are unchanged (`llm` when routed to a paid handler, `general`/404 otherwise; `/api/llm-config` general is expected — it is not a paid route). The probe's only printed `BYPASS?` row is `/api/llm-config` (tier `general`, handler hit), which is correct and was never a paid route; no unexpected bypass row remains.

**Other absolute-URI-like spellings checked — not bypasses:**

| Request target | Real server result | Why no bypass |
| :--- | :--- | :--- |
| `POST http:/api/chat` | Node `400 Bad Request`, no `RateLimit-*` header, handler not reached | Node's HTTP parser rejects a non-`//` absolute URI before Express (`http:` without authority); Express never routes it |
| `POST http:api/chat`, `POST foo:/api/chat` | same Node 400, no header, handler not reached | same |
| `POST //127.0.0.1:<port>/api/chat` | 404 `API route not found.`, no `RateLimit-*` header, handler not reached | scheme-relative target does not match the `/api` mount or any route; no handler → no spend |
| `POST http://127.0.0.1:<port>/api//chat` | 404, `RateLimit-Limit: 12` | duplicate-slash spelling classified LLM defensively (contract §1.3); never routed |
| `/api/%63hat`, `/api/chat%2F`, dot segments, `;` params, backslash | 404, general, not routed (round-1 probe, unchanged by the anchored strip) | no handler reached |

So no spelling Express routes to a paid handler was found that consumes the general bucket.

---

## 3. Tests — fail before the fix, pass after

Diff read in full. Only test additions; H1–H9 and the existing origin-form assertions are untouched.

- **H10** (`src/game/httpRateLimit.test.ts:205-214`, added to the existing H10): `canonicalRoutePath('http://host/api/chat') === '/api/chat'`, `'HTTP://host/API/CHAT/?x=1' → '/api/chat'`, `'http://host/api/docs' → '/api/docs'`, `'https://user:pass@host:8443/api/chat?x=1#frag' → '/api/chat'`, `'http://host/api//chat' → '/api/chat'`, `'http://host' → ''`, `'http://host?x=1' → ''`.
- **H11** (`:246-254`, added to the existing H11): absolute-form `isLlmRoute` true for `/api/chat`, `HTTP://host/API/CHAT/?x=1`, `http://host/api/audience/`; false for `http://host/api/docs`, `https://host/api/llm-config`, `http://host/api/chat/extra`, `http://host`; `LLM_ROUTES.size === 18` still asserted.
- **H16** (`src/game/httpRateLimit.server.test.ts:181-214`, new; helper `rawHttpRequest` at `:86-119` using `node:net`): boots the real server on `PORT=0` loopback, sends raw HTTP/1.1 requests (which `fetch` cannot produce for absolute-form), and asserts for `POST http://127.0.0.1:<port>/api/chat` and `POST HTTP://127.0.0.1:<port>/API/CHAT/?x=1` with body `{}`: status **400**, body `{"error":"Message text is required."}`, header `RateLimit-Limit: 12`; and for `GET http://127.0.0.1:<port>/api/docs` and `/api/llm-config`: status **200**, `RateLimit-Limit: 60`. Spend-free: only the empty `{}` body (rejected at `server.ts:905-906` before `hasAnyConfiguredProvider()` / any provider call); no non-empty `message` is ever sent. Server is stopped in `finally` (SIGTERM then SIGKILL). Helper is loopback-only, `Connection: close`, reads to EOF, rejects on socket error/malformed response.
- **Pre-fix failure:** H10/H11 would fail before the one-line change because the old code returned `http:/host/api/chat` / `isLlmRoute` false (t14 captured `actual: 'http:/host/api/chat'`, `actual: false`; H16 `60 !== 12`). This follows directly from the old `canonicalRoutePath` (`let out = path`, query/fragment cut only) and is consistent with my round-1 repro; I independently reproduced the post-fix pass below.

**Commands run in this review (read-only; current worktree = HEAD + t14 repair):**

| Command | Exit | Result |
| :--- | :---: | :--- |
| `./node_modules/.bin/tsx --test src/game/httpRateLimit.test.ts src/game/httpRateLimit.server.test.ts` | **0** | `tests 17, pass 17, fail 0, cancelled 0, skipped 0, todo 0, duration_ms 6897.8` — H1–H15 + **H16** + `clientAddress` |
| `npm run lint` | **0** | `tsc --noEmit` clean |
| `npm test` | **0** | `tests 1892, pass 1892, fail 0, cancelled 0, skipped 0, todo 0, duration_ms 14984.7` |
| `node --import tsx /tmp/rv-probe/probe.mts` | 0 | Express matrix: absolute-form rows now `llm`; all origin-form routed rows `llm`; no bypass row |
| `node /tmp/rv-probe/r2.mjs` | 0 | real-server table in §2 |
| `node --import tsx /tmp/rv-probe/svf2.mts` | 0 | `MAX_TRACKED_KEYS 512 peak 512 final 512`; evicted smallest restarts fresh; LRU-not-oldest (`p-001` fresh, refreshed `p-000` survived); sweep-first size 1; existing key at cap survives (size 512) |
| `shasum -a 256` of the four files | — | matches `impl-security.md` §7: `httpRateLimit.ts ffcf31fa…`, `.test.ts b975cfaf…`, `.server.test.ts b73c0d29…`, `server.ts 223febbe…` |

---

## 4. Regression check

- **Diff is minimal:** `src/game/httpRateLimit.ts` changed only by the doc comment (+7 lines) and the one regex line; no other logic touched. SV-F2 code (`MAX_TRACKED_KEYS`, `sweepIdle`, `evictLeastRecentlySeen`, cap branch, periodic sweep) is byte-identical to the round-1-verified version; independent SV-F2 probe results are identical (§3), H13/H14/H5/H9 green.
- **General limit still applies:** absolute-form `/api/docs`, `/API/DOCS/`, `/api/llm-config` → 60/200; `/api/chat/extra` absolute → 60/404; origin-form controls unchanged; H12 green. Limits, headers, 429 body, buckets, `clientAddress`, `requireLocalLlmConfig`, bind defaults unchanged (`server.ts` hash identical to t4's `223febbe…`; `git diff` has no `server.ts` change).
- **Trust proxy / auth:** still only the comment at `server.ts:750`; no `app.set(`; `X-Forwarded-For` never consulted; no auth weakening (no change to `requireLocalLlmConfig` or route table; 19 POST routes = 18 `LLM_ROUTES` + `/api/llm-config`, H15 green).
- **No live LLM calls:** H16 sends only GETs and `{}` POSTs; the 400 is produced at `server.ts:905-906` before provider-config check/provider call.
- **Scope of t14:** actual edits — `src/game/httpRateLimit.ts`, `src/game/httpRateLimit.test.ts`, `src/game/httpRateLimit.server.test.ts`, `docs/reviews/improvement-sprint-3/impl-security.md` (§7 log appended). The test files are part of the SECURITY-owned module scope (contract §7.2) and were required by F-1's acceptance ("add regression tests"); the task update's `changedPaths` listing only `httpRateLimit.ts` is a task-metadata artefact, not an out-of-scope edit. No README/annex change by t14 (their one-line t7 diffs are unchanged), no parity/`DOCUMENTATION.md`/component/e2e edit, no `docs/plans/living-arena` edit. No commit/reset: HEAD still `3717e92`; t14's files remain uncommitted. Arena lane untouched. The contract amendment request was fulfilled externally: `02-iteration-contracts.md` §1.3 rule 2 + reference implementation now include the prefix strip (uncommitted working-tree edit by architect/captain, not t14).
- **DOCS consistency:** with this repair the annex sentence "every spelling Express routes to a paid handler … is charged the LLM tier, never the general one" (`docs/ai-architecture-multi-llm-and-testing.md:25`) is now true (see review-docs-r1.md D-1).

---

## 5. Acceptance criteria

| Criterion | Result | Evidence |
| :--- | :---: | :--- |
| SV-F1: alias normalisation matches Express routing semantics; each alias test fails without the fix; general limit still applies; trust proxy stays unset; no auth weakening | **PASS** | §1–§3: absolute-form prefix strip closes F-1; real-server absolute-form paid targets → handler 400 + `RateLimit-Limit: 12` (was 60); https/uppercase/port/credentials variants covered; origin-form unchanged; H10/H11/H16 fail pre-fix (t14 capture + round-1 repro) and pass now; general routes 60; `trust proxy` comment-only; `server.ts` hash unchanged. |
| SV-F2: hard cap with deterministic eviction, test that the map never exceeds it, sweep intact | **PASS** | Code untouched; H13/H14/H5/H9 green in 17/17 targeted and 1892/1892 full runs; independent probe peak/final 512, LRU, sweep-first, existing-key survival. |
| No live LLM calls in tests | **PASS** | H16/H12 only GET + `{}` POST → 400 at `server.ts:905-906` before provider check; no non-empty `message`. |
| No docs/component edits by the implementer; nothing committed; arena lane untouched | **PASS** | t14 files: `httpRateLimit.ts`, two limiter test files, `impl-security.md` §7 only; HEAD `3717e92`, all uncommitted; no arena/component/e2e/parity edits. |

---

## 6. Residual notes (non-blocking, no action)

- **N-1.** An absolute URI without `//` (e.g. `POST http:/api/chat HTTP/1.1`) is rejected by Node's HTTP parser with 400 before Express, so it never reaches a handler and needs no classifier handling; documented here so the boundary of the fix is clear.
- **N-2.** Duplicate-slash paid-path spellings under an absolute-form target (`http://host/api//chat`) remain defensively LLM at 404 (intended, stricter); `http://host/api/chat/extra` stays general 60.
- **N-3.** The regex is anchored and linear (`[^/?#]*` is terminal, no backtracking risk); input length is bounded by Node's header/URL limits. No ReDoS concern.
- **N-4.** The contract amendment is present in the working tree; it should be included in the integration commit alongside t14's files so the binding text and code agree.

---

## 7. Disposition

- **t14 repair: pass.** F-1 closed; SV-F1 and SV-F2 satisfy their contracts and the no-bypass rule; no regression. No further repair needed. Integration should commit t14's four files together with the already-landed t7 docs and the contract amendment.
