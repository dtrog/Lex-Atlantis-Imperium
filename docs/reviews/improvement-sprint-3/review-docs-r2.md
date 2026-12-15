# Review — DOCS round 2 (t17): final docs verdict re-bound to the settled tree

> **Task:** t17 (review, round 2) · **Reviewer:** architect · **Attempt:** `f7b8967e-4adc-40e9-bc7a-8673b23989ec` · **Date:** 2026-12-15 evening CET
> **Reviewed task:** t7 (Implementation DOCS: Iteration 3 security in the Codex). **Re-bind of:** `review-docs-r1.md` (t12), which was formed while the t14 security repair was changing the limiter files.
> **Inputs read:** `review-docs-r1.md`, `review-security-r2.md`, `02-iteration-contracts.md` §1.3 (absolute-form amendment) and §5 (Contract E), `impl-docs.md`, `impl-security.md` §7, `README.md:82`, `docs/ai-architecture-multi-llm-and-testing.md:25`, and the current code/tests named below.
> **Tree state during review:** `HEAD = 3717e928c7a7d0da2d77abfa70edb79081edd2f1`; t7's docs edits and t14's repair remain **uncommitted** in the worktree; `server.ts` clean against HEAD (`223febbe…`); limiter and its two test files carry the t14 edit (`ffcf31fa…`, `b975cfaf…`, `b73c0d29…`). Nothing in the reviewed docs or code changed during this review (sha256 checked before and after the gates).
> **Independence:** I am the architect who wrote the t3 contracts and the t16 §1.3 amendment; I wrote no DOCS product text (`README.md`/annex edits are t7's, `impl-docs.md` is t7's) and no product code. The round-1 docs PASS was by the `reviewer` member; this round is a fresh independent read of the current bytes against code, not a re-label of t12.
> **Scope:** this report only. Read-only on product code, tests, docs and config; no commits, resets or stashes.

---

## 1. Verdict and binding statement

**Verdict: PASS (for DOCS implementation t7, judged on the current bytes).** `README.md:82` and `docs/ai-architecture-multi-llm-and-testing.md:25` describe the shipped SV-F1/SV-F2 behaviour truthfully **including the t14 absolute-form canonicalisation**; the narrowed Contract E scope holds; no blocking finding. No repair round is required for DOCS.

**This report binds the current revision** (`HEAD 3717e92` + the uncommitted worktree edits listed in §2; docs hashes in §4) **and supersedes `review-docs-r1.md` (t12) for binding purposes.** The supersession is procedural only: t12's PASS was formed while t14 changed `src/game/httpRateLimit.ts` and its two test files, so the workspace-hash gate marks t12 stale even though the two docs files did not change by a single byte. t12's findings/observations are not reopened as defects; they are carried as non-blocking notes (§6). No new finding.

**Condition carried from t12 §7 (integration note, not a docs defect):** the annex's universal sentence is true **with t14 in the same tree**. If t14 were ever reverted, that sentence would become false again; t13's integration report already records the final uncommitted edits as the shippable state and asks for them to be committed together.

---

## 2. What t7 changed — narrow scope holds

| File | Change vs HEAD | Change vs baseline `668326c` | Scope verdict |
| :--- | :--- | :--- | :--- |
| `README.md` | `1 1` (line 82: the "**Rate limits:**" bullet extended in place) | external commits never touched it; combined diff = this one line | **in scope** (Contract E §5.1) |
| `docs/ai-architecture-multi-llm-and-testing.md` | `1 1` (line 25: "Loopback Admission & Registry Lock" paragraph facts replaced) | untouched by external commits; combined diff = this one line | **in scope** (Contract E §5.2) |
| `docs/reviews/improvement-sprint-3/impl-docs.md` | new (untracked) | — | the DOCS log, in scope (§7.2) |

- `git diff --numstat HEAD -- README.md docs/ai-architecture-multi-llm-and-testing.md` → `1 1` and `1 1`; `git diff --stat 668326c..HEAD -- README.md docs/ai-architecture-multi-llm-and-testing.md` is empty (no external commit touched either doc).
- **No guide / parity / other doc edits:** `git status --porcelain -- src/game/docParityRegistry.ts src/game/docParityRegistry.test.ts src/game/docs.test.ts src/game/arenaDocParity.test.ts DOCUMENTATION.md docs/gameplay-complete-guide.md docs/arena-breeding-gambling.md docs/feature-overview-good-and-evil.md src/components src/App.tsx` is **empty** (clean vs HEAD). External commits since `668326c` did modify `DOCUMENTATION.md`/guides for the Wave 39/40 work; those are attributed to the external streams, not to t7. `src/game/docParityRegistry.ts:195-205` (`http-admission-limits`) is unchanged and still pins its four includes, all present in the edited annex (`60` requests per minute ×2, `12` requests per minute ×2, `RateLimit-Remaining` ×2, `LLM_CONFIG_LOOPBACK_ONLY` ×2).
- Stale phrases are gone: `grep -n "18 exact routes\|forced above 512" README.md docs/ai-architecture-multi-llm-and-testing.md` → no match.
- Deferred hand-offs remain recorded, not silently missing: `impl-docs.md` §4 (parity row extension for canonical-tier/512 facts; `DOCUMENTATION.md`; gameplay/arena guides) with the reason (concurrent hot files / Contract §5.3). Not a finding (t12 §3).

