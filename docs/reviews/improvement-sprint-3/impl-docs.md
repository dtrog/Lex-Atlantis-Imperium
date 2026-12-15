# impl-docs — DOCS implementation log (Iteration 3: SV-F1 + SV-F2 in the Codex)

Task: **t7 — Implementation (DOCS): Iteration 3 security + accepted finding in the Codex and parity**
Contract: `docs/reviews/improvement-sprint-3/02-iteration-contracts.md` §5 (Contract E, narrowed) and §7.2 (DOCS write scope).
Attempt: `0d0a099b-0699-4c55-9d0b-2d37d4fe9d35`.
Log timestamp: 2026-12-15T20:02–20:03Z. HEAD observed: `0f540ff`; no commit, reset, checkout or stash was made by DOCS.

## 1. Outcome

Iteration 3 is **the SV-F1 + SV-F2 HTTP admission fix (t4) plus verification**. t5 (SYSTEMS) and t6 (UI) were documented no-ops: no audit finding was accepted (RF-1 … RF-7 all DEFERRED, Contract C) and there are no UI obligations (Contract D). Nothing was added to gameplay guides or `DOCUMENTATION.md`.

Per Contract E only the two owning technical documents that already state the HTTP admission rules were edited, plus this log:

| File | Status | Change |
| :--- | :--- | :--- |
| `README.md` | modified (one paragraph, line 82) | "**Rate limits:**" bullet extended with canonical tier matching + the `512` tracked-address ceiling and eviction policy |
| `docs/ai-architecture-multi-llm-and-testing.md` | modified (line 25 only) | "Loopback Admission & Registry Lock" paragraph: stale "18 exact routes" / "forced above 512 tracked keys" facts replaced with the shipped behaviour |
| `docs/reviews/improvement-sprint-3/impl-docs.md` | new (this log) | — |

Before editing, both docs hashes matched the contract snapshot (§0.3): `README.md 42e835af…`, `docs/ai-architecture-multi-llm-and-testing.md 756f14ee…`; `git diff --stat -- README.md docs/ai-architecture-multi-llm-and-testing.md` was empty. No product code, test, parity file, `DOCUMENTATION.md`, guide, `docs/plans/living-arena/**` file or peer report was written by DOCS. No real-world harm instructions; the archive/satire voice and "limiter, not authentication" stance are preserved in the edited passages.

## 2. Values re-read from code (not copied from the log)

All claims in the two edited passages were checked against the shipped source at HEAD `0f540ff` (post-t4):

| Value / rule | Code evidence |
| :--- | :--- |
| General tier `60`/min, burst 60, refill 1/s | `src/game/httpRateLimit.ts:42` `GENERAL_LIMIT = { capacity: 60, refillPerSecond: 1 }` |
| LLM tier `12`/min, burst 12, refill 0.2/s | `src/game/httpRateLimit.ts:51` `LLM_LIMIT = { capacity: 12, refillPerSecond: 0.2 }` |
| Paid-route table is 18 exact lowercase paths | `src/game/httpRateLimit.ts:74-93` `LLM_ROUTES` (18 entries; `httpRateLimit.test.ts` H11/H15 pin the count) |
| Canonicalisation | `src/game/httpRateLimit.ts:104-114` `canonicalRoutePath`: cut at first `?` and first `#`, lowercase, collapse `//` runs to `/`, strip trailing slashes keeping `'/'`; no percent-decode, no dot-segment resolution |
| LLM tier uses canonical form | `src/game/httpRateLimit.ts:123-126` `isLlmRoute` = `LLM_ROUTES.has(canonicalRoutePath(path))`; `server.ts:763` passes `isLlmRoute(req.originalUrl || req.url || '')` before `express.json` (`server.ts:778`) |
| Other `/api/*` paths stay general | `server.ts:763` ternary: only a canonical LLM-route hit selects `llmApiBucket`; every other path gets `generalApiBucket` |
| Hard ceiling `512` tracked keys | `src/game/httpRateLimit.ts:67` `MAX_TRACKED_KEYS = 512`; `:232-239` new-key branch sweeps idle, then evicts until `size < 512`, then inserts fresh |
| Idle window ten minutes, strict `>` | `src/game/httpRateLimit.ts:54` `RATE_LIMIT_IDLE_MS = 10 * 60 * 1000`; `:196-201` `sweepIdle` deletes when `nowMs - lastRefillMs > RATE_LIMIT_IDLE_MS` |
| Housekeeping sweep at most once a minute | `src/game/httpRateLimit.ts:57` `SWEEP_INTERVAL_MS = 60 * 1000`; `:272` periodic sweep unchanged (the old forced-above-512 trigger is gone) |
| Least-recently-seen eviction, ties lexicographic | `src/game/httpRateLimit.ts:209-224` `evictLeastRecentlySeen`: minimum `lastRefillMs`, equal timestamps broken by ascending `bucketKey` (`bucketKey < victimKey`) |
| Existing key never evicted by its own take; evicted key restarts fresh | `src/game/httpRateLimit.ts:231-244`: sweep/evict only in the `!state` (new key) branch; fresh state `{ tokens: capacity, lastRefillMs: nowMs }` |

