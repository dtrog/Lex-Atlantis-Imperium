# Review — DOCS round 2: the four round-1 findings closed

> **Task:** t16 (review, round 2) · **Reviewer:** historian (Roman historian) · **Reviewed task:** t15 (repair, docs-engineer)
> **Date:** 2026-12-13 · **Predecessor:** `review-docs-r1.md` (verdict *needs_revision*, findings F1–F4)
> **Method:** read-only on product code and guides; only this file was written. `git log -1` still `d6a205c`; nothing committed, reset or stashed.
> **Verdict:** **pass**. F1–F4 are closed with the minimum edits I asked for and no collateral drift. Round 1 had already verified the numbers, the parity wiring and the directory; this round re-checks them plus the four clauses, and found nothing new that blocks.

---

## 1. The four findings, closed

### F1 (medium) — the class numbering is now stated correctly, three times

Round 1 rejected "*its inverted numbering (`classis prima` is the richest, as no Roman would have numbered it)*" because Rome's *classis prima* **was** the richest class, and only the engine's stored integer is the Chancery's inversion.

Now, at all four anchors:

- `docs/lore-doctrine-and-culture.md:72` — "*…so is the doubling class ladder, and so is the **stored class index** that runs opposite to the Latin (**0** = *capite census* … **5** = *classis prima*) — a Chancery convenience for comparing valuations, not a Roman usage. The Latin ordinals themselves are Rome's: *classis prima* is the richest class in both systems, and the engine prints the Latin, never the integer.*"
- `docs/finance-engine.md:83` — "*The Latin ordinals are Rome's and `classis prima` is the richest class in both systems; only the **stored class index** runs opposite to the Latin (`0` = *capite census* … `5` = *classis prima*) as a Chancery convenience…*"
- `docs/gameplay-complete-guide.md:127` — "*The ladder is Latin, and the Latin is Rome's: … *classis prima* (the richest), and *classis prima* is the richest class in both systems. What is not Roman is the **stored class index**…*"
- `docs/gameplay-complete-guide.md:140` — the inventions list now reads "*the delayed audit, the doubling ladder, **the stored class index** and the fine schedule are Chancery inventions*".

Code anchor: `src/game/censusEngine.ts:14-19` (the module note that only the index is inverted and the integer is never rendered) and `:73-80` (`capite census` … `classis prima`, the Roman ordinals). The claim "the engine prints the Latin, never the integer" is true in every render path: `PolityView.tsx:2539,2545,2608` and `App.tsx:2436` all go through `censusClassLabel`, and the engine's own messages (`censusEngine.ts:267,350-452`) print `label.latin`/`gloss`. **Closed, and now more precise than my own spec asked for** — the index/ordinal distinction is explicit enough that a reader can reconcile the UI, the API and the Codex without a footnote.

### F2 (low) — the unpinned literal is pinned

`src/game/docParityRegistry.test.ts:17` imports `CENSUS_AUDIT_SUSPICION` and `:167` asserts `assert.equal(CENSUS_AUDIT_SUSPICION, 8, 'the audit adds 8 suspicion')` inside the `census-office-class-gates` engine check, which is the row that lists `+8 suspicion`. The row now pins every literal it prints. **Closed.**

### F3 (low) — the phrase is labelled as modern

`docs/lore-doctrine-and-culture.md:74` now opens: "*Damnatio memoriae is the Chancery's other inheritance. The **phrase** is the modern name for a Roman practice, retained for the same declared reason as Ultima ratio regum: the Chancery dates its post-classical inheritances honestly rather than dressing them as antiquities.*" The practice description (erased names, annulled acts) and the "*not damnatio ad bestias*" distinction are unchanged. **Closed** — and the reference is the right one, since the annexation gloss for *Ultima ratio regum* is exactly the corpus's declared device.

### F4 (low) — the sweeper is described, not just its outcome

`docs/ai-architecture-multi-llm-and-testing.md:25` now reads: "*Buckets are tracked per peer address: the sweep runs at most once a minute and is forced above 512 tracked keys; keys idle beyond ten minutes are dropped.*" Code: `SWEEP_INTERVAL_MS = 60_000`, `MAX_TRACKED_KEYS = 512` (forced when `buckets.size > MAX_TRACKED_KEYS`), `RATE_LIMIT_IDLE_MS = 600_000` (`httpRateLimit.ts:54-60,200-206`). **Closed**, and the overstatement is gone.

---

## 2. Numeric claims re-derived from code (this round)

