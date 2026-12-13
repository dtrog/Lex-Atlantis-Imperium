# Impl log — DOCS: the Census, *Damnatio Memoriae* & HTTP hardening in the Codex (t6)

> **Task:** t6 (implementation, documentation) · **Owner:** docs-engineer · **Date:** 2026-12-13
> **Contract:** `docs/reviews/improvement-sprint-2/00-sprint-contracts.md` §5.1–§5.4; hand-offs in `impl-systems.md` §4, `impl-server.md` §8, `impl-ui.md` §1–§3.
> **Tree:** `git log -1` still `d6a205c`. Nothing committed, reset or stashed.
> **Baseline before this task:** `npm run lint` exit 0, `npm test` **954/954**.
> **After this task:** `npm run lint` exit 0 · `npm test` **958/958 pass, 0 fail** (+4 registry rows) · docs/parity suites **34/34 pass**.

---

## 0. What this task touched

| File | Change |
| :--- | :--- |
| `docs/gameplay-complete-guide.md` | Two new `###` sections after the 22-Office Dossier Matrix: *The Census Lustrum* and *Damnatio Memoriae*; one sentence in the office-application eligibility list pointing at the class gate. |
| `docs/finance-engine.md` | New `### 4. The Lustrum — tributum on the Declaration`; a pointer from §I.2; §VIII scope sentence now names the tributum and defers the census itself to the gameplay manual. |
| `docs/lore-doctrine-and-culture.md` | New `### The Census and the Lacuna (Censura Perpetua · Damnatio Memoriae)` after the *Cursus Honorum* marginalia. |
| `docs/ai-architecture-multi-llm-and-testing.md` | New §I bullet *Loopback Admission & Registry Lock*; `POST /api/llm-config` `403` in the §VI.5 wire table; admission in the §VI.5 cross-cutting paragraph; one §IX provenance row. |
| `README.md` | Printed URL is `127.0.0.1:3000`; new *Network Exposure & Admission* subsection (bind, limits, registry lock, what they are not). |
| `DOCUMENTATION.md` | Four directory rows (README, lore, gameplay, finance) + the §IV list of parity-pinned tuples. |
| `src/game/docParityRegistry.ts` | Four rows: `census-tributum-and-classes`, `census-office-class-gates`, `damnatio-cost-and-exposure`, `http-admission-limits`. |
| `src/game/docParityRegistry.test.ts` | Imports and four `ENGINE_CHECKS` entries. |
| `docs/reviews/improvement-sprint-2/impl-docs.md` | This log. |

`src/game/docs.test.ts` was **not** modified: no guide was added and no asset changed, so its directory/H1/artwork/voice checks only needed the rows above to stay truthful. Every other impl log and report is untouched.

---

## 1. One owner per mechanic (as shipped)

| Mechanic | Canonical owner | What lives there |
| :--- | :--- | :--- |
| Census cadence, assessment, declarations, classes (labels), office gates, audit, surface | `docs/gameplay-complete-guide.md` §II | five-cycle *lustrum* from cycle 5; household assessment with the fiscus excluded; three *professiones*; Latin class labels and the inversion; rank gates 4–7; the one-cycle audit; what is not modelled |
| Census money | `docs/finance-engine.md` §I.4 | `5%` of the declared valuation, uncapped; the `15 DA` *capitis* poll; purse floor; over-declaration → `personalDebt`; the `400 / 1,000 / 2,000 / 4,000 / 8,000 DA` ladder and how class is counted; the fine/transfer distinction |
| Census & *damnatio* canon | `docs/lore-doctrine-and-culture.md` §I | abolished censorship, *Censura Perpetua* as coinage, *lustrum* as rite/period, slaves as property, the Senate *damnatio*, the Witness Chain and the four-cycle delay as ours |
| *Damnatio* rules | `docs/gameplay-complete-guide.md` §II | offices, 150 DA transfer, one strike per cycle, immediate effects, erasure, Witness Chain, exposure/shield, what it is not |
| HTTP admission | `README.md`, `docs/ai-architecture-multi-llm-and-testing.md` §I + §VI.5 | loopback bind + `HOST`, two token-bucket tiers, headers, 429 body, peer-address keying, loopback-only registry + escape hatch |

