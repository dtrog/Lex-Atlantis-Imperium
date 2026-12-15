# Review — DOCS round 1 (t12): Iteration 3 truth, parity and voice

> **Task:** t12 (review, round 1) · **Reviewer:** reviewer · **Attempt:** fa3dd075-aca8-46e4-a2f3-1660a995c80e · **Date:** 2026-12-15 evening CET
> **Reviewed task:** t7 (Implementation DOCS: Iteration 3 security + accepted finding in the Codex and parity).
> **Inputs read:** `02-iteration-contracts.md` §5 (Contract E) and §7, `impl-docs.md`, `impl-security.md`, `impl-systems.md`, `impl-ui.md`, `07-verification-report.md`, the `git diff` of `README.md` and `docs/ai-architecture-multi-llm-and-testing.md`, `src/game/httpRateLimit.ts`, `server.ts`, `src/game/docParityRegistry.ts`, `DOCUMENTATION.md`, `src/game/docs.test.ts`.
> **Tree state during review:** HEAD `3717e92`; the t7 edits are uncommitted in the worktree (`README.md`, `docs/ai-architecture-multi-llm-and-testing.md`, new `impl-docs.md`). While this review ran, the security repair for review-security-r1 F-1 was in flight in the worktree (`src/game/httpRateLimit.ts` + its two test files modified, uncommitted, adding the absolute-form prefix strip at `httpRateLimit.ts:111-121`); that repair is **not** t7's work and is judged separately (t15). I changed no product code; the only file written is this report.
> **Verdict: PASS** — the narrowed Contract E obligations are genuinely met. The two edited passages state the shipped SV-F1/SV-F2 behaviour truthfully and only once, every numeric/behavioural claim re-derived from code matches, parity and docs tests are green with the existing row intact, the deferred parity/`DOCUMENTATION.md`/guide hand-offs are recorded with their reason, the archive voice and satire stance are preserved, and the scope is clean. No blocking finding. Two non-blocking observations (D-1, D-2) are recorded in §5.

---

## 1. What t7 changed (scope)

`git diff --numstat -- README.md docs/ai-architecture-multi-llm-and-testing.md` → `1 1 README.md`, `1 1 docs/ai-architecture-multi-llm-and-testing.md`: one line replaced in each, exactly the contracted passages.

- `README.md:82` — the "**Rate limits:**" bullet only; the existing text (`60`/`12`, headers, `429` + `Retry-After` + JSON body, "Forwarding headers are not trusted…", reverse-proxy sentence) is kept intact, and the two required additions follow: canonical tier matching (case-insensitive, trailing-slash tolerant, query/fragment ignored, duplicate slashes collapsed as defence in depth; `/API/CHAT` and `/api/chat/` charged the LLM tier; other `/api/*` paths — `/api/docs`, `/api/llm-config` — general) and the `512` tracked-address ceiling with sweep-first + least-recently-seen eviction and lexicographic tie-break.
- `docs/ai-architecture-multi-llm-and-testing.md:25` — the "Loopback Admission & Registry Lock" bullet only. The stale "18 exact routes" and "forced above 512 tracked keys" claims are gone (grep for `exact routes|forced above 512|18 exact` across `README.md`, `DOCUMENTATION.md`, `docs/` (non-reviews) and `src/` → none). In their place: the 18-route canonical-tier rule with the `/api/chat`, `/API/CHAT`, `/api/chat/`, `/API/CHAT?x=1` examples; every other `/api/*` request general; the once-a-minute housekeeping sweep and ten-minute idle drop; the **512** hard cap with idle-sweep-first, least-recently-seen eviction (lexicographic tie-break), fresh bucket for the new address and existing-address non-eviction. All loopback/`HOST`/`LLM_CONFIG_ALLOW_REMOTE`/`trust proxy`/"limiter, not authentication" content and the `http-admission-limits` pinned strings are intact.
- `docs/reviews/improvement-sprint-3/impl-docs.md` — new log (only other file attributed to t7).

