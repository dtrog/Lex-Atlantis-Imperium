# Review — NARRATIVE, Round 1 (N1 + N2)

> **Reviewer:** lore-historian (t14) · **Date:** 2026-12-13 · **Subject:** `impl-narrative.md` / N1 (Codex truth) and N2 (guide voice), against `06-improvement-backlog.md` §3 N1–N2, §4.3, §6.
> **Read-only:** product code untouched; no commits/resets. I did not write N1/N2.
> **Verdict: NEEDS_REVISION** — the institution work is strong, but two changed guide sentences assert behaviour that does not ship, one policy item is violated, and the parity row's note overstates its assertions. All repairs are docs/parity-scope.

---

## 1. Method

**Read:** `06-improvement-backlog.md` (§3 N1/N2, §4.3, §6), `impl-narrative.md`, `07-verification-report.md`, the changed guides (`lore-doctrine-and-culture`, `gameplay-complete-guide`, `feature-overview-good-and-evil`, `pets-and-beasts`, `family-relationships`, `servitude-and-the-slaver`, `artwork-gallery`), `DOCUMENTATION.md`, `src/game/docParityRegistry.ts` + `.test.ts`, `src/game/docs.test.ts` (unchanged), and the implementing code: `markusLedger.ts`, `audienceEngine.ts`, `beastLabEngine.ts`, `missionPlannerEngine.ts`, `saveSystem.ts`, `slaveEconomyEngine.ts`, `npcDisposition.ts`, `strategyEngine.ts`, `App.tsx`, `CycleLedgerDigest.tsx`, `RiteOfConsequence.tsx`, `suspicionBand.ts`, `ImperatorDispositionPanel.tsx`, `PolityView.tsx`, `CouncilView.tsx`.

**Commands run at review time:** `npm run lint` → exit 0 · `npm test` → 911/911 pass (2.7 s) · `tsx --test src/game/docs.test.ts src/game/docParityRegistry.test.ts` → 30/30. I did not run build/E2E (verifier did; E2E is environment-blocked).

**Evidence rule:** every claim below was checked against the implementing code, not against another guide. Absence claims were re-grepped case-insensitively.

---

## 2. Criterion results

| # | Criterion | Result | Why |
| :-- | :--- | :-- | :--- |
| 1 | Truth — sample ≥8 claims | **FAIL** | Three mismatches: N-R1 (deferred debt not priced by the Rite), N-R2 ("zealot" archetype does not exist), N-R3 (standing readout not in the Council). The other eleven sampled claims are accurate. |
| 2 | Institutions — Cursus/Curia/doctrine-only/annexation | **PASS** | Definition once; abolition stated; Curia single body; Senate docket and civic assemblies correctly demoted; §2.7/§2.8 zero consumers; annexation gloss honest. One historical imprecision in the same paragraph (N-R6, low). |
| 3 | Parity — rows assert engine constants, no drift, docs.test holds | **PASS** (with N-R8, low) | Both new rows are real and assert seven engine constants; docs/parity 30/30; no pinned table reflowed; `docs.test.ts` untouched. Row 2 does not assert three values its own note names. |
| 4 | Voice — archive register, Marginalia, Denarii policy, no click-path, satire legible | **FAIL** | Register and quarantine are good; satire is legible; no click-path in the edited body. But the currency policy is violated *within the edited guide* (N-R5). |
| 5 | Scope — docs + three parity/doc test files only; logs untouched; no commits | **PASS** | Changed set matches `impl-narrative.md`; `docs.test.ts` untouched; only pre-existing aether edits elsewhere; last commit unchanged. |

---

## 3. Sampled claims (verified against code)

