# Impl log — SERVER: HTTP hardening (RT-4) — t4

> **Task:** t4 (implementation) · **Owner:** server-hardener · **Date:** 2026-12-13
> **Contract:** `docs/reviews/improvement-sprint-2/00-sprint-contracts.md` §3.1–§3.5, gates §6 G5–G9; threat from `docs/reviews/improvement-sprint/02-red-team-audit.md` §RT-4.
> **Tree:** `git log -1` still `d6a205c` — nothing committed, reset or stashed.
> **Baseline before this task:** `npm run lint` exit 0, `npm test` **944/944** (t3's count; the sprint baseline was 911).
> **After this task:** `npm run lint` exit 0, `npm test` **954/954 pass, 0 fail** (+10 limiter tests), `npm run build` exit 0.
> **Scope respected:** only `server.ts`, `src/game/httpRateLimit.ts`, `src/game/httpRateLimit.test.ts` and this log. No engine, component, `DOCUMENTATION.md`, `docs/**` (except this log), `tests/e2e/**`, `package.json`, `vite.config.ts` or `.env.example` edit. The concurrent UI edits (`src/App.tsx`, `src/components/PolityView.tsx`) and the t3 engine edits are other owners' work, untouched here.

---

## 0. Item status at a glance

| # | Contract item | Status |
| :-- | :--- | :--- |
| C1 | Loopback bind by default, `HOST` the only override | implemented |
| C2 | Startup banner prints the real address + `[security]` warning off-loopback | implemented |
| C3 | Pure token-bucket module `src/game/httpRateLimit.ts` (injected clock, no express/timers/RNG) | implemented |
| C4 | Two tiers: `LLM_LIMIT` (12, 0.2/s) for 18 exact LLM routes, `GENERAL_LIMIT` (60, 1/s) for the rest | implemented |
| C5 | Limiter mounted on `/api/*` **before** `express.json`, so throttled requests skip body parsing | implemented |
| C6 | `RateLimit-Limit/-Remaining/-Reset` on every `/api` response; 429 + `Retry-After` + `{error, retryAfterSeconds}` | implemented |
| C7 | Real peer address (`req.socket.remoteAddress`); no `trust proxy`, no `X-Forwarded-For` read | implemented |
| C8 | `POST /api/llm-config` loopback-only, 403 `LLM_CONFIG_LOOPBACK_ONLY`, `LLM_CONFIG_ALLOW_REMOTE=1` escape hatch, `GET` unchanged | implemented |
| C9 | Idle-key eviction (10 min, sweep ≤ 1/min or > 512 keys) | implemented |
| C10 | H1–H9 tests + spoofed-forwarding-header test | implemented (`httpRateLimit.test.ts`, 10 tests) |
| – | No auth weakening, no CORS change, no new dependency, no route contract change, no live LLM call in any probe | honoured |

---

## 1. Bind — loopback by default (C1, C2)

- **File:** `server.ts`.
- **Change:** `const HOST = (process.env.HOST ?? '').trim() || '127.0.0.1';` next to `PORT`. `app.listen(PORT, '0.0.0.0', …)` became `app.listen(PORT, HOST, …)`; the banner prints `http://${HOST}:${PORT}` and, when `isLoopbackAddress(HOST)` is false, logs

  ```
  [security] HOST=0.0.0.0 exposes /api/* to other machines; a per-IP rate limit and a loopback-only /api/llm-config are enforced.
  ```

- **Environment override:** `HOST` (documented opt-in for LAN play). No other env var changes the bind. `HOST` is already the conventional name and needs no `package.json` script change; `npm run dev` / `npm start` inherit it.
- **Why it is safe for the existing surfaces:** the E2E AppDriver allocates a free port on `127.0.0.1`, spawns `tsx server.ts` with `PORT` only, and polls `http://127.0.0.1:<port>/` (`tests/e2e/app-driver.mjs`). The new default is exactly the address it already uses; `HOST` is never set by the driver.
- **Observed:** with `PORT=3011 npm run dev`, `lsof -nP -iTCP:3011 -sTCP:LISTEN` → `TCP 127.0.0.1:3011 (LISTEN)`; banner `running on http://127.0.0.1:3011`. With `HOST=0.0.0.0 PORT=3012`, LISTEN → `TCP *:3012`, banner `http://0.0.0.0:3012` plus the `[security]` warning.

## 2. Limiter — deterministic per-IP token bucket (C3–C6, C9)

- **New file `src/game/httpRateLimit.ts`** (pure: no express import, no timers, no RNG — asserted by H9 reading the source).
- **Exports exactly as contracted:** `RateLimitConfig`, `RateLimitDecision`, `TokenBucket`, `createTokenBucket(config, now = Date.now)`, `GENERAL_LIMIT = { capacity: 60, refillPerSecond: 1 }`, `LLM_LIMIT = { capacity: 12, refillPerSecond: 0.2 }`, `RATE_LIMIT_IDLE_MS = 600_000`, `LLM_ROUTES` (18 exact paths), `isLlmRoute(path)`, `isLoopbackAddress(address)`, `clientAddress(req)`.
- **Algorithm:** one `{tokens, lastRefillMs}` per key, created full; refill `min(capacity, tokens + elapsedSeconds × refillPerSecond)`; admit when `tokens >= cost`; `remaining = floor(tokens)`; `resetSeconds = 0` while a whole token is available else `ceil((1 − tokens) / refillPerSecond)`; denial reports `max(1, ceil((cost − tokens) / refillPerSecond))` for both `resetSeconds` and `retryAfterSeconds`; a sweep (at most once per 60 s, or immediately above 512 keys) deletes keys idle longer than 10 min. The current key is always skipped by the sweep so a caller cannot be evicted by its own request.
- **Two tiers, one bucket each:** `isLlmRoute` matches the 18 paid paths (`/api/chat`, `/api/audience`, `/api/architect-propose`, `/api/swarm-deliberate`, `/api/vetting-candidates`, `/api/vetting-questions`, `/api/geopolitics-news`, `/api/geopolitics-news/auto`, `/api/expand-doctrine`, `/api/historical-search`, `/api/agent-collaborate`, `/api/explain-lore`, `/api/courtship-chat`, `/api/companion-chat`, `/api/family-chat`, `/api/companion-lore`, `/api/maps-agent`, `/api/torture-act`). `/api/llm-config` and `/api/docs` stay on the general tier — neither spends a provider call.
- **Mount in `server.ts`:** one block immediately after `const app = express()` and **before** `app.use(express.json({ limit: '1mb' }))`. The tier match uses `(req.originalUrl || req.url).split('?')[0]` because `app.use('/api', …)` strips the mount from `req.path` (`/chat`, not `/api/chat`); matching `req.path` would silently send every LLM route to the general bucket.
- **Headers:** `RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset` (decimal strings) are set before `next()`, so admitted responses, 404 API fallbacks and error responses carry them; the 429 adds `Retry-After` and the body `{"error":"Too many requests.","retryAfterSeconds":N}` with no IP, key or stack.
- **Key = peer address (C7):** `clientAddress` prefers `req.socket.remoteAddress` and only falls back to `req.ip` then `'unknown'`. `trust proxy` is never enabled and headers are never read, so a spoofed `X-Forwarded-For` cannot mint a fresh bucket; behind a reverse proxy all calls share the proxy's socket address (degraded throughput, never a bypass).
- **Observed on a real server:** 70 rapid `GET /api/llm-config` → `60×200, 10×429`; the 429 carried `RateLimit-Limit: 60`, `RateLimit-Remaining: 0`, `RateLimit-Reset: 1`, `Retry-After: 1` and the documented JSON body. `POST /api/chat` with an empty body → `12×400` (handler validation, reached only after admission) then `2×429` — proving the stricter LLM tier at exactly 12 burst. After exhausting the general bucket, the same request with `X-Forwarded-For: 10.9.9.9` and with `X-Forwarded-For: 127.0.0.1` returned `429` — the header neither bypasses nor re-keys the throttle.

## 3. Loopback-only `POST /api/llm-config` (C8)

- **File:** `server.ts` — middleware `requireLocalLlmConfig(req, res, next)` defined beside the route and attached as the second argument: `app.post('/api/llm-config', requireLocalLlmConfig, (req, res) => …)`. The handler body is unchanged.
- **Behaviour:** `LLM_CONFIG_ALLOW_REMOTE=1` → next (documented escape hatch for a trusted LAN; it does not disable the limiter). Loopback peer → next. Anything else → `403` with `{"error":"The LLM registry may only be changed from the local machine.","code":"LLM_CONFIG_LOOPBACK_ONLY"}` — no key material, no address echoed.
- **`GET /api/llm-config` untouched** and still open on every interface: provider metadata plus redacted health, never keys.
- **Ordering:** the limiter mounts before the routes, so a flooding LAN peer is answered `429` before it can reach the `403`; the 403 is the authorization answer for an admitted request, not a substitute for the throttle.
- **Observed:** `HOST=0.0.0.0 PORT=3012`; LAN `POST` from `192.168.178.40` → `403` with the exact body; loopback `POST` → `200`; LAN `GET` → `200`; LAN `POST` with `X-Forwarded-For: 127.0.0.1` → still `403`. With `LLM_CONFIG_ALLOW_REMOTE=1` on port 3013, the same LAN `POST` → `200`, proving the hatch is env-gated and off by default.

## 4. What must not break — verified

| Surface | Probe | Result |
| :--- | :--- | :--- |
| Dev server, loopback | `PORT=3011 npm run dev` + `curl /` | `200`, banner `http://127.0.0.1:3011` |
| SPA catch-all / Vite middleware | `curl /` on the dev server | `200` |
| `/api/docs` | `curl -o /dev/null -w '%{http_code}' /api/docs` | `200` |
| `GET /api/llm-config` | same | `200` + `RateLimit-*` headers |
| `/api` 404 + JSON error handler | unchanged code path; limiter only adds headers | `docs.test.ts` green |
| E2E AppDriver | `node tests/e2e/run-e2e.mjs --tier=1 --swiftshader` | see §5 |
| Keys stay server-side | no probe called a provider; every LLM-route probe was answered `400` by handler validation before the LLM call | no key in any response |

## 5. Tests and commands (executed, in order)

| # | Command | Observed |
| :-- | :--- | :--- |
| 1 | `./node_modules/.bin/tsx --test src/game/httpRateLimit.test.ts` | **10/10 pass, 0 fail** (H1–H9 + spoofed-forwarding-header test) |
| 2 | `npm run lint` | exit 0, no diagnostics |
| 3 | `npm test` | **954/954 pass, 0 fail** (944 baseline + 10 new) |
| 4 | `npm run build` | exit 0, `dist/index.html` written |
| 5 | `node tests/e2e/run-e2e.mjs --tier=1 --swiftshader` | **74/80 pass, 6 fail** — AppDriver booted the server on an ephemeral `127.0.0.1` port and ran every case; `T1-F16-05` (live `/api/llm-config` 200) and all 34 `baseline_interaction` cases pass. The 6 failures are WebGL frame-diff / CDP-timing assertions, not HTTP — see §5.1 |
| 6 | `lsof -nP -iTCP:3011 -sTCP:LISTEN` | `TCP 127.0.0.1:3011 (LISTEN)` |
| 7 | `lsof -nP -iTCP:3012 -sTCP:LISTEN` (HOST override) | `TCP *:3012 (LISTEN)` |
| 8 | 70 × `curl /api/llm-config` | `60 200` / `10 429` |
| 9 | LAN + loopback `POST /api/llm-config` | `403` (LAN) / `200` (loopback) |

**H1–H9 mapping:** H1 capacity 60→61st denied `retryAfterSeconds === 1`; H2 fake clock 999 ms denied, 1,000 ms admits exactly one; H3 one hour never exceeds capacity; H4 key isolation; H5 idle-key eviction after `RATE_LIMIT_IDLE_MS + 1`; H6 tier matching incl. query stripping and `/api/chat/extra` false; H7 accept/reject loopback spellings (`127.x`, `::1`, `::ffff:127.x`, brackets, `%zone`, `localhost`; rejects `''`, `10.x`, `192.168.x`, `::ffff:10.0.0.5`, `127.0.0.256`); H8 floor/reset/retry math; H9 source contains no `setTimeout`/`setInterval`/`Math.random`/express/http import. The extra test proves `clientAddress` ignores `X-Forwarded-For`.

### 5.1 E2E result, honestly (gate G8)

`node tests/e2e/run-e2e.mjs --tier=1 --swiftshader` → **exit 1, 74/80 passed, 6 failed (1,684 s)**. The failures:

| Test | Failure | Surface |
| :--- | :--- | :--- |
| `T1-F1-02` | `expected time-varying compositor frame diff (maxChangedPixels=0, maxDiffRatio=0.00000)` — the three captured combat-canvas frames are pixel-identical | WebGL frame capture |
| `T1-F1-04` | same frame-diff assertion for the Gladiator Games scene | WebGL frame capture |
| `T1-F3-02` | `CDP WebSocket closed while waiting for Runtime.evaluate` | headless CDP |
| `T1-F3-03` | `CDP WebSocket closed while waiting for Page.captureScreenshot` | headless CDP |
| `T1-F4-04` | `Expected enemy turn 3D animation delta` | WebGL frame capture |
| `T1-F8-03` | HUD read `Sovereign: IDLE`, regex expected `/MOVE|WALK/i` | keyboard-input timing in headless |

- None of the six touches `/api/*`; each either compares WebGL pixels or loses the CDP socket. `T1-F1-02` reproduced identically when re-run alone (`--filter=T1-F1-02`: 0/1 pass), so it is deterministic in this environment rather than a one-off flake — and it fails on canvas output, not on an API request. That test also passes its portrait-load assertion first, proving the SPA and its assets were served correctly by the hardened server.
- By track: `baseline_interaction 34/34`, `r2_citadel_anim 8/8`, `r3_integration 2/2` — every boot/navigation/API/integration case passes, including the live `/api/llm-config` case (`T1-F16-05`).
- Caveat for the verifier: `run-e2e.mjs` does not rebuild when `dist/index.html` exists, so this run exercised the `dist/` built at step 4 from a tree that also carries the concurrent UI owner's in-progress `src/App.tsx` / `src/components/PolityView.tsx` edits. The previous sprint could not run E2E at all on this machine (Chrome user-data directory block, `07-verification-report.md` §1.1), so **no numeric pre-change baseline exists** to compare these six against. They are **not attributable to the HTTP hardening**: the tests that exercise the changed surface all pass, and a server-side token bucket or bind address cannot change WebGL compositor pixels or close a CDP socket.

## 6. How to verify manually (copy-paste)

```bash
# G5 — default bind is loopback
PORT=3011 npm run dev &                 # or a background job
lsof -nP -iTCP:3011 -sTCP:LISTEN        # => TCP 127.0.0.1:3011 (LISTEN)
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:3011/api/llm-config   # 200
curl -s -D - -o /dev/null http://127.0.0.1:3011/api/llm-config | grep -i ratelimit
# RateLimit-Limit: 60 / RateLimit-Remaining: 59 / RateLimit-Reset: 0

# G6 — explicit override + loopback-only registry
HOST=0.0.0.0 PORT=3012 npm run dev &
lsof -nP -iTCP:3012 -sTCP:LISTEN        # => TCP *:3012 (LISTEN) + [security] warning in the log
LAN=$(ipconfig getifaddr en0)
curl -s -X POST -H 'content-type: application/json' -d '{}' --interface "$LAN" \
  "http://$LAN:3012/api/llm-config"     # 403 {"error":"…","code":"LLM_CONFIG_LOOPBACK_ONLY"}
curl -s -o /dev/null -w '%{http_code}\n' -X POST -H 'content-type: application/json' \
  -d '{}' http://127.0.0.1:3012/api/llm-config                                   # 200 or 503, never 403
curl -s -o /dev/null -w '%{http_code}\n' -X POST -H 'content-type: application/json' \
  -H 'X-Forwarded-For: 127.0.0.1' -d '{}' --interface "$LAN" \
  "http://$LAN:3012/api/llm-config"                                            # still 403

# G7 — 429 + headers (general tier)
for i in $(seq 1 70); do curl -s -o /dev/null -w '%{http_code}\n' \
  http://127.0.0.1:3011/api/llm-config; done | sort | uniq -c                  # 60 200 / 10 429
curl -s -D - -o /dev/null http://127.0.0.1:3011/api/llm-config \
  | grep -i 'ratelimit\|retry-after'        # Retry-After: 1 on the 429

# LLM tier is stricter (12 burst); the handler answers 400 for an empty body,
# which proves admission happened without any provider call.
for i in $(seq 1 14); do curl -s -o /dev/null -w '%{http_code}\n' -X POST \
  -H 'content-type: application/json' -d '{}' http://127.0.0.1:3011/api/chat; done \
  | sort | uniq -c                                                             # 12 400 / 2 429

# Escape hatch (trusted LAN only; still rate limited)
HOST=0.0.0.0 PORT=3013 LLM_CONFIG_ALLOW_REMOTE=1 npm run dev &
curl -s -X POST -H 'content-type: application/json' -d '{}' --interface "$LAN" \
  "http://$LAN:3013/api/llm-config"                                            # 200/503, never 403
```

Every probe above stops at loopback/`/api/llm-config` (metadata + in-process selection) or is rejected by request validation; **none called a live LLM provider.**

## 7. Scope audit

`git status --porcelain` after this task shows only `server.ts` modified by SERVER plus the two new `src/game/httpRateLimit*.ts` files and the sprint review directory (this log). `git log -1 --oneline` is still `d6a205c`. The other dirty paths belong to t3 (engine) and the UI owner and were already dirty before this task; nothing here touched them. No scratch files (`/tmp` only for probe bodies). Servers used for probes were stopped (`lsof` on 3011/3012/3013: free).

## 8. Docs hand-off (DOCS owns these files; SERVER must not edit them)

Contract §3.6, with the exact literals landed here:

- `README.md` §"Install & Launch": printed URL is now `http://127.0.0.1:3000`; add the `HOST=0.0.0.0` LAN opt-in paragraph (the `[security]` warning line, loopback-only registry, both limits).
- `docs/ai-architecture-multi-llm-and-testing.md` §I and §VI.5 wire table:
  - `POST /api/llm-config` gains `403` body `{"error":"The LLM registry may only be changed from the local machine.","code":"LLM_CONFIG_LOOPBACK_ONLY"}` and the `LLM_CONFIG_ALLOW_REMOTE=1` escape hatch.
  - Every `/api/*` route gains `429` with `Retry-After`, body `{"error":"Too many requests.","retryAfterSeconds":N}`.
  - Headers: `RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset`.
  - Limits: general `60/min` (burst 60, refill 1/s), LLM `12/min` (burst 12, refill 0.2/s = one per 5 s); 10-minute idle eviction; no `trust proxy`, so behind a proxy all clients share one bucket.
  - Default bind `127.0.0.1:3000`; override `HOST`.
- `DOCUMENTATION.md` completeness row: "loopback bind, rate limits, loopback-only LLM registry" (ledger row).

## 9. Notes and residual risk

- **Not a substitute for authentication.** The limiter bounds spend rate, not access; a remote caller admitted under `HOST=0.0.0.0` can still use the LLM routes within the quota. Contract §8 deliberately defers session-token auth, CORS, TLS and per-call spend logging.
- **Reverse proxy/tunnel:** without `trust proxy`, all proxied traffic shares one bucket. That is the documented degradation chosen to keep a spoofed header from bypassing the limit; a future deployment that terminates TLS locally must set `trust proxy` deliberately and re-derive `clientAddress`.
- **In-memory state:** buckets reset when the process restarts (single-process app, no cluster). That is acceptable for quota protection and keeps the module dependency-free.
- **Two servers during probes** surfaced a harmless Vite HMR websocket port collision (`24678`) when the second dev server started; it does not affect HTTP routing, and the probe servers were stopped afterwards. The E2E/production path does not run Vite middleware.