**Not touched by t7:** `src/game/docParityRegistry.ts` / `.test.ts` (mtime 20:55Z, before t7's 20:02–20:03Z log window; `git status` clean), `src/game/docs.test.ts` (mtime Dec 12), `DOCUMENTATION.md` (mtime 21:05 local = 20:05Z, after t7 finished; unchanged vs HEAD in `git status`), no `docs/*.md` guide, no `docs/plans/living-arena/**` edit (`41-arena-refresh.md`, `42-wave39-…`, `43-candidate-…`, `44-…` are untracked files from other streams, mtimes 20:25–21:07 local, not t7), no `src/components/**`/`src/App.tsx`/`server.ts` edit by t7. The only non-review docs changed vs HEAD are the two contracted files (plus t7's own log). No commit/reset by t7 (HEAD at its log time `0f540ff`; the uncommitted state persists).

---

## 2. Claims checked against the code (16, ≥ 4 required)

All values re-read in the current worktree (`httpRateLimit.ts` with the in-flight t14 prefix-strip included; the strip does not change any number or any claim below). Independent probe `/tmp/rv-probe/docsclaims.mts` (exit 0) and the limiter suites were run at review time.

| # | Claim in the edited docs | Where | Code / probe evidence | Result |
| :-: | :--- | :--- | :--- | :---: |
| 1 | General tier `60` requests per minute, burst 60, refill 1/s | README:82; annex:25 | `httpRateLimit.ts:42` `GENERAL_LIMIT = { capacity: 60, refillPerSecond: 1 }`; probe: general burst allowed **60 of 61** at a frozen clock | ✅ |
| 2 | LLM tier `12` requests per minute, burst 12, refill 0.2/s = one per five seconds | README:82; annex:25 | `httpRateLimit.ts:51` `LLM_LIMIT = { capacity: 12, refillPerSecond: 0.2 }`; 1 ÷ 0.2 = 5 s; probe: LLM burst allowed **12 of 13** | ✅ |
| 3 | "the **18 routes** that spend a provider call" (was "18 exact routes") | annex:25; annex:196 unchanged ("18 provider-spending routes") | `LLM_ROUTES` `httpRateLimit.ts:74-93`, **18 entries** (probe `LLM_ROUTES.size 18`); H15 source pin: 19 `app.post('/api/…')` = 18 + `/api/llm-config`; H11 passes | ✅ |
| 4 | Tier matching canonicalises the path: case-insensitive, optional trailing slash, query/fragment stripped, duplicate slashes collapsed, trailing slashes removed as defence in depth; no percent-decode | README:82; annex:25 | `httpRateLimit.ts:111-121` `canonicalRoutePath`; probe: `/API/CHAT` → `/api/chat`, `/api/chat/` → `/api/chat`, `/API/CHAT?x=1` → `/api/chat`, `/api/chat#frag` → `/api/chat`, `/api//chat` → `/api/chat`; H10/H11 green | ✅ |
| 5 | "every spelling Express routes to a paid handler (`/api/chat`, `/API/CHAT`, `/api/chat/`, `/API/CHAT?x=1`) is charged the LLM tier, never the general one" | annex:25 | Probe `isLlmRoute` true for all four (and `/api/chat#frag`, `http://host/API/CHAT/?x=1` → `/api/chat` after the in-flight t14 strip); H12 real-server: `POST /API/CHAT`, `/api/chat/` → 400 handler with `RateLimit-Limit: 12`. **Conditional on the t14 repair — see D-1** | ✅ (with D-1) |
| 6 | README: `/API/CHAT` and `/api/chat/` charged the same LLM tier as `/api/chat`; every other `/api/*` path (incl. `/api/docs`, `/api/llm-config`) stays general | README:82; annex:25 | Probe `isLlmRoute`: `/api/docs` false, `/API/DOCS` false, `/api/llm-config` false, `/api/chat/extra` false, `http://host/api/docs` false; `/api/chat` family true. H12: `/api/docs`, `/API/DOCS`, `/api/llm-config`, `/API/LLM-CONFIG/` → `RateLimit-Limit: 60`. Nuance D-2 below | ✅ |
| 7 | The map is hard-capped at **512** tracked addresses; the tracked count never exceeds `512` | README:82; annex:25 | `httpRateLimit.ts:67` `MAX_TRACKED_KEYS = 512`; `:239-246` sweep/evict before insert; probe 600 distinct keys at a frozen clock → **peak 512, final 512**; H13 asserts `size() <= 512` after every take | ✅ |
| 8 | Idle window ten minutes, strict "no traffic for ten minutes" drop; "beyond ten minutes" | README:82; annex:25 | `httpRateLimit.ts:54` `RATE_LIMIT_IDLE_MS = 10 * 60 * 1000`; `:203-208` deletes when `nowMs - lastRefillMs > RATE_LIMIT_IDLE_MS` (strict `>`); H14(b) advances `RATE_LIMIT_IDLE_MS + 1` and sweeps all 512 | ✅ |
| 9 | At the cap, idle entries are swept first, then the least-recently-seen address (ties by lexicographic key order) is evicted; existing address's own request never evicts it; new address enters a fresh bucket afterwards | README:82; annex:25 | `:203-208` `sweepIdle` called first at `:239-240`; `:216-231` `evictLeastRecentlySeen` min `lastRefillMs`, tie `bucketKey < victimKey`; `:238-247` eviction only in the `!state` branch and fresh `{ tokens: capacity, lastRefillMs: nowMs }`; H14(a) LRU-not-oldest, H14(b) sweep-first, H13 evicted key restarts fresh; t9 independent probe confirmed | ✅ |
| 10 | Housekeeping sweep runs at most once a minute | annex:25 | `:57` `SWEEP_INTERVAL_MS = 60 * 1000`; `:279` `if (nowMs - lastSweepMs >= SWEEP_INTERVAL_MS) sweepIdle(nowMs)`; forced-above-512 trigger removed; H5 green | ✅ |
| 11 | Headers `RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset` on admitted responses; refusal `429` with `Retry-After` and `{"error":"Too many requests.","retryAfterSeconds":N}` | README:82; annex:25 | `server.ts:765-773` sets the three headers, `Retry-After`, returns `429` JSON with that exact body shape | ✅ |
| 12 | Every `/api/*` request is metered per peer address **before** the body is parsed | README:82; annex:25 | single `app.use('/api', …)` limiter at `server.ts:755`; `app.use(express.json({ limit: '1mb' }))` at `:778` after it; `clientAddress(req)` at `:756` | ✅ |
| 13 | `trust proxy` is never enabled; a spoofed `X-Forwarded-For` cannot mint a fresh bucket; behind a reverse proxy every client shares one bucket | README:82; annex:25 | `trust proxy` appears only in the comment `server.ts:750`; no `app.set(` in `server.ts`; `clientAddress` (`httpRateLimit.ts:169-177`) prefers `socket.remoteAddress` and never reads forwarding headers; the `clientAddress` test passes | ✅ |
| 14 | `POST /api/llm-config` is loopback-only → `403 {"error":"The LLM registry may only be changed from the local machine.","code":"LLM_CONFIG_LOOPBACK_ONLY"}`; `LLM_CONFIG_ALLOW_REMOTE=1` escape hatch; `GET /api/llm-config` open | annex:25 | `server.ts:842-851` `requireLocalLlmConfig` + route; `:847` `code: 'LLM_CONFIG_LOOPBACK_ONLY'`; `:846` allow-remote bypass; GET route at `:781` has no guard | ✅ |
| 15 | "The limiter bounds spend rate; it is not authentication" / no auth claim added | annex:25; README "What these are not" | sentence preserved verbatim in annex:25; README bullet unchanged in that respect; `requireLocalLlmConfig` and bind defaults untouched | ✅ |
| 16 | `docs/ai-architecture-multi-llm-and-testing.md:196` unchanged sentence "The general tier admits `60`… the 18 provider-spending routes admit `12`…" | annex:196 | still present and true against `:42`, `:51`, `:74-93`; diff touches line 25 only | ✅ |

