# Review round 1 (SERVER) — HTTP hardening: loopback bind, per-IP limiter, loopback-only registry

> **Task:** t9 (review round 1) · **Reviewer:** reviewer · **Reviewed task:** t4 (server-hardener)
> **Date:** 2026-12-13 · **Tree:** `git log -1` = `d6a205c`; product code read-only; this report is the only file written by this review.
> **Verdict: PASS** — the bind default, per-IP limiter, 429/Retry-After shape, X-Forwarded-For resistance and loopback-only `POST /api/llm-config` all behave as contracted, and the existing routes/SPA are intact. Two non-blocking hardening gaps are recorded in §10 (one medium: the stricter LLM tier is bypassable through Express URL aliases; one low: the 512-key ceiling is a sweep trigger, not a hard cap). The default loopback deployment is not affected; both should be closed before advertising `HOST=0.0.0.0` for untrusted networks.
> **Independence:** I did not write t4. Evidence is the contract §3, `impl-server.md`, `07-verification-report.md`, the actual `server.ts` + `httpRateLimit.ts` diff, the 10-test limiter suite, and this review's own real-server probes on ephemeral loopback ports (3021–3027, all stopped).

---

## 1. Bottom line

| Judge item | Result | Evidence |
| :--- | :---: | :--- |
| Default bind is loopback | **Pass** | `PORT=3021/3022/3025` → `lsof` `127.0.0.1:<port>`; banner `http://127.0.0.1:<port>` |
| Override is explicit and cannot be silently triggered | **Pass** | only `process.env.HOST` (`server.ts:44`); no `HOST` in `.env`, no other env read; `HOST=0.0.0.0` warns (`server.ts:2569-2575`) |
| Token bucket deterministic, per-IP, injected clock | **Pass** | `httpRateLimit.ts:143-215`; `now` injected; H1–H9 10/10 |
| Allowed / exhausted / refill / headers | **Pass** | H1–H9; live probes: general `60×200/10×429`, LLM `12×400/2×429`; exact headers + body |
| 429 with `Retry-After` | **Pass** | general 429: `RateLimit-Limit: 60`, `Reset: 1`, `Retry-After: 1`; LLM 429: `Limit: 12`, `Reset: 5`, `Retry-After: 5`; documented JSON body |
| X-Forwarded-For cannot bypass | **Pass** | no `trust proxy` (grep); XFF-sourced bucket key ignored; LAN XFF requests still 429 / 403 |
| `/api/llm-config` loopback-only | **Pass** | LAN POST 403 exact body; XFF 127.0.0.1 still 403; loopback POST 200; `LLM_CONFIG_ALLOW_REMOTE=1` → LAN 200 |
| Loopback routes / SPA catch-all unchanged | **Pass** | `/` 200 HTML; `/api/docs` 200; `/api/unknown` 404 with `RateLimit-*`; `GET /api/llm-config` 200 |
| Limiter memory bounded | **Partial** (F2) | idle eviction works; 1,000 active keys → `size()=1000`; 512 is a sweep trigger, not a cap |
| No key exposure / auth weakening | **Pass** | `GET /api/llm-config` body has no `AIza`/`sk-`/`Bearer`/`apiKey`/`secret`/`token`; 403 body has no address/key; no auth logic changed |
| No live LLM calls in t4's tests | **Pass** | `httpRateLimit.test.ts` pure; empty-body `/api/chat` is 400 before the provider; E2E `T1-F16-05` is `GET /api/llm-config`; see the disclosure in §6.4 for this review's own probe incident |

---

## 2. What was reviewed