| # | Claim in guide | Code anchor | Result |
| :-- | :--- | :--- | :-- |
| 1 | One sealed petition per cycle; second application refused with no ruling/DA/Dominance (`gameplay-complete-guide.md:161`) | `audienceEngine.ts:326-335` guard before any delta; stamp `:365` | **PASS** |
| 2 | Five seats are alternatives (`:161`) | `audienceEngine.ts:56-165`: five `AUDIENCE_AUTHORITIES` | **PASS** |
| 3 | Clone resells ≤ `200 DA`; no foreign court will trade vat-stock (`pets-and-beasts.md:88`) | `beastLabEngine.ts:565-570` cap, `:598-610` refusal | **PASS** |
| 4 | Clone-of-a-clone keeps founding identity (`pets-and-beasts.md:88`) | `beastLabEngine.ts:661` `cloneOf: beast.cloneOf ?? beast.id` | **PASS** |
| 5 | Ledger rises `+3`/cycle after takeover (`gameplay-complete-guide.md:168`) | `markusLedger.ts:23,79-84`; cycle call at `strategyEngine.ts:3813` | **PASS** |
| 6 | Verdict deltas `−6` approved / `+2` neutral / `+8` disapproved (`:168`) | `markusLedger.ts:37-41`; applied in `missionPlannerEngine.ts:518-530` only in power | **PASS** |
| 7 | Levy at `60`: `40 DA`, `+5` Suspicion, settles to `40` (`:170`) | `markusLedger.ts:90-104`, constants `:30` | **PASS** |
| 8 | Purge at `100`: one agent, `+10` Suspicion, `−5` Dominance, settles `60`, no ending (`:171`) | `markusLedger.ts:106-143`, constants `:34`; no ending path | **PASS** (fallback caveat N-R4) |
| 9 | Suspicion read as quiet/watchful/hostile, no digits (`:173`) | `suspicionBand.ts:14-17`; rendered at `ImperatorDispositionPanel.tsx:119`, `PolityView.tsx:1319,1395`, digest `:96-97` | **PASS** (see D2 note) |
| 10 | Rite prices destructive household acts (`family-relationships.md:154`) | `RiteOfConsequence.tsx:42-90` diffs immediate state; wiring `App.tsx:1743-1756, 1774-1790, 1981-2030` | **PASS** for immediate deltas |
| 11 | Rite names the deferred *Debitum Cruentum* (`servitude-and-the-slaver.md:160`) | `RiteOfConsequence.tsx:42-90` never reads `atrocityDebts`; `killSlave` deposits it (`slaveEconomyEngine.ts:100-112`) | **FAIL — N-R1** |
| 12 | Dispositions speak only in the briefing; named archetypes sycophant/spymaster/zealot (`feature-overview-good-and-evil.md:28`) | `npcDisposition.ts:189` `dispositionLine`; sole consumer `strategyEngine.ts:3777`; ids `:46-134` (no `zealot`) | **PARTIAL — N-R2** |
| 13 | Cursus defined once; Curia single; doctrine-only §2.7/§2.8; annexation (`lore-doctrine-and-culture.md:56-66`) | `types.ts:1051-1061`; `strategyEngine.ts:2714,2744`; no `Votum`/`Interdictum` consumer | **PASS** (N-R6 historian nit) |
| 14 | First use of DA is glossed (`impl-narrative` claim; policy N2/N4) | `gameplay-complete-guide.md:44` uses `150 DA`; gloss only at `:179` | **FAIL — N-R5** |

---

## 4. Findings

### N-R1 · Medium · The Rite does not price the deferred *Debitum Cruentum*

**Problem.** `docs/servitude-and-the-slaver.md:160` says the Rite "names the body, the ethics, the tyranny and the deferred *Debitum Cruentum* before the act is sealed." `diffConsequences` (`RiteOfConsequence.tsx:42-90`) diffs Denarii, Dominance, ethics, tyranny, shadow, Aether, roster, dependence/health/work-rate and vice stock — it never reads `campaign.atrocityDebts`. `killSlave` does file a deferred debt (`slaveEconomyEngine.ts:100-112`, `depositAtrocityDebt(..., 'slavery', 35, ...)`), so the player is told the price includes a deferred bill the overlay never shows.

**Why it blocks.** N1's acceptance is "no claim contradicts the implementing code", and docs are gameplay. A player who confirms the rite expecting to see the blood-debt is misled about the one consequence the game deliberately delays.

**Required fix (smallest).** Correct the sentence to what ships: the rite names the body and prices the immediate ethics, tyranny, dominance and coin; the deferred *Debitum Cruentum* is filed separately and comes due 1–3 cycles later (link the Atrocity Debt section). Alternatively, add an `atrocityDebts` diff line to `diffConsequences` — but that is a UI change outside NARRATIVE scope and should be a follow-up, not this repair.

**Scope:** one sentence, `docs/servitude-and-the-slaver.md`.

---

### N-R2 · Low · "zealot" is not an NPC disposition archetype

**Problem.** `docs/feature-overview-good-and-evil.md:28` lists "sycophant, spymaster, zealot" as named archetypes. `npcDisposition.ts` defines `sycophant:46`, `spymaster:57`, `denouncer:68`, `clerk:79`, `informer:90`, `grieving_parent:101`, `mediator:112`, `builder:123`, `reformist:134` — no `zealot` (repo-wide grep: the word appears only in this guide sentence). The narrowed claim is otherwise correct: `dispositionLine` feeds only the briefing (`strategyEngine.ts:3777`).

**Required fix.** Replace "zealot" with a shipped archetype (`denouncer` is the closest in tone) or drop the third name.

**Scope:** one word, `docs/feature-overview-good-and-evil.md`.

