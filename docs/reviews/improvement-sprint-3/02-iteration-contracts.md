# 02 — Iteration 3 Contracts: HTTP admission residuals (SV-F1, SV-F2), audit disposition, obligations

> **Task:** t3 (contracts) · **Author:** architect · **Attempt:** 93040150-f183-426c-b6ce-528573db6f3e · **Date:** 2026-12-15 evening CET
> **Inputs:** `00-rebaseline.md` (t1), `01-red-team-audit.md` (t2), `docs/reviews/improvement-sprint-2/review-server-r1.md` §6.3/§10 (SV-F1/SV-F2 detail), `CLAUDE.md`, and the code read below.
> **Baseline commit:** **`668326c`** ("test: add wave 39 QA source sha256 checksums"). **The working tree is dirty and moving** under two uncommitted streams — see §0.
> **Scope of this file:** this contract only; no product code, test or guide was edited by this task. Implementers work from this file alone. If anything below is silent or contradicts the current bytes, stop and ask the captain — do not improvise in a hot file.

---

## 0. Read this first

### 0.1 Decisions at a glance

| # | Contract | Decision |
| :-: | :--- | :--- |
| **A** | **SV-F1** — route-tier bypass via Express URL aliases | **ACCEPTED — SECURITY implements.** Canonicalise the path inside `isLlmRoute` (new exported `canonicalRoutePath`), pass the raw `req.originalUrl \|\| req.url` from the limiter; tests H10, H11, H12, H15. |
| **B** | **SV-F2** — `MAX_TRACKED_KEYS` is only a sweep trigger | **ACCEPTED — SECURITY implements.** Hard cap 512 with sweep-first + deterministic least-recently-seen eviction; export `MAX_TRACKED_KEYS`; tests H13, H14. |
| **C** | **Audit findings RF-1 … RF-7** | **NONE ACCEPTED this iteration.** All seven are **DEFERRED**: every minimal fix touches a file that is hot at contract time or sits in the racing/arena feature lane, and RF-1/RF-4/RF-5 are S–M/M rather than S. No other work is invented. **The SYSTEMS task is a documented no-op** (§3, §9). |
| **D** | **UI** | **No UI obligations.** `t6` is a documented no-op writing only its log (§4). |
| **E** | **DOCS (narrowed)** | `README.md` + `docs/ai-architecture-multi-llm-and-testing.md` only, for the SV-F1/SV-F2 truth. No `DOCUMENTATION.md`, no parity rows, no guides (§5). |
| **F** | **Verification** | lint / test / build, one E2E attempt, targeted SV-F1/SV-F2 probes, snapshot hashes, external-dirt attribution (§6). |
| **G** | **Ownership & sequencing** | SECURITY → SYSTEMS (no-op) → UI (no-op) → DOCS → VERIFICATION → reviews → integration; disjoint write scopes in §7. |

**What Iteration 3 is, in one line:** *the two HTTP admission fixes, their tests and the two admission docs — nothing else.*

### 0.2 The tree is dirty and moving — rules for every implementer

At contract time (`2026-12-15T19:34–19:37Z`, HEAD still `668326c`) the worktree carried two **other teams'** uncommitted streams: the Wave 39 post-QA arena follow-up and the *Lex Intercessionis* stream (plus the racing lane's new `src/game/cursusChampionship.ts`). Dirty at contract time (product, excluding `.agent-teams/**` and screenshots):

```
 M DOCUMENTATION.md                         M src/game/arenaLedger.ts
 M docs/arena-breeding-gambling.md          M src/game/arenaLedger.test.ts
 M docs/gameplay-complete-guide.md          M src/game/arenaTraining.ts
 M docs/zersetzung-and-propaganda.md        M src/game/arenaTraining.test.ts
 M src/App.tsx                              M src/game/data.ts
 M src/components/CouncilView.tsx           M src/game/docParityRegistry.ts
 M src/components/PolityView.tsx            M src/game/docParityRegistry.test.ts
 M src/components/WarTableView.tsx          M src/game/imperialMissionEngine.ts
 M src/game/actionGating.ts                 M src/game/raceEngine.ts
 M src/game/actionGating.test.ts            M src/game/saveSystem.ts
 M src/game/arenaFallen.ts                  M src/game/strategyEngine.ts
 M src/game/arenaFallen.test.ts             M src/game/tavernEngine.ts
 M src/game/arenaGear.ts                    M src/game/types.ts
 M src/game/arenaGear.test.ts               ?? src/game/cursusChampionship.ts (+ .test.ts)
                                            ?? src/game/corridorLedger.ts, constitutionalCore.test.ts
```

**Rules.**

1. **Pin, then re-check.** Before editing, run `shasum -a 256 <your files>` and compare with §0.3. If a SECURITY/DOCS-owned file's hash differs from §0.3, someone else edited it: **stop and report to the captain**, do not merge or overwrite.
2. **Never edit a hot file** (§8). External edits are **not** Iteration 3 defects; record them in your log, do not "fix" them.
3. If a gate fails in a file outside Iteration 3's contracted changed paths, treat it as external: capture the failing test name, file and diff evidence, report it in your log, and let the verifier attribute it (§6.5). Do not widen scope.
4. **Do not commit.** The captain/integrator handles commits. Do not add dependencies, change configs, or touch `tests/e2e/**`.
5. One log per role under `docs/reviews/improvement-sprint-3/` (see §7). Logs are inside `docs/`; no task's `outOfScope` may black out `docs/` wholesale — every scope below names its exact allowed log.

### 0.3 Contract snapshot — sha256 of the files this contract names (worktree, 2026-12-15T19:34:50Z; re-verified unchanged 19:36:50Z)

| File | sha256 | vs HEAD `668326c` |
| :--- | :--- | :--- |
| `server.ts` | `a589af4b64f0bbbe5f3e6439c93a7f91cb18f68dbc92cc8149a517d5300259d7` | identical (not dirty) |
| `src/game/httpRateLimit.ts` | `8b0a7264ac01be260f203dc7465222f919a24b7d17c40e91b2d7ebc26d32afd6` | identical |
| `src/game/httpRateLimit.test.ts` | `05371dcacfd04185c8e501524d910ad265f52d941239405281e28814e2600599` | identical |
| `README.md` | `42e835afdfdf96ceecf7cf9fc81b8c05f1251a14eef6e45388325c3fe5dfed13` | identical |
| `docs/ai-architecture-multi-llm-and-testing.md` | `756f14eef24e332e2f5bd12623b901765aed316207e442945d65fd503154cff3` | identical |
| `src/game/polityEngine.ts` | `69664695317bdca84b29b55a41b302bd801f72b82f8250464c891e8ddf41c3ec` | identical (cold; not used this iteration) |
| `src/game/censusEngine.ts` | `997250c5d7ece50439f27fe6d1f41371e15d791f7b5854aedbdbf316ba5c4eae` | identical (cold; not used) |
| `src/game/damnatioEngine.ts` | `4a22a5a8edb52489bdf7bc6d868a98ec853fb085f2712c0d0e153d34175c1dd7` | identical (cold; not used) |

`git diff --stat -- server.ts src/game/httpRateLimit.ts src/game/httpRateLimit.test.ts README.md docs/ai-architecture-multi-llm-and-testing.md` was empty at contract time. `express` installed: **4.22.3**. Test script: `tsx --test src/game/*.test.ts` (a new `src/game/httpRateLimit.server.test.ts` is picked up by the glob); lint `tsc --noEmit`; build `vite build`.

Anchors for the fixes were re-read in the **current tree**: `server.ts:748-775`; `src/game/httpRateLimit.ts:50-60,67-93,143-215`; `src/game/httpRateLimit.test.ts:1-204`; `README.md:56-88`; `docs/ai-architecture-multi-llm-and-testing.md:25,196,258`. Audit-era line numbers for hot files have already drifted (e.g. `resolveRace` audit `raceEngine.ts:1177-1179` is now `:1482`, `hazardDeaths` audit `:1323-1326` is now `:1921`) — another proof that no audit anchor may be copied into an implementation contract for those files this iteration.

---

## 1. Contract A — SECURITY: SV-F1, canonical route tier classification

**Owner:** SECURITY implementation task. **Effort:** S. **Severity of the defect:** medium (5× relaxation of the LLM tier on a non-loopback bind; the general 60/min limit still applies and loopback default is unaffected).

### 1.1 The defect (re-verified against the current bytes)

- `src/game/httpRateLimit.ts:67-86` — `LLM_ROUTES` is exactly **18** lower-case canonical paths.
- `src/game/httpRateLimit.ts:89-93` — `isLlmRoute(path)` cuts `?` and `#` and does an **exact** `LLM_ROUTES.has(pathOnly)`: no case folding, no trailing-slash handling, no duplicate-slash collapsing.
- `server.ts:755-761` — the `/api` limiter computes `const pathOnly = (req.originalUrl || req.url || '').split('?')[0];` and chooses `isLlmRoute(pathOnly) ? llmApiBucket : generalApiBucket`.
- `server.ts` sets **no** routing options (`grep -n "app\.set(" server.ts` → nothing) and the installed Express is **4.22.3**: `case sensitive routing` and `strict routing` are both off by default.

`review-server-r1.md:183-193,262` observed the bypass live: after the LLM bucket was exhausted, `POST /API/CHAT`, `/api/chat/`, `/api/CHAT/` still reached `app.post('/api/chat')` (handler `400 {"error":"Message text is required."}`) but carried `RateLimit-Limit: 60`.

