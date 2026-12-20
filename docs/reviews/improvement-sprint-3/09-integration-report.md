# 09 — Integration & Sign-off: Iteration 3 (SV-F1 canonical route tiering, SV-F2 hard key ceiling)

> **Task:** t13 (integration) · **Author:** architect · **Attempt:** `89c752cb-5971-4783-ace0-2a3a4a0cac48` · **Date:** 2026-12-15 evening CET
> **Contracts:** `02-iteration-contracts.md` §1–§9 (+ §1.3 amendment t16). **Inputs read:** `00-rebaseline.md`, `01-red-team-audit.md`, `02-iteration-contracts.md`, `impl-security.md`, `impl-systems.md`, `impl-ui.md`, `impl-docs.md`, `07-verification-report.md`, `review-security-r1.md`, `review-security-r2.md`, `review-systems-r1.md`, `review-ui-r1.md`, `review-docs-r1.md`, and the combined diff itself.
> **Tree judged:** `HEAD = 3717e928c7a7d0da2d77abfa70edb79081edd2f1` **plus the uncommitted working-tree edits listed in §1.2**. The verified, shippable bytes are the **worktree**, not `HEAD` alone (see §1.2 and §10.1).
> **Scope:** this report only; no product code, test, guide, parity or config was edited by t13. No commit/stash/reset was made.
> **Independence:** I wrote the re-baseline (t1) and contracts (t3/t16), and the §1.3 amendment (t16). I wrote no product code and none of the non-doc implementation. The reviews were done by other members.

---

## 0. Sign-off at a glance

| Item | What ships | Review | Final |
| :--- | :--- | :--- | :--- |
| **A — SV-F1** canonical route tiering | `canonicalRoutePath` + `isLlmRoute` in `src/game/httpRateLimit.ts`; `server.ts:763` passes the raw `req.originalUrl \|\| req.url`; H10/H11/H12/H15 + the absolute-form repair (t14) and H16 | t9 r1 **NEEDS REVISION** (F-1 high: absolute-form target on the general bucket) → t14 repair → t15 r2 **PASS** (F-1 closed, no findings) | **SHIP** (with t14 uncommitted — §1.2) |
| **B — SV-F2** hard key ceiling | `MAX_TRACKED_KEYS = 512` exported; new key at cap: idle sweep first → least-recently-seen eviction (ties ascending key) → insert; `size()` never exceeds 512; H13/H14 | t9 r1 verified sound; t15 r2 re-verified unchanged; t8 independent probe 5,000 keys max 512 | **SHIP** |
| **C — Audit findings** | **None accepted.** RF-1…RF-7 deferred (hot files at contract time / racing lane / effort > S); SYSTEMS documented no-op, only `impl-systems.md` | t10 **PASS** (contract-sanctioned no-op; no hidden partial fix) | **SHIP as no-op** |
| **D — UI** | No UI change; `t6` documented no-op, only `impl-ui.md` | t11 **PASS** (no UI required; no UI written) | **SHIP as no-op** |
| **E — Docs (narrowed)** | `README.md:82` + `docs/ai-architecture-multi-llm-and-testing.md:25` describe the shipped canonical matching and 512 cap; parity row untouched (deferred hand-off recorded) | t12 **PASS**, no blocking finding; D-1 resolved by including t14 in the same tree | **SHIP** |
| **F — Verification / integration** | `07-verification-report.md` (t8 PASS), this report; final gates green at HEAD `3717e92` + worktree: lint 0, **1892/1892 pass**, build 0 | E2E attempt environment-blocked (CDP), reported honestly | **PASS for what was verified; E2E unobserved** |

**Verdict: PASS — Iteration 3 is integrated and shippable on the contracted scope.** The two HTTP residuals are closed and independently reproduced; no audit finding was accepted and the no-ops are documented and verified; the docs state the shipped behaviour; the working tree is non-destructive to pre-existing/external work; all gates are green on the combined tree. **E2E is environment-blocked, not a pass** (§5). **The final edits must be committed together as-is** — `HEAD 3717e92` alone contains t4's original code but neither the t14 absolute-form repair nor the t7 docs edits (§1.2, §10.1).

---

## 1. Method, snapshot and combined diff

### 1.1 What was read and checked

- Read every Iteration 3 report/log named above, then the combined diff `git diff 668326c -- server.ts src/game/httpRateLimit.ts src/game/httpRateLimit.test.ts src/game/httpRateLimit.server.test.ts README.md docs/ai-architecture-multi-llm-and-testing.md` and the working-tree diff against `HEAD`, plus the commit history `668326c..HEAD`.
- Re-ran the three gates on the final tree (§4), checked file hashes before/after (unchanged), attempted the E2E tier (§5), and ran the tree audit (§7).

### 1.2 The baseline chain is NOT simply "668326c → our uncommitted edits"

While Iteration 3 was running, external streams (the living-arena / Cursus / governance work, committed under author `Damien`) moved `HEAD` eight times and **swept some of our work into their commits**:

```
668326c  test: add wave 39 QA source sha256 checksums            ← baseline used by t1–t3 (1794/1794)
041a2d2  feat(arena): Wave 39 — Clean Sand H1/H2 and Ludus Roll-Call
8d54eff  feat: add Cursus championship mechanics, corridor ledger, race art
dc026f3  chore: land concurrent work — … rate limits …          ← EXTERNAL SWEEP: contains t4's code + tests + sprint 00–02/impl-security
b6e6991  feat: implement Cursus championship, corridor ledger, race art/ceremony
17ba2f7  fix(governance): close review findings on constitutional core and corridor ledger
9468dfb  test(parity): add the arena-cursus-championship row for Wave 40
0f540ff  feat: implement Wave 40 Cursus Championship and living arena enhancements
3717e92  docs(cursus): integrate Wave 40 docs and red-team regressions  ← HEAD at integration (20:18–20:21Z)
```