---

### N-R3 · Low · Markus's standing tiers are not read in the Council

**Problem.** `docs/gameplay-complete-guide.md:173` says "His standing is read in the Council and in the Chancery's Ledger: quiet (below 20)…". `markusStandingTier` / `markusPurgeImminent` are rendered only by `CycleLedgerDigest.tsx:58,101,105`; `CouncilView` shows his briefing text (`CouncilView.tsx:1415`) but never the tier words (grep: no tier vocabulary in `CouncilView`).

**Required fix.** Either reword ("read from his briefings in the Council, and in the Chancery's Ledger after every cycle: quiet…"), or (UI follow-up, not this repair) surface the tier in the Council.

**Scope:** one clause, `docs/gameplay-complete-guide.md`.

---

### N-R4 · Low · The purge's no-agent (and spouse-agent) fallback is undisclosed

**Problem.** `gameplay-complete-guide.md:171` says "one autonomous agent of lowest loyalty is removed." `markusLedger.ts:106-143` removes nothing when the roster is empty (`victim === null`, `remaining = []`), while still applying `+10` Suspicion and `−5` Dominance. The lowest-loyalty pick can also be a spouse-agent, which triggers the spouse-detach path (`:145+`) and clears `spouseState`/`dynasty.spouse*` — a consequence the guide does not name.

**Required fix.** Add "(if any)" to the removal clause, and one clause noting the victim may be any autonomous agent, including a spouse-agent.

**Scope:** one sentence, `docs/gameplay-complete-guide.md`.

---

### N-R5 · Low · Currency gloss arrives after first use (policy violation)

**Problem.** N2/N4 require first mention *Denarius Atlantis (DA)*, then DA. The edited guide first uses `DA` at `gameplay-complete-guide.md:44` ("150 DA"), then `:76`, `:124`, `:130`, `:135`; the gloss is only at `:179`. `impl-narrative.md` claims "first use is *Denarius Atlantis (DA)* (`gameplay-complete-guide.md:179`)" — that is inaccurate.

**Required fix.** Move/duplicate the gloss to the first use (`:44`) and leave later mentions plain. (No engine identifiers change.)

**Scope:** one clause, `docs/gameplay-complete-guide.md`.

---

### N-R6 · Low · The new Republican-institution sentence is historically imprecise (historian)

**Problem.** `docs/lore-doctrine-and-culture.md:58` lists "consul, praetor, censor, tribune, quaestor" as the ladder the Republic used, and says "the *comitia* that elected them." Three issues:
1. **Aedile is missing** from any list, though it was a regular *cursus honorum* step (quaestor → aedile → praetor → consul).
2. **Censor and tribune were not regular cursus steps:** the censorship was an extraordinary office outside the ladder, and the tribunate was a separate plebeian career.
3. **Tribunes were elected by the *concilium plebis*, not the *comitia*** (censors and the higher magistracies by *comitia centuriata*, aediles by *comitia tributa*). The blanket "comitia that elected them" is wrong for the tribunate.

This is in-world prose, so it can be compressed, but it is confidently wrong about institutions in the new canonical paragraph.

**Required fix.** One sentence: "…the Republic's magistracies — *quaestor*, *aedile*, *praetor*, *consul*, with the *censor* and the *tribune* outside the regular ladder — won by canvass in the *comitia* and the plebeian *concilium*, and surrendered by law."

**Scope:** one sentence, `docs/lore-doctrine-and-culture.md`.

---

### N-R7 · Low · The pre-flight wording overstates when the Chancery's Warning appears

**Problem.** `gameplay-complete-guide.md:173` says the Warning appears "before a cycle that will raise the court's eye or call in a blood-debt." `App.tsx:595-611` pre-flights only on `tyranny >= 25` or a debt due next cycle. A pending Markus levy/purge also raises Suspicion (and will fire next cycle) but produces no warning unless tyranny is also ≥25; conversely the warning fires at `tyranny >= 25` even when Suspicion is already capped at 100 and cannot rise.

**Required fix.** Narrow the sentence to the actual trigger ("when the court's eye has narrowed at the throne's conduct [*tyranny ≥ 25*] or a blood-debt is due"), or extend pre-flight to the ledger thresholds (UI follow-up).

**Scope:** one clause, `docs/gameplay-complete-guide.md`.

---

### N-R8 · Low · The parity row's note overstates what the test asserts