The census rate is written **once** (finance). The gameplay manual gives worked figures and links to §I.4 instead of restating the rate or the poll. The class boundaries are written once (finance); the gameplay manual names the Latin classes and the office gates and links for the ladder. No formula is duplicated.

---

## 2. Item → guide → what was verified against the engine

### 2.1 Census (t3 §1, contract §5.1/§5.2)

| Item | Where | Verified against |
| :--- | :--- | :--- |
| *Lustrum* every 5 cycles, first at cycle 5, open for the due cycle, silent honest close | gameplay, first paragraph | `CENSUS_INTERVAL_CYCLES = 5`, `nextCensusCycle = lastCensusCycle + 5`, `censusDue = vetted && cycle >= next`, `stepCensus` closes when `cycle > scheduled` |
| Assessment: purse + slaves + 200/beast + 300/plant + 200/active route − personal debt, floor 0, fiscus excluded | gameplay, "What the Chancery reads" | `assessCensusWealth` (pets × `CENSUS_BEAST_VALUE`, plants × `CENSUS_PLANT_VALUE`, active routes × `CENSUS_ROUTE_VALUE`, `slaveValue`, `personalDebt`, `Math.max(0, …)`); `2,964 = 1,450 + 314 + 600 + 200 + 400` |
| Honest / low 60% / high 150%, class from the declared sum | gameplay, *professiones* table | `declarationMath` (`CENSUS_LOW_FACTOR 0.6`, `CENSUS_HIGH_FACTOR 1.5`, `Math.round`); worked values 2,964/1,778/4,446 and classis tertia/quarta/secunda |
| Tributum 5% uncapped, 15 DA poll at class 0, purse floor, over-declaration → debt | finance §I.4 | `CENSUS_TRIBUTUM_RATE 0.05`, `censusTributum`, `CENSUS_CAPITIS 15`, `paid = min(purse, tributum)`, debt only for `high` |
| Class ladder and inverted numbering | finance §I.4 + gameplay "The classes" | `CENSUS_CLASS_THRESHOLDS [400,1000,2000,4000,8000]`, `censusClassFor`, `censusClassLabel` |
| `+2` Dominance on a new peak class, never clawed back | gameplay "The classes" | `CENSUS_DIGNITY_DOMINANCE 2`, `dignity = class > peakClass`, `peakClass` never lowered |
| Office gates ranks 4–5 → class 2, 6 → 3, 7 → 4; grandfather | gameplay "Office gates" | `CENSUS_OFFICE_MIN_CLASS {4:2,5:2,6:3,7:4}`, `censusOfficeShortfall` returns null at `lastCensusCycle === 0`, label-derived sentence |
| Heat as words only; audit one cycle later; fine ≤ 200 (half, capped); +8 suspicion; class −1; gated seat vacated; unlocks/stage frozen | gameplay "The censor's standing and the audit" | `censusTierWord` bands, `CENSUS_AUDIT_THRESHOLD 50`, `applyAudit` (`CENSUS_FINE_RATE 0.5`, `CENSUS_FINE_CAP 200`, `CENSUS_AUDIT_SUSPICION 8`), `unlockedOfficeIds`/`progressionStage` never written |
| *Nota censoria* in Chronicle + *Culturae* `Exemplum Infamiae` | gameplay, last audit line | `applyAudit` `polityChronicle` row + `appendCulturaeEvent(category 'Exemplum Infamiae')` |
| Not modelled list (no screen/censor/land register/Senate/amendment/RNG; inventions labelled) | gameplay "What is not modelled" | contract §1.10; `CENSUS_OFFICE_MIN_CLASS` has no rank 0–3 key; no new office/currency/union member in `types.ts` |

