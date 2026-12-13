# Review — DOCS round 1: census, *damnatio memoriae* and HTTP hardening in the Codex

> **Task:** t11 (review, round 1) · **Reviewer:** historian (Roman historian) · **Reviewed task:** t6 (docs-engineer)
> **Date:** 2026-12-13 · **Report:** this file is the only file written by this review.
> **Method:** read-only on product code and guides. Numeric claims were re-derived from the implementing modules, not from another guide. `git log -1` still `d6a205c`; nothing committed, reset or stashed.
> **Verdict:** **needs_revision** — one medium historical error repeated in three served guides, plus three low findings. Everything else in the docs contract checks out, including the arithmetic, the parity wiring and the tests.

---

## 0. What was read

`docs/reviews/improvement-sprint-2/00-sprint-contracts.md` §5 (owner map, content rules, parity rows, `DOCUMENTATION.md` obligations) · `impl-docs.md` · `07-verification-report.md` · the changed guides (`docs/gameplay-complete-guide.md`, `docs/finance-engine.md`, `docs/lore-doctrine-and-culture.md`, `docs/ai-architecture-multi-llm-and-testing.md`, `README.md`, `DOCUMENTATION.md`) · and the code they describe: `src/game/censusEngine.ts`, `src/game/damnatioEngine.ts`, `src/game/financeEngine.ts` (`censusTributum`), `src/game/polityEngine.ts` (both gate sites), `src/game/httpRateLimit.ts`, `server.ts` (bind, limiter mount, 403 guard, banner), `src/game/docParityRegistry.ts` + its test, `src/game/deedsEngine.ts` (`zersetzung` epithet, Notoriety).

Gates re-run by me: `./node_modules/.bin/tsx --test src/game/docs.test.ts src/game/docParityRegistry.test.ts` → **34/34 pass, 0 fail**.

---

## 1. Findings

### F1 · medium · the Codex misstates which part of the class numbering is ours

**Problem.** Three served guides say the *Latin class numbering* is inverted, and one says Rome would not have numbered it the way the Codex itself does. Rome's *classis prima* **was** the richest of the five Servian classes; that is the one fact the whole ladder is named after. What is inverted is the **engine's stored integer** (0 = capite census … 5 = *classis prima*), which ascends with wealth so the code can compare valuations; the Latin ordinals are Rome's own and are used correctly everywhere in the game (`CENSUS_CLASS_LABELS`, `censusEngine.ts:73-80`). The docs translated the code's own comment ("this engine numbers classes *opposite* to Rome") into a claim about the *Latin labels*, which turns a correct implementation note into a false historical statement — and the corpus is otherwise scrupulous about exactly this (`lore-doctrine-and-culture.md` flags *Ultima ratio regum*, *chirotheca rubra*, *Ars Spirituum*).

Anchors (doc side):

- `docs/lore-doctrine-and-culture.md:72` — "*…so are the doubling class ladder and its inverted numbering (`classis prima` is the richest, **as no Roman would have numbered it**)*." Unambiguously false.
- `docs/finance-engine.md:83` — "*…and the numbering is inverted: `classis prima` is the richest.*" Self-contradictory: if *prima* is the richest, the numbering is Rome's, not inverted.
- `docs/gameplay-complete-guide.md:127` and `:140` — "*its numbering is **inverted** against Rome*" and "*the … **inverted numbering** … are Chancery inventions*". The listing order is a Chancery convenience; the ordinal ladder is not an invention.

Anchor (code side): `src/game/censusEngine.ts:14-17` (module note: the *engine* numbers classes opposite to Rome and the integer is never rendered) and `src/game/censusEngine.ts:73-80` (`capite census`, `classis quinta` … `classis prima` — the Roman ordinals, ascending wealth). This is also a deviation from the contract the task was given: §5.2 says to label *the class numbering* as ours, i.e. the index, not Rome's ordinals.

**Required fix (one clause in each of three files, no table change, no reflow).** State that the **stored class index** runs opposite to the Latin and is the Chancery's convenience, while the **Latin ordinals are Rome's**: *classis prima* is the richest class in both systems, and the engine prints the Latin, never the integer. Delete "*as no Roman would have numbered it*" (`lore:72`) and drop "*the inverted numbering*" from the inventions list (`gameplay:140`) or replace it with "*the stored class index*".

### F2 · low · a parity row pins a literal its engine check does not assert