- **At `HEAD 3717e92` (committed):** `server.ts`, `src/game/httpRateLimit.ts` (t4 version, hash `a936c644…`), `httpRateLimit.test.ts` (`39eb5040…`), `httpRateLimit.server.test.ts` (`fdec5bab…`) — all landed by external `dc026f3`; sprint `00-rebaseline.md`, `01-red-team-audit.md`, the original `02-iteration-contracts.md`, and the original `impl-security.md`. **Not** in HEAD: t7's `README.md`/annex edits, the t14 absolute-form repair, the t16 contract amendment, the review/verification/impl logs, this report.
- **In the working tree on top of HEAD (the final Iteration 3 state):**

  | Path | vs HEAD | Owner | sha256 (final) |
  | :--- | :--- | :--- | :--- |
  | `src/game/httpRateLimit.ts` | `+8/−1` — absolute-form prefix strip (`:113`), comments | t14 (SECURITY) | `ffcf31fa40a0e2a78f65aae88686c5deb327c8529b45f9a6c7e307e09dcfa72f` |
  | `src/game/httpRateLimit.test.ts` | `+19` — H10/H11 absolute-form cases | t14 | `b975cfaff1fcb5af2ebf128d7a9db89275fe82960496cccf104248dcdac20612` |
  | `src/game/httpRateLimit.server.test.ts` | `+89` — H16 raw-socket absolute-form test | t14 | `b73c0d2971bf8f54f238adf47123652773e199921148c23f96954ecc3fb15e4b` |
  | `README.md` | `+1/−1` line 82 | t7 (DOCS) | `9e3043c347529d6e55dd5bdf32c040ece118a505e97a902054169885efbd51ad` |
  | `docs/ai-architecture-multi-llm-and-testing.md` | `+1/−1` line 25 | t7 | `e35f964598cd6907c9767d76120f18c0154a58a79692d9cb6e4e1e83a843aa8b` |
  | `docs/reviews/improvement-sprint-3/02-iteration-contracts.md` | `+14/−6` (t16 §1.3 amendment) | t16 (architect) | `b54660723608ccd826b445f94431fa3568eadf6c1a3853995515dba7ca401304` |
  | `docs/reviews/improvement-sprint-3/impl-security.md` | `+56/−6` (§7 t14 repair appended) | t14 | `fa963b3af678f737c60aa28aafeb61ebb26e1894204ef8a75ad7a39c9de40c21` |
  | `docs/reviews/improvement-sprint-3/07-verification-report.md` | new | t8 | `de15a3e2517d853e7d7000c86f6f42da1d912bdcbd962c131b71ca9d00c6df02` |
  | `docs/reviews/improvement-sprint-3/impl-systems.md` / `impl-ui.md` / `impl-docs.md` | new | t5 / t6 / t7 | `4c5bce93…` / `525f720d…` / `e829b4b4…` |
  | `docs/reviews/improvement-sprint-3/review-security-r1.md` / `-r2.md` | new | t9 / t15 | `76bbf187…` / `973041dc…` |
  | `docs/reviews/improvement-sprint-3/review-systems-r1.md` / `review-ui-r1.md` / `review-docs-r1.md` | new | t10 / t11 / t12 | `cb01b926…` / `15adcb4f…` / `f3212f46…` |
  | `docs/reviews/improvement-sprint-3/09-integration-report.md` | new | t13 (this) | — |
  | `server.ts` | clean vs HEAD; `223febbe…` = t4 hash, unchanged since | t4 | `223febbe979250c620920f04fb55b8dd7ae5939b567df1e1060791da8306eb7b` |

- **Attribution rule applied:** commits `041a2d2 … 3717e92` (all by `Damien`, none created by an Iteration 3 member) are external; the fact that `dc026f3` contains our t4 bytes is recorded so the security work is not credited to the arena team — and the arena/Cursus/governance changes are not credited to Iteration 3. Every Iteration 3 change is identified by path + hash, not by commit label. `git stash list` is empty; `668326c` is an ancestor of HEAD.

---

## 2. Per-item before / after with anchors

Anchors are in the final worktree (`HEAD 3717e92` + §1.2 edits).

### 2.1 SV-F1 — canonical route tiering (Contract A)

**Player/operator-visible change in one line:** every spelling of a provider-spending `/api` route that Express routes to the handler — case variants, trailing slash, query strings, duplicate slashes and absolute-form request targets — is now charged to the **12/min LLM bucket** instead of slipping onto the general 60/min bucket; the general bucket still meters everything else.

| # | Before (`668326c`, re-verified in t1) | After (final worktree) | Anchors |
| :-- | :--- | :--- | :--- |
| A1 Classifier | `isLlmRoute` cut `?`/`#` then exact `LLM_ROUTES.has(pathOnly)` — case/trailing-slash/absolute-form aliases fell to general | new exported pure `canonicalRoutePath(path)`: optional absolute-form `scheme://authority` stripped → cut at first `?`/`#` → lower-case → collapse `/` runs → strip trailing `/` keeping `'/'`; no percent-decode, no dot-segment resolution. `isLlmRoute = LLM_ROUTES.has(canonicalRoutePath(path))`; `LLM_ROUTES` unchanged (18) | `src/game/httpRateLimit.ts:111-121` (`canonicalRoutePath`), `:113` (absolute-form strip `^[a-z][a-z0-9+.-]*:\/\/[^/?#]*`, case-insensitive), `:130-133` (`isLlmRoute`), `:74-93` (`LLM_ROUTES`, 18) |
| A2 Server tier pick | `server.ts:759-760`: `pathOnly = (req.originalUrl \|\| req.url \|\| '').split('?')[0]`; `isLlmRoute(pathOnly) ? llmApiBucket : generalApiBucket` | `server.ts:763`: `const bucket = isLlmRoute(req.originalUrl \|\| req.url \|\| '') ? llmApiBucket : generalApiBucket;` — raw original URL, canonicalisation is the classifier's job. Everything else in the limiter (`:755-776`) byte-identical: `clientAddress(req)`, `bucket.take(peer)`, `RateLimit-*` headers, 429 + `Retry-After` + body, `next()`; `express.json` still immediately after (`:778`); `trust proxy` still only the comment (`:750`); `requireLocalLlmConfig` untouched (`:842-849`) | `server.ts:757-763`, `:750`, `:778`, `:842-851`; diff vs `668326c` is +9/−3 lines total in the file |
| A3 Absolute-form target (found in t9 r1 as **F-1, high**) | `POST http://host/api/chat HTTP/1.1` reached the `/api/chat` handler with `RateLimit-Limit: 60` (general): `req.originalUrl` keeps the whole URI and the classifier produced `http:/host/api/chat` | t14 repair: `canonicalRoutePath` strips the optional `scheme://authority` **before** the query/fragment cut (`:113`). t15 re-probe: absolute-form `POST http://127.0.0.1:<port>/api/chat`, `HTTP://…/API/CHAT/?x=1`, `https://…/api/chat` → **400** `{"error":"Message text is required."}` with `RateLimit-Limit: 12`; absolute `http://…/api/docs` → 200 at 60; origin-form controls unchanged | `src/game/httpRateLimit.ts:113`; tests H10/H11 absolute cases (`httpRateLimit.test.ts:205-214`, `:246-254`), **H16** (`httpRateLimit.server.test.ts:181-215`, raw `node:net` HTTP/1.1 `rawHttpRequest` at `:86`) |
| A4 No-bypass rule (N1–N7) | n/a | Single `/api` limiter before body parsing; LLM aliases consume only `llmApiBucket`; general bucket still covers every other routed `/api` path; limits/headers/429 unchanged; `trust proxy` unset, `clientAddress` unchanged; 19 POST `/api` = 18 `LLM_ROUTES` + `/api/llm-config`; 2 GET routes `/api/docs`, `/api/llm-config`; module keeps no express/http/timers/RNG | `server.ts:750-778`; `httpRateLimit.ts:42,51,54,57,67,130-133`; tests H6/H9/H11/H15 unchanged-or-extended |
| A5 Tests | `httpRateLimit.test.ts` H1–H9 + `clientAddress` (10 tests); no alias/server test | **H10** canonicalRoutePath (origin + absolute cases), **H11** isLlmRoute aliases (18 routes × case/trailing/double/query; non-LLM stay general; absolute cases), **H12** real-server header matrix + empty-body POST alias proofs (`{}` → 400 + Limit 12; never a non-empty message), **H15** route-table source pin, **H16** raw-socket absolute-form (POST absolute `/api/chat`, `/API/CHAT/?x=1` → 400 + 12; GET absolute `/api/docs`, `/api/llm-config` → 200 + 60). H1–H9 and `clientAddress` untouched (diff removes **no** test line). Pre-fix failures captured by t14: H10 `'http:/host/api/chat'` vs `'/api/chat'`, H11 `false` vs `true`, H16 `'60'` vs `'12'` | `src/game/httpRateLimit.test.ts:192-311`; `src/game/httpRateLimit.server.test.ts:73-126` (H12), `:181-215` (H16); `impl-security.md` §2, §7 |
| A6 Evidence | t1 live probe at `668326c`: `/api/chat` 12; `/API/CHAT`, `/api/chat/`, `/Api/Audience/` 60 | t8 verification probes (real server): `/API/CHAT`, `/api/chat/`, `/api/chat?x=1`, `/API/CHAT?x=1`, `/api/chat/?x=1`, `/api//chat`, `/Api/Audience/`, `/api/geopolitics-news/AUTO/` all **12**; `/api/docs`, `/API/DOCS`, `/api/llm-config`, `/api/chat/extra` **60**; POST `/API/CHAT` & `/api/chat/` `{}` → 400 + **12**; 12 LLM takes then 429 with rotated `X-Forwarded-For`; general 60 then 429. t15 re-probed absolute-form as above; targeted limiter **17/17 pass**; full **1892/1892** | `07-verification-report.md` §4; `review-security-r2.md` §2–§4; `impl-security.md` §4, §7 |