Surfaces named in the gameplay manual exactly as t5 shipped them: **The Lustrum** in Polity → Offices (docket open / closed standing line, three cards, shared audit sentence, Rite of Consequence), and the refusal text reaching the existing office dossier.

### 2.2 *Damnatio Memoriae* (t3 §2, contract §5.1)

| Item | Where | Verified against |
| :--- | :--- | :--- |
| Offices Archivist / Custos Umbrae / Imperator, no authority grant | gameplay, opening paragraph | `DAMNATIO_OFFICES`, `damnatioEligibility` |
| 150 DA purse → fiscus, one strike per cycle | gameplay, first bullet | `DAMNATIO_COST_DA`, `imperialTreasury + 150`, cycle guard |
| Influence `25`, Opposition `6`, Ethical `8`, Shadow `3`, debt `1`, no deed | gameplay, "At the strike" | `DAMNATIO_*` constants, `applyDamnatio` state patch, no `recordDeed` call there |
| Up to 3 naming entries erased, lacuna always written | gameplay, "Erasure" | `DAMNATIO_MAX_ERASURES`, `entryNamesTarget`, lacuna prepend |
| Witness record fields + deterministic seal + ledger statuses | gameplay, "The Witness Chain" | `DamnatioRecord`, `witnessHashFor`, `damnatioStrikes` statuses |
| Exposure at +4 cycles: standing returns, +6 Opposition, +12 suspicion, −4 Dominance, `zersetzung`/Zersetzer, Notoriety | gameplay, "Exposure" | `DAMNATIO_EXPOSURE_DELAY 4`, `DAMNATIO_EXPOSURE_SUSPICION 12`, `DAMNATIO_EXPOSURE_DOMINANCE 4`, `exposeRecord` + `recordDeed('zersetzung')` (epithet `Zersetzer`, weight 16, Notoriety derived) |
| State Control ≥ 70 seals it (never surfaces) | gameplay, "Exposure" | `DAMNATIO_STATE_CONTROL_SHIELD 70`, `exposesOnCycle = 0` for shielded |
| No new screen/deed/predecessor; not *damnatio ad bestias*; the world keeps the name | gameplay, last bullet | contract §2.7–§2.8/cut lines; arena guide already owns *damnatio ad bestias* (§9.2) |

The historical/legal framing (Senate sanction; §5.3 Witness Chain; four-cycle delay as ours) is in the lore guide, with *Censura Perpetua* labelled as coinage and `censitor`/`censualis` explicitly not used as titles.

### 2.3 HTTP hardening (t4 §8, contract §3.6)

| Item | Where | Verified against |
| :--- | :--- | :--- |
| Loopback bind `127.0.0.1`, `HOST` sole override, `[security]` warning | README + annex §I | `HOST = (process.env.HOST ?? '').trim() \|\| '127.0.0.1'`, `app.listen(PORT, HOST)`, banner branch on `isLoopbackAddress(HOST)` |
| Two tiers: 60/min general, 12/min on provider routes; burst/refill | README + annex §I + §VI.5 | `GENERAL_LIMIT {60, 1}`, `LLM_LIMIT {12, 0.2}`, `LLM_ROUTES` (18 exact paths, all 18 registered in `server.ts`), mounted before `express.json` |
| `RateLimit-Limit/-Remaining/-Reset` on every `/api` response; 429 + `Retry-After` + `{error,retryAfterSeconds}` | README + annex §I/§VI.5 | middleware header writes and 429 body in `server.ts` |
| Real peer key, no `trust proxy`, XFF cannot mint a bucket, shared bucket behind a proxy | annex §I | `clientAddress` prefers `req.socket.remoteAddress`; `trust proxy` never set |
| 10-minute idle eviction | annex §I | `RATE_LIMIT_IDLE_MS = 600_000` + sweep (≤ 1/min, forced above 512 keys) |
| `POST /api/llm-config` loopback-only, exact 403 body, `LLM_CONFIG_ALLOW_REMOTE=1` hatch, `GET` open with redacted health | README + annex §I/§VI.5 | `requireLocalLlmConfig` (403 body verbatim), `GET` handler shape |
| "A limiter, not authentication" | README + annex §I | contract §9; no auth added |