### 1.2 How Express actually matches — probed with the repo's Express 4.22.3 (binding)

One `app.post('/api/chat', …)` (plus `/api/geopolitics-news/auto`); `POST` with body `{}` through Node `fetch`; script `/tmp/arch-probe/probe-routing2.mjs`:

| Request path | Reaches the handler? | Why |
| :--- | :---: | :--- |
| `/api/chat` | **yes** (200) | canonical |
| `/API/CHAT` | **yes** | case-insensitive routing (default) |
| `/api/chat/` | **yes** | non-strict routing: one optional trailing slash |
| `/api/chat?x=1` | **yes** | query is not part of the path |
| `/API/CHAT/?x=1` | **yes** | case + trailing slash + query |
| `/api/CHAT?a=1&b=2` | **yes** | case + multi-param query |
| `/api/geopolitics-news/AUTO` | **yes** | case-insensitive on a nested route |
| `/api/geopolitics-news/auto/` | **yes** | trailing slash on a nested route |
| `/api//chat` | **no** (404) | duplicate slash is **not** matched by the default router |
| `/api/chat//` | **no** (404) | only one optional trailing slash is tolerated |
| `/api/geopolitics-news//auto` | **no** (404) | duplicate slash not matched |
| `/api/chat/extra` | no (404) | prefix is not a match (existing test `httpRateLimit.test.ts:108`) |
| `/api/%63hat`, `/api/chat%2F` | no (404) | Express does not percent-decode static paths |
| `/api/./chat` | (arrives as `/api/chat`) | normalised by the client URL parser before it reaches the server |

So the spellings that must land in the **LLM tier** because Express routes them to an LLM handler are: any ASCII case variant, an optional single trailing slash, an optional query, and any combination of those. Duplicate slashes are **not** routed, but the contract still classifies them as LLM (defence in depth — they must never be charged to the cheaper bucket). Percent-encoding is **not** decoded and dot segments are **not** resolved by this fix.

### 1.3 Required behaviour

1. **New pure export** in `src/game/httpRateLimit.ts`:

   ```ts
   /**
    * Canonical form of a request path for tier classification. Mirrors how
    * Express's default router matches a route: case-insensitive, non-strict
    * (one optional trailing slash), query and fragment excluded. Duplicate
    * slashes are collapsed and trailing slashes removed as defence in depth:
    * Express does not route those spellings to a handler, but they must never
    * be charged to the cheaper bucket either. No percent-decoding, no dot
    * segment resolution, no timers, no RNG.
    */
   export function canonicalRoutePath(path: string): string;
   ```
   Rules, in this order:
   1. `typeof path !== 'string' || path.length === 0` → return `''`.
   2. **Absolute-form prefix strip (amended after t9 F-1):** remove an optional `scheme://authority` prefix with `path.replace(/^[a-z][a-z0-9+.-]*:\/\/[^/?#]*/i, '')` — case-insensitively, and **before** the query/fragment cut. RFC 9112 §3.2.2 allows an absolute-form request target (`POST http://host/api/chat HTTP/1.1`): Express routes on the pathname (`/api/chat`) while `req.originalUrl` keeps the whole URI, so the prefix must be dropped first. Only the optional prefix is removed; a string without such a prefix is left as-is. The origin-form rules below still hold for every `/api/...` path.
   3. Cut at the first `?` and at the first `#` (query/fragment are never part of the matched path) — equivalent to slicing before whichever comes first.
   4. Lower-case the whole remaining string (ASCII paths; `.toLowerCase()`).
   5. Collapse every run of `/` to a single `/` (`replace(/\/{2,}/g, '/')`).
   6. Remove trailing `/` characters while leaving the root `/` intact (`'/'.length === 1` stays `'/'`).
   7. Do **not** percent-decode, do **not** resolve `.`/`..`, do **not** trim whitespace.

   Reference implementation (binding semantics; the function name is fixed):

   ```ts
   export function canonicalRoutePath(path: string): string {
     if (typeof path !== 'string' || path.length === 0) return '';
     // Absolute-form request target (RFC 9112 §3.2.2): drop the optional
     // scheme + authority; Express routes on the pathname that follows it.
     let out = path.replace(/^[a-z][a-z0-9+.-]*:\/\/[^/?#]*/i, '');
     const q = out.indexOf('?');
     if (q >= 0) out = out.slice(0, q);
     const h = out.indexOf('#');
     if (h >= 0) out = out.slice(0, h);
     out = out.toLowerCase().replace(/\/{2,}/g, '/');
     if (out.length > 1) out = out.replace(/\/+$/, '');
     return out;
   }
   ```

   **Origin-form rules still hold; absolute-form amendment (t9 F-1, closed by the t14 repair).** The original origin-form rules above are unchanged, and the prefix strip fires only for a `scheme://authority` prefix. The t9 security review's finding **F-1** (high, blocking) showed that an absolute-form request target (`POST http://host/api/chat HTTP/1.1`) reached the `/api/chat` handler on the **general** bucket: `req.originalUrl` keeps the whole URI, so the old `canonicalRoutePath` produced `http:/host/api/chat` and `isLlmRoute` returned false. The t14 repair added the prefix-strip step (`src/game/httpRateLimit.ts:111-121`) and these tests; **it closes t9 F-1**. Tests added:
   - **H10 absolute cases** (`src/game/httpRateLimit.test.ts`): `canonicalRoutePath('http://host/api/chat') === '/api/chat'`; `'HTTP://host/API/CHAT/?x=1' → '/api/chat'`; `'http://host/api/docs' → '/api/docs'`; `'https://user:pass@host:8443/api/chat?x=1#frag' → '/api/chat'`; `'http://host/api//chat' → '/api/chat'`; `'http://host' → ''`; `'http://host?x=1' → ''`.
   - **H11 absolute cases**: `isLlmRoute('http://host/api/chat') === true`; `isLlmRoute('HTTP://host/API/CHAT/?x=1') === true`; `isLlmRoute('http://host/api/audience/') === true`; `isLlmRoute('http://host/api/docs') === false`; `isLlmRoute('https://host/api/llm-config') === false`; `isLlmRoute('http://host/api/chat/extra') === false`; `isLlmRoute('http://host') === false`.
   - **H16 raw-socket absolute-form test** (`src/game/httpRateLimit.server.test.ts`): a raw HTTP/1.1 request over a TCP socket whose request line carries the absolute-form target, proving on the real server: `POST http://127.0.0.1:<port>/api/chat` and `POST HTTP://127.0.0.1:<port>/API/CHAT/?x=1` with the empty body `{}` → **400** `{"error":"Message text is required."}` and `RateLimit-Limit: 12`; `GET http://127.0.0.1:<port>/api/docs` and `GET http://127.0.0.1:<port>/api/llm-config` → **200** and `RateLimit-Limit: 60`. (Spend-free, as H12: the empty body is rejected before any provider check.)

2. **`isLlmRoute` uses it**; `LLM_ROUTES` itself is **unchanged** (still 18 lower-case canonical strings, still a `ReadonlySet<string>`):

   ```ts
   export function isLlmRoute(path: string): boolean {
     if (typeof path !== 'string' || path.length === 0) return false;
     return LLM_ROUTES.has(canonicalRoutePath(path));
   }
   ```

3. **`server.ts` limiter passes the raw original URL** (single source of truth in the pure classifier). Exact replacement for `server.ts:757-760`:

   ```ts
   // `app.use('/api', …)` strips the mount from `req.path`, so the tier match
   // must run against the original URL. `isLlmRoute` canonicalises it the way
   // Express's default router matches a route (case-insensitive, optional
   // trailing slash, query/fragment excluded, duplicate slashes collapsed)
   // before the exact lookup, so every spelling Express routes to an LLM
   // handler is charged the LLM bucket.
   const bucket = isLlmRoute(req.originalUrl || req.url || '') ? llmApiBucket : generalApiBucket;
   ```
   Nothing else in the admission block changes: `const peer = clientAddress(req)`, `const decision = bucket.take(peer)`, the three `RateLimit-*` headers, the 429 + `Retry-After` + `{"error":"Too many requests.","retryAfterSeconds":N}` body, and `return next()` stay byte-identical (`server.ts:755-773`). `app.use(express.json({ limit: '1mb' }))` stays after the limiter (`:775`).

### 1.4 The no-bypass rule (binding, checkable)

- **(N1)** Every request under the `/api` mount still goes through the single `app.use('/api', …)` middleware **before** body parsing; no path may skip `bucket.take(peer)`.
- **(N2)** Every spelling that Express routes to one of the 18 LLM handlers must consume a token from **`llmApiBucket`** — never from `generalApiBucket`. Tier selection is a pure function of the canonical path; there is no other branch.
- **(N3)** The **general bucket still applies**: every other `/api` request (unknown paths, `/api/docs`, `/api/llm-config`, aliases of them such as `/API/DOCS`, `/api/llm-config/`) is charged to `generalApiBucket` at 60/min as before; an LLM route is charged only the LLM bucket (single bucket per request, existing design).
- **(N4)** Limits, buckets, headers and bodies are unchanged: general `{ capacity: 60, refillPerSecond: 1 }` (`httpRateLimit.ts:42`), LLM `{ capacity: 12, refillPerSecond: 0.2 }` (`:51`), `RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset` on every `/api` response, `429` with `Retry-After` once the chosen bucket is exhausted. Exhausting the LLM bucket via aliases must not exhaust the general bucket.
- **(N5)** **`trust proxy` stays unset** (`grep -n "trust proxy" server.ts` → only the comment at `:750`); `clientAddress` (`httpRateLimit.ts:129-137`) and the peer-socket key are unchanged; `X-Forwarded-For` is never consulted. `requireLocalLlmConfig` (`server.ts:839-848`) and the bind default/warning (`server.ts:48`, `:2638-2641`) are unchanged.
- **(N6)** The route table is unchanged: 19 `app.post('/api/…')` declarations = the 18 `LLM_ROUTES` + `/api/llm-config`; 2 `app.get('/api/…')` = `/api/docs`, `/api/llm-config`. No route is added, removed or renamed; `LLM_ROUTES` stays 18.
- **(N7)** The module stays pure: no `express`, `node:http`, timers or RNG in `src/game/httpRateLimit.ts` (existing test **H9**, `httpRateLimit.test.ts:181-188`, must stay green).

