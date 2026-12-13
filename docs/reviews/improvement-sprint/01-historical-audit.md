# 01 — Historical Audit: Rome, Law, and the Machinery of Tyranny

> **Auditor:** lore-historian (delegated expert) · **Task:** t2 · **Date:** 2026-12-13
> **Repo:** `/Users/damientrog/antigravity/Lex-Atlantis-Imperium` (HEAD `4145777` + uncommitted tree)
> **Method:** read-only on product code; anchors verified by reading the current working tree, not HEAD. The only file written is this report.
> **Shared evidence:** `docs/reviews/improvement-sprint/00-recon-map.md` (read after the recon landed); `04-machiavellian-audit.md` and `05-narrative-audit.md` read to avoid duplicate asks.

---

## Scope & method

**Read:** `CLAUDE.md`; `DOCUMENTATION.md`; `docs/lore-doctrine-and-culture.md`; `docs/gameplay-complete-guide.md`; `docs/finance-engine.md`; `docs/feature-overview-good-and-evil.md`; `docs/zersetzung-and-propaganda.md`; `src/game/polityEngine.ts` (the 22 dossiers, `DOCTRINAL_OFFICES:255`, `checkOfficeEligibility:1331`); `src/game/strategyEngine.ts` (`computeOppositionIndex:161`, `hasLegislativeAuthority:2687`, `petitionLaw:2714`, `repealImperialLaw:2744`, `accuseOfCrime:1442`, `advanceGlobalCycle:3654`); `src/game/financeEngine.ts` (`transferToPersonal:231`, `stepImperialFinance:287`); `src/game/optimizedCodex.ts`; `src/game/expandedDoctrineLore.ts`; `src/game/imperialDictates.ts`; `src/game/data.ts`; `src/game/audienceEngine.ts`; `src/game/culturaeEngine.ts`; `src/game/companionLore.ts`; `src/game/types.ts`; plus targeted greps.