The engine side is unchanged since round 1 — `censusEngine.ts` 454 lines, `damnatioEngine.ts` 325, `httpRateLimit.ts` 215, all with pre-repair mtimes (02:32/02:32/02:34) — so I re-derived the arithmetic rather than trusting last round's table, and re-read every number-bearing guide line.

| # | Claim (current guide text) | Doc anchor | Code anchor | Result |
| :--: | :--- | :--- | :--- | :--- |
| 1 | Assessment `200`/beast, `300`/plant, `200`/active route, appraised slaves, less personal debt, fiscus excluded | `gameplay:115` | `censusEngine.ts:65-67,99-121` | exact |
| 2 | Worked example `1,450 + 314 + 600 + 200 + 400 = 2,964` | `gameplay:115` | `assessCensusWealth`; recomputed → 2,964 | exact |
| 3 | Honest `148` / low `1,778`→`89` / high `4,446`→`222`; classes tertia / quarta / secunda | `gameplay:121-123` | `censusEngine.ts:45-47,190-224`, `financeEngine.censusTributum`; recomputed `round(0.05×2,964)=148`, `×1,778=89`, `×4,446=222`; thresholds ≤1,778 → class 2 (quarta), ≤4,446 → class 4 (secunda) | exact |
| 4 | `5%` uncapped; class-0 `15 DA` poll; purse floor; debt only on over-declaration | `finance:80-82` | `financeEngine.ts:32-44`; `censusEngine.ts:204-207` | exact |
| 5 | Ladder `400 / 1,000 / 2,000 / 4,000 / 8,000 DA`; class = boundaries cleared | `finance:83` | `censusEngine.ts:69,124-127` | exact |
| 6 | Class index `0` = capite census … `5` = classis prima; ordinals Rome's; integer never printed | `lore:72`, `finance:83`, `gameplay:127,140` | `censusEngine.ts:14-19,73-80,130-133`; UI `censusClassLabel` at `PolityView.tsx:2539,2545,2608`, `App.tsx:2436` | exact (F1's fix) |
| 7 | `+2` Dominance once per new peak, never clawed back | `gameplay:127` | `censusEngine.ts:63,264-266,352-357` | exact |
| 8 | Gates ranks 4–5 → fourth class, 6 → third, 7 → second; ranks 0–3 free; grandfather | `gameplay:129` | `censusEngine.ts:71,439-445` | exact |
| 9 | Audit one cycle later; fine ≤`200` (half); `+8` suspicion; one class struck; seat → `civis`; unlocks/stage frozen | `gameplay:131-136` | `censusEngine.ts:56-61,340-389,415-431` | exact |
| 10 | *Damnatio*: `150 DA` transfer, one per cycle, `25` influence, `6` Opposition, `8` Ethics, `3` Shadow, `1` Debt, no deed; `4` cycles; `+12` suspicion; `−4` Dominance; `zersetzung`→**Zersetzer**; `70` State Control seals | `gameplay:148-152` | `damnatioEngine.ts:29-44,168-231,236-311`; `deedsEngine.ts:22` | exact |
| 11 | `60`/min burst 60 refill 1/s; `12`/min burst 12 refill 0.2/s; 18 paid routes; `RateLimit-*`; `429 {error,retryAfterSeconds}`; `403 LLM_CONFIG_LOOPBACK_ONLY`; `HOST` default + `[security]`; sweep 60 s / forced >512 / 10-min idle | `README:59-68`, `annex:25,185,196` | `httpRateLimit.ts:42,51,54-60,67-93,200-206`; `server.ts:39,691-718,781-793,2569-2576` | exact (F4's fix included) |

Not re-litigated but re-asserted by the suites: the fine is debited from the purse only and never credited to the fiscus (`censusEngine.ts:379`), while the *damnatio* `150 DA` **is** credited (`damnatioEngine.ts:212-213`) — the finance guide's fine-vs-transfer sentence is still right.

---

## 3. Parity, directory and tests

- **`docs.test.ts` + `docParityRegistry.test.ts`: 34/34 pass** (run by me after the repair). That covers directory completeness, links, one H1, artwork, the Markus-voice guard, the retired-mode/§2.10 guards, the canonical-tuple test and all 19 registry rows.
- **Full unit suite: 958/958 pass** (run by me; no regression, no new red).
- **Parity rows assert engine constants.** The four new rows are unchanged by the repair (`docParityRegistry.ts` mtime 03:09, pre-repair) and now the fourth row's literals are fully pinned (F2). Each row's `ENGINE_CHECKS` imports the constants and, where a formula exists, probes behaviour (`censusTributum(8000,5) === 400`, `(10000,5) === 500` for "uncapped", `LLM_ROUTES.size === 18`).
- **`DOCUMENTATION.md` rows match** and were not touched by the repair (mtime 03:08): README (loopback bind, rate limits, loopback-only registry), lore (abolished censorship, *Censura Perpetua* & lacuna), gameplay (Census Lustrum, *Damnatio*), finance (Lustrum *tributum*). No new guide, so no new directory entry.
- **No pinned table reflowed.** The repair only rewrote sentences inside the sprint's new sections: `git diff -U0` shows **zero** added/removed lines touching the *Imperator Atlantis* dossier row or the `IMPERIAL_UPKEEP_REVENUE_SHARE` table, and the canonical-tuple test is green.
- **One canonical owner per mechanic still holds.** The *tributum* rate/poll/floor/debt is written once (finance §I.4) and the gameplay manual refuses to restate it; the boundaries and the class-counting rule once (finance) with the manual linking; cadence/declarations/gates/audit once (gameplay); canon once (lore); admission once (annex) plus the operator README summary.

---

## 4. History, voice, satire

- **Census.** The Roman frame is now defensible in every sentence: the census survives an abolished censorship, the *lustrum* is the closing rite and the period and never the assessment, slaves are property, the household (not the fiscus) is assessed, the *nota censoria* and *lectio senatus* are correctly described, and the delayed audit, the doubling boundaries **and the stored index** are labelled as Chancery practice while Rome's ordinals are left intact. The sentence "Rome marked a false declarant in person and at once" is retained, which is what makes the invented delay legible as satire rather than error.
- **Damnatio.** The erasure/retention split is exact and now correctly framed as a Roman practice under a modern name; the Witness Chain, the deterministic reckoning, the State-Control seal and the `zersetzung`→**Zersetzer** brand are described as implemented, and *damnatio ad bestias* is distinguished.
- **Hardening.** Bind, override, both tiers with burst/refill, headers, 429/403 shapes, peer-key reasoning, the loopback-only registry with its escape hatch, the sweeper mechanism and the explicit "not authentication" caveat are all truthful, with the register split intact (operator README and technical annex in engineering prose; Codex in archive voice).
- **Satire legible, no real-world harm instructions.** "Silence is an honest declaration", "the benefit is reversible; the sin is not", and "the archive is not a court; it is a press" carry the critique without a disclaimer, and nothing new teaches a real-world capability. `docs.test.ts`'s voice/no-boilerplate guard passes over the new sections.

---

## 5. Scope

- The repair touched exactly five files, all owner files in sense of contract §5.1: `docs/lore-doctrine-and-culture.md`, `docs/finance-engine.md`, `docs/gameplay-complete-guide.md`, `docs/ai-architecture-multi-llm-and-testing.md`, `src/game/docParityRegistry.test.ts` (all mtime 03:48:43; nothing else in the tree moved).
- Two of those (`gameplay`, `finance`) were missing from the repair task's structured in-scope list but were **explicitly required by my round-1 finding F1** ("one clause per file" across the three served guides). I sanctioned them then and sanction them now; the task-scope contradiction is the contract's, not the implementer's, and should not be recorded as a scope violation at integration.
- No engine, UI or server file changed after round 1 (mtimes 02:32–02:34; line counts identical), so no product behaviour moved under the docs fix. No peer report or audit report was edited (`00-sprint-contracts.md` 02:26, `01-census-spec.md` 02:19, `07-verification-report.md` 03:44, `review-docs-r1.md` unchanged). No commits, resets or stashes.

---

## 6. Verdict and residual notes (no action)

**pass.** The docs surface tells the truth about the census, the *damnatio* and the hardening; the numbers were re-derived from code again this round; parity rows assert engine constants (including the literal that was loose); the directory rows match; the suites are green; no pinned table moved; and the historical claims are now defensible line by line, with every invented part labelled as ours.

Two non-blocking observations for the record:

1. `gameplay:127` says "*classis prima (the richest), and classis prima is the richest class in both systems*" — the point is made twice in one sentence. Correct, merely redundant; no change requested.
2. `lore:70`'s attribution of the census to "the Chancery of the *Concilium Integritatis* (§2.5)" remains fiction with no engine consumer, which is consistent with that seat's existing privileges (`polityEngine.ts:371-392`, Witness-Chain verification) and is the kind of in-world attribution the Codex is allowed to make. Only worth a marginalia line if a future sprint adds censor mechanics.

With this, the documentation gate for sprint 2 is closed from the historian's side.
