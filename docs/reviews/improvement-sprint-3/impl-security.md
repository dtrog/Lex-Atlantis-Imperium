# impl-security — SECURITY implementation log (SV-F1 + SV-F2)

Task: **t4 — Implementation (SECURITY): SV-F1 canonical route tiering and SV-F2 hard key ceiling**
Contract: `docs/reviews/improvement-sprint-3/02-iteration-contracts.md` §1 (Contract A) and §2 (Contract B).
Implementation timestamp: 2026-12-15T19:35–19:45Z. HEAD unchanged: `668326c` (no commit, no reset, no checkout).
No live LLM/provider call was made: probes use the pure limiter or `GET` / empty-body `POST {}` requests that the chat handler rejects with 400 before any provider-config check.

## 1. Files changed (only the SECURITY scope)

| File | Status | SHA-256 after |
| :--- | :--- | :--- |
| `server.ts` | modified (admission line only) | `223febbe979250c620920f04fb55b8dd7ae5939b567df1e1060791da8306eb7b` |
| `src/game/httpRateLimit.ts` | modified | `a936c644cca8851d9740b9b2907dd40c56fac767023cc30481c812a2084a404a` |
| `src/game/httpRateLimit.test.ts` | modified (H10, H11, H13, H14, H15 added; H1–H9 + clientAddress untouched) | `39eb5040c754c67a398dd39ae05cdc01204971911d9773418c3af6c480ffdddf` |
| `src/game/httpRateLimit.server.test.ts` | new (H12) — part of the contract §1.6 / §7.2 SECURITY scope | `fdec5bab5d1503516d7d87a063e62ecd87d90a813ce861741982705d6edcfb90` |
| `docs/reviews/improvement-sprint-3/impl-security.md` | new (this log) | — |

Pre-change SHA-256 (== HEAD `668326c`): `server.ts a589af4b64f0bbbe5f3e6439c93a7f91cb18f68dbc92cc8149a517d5300259d7`; `src/game/httpRateLimit.ts 8b0a7264ac01be260f203dc7465222f919a24b7d17c40e91b2d7ebc26d32afd6`; `src/game/httpRateLimit.test.ts 05371dcacfd04185c8e501524d910ad265f52d941239405281e28814e2600599`. All three were cold at contract time and at task start (`git status --porcelain -- <paths>` empty). `httpRateLimit.server.test.ts` did not exist.

`git status --porcelain` after: `M server.ts`, `M src/game/httpRateLimit.test.ts`, `M src/game/httpRateLimit.ts`, `?? src/game/httpRateLimit.server.test.ts`, `?? docs/reviews/improvement-sprint-3/` (logs). Nothing else was written; `src/components/**`, `src/App.tsx`, other `src/game/**`, `DOCUMENTATION.md`, parity files, `tests/e2e/**`, `README.md` and all guides were not touched. No commits/resets; the external arena/racing/Intercessionis dirt is untouched.

## 2. SV-F1 — canonical route tier classification (Contract A)

### Change

- **`src/game/httpRateLimit.ts:104`** — new exported pure `canonicalRoutePath(path)` implementing §1.3 steps 1–6 exactly: `''` for non-string/empty; cut at the first `?` and the first `#` (query/fragment excluded); `.toLowerCase()`; collapse runs of `/` to `/`; strip trailing `/` while keeping `'/'`; no percent-decode, no dot-segment resolution, no trim, no timers/RNG.
- **`src/game/httpRateLimit.ts:123`** — `isLlmRoute(path)` is now `typeof path === 'string' && path.length > 0 && LLM_ROUTES.has(canonicalRoutePath(path))`. `LLM_ROUTES` is unchanged: same 18 lower-case canonical strings, still `ReadonlySet<string>`.
- **`server.ts:763`** — the admission middleware's tier selection is now
  `const bucket = isLlmRoute(req.originalUrl || req.url || '') ? llmApiBucket : generalApiBucket;`
  with the contract comment replacing the old `pathOnly` split. Everything else in `server.ts:755-773` is byte-identical: `clientAddress(req)`, `bucket.take(peer)`, the three `RateLimit-*` headers, the 429 + `Retry-After` + `{"error":"Too many requests.","retryAfterSeconds":N}` body, `return next()`. `app.use(express.json({ limit: '1mb' }))` remains immediately after the limiter (`:778`); single limiter before body parsing. `trust proxy` stays unset (only the comment at `:750`); no `app.set(...)` routing flags; `clientAddress`, `requireLocalLlmConfig`, limits, headers, bodies and the route table are unchanged (19 POST `/api` = 18 `LLM_ROUTES` + `/api/llm-config`).

