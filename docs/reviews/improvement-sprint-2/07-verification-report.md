# 07 — Independent Verification: Sprint 2 (Census · *Damnatio Memoriae* · HTTP Hardening)

> **Task:** t7 (verification) · **Owner:** verifier · **Date:** 2026-12-13
> **Contract:** `docs/reviews/improvement-sprint-2/00-sprint-contracts.md` §1–§9; acceptance map §0.4.
> **Tree verified:** `git log -1` = `d6a205c` (unchanged before and after verification). No commits, resets or stashes were made by this task. Product code is read-only for this role; the only file written is this report.
> **Rules honoured:** every gate was re-run on the combined tree; every probe started from the repository root; **no live LLM provider call was made** (the only LLM-route probes were empty-body requests answered `400` by handler validation, and `/api/llm-config` metadata/selection, which never calls a provider).
> **Verdict: PASS** — all eight acceptance criteria pass. No blocker. Six low-severity defects/deviations and six residual risks are recorded in §10–§11; none requires product code to change before integration.

---

## 0. Acceptance summary

| # | Acceptance criterion | Result |
| :-- | :--- | :-- |
| 1 | Full gate on the combined tree (`npm run lint` 0, `npm test` full pass, `npm run build` success) with recorded commands/exit codes | **PASS** — lint 0, tests 958/958, build 0 (§1) |
| 2 | Every accepted sprint item (census, *damnatio*, hardening, UI, docs) verified implemented / partial / missing with file:line + covering test name | **PASS** — all items implemented; table in §5–§7 |
| 3 | HTTP probes: non-loopback bind refused/overridden, `/api/llm-config` 403 off-loopback, `/api/*` 429 + `Retry-After`, loopback still succeeds | **PASS** — §3 (observed 60→429, 12→429, LAN 403, loopback 200) |
| 4 | Mechanics probes: census assessment/fraud + delayed audit, *damnatio* erasure vs witness retention, both survive a save round-trip | **PASS** — §4, independent fixtures, `MECH_EXIT=0` |
| 5 | Docs match shipped behaviour; `docs.test.ts` + `docParityRegistry.test.ts` pass; `DOCUMENTATION.md` rows updated | **PASS** — §6, 21 numeric claims re-derived from the engine, 4 parity rows |
| 6 | E2E attempted honestly (`--tier=1 --swiftshader`) or marked environment-blocked | **PASS (attempted)** — 79/80, 1 WebGL frame-diff flake (§2) |
| 7 | Tree audit: pre-existing work intact, HEAD unchanged, every path attributable, no scratch, no new dependency | **PASS** — §8 |
| 8 | Report written here with PASS/FAIL and residual risks; read-only on product code | **PASS** — this file is the only write |

**Overall:** the sprint is **shippable as verified**. The mechanics and the HTTP limits behave exactly as contracted; the UI surfaces were independently observed in a real headless Chrome; the docs match the engine. The defects are semantic/process polish, not behavioural failures.

---

## 1. Gates G1–G4 (combined tree)

All commands ran from `/Users/damientrog/antigravity/Lex-Atlantis-Imperium`; full logs kept at `/tmp/s2-gates.log` and `/tmp/s2-g4.log`.

| Gate | Command | Exit | Observed |
| :-- | :--- | :--: | :--- |
| G1 | `npm run lint` (`tsc --noEmit`) | **0** | no diagnostics (log: `LINT_EXIT=0`) |
| G2 | `npm test` (`tsx --test src/game/*.test.ts`) | **0** | `tests 958 · pass 958 · fail 0 · cancelled 0 · skipped 0` (baseline 911 → +47: 33 systems, 10 limiter, 4 parity) |
| G3 | `npm run build` (`vite build`) | **0** | `161 modules transformed`; `dist/index.html`, `dist/assets/index-CSsIF702.css`, `dist/assets/index-CO_UV-9k.js`; `built in 630ms`; only the pre-existing >500 kB chunk advisory |
| G4 | `tsx --test` on the eight sprint-relevant suites (census, *damnatio*, httpRateLimit, saveSystem, polityEngine, financeEngine, docs, docParityRegistry) | **0** | `tests 140 · pass 140 · fail 0` |

`package.json` is untouched by the sprint (`git diff package.json` empty) — no dependency was added, removed or bumped.

---

## 2. E2E G8 — attempted honestly, 79/80

```bash
node tests/e2e/run-e2e.mjs --tier=1 --swiftshader
# exit 1 · Total 79/80 passed, 1 failed (1461.4 s) · JSON written to /tmp/s2-e2e.json
```

The AppDriver booted the hardened `server.ts` on an ephemeral `127.0.0.1` port and drove headless Chrome through all 80 tier-1 cases. This is **better than the t4 run** (74/80) on the same tree family and shows the WebGL flakiness is environmental.

| Track | Result |
| :--- | :--- |
| `baseline_interaction` | **34/34** (includes `T1-F16-05` — live `GET /api/llm-config` → HTTP 200 JSON, i.e. the loopback-only change did not break the registry read) |
| `r1_tactical_anim` | 16/17 |
| `r2_world3d_anim` | **19/19** |
| `r2_citadel_anim` | **8/8** |
| `r3_integration` | **2/2** |

**The single failure** `T1-F1-03` (Enemy Regulator/Enforcer/Marksman idle animation):

```
CombatArena3D Enemy idle: expected time-varying compositor frame diff
(maxChangedPixels=0, maxDiffRatio=0.00000)
```

It is the same class of compositor/WebGL frame-diff assertion that failed nondeterministically in t4 (`T1-F1-02/04`, `T1-F3-02/03`, `T1-F4-04`, `T1-F8-03`) and in this run it failed while those passed. None of the six failures across both runs touches `/api/*`, boot, navigation or the changed surfaces, and no numeric pre-hardening baseline exists on this machine to compare against. **No unobserved UI pass is claimed**: the sprint's new panels are *not* covered by E2E (the contract forbids editing `tests/e2e/**`), so they were verified separately in §7.