- `00-sprint-contracts.md` §3.1–§3.6 (bind, limiter algorithm, loopback-only registry, what must not break, H1–H9, docs hand-off), §6 G5–G9, §8 non-goals.
- `impl-server.md` (item map, observed probes, E2E honesty, residual risk).
- `07-verification-report.md` §3 (G5–G7) and §10–§11 (defects/residual risks).
- The actual diff: `server.ts` (+65/−3) and the new `src/game/httpRateLimit.ts` (215 lines) + `httpRateLimit.test.ts` (204 lines), read in full.
- `README.md` / `docs/ai-architecture-multi-llm-and-testing.md` statements about the bind/limits (read-only; owned by t6) as an operator-truth cross-check.
- The existing route order, 404/error handlers and SPA catch-all (`server.ts:2528-2565`) to judge non-breakingness.

---

## 3. Bind — loopback by default, explicit override

**Code.** `server.ts:44`:

```ts
const HOST = (process.env.HOST ?? '').trim() || '127.0.0.1';
```

`app.listen(PORT, HOST, …)` (`server.ts:2569`) prints the real bind and warns when `!isLoopbackAddress(HOST)` (`:2571-2575`).

**Live evidence.**

```bash
PORT=3025 tsx server.ts
lsof -nP -iTCP:3025 -sTCP:LISTEN
# node … TCP 127.0.0.1:3025 (LISTEN)
# banner: Lex Atlantis: Imperium server running on http://127.0.0.1:3025

HOST=0.0.0.0 PORT=3026 tsx server.ts
lsof -nP -iTCP:3026 -sTCP:LISTEN
# node … TCP *:3026 (LISTEN)
# banner: running on http://0.0.0.0:3026
# [security] HOST=0.0.0.0 exposes /api/* to other machines; a per-IP rate limit and a loopback-only /api/llm-config are enforced.
```

**Silent-trigger audit.** Only `process.env.HOST` controls the bind. `.env` contains no `HOST`, `PORT`, `LLM_CONFIG_ALLOW_REMOTE` or `NODE_ENV`; `package.json` scripts contain no `HOST`; the E2E AppDriver passes `PORT` only. The override therefore requires a deliberate environment assignment, as §3.1 requires.

---

## 4. Limiter — deterministic per-IP token bucket

### 4.1 Code path

| Concern | Anchor | Observation |
| :--- | :--- | :--- |
| Bucket state | `httpRateLimit.ts:149-174` | one `{tokens, lastRefillMs}` per key, created full; refill `min(capacity, tokens + elapsed × rate)`; injected `now()` |
| Decision math | `:176-198` | allowed when `tokens >= cost`; `remaining=floor(tokens)`; `resetSeconds=0` while a whole token remains else `ceil((1-tokens)/rate)`; denied `retryAfterSeconds=max(1, ceil((cost-tokens)/rate))` |
| Capacity/rate | `:42`, `:51` | `GENERAL_LIMIT {60,1}`, `LLM_LIMIT {12,0.2}` |
| Two tiers | `:67-93`; `server.ts:706-707` | 18 exact LLM paths vs general; query stripped; `req.originalUrl` used because `app.use('/api')` strips `req.path` |
| Headers | `server.ts:709-718` | `RateLimit-Limit/-Remaining/-Reset` on every `/api` response, 429 adds `Retry-After`, body `{error, retryAfterSeconds}` |
| Key | `httpRateLimit.ts:129-137` | `req.socket.remoteAddress` first; `req.ip` only a fallback; no header read |
| Housekeeping | `:200-206` | sweep at most once per 60 s, or immediately above 512 keys; keys idle >10 min evicted; current key skipped |

### 4.2 Tests

```bash
./node_modules/.bin/tsx --test src/game/httpRateLimit.test.ts
# ✔ H1: GENERAL_LIMIT admits a full burst of 60 and denies the 61st with Retry-After 1
# ✔ H2: exactly 1,000 ms at 1/s admits exactly one more request
# ✔ H3: an hour of idleness never refills past the capacity ceiling
# ✔ H4: an exhausted key does not throttle a different key
# ✔ H5: the housekeeping sweep evicts keys idle longer than RATE_LIMIT_IDLE_MS
# ✔ H6: route tiers match exact, query-stripped paths
# ✔ H7: loopback detection accepts every loopback spelling and rejects LAN addresses
# ✔ H8: decision math floors remaining, zeroes reset when a token is available
# ✔ H9: the limiter module is timer-free, RNG-free and express-free
# ✔ the bucket key is the peer socket address and never a forwarding header
# tests 10 · pass 10 · fail 0 · duration_ms 75.11
```