### Express matching semantics (probed, not guessed)

Express 4.22.3 with default flags (`case sensitive routing` off, `strict routing` off) routes case variants, one optional trailing slash and query strings to the same handler; duplicate slashes (`/api//chat`, `/api/chat//`, `/api/geopolitics-news//auto`) are **not** routed (404), and percent-encoded forms are not decoded. The classifier therefore canonicalises all Express-routed spellings to the LLM tier and classifies duplicate-slash spellings defensively into the LLM tier even though Express 404s them (contract §1.2/§1.5). Percent-encoded spellings stay general.

### Exact aliases proven

Per-alias pre-fix vs post-fix `isLlmRoute` (script `/tmp/rt-sv/pre-fix-probe.ts` and `/tmp/rt-sv/post-fix-probe.ts`, pure module):

| Spelling | Express routes to `/api/chat` handler | Pre-fix | Post-fix |
| :--- | :---: | :---: | :---: |
| `/API/CHAT` | yes | `false` (general 60) | `true` (LLM 12) |
| `/api/chat/` | yes | `false` (60) | `true` (12) |
| `/api/chat?x=1` | yes | `true` | `true` |
| `/API/CHAT?x=1` | yes | `false` (60) | `true` (12) |
| `/api/CHAT?a=1&b=2` | yes | `false` (60) | `true` (12) |
| `/api/chat/?x=1` | yes | `false` (60) | `true` (12) |
| `/API/CHAT/?x=1` | yes | `false` (60) | `true` (12) |
| `/api//chat` | no (404) | `false` (60) | `true` (12, defensive) |
| `/api/chat//` | no (404) | `false` (60) | `true` (12, defensive) |
| `/api/geopolitics-news/AUTO` | yes | `false` (60) | `true` (12) |
| `/api/geopolitics-news/auto/` | yes | `false` (60) | `true` (12) |
| `/api/geopolitics-news//auto` | no (404) | `false` (60) | `true` (12, defensive) |
| `/Api/Audience/` | yes | `false` (60) | `true` (12) |
| `/api/chat/extra`, `/api/chat/extra/` | no (404) | `false` | `false` |
| `/API/DOCS`, `/api/docs/` | general (200) | `false` | `false` |
| `/API/LLM-CONFIG`, `/api/llm-config/` | general (200) | `false` | `false` |
| `/api/chat%2F`, `/api/%63hat` | no (encoded, not decoded) | `false` | `false` |
| `''`, `/api`, `/api/` | — | `false` | `false` |

Pre-fix evidence (captured before the fix was applied, then the fixed files were restored from a `/tmp` copy — no git checkout/reset): the pre-fix script printed `"/API/CHAT" -> false`, `"/api/chat/" -> false`, `"/API/CHAT?x=1" -> false`, `"/api/chat/?x=1" -> false`, `"/api//chat" -> false`, `"/Api/Audience/" -> false`; `LLM_ROUTES.size 18`. Post-fix the same probe prints `true` for all those aliases and `false` for `/API/DOCS`, `/api/chat/extra`, `/api/chat%2F`.

### Tests that fail without the fix