---

## 3. HTTP probes G5–G7 (real servers, no provider call)

Three throw-away `tsx server.ts` processes (`PORT` 3011/3012/3013) were started, probed and stopped (`lsof` confirmed all three ports free afterwards). Scripts kept at `/tmp/s2-probe3011.sh`, `/tmp/s2-probe3012.sh`, `/tmp/s2-probe3013.sh`.

### G5 — default bind is loopback

```
PORT=3011 tsx server.ts        # banner: "running on http://127.0.0.1:3011"
lsof -nP -iTCP:3011 -sTCP:LISTEN
  node  …  TCP 127.0.0.1:3011 (LISTEN)
GET http://127.0.0.1:3011/api/llm-config → 200
headers: RateLimit-Limit: 60 · RateLimit-Remaining: 57 · RateLimit-Reset: 0
```

### G7 — 429 past the limit, with the documented body/headers

```
70 rapid GET /api/llm-config → 57 × 200, 13 × 429
   (3 tokens had already been spent by the readiness/headers probes; still 60-request capacity)
next request → 429
   RateLimit-Limit: 60 · RateLimit-Remaining: 0 · RateLimit-Reset: 1 · Retry-After: 1
   body: {"error":"Too many requests.","retryAfterSeconds":1}
14 × POST /api/chat (empty body, handler validation only — no provider call) → 12 × 400, 2 × 429
X-Forwarded-For: 10.9.9.9 after exhaustion → 429 (the header mints no bucket)
```

The LLM tier admits exactly **12** before refusing: the stricter bucket is wired to the 18 paid routes. I independently compared the registered routes against `LLM_ROUTES`: every `app.post('/api/…')` is either in the 18-route strict tier or is `/api/llm-config`; `GET /api/docs` and `GET /api/llm-config` are deliberately general-tier.

### G6 — explicit override + loopback-only registry

```
HOST=0.0.0.0 PORT=3012 tsx server.ts
banner: "running on http://0.0.0.0:3012"
        "[security] HOST=0.0.0.0 exposes /api/* to other machines; …"
lsof → TCP *:3012 (LISTEN)
LAN GET  (from 192.168.178.40, --interface en0) → 200
LAN POST /api/llm-config → 403
   {"error":"The LLM registry may only be changed from the local machine.","code":"LLM_CONFIG_LOOPBACK_ONLY"}
LAN POST + X-Forwarded-For: 127.0.0.1 → still 403
loopback POST /api/llm-config → 200
   {"ok":true,"activeProvider":"openrouter",…,"configured":true}   # in-process selection only; no provider call
HOST=0.0.0.0 PORT=3013 LLM_CONFIG_ALLOW_REMOTE=1
LAN POST → 200 (escape hatch works and is off by default)
```

All three servers were stopped; no state persisted (the `POST`s only mutate process-global provider selection, no keys, no external request).

**Negative check:** every `/api/*` response observed carried `RateLimit-Limit/-Remaining/-Reset`; the 429 alone carries `Retry-After`; the limiter is mounted at `server.ts:702`, before `app.use(express.json(…))`.

---

## 4. Mechanics probes (independent fixtures, not the test suite re-run)

Scripts: `/tmp/s2-mechanics.ts` (`MECH_EXIT=0`) and `/tmp/s2-advance.ts` (`ADV_EXIT=0`). New fixtures were used so the numbers are not a replay of `censusEngine.test.ts` (household: `1,000` purse + 2 plants + 1 beast + 2 active routes + 1 severed route, no slaves → assessed **2,200**; prior low filing heat raised to 70).

### 4.1 Census assessment and fraud

```
assessCensusWealth = 2200 (1000 + 300×2 + 200 + 200×2; severed route excluded)
fiscus 999,999 and dominance 100 do NOT change it
personalDebt 200 → 2000 (netted out)
honest: declared 2200 · classis tertia (3) · tributum 110 · purse 890 · fiscus +110
low:    declared 1320 · classis quarta (2) · tributum 66  · heat 40
high:   declared 3300 · classis tertia (3) · tributum 165 · heat 17 · debt 0
censusTributum(300,0)=15, (180,0)=15, (450,1)=23, (10000,5)=500 (uncapped)
empty purse + high → purse 0, personalDebt = unpaid remainder; low/honest → purse 0, debt 0
```

### 4.2 Delayed audit (status punishment, frozen ascent)

```
no audit in the declaration cycle (cycle 5, heat 70): class 2, suspicion unchanged
next advance (cycle 6): class 2 → 1, heat 0, dinarii −200 (fine cap),
                        suspicion 20 → 28 (+8), rank-6 seat custos_umbrae → civis,
                        unlockedOfficeIds byte-identical, deriveProgressionStage('hegemon') unchanged
second stepCensus on the same cycle: no second audit
office gate: never censused → null; rank 6 with class 1 → "The Chancery requires a
             third-class valuation (your last declaration stood at fifth class) — declare at the next lustrum.";
             rank 3 → null; class 3 at rank 6 → null
```

### 4.3 *Damnatio* — erasure vs. Witness Chain

```
strike (cycle 7, custos_umbrae, purse 500, 4 chronicle entries, 3 naming the target):
  dinarii 350 · fiscus +150 · ethics −8 · shadow +3 · debt +1
  target influence 78 → 53 (−25) · opposition −6
  deeds unchanged (no deed at the strike) · notoriety unchanged
  erasedEntryIds = e1,e2,e3 (newest-first, cap 3) · chronicle = [lacuna, e4]
  witnessHash = witness:7:geneva_coalition:e1,e2,e3 · exposesOnCycle = 11
second strike in the same cycle refused: "The Chancery will not strike twice in one cycle."
cycle 10 → not exposed; cycle 11 → exposed:
  influence restored to 78 · Opposition restored (+6) · suspicion +12 · dominance −4
  exactly one zersetzung deed · exposure Chronicle row · exposed = true
stepDamnatio again → no change (idempotent)
State Control 70 at the strike → exposesOnCycle 0; 20 cycles later never surfaces, influence stays −25
```