**Not done:** I did not run the test suite or the build (the verifier's gate; recon baseline is lint 0, 891/891). I did not play the game. I have no browser.

**Limit to keep in mind:** the tree is mid-feature (aether-upkeep work in `financeEngine.ts`, `strategyEngine.ts`, `WarTableView.tsx`). Line numbers below are current-tree anchors; re-check before editing.

**Corrections (post-draft, see §H).** Two absence rows were wrong, both caught by the documentary writer: (a) *Quod Principi Placuit, Legis Habet Vigorem* **is** shipped, title-cased at `src/game/companionLore.ts:31` — a case-sensitive lowercase grep missed it; (b) *Cursus Honorum* **is** shipped as a UI label (five hits in `src/components/**`). The table below therefore counts **engine / UI / guides / corpus** separately instead of scanning only `src/game` + top-level docs; every absence claim was re-run under that four-surface, case-insensitive method, and the corrected table is the authoritative version.

**Absence check** (case-insensitive; `*.test.ts`, `docs/agents/` and `docs/reviews/` excluded; counts are hits across **engine** = `src/game/**` + `server.ts` + `App.tsx`, **UI** = `src/components/**`, **guides** = top-level `docs/*.md` + `DOCUMENTATION.md`, **corpus** = `public/assets/**`). A term can be *named* and still have no mechanic — the last column says which.

**Matching note.** Counts use the regex in the *Match* column, so some rows include inflected forms (*Senator*, *Aerarii*, *triumphed*) while others are exact phrases. Compare within a row, not across rows: exact `senate` alone is engine 10 / guides 2, and exact nominative `aerarium` in guides is 0 — the two `Aerarii` hits are the §A.5 *Divisio Aerarii* name and the *Collegium Iuris & Aerarii*. Stems are chosen to represent an institution's word-family, not to manufacture a contrast.

| Term | Match (case-insensitive) | Engine | UI | Guides | Corpus | What actually exists |
| :--- | :--- | :--: | :--: | :--: | :--: | :--- |
| `census` | `\bcensus\b` | 0 | 0 | 0 | 0 | None — no declaration, no assessment, no *lustrum* |
| `cursus honorum` | `cursus honorum` | 0 | **5** | 0 | 0 | UI labels only (`PolityView.tsx:1392`, `:2459`; `OfficeApplicationBanner.tsx:11/38/51`); undefined in the Codex, untimed in the engine |
| `comitia` | `\bcomitia\b` | 0 | 0 | 0 | 0 | None — "civic assemblies" (`polityEngine.ts:283`) is a privilege string, not a body |
| `tribunus` / `tribune` | `\btribunus\b\|\btribune\b` | 0 | 0 | 0 | 0 | None — "tribunal" exists, the tribune does not |
| `consul` | `\bconsul\b\|\bconsules\b` | 0 | 0 | 0 | 0 | None |
| `praetor` | `\bpraetor\b\|\bpraetura\b` | 1 | 1 | 0 | 0 | Title only: `Praetor Mandatus` mission designation (`imperialMissionEngine.ts:185`); `TF-PRAETOR` swarm badge |
| `censor` | `\bcensor\b\|\bcensoria\w*\b\|\bcensura\b` | 0 | 0 | 0 | 0 | None as an office; the word appears only as a verb ("censor content", §7.5) |
| `aedile` | `\baedile\b\|\baedilis\b` | 0 | 0 | 0 | 0 | None |
| `quaestor` | `\bquaestor\w*\b` | 3 | 0 | 4 | 0 | Epithet/designation only: `Quaestor Veritatis` (`polityEngine.ts:447`), `Quaestor Aerarii` (`imperialMissionEngine.ts:262`), `Quaestor Animi` caption; no quaestorship |
| `proscriptio` | `\bproscripti\w*\b` | 0 | 0 | 0 | 0 | None |
| `clientela` / `cliens` / `sportula` | `\bclientela\b\|\bcliens\b\|\bclientes\b\|\bsportula\b` | 0 | 0 | 0 | 0 | None; "patron" is background flavour only (`characterGeneration.ts:82`) |
| `annona` | `\bannona\b\|\bannonae\b` | 1 | 0 | 0 | 0 | One companion-lore parallel, *Cura Annonae* (`companionLore.ts:189`); no grain mechanic |
| `aerarium` | `\baerarium\b\|\baerarii\b` | 4 | 0 | 2 | 10 | Doctrine/office/collegium names only (§A.5 *Divisio Aerarii*, *Custos Ancorarum & Aerarii*, *Quaestor Aerarii*, *Collegium Iuris & Aerarii*); no public-treasury ledger |
| `damnatio memoriae` | `damnatio memoriae` | 0 | 0 | 0 | **1** | The founding corpus mandates a "cryptographic *damnatio memoriae*" (`public/assets/aistudio/2025-10-28_token_optimized_logs_openrouter.md:719`) and nothing implements it |
| `triumph` | `\btriumph\w*\b` | 9 | 2 | 1 | 4 | Flavour only (`Amphitheatrum Triumph` title, "triumphed", civic-triumph parallels); no triumph ceremony |
| `senate` | `\bsenat(e\|or\|ors\|us)\b` | 11 | 3 | 5 | 1 | Copy only; **no** `senate` field in `CampaignState` (`types.ts`), no body |
| `patria potestas` | `patria potestas` | 0 | 0 | 4 | 0 | Doctrine only (`family-relationships.md:13-15`); no household-power mechanic |


Why this matters before the findings: most of Rome's load-bearing political institutions have **no mechanic**, while the prose and the UI invoke them constantly — one (*Cursus Honorum*) is even a button label. The game's thesis is "power corrupts, the Empire must not rise again" — and the corruption of a *republic* is only legible if the republic's machinery is on stage long enough to be hollowed out.

---

## A. Authenticity defects (things that read as accident, not satire)

### H1 · P1 · confidence high · The Republic is invoked but never institutionalised

**Evidence.**
- The ladder the UI already calls ***Cursus Honorum*** (`PolityView.tsx:1392`, `:2459`; `OfficeApplicationBanner.tsx:38`, `:51`) is a Chancery/guild bureaucracy: `DoctrinalOfficeId` (`types.ts:980-1004`) contains no consul, praetor, censor, tribune, aedile or quaestor as offices. It contains **Bartender** (`polityEngine.ts:639`), **Chemist** (`:664`), **Scientist** (`:517`), **Psychiatrist** (`:614`), **Archivist** (`:565`), **Debt Collector** (`:493`), alongside genuine Roman roles (*libitinarius*, *carnifex*, *speculator*) and Chancery inventions (*Legifer*, *Custos Umbrae*). No shipped guide defines *Cursus Honorum* at all (0 guide hits), so the UI promises a Roman institution the Codex never explains.
- The only legislative body is **the Curia**, and it is purchasable: `petitionLaw` charges `120 DA` and requires `dominance ≥ 20` then lets Markus carry the law to the Curia (`strategyEngine.ts:2692`, `:2714`, `:2730`); `repealImperialLaw` requires the Imperator and `150 DA` to "buy the Curia's silence" (`:2736`, `:2744-2765`), adding `+10 oppositionPower`.
- The same body is called three things: **Curia** (`strategyEngine.ts:2703`), **Senate docket** (`audienceEngine.ts:238-239`), **civic assemblies** (`polityEngine.ts:283`, the `civis` privilege). No state backs any of them (`grep senate` in `types.ts` = 0).

**Why it matters.** Rome's political engine was the contest between the Senate/optimates and the popular assemblies — the *comitia* that elected magistrates and passed *plebiscita*, and the tribune who could stop the whole machine with one word. This game caricatures the oligarchic side well ("the Curia pockets its silver" is a good line, and historically apt: Roman law and office were for sale), but there is **no popular pole at all**. Without one, the player only ever corrupts a body that was already purchasable; there is nothing republican left to corrupt, and the satire loses its arc. The three-name drift also reads as authorial accident, not as a Chancery euphemism — and because docs are gameplay, a player told they may "vote in civic assemblies" will look for assemblies and find none.

**Recommended change.**
1. **Cheap, do this sprint (NARRATIVE):** one canon paragraph in `docs/lore-doctrine-and-culture.md` (Vol. II or Vol. 9999) that (a) **defines *Cursus Honorum*** once — the UI already labels the ladder, so the Codex must not leave the term unexplained (05 terminology row 17) — and (b) states that the historical *cursus honorum* was abolished and the doctrinal offices replaced it. The Imperium should *admit its own usurpation*, which converts the gap into characterisation. Then unify the vocabulary: the body is the **Curia**; "Senate" is its barbarian-era name; "civic assemblies" means the *comitia*, and either they exist or the `civis` privilege text is corrected (`polityEngine.ts:283`). No new term is introduced — the label ships already.
2. **If SYSTEMS has room (M):** add the *comitia* as a second resolution path on the **same** law flow (no new screen): `petitionLaw`/`enactImperialLaw` get an `appealToAssembly` branch paid in `arenaRecord.crowdFervor` + `oppositionPower` instead of `dinarii`, passing only above a crowd threshold and buying `+tyranny`/`+ethicalDebt` (demagogy). The popular road is cheap, volatile, and humiliating to the Curia. This pairs directly with O1 and gives the Republic its two poles.
3. **Do not add offices this sprint.** `DoctrinalOfficeId` ids are persisted in saves (`types.ts:980`) and the 22-row matrix is parity-pinned (`docs.test.ts:355`). Adding a *censor* is an M-sized change that belongs in the census sprint (O2), where its mechanics already live.

**Player-facing effect:** the Curia stops being a fee and becomes one of two constituencies; the ladder reads as a coup, not a HR org chart.
**Effort:** S (canon + vocabulary) / M (assembly branch). **Risk:** new political branch can stall progression; keep the assembly threshold reachable and cap one assembly appeal per cycle.
**How to verify:** unit test that a law can pass via assembly at low `dinarii` but high fervor; `npm test` (docs tests) after the vocabulary edits; grep that no screen says "civic assemblies" without a body.

---

### H2 · P1 · confidence high · *Votum Suspensivum* and *Interdictum Temporale* are canon-only

**Evidence.** `docs/lore-doctrine-and-culture.md:21` lists **§2.7 *Votum Suspensivum*** and **§2.8 *Interdictum Temporale*** under Volumen II. Repo-wide grep for `suspens`/`interdict` returns **only that table row** — no engine function, no state, no UI. These are precisely the Roman safeguards of the Republic: the tribune's *intercessio* (a veto that suspends a magistrate's act) and the *iustitium* (a suspension of public business). The canon promises a real opposition mechanism and ships none.

