# 09 — Integration & Sign-off: Sprint 2 (census, *damnatio memoriae*, HTTP hardening, docs truth)

> **Task:** t12 (integration) · **Author:** design-architect · **Date:** 2026-12-13
> **Contracts:** `00-sprint-contracts.md` §1–§9; design input `01-census-spec.md`.
> **Tree:** `git log -1` = **`d6a205c`** + the sprint's uncommitted product set. HEAD unchanged; no commit, reset or stash was made by this task.
> **Verdict: PASS — the tree is shippable for the contracted (loopback) deployment.** Ten-line summary in §11.
> **Independence:** I wrote the contracts (t2) and reviewed none of the code. Every product byte cited below was read on the current tree; every gate was re-run this round.

---

## 0. Sign-off at a glance

| Item | What ships | Review | Final verdict |
| :--- | :--- | :--- | :--- |
| **A — Census** (`O2`) | one top-level `census`, five-cycle lustrum, three declarations, uncapped 5 % *tributum* + 15 DA *capitis* poll, delayed deterministic audit, rank class gates, Polity → Offices docket + Rite | t8 systems r1 **PASS**, re-bound by t18 systems r2 **PASS** | **SHIP** |
| **B — *Damnatio memoriae*** (`O6`) | office-gated 150 DA strike, erasure + lacuna, Witness Chain record, deterministic +4-cycle exposure / State Control shield, Polity → Chronicle section + Rite | t8 PASS, t18 PASS | **SHIP** |
| **C — HTTP hardening** (`RT-4`) | loopback bind + `HOST` override, two-tier per-IP token bucket with headers/429, loopback-only `POST /api/llm-config` (403) | t9 server r1 **PASS** (F1 medium, F2 low open) | **SHIP for loopback**; F1/F2 before LAN advertising |
| **D — Docs truth** | census/finance/lore/gameplay/annex/README/DOCUMENTATION rows + 4 parity rows | t11 docs r1 **needs_revision** (F1–F4) → t15 repaired → t16 docs r2 **PASS** | **SHIP** |
| **E — UI repair** | `CENSUS_FINE_CAP` interpolated in the audit sentence and rite line | t10 UI r1 **PASS**; t13 repaired O1 → t14 UI r2 **PASS** | **SHIP** |

**On the review gate (read this before the tables).** `t8`, `t9` and `t10` returned PASS directly. `t11` (docs round 1) returned **needs_revision** with one medium finding (a historical error about the class numbering) and three low findings. The captain created the repair round **t15**, which closed F1–F4, and **t16** re-reviewed the repair as **PASS**. The earlier round is therefore *closed on the record, not papered over*: §5 lists F1–F4 with their closure evidence. There is **no open needs_revision or reject** on any lens at the current revision; t14 (UI r2) and t18 (systems r2) exist because the earlier verdicts were formed while the workspace was still being written, and they re-bind the passes to the current bytes. Integration proceeds on that basis.

---

## 1. Method and current bytes