### 4.4 Save round-trip through `saveSystem` (slot, not a bare JSON copy)

`saveGameToSlot('slot_1', …)` → `loadGameFromSlot` with an in-memory `StorageLike`:

- audited census: `census` deep-equal, seat still `civis`, `deriveProgressionStage` identical;
- exposed *damnatio*: `damnatio` deep-equal (including `erasedEntryIds` and `exposed`), census still defines `lastCensusCycle: 0`.
- Legacy/repair cases are additionally covered by `saveSystem.test.ts:1396` and my probe's fresh campaign (the exhaustive normalizer materialises `census` as the "never censused" record and `damnatio` as `[]`).

### 4.5 Cycle-tail integration

`advanceGlobalCycle` at cycle 5 with an ignored docket: `cycle 6`, `census.lastCensusCycle = 5`, the honest assessment declared, the 5 % tributum charged, `The Lustrum Closed: …` at the top of the Chronicle; after `endingReached` the tail is inert (`census` stays absent). This proves the exact `syncApotheosisStage(stepCensus(stepDamnatio(stepMarkusLedger(cycled))))` composition at `strategyEngine.ts:3819` is live, not just unit-tested.

---

## 5. Item-by-item status with anchors (acceptance #2)

Status legend: **impl** = implemented and independently verified; **impl(test)** = verified through the named test + code reading (not re-probed); **no-op** = contract explicitly required no code.

### 5.1 Contract A — Census

| # | Item | Status | Anchor | Covering test |
| :-- | :--- | :--- | :--- | :--- |
| A1 | `CensusRecord` + optional top-level `census` | impl | `src/game/types.ts:2049`, `:2307` | `saveSystem.test.ts:1396` (T10) |
| A2 | `normalizeCensus` in the exhaustive registry, default + repair | impl | `src/game/saveSystem.ts:1109`, `:1118` | same |
| A3 | Five-cycle lustrum from cycle 5; silent honest close; scheduled stamp | impl | `src/game/censusEngine.ts:43`, `:145`, `:415` | `censusEngine.test.ts:147` (T1); my `s2-advance` probe |
| A4 | Deterministic assessment (purse + slaves + 200/300/200 − debt, fiscus excluded) | impl | `censusEngine.ts:99` | `censusEngine.test.ts:171` (T2); my probe |
| A5 | Doubling ladder + Latin-only labels + inverted numbering | impl | `censusEngine.ts:69`, `:73`, `:124` | `censusEngine.test.ts:409` |
| A6 | Three declarations, uncapped 5 %, 15 DA *capitis*, heat | impl | `censusEngine.ts:190`, `financeEngine.ts:34`, `:36`, `:44` | `censusEngine.test.ts:194/211/221/243`, `financeEngine.test.ts:305`; my probe |
| A7 | Delayed deterministic audit (fine ≤ 200, +8, class −1, seat vacated, unlocks/stage frozen) | impl | `censusEngine.ts:340` | `censusEngine.test.ts:261` (T7), `:301` (T8); my probe |
| A8 | Rank office gates + grandfather, both polity call sites | impl | `polityEngine.ts:1388` (eligibility), `:1472` (re-assumption); `censusEngine.ts:439` | `polityEngine.test.ts:543`, `:600`; my probe |
| A9 | Cycle tail composition | impl | `strategyEngine.ts:3819` | whole suite + my `s2-advance` probe |
| A10 | T1–T14 coverage | impl | `src/game/censusEngine.test.ts` (15 tests), `polityEngine.test.ts`, `saveSystem.test.ts`, `financeEngine.test.ts` | G2/G4 green |
| — | No new screen/office/currency/union member; `stepImperialFinance` untouched; amendment deferred | impl | `git diff src/game/financeEngine.ts` shows only the three additive census exports; `progressionGuide.ts` untouched | G1–G3 |

### 5.2 Contract B — *Damnatio Memoriae*

| # | Item | Status | Anchor | Covering test |
| :-- | :--- | :--- | :--- | :--- |
| B1 | `DamnatioRecord` + optional top-level `damnatio` | impl | `types.ts:2071`, `:2309` | `saveSystem.test.ts:1396` (D11) |
| B2 | `normalizeDamnatio` (absent → `[]`, cap 12, clamps) | impl | `saveSystem.ts:1110`, `:1136` | same |
| B3 | Eligibility order (ending, 3 offices, one/cycle, target, 150 DA) | impl | `damnatioEngine.ts:72` | `damnatioEngine.test.ts:66` (D1), `:90` (D2), `:103` (D3), `:250` (D12); my probe |
| B4 | Strike effects (influence −25, Opposition −6, ethics −8, shadow +3, debt +1) | impl | `damnatioEngine.ts:143` | `damnatioEngine.test.ts:122` (D4); my probe |
| B5 | No deed at the strike | impl | same | `damnatioEngine.test.ts:136` (D5); my probe |
| B6 | Lacuna + up to 3 naming entries erased, newest-first; Witness record/hash | impl | `damnatioEngine.ts:116`, `:133`, `:188` | `damnatioEngine.test.ts:143` (D6), `:171` (D7), `:275`, `:296`; my probe |
| B7 | Exposure at +4, shield at State Control 70, +12 suspicion, −4 dominance, `zersetzung` | impl | `damnatioEngine.ts:236`, `:287` | `damnatioEngine.test.ts:194` (D8), `:222` (D9); my probe |
| B8 | Idempotent `stepDamnatio`, ending guard | impl | `damnatioEngine.ts:287` | `damnatioEngine.test.ts:237` (D10), `:250` (D12); my probe |
| B9 | No new deed kind/union member; `deedsEngine`/`culturaeEngine`/`actionGating` untouched | impl | `git status` shows them unmodified; `recordDeed(state,'zersetzung',…)` reused at `damnatioEngine.ts:246` | G2/G4 |

### 5.3 Contract C — HTTP hardening