### 1.5 Per-alias proof table (what changes, and the test that fails today)

"Today" = the contracted snapshot §0.3. A test **fails today** if it asserts the required post-fix behaviour: either the imported `canonicalRoutePath` does not exist yet (H10) or `isLlmRoute`/the live header returns the general tier (H11/H12).

| Spelling | Express routes it to the `/api/chat` handler? | `isLlmRoute` today | Required after | Tests that fail today → pass after |
| :--- | :---: | :---: | :---: | :--- |
| `/API/CHAT` | yes | `false` (general 60) | `true` (LLM 12) | **H10** (new fn), **H11**, **H12** |
| `/api/chat/` | yes | `false` (60) | `true` (12) | **H10**, **H11**, **H12** |
| `/api/chat?x=1` | yes | `true` (query stripped; already correct) | `true` (12) | **H10** (`canonicalRoutePath('/api/chat?x=1') === '/api/chat'` — fails today: function absent); H11/H12 keep it as a regression guard; the failing-today companions in the query family are `/API/CHAT?x=1` and `/api/chat/?x=1` (`false` today → `true`) |
| `/api//chat` | **no** (Express 404) | `false` (60) | `true` (12; defence in depth) | **H10**, **H11**, **H12** (header 12, body 404) |

For completeness, also covered by H11/H12: `/API/CHAT/?x=1`, `/api/CHAT?a=1&b=2`, `/api/geopolitics-news/AUTO`, `/api/geopolitics-news/auto/`, `/Api/Audience/` (all reach a handler and are 60 today → 12), `/api/chat//` and `/api/geopolitics-news//auto` (404; 60 → 12 by collapse), `/api/chat/extra` and `/api/chat/extra/` (stay general), `/API/DOCS`, `/api/docs/`, `/API/LLM-CONFIG`, `/api/llm-config/` (stay general), `''` and `/api` (false). `/api/chat%2F` and `/api/%63hat` stay general (not decoded).

### 1.6 Tests — exact names and assertions

All pure tests are added to **`src/game/httpRateLimit.test.ts`** (extend the import list from `./httpRateLimit` with `canonicalRoutePath` and `MAX_TRACKED_KEYS`). Do **not** weaken or delete H1–H9 or the `clientAddress` test; H6's existing assertions (`:101-112`) stay byte-identical.

**H10 — `H10: canonicalRoutePath folds case, trailing slashes, duplicate slashes, query and fragment`**

```ts
assert.equal(canonicalRoutePath('/API/CHAT'), '/api/chat');
assert.equal(canonicalRoutePath('/api/chat/'), '/api/chat');
assert.equal(canonicalRoutePath('/api/chat?x=1'), '/api/chat');
assert.equal(canonicalRoutePath('/api/chat/?x=1'), '/api/chat');
assert.equal(canonicalRoutePath('/api/chat#frag'), '/api/chat');
assert.equal(canonicalRoutePath('/api/chat?x=1#frag'), '/api/chat');
assert.equal(canonicalRoutePath('/api//chat'), '/api/chat');
assert.equal(canonicalRoutePath('/api/chat//'), '/api/chat');
assert.equal(canonicalRoutePath('/Api/Geopolitics-News/AUTO/'), '/api/geopolitics-news/auto');
assert.equal(canonicalRoutePath('/api/chat/extra'), '/api/chat/extra');
assert.equal(canonicalRoutePath('/'), '/');
assert.equal(canonicalRoutePath(''), '');
```
*Fails today* at import time (no `canonicalRoutePath` export). Passes after §1.3.

**H11 — `H11: isLlmRoute matches every alias of the 18 paid routes and keeps general routes general`**