**Problem.** `census-office-class-gates` lists **`+8 suspicion`** among its `includes` (`src/game/docParityRegistry.ts:166`) while its `ENGINE_CHECKS` entry asserts only `CENSUS_OFFICE_MIN_CLASS`, `CENSUS_INTERVAL_CYCLES`, `CENSUS_AUDIT_THRESHOLD` and `CENSUS_FINE_CAP` (`docParityRegistry.test.ts`, `census-office-class-gates` block; `CENSUS_AUDIT_SUSPICION` is not imported). A rebalance of the suspicion constant from 8 to 10 would leave the guide and the row saying `+8 suspicion` with the suite green — which contradicts `impl-docs.md` §3 ("a rebalance that changes a constant now fails the named test") and the whole point of the row. The other three new rows are internally consistent: every literal they list is asserted.

**Required fix.** Either add `assert.equal(CENSUS_AUDIT_SUSPICION, 8)` to the row's `ENGINE_CHECKS` entry (preferred — the guide states the number) or remove `+8 suspicion` from `includes` and let the gameplay guide own it as prose.

### F3 · low · *damnatio memoriae* is used as if the phrase were Roman

**Problem.** `docs/lore-doctrine-and-culture.md:74` opens "*Damnatio memoriae is the Chancery's other inheritance. The Senate's sanction erased a name…*". The **practice** is Roman and the description is defensible (posthumous sanctions, erased names, rescinded acts). The **phrase** is the modern scholarly label for it, not classical legal vocabulary — and this corpus's declared standard is to name that kind of borrowing (see the three annexations two paragraphs above). As written, a Latin-literate reader is invited to take *damnatio memoriae* as a Roman term of art.

**Required fix.** One clause: *damnatio memoriae* is the modern name for a Roman practice, retained for the same reason *Ultima ratio regum* is retained — and keep the existing "not *damnatio ad bestias*" distinction, which is correct.

### F4 · low · "so the map stays bounded" overstates the sweeper

**Problem.** `docs/ai-architecture-multi-llm-and-testing.md:25` says buckets "*idle ones are evicted after ten minutes, so the map stays bounded*". `src/game/httpRateLimit.ts:54-60,200-206` shows the mechanism precisely: the sweep runs at most once a minute **and is forced above 512 tracked keys**, but it only deletes buckets idle beyond ten minutes. The map is therefore bounded by *distinct peers seen in the last ten minutes*, not by 512 — a >512-peer flood inside ten minutes grows it. The operator doc is otherwise exact, and `impl-docs.md` §2.3 records the 512-key force correctly, so this is a one-clause precision fix: "*the sweep runs at most once a minute and is forced above 512 tracked keys; keys idle beyond ten minutes are dropped*".

---

## 2. Numeric claims re-derived from code (11 checked, 10 exact, 1 mis-framed = F1)

Every row was computed from the engine modules, not copied from another guide.