**Notes.** Percent-encoded (`/api/%63hat`, `/api/chat%2F`) and dot-segment spellings are not routed by Express (404, probed) and stay general; a raw `http:/api/chat` (no `//`) is rejected by Node before Express — not a bypass (t15 notes). Duplicate-slash paid-path spellings (`/api//chat`) are 404 but deliberately classified LLM (stricter) as defence in depth; the docs say so explicitly in the same sentence (README "duplicate slashes are collapsed as defence in depth"; annex likewise) — see the V-1/D-2 wording nuance in §6.3.

### 2.2 SV-F2 — hard tracked-key ceiling (Contract B)

**Operator-visible change in one line:** the limiter's per-peer bucket map is now truly bounded at 512 entries — an address flood cannot grow it without bound; at the cap idle entries (no traffic for ten minutes) are swept first, then the least-recently-seen peer is evicted deterministically.

| # | Before (`668326c`) | After | Anchors |
| :-- | :--- | :--- | :--- |
| B1 Constant | `const MAX_TRACKED_KEYS = 512;` not exported, commented "Hard ceiling … crossing it forces a sweep" | `export const MAX_TRACKED_KEYS = 512;` with a comment stating the hard cap, sweep-first, LRU tie-break, size never exceeds the value, existing keys never evicted by their own take | `src/game/httpRateLimit.ts:59-67` |
| B2 Room-making | `take()` always inserted a new key (`state = { tokens: capacity, lastRefillMs: nowMs }; buckets.set(key, state)`); the only "cap" was `buckets.size > MAX_TRACKED_KEYS` triggering an idle-only sweep (`if (nowMs - lastSweepMs >= SWEEP_INTERVAL_MS \|\| buckets.size > MAX_TRACKED_KEYS) { … delete idle > RATE_LIMIT_IDLE_MS … }`) — active keys never removed (t1 probe: 600 keys → `size() 600`) | In the new-key branch only: if `buckets.size >= MAX_TRACKED_KEYS` → `sweepIdle(nowMs)` (drops every entry idle `> RATE_LIMIT_IDLE_MS`, sets `lastSweepMs`) → while still `>= MAX_TRACKED_KEYS` evict `evictLeastRecentlySeen()` (smallest `lastRefillMs`; ties ascending lexicographic key) → insert fresh. Periodic sweep unchanged in cadence (`nowMs - lastSweepMs >= SWEEP_INTERVAL_MS`); the old forced-above-512 branch is gone | `httpRateLimit.ts:203-229` (`sweepIdle`, `evictLeastRecentlySeen`), `:239-246` (new-key branch), `:279` (periodic); removed lines are only the old comments/exact-match and old sweep block |
| B3 Tests | H1–H9 (burst, refill, cap, idle sweep, decision math, purity) | H1–H9 unchanged and green; **H13** 600 distinct keys at a frozen clock → `size() ≤ MAX_TRACKED_KEYS` after every take, final `512`, evicted key restarts fresh; **H14** least-recently-**seen** (not oldest-inserted) evicted, idle sweep runs before any eviction (512 idle keys → after idle window, a new key leaves `size() === 1`) | `httpRateLimit.test.ts:258-297` (H13/H14); H1–H9 `:28-188`; `clientAddress` `:312+` |
| B4 Evidence | — | t8 independent probe: 5,000 distinct keys at a frozen clock → max/final `size() = 512` (never above); LRU-not-oldest; idle-sweep-first; strict `>` 10-minute boundary; existing key survives; H1–H9 pass. t15 re-probe unchanged; no SV-F2 edits in t14 | `07-verification-report.md` §5; `review-security-r2.md` §4; `impl-security.md` §3 |

### 2.3 Contract C — audit findings: none accepted; RF-1…RF-7 deferred; SYSTEMS documented no-op

- Contract §0.1 row C and §3 (`02-iteration-contracts.md:451-478`): **no t2 audit finding is accepted into Iteration 3**; RF-1…RF-7 are all DEFERRED — every minimal fix touched a hot file at contract time (arena*/strategyEngine/saveSystem/PolityView/raceEngine) or the named racing/arena lane, and RF-1/RF-4/RF-5 exceeded S effort. None rejected on merit; none needs a new screen or subsystem.
- `impl-systems.md` (t5, hash `4c5bce93…`) carries the required no-op record: no acceptance; RF-1…RF-7 table with its own 19:53Z porcelain/hash evidence; zero `src/game` edits by SYSTEMS; the "iteration = security fix + verification" pointer. `review-systems-r1.md` (t10) **PASS** — independently reproduced the hashes and spot-checked that RF-2/RF-3 remain unimplemented (no hidden partial fix).
- **Deferred/rejected items stayed out:** no RF fix, no arena/racing/save/UI change is present in the final Iteration-3 diff (§1.2 table = all); no `CampaignState` field or normalizer was added; the only product changes are `server.ts`, `src/game/httpRateLimit.ts` and its two test files. The external commits (041a2d2…3717e92) are not Iteration 3 and are attributed to their owners in §7.