```ts
for (const route of LLM_ROUTES) {
  assert.equal(isLlmRoute(route), true, route);
  assert.equal(isLlmRoute(route.toUpperCase()), true, `${route.toUpperCase()}`);
  assert.equal(isLlmRoute(`${route}/`), true, `${route}/`);
  assert.equal(isLlmRoute(`${route.toUpperCase()}/?x=1`), true, `${route.toUpperCase()}/?x=1`);
  assert.equal(isLlmRoute(`${route}//`), true, `${route}//`);
}
assert.equal(isLlmRoute('/API/CHAT'), true);
assert.equal(isLlmRoute('/api/chat/'), true);
assert.equal(isLlmRoute('/api/chat?x=1'), true);        // already true today — regression guard
assert.equal(isLlmRoute('/API/CHAT?x=1'), true);         // false today
assert.equal(isLlmRoute('/api/chat/?x=1'), true);        // false today
assert.equal(isLlmRoute('/api//chat'), true);            // false today (Express does not route it; defensive tier)
assert.equal(isLlmRoute('/Api/Audience/'), true);
assert.equal(isLlmRoute('/api/geopolitics-news/AUTO/'), true);
assert.equal(isLlmRoute('/api/geopolitics-news//auto'), true);
assert.equal(isLlmRoute('/api/chat/extra'), false);
assert.equal(isLlmRoute('/api/chat/extra/'), false);
assert.equal(isLlmRoute('/API/DOCS'), false);
assert.equal(isLlmRoute('/api/docs/'), false);
assert.equal(isLlmRoute('/API/LLM-CONFIG'), false);
assert.equal(isLlmRoute('/api/llm-config/'), false);
assert.equal(isLlmRoute('/api/chat%2F'), false);
assert.equal(isLlmRoute('/api/%63hat'), false);
assert.equal(isLlmRoute(''), false);
assert.equal(isLlmRoute('/api'), false);
assert.equal(isLlmRoute('/api/'), false);
assert.equal(isLlmRoute('/apichat'), false);
assert.equal(LLM_ROUTES.size, 18);
```
*Fails today* on the first upper-case alias. Passes after §1.3.

**H12 — `H12: the real server charges every alias to the LLM tier`** — new colocated file **`src/game/httpRateLimit.server.test.ts`** (picked up by the existing `src/game/*.test.ts` glob; this file is part of the SECURITY scope). It is the only server-level regression test and the only test that spawns a process. Binding recipe:

- Spawn the real server as a child: `spawn(process.execPath, ['--import', 'tsx', 'server.ts'], { cwd: process.cwd(), env: { ...process.env, PORT: '0', HOST: '127.0.0.1', DISABLE_HMR: 'true' }, stdio: ['ignore', 'pipe', 'pipe'] })` (verified at 19:37Z: `node --import tsx server.ts` boots a single process, `PORT=0` asks the OS for a free port, and stdout contains `Lex Atlantis: Imperium server running on http://127.0.0.1:<port>`; a second `[port] 127.0.0.1:0 was busy — this instance took <port>` line is harmless).
- Parse the port from stdout with `/server running on http:\/\/127\.0\.0\.1:(\d+)/`; allow up to **45 s** for the line; on timeout fail with the last ~20 lines of captured stderr/stdout. Always stop the child in `finally` (`child.kill('SIGTERM')`, await `'exit'` with a short timeout then `SIGKILL`) and never leave a listener behind.
- Use Node `fetch`; **GET only** for the tier-header matrix (a GET never enters a POST handler, so no provider is ever called):
  | GET | Expected `ratelimit-limit` | Expected status |
  | :--- | :---: | :---: |
  | `/api/chat` | `12` | 404 (`{"error":"API route not found."}` — POST-only route) |
  | `/API/CHAT` | `12` | 404 |
  | `/api/chat/` | `12` | 404 |
  | `/api/chat?x=1` | `12` | 404 |
  | `/API/CHAT/?x=1` | `12` | 404 |
  | `/api//chat` | `12` | 404 (not routed; LLM tier anyway) |
  | `/Api/Audience/` | `12` | 404 |
  | `/api/geopolitics-news/AUTO/` | `12` | 404 |
  | `/api/docs` | `60` | 200 |
  | `/API/DOCS` | `60` | 200 |
  | `/api/llm-config` | `60` | 200 |
  | `/API/LLM-CONFIG/` | `60` | 200 |
- **Spend-free handler-reach proof (at least one, after the GET matrix):**
  `POST /API/CHAT` and `POST /api/chat/` with `headers: { 'content-type': 'application/json' }` and body `'{}'` → status **400**, JSON `{"error":"Message text is required."}`, and `ratelimit-limit: 12`. This is safe: `server.ts:894-902` validates `message` and returns 400 **before** the provider-config check and before any provider call. **Never** send a non-empty `message` (that would spend provider quota); the GETs plus these two empty-body POSTs are the whole network activity of H12.
- Keep the request count per bucket small: the full matrix makes **4 general-bucket GETs** (`/api/docs`, `/API/DOCS`, `/api/llm-config`, `/API/LLM-CONFIG/` — far under 60) and **8 LLM-bucket GETs** (the 404s), plus the two empty-body POSTs = **10 LLM-bucket takes of 12**. If you add requests, stay below 12 LLM-bucket takes or the later ones will be 429.
- No `--filter` / no E2E driver: plain `fetch` to loopback. Do not set `NODE_ENV=production` (no `dist/` dependency). The test must not read `.env` secrets into output.

**H15 — `H15: LLM_ROUTES is exactly the POST /api route table minus /api/llm-config`** (source pin in `src/game/httpRateLimit.test.ts`; extends the source-reading pattern of H9):

```ts
const serverSource = readFileSync(join(process.cwd(), 'server.ts'), 'utf8');
const postRoutes = [...serverSource.matchAll(/app\.post\('(\/api\/[^']+)'/g)].map((m) => m[1]);
assert.equal(postRoutes.length, 19);
assert.deepEqual(
  [...new Set(postRoutes)].sort(),
  [...LLM_ROUTES, '/api/llm-config'].sort(),
);
assert.equal(LLM_ROUTES.has('/api/llm-config'), false);
assert.equal(isLlmRoute('/api/docs'), false); // the only other /api GET
```
This pins the correspondence observed at contract time (19 POST `/api` routes, 18 in `LLM_ROUTES`, `/api/llm-config` the exception; 2 GET routes `/api/docs`, `/api/llm-config`). If an external stream adds a POST `/api` route, H15 fails by design: the classifier must be updated deliberately, not by accident.

### 1.7 Acceptance checklist — Contract A

- [ ] `canonicalRoutePath` exists, is exported and implements §1.3 steps 1–6 exactly.
- [ ] `isLlmRoute` = `LLM_ROUTES.has(canonicalRoutePath(path))`; `LLM_ROUTES` unchanged (18 paths, same strings).
- [ ] `server.ts:757-760` passes `req.originalUrl || req.url || ''`; the rest of the admission block is untouched; limiter still mounted before `express.json`; `trust proxy` still unset; `clientAddress` and `requireLocalLlmConfig` untouched.
- [ ] H10, H11, H15 added to `src/game/httpRateLimit.test.ts`; H12 in `src/game/httpRateLimit.server.test.ts`; all pass.
- [ ] H1–H9 (including H9's purity check) and the `clientAddress` test still pass unmodified.
- [ ] `./node_modules/.bin/tsx --test src/game/httpRateLimit.test.ts src/game/httpRateLimit.server.test.ts` green; `npm run lint` green.
- [ ] No new dependency, no `app.set('case sensitive routing')` / `app.set('strict routing')` (routing flags are **not** the chosen fix), no Express upgrade.

**Risks / non-goals:** H12 spawns a child process — the one flakiness risk in the suite; mitigate with the 45 s deadline, captured stderr tail on failure, and always-kill `finally`. Over-classification is limited to paths Express returns 404 for (duplicate-slash forms); this is intentional. Percent-encoded and dot-segment spellings are out of scope: Express does not route the encoded forms (probed 404) and clients normalise dot segments before the request. `case sensitive routing`/`strict routing` are not set because a global routing change has a wider blast radius than a pure classifier change.

---

## 2. Contract B — SECURITY: SV-F2, hard cap on tracked bucket keys

**Owner:** SECURITY implementation task (same owner as Contract A; implement in the same change set). **Effort:** S. **Severity:** low.

### 2.1 The defect (re-verified in `src/game/httpRateLimit.ts` at contract time)

- `:56-60` — `SWEEP_INTERVAL_MS = 60_000`; `const MAX_TRACKED_KEYS = 512;` with the comment "Hard ceiling on tracked keys; crossing it forces a sweep regardless of the interval."
- `:163-169` — `take()` inserts every new key unconditionally: `state = { tokens: capacity, lastRefillMs: nowMs }; buckets.set(key, state);` — no size check, no eviction.
- `:200-206` — `if (nowMs - lastSweepMs >= SWEEP_INTERVAL_MS || buckets.size > MAX_TRACKED_KEYS) { … }` — the forced sweep only deletes keys idle `> RATE_LIMIT_IDLE_MS` and skips the current key; active keys are never removed, so the map grows without bound while distinct addresses stay active. (t1 probe: 600 distinct keys at a frozen clock → `size() === 600`.)

### 2.2 Required behaviour (binding)

1. **Export the ceiling:** `export const MAX_TRACKED_KEYS = 512;` (same value; tests import it).
2. **Hard bound:** for **any** sequence of `take()` calls, `size()` is `<= MAX_TRACKED_KEYS` at every observable point (after every `take`). The capacity check and any eviction happen **before** inserting a new key.
3. **Existing keys are never evicted by their own `take`** (a request for a tracked key only refills/consumes it).
4. **Room-making for a new key at the cap**, in this order:
   a. **Idle sweep first**, regardless of the minute timer: delete every entry with `nowMs - lastRefillMs > RATE_LIMIT_IDLE_MS` (same strict `>` as the existing sweep) and set `lastSweepMs = nowMs`.
   b. If the map is still at the cap, **evict the least-recently-seen entry until `size < MAX_TRACKED_KEYS`**: the entry with the smallest `lastRefillMs`; **ties (equal `lastRefillMs`) are broken by ascending lexicographic order of the key string** — never by Map insertion order or anything engine-dependent. Then insert the new key fresh (`tokens: capacity`, `lastRefillMs: nowMs`).
   c. If the map is below the cap, insert normally; the existing periodic sweep still runs when `nowMs - lastSweepMs >= SWEEP_INTERVAL_MS` (at most once a minute as before; H5 unchanged).
5. **Evicted keys restart fresh:** a later `take` for an evicted key is a new-key insertion and gets a full bucket.
6. **Unchanged:** token accounting/decisions, `GENERAL_LIMIT`, `LLM_LIMIT`, `RATE_LIMIT_IDLE_MS`, `SWEEP_INTERVAL_MS`, `clientAddress`, `isLoopbackAddress`, the periodic-sweep interval semantics, determinism (injected clock only), purity (H9: no timers/RNG/express).
7. **Comments:** the `MAX_TRACKED_KEYS` comment (and any header/comment claiming "forced sweep" as the bound) must describe the hard cap, the sweep-first rule and the tie-break.

Reference implementation (binding semantics; factor `sweepIdle` / `evictLeastRecentlySeen` helpers inside `createTokenBucket` if preferred):

```ts
export const MAX_TRACKED_KEYS = 512;

// inside createTokenBucket(...):
  const evictLeastRecentlySeen = (): boolean => {
    let victimKey: string | null = null;
    let victimMs = Infinity;
    for (const [bucketKey, bucketState] of buckets) {
      if (
        bucketState.lastRefillMs < victimMs ||
        (bucketState.lastRefillMs === victimMs && (victimKey === null || bucketKey < victimKey))
      ) {
        victimKey = bucketKey;
        victimMs = bucketState.lastRefillMs;
      }
    }
    if (victimKey === null) return false;
    buckets.delete(victimKey);
    return true;
  };

  const sweepIdle = (nowMs: number): void => {
    lastSweepMs = nowMs;
    for (const [bucketKey, bucketState] of buckets) {
      if (nowMs - bucketState.lastRefillMs > RATE_LIMIT_IDLE_MS) buckets.delete(bucketKey);
    }
  };

  // inside take(key, cost = 1):
  const nowMs = now();
  const requestedCost = Math.max(1, cost);
  let state = buckets.get(key);
  if (!state) {
    if (buckets.size >= MAX_TRACKED_KEYS) {
      sweepIdle(nowMs);                       // idle entries go first, even off the minute timer
      while (buckets.size >= MAX_TRACKED_KEYS) {
        if (!evictLeastRecentlySeen()) break; // deterministic LRU, ties by ascending key
      }
    }
    state = { tokens: capacity, lastRefillMs: nowMs };
    buckets.set(key, state);
  } else {
    /* existing refill line unchanged */
  }
  // ... decision block unchanged ...
  if (nowMs - lastSweepMs >= SWEEP_INTERVAL_MS) sweepIdle(nowMs); // periodic housekeeping, unchanged cadence
  return decision;