| # | Item | Status | Anchor | Covering test / probe |
| :-- | :--- | :--- | :--- | :--- |
| C1 | Loopback bind by default, `HOST` sole override | impl | `server.ts:44`, `:2569` | G5 lsof; `T1-F16-05` E2E |
| C2 | Banner prints real address + `[security]` warning off-loopback | impl | `server.ts:2570-2575` | G6 banner |
| C3 | Pure token bucket, injected clock, no express/timers/RNG | impl | `src/game/httpRateLimit.ts:143` | `httpRateLimit.test.ts:28–181` (H1–H9) |
| C4 | Two tiers (60/1 and 12/0.2), 18 exact LLM routes | impl | `httpRateLimit.ts:42`, `:51`, `:67` | `httpRateLimit.test.ts:101` (H6); G7; route audit |
| C5 | Limiter mounted before `express.json`, matches `originalUrl` | impl | `server.ts:702` | G7; `/api/chat` 12→429 |
| C6 | Three headers on every `/api` response; 429 + `Retry-After` + documented body | impl | `server.ts:709-719` | G7 exact headers/body |
| C7 | Real peer address; no `trust proxy`, no XFF read | impl | `httpRateLimit.ts:129` | `httpRateLimit.test.ts:190`; G6/G7 XFF probes |
| C8 | Loopback-only `POST /api/llm-config`, 403 body, `LLM_CONFIG_ALLOW_REMOTE=1`, GET unchanged | impl | `server.ts:786`, `:795` | G6 (`403` + body; loopback 200; hatch 200; LAN GET 200) |
| C9 | Idle-key eviction (10 min, sweep ≤ 1/min or > 512 keys) | impl | `httpRateLimit.ts:200-206` | `httpRateLimit.test.ts:89` (H5) |
| C10 | H1–H9 + spoofed-header test | impl | `src/game/httpRateLimit.test.ts` (10 tests) | G4 140/140 |
| — | No auth/CORS/TLS/spend-logging; no route contract change; no dependency | impl | `git diff package.json` empty; `docs.test.ts` untouched and green | G1–G3 |

### 5.4 Contract D/E — UI and docs

| Item | Status | Anchor | Evidence |
| :--- | :--- | :--- | :--- |
| Census panel "The Lustrum" (assessment, 3 cards, heat words, audit sentence, standing line) | impl | `src/components/PolityView.tsx:2498-2612` | independent headless-Chrome probe §7.1 |
| Census declaration via the existing Rite, engine lines, one-shot, Esc no-op | impl | `src/App.tsx:2429-2464` | §7.1; browser observed rite lines + Esc + confirm |
| Damnatio section "The Archive's Sanction" (targets, influence, disabled reasons, cost/exposure from constants, ledger) | impl | `PolityView.tsx:5203-5316` | §7.2; browser observed 4 targets, enabled buttons, aria-labels |
| Damnatio rite preview + one-shot apply | impl | `App.tsx:2465-2545` | §7.2; browser observed full preview and confirmed effects |
| UI rules: never render heat/heatAfter/class integer/`witnessHash`; no duplicated constants; stable testids; no new shortcut | impl | grep of both components shows only `censusTierWord(heatAfter)` and `CENSUS_AUDIT_THRESHOLD` comparison | §7.2 (no `witness:` leak), static diff |
| Census rules/money/canon docs | impl | `docs/gameplay-complete-guide.md:109`, `docs/finance-engine.md:76`, `docs/lore-doctrine-and-culture.md:68` | §6 (21 claims) |
| Damnatio rules + canon | impl | `docs/gameplay-complete-guide.md:142`, lore `:68` | §6 |
| HTTP admission docs | impl | `README.md:61-68`, `docs/ai-architecture-multi-llm-and-testing.md:25`, `:185`, `:196` | §6; G5–G7 |
| Four parity rows + engine checks; `DOCUMENTATION.md` rows | impl | `src/game/docParityRegistry.ts:146/157/172/179`; checks `docParityRegistry.test.ts:149-186`; `DOCUMENTATION.md:49/50/57/72` | G2/G4; §6 |
| No new screen/office/economy/deed/union member; `docs.test.ts` untouched | impl | diff audit §8 | G1–G3 |

---

## 6. Documentation truth (acceptance #5)

`docs.test.ts` and `docParityRegistry.test.ts` pass in both G2 (958/958) and G4 (140/140); `docs.test.ts` was not modified.

An independent script (`/tmp/s2-docs.ts`, `DOCS_EXIT=0`) re-derived **21 claims** from the shipped engine and required the matching literal in the guide — all pass. The five required sample claims (plus 16 more) are:

| Claim in docs | Engine truth |
| :--- | :--- |
| census every **5 cycles**, first at cycle **5** | `CENSUS_INTERVAL_CYCLES=5`, `nextCensusCycle(new)=5`, `advanceGlobalCycle` probe closed at cycle 5 |
| **5 %** of the declared valuation, **uncapped**; **15 DA** *capitis* poll | `CENSUS_TRIBUTUM_RATE=0.05`, `censusTributum(1000,1)=50`, `(10000,5)=500`, `(100,0)=15` |
| ladder `400 / 1,000 / 2,000 / 4,000 / 8,000 DA` | `CENSUS_CLASS_THRESHOLDS` deep-equal |
| assessment **200 DA/beast**, **300 DA/plant**, **200 DA/route**; worked example **2,964 DA** | constants 200/300/200; T2 asserts 2,964; my independent fixture 2,200 |
| worked *tributum* **148 / 89 / 222** | 5 % rounding of 2,964 / 1,778 / 4,446 |
| office gates fourth/third/second-class | `CENSUS_OFFICE_MIN_CLASS {4:2,5:2,6:3,7:4}` + engine sentence |
| audit **one cycle later**, fine **200 DA**, **+8 suspicion** | `CENSUS_AUDIT_THRESHOLD=50`, `CENSUS_FINE_CAP=200`, `CENSUS_AUDIT_SUSPICION=8`; my audit probe |
| heat words **quiet/noted/watched/marked** (25/50/75) | `censusTierWord(24/25/50/75)` |
| *damnatio* **150 DA**, **25** influence, **4** cycles, **70** State Control, +12 suspicion, −4 dominance | `DAMNATIO_*` constants + my strike/exposure probe |
| HTTP **60/min** general, **12/min** provider routes, **18** routes, headers, 403 code | `GENERAL_LIMIT`, `LLM_LIMIT`, `LLM_ROUTES.size=18`; G5–G7 |
| `DOCUMENTATION.md` rows for README/lore/gameplay/finance | present at `:49/50/57/72` |