### 2.4 Contract D — UI: no obligations, t6 documented no-op

No client component, hook, type, stylesheet, test id, route or copy changed; the client does not read `RateLimit-*` or the new limiter symbols. `impl-ui.md` (hash `525f720d…`) records the no-op. `review-ui-r1.md` (t11) **PASS**: `git status`/`git diff` for `src/components/**` and `src/App.tsx` clean versus HEAD; UI differences from `668326c` belong only to external commits; no new surface → legibility N/A.

### 2.5 Contract E — docs (narrowed): README + AI-architecture annex, truthful; parity deferred

| Surface | Before (`668326c` / HEAD) | After (worktree) | Anchors |
| :--- | :--- | :--- | :--- |
| `README.md` — "**Rate limits:**" bullet | said only `60`/`12` per minute, `RateLimit-*` headers, 429 body, forwarding headers untrusted | extended in place (+1/−1 lines): "Tier matching follows the server's route matching: case-insensitive, tolerant of a trailing slash and ignoring query strings and fragments (duplicate slashes are collapsed as defence in depth), so `/API/CHAT` and `/api/chat/` are charged the same LLM tier as `/api/chat`, while every other `/api/*` path — including `/api/docs` and `/api/llm-config` — stays on the general tier. The limiter tracks at most `512` peer addresses: at the cap, idle entries (no traffic for ten minutes) are swept first and then the least-recently-seen address (ties broken by lexicographic key order) is evicted, so a flood of distinct addresses cannot grow the map without bound." | `README.md:82`; whole-file numstat `1 1` |
| `docs/ai-architecture-multi-llm-and-testing.md` — "Loopback Admission & Registry Lock" | "the 18 **exact** routes"; "the sweep runs at most once a minute and is **forced above 512** tracked keys; keys idle beyond ten minutes are dropped" | rewritten facts (+1/−1 lines): "the 18 routes that spend a provider call. Tier matching canonicalises the path before the exact lookup: case-insensitive, with an optional trailing slash and any query or fragment stripped — the way Express's default router matches a route — and with duplicate slashes collapsed and trailing slashes removed as defence in depth; so every spelling Express routes to a paid handler (`/api/chat`, `/API/CHAT`, `/api/chat/`, `/API/CHAT?x=1`) is charged the LLM tier, never the general one. Every other `/api/*` request — `/api/docs`, `/api/llm-config`, any unknown path — stays on the general tier." + "the housekeeping sweep runs at most once a minute and drops keys idle beyond ten minutes; the map is hard-capped at **512** tracked addresses — when a new address arrives at the cap, idle entries are swept first and, if the cap still binds, the least-recently-seen address (ties broken by lexicographic key order) is evicted, so the tracked count never exceeds `512`. The new address is admitted into a fresh bucket afterwards; an existing address's own request never evicts it." | `docs/ai-architecture-multi-llm-and-testing.md:25`; line `:196` unchanged and still true; numstat `1 1` |
| Parity row `http-admission-limits` | includes `60` requests per minute · `12` requests per minute · `RateLimit-Remaining` · `LLM_CONFIG_LOOPBACK_ONLY` (doc = annex, owner `httpRateLimit.ts`) | **unchanged**; all four include strings still present in the annex (grep 2× each); docs+parity suites green inside the 1892 run. Extension to pin canonical-tier/512 facts is **deferred** (recorded) | `src/game/docParityRegistry.ts:195-205`; `impl-docs.md` §4 |
| `DOCUMENTATION.md`, guides, `docs/plans/living-arena/**` | — | **not edited** by Iteration 3; `DOCUMENTATION.md` / guide diffs since `668326c` are external commits only | `review-docs-r1.md` §1, §3; §7 |

**Cross-surface coherence check (final bytes):** the README/annex sentences match the code: general 60 / LLM 12 (`:42`, `:51`), 18 routes (`:74-93`), canonicalisation incl. trailing slash/query/duplicate slash (`:104-121`), absolute-form handled (`:113`) so "every spelling Express routes to a paid handler" is true, hard cap 512 / sweep-first / LRU / tie-break / fresh-bucket / existing-key-never-evicted (`:67`, `:196-246`, `:279`); `server.ts:763` passes the raw URL; `trust proxy` only in the comment. The t12 D-1 observation ("annex universal sentence was false at HEAD 3717e92 for absolute-form") is **resolved in the final worktree** because t14 is included — the docs need no edit for it. The one remaining wording nuance (V-1/D-2) is recorded as non-blocking in §6.3.

### 2.6 Contract F — verification, reviews, integration