---

## 3. Claims re-checked against current code and tests (final bytes, with t14)

Probe run by me (t17) at 20:24Z: `/tmp/review-docs-r2/probe.mts` importing `src/game/httpRateLimit.ts` directly — output below. Targeted tests run read-only: limiter **17/17 pass**, docs+parity **170/170 pass**.

| # | Doc claim (README:82 / annex:25 / annex:196) | Code / test evidence at `3717e92` + worktree | Independent observation (t17) |
| :-: | :--- | :--- | :--- |
| 1 | General tier `60` requests per minute, burst 60, refill 1/s | `src/game/httpRateLimit.ts:42` `GENERAL_LIMIT = { capacity: 60, refillPerSecond: 1 }` | probe: `general {"capacity":60,"refillPerSecond":1}`; H1/H2/H8 pass |
| 2 | LLM tier `12` requests per minute, burst 12, refill 0.2/s (one per five seconds) | `httpRateLimit.ts:51` `LLM_LIMIT = { capacity: 12, refillPerSecond: 0.2 }` | probe: `llm {"capacity":12,"refillPerSecond":0.2}`; H4/H12 pass |
| 3 | "the 18 routes that spend a provider call" (was "18 exact routes") | `httpRateLimit.ts:74-93` `LLM_ROUTES`, 18 entries; H11/H15 pin count and route table | probe: `LLM_ROUTES.size 18`; H15 pass |
| 4 | Tier matching canonicalises the path: case-insensitive, optional trailing slash, query/fragment stripped, duplicate slashes collapsed / trailing slashes removed as defence in depth | `httpRateLimit.ts:111-121` `canonicalRoutePath`; `:130-133` `isLlmRoute`; `server.ts:763` uses it | probe: `/API/CHAT → /api/chat`, `/api/chat/ → /api/chat`, `/api/chat?x=1 → /api/chat`, `/api//chat → /api/chat`, all `isLlmRoute true`; H10/H11 origin cases pass |
| 5 | **Absolute-form (t14):** "every spelling Express routes to a paid handler (`/api/chat`, `/API/CHAT`, `/api/chat/`, `/API/CHAT?x=1`) is charged the LLM tier, never the general one" | `httpRateLimit.ts:113` strips optional `^[a-z][a-z0-9+.-]*:\/\/[^/?#]*` (case-insensitive) before the `?`/`#` cut; `:130-133` looks up the canonical form; `server.ts:763` passes the raw `req.originalUrl \|\| req.url`; **H10/H11 absolute-form cases** (`httpRateLimit.test.ts:205-214`, `:246-254`); **H16** raw-socket real-server test (`httpRateLimit.server.test.ts:181-215`) — POST absolute `/api/chat` and `/API/CHAT/?x=1` `{}` → 400 + `RateLimit-Limit: 12`, GET absolute `/api/docs` and `/api/llm-config` → 200 + 60 | probe: `"http://host/api/chat" → "/api/chat" true`; `"HTTP://host/API/CHAT/?x=1" → "/api/chat" true`; `"https://user:pass@host:8443/api/chat?x=1#frag" → "/api/chat" true`; `"http://host/api/docs" → "/api/docs" false`; **t15 round-2 verdict PASS — F-1 closed**; targeted limiter 17/17 pass today (H10, H11, H16 included). Annex universal sentence is therefore **true**. |
| 6 | Duplicate slashes collapsed as defence in depth; non-paid paths stay general (`/api/docs`, `/api/llm-config`, unknown) | `httpRateLimit.ts:111-121`, `:130-133`; `server.ts:763` ternary picks `llmApiBucket` only for a canonical LLM route, else `generalApiBucket` | probe: `/api/docs` false, `/api/llm-config` false, `/api/chat/extra` false; `/api//chat` true (paid path, defensively LLM; Express 404 — same wording nuance as r1 D-2 / t8 V-1, non-blocking, §6) |
| 7 | `MAX_TRACKED_KEYS = 512` hard cap: at the cap, idle entries (no traffic for ten minutes) are swept first, then the least-recently-seen address (ties broken by lexicographic key order) is evicted; the tracked count never exceeds 512; the new address is admitted into a fresh bucket; an existing address's own request never evicts it | `httpRateLimit.ts:67` `export const MAX_TRACKED_KEYS = 512`; `:203-213` `sweepIdle` (strict `>` `RATE_LIMIT_IDLE_MS`); `:216-229` `evictLeastRecentlySeen` (min `lastRefillMs`, tie `bucketKey < victimKey`); `:239-246` new-key branch: sweep → evict until `< 512` → insert fresh; `:279` periodic sweep unchanged; H13/H14 (`httpRateLimit.test.ts:258-297`) | probe: 5,000 distinct active keys at a frozen clock → **max size 512, final 512**; 512 keys then `RATE_LIMIT_IDLE_MS + 1 ms` then a new key → `allowed true, size 1` (sweep-first); H13/H14 pass; t15 re-probe unchanged |
| 8 | Housekeeping sweep at most once a minute and drops keys idle beyond ten minutes; `RATE_LIMIT_IDLE_MS = 10 * 60 * 1000`, `SWEEP_INTERVAL_MS = 60 * 1000` | `httpRateLimit.ts:54`, `:57`, `:203-206`, `:279` | probe prints `RATE_LIMIT_IDLE_MS 600000`; H5/H14 pass |
| 9 | Headers `RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset` on admitted responses; refusal `429` + `Retry-After` + `{"error":"Too many requests.","retryAfterSeconds":N}`; limiter before body parsing | `server.ts:755-776` (headers `:765-767`, 429 `:768-774`), `app.use(express.json)` at `:778` immediately after | re-read `server.ts:755-780` at 20:25Z; unchanged by t14 |
| 10 | Default bind `127.0.0.1`; `HOST=0.0.0.0` warning; `POST /api/llm-config` loopback-only with `LLM_CONFIG_LOOPBACK_ONLY` 403; `GET` open; `trust proxy` never enabled | `server.ts:48`, `:842-851` `requireLocalLlmConfig`, comment at `:750` only; no `app.set(` | re-read `server.ts:838-852`; grep: `trust proxy` occurs only in the comment at `:750` |