- **`src/game/httpRateLimit.test.ts` H10** — `H10: canonicalRoutePath folds case, trailing slashes, duplicate slashes, query and fragment`
- **`src/game/httpRateLimit.test.ts` H11** — `H11: isLlmRoute matches every alias of the 18 paid routes and keeps general routes general` (loops all 18 `LLM_ROUTES` × uppercase / trailing slash / uppercase+slash+query / double-slash, plus the explicit matrix above and `LLM_ROUTES.size === 18`)
- **`src/game/httpRateLimit.test.ts` H15** — `H15: LLM_ROUTES is exactly the POST /api route table minus /api/llm-config` (source pin: 19 `app.post('/api/…')` routes = 18 `LLM_ROUTES` + `/api/llm-config`)
- **`src/game/httpRateLimit.server.test.ts` H12** — `H12: the real server charges every alias to the LLM tier` — boots the real server with `node --import tsx server.ts` (`PORT=0`, `HOST=127.0.0.1`, `DISABLE_HMR=true`, 45 s boot deadline, SIGTERM then SIGKILL in `finally`) and asserts the live `RateLimit-Limit` header + status for the GET matrix: `/api/chat`, `/API/CHAT`, `/api/chat/`, `/api/chat?x=1`, `/API/CHAT/?x=1`, `/api//chat`, `/Api/Audience/`, `/api/geopolitics-news/AUTO/` → `12` / 404; `/api/docs`, `/API/DOCS`, `/api/llm-config`, `/API/LLM-CONFIG/` → `60` / 200 (8 LLM-bucket and 4 general-bucket takes). Then the spend-free handler-reach proofs: `POST /API/CHAT` and `POST /api/chat/` with `content-type: application/json`, body `'{}'` → `400 {"error":"Message text is required."}` and `ratelimit-limit: 12` (total 10 LLM takes of 12). Never sends a non-empty `message`; GET only for the matrix.

**Pre-fix failure captured** (fixed files temporarily replaced by their `git show HEAD:` copies, then restored from `/tmp/rt-sv/*.fixed.ts`; final hashes above):
- Pure test file pre-fix: `SyntaxError: The requested module './httpRateLimit' does not provide an export named 'MAX_TRACKED_KEYS'` → `tests 1, pass 0, fail 1` (the new exports are absent pre-fix; H10/H11 would also fail on the old `isLlmRoute`).
- H12 pre-fix: `AssertionError [ERR_ASSERTION]: RateLimit-Limit for /API/CHAT — '60' !== '12'` → `tests 1, pass 0, fail 1`.

**Post-fix targeted run** — `./node_modules/.bin/tsx --test src/game/httpRateLimit.test.ts src/game/httpRateLimit.server.test.ts`: `tests 16, pass 16, fail 0, cancelled 0, skipped 0, todo 0` (H1–H15 + `the bucket key is the peer socket address and never a forwarding header`; H12 passed in ~7.4 s).

## 3. SV-F2 — hard cap on tracked bucket keys (Contract B)

### Change (all in `src/game/httpRateLimit.ts`)

- **`:67`** — `export const MAX_TRACKED_KEYS = 512;` (was a private const); comment rewritten to describe the hard cap, sweep-first rule, LRU-by-`lastRefillMs` with ascending-lexicographic tie-break, and that existing keys are never evicted by their own `take`.
- **`:196`** — new `sweepIdle(nowMs)` helper: sets `lastSweepMs = nowMs` and deletes every entry with `nowMs - lastRefillMs > RATE_LIMIT_IDLE_MS` (same strict `>` as the old sweep; the old `bucketKey === key` skip is unnecessary because the current key was just touched to `nowMs` and is never idle).
- **`:209`** — new `evictLeastRecentlySeen()` helper: picks the entry with the smallest `lastRefillMs`; ties (equal `lastRefillMs`) break by ascending lexicographic key string (`bucketKey < victimKey`), never by Map insertion order; deletes it; returns `false` only for an empty map.
- **`take(key, cost)` new-key branch** — when `buckets.get(key)` is absent and `buckets.size >= MAX_TRACKED_KEYS`: `sweepIdle(nowMs)` first (regardless of the minute timer), then `while (buckets.size >= MAX_TRACKED_KEYS) evictLeastRecentlySeen()` until there is room, **then** insert the fresh key `{ tokens: capacity, lastRefillMs: nowMs }`. Existing-key branch (refill/consume) is untouched and never evicts.
- **End-of-take periodic sweep** — the old `|| buckets.size > MAX_TRACKED_KEYS` forced-sweep trigger is removed; the periodic sweep is now `if (nowMs - lastSweepMs >= SWEEP_INTERVAL_MS) sweepIdle(nowMs)` with unchanged once-a-minute cadence (H5 unchanged).
- Unchanged: token accounting/decisions, `GENERAL_LIMIT`, `LLM_LIMIT`, `RATE_LIMIT_IDLE_MS`, `SWEEP_INTERVAL_MS`, `clientAddress`, `isLoopbackAddress`, injected clock only, no timers/RNG/express (H9 green).