```

(The periodic sweep used to skip the current key; after a `take` the current key's `lastRefillMs` is `nowMs`, so it is never idle — omitting the skip is equivalent.)

### 2.3 Tests — exact names and assertions (in `src/game/httpRateLimit.test.ts`; import `MAX_TRACKED_KEYS`)

**H13 — `H13: the tracked-key map is hard-capped at MAX_TRACKED_KEYS under a flood of distinct active keys`**

```ts
assert.equal(MAX_TRACKED_KEYS, 512);
const clock = fakeClock(1_000_000);
const bucket = createTokenBucket({ capacity: 2, refillPerSecond: 0 }, clock.now);
for (let i = 0; i < 600; i += 1) {
  bucket.take('10.1.' + Math.floor(i / 250) + '.' + (i % 250));
  assert.ok(bucket.size() <= MAX_TRACKED_KEYS, `size after ${i + 1} distinct keys`);
}
assert.equal(bucket.size(), MAX_TRACKED_KEYS);
// Frozen clock => all lastRefillMs tie => the lexicographically smallest keys were evicted.
// '10.1.0.0' (the smallest key, taken once, never refreshed) is gone: taking it now returns a
// FRESH bucket (capacity 2 -> remaining 1) instead of the survivor's remaining 0.
assert.equal(bucket.take('10.1.0.0').remaining, 1);
assert.equal(bucket.size(), MAX_TRACKED_KEYS);
```
*Fails today*: `size()` reaches 600 (and `MAX_TRACKED_KEYS` is not exported). Passes after §2.2.

**H14 — `H14: at the cap the idle sweep runs first, then the least-recently-seen key is evicted`**

```ts
// (a) least-recently-SEEN, not oldest-inserted:
const clock = fakeClock(0);
const bucket = createTokenBucket({ capacity: 3, refillPerSecond: 0 }, clock.now);
for (let i = 0; i < MAX_TRACKED_KEYS; i += 1) {
  bucket.take(`peer-${String(i).padStart(3, '0')}`);
  clock.advance(1);
}
// peer-000 (lastRefill 0) is refreshed at t=513; peer-001 (lastRefill 1) becomes the LRU.
bucket.take('peer-000');
clock.advance(1);
bucket.take('peer-512');                       // new key at the cap -> evicts peer-001
assert.equal(bucket.size(), MAX_TRACKED_KEYS);
assert.equal(bucket.take('peer-000').remaining, 0, 'the refreshed key survived with 1 token left');
assert.equal(bucket.take('peer-001').remaining, 2, 'peer-001 was evicted and restarts fresh (capacity 3)');