- Read: the contracts, `01-census-spec.md`, all five impl logs, the verifier's `07-verification-report.md` (including the t17 addendum), and all seven review reports (`review-systems-r1/r2`, `review-server-r1`, `review-ui-r1/r2`, `review-docs-r1/r2`).
- Read on the current tree (not from the logs): `src/game/{censusEngine,damnatioEngine,httpRateLimit}.ts`, the five modified production files' diffs, `src/components/PolityView.tsx` (census/damnatio sections), `src/App.tsx` (rite wiring), `server.ts` (bind/limiter/403), the four served guides, `README.md`, `DOCUMENTATION.md`, `docParityRegistry.ts` + test, and the new tests.
- Re-ran every gate and the live HTTP probes this round (§4, §6.1).
- **Byte attribution:** all census/*damnatio* engine files are stamped 02:28:29–02:32:36; the repair rounds touched only UI (03:48:08) and docs/parity (03:08–03:48:43); the SERVER files are 02:34–02:35. Nothing moved under another owner after its review (t18 §2 re-proves the systems side; t14/t16/t17 prove the UI/docs side).

---

## 2. Per-item player-visible before / after

### 2.1 Census (`O2`) — "the number you declare is the hinge between tax and rank"

| # | Before (HEAD `d6a205c`) | After (current bytes) | Anchors |
| :-- | :--- | :--- | :--- |
| A1 State | no `census` field; nothing to repair | one optional top-level `CensusRecord` `{lastCensusCycle, censusClass, peakClass, declaredWealth, assessedWealth, heat}`; absent → the "never censused" default; class/heat clamped; old saves keep seat and stage | `types.ts:2049`, `:2307`; `saveSystem.ts:1109`, `:1118-1129`; `saveSystem.test.ts:1396-1459` |
| A2 Cadence | no census anywhere (`git show HEAD:src/components/PolityView.tsx \| grep -c census` → **0**) | a *lustrum* every **5 cycles** from cycle 5; the docket is open for the due cycle; an ignored docket closes **honestly** on the leaving advance ("silence is an honest declaration"), stamped to the scheduled cycle | `censusEngine.ts:43`, `:145-154`, `:415-431`; `censusEngine.test.ts:147` (T1) |
| A3 Assessment | — | the Chancery reads the **household**: purse + Σ appraised slaves + 200/beast + 300/plant + 200/active route − personal debt, floored; the **state fiscus and Dominance are excluded**; worked example assesses **2,964 DA** | `censusEngine.ts:99-121`; T2 `:171`; guide `gameplay:115` |
| A4 Declarations & tax | — | honest = assessed, low = 60 %, high = 150 %; **5 % uncapped** on the declared sum, **15 DA *capitis* poll** at class 0, purse floor, debt only on a proud over-declaration; heat −10 then low `+40` / high `+17` on the worked example; `+2` Dominance once per new peak class | `censusEngine.ts:190-225`, `:257-310`; `financeEngine.ts:44`; T3–T6, T12; `gameplay:121-123` |
| A5 The audit | — | a doubtful filing (heat ≥ 50) is audited **strictly one cycle later**, never in the filing cycle: fine `min(200, ½×|assessed−declared|)`, **+8** suspicion, one class struck, a rank-6/7 seat vacated to `civis`; **unlocks, stage, applications and authority grants are frozen**; briefing + Chronicle + *Culturae* `Exemplum Infamiae` | `censusEngine.ts:340-408`; T7 `:261`, T8 `:301`; guide `gameplay:131-137` |
| A6 Office gates | offices gated only by fee/dominance/laws/missions/stats | ranks 4–5 need class 2, 6 → 3, 7 → 4; ranks 0–3 never gated; **never-censused campaigns grandfathered**; the refusal names the class and the remedy, and a vacated seat cannot be re-assumed for 50 DA | `censusEngine.ts:439-454`; `polityEngine.ts:1388`, `:1472`; `polityEngine.test.ts:543-635` |
| A7 Player surface | Polity → Offices opened on the art strip and grid; the audit was invisible | full-width **"The Lustrum"** panel above the grid: "The Chancery reads N DA", three real buttons each with declared value · Latin class · *tributum* · debt line · projected audit verdict, a fixed one-cycle-audit sentence, word-only heat, and a standing line when closed; the choice is sworn through the existing **Rite of Consequence** (engine lines, one-shot confirm, Esc inert) | `PolityView.tsx:2489-2600` (`aria-describedby` at `:2551`, sentence `:2593`); `App.tsx:2430-2460`; browser-observed by t10/t14 |
| A8 Codex | no census in the guides | rules in `gameplay` §II, money in `finance` §I.4 (single owner of the rate/poll/ladder), canon in `lore` (censorship abolished, *Censura Perpetua* coinage, the delayed audit labelled Chancery-not-Roman, Latin ordinals Rome's / stored index ours) | `gameplay:113-140`; `finance:76-84`; `lore:56-74` |

**Player-visible change in one line:** every fifth cycle the player is priced against their own assets on a visible docket, chooses between a smaller bill and a higher class, and a fraudulent choice returns one cycle later as a fine, a suspicion mark and a struck class or seat — while the office ladder now demands a class the player can see and can lose.

### 2.2 *Damnatio memoriae* (`O6`) — "the archive forgets, the chain does not"

| # | Before | After | Anchors |
| :-- | :--- | :--- | :--- |
| B1 The act | no way to touch the public record; no `damnatio` state | current **Archivist / Custos Umbrae / Imperator** may strike a rival faction leader's name for **150 DA** (purse → fiscus, a transfer), **once per cycle**; a temporary authority grant does not qualify | `damnatioEngine.ts:72-94`, `:143-233`; D1–D3 |
| B2 Immediate effect | — | target `influence −25` (the actually removed points are stored), `oppositionPower −6`, ethics `−8`, shadow `+3`, ethical debt `+1`; **no deed and no Notoriety at the strike** — the temptation is real | `damnatioEngine.ts:167-231`; D4, D5; probe §6.2 |
| B3 Erasure vs retention | — | up to **3** Chronicle entries naming the target are removed newest-first and replaced by one **lacuna**; the **Witness Chain** keeps name, title, faction, cycle, erased ids, the influence actually removed, a deterministic `witness:<cycle>:<faction>:<ids>` seal and the reckoning cycle | `damnatioEngine.ts:116-131`, `:155-200`; D6 `:143`, D7 `:171` |
| B4 Risk | — | **4 cycles** later, unless **State Control ≥ 70** sealed it at the strike: standing and Opposition return, **+12 suspicion**, **−4 Dominance**, and the act becomes a permanent `zersetzung` deed (*Zersetzer*) with a Chronicle row; idempotent and ending-guarded | `damnatioEngine.ts:236-311`; D8 `:194`, D9 `:222`, D10, D12 |
| B5 Player surface | Polity → Chronicle was a read-only list | **"The Archive's Sanction"** section above the list: every rival leader with standing and a strike button (disabled with the first engine reason as visible text), the 150 DA cost and the exposure sentence in words, and a strike ledger showing **sealed / shielded / exposed**; confirmed through the existing Rite with an engine-derived preview of what is erased, what the chain retains and the standing/ Opposition fall | `PolityView.tsx:5222` (section), `:5263` (strike), `:5286+` (strike ledger); `App.tsx:2466-2513`; browser-observed by t10 |
| B6 Codex | no *damnatio* in the guides | rules in `gameplay` §II (costs, effects, erasure, exposure, shield, "not *damnatio ad bestias*", the world keeps the name); canon in `lore` (Senate sanction, Witness Chain, the four-cycle delay as ours) | `gameplay:145-157`; `lore:70-74` |

**Player-visible change in one line:** the sovereign can now use the archive as a weapon — buying a rival's public standing away for 150 DA and a lacuna in the Chronicle — with the certainty that four cycles later, unless the state is total, the chain surfaces the erasure and brands them for it.

### 2.3 HTTP hardening (`RT-4`) — "the paid API is not on the network by accident"

| # | Before (HEAD `d6a205c`) | After | Anchors |
| :-- | :--- | :--- | :--- |
| C1 Bind | `app.listen(PORT, '0.0.0.0')` — every interface, paid LLM routes reachable from the LAN, banner advertised `0.0.0.0` | default **`127.0.0.1`**; `HOST=0.0.0.0` is the documented opt-in and prints a `[security]` warning naming what is still enforced | `server.ts:44`, `:2569-2575`; README:65; live probe §6.1 |
| C2 Limiter | nothing: `express.json` was the only guard, no auth/limit/origin | every `/api/*` request is metered **before body parsing** by a pure deterministic per-IP token bucket: general **60/min** (burst 60, 1/s), the **18 provider-spending routes 12/min** (burst 12, 0.2/s); `RateLimit-Limit/-Remaining/-Reset` on every response; 429 with `Retry-After` and `{"error":"Too many requests.","retryAfterSeconds":N}`; real socket address, `X-Forwarded-For` ignored; idle keys dropped after 10 min | `server.ts:702-722`; `httpRateLimit.ts:42,51,54,89,200`; H1–H9 `httpRateLimit.test.ts`; README:66; annex:25 |
| C3 Registry | `POST /api/llm-config` mutated process-global provider state for **anyone** who could reach the port | **loopback-only** (`403` with `code: LLM_CONFIG_LOOPBACK_ONLY`); `LLM_CONFIG_ALLOW_REMOTE=1` is the env escape hatch and does not lift the limiter; `GET` stays open and returns metadata + redacted health, never keys | `server.ts:786-800`; README:67; annex:185; live probe §6.1 |
| C4 Non-breakage | — | dev server, SPA/Vite, `/api/docs`, the 19 `/api` POST routes (count unchanged), the API 404/error handler and the E2E AppDriver all unchanged behaviourally; route bodies untouched | `server.ts` diff is bind + limiter + guard only; `git show HEAD:server.ts \| grep -c "app.post('/api"` = 19 = current |

**Player-visible change in one line:** the game still boots at `http://127.0.0.1:3000` for the local player, but a LAN device no longer silently gets a free proxy on the operator's API keys, a flood is answered `429` with headers, and the provider registry can only be changed from the machine itself.

### 2.4 Documentation truth

| Surface | Shipped | Verified |
| :--- | :--- | :--- |
| `docs/gameplay-complete-guide.md` §II | *The Census Lustrum* and *Damnatio Memoriae* rules; worked numbers 2,964 / 148 / 89 / 222; rank gates; audit; exposure | parity row `census-office-class-gates`, `damnatio-cost-and-exposure`; docs reviewer re-derived the numbers |
| `docs/finance-engine.md` §I.4 | the *tributum* once: 5 % uncapped, 15 DA *capitis*, floor, over-declaration → debt; explicitly **not** the §A.7 tax; fine vs transfer distinction | parity row `census-tributum-and-classes` |
| `docs/lore-doctrine-and-culture.md` | abolished censorship, *Censura Perpetua* as coinage, *lustrum* as rite/period, Latin ordinals Rome's / stored index ours, *damnatio* canon + Witness Chain | t16 re-read line by line; no "inverted numbering" claim remains |
| `README.md` + `docs/ai-architecture-multi-llm-and-testing.md` | loopback bind + `HOST`, both tiers, headers, 429/403 bodies, proxy limitation, "a limiter, not authentication" | parity row `http-admission-limits`; live probes match |
| `DOCUMENTATION.md` | four directory rows + the §IV pinned-tuple sentence | directory/H1 suite green (34/34) |

No claim in the changed guides contradicts the shipped code. The docs review's one redundancy note (gameplay:127 repeats "the richest") is cosmetic and recorded in §5.

---

## 3. Cross-surface coherence (one row per mechanic, four surfaces each)

| Mechanic | Engine (owner) | UI | Codex | Parity row | Coherent? |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Census cadence & assessment | `censusEngine.ts:43,99-121,145-154` | docket "The Chancery reads N DA", due/closed states `PolityView.tsx:2489-2600` | `gameplay:113-125`, `finance:76-84` | `census-tributum-and-classes`, `census-office-class-gates` | **Yes** |
| Census fraud & audit | `censusEngine.ts:190-225,340-408`; `financeEngine.ts:44`; `polityEngine.ts:1388,1472` | three professio cards + projected audit verdict + Rite confirmation; standing word only | `gameplay:121-140`, `finance:80-84` | both census rows | **Yes** — the 2,964 → 148/89/222 table matches the engine probe in `impl-docs.md` §5 |
| *Damnatio* strike & exposure | `damnatioEngine.ts:72-311` | Chronicle section + strike ledger + Rite preview `PolityView.tsx:5222`/`:5263`/`:5286+`, `App.tsx:2466-2513` | `gameplay:145-157`, `lore:70-74` | `damnatio-cost-and-exposure` | **Yes** — wording says "Opposition rises by 6 again", matching the engine's flat restore rather than claiming a byte-exact restoration |
| Bind / limiter / registry | `server.ts:44,702-722,786-800,2569`; `httpRateLimit.ts` | none (operator surface) | `README:59-67`, annex:25,185,196 | `http-admission-limits` | **Yes in the text**; the alias-tier gap is an engine finding (F1, §5), not a doc contradiction — see §5 |

---

## 4. Reviews and gates

### 4.1 Reviews (all on the current revision or re-bound to it)

| Review | Report | Verdict | Binding status |
| :--- | :--- | :--- | :--- |
| t8 systems r1 | `review-systems-r1.md` | **pass** | superseded for binding purposes by t18 |
| t9 server r1 | `review-server-r1.md` | **pass** (F1 medium, F2 low open) | binds current server bytes (02:34–02:35) |
| t10 UI r1 | `review-ui-r1.md` | **pass** | t13 repaired O1; t14 re-binds |
| t11 docs r1 | `review-docs-r1.md` | **needs_revision** (F1–F4) | **closed**: t15 repaired, t16 **pass** |
| t14 UI r2 | `review-ui-r2.md` | **pass** | binds current UI bytes |
| t16 docs r2 | `review-docs-r2.md` | **pass** | binds current docs bytes |
| t18 systems r2 | `review-systems-r2.md` | **pass** | binds current engine bytes; supersedes t8 |

### 4.2 Final gate table (run by me on this tree, in this order)

| # | Gate | Command | Result |
| :--: | :--- | :--- | :--- |
| G1 | Typecheck | `npm run lint` | **exit 0**, no diagnostics |
| G2 | Unit suite | `npm test` | **958 / 958 pass, 0 fail** (~3.4 s) — 911 baseline + 47 new (33 systems, 10 limiter, 4 parity) |
| G3 | Production build | `npm run build` | **exit 0**, built in 458 ms (only the pre-existing chunk-size advisory) |
| G4 | Docs + parity | `tsx --test src/game/docs.test.ts src/game/docParityRegistry.test.ts` | **34 / 34 pass** |
| G5 | Bind | `PORT=3041 npm run dev` → `lsof` | **`127.0.0.1:3041`**; `GET /api/llm-config` → 200 |
| G6 | Override + registry lock | `HOST=0.0.0.0 PORT=3042 npm run dev` | LISTEN `*:3042` + `[security]` banner; **LAN POST → 403** `{"error":"The LLM registry may only be changed from the local machine.","code":"LLM_CONFIG_LOOPBACK_ONLY"}`; LAN POST + `X-Forwarded-For: 127.0.0.1` → **403**; loopback POST → **200** |
| G7 | Throttle + headers | 70 rapid `GET /api/llm-config` on 3041 | **59×200 / 11×429**; 429 carries `RateLimit-Limit: 60`, `RateLimit-Remaining: 0`, `RateLimit-Reset: 1`, `Retry-After: 1` |
| G8 | E2E | `node tests/e2e/run-e2e.mjs --tier=1 --swiftshader` | **80 / 80 passed, 0 failed (1,517 s)** — baseline_interaction 34/34, r1 17/17, r2_world 19/19, r2_citadel 8/8, r3 2/2, including live `T1-F16-05` (`GET /api/llm-config` 200). First fully green tier-1 run of the sprint (earlier runs: 74/80 via t4, 79/80 via t17 — all failures were WebGL frame-diff / CDP flakes, none API) |
| G9 | Tree audit | see §7 | **HEAD `d6a205c`**, no stash, no commit, 30 porcelain paths, all attributable |

Probe servers were stopped (`lsof` free on 3041/3042); probes wrote only to `/tmp`; the E2E JSON went to `/tmp`.

---

## 5. Open defects, carry-overs and process notes (none blocking)

| ID | Severity | Where | Status / consequence |
| :-- | :---: | :--- | :--- |
| **SV-F1** | **medium** | `server.ts:702-708` + `httpRateLimit.ts:89` | Express is case-insensitive/non-strict: `POST /API/CHAT` or `/api/chat/` reaches the LLM handler but is charged to the general 60/min bucket, a 5× relaxation of the LLM tier for an admitted caller (only reachable after `HOST=0.0.0.0`). Not a bypass of the general limit and not reachable on the default loopback bind. **Fix before advertising LAN play** (normalize the path or set strict/case-sensitive routing; add a server-level alias test). |
| SV-F2 | low | `httpRateLimit.ts:60`, `:200` | `MAX_TRACKED_KEYS = 512` is a sweep trigger, not a hard cap; an active flood of distinct addresses can exceed 512 within the 10-minute window. Loopback has one or two keys; close with a hard cap alongside F1. |
| R1-1 | low | `censusEngine.ts:230-236` | `censusDocket.currentClass` returns `0`, not `null`, for a *loaded* never-censused save (the normalizer always materialises the record). UI compensates (`PolityView.tsx:2537/2539`), so no player-visible error; contract field semantics inconsistent between fresh and loaded campaigns. |
| R1-2 | low | `censusEngine.ts:28` ↔ `polityEngine.ts:2` | Circular module import, safe under ESM function hoisting (lint/tests/build/E2E green). Fragility note. |
| R1-3 | low | contract §1.5 vs `censusEngine.ts:210` | Contract heat-prose erratum: code implements `max(0, heat − 10)`, the only form that matches the contract's own worked numbers. Also §2.5 of the contract wrongly lists `polityEngine.ts` as "never edited" (the census gate edits two sites, as §1.7 requires). **Contract text, not product.** |
| UI-O2 | low | `PolityView.tsx` | The UI compares `option.heatAfter` with the engine's exported `CENSUS_AUDIT_THRESHOLD` rather than an engine "wouldAudit" helper; contract-consistent, no duplicated number. |
| UI-O4/O6 | low | `PolityView.tsx` | A disabled strike reason is visible text but not `aria-describedby`-associated; the heat-only audit verdict cannot know an ended campaign (unreachable through the UI). |
| DOCS-N1/N2 | cosmetic | `gameplay:127`; `lore:70` | One redundant "richest" clause; the *Concilium Integritatis* attribution is in-world fiction with no engine consumer. No change requested. |
| VER-D4 | process | task scopes | Several task-level `inScope` enumerations omitted owner files the contracts required (`README.md`, impl logs, gameplay/finance during the docs repair). The files are contract-owned and correct; the captain should reconcile the task templates. |
| VER-D5 | info | `.agent-teams/lex-improvement-council/team.json` | Shows as deleted; the AgentTeams runtime archived the retired team at 02:11 (before the sprint). Team state, not product. |
| VER-D6 | env | E2E | WebGL frame-diff flakes affected earlier runs (t4: 6, t17: 1); **this round's run was 80/80**, so the flakes are not deterministic on this machine. No maintained per-machine baseline exists. |
| SPEND | info | review-server-r1 §6.4 | The server reviewer disclosed that three `POST /api/audience` probes may have exercised the configured provider while proving F1; no automated test or impl probe called a provider, and no key material was printed. Recorded for spend accounting. |

**Repair-round record (not open):** docs F1 (historical claim that the Latin numbering is inverted — corrected in three guides), F2 (`CENSUS_AUDIT_SUSPICION` now asserted by the parity row), F3 (*damnatio memoriae* labelled as the modern name for a Roman practice), F4 (annex states the sweep mechanism verbatim). UI O1 (hard-coded 200 DA fine cap → `CENSUS_FINE_CAP` interpolation in `PolityView.tsx:2597` and `App.tsx:2439`). All closed and re-reviewed (t14, t16).

---

## 6. Independent integration probes (this round)

### 6.1 HTTP (live, final bytes)

```text
PORT=3041  lsof → 127.0.0.1:3041      GET /api/llm-config → 200
70 rapid GET → 59×200 / 11×429        429 headers: RateLimit-Limit 60, Remaining 0, Reset 1, Retry-After 1
HOST=0.0.0.0 PORT=3042  lsof → *:3042  banner: [security] HOST=0.0.0.0 exposes /api/* to other machines; …
LAN POST /api/llm-config → 403 {"error":"The LLM registry may only be changed from the local machine.","code":"LLM_CONFIG_LOOPBACK_ONLY"}
LAN POST + X-Forwarded-For: 127.0.0.1 → 403      loopback POST → 200
```

### 6.2 Mechanics (t18's independent probe, run on these same engine bytes — mtimes unchanged since)

```text
=== AUDIT FREEZE ===  class 3→2 · seat custos_umbrae→civis · unlocks identical · stage hegemon/hegemon/hegemon · gate refuses re-assumption
=== DAMNATIO ===      purse 900→750 · fiscus +150 · influence 78→53 · 0 deeds at strike · erased p1,p2 (p3 kept) · hash witness:7:geneva_coalition:p1,p2
                      exposure at 11 → exposed, influence restored, +12 suspicion, −4 dominance, 1 zersetzung, idempotent
```

The UI's copy was observed in a real browser by t10 and again by t14 after the O1 repair (docket text byte-identical, rite line renders "up to 200 DA", gating reasons visible, 0 console errors).

---

## 7. Tree audit and path attribution

- **HEAD:** `git log -1` = `d6a205c` — unchanged by the sprint. `git stash list` = empty. No commits, resets, stashes or branch operations.
- **Pre-existing work:** the pre-sprint aether/grid work (flagged as uncommitted in `00-recon-map.md` §0.2) is **committed in `d6a205c`** and untouched by sprint 2 (`git diff -- src/game/aetherCycle.ts …` empty; `src/game/aetherCycle.ts` is tracked at HEAD). The sprint-1 reports under `docs/reviews/improvement-sprint/` are unmodified.
- **The one non-product dirty path:** `.agent-teams/lex-improvement-council/team.json` deleted by the AgentTeams runtime (archive copy at `.agent-teams/archive/…`, 02:11). Not product code; pre-existing team state.
- **Every sprint path is attributable** (30 porcelain entries, one of which is the untracked report directory):

| Path(s) | Owner | Content |
| :--- | :--- | :--- |
| `src/game/types.ts` (+53), `saveSystem.ts` (+46), `financeEngine.ts` (+24), `polityEngine.ts` (+12), `strategyEngine.ts` (+7/−1), `censusEngine.ts` (new 454), `damnatioEngine.ts` (new 325), and the five touched/new engine test files | **t3** | census + *damnatio* |
| `server.ts` (+65/−3), `src/game/httpRateLimit.ts` (new 215) + test (new 204) | **t4** | HTTP hardening |
| `src/App.tsx` (+92), `src/components/PolityView.tsx` (+274/−15) | **t5**, then **t13** (2 imports + 2 same-line string rewrites) | census docket, *damnatio* section, rites |
| `docs/gameplay-complete-guide.md` (+47/−1), `docs/finance-engine.md` (+13/−1), `docs/lore-doctrine-and-culture.md` (+10), `docs/ai-architecture-multi-llm-and-testing.md` (+4/−2), `README.md` (+10/−1), `DOCUMENTATION.md` (+5/−5), `src/game/docParityRegistry.ts` (+45) + test (+60/−1) | **t6**, then **t15** (F1–F4 clauses + 2 parity assertions) | Codex truth + parity |
| `docs/reviews/improvement-sprint-2/**` | t1–t18 | contracts, spec, five impl logs, verification report, seven reviews, this report |
| `.agent-teams/**` | runtime | pre-existing team state |

- **No new dependency:** `git diff -- package.json package-lock.json` empty.
- **No out-of-scope product edit:** `git diff --name-only` contains no `tests/e2e/**`, `index.html`, `vite.config.ts`, `.env.example`, `progressionGuide.ts`, `actionGating.ts`, `deedsEngine.ts`, `culturaeEngine.ts`, `slaveEconomyEngine.ts`, `raceEngine.ts` or any annona module.
- **Tests were not weakened:** the only removed line in any `src/game/*.test.ts` is one import statement replaced by a larger import block in `docParityRegistry.test.ts`; no assertion was removed, no `.skip`/`.only`/`todo` added, and the suite grew from 911 to 958.
- **Deferred work stayed deferred:** no race seed, no annona, no save/alignment clamp pass, no new screen/theater/route, no `censor` office, no second economy, no amendment right, no permanent *damnatio*, no session auth/CORS/TLS/spend logging (§8).

---

## 8. Deferred items and why (unchanged by this sprint)

| Deferred | Reason (contract) |
| :--- | :--- |
| Paid amendment of a *professio* | Captain ruling 3: a declaration is a declaration; the docket + Rite handles misclicks. Post-playtest idea. |
| Census cadence in the objectives panel / `getGuidedNextStep` | Pinned by the demo-walkthrough tests; separate change. |
| *Damnatio* of a dead predecessor | Needs a canon decision on which predecessor is named; the rival path ships first. |
| Session-token auth, CORS, TLS, per-call LLM spend logging | Cross-cutting server work with no testable acceptance this sprint (RT-4 partial). |
| New census screen, `censor` office, Senate/*lectio*, equestrian grade, conscription, land register, per-cycle wealth tax, RNG audit | Contract cut lines: no new screen/office/second economy/union member; the audit must stay deterministic. |
| Sprint-1 carry-overs: RT-3 race seed, O1 annona, RT-5/6 clamps, 04-F4 favors, 03-F3 arena note, 03-F9 tour | Not contracted for sprint 2; none was implemented or half-implemented. |

---

## 9. Residual risks

1. **LAN mode is only as safe as its weakest tier (SV-F1).** Until the alias normalization lands, an admitted LAN caller can reach a provider-spending handler under the general 60/min bucket. The docs do not advertise safety ("a limiter, not authentication"), but the annex's "18 exact routes" sentence is precise about the classifier, not about protection.
2. **The limiter is in-memory and is not authentication.** Buckets reset on restart; behind a proxy all clients share one bucket (degraded, not bypassed); a same-host proxy would also pass the loopback registry guard (review-server-r1 §11.4).
3. **Copy is only partly test-pinned.** Numbers are parity-pinned; the census audit sentence and the *damnatio* preview text are verified by browser probes (t10/t14), not by the repo suite. A future wording edit could drift without a test.
4. **Economy balance is unplayed.** 5 % uncapped per lustrum, the 150 DA strike, the heat curve and the +4 exposure are contract-justified but have no long-campaign telemetry; the census "watched" UI path was observed by the UI reviewer (t10, seeded heat-40 save) and by t5, but not re-observed by the verifier, and "marked" (heat ≥ 75) has only engine coverage.
5. **E2E stability.** This run was 80/80, but earlier runs lost 1–6 WebGL/CDP cases; without a maintained per-machine baseline the E2E gate remains noisy for future sprints.
6. **Contract errata remain in `00-sprint-contracts.md`** (§1.5 heat prose, §2.5 "polityEngine never edited"). Harmless to the code but confusing to a future reader.

---

## 10. Next-sprint recommendations (max 5, ordered by leverage)

1. **Close SV-F1 + SV-F2 before any LAN advertising.** Normalize the request path (lowercase, strip trailing slashes) or set strict/case-sensitive routing; add a hard cap to the bucket map and a server-level alias test. Small, and it is the difference between a limiter and a limiter with a known hole.
2. **Fix the contract errata and the two small engine semantics** (census `currentClass = null` when `lastCensusCycle === 0`; break the `censusEngine ↔ polityEngine` import cycle). Documentation-only for the errata; the semantics change is two lines plus a test.
3. **Pin the new player-facing copy** (census audit sentence, *damnatio* preview lines, the interpolated cap) with a lightweight test or fold it into the existing parity mechanism, so a rebalance cannot leave the UI and the Codex disagreeing.
4. **Census play-feel pass on real campaigns** (tributum/heat/audit tuning, whether the docket should be surfaced in the objectives panel) — the deferred §8.3 item, now testable with the shipped engine.
5. **Stabilise the E2E gate** (per-machine frame-diff baseline or retry policy for WebGL captures) so future sprints can treat tier 1 as a pass/fail gate rather than a flake lottery; optionally add a `/api` 429/403 case.

---

## 11. Verdict and ten-line summary

**PASS — sprint 2 is integrated and shippable for the contracted loopback deployment.** The four accepted items are present and not quietly shrunk, the four lenses have a pass bound to the current bytes (t11's needs_revision was closed by the sanctioned repair round and re-review), the gates are green with E2E **80/80**, the tree is non-destructive to pre-existing work, and the open findings are recorded rather than papered over.

1. **Census ships**: five-cycle lustrum, a visible docket pricing honesty vs status, uncapped 5 % *tributum* with the 15 DA *capitis* poll, and a one-cycle audit that fines, marks, strikes a class and can vacate a seat without regressing the ascent.
2. **Office ascent now has a class gate** (ranks 4–7) with a grandfather clause, so no old save or fixture flips.
3. ***Damnatio memoriae* ships**: 150 DA, three offices, one strike per cycle; the Chronicle loses up to three naming entries to a lacuna while the Witness Chain keeps the identity and the seal.
4. **Erasure is not free**: four cycles later the chain restores the rival and brands the sovereign (unless State Control ≥ 70 sealed it), with +12 suspicion and −4 Dominance.
5. **HTTP hardening ships**: loopback bind by default, two-tier per-IP limiter before body parsing, documented headers/429, and a loopback-only provider registry with a 403 code.
6. **Gates on this tree**: `npm run lint` 0 · `npm test` 958/958 · `npm run build` 0 · docs/parity 34/34 · E2E tier 1 **80/80** (1,517 s) · live bind/429/403 probes reproduced.
7. **Open defects are non-blocking and named**: SV-F1 medium (Express alias charges an LLM handler to the general tier — fix before LAN advertising), SV-F2 low (key ceiling is not a hard cap), plus R1-1/2/3 and cosmetic UI/docs notes.
8. **No cross-surface contradiction**: guides, `DOCUMENTATION.md` and the four parity rows describe exactly the shipped census, *damnatio* and hardening (the alias gap is an engine finding, not a doc claim).
9. **Tree audit clean**: HEAD still `d6a205c`, no commit/stash, pre-sprint aether work intact in HEAD, no dependency or out-of-scope product change, tests only added (911 → 958), deferred items still deferred.
10. **E2E status**: fully green this round; earlier WebGL/CDP flakes did not reproduce, and the status is reported honestly rather than assumed.

---

*Integration report only. No product code, guide, guide-parity file or server file was edited by this task; the only file written is this report.*