### Policy (as contracted)

Hard cap 512. A **new** key arriving at the cap: (1) idle sweep first (`nowMs - lastRefillMs > 10 min`, strict `>`), (2) if still full, evict the least-recently-seen entry (min `lastRefillMs`, ties ascending lexicographic key) until `size < 512`, (3) insert fresh. Existing keys are never evicted by their own `take`; an evicted key's next `take` is a fresh bucket. `size()` is `<= 512` after every `take`.

### Tests (in `src/game/httpRateLimit.test.ts`)

- **H13** — `H13: the tracked-key map is hard-capped at MAX_TRACKED_KEYS under a flood of distinct active keys` — 600 distinct peers at a frozen clock; asserts `size() <= 512` after **every** take, final `size() === 512`, and that the evicted smallest key (`'10.1.0.0'`) restarts fresh (`remaining === 1` on capacity 2) while the size stays 512.
- **H14** — `H14: at the cap the idle sweep runs first, then the least-recently-seen key is evicted` — (a) 512 peers at advancing clock, refresh `peer-000`, add `peer-512`: `peer-001` (LRU) is evicted and restarts fresh (`remaining 2`), refreshed `peer-000` survives with `remaining 0`; (b) 512 keys then `RATE_LIMIT_IDLE_MS + 1` idle: a new peer sweeps all 512 idle entries, `size() === 1`, no active eviction needed.

Pre-fix evidence: `/tmp/rt-sv/pre-fix-probe.ts` printed `pre-fix max tracked keys after 600 distinct keys: 600 final 600` at the frozen clock (and `MAX_TRACKED_KEYS` was not exported). Post-fix: `/tmp/rt-sv/post-fix-probe.ts` printed `MAX_TRACKED_KEYS 512 post-fix max size 512 final 512`; mixed-activity: `after LRU eviction size 512 peer-000 remaining 0 peer-001 remaining 2` (peer-001 evicted/restarts fresh, refreshed peer-000 survived); sweep-first: `sweep-first at cap: size after new key (expect 1) 1 allowed true`.

## 4. Commands and results

| Command | Exit | Result |
| :--- | :---: | :--- |
| `npm run lint` (19:43:14Z) | 1 | **No diagnostics in any SECURITY file.** 4 external diagnostics remain in files owned by the concurrent racing/championship and save streams: `src/game/cursusChampionship.test.ts(305,16): TS2532 Object is possibly 'undefined'` (1) and `src/game/raceEngine.test.ts(1221,37), (1229,37), (1235,38): TS2352` (3). Those files were already dirty/untracked before this task and were not edited here. |
| `npm test` (19:42Z) | 1 | `tests 1877, pass 1875, fail 2, cancelled 0, skipped 0, todo 0, duration_ms 23515.7`. Both failures are **external** in-flight stream tests: `Cursus Championship: pure calls never mutate their input and resolve is once-only` (`src/game/cursusChampionship.test.ts`, racing lane) and `An old-shape save missing fields, with wrong types and null numbers, loads into a valid defaulted state` (`src/game/saveSystem.test.ts:402`, save lane: `campaign.cursusChampionship must be defined after normalization`). All 16 limiter tests (H1–H15 + clientAddress) passed in the full run. |
| `npm run build` (19:42:50Z) | 0 | `✓ built in 3.44s`; `dist/assets/index-Ca0MkCtF.css 134.99 kB`, `dist/assets/index-iI4DOHqY.js 2,994.21 kB`; only the pre-existing >500 kB chunk advisory. Client bundle size/hash reflects the other streams' uncommitted changes; no build error in the SECURITY files. |
| `./node_modules/.bin/tsx --test src/game/httpRateLimit.test.ts src/game/httpRateLimit.server.test.ts` | 0 | `tests 16, pass 16, fail 0, cancelled 0, skipped 0, todo 0, duration_ms 13576.7` (H1–H15 + clientAddress). |