No claim in the changed guides contradicts the shipped code. The two documented deviations from the hand-offs (finance heading `§I.4` instead of `§I.2`; rate written once in finance and linked from the gameplay manual) are correct per contract §5.1/§5.2 and were re-checked.

---

## 7. UI review against contract §4 — independently observed in a real browser

Two throw-away scripts imported the existing `tests/e2e/app-driver.mjs` **read-only** (no test or product edits): `/tmp/s2-ui-probe.mjs` and `/tmp/s2-ui-damnatio.mjs`. They booted the production `dist/` build through the real server, seeded a cycle-5 campaign through the real save payload + archive modal, and read the rendered DOM.

### 7.1 Census surface (observed)

- `Polity → Offices` renders **The Lustrum** at cycle 5: eyebrow `Lex Atlantis · Census · §2.1`, badge `DOCKET OPEN · CYCLE 5`, "The Chancery reads **7200 DA**.", "No census has yet been taken in your name. Standing before the censor: quiet."
- Exactly **3** declaration `<button>` cards with `aria-describedby="census-audit-sentence"`: `Honest professio · Declare 7200 DA · classis secunda · Tributum 360 DA · No audit · censor quiet`; low 4,320/216/noted; high 10,800 (classis prima)/540/quiet. Classes are Latin labels only; no heat number, no class integer.
- The fixed audit sentence and the "cannot be recalled" line are present.
- The rite opens with title `THE LUSTRUM — THE PROFESSIO`, clause `Lex Atlantis · Census · §2.1`, and engine lines: assessed 7,200, declared 7,200 / classis secunda, tributum 360, standing quiet, per-filing audit verdict. **Esc left the docket open and the campaign unchanged.**
- Confirming ("Swear the declaration") closed the docket: `DOCKET CLOSED`, `Census: classis secunda · the censor is quiet.` — the panel's closed standing line.

### 7.2 *Damnatio* surface (observed end-to-end)

- `Polity → Chronicle` renders **The Archive's Sanction** with 4 rival leaders, titles and `INFLUENCE` values, the `150 DA` badge, the rule line "costs 150 DA … once per cycle. The Witness Chain surfaces a strike **4** cycles later; under State Control ≥ **70** it stays silent", and four enabled strike buttons with target-naming `aria-label`s (custos_umbrae, 2,000 DA).
- The rite preview named the target, the 150 DA cost, **2 erased entries with their headlines**, the retained Witness Chain seal and reckoning cycle 9, the standing fall **45 → 20**, the Opposition fall **70 → 64**, and the shared consequence diff (Denarii −150, Ethical −8, Shadow +3).
- **Esc left influence at 45.** Confirming produced influence **20**, `2 entries erased`, ledger `sealed — surfaces in cycle 9`, the lacuna headline `Damnatio Memoriae: a name struck from the record` in the Chronicle list, the once-per-cycle refusal as visible text on every button, **no `witnessHash` leak**, and **0 console errors / exceptions / WebGL errors** (`driver.assertNoBrowserErrors`).

**UI verdict: PASS (implemented as contracted).** Both surfaces render from the engine (no formula in the components), confirm through the existing Rite exactly once, and never render a forbidden raw value. The only caveat: the census probe's third phase (Chronicle navigation) lost the CDP socket once (`CDP WebSocket closed while waiting for Input.dispatchMouseEvent`) — the documented headless-Chrome instability from t4/t5 — and was completed by the dedicated *damnatio* run, which exited **0**. Not a product failure.

---

## 8. Tree audit and scope (acceptance #7)

- **HEAD unchanged:** `d6a205c feat: introduce improvement council sprint audits, ledger systems, and feature updates` before and after every probe. `git stash list` empty, `git reflog` shows no new commit/reset.
- **Modified (20):** `DOCUMENTATION.md`, `README.md`, `docs/ai-architecture-multi-llm-and-testing.md`, `docs/finance-engine.md`, `docs/gameplay-complete-guide.md`, `docs/lore-doctrine-and-culture.md`, `server.ts`, `src/App.tsx`, `src/components/PolityView.tsx`, `src/game/{docParityRegistry(.test),financeEngine(.test),polityEngine(.test),saveSystem(.test),strategyEngine,types}.ts`.
- **New (6 + sprint docs):** `src/game/{censusEngine,damnatioEngine,httpRateLimit}.ts` + their `.test.ts`; `docs/reviews/improvement-sprint-2/{00,01,impl-*}.md`.
- **Attribution:** every product path maps to exactly one owner — t3 (`src/game/**` engine work), t4 (`server.ts`, `httpRateLimit*`), t5 (`src/App.tsx`, `PolityView.tsx`), t6 (`docs/*.md`, `DOCUMENTATION.md`, `README.md`, `docParityRegistry*`). `progressionGuide.ts`, `actionGating.ts`, `deedsEngine.ts`, `culturaeEngine.ts`, `tests/e2e/**`, `index.html`, `vite.config.ts`, `package.json`, `.env.example` are untouched.
- **Dependencies:** `git diff package.json package-lock.json` empty. No new package, no schema bump (`SAVE_SCHEMA_VERSION` still 3), no new persisted union member.
- **Scratch:** `git status --untracked-files=all` shows only the sprint's six new source files, the sprint review directory and `.agent-teams/**` runtime state. My probe scripts live in `/tmp`; `dist/` is git-ignored.
- **Pre-existing team state:** `.agent-teams/lex-improvement-council/team.json` appears as `D`; it is the AgentTeams runtime archiving the retired team at 02:11 (a copy exists at `.agent-teams/archive/lex-improvement-council/team.json`, and `.agent-teams/archive/at-smoke-live/` + `retired-members.json` were created at 02:12–02:13, before the sprint files at 02:18). Not product code, not caused by a teammate.
- **Scope compliance:** the only files written outside the four product scopes are the required review logs (`docs/reviews/improvement-sprint-2/*`) and `README.md` (DOCS-owned per §5.1/§5.4 and required by §3.6). The implementers correctly flagged that their task-level `inScope` enumerations omitted `README.md` / the impl logs even though the sprint contract requires them — see defect D4.