All ten sampled claims **match the current code**; the two the task names specifically — the **absolute-form** claim (row 5) and the **512 cap** claim (row 7) — were re-derived from code and re-probed independently above.

---

## 4. Hashes — current bytes judged, unchanged since t12

| File | sha256 (20:24Z, re-checked after gates at 20:25:11Z: OK) | Note |
| :--- | :--- | :--- |
| `README.md` | `9e3043c347529d6e55dd5bdf32c040ece118a505e97a902054169885efbd51ad` | the t7 edit; equals the hash recorded in `07-verification-report.md` §2 (the bytes t12 reviewed) and in t13's snapshot — **unchanged** |
| `docs/ai-architecture-multi-llm-and-testing.md` | `e35f964598cd6907c9767d76120f18c0154a58a79692d9cb6e4e1e83a843aa8b` | the t7 edit; equals the hash in `07-verification-report.md` §2 and t13's snapshot — **unchanged** |
| `docs/reviews/improvement-sprint-3/impl-docs.md` | `e829b4b4d3b6590aa8dcdff8831a9111a54d42071475f6543996ec00b8bb82b9` | the DOCS log; unchanged |
| `src/game/httpRateLimit.ts` | `ffcf31fa40a0e2a78f65aae88686c5deb327c8529b45f9a6c7e307e09dcfa72f` | t14 version (absolute-form strip at `:113`); this is what the re-bound docs are checked against |
| `src/game/httpRateLimit.test.ts` | `b975cfaff1fcb5af2ebf128d7a9db89275fe82960496cccf104248dcdac20612` | t14 (H10/H11 absolute cases) |
| `src/game/httpRateLimit.server.test.ts` | `b73c0d2971bf8f54f238adf47123652773e199921148c23f96954ecc3fb15e4b` | t14 (H16) |
| `server.ts` | `223febbe979250c620920f04fb55b8dd7ae5939b567df1e1060791da8306eb7b` | t4 version; unchanged since (t14 did not touch it) |
| `docs/reviews/improvement-sprint-3/review-docs-r1.md` | `f3212f46e33ba10ccec715188229c1a484744e7952312e00c46457073d5eea33` | t12 report (superseded for binding, retained) |
| `docs/reviews/improvement-sprint-3/review-security-r2.md` | `973041dc4dbcdda5568902051b85f03d150c4bc29aed3188b6737a9ce9dbb06d` | t15 report (F-1 closed) |

**Why "unchanged since t12":** t12 itself did not print file hashes, but the bytes it reviewed are the ones recorded in `07-verification-report.md` §2 (README `9e3043c3…`, annex `e35f9645…`, impl-docs `e829b4b4…`) and re-recorded by t13; the hashes now are identical. `git diff 668326c..HEAD -- README.md docs/ai-architecture-multi-llm-and-testing.md` is empty, and the only non-committed diff for the two docs is t7's `1 1` line change each — so t14 (which changed only `httpRateLimit.ts`, its two test files and `impl-security.md` §7) could not and did not alter the docs. The staleness was therefore purely procedural (workspace hash changed by t14's limiter files).