**Pinned parity strings** (`src/game/docParityRegistry.ts:195-204`, row `http-admission-limits`, unchanged): `` `60` requests per minute `` (2 occurrences in the annex), `` `12` requests per minute `` (2), `RateLimit-Remaining` (2), `LLM_CONFIG_LOOPBACK_ONLY` (2) — all present; row note "general tier 60/min, LLM tier 12/min; every /api response carries RateLimit-* headers and POST /api/llm-config is loopback-only" remains true.

**Independent commands at review time (read-only):**
- `./node_modules/.bin/tsx --test src/game/docs.test.ts src/game/docParityRegistry.test.ts` → **tests 170, pass 170, fail 0, cancelled 0, skipped 0, todo 0, duration_ms 1200.8**, exit 0. Includes `DOCUMENTATION.md directory lists every guide in docs/`, `all exposed documentation has one H1 and valid internal guide links`, `docs/ files stay in Markus Vellus voice with zero repeated disclaimers or self-links`, and every `doc parity: …` row including `http-admission-limits`.
- `node --import tsx /tmp/rv-probe/docsclaims.mts` → numbers and classification rows in §2 (exit 0).
- `./node_modules/.bin/tsx --test src/game/httpRateLimit.test.ts src/game/httpRateLimit.server.test.ts` → 17/17 pass (t14's extra test included; H12 real server green).
- `git diff --numstat -- README.md docs/ai-architecture-multi-llm-and-testing.md` → `1 1` / `1 1`; `git diff` read in full.

---

## 3. Parity, DOCUMENTATION and docs tests

- **Parity row real, not stale:** the only row covering these limits is `http-admission-limits` (`docParityRegistry.ts:195-204`); its `doc` is the annex, its four `includes` are all in the edited annex (§2), and the parity test passes. No parity row was added/edited — as contracted. The extension that would pin the canonical-tier rule and the 512 cap/eviction is recorded as **DEFERRED** in `impl-docs.md:70-77` with the reason "Concurrent streams / hot parity-pinned files; captain directive and Contract §5.3". Per the review contract, a missing parity row recorded as deferred is **not** a finding.
- **`DOCUMENTATION.md`:** only reference to these limits is the parity sentence at `DOCUMENTATION.md:143` ("…the HTTP admission limits…"); no number in it became false. The deferred `DOCUMENTATION.md` completeness update is recorded in `impl-docs.md:75` with reason ("Concurrent external modifications; Contract §5.3 defers"). Not edited by t7 (clean vs HEAD; mtime after t7's window).
- **Guides:** no gameplay/arena guide is edited and `impl-docs.md:76` records the deferral with reason; grep shows no stale "exact routes"/"forced above 512"/"18 exact" claim in any non-review doc or source file. The narrow facts live once, in the two owning technical documents (README + annex), which is where they already lived before; no duplication into guides was introduced.
- **Docs tests:** `src/game/docs.test.ts` and `src/game/docParityRegistry.test.ts` are unedited and 170/170 pass (§2).

---

## 4. Truthfulness, once-only and voice

- **Follow-up documented truthfully:** Iteration 3 is SV-F1 + SV-F2 only; the docs say so by describing tier matching and the tracked-key ceiling, and `impl-docs.md:10-11,54-56` correctly records t5/t6 as documented no-ops (no audit finding accepted, RF-1…RF-7 deferred), so no gameplay guide or `DOCUMENTATION.md` mechanic entry is expected. No accepted finding is claimed in the docs.
- **"Once":** the only non-review statements of the rules are `README.md:82` and `docs/ai-architecture-multi-llm-and-testing.md:25` (and the already-existing summary sentence at `:196`, unchanged and true). The stale wording is gone from all non-review docs; no paragraph was duplicated into a guide or `DOCUMENTATION.md`.
- **Voice and satire stance:** the README diff is confined to one technical bullet in "Network Exposure & Admission"; the satire framing at `README.md:15`, the archive/development-history sections and all fiction copy are untouched. The annex diff is one technical bullet in the server-security list; no fiction was rewritten. No real-world harm instructions were added. The `docs/` voice test (`docs.test.ts:112`: single upfront satire/human-AI premise in `DOCUMENTATION.md`, zero repeated disclaimers, zero self-links) passes; the "limiter, not authentication" stance is preserved verbatim (claim 15).

---

## 5. Observations (non-blocking, no revision required)

- **D-1 (informational; dependency on the security repair).** The universal annex sentence "every spelling Express routes to a paid handler … is charged the LLM tier, never the general one" (`docs/ai-architecture-multi-llm-and-testing.md:25`) was **not** true of the code committed at HEAD `3717e92`: an absolute-form request target (`POST http://host/api/chat`) reached the real handler with `RateLimit-Limit: 60` (review-security-r1 F-1). The t14 repair in the worktree adds the RFC 9112 absolute-form prefix strip to `canonicalRoutePath` (`httpRateLimit.ts:111-121`), after which the sentence is true (probe: `http://host/api/chat` → `/api/chat`, `isLlmRoute` true; `http://host/api/docs` → `/api/docs`, general). The docs need **no edit** for this; integration must simply include t14 before these docs ship (t15 will judge the repair). No docs finding.
- **D-2 (low, wording precision; same as verification V-1).** README:82 / annex:25 say "every other `/api/*` path … stays on the general tier", while duplicate-slash spellings of a paid route (`/api//chat`) are classified **LLM** defensively (404, never routed) by design (`httpRateLimit.ts:111-121,130-133`). The same sentences already say duplicate slashes are collapsed "as defence in depth" and the annex names the example spellings, so the behaviour is derivable and the misclassification direction is stricter (no handler reached, no cheaper tier). Optional wording refinement only ("every other routed `/api/*` path"); not a truth failure of consequence and not required this iteration.
- **D-3 (nit).** README "idle entries (no traffic for ten minutes)" / annex "beyond ten minutes" are informal for the strict `>` at the boundary (`nowMs - lastRefillMs > RATE_LIMIT_IDLE_MS`, i.e. more than ten minutes with no take). The annex's "beyond ten minutes" is accurate; the README parenthetical is a fair paraphrase. No change needed.
- **Deferred hand-offs:** the parity-row extension, `DOCUMENTATION.md` completeness row, and guide edits are all correctly left undone and recorded with their reason in `impl-docs.md:70-77` (concurrent hot files / captain directive / Contract §5.3). Not findings per the review contract.

---

## 6. Acceptance criteria

| Criterion | Result | Evidence |
| :--- | :---: | :--- |
| Verdict recorded for DOCS t7; pass only if narrowed criteria genuinely met | **PASS** | §1–§4; no blocking finding. |
| ≥ 4 numeric/behavioural claims in README + annex checked against code: canonical route tiering (case/trailing slash, general limit still applies) and hard tracked-key cap + eviction policy | **PASS** | 16 claims in §2 (general 60 / LLM 12 / 18 routes / canonicalisation / alias examples / general routes / 512 cap / 10-min idle / sweep-first LRU + lexicographic tie / once-a-minute sweep / headers + 429 / before body parse / trust proxy / loopback registry lock / not-auth / annex:196); independent probe + H10–H15. |
| No guide, `DOCUMENTATION.md`, parity-registry or `docs.test.ts` edits expected; DEFERRED hand-offs recorded in `impl-docs.md` with reason | **PASS** | §1, §3; `impl-docs.md:70-77` records parity extension, `DOCUMENTATION.md` and guide deferrals with reasons. |
| Archive voice and satire stance hold; no claim contradicts the code; scope clean (only README, annex, impl log; no `docs/plans/living-arena`, no product code) | **PASS** | §1, §4; single-line diffs; voice test passes; D-1 resolved by t14 in worktree, D-2/D-3 informational. |
| Verdict pass only if criteria genuinely met; findings with id/severity/problem/file:line/requiredFix required only for needs_revision | **PASS** | No findings; observations D-1/D-2/D-3 non-blocking. |

---

## 7. Disposition

- **DOCS (t7): pass.** The edits in `README.md:82` and `docs/ai-architecture-multi-llm-and-testing.md:25` are accurate, minimal, voice-preserving, and consistent with the contract and the shipped (post-t14) behaviour; the parity row and docs tests are intact; deferrals are recorded with reasons.
- **Integration note:** keep t14's absolute-form repair with these docs (D-1). If t14 is ever reverted, annex:25's universal sentence must be softened or docs re-reviewed. No DOCS repair task is needed.