## 3. Item → guides → parity → evidence

### 3.1 SV-F1 — canonical route tiering

- **Guide:** `docs/ai-architecture-multi-llm-and-testing.md:25` — "the 18 exact routes that spend a provider call" replaced by "the 18 routes that spend a provider call" plus the canonicalisation rule: case-insensitive, optional trailing slash, query/fragment stripped (Express default-router matching), duplicate slashes collapsed and trailing slashes removed as defence in depth; every spelling Express routes to a paid handler (`/api/chat`, `/API/CHAT`, `/api/chat/`, `/API/CHAT?x=1`) is charged the LLM tier. Added: every other `/api/*` request (`/api/docs`, `/api/llm-config`, unknown paths) stays on the general tier. `README.md:82` — added the same rule in short form: case-insensitive, trailing-slash tolerant, query strings/fragments ignored, duplicate slashes collapsed as defence in depth; `/API/CHAT` and `/api/chat/` charged the same LLM tier as `/api/chat`; other `/api/*` paths stay general.
- **Parity:** no row added or edited. Existing `http-admission-limits` row (`src/game/docParityRegistry.ts:195-204`) includes `` `60` requests per minute ``, `` `12` requests per minute ``, `RateLimit-Remaining`, `LLM_CONFIG_LOOPBACK_ONLY` — all still present in the annex (verified by grep and by the parity test run below). A future row pinning the canonical-tier rule is DEFERRED (§4).
- **Boundary kept truthful:** duplicate-slash spellings are classified into the LLM tier defensively even though Express routes them to 404; percent-encoded spellings are not decoded and stay general. The docs say "duplicate slashes are collapsed as defence in depth" and do not claim they reach a handler.

### 3.2 SV-F2 — hard tracked-key ceiling

- **Guide:** `docs/ai-architecture-multi-llm-and-testing.md:25` — "the sweep runs at most once a minute and is forced above 512 tracked keys; keys idle beyond ten minutes are dropped" replaced by: housekeeping sweep at most once a minute drops keys idle beyond ten minutes; the map is hard-capped at **512** tracked addresses — a new address arriving at the cap triggers an idle sweep first, then, if still full, eviction of the least-recently-seen address (ties by lexicographic key order), so the count never exceeds `512`; the new address enters a fresh bucket afterwards and an existing address's own request never evicts it. `README.md:82` — added: at most `512` peer addresses tracked; at the cap idle entries (no traffic for ten minutes) swept first, then the least-recently-seen address (ties lexicographic) evicted, so a flood of distinct addresses cannot grow the map without bound.
- **Parity:** no row added or edited; the existing row's note ("general tier admits 60/min, the LLM tier 12/min; every /api response carries RateLimit-* headers and POST /api/llm-config is loopback-only") remains true. Pinning `MAX_TRACKED_KEYS`/eviction in parity is DEFERRED (§4).
- **Left unchanged:** `docs/ai-architecture-multi-llm-and-testing.md:196` ("The general tier admits `60` requests per minute; the 18 provider-spending routes admit `12` requests per minute.") remains true; `:258` file map unchanged; README Bind / Registry lock / "What these are not" bullets and §archive copy unchanged.