- **t8 verification (PASS, `07-verification-report.md`, hash `de15a3e2…`)**: gates green twice at external HEADs `0f540ff` and `3717e92` (1891/1891 — before t14's extra test); independent SV-F1/SV-F2 probes (pure + real server), docs claims sampled, tree audit, E2E attempted and environment-blocked (3/122 CDP failures). Its snapshot predates t14; t15 re-verified t14 and the final gates are re-run by t13 in §4 (1892/1892).
- **Reviews:** t9 r1 (security) **NEEDS REVISION** → F-1 → t14 repair → **t15 r2 PASS, no findings**; t10 (systems no-op) **PASS**; t11 (UI no-op) **PASS**; t12 (docs) **PASS** with non-blocking observations. No open needs_revision/reject remains (§6).
- **Contract amendment (t16):** `02-iteration-contracts.md` §1.3 rule 2 + reference implementation now record the absolute-form prefix strip, the origin-form rules still holding, the H10/H11 absolute cases and H16, and state that it closes t9 F-1 (lines 129, 141-143, 154-157). No other section changed.

---

## 3. Gates on the final tree and snapshot

Run by me (t13) on `HEAD 3717e928c7a7d0da2d77abfa70edb79081edd2f1` **+ the §1.2 working-tree edits**, 20:18:26–20:18:53Z, sequentially, with the pre-run sha256 list re-checked unchanged after the run. Logs: `/tmp/iter3-integration/{lint,test,build}.log`.

| # | Gate | Command | Exit | Result (raw) |
| :-: | :--- | :--- | :---: | :--- |
| G1 | Typecheck | `npm run lint` (`tsc --noEmit`) | **0** | no diagnostics |
| G2 | Unit suite | `npm test` (`tsx --test src/game/*.test.ts`) | **0** | `ℹ tests 1892` · `pass 1892` · `fail 0` · `cancelled 0` · `skipped 0` · `todo 0` · `duration_ms 17946.39` (19 s wall) |
| G3 | Production build | `npm run build` (`vite build`) | **0** | `✓ 202 modules transformed`; `dist/assets/index-0-73upiG.css 136.45 kB`; `dist/assets/index-fc5fF3bp.js 3,048.25 kB` (gzip 860.36 kB); `✓ built in 2.08s`; only the pre-existing >500 kB chunk advisory |
| G4 | Targeted (from t15/impl-security) | `tsx --test src/game/httpRateLimit.test.ts src/game/httpRateLimit.server.test.ts` | 0 | 17/17 pass (H1–H16 + `clientAddress`); re-confirmed inside G2 (H10/H11/H12/H13/H14/H15/H16 all `✔`) |
| G5 | E2E attempt | `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/run-e2e.mjs --tier=1 --swiftshader --json=/tmp/iter3-integration/e2e.json` | environment-blocked | 2/122 tests observed, both FAIL with CDP WebSocket closed (~62–65 s each); stopped; no JSON; no pass claimed (§5) |

**Snapshot / attribution.** HEAD at gate start and after: `3717e92` (unchanged; no commit by this task). `sha256 -c` of the eight §1.2 files (server.ts, limiter, both tests, README, annex, contract, impl-security) before vs after: all **OK / unchanged**. Test-count reconciliation: **1794** baseline (`668326c`) + **6** t4 test blocks (H10, H11, H13, H14, H15 in `httpRateLimit.test.ts`; H12 in `httpRateLimit.server.test.ts`) + **1** t14 block (H16) = **1801**; the remaining **+91** (→ 1892) come from the external arena/racing/governance commits (`dc026f3`, `17ba2f7`, `9468dfb`, `3717e92`). **No external in-flight failure was present at gate time**; the only non-Iteration-3 working-tree change seen while I ran was `docs/screenshots/office-docket-ledger-wave34.png` (mtime 21:20 local, external E2E activity) — not touched by Iteration 3 and not affecting any gate. Earlier mid-task red states reported in `impl-security.md`/`impl-ui.md`/t14/t15 were external streams mid-edit (e.g. 1797/1796+1 and 1891→1892 during t14); they were resolved before this run and are not current failures.

**Baseline for comparison (t1, pinned `668326c` export):** lint 0; **1794/1794** pass; build exit 0 (197 modules, `index-BV6_n3Bx.js 2,951.07 kB`, 4.10 s). All three gates therefore remain green, with more tests and a larger bundle after the external Wave 39/40 work.

---

## 4. E2E attempt — environment-blocked, not a pass

Command actually run (once, from the repo root):

```
E2E_CHROME_NO_SANDBOX=1 node tests/e2e/run-e2e.mjs --tier=1 --swiftshader --json=/tmp/iter3-integration/e2e.json
```

Launched ~20:19Z (immediately after the gate run) at HEAD `3717e92` + worktree; runner banner `[E2E] Launching Lex-Atlantis: Imperium E2E Runner (tiers=1, swiftshader=true, build=false, tests=122)`. Verbatim output before stopping:

```
[1/122] FAIL T1-F1-01 [T1|F1|baseline_interaction] (64681ms) — Skirmish renders player units and distinct enemy archetypes in CombatArena3D (6x5 radar)
    ↳ CDP WebSocket closed while waiting for Input.dispatchMouseEvent (#46)
[2/122] FAIL T1-F1-02 [T1|F1|r1_tactical_anim] (62223ms) — Hero and AI Companion exhibit active 3D idle animations & loaded 2D portraits inside CombatArena3D
    ↳ CDP WebSocket closed while waiting for Runtime.evaluate (#49)
```

- **0 passes observed; 2 failures observed; 120 not reached.** Each entry is the runner's own retry-once result; the ~62–65 s per test is dominated by the CDP wait/relaunch, so the full tier would take ~2 hours.
- **Concurrent external E2E run:** `node tests/e2e/run-e2e.mjs --tier=1 --swiftshader --build` (PID 21055) was already running throughout (elapsed 1 h 33 min at ~20:21:49Z). Chrome/SwiftShader contention is the plausible cause; the identical CDP error signature was recorded by t8 (3/122, same message) earlier.
- I stopped the attempt (~20:21:49Z) via the background-job kill; the runner wrote no JSON summary (`/tmp/iter3-integration/e2e.json` absent), and no process from our invocation remains. Log: `/tmp/iter3-integration/e2e.log`.
- **Conclusion:** E2E is environment-blocked (CDP), not a product pass or fail. No E2E pass is claimed; the admission change itself is proven at the real-server level by H12/H16 and the verifier/reviewer live probes (which did run). A quiet-host re-run is recommended (§10.3).

---

## 5. Reviews and findings

| Review | Report | Verdict | Binding status / notes |
| :--- | :--- | :---: | :--- |
| t9 r1 SECURITY | `review-security-r1.md` (hash `76bbf187…`) | **NEEDS REVISION (fail)** — F-1 high (absolute-form request target reaches `/api/chat` on general bucket; violates N2); SV-F2 sound, SV-F1 sound for origin-form | **Closed**: t14 repair (absolute-form prefix strip + H10/H11 absolute cases + H16 raw-socket test), contract §1.3 amended (t16), **t15 r2 PASS — "F-1 is closed … No findings."** |
| t15 r2 SECURITY (repair) | `review-security-r2.md` (hash `973041dc…`) | **PASS**, 0 findings | Binds the final t14 bytes (`httpRateLimit.ts:113`, tests, impl-security §7) and the §1.3 amendment; re-probed absolute-form via raw socket: POST → 400 + 12 (was 60), GET general → 200 + 60; origin controls unchanged; no new router-accepted spelling found |
| t10 SYSTEMS | `review-systems-r1.md` (hash `cb01b926…`) | **PASS**, no findings | t5 no-op verified: zero `src/game` edits by SYSTEMS; RF-1…RF-7 still unimplemented (spot checks RF-2 `arenaTraining.ts:201`, RF-3 `resolveRace`), hashes reproduced |
| t11 UI | `review-ui-r1.md` (hash `15adcb4f…`) | **PASS**, no findings | t6 no-op verified; UI files only differ from `668326c` via external commits; no UI written |
| t12 DOCS | `review-docs-r1.md` (hash `f3212f46…`) | **PASS**, no blocking finding | 16 claims re-derived from code; parity row intact; D-1 (annex universality vs absolute-form) is **resolved by including t14**; D-2/D-3 non-blocking wording nits |

**Open findings: none.** t9's needs_revision is not an open finding: its single F-1 was repaired by the sanctioned t14 repair round and independently re-reviewed **PASS** by t15 with no findings; t10–t12 pass. Final-tree review status = 3 PASS + the round-2 re-review PASS (4 lenses).

**Non-blocking observations carried (not defects, no edit this iteration):**
- **V-1 / D-2 (low, doc wording):** README:82 / annex:25 say "every other `/api/*` path … stays on the general tier" while duplicate-slash spellings of paid routes (`/api//chat`) are deliberately LLM-tier at 404 (stricter). The same sentences state duplicate slashes are collapsed as defence in depth and only spellings Express routes to a handler are LLM, so a careful reader derives the correct behaviour; t8's edge probe confirmed it. Suggested future wording: "every other **routed** `/api/*` path …". Not a contradiction in substance and not security-relevant.
- **D-3 (nit):** strict `>` for "beyond ten minutes" is correctly described in the annex; fine.
- **t15 residual notes:** absolute URI without `//` is rejected by Node before Express (not a bypass); duplicate-slash absolute-form stays defensively LLM at 404.

---

## 6. Tree audit and path attribution

**HEAD:** `3717e928c7a7d0da2d77abfa70edb79081edd2f1` before and after this task; `git log` = the eight external commits of §1.2 on top of `668326c`. **No commits, stashes, resets or checkouts were made by any Iteration 3 member** (`git stash list` empty; `668326c` is an ancestor of HEAD).

**Iteration 3 attributable paths (complete):**

| Task | Path | Final state | sha256 (short) |
| :--- | :--- | :--- | :--- |
| t4 + t14 SECURITY | `server.ts` | committed in external `dc026f3`; unchanged since | `223febbe…` |
| t4 + t14 SECURITY | `src/game/httpRateLimit.ts` | committed t4 version in `dc026f3`; **uncommitted t14** adds absolute-form strip (`+8/−1`) | `ffcf31fa…` |
| t4 + t14 SECURITY | `src/game/httpRateLimit.test.ts` | committed t4 version; **uncommitted t14** `+19` | `b975cfaf…` |
| t4 + t14 SECURITY | `src/game/httpRateLimit.server.test.ts` (new) | committed t4 version (126 lines); **uncommitted t14** `+89` (H16) | `b73c0d29…` |
| t4 + t14 SECURITY | `docs/reviews/improvement-sprint-3/impl-security.md` | committed initial in `dc026f3`; **uncommitted** §7 | `fa963b3a…` |
| t5 SYSTEMS | `docs/reviews/improvement-sprint-3/impl-systems.md` (new) | untracked | `4c5bce93…` |
| t6 UI | `docs/reviews/improvement-sprint-3/impl-ui.md` (new) | untracked | `525f720d…` |
| t7 DOCS | `README.md` | **uncommitted** `+1/−1` | `9e3043c3…` |
| t7 DOCS | `docs/ai-architecture-multi-llm-and-testing.md` | **uncommitted** `+1/−1` | `e35f9645…` |
| t7 DOCS | `docs/reviews/improvement-sprint-3/impl-docs.md` (new) | untracked | `e829b4b4…` |
| t8 VERIFICATION | `docs/reviews/improvement-sprint-3/07-verification-report.md` (new) | untracked | `de15a3e2…` |
| t9, t15 REVIEWS | `review-security-r1.md`, `review-security-r2.md` (new) | untracked | `76bbf187…`, `973041dc…` |
| t10, t11, t12 REVIEWS | `review-systems-r1.md`, `review-ui-r1.md`, `review-docs-r1.md` (new) | untracked | `cb01b926…`, `15adcb4f…`, `f3212f46…` |
| t1–t3, t16 | `00-rebaseline.md`, `01-red-team-audit.md` | committed in `dc026f3`; unchanged | — |
| t1–t3, t16 | `02-iteration-contracts.md` | committed original in `dc026f3`; **uncommitted** §1.3 amendment (`+14/−6`) | `b5466072…` |
| t13 | `09-integration-report.md` (new) | this report | — |

**Not touched by Iteration 3 (verified at the final snapshot):** `src/components/**`, `src/App.tsx`, `src/game/types.ts`, `src/game/saveSystem.ts`, `src/game/strategyEngine.ts`, `src/game/raceEngine*`, `src/game/cursusChampionship*`, `src/game/arena*`, `src/game/docParityRegistry*`, `src/game/docs.test.ts`, `DOCUMENTATION.md`, `docs/arena-breeding-gambling.md`, `docs/gameplay-complete-guide.md`, `tests/**`, `package.json`, `package-lock.json`, `vite.config.ts`, `tsconfig.json` — all clean versus HEAD, or differing only through external commits. The **arena feature lane** (`raceEngine`, `cursusChampionship`, `arenaShow`, `RaceTrack3D`, `docs/plans/living-arena`) was untouched by any Iteration 3 role; its changes since `668326c` are in external commits `041a2d2`, `8d54eff`, `dc026f3`, `b6e6991`, `17ba2f7`, `9468dfb`, `0f540ff`, `3717e92` (author `Damien`).

**External commits since baseline (not Iteration 3):** `041a2d2`, `8d54eff`, `dc026f3`, `b6e6991`, `17ba2f7`, `9468dfb`, `0f540ff`, `3717e92` — `git diff --shortstat 668326c..HEAD` = **81 files changed, 13,969 insertions, 1,380 deletions** (Wave 39 arena/ledger, Cursus Championship Wave 40, governance/corridor ledger, docs/parity/E2E artifacts, and the landing of concurrent work — including our t4 bytes in `dc026f3`). All committed by `Damien` (external/captain), none by an Iteration 3 member.

**External uncommitted paths at the final snapshot (not Iteration 3):** untracked `docs/plans/living-arena/41-arena-refresh.md`, `42-wave39-clean-sand.md`, `43-candidate-ludus-roll-call.md` (ignored-by-gitignore files surfaced as untracked in some earlier states); `.agent-teams/**` runtime state; `docs/screenshots/office-docket-ledger-wave34.png` modified at 21:20 local while the external E2E runner was active. Earlier dirty external streams (racing `raceEngine*`, `RaceTrack3D`, `raceStage`, `cursusChampionship*`, `CursusGlyphs`, `raceArt`, `raceCeremony`; Lex Intercessionis `actionGating*`, `data.ts`, `saveSystem.ts`, `strategyEngine.ts`, `types.ts`, `CouncilView`, `WarTableView`) were all committed in the external commits above and are clean now.

**No scratch files inside the repo:** my gate logs and E2E log/JSON are under `/tmp/iter3-integration/`; probe scripts of t8/t15 under `/tmp/t8`, `/tmp/…` outside the repo. **No new dependency:** `git diff 668326c..HEAD -- package.json package-lock.json` and the working-tree diff for both are empty. **No tests weakened:** `git diff 668326c -- src/game/httpRateLimit.test.ts` removes zero lines (only additions: H10, H11, H13, H14, H15, then t14's 19 absolute-form lines); `httpRateLimit.server.test.ts` is a new file; H1–H9 and `clientAddress` are present and pass; the suite grew 1794 → 1801 Iteration-3 tests (+91 external). **Pre-existing work intact:** `src/game/censusEngine.ts` and `src/game/damnatioEngine.ts` have no diff `668326c..HEAD`; the limiter's pre-existing `GENERAL_LIMIT`/`LLM_LIMIT`/`LLM_ROUTES`/`RATE_LIMIT_IDLE_MS`/`clientAddress` and H1–H9 remain; `server.ts` admission block is byte-identical apart from the one tier-expression/comment change; `requireLocalLlmConfig`/`LLM_CONFIG_LOOPBACK_ONLY` intact; `trust proxy` still unset. External commits changed `saveSystem.ts`/`strategyEngine.ts`/`markusLedger.ts`/`docParityRegistry.ts` for their own features (not reverts; not ours).

---

## 7. Deferred items and why (unchanged by Iteration 3)

| Deferred | Reason (contract / review record) |
| :--- | :--- |
| **RF-1 … RF-7** (all t2 audit findings): RF-1 fallen retinue fighter stays on roster/active slot (S–M); RF-2 Training Yard 64-key eviction reopens same-cycle lock (S); RF-3 Ludi Cursus hazard deaths cosmetic (S); RF-4 normalizer caps below write paths (M); RF-5 release-on-fall only arena falls (S–M); RF-6 Wall 24-cap is only fallen signal (S); RF-7 legacy `ally:bout_*` rows survive (S) | Not accepted — at contract time every minimal fix touched hot files (arena*/strategyEngine/saveSystem/PolityView/raceEngine) or the racing/arena lane, and RF-1/RF-4/RF-5 exceed S. Recorded in contract §3.1 and `impl-systems.md`; verified unimplemented (t10, t8). To be re-contracted when those files are cold. |
| Extend parity row `http-admission-limits` (+ `docParityRegistry.test.ts` engine checks) to pin canonical-tier aliases and `MAX_TRACKED_KEYS`/eviction | Parity files were hot at contract time; Contract §5.3 and captain directive deferred parity this iteration. Existing includes/row remain intact and true; recorded in `impl-docs.md` §4 and contract §5.3. Not a finding (t12). |
| `DOCUMENTATION.md` completeness row + any guide (`docs/gameplay-complete-guide.md`, `docs/arena-breeding-gambling.md`, …) edits | Hot / arena lane; no gameplay mechanic changed by SV-F1/SV-F2; the guides do not state the exact-route/tracked-key detail. Deferred, recorded. |
| V-1 / D-2 wording polish ("every other **routed** `/api/*` path … (duplicate-slash spellings of paid routes are classified LLM defensively even though Express 404s them)") | Low-severity documentation precision only; no contradiction in substance; docs review PASS without it. Optional next time docs are touched. |
| Full browser E2E tier-1 run | Environment-blocked by repeated CDP WebSocket closures with a concurrent external E2E runner active (t8: 3/122; t13: 2/122 — same signature). Not a product verdict; recorded as unobserved. |
| Earlier Sprint-1/2 backlog (RT-3 race seed, O1 annona, O5 proscriptio, 03-F9, RT-5/6 clamps, 04-F4, E2E baseline) | Not t2 findings, not contracted; unchanged from `00-rebaseline.md` §4. No work invented. |

---

## 8. Residual risks

1. **The final Iteration 3 edits are uncommitted.** `HEAD 3717e92` alone has t4's original limiter (which is still bypassable by the absolute-form target, t9 F-1) and the *old* README/annex wording. The shippable state is `HEAD 3717e92` + the §1.2 worktree edits. Commit them together before anything is built or shipped from this tree.
2. **E2E coverage of the admission change is unobserved in a browser.** Unit + real-server tests/probes prove the tier classification; only unrelated UI flows' browser health is unverified this round. Re-run on a quiet host.
3. **Parity does not yet pin the new canonical/512 facts.** H10–H16 catch regressions in the unit suite; the parity row (`http-admission-limits`) still pins only 60/12/18/includes. Recorded as deferred, not missing.
4. **Doc wording nuance (V-1/D-2)** — "every other `/api/*` path stays general" vs duplicate-slash paid spellings defensively LLM at 404 (stricter). No security impact.
5. **H12/H16 spawn a real server child process** (~3–7 s each; 90 s timeouts; child killed in `finally`). They passed in the t15 and t13 runs (17/17) and in the full 1892 run; a heavy-load environment remains a flake risk.
6. **Attribution is by bytes, not by commit boundary.** External `dc026f3` contains t4's security code/tests; the t7/t14/t16 edits remain uncommitted. The hashes in §1.2 are the identity of the verified bytes; later external commits or edits could move the tree again (it moved eight times during the iteration, including during verification).
7. **Deferred arena defects remain live** (RF-1…RF-7) — the t2 audit's reproductions still hold on the current arena code; they are intentionally out of this iteration and need a future contract.

---

## 9. Next-iteration recommendations (max 5)

1. **Commit the worktree state as one integration commit** (`server.ts` already at HEAD; add `httpRateLimit.ts` + both tests (t14), `README.md` + annex (t7), `impl-security.md` §7, `02-iteration-contracts.md` §1.3, all `docs/reviews/improvement-sprint-3/**` logs/reviews/reports) and verify the §1.2 hashes afterwards. Do not ship `HEAD 3717e92` alone.
2. **Contract the top deferred arena findings** now that the arena streams have landed: RF-3 (hazard deaths cosmetic, S, `raceEngine.ts`), RF-2 (Training-Yard eviction reopens same-cycle lock, S, `arenaTraining.ts`), RF-1 (fallen retinue fighter stays on roster, S–M, `strategyEngine.ts`) in one fresh, cold-file contract with their covering tests; RF-4…RF-7 follow (RF-4 is M).
3. **Extend the parity row** `http-admission-limits` + `docParityRegistry.test.ts` to pin `canonicalRoutePath`/`isLlmRoute` aliases (including absolute-form) and `MAX_TRACKED_KEYS`/eviction; optional README/annex "routed" wording polish (V-1/D-2) in the same small docs change.
4. **Re-run the tier-1 E2E on a quiet host** (`node tests/e2e/run-e2e.mjs --tier=1 --swiftshader`) with no concurrent E2E runner and save the JSON; t8/t13 both saw the same CDP WebSocket closure under contention.
5. **Add a persistent `/tmp`-free probe for absolute-form/alias headers** (or fold H16-style raw-socket probes into the maintained E2E/API harness) so future router/spelling changes are caught outside the unit suite; keep H12/H16 child-process tests but budget for their load sensitivity.

---

## 10. Verdict and ten-line summary

**PASS — Iteration 3 is integrated and shippable on the contracted scope (SV-F1 + SV-F2 + honest no-ops + narrowed docs), on `HEAD 3717e92` + the documented uncommitted worktree edits.** No open review findings; gates green on the combined final tree; tree attribution clean; E2E environment-blocked and reported as such.

1. **SV-F1 closed**: `canonicalRoutePath` + `isLlmRoute` (`httpRateLimit.ts:111-133`) canonicalise case, trailing slash, duplicate slash, query/fragment and — after the t9 F-1 repair (t14) — absolute-form `scheme://authority` targets; `server.ts:763` passes the raw `req.originalUrl || req.url`.
2. **Every Express-routed spelling of the 18 paid routes is now charged the 12/min LLM bucket**: live probes: `POST /API/CHAT`, `/api/chat/` `{}` → 400 + `RateLimit-Limit: 12`; absolute-form `POST http://…/api/chat` → 400 + 12 (was 60); origin/general controls unchanged (`/api/docs`, `/API/DOCS`, `/api/llm-config`, `/api/chat/extra` → 60); 429 after 12 with `Retry-After`.
3. **SV-F2 closed**: `MAX_TRACKED_KEYS = 512` is a real hard cap — idle sweep first, then least-recently-seen eviction (ties ascending key), insert fresh; `size()` never > 512 (independent probe: 5,000 distinct keys → max/final 512; H13/H14).
4. **Tests**: H10/H11/H12/H15 (t4) + absolute-form H10/H11 cases and raw-socket H16 (t14); H1–H9 and `clientAddress` untouched; suite grew 1794 → 1801 Iteration-3 tests (+91 external) = **1892/1892 pass, 0 fail**.
5. **No audit finding accepted**: RF-1…RF-7 all deferred (hot files / racing lane / effort > S); SYSTEMS and UI are verified documented no-ops (t10, t11 PASS); no save field, no new screen, no partial fix.
6. **Docs truthful**: README:82 + annex:25 state canonical tier matching (incl. duplicates as defence in depth) and the 512 cap/eviction; parity row `http-admission-limits` intact with all includes; parity/DOCUMENTATION/guide extensions recorded as deferred; D-1 resolved by including t14.
7. **Reviews**: t9 r1 NEEDS REVISION (F-1 high) → t14 repair → t15 r2 **PASS, no findings**; t10/t11/t12 **PASS**. No open findings; non-blocking V-1/D-2 wording nuance recorded.
8. **Gates on the final tree (20:18:26–20:18:53Z, HEAD 3717e92 + worktree)**: `npm run lint` exit 0 · `npm test` **1892/1892 pass, 0 fail** · `npm run build` exit 0 (202 modules, 2.08 s). Hashes unchanged across the run; external dirt at gate time: only the external screenshot file.
9. **Tree audit**: HEAD unchanged (`3717e92`); no team commits/stashes; `668326c` ancestor; external commits `041a2d2…3717e92` (author Damien, 81 files) attributed to the arena/Cursus/governance streams (they include our t4 bytes in `dc026f3`); Iteration-3 product changes = `server.ts`, `src/game/httpRateLimit.ts` + two tests; docs = README + annex; no deps; no tests weakened; arena lane untouched by this team.
10. **E2E status**: **environment-blocked, not a pass** — `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/run-e2e.mjs --tier=1 --swiftshader` ran 2/122 tests, both FAIL with `CDP WebSocket closed …` (~62–65 s each) while an external E2E runner (PID 21055) was active; stopped, no JSON, no pass claimed. **Open defects: none blocking; deferred arena RF-1…RF-7 and the uncommitted-final-edits risk (§8.1) stand.**

---

## Appendix A — Evidence collected by t13 (commands and outputs)

| Purpose | Command (run 20:18–20:21Z from the repo root unless noted) | Observed |
| :--- | :--- | :--- |
| Snapshot | `git rev-parse HEAD`; `git log --format='%h \| %an \| %ci \| %s' 668326c..HEAD`; `git status --porcelain`; `git stash list` | HEAD `3717e92…`; 8 external commits (Damien); status = §1.2 edits + docs logs + 3 external plans + external screenshot; stash empty |
| File identity | `git log --oneline -- server.ts src/game/httpRateLimit* README.md docs/ai-architecture-multi-llm-and-testing.md`; `git show dc026f3:src/game/httpRateLimit.ts \| shasum -a 256` | t4 files landed by external `dc026f3` (limiter `a936c644…` = t4 hash; server `223febbe…`); README/annex untouched by external commits and modified only in the worktree (t7) |
| Combined diff | `git diff --stat 668326c -- <6 SECURITY/DOCS files>`; `git diff --numstat HEAD -- <our files>` | 6 files: `README 1/1`, `annex 1/1`, `server.ts 9 lines`, `httpRateLimit.ts 97 +/–`, `httpRateLimit.test.ts +121`, `httpRateLimit.server.test.ts +215` (new); vs HEAD: README 1/1, annex 1/1, limiter 8/1, test +19, server test +89, review docs as §1.2 |
| No removals in tests | `git diff 668326c -- src/game/httpRateLimit.test.ts \| grep '^-[^-]'` | empty (additions only) |
| No other edits | `git status --porcelain -- src/components src/App.tsx src/game/types.ts src/game/saveSystem.ts src/game/strategyEngine.ts src/game/raceEngine.ts src/game/docParityRegistry.ts DOCUMENTATION.md docs/plans/living-arena tests package.json package-lock.json vite.config.ts tsconfig.json` | tracked paths clean; only untracked external `docs/plans/living-arena/41-43` |
| No deps | `git diff --name-only 668326c..HEAD -- package.json package-lock.json`; same vs HEAD | empty |
| Survivors | `git diff --stat 668326c..HEAD -- src/game/censusEngine.ts src/game/damnatioEngine.ts` | empty |
| Gates | `npm run lint`; `npm test`; `npm run build` (sequential, 20:18:26–20:18:53Z) | lint exit 0; **tests 1892 / pass 1892 / fail 0 / cancelled 0 / skipped 0 / todo 0 / duration_ms 17946.39**; build exit 0 (202 modules, `index-0-73upiG.css 136.45 kB`, `index-fc5fF3bp.js 3,048.25 kB`, built 2.08 s, chunk advisory only) |
| Snapshot stability | `shasum -a 256 -c /tmp/iter3-integration/hashes-before.sha` after the gate run and after the E2E attempt | all OK (8 files unchanged); HEAD `3717e92` after |
| Docs anchors | `sed -n 81,83p README.md`; `sed -n 25p docs/ai-architecture-multi-llm-and-testing.md`; `sed -n 195,205p src/game/docParityRegistry.ts`; grep includes in annex | final text as §2.5; includes `60`/`12`/`RateLimit-Remaining`/`LLM_CONFIG_LOOPBACK_ONLY` present (2× each) |
| Code anchors | `grep -n` in `server.ts`, `src/game/httpRateLimit.ts`, limiter tests | `server.ts:763`; limiter `:111-133`, `:67`, `:203-246`, `:279`; H10 `:192`, H11 `:217`, H13 `:258`, H14 `:274`, H15 `:299`; H12 `server.test.ts:126`, H16 `:181` |
| E2E attempt | `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/run-e2e.mjs --tier=1 --swiftshader --json=/tmp/iter3-integration/e2e.json` (background, killed ~20:21:49Z) | 2/122 FAIL, CDP WebSocket closed (`Input.dispatchMouseEvent (#46)` 64681 ms; `Runtime.evaluate (#49)` 62223 ms); no JSON; external runner PID 21055 still active; log `/tmp/iter3-integration/e2e.log` |
| Reports read | every `docs/reviews/improvement-sprint-3/` file listed in §1.2 + the three contract/brief docs | verdicts as §5 |

*End of integration report. Only file written by t13: `docs/reviews/improvement-sprint-3/09-integration-report.md`. No product code, test, guide, parity file or config was edited; no commit, stash, reset or dependency change was made.*