// (b) idle sweep before any eviction:
const clock2 = fakeClock(0);
const bucket2 = createTokenBucket({ capacity: 2, refillPerSecond: 0 }, clock2.now);
for (let i = 0; i < MAX_TRACKED_KEYS; i += 1) bucket2.take(`old-${i}`);
clock2.advance(RATE_LIMIT_IDLE_MS + 1);
assert.equal(bucket2.take('new-peer').allowed, true);
assert.equal(bucket2.size(), 1, 'all 512 idle keys were swept, none needed active eviction');
```
*Fails today*: the flood grows past 512 and the cap does nothing. Passes after §2.2. (Do not assert H14 timing arithmetic against a real clock; the fake clock is binding.)

Existing **H5** (idle sweep) and **H1–H4/H8** (decision math) must stay green unchanged.

### 2.4 Acceptance checklist — Contract B

- [ ] `MAX_TRACKED_KEYS` exported (= 512); hard bound holds after every `take`.
- [ ] Room-making order: idle sweep → LRU eviction (ties: ascending key) → insert; new keys only; existing key's own `take` never evicts.
- [ ] Deterministic under the injected clock; no timers/RNG (H9 green); periodic sweep cadence unchanged (H5 green).
- [ ] H13 and H14 pass; H1–H9 unchanged and green.
- [ ] Comments updated; H9 source assertions still pass.

---

## 3. Contract C — Audit findings: none accepted; RF-1 … RF-7 deferred

### 3.1 Disposition

**No t2 audit finding is accepted into Iteration 3.** Each of RF-1 … RF-7 has a real, reproduced defect (t2 §0), but every minimal fix named by the audit touches a file that is **hot** at contract time (modified by an uncommitted external stream) or lies in the **racing/arena feature lane** that the captain has excluded by name — and RF-1, RF-4, RF-5 exceed S effort. No finding is rejected on merit and none needs a new screen or subsystem. They are **deferred**, with the reasons below.

**Re-read at contract time** (`git status --porcelain -- <files>` and greps at 19:34–19:37Z; SHA-256 of several of these files match the audit's 20:32 snapshot, e.g. `arenaTraining.ts 7c58beb2…`, `arenaHonour.ts f9c61638…`, `arenaWounds.ts 7ddfebbf…`, `arenaFallen.ts 74950c9a…`, `saveSystem.ts b72f7d49…`, `strategyEngine.ts 28a5913a…`, `PolityView.tsx 8e840902…` — so the defects are real on the current bytes; `raceEngine.ts` has already changed further).

| ID | P | Effort (t2) | Minimal-fix files named by t2 (re-read in current tree) | Status at contract time | Decision & one-line reason |
| :--- | :-: | :-: | :--- | :--- | :--- |
| **RF-1** | P1 | S–M | `src/game/strategyEngine.ts` (`applyArenaOutcomePost` now `:3446`; `recordArenaCareers` `:3578`, `recordArenaFallen` `:3582`; audit's `:3586-3690` drifted); new/extended test (`arenaFallen.test.ts` or new); `arenaHonour.ts` consumers (`:310-324,376-390`); Training Yard `PolityView.tsx:5646` | `M src/game/strategyEngine.ts`, `M src/game/arenaFallen.test.ts`, `M src/components/PolityView.tsx`; arena stream active | **DEFER — hot files (`strategyEngine.ts` in the Lex Intercessionis stream; arena tests) and effort is S–M, not S.** |
| **RF-2** | P1 | S | `src/game/arenaTraining.ts` `trainArenaFighter` eviction (audit `:194-204`; current sort at `:201`, `ARENA_TRAINING_LIMIT = 64` at `:22`); `arenaTraining.test.ts` | `M src/game/arenaTraining.ts`, `M src/game/arenaTraining.test.ts` (arena follow-up actively editing the eviction/normalizer) | **DEFER — hot files; the correct fix is also entangled with the cap policy (RF-4) per t2.** |
| **RF-3** | P1 | S | `src/game/raceEngine.ts` `resolveRace` (now `:1482`; audit's `:1177-1179`,`:1323-1326` stale), `removeRacerEntity`; `raceEngine.test.ts` | `M src/game/raceEngine.ts`; `?? src/game/cursusChampionship.ts` / `.test.ts` (racing lane mid-implementation) | **DEFER — racing/championship feature lane, excluded by name (`raceEngine`), and hot; its anchors moved during this contract pass.** |
| **RF-4** | P2 | **M** | `arenaGear.ts:195,203-219`, `arenaTraining.ts:22,56-67`, `arenaHonour.ts:25,106-134`, `arenaWounds.ts:38,122-151` normalizers; `saveSystem.ts:1066-1072` wiring; four arena test files | `M arenaGear.ts/.test.ts`, `M arenaTraining.ts/.test.ts`, `M saveSystem.ts`; `arenaHonour.ts`/`arenaWounds.ts` cold at this instant | **DEFER — effort M (not S) and the four normalizers + `saveSystem.ts` are hot.** |
| **RF-5** | P2 | S–M | `arenaFallen.ts` new roster-membership helper (`pruneFallenFighterState` `:83-142`, `recordArenaFallen` prunes at `:183`); callers `sellSlave`/`killSlave` (`slaveEconomyEngine.ts:211-249`), `arenaCallings.ts:1006-1012`, `applyArenaOutcomePost` (`strategyEngine.ts`), `advanceGlobalCycle`; `PolityView.tsx:5544-5592` | `M src/game/arenaFallen.ts`, `M src/game/strategyEngine.ts`, `M src/components/PolityView.tsx` | **DEFER — hot files (`arenaFallen.ts`, `strategyEngine.ts`, `PolityView.tsx`) and effort S–M.** |
| **RF-6** | P2 | S | `src/components/PolityView.tsx` Roll of Honour `fallen` (audit `:5559`; current `fallenKeys` at `:5545`), optional predicate in `arenaHonour.ts` (`arenaLegendBoard` `:249-268`) + test | `M src/components/PolityView.tsx` (hot); `arenaHonour.ts` cold at this instant | **DEFER — the player-visible fix is in hot `PolityView.tsx`; an engine-only predicate would not close the displayed lie, so no partial acceptance.** |
| **RF-7** | P2 | S | `saveSystem.ts` `normalizeCampaign` or the `normalizeArena*` functions (`arenaFallen.ts:162`, `arenaHonour.ts:153`, `arenaWounds.ts:247` guards; `arenaHonour.ts:249-268,343-374`; `crowdMoodEngine.ts:139-145`; `spectacleGrade.ts:168-170`) | `M src/game/saveSystem.ts`, `M src/game/arenaFallen.ts` (hot) | **DEFER — the loader purge needs hot `saveSystem.ts` and/or hot arena files.** |

**Not accepted, not re-litigated:** roadmap exclusions from `42-wave39-clean-sand.md` §8 and `43-ludi-cursus-championship.md` (M1–M5, L1–L2, "known seams"), the old Sprint-1 deferrals (RT-3, O1, O5, 03-F9, RT-5/6, 04-F4), and the t1 candidate menu are **not t2 findings** and are not contracted here. No new work is invented for the SYSTEMS role.

### 3.2 What the SYSTEMS task does instead (documented no-op)

- **No product file change.** SYSTEMS writes only `docs/reviews/improvement-sprint-3/impl-systems.md`.
- Its log must state: (i) no t2 finding is accepted under the lane restriction; (ii) the RF-1…RF-7 deferral table with its own `git status --porcelain -- <files>` evidence at its timestamp (and a note if any status changed since §3.1); (iii) confirmation that no `src/game/**` product file was edited by SYSTEMS; (iv) a one-line pointer that the iteration is the security fix plus verification.
- It **must not** implement, test, or "prepare" a deferred finding, and must not edit hot files, types, saveSystem, tests for hot modules, or parity files.

---

## 4. Contract D — UI obligations: none (`t6` documented no-op)

- SV-F1/SV-F2 are server-side admission changes: no client component, hook, type, stylesheet, test id, route or copy in `src/components/**` or `src/App.tsx` changes. No accepted finding requires UI either (§3).
- **t6 (UI)** writes only its log `docs/reviews/improvement-sprint-3/impl-ui.md`: a one-paragraph no-op statement citing this contract and the evidence `git status --porcelain -- src/components src/App.tsx` shows no new Iteration-3 change beyond the pre-existing external dirt listed in §0.2 (attribute that dirt to the other streams, not to t6).
- No screen, dialog, badge or client fetch change; `RateLimit-*` headers already existed and are unchanged; the client does not read them.
- **Acceptance:** `impl-ui.md` exists; `git diff --name-only` contains no `src/components/**` or `src/App.tsx` change attributable to Iteration 3; `npm run lint` still green.

---

## 5. Contract E — DOCS obligations (narrowed: README + the AI-architecture annex + the docs log)

**Owner:** DOCS task. **Allowed non-review doc paths (exactly two):** `README.md`, `docs/ai-architecture-multi-llm-and-testing.md`; plus its log `docs/reviews/improvement-sprint-3/impl-docs.md`. **No** `DOCUMENTATION.md`, **no** `docs/*.md` guides, **no** `src/game/docParityRegistry.ts` / `.test.ts` this iteration (all hot or parity-pinned — deferred below). DOCS starts **after SECURITY's code and tests are green** so the wording describes the shipped behaviour.

### 5.1 `README.md` — "Network Exposure & Admission" → "**Rate limits:**" bullet (line 82 at contract time)

Extend the existing bullet (keep `60` / `12`, the headers, the 429 body and the "Forwarding headers are not trusted…" sentence intact) with, in substance and wording:

- "Tier matching follows the server's route matching: case-insensitive and tolerant of a trailing slash, with query strings ignored, so `/API/CHAT` and `/api/chat/` are charged the same tier as `/api/chat`."
- "The limiter tracks at most `512` peer addresses: at the cap, idle entries (no traffic for ten minutes) are swept first and then the least-recently-seen address is evicted, so a flood of distinct addresses cannot grow the map without bound."

The rest of the section (Bind, Registry lock, "What these are not") and lines 59, 74-75 are unchanged.

### 5.2 `docs/ai-architecture-multi-llm-and-testing.md` line 25 — Loopback Admission & Registry Lock paragraph

Keep every pinned string that `docParityRegistry.ts:195-204` (`http-admission-limits`) includes — `` `60` requests per minute ``, `` `12` requests per minute ``, `RateLimit-Remaining`, `LLM_CONFIG_LOOPBACK_ONLY` — and the loopback / `HOST` / `LLM_CONFIG_ALLOW_REMOTE` / `trust proxy` / "limiter, not authentication" content. Replace these two facts:

1. "the **18 exact routes** that spend a provider call" → "the **18 routes** that spend a provider call. Tier matching canonicalises the path before the exact lookup: case-insensitive, with an optional trailing slash and any query or fragment stripped — the way Express's default router matches a route — and with duplicate slashes collapsed and trailing slashes removed as defence in depth; so every spelling Express routes to a paid handler (`/api/chat`, `/API/CHAT`, `/api/chat/`, `/API/CHAT?x=1`) is charged the LLM tier, never the general one."
2. "Buckets are tracked per peer address: the sweep runs at most once a minute and is forced above 512 tracked keys; keys idle beyond ten minutes are dropped." → "Buckets are tracked per peer address: the housekeeping sweep runs at most once a minute and drops keys idle beyond ten minutes; the map is hard-capped at **512** tracked addresses — when a new address arrives at the cap, idle entries are swept first and, if the cap still binds, the least-recently-seen address (ties broken by lexicographic key order) is evicted, so the tracked count never exceeds `512`."

Line 196 ("The general tier admits `60` requests per minute; the 18 provider-spending routes admit `12` requests per minute.") remains true and needs no change; you may leave it. Line 258 (file map) is unchanged. The README §archive sentence and all fiction/satire copy are untouched.

### 5.3 Deferred docs / parity hand-offs (recorded, not done this iteration)

| Deferred item | Where | Why deferred |
| :--- | :--- | :--- |
| Extend parity row `http-admission-limits` (`src/game/docParityRegistry.ts:195-204`) includes/note to pin the canonical-tier rule + 512 hard cap and add its engine check in `src/game/docParityRegistry.test.ts` | parity files | Hot (`M src/game/docParityRegistry.ts`, `M src/game/docParityRegistry.test.ts`); captain directive: skip parity rows this iteration. Existing included strings remain present and true after §5.1–5.2. |
| No `DOCUMENTATION.md` update | `DOCUMENTATION.md` | Hot (modified externally); the parity sentence there still names "HTTP admission limits" and no number changed. |
| No gameplay/arena guide edits | `docs/gameplay-complete-guide.md`, `docs/arena-breeding-gambling.md`, … | Hot / arena lane; nothing in the guides states the exact-route or tracked-key detail (only README + annex do). |

DOCS acceptance: only `README.md` and `docs/ai-architecture-multi-llm-and-testing.md` changed among non-review docs; every `http-admission-limits` include string still present in the annex; `npm run lint`/`npm test` unaffected; `impl-docs.md` records the diff summary and the deferred table. Do **not** run or edit parity tests.

---

## 6. Contract F — VERIFICATION gates and probes

**Owner:** VERIFICATION task (after SECURITY, SYSTEMS, UI, DOCS). Writes `docs/reviews/improvement-sprint-3/03-verification-report.md` only; probes/scripts live under `/tmp/iter3-verify/` (never committed).

### 6.1 Static gates (run on the contracted snapshot; record exit codes and raw tails)

1. `npm run lint` → exit 0, no diagnostics.
2. `npm test` → exit 0; expect **1794 baseline tests + the new ones** (H10, H11, H13, H14, H15 in `httpRateLimit.test.ts`, H12 in `httpRateLimit.server.test.ts`; count new `test(` blocks and state the expected total), `fail 0`, `cancelled 0`, `skipped 0`, `todo 0`. Record exact `tests/pass/fail` lines and duration.
3. `npm run build` → exit 0; record module count/bundle names; only the pre-existing >500 kB advisory.
4. Targeted: `./node_modules/.bin/tsx --test src/game/httpRateLimit.test.ts src/game/httpRateLimit.server.test.ts` → all pass; report the per-test list (H1–H15 + `clientAddress`).

### 6.2 Snapshot & attribution before/after every gate

- Record `git rev-parse HEAD` (expect `668326c`; the team does not commit), `shasum -a 256` of all six Iteration-3 product/doc files (§0.3 list + the new `.server.test.ts) before and after; they must be stable across our run.
- Record `git status --porcelain` for the **non-Iteration-3** paths at run time (the §0.2 list will have changed — the tree is moving). State explicitly: "the worktree is moving under external uncommitted streams; edits to hot files are not Iteration 3's work or defects."
- If any gate fails in a file outside Iteration 3's changed paths (or in a test for a hot module), classify it **external**: capture the failing test id, file, one-line assertion and the latest diff/mtime evidence, re-run if appropriate, and let the integrator decide. Do not fix hot files, do not claim the failure as ours, and do not suppress it.

### 6.3 SV-F1 live probes (spend-free; the decisive proof)

Start the real server yourself on an ephemeral loopback port: `PORT=0 HOST=127.0.0.1 DISABLE_HMR=true node --import tsx server.ts` (or `npm run dev` with a free explicit `PORT`); capture the printed `server running on http://127.0.0.1:<port>`; stop it in `finally` and verify the port is free.

- **P1 tier headers (GET only):** send `GET` to each and record status + `RateLimit-Limit`:
  | GET | required `RateLimit-Limit` | required status |
  | :--- | :---: | :---: |
  | `/api/chat` | 12 | 404 JSON |
  | `/API/CHAT` | 12 | 404 JSON |
  | `/api/chat/` | 12 | 404 JSON |
  | `/api/chat?x=1` | 12 | 404 JSON |
  | `/API/CHAT/?x=1` | 12 | 404 JSON |
  | `/api//chat` | 12 | 404 JSON |
  | `/Api/Audience/` | 12 | 404 JSON |
  | `/api/geopolitics-news/AUTO/` | 12 | 404 JSON |
  | `/api/docs` | 60 | 200 JSON |
  | `/API/DOCS` | 60 | 200 JSON |
  | `/api/llm-config` | 60 | 200 JSON |
  | `/API/LLM-CONFIG/` | 60 | 200 JSON |
- **P2 exhaustion proof (still no provider spend):** on a fresh server process, loop `GET /API/CHAT` 13 times: the first 12 pass the limiter (status 404, `RateLimit-Limit: 12`), the 13th is **429** with `Retry-After` ≥ 1 and `{"error":"Too many requests.","retryAfterSeconds":N}`; then `GET /api/docs` still returns **200** with `RateLimit-Limit: 60` (general bucket unaffected). Record the codes/headers. (No refill wait is needed; 13 rapid requests at 0.2/s refill cannot regain a token.)
- **P3 handler-reach with an alias (spend-free):** `POST /API/CHAT` and `POST /api/chat/` with `Content-Type: application/json` and body `{}` → **400** `{"error":"Message text is required."}` and `RateLimit-Limit: 12` (the empty body is rejected at `server.ts:894-902` before any provider call). **Never** send a non-empty `message`.
- Before/after contrast (for the report): on `668326c`, `/API/CHAT` and `/api/chat/` returned `RateLimit-Limit: 60` (t1 §3.1; review-server-r1 §6.3). Optionally demonstrate the "before" by running the same probe against a `git archive HEAD` snapshot (as t1 did) — never by reverting files.

### 6.4 SV-F2 probe

- Pure probe with the injected clock (a `/tmp` script importing `createTokenBucket`, `LLM_LIMIT`, `MAX_TRACKED_KEYS`): insert 600 distinct keys at one frozen instant → print `size()` (expect **512** at every step after the 512th and at the end; never > 512); take a previously evicted key → fresh bucket. Also a mixed-activity probe (some keys refreshed) showing the least-recently-seen key is evicted, not the oldest-inserted. The unit tests H13/H14 remain the primary proof; the probe is independent evidence.

### 6.5 E2E attempt (one tier-1 test through the product runner)

`E2E_CHROME_NO_SANDBOX=1 node tests/e2e/run-e2e.mjs --tier=1 --filter="T1-F16-05" --json=/tmp/iter3-verify/e2e.json` — `T1-F16-05` (`tests/e2e/tier1-features.e2e.mjs:1803-1818`) boots the real app via the AppDriver and asserts `GET /api/llm-config` → 200 JSON with the Gemini provider; it exercises the admission middleware + the general tier end-to-end and needs no LLM call. Record pass/fail, timestamp, duration and the JSON path. If headless Chrome is unavailable or an external hot-file edit breaks the boot, record the **exact** failure and attribute it honestly; a failed attempt is not hidden and not converted into a pass claim. (This is an attempt, not a gate that may block the iteration on an external defect.)

### 6.6 Verification report contents (binding list)

1. Snapshot: HEAD, §0.3-style sha256 table for Iteration-3 files before/after, new test file hash.
2. Gates table (command, exit code, raw tail: tests/pass/fail/duration; build modules/bundles).
3. P1/P2/P3 outputs and P4 probe output, verbatim.
4. H1–H15 test list with pass status.
5. E2E attempt result or exact failure.
6. External-dirt list at run time + statement that it is not Iteration 3's work.
7. Verdict: PASS only if gates 6.1 are green on our files, P1–P4 meet the tables, and no Iteration-3-attributable failure remains; otherwise list the failing evidence and attribute each item (ours vs external).

---

## 7. Ownership map and sequencing

### 7.1 Standing role domains (disjoint by construction)

| Role | Domain (paths it may own) |
| :--- | :--- |
| **SECURITY** | `server.ts`; `src/game/httpRateLimit.ts`; `src/game/httpRateLimit.test.ts`; new `src/game/httpRateLimit.server.test.ts` (the `httpRateLimit*` module) |
| **SYSTEMS** | `src/game/**` **except** `httpRateLimit*` and the parity/doc-test files (`src/game/docParityRegistry.ts`, `docParityRegistry.test.ts`, `docs.test.ts`, `arenaDocParity.test.ts`) — **this iteration: no product work** (§3) |
| **UI (t6)** | `src/components/**`, `src/App.tsx` — **this iteration: no product work** (§4) |
| **DOCS** | `README.md`, `docs/**` (non-reviews), the two docs guides and `DOCUMENTATION.md`, and the parity files (`docParityRegistry.ts` + the parity tests) — **this iteration narrowed to `README.md` + `docs/ai-architecture-multi-llm-and-testing.md`** (§5) |
| **VERIFICATION / REVIEWS / INTEGRATION** | only reports under `docs/reviews/improvement-sprint-3/`; no product files |

### 7.2 This iteration's exact, disjoint write scopes

| Role (task) | Exact paths it may write | Out of scope (explicit; no blanket `docs/` entry) |
| :--- | :--- | :--- |
| **SECURITY** (impl) | `server.ts`, `src/game/httpRateLimit.ts`, `src/game/httpRateLimit.test.ts`, `src/game/httpRateLimit.server.test.ts` (new), `docs/reviews/improvement-sprint-3/impl-security.md` | All other `src/**` and `server.ts` beyond the admission line; `src/components/**`, `src/App.tsx`; `tests/**`; `docs/**` other than `docs/reviews/improvement-sprint-3/impl-security.md`; `docs/plans/living-arena/**`; `README.md`; `DOCUMENTATION.md`; `src/game/docParityRegistry*.ts` |
| **SYSTEMS** (documented no-op) | `docs/reviews/improvement-sprint-3/impl-systems.md` **only** | All of `src/**` and `server.ts` (no product edits this iteration); `tests/**`; `docs/**` other than `docs/reviews/improvement-sprint-3/impl-systems.md`; `README.md`; `DOCUMENTATION.md`; `docs/plans/living-arena/**` |
| **UI / t6** (documented no-op) | `docs/reviews/improvement-sprint-3/impl-ui.md` **only** | All of `src/**` (including `src/components/**`, `src/App.tsx`); `tests/**`; `docs/**` other than `docs/reviews/improvement-sprint-3/impl-ui.md`; `README.md`; `DOCUMENTATION.md`; `docs/plans/living-arena/**` |
| **DOCS** (narrowed) | `README.md`, `docs/ai-architecture-multi-llm-and-testing.md`, `docs/reviews/improvement-sprint-3/impl-docs.md` | All of `src/**` (including `docParityRegistry.ts` / `.test.ts` and all guides' code pins); `tests/**`; `docs/**` other than `docs/ai-architecture-multi-llm-and-testing.md` and `docs/reviews/improvement-sprint-3/impl-docs.md`; `docs/plans/living-arena/**`; `DOCUMENTATION.md`; `docs/gameplay-complete-guide.md` |
| **VERIFICATION** | `docs/reviews/improvement-sprint-3/03-verification-report.md`; probe scripts under `/tmp/iter3-verify/` (outside the repo) | All `src/**`, `server.ts`, `tests/**`, `README.md`, `docs/**` other than its report; `docs/plans/living-arena/**` |
| **REVIEWS** | their own report(s) under `docs/reviews/improvement-sprint-3/` (e.g. `04-review-security-r1.md`, `05-review-docs-r1.md`, `06-review-systems-r1.md` — names as the captain assigns) | All `src/**`, `server.ts`, `tests/**`, `README.md`, `docs/**` other than their own report; `docs/plans/living-arena/**` |
| **INTEGRATION** | `docs/reviews/improvement-sprint-3/09-integration-report.md` | All `src/**`, `server.ts`, `tests/**`, `README.md`, `docs/**` other than its report; `docs/plans/living-arena/**` |

No path above appears in two roles' write scopes. Every role that owns a log inside `docs/reviews/improvement-sprint-3/` names that log explicitly; none blacklists `docs/` wholesale.

**Cold-path check (contract time):** every product/doc path in the SECURITY and DOCS write scopes is cold — identical to HEAD `668326c`, §0.3 hashes, `git diff --stat` empty (`server.ts`, `src/game/httpRateLimit.ts`, `src/game/httpRateLimit.test.ts`, `README.md`, `docs/ai-architecture-multi-llm-and-testing.md`). `src/game/httpRateLimit.server.test.ts` is a new file; the logs are new files under `docs/reviews/improvement-sprint-3/`. No hot file from §0.2/§8 appears in any write scope. Before editing, re-run the hash check (§0.2 rule 1); if a scope file is no longer cold, stop and report.

### 7.3 Sequencing

1. **SECURITY** — implement Contracts A + B in the four owned code/test files; run targeted tests, lint, full `npm test`, build; write `impl-security.md` (files, hashes, commands, results, H1–H15 status, any external dirt). No docs edits.
2. **SYSTEMS** — after SECURITY: documented no-op; write `impl-systems.md` with the §3 deferral evidence. No product edits.
3. **UI (t6)** — documented no-op; write `impl-ui.md`. No product edits.
4. **DOCS** — after SECURITY is green: edit `README.md` + `docs/ai-architecture-multi-llm-and-testing.md` per §5; write `impl-docs.md`; run `npm run lint`/`npm test` (no parity edits).
5. **VERIFICATION** — §6: gates, snapshot hashes, P1–P4 probes, E2E attempt, report.
6. **REVIEWS** — security review of A/B against §1/§2; docs review of §5 against the two files; systems review confirming the documented no-op; findings go through the normal repair loop.
7. **INTEGRATION** — final path audit vs `668326c`: Iteration-3 product/doc changes must be exactly `server.ts`, `src/game/httpRateLimit.ts`, `src/game/httpRateLimit.test.ts`, `src/game/httpRateLimit.server.test.ts` (new), `README.md`, `docs/ai-architecture-multi-llm-and-testing.md` + `docs/reviews/improvement-sprint-3/**`; confirm no hot file was touched by our team; final gate re-run; sign-off.

---

## 8. Non-goals

- **Living-arena / racing feature lane** (out of scope by name): `src/game/raceEngine.ts`, any `cursusChampionship` file (`src/game/cursusChampionship.ts`, its test — now present untracked), `src/game/arenaShow.ts`, `src/components/RaceTrack3D.tsx`, `src/components/raceStage.ts`, `src/components/CombatArena3D.tsx`, every `arena*.ts` engine, `docs/plans/living-arena/**`, `tests/e2e/living-arena.e2e.mjs`.
- **Hot files at contract time** (§0.2) — must not be edited by any Iteration 3 role: `src/game/arenaFallen.ts`, `arenaGear.ts`, `arenaLedger.ts`, `arenaTraining.ts` (+ tests), `src/game/actionGating.ts` (+ test), `src/game/data.ts`, `src/game/imperialMissionEngine.ts`, `src/game/raceEngine.ts`, `src/game/saveSystem.ts`, `src/game/strategyEngine.ts`, `src/game/tavernEngine.ts`, `src/game/types.ts`, `src/game/docParityRegistry.ts` (+ test), `src/components/CouncilView.tsx`, `PolityView.tsx`, `WarTableView.tsx`, `src/App.tsx`, `src/game/corridorLedger.ts`, `constitutionalCore.test.ts`, `DOCUMENTATION.md`, `docs/arena-breeding-gambling.md`, `docs/gameplay-complete-guide.md`, `docs/zersetzung-and-propaganda.md`, and others listed in §0.2. If a file not listed becomes dirty externally, treat it as hot and ask the captain before touching it.
- The seven deferred audit findings (RF-1…RF-7) and anything else from the audit's "tried and found sound" or roadmap lists — no implementation, no tests, no partial prep.
- `DOCUMENTATION.md` edits, parity registry rows/tests, any guide edits this iteration (deferred — §5.3).
- Changing Express routing flags (`case sensitive routing`, `strict routing`), `trust proxy`, `clientAddress`, the rate limits, route declarations, or any handler body.
- New dependencies, lockfile changes, config changes, a schema change, a save-breaking change, or a new screen/subsystem.
- **Commits** (captain/integrator only), and touching `tests/e2e/**`.
- Changing the fiction, tone, satire stance or any player-facing narrative copy. The dystopian-satire stance documented in `CLAUDE.md` and the guides is preserved; the only wording changes are operator documentation for admission control.
- Percent-decoded / dot-segment / backslash path spellings beyond §1.3 (Express does not route them; probed).

---

## 9. Definition of done

Iteration 3 is done when, on a snapshot whose HEAD is still `668326c` plus the team's uncommitted edits:

1. **Contract A**: `canonicalRoutePath` + `isLlmRoute` canonicalisation + raw-URL call in `server.ts` as in §1.3; N1–N7 hold; H10, H11, H12, H15 pass; H1–H9 untouched and green.
2. **Contract B**: exported `MAX_TRACKED_KEYS = 512`, hard cap with sweep-first deterministic LRU eviction; H13, H14 pass; H5/H9 green; `size()` never exceeds 512.
3. **Contract C**: `impl-systems.md` records the documented no-op with the RF-1…RF-7 deferral evidence at its timestamp; no `src/game/**` product edit by SYSTEMS.
4. **Contract D**: `impl-ui.md` records the no-op; no Iteration-3 change under `src/components/**` or `src/App.tsx`.
5. **Contract E**: `README.md` and `docs/ai-architecture-multi-llm-and-testing.md` updated per §5.1–5.2 (the stale "18 exact routes" and "forced above 512 tracked keys" claims gone); all `http-admission-limits` includes still present; no other non-review doc changed; `impl-docs.md` records the deferred parity hand-offs; no `DOCUMENTATION.md` / parity / guide edits.
6. **Contract F**: `03-verification-report.md` contains the required evidence; `npm run lint` exit 0; `npm test` 0 fail on our files; `npm run build` exit 0; P1–P4 match the tables; E2E attempt recorded honestly; external dirt attributed.
7. **Reviews** pass (security, docs, systems no-op); **integration** confirms the changed-path set of §7.3(7) and that no hot file was touched by our team.
8. No commit, no dependency, no config change, no save-shape change; satire intact.

**If no audit finding is accepted (the case here):** the iteration is **the SV-F1 + SV-F2 security fix plus verification**, with SYSTEMS, UI and the parity/guide docs as documented no-ops. Do not invent work, do not pull in t1's candidate menu or roadmap items, and do not take a hot-file finding "partially" — the deferred table in §3.1 is the record for the next iteration, when those files are cold.

---

## Appendix A — Contract-time evidence (commands and outputs)

| Purpose | Command / probe (run 2026-12-15T19:34–19:37Z UTC unless noted) | Result |
| :--- | :--- | :--- |
| Current bytes / dirt | `git rev-parse --short HEAD`; `git status --porcelain`; `git diff --stat -- server.ts src/game/httpRateLimit.ts src/game/httpRateLimit.test.ts README.md docs/ai-architecture-multi-llm-and-testing.md` | HEAD `668326c`; dirty list in §0.2; the five SECURITY/DOCS files have no diff; sha256 in §0.3 |
| Audit vs current hot status | `git status --porcelain -- <audit files>` | `M` PolityView.tsx, arenaFallen(.test), arenaGear(.test), arenaTraining(.test), raceEngine, saveSystem, strategyEngine; `?? cursusChampionship.ts/.test.ts`; `arenaHonour.ts`, `arenaWounds.ts`, `combatEngine.ts`, `slaveEconomyEngine.ts`, `arenaCallings.ts`, `crowdMoodEngine.ts`, `spectacleGrade.ts` clean at this instant |
| Drifted audit anchors (current tree) | `grep -n "export function resolveRace\|hazardDeaths = entrants.filter" src/game/raceEngine.ts`; `grep -n "function applyArenaOutcomePost\|recordArenaFallen(\|recordArenaCareers(" src/game/strategyEngine.ts`; `grep -n "const oldest = Object.entries(training)" src/game/arenaTraining.ts`; `grep -n "const trainees = arenaTrainingOptions" src/components/PolityView.tsx`; `grep -n "const fallenKeys" src/components/PolityView.tsx` | `resolveRace` `:1482` (audit `:1177`), `hazardDeaths` `:1921` (audit `:1323`); `applyArenaOutcomePost` `:3446`, `recordArenaCareers` `:3578`, `recordArenaFallen` `:3582` (audit `:3586-3690`); training sort `:201` (audit `:194-204`); trainees `:5646`; `fallenKeys` `:5545` |
| Express matching | `node /tmp/arch-probe/probe-routing2.mjs` (repo `express@4.22.3`, one `app.post('/api/chat', …)` + `/api/geopolitics-news/auto`, `POST {}`) | table in §1.2: case / one trailing slash / query accepted; `/api//chat`, `/api/chat//`, `/api/geopolitics-news//auto`, `/api/%63hat`, `/api/chat%2F` → 404; `/api/./chat` arrives normalised as `/api/chat` |
| Route table ↔ LLM_ROUTES | `grep -o "app\.post('/api/…'" server.ts` sorted vs the 18 `LLM_ROUTES` entries | 19 POST routes; the only one not in `LLM_ROUTES` is `/api/llm-config`; 2 GET routes `/api/docs`, `/api/llm-config` |
| Severity context (from t1) | `00-rebaseline.md` §3.1–3.2 | live 668326c: `/api/chat` `RateLimit-Limit 12`; `/API/CHAT`, `/api/chat/`, `/Api/Audience/` → 60; 600 active keys → `size() = 600` |
| H12 boot recipe | `PORT=0 HOST=127.0.0.1 DISABLE_HMR=true node --import tsx server.ts` (killed afterwards; port free) | prints `Lex Atlantis: Imperium server running on http://127.0.0.1:<port>` (+ harmless `[port] … took <port>` line); single process, killed cleanly |
| Handler validation (spend-free proof) | read `server.ts:894-902` | `app.post('/api/chat')` returns `400 {"error":"Message text is required."}` when `message` is missing/blank, **before** `hasAnyConfiguredProvider()` and any provider call |
| `httpRateLimit.ts` anchors | read current `:50-60,67-93,143-215` | `GENERAL_LIMIT` `:42`, `LLM_LIMIT` `:51`, `RATE_LIMIT_IDLE_MS` `:54`, `SWEEP_INTERVAL_MS` `:57`, `MAX_TRACKED_KEYS` `:60` (not exported), `LLM_ROUTES` `:67-86` (18), `isLlmRoute` `:89-93`, insert `:167-169`, sweep `:200-206`; hash `8b0a7264…` |
| Admission block anchors | read current `server.ts:748-775` | buckets `:753-754`; `app.use('/api', …)` `:755-773`; `pathOnly` `:759`; bucket choice `:760`; `express.json` `:775`; `trust proxy` only in the comment `:750`; `requireLocalLlmConfig` `:839-848`; 404 `/api` JSON `:2581` |
| README anchors | read `README.md:56-88` | bind `:59`, multi-instance `:63-75`, admission bullets `:81-85` (rate limits `:82`), "What these are not" `:84` |
| Annex anchors | read `docs/ai-architecture-multi-llm-and-testing.md` grep + line 25 | `:25` Loopback Admission paragraph ("18 exact routes", "forced above 512 tracked keys"), `:196` cross-cutting summary, `:258` file map |
| Parity includes | read `src/game/docParityRegistry.ts:195-204` | `http-admission-limits`: includes `` `60` requests per minute ``, `` `12` requests per minute ``, `RateLimit-Remaining`, `LLM_CONFIG_LOOPBACK_ONLY`; doc `docs/ai-architecture-multi-llm-and-testing.md`; owner `src/game/httpRateLimit.ts` |
| E2E target | read `tests/e2e/tier1-features.e2e.mjs:1803-1818`; `run-e2e.mjs:46-47,80-82` | `T1-F16-05` boots the app and fetches `/api/llm-config` → expects 200 + providers incl. gemini; `--filter` is a case-insensitive RegExp over `id feature track name` |

*End of contracts. Only file written by this task: `docs/reviews/improvement-sprint-3/02-iteration-contracts.md`. No product code, test, guide, parity file or config was edited; no commit was made.*