**Why it matters.** This is the cheapest possible route to the game the historian wants: a legal brake the player must buy, break, or override with *Lex Ultima* (§10) — the exact arc the Codex keeps describing. Right now the only comparable brake is the Ethics seat's vote at investiture, which is a personal gate, not a political one.

**Recommended change.** Wire both into existing gates, no new screen:
- **Suspensive veto:** one pending enactment or investiture per cycle can be *held* (not vetoed) for one cycle; the holder is a Curia seat or a tribune-analogue office, and the player can lift it with `§10.1` (cost: `oppositionPower`, `tyranny`, and a legacy/parity note). Anchor: `strategyEngine.ts:2714` `petitionLaw`, `polityEngine.ts:1485`-region investiture; reuse `oppositionPower` and `alignment.tyranny`.
- **Temporal interdict:** freeze one system for one cycle (trade-route yields or a single office power), at a legitimacy cost — the *iustitium* was a political strike, and it should read as one.
- If the sprint will not fund it, correct the table to mark both clauses **doctrine-only** rather than leaving docs claiming a mechanic (docs are gameplay — this is the same rule the round-3 Goldfish review used for inert mechanics).

**Player-facing effect:** the first time the Curia holds the player's decree, the constitution stops being decoration.
**Effort:** M to wire, S to correct docs. **Risk:** could feel like arbitrary stalls; keep it rare (one hold per cycle) and always show the counter-lever in `markusBriefing`.
**How to verify:** test that a held law resolves next cycle and that `§10.1` override moves the expected counters; docs/parity row for any new value.

---

### H3 · P2 · confidence high on the motto, medium on the two Latin borrowings · Dated and foreign Latin presented as Roman constitutional heritage

**Evidence.**
- **§10.1 *Ultima ratio regum*** is the **Bourbon cannon motto of Louis XIV** ("the last argument of kings"), an early-modern absolutist tag. It is used as the Principium of the emergency-powers clause in `src/game/optimizedCodex.ts:247`, `src/game/imperialDictates.ts:188`, `src/game/data.ts:1217`, `src/game/culturaeEngine.ts:172`, and the Vol. X table in `docs/lore-doctrine-and-culture.md:29`.
- ***Chirotheca Rubra*** (Gate III of the succession protocol, `docs/lore-doctrine-and-culture.md:113`) — *chirotheca* is a post-classical/medieval word for a glove (classical *manica*).
- ***Ars Spirituum Discernendi*** (*Codex Occultus*, `src/game/expandedDoctrineLore.ts:177`) is the language of 16th-century Catholic discernment-of-spirits (Ignatian) rather than Roman law.

**Why it matters.** The archive's authority rests on Roman constitutional memory; the game is disciplined about flagging its own coinages (`docs/lore-doctrine-and-culture.md:50`: "*suprematia* is an imperial coinage, not a grammarian's term") — which is exactly the right move. An unflagged Bourbon motto and an Ignatian phrase are a different class: they are real historical borrowings with real provenance, and the Codex presents them as Vol. X and Vol. XIX respectively. A historically literate player feels the seam; worse, the game's own satire of absolutism loses a little sting when its absolutist maxim is not actually Roman.

**Recommended change (cheapest, and thematically better than deletion).** One in-world line, in Vol. X and in the *Codex Occultus* note, that the Chancery **annexed** these formulations from barbarian law and the defeated Church — the Imperium already boasts that *Ius Barbarorum* is void (§0.6); stealing its enemies' slogans is perfectly in character and turns a provenance error into a doctrinal joke. If a genuinely Roman maxim is wanted in parallel, **Cicero, *De Legibus* III.3.8: *salus populi suprema lex esto*** is the authentic formula and it is the exact structure the game already mutated into *Voluntas Imperatoris suprema lex* (§0.1) — the substitution of the sovereign's will for the people's safety is the thesis in five words. Do not silently replace the motto; test strings may pin it (`culturaeEngine.ts:172` `clauseRef`).

**Player-facing effect:** the archive's Roman claim becomes defensible line by line.
**Effort:** S. **Risk:** docs.test may pin some of these strings; coordinate with NARRATIVE.
**How to verify:** `npm test`; grep for `Ultima ratio` and the two borrowings after editing.

---

### H4 · P2 · confidence high · Office Latin register: one grammar slip, one non-word, two English titles, one gender slip