---

## 9. What could not be verified

1. **No live LLM conversation** was exercised (forbidden and unnecessary): the 12-request LLM-tier proof uses empty-body `POST /api/chat` answered `400` after admission, so it proves admission control without a provider call. Provider spend, failover and per-call logging are contract-deferred.
2. **A true second host** could not be used; the non-loopback caller was simulated by binding the source interface to the machine's LAN address (`192.168.178.40`) against `HOST=0.0.0.0`. This exercises the same `socket.remoteAddress` keying and `isLoopbackAddress` rejection path, but not a routed multi-host setup. Reverse-proxy behaviour is untested (documented degradation: shared bucket).
3. **E2E determinism**: the one failing case is a WebGL compositor frame-diff assertion, not reproducible deterministically in this environment; no numeric pre-hardening baseline exists (the previous sprint could not run E2E at all). 79/80 is the honest observed result.
4. **Human visual/styling review** of the new panels was not possible; the browser probe verifies DOM text, enabled/disabled state, aria wiring, one-shot behaviour and console cleanliness. Styling/legibility beyond the contract's word rules is left to the UI review.
5. **Census "watched/marked" UI warning path** was not re-observed in the browser by me (the engine mechanics are probed, t5 reports the browser observation, and the code compares the engine's `heatAfter` with `CENSUS_AUDIT_THRESHOLD`); the shielded *damnatio* UI state was verified statically and by D9, not in the browser.
6. **Rate-limit key map** under adversarial key churn (>512 keys) was reasoned from H5/the sweep code, not load-tested.

---

## 10. Defects and deviations (none blocking)

| ID | Severity | File:line | Finding | Required fix |
| :-- | :--- | :--- | :--- | :--- |
| D1 | low | `src/game/censusEngine.ts:230-237` | `censusDocket.currentClass` returns `0`, not `null`, for a **loaded** never-censused save: the exhaustive normalizer always materialises `census`, so `Boolean(campaign.census)` is true. Contract §1.9 defines `null = never censused`. The UI compensates correctly (`PolityView.tsx:2501` uses `lastCensusCycle > 0`; observed in the browser as "No census has yet been taken"), so no player-visible error — the engine payload's semantics are merely inconsistent between a fresh campaign and a loaded one. | Optional: return `null` when `lastCensusCycle === 0` (or document the field as "last recorded class"). No change required this sprint. |
| D2 | low | `docs/reviews/improvement-sprint-2/00-sprint-contracts.md:199-206` vs `src/game/censusEngine.ts:210` | The contract prose `base = max(0, heat) − 10` is arithmetically inconsistent with its own worked table (+40), T3 and T7 (40→70). The implementation uses `max(0, heat − 10)`, the only formula that satisfies all three. Recorded by t3 in `impl-systems.md` §3.1. | Contract erratum only (code is right); a later contract edit should fix the prose. |
| D3 | low | `src/game/censusEngine.ts:28` ↔ `src/game/polityEngine.ts:2` | Circular module import (`censusEngine` imports `getOfficeDef`; `polityEngine` imports `censusOfficeShortfall`). ESM function-declaration hoisting makes it safe today — lint, unit suite, build and E2E all pass — but it is a fragile load-order dependency. | Optional: inject the rank lookup or move the rank map to a neutral module. Not a sprint blocker. |
| D4 | low (process) | `README.md`, `docs/reviews/improvement-sprint-2/impl-*.md` | The t4/t5/t6 structured task scopes listed `docs/` as out of scope while their contract (§3.6, §5.1/§5.4, and the assignment itself) required the impl log and `README.md`. The files are correct and contract-owned; only the task-level scope text was self-contradictory (each implementer recorded it). | Captain should reconcile task-scope templates for the next sprint; no code change. |
| D5 | info | `.agent-teams/lex-improvement-council/team.json` | Appears deleted in `git status`; it is the AgentTeams runtime archiving the retired team (copy at `.agent-teams/archive/…`, mtime 02:11, before sprint work). Pre-existing team state, not product code. | None (captain may commit/ignore the team state separately). |
| D6 | low (environment) | `tests/e2e/tier1-features.e2e.mjs` `T1-F1-03` | WebGL compositor frame-diff flake: `maxChangedPixels=0, maxDiffRatio=0.00000`. Passed/failed nondeterministically across t4's and my runs; baseline interaction (34/34) and the live `/api/llm-config` case pass. Not attributable to sprint code. | None this sprint; the E2E harness needs a frame-capture stabilisation or a maintained per-machine baseline. |

No high or blocker defects were found. `grep` confirms no `CENSUS_TRIBUTUM_CAP`, no `Math.random`/`setTimeout`/`setInterval` in the three new engines (the only `Date.now` is the injectable default clock in `httpRateLimit.ts:145`), no `imperialTreasury` in the assessment, and no forbidden value rendered by the UI.

---

## 11. Residual risks / observations

1. **Self-close assessment timing (low).** On the advance that leaves the due cycle, `stepCensus` assesses after the cycle's income has settled (observed 1,000 → 1,311 in my probe). This follows the contract's placement of the close in the cycle tail, but a player who ignores the docket pays on a slightly higher valuation than the docket previewed. The docs do not promise otherwise; worth a line in a future play-feel pass.
2. **The limiter is not authentication (accepted).** `HOST=0.0.0.0` still admits a remote caller within quota; keys stay server-side and the registry stays loopback-only. Auth/CORS/TLS/spend logging are explicitly deferred (contract §8).
3. **Buckets are in-process and reset on restart**, and behind a reverse proxy every client shares the proxy's socket bucket (degraded, not bypassed) — documented in README and the annex.
4. **The audit is the sprint's invention, not Rome's** — the engine, guides and lore all label the delayed audit, doubling ladder, inverted numbering and fine schedule as Chancery devices. Verified in the changed guides.
5. **UI copy is not pinned by a test.** The new panels have no unit/E2E assertions (harness edits were out of scope). My browser probe is a one-off in `/tmp`; future UI copy drift will only be caught by `npm run build`/manual play. A small, allowed E2E addition in a later sprint would close this.
6. **Untracked source files.** The six new files are not committed (nothing in the sprint was); integration must include them. No reset/stash was performed, so they are intact.
7. **A pre-existing dev server** was visible on the machine during the audit (not started by this task); my probe servers were stopped and left no listeners on 3011–3013.

---

## 12. Sprint verdict

- **Contract A (census): implemented and verified.** Cadence, assessment, declarations, heat, audit, office gates, frozen ascent and save repair behave as contracted; the delayed audit was independently reproduced with a different fixture.
- **Contract B (*damnatio*): implemented and verified.** The strike erases the record while the Witness Chain retains it; exposure/shield/idempotence match; both survive a real `saveSystem` round-trip.
- **Contract C (hardening): implemented and verified.** Loopback default, explicit `HOST` override with warning, 60/12 tiers with exact 429 body and headers, loopback-only registry with the env escape hatch, XFF cannot bypass.
- **Contract D (UI): implemented and independently observed** in headless Chrome for both surfaces, including the one-shot Rite, Esc no-op, the lacuna, the ledger and the absence of forbidden values.
- **Contract E (docs): implemented and truthful** (21 claims re-derived, 4 parity rows, `DOCUMENTATION.md` rows, doc suites green).
- **G1–G9:** all pass; G8 is 79/80 with the single failure explicitly identified as environment flakiness.

**Verdict: PASS — proceed to integration.** No fixes are required before integration; D1–D3 are optional polish, D4/D5 are process/runtime notes, D6 is an E2E-environment limitation.

---

## Addendum — Final re-verification on the repaired bytes (t17)

> Appended 2026-12-13 after the two repair rounds. **This addendum supersedes the §12 verdict for the repaired UI and docs bytes listed in A.1; for every other sprint byte the §1–§12 verdict still stands because those bytes are unchanged.** Every statement below was re-run on the current tree, not assumed. Tree: `git log -1` still `d6a205c`; no commit, reset or stash; product code was read-only for this task and only this report was written.

### A.1 Bytes covered (and bytes proven unchanged)

| Group | Files | Evidence |
| :--- | :--- | :--- |
| **UI repair (t13)** | `src/App.tsx`, `src/components/PolityView.tsx` | mtime 03:48:08; diffstat `+92` / `+289−15` (was `+91` / `+288−15` at t7 — exactly the two added import lines); reviewed in `review-ui-r2.md` |
| **Docs repair (t15)** | `docs/gameplay-complete-guide.md`, `docs/finance-engine.md`, `docs/lore-doctrine-and-culture.md`, `docs/ai-architecture-multi-llm-and-testing.md`, `src/game/docParityRegistry.test.ts` | mtime 03:48:43; docs diffstat line counts identical to t7 (same-line edits, no table/structure change); parity test `59 → 61` lines (F2 only); reviewed in `review-docs-r2.md` |
| **Unchanged since t7** | `src/game/censusEngine(.test).ts`, `damnatioEngine(.test).ts`, `financeEngine(.test).ts`, `polityEngine(.test).ts`, `saveSystem(.test).ts`, `strategyEngine.ts`, `types.ts`, `httpRateLimit(.test).ts`, `server.ts`, `docParityRegistry.ts`, `DOCUMENTATION.md`, `README.md` | all mtimes 02:28–03:09 (before t7's 03:10–03:44 verification); diffstat line counts identical to the t7 snapshot (e.g. `server.ts 68`, `types.ts 53`, `saveSystem.ts 46`, `financeEngine.ts 24`, `polityEngine.ts 12`, `strategyEngine.ts 8`, `httpRateLimit.ts` new, `docParityRegistry.ts 45`); no writer touched them after t7 |

The only line-count deltas since t7 are the two UI imports (t13) and the two F2 lines in the parity test (t15). `HEAD` is unchanged, `git stash list` empty, `package.json` untouched, no scratch files in the repo (probe scripts remain in `/tmp`).

### A.2 Commands and results on the current bytes

| Gate | Command | Exit | Observed |
| :-- | :--- | :--: | :--- |
| Lint | `npm run lint` | **0** | `tsc --noEmit`, no diagnostics |
| Unit suite | `npm test` | **0** | `tests 958 · pass 958 · fail 0` — new count recorded; unchanged from t7 because F2 strengthened an existing assertion and added no test |
| Build | `npm run build` | **0** | 161 modules transformed; `dist/index.html` written; `built in 452ms`; only the pre-existing >500 kB advisory |
| Docs/parity | `tsx --test src/game/docs.test.ts src/game/docParityRegistry.test.ts` | **0** | `tests 34 · pass 34 · fail 0` |

Logs: `/tmp/s2-t17-gates.log`, `/tmp/s2-t17-docparity.log`.

### A.3 UI delta verified (O1 repair)

- `CENSUS_FINE_CAP` is imported at `src/App.tsx:22` and `src/components/PolityView.tsx:75` and interpolated at both sites that render the mandated sentence: the rite's audited-filing line (`App.tsx:2439`, `` `… a fine of up to ${CENSUS_FINE_CAP} DA …` ``) and the docket's fixed sentence (`PolityView.tsx:2597`, `{CENSUS_FINE_CAP} DA` after `up to{' '}`). The prior literals are gone; no other `up to … DA` copy exists in either file.
- Rendered proof on these exact UI bytes (mtime 03:48:08, no UI writer after t13) is the t14 browser probe: the docket renders “… a fine of up to 200 DA, a mark of suspicion, and one class struck …” with correct spacing, the audited low-filing rite renders the exact same cap, the docket text is byte-identical to the pre-repair rendering, and no console errors were reported.
- No other displayed mechanic literal was introduced: a scoped numeric scan of the census panel and *damnatio* section finds no displayed value (only `§5.3`/`§14.2` clause refs and a comment); the App handlers use imported constants and engine payloads. The once-per-cycle text (`damnatioEngine.ts:65`) and the gating reason path (`reasons[0]` at `PolityView.tsx:5238`) are unchanged, and the diff contains **zero** `data-testid` changes.
- Heat, the class integer and `witnessHash` remain unrendered (engine values only via `censusTierWord`/`censusClassLabel`; `witnessHash` appears nowhere). The t10 PASS stands for the docket/rite/gating/preview; t14's PASS supersedes it only for the two reinsured strings.

### A.4 Docs delta verified (F1–F4)

- **F1 — class numbering, factually correct in all three served guides.** `docs/gameplay-complete-guide.md:127`, `docs/finance-engine.md:83` and `docs/lore-doctrine-and-culture.md:72` now state that the Latin ordinals are Rome's, that *classis prima* is the richest class in both systems, and that only the **stored class index** (`0` = *capite census* … `5` = *classis prima*) is a Chancery convenience; the gameplay inventions list also names the stored index. This matches `censusEngine.ts:73-80` (`0 capite census`, `1 classis quinta` … `5 classis prima`); `grep -rn 'inverted|invert' docs/*.md` returns nothing, and the only “opposite” wording describes the index's numeric direction with its explicit mapping (non-blocking ambiguity noted in A.7).
- **F2 — parity now asserts the audit suspicion.** `src/game/docParityRegistry.test.ts:17` imports `CENSUS_AUDIT_SUSPICION` and `:167` asserts `CENSUS_AUDIT_SUSPICION === 8`; the engine constant is `8` (`censusEngine.ts:58`). The row still asserts `CENSUS_OFFICE_MIN_CLASS`, `CENSUS_INTERVAL_CYCLES`, `CENSUS_AUDIT_THRESHOLD` and `CENSUS_FINE_CAP`; `docs/parity` re-ran green (A.2).
- **F3 — *damnatio* phrasing.** `docs/lore-doctrine-and-culture.md:74` now labels *damnatio memoriae* as the modern name for a Roman practice, retained for the same declared reason as *Ultima ratio regum*, and keeps the explicit “not *damnatio ad bestias*” distinction.
- **F4 — sweeper precision.** `docs/ai-architecture-multi-llm-and-testing.md:25` states the sweep runs at most once a minute and is forced above 512 tracked keys, with keys idle beyond ten minutes dropped; this matches `httpRateLimit.ts:54` (`RATE_LIMIT_IDLE_MS = 10 min`), `:57` (`SWEEP_INTERVAL_MS = 60 s`), `:60` (`MAX_TRACKED_KEYS = 512`) and the sweep condition at `:200-205`.
- No pinned table was reflowed: the docs diffstat line counts are unchanged from t7 (same-line edits only), and the canonical-tuple/parity suites are green.

### A.5 Engines and server re-confirmed untouched

The census/*damnatio* engines, finance/polity/save/strategy/types files, the rate limiter, `server.ts`, `docParityRegistry.ts`, `DOCUMENTATION.md` and `README.md` all keep their t7 diffstat line counts and their pre-t7 mtimes (02:28–03:09), and no sprint task after t7 reports or exhibits an edit to them. The only `src/game/**` change after t7 is the F2 parity **test** (+2 lines, inspected in A.4). Therefore §3–§5 and §9 of this report (HTTP probes, mechanics probes, hardening, save round-trips) remain bound to unchanged bytes; no re-probe was needed and none is claimed.

### A.6 E2E restated honestly

E2E was **not** re-attempted for this addendum: the repair deltas are UI copy and documentation, none of which the E2E suite asserts, and a tier-1 run costs ~24 minutes. The t7 result stands as the honest record for the unchanged runtime: `node tests/e2e/run-e2e.mjs --tier=1 --swiftshader` → **79/80**, 1461 s, single failure `T1-F1-03` WebGL compositor frame-diff (`maxChangedPixels=0`, `maxDiffRatio=0.00000`); `baseline_interaction 34/34` including the live `GET /api/llm-config` case. No new E2E claim is made.

### A.7 Residual notes for integration

1. The F1 wording “the stored class index … runs opposite to the Latin” is accurate about the index's numeric direction (`1` = *quinta* … `5` = *prima*), and every guide states the mapping explicitly plus “the Latin ordinals are Rome's”; it is still a phrase a hurried reader can misread, and the gameplay guide repeats “richest class in both systems” twice (noted by the docs round-2 review). Non-blocking copy polish.
2. The audit sentence and rite line are still not pinned by an in-repo test (no component harness; E2E was out of scope). The repair removes the hardcoded cap but copy drift remains test-invisible; a future E2E assertion could close it.
3. If `CENSUS_FINE_CAP` is ever rebalanced, the UI now follows automatically, but the guides' prose (“up to `200 DA`”) and the parity row must move in the same change.
4. The E2E WebGL frame-diff flake is environmental (same class observed by t4/t5 and t7); it is not a sprint regression.

### A.8 Verdict

**PASS on the repaired bytes.** On the current tree: lint 0, `npm test` 958/958 pass (0 fail), build 0, docs/parity 34/34. The t13 UI constant repair and the t15 F1–F4 docs repair are present and true against the engine, every previously verified surface whose bytes did not change is re-confirmed untouched since the t7 snapshot, and E2E is restated without a new claim. The earlier §12 PASS is superseded **only** for the repaired UI/docs bytes; the mechanics and hardening verdicts remain in force.