No provider identifier appears in any newly written in-world prose; the vendor names in the annex are pre-existing technical documentation of the routing table.

---

## 3. Parity rows (contract §5.3, t3 §4.6)

| id | doc | pinned literals | engine check |
| :--- | :--- | :--- | :--- |
| `census-tributum-and-classes` | finance | `` `5%` of the declared valuation ``, `` `15 DA` *capitis* poll ``, `` `400 / 1,000 / 2,000 / 4,000 / 8,000 DA` `` | `CENSUS_TRIBUTUM_RATE === 0.05`; `censusTributum(100,0) === 15`; `(8000,5) === 400`; `(10000,5) === 500` (uncapped); thresholds deep-equal |
| `census-office-class-gates` | gameplay | `` **5 cycles** ``, `fourth-class valuation`, `third-class valuation`, `second-class valuation`, `one cycle later`, `` `200 DA` ``, `+8 suspicion` | `CENSUS_OFFICE_MIN_CLASS {4:2,5:2,6:3,7:4}`, `CENSUS_INTERVAL_CYCLES 5`, `CENSUS_AUDIT_THRESHOLD 50`, `CENSUS_FINE_CAP 200` |
| `damnatio-cost-and-exposure` | gameplay | `` `150 DA` ``, `` `25` ``, `` `4` cycles ``, `` `70` State Control `` | `DAMNATIO_COST_DA 150`, `DAMNATIO_INFLUENCE_DELTA 25`, `DAMNATIO_EXPOSURE_DELAY 4`, `DAMNATIO_STATE_CONTROL_SHIELD 70` |
| `http-admission-limits` | annex | `` `60` requests per minute ``, `` `12` requests per minute ``, `RateLimit-Remaining`, `LLM_CONFIG_LOOPBACK_ONLY` | `GENERAL_LIMIT {60, 1}`, `LLM_LIMIT {12, 0.2}`, `LLM_ROUTES.has('/api/swarm-deliberate')`, `LLM_ROUTES.size === 18`, bind literal `127.0.0.1` in the doc |

Two extra engine probes were added beyond the contract's table to pin prose that would otherwise drift: `LLM_ROUTES.size === 18` (the annex states a count) and `GENERAL_LIMIT.refillPerSecond`/`LLM_LIMIT.refillPerSecond` (the annex states refill rates). The interval literal `**5 cycles**` was added to the gate row so a cadence change cannot leave the manual saying five. Each row has exactly one `ENGINE_CHECKS` entry, as `docParityRegistry.test.ts` requires; a guide edit that drops a literal or a rebalance that changes a constant now fails the named test.

---

## 4. `DOCUMENTATION.md`

Updated rows (no new guide, no new directory entry):

- **README** — added “loopback bind, rate limits, loopback-only LLM registry”.
- **lore** — added “the abolished censorship, *Censura Perpetua* & the Chancery's lacuna”.
- **gameplay** — added “the Census Lustrum (classes, declarations, audit)” and “*Damnatio Memoriae*”.
- **finance** — added “the Lustrum *tributum*”.
- **§IV Documentation Contract** — the pinned-tuple sentence now also names the census tributum/class gates, the *damnatio* cost/exposure and the HTTP admission limits.

---

## 5. Verification evidence

```bash
./node_modules/.bin/tsx --test src/game/docs.test.ts src/game/docParityRegistry.test.ts
# tests 34, pass 34, fail 0 — includes the 4 new `doc parity:` cases and every
# directory / H1 / artwork / 91-asset / retired-name / voice / Mermaid / §-render check

npm run lint
# exit 0, no diagnostics

npm test
# tests 958, pass 958, fail 0 (954 baseline + 4 new parity rows)
```