| # | Claim in the guides | Doc anchor | Code anchor | Result |
| :--: | :--- | :--- | :--- | :--- |
| 1 | Assessment = purse + appraised slaves + `200`/beast + `300`/plant + `200`/active route − `personalDebt`, floor 0, fiscus excluded | `gameplay:115` | `censusEngine.ts:65-67,99-121` | exact |
| 2 | Worked example `1,450 + 314 + 600 + 200 + 400 = 2,964` | `gameplay:115` | same, plus `fixtures`: 1,450 + (87+72+95+60) + 2×300 + 200 + 2×200 | exact (2,964) |
| 3 | Honest `148`, low `1,778` → `89`, high `4,446` → `222`; classes tertia / quarta / secunda | `gameplay:121-123` | `censusEngine.ts:45-47,196-224` (`Math.round`), `financeEngine.censusTributum` | exact (0.05×2,964 = 148.2→148; ×1,778 = 88.9→89; ×4,446 = 222.3→222; thresholds ≤1,778 give class 2 = quarta, ≤4,446 give class 4 = secunda) |
| 4 | `5%` uncapped; class-0 pays the fixed `15 DA` *capitis* poll; purse floor; only over-declaration → `personalDebt` | `finance:80-82` | `financeEngine.ts:32-44`; `censusEngine.ts:204-207` (`personalDebt` only for `high`) | exact |
| 5 | Ladder `400 / 1,000 / 2,000 / 4,000 / 8,000 DA`; class = boundaries cleared | `finance:83` | `censusEngine.ts:69,124-127` | exact |
| 6 | Office gates: ranks 4–5 → *classis quarta*, 6 → *classis tertia*, 7 → *classis secunda*; ranks 0–3 ungated; grandfather | `gameplay:129` | `censusEngine.ts:71,439-445` (`{4:2,5:2,6:3,7:4}`, `null` at `lastCensusCycle === 0`) | exact |
| 7 | Audit one cycle later: fine ≤ `200` (half the discrepancy), `+8` suspicion, one class struck, gated seat → `civis`, unlocks/stage frozen | `gameplay:131-136` | `censusEngine.ts:58-61,340-389,415-431` (never writes `unlockedOfficeIds`/`progressionStage`) | exact (pinning gap = F2) |
| 8 | Standing words: quiet <25, noted 25–49, watched 50–74, marked ≥75; audit at watched/marked | `gameplay:131` | `censusEngine.ts:56,136-142,419-424` | exact |
| 9 | `+2` Dominance once per new peak class, never clawed back | `gameplay:127` | `censusEngine.ts:63,264-266,352-357` | exact |
| 10 | *Damnatio*: `150 DA` purse→fiscus, one per cycle, influence `25`, Opposition `6`, Ethics `8`, Shadow `3`, Ethical Debt `1`, no deed; exposure `4` cycles, `+12` suspicion, `−4` Dominance, `zersetzung`→**Zersetzer**; `70` State Control seals | `gameplay:148-152` | `damnatioEngine.ts:29-44,170-231,236-311`; `deedsEngine.ts:22,37-59` (epithet `Zersetzer`, Notoriety recomputed) | exact |
| 11 | `60`/min burst 60 refill 1/s; `12`/min burst 12 refill 0.2/s; the 18 paid routes; `RateLimit-*` headers; `429 {error,retryAfterSeconds}` + `Retry-After`; `403` code `LLM_CONFIG_LOOPBACK_ONLY`; `HOST` sole bind override + `[security]` banner; `LLM_CONFIG_ALLOW_REMOTE=1` keeps the limiter | `README:59-68`, `annex:25,185,196` | `httpRateLimit.ts:42,51,54,67-93`; `server.ts:39,691-718,781-793,2569-2576` | exact (18 routes = 20 registered paths − `/api/llm-config` − `/api/docs`; limiter mounted before `express.json`; `trust proxy` never set) |

Additionally checked and sound: the audit never credits the fiscus with the fine (`censusEngine.ts:379` debits the purse only) and the *damnatio* `150 DA` **is** credited (`damnatioEngine.ts:212-213`) — the finance guide's "fine vs transfer" distinction (`finance:84`) is correct; "a *lustrum* is the closing rite … never the assessment" (`lore:72`) is correctly stated and not violated anywhere; "slaves are property, never assessed persons" holds in all three guides and in the code (`censusEngine.ts:99-121`); the Chancery-of-the-*Integritatis* attribution (`lore:70`) is consistent with that office's existing privileges (`polityEngine.ts:371-392`, "Verify cryptographic Witness Chains §5.3") and is fiction, correctly framed as such.

---

## 3. Parity, directory and tests

- **Parity rows are real and assert engine constants.** Four rows, each with an `ENGINE_CHECKS` entry, which `docParityRegistry.test.ts` requires for every id (it asserts the check exists). The checks import the constants themselves (`CENSUS_TRIBUTUM_RATE`, `CENSUS_CLASS_THRESHOLDS`, `CENSUS_OFFICE_MIN_CLASS`, `CENSUS_INTERVAL_CYCLES`, `CENSUS_AUDIT_THRESHOLD`, `CENSUS_FINE_CAP`, `DAMNATIO_COST_DA`, `DAMNATIO_INFLUENCE_DELTA`, `DAMNATIO_EXPOSURE_DELAY`, `DAMNATIO_STATE_CONTROL_SHIELD`, `GENERAL_LIMIT`, `LLM_LIMIT`, `LLM_ROUTES`) and probe behaviour where a formula is involved (`censusTributum(8000,5) === 400`, `(10000,5) === 500` for "uncapped"). The `http-admission-limits` row also pins the documented route count (`LLM_ROUTES.size === 18`), which I verified against the route table. One gap: **F2**.
- **`DOCUMENTATION.md` rows match.** All four updated rows are accurate against the guides they describe (README: loopback bind, rate limits, loopback-only registry; lore: abolished censorship, *Censura Perpetua* & lacuna; gameplay: Census Lustrum, *Damnatio*; finance: Lustrum *tributum*), and §IV's pinned-tuple sentence now names the new rows. No new guide, so no new directory entry was required.
- **Docs tests pass** (34/34, run by me): directory completeness, links, H1, artwork, Markus voice with no repeated disclaimers, the retired-mode and §2.10 guards, the canonical-tuple test, and the aether/beast single-sourcing test.
- **No pinned table reflowed.** The 22-Office Dossier Matrix, the §I.2 revenue/upkeep tables, the Divus ladder, the tithe and the lethal-spectacle tuples are untouched (diff context only; the canonical-tuple test confirms numerical identity). New material was added as new `###` sections and one appended sentence to the office-application list.
- **One canonical owner per mechanic holds.** The *tributum* rate/poll/floor/debt is written once (finance §I.4) and the gameplay manual explicitly refuses to restate it (`gameplay:125`); the class boundaries are written once and referenced; the census's cadence/declarations/gates/audit are written once (gameplay) and referenced from finance §I.4 and §VIII; the *damnatio* rules are once in gameplay, its canon once in lore; HTTP admission is the annex's §I/§VI.5 plus the operator README summary.