The tests use a manually advanced clock (`httpRateLimit.test.ts:17-26`) and assert the exact counts, floor, reset and retry values; there is no timer race. The extra test (`:190-204`) pins the peer socket address over a spoofed forwarding header.

### 4.3 Live limiter behaviour

General tier on a fresh server (`PORT=3025`, no prior `/api` call):

```text
70 × GET /api/llm-config  →  60 200 / 10 429
71st response:
HTTP/1.1 429 Too Many Requests
RateLimit-Limit: 60
RateLimit-Remaining: 0
RateLimit-Reset: 1
Retry-After: 1
Content-Type: application/json; charset=utf-8
body={"error":"Too many requests.","retryAfterSeconds":1}
```

LLM tier (`POST /api/chat` with an empty body — handler validation returns 400 **before** any provider call, `server.ts:841-900`):

```text
14 × POST /api/chat  →  12 400 / 2 429
13th response:
HTTP/1.1 429 Too Many Requests
RateLimit-Limit: 12
RateLimit-Remaining: 0
RateLimit-Reset: 5
Retry-After: 5
body={"error":"Too many requests.","retryAfterSeconds":5}
```

Both tiers behave as specified: the stricter bucket is 12 burst / 0.2 s refill, the general bucket 60 / 1 s; the 429 body has no IP, key or stack.

---

## 5. Loopback-only `POST /api/llm-config`

### 5.1 Code

`server.ts:786-795`:

```ts
function requireLocalLlmConfig(req, res, next) {
  if (process.env.LLM_CONFIG_ALLOW_REMOTE === '1') return next();
  if (isLoopbackAddress(clientAddress(req))) return next();
  return res.status(403).json({
    error: 'The LLM registry may only be changed from the local machine.',
    code: 'LLM_CONFIG_LOOPBACK_ONLY',
  });
}
app.post('/api/llm-config', requireLocalLlmConfig, (req, res) => { /* unchanged */ });
```

### 5.2 Live evidence (`HOST=0.0.0.0 PORT=3026`, caller `192.168.178.40`)

| Probe | Result |
| :--- | :--- |
| LAN `POST /api/llm-config` `{}` | `403` + `{"error":"The LLM registry may only be changed from the local machine.","code":"LLM_CONFIG_LOOPBACK_ONLY"}` |
| LAN POST + `X-Forwarded-For: 127.0.0.1` | `403`, same body — the header neither bypasses nor re-keys |
| Loopback `POST` | `200` (provider registry selection; no provider call) |
| LAN `GET /api/llm-config` | `200` |
| `LLM_CONFIG_ALLOW_REMOTE=1` (`PORT=3027`), LAN POST | `200`; the same server still answers a 70-request LAN burst `60 200 / 10 429`, so the hatch does not disable the limiter |

`GET /api/llm-config` remains open on every interface, as contracted. Its body was inspected: providers expose `configured`, `envKeyName`, `defaultModel`, `suggestedModels`, `health`, `label`, `id`; no `AIza`, `sk-`, `Bearer`, `apiKey`, `secret` or `token` value appears. The 403 body echoes neither the address nor a key.

---

## 6. Bypass analysis

### 6.1 X-Forwarded-For

`clientAddress` prefers `req.socket.remoteAddress` (`httpRateLimit.ts:129-137`); `trust proxy` is never set (`grep` finds only comments). After exhausting the **LAN IP's** general bucket on `3026`:

```text
LAN GET + X-Forwarded-For: 127.0.0.1  → 429, RateLimit-Limit: 60, Retry-After: 1
LAN GET + X-Forwarded-For: 10.9.9.9   → 429
```