### 3.3 t5 SYSTEMS / t6 UI — documented no-ops

No accepted finding, so no gameplay guide, no save-semantics section and no `DOCUMENTATION.md` row changed. `impl-systems.md` and `impl-ui.md` are peer logs, untouched by DOCS. Their claims match the contract §3/§4 (none accepted, RF-1 … RF-7 DEFERRED).

### 3.4 `docs.test.ts` / parity test evidence

Neither `src/game/docs.test.ts` nor `src/game/docParityRegistry.test.ts` was edited. Both were **run read-only** at 20:02:49Z on HEAD `0f540ff` with the concurrent external dirt present (`M src/game/raceEngine.ts`, `M src/game/raceEngine.test.ts`, `?? src/game/cursusRedTeam.test.ts`); this is an observation at that instant, not a frozen-baseline claim:

| Command | When (UTC) | Exit | Observed |
| :--- | :--- | :---: | :--- |
| `npm run lint` | 20:02:45Z | 0 | `tsc --noEmit` clean |
| `./node_modules/.bin/tsx --test src/game/docs.test.ts src/game/docParityRegistry.test.ts` | 20:02:49Z | 0 | tests 170, pass 170, fail 0, cancelled 0, skipped 0, todo 0 (501 ms); includes `DOCUMENTATION.md directory lists every guide in docs/`, `all exposed documentation has one H1 and valid internal guide links`, `docs/ files stay in Markus Vellus voice with zero repeated disclaimers or self-links`, every `doc parity: …` row including `http-admission-limits` |
| `npm test` | 20:02:51Z | 0 | tests 1891, pass 1891, fail 0, cancelled 0, skipped 0, todo 0, duration 12 977.69 ms |

Because the worktree was moving under external streams, these totals belong to HEAD `0f540ff` + that instant's untracked/dirty files; the DOCS-relevant result is the 170/170 targeted docs+parity pass and the two edited strings' pinned includes remaining present.

## 4. Deferred hand-offs (recorded, not done this iteration)

| Deferred item | Where | Why deferred |
| :--- | :--- | :--- |
| Extend parity row `http-admission-limits` to include the canonical-tier rule (e.g. case/trailing-slash aliases, `/api/chat` vs `/API/CHAT`), the `512` ceiling and eviction policy; add engine assertions for `MAX_TRACKED_KEYS`, `RATE_LIMIT_IDLE_MS`, `canonicalRoutePath`/`isLlmRoute` aliases to `docParityRegistry.test.ts` | `src/game/docParityRegistry.ts:195-204`, `src/game/docParityRegistry.test.ts` | Concurrent streams / hot parity-pinned files; captain directive and Contract §5.3 say skip parity this iteration. Existing includes remain present and true. |
| Update `DOCUMENTATION.md` completeness/directory rows for the new detail | `DOCUMENTATION.md` | Concurrent external modifications; Contract §5.3 defers; no number in its existing "HTTP admission limits" row became false. |
| Any gameplay/arena guide edit | `docs/gameplay-complete-guide.md`, `docs/arena-breeding-gambling.md`, … | Hot / arena lane; no gameplay mechanic changed by SV-F1/SV-F2 and those guides do not state the exact-route or tracked-key detail. |
| Peer logs / `impl-security.md` §4 restatement | `docs/reviews/improvement-sprint-3/impl-*.md` | Not DOCS scope; `impl-security.md` already carries the final green-gate update from SECURITY. |

## 5. Unresolved mismatch

None found in the DOCS-owned surface: after the edit, `grep -n "exact routes\|forced above 512"` finds neither phrase in `README.md` or `docs/ai-architecture-multi-llm-and-testing.md`; all `http-admission-limits` included strings occur in the annex; the annex's general-tier/`18`-route sentence at line 196 and the README §II multi-instance bullets stay true. The only open items are the deferred parity/`DOCUMENTATION.md` hand-offs above. No product code was touched; nothing committed or reset.