**Evidence.**
| Anchor | Current | Problem | Fix |
| :--- | :--- | :--- | :--- |
| `polityEngine.ts:302` | *Agentis Examinationis* | genitive + genitive; a title needs the nominative *agens* | **Agens Examinationis** |
| `polityEngine.ts:398` | *Praefectus Manus Velium* | *velium* is not a Latin word (*velum, -i* "veil"; *velamen, -inis* "covering") | *Manus Velorum* / *Manus Velaminis* — but see captain decision, the faction name is branded |
| `polityEngine.ts:716`, `:741` | *Undertaker of the Marble*, *Agent of the Commissio Securitatis* | the only two English `latinTitle`s among 22 dossiers; docs quote them as the office's "Titles" (`docs/family-relationships.md:201`, `docs/zersetzung-and-propaganda.md:65`); rendered at `PolityView.tsx:1019` and `CouncilView.tsx:536`, passed as `speakerTitle` at `CouncilView.tsx:304,391` | owned by 05-N9: ***Libitinarius Marmoris*** and ***Agens Commissionis Securitatis*** |
| `beastLabEngine.ts:667/673/676`, `artworkCatalog.ts:318` | *Legio Superorganico* | *legio* is feminine; *superorganico* is Italianate masculine | **Legio Superorganica** — already owned by 05-N9; do not duplicate the accepted item |

**Why it matters.** The archive's authority is its main asset, and these are small seams that a Latin-literate player sees instantly. The game's declared policy (deliberate coinage, flagged in-world) is a legitimate defence for *suprematia*; it does not cover a genitive slip or an English title in a Latin dossier. Fixing four strings is cheap polish with a real return in perceived craft.

**Recommended change:** 05-N9 now owns all three office strings (it has chosen *Agens Examinationis*, *Libitinarius Marmoris*, *Agens Commissionis Securitatis* and verified the render sites); do **not** open a competing accepted item — this table is the historical input to N9. Escalate *Manus Velium* alone to the captain as a brand decision (below).

**Player-facing effect:** the dossiers read as one chancery, not a localisation pass.
**Effort:** S. **Risk:** low; check `docs.test` office pins before touching display titles.
**How to verify:** `npm test`; grep for the old strings; no save ids are affected (display fields only).

---

## B. Strategic-depth opportunities (institutions Rome had and the game could absorb)

Ranking principle: impact on the thesis (power corrupts; the Empire must not rise again) × reusability of existing state × effort.

### O1 · P1 · Annona and the urban plebs: give the crowd a price

**Evidence.** `arenaRecord.crowdFervor` is a persistent 0–100 popularity stat (`types.ts:859`), incremented by arena/race spectacle (`strategyEngine.ts:2992-2998`, `raceEngine.ts:1067`, `madchenEngine.ts:106`), read only by the tavern (`tavernEngine.ts:44`) and arena systems. It **never decays** and **never touches politics**: `computeOppositionIndex` (`strategyEngine.ts:161-168`) reads only `rivalFactions[].influence` plus `notoriety`. Rome would say the crowd is the one variable the game forgot.

**Why it matters.** *Cura annonae* (the grain supply) was the emperor's chief domestic mandate, and *frumentationes* (the dole) plus the games were the explicit purchase of urban quiet — Juvenal's *panem et circenses* is the game's own line (`companionLore.ts:140`: "Give the plebs blood and bread"). The game models the blood and not the bread. Making the city a constituency is the single highest-leverage historical addition available, because it turns the arena from a dominance faucet into a political budget and gives the player a reason *not* to spend every Denarius on war.