The header cannot mint a fresh bucket. A local reverse proxy is still seen as loopback (the contract's socket-address design; noted in §11.4).

### 6.2 Encoded / duplicate-slash paths

`POST /api/%63hat`, `/api/chat%2F`, `/api//chat` all return `404 {"error":"API route not found."}` (general bucket, no handler), so those spellings do not reach an LLM handler. `POST /api/chat?x=1` returns `400` with `RateLimit-Limit: 12`, proving query stripping works.

### 6.3 Express URL aliases — the one real tier bypass (F1)

Express's router is **case-insensitive** and **non-strict** by default. After the LLM bucket was exhausted (`/api/chat` 429 with `RateLimit-Limit: 12`), these requests still reached `app.post('/api/chat')` — evidenced by the handler's own `400 {"error":"Message text is required."}` — but were charged to the general bucket:

```text
POST /API/CHAT    → 400  RateLimit-Limit: 60  RateLimit-Remaining: 56
POST /api/chat/   → 400  RateLimit-Limit: 60  RateLimit-Remaining: 55
POST /api/CHAT/   → 400  RateLimit-Limit: 60  RateLimit-Remaining: 54
```

A valid body on any of these would spend provider quota under the 60/min general tier instead of the 12/min LLM tier. This is a 5× relaxation of the stricter tier, reachable only from a caller admitted to the server (i.e. after `HOST=0.0.0.0` opt-in). The general limiter still bounds the request rate; it is not an unbounded bypass. Finding F1 in §10.

### 6.4 No live LLM calls — and one review-probe disclosure

The implementation's tests and probes are clean: `httpRateLimit.test.ts` imports no network code; the full unit suite makes no HTTP call; the empty-body `/api/chat` probe returns `400` before `runTextWithAutoFailover` (`server.ts:841-900`); the E2E live case is `GET /api/llm-config` (metadata only). The impl-server log and `07-verification-report.md` record no provider call.

**Review-probe disclosure (not a t4 defect):** to prove the alias in §6.3, my first probe used three `POST /api/audience` requests (`/api/audience`, `/API/AUDIENCE`, `/api/audience/`). `.env` has configured provider keys, and the audience handler does not validate an empty body before its LLM call (`server.ts:2221`), so those three probes may have exercised the configured provider. I stopped that line immediately and used the empty-body `/api/chat` validation for every subsequent tier check. No key material was printed, and no other LLM route was called. This is disclosed so the captain can account for any spend; it does not change the t4 test verdict.

---

## 7. Non-breaking evidence

| Surface | Probe | Result |
| :--- | :--- | :--- |
| SPA `/` | `curl -o /dev/null -w '%{http_code}' /` | `200`, `Content-Type: text/html` |
| `/api/docs` | same | `200`, `application/json`, `RateLimit-Limit: 60` |
| `GET /api/llm-config` | same | `200`, no key material |
| Unknown `/api` path | `GET /api/unknown` | `404 {"error":"API route not found."}` + `RateLimit-*` headers |
| SPA catch-all | `app.get('*')` at `server.ts:2564` | unchanged; `/` served `index.html` |
| API 404/error handlers | `server.ts:2528-2551` | unchanged; limiter only adds headers before `next()` |
| Full suite | `npm test` | `tests 958 · pass 958 · fail 0` |
| Docs/server pins | `tsx --test src/game/docs.test.ts` | `tests 15 · pass 15 · fail 0` |
| Typecheck | `npm run lint` | exit 0, no diagnostics |
| Production build | `npm run build` | exit 0 (only the pre-existing >500 kB chunk advisory) |

The limiter is mounted before `express.json` (`server.ts:702-722`), so a throttled request never pays body parsing; the SPA/Vite middleware is mounted later (`:2556-2564`). The existing route contracts are untouched.

---

## 8. Contract conformance — §3 items

| # | Contract item | Result | Anchor / evidence |
| :-- | :--- | :---: | :--- |
| C1 | Default `HOST` loopback; `HOST` the only override; banner prints the real bind | **Pass** | `server.ts:44`, `:2569-2575`; lsof probes |
| C2 | `[security]` warning off-loopback | **Pass** | `HOST=0.0.0.0` log |
| C3 | Pure module, injected clock, no express/timers/RNG | **Pass** | `httpRateLimit.ts:143-215`; H9 grep; test H9 |
| C4 | Two tiers 60/1 and 12/0.2; 18 exact LLM routes | **Pass** | `httpRateLimit.ts:42/51/67-86`; H6; LLM probe |
| C5 | Mount before `express.json`; match `originalUrl` | **Pass** | `server.ts:702-722`; `:706-707` |
| C6 | Headers on every `/api` response; 429 + `Retry-After` + documented body | **Pass** | live probes; `server.ts:709-718` |
| C7 | Real peer address; no `trust proxy`; XFF cannot bypass | **Pass** | `httpRateLimit.ts:129-137`; XFF probes |
| C8 | `POST /api/llm-config` loopback-only, exact 403, hatch, GET unchanged | **Pass** | `server.ts:786-795`; LAN/XFF/hatch probes; GET body |
| C9 | Idle eviction 10 min, sweep ≤ 1/min or >512 | **Pass (with F2)** | `httpRateLimit.ts:200-206`; H5; 1,000-key probe |
| C10 | H1–H9 + spoofed-header test | **Pass** | 10/10 |
| — | No auth/CORS/TLS/spend-logging; no dep; no route contract change | **Pass** | `git diff package.json` empty; diff only server.ts + new module/test; `/` `/api/docs` unchanged |

---

## 9. Commands run

```bash
./node_modules/.bin/tsx --test src/game/httpRateLimit.test.ts   # 10/10 pass
./node_modules/.bin/tsx --test src/game/docs.test.ts             # 15/15 pass
npm run lint                                                     # exit 0
npm test                                                         # 958/958 pass
npm run build                                                    # exit 0
# live: PORT=3025 (default bind), HOST=0.0.0.0 PORT=3026, ALLOW_REMOTE=1 PORT=3027
# 70 GET → 60 200 / 10 429; 14 POST /api/chat → 12 400 / 2 429
# LAN POST → 403; XFF → 403; loopback POST → 200; LAN GET → 200
# /API/CHAT, /api/chat/ → 400 with RateLimit-Limit: 60 (F1)
```

Probe servers were stopped; `lsof` on 3021/3022/3025/3026/3027 is free. No product file was modified by this review.

---

## 10. Findings (non-blocking for the loopback default)

| ID | Severity | File:line | Problem | Required fix |
| :-- | :---: | :--- | :--- | :--- |
| **F1** | **medium** | `server.ts:706-707` + `src/game/httpRateLimit.ts:89-93` | The tier is chosen by the raw `req.originalUrl` through an **exact** `LLM_ROUTES` match. Express is case-insensitive and non-strict by default, so `POST /API/CHAT`, `/api/chat/`, `/api/CHAT/` reach the `/api/chat` handler but are charged to the general 60/min bucket instead of the LLM 12/min bucket (observed after the LLM bucket was exhausted: handler `400` with `RateLimit-Limit: 60`). A valid body would spend provider quota at 5× the intended LLM tier. The implementation is faithful to the contract's exact-match clause; the gap is in that clause. | Normalize before classification — e.g. `const pathOnly = (req.originalUrl || req.url || '').split('?')[0].toLowerCase().replace(/\/+$/, '') || '/';` — or set `case sensitive routing`/`strict routing` on the app; add H10: `isLlmRoute('/API/CHAT')`/`isLlmRoute('/api/chat/')` true (or a server-level test that the alias returns `RateLimit-Limit: 12`). **Not blocking the loopback default; fix before advertising `HOST=0.0.0.0` for LAN play.** |
| **F2** | **low** | `src/game/httpRateLimit.ts:57-60`, `:200-206` | `MAX_TRACKED_KEYS = 512` is only a **sweep trigger**, not a cap. The sweep evicts keys idle >10 min; 1,000 distinct active keys at one timestamp leave `size() = 1000` (probe), and every subsequent request above 512 runs an O(n) sweep. The contract's §3.2 claim "an unauthenticated flood cannot grow the map without bound" is therefore overbroad: an active flood of distinct source addresses grows the map within the 10-minute window. The default loopback bind has one or two keys; a LAN has a finite subnet; internet exposure under `HOST=0.0.0.0` is not hard-capped. | After the sweep, enforce a hard cap (e.g. evict least-recently-used keys or deny new keys with 429) or rate-limit the forced sweep; correct the "hard ceiling"/"bounded by the sweep" wording. **Not blocking the loopback default; pair with the `HOST=0.0.0.0` docs.** |

No high or blocker findings. Both findings are contract-level gaps in the sense that the implementation follows §3.2 literally; they are nonetheless real hardening weaknesses for the opt-in LAN mode.

---

## 11. Residual risks and notes (not findings)

1. **General tier still bounds the F1 bypass.** A case/trailing-slash alias gets 60/min, not unlimited; the paid routes are still per-IP limited. The stricter 12/min tier is the tuning that is bypassed.
2. **The limiter is not authentication.** `HOST=0.0.0.0` still admits a remote caller within quota; the registry is loopback-only and keys are server-side. Auth/CORS/TLS/spend logging are deferred by contract §8. The README/annex say so.
3. **In-process buckets reset on restart**, and a reverse proxy shares one bucket (degraded, not bypassed). Documented in the README/annex.
4. **A reverse proxy on the same host is seen as loopback** by `clientAddress`, so it would also pass the `POST /api/llm-config` guard. The contract deliberately avoids `trust proxy`; operators should not proxy the registry from an untrusted network. The annex note covers the shared bucket but not this specific registry consequence — a docs line would help in a later pass.
5. **HTTP header/429/403 mapping is proved by manual curl gates G5–G7**, not by a unit test; the module's H1–H9 prove the decision fields. A future E2E case could pin the mapping, but `tests/e2e/**` is out of this sprint's scope.
6. **`HOST=::` banner cosmetics.** The banner would print `http://:::PORT` for an IPv6-any bind; the warning is printed (non-loopback), and this is an explicit operator override. Not a security issue.
7. **Review-probe incident (disclosed in §6.4).** Three `/api/audience` requests used to demonstrate the alias may have exercised the configured provider; all subsequent probes used empty-body `/api/chat` (400 before the provider) or metadata GETs. No key material was printed.

---

## 12. Verdict

**PASS — no blocking findings for the contracted loopback-default deployment.**

The hardening is implemented and independently verified: loopback bind by default with an explicit, warned `HOST` override; a pure, deterministic per-IP token bucket with the contracted capacities, exact 429 body and `Retry-After`/`RateLimit-*` headers; real peer-address keying with no `trust proxy` and no X-Forwarded-For bypass; loopback-only `POST /api/llm-config` with the exact 403 body and the env escape hatch; and the existing routes, API 404/error handlers and SPA catch-all unchanged. `npm run lint` is clean, the limiter suite is 10/10, the full suite is 958/958 and the build is green.

Two non-blocking gaps remain for the opt-in LAN mode: **F1** (Express URL aliases route an LLM handler to the general 60/min bucket instead of the 12/min tier) and **F2** (the 512-key ceiling is a sweep trigger, not a hard cap). Both are contract-clause gaps the implementation follows literally; both are cheap to close with a path normalization/H10 and a hard cap. Integration may proceed for the sprint; a small follow-up is recommended before `HOST=0.0.0.0` is presented as safe for untrusted networks.