**External dirt / attribution:** the worktree is moving under external uncommitted streams (living-arena/racing/championship, "Lex Intercessionis"). The lint/test diagnostics listed above are in `src/game/raceEngine.test.ts`, `src/game/cursusChampionship.test.ts`, `src/game/saveSystem.test.ts` (driven by modified `src/game/saveSystem.ts`) — none are Iteration-3 files or imports of `httpRateLimit`. They are **external** and not repaired here (out of scope, hot files). At the contract baseline (pristine `668326c`) lint was exit 0 and tests were 1794/1794; the four new limiter test blocks plus H12 raise the expected total by 6 tests (H10, H11, H12, H13, H14, H15) once the external stream settles.

**Other invariants checked:** `grep -n "trust proxy" server.ts` → only the comment at `:750`; `grep -n "app\.set(" server.ts` → none; `express.json` still at `:778` after the limiter at `:755`; `grep -n "isLlmRoute(" server.ts` → only `:763`; `LLM_ROUTES.size === 18` (H11/H15); no new dependency or config change; H9 purity check still green (no timers/RNG/express/node:http in `httpRateLimit.ts`).

## 5. Hand-off for DOCS (task t7, Contract E — no docs were edited here)

DOCS should make exactly these two non-review edits after SECURITY is green, keeping all existing pinned strings:

1. **`README.md`** — "Network Exposure & Admission" → existing "**Rate limits:**" bullet (line 82 at contract time). Keep `60` / `12`, the headers, the 429 body and the "Forwarding headers are not trusted…" sentence intact. Add, in substance:
   - "Tier matching follows the server's route matching: case-insensitive and tolerant of a trailing slash, with query strings ignored, so `/API/CHAT` and `/api/chat/` are charged the same tier as `/api/chat`."
   - "The limiter tracks at most `512` peer addresses: at the cap, idle entries (no traffic for ten minutes) are swept first and then the least-recently-seen address is evicted, so a flood of distinct addresses cannot grow the map without bound."
2. **`docs/ai-architecture-multi-llm-and-testing.md`** line 25 (Loopback Admission & Registry Lock paragraph) — keep every `http-admission-limits` pinned string (`` `60` requests per minute ``, `` `12` requests per minute ``, `RateLimit-Remaining`, `LLM_CONFIG_LOOPBACK_ONLY`) and the loopback/`HOST`/`LLM_CONFIG_ALLOW_REMOTE`/`trust proxy`/"limiter, not authentication" content. Replace the two stale facts:
   - "the **18 exact routes** that spend a provider call" → "the **18 routes** that spend a provider call. Tier matching canonicalises the path before the exact lookup: case-insensitive, with an optional trailing slash and any query or fragment stripped — the way Express's default router matches a route — and with duplicate slashes collapsed and trailing slashes removed as defence in depth; so every spelling Express routes to a paid handler (`/api/chat`, `/API/CHAT`, `/api/chat/`, `/API/CHAT?x=1`) is charged the LLM tier, never the general one."
   - "Buckets are tracked per peer address: the sweep runs at most once a minute and is forced above 512 tracked keys; keys idle beyond ten minutes are dropped." → "Buckets are tracked per peer address: the housekeeping sweep runs at most once a minute and drops keys idle beyond ten minutes; the map is hard-capped at **512** tracked addresses — when a new address arrives at the cap, idle entries are swept first and, if the cap still binds, the least-recently-seen address (ties broken by lexicographic key order) is evicted, so the tracked count never exceeds `512`."
3. **Deferred (do NOT do this iteration):** parity row `http-admission-limits` in `src/game/docParityRegistry.ts` + its test, `DOCUMENTATION.md`, and any gameplay/arena guides (see contract §5.3). DOCS writes only `README.md`, `docs/ai-architecture-multi-llm-and-testing.md` and its own `docs/reviews/improvement-sprint-3/impl-docs.md`.

## 6. Status

- Contract A (SV-F1): implemented as contracted; H10, H11, H12, H15 pass; H1–H9 and clientAddress unchanged/green; server admission block otherwise byte-identical.
- Contract B (SV-F2): implemented as contracted; H13, H14 pass; H5/H9 green; `size()` never exceeds 512.
- Gates: targeted limiter suite green; build exit 0; `npm run lint` and `npm test` have only **external** failures in in-flight other-stream files (see §4), no SECURITY-file diagnostic or failing limiter test. Honest attribution: not Iteration-3 work, not fixed here.