**Recommended change (no new screen).**
- In `advanceGlobalCycle` (`strategyEngine.ts:3654`): decay `crowdFervor` each cycle by a few points (games are a treadmill, as in Rome); a starving city should not stay grateful.
- Add an **annona line** to the cycle: either a `DA` subsidy (a new `annonaSubsidy` input on the War Table's existing projection) or a requirement that at least one active trade route be food/grain — the game already has routes and a resource economy (`tradeRoutes`, `RESOURCES`).
- Fold the result into `computeOppositionIndex`: low fervor adds opposition, high fervor reduces it, floored so bread cannot buy away a genuinely hostile elite. Reuse `oppositionPower`; add **no** new state if the subsidy can be derived from existing fields.
- One line of `markusBriefing` narrating the city's mood is enough for legibility; the writer's archive voice can own it.

**Player-facing effect:** a visible trade-off between the sand, the war and the city — the imperial dilemma in one number.
**Effort:** M. **Risk:** balance snowball (fervor suppression of opposition must be capped); players who dislike arena need the non-arena subsidy road, which is why annona must be DA- or route-based, not arena-only.
**Verification:** unit test for decay and opposition contribution (deterministic, no RNG); UI readout added by the UI surface later; save compatibility unaffected if no new field is added.

---

### O2 · P1 · Census: make tax and status a declaration

**Evidence.** Revenue is a flat function of the treasury and dominance: `stepImperialFinance` (`financeEngine.ts:287-293`) computes `round(0.10 × amsTreasury) + round(dominance / 10)` plus tribute, minus upkeep — there is **no declaration** and no assessment. Office eligibility reads dominance, laws drafted, operations and the filing fee (`polityEngine.ts:1331-1389`); no property or class test exists. `census` grep = 0.

**Why it matters.** The census was the administrative spine of the Republic and Principate: every five years (the *lustrum*) citizens declared their property before the censor; the declaration fixed *tributum*, military obligation (*assidui* vs *proletarii*), the equestrian class, and — through the *lectio senatus* — membership of the Senate itself. It is the purest possible "status vs honesty" mechanic, which is this game's thesis, and it needs no new surface: the Polity Overview already shows dominance, offices and assets, and the cycle already bills the player.

**Recommended change.**
- A periodic declaration (every 5 cycles, or on each rank-up) comparing **declared wealth** to actual (`dinarii`, `imperialTreasury`, property), with three outcomes: under-declaration → tax saved now, audit risk (fine, `ethicalDebt`, office denial) later; accurate → neutral; over-declaration → *dignitas* (`dominance`) and easier office/triumph eligibility, at a higher tax bill.
- Implement as a pure `censusEngine.ts` (+ colocated test) called from `advanceGlobalCycle`; store one optional top-level `census` object — the exhaustive `CampaignState` normalizer registry (`saveSystem.ts:372`) will force the repair path at compile time, which is the right constraint.
- Tie the censor to the institution: if H1's *censor* office is ever added, it is this mechanic's home. Do **not** add an office this sprint (parity-pinned matrix, persisted ids).
- Answer to recon Q3: the current stage machine gates the *domus* behind office rank/dominance (`progressionGuide.ts:132`), inverting Rome, where the *domus* and *patria potestas* were the **base** of elite power, not a reward for office. The census class is the historically correct hinge that ties marriage, office and tax together; making `censusClass` (not a new stage) a requirement on high offices repairs the inversion without reordering the 5-stage loop.

**Player-facing effect:** every fifth cycle the player chooses between a smaller bill and a bigger name.
**Effort:** M. **Risk:** taxes already bite (upkeep was recently added); the census must be legible and occasionally optional, and the audit consequence must appear one cycle later but in `markusBriefing`, not silently.
**Verification:** census unit tests for under/accurate/over declaration; a save-repair test for a missing `census` field; no change to the revenue formula's existing constants without a parity row.

---

### O3 · P2 · Aerarium vs fiscus: settle the public budget, then let the player steal from it

**Evidence.** The finance guide states plainly that the canonical **§A.5 public split** (40/30/20/10) is "codified as law text and appears in no UI", and that `stepImperialFinance` takes 10% of `amsTreasury` "and never decrements or splits it; the §A.5/§A.10 allocations are display-only" (`docs/finance-engine.md:25`, `:259`). The constants exist (`optimizedCodex.ts:44-49` `AMS_CANONICAL_ALLOCATION`, `AMS_REVISED_ALLOCATION`), and embezzlement to the personal purse already exists as a one-shot (`financeEngine.ts:231`).

**Why it matters.** The fault line of the Principate was **aerarium** (the public treasury, nominally senatorial) versus **fiscus** (the emperor's purse) versus **patrimonium** (private property). The moment public money can be legally reallocated to the shadow ledger, the corruption arc becomes a monthly decision instead of a button — and the Curia's audit becomes a real threat. It also makes the §A.5 split honest, which the docs currently admit it is not.

**Recommended change:** settle revenue into the four §A.5 buckets, allow reallocation between them, and allow a public→shadow transfer at a `tyranny`/`oppositionPower` cost with an audit risk (the same shape as `repealImperialLaw`'s "buy the Curia's silence", only recurring). Optionally add **tax farming** (*publicani*): sell collection rights for immediate cash, at long-term extortion and unrest cost — the classic Roman corruption engine.

**Player-facing effect:** the budget becomes a political act, not a projection.
**Effort:** M–L. **Risk:** a second economy layer is cognitive load; the psychologist may veto. Defer if the sprint accepts both O1 and O2.
**Verification:** finance tests for bucket conservation (no money created), a test that reallocation moves opposition, docs/parity update.

---

### O4 · P2 · *Cursus honorum*: give the ladder time, iteration and prorogation

**Evidence.** Office prerequisites are a `requiresOfficeId` chain plus dominance/laws/operations/fee/ethical-debt — that is the entire `requirements` shape (`types.ts:1051-1061`), checked at `polityEngine.ts:1331-1389`. There is **no office tenure, interval or age** field anywhere in it (the word "tenure" appears only as UI prose about the reign, `CodexView.tsx:171`), so a prodigy can climb several offices in a handful of cycles. The historical *cursus honorum* (formalised by the *lex Villia annalis*, 180 BC) imposed minimum ages and intervals between magistracies; *iteratio* (re-election) and *prorogatio* (extension of a command) were the tools that later broke the Republic.

**Why it matters.** A career has political time in it. Without intervals, the 22 offices are a shopping list; with them, Markus's timetable becomes a constraint and the player must choose between a fast coup and a legitimate ascent — exactly the tension the Codex narrates.

**Recommended change:** add optional `minTenureCycles`/`intervalCycles` to `DoctrinalOfficeDef.requirements`, checked in `checkOfficeEligibility` against a new `officeHistory` (defaulted for old saves); allow one *iteratio* per office and a *prorogatio* that keeps a command's bonuses for a cycle at a legitimacy cost. Small, pure, testable.

**Player-facing effect:** the ladder becomes a career; rushing it is a choice with a price.
**Effort:** S. **Risk:** pacing regression against the existing 5-stage guide and demo walkthrough — tune conservatively and update the guided step text.
**Verification:** eligibility tests for fresh vs seasoned saves; save-repair test; docs/parity row for any displayed interval.

---

### O5 · P2 · *Proscriptio*: legalised profit from blood, and the enemies it makes

**Evidence.** The ingredients exist separately: false accusation with `+tyranny`/`+ethicalDebt` (`strategyEngine.ts:1442-1510`), a custom law that liquidates a rival charter for `+120 DA` (`data.ts:795-803`), *damnatio ad bestias* as the public sentence (`strategyEngine.ts:1562-1587`), and atrocity debt that comes due later (`atrocityDebt.ts:30-53`). There is no **proscription** — no mass, public, legally-ratified confiscation (`proscriptio` grep = 0).

**Why it matters.** Sulla's proscriptions (82 BC) and the Triumvirs' (43 BC, under the *lex Titia*) funded the state and veterans with the property of the condemned, and created a generation of enemies and heirs who never forgot. It is the purest game-able expression of "power corrupts": fast money now, a coalition later. The game already has the machinery; it lacks the decree.

**Recommended change:** a `proscriptio` decree that marks 2–3 `rivalFactions` leaders or officers, seizes their influence/assets into the fiscus, adds `tyranny` and an atrocity debt, and spawns a successor faction/heir with a vengeance agenda. Reuse `RivalFaction` (add an optional `proscribedBy`/`avengerOf` flag), `accuseOfCrime`'s charge list and `atrocityDebt`.

**Player-facing effect:** a shortcut to power that plants the war you will fight later.
**Effort:** M. **Risk:** economic runaway; cap one proscription per cycle and make the revenge deterministic (no hidden RNG).
**Verification:** test that seizure conserves value, that the avenger appears, and that opposition recomputes; save-repair for the new faction flag.

---

### O6 · P1 (cheap, high thematic return) · *Damnatio memoriae*: erase the name, not the body

**Evidence.** The game has deeds (`deedsEngine.ts`), a chronicle and *Culturae* (`culturaeEngine.ts:15`), an immutable-claim Witness Chain (§5.3, `docs/lore-doctrine-and-culture.md:24`), and 91 plates of public memory. The founding corpus already *mandates* the practice — the Concilium Integritatis promises to "perform a cryptographic *damnatio memoriae* on the former lives of the Legionaries" (`public/assets/aistudio/2025-10-28_token_optimized_logs_openrouter.md:719`) — but **no shipped engine, UI or guide implements a memory sanction** (`damnatio memoriae`: engine 0, UI 0, guides 0); the only shipped *damnatio* is *ad bestias*. The canon names the practice and the game never lets the player perform it: no erasure of a rival's deeds from the public record, no damnation of a dead sovereign's name.

**Why it matters.** *Damnatio memoriae* was a real Senate sanction — names chiselled off inscriptions, statues recut, acts annulled (Domitian and Commodus are the standard cases). It is the perfect mechanic for this game's central hypocrisy: the Imperium claims *Canonical Memory* (§5.1) and an immutable Merkle chain (§5.3), yet its Chancery rewrites the archive. The player should be able to erase a rival — or a predecessor — from the Codex, and the cost should be a *memory debt*: the Witness Chain remembers the erasure, so the sin is permanent even when the name is not.

**Recommended change:** an `eraseFromMemory` action on a defeated rival / dead sovereign, gated by office (Archivist, Custos Umbrae, or Imperator) that (a) hides their deeds/chronicle entry from the public Codex, (b) leaves a hash/marker in the Witness Chain that later events can surface (a scandal, an heir's grievance), (c) adds a small `ethicalDebt`/`oppositionPower` on discovery. Reuse `deeds`, `polityChronicle`, `culturaeEngine` and the already-documented Witness Chain — this is mostly a visibility flag plus one consequence path, not a new system.

**Player-facing effect:** the archive becomes a weapon; the player learns that erasure is not deletion.
**Effort:** S–M. **Risk:** must not silently break existing deed/chronicle tests; keep it opt-in and deterministic.
**Verification:** test that the public view hides the record, that the chain marker persists, and that discovery reverses the benefit; docs/parity note for the sanction cost.

---

### O7 · P2 · *Clientela*: patronage as an obligation engine (defer)

**Evidence.** "Patron" is flavour only: a background flaw "a rival patron" (`characterGeneration.ts:82`), a demo line "seek the Imperator's patronage" (`demoWalkthrough.ts:810`), the Curia's purchased silence. `clientela`/`cliens`/`sportula` grep = 0. `RivalFaction` (`types.ts:1671`) has influence but no obligation web.

**Why it matters.** *Clientela* was the operating system of Roman politics: the morning *salutatio*, the *sportula*, the *amici*, inherited obligation, and the gangs that could be mobilised through clients. It converts social ties into votes and votes into power — exactly the game's subject.

**Recommended change (later sprint):** a patron tag on officers/agents/companions; clients deliver mission volunteers and skill bonuses but demand per-cycle `sportula`; a patron's fall drags clients. Large (touches `polityEngine`, `lifeSimEngine`, `departments`), so **defer**; do not half-build it.

**Effort:** L. **Risk:** new surface; overlaps the machiavellian audit's faction-agency work (04-F9). Defer to a dedicated sprint.

---

## C. Answers to the recon map's historian questions

1. **Which offices are recognisable *cursus honorum* roles, invented-but-plausible, or malformed?** Recognisable Roman roles: *Libitinarius* (undertaker, `polityEngine.ts:713`), *Carnifex* (executioner, `:419`), *Speculator* (scout/guard → state security, `:738`), *Exactor Debitorum* (debt collector, `:493`), *Quaestor Veritatis* (`:444`) — the *quaestor/quaestio* pun is legitimate, keep it. (*Quaestor* also survives as a mission designation, `Quaestor Aerarii · Keeper of the Fisc`, `imperialMissionEngine.ts:262`, and *Praetor* as `Praetor Mandatus`, `:185`; these are titles, not magistracies.) Plausible inventions: *Legifer*, *Consiliarius* (Late Latin), *Magister* forms, *Custos Umbrae*. Not Roman at all (deliberate dystopian graft): Bartender, Chemist, Scientist, Psychiatrist, Archivist, Debt Collector. **No canonical magistracy exists as an office — consul, censor, tribune and aedile are entirely absent; praetor and quaestor survive only as epithets/designations.** Treat the bureaucracy as an in-world *abolition* of the *cursus honorum* (H1), not as a mistake to be papered over.
2. **Which Roman tyranny precedents map to existing engines?** *Proscriptio* → O5 (confiscation + revenge, reuse accusations/atrocity debt). *Maiestas* and *delatores* → the accusation path already exists (`accuseOfCrime`), but the **paid informer** economy is missing; if the machiavellian audit's uncertainty channel (04-F5) is accepted, the delator is its natural agent. *Damnatio memoriae* → O6 (new, cheap). *Frumentarii/agentes in rebus* → the Speculator office and `executeSpyMission`; 04-F5 already owns the uncertainty mechanic, so this report only supplies the Roman naming and recommends the courier/inspector tier be called *agentes in rebus* in fiction.
3. **Is the marriage/domus ordering historically coherent?** No: the game gates the *domus* behind office rank/dominance, while in Rome the household and *patria potestas* were the base of elite standing. Do not reorder the 5-stage loop; use the census class (O2) as the hinge that links family status, office eligibility and tax, which is both historically right and save-safe.

---

## D. Checked and sound — do not "fix" these

1. **The Declared-Coinage Doctrine.** `docs/lore-doctrine-and-culture.md:50` explicitly flags *suprematia* as an imperial coinage. That is an unusually disciplined handling of pseudo-Latin for a game and it licenses later invention — keep the device and cite it whenever a new Chancery term is minted.
2. **§0.1 *Voluntas Imperatoris suprema lex*.** A precise mutation of Cicero's *salus populi suprema lex* (*De Legibus* III.3.8): the sovereign's will replaces the people's safety. The whole game is in that transposition. Keep.
3. **§A.10 *Pecunia non olet, praesertim in umbris*.** Vespasian's line about the urine tax, repurposed for the shadow treasury (`optimizedCodex.ts:159`, `:300`). It is accurate, funny, and exactly the right kind of classical borrowing.
4. **The purchasable Curia.** *Ambitus*, *suffragium*, and the sale of *sententiae* make "the Curia pockets its silver" historically apt, not absurd. Keep the mechanism; H1 only asks for a popular counter-pole and one vocabulary.
5. **The Roman roles done right.** *Libitinarius*, *Carnifex*, *Damnatio ad Bestias* (correct term and procedure, `strategyEngine.ts:1562-1587`; rightly listed as an authentic Roman practice in `docs/feature-overview-good-and-evil.md:123`), *Amphitheatrum Atlantidis* (correct Greek i-stem genitive), *Denarius Atlantis* as base unit, *Divus* apotheosis / imperial cult (`religionEngine.ts:198`). These are the places where the fiction earns its Latin.
6. **The *Regula Octava* / *Gladiatorum Sodalitas*.** A declared Fight Club parody, framed as fiction and clearly not historical claim. Leave it alone; satire is identified by its own frame.
7. **BFT/Byzantine.** The "Byzantine Collegium" is a genuine double pun (Lamport's Byzantine Generals Problem + the Byzantine court). Keep; do not "correct" it to Roman.
8. **The Imperium's constitutional structure.** The *Lex Atlantis* corpus, the *Codex Morum*, *Ius Barbarorum*, the *Ancorae/ACTs*, and the *Concilia* are coherent fictional institutions with real Roman architecture behind them (law as *lex*, *ius*, *fas*; treaties as *foedus*). The corpus is the strongest thing in the game; new mechanics should feed it, not compete with it.
9. **The doctrine chapter's Dig. 1.4.1 motto.** `Voluntas Imperatoris · Quod Principi Placuit, Legis Habet Vigorem` (`companionLore.ts:31`, rendered at `CodexView.tsx:590`) is genuine Ulpian (*Digest* 1.4.1) — "what pleases the prince has the force of law" — the classical warrant for the whole absolutist premise. It is the best-attested line of Latin in the game; keep it and gloss it where it renders (05-N9).

---

## E. Cross-audit notes

1. **05-N9 owns the Latin-policy item.** Its finding *Legio Superorganico → Legio Superorganica* and its gloss/agreement policy are correct and broader than mine. N9 has now absorbed H4's three office strings (*Agens Examinationis*, *Libitinarius Marmoris*, *Agens Commissionis Securitatis*) with render sites; H4 is an input, not a competing item.
2. **My correction of 05 was itself wrong — the motto ships.** *Quod Principi Placuit, Legis Habet Vigorem* (Ulpian, Dig. 1.4.1) is present title-cased at `src/game/companionLore.ts:31`, rendered at `src/components/CodexView.tsx:590`, and titles §0.1 in the founding corpus (`public/assets/aistudio/2025-10-28_token_optimized_logs_openrouter.md:5549`, also `:2516`, `:641`). My "not in the repo" claim came from a case-sensitive lowercase phrase grep that could not match the title case; that is a methodological error, not an evidence gap in 05 (its `:29` anchor was two lines off and is now `:31`). The real, smaller defect is that the tag renders **without an English gloss** where it appears, which 05-N9 now covers. Lesson recorded in §H: absence checks must be case-insensitive and test the words, not one capitalisation of a phrase.
3. **04-F5 already owns the uncertainty/report-reliability mechanic.** My O7 naming note (agentes in rebus) is an input to that item, not a competing proposal. Similarly 04-F6 (provincial unrest) is *not* the same as O1 (capital plebs): provinces vs the city are different constituencies — recommend O1 first if only one is funded, since the capital is the one Rome's emperors actually feared.
4. **O3 (aerarium) overlaps 04-F8/F9 economically** (opposition and faction agency read the same numbers). If both are accepted, sequence aerarium before the suspicion-slope work, or the opposition index will have two new inputs at once.

---

## F. Needs a captain decision

1. **Brand names that are Latin errors** — *Manus Velium* (≈20 refs across code strings, docs/captions; a proper name, not a label) and *Legio Superorganico* (≈12 refs; 05-N9 recommends the fix). Recommendation: fix *Superorganica* (low risk, owned by N9) and either fix *Manus Velorum* or add a one-line in-world etymology declaring *Velium* a barbarian loan. Do not rename ids.
2. **§2.7/§2.8: wire or label?** Recommendation: wire the suspensive veto (H2) — it is the cheapest real opposition the game can get — and label the interdict if the sprint is full.
3. **H1 scope:** canon-note-only (S) vs canon note + popular-assembly branch (M). Recommendation: canon note + vocabulary this sprint; assembly branch only if SYSTEMS has a spare slot after O1/O2.
4. **Census frequency and consequence.** Recommendation: every 5 cycles, one-cycle-delayed audit, office denial rather than a fine as the primary penalty (it is a *status* system).
5. **O6 timing.** Recommendation: accept O6 this sprint if any SYSTEMS slot remains after O1/O2 — it is the highest thematic return per line of code in this report.
6. **Currency ladder.** The table in `docs/finance-engine.md:17-21` is evocative but `Atri/Argenteus`, `Umbrae/Aureus`, `Veritas/Fuscus` are an invented moral-provenance layer, not Roman denominations besides *aureus*/*argenteus*. Recommendation: **do not** rename (saves, docs, UI); if a latinist touch is wanted later, add the classical ladder (*as → sestertius → denarius → aureus*) as the physical coinage beneath the provenance layer, not instead of it.

---

## G. Ranked shortlist for the synthesis gate

| Rank | Item | Surface | Effort | Why now |
| :--: | :--- | :--- | :--: | :--- |
| 1 | **O1 Annona / plebs** | SYSTEMS (+UI readout) | M | Turns the crowd into a constituency and the arena into a budget; highest thesis payoff |
| 2 | **O2 Census** | SYSTEMS (+NARRATIVE) | M | The "status vs honesty" decision the game's thesis has been missing; fixes the domus inversion cheaply |
| 3 | **H2 §2.7/2.8 veto + interdict** | SYSTEMS (+NARRATIVE) | M | Canon already promises it; converts a doc drift into real opposition |
| 4 | **O6 Damnatio memoriae** | SYSTEMS + NARRATIVE | S–M | Cheapest high-return satire: the archive becomes a weapon |
| 5 | **H1 canon note (defines *Cursus Honorum*, narrates the abolition) + vocabulary** | NARRATIVE | S | Converts the missing magistracies from gap into characterisation, and answers a UI label the Codex never defines; no code risk |
| 6 | **05-N9 (absorbs H4's strings)** | NARRATIVE/UI labels | S | Polish; the writer's policy owns it, no competing item |
| 7 | **H3 annexation gloss** | NARRATIVE | S | One paragraph; protects the archive's Roman claim |
| — | O3 Aerarium, O4 Cursus, O5 Proscriptio, O7 Clientela | — | M/L | Defer: each is a good next-sprint theme; together they overload one sprint |

**If only two systems items can be funded: O1 + O2.** If only one: O2 (it changes the tax the player already pays every cycle, and every later institution — census class, office eligibility, marriage status — can hang off it).

---

## H. Correction log

- **2026-12-13 — citation correction, after review by the documentary writer.** I claimed *Quod Principi Placuit, Legis Habet Vigorem* was absent from the repo and sent that correction to the writer and the captain. It was wrong: the string ships title-cased at `src/game/companionLore.ts:31`, renders at `src/components/CodexView.tsx:590`, and titles §0.1 in the founding corpus (`public/assets/aistudio/2025-10-28_token_optimized_logs_openrouter.md:5549`; also `:2516`, `:641`). Cause: a case-sensitive lowercase phrase grep. The false correction is withdrawn everywhere in this report (§E.2) and in my message trail; the real defect — no English gloss where the tag renders — belongs to 05-N9.
- **2026-12-13 — second absence correction (*Cursus Honorum*).** The table claimed `cursus honorum` had zero hits and was "named in this report only". Wrong: the UI labels the ladder *Cursus Honorum* five times (`PolityView.tsx:1392`, `:2459`; `OfficeApplicationBanner.tsx:11`, `:38`, `:51`). The correct statement is: named in the UI, undefined in every shipped guide (0 guide hits), untimed in the engine (no tenure/interval). The table was rebuilt to count engine / UI / guides / corpus separately; O4 stands on the missing mechanics, and H1's canon paragraph is now the explicit home of the one-line definition (05 terminology row 17) rather than a new term.
- **Superseded count (do not use):** the earlier version of this section listed `aerarium` 0, `damnatio memoriae` 0 and `cursus honorum` 0 as re-verified. That count was scoped to `src/game` + top-level guides and missed UI labels and the founding corpus. The four-surface table in *Scope & method* is authoritative: `senate` in `types.ts` 0; `census` 0; `comitia` 0; `tribune` 0; `clientela` 0; `proscriptio` 0; `cursus honorum` = UI 5 / engine 0 / guides 0; `damnatio memoriae` = corpus 1 / engine 0; `aerarium` = doctrine and epithets only, no ledger.
- **2026-12-13 — labelling pass, after the writer's table spot-check.** No counts changed; added a *Match* column with the exact regex per row and a matching note, so a synthesis reader cannot compare a stem count (*Senator*, *Aerarii*, *triumphed*) against an exact-phrase count and infer a false asymmetry. Verified against the writer's exact-word figures: `senate` exact = engine 10 / guides 2; nominative `aerarium` in guides = 0.
- **Lesson recorded:** absence claims need case-insensitive word greps across **all** shipped surfaces — engine, UI, guides and corpus — not one capitalisation of a phrase in one directory; and a correction sent to peers needs the same verification as a finding.

---

*Evidence anchors are current-tree as of 2026-12-13. No product code, docs or tests were modified by this audit; the only write is this report. Reports under `docs/reviews/` are not served in-game, so any accepted finding must be carried into `docs/*.md` by NARRATIVE to reach players.*