---

## 4. History, voice and satire

- **Census.** The Roman frame is accurate and well chosen: the censorship abolished while the census survives (consistent with the existing *Cursus Honorum* paragraph), the *lustrum* correctly defined as the closing rite and the five-year period with the explicit warning never to write "the lustrum assessed the household", slaves as property, the household rather than the fiscus, the *nota censoria* and the *lectio senatus*, and the honest admission that the **delayed audit, the doubling ladder and the fine schedule are Chancery procedures, not Roman practice** — with the exact sentence the historian asked for ("Rome marked a false declarant in person and at once"). The visible worked example is arithmetically right, which is the single best proof the prose was written against the engine. **The one exception is F1**, and it lands on the one fact the section cannot afford to get wrong.
- **Damnatio.** The erasure/retention split is exact and legible: the public record loses up to three naming entries and gains a lacuna even when nothing named the target; the Witness Chain record keeps name, title, faction, erased ids, removed influence, a deterministic seal and the reckoning cycle; exposure restores the standing and the Opposition while the sin becomes a `zersetzung` brand and Notoriety; the seal at State Control ≥ 70 is described as what it is. Satire is legible without a disclaimer ("The benefit is reversible. The sin is not."), and *damnatio ad bestias* is correctly distinguished. F3 is a labelling gap, not an error of substance.
- **Hardening.** The annex and README state bind, override, both tiers, burst/refill, header names, the 429 body, the peer-key/`trust proxy` reasoning, the loopback-only `POST`, the `LLM_CONFIG_ALLOW_REMOTE` hatch and the GET-open/no-keys rule truthfully, and — importantly — say plainly that this is **not authentication**. Register split is right: engineering truth in the annex/README, archive voice in the Codex. F4 is a precision nit.
- **No real-world harm instructions.** Everything new is in-game fiction (a tax declaration, an archive sanction) or defensive operator advice ("do not expose the port"); nothing teaches a real-world capability. Satire framing stays in the shell and the Codex, not as repeated disclaimers in the guides.

---

## 5. Scope

- Owner files per contract §5.1 are respected: 4 guides + `README.md` + `DOCUMENTATION.md` + `docParityRegistry.ts`/`.test.ts`. `docs.test.ts` was not touched, correctly (no new guide, no asset).
- No engine, UI or server file is attributable to t6; the only `src/` changes in the docs surface are the two parity files, which §5.1 assigns to this task.
- No audit-report or peer-log edits: `00-sprint-contracts.md` (02:26), `01-census-spec.md` (02:19) and `07-verification-report.md` (03:44) retain their mtimes and lengths (1,050 / 317 / 356 lines); only `impl-docs.md` (03:10) is the task's own log.
- No commits, resets or stashes; `git log -1` remains `d6a205c`.

---

## 6. Verdict

**needs_revision.** The docs task did the hard parts: the numbers are right, the fraud and its delay are described as implemented, the erasure/retention split is exact, the hardening annex is truthful, the parity rows really assert engine constants, the directory rows match and the suites are green. It fails on one thing only, but it is the thing this review exists to catch: the Codex states a falsehood about Roman class numbering in three served guides, while claiming elsewhere to be scrupulous about provenance. **F1** must be fixed (one clause per file, no table or structure change); **F2** should be closed in the same pass because it is a two-line test addition; **F3** and **F4** are precision fixes that can ride along. With those applied, the docs surface is approvable in round 2 without re-reviewing anything else.