---

## 5. Gates re-run (t17, 20:24:57–20:25:11Z, HEAD `3717e92` + worktree)

Logs: `/tmp/review-docs-r2/{lint,test,build}.log`.

| Gate | Command | Exit | Observed |
| :--- | :--- | :---: | :--- |
| Typecheck | `npm run lint` | **0** | `tsc --noEmit`, no diagnostics |
| Unit suite | `npm test` | **0** | `ℹ tests 1892` · `pass 1892` · `fail 0` · `cancelled 0` · `skipped 0` · `todo 0` · `duration_ms 11023.15` — **1892/1892**, matching the stable-tree expectation |
| Production build | `npm run build` | **0** | `✓ 202 modules transformed`; `dist/assets/index-0-73upiG.css 136.45 kB`; `dist/assets/index-fc5fF3bp.js 3,048.25 kB` (gzip 860.36 kB); `✓ built in 858ms`; only the pre-existing >500 kB chunk advisory |
| Targeted (limiter) | `./node_modules/.bin/tsx --test src/game/httpRateLimit.test.ts src/game/httpRateLimit.server.test.ts` | 0 | `tests 17 · pass 17 · fail 0` (H1–H16 + `clientAddress`, 6.37 s) |
| Targeted (docs+parity, read-only) | `./node_modules/.bin/tsx --test src/game/docs.test.ts src/game/docParityRegistry.test.ts` | 0 | `tests 170 · pass 170 · fail 0` (0.45 s) |

- **HEAD** before and after: `3717e928c7a7d0da2d77abfa70edb79081edd2f1` (unchanged; no commits by this review).
- **Snapshot stability:** `shasum -a 256 -c` over the nine files in §4 before vs after the gates → all **OK**; the limiter/docs bytes did not move under the review.
- **External edits noted (not ours, no gate impact):** while the gates ran, two screenshot PNGs in the worktree were externally modified — `docs/screenshots/office-docket-ledger-wave34.png` (mtime 21:20 local) and `docs/screenshots/office-outcomes-wave38.png` (mtime 21:24 local) — consistent with the still-active external E2E runner; plus `.agent-teams/**` runtime state and three untracked external `docs/plans/living-arena/41-43` files. None of these is a DOCS path under review or a product file covered by this verdict; all gates above are green on the tree including that external dirt.

---

## 6. Observations (non-blocking; carried from t12/t8, not reopened as findings)

- **N-1 — absolute-form spelling is not named literally in README/annex.** README says tier matching "follows the server's route matching…", and the annex says "every spelling Express routes to a paid handler … is charged the LLM tier, never the general one". With t14 in the tree both are true (probed: `http://host/api/chat` → `/api/chat`, LLM; `http://host/api/docs` → general). Neither doc claims its example list is exhaustive. No edit required.
- **N-2 — V-1 / D-2 wording nuance (unchanged):** "every other `/api/*` path stays on the general tier" vs duplicate-slash spellings of paid routes (`/api//chat`) being classified LLM defensively at 404 (stricter). Both docs state duplicate slashes are collapsed as defence in depth and that only spellings Express routes to a paid handler are LLM; the absolute "every other" is slightly stronger than the code for unreachable 404 spellings. No security impact; r1/t8 already recorded this as low/non-blocking; no edit this iteration.
- **N-3 — binding dependency on t14:** this PASS binds the docs **with t14 present in the same working tree** (both are uncommitted). Commit them together; if t14 is ever reverted, re-review the annex's universal sentence (same note as t12 §7 and t13 §8.1).
- **N-4 — deferred parity/guide hand-off:** unchanged and intentionally not done (Contract §5.3; `impl-docs.md` §4). The existing `http-admission-limits` row still holds; a future row pinning canonical/512 facts is a next-iteration item.

---

## 7. Disposition

- **DOCS (t7): PASS on the current bytes.** The two edited passages describe the shipped SV-F1/SV-F2 behaviour truthfully, **now including the t14 absolute-form canonicalisation**; scope is narrow (two doc lines + the log); no guide/parity/`DOCUMENTATION.md` edits; all gates green with the tree stable.
- **Binding:** this report **binds the current revision** (`HEAD 3717e92` + uncommitted worktree edits; docs hashes README `9e3043c3…`, annex `e35f9645…`) **and supersedes `review-docs-r1.md` (t12) for binding purposes.** t12's PASS is retained as history; no finding from it is reopened, and its D-1 (annex universality vs absolute-form) is now satisfied in the reviewed tree rather than merely anticipated.
- **No findings; no DOCS repair task needed.** Only this file was written by t17; product code, tests, docs and config were read-only; no commits, resets or stashes.