**Problem.** `docParityRegistry.ts:134-141` note names settle values and the purge/levy shape, but `docParityRegistry.test.ts:113-122` imports/asserts only `MARKUS_RENT_PER_CYCLE` (3), `MARKUS_LEVY_THRESHOLD` (60), `MARKUS_LEVY_DINARII` (40), `MARKUS_LEVY_SUSPICION` (5), `MARKUS_PURGE_THRESHOLD` (100), `MARKUS_PURGE_SUSPICION` (10), `MARKUS_PURGE_DOMINANCE` (5). `MARKUS_LEVY_SETTLED` (40), `MARKUS_PURGE_SETTLED` (60) and `MARKUS_APPROVAL_DELTA` (−6/+2/+8) — all repeated in the guide — are not asserted, so a rebalance would leave the guide silently wrong.

**Required fix.** Import and assert the three missing constants in the `markus-chancery-due` ENGINE_CHECK (or trim the registry note and the guide to the asserted set). The registry is NARRATIVE scope; three asserts.

**Scope:** `src/game/docParityRegistry.test.ts` (and optionally the note).

---

## 5. Verification notes (not findings against N1)

1. **Verifier D2 is stale.** `07-verification-report.md` D2 says raw `imperialSuspicion` still renders at `ImperatorDispositionPanel.tsx:118` and `PolityView.tsx:1318,1393`. Current code renders `suspicionBand(...)` at `ImperatorDispositionPanel.tsx:119` and `PolityView.tsx:1319,1395`; grep finds no numeric suspicion interpolation in components. The guide's band claim is accurate; D2 should be re-run or retired before integration.
2. **Verifier D6 is partly stale.** The current digest kicker is "Chancery's Ledger · Imperial Cycle" (`CycleLedgerDigest.tsx:165`), matching the documented term; only the kicker/heading pairing differs from the verifier's quote. No doc action needed.
3. **Legacy clones.** A clone created before S2 lacks `cloneOf` and still sells at the old price. The guide's "a clone (`cloneOf`) resells for at most 200 DA" is technically exact, so this is not a false claim — but the grandfathering is player-facing and awaits the owner's decision (`impl-narrative.md`, residual risk).
4. `docs.test.ts` is unchanged; no pinned table row changed (`git diff docs/gameplay-complete-guide.md` has no table-line deltas); docs/parity 30/30.

---

## 6. What is sound (do not redo)

1. **The institution paragraph** (`lore-doctrine-and-culture.md:56-66`) is the sprint's best narrative work: it defines *Cursus Honorum* once, narrates the abolition instead of hiding the gap, demotes "Senate docket" and "civic assemblies" to relics, and labels §2.7/§2.8 doctrine-only — all verified against code. The annexation gloss is honest about *Ultima ratio regum* (Bourbon), *Chirotheca Rubra* (post-classical) and *Ars Spirituum Discernendi* (Ignatian); Latin gender/agreement in the new tags is correct (*ratio ultima*, *chirotheca rubra*, *votum suspensivum*, *interdictum temporale*).
2. **Register split.** Marginalia blocks carry `deriveProgressionStage`, `DoctrinalOfficeDef.requirements`, `petitionLaw` and DOM-gating truth without polluting the Chancery voice; no edited body prose uses click-path imperatives. The voice is consistently the archive's, and the satire is legible in the new text.
3. **The numbers that matter are right.** Audience cadence, clone cap/refusal, rent, verdict deltas, levy and purge, suspicion bands, and the dispositions narrowing all match the code; the two parity rows are genuine and the suite is green (911/911, lint 0).
4. **No scope creep.** Only 8 guides + `DOCUMENTATION.md` + the two parity files changed; no engine/component/server edits; no commits; the pre-existing aether work is intact.

---

## 7. Repair plan (all NARRATIVE scope, no engine/UI edits)

1. `docs/servitude-and-the-slaver.md:160` — N-R1.
2. `docs/feature-overview-good-and-evil.md:28` — N-R2 (one word).
3. `docs/gameplay-complete-guide.md:44` — N-R5 gloss; `:171` — N-R4 "(if any)"; `:173` — N-R3 Council wording + N-R7 warning trigger.
4. `docs/lore-doctrine-and-culture.md:58` — N-R6 one-sentence correction.
5. `src/game/docParityRegistry.test.ts:113-122` — N-R8 three asserts (optionally trim the registry note).
6. Re-run `npm run lint`, `npm test`, `tsx --test src/game/docs.test.ts src/game/docParityRegistry.test.ts`; confirm 911+/911+ and 30/30.

**Estimate:** ~20–30 minutes of docs work; no behavioural change, no save impact, no UI/E2E dependency. After the fix, N1/N2 should be reviewable at pass; nothing here threatens the SYSTEMS or UI items.

---

*Read-only review. No product code, guides, tests or other reports were modified. E2E/browser behaviour is out of scope for this review and remains unverified per `07-verification-report.md` §1.1.*