**Top-level docs rules held without edits to `docs.test.ts`:** every `docs/*.md` still appears in `DOCUMENTATION.md`; one H1 per exposed doc; every embedded image path exists and is unique per doc; all 91 assets remain catalogued in the artwork gallery; no retired non-AP combat name or §2.10 heresy entered; the satire framing stays only in `DOCUMENTATION.md`; no pinned table was reflowed — the office matrix, the spectacle line, the Divus ladder, the tribute/upkeep table and the Chancery's Due text are byte-identical, and the new content was appended as new sections/rows.

**“Fails without the change”:** delete a new literal from a guide and the corresponding `doc parity:` test fails; change `CENSUS_TRIBUTUM_RATE`, `LLM_LIMIT.capacity` or `DAMNATIO_EXPOSURE_DELAY` without editing the guide and the engine assertion fails. The new rows are the only thing keeping the shipped numbers and the Codex aligned.

**Worked example reproduced through the real engine** (a throwaway `tsx -e` probe, no file written): a fixture with `1,450` purse + four slaves appraised `87/87/70/70` (= `314`) + two plants + one beast + two active routes produced `assessCensusWealth === 2964` and `censusDocket` options `honest 2,964 / class 3 / 148 / heat 0`, `low 1,778 / class 2 / 89 / heat 40`, `high 4,446 / class 4 / 222 / heat 17` — exactly the table printed in the manual.

---

## 6. Decisions and corrections recorded at documentation time

1. **Finance placement (§I.2 vs §I.4).** The hand-off asked for a sub-block “§I.2”; §I.2 is already *Standing Upkeep, Tribute & Per-Cycle Settlement*, a different mechanism. The tributum was written as `### 4. The Lustrum — tributum on the Declaration` at the end of §I, with a one-line pointer added at the end of §I.2. Content ownership is unchanged; only the heading number differs.
2. **t3 §4.1 asked the gameplay manual to state the 5% rate and the 15 DA poll; contract §5.1 assigns census money to finance and forbids duplicated formulas.** The contract wins: the rate, the poll, the floor and the debt rule are written once in finance, and the gameplay table carries worked amounts plus a link. This is the one place where the two hand-offs disagreed.
3. **“Declared-Coinage Doctrine” is not a named doctrine anywhere in the corpus.** Rather than invent a new doctrine, *Censura Perpetua* is flagged exactly the way *suprematia* already is — “Chancery coinage, not a classical term” — which is the established house pattern in the lore guide.
4. **Exposure wording.** t3 §4.2 says influence/opposition are “restored”; the code restores the recorded `influenceDelta` and adds a flat `+6` Opposition (which can over-restore a strike that was clamped at 0). The guide therefore says the standing returns and “Opposition rises by `6` again”, not that the exact pre-strike numbers are restored.
5. **Class numbering.** The manual states the inversion explicitly (`classis prima` is the richest) and never prints the stored integer; the UI rule that the class is shown only as a Latin label is now documented in the same section.
6. **`steps`/route list.** The annex says “18 exact routes”; that count was checked against the registered `app.post('/api/…')` list in `server.ts` — all 18 `LLM_ROUTES` exist, and no other route spends a provider call through the limiter tier.
7. **No `docs.test.ts` edit.** The contract allowed one; nothing required it. Adding a second, ad-hoc doc assertion beside the registry would duplicate the registry's job.

**Unresolved mismatches: none.** Every hand-off item in `impl-systems.md` §4, `impl-server.md` §8 and `impl-ui.md` §1–§3 is either closed above or explicitly deferred by the sprint contract (paid amendment, predecessor *damnatio*, objectives-panel cadence, auth/CORS/TLS/spend logging). No claim in the changed guides contradicts the shipped code.
